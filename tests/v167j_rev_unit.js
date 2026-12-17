// tests/v167j_rev_unit.js — the review of 1.67.0 (j) (UFC and golf on the panel): one check (or a few) a finding, each failing on the build
// before the fix (RP_FILE=<that copy> node tests/v167j_rev_unit.js). Every fixture is made up in Real's shapes, as v167j_unit.js's.
//   j1  the round being played is read from the golfers still in it — 85 missed cuts left at round 2 never make round 3 read as round 2
//   j2  where the cut fell is the 36-hole line — the made golfers' rounds 1 and 2 — never their scores now, which have moved on
//   j3  a finish Real gives no time is never a push on the half-round line inside its round: that line is left unmarked
//   j4  a round Real's period stuck at 1 would guess is never said; "3rd Round" is read as round 3
//   j5  the last round's clock at 0:00 is no break: "the judges' cards to come", never a round after the last
//   j6  a safer line written "Under −10.5" (capital U) still says what it needs
//   j7  "a stoppage in round 1" is the round-1 finish; a read's or a pick's side from its `team` when the words name none
//   j8  a final won in a playoff: the winner by Real's position 1, "lost in a playoff" on the other's card
//   j9  the round's clock and its two chances said as at Real's read — they don't run with the clock
//   j10 COURSE HISTORY's "his last events" newest first, a did-not-play row left out (golfForm's own rules)
//   j11 the fixtures the group's own test lacked: a full field's missed cuts, scores moved on after the cut, Real's period stuck at 1 (j1, j2, j4)
//   j12 the leaderboard read once a box: every card on one draw shares its rows and the field's rounds
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const near = (a, b, e = 1e-6) => Number.isFinite(a) && Math.abs(a - b) < e;
const f = v => (v === 0 ? 'E' : v > 0 ? `+${v}` : `−${-v}`);

const S = load(['cur', 'view', 'settings', 'ufNow', 'ufEnd', 'ufJudge', 'ufReads', 'ufStripHtml', 'ufCardHtml',
  'gfRowsOf', 'gfRoundOf', 'gfCut', 'gfStand', 'gfCardHtml', 'gfHeadHtml', 'gfLive', 'gfRounds', 'golfConditions', 'golfHistory'],
  { settings: { minConf: 60, learn: false, open: true } });

// ===================================================================== UFC: Robert Bryczek (away, RB) v Anvarbek Daniyalbekov (home, AD)
const A = 4146, H = 4208, NOW = new Date('2026-12-05T15:00:00Z');
const NM = { a: ['Robert Bryczek'], h: ['Anvarbek Daniyalbekov'] };
const U = { v: 1, R: 3, rf: 1, pD: 0.47, inA: 0.2, inB: 0.33, h: 0.2, T: 11.3, f: [{ n: 0 }, { n: 0 }] };
const game0 = { id: 13304, sport: 'ufc', season: 2023, status: 'scheduled', isClosed: false, dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, context: 'Prelims · MW\n3 Rnd (5-5-5)', period: 1,
  awayTeam: { id: A, key: 'RB', name: 'Robert Bryczek' }, homeTeam: { id: H, key: 'AD', name: 'Anvarbek Daniyalbekov' } };
const recU = { at: Date.now() - 3600e3, ver: 'test', kind: 'pre', sport: 'ufc', label: 'Robert Bryczek vs Anvarbek Daniyalbekov', names: null, frac: 1, fracRaw: 1, bar: 60, live: null, uf: U,
  pred: { summary: 's', winner: { team: 'Anvarbek Daniyalbekov', win_probability: 66, projected_score: '' }, projected_points: { away: 0, home: 0 }, team_picks: [], player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], key_factors: [], risks: [], market_reads: [] } };
const setUfc = game => Object.assign(S.cur, { sport: 'ufc', key: 'ufc:13304', gameId: 13304, watch: { sport: 'ufc', id: 13304 }, game, data: recU, preds: { pre: recU, live: null, half: null, live2: null }, liveBox: null, livePeriods: null, liveTeamBox: null, liveInjuries: null, boxAt: 0, gameAt: Date.now() - 20e3, phase: 'done' });
const strip = () => txt(S.ufStripHtml ? S.ufStripHtml(recU) : '');
const fin = (context, w = 'h', how = 'KO/TKO') => ({ ...game0, status: 'final', isClosed: true, awayResult: w === 'a' ? how : 'L', homeResult: w === 'h' ? how : 'L', context });

// --------------------------------------------------- j3: an untimed finish and the half-round line inside its round
{
  const E3 = S.ufEnd(fin('Main · R3\nPunches')), E2 = S.ufEnd(fin('Main · R2\nPunches')), J = (E, pick) => S.ufJudge({ market: 'Total Rounds', pick }, E, NM);
  T('j3: an untimed KO in round 3 — Over 2.5 and Under 2.5 rounds left unmarked (the round alone doesn\'t settle them), never both a push', () => { const got = [J(E3, 'Over 2.5'), J(E3, 'Under 2.5')]; return [E3 && E3.at == null && JSON.stringify(got) === '[null,null]', got]; });
  T('j3: …an untimed KO in round 2 — Over 1.5 and Under 1.5 the same', () => { const got = [J(E2, 'Over 1.5'), J(E2, 'Under 1.5')]; return [JSON.stringify(got) === '[null,null]', got]; });
  T('j3: …the lines the round does settle still graded — round 3: Over 1.5 ✓, Under 1.5 ✗; round 2: Under 2.5 ✓, Over 2.5 ✗ (guard)', () => { const got = [J(E3, 'Over 1.5'), J(E3, 'Under 1.5'), J(E2, 'Under 2.5'), J(E2, 'Over 2.5')]; return [JSON.stringify(got) === '["won","lost","won","lost"]', got]; });
  T('j3: …a timed finish on the line itself is still a push (R3, 2:30 — 12:30 in, Over 2.5) (guard)', () => { const E = S.ufEnd(fin('Main · R3, 2:30\nPunches')); return [E && E.at === '2:30' && J(E, 'Over 2.5') === 'push', [E && E.at, J(E, 'Over 2.5')]]; });
}

// --------------------------------------------------- j4 (and j11): a round Real's period stuck at 1 would guess
{
  const live = o => ({ ...game0, status: 'inprogress', timeRemainingMinutes: 2, timeRemainingSeconds: 41, ...o });
  T('j4: "3rd Round" with Real\'s period at 1 — round 3, the distance from here at round 3\'s rate', () => { const N = S.ufNow(live({ period: 1, periodName: '3rd Round' }), U), q = 1 - U.h, l = 2 + 41 / 60; return [N && N.r === 3 && near(N.dist, Math.pow(q, l / 5)), N]; });
  T('j4: no round named and Real\'s period at 1 — nothing said, never "Round 1"', () => { const N = S.ufNow(live({ period: 1, periodName: '', context: '' }), U); setUfc(live({ period: 1, periodName: '', context: '' })); const t = strip(); return [N === null && !/Round 1 of 3/.test(t), [N, t.slice(0, 160)]]; });
  T('j4: Real\'s period above 1 is still read (period 2, no name) (guard)', () => { const N = S.ufNow(live({ period: 2, periodName: '' }), U); return [N && N.r === 2, N]; });
  T('j4: "Round 2" and "R2" still read (guard)', () => [S.ufNow(live({ period: 1, periodName: 'Round 2' }), U)?.r === 2 && S.ufNow(live({ period: 1, periodName: 'R2' }), U)?.r === 2, 'r2']);
}

// --------------------------------------------------- j5: the last round's clock at 0:00
{
  const g = { ...game0, status: 'inprogress', period: 3, periodName: 'Round 3', timeRemainingMinutes: 0, timeRemainingSeconds: 0 };
  T('j5: round 3 of 3 at 0:00 — the last round over, no round 4', () => { const N = S.ufNow(g, U); setUfc(g); const t = strip(); return [N && N.done && N.next == null && !/rounds 3 and 4/.test(t) && /Round 3 of 3 is over — the judges' cards to come/.test(t), [N, t.slice(0, 200)]]; });
  T('j5: "End of Round 3" the same', () => { const N = S.ufNow({ ...g, periodName: 'End of Round 3', timeRemainingMinutes: null }, U); return [N && N.done && N.next == null, N]; });
  T('j5: between rounds 1 and 2 still a break with round 2 next (guard)', () => { const N = S.ufNow({ ...g, period: 1, periodName: 'End of Round 1' }, U); return [N && N.brk && !N.done && N.next === 2, N]; });
}

// --------------------------------------------------- j9: the round's clock as at Real's read
{
  const g = { ...game0, status: 'inprogress', period: 2, periodName: 'Round 2', timeRemainingMinutes: 2, timeRemainingSeconds: 41 };
  setUfc(g);
  T('j9: the round\'s clock and its two chances said as at Real\'s read — they don\'t run with the clock', () => { const t = strip(); return [/Round 2 of 3 · 2:41 left in it — at the script's finish rate a round: a finish before this round ends ~\d+%, the fight goes the distance from here ~\d+% \(at Real's read, [^)]*— it moves with each read, not with the clock\)/.test(t), t.slice(0, 300)]; });
}

// --------------------------------------------------- j7: a round-1 stoppage, and a side from `team`
{
  setUfc({ ...game0 });
  const r = m => ({ ...recU, pred: { ...recU.pred, market_reads: m } });
  T('j7: "Will there be a stoppage in round 1?" — the round-1 finish (the script\'s finish a round), never a finish in the whole fight', () => { const R = S.ufReads(r([{ market: 'Will there be a stoppage in round 1?', team: 'game', probability: 20 }]), U); return [R.length === 1 && R[0].what === 'a finish in round 1' && R[0].rd === 20 && near(R[0].sc, 100 * U.h), R]; });
  T('j7: a fighter\'s round-1 finish is not the round-1 row nor his whole-fight finish — left out', () => { const R = S.ufReads(r([{ market: 'Daniyalbekov wins by stoppage in round 1', team: 'AD', probability: 12 }]), U); return [R.length === 0, R]; });
  T('j7: a read whose words name no fighter takes its side from `team` — "To win inside the distance" for AD is Daniyalbekov\'s', () => { const R = S.ufReads(r([{ market: 'To win inside the distance', team: 'AD', probability: 30 }]), U); return [R.length === 1 && R[0].what === 'Daniyalbekov inside the distance' && near(R[0].sc, 100 * U.inB), R]; });
  const E = S.ufEnd(fin('Prelims · R2, :02\nPunch'));
  T('j7: a team pick on "a stoppage in round 1" is lost on a round-2 finish and won on a round-1 one — never any finish in the fight', () => { const E1 = S.ufEnd(fin('Main · R1, 3:10\nPunches')), got = [S.ufJudge({ market: 'Will there be a stoppage in round 1?', pick: 'Yes', team: 'game' }, E, NM), S.ufJudge({ market: 'Will there be a stoppage in round 1?', pick: 'Yes', team: 'game' }, E1, NM), S.ufJudge({ market: 'Will there be a stoppage in round 1?', pick: 'No', team: 'game' }, E, NM)];
    return [JSON.stringify(got) === '["lost","won","won"]', got]; });
  T('j7: a team pick on "To win inside the distance" for RB is lost when Daniyalbekov finishes it (its `team`), never ✓', () => { const got = [S.ufJudge({ market: 'To win inside the distance', pick: 'Yes', team: 'RB' }, E, NM), S.ufJudge({ market: 'To win inside the distance', pick: 'Yes', team: 'AD' }, E, NM), S.ufJudge({ market: 'Fight ends inside the distance', pick: 'Yes', team: 'game' }, E, NM)]; return [JSON.stringify(got) === '["lost","won","won"]', got]; });
}

// ===================================================================== golf: a 156-golfer field in round 3 after the cut, par 71
const pl = (id, first, last) => ({ id, sport: 'golf', firstName: first, lastName: last, displayName: `${first} ${last}`, teamId: 312911 });
const row = (p, o) => ({ id: 9e9 + p.id, sport: 'golf', playerId: p.id, teamId: 312911, player: p, position: o.pos, positionDisplay: o.pos, currentRound: o.rnd, thru: o.thru, roundScores: o.rs,
  statValues: [{ label: '+/-', value: o.par === 0 ? 'E' : o.par > 0 ? `+${o.par}` : String(o.par) }, { label: 'thru', value: o.thru }] });
const made = [], missed = [];
for (let i = 0; i < 71; i++) {
  const p = i === 3 ? pl(203, 'Xander', 'Schauffele') : pl(200 + i, 'G' + i, 'Golfer' + i), r1 = 66 + (i % 6), r2 = 66 + ((i * 5) % 7), s36 = r1 + r2 - 142;
  if (i < 40) { const r3 = 68 + (i % 5); made.push({ p, s36, rnd: 3, thru: 'F', rs: [r1, r2, r3], par: s36 + r3 - 71 }); }
  else made.push({ p, s36, rnd: 3, thru: String(1 + (i % 17)), rs: [r1, r2], par: s36 + (i % 3) - 1 });
}
// the golfer at the 36-hole line shoots 77 in round 3 (made the cut at its worst score, now 6 over for the round): the scores now have moved on past the line
const cut36 = Math.max(...made.map(m => m.s36)), atLine = made.find(m => m.s36 === cut36 && m.thru === 'F') || made.find(m => m.s36 === cut36);
Object.assign(atLine, { thru: 'F', rs: [atLine.rs[0], atLine.rs[1], 77], par: cut36 + 6 });
for (let j = 0; j < 85; j++) { const p = pl(400 + j, 'M' + j, 'Missed' + j), r1 = 72 + (j % 4), r2 = 72 + (j % 3); missed.push({ p, s36: r1 + r2 - 142, rnd: 2, thru: 'F', rs: [r1, r2], par: r1 + r2 - 142, cut: true }); }
made.sort((a, b) => a.par - b.par); made.forEach(m => { const same = made.filter(g => g.par === m.par).length, first = made.findIndex(g => g.par === m.par) + 1; m.pos = `${same > 1 ? 'T' : ''}${first}`; });
const board3 = [...made, ...missed].map(m => row(m.p, { pos: m.cut ? 'CUT' : m.pos, rnd: m.rnd, thru: m.thru, rs: m.rs, par: m.par }));
const gameG = { id: 12026491, sport: 'golf', status: 'inprogress', period: 1, dateTime: NOW.toISOString(), homeTeamId: 1, awayTeamId: 2 };
const recG = { at: Date.now() - 3600e3, ver: 'test', kind: 'live', sport: 'golf', label: 'The Made Up Open', names: null, frac: 0.6, fracRaw: 0.6, bar: 60, live: { away: 0, home: 0 },
  pred: { summary: 's', winner: { team: 'G0 Golfer0', win_probability: 22, projected_score: '' }, projected_points: { away: 0, home: 0 }, team_picks: [], player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: [], risks: [] } };
const setGolf = (game, box) => Object.assign(S.cur, { sport: 'golf', key: 'golf:12026491', gameId: 12026491, watch: { sport: 'golf', id: 12026491 }, game, data: recG, preds: { pre: null, live: recG, half: null, live2: null }, liveBox: box, livePeriods: null, liveTeamBox: null, liveInjuries: null, boxAt: Date.now() - 120e3, phase: 'done' });
setGolf(gameG, board3);
const rows3 = S.gfRowsOf(board3);

// --------------------------------------------------- j1 (and j11): the round being played, read from those still in it
T('j1: 85 missed cuts at round 2 and 71 in round 3 — the round being played is 3', () => [S.gfRoundOf(rows3, gameG) === 3, S.gfRoundOf(rows3, gameG)]);
T('j1: …Team picks\' head says "Round 3" and the field\'s round 3 so far', () => { const t = txt(S.gfHeadHtml(recG)); return [/ Round 3 — /.test(t) && /The field's round 3 so far: /.test(t) && !/ Round 2 — /.test(t), t.slice(0, 300)]; });
T('j1: …ROUND CONDITIONS (sent to Claude) ends "— round 3"', () => { const t = S.golfConditions({ stats: { playerBoxScores: board3 } }, gameG) || ''; return [/— round 3$/m.test(t) && !/— round 2$/m.test(t), t]; });
T('j1: a round 2 under way with nobody out reads as round 2 (guard)', () => { const b = board3.map(x => ({ ...x, position: x.position === 'CUT' ? '70' : x.position, currentRound: 2 })); return [S.gfRoundOf(S.gfRowsOf(b), gameG) === 2, S.gfRoundOf(S.gfRowsOf(b), gameG)]; });

// --------------------------------------------------- j2 (and j11): where the cut fell — the 36-hole line
T(`j2: the cut fell at the 36-hole line (${f(cut36)}), not the worst score now (${f(cut36 + 6)})`, () => { const C = S.gfCut(rows3, 3); return [C && C.done && C.line === cut36 && C.n === 71, C]; });
T('j2: …on a made golfer\'s To Make the Cut card, the head and ROUND CONDITIONS', () => { const x = rows3.find(r => r.b.playerId === 203), s = S.gfStand(x, 'To Make the Cut', rows3, 3), h = txt(S.gfHeadHtml(recG)), c = S.golfConditions({ stats: { playerBoxScores: board3 } }, gameG) || '';
  return [s.includes(`the cut fell at ${f(cut36)}`) && h.includes(`The cut fell at ${f(cut36)} — 71 made it`) && c.includes(`The cut fell at ${f(cut36)} (71 made it)`), [s, h.slice(0, 250), c]]; });
T('j2: with no par read and the scores moved, no line from the scores now — the best score that missed said instead', () => { const b = board3.map(x => ({ ...x, roundScores: [] })), r = S.gfRowsOf(b), C = S.gfCut(r, 3), bestMiss = Math.min(...missed.map(m => m.par));
  setGolf(gameG, b); const h = txt(S.gfHeadHtml(recG)), x = r.find(y => y.b.playerId === 203), sc = S.gfStand(x, 'To Make the Cut', r, 3); setGolf(gameG, board3);
  return [C && C.done && C.line == null && C.miss === bestMiss && sc.endsWith(`the cut is made: the best score that missed it was ${f(bestMiss)}`) && h.includes(`71 made the cut — the best score that missed it was ${f(bestMiss)}`) && !/The cut fell at/.test(h), [C, sc, h.slice(0, 260)]]; });
T('j2: while round 2 is just done the line is the scores as they stand (guard)', () => { const b = board3.map(x => { const m = [...made, ...missed].find(y => y.p.id === x.playerId); return { ...x, currentRound: m.cut ? 2 : 3, thru: m.cut ? 'F' : '-', roundScores: m.rs.slice(0, 2), statValues: [{ label: '+/-', value: m.s36 === 0 ? 'E' : m.s36 > 0 ? `+${m.s36}` : String(m.s36) }] }; }), C = S.gfCut(S.gfRowsOf(b), 3);
  return [C && C.done && C.line === cut36, C]; });

// --------------------------------------------------- j6: a safer line written with a capital
T('j6: "Score to Par Under -10.5" (fillAlts\' capital U) says what it needs', () => { const x = rows3.find(r => r.b.playerId === 203), s = S.gfStand(x, 'Score to Par Under -10.5', rows3, 3), d = x.par + 11;
  return [s.includes(`Under −10.5 needs −11 or better: ${d > 0 ? `${d} more under par to find` : d === 0 ? 'right on it' : `${-d} to spare`}`), s]; });
T('j6: …drawn on a promoted prop card (alt_line "Under -10.5")', () => { const t = { player: 'Xander Schauffele', market: 'Score to Par', pick: 'under', line: '-11.5', promoted: true, alt_line: 'Under -10.5', confidence: 70 }, h = txt(S.gfCardHtml(t, true)); return [/Under −10\.5 needs −11 or better/.test(h), h]; });

// --------------------------------------------------- j8: a final won in a playoff
{
  const az = i => String.fromCharCode(97 + (Math.floor(i / 26) % 26)) + String.fromCharCode(97 + (i % 26)); // (letters: a name's digits are no part of it — normName)
  const P0 = pl(100, 'Tom', 'Alder'), P1 = pl(101, 'Sam', 'Birch'), fld = [row(P0, { pos: '1', rnd: 4, thru: 'F', rs: [66, 67, 68, 69], par: -14 }), row(P1, { pos: '2', rnd: 4, thru: 'F', rs: [67, 66, 69, 68], par: -14 })];
  for (let i = 2; i < 70; i++) { const r = [68, 69, 70, 70 + (i % 4)], par = r.reduce((a, v) => a + v, 0) - 284; fld.push(row(pl(100 + i, 'Gee', 'Golfer' + az(i)), { pos: `T${3 + Math.max(0, par + 7)}`, rnd: 4, thru: 'F', rs: r, par })); }
  const gF = { ...gameG, status: 'final', isClosed: true, period: 4 };
  setGolf(gF, fld);
  T('j8: the final\'s head names the winner by Real\'s position 1 — never "2 tied"', () => { const t = txt(S.gfHeadHtml(recG)); return [/Final — T\. Alder won at −14 in a playoff/.test(t) && !/2 tied/.test(t), t.slice(0, 200)]; });
  T('j8: the playoff loser\'s winner card says he lost in a playoff; the winner\'s that he won', () => { const a = txt(S.gfCardHtml({ market: 'Tournament Winner', pick: 'Sam Birch' }, false)), b = txt(S.gfCardHtml({ market: 'Tournament Winner', pick: 'Tom Alder' }, false));
    return [/lost in a playoff/.test(a) && !/tied for the lead/.test(a) && /· won$/.test(b), [a, b]]; });
  T('j8: …a golfer further down "finished T5, 9 behind the winner"', () => { const x = fld.find(b => b.position === 'T5'), a = txt(S.gfCardHtml({ market: 'Tournament Winner', pick: x.player.displayName }, false)); return [/finished T5, 9 behind the winner/.test(a), a]; });
}

// --------------------------------------------------- j10: COURSE HISTORY's last events, newest first
{
  const P = pl(107, 'Xander', 'Schauffele'), Q = pl(100, 'Scottie', 'Scheffler');
  const ly = [row(P, { pos: '1', rnd: 4, thru: 'F', rs: [65, 67, 66, 68], par: -22 }), row(Q, { pos: 'T3', rnd: 4, thru: 'F', rs: [66, 68, 70, 69], par: -15 })];
  // 25 events listed oldest first: the first 10 (January–March) at 72 a round, the 15 since at 68; and the newest a did-not-play row at 80
  const feed = { playerBoxScores: [...Array.from({ length: 25 }, (_, k) => ({ gameId: 600 + k, gameStatus: 'final', dateTime: new Date(+NOW - (25 - k) * 7 * 864e5).toISOString(), position: 'T20', roundScores: k < 10 ? [72, 72, 72, 72] : [68, 68, 68, 68] })),
    { gameId: 700, gameStatus: 'final', dateTime: new Date(+NOW - 2 * 864e5).toISOString(), position: 'WD', didNotPlay: true, roundScores: [80, 80] }] };
  const d = { game: gameG, stats: { previousYearGame: { id: 777 } }, deep: { 777: { playerBoxScores: ly } }, key: [P, Q], feeds: [feed, feed] };
  T('j10: his last events are his newest 10, did-not-play left out — 68.00, not the season\'s first 10 at 72.00', () => { const t = S.golfHistory(d, gameG, p => p.displayName) || ''; return [/66\.50 a round here against 68\.00 in his last events/.test(t) && !/72\.00/.test(t), t]; });
}

// --------------------------------------------------- j12: one leaderboard a box
{
  setGolf(gameG, board3);
  T('j12: two cards on one draw share the board\'s rows (read once a box), and a new box is read afresh', () => { const a = S.gfLive(), b = S.gfLive(); S.cur.liveBox = board3.slice(); const c = S.gfLive();
    return [a && b && c && a.rows === b.rows && c.rows !== a.rows && c.rnd === 3, [a && a.rows.length, a && b && a.rows === b.rows, c && c.rows !== (a && a.rows)]]; });
  T('j12: the field\'s rounds worked out once for the same rows', () => { const B = S.gfLive(); return [S.gfRounds(B.rows) === S.gfRounds(B.rows), 'same']; });
}
done();
