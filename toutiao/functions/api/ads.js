// 挪威头条 用户发布栏目接口（Cloudflare Pages Functions，KV 绑定变量名 ADS）
// 栏目 board：canting 餐馆买卖 / shenghuo 日常生活 / jingtou 镜头里的挪威（谁都能发，照片+抖音视频链接）；tongxiang 舟山华人同乡会 / huiguo 回国创业（只有指定发布人能发）
// GET  /api/ads?board=栏目        → 在线列表（不含联系方式、密码、IP）
// GET  /api/ads?img=编号&n=序号    → 照片
// POST /api/ads {action, board}   → create / message / get / update / renew / delete / admin_list / admin_delete / admin_posters / admin_poster_add / admin_poster_del
const BOARDS = {
  canting: { key: "ads:v1", open: true, prefix: "" },
  shenghuo: { key: "board:shenghuo", open: true, prefix: "s" },
  tongxiang: { key: "board:tongxiang", open: false, prefix: "t", kinds: ["消息", "历届会长"] },
  huiguo: { key: "board:huiguo", open: false, prefix: "h" },
  jingtou: { key: "board:jingtou", open: true, prefix: "j", media: true },
};
const DAYS = 60;
const FOREVER = "9999-12-31";
const MAX_PER_IP_PER_DAY = 5;
const MAX_MSG_PER_IP_PER_DAY = 20;
const MAX_PHOTOS = 5;
const MAX_PHOTO_CHARS = 700000; // 每张照片（压缩后的 base64）上限，约 500KB
const COUNTRIES = ["挪威", "瑞典", "丹麦", "芬兰", "冰岛", "其他"];
const ADMIN_SALT = "845d4ce5dcccda65";
const ADMIN_HASH = "2fda245a71c5a831e671ed3cb78af248d475b3831affe578f957bc73cbd166ba";

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const rand = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, "0")).join("");
const num6 = () => String(100000 + Math.floor(Math.random() * 900000));
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const clean = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);
const pub = a => ({ id: a.id, title: a.title, kind: a.kind, author: a.author, desc: a.desc, country: a.country, nick: a.nick, video: a.video, photos: a.photos || 0, date: a.date, updated: a.updated, expires: a.expires });

async function load(env, bd) { const raw = await env.ADS.get(bd.key); return raw ? JSON.parse(raw) : []; }
async function dropExtras(env, a) {
  for (let i = 0; i < (a.photos || 0); i++) await env.ADS.delete(`img:${a.id}:${i}`);
  await env.ADS.delete(`msg:${a.id}`);
}
async function save(env, bd, list) {
  const cutoff = addDays(today(), -30); // 过期超过30天的彻底删除（连照片和留言）
  for (const a of list.filter(a => a.expires < cutoff)) await dropExtras(env, a);
  await env.ADS.put(bd.key, JSON.stringify(list.filter(a => a.expires >= cutoff)));
}
function fields(b, bd) {
  const f = { desc: clean(b.desc, 5000) };
  if (bd.media) {
    f.title = clean(b.title, 60); f.desc = clean(b.desc, 1000); f.nick = clean(b.nick, 20) || "网友"; f.contact = clean(b.contact, 100);
    if (f.title.length < 2) return [null, "请写标题"];
    if (/(https?:\/\/|www\.)/i.test(f.title + f.desc + f.nick)) return [null, "标题和说明里不能放网址，视频链接请填在「抖音视频链接」里"];
    const [v, verr] = douyin(b.video); if (verr) return [null, verr];
    f.video = v;
  } else if (bd.open) {
    f.country = COUNTRIES.includes(b.country) ? b.country : "挪威";
    f.contact = clean(b.contact, 100);
    if (f.desc.length < 10) return [null, "介绍至少写10个字"];
    if (/(https?:\/\/|www\.)/i.test(f.desc)) return [null, "内容里不能放网址"];
  } else {
    f.title = clean(b.title, 80);
    if (bd.kinds) f.kind = bd.kinds.includes(b.kind) ? b.kind : bd.kinds[0];
    if (f.title.length < 2) return [null, "请写标题"];
    if (f.desc.length < 2) return [null, "请写内容"];
  }
  return [f, null];
}
// 从抖音「分享」复制的整段文字里取出链接，只接受 douyin.com 的网址
function douyin(text) {
  const t = clean(text, 500); if (!t) return ["", null];
  const m = t.match(/https?:\/\/[^\s\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]+/i);
  let u; try { u = new URL(m ? m[0] : ""); } catch (e) { return [null, "视频链接不对，请在抖音里点「分享」→「复制链接」后粘贴"]; }
  const h = u.hostname.toLowerCase();
  if (!/^https?:$/.test(u.protocol) || !(h === "douyin.com" || h.endsWith(".douyin.com") || h === "iesdouyin.com" || h.endsWith(".iesdouyin.com"))) return [null, "视频只能放抖音的分享链接"];
  u.protocol = "https:"; return [u.href.slice(0, 300), null];
}
function photoList(b) {
  const ps = Array.isArray(b.photos) ? b.photos.slice(0, MAX_PHOTOS) : [];
  for (const p of ps) if (typeof p !== "string" || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p) || p.length > MAX_PHOTO_CHARS) return [null, "照片格式不对或太大"];
  return [ps, null];
}
async function limit(env, request, kind, max) {
  const ip = request.headers.get("cf-connecting-ip") || "x", rk = `rl:${kind}:${await sha(ip)}:${today()}`;
  const n = +(await env.ADS.get(rk) || 0);
  if (n >= max) return false;
  await env.ADS.put(rk, String(n + 1), { expirationTtl: 90000 });
  return true;
}
const isAdmin = async pw => pw && (await sha(ADMIN_SALT + pw)) === ADMIN_HASH;
const msgs = async (env, id) => JSON.parse((await env.ADS.get(`msg:${id}`)) || "[]");
const posters = async (env, board) => JSON.parse((await env.ADS.get(`posters:${board}`)) || "[]");
async function posterOk(env, board, name, pw) {
  const p = (await posters(env, board)).find(x => x.name === clean(name, 40));
  return !!p && (await sha(p.salt + String(pw || ""))) === p.hash;
}

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  if (url.searchParams.has("status")) return json({ fn: true, kv: !!env.ADS });
  if (!env.ADS) return json({ error: "栏目正在准备中，请稍后再来。" }, 503);
  if (request.method === "GET" && url.searchParams.has("img")) {
    const d = await env.ADS.get(`img:${url.searchParams.get("img")}:${+url.searchParams.get("n") || 0}`);
    if (!d) return new Response("not found", { status: 404 });
    const bin = Uint8Array.from(atob(d.split(",")[1]), c => c.charCodeAt(0));
    return new Response(bin, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" } });
  }
  if (request.method === "GET") {
    const bd = BOARDS[url.searchParams.get("board") || "canting"]; if (!bd) return json({ error: "没有这个栏目" }, 404);
    const t = today();
    return json({ ads: (await load(env, bd)).filter(a => a.expires >= t).sort((a, b) => (b.updated || b.date).localeCompare(a.updated || a.date)).map(pub) });
  }
  if (request.method !== "POST") return json({ error: "不支持的请求" }, 405);
  let b; try { b = await request.json(); } catch (e) { return json({ error: "数据格式错误" }, 400); }
  if (b.website) return json({ ok: true }); // 防机器人的隐藏字段
  const board = b.board || "canting", bd = BOARDS[board]; if (!bd) return json({ error: "没有这个栏目" }, 404);

  // 管理员：管理指定发布人
  if (/^admin_poster/.test(b.action)) {
    if (!(await isAdmin(b.password))) return json({ error: "管理员密码错误" }, 403);
    const ps = await posters(env, board), name = clean(b.name, 40);
    if (b.action === "admin_poster_add") {
      if (!name) return json({ error: "请写发布人名字" }, 400);
      const pw = num6(), salt = rand(8), rest = ps.filter(x => x.name !== name);
      rest.push({ name, salt, hash: await sha(salt + pw) });
      await env.ADS.put(`posters:${board}`, JSON.stringify(rest));
      return json({ ok: true, name, password: pw });
    }
    if (b.action === "admin_poster_del") { await env.ADS.put(`posters:${board}`, JSON.stringify(ps.filter(x => x.name !== name))); return json({ ok: true }); }
    return json({ posters: ps.map(x => x.name) });
  }

  const list = await load(env, bd), t = today();

  if (b.action === "create") {
    if (!bd.open && !(await posterOk(env, board, b.poster, b.ppw)) && !(await isAdmin(b.ppw))) return json({ error: "发布人名字或密码不对" }, 403);
    const [f, err] = fields(b, bd); if (err) return json({ error: err }, 400);
    const [ps, perr] = photoList(b); if (perr) return json({ error: perr }, 400);
    if (bd.media && !ps.length && !f.video) return json({ error: "请至少加一张照片或一个抖音视频链接" }, 400);
    if (bd.open && !(await limit(env, request, "ad", MAX_PER_IP_PER_DAY))) return json({ error: "今天发布的太多了，请明天再来" }, 429);
    let id; do { id = bd.prefix + num6(); } while (list.some(a => a.id === id));
    for (let i = 0; i < ps.length; i++) await env.ADS.put(`img:${id}:${i}`, ps[i]);
    const pw = num6(), salt = rand(8); // 管理密码自动生成
    const extra = bd.media ? { expires: FOREVER } : bd.open ? { expires: addDays(t, DAYS) } : { expires: FOREVER, author: clean(b.poster, 40) || "管理员" };
    list.push({ id, ...f, photos: ps.length, date: t, updated: t, ...extra, salt, hash: await sha(salt + pw) });
    await save(env, bd, list);
    return json({ ok: true, id, password: pw, expires: extra.expires });
  }

  if (b.action === "message") {
    if (!bd.open || bd.media) return json({ error: "这个栏目不能留言" }, 400);
    const a = list.find(a => a.id === String(b.id || "").trim() && a.expires >= t);
    if (!a) return json({ error: "这条信息已经下线了" }, 404);
    const text = clean(b.text, 1000), from = clean(b.from, 100);
    if (text.length < 2) return json({ error: "请写上要说的话" }, 400);
    if (!from) return json({ error: "请留下您的电话或邮箱，对方才能联系您" }, 400);
    if (!(await limit(env, request, "msg", MAX_MSG_PER_IP_PER_DAY))) return json({ error: "今天留言太多了，请明天再来" }, 429);
    const m = await msgs(env, a.id); m.push({ text, from, date: t });
    await env.ADS.put(`msg:${a.id}`, JSON.stringify(m.slice(-100)));
    return json({ ok: true });
  }

  if (b.action === "admin_list" || b.action === "admin_delete") {
    if (!(await isAdmin(b.password))) return json({ error: "管理员密码错误" }, 403);
    if (b.action === "admin_list") {
      const out = [];
      for (const a of list) out.push({ ...pub(a), contact: a.contact, messages: await msgs(env, a.id), expired: a.expires < t });
      return json({ ads: out });
    }
    const i = list.findIndex(a => a.id === String(b.id));
    if (i < 0) return json({ error: "找不到这个编号" }, 404);
    await dropExtras(env, list[i]); list.splice(i, 1); await save(env, bd, list); return json({ ok: true });
  }

  const i = list.findIndex(a => a.id === String(b.id || "").trim());
  if (i < 0) return json({ error: "找不到这个编号" }, 404);
  const a = list[i];
  const okPw = (await sha(a.salt + String(b.password || ""))) === a.hash || (await isAdmin(b.password)) ||
    (!bd.open && a.author === clean(b.poster, 40) && (await posterOk(env, board, b.poster, b.password)));
  if (!okPw) return json({ error: "密码错误" }, 403);
  if (b.action === "get") return json({ ad: { ...pub(a), contact: a.contact }, messages: await msgs(env, a.id) });
  if (b.action === "delete") { await dropExtras(env, a); list.splice(i, 1); await save(env, bd, list); return json({ ok: true }); }
  if (b.action === "renew") { if (!bd.open || bd.media) return json({ ok: true, expires: a.expires }); a.updated = t; a.expires = addDays(t, DAYS); await save(env, bd, list); return json({ ok: true, expires: a.expires }); }
  if (b.action === "update") {
    const [f, err] = fields(b, bd); if (err) return json({ error: err }, 400);
    Object.assign(a, f, { updated: t }); await save(env, bd, list); return json({ ok: true });
  }
  return json({ error: "未知操作" }, 400);
}
