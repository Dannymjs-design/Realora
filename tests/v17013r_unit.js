// 1.70.13 (R) — "Needs vs. Normal" beside every live count, and the pace / luck tag. The owner (Dec 21 2026): "show what is actually left to
// hit and how hard it is relative to the pre-game rate — e.g. `Needs 14 in ~22m · 1.15× normal`"; "a tiny status cue when volume and results
// diverge sharply (e.g. `Fast · Cold` or `High vol · Cold` vs. `Slow · Hot`)"; his rulings: normal is the pre-game rate, a player's "~Xm" his
// expected minutes left, on a prop card it replaces " · 17:10 left", and "the pace so far points to N" is removed.
//   1  the words in each form (a player's, a total's, a stat's unit, an Under's), exactly
//   2  normal is the pre-game rate: steady across a bench stint and when a newer reading moves the projection; whose number it is, said
//   3  the clock fallback: no "~", whole minutes from 5:00 up ("17m") and the clock itself under it ("4:59"), the reason in the title; a player with no minutes left says no rate
//   4  no readout where there is nothing to need (settled, a margin, a winner, a yes / no, a player gone, no time left, a part not begun, no
//      clock sport) — and never an odd number over a grid of states
//   5  a half's / quarter's / period's line by that part's own number; a rest-of-the-game line at the whole game's rate
//   6  a team count: the pick's number, the team_stats rows, the league's usual; a number priced from a fallback carries its tag
//   7  the need agrees with the ★ row's and the gauge's
//   8  the Total tile: beside the line at the bar, no row added; the head and the other rows 1.70.12's
//   9  the ticker keeps a clock's readout, and leaves a player's minutes alone
//   10 the pace / luck tag's rule, sport by sport, and its row out of the fold
//   11 "the pace so far points to N" gone, the readout in its place
//   12 display only: the tracker's words and numbers are 1.70.12's byte for byte, and no request to Claude carries the readout; the ★ rows
//      (.nolog) hold none; the watch log's text carries it as shown
// The games and readings are made up. RP_FILE=<another copy> runs it on that copy (a name it lacks makes a check wrong, never the file stop).
//   node tests/v17013r_unit.js
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8'), BASE_REF = '83a2b52'; // (1.70.12 on main)
const hasIn = (src, n) => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(src);
const load = (names, store = { settings: { minConf: 60, totalsHigh: true } }, src = SRC, more = {}) => load0(names.filter(n => hasIn(src, n.replace(/^~/, ''))), store, { src, ...more });
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, `threw: ${String(e && e.message).slice(0, 200)}`]; } check(what, !!r[0], r[1]); };
const flat = h => String(h ?? '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));

// ---------- the made-up games
const NM = { a: ['AAA', 'Aston', 'Aces'], h: ['HHH', 'Harbor', 'Hawks'] };
const G0 = (sport, x) => ({ id: 77, sport, season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'AAA', name: 'Aces' }, homeTeam: { id: 2, key: 'HHH', name: 'Hawks' }, dateTime: new Date(Date.now() - 3600e3).toISOString(), ...x });
const Q = (per, m, s, a, h, x = {}) => G0('nba', { period: per, periodName: ['', '1st', '2nd', '3rd', '4th'][per], timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, ...x });
const recOf = (sport, pred, more = {}) => ({ at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport, names: NM, label: 'AAA @ HHH', frac: 1, fracRaw: 1, live: null, bar: 60, start: new Date(Date.now() - 3600e3).toISOString(), pred: { summary: 's', winner: { team: 'HHH', win_probability: 60 }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [], ...pred }, ...more });
const TP = (market, pick, projection, team = 'game', counts = 'score') => ({ market, pick, team, counts, confidence: 70, projection, reason: 'r', against: 'a' });
const PR = (market, line, pick, projection, lo, hi, who = 'Ann Stone') => ({ player: who, market, line: String(line), pick, projection, confidence: 66, range_low: lo, range_high: hi, reason: 'r', against: 'a' });
const row = (o, min, x = {}) => ({ teamId: 1, playerId: 101, player: { id: 101, firstName: 'Ann', lastName: 'Stone' }, started: 1, minutes: min, seconds: 0, didNotPlay: false, statValues: sv({ min, ...o }), ...x });
const TB = (a, h) => [{ teamId: 1, statValues: sv(a) }, { teamId: 2, statValues: sv(h) }];
const NAMES = ['cur', 'view', 'settings', 'tagBets', 'liveOf', 'trackHtml', 'trackPick', 'ladTot', 'nvOf', 'nvHtml', 'nvTip', 'ptVol', 'ptTagHtml', 'ladPart', 'shlHtml', 'shvHtml', 'hkShotHtml', 'socTotHtml', 'scalpHtml', 'scalpCallHtml', 'mbToggle', 'mbHtml', 'ndOf', 'popRoom', 'liveNumsHtml', 'CSS', 'SHL_ON', 'SHV_P', 'HS_P', 'namesOf'];
const onScreen = (S, r, g, o = {}) => { S.tagBets(r.pred, NM, r.sport); Object.assign(S.cur, { sport: g.sport, key: `${g.sport}:${g.id}`, gameId: g.id, watch: { sport: g.sport, id: g.id }, game: g, gameAt: Date.now(), data: r, preds: { pre: r, live: null, half: null, live2: null, ...(o.preds || {}) }, liveBox: o.box || [], livePeriods: o.per || [], liveTeamBox: o.tb || [], liveInjuries: [], boxAt: Date.now(), boxMom: null, phase: 'done' }); };
/** A card's line: { st, line (its text), h }. ml: what the props' pricing puts on the numbers (nums.ml / mlBy), made up here. */
const card = (S, t, isProp, r, ml = null) => { const st = S.liveOf(t, isProp, r); if (st && st.nums && ml) Object.assign(st.nums, ml); const h = S.trackHtml(t, isProp, r, st); return { st, h, line: flat(h), nv: S.nvOf && st && st.nums ? S.nvOf(st.nums, t, isProp, r) : null }; };

const S = load(NAMES);
const PTS = { projected_points: { away: 112, home: 113 }, player_projections: [{ player: 'Ann Stone', team: 'AAA', stats: [{ stat: 'PTS', value: 18.8 }, { stat: 'REB', value: 8 }, { stat: 'MIN', value: 34 }] }] };

// ── 1. the words ──
{
  const t = PR('Points', 24.5, 'over', 18.8, 12, 26), u = PR('Points', 20.5, 'under', 18.8, 12, 26), rb = PR('Rebounds', 7.5, 'over', 8, 4, 12), r = recOf('nba', { ...PTS, player_props: [t, u, rb], team_picks: [TP('Total', 'Over 224.5', 225)] });
  onScreen(S, r, Q(2, 0, 30, 58, 59), { box: [row({ pts: 11, reb: 5 }, 12)] });
  T('1a. a player\'s Over, exactly the owner\'s form: "Needs 14 in ~22m · 1.15× normal" (18.8 over 34 minutes before the game; 14 left to hit in his 22)', () => { const c = card(S, t, true, r, { ml: 22, mlBy: 'min' }); return [/^Live: has 11 \(12 min\) · Needs 14 in ~22m · 1\.15× normal · on track for \d+\.\d · likely \d+–\d+$/.test(c.line), c.line]; });
  T('1b. …in place of "needs 14 more · 24:30 left" — one clause for the other, nothing else on the line changed', () => { const c = card(S, t, true, r, { ml: 22, mlBy: 'min' }); return [!/needs 14 more|\bleft\b/.test(c.line) && /class="nv"/.test(c.h) && /on track for <b class="lp/.test(c.h), c.line]; });
  T('1c. an Under: "Room for 9 in ~22m · 0.74× normal" — never "Needs"', () => { const c = card(S, u, true, r, { ml: 22, mlBy: 'min' }); return [/ · Room for 9 in ~22m · 0\.74× normal · on track for /.test(c.line) && !/needs|must stay/i.test(c.line), c.line]; });
  T('1d. a stat\'s own short name where it has one: "Needs 3 REB in ~22m"', () => { const c = card(S, rb, true, r, { ml: 22, mlBy: 'min' }); return [/ · Needs 3 REB in ~22m · 0\.58× normal · /.test(c.line), c.line]; });
  const tot = TP('Total', 'Over 224.5', 225), r2 = recOf('nba', { ...PTS, team_picks: [tot] });
  onScreen(S, r2, Q(3, 12, 0, 58, 59), {});
  T('1e. the game\'s total, by the clock: "Needs 108 in 24m · 0.96× normal" (225 over 48 minutes before the game)', () => { const c = card(S, tot, false, r2); return [/^Live: 117 so far · Needs 108 in 24m · 0\.96× normal · on track for /.test(c.line), c.line]; });
  const sog = PR('Shots on Goal', 2.5, 'over', 1.65, 0, 4), r3 = recOf('nhl', { projected_points: { away: 3, home: 3 }, player_props: [sog], player_projections: [{ player: 'Ann Stone', team: 'AAA', stats: [{ stat: 'SOG', value: 1.65 }, { stat: 'TOI', value: '20:00' }] }] });
  onScreen(S, r3, G0('nhl', { period: 1, periodName: '1st', timeRemainingMinutes: 16, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 }), { box: [row({ sog: 1, toi: '2:00' }, 2)] });
  T('1f. hockey: "Needs 2 SOG in ~18m · 1.35× normal" (1.65 in 20 minutes of ice before the game)', () => { const c = card(S, sog, true, r3, { ml: 18, mlBy: 'min' }); return [/ · Needs 2 SOG in ~18m · 1\.35× normal · /.test(c.line), c.line]; });
}

// ── 2. normal is the pre-game rate ──
{
  const t = PR('Points', 24.5, 'over', 26, 18, 34), r = recOf('nba', { projected_points: { away: 112, home: 116 }, player_props: [t], player_projections: [{ player: 'Ann Stone', team: 'AAA', stats: [{ stat: 'PTS', value: 26 }, { stat: 'MIN', value: 34 }] }] });
  const at = (g, ml) => { onScreen(S, r, g, { box: [row({ pts: 6 }, 14)] }); return card(S, t, true, r, ml); };
  T('2a. across a 4-minute rest (his minutes left unchanged) the readout doesn\'t move — "Needs 19 in ~20m · 1.24× normal" at 8:00 and at 4:00 of the 2nd', () => { const a = at(Q(2, 8, 0, 44, 46), { ml: 20, mlBy: 'min' }), b = at(Q(2, 4, 0, 52, 55), { ml: 20, mlBy: 'min' }), re = /Needs 19 in ~20m · 1\.24× normal/; return [re.test(a.line) && re.test(b.line) && a.nv && b.nv && a.nv.x === b.nv.x, [a.line, b.line]]; });
  const t2 = PR('Points', 24.5, 'over', 31, 24, 38), live = recOf('nba', { projected_points: { away: 120, home: 125 }, player_props: [t2], player_projections: [{ player: 'Ann Stone', team: 'AAA', stats: [{ stat: 'PTS', value: 31 }, { stat: 'MIN', value: 30 }] }] }, { at: Date.now() - 60e3, kind: 'live', live: { away: 50, home: 52 }, frac: 0.6, fracRaw: 0.6 });
  T('2b. a newer in-game reading that projects him at 31: still against the pre-game 26 in 34 minutes (1.24×), the title saying whose number it is', () => { onScreen(S, r, Q(2, 4, 0, 52, 55), { box: [row({ pts: 6 }, 14)], preds: { live } }); const st = S.liveOf(t2, true, live); Object.assign(st.nums, { ml: 20, mlBy: 'min' }); const v = S.nvOf(st.nums, t2, true, live); return [Math.abs(v.x - 19 / 20 / (26 / 34)) < 1e-9 && v.src === 'pre' && /the pre-game reading's 26 over his projected 34 min/.test(S.nvTip(v)), [v.x, S.nvTip(v)]]; });
  T('2c. no pre-game reading saved: the newest reading\'s own number, and the title says so', () => { onScreen(S, live, Q(2, 4, 0, 52, 55), { box: [row({ pts: 6 }, 14)], preds: { pre: null, live } }); const st = S.liveOf(t2, true, live); Object.assign(st.nums, { ml: 20, mlBy: 'min' }); const v = S.nvOf(st.nums, t2, true, live); return [Math.abs(v.x - 19 / 20 / (31 / 30)) < 1e-9 && v.src === 'new' && /reading's 31 over his projected 30 min \(no pre-game number of it\)/.test(S.nvTip(v)), [v.x, S.nvTip(v)]]; });
  T('2d. the total the same: a newer reading\'s 245 moves "on track for", never "× normal" (228 before the game)', () => { const a = TP('Total', 'Over 224.5', 245), l2 = { ...live, pred: { ...live.pred, team_picks: [a] } }; onScreen(S, r, Q(2, 4, 0, 52, 55), { preds: { live: l2 } }); const st = S.liveOf(a, false, l2), v = S.nvOf(st.nums, a, false, l2); return [v && Math.abs(v.x - (118 / 28) / (228 / 48)) < 1e-9 && v.src === 'pre', v]; });
  T('2e. a pre-game reading of another day\'s game between them is not this game\'s (a start over 12 hours apart)', () => { const old = { ...r, start: new Date(Date.now() - 60 * 3600e3).toISOString() }; onScreen(S, live, Q(2, 4, 0, 52, 55), { box: [row({ pts: 6 }, 14)], preds: { pre: old, live } }); const st = S.liveOf(t2, true, live); Object.assign(st.nums, { ml: 20, mlBy: 'min' }); const v = S.nvOf(st.nums, t2, true, live); return [v && v.src === 'new' && Math.abs(v.rate - 31 / 30) < 1e-9, v && [v.src, v.rate]]; });
}

// ── 3. the clock fallback, said ──
{
  const t = PR('Points', 24.5, 'over', 26, 18, 34), r = recOf('nba', { projected_points: { away: 112, home: 116 }, player_props: [t], player_projections: [{ player: 'Ann Stone', team: 'AAA', stats: [{ stat: 'PTS', value: 26 }, { stat: 'MIN', value: 34 }] }] });
  onScreen(S, r, Q(3, 5, 10, 80, 84), { box: [row({ pts: 16 }, 21)] });
  for (const [nm, ml] of [['the box has no minutes of his (mlBy "clock")', { ml: 17.17, mlBy: 'clock' }], ['no minutes figure at all', null]]) T(`3a. ${nm}: the game clock in whole minutes, no "~" — "Needs 9 in 17m · 0.97× normal" — and the title says why`, () => { const c = card(S, t, true, r, ml); return [/ · Needs 9 in 17m · 0\.97× normal · on track for /.test(c.line) && !/~/.test(c.line) && /class="nv" title="[^"]*the time left on the game clock \(no minutes of his to go by\)[^"]*the pre-game reading's 26 over 48 min/.test(c.h), c.line]; });
  { // the game clock's own form, on a total's card: whole minutes from 5:00 up, to the nearest; the clock itself under it
    const T4 = TP('Total', 'Over 260.5', 228), rt = recOf('nba', { projected_points: { away: 112, home: 116 }, team_picks: [T4] }), say = (p, m, x) => { onScreen(S, rt, Q(p, m, x, 80, 84)); return (/ in (\S+) · [\d.]+×\+? normal/.exec(card(S, T4, false, rt).line) || [])[1]; };
    const want = [[3, 5, 10, '17m'], [3, 5, 29, '17m'], [3, 5, 30, '18m'], [4, 5, 31, '6m'], [4, 5, 29, '5m'], [4, 5, 0, '5m'], [4, 4, 59, '4:59'], [4, 1, 0, '1:00'], [4, 0, 45, '0:45.0']], got = want.map(([p, m, x]) => say(p, m, x));
    T('3a. by the game clock: 17:10 → "17m", 5:00 → "5m", 4:59 → "4:59", under a minute "0:45.0"; to the nearest minute (17:29 → 17m, 17:30 → 18m)', () => [got.every((x, i) => x === want[i][3]), got]);
    T('3a. …the figure still by the second: 17:10 and 16:40 both say "17m", at two figures', () => { const f = (m, x) => { onScreen(S, rt, Q(3, m, x, 80, 84)); return flat((/<span class="nv"[^]*?<\/b> normal/.exec(card(S, T4, false, rt).h) || [''])[0]); }, a = f(5, 10), b = f(4, 40); return [/ in 17m · /.test(a) && / in 17m · /.test(b) && a !== b, [a, b]]; });
    T('3a. …the title says it is the game clock, a soccer line\'s with its added time in', () => { onScreen(S, rt, Q(3, 5, 10, 80, 84)); const a = S.nvTip(card(S, T4, false, rt).nv), so = TP('Total Goals', 'Over 4.5', 2.6), rs = recOf('soccer', { projected_points: { away: 1.4, home: 1.2 }, team_picks: [so] }); onScreen(S, rs, G0('soccer', { period: 2, periodName: '2nd Half', timeRemainingMinutes: 66, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1 })); const c = card(S, so, false, rs); return [/over the time left on the game clock, against normal/.test(a) && / in 2\dm · /.test(c.line) && /over the time left on the game clock, added time included, against normal/.test(S.nvTip(c.nv)), [a, c.line]]; });
    T('3a. …never longer than the clock it stands for, at any second of a game (the line is no wider on a phone)', () => { const bad = []; let n = 0; for (let x = 1; x <= 5700; x++) { const v = { need: 9, under: false, left: x / 60, by: 'clock', unit: '', rate: 1, x: 1, W: 9, per: 9, src: 'pre', isProp: false, sport: 'nba' }, at = (/ in (\S+) · /.exec(flat(S.nvHtml(v))) || [])[1] || '', m = `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; n++; if (!at || at.length > (x < 60 ? 6 : m.length) || (x >= 300) !== /^\d+m$/.test(at)) bad.push([x, at]); } return [n === 5700 && !bad.length, bad.slice(0, 4)]; });
    onScreen(S, r, Q(3, 5, 10, 80, 84), { box: [row({ pts: 16 }, 21)] });
  }
  T('3b. his minutes known and none left (he has played his projected minutes out): no rate of nothing — the card\'s own words', () => { const c = card(S, t, true, r, { ml: 0, mlBy: 'min' }); return [/, needs 9 more · 17:10 left · on track for /.test(c.line) && !/normal|~/.test(c.line) && S.nvOf(c.st.nums, t, true, r) === null, c.line]; });
  T('3b. …his minutes cut by the props\' own evidence: fewer minutes, the same normal, the reason in the title', () => { const c = card(S, t, true, r, { ml: 6, mlBy: 'min', mw: 'foul' }); return [/ · Needs 9 in ~6m · 1\.96× normal · /.test(c.line) && /his expected minutes left \(cut for foul trouble\)/.test(c.h), c.line]; });
  T('3c. under a minute of his left: "in <1m"', () => { const c = card(S, t, true, r, { ml: 0.4, mlBy: 'min' }); return [/ · Needs 9 in <1m · 5×\+ normal · /.test(c.line), c.line]; });
  T('3d. a pitcher by his outs, against the pre-game reading\'s rate an out where the tracker gives it (np), else the one he is priced at (nr); never by the game\'s innings', () => { const k = PR('Strikeouts', 6.5, 'over', 7.1, 4, 10), rb = recOf('mlb', { projected_points: { away: 4.4, home: 4.2 }, player_props: [k] }); onScreen(S, rb, G0('mlb', { period: 3, periodName: 'Top 3rd', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 }), { box: [row({ k: 3, ip: '2.0' }, 0)] }); const n = { kind: 'count', src: 'box', have: 3, more: 4, secs: null, leftTxt: '~7 innings left', line: 6.5, dir: 'over', ml: 12, mlBy: 'outs' }; const a = S.nvOf({ ...n, nr: 0.4, np: 0.35 }, k, true, rb), b = S.nvOf({ ...n, nr: 0.4 }, k, true, rb), z = S.nvOf({ ...n, ml: undefined, mlBy: 'clock', nr: 0.4 }, k, true, rb); return [a && Math.abs(a.x - 4 / 12 / 0.35) < 1e-9 && b && Math.abs(b.x - 4 / 12 / 0.4) < 1e-9 && z === null && / in ~12 outs · 0\.95× normal/.test(flat(S.nvHtml(a))), [a && flat(S.nvHtml(a)), b && b.x, z]]; });
}

// ── 4. none where there is nothing to need, and never an odd number ──
{
  const P = [TP('Moneyline', 'HHH', '', 'HHH'), TP('Spread', 'AAA +4.5', '', 'AAA'), TP('Overtime', 'No', '')], r = recOf('nba', { ...PTS, team_picks: P });
  onScreen(S, r, Q(3, 5, 10, 80, 84), {});
  T('4a. a margin, a winner and a yes / no have no "needs N": their lines as they were', () => { const L = P.map(t => card(S, t, false, r).line); return [L.every(x => !/normal|Needs|Room for/.test(x)) && /AAA down 4, can lose by up to 4 · 17:10 left/.test(L[1]) && typeof S.nvOf === 'function', L]; });
  const pt = PR('Points', 24.5, 'over', 26, 18, 34), r2 = recOf('nba', { ...PTS, player_props: [pt], team_picks: [TP('Total', 'Over 224.5', 225)] });
  T('4b. a line already won, or lost, says none', () => { onScreen(S, r2, Q(4, 5, 0, 120, 110), { box: [row({ pts: 27 }, 30)] }); const a = card(S, pt, true, r2, { ml: 5, mlBy: 'min' }), b = card(S, r2.pred.team_picks[0], false, r2); return [[a, b].every(c => c.st.done === 'won' && !/normal/.test(c.line)) && typeof S.nvOf === 'function', [a.line, b.line]]; });
  T('4c. a player fouled out, and a line with no time left: none', () => { onScreen(S, r2, Q(4, 5, 0, 100, 100), { box: [row({ pts: 14, pf: 6 }, 30)] }); const a = card(S, pt, true, r2, { ml: 5, mlBy: 'min' }); const n = { kind: 'count', src: 'box', have: 3, more: 2, secs: 0, tot: 2880, line: 5.5, dir: 'over', haveTxt: 'has 3', needTxt: 'needs 3 more' }; return [!/normal/.test(a.line) && S.nvOf(n, pt, true, r2) === null && S.nvOf({ ...n, secs: 600, more: 0 }, pt, true, r2) === null, a.line]; });
  const q4 = PR('4th Quarter Points', 6.5, 'over', 7, 3, 11), r3 = recOf('nba', { ...PTS, player_props: [q4] });
  T('4d. a player\'s part not begun, by the clock: the card keeps "the 4th quarter still to start"', () => { onScreen(S, r3, Q(3, 5, 10, 80, 84), { box: [row({ pts: 16 }, 21)] }); const c = card(S, q4, true, r3); return [/needs 7 more · the 4th quarter still to start/.test(c.line) && typeof S.nvOf === 'function', c.line]; });
  T('4e. tennis (no clock to need it in): none', () => [S.nvOf({ kind: 'count', have: 10, more: 12, secs: null, line: 21.5, dir: 'over' }, { market: 'Total Games', pick: 'Over 21.5', team: 'game' }, false, recOf('tennis', { projected_points: { away: 11, home: 11 } })) === null, '']);
  T('4f. never "NaN", "Infinity", "0.00×", a 0 or a negative need, over 4,000 made-up numbers', () => { onScreen(S, r2, Q(3, 5, 10, 80, 84), {}); const bad = []; let n = 0, some = 0; for (const have of [0, 3, 8.5, 9, 40]) for (const line of [-1, 0, 0.5, 3, 9, 9.5, 224.5]) for (const more of [0, 1e-9, 4, NaN]) for (const secs of [null, 0, 0.4, 30, 1030, 2880, NaN]) for (const dir of ['over', 'under']) for (const ml of [undefined, 0, 0.001, 9, NaN]) { const nu = { kind: 'count', src: 'box', have, more, line, dir, secs, tot: 2880, ticks: 1, haveTxt: `has ${have}`, needTxt: 'x', ...(ml === undefined ? {} : { ml, mlBy: 'min' }) }; const v = S.nvOf(nu, pt, true, r2); n++; if (!v) continue; some++; const x = flat(S.nvHtml(v, nu)); if (!/^(?:Needs|Room for) [1-9]\d* in (?:~\d+m|<1m|(?:[5-9]|[1-9]\d+)m|[0-4]:\d\d(?:\.\d)?) · (?:\d\.\d\d×|5×\+) normal$/.test(x) || / 0\.00×/.test(x)) bad.push(x); } return [n > 3000 && some > 100 && bad.length === 0, [n, some, bad.slice(0, 4)]]; });
}

// ── 5. a part's line ──
{
  const pp = { projected_points: { away: 112, home: 116 }, period_points: [{ period: 'Q1', away: 30, home: 30 }, { period: 'Q2', away: 28, home: 29 }, { period: 'Q3', away: 28, home: 29 }, { period: 'Q4', away: 26, home: 28 }] };
  const q3 = TP('3rd Quarter Total Points', 'Under 58.5', 57), rest = TP('Rest of Game Total Points', 'Under 90.5', 88), r = recOf('nba', { ...pp, team_picks: [q3] });
  onScreen(S, r, Q(3, 6, 0, 80, 84), { per: [{ sequence: 1, label: '1st', awayTeamScore: 30, homeTeamScore: 30 }, { sequence: 2, label: '2nd', awayTeamScore: 28, homeTeamScore: 28 }] });
  T('5a. a quarter\'s total against that quarter\'s own number (57 in the 3rd, over 12 minutes)', () => { const c = card(S, q3, false, r); return [c.nv && c.nv.W === 57 && c.nv.per === 12 && Math.abs(c.nv.x - (c.nv.need / 6) / (57 / 12)) < 1e-9 && / in 6m · /.test(c.line), [c.line, c.nv]]; });
  T('5b. …the same with no row of it in the reading but the panel\'s own split (gen.prd), else its share of the game\'s', () => { const r1 = { ...recOf('nba', { projected_points: { away: 112, home: 116 }, team_picks: [q3] }), gen: { prd: { Q3: [29, 31, 'm'] } } }, r0 = recOf('nba', { projected_points: { away: 112, home: 116 }, team_picks: [q3] }); const g = S.cur.game, per = S.cur.livePeriods; onScreen(S, r1, g, { per }); const a = card(S, q3, false, r1).nv; onScreen(S, r0, g, { per }); const b = card(S, q3, false, r0).nv; return [a && a.W === 60 && b && Math.abs(b.W - 57) < 1e-9, [a && a.W, b && b.W]]; });
  T('5c. the rest of the game, read at the half: against the whole game\'s pre-game rate (228 over 48 minutes), what it has counted from the reading on', () => { const lv = recOf('nba', { projected_points: { away: 118, home: 122 }, team_picks: [rest] }, { kind: 'live', at: Date.now() - 60e3, live: { away: 58, home: 58 }, frac: 0.5, fracRaw: 0.5 }); onScreen(S, r, Q(3, 6, 0, 80, 84), { preds: { live: lv } }); const c = card(S, rest, false, lv); return [c.nv && Math.abs(c.nv.rate - 228 / 48) < 1e-9 && c.st.nums.have === 48 && c.nv.need === 42, [c.line, c.nv && c.nv.rate]]; });
  const h2 = PR('2nd Half Points', 12.5, 'over', 13, 8, 18), rp = recOf('nba', { ...pp, player_props: [h2], player_projections: [{ player: 'Ann Stone', team: 'AAA', stats: [{ stat: 'PTS', value: 26 }, { stat: 'MIN', value: 34 }] }] });
  T('5d. a player\'s half, by his minutes: his whole game\'s rate a minute (26 over 34)', () => { onScreen(S, rp, Q(3, 6, 0, 80, 84), { box: [row({ pts: 14 }, 24)] }); const n = { kind: 'count', src: 'box', have: 2, more: 9, secs: 1080, tot: 1440, line: 12.5, dir: 'over', ml: 10, mlBy: 'min' }; const v = S.nvOf(n, h2, true, rp); return [v && Math.abs(v.rate - 26 / 34) < 1e-9 && v.need === 11 && v.left === 10, v]; });
}

// ── 6. a team count, and a number priced from a fallback ──
{
  const reb = TP('Total Rebounds', 'Over 84.5', 86, 'game', 'rebounds'), one = TP('AAA Rebounds', 'Under 48.5', '', 'AAA', 'rebounds'), r = recOf('nba', { ...PTS, team_picks: [reb], team_stats: [{ team: 'AAA', stat: 'Rebounds', value: 44 }, { team: 'HHH', stat: 'Rebounds', value: 42 }, { team: 'AAA', stat: '1st Half Rebounds', value: 21 }] });
  const tb = TB({ reb: 30, fg: '30/60' }, { reb: 28, fg: '31/60' });
  onScreen(S, r, Q(3, 6, 0, 80, 84), { tb });
  T('6a. "58 rebounds so far · Needs 27 in 18m · 0.84× normal" (the reading\'s 86 over 48 minutes)', () => { const c = card(S, reb, false, r); return [/^Live: 58 rebounds so far · Needs 27 in 18m · 0\.84× normal · on track for /.test(c.line), c.line]; });
  T('6b. a side\'s line with no number of its own: the reading\'s team_stats row of the whole game (44, never the half\'s 21)', () => { const v = S.nvOf({ kind: 'count', src: 'box', have: 30, more: 16, secs: 1080, tot: 2880, line: 48.5, dir: 'under' }, one, false, r); return [v && v.W === 44 && v.per === 48 && v.need === 18 && v.src === 'pre', v]; });
  T('6c. an in-game card on a count the pre-game reading projects: against the pre-game 86, not the card\'s own 92', () => { const lv = recOf('nba', { ...PTS, team_picks: [{ ...reb, projection: 92, at0: 45 }] }, { kind: 'live', at: Date.now() - 60e3, live: { away: 58, home: 58 }, frac: 0.5, fracRaw: 0.5 }); S.cur.preds.live = lv; const v = S.nvOf({ kind: 'count', src: 'box', have: 58, more: 34, secs: 1080, tot: 2880, line: 84.5, dir: 'over' }, lv.pred.team_picks[0], false, lv); S.cur.preds.live = null; return [v && v.W === 86 && v.src === 'pre', v]; });
  const sk = TP('Total Sacks', 'Over 4.5', '', 'game', 'sacks'), rf = recOf('nfl', { projected_points: { away: 24, home: 22 }, team_picks: [sk] });
  onScreen(S, rf, G0('nfl', { period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 28, awayTeamScore: 17, homeTeamScore: 13 }), { tb: TB({ sack: 1 }, { sack: 1 }) });
  T('6d. no number anywhere in the reading: the league\'s usual, and the title says so', () => { const c = card(S, sk, false, rf); return [c.nv && c.nv.src === 'typ' && /Needs 3 in 21m · 1\.75× normal/.test(c.line) && /the league's usual, 4\.8 over 60 min/.test(S.nvTip(c.nv)), [c.line, c.nv && S.nvTip(c.nv)]]; });
  const fb = (k, re) => T(`6e. nums.fb "${k}": the card tags its number, the reason in the title`, () => { const st = S.liveOf(sk, false, rf); st.nums.fb = k; const h = S.trackHtml(sk, false, rf, st); return [re.test(flat(h)) && /<span class="dim nwr" title="No [^"]+">\(/.test(h), flat(h)]; });
  fb('conf', /on track for \d+\.\d \(est\.\) · likely/); fb('typ', /on track for \d+\.\d \(league\) · likely/); fb('own', /on track for \d+\.\d \(game\) · likely/);
  // (the merge: the team counts' pricing sets it now — fb 'typ' where no number of the reading's is there —, so the tag is asked of the card as
  //  the tracker gives it, and the guard of a count the reading does project)
  T('6f. a team count with no number in the reading says so by itself: "on track for 3.7 (league)"', () => { const c = card(S, sk, false, rf); return [/on track for \d+\.\d \(league\) · likely/.test(c.line) && c.st.nums.fb === 'typ', c.line]; });
  T('6f. (guard) a count the reading projects: no tag', () => { onScreen(S, r, Q(3, 6, 0, 80, 84), { tb }); const c = card(S, reb, false, r); return [!!c.nv && !/\((?:est\.|league|game)\)/.test(c.line), c.line]; });
}

// ── 7. the need agrees with the ★ row's and the gauge's ──
{
  const bad = []; let n = 0; const r = recOf('nba', { ...PTS, team_picks: [] });
  T('7. over whole and half lines, both sides: the readout\'s number is the ★ row\'s (ndOf) and the gauge\'s (popRoom)', () => {
    for (const L of [164, 165, 200.5, 201, 224.5, 230]) for (const side of ['Over', 'Under']) { const t = { market: 'Total', pick: `${side} ${L}`, team: 'game', counts: 'score', confidence: 70, reason: 'r' }; r.pred.team_picks = [t]; onScreen(S, r, Q(3, 6, 0, 80, 84), {}); const st = S.liveOf(t, false, r); if (!st || st.done || !st.nums) continue; const v = S.nvOf(st.nums, t, false, r), N = S.ndOf({}, [t, false, r], st), g = side === 'Under' ? (/room for (\d+) more/.exec(S.popRoom(L, 164)) || [])[1] : null; n++;
      if (v ? !N || N.need !== v.need || (side === 'Under' && String(v.need) !== g) : N && N.need >= 1) bad.push([side, L, v && v.need, N && N.need, g]); }
    return [n >= 8 && bad.length === 0, [n, bad]]; });
}

// ── 8. the Total tile ──
const BASE = gitShow(BASE_REF);
{
  const r = recOf('nba', { projected_points: { away: 112, home: 116 } }), g = Q(3, 5, 10, 81, 77);
  const tile = X => { onScreen(X, r, g); return (X.ladTot(r) || {}).html || ''; }, rowsOf = h => [...h.matchAll(/<div class="lr( sf)?"><span class="ll">([^<]*)<\/span> <span class="g-[a-f]">\d+%<\/span>(.*?)<\/div><\/div>|<div class="lr( sf)?"><span class="ll">([^<]*)<\/span> <span class="g-[a-f]">\d+%<\/span>(.*?)<\/div>/g)].map(m => ({ safe: !!(m[1] || m[4]), line: m[2] || m[5], rest: m[3] || m[6] || '' }));
  const h = tile(S), R = rowsOf(h);
  T('8a. each side\'s line at the bar says it beside itself — "Over 222.5 · Needs 65 in 17m · 0.80× normal", "Under 254.5 · Room for 96 in 17m · …" — and no other row does', () => [R.filter(x => x.safe).length === 2 && R.every(x => x.safe === /class="nv lt"/.test(x.rest)) && /Over \d+\.5 \d+% Needs \d+ in 17m · 0\.\d\d× normal← the line past/.test(flat(h)) && /Under \d+\.5 \d+% Room for \d+ in 17m · 1\.\d\d× normal← the line past/.test(flat(h)), [R.map(x => [x.safe, x.line, flat(x.rest)]), flat(h).slice(0, 200)]]);
  T('8b. not on the head (the Settled figure\'s): the head names no line', () => { const hd = (/<div class="tpj lhd">[^]*?<\/div>/.exec(h) || [''])[0]; return [hd.length > 50 && !/nv|normal/.test(hd) && /class="nv/.test(h), flat(hd)]; });
  const so = recOf('soccer', { projected_points: { away: 1.4, home: 1.2 } });
  T('8c. with no line at the bar, the one nearest on track carries it, its "needs a goal" said once', () => { const x = load(NAMES); const gs = G0('soccer', { period: 2, periodName: '2nd Half', timeRemainingMinutes: 75, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 2 }); let hit = null; for (const b of [60, 70, 80, 90]) { x.settings.minConf = b; x.settings.totalsHigh = false; onScreen(x, so, gs); const q = (x.ladTot(so) || {}).html || ''; if (/no line at the/.test(q)) { hit = q; break; } } const f = flat(hit || ''); return [!!hit && (hit.match(/class="nv(?: lt)?"/g) || []).length === 1 && /Over 3\.5 \d+% Needs 1 in 15m · \d\.\d\d× normal/.test(f) && !/needs a goal/.test(f), f.slice(0, 220)]; });
  if (!BASE) noHistory(check, BASE_REF, 'the tile against 1.70.12'); else {
    const B = load(NAMES, undefined, BASE), un = z => z.replace(/ <span class="nv(?: lt)?"[^>]*>[^]*?<\/b> normal<\/span><\/span>/g, '');
    T('8d. with the readout taken out the tile is 1.70.12\'s byte for byte: no row added, its lines, their chances and every other row as they were', () => { const b = tile(B), a = un(tile(S)); return [b.length > 500 && a === b && tile(S) !== b, [a.length, b.length]]; });
  }
}

// ── 9. the ticker ──
{
  const src = SRC.replace('  let tickRaf = 0, tickBase = null,', '  function setTk(u, b) { ui = u; tickBase = b; }\n  let tickRaf = 0, tickBase = null,');
  const X = load(['tickLiveNow', 'cur', 'view', 'setTk'], undefined, src);
  const el = (ds, kids) => ({ dataset: ds, classList: { contains: () => false, add() {}, remove() {}, toggle() {} }, closest: () => null, querySelector: q => kids[q] || null });
  const leaf = (t, ds = {}) => ({ textContent: t, dataset: ds, title: '', classList: { contains: () => false, add() {}, remove() {}, toggle() {} }, hasAttribute: () => false, removeAttribute() {} });
  T('9a. by the clock the figure runs with it: at 10:00 left "Needs 60" against 4.75 a minute is 1.26×, the clock beside it 10m', () => { const nv = leaf('0.70×', { nn: '60', nr: '4.75' }), lc = leaf('17:10'); const e = el({ s: '600', h: '164', m: '50', k: 'count', t: '1' }, { '.lc': lc, '.lp': leaf('x'), '.nvx[data-nn]': nv }); X.setTk({ body: { querySelectorAll: q => (q.startsWith('.lt') ? [e] : []), querySelector: () => null }, head: null }, { left: 600, period: 3 }); X.view.open = true; Object.assign(X.cur, { sport: 'nba', key: 'nba:77', game: Q(3, 10, 0, 80, 84), gameAt: Date.now(), watch: { sport: 'nba', id: 77 } }); X.tickLiveNow(true); return [nv.textContent === '1.26×' && lc.textContent === '10m', [nv.textContent, lc.textContent]]; });
  { // Real's clock running, sent every second and drawn four times a second, under two lines as drawn: one with the readout, one with the bare clock (a tile's head)
    const count = (t, ds) => { const e = leaf(t, ds); let v = t; e.w = []; Object.defineProperty(e, 'textContent', { get: () => v, set: x => { v = x; e.w.push(x); } }); return e; };
    const RD = Date, run = (s, p0, len) => { // s: the lines' seconds as drawn, p0: the period's clock then
      const lc = count('drawn'), nv = count('drawn', { nn: '9', nr: '0.55' }), bare = count('drawn'), els = [el({ s: String(s), h: '16', m: '9', k: 'count', t: '1' }, { '.lc': lc, '.lp': leaf('x'), '.nvx[data-nn]': nv }), el({ s: String(s), h: '162', m: '85', k: 'count', t: '1', cw: '1' }, { '.lc': bare, '.lp': leaf('x') })];
      const Y = load(['tickLiveNow', 'cur', 'view', 'setTk', 'noteObs'], undefined, src), t0 = RD.now(), at = []; let now = t0; const gm = l => Q(3, Math.floor(l / 60), l % 60, 80, 84);
      global.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } };
      try { Object.assign(Y.cur, { sport: 'nba', key: 'nba:77', game: gm(p0), gameAt: t0, watch: { sport: 'nba', id: 77 } }); Y.view.open = true; Y.setTk({ body: { querySelectorAll: q => (q.startsWith('.lt') ? els : []), querySelector: () => null }, head: null }, { left: p0, period: 3 });
        for (let k = -8; k < 0; k++) Y.noteObs(gm(p0 - k), t0 + k * 1000, 'store');
        for (let f = 0; f <= len * 4; f++) { now = t0 + f * 250; if (f % 4 === 0) { const g = gm(p0 - f / 4); Y.cur.game = g; Y.cur.gameAt = now; Y.noteObs(g, now, 'store'); } Y.tickLiveNow(true); at.push([lc.textContent, bare.textContent]); }
      } finally { global.Date = RD; }
      return { lc: lc.w, nv: nv.w, bare: bare.w, at }; };
    const sec = t => { const m = /^(\d+):(\d\d)$/.exec(t); return m ? +m[1] * 60 + +m[2] : NaN; };
    T('9d. the minute changes through the ticker, no redraw: from 17:10, "17m" is written once, then nothing until the clock beside it passes 16:30, then "16m" once — while a tile\'s head beside it is written every second and the figure runs', () => { const z = run(1030, 310, 70); return [JSON.stringify(z.lc) === '["17m","16m"]' && z.bare.length > 60 && z.bare[0] === '17:10' && z.at.every(([a, b]) => (sec(b) >= 990 ? a === '17m' : sec(b) < 989 ? a === '16m' : /^1[67]m$/.test(a))) && z.nv.length > 2 && z.nv.length < 20, [z.lc, `${z.bare.length} seconds written on the head, ${z.bare[0]} → ${z.bare[z.bare.length - 1]}`, z.nv]]; });
    T('9e. …from 5:05 it says "5m" down to 5:00, then ticks with the clock beside it: "4:59", "4:58" …', () => { const z = run(305, 305, 10); return [z.lc[0] === '5m' && z.lc[1] === '4:59' && z.lc[2] === '4:58' && z.at.every(([a, b]) => (sec(b) >= 300 ? a === '5m' : a === b)), z.lc]; });
  }
  const t = PR('Points', 24.5, 'over', 26, 18, 34), r = recOf('nba', { ...PTS, player_props: [t] }); onScreen(S, r, Q(3, 5, 10, 80, 84), { box: [row({ pts: 16 }, 21)] });
  T('9b. by his minutes there is nothing to run: no clock on the line, no data for the ticker, outside the ticking span — his minutes don\'t run while he sits', () => { const h = card(S, t, true, r, { ml: 11, mlBy: 'min' }).h; return [/<span class="nv" title="[^"]*"><span class="nwr">Needs 9<\/span> <span class="nwr">in ~11m<\/span>[^]*?<\/span> · <span class="lt" data-s="1030"[^>]*>on track for <b class="lp/.test(h) && !/data-nn/.test(h) && !/class="lc/.test(h), h.slice(0, 200)]; });
  T('9c. by the clock it is the card\'s own ticking line (one clock on the card)', () => { const h = card(S, t, true, r).h; return [/<span class="lt" data-s="1030"[^>]*><span class="nv" title="[^"]*"><span class="nwr">Needs 9<\/span> <span class="nwr">in <span class="lc[^"]*">17m<\/span><\/span> · <span class="nwr"><b class="nvx" data-nn="9" data-nr="0?\.\d+">/.test(h) && (h.match(/class="lc/g) || []).length === 1, h.slice(0, 260)]; });
}

// ── 10. the pace / luck tag ──
{
  const sh = { 1: [420, 880, 130, 350, 180, 220, 10], 2: [410, 870, 120, 340, 170, 210, 10] };
  const tileRow = (a, h, g = Q(3, 0, 1, 60, 78), keep = { sh }) => { const r = recOf('nba', { projected_points: { away: 112, home: 116 } }, keep); onScreen(S, r, g, { tb: TB(a, h) }); return S.shlHtml(r, g, 'nba', NM); };
  const usual = { fg: '31/65', '3fg': '10/26', fts: '12/15' };
  T('10a. basketball, a side with many more shots than usual (84 tries where ~66 is usual after three) and few in (25): "Fast · Cold" leads its shooting row', () => { const x = tileRow({ fg: '25/84', '3fg': '5/30', fts: '5/6' }, usual); return [/<b>AAA<\/b> <b class="t-mid nwr" title="[^"]+">Fast · Cold<\/b> /.test(x) && /class="lw lshl lpt"/.test(x) && (x.match(/ · (?:Cold|Hot)</g) || []).length === 1, flat(x)]; });
  T('10b. …few shots, many in: "Slow · Hot"', () => { const x = tileRow({ fg: '35/48', '3fg': '10/18', fts: '5/6' }, usual); return [/Slow · Hot<\/b>/.test(x), flat(x)]; });
  T('10c. (guard) cold at an ordinary number of shots, many shots at an ordinary rate, many shots and many in: no tag', () => { const X = [tileRow({ fg: '20/65', '3fg': '5/26', fts: '5/6' }, usual), tileRow({ fg: '40/84', '3fg': '11/30', fts: '5/6' }, usual), tileRow({ fg: '56/84', '3fg': '18/30', fts: '5/6' }, usual)]; return [X.every(x => !/Fast|Slow|High vol|Low vol|lpt/.test(x)) && /▼/.test(X[0]) && typeof S.ptTagHtml === 'function', X.map(flat)]; });
  T('10d. (guard) never on a small sample: 2 of 16 in the first minutes says nothing at all', () => { const x = tileRow({ fg: '2/16', '3fg': '0/7', fts: '0/0' }, { fg: '6/12', '3fg': '2/5', fts: '0/0' }, Q(1, 8, 0, 4, 14)); return [!/Fast|Cold/.test(x) && typeof S.ptTagHtml === 'function', flat(x)]; });
  T('10e. the row that carries a tag comes out of the tile\'s fold; one without stays folded', () => { const a = S.ladPart('<div class="lw lshl lpt">x</div>'), b = S.ladPart('<div class="lw lshl">x</div>'); return [/lpt/.test(a.keep) && a.fold.length === 0 && b.fold.length === 1, [a, b]]; });
  const t = PR('Points', 24.5, 'over', 26, 18, 34), kp = { sv: { 101: [0.5, 0.2, 0.15, 10] }, hs: { 101: [90, 190, 30, 80, 40, 50, 20] } };
  const pl = (fg, min) => { const r = recOf('nba', { ...PTS, player_props: [t] }, kp); onScreen(S, r, Q(3, 5, 10, 80, 84), { box: [row({ pts: 8, fg, '3fg': '1/5', fts: '1/2' }, min)] }); return S.shvHtml(t, r); };
  T('10f. a player\'s prop card: 18 shots in 21 minutes (10.5 usual) with 4 in — "High vol · Cold · shots tonight: FGA 18 …", in his shots line, no line added', () => { const x = pl('4/18', 21); return [/^High vol · Cold · shots tonight: FGA 18 \(usual ~10\.5 by 21 min\) ▲/.test(flat(x)) && (x.match(/<div/g) || []).length === 1, flat(x)]; });
  T('10g. (guard) his shots up and falling as usual, or cold at his usual shots: no tag', () => { const X = [pl('9/18', 21), pl('1/10', 21)]; return [X.every(x => /^shots tonight:/.test(flat(x))) && typeof S.ptTagHtml === 'function', X.map(flat)]; });
  const rk = recOf('nhl', { projected_points: { away: 3, home: 3 }, team_stats: [{ team: 'AAA', stat: 'Shots on goal', value: 30 }, { team: 'HHH', stat: 'Shots on goal', value: 29 }] }), nh = (a, h, sc) => { const g = G0('nhl', { period: 3, periodName: '3rd', timeRemainingMinutes: 20, timeRemainingSeconds: 0, awayTeamScore: sc[0], homeTeamScore: sc[1] }); onScreen(S, rk, g, { tb: TB({ sog: a }, { sog: h }) }); return S.hkShotHtml.length >= 3 ? S.hkShotHtml(rk, g, S.cur.liveTeamBox, NM) : ''; };
  T('10h. hockey after two: 30 shots (20 usual) and none in — "AAA High vol · Cold" leads the shots row; 12 shots with 4 in — "Low vol · Hot"', () => { const a = nh(30, 18, [0, 2]), b = nh(12, 19, [4, 2]); return [/^AAA High vol · Cold · Shots AAA 30/.test(flat(a)) && /^AAA Low vol · Hot · Shots/.test(flat(b)), [flat(a), flat(b)]]; });
  T('10i. (guard) hockey: 27 shots with 3 in, or none in from 9: no tag', () => { const X = [nh(27, 18, [3, 2]), nh(9, 18, [0, 2])]; return [X.every(x => !/vol ·/.test(x)) && typeof S.ptTagHtml === 'function', X.map(flat)]; });
  const rs = recOf('soccer', { projected_points: { away: 1.4, home: 1.1 } }), sc = (xa, xh, s2) => { const x = load(NAMES), g = G0('soccer', { period: 2, periodName: '2nd Half', timeRemainingMinutes: 70, timeRemainingSeconds: 0, awayTeamScore: s2[0], homeTeamScore: s2[1] }); onScreen(x, rs, g, { tb: TB({ xG: xa, cor: 3 }, { xG: xh, cor: 3 }) }); return x.socTotHtml(rs, g); };
  T('10j. soccer at 70\': 2.6 xG where ~1.05 was expected, and no goal — "High vol · Cold AAA 0 from 2.60 xG — behind its chances"', () => { const x = sc(2.6, 0.5, [0, 1]); return [/Goals against tonight's xG: High vol · Cold AAA 0 from 2\.60 xG — behind its chances/.test(flat(x)) && /class="lw skxg lpt"/.test(x), flat(x)]; });
  T('10k. (guard) soccer: 1.4 xG and no goal is a goal behind but no far-off chance (1 in 4): the sentence, no tag', () => { const x = sc(1.4, 0.5, [0, 1]); return [/behind its chances/.test(flat(x)) && !/vol ·|lpt/.test(x) && typeof S.ptTagHtml === 'function', flat(x)]; });
}

// ── 11. "the pace so far points to N" ──
{
  const t = TP('Total', 'Under 230.5', 228), r = recOf('nba', { projected_points: { away: 112, home: 116 }, team_picks: [{ ...t, confidence: 70 }] });
  onScreen(S, r, Q(3, 5, 10, 81, 77), {});
  const h = (() => { try { return S.scalpHtml(r); } catch (e) { return `ERR ${e.message}`; } })(), f = flat(h);
  T('11a. Wait for the drop says where it is on track to end and what the line needs, never a pace', () => [/On track for \d+(?:\.\d)? at the reading's rate from here — Room for 72 in 17m · 0\.88× normal · /.test(f) && !/pace so far/.test(f), f.slice(0, 400)]);
  T('11b. gone from the script, and what only it used (PACE_FROM)', () => [!/the pace so far points to/.test(SRC) && !/PACE_FROM/.test(SRC), '']);
}

// ── 12. display only ──
(async () => {
  // (the merge: the other parts of 1.70.13 move the tracker's own numbers, so 1.70.12 is no base for this any more: the script itself with the
  //  readout cut out of it — nvOf giving none — is, and proves the same thing for good)
  const cut = SRC.replace('  function nvOf(n, t, isProp, rec) {', '  function nvOf(n, t, isProp, rec) { return null;'), isCut = cut !== SRC;
  {
    const B = load(NAMES, undefined, cut), diff = []; let n = 0;
    const picks = [TP('Total', 'Over 224.5', 228), TP('Total', 'Under 240', 228), TP('AAA Team Total', 'Over 108.5', 112, 'AAA'), TP('3rd Quarter Total Points', 'Under 58.5', 57), TP('Spread', 'HHH -2.5', '', 'HHH'), TP('Total Rebounds', 'Over 84.5', 86, 'game', 'rebounds')], props = [PR('Points', 24.5, 'over', 26, 18, 34), PR('Rebounds', 9.5, 'under', 8, 4, 12)];
    const r = recOf('nba', { projected_points: { away: 112, home: 116 }, team_picks: picks, player_props: props }), jn = x => JSON.stringify(x, (k, v) => (typeof v === 'function' ? 'f' : v));
    for (const g of [Q(1, 6, 0, 14, 15), Q(2, 4, 0, 52, 55), Q(3, 5, 10, 80, 84), Q(4, 1, 30, 108, 110)]) for (const X of [S, B]) onScreen(X, r, g, { box: [row({ pts: 14, reb: 5 }, 22)], tb: TB({ reb: 30, fg: '30/60' }, { reb: 28, fg: '31/60' }) });
    for (const g of [Q(1, 6, 0, 14, 15), Q(2, 4, 0, 52, 55), Q(3, 5, 10, 80, 84), Q(4, 1, 30, 108, 110)]) { const o = { box: [row({ pts: 14, reb: 5 }, 22)], tb: TB({ reb: 30, fg: '30/60' }, { reb: 28, fg: '31/60' }) }; onScreen(S, r, g, o); onScreen(B, r, g, o); for (const [t, ip] of [...picks.map(t => [t, false]), ...props.map(t => [t, true])]) { const a = S.liveOf(t, ip, r); S.trackHtml(t, ip, r, a); const b = B.liveOf(t, ip, r); n++; if (jn(a && { p: a.p, txt: a.txt, done: a.done, nums: a.nums }) !== jn(b && { p: b.p, txt: b.txt, done: b.done, nums: b.nums })) diff.push([t.market, g.period, a && a.txt, b && b.txt]); } }
    T(`12a. the tracker's words, chance and numbers (${n} lines, after the readout was drawn from them) are what they are with the readout cut out of the script, to the last character — "needs N more" for the list, the alerts and Claude's lines untouched`, () => [isCut && n === 32 && diff.length === 0 && typeof S.nvOf === 'function', diff.slice(0, 3)]);
  }
  // the requests: an in-game update after a pre-game reading, whose earlier picks' live lines go to Claude — with the readout and with it cut out of the script
  {
    const A = 11, H = 22, T0 = Date.parse('2026-12-02T20:00:00Z'), RD = Date; class SD extends RD { constructor(...a) { if (a.length) super(...a); else super(T0); } static now() { return T0; } }
    const TM = { [A]: { id: A, key: 'AWY', name: 'Aways', conference: 'E' }, [H]: { id: H, key: 'HOM', name: 'Homes', conference: 'W' } };
    const LG = { nba: { period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 66 }, nhl: { period: 2, periodName: '2nd', timeRemainingMinutes: 9, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 2 } };
    const read = sp => ({ summary: 's', winner: { team: 'Homes', win_probability: 64, projected_score: 'x' }, projected_points: sp === 'nba' ? { away: 110, home: 114 } : { away: 2.8, home: 3.2 }, team_picks: [], player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] });
    const pks = sp => ({ team_picks: [{ market: 'Total Points', pick: sp === 'nba' ? 'Over 225.5' : 'Over 5.5', confidence: 70, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }, { market: 'HOM Team Total', pick: sp === 'nba' ? 'Under 118.5' : 'Under 3.5', confidence: 68, team: 'HOM', counts: 'score', reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }], player_props: [] });
    const mkD = (sp, live) => ({ game: { id: 1, sport: sp, season: 2027, seasonType: 'regularseason', status: live ? 'inprogress' : 'scheduled', dateTime: '2026-12-02T19:00:00.000Z', awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], ...(live ? LG[sp] : {}) }, live, stats: null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, tags: {}, pbp: {} }, teamData: [{ team: TM[A] }, { games: [] }, TM[A], { team: TM[H] }, { games: [] }, TM[H]], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] });
    const run = async (src, sp) => {
      const sink = [], store = { settings: { apiKey: 'sk-ant-test', minConf: 60, totalsHigh: false, saver: false, learn: true, dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
      const X = load(['askClaude', 'brief', 'wrappedFetch', 'cur', 'readingSteps'], store, src, { claude: b => { sink.push(JSON.stringify(b)); return sink[sink.length - 1].includes('# THE READING (fixed)') ? pks(sp) : read(sp); }, fetch: async () => ({ status: 200, ok: true, headers: { get: () => null }, json: async () => ({}) }), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))) });
      await X.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      const d0 = mkD(sp, false), res = await X.askClaude(X.brief(d0), 'LINES', 'LOGS', false, sp, () => {}, [], null, [], null, { where: () => null, game: d0.game, names: { a: ['AWY'], h: ['HOM'] } });
      const pre = { at: T0 - 6 * 3600e3, ver: 'x', start: d0.game.dateTime, kind: 'pre', sport: sp, label: 'AWY @ HOM', names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, frac: 1, fracRaw: 1, bar: 60, tb: 60, pred: res.pred }; store[`pred:${sp}:1`] = pre;
      const d = mkD(sp, true); sink.length = 0;
      await X.readingSteps({ target: { id: 1, sport: sp }, kind: 'live', game: d.game, data: d, predsThen: { pre }, opts: {}, signal: new AbortController().signal, onStep: () => {}, myKey: `${sp}:1`, readAt: T0, atHalf: false, bg: true, label: 'AWY @ HOM' });
      return sink;
    };
    for (const sp of ['nba', 'nhl']) {
      let a = [], b = [], c = null, err = ''; global.Date = SD;
      try { a = await run(SRC, sp); b = await run(cut, sp); if (BASE) c = await run(BASE, sp); } catch (e) { err = String(e && e.message).slice(0, 200); } finally { global.Date = RD; }
      const lines = a.join('\n').match(/~\d+% now[^"]{0,120}/g) || [];
      T(`12b. ${sp}, an in-game update: its ${a.length} requests carry the earlier picks' live lines ("~N% now …") and not one word of the readout — byte for byte what they are with nvOf cut out of the script`, () => [!err && isCut && a.length >= 2 && lines.length > 0 && a.join('\u0000') === b.join('\u0000') && !/× normal|Room for \d+ in|Needs \d+ in/.test(a.join('')), err || [a.length, b.length, lines.slice(0, 2)]]);
      if (c) console.log(`  (${sp}: the ${a.length} in-game requests ${a.join('\u0000') === c.join('\u0000') ? 'are' : 'are not'} 1.70.12's byte for byte — a report, not a check: other parts of 1.70.13 move numbers in them)`);
    }
  }
  // the ★ rows and the watch log
  {
    const t = TP('Total', 'Under 240.5', 228), r = recOf('nba', { projected_points: { away: 112, home: 116 }, team_picks: [t] }), X = load(NAMES); onScreen(X, r, Q(3, 5, 10, 81, 77), {});
    try { X.mbToggle(r.at, 'T1'); } catch { /* none */ }
    T('12c. the ★ rows (.nolog) keep their own words and hold no readout: "can allow 82 more in 17:10 — 4.8 a minute or less"', () => { const h = X.ladTot(r).html, m = (/<div class="lmine nolog">[^]*?<\/div><\/div>|<div class="lmine nolog">[^]*$/.exec(h) || [''])[0]; return [/★ you took Under 240\.5/.test(flat(m)) && /can allow 82 more in 17:10 — 4\.8 a minute or less/.test(flat(m)) && !/class="nv|normal/.test(m) && /class="nv/.test(h), flat(m).slice(0, 200)]; });
    // a tiny element tree: enough for wlBodyTxt's cloneNode / querySelectorAll / remove / textContent
    const E = (cls, ...kids) => { const e = { cls: cls ? cls.split(' ') : [], kids: kids.map(k => (typeof k === 'string' ? { txt: k, cls: [], kids: [] } : k)) }; for (const k of e.kids) k.up = e; e.cloneNode = () => E(cls, ...e.kids.map(k => (k.txt != null ? k.txt : k.cloneNode()))); Object.defineProperty(e, 'textContent', { get: () => e.kids.map(k => (k.txt != null ? k.txt : k.textContent)).join('') }); e.remove = () => { if (e.up) e.up.kids = e.up.kids.filter(k => k !== e); }; e.querySelectorAll = sel => { const want = sel.split(',').map(x => x.trim().replace(/^\./, '')), out = []; const w = n => { for (const k of n.kids) { if (k.cls.some(c => want.includes(c))) out.push(k); w(k); } }; w(e); return out; }; return e; };
    const Y = load(['wlBodyTxt', 'setUi', 'settings'], { settings: { watchLog: true } }, SRC.replace('  function wlBodyTxt() {', '  function setUi(x) { ui = x; }\n  function wlBodyTxt() {'));
    T('12d. the watch log keeps the readout as you saw it (it is outside .nolog); the ★ row beside it left out', () => { onScreen(S, r, Q(3, 5, 10, 81, 77), {}); const c = card(S, t, false, r); const cls = (/<span class="(nv)" /.exec(c.h) || [])[1]; Y.setUi({ body: E('', E('trk', 'Live: 158 so far · ', E(cls || 'none', flat((/<span class="nv"[^]*?<\/b> normal<\/span><\/span>/.exec(c.h) || [''])[0])), ' · on track for 239.5'), E('lmine nolog', '★ you took Under 240.5')) }); const x = Y.wlBodyTxt(); return [cls === 'nv' && x === 'Live: 158 so far · Room for 82 in 17m · 1.01× normal · on track for 239.5', x]; });
  }
  T('(the stylesheet) the readout and the tag: four short rules, a stopped clock in it at full contrast on the amber box, the tag amber on a tile too', () => [/\.ldr \.lr>\.nv\{margin-left:6px;color:var\(--dim\)\}\.nvx\{color:var\(--txt\)\}\.nv \.lc\.stp\{color:var\(--dim\)\}\.ldr b\.t-mid\{color:var\(--mid\)\}/.test(S.CSS), S.CSS.length]);
  done();
})();
