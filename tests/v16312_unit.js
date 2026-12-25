// 1.63.12 — see below.
'use strict';
const { load: load0 } = require('./_script');
const path = require('path'), fs = require('fs');
const FILE = process.env.V16312_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const part = (what, fn) => { try { fn(); } catch (e) { check(`${what} (this part could not run)`, false, String((e && e.stack) || e).slice(0, 300)); } };
const NAMES = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'supportOf', 'needsGoal', 'lbBuild', 'liveOf', 'isLive', 'totBar', 'sorted', 'calmOf', 'bandTxt', 'bandOf',
  'scalpOf', 'scalpHtml', 'carryEarlier', 'lineBar', 'genLines', 'genPred', 'sgpBuild', 'lbHtml', 'momentGame', 'rangeCheck', 'clearNow', 'totSide', 'numsBand', 'clearsBand', 'totRow', 'scalpPlan', 'planTxt', 'rangeRule', 'asShown',
  'todayLines', 'planShort', 'planShares', 'ladTot', 'PLAN_SPORTS', 'scalpCallHtml',
  'clearSeen: () => { lbSeen.clear(); lbLast.clear(); }', 'clearMemo: () => { lbMemo = null; }'];
const start = (T, settings = {}) => { const X = load0(NAMES, { settings: { minConf: T, learn: true, ...settings } }, { file: process.env.V16312_FILE || undefined }); X.F = require('./_sgp_fx')(X, T); X.T = T; return X; };
const preOf = (X, sport, ppts, picks) => { const f = X.F.FX[sport](); if (ppts) f.ppts = ppts; f.team_picks = picks; f.props = []; const m = X.F.moment(f, null); X.tagBets(m.pred, m.rec.names, sport); return { ...m.rec, at: Date.now() - 2 * 3600e3, ver: '1.58.3', kind: 'pre', bar: X.T, tb: 85, pred: { ...m.pred, summary: 's' } }; };
/** What run() does after the picks step for a pre-game reading: rangeCheck at the kick-off moment, priced by the script. */
const ranged = (X, rec, kick) => { const g0 = X.momentGame(rec, kick); const band = (t, alt) => X.numsBand(X.trackPick({ ...t, promoted: !!alt }, false, rec, g0, null)); return X.rangeCheck(rec.pred, X.T, band, (t, ip, alt) => X.supportOf(t, ip, alt, rec, g0, null), (t, ip, alt) => X.needsGoal({ ...t, promoted: !!alt }, ip, rec, g0, null)); };
const look = (X, sport, game, preds, key = `${sport}:7`) => { Object.assign(X.cur, { data: preds.live || preds.pre, preds: { pre: null, live: null, half: null, live2: null, ...preds }, game, sport, phase: 'done', key, liveBox: null }); X.view.lmode = ''; X.clearMemo(); return X.lbBuild(false); };
/** What the panel's cards draw (their likely range — calmOf, which remembers it), as the Live list does after it is built. */
const drawn = (X, B) => { for (const x of [...B.show, ...B.wait]) if (x.st && x.st.nums) X.calmOf(x.st.nums); return B; };
const txt = x => `${x.t.market} ${x.t.promoted ? x.t.alt_pick : x.t.pick}`;
const cards = B => B.show.map(x => `${txt(x)} ${x.pct}%`), waits = B => B.wait.map(x => `${txt(x)} ${x.pct}%`);
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const soccerAt = (min, a, h) => ({ id: 7, sport: 'soccer', status: min ? 'inprogress' : 'scheduled', isClosed: false, period: min < 45 ? 1 : 2, periodName: min < 45 ? '1st Half' : '2nd Half', timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'FUL' }, homeTeam: { key: 'TOT' }, seasonType: 'regular', awayTeamScore: a, homeTeamScore: h });
const shownTxt = S => S.show.map(t => `${t.promoted ? t.alt_pick : t.pick} ${t.promoted ? t.alt_confidence : t.confidence}`);


// 1.63.12 — "Wait for the drop" made steadier and plainer (the user, Dec 13 2026: "for the wait for the drop for soccer … it says expected
// goal at this minute then keeps going up i want it to keep that minute and if still no goal then next estimate , it could be wrong and
// be a 0-0 game too which if it does expect that then it doesnt say anything . the expected minute goals are also using heavily calculated
// data and readings including avg goal minutes , relate this to other sports too . i think wait for drop should also be built in the tiles
// as well"). The games are made up. Run: node tests/v16312_unit.js (V16312_FILE=<an older copy> runs it on one).
const U = 'Under 4.5';
part('the minute holds until the game reaches it, then the next; a goal starts afresh', () => {
  const X = start(60), tp = X.F.tp, rec = preOf(X, 'soccer', { away: 1.3, home: 1.2 }, [tp('Total Goals', U, 'game', 70)]), u = rec.pred.team_picks[0];
  const at = (m, a, h) => { Object.assign(X.cur, { game: soccerAt(m, a, h), sport: 'soccer', key: 'soccer:7', data: rec, preds: { pre: rec }, liveBox: null }); return X.scalpPlan(u, rec, true); };
  const p20 = at(20, 0, 0), p25 = at(25, 0, 0), p30 = at(30, 0, 0);
  check('1a: at 20\', 25\' and 30\' with no goal the due minute stays the one first named (it used to move later every minute)', !!p20 && !!p20.txt && p25 && p30 && p25.txt === p20.txt && p30.txt === p20.txt, [p20, p25, p30].map(p => p && p.txt));
  const due = +((p20 && p20.min) || 0);
  const pPast = due ? at(Math.min(88, due + 1), 0, 0) : null;
  check('1b: once the game reaches it with no goal, the next is worked out from there and says the first passed', !!pPast && !!pPast.txt && pPast.txt !== p20.txt && pPast.was === p20.txt && new RegExp(`${p20.txt.replace(/[+']/g, m => `\\${m}`)} passed with no goal`).test(plain(X.planTxt(pPast, 'soccer', true))), [p20 && p20.txt, pPast]);
  const pGoal = at(Math.min(89, due + 2), 1, 0);
  check('1c: a goal starts afresh — no "passed" words', !!pGoal && (pGoal.none || (!!pGoal.txt && !pGoal.was)), pGoal);
});
part('the hold is kept across a reload of the page', () => {
  const store = { settings: { minConf: 60, learn: true } }, mk = () => { const X = load0(NAMES, store, { file: FILE }); X.F = require('./_sgp_fx')(X, 60); X.T = 60; return X; };
  const X = mk(), rec = preOf(X, 'soccer', { away: 1.3, home: 1.2 }, [X.F.tp('Total Goals', U, 'game', 70)]);
  Object.assign(X.cur, { game: soccerAt(20, 0, 0), sport: 'soccer', key: 'soccer:7', data: rec, preds: { pre: rec }, liveBox: null }); const a = X.scalpPlan(rec.pred.team_picks[0], rec, true);
  const Y = mk(); Object.assign(Y.cur, { game: soccerAt(27, 0, 0), sport: 'soccer', key: 'soccer:7', data: rec, preds: { pre: rec }, liveBox: null }); const b = Y.scalpPlan(rec.pred.team_picks[0], rec, true);
  check('2: after a reload at 27\' the minute first named still stands', !!a && !!b && a.txt === b.txt && !!store.planhold, [a && a.txt, b && b.txt]);
});
part('no goal expected: nothing is said', () => {
  const X = start(60), tp = X.F.tp, rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88)]);
  Object.assign(X.cur, { game: soccerAt(89, 0, 0), sport: 'soccer', key: 'soccer:7', data: rec, preds: { pre: rec }, liveBox: null });
  const p = X.scalpPlan(rec.pred.team_picks[0], rec, true);
  check('3: at 89\' 0-0 (a goalless game expected from here) the strip\'s words and the tile\'s are empty', !!p && p.none && X.planTxt(p, 'soccer', true) === '' && X.planShort(p) === '', p);
});
part('the due minute follows when these sides\' goals come', () => {
  const X = start(60), tp = X.F.tp;
  const late = { ...preOf(X, 'soccer', { away: 1.3, home: 1.2 }, [tp('Total Goals', U, 'game', 70)]), at: 5000, gt: { b: [2, 2, 3, 6, 10, 25], n: 24 } }; // (the same moment for both: review of 1.63.12 — a plan was kept by the reading's time alone)
  const early = { ...preOf(X, 'soccer', { away: 1.3, home: 1.2 }, [tp('Total Goals', U, 'game', 70)]), at: 5000, gt: { b: [14, 10, 8, 6, 5, 5], n: 24 } };
  const at = (rec, key) => { Object.assign(X.cur, { game: soccerAt(10, 0, 0), sport: 'soccer', key, data: rec, preds: { pre: rec }, liveBox: null }); return X.scalpPlan(rec.pred.team_picks[0], rec, true); };
  const pl = at(late, 'soccer:7'), pe = at(early, 'soccer:8');
  const sh = X.planShares({ gt: { b: [0, 0, 0, 0, 0, 2], n: 2 } }), sh0 = X.planShares({});
  check('4a: sides whose goals come late — the next goal is due later than for sides whose goals come early', !!pl && !!pe && +pl.min > +pe.min && pl.byMin && /these two sides' goals come at/.test(X.planTxt(pl, 'soccer', true)), [pl && pl.txt, pe && pe.txt]);
  check('4b: a few matches\' minutes move the timing only a little (shrunk to the league-wide curve)', Math.abs(sh.reduce((a, b) => a + b, 0) - 1) < 1e-9 && sh[5] > sh0[5] && sh[5] < 0.4 && sh[0] > 0.05, { sh, sh0 });
  const src = fs.readFileSync(FILE, 'utf8');
  check('4c: a soccer reading keeps both sides\' goal minutes by quarter-hour from GOALS: WHEN THEY COME (gt)', /if \(GTn\) d\.gt = \{ b: GT, n: GTn \};/.test(src) && /data\.gt && Array\.isArray\(data\.gt\.b\) \? \{ gt: \{ b: data\.gt\.b\.slice\(0, 6\)/.test(src));
});
part('baseball: the next run, by innings', () => {
  const X = start(60), tp = X.F.tp, rec = preOf(X, 'mlb', { away: 4.2, home: 4.4 }, [tp('Total Runs', 'Under 10.5', 'game', 70)]);
  Object.assign(X.cur, { game: { id: 9, sport: 'mlb', status: 'inprogress', isClosed: false, period: 2, periodName: 'Top 2nd', awayTeamScore: 1, homeTeamScore: 0, awayTeamId: 1, homeTeamId: 2, seasonType: 'regular' }, sport: 'mlb', key: 'mlb:9', data: rec, preds: { pre: rec }, liveBox: null });
  const p = X.scalpPlan(rec.pred.team_picks[0], rec, true), t = plain(X.planTxt(p, 'mlb', true));
  check('5: an MLB total under says when the next run is due, by inning', !!p && !p.none && /The next run is 1 in 2 by the \d+(st|nd|rd|th) inning/.test(t) /* (1.84.27's words) */, [p, t]);
});
part('the Total tile carries it', () => {
  const X = start(60), tp = X.F.tp, rec = preOf(X, 'soccer', { away: 1.3, home: 1.2 }, [tp('Total Goals', U, 'game', 70)]);
  Object.assign(X.cur, { game: soccerAt(20, 0, 0), sport: 'soccer', key: 'soccer:7', data: rec, preds: { pre: rec }, liveBox: null });
  const L = X.ladTot(rec), h = L ? plain(L.html) : '';
  check('6a: in play the Total tile says Wait for the drop (1.84.27: the condition and its chance)', /(?:Wait for the drop|Or wait) · Under \d\.5 is about 8\d% if no goal by \d+' \((about \d|more than 9) in 10\)/.test(h), h);
  const Y = start(60), r2 = preOf(Y, 'nba', null, [Y.F.tp('Total Points', 'Under 230.5', 'game', 70)]);
  Object.assign(Y.cur, { game: { id: 3, sport: 'nba', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 48, awayTeamId: 1, homeTeamId: 2, seasonType: 'regular' }, sport: 'nba', key: 'nba:3', data: r2, preds: { pre: r2 }, liveBox: null });
  const L2 = Y.ladTot(r2);
  check('6b: basketball (points all the time) has no next score to wait for', !L2 || !/Wait for the drop/.test(plain(L2.html)), L2 && plain(L2.html));
});

// The review of 1.63.12 — each finding with a check that fails on the build before its fix.
const mlbAt = (p, half, a, h) => ({ id: 9, sport: 'mlb', status: 'inprogress', isClosed: false, period: p, periodName: `${half} ${p}${p === 1 ? 'st' : p === 2 ? 'nd' : p === 3 ? 'rd' : 'th'}`, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, seasonType: 'regular' });
part('review: before kick-off the line after the goal is priced at the due minute, not at kick-off', () => {
  const X = start(60), rec = preOf(X, 'soccer', { away: 1.3, home: 1.2 }, [X.F.tp('Total Goals', 'Under 3.5', 'game', 70)]);
  const sched = { ...soccerAt(0, 0, 0), status: 'scheduled', period: 0, periodName: '', timeRemainingMinutes: null, timeRemainingSeconds: null };
  Object.assign(X.cur, { game: sched, sport: 'soccer', key: 'soccer:7', data: rec, preds: { pre: rec }, liveBox: null });
  const p = X.scalpPlan(rec.pred.team_picks[0], rec, false);
  Object.assign(X.cur, { game: null }); X.cur.key = 'soccer:7x';
  const q = X.scalpPlan(rec.pred.team_picks[0], rec, false);
  check('7a: before kick-off (the game known) the under to take after the goal is the one the game\'s clock prices — Under 4.5 (1.84.16: the first at 85%, inside its likely range or not — Under 5.5 before), not a line a goal at kick-off would need', !!p && p.pk === 'Under 4.5' && (!q || !q.pk || q.pk === p.pk), [p && p.pk, q && q.pk]);
});
part('review: baseball — an inning is passed only once the next starts', () => {
  const X = start(60), rec = preOf(X, 'mlb', { away: 4.2, home: 4.4 }, [X.F.tp('Total Runs', 'Under 10.5', 'game', 70)]), bad = [];
  for (const [p, half] of [[1, 'Top'], [1, 'Bot'], [2, 'Top'], [3, 'Top'], [4, 'Top'], [5, 'Top'], [6, 'Top'], [7, 'Top'], [8, 'Top']]) {
    Object.assign(X.cur, { game: mlbAt(p, half, 1, 0), sport: 'mlb', key: 'mlb:9', data: rec, preds: { pre: rec }, liveBox: null });
    const pl = X.scalpPlan(rec.pred.team_picks[0], rec, true), n = pl && pl.was && /in the (\d+)/.exec(pl.was);
    if (n && +n[1] >= p) bad.push(`${half} ${p}: ${pl.was} passed`);
  }
  check('7b: no inning is called passed while it is being played (it used to be at the start of each)', !bad.length, bad);
});
part('review: overtime, extra innings and extra time name nothing', () => {
  const X = start(60), F = X.F.tp;
  const r1 = preOf(X, 'mlb', { away: 4.2, home: 4.4 }, [F('Total Runs', 'Under 10.5', 'game', 70)]);
  Object.assign(X.cur, { game: mlbAt(10, 'Top', 3, 3), sport: 'mlb', key: 'mlb:10', data: r1, preds: { pre: r1 }, liveBox: null });
  const a = X.scalpPlan(r1.pred.team_picks[0], r1, true);
  const r2 = preOf(X, 'soccer', { away: 1.3, home: 1.2 }, [F('Total Goals', 'Under 4.5', 'game', 70)]);
  Object.assign(X.cur, { game: { ...soccerAt(80, 1, 1), period: 3, periodName: '1st Extra', timeRemainingMinutes: 100, timeRemainingSeconds: 0 }, sport: 'soccer', key: 'soccer:11', data: r2, preds: { pre: r2 }, liveBox: null });
  const b = X.scalpPlan(r2.pred.team_picks[0], r2, true);
  check('7c: the 10th inning and soccer\'s extra time — no due point inside regulation is named', !(a && a.txt) && !(b && b.txt), [a, b]);
});
part('review: soccer — a 1st half\'s added minute is passed at the break', () => {
  const X = start(60), F = X.F.tp; let seen = 0; const bad = [];
  for (const pp of [0.9, 1, 1.1, 1.2, 1.3, 1.4]) for (const m0 of [38, 40, 42, 43, 44]) {
    const rec = { ...preOf(X, 'soccer', { away: pp, home: pp }, [F('Total Goals', 'Under 7.5', 'game', 70)]), at: 31000 + pp * 100 + m0, gt: { b: [0, 0, 60, 0, 0, 0], n: 30 } }, k = `soccer:h${pp}_${m0}`;
    const run = g => { Object.assign(X.cur, { game: g, sport: 'soccer', key: k, data: rec, preds: { pre: rec }, liveBox: null }); return X.scalpPlan(rec.pred.team_picks[0], rec, true); };
    const a = run(soccerAt(m0, 0, 0)); if (!(a && a.txt && /^45'\+/.test(a.txt))) continue; seen++;
    const b = run({ ...soccerAt(44, 0, 0), periodName: 'Halftime', timeRemainingMinutes: 45, timeRemainingSeconds: 0 });
    if (b && b.txt === a.txt) bad.push(`${pp}/${m0}: ${a.txt} still named at the break`);
  }
  check('7d: at half-time a minute of the 1st half\'s added time is passed, never still due', seen > 0 && !bad.length, { seen, bad });
});
part('review: the strip says "next run" for baseball', () => {
  const X = start(60), rec = preOf(X, 'mlb', { away: 4.2, home: 4.4 }, [X.F.tp('Total Runs', 'Under 8.5', 'game', 70)]); // (1.84.16: a total at 75–84% waits for nothing — Under 10.5 is there in the 3rd —, so one under 75%)
  Object.assign(X.cur, { game: mlbAt(3, 'Top', 1, 0), sport: 'mlb', key: 'mlb:12', data: rec, preds: { pre: rec }, liveBox: null, phase: 'done' });
  X.scalpHtml(rec); const h = plain(X.scalpCallHtml());
  check('7e: Team picks\' strip names a run for baseball, never a goal', /next run 1 in 2 by the \d+(st|nd|rd|th) inning/.test(h) && !/next goal/.test(h), h);
});
part('review: one tab\'s minute never wipes another\'s', () => {
  const store = { settings: { minConf: 60, learn: true } }, mk = () => { const X = load0(NAMES, store, { file: FILE }); X.F = require('./_sgp_fx')(X, 60); X.T = 60; return X; };
  const X = mk(), Y = mk(), recX = preOf(X, 'soccer', { away: 1.3, home: 1.2 }, [X.F.tp('Total Goals', U, 'game', 70)]), recY = { ...recX, at: recX.at + 1 };
  const go = (Z, rec, key) => { Object.assign(Z.cur, { game: { ...soccerAt(20, 0, 0), id: +key.split(':')[1] }, sport: 'soccer', key, data: rec, preds: { pre: rec }, liveBox: null }); return Z.scalpPlan(rec.pred.team_picks[0], rec, true); };
  go(X, recX, 'soccer:21'); go(Y, recY, 'soccer:22'); go(X, { ...recX, at: recX.at + 2 }, 'soccer:23');
  const H = store.planhold || {};
  check('7f: two tabs hold their own games\' minutes side by side (a tab\'s stale copy used to write over the other\'s)', !!H['soccer:21'] && !!H['soccer:22'] && !!H['soccer:23'], Object.keys(H));
});
part('review: a baseball due point is priced by its share left, not the half-inning on screen', () => {
  const src = fs.readFileSync(FILE, 'utf8');
  check('7g: the made-up game at the due point carries no half-inning name', /\/\^\(mlb\|ncaabb\)\$\/\.test\(sp\) \? \{ periodName: '' \} : \{\}/.test(src));
});

console.log(`\n${n} checks, ${bad} wrong`);
process.exitCode = bad ? 1 : 0;
