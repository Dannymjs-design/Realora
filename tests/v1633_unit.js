// 1.63.3 — the Friday game watch (Sevilla v Elche on Real, 0-0, followed through the panel by an agent): each defect it found, with a check
// that fails on 1.63.2. Plain Node: node tests/v1633_unit.js (V1633_FILE=<an older script> to run the checks against it).
'use strict';
process.env.TZ = 'America/Los_Angeles'; // (the learning-mode check below: a computer west of the US East)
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

// ===================================================================== tennis: a Next Gen match watched (J. Schwaerzler v D. Blanch, best of
// five sets to 4, a tiebreak at 3-3, no-ad games). Real marks it tournamentLevel 'atp_next_generation', leaves isWinner false on every set,
// lists Game plays but no Set plays, can send a tiebreak as an ordinary game, and leaves each game's last point out of its `points`.
// The match below is made up, shaped like Real's feed: sets 1-4, 4-2, 3-4 (5-7, sent as an ordinary game), 2-4 — the home player 3-1.
const TA = 9100001, TH = 9100002, FA = 81, FH = 82; // (the two players, the two flags)
const TN = { a: ['J. Away', 'Joe Away'], h: ['D. Home', 'Dan Home'] };
const ngAi = (A, H, x = {}) => ({ bestOf: x.bo || 5, tournamentLevel: x.level || 'atp_next_generation', tournamentName: x.tname || 'Next Gen ATP Finals', winnerQualifier: x.w || null,
  awayScoreInfo: { setScores: A.map(([g, tb], k) => ({ games: g, isWinner: !!(x.flags && x.flags[k]), tiebreak: tb ?? null })), gameScore: x.pa ?? null, isServing: false },
  homeScoreInfo: { setScores: H.map(([g, tb]) => ({ games: g, isWinner: false, tiebreak: tb ?? null })), gameScore: x.ph ?? null, isServing: false } });
const ngGame = (A, H, x = {}) => ({ id: x.id || 777001, sport: 'tennis', status: x.status || 'final', period: x.period || A.length, periodName: `Set ${x.period || A.length}`, timeRemainingMinutes: 0, timeRemainingSeconds: 0,
  awayTeamId: FA, homeTeamId: FH, awayPlayerId: TA, homePlayerId: TH, awayTeam: { id: FA, key: 'AUT', name: 'Austria' }, homeTeam: { id: FH, key: 'USA', name: 'USA' },
  awayPlayer: { id: TA, firstName: 'Joe', lastName: 'Away', displayName: 'J. Away' }, homePlayer: { id: TH, firstName: 'Dan', lastName: 'Home', displayName: 'D. Home' },
  awayTeamScore: x.sa ?? null, homeTeamScore: x.sh ?? null, dateTime: '2026-12-11T20:10:00.000Z', additionalInfo: ngAi(A, H, x) });
const PT = [0, 15, 30, 40];
/** Game plays from games: [server 'away'|'home', 'SSRS…'] (S the server wins the point, R the receiver, A an ace, D a double fault) — no-ad or
 *  ad by `noAd`; a tiebreak: ['T', first server, 'ahha…' (who won each point)], sent as Real sent it, isTiebreak false. */
function ngPlays(sets, noAd = true) {
  const plays = []; let seq = 100, id = 1;
  sets.forEach((games, si) => {
    let ga = 0, gh = 0, gn = 0;
    for (const gm of games) {
      gn++; const tb = gm[0] === 'T', srv = tb ? gm[1] : gm[0], rcv = srv === 'away' ? 'home' : 'away', pts = []; let aces = 0, dfs = 0, wq = null;
      if (tb) {
        let a = 0, h = 0; const seqW = gm[2];
        [...seqW].forEach((c, k) => { const w = c === 'a' ? 'away' : 'home', s = Math.floor((k + 1) / 2) % 2 ? rcv : srv; if (w === 'away') a++; else h++; pts.push({ server: s, winner: w, awayScore: a, homeScore: h, isAce: false, isDoubleFault: false, firstServeFault: false }); });
        wq = a > h ? 'away' : 'home';
      } else {
        let s = 0, r = 0;
        for (const c of gm[1]) {
          const sw = c === 'S' || c === 'A'; if (sw) s++; else r++; if (c === 'A') aces++; if (c === 'D') dfs++;
          const vs = v => PT[Math.min(v, 3)], ad = !noAd && s >= 3 && r >= 3 && s !== r, sv = ad ? (s > r ? 50 : 40) : vs(s), rv = ad ? (r > s ? 50 : 40) : vs(r);
          pts.push({ server: srv, winner: sw ? srv : rcv, awayScore: srv === 'away' ? sv : rv, homeScore: srv === 'away' ? rv : sv, isAce: c === 'A', isDoubleFault: c === 'D', firstServeFault: c === 'D' });
          if ((noAd && (s === 4 || r === 4) && !(s === 4 && r === 4)) || (!noAd && (s >= 4 || r >= 4) && Math.abs(s - r) >= 2)) { wq = s > r ? srv : rcv; break; }
          if (noAd && s === 3 && r === 3) continue;
        }
      }
      if (wq === 'away') ga++; else gh++;
      pts.pop(); // (Real leaves the game's last point out)
      plays.push({ id: id++, type: 'Game', sequence: seq++, period: si + 1, additionalInfo: { server: srv, winnerQualifier: wq, isBreak: !tb && wq !== srv, isTiebreak: false, setNumber: si + 1, gameNumber: gn, gamesAway: ga, gamesHome: gh, aceCount: aces, doubleFaultCount: dfs, points: pts } });
    }
  });
  return plays;
}
const H4 = s => [s, 'SSSS'];
const NG_SETS = [
  [['away', 'ASSS'], ['home', 'SSRSS'], ['away', 'SSSRRRR'], H4('home'), ['away', 'RRRD']],             // 1-4: the away player broken at the deciding point (40-40) and by a double fault
  [['home', 'RRRR'], H4('away'), H4('home'), H4('away'), H4('home'), ['away', 'SSSA']],                  // 4-2: the home player broken once; an ace on the last point
  [H4('home'), H4('away'), H4('home'), H4('away'), H4('home'), H4('away'), ['T', 'home', 'haahhaahhahh']], // 3-4: a tiebreak 5-7, sent as an ordinary game
  [['away', 'RRRR'], H4('home'), H4('away'), H4('home'), H4('away'), H4('home')]];                        // 2-4
const NG_FEED = { game: ngGame([[1], [4], [3, 5], [2]], [[4], [2], [4, 7], [4]], { w: 'home', sa: 1, sh: 3 }), plays: ngPlays(NG_SETS) };
{
  const T = L0(['tnSetOver', 'tnSets', 'tnWinner', 'endedEarly', 'tnState', 'setDist', 'matchDist', 'playerSides']), TF = L0(['tnFmt']); // (tnFmt apart: the rest are 1.63.2's own, so a 6-game check runs on it too)
  const F0 = TF.err ? null : TF.tnFmt(NG_FEED.game), F6 = TF.err ? null : TF.tnFmt({ additionalInfo: { tournamentLevel: 'atp_1000' } }), F = F0 || { to: 4, tbAt: 3, noAd: true };
  check('D1 a Next Gen match is read as sets to 4, a tiebreak at 3-3, no-ad (tnFmt); any other as sets to 6', !!F0 && F0.to === 4 && F0.tbAt === 3 && F0.noAd === true && F6.to === 6 && F6.tbAt === 6 && !F6.noAd, TF.err || [F0, F6]);
  const ov = T.err ? null : [[4, 2, F], [4, 3, F], [3, 3, F], [4, 1, undefined], [6, 4, undefined], [7, 6, undefined], [7, 5, undefined], [6, 5, undefined]].map(([a, b, f]) => T.tnSetOver(a, b, f));
  check('…a set is over at 4-2 and 4-3 in Next Gen (not at 3-3)', !!ov && ov.slice(0, 3).join() === 'true,true,false', ov || T.err);
  check('…sets to 6 as before: 4-1 not over, 6-4 / 7-6 / 7-5 over, 6-5 not', !!ov && ov.slice(3).join() === 'false,true,true,true,false', ov || T.err);
  const sd = T.err ? null : T.setDist(0.8, 0.8, 0.5, 'A', 0, 0, F), sd6 = T.err ? null : T.setDist(0.8, 0.8, 0.5, 'A', 0, 0);
  const gmax = d => Math.max(...d.map(e => e[1])), tbAt = d => d.filter(e => e[3]).map(e => e[1]);
  check('…the set maths: a Next Gen set runs at most 7 games, its tiebreak at 3-3', !!sd && gmax(sd) === 7 && tbAt(sd).every(g => g === 7), sd ? gmax(sd) : T.err);
  check('…a set to 6 as before: at most 13 games, its tiebreak at 6-6', !!sd6 && gmax(sd6) === 13 && tbAt(sd6).every(g => g === 13), sd6 ? gmax(sd6) : T.err);
  const m = T.err ? null : T.matchDist(0.8, 0.8, 0.64, 0.64, 5, null, F), m6 = T.err ? null : T.matchDist(0.8, 0.8, 0.64, 0.64, 5);
  check('…a best of five to 4 averages ~20-30 games, not the 35+ of sets to 6', !!m && m.mean > 18 && m.mean < 30 && m6.mean > 35, m ? [m.mean, m6.mean] : T.err);
  const x = T.err ? null : T.playerSides(NG_FEED.game), sets = T.err ? null : T.tnSets(x, TH);
  check('D2 Real flags no set: each set goes to the one with more games once it is over by the format (the home player won sets 1, 3, 4)', !!sets && sets.map(z => z.won).join() === 'true,false,true,true', sets || T.err);
  const live = T.err ? null : T.tnState(ngGame([[1], [1]], [[4], [0]], { status: 'inprogress', period: 2, sa: 0, sh: 1 }));
  check('…and live: 1-4 in set 1 is a set won (sets 0-1), the 2nd being played at 1-0 (1.63.2: no set won, 1-4 the games being played)', !!live && live.sa === 0 && live.sb === 1 && live.ga === 1 && live.gb === 0, live || T.err);
  check('D3 a Next Gen match won 3-1 is no retirement (it read "he retired from it — an injury signal")', !T.err && T.endedEarly(x) === false && T.tnWinner(x) === 'home', T.err || [T.endedEarly(x), T.tnWinner(x)]);
  const x6 = T.err ? null : T.playerSides(ngGame([[6], [3]], [[4], [2]], { level: 'atp_250', tname: 'Some Open', bo: 3, w: 'away', flags: [true] }));
  check('…sets to 6 as before: 6-4, 3-2 with the winner flagged on set 1 only is a retirement', !T.err && T.endedEarly(x6) === true, T.err || T.endedEarly(x6));
  // D14 — Real's set scores lag its plays: the game says sets 1-1 in Set 3, set 2 still 3-2 in the scores; the newest Game play has set 2 at 4-2
  const lag = T.err ? null : T.tnState(ngGame([[1], [3], [0]], [[4], [2], [0]], { status: 'inprogress', period: 3, sa: 1, sh: 1 }), [2, 4, 2]);
  check('D14 set scores behind the plays: the newest Game play (set 2 at 4-2) finishes set 2 — sets 1-1, 11 games in the finished sets', !!lag && lag.sa === 1 && lag.sb === 1 && lag.done === 11 && lag.ga === 0 && lag.gb === 0, lag || T.err);
  const lag2 = T.err ? null : T.tnState(ngGame([[1], [3]], [[4], [2]], { status: 'inprogress', period: 3, sa: 1, sh: 1 }));
  check('…with no play to say so, the match\'s own sets (1-1, Set 3) finish it for the side the count is short for', !!lag2 && lag2.sa === 1 && lag2.sb === 1 && lag2.ga === 0 && lag2.gb === 0, lag2 || T.err);
}
{
  const T = L0(['tennisSummary', 'tnWhole', 'tnPWhole', 'tnGames', 'finalFacts', 'readTruth', 'finalBrief', 'playerSides', 'diag']);
  const tn = T.err ? null : T.tennisSummary(NG_FEED);
  const S = tn && tn.S, P = tn && tn.P;
  check('D4 each game\'s last point is counted (Real leaves it out): the away player\'s aces 2 and double faults 1 — the games\' own counts', !!S && S.away.ace === 2 && S.away.df === 1, S || T.err);
  check('…under no-ad 40-40 is a break point: the away player faced 3 (40-40, 0-40, 0-40) and saved none — 3 breaks, 3 converted', !!S && S.away.bpf === 3 && S.away.bps === 0 && S.away.sg - S.away.held === 3, S && [S.away.bpf, S.away.bps, S.away.sg, S.away.held]);
  check('…every point from the Game plays (P): breaks of each serve equal the break points converted (3 and 1)', !!P && P.away.sg - P.away.held === 3 && P.away.bpf - P.away.bps === 3 && P.home.sg - P.home.held === 1 && P.home.bpf - P.home.bps === 1, P || (tn && 'no P'));
  check('D6 the tiebreak sent as an ordinary game ("Hold", 11 points at 1, 2, 3…) is no service game: 12 and 11 service games, its 12 points tiebreak points', !!S && S.away.sg === 12 && S.home.sg === 11 && !!P && P.away.tbp + P.home.tbp === 12, S && [S.away.sg, S.home.sg, P && P.away.tbp + P.home.tbp]);
  const TT = L0(['tnTbGame']), pts = v => v.map(([a, h]) => ({ awayScore: a, homeScore: h }));
  const tg = TT.err ? null : [TT.tnTbGame({ isTiebreak: false, points: pts([[0, 1], [1, 1], [2, 1], [2, 2], [3, 2], [4, 2], [5, 2], [5, 3], [5, 4], [5, 5], [5, 6]]) }), TT.tnTbGame({ isTiebreak: false, points: pts([[15, 0], [30, 0], [40, 0], [40, 15]]) }), TT.tnTbGame({ isTiebreak: false, points: pts([[1, 0], [2, 0], [3, 0]]) })];
  check('…without its set score too: points at 5, 6 (a tiebreak\'s) make it one; 15 / 30 / 40 — or a short count — do not', !!tg && tg.join() === 'true,false,false', tg || TT.err);
  check('D5 no Set plays: the sets from the match score — 1-4, 4-2, 3-4 (tiebreak), 2-4 — and every game is there (tnWhole)', !!tn && JSON.stringify(tn.sets.map(r => r.slice(0, 4))) === '[[1,1,4,0],[2,4,2,0],[3,3,4,1],[4,2,4,0]]' && T.tnWhole(tn) && T.tnPWhole(tn), tn && [tn.sets, tn.games]);
  const TO = L0(['tnOld']), old = TO.err ? null : [TO.tnOld({ pv: 1, sets: [], games: 24 }), TO.tnOld({ pv: 1, sets: [[1, 6, 4, 0, '']], games: 3 }), TO.tnOld(tn || {})];
  check('…a summary saved before this with no sets (a Next Gen match then) is read once more; one with sets, or saved now, is not', !!old && old.join() === 'true,false,false', old || TO.err);
  const items = T.err ? [] : Object.values(T.diag.items).map(i => i.kind);
  check('D16 the problem log says "A tennis feed had no Set plays"', items.includes('A tennis feed had no Set plays'), items);
  const T2 = L0(['tennisSummary', 'diag']), bad = { game: ngGame([[6], [1]], [[4], [4]], { w: 'home', sa: 1, sh: 1 }), plays: ngPlays([[H4('away')], [H4('home')]]) };
  if (!T2.err) T2.tennisSummary(bad);
  const it2 = T2.err ? [] : Object.values(T2.diag.items).map(i => i.kind);
  check('…and "Tennis set scores don\'t fit the format" for a Next Gen set read 6-4', it2.includes('Tennis set scores don\'t fit the format'), it2);
  const g = T.err ? null : T.playerSides(NG_FEED.game), F = T.err ? null : T.finalFacts('tennis', g, {}, TN, null);
  check('D7 the final facts mark the 3rd set\'s tiebreak from Real\'s tiebreak points (no summary: it said none)', !!F && JSON.stringify(F.sets) === '[[1,4,false],[4,2,false],[3,4,true],[2,4,false]]', F && F.sets);
  const tr = T.err ? null : T.readTruth('A tiebreak in the match', 'tennis', F, null, null);
  check('…so "a tiebreak in the match" grades YES (it graded NO with the match\'s tiebreaks played)', tr === true, tr);
  const F2 = T.err ? null : T.finalFacts('tennis', T.playerSides(ngGame([[1], [3]], [[4], [4]], { w: 'home', bo: 3 })), {}, TN, null);
  check('…and a 4-3 Next Gen set with no tiebreak points from Real is a tiebreak too (the 7-6 rule read it as none)', !!F2 && T.readTruth('A tiebreak in the match', 'tennis', F2, null, null) === true, F2 && F2.sets);
  const g6 = { ...ngGame([[7], [6]], [[6], [4]], { level: 'atp_250', tname: 'Some Open', bo: 3, w: 'away' }) }, F6 = T.err ? null : T.finalFacts('tennis', T.playerSides(g6), {}, TN, null);
  check('…sets to 6 as before: a 7-6 set is a tiebreak, 6-4 is not', !!F6 && JSON.stringify(F6.sets) === '[[7,6,true],[6,4,false]]' && T.readTruth('A tiebreak in the match', 'tennis', F6, null, null) === true, F6 && F6.sets);
  const fb = T.err ? '' : T.finalBrief(g, {}, 'tennis', TN, tn);
  check('D5 the review\'s final numbers: the sets with their tiebreaks ("3-4 (5-7)") and each player\'s match numbers', /Sets \(J\. Away first\): 1-4, 4-2, 3-4 \(5-7\), 2-4/.test(fb) && /Match numbers: J\. Away — aces 2, double faults 1, breaks of serve 1 · D\. Home — aces 0, double faults 0, breaks of serve 3/.test(fb), fb);
  const st6 = { game: { ...ngGame([[0]], [[0]], { level: 'atp_250', tname: 'Some Open', bo: 3, status: 'inprogress', period: 1, sa: 0, sh: 0 }) }, plays: ngPlays([[['away', 'SSSRRRRR']]], false) }, t6 = T.err ? null : T.tennisSummary(st6);
  check('…sets to 6 keep advantage scoring: 40-40 is no break point, the receiver\'s advantage is (1 faced, the break)', !!t6 && t6.S.away.bpf === 1 && t6.S.away.bps === 0 && t6.S.away.held === 0, t6 && t6.S.away);
}
{
  const T = L0(['tennisModel', 'tennisSummary', 'playerSides']);
  const past = T.err ? null : T.tennisSummary(NG_FEED);
  // the model needs TN_MODEL_MIN (40) service games a player: four such matches (10–11 each) — read point by point from their Game plays now
  const tns = {}; if (past) for (let k = 0; k < 4; k++) { tns[500 + k] = { ...past, a: TA, h: TH }; }
  const tonight = T.err ? null : T.playerSides(ngGame([[0]], [[0]], { status: 'scheduled', period: 1, id: 777009 }));
  const txt = T.err ? '' : T.tennisModel({ teamIds: [TA, TH], extra: { tennis: tns }, teamData: [], live: false }, tonight, id => (id === TA ? 'J. Away' : 'D. Home')) || '';
  check('D5 the SETS & TOTAL GAMES MODEL is made from Next Gen matches read point by point from their Game plays (no Set plays), sets to 4', /wins a set/.test(txt) && /sets to 4 with a tiebreak at 3-3, no-ad/.test(txt), txt.slice(0, 400) || T.err);
}
{
  const T = L0(['pickSide', 'whoSide', 'flipCheck']);
  const k = (mk, pk, tm) => { try { const x = T.pickSide({ market: mk, pick: pk, team: tm }, false, false, TN, 'tennis'); return x ? `${x.key}:${x.dir}` : null; } catch (e) { return String(e); } };
  const got = T.err ? null : [k('Moneyline', 'D. Home', 'h'), k('J. Away to Win a Set', 'Yes', 'a'), k('Set 2 Winner', 'J. Away', 'a'), k('Set Betting', 'D. Home 3-1', 'h'), k('Games Handicap', 'D. Home -2.5', 'h'), k('Correct Score', 'D. Home 3-1', 'h'), k('Total Sets', 'Over 3.5'), k('Total Games', 'Under 24.5')];
  check('D9 tennis: "to win a set", set betting, a games handicap, a correct score have no who-wins key; "Set 2 Winner" is set 2\'s; total sets ≠ total games', !!got && got.join() === 'result|game:h,,result|set 2:a,,,,total sets|game|game:over,total games|game|game:under', got || T.err);
  const ear = [{ slot: 'pre', rec: { at: 1, sport: 'tennis', names: TN, label: 'J. Away vs D. Home', pred: { team_picks: [{ market: 'J. Away to Win a Set', pick: 'Yes', confidence: 80, team: 'a', reason: '' }], player_props: [] } } }];
  const pred = { team_picks: [{ market: 'Moneyline', pick: 'D. Home', confidence: 66, team: 'h', reason: '' }], player_props: [] };
  let fl = null; try { if (!T.err) { T.flipCheck(pred, ear, () => 70, TN, 'tennis', null); fl = pred.team_picks[0].flip || 'none'; } } catch (e) { fl = String(e); }
  check('…so the moneyline on the home player at 66% is no "other side" of an earlier "J. Away to Win a Set: Yes" (flipCheck left it out)', fl === 'none', fl || T.err);
}
{
  const T = L0(['scoreDecided', 'dropSettled']);
  const g = (A, H, sa, sh, per, x = {}) => ({ ...ngGame(A, H, { status: 'inprogress', period: per, sa, sh, ...x }), awayTeamId: TA, homeTeamId: TH, sidesArePlayers: true });
  const sd = (t, gm) => { try { return T.scoreDecided(t, t.pick, gm, TN, 'tennis'); } catch (e) { return String(e); } };
  const g1 = g([[1], [0]], [[4], [0]], 0, 1, 2), g2 = g([[1], [4], [3]], [[4], [2], [3]], 1, 1, 3), g3 = g([[1], [4], [3], [3]], [[4], [2], [4, 7], [1]], 1, 2, 4);
  const got = T.err ? null : [
    sd({ market: 'D. Home to Win a Set', pick: 'Yes', team: 'h' }, g1), sd({ market: 'J. Away to Win a Set', pick: 'Yes', team: 'a' }, g1),
    sd({ market: 'Set 1 Winner', pick: 'J. Away', team: 'a' }, g1), sd({ market: '1st Set Total Games', pick: 'Under 5.5', team: 'game' }, g1), sd({ market: 'Set 2 Winner', pick: 'J. Away', team: 'a' }, g1),
    sd({ market: 'Total Sets', pick: 'Over 3.5', team: 'game' }, g2), sd({ market: 'Total Sets', pick: 'Under 3.5', team: 'game' }, g2),
    sd({ market: 'Tiebreak in Match', pick: 'Yes', team: 'game' }, g2), sd({ market: 'Tiebreak in Match', pick: 'No', team: 'game' }, g3),
    sd({ market: 'Total Games', pick: 'Over 20.5', team: 'game' }, g3), sd({ market: 'Total Games', pick: 'Over 3.5', team: 'game' }, g1)];
  check('D10 tennis lines the set score has settled: to win a set (won / open), Set 1 Winner and its games after set 1, set 2 still open', !!got && got.slice(0, 5).join() === 'won,,lost,won,', got || T.err);
  check('…total sets at 1-1 in a best of five (at least 4 sets: Over 3.5 won, Under 3.5 lost), a tiebreak in the match once one is under way at 3-3 (won) or played (No lost)', !!got && got.slice(5, 9).join() === 'won,lost,won,lost', got && got.slice(5, 9));
  check('…the match\'s total games by its games (22 played: Over 20.5 won) — never by the sets (2 sets read as 2 games)', !!got && got[9] === 'won' && got[10] === 'won', got && got.slice(9));
  const p = { team_picks: [{ market: 'Set 1 Winner', pick: 'J. Away', team: 'a', confidence: 70 }, { market: 'Moneyline', pick: 'D. Home', team: 'h', confidence: 70 }], player_props: [] };
  if (!T.err) try { T.dropSettled(p, g1, TN, 'tennis'); } catch { /* counted below */ }
  check('…and dropSettled takes a settled set winner out of an in-game reading (the moneyline stays)', p.team_picks.length === 1 && p.team_picks[0].market === 'Moneyline', p.team_picks.map(t => t.market));
  check('…the earlier picks of a one-on-one sport never say "tracked live" (the tracker doesn\'t follow them)', /\$\{fin \|\| INDIVIDUAL\.has\(r\?\.sport \|\| cur\.sport\) \? '' : ' · tracked live'\}/.test(SRC));
}
{
  const T = L0(['tnLiveTxt', 'tnAtOf', 'tnAtTxt', 'readMoment', 'readSettledAt']);
  const g = ngGame([[1], [3]], [[4], [1]], { status: 'inprogress', period: 2, sa: 0, sh: 1, pa: '30', ph: '15' });
  const tx = T.err ? null : T.tnLiveTxt(g), at = T.err ? null : T.tnAtOf(g);
  check('D11 a live tennis match is told by its set\'s games and points ("games 3-1 · 30-15"), never a clock', tx === 'games 3-1 · 30-15' && !!at && T.tnAtTxt({ tn: at }) === 'games 3-1 (30-15)', tx || T.err);
  check('…the reading\'s moment keeps no clock for tennis, and its "Made at" line and the review say the games', /sport !== 'soccer' && sport !== 'tennis' \?/.test(SRC) && /\$\{r\.live\.tn \? ', ' \+ esc\(tnAtTxt\(r\.live\)\) : ''\}/.test(SRC) && /\$\{lv\.tn \? ', ' \+ tnAtTxt\(lv\) : ''\}/.test(SRC));
  check('…the briefing\'s LIVE NOW for tennis: the sets and games, no "clock 0:00", no empty "By period:", plays tagged by set and games', /# LIVE NOW — \$\{tk\(game\.awayTeamId\)\} \$\{game\.awayTeamScore \?\? '-'\} - \$\{game\.homeTeamScore \?\? '-'\} \$\{tk\(game\.homeTeamId\)\} in sets/.test(SRC) && /\[Set \$\{ai\.setNumber \?\? p\.period\}/.test(SRC));
  const M = T.err ? null : T.readMoment({ live: { away: 0, home: 1, pnum: 2, tn: at } }, 'tennis');
  const rs = k => T.readSettledAt(k, 'tennis', M, null);
  check('…and an in-game reading\'s yes / no reads are left out only when the sets then had settled them (1st set over: yes; a deciding set at 0-1: no)', !!M && rs('J. Away to win the first set') === true && rs('A deciding set') === false && rs('A tiebreak in the match') === false, M ? [rs('J. Away to win the first set'), rs('A deciding set'), rs('A tiebreak in the match')] : T.err);
}
{
  const T = L0(['pastHalfway']);
  const g = (bo, per) => ({ sport: 'tennis', status: 'inprogress', period: per, periodName: `Set ${per}`, additionalInfo: { bestOf: bo } });
  const got = T.err ? null : [T.pastHalfway(g(5, 2)), T.pastHalfway(g(5, 3)), T.pastHalfway(g(3, 2)), T.pastHalfway(g(3, 1))];
  check('D12 the midgame look in a best of five comes with set 3, not set 2 (best of three: set 2, as before)', !!got && got.join() === 'false,true,true,false', got || T.err);
}
{
  const T = L0(['tnUnit', 'scalpCold']);
  const u = T.err ? null : [T.tnUnit('Total', 'Total Sets', 'Over 3.5', 'tennis'), T.tnUnit('Total', 'Match Total Games', 'Under 24.5', 'tennis'), T.tnUnit('Total', 'Total Points', 'Over 210.5', 'nba')];
  check('D13 the Total tile says what a tennis total counts ("Over 3.5 sets", "Under 24.5 games"; basketball\'s untouched)', !!u && u.join() === 'Over 3.5 sets,Under 24.5 games,Over 210.5', u || T.err);
  check('…the Total tile takes the match\'s total games before the total sets', /tile\('Total', \(tnGamesTotAny = /.test(SRC));
  check('…"Wait for the drop" names a strikeout run for baseball only, and Real\'s line read in play only for sports it is read for', !T.err && /strikeout/.test(T.scalpCold('mlb')) && !/strikeout/.test(T.scalpCold('tennis')) && !/strikeout/.test(T.scalpCold('nba')) && /INDIVIDUAL\.has\(cur\.sport \|\| cur\.data\?\.sport \|\| ''\) \? ''/.test(SRC), T.err);
  check('…the coin-flip watch says no "halftime" for tennis, and a one-on-one sport\'s recent results read "vs", never "@"', /\$\{hv \? 'Halftime' : 'Midgame'\} watch/.test(SRC) && /\$\{home \|\| solo \? 'vs' : '@'\}/.test(SRC));
}
{
  check('D8 tennis KEY PLAYERS: only the match\'s two players (Real\'s list holds every player of both flags — 18 more game logs read)', /const allPlayers = whoIs \? \[game\.awayTeamId, game\.homeTeamId\]\.map\(/.test(SRC));
  check('D15 the games list: a game Real still says is scheduled is under "next", whatever its start said', /else if \(gm && GL_NOT_YET\.test\(String\(gm\.status \|\| ''\)\)\) sec = 'next';/.test(SRC) && /const GL_NOT_YET = \/\^\(scheduled\|/.test(SRC));
}

// learning mode west of the US East (found by GitHub's run of v149_unit after 6 PM Eastern): the evening's games Real files under tomorrow
{
  const S = L0(['learnDays']), t = Date.UTC(2026, 11, 12, 1, 30); // 5:30 PM in California, 8:30 PM in the US East
  const d = S.err ? S.err : S.learnDays(t);
  check('learning mode reads every Eastern day list your own day overlaps — at 5:30 PM in California, tomorrow\'s too (a 9 PM game there is filed under it)', Array.isArray(d) && d.join() === '2026-12-11,2026-12-12', d);
  const e = S.err ? null : S.learnDays(Date.UTC(2026, 11, 11, 17, 0));
  check('…and never a past day\'s list (9 AM in California: today\'s and tomorrow\'s Eastern lists, the day before none)', Array.isArray(e) && !e.includes('2026-12-10'), e);
  check('…the plan reads them', /days = learnDays\(now\), day0 = localDay\(now\)/.test(SRC));
}

// the review of 1.63.3's tennis settling (each failed on its first build)
{
  const S = L0(['scoreDecided', 'tnState', 'tnLastPoint']);
  const nm = { a: ['C. Alcaraz', 'Carlos Alcaraz'], h: ['J. Sinner', 'Jannik Sinner'] };
  const g = (A, H, x = {}) => ({ id: 1, sport: 'tennis', status: x.status || 'inprogress', period: x.period || A.length, periodName: `Set ${x.period || A.length}`, awayTeamId: 11, homeTeamId: 22, awayTeamScore: x.sa ?? null, homeTeamScore: x.sh ?? null, isClosed: !!x.closed,
    additionalInfo: { bestOf: x.bo || 3, ...(x.ai || {}), awayScoreInfo: { setScores: A.map((v, k) => ({ games: v, isWinner: !!(x.wa || [])[k] })) }, homeScoreInfo: { setScores: H.map((v, k) => ({ games: v, isWinner: !!(x.wh || [])[k] })) } } });
  const D = (m, p, G) => { try { return S.scoreDecided({ market: m, pick: p }, p, G, nm, 'tennis'); } catch (e) { return String(e); } };
  const L1 = g([4], [3], { sa: 0, sh: 0, period: 1 });
  const odd = S.err ? [S.err] : [['Total Aces', 'Over 5.5'], ['Total Aces', 'Under 5.5'], ['Total Double Faults', 'Under 3.5'], ['Total Breaks of Serve', 'Under 2.5'], ['Total Tiebreaks', 'Over 0.5'], ['Total', 'Over 2.5'], ['Total Points', 'Over 10.5']].map(([m, p]) => [m, p, D(m, p, L1)]).filter(x => x[2] != null);
  check('review 1: aces, double faults, breaks, tiebreaks, points and a bare "Total" are never settled by the games (at 4-3 "Total Aces Over 5.5" read won)', !odd.length, odd);
  check('…while "Total Games Over 6.5" at 4-3 is won (7 games played)', D('Total Games', 'Over 6.5', L1) === 'won', D('Total Games', 'Over 6.5', L1));
  const s1 = g([6, 0], [2, 0], { sa: 1, sh: 0, period: 2, wa: [true] });
  check('…nor a player\'s games in a set ("Set 1 Jannik Sinner Total Games Over 2.5" with 2 read won), nor a set\'s aces', D('Set 1 Jannik Sinner Total Games', 'Over 2.5', s1) == null && D('Set 1 Total Aces', 'Under 3.5', s1) == null && D('Set 1 Total Games', 'Over 7.5', s1) === 'won', [D('Set 1 Jannik Sinner Total Games', 'Over 2.5', s1), D('Set 1 Total Aces', 'Under 3.5', s1), D('Set 1 Total Games', 'Over 7.5', s1)]);
  const S1 = g([6, 1], [4, 0], { sa: 1, sh: 0, period: 2, wa: [true] });
  check('review 2: "Carlos Alcaraz to win Set 1" · No after he won it is lost (it read won); · Yes won', D('Carlos Alcaraz to win Set 1', 'No', S1) === 'lost' && D('Carlos Alcaraz to win Set 1', 'Yes', S1) === 'won', [D('Carlos Alcaraz to win Set 1', 'No', S1), D('Carlos Alcaraz to win Set 1', 'Yes', S1)]);
  const LG = g([6, 5, 0], [4, 5, 0], { sa: 2, sh: 0, period: 3, bo: 5, wa: [true] });
  check('review 3: a set the sets-won count finished (its games made up, 5-5 → 6-5) settles its winner, never its games ("Set 2 Total Games Over 11.5" read lost; it ended 7-5)', D('Set 2 Total Games', 'Over 11.5', LG) == null && D('Set 2 Winner', 'Carlos Alcaraz', LG) === 'won' && D('Total Games', 'Over 20.5', LG) == null, [D('Set 2 Total Games', 'Over 11.5', LG), D('Set 2 Winner', 'Carlos Alcaraz', LG), D('Total Games', 'Over 20.5', LG)]);
  const cp = S.err ? null : S.tnLastPoint({}, 'away', 'away', false, [{ server: 'away', winner: 'away', awayScore: 15, homeScore: 0 }, { server: 'away', winner: 'away', awayScore: 30, homeScore: 0 }, { server: 'away', winner: 'home', awayScore: 30, homeScore: 15 }, { server: 'away', winner: 'away', awayScore: 40, homeScore: 15 }, { server: 'away', winner: 'away', awayScore: 50, homeScore: 15 }]);
  check('review 4: a game whose listed points already end it (through 50-15) gets no point added', S.err ? false : cp === null, cp);
  const ret = g([6, 2], [4, 1], { sa: 1, sh: 0, status: 'final', period: 2, wa: [true], closed: true, ai: { winnerQualifier: 'away' } });
  check('review 5: a retirement\'s totals are left alone (void on Real) — "Total Games Over 20.5" at 6-4 2-1 read lost', D('Total Games', 'Over 20.5', ret) == null && D('Total Sets', 'Over 2.5', ret) == null, [D('Total Games', 'Over 20.5', ret), D('Total Sets', 'Over 2.5', ret)]);
  check('…and a game Real marks "delayed" after it started stays where it was in the games list (never "Up next")', /const GL_NOT_YET = \/\^\(scheduled\|created\|not \?started\|pre\[- \]\?game\|pre\)\$\/i;/.test(SRC));
}

check('the games shown between renders leave the body\'s height alone (GitHub\'s run of gamelist.js: the body kept its old height until the next render; 1.83.8: they are a menu over the page, no bar under the head — nothing to fit)', /\n    [^\n]*\.gl\{position:absolute;z-index:\d+;top:48px;/.test(SRC) && !/ui\.gl\b/.test((SRC.match(/\n  function fitBody\(\) \{[^]*?\n  \}\n/) || ['ui.gl'])[0]));

console.log(`${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
