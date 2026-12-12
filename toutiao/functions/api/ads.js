// 挪威头条「餐馆买卖」接口（Cloudflare Pages Functions，KV 绑定变量名 ADS）
// GET  /api/ads                 → 在线广告列表（不含联系方式、密码、IP）
// GET  /api/ads?img=编号&n=序号  → 广告照片
// POST /api/ads {action}        → create 发布 / message 给卖家留言 / get 读取自己的广告和留言 / update 修改 / renew 续期 / delete 删除 / admin_list / admin_delete
const KEY = "ads:v1";
const DAYS = 60;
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
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const clean = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);
const pub = a => ({ id: a.id, desc: a.desc, country: a.country, photos: a.photos || 0, date: a.date, updated: a.updated, expires: a.expires });

async function load(env) { const raw = await env.ADS.get(KEY); return raw ? JSON.parse(raw) : []; }
async function dropExtras(env, a) {
  for (let i = 0; i < (a.photos || 0); i++) await env.ADS.delete(`img:${a.id}:${i}`);
  await env.ADS.delete(`msg:${a.id}`);
}
async function save(env, list) {
  const cutoff = addDays(today(), -30); // 过期超过30天的彻底删除（连照片和留言）
  for (const a of list.filter(a => a.expires < cutoff)) await dropExtras(env, a);
  await env.ADS.put(KEY, JSON.stringify(list.filter(a => a.expires >= cutoff)));
}
function fields(b) {
  const f = { desc: clean(b.desc, 3000), country: COUNTRIES.includes(b.country) ? b.country : "挪威", contact: clean(b.contact, 100) };
  if (f.desc.length < 10) return [null, "介绍至少写10个字"];
  if (/(https?:\/\/|www\.)/i.test(f.desc)) return [null, "介绍里不能放网址"];
  return [f, null];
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
    const t = today();
    return json({ ads: (await load(env)).filter(a => a.expires >= t).sort((a, b) => (b.updated || b.date).localeCompare(a.updated || a.date)).map(pub) });
  }
  if (request.method !== "POST") return json({ error: "不支持的请求" }, 405);
  let b; try { b = await request.json(); } catch (e) { return json({ error: "数据格式错误" }, 400); }
  if (b.website) return json({ ok: true }); // 防机器人的隐藏字段
  const list = await load(env), t = today();

  if (b.action === "create") {
    const [f, err] = fields(b); if (err) return json({ error: err }, 400);
    const [ps, perr] = photoList(b); if (perr) return json({ error: perr }, 400);
    if (!(await limit(env, request, "ad", MAX_PER_IP_PER_DAY))) return json({ error: "今天发布的太多了，请明天再来" }, 429);
    let id; do { id = String(100000 + Math.floor(Math.random() * 900000)); } while (list.some(a => a.id === id));
    const pw = String(100000 + Math.floor(Math.random() * 900000)); // 管理密码自动生成
    for (let i = 0; i < ps.length; i++) await env.ADS.put(`img:${id}:${i}`, ps[i]);
    const salt = rand(8);
    list.push({ id, ...f, photos: ps.length, date: t, updated: t, expires: addDays(t, DAYS), salt, hash: await sha(salt + pw) });
    await save(env, list);
    return json({ ok: true, id, password: pw, expires: addDays(t, DAYS) });
  }

  if (b.action === "message") {
    const a = list.find(a => a.id === String(b.id || "").trim() && a.expires >= t);
    if (!a) return json({ error: "这条广告已经下线了" }, 404);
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
    await dropExtras(env, list[i]); list.splice(i, 1); await save(env, list); return json({ ok: true });
  }

  const i = list.findIndex(a => a.id === String(b.id || "").trim());
  if (i < 0) return json({ error: "找不到这个编号" }, 404);
  const a = list[i];
  const okPw = (await sha(a.salt + String(b.password || ""))) === a.hash || (await isAdmin(b.password));
  if (!okPw) return json({ error: "密码错误" }, 403);
  if (b.action === "get") return json({ ad: { ...pub(a), contact: a.contact }, messages: await msgs(env, a.id) });
  if (b.action === "delete") { await dropExtras(env, a); list.splice(i, 1); await save(env, list); return json({ ok: true }); }
  if (b.action === "renew") { a.updated = t; a.expires = addDays(t, DAYS); await save(env, list); return json({ ok: true, expires: a.expires }); }
  if (b.action === "update") {
    const [f, err] = fields(b); if (err) return json({ error: err }, 400);
    Object.assign(a, f, { updated: t }); await save(env, list); return json({ ok: true });
  }
  return json({ error: "未知操作" }, 400);
}
