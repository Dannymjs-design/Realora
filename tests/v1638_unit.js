// 1.63.8 — the player-props watch on a signed-in tab (Sat Dec 12, ATL @ POR, NSH @ SEA, two college games): each defect found, with a check
// that fails on the build before the fix. Plain Node: node tests/v1638_unit.js (V1638_FILE=<an older script> to run the checks against it).
// The games and numbers below are made up, shaped like Real's feed and the games watched.
'use strict';
const path = require('path');
const { load } = require('./_script');
const FILE = process.env.V1638_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const L0 = (names, store = {}, opts = {}) => { try { return load(names, store, { file: FILE, ...opts }); } catch (e) { return { err: String(e).slice(0, 200) }; } };
const tryV = f => { try { return f(); } catch (e) { return { err: String(e).slice(0, 200) }; } };
const NM = { a: ['ATL', 'Hawks', 'Atlanta Hawks'], h: ['POR', 'Trail Blazers', 'Portland Trail Blazers'] };
const prop = (player, market, pick, line, x = {}) => ({ player, team: 'ATL', market, pick, line, confidence: 72, projection: 0.6, reason: 'r', ...x });

// 1 — one player, two name forms across readings: one card a line on the Live board
{
  const S = L0(['betKeyOf', 'lbQuestion', 'tagBets', 'cur']);
  const r = S.err ? { err: S.err } : tryV(() => {
    const pre = { pred: { player_props: [prop('J. Johnson', 'Made Threes', 'under', '1.5')], player_projections: [{ player: 'J. Johnson', team: 'ATL', stats: [] }] }, at: 1000, sport: 'nba', names: NM };
    const live = { pred: { player_props: [prop('Jalen Johnson', 'Made Threes', 'under', '1.5')], player_projections: [{ player: 'Jalen Johnson', team: 'ATL', stats: [] }] }, at: 2000, sport: 'nba', names: NM };
    S.tagBets(pre.pred, NM, 'nba'); S.tagBets(live.pred, NM, 'nba');
    Object.assign(S.cur, { key: 'nba:24225', preds: { pre, live }, liveBox: [] });
    const a = pre.pred.player_props[0], b = live.pred.player_props[0];
    return { ka: S.betKeyOf(a, true, false, NM, 'nba', 1000), kb: S.betKeyOf(b, true, false, NM, 'nba', 2000), qa: S.lbQuestion(a, true, false, pre), qb: S.lbQuestion(b, true, false, live) };
  });
  check('1: "J. Johnson Made Threes Under 1.5" (one reading) and "Jalen Johnson Made Threes Under 1.5" (another) are one bet and one board question — they were two cards', !!r && !r.err && r.ka === r.kb && r.qa === r.qb, r);
  const r2 = S.err ? { err: S.err } : tryV(() => {
    const A = { pred: { player_props: [prop('J. Williams', 'Points', 'under', '20.5')] }, at: 1000, sport: 'nba', names: NM };
    const B = { pred: { player_props: [prop('Jalen Williams', 'Points', 'under', '20.5')] }, at: 2000, sport: 'nba', names: NM };
    const C = { pred: { player_props: [prop('Jaylin Williams', 'Points', 'under', '20.5')] }, at: 3000, sport: 'nba', names: NM };
    for (const x of [A, B, C]) S.tagBets(x.pred, NM, 'nba');
    Object.assign(S.cur, { key: 'nba:9', preds: { pre: A, live: B, half: C }, liveBox: [] });
    return { a: S.betKeyOf(A.pred.player_props[0], true, false, NM, 'nba'), b: S.betKeyOf(B.pred.player_props[0], true, false, NM, 'nba'), c: S.betKeyOf(C.pred.player_props[0], true, false, NM, 'nba') };
  });
  check('…two full first names that fit the initial (Jalen and Jaylin Williams) are two players, and "J. Williams" is left to neither (a guard)', !!r2 && !r2.err && r2.b !== r2.c && r2.a !== r2.b && r2.a !== r2.c, r2);
  const r3 = S.err ? { err: S.err } : tryV(() => {
    const A = { pred: { player_props: [prop('D. Avdija', 'Points', 'under', '33.5', { team: 'POR' })] }, at: 1000, sport: 'nba', names: NM };
    S.tagBets(A.pred, NM, 'nba');
    Object.assign(S.cur, { key: 'nba:24225', preds: { pre: A }, liveBox: [{ teamId: 19, player: { firstName: 'Deni', lastName: 'Avdija' }, statValues: [] }] });
    const B = { player: 'Deni Avdija', team: 'POR', market: 'Points', pick: 'under', line: '33.5', confidence: 70 }; S.tagBets({ player_props: [B] }, NM, 'nba');
    return { a: S.betKeyOf(A.pred.player_props[0], true, false, NM, 'nba'), b: S.betKeyOf(B, true, false, NM, 'nba') };
  });
  check('…Real\'s box names him in full when no reading does ("D. Avdija" read as Deni Avdija\'s)', !!r3 && !r3.err && r3.a === r3.b, r3);
}

// 2 — a prop its own projection points away from is not let stand 15 points over what that projection gives it
{
  const S = L0(['checkProps', 'ownMark']); // (1.84.18, R-011 of the remaster, his "Yes to all eight", Dec 24 2026: the script marks a number its own price doesn't back and cuts it no more)
  const P = [{ player: 'Toumani Camara', market: 'Points', line: '12.5', pick: 'under', projection: 13, range_low: 8, range_high: 18, confidence: 58 },
    { player: 'Ja Morant', market: 'Rebounds', line: '2.5', pick: 'under', projection: 3, confidence: 60 },
    { player: 'Z', market: 'Points', line: '12.5', pick: 'under', projection: 12.6, range_low: 8, range_high: 17, confidence: 62 },
    { player: 'Y', market: 'Points', line: '12.5', pick: 'under', projection: 10, range_low: 6, range_high: 14, confidence: 70 }];
  const r = S.err ? { err: S.err } : tryV(() => { S.checkProps({ player_props: P }); return P.map(t => [t.confidence, S.ownMark.get(t)?.m ?? null]); });
  check('2: "Camara Points Under 12.5" (projected 13) at 58% and "Morant Rebounds Under 2.5" (projected 3) at 60% are marked with what their own projections give, under 55 — and keep Claude\'s number (they came down to it before 1.84.18)', !!r && !r.err && r[0][0] === 58 && r[0][1] < 55 && r[0][1] > 0 && r[1][0] === 60 && r[1][1] < 55 && r[1][1] > 0, r);
  check('…a whisker (12.6 against 12.5) and a projection on its own side are left alone (guards)', !!r && !r.err && r[2][0] === 62 && !r[2][1] && r[3][0] === 70 && !r[3][1], r);
}

// 3 — an under of a rung is written as its half line
{
  const S = L0(['tidyProps']);
  const P = [{ player: 'Ryan O\'Reilly', market: 'Shots on Goal', line: '4+', pick: 'under', confidence: 70, alt_line: 'Under 5+' }, { player: 'X', market: 'Assists', line: '3+', pick: 'over', confidence: 70 }];
  const r = S.err ? { err: S.err } : tryV(() => { S.tidyProps({ player_props: P }); return P.map(t => [t.line, t.alt_line || null]); });
  check('3: "Under 4+ Shots" reads "Under 3.5" (and its safer "Under 5+" "Under 4.5") — fewer than four is three or fewer', !!r && !r.err && r[0][0] === '3.5' && r[0][1] === 'Under 4.5', r);
  check('…an over of a rung keeps Real\'s own "3+" (a guard)', !!r && !r.err && r[1][0] === '3+', r);
}

// 4 — the Projections tab names who is playing without a row
{
  const S = L0(['notProjHtml', 'cur']);
  const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
  const r = S.err ? { err: S.err } : tryV(() => {
    Object.assign(S.cur, { liveBox: [
      { teamId: 3, player: { firstName: 'Corey', lastName: 'Kispert' }, statValues: sv({ min: 20, pts: 10 }) },
      { teamId: 19, player: { firstName: 'Micah', lastName: 'Potter' }, statValues: sv({ min: 5, pts: 3 }) },
      { teamId: 3, player: { firstName: 'Dyson', lastName: 'Daniels' }, statValues: sv({ min: 27, pts: 2 }) },
      { teamId: 3, player: { firstName: 'Bench', lastName: 'Guy' }, statValues: sv({ min: 0, pts: 0 }) }] });
    return S.notProjHtml([{ player: 'D. Daniels', team: 'ATL', stats: [] }], { final: false }, '');
  });
  check('4: Kispert (20 min) and Potter (5 min), in Real\'s box with no row, are named under the tables — they had no row and no word', typeof r === 'string' && /Corey Kispert \(20 min\)/.test(r) && /Micah Potter \(5 min\)/.test(r) && r.indexOf('Kispert') < r.indexOf('Potter'), r);
  check('…a projected player ("D. Daniels" for Dyson) and one who has not played are not named (guards)', typeof r === 'string' && !/Daniels/.test(r) && !/Bench Guy/.test(r), r);
}

// 5 — a board card showing its safer line says its Why was said of the reading's own line
{
  const S = L0(['lbRowHtml', 'cur', 'settings'], { settings: { minConf: 60 } });
  const r = S.err ? { err: S.err } : tryV(() => {
    Object.assign(S.cur, { key: 'nba:24225', sport: 'nba', preds: {}, liveBox: [], game: null });
    const t = { player: 'N. Alexander-Walker', team: 'ATL', market: 'Points', pick: 'under', line: '33.5', alt_line: 'Under 36.5', alt_confidence: 90, confidence: 75, reason: 'He has 23; 11 more would be needed to go past 33.5.', promoted: true };
    return S.lbRowHtml({ t, rec: { sport: 'nba', at: Date.now() - 600000, names: NM, pred: { player_props: [t] } }, isProp: true, alt: true, st: { p: 0.9, txt: 'has 22' }, pct: 90, c: 90, asRead: true, k: 'k', q: 'q' }, 0, NM);
  });
  check('5: "Alexander-Walker Points Under 36.5" (the safer line) — its Why ("…to go past 33.5") is marked as said of the reading\'s own line, Under 33.5', typeof r === 'string' && /of the reading's own line, Under 33\.5/.test(r), typeof r === 'string' ? r.slice(0, 300) : r);
}

console.log(`${n} checks, ${bad} wrong`);
if (bad) process.exitCode = 1;
