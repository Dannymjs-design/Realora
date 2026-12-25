// 1.26 — Grok's hockey readings (Batch 3), each with its numbers worked out by hand:
//  SHOT VOLUME & SCORE STATE's Tonight lines (each side's shots on goal from its own rate against the other side's allowed, pulled toward the
//  league's by 5 games; each likely goalie's saves and goals against at a save rate pulled toward .900 by 1000 shots — .895 for a backup — his
//  season log when he is a key player; live, the goalie's saves so far plus the shots still to come at tonight's score state), the league's
//  own score effect from every NHL game on file play by play and "(thin)" states, SPECIAL TEAMS MATCHUP's power-play units (each skater's
//  share of the side's power-play time, the top unit, tonight's power-play goals with him on the ice), ICE TIME & ROLE TREND's shot rate
//  (brief(): shots per 60, the projection at tonight's opponent, power-play time ↑↓). The boxes, logs and summaries below are made up but
//  shaped like Real's (skater box: toi, sog, pp toi, sh toi; goalie box: sv/s, toi, position G; team box: sog, ppo, pp%; the season-feed rows
//  carry Real's lines, which are never read). Plain Node, no installs; the real script through tests/_script.js.
const { load, check, done } = require('./_script');
const S = load(['brief', 'stateReadings', 'lgShots', 'shrinkTo', 'startGoalie', 'isGoalie', 'fixCover', 'READING_SYSTEM', 'diag']);
const A = 11, H = 22, NOW = new Date('2026-12-02T23:30:00Z');
const T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } };
const tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const line = (txt, re) => (txt.match(re) || [''])[0];
const clean = txt => !/undefined|NaN|Infinity|\[object/.test(txt);
const noLines = txt => !/13\.25|333\.25|555/.test(txt);
const esc = x => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), f3 = v => v.toFixed(3).replace(/^0\./, '.');
const days = n => new Date(+NOW - n * 864e5).toISOString();
const P = (id, name, position, tid) => ({ id, displayName: name, firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' '), position, teamId: tid });
const row = (p, tid, o) => ({ playerId: p.id, teamId: tid, player: p, position: p.position, statValues: sv(o) });
const G1 = P(501, 'LEC GoalieOne', 'G', H), G2 = P(502, 'LEC GoalieTwo', 'G', H), G4 = P(504, 'LEC Spare', 'G', H), G3 = P(301, 'ATA Goalie', 'G', A);
const SK = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(k => P(100 + k, `ATA Skater${k}`, k <= 3 ? 'C' : k <= 6 ? 'W' : 'D', A));
// ten games a side, newest first. ATA: 32 shots on goal for, 28 against, 4 power plays at 25% (1 goal), short-handed 3 times, never scored on;
// its skaters: five at 3:20 of power-play time, five at 0:40 (the side had 4:00 of it), and one game with 00:00 for everyone (no power play)
// LEC: 28 for, 32 against; LEC GoalieOne started 8 (28/30 each), LEC GoalieTwo 2 (25/30), LEC Spare came on in relief once (10 minutes)
const ataRows = k => [row(G3, A, { 'sv/s': '26/28', 'sv%': 92.9, toi: '60:00', 'pp toi': '04:00' }), ...SK.map((p, j) => row(p, A, { toi: '18:00', sog: 2, 'pp toi': k === 4 ? '00:00' : j < 5 ? '03:20' : '00:40', 'sh toi': '01:00' }))];
const lecRows = k => (k < 8 ? [row(G1, H, { 'sv/s': '28/30', toi: '60:00' }), ...(k === 2 ? [row(G4, H, { 'sv/s': '5/6', toi: '10:00' })] : [])] : [row(G2, H, { 'sv/s': '25/30', toi: '60:00' })]);
const mkGame = (id, tid, k, tb, otb, rows) => {
  const opp = 900 + id, home = k % 2 === 1;
  return { meta: { id, sport: 'nhl', season: 2026, status: 'final', isClosed: true, dateTime: days(2 * (k + 1)), homeTeamId: home ? tid : opp, awayTeamId: home ? opp : tid, homeTeamScore: 3, awayTeamScore: 2, pointSpread: -13.25, overUnder: 333.25, awayMoneyline: 555 },
    full: { gameBoxScore: { teamBoxScores: [{ teamId: tid, statValues: sv(tb) }, { teamId: opp, statValues: sv(otb) }], periods: [] }, playerBoxScores: rows, metadata: {} } };
};
const games = [...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => mkGame(400 + k, A, k, { sog: 32, ppo: 4, 'pp%': 25, blks: 14 }, { sog: 28, ppo: 3, 'pp%': 0, blks: 12 }, ataRows(k))),
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => mkGame(500 + k, H, k, { sog: 28, ppo: 3, 'pp%': '33.3', blks: 13 }, { sog: 32, ppo: 4, 'pp%': 25, blks: 11 }, lecRows(k)))];
const mkD = (o = {}) => {
  const deep = {}, metas = [];
  for (const g of games) { deep[g.meta.id] = g.full; metas.push(g.meta); }
  const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport: 'nhl', season: 2026, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], ...(o.game || {}) };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep, key: o.key || [], feeds: o.feeds || [], players: { players: o.players || [] }, extra: { pastTalk: {}, tags: {}, pbp: o.pbp || {}, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] };
};
const run = (d, pools = {}) => { const L = []; S.stateReadings(d, L, { tk, sport: 'nhl', solo: false, game: d.game, pools }); return L.join('\n'); };
// a play-by-play summary with the score states (stateExtras' shape): st[side] = { m minutes, s shots on goal, g goals } in five states
const st5 = (m, s) => ({ m, s, o: [0, 0, 0, 0, 0], x: [0, 0, 0, 0, 0], g: [0, 0, 0, 0, 0] });
const pool = Array.from({ length: 12 }, (_, k) => ({ a: 7000 + k, h: 7100 + k, pv: 1, st: { a: st5([10, 15, 20, 10, 5], [6, 8, 10, 4, 2]), h: st5([5, 10, 20, 15, 10], [3, 6, 9, 5, 3]) } }));
const ataPbp = { 801: { a: A, h: 951, pv: 1, st: { a: st5([0, 25, 30, 15, 0], [0, 15, 15, 3, 0]), h: st5([0, 15, 30, 25, 0], [0, 2, 14, 12, 0]) } }, 802: { a: A, h: 952, pv: 1, st: { a: st5([0, 25, 30, 15, 0], [0, 15, 15, 3, 0]), h: st5([0, 15, 30, 25, 0], [0, 2, 14, 12, 0]) } } };

// ===================================================================== the shared helpers
{
  const d = mkD();
  const L0 = S.lgShots(d, 1);
  check('lgShots: every team box\'s shots on goal in the games read in full (40 team-games) — 30.0; under 16, the assumed 28.5', L0.n === 40 && L0.v === 30 && S.lgShots({ deep: { 1: games[0].full } }, 99).v === 28.5 && S.lgShots({ deep: { 1: games[0].full } }, 99).n === 0, L0);
  check('shrinkTo: 10 games of 32 pulled toward 30 by 5 → 31.33', Math.abs(S.shrinkTo(10, 32, 30, 5) - 31.3333) < 1e-3);
  const sg = S.startGoalie(games[12].full, H); // LEC's 3rd-newest: GoalieOne 60 minutes, Spare 10
  check('startGoalie: the goalie with the most ice time (Real marks no starter); isGoalie by position G or the saves column, never a skater', sg && sg.id === 501 && sg.sv.join() === '28,30' && S.isGoalie({ statValues: sv({ 'sv/s': '1/1' }) }) && !S.isGoalie(row(SK[0], A, { toi: '18:00' })), sg && { id: sg.id, sv: sg.sv });
}

// ===================================================================== SAVES PROJECTION (SHOT VOLUME & SCORE STATE's Tonight lines)
const LGS = 30, sfA = S.shrinkTo(10, 32, LGS, 5), saA = S.shrinkTo(10, 28, LGS, 5), sfH = S.shrinkTo(10, 28, LGS, 5), saH = S.shrinkTo(10, 32, LGS, 5);
const xA = (sfA * saH) / LGS, xH = (sfH * saA) / LGS; // ATA ~32.7, LEC ~27.4
const g1 = (224 + 900) / (240 + 1000), g2 = (50 + 895) / (60 + 1000), g3 = (260 + 900) / (280 + 1000); // .906, .892 (a backup's prior), .906
{
  const d = mkD(), txt = run(d, { pbp: pool }), sv2 = sec(txt, 'SHOT VOLUME & SCORE STATE');
  check(`Tonight — shots on goal: ATA ~${f1(xA)} (takes 32.0 a game, LEC allows 32.0; league 30.0) · LEC ~${f1(xH)} (takes 28.0, ATA allows 28.0)`,
    new RegExp(esc(`Tonight — shots on goal: ATA ~${f1(xA)} (takes 32.0 a game, LEC allows 32.0; league 30.0) · LEC ~${f1(xH)} (takes 28.0, ATA allows 28.0) — each side's numbers pulled toward the league's by 5 games`)).test(sv2) && f1(xA) === '32.7' && f1(xH) === '27.4', line(sv2, /Tonight — [^\n]*/));
  check(`LEC in net — GoalieOne (8 of the last 10 starts): .933 on 240 shots → ${f3(g1)} → faces ~32.7: ~${f1(xA * g1)} saves, ~${f1(xA * (1 - g1))} against · GoalieTwo (2): .833 on 60 → ${f3(g2)} (a backup's .895 prior) → ~${f1(xA * g2)} saves; the Spare (relief only) not listed`,
    new RegExp(esc(`  LEC in net — LEC GoalieOne (8 of the last 10 starts): .933 on 240 shots → ${f3(g1)} → faces ~${f1(xA)}: ~${f1(xA * g1)} saves, ~${f1(xA * (1 - g1))} against · LEC GoalieTwo (2): .833 on 60 shots → ${f3(g2)} (a backup's .895 prior) → ~${f1(xA * g2)} saves, ~${f1(xA * (1 - g2))} against`)).test(sv2)
    && f3(g1) === '.906' && f3(g2) === '.892' && f1(xA * g1) === '29.7' && !/Spare/.test(sv2), line(sv2, / {2}LEC in net[^\n]*/));
  check(`ATA in net — ATA Goalie (10 of the last 10 starts): .929 on 280 shots → ${f3(g3)} → faces ~27.4: ~${f1(xH * g3)} saves`, new RegExp(esc(`  ATA in net — ATA Goalie (10 of the last 10 starts): .929 on 280 shots → ${f3(g3)} → faces ~${f1(xH)}: ~${f1(xH * g3)} saves, ~${f1(xH * (1 - g3))} against`)).test(sv2), line(sv2, / {2}ATA in net[^\n]*/));
  check('…nothing undefined / NaN, no line from the season-feed rows; pre-game, no RIGHT NOW', clean(sv2) && noLines(txt) && !/RIGHT NOW/.test(sv2));
  // his season log (a key player) holds more shots than his last 10 starts: it takes their place — 15 games of 28/30 = 420/450 → .910
  const dk = mkD({ key: [G1], feeds: [{ playerBoxScores: [...Array.from({ length: 15 }, () => ({ played: true, statValues: sv({ 'sv/s': '28/30', toi: '60:00' }) })), { ls: 1, played: true, statValues: sv({ 'sv/s': '10/30', toi: '60:00' }) }] /* (1.84.45: ls — a game of last season collect() filled in: not in "season") */ }] });
  const gS = (420 + 900) / (450 + 1000);
  check(`…GoalieOne a key player with a 450-shot season log: "season .933 on 450 → ${f3(gS)}" (his log in place of the 240 of the last 10)`, new RegExp(esc(`LEC GoalieOne (8 of the last 10 starts): .933 on 240 shots, season .933 on 450 → ${f3(gS)} → faces ~${f1(xA)}: ~${f1(xA * gS)} saves`)).test(sec(run(dk), 'SHOT VOLUME & SCORE STATE')) && f3(gS) === '.910', line(sec(run(dk), 'SHOT VOLUME & SCORE STATE'), / {2}LEC in net[^\n]*/));
  // (1.26 review) tonight's goalies only among those who can play: GoalieOne Out → GoalieTwo first; both out → the side's listed healthy
  // call-up (no start in these games) at the backup's .895 prior; a goalie /players doesn't list stays as before
  const CU = P(509, 'LEC CallUp', 'G', H), gC = 0.895;
  const so1 = line(sec(run(mkD({ players: [{ ...G1, injuryStatus: 'Out' }, G2] })), 'SHOT VOLUME & SCORE STATE'), / {2}LEC in net[^\n]*/);
  check('GoalieOne Out: "LEC in net — LEC GoalieTwo (2 of the last 10 starts) … faces ~32.7" and GoalieOne not named', so1.startsWith(`  LEC in net — LEC GoalieTwo (2 of the last 10 starts): .833 on 60 shots → ${f3(g2)} (a backup's .895 prior) → faces ~${f1(xA)}: ~${f1(xA * g2)} saves`) && !/GoalieOne/.test(so1), so1);
  const so2 = line(sec(run(mkD({ players: [{ ...G1, injuryStatus: 'Injured Reserve' }, { ...G2, injuryStatus: 'Out' }, { ...CU, injuryStatus: 'Active' }, G3] })), 'SHOT VOLUME & SCORE STATE'), / {2}LEC in net[^\n]*/);
  check(`both out: the call-up — "LEC CallUp (0 of the last 10 starts): no shots on file → .895 … faces ~${f1(xA)}: ~${f1(xA * gC)} saves, ~${f1(xA * (1 - gC))} against"`, so2 === `  LEC in net — LEC CallUp (0 of the last 10 starts): no shots on file → .895 (a backup's .895 prior) → faces ~${f1(xA)}: ~${f1(xA * gC)} saves, ~${f1(xA * (1 - gC))} against`, so2);
  check('…a healthy listed goalie with no start comes in behind the two who have them (the Spare listed: still GoalieOne and GoalieTwo)', /LEC GoalieOne \(8 of the last 10 starts\)[^\n]*· LEC GoalieTwo \(2\)/.test(line(sec(run(mkD({ players: [G1, G2, G4] })), 'SHOT VOLUME & SCORE STATE'), / {2}LEC in net[^\n]*/)));
  // the league's score effect: 12 games on file, each seen from both sides — minutes [180, 300, 480, 300, 180], shots [108, 168, 228, 108, 60]
  check('the league line: All NHL games on file play by play (12): behind by 2+ 36.0, behind by 1 33.6, level 28.5, ahead by 1 21.6, ahead by 2+ 20.0 (all states 28.0)', /All NHL games on file play by play \(12\): shots on goal per 60 — behind by 2\+ 36\.0, behind by 1 33\.6, level 28\.5, ahead by 1 21\.6, ahead by 2\+ 20\.0 \(all states 28\.0\)/.test(sv2), line(sv2, /All NHL[^\n]*/));
  check('…fewer than 10 games on file: no league line', !/All NHL games on file play by play/.test(run(d, { pbp: pool.slice(0, 9) })));
  // ATA's own two games by the score: 50' behind by 1 (36.0 for, 24 of the other side's shots ahead by 1 → 28.8 against), 60' level, 30' ahead by 1 (12.0 for, 8.0 against)
  const dp = mkD({ pbp: ataPbp }), bs = line(sec(run(dp, { pbp: pool }), 'SHOT VOLUME & SCORE STATE'), / {2}by the score[^\n]*/);
  check('a side\'s own states: 50\' behind by one and 60\' level are not thin; 30\' ahead by one is "(thin)" (under 40 minutes)', /behind by 1 36\.0 for \/ 28\.8 against \(56%\) · level 30\.0 for \/ 28\.0 against \(52%\) · ahead by 1 12\.0 for \/ 8\.0 against \(60%\) \(thin\)/.test(bs) && (bs.match(/thin/g) || []).length === 1, bs);
}
// live: 33 minutes played, ATA 1 – LEC 2 (ATA behind by one, LEC ahead by one); in net now: LEC GoalieOne 14 saves on 15, ATA Goalie 12 on 13
{
  const now = { a: A, h: H, pv: 1, rf: [1, 2], cf: [15, 13], tn: 33, sn: [], st: { a: st5([5, 20, 8, 0, 0], [2, 10, 3, 0, 0]), h: st5([0, 0, 8, 20, 5], [0, 0, 3, 10, 2]) }, x: { a: {}, h: {} } };
  const stats = { playerBoxScores: [row(G1, H, { 'sv/s': '14/15', toi: '33:00' }), row(G3, A, { 'sv/s': '12/13', toi: '33:00' })] };
  const d = mkD({ live: true, pbp: ataPbp, stats, extra: { pbpNow: now }, game: { period: 2, awayTeamScore: 1, homeTeamScore: 2 } });
  const sv2 = sec(run(d, { pbp: pool }), 'SHOT VOLUME & SCORE STATE');
  // ATA behind by one: its own 50 minutes there at 36.0 a 60 against 28.3 over every state → ×1.27; LEC ahead by one: no state numbers of its own → the league's 21.6 / 28.0
  const liftA = 36 / ((60 * 66) / 140), rA = (xA / 60) * liftA, moreA = 27 * rA, rH = (xH / 60) * (21.6 / 28), moreH = 27 * rH; // (ATA: 66 shots in 140 minutes over every state)
  check(`RIGHT NOW: LEC GoalieOne 14 saves on 15; ATA behind by 1 shoots ${f1(rA * 60)} per 60 (${f2(liftA)}x its own) → ~${f1(moreA)} more in 27' → ~${f1(14 + moreA * g1)} saves`,
    new RegExp(esc(`RIGHT NOW: LEC GoalieOne (LEC) 14 saves on 15; ATA behind by 1 shoots ${f1(rA * 60)} per 60 (${f2(liftA)}x — its own games in that state) → ~${f1(moreA)} more shots on goal in 27' left → ~${f1(14 + moreA * g1)} saves at ${f3(g1)}`)).test(sv2), line(sv2, /RIGHT NOW: LEC[^\n]*/));
  check(`…ATA Goalie 12 on 13; LEC ahead by 1 at the league's lift (0.77x) → ~${f1(12 + moreH * g3)} saves`, new RegExp(esc(`RIGHT NOW: ATA Goalie (ATA) 12 saves on 13; LEC ahead by 1 shoots ${f1(rH * 60)} per 60 (0.77x — the league's in that state) → ~${f1(moreH)} more shots on goal in 27' left → ~${f1(12 + moreH * g3)} saves at ${f3(g3)}`)).test(sv2), line(sv2, /RIGHT NOW: ATA[^\n]*/));
  // (1.26 review) LEC's GoalieOne pulled after 32 minutes (14 saves on 18), GoalieTwo in net since (5 on 6): the line is GoalieTwo's, at
  // his save rate; GoalieOne's saves are final
  { const sp = { playerBoxScores: [row(G1, H, { 'sv/s': '14/18', toi: '32:00' }), row(G2, H, { 'sv/s': '5/6', toi: '01:00' }), row(G3, A, { 'sv/s': '12/13', toi: '33:00' })] };
    const dp2 = mkD({ live: true, pbp: ataPbp, stats: sp, extra: { pbpNow: now }, game: { period: 2, awayTeamScore: 1, homeTeamScore: 2 } }), s3 = sec(run(dp2, { pbp: pool }), 'SHOT VOLUME & SCORE STATE');
    check(`a goalie pulled: RIGHT NOW is the one in net now — LEC GoalieTwo 5 saves on 6 → ~${f1(5 + moreA * g2)} saves at ${f3(g2)} · LEC GoalieOne was pulled: 14 saves on 18 (final)`,
      new RegExp(esc(`RIGHT NOW: LEC GoalieTwo (LEC) 5 saves on 6; ATA behind by 1 shoots ${f1(rA * 60)} per 60 (${f2(liftA)}x — its own games in that state) → ~${f1(moreA)} more shots on goal in 27' left → ~${f1(5 + moreA * g2)} saves at ${f3(g2)} · LEC GoalieOne was pulled: 14 saves on 18 (final)`)).test(s3) && !/RIGHT NOW: LEC GoalieOne/.test(s3), line(s3, /RIGHT NOW: LEC[^\n]*/)); }
  // a summary behind the score (rf 1-1 while the game is 1-2): pbpNowOf leaves it out — no RIGHT NOW line
  const stale = mkD({ live: true, pbp: ataPbp, stats, extra: { pbpNow: { ...now, rf: [1, 1] } }, game: { period: 2, awayTeamScore: 1, homeTeamScore: 2 } });
  check('…a summary behind the score: no RIGHT NOW saves line (and no TONIGHT so far)', !/RIGHT NOW|TONIGHT so far/.test(sec(run(stale, { pbp: pool }), 'SHOT VOLUME & SCORE STATE')));
  const ot = mkD({ live: true, pbp: ataPbp, stats, extra: { pbpNow: { ...now, tn: 60, rf: [2, 2] } }, game: { period: 4, awayTeamScore: 2, homeTeamScore: 2 } });
  check('…in overtime (regulation over): no RIGHT NOW saves line', !/RIGHT NOW/.test(sec(run(ot, { pbp: pool }), 'SHOT VOLUME & SCORE STATE')));
}

// ===================================================================== POWER-PLAY UNITS (SPECIAL TEAMS MATCHUP)
{
  const txt = run(mkD()), stt = sec(txt, 'SPECIAL TEAMS MATCHUP');
  // tonight ATA: ~4.0 chances (draws 4.0, LEC short-handed 4.0) at 22.5% (both 25% pulled halfway toward 20%) → 0.90 power-play goals
  const xg = 4 * 0.225, sh = (10 / 3) / 4; // 3:20 of 4:00
  check('special teams (as in 1.25): ATA\'s power play tonight ~0.90 goals', /Tonight — ATA's power play against LEC's kill: about 4\.0 chances[^\n]*→ ~0\.90 power-play goals/.test(stt), line(stt, /Tonight — ATA[^\n]*/));
  check(`power-play units: ATA (last 9 — the game with no power play left out, the goalie never counted): five skaters 83% — the top unit · then one at 17%; ~${f2(xg * sh)} of tonight's ~0.90 with each of them on the ice`,
    new RegExp(esc(`ATA's power play by ice time (last 9: each skater's share of the side's power-play minutes): ATA Skater1 83%, ATA Skater2 83%, ATA Skater3 83%, ATA Skater4 83%, ATA Skater5 83% — the top unit · then ATA Skater6 17% · of tonight's ~0.90 power-play goals: ~${f2(xg * sh)} with ATA Skater1 on the ice`)).test(stt) && !/ATA Goalie \d/.test(line(stt, /ATA's power play by ice time[^\n]*/)), line(stt, /ATA's power play by ice time[^\n]*/));
  check('…LEC (no skater rows) gets no such line; nothing undefined / NaN', !/LEC's power play by ice time/.test(stt) && clean(stt));
}

// ===================================================================== PLAYER SHOT RATE (ICE TIME & ROLE TREND, brief)
{
  const log = (n, o = {}) => Array.from({ length: n }, (_, k) => ({ played: true, teamId: A, homeTeamId: A, awayTeamId: 900 + k, day: `Nov ${20 - k}`, gameResultLabel: 'W 3-2', statValues: sv({ toi: '18:00', sog: 3, ...(o.noPP ? {} : { 'pp toi': k < 3 ? '03:00' : '01:30' }) }) }));
  const sk = P(101, 'ATA Skater1', 'C', A), sk2 = P(102, 'ATA Skater2', 'C', A), sk3 = P(103, 'ATA Skater3', 'D', A), gk = G3;
  const d = mkD({ key: [sk, gk, sk2, sk3], feeds: [{ playerBoxScores: log(12) }, { playerBoxScores: Array.from({ length: 8 }, () => ({ played: true, statValues: sv({ 'sv/s': '26/28', toi: '60:00' }) })) }, { playerBoxScores: log(4) }, { playerBoxScores: log(8, { noPP: true }) }] });
  const it = sec(S.brief(d), 'ICE TIME & ROLE TREND');
  // last 10: 30 shots in 180 minutes = 10.0 per 60; his 12 logged games 10.0; pulled by 150 minutes → 10.0; 18.0 minutes; LEC allows 32.0 (31.33 pulled) against 30.0 → ×1.035 → 3.1
  const fO = Math.pow(S.shrinkTo(10, 32, 30, 5) / 30, 0.8), proj = (18 * 10 * fO) / 60;
  check(`ATA Skater1 (12 logged games): "shots: 10.0 per 60 last 10 (his 12 logged games 10.0) → 10.0 · ~18.0 min → ~${f1(proj)} shots on goal at LEC's 32.0 allowed (league 30.0, x${f2(fO)}) · power play 3:00 a game last 3 (before 1:30 ↑)"`,
    new RegExp(`ATA Skater1 \\(ATA\\): last 3 18\\.0 vs previous 7 18\\.0\\n {2}shots: 10\\.0 per 60 last 10 \\(his 12 logged games 10\\.0\\) → 10\\.0 · ~18\\.0 min → ~${esc(f1(proj))} shots on goal at LEC's 32\\.0 allowed \\(league 30\\.0, x${esc(f2(fO))}\\) · power play 3:00 a game last 3 \\(before 1:30 ↑\\)`).test(it) && f1(proj) === '3.1' && f2(fO) === '1.04', line(it, / {2}shots: [^\n]*/));
  check('…a goalie gets his ice-time line but no shots line', /ATA Goalie \(ATA\): last 3 60\.0 vs previous 5 60\.0\n(?! {2}shots)/.test(it), it.split('\n').filter(l => /ATA Goalie/.test(l)));
  check('…4 logged games: the ice-time line only, nothing new', /ATA Skater2 \(ATA\): last 3 18\.0 vs previous 1 18\.0(\n(?! {2}shots)|$)/.test(it), it.split('\n').filter(l => /Skater2/.test(l)));
  // 8 games, no pp toi: the season from a defenceman's usual 4.5 (8 logged games, not more than 10) → (24 + 4.5·2.5) / (144 + 150) × 60 = 7.19
  const rD = ((24 + (4.5 * 150) / 60) / (144 + 150)) * 60;
  check(`…8 games of a defenceman without pp toi: "(a defenceman's usual 4.5) → ${f1(rD)}", no power-play clause`, new RegExp(`ATA Skater3 \\(ATA\\): [^\\n]*\\n {2}shots: 10\\.0 per 60 last 8 \\(a defenceman's usual 4\\.5\\) → ${esc(f1(rD))} · ~18\\.0 min → [^\\n]*allowed \\(league 30\\.0, x1\\.04\\)$`, 'm').test(it), it.split('\n').find(l => / {2}shots: 10\.0 per 60 last 8/.test(l)));
  check('…the heading names the shots line; nothing undefined / NaN', /^\n# ICE TIME & ROLE TREND \(last 3 games vs the ones before; ↑↓ = a change of 3\+; skaters: shots on goal per 60/.test(it) && clean(it), it.split('\n')[1].slice(0, 120));
  // basketball keeps its own heading, word for word
  check('…basketball and soccer keep "# MINUTES & ROLE TREND (last 3 games vs the ones before; ↑↓ = a change of 3+)"', /\n# MINUTES & ROLE TREND \(last 3 games vs the ones before; ↑↓ = a change of 3\+\)\n/.test(S.brief({ ...d, game: { ...d.game, sport: 'nba' }, key: [sk], feeds: [{ playerBoxScores: Array.from({ length: 6 }, () => ({ played: true, statValues: sv({ min: 30 }) })) }] })));
}

// ===================================================================== the learner and the prompt
{
  const ASK = [['nhl', 'SAVES PROJECTION', 'SHOT VOLUME & SCORE STATE'], ['nhl', 'GOALIE SAVES', 'SHOT VOLUME & SCORE STATE'], ['nhl', 'SHOTS FACED', 'SHOT VOLUME & SCORE STATE'], ['nhl', 'SHOTS PER 60', 'ICE TIME & ROLE TREND'], ['nhl', 'POWER-PLAY TIME', 'ICE TIME & ROLE TREND'],
    ['nhl', 'POWER-PLAY POINT GETTERS', 'SPECIAL TEAMS MATCHUP'], ['nhl', 'POWER-PLAY TOP UNIT', 'SPECIAL TEAMS MATCHUP']]; // (ICE TIME & ROLE TREND's own name is an old section's: it never moves — like SCORING MODEL's; tests/fixbuilt_unit.js)
  check('FIX_BUILT: the asks these pieces answer find their sections', ASK.every(([sp, n, to]) => S.fixCover(n, sp) === to), ASK.filter(([sp, n, to]) => S.fixCover(n, sp) !== to).map(([sp, n]) => `${sp} ${n} → ${S.fixCover(n, sp)}`));
  check('…never outside hockey; GOALIE REST stays an ask (not built)', S.fixCover('SAVES PROJECTION', 'soccer') === null && S.fixCover('SHOTS PER 60', 'nba') === null && S.fixCover('GOALIE REST', 'nhl') === null);
  const hk = (S.READING_SYSTEM.match(/\n {2}· Hockey — [^\n]*/) || [''])[0];
  check('READING_SYSTEM\'s hockey bullet names the Tonight lines, the league\'s score effect, the shot rate and the power-play units with what they feed', /Tonight lines \(each side's shots on goal from its own rate against the other side's allowed, and each likely goalie's saves at a save rate pulled toward the league's \.900/.test(hk) && /a state with under 40 minutes is thin/.test(hk) && /ICE TIME & ROLE TREND \(each skater's shots on goal per 60 minutes/.test(hk) && /every skater's share of his side's power-play time/.test(hk), hk.length);
}

const crashed = Object.values(S.diag.items || {}).filter(it => /reading section crashed|play-by-play reading crashed/i.test(it.kind)).map(it => `${it.kind}: ${it.detail}`);
check('no reading section crashed in this file', !crashed.length, crashed);
done();
