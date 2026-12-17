// 1.69.0 (a) — a prop graded "void" by Real's final box while the review graded it won or lost (the user's v1.68.0 🔧 report:
//   "[A pick was graded two ways] ×24 … ncaam MEM @ TEX P1 … Real's final box says void, the review win/loss — left out of the record",
//   every prop of the game and its safer lines). The cause: the box the user's tab read had player rows named by Real's display name
//   only ("M. Smith") — no firstName / lastName — so findBox placed no one, and at the final a player not found was "did not play".
//   Now: a row with no first and last name is named by its display name (bxFirst / bxLast); a player not in the box is void only when
//   the box lists both sides (boxWhole: named rows with a stat line on each side), marked `ab` — the dispute's note then says what the box held,
//   counts only. The fixtures are made up, in Real's shapes.
// Run: node tests/v169a_unit.js   (RP_FILE=<another copy of the script> runs it on that one: on 1.68.0 the first checks fail)
'use strict';
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');

const S = load(['settleOf', 'trackPick', 'cur', 'findBox'], { settings: { minConf: 60 } }, { file: FILE });
const AW = 101, HM = 202;
const game = { id: 9001, sport: 'ncaam', status: 'final', isClosed: true, period: 2, awayTeamId: AW, homeTeamId: HM, awayTeamScore: 70, homeTeamScore: 81, timeRemainingMinutes: 0, timeRemainingSeconds: 0,
  awayTeam: { id: AW, key: 'AAA', name: 'Alphas' }, homeTeam: { id: HM, key: 'BBB', name: 'Bravos' } };
let pid = 500;
const row = (team, first, last, pts, reb, three, named = true) => ({ id: ++pid * 7, sport: 'ncaam', playerId: pid, teamId: team, minutes: 25, seconds: 0, didNotPlay: false, gameStatus: 'final',
  player: { id: pid, sport: 'ncaam', teamId: team, ...(named ? { firstName: first, lastName: last } : {}), displayName: `${first[0]}. ${last}` },
  statValues: [{ type: 8, value: 25, label: 'min' }, { type: 1, value: pts, label: 'pts' }, { type: 3, value: reb, label: 'reb' }, { type: 9, value: `${three}/${three + 3}`, label: '3fg' }] });
const ROSTER = [[AW, 'Darnell', 'Quick', 18, 4, 3], [AW, 'Tobias', 'Wren', 9, 8, 0], [AW, 'Kellan', 'Moss', 14, 2, 2], [AW, 'Royce', 'Fenn', 6, 5, 1], [AW, 'Amari', 'Locke', 11, 3, 1],
  [HM, 'Silas', 'Ardent', 22, 6, 4], [HM, 'Jalen', 'Brook', 12, 10, 0], [HM, 'Odell', 'Crane', 8, 3, 2], [HM, 'Mateo', 'Dunmore', 15, 4, 3], [HM, 'Ezra', 'Holt', 10, 7, 0],
  [HM, 'Nico', 'Pell', 4, 2, 0]]; // ((r), R3: a box is whole with five rows a side in basketball — the home side keeps five without Ardent)
const box = (named, keep = () => true) => ({ playerBoxScores: ROSTER.filter(keep).map(r => row(r[0], r[1], r[2], r[3], r[4], r[5], named)), gameBoxScore: { periods: [{ sequence: 1, label: '1st', awayTeamScore: 33, homeTeamScore: 40 }, { sequence: 2, label: '2nd', awayTeamScore: 37, homeTeamScore: 41 }], teamBoxScores: [] } });
const names = { a: ['AAA', 'Alphas'], h: ['BBB', 'Bravos'] };
const PR = (player, market, line, pick) => ({ player, market, line, pick, confidence: 75, reason: 'r', against: 'a' });
const props = [PR('Darnell Quick', 'Points', '15.5', 'over'), PR('Silas Ardent', 'Points', '24.5', 'under'), PR('Jalen Brook', 'Rebounds', '7.5', 'over'), PR('Mateo Dunmore', 'Threes', '3.5', 'over')];
const saved = { sport: 'ncaam', gameId: game.id, names, label: 'AAA @ BBB', frac: 1, fracRaw: 1, at: Date.now() - 4 * 3600e3,
  pred: { player_props: props, team_picks: [], projected_points: { away: 72, home: 80 }, winner: { team: 'BBB', win_probability: 70 } } };
const settle = st => { try { const r = S.settleOf(saved, 'ncaam', game, st, true); return Object.fromEntries((r?.picks || []).map(x => [x.ref, `${x.done}${x.ab ? '*' : ''}`])); } catch (e) { return { err: String(e.message || e) }; } };

// ── the cause: a box named by display name only ──
const named = settle(box(true)), dn = settle(box(false));
const P4 = o => ['P1', 'P2', 'P3', 'P4'].map(k => o[k]);
check('a box with first and last names settles every prop by its line (the guard): Quick 18 > 15.5 won, Ardent 22 < 24.5 won, Brook 10 > 7.5 won, Dunmore 3 < 3.5 lost', JSON.stringify(P4(named)) === JSON.stringify(['won', 'won', 'won', 'lost']), named);
check('1. the same box with its rows named by display name only ("D. Quick", no firstName / lastName) settles them the same — never "void" (MEM @ TEX: 24 picks "the box says void")', JSON.stringify(dn) === JSON.stringify(named), dn);
check('…findBox finds a player by his display name when the row has no first and last name', (() => { try { const b = S.findBox(box(false).playerBoxScores, 'Silas Ardent', null); return !!b && b.player.displayName === 'S. Ardent'; } catch { return false; } })());
check('…as a named row is found: the last name decides ("Jalen Brooks" is not "J. Brook"), and of two of a last name the initial ("J. Brook" / "K. Brook")', (() => { try {
  const two = [{ player: { id: 1, teamId: HM, displayName: 'J. Brook' }, statValues: [{ label: 'pts', value: 3 }] }, { player: { id: 2, teamId: HM, displayName: 'K. Brook' }, statValues: [{ label: 'pts', value: 5 }] }];
  return !S.findBox(box(false).playerBoxScores, 'Jalen Brooks', null) && S.findBox(two, 'Jalen Brook', null)?.player.id === 1 && S.findBox(two, 'Kevin Brook', null)?.player.id === 2; } catch { return false; } })());

// ── a player not in the box ──
const thin = settle(box(true, r => r[0] === HM && r[2] !== 'Ardent'));
check('2. a thin box (one side\'s rows only) without a player leaves his prop open — never "void" from a box that can\'t show both sides', !/void/.test(String(thin.P2)) && !/void/.test(String(thin.P1)), thin);
const whole = settle(box(true, r => r[2] !== 'Ardent'));
check('3. a box that lists both sides (5+ rows with a stat line a side in basketball) without him: void, marked as absent (ab)', whole.P2 === 'void*' && whole.P1 === 'won' && whole.P3 === 'won', whole);
check('…a row with didNotPlay is still void (did not play), not marked absent', (() => { const st = box(true); st.playerBoxScores.find(b => b.player.lastName === 'Ardent').didNotPlay = true; return settle(st).P2 === 'void'; })());

// ── the note ──
check('4. the dispute\'s note says what the box held when the box had no row of him — counts only, never a name or a number of his', /abRef\.has\(rf\) \? ` — he isn't in it\$\{boxSay\}` : ''/.test(SRC) && /its \$\{pb\.length\} player rows: \$\{nm\} with a first and last name\$\{dn \? `, \$\{dn\} by a display name only` : ''\}, \$\{sv\} with a stat line/.test(SRC));
check('…every place that joins a box row\'s names reads them through bxFirst / bxLast (no row\'s firstName / lastName joined bare)', !/\$\{[a-z]+\.player\?\.firstName \|\| ''\} \$\{[a-z]+\.player\?\.lastName \|\| ''\}/.test(SRC));
done();
