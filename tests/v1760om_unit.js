// tests/v1760om_unit.js — 1.76.0: the bench clocks kept in this browser (`oppmem`), a night of basketball on one storage key.
//   1  how often it is written: a whole game, a box every 4 seconds — every 2 minutes at most, nothing while nothing moves, at once as the page goes or is hidden
//   2  how large: 30 games of a games list, 20 projected players each, two readings a game; then more games than it keeps
//   3  two tabs on one game: neither loses what the other wrote, both say the same number, one that comes back after a gap takes the other's
//   4  the game being watched is never the one let go, in the tab's memory or in storage
//   5  whose it is: named in the storage families, read and written in one place, nothing of it in anything sent or logged
// RP_FILE=<another copy> runs it there (the build before this fails 1a, 1c, 1d, 2a, 2b, 3b and 4a: 357 writes a game, 6 games kept, the watched game let go for the others).
'use strict';
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ')]; } check(what, r[0], r[1]); };
const SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const realNow = Date.now; let now = Date.parse('2026-12-19T00:00:00Z'); Date.now = () => now;

// ---------- a basketball game in Real's shapes: twenty projected players, ten a side, five on the floor at a time; stints of eight minutes in turn
const A = 1, H = 2, sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const onAt = (i, e) => (i % 10 < 5) === (Math.floor(e / 8) % 2 === 0);
const minsAt = (i, e) => { let m = 0; for (let s = 0; s < e; s += 8) if (onAt(i, s + 0.01)) m += Math.min(8, e - s); return m; };
const offAt = (i, e) => { for (let s = Math.floor(e / 8) * 8; s >= 0; s -= 8) if (onAt(i, s + 0.01)) return Math.min(e, s + 8); return 0; };
const T0 = now, wall = e => T0 + e * 96e3;
const NAMES = Array.from({ length: 20 }, (_, i) => `Pl${String.fromCharCode(97 + i)} Man${String.fromCharCode(97 + i)}`);
const game = (id, e) => { const per = Math.min(4, Math.floor(e / 12 + 1e-9) + 1), s = Math.round((per * 12 - e) * 60); return { id, sport: 'nba', season: 2027, status: 'inprogress', period: per, periodName: String(per), timeRemainingMinutes: Math.floor(s / 60), timeRemainingSeconds: s % 60, awayTeamScore: Math.round(2.3 * e), homeTeamScore: Math.round(2.35 * e), awayTeamId: A, homeTeamId: H, awayTeam: { key: 'AWY', name: 'Away' }, homeTeam: { key: 'HOM', name: 'Home' } }; };
const box = (id, e) => NAMES.map((nm, i) => { const [f, l] = nm.split(' '), m = minsAt(i, e), on = onAt(i, e); return { id: id * 100 + i, sport: 'nba', playerId: id * 100 + i, teamId: i < 10 ? A : H, team: { key: i < 10 ? 'AWY' : 'HOM' }, player: { id: id * 100 + i, firstName: f, lastName: l, displayName: nm }, position: 'F', started: i % 10 < 5 ? 1 : 0, minutes: Math.floor(m), seconds: Math.round((m % 1) * 60), onCourtAt: new Date(wall(on ? e : offAt(i, e))).toISOString(), dateTime: new Date(T0).toISOString(), gameStatus: 'inprogress', didNotPlay: false, statValues: sv({ min: Math.round(m), pts: Math.round(m / 2), reb: Math.round(m / 6), ast: 1, pf: 1, fg: '1/2', '3fg': '0/0', fts: '0/0', to: 0, stl: 0, blk: 0 }) }; });
const recOf = (at, kind = 'pre') => ({ sport: 'nba', label: 'AWY @ HOM', kind, at, om: { v: 1 }, frac: 1, fracRaw: 1, names: { a: ['AWY', 'Away'], h: ['HOM', 'Home'] }, live: null, pred: { projected_points: { away: 110, home: 113 }, team_picks: [], player_props: NAMES.map((p, i) => ({ player: p, team: i < 10 ? 'AWY' : 'HOM', market: 'Points', line: '13.5', pick: 'over', projection: 12, confidence: 45, range_low: 6, range_high: 18 })), player_projections: NAMES.map((p, i) => ({ player: p, team: i < 10 ? 'AWY' : 'HOM', stats: [{ stat: 'MIN', value: 24 }, { stat: 'PTS', value: 12 }] })) } });
/** A tab: its own script on the shared storage, each write counted; go('pagehide') / go('hidden') as the browser says it. */
const tab = (data, src = SRC) => {
  const w = { n: 0, late: [] }, store = new Proxy(data, { set(o, k, v) { if (k === 'oppmem') w.n++; o[k] = v; return true; } }), L = {}, on = (t, f) => { (L[t] ||= []).push(f); };
  const doc = { hidden: false, addEventListener: on }, X = load(['trackPick', 'cur', 'oppMem', 'omPersist', 'storeFam', ...(/const sendLen\b|function sendLen\b/.test(src) ? ['sendLen'] : []), ...(/\bOM_GAMES\b/.test(src) ? ['OM_GAMES', 'OM_SAVE'] : [])], store, { src, doc, win: { addEventListener: on }, setTimeout: (f, ms) => { if (ms === 0) w.late.push(f); return 0; } });
  w.late.length = 0;
  X.w = w; X.turn = () => { while (w.late.length) w.late.shift()(); }; X.go = t => { if (t === 'hidden') { doc.hidden = true; for (const f of L.visibilitychange || []) try { f({ isTrusted: true }); } catch { /* another module's */ } doc.hidden = false; } else for (const f of L[t] || []) try { f({}); } catch { /* another module's */ } };
  X.look = (id, e, r, who = NAMES) => { const g = game(id, e), b = box(id, e); Object.assign(X.cur, { game: g, sport: 'nba', key: `nba:${id}`, gameId: id, watch: { sport: 'nba', id }, livePeriods: null, liveBox: b, liveTeamBox: [], liveInjuries: [], boxAt: now, boxMom: null, preds: {}, data: null, finalBox: null }); const out = r.pred.player_props.filter(t => who.includes(t.player)).map(t => { const s = X.trackPick(t, true, r, g, b); return s ? s.p : null; }); X.turn(); return out; };
  return X;
};
const REAL = 2.75, wait = min => { now += min * 60e3; }; // (real minutes a game minute)
const keysOf = M => Object.fromEntries(Object.entries(M || {}).map(([g, x]) => [g, Object.keys(x.p).length]));

// ---------- 1. how often
const SEC4 = 4 / 60, r1 = recOf(T0 - 36e5);
let n1 = 0, looks = 0;
{
  now = T0; const data = { settings: { minConf: 60, learn: true } }, X = tab(data); X.w.n = 0;
  for (let e = 0.5; e < 48; e += SEC4 / REAL) { wait(SEC4); X.look(501, e, r1, NAMES.slice(0, 6)); looks++; }
  const mins = (47.5 * REAL); n1 = X.w.n;
  T('1a. a whole game with a box every 4 seconds: written once in 2 minutes at most (every 20 seconds before)', () => [n1 > 0 && n1 <= Math.ceil(mins / 2), `${n1} writes in ${Math.round(mins)} minutes, ${looks} boxes`]);
  T('1b. nothing written while no clock moves (half-time: the same box, looked at for 20 minutes)', () => { wait(3); X.look(501, 47.9, r1, NAMES.slice(0, 6)); X.omPersist(); const a = X.w.n; for (let i = 0; i < 300; i++) { wait(SEC4); X.look(501, 47.9, r1, NAMES.slice(0, 6)); } return [X.w.n === a, X.w.n - a]; });
  T('1c. the page going, or its tab hidden, writes what has moved at once — and nothing a second time', () => { const Y = tab({ settings: { minConf: 60 } }); Y.look(502, 5, r1); Y.w.n = 0; Y.go('hidden'); const a = Y.w.n; Y.go('hidden'); Y.go('pagehide'); const b = Y.w.n; wait(0.1); Y.look(502, 6, r1); Y.go('pagehide'); return [a === 1 && b === 1 && Y.w.n === 2, [a, b, Y.w.n]]; });
  T('1d. never inside the draw: the write is a turn of its own', () => { const Y = tab({ settings: { minConf: 60 } }); wait(5); const g = game(503, 5), b = box(503, 5); Object.assign(Y.cur, { game: g, sport: 'nba', key: 'nba:503', watch: { sport: 'nba', id: 503 }, liveBox: b, liveTeamBox: [], liveInjuries: [], preds: {}, boxAt: now }); Y.w.n = 0; Y.trackPick(r1.pred.player_props[0], true, r1, g, b); const a = Y.w.n; Y.turn(); return [a === 0 && Y.w.n === 1, [a, Y.w.n]]; });
}

// ---------- 2. how large
{
  now = T0; const data = { settings: { minConf: 60 } }, X = tab(data), R = [recOf(T0 - 36e5), recOf(T0 - 18e5, 'live')];
  for (const e of [10, 20, 30, 40]) for (let g = 0; g < 30; g++) { wait(0.1); for (const r of R) X.look(600 + g, e, r); }
  X.omPersist(); const k = keysOf(data.oppmem), sent = X.sendLen ? X.sendLen('oppmem', 'o' + JSON.stringify(data.oppmem)) : JSON.stringify(JSON.stringify(data.oppmem)).length;
  T('2a. a games list\'s night — 30 games, 20 players each, two readings a game —: every game kept, under 250 KB as Tampermonkey sends it (the panel lets go from 48 MB)', () => [Object.keys(k).length === 30 && Object.values(k).every(n => n === 40) && sent > 20e3 && sent < 250e3, `${Object.keys(k).length} games, ${Object.values(k).reduce((a, b) => a + b, 0)} players' clocks, ${Math.round(sent / 1000)} KB as sent`]);
  for (let g = 30; g < 75; g++) { wait(0.1); for (const r of R) X.look(600 + g, 20, r); X.omPersist(); }
  const k2 = keysOf(data.oppmem), tot = Object.values(k2).reduce((a, b) => a + b, 0);
  T('2b. 45 more games: bounded — the last 30 moved, the oldest gone', () => [Object.keys(k2).length === 30 && tot <= 2400 && k2['nba:674'] === 40 && !k2['nba:600'], [Object.keys(k2).length, tot]]);
  T('2c. a game not moved for 12 hours goes at the next write', () => { wait(13 * 60); X.look(700, 5, R[0]); X.omPersist(); return [Object.keys(data.oppmem).join() === 'nba:700', Object.keys(data.oppmem)]; });
}

// ---------- 3. two tabs
{
  now = T0; const data = { settings: { minConf: 60 } }, X = tab(data), r = recOf(T0 - 36e5);
  for (let e = 1; e <= 20; e += 0.5) { wait(0.5 * REAL); X.look(801, e, r); } X.go('hidden');
  const Y = tab(data), y = Y.look(801, 20.5, r), x = X.look(801, 20.5, r);
  T('3a. a second tab opened on the game says what the first one says', () => [x.length === 20 && x.every((v, i) => Math.abs(v - y[i]) < 0.002), [x, y].map(q => q.slice(0, 5).map(v => +(100 * v).toFixed(1)))]);
  for (let e = 21; e <= 38; e += 0.5) { wait(0.5 * REAL); Y.look(801, e, r); } Y.go('hidden'); wait(0.2);
  const alone = tab({ settings: { minConf: 60 } }); { now -= 0; for (let e = 1; e <= 20; e += 0.5) alone.look(801, e, r); }
  const y2 = Y.look(801, 38.2, r), x2 = X.look(801, 38.2, r), far = alone.look(801, 38.2, r), d = q => Math.max(...q.map((v, i) => Math.abs(v - y2[i])));
  T('3b. the first tab back in front after 18 game minutes away takes the clocks the other kept, and says its number (alone it would work them out of one box)', () => [d(x2) < 0.002, `${(100 * d(x2)).toFixed(1)} points apart; alone ${(100 * d(far)).toFixed(1)}`]);
  T('3c. both write into one record: another game followed in the other tab alone is still there, and a player\'s later box stands', () => { wait(1); X.look(802, 7, r); X.omPersist(); Y.look(801, 40, r); Y.omPersist(); const E = data.oppmem['nba:801'].p, e1 = Object.values(E).map(v => v[0]); X.look(801, 39, r); X.omPersist(); const e2 = Object.values(data.oppmem['nba:801'].p).map(v => v[0]); return [!!data.oppmem['nba:802'] && e1.length === 20 && Math.min(...e1) === 40 && Math.min(...e2) === 40, [Object.keys(data.oppmem), Math.min(...e1), Math.min(...e2)]]; });
}

// ---------- 4. the game being watched stays
{
  now = T0; const data = { settings: { minConf: 60 } }, X = tab(data), r = recOf(T0 - 36e5), rs = Array.from({ length: 4 }, (_, i) => recOf(T0 - 36e5 + i));
  for (let e = 1; e <= 12; e += 1) { wait(REAL); X.look(901, e, r); for (let g = 0; g < 4; g++) for (const q of rs) X.look(1000 + 4 * e + g, 10, q); }
  const one = tab({ settings: { minConf: 60 } }); for (let e = 1; e <= 12; e += 1) one.look(901, e, r); wait(REAL); const p1 = one.look(901, 12.5, r), p2 = X.look(901, 12.5, r), off = Math.max(...p1.map((v, i) => Math.abs(v - p2[i])));
  T('4a. 48 other games of four readings each priced meanwhile (3,840 clocks): the watched game\'s stand in the tab\'s memory — its lines say what a tab with that game alone says', () => [off < 0.002 && X.oppMem.size <= 3000, `${(100 * off).toFixed(1)} points apart, ${X.oppMem.size} clocks held`]);
  X.omPersist(); const k = keysOf(data.oppmem);
  T('4b. …and in storage', () => [k['nba:901'] === 20, [k['nba:901'], Object.keys(k).length]]);
}

// ---------- 5. whose it is
T('5a. named in the storage families; read and written by its own two functions alone', () => { const code = SRC.replace(/^\s*(?:\*|\/\/|\/\*).*$/gm, ''), at = [...code.matchAll(/\bOM_KEY\b|'oppmem'/g)].length; return [tab({}).storeFam('oppmem') === 'live minutes' && at === 6, [tab({}).storeFam('oppmem'), at]]; }); // (its name twice, its two reads, its write, storeFam)
T('5b. its block asks nothing of anyone, sends and logs nothing', () => { const i = SRC.indexOf('/* (M1) Where a player stands in his rotation, kept across a reload'), j = SRC.indexOf('/** Where he stands in his rotation and how long he has sat', i), b = SRC.slice(i, j); return [i > 0 && j > i && !/realGet|bgGet|askClaude|claudeJson|edgeSend|GM_xmlhttpRequest|fetch\(|\bnote\(|noteOnce\(|diagReport|wlSee/.test(b), j - i]; });
T('5c. numbers alone: no name, no team, no word of a pick in what is kept', () => { const data = { settings: {} }, X = tab(data); now = T0; X.look(950, 10, recOf(T0 - 36e5)); X.omPersist(); const s = JSON.stringify(data.oppmem); return [s.length > 500 && !/[A-Za-z]{2,}/.test(s.replace(/\bnull\b/g, '0').replace(/"(?:nba:\d+|at|p|\d+\|\d+\|(?:pre|live|half|live2)\|\d+)"/g, '""')), s.slice(0, 160)]; });
Date.now = realNow;
done();
