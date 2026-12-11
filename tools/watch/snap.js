// one game's pages, signed out, GET only, navigation tabs only. usage: node snap.js <gameUrl> <outDir> [full]
const puppeteer = require('puppeteer'); const fs = require('fs'), path = require('path');
const URL0 = process.argv[2], OUT = process.argv[3], FULL = process.argv[4] === 'full';
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DENY = /vote|poll|predict|comment|\bpost|reply|like|follow|draft|\bbet|wager|sign|log ?in|join|share|report|check|react|karma|buy|subscribe|card|market|group|message|pane|\bapp\b|claim|collect|pack|trade|sell|\bpro\b|streak|pool|pick|scroll|search|menu|setting|profile|activity|close|scan|get the|under|over|draw|[+-]\d{2,}|%|#/i;
const ALLOW = /^(feed|game|plays|players|roster|stats|box ?score|box|team|summary|scoring|all|top|recent|lineups?|matchup|trends|insights?|season|game log|logs?|schedule|splits|overview)$/i;
(async () => {
  const proxy = process.env.HTTPS_PROXY || '';
  const b = await puppeteer.launch({ executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox', ...(proxy ? [`--proxy-server=${proxy}`] : [])] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1200 });
  await p.setRequestInterception(true);
  let blocked = 0;
  p.on('request', r => { const u = r.url(), m = r.method(); if (/realapp\.com\//.test(u) && m !== 'GET' && m !== 'OPTIONS') { blocked++; return r.abort(); } r.continue(); });
  const idx = []; let k = 0;
  p.on('response', async r => { const u = r.url(); if (!/(web|mobileweb)\.realapp\.com/.test(u) || r.request().method() !== 'GET') return; let t = null; try { t = await r.text(); } catch {} 
    const f = `r${String(++k).padStart(4, '0')}.json`; if (t && r.status() === 200) fs.writeFileSync(path.join(OUT, f), t); idx.push({ u: u.replace(/^https:\/\/[^/]+/, ''), host: new URL(u).host, st: r.status(), f: t && r.status() === 200 ? f : null, at: new Date().toISOString() }); });
  const tabs = () => p.evaluate((d, a) => { const DENY = new RegExp(d, 'i'), ALLOW = new RegExp(a, 'i'); const out = [];
    for (const el of document.querySelectorAll('div, span, button')) { const t = (el.innerText || '').trim().replace(/\s+/g, ' '); if (!t || t.length < 2 || t.length > 18 || DENY.test(t)) continue; if (el.closest('a[href]')) continue;
      const r = el.getBoundingClientRect(); if (r.width < 14 || r.height < 12 || r.y < 100 || r.y > 1150) continue; if (getComputedStyle(el).cursor !== 'pointer') continue;
      if (!(ALLOW.test(t) || /^[A-Z]{2,4}$/.test(t))) continue;
      if ([...el.querySelectorAll('div, span, button')].some(c => (c.innerText || '').trim().replace(/\s+/g, ' ') === t && getComputedStyle(c).cursor === 'pointer')) continue;
      out.push({ t, x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }); } return out; }, DENY.source, ALLOW.source);
  const scroll = async () => { await p.mouse.move(528, 720); for (let i = 0; i < 4; i++) { await p.mouse.wheel({ deltaY: 1100 }); await sleep(500); } await p.mouse.wheel({ deltaY: -9000 }); await sleep(500); };
  await p.goto(URL0, { waitUntil: 'networkidle2', timeout: 60000 }).catch(e => console.log('goto', e.message));
  await sleep(3000); await scroll();
  const title = await p.title();
  const seen = new Set(); const tl = await tabs(); const clicked = [];
  for (const o of tl.filter(o => o.x > 0 && o.t !== 'BT').slice(0, 10)) { if (seen.has(o.t)) continue; seen.add(o.t); clicked.push(o.t); await p.mouse.click(o.x, o.y); await sleep(2500); if (/\/login/.test(p.url())) { await p.goBack().catch(() => {}); await sleep(1500); } await scroll();
    if (p.url() !== URL0) { await p.goto(URL0, { waitUntil: 'networkidle2' }).catch(() => {}); await sleep(1500); } }
  for (let tries = 0; tries < 2 && !idx.some(e => /\/games\/\d+\/sport\/\w+\/stats/.test(e.u) && e.f); tries++) { await p.goto(URL0, { waitUntil: 'networkidle2' }).catch(() => {}); await sleep(3000); const t2 = (await tabs()).find(o => o.t === 'Game' && o.x > 0); if (t2) { clicked.push('Stats*'); await p.mouse.click(t2.x, t2.y); await sleep(3500); } }
  let links = [];
  if (FULL) { await p.goto(URL0, { waitUntil: 'networkidle2' }).catch(() => {}); await sleep(2000);
    links = await p.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => { const r = a.getBoundingClientRect(); return { h: a.href, t: (a.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 70), y: r.y }; }).filter(a => /^https:\/\/www\.realapp\.com\/[A-Za-z0-9]{9,14}$/.test(a.h)));
  }
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ url: URL0, title, clicked, blocked, links, idx }, null, 1));
  console.log(title, '| clicked', clicked.join(','), '| responses', idx.length, '| blocked', blocked);
  await b.close();
})();
