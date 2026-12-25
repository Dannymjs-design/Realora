// 1.26 — Grok's football readings (Batch 2), NFL and college, each with its numbers worked out by hand:
//  RED-ZONE TOUCHES (playReadings, from each play's `ply` counter — summaries made at football's summary version 1), TARGET & CARRY
//  SHARE deepened (NFL targets a route and route share; college targets from the play-by-play; the "without" line — the games he missed,
//  else the estimate; backs), QUARTERBACK STARTS (who started, how the offence did under each, tonight's starter, TONIGHT live),
//  SITUATIONAL FOOTBALL's turnover split and recovery luck and its sacks per dropback with tonight's matchup, PER-PLAY EFFICIENCY's plays
//  tonight and (college) yards a play by opponent tier, and DEFENSE VS POSITION keeping 14 labels a position.
// The boxes and summaries below are made up but shaped like Real's (statValues labels from captured NFL / college boxes: c/att, pyds,
// sack, int, car, ruyds, rutd, fl, tgt, rec, reyds; advanced rout, pup%; team to, int, fr, sack, yds; `started` null; season-feed rows
// carry Real's lines, which are never read). Plain Node, no installs; the real script through tests/_script.js.
const { load, check, done } = require('./_script');
const S = load(['brief', 'moreReadings', 'playReadings', 'fixCover', 'READING_SYSTEM', 'diag']);
const A = 11, H = 22, NOW = new Date('2026-12-02T23:30:00Z');
const T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } };
const tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const line = (txt, re) => (txt.match(re) || [''])[0];
const clean = txt => !/undefined|NaN|Infinity|\[object/.test(txt);
const noLines = txt => !/13\.25|333\.25|555/.test(txt); // (the season-feed rows' pointSpread / overUnder / moneyline below)
const days = n => new Date(+NOW - n * 864e5).toISOString();
const P = (id, name, position, tid = A) => ({ id, displayName: name, firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' '), position, teamId: tid });
/** a box row: o = the box labels; adv = Real's advanced labels (NFL) */
const row = (p, tid, o, adv) => ({ playerId: p.id, teamId: tid, player: p, position: p.position, started: null, statValues: sv(o), ...(adv ? { advancedStatValues: sv(adv) } : {}) });
/** one game read in full: its season-feed row (meta) and its stats (full) */
const mkGame = (id, tid, o) => {
  const opp = o.opp ?? 900 + id, home = !!o.home, us = o.us ?? 24, them = o.them ?? 20;
  const mine = { teamId: tid, statValues: sv(o.tb || { yds: 330 }) }, theirs = { teamId: opp, statValues: sv(o.otb || { yds: 300 }) };
  return { meta: { id, sport: o.sport || 'nfl', season: 2026, status: 'final', isClosed: true, dateTime: days(o.ago ?? 7), homeTeamId: home ? tid : opp, awayTeamId: home ? opp : tid, homeTeamScore: home ? us : them, awayTeamScore: home ? them : us,
    ...(o.oppRank ? (home ? { awayTeamRank: o.oppRank } : { homeTeamRank: o.oppRank }) : {}), pointSpread: -13.25, overUnder: 333.25, awayMoneyline: 555 },
  full: { gameBoxScore: { teamBoxScores: home ? [theirs, mine] : [mine, theirs], periods: [] }, playerBoxScores: [...(o.rows || []), ...(o.orows || [])].map(r => (r.teamId === 'opp' ? { ...r, teamId: opp } : r)), metadata: {} } };
};
const mkD = (sport, games, o = {}) => {
  const deep = {}, metas = [];
  for (const g of games) { deep[g.meta.id] = g.full; metas.push(g.meta); }
  const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport, season: 2026, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], ...(o.game || {}) };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep, key: [], feeds: [], players: { players: o.players || [] }, extra: { pastTalk: {}, standings: o.standings, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] };
};
const more = d => { const L = []; S.moreReadings(d, L, { tk, when: NOW, sport: d.game.sport, solo: false, game: d.game }); return L.join('\n'); };
const plays = d => { const L = []; S.playReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game }); return L.join('\n'); };

// ===================================================================== RED-ZONE TOUCHES (playReadings, from `ply`)
{
  // a summary as pbpSummary keeps it: x[side].ply[playerId] = [targets, catches, rec yds, carries, rush yds, in 20: tgt, car, TD, in 10: tgt, car, TD, TDs anywhere]
  const U = (o = {}) => { const u = Array(12).fill(0); for (const [k, v] of Object.entries(o)) u[+k] = v; return u; };
  const plyA = { 1: U({ 3: 3, 4: 10, 6: 1 }), 2: U({ 3: 15, 4: 60, 6: 4, 7: 1, 9: 2, 10: 1, 11: 1 }), 4: U({ 0: 8, 1: 5, 2: 70, 5: 2, 8: 1, 11: 1 }), 6: U({ 0: 3, 1: 2, 2: 20, 5: 1, 7: 1, 8: 1, 10: 1, 11: 1 }) };
  const plyO = { 77: U({ 3: 10, 4: 40, 6: 3, 7: 1, 9: 1, 10: 1, 11: 1 }) };
  const sm = (id, pv) => ({ a: A, h: 900 + id, ended: true, sc: [], tg: {}, ...(pv ? { pv } : {}), x: { a: { ply: plyA }, h: { ply: plyO } } });
  const smH = (id, pv) => ({ a: 950 + id, h: H, ended: true, sc: [], tg: {}, ...(pv ? { pv } : {}), x: { a: {}, h: { ply: { 30: U({ 3: 5, 6: 2 }) } } } });
  const players = [P(1, 'QB One', 'QB'), P(2, 'RB One', 'RB'), P(4, 'WR One', 'WR'), { ...P(6, 'TE One', 'TE'), injuryStatus: 'Out' }, P(30, 'LEC Back', 'RB', H)];
  const d = mkD('nfl', [], { players, extra: { pbp: { 101: sm(101, 1), 102: sm(102, 1), 103: sm(103, 1), 201: smH(201, 1), 202: smH(202, 1), 203: smH(203) }, tags: {} } });
  const txt = plays(d), rz = sec(txt, 'RED-ZONE TOUCHES');
  // over 3 games: RB One 12 carries in the 20 (6 in the 10, 3 TD), WR One 6 targets (3 in the 10; 3 TD from further out), TE One 3 targets (3 in the 10, 3 TD), QB One 3 carries → 24 in the 20, 12 in the 10
  check('RED-ZONE TOUCHES: ATA\'s 3 games — 24 touches inside the 20 (8.0 a game), 12 inside the 10; RB One 12 / 0 (50%), inside the 10 6 / 0 (50%), 3 TD inside the 20',
    /ATA — last 3 games, 24 touches inside the 20 \(8\.0 a game\), 12 inside the 10 \(carries \/ targets\): RB One RB 12 \/ 0 \(50%\), inside the 10 6 \/ 0 \(50%\), 3 TD inside the 20 · WR One WR 0 \/ 6 \(25%\), inside the 10 0 \/ 3 \(25%\), 3 TD from further out · TE One TE \[Out tonight\] 0 \/ 3 \(13%\), inside the 10 0 \/ 3 \(25%\), 3 TD inside the 20 · QB One QB 3 \/ 0 \(13%\), inside the 10 0 \/ 0$/m.test(rz), line(rz, /ATA — [^\n]*/));
  check('…the defence: allows 3.0 touches a game inside its 20 (1.0 inside the 10), 3 touchdowns there in 3 games', /\n {2}defence: allows 3\.0 touches a game inside its 20 \(1\.0 inside the 10\), 3 touchdowns there in 3 games/.test(rz), line(rz, / {2}defence[^\n]*/));
  check('…the line says "inside the 10", nothing undefined; LEC has only 2 summaries carrying the new counter (one saved before 1.26) → no LEC line', /inside the 10/.test(rz) && clean(rz) && !/LEC — /.test(rz), rz.split('\n').length);
  // thin: fewer than 10 touches inside the 20
  const thin = { 1: U({ 3: 1, 6: 1 }), 2: U({ 3: 4, 6: 2, 9: 1 }) };
  const d2 = mkD('nfl', [], { extra: { pbp: Object.fromEntries([101, 102, 103].map(id => [id, { ...sm(id, 1), x: { a: { ply: thin }, h: {} } }])), tags: {} } });
  const rz2 = sec(plays(d2), 'RED-ZONE TOUCHES');
  check('…9 touches inside the 20 in 3 games → "thin: lean on the season touchdowns in KEY PLAYERS"; the defence line with none allowed', /ATA — last 3 games, 9 touches inside the 20 \(3\.0 a game\)[^\n]* — thin: lean on the season touchdowns in KEY PLAYERS/.test(rz2) && /defence: allows 0\.0 touches a game inside its 20 \(0\.0 inside the 10\), 0 touchdowns there in 3 games/.test(rz2), line(rz2, /ATA — [^\n]*/));
  const d3 = mkD('nfl', [], { extra: { pbp: { 101: sm(101, 1), 102: sm(102, 1), 103: sm(103) }, tags: {} } });
  check('…with fewer than 3 summaries carrying the counter, no section at all', !/RED-ZONE TOUCHES/.test(plays(d3)));
  // live: tonight's own summary (made fresh, so it carries the version)
  const dl = mkD('nfl', [], { live: true, players, extra: { pbp: { 101: sm(101, 1), 102: sm(102, 1), 103: sm(103, 1) }, pbpNow: { a: A, h: H, pv: 1, sc: [], tg: {}, x: { a: { ply: { 2: U({ 3: 2, 4: 5, 6: 2, 7: 1, 9: 1, 10: 1, 11: 1 }) } }, h: {} } }, tags: {} } });
  check('…live: TONIGHT so far — ATA: 2 touches inside the 20, 1 inside the 10 — RB One RB 2 / 0, 1 TD', /TONIGHT so far — ATA: 2 touches inside the 20, 1 inside the 10 — RB One RB 2 \/ 0, 1 TD/.test(sec(plays(dl), 'RED-ZONE TOUCHES')), line(sec(plays(dl), 'RED-ZONE TOUCHES'), /TONIGHT[^\n]*/));
}

// ===================================================================== TARGET & CARRY SHARE (1.26)
// ATA's receivers a game: WR One 8 targets (rout 30), WR Two 6 (28), TE One 4 (20), RB One 3 (12), WR Three 2 (8), TE Two 1 (4), WR Four 1 (3)
// → 25 targets; the QB throws 30 and is sacked twice → 32 dropbacks; carries: RB One 18, RB Two 6, QB 3 → 27
const PL = { qb: P(1, 'QB One', 'QB'), rb1: P(2, 'RB One', 'RB'), rb2: P(3, 'RB Two', 'RB'), wr1: P(4, 'WR One', 'WR'), wr2: P(5, 'WR Two', 'WR'), te: P(6, 'TE One', 'TE'), wr3: P(7, 'WR Three', 'WR'), te2: P(8, 'TE Two', 'TE'), wr4: P(9, 'WR Four', 'WR') };
const ataRows = (o = {}) => [
  row(PL.qb, A, { 'c/att': '20/30', pyds: 230, sack: 2, int: 0, car: 3, ruyds: 10 }, { 'pup%': 30 }),
  row(PL.rb1, A, { car: 18, ruyds: 72, tgt: 3, rec: 2, reyds: 15 }, { rout: 12 }),
  row(PL.rb2, A, { car: 6, ruyds: 24 }),
  ...(o.noWr1 ? [] : [row(PL.wr1, A, { tgt: 8, rec: 6, reyds: 80 }, { rout: 30 })]),
  row(PL.wr2, A, { tgt: o.noWr1 ? 10 : 6, rec: 4, reyds: 50 }, { rout: 28 }),
  row(PL.te, A, { tgt: o.noWr1 ? 6 : 4, rec: 3, reyds: 30 }, { rout: 20 }),
  row(PL.wr3, A, { tgt: 2, rec: 1, reyds: 12 }, { rout: 8 }),
  row(PL.te2, A, { tgt: 1, rec: 1, reyds: 6 }, { rout: 4 }),
  row(PL.wr4, A, { tgt: 1, rec: 0, reyds: 0 }, { rout: 3 }),
];
{
  const games = [0, 1, 2, 3, 4].map(k => mkGame(100 + k, A, { ago: 7 * (k + 1), rows: ataRows() }));
  const tc = sec(more(mkD('nfl', games, { players: [{ ...PL.wr1, injuryStatus: 'Out' }] })), 'TARGET & CARRY SHARE');
  check('NFL routes: WR One 32% (8.0 a game, caught 75%, 10.0 yds a target, 0.27 targets a route, routes on 94% of dropbacks — 150 routes on 5 × 32)',
    /WR One WR \[Out tonight\] 32% \(8\.0 a game in 5, caught 75%, 10\.0 yds a target, 0\.27 targets a route, routes on 94% of dropbacks, 32% in the last 2\)/.test(tc), line(tc, /ATA \(last 5\)[^\n]*/).slice(0, 260));
  check('…WR Two 0.21 a route on 88%, RB One 0.25 on 38%; TE Two (20 routes, under 40) gets no route numbers',
    /WR Two WR 24% \(6\.0 a game in 5, caught 67%, 8\.3 yds a target, 0\.21 targets a route, routes on 88% of dropbacks/.test(tc) && /RB One RB 12% \(3\.0 a game in 5, caught 67%, 5\.0 yds a target, 0\.25 targets a route, routes on 38% of dropbacks/.test(tc) && /TE Two TE 4% \(1\.0 a game in 5, caught 100%, 6\.0 yds a target, 4% in the last 2\)/.test(tc), line(tc, /ATA \(last 5\)[^\n]*/).slice(250));
  // the estimate: WR One (32%) out; listed WR Two 24 / TE One 16 / RB One 12 / WR Three 8 / TE Two 4 (WR Four 4% is the unlisted rest r = 4%)
  // weights: WR Two .24×1.5 = .36, TE .16, RB .12, WR Three .08×1.5 = .12, TE Two .04 → Σ .80 + r .04 = .84
  // WR Two .24 + .32×.36/.84 = .377 → 38% (≈9.4 at 25 a game); TE .221 → 22% (≈5.5); RB .166 → 17% (≈4.1); WR Three .126 → 13% (≈3.1); TE Two .055 → 6% (≈1.4)
  check('without (the estimate): WR One out in all of his games → WR Two 24%→38% (≈9.4 targets at ATA\'s 25.0 a game), TE One 16%→22% (≈5.5), RB One 12%→17% (≈4.1), WR Three 8%→13% (≈3.1), TE Two 4%→6% (≈1.4) — his position weighted 1.5×',
    /\n {2}without WR One \(Out tonight\): est\. WR Two 24%→38% \(≈9\.4 targets at ATA's 25\.0 a game\), TE One 16%→22% \(≈5\.5\), RB One 12%→17% \(≈4\.1\), WR Three 8%→13% \(≈3\.1\), TE Two 4%→6% \(≈1\.4\) — his position weighted 1\.5×/.test(tc), line(tc, / {2}without[^\n]*/));
  check('…the without line sits right under the receivers\' line, before the carries', /ATA \(last 5\): targets [^\n]*\n {2}without WR One[^\n]*\n {2}carries 27\.0 a game — RB One RB 67% \(18\.0 a game in 5, 4\.0 yds a carry\), RB Two RB 22% \(6\.0 a game in 5, 4\.0 yds a carry\), QB One QB 11%/.test(tc), tc.split('\n').slice(1, 5).map(l => l.slice(0, 60)));
  // a back out: his carries to the other back(s) pro rata, the quarterback's stay — RB Two 22% + 67% → 89% (≈24.0 at 27 a game)
  const tb = sec(more(mkD('nfl', games, { players: [{ ...PL.rb1, injuryStatus: 'Doubtful' }] })), 'TARGET & CARRY SHARE');
  check('without a back (Doubtful): est. carries RB Two 22%→89% (≈24.0 at ATA\'s 27.0 a game) — the quarterback\'s stay', /\n {2}without RB One \(Doubtful tonight\): est\. carries RB Two 22%→89% \(≈24\.0 at ATA's 27\.0 a game\) — the backs share his carries, the quarterback's stay as they are/.test(tb) && !/without WR/.test(tb), line(tb, / {2}without[^\n]*/));
  check('…nobody listed is out → no "without" line', !/\n {2}without/.test(sec(more(mkD('nfl', games)), 'TARGET & CARRY SHARE')));
  // the games he missed: ten games, WR One absent from the 4th and 5th newest (WR Two 10 and TE One 6 targets then) — 2 without him, 8 with
  const g10 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => mkGame(100 + k, A, { ago: 7 * (k + 1), rows: ataRows({ noWr1: k === 3 || k === 4 }) }));
  const tm = sec(more(mkD('nfl', g10, { players: [{ ...PL.wr1, injuryStatus: 'Out' }] })), 'TARGET & CARRY SHARE');
  // without him: WR Two 20/46 = 43%, TE 12/46 = 26%, RB 6/46 = 13%, WR Three 4/46 = 9%, TE Two 2/46 = 4%; with him (8 games, 200): 24%, 16%, 12%, 8%, 4%
  check('without (the games he missed): "in the 2 games he missed: WR Two 43% (24% with him), TE One 26% (16% with him), RB One 13% (12%), WR Three 9% (8%), TE Two 4% (4%) — 23.0 a game without him, 25.0 with him (small sample)"',
    /\n {2}without WR One \[Out tonight\]: in the 2 games he missed \(last 10 read in full, targets\): WR Two 43% \(24% with him\), TE One 26% \(16% with him\), RB One 13% \(12% with him\), WR Three 9% \(8% with him\), TE Two 4% \(4% with him\) — ATA 23\.0 a game without him, 25\.0 with him \(small sample\)/.test(tm) && !/est\. WR Two/.test(tm), line(tm, / {2}without[^\n]*/));
  // (1.26 review) two pass-catchers out (WR One, who missed 2 of the 10, and TE One): the missed-games line tags TE One as out too, and the
  // estimate takes both — every share they leave goes to someone (WR Two 31% → 62%), not WR One's to no one
  const t2 = sec(more(mkD('nfl', g10, { players: [{ ...PL.wr1, injuryStatus: 'Out' }, { ...PL.te, injuryStatus: 'Out' }] })), 'TARGET & CARRY SHARE');
  const e2 = line(t2, / {2}without WR One, TE One[^\n]*/), pr = [...e2.matchAll(/ (\d+)%→(\d+)%/g)].map(m => [+m[1], +m[2]]);
  check('two receivers out: the missed-games line kept (TE One tagged [Out tonight] in it) and the estimate takes both — "without WR One, TE One (Out, Out tonight): est. WR Two 31%→62%…"',
    /\n {2}without WR One \[Out tonight\]: in the 2 games he missed [^\n]*TE One \[Out tonight\] 26% \(16% with him\)/.test(t2) && /^ {2}without WR One, TE One \(Out, Out tonight\): est\. WR Two 31%→62% \(≈15\.1 targets at ATA's 24\.2 a game\), RB One 12%→21% \(≈5\.2\)/.test(e2) && !/TE One \d+%→/.test(e2), t2.split('\n').slice(2).map(x => x.slice(0, 140)));
  check('…the estimate hands on both shares: the healthy receivers go from 55% to 107% of the looks (= 55% + WR One\'s 32% + TE One\'s 20%)', pr.length === 4 && Math.abs(pr.reduce((a, x) => a + x[0], 0) - 55) <= 2 && Math.abs(pr.reduce((a, x) => a + x[1], 0) - 107) <= 2, pr);
  check('…no NaN / undefined, no line from the season-feed rows', clean(tc + tb + tm) && noLines(tc + tb + tm));

  // college: no targets in Real's box → the play-by-play's (`ply`) when 3+ summaries carry it
  const cRows = () => ataRows().map(r => ({ ...r, statValues: r.statValues.filter(q => q.label !== 'tgt'), advancedStatValues: undefined }));
  const cg = [0, 1, 2, 3, 4].map(k => mkGame(100 + k, A, { sport: 'ncaaf', ago: 7 * (k + 1), rows: cRows() }));
  const U = a => [...a, ...Array(12 - a.length).fill(0)];
  const sm = (id, pv) => ({ a: A, h: 900 + id, ended: true, ...(pv ? { pv } : {}), x: { a: { ply: { 4: U([8, 5, 60]), 5: U([4, 3, 30]), 2: U([2, 2, 10, 15, 70]) } }, h: {} } });
  const tcP = sec(more(mkD('ncaaf', cg, { extra: { pbp: { 101: sm(101, 1), 102: sm(102, 1), 103: sm(103, 1) } } })), 'TARGET & CARRY SHARE');
  // 14 targets a game: WR One 24/42 = 57% (8.0 a game in 3, caught 15/24 = 63%, 180/24 = 7.5 yds a target), WR Two 12/42 = 29%, RB One 6/42 = 14%
  check('college: targets from the play-by-play, last 3 games — WR One 57% (8.0 a game in 3, caught 63%, 7.5 yds a target), WR Two 29%, RB One 14%',
    /ATA \(last 5\): targets 14\.0 a game \(from the play-by-play, last 3 games — Real's college boxes have none\) — WR One WR 57% \(8\.0 a game in 3, caught 63%, 7\.5 yds a target\), WR Two WR 29% \(4\.0 a game in 3, caught 75%, 7\.5 yds a target\), RB One RB 14% \(2\.0 a game in 3, caught 100%, 5\.0 yds a target\)/.test(tcP) && !/targets a route/.test(line(tcP, /ATA \(last 5\)[^\n]*/)), line(tcP, /ATA \(last 5\)[^\n]*/));
  const top = id => ({ ...sm(id, 1), x: { a: { ply: { 4: U([2, 1, 20]), 5: U([1, 1, 9]) } }, h: {} } }); // (a feed of Real's top plays only — a signed-out tab: 3 targets a game)
  const tcT = sec(more(mkD('ncaaf', cg, { extra: { pbp: { 101: top(101), 102: top(102), 103: top(103) } } })), 'TARGET & CARRY SHARE');
  check('…summaries from feeds of Real\'s top plays only (3 targets a game, under 10) are no target count: the catches', /ATA \(last 5\): catches 17\.0 a game/.test(tcT) && !/from the play-by-play/.test(line(tcT, /ATA \(last 5\)[^\n]*/)), line(tcT, /ATA \(last 5\)[^\n]*/).slice(0, 100));
  const tcC = sec(more(mkD('ncaaf', cg, { extra: { pbp: { 101: sm(101, 1), 102: sm(102, 1), 103: sm(103) } } })), 'TARGET & CARRY SHARE');
  check('…with only 2 such summaries, the share of the catches, as in 1.25', /ATA \(last 5\): catches 17\.0 a game \(no targets in this box: share of the catches\)/.test(tcC), line(tcC, /ATA \(last 5\)[^\n]*/).slice(0, 120));
}

// ===================================================================== QUARTERBACK STARTS
{
  const QA = P(1, 'QB Allen', 'QB'), QB2 = P(12, 'QB Backup', 'QB'), Q3 = P(13, 'QB Third', 'QB'), RB = P(2, 'RB One', 'RB'), WR = P(4, 'WR One', 'WR'), TE = P(6, 'TE One', 'TE');
  const gm = (k, starter, o = {}) => {
    const st = starter === 'A' ? row(QA, A, { 'c/att': '22/33', pyds: 250, sack: 2, int: 1, car: 5, ruyds: 30 }) : row(QB2, A, { 'c/att': '18/28', pyds: 170, sack: 3, int: 1, car: 2, ruyds: 6 });
    const rows = [st, row(RB, A, { car: 20, ruyds: 80 }), row(WR, A, { tgt: 9, rec: 6, reyds: 70 }), row(TE, A, { tgt: 6, rec: 4, reyds: 40 }), ...(o.extra || [])];
    return mkGame(300 + k, A, { ago: 7 * (k + 1), us: o.us, them: o.them, rows });
  };
  // Allen started the 8 newest: won 6 (27-17), lost 2 (17-24); the Backup started the 2 oldest: won 20-17, lost 13-24
  const res = [[27, 17], [27, 17], [17, 24], [27, 17], [27, 17], [17, 24], [27, 17], [27, 17], [20, 17], [13, 24]];
  const games = res.map(([us, them], k) => gm(k, k < 8 ? 'A' : 'B', { us, them }));
  const qs = sec(more(mkD('nfl', games, { players: [{ ...QA, injuryStatus: 'Out' }, QB2] })), 'QUARTERBACK STARTS');
  // Allen: 24.5-18.8; 33.0 throws, 176/264 = 67%, 2000/264 = 7.6 a throw, 16/(264+16) = 5.7% sacked, 1.0 int, 5.0 carries for 30; team 33/(33+25) = 57% pass, RB One 20/25 = 80%, WR One 9/15 = 60%
  check('QUARTERBACK STARTS: 8 / 2 — Allen started 8 (6-2, 24.5-18.8; 33.0 throws, 67% completed, 7.6 yds a throw, sacked on 5.7% of dropbacks, 1.0 int, 5.0 carries for 30 yds; team 57% pass, lead back 80% of the carries, top target 60%)',
    /ATA \(last 10 read in full\): QB Allen started 8 \(6-2, 24\.5-18\.8; 33\.0 throws, 67% completed, 7\.6 yds a throw, sacked on 5\.7% of dropbacks, 1\.0 int, 5\.0 carries for 30 yds; team 57% pass, lead back 80% of the carries, top target 60%\)/.test(qs), line(qs, /ATA \(last[^\n]*/).slice(0, 260));
  // Backup: 1-1, 16.5-20.5; 28.0, 36/56 = 64%, 340/56 = 6.1, 6/62 = 9.7%, 1.0 int, 2.0 carries for 6; 28/50 = 56% pass, 20/22 = 91%
  check('…Backup started 2 (1-1, 16.5-20.5; 28.0 throws, 64%, 6.1 a throw, sacked on 9.7%, 56% pass, lead back 91%); tonight: Allen is Out — the Backup\'s 2 starts are the sample (small)',
    /· QB Backup started 2 \(1-1, 16\.5-20\.5; 28\.0 throws, 64% completed, 6\.1 yds a throw, sacked on 9\.7% of dropbacks, 1\.0 int, 2\.0 carries for 6 yds; team 56% pass, lead back 91% of the carries, top target 60%\)/.test(qs)
    && /\n {2}tonight: QB Allen is Out — QB Backup's 2 starts above are the sample \(small\)/.test(qs) && clean(qs) && noLines(qs), qs.trim().split('\n').slice(1).map(l => l.slice(-120)));
  // Allen Out and no other starter: a third QB came on for 9 throws in the second-newest game
  const g2 = res.map(([us, them], k) => gm(k, 'A', { us, them, extra: k === 1 ? [row(Q3, A, { 'c/att': '4/9', pyds: 30, sack: 1 })] : [] }));
  const q2 = sec(more(mkD('nfl', g2, { players: [{ ...QA, injuryStatus: 'Injured Reserve' }, Q3] })), 'QUARTERBACK STARTS');
  check('…no other starter: "no start by QB Third in these games (9 passes in relief) — a first start by a backup usually means fewer points…"; the relief appearance listed',
    /ATA \(last 10 read in full\): QB Allen started 10 \(/.test(q2) && /\n {2}in relief lately: QB Third 4\/9 \(2 games ago\)/.test(q2) && /\n {2}tonight: QB Allen is Injured Reserve — no start by QB Third in these games \(9 passes in relief\) — a first start by a backup usually means fewer points, a lower yards-a-throw and more sacks: keep the team total lower and the ranges wider/.test(q2), q2.trim().split('\n').slice(1).map(l => l.slice(0, 130)));
  // (1.26 review) the regular Out and the only other starter (the Backup, 2 starts) on Injured Reserve: his starts are no sample — the
  // next man up is the third quarterback who came on in relief; and one no longer on the side's list (cut or traded) is no sample either
  const g4 = res.map(([us, them], k) => gm(k, k < 8 ? 'A' : 'B', { us, them, extra: k === 1 ? [row(Q3, A, { 'c/att': '4/9', pyds: 30, sack: 1 })] : [] }));
  const q4 = sec(more(mkD('nfl', g4, { players: [{ ...QA, injuryStatus: 'Out' }, { ...QB2, injuryStatus: 'Injured Reserve' }, { ...Q3, injuryStatus: 'Active' }] })), 'QUARTERBACK STARTS');
  check('the other starter hurt too (Injured Reserve): "tonight: QB Allen is Out — no start by QB Third in these games (9 passes in relief)…", never the Backup\'s starts as the sample',
    /\n {2}tonight: QB Allen is Out — no start by QB Third in these games \(9 passes in relief\) — a first start by a backup/.test(q4) && !/QB Backup's 2 starts/.test(q4) && /QB Backup started 2/.test(q4), line(q4, / {2}tonight[^\n]*/));
  const q5 = sec(more(mkD('nfl', g4, { players: [{ ...QA, injuryStatus: 'Out' }, { ...Q3, injuryStatus: 'Active' }] })), 'QUARTERBACK STARTS');
  check('…the Backup no longer on the side\'s list (Real\'s /players lists Allen and QB Third only): no start of his is tonight\'s sample either', /tonight: QB Allen is Out — no start by QB Third in these games \(9 passes in relief\)/.test(q5) && !/QB Backup's 2 starts/.test(q5), line(q5, / {2}tonight[^\n]*/));
  const q6 = sec(more(mkD('nfl', g4, { players: [{ ...QA, injuryStatus: 'Out' }] })), 'QUARTERBACK STARTS');
  check('…/players listing no other quarterback (only the starter, as Real sometimes does): the Backup\'s starts are still the sample', /tonight: QB Allen is Out — QB Backup's 2 starts above are the sample \(small\)/.test(q6), line(q6, / {2}tonight[^\n]*/));
  const g3 = res.map(([us, them], k) => gm(k, 'A', { us, them }));
  check('…one healthy starter in all 10 games → no section', !/QUARTERBACK STARTS/.test(more(mkD('nfl', g3, { players: [QA] }))));
  check('…a Questionable starter: "is listed Questionable — if he sits, …"', /tonight: QB Allen is listed Questionable — if he sits, QB Backup's 2 starts above are the sample \(small\)/.test(sec(more(mkD('nfl', games, { players: [{ ...QA, injuryStatus: 'Questionable' }] })), 'QUARTERBACK STARTS')));
  const live = mkD('nfl', g3, { live: true, players: [QA], stats: { playerBoxScores: [row(QA, A, { 'c/att': '12/19' }), row(QB2, A, { 'c/att': '3/5' }), row(P(51, 'LEC Qb', 'QB', H), H, { 'c/att': '10/14' })] } });
  check('…live with two of a side\'s quarterbacks throwing tonight: "TONIGHT: QB Allen 12/19, QB Backup 3/5" (and the other side\'s one is no line)', /\n {2}TONIGHT: QB Allen 12\/19, QB Backup 3\/5/.test(sec(more(live), 'QUARTERBACK STARTS')) && !/LEC/.test(sec(more(live), 'QUARTERBACK STARTS')), line(sec(more(live), 'QUARTERBACK STARTS'), / {2}TONIGHT[^\n]*/));
}

// ===================================================================== SITUATIONAL FOOTBALL: turnovers and sacks; PER-PLAY EFFICIENCY; DEFENSE VS POSITION
// ATA plays the CLE / LV game three times: ATA turns it over once (a lost fumble), recovers 2 (its own fumbles too), LV recovers 1;
// LEC's three games hold 5 fumbles between them. Quarterbacks: ATA throws 30 and is sacked 3 (pressured 30%), its opponents 35 + 2 (40%);
// LEC 25 + 1 (20%), its opponents 28 + 4 (45%).
const sfGames = sport => {
  const adv = o => (sport === 'nfl' ? o : undefined);
  const qbA = P(1, 'QB One', 'QB'), qbO = P(91, 'Opp Qb', 'QB', 0), qbH = P(51, 'LEC Qb', 'QB', H), rbA = P(2, 'RB One', 'RB'), rbO = P(92, 'Opp Back', 'RB', 0), rbH = P(52, 'LEC Back', 'RB', H);
  const ga = [0, 1, 2].map(k => mkGame(100 + k, A, { sport, ago: 7 * (k + 1), tb: { yds: 330, to: 1, int: 0, fr: 2, sack: 2 }, otb: { yds: 300, to: 0, int: 0, fr: 1, sack: 3 },
    rows: [row(qbA, A, { 'c/att': '20/30', pyds: 220, sack: 3, car: 3, ruyds: 10, rutd: 1, fl: 1 }, adv({ 'pup%': 30 })), row(rbA, A, { car: 22, ruyds: 90 })],
    orows: [{ ...row(qbO, 0, { 'c/att': '22/35', pyds: 240, pavg: 6.9, pyac: 100, ptd: 1, int: 0, rtg: 90.1, car: 2, ruyds: 8, ruavg: 4, rutd: 1, sack: 2, fl: 1 }, adv({ 'pup%': 40 })), teamId: 'opp' }, { ...row(rbO, 0, { car: 23, ruyds: 95, tgt: 4 }), teamId: 'opp' }] }));
  const hTo = [[{ to: 2, int: 1, fr: 1 }, { to: 1, int: 1, fr: 1 }], [{ to: 2, int: 1, fr: 1 }, { to: 1, int: 1, fr: 1 }], [{ to: 1, int: 0, fr: 1 }, { to: 0, int: 1, fr: 0 }]];
  const gh = [0, 1, 2].map(k => mkGame(200 + k, H, { sport, home: true, ago: 7 * (k + 1), tb: { yds: 300, sack: 4, ...hTo[k][0] }, otb: { yds: 280, sack: 1, ...hTo[k][1] },
    rows: [row(qbH, H, { 'c/att': '15/25', pyds: 160, sack: 1, car: 4, ruyds: 15 }, adv({ 'pup%': 20 })), row(rbH, H, { car: 26, ruyds: 100 })],
    orows: [{ ...row(qbO, 0, { 'c/att': '18/28', pyds: 190, sack: 4, car: 2, ruyds: 5 }, adv({ 'pup%': 45 })), teamId: 'opp' }, { ...row(rbO, 0, { car: 30, ruyds: 110 }), teamId: 'opp' }] }));
  return [...ga, ...gh];
};
{
  const txt = more(mkD('nfl', sfGames('nfl'))), sf = sec(txt, 'SITUATIONAL FOOTBALL');
  // ATA ×3: interceptions 0-0; fumbles: lost 1 a game, took 0; recovered 6 of 9; at an even split (0 + ½·(0 − 9)) / 3 = −1.5
  check('turnovers (the CLE / LV game three times): margin −1.0 a game = interceptions +0.0 + fumbles −1.0 (lost 1.0); recovered 6 of the 9 fumbles (67%); at an even split of loose balls −1.5 a game',
    /\n {2}turnovers: margin -1\.0 a game = interceptions \+0\.0 \(took 0\.0, threw 0\.0\) \+ fumbles -1\.0 \(took 0\.0, lost 1\.0\) · recovered 6 of the 9 fumbles in its games \(67%\) · at an even split of loose balls the margin would be -1\.5 a game — the rest is recovery luck that rarely carries over/.test(sf), line(sf, / {2}turnovers[^\n]*/));
  // LEC: interceptions took 1 + 1 + 0, threw 1 + 1 + 1; fumbles lost 1 + 1 + 0 (turnovers less the interceptions thrown); per game fumbles max(recoveries, lost) = 2, 2, 1 → 5
  check('…LEC with only 5 fumbles in its games: no recovery rate, no even-split margin', /LEC \(last 3\)[^\n]*\n {2}turnovers: margin -1\.0 a game = interceptions -0\.3 \(took 0\.7, threw 1\.0\) \+ fumbles -0\.7 \(took 0\.0, lost 0\.7\) · 5 fumbles in its games: too few for a recovery rate — read the fumble part loosely/.test(sf) && !/LEC[^#]*even split/.test(sf.slice(sf.indexOf('LEC (last'))), line(sf.slice(sf.indexOf('LEC (last')), / {2}turnovers[^\n]*/));
  // sacks: league 30 sacks on 384 dropbacks = 7.8125%; ATA allows (9 + 50·L)/(99 + 50), LEC makes (12 + 50·L)/(96 + 50) → ATA's QB tonight r = rA·rC / L
  const L = 30 / 384, rA = (9 + 50 * L) / 149, rCh = (12 + 50 * L) / 146, rAh = (3 + 50 * L) / 128, rCa = (6 + 50 * L) / 161;
  const xA = (rA * rCh) / L, xH = (rAh * rCa) / L;
  check(`sacks: ATA allows one on 9.1% of its 99 dropbacks (pressured on 30%), gets one on 5.4% of the opponents' 111 (pressures 40%) · tonight vs LEC: ≈${(100 * xA).toFixed(1)}% of ≈33.0 dropbacks → about ${(xA * 33).toFixed(1)} sacks taken (league 7.8%)`,
    new RegExp(`ATA \\(last 3\\)[^\\n]*(?:\\n {2}turnovers[^\\n]*)?\\n {2}sacks: allows one on 9\\.1% of its 99 dropbacks \\(pressured on 30%\\), gets one on 5\\.4% of the opponents' 111 \\(pressures 40%\\) · tonight vs LEC: ≈${(100 * xA).toFixed(1).replace('.', '\\.')}% of ≈33\\.0 dropbacks → about ${(xA * 33).toFixed(1).replace('.', '\\.')} sacks taken \\(both rates pulled toward the league's 7\\.8% by sample\\)`).test(sf) && (100 * xA).toFixed(1) === '12.1' && (xA * 33).toFixed(1) === '4.0', line(sf, / {2}sacks[^\n]*/));
  check(`…LEC's quarterback: ≈${(100 * xH).toFixed(1)}% of ≈26.0 → about ${(xH * 26).toFixed(1)}`, new RegExp(`LEC[^#]*sacks: allows one on 3\\.8% of its 78 dropbacks \\(pressured on 20%\\), gets one on 12\\.5% of the opponents' 96 \\(pressures 45%\\) · tonight vs ATA: ≈${(100 * xH).toFixed(1).replace('.', '\\.')}% of ≈26\\.0 dropbacks → about ${(xH * 26).toFixed(1).replace('.', '\\.')} sacks taken`).test(sf), line(sf.slice(sf.indexOf('LEC (last')), / {2}sacks[^\n]*/));
  const sfc = sec(more(mkD('ncaaf', sfGames('ncaaf'))), 'SITUATIONAL FOOTBALL');
  check('…college (no pup% in Real\'s box): the sack rates and the matchup, no pressure text', /sacks: allows one on 9\.1% of its 99 dropbacks, gets one on 5\.4% of the opponents' 111 · tonight vs LEC/.test(sfc) && !/pressur/.test(sfc.split('\n').slice(2).join('\n')), line(sfc, / {2}sacks[^\n]*/));
  check('…nothing undefined / NaN, no lines from the season-feed rows', clean(sf + sfc) && noLines(sf + sfc));

  // PER-PLAY EFFICIENCY (brief): ATA 30 throws + 25 carries = 55 plays a game, its opponents 35 + 25 = 60; LEC 25 + 30 = 55, its opponents 28 + 32 = 60
  // league: 12 team-games (6 of 55, 6 of 60) → 57.5; ATA tonight 55 × 60 / 57.5 = 57.4, passes 30/55 = 55% → 31.3 throws, 26.1 runs; 330/55 = 6.00 yards a play → 344 yards
  const br = S.brief(mkD('nfl', sfGames('nfl'))), pe = sec(br, 'PER-PLAY EFFICIENCY');
  check('PER-PLAY EFFICIENCY: ATA plays tonight ≈ 57.4 (its 55.0 a game × LEC\'s opponents 60.0 / 57.5 typical in every game read (12 team-games)) · passes on 55% → ≈ 31.3 throws, 26.1 runs · ≈ 344 yards',
    /ATA plays tonight ≈ 57\.4 \(its 55\.0 a game × LEC's opponents 60\.0 \/ 57\.5 typical in every game read \(12 team-games\)\) · passes on 55% → ≈ 31\.3 throws, 26\.1 runs before the game script · × its 6\.00 yards a play ≈ 344 yards/.test(pe), line(pe, /ATA plays tonight[^\n]*/));
  check('…LEC ≈ 57.4, passes on 45% → ≈ 26.1 throws, 31.3 runs', /LEC plays tonight ≈ 57\.4 \(its 55\.0 a game × ATA's opponents 60\.0 \/ 57\.5 typical[^)]*\)\) · passes on 45% → ≈ 26\.1 throws, 31\.3 runs/.test(pe), line(pe, /LEC plays tonight[^\n]*/));
  check('…the 1.25 lines are still there, first', /ATA — last 3: yards\/play 6\.00 \(allowed 5\.00\) · plays\/game 55\.0 \(opponents 60\.0\)/.test(pe) && pe.indexOf('ATA — last 3') < pe.indexOf('plays tonight'), line(pe, /ATA — last[^\n]*/));
  // DEFENSE VS POSITION: an opposing quarterback's line keeps its rushing TDs, sacks and lost fumbles (labels 11–13; 9 used to be kept)
  const dv = sec(br, 'DEFENSE VS POSITION');
  // (1.84.45, told C: the rating is worked out from the position's own throws — 22 of 35 for 240 and a touchdown: 92.6 —, no longer the rows' ratings added up; the made-up row says 90.1)
  check('DEFENSE VS POSITION (football): 14 labels a position — the QB line now has rutd, sack and fl', /QB: c\/att 22\.0, pyds 240\.0, pavg 6\.9, pyac 100\.0, ptd 1\.0, int 0\.0, rtg 92\.6, car 2\.0, ruyds 8\.0, ruavg 4\.0, rutd 1\.0, sack 2\.0, fl 1\.0/.test(dv), line(dv, /QB: [^\n]*/));
  check('…nothing undefined / NaN in the briefing, no lines from the season-feed rows', clean(pe + dv) && noLines(br), [clean(pe + dv), noLines(br)]);
}

// ===================================================================== PER-PLAY EFFICIENCY, college: yards a play by opponent tier
{
  // ATA: 3 games against ranked opponents (5.0 a play, allowed 6.0), 3 against standings teams under .500 (6.5 / 5.0), 3 against small programs (8.0 / 4.0)
  const qb = P(1, 'QB One', 'QB'), rb = P(2, 'RB One', 'RB'), oq = P(91, 'Opp Qb', 'QB', 0), ob = P(92, 'Opp Back', 'RB', 0);
  const rows = [row(qb, A, { 'c/att': '20/30' }), row(rb, A, { car: 30 })], orows = [{ ...row(oq, 0, { 'c/att': '20/30' }), teamId: 'opp' }, { ...row(ob, 0, { car: 30 }), teamId: 'opp' }];
  const Y = { strong: [300, 360], mid: [390, 300], small: [480, 240] }, kinds = ['strong', 'strong', 'strong', 'mid', 'mid', 'mid', 'small', 'small', 'small'];
  const games = kinds.map((k, i) => mkGame(400 + i, A, { sport: 'ncaaf', ago: 7 * (i + 1), opp: 700 + i, oppRank: k === 'strong' ? 10 + i : 0, tb: { yds: Y[k][0] }, otb: { yds: Y[k][1] }, rows, orows }));
  const standings = { tables: { c1: { rows: [703, 704, 705].map(id => ({ id, w: 3, l: 5 })) } } };
  const pe = sec(S.brief(mkD('ncaaf', games, { standings, game: { homeTeamRank: 15 } })), 'PER-PLAY EFFICIENCY');
  check('college by opponent: vs strong (3g) 5.0 yds a play, allowed 6.0 · vs average (3g) 6.5 / 5.0 · vs smaller programs (3g) 8.0 / 4.0 — tonight it faces a strong opponent (LEC ranked)',
    /ATA — last 9: [^\n]*\n {2}by opponent: vs strong \(3g\) 5\.0 yds a play, allowed 6\.0 · vs average \(3g\) 6\.5 yds a play, allowed 5\.0 · vs smaller programs \(3g\) 8\.0 yds a play, allowed 4\.0 — tonight it faces a strong opponent/.test(pe), line(pe, / {2}by opponent[^\n]*/));
  const pe2 = sec(S.brief(mkD('ncaaf', games, { standings })), 'PER-PLAY EFFICIENCY');
  check('…an unranked opponent Real has no record of, in college: "a smaller program"', /— tonight it faces a smaller program$/m.test(pe2), line(pe2, / {2}by opponent[^\n]*/).slice(-60));
  const pn = sec(S.brief(mkD('nfl', games.map(g => ({ ...g, meta: { ...g.meta, sport: 'nfl' } })), { standings })), 'PER-PLAY EFFICIENCY');
  check('…the NFL gets no tier line (no smaller programs; points by tier are in SCORING BASELINE)', !!pn && !/by opponent/.test(pn));
  check('(1.27) the heading promises the by-opponent rows only when a side has one: college with them says so; college without them (too few games a tier) doesn\'t',
    /^# PER-PLAY EFFICIENCY \([^\n]*; by opponent: yards a play against each kind of opponent\)/m.test(pe) && (pc => !!pc && !/by opponent/.test(pc))(sec(S.brief(mkD('ncaaf', games.slice(0, 2).concat(games.filter(g => g.meta.homeTeamId === H || g.meta.awayTeamId === H)), { standings })), 'PER-PLAY EFFICIENCY')));
}

// ===================================================================== the learner and the prompt: the asks these sections answer
{
  const ASK = [['nfl', 'RED-ZONE TOUCHES', 'RED-ZONE TOUCHES'], ['nfl', 'GOAL-LINE CARRIES', 'RED-ZONE TOUCHES'], ['ncaaf', 'RED-ZONE USAGE', 'RED-ZONE TOUCHES'], ['nfl', 'INSIDE THE N TOUCHES', 'RED-ZONE TOUCHES'],
    ['nfl', 'BACKUP-QB SPLITS', 'QUARTERBACK STARTS'], ['ncaaf', 'QB CHANGE', 'QUARTERBACK STARTS'], ['nfl', 'TURNOVER LUCK', 'SITUATIONAL FOOTBALL'], ['nfl', 'FUMBLE RECOVERY', 'SITUATIONAL FOOTBALL'], ['nfl', 'PASS RUSH MATCHUP', 'SITUATIONAL FOOTBALL'],
    ['nfl', 'PLAY VOLUME', 'PER-PLAY EFFICIENCY'], ['ncaaf', 'OFFENSIVE TEMPO', 'PER-PLAY EFFICIENCY']];
  check('FIX_BUILT: the asks these sections answer find them (NFL and college)', ASK.every(([sp, n, to]) => S.fixCover(n, sp) === to), ASK.filter(([sp, n, to]) => S.fixCover(n, sp) !== to).map(([sp, n]) => `${sp} ${n} → ${S.fixCover(n, sp)}`));
  check('…never in another sport (no red-zone touches in basketball, no tempo row for hockey)', S.fixCover('RED-ZONE TOUCHES', 'nba') === null && S.fixCover('PLAY VOLUME', 'nhl') === null && S.fixCover('SACK RATE', 'soccer') === null);
  const fb = (S.READING_SYSTEM.match(/\n {2}· Football — [^\n]*/) || [''])[0];
  check('READING_SYSTEM\'s football bullet names the new and deepened pieces with what they feed', /RED-ZONE TOUCHES \(who gets the carries and targets inside the 20 and the 10: anytime-touchdown props/.test(fb) && /QUARTERBACK STARTS \(who started each recent game/.test(fb) && /targets a route and route share/.test(fb) && /the 'without' line/.test(fb) && /lean on the expected margin/.test(fb) && /sack rate per dropback/.test(fb) && /PER-PLAY EFFICIENCY's plays tonight/.test(fb) && /\(college\) PER-PLAY EFFICIENCY's by-opponent row, where a side has one/.test(fb), fb.length); // (1.27: "where a side has one" — the row isn't always there)
}

const crashed = Object.values(S.diag.items || {}).filter(it => /reading section crashed|play-by-play reading crashed|Play-by-play detail could not be read/i.test(it.kind)).map(it => `${it.kind}: ${it.detail}`);
check('no reading section crashed in this file', !crashed.length, crashed);
// ===================================================================== (1.31) TARGET & CARRY SHARE: the main target in lean games
// ten games: in four ATA scored 14 (WR One 12 targets, 7 catches, 60 yards — the team 29), in six it scored 27 (WR One 8 of 25, 80 yards)
{
  const lean = k => k === 1 || k === 3 || k === 5 || k === 7;
  const rowsFor = k => ataRows().map(r => (r.playerId === PL.wr1.id && lean(k) ? row(PL.wr1, A, { tgt: 12, rec: 7, reyds: 60 }, { rout: 30 }) : r));
  const g10 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => mkGame(300 + k, A, { ago: 7 * (k + 1), us: lean(k) ? 14 : 27, rows: rowsFor(k) }));
  const tc = sec(more(mkD('nfl', g10)), 'TARGET & CARRY SHARE');
  check('(1.31) the main target in lean games: "WR One when ATA scored 17 or fewer (4 games): 41% of the targets, 12.0 targets and 60.0 yards a game, the team 29.0 targets · in its other 6: 32%, 8.0 and 80.0, the team 25.0"',
    /\n {2}WR One when ATA scored 17 or fewer \(4 games\): 41% of the targets, 12\.0 targets and 60\.0 yards a game, the team 29\.0 targets · in its other 6: 32%, 8\.0 and 80\.0, the team 25\.0/.test(tc), line(tc, / {2}WR One when[^\n]*/));
  check('…the heading says what the line is for', /the main target's share when his side scored 17 or fewer — whether a struggling offence still runs through him/.test(tc));
  const one = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => mkGame(300 + k, A, { ago: 7 * (k + 1), us: k === 1 ? 14 : 27, rows: rowsFor(k) }));
  check('…one lean game only (under 2 each side) → no line; nothing undefined', !/when ATA scored 17 or fewer/.test(sec(more(mkD('nfl', one)), 'TARGET & CARRY SHARE')) && clean(tc) && noLines(tc));
  const crashed = Object.values(S.diag.items || {}).filter(it => /reading section crashed/i.test(it.kind) && /lean games/.test(it.detail || ''));
  check('…no crash noted', !crashed.length, crashed);
}

done();
