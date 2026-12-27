// Tells IndexNow-search engines (Bing, Yandex, Seznam, Naver …) that a site's pages changed.
// Usage: node scripts/indexnow.js dekk us
// Reads <site>/site.config.json (domain, indexnowKey) and <site>/public/sitemap.xml.
// Checks first that the key file is live on the domain, so it only pings after the deploy is out.
const fs = require("fs"), path = require("path");
const sites = process.argv.slice(2);
if (!sites.length) { console.log("No sites given, nothing to submit."); process.exit(0); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let failed = false;
  for (const site of sites) {
    const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, "..", site, "site.config.json"), "utf8"));
    if (!cfg.indexnowKey) { console.log(`${site}: no indexnowKey, skipped`); continue; }
    const host = new URL(cfg.domain).host;
    const keyLocation = `${cfg.domain}/${cfg.indexnowKey}.txt`;
    let live = false;
    for (let i = 0; i < 10 && !live; i++) {
      try { const r = await fetch(keyLocation, { cache: "no-store" }); live = r.ok && (await r.text()).trim() === cfg.indexnowKey; } catch (e) {}
      if (!live) { console.log(`${site}: key file not live yet (${i + 1}/10)`); await sleep(30000); }
    }
    if (!live) { console.log(`${site}: key file never went live at ${keyLocation}`); failed = true; continue; }
    const xml = fs.readFileSync(path.join(__dirname, "..", site, "public", "sitemap.xml"), "utf8");
    const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim()).filter(u => new URL(u).host === host).slice(0, 10000);
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key: cfg.indexnowKey, keyLocation, urlList })
    });
    console.log(`${site}: submitted ${urlList.length} URLs, HTTP ${res.status}`);
    if (res.status !== 200 && res.status !== 202) { console.log(await res.text()); failed = true; }
  }
  process.exit(failed ? 1 : 0);
})();
