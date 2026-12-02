// 1.26 — Grok's soccer readings (Batch 4), each with its numbers worked out by hand:
//  SHOTS, XG & XA BY PLAYER (moreReadings, new: each player's shots, on target, non-penalty xG and xA per 90 and his share of the team's,
//  penalties out of xG by the play-by-play's pk at 0.76 each, minutes a start and what they give, tonight's XI / bench, live: tonight's
//  line), SUBSTITUTIONS deepened (each starter's minutes a start — full 90s, usual exit, the earliest, "likely hurt", sent off, a quick
//  turnaround — and the regular subs' output off the bench), TRAILING-SIDE PRESSURE's corners by score state (estimated from the shots
//  by state × each side's own corners a shot — Real's feed has no corner plays), PENALTIES & SET-PIECE TAKERS' base rate from every
//  match on file, each side's rate pulled toward it, tonight's chances and the taker's goals from the spot.
// The boxes and summaries are made up but shaped like Real's (player rows: min, goal, ast, xG, xGOT, xA, chance, sot, bcc; position
// G / D / M / F; started 0 everywhere — starts from the team box lineup; subMinutes by player id; team box chance, sot, xG, xA, cor;
// season-feed rows carry Real's lines, which are never read). Plain Node, no installs; the real script through tests/_script.js.
const { load, check, done } = require('./_script');
const S = load(['moreReadings', 'stateReadings', 'fixCover', 'READING_SYSTEM', 'diag']);
const A = 11, H = 22, NOW = new Date('2026-11-30T19:45:00Z');
const tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const days = n => new Date(+NOW - n * 864e5).toISOString();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const line = (txt, re) => (txt.match(re) || [''])[0];
const clean = txt => !/undefined|NaN|Infinity|\[object/.test(txt);
const noLines = txt => !/13\.25|333\.25|555/.test(txt);
const esc = x => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const has = (txt, s) => txt.includes(s);
const pl = (id, name, position) => ({ id, displayName: name, firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' '), position });
const XI = t => Array.from({ length: 11 }, (_, k) => pl(t * 100 + k + 1, `${tk(t)} Starter${k + 1}`, k === 0 ? 'G' : k < 5 ? 'D' : k < 8 ? 'M' : k === 9 ? 'M' : 'F'));
const BENCH = t => Array.from({ length: 5 }, (_, k) => pl(t * 100 + 50 + k, `${tk(t)} Sub${k + 1}`, 'M'));
// each outfield starter's line in every match: Starter9 the striker (90', 4 shots, 2 on target, xG 0.6, xA 0.1), Starter10 a winger off at
// 60' (2 shots, 1 on target, xG 0.2, xA 0.3), Starter11 off at 75' (1 shot, xG 0.1, xA 0.1), the rest 90' and nothing; Sub1 on at 60' (30',
// 1 shot on target, xG 0.1 — a goal in the newest match), Sub2 on at 75' (15', nothing); the keeper's row has keeper columns only
const LINE = { 9: { min: '90', chance: '4', sot: '2', xG: '0.60', xA: '0.10', goal: 1, ast: 0, bcc: 1 }, 10: { min: '60', chance: '2', sot: '1', xG: '0.20', xA: '0.30', goal: 0, ast: 1, bcc: 2 }, 11: { min: '75', chance: '1', sot: '0', xG: '0.10', xA: '0.10', goal: 0, ast: 0 } };
const rowsOf = (tid, k, zero) => {
  const xi = XI(tid), b = BENCH(tid), z = o => (zero ? Object.fromEntries(Object.entries(o).map(([l, v]) => [l, l === 'min' ? v : 0])) : o);
  return [{ playerId: xi[0].id, teamId: tid, player: xi[0], position: 'G', started: 0, minutes: 90, statValues: sv({ save: '2', ga: '1', xGOTA: '1.10', dives: '1' }) },
    ...xi.slice(1).map((p, j) => ({ playerId: p.id, teamId: tid, player: p, position: p.position, started: 0, minutes: +(LINE[j + 2]?.min || 90), statValues: sv(z({ min: '90', goal: 0, ast: 0, xG: '0', xGOT: '0', xA: '0', chance: '0', sot: '0', bcc: 0, ...(LINE[j + 2] || {}) })) })),
    { playerId: b[0].id, teamId: tid, player: b[0], position: 'M', started: 0, minutes: 30, statValues: sv(z({ min: '30', goal: k === 0 ? 1 : 0, ast: 0, xG: '0.10', xA: '0', chance: '1', sot: '1' })) },
    { playerId: b[1].id, teamId: tid, player: b[1], position: 'M', started: 0, minutes: 15, statValues: sv(z({ min: '15', goal: 0, ast: 0, xG: '0', xA: '0', chance: '0', sot: '0' })) }];
};
const metas = [], deep = {};
const mk = (id, tid, home, us, them, ago, o = {}) => {
  const opp = 900 + id, xi = XI(tid), bench = BENCH(tid).map((p, k) => (k < 2 ? { ...p, subOnMinute: k === 0 ? "60'" : "75'" } : p));
  const zero = !!o.zero, tb = zero ? { pos: 0, goal: 0, xG: '0', xA: '0', sot: '0', chance: '0', cor: 0 } : { pos: 55, goal: us, xG: '1.40', xA: '0.90', sot: '5', chance: '13', cor: 6 };
  const me = { teamId: tid, statValues: sv(tb), lineup: Object.fromEntries(xi.map((p, k) => [String(k + 1), p])), formationUsed: '4231', bench,
    subMinutes: { [xi[9].id]: { subOffMinute: "60'" }, [xi[10].id]: { subOffMinute: "75'" }, [bench[0].id]: { subOnMinute: "60'" }, [bench[1].id]: { subOnMinute: "75'" } } };
  const op = { teamId: opp, statValues: sv(zero ? { chance: '0', cor: 0 } : { pos: 45, goal: them, xG: '0.90', sot: '3', chance: '9', cor: 4 }), lineup: {}, bench: [] };
  deep[id] = { gameBoxScore: { teamBoxScores: home ? [op, me] : [me, op], periods: [] }, playerBoxScores: rowsOf(tid, id % 100, zero), metadata: { scorers: { goals: { away: [], home: [] }, redCards: { away: [], home: [] } } } };
  metas.push({ id, sport: 'soccer', season: 2026, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? tid : opp, awayTeamId: home ? opp : tid, homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, pointSpread: -13.25, overUnder: 333.25, awayMoneyline: 555 });
};
[[2, 0, 4], [3, 1, 8], [1, 1, 12], [0, 1, 17], [2, 1, 22], [1, 0, 27]].forEach(([us, them, ago], k) => mk(100 + k, A, k % 2 === 0, us, them, ago));
mk(106, A, true, 0, 0, 32, { zero: true }); // a match Real has no stats for: an all-zero box — left out everywhere
[[0, 0, 6], [1, 2, 13], [0, 3, 20], [1, 1, 27], [2, 2, 34], [0, 1, 41]].forEach(([us, them, ago], k) => mk(200 + k, H, k % 2 === 1, us, them, ago));
const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
// the play-by-play summaries' score states (stateExtras' shape) and penalties: ATA scored a penalty (Starter9, 30') in match 100, conceded
// one (missed) in 101; LEC conceded two in 200 and 201 (one scored); match 102–105 have no summary
const st5 = (m, s) => ({ m, s, o: [0, 0, 0, 0, 0], x: [0, 0, 0, 0, 0], g: [0, 0, 0, 0, 0] });
const stA = () => ({ a: st5([0, 20, 50, 20, 0], [0, 6, 10, 4, 0]), h: st5([0, 20, 50, 20, 0], [0, 2, 5, 3, 0]) });
const pbp = {
  100: { a: A, h: 1000, pv: 1, st: stA(), pk: [['a', 1109, 1, 30]], gl: [] }, 101: { a: A, h: 1001, pv: 1, st: stA(), pk: [['h', 7777, 0, 70]], gl: [] },
  200: { a: 1200, h: H, pv: 1, st: stA(), pk: [['a', 950, 1, 20]], gl: [] }, 201: { a: 1201, h: H, pv: 1, st: stA(), pk: [['a', 951, 0, 50]], gl: [] },
};
// every soccer match on file play by play (the league pool): 20 matches, a penalty in 5 of them (4 scored)
const pool = Array.from({ length: 20 }, (_, k) => ({ a: 5000 + k, h: 5100 + k, pv: 1, pk: k < 5 ? [[k % 2 ? 'a' : 'h', 6000 + k, k < 4 ? 1 : 0, 40]] : [] }));
const xiA = XI(A), tonightA = [...xiA.slice(0, 9), xiA[10], BENCH(A)[4]]; // ATA's posted XI: Starter10 on the bench, Sub5 starts
const mkD = (o = {}) => {
  const stats = { gameBoxScore: { teamBoxScores: [{ teamId: A, lineup: Object.fromEntries((o.xi || tonightA).map((p, k) => [String(k + 1), p])), formationUsed: '433', bench: [xiA[9], ...BENCH(A).slice(0, 4)], statValues: [] }, { teamId: H, lineup: {}, bench: [], statValues: [] }] },
    playerBoxScores: o.now || [], metadata: { scorers: { goals: { away: [], home: [] } } } };
  const game = { id: 1, sport: 'soccer', season: 2026, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H };
  const keep = o.keep ? new Set(o.keep) : null, dp = keep ? Object.fromEntries(Object.entries(deep).filter(([id]) => keep.has(+id))) : deep;
  return { game, live: !!o.live, stats, players: { players: [] }, teamIds: [A, H], deep: dp, key: [], feeds: [], teamData: [null, { games: of(A) }, null, null, { games: of(H) }, null], teamFeeds: [{ games: of(A) }, { games: of(H) }],
    flow: { sched: {}, perTeam: {}, sums: {} }, extra: { pbp: o.pbp || pbp, tags: {} } };
};
const more = d => { const L = []; S.moreReadings(d, L, { tk, when: NOW, sport: 'soccer', solo: false, game: d.game }); return L.join('\n'); };
const state = (d, pools = { pbp: pool }) => { const L = []; S.stateReadings(d, L, { tk, sport: 'soccer', solo: false, game: d.game, pools }); return L.join('\n'); };
const f1 = v => v.toFixed(1), f2 = v => v.toFixed(2);

// ===================================================================== SHOTS, XG & XA BY PLAYER
{
  const txt = more(mkD()), sx = sec(txt, 'SHOTS, XG & XA BY PLAYER');
  check('SHOTS, XG & XA BY PLAYER: ATA\'s team line over the 6 matches with stats (the all-zero box left out)', has(sx, 'ATA (last 6 read in full): 13.0 shots a match, 5.0 on target, xG 1.40, xA 0.90'), line(sx, /ATA \(last[^\n]*/));
  // (1.26 review) a team box carrying xA '0' while its players' rows carry real xA (as in Real's captured soccer stats__4): the players' sum
  // (0.10 + 0.30 + 0.10 = 0.50 a match), never "xA 0.00"
  { const d0 = mkD(), dz = JSON.parse(JSON.stringify(d0.deep));
    for (const full of Object.values(dz)) for (const t of full.gameBoxScore.teamBoxScores) if (t.teamId === A) t.statValues = t.statValues.map(q => (q.label === 'xA' ? { ...q, value: '0' } : q));
    const sz = sec(more({ ...d0, deep: dz }), 'SHOTS, XG & XA BY PLAYER');
    check('…a team box with xA "0" beside players\' real xA: the team line takes the players\' sum — "xG 1.40, xA 0.50", not 0.00', has(sz, 'ATA (last 6 read in full): 13.0 shots a match, 5.0 on target, xG 1.40, xA 0.50'), line(sz, /ATA \(last[^\n]*/)); }
  // Starter9: 540', 24 shots of the team's 78 (31%), 12 on target of 30 (40%), xG 3.6 less one penalty (0.76) → 2.84 → 0.47 a 90; xA 0.6 → 0.10
  const s9 = line(sx, / {2}ATA Starter9[^\n]*/), npx = (3.6 - 0.76) * 90 / 540;
  check(`the striker: 4.0 shots/90 (31% of the team's), 2.0 on target/90 (40%), npxG ${f2(npx)}/90 (1 pen taken; xG incl. any penalties in 4 of his matches), xA 0.10/90 — penalties out of xG once`,
    has(s9, `ATA Starter9 F: 4.0 shots/90 (31% of the team's), 2.0 on target/90 (40%), npxG ${f2(npx)}/90 (1 pen taken; xG incl. any penalties in 4 of his matches), xA 0.10/90 · 6 goals, 0 assists, 6 big chances created in 540' (6 apps, 6 starts)`) && f2(npx) === '0.47', s9);
  check('…he starts tonight; ~90\' a start → ~4.0 shots, ~2.0 on target, npxG ~0.47, xA ~0.10', has(s9, ` · starts tonight · ~90' a start → ~4.0 shots, ~2.0 on target, npxG ~${f2(npx)}, xA ~0.10`), s9);
  // Starter10: 360', 12 shots (15%), 6 on target (20%), xG 1.2 → 0.30, xA 1.8 → 0.45; on the bench tonight; ~60' a start
  const s10 = line(sx, / {2}ATA Starter10[^\n]*/);
  check('the winger off at 60\': 3.0 shots/90 (15%), 1.5 on target/90 (20%), npxG 0.30/90, xA 0.45/90 in 360\' — on the bench tonight, ~60\' a start → ~2.0 shots, ~1.0 on target, npxG ~0.20, xA ~0.30',
    has(s10, "ATA Starter10 M: 3.0 shots/90 (15% of the team's), 1.5 on target/90 (20%), npxG 0.30/90 (xG incl. any penalties in 4 of his matches), xA 0.45/90 · 0 goals, 6 assists, 12 big chances created in 360' (6 apps, 6 starts)") && has(s10, " · on the bench tonight · ~60' a start → ~2.0 shots, ~1.0 on target, npxG ~0.20, xA ~0.30"), s10);
  check('…a sub: per appearance ("~30\' an appearance"), thin under 270\', on the bench tonight; no keeper row, no player without a shot or an xA; nothing undefined / NaN; no line from the season-feed rows',
    /ATA Sub1 M: 3\.0 shots\/90[^\n]*in 180' \(6 apps, 0 starts\) — thin · on the bench tonight · ~30' an appearance → ~1\.0 shots/.test(sx) && !/ATA Starter2 /.test(sx) && !/Starter1 [GM]?:/.test(sx) && !/ATA Starter1\b[^0-9]/.test(sx) && clean(sx) && noLines(txt), line(sx, / {2}ATA Sub1[^\n]*/));
  check('…LEC\'s eleven is not posted: no starts / bench marks on its lines', /LEC \(last 6 read in full\)/.test(sx) && !/LEC Starter9[^\n]*(starts tonight|bench tonight|squad)/.test(sx), line(sx, / {2}LEC Starter9[^\n]*/));
  // live: tonight's box line for the striker
  const lt = sec(more(mkD({ live: true, now: [{ playerId: 1109, teamId: A, player: xiA[8], position: 'F', minutes: 55, statValues: sv({ min: '55', chance: '2', sot: '1', xG: '0.41', xA: '0' }) }] })), 'SHOTS, XG & XA BY PLAYER');
  check('live: "tonight: 2 shots, 1 on target, xG 0.41, xA 0.00 in 55\'" on his line', has(line(lt, / {2}ATA Starter9[^\n]*/), " · tonight: 2 shots, 1 on target, xG 0.41, xA 0.00 in 55'"), line(lt, / {2}ATA Starter9[^\n]*/).slice(-80));
  check('one match with stats a side → no section', !sec(more(mkD({ keep: [100, 200] })), 'SHOTS, XG & XA BY PLAYER'));
}

// ===================================================================== SUBSTITUTIONS: minutes a start, off the bench
{
  const sb = sec(more(mkD()), 'SUBSTITUTIONS'), ms = line(sb, / {2}ATA minutes a start[^\n]*/);
  check('minutes a start uses tonight\'s posted XI (keeper left out): Starter10 is not in it, Sub5 is — "no start in the last 6 read"', /^ {2}ATA minutes a start \(tonight's XI, last 7 read in full\): /.test(ms) && !/Starter1 \d/.test(ms) && !/Starter10/.test(ms) && has(ms, 'ATA Sub5 no start in the last 7 read'), ms.slice(0, 200));
  check('Starter11 off at 75\' every time → "0/7 full 90s, else off ~75\' → ~75\'"; Starter2 → "7/7 full 90s → ~90\'"', has(ms, "ATA Starter11 0/7 full 90s, else off ~75' → ~75'") && has(ms, "ATA Starter2 7/7 full 90s → ~90'"), ms);
  const ms2 = line(sec(more(mkD({ xi: [] })), 'SUBSTITUTIONS'), / {2}ATA minutes a start[^\n]*/);
  check('no XI posted → the usual eleven: Starter10 "0/7 full 90s, else off ~60\' → ~60\'"', /\(the usual eleven, last 7 read in full\)/.test(ms2) && has(ms2, "ATA Starter10 0/7 full 90s, else off ~60' → ~60'"), ms2.slice(0, 160));
  // some boxes carry no substitution minutes: the box minutes say when he came off; a box still in play ("-", minutes 1) is no minute
  const noSub = mkD({ xi: [] }); noSub.deep = JSON.parse(JSON.stringify(noSub.deep)); for (const f of Object.values(noSub.deep)) for (const t of f.gameBoxScore.teamBoxScores) delete t.subMinutes;
  const ms3 = line(sec(more(noSub), 'SUBSTITUTIONS'), / {2}ATA minutes a start[^\n]*/);
  check('no substitution minutes in the boxes: Starter10\'s box minutes (60) are his exit — "0/7 full 90s, else off ~60\' → ~60\'"', has(ms3, "ATA Starter10 0/7 full 90s, else off ~60' → ~60'") && has(ms3, "ATA Starter2 7/7 full 90s → ~90'"), ms3.slice(0, 160));
  const live = mkD({ xi: [] }); live.deep = JSON.parse(JSON.stringify(live.deep)); for (const f of Object.values(live.deep)) for (const b of f.playerBoxScores) { b.minutes = 1; for (const q of b.statValues) if (q.label === 'min') q.value = '-'; }
  const ms4 = line(sec(more(live), 'SUBSTITUTIONS'), / {2}ATA minutes a start[^\n]*/), sx4 = sec(more(live), 'SHOTS, XG & XA BY PLAYER');
  check('boxes still in play (min "-", minutes 1): minutes from the substitution minutes, never "~1\'"; no per-90 numbers from them', has(ms4, "ATA Starter10 0/7 full 90s, else off ~60' → ~60'") && !/~1'/.test(ms4) && !sx4, ms4.slice(0, 120));
  const bo = line(sb, / {2}ATA off the bench[^\n]*/);
  check('off the bench: Sub1 ×6 (~60\') — 180\' off the bench: 6 shots, xG 0.60, 1 goal (3.0 shots / 0.30 xG per 90) — the all-zero match\'s line counts its minutes only',
    has(bo, "ATA Sub1 ×7 (~60') — 210' off the bench: 6 shots, xG 0.60, 1 goal (2.6 shots / 0.26 xG per 90)"), bo);
  check('…Sub2 (on at 75\') listed with its 105\'; nothing undefined', has(bo, "ATA Sub2 ×7 (~75') — 105' off the bench: 0 shots, xG 0.00, 0 goals") && clean(sb), bo);
  check('the existing first line is unchanged', /ATA \(last 7\): 2\.0 subs a match, first one around 60'/.test(sb), line(sb, /ATA \(last[^\n]*/).slice(0, 80));
}
{ // turnaround split: ATA's three newest starts each came 3 days after its previous match (off at 50'), the others after 6 (off at 70')
  const metas2 = [], deep2 = {};
  for (let k = 0; k < 6; k++) {
    const id = 300 + k, ago = k < 4 ? 3 * (k + 1) : 12 + 6 * (k - 3), off = k < 3 ? "50'" : "70'", xi = XI(A);
    deep2[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ chance: '10', cor: 5 }), lineup: Object.fromEntries(xi.map((p, j) => [String(j + 1), p])), bench: [], subMinutes: { [xi[9].id]: { subOffMinute: off } } }, { teamId: 990 + k, statValues: sv({ chance: '8', cor: 3 }), lineup: {} }], periods: [] }, playerBoxScores: [], metadata: {} };
    metas2.push({ id, sport: 'soccer', season: 2026, status: 'final', dateTime: days(ago), homeTeamId: A, awayTeamId: 990 + k, homeTeamScore: 1, awayTeamScore: 0 });
  }
  const d = { ...mkD({ xi: [] }), deep: deep2, teamData: [null, { games: metas2 }, null, null, { games: [] }, null], teamFeeds: [{ games: metas2 }, { games: [] }] };
  const ms = line(sec(more(d), 'SUBSTITUTIONS'), / {2}ATA minutes a start[^\n]*/);
  check('a quick turnaround: Starter10 off at 50\' after 3 days\' rest, 70\' after 6 → "~60\' (~50\' after 3 days\' rest or less, 3 starts)"', has(ms, "ATA Starter10 0/6 full 90s, else off ~60' (earliest 50') → ~60' (~50' after 3 days' rest or less, 3 starts)"), ms.slice(0, 400));
}

// ===================================================================== TRAILING-SIDE PRESSURE: corners by score state
{
  const tp = sec(state(mkD()), 'TRAILING-SIDE PRESSURE'), co = line(tp, / {2}corners[^\n]*/);
  // the summaries: 40' behind by 1 with 12 shots (4.5 per 15), 100' level with 20 (3.0), 40' ahead by 1 with 8 (3.0); corners 6 / 13 shots, 4 / 9 against
  const rF = 6 / 13, rA = 4 / 9, c = s15 => f2(s15 * rF), ca = s15 => f2(s15 * rA);
  // what it allows by its own state: the other side's numbers reversed — ATA behind by 1 ↔ the opponent ahead by 1 (6 shots in 40' = 2.25 per 15)
  check(`corners: 6.0 a match from 13.0 shots (0.46 a shot), 4.0 allowed (0.44) → behind by 1 ${c(4.5)} (≈${f1(4.5 * rF * 6)} a match), level ${c(3)}, ahead by 1 ${c(3)} (allowed ${ca(2.25)} / ${ca(1.5)} / ${ca(1.5)})`,
    has(co, `corners (last 6 read in full): 6.0 a match from 13.0 shots (0.46 a shot), 4.0 allowed (0.44 a shot) → estimated corners per 15 by its score state: behind by 1 ${c(4.5)} (≈${f1(4.5 * rF * 6)} a match), level ${c(3)} (≈${f1(3 * rF * 6)} a match), ahead by 1 ${c(3)} (≈${f1(3 * rF * 6)} a match) (allowed ${ca(2.25)} / ${ca(1.5)} / ${ca(1.5)}) — Real's feed has no corner plays: these follow the shots`), co);
  check('…the all-zero box is left out (6, not 7); fewer than 4 matches with shots → no corners line', /last 6 read in full/.test(co) && !/ {2}corners/.test(sec(state(mkD({ keep: [100, 101, 102, 200, 201, 202] })), 'TRAILING-SIDE PRESSURE')) && clean(tp), co.slice(0, 60));
}

// ===================================================================== PENALTIES & SET-PIECE TAKERS: base rate and tonight
{
  const pk = sec(state(mkD()), 'PENALTIES & SET-PIECE TAKERS');
  check('the pool line: 20 matches, a penalty in 25%, 0.13 a side, 80% scored', has(pk, 'All soccer matches on file played by play (20): a penalty in 25% of them, 0.13 a side a match, 80% scored'), line(pk, /All soccer[^\n]*/));
  // lgPer 5/40 = 0.125; ATA n 2, won 1, conceded 1 → (1 + 1.25) / 12 = 0.1875 both; LEC n 2, won 0, conceded 2 → 0.1042 / 0.2708
  const wA = 2.25 / 12, cA = 2.25 / 12, wH = 1.25 / 12, cH = 3.25 / 12, lA = (wA + cH) / 2, lH = (wH + cA) / 2, P = l => Math.round(100 * (1 - Math.exp(-l)));
  const conv = (1 + 3 * ((4 + 0.77 * 20) / 25)) / 4;
  check(`Tonight: ATA wins ~${f2(wA)}, LEC concedes ~${f2(cH)} → ATA ~${P(lA)}% · LEC wins ~${f2(wH)}, ATA concedes ~${f2(cA)} → LEC ~${P(lH)}% · a penalty in the match ~${P(lA + lH)}%`,
    has(pk, `Tonight (each side's rate pulled toward the 0.13 a side of the 20 matches on file, 10 matches' weight): ATA wins ~${f2(wA)} a match, LEC concedes ~${f2(cH)} → ATA ~${P(lA)}% to get a penalty · LEC wins ~${f2(wH)} a match, ATA concedes ~${f2(cA)} → LEC ~${P(lH)}% to get a penalty · a penalty in the match ~${P(lA + lH)}%`)
    && P(lA) === 20 && P(lH) === 14 && P(lA + lH) === 31, line(pk, /Tonight \([^\n]*/));
  check(`ATA's taker Starter9 (scored 1 of 1, 100% of its penalties) → about +${f2(lA * conv)} goals from the spot (in tonight's XI: no "if he plays")`, has(pk, `  ATA's taker ATA Starter9 (scored 1 of 1, 100% of its penalties) → about +${f2(lA * conv)} goals from the spot\n`) || pk.trimEnd().endsWith(`  ATA's taker ATA Starter9 (scored 1 of 1, 100% of its penalties) → about +${f2(lA * conv)} goals from the spot`), line(pk, / {2}ATA's[^\n]*/));
  const pk2 = sec(state(mkD({ xi: [...xiA.slice(0, 8), ...xiA.slice(9), BENCH(A)[4]] })), 'PENALTIES & SET-PIECE TAKERS');
  check('the taker left out of the posted XI → no number: "is not in tonight\'s XI"', has(pk2, "  ATA's usual taker ATA Starter9 (scored 1 of 1) is not in tonight's XI — someone else takes them") && !/ATA's taker[^\n]*goals from the spot/.test(pk2), line(pk2, / {2}ATA's[^\n]*/));
  const pk3 = sec(state(mkD(), { pbp: pool.slice(0, 10) }), 'PENALTIES & SET-PIECE TAKERS');
  check('under 15 matches on file: no pool line, an assumed 0.14 a side', !/All soccer matches on file/.test(pk3) && /pulled toward an assumed 0\.14 a side \(fewer than 15 matches on file\)/.test(pk3) && clean(pk3), line(pk3, /Tonight \([^\n]*/).slice(0, 120));
  check('nothing undefined', clean(pk));
}

// ===================================================================== wiring
{
  const RS = S.READING_SYSTEM;
  check('READING_SYSTEM: the soccer bullet names SHOTS, XG & XA BY PLAYER and the deepened parts', /· Soccer —[^\n]*SHOTS, XG & XA BY PLAYER/.test(RS) && /· Soccer —[^\n]*minutes a start/.test(RS) && /· Soccer —[^\n]*corners line/.test(RS) && /· Soccer —[^\n]*Tonight line/.test(RS));
  check('FIX_BUILT: the asks these cover are filed under the built sections', S.fixCover('NPXG', 'soccer', 1) === 'SHOTS, XG & XA BY PLAYER' && S.fixCover('SHOT SHARE BY PLAYER', 'soccer', 1) === 'SHOTS, XG & XA BY PLAYER' && S.fixCover('STARTERS MINUTES', 'soccer', 1) === 'SUBSTITUTIONS'
    && S.fixCover('SUPER-SUB IMPACT', 'soccer', 1) === 'SUBSTITUTIONS' && S.fixCover('CORNERS BY GAME STATE', 'soccer', 1) === 'TRAILING-SIDE PRESSURE' && S.fixCover('PENALTY RATE', 'soccer', 1) === 'PENALTIES & SET-PIECE TAKERS'
    && S.fixCover('SHOTS, XG & XA BY PLAYER', 'soccer', 1) === 'SHOTS, XG & XA BY PLAYER' && S.fixCover('NPXG', 'nba', 1) === null);
}
const crashed = Object.values(S.diag.items || {}).filter(it => /reading section crashed/i.test(it.kind)).map(it => `${it.kind}: ${it.detail}`);
check('no reading section crashed along the way', !crashed.length, crashed);
done();
