// 1.58.1 — a total you hold stays, and its likely range only shrinks (the user, a soccer game on 1.58.0: "it give me a under 3.5 total for
//   88% then they scored a goal 14' in and removed it and a new reading came in for under 5.5 with the likely range hiring … its supposed to
//   only reduce never increase. I'm sure there is more of this kind of issues in other sports").
//   1.57's totals bar (85%) was the bar a total needed wherever it was looked at — so it was also the bar a pick you already held needed to
//   STAY: one early goal took an 88% Under 3.5 to the 70s and off the Live list, and the next reading — told to keep an earlier pick on
//   its own line at YOUR bar — had that line hidden and its safer line two goals away shown in its place. And the memory of a likely
//   range's width was one reading's one line's: a newer reading, or another line of the same total, started a wider one.
//   Now: the totals bar is for a NEW line only (keptLine / lineBar, lbBuild's rdBar / nowOk); a range's memory is the number's (bandWide);
//   and what is counted one at a time holds its ends (bandHold): the top stays while it still holds the 80th of the final number.
// Run: node tests/v1581_held_unit.js   (V1581_FILE=<an older copy of the script> runs it on one)
'use strict';
const { load: load0 } = require('./_script');
const path = require('path');
const FILE = process.env.V1581_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const part = (what, fn) => { try { fn(); } catch (e) { check(`${what} (this part could not run)`, false, String((e && e.stack) || e).slice(0, 300)); } };
const NAMES = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'supportOf', 'lbBuild', 'liveOf', 'isLive', 'totBar', 'sorted', 'calmOf', 'bandTxt', 'bandOf', 'scalpOf', 'scalpHtml', 'carryEarlier', 'lineBar',
  'clearMemo: () => { lbMemo = null; }', 'bandHoldT: (bk, n, b, mean, left, keep, r) => bandHold(bk, n, b, mean, left, keep, r)', 'bandForget: () => { bandMem.clear(); }'];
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
  check('before the goal the total is a card of the Live list', cards(B0).some(s => /Under 3\.5/.test(s)), cards(B0));
  const r0 = rangeOf(X, rec.pred.team_picks[0], rec);
  const B1 = look(X, 'soccer', soccerAt(14, 1, 0), { pre: rec });
  const c1 = B1.show.find(x => /Under 3\.5/.test(txt(x)));
  check('a goal at 14\': the Under 3.5 you were shown at 88% is still a card — now in the 70s, at your bar of 60 (1.58.0 took it off: under the 85% a total needs)', !!c1 && c1.pct >= 60 && c1.pct < 85, { cards: cards(B1), waits: waits(B1) });
  check('…and it is not in "Wait for the drop": the totals bar is for a new line, never for a pick you hold', !waits(B1).some(s => /Under 3\.5/.test(s)), waits(B1));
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
  check('the in-game reading keeps Under 3.5 on its own line as the card (76%) — its safer Under 5.5 is never shown in its place (1.58.0 showed Under 5.5)', !!row && !row.promoted && row.pick === 'Under 3.5', row ? `${row.promoted ? row.alt_pick + ' (alt)' : row.pick} ${row.promoted ? row.alt_confidence : row.confidence}%` : 'not shown');
  check('…a kept line waits for nothing', !pred2.team_picks.some(t => X.scalpOf(t, false)));
  check('…and only a line it KEPT is held to your bar: the same 76% total without the mark still needs the totals bar', X.lineBar({ market: 'Total Goals', pick: 'Under 3.5', team: 'game', counts: 'score', confidence: 76 }, false, 60) === 85 && X.lineBar(pred2.team_picks[0], false, 60) === 60);
  check('…a next line after a won one (carry.next) is a new line: the totals bar', X.lineBar({ market: 'Total Goals', pick: 'Over 2.5', team: 'game', counts: 'score', confidence: 80, carry: { from: 'pre-game', conf: 88, next: true } }, false, 60) === 85);
  const B2 = look(X, 'soccer', soccerAt(16, 1, 0), { pre: rec, live: rec2 });
  check('the Live list with both readings: Under 3.5 is the card, Under 5.5 is not put in its place', cards(B2).some(s => /Under 3\.5/.test(s)) && !cards(B2).some(s => /Under 5\.5/.test(s)), cards(B2));
  const c2 = B2.show.find(x => /Under 3\.5/.test(txt(x))), r2 = c2 ? rangeOf(X, c2.t, c2.rec) : null;
  check('the newer reading\'s card of the same total starts no range of its own: no wider than the one shown before it, its top no higher', !!r2 && !!r1 && r2.w <= r1.w + 1e-9 && r2.hi <= r1.hi, { before: r1 && r1.txt, after: r2 && r2.txt });
});

part('the range of one total, goal by goal', () => {
  const X = start(60), tp = X.F.tp;
  const rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88)]), t = rec.pred.team_picks[0], seq = [];
  for (const [min, a, h] of [[5, 0, 0], [13, 0, 0], [14, 1, 0], [25, 1, 0], [30, 2, 0], [40, 3, 0], [44, 3, 0]]) { look(X, 'soccer', soccerAt(min, a, h), { pre: rec }, 'soccer:8'); const r = rangeOf(X, t, rec); seq.push({ min, have: a + h, ...r }); }
  const says = seq.map(r => `${r.min}' ${r.txt}`).join(', ');
  check('the range never gets wider from one look to the next', seq.every((r, i) => !i || r.w <= seq[i - 1].w + 1e-9), says);
  check('one goal (14\') and a second (30\') leave the top where it was — the bottom comes up to what is scored', seq[2].hi === seq[1].hi && seq[4].hi === seq[1].hi && seq[2].lo === 1 && seq[4].lo === 2, says);
  check('a third early goal has gone past it: the top moves then, the range still no wider', seq[5].hi > seq[4].hi && seq[5].w <= seq[4].w + 1e-9 && seq[5].lo === 3, says);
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
  check('a count: 0–4, then a score — worked out afresh 1–5 — is shown 1–4 (the top still holds the 80th)', a0.join('–') === '0–4' && X.bandOf(P(1, 1.85), 1).join('–') === '1–5' && a1.join('–') === '1–4', [a0, a1]);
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
    check(`hockey: an Under 6.5 shown at 88% that early goals take under 85% (${sc}) stays a card while it is at your bar`, cards(B0).some(s => /Under 6\.5/.test(s)) && !!c1 && c1.pct >= 60 && c1.pct < 85 && !waits(B1).length, { cards: cards(B1), waits: waits(B1) });
    const r1 = rangeOf(X, rec.pred.team_picks[0], rec);
    check('…its range no wider than before the goals', !!r0 && !!r1 && r1.w <= r0.w + 1e-9, { before: r0 && r0.txt, after: r1 && r1.txt });
  }
  { // basketball: Over 213.5 at 88%, a cold stretch
    const X = start(60), tp = X.F.tp, rec = preOf(X, 'nba', null, [tp('Total Points', 'Over 213.5', 'game', 88)]);
    const g = (a, h) => ({ id: 7, sport: 'nba', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS' }, homeTeam: { key: 'DAL' }, seasonType: 'regular', awayTeamScore: a, homeTeamScore: h });
    let hit = null;
    for (let s = 60; s >= 20 && !hit; s--) { const B = look(X, 'nba', g(s, s - 3), { pre: rec }), c = B.show.find(x => /Over 213\.5/.test(txt(x))), w = B.wait.find(x => /Over 213\.5/.test(txt(x))), p = (c || w || {}).pct; if (p != null && p < 85 && p >= 62) hit = { B, c, w, p, s }; }
    check('basketball: an Over shown at 88% that a cold stretch takes into the 60s–70s stays a card (1.58.0: "Wait for the drop")', !!hit && !!hit.c && !hit.w, hit ? { cards: cards(hit.B), waits: waits(hit.B) } : 'no such moment in the fixture');
  }
  { // …and under YOUR bar it leaves, as 1.42 has it
    const X = start(80), tp = X.F.tp, rec = preOf(X, 'soccer', { away: 1.05, home: 0.9 }, [tp('Total Goals', 'Under 3.5', 'game', 88)]);
    const B = look(X, 'soccer', soccerAt(14, 1, 0), { pre: rec });
    check('with your bar at 80 the same Under 3.5 (in the 70s after the goal) leaves the cards, as a pick under your bar always has', !B.show.some(x => /Under 3\.5/.test(txt(x))), cards(B));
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

console.log(`${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
