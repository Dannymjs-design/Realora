// Read-only catalogue of what Real's web app itself reads, as a signed-out visitor browsing its pages at a human pace.
// Only the app's own GETs go out (anything else to realapp.com is blocked here); request headers are never looked at.
// usage: node tools/crawl.js <sport> [maxPages]   (writes cat-<sport>.json and bodies/ into the current folder — run it from a scratch folder)
const puppeteer = require('puppeteer');
const fs = require('fs');
const sport = process.argv[2], MAXP = +(process.argv[3] || 12);
const log = s => { fs.appendFileSync(`crawl-${sport}.log`, s + '\n'); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const norm = u => { const x = new URL(u); return x.pathname.replace(/\/\d+(?=\/|$)/g, '/{id}').replace(/\/(nfl|ncaaf|nba|wnba|ncaam|ncaaw|nhl|mlb|ncaabb|soccer|tennis|ufc|golf)(?=\/|$)/g, '/{sport}') + (x.search ? '?' + [...new Set([...x.searchParams.keys()])].sort().join('&') : ''); };
const shape = (v, d = 0) => { if (v === null) return 'null'; if (Array.isArray(v)) return v.length ? `[${shape(v[0], d + 1)}]×${v.length}` : '[]'; if (typeof v === 'object') { if (d >= 3) return `{${Object.keys(v).slice(0, 50).join(',')}}`; return '{' + Object.entries(v).slice(0, 80).map(([k, x]) => `${k}:${shape(x, d + 1)}`).join(', ') + '}'; } return typeof v === 'string' ? 's' : typeof v === 'number' ? 'n' : typeof v === 'boolean' ? 'b' : typeof v; };
const DENY = /vote|poll|predict|comment|\bpost|reply|like|follow|draft|\bbet|wager|sign|log ?in|join|share|report|check|react|karma|buy|subscribe|card|market|group|message|pane|\bapp\b|claim|collect|pack|trade|sell|\bpro\b|streak|pool|pick|scroll|search|menu|setting|profile|activity|close|scan|get the|under|over|draw|[+-]\d{2,}|%|#|\d+ ?(st|nd|rd|th)\b/i;
// navigation tabs only — never anything that answers a poll, makes a prediction or opens a post
const ALLOW = /^(feed|game|schedule|plays|players|roster|stats|standings|matches|games|compare|splits|rankings|leaders|season|career|logs?|game log|info|lineups?|box ?score|box|team|advanced|summary|scoring|all|top|recent|bracket|results|fixtures|table|depth chart|injuries|news|h2h|head to head|momentum|shot ?chart|shots|drives|pitching|batting|hitting|scorebook|line score|timeline|events|passing|rushing|receiving|defense|kicking|goalies|skaters|pitchers|batters|sets|rounds|matchup|trends|insights?|ratings?|7-day|30-day|overview|regular season|playoffs|home|away|last 5|last 10|vs|conference|division|league)$/i;
const cat = fs.existsSync(`cat-${sport}.json`) ? JSON.parse(fs.readFileSync(`cat-${sport}.json`)) : {};
(async () => {
  const proxy = process.env.HTTPS_PROXY || '';
  const b = await puppeteer.launch({ executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined, args: ['--no-sandbox', ...(proxy ? [`--proxy-server=${proxy}`] : [])] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1200 });
  let blocked = 0, where = '', n = 0; const fresh = [];
  await p.setRequestInterception(true);
  p.on('request', r => { const u = r.url(), m = r.method(); if (/\/\/[^/]*realapp\.com\//.test(u) && m !== 'GET' && m !== 'OPTIONS') { blocked++; return r.abort(); } r.continue(); });
  p.on('response', async r => { const u = r.url(); if (!/(web|mobileweb)\.realapp\.com/.test(u) || r.request().method() !== 'GET') return; n++;
    const k = norm(u); let j = null; try { j = await r.json(); } catch { }
    const e = (cat[k] ||= { n: 0, st: {}, ex: u.replace(/^https:\/\/[^/]+/, ''), from: [], shape: '' });
    e.n++; e.st[r.status()] = (e.st[r.status()] || 0) + 1; if (e.from.length < 4 && !e.from.includes(where)) e.from.push(where);
    if (j && r.status() === 200) { const sh = shape(j); e.shapes ||= [];
      // keep up to five differently-shaped samples per endpoint (a game before, during and after looks different)
      if (!e.shapes.includes(sh) && e.shapes.length < 5) { e.shapes.push(sh); const f = `bodies/${sport}__${k.replace(/[^A-Za-z0-9{}]+/g, '_').slice(0, 100)}__${e.shapes.length}.json`; const txt = JSON.stringify(j); if (txt.length < 3e6) fs.writeFileSync(f, txt); (e.files ||= []).push(f); e.bytes = Math.max(e.bytes || 0, txt.length); if (sh.length > e.shape.length) { e.shape = sh; e.ex = u.replace(/^https:\/\/[^/]+/, ''); } }
      if (!fresh.includes(k)) fresh.push(k); } });
  const tabsNow = () => p.evaluate((denySrc, allowSrc) => { const DENY = new RegExp(denySrc, 'i'), ALLOW = new RegExp(allowSrc, 'i'); const out = [];
    for (const el of document.querySelectorAll('div, span, button')) { const t = (el.innerText || '').trim().replace(/\s+/g, ' '); if (!t || t.length < 2 || t.length > 18 || !/[A-Za-z]/.test(t) || DENY.test(t)) continue; if (el.closest('a[href]')) continue;
      const r = el.getBoundingClientRect(); if (r.width < 14 || r.height < 12 || r.x < 126 || r.x > 915 || r.y < 225 || r.y > 1150) continue; if (getComputedStyle(el).cursor !== 'pointer') continue;
      const cx = r.x + r.width / 2, cy = r.y + r.height / 2, top = document.elementFromPoint(cx, cy); if (!top || !(el === top || el.contains(top) || top.contains(el))) continue;
      if ([...el.querySelectorAll('div, span, button')].some(c => (c.innerText || '').trim().replace(/\s+/g, ' ') === t && getComputedStyle(c).cursor === 'pointer' && c.getBoundingClientRect().width >= 14)) continue; // keep the innermost
      out.push({ t, x: Math.round(cx), y: Math.round(cy), w: Math.round(r.width) }); }
    const rows = {}; for (const o of out) (rows[Math.round(o.y / 8)] ||= []).push(o);
    const all = Object.values(rows).filter(r => r.length >= 2 && r.length <= 14 && new Set(r.map(o => o.t)).size === r.length).map(r => r.sort((a, c) => a.x - c.x)).sort((a, c) => a[0].y - c[0].y);
    // a row is a tab bar when its labels are plain navigation words; the game bar "Feed | Game | AAA | BBB" also lets its two team tabs through
    return all.map(r => { const game = r.some(o => /^feed$/i.test(o.t)) && r.some(o => /^game$/i.test(o.t)); return r.filter(o => ALLOW.test(o.t) || (game && /^[A-Z0-9&' .-]{2,6}$/.test(o.t))); }).filter(r => r.length >= 2); }, DENY.source, ALLOW.source);
  const scrollPane = async () => { await p.mouse.move(528, 720); for (let i = 0; i < 5; i++) { await p.mouse.wheel({ deltaY: 1100 }); await sleep(380); } await p.mouse.wheel({ deltaY: -9000 }); await sleep(350); };
  const clickAt = async o => { await p.mouse.click(o.x, o.y); await sleep(2300); if (/\/login/.test(p.url())) { await p.goBack().catch(() => {}); await sleep(1500); } };
  const links = () => p.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => { const r = a.getBoundingClientRect(); return { h: a.href, t: (a.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 70), x: r.x, y: r.y }; }).filter(a => /^https:\/\/www\.realapp\.com\/[A-Za-z0-9]{9,14}$/.test(a.h) && a.x >= 120 && a.x < 920));
  const visit = async (url, tag) => {
    where = tag; fresh.length = 0; const n0 = n;
    await p.goto(url, { waitUntil: 'networkidle2', timeout: 60000 }).catch(e => log('goto failed ' + e.message));
    await sleep(2500); await scrollPane();
    const first = fresh.filter(k => !/^\/(home|homemenu|livefeed)/.test(k));
    log(`\n## ${tag} ${url}\n   title: ${(await p.title()).slice(0, 90)}\n   on load: ${first.join('  ')}`);
    const done = new Set(); let clicks = 0; const got = new Map(); const grab = async () => { for (const a of await links()) if (!got.has(a.h)) got.set(a.h, a); }; await grab();
    const rows = await tabsNow();
    for (const row of rows.slice(0, 3)) for (const o of row.slice(0, 7)) {
      if (clicks >= 12 || done.has(o.t)) continue; done.add(o.t); clicks++;
      where = `${tag} > ${o.t}`; fresh.length = 0; await clickAt(o); await grab(); await scrollPane(); await grab();
      log(`   click "${o.t}": ${fresh.filter(k => !/^\/(home|homemenu|livefeed)/.test(k)).join('  ') || '-'}`);
      const sub = (await tabsNow()).filter(r => r[0].y > o.y + 12 && !rows.some(r0 => r0.map(q => q.t).join('|') === r.map(q => q.t).join('|')));
      for (const o2 of (sub[0] || []).slice(0, 6)) { if (clicks >= 16 || done.has(o.t + '>' + o2.t)) continue; done.add(o.t + '>' + o2.t); clicks++; where = `${tag} > ${o.t} > ${o2.t}`; fresh.length = 0; await clickAt(o2); await scrollPane(); log(`      sub "${o2.t}": ${fresh.filter(k => !/^\/(home|homemenu|livefeed)/.test(k)).join('  ') || '-'}`); }
    }
    log(`   rows: ${rows.slice(0, 4).map(r => r.map(o => o.t).join(' | ')).join('  //  ').slice(0, 400)} · requests ${n - n0}`);
    fs.writeFileSync(`cat-${sport}.json`, JSON.stringify(cat));
    return [...got.values()];
  };
  const isCode = h => /^https:\/\/www\.realapp\.com\/[A-Za-z0-9]{9,14}$/.test(h);
  const gameLike = a => /\d ?: ?\d\d ?(AM|PM)|Final|\bFT\b|\d+'|\bQ\d|\bP\d|\bH\d|Top|Bot|\bEnd\b|Half|Set \d|\bF\/|pt\b/.test(a.t) && !/ · \d+[mhd]\b|\d+-\d+ ?(P\d|Q\d|H\d|\d+')/.test(a.t) && a.t.length > 12;
  let pages = 0; const seen = new Set();
  const today = await visit(`https://www.realapp.com/${sport}`, `${sport} home`); pages++;
  const days = await p.evaluate(sp => [...document.querySelectorAll('a[href]')].map(a => a.href).filter(h => new RegExp(`/${sp}/\\d{4}-\\d{2}-\\d{2}$`).test(h)), sport);
  const todayStr = new Date().toISOString().slice(0, 10), past = [...new Set(days)].filter(h => h.slice(-10) < todayStr).sort();
  let earlier = [];
  if (past.length) { earlier = await visit(past[past.length - 1], `${sport} day ${past[past.length - 1].slice(-10)}`); pages++; }
  const games = [...today.filter(gameLike).slice(0, 3), ...earlier.filter(gameLike).slice(0, 2)].filter(a => isCode(a.h) && !seen.has(a.h) && seen.add(a.h));
  log(`   games picked: ${games.map(g => g.t.slice(0, 40)).join(' || ')}`);
  const teams = [], players = [];
  for (const g of games.slice(0, 4)) { const found = await visit(g.h, `${sport} game "${g.t.slice(0, 40)}"`); pages++;
    for (const f of found) if (isCode(f.h) && !seen.has(f.h) && f.y > 120 && f.y < 245 && teams.length < 2 && !gameLike(f)) { seen.add(f.h); teams.push(f); } await sleep(1000); }
  for (const t of teams) { const found = await visit(t.h, `${sport} team "${t.t.slice(0, 30)}"`); pages++;
    for (const f of found) if (isCode(f.h) && !seen.has(f.h) && players.length < 2 && /^[A-Z][A-Za-z.'-]+ [A-Z][A-Za-z.'-]+/.test(f.t) && !gameLike(f) && !/\d+-\d+|vs|@/.test(f.t.slice(0, 30))) { seen.add(f.h); players.push(f); } await sleep(1000); }
  for (const pl of players) { await visit(pl.h, `${sport} player "${pl.t.slice(0, 30)}"`); pages++; await sleep(1000); }
  log(`\ndone ${sport}: ${pages} pages, ${n} app requests seen, ${blocked} non-GET blocked, ${Object.keys(cat).length} endpoint patterns`);
  await b.close();
})().catch(e => { log('CRASH ' + (e && e.stack || e)); process.exit(1); });
