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

// 古书一页：自动生成古色古香的题图（自绘 SVG：宣纸底、水墨远山、松树、持卷古人、竖排书名、朱红印章）
const guxueArt = (name, sub) => {
 const ch = [...name], n = ch.length, vertical = n <= 8;
 const step = Math.min(52, 220 / n), fs = Math.min(46, step * 0.88), y0 = 150 - (n - 1) * step / 2 + fs * 0.35;
 const title = vertical ? ch.map((c, i) => `<text x="660" y="${(y0 + i * step).toFixed(1)}" font-size="${fs.toFixed(1)}" text-anchor="middle" fill="#2A2420">${esc(c)}</text>`).join("")
  : `<text x="600" y="150" font-size="36" text-anchor="middle" fill="#2A2420">${esc(name)}</text>`;
 const sc = [...sub], ss = 21, sy0 = 150 - (sc.length - 1) * ss / 2 + 7;
 const subT = vertical ? sc.map((c, i) => `<text x="598" y="${(sy0 + i * ss).toFixed(1)}" font-size="18" text-anchor="middle" fill="#6B5A44">${esc(c)}</text>`).join("")
  : `<text x="600" y="190" font-size="18" text-anchor="middle" fill="#6B5A44">${esc(sub)}</text>`;
 return `<svg viewBox="0 0 800 300" role="img" aria-label="${esc(sub)} ${esc(name)}" style="display:block;width:100%;height:auto;margin:10px 0 18px" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="pz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6EEDC"/><stop offset="1" stop-color="#EBDDBF"/></linearGradient></defs>
<rect width="800" height="300" fill="url(#pz)"/><rect x="10" y="10" width="780" height="280" fill="none" stroke="#B89B6A" stroke-width="2"/><rect x="17" y="17" width="766" height="266" fill="none" stroke="#B89B6A" stroke-width=".8"/>
<circle cx="150" cy="92" r="38" fill="#B3122A" opacity=".18"/>
<path d="M17 230 C90 170 140 150 205 190 C250 140 300 110 360 170 C400 135 450 150 490 195 C515 225 535 260 555 283 L17 283Z" fill="#3B3530" opacity=".13"/>
<path d="M17 255 C80 215 130 205 190 235 C240 200 300 185 350 225 C395 205 435 215 470 240 C490 255 505 270 520 283 L17 283Z" fill="#3B3530" opacity=".22"/>
<!-- 松树 -->
<g transform="translate(462,283)" fill="#3B3530">
<path d="M-3 0 C0 -22 -6 -44 2 -66 C6 -78 4 -90 10 -104 L14 -103 C9 -89 11 -77 7 -64 C1 -44 7 -22 5 0Z" opacity=".8"/>
<path d="M6 -78 C16 -84 26 -86 36 -84 M4 -58 C-6 -64 -16 -66 -26 -64 M9 -98 C0 -104 -10 -106 -18 -104" stroke="#3B3530" stroke-width="2.2" fill="none" opacity=".75"/>
<g opacity=".72"><ellipse cx="12" cy="-106" rx="22" ry="6"/><ellipse cx="-16" cy="-106" rx="16" ry="5"/><ellipse cx="38" cy="-87" rx="22" ry="6"/><ellipse cx="18" cy="-90" rx="12" ry="5"/><ellipse cx="-28" cy="-67" rx="20" ry="5.5"/><ellipse cx="-8" cy="-70" rx="10" ry="4"/></g>
<g opacity=".35"><ellipse cx="14" cy="-110" rx="15" ry="3.5"/><ellipse cx="40" cy="-91" rx="15" ry="3.5"/><ellipse cx="-26" cy="-71" rx="13" ry="3.5"/></g>
</g>
<!-- 石头 -->
<path d="M488 283 C490 266 500 258 515 257 C530 256 545 262 552 272 C556 278 557 281 558 283Z" fill="#3B3530" opacity=".55"/>
<!-- 古人：长袍书生，手持书卷，面向远山 -->
<g transform="translate(522,258)">
<path d="M-4 -47 C-9 -34 -13 -16 -17 0 L15 0 C12 -14 9 -32 5 -47Z" fill="#2A2420" opacity=".85"/>
<path d="M-4 -44 C-12 -38 -19 -30 -21 -24 C-18 -22 -13 -24 -9 -27 C-6 -30 -3 -34 -1 -38Z" fill="#2A2420" opacity=".85"/>
<rect x="-31" y="-31" width="14" height="5" rx="2" fill="#F6EEDC" stroke="#2A2420" stroke-width="1" transform="rotate(-18 -24 -28)"/>
<path d="M5 -44 C11 -36 14 -26 18 -16 C14 -17 11 -20 8 -25Z" fill="#2A2420" opacity=".75"/>
<path d="M-3 -30 C-1 -22 0 -12 -1 0 M3 -28 C6 -18 7 -8 8 0" stroke="#F6EEDC" stroke-width=".7" fill="none" opacity=".35"/>
<circle cx="0" cy="-53" r="5.5" fill="#2A2420" opacity=".9"/>
<path d="M-3 -58 L3 -58 L2 -63 L-2 -63Z" fill="#2A2420"/>
<path d="M3 -60 C10 -58 14 -54 17 -49" stroke="#2A2420" stroke-width="1" fill="none" opacity=".7"/>
</g>
<path d="M60 248 q10 -14 20 0 M250 232 q12 -16 24 0" stroke="#3B3530" stroke-width="1.5" fill="none" opacity=".35"/>
<g font-family="'STKaiti','KaiTi','Kaiti SC','Kaiti TC','BiauKai','Noto Serif SC','Songti SC',serif">${title}${subT}
<g transform="translate(705,212)"><rect width="56" height="56" rx="4" fill="#B3122A"/><rect x="4" y="4" width="48" height="48" rx="2" fill="none" stroke="#F6EEDC" stroke-width="1.5"/>
<text x="28" y="25" font-size="17" text-anchor="middle" fill="#F6EEDC">古书</text><text x="28" y="45" font-size="17" text-anchor="middle" fill="#F6EEDC">一页</text></g>
</g></svg>`;
};
const bookName = t => { const m = String(t).match(/《([^》]+)》/); return m ? m[1] : ""; };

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
 `<div class="main"><div class="col"><section class="box"><div class="bt">${n}</div>${id === "guxue" ? guxueArt("古书一页", "每天浓缩一部经典") : ""}${ps.map(item).join("") || '<p class="empty">本栏目文章即将上线，敬请关注。</p>'}</section></div>${side()}</div>`, { on: id, noindex: ps.length === 0 });
}

// 文章页
for (const p of posts) {
 const rel = posts.filter(x => x !== p).slice(0, 4);
 page(link(p), p.title, p.lead,
 `<div class="main"><div class="col"><article class="box">
<div class="meta"><a href="index.html">首页</a> › <a href="${p.cat}.html">${catName(p.cat)}</a></div>
<h1>${esc(p.title)}</h1><div class="meta">${cn(p.date)} · 编辑：${esc(cfg.brand)}编辑部</div>
${p.cat === "guxue" && bookName(p.title) ? guxueArt(bookName(p.title), "古书一页") : ""}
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
