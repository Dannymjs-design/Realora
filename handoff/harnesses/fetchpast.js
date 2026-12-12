// GET only, signed out: borrow the app's own (signed-out) request headers in the page, GET past games' stats/feed and players' seasonfeeds.
const puppeteer = require('/home/user/Realora/node_modules/puppeteer'); const fs = require('fs'), path = require('path');
const OUT = process.argv[2], IDS = process.argv[3].split(','), PIDS = (process.argv[4] || '').split(',').filter(Boolean);
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const proxy = process.env.HTTPS_PROXY || '';
  const b = await puppeteer.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox', ...(proxy ? [`--proxy-server=${proxy}`] : [])] });
  const p = await b.newPage(); await p.setRequestInterception(true);
  let hdr = null;
  p.on('request', r => { const u = r.url(), m = r.method(); if (/realapp\.com\//.test(u) && m !== 'GET' && m !== 'OPTIONS') return r.abort(); if (!hdr && /web\.realapp\.com\/games\//.test(u) && m === 'GET') hdr = r.headers(); r.continue(); });
  await p.goto('https://www.realapp.com/GJT4iOFAARbY1', { waitUntil: 'networkidle2', timeout: 60000 }).catch(() => {});
  await sleep(3000);
  if (!hdr) { console.log('no headers'); await b.close(); return; }
  const h = Object.fromEntries(Object.entries(hdr).filter(([k]) => /^real-|content-type|accept/i.test(k)));
  const get = async (u, f) => { const r = await p.evaluate(async (u, h) => { const x = await fetch(u, { method: 'GET', headers: h }); return { st: x.status, t: await x.text() }; }, u, h); console.log(f, r.st, r.t.length); if (r.st === 200) fs.writeFileSync(path.join(OUT, f), r.t); await sleep(400); };
  for (const id of IDS) { await get(`https://web.realapp.com/games/${id}/sport/nhl/stats`, `${id}_stats.json`); await get(`https://web.realapp.com/games/${id}/sport/nhl/feed?version=2&view=recent&viewFrame=default`, `${id}_feed.json`); }
  for (const id of PIDS) await get(`https://web.realapp.com/players/${id}/sport/nhl/seasonfeed`, `pl_${id}.json`);
  await b.close();
})();
