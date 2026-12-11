// 1.63.1 — the user: "one of the yes / no questions (game to draw) giv a 80% on no at 2-1 65' the game end in a tie". The 80% was fair
// (a draw from 2-1 with 25 minutes left is about one in five), but "Game to Draw" Yes / No and "FUL or TOT" (either side to win) were
// never followed live — the card held the reading's number and nothing settled them. They are the draw's own maths now (drawRoute).
// The fixtures are made up.   Run: node tests/v1631_unit.js   (V1631_FILE = an older copy runs it on one)
'use strict';
const { load } = require('./_script');
const FILE = process.env.V1631_FILE || undefined;
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${JSON.stringify(got)}`}`); };
let X = null; try { X = load(['trackPick', 'cur', 'fracLeftRaw', 'goalCurve', 'settings'], { settings: { minConf: 60 } }, { file: FILE }); } catch (e) { check('loads', false, String(e)); }
const F = require('./_sgp_fx')(X, 60);
const at = (fl, a, h, fin = false) => {
  const pre = F.moment(F.FX.soccer(), null), m = F.moment(F.FX.soccer(), fl), rec = { ...pre.rec, at: 1700000000000, kind: 'pre' }; F.lend(X, m);
  Object.assign(m.game, { awayTeamScore: a, homeTeamScore: h }, fin ? { status: 'closed', isClosed: true, period: 2, timeRemainingMinutes: 0, timeRemainingSeconds: 0 } : {});
  Object.assign(X.cur, { data: rec, preds: { pre: rec }, game: m.game, sport: 'soccer', key: 'soccer:7' });
  return (mk, pk, extra = {}) => { try { return X.trackPick({ market: mk, pick: pk, confidence: 80, reason: '', ...extra }, false, rec, m.game, null); } catch (e) { return { err: String(e) }; } };
};
const P = st => (st && Number.isFinite(st.p) ? Math.round(st.p * 100) : null);
{
  const T = at(25 / 90, 2, 1), dr = P(T('Match Result', 'Draw')), no = T('Game to Draw', 'No'), yes = T('Draw', 'Yes');
  check('2-1 at 65\': "Game to Draw — No" is followed live, the draw\'s chance the other way round (≈ 80%, the number the user saw)', P(no) != null && Math.abs(P(no) - (100 - dr)) <= 1 && P(no) >= 75 && P(no) <= 90, { no: P(no), draw: dr });
  check('…"Draw — Yes" is the draw\'s own chance', P(yes) === dr, { yes: P(yes), draw: dr });
  check('…"FUL or TOT" (either side to win) is "no draw"', P(T('Double Chance', 'FUL or TOT')) === P(no), P(T('Double Chance', 'FUL or TOT')));
  check('…a side "or Draw" is left as it was', P(T('Double Chance', 'FUL or Draw')) >= 90, P(T('Double Chance', 'FUL or Draw')));
}
{
  const T = at(25 / 90, 2, 2);
  check('2-2 at 65\': "Game to Draw — No" falls under half (it was frozen at the reading\'s number)', P(T('Game to Draw', 'No')) != null && P(T('Game to Draw', 'No')) < 50, P(T('Game to Draw', 'No')));
}
{
  const T = at(0, 2, 2, true), U = at(0, 2, 1, true);
  check('final 2-2: "Game to Draw — No" lost, "Yes" won', T('Game to Draw', 'No')?.done === 'lost' && T('Game to Draw', 'Yes')?.done === 'won', [T('Game to Draw', 'No'), T('Game to Draw', 'Yes')]);
  check('final 2-1: "No" won, "FUL or TOT" won', U('Game to Draw', 'No')?.done === 'won' && U('Double Chance', 'FUL or TOT')?.done === 'won', [U('Game to Draw', 'No'), U('Double Chance', 'FUL or TOT')]);
}
{
  const T = at(25 / 90, 1, 0);
  check('a 1st-half draw asked yes / no is the 1st half\'s (1-0 at the break: "No" won)', T('1st Half - Draw', 'No')?.done === 'won', T('1st Half - Draw', 'No'));
  check('never draw no bet, a handicap, a margin or a 2nd half\'s own result', ['Draw No Bet', 'Asian Handicap Draw', 'Winning Margin Draw', '2nd Half Draw'].every(mk => { const s = T(mk, 'No'); return !s || !/no draw/.test(s.txt || ''); }));
}
console.log(`\n${n} checks, ${bad} wrong`);
process.exitCode = bad ? 1 : 0;
