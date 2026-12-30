// 1.70.4 — the ceiling: the panel's saved data kept under what Tampermonkey can start it with.
// The user, Dec 19 2026: "panel isnt poping up for me" — the page's console: "Unchecked runtime.lastError: Message exceeded maximum
// allowed size of 64MiB" ×201. Tampermonkey starts a script by handing it its code and every value it keeps in one message, and Chrome
// refuses one over 64 MiB (Tampermonkey 5.5.1's own code read; reproduced on it: 75 MB kept never ran, 59 MB did). 1.70.3 let the
// summaries cache alone keep 60 MB and Real's answers 48 MB. Each check below fails on 1.70.3 (RP_FILE=<its copy>), but the guards.
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const NAMES = ['storeMeasure', 'storeStatNow', 'storeRoom', 'storeAuto', 'sendLen', 'STORE_CODE', 'STORE_LIMIT', 'cacheFlush', 'cachePut', 'cacheIndex', 'raSweep', 'raChunks', 'slimOld',
  'storeFam', 'storeHtml', 'storeTotalTxt', 'STORE_CAP', 'STORE_TO', 'STORE_WARN', 'STORE_AUTO', 'CACHE_BYTES', 'RA_MAX', 'cur', 'diagReport', 'CACHE_KEEP', 'DROP_DAYS', 'STORE_SETTLE', 'cacheTrimTo', 'wlTrim', 'footTop'];
const has = n => new RegExp(`\\b(?:function ${n}\\b|const ${n}\\b|${n} = )`).test(SRC);
const L = (st, o = {}) => { try { return load(NAMES.filter(has), st, { file: FILE, ...o }); } catch (e) { return { err: e.message }; } };
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + e.message]; } check(what, !!r[0], r[1]); };
const MiB64 = 64 * 1048576, big = n => 'x'.repeat(n);
const VER = 'test'; // (the loader's GM_info version)

// ---- 1. the budget fits in Chrome's 64 MiB with the script itself, each value counted as Tampermonkey's message carries it
const scriptSent = Buffer.byteLength(JSON.stringify(SRC)); // (the script's own code as the message carries it)
{
  const S = L({});
  T('1a. a ceiling of its own (STORE_CAP, as sent) that fits in 64 MiB beside the script as sent, with 8 MB to spare; the warning (STORE_WARN) beside it too; STORE_CODE leaves the script 2 MB to grow (13 MB — the script is 10.0 MB as sent; 11 from 1.84.0, 12 from 1.84.45; only the words of its two warnings read it)', () => [Number.isFinite(S.STORE_CAP) && S.STORE_CAP + scriptSent + 8e6 < MiB64 && S.STORE_WARN + scriptSent < MiB64 && S.STORE_CODE >= scriptSent + 2e6 && S.STORE_WARN + S.STORE_CODE <= MiB64 && S.STORE_LIMIT === MiB64, { cap: S.STORE_CAP, warn: S.STORE_WARN, code: S.STORE_CODE, script: scriptSent }]);
  // what a value costs as sent: its key and the kept string ('o' + JSON) written as JSON strings, in UTF-8, the colon and the comma
  const indep = (k, body) => Buffer.byteLength(JSON.stringify(k)) + Buffer.byteLength(JSON.stringify('o' + body)) + 2;
  const bodies = ['{"a":1}', JSON.stringify({ why: 'He\'s "hot" — 3 of 4 · é ü ñ', path: 'C:\\x', e: '🏀 ok' }), JSON.stringify({ t: 'a\nb\tc' }), 'raw\u0001ctl\nline "q" \\ é — 🏀', '', JSON.stringify(Array.from({ length: 50 }, (_, i) => ({ market: `Points ${i}`, pick: 'Over 24.5', why: 'He’s averaged “26” — at home' })))];
  T('1e. sendLen: exactly what the message carries of a value — quotes, backslashes, control letters, accents, dashes and emoji (none before: the stored JSON length, 1.1–1.5× under it)', () => { const r = bodies.map(b => [S.sendLen ? S.sendLen('pred:nba:123', b) : -1, indep('pred:nba:123', b)]); return [r.every(([a, b]) => a === b), r]; });
  T('1b. the cache\'s own cap and Real\'s answers\' each under the ceiling (60 MB and 48 MB before)', () => [S.CACHE_BYTES <= S.STORE_CAP && S.RA_MAX <= S.STORE_CAP && S.CACHE_BYTES <= 24e6 && S.RA_MAX <= 24e6, { cache: S.CACHE_BYTES, ra: S.RA_MAX }]);
  T('1c. Real\'s answers counted as their own family (not "settings & small")', () => [S.storeFam('ra:c:1:2:x') === "Real's answers" && S.storeFam('ra:st') === "Real's answers", S.storeFam('ra:c:1:2:x')]);
  T('1d. (guard) the other families as they were', () => [S.storeFam('learn:nba') === 'learner' && S.storeFam('pred:nba:1') === 'saved readings' && S.storeFam('pbp2:nba:1') === 'Real summaries cache' && S.storeFam('wl:nba:1:0') === 'watch log' && S.storeFam('settings') === 'settings & small', 1]);
}

// ---- 2. between measures each growing family keeps to the room the budget leaves it
{
  const st = { storeStat: { at: Date.now(), ver: VER, total: 34e6, sent: 40e6, fam: { 'Real summaries cache': { n: 1, bytes: 16e6, sent: 18e6 }, 'saved readings': { n: 3, bytes: 18e6, sent: 22e6 } } } };
  const S = L(st);
  T('2a. storeRoom: the ceiling as sent less everything else as last measured, in the family\'s own stored bytes', () => [Math.abs(S.storeRoom('Real summaries cache') - (S.STORE_CAP - 22e6) * 16 / 18) < 1, S.storeRoom && S.storeRoom('Real summaries cache')]);
  T('2b. the cache\'s flush keeps to that room: three 8 MB summaries where the room is 23 MB — the oldest goes', () => {
    for (const k of ['gfeed:1', 'gfeed:2', 'gfeed:3']) { S.cachePut(k, big(8e6)); S.cacheFlush(); }
    const keep = ['gfeed:1', 'gfeed:2', 'gfeed:3'].filter(k => k in st);
    return [keep.join() === 'gfeed:2,gfeed:3', keep];
  });
  const st2 = { storeStat: { at: Date.now(), ver: VER, total: 36e6, sent: 44e6, fam: { "Real's answers": { n: 3, bytes: 18e6, sent: 18e6 }, 'saved readings': { n: 3, bytes: 18e6, sent: 26e6 } } } }, t0 = Date.now();
  for (let i = 0; i < 3; i++) st2[`ra:c:${t0 - (3 - i) * 1000}:6000000:x${i}`] = [[t0, '/games/1/sport/nba/light', '{}', 1]];
  const S2 = L(st2);
  T('2c. Real\'s answers\' sweep keeps to its room: 18 MB kept where the room is 22 MB, 6 MB more coming — the oldest goes', () => { S2.raSweep(6e6); const left = Object.keys(st2).filter(k => /^ra:c:/.test(k)).map(k => k.split(':').pop()); return [left.join() === 'x1,x2', left]; });
  const st6 = { flowidx2: JSON.stringify(Array.from({ length: 1000 }, (_, i) => [`pbp2:nba:${i}`, 5e4])) }; for (let i = 0; i < 1000; i++) st6[`pbp2:nba:${i}`] = 'x';
  const S6 = L(st6); S6.cachePut('pbp2:nba:new', 'y'); S6.cacheFlush();
  const n6 = Object.keys(st6).filter(k => /^pbp2:/.test(k)).length;
  T('2g. one flush deletes at most 300 summaries (the cap\'s fall from 60 to 24 MB never deletes thousands in one go)', () => [n6 === 1001 - 300 && !('pbp2:nba:299' in st6) && 'pbp2:nba:300' in st6, n6]);
  const st3 = {}, S3 = L(st3);
  T('2d. (guard) no measure yet: the family\'s own cap holds (no room of the budget\'s)', () => [S3.storeRoom ? S3.storeRoom('Real summaries cache') === Infinity : true, 1]);
  const st4 = { storeStat: { at: Date.now(), ver: '1.70.3', total: 34e6, fam: { 'Real summaries cache': { n: 1, bytes: 16e6 }, 'settings & small': { n: 3, bytes: 18e6 } } } }, S4 = L(st4);
  // (review of 1.70.4, finding 4: an older version's measure counts its families otherwise — Real's answers were "settings & small" — so
  //  the room it gives a family can be far too small; the families' own caps hold until this version has measured)
  T('2e. an older version\'s measure: no room of the budget\'s — the families\' own caps hold until this version measures', () => [S4.storeRoom ? S4.storeRoom("Real's answers") === Infinity && S4.storeRoom('Real summaries cache') === Infinity : false, S4.storeRoom && S4.storeRoom("Real's answers")]);
  const st5 = { storeStat: { at: Date.now(), ver: VER, total: 44e6, sent: 50e6, fam: { 'Real summaries cache': { n: 1, bytes: 4e6, sent: 4e6 }, 'saved readings': { n: 3, bytes: 40e6, sent: 46e6 } } } }, S5 = L(st5);
  T('2f. the cache\'s room never under its working minimum (CACHE_KEEP) — the readings are trimmed first', () => [S5.CACHE_KEEP >= 8e6 && S5.storeRoom && S5.storeRoom('Real summaries cache') >= S5.CACHE_KEEP * 0.99, S5.storeRoom && S5.storeRoom('Real summaries cache')]);
}

// ---- 3. over the ceiling the measure lets go, in order: the cache, reviewed readings' own lines, the watch log, Real's answers
const reading = (i, gb, reviewed = true) => ({ at: 1000 + i, start: '2026-12-01T00:00:00Z', pred: { winner: { team: 'A', win_probability: 60 }, props: [{ player: 'P', market: 'Points', line: 20.5, side: 'Over', confidence: 70 }] },
  gen: { team: [{ big: big(gb) }], props: [] }, sgp: { list: [] }, ...(reviewed ? { graded: { at: Date.now() - (10 - i) * 864e5, learn: { n: 3 }, learned: true } } : {}) });
const seed = o => {
  const st = { settings: { apiKey: 'sk-test-KEEP', minConf: 61 }, 'learn:nba': { games: 42, calib: { '70': [7, 10] } } }, now = Date.now(), idx = [];
  for (let i = 0; i < (o.cache || 0); i++) { const k = `pbp2:nba:${100 + i}`; st[k] = big(2e6); idx.push([k, 2e6]); }
  if (idx.length) st.flowidx2 = JSON.stringify(idx);
  for (let i = 0; i < (o.reads || 0); i++) st[`pred:nba:${200 + i}`] = reading(i, o.gb || 4e6);
  if (o.wait) st['pred:nba:299'] = reading(9, 4e6, false);
  if (o.wl) { st['wl:i'] = { 'nba:1': { at: now - 2e5, n: 3, lab: 'A @ B' }, 'nba:2': { at: now - 1e5, n: 3, lab: 'C @ D' } }; st['wl:nba:1:0'] = [{ at: now, v: 'x', t: big(3e6) }]; st['wl:nba:2:0'] = [{ at: now, v: 'y', t: big(3e6) }]; }
  for (let i = 0; i < (o.ra || 0); i++) st[`ra:c:${now - (10 - i) * 1000}:3000000:r${i}`] = [[now, '/games/1/sport/nba/light', JSON.stringify(big(3e6)), 1]];
  return st;
};
const total = st => Object.values(st).reduce((a, v) => a + (typeof v === 'string' ? v.length : JSON.stringify(v).length), 0);
{
  const st = seed({ cache: 13, reads: 3, wl: true, ra: 3 }); // ~26 + 12 + 6 + 9 = 53 MB
  const before = total(st), S = L(st);
  const ok = S.storeMeasure ? S.storeMeasure(true) : false;
  const after = total(st), stat = S.storeStatNow ? S.storeStatNow() : null;
  T('3a. a measure over the ceiling lets go down to STORE_TO (or under the ceiling)', () => [ok && before > S.STORE_CAP && after <= S.STORE_CAP && stat && stat.trim && stat.trim.gone > 0, { before, after, trim: stat && stat.trim }]);
  T('3b. the oldest summaries first, the newest kept', () => [!('pbp2:nba:100' in st) && 'pbp2:nba:112' in st, Object.keys(st).filter(k => /^pbp2:/.test(k))]);
  T('3c. (guard) never the settings, the key or the learner', () => [st.settings && st.settings.apiKey === 'sk-test-KEEP' && st['learn:nba'] && st['learn:nba'].games === 42, 1]);
  T('3d. the cache was enough: some of it let go, the readings, the watch log and Real\'s answers untouched', () => [!('pbp2:nba:100' in st) && ['pred:nba:200', 'pred:nba:201', 'pred:nba:202'].every(k => st[k] && st[k].gen && !st[k].slim) && 'wl:nba:1:0' in st && Object.keys(st).filter(k => /^ra:c:/.test(k)).length === 3, 1]);
  T('3e. the measure stored says what was let go and the total after it', () => [stat && Math.abs(stat.total - after) < 2e6 && stat.trim.from > S.STORE_CAP, stat && { total: stat.total, after }]);
  T('3f. the problem log says so, with sizes only', () => { const r = S.diagReport ? S.diagReport() : ''; return [/Saved data was near Tampermonkey's limit/.test(r) && /Real summaries cache/.test(r) && !/sk-test-KEEP/.test(r), r.slice(0, 0)]; });
}
{
  const st = seed({ cache: 1, reads: 6, gb: 5e6, wait: true, wl: true, ra: 3 }); // 2 + 35 + 6 + 9 = 52 MB, the cache too small to make room
  const S = L(st);
  S.storeMeasure && S.storeMeasure(true);
  const slim = Object.keys(st).filter(k => /^pred:/.test(k) && st[k].slim).sort();
  T('3g. the cache under its working minimum kept; reviewed readings slimmed now — the oldest review first, before their 30 days', () => [('pbp2:nba:100' in st) && slim.length >= 1 && slim[0] === 'pred:nba:200', slim]);
  T('3g2. a slim for room is not counted as one "reviewed over 30 days ago" (slimStat)', () => [slim.length >= 1 && !(st.slimStat && +st.slimStat.n > 0), st.slimStat]);
  T('3h. a slimmed reading keeps its picks, projections and review', () => [slim.length >= 1 && slim.every(k => st[k].pred && st[k].pred.props && st[k].graded && !st[k].gen && !st[k].sgp), 1]);
  T('3i. (guard) a reading still waiting for its review is never slimmed', () => [st['pred:nba:299'] && st['pred:nba:299'].gen && !st['pred:nba:299'].slim, 1]);
  T('3j. the readings slimmed were enough: the watch log and Real\'s answers kept', () => [total(st) <= S.STORE_CAP && 'wl:nba:1:0' in st && Object.keys(st).filter(k => /^ra:c:/.test(k)).length === 3, total(st)]);
}
{
  const st = seed({ reads: 0, wl: true, ra: 14 }); // 6 + 42 = 48 MB — no cache, no reading to slim
  const S = L(st);
  S.storeMeasure && S.storeMeasure(true);
  const ra = Object.keys(st).filter(k => /^ra:c:/.test(k)).map(k => k.split(':').pop());
  T('3k. then the watch log (the oldest game first), then Real\'s answers (the oldest first)', () => [!('wl:nba:1:0' in st) && ra.length < 14 && ra.length >= 8 && ra[ra.length - 1] === 'r13' && !ra.includes('r0') && total(st) <= S.STORE_CAP, { ra, total: total(st), wl: Object.keys(st).filter(k => /^wl:/.test(k)) }]);
}
{
  const st = seed({ cache: 5, reads: 2 }); // 10 + 8 = 18 MB, under the ceiling
  const S = L(st), keys0 = Object.keys(st).sort().join();
  S.storeMeasure && S.storeMeasure(true);
  T('3l. (guard) under the ceiling nothing is let go', () => [Object.keys(st).filter(k => k !== 'storeStat' && k !== 'flowidx2').sort().join() === keys0.split(',').filter(k => k !== 'flowidx2').join(), 1]);
}

// ---- 3m. the user's case: readings whose stored JSON is under the ceiling but whose quotes make them far more as sent (48.7 MB kept failed)
{
  const row = { m: 'P', s: 'O', l: '2' }, quoty = n => Array.from({ length: n }, () => row); // ({"m":"P","s":"O","l":"2"}: half of it quotes)
  const st = { settings: { apiKey: 'sk-test-KEEP' }, 'learn:nba': { games: 42 } };
  for (let i = 0; i < 9; i++) st[`pred:nba:${300 + i}`] = { at: 1000 + i, pred: { winner: { team: 'A', win_probability: 60 }, props: [{ player: 'P', market: 'Points', line: 20.5, side: 'Over', confidence: 70 }] },
    gen: { team: [], props: quoty(150000) }, sgp: { list: [] }, graded: { at: Date.now() - (10 - i) * 864e5, learn: { n: 3 }, learned: true } };
  const stored0 = total(st), S = L(st);
  S.storeMeasure(true);
  const M = st.storeStat || {}, slimmed = Object.keys(st).filter(k => /^pred:/.test(k) && st[k].slim).length;
  T('3m. 36 MB stored but over 50 MB as sent: measured as sent and trimmed — reviewed readings slimmed, the oldest first, under the ceiling as sent; picks, settings and the learner kept', () => [stored0 < 38e6 && slimmed >= 2 && st['pred:nba:300'].slim && !st['pred:nba:308'].slim && M.sent <= S.STORE_CAP && M.trim && M.trim.from > 48e6 && st.settings.apiKey === 'sk-test-KEEP' && st['learn:nba'].games === 42 && Object.keys(st).filter(k => /^pred:/.test(k)).every(k => st[k].pred.props.length === 1), { stored0, sent: M.sent, slimmed, from: M.trim && M.trim.from }]);
  const reads = {}, base = {}; for (const [k, v] of Object.entries(st)) if (k !== 'storeStat') base[k] = v;
  for (const k of Object.keys(base)) if (/^pred:/.test(k)) base[k] = { ...base[k], slim: undefined, gen: { team: [], props: quoty(150000) } };
  for (const k of Object.keys(base)) if (/^pred:/.test(k)) delete base[k].slim;
  const px = new Proxy(base, { get(t, k) { if (typeof k === 'string' && /^pred:/.test(k)) reads[k] = (reads[k] || 0) + 1; return t[k]; } });
  const S2 = L(px); S2.storeMeasure(true);
  const twice = Object.keys(reads).filter(k => reads[k] > 1), slim2 = Object.keys(base).filter(k => /^pred:/.test(k) && base[k].slim);
  T('3n. the trim reads again only the readings it slims (the measure saw the rest): no second pass over every reading', () => [slim2.length >= 2 && twice.length === slim2.length && twice.every(k => base[k].slim), { twice: twice.length, slimmed: slim2.length }]);
}

// ---- 3o–3u. the user's choice past that (asked Dec 19 2026, 285 readings at 38 MB: "Slim deeper, then oldest go"), and the review's
const day = 864e5;
const fat = (i, o = {}) => ({ at: Date.now() - (o.age ?? (40 - i)) * day, start: new Date(Date.now() - (o.age ?? (40 - i)) * day).toISOString(), label: 'A @ B', sport: 'nba',
  pred: { winner: { team: 'A', win_probability: 60 }, team_picks: [{ market: 'Spread', pick: 'A -3.5', confidence: 66 }], player_props: [{ player: 'P', market: 'Points', line: 20.5, side: 'Over', confidence: 70, why: big(o.props || 0) }],
    player_projections: o.proj ? [{ player: 'P', blob: big(o.proj) }] : undefined, risks: o.proj ? ['r'] : undefined, key_factors: o.proj ? ['k'] : undefined },
  earlier: o.earlier ? [{ at: 1, pred: { blob: big(o.earlier) } }] : undefined, sections: o.earlier ? ['# A', '# B'] : undefined,
  slim: o.deep ? { at: 1, gen: 0, d: 1 } : { at: 1, gen: 0 },
  graded: o.wait ? undefined : { at: Date.now() - (o.age ?? (40 - i)) * day + 3 * 3600e3, learn: { n: 3, sv: 1 }, learned: o.unlearned ? 0 : 1 } }); // (an unlearned one: its learner write failed — learnInputs' sv is on every review, review of 1.70.4)
const countAll = (st, but = []) => { st['learn:nba'] = { games: 42, counted: Object.fromEntries(Object.keys(st).filter(k => /^pred:/.test(k) && st[k].graded && !but.includes(k)).map(k => [`${k}|${st[k].at}`, Date.now()])) }; }; // (the learner's own record of what it counted)
{
  const st = { settings: { apiKey: 'sk-test-KEEP' }, 'learn:nba': { games: 42 } };
  for (let i = 0; i < 10; i++) st[`pred:nba:${500 + i}`] = fat(i, { earlier: 4e6, proj: 1.5e6 }); // 10 × 5.5 MB, already slimmed by 1.58's rule
  countAll(st); const S = L(st); S.storeMeasure(true);
  const deep = Object.keys(st).filter(k => /^pred:/.test(k) && st[k].slim && st[k].slim.d).sort();
  T('3o. then deeper: the copies of earlier picks, the sections\' names and the full projection tables of the oldest readings first', () => [deep.length >= 2 && deep[0] === 'pred:nba:500' && deep.every(k => !st[k].earlier && !st[k].sections && !st[k].pred.player_projections && !st[k].pred.risks && !st[k].pred.key_factors) && !(st['pred:nba:509'].slim && st['pred:nba:509'].slim.d) && st['pred:nba:509'].earlier, deep]);
  T('3p. a deeper slim keeps the picks, the winner and the review — and deletes no reading', () => [deep.length >= 2 && deep.every(k => st[k].pred.player_props.length && st[k].pred.team_picks.length && st[k].pred.winner && st[k].graded && st[k].graded.learned) && Object.keys(st).filter(k => /^pred:/.test(k)).length === 10 && total(st) <= S.STORE_CAP, { n: Object.keys(st).filter(k => /^pred:/.test(k)).length, total: total(st) }]);
}
{
  const now = Date.now(), st = { settings: { apiKey: 'sk-test-KEEP' }, 'learn:nba': { games: 42 }, gamesIdx: { v: 1, seeded: 1, g: {} } };
  for (let i = 0; i < 12; i++) { st[`pred:nba:${600 + i}`] = fat(i, { props: 4e6, deep: true }); st.gamesIdx.g[`nba:${600 + i}`] = { s: 'nba', id: String(600 + i), l: 'A @ B', rec: {}, sl: {} }; }
  st['mine:nba:600'] = { l: [{ r: st['pred:nba:600'].at, ref: 'P1' }], rs: {} };                    // a ★ mark on it
  st.multi = { v: 1, sets: [{ id: 'L1', made: now - 2 * day, games: [{ sport: 'nba', id: '601', start: now - day }] }] }; // in a kept games list
  st['pred:nba:602'] = fat(2, { props: 4e6, deep: true, wait: true });                              // waiting for its review
  st['pred:nba:603'] = fat(3, { props: 4e6, deep: true, unlearned: true });                         // reviewed, not in the learner yet
  st['pred:nba:605'] = fat(5, { props: 4e6, deep: true, age: 5 });                                  // under DROP_DAYS old
  st['pred:nba:606:live'] = fat(6, { age: 3 });                                                    // the game's in-game reading, young: kept, and the index made from it
  for (let i = 0; i < 4; i++) { const k = `pbp2:nba:${700 + i}`; st[k] = big(2e6); } st.flowidx2 = JSON.stringify([0, 1, 2, 3].map(i => [`pbp2:nba:${700 + i}`, 2e6]));
  countAll(st, ['pred:nba:603']); const S = L(st); if (S.cur) S.cur.key = 'nba:604';                                                 // the game on screen
  S.storeMeasure(true);
  const left = Object.keys(st).filter(k => /^pred:/.test(k)).sort(), gone = Array.from({ length: 12 }, (_, i) => `pred:nba:${600 + i}`).filter(k => !left.includes(k));
  T('3q. then the oldest whole readings — reviewed, counted by the learner, over DROP_DAYS (14) days old — the oldest first, until under the ceiling', () => [S.DROP_DAYS === 14 && gone.join() === 'pred:nba:606,pred:nba:607,pred:nba:608,pred:nba:609' && total(st) <= S.STORE_CAP, { gone, total: total(st) }]);
  T('3r. (on 1.70.3 nothing is deleted) never one with a ★ mark, in a games list, waiting for its review, not counted in the learner\'s own record (its write failed: sv on, learned 0), younger than DROP_DAYS or the game on screen', () => [['600', '601', '602', '603', '604', '605', '610', '611'].every(id => `pred:nba:${id}` in st), left]);
  T('3s. the games index made again for each game a reading went from: none left, its entry gone; its in-game reading left, made from that', () => [!st.gamesIdx.g['nba:607'] && !st.gamesIdx.g['nba:609'] && !!st.gamesIdx.g['nba:606'] && 'pred:nba:606:live' in st, Object.keys(st.gamesIdx.g)]);
  T('3t. the cache under its working minimum (8 MB here) kept while readings could go; the measure counts the readings left; the problem log says how many went', () => { const M = st.storeStat || {}, r = S.diagReport ? S.diagReport() : ''; return [[0, 1, 2, 3].every(i => `pbp2:nba:${700 + i}` in st) && M.readings && M.readings.n === left.length && M.trim && M.trim.dn === 4 && /4 oldest readings/.test(r) && M.readings.oldest === Math.min(...left.map(k => Date.parse(st[k].start))) && !/sk-test-KEEP/.test(r), { n: M.readings && M.readings.n, dn: M.trim && M.trim.dn, log: (r.match(/[^\n]*oldest reading[^\n]*/) || [''])[0].slice(0, 300) }]; });
}
{ // (review of 1.70.4: the pre-game correction and the off-script record are made from the pre-game readings — the in-game ones go first)
  const st = { settings: { apiKey: 'sk-test-KEEP' } };
  for (let i = 0; i < 7; i++) { st[`pred:nba:${1100 + i}`] = fat(i, { props: 4e6, deep: true }); st[`pred:nba:${1100 + i}:live`] = fat(i, { props: 4e6, deep: true, age: 20 - i }); }
  countAll(st); const S = L(st); S.storeMeasure(true);
  const gone = Object.keys(st).length && [0, 1, 2, 3, 4, 5, 6].flatMap(i => [`pred:nba:${1100 + i}`, `pred:nba:${1100 + i}:live`]).filter(k => !(k in st));
  T('3r2. the in-game readings over 14 days old go before older pre-game ones, the oldest first', () => [gone.length >= 3 && gone.every(k => /:live$/.test(k)) && gone[0] === 'pred:nba:1100:live', gone]);
}
{ // (review of 1.70.4) the slims spare the same games as the deletions: on screen, in a games list (sgp.prep prices its pairs), with a ★ (earlier settles it)
  const now = Date.now(), st = { settings: { apiKey: 'sk-test-KEEP' } };
  for (let i = 0; i < 10; i++) st[`pred:nba:${1200 + i}`] = reading(i, 5e6);
  st['mine:nba:1200'] = { l: [{ r: st['pred:nba:1200'].at, ref: 'P1' }], rs: {} };
  st.multi = { v: 1, sets: [{ id: 'L1', made: now - day, games: [{ sport: 'nba', id: '1201', start: now - day }] }] };
  countAll(st); const S = L(st); if (S.cur) S.cur.key = 'nba:1202'; S.storeMeasure(true);
  const slim = Object.keys(st).filter(k => /^pred:/.test(k) && st[k].slim).sort();
  T('3o2. the lighter slim passes over the game on screen, a list\'s game and a ★ game, though their reviews are the oldest', () => [['1200', '1201', '1202'].every(id => st[`pred:nba:${id}`].gen && !st[`pred:nba:${id}`].slim) && slim[0] === 'pred:nba:1203' && total(st) <= S.STORE_CAP, slim]);
  const st2 = { settings: { apiKey: 'sk-test-KEEP' } };
  for (let i = 0; i < 10; i++) st2[`pred:nba:${1300 + i}`] = fat(i, { earlier: 4e6, proj: 1.5e6 });
  st2['mine:nba:1300'] = { l: [{ r: st2['pred:nba:1300'].at, ref: 'P1' }], rs: {} };
  st2.multi = { v: 1, sets: [{ id: 'L1', made: now - day, games: [{ sport: 'nba', id: '1301', start: now - day }] }] };
  countAll(st2); const S2 = L(st2); if (S2.cur) S2.cur.key = 'nba:1302'; S2.storeMeasure(true);
  T('3o3. so does the deeper one', () => [['1300', '1301', '1302'].every(id => st2[`pred:nba:${id}`].earlier && st2[`pred:nba:${id}`].pred.player_projections) && st2['pred:nba:1303'].slim.d, Object.keys(st2).filter(k => /^pred:/.test(k) && st2[k].slim.d)]);
  const st3 = { settings: { apiKey: 'sk-test-KEEP' } };
  for (let i = 0; i < 10; i++) st3[`pred:nba:${1400 + i}`] = fat(i, { earlier: 4e6, proj: 1.5e6 });
  countAll(st3, ['pred:nba:1400', 'pred:nba:1401']); const S3 = L(st3); S3.storeMeasure(true);
  T('3o4. the deeper slim waits for the learner to have counted the reading (noteFix reads its sections when the review is put back)', () => [st3['pred:nba:1400'].sections && st3['pred:nba:1401'].sections && st3['pred:nba:1402'].slim.d, Object.keys(st3).filter(k => /^pred:/.test(k) && st3[k].slim.d)]);
  const st4 = seed({ cache: 1, reads: 10, gb: 5e6 }); st4.settings.slim = false; countAll(st4);
  const S4 = L(st4); S4.storeMeasure(true);
  T('3o5. ⚙ "Slim old readings" off: a slim for room goes on (else whole readings would go first)', () => [Object.keys(st4).filter(k => /^pred:/.test(k) && st4[k].slim).length >= 1 && Object.keys(st4).filter(k => /^pred:/.test(k)).length === 10, Object.keys(st4).filter(k => /^pred:/.test(k) && st4[k].slim)]);
}
{
  const st = { settings: { apiKey: 'sk-test-KEEP' }, 'learn:nba': { games: 42 } };
  for (let i = 0; i < 10; i++) st[`pred:nba:${800 + i}`] = fat(i, { props: 5e6, deep: true, age: 3 }); // young: none may go
  for (let i = 0; i < 4; i++) st[`pbp2:nba:${900 + i}`] = big(2e6); st.flowidx2 = JSON.stringify([0, 1, 2, 3].map(i => [`pbp2:nba:${900 + i}`, 2e6]));
  const S = L(st); S.storeMeasure(true);
  const r = S.diagReport ? S.diagReport() : '';
  T('3u. only when nothing else may go, the cache below its minimum — and the problem log says what is left', () => [Object.keys(st).filter(k => /^pbp2:/.test(k)).length < 4 && Object.keys(st).filter(k => /^pred:/.test(k)).length === 10 && /after letting go of all it may/.test(r), Object.keys(st).filter(k => /^pbp2:/.test(k))]);
}
{ // (review, finding 3) a cut is made on the measure's sizes: what is gone from the cache since the measure counts, so it is never taken twice
  const st = { flowidx2: JSON.stringify([0, 1, 2, 3, 4].map(i => [`pbp2:nba:${i}`, 2e6])) }; for (let i = 0; i < 5; i++) st[`pbp2:nba:${i}`] = big(2e6);
  const S = L(st), sz = new Map([...[0, 1, 2, 3, 4, 5, 6].map(i => [`pbp2:nba:${i}`, 2e6 + 20])]); // (5 and 6: let go by another tab since)
  const freed = S.cacheTrimTo ? S.cacheTrimTo(5e6, 0, sz) : 0, left = Object.keys(st).filter(k => /^pbp2:/.test(k));
  T('3v. the cache\'s cut credits what went since the measure: 5 MB asked, 4 MB gone since — one entry cut, not three', () => [freed >= 5e6 && left.length === 4 && !left.includes('pbp2:nba:0'), { freed, left }]);
}
{ // (review, nit 10) a watch-log chunk the measure didn't size is sized when let go
  const now = Date.now(), st = { 'wl:i': { 'nba:1': { at: now - 2e5, n: 3, lab: 'A @ B' } }, 'wl:nba:1:0': [{ at: now, v: 'x', t: big(3e6) }] };
  const S = L(st), g = S.wlTrim ? S.wlTrim(1e6, new Map()) : 0;
  T('3w. the watch log\'s trim counts a chunk the measure didn\'t see', () => [g >= 3e6 && !('wl:nba:1:0' in st), g]);
}
{ // (review, finding 6) the measure a slice at a time on the page's own timer
  const st = { settings: { apiKey: 'k' } }; for (let i = 0; i < 300; i++) st[`ev:x${i}`] = { a: i };
  const q = [], S = L(st, { setTimeout: f => { q.push(f); return q.length; } });
  const started = S.storeMeasure(false), first = !!st.storeStat;
  let turns = 0; while (q.length && turns < 1000) { q.shift()(); turns++; }
  T('3x. (guard: 1.70.3 sliced by keys too) a measure not asked whole runs in slices (25 keys or 12 ms each), never in one go', () => [started === true && !first && turns >= 10 && !!st.storeStat, { first, turns }]);
}
{ // (review, finding 2) the warning in every view of the panel, not only 📈 and ⚙
  const mkBox = () => { const box = { children: [] }; box.insertBefore = (n, ref) => { box.children = box.children.filter(c => c !== n); const i = ref ? box.children.indexOf(ref) : -1; if (i < 0) box.children.push(n); else box.children.splice(i, 0, n); n.box = box; };
    Object.defineProperty(box, 'firstElementChild', { get: () => box.children[0] || null }); Object.defineProperty(box, 'firstChild', { get: () => box.children[0] || null }); return box; };
  const el = cls => { const e = { className: cls, innerHTML: '', remove() { if (e.box) e.box.children = e.box.children.filter(c => c !== e); } };
    e.classList = { contains: c => e.className.split(' ').includes(c), add: c => { if (!e.classList.contains(c)) e.className += ' ' + c; } };
    Object.defineProperty(e, 'nextSibling', { get: () => { const b = e.box; const i = b ? b.children.indexOf(e) : -1; return i >= 0 ? b.children[i + 1] || null : null; } }); return e; };
  const doc = { hidden: false, createElement: () => el('') };
  const box = mkBox(), body = el('panel'), foot = el('foot'); box.insertBefore(body, null); box.insertBefore(foot, null);
  const S = L({ storeStat: { at: Date.now(), ver: VER, total: 46e6, sent: 56e6, fam: {}, readings: {} } }, { doc });
  S.footTop(box);
  const w = box.children.find(c => c.classList.contains('stwarn'));
  T('3y. close to the limit: a warning under the foot of the view on screen, saying what is left and to tell Claude', () => [box.children[0] === foot && w && box.children[1] === w && /close to the most Tampermonkey can start it with/.test(w.innerHTML) && /56\.0 MB/.test(w.innerHTML) && /tell Claude/.test(w.innerHTML), w && w.innerHTML.slice(0, 200)]);
  const S2 = L({ storeStat: { at: Date.now(), ver: VER, total: 30e6, sent: 34e6, fam: {}, readings: {} } }, { doc }); S2.footTop(box);
  T('3z. (guard) well under it: no warning (and one shown before is taken away)', () => [!box.children.some(c => c.classList.contains('stwarn')), box.children.map(c => c.className)]);
}

// ---- 4. it measures on its own
{
  const st = { storeStat: { at: Date.now(), ver: VER, total: 1e6, fam: {} } };
  const S = L(st);
  T('4a. a fresh measure of this version: not measured again', () => [S.storeAuto ? S.storeAuto(Date.now() + 60000) === false : false, 1]);
  st.storeStat = { at: Date.now() - 7 * 3600e3, ver: VER, total: 1e6, fam: {} };
  const S2 = L(st);
  T('4b. a measure STORE_AUTO old: measured again on its own', () => [S2.storeAuto ? S2.storeAuto(Date.now() + 60000) === true : false, 1]);
  st.storeStat = { at: Date.now(), ver: '1.70.3', total: 1e6, fam: {} };
  const S3 = L(st);
  T('4c. another version\'s measure: measured again', () => [S3.storeAuto ? S3.storeAuto(Date.now() + 60000) === true : false, 1]);
  st.storeStat = { at: Date.now() - 7 * 3600e3, ver: VER, total: 1e6, fam: {} };
  const S4 = L(st, { doc: { hidden: true } });
  T('4d. a tab in the background measures nothing', () => [S4.storeAuto ? S4.storeAuto(Date.now() + 60000) === false : false, 1]);
  st.storeStat = { at: Date.now() - 2 * 3600e3, ver: VER, total: 30e6, fam: {} };
  const S5 = L(st);
  T('4f. 30 MB or more as sent, a measure 2 hours old: measured again — hourly there', () => [S5.storeAuto ? S5.storeAuto(Date.now() + 60000) === true : false, 1]);
  st.storeStat = { at: Date.now() - 2 * 3600e3, ver: VER, total: 10e6, fam: {} };
  const S6 = L(st);
  T('4g. (guard) well under it, a measure 2 hours old: not yet', () => [S6.storeAuto ? S6.storeAuto(Date.now() + 60000) === false : true, 1]);
  st.storeStat = { at: Date.now() - 7 * 3600e3, ver: VER, total: 1e6, fam: {} };
  const S7 = L(st);
  T('4h. never in a page\'s first STORE_SETTLE (a page just loaded has other work — and a test\'s timers its own)', () => [S7.storeAuto && S7.STORE_SETTLE >= 30000 ? S7.storeAuto() === false && S7.storeAuto(Date.now() + S7.STORE_SETTLE + 1000) === true : false, S7.STORE_SETTLE]);
  st.storeStat = { at: Date.now() - 2 * 3600e3, ver: VER, total: 30e6, sent: 36e6, fam: {} };
  const S8 = L(st); if (S8.cur) S8.cur.game = { status: 'IN_PROGRESS', id: 1 };
  T('4i. a game in play on screen: still hourly near the cap (the measure and the trim go in slices and wait for a reading)', () => [S8.storeAuto ? S8.storeAuto(Date.now() + 60000) === true : false, 1]);
  st.storeStat = { at: Date.now() - 25 * 60000, ver: VER, total: 38e6, sent: 43e6, fam: {} };
  const S9 = L(st);
  T('4j. from 42 MB as sent: at every 20-minute look', () => [S9.storeAuto ? S9.storeAuto(Date.now() + 60000) === true : false, 1]);
  st.storeStat = { at: Date.now() - 7 * 3600e3, ver: VER, total: 1e6, fam: {} }; st.storeLease = { tab: 'other', at: Date.now() - 30000 };
  const S10 = L(st);
  T('4k. one tab measures and trims at a time: another tab\'s lease of the last 2 minutes holds this one back', () => [S10.storeAuto ? S10.storeAuto(Date.now() + 60000) === false : false, 1]);
  st.storeLease = { tab: 'other', at: Date.now() - 5 * 60000 };
  const S11 = L(st);
  T('4l. (guard) a lease run out (a tab closed mid-measure): measured', () => [S11.storeAuto ? S11.storeAuto(Date.now() + 60000) === true : false, 1]);
  delete st.storeLease;
  T('4e. its own turn in the script (a first look 50 s in, then every 20 minutes)', () => [/setTimeout\(\(\) => \{ storeAuto\(\); \}, 50000\); setInterval\(\(\) => \{ storeAuto\(\); \}, 20 \* 60000\);/.test(SRC), 1]);
}

// ---- 5. what the user reads
{
  const st = { storeStat: { at: Date.now(), ver: VER, total: 44e6, sent: 56e6, fam: {}, readings: {}, trim: { at: Date.now() - 60000, from: 52e6, gone: 6e6 } } };
  const S = L(st);
  T('5a. 📈 says what was let go, the size as Tampermonkey hands it over, and that Chrome refuses more than 64 MB', () => { const h = S.storeHtml(); return [/64 MB/.test(h) && /6\.0 MB let go /.test(h) && /56\.0 MB as Tampermonkey hands it (to the panel|over)/.test(h) && /56\.0 MB as Tampermonkey hands it over is close to what it can start the panel with/.test(h), h.slice(-500)]; });
  T('5b. ⚙ says it when close', () => [/close to what Tampermonkey can start the panel with/.test(S.storeTotalTxt()), S.storeTotalTxt()]);
  T('5c. ⚙\'s "Keep Real\'s answers" says how much is kept and to save them', () => [/the newest \$\{Math\.round\(RA_MAX \/ 1e6\)\} MB at most/.test(SRC) && /save them after a night's games/.test(SRC), 1]);
  T('5d. the trim\'s block asks nothing of Real, Claude or Edge', () => { const a = SRC.indexOf('/* 1.70.4 — the ceiling.'), b = SRC.indexOf('setInterval(() => { storeAuto(); }, 20 * 60000);'); const blk = a > 0 && b > a ? SRC.slice(a, b) : ''; return [blk.length > 1000 && !/realGet|bgGet|askClaude|claudeJson|edgeSend|GM_xmlhttpRequest|fetch\(/.test(blk), blk.length]; });
}
done();
