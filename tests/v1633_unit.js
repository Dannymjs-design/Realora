// 1.63.3 — the Friday game watch (Sevilla v Elche on Real, 0-0, followed through the panel by an agent): each defect it found, with a check
// that fails on 1.63.2. Plain Node: node tests/v1633_unit.js (V1633_FILE=<an older script> to run the checks against it).
'use strict';
const { load } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.V1633_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const L0 = (names, store = {}, opts = {}) => { try { return load(names, store, { file: FILE, ...opts }); } catch (e) { return { err: String(e) }; } };
const names = { a: ['ELC', 'Elche'], h: ['SEV', 'Sevilla'] };

// 1) the Winner tile named a draw no bet as a bare side
{
  const S = L0(['winnerShown', 'cur'], { settings: { minConf: 60, totalsHigh: false } }), R = L0(['winRowTxt']);
  const pred = { winner: { team: 'Sevilla', win_probability: 52 }, projected_points: { away: 0.9, home: 1.3 }, team_picks: [
    { market: 'Draw No Bet', pick: 'SEV', confidence: 65, team: 'h' },
    { market: 'Asian Handicap', pick: 'ELC +1.5', confidence: 80, team: 'a' }], player_props: [] };
  const rec = { at: Date.now(), kind: 'pre', sport: 'soccer', label: 'ELC @ SEV', names, frac: 1, fracRaw: 1, live: null, pred };
  const W = S.err ? null : S.winnerShown(rec);
  check('a draw no bet on the Winner tile and in the head says so — "SEV draw no bet 65%", never a bare "SEV 65%" beside "SEV to win: a coin flip"', !!W && W.kind === 'row' && W.txt === 'SEV draw no bet', W || S.err);
  const T = R.err ? null : R.winRowTxt;
  check('…a line with its number is shown as written ("ELC +1.5"), a double chance in words as written ("SEV or Draw")', !!T && T(pred.team_picks[1], names, 'soccer') === 'ELC +1.5' && T({ market: 'Double Chance', pick: 'SEV or Draw', confidence: 80 }, names, 'soccer') === 'SEV or Draw', T ? [T(pred.team_picks[1], names, 'soccer'), T({ market: 'Double Chance', pick: 'SEV or Draw', confidence: 80 }, names, 'soccer')] : R.err);
  check('…and a plain win is never touched ("SEV" on the moneyline stays "SEV")', !!T && T({ market: 'Moneyline', pick: 'SEV', confidence: 65 }, names, 'soccer') === 'SEV', T && T({ market: 'Moneyline', pick: 'SEV', confidence: 65 }, names, 'soccer'));
  check('…the Live view\'s Winner tile words come from the same place', /html: tileHtml\('Winner', `\$\{esc\(ky\(winRowTxt\(x\.t,/.test(SRC));
}

// 2) soccer's minute (it counts up) read as the time left: 40' was 6% of the game played, every 2nd-half minute 51%
{
  const S = L0(['periodSummary']);
  const periods = [{ label: '1st', awayTeamScore: 0, homeTeamScore: 0 }, { label: '2nd', awayTeamScore: 0, homeTeamScore: 0 }];
  const g = (period, min) => ({ status: 'inprogress', period, periodName: period === 1 ? '1st Half' : '2nd Half', timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date().toISOString() });
  const x = (p, m) => { try { return S.periodSummary({ gameBoxScore: { periods: periods.slice(0, p) } }, g(p, m), 'soccer').xNow; } catch (e) { return String(e); } };
  const a = S.err ? S.err : x(1, 40), b = S.err ? S.err : x(2, 70), c = S.err ? S.err : x(2, 60);
  check('soccer at 40\' of the 1st half: 44% of the game played (it read 6%)', Math.abs(a - 0.444) < 0.01, a);
  check('…at 60\' and 70\' of the 2nd: 67% and 78% (every 2nd-half minute read 51%)', Math.abs(c - 0.667) < 0.01 && Math.abs(b - 0.778) < 0.01, [c, b]);
  const D = L0(['periodSummary']), nba = D.err ? null : D.periodSummary({ gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 22 }, { label: '2nd', awayTeamScore: 10, homeTeamScore: 9 }] } }, { status: 'inprogress', period: 2, timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 30, homeTeamScore: 31 }, 'nba');
  check('…a clock that counts down is read as before (NBA 6:00 left in the 2nd: 37.5% played)', !!nba && Math.abs(nba.xNow - 0.375) < 0.001, nba && nba.xNow);
  check('a reading\'s saved share of the game takes Real\'s position only while it agrees with the clock (a 67\' reading was saved at half the game)', /fracLeft\(now, target\.sport, liveNow \? flowFresh\(data\.flow\?\.now, now, target\.sport\) : null\)/.test(SRC));
  check('…as does the briefing\'s minute-by-minute section ("THIS GAME so far", tonight against usual)', /const now = flowFresh\(d\.flow\.now, game, sport\), live = !!\(d\.live && now && now\.tl/.test(SRC));
}

// 3) a kept line dipped from 99% to 96% after each in-game reading, nothing happening
{
  const S = L0(['anchorLive']);
  const st = { p: 0.999, share: 0.4 }, t = { market: 'Total Goals', pick: 'Under 6.5', confidence: 95, own: 'carry', live0: 99.9, rechecked: true };
  const a = S.err ? null : S.anchorLive(st, t);
  check('a kept line (its number the tracker\'s own price, capped at 95) is not pulled to the cap: 99.9% stays 99.9%', !!a && Math.abs(a.p - 0.999) < 0.0005, a || S.err);
  const b = S.err ? null : S.anchorLive(st, { ...t, own: undefined, confidence: 90 });
  check('…a reading\'s own pick still carries its view (90% said where the arithmetic had 99.9%: pulled down)', !!b && b.p < 0.99, b);
}

console.log(`${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
