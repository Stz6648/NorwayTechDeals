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
// 餐馆买卖：客户自助登广告
const ADS_ON = cfg.adsEnabled !== false; // site.config.json 里 adsEnabled: false 时整个栏目不显示
const AD_DAYS = 60;
const USER_BOARDS = [["canting", "餐馆买卖"], ["shenghuo", "日常生活"], ["tongxiang", "舟山同乡会"], ["huiguo", "回国创业"], ["jingtou", "镜头里的挪威"]];
const catName = id => (CATS.find(c => c[0] === id) || [id, id])[1];
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const WEEK = ["日", "一", "二", "三", "四", "五", "六"];
const cn = d => { const x = new Date(d + "T12:00:00Z"); return `${x.getUTCFullYear()}年${x.getUTCMonth() + 1}月${x.getUTCDate()}日`; };
const today = new Date();
const todayStr = `${today.getFullYear()}年${today.getMonth() + 1}月${today.getDate()}日 星期${WEEK[today.getDay()]}`;
const A = cfg.accent;

const css = `*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;background:#F4F2EF;color:#1F1F1F;font:16px/1.7 "PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",system-ui,sans-serif}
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
.ad{padding:16px 0;border-bottom:1px solid #ECE8E3}.ad:last-child{border-bottom:0}.ad h3{font-size:18px;line-height:1.5}.ad p{color:#3D3D3D;font-size:15px;margin:4px 0}.adt{display:inline-block;background:${A};color:#fff;font-size:13px;padding:1px 8px;margin-right:8px;vertical-align:2px}.adp{font-weight:700;color:${A}}.how{background:#FBF3F4;padding:14px 18px;font-size:15px}.how ol{margin:6px 0 0;padding-left:20px}
.btn,.btn2{font:inherit;font-size:15px;padding:8px 16px;cursor:pointer;border:1px solid ${A}}.btn{background:${A};color:#fff;font-weight:700}.btn2{background:#fff;color:${A}}.btn:disabled{opacity:.5}
.abtn{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}.fbox{background:#FBF3F4;padding:16px;margin:12px 0}.fgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 14px;position:relative}.fgrid label{display:flex;flex-direction:column;font-size:14px;color:#4A4A4A;gap:3px}.fgrid .full{grid-column:1/-1}.fgrid .chk{flex-direction:row;align-items:flex-start;gap:8px}
.fgrid input,.fgrid select,.fgrid textarea,.frow input,.frow select{font:inherit;font-size:16px;padding:7px 9px;border:1px solid #CFC8C0;background:#fff;width:100%;min-width:0}.fgrid .chk input{width:auto;margin-top:5px}
.fmsg{font-size:15px;margin-top:6px}.fmsg.ok{color:#1E6B34;font-weight:700}.fmsg.bad{color:${A};font-weight:700}
.filt{margin:16px 0 4px;padding-top:12px;border-top:1px solid #ECE8E3}.chips{display:flex;gap:6px;flex-wrap:wrap}.chip{font:inherit;font-size:14px;padding:4px 12px;border:1px solid #CFC8C0;background:#fff;cursor:pointer}.chip.on{background:${A};border-color:${A};color:#fff}
.frow{display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap}.frow select{width:auto;flex:0 1 160px}.frow input{flex:1 1 160px;width:auto}
.adimg{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}.adimg img{width:120px;height:90px;object-fit:cover;display:block;border:1px solid #ECE8E3}.btn2.sm{font-size:14px;padding:4px 12px;margin-top:8px}.ad .fbox{margin-top:8px}.adc{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:15px;margin-top:6px}.adc a{color:${A}}.ad.hl{background:#FFF8E5}#adminbox .ad .ad{border:0;padding:0}
@media(max-width:760px){.fgrid{grid-template-columns:minmax(0,1fr)}}
.disc{font-size:13px;color:#6B6B6B;margin-top:16px}
footer{background:#1F1F1F;color:#D9D9D9;font-size:13px}footer .w{padding:26px 20px;display:flex;flex-direction:column;gap:8px}footer a{color:#fff;margin-right:18px}
@media(max-width:760px){.hero,.cats{grid-template-columns:minmax(0,1fr)}.logo{font-size:30px}nav a{padding:10px 11px;font-size:15px}article.box{padding:18px}article h1{font-size:24px}}`;

function page(file, title, desc, body, opt = {}) {
 const url = cfg.domain + "/" + (file === "index.html" ? "" : file.replace(/\.html$/, ""));
 const full = title === cfg.brand ? `${cfg.brand} - ${cfg.slogan}` : `${title} | ${cfg.brand}`;
 const bl = ([f, n]) => `<a href="${f}.html"${opt.on === f ? ' class="on"' : ""}>${n}</a>`;
 const nav = `<a href="index.html"${opt.on === "home" ? ' class="on"' : ""}>首页</a>` + (ADS_ON ? USER_BOARDS.filter(([f]) => f === "tongxiang").map(bl).join("") : "") + CATS.map(([id, n]) => `<a href="${id}.html"${opt.on === id ? ' class="on"' : ""}>${n}</a>`).join("") + (ADS_ON ? USER_BOARDS.filter(([f]) => f !== "tongxiang").map(bl).join("") : "");
 const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(full)}</title><meta name="description" content="${esc(desc)}">${opt.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}"><meta name="robots" content="index,follow">`}<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="${opt.ld && opt.ld["@type"] === "NewsArticle" ? "article" : "website"}"><meta property="og:url" content="${url}"><meta property="og:locale" content="zh_CN"><link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="${A}"><link rel="icon" href="favicon.png"><link rel="apple-touch-icon" href="apple-touch-icon.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="${cfg.brand}">${opt.serif ? '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;700&display=swap" rel="stylesheet">' : ""}<style>${css}</style>${opt.ld ? `<script type="application/ld+json">${JSON.stringify(opt.ld)}</script>` : ""}</head><body>
<div class="top"><div class="w"><span id="d">${todayStr}</span><span><a href="install.html" style="color:#fff;font-weight:700">安装到手机</a> · <a href="about.html">关于我们</a> · <a href="mailto:${cfg.contactEmail}">投稿爆料</a> · <a href="mailto:${cfg.contactEmail}">广告合作</a></span></div></div>
<header><div class="w hd"><a class="logo" href="index.html">${cfg.brand}</a><span class="slogan">${cfg.slogan}</span></div><nav><div class="w">${nav}</div></nav></header>
<div class="w">${body}</div>
<footer><div class="w"><div><a href="about.html">关于我们</a><a href="corrections.html">更正声明</a><a href="privacy.html">隐私政策</a><a href="mailto:${cfg.contactEmail}">联系编辑</a></div><p>本站新闻由AI辅助，根据挪威公开报道和官方信息用中文撰写摘要与解读，自动发布，每篇均注明原文出处。${(cfg.editors || [["责任编辑", cfg.editor]]).map(([r, n]) => `${r}：${esc(n)}`).join(" · ")} · 联系邮箱：${cfg.contactEmail}</p><p>© ${today.getFullYear()} ${cfg.brand}</p></div></footer>
<script>if("serviceWorker"in navigator){navigator.serviceWorker.register("sw.js").catch(function(){})}window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window._ip=e;var b=document.getElementById("ib");if(b)b.style.display="inline-block"});</script><script>try{var t=new Date(),w="日一二三四五六";document.getElementById("d").textContent=t.getFullYear()+"年"+(t.getMonth()+1)+"月"+t.getDate()+"日 星期"+w[t.getDay()]}catch(e){}</script><script>(function(){var el=document.getElementById("ep");if(!el)return;function z(n){return(n<10?"0":"")+n}var d=new Date(),u="https://www.hvakosterstrommen.no/api/v1/prices/"+d.getFullYear()+"/"+z(d.getMonth()+1)+"-"+z(d.getDate())+"_NO1.json";fetch(u).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(a){var now=Date.now(),c=null,lo=1e9,hi=-1e9;a.forEach(function(x){var s=new Date(x.time_start).getTime(),e=new Date(x.time_end).getTime();if(now>=s&&now<e)c=x;lo=Math.min(lo,x.NOK_per_kWh);hi=Math.max(hi,x.NOK_per_kWh)});if(!c)throw 0;el.textContent=(c.NOK_per_kWh*100).toFixed(0)+" øre";document.getElementById("epn").textContent="现在 · 今天最低 "+(lo*100).toFixed(0)+" / 最高 "+(hi*100).toFixed(0)+" øre/kWh，不含增值税和电网费"}).catch(function(){el.innerHTML='<a href="https://www.hvakosterstrommen.no/" rel="noopener" style="font-size:15px">点此查看今日电价</a>'})})()</script>
${ADS_ON ? `<script src="canting.js?v=${require("crypto").createHash("md5").update(fs.readFileSync(__dirname + "/static/canting.js")).digest("hex").slice(0, 8)}" defer></script>` : ""}</body></html>`;
 fs.writeFileSync(path.join(out, file), html);
}

// 古书一页题图（自绘 SVG）：汉代以后的书画成"翻开的线装古书"，先秦两汉的书画成竹简（见 bambooArt）
const GX_THEMES = {
 "蒙学": "#9A7B4C", "四书五经": "#26364F", "诸子百家": "#6A3B28", "史书": "#4C2D22",
 "诗文与文学": "#38524F", "古典小说": "#652828", "家训与处世": "#5A4A33", "科技、地理与杂著": "#3B4A57", "补充": "#3A3836"
};
const GX_BOOKS = (() => { const m = {}; let sec = "补充"; try { for (const l of fs.readFileSync(path.join(__dirname, "guxue-booklist.md"), "utf8").split("\n")) { const h = l.match(/^##\s*[一二三四五六七八九十]+、(.+)$/); if (h) sec = h[1].trim(); const b = l.match(/^(\d+)\.\s*([^｜|]+)[｜|]([^｜|]*)[｜|]?(.*)$/); if (b) m[b[2].trim()] = { sec, no: +b[1], era: (b[4] || "").trim() }; } } catch (e) {} return m; })();
let GX_N = 0;
const guxueArt = ({ name, hook = "", quotes = [], label = "古書一頁", no }) => {
 const u = ++GX_N, ink = "#231A12", red = "#A3261C";
 const font = "'Noto Serif SC','Songti SC','STSong','SimSun','Source Han Serif SC','STKaiti','KaiTi',serif";
 const strip = s => [...String(s).replace(/[，。、；：？！“”‘’「」《》（）,.;:?!"'()\s—…·]/g, "")];
 const rnd = i => { const v = Math.sin(i * 12.9898 + u * 78.233) * 43758.5453; return v - Math.floor(v); };
 // 版面：右页 x 400-756，左页 x 44-400；版框 y 62-410；每页 8 列
 const qs0 = (quotes.length ? quotes : [name]).map(q => strip(q)).filter(q => q.length);
 const T = 62, B = 410, COLS = 8, ROWS = Math.max(9, Math.min(14, ...qs0.map(q => Math.ceil(q.length / Math.max(1, Math.ceil(q.length / 14)))))), rh = (B - T - 16) / ROWS, fs = Math.min(rh * 0.8, 28);
 const frame = (x1, x2) => { const cw = (x2 - x1) / COLS; let g = `<rect x="${x1 - 5}" y="${T - 5}" width="${x2 - x1 + 10}" height="${B - T + 10}" fill="none" stroke="${ink}" stroke-width="3.2" opacity=".85"/><rect x="${x1}" y="${T}" width="${x2 - x1}" height="${B - T}" fill="none" stroke="${ink}" stroke-width="1" opacity=".8"/>`; for (let i = 1; i < COLS; i++) g += `<path d="M${(x1 + i * cw).toFixed(1)} ${T} V${B}" stroke="${ink}" stroke-width=".8" opacity=".55"/>`; return { g, cw }; };
 const R = frame(422, 734), L = frame(66, 378);
 // 右页从右往左的列位置，然后左页
 const colX = []; for (let i = 0; i < COLS; i++) colX.push(734 - (i + .5) * R.cw); for (let i = 0; i < COLS; i++) colX.push(378 - (i + .5) * L.cw);
 let txt = "", c = 0;
 const putCol = (chars, opt = {}) => { if (c >= colX.length) return; const f = opt.fs || fs, step = opt.step || rh; chars.slice(0, Math.floor((B - T - 12) / step)).forEach((ch, k) => { txt += `<text x="${colX[c].toFixed(1)}" y="${(T + 8 + step * (k + .5) + f * .36).toFixed(1)}" font-size="${f.toFixed(1)}" text-anchor="middle" fill="${opt.color || ink}" ${opt.bold ? 'font-weight="700"' : ""} opacity="${opt.op || .9}">${esc(ch)}</text>`; }); c++; };
 // 第一列：书名（大字）+ 卷第一
 putCol([...name].slice(0, 12), { bold: true, fs: Math.min(28, (B - T - 30) / Math.max(5, [...name].length) * .85), step: Math.min(36, (B - T - 30) / Math.max(5, [...name].length)) });
 putCol(strip(label + "挪威頭條編"), { fs: Math.min(16, fs * .7), step: 22, op: .72 });
 // 名句：去标点，连续排进列里（每句另起一列）
 for (const q of qs0) { let ch = q; while (ch.length && c < COLS) { putCol(ch.slice(0, ROWS)); ch = ch.slice(ROWS); } if (c >= COLS) break; }
 // 左页最后用朱笔写钩子句（批注）
 let hookSvg = ""; { const parts = []; for (const seg of String(hook).split(/[，,、；;：:。！？?!]/).map(strip).filter(x => x.length)) { let cs = seg; while (cs.length > 9) { parts.push(cs.slice(0, 8)); cs = cs.slice(8); } parts.push(cs); }
  const P = parts.slice(0, 4), mx = Math.max(1, ...P.map(p => p.length)), st = Math.min(38, (B - T - 60) / mx), hf = st * .86, gapX = Math.max(42, st * 1.25), x0 = 222 + (P.length - 1) * gapX / 2;
  P.forEach((p, j) => p.forEach((ch, k) => { hookSvg += `<text x="${(x0 - j * gapX).toFixed(1)}" y="${(T + 40 + k * st + hf * .36).toFixed(1)}" font-size="${hf.toFixed(1)}" text-anchor="middle" fill="${red}" opacity=".88" font-family="'STKaiti','KaiTi','Kaiti SC','Noto Serif SC',serif">${esc(ch)}</text>`; })); }
 // 污渍
 let stains = ""; for (let i = 0; i < 6; i++) stains += `<ellipse cx="${(60 + rnd(i) * 680).toFixed(0)}" cy="${(50 + rnd(i + 20) * 360).toFixed(0)}" rx="${(10 + rnd(i + 40) * 40).toFixed(0)}" ry="${(8 + rnd(i + 60) * 30).toFixed(0)}" fill="#8A6A35" opacity="${(.04 + rnd(i + 80) * .06).toFixed(3)}"/>`;
 const seal = (x, y, s, a, b, yang) => `<g transform="translate(${x},${y}) rotate(${(rnd(x) - .5) * 4})" opacity=".82">${yang ? `<rect width="${s}" height="${s}" fill="none" stroke="${red}" stroke-width="3"/><text x="${s / 2}" y="${s * .43}" font-size="${s * .34}" text-anchor="middle" fill="${red}" font-family="${font}" font-weight="700">${a}</text><text x="${s / 2}" y="${s * .85}" font-size="${s * .34}" text-anchor="middle" fill="${red}" font-family="${font}" font-weight="700">${b}</text>` : `<rect width="${s}" height="${s}" fill="${red}"/><text x="${s / 2}" y="${s * .43}" font-size="${s * .34}" text-anchor="middle" fill="#F1E2C0" font-family="${font}" font-weight="700">${a}</text><text x="${s / 2}" y="${s * .85}" font-size="${s * .34}" text-anchor="middle" fill="#F1E2C0" font-family="${font}" font-weight="700">${b}</text>`}</g>`;
 return `<svg viewBox="0 0 800 460" role="img" aria-label="${esc(label)}：${esc(name)}${hook ? "，" + esc(hook) : ""}" style="display:block;width:100%;height:auto;margin:10px 0 18px" xmlns="http://www.w3.org/2000/svg">
<defs>
<filter id="gw${u}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".008 .25" numOctaves="3" seed="${u + 9}" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="gp${u}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" seed="${u + 2}" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 .42  0 0 0 0 .3  0 0 0 0 .12  0 0 0 .32 -.04"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="gc${u}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="4" seed="${u + 17}" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 .45  0 0 0 0 .32  0 0 0 0 .12  0 0 0 .5 -.18"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="gi${u}"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="${u}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.1"/></filter>
<filter id="gd${u}" x="-5%" y="-5%" width="110%" height="115%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#000" flood-opacity=".6"/></filter>
<linearGradient id="gg${u}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".12" stop-color="#000" stop-opacity="0"/><stop offset=".88" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
<linearGradient id="gm${u}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".42" stop-color="#3A2A14" stop-opacity=".28"/><stop offset=".5" stop-color="#2A1C0C" stop-opacity=".45"/><stop offset=".58" stop-color="#3A2A14" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
<radialGradient id="gv${u}" cx=".5" cy=".45" r=".75"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></radialGradient>
</defs>
<rect width="800" height="460" fill="#3B2617"/><rect width="800" height="460" fill="#3B2617" filter="url(#gw${u})"/><rect width="800" height="460" fill="url(#gv${u})"/>
<g filter="url(#gd${u})"><path d="M44 34 Q222 26 400 40 Q578 26 756 34 L760 432 Q578 424 400 438 Q222 424 40 432Z" fill="#DCC48F"/></g>
<path d="M44 34 Q222 26 400 40 Q578 26 756 34 L760 432 Q578 424 400 438 Q222 424 40 432Z" fill="#DCC48F" filter="url(#gc${u})"/>
<path d="M44 34 Q222 26 400 40 Q578 26 756 34 L760 432 Q578 424 400 438 Q222 424 40 432Z" fill="#DCC48F" filter="url(#gp${u})"/>
${stains}
<rect x="40" y="30" width="720" height="410" fill="url(#gg${u})"/>
<path d="M44 432 Q222 424 400 438 Q578 424 760 432 L760 437 Q578 430 400 444 Q222 430 40 437Z" fill="#B99B62"/>
<g filter="url(#gi${u})">${R.g}${L.g}<g font-family="${font}">${txt}</g></g>
${hookSvg}
<rect x="330" y="30" width="140" height="410" fill="url(#gm${u})"/>
${seal(696, 352, 36, "古書", "一頁", false)}${seal(92, 350, 38, "挪威", "頭條", true)}
</svg>`;
};
// 竹简卷（自绘 SVG）：米色台面上斜放一卷半展开的厚重竹简，每根竹片有厚度和侧面，左端卷起成轴，简上刻金色字，从右往左读
let GB_N = 0;
const bambooArt = ({ name, hook = "", quotes = [], label = "古書一頁", no, style = {} }) => {
 const S = Object.assign({ m: [.84, -.17, .36, .56, 46, 236], t: 11, top: ["#6A4126", "#8A5A34", "#7A4D2C", "#4A2C18"], side: ["#2E180B", "#170B04"], gold: "#E6C681", ink: false, bg: ["#E4CFA6", "#C7AB7C"], roll: true }, style);
 const u = ++GB_N, gold = S.gold, font = "'Noto Serif TC','Noto Serif SC','Songti TC','Songti SC','STSong','PMingLiU','SimSun','STKaiti','KaiTi',serif";
 const strip = s => [...String(s).replace(/[，。、；：？！“”‘’「」『』《》（）,.;:?!"'()\s—…·]/g, "")];
 const rnd = i => { const v = Math.sin(i * 12.9898 + u * 78.233) * 43758.5453; return v - Math.floor(v); };
 const N = 16, W = 38, G = 5, H = 250, RX = 78;
 const [a, b, c, d, e0, f0] = S.m, M = `matrix(${a},${b},${c},${d},${e0},${f0})`;
 const t = S.t, dy = t / (d - b * c / a), dx = -c / a * dy; // 屏幕上向下 t 像素的厚度，换算到平面坐标
 const segs = []; for (const seg of String(hook).split(/[，,、；;：:。！？?!]/).map(strip).filter(x => x.length)) { let k = seg; while (k.length > 9) { segs.push(k.slice(0, 8)); k = k.slice(8); } segs.push(k); }
 // 竹简是示意图：每根竹片从头到尾写满古文。书名在最右一根，接着是本书名句，再用《千字文》开头补满（只作装饰，正文内容在图下面）
 const FILL = strip("天地玄黃宇宙洪荒日月盈昃辰宿列張寒來暑往秋收冬藏閏餘成歲律呂調陽雲騰致雨露結為霜金生麗水玉出崑岡劍號巨闕珠稱夜光果珍李柰菜重芥薑海鹹河淡鱗潛羽翔龍師火帝鳥官人皇始制文字乃服衣裳推位讓國有虞陶唐弔民伐罪周發殷湯坐朝問道垂拱平章愛育黎首臣伏戎羌遐邇一體率賓歸王鳴鳳在竹白駒食場化被草木賴及萬方蓋此身髮四大五常恭惟鞠養豈敢毀傷");
 const PER = 13, stream = [...quotes.map(strip).flat(), ...FILL];
 const cols = [{ t: [...name], big: true }]; let pos = 0; while (cols.length < N) { cols.push({ t: stream.slice(pos, pos + PER) }); pos += PER; if (pos >= stream.length) pos = 0; }

 let body = "";
 for (let i = N - 1; i >= 0; i--) {
  const x = RX + i * (W + G), h = H + (rnd(i) - .5) * 8, y = (rnd(i + 30) - .5) * 5;
  const hull = [[x, y], [x + W, y], [x + W, y + h], [x + W + dx, y + h + dy], [x + dx, y + h + dy], [x + dx, y + dy]].map(p => p.map(v => v.toFixed(1)).join(",")).join(" ");
  body += `<polygon points="${hull}" fill="url(#bk${u})"/>`;
  body += `<rect x="${x}" y="${y.toFixed(1)}" width="${W}" height="${h.toFixed(1)}" rx="3" fill="url(#ba${u})"/><rect x="${x}" y="${y.toFixed(1)}" width="${W}" height="${h.toFixed(1)}" rx="3" fill="#3A2214" filter="url(#bf${u})"/>`;
  body += `<path d="M${x + 1.2} ${(y + 3).toFixed(1)} V${(y + h - 3).toFixed(1)}" stroke="#C49464" stroke-width="1.4" opacity=".55"/><path d="M${x + 3} ${(y + 1).toFixed(1)} H${x + W - 3}" stroke="#D4A777" stroke-width="1.2" opacity=".5"/>`;
  const nodeY = y + 70 + rnd(i + 99) * (h - 140);
  body += `<path d="M${x + 1} ${nodeY.toFixed(1)} H${x + W - 1}" stroke="#2A170B" stroke-width="2.2" opacity=".45"/><path d="M${x + 1} ${(nodeY + 2.5).toFixed(1)} H${x + W - 1}" stroke="#B88A5A" stroke-width="1" opacity=".4"/>`;
  const col = cols[N - 1 - i]; if (col) { const span = h - 22, cnt = Math.max(col.t.length, col.big ? 4 : PER), st = span / cnt, fs = Math.min(col.big ? 34 : 18, st * (col.big ? .9 : .92)); col.t.forEach((ch, k) => { const yy = y + 11 + st * (k + .5) + fs * .36; body += `<text x="${x + W / 2}" y="${(yy + 1.2).toFixed(1)}" font-size="${fs.toFixed(1)}" text-anchor="middle" fill="#0E0603" opacity="${S.ink ? 0 : .85}" font-family="${font}">${esc(ch)}</text><text x="${x + W / 2}" y="${yy.toFixed(1)}" font-size="${fs.toFixed(1)}" text-anchor="middle" fill="${gold}" opacity="${col.dim ? .72 : .96}" font-family="${font}" ${col.big ? 'font-weight="700"' : ""}>${esc(ch)}</text>`; }); }
 }
 const xe = RX + N * (W + G);
 const cord = yc => `<path d="M${RX - 8} ${yc} ${Array.from({ length: N }, (_, i) => `Q${RX + i * (W + G) + W / 2} ${yc + (i % 2 ? 2.5 : -2.5)} ${RX + (i + 1) * (W + G)} ${yc}`).join(" ")} L${xe + 12} ${yc + 4}" stroke="#2A1608" stroke-width="4.2" fill="none" opacity=".55" transform="translate(0,2)"/><path d="M${RX - 8} ${yc} ${Array.from({ length: N }, (_, i) => `Q${RX + i * (W + G) + W / 2} ${yc + (i % 2 ? 2.5 : -2.5)} ${RX + (i + 1) * (W + G)} ${yc}`).join(" ")} L${xe + 12} ${yc + 4}" stroke="#CDAA6E" stroke-width="3" fill="none"/>`;
 // 卷起的轴：粗圆柱，顶面多圈螺旋，侧面竹片竖纹
 const cx = RX / 2 - 4, R0 = 42;
 let rings = ""; for (let r = 7; r <= R0 - 2; r += 4.2) rings += `<ellipse cx="${cx + (R0 - r) * .12}" cy="0" rx="${r}" ry="${(r * .34).toFixed(1)}" fill="none" stroke="#1A0E07" stroke-width="1.8" opacity=".6"/><ellipse cx="${cx + (R0 - r) * .12}" cy="-.8" rx="${r}" ry="${(r * .34).toFixed(1)}" fill="none" stroke="#B58A5C" stroke-width=".8" opacity=".35"/>`;
 let grooves = ""; for (let k = -3; k <= 3; k++) grooves += `<path d="M${(cx + k * 10).toFixed(1)} 4 V${H - 4}" stroke="#1A0E07" stroke-width="1.2" opacity="${(.45 - Math.abs(k) * .05).toFixed(2)}"/>`;
 const roll = `<rect x="${cx - R0}" y="0" width="${R0 * 2}" height="${H}" fill="url(#br${u})"/>${grooves}<ellipse cx="${cx}" cy="${H}" rx="${R0}" ry="${(R0 * .34).toFixed(1)}" fill="#1C0F07"/><ellipse cx="${cx}" cy="0" rx="${R0}" ry="${(R0 * .34).toFixed(1)}" fill="${S.top[0]}"/>${rings}`;
 return `<svg viewBox="0 0 800 420" role="img" aria-label="${esc(label)}：${esc(name)}${hook ? "，" + esc(hook) : ""}" style="display:block;width:100%;height:auto;margin:10px 0 18px" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="bb${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${S.bg[0]}"/><stop offset="1" stop-color="${S.bg[1]}"/></linearGradient>
<radialGradient id="bv${u}" cx=".5" cy=".45" r=".8"><stop offset=".5" stop-color="#4A3418" stop-opacity="0"/><stop offset="1" stop-color="#4A3418" stop-opacity=".42"/></radialGradient>
<linearGradient id="ba${u}" x1="0" x2="1"><stop offset="0" stop-color="${S.top[0]}"/><stop offset=".22" stop-color="${S.top[1]}"/><stop offset=".55" stop-color="${S.top[2]}"/><stop offset="1" stop-color="${S.top[3]}"/></linearGradient>
<linearGradient id="bk${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${S.side[0]}"/><stop offset="1" stop-color="${S.side[1]}"/></linearGradient>
<linearGradient id="br${u}" x1="0" x2="1"><stop offset="0" stop-color="${S.side[1]}"/><stop offset=".3" stop-color="${S.top[2]}"/><stop offset=".5" stop-color="${S.top[1]}"/><stop offset=".75" stop-color="${S.top[3]}"/><stop offset="1" stop-color="${S.side[1]}"/></linearGradient>
<filter id="bf${u}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.6 .025" numOctaves="2" seed="${u + 5}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .1  0 0 0 0 .05  0 0 0 0 .02  0 0 0 .6 -.15"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<filter id="bs${u}" x="-15%" y="-15%" width="140%" height="160%"><feGaussianBlur stdDeviation="12"/></filter>
</defs>
<rect width="800" height="420" fill="url(#bb${u})"/><rect width="800" height="420" fill="url(#bv${u})"/>
<g transform="${M}"><rect x="${cx - R0}" y="20" width="${xe - cx + R0 + 20}" height="${H + 20}" fill="#2A1808" opacity="${S.shadow ?? .55}" filter="url(#bs${u})" transform="translate(${(dx * 1.6).toFixed(1)},${(dy * 1.6).toFixed(1)})"/></g>
<g transform="${M}">${body}${cord(50)}${cord(H - 50)}${S.roll ? roll : ""}</g>
<text x="772" y="402" font-size="14" text-anchor="end" fill="#5E4628" font-family="${font}">${esc(label)}${no ? " · 第" + no + "部" : ""}</text>
<g transform="translate(722,28)" opacity=".88"><rect width="44" height="44" fill="#A3261C"/><text x="22" y="19" font-size="14.5" text-anchor="middle" fill="#F1E2C0" font-family="${font}" font-weight="700">古書</text><text x="22" y="37" font-size="14.5" text-anchor="middle" fill="#F1E2C0" font-family="${font}" font-weight="700">一頁</text></g>
</svg>`;
};
// 先秦两汉的书用竹简，之后的用翻开的线装古书
const guxueCover = o => { const info = GX_BOOKS[o.key || o.name] || {}; return /(上古|西周|春秋|战国|先秦|秦|汉)/.test(info.era || "") ? bambooArt({ ...o, no: info.no }) : guxueArt(o); };
const bookName = t => { const m = String(t).match(/《([^》]+)》/); return m ? m[1] : ""; };
const bookHook = t => { const s = String(t).replace(/^.*?《[^》]+》[：:]\s*/, ""); return s === String(t) ? "" : s; };
const bookQuotes = body => (body || []).filter(x => x.startsWith("【名句】")).map(x => x.replace("【名句】", "").split("——")[0]);

const link = p => `${p.slug}.html`;
const item = p => `<div class="item"><a href="${link(p)}"><h3>${esc(p.title)}</h3></a><p>${esc(p.lead)}</p><div class="meta">${catName(p.cat)} · ${cn(p.date)}</div></div>`;
const side = () => `<aside class="side">
<div class="box rank"><div class="bt">最新排行</div>${posts.slice(0, 5).map((p, i) => `<a href="${link(p)}"><b>${i + 1}</b><span>${esc(p.title)}</span></a>`).join("")}</div>
<div class="box tools"><div class="bt">生活工具</div>
<div class="el"><div class="meta">今日电价 · 东部（Oslo、Drammen）</div><div id="ep" class="ep">正在读取…</div><div class="meta" id="epn">现货价，每千瓦时，不含增值税和电网费</div></div>
${cfg.fuel ? `<div class="el"><div class="meta">油价 · 全国参考价（每升）</div><div style="display:flex;gap:18px;flex-wrap:wrap"><div><div class="meta">95号汽油</div><div class="ep" style="font-size:20px">${esc(cfg.fuel.bensin)} kr</div></div><div><div class="meta">柴油</div><div class="ep" style="font-size:20px">${esc(cfg.fuel.diesel)} kr</div></div></div><div class="meta">更新：${esc(cfg.fuel.updated)} · 来源：<a href="${esc(cfg.fuel.url)}" rel="noopener" style="display:inline;color:${A}">${esc(cfg.fuel.source)}</a>，各加油站价格差别很大</div></div>` : ""}
<a href="https://ruter.no/" rel="noopener">Oslo公交实时查询（Ruter）</a><a href="https://www.vy.no/" rel="noopener">火车时刻和晚点（Vy）</a><a href="https://entur.no/" rel="noopener">全国公交火车查询（Entur）</a><a href="https://www.vegvesen.no/trafikk/" rel="noopener">路况和封路（公路局）</a><a href="https://www.yr.no/" rel="noopener">天气预报（Yr）</a><a href="https://www.hvakosterstrommen.no/" rel="noopener">全天电价走势</a><a href="https://www.drivstoffappen.no/" rel="noopener">附近加油站油价（DrivstoffAppen）</a><a href="https://eiendomnorge.no/boligprisstatistikk/" rel="noopener">每月房价统计（Eiendom Norge）</a></div>
<div class="box tools"><div class="bt">常用官网</div><a href="https://www.norges-bank.no/tema/Statistikk/Valutakurser/" rel="noopener">挪威克朗汇率（央行）</a><a href="https://www.udi.no/" rel="noopener">移民局（UDI）</a><a href="https://www.skatteetaten.no/" rel="noopener">税务局</a><a href="https://www.nav.no/" rel="noopener">福利局（NAV）</a></div>
${!ADS_ON ? "" : `<div class="box"><div class="bt"><a href="canting.html">餐馆买卖</a></div><div class="list" id="sideads"><p class="empty">正在读取…</p></div><p style="font-size:14px;margin-top:8px"><a href="canting.html" style="color:${A}">查看全部 ›</a></p></div>`}
<div class="box"><div class="bt">投稿爆料</div><p style="font-size:15px;color:#4A4A4A">身边有新鲜事、华人活动或商家开业？欢迎来信：<a href="mailto:${cfg.contactEmail}" style="color:${A}">${cfg.contactEmail}</a></p></div>
</aside>`;

// 首页
const top = posts[0];
const ticker = posts.slice(0, 4).map(p => `${p.date.slice(5).replace("-", "/")} ${esc(p.title)}`).join(" · ");
page("index.html", cfg.brand, "挪威头条：用中文报道挪威新闻，政策、移民签证、税务、经济房产、生活服务、华人社区资讯和古书导读，每篇注明原文出处。",
`<div class="tick"><span class="tag">快讯</span><span>${ticker}</span></div>
<div class="main"><div class="col">
<div class="box hero"><a href="${link(top)}"><h2>${esc(top.title)}</h2><p>${esc(top.lead)}</p><div class="meta" style="margin-top:8px">${catName(top.cat)} · ${cn(top.date)}</div></a>
<div><div class="bt">今日要闻</div><div class="list">${posts.slice(1, 7).map(p => `<a href="${link(p)}">${esc(p.title)}</a>`).join("") || '<p class="empty">正在建设中</p>'}</div></div></div>
<div class="cats">${CATS.slice(1).map(([id, n]) => { const ps = posts.filter(p => p.cat === id).slice(0, 3); return `<section class="box"><div class="bt"><a href="${id}.html">${n}</a></div><div class="list">${ps.map(p => `<a href="${link(p)}">${esc(p.title)}</a>`).join("") || '<p class="empty">本栏目正在建设中</p>'}</div></section>`; }).join("")}</div>
<section class="box"><div class="bt">最新文章</div>${posts.slice(0, 10).map(item).join("")}</section>
</div>${side()}</div>`, { on: "home", ld: { "@context": "https://schema.org", "@type": "WebSite", name: cfg.brand, url: cfg.domain, inLanguage: "zh-CN" } });

// 栏目页
for (const [id, n] of CATS) {
 const ps = posts.filter(p => p.cat === id); if (id === "guxue") ps.sort((a, b) => ((GX_BOOKS[a.book] || {}).no || 999) - ((GX_BOOKS[b.book] || {}).no || 999)); // 古书按成书年代排列
 page(id + ".html", n, `挪威头条「${n}」栏目：用中文读懂挪威的${n}新闻。`,
 `<div class="main"><div class="col"><section class="box"><div class="bt">${n}</div>${id === "guxue" ? guxueArt({ name: "古書一頁", hook: "每天濃縮一部經典", quotes: ["人之初性本善", "玉不琢不成器人不學不知義", "勤有功戲無益"] }) : ""}${ps.map(item).join("") || '<p class="empty">本栏目正在建设中，敬请期待。</p>'}</section></div>${side()}</div>`, { on: id, noindex: ps.length === 0, serif: id === "guxue" });
}

// 用户发布栏目（数据在 Cloudflare KV，接口 functions/api/ads.js，前端 static/canting.js）
// 公开栏目（餐馆买卖、日常生活）谁都能发；指定栏目（舟山同乡会、回国创业）只有管理员指定的发布人能发
const photoField = `<label class="full">照片（可不加，最多 5 张）<input name="photos" type="file" accept="image/*" multiple></label>`;
const honey = `<input name="website" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">`;
const head = (name, btns) => `<div class="bt" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><span>${name}</span><span class="abtn" style="margin:0">${btns}</span></div>`;
const adminBox = closed => `<section class="box" id="adminbox" hidden><div class="bt">管理员</div><div class="frow"><input id="apw" type="password" placeholder="管理员密码"><button type="button" class="btn" id="aload">读取全部</button></div>${closed ? `<div class="frow" style="margin-top:10px"><input id="pname" placeholder="新发布人名字，如 张会长"><button type="button" class="btn2" id="padd">添加发布人</button></div><div id="plist"></div>` : ""}<div id="alist"></div></section>`;

function openBoard(f, name, desc, btn, ph) {
 const fields = `<label class="full"><span>介绍 <b style="color:${A}">*</b></span><textarea name="desc" rows="9" maxlength="3000" required placeholder="${ph}"></textarea></label>
<label>国家<select name="country">${["挪威", "瑞典", "丹麦", "芬兰", "冰岛", "其他"].map(c => `<option>${c}</option>`).join("")}</select></label>`;
 const contact = `<label class="full">邮箱或电话（不公开，建议填）<input name="contact" maxlength="100"><span class="meta">有人给你留言时，用「管理我的广告」就能看到。这里填的不会公开。</span></label>`;
 page(f + ".html", name, desc,
`<div class="main" style="display:block"><div class="col"><section class="box">${head(name, `<button type="button" class="btn" data-show="postbox">${btn}</button><button type="button" class="btn2" data-show="managebox">管理我的广告</button>`)}
<div id="postbox" class="fbox" hidden><div class="bt">${btn}</div><form id="postform" class="fgrid">${fields}
${photoField}
${contact}
${honey}
<div class="full"><button type="submit" class="btn">发布</button></div><p id="postmsg" class="full fmsg"></p></form></div>
<div id="managebox" class="fbox" hidden><div class="bt">管理我的广告</div><form id="manageform" class="fgrid" onsubmit="return false">
<label>广告编号<input name="id" placeholder="编号"></label><label>管理密码<input name="password" type="password"></label>
<div class="full abtn"><button type="button" class="btn" id="mget">看留言 / 修改</button><button type="button" class="btn2" id="mrenew">续期${AD_DAYS}天</button><button type="button" class="btn2" id="mdel">删除</button></div></form>
<form id="editform" class="fgrid" hidden>${fields}${contact}<div class="full"><button type="submit" class="btn">保存修改</button></div></form><p id="managemsg" class="fmsg"></p><div id="mymsgs"></div></div>
<div id="adlist" data-board="${f}"><p class="empty">正在读取…</p></div>
</section>${adminBox(false)}</div></div>`, { on: f });
}

// 「镜头里的挪威」：谁都能发照片和抖音视频链接，马上显示，不过期；管理员可在 #admin 删除
function mediaBoard(f, name, desc) {
 page(f + ".html", name, desc,
`<div class="main" style="display:block"><div class="col"><section class="box">${head(name, `<button type="button" class="btn" data-show="postbox">发照片 / 视频</button><button type="button" class="btn2" data-show="managebox">删除我发的</button>`)}
<div id="postbox" class="fbox" hidden><div class="bt">发照片 / 视频</div><form id="postform" class="fgrid">
<label class="full"><span>标题 <b style="color:${A}">*</b></span><input name="title" maxlength="60" required placeholder="比如：今晚 Tromsø 的北极光"></label>
<label class="full">说明（可不写）<textarea name="desc" rows="4" maxlength="1000" placeholder="在哪里拍的、什么时候、想说的话"></textarea></label>
${photoField}
<label class="full">抖音视频链接（可不加）<input name="video" maxlength="500" placeholder="在抖音点「分享」→「复制链接」，粘贴到这里"><span class="meta">视频请先发到抖音，再把分享链接贴过来。照片和视频至少要有一样。</span></label>
<label>昵称（公开显示，可不写）<input name="nick" maxlength="20" placeholder="网友"></label>
<label>邮箱或电话（不公开，可不写）<input name="contact" maxlength="100"></label>
<p class="full meta">请只发自己拍的照片和视频，不要发别人的作品，也不要拍到别人的正脸或车牌。不合适的内容管理员会删除。</p>
${honey}
<div class="full"><button type="submit" class="btn">发布</button></div><p id="postmsg" class="full fmsg"></p></form></div>
<div id="managebox" class="fbox" hidden><div class="bt">删除我发的</div><form id="manageform" class="fgrid" onsubmit="return false">
<label>编号<input name="id" placeholder="编号"></label><label>管理密码<input name="password" type="password"></label>
<div class="full abtn"><button type="button" class="btn2" id="mdel">删除</button></div></form><p id="managemsg" class="fmsg"></p></div>
<div id="adlist" data-board="${f}" data-media="1"><p class="empty">正在读取…</p></div>
</section>${adminBox(false)}</div></div>`, { on: f });
}

function closedBoard(f, name, desc, kinds) {
 page(f + ".html", name, desc,
`<div class="main" style="display:block"><div class="col"><section class="box"><div class="bt">${name}</div>
<div id="postbox" class="fbox" hidden><div class="bt">发布（只有指定的人能发）</div><form id="postform" class="fgrid">
<label>发布人名字<input name="poster" maxlength="40" required></label><label>发布密码<input name="ppw" type="password" required></label>
${kinds ? `<label>类别<select name="kind">${kinds.map(k => `<option value="${k}">${k === "历届会长" ? "历届会长介绍" : k}</option>`).join("")}</select></label>` : ""}
<label class="full"><span>标题 <b style="color:${A}">*</b></span><input name="title" maxlength="80" required></label>
<label class="full"><span>内容 <b style="color:${A}">*</b></span><textarea name="desc" rows="10" maxlength="5000" required></textarea></label>
${photoField}
<div class="full"><button type="submit" class="btn">发布</button></div><p id="postmsg" class="full fmsg"></p></form></div>
<div id="managebox" hidden></div>
<div id="adlist" data-board="${f}" data-open="0"${kinds ? ` data-kinds="${kinds.join(",")}"` : ""}><p class="empty">正在读取…</p></div>
</section>${adminBox(true)}</div></div>`, { on: f });
}

if (ADS_ON) {
 openBoard("canting", "餐馆买卖", "挪威头条「餐馆买卖」：挪威华人餐馆、外卖店出售转让、求购合伙、招聘求职信息，客户自己免费发布，马上显示。", "发布转让信息", "想写什么就写什么，比如：什么样的餐馆、在哪个城市、怎么联系你。不想公开的（价格、营业额、地址等）可以不写，有人联系你时再说。");
 openBoard("shenghuo", "日常生活", "挪威头条「日常生活」：挪威华人二手买卖、租房、找人帮忙、拼车等生活小广告，免费发布，马上显示。", "发小广告", "想写什么就写什么，比如：卖什么、找什么、租房、拼车，在哪个城市，怎么联系你。");
 closedBoard("tongxiang", "舟山华人同乡会", "挪威舟山华人同乡会：历届会长介绍、同乡会消息和活动照片。", ["消息", "历届会长"]);
 closedBoard("huiguo", "回国创业", "挪威头条「回国创业」：给在挪威的华人介绍回国创业的经验和信息。");
 mediaBoard("jingtou", "镜头里的挪威", "挪威头条「镜头里的挪威」：在挪威的华人分享自己拍的照片和抖音视频，风景、生活、北极光，免费发布，马上显示。");
}

// 文章页
for (const p of posts) {
 const rel = posts.filter(x => x !== p).slice(0, 4);
 page(link(p), p.title, p.lead,
 `<div class="main"><div class="col"><article class="box">
<div class="meta"><a href="index.html">首页</a> › <a href="${p.cat}.html">${catName(p.cat)}</a></div>
<h1>${esc(p.title)}</h1><div class="meta">${cn(p.date)} · ${esc(cfg.brand)} · <span title="本文由AI辅助撰写">AI辅助撰写</span></div>
${p.cat === "guxue" && bookName(p.title) ? guxueCover({ key: p.book || bookName(p.title), name: (p.fanti && p.fanti.name) || bookName(p.title), hook: (p.fanti && p.fanti.hook) || bookHook(p.title), quotes: (p.fanti && p.fanti.quotes) || bookQuotes(p.body) }) : ""}
<p class="lead">${esc(p.lead)}</p>
${p.points ? `<div class="pts"><strong>要点</strong><ul>${p.points.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` : ""}
<div class="body">${p.body.map(x => `<p>${esc(x)}</p>`).join("")}</div>
<div class="src"><strong>原文出处</strong><ul>${p.sources.map(([t, u]) => `<li><a href="${esc(u)}" rel="noopener" target="_blank">${esc(t)}</a></li>`).join("")}</ul></div>
<p class="disc">本文由AI辅助撰写：根据上述公开报道和官方信息，用中文写成摘要与解读，自动发布，发布前未经人工逐篇审核，可能有错误或遗漏，请以原文和官方信息为准。本文不代表原文媒体立场。如发现错误，请来信 ${cfg.contactEmail}，我们会及时更正。</p>
</article>
${rel.length ? `<section class="box"><div class="bt">相关阅读</div>${rel.map(item).join("")}</section>` : ""}
</div>${side()}</div>`, { on: p.cat, serif: p.cat === "guxue", ld: { "@context": "https://schema.org", "@type": "NewsArticle", headline: p.title, description: p.lead, inLanguage: "zh-CN", datePublished: p.date, dateModified: p.date, author: { "@type": "Organization", name: cfg.brand }, publisher: { "@type": "Organization", name: cfg.brand } } });
}

// 固定页面
const simple = (f, t, d, h) => page(f, t, d, `<div class="main"><div class="col"><article class="box"><h1>${t}</h1><div class="body">${h}</div></article></div>${side()}</div>`);
simple("about.html", "关于我们", "挪威头条是用中文报道挪威新闻的独立网站。", `<p>${cfg.brand}是一个用中文报道挪威新闻的独立网站，读者是在挪威生活、学习和工作的华人，以及关心挪威的中文读者。</p><p>我们的做法：本站新闻由AI辅助撰写。AI阅读挪威媒体报道和政府、央行、移民局等官方信息，用自己的话写成中文摘要和解读，然后自动发布，发布前没有人工逐篇审核。每篇文章都注明原文出处和链接，方便读者核对。我们不复制原文，也不使用未经授权的图片。</p><p>AI写的内容可能有错误或遗漏。如果您发现问题，请发邮件告诉我们，核实后我们会尽快更正，详见<a href="corrections.html">更正声明</a>。</p><p>本站内容只供参考，涉及法律、税务、移民和理财的问题，请以官方信息或专业人士意见为准。</p><p>${(cfg.editors || [["责任编辑", cfg.editor]]).map(([r, n]) => `${r}：${esc(n)}`).join("<br>")}<br>联系邮箱：${cfg.contactEmail}</p>`);
simple("corrections.html", "更正声明", "挪威头条的更正政策。", `<p>我们尽力保证内容准确。如果您发现文章有事实错误、翻译错误或过时信息，请发邮件到 ${cfg.contactEmail}，写明文章标题和问题所在。</p><p>核实后，我们会尽快修改，并在文章中注明更正内容和日期。</p><p>本站新闻由AI辅助撰写并自动发布，发布前没有人工逐篇审核，所以请以文章所附的原文和官方信息为准。</p>`);
simple("privacy.html", "隐私政策", "挪威头条隐私政策。", `<p>${cfg.brand}不要求注册账号。新闻栏目不收集您的个人信息。</p><p>用户发布栏目（「餐馆买卖」「日常生活」「镜头里的挪威」等）：您发布时填写的标题、介绍、昵称、照片和抖音视频链接会公开显示；请不要上传别人的作品，也不要上传能认出别人（正脸、车牌等）却没有得到对方同意的照片，收到通知后我们会删除不合适的内容。「邮箱或电话」不公开，只有您自己（凭编号和管理密码）和本站管理员能看到。别人给您的留言和留下的联系方式，也只有您和管理员能看到。管理密码只保存加密后的结果；为防止滥发，我们会临时记录加密处理后的IP地址，一天后自动删除。广告到期30天后自动彻底删除，您也可以随时用编号和密码自己删除，或来信要求删除。</p><p>网站由第三方服务商托管，服务商可能为运行和安全需要处理IP地址等技术数据。日后如果加入访问统计、广告或邮件订阅，我们会更新本政策，并在需要时请求您的同意。</p><p>如有疑问，请联系 ${cfg.contactEmail}。</p>`);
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
const urls = ["index.html", ...CATS.filter(([id]) => posts.some(p => p.cat === id)).map(([id]) => id + ".html"), ...posts.map(link), ...(ADS_ON ? USER_BOARDS.map(([f]) => f + ".html") : []), "about.html", "install.html"];
fs.writeFileSync(path.join(out, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(f => `<url><loc>${cfg.domain}/${f === "index.html" ? "" : f.replace(/\.html$/, "")}</loc></url>`).join("")}</urlset>`);
fs.writeFileSync(path.join(out, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${cfg.domain}/sitemap.xml\n`);
console.log("built", fs.readdirSync(out).length, "files");
