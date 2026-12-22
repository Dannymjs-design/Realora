// 1.70.0 (b) — one projection per player (the user, Dec 18 2026: "Yes also the projection per player"; DSU @ WIS watched on 1.69.0: an
// older reading's "Pts + Ast Under 22.5 … on track for 15.9" beside the newest reading's "Points Over 16.5 63% … on track for 17.5" — her
// points and assists on track for less than her points). In play, a prop card is priced by the newest reading's projection of the player
// wherever it has one for the card's number (liveSrc / pnFor / pnProj), and says so; else it keeps its own reading and says "older reading".
//   1  the Cottingham case: an older reading's Pts + Ast card is priced by the newest's projection of her — never on track under her Points
//   2  the card says so: "· priced by the newest reading (Halftime)"
//   3  a number the newest doesn't project (her steals): the card keeps its own reading and says "· older reading"
//   4  the newest's own card: as it was — no note, the same price
//   5  your ★ on an older reading's prop: priced as the card is
//   6  the Live board's card (lbPool, lbRowHtml): priced by the newest, its note
//   7  a watched line (◎) on an older reading's prop: priced as the card would be
//   8  the likely range is never wider at no more time left (bandHold)
//   9  a combo's leg and a games list leg keep their own pricing (noPn); a line about the rest of the game too; before the game nothing moves
//  10  the trend's memory: a card the newest prices keeps its looks as the newest's number; the older reading's looks left as they were
//  R1–R7  the review of 6b07958: a goalie's goals against at the newest's moment (gaAt); a row the newest carried is its own card, never
//      "older"; a watched line says it is priced by the newest (st.by, st.pn); a combo's leg by its own reading, said; a start Real stamped
//      again; the newest projecting him out, said; the newest's numbers read as ownProj reads them (ranges × rangeFactor, the last of a stat
//      written twice, each part's number at its moment). On 6b07958 (RP_FILE=) every R check but the guard R5b fails.
// Display and the live chance only: no request, no Claude call, nothing to Claude, the review, the learners' inputs or Edge. Made-up games in
// Real's shapes.
//   node tests/v170b_unit.js   (RP_FILE=<another copy of the script> runs it on that copy: on 1.69.0 every check but the "(guard)"
//   ones fails — 1, 1b, 1c, 1d, 2, 3, 5, 6, 7 and 10; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load17, check, done } = require('./_script'), { nrLoad } = require('./_n17013'), load0 = nrLoad(load17); // (1.70.13 (R): the live line's "Needs N in 17m · 1.15× normal" read back in 1.70.12's words — tests/_n17013.js)
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const onTrack = st => (st && st.nums && Number.isFinite(+st.nums.have) && Number.isFinite(+st.nums.more) ? Math.round((+st.nums.have + +st.nums.more) * 10) / 10 : NaN);

const NAMES = ['liveOf', 'trackHtml', 'trackPick', 'tagBets', 'cur', 'lbPool', 'lbRowHtml', 'watchNow', 'watchRow', 'watchRec', 'mbRow', 'mbRowLite', 'calmOf', 'sgpLegNow', 'namesOf', 'anchorLive'];
const names = { a: ['DSU', 'Delaware State', 'Hornets'], h: ['WIS', 'Wisconsin', 'Badgers'] };
const N = Date.now();
// the game in play: the 3rd quarter, 5:00 left (women's college: 10-minute quarters) — 15 of 40 minutes left
const G = (per, mm, a, h, status = 'inprogress') => ({ id: 77, sport: 'ncaaw', status, period: per, periodName: ['', '1st', '2nd', '3rd', '4th'][per], timeRemainingMinutes: mm, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'DSU', name: 'Hornets' }, homeTeam: { key: 'WIS', name: 'Badgers' }, dateTime: new Date(N - 5400e3).toISOString() });
const row = (pid, tid, first, last, min, stats) => ({ sport: 'ncaaw', gameStatus: 'inprogress', teamId: tid, team: { key: tid === 1 ? 'DSU' : 'WIS' }, playerId: pid, player: { id: pid, firstName: first, lastName: last }, started: 1, minutes: min, seconds: 0, didNotPlay: false, statValues: sv({ min, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, ...stats }) });
const box = () => [row(30, 2, 'Mahogany', 'Cottingham', 24, { pts: 12, ast: 2, stl: 1, reb: 3 }), ...[31, 32, 33, 34].map((p, i) => row(p, 2, 'W' + i, 'Home' + i, 20, { pts: 6 })),
  ...[11, 12, 13, 14, 15].map((p, i) => row(p, 1, 'D' + i, 'Away' + i, 20, { pts: 7 }))];
const start = new Date(N - 5400e3).toISOString();
// the older reading: before the game — her points and assists projected low; her steals; her points at another line
const preRec = () => {
  const pa = { player: 'Mahogany Cottingham', team: 'WIS', market: 'Points + Assists', line: '22.5', pick: 'under', projection: 17, range_low: 12, range_high: 22, confidence: 70, reason: 'r', against: 'a' };
  const stl = { player: 'Mahogany Cottingham', team: 'WIS', market: 'Steals', line: '1.5', pick: 'under', projection: 1.2, range_low: 0, range_high: 3, confidence: 66, reason: 'r', against: 'a' };
  const pts = { player: 'Mahogany Cottingham', team: 'WIS', market: 'Points', line: '20.5', pick: 'under', projection: 15, range_low: 10, range_high: 20, confidence: 68, reason: 'r', against: 'a' };
  const rest = { player: 'Mahogany Cottingham', team: 'WIS', market: 'Rest of Game Points', line: '6.5', pick: 'under', projection: 5, range_low: 2, range_high: 9, confidence: 64, reason: 'r', against: 'a' };
  const ast = { player: 'Mahogany Cottingham', team: 'WIS', market: 'Assists', line: '2.5', pick: 'over', projection: 3, range_low: 1, range_high: 5, confidence: 66, reason: 'r', against: 'a' };
  return { at: N - 3 * 3600e3, kind: 'pre', sport: 'ncaaw', start, names, label: 'DSU @ WIS', frac: 1, fracRaw: 1, live: null, bar: 60,
    pred: { projected_points: { away: 58, home: 80 }, team_picks: [], player_props: [pa, stl, pts, rest, ast], player_projections: [{ player: 'Mahogany Cottingham', team: 'WIS', stats: [{ stat: 'MIN', value: 30 }, { stat: 'PTS', value: 14, low: 9, high: 19 }, { stat: 'AST', value: 3, low: 1, high: 5 }, { stat: 'STL', value: 1.2, low: 0, high: 3 }] }] } };
};
// the newest reading: at the half — her points higher; her assists in player_projections; no steals of hers
const halfRec = () => {
  const p = { player: 'Mahogany Cottingham', team: 'WIS', market: 'Points', line: '16.5', pick: 'over', projection: 19.5, range_low: 15, range_high: 24, confidence: 63, at0: 8, reason: 'r', against: 'a' };
  const a = { player: 'Mahogany Cottingham', team: 'WIS', market: 'Assists', line: '4.5', pick: 'under', projection: 3.5, range_low: 2, range_high: 5, confidence: 72, at0: 1, reason: 'r', against: 'a' };
  return { at: N - 1200e3, kind: 'half', sport: 'ncaaw', start, names, label: 'DSU @ WIS', atHalf: true, frac: 0.5, fracRaw: 0.5, live: { away: 29, home: 40, period: '2nd', pnum: 2 }, bar: 60,
    pred: { projected_points: { away: 58, home: 80 }, team_picks: [], player_props: [p, a], player_projections: [{ player: 'Mahogany Cottingham', team: 'WIS', stats: [{ stat: 'MIN', value: 32 }, { stat: 'PTS', value: 19.5, low: 15, high: 24 }, { stat: 'AST', value: 3.5, low: 2, high: 5 }], at: { min: '18', pts: '8', ast: '1' } }] } };
};
const setup = (S, withHalf, game = G(3, 5, 44, 56)) => {
  const pre = preRec(), half = withHalf ? halfRec() : null;
  S.tagBets(pre.pred, names, 'ncaaw'); if (half) S.tagBets(half.pred, names, 'ncaaw');
  Object.assign(S.cur, { sport: 'ncaaw', key: 'ncaaw:77', game, gameAt: Date.now(), liveBox: box(), livePeriods: [], liveTeamBox: null, liveInjuries: [], boxAt: Date.now(), boxMom: null, data: half || pre, preds: { pre, live: null, half, live2: null } });
  return { pre, half };
};

// ── 1–4. the cards ──
{
  const S = load(NAMES, { settings: { minConf: 60 } });
  const { pre, half } = setup(S, true);
  const [pa, stl, pts] = pre.pred.player_props, newPts = half.pred.player_props[0];
  const sPA = S.liveOf(pa, true, pre), sNew = S.liveOf(newPts, true, half), sStl = S.liveOf(stl, true, pre), sPts = S.liveOf(pts, true, pre);
  T('1. the Cottingham case: the older reading\'s Pts + Ast card is on track for no less than the newest\'s Points card (have + expected)', () => [onTrack(sPA) >= onTrack(sNew) && Number.isFinite(onTrack(sPA)), { ptsAst: onTrack(sPA), points: onTrack(sNew) }]);
  T('1b. …and its number is the newest\'s: her points (19.5, 8 at the half) plus her assists (3.5, 1 at the half) — 12 + 2 now, 14 more at the half\'s rate', () => {
    const k = (15 / 40) / 0.5, want = 14 + (19.5 + 3.5 - 9) * k; return [Math.abs(onTrack(sPA) - want) < 0.2, { got: onTrack(sPA), want: Math.round(want * 10) / 10 }];
  });
  T('1c. an older reading\'s Points card at another line (Under 20.5) is on track for what the newest\'s Points card is', () => [Math.abs(onTrack(sPts) - onTrack(sNew)) < 0.05, { older: onTrack(sPts), newest: onTrack(sNew) }]);
  const hPA = txt(S.trackHtml(pa, true, pre, sPA)), hStl = txt(S.trackHtml(stl, true, pre, sStl)), hNew = txt(S.trackHtml(newPts, true, half, sNew));
  T('2. the card says so: "· priced by the newest reading (Halftime)"', () => [/priced by the newest reading \(Halftime\)/.test(hPA), hPA.slice(0, 260)]);
  T('(guard) 2b. its line and side are its own: Under 22.5 — "must stay under 22.5"', () => [/must stay under 22\.5/.test(hPA) && sPA && sPA.nums && sPA.nums.dir === 'under' && +sPA.nums.line === 22.5, hPA.slice(0, 160)]);
  T('3. a number the newest doesn\'t project (her steals): the card keeps its own reading and says "· older reading"', () => {
    let own = null; try { own = S.anchorLive(S.trackPick(stl, true, pre, S.cur.game, S.cur.liveBox), stl); } catch { own = null; }
    return [sStl && own && Math.abs(sStl.p - own.p) < 1e-9 && /· older reading/.test(hStl) && !/priced by the newest/.test(hStl), { card: sStl && sStl.p, own: own && own.p, txt: hStl.slice(0, 200) }];
  });
  T('(guard) 4. the newest\'s own card: as it was — no note, its own row\'s price', () => {
    let own = null; try { own = S.anchorLive(S.trackPick(newPts, true, half, S.cur.game, S.cur.liveBox), newPts); } catch { own = null; }
    return [sNew && own && Math.abs(sNew.p - Math.min(0.995, Math.max(0.005, own.p))) < 1e-9 && !sNew.pn && !/priced by the newest|older reading/.test(hNew), { card: sNew && sNew.p, own: own && own.p, txt: hNew.slice(0, 160) }];
  });
  // 5. your ★ on the older reading's Pts + Ast
  T('5. your ★ on an older reading\'s prop (mbRow → liveOf): priced as its card is — by the newest\'s projection of her', () => {
    const e = { r: pre.at, ref: 'P1', p: 1, a: 0, t: S.mbRowLite(pa), x: 'Mahogany Cottingham Points + Assists Under 22.5', c: 70 }, M = { l: [e], rs: {} };
    const x = S.mbRow(M, e), st = x ? S.liveOf(x[0], x[1], x[2]) : null;
    return [!!st && !!st.pn && Math.abs(st.p - sPA.p) < 1e-9, { star: st && st.p, card: sPA && sPA.p }];
  });
  // 6. the Live board
  T('6. the Live board\'s card of the older reading\'s Pts + Ast: priced by the newest, and its line says so', () => {
    const pool = S.lbPool(true), x = pool.find(q => q.rec === pre && q.t && q.t.market === 'Points + Assists');
    const h = x ? txt(S.lbRowHtml(x, 0, names)) : '';
    return [!!x && x.st && x.st.pn && Math.abs(x.st.p - sPA.p) < 1e-9 && /priced by the newest reading/.test(h), { found: !!x, p: x && x.st && x.st.p, txt: h.slice(0, 240) }];
  });
  // 7. a watched line
  T('7. a watched line (◎) on the older reading\'s Pts + Ast at Under 25.5: priced as a card of that line would be — the newest\'s projection', () => {
    const w = { isProp: true, at: pre.at, row: S.watchRow(pa, true, 25.5, 'under') }, wn = S.watchNow(w, S.watchRec(w), S.cur.game, S.cur.liveBox);
    const card = S.liveOf({ ...pa, line: '25.5', pick: 'under' }, true, pre);
    return [!!wn && !!card && card.pn && Math.abs(wn.raw - Math.round(card.p * 100)) <= 1, { watch: wn && wn.raw, card: card && Math.round(card.p * 100) }];
  });
  // 9. what keeps its own pricing
  T('(guard) 9. liveOf with noPn (the combos\' and the games list\'s legs) keeps the card\'s own reading', () => {
    let own = null; try { own = S.anchorLive(S.trackPick(pa, true, pre, S.cur.game, S.cur.liveBox), pa); } catch { own = null; }
    const st = S.liveOf(pa, true, pre, { noPn: 1 }); return [st && own && !st.pn && Math.abs(st.p - Math.min(0.995, Math.max(0.005, own.p))) < 1e-9, { noPn: st && st.p, own: own && own.p }];
  });
  T('1d. a count (her assists, Over 2.5) of an older reading takes the rate of the newest\'s own row of it (Under 4.5 at 72%): on track for what that card is', () => {
    const o = S.liveOf(pre.pred.player_props[4], true, pre), n = S.liveOf(half.pred.player_props[1], true, half);
    return [!!o && !!o.pn && Math.abs(onTrack(o) - onTrack(n)) < 0.05, { older: onTrack(o), newest: onTrack(n) }];
  });
  T('(guard) 9b. a line about the rest of the game keeps its own reading — no note', () => { const r = pre.pred.player_props[3], st = S.liveOf(r, true, pre); return [!st || (!st.pn && !st.old), st && { pn: st.pn, old: st.old }]; });
}

// ── 8. the likely range never wider at no more time left ──
{
  const S = load(NAMES, { settings: { minConf: 60 } });
  const band = st => { const m = st && st.nums ? S.calmOf(st.nums) : null, b = m && m.b; return b ? +b[1] - +b[0] : NaN; };
  let w1 = NaN, w2 = NaN, pn = false;
  try {
    const { pre } = setup(S, false); const pa = pre.pred.player_props[0]; w1 = band(S.liveOf(pa, true, pre));
    const half = halfRec(); S.tagBets(half.pred, names, 'ncaaw'); S.cur.preds.half = half; S.cur.data = half;
    const st = S.liveOf(pa, true, pre); pn = !!(st && st.pn); w2 = band(st);
  } catch (e) { w2 = NaN; }
  T('(guard) 8. the older card\'s likely range, once the newest prices it at the same moment, is never wider than it showed', () => [Number.isFinite(w1) && Number.isFinite(w2) && w2 <= w1 + 1e-9, { before: w1, after: w2, pn }]);
}

// ── 10. the trend's memory: a card the newest prices keeps its looks as the newest's number — the jump onto it never a trend ──
{
  const S = load([...NAMES, 'trdMem', 'lbTrdWarn'], { settings: { minConf: 60 } });
  const { pre } = setup(S, false), pa = pre.pred.player_props[0];
  const l1 = { ...preRec(), at: N - 2 * 3600e3, kind: 'live', live: { away: 20, home: 26, period: '2nd', pnum: 2 }, frac: 0.6, fracRaw: 0.6, pred: { projected_points: { away: 58, home: 80 }, team_picks: [], player_props: [], player_projections: [] } };
  S.cur.preds = { pre, live: l1, half: null, live2: null };
  const look = () => { const st = S.liveOf(pa, true, pre); try { S.lbTrdWarn(pa, true, st, pre); } catch { /* the words are not what is read here */ } return st; };
  for (const m of [9, 8, 7, 6]) { S.cur.game = G(3, m, 44, 56); look(); }
  const kp = () => [...S.trdMem.keys()].find(k => k.endsWith(`@r${pre.at}`)), was = JSON.stringify(S.trdMem.get(kp()) || []);
  const half = halfRec(); S.tagBets(half.pred, names, 'ncaaw'); S.cur.preds = { pre, live: l1, half, live2: null }; S.cur.data = half;
  let pts = 12, st2 = null; for (const m of [5, 4, 3, 2, 1]) { pts += 1; S.cur.liveBox = box().map(r => (r.playerId === 30 ? row(30, 2, 'Mahogany', 'Cottingham', 24 + (5 - m), { pts, ast: 2, stl: 1, reb: 3 }) : r)); S.cur.game = G(3, m, 44 + (5 - m), 56 + (5 - m)); st2 = look(); }
  T('10. a card the newest prices keeps its looks as the newest\'s number (nums.pj) — the older reading\'s own looks left as they were', () => {
    const bare = st2 && st2.nums && st2.nums.wk, bl = bare ? S.trdMem.get(bare) || [] : [];
    return [!!st2 && st2.pn && st2.nums.pj === 1 && !!kp() && JSON.parse(was).length >= 3 && JSON.stringify(S.trdMem.get(kp()) || []) === was && bl.length >= 1 && bl.length <= 5, { keys: [...S.trdMem.keys()], bare: bl.length }];
  });
}

// ── R. the review of 6b07958 ──
// R1. a goalie's Goals Against: Real's NHL box has no ga — his count at the newest's moment is shots less saves (gaAt), as ownProj reads it
{
  const S = load([...NAMES, 'pnProj0', 'ownProj', '~liveBase', '~nhlGaDist'], { settings: { minConf: 60 } });
  const st0 = new Date(N - 4000e3).toISOString(), nm = { a: ['NYR', 'New York Rangers', 'Rangers'], h: ['NJD', 'New Jersey Devils', 'Devils'] };
  const g = { id: 88, sport: 'nhl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'NYR', name: 'Rangers' }, homeTeam: { key: 'NJD', name: 'Devils' }, dateTime: st0 };
  const gk = { sport: 'nhl', gameStatus: 'inprogress', teamId: 2, team: { key: 'NJD' }, playerId: 50, player: { id: 50, firstName: 'Jacob', lastName: 'Markstrom', position: 'G' }, minutes: 30, seconds: 0, statValues: sv({ 'sv/s': '14/16', 'sv%': '.875', toi: '30:00' }) };
  const sk = (pid, tid) => ({ sport: 'nhl', gameStatus: 'inprogress', teamId: tid, team: { key: tid === 1 ? 'NYR' : 'NJD' }, playerId: pid, player: { id: pid, firstName: 'P' + pid, lastName: 'S' + pid }, minutes: 10, seconds: 0, statValues: sv({ g: 0, a: 0, pts: 0, sog: 1, toi: '10:00' }) });
  const bx = [gk, ...Array.from({ length: 12 }, (_, i) => sk(101 + i, 2)), ...Array.from({ length: 12 }, (_, i) => sk(201 + i, 1))];
  const card = { player: 'Jacob Markstrom', team: 'NJD', market: 'Goals Against', line: '3.5', pick: 'under', projection: 2.8, range_low: 1, range_high: 5, confidence: 62, reason: 'r', against: 'a' };
  const pre = { at: N - 5 * 3600e3, kind: 'pre', sport: 'nhl', start: st0, names: nm, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 3, home: 2.8 }, team_picks: [], player_props: [card], player_projections: [] } };
  const live = { at: N - 900e3, kind: 'live', sport: 'nhl', start: st0, names: nm, frac: 0.75, fracRaw: 0.75, live: { away: 1, home: 1, period: '1st', pnum: 1 }, pred: { projected_points: { away: 3, home: 3 }, team_picks: [], player_props: [],
    player_projections: [{ player: 'Jacob Markstrom', team: 'NJD', stats: [{ stat: 'SV/S', value: 26, att: 29 }, { stat: 'GA', value: 3, low: 1.5, high: 4.5 }, { stat: 'TOI', value: 60 }], at: { 'sv/s': '6/7', 'sv%': '.857', toi: '15:00' } }] } };
  S.tagBets(pre.pred, nm, 'nhl'); S.tagBets(live.pred, nm, 'nhl');
  Object.assign(S.cur, { sport: 'nhl', key: 'nhl:88', game: g, gameAt: Date.now(), liveBox: bx, livePeriods: [], liveTeamBox: null, liveInjuries: [], boxAt: Date.now(), boxMom: null, data: live, preds: { pre, live, half: null, live2: null } });
  // (1.70.1 (n): an NHL goalie's goals against are now the state walk's own rest for the other side — less the goals into his empty net, and
  //  a level end's overtime goal — nhlGaDist over liveBase's joint, the combos' own rest for him; where the script has it, the figure on track
  //  is 2 + that rest (o 0: NYR's goals, the away side's), beside the clock's 2 + 2 × (0.5 / 0.75); at0 = 1 and "priced by the newest" are read as before)
  T('R1. a goalie\'s Goals Against priced by the newest: his goals against at its moment are shots less saves (7 − 6 = 1), as the newest\'s own line (ownProj) has it — on track for 2 + the newest\'s rest for NYR (by the clock 2 × (0.5 / 0.75); from 1.70.1 (n) the state walk\'s, nhlGaDist)', () => {
    const q = S.pnProj0(card, live), o = S.ownProj(live.pred.player_projections[0], 'nhl', live).find(x => /Against/.test(x.market)), st = S.liveOf(card, true, pre), clk = 2 + (3 - 1) * (0.5 / 0.75);
    let want = clk, walk = false;
    if (typeof S.nhlGaDist === 'function' && typeof S.liveBase === 'function') { const D = S.nhlGaDist(S.liveBase(live, g), 0, false); if (D) { let m = 0; for (const [x, p] of D) m += x * p; want = 2 + m; walk = true; } }
    return [q && q.at0 === 1 && o && o.t.at0 === 1 && st && st.pn && Math.abs(onTrack(st) - want) < 0.05 && Math.abs(want - clk) < 0.3, { at0: q && q.at0, own: o && o.t.at0, onTrack: onTrack(st), want: Math.round(want * 100) / 100, clock: Math.round(clk * 100) / 100, walk }];
  });
}
// R2. the newest reading holding the bet as a row it carried: its own card, as before — never "older than the newest"
{
  const S = load(NAMES, { settings: { minConf: 60 } });
  const { pre, half } = setup(S, true), stl = pre.pred.player_props[1];
  half.pred.player_props.push({ ...stl, confidence: 70, own: 'carry', at0: 1 }); S.tagBets(half.pred, names, 'ncaaw');
  const st = S.liveOf(stl, true, pre), h = txt(S.trackHtml(stl, true, pre, st));
  T('R2. an older card the newest holds as a carried row: priced by that row — "· by the halftime reading", never "older than the newest"', () => [!!st && st.by === half && !st.old && !st.pn && /by the halftime reading/.test(h) && !/older/.test(h), { by: st && st.by === half, old: st && st.old, txt: h.slice(-120) }]);
}
// R3. a watched line on an older reading's prop says it is priced by the newest, and takes the newest's cuts (st.by)
{
  const store = { settings: { minConf: 60 } };
  const S = load([...NAMES, 'watchesHtml'], store);
  const { pre, half } = setup(S, true), pa = pre.pred.player_props[0];
  const w = { id: 'w1', at: pre.at, isProp: true, row: S.watchRow(pa, true, 25.5, 'under'), made: Date.now(), hist: [], rk: {} };
  store['watchl:ncaaw:77'] = { at: Date.now(), list: [w], gone: [] };
  const wn = S.watchNow(w, S.watchRec(w), S.cur.game, S.cur.liveBox), h = txt(S.watchesHtml(true));
  T('R3. a watched line (◎) on an older reading\'s Pts + Ast: its numbers are the newest\'s, said as its card says it — "from the newest reading\'s numbers (Halftime)", "· priced by the newest reading (Halftime)"', () => [!!wn && wn.st && wn.st.pn && wn.st.by === half && /from the newest reading's numbers \(Halftime\)/.test(h) && /priced by the newest reading \(Halftime\)/.test(h), { pn: wn && wn.st && wn.st.pn, by: wn && wn.st && wn.st.by === half, txt: h.slice(0, 300) }]);
}
// R4. a combo's player leg keeps its own reading's price (its together is that reading's simulation) — and says so where his card is the newest's
{
  const S = load([...NAMES, 'pnLegOwn', 'sgpRow'], { settings: { minConf: 60 } });
  const { pre } = setup(S, true);
  T('R4. (source) a combo card\'s leg in play and a demon\'s regular line say which reading prices them where pnLegOwn holds', () => [/\$\{ow \? ` <span class="dim small pnleg">\(by \$\{pnLegTxt\(ow, rec\)\}\)<\/span>` : ''\}/.test(SRC) && /\(lo => \(lo \? ` by \$\{pnLegTxt\(lo, rec\)\}` : ''\)\)\(dm\.of && pnLegOwn\(rec, dm\.of\)\)/.test(SRC), 'source']);
  T('R4. a combo\'s leg on an older reading\'s Pts + Ast, whose card the newest prices: the leg is said to be "by its own reading" (pnLegOwn); its steals leg, the card on its own reading, is not', () => {
    const a = S.pnLegOwn(pre, 'P1'), b = S.pnLegOwn(pre, 'P2'), leg = S.sgpLegNow(pre, 'P1'), card = S.liveOf(pre.pred.player_props[0], true, pre), own = S.liveOf(pre.pred.player_props[0], true, pre, { noPn: 1 });
    return [a === pre && !b && !!leg && !!own && Math.abs(leg.p - own.p) < 1e-9 && card.pn, { P1: a, P2: b, leg: leg && leg.p, own: own && own.p, card: card && card.p }];
  });
}
// R4b (the re-review). a middle reading holds the same bet: the combo's leg is priced by its row (liveOf's noPn), and says so — never "its own"
{
  const S = load([...NAMES, 'pnLegOwn', 'pnLegTxt', 'sgpRow'], { settings: { minConf: 60 } });
  const { pre } = setup(S, true);
  const live = { at: N - 2400e3, kind: 'live', sport: 'ncaaw', start, names, label: 'DSU @ WIS', frac: 0.7, fracRaw: 0.7, live: { away: 18, home: 22, period: '2nd', pnum: 2 }, bar: 60,
    pred: { projected_points: { away: 58, home: 80 }, team_picks: [], player_props: [{ player: 'Mahogany Cottingham', team: 'WIS', market: 'Points', line: '20.5', pick: 'under', projection: 14, range_low: 10, range_high: 18, confidence: 75, at0: 4, reason: 'r', against: 'a' }], player_projections: [] } };
  S.tagBets(live.pred, names, 'ncaaw'); S.cur.preds.live = live;
  T('R4b. a Live reading between holds the leg\'s bet: pnLegOwn names the Live reading, and the leg says "by the Live reading" — not "its own"', () => {
    const lo = S.pnLegOwn(pre, 'P3'), w = lo && S.pnLegTxt(lo, pre), leg = S.sgpLegNow(pre, 'P3'), nb = S.liveOf(pre.pred.player_props[2], true, pre, { noPn: 1 });
    return [lo === live && w === 'the Live reading' && !!leg && !!nb && Math.abs(leg.p - nb.p) < 1e-9, { lo: lo === live ? 'live' : lo === pre ? 'pre' : lo, w, leg: leg && leg.p, nb: nb && nb.p }];
  });
}
// R8 (the re-review, pre-existing): the main risk the panel writes from a prop's own numbers is in her words on a women's game
{
  const S = load([...NAMES, 'dataRisk'], { settings: { minConf: 60 } });
  const { pre } = setup(S, true);
  T('R8. a women\'s college player\'s risk from the prop\'s own numbers: "she goes past 20.5 — the reading has her at …", never "he" / "him"', () => {
    const t = { player: 'Mahogany Cottingham', team: 'WIS', market: 'Points', line: '20.5', pick: 'under', projection: 14, range_low: 10, range_high: 22, confidence: 75 };
    const x = S.dataRisk(t, pre), y = S.dataRisk(t, { ...pre, sport: 'nba' });
    return [/she goes past 20\.5 — the reading has her at 14/.test(x) && !/\b(he|him|his)\b/.test(x) && /he goes past 20\.5 — the reading has him at 14/.test(y), { x, y }];
  });
}
// R5. Real stamping the game's start again after the pre-game reading: still the same game
{
  const S = load(NAMES, { settings: { minConf: 60 } });
  const { pre, half } = setup(S, true), pa = pre.pred.player_props[0];
  half.start = new Date(Date.parse(pre.start) + 3600e3).toISOString();
  T('R5. the newest reading\'s start an hour after the older one\'s (Real moved the game\'s start): the older card is still priced by the newest', () => { const st = S.liveOf(pa, true, pre); return [!!st && st.pn === 1, st && st.pn]; });
  half.start = new Date(Date.parse(pre.start) + 2 * 86400e3).toISOString();
  T('(guard) R5b. a start two days apart: another game — the card keeps its own reading', () => { const st = S.liveOf(pa, true, pre); return [!!st && !st.pn, st && st.pn]; });
}
// R6. the newest projects her for no minutes: the card keeps its own number, and says so
{
  const S = load(NAMES, { settings: { minConf: 60 } });
  const { pre, half } = setup(S, true), pa = pre.pred.player_props[0];
  half.pred.player_props = []; half.pred.player_projections[0].stats = [{ stat: 'MIN', value: 0 }, { stat: 'PTS', value: 0 }];
  const st = S.liveOf(pa, true, pre), h = txt(S.trackHtml(pa, true, pre, st));
  let own = null; try { own = S.anchorLive(S.trackPick(pa, true, pre, S.cur.game, S.cur.liveBox), pa); } catch { own = null; }
  T('R6. the newest reading has her at 0 minutes: her older card keeps its own number and says "· the newest reading projects her out — this is the older reading\'s number"', () => [!!st && !st.pn && st.out === 1 && own && Math.abs(st.p - Math.min(0.995, Math.max(0.005, own.p))) < 1e-9 && /the newest reading projects her out — this is the older reading's number/.test(h), { out: st && st.out, txt: h.slice(-140) }]);
}
// R7. the newest's numbers read as ownProj reads them
{
  const store = { settings: { minConf: 60 }, 'learn:ncaaw': { games: 4, calibV: 2, range: { in: 30, n: 100 } } };
  const S = load([...NAMES, 'pnProj0', 'rangeFactor', 'getLearn'], store);
  const { pre, half } = setup(S, true), pa = pre.pred.player_props[0], pl = half.pred.player_projections[0];
  let rf = NaN; try { rf = S.rangeFactor(S.getLearn('ncaaw')); } catch { rf = NaN; }
  T('R7a. the newest\'s range for a sum: every part × rangeFactor (ownProj\'s rule) — her Points row\'s too, not only her assists from her projections', () => {
    const q = S.pnProj0(pa, half), rowSd = (24 - 15) / 2.563, astSd = (5 - 2) / 2.563, want = 1.2816 * 1.2 * Math.sqrt((rowSd * rf) ** 2 + (astSd * rf) ** 2);
    return [rf > 1.05 && q && Math.abs((q.range_high - q.range_low) / 2 - want) < 0.01, { rf, half: q && (q.range_high - q.range_low) / 2, want }];
  });
  pl.stats = [{ stat: 'MIN', value: 32 }, { stat: 'PTS', value: 10, low: 6, high: 14 }, { stat: 'PTS', value: 19.5, low: 15, high: 24 }, { stat: 'AST', value: 3.5, low: 2, high: 5 }];
  half.pred.player_props = []; S.tagBets(half.pred, names, 'ncaaw');
  T('R7b. a stat the newest wrote twice: the last, as ownProj reads it (her points 19.5, not 10)', () => { const q = S.pnProj0({ ...pa, market: 'Points', line: '20.5' }, half); return [q && q.projection === 19.5, q && q.projection]; });
  half.pred.player_props = [{ player: 'Mahogany Cottingham', team: 'WIS', market: 'Points', line: '16.5', pick: 'over', projection: 19.5, range_low: 15, range_high: 24, confidence: 63, reason: 'r', against: 'a' }]; S.tagBets(half.pred, names, 'ncaaw');
  pl.stats = [{ stat: 'MIN', value: 32 }, { stat: 'PTS', value: 19.5, low: 15, high: 24 }, { stat: 'AST', value: 3.5, low: 2, high: 5 }];
  T('R7c. a sum one of whose parts has no number at the newest\'s moment (its Points row without at0): that part from her numbers then (8), the other its own (1) — never the whole sum guessed', () => { const q = S.pnProj0(pa, half); return [q && q.at0 === 9, q && q.at0]; });
}

// ── 9c. before the game, and after it: nothing moves ──
{
  const S = load(NAMES, { settings: { minConf: 60 } });
  const g0 = { ...G(1, 10, 0, 0, 'scheduled'), dateTime: new Date(N + 3600e3).toISOString() };
  const { pre } = setup(S, true, g0); const pa = pre.pred.player_props[0];
  T('(guard) 9c. before the game a card is never priced by another reading\'s projection', () => { const st = S.liveOf(pa, true, pre); return [!st || !st.pn, st && st.pn]; });
}

done();
