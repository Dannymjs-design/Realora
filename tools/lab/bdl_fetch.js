#!/usr/bin/env node
// tools/lab/bdl_fetch.js — keeps BALLDONTLIE's answers on this PC before the trial ends. Every answer is kept once, outside the repository (WORK/bdl), and nothing is asked twice.
//   WORK=<folder> node tools/lab/bdl_fetch.js [--only=nba,nhl] [--rate=4] [--until=2027-01-07T12:00:00Z] [--status] [--dry]
// The key: one line in WORK/bdl-key.txt. It is read, sent in a header to api.balldontlie.io alone, and never printed, logged or stored anywhere else. No file or an empty one: this waits for it.
// Each league has its own line and its own pace (the trial: 5 a minute a league; 4 here, 3 for the NBA in the evening, when the panel needs some). A 429 rests that league.
// Never an address with odds, props, futures, prices, fantasy or contracts in it (NO).
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { work, outside } = require('../replay/work'), { plan, day } = require('./bdl_plan');
const A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2] || '1']; }));
const W = work(), DIR = outside('BDL', path.join(W, 'bdl')), KEYF = path.join(W, 'bdl-key.txt'), RATE = +A.rate || 4, UNTIL = Date.parse(A.until || '2027-01-07T18:00:00Z');
const NO = /odds|props?\b|futures|dfs|fantasy|contract|moneyline|spread|betting|win_prob/i, HOST = process.env.BDL_TEST && /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.BDL_TEST) ? process.env.BDL_TEST : 'https://api.balldontlie.io';
const zz = ms => new Promise(r => setTimeout(r, ms)), T0 = process.env.BDL_TEST ? 0.001 : 1;
const key = () => { try { const k = fs.readFileSync(KEYF, 'utf8').replace(/^\uFEFF/, '').trim(); return /^[\w.-]{16,120}$/.test(k) ? k : ''; } catch { return ''; } };
const logF = path.join(DIR, 'fetch.log'), say = m => { const k = key(), s = `${new Date().toISOString().slice(0, 19)} ${k ? String(m).split(k).join('<key>') : m}`; console.log(s); try { fs.appendFileSync(logF, s + '\n'); } catch { /* none */ } };
/** One league's store: index.jsonl, a line an answer { p, c (cursor), at, f, n, nx }; the answers themselves gzipped, 500 a folder. */
function store(lg) {
  const D = path.join(DIR, 'raw', lg), I = path.join(D, 'index.jsonl'), m = new Map(); fs.mkdirSync(D, { recursive: true }); let n = 0;
  try { for (const l of fs.readFileSync(I, 'utf8').split('\n')) if (l) try { const x = JSON.parse(l); m.set(`${x.p}|${x.c || ''}`, x); if (x.f) n = Math.max(n, +path.basename(x.f).split('.')[0] + 1); } catch { /* a line cut short by a crash */ } } catch { /* new */ }
  const body = x => { try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(D, x.f)))); } catch { return null; } };
  return { m, has: (p, c) => m.get(`${p}|${c || ''}`), body, put(p, c, st, t) {
    let b = null; if (st === 200) b = JSON.parse(t); const x = { p, ...(c ? { c } : {}), at: Date.now(), st }; if (b) { const f = `${String(Math.floor(n / 500)).padStart(4, '0')}/${n}.json.gz`; n++; fs.mkdirSync(path.join(D, path.dirname(f)), { recursive: true }); fs.writeFileSync(path.join(D, f), zlib.gzipSync(t)); x.f = f; x.n = Array.isArray(b.data) ? b.data.length : 1; const nx = b.meta && b.meta.next_cursor; if (nx != null) x.nx = String(nx); }
    fs.appendFileSync(I, JSON.stringify(x) + '\n'); m.set(`${p}|${c || ''}`, x); return x; },
    rows(pre) { const o = []; for (const x of m.values()) if (x.f && x.p.startsWith(pre)) { const b = body(x); if (b && Array.isArray(b.data)) for (const r of b.data) o.push(r); } return o; } };
}
const etHour = () => +new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' }).format(new Date());
async function league(lg, steps, tally) {
  const S = store(lg), bad = new Map(); let next = 0, soft = 0; tally[lg] = S;
  const gap = () => 60e3 / (lg === 'nba' && (etHour() >= 18 || etHour() < 2) ? Math.min(RATE, 3) : RATE) * T0;
  async function ask(p, c) {
    if (NO.test(p)) throw new Error(`not allowed: ${p}`); const kind = p.split('?')[0];
    for (let i = 0; ;) {
      if (Date.now() > UNTIL) return null; const w = next - Date.now(); if (w > 0) await zz(w); next = Date.now() + gap();
      const k = key(); if (!k) { await zz(15e3 * T0); continue; }
      let r, t; try { r = await fetch(`${HOST}${p.replace('?x=1&', '?').replace(/\?x=1$/, '')}${c ? `${p.includes('?') ? '&' : '?'}cursor=${c}` : ''}`, { headers: { Authorization: k, Accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(60e3) }); t = await r.text(); } catch (e) { say(`${lg} no answer (${e.name})`); await zz(Math.min(300e3, 15e3 * 2 ** Math.min(i++, 5)) * T0); if (i > 40) return null; continue; }
      if (r.status === 200) { soft = 0; try { return S.put(p, c, 200, t); } catch (e) { say(`${lg} an answer that is no JSON: ${kind}`); if (++i > 3) return null; continue; } }
      if (r.status === 429) { const x = +r.headers.get('x-ratelimit-reset') * 1000 - Date.now(); const w2 = x > 0 && x < 600e3 ? x + 1500 : 65e3; if (++soft % 10 === 1) say(`${lg} 429, rests ${Math.round(w2 / 1000)} s`); await zz(w2 * T0); continue; }
      if (r.status === 401 || r.status === 403) { const n = (bad.get(kind) || 0) + 1; bad.set(kind, n); say(`${lg} ${r.status} ${kind}`); return n > 1 ? null : (await zz(30e3 * T0), ask(p, c)); }
      if (r.status >= 500) { if (++i > 4) { say(`${lg} ${r.status} given up for now: ${p.slice(0, 120)}`); return null; } await zz(30e3 * i * T0); continue; }
      say(`${lg} ${r.status} ${p.slice(0, 140)}`); return S.put(p, c, r.status, ''); // (400, 404: kept as asked, never again)
    }
  }
  async function all(p, max = 1, first = 0) { const kind = p.split('?')[0]; let c = '', snap1 = null; for (let i = 0; i < max; i++) { if ((bad.get(kind) || 0) > 1 || Date.now() > UNTIL) return; const x = S.has(p, c) || await ask(p, c); if (!x || !x.nx) return; if (first) { const b = S.body(x), R = b && Array.isArray(b.data) ? b.data : []; for (const y of R) if (y.snapshot_id != null) { if (snap1 == null) snap1 = y.snapshot_id; else if (y.snapshot_id !== snap1) return; } } c = x.nx; } if (c) say(`${lg} more than ${max} pages: ${p.slice(0, 100)}`); }
  for (const s of steps) { if (Date.now() > UNTIL) break; if (s.p) { await all(s.p, s.max, s.first); continue; } for (const e of s.wk ? s.each : [s.each]) { const R = [].concat(e).flatMap(p => S.rows(p)); const Q = s.by(R); if (R.length > 20 && !Q.length) say(`${lg} NOTHING ASKED from ${R.length} rows of ${[].concat(e)[0].slice(0, 80)}`); for (const p of Q) await all(p, s.max); } }
  say(`${lg} done: ${[...S.m.values()].filter(x => x.f).length} answers, ${[...S.m.values()].reduce((a, x) => a + (x.n || 0), 0)} rows${bad.size ? `; refused: ${[...bad.keys()].join(', ')}` : ''}`);
}
(async () => {
  const yest = day(Date.now() - 864e5), S = plan(yest), L = A.only ? A.only.split(',') : Object.keys(S);
  if (A.status) { for (const l of L) { const s = store(l), v = [...s.m.values()], k = {}; for (const x of v) if (x.f) { const q = x.p.split('?')[0].split('/').slice(3).join('/'); (k[q] = k[q] || [0, 0]); k[q][0]++; k[q][1] += x.n; } if (v.length) console.log(`${l.padEnd(11)} ${String(v.length).padStart(6)} answers  ${Object.entries(k).map(([a, b]) => `${a} ${b[1]}`).join(' · ')}`); } console.log(key() ? 'a key is there' : 'NO KEY yet'); return; }
  if (A.dry) { for (const l of L) console.log(l, S[l].length, 'steps;', S[l].filter(s => s.p).slice(0, 3).map(s => s.p).join('  ')); for (const l of L) for (const s of S[l]) if (s.p && NO.test(s.p)) throw new Error(s.p); return; }
  fs.mkdirSync(DIR, { recursive: true }); const lock = path.join(DIR, 'lock'); try { const o = +fs.readFileSync(lock, 'utf8'); process.kill(o, 0); console.error(`already running (${o})`); process.exit(3); } catch (e) { if (e.code === 'EPERM') process.exit(3); } fs.writeFileSync(lock, String(process.pid)); process.on('exit', () => { try { fs.unlinkSync(lock); } catch { /* none */ } });
  if (!key()) say('waiting for the key (one line in bdl-key.txt)'); while (!key()) { if (Date.now() > UNTIL) return; await zz(10e3 * T0); } say(`the key is there; ${L.length} leagues, ${RATE} a minute each`);
  const tally = {}, beat = setInterval(() => say(`so far: ${Object.entries(tally).map(([l, s]) => `${l} ${s.m.size}`).join(' ')}`), 30 * 60e3); await Promise.all(L.map(l => league(l, S[l], tally).catch(e => say(`${l} stopped: ${e.message}`)))); clearInterval(beat); say('all done');
})();
