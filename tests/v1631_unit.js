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
// ── the soccer watch (a whole game simulated minute by minute) ──────────────────────────────────────────────────────────────────────
{
  const Y = load(['trackPick', 'cur', 'fracLeftRaw'], { settings: { minConf: 60, learn: true } }, { file: FILE });
  const names = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] };
  const pre = { sport: 'soccer', label: 'FUL @ TOT', names, kind: 'pre', frac: 1, fracRaw: 1, at: 1, live: null, pred: { projected_points: { away: 1.25, home: 1.55 }, team_picks: [], player_props: [] } };
  const half = { ...pre, kind: 'half', atHalf: true, frac: 0.5, fracRaw: 0.5, at: 2, live: { away: 0, home: 0 } };
  const g = (per, m, x, a, h, pn) => ({ id: 7, sport: 'soccer', status: 'inprogress', isClosed: false, period: per, periodName: pn || (per === 1 ? '1st Half' : '2nd Half'), timeRemainingMinutes: m, timeRemainingSeconds: x, awayTeamId: 13, homeTeamId: 11, awayTeamScore: a, homeTeamScore: h });
  const tp = (game, t) => { Object.assign(Y.cur, { data: half, preds: { pre, half }, sport: 'soccer', key: 'soccer:7', game, livePeriods: null }); try { return Y.trackPick({ ...t }, false, pre, game, []); } catch (e) { return { err: String(e) }; } };
  const H1D = { market: '1st Half Result', pick: 'Draw', team: 'game', counts: 'score' };
  check('1st half\'s added time: at 45:00 a 1st-half market is not settled yet (it was "won" with added time to play)', !tp(g(1, 45, 0, 0, 0), H1D)?.done, tp(g(1, 45, 0, 0, 0), H1D));
  check('…a goal at 45\'+2 counts in it — the 1st Half Draw is no "won" at 1-0', tp(g(1, 45, 2, 1, 0), H1D)?.done !== 'won', tp(g(1, 45, 2, 1, 0), H1D));
  check('…at Real\'s break it is over, at the score then (1-0: the 1st Half Draw lost)', tp(g(1, 45, 3, 1, 0, 'Halftime'), H1D)?.done === 'lost', tp(g(1, 45, 3, 1, 0, 'Halftime'), H1D));
  const fl = (per, m, x) => +(Y.fracLeftRaw(g(per, m, x, 0, 0), 'soccer') * 90).toFixed(2);
  const L = [fl(2, 85, 0), fl(2, 88, 0), fl(2, 90, 0), fl(2, 90, 2), fl(2, 90, 4), fl(2, 90, 9)];
  check('the time left runs down through the 2nd half\'s added time — never frozen (it sat at 2.7 minutes from 87\' to the whistle)', L.every((x, i) => i === 0 || x < L[i - 1] || x === 0.25) && L[2] > 2.7 && L[5] === 0.25 && new Set(L).size >= 5, L);
  const B2 = { market: 'Goal in Both Halves', pick: 'No', team: 'game' };
  check('both halves "No" at the break, 0-0: won then (it waited out the break)', tp(g(1, 45, 3, 0, 0, 'Halftime'), B2)?.done === 'won', tp(g(1, 45, 3, 0, 0, 'Halftime'), B2));
}
{
  const Z = load(['trackPick', 'cur'], { settings: { minConf: 60, learn: true } }, { file: FILE });
  const rec = { sport: 'soccer', label: 'FUL @ TOT', names: { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] }, frac: 1, fracRaw: 1, live: null, kind: 'pre', at: 1, pred: { projected_points: { away: 1.25, home: 1.55 }, team_picks: [], player_props: [] } };
  const game = { id: 7, sport: 'soccer', status: 'inprogress', isClosed: false, period: 1, periodName: '1st Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamId: 13, homeTeamId: 11, awayTeamScore: 0, homeTeamScore: 0 };
  const box = [{ teamId: 13, player: { firstName: 'Raul', lastName: 'Jimenez', displayName: 'Raul Jimenez' }, statValues: [{ label: 'min', value: 0 }, { label: 'chance', value: 0 }] }];
  Object.assign(Z.cur, { data: rec, preds: { pre: rec }, sport: 'soccer', key: 'soccer:7', game, liveBox: box });
  const base = { player: 'Raul Jimenez', team: 'FUL', market: 'Shots', line: '2.5', pick: 'under', projection: 2.6, confidence: 52, range_low: 0, range_high: 6, alt_line: 'Under 4.5', alt_confidence: 76, alt_auto: true };
  const m = Z.trackPick({ ...base }, true, rec, game, box), a = Z.trackPick({ ...base, promoted: true }, true, rec, game, box), on = x => x && x.nums ? +(x.nums.have + x.nums.more).toFixed(2) : null;
  check('a safer line the panel made follows the main line\'s projection — one number for one player ("2.594" beside "3.314")', on(m) != null && on(m) === on(a), [on(m), on(a)]);
}
{
  const src = require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
  let W = null; try { W = load(['heldWhy', 'pjTxt', 'pjSee', 'cur'], { settings: { minConf: 60 } }, { file: FILE }); } catch { W = null; }
  let hw = ''; try { hw = W.heldWhy({ market: 'Total Goals', pick: 'Under 4.5', confidence: 63, team: 'game', counts: 'score' }); } catch (e) { hw = String(e); }
  check('a total under 85% says so — not "held back — the other side of an earlier pick" with no earlier pick', /totals bar/.test(hw), hw);
  check('high / low only beside the newest reading\'s number, and always around the number shown', /if \(!n \|\| !n\.pj\) return ''/.test(src) && /hi: Math\.max\(h0\.hi, v\), lo: Math\.min\(h0\.lo, v\)/.test(src));
  check('"1 shot on target" (it said "1 shots on target"); a row kept twice says "Kept from" once', /"1 shot on target"/.test(src) && /replace\(\/\^\(\?:Kept from the/.test(src));
  check('the Winner tile after a drawn final: the named winner is marked lost (no mark before)', /return sd \? stateMark\(d && \(sd === 'a'\) === \(d > 0\) \? 'won' : 'lost'\) : ''/.test(src));
}

console.log(`\n${n} checks, ${bad} wrong`);
process.exitCode = bad ? 1 : 0;
