// 挪威头条 静态网站生成器：node build.js → public/
const fs = require("fs"), path = require("path");
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, "site.config.json"), "utf8"));
const posts = require("./content.js").slice().sort((a, b) => b.date.localeCompare(a.date));
const out = path.join(__dirname, "public");
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });

const CATS = [
 ["yaowen", "挪威要闻"], ["yimin", "移民签证"], ["qian", "税务和钱"], ["jingji", "经济房产"],
 ["jiaotong", "交通出行"], ["shenghuo", "生活服务"], ["zhongbei", "中国与北欧"], ["guxue", "古书一页"]
];
const catName = id => (CATS.find(c => c[0] === id) || [id, id])[1];
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const WEEK = ["日", "一", "二", "三", "四", "五", "六"];
const cn = d => { const x = new Date(d + "T12:00:00Z"); return `${x.getUTCFullYear()}年${x.getUTCMonth() + 1}月${x.getUTCDate()}日`; };
const today = new Date();
const todayStr = `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日 星期${WEEK[today.getDay()]}`;
const A = cfg.accent;

const css = `*{box-sizing:border-box}body{margin:0;background:#F4F2EF;color:#1F1F1F;font:16px/1.7 "PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif}
a{color:#1F1F1F;text-decoration:none}a:hover{color:${A}}h1,h2,h3,p{margin:0}
.w{max-width:1200px;margin:0 auto;padding:0 20px}
.top{background:#1F1F1F;color:#D9D9D9;font-size:13px}.top .w{display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:7px 20px}.top a{color:#D9D9D9}
header{background:#fff}.hd{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;padding:20px}
.logo{font-size:36px;font-weight:900;color:${A};letter-spacing:2px}.slogan{color:#5C5C5C;font-size:15px}
nav{background:${A}}nav .w{display:flex;flex-wrap:wrap;padding:0 20px}nav a{color:#fff;padding:12px 16px;font-size:16px}nav a:hover,nav a.on{color:#fff;background:rgba(0,0,0,.2)}
.tick{display:flex;gap:12px;align-items:center;background:#fff;margin:16px 0 0;padding:9px 14px;font-size:14px}
.tag{background:${A};color:#fff;padding:2px 10px;font-weight:700;flex-shrink:0}.tick span:last-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.main{display:flex;flex-wrap:wrap;gap:20px;padding:16px 0 32px}.col{flex:999 1 620px;min-width:0;display:flex;flex-direction:column;gap:20px}.side{flex:1 1 290px;min-width:0;display:flex;flex-direction:column;gap:20px}
.box{background:#fff;padding:20px}.bt{font-size:18px;font-weight:900;padding-bottom:9px;border-bottom:2px solid ${A};margin-bottom:12px}
.hero{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
.hero h2{font-size:26px;line-height:1.4;font-weight:900;margin-bottom:10px}.hero p{color:#4A4A4A}
.list a{display:block;padding:10px 0;border-bottom:1px solid #ECE8E3}.list a:last-child{border-bottom:0}
.meta{font-size:13px;color:#6B6B6B}.item{padding:14px 0;border-bottom:1px solid #ECE8E3}.item:last-child{border-bottom:0}.item h3{font-size:18px;line-height:1.5}.item p{color:#5C5C5C;font-size:15px;margin:4px 0}
.cats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}.empty{color:#6B6B6B;font-size:14px}
.rank a{display:flex;gap:10px;padding:7px 0}.rank b{color:${A};width:16px;flex-shrink:0}
.tools a{display:block;padding:6px 0}.el{background:#FBF3F4;padding:10px 12px;margin-bottom:8px}.ep{font-size:24px;font-weight:900;color:${A}}
article.box{padding:28px}article h1{font-size:30px;line-height:1.4;font-weight:900;margin:8px 0 10px}
.lead{font-size:18px;color:#3D3D3D;margin:14px 0}.pts{background:#FBF3F4;border-left:0;padding:14px 18px;margin:16px 0}.pts ul{margin:6px 0 0;padding-left:20px}
article .body p{margin:0 0 16px;font-size:17px}.src{background:#F4F2EF;padding:14px 18px;margin-top:20px;font-size:14px}.src a{color:${A};text-decoration:underline}.src ul{margin:6px 0 0;padding-left:20px}
.disc{font-size:13px;color:#6B6B6B;margin-top:16px}
footer{background:#1F1F1F;color:#D9D9D9;font-size:13px}footer .w{padding:26px 20px;display:flex;flex-direction:column;gap:8px}footer a{color:#fff;margin-right:18px}
@media(max-width:760px){.hero,.cats{grid-template-columns:minmax(0,1fr)}.logo{font-size:30px}nav a{padding:10px 11px;font-size:15px}article.box{padding:18px}article h1{font-size:24px}}`;

function page(file, title, desc, body, opt = {}) {
 const url = cfg.domain + "/" + (file === "index.html" ? "" : file.replace(/\.html$/, ""));
 const full = title === cfg.brand ? `${cfg.brand} - ${cfg.slogan}` : `${title} | ${cfg.brand}`;
 const nav = `<a href="index.html"${opt.on === "home" ? ' class="on"' : ""}>首页</a>` + CATS.map(([id, n]) => `<a href="${id}.html"${opt.on === id ? ' class="on"' : ""}>${n}</a>`).join("");
 const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(full)}</title><meta name="description" content="${esc(desc)}">${opt.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}"><meta name="robots" content="index,follow">`}<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="${opt.ld && opt.ld["@type"] === "NewsArticle" ? "article" : "website"}"><meta property="og:url" content="${url}"><meta property="og:locale" content="zh_CN"><link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="${A}"><link rel="icon" href="favicon.png"><link rel="apple-touch-icon" href="apple-touch-icon.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="${cfg.brand}"><style>${css}</style>${opt.ld ? `<script type="application/ld+json">${JSON.stringify(opt.ld)}</script>` : ""}</head><body>
<div class="top"><div class="w"><span id="d">${todayStr}</span><span><a href="install.html" style="color:#fff;font-weight:700">安装到手机</a> · <a href="about.html">关于我们</a> · <a href="mailto:${cfg.contactEmail}">投稿爆料</a> · <a href="mailto:${cfg.contactEmail}">广告合作</a></span></div></div>
<header><div class="w hd"><a class="logo" href="index.html">${cfg.brand}</a><span class="slogan">${cfg.slogan}</span></div><nav><div class="w">${nav}</div></nav></header>
<div class="w">${body}</div>
<footer><div class="w"><div><a href="about.html">关于我们</a><a href="corrections.html">更正声明</a><a href="privacy.html">隐私政策</a><a href="mailto:${cfg.contactEmail}">联系编辑</a></div><p>本站新闻由编辑根据挪威公开报道和官方信息，用中文撰写的摘要与解读，每篇均注明原文出处。责任编辑：${esc(cfg.editor)} · 联系邮箱：${cfg.contactEmail}</p><p>© ${today.getFullYear()} ${cfg.brand}</p></div></footer>
<script>if("serviceWorker"in navigator){navigator.serviceWorker.register("sw.js").catch(function(){})}window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window._ip=e;var b=document.getElementById("ib");if(b)b.style.display="inline-block"});</script><script>try{var t=new Date(),w="日一二三四五六";document.getElementById("d").textContent=t.getFullYear()+"年"+(t.getMonth()+1)+"月"+t.getDate()+"日 星期"+w[t.getDay()]}catch(e){}</script><script>(function(){var el=document.getElementById("ep");if(!el)return;function z(n){return(n<10?"0":"")+n}var d=new Date(),u="https://www.hvakosterstrommen.no/api/v1/prices/"+d.getFullYear()+"/"+z(d.getMonth()+1)+"-"+z(d.getDate())+"_NO1.json";fetch(u).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(a){var now=Date.now(),c=null,lo=1e9,hi=-1e9;a.forEach(function(x){var s=new Date(x.time_start).getTime(),e=new Date(x.time_end).getTime();if(now>=s&&now<e)c=x;lo=Math.min(lo,x.NOK_per_kWh);hi=Math.max(hi,x.NOK_per_kWh)});if(!c)throw 0;el.textContent=(c.NOK_per_kWh*100).toFixed(0)+" øre";document.getElementById("epn").textContent="现在 · 今天最低 "+(lo*100).toFixed(0)+" / 最高 "+(hi*100).toFixed(0)+" øre/kWh，不含增值税和电网费"}).catch(function(){el.innerHTML='<a href="https://www.hvakosterstrommen.no/" rel="noopener" style="font-size:15px">点此查看今日电价</a>'})})()</script>
</body></html>`;
 fs.writeFileSync(path.join(out, file), html);
}

// 古书一页：自动生成"线装书封面"题图（自绘 SVG）。纸张纹理+四眼线装+题签竖排书名+朱印，按书的类别换封面颜色
const GX_THEMES = {
 "蒙学": "#9A7B4C", "四书五经": "#26364F", "诸子百家": "#6A3B28", "史书": "#4C2D22",
 "诗文与文学": "#38524F", "古典小说": "#652828", "家训与处世": "#5A4A33", "科技、地理与杂著": "#3B4A57", "补充": "#3A3836"
};
const GX_BOOKS = (() => { const m = {}; let sec = "补充"; try { for (const l of fs.readFileSync(path.join(__dirname, "guxue-booklist.md"), "utf8").split("\n")) { const h = l.match(/^##\s*[一二三四五六七八九十]+、(.+)$/); if (h) sec = h[1].trim(); const b = l.match(/^(\d+)\.\s*([^｜|]+)[｜|]([^｜|]*)[｜|]?(.*)$/); if (b) m[b[2].trim()] = { sec, no: +b[1], era: (b[4] || "").trim() }; } } catch (e) {} return m; })();
let GX_N = 0;
const guxueArt = ({ name, hook = "", label = "古书一页", sec }) => {
 const u = ++GX_N, info = GX_BOOKS[name] || {}, cover = GX_THEMES[sec || info.sec] || GX_THEMES["补充"];
 const ink = "#1E1A16", paper = "#EFE6D2", serif = "'STKaiti','KaiTi','Kaiti SC','Kaiti TC','BiauKai','Songti SC','STSong','SimSun','Noto Serif SC','Source Han Serif SC',serif";
 const ch = [...name], n = ch.length;
 const slipH = 300, step = Math.min(54, (slipH - 40) / n), fs = Math.min(46, step * 0.9), y0 = 50 + (slipH - n * step) / 2 + step * 0.78;
 const title = ch.map((c, i) => `<text x="112" y="${(y0 + i * step).toFixed(1)}" font-size="${fs.toFixed(1)}" text-anchor="middle" fill="${ink}" font-weight="700">${esc(c)}</text>`).join("");
 const hs = 26, segs = [];
 for (let seg of String(hook).split(/[，,、；;：:。]/).map(x => x.trim()).filter(Boolean)) { let c = [...seg]; while (c.length > 11) { segs.push(c.slice(0, 10)); c = c.slice(10); } segs.push(c); }
 const cols = segs.slice(0, 4), maxLen = Math.max(0, ...cols.map(c => c.length)), top = 200 - (maxLen - 1) * hs / 2;
 const hookV = cols.map((c, j) => c.map((t, i) => `<text x="${590 - j * 34}" y="${(top + i * hs).toFixed(1)}" font-size="21" text-anchor="middle" fill="${paper}" opacity=".9">${esc(t)}</text>`).join("")).join("");
 const stitch = [70, 160, 240, 330].map(y => `<circle cx="742" cy="${y}" r="3.2" fill="#0E0B08" opacity=".7"/><path d="M742 ${y} H800" stroke="#E9E1CF" stroke-width="2.2" opacity=".85"/>`).join("");
 return `<svg viewBox="0 0 800 400" role="img" aria-label="${esc(label)}：${esc(name)}${hook ? "，" + esc(hook) : ""}" style="display:block;width:100%;height:auto;margin:10px 0 18px" xmlns="http://www.w3.org/2000/svg">
<defs>
<filter id="gp${u}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .035" numOctaves="3" seed="${u + 3}" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="gq${u}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="${u + 11}" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .22 -.05"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="gs${u}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="2" seed="${u}" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 .45  0 0 0 0 .38  0 0 0 0 .28  0 0 0 .35 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<radialGradient id="gv${u}" cx=".45" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
</defs>
<rect width="800" height="400" fill="${cover}"/>
<rect width="800" height="400" fill="${cover}" filter="url(#gp${u})"/>
<rect width="800" height="400" fill="${cover}" filter="url(#gq${u})"/>
<rect width="800" height="400" fill="url(#gv${u})"/>
<rect x="728" y="0" width="72" height="400" fill="#000" opacity=".12"/><path d="M728 0 V400" stroke="#000" stroke-opacity=".35" stroke-width="1.5"/>
<path d="M742 0 V400" stroke="#E9E1CF" stroke-width="2.2" opacity=".85"/>${stitch}
<g font-family="${serif}">
<rect x="62" y="50" width="100" height="${slipH}" fill="${paper}"/>
<rect x="62" y="50" width="100" height="${slipH}" fill="${paper}" filter="url(#gs${u})"/>
<rect x="68" y="56" width="88" height="${slipH - 12}" fill="none" stroke="${ink}" stroke-width="1.2" opacity=".75"/>
${title}
<g transform="translate(190,${50 + slipH - 46})"><rect width="40" height="40" rx="2" fill="#A8231C" opacity=".88"/><rect x="3" y="3" width="34" height="34" rx="1" fill="none" stroke="${paper}" stroke-width="1" opacity=".8"/>
<text x="20" y="18" font-size="12.5" text-anchor="middle" fill="${paper}">古书</text><text x="20" y="33" font-size="12.5" text-anchor="middle" fill="${paper}">一页</text></g>
${hookV}
<text x="700" y="372" font-size="15" text-anchor="end" fill="${paper}" opacity=".6">${esc(label)}${info.no ? " · 第" + info.no + "部" : ""}</text>
</g></svg>`;
};
// 竹简版题图（自绘 SVG）：深色木案上一卷展开的竹简，两道编绳，墨书竖排，从右往左读
let GB_N = 0;
const bambooArt = ({ name, hook = "", label = "古书一页", no }) => {
 const u = ++GB_N, ink = "#1F150D", serif = "'STKaiti','KaiTi','Kaiti SC','Kaiti TC','BiauKai','Songti SC','STSong','SimSun','Noto Serif SC',serif";
 const W = 38, gap = 3, x0 = 40, N = 18, top = 34, H = 332;
 const rnd = i => { const v = Math.sin(i * 12.9898 + u * 78.233) * 43758.5453; return v - Math.floor(v); };
 // 列内容：从右往左：书名、空、钩子各段、空、标注
 const segs = []; for (let seg of String(hook).split(/[，,、；;：:。]/).map(x => x.trim()).filter(Boolean)) { let c = [...seg]; while (c.length > 10) { segs.push(c.slice(0, 9)); c = c.slice(9); } segs.push(c); }
 const cn = k => { const d = "零一二三四五六七八九"; if (k < 10) return d[k]; if (k < 20) return "十" + (k % 10 ? d[k % 10] : ""); if (k < 100) return d[Math.floor(k / 10)] + "十" + (k % 10 ? d[k % 10] : ""); return String(k); };
 const fit = (len, big) => Math.min(big ? 34 : 21, 186 / (len * (big ? 1.25 : 1.18)));
 const cols = {}; const R = N - 2; cols[R] = { t: [...name], fs: fit([...name].length, true), big: true };
 segs.slice(0, 6).forEach((s, j) => { cols[R - 2 - j] = { t: s, fs: fit(s.length) }; });
 { const t = [...(label + (no ? "第" + cn(no) + "部" : ""))]; cols[2] = { t, fs: Math.min(14, 186 / (t.length * 1.18)), dim: true }; }
 let slips = "", text = "";
 for (let i = 0; i < N; i++) {
  const x = x0 + i * (W + gap), dy = (rnd(i) - .5) * 8, h = H + (rnd(i + 50) - .5) * 10, node = top + 60 + rnd(i + 99) * (H - 120);
  slips += `<g transform="translate(${x},${(top + dy).toFixed(1)})"><rect width="${W}" height="${h.toFixed(1)}" rx="3" fill="url(#bs${u})"/><rect width="${W}" height="${h.toFixed(1)}" rx="3" fill="#B48A4E" filter="url(#bf${u})"/><path d="M2 ${(node - top).toFixed(1)} H${W - 2}" stroke="#7A5A2E" stroke-width="1.6" opacity=".55"/><path d="M2 ${(node - top + 2.5).toFixed(1)} H${W - 2}" stroke="#E9D3A0" stroke-width="1" opacity=".5"/></g>`;
  const c = cols[i]; if (c) { const step = c.fs * (c.big ? 1.25 : 1.18), y = 104 + c.fs; text += c.t.map((ch, k) => `<text x="${(x + W / 2).toFixed(1)}" y="${(y + k * step).toFixed(1)}" font-size="${c.fs.toFixed(1)}" text-anchor="middle" fill="${ink}" opacity="${c.dim ? .6 : .92}" ${c.big ? 'font-weight="700"' : ""}>${esc(ch)}</text>`).join(""); }
 }
 const cord = y => `<path d="M${x0 - 14} ${y} ${Array.from({ length: N }, (_, i) => `Q${x0 + i * (W + gap) + W / 2} ${y + (i % 2 ? 3 : -3)} ${x0 + (i + 1) * (W + gap)} ${y}`).join(" ")} L${x0 + N * (W + gap) + 12} ${y + 2}" stroke="#5B3A1E" stroke-width="3.2" fill="none"/>`;
 return `<svg viewBox="0 0 800 400" role="img" aria-label="${esc(label)}：${esc(name)}${hook ? "，" + esc(hook) : ""}" style="display:block;width:100%;height:auto;margin:10px 0 18px" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="bs${u}" x1="0" x2="1"><stop offset="0" stop-color="#A9824A"/><stop offset=".25" stop-color="#D8BC85"/><stop offset=".6" stop-color="#D2B47A"/><stop offset="1" stop-color="#9C7541"/></linearGradient>
<filter id="bf${u}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.4 .02" numOctaves="2" seed="${u + 5}" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 .35  0 0 0 0 .24  0 0 0 0 .1  0 0 0 .5 -.12"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="bw${u}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .3" numOctaves="3" seed="${u + 9}" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .6 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="bd${u}"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#000" flood-opacity=".55"/></filter>
<radialGradient id="bv${u}" cx=".5" cy=".5" r=".7"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
</defs>
<rect width="800" height="400" fill="#3A2416"/><rect width="800" height="400" fill="#3A2416" filter="url(#bw${u})"/><rect width="800" height="400" fill="url(#bv${u})"/>
<g filter="url(#bd${u})">${slips}</g>
${cord(92)}${cord(312)}
<g font-family="${serif}">${text}
<g transform="translate(${x0 + 4},${top + H - 70})"><rect width="30" height="30" rx="2" fill="#A8231C" opacity=".85"/><text x="15" y="13.5" font-size="10" text-anchor="middle" fill="#F3E3C0">古书</text><text x="15" y="25" font-size="10" text-anchor="middle" fill="#F3E3C0">一页</text></g>
</g></svg>`;
};
// 先秦两汉的书用竹简，之后的用线装书封面
const guxueCover = o => { const info = GX_BOOKS[o.name] || {}; return /(上古|西周|春秋|战国|先秦|秦|汉)/.test(info.era || "") ? bambooArt({ ...o, no: info.no }) : guxueArt(o); };
const bookName = t => { const m = String(t).match(/《([^》]+)》/); return m ? m[1] : ""; };
const bookHook = t => { const s = String(t).replace(/^.*?《[^》]+》[：:]\s*/, ""); return s === String(t) ? "" : s; };

const link = p => `${p.slug}.html`;
const item = p => `<div class="item"><a href="${link(p)}"><h3>${esc(p.title)}</h3></a><p>${esc(p.lead)}</p><div class="meta">${catName(p.cat)} · ${cn(p.date)}</div></div>`;
const side = () => `<aside class="side">
<div class="box rank"><div class="bt">最新排行</div>${posts.slice(0, 5).map((p, i) => `<a href="${link(p)}"><b>${i + 1}</b><span>${esc(p.title)}</span></a>`).join("")}</div>
<div class="box tools"><div class="bt">生活工具</div>
<div class="el"><div class="meta">今日电价 · 东部（Oslo、Drammen）</div><div id="ep" class="ep">正在读取…</div><div class="meta" id="epn">现货价，每千瓦时，不含增值税和电网费</div></div>
${cfg.fuel ? `<div class="el"><div class="meta">油价 · 全国参考价（每升）</div><div style="display:flex;gap:18px;flex-wrap:wrap"><div><div class="meta">95号汽油</div><div class="ep" style="font-size:20px">${esc(cfg.fuel.bensin)} kr</div></div><div><div class="meta">柴油</div><div class="ep" style="font-size:20px">${esc(cfg.fuel.diesel)} kr</div></div></div><div class="meta">更新：${esc(cfg.fuel.updated)} · 来源：<a href="${esc(cfg.fuel.url)}" rel="noopener" style="display:inline;color:${A}">${esc(cfg.fuel.source)}</a>，各加油站价格差别很大</div></div>` : ""}
<a href="https://ruter.no/" rel="noopener">Oslo公交实时查询（Ruter）</a><a href="https://www.vy.no/" rel="noopener">火车时刻和晚点（Vy）</a><a href="https://entur.no/" rel="noopener">全国公交火车查询（Entur）</a><a href="https://www.vegvesen.no/trafikk/" rel="noopener">路况和封路（公路局）</a><a href="https://www.yr.no/" rel="noopener">天气预报（Yr）</a><a href="https://www.hvakosterstrommen.no/" rel="noopener">全天电价走势</a><a href="https://www.drivstoffappen.no/" rel="noopener">附近加油站油价（DrivstoffAppen）</a><a href="https://eiendomnorge.no/boligprisstatistikk/" rel="noopener">每月房价统计（Eiendom Norge）</a></div>
<div class="box tools"><div class="bt">常用官网</div><a href="https://www.norges-bank.no/tema/Statistikk/Valutakurser/" rel="noopener">挪威克朗汇率（央行）</a><a href="https://www.udi.no/" rel="noopener">移民局（UDI）</a><a href="https://www.skatteetaten.no/" rel="noopener">税务局</a><a href="https://www.nav.no/" rel="noopener">福利局（NAV）</a></div>
<div class="box"><div class="bt">投稿爆料</div><p style="font-size:15px;color:#4A4A4A">身边有新鲜事、华人活动或商家开业？欢迎来信：<a href="mailto:${cfg.contactEmail}" style="color:${A}">${cfg.contactEmail}</a></p></div>
</aside>`;

// 首页
const top = posts[0];
const ticker = posts.slice(0, 4).map(p => `${p.date.slice(5).replace("-", "/")} ${esc(p.title)}`).join(" · ");
page("index.html", cfg.brand, "挪威头条：用中文报道挪威新闻，政策、移民签证、税务、经济房产、生活服务、华人社区资讯和古书导读，每篇注明原文出处。",
`<div class="tick"><span class="tag">快讯</span><span>${ticker}</span></div>
<div class="main"><div class="col">
<div class="box hero"><a href="${link(top)}"><h2>${esc(top.title)}</h2><p>${esc(top.lead)}</p><div class="meta" style="margin-top:8px">${catName(top.cat)} · ${cn(top.date)}</div></a>
<div><div class="bt">今日要闻</div><div class="list">${posts.slice(1, 7).map(p => `<a href="${link(p)}">${esc(p.title)}</a>`).join("") || '<p class="empty">更多新闻即将上线</p>'}</div></div></div>
<div class="cats">${CATS.slice(1).map(([id, n]) => { const ps = posts.filter(p => p.cat === id).slice(0, 3); return `<section class="box"><div class="bt"><a href="${id}.html">${n}</a></div><div class="list">${ps.map(p => `<a href="${link(p)}">${esc(p.title)}</a>`).join("") || '<p class="empty">本栏目文章即将上线</p>'}</div></section>`; }).join("")}</div>
<section class="box"><div class="bt">最新文章</div>${posts.slice(0, 10).map(item).join("")}</section>
</div>${side()}</div>`, { on: "home", ld: { "@context": "https://schema.org", "@type": "WebSite", name: cfg.brand, url: cfg.domain, inLanguage: "zh-CN" } });

// 栏目页
for (const [id, n] of CATS) {
 const ps = posts.filter(p => p.cat === id);
 page(id + ".html", n, `挪威头条「${n}」栏目：用中文读懂挪威的${n}新闻。`,
 `<div class="main"><div class="col"><section class="box"><div class="bt">${n}</div>${id === "guxue" ? guxueArt({ name: "古书一页", hook: "每天浓缩一部经典", label: cfg.brand, sec: "四书五经" }) : ""}${ps.map(item).join("") || '<p class="empty">本栏目文章即将上线，敬请关注。</p>'}</section></div>${side()}</div>`, { on: id, noindex: ps.length === 0 });
}

// 文章页
for (const p of posts) {
 const rel = posts.filter(x => x !== p).slice(0, 4);
 page(link(p), p.title, p.lead,
 `<div class="main"><div class="col"><article class="box">
<div class="meta"><a href="index.html">首页</a> › <a href="${p.cat}.html">${catName(p.cat)}</a></div>
<h1>${esc(p.title)}</h1><div class="meta">${cn(p.date)} · 编辑：${esc(cfg.brand)}编辑部</div>
${p.cat === "guxue" && bookName(p.title) ? guxueCover({ name: bookName(p.title), hook: bookHook(p.title) }) : ""}
<p class="lead">${esc(p.lead)}</p>
${p.points ? `<div class="pts"><strong>要点</strong><ul>${p.points.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
<div class="body">${p.body.map(x => `<p>${esc(x)}</p>`).join("")}</div>
<div class="src"><strong>原文出处</strong><ul>${p.sources.map(([t, u]) => `<li><a href="${esc(u)}" rel="noopener" target="_blank">${esc(t)}</a></li>`).join("")}</ul></div>
<p class="disc">本文由${cfg.brand}编辑根据上述公开报道和官方信息，用中文撰写摘要与解读，不代表原文媒体立场。如发现错误，请来信 ${cfg.contactEmail}，我们会及时更正。</p>
</article>
${rel.length ? `<section class="box"><div class="bt">相关阅读</div>${rel.map(item).join("")}</section>` : ""}
</div>${side()}</div>`, { on: p.cat, ld: { "@context": "https://schema.org", "@type": "NewsArticle", headline: p.title, description: p.lead, inLanguage: "zh-CN", datePublished: p.date, dateModified: p.date, author: { "@type": "Organization", name: cfg.brand }, publisher: { "@type": "Organization", name: cfg.brand } } });
}

// 固定页面
const simple = (f, t, d, h) => page(f, t, d, `<div class="main"><div class="col"><article class="box"><h1>${t}</h1><div class="body">${h}</div></article></div>${side()}</div>`);
simple("about.html", "关于我们", "挪威头条是用中文报道挪威新闻的独立网站。", `<p>${cfg.brand}是一个用中文报道挪威新闻的独立网站，读者是在挪威生活、学习和工作的华人，以及关心挪威的中文读者。</p><p>我们的做法：编辑阅读挪威媒体报道和政府、央行、移民局等官方信息，用自己的话写成中文摘要和解读，每篇文章都注明原文出处和链接，方便读者核对。我们不复制原文，也不使用未经授权的图片。</p><p>本站内容只供参考，涉及法律、税务、移民和理财的问题，请以官方信息或专业人士意见为准。</p><p>责任编辑：${esc(cfg.editor)}<br>联系邮箱：${cfg.contactEmail}</p>`);
simple("corrections.html", "更正声明", "挪威头条的更正政策。", `<p>我们尽力保证内容准确。如果您发现文章有事实错误、翻译错误或过时信息，请发邮件到 ${cfg.contactEmail}，写明文章标题和问题所在。</p><p>核实后，我们会尽快修改，并在文章中注明更正内容和日期。</p>`);
simple("privacy.html", "隐私政策", "挪威头条隐私政策。", `<p>${cfg.brand}目前不要求注册账号，也不通过表单收集您的个人信息。</p><p>网站由第三方服务商托管，服务商可能为运行和安全需要处理IP地址等技术数据。日后如果加入访问统计、广告或邮件订阅，我们会更新本政策，并在需要时请求您的同意。</p><p>如有疑问，请联系 ${cfg.contactEmail}。</p>`);
simple("install.html", "把挪威头条装到手机上", "一步一步教你把挪威头条安装到苹果或安卓手机桌面。", `<p class="lead">装好以后，手机桌面上会有一个红色的「挪威头条」图标，点开就能看新闻，和普通App一样，不占多少空间，完全免费。</p>
<p><button id="ib" onclick="window._ip&&window._ip.prompt()" style="display:none;background:${A};color:#fff;border:0;padding:12px 22px;font-size:17px;font-weight:700;cursor:pointer;font-family:inherit">一键安装到手机</button></p>
<h2 style="font-size:20px;margin:18px 0 8px">苹果手机（iPhone）</h2><ol style="font-size:17px;line-height:1.9"><li>用 <b>Safari</b> 浏览器打开 nwtoutiao.com（微信里打开的话，先点右上角「…」选「在Safari中打开」）</li><li>点屏幕下方的 <b>分享按钮</b>（方框加向上箭头）</li><li>往下滑，选 <b>「添加到主屏幕」</b></li><li>点右上角 <b>「添加」</b>，完成</li></ol>
<h2 style="font-size:20px;margin:18px 0 8px">安卓手机（三星、华为、小米等）</h2><ol style="font-size:17px;line-height:1.9"><li>用 <b>Chrome</b> 浏览器打开 nwtoutiao.com</li><li>如果页面上出现「一键安装到手机」按钮，直接点它；或者点右上角 <b>⋮</b> 菜单</li><li>选 <b>「安装应用」</b> 或 <b>「添加到主屏幕」</b></li><li>点 <b>「安装」</b>，完成</li></ol>
<p>欢迎把这个页面转发给家人朋友：<b>nwtoutiao.com/install</b></p>`);
page("404.html", "找不到页面", "页面不存在。", `<div class="main"><div class="col"><article class="box"><h1>找不到这个页面</h1><p>页面可能已删除或地址有误。<a href="index.html" style="color:${A}">返回首页</a></p></article></div></div>`, { noindex: true });

// 手机安装：图标、清单、离线缓存
for (const f of fs.readdirSync(path.join(__dirname, "static"))) fs.copyFileSync(path.join(__dirname, "static", f), path.join(out, f));
fs.writeFileSync(path.join(out, "manifest.webmanifest"), JSON.stringify({ name: cfg.brand + " - " + cfg.slogan, short_name: cfg.brand, description: "用中文报道挪威新闻：政策、移民签证、税务、交通出行和生活服务。", lang: "zh-CN", start_url: "/?app=1", scope: "/", display: "standalone", background_color: "#F4F2EF", theme_color: A, icons: [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }, { src: "icon-512.png", sizes: "512x512", type: "image/png" }, { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }] }, null, 1));
const ver = Date.now().toString(36);
fs.writeFileSync(path.join(out, "sw.js"), `const C="nwtt-${ver}";self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(["/","index.html","icon-192.png","favicon.png"])).catch(()=>{}))});self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp)).catch(()=>{});return res}).catch(()=>caches.match(r).then(m=>m||caches.match("index.html"))))});`);

// 网站地图
const urls = ["index.html", ...CATS.filter(([id]) => posts.some(p => p.cat === id)).map(([id]) => id + ".html"), ...posts.map(link), "about.html", "install.html"];
fs.writeFileSync(path.join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(f => `<url><loc>${cfg.domain}/${f === "index.html" ? "" : f.replace(/\.html$/, "")}</loc></url>`).join("")}</urlset>`);
fs.writeFileSync(path.join(out, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${cfg.domain}/sitemap.xml\n`);
console.log("built", fs.readdirSync(out).length, "files");
