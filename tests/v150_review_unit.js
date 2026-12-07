// 1.50 — the review's findings in basketball and soccer, one check each (hockey's are in v150_nhl_unit.js' review block). Each fails on
// the build before the fixes: V150_FILE=<an older copy of the script> runs them on one. Made-up data shaped like Real's. Plain Node, the real
// script through tests/_script.js.
const { load, check, done } = require('./_script');
const FILE = process.env.V150_FILE;
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = txt => !/NaN|Infinity|undefined|\[object/.test(txt);
const S = load(['askedReadings', 'diag'], {}, FILE ? { file: FILE } : {});
const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const NOW = new Date('2026-12-02T23:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
const metaRow = (id, t, home, us, them, ago, sport, opp = 900 + id) => ({ id, sport, season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t,
  homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? T[t] : { id: opp, key: 'O' + opp }, awayTeam: home ? { id: opp, key: 'O' + opp } : T[t] });
const mkD = (sport, o = {}) => { const metas = o.metas || [], of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport, season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: o.period ?? 0, periodName: o.periodName ?? '',
    timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: o.trs ?? 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: o.deep || {}, key: [], feeds: [], players: { players: o.players || [] }, extra: { pastTalk: {}, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] }; };
const asked = d => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools: {} }); return L.join('\n'); };
const crashed = () => Object.values(S.diag.items || {}).filter(it => /crashed/i.test(it.kind)).map(it => it.detail);

// ---------------------------------------------------------------- basketball: one game read in full — [pid, name, pos, min, pts, fg, pf, started]
const hoopsGame = (id, tid, spec) => { const opp = 900 + id, rows = [];
  for (const r of spec) { if (!r) continue; const [pid, nm, pos, min, pts, fg, pf, st] = r; rows.push({ teamId: tid, playerId: pid, player: { id: pid, firstName: 'P', lastName: nm }, position: pos, started: st, statValues: sv({ min, pts, fg, '3fg': '0/0', fts: '0/0', reb: 3, ast: 2, pf }) }); }
  const oppRows = [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ teamId: opp, playerId: 5000 + 10 * id + k, player: { id: 5000 + 10 * id + k, firstName: 'O', lastName: 'p' + k }, position: 'F', started: k < 5 ? 1 : 0, statValues: sv(k < 5 ? { min: 30, pts: 15, fg: '6/12', pf: 2 } : { min: 15, pts: 5, fg: '2/5', pf: 2 }) }));
  return { gameBoxScore: { teamBoxScores: [{ teamId: tid, statValues: sv({ fg: '35/80', '3fg': '10/30', fts: '15/20', reb: 40 }) }, { teamId: opp, statValues: sv({ fg: '35/80', '3fg': '10/30', fts: '15/20', reb: 40 }) }] }, playerBoxScores: rows.concat(oppRows), metadata: {} }; };

// ---------------------------------------------------------------- soccer
const tbox = (t, o) => ({ teamId: t, statValues: sv(o.sv || {}), lineup: o.lineup, bench: o.bench, subMinutes: o.subMinutes });
const full = (A0, B0, o = {}) => ({ gameBoxScore: { teamBoxScores: [A0, B0] }, playerBoxScores: o.players || [], metadata: { scorers: o.scorers || {}, details: [] } });
const st5 = (m, g = [0, 0, 0, 0, 0]) => ({ m, s: [0, 0, 0, 0, 0], o: [0, 0, 0, 0, 0], x: [0, 0, 0, 0, 0], g });
const P = id => ({ id, firstName: 'X', lastName: 'P' + id }), LINEUP = Object.fromEntries([...Array(11)].map((_, i) => [String(i + 1), P(501 + i)]));
// five matches of ATA's: every starter on the pitch, 502 booked in each; `box` adds to ATA's team box, `players` the player rows
const socFive = (box, o = {}) => { const deep = {}, metas = [];
  for (let k = 0; k < 5; k++) { const id = 600 + k; metas.push(metaRow(id, A, false, 1, 1, k + 1, 'soccer'));
    const players = [...Array(11)].map((_, i) => ({ teamId: A, playerId: 501 + i, player: P(501 + i), position: i === 0 ? 'G' : 'M', statValues: sv({ yellow: !o.noBook && 501 + i === 502 ? 1 : 0, red: o.red && k === 0 && 501 + i === 502 ? 1 : 0, min: 90 }) }));
    deep[id] = full(tbox(A, { sv: { sot: 4, chance: 10, yellow: o.noBook ? 0 : 1, red: o.red && k === 0 ? 1 : 0, pos: 50 }, lineup: LINEUP, ...box }), tbox(900 + id, { sv: { sot: 3, chance: 9, yellow: 1, pos: 50 } }),
      { players, scorers: o.red && k === 0 ? { redCards: { away: [{ name: 'X P502', minutes: [o.red], playerId: 502 }] } } : {} }); }
  return { deep, metas }; };

(async () => {
  // ===================================================================== basketball
  {
    // FOUL TROUBLE & MINUTES: Big 5 fouls in 22' in g1–g2 while Fwd (a 30-minute regular) was out injured — Sixth's 30 is Fwd's minutes, not
    // the foul trouble's: no "the minutes went to" line from games a regular missed
    const deep = {}, metas = [];
    for (let g = 1; g <= 8; g++) { const id = 300 + g, tr = g <= 2;
      deep[id] = hoopsGame(id, A, [[101, 'Star', 'G', 32, 20, '8/15', 2, 1], [102, 'Wing', 'F', 32, 16, '6/13', 2, 1], [105, 'Two', 'G', 30, 12, '6/10', 2, 1], [103, 'Big', 'C', tr ? 22 : 30, 14, '6/10', tr ? 5 : 2, 1],
        tr ? null : [104, 'Fwd', 'F', 30, 10, '5/10', 2, 1], [106, 'Sixth', 'G', tr ? 30 : 10, 4, '2/4', 1, tr ? 1 : 0], [108, 'Backup', 'C', tr ? 18 : 10, 4, '2/4', 1, 0], [109, 'Dee', 'G', 6, 2, '1/3', 0, 0]]);
      metas.push(metaRow(id, A, g % 2 === 0, 100, 95, g, 'nba')); }
    const ft = sec(asked(mkD('nba', { deep, metas })), 'FOUL TROUBLE & MINUTES');
    check('FOUL TROUBLE & MINUTES (review): the foul-trouble games had a regular out — no "the minutes went to" line (the first build gave Sixth Fwd\'s minutes); the count line stays',
      /a starter with 5\+ fouls in 2 of them/.test(ft) && !/the minutes went to/.test(ft) && clean(ft), ft.slice(0, 600));
  }
  {
    // ROTATION LATELY: Star (34' whenever he plays) back from 9 games out is no deep-bench spike
    const deep = {}, metas = [];
    for (let g = 1; g <= 13; g++) { const id = 300 + g, back = g <= 2 || g >= 12;
      deep[id] = hoopsGame(id, A, [back ? [101, 'Star', 'G', 34, 24, '9/18', 2, 1] : null, [102, 'Wing', 'F', 32, 16, '6/13', 2, 1], [103, 'Big', 'C', 30, 14, '6/10', 2, 1], [104, 'Fwd', 'F', 30, 10, '5/10', 2, 1],
        [105, 'Two', 'G', 30, 12, '6/10', 2, 1], [106, 'Sub', 'G', back ? 14 : 30, 8, '3/8', 1, back ? 0 : 1], [107, 'Sev', 'F', 12, 5, '2/5', 1, 0], [108, 'Bak', 'C', 12, 4, '2/4', 1, 0]]);
      metas.push(metaRow(id, A, g % 2 === 0, 100, 95, g, 'nba')); }
    const rl = sec(asked(mkD('nba', { deep, metas })), 'ROTATION LATELY');
    check('ROTATION LATELY (review): a starter back from 9 games out (34\' whenever he plays) is no deep-bench spike', !!rl && !/deep-bench spike[^\n]*P Star/.test(rl) && clean(rl), (rl.match(/[^\n]*deep-bench[^\n]*/) || [''])[0]);
  }
  {
    // SHORT-HANDED USAGE: Big and Fwd out tonight; 4 games with 2+ regulars out and none with every regular on — the shortage named is the latter
    const deep = {}, metas = [];
    for (let g = 1; g <= 8; g++) { const id = 300 + g;
      deep[id] = hoopsGame(id, A, [[101, 'Star', 'G', 30, 20, '8/15', 2, 1], [102, 'Wing', 'F', 30, 16, '6/13', 2, 1], [105, 'Two', 'G', 30, 12, '6/10', 2, 1], g <= 4 ? [103, 'Big', 'C', 30, 14, '6/10', 2, 1] : null,
        g >= 3 && g <= 6 ? [104, 'Fwd', 'F', 30, 10, '5/10', 2, 1] : null, g >= 5 ? [106, 'Third', 'F', 30, 10, '5/10', 2, 1] : null, [107, 'Sev', 'F', 12, 5, '2/5', 1, 0], [108, 'Bak', 'C', 12, 4, '2/4', 1, 0], [109, 'Dee', 'G', 10, 2, '1/3', 0, 0]]);
      metas.push(metaRow(id, A, g % 2 === 0, 100, 95, g, 'nba')); }
    const players = [{ id: 103, teamId: A, firstName: 'P', lastName: 'Big', injuryStatus: 'Out' }, { id: 104, teamId: A, firstName: 'P', lastName: 'Fwd', injuryStatus: 'Out' }];
    const su = sec(asked(mkD('nba', { deep, metas, players })), 'SHORT-HANDED USAGE');
    check('SHORT-HANDED USAGE (review): "— no game read in full with every regular on, too few…" (the first build said "only 4 game … with 2+ of its regulars out")',
      /TONIGHT listed out: P Big \(Out\), P Fwd \(Out\) — no game read in full with every regular on, too few to show where their shots went/.test(su), su.slice(-300));
  }
  {
    // SECOND QUARTERS & BENCH UNITS live in overtime: "in overtime", never "51.0 of 48 min"
    const tlOf = (id, tid, home, mine, theirs, ago) => { const cm = [[0, 0]]; for (let k = 0; k < 16; k++) cm.push([cm[k][0] + mine[k], cm[k][1] + theirs[k]]);
      const tl = cm.map(x => (home ? [x[1], x[0]] : [x[0], x[1]])); return { a: home ? 900 + id : tid, h: home ? tid : 900 + id, t: days(ago), lab: ['1st', '2nd', '3rd', '4th'], cum: [0, 4, 8, 12, 16].map(k => tl[k]), fin: tl[16], tl, fv: 1 }; };
    const sums = {}, per = { [A]: [], [H]: [] };
    for (let i = 1; i <= 8; i++) { sums[400 + i] = tlOf(400 + i, H, true, Array(16).fill(i % 2 ? 7 : 6), Array(16).fill(6), i); per[H].push(String(400 + i)); }
    const rows = t => [0, 1, 2, 3, 4, 5, 6].map(k => ({ teamId: t, playerId: t * 100 + k, player: { id: t * 100 + k, firstName: 'L', lastName: String(k) }, started: k < 5 ? 1 : 0, statValues: sv({ min: 14, pts: k < 5 ? 6 : 4 }) }));
    const d = mkD('nba', { live: true, period: 5, periodName: 'OT', trm: 2, score: [110, 108], flow: { sched: {}, perTeam: per, sums },
      stats: { gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 28, homeTeamScore: 30 }, { label: '2nd', awayTeamScore: 32, homeTeamScore: 22 }, { label: '3rd', awayTeamScore: 20, homeTeamScore: 26 }, { label: '4th', awayTeamScore: 20, homeTeamScore: 22 }, { label: 'OT', awayTeamScore: 10, homeTeamScore: 8 }], teamBoxScores: [] }, playerBoxScores: rows(A).concat(rows(H)) } });
    const sq = sec(asked(d), 'SECOND QUARTERS & BENCH UNITS'), tn = (sq.match(/\nTONIGHT[^\n]*/) || [''])[0];
    check('SECOND QUARTERS & BENCH UNITS (review): live in overtime — "TONIGHT (in overtime): the 2nd quarter ATA 32-22 LEC · bench points so far ATA 8, LEC 8"',
      tn === '\nTONIGHT (in overtime): the 2nd quarter ATA 32-22 LEC · bench points so far ATA 8, LEC 8', tn);
  }

  // ===================================================================== soccer
  {
    // RED CARDS & TEN MEN: an older summary (no rc / mx), LEC sent off in the 40th minute, the away side's goal at 40:20 — in the red's minute,
    // before it: conceded at 11 v 11, none a man down
    const pbp = { 400: { a: 950, h: H, P: 2, rf: [1, 0], gl: [[40.3, 'a', null, []]], st: { a: st5([0, 0, 40, 50, 0]), h: st5([0, 50, 40, 0, 0]) },
      x: { a: { q: [2, 2, 2, 2, 2, 2], qo: [1, 1, 1, 1, 1, 1], qx: [0.2, 0.2, 0.2, 0.2, 0.2, 0.2], cd: [] }, h: { q: [3, 3, 3, 3, 3, 3], qo: [1, 1, 1, 1, 1, 1], qx: [0.3, 0.3, 0.3, 0.3, 0.3, 0.3], cd: [[40, 'R']] } } } };
    const rd = sec(asked(mkD('soccer', { extra: { pbp } })), 'RED CARDS & TEN MEN');
    check('RED CARDS & TEN MEN (review): a goal in the red\'s own minute (40:20, the red in the 40th) is before it — "11 v 11 (40\'): … 2.3 conceded per 90 · a man down (50\'): … 0.0 conceded per 90"',
      /11 v 11 \(40'\): [^·]*— 0\.0 scored, 2\.3 conceded per 90 · a man down \(50'\): [^\n]*— 0\.0 scored, 0\.0 conceded per 90/.test(rd), (rd.match(/LEC: by the men[^\n]*/) || [''])[0]);
    // xG per 15 over the minutes of matches that have xG: four summaries, ATA a man down from the 60th, two with xG (0.1 a shot), two without
    const pb2 = {};
    for (let i = 0; i < 4; i++) { const xg = i < 2; pb2[300 + i] = { a: A, h: 900 + i, P: 2, rf: [1, 1], gl: [], x: { a: {}, h: {} }, st: { a: st5([0, 0, 90, 0, 0]), h: st5([0, 0, 90, 0, 0]) }, rc: [[60, 'a', 0, 0]],
      mx: { a: { m: [60, 30, 0], s: [6, 3, 0], o: [2, 1, 0], x: xg ? [0.6, 0.3, 0] : [0, 0, 0], g: [1, 0, 0], c: [1, 1, 0] }, h: { m: [60, 0, 30], s: [5, 0, 6], o: [2, 0, 3], x: xg ? [0.5, 0, 0.6] : [0, 0, 0], g: [0, 0, 1], c: [1, 0, 0] } } }; }
    const rx = (sec(asked(mkD('soccer', { extra: { pbp: pb2 } })), 'RED CARDS & TEN MEN').match(/ATA: by the men[^\n]*/) || [''])[0];
    check('…xG per 15 over the matches that have xG: "11 v 11 (240\'): … 0.15 xG per 15 · a man down (120\'): … 0.15 xG per 15" (the first build 0.07 over every minute)',
      /11 v 11 \(240'\): [^·]*0\.15 xG per 15[^·]*· a man down \(120'\): [^\n]*0\.15 xG per 15/.test(rx), rx);
  }
  {
    // RED CARDS & TEN MEN live at 10 v 10: even numbers again — the 11 v 11 row
    const deep = {}, metas = [];
    for (let k = 0; k < 8; k++) { const id = 200 + k; metas.push(metaRow(id, A, false, 1, 1, k + 1, 'soccer'));
      deep[id] = full(tbox(A, { sv: { sot: 4, chance: 10, yellow: 2, red: k === 0 ? 1 : 0, pos: 50 } }), tbox(900 + id, { sv: { sot: 3, chance: 9, yellow: 1, red: 0, pos: 50 } }), { scorers: { redCards: k === 0 ? { away: [{ name: 'X', minutes: ["34'"] }] } : {} } }); }
    const stats = { gameBoxScore: { teamBoxScores: [tbox(A, { sv: { red: 1, yellow: 1 } }), tbox(H, { sv: { red: 1, yellow: 2 } })], periods: [] }, playerBoxScores: [], metadata: { scorers: { redCards: { away: [{ name: 'Y', minutes: ["30'"] }], home: [{ name: 'Z', minutes: ["60'"] }] } } } };
    const tn = (sec(asked(mkD('soccer', { metas, deep, live: true, period: 2, periodName: '2nd', trm: 70, score: [1, 1], stats })), 'RED CARDS & TEN MEN').match(/\nTONIGHT[^\n]*/) || [''])[0];
    check('RED CARDS & TEN MEN (review): a red each — "ATA 10 v 10 LEC at ~70\' — even numbers again: the rest of the match from the 11 v 11 row above" (never the man-down rows)',
      /ATA 10 v 10 LEC at ~70' — even numbers again: the rest of the match from the 11 v 11 row above \(it holds 10 v 10 too\)$/.test(tn), tn);
  }
  {
    // BOOKED STARTERS & EARLY EXITS: a box with the bench's sub-on minutes but no subMinutes can't say who came off — no section
    const b0 = socFive({ subMinutes: undefined, bench: [{ id: 701, subOnMinute: "30'" }, { id: 702, subOnMinute: "55'" }] });
    const bs0 = sec(asked(mkD('soccer', b0)), 'BOOKED STARTERS & EARLY EXITS');
    check('BOOKED STARTERS & EARLY EXITS (review): boxes that don\'t say who came off are left out (no section — the first build read every starter as playing on)', bs0 === '', bs0.slice(0, 300));
    // the sub-off minute read as HALF-TIME CHANGES reads it: "HT" is the break, "45'+1" the 46th minute (not the break)
    const ln = box => (sec(asked(mkD('soccer', socFive(box))), 'BOOKED STARTERS & EARLY EXITS').match(/ATA \(last 5[^\n]*/) || [''])[0];
    const bHT = ln({ subMinutes: { 502: { subOffMinute: 'HT' }, 503: { subOffMinute: 'HT' } }, bench: [] }), b451 = ln({ subMinutes: { 502: { subOffMinute: "45'+1" }, 503: { subOffMinute: "45'+1" } }, bench: [] });
    check('…"HT" — off before 60\' in 5 (100%; 5 at the break), not carded 5 of 45 (11%; 5 at the break); "45\'+1" — off before 60\' but not at the break',
      bHT === "ATA (last 5 read in full, 50 outfield starts): carded in 5 — off before 60' in 5 (100%; 5 at the break) · not carded: off before 60' in 5 of 45 (11%; 5 at the break)"
      && b451 === "ATA (last 5 read in full, 50 outfield starts): carded in 5 — off before 60' in 5 (100%) · not carded: off before 60' in 5 of 45 (11%)", [bHT, b451]);
    // a straight red at 80' is no "off before 60'"
    const bR = ln.call(null, { subMinutes: { 509: { subOffMinute: "75'" } }, bench: [] }); // (booked 502 in all five, no red: the base)
    const red = (sec(asked(mkD('soccer', socFive({ subMinutes: { 509: { subOffMinute: "75'" } }, bench: [] }, { noBook: true, red: "80'" }))), 'BOOKED STARTERS & EARLY EXITS').match(/ATA \(last 5[^\n]*/) || [''])[0];
    check('…a red at 80\': "carded in 1 — off before 60\' in 0 (0%)" (no "1 sent off" inside the before-60\' bracket)', red === "ATA (last 5 read in full, 50 outfield starts): carded in 1 — off before 60' in 0 (0%) · not carded: off before 60' in 0 of 49 (0%)" && !!bR, red);
  }
  // ===================================================================== the second round
  {
    // SECOND QUARTERS & BENCH UNITS at "End 4th", 0:00 — still regulation: "48.0 of 48 min", never "in overtime"
    const tlOf = (id, tid, home, mine, theirs, ago) => { const cm = [[0, 0]]; for (let k = 0; k < 16; k++) cm.push([cm[k][0] + mine[k], cm[k][1] + theirs[k]]);
      const tl = cm.map(x => (home ? [x[1], x[0]] : [x[0], x[1]])); return { a: home ? 900 + id : tid, h: home ? tid : 900 + id, t: days(ago), lab: ['1st', '2nd', '3rd', '4th'], cum: [0, 4, 8, 12, 16].map(k => tl[k]), fin: tl[16], tl, fv: 1 }; };
    const sums = {}, per = { [A]: [], [H]: [] };
    for (let i = 1; i <= 8; i++) { sums[400 + i] = tlOf(400 + i, H, true, Array(16).fill(i % 2 ? 7 : 6), Array(16).fill(6), i); per[H].push(String(400 + i)); }
    const rows = t => [0, 1, 2, 3, 4, 5, 6].map(k => ({ teamId: t, playerId: t * 100 + k, player: { id: t * 100 + k, firstName: 'L', lastName: String(k) }, started: k < 5 ? 1 : 0, statValues: sv({ min: 14, pts: k < 5 ? 6 : 4 }) }));
    const d = mkD('nba', { live: true, period: 4, periodName: 'End 4th', trm: 0, trs: 0, score: [100, 100], flow: { sched: {}, perTeam: per, sums },
      stats: { gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 28, homeTeamScore: 30 }, { label: '2nd', awayTeamScore: 32, homeTeamScore: 22 }, { label: '3rd', awayTeamScore: 20, homeTeamScore: 26 }, { label: '4th', awayTeamScore: 20, homeTeamScore: 22 }], teamBoxScores: [] }, playerBoxScores: rows(A).concat(rows(H)) } });
    const tn = (sec(asked(d), 'SECOND QUARTERS & BENCH UNITS').match(/\nTONIGHT[^\n]*/) || [''])[0];
    check('SECOND QUARTERS & BENCH UNITS (second round): at "End 4th" — "TONIGHT (48.0 of 48 min): …", never "in overtime"', /^\nTONIGHT \(48\.0 of 48 min\): the 2nd quarter ATA 32-22 LEC/.test(tn), tn);
  }
  {
    // BOOKED STARTERS' card-prone line: 502 booked in all five, sent off at 80' in one — no "(1 sent off)" in its before-60' bracket either
    const b = socFive({ subMinutes: { 509: { subOffMinute: "75'" } }, bench: [] }, { red: "80'" });
    const cp = ((sec(asked(mkD('soccer', b)), 'BOOKED STARTERS & EARLY EXITS').match(/\n {2}card-prone starters:[^\n]*/) || [''])[0]).trim();
    check('BOOKED STARTERS (second round): the card-prone line — "carded in 5 of 5 starts — off before 60\' in 0 of those, in 0 of the other 0" (a red at 80\' no early exit)',
      cp === "card-prone starters: X P502 carded in 5 of 5 starts — off before 60' in 0 of those, in 0 of the other 0", cp);
  }
  {
    // GOALIES, SPECIAL TEAMS & LUCK: the starter as every hockey section has him (startGoalie), never the most ice time — on v126_nhl_unit.js'
    // fixture, LEC's three newest games: GoalieOne off after 4 on 8 in 15 minutes, GoalieTwo the last 45
    const fs = require('fs'), src = fs.readFileSync(require('path').join(__dirname, 'v126_nhl_unit.js'), 'utf8');
    const pre = src.slice(0, src.indexOf('// ===================================================================== the shared helpers')).replace("require('./_script')", `require(${JSON.stringify(require.resolve('./_script'))})`).replace(/\bload\((\[[^\]]*\])\)/, FILE ? `load($1, {}, { file: ${JSON.stringify(FILE)} })` : 'load($1, {})');
    const X = new Function('require', pre + '\nreturn { S, mkD, games, row, G1, G2, H, sec };')(require);
    for (const k of [10, 11, 12]) X.games[k].full.playerBoxScores = [X.row(X.G1, X.H, { 'sv/s': '4/8', 'sv%': 50, toi: '15:00' }), X.row(X.G2, X.H, { 'sv/s': '28/29', 'sv%': 96.6, toi: '45:00' })];
    for (const g of X.games) for (const b of g.full.playerBoxScores) if (b.position === 'G' && !b.statValues.some(q => q.label === 'sv%')) b.statValues.push({ label: 'sv%', value: 90 });
    const txt = X.S.brief(X.mkD()), gl = (X.sec(txt, 'GOALIES, SPECIAL TEAMS & LUCK').match(/LEC goalies[^\n]*/) || [''])[0], gr = (X.sec(txt, 'GOALIE REST').match(/LEC in net lately[^\n]*/) || [''])[0];
    const n1 = +((gl.match(/LEC GoalieOne (\d+) starts/) || [])[1] || 0), r1 = +((gr.match(/LEC GoalieOne started (\d+)\//) || [])[1] || -1);
    check('GOALIES, SPECIAL TEAMS & LUCK (second round): GoalieOne\'s starts as GOALIE REST counts them (the pulled starter\'s, not his reliever\'s)', !!gl && n1 > 0 && n1 === r1, [gl.slice(0, 200), gr.slice(0, 200)]);
  }
  check('no reading section crashed anywhere in this test', !crashed().length, crashed());
  done();
})();
