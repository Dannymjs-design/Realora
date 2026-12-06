// 1.41 — the reading's own chances connected to its projected score, followed live, and overtime as a part of its own (the user, COL @
// NYR in overtime at 3-3: "it had a over 5.5 goal reading … that is a very high percentage for no overtime … 1 away from ot so make sure
// every thing is connected there might be other stuff like this happening too, also are there sections for when ot happens? like live
// projections? also another section should open up when ot happens next to final … and start a projection from there … for all sports
// and ot"). The Projections tab, in overtime, still said "Overtime No 84%" and "COL to score in the 3rd period Yes 75%" as read before the
// game — Claude's own chances, never tied to its projected score, never followed live, never settled. Now:
//   1. a read about one part's score ("COL to score in the 3rd period") is priced from the projected score (readPartScore) — 1.40 left it
//      unpriced (readOdd turned every read about a part away);
//   2. each chance the projected score prices is held within READ_HOLD (5) points of it (readHold; Claude's own kept as held_from);
//   3. the chances get a "Now" column once the game is on: where each stands, from the projected score and the time left, carried from its
//      own chance (readNow), ✓ / ✗ once the game has settled it;
//   4. once overtime starts — or is next, level at "End …" — the score by part gets its own column beside the Final: what overtime has come
//      to › what is still to come (the Final's own rest: the NHL's one goal to the winner, baseball's extra innings, the plain rate
//      elsewhere; soccer's extra time, which the tab never showed, from the plain rate over its 30 minutes), for every team sport; after a
//      final that went past regulation, what overtime came to.
// Everything else on the tab — before the game, in regulation — is drawn byte for byte as 1.40 drew it. Fixtures are made up but shaped
// like Real's.
const { load, check, done } = require('./_script');
const { execSync } = require('child_process');
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const odd = h => /\bNaN\b|\bundefined\b|\bnull%|Infinity|\[object/.test(txtOf(h)) || /data-[a-z]+="(NaN|undefined|null|Infinity|-Infinity)"/.test(h);
const near = (a, b, e = 0.6) => Number.isFinite(+a) && Math.abs(+a - b) <= e;
let old = null; try { old = execSync('git show d215ef3:real-predictor.user.js', { cwd: __dirname, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 }).toString(); } catch { old = null; }

const NAMES = ['predHtml', 'gameProjHtml', 'projLive', 'readAsPicks', 'stampReads', 'readFit', 'readHold', 'readNow', 'auditPred', 'tablesHtml', 'cur', 'view', 'diag'];
const S = load(NAMES, { settings: { minConf: 60 } });
const O = old ? load(NAMES.filter(n => !/^read(Hold|Now)$/.test(n)), { settings: { minConf: 60 } }, { src: old }) : null;
const notes = re => Object.values(S.diag.items).filter(x => re.test(x.kind));

const nhlN = { a: ['COL', 'Colorado', 'Avalanche'], h: ['NYR', 'New York', 'Rangers'] };
const nbaN = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
const mlbN = { a: ['NYY', 'New York', 'Yankees'], h: ['BOS', 'Boston', 'Red Sox'] };
const socN = { a: ['RMA', 'Real Madrid', 'Madrid'], h: ['BAR', 'Barcelona', 'Barca'] };
const mkRec = (sport, names, pp, parts, reads = [], extra = {}) => ({ at: Date.now() - 6000e3, kind: 'pre', sport, label: 'x', names, bar: 60, fracRaw: 1, ...extra,
  pred: { summary: 's', winner: { team: names.h[0], win_probability: 55 }, projected_points: pp, period_points: parts, team_stats: [], market_reads: reads, team_picks: [], player_props: [], player_projections: [] } });
const L = rows => rows.map(([label, a, h], i) => ({ sequence: i + 1, label, awayTeamScore: a, homeTeamScore: h }));
const gameOf = (sport, names, g) => ({ id: 9, sport, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: names.a[0], name: names.a[2] || names.a[1] }, homeTeam: { key: names.h[0], name: names.h[2] || names.h[1] }, dateTime: new Date(Date.now() - 9000e3).toISOString(), ...g });
const show = (X, rec, g, periods, extra = {}) => {
  Object.assign(X.cur, { sport: rec.sport, key: rec.sport + ':9', gameId: 9, watch: { id: 9, sport: rec.sport }, game: gameOf(rec.sport, rec.names, g), data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done',
    liveTeamBox: [{ teamId: 1, statValues: sv({ sog: 30 }) }, { teamId: 2, statValues: sv({ sog: 28 }) }], liveBox: [], livePeriods: periods, liveInjuries: [], finalBox: undefined, finalBoxFor: undefined, finalBoxWait: undefined, boxAt: Date.now(), ...extra });
  X.view.tab = 'players';
  return String(X.predHtml());
};
const partsOf = h => { const i = h.indexOf('<div class="tbl"><table><thead><tr><th>Score by part'); if (i < 0) return ''; return h.slice(i, h.indexOf('</table></div>', i) + 14); };
const readsOf = h => { const i = h.indexOf('<div class="tbl"><table><thead><tr><th>The reading\'s own chances'); if (i < 0) return ''; return h.slice(i, h.indexOf('</table></div>', i) + 14); };
const legendOf = h => (h.match(/<div class="dim small msg">(Live|Final) —[^]*?<\/div>/) || [''])[0];
const rowOf = (h, re) => (readsOf(h).match(new RegExp(`<tr><td[^>]*>${re}<\\/td>[^]*?<\\/tr>`)) || [''])[0];
const cellsOf = r => [...String(r).matchAll(/<td[^>]*>([^]*?)<\/td>/g)].map(m => txtOf(m[1]));
const p3 = [{ period: 'P1', away: 1, home: 1.1 }, { period: 'P2', away: 1.1, home: 1.2 }, { period: 'P3', away: 1, home: 1.1 }];
const reads = () => [{ market: 'Overtime', probability: 16, team: 'game', basis: 'close games' }, { market: 'COL to score in the 3rd period', probability: 75, team: 'COL' }, { market: 'NYR to score in the 3rd period', probability: 57, team: 'NYR' }];
const preGame = (sport, names) => gameOf(sport, names, { status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 3600e3).toISOString() });

(async () => {
  // ── 1. a read about one part's score, priced from the projected score
  const r1 = mkRec('nhl', nhlN, { away: 3.1, home: 3.4 }, p3, reads());
  const A = x => S.readAsPicks(x, r1);
  const col = A({ market: 'COL to score in the 3rd period', probability: 75, team: 'COL' }), any = A({ market: 'A goal in the 1st period', probability: 80, team: 'game' });
  check('1. "COL to score in the 3rd period" is COL\'s 3rd-period total over 0.5 (1.40: not priced at all — readOdd turned every read about a part away)', col && col.how === 'and' && col.parts.length === 1 && col.parts[0].t.market === 'COL 3rd Period Team Total' && col.parts[0].t.pick === 'Over 0.5' && col.parts[0].t.team === 'COL' && col.parts[0].t.counts === 'score', JSON.stringify(col));
  check('…"a goal in the 1st period" the game\'s 1st-period total over 0.5', any && any.parts[0].t.market === '1st Period Total' && any.parts[0].t.team === 'game', JSON.stringify(any));
  const r1s = JSON.parse(JSON.stringify(r1)); S.stampReads(r1s.pred, r1s, preGame('nhl', nhlN), null);
  const [ot1, colR, nyrR] = r1s.pred.market_reads;
  check('…priced from the reading\'s own score: COL ~1.0 in the 3rd → 1 − e^−1.0 ≈ 63–65%, NYR ~1.1 → ≈ 67–68%', near(colR.own, 64.4, 1.5) && near(nyrR.own, 67.8, 1.5), `${colR.own} / ${nyrR.own}`);
  const more = [['nhl', nhlN, 'Both teams to score in the 2nd period', 'game'], ['nhl', nhlN, 'COL to score 2+ in the 3rd period', 'COL'], ['nhl', nhlN, 'COL not to score in the 3rd period', 'COL'], ['nhl', nhlN, 'COL to score first in the 3rd period', 'COL'], ['nhl', nhlN, 'COL to score a power play goal in the 2nd period', 'COL'], ['nba', nbaN, 'IND to score 30+ in the 1st quarter', 'IND']];
  check('…a negative, a count, both sides, "first", a power play — left to the rules before 1.41 (none of these priced as a part\'s plain score)', more.every(([sp, nm, m, t]) => { const r = S.readAsPicks({ market: m, probability: 60, team: t }, mkRec(sp, nm, sp === 'nba' ? { away: 110, home: 112 } : { away: 3.1, home: 3.4 }, [])); return !r || !r.parts.some(p => / Team Total$| Total$/.test(p.t.market) && p.t.pick === 'Over 0.5' && /Period|Quarter/.test(p.t.market)); }), more.map(([sp, nm, m, t]) => `${m}: ${JSON.stringify(S.readAsPicks({ market: m, probability: 60, team: t }, mkRec(sp, nm, { away: 3.1, home: 3.4 }, [])))}`).join(' | '));
  const other = [['soccer', socN, { away: 1.3, home: 1.5 }, [{ period: 'H1', away: 0.6, home: 0.7 }], ['BAR to score in the 1st half', 'BAR'], ['A goal in the 1st half', 'game'], ['RMA to score in both halves', 'RMA'], ['Both teams to score', 'game'], ['Draw', 'game']],
    ['mlb', mlbN, { away: 4.5, home: 4.2 }, [{ period: 'I1', away: 0.5, home: 0.5 }], ['A run in the 1st inning', 'game'], ['NYY to score in the 1st inning', 'NYY'], ['Extra innings', 'game']],
    ['nhl', nhlN, { away: 3.1, home: 3.4 }, p3, ['COL to score', 'COL'], ['Overtime', 'game'], ['Total goals over 6.5', 'game']]];
  if (O) {
    let same = 0, diff = [];
    for (const [sp, nm, pp, parts, ...qs] of other) for (const [m, t] of qs) { const ra = mkRec(sp, nm, pp, parts, [{ market: m, probability: 60, team: t }]), rb = JSON.parse(JSON.stringify(ra)); const gm = preGame(sp, nm); S.stampReads(ra.pred, ra, gm, null); O.stampReads(rb.pred, rb, gm, null); const a = ra.pred.market_reads[0], b = rb.pred.market_reads[0]; if (a.own === b.own && a.own_q === b.own_q) same++; else diff.push(`${m}: ${a.own} vs ${b.own}`); }
    check('…every read 1.40 priced is priced exactly as 1.40 did (soccer\'s halves, baseball\'s 1st inning, a side to score, overtime, a total)', diff.length === 0 && same >= 9, diff.join(' | ') || `${same} the same`);
  } else check('(1.40 not in git here — the comparison with it is skipped)', true);

  // ── 2. held to its own projected score
  check('2. a chance more than 5 points from its own score is held 5 points from it: "COL to score in the 3rd period" 75 → 69.4 (own 64.4), Claude\'s 75 kept as held_from', near(colR.probability, colR.own + 5, 0.11) && colR.held_from === 75, JSON.stringify(colR));
  check('…from below too: NYR 57 → 62.8 (own 67.8)', near(nyrR.probability, nyrR.own - 5, 0.11) && nyrR.held_from === 57, JSON.stringify(nyrR));
  check('…one within 5 points is left as Claude said it (Overtime 16 beside its own ~16): no held_from', ot1.probability === 16 && ot1.held_from == null, JSON.stringify(ot1));
  const h1 = { probability: 40, own: 50, own_q: 60 }; S.readHold(h1); const h2 = { probability: 90, own: 50, own_q: 60 }; S.readHold(h2); const h3 = { probability: 63, own: 50, own_q: 60 }; S.readHold(h3); const h4 = { probability: 90 }; S.readHold(h4); const h5 = { probability: 90, own: '' }; S.readHold(h5);
  check('…the band runs from the lower of own / own_q − 5 to the higher + 5 (40 → 45, 90 → 65, 63 left); no own — left alone', h1.probability === 45 && h1.held_from === 40 && h2.probability === 65 && h3.probability === 63 && h3.held_from == null && h4.probability === 90 && h4.held_from == null && h5.probability === 90, JSON.stringify([h1, h2, h3, h4, h5]));
  // the audit: Claude's own number 10+ off — noted as held, never as "doesn't fit"
  const far = mkRec('nhl', nhlN, { away: 3.1, home: 3.4 }, p3, [{ market: 'COL to score in the 3rd period', probability: 92, team: 'COL' }], { at: Date.now() });
  S.stampReads(far.pred, far, preGame('nhl', nhlN), null);
  S.auditPred(far, null, preGame('nhl', nhlN));
  const held = notes(/was held to its own projected score/), misfit = notes(/doesn't fit its own projected score/);
  check('…the problem log: Claude\'s 92 against its own ~64 is "A chance of the reading was held to its own projected score" (92% → 69%), not "doesn\'t fit"', held.length === 1 && /92% → 69%/.test(JSON.stringify(held[0])) && misfit.length === 0, JSON.stringify(held.concat(misfit)).slice(0, 400));
  const oldR = mkRec('nhl', nhlN, { away: 3.1, home: 3.4 }, p3, [{ market: 'Overtime', probability: 45, team: 'game' }], { at: Date.now() });
  S.auditPred(oldR, null, preGame('nhl', nhlN));
  check('…a reading saved before 1.41 (no hold): still "doesn\'t fit its own projected score"', notes(/doesn't fit its own projected score/).length === 1);

  // ── 3. the chances now: COL @ NYR
  const P = (a, b, c, ot) => L([['1st', ...a], ['2nd', ...b], ['3rd', ...c], ...(ot ? [['OT', ...ot]] : [])]);
  const preH = show(S, r1s, { status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 3600e3).toISOString() }, []);
  check('3. before the game: no "Now" column (as 1.40)', readsOf(preH) && !/<th[^>]*>Now<\/th>|<th[^>]*>Final<\/th>/.test(readsOf(preH)), readsOf(preH).slice(0, 300));
  const lateH = show(S, r1s, { period: 3, periodName: '3rd', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 2 }, P([1, 1], [2, 1], [0, 0]));
  const rOT = cellsOf(rowOf(lateH, 'Overtime')), rCOL = cellsOf(rowOf(lateH, 'COL to score in the 3rd period')), rNYR = cellsOf(rowOf(lateH, 'NYR to score in the 3rd period'));
  check('…in the 3rd, COL 3-2 with 5:00 left: a "Now" column beside each chance', /<th title="where each stands now[^"]*">Now<\/th>/.test(readsOf(lateH)) && rOT.length === 4, rOT.join(' | '));
  check('…COL to score in the 3rd (none yet, 5 minutes left): no longer the 69% read before the game — Yes about a quarter', /^Yes (1\d|2\d|3[0-5])%$/.test(rCOL[3]), rCOL.join(' | '));
  check('…NYR to score in the 3rd (none yet, 5 minutes left, its goalie likely pulled): Yes about a quarter too', /^Yes (1\d|2\d|3[0-5])%$/.test(rNYR[3]), rNYR.join(' | '));
  check('…Overtime: the reading\'s No, from where the game stands — one NYR goal from level, 5 minutes left (a number, not the 84 read before the game: No 70–90%)', /^No (7\d|8\d|90)%$/.test(rOT[3]), rOT.join(' | '));
  const otH = show(S, r1s, { period: 4, periodName: 'OT', timeRemainingMinutes: 4, timeRemainingSeconds: 40, awayTeamScore: 3, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1], [0, 0]));
  const oOT = cellsOf(rowOf(otH, 'Overtime')), oCOL = cellsOf(rowOf(otH, 'COL to score in the 3rd period')), oNYR = cellsOf(rowOf(otH, 'NYR to score in the 3rd period'));
  check('…in overtime at 3-3 (the user\'s screenshot): Overtime is settled — ✗ Yes (the reading leaned No), never "No 84%" as the game\'s state', oOT[3] === '✗ Yes' && /class="g-f">✗ Yes/.test(rowOf(otH, 'Overtime')), oOT.join(' | '));
  check('…COL didn\'t score in the 3rd: ✗ No; NYR did: ✓ Yes (green)', oCOL[3] === '✗ No' && oNYR[3] === '✓ Yes' && /class="g-a">✓ Yes/.test(rowOf(otH, 'NYR to score in the 3rd period')), `${oCOL.join(' | ')} · ${oNYR.join(' | ')}`);
  check('…the held chance says what Claude said in its title ("Claude said Yes 75% — kept within 5 points …")', /title="Claude said Yes 75% — kept within 5 points of what the reading&#39;s own projected score gives"/.test(rowOf(otH, 'COL to score in the 3rd period')) || /title="Claude said Yes 75% — kept within 5 points of what the reading's own projected score gives"/.test(rowOf(otH, 'COL to score in the 3rd period')), rowOf(otH, 'COL to score in the 3rd period').slice(0, 400));
  const finH = show(S, r1s, { status: 'final', period: 4, periodName: 'Final/OT', timeRemainingMinutes: 2, timeRemainingSeconds: 10, awayTeamScore: 4, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1], [1, 0]), { finalBox: 'nhl:9', finalBoxFor: 9 });
  check('…after the final: the column says "Final", each settled', /<th title="[^"]*">Final<\/th>/.test(readsOf(finH)) && cellsOf(rowOf(finH, 'Overtime'))[3] === '✗ Yes', readsOf(finH).slice(0, 500));
  check('…no NaN / undefined anywhere on the tab, in the 3rd, in overtime or after the final', !odd(lateH) && !odd(otH) && !odd(finH));

  // ── 4. overtime's own column
  const nhlR = mkRec('nhl', nhlN, { away: 3.1, home: 3.4 }, p3);
  const nO = partsOf(show(S, nhlR, { period: 4, periodName: 'OT', timeRemainingMinutes: 4, timeRemainingSeconds: 40, awayTeamScore: 3, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1], [0, 0])));
  const nums = (h, i) => [...h.matchAll(/<td class="otc"[^>]*>([^]*?)<\/td>/g)].map(m => txtOf(m[1]))[i];
  check('4. NHL in overtime at 3-3: "● OT" beside the Final, each side 0 › its chance of the one goal that ends it (the two add up to 1)', /<th>P3<\/th><th class="otc" title="overtime: now › projected[^"]*">● OT<\/th><th>Final<\/th>/.test(nO) && /^0 › 0\.\d$/.test(nums(nO, 0)) && /^0 › 0\.\d$/.test(nums(nO, 1)) && near(+nums(nO, 0).split('› ')[1] + +nums(nO, 1).split('› ')[1], 1, 0.11), `${nums(nO, 0)} / ${nums(nO, 1)} · ${nO.slice(0, 300)}`);
  check('…the Final is regulation + overtime: 3 › 3.5 (as 1.40 had it); nothing ticks — one goal, no clock to run', /3 › <b class="lp[^"]*">3\.\d<\/b><\/td><\/tr>/.test(nO) && !/class="otc"[^>]*>[^<]*<span class="lt"/.test(nO), nO.slice(-700));
  const nE = partsOf(show(S, nhlR, { period: 3, periodName: 'End 3rd', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1])));
  check('…level at "End 3rd": "OT · next", 0 › each side\'s share of the goal to come', /<th class="otc" title="overtime, next — projected from the score as it stands[^"]*">OT · next<\/th>/.test(nE) && /^0 › 0\.\d$/.test(nums(nE, 0)), nE.slice(0, 400));
  const nS = partsOf(show(S, nhlR, { period: 5, periodName: 'SO', seasonType: 'regular', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1], [0, 0])));
  check('…a shoot-out: "● OT/SO"', /<th class="otc"[^>]*>● OT\/SO<\/th>/.test(nS), nS.slice(0, 400));
  const nF = partsOf(show(S, nhlR, { status: 'final', period: 4, periodName: 'Final/OT', timeRemainingMinutes: 2, timeRemainingSeconds: 10, awayTeamScore: 4, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1], [1, 0]), { finalBox: 'nhl:9', finalBoxFor: 9 }));
  check('…after a final in overtime: "OT" says what it came to (COL 1, NYR 0) beside the Final 4 (3.1)', /<th class="otc" title="what overtime came to">OT<\/th>/.test(nF) && nums(nF, 0) === '1' && nums(nF, 1) === '0' && /4 \(3\.1\)/.test(txtOf(nF)), txtOf(nF));
  const nR = partsOf(show(S, nhlR, { period: 3, periodName: '3rd', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 2 }, P([1, 1], [2, 1], [0, 0])));
  const nRF = partsOf(show(S, nhlR, { status: 'final', period: 3, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 4, homeTeamScore: 2 }, P([1, 1], [2, 1], [1, 0]), { finalBox: 'nhl:9', finalBoxFor: 9 }));
  check('…in regulation, and after a final in regulation: no overtime column', nR && !/otc/.test(nR) && nRF && !/otc/.test(nRF));
  const nN = show(S, mkRec('nhl', nhlN, { away: 3.1, home: 3.4 }, []), { period: 4, periodName: 'OT', timeRemainingMinutes: 4, timeRemainingSeconds: 40, awayTeamScore: 3, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1], [0, 0]));
  check('…a reading with no score by part: in overtime the table opens anyway — OT and the Final, under the live legend', /<th>Score by part<\/th><th class="otc"[^>]*>● OT<\/th><th>Final<\/th>/.test(partsOf(nN)) && /Live — now › projected/.test(legendOf(nN)), partsOf(nN).slice(0, 300));
  const nq = [{ period: 'Q1', away: 27, home: 28 }, { period: 'Q2', away: 28, home: 28 }, { period: 'Q3', away: 27, home: 28 }, { period: 'Q4', away: 28, home: 28 }];
  const nbaR = mkRec('nba', nbaN, { away: 110, home: 112 }, nq), Q = (...ot) => L([['1st', 25, 25], ['2nd', 25, 25], ['3rd', 25, 25], ['4th', 25, 25], ...ot]);
  const bO = show(S, nbaR, { period: 5, periodName: 'OT', timeRemainingMinutes: 3, timeRemainingSeconds: 0, awayTeamScore: 104, homeTeamScore: 104 }, Q(['OT', 4, 4])), bOp = partsOf(bO);
  const lt = (bOp.match(/<td class="otc"[^>]*>4 › <span class="lt" data-s="(\d+)" data-h="4" data-m="([\d.]+)"[^>]*>/) || []);
  check('…NBA in overtime, 104-104 after 100-100 with 3:00 left: "● OT" 4 › 4 + the plain rate over 3 minutes (~7), running with the clock (data-s 180)', /● OT<\/th><th>Final<\/th>/.test(bOp) && lt[1] === '180' && near(+lt[2], 7.1, 1.5), bOp.slice(0, 800));
  check('…its Final is regulation + overtime: 104 › 104 + the same rest', (() => { const f = bOp.match(/104 › <span class="lt" data-s="180" data-h="104" data-m="([\d.]+)"/); return f && +f[1] === +lt[2]; })(), bOp.slice(-800));
  check('…the legend\'s time left coloured by overtime\'s own length (3:00 of 5 — green), not by the game\'s 48 minutes (red)', /<span class="lc g-a">3:00\.0<\/span>/.test(legendOf(bO)), legendOf(bO));
  const b2 = partsOf(show(S, nbaR, { period: 6, periodName: '2OT', timeRemainingMinutes: 1, timeRemainingSeconds: 0, awayTeamScore: 112, homeTeamScore: 110 }, Q(['OT', 5, 5], ['2OT', 7, 5])));
  check('…a 2nd overtime: one column for every overtime (IND 12, CLE 10 so far), its title naming the 2nd', /<th class="otc" title="every overtime \(now the 2nd\): now › projected[^"]*">● OT<\/th>/.test(b2) && /^12 › /.test(nums(b2, 0)) && /^10 › /.test(nums(b2, 1)), b2.slice(0, 400));
  const bE = partsOf(show(S, nbaR, { period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 100, homeTeamScore: 100 }, Q()));
  check('…level at "End 4th": "OT · next", 0 › a whole overtime at the plain rate (~12 a side)', /OT · next<\/th>/.test(bE) && (() => { const v = +nums(bE, 0).split('› ')[1]; return /^0 › /.test(nums(bE, 0)) && v > 9 && v < 15; })(), nums(bE, 0));
  const mlbR = mkRec('mlb', mlbN, { away: 4.5, home: 4.5 }, [{ period: 'F5', away: 2.5, home: 2.5 }]);
  const inn = L([...Array.from({ length: 9 }, (_, i) => [String(i + 1), i === 0 ? 4 : 0, i === 1 ? 4 : 0]), ['10', null, null], ['H', 9, 8], ['E', 0, 1]]);
  const mX = partsOf(show(S, mlbR, { period: 10, periodName: 'Top 10th', awayTeamScore: 4, homeTeamScore: 4 }, inn));
  check('…baseball in extra innings, 4-4 in the top of the 10th: "● Extras", 0 › the runs still to come from the very game the run lines read (the away side more — the home side stops at a walk-off)', /<th class="otc"[^>]*>● Extras<\/th>/.test(mX) && (() => { const a = +nums(mX, 0).split('› ')[1], h = +nums(mX, 1).split('› ')[1]; return a > 0.6 && a < 3 && h > 0.3 && h < a; })(), `${nums(mX, 0)} / ${nums(mX, 1)}`);
  const socR = mkRec('soccer', socN, { away: 1.3, home: 1.5 }, [{ period: 'H1', away: 0.6, home: 0.7 }, { period: 'H2', away: 0.7, home: 0.8 }]);
  const sOH = show(S, socR, { period: 3, periodName: '1st ET', timeRemainingMinutes: 97, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1 }, L([['1st', 1, 0], ['2nd', 0, 1]])), sO = partsOf(sOH);
  check('…soccer\'s extra time, 1-1 at 97\' (1.40: no live tab at all): the halves as they came, "● ET" 0 › the plain rate over the 23 minutes left (~0.3 a side), the Final 1 › 1.3', /<th>H1<\/th><th>H2<\/th><th class="otc"[^>]*>● ET<\/th><th>Final<\/th>/.test(sO) && /^0 › 0\.3$/.test(nums(sO, 0)) && /RMA 1 0 0 › 0\.3 1 › 1\.3 BAR 0 1 0 › 0\.3 1 › 1\.3$/.test(txtOf(sO)) && /<b>1<\/b>/.test(sO), txtOf(sO));
  check('…its legend: "1st ET · 23:00.0 left" (Real\'s clock isn\'t read in extra time — it stays put)', /1st ET · (<span[^>]*>)?23:00\.0(<\/span>)? left/.test(legendOf(sOH)), legendOf(sOH));
  const sP = partsOf(show(S, socR, { period: 5, periodName: 'Penalties', timeRemainingMinutes: 120, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1 }, L([['1st', 1, 0], ['2nd', 0, 1], ['ET1', 0, 0], ['ET2', 0, 0]])));
  check('…penalties: "● ET/pens", nothing more to come in the score', /● ET\/pens<\/th>/.test(sP) && /^0 › 0\.0$/.test(nums(sP, 0)), txtOf(sP));
  check('…no NaN / undefined in any of them', [nO, nE, nS, nF, nN, bO, b2, bE, mX, sOH, sP].every(h => !odd(h)));

  // ── 5. byte for byte as 1.40 elsewhere
  if (O) {
    const nr = mkRec('nba', nbaN, { away: 110, home: 112 }, nq), cases = [
      [nr, { status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 3600e3).toISOString() }, []],
      [nr, { period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 80, homeTeamScore: 78 }, L([['1st', 25, 30], ['2nd', 30, 24], ['3rd', 25, 24]])],
      [nhlR, { period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 1 }, L([['1st', 1, 1], ['2nd', 1, 0]])],
      [socR, { period: 2, periodName: '2nd Half', timeRemainingMinutes: 70, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 }, L([['1st', 1, 0], ['2nd', 0, 0]])]];
    const strip = h => h.replace(/ data-g="[^"]*"/g, '').replace(/🔧 \d+</g, '🔧<'); // (each cell's key carries the reading's time — the same either way; the 🔧 count is §2's audit notes)
    const diffs = cases.map(([rec, g, per]) => strip(show(S, rec, g, per)) === strip(show(O, rec, g, per)));
    check('5. before the game and in regulation (NBA, NHL, soccer — no chances), the Projections tab is byte for byte 1.40\'s', diffs.every(Boolean), JSON.stringify(diffs));
  } else check('(1.40 not in git here — the byte-for-byte comparison is skipped)', true);
  done();
})();
