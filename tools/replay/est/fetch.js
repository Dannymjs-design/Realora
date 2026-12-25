// tools/replay/est/fetch.js — (1.83.4) every player's box line of a season, from Real's bulk list, kept in WORK/est/data. Signed out, GET only, one read
// at a time, 1.8 s after the last one ended; the page's own headers borrowed in memory (never printed, never saved) and its own reads cut off. A 403 or a
// 429 stops it for good (WORK/est/count.json says so). A read already kept is never asked again.
//   WORK=/path/outside node tools/replay/est/fetch.js <sport> <from> <to> <days a read> [--max=130] [--dry]
// An answer holds 3,000 rows at most (Real's cap): one that is full is cut, and pack.js leaves it out — read those days again, fewer at a time.
// About 12 days a read in the NBA, 9 in the NHL, 3 in soccer's busy weeks, 7 in the NFL.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const DIR = path.join(require('../work').work(), 'est'), OUT = path.join(DIR, 'data'), CF = path.join(DIR, 'count.json'), IX = path.join(DIR, 'index.jsonl');
const opt = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; }, DRY = process.argv.includes('--dry'), MAX = +opt('max', 130), GAP = 1800;
const [sp, from, to, n] = process.argv.slice(2).filter(x => !x.startsWith('--')), day = d => d.toISOString().slice(0, 10), noon = x => new Date(`${x}T12:00:00Z`);
if (!/^\w+$/.test(sp || '') || ![from, to].every(x => /^\d{4}-\d\d-\d\d$/.test(x || '')) || !(+n >= 1)) { console.error('fetch.js <sport> <from YYYY-MM-DD> <to YYYY-MM-DD> <days a read>'); process.exit(2); }
if (to >= day(new Date(Date.now() - 6 * 36e5))) { console.error('only days that are over: a game still on is no finished one'); process.exit(2); }
const HELD = require('../held').here().check(); for (let d = noon(from); d <= noon(to); d = new Date(+d + 864e5)) { const w = HELD.no(sp, { day: day(d) }); if (w) { console.error(`fetch.js: ${sp} ${day(d)}: ${w}`); process.exit(2); } } // (days whose games are kept shut)
const list = []; for (let d = noon(from); d <= noon(to);) { const e = new Date(Math.min(+noon(to), +d + (n - 1) * 864e5)); list.push(`/explore/sport/${sp}/playerboxscores/top?viewFrame=custom&viewFrameInfo=${encodeURIComponent(JSON.stringify({ beforeDate: day(e), afterDate: day(d) }))}&limit=3000`); d = new Date(+e + 864e5); }
const kept = new Set(fs.existsSync(IX) ? fs.readFileSync(IX, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(x => x.st === 200).map(x => x.p) : []), ask = list.filter(p => !kept.has(p));
console.log(`${ask.length} to read, ${list.length - ask.length} kept`); if (DRY) { for (const p of ask) console.log(decodeURIComponent(p)); process.exit(0); }
fs.mkdirSync(OUT, { recursive: true }); const C = fs.existsSync(CF) ? JSON.parse(fs.readFileSync(CF, 'utf8')) : { n: 0, stopped: '' }, save = () => fs.writeFileSync(CF, JSON.stringify(C)), sleep = ms => new Promise(r => setTimeout(r, ms));
if (C.stopped) { console.error(`stopped earlier: ${C.stopped}`); process.exit(1); }
const slim = t => { try { const j = JSON.parse(t); for (const r of j.playerBoxScores || []) for (const k of ['emojis', 'tags', 'performanceTags', 'topStats', 'value', 'brawlValue', 'breakoutPeriods', 'team', 'opponentTeam']) delete r[k]; return JSON.stringify(j); } catch { return t; } };
(async () => {
  const { chromium } = require('playwright'), browser = await chromium.launch(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {});
  try {
    let hdr = null, host = '', mine = null, page = null, at = 0, ctx = null, bad = 0;
    const open = async () => {
      if (ctx) await ctx.close().catch(() => {}); ctx = await browser.newContext(); page = await ctx.newPage(); hdr = null;
      await page.route('**/*', async route => {
        const r = route.request(), u = r.url(), m = r.method(), any = /realapp\.com\//.test(u), api = any && !/www\.realapp\.com/.test(u);
        if ((any && m !== 'GET' && m !== 'OPTIONS') || ['image', 'media', 'font'].includes(r.resourceType())) return route.abort();
        if (api && m === 'GET' && u !== mine) { if (!hdr) { const h = await r.allHeaders(); if (Object.keys(h).some(k => /^real-/i.test(k))) { hdr = Object.fromEntries(Object.entries(h).filter(([k]) => /^real-|accept/i.test(k))); host = new URL(u).origin; } } return route.abort(); }
        return route.continue();
      });
      await page.goto('https://www.realapp.com/', { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(e => console.log(`page: ${e.message}`)); for (let i = 0; i < 60 && !hdr; i++) await sleep(500); at = Date.now(); if (!hdr) throw new Error('Real\'s page made no read of its own: nothing to go by');
    };
    await open();
    for (const p of ask) {
      if (C.n >= MAX) { console.log(`${MAX} reads made: that is the limit (--max=)`); break; } if (Date.now() - at > 200000) await open(); await sleep(GAP); C.n++; save(); mine = host + p;
      const r = await page.evaluate(async ([u, h]) => { try { const x = await fetch(u, { method: 'GET', headers: h }); return { st: x.status, t: await x.text() }; } catch (e) { return { st: 0, t: String(e) }; } }, [mine, hdr]).catch(e => ({ st: -1, t: String(e) }));
      const f = `${String(C.n).padStart(3, '0')}.json.gz`; let rows = 0; try { rows = JSON.parse(r.t).playerBoxScores.length; } catch { /* (no list) */ } if (r.st === 200) fs.writeFileSync(path.join(OUT, f), zlib.gzipSync(slim(r.t)));
      fs.appendFileSync(IX, `${JSON.stringify({ st: r.st, p, rows, f })}\n`); console.log(`${C.n}: ${r.st}, ${rows} rows${rows >= 3000 ? ' — full: read these days again, fewer at a time' : ''} · ${decodeURIComponent(p).slice(9, 130)}`);
      if (r.st === 403 || r.st === 429) { C.stopped = `${r.st}`; save(); console.log('Real asked to stop: stopped for good'); break; } if (r.st !== 200 && ++bad >= 4) { console.log('four failures: stopped'); break; }
    }
  } finally { await browser.close().catch(() => {}); }
})().catch(e => { console.error(e.message); process.exit(1); });
