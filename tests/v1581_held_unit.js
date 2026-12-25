// 1.58.1 — a total you hold stays, and its likely range only shrinks (the user, a soccer game on 1.58.0: "it give me a under 3.5 total for
//   88% then they scored a goal 14' in and removed it and a new reading came in for under 5.5 with the likely range hiring … its supposed to
//   only reduce never increase. I'm sure there is more of this kind of issues in other sports").
//   1.57's totals bar (85%) was the bar a total needed wherever it was looked at — so it was also the bar a pick you already held needed to
//   STAY: one early goal took an 88% Under 3.5 to the 70s and off the Live list, and the next reading — told to keep an earlier pick on
//   its own line at YOUR bar — had that line hidden and its safer line two goals away shown in its place. And the memory of a likely
//   range's width was one reading's one line's: a newer reading, or another line of the same total, started a wider one.
//   Now: the totals bar is for a NEW line only (keptLine / lineBar, lbBuild's rdBar / nowOk); a range's memory is the number's (bandWide);
//   and what is counted one at a time holds its ends (bandHold): the top stays while it still holds the 85th of the final number.
// Run: node tests/v1581_held_unit.js   (V1581_FILE=<an older copy of the script> runs it on one)
'use strict';
const { load: load0 } = require('./_script');
const path = require('path');
const FILE = process.env.V1581_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const part = (what, fn) => { try { fn(); } catch (e) { check(`${what} (this part could not run)`, false, String((e && e.stack) || e).slice(0, 300)); } };
const NAMES = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'supportOf', 'lbBuild', 'liveOf', 'isLive', 'totBar', 'sorted', 'calmOf', 'bandTxt', 'bandOf', 'scalpOf', 'scalpHtml', 'carryEarlier', 'lineBar', 'gaugeHtml', 'tickCalm', 'bandHtml', 'genLines', 'genPred', 'sgpBuild', 'lbHtml', 'btRow',
  'clearSeen: () => { lbSeen.clear(); lbLast.clear(); }',
  'clearMemo: () => { lbMemo = null; }', 'bandHoldT: (bk, n, b, mean, left, keep, r, ek) => bandHold(bk, n, b, mean, left, keep, r, ek)', 'bandForget: () => { bandMem.clear(); }'];
const start = (T, settings = {}) => { const X = load0(NAMES, { settings: { minConf: T, learn: true, ...settings } }, { file: process.env.V1581_FILE || undefined }); X.F = require('./_sgp_fx')(X, T); X.T = T; return X; };
const KEY = { soccer: 'soccer:7', nhl: 'nhl:7', nba: 'nba:7', mlb: 'mlb:7', nfl: 'nfl:7' };
/** A pre-game reading of a fixture with its own picks. */
const preOf = (X, sport, ppts, picks) => { const f = X.F.FX[sport](); if (ppts) f.ppts = ppts; f.team_picks = picks; f.props = []; const m = X.F.moment(f, null); X.tagBets(m.pred, m.rec.names, sport); return { ...m.rec, at: Date.now() - 2 * 3600e3, ver: '1.58.1', kind: 'pre', bar: X.T, pred: { ...m.pred, summary: 's' } }; };
const look = (X, sport, game, preds, key = KEY[sport]) => { Object.assign(X.cur, { data: preds.live || preds.pre, preds: { pre: null, live: null, half: null, live2: null, ...preds }, game, sport, phase: 'done', key, liveBox: null }); X.view.lmode = ''; X.clearMemo(); return X.lbBuild(false); };
const txt = x => `${x.t.market} ${x.t.promoted ? x.t.alt_pick : x.t.pick}`;
const cards = B => B.show.map(x => `${txt(x)} ${x.pct}%`), waits = B => B.wait.map(x => `${txt(x)} ${x.pct}%`);
const soccerAt = (min, a, h) => ({ id: 7, sport: 'soccer', status: 'inprogress', isClosed: false, period: min < 45 ? 1 : 2, periodName: min < 45 ? '1st Half' : '2nd Half', timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'FUL' }, homeTeam: { key: 'TOT' }, seasonType: 'regular', awayTeamScore: a, homeTeamScore: h });
const rangeOf = (X, t, rec) => { const st = X.liveOf(t, false, rec), m = st && st.nums ? X.calmOf(st.nums) : null; return m ? { txt: X.bandTxt(m.n, m.b), lo: m.b[0], hi: m.b[1], w: m.b[1] - m.b[0], have: +m.n.have, proj: +m.n.have + (+m.n.more || 0) } : null; };

// ── the user's game ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('soccer: Under 3.5 at 88%, a goal at 14\'', () => {
  const X = start(60), tp = X.F.tp;
  const rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88), tp('Double Chance', 'FUL or Draw', 'FUL', 70)]);
  const B0 = look(X, 'soccer', soccerAt(13, 0, 0), { pre: rec });
  check('before the goal: the Under 3.5 at 88% is the card, inside its likely range (0–4) or not (1.84.16: the owner, Dec 25 2026, "Yes to all eight" — the range is no gate; 1.58.3 made it wait)', cards(B0).some(s => /Under 3\.5/.test(s)) && !waits(B0).some(s => /Under 3\.5/.test(s)), { cards: cards(B0), waits: waits(B0) });
  const r0 = rangeOf(X, rec.pred.team_picks[0], rec);
  const B1 = look(X, 'soccer', soccerAt(14, 1, 0), { pre: rec });
  const c1 = B1.show.find(x => /Under 3\.5/.test(txt(x)));
  // (1.58.3 — the user, on 1.58.1's hold: "back to switching to the safer line … it did the switching part right": a total you were shown is
  //  held to the totals bar again — under 85% after the goal it leaves the cards and waits, as 1.58.0 had it)
  // (1.84.24 — the owner, Dec 25 2026, "Yes to all eight": "A named line stays until it breaks": it stays the card, with what it was named at, until it
  //  is under an even chance; the switch to a safer line, his 1.58.3, is the next reading's — below)
  check('a goal at 14\' (1.84.24): the Under 3.5, in the 70s now, is still the card, named before the game', !!c1 && c1.pct >= 70 && c1.pct < 85 && c1.nl && c1.nl.c === 88 && c1.nl.x === -1, { cards: cards(B1), waits: waits(B1) });
  check('…and nothing of it waits', !waits(B1).some(s => /Under 3\.5/.test(s)), waits(B1));
  const r1 = rangeOf(X, rec.pred.team_picks[0], rec);
  check('its likely range after the goal is no wider, and its top has not gone up (0–4 → 1–4; 1.58.0: 1–5)', !!r0 && !!r1 && r1.w <= r0.w + 1e-9 && r1.hi <= r0.hi && r1.lo >= r1.have, { before: r0 && r0.txt, after: r1 && r1.txt });

  // the in-game reading at 15': Claude keeps Under 3.5 on its line (76%) with the safer Under 5.5 (91%) the TOTALS line asks for
  const g15 = soccerAt(15, 1, 0), fr = X.fracLeftRaw(g15, 'soccer');
  const pred2 = { projected_points: { away: 1.95, home: 0.85 }, period_points: [], team_stats: [], winner: { team: 'FUL', win_probability: 62 }, summary: 's', player_props: [], team_picks: [{ market: 'Total Goals', pick: 'Under 3.5', team: 'game', counts: 'score', confidence: 76, alt_pick: 'Under 5.5', alt_confidence: 91, rechecked: true, reason: 'r', against: 'a' }] };
  const rec2 = { ...rec, at: Date.now() - 60e3, kind: 'live', frac: fr, fracRaw: fr, live: { away: 1, home: 0, period: '1st Half', pnum: 1, clock: '15:00' }, pred: pred2 };
  Object.assign(X.cur, { data: rec2, preds: { pre: rec, live: rec2 }, game: g15, sport: 'soccer', key: KEY.soccer });
  const earlier = X.sorted(rec.pred.team_picks, 60).show.map(t => ({ t, isProp: false, r: rec, done: null }));
  X.carryEarlier(pred2, earlier, { T: 60, sport: 'soccer', names: rec.names, cap: 95, price: () => 76, state: () => null, proj: () => ({}), at0: () => null, anchored: () => null });
  X.tagBets(pred2, rec.names, 'soccer');
  const S2 = X.sorted(pred2.team_picks, 60), row = S2.show.find(t => /Total Goals/.test(t.market));
  check('the in-game reading shows the safer Under 5.5 (91%) in place of Under 3.5 at 76% (1.58.3: back to switching, as 1.58.0)', !!row && !!row.promoted && row.alt_pick === 'Under 5.5', row ? `${row.promoted ? row.alt_pick + ' (alt)' : row.pick} ${row.promoted ? row.alt_confidence : row.confidence}%` : 'not shown');
  check('…a kept line waits for nothing', !pred2.team_picks.some(t => X.scalpOf(t, false)));
  check('…a line it kept is held to the totals bar like any total (1.58.3: carryEarlier stamps no kb)', X.lineBar({ market: 'Total Goals', pick: 'Under 3.5', team: 'game', counts: 'score', confidence: 76 }, false, 60) === 85 && X.lineBar(pred2.team_picks[0], false, 60) === 85 && !pred2.team_picks[0].carry?.kb);
  check('…a next line after a won one (carry.next) is a new line: the totals bar', X.lineBar({ market: 'Total Goals', pick: 'Over 2.5', team: 'game', counts: 'score', confidence: 80, carry: { from: 'pre-game', conf: 88, next: true } }, false, 60) === 85);
  const B2 = look(X, 'soccer', soccerAt(16, 1, 0), { pre: rec, live: rec2 });
  check('the Live list with both readings: Under 5.5 is the card in place of Under 3.5 (1.58.3)', !cards(B2).some(s => /Under 3\.5/.test(s)) && cards(B2).some(s => /Under 5\.5/.test(s)), cards(B2));
  const c2 = B2.show.find(x => /Total Goals/.test(txt(x))), r2 = c2 ? rangeOf(X, c2.t, c2.rec) : null;
  check('the newer reading\'s card of the same total starts no range of its own: no wider than the one shown before it, its top no higher', !!r2 && !!r1 && r2.w <= r1.w + 1e-9 && r2.hi <= r1.hi, { before: r1 && r1.txt, after: r2 && r2.txt });
});

part('the range of one total, goal by goal', () => {
  const X = start(60), tp = X.F.tp;
  const rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88)]), t = rec.pred.team_picks[0], seq = [];
  for (const [min, a, h] of [[5, 0, 0], [13, 0, 0], [14, 1, 0], [25, 1, 0], [30, 2, 0], [40, 3, 0], [44, 3, 0]]) { look(X, 'soccer', soccerAt(min, a, h), { pre: rec }, 'soccer:8'); const r = rangeOf(X, t, rec); seq.push({ min, have: a + h, ...r }); }
  const says = seq.map(r => `${r.min}' ${r.txt}`).join(', ');
  check('the range never gets wider from one look to the next', seq.every((r, i) => !i || r.w <= seq[i - 1].w + 1e-9), says);
  check('one goal (14\') leaves the top where it was — the bottom comes up to what is scored', seq[2].hi === seq[1].hi && seq[2].lo === 1 && seq[4].lo === 2 && seq[5].lo === 3, says);
  check('three goals in 40 minutes: the top has moved less than the score did (0–4 … 3–5: once, when the game had gone past it; 1.58.0 moved it at every goal)', seq[5].hi > seq[1].hi && seq[5].hi - seq[1].hi < 3 && seq.filter((r, i) => i && r.hi > seq[i - 1].hi).length <= 1, says);
  check('the range always holds what is scored and the projection', seq.every(r => r.lo >= r.have && r.hi >= r.lo && r.proj <= r.hi + 0.5 && r.proj >= r.lo - 0.5), seq.map(r => `${r.txt} proj ${r.proj.toFixed(2)}`).join(', '));
});

part('another line of the same number shares its range', () => {
  const X = start(60), tp = X.F.tp;
  const rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88), tp('Total Goals', 'Over 2.5', 'game', 45), tp('1st Half Total Goals', 'Under 1.5', 'game', 86)]);
  look(X, 'soccer', soccerAt(14, 1, 0), { pre: rec }, 'soccer:9');
  const stA = X.liveOf(rec.pred.team_picks[0], false, rec), stB = X.liveOf(rec.pred.team_picks[1], false, rec), stC = X.liveOf(rec.pred.team_picks[2], false, rec);
  check('Under 3.5 and Over 2.5 of the same total: one memory of the range (nums.wk)', !!stA?.nums?.wk && stA.nums.wk === stB?.nums?.wk, [stA?.nums?.wk, stB?.nums?.wk]);
  check('…a part\'s total is another number: its own memory', !!stC?.nums?.wk && stC.nums.wk !== stA?.nums?.wk, [stA?.nums?.wk, stC?.nums?.wk]);
  check('…each line keeps its own key for the slide of its gauge (nums.bk)', stA.nums.bk !== stB.nums.bk);
});

// ── bandHold itself ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('bandHold: ends for a count, the width alone for points', () => {
  const X = start(60);
  const P = (have, lam) => ({ have, more: lam, kind: 'count', spread: { d: 'p', l: lam } });
  const run = (key, n, left) => X.bandHoldT(key, n, X.bandOf(n, 1), n.have + n.more, left, true, 1);
  X.bandForget();
  const a0 = run('k1', P(0, 1.9), 5000), a1 = run('k1', P(1, 1.85), 4500);
  check('a count: 0–4, then a score — worked out afresh 1–5 — is shown 1–4 (the top still holds the 85th)', a0.join('–') === '0–4' && X.bandOf(P(1, 1.85), 1).join('–') === '1–5' && a1.join('–') === '1–4', [a0, a1]);
  const a2 = run('k1', P(4, 1.2), 3000);
  check('…the count at the top itself: the top moves (it can no longer be likely), never under what it has', a2[0] >= 4 && a2[1] > 4 && a2[1] - a2[0] <= a1[1] - a1[0] + 1e-9, a2);
  X.bandForget();
  const b0 = run('k2', P(2, 3), 5000), b1 = run('k2', P(2, 1.2), 5000 + 600);
  check('a clock put back (an earlier moment drawn again) draws its own range', b1.join('–') === X.bandOf(P(2, 1.2), 1).join('–'), [b0, b1]);
  X.bandForget();
  const N = (have, more, s) => ({ have, more, kind: 'count', spread: { d: 'n', s, f: 0 } });
  const c0 = X.bandHoldT('k3', N(100, 118, 13), X.bandOf(N(100, 118, 13), 1), 218, 1400, true, 1), c1 = X.bandHoldT('k3', N(103, 118, 13), X.bandOf(N(103, 118, 13), 1), 221, 1390, true, 1);
  check('points (the normal): the range moves with the projection at its width — its ends are not held (they would cut it at every swing)', c1[1] > c0[1] && Math.abs((c1[1] - c1[0]) - (c0[1] - c0[0])) < 1e-9, [c0, c1]);
  X.bandForget();
  const d0 = X.bandHoldT('k4', P(1, 2), X.bandOf(P(1, 2), 1), 3, 4000, false, 1), d1 = X.bandHoldT('k4', P(2, 2), X.bandOf(P(2, 2), 1), 4, 3900, false, 1);
  check('a look only (the hover card, keep false) leaves no memory', d1.join('–') === X.bandOf(P(2, 2), 1).join('–'), [d0, d1]);
});

// ── the other sports ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('the same in the other sports', () => {
  { // hockey: Under 6.5 at 88%, an early goal
    const X = start(60), tp = X.F.tp, rec = preOf(X, 'nhl', { away: 2.4, home: 2.5 }, [tp('Total Goals', 'Under 6.5', 'game', 88)]);
    const g = (min, a, h) => ({ id: 7, sport: 'nhl', status: 'inprogress', isClosed: false, period: 1, periodName: '1st', timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS' }, homeTeam: { key: 'TOR' }, seasonType: 'regular', awayTeamScore: a, homeTeamScore: h });
    const B0 = look(X, 'nhl', g(15, 0, 0), { pre: rec }), r0 = rangeOf(X, rec.pred.team_picks[0], rec);
    let B1 = null, c1 = null, sc = null;
    for (const [a, h] of [[1, 0], [1, 1], [2, 1], [2, 2]]) { B1 = look(X, 'nhl', g(12, a, h), { pre: rec }); c1 = B1.show.find(x => /Under 6\.5/.test(txt(x))); sc = `${a}-${h}`; const w = B1.wait.find(x => /Under 6\.5/.test(txt(x))); if ((c1 && c1.pct < 85) || w || !c1) break; }
    check(`hockey (1.84.24): an Under 6.5 at 88% inside its likely range is the card, and after early goals (${sc}) it still is, under the bar`, cards(B0).some(s => /Under 6\.5/.test(s)) && !!c1 && c1.pct < 85 && !waits(B1).length, { before: cards(B0), cards: cards(B1), waits: waits(B1) });
    const r1 = rangeOf(X, rec.pred.team_picks[0], rec);
    check('…its range no wider than before the goals', !!r0 && !!r1 && r1.w <= r0.w + 1e-9, { before: r0 && r0.txt, after: r1 && r1.txt });
  }
  { // basketball: Over 213.5 at 88%, a cold stretch
    const X = start(60), tp = X.F.tp, rec = preOf(X, 'nba', null, [tp('Total Points', 'Over 213.5', 'game', 88)]);
    const g = (a, h) => ({ id: 7, sport: 'nba', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS' }, homeTeam: { key: 'DAL' }, seasonType: 'regular', awayTeamScore: a, homeTeamScore: h });
    let hit = null;
    let key = null; // (1.84.24: the line is the call once named, so from the score where the reading's own line is the one named)
    for (let s = 60; s >= 20 && !hit; s--) { const B = look(X, 'nba', g(s, s - 3), { pre: rec }, key || `nba:7${s}`); if (!key && B.show.some(x => /Over 213\.5/.test(txt(x)) && x.pct >= 85)) key = `nba:7${s}`; const c = B.show.find(x => /Over 213\.5/.test(txt(x))), w = B.wait.find(x => /Over 213\.5/.test(txt(x))), p = (c || w || {}).pct; if (p != null && p < 85 && p >= 62) hit = { B, c, w, p, s }; }
    check('basketball (1.84.24): an Over shown at 88% that a cold stretch takes under the bar is still the card, in no "Wait for the drop" (1.58.3 had it wait)', !!key && !!hit && !!hit.c && !hit.w, hit ? { cards: cards(hit.B), waits: waits(hit.B) } : 'no such moment in the fixture');
  }
  { // …and under YOUR bar it leaves, as 1.42 has it
    const X = start(80), tp = X.F.tp, rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88)]);
    const B = look(X, 'soccer', soccerAt(14, 1, 0), { pre: rec });
    check('with your bar at 80 the same Under 3.5 (in the 70s after the goal) stays the card too: named, and not broken (1.84.24)', B.show.some(x => /Under 3\.5/.test(txt(x))), cards(B));
  }
  { // a total nobody was shown still needs the totals bar
    const X = start(60), tp = X.F.tp, rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 78), tp('Double Chance', 'FUL or Draw', 'FUL', 70)]);
    check('a 78% total of a new reading is still no pick (the totals bar): it waits', !X.sorted(rec.pred.team_picks, 60).show.some(t => /Total Goals/.test(t.market)) && X.scalpOf(rec.pred.team_picks[0], false));
    const B = look(X, 'soccer', soccerAt(10, 0, 0), { pre: rec });
    check('…and on the Live list it is in "Wait for the drop" until it reaches 85%', !B.show.some(x => /Under 3\.5/.test(txt(x)) && x.pct < 85), { cards: cards(B), waits: waits(B) });
  }
  { // ⚙ "Totals need 85%" off: nothing changes
    const X = start(60, { totalsHigh: false }), tp = X.F.tp, rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 78)]);
    check('⚙ "Totals need 85%" off: a total at your bar is a pick, as before 1.57', X.sorted(rec.pred.team_picks, 60).show.length === 1 && X.lineBar(rec.pred.team_picks[0], false, 60) === 60);
  }
});

// ── the next line after a total that won (1.30: "if those picks won already then pick a line that is the next safest") ───────────────────
part('the next line after a won total', () => {
  const names = { a: ['NJD', 'Devils'], h: ['PIT', 'Penguins'] }, T = 60, tp = (market, pick, confidence, x = {}) => ({ market, pick, confidence, team: 'game', counts: 'score', reason: 'r', ...x });
  const run = claudeNext => {
    const X = start(T), earlier = { at: 1, sport: 'nhl', names, live: null, pred: { team_picks: [tp('Total Goals', 'Over 4.5', 88)], player_props: [] } };
    X.tagBets(earlier.pred, names, 'nhl');
    const pred = { projected_points: { away: 3.6, home: 3.4 }, player_props: [], team_picks: [tp('Puck Line', 'NJD +1.5', 72, { team: 'NJD' }), ...(claudeNext ? [tp('Total Goals', 'Over 5.5', claudeNext, { reason: 'Next line after Over 4.5 won' })] : [])] };
    const price = row => { const m = /over\s+(\d+(?:\.\d+)?)/i.exec(row.pick || ''); return m ? ({ 5.5: 92, 6.5: 70, 7.5: 40 }[+m[1]] ?? 10) : null; }; // (this reading's own price of each line, five goals in)
    X.carryEarlier(pred, [{ t: earlier.pred.team_picks[0], isProp: false, r: earlier, done: 'won' }], { T, sport: 'nhl', names, cap: 95, price, priceOf: (c, isProp, alt) => price({ pick: alt ? c.alt_pick : c.pick }), state: () => null, proj: () => ({}), at0: () => null, anchored: () => null });
    X.tagBets(pred, names, 'nhl');
    const R = X.sorted(pred.team_picks, T), card = R.show.find(t => /Total Goals/.test(t.market));
    Object.assign(X.cur, { data: null, preds: {}, game: null, sport: 'nhl', key: 'nhl:9' });
    const rec = { at: Date.now(), sport: 'nhl', names, label: 'NJD @ PIT', live: { away: 3, home: 2 }, pred };
    let wait = ''; try { wait = String(X.scalpHtml(rec) || '').replace(/<[^>]+>/g, ' '); } catch (e) { wait = 'threw: ' + e.message; }
    return { card, wait, lines: pred.team_picks.filter(t => /Total Goals/.test(t.market)).map(t => `${t.pick} ${t.confidence}%${t.own ? ' (' + t.own + ')' : ''}`) };
  };
  const a = run(84);
  check('Claude\'s next line at 84% (it was asked for "about 80–85%") is under the totals bar — the panel makes its own next line, priced from the projection at 85%+, and that is the card (1.58.0: no next line at all)', !!a.card && a.card.own === 'carry-next' && +a.card.confidence >= 85, a.lines);
  check('…and the total is not ALSO in "Wait for the drop"', !/Total Goals/.test(a.wait), a.wait.slice(0, 200));
  const b = run(90);
  check('Claude\'s next line at 90% is the card — the panel adds none', !!b.card && !b.card.own && b.lines.length === 1, b.lines);
  const c = run(null);
  check('no next line from Claude: the panel\'s own, at the totals bar', !!c.card && c.card.own === 'carry-next' && +c.card.confidence >= 85, c.lines);
});

// ── the review of this change (an independent reviewer, every finding confirmed by a probe) ─────────────────────────────────────────────
part('review 1 — soccer\'s whole-minute clock: the hold is not dropped at the next re-draw', () => {
  const X = start(60), tp = X.F.tp, realNow = Date.now; let add = 0; Date.now = () => realNow() + add;
  try {
    const rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88)]), seq = [];
    const attrs = h => Object.fromEntries([...h.matchAll(/ data-([a-z]+)="([^"]*)"/g)].map(m => [m[1], m[2].replace(/&quot;/g, '"').replace(/&amp;/g, '&')]));
    let el = null;
    const draw = g => { Object.assign(X.cur, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: g, sport: 'soccer', phase: 'done', key: 'soccer:21', livePeriods: null, liveBox: [] });
      const st = X.liveOf(rec.pred.team_picks[0], false, rec), nn = st.nums, txt0 = (/class="lbv">([^<]*)</.exec(X.bandHtml(nn)) || [])[1], d = attrs(/<span class="lg"[^>]*>/.exec(X.gaugeHtml(nn))[0]), sty = () => { const m = {}; return { getPropertyValue: p => m[p] || '', setProperty: (p, x) => { m[p] = x; } }; };
      el = { dataset: d, style: {}, parentElement: { querySelector: () => el.v }, querySelector: () => ({ style: sty() }), v: { textContent: txt0, parentElement: { style: {} } } }; seq.push(txt0); };
    const ticks = (from, to) => { for (let run = from; run <= to; run++) { add += 1000; X.tickCalm(run, { querySelectorAll: () => [el] }); } seq.push(el.v.textContent); };
    draw(soccerAt(13, 0, 0)); ticks(1, 50);
    draw(soccerAt(14, 1, 0)); ticks(1, 20);   // (the goal)
    draw(soccerAt(14, 1, 0)); ticks(21, 40);  // (20 s on Real's box is read and the panel drawn again — Real's clock still says 14')
    draw(soccerAt(14, 1, 0)); ticks(41, 58);
    draw(soccerAt(15, 1, 0)); ticks(1, 20);
    const shown = seq.filter((x, i) => !i || x !== seq[i - 1]);
    check('the range through the goal, the seconds ticking and three re-draws on the same minute: 0–4 → 1–4, never 1–5 twenty seconds later', shown.join(' → ') === '0–4 → 1–4', shown.join(' → '));
  } finally { Date.now = realNow; }
});

part('review 2 — the Live list keeps the held total when Claude leaves it out of the new reading', () => {
  const X = start(60), tp = X.F.tp, sport = 'soccer';
  const f = X.F.FX.soccer(); f.team_picks = [tp('Total Goals', 'Under 3.5', 'game', 88)]; f.props = [];
  const pre = X.F.moment(f, null); X.tagBets(pre.pred, pre.rec.names, sport);
  const rec = { ...pre.rec, at: Date.now() - 3 * 3600e3, ver: '1.58.1', kind: 'pre', bar: 60, pred: { ...pre.pred, summary: 's' } };
  const gAt = (fl, a, h) => { const m = X.F.moment(X.F.FX.soccer(), fl); X.F.lend(X, m); return { ...m.game, awayTeamScore: a, homeTeamScore: h }; };
  const g1 = gAt(0.83, 1, 0), fr = X.fracLeftRaw(g1, sport);
  const pred2 = { projected_points: { away: 1.95, home: 0.85 }, period_points: [], team_stats: [], winner: { team: 'FUL', win_probability: 62 }, summary: 's', player_props: [], team_picks: [{ market: 'Total Goals', pick: 'Under 4.5', team: 'game', counts: 'score', confidence: 80, alt_pick: 'Under 5.5', alt_confidence: 91, reason: 'r', against: 'a' }] };
  const rec2 = { ...rec, at: Date.now() - 60e3, kind: 'live', frac: fr, fracRaw: fr, live: { away: 1, home: 0, period: g1.periodName, pnum: +g1.period, clock: '' }, pred: pred2 };
  Object.assign(X.cur, { data: rec2, preds: { pre: rec, live: rec2, half: null, live2: null }, game: g1, sport, key: KEY.soccer, livePeriods: null });
  const sup = (t, p, a) => X.supportOf(t, p, a, rec2, g1, null);
  const out = X.carryEarlier(pred2, X.sorted(rec.pred.team_picks, 60).show.map(t => ({ t, isProp: false, r: rec, done: null })), { T: 60, sport, names: rec.names, cap: 95, price: (r, p) => sup(r, p, false), priceOf: sup, state: (r, p) => X.trackPick(r, p, rec2, g1, null), proj: () => null, at0: () => null, anchored: () => null });
  X.tagBets(pred2, rec.names, sport);
  check('the panel brings Under 3.5 back on its own line (carryEarlier\'s net)', out.kept.length === 1 && pred2.team_picks.some(t => t.own === 'carry' && t.pick === 'Under 3.5'), pred2.team_picks.map(t => `${t.pick} ${t.confidence}%${t.own ? ' ' + t.own : ''}`));
  const seen = [];
  for (const fl of [0.8, 0.7, 0.6]) { const B = look(X, sport, gAt(fl, 1, 0), { pre: rec, live: rec2 }); seen.push(cards(B).filter(c => /Total Goals/.test(c)).join(' + ') || '(none)'); }
  check('as the game runs on at 1-0 the card is a line past the range at 85%+ — never the Under 3.5 under 85% (1.58.3: the switch)', seen.every(c => !/Under 3\.5/.test(c) && /Under [45]\.5/.test(c)), seen);
});

part('review 3 — a total of the panel\'s own lines is held too, in a tab that never drew it', () => {
  const X = start(60), tp = X.F.tp, sport = 'nhl';
  const f = X.F.FX.nhl(); f.team_picks = [tp('Moneyline', f.A, f.A, 68)]; f.props = [];
  const pre = X.F.moment(f, null), b = X.F.build(X, pre, {});
  const rec = { ...pre.rec, at: Date.now() - 3 * 3600e3, ver: '1.58.1', kind: 'pre', bar: 60, pred: { ...pre.pred, summary: 's' }, gen: b.gen };
  const m = X.F.moment(X.F.FX.nhl(), 0.8); X.F.lend(X, m);
  const g = { ...m.game, awayTeamScore: m.game.awayTeamScore + 1, homeTeamScore: m.game.homeTeamScore + 1 }, res = {};
  for (const drawnBefore of [false, true]) {
    Object.assign(X.cur, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: g, sport, phase: 'done', key: 'nhl:31', livePeriods: null }); X.view.lmode = ''; X.clearSeen(); X.clearMemo();
    if (drawnBefore) { X.cur.game = X.F.moment(X.F.FX.nhl(), 0.97).game; X.lbHtml(false); X.cur.game = g; X.clearMemo(); }
    const B = X.lbBuild(false), own = x => x.gen && x.c >= 85 && x.pct != null && x.pct >= 60 && x.pct < 85;
    res[drawnBefore ? 'open since the start' : 'opened now'] = { cards: B.show.filter(own).map(x => `${txt(x)} ${x.pct}%`), waits: B.wait.filter(own).map(x => `${txt(x)} ${x.pct}%`) };
  }
  const a = res['opened now'], z = res['open since the start'];
  // (1.84.24: a line the list has shown stays until it breaks — "A named line stays until it breaks", the owner, Dec 25 2026 —, so what a tab has
  //  drawn counts, kept across a reload in `lbseen`; with nothing shown yet, a line of the panel's own that is under its bar is none to start with)
  check('the panel\'s own totals read at 85%+ and under 85% now: still the card where the list has shown it, no card where it hasn\'t', a.cards.length === 0 && z.cards.length === 1 && z.waits.length === 0 && a.waits.length === 1, res);
});

part('review 4 — a reading saved by 1.57.0–1.58.0 is recounted as it was shown', () => {
  const X = start(60), names = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham', 'Spurs'] };
  const mk = carry => X.tagBets({ projected_points: { away: 1.95, home: 0.85 }, winner: { team: 'FUL', win_probability: 62 }, player_props: [], team_picks: [{ market: 'Total Goals', pick: 'Under 3.5', team: 'game', counts: 'score', confidence: 76, alt_pick: 'Under 5.5', alt_confidence: 91, rechecked: true, reason: 'r', against: 'a', carry }] }, names, 'soccer');
  const old = X.sorted(mk({ from: 'pre-game', conf: 88, at: 1 }).team_picks, 60).show[0], now = X.sorted(mk({ from: 'pre-game', conf: 88, at: 1, kb: 1 }).team_picks, 60).show[0];
  check('its kept total at 76% (a mark without 1.58.1\'s stamp): the safer Under 5.5 it showed then is what it "showed"', !!old && !!old.promoted && old.alt_pick === 'Under 5.5', old && (old.promoted ? old.alt_pick : old.pick));
  check('…a line kept by 1.58.1 (the stamp, kb): Under 3.5 itself', !!now && !now.promoted && now.pick === 'Under 3.5', now && (now.promoted ? now.alt_pick : now.pick));
});

part('review 5 — two readings\' lines of one number: one width, each its own ends', () => {
  const X = start(60), tp = X.F.tp, sport = 'soccer';
  const f = X.F.FX.soccer(); f.team_picks = [tp('Total Goals', 'Under 3.5', 'game', 88)]; f.props = [];
  const pre = X.F.moment(f, null); X.tagBets(pre.pred, pre.rec.names, sport);
  const rec = { ...pre.rec, at: Date.now() - 2 * 3600e3, ver: '1.58.1', kind: 'pre', bar: 60, pred: { ...pre.pred, summary: 's' } };
  const gAt = (fl, a, h) => { const m = X.F.moment(X.F.FX.soccer(), fl); X.F.lend(X, m); return { ...m.game, awayTeamScore: a, homeTeamScore: h }; };
  const g1 = gAt(0.8, 1, 0);
  const pred2 = { projected_points: { away: 2.6, home: 1.7 }, period_points: [], team_stats: [], winner: { team: 'FUL', win_probability: 70 }, summary: 's', player_props: [], team_picks: [{ market: 'Total Goals', pick: 'Under 5.5', team: 'game', counts: 'score', confidence: 90, reason: 'r', against: 'a' }] };
  X.tagBets(pred2, rec.names, sport);
  const rec2 = { ...rec, at: Date.now() - 60e3, kind: 'live', frac: X.fracLeftRaw(g1, sport), fracRaw: X.fracLeftRaw(g1, sport), live: { away: 1, home: 0, period: g1.periodName, pnum: +g1.period, clock: '' }, pred: pred2 };
  const one = (r, g) => { Object.assign(X.cur, { data: rec2, preds: { pre: rec, live: rec2, half: null, live2: null }, game: g, sport, phase: 'done', key: 'soccer:41', livePeriods: null }); const st = X.liveOf(r.pred.team_picks[0], false, r), m = st && st.nums ? X.calmOf(st.nums) : null; return m ? X.bandTxt(m.n, m.b) : '—'; };
  const moved = [], looks = [];
  for (const [fl, a, h] of [[0.79, 1, 0], [0.7, 1, 0], [0.6, 2, 0], [0.5, 2, 0]]) { const g = gAt(fl, a, h), a1 = one(rec, g), b1 = one(rec2, g), a2 = one(rec, g), b2 = one(rec2, g); looks.push(`${a1} / ${b1}`); if (a1 !== a2 || b1 !== b2) moved.push(`${a}-${h}: ${a1} → ${a2}, ${b1} → ${b2}`); }
  check('the earlier Under 3.5 and the newer reading\'s Under 5.5 (it projects more goals), looked at in turn with nothing happening: neither range moves', moved.length === 0, moved.length ? moved : looks);
  const stA = X.liveOf(rec.pred.team_picks[0], false, rec), stB = X.liveOf(rec2.pred.team_picks[0], false, rec2);
  check('…they share the width\'s memory (nums.wk), not the ends\' (nums.ek)', stA.nums.wk === stB.nums.wk && !!stA.nums.ek && stA.nums.ek !== stB.nums.ek, [stA.nums.ek, stB.nums.ek]);
});

part('review — penalty minutes: a held end stays on what it has + whole minors', () => {
  const X = start(60); let odd = 0, tries = 0; const ex = [];
  X.bandForget();
  for (let l = 1; l <= 7; l += 0.25) for (const jump of [5, 7]) for (const fct of [0.95, 0.85, 0.75]) { const k = `pim|${l}|${jump}|${fct}`, a = { kind: 'count', have: 4, more: 2 * l, spread: { d: 'p', l, q: 2 } }, b = { kind: 'count', have: 4 + jump, more: 2 * l * fct, spread: { d: 'p', l: l * fct, q: 2 } };
    X.bandHoldT(k, a, X.bandOf(a, 1), a.have + a.more, 2000, true, 1); const out = X.bandHoldT(k, b, X.bandOf(b, 1), b.have + b.more, 2000 * fct, true, 1); tries++;
    if ((out[0] - b.have) % 2 || (out[1] - b.have) % 2) { odd++; if (ex.length < 2) ex.push(`has ${b.have}: likely ${out.join('–')}`); } }
  check(`after a 5- or 7-minute penalty no range ends off what it has + whole minors (${tries} cases)`, odd === 0, ex);
});

console.log(`${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
