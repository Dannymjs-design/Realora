// (the visual review of 1.95.0, its 10: no long dash in the panel's own words: "Live: now", "Final: actual", a comma or a full stop elsewhere)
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
// (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — the old tenths on every card clock were the defect; every clock is now Real's form: whole seconds, tenths in the last minute)
const { load, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git'); // (1.70.0: a commit this checkout lacks fails in a shallow clone — tests/_git.js)
const { clk169 } = require('./_n169'); // (1.69.0 (h1): 1.40's clocks in Real's form — see tests/_n169.js)
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const odd = h => /\bNaN\b|\bundefined\b|\bnull%|Infinity|\[object/.test(txtOf(h)) || /data-[a-z]+="(NaN|undefined|null|Infinity|-Infinity)"/.test(h);
const near = (a, b, e = 0.6) => Number.isFinite(+a) && Math.abs(+a - b) <= e;
const old = gitShow('d215ef3');

const NAMES = ['predHtml', 'gameProjHtml', 'projLive', 'readAsPicks', 'stampReads', 'readFit', 'readHold', 'readNow', 'auditPred', 'tablesHtml', 'cur', 'view', 'diag'];
// (1.63.13: soccer's rest learns from what the game shows after the reading — gameOpen, checked in v16313_unit.js; this comparison with an older version is made with it switched off, so it still shows nothing ELSE changed)
const SRC_NO_OPEN = (() => { const s0 = require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8'), k = 'function gameOpen(expSince, goals, xgSince) {'; if (!s0.includes(k)) throw new Error('gameOpen not found'); return s0.replace(k, `${k} return 1;`); })();
const S = load(NAMES, { settings: { totalsHigh: false, minConf: 60 } }, { src: require('./_soc').noSoc(SRC_NO_OPEN) } /* (soccer's own clock taken out as well — tests/_soc.js) */);
const O = old ? load(NAMES.filter(n => !/^read(Hold|Now)$/.test(n)), { settings: { totalsHigh: false, minConf: 60 } }, { src: old }) : null;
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
const legendOf = h => (h.match(/<div class="dim small msg">(Live|Final):[^]*?<\/div>/) || [''])[0];
const rowOf = (h, re) => (readsOf(h).match(new RegExp(`<tr><td[^>]*>${re}<\\/td>[^]*?<\\/tr>`)) || [''])[0];
const cellsOf = r => [...String(r).matchAll(/<td[^>]*>([^]*?)<\/td>/g)].map(m => txtOf(m[1]));
const p3 = [{ period: 'P1', away: 1, home: 1.1 }, { period: 'P2', away: 1.1, home: 1.2 }, { period: 'P3', away: 1, home: 1.1 }];
const reads = () => [{ market: 'Overtime', probability: 19, team: 'game', basis: 'close games' }, /* (16 before 1.70.1 (n): the reading's own overtime is 22.7 now — see below —, so 19 is the case within 5 points of it) */ { market: 'COL to score in the 3rd period', probability: 75, team: 'COL' }, { market: 'NYR to score in the 3rd period', probability: 57, team: 'NYR' }];
const preGame = (sport, names) => gameOf(sport, names, { status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 3600e3).toISOString() });

(async () => {
  // ── 1. a read about one part's score, priced from the projected score
  const r1 = mkRec('nhl', nhlN, { away: 3.1, home: 3.4 }, p3, reads());
  const A = x => S.readAsPicks(x, r1);
  const col = A({ market: 'COL to score in the 3rd period', probability: 75, team: 'COL' }), any = A({ market: 'A goal in the 1st period', probability: 80, team: 'game' });
  // (1.41 review: before kick-off a part with a period_points row of its own is priced from that row — as 1.40's own reads of a half / an
  //  inning are —, else as a window of the whole projected score)
  check('1. "COL to score in the 3rd period" is COL\'s total over 0.5 in the reading\'s own P3 row (1.40: not priced at all — readOdd turned every read about a part away)', col && col.how === 'and' && col.parts.length === 1 && col.parts[0].t.market === 'COL Team Total' && col.parts[0].t.pick === 'Over 0.5' && col.parts[0].t.team === 'COL' && col.parts[0].t.counts === 'score' && col.parts[0].rec?.rowOf === 'P3' && col.parts[0].rec.pred.projected_points.away === 1, JSON.stringify(col));
  check('…"a goal in the 1st period" the game\'s total over 0.5 in its P1 row', any && any.parts[0].t.market === 'Total Goals' && any.parts[0].t.team === 'game' && any.parts[0].rec?.rowOf === 'P1', JSON.stringify(any));
  const noRow = mkRec('nhl', nhlN, { away: 3.1, home: 3.4 }, [], []), colW = S.readAsPicks({ market: 'COL to score in the 3rd period', probability: 75, team: 'COL' }, noRow), anyW = S.readAsPicks({ market: 'A goal in the 1st period', probability: 80, team: 'game' }, noRow);
  const colL = S.readAsPicks({ market: 'COL to score in the 3rd period', probability: 75, team: 'COL' }, { ...r1, live: { away: 1, home: 1, pnum: 2 }, fracRaw: 0.5 });
  check('…a reading with no score by part, or one made in-game: the window of the whole projected score — COL\'s 3rd-period total, the 1st period\'s total', colW?.parts[0].t.market === 'COL 3rd Period Team Total' && !colW.parts[0].rec && anyW?.parts[0].t.market === '1st Period Total' && colL?.parts[0].t.market === 'COL 3rd Period Team Total' && !colL.parts[0].rec, JSON.stringify([colW, anyW, colL]).slice(0, 400));
  const r1s = JSON.parse(JSON.stringify(r1)); S.stampReads(r1s.pred, r1s, preGame('nhl', nhlN), null);
  const [ot1, colR, nyrR] = r1s.pred.market_reads;
  check('…priced from the reading\'s own score: COL ~1.0 in the 3rd → 1 − e^−1.0 ≈ 63–65%, NYR ~1.1 → ≈ 67–68%', near(colR.own, 64.4, 1.5) && near(nyrR.own, 67.8, 1.5), `${colR.own} / ${nyrR.own}`);
  const more = [['nhl', nhlN, 'Both teams to score in the 2nd period', 'game'], ['nhl', nhlN, 'COL to score 2+ in the 3rd period', 'COL'], ['nhl', nhlN, 'COL not to score in the 3rd period', 'COL'], ['nhl', nhlN, 'COL to score first in the 3rd period', 'COL'], ['nhl', nhlN, 'COL to score a power play goal in the 2nd period', 'COL'], ['nba', nbaN, 'IND to score 30+ in the 1st quarter', 'IND']];
  check('…a negative, a count, both sides, "first", a power play — left to the rules before 1.41 (none of these priced as a part\'s plain score)', more.every(([sp, nm, m, t]) => { const r = S.readAsPicks({ market: m, probability: 60, team: t }, mkRec(sp, nm, sp === 'nba' ? { away: 110, home: 112 } : { away: 3.1, home: 3.4 }, [])); return !r || !r.parts.some(p => / Team Total$| Total$/.test(p.t.market) && p.t.pick === 'Over 0.5' && /Period|Quarter/.test(p.t.market)); }), more.map(([sp, nm, m, t]) => `${m}: ${JSON.stringify(S.readAsPicks({ market: m, probability: 60, team: t }, mkRec(sp, nm, { away: 3.1, home: 3.4 }, [])))}`).join(' | '));
  const other = [['soccer', socN, { away: 1.3, home: 1.5 }, [{ period: 'H1', away: 0.6, home: 0.7 }], ['BAR to score in the 1st half', 'BAR'], ['A goal in the 1st half', 'game'], ['RMA to score in both halves', 'RMA'], ['Both teams to score', 'game'], ['Draw', 'game']],
    ['mlb', mlbN, { away: 4.5, home: 4.2 }, [{ period: 'I1', away: 0.5, home: 0.5 }], ['A run in the 1st inning', 'game'], ['NYY to score in the 1st inning', 'NYY'], ['Extra innings', 'game']],
    ['nhl', nhlN, { away: 3.1, home: 3.4 }, p3, ['COL to score', 'COL'], ['Overtime', 'game'], ['Total goals over 6.5', 'game']]];
  if (O) {
    let same = 0, diff = [], ot170 = null, col170 = null;
    // (1.70.1 (n)'s first build: the NHL's overtime before the drop is the pull walk's own level end — its margin's, as the tracker prices it at every
    //  point of regulation now: more than two Poissons' — measured on two seasons, 15.6% / 16.0% said against 22.7% / 25.1% that came,
    //  now 19.5% / 20.0% — so it alone isn't 1.40's; checked below)
    // (1.70.1 (n): the 3rd walked by the game's state — a level game colder late: before the drop overtime said 22.6% / 22.0% where 25.1% /
    //  22.7% came, 2025-26 / 2026-27, each season's figures tested on the other's games —, and a side held to 0 a little likelier: COL to
    //  score 95.5 → 95.2 (each side shut out in 3.9–5.0% of two seasons' games); both checked below, the rest as 1.40's)
    for (const [sp, nm, pp, parts, ...qs] of other) for (const [m, t] of qs) { const ra = mkRec(sp, nm, pp, parts, [{ market: m, probability: 60, team: t }]), rb = JSON.parse(JSON.stringify(ra)); const gm = preGame(sp, nm); S.stampReads(ra.pred, ra, gm, null); O.stampReads(rb.pred, rb, gm, null); const a = ra.pred.market_reads[0], b = rb.pred.market_reads[0]; if (sp === 'nhl' && m === 'Overtime') { ot170 = [a.own, b.own]; continue; } if (sp === 'nhl' && m === 'COL to score') { col170 = [a.own, b.own]; continue; } if (a.own === b.own && a.own_q === b.own_q) same++; else diff.push(`${m}: ${a.own} vs ${b.own}`); }
    check('…the NHL\'s overtime before the drop: the pull walk\'s own level end (1.70.1 (n)\'s first build), the 3rd by the game\'s state (1.70.1 (n)) — above 1.40\'s two Poissons, by under 8 points (6 in 1.70.1 (n)\'s first build)', !!ot170 && ot170[0] > ot170[1] && ot170[0] - ot170[1] < 8, ot170);
    check('…the NHL\'s "COL to score" (the whole game): a side held to 0 about as likely as 1.40\'s (95.2 from 1.70.1 (n); 95.5 again with the goals spread as a season\'s are: 4.3 in 100 sides were held to 0) — within half a point', !!col170 && Math.abs(col170[1] - col170[0]) < 0.5, col170);
    check('…every read 1.40 priced is priced exactly as 1.40 did (soccer\'s halves, baseball\'s 1st inning, a side to score, overtime, a total)', diff.length === 0 && same >= 9, diff.join(' | ') || `${same} the same`);
  } else noHistory(check, 'd215ef3', '4. the readings left to the rules before 1.41, as 1.40 read them');

  // ── 2. held to its own projected score
  check('2. a chance more than 5 points from its own score is held 5 points from it: "COL to score in the 3rd period" 75 → 69.4 (own 64.4), Claude\'s 75 kept as held_from', near(colR.probability, colR.own + 5, 0.11) && colR.held_from === 75, JSON.stringify(colR));
  check('…from below too: NYR 57 → 62.8 (own 67.8)', near(nyrR.probability, nyrR.own - 5, 0.11) && nyrR.held_from === 57, JSON.stringify(nyrR));
  check('…one within 5 points is left as Claude said it (Overtime 19 beside its own ~22.7 — 1.70.1 (n); 16 beside ~16 before): no held_from', ot1.probability === 19 && ot1.held_from == null, JSON.stringify(ot1));
  const h1 = { probability: 40, own: 50, own_q: 60 }; S.readHold(h1); const h2 = { probability: 90, own: 50, own_q: 60 }; S.readHold(h2); const h3 = { probability: 63, own: 50, own_q: 60 }; S.readHold(h3); const h4 = { probability: 90 }; S.readHold(h4); const h5 = { probability: 90, own: '' }; S.readHold(h5);
  check('…the band runs from the lower of own / own_q − 5 to the higher + 5 (40 → 45, 90 → 65, 63 left); no own — left alone', h1.probability === 45 && h1.held_from === 40 && h2.probability === 65 && h3.probability === 63 && h3.held_from == null && h4.probability === 90 && h4.held_from == null && h5.probability === 90, JSON.stringify([h1, h2, h3, h4, h5]));
  // the audit: Claude's own number 10+ off — noted as held, never as "doesn't fit"
  const far = mkRec('nhl', nhlN, { away: 3.1, home: 3.4 }, p3, [{ market: 'COL to score in the 3rd period', probability: 92, team: 'COL' }], { at: Date.now() });
  S.stampReads(far.pred, far, preGame('nhl', nhlN), null);
  S.auditPred(far, null, preGame('nhl', nhlN));
  const held = notes(/was held to its own projected score/), misfit = notes(/doesn't fit its own projected score/);
  check('…the problem log: Claude\'s 92 against its own ~64 is "A chance of the reading was held to its own projected score" (92% → 68%: its own P3 row gives 63%), not "doesn\'t fit"', held.length === 1 && /92% → 68%/.test(JSON.stringify(held[0])) && misfit.length === 0, JSON.stringify(held.concat(misfit)).slice(0, 400));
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
  // (1.70.1 (n)'s first build: with the pull's measured figures — the trailer's net empty from about 1:40 left, the leader's empty-netter at about 25 a
  //  60 — a side up 1 with 5:00 left scored again in regulation in 42% / 47% of two seasons' games; COL is projected above the average)
  check('…COL to score in the 3rd (none yet, 5 minutes left): no longer the 69% read before the game — Yes about a half (1.65.0 (e): COL up 1, NYR\'s goalie likely pulled late: the empty-netter is COL\'s; 1.70.1 (n)\'s first build: the pull\'s measured figures — a side up 1 then scored again in 42–47% of two seasons\' games)', /^Yes (3\d|4\d|5[0-7])%$/.test(rCOL[3]), rCOL.join(' | '));
  check('…NYR to score in the 3rd (none yet, 5 minutes left, its goalie likely pulled): Yes about a quarter too', /^Yes (1\d|2\d|3[0-5])%$/.test(rNYR[3]), rNYR.join(' | '));
  check('…Overtime: the reading\'s No, from where the game stands — one NYR goal from level, 5 minutes left (a number, not the 81 read before the game: No 70–90%)', /^No (7\d|8\d|90)%$/.test(rOT[3]), rOT.join(' | '));
  const otH = show(S, r1s, { period: 4, periodName: 'OT', timeRemainingMinutes: 4, timeRemainingSeconds: 40, awayTeamScore: 3, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1], [0, 0]));
  const oOT = cellsOf(rowOf(otH, 'Overtime')), oCOL = cellsOf(rowOf(otH, 'COL to score in the 3rd period')), oNYR = cellsOf(rowOf(otH, 'NYR to score in the 3rd period'));
  check('…in overtime at 3-3 (the user\'s screenshot): Overtime is settled — ✗ Yes (the reading leaned No), never "No 84%" as the game\'s state', oOT[3] === '✗ Yes' && /class="g-f">✗ Yes/.test(rowOf(otH, 'Overtime')), oOT.join(' | '));
  check('…COL didn\'t score in the 3rd: ✗ No; NYR did: ✓ Yes (green)', oCOL[3] === '✗ No' && oNYR[3] === '✓ Yes' && /class="g-a">✓ Yes/.test(rowOf(otH, 'NYR to score in the 3rd period')), `${oCOL.join(' | ')} · ${oNYR.join(' | ')}`);
  check('…the held chance says what Claude said in the number\'s own title (1.41 review: on the cell\'s padding it was never seen) — "Claude said Yes 75% — kept within 5 points …"', /<span class="g-[a-f]" title="the reading's chance of yes: 68% · Claude said Yes 75% — kept within 5 points of what the reading's own projected score gives">Yes 68%<\/span>/.test(rowOf(otH, 'COL to score in the 3rd period')), rowOf(otH, 'COL to score in the 3rd period').slice(0, 400));
  const finH = show(S, r1s, { status: 'final', period: 4, periodName: 'Final/OT', timeRemainingMinutes: 2, timeRemainingSeconds: 10, awayTeamScore: 4, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1], [1, 0]), { finalBox: 'nhl:9', finalBoxFor: 9 });
  check('…after the final: the column says "Final", each settled', /<th title="[^"]*">Final<\/th>/.test(readsOf(finH)) && cellsOf(rowOf(finH, 'Overtime'))[3] === '✗ Yes', readsOf(finH).slice(0, 500));
  check('…no NaN / undefined anywhere on the tab, in the 3rd, in overtime or after the final', !odd(lateH) && !odd(otH) && !odd(finH));

  // ── 4. overtime's own column
  const nhlR = mkRec('nhl', nhlN, { away: 3.1, home: 3.4 }, p3);
  const nO = partsOf(show(S, nhlR, { period: 4, periodName: 'OT', timeRemainingMinutes: 4, timeRemainingSeconds: 40, awayTeamScore: 3, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1], [0, 0])));
  const nums = (h, i) => [...h.matchAll(/<td class="otc"[^>]*>([^]*?)<\/td>/g)].map(m => txtOf(m[1]))[i];
  check('4. NHL in overtime at 3-3: "● OT" beside the Final, each side 0 › its chance of the one goal that ends it (the two add up to 1)', /<th>P3<\/th><th class="otc" title="overtime: now › on track for[^"]*">● OT<\/th><th>Final<\/th>/.test(nO) && /^0 › 0\.\d$/.test(nums(nO, 0)) && /^0 › 0\.\d$/.test(nums(nO, 1)) && near(+nums(nO, 0).split('› ')[1] + +nums(nO, 1).split('› ')[1], 1, 0.11), `${nums(nO, 0)} / ${nums(nO, 1)} · ${nO.slice(0, 300)}`);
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
  check('…a reading with no score by part: in overtime the table opens anyway — OT and the Final, under the live legend', /<th>Score by part<\/th><th class="otc"[^>]*>● OT<\/th><th>Final<\/th>/.test(partsOf(nN)) && /Live: now › on track for/.test(legendOf(nN)), partsOf(nN).slice(0, 300));
  const nq = [{ period: 'Q1', away: 27, home: 28 }, { period: 'Q2', away: 28, home: 28 }, { period: 'Q3', away: 27, home: 28 }, { period: 'Q4', away: 28, home: 28 }];
  const nbaR = mkRec('nba', nbaN, { away: 110, home: 112 }, nq), Q = (...ot) => L([['1st', 25, 25], ['2nd', 25, 25], ['3rd', 25, 25], ['4th', 25, 25], ...ot]);
  const bO = show(S, nbaR, { period: 5, periodName: 'OT', timeRemainingMinutes: 3, timeRemainingSeconds: 0, awayTeamScore: 104, homeTeamScore: 104 }, Q(['OT', 4, 4])), bOp = partsOf(bO);
  // (1.70.0 (a), its review: level with 3:00 left in overtime is inside the foul game's way in — each ticker holds its measured points in its
  //  base, data-h = 4 + kp, and slides the rest; what is still to come is kp + data-m, the plain rate's ~7 and that)
  const lt = (bOp.match(/<td class="otc"[^>]*>4 › <span class="lt" data-s="(\d+)" data-h="(4(?:\.\d+)?)" data-m="([\d.]+)"[^>]*>/) || []), ltKp = +lt[2] - 4, ltMore = ltKp + +lt[3];
  check('…NBA in overtime, 104-104 after 100-100 with 3:00 left: "● OT" 4 › 4 + the plain rate over 3 minutes (~7), running with the clock (data-s 180)', /● OT<\/th><th>Final<\/th>/.test(bOp) && lt[1] === '180' && near(ltMore, 7.1, 1.5), bOp.slice(0, 800));
  check('…its Final is regulation + overtime: 104 › 104 + the same rest', (() => { const f = bOp.match(/104 › <span class="lt" data-s="180" data-h="(104(?:\.\d+)?)" data-m="([\d.]+)"/); return f && near(+f[1] - 104, ltKp, 1e-4) && +f[2] === +lt[3]; })(), bOp.slice(-800));
  check('…the legend\'s time left coloured by overtime\'s own length (3:00 of 5 — green), not by the game\'s 48 minutes (red)', /<span class="lc g-a">3:00<\/span>/.test(legendOf(bO)), legendOf(bO));
  const b2 = partsOf(show(S, nbaR, { period: 6, periodName: '2OT', timeRemainingMinutes: 1, timeRemainingSeconds: 0, awayTeamScore: 112, homeTeamScore: 110 }, Q(['OT', 5, 5], ['2OT', 7, 5])));
  check('…a 2nd overtime: one column for every overtime (IND 12, CLE 10 so far), its title naming the 2nd', /<th class="otc" title="every overtime \(now the 2nd\): now › on track for[^"]*">● OT<\/th>/.test(b2) && /^12 › /.test(nums(b2, 0)) && /^10 › /.test(nums(b2, 1)), b2.slice(0, 400));
  const bE = partsOf(show(S, nbaR, { period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 100, homeTeamScore: 100 }, Q()));
  check('…level at "End 4th": "OT · next", 0 › a whole overtime at the plain rate (~12 a side)', /OT · next<\/th>/.test(bE) && (() => { const v = +nums(bE, 0).split('› ')[1]; return /^0 › /.test(nums(bE, 0)) && v > 9 && v < 15; })(), nums(bE, 0));
  const mlbR = mkRec('mlb', mlbN, { away: 4.5, home: 4.5 }, [{ period: 'F5', away: 2.5, home: 2.5 }]);
  const inn = L([...Array.from({ length: 9 }, (_, i) => [String(i + 1), i === 0 ? 4 : 0, i === 1 ? 4 : 0]), ['10', null, null], ['H', 9, 8], ['E', 0, 1]]);
  const mX = partsOf(show(S, mlbR, { period: 10, periodName: 'Top 10th', awayTeamScore: 4, homeTeamScore: 4 }, inn));
  check('…baseball in extra innings, 4-4 in the top of the 10th: "● Extras", 0 › the runs still to come from the very game the run lines read (the away side more — the home side stops at a walk-off)', /<th class="otc"[^>]*>● Extras<\/th>/.test(mX) && (() => { const a = +nums(mX, 0).split('› ')[1], h = +nums(mX, 1).split('› ')[1]; return a > 0.6 && a < 3 && h > 0.3 && h < a; })(), `${nums(mX, 0)} / ${nums(mX, 1)}`);
  const socR = mkRec('soccer', socN, { away: 1.3, home: 1.5 }, [{ period: 'H1', away: 0.6, home: 0.7 }, { period: 'H2', away: 0.7, home: 0.8 }]);
  const sOH = show(S, socR, { period: 3, periodName: '1st ET', timeRemainingMinutes: 97, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1 }, L([['1st', 1, 0], ['2nd', 0, 1]])), sO = partsOf(sOH);
  check('…soccer\'s extra time, 1-1 at 97\' (1.40: no live tab at all): the halves as they came, "● ET" 0 › the plain rate over the 23 minutes left (~0.3 a side), the Final 1 › 1.3', /<th>H1<\/th><th>H2<\/th><th class="otc"[^>]*>● ET<\/th><th>Final<\/th>/.test(sO) && /^0 › 0\.3$/.test(nums(sO, 0)) && /RMA 1 0 0 › 0\.3 1 › 1\.3 before 0\.6 0\.7 1\.3 BAR 0 1 0 › 0\.3 1 › 1\.3 before 0\.7 0\.8 1\.5$/.test(txtOf(sO)) /* (and under each side what was read before the game, nothing under ET) */ && /<b>1<\/b>/.test(sO), txtOf(sO));
  check('…its legend: "1st ET · 23:00.0 left" (Real\'s clock isn\'t read in extra time — it stays put)', /1st ET · (<span[^>]*>)?23:00(<\/span>)? left/.test(legendOf(sOH)), legendOf(sOH));
  const sP = partsOf(show(S, socR, { period: 5, periodName: 'Penalties', timeRemainingMinutes: 120, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1 }, L([['1st', 1, 0], ['2nd', 0, 1], ['ET1', 0, 0], ['ET2', 0, 0]])));
  check('…penalties: "● ET/pens", nothing more to come in the score', /● ET\/pens<\/th>/.test(sP) && /^0 › 0\.0$/.test(nums(sP, 0)), txtOf(sP));
  check('…no NaN / undefined in any of them', [nO, nE, nS, nF, nN, bO, b2, bE, mX, sOH, sP].every(h => !odd(h)));

  // ── 6. the review's findings (each failing on the build before them)
  const nfl = { a: ['KC', 'Kansas City', 'Chiefs'], h: ['BUF', 'Buffalo', 'Bills'] }, nflR = mkRec('nfl', nfl, { away: 24, home: 21 }, [{ period: 'Q1', away: 6, home: 6 }]);
  const pr = (rec, m, t, p = 40) => { const r = JSON.parse(JSON.stringify(rec)); r.pred.market_reads = [{ market: m, probability: p, team: t }]; S.stampReads(r.pred, r, preGame(r.sport, r.names), null); return r.pred.market_reads[0]; };
  const td = ['KC to score a touchdown in the 1st quarter', 'KC to score a TD in the 2nd quarter'].map(m => [S.readAsPicks({ market: m, probability: 40, team: 'KC' }, nflR), pr(nflR, m, 'KC')]);
  check('6. a touchdown in a quarter is no score of any kind (a field goal would have won it): not priced, never held to a quarter\'s points', td.every(([r, x]) => r == null && x.own == null && x.held_from == null && x.probability === 40), JSON.stringify(td).slice(0, 300));
  const ords = ['COL to score 1st in the 3rd period', 'COL to score the 1st goal in the 3rd period', 'COL to score a third goal in the 3rd period', 'COL to score the 2nd goal in the 3rd period'].map(m => [m, S.readAsPicks({ market: m, probability: 40, team: 'COL' }, r1), pr(r1, m, 'COL')]);
  check('…an ordinal about the order of scoring ("score 1st in the 3rd", "the 1st goal", "a third goal", "the 2nd goal") is no part\'s plain score: not priced, not held', ords.every(([, r, x]) => r == null && x.own == null && x.held_from == null), JSON.stringify(ords.map(([m, r, x]) => [m, !!r, x.own, x.probability])));
  const soc2 = mkRec('soccer', { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham', 'Spurs'] }, { away: 1.3, home: 1.5 }, [{ period: 'H1', away: 0.45, home: 0.55 }, { period: 'H2', away: 0.85, home: 0.95 }]);
  const f2 = pr(soc2, 'FUL to score in the 2nd half', 'FUL', 58);
  check('…before kick-off a part with a row of its own is priced from that row (as 1.40\'s own half reads): "FUL to score in the 2nd half" at 58 beside its H2 row\'s 1 − e^−0.85 ≈ 57% — never pulled away from it (the whole game\'s window gave 48.5 / 51)', near(f2.own_q, 57.3, 0.8) && f2.own > 52 && f2.held_from == null && f2.probability === 58, JSON.stringify(f2));
  const b9 = [S.readAsPicks({ market: 'BOS to score in the 9th inning', probability: 14, team: 'BOS' }, mkRec('mlb', mlbN, { away: 4.5, home: 4.2 }, [])), pr(mkRec('mlb', mlbN, { away: 4.5, home: 4.2 }, []), 'BOS to score in the 9th inning', 'BOS', 14)];
  const b5 = S.readAsPicks({ market: 'BOS to score in the 5th inning', probability: 30, team: 'BOS' }, mkRec('mlb', mlbN, { away: 4.5, home: 4.2 }, []));
  check('…the 9th inning (its home half isn\'t played when the home side leads) is left alone — never held to a full inning; the 5th still priced', b9[0] == null && b9[1].own == null && b9[1].probability === 14 && b5?.parts[0].t.market === 'BOS 5th Inning Team Total', JSON.stringify(b9).slice(0, 200));
  // the Now column at the reading's own moment: Now IS the read's own chance there
  const socA = mkRec('soccer', { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham', 'Spurs'] }, { away: 1.3, home: 1.5 }, [{ period: 'H1', away: 0.5, home: 0.6 }, { period: 'H2', away: 0.8, home: 0.9 }], [{ market: 'A goal in the 1st half', probability: 60, team: 'game' }, { market: 'Draw at half-time', probability: 42, team: 'game' }]);
  S.stampReads(socA.pred, socA, preGame('soccer', socA.names), null);
  const kH = show(S, socA, { period: 1, periodName: '1st Half', timeRemainingMinutes: 0, timeRemainingSeconds: 10, awayTeamScore: 0, homeTeamScore: 0 }, L([['1st', 0, 0]]));
  const kG = cellsOf(rowOf(kH, 'A goal in the 1st half')), kD = cellsOf(rowOf(kH, 'Draw at half-time'));
  check('…a read priced from the reading\'s own half row: at kick-off (0:10, 0-0) Now is the read\'s own chance — Yes 60 / No 58 —, never the whole game\'s window with its gap laid over it (65 / 61)', /^Yes (59|60|61)%$/.test(kG[3]) && /^No (57|58|59)%$/.test(kD[3]), `${kG.join(' | ')} · ${kD.join(' | ')}`);
  // a run in the 1st inning followed live and settled
  const yr = mkRec('mlb', mlbN, { away: 4.5, home: 4.2 }, [{ period: 'I1', away: 0.55, home: 0.5 }], [{ market: 'A run in the 1st inning', probability: 45, team: 'game' }, { market: 'NYY to win', probability: 52, team: 'NYY' }]);
  S.stampReads(yr.pred, yr, preGame('mlb', mlbN), null);
  const i1 = cellsOf(rowOf(show(S, yr, { period: 3, periodName: 'Top 3rd', awayTeamScore: 2, homeTeamScore: 0 }, L([['1', 2, 0], ['2', 0, 0], ['3', null, null]])), 'A run in the 1st inning'));
  const i0 = cellsOf(rowOf(show(S, yr, { period: 1, periodName: 'Top 1st', awayTeamScore: 0, homeTeamScore: 0 }, L([['1', null, null]])), 'A run in the 1st inning'));
  const iF = cellsOf(rowOf(show(S, yr, { status: 'final', period: 9, periodName: 'Final', awayTeamScore: 5, homeTeamScore: 3 }, L([['1', 2, 0], ['2', 0, 0], ['3', 1, 1], ['4', 0, 0], ['5', 0, 1], ['6', 1, 0], ['7', 0, 1], ['8', 1, 0], ['9', 0, 0], ['H', 9, 7], ['E', 0, 0]]), { finalBox: 'mlb:9', finalBoxFor: 9 }), 'A run in the 1st inning'));
  check('…"A run in the 1st inning" gets its Now cell: a chance in the top of the 1st, "✗ Yes" once NYY scored 2 in it (the reading leaned No), and under "Final"', /^No \d+%$/.test(i0[3]) && i1[3] === '✗ Yes' && iF[3] === '✗ Yes', `${i0.join(' | ')} · ${i1.join(' | ')} · ${iF.join(' | ')}`);
  // a chance held to 50 leans no way
  const r50 = mkRec('nba', nbaN, { away: 110, home: 112 }, [], [{ market: 'Overtime', probability: 50, team: 'game', own: 55, held_from: 44 }]);
  const c50 = cellsOf(rowOf(show(S, r50, { status: 'final', period: 4, periodName: 'Final', awayTeamScore: 100, homeTeamScore: 112 }, L([['1st', 25, 28], ['2nd', 25, 28], ['3rd', 25, 28], ['4th', 25, 28]]), { finalBox: 'nba:9', finalBoxFor: 9 }), 'Overtime'));
  check('…a chance held to exactly 50 leans no way: settled, plain "No" — no ✓ / ✗, no colour', c50[3] === 'No' && !/[✓✗]/.test(c50.join(' ')), c50.join(' | '));
  // the tails: a chance held to its band's edge fits by readFit's own line
  const tl = [{ probability: 12, own: 4.5 }, { probability: 98, own: 92.3 }, { probability: 18, own: 3.3 }, { probability: 1, own: 15 }].map(x => { S.readHold(x, 'nhl'); return [x, S.readFit(x, { sport: 'nhl' })]; });
  check('…in the tails a held chance goes on toward its score until it fits — never drawn amber "doesn\'t fit" right after it was held (NHL clean sheet 12 → ≤ 9, both teams to score 98 → ≥ 96.8)', tl.every(([x, f]) => x.held_from != null && f && !f.off) && tl[0][0].probability < 9.5 && tl[1][0].probability >= 96.7, JSON.stringify(tl));
  const tb = { probability: 80, own: 40 }; S.readHold(tb, 'nba'); const tm = { probability: 20, own: 50, own_q: 52 }; S.readHold(tm, 'nhl');
  check('…mid-range and basketball as before: 5 points from the band (80 → 45, 20 → 45)', tb.probability === 45 && tm.probability === 45, JSON.stringify([tb, tm]));
  // "Claude said" is Claude's own number — before the blend
  const bl = mkRec('soccer', socN, { away: 1.3, home: 0.8 }, [], [{ market: 'Both teams to score', probability: 45.1, raw_probability: 75, held_from: 59, own: 35.8, own_q: 40.1, team: 'game' }]);
  const blR = rowOf(show(S, bl, { status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 3600e3).toISOString() }, []), 'Both teams to score');
  check('…"Claude said" names what Claude said (75 — raw_probability, before the scoring model\'s blend), the 59 after the blend beside it', /Claude said Yes 75% \(Yes 59% after the scoring model's blend\)/.test(blR), blR.slice(0, 400));
  // baseball: Real's half-innings
  const bb = mkRec('mlb', mlbN, { away: 4.5, home: 4.2 }, [], [{ market: 'NYY to score in the 5th inning', probability: 30, team: 'NYY' }, { market: 'BOS to score in the 5th inning', probability: 30, team: 'BOS' }, { market: 'Extra innings', probability: 9, team: 'game' }]);
  S.stampReads(bb.pred, bb, preGame('mlb', mlbN), null);
  const inn4 = (pn, r5) => L([['1', 1, 0], ['2', 0, 1], ['3', 0, 0], ['4', 1, 1], ['5', ...r5]]);
  const at = (pn, r5) => { const h = show(S, bb, { period: 5, periodName: pn, awayTeamScore: 2, homeTeamScore: 2 }, inn4(pn, r5)); return [cellsOf(rowOf(h, 'NYY to score in the 5th inning'))[3], cellsOf(rowOf(h, 'BOS to score in the 5th inning'))[3]]; };
  const tp = at('Top 5th', [null, null]), md = at('Mid 5th', [0, null]), en = at('End 5th', [0, 0]);
  check('…baseball, Real\'s half-innings: Top 5th both open; Mid 5th NYY\'s 5th is over — "✓ No"; End 5th both "✓ No"', /^No \d+%$/.test(tp[0]) && /^No \d+%$/.test(tp[1]) && md[0] === '✓ No' && /^No \d+%$/.test(md[1]) && en[0] === '✓ No' && en[1] === '✓ No', JSON.stringify([tp, md, en]));
  const md1 = (() => { const h = show(S, bb, { period: 5, periodName: 'Mid 5th', awayTeamScore: 3, homeTeamScore: 2 }, inn4('Mid 5th', [0, null])); return cellsOf(rowOf(h, 'NYY to score in the 5th inning'))[3]; })();
  check('…a run Real\'s row hasn\'t caught up with yet counts from the score (NYY 3 after 2 in the first four): "✗ Yes"', md1 === '✗ Yes', md1);
  const x9 = cellsOf(rowOf(show(S, bb, { period: 9, periodName: 'End 9th', awayTeamScore: 4, homeTeamScore: 4 }, L(Array.from({ length: 9 }, (_, i) => [String(i + 1), i < 4 ? 1 : 0, i < 4 ? 1 : 0]))), 'Extra innings'));
  check('…level at "End 9th": extra innings are certain — "✗ Yes" (the reading leaned No), never "No 75%"', x9[3] === '✗ Yes', x9.join(' | '));
  // overtime's column at "End OT" with a winner, before Real says final
  const eo = partsOf(show(S, nbaR, { period: 5, periodName: 'End OT', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 112, homeTeamScore: 108 }, Q(['OT', 12, 8])));
  check('…"End OT" with a winner (Real keeps it in progress a minute): the OT column stays — what overtime came to (12 / 8), so the parts add up to the Final', /<th class="otc" title="what overtime came to">OT<\/th>/.test(eo) && nums(eo, 0) === '12' && nums(eo, 1) === '8', txtOf(eo));
  // Real's rows lagging the score
  const lag = partsOf(show(S, nbaR, { period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 100, homeTeamScore: 100 }, L([['1st', 25, 25], ['2nd', 25, 25], ['3rd', 25, 25], ['4th', 23, 25]])));
  const lagH = partsOf(show(S, nhlR, { period: 4, periodName: 'OT', timeRemainingMinutes: 4, timeRemainingSeconds: 30, awayTeamScore: 3, homeTeamScore: 3 }, P([1, 1], [1, 1], [0, 1])));
  check('…Real\'s rows a box behind the score: level at "End 4th" overtime is 0 › … for both (never IND 2), and the NHL\'s sudden death level at 3-3 is 0 › … (never COL 1)', /^0 › /.test(nums(lag, 0)) && /^0 › /.test(nums(lag, 1)) && /^0 › /.test(nums(lagH, 0)) && /^0 › /.test(nums(lagH, 1)), `${txtOf(lag)} · ${txtOf(lagH)}`);
  // regulation's score kept through a 2nd overtime, Real's rows old
  const old2 = { boxAt: Date.now() - 10 * 60e3 };
  show(S, nbaR, { period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 100, homeTeamScore: 100 }, [], old2);
  const e1 = partsOf(show(S, nbaR, { period: 5, periodName: 'End OT', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 110, homeTeamScore: 110 }, [], old2));
  const o2 = partsOf(show(S, nbaR, { period: 6, periodName: '2OT', timeRemainingMinutes: 4, timeRemainingSeconds: 0, awayTeamScore: 112, homeTeamScore: 110 }, [], old2));
  check('…with Real\'s rows old: regulation is the level 100-100 seen at "End 4th" — at a level "End OT" overtime has come to 10 › … (never 0), in the 2nd overtime 12 / 10', /^10 › /.test(nums(e1, 0)) && /^10 › /.test(nums(e1, 1)) && /^12 › /.test(nums(o2, 0)) && /^10 › /.test(nums(o2, 1)), `${txtOf(e1)} · ${txtOf(o2)}`);
  // the NFL's regular season: level after its one overtime is a tie
  const nT = partsOf(show(S, mkRec('nfl', nfl, { away: 24, home: 21 }, [{ period: 'Q1', away: 6, home: 6 }, { period: 'Q2', away: 6, home: 6 }, { period: 'Q3', away: 6, home: 4 }, { period: 'Q4', away: 6, home: 5 }]), { period: 5, periodName: 'End OT', seasonType: 'regular', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 27, homeTeamScore: 27 }, L([['1st', 7, 7], ['2nd', 7, 7], ['3rd', 3, 3], ['4th', 7, 7], ['OT', 3, 3]])));
  check('…an NFL regular-season game level at "End OT": what overtime came to (3 / 3), "a tie" — never "OT · next", never a 2nd overtime projected', /<th class="otc" title="what overtime came to — level after it: a tie">OT<\/th>/.test(nT) && nums(nT, 0) === '3' && nums(nT, 1) === '3' && !/next|2nd/.test(nT), txtOf(nT) + ' ' + nT.slice(0, 300));
  // the legend's colour: overtime's own length, next too; the play-offs' own
  const lE = legendOf(show(S, nbaR, { period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 100, homeTeamScore: 100 }, Q()));
  const lP = legendOf(show(S, nhlR, { period: 4, periodName: 'OT', seasonType: 'post', timeRemainingMinutes: 4, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1], [0, 0])));
  check('…the legend: 5:00 at a level "End 4th" is a whole overtime — green, as one second into it (never orange); 4:00 of a 20-minute play-off overtime orange (never green)', /class="g-a">5:00/.test(lE) && /g-d">4:00/.test(lP), `${lE} · ${lP}`);
  // the NHL's shoot-out
  const sN = partsOf(show(S, nhlR, { period: 4, periodName: 'End OT', seasonType: 'regular', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1], [0, 0])));
  const sL = partsOf(show(S, nhlR, { period: 5, periodName: 'SO', seasonType: 'regular', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1], [0, 0])));
  const sF = partsOf(show(S, nhlR, { status: 'final', period: 5, periodName: 'Final/SO', seasonType: 'regular', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 4, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1], [0, 0], ...[]).concat(L([['SO', 1, 0]]).map(q => ({ ...q, sequence: 5 }))), { finalBox: 'nhl:9', finalBoxFor: 9 }));
  check('…the NHL\'s shoot-out is named the shoot-out (never "every overtime (now the 2nd)"): next at a level "End OT", during it, and after it "OT/SO — what overtime and the shoot-out came to" (1 / 0)', /title="the shoot-out, next[^"]*">OT\/SO · next<\/th>/.test(sN) && /title="the shoot-out: now › on track for[^"]*">● OT\/SO<\/th>/.test(sL) && /<th class="otc" title="what overtime and the shoot-out came to">OT\/SO<\/th>/.test(sF) && nums(sF, 0) === '1' && nums(sF, 1) === '0' && ![sN, sL, sF].some(h => /2nd/.test(h)), `${sN.slice(0, 260)} · ${sL.slice(0, 260)} · ${sF.slice(0, 260)}`);
  // soccer's extra time runs down from the reading's own moment
  const etR = mkRec('soccer', socN, { away: 1.4, home: 1.4 }, [{ period: 'H1', away: 0.6, home: 0.7 }, { period: 'H2', away: 0.7, home: 0.8 }], [], { kind: 'live', fracRaw: 0.03, live: { away: 1, home: 1, period: '1st ET', pnum: 3, etl: 25 } });
  etR.pred.player_projections = [{ player: 'Vinicius Junior', team: 'RMA', stats: [{ stat: 'SHOTS', value: 7 }], at: { SHOTS: 4 } }]; etR.pred.statOrder = ['SHOTS']; etR.pred.statLines = [];
  const vin = m => { const h = show(S, etR, { period: m > 105 ? 4 : 3, periodName: m > 105 ? '2nd ET' : '1st ET', timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1 }, L([['1st', 1, 0], ['2nd', 0, 1]]), { liveBox: [{ playerId: 7, teamId: 1, player: { id: 7, firstName: 'Vinicius', lastName: 'Junior' }, statValues: sv({ shots: 4, min: m }) }] }); return S.projLive(etR); };
  const v96 = vin(96), v117 = vin(117);
  const plv = lv => { try { const r = lv.pl({ player: 'Vinicius Junior', team: 'RMA', at: { shots: 4 } }, 'SHOTS', { value: 7 }); return r ? r.have + r.more : null; } catch (e) { return String(e); } };
  check('…soccer\'s extra time from a reading made in it (95\', 25 minutes left): a player\'s 3 shots still to come run down with extra time\'s own minutes — 96\' ~6.9, 117\' (3 left) ~4.4, never still 7', near(plv(v96), 6.88, 0.05) && near(plv(v117), 4.36, 0.05), `${plv(v96)} · ${plv(v117)}`);
  const etP = { ...etR, kind: 'pre', live: null, fracRaw: 1 }, etL = { ...etR, live: { away: 1, home: 1, period: '2nd Half', pnum: 2 }, fracRaw: 0.0222 }, etM = { ...etR, live: { away: 1, home: 1, period: '2nd Half', pnum: 2 }, fracRaw: 1 / 3 };
  const at117 = r => { show(S, r, { period: 4, periodName: '2nd ET', timeRemainingMinutes: 117, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1 }, L([['1st', 1, 0], ['2nd', 0, 1]]), { liveBox: [{ playerId: 7, teamId: 1, player: { id: 7, firstName: 'Vinicius', lastName: 'Junior' }, statValues: sv({ shots: 4, min: 117 }) }] }); return plv(S.projLive(r)); };
  check('…a reading made before the game runs at its own rate a minute (3 of its 90 minutes\' rest at 117\'); one made in the 90\'s last minutes spreads its rest over extra time (3 / 30 of it); one at the hour at its rate a minute', near(at117(etP), 4 + 3 * 3 / 90, 0.05) && near(at117(etL), 4 + 3 * 3 / 30, 0.05) && near(at117(etM), 4 + 3 * 3 / 30, 0.05), `${at117(etP)} · ${at117(etL)} · ${at117(etM)}`);

  // ── 7. the second review (each failing on 44e8e2d)
  const rcR = mkRec('soccer', socN, { away: 1.4, home: 1.3 }, [{ period: 'H1', away: 0.6, home: 0.55 }, { period: 'H2', away: 0.8, home: 0.75 }], [{ market: 'RMA to score in the 2nd half', probability: 55, team: 'RMA' }]);
  S.stampReads(rcR.pred, rcR, preGame('soccer', socN), null);
  const rc = red => cellsOf(rowOf(show(S, rcR, { period: 1, periodName: '1st Half', timeRemainingMinutes: 15, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 }, L([['1st', 0, 0]]), { liveTeamBox: [{ teamId: 1, statValues: sv(red ? { red: 1 } : { red: 0 }) }, { teamId: 2, statValues: sv({ red: 0 }) }] }), 'RMA to score in the 2nd half'))[3];
  const rc0 = rc(false), rc1 = rc(true), pc = v => +String(v).replace(/\D/g, '');
  check('7. a red card for RMA moves "RMA to score in the 2nd half" down in the Now column (the basis is the reading\'s own moment, no live box — never cancelled by it)', /^Yes \d+%$/.test(rc0) && /^Yes \d+%$/.test(rc1) && pc(rc0) - pc(rc1) >= 6, `${rc0} → ${rc1}`);
  check('…a run in the 1st inning at the first pitch (Top 1st, 0-0): Now is the read\'s own No 55% (the tracker reads the first pitch as half an inning played — the basis is priced there too)', /^No 5[4-6]%$/.test(i0[3]), i0.join(' | '));
  const yr2 = mkRec('mlb', mlbN, { away: 4.5, home: 4.2 }, [], [{ market: 'A run in the 1st inning', probability: 45, team: 'game' }, { market: 'NYY to win', probability: 52, team: 'NYY' }]);
  S.stampReads(yr2.pred, yr2, preGame('mlb', mlbN), null);
  const i2 = cellsOf(rowOf(show(S, yr2, { period: 1, periodName: 'Top 1st', awayTeamScore: 0, homeTeamScore: 0 }, L([['1', null, null]])), 'A run in the 1st inning'));
  check('…with no 1st-inning row (the read unpriced before the game): Now starts from the read\'s own No 55% too, never the tracker\'s bare price', /^No 5[4-6]%$/.test(i2[3]), i2.join(' | '));
  const at91 = fr => { const r = { ...etR, live: { away: 1, home: 1, period: '2nd Half', pnum: 2 }, fracRaw: fr }; r.pred = { ...etR.pred, player_projections: [{ player: 'Vinicius Junior', team: 'RMA', stats: [{ stat: 'SHOTS', value: 4.3 }], at: { SHOTS: 4 } }] }; show(S, r, { period: 3, periodName: '1st ET', timeRemainingMinutes: 91, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1 }, L([['1st', 1, 0], ['2nd', 0, 1]]), { liveBox: [{ playerId: 7, teamId: 1, player: { id: 7, firstName: 'Vinicius', lastName: 'Junior' }, statValues: sv({ shots: 4, min: 91 }) }] }); const v = S.projLive(r).pl({ player: 'Vinicius Junior', team: 'RMA', at: { shots: 4 } }, 'SHOTS', { value: 4.3 }); return v ? v.have + v.more : null; };
  const c1 = at91(0.0339), c2 = at91(0.0333), c3 = at91(0.2);
  check('…soccer\'s extra time: readings made seconds apart late in the 90 run down alike (no jump at a line), never past what was projected', near(c1, c2, 0.02) && c1 <= 4.3 + 1e-9 && c3 <= 4.3 + 1e-9, `${c1} · ${c2} · ${c3}`);
  const tieH = show(S, mkRec('nfl', nfl, { away: 24, home: 21 }, [{ period: 'Q1', away: 6, home: 6 }, { period: 'Q2', away: 6, home: 6 }, { period: 'Q3', away: 6, home: 4 }, { period: 'Q4', away: 6, home: 5 }]), { period: 5, periodName: 'End OT', seasonType: 'regular', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 27, homeTeamScore: 27 }, L([['1st', 7, 7], ['2nd', 7, 7], ['3rd', 3, 3], ['4th', 7, 7], ['OT', 3, 3]]));
  check('…the NFL\'s tie: the Final has nothing more to come (27, never 27 › 30.7) and the legend no time left', !/27 › 30/.test(txtOf(partsOf(tieH))) && /KC 7 7 3 7 3 27\b/.test(txtOf(partsOf(tieH))) && !/left/.test(legendOf(tieH)), `${txtOf(partsOf(tieH))} · ${legendOf(tieH)}`);
  const lPn = legendOf(show(S, nhlR, { period: 3, periodName: 'End 3rd', seasonType: 'post', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1])));
  check('…an NHL play-off game level at "End 3rd": a whole 20-minute overtime next — "20:00.0 left", green', /<span class="g-a">20:00<\/span> left/.test(lPn), lPn);
  const sE = partsOf(show(S, nhlR, { period: 5, periodName: 'End SO', seasonType: 'regular', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 4, homeTeamScore: 3 }, P([1, 1], [2, 1], [0, 1], [0, 0])));
  check('…the shoot-out over before Real says final ("End SO", 4-3): "OT/SO", what overtime and the shoot-out came to (1 / 0)', /<th class="otc" title="what overtime and the shoot-out came to">OT\/SO<\/th>/.test(sE) && nums(sE, 0) === '1' && nums(sE, 1) === '0', txtOf(sE) + ' ' + sE.slice(0, 300));

  // ── 8. the third review (each failing on 746d659)
  const tR = mkRec('nfl', nfl, { away: 24, home: 21 }, [{ period: 'Q1', away: 6, home: 6 }, { period: 'Q2', away: 6, home: 6 }, { period: 'Q3', away: 6, home: 4 }, { period: 'Q4', away: 6, home: 5 }]);
  tR.pred.team_stats = [{ team: 'KC', stat: 'sacks', value: 3 }, { team: 'BUF', stat: 'sacks', value: 2.5 }];
  const tBox = { liveTeamBox: [{ teamId: 1, statValues: sv({ sack: 2 }) }, { teamId: 2, statValues: sv({ sack: 2 }) }] };
  const tTie = show(S, tR, { period: 5, periodName: 'End OT', seasonType: 'regular', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 27, homeTeamScore: 27 }, L([['1st', 7, 7], ['2nd', 7, 7], ['3rd', 3, 3], ['4th', 7, 7], ['OT', 3, 3]]), tBox);
  const tTeam = (() => { const i = tTie.indexOf('<th>Team numbers</th>'); return i < 0 ? '' : txtOf(tTie.slice(i, tTie.indexOf('</table>', i))); })();
  check('8. the NFL\'s regular-season tie: the team numbers have nothing more to come either (sacks 2 › 2.0, as at any settled end — never 2 › 2.5)', /sacks 2 › 2\.0 2 › 2\.0 4 › 4\.0/i.test(tTeam), tTeam);
  const lNp = legendOf(show(S, tR, { period: 4, periodName: 'End 4th', seasonType: 'post', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 24, homeTeamScore: 24 }, L([['1st', 7, 7], ['2nd', 7, 7], ['3rd', 3, 3], ['4th', 7, 7]])));
  check('…an NFL play-off game level at "End 4th": the legend\'s time left is the overtime its numbers are projected over (10:00), green', /<span class="g-a">10:00<\/span> left/.test(lNp), lNp);

  // ── 5. byte for byte as 1.40 elsewhere
  if (O) {
    const nr = mkRec('nba', nbaN, { away: 110, home: 112 }, nq), cases = [
      [nr, { status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 3600e3).toISOString() }, []],
      [nr, { period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 80, homeTeamScore: 78 }, L([['1st', 25, 30], ['2nd', 30, 24], ['3rd', 25, 24]])],
      [nhlR, { period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 1 }, L([['1st', 1, 1], ['2nd', 1, 0]])],
      [socR, { period: 2, periodName: '2nd Half', timeRemainingMinutes: 70, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 }, L([['1st', 1, 0], ['2nd', 0, 0]])]];
    const strip = h => h.replace(/<div class="headline">[\s\S]*?(?=<div class="tabs">)/, '').replace(/ data-g="[^"]*"/g, '').replace(/🔧 \d+</g, '🔧<').replace(/ <span class="rfc">[^<]*<\/span>/g, '').replace(/(data-act="refresh") title="[^"]*"/g, '$1').replace(/<span class="sw">[\s\S]*?<\/span>(?:<button class="rdi[^>]*>[^<]*<\/button>)?(?:<span class="sw rds">[\s\S]*?<\/span>)?/g, ''); // (1.70.7 F23: the foot's Refresh says its estimate — "Refresh · ~$0.08" — taken out to compare) (1.42: the switcher — Pre-game, Live and ≡ — is 1.42's own; 1.45: the tiles over the tabs follow the game in the Live view) // (each cell's key carries the reading's time — the same either way; the 🔧 count is §2's audit notes)
    // (1.70.1 (n)'s first build R2: an NHL game's rest by the season's shape until 10:00 left — in the 2nd at 10:00 more of it still to come than the clock's
    //  own share, the 3rd's pace: the Final column's numbers by design, its words and everything else as 1.40's) (1.70.1 (n): the part
    //  being played by the shape's own share of it too, as the Final — the 2nd's last 10 minutes hold 49% of its goals, a shade under the
    //  clock's half)
    //  (1.70.1 (n), N2 of its re-review: the parts still to come by the walk too — the 2nd's last 10 minutes the walk's own goals in them,
    //  the 3rd its share of the Final's rest, the reading's number in its title — so the parts add up to the Final: 1.40's cell else)
    //  (N2a: and the Final's title says so — 1.40's "may not add up" else)
    const rN = h => h.replace(/ data-m="[^"]*"/g, '').replace(/<b class="lp [^"]*">[\d.]+/g, '<b class="lp">').replace(/<td title="the reading: ([\d.]+) — from here, its share of the Final's rest">[\d.]+<\/td>/g, '<td>$1</td>').replace(/ — the parts add up to it — each is shown to a tenth, so the parts as shown can be 0\.1 or 0\.2 off it from the rounding alone"/g, ' — the parts may not add up to it exactly"');
    // (1.84.61: every sport's parts are shared out from its Final, each with the reading's number in its title: rN takes that back here as well)
    const diffs = cases.map(([rec, g, per], i) => (i ? rN : x => x)(strip(show(S, rec, g, per)).replace(/>Team picks \(\d+\)</g, '>Team picks<').replace(/<div class="wibox shut">[\s\S]*?<\/div>/, '').replace(/now › on track for/g, 'now › projected').replace(/ · on track for /g, ' · projected ').replace(/ · <span class="trd t-mid"[^>]*>[^<]*<\/span>/g, '').replace(/ · <span class="g-a">green<\/span> above the reading, <span class="g-f">red<\/span> below/g, '') /* (1.70.10 c: the legend says the colours) */.replace(/ Tap a number for its game log\.(?=<\/div>)/g, '') /* (the visual review's first: the numbers from before the game in a line of their own under the live ones — that line is new; tests/lab_visual_unit.js reads it) */.replace(/<tr class="b4r">[\s\S]*?<\/tr>/g, '').replace(/Live: now ›/g, 'Live — now ›').replace(/(>(?:<b>)?\d+)\.0(?=<)/g, '$1') /* (1.96.0: no long dash in it, and numbers side by side have their tenth all or none) */ /* (1.74.0, #73: the legend says a number opens its game log in 🔍 — words only) */) === (i ? rN : x => x)(clk169(strip(show(O, rec, g, per))).replace(/(>(?:<b>)?\d+)\.0(?=<)/g, '$1'))); // (1.69.0 (h1): 1.40's clock in Real's form — "18:00.0 left" is "18:00 left" now, tests/_n169.js) (1.66.0 (b): the legend may say which way the game's total has been going — trdOf; this test draws one game at moments out of order) // (1.51: the live number says "on track for"; 1.58: a pre-game reading's What-if button is 1.58's own)
    check('5. before the game and in regulation (NBA, NHL, soccer — no chances), the Projections tab is byte for byte 1.40\'s', diffs.every(Boolean), JSON.stringify(diffs));
    { const [rec, g, per] = cases[2], dm = h => [...h.matchAll(/data-m="([\d.]+)"/g)].map(m => +m[1]), hA = strip(show(S, rec, g, per)), a = dm(hA), b = dm(strip(show(O, rec, g, per)));
      // ([the clock's, then each side's part being played and its Final]; the 3rd to come by its shown number — rounded to a tenth)
      const fin = [2, 4], prt = [1, 3], p3 = [...hA.matchAll(/<td title="the reading: [\d.]+ — from here, its share of the Final's rest">([\d.]+)<\/td>/g)].map(m => +m[1]);
      check('…the NHL\'s 2nd at 10:00 (1.70.1 (n)\'s first build R2): the Final\'s rest to come above the clock\'s own share — the 3rd period\'s pace in it — by under a tenth; the 2nd being played by the walk\'s own goals in it, within 5% of the clock\'s share (1.70.1 (n)), and with the 3rd to come the Final\'s rest (N2)', a.length === b.length && a.length === 5 && fin.every(i => a[i] >= b[i] - 1e-9 && a[i] - b[i] < 0.1 * b[i] + 1e-9) && fin.some(i => a[i] > b[i] + 0.01) && prt.every(i => Math.abs(a[i] - b[i]) < 0.05 * b[i] + 1e-9) && p3.length === 2 && [0, 1].every(j => Math.abs(a[prt[j]] + p3[j] - a[fin[j]]) <= 0.05 + 1e-9), { now: a, was: b, p3 }); }
  } else noHistory(check, 'd215ef3', '5. byte for byte as 1.40 elsewhere');
  done();
})();
