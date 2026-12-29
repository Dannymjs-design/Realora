// tools/watch/gate.js — one door to Real for a whole swarm of pages (swarm.js): however many browsers are open on this computer, Real sees ONE
// signed-out visitor who reads two things at a time, 200 ms apart, and never the same thing twice inside its time. GET only. More memory
// means more pages looking at the same answers — never more reads.
//
// Every answer is kept on this computer (REC/<hash>/<time>.json.gz and REC/index.jsonl), so an evening can be played again afterwards with
// nothing asked of Real (makeReplay). Never commit a recording: it is Real's data.
//
//   makeGate({ browser, REC, log })  → { get(path) → { st, body, at }, stats, stop() }
//   makeReplay({ REC, now })         → the same, answered from a recording: the newest answer at or before now()
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HOME = 'https://www.realapp.com/', HDR_EVERY = 4 * 60000; // (the headers of a signed-out page stand five minutes: at ten every second five were refused, Dec 28 2026 — half the owner's evening)
/** Never asked, whoever asks: posts, polls, accounts, prices, Real's AI. */
const NEVER = /\/(?:comments|polls|predictions?|wagers|users?|intellisearch|odds|timesegments|livefeed)\b/i;
/** The same question however it was written: its parameters in one order. */
const canon = p => { const [a, q] = String(p).split('?'); return q ? `${a}?${q.split('&').sort().join('&')}` : a; };
const kindOf = p => String(p).split('?')[0].replace(/\/\d+/g, '/#');
const hash = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
/** How long an answer stands (ms). live: whether the game of the path is on; fin: over. */
function lifeOf(p, live, fin, LIVE) {
  if (/^\/games\/\d+\/sport\/\w+\/(?:stats|feed|plays|light|momentum)/.test(p)) return fin ? 1e12 : live === false ? 5 * 60000 : LIVE;
  if (/^\/home\/\w+\/day\/next/.test(p)) return 45000;
  if (/\/plays\/recent/.test(p)) return /limit=(?:50|[1-4]?\d)(?:&|$)/.test(p) ? 60000 : 20 * 60000;
  if (/news\/recent|\/players\?season=/.test(p)) return 15 * 60000;
  return 6 * 3600000;
}

/** Whose turn it is: tonight's lists and boxes, then the plays of a game, then everything that is over. */
const firstOf = k => (/^\/home\//.test(k) || /^\/games\/\d+\/sport\/\w+\/(?:stats|light)/.test(k) ? 0 : /^\/games\//.test(k) ? 1 : 2);
function makeGate({ browser, REC, log = () => {}, LIVE = 30000, HDR_PAGE = HOME }) {
  fs.mkdirSync(REC, { recursive: true });
  const mem = new Map(), fly = new Map(), G = new Map(), refused = new Set(), kinds = {}, stats = { asked: 0, reads: 0, ok: 0, shared: 0, bad: 0, e429: 0, bytes: 0, refused, kinds };
  const line = []; let seq = 0; /* who waits for a read, in turn: what is on now before any past season */
  /* an evening gone on with: what was read before still stands its time */
  try { for (const l of fs.readFileSync(path.join(REC, 'index.jsonl'), 'utf8').split('\n')) { if (!l) continue; try { const e = JSON.parse(l); mem.set(e.p, { f: path.join(REC, e.h, `${e.at}.json.gz`), at: e.at }); } catch { /* cut short */ } } } catch { /* a new one */ }
  const textOf = m => { if (m.t == null) { try { m.t = zlib.gunzipSync(fs.readFileSync(m.f)).toString(); } catch { m.t = ''; m.at = 0; } } return m.t; };
  let pg = null, hdr = null, host = '', hdrAt = 0, hdrP = null, active = 0, last = 0, hold = 0, holdTo = 0, over = false;
  async function headers() {
    const p = await browser.newPage(); let h = null, o = '';
    await p.setRequestInterception(true);
    p.on('request', r => { const u = r.url(), m = r.method(); if (/realapp\.com\//.test(u) && m !== 'GET' && m !== 'OPTIONS') return r.abort().catch(() => {});
      if (!h && m === 'GET' && /^https:\/\/(?:mobile)?web\.realapp\.com\//.test(u) && r.headers()['real-device-uuid']) { h = r.headers(); o = new URL(u).origin; } r.continue().catch(() => {}); });
    await p.goto(HDR_PAGE, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
    for (let i = 0; i < 80 && !h; i++) await sleep(500);
    if (!h) { await p.close().catch(() => {}); throw new Error('Real\'s own page made no read to borrow the signed-out headers from'); }
    hdr = Object.fromEntries(Object.entries(h).filter(([k]) => /^real-|^content-type$|^accept$/i.test(k))); host = o; hdrAt = Date.now();
    const old = pg; pg = p; if (old) setTimeout(() => old.close().catch(() => {}), 20000);
    await sleep(1500); await p.evaluate(() => { try { document.body.innerHTML = ''; } catch { /* as it is */ } }).catch(() => {});
    log(`signed out, through ${host}`);
  }
  const ready = async () => { if (hdr && Date.now() - hdrAt < HDR_EVERY) return; hdrP = hdrP || headers().finally(() => { hdrP = null; }); if (!hdr) await hdrP; else hdrP.catch(e => log(`headers: ${e.message}`)); };
  const see = g => { if (g && g.id != null && g.status) G.set(+g.id, { live: /progress|live|half|break/i.test(g.status) && !g.isClosed, fin: !!g.isClosed || /final|closed|complete/i.test(g.status) }); };
  function keep(k, body) { const t = JSON.stringify(body), h = hash(k), at = Date.now(), d = path.join(REC, h); const m = mem.get(k); if (m && textOf(m) === t) return t; try { fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, `${at}.json.gz`), zlib.gzipSync(t, { level: 3 })); fs.appendFileSync(path.join(REC, 'index.jsonl'), JSON.stringify({ at, h, p: k }) + '\n'); } catch (e) { log(`not kept: ${e.message}`); } return t; }
  async function read(k, again = false) {
    await ready();
    const me = { pr: firstOf(k), n: seq++ }; line.push(me); while (!over && (active >= 2 || Date.now() < holdTo || Date.now() - last < 200 || line.some(x => x.pr < me.pr || (x.pr === me.pr && x.n < me.n)))) await sleep(20);
    line.splice(line.indexOf(me), 1); if (over) return { st: 0, body: null };
    active++; last = Date.now(); stats.reads++; let r;
    try { r = await pg.evaluate(async (u, h) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 25000); try { const x = await fetch(u, { method: 'GET', headers: h, signal: c.signal }); return { st: x.status, t: await x.text() }; } catch (e) { return { st: 0, t: String(e) }; } finally { clearTimeout(t); } }, host + k, hdr); } catch (e) { r = { st: 0, t: String(e) }; hdr = null; }
    active--; const kd = kindOf(k), n = kinds[kd] = kinds[kd] || {}; n[r.st] = (n[r.st] || 0) + 1;
    if (r.st === 429) { stats.e429++; hold = Math.min(300000, hold ? hold * 2 : 15000); holdTo = Date.now() + hold; log(`Real asked to slow down: nothing for ${hold / 1000} s`); return { st: 429, body: null }; }
    if ((r.st === 401 || r.st === 403) && n[200] && !again && Date.now() - hdrAt > 30000) { stats.bad++; hdrAt = 0; hdrP = hdrP || headers().finally(() => { hdrP = null; }); await hdrP.catch(e => log(`headers: ${e.message}`)); return read(k, true); } /* (it answered before: the headers ran out) */
    if (r.st !== 200) { stats.bad++; if ((r.st === 401 || r.st === 403) && n[r.st] >= 3 && !n[200]) refused.add(kd); return { st: r.st, body: null }; }
    hold = 0; stats.ok++; stats.bytes += r.t.length; let b; try { b = JSON.parse(r.t); } catch { return { st: 502, body: null }; }
    if (/^\/home\//.test(k)) { const walk = (o, d) => { if (!o || typeof o !== 'object' || d > 6) return; if (o.awayTeamId != null && o.status) see(o); for (const v of Array.isArray(o) ? o : Object.values(o)) walk(v, d + 1); }; walk(b, 0); } else if (b && b.game) see(b.game);
    const t = keep(k, b), at = Date.now(); mem.set(k, { t, at }); while (mem.size > 6000) mem.delete(mem.keys().next().value);
    return { st: 200, body: t, at };
  }
  /** GET a path of Real's API. Within its time the answer held is given; two asks of one path are one read. → { st, body: the JSON as text, at } */
  async function get(p) {
    stats.asked++; const k = canon(p); if (NEVER.test(k) || !/^\/[\w/-]+(?:\?[^\s]*)?$/.test(k)) return { st: 401, body: null };
    const gid = +(/^\/games\/(\d+)\//.exec(k) || [])[1] || 0, g = gid ? G.get(gid) || {} : {}, m = mem.get(k);
    if (m && Date.now() - m.at < lifeOf(k, gid ? g.live : null, g.fin && m.at > (g.finAt = g.finAt || Date.now()), LIVE) && textOf(m)) { stats.shared++; return { st: 200, body: m.t, at: m.at }; }
    if (/\/light$/.test(k) && refused.has(kindOf(k))) return light(gid, k);
    if (refused.has(kindOf(k))) return { st: 401, body: null };
    if (fly.has(k)) { stats.shared++; return fly.get(k); }
    const f = read(k).finally(() => fly.delete(k)); fly.set(k, f); const r = await f;
    if (r.st === 401 && /\/light$/.test(k)) return light(gid, k);
    return r.st === 200 || !m || !textOf(m) ? r : { st: 200, body: m.t, at: m.at };
  }
  /** Signed out Real refuses /light: the same game out of its feed, which has it whole. */
  async function light(gid, k) { const sp = (/\/sport\/(\w+)\//.exec(k) || [])[1], r = await get(`/games/${gid}/sport/${sp}/feed?version=2&view=scoring&viewFrame=default`); if (r.st !== 200) return r; try { const j = JSON.parse(r.body); return j.game ? { st: 200, body: JSON.stringify({ game: j.game }), at: r.at } : { st: 404, body: null }; } catch { return { st: 502, body: null }; } }
  return { get, stats, state: id => G.get(+id) || null, stop() { over = true; } };
}

/** An evening played again: nothing is asked of Real. now(): the clock of the evening (ms). */
function makeReplay({ REC, now }) {
  const ix = new Map(), files = new Map(), stats = { asked: 0, missing: {} };
  for (const l of fs.readFileSync(path.join(REC, 'index.jsonl'), 'utf8').split('\n')) { if (!l) continue; try { const e = JSON.parse(l); if (!ix.has(e.p)) ix.set(e.p, []); ix.get(e.p).push(e); } catch { /* a line cut short */ } }
  const rd = e => { const f = path.join(REC, e.h, `${e.at}.json.gz`); if (!files.has(f)) { files.set(f, zlib.gunzipSync(fs.readFileSync(f)).toString()); while (files.size > 1500) files.delete(files.keys().next().value); } return files.get(f); };
  async function get(p) {
    stats.asked++; const k = canon(p); if (NEVER.test(k)) return { st: 401, body: null };
    const L = ix.get(k), t = now(); if (L) { let e = null; for (const x of L) if (x.at <= t) e = x; const early = !e && !/^\/games\/|^\/home\//.test(k); if (!e && early) e = L[0]; if (e) return { st: 200, body: rd(e), at: e.at }; }
    const m = /^\/games\/(\d+)\/sport\/(\w+)\/light$/.exec(k); if (m) { const r = await get(`/games/${m[1]}/sport/${m[2]}/feed?version=2&view=scoring&viewFrame=default`); if (r.st === 200) { const j = JSON.parse(r.body); return { st: 200, body: JSON.stringify({ game: j.game }), at: r.at }; } }
    const kd = kindOf(k); stats.missing[kd] = (stats.missing[kd] || 0) + 1; return { st: 404, body: null };
  }
  const at = [...ix.values()].flat().map(e => e.at); return { get, stats, state: () => null, from: at.reduce((a, b) => Math.min(a, b), Infinity), to: at.reduce((a, b) => Math.max(a, b), 0), stop() {} };
}
module.exports = { makeGate, makeReplay, canon, kindOf, NEVER };
