// 挪威头条「餐馆买卖」接口（Cloudflare Pages Functions）
// 需要在 Cloudflare Pages 项目 nwtoutiao 里绑定一个 KV 命名空间，变量名 ADS。
// GET  /api/ads            → 在线广告列表（不含密码和IP）
// POST /api/ads  {action}  → create 登广告 / update 修改 / renew 续期 / delete 删除 / admin_list / admin_delete 管理员
const KEY = "ads:v1";
const DAYS = 60;
const MAX_PER_IP_PER_DAY = 5;
const TYPES = ["出售", "转让", "求购", "出租", "合伙", "招聘", "求职"];
const ADMIN_SALT = "845d4ce5dcccda65";
const ADMIN_HASH = "2fda245a71c5a831e671ed3cb78af248d475b3831affe578f957bc73cbd166ba";
const LIMITS = { title: 60, city: 40, price: 40, desc: 2000, name: 40, phone: 30, email: 80, wechat: 40 };

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const rand = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, "0")).join("");
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const clean = (s, max) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);
const pub = a => ({ id: a.id, type: a.type, title: a.title, city: a.city, price: a.price, desc: a.desc, name: a.name, phone: a.phone, email: a.email, wechat: a.wechat, date: a.date, updated: a.updated, expires: a.expires });

async function load(env) { const raw = await env.ADS.get(KEY); return raw ? JSON.parse(raw) : []; }
async function save(env, list) {
  const cutoff = addDays(today(), -30); // 过期超过30天的彻底删除
  await env.ADS.put(KEY, JSON.stringify(list.filter(a => a.expires >= cutoff)));
}
function fields(b) {
  const f = {}; for (const k of Object.keys(LIMITS)) f[k] = clean(b[k], LIMITS[k]);
  f.type = TYPES.includes(b.type) ? b.type : "";
  if (!f.type) return [null, "请选择类型"];
  if (f.title.length < 4) return [null, "标题至少4个字"];
  if (!f.city) return [null, "请填写城市"];
  if (f.desc.length < 10) return [null, "介绍至少10个字"];
  if (!f.phone && !f.email && !f.wechat) return [null, "电话、邮箱、微信至少填一个"];
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return [null, "邮箱格式不对"];
  if (/(https?:\/\/|www\.)/i.test(f.title + f.desc)) return [null, "广告内容里不能放网址"];
  return [f, null];
}
const isAdmin = async pw => pw && (await sha(ADMIN_SALT + pw)) === ADMIN_HASH;

export async function onRequest({ request, env }) {
  if (new URL(request.url).searchParams.has("status")) return json({ fn: true, kv: !!env.ADS });
  if (!env.ADS) return json({ error: "栏目正在准备中，请稍后再来。" }, 503);
  if (request.method === "GET") {
    const t = today();
    return json({ ads: (await load(env)).filter(a => a.expires >= t).sort((a, b) => (b.updated || b.date).localeCompare(a.updated || a.date)).map(pub) });
  }
  if (request.method !== "POST") return json({ error: "不支持的请求" }, 405);
  let b; try { b = await request.json(); } catch (e) { return json({ error: "数据格式错误" }, 400); }
  if (b.website) return json({ ok: true }); // 防机器人的隐藏字段
  const list = await load(env), t = today();

  if (b.action === "create") {
    if (!b.agree) return json({ error: "请勾选同意公开联系方式和使用条款" }, 400);
    const pw = String(b.password || "");
    if (pw.length < 6) return json({ error: "管理密码至少6位" }, 400);
    const [f, err] = fields(b); if (err) return json({ error: err }, 400);
    const ip = request.headers.get("cf-connecting-ip") || "x", rk = `rl:${await sha(ip)}:${t}`;
    const n = +(await env.ADS.get(rk) || 0);
    if (n >= MAX_PER_IP_PER_DAY) return json({ error: "今天登的广告太多了，请明天再来" }, 429);
    await env.ADS.put(rk, String(n + 1), { expirationTtl: 90000 });
    let id; do { id = String(100000 + Math.floor(Math.random() * 900000)); } while (list.some(a => a.id === id));
    const salt = rand(8);
    list.push({ id, ...f, date: t, updated: t, expires: addDays(t, DAYS), salt, hash: await sha(salt + pw) });
    await save(env, list);
    return json({ ok: true, id, expires: addDays(t, DAYS) });
  }

  if (b.action === "admin_list" || b.action === "admin_delete") {
    if (!(await isAdmin(b.password))) return json({ error: "管理员密码错误" }, 403);
    if (b.action === "admin_list") return json({ ads: list.map(a => ({ ...pub(a), expired: a.expires < t })) });
    const i = list.findIndex(a => a.id === String(b.id));
    if (i < 0) return json({ error: "找不到这个编号" }, 404);
    list.splice(i, 1); await save(env, list); return json({ ok: true });
  }

  const i = list.findIndex(a => a.id === String(b.id || "").trim());
  if (i < 0) return json({ error: "找不到这个编号" }, 404);
  const a = list[i];
  const okPw = (await sha(a.salt + String(b.password || ""))) === a.hash || (await isAdmin(b.password));
  if (!okPw) return json({ error: "密码错误" }, 403);
  if (b.action === "get") return json({ ad: pub(a) });
  if (b.action === "delete") { list.splice(i, 1); await save(env, list); return json({ ok: true }); }
  if (b.action === "renew") { a.updated = t; a.expires = addDays(t, DAYS); await save(env, list); return json({ ok: true, expires: a.expires }); }
  if (b.action === "update") {
    const [f, err] = fields(b); if (err) return json({ error: err }, 400);
    Object.assign(a, f, { updated: t }); await save(env, list); return json({ ok: true });
  }
  return json({ error: "未知操作" }, 400);
}
