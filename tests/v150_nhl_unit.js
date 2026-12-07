// 1.50 — hockey's readings the misses asked for in the report after 1.48 that nothing built yet: GOALIE BLOW-UPS & PULLS (the ask
// "GOALIE COLLAPSE RATE"), FAST STARTS & GOALS STILL TO COME ("LIVE PACE"), BIG NIGHTS & TOP-LINE POINTS' total-goals tail ("TOTAL-GOALS
// TAIL") and SHOT VOLUME & SCORE STATE taken deeper (what a side held its opponents to against what they usually take; each regular
// shooter's shots in his side's low- and high-volume games). Each section's numbers are worked out by hand from made-up data shaped like
// Real's (skater box: sog, toi; goalie box: sv/s, toi, position G; team box: sog; the listed games carry odds fields in a Proxy that records
// any read). The FIX_BUILT rows the report's asks need are written here as data: built the way the script builds its own, they cover the
// report's names in hockey and no other sport, and no earlier row takes them. Plain Node, the real script through tests/_script.js.
const { load, check, done } = require('./_script');
const SRC = require('fs').readFileSync(process.env.V150_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = txt => !/NaN|Infinity|undefined|\[object/.test(txt);
const esc = x => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const has = (txt, s) => new RegExp(esc(s)).test(txt);
const ODDS = /spread|overunder|moneyline|odds|line$|price/i, oddsRead = new Set();
const watch = o => new Proxy(o, { get(t, k) { if (typeof k === 'string' && ODDS.test(k)) oddsRead.add(k); return t[k]; } });

const S = load(['askedReadings', 'stateReadings', 'lgShots', 'shrinkTo', 'readingKey', 'fixCover', 'FIX_BUILT', 'FIX_BUILT_V', 'diag'], {});
const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const NOW = new Date('2026-12-02T23:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
const metaRow = (id, t, home, us, them, ago, sport = 'nhl', opp = 900 + id) => watch({ id, sport, season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t,
  homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? T[t] : { id: opp, key: 'O' + opp }, awayTeam: home ? { id: opp, key: 'O' + opp } : T[t], pointSpread: -1.5, overUnder: 6.5, awayMoneyline: 150, homeMoneyline: -170 });
const mkD = (sport, o = {}) => { const metas = o.metas || [], of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport, season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: o.period ?? 0, periodName: o.periodName ?? '',
    timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: o.trs ?? 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: o.deep || {}, key: o.key || [], feeds: o.feeds || [], players: { players: o.players || [] }, extra: { pastTalk: {}, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] }; };
const asked = (d, pools = {}) => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools }); return L.join('\n'); };
const state = (d, pools = {}) => { const L = []; S.stateReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools }); return L.join('\n'); };
const crashed = () => Object.values(S.diag.items || {}).filter(it => /crashed/i.test(it.kind)).map(it => it.detail);
const f1 = v => v.toFixed(1);
const pP = (mu, k) => { let t = Math.exp(-mu), s = t; for (let i = 1; i < k; i++) { t *= mu / i; s += t; } return Math.round(100 * (1 - s)); }; // P(X ≥ k), as a whole percent

// ===================================================================== the fixture
// LEC (home): 10 games read in full, newest first (ids 400…409), plus Real's all-zero box newest of all (399 — no game: left out everywhere)
const G1 = { id: 701, displayName: 'LEC Starter', position: 'G' }, G2 = { id: 702, displayName: 'LEC Backup', position: 'G' }, G3 = { id: 703, displayName: 'ATA Goalie', position: 'G' };
const SN = { id: 611, displayName: 'LEC Sniper', position: 'W' }, ST = { id: 612, displayName: 'LEC Steady', position: 'C' }, DP = { id: 613, displayName: 'LEC Depth', position: 'D' }, SD = { id: 614, displayName: 'LEC Seldom', position: 'W' };
const gRow = (p, tid, svs, toi, o = {}) => ({ teamId: tid, playerId: p.id, player: p, position: 'G', statValues: sv({ 'sv/s': svs, toi }), ...o });
const sRow = (p, tid, sog) => ({ teamId: tid, playerId: p.id, player: p, position: p.position, statValues: sv({ sog, toi: '18:00' }) });
const US = [4, 2, 3, 3, 3, 4, 2, 3, 3, 5], THEM = [3, 5, 5, 2, 4, 1, 3, 2, 5, 1], SOG = [20, 22, 24, 26, 28, 30, 32, 34, 36, 38], SA = [30, 30, 27, 30, 28, 30, 29, 32, 38, 31];
// the goals on LEC's starter: 3, 5, 4 (pulled — Backup on for 1), 2, Backup's start 4, 1, 3, 2, then Backup 3 against in 45 minutes beside
// Starter's 2 in 15 (more goals against: Backup taken as the starter, pulled — Real's `started` mark on Starter is not read), 1
const GL = [[gRow(G1, H, '27/30', '60:00')], [gRow(G1, H, '25/30', '60:00')], [gRow(G1, H, '10/14', '25:00'), gRow(G2, H, '12/13', '35:00')], [gRow(G1, H, '28/30', '60:00')], [gRow(G2, H, '24/28', '60:00')],
  [gRow(G1, H, '29/30', '60:00')], [gRow(G1, H, '26/29', '60:00')], [gRow(G1, H, '30/32', '60:00')], [gRow(G1, H, '8/10', '15:00', { started: 1 }), gRow(G2, H, '25/28', '45:00')], [gRow(G1, H, '30/31', '60:00')]];
const metas = [], deep = {};
for (let i = 0; i < 10; i++) {
  const id = 400 + i, opp = 900 + id;
  metas.push(metaRow(id, H, true, US[i], THEM[i], i + 1));
  const skaters = [sRow(SN, H, i < 5 ? 1 : 4), sRow(ST, H, 2), sRow(DP, H, 1), ...(i < 4 ? [sRow(SD, H, 3)] : [])];
  deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: H, statValues: sv({ sog: SOG[i] }) }, { teamId: opp, statValues: sv({ sog: SA[i] }) }] },
    playerBoxScores: [...GL[i], gRow({ id: 800 + i, displayName: 'Opp G' + i, position: 'G' }, opp, `${SOG[i] - US[i]}/${SOG[i]}`, '60:00'), ...skaters], metadata: {} };
}
metas.push(metaRow(399, H, true, 2, 1, 0.5));
deep[399] = { gameBoxScore: { teamBoxScores: [{ teamId: H, statValues: sv({ sog: 0 }) }, { teamId: 1299, statValues: sv({ sog: 0 }) }] }, playerBoxScores: [gRow(G1, H, '0/0', '00:00'), sRow(SN, H, 0)], metadata: {} };
// ATA (away): 10 games, each 3-2, 30 shots on goal each way, its goalie 28 of 30 (2 on him), the other side's 27 of 30
for (let i = 0; i < 10; i++) {
  const id = 300 + i, opp = 900 + id;
  metas.push(metaRow(id, A, false, 3, 2, i + 1));
  deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ sog: 30 }) }, { teamId: opp, statValues: sv({ sog: 30 }) }] }, playerBoxScores: [gRow(G3, A, '28/30', '60:00'), gRow({ id: 850 + i, displayName: 'Opp H' + i, position: 'G' }, opp, '27/30', '60:00')], metadata: {} };
}
// LEC's last 10 minute by minute (flowSummary's ev shape: [minute, side, period, kind, share of the period]; 'h' is LEC): its goals by the 30th
// minute 3, 3, 3, 4, 0, 1, 1, 0, 2, 2 and what came after to the final as Real lists it — 401 and 409 won in overtime, 407 in a shoot-out
const evOf = goals => goals.map(([m, s]) => [null, s, Math.min(3, Math.floor(m / 20) + 1), 'G', (m % 20) / 20]);
const fsum = (id, ago, goals, fin, ot, o = {}) => { const reg = [goals.filter(g => g[1] === 'a').length, goals.filter(g => g[1] === 'h').length];
  return { a: o.a ?? 900 + id, h: o.h ?? H, t: days(ago), lab: ot ? (ot === 'so' ? ['P1', 'P2', 'P3', 'OT', 'SO'] : ['P1', 'P2', 'P3', 'OT']) : ['P1', 'P2', 'P3'], cum: ot ? [[0, 0], [0, 0], [0, 0], reg] : [], fin, ev: evOf(goals), ...(o.lg ? { tl: Array.from({ length: 17 }, () => [0, 0]), fv: 1 } : {}) }; };
const sums = {
  400: fsum(400, 1, [[5, 'h'], [12, 'a'], [25, 'h'], [50, 'h']], [1, 3]), 401: fsum(401, 2, [[8, 'a'], [15, 'h'], [28, 'a'], [35, 'h'], [44, 'h'], [55, 'a']], [3, 4], 'ot'),
  402: fsum(402, 3, [[10, 'h'], [20, 'h'], [29, 'a']], [1, 2]), 403: fsum(403, 4, [[3, 'a'], [6, 'h'], [9, 'h'], [27, 'a'], [58, 'h']], [2, 3]),
  404: fsum(404, 5, [[40, 'h']], [0, 1]), 405: fsum(405, 6, [[15, 'a'], [45, 'h'], [50, 'h']], [1, 2]), 406: fsum(406, 7, [[22, 'h'], [33, 'a'], [38, 'a'], [52, 'h'], [59, 'a']], [3, 2]),
  407: fsum(407, 8, [], [0, 1], 'so'), 408: fsum(408, 9, [[5, 'h'], [29, 'h']], [0, 2]), 409: fsum(409, 10, [[18, 'a'], [25, 'h'], [47, 'a'], [51, 'h']], [2, 3], 'ot') };
const perTeam = { [H]: Object.keys(sums) };
// the league: 40 more games on file (with a 1/16 timeline: flowPool's), by the goals at the 30th minute — 1 (10 games, 2 more), 2 (8, 3 more),
// 3 (8 with 1 more, 8 with 3 more), 4 (6, 2 more)
const LG = [[[10, 'a'], [40, 'h'], [50, 'a']], [[10, 'a'], [20, 'h'], [35, 'a'], [45, 'h'], [55, 'a']], [[5, 'a'], [15, 'h'], [25, 'a'], [40, 'a']], [[5, 'a'], [15, 'h'], [25, 'a'], [40, 'a'], [45, 'h'], [50, 'a']], [[5, 'a'], [10, 'h'], [15, 'a'], [20, 'h'], [40, 'a'], [50, 'a']]];
const lgSums = {};
for (let k = 0; k < 40; k++) { const g = LG[k < 10 ? 0 : k < 18 ? 1 : k < 26 ? 2 : k < 34 ? 3 : 4], fin = [g.filter(x => x[1] === 'a').length, g.filter(x => x[1] === 'h').length]; lgSums[2000 + k] = fsum(2000 + k, 20 + k, g, fin, null, { a: 3000 + k, h: 3100 + k, lg: true }); }
const flow = { sched: {}, perTeam, sums: { ...sums, ...lgSums } };
// the play-by-play pool (pbpPool's): each of LEC's opponents (1300…1309) in 3 other games — 32 shots on goal taken, 30 allowed, regulation
// whole — plus one against LEC (never its own usual) and one not finished (never whole)
const pool = [];
for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) pool.push(j % 2 ? { h: 1300 + i, a: 5000 + 10 * i + j, tn: 60, cf: [30, 32] } : { a: 1300 + i, h: 5000 + 10 * i + j, tn: 60, cf: [32, 30] });
pool.push({ a: 1300, h: H, tn: 60, cf: [99, 99] }, { a: 1301, h: 6000, tn: 31, cf: [1, 1] });
const base = { metas, deep, flow };

(async () => {
  // ===================================================================== startGoalie: a pulled starter's start is his
  {
    const S2 = load(['startGoalie'], {});
    const s2 = S2.startGoalie(deep[402], H), s8 = S2.startGoalie(deep[408], H), s0 = S2.startGoalie(deep[400], H), sz = S2.startGoalie(deep[399], H);
    check('startGoalie (1.50): two goalies on the ice — the one with more goals against started and was pulled (Starter 4 in 25 minutes, Backup 1 in 35: the most ice time said Backup)', s2 && s2.id === 701 && s2.pulled && s2.ga === 4 && s2.sv.join() === '10,14', s2 && { id: s2.id, ga: s2.ga, pulled: s2.pulled });
    check('…Starter 2 in 15 minutes, Backup 3 in 45 (review): 2 against in under 30 minutes is a performance pull — the Starter started and was pulled (Real\'s own `started` mark says so too; it is not read — reliable in basketball only)', s8 && s8.id === 701 && s8.pulled && s8.ga === 2, s8 && { id: s8.id, ga: s8.ga });
    check('…one goalie on the ice: him, not pulled; a box with none on the ice: the one listed (as before)', s0 && s0.id === 701 && !s0.pulled && s0.ga === 3 && sz && sz.id === 701 && !sz.pulled && sz.toi === 0);
    const tie = { playerBoxScores: [gRow(G1, H, '9/10', '12:00'), gRow(G2, H, '40/41', '48:00')] }, sp = { playerBoxScores: [gRow(G1, H, '28/30', '60:00'), gRow(G2, H, '0/0', '00:00')] };
    check('…1 against each, 12 minutes and 48 (review: a late change — the 48-minute goalie started, not pulled); a dressed backup with no ice time is no relief', S2.startGoalie(tie, H).id === 702 && !S2.startGoalie(tie, H).pulled && S2.startGoalie(sp, H).id === 701 && !S2.startGoalie(sp, H).pulled);
    // (1.50 review) a late change: a 50-minute shutout and the backup's last 10 minutes — the starter, not pulled (the first build gave the
    // start to the backup, "pulled"); a mid-game tie on goals against still goes to the one with less ice time; a short stint with 3+
    // against is the starter pulled early whatever the other played
    const late = { playerBoxScores: [gRow(G1, H, '25/25', '50:00'), gRow(G2, H, '5/5', '10:00')] }, late1 = { playerBoxScores: [gRow(G1, H, '24/25', '50:00'), gRow(G2, H, '4/5', '10:00')] };
    const mid = { playerBoxScores: [gRow(G1, H, '10/12', '25:00'), gRow(G2, H, '13/15', '35:00')] }, early3 = { playerBoxScores: [gRow(G1, H, '4/7', '12:00'), gRow(G2, H, '30/30', '48:00')] }, lateBad = { playerBoxScores: [gRow(G1, H, '30/34', '50:00'), gRow(G2, H, '4/4', '10:00')] };
    const sg = x => { const r = S2.startGoalie(x, H); return r && `${r.id}${r.pulled ? 'p' : ''}`; };
    check('startGoalie (review): a late change — 50 minutes 0 against / 10 → the starter, not pulled; 1 against each → the same; 25\'/2 against and 35\'/2 → the 25\' one pulled; 12\'/3 against → pulled early; 50\'/4 against then the backup → pulled',
      sg(late) === '701' && sg(late1) === '701' && sg(mid) === '701p' && sg(early3) === '701p' && sg(lateBad) === '701p', [late, late1, mid, early3, lateBad].map(sg));
  }

  // ===================================================================== GOALIE BLOW-UPS & PULLS
  {
    oddsRead.clear();
    const txt = asked(mkD('nhl', base), { pbp: pool }), gb = sec(txt, 'GOALIE BLOW-UPS & PULLS');
    // LEC: 4+ on the starter or pulled in 4 — 5 (lost 2-5), 4 pulled (3-5), Backup's 4 (3-4), Starter pulled after 2 (3-5) → went 0-4, lost
    // by 2+ in 3; the other 6 went 5-1, none by 2+; shots on goal against 30, 27, 28, 38 → 30.8 · 30, 30, 30, 29, 32, 31 → 30.3
    check('GOALIE BLOW-UPS & PULLS (LEC): its starter gave up 4+ or was pulled in 4 (pulled in 2) — went 0-4, lost by 2+ in 3 · the other 6: went 5-1, lost by 2+ in 0 · shots on goal against 30.8 on those nights, 30.3 on the others · goals on the starter newest first 3, 5, 4 (pulled), 2, 4, 1, 3, 2, 2 (pulled), 1',
      has(gb, 'LEC (last 10 read in full): its starter gave up 4+ or was pulled in 4 (pulled in 2) — went 0-4, lost by 2+ in 3 · the other 6: went 5-1, lost by 2+ in 0 · shots on goal against 30.8 on those nights, 30.3 on the others · goals on the starter newest first 3, 5, 4 (pulled), 2, 4, 1, 3, 2, 2 (pulled), 1'), gb);
    // Starter: 8 starts — 2 of them 4+ or pulled; 205 saves on 226 shots; Backup: 2 starts (his own, 24 of 28, and the 2nd-oldest, 25 of 28)
    check('…LEC Starter: 4+ against or pulled in 3 of his 9 starts here, .903 on 236 shots · LEC Backup: 1 of 1, .857 on 28',
      has(gb, '  LEC Starter: 4+ against or pulled in 3 of his 9 starts here, .903 on 236 shots') && has(gb, '  LEC Backup: 4+ against or pulled in 1 of his 1 starts here, .857 on 28 shots'), gb);
    check('…ATA: never (its goalie 2 on him each time): "in 0 (pulled in 0) · the other 10: went 10-0" and its goalie .933 on 300', has(gb, 'ATA (last 10 read in full): its starter gave up 4+ or was pulled in 0 (pulled in 0) · all 10: went 10-0, lost by 2+ in 0 · goals on the starter newest first 2, 2, 2, 2, 2, 2, 2, 2, 2, 2') && has(gb, '  ATA Goalie: 4+ against or pulled in 0 of his 10 starts here, .933 on 300 shots'), gb);
    // every start in the games read in full: LEC 10 (4), its opponents 10 (4, 4 and 5 on them: 3), ATA 10 (0), its opponents 10 (3 each: 0) → 7 of 40
    check('…the base line: "Every start in the games read in full (40, both sides\' and their opponents\'): 4+ against or pulled in 18% (pulled in 5%)" — the all-zero box never one', has(gb, 'Every start in the games read in full (40, both sides\' and their opponents\'): 4+ against or pulled in 18% (pulled in 5%)'), gb);
    check('…clean, no line before the game, no odds field of the listed games read', clean(gb) && !/TONIGHT/.test(gb) && oddsRead.size === 0, [...oddsRead]);
    check('…its heading is its name (readingKey: no ": " before its words)', S.readingKey((gb.match(/# [^\n]*/) || [''])[0], []) === 'GOALIE BLOW-UPS & PULLS');
    // a goalie who can't play is left out; a key goalie's game log with more starts: 20 starts (15 at 2, 3 at 5, 2 pulled at 4 in 20 minutes;
    // a 10-minute relief outing with none against is no start) → 5 of 20
    const out1 = sec(asked(mkD('nhl', { ...base, players: [{ id: 702, teamId: H, position: 'G', injuryStatus: 'Out' }] })), 'GOALIE BLOW-UPS & PULLS');
    check('…LEC Backup listed Out: no line of his (the side\'s count unchanged)', !/LEC Backup:/.test(out1) && /LEC Starter: 4\+ against or pulled in 3 of his 9/.test(out1) && /pulled in 4 \(pulled in 2\)/.test(out1), out1);
    const log = [...Array(15).fill(['28/30', '60:00']), ...Array(3).fill(['25/30', '60:00']), ...Array(2).fill(['6/10', '20:00']), ['4/4', '10:00']].map(([s, t]) => ({ played: true, statValues: sv({ 'sv/s': s, toi: t }) }));
    const kl = sec(asked(mkD('nhl', { ...base, key: [{ id: 701, teamId: H, displayName: 'LEC Starter' }], feeds: [{ playerBoxScores: log }] })), 'GOALIE BLOW-UPS & PULLS');
    check('…LEC Starter a key player: "· his game log (20 starts): 4+ against or pulled in 5 (25%)"', has(kl, '  LEC Starter: 4+ against or pulled in 3 of his 9 starts here, .903 on 236 shots · his game log (20 starts): 4+ against or pulled in 5 (25%)'), kl);
    // live: ATA's goalie 2 on 22; LEC's Starter pulled after 3 on 15, Backup in net since
    const stats = { gameBoxScore: { teamBoxScores: [] }, playerBoxScores: [gRow(G3, A, '20/22', '35:00'), gRow(G1, H, '12/15', '25:00'), gRow(G2, H, '5/5', '10:00')] };
    const lv = sec(asked(mkD('nhl', { ...base, live: true, period: 2, periodName: '2nd', trm: 5, score: [2, 3], stats })), 'GOALIE BLOW-UPS & PULLS');
    check('…live, beneath the rows: "TONIGHT: ATA: ATA Goalie 2 against on 22 shots in 35.0 min · LEC: LEC Backup 0 against on 5 shots in 10.0 min (LEC Starter was pulled after 3 against on 15)"',
      /\nTONIGHT: ATA: ATA Goalie 2 against on 22 shots in 35\.0 min · LEC: LEC Backup 0 against on 5 shots in 10\.0 min \(LEC Starter was pulled after 3 against on 15\)$/.test(lv.trimEnd()) && lv.indexOf('TONIGHT') > lv.indexOf('Every start'), lv.slice(-300));
    // (1.50 review) a starter pulled in the 1st period: LEC Starter 4 against on 9 in 12 minutes, Backup in net since — 1 on 14 in 33 minutes.
    // The least ice time (1.26's rule, and this section's first build) named the Starter as the one in net
    const stats2 = { gameBoxScore: { teamBoxScores: [] }, playerBoxScores: [gRow(G3, A, '20/22', '45:00'), gRow(G1, H, '5/9', '12:00'), gRow(G2, H, '13/14', '33:00')] };
    const lv2 = sec(asked(mkD('nhl', { ...base, live: true, period: 3, periodName: '3rd', trm: 15, score: [5, 1], stats: stats2 })), 'GOALIE BLOW-UPS & PULLS');
    check('…a starter pulled early, the reliever on longer: "LEC: LEC Backup 1 against on 14 shots in 33.0 min (LEC Starter was pulled after 4 against on 9)"',
      /LEC: LEC Backup 1 against on 14 shots in 33\.0 min \(LEC Starter was pulled after 4 against on 9\)/.test(lv2), lv2.slice(-300));
    { const S3 = load(['goalieNow'], {}), g = S3.goalieNow(stats2, H), g1 = S3.goalieNow(stats2, A);
      check('goalieNow: the reliever in net, the pulled starter off; one goalie on the ice — him, nobody off', g && g.now.id === 702 && g.off.length === 1 && g.off[0].id === 701 && g1 && g1.now.id === 703 && !g1.off.length, g && { now: g.now.id, off: g.off.map(x => x.id) }); }
    // too little: 4 games a side — nothing
    const few = {}; for (const id of [400, 401, 402, 403, 300, 301, 302, 303]) few[id] = deep[id];
    check('…4 games read in full a side: no section', !/# GOALIE BLOW-UPS/.test(asked(mkD('nhl', { metas, deep: few }))));
  }

  // ===================================================================== FAST STARTS & GOALS STILL TO COME
  {
    oddsRead.clear();
    const txt = asked(mkD('nhl', base), { pbp: pool }), fs = sec(txt, 'FAST STARTS & GOALS STILL TO COME');
    // after the 30th: 1, 4 (overtime), 0, 1, 1, 2, 4, 1 (the shoot-out's goal), 0, 3 (overtime) → 1.7; 3+ by then in 4 (1, 4, 0, 1 → 1.5; 2 or
    // fewer in 3, 4+ in 1); 0–2 in 6 (1, 2, 4, 1, 0, 3 → 1.8)
    check('FAST STARTS (LEC): "goals by the 30th minute newest first 3, 3, 3, 4, 0, 1, 1, 0, 2, 2 — 1.7 more after it a game · 3+ by then in 4: 1.5 more (2 or fewer in 3, 4+ in 1) · 0–2 by then in 6: 1.8 more"',
      has(fs, 'LEC (last 10 minute by minute): goals by the 30th minute newest first 3, 3, 3, 4, 0, 1, 1, 0, 2, 2 — 1.7 more after it a game · 3+ by then in 4: 1.5 more (2 or fewer in 3, 4+ in 1) · 0–2 by then in 6: 1.8 more'), fs);
    check('…the league (40 on file): "0–1 (10) 2.0 more, 2 or fewer in 100% · 2 (8) 3.0 more, 2 or fewer in 0% · 3 (16) 2.0 more, 2 or fewer in 50% · 4+ (6) 2.0 more, 2 or fewer in 100%"',
      has(fs, 'All NHL games on file (40), by the goals at the 30th minute → still to come: 0–1 (10) 2.0 more, 2 or fewer in 100% · 2 (8) 3.0 more, 2 or fewer in 0% · 3 (16) 2.0 more, 2 or fewer in 50% · 4+ (6) 2.0 more, 2 or fewer in 100%'), fs);
    check('…ATA has no timelines: no line of its own; clean; no line before the game; its heading is its name', !/ATA \(last/.test(fs) && clean(fs) && !/TONIGHT/.test(fs) && S.readingKey((fs.match(/# [^\n]*/) || [''])[0], []) === 'FAST STARTS & GOALS STILL TO COME', fs);
    check('…the heading says how overtime counts', /overtime and a shoot-out's deciding goal included where Real's final counts it/.test(fs));
    // live: 3 goals in 31 minutes — LEC's games with 3+ by the 31st: 1, 4, 0, 1; the league's with exactly 3: 1 ×8, 3 ×8
    const lv = sec(asked(mkD('nhl', { ...base, live: true, period: 2, periodName: '2nd', trm: 9, score: [1, 2] })), 'FAST STARTS & GOALS STILL TO COME');
    check('…live: "TONIGHT: 3 goals in 31.0 minutes — LEC\'s games with 3+ by then (4): 1.5 more — 0 more in 1, 1 in 2, 2 in 0, 3+ in 1 · the league\'s with 3 by then (16): 2.0 more — 0 more in 0, 1 in 8, 2 in 0, 3+ in 8 (2 or fewer in 50%)" — beneath the rows',
      /\nTONIGHT: 3 goals in 31\.0 minutes — LEC's games with 3\+ by then \(4\): 1\.5 more — 0 more in 1, 1 in 2, 2 in 0, 3\+ in 1 · the league's with 3 by then \(16\): 2\.0 more — 0 more in 0, 1 in 8, 2 in 0, 3\+ in 8 \(2 or fewer in 50%\)$/.test(lv.trimEnd()), lv.slice(-400));
    const ot = sec(asked(mkD('nhl', { ...base, live: true, period: 4, periodName: 'OT', trm: 3, score: [3, 3] })), 'FAST STARTS & GOALS STILL TO COME');
    const early = sec(asked(mkD('nhl', { ...base, live: true, period: 1, periodName: '1st', trm: 12, score: [1, 0] })), 'FAST STARTS & GOALS STILL TO COME');
    check('…no live line in overtime, nor before the 10th minute', !!ot && !/TONIGHT/.test(ot) && !!early && !/TONIGHT/.test(early));
    // a timeline built from the period scores (coarse — no goal minutes) is no game here
    const coarse = {}; for (const [id, sm] of Object.entries(sums)) coarse[id] = { a: sm.a, h: sm.h, t: sm.t, lab: ['P1', 'P2', 'P3'], cum: [], fin: [2, 2], tl: Array.from({ length: 17 }, (_, k) => [Math.round(k / 8), Math.round(k / 8)]) };
    check('…timelines from period scores only (coarse): no line', !/# FAST STARTS/.test(asked(mkD('nhl', { metas, deep, flow: { sched: {}, perTeam, sums: coarse } }))));
    check('…no odds field of the listed games read', oddsRead.size === 0, [...oddsRead]);
  }

  // ===================================================================== BIG NIGHTS & TOP-LINE POINTS — the total-goals tail
  {
    oddsRead.clear();
    const bn = sec(asked(mkD('nhl', base), { pbp: pool }), 'BIG NIGHTS & TOP-LINE POINTS');
    // LEC's last 11 results (Real's all-zero box still a result: 2-1): totals 3, 7, 7, 8, 5, 7, 5, 5, 5, 8, 6 → 6.0, P25–P75 5–7, 6+ 6, 7+ 5, 8+ 2
    check(`BIG NIGHTS (LEC): "the game's total (last 11): 6.0 a game (P25–P75 5–7) — 6+ in 6, 7+ in 5, 8+ in 2 (18%) · a plain Poisson total of 6.0: 7+ ${pP(6, 7)}%, 8+ ${pP(6, 8)}%"`,
      has(bn, `  the game's total (last 11): 6.0 a game (P25–P75 5–7) — 6+ in 6, 7+ in 5, 8+ in 2 (18%) · a plain Poisson total of 6.0: 7+ ${pP(6, 7)}%, 8+ ${pP(6, 8)}%\n`), bn);
    check(`…ATA (ten 3-2s): "(last 10): 5.0 a game (P25–P75 5–5) — 6+ in 0, 7+ in 0, 8+ in 0 (0%) · a plain Poisson total of 5.0: 7+ ${pP(5, 7)}%, 8+ ${pP(5, 8)}%"`, has(bn, `  the game's total (last 10): 5.0 a game (P25–P75 5–5) — 6+ in 0, 7+ in 0, 8+ in 0 (0%) · a plain Poisson total of 5.0: 7+ ${pP(5, 7)}%, 8+ ${pP(5, 8)}%`), bn);
    // the two sides' 21 games together: 116 goals → 5.52; P25–P75 5–6; 8+ in 2 (10%) — Poisson's 8+ within 10 points of it: no note
    const mu = 116 / 21, gap = (100 * 2) / 21 - pP(mu, 8);
    check(`…the two sides together: "(last 21): ${f1(mu)} a game (P25–P75 5–6) — 6+ in 6, 7+ in 5, 8+ in 2 (10%) · a plain Poisson total of ${f1(mu)}: 7+ ${pP(mu, 7)}%, 8+ ${pP(mu, 8)}%"${Math.abs(gap) >= 10 ? ' + the note' : ''}`,
      has(bn, `The two sides' games together (last 21): ${f1(mu)} a game (P25–P75 5–6) — 6+ in 6, 7+ in 5, 8+ in 2 (10%) · a plain Poisson total of ${f1(mu)}: 7+ ${pP(mu, 7)}%, 8+ ${pP(mu, 8)}%${Math.abs(gap) >= 10 ? ` — its games reached 8+ ${gap > 0 ? 'more' : 'less'} often than a total of that average does` : ''}`), bn);
    // the league: 40 games, 186 goals → 4.65; none of 7+
    const lm = 186 / 40;
    check(`…the league line goes on: "7+ goals in the game in 0%, 8+ in 0% (the game's total ${f1(lm)}; a plain Poisson total of that: 7+ ${pP(lm, 7)}%, 8+ ${pP(lm, 8)}%)"`, has(bn, `All NHL games on file (40): a side scored 5+ in 0% of its games, 6+ in 0% · 7+ goals in the game in 0%, 8+ in 0% (the game's total ${f1(lm)}; a plain Poisson total of that: 7+ ${pP(lm, 7)}%, 8+ ${pP(lm, 8)}%)`), bn);
    // a fat tail: 16 results, eight 5-4 and eight 1-0 → 5.0 a game, 8+ in 8 (50%) against Poisson's ~13%: said
    const fat = []; for (let i = 0; i < 16; i++) fat.push(metaRow(4000 + i, H, true, i % 2 ? 5 : 1, i % 2 ? 4 : 0, i + 1));
    const bf = sec(asked(mkD('nhl', { metas: fat })), 'BIG NIGHTS & TOP-LINE POINTS');
    check(`…a fat tail (16 results: 5.0 a game, 8+ in 8 — Poisson ${pP(5, 8)}%): "— its games reached 8+ more often than a total of that average does"`, has(bf, `8+ in 8 (50%) · a plain Poisson total of 5.0: 7+ ${pP(5, 7)}%, 8+ ${pP(5, 8)}% — its games reached 8+ more often than a total of that average does`), bf);
    check('…under 10 results: no tail line', !/the game's total \(last/.test(sec(asked(mkD('nhl', { metas: fat.slice(0, 9) })), 'BIG NIGHTS & TOP-LINE POINTS')));
    check('…clean, no odds field of the listed games read', clean(bn + bf) && oddsRead.size === 0, [...oddsRead]);
  }

  // ===================================================================== SHOT VOLUME & SCORE STATE, taken deeper (stateReadings)
  {
    oddsRead.clear();
    const d = mkD('nhl', base), txt = state(d, { pbp: pool }), sv2 = sec(txt, 'SHOT VOLUME & SCORE STATE');
    // against its opponents' usual: the 10 newest real games less the three that went past regulation (401, 407, 409 — the box counts their
    // overtime shots) → 7: held to 30, 27, 30, 28, 30, 29, 38 = 30.3 against their usual 32.0 (−1.7), fewer in 6; took 20, 24, 26, 28, 30, 32,
    // 36 = 28.0 against the 30.0 they allow (−2.0). The game against LEC and the unfinished one are never in an opponent's usual.
    check('SHOT VOLUME (LEC): "against its opponents\' usual (7 of the last 10 …): held them to 30.3 shots on goal against the 32.0 they usually take (-1.7), fewer than their usual in 6 of 7 · took 28.0 against the 30.0 they usually allow (-2.0)"',
      has(sv2, "  against its opponents' usual (7 of the last 10: those whose opponent has 3+ other games on file play by play — regulation; 3 that went to overtime left out): held them to 30.3 shots on goal against the 32.0 they usually take (-1.7), fewer than their usual in 6 of 7 · took 28.0 against the 30.0 they usually allow (-2.0)"), sv2);
    check('…ATA (its opponents have no other games on file): no such line', !/ATA[^\n]*\n {2}against its opponents' usual/.test(sv2) && (sv2.match(/against its opponents' usual/g) || []).length === 1);
    // shooters by LEC's own shots on goal: the 5 with the fewest (20–28) against the 5 with the most (30–38); Sniper 1 / 4, Steady 2 / 2; Depth
    // (1 a game) and Seldom (4 games) out; tonight's projected shots from the saves projection (the all-zero box left out of it)
    const LGS = S.lgShots(d, 1).v, xH = (S.shrinkTo(10, 29, LGS, 5) * S.shrinkTo(10, 30, LGS, 5)) / LGS;
    check(`…"LEC's shooters by its own shot volume (last 10 read in full: its 5 with the fewest shots on goal, 28 or under, against its 5 with the most, 30+; tonight ~${f1(xH)}): LEC Sniper 1.0 / 4.0 a game (2+ in 0/5 and 5/5) · LEC Steady 2.0 / 2.0 a game (2+ in 5/5 and 5/5) — a check on ICE TIME & ROLE TREND's shots projection, never one of its own"`,
      has(sv2, `  LEC's shooters by its own shot volume (last 10 read in full: its 5 with the fewest shots on goal, 28 or under, against its 5 with the most, 30+; tonight ~${f1(xH)}): LEC Sniper 1.0 / 4.0 a game (2+ in 0/5 and 5/5) · LEC Steady 2.0 / 2.0 a game (2+ in 5/5 and 5/5) — a check on ICE TIME & ROLE TREND's shots projection, never one of its own`) && !/LEC Depth|LEC Seldom/.test(sv2), sv2);
    // Real's all-zero box: no league shots of 0, no game of 0 shots in the projection, no start of 0 shots in net
    check('…the all-zero box is no game: the league\'s shots 30.0 over 40 team-games, LEC\'s projection from 29.0 taken / 30.5 allowed, the Starter 9 of the last 10 starts and the Backup 1 (a pulled starter\'s start is his — startGoalie)',
      S.lgShots(d, 1).n === 40 && Math.abs(LGS - (sum => sum / 40)(SOG.reduce((a, b) => a + b, 0) + SA.reduce((a, b) => a + b, 0) + 600)) < 1e-9 && has(sv2, `(takes 29.0, ATA allows 30.0)`) && /LEC Starter \(9 of the last 10 starts\)[^\n]*· LEC Backup \(1\):/.test(sv2), [S.lgShots(d, 1), (sv2.match(/Tonight[^\n]*/) || [''])[0], (sv2.match(/LEC in net[^\n]*/) || [''])[0]]);
    check('…the heading names both; clean; no odds field read', /what it held its opponents to against the shots they usually take/.test(sv2) && /each regular shooter's shots on goal in his side's low-volume games against its high-volume ones/.test(sv2) && clean(sv2) && oddsRead.size === 0, [...oddsRead]);
    check('…under 6 real games a side: no shooters line', !/shooters by its own shot volume/.test(sec(state(mkD('nhl', { metas, deep: Object.fromEntries(Object.entries(deep).filter(([id]) => !/^40[5-9]$/.test(id))) }), { pbp: pool }), 'SHOT VOLUME & SCORE STATE')));
  }

  // ===================================================================== (1.50 review) the hockey findings
  {
    const line = txt => (sec(txt, 'SHOT VOLUME & SCORE STATE').match(/ {2}against its opponents' usual[^\n]*/) || [''])[0];
    // timelines built from period scores (periodSummary: the regulation periods only — no overtime mark) or none at all: an overtime game is
    // told from the final box's period rows (OT / SO with a score); with neither, a game is left out (nothing can say)
    const per = id => { const r = [{ label: '1st', awayTeamScore: 0, homeTeamScore: 1 }, { label: '2nd', awayTeamScore: 1, homeTeamScore: 0 }, { label: '3rd', awayTeamScore: 0, homeTeamScore: 0 }]; if (+id === 401 || +id === 409) r.push({ label: 'OT', awayTeamScore: 0, homeTeamScore: 1 }); if (+id === 407) r.push({ label: 'OT', awayTeamScore: 0, homeTeamScore: 0 }, { label: 'SO', awayTeamScore: 0, homeTeamScore: 1 }); return r; };
    const deepP = Object.fromEntries(Object.entries(deep).map(([id, g]) => [id, { ...g, gameBoxScore: { ...g.gameBoxScore, periods: per(id) } }]));
    const coarse = {}; for (const [id, sm] of Object.entries(flow.sums)) coarse[id] = { a: sm.a, h: sm.h, t: sm.t, lab: ['1st', '2nd', '3rd'], cum: [[0, 0], [0, 0], [0, 0], sm.fin], fin: sm.fin, ev: [], tl: Array.from({ length: 17 }, () => [0, 0]), coarse: true };
    const want = "  against its opponents' usual (7 of the last 10";
    const bC = line(state(mkD('nhl', { metas, deep: deepP, flow: { ...flow, sums: coarse } }), { pbp: pool })), bN = line(state(mkD('nhl', { metas, deep: deepP }), { pbp: pool })), bX = line(state(mkD('nhl', { metas, deep }), { pbp: pool }));
    check('SHOT VOLUME (review): timelines from period scores, or none, and the box\'s period rows — the three overtime games left out ("7 of the last 10", as with momentum timelines); no period rows and no timeline — nothing can say: no line (the first build counted all 10)',
      bC.startsWith(want) && bN.startsWith(want) && bX === '', [bC.slice(0, 80), bN.slice(0, 80), bX.slice(0, 80)]);
    // (second round) games whose box has no period rows and no timeline are left out and counted apart from the overtime games
    const deepU = { ...deepP }; for (const id of [400, 402]) deepU[id] = deep[id];
    const sumsU = { ...flow.sums }; delete sumsU[400]; delete sumsU[402];
    const bU = line(state(mkD('nhl', { metas, deep: deepU, flow: { ...flow, sums: sumsU } }), { pbp: pool }));
    check('SHOT VOLUME (second round): "(5 of the last 10: … — regulation; 3 that went to overtime and 2 the box can\'t say went to overtime or not left out)"',
      bU.startsWith("  against its opponents' usual (5 of the last 10: those whose opponent has 3+ other games on file play by play — regulation; 3 that went to overtime and 2 the box can't say went to overtime or not left out)"), bU.slice(0, 260));
    { // (second round) goalieNow with the panel's memory of the live boxes: a starter off after 2 against in 15 minutes stays off as his reliever
      // passes 40 minutes (the review's first rule read the 40-minute goalie as the starter); an injury exit with 1 against — the one whose ice
      // time grows is in net; a final with an early pull after 2 on 6 shots in 12 minutes: the starter's
      const S4 = load(['goalieNow', 'startGoalie'], {}), GA = { id: 761, displayName: 'NJ Start', position: 'G' }, GB = { id: 762, displayName: 'NJ Relief', position: 'G' };
      const bx = (a, at, b, bt) => ({ playerBoxScores: [gRow(GA, H, a, at), gRow(GB, H, b, bt)] }), nowOf = x => { const g = S4.goalieNow(x, H, 'g9'); return g && g.now.id; };
      const seq = [nowOf(bx('8/10', '15:00', '5/5', '10:00')), nowOf(bx('8/10', '15:00', '18/19', '39:00')), nowOf(bx('8/10', '15:00', '20/21', '41:00'))];
      const GC = { id: 771, displayName: 'NJ C', position: 'G' }, GD = { id: 772, displayName: 'NJ D', position: 'G' }, by = (a, at, b, bt) => ({ playerBoxScores: [gRow(GC, A, a, at), gRow(GD, A, b, bt)] });
      const inj = [(() => { const g = S4.goalieNow(by('11/12', '15:00', '0/0', '00:00'), A, 'g10'); return g && g.now.id; })(), (() => { const g = S4.goalieNow(by('11/12', '15:00', '6/6', '10:00'), A, 'g10'); return g && g.now.id; })(), (() => { const g = S4.goalieNow(by('11/12', '15:00', '12/12', '20:00'), A, 'g10'); return g && g.now.id; })()];
      const fin = S4.startGoalie({ playerBoxScores: [gRow(G1, H, '4/6', '12:00'), gRow(G2, H, '27/28', '48:00')] }, H);
      check('goalieNow (second round): the reliever in net at 10, 39 and 41 minutes; an injury exit after 1 against — the dressed backup who came on is in net; a final\'s early pull (2 on 6 in 12 minutes) is the starter\'s, pulled',
        seq.join() === '762,762,762' && inj.slice(1).join() === '772,772' && fin && fin.id === 701 && fin.pulled, { seq, inj, fin: fin && { id: fin.id, pulled: fin.pulled } });
    }
    { // (third round) startGoalie — a starter's 4+ against with fewer on his reliever is the start, pulled (the fastest-only rule gave a
      // starter's 4 in 40 to a reliever's 2 in 20, and a 5-goal starter's 52 minutes to the backup's 2 in the last 8); a 3-goal starter's
      // late change reads pulled whether the backup let in 1 or 0; the quick hook (2 on 6 in 12) and a 50-minute shutout as before
      const S5 = load(['startGoalie'], {}), two = (a, at, b, bt) => S5.startGoalie({ playerBoxScores: [gRow(G1, H, a, at), gRow(G2, H, b, bt)] }, H), w = r => r && `${r.id}${r.pulled ? 'p' : ''}`;
      const got = { c2c: w(two('16/20', '40:00', '8/10', '20:00')), c2d: w(two('16/20', '40:00', '7/10', '20:00')), c4a: w(two('20/25', '52:00', '3/4', '08:00')), c4c: w(two('20/25', '52:00', '2/4', '08:00')),
        c4d: w(two('20/25', '45:00', '6/8', '15:00')), c4e: w(two('22/25', '52:00', '3/4', '08:00')), c4f: w(two('22/25', '52:00', '4/4', '08:00')), hook: w(two('4/6', '12:00', '27/28', '48:00')), shut: w(two('25/25', '50:00', '3/4', '10:00')),
        qh3: w(two('4/7', '12:00', '26/30', '48:00')), qh4: w(two('6/10', '15:00', '25/30', '45:00')) };
      check('startGoalie (third round): the starter\'s 4 in 40 against the reliever\'s 2 or 3 in 20, 5 in 52 or 45 against 1 or 2 — his start, pulled; 3 in 52 with the backup\'s 1 or 0 — pulled both times; the quick hooks (2 on 6 in 12; 3 on 7 in 12 then the reliever\'s 4 on 30 in 48; 4 on 10 in 15 then 5 on 30 in 45) his, pulled; a 50-minute shutout his, not pulled',
        JSON.stringify(got) === JSON.stringify({ c2c: '701p', c2d: '701p', c4a: '701p', c4c: '701p', c4d: '701p', c4e: '701p', c4f: '701p', hook: '701p', shut: '701', qh3: '701p', qh4: '701p' }), got);
    }
    { // (third round) goalieNow's memory: per game and with no clock of its own — an injury exit after 1 against, the backup in net through an
      // 18-minute intermission (a 15-minute window forgot him and the box alone names the injured starter's partner wrong); last night's
      // back-to-back in the same tab (the backup's 60 minutes, the starter dressed) never makes tonight's pulled starter the one in net
      const S6 = load(['goalieNow'], {}), real = Date.now; let T = 1e12; Date.now = () => T;
      try {
        const GC = { id: 781, displayName: 'NJ Hurt', position: 'G' }, GD = { id: 782, displayName: 'NJ Backup', position: 'G' }, by = (a, at, b, bt) => ({ playerBoxScores: [gRow(GC, A, a, at), gRow(GD, A, b, bt)] });
        const at = (x, gid = 'g11') => { const g = S6.goalieNow(x, A, gid); return g && g.now.id; }, seen = [];
        seen.push(at(by('11/12', '15:00', '0/0', '00:00'))); T += 60000; seen.push(at(by('11/12', '15:00', '3/3', '05:00'))); T += 15 * 60000; seen.push(at(by('11/12', '15:00', '9/9', '25:00')));
        for (const m of [5, 10, 14, 18]) { T = 1e12 + 16 * 60000 + m * 60000; seen.push(at(by('11/12', '15:00', '9/9', '25:00'))); }
        const GS = { id: 791, displayName: 'NJ Start', position: 'G' }, GR = { id: 792, displayName: 'NJ Relief', position: 'G' }, nj = (a, at, b, bt) => ({ playerBoxScores: [gRow(GS, H, a, at), gRow(GR, H, b, bt)] });
        T = 2e12; S6.goalieNow(nj('0/0', '00:00', '25/27', '60:00'), H, 'g20');
        T += 24 * 3600000; const b2b = [0, 5, 14].map(m => { T = 2e12 + 24 * 3600000 + m * 60000; const g = S6.goalieNow(nj('7/10', '17:00', '1/1', '03:00'), H, 'g21'); return g && g.now.id; });
        check('goalieNow (third round): the hurt starter in net before his backup came on, then the backup who came on stays in net through the intermission (5–18 minutes on); last night\'s game in the same tab never makes tonight\'s pulled starter the one in net',
          seen.join() === [781, 782, 782, 782, 782, 782, 782].join() && b2b.join() === '792,792,792', { seen, b2b });
      } finally { Date.now = real; }
    }
    check('goalieSee (third round): the final box and the live check note goalies only in hockey, under the game\'s id',
      /if \(target\.sport === 'nhl'\) goalieSee\(cur\.liveBox, target\.id\)/.test(SRC) && /if \(watch\.sport === 'nhl'\) goalieSee\(cur\.liveBox, watch\.id\)/.test(SRC) && /if \(sport === 'nhl'\) goalieSee\(cur\.liveBox, target\.id\)/.test(SRC), '');
    // GOALIE REST's back-to-back hint names who played the most minutes last night; Real's all-zero box is no start
    const SM = load(['moreReadings'], {});
    const rest = rows => { const { 399: z, ...noZero } = deep; const deep2 = { ...noZero, 400: { ...deep[400], playerBoxScores: [...rows, ...deep[400].playerBoxScores.filter(b => !(b.teamId === H && b.position === 'G'))] } };
      const d = mkD('nhl', { metas: metas.filter(m => m.id !== 399), deep: deep2, flow }); const L = []; SM.moreReadings(d, L, { tk, when: +NOW, sport: 'nhl', solo: false, game: d.game }); return (L.join('\n').match(/LEC in net lately[^\n]*/) || [''])[0]; };
    const r1 = rest([gRow(G1, H, '11/14', '15:00'), gRow(G2, H, '29/30', '45:00')]), r2 = rest([gRow(G1, H, '25/25', '50:00'), gRow(G2, H, '5/5', '10:00')]);
    check('GOALIE REST (review): the starter pulled after 15 minutes yesterday, the backup 45 — "with LEC Backup in net the most (LEC Starter started)"; a late change — "with LEC Starter in net"',
      /played yesterday with LEC Backup in net the most \(LEC Starter started\): on the second night/.test(r1) && /played yesterday with LEC Starter in net: on the second night/.test(r2), [r1.slice(-220), r2.slice(-220)]);
    { const L = []; const d = mkD('nhl', base); SM.moreReadings(d, L, { tk, when: +NOW, sport: 'nhl', solo: false, game: d.game }); const g = (L.join('\n').match(/LEC in net lately[^\n]*/) || [''])[0];
      check('…Real\'s all-zero box (12 hours ago, "0/0") is no start: the list starts with yesterday\'s 27/30', !!g && !/\(0\/0\)/.test(g) && /^LEC in net lately: LEC Starter 1d ago \(27\/30\)/.test(g), g.slice(0, 200)); }
    // GOALIE BLOW-UPS: a 4-0 win, the Starter 25/25 in 50 minutes and the Backup the last 10 — no blow-up, no pull, the Starter's start
    const late = { ...deep, 400: { ...deep[400], playerBoxScores: [gRow(G1, H, '25/25', '50:00'), gRow(G2, H, '5/5', '10:00'), ...deep[400].playerBoxScores.filter(b => !(b.teamId === H && b.position === 'G'))] } };
    const gb = sec(asked(mkD('nhl', { metas: metas.map(m => (m.id === 400 ? metaRow(400, H, true, 4, 0, 1) : m)), deep: late, flow })), 'GOALIE BLOW-UPS & PULLS');
    check('GOALIE BLOW-UPS (review): a late change after a 50-minute shutout — "goals on the starter newest first 0," (no "(pulled)"), and the Backup no start of it',
      /goals on the starter newest first 0, /.test(gb) && !/newest first 0 \(pulled\)/.test(gb) && /LEC Backup: [^\n]* of his 1 starts here/.test(gb), gb.slice(0, 700));
  }

  // ===================================================================== the FIX_BUILT rows the report's asks need (written as data)
  {
    // built exactly as the script builds its own rows
    const FIX_SPORTS = { nhl: ['nhl'] };
    const build = ([inS, to, asked, since = 1]) => { const src = asked.replace(/ \| /g, '|').replace(/-/g, '[- ]?').replace(/\b3PT\b/g, '(?:THREE|N|3)[- ]?(?:POINT|PT)S?').replace(/\b1ST\b/g, '(?:FIRST|NST|1ST)').replace(/\b2ND\b/g, '(?:SECOND|NND|2ND)').replace(/\b3RD\b/g, '(?:THIRD|NRD|3RD)').replace(/\b4TH\b/g, '(?:FOURTH|NTH|4TH)');
      return { sports: new Set(inS.split(' ').flatMap(g => FIX_SPORTS[g])), to, since, re: new RegExp(`^(?:(?:TEAM|PLAYER)'?S? )?(?:${src})$`) }; };
    const ROWS = [
      ['nhl', 'BIG NIGHTS & TOP-LINE POINTS', 'TOTAL-GOALS TAIL | (GAME-)?TOTAL (GOALS? )?(TAIL|DISTRIBUTION) | HIGH-TOTAL (GAMES|RATE)', 5],
      ['nhl', 'SHOT VOLUME & SCORE STATE', 'OPPONENT-ADJUSTED SHOTS( ALLOWED| AGAINST| FOR)? | SHOTS ALLOWED VS (THE )?OPPONENTS?( USUAL)? | SHOOTERS? (AT|BY) (TEAM |SHOT )*VOLUME | SHOOTERS? VS (LOW-ALLOWING|TIGHT|STINGY) DEFEN(S|C)ES?', 1],
      ['nhl', 'GOALIE BLOW-UPS & PULLS', 'GOALIE (COLLAPSE|BLOW-UP|MELTDOWN)S?( RATE| RISK)? | GOALIE (HOOK|YANK)S?( RATE)? | STARTER (COLLAPSE|BLOW-UP)S?( RATE)?', 6],
      ['nhl', 'FAST STARTS & GOALS STILL TO COME', 'LIVE PACE( VS NORMAL)? | GOAL PACE( CARRY-OVER| REGRESSION)? | REMAINING GOALS AFTER (A )?FAST START | FAST-START (CARRY-OVER|REGRESSION)', 6],
    ];
    const ALL = [...S.FIX_BUILT, ...ROWS.map(build)];
    const cover = (name, sport, from) => { const k = String(name || '').toUpperCase().replace(/\s+/g, ' ').trim(); return (k && ALL.find(b => b.sports.has(sport) && (k === b.to ? b.since > from : b.re.test(k)))?.to) || null; };
    const ASKS = [['TOTAL-GOALS TAIL', 'BIG NIGHTS & TOP-LINE POINTS'], ['GOALIE COLLAPSE RATE', 'GOALIE BLOW-UPS & PULLS'], ['LIVE PACE', 'FAST STARTS & GOALS STILL TO COME']];
    const bad = ASKS.filter(([a, to]) => cover(S.readingKey(a, []), 'nhl', 5) !== to).map(([a, to]) => `${a} → ${cover(S.readingKey(a, []), 'nhl', 5)} (not ${to})`);
    check('the report\'s asks are covered by the rows (a record marked under 1.44–1.49: mark 5)', !bad.length, bad);
    check('…and by no other section\'s row (nothing earlier takes them — the rows once in the script are the same rows)', ASKS.every(([a, to]) => S.FIX_BUILT.filter(b => b.sports.has('nhl') && b.to !== to).every(b => !b.re.test(S.readingKey(a, [])))), ASKS.map(([a]) => S.fixCover(S.readingKey(a, []), 'nhl', 5)));
    check('…SHOT VOLUME & SCORE STATE asked under its own name stays a take-deeper ask (a deepened section keeps its own since), its new aliases are covered',
      [1, 2, 3, 4, 5].every(m => cover('SHOT VOLUME & SCORE STATE', 'nhl', m) === null) && cover('OPPONENT-ADJUSTED SHOTS ALLOWED', 'nhl', 5) === 'SHOT VOLUME & SCORE STATE' && cover('SHOOTERS VS LOW-ALLOWING DEFENSES', 'nhl', 5) === 'SHOT VOLUME & SCORE STATE'
      && cover('SHOOTER BY TEAM SHOT VOLUME', 'nhl', 1) === 'SHOT VOLUME & SCORE STATE');
    check('…the new sections\' own names move for a record marked before them, never for one marked at 6', cover('GOALIE BLOW-UPS & PULLS', 'nhl', 5) === 'GOALIE BLOW-UPS & PULLS' && cover('FAST STARTS & GOALS STILL TO COME', 'nhl', 5) === 'FAST STARTS & GOALS STILL TO COME'
      && cover('GOALIE BLOW-UPS & PULLS', 'nhl', 6) === null && cover('BIG NIGHTS & TOP-LINE POINTS', 'nhl', 5) === null);
    check('…the aliases read the other spellings ("GOALIE BLOWUPS", "TOTAL GOALS TAIL", "GAME TOTAL DISTRIBUTION", "GOAL PACE REGRESSION", "TEAM\'S LIVE PACE")',
      cover('GOALIE BLOWUPS', 'nhl', 5) === 'GOALIE BLOW-UPS & PULLS' && cover('TOTAL GOALS TAIL', 'nhl', 5) === 'BIG NIGHTS & TOP-LINE POINTS' && cover('GAME TOTAL DISTRIBUTION', 'nhl', 5) === 'BIG NIGHTS & TOP-LINE POINTS'
      && cover('GOAL PACE REGRESSION', 'nhl', 5) === 'FAST STARTS & GOALS STILL TO COME' && cover("TEAM'S LIVE PACE", 'nhl', 5) === 'FAST STARTS & GOALS STILL TO COME');
    check('…never in another sport', ['nba', 'ncaam', 'soccer', 'nfl', 'mlb', 'tennis', 'ufc', 'golf'].every(sp => ASKS.every(([a]) => cover(a, sp, 5) === S.fixCover(a, sp, 5))));
    // the rows take nothing an earlier row already files: the empty net, remaining goals, shots totals stay where they are
    check('…earlier hockey asks keep their sections ("REMAINING-GOALS PACE" → LATE GOALS & EMPTY NETS, "SHOT TOTALS" → SHOT SHARE…, "SHOTS ALLOWED" → SHOT VOLUME, "BLOWOUT TAIL", "TEAM GOAL TAIL"), and the new rows catch none of them',
      ['REMAINING-GOALS PACE', 'EMPTY-NET RATE', 'SHOT TOTALS', 'SHOTS ALLOWED', 'BLOWOUT TAIL', 'TEAM GOAL TAIL', 'SCORE EXPLOSION', 'SAVES PROJECTION', 'GOALIE SAVES'].every(a => cover(a, 'nhl', 5) === S.fixCover(a, 'nhl', 5) && !ROWS.map(build).some(r => r.re.test(a))),
      ['REMAINING-GOALS PACE', 'SHOT TOTALS', 'BLOWOUT TAIL'].map(a => [a, S.fixCover(a, 'nhl', 5)]));
    check('…"PULLED GOALIE" (the empty net) is no blow-up', !ROWS.map(build).some(r => r.re.test('PULLED GOALIE')) && !ROWS.map(build).some(r => r.re.test('GOALIE PULL')));
  }

  // ===================================================================== nothing on file, pre-game and live, in every sport: no section, no crash
  {
    for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw', 'soccer', 'nhl', 'nfl', 'ncaaf', 'mlb', 'ncaabb', 'tennis', 'ufc', 'golf']) for (const live of [false, true]) {
      const d = mkD(sp, live ? { live: true, period: 2, periodName: '2nd', trm: 5, score: [1, 1], stats: { gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: [] } } : {});
      const txt = asked(d) + '\n' + state(d);
      check(`${sp} ${live ? 'live' : 'pre-game'}: nothing on file gives none of the 1.50 sections or lines`, !/# (GOALIE BLOW-UPS|FAST STARTS)|the game's total \(last|against its opponents' usual|shooters by its own shot volume/.test(txt), txt.slice(0, 300));
    }
    // LEC's games only in another sport's shape: nothing either
    check('no reading section crashed anywhere in this test', !crashed().length, crashed());
  }
  done();
})();
