// 1.53 — main lines by default, more markets, the parts of a game for players, and time windows (the user's batch, items 1, 2, 7, 14).
//   §1 (item 1: "props and combos show main lines by default, with an 'Alt lines only' switch") — lmRow / lmSorted on the Props tab, the
//      switch on Props and Combos and its tap, the Live board's props, the tab's count; display only (sorted(), shownOf unchanged).
//   §2 the combos' main and alt pools — sgpSuggest tags each list `lm`, the main lines' have no safer line, the alt lines' only safer lines;
//      sgpShown by the switch; a reading before 1.53 (no lm) shown in both.
//   §3 (item 14: the 🎯 list — "no alt lines by default — an alt section — and player props") — multiLegs by mode, props in, the alt fold.
//   §4 (item 2: "nearly hundreds of props across all sports", "1Q, 1H") — the book's line from his last games (bookLineOf), the panel's own
//      result lines (moneyline, both teams to score, double chance) and the parts of the game, a player's 1st-half / 1st-quarter lines,
//      followed from Real's box at the break (partSnapNote / partSnapVal) or tonight's play by play (pqRows), Goals + Assists read whole.
//   §5 (item 7: "more picks not bettable now — soccer goal / cards in the next 10 minutes, time of first goal") — winHtml: live windows, their
//      end as the panel saw it, the first goal's timing before kick-off; display only, no request, never a pick.
// Run: node tests/v153_unit.js   (V153_FILE=<an older copy> runs it on one)
'use strict';
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load } = require('./_script');
const SRC = require('fs').readFileSync(process.env.V153_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const done = () => { console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const has = names => names.filter(x => new RegExp(`(?:function |const |let )${x.replace('~', '')}\\b`).test(SRC));
const T = 60;

(async () => {
  // ============ 1. main lines / alt lines only ============
  {
    const S = load(has(['lmRow', 'lmSorted', 'lineMode', 'lmSwHtml', 'sorted', 'settings', 'shownOf']), { settings: { minConf: T } }, { file: process.env.V153_FILE });
    if (typeof S.lmSorted !== 'function') check('1. lmSorted exists (the Props tab by the switch)', false, 'none');
    else {
      const pp = (player, line, conf, alt, altC, x = {}) => ({ player, team: 'BOS', market: 'Points', line: String(line), pick: 'over', projection: 25, confidence: conf, alt_line: alt || '', alt_confidence: altC || 0, ...x });
      const list = [pp('A One', 24.5, 66, 'Over 19.5', 84), pp('B Two', 26.5, 52, 'Over 20.5', 78), pp('C Three', 22.5, 71), pp('D Four', 28.5, 45, 'Over 25.5', 55)];
      const S0 = S.sorted(list, T);
      check('1. before the switch: sorted() shows a main line at the bar (A, C) and promotes a safer one when the main is under it (B) — unchanged', S0.show.length === 3 && S0.show.some(t => t.player === 'B Two' && t.promoted), S0.show.map(t => `${t.player}${t.promoted ? '*' : ''}`));
      S.settings.lines = undefined;
      const M = S.lmSorted(S.sorted(list, T));
      check('…main lines (the default): each prop at its main line at your bar — A 66%, C 71% — never a safer line; B (main 52%) is left out', S.lineMode() === 'main' && M.show.map(t => t.player).sort().join() === 'A One,C Three' && M.show.every(t => !t.promoted), M.show.map(t => `${t.player}${t.promoted ? '*' : ''}`));
      S.settings.lines = 'alt';
      const A = S.lmSorted(S.sorted(list, T));
      check('…alt lines only: each prop at its safer line at your bar — A Over 19.5 84%, B Over 20.5 78% — a prop with no safer line (C) left out, one whose safer line is under the bar (D) too', A.show.map(t => t.player).sort().join() === 'A One,B Two' && A.show.every(t => t.promoted) && A.show[0].player === 'A One', A.show.map(t => `${t.player}${t.promoted ? '*' : ''} ${t.promoted ? t.alt_confidence : t.confidence}`));
      check('…the strongest first, and the `from` map points each copy at its own pick (the ref, ＋, the risk fold find it)', A.show.every(t => list.includes(A.from.get(t))) && A.show[0].alt_confidence >= A.show[1].alt_confidence);
      check('…display only: sorted() and shownOf see every line as before (the learner\'s tally, the grading)', S.sorted(list, T).show.length === 3 && (!S.shownOf || S.shownOf({ team_picks: [], player_props: list }).length === 3));
      const sw = String(S.lmSwHtml('props'));
      check('…the switch: "Main lines" / "Alt lines only", the one on lit, data-act="lines"', /data-act="lines" data-v="main"/.test(sw) && /data-act="lines" data-v="alt" class="on"/.test(sw) && /Safer lines only/.test(strip(sw)) /* (1.70.7 F36: "Alt lines only" → "Safer lines only") */);
      S.settings.lines = 'main';
    }
  }
  // the switch on the tabs, its tap, the count, the Live board's props — through the panel
  {
    const NM = has(['sgpComboRec', 'sgpBuild', 'sgpRow', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'settings', 'fracLeftRaw', 'goalCurve', 'predHtml', 'onClick', 'lbBuild', 'lbPool', 'lineMode', '~lbMemo']);
    const store = { settings: { minConf: T, learn: true } }, X = load(NM, store, { file: process.env.V153_FILE });
    const { FX, moment, build } = require('./_sgp_fx')(X, T);
    const m = moment(FX.nba()), b = build(X, m), REC = { ...JSON.parse(JSON.stringify(b.saved)), kind: 'pre', bar: T, sport: 'nba', at: Date.now() - 600000 };
    const GAME = { id: 7, sport: 'nba', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'DAL', name: 'Mavericks' }, dateTime: new Date(Date.now() + 3 * 3600e3).toISOString() };
    Object.assign(X.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game: GAME, gameAt: Date.now(), data: REC, preds: { pre: REC, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null, livePeriods: null, boxAt: Date.now() });
    X.view.lmode = 'pre';
    const show = tab => { X.view.tab = tab; X.view.userTab = true; return String(X.predHtml()); };
    const tap = (act, data = {}) => X.onClick({ target: { closest: () => ({ dataset: { act, ...data }, closest: () => null, getAttribute: k => data[k] ?? null }) } });
    const hp = show('props'), cnt = h => +((h.match(/Props \((\d+)\)/) || [])[1] || -1);
    const rowsOf = h => (h.match(/<div class="row[^"]*"[^>]*>/g) || []).length;
    check('1b. the Props tab carries the switch (main lines lit by default) above its cards', /data-act="lines" data-v="main" class="on"/.test(hp) && !odd(hp));
    const altP = (REC.pred.player_props || []).filter(t => t.alt_line && +t.alt_confidence >= T).length;
    tap('lines', { v: 'alt' });
    const ha = show('props');
    check('…a tap on "Alt lines only" saves it (⚙\'s `lines`, every tab) and draws only safer lines: each shown prop card at its alt line', store.settings.lines === 'alt' && /data-act="lines" data-v="alt" class="on"/.test(ha) && cnt(ha) >= 0 && !/<div class="row(?![^"]*\bs-)[^"]*" data-gen="1">[^]*?<b>Over 24\.5<\/b>/.test(ha), { lines: store.settings.lines, main: cnt(hp), alt: cnt(ha), altP });
    check('…the tab\'s count follows the switch (what it draws)', cnt(hp) !== cnt(ha) || rowsOf(hp) !== rowsOf(ha), { main: cnt(hp), alt: cnt(ha) });
    const hs = show('sgp');
    check('…the Combos tab carries the same switch', /data-act="lines" data-v="alt" class="on"/.test(hs));
    tap('lines', { v: 'main' });
    check('…and back to main lines', store.settings.lines === 'main' && /data-act="lines" data-v="main" class="on"/.test(show('props')));
    // the Live board's props: only main lines, or only alt lines
    const g2 = { ...GAME, status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 47, dateTime: new Date(Date.now() - 3600e3).toISOString() };
    Object.assign(X.cur, { game: g2 }); X.view.lmode = 'live';
    const pool = mode => { store.settings.lines = mode; X.settings.lines = mode; return X.lbPool(true); };
    const pm = pool('main'), pa = pool('alt');
    check('…the Live board\'s props: the main lines (no safer line) by default, the safer lines alone with "Alt lines only"', pm.length > 0 && pm.every(x => !x.alt) && pa.every(x => x.alt), { main: pm.length, alt: pa.length });
    store.settings.lines = 'main'; X.settings.lines = 'main';
  }

  // ============ 2. the combos: main and alt pools ============
  {
    const X = load(has(['sgpBuild', 'sgpRow', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'settings', 'fracLeftRaw', 'goalCurve', 'sgpShown', 'lineMode']), { settings: { minConf: T } }, { file: process.env.V153_FILE });
    const { FX, moment, build } = require('./_sgp_fx')(X, T);
    for (const sp of ['nba', 'soccer', 'nhl']) {
      const b = build(X, moment(FX[sp]())), L = b.out.list || [];
      const main = L.filter(x => x.lm === 'main'), alt = L.filter(x => x.lm === 'alt');
      check(`2. ${sp}: every suggestion is tagged main or alt; the main lines' legs are no safer line, the alt lines' only safer lines (never mixed)`, L.length > 0 && L.every(x => x.lm === 'main' || x.lm === 'alt') && main.every(x => x.legs.every(r => !/A$/.test(r))) && alt.every(x => x.legs.every(r => /A$/.test(r))), L.map(x => `${x.lm}:${x.legs.join('+')}`));
      X.settings.lines = 'main';
      const sm = X.sgpShown(b.saved);
      X.settings.lines = 'alt';
      const sa = X.sgpShown(b.saved);
      check(`…${sp}: the Combos tab shows the main lines' combos by default, the alt lines' with the switch`, [...sm.best, ...sm.under].every(x => x.lm === 'main') && [...sa.best, ...sa.under].every(x => x.lm === 'alt'), { m: sm.best.length + sm.under.length, a: sa.best.length + sa.under.length });
      const old = { ...b.saved, sgp: { ...b.out, list: L.map(({ lm, ...x }) => x) } };
      X.settings.lines = 'main'; const o1 = X.sgpShown(old); X.settings.lines = 'alt'; const o2 = X.sgpShown(old);
      check(`…${sp}: a reading made before 1.53 (no lm) shows its one list under either`, JSON.stringify(o1.best.map(x => x.id)) === JSON.stringify(o2.best.map(x => x.id)));
      X.settings.lines = 'main';
    }
  }

  // ============ 3. the 🎯 list: main lines, props, the alt fold ============
  {
    const X = load(has(['sgpPlayerOf', 'sgpBuild', 'sgpRow', 'sgpLeg', 'sgpLines', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'fracLeftRaw', 'goalCurve', 'multiLegs', 'multiBuild', 'settings', 'SGP_SURE']), { settings: { minConf: T } }, { file: process.env.V153_FILE });
    const { FX, moment, build } = require('./_sgp_fx')(X, T);
    const games = ['nba', 'nhl', 'soccer'].map((sp, i) => { const b = build(X, moment(FX[sp]())); return { key: `${sp}:${100 + i}`, sport: sp, id: 100 + i, label: sp, start: Date.now() + 3 * 3600e3, rec: { ...b.saved, at: 1700000000000 + i } }; });
    const lm = games.flatMap((g, i) => X.multiLegs(g.rec, i, T, 'main', 'both')), /* (1.63.2: team picks by default — both here) */ la = games.flatMap((g, i) => X.multiLegs(g.rec, i, T, 'alt'));
    check('3. the games list\'s legs: main lines by default — team lines and props, never a safer line', lm.length > 0 && lm.every(l => !l.alt && !/A$/.test(l.ref)) && lm.some(l => l.isProp), lm.map(l => l.ref));
    check('…the alt fold\'s legs: safer lines only', la.every(l => l.alt && /A$/.test(l.ref)), la.map(l => l.ref));
    const B = X.multiBuild(games, T), BA = X.multiBuild(games, T, 'alt');
    check('…its combos: the main lines\' legs only; the alt fold\'s: the safer lines\' only', B.combos.every(x => x.legs.every(l => !l.alt)) && BA.combos.every(x => x.legs.every(l => l.alt)), { m: B.combos.length, a: BA.combos.length });
    const two = [...B.combos, ...BA.combos].flatMap(x => [...new Set(x.legs.map(l => l.gi))].map(gi => x.legs.filter(l => l.gi === gi)).filter(L2 => L2.length === 2));
    check('…a game\'s two legs never one player\'s twice (1.48\'s rule)', two.every(L2 => !(L2[0].isProp && L2[1].isProp && L2[0].t.player === L2[1].t.player)), two.length);
  }

  // ============ 4. markets ============
  {
    const X = load(has(['bookLineOf', 'genLines', 'supportOf', 'trackPick', 'tagBets', 'propValue', 'cur', 'partSnapNote', 'partSnapVal', 'pqRows', 'pbpSummary', 'PART_MARKET', 'teamStatAlts', 'countsOf', 'genPred', 'fracLeftRaw', 'goalCurve']), { settings: { minConf: T } }, { file: process.env.V153_FILE });
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
    // the book's line from his last games
    const logs = [22, 25, 19, 28, 24, 31, 20, 26, 23, 27].map(p => ({ played: true, statValues: sv({ pts: p, reb: 7 }) }));
    const d = { key: [{ id: 1, firstName: 'Jayson', lastName: 'Tatum', teamId: 1 }], feeds: [{ playerBoxScores: logs }] }; // (Real's key players: player objects; their logs in feeds, the same order)
    const bk = X.bookLineOf(d)('Jayson Tatum', 'Points');
    check('4. the book\'s main line: the half point under his average over his last 10 (24.5 for 24.5 a game) — whole games only', !!bk && bk.L === 24.5 && bk.n === 10 && Math.abs(bk.avg - 24.5) < 1e-9 && X.bookLineOf(d)('Jayson Tatum', '1st Half Points') === null && X.bookLineOf(d)('Nobody Here', 'Points') === null, bk);
    check('…fewer than 5 games on file: no book line', X.bookLineOf({ key: d.key, feeds: [{ playerBoxScores: logs.slice(0, 4) }] })('Jayson Tatum', 'Points') === null);
    // the panel's own lines: the line a book would list, the projection choosing the side
    const kick = (sport, pred, names) => { const game = { id: 1, sport, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true }, rec = { sport, pred, frac: 1, fracRaw: 1, names, live: null }; return { support: (t, p, a) => X.supportOf(t, p, a, rec, game, null), track: (t, p) => X.trackPick(t, p, rec, game, null), at: pts => { const r2 = { ...rec, pred: { ...pred, projected_points: pts } }; return { support: t => X.supportOf(t, false, false, r2, game, null), track: t => X.trackPick(t, false, r2, game, null) }; } }; };
    const names = { a: ['BOS'], h: ['DAL'] };
    const pred = { projected_points: { away: 116, home: 110 }, winner: { team: 'BOS', win_probability: 64 }, team_picks: [], player_props: [], team_stats: [],
      period_points: ['Q1', 'Q2', 'Q3', 'Q4'].map(p => ({ period: p, away: 29, home: 27.5 })),
      player_projections: [{ player: 'Jayson Tatum', team: 'BOS', stats: [{ stat: 'PTS', value: 28.6, low: 21, high: 36 }, { stat: 'REB', value: 8, low: 5, high: 11 }, { stat: 'MIN', value: 36 }] }] };
    X.tagBets(pred, names, 'nba'); Object.assign(X.cur, { sport: 'nba', liveBox: null, liveTeamBox: null, preds: {} });
    const k = kick('nba', pred, names), G = X.genLines(pred, { sport: 'nba', names, live: null, T, fracRaw: 1, support: k.support, track: k.track, at: k.at, book: X.bookLineOf(d) });
    const tp = G.props.find(t => t.player === 'Jayson Tatum' && t.market === 'Points');
    check('…the panel\'s own player line pre-game is the book\'s (Over 24.5 from his last 10), the projection (28.6) choosing the side — said so in its reason', !!tp && tp.line === '24.5' && tp.pick === 'over' && !!tp.book && /from his last 10 games/.test(tp.reason), tp && `${tp.pick} ${tp.line} ${tp.confidence} ${tp.reason}`);
    const mk = G.team.map(t => t.market);
    check('…the panel\'s own result line (Moneyline) and the parts of the game from period_points: each quarter\'s and half\'s total, team totals and spread', mk.includes('Moneyline') && mk.some(x => /^1st Quarter Total$/.test(x)) && mk.some(x => /^2nd Half Total$/.test(x)) && mk.some(x => /Quarter Spread|Half Spread/.test(x)) && G.team.every(t => Number.isFinite(+t.confidence) && t.confidence >= 50), mk);
    const pr = G.props.filter(t => t.part);
    check('…a player\'s 1st-half and 1st-quarter lines (basketball): his projection × his side\'s share of the part', pr.some(t => t.market === '1st Half Points') && pr.some(t => t.market === '1st Quarter Points') && pr.every(t => t.player === 'Jayson Tatum' && +t.projection > 0 && +t.projection < 28.6), pr.map(t => `${t.market} ${t.pick} ${t.line} (${t.projection})`));
    // followed from Real's box at the break
    const row = (pts, ast = 2) => ({ playerId: 1, teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum' }, statValues: sv({ min: 12, pts, ast, '3fg': '1/3' }) });
    const others = [2, 3, 4].map(i => ({ playerId: i, teamId: 1, player: { firstName: `P${i}`, lastName: `Q${i}` }, statValues: sv({ min: 10, pts: 4 }) }));
    const gq = { id: 9, sport: 'nba', status: 'inprogress', period: 1, periodName: 'End 1st', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 30, homeTeamScore: 25, awayTeamId: 1, homeTeamId: 2 };
    X.partSnapNote(gq, [row(9), ...others], 'nba');
    check('…Real\'s box read at "End 1st" is kept as the 1st quarter\'s (pbox in storage) — his 9 then', X.partSnapVal({ player: 'Jayson Tatum', market: '1st Quarter Points' }, gq, 1, 'nba') === 9);
    const q1 = { player: 'Jayson Tatum', team: 'BOS', market: '1st Quarter Points', line: '6.5', pick: 'over', projection: 7.4, range_low: 3, range_high: 12, confidence: 64, gen: 1, part: '1st Quarter' };
    const recQ = { sport: 'nba', pred, names, frac: 1, fracRaw: 1, live: null };
    const g3 = { ...gq, period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 61 };
    Object.assign(X.cur, { liveBox: [row(21), ...others], liveInjuries: [], liveTeamBox: [] });
    const s1 = X.trackPick(q1, true, recQ, g3, X.cur.liveBox);
    check('…the 1st-quarter line settles on his 9 at the end of the 1st (21 now is the whole game\'s) — won', !!s1 && s1.done === 'won' && /finished with 9/.test(s1.txt), s1);
    const h1 = { ...q1, market: '1st Half Points', line: '13.5', projection: 14.6 };
    const g2 = { ...gq, period: 2, periodName: '2nd', timeRemainingMinutes: 5, timeRemainingSeconds: 0 };
    Object.assign(X.cur, { liveBox: [row(15), ...others] });
    const s2 = X.trackPick(h1, true, recQ, g2, X.cur.liveBox);
    check('…the 1st-half line in the 2nd quarter: what he has in the half (15 from 0) and the time left in it — already past 13.5: won', !!s2 && s2.done === 'won', s2);
    const h3 = { ...q1, market: '2nd Quarter Points', line: '7.5', projection: 7 };
    const s3 = X.trackPick(h3, true, recQ, g2, X.cur.liveBox);
    check('…a 2nd-quarter line in the 2nd quarter counts from his 9 at the end of the 1st (6 so far), ticking with a time left of that quarter', !!s3 && !s3.done && /has 6/.test(s3.txt) && s3.nums && s3.nums.have === 6, s3);
    const g4 = { ...g2, id: 10 };
    const s4 = X.trackPick(h3, true, recQ, g4, X.cur.liveBox);
    check('…with no box at that break nor tonight\'s play by play: not followed (never the whole game\'s number)', s4 == null, s4);
    // tonight's play by play as boxes after each period
    const sm = { pq: { 1: [1, [[9, 1, 2], [6, 0, 1], [0, 0, 0], [0, 0, 0]]] } };
    const pr2 = X.pqRows(sm, [{ playerId: 1, teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum' }, statValues: [{ label: 'pts', value: '15' }, { label: 'ast', value: '3' }] }], 'nba'); // (1.64.5: his final box — a play by play is read only when it adds up to it)
    check('…tonight\'s play by play: his numbers after each period (9 after the 1st, 15 after the 2nd)', !!pr2 && X.propValue(pr2[1][0], 'Points') === 9 && X.propValue(pr2[2][0], 'Points') === 15 && X.propValue(pr2[2][0], 'Assists') === 3, pr2 && pr2[2]);
    // Goals + Assists is the two together
    const gs = { playerId: 5, player: { firstName: 'S', lastName: 'H' }, statValues: sv({ goal: 1, ast: 2 }) };
    check('…"Goals + Assists" is read as goals and assists together (it was the assists alone)', X.propValue(gs, 'Goals + Assists') === 3, X.propValue(gs, 'Goals + Assists'));
  }

  // ============ 5. time windows ============
  {
    const store = { settings: { minConf: T } }, X = load(has(['winHtml', 'cur', 'trackPick', 'supportOf', 'fracLeftRaw', 'goalCurve', 'tagBets']), store, { file: process.env.V153_FILE });
    if (typeof X.winHtml !== 'function') check('5. winHtml exists', false, 'none');
    else {
      const names = { a: ['FUL'], h: ['TOT'] };
      const pred = { projected_points: { away: 1.4, home: 1.1 }, period_points: [{ period: 'H1', away: 0.6, home: 0.5 }, { period: 'H2', away: 0.8, home: 0.6 }], team_stats: [{ team: 'FUL', stat: 'cards', value: 2.2 }, { team: 'TOT', stat: 'cards', value: 2.0 }], team_picks: [], player_props: [], player_projections: [] };
      const rec = { sport: 'soccer', at: 5, pred, names, frac: 1, fracRaw: 1, live: null, label: 'FUL @ TOT' };
      const g0 = { id: 31, sport: 'soccer', status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeamScore: 0, homeTeamScore: 0 };
      Object.assign(X.cur, { sport: 'soccer', key: 'soccer:31', game: g0, data: rec, liveBox: [], liveTeamBox: [], livePeriods: [] });
      const pre = String(X.winHtml(rec)), t0 = strip(pre);
      const by = m => Math.round((1 - Math.exp(-1.1 * m / 45)) * 100);
      check('5. before kick-off (soccer): when the first goal comes, from the reading\'s own 1st half (1.1 goals) — by 15\', by 30\', none before half-time', new RegExp(`A goal by the 15th minute ${by(15)}%`).test(t0) && new RegExp(`A goal by the 30th minute ${by(30)}%`).test(t0) && new RegExp(`No goal before half-time ${100 - by(45)}%`).test(t0) && /not a pick/.test(t0) && !odd(pre), t0);
      const tb = (yel = 1) => [{ teamId: 1, statValues: [{ label: 'yellow', value: String(yel) }, { label: 'red', value: '0' }] }, { teamId: 2, statValues: [{ label: 'yellow', value: '1' }, { label: 'red', value: '0' }] }];
      const at = (min, a, h, yel) => { Object.assign(X.cur, { game: { ...g0, status: 'inprogress', period: min < 45 ? 1 : 2, periodName: min < 45 ? '1st' : '2nd', timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h }, liveTeamBox: tb(yel) }); return strip(X.winHtml(rec)); };
      const l1 = at(60, 1, 0, 1);
      check('…live: "Next 10 minutes · 60\'–70\'" — a goal and a card, each its chance from what the reading still expects × the window\'s share of the time left', /Next 10 minutes · 60'–70' · A goal \d+%/.test(l1) && /A card \d+%/.test(l1) && !odd(l1), l1);
      check('…kept in storage per game (winl:soccer:31) — no request', !!store['winl:soccer:31'] && store['winl:soccer:31'].w.length === 2);
      const l2 = at(64, 2, 0, 1);
      check('…a goal inside it ends the window: "✓ 60\'–70\': a goal came", and the next starts from now (64\'–74\')', /✓ 60'–70': a goal came/.test(l2) && /Next 10 minutes · 64'–74' · A goal/.test(l2), l2);
      let l3 = ''; for (let mi = 65; mi <= 75; mi++) l3 = at(mi, 2, 0, mi >= 70 ? 2 : 1);
      check('…a window the panel watched to its end with nothing in it: "✗ 64\'–74\': a goal didn\'t come"; the card at 70\' ended the card window (✓)', /✗ 64'–74': a goal didn't come/.test(l3) && /✓ 6\d'–7\d': a card came/.test(l3), l3);
      Object.assign(X.cur, { game: { ...X.cur.game, timeRemainingMinutes: 88 } }); const lj = strip(X.winHtml(rec));
      check('…a window the panel didn\'t see to its end (the tab asleep from 75\' to 88\') says nothing of it; none starts in the last minutes', !/75'–85'/.test(lj) || !/[✓✗] 75'–85'/.test(lj), lj);
      check('…never a pick: no ＋, no risk fold, no card row', !/data-act="sgpAdd"|data-act="risk"|class="row/.test(X.winHtml(rec)));
    }
  }
  // ============ 6. the review: the book line for every player, the switch's counts ============
  {
    const X = load(has(['bookLineOf']), { settings: { minConf: T } }, { file: process.env.V153_FILE });
    const box = (id, f, l, pts) => ({ playerId: id, player: { firstName: f, lastName: l }, statValues: [{ label: 'pts', value: String(pts) }, { label: 'min', value: '30' }] });
    const d = { key: [], feeds: [], teamData: [{ games: [1, 2, 3, 4, 5, 6].map(i => ({ id: i, dateTime: new Date(2026, 10, i).toISOString() })) }], deep: {} };
    for (let i = 1; i <= 6; i++) d.deep[i] = { playerBoxScores: [box(11, 'Jalen', 'Williams', 10 + i), box(12, 'Jaylin', 'Williams', 3)] };
    const B = X.bookLineOf(d), jw = B('Jalen Williams', 'Points'), jy = B('Jaylin Williams', 'Points');
    check('6. the book line for a player who isn\'t a key player: his last games read in full (both sides\' boxes) — Jalen 13.5, Jaylin 3.5 (Jalen ≠ Jaylin)', jw && jw.L === 13.5 && jw.n === 6 && jy && jy.L === 3.5, { jw, jy });
    check('…a name two players fit ("J. Williams") gets none, nor a player not in the boxes', B('J. Williams', 'Points') == null && B('Nobody Here', 'Points') == null);
  }
  {
    const NM = has(['sgpComboRec', 'sgpBuild', 'sgpRow', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'settings', 'fracLeftRaw', 'goalCurve', 'predHtml', 'lineMode', 'lmSorted', 'sorted', 'genRows']);
    const X = load(NM, { settings: { minConf: T, learn: true } }, { file: process.env.V153_FILE });
    const { FX, moment, build } = require('./_sgp_fx')(X, T);
    const m = moment(FX.nba()), b = build(X, m), REC = { ...JSON.parse(JSON.stringify(b.saved)), kind: 'pre', bar: T, sport: 'nba', at: Date.now() - 600000 };
    const GAME = { id: 7, sport: 'nba', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'DAL', name: 'Mavericks' }, dateTime: new Date(Date.now() + 3 * 3600e3).toISOString() };
    Object.assign(X.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game: GAME, gameAt: Date.now(), data: REC, preds: { pre: REC, live: null, half: null, live2: null }, phase: 'done' });
    X.view.lmode = 'pre'; X.view.tab = 'props'; X.view.userTab = true; X.settings.lines = 'main';
    const h = String(X.predHtml()), nOf = v => +((h.match(new RegExp(`data-v="${v}"[^>]*>[^<]*<span class="lmn">(\\d+)<`)) || [])[1] ?? -1);
    const want = v => X.lmSorted(X.sorted(REC.pred.player_props || [], T), T, v).show.length + X.genRows(REC, true, true, v).length;
    check('6b. the Props tab\'s switch says how many props each side holds at your bar ("Main lines 4 · Alt lines only 38") — so the alt lines are one tap away when few main lines are', nOf('main') === want('main') && nOf('alt') === want('alt') && nOf('alt') > nOf('main'), { main: nOf('main'), alt: nOf('alt'), want: [want('main'), want('alt')] });
  }
  // ============ 7. the review's findings (the panel) ============
  {
    const S = load(has(['lmRow', 'lmSorted', 'lineMode', 'sorted', 'settings', 'watchHtml', 'cur', 'view']), { settings: { minConf: T } }, { file: process.env.V153_FILE });
    const pp = (player, line, conf, alt, altC, x = {}) => ({ player, team: 'BOS', market: 'Points', line: String(line), pick: 'over', projection: 25, confidence: conf, alt_line: alt || '', alt_confidence: altC || 0, ...x });
    // the same bet twice: Over 20.5 66% (a main line) folds into Over 26.5's safer line Over 20.5 78% (main 52%)
    const list = [pp('A One', 26.5, 52, 'Over 20.5', 78), pp('A One', 20.5, 66)];
    const S0 = S.sorted(list, T); S.settings.lines = 'main';
    const M = S.lmSorted(S.sorted(list, T));
    check('7. main lines: a main line at the bar that sorted() folded into a row shown at its safer line takes that row\'s place (Over 20.5 66%), never gone without a word', S0.show.length === 1 && S0.show[0].promoted && M.show.length === 1 && M.show[0].line === '20.5' && !M.show[0].promoted && !M.folded.some(f => f.t.line === '20.5'), { s0: S0.show.map(t => `${t.line}${t.promoted ? '*' : ''}`), m: M.show.map(t => `${t.line}${t.promoted ? '*' : ''}`) });
    S.settings.lines = 'alt';
    const A = S.lmSorted(S.sorted([pp('C Three', 22.5, 71, 'Over 18.5', 86)], T));
    check('…alt lines only: the copy is marked (lmAlt) — its main line at the bar is never said to be "held back"', A.show.length === 1 && A.show[0].promoted && A.show[0].lmAlt === true);
    S.settings.lines = 'main';
    Object.assign(S.cur, { sport: 'nba', data: { sport: 'nba', at: 5, pred: { player_props: [] } }, preds: {} });
    const w = strip(S.watchHtml([pp('B Two', 26.5, 52, 'Over 20.5', 78)], true));
    check('…main lines: a coin flip whose safer line is at the bar is on the watch list, saying where its safer line is', /B Two/.test(w) && /safer Over 20\.5 \(78%\) under Safer lines only/.test(w) /* (1.70.7 F36) */, w);
    S.settings.lines = 'alt';
    const w2 = strip(S.watchHtml([pp('B Two', 26.5, 52, 'Over 20.5', 78)], true));
    check('…alt lines only: its safer line is a card, so it isn\'t listed (as 1.52)', !/B Two/.test(w2), w2);
    S.settings.lines = 'main';
  }
  check('7b. the Results tab lists every line the record counted (sorted(), not the switch\'s copy)', /settledHtml\(r, se, TP, PP0\)/.test(SRC) && /PP0 = sorted\(p\.player_props\)/.test(SRC));
  {
    const NM = has(['sgpComboRec', 'sgpBuild', 'sgpRow', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'settings', 'fracLeftRaw', 'goalCurve', 'predHtml', 'lineMode']);
    const X = load(NM, { settings: { minConf: T, learn: true, lines: 'alt' } }, { file: process.env.V153_FILE });
    const { FX, moment, build } = require('./_sgp_fx')(X, T);
    const m = moment(FX.nba()), b = build(X, m), REC = { ...JSON.parse(JSON.stringify(b.saved)), kind: 'pre', bar: T, sport: 'nba', at: Date.now() - 600000 };
    for (const t of REC.pred.player_props || []) { t.confidence = 70; t.alt_line = t.alt_line || `${t.pick === 'under' ? 'Under' : 'Over'} ${t.pick === 'under' ? +t.line + 3 : Math.max(0.5, +t.line - 3)}`; t.alt_confidence = 85; delete t.flip; delete t.alt_flip; }
    const GAME = { id: 7, sport: 'nba', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'DAL', name: 'Mavericks' }, dateTime: new Date(Date.now() + 3 * 3600e3).toISOString() };
    Object.assign(X.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game: GAME, gameAt: Date.now(), data: REC, preds: { pre: REC, live: null, half: null, live2: null }, phase: 'done' });
    X.view.lmode = 'pre'; X.view.tab = 'props'; X.view.userTab = true;
    const h = strip(X.predHtml());
    check('7c. alt lines only, Claude\'s props with their main lines at the bar: no card says its main line is "held back — the other side of an earlier pick"', (REC.pred.player_props || []).length > 0 && !/held back — the other side of an earlier pick/.test(h) && /is at your bar too — Main lines shows it/.test(h), (h.match(/main line [^·]{0,80}/g) || []).slice(0, 2));
  }
  // ============ 8. the review's findings (the panel's own lines) ============
  {
    const X = load(has(['genLines', 'supportOf', 'trackPick', 'tagBets', 'propValue', 'cur', 'genKind', 'partSnapNote', 'fracLeftRaw', 'goalCurve', 'sgpBuild', 'OWN_MARKETS']), { settings: { minConf: T } }, { file: process.env.V153_FILE });
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
    const b = { statValues: sv({ pts: 22, fg: '9/17', 'fg%': 52.9 }) };
    check('8. basketball\'s made field goals read the made part of FG (9), never FG% (52.9); "Field Goals Made" too', X.propValue(b, 'Made Field Goals') === 9 && X.propValue(b, 'Field Goals Made') === 9, [X.propValue(b, 'Made Field Goals'), X.propValue(b, 'Field Goals Made')]);
    check('…the NHL\'s penalty minutes are no panel line (minors of 2 — a count of single minutes overstated the Under)', !(X.OWN_MARKETS?.nhl || []).some(r => r[0] === 'Penalty Minutes'));
    const kinds = ['Moneyline', 'Both Teams to Score', 'Double Chance', '1st Quarter Total', '2nd Half Total', '1st Half Total', '1st Half Spread', '3rd Period BOS Team Total', 'BOS Team Total', 'Total Points', 'Spread'].map(m => X.genKind({ market: m, team: 'BOS' }, false));
    check('…the result and part lines are filed under kinds of their own (never with the whole game\'s spreads); the kinds of lines made before 1.53 are kept', JSON.stringify(kinds) === JSON.stringify(['score:moneyline', 'score:btts', 'score:double chance', 'score:1st quarter total', 'score:2nd half total', 'score:1st half total', 'score:1st half spread', 'score:3rd period team total', 'score:team total', 'score:total', 'score:spread']), kinds);
    // in-game at the break (End 2nd quarter): the 2nd half's lines are made — a part starting at the reading's moment hasn't started
    const names = { a: ['BOS'], h: ['DAL'] };
    const pred = { projected_points: { away: 116, home: 110 }, winner: { team: 'BOS', win_probability: 64 }, team_picks: [], player_props: [], team_stats: [], player_projections: [],
      period_points: [{ period: 'Q1', away: 30, home: 26 }, { period: 'Q2', away: 28, home: 27 }, { period: 'Q3', away: 29, home: 28 }, { period: 'Q4', away: 29, home: 29 }] };
    const live = { away: 58, home: 53, period: 'End 2nd', pnum: 2 };
    const game = { id: 1, sport: 'nba', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 2, periodName: 'End 2nd', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 58, homeTeamScore: 53 };
    const rec = { sport: 'nba', pred, frac: 0.5, fracRaw: 0.5, names, live };
    X.tagBets(pred, names, 'nba'); Object.assign(X.cur, { sport: 'nba', liveBox: null, liveTeamBox: null, preds: {} });
    const at = pts => { const r2 = { ...rec, pred: { ...pred, projected_points: pts } }; return { support: t => X.supportOf(t, false, false, r2, game, null), track: t => X.trackPick(t, false, r2, game, null) }; };
    const G = X.genLines(pred, { sport: 'nba', names, live, T, fracRaw: 0.5, support: (t, p, a) => X.supportOf(t, p, a, rec, game, null), track: (t, p) => X.trackPick(t, p, rec, game, null), at });
    const mk = (G?.team || []).map(t => t.market);
    check('…in-game at "End 2nd": the 2nd half\'s and the 3rd quarter\'s lines are made (a part starting at the reading\'s moment hasn\'t started); none for the 1st half', mk.some(m => /^2nd Half (Total|Spread)$/.test(m)) && mk.some(m => /^3rd Quarter /.test(m)) && !mk.some(m => /^(1st Half|2nd Quarter|1st Quarter)/.test(m)), mk.filter(m => /Half|Quarter/.test(m)));
    // the part lines are no combo leg (priced from the part's own row) — no "disagreed" note
    const pre = { ...pred, period_points: [{ period: 'Q1', away: 34, home: 24 }, { period: 'Q2', away: 26, home: 30 }, { period: 'Q3', away: 30, home: 24 }, { period: 'Q4', away: 26, home: 32 }] };
    X.tagBets(pre, names, 'nba');
    const g0 = { id: 1, sport: 'nba', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true }, r0 = { sport: 'nba', pred: pre, frac: 1, fracRaw: 1, names, live: null };
    const at0 = pts => { const r2 = { ...r0, pred: { ...pre, projected_points: pts } }; return { support: t => X.supportOf(t, false, false, r2, g0, null), track: t => X.trackPick(t, false, r2, g0, null) }; };
    const G0 = X.genLines(pre, { sport: 'nba', names, live: null, T, fracRaw: 1, support: (t, p, a) => X.supportOf(t, p, a, r0, g0, null), track: (t, p) => X.trackPick(t, p, r0, g0, null), at: at0 });
    const parts0 = (G0?.team || []).filter(t => /Quarter|Half/.test(t.market) && !/^1st Half Total$/.test(t.market));
    check('…the part lines carry rowp (priced from the part\'s own row)', parts0.length > 0 && parts0.every(t => t.rowp === 1), parts0.length);
  }
  {
    const X = load(has(['trackPick', 'cur', 'partSnapNote', 'partSnapVal']), { settings: { minConf: T } }, { file: process.env.V153_FILE });
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
    const row = pts => ({ playerId: 1, teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum' }, statValues: sv({ min: 30, pts }) });
    const others = [2, 3, 4].map(i => ({ playerId: i, teamId: 1, player: { firstName: `P${i}`, lastName: `Q${i}` }, statValues: sv({ min: 10, pts: 4 }) }));
    const half = { id: 12, sport: 'nba', status: 'inprogress', period: 2, periodName: 'Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 55, homeTeamScore: 50, awayTeamId: 1, homeTeamId: 2 };
    X.partSnapNote(half, [row(14), ...others], 'nba');
    const t = { player: 'Jayson Tatum', team: 'BOS', market: '2nd Half Points', line: '12.5', pick: 'over', projection: 14, range_low: 8, range_high: 20, confidence: 60 };
    const pred = { projected_points: { away: 116, home: 110 } }, rec = { sport: 'nba', pred, frac: 1, fracRaw: 1, names: { a: ['BOS'], h: ['DAL'] }, live: null };
    const fin = { ...half, status: 'final', isClosed: true, period: 4, periodName: 'Final', awayTeamScore: 112, homeTeamScore: 104 };
    Object.assign(X.cur, { liveBox: [row(29), ...others], liveInjuries: [], liveTeamBox: [] });
    const st = X.trackPick(t, true, rec, fin, X.cur.liveBox);
    check('8b. a player\'s 2nd-half line settles at the final on his box then less his box at the half (29 − 14 = 15 > 12.5: won)', !!st && st.done === 'won' && /finished with 15/.test(st.txt), st);
    const q4 = { ...t, market: '4th Quarter Points', line: '5.5' }, otFin = { ...fin, period: 5, periodName: 'Final/OT' };
    const ot = X.trackPick(q4, true, rec, otFin, X.cur.liveBox);
    check('…a 4th-quarter line of a game gone to overtime has no box at regulation\'s end: left to the review (never the overtime counted in it)', ot == null || ot.done == null, ot);
  }
  // ============ 9. the review's findings (the tracker: part props, the play by play, the windows) ============
  {
    const store = { settings: { minConf: T } };
    const X = load(has(['trackPick', 'cur', 'partSnapNote', 'partSnapVal', 'pqRows', 'pbpSummary', 'propValue', 'autopsyOf', 'winHtml']), store, { file: process.env.V153_FILE });
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
    Object.assign(X.cur, { liveInjuries: [], liveTeamBox: [] });
    // 9a. the play by play counts points, threes and assists — a 1st-half Rebounds line is unread, never "0, lost"
    const fb = id => ({ playerId: id, teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum' }, statValues: sv({ pts: 32, reb: 12, min: 36 }) });
    const others = [2, 3, 4, 5].map(i => ({ playerId: i, teamId: 1, player: { firstName: `P${i}`, lastName: `Q${i}` }, statValues: sv({ pts: 4, reb: 3, min: 20 }) }));
    const rowsPq = X.pqRows({ pq: { 9: ['a', [[8, 0, 0], [7, 0, 0], [9, 0, 0], [8, 0, 0]]], ...Object.fromEntries([2, 3, 4, 5].map(i => [i, ['a', [[1, 0, 0], [1, 0, 0], [1, 0, 0], [1, 0, 0]]]])) } }, [fb(9), ...others], 'nba'); // (1.64.5: the others' points too — a play by play is read only when it adds up to the final box)
    const fin = { id: 91, sport: 'nba', status: 'final', isClosed: true, period: 4, periodName: 'Final', awayTeamScore: 112, homeTeamScore: 104, awayTeamId: 1, homeTeamId: 2 };
    X.cur.partPq = { k: 'nba:91', rows: rowsPq };
    const recN = { sport: 'nba', pred: { projected_points: { away: 116, home: 110 } }, frac: 1, fracRaw: 1, names: { a: ['BOS'], h: ['DAL'] }, live: null };
    const reb = X.trackPick({ player: 'Jayson Tatum', team: 'BOS', market: '1st Half Rebounds', line: '4.5', pick: 'over', projection: 6, range_low: 3, range_high: 9, confidence: 60 }, true, recN, fin, [fb(9), ...others]);
    const ptsH = X.trackPick({ player: 'Jayson Tatum', team: 'BOS', market: '1st Half Points', line: '13.5', pick: 'over', projection: 15, range_low: 10, range_high: 20, confidence: 60 }, true, recN, fin, [fb(9), ...others]);
    check('9. the play by play\'s rows count points, threes and assists only: a 1st-half Rebounds line is left to the review (never "finished with 0")', reb == null || reb.done == null, reb);
    check('…a 1st-half Points line still settles from them (8 + 7 = 15 > 13.5: won)', !!ptsH && ptsH.done === 'won' && /finished with 15/.test(ptsH.txt), ptsH);
    X.cur.partPq = null;
    // 9b. the break's box keeps every column: a goalie's saves after the 1st
    const goalie = saves => ({ playerId: 30, teamId: 2, player: { firstName: 'Igor', lastName: 'Shesterkin' }, statValues: sv({ 'sv/s': `${saves}/${saves + 1}`, ga: 1, toi: '20:00' }) });
    const sk = [1, 2, 3, 4, 5].map(i => ({ playerId: i, teamId: 1, player: { firstName: 'S' + i, lastName: 'K' + i }, statValues: sv({ sog: 1, toi: '6:00', goal: 0 }) }));
    const nb = { id: 55, sport: 'nhl', status: 'inprogress', awayTeamId: 1, homeTeamId: 2 }, end1 = { ...nb, period: 1, periodName: 'End 1st', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1 };
    const recH = { sport: 'nhl', pred: { projected_points: { away: 3.1, home: 2.9 } }, names: { a: ['COL'], h: ['NYR'] }, frac: 1, fracRaw: 1, live: null };
    X.partSnapNote(end1, [goalie(11), ...sk], 'nhl');
    const sv1 = X.trackPick({ player: 'Igor Shesterkin', team: 'NYR', market: '1st Period Saves', line: '8.5', pick: 'over', projection: 10, range_low: 6, range_high: 14, confidence: 64 }, true, recH, end1, [goalie(11), ...sk]);
    const sv2 = X.trackPick({ player: 'Igor Shesterkin', team: 'NYR', market: '2nd Period Saves', line: '9.5', pick: 'over', projection: 10, range_low: 6, range_high: 14, confidence: 64 }, true, recH, { ...nb, period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1 }, [goalie(16), ...sk]);
    check('…the break\'s box keeps every column: a goalie\'s 1st-period saves settle on his 11 at "End 1st" (won), never on a dropped column read as 0', !!sv1 && sv1.done === 'won' && /finished with 11/.test(sv1.txt), sv1);
    check('…and his 2nd period counts from those 11 (16 now → 5 in the 2nd), never "past 9.5"', !!sv2 && !sv2.done && /has 5\b/.test(sv2.txt), sv2 && sv2.txt);
    // 9c. a quarter / period stops at regulation's end — overtime never counts in it
    const mk = pts => ({ playerId: 9, teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum' }, statValues: sv({ pts, min: 40, ast: 0, reb: 0 }) });
    const sk2 = [1, 2, 3, 4, 5].map(i => ({ playerId: i, teamId: 1, player: { firstName: 'S' + i, lastName: 'K' + i }, statValues: sv({ pts: 10, min: 30 }) }));
    const bb = { id: 77, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeamScore: 100, homeTeamScore: 100 };
    X.partSnapNote({ ...bb, period: 3, periodName: 'End 3rd', timeRemainingMinutes: 0, timeRemainingSeconds: 0 }, [mk(20), ...sk2], 'nba');
    const e4 = { ...bb, period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0 };
    const q4 = { player: 'Jayson Tatum', team: 'BOS', market: '4th Quarter Points', line: '6.5', pick: 'over', projection: 7, range_low: 3, range_high: 11, confidence: 55 };
    const recB = { sport: 'nba', pred: { projected_points: { away: 112, home: 110 } }, names: { a: ['BOS'], h: ['DAL'] }, frac: 1, fracRaw: 1, live: null };
    const noSnap = X.trackPick(q4, true, recB, { ...bb, period: 5, periodName: 'OT', timeRemainingMinutes: 1, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 106 }, [mk(28), ...sk2]);
    check('…in overtime with no box kept at regulation\'s end, a 4th-quarter line is left alone (was: "has 8, past 6.5 — won" with the overtime\'s points)', noSnap == null || (noSnap.done == null && !/has 8/.test(noSnap.txt || '')), noSnap);
    X.partSnapNote(e4, [mk(24), ...sk2], 'nba');
    const atEnd = X.trackPick(q4, true, recB, e4, [mk(24), ...sk2]);
    const inOt = X.trackPick(q4, true, recB, { ...bb, period: 5, periodName: 'OT', timeRemainingMinutes: 1, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 106 }, [mk(28), ...sk2]);
    const otF = X.trackPick({ ...q4, line: '3.5' }, true, recB, { ...bb, status: 'final', isClosed: true, period: 5, periodName: 'Final/OT', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 106 }, [mk(28), ...sk2]);
    check('…level at "End 4th" (overtime next) the 4th quarter is over: its box is kept and the line settles on it (24 − 20 = 4, Over 6.5 lost) — never "~5 min of the 4th quarter left"', !!atEnd && atEnd.done === 'lost' && /finished with 4/.test(atEnd.txt), atEnd);
    check('…in overtime and at the final it stays on regulation\'s 4 (Over 6.5 lost, Over 3.5 won) — the overtime\'s points never count in a quarter', !!inOt && inOt.done === 'lost' && /finished with 4/.test(inOt.txt) && !!otF && otF.done === 'won' && /finished with 4/.test(otF.txt), [inOt, otF]);
    const h2 = X.trackPick({ ...q4, market: '2nd Half Points', line: '9.5' }, true, recB, { ...bb, period: 5, periodName: 'OT', timeRemainingMinutes: 1, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 106 }, [mk(28), ...sk2]);
    check('…a basketball 2nd half counts the overtime (as its 2nd-half markets settle): not over in overtime', !h2 || h2.done == null || /2nd half/.test(h2.txt), h2);
    // 9d. football's play by play: a play a penalty wiped out and a pick-six count nothing
    const A = 11, H = 22; let seq = 0;
    const play = (teamId, type, o = {}) => ({ id: ++seq, sequence: seq, teamId, type, period: 1, timeRemainingMinutes: 5, timeRemainingSeconds: 0, points: 0, tags: [], ...o });
    const ai = (more = {}) => ({ down: 1, distanceToGo: 10, yardsToEndzone: 40, driveSequence: 1, possessionTeamId: A, noPlay: false, ...more });
    const plays = [play(A, 'PassCompleted', { distance: 9, primaryPlayerId: 31, secondaryPlayerId: 7, additionalInfo: ai() }),
      play(A, 'PassCompleted', { distance: 18, primaryPlayerId: 31, secondaryPlayerId: 7, additionalInfo: ai({ noPlay: true }) }),
      play(H, 'Touchdown', { subType: 'PassIntercepted', distance: 30, points: 6, primaryPlayerId: 99, secondaryPlayerId: 7, additionalInfo: ai() }),
      play(A, 'Touchdown', { subType: 'PassCompleted', distance: 12, points: 6, primaryPlayerId: 31, secondaryPlayerId: 7, additionalInfo: ai() })];
    const smF = X.pbpSummary({ game: { id: 1, sport: 'nfl', awayTeamId: A, homeTeamId: H, status: 'final', isClosed: true }, plays }, 'nfl');
    const fr = [31, 7, 99].map(id => ({ playerId: id, teamId: id === 99 ? H : A, player: { firstName: 'P' + id, lastName: 'L' + id }, statValues: id === 31 ? [{ label: 'rec', value: '2' }] : [] })); // (1.64.5: his 2 catches in the final box — a play by play is read only when it adds up to it)
    const r1 = (X.pqRows(smF, fr, 'nfl') || {})[1] || [], v = (id, m) => { const b = r1.find(x => x.playerId === id); return b ? X.propValue(b, m) : 0; };
    check('…football\'s play by play: the receiver 2 catches for 21 (a wiped-out play left out), the passer 21 yards on 2 completions, the pick-six\'s returner no catch', v(31, 'Receptions') === 2 && v(31, 'Receiving Yards') === 21 && v(7, 'Passing Yards') === 21 && v(7, 'Completions') === 2 && !v(99, 'Receptions'), [v(31, 'Receptions'), v(31, 'Receiving Yards'), v(7, 'Passing Yards'), v(7, 'Completions'), v(99, 'Receptions')]);
    // 9e. the autopsy of a part prop reads the part
    X.partSnapNote({ id: 92, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, period: 2, periodName: 'Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 55, homeTeamScore: 50 }, [{ ...fb(9), statValues: sv({ pts: 15, reb: 5, min: 18 }) }, ...others], 'nba');
    const g92 = { ...fin, id: 92 }, stats92 = { playerBoxScores: [fb(9), ...others], gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } };
    const au1 = X.autopsyOf({ player: 'Jayson Tatum', team: 'BOS', market: '1st Half Points', line: '13.5', pick: 'under', projection: 13.1, range_low: 8.5, range_high: 17.7, confidence: 60 }, recN, stats92, g92, 'nba');
    const au2 = X.autopsyOf({ player: 'Jayson Tatum', team: 'BOS', market: '1st Half Points', line: '16.5', pick: 'over', projection: 17, range_low: 12, range_high: 22, confidence: 60 }, recN, stats92, g92, 'nba');
    check('…a part prop\'s miss is read on the part: Under 13.5 lost with 15 in the half (inside his range — no "outside his range" from his 32 in all)', !!au1 && au1.have === 15 && !au1.tags.some(x => x.k === 'RANGE'), au1);
    check('…and an Over 16.5 lost with 15 in the half is explained (was: "32 > 16.5 — it didn\'t miss")', !!au2 && au2.have === 15, au2);
    // 9f. a points window closes on what came inside it
    const recW = { sport: 'nba', at: 5, pred: { projected_points: { away: 116, home: 110 }, period_points: ['Q1', 'Q2', 'Q3', 'Q4'].map(q => ({ period: q, away: 29, home: 27.5 })), team_stats: [], team_picks: [], player_props: [], player_projections: [] }, names: { a: ['BOS'], h: ['DAL'] }, frac: 1, fracRaw: 1, live: null, label: 'BOS @ DAL' };
    const gW = { id: 78, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, period: 3 };
    const at = (m, s2, a, h) => { Object.assign(X.cur, { sport: 'nba', key: 'nba:78', game: { ...gW, periodName: '3rd', timeRemainingMinutes: m, timeRemainingSeconds: s2, awayTeamScore: a, homeTeamScore: h }, data: recW, liveBox: [], liveTeamBox: [], livePeriods: [] }); return strip(X.winHtml(recW)); };
    at(10, 0, 70, 66);
    const w0 = (store['winl:nba:78'] || { w: [] }).w[0], th = w0 && w0.th;
    let a = 70; for (const [m, s2] of [[9, 40], [9, 10], [8, 50], [8, 20], [8, 0], [7, 40], [7, 10], [6, 40], [6, 0], [5, 10]]) { a += 2; at(m, s2, a, 66); }
    at(4, 52, a, 68);
    const w1 = (store['winl:nba:78'] || { w: [] }).w[0];
    check('…a points window closes on the count seen inside it: 20 by 5:10 against 22+, a basket after its end not counted (never "✓ 22+ points came")', th === 22 && !!w1 && w1.done !== 'yes', [th, w1 && w1.done]);
    // 9g. a card window waits for Real's box well after its end
    const recS = { sport: 'soccer', at: 6, pred: { projected_points: { away: 1.2, home: 1.4 }, team_stats: [{ stat: 'Cards', away: 2, home: 2 }], team_picks: [], player_props: [], player_projections: [] }, names: { a: ['AAA'], h: ['HHH'] }, frac: 1, fracRaw: 1, live: null, label: 'AAA @ HHH' };
    const gS = { id: 79, sport: 'soccer', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, period: 2, periodName: '2nd', awayTeamScore: 0, homeTeamScore: 0 };
    const tbox = cards => [{ teamId: 1, statValues: sv({ yellow: cards, red: 0 }) }, { teamId: 2, statValues: sv({ yellow: 0, red: 0 }) }];
    let now0 = Date.now();
    const atS = (min, cards, boxAt) => { Object.assign(X.cur, { sport: 'soccer', key: 'soccer:79', game: { ...gS, timeRemainingMinutes: min, timeRemainingSeconds: 0 }, data: recS, liveBox: [], liveTeamBox: tbox(cards), livePeriods: [], boxAt }); return strip(X.winHtml(recS)); };
    for (let mm = 60; mm <= 69; mm++) atS(mm, 2, now0);
    const hS = atS(70, 2, now0);
    const wS = (store['winl:soccer:79'] || { w: [] }).w.filter(x => x.k === 'cards');
    check('…a card window that ends with Real\'s box not yet read after it waits for that box (never "✗ a card didn\'t come" from a box a minute old)', wS.length >= 1 && !wS.some(x => x.done === 'no'), wS.map(x => x.done || 'open'));
  }
  done();
})();
