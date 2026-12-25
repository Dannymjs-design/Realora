// 1.58.3 — a total switches to its safer line again, its line clears its likely range, "Wait for the drop" names the next goal, and the
//   reading sees today's scoring in the competition. The user, on 1.58.1's hold of a total under 85%: "back to switching to the safer line
//   but i think it was a misunderstanding for you, it did the switching part right i just thought it should've did a higher under line
//   since its range was like that, also previous games for today was all scoring games in the 4-6 goals, or it could've used the scalping
//   feature we added to have me wait for a projected goal in the first to take a high line under which i think we should improve on that now."
//   His game: an Under 3.5 at 88% beside a likely range of 0–4; a goal at 14'; the game ended with 4 goals (Under 3.5 lost, Under 5.5 won).
// 1.84.16: the owner took the range out of the gate (Dec 25 2026, "Yes to all eight", the first: "Drop 'past its likely range', keep 85 %"):
//   a total is a pick at 85% inside its likely range or not, the range is words. The checks of the old gate below say the new rule, and
//   what a reading made before 1.84.16 showed is still counted with the gate it was shown under (asShown — no `nr` on it).
// Run: node tests/v1583_unit.js   (V1583_FILE=<an older copy of the script> runs it on one)
'use strict';
const { load: load0 } = require('./_script');
const path = require('path'), fs = require('fs');
const FILE = process.env.V1583_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const part = (what, fn) => { try { fn(); } catch (e) { check(`${what} (this part could not run)`, false, String((e && e.stack) || e).slice(0, 300)); } };
const NAMES = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'supportOf', 'needsGoal', 'lbBuild', 'liveOf', 'isLive', 'totBar', 'sorted', 'calmOf', 'bandTxt', 'bandOf',
  'scalpOf', 'scalpHtml', 'carryEarlier', 'lineBar', 'genLines', 'genPred', 'sgpBuild', 'lbHtml', 'momentGame', 'rangeCheck', 'clearNow', 'totSide', 'numsBand', 'clearsBand', 'totRow', 'scalpPlan', 'planTxt', 'rangeRule', 'asShown',
  'todayLines', 'picksSys', 'PICKS_SYSTEM', 'READING_SYSTEM',
  'clearSeen: () => { lbSeen.clear(); lbLast.clear(); }', 'clearMemo: () => { lbMemo = null; }'];
const start = (T, settings = {}) => { const X = load0(NAMES, { settings: { minConf: T, learn: true, ...settings } }, { file: process.env.V1583_FILE || undefined }); X.F = require('./_sgp_fx')(X, T); X.T = T; return X; };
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

// ── the user's game ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('soccer: Under 3.5 at 88% beside a likely range of 0–4', () => {
  const X = start(60), tp = X.F.tp;
  const rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88), tp('Double Chance', 'FUL or Draw', 'FUL', 70)]), t = rec.pred.team_picks[0];
  const out = ranged(X, rec, soccerAt(0, 0, 0));
  check('the reading\'s Under 3.5 is marked inside its likely range (0–4)', Array.isArray(t.in_range) && t.in_range[0] === 0 && t.in_range[1] === 4 && out.inside === 1, t.in_range);
  check('…and gets no other line: at 88% it is the pick (1.84.24, the owner, Dec 25 2026, "Yes to all eight": "Drop \'past its likely range\', keep 85 %"; it got Under 4.5, the first past the range)', !t.alt_pick && out.made === 0, { alt: t.alt_pick, c: t.alt_confidence });
  check('the reading shows the Under 3.5', shownTxt(X.sorted(rec.pred.team_picks, 60)).some(s => /^Under 3\.5/.test(s)), shownTxt(X.sorted(rec.pred.team_picks, 60)));
  check('the line\'s bar is the totals bar, inside its range or not (lineBar); a reading made before 1.84.16 recounted: never reached', X.lineBar(t, false, 60) === 85 && X.asShown(rec, () => X.lineBar(t, false, 60)) === Infinity && X.asShown({ ...rec, nr: 1 }, () => X.lineBar(t, false, 60)) === 85);
  const B0 = drawn(X, look(X, 'soccer', soccerAt(5, 0, 0), { pre: rec }));
  check('the Live list at 5\': the Under 3.5 is the card, and nothing waits beside it', cards(B0).some(s => /Under 3\.5/.test(s)) && !waits(B0).some(s => /Under 3\.5/.test(s)), { cards: cards(B0), waits: waits(B0) });
  const B1 = look(X, 'soccer', soccerAt(14, 1, 0), { pre: rec });
  // (1.84.24, the owner, Dec 25 2026, "Yes to all eight": "A named line stays until it breaks" — under an even chance —; the switch to the safer
  //  line he asked back in 1.58.3 comes with the reading made after the goal, below, and the card then says which line it was)
  check('a goal at 14\': the Under 3.5 (in the 70s now) is still the card', cards(B1).some(s => /Under 3\.5 7\d%/.test(s)) && !waits(B1).length, { cards: cards(B1), waits: waits(B1) });
  const B2 = look(X, 'soccer', soccerAt(30, 2, 0), { pre: rec }), S2 = plain(X.scalpHtml(rec, B2)); // (the list as drawn at that moment)
  check('two goals by 30\': still the card, near 60%; a third by 40\' breaks it: no card, and why is said', cards(B2).some(s => /Under 3\.5 (?:5[5-9]|6\d)%/.test(s)) /* (59% since 1.84.19's soccer clock) */ && (B => !cards(B).some(s => /Under 3\.5/.test(s)) && B.shut.length === 1 && B.shut[0].C.k === 3.5)(look(X, 'soccer', soccerAt(40, 3, 0), { pre: rec })), { cards: cards(B2) });
  check('…and the wait is that very line, one thought with its card (1.84.27): "If there is no goal by N\' (about N in 10), Under 3.5 is about 85% again."', /If there is no goal by \d+' \((about \d|more than 9) in 10\), Under 3\.5 is about 85% again\./.test(S2), S2.slice(0, 700));
});

part('the in-game reading after the goal: the switch to the safer line', () => {
  const X = start(60), tp = X.F.tp;
  const rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88)]);
  ranged(X, rec, soccerAt(0, 0, 0));
  const g15 = soccerAt(15, 1, 0), fr = X.fracLeftRaw(g15, 'soccer');
  const pred2 = { projected_points: { away: 1.95, home: 0.85 }, period_points: [], team_stats: [], winner: { team: 'FUL', win_probability: 62 }, summary: 's', player_props: [], team_picks: [{ market: 'Total Goals', pick: 'Under 3.5', team: 'game', counts: 'score', confidence: 76, alt_pick: 'Under 5.5', alt_confidence: 91, rechecked: true, reason: 'r', against: 'a' }] };
  const rec2 = { ...rec, at: Date.now() - 60e3, kind: 'live', frac: fr, fracRaw: fr, live: { away: 1, home: 0, period: '1st Half', pnum: 1, clock: '15:00' }, pred: pred2 };
  Object.assign(X.cur, { data: rec2, preds: { pre: rec, live: rec2 }, game: g15, sport: 'soccer', key: 'soccer:7' });
  const earlier = X.sorted(rec.pred.team_picks, 60).show.map(t => ({ t, isProp: false, r: rec, done: null }));
  X.carryEarlier(pred2, earlier, { T: 60, sport: 'soccer', names: rec.names, cap: 95, price: () => 76, state: () => null, proj: () => ({}), at0: () => null, anchored: () => null });
  X.tagBets(pred2, rec.names, 'soccer');
  check('carryEarlier stamps no kb any more — a kept total is held to the totals bar', !pred2.team_picks.some(t => (t.carry && t.carry.kb) || (t.alt_carry && t.alt_carry.kb)), pred2.team_picks.map(t => [t.pick, t.carry, t.alt_carry]));
  const S = X.sorted(pred2.team_picks, 60), row = S.show.find(t => /Total Goals/.test(t.market));
  check('Claude\'s Under 3.5 at 76% shows as its safer Under 5.5 (91%)', !!row && row.promoted && row.alt_pick === 'Under 5.5', row && (row.promoted ? row.alt_pick : row.pick));
  check('the picks step is told so: an earlier total is held to the same 85% — no exception for it', /An earlier total \(# KEEP THE EARLIER LINES\) is held to the same 85%/.test(X.PICKS_SYSTEM) && !/is the exception: still at the user's bar on ITS OWN line/.test(X.PICKS_SYSTEM));
  check('…and no longer that a total\'s line clears its likely range (the owner, Dec 25 2026, dropped that rule — "Yes to all eight", the first "Drop \'past its likely range\', keep 85 %" — and had it taken out of what Claude is told: "Fix them", 1.84.39)', !/range you expect|9 games in 10|likely range/.test(X.PICKS_SYSTEM) && /is shown only at 85% or more/.test(X.PICKS_SYSTEM));
});

// ── other sports, the other side, the switch ──────────────────────────────────────────────────────────────────────────────────────────────
part('other sports and the over side', () => {
  { const X = start(60), tp = X.F.tp, rec = preOf(X, 'nhl', { away: 2.4, home: 2.5 }, [tp('Total Goals', 'Under 6.5', 'game', 80)]), t = rec.pred.team_picks[0]; // (80: under the totals bar — at 88 it is the pick now, 1.84.16)
    ranged(X, rec, { id: 7, sport: 'nhl', status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeamScore: 0, homeTeamScore: 0 });
    const b = t.in_range, alt = X.totSide(t, true);
    check('hockey: an Under 6.5 under 85% gets a line at 85%+ past the range as its safer line', Array.isArray(b) && !!alt && !alt.over && alt.L > 6.5 && t.alt_confidence >= 85 && !t.alt_in_range && X.lineBar(t, true, 60) === 85, { b, alt: t.alt_pick, c: t.alt_confidence, m: t.alt_in_range }); }
  { const X = start(60), tp = X.F.tp, rec = preOf(X, 'soccer', { away: 1.9, home: 1.6 }, [tp('Total Goals', 'Over 2.5', 'game', 86)]), t = rec.pred.team_picks[0];
    ranged(X, rec, soccerAt(0, 0, 0));
    const b = t.in_range, alt = t.alt_pick ? X.totSide(t, true) : null;
    check('an Over above the bottom of its range is inside it: marked, and the pick at 86% all the same (1.84.16)', Array.isArray(b) && 2.5 >= b[0] && (!alt || alt.over && alt.L < b[0]) && X.lineBar(t, false, 60) === 85, { b, alt: t.alt_pick }); }
  { const X = start(60), tp = X.F.tp, rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 5.5', 'game', 93)]), t = rec.pred.team_picks[0];
    ranged(X, rec, soccerAt(0, 0, 0));
    check('a line already past its range is left alone (no mark, no new line)', !t.in_range && !t.alt_pick && X.sorted(rec.pred.team_picks, 60).show.length === 1, { r: t.in_range, alt: t.alt_pick }); }
  { const X = start(60), tp = X.F.tp, rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Double Chance', 'FUL or Draw', 'FUL', 70), tp('Will there be over 3.5 goals?', 'No', 'game', 88)]);
    const out = ranged(X, rec, soccerAt(0, 0, 0));
    // (1.63.5, Leeds v Liverpool watched: a yes / no total escaped the range rule — "Over 2.5 Total Goals · No" a pick inside its range) it is
    //  marked like the over / under it is, and given no line of its own (its question has none); a who-wins line never
    const [dc, yn] = rec.pred.team_picks;
    check('a yes / no total inside its range is marked (1.63.5) but never given a line; a who-wins line is never marked or given one', out.inside === 1 && out.made === 0 && !dc.in_range && !dc.alt_range && Array.isArray(yn.in_range) && !yn.alt_pick && !yn.alt_range, { out, yn: [yn.in_range, yn.alt_pick] }); }
  { const X = start(60), tp = X.F.tp, rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88)]);
    const B0 = look(X, 'soccer', soccerAt(5, 0, 0), { pre: rec }), cn = B0.wait.find(x => /Under 3\.5/.test(txt(x)));
    check('a line inside the range drawn now is the card on the Live list (clearNow: no gate since 1.84.16)', cards(B0).some(s => /Under 3\.5/.test(s)) && !cn, cards(B0)); }
});

part('⚙ "Totals need 85%" off, and a reading as it was shown', () => {
  { const X = start(60, { totalsHigh: false }), tp = X.F.tp, rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88)]), t = rec.pred.team_picks[0];
    const out = ranged(X, rec, soccerAt(0, 0, 0));
    check('switch off: no range rule — nothing marked, nothing made, Under 3.5 is the pick at your bar', !X.rangeRule() && out.inside === 0 && !t.in_range && !t.alt_pick && shownTxt(X.sorted(rec.pred.team_picks, 60)).some(s => /^Under 3\.5/.test(s)));
    const B0 = look(X, 'soccer', soccerAt(5, 0, 0), { pre: rec });
    check('…and on the Live list it is a card', cards(B0).some(s => /Under 3\.5/.test(s)), cards(B0)); }
  { const X = start(60), tp = X.F.tp, rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88)]), t = rec.pred.team_picks[0];
    ranged(X, rec, soccerAt(0, 0, 0));
    const old = { ...rec, ver: '1.56.0', tb: undefined };
    check('a reading from before 1.57 is recounted with no totals bar and no range rule (asShown)', X.asShown(old, () => !X.rangeRule() && X.lineBar(t, false, 60) === 60) && !X.rangeRule());
    check('one made with the totals bar, before 1.84.16, is recounted with the range rule too', X.asShown(rec, () => X.rangeRule() && X.lineBar(t, false, 60) === Infinity)); }
});

// ── "Wait for the drop": the next goal ────────────────────────────────────────────────────────────────────────────────────────────────────
part('the scalp plan', () => {
  const X = start(60), tp = X.F.tp;
  const rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88), tp('FUL Total Goals', 'Under 1.5', 'FUL', 80), tp('1st Half Total Goals', 'Under 1.5', 'game', 80), tp('Total Goals', 'Over 1.5', 'game', 75)]);
  Object.assign(X.cur, { data: rec, preds: { pre: rec }, game: null, sport: 'soccer', key: 'soccer:7' });
  const [u, side, half, ov] = rec.pred.team_picks, p0 = X.scalpPlan(u, rec, false);
  check('before kick-off: the next goal is due within the match, and right after it an under at or past Under 3.5 is 85%+', !!p0 && !p0.none && p0.min > 1 && p0.min < 90 && p0.L >= 3.5 && p0.c >= 85, p0);
  const g2 = preOf(X, 'soccer', { away: 1.6, home: 1.5 }, [tp('Total Goals', 'Under 3.5', 'game', 88)]), p2 = X.scalpPlan(g2.pred.team_picks[0], g2, false);
  check('a higher-scoring projection: the goal is due sooner', !!p2 && p2.min < p0.min, [p0 && p0.min, p2 && p2.min]);
  check('only a whole-game total under: none for a side\'s total, a half\'s, an over', X.scalpPlan(side, rec, false) === null && X.scalpPlan(half, rec, false) === null && X.scalpPlan(ov, rec, false) === null);
  Object.assign(X.cur, { game: soccerAt(14, 1, 0), liveBox: null });
  const p1 = X.scalpPlan(u, rec, true);
  check('in play at 1-0 (14\'): the next goal is due after now', !!p1 && !p1.none && p1.min > 14 && p1.min <= 90, p1);
  Object.assign(X.cur, { game: soccerAt(89, 0, 0) });
  const pz = X.scalpPlan(u, rec, true);
  check('at 89\' with little left to come: no goal expected — nothing is said (1.63.12, the user: "if it does expect that then it doesnt say anything")', !!pz && pz.none && X.planTxt(pz, 'soccer', true) === '', pz);
  const hk = X.planTxt({ min: 24, P: 2, L: 7.5, c: 88, pk: 'Under 7.5' }, 'nhl', true);
  check('hockey says it on Real\'s own clock, with its chance (1.84.27: "about 24 minutes in (the 2nd period)" before; nothing before the start)', /The next goal is 1 in 2 by 16:00 left in the 2nd/.test(hk) && X.planTxt({ min: 24, P: 2, L: 7.5, c: 88, pk: 'Under 7.5' }, 'nhl', false) === '', hk);
  check('no price, no odds in the plan', !/odds|price|\$|value/i.test(plain(X.planTxt(p0, 'soccer', false)).replace(/no price, no odds/i, '')), X.planTxt(p0, 'soccer', false));
});

// ── the panel's own lines ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('the panel\'s own total lines stand at the totals bar', () => { // (1.84.16: they cleared their range too, 1.58.3)
  const X = start(60), tp = X.F.tp, f = X.F.FX.soccer(); f.ppts = { away: 1.05, home: 0.9 }; f.team_picks = [tp('Moneyline', f.A, f.A, 68)]; f.props = [];
  const m = X.F.moment(f, null), b = X.F.build(X, m, {});
  const g0 = m.game || X.momentGame(m.rec, soccerAt(0, 0, 0)), rows = (b.gen && b.gen.team || []).filter(t => /corners|shots|total/i.test(String(t.market)) && /^(over|under) /i.test(String(t.alt_pick || '')));
  const bad = rows.filter(t => !(+t.alt_confidence >= 85));
  check('every safer line of the panel\'s own totals (goals, corners, shots — a side\'s and both) is at 85%+', rows.length > 0 && bad.length === 0, { rows: rows.map(t => [t.alt_pick, t.alt_confidence]), bad: bad.map(t => t.alt_pick) });
});

// ── today in this competition ────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('TODAY IN THIS COMPETITION', () => {
  const X = start(60), at = h => new Date(Date.parse('2026-12-07T20:00:00Z') - h * 3600e3).toISOString();
  const game = { id: 9, dateTime: at(0), conference: 'Premier League' }, fin = (id, h, a, hs, conf = 'Premier League') => ({ id, dateTime: at(h), status: 'final', isClosed: true, conference: conf, awayTeamScore: a, homeTeamScore: hs, a: 'A' + id, h: 'H' + id });
  const today = [fin(1, 6, 2, 3), fin(2, 4, 4, 1), fin(3, 2.5, 3, 2), fin(4, 3, 1, 0, 'La Liga'), fin(5, 30, 5, 5), { ...fin(6, 1, 0, 0), status: 'inprogress', isClosed: false }, fin(9, 0, 9, 9), fin(7, -1, 3, 3)];
  const s = X.todayLines({ game, today }, 'soccer') || '';
  check('soccer: the same competition\'s games finished today before this one, with their totals and average', /# TODAY IN THIS COMPETITION \(Premier League/.test(s) && /3 finished: totals 5, 5, 5 · average 5\.0/.test(s) && /a small sample/.test(s), s);
  check('…never another competition, a game from yesterday, one still playing, this game or a later one', !/A4|A5|A6|A9|A7/.test(s), s);
  check('soccer without a competition name: no section', X.todayLines({ game: { ...game, conference: '' }, today }, 'soccer') === null);
  const nba = X.todayLines({ game: { id: 9, dateTime: at(0) }, today: [fin(1, 3, 110, 112, null), fin(2, 2, 120, 118, null)] }, 'nba') || '';
  check('other sports: the league\'s games of the day', /2 finished: totals 222, 238 · average 230\.0/.test(nba) && /too few to read anything into/.test(nba), nba);
  check('the reading is told what it is for: a light cross-check on the total', /TODAY IN THIS COMPETITION \(the games of the same competition already finished today and their totals\): a light cross-check on the total only/.test(X.READING_SYSTEM));
  const src = fs.readFileSync(FILE, 'utf8');
  check('one GET of the day list a reading (the endpoint the league pool reads), no odds field kept', /const j = await realGet\(`\/games\/\$\{sport\}\/day\/\$\{day\}`\)/.test(src) && !/today = [^\n]*(overUnder|pointSpread|moneyline)/i.test(src));
});

// ── the scorecard: one game is not 26 chances (the user's report: nfl "since 1.49 … 46% (26) against 77% (78)", the 26 one reading) ──
part('the scorecard counts games, not only picks', () => {
  const X = load0(['scWorse', 'scEmpty'], { settings: { minConf: 60 } }, { file: process.env.V1583_FILE || undefined });
  const b = (sw, sl, n) => ({ ...X.scEmpty(), sw, sl, n });
  check('his NFL case — 12-14 in ONE reading after 60-18 in five: no warning', X.scWorse(b(12, 14, 1), b(60, 18, 5)) === null, X.scWorse(b(12, 14, 1), b(60, 18, 5)));
  check('…the same record over five readings after eight: a warning, which names the readings', (x => !!x && x.r1 === 5 && x.r0 === 8)(X.scWorse(b(12, 14, 5), b(60, 18, 8))), X.scWorse(b(12, 14, 5), b(60, 18, 8)));
});

// ── the review of 1.58.3 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('the review of 1.58.3', () => {
  const X = start(60), tp = X.F.tp;
  const rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88)]);
  ranged(X, rec, soccerAt(0, 0, 0));
  drawn(X, look(X, 'soccer', soccerAt(5, 0, 0), { pre: rec }));
  const B1 = look(X, 'soccer', soccerAt(14, 1, 0), { pre: rec }), u = [...B1.show, ...B1.wait].find(x => /Under 3\.5/.test(txt(x))); // (1.84.16: the reading's own line — no safer one made past the range)
  check('[1] one range everywhere: the reading\'s check (numsBand) reads the range the card draws (held where it was shown — calmOf)', !!u && JSON.stringify(X.numsBand(u.st)) === JSON.stringify(X.calmOf(u.st.nums).b), u && { nums: X.numsBand(u.st), card: X.calmOf(u.st.nums).b });
  // [3] a line read inside its likely range was never shown: no hit, no loss, never the question's lead
  for (const [a, h, list] of [[2, 1, 'hit'], [3, 1, 'drop']]) {
    const Bf = X.asShown(rec, () => look(X, 'soccer', { ...soccerAt(90, a, h), status: 'final', isClosed: true }, { pre: rec })); // (as predHtml draws a finished reading; made before 1.84.16)
    check(`[3] the final at ${a}-${h}: the Under 3.5 of a reading made before 1.84.16 (inside its range, never shown) is in no ${list} list`, !Bf[list].some(x => /Under 3\.5/.test(txt(x))), Bf[list].map(txt));
  }
  // [4] after the final: a scalp beside a card is no total that waited, and the words say both reasons
  { const fin = { ...soccerAt(90, 3, 1), status: 'final', isClosed: true }, Bf = X.asShown(rec, () => look(X, 'soccer', fin, { pre: rec })), h = plain(X.asShown(rec, () => X.scalpHtml(rec, Bf)));
    check('[4] after the final the list never says only "under the 85%" — inside its likely range is the other reason', !h || (/under the 85% a total needs or inside its likely range/.test(h) && !/Scalp:/.test(h)), h.slice(0, 400)); }
  // [5] the plan naming the line itself
  { const Y = start(60), r5 = preOf(Y, 'soccer', { away: 1.05, home: 0.9 }, [Y.F.tp('Total Goals', 'Under 3.5', 'game', 88)]); Y.cur.watch = { sport: 'soccer', id: 99 }; // (1.84.24: priced as another game's — the game on screen has its call, and no total of it waits)
    const h = plain(Y.asShown(r5, () => { ranged(Y, r5, soccerAt(0, 0, 0)); return Y.scalpHtml(r5, look(Y, 'soccer', soccerAt(14, 0, 0), { pre: r5 })); })); // (under the range rule: a line at 85%+ waits only there)
    check('[5] at 14\' 0-0 the row names one plan, never two (1.84.27: the goal\'s minute with its chance; "right after it, this line itself …" gone)', /The next goal is 1 in 2 by \d+'/.test(h) && !/right after it|Scalp:/.test(h), h.slice(-300)); }
  // [2] the panel's own lines (1.84.16: at the totals bar; past the range of their own row before)
  { const f = X.F.FX.nhl(), m = X.F.moment(f, null), b = X.F.build(X, m, {}), team = (b.gen && b.gen.team) || [];
    const alts = team.filter(t => t.alt_pick && X.totRow(t, true));
    check('[2] nhl pre-game: every safer total line the panel makes is at 85%+', alts.length > 0 && alts.every(t => +t.alt_confidence >= 85), alts.map(t => [t.market, t.alt_pick, t.alt_confidence]));
    const tor = team.find(t => /TOR Shots On Goal/.test(t.market));
    check('[2] …and a total with a line at 85%+ gets it (TOR shots)', !!tor && !!tor.alt_pick && +tor.alt_confidence >= 85, tor && [tor.pick, tor.alt_pick, tor.alt_confidence]); }
});

console.log(`\n${n} checks, ${bad} wrong`);
process.exitCode = bad ? 1 : 0;
