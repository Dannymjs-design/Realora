const puppeteer = require('puppeteer'); const fs = require('fs');
const sport = process.argv[2] || 'nba';
(async () => {
  const proxy = process.env.HTTPS_PROXY || '';
  const b = await puppeteer.launch({ executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox', ...(proxy ? [`--proxy-server=${proxy}`] : [])] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1200 });
  await p.setRequestInterception(true);
  p.on('request', r => { const u = r.url(), m = r.method(); if (/realapp\.com\//.test(u) && m !== 'GET' && m !== 'OPTIONS') return r.abort(); r.continue(); });
  const got = [];
  p.on('response', async r => { const u = r.url(); if (!/(web|mobileweb)\.realapp\.com/.test(u) || r.request().method() !== 'GET') return; let j = null; try { j = await r.json(); } catch {} got.push({ u, st: r.status(), j }); });
  await p.goto(`https://www.realapp.com/${sport}`, { waitUntil: 'networkidle2', timeout: 60000 }).catch(e => console.log('goto', e.message));
  await new Promise(r => setTimeout(r, 4000));
  const links = await p.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => ({ h: a.href, t: (a.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 90) })).filter(a => /^https:\/\/www\.realapp\.com\/[A-Za-z0-9]{9,14}$/.test(a.h)));
  fs.writeFileSync(`find-${sport}.json`, JSON.stringify({ links, got }, null, 1));
  console.log(links.map(l => l.h + ' ' + l.t).join('\n'));
  console.log(got.map(g => g.st + ' ' + g.u.replace(/^https:\/\/[^/]+/, '')).join('\n'));
  await b.close();
})();
