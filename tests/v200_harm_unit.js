// 1.84.18 — "stop what harms", the first of two hand-overs (the owner, Dec 24 2026, of his record read through: "Yes to all eight"):
//   1 R-010  a player prop the new reading did not make again is no pick: grey, under its own heading, with the tracker's chance and never above what
//            the earlier reading said; in no list, tally, combo or best pick; still settled, its ★ as before; the panel's own lines the same;
//            carried totals and score lines, and every reading saved before, as they were
//   2 R-011  the script marks a number its own projection doesn't back, and moves nothing
//   3 R-003  the backtest pack's new fields, numbers only; tools/backtest.js reads the old format and the new one
// Made-up games in Real's shapes; no request.
//   node tests/v200_harm_unit.js   (RP_FILE=<another copy> runs it on that copy: on 1.84.11 every check but the "(guard)" ones is wrong)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const { load, check, done } = require('./_script');
const SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=`).test(SRC);
const L = (names, store = {}, o = {}) => load(names.filter(n => has(n.replace(/^~/, ''))), store, { src: SRC, ...o });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) })), NM = { a: ['AWY', 'Away'], h: ['HOM', 'Home'] }, deep = x => JSON.parse(JSON.stringify(x));

const X = L(['cur', 'view', 'carryEarlier', 'genCarry', 'sorted', 'shownOf', 'heldOf', 'topPicks', 'lbBuild', 'lbHtml', 'liveOf', 'keptHtml', 'keptOfRec', 'keptPct', 'trackPick', 'anchorLive', 'supportOf', 'nhlQuiet', 'stampLive0', 'withRefs', 'multiLegs', 'mbToggle', 'mbHtml', 'sgpRefOf', 'tagBets', 'shownConf', 'playerPropsHtml', 'earlierPlan',
  'checkProps', 'checkTeamStats', 'priceCheck', 'liveProps', 'outProps', 'ownKeep', 'prevKeep', 'offSide', 'propRow', 'teamRow', 'btRow', 'btKey', 'settleOf', 'updateLearn'], { settings: { minConf: 60, learn: true } });

// ---------- an NBA game in Real's shapes: Sam Star and his mates, 30 minutes played (3rd quarter, 6:00 left)
const G = (o = {}) => ({ id: 9001, sport: 'nba', season: 2027, status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 74, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'AWY', name: 'Away' }, homeTeam: { key: 'HOM', name: 'Home' }, dateTime: '2026-12-24T01:00:00Z', ...o });
const man = (id, tid, first, last, min, st, on = true) => ({ id: id * 7, sport: 'nba', playerId: id, teamId: tid, team: { key: tid === 1 ? 'AWY' : 'HOM' }, player: { id, firstName: first, lastName: last, displayName: `${first[0]}. ${last}` }, position: 'F', started: 1, minutes: min, seconds: 0, onCourtAt: on ? '2026-12-24T02:20:00Z' : '2026-12-24T02:00:00Z', didNotPlay: false, statValues: sv({ min, pts: 0, reb: 0, ast: 0, '3fg': '0/0', fg: '0/0', fts: '0/0', pf: 1, ...st }) });
const BOX = (pts = 14, reb = 6) => [man(11, 2, 'Sam', 'Star', 22, { pts, reb, ast: 4 }), man(12, 2, 'Moe', 'Mate', 22, { pts: 9, reb: 3, ast: 5 }), ...[13, 14, 15].map(i => man(i, 2, 'Hal', 'H' + i, 24, { pts: 9, reb: 3, ast: 2 })), ...[21, 22, 23, 24, 25].map(i => man(i, 1, 'Opp', 'A' + i, 24, { pts: 10, reb: 4, ast: 2 }))];
const TB = [{ teamId: 1, statValues: sv({ reb: 25, ast: 12 }) }, { teamId: 2, statValues: sv({ reb: 27, ast: 14 }) }];
const PER = [[24, 26], [25, 24], [21, 24]].map(([a, h], i) => ({ period: i + 1, sequence: i + 1, label: ['1st', '2nd', '3rd'][i], awayTeamScore: a, homeTeamScore: h }));
const put = (g, box, preds) => Object.assign(X.cur, { sport: 'nba', key: 'nba:9001', gameId: 9001, watch: { sport: 'nba', id: 9001 }, game: g, gameAt: Date.now(), liveBox: box, livePeriods: PER, liveTeamBox: TB, liveInjuries: [], boxAt: Date.now(), boxMom: null, finalBox: null, preds, data: preds && (preds.live || preds.pre) });
const P = (player, market, pick, line, projection, confidence, o = {}) => ({ player, team: 'HOM', market, pick, line: String(line), projection, range_low: projection - 5, range_high: projection + 5, confidence, reason: 'his minutes hold', against: 'a quiet half', ...o });
const at = Date.now();
/** The pre-game reading: three props of Sam, one of Moe, a total and a spread. */
const PRE = () => ({ ver: '1.84.11', sport: 'nba', kind: 'pre', label: 'AWY @ HOM', names: NM, at: at - 9e6, bar: 60, frac: 1, fracRaw: 1, live: null, pred: { winner: { team: 'HOM', win_probability: 60 }, projected_points: { away: 108, home: 113 },
  team_picks: [{ market: 'Total Points', pick: 'Under 248.5', team: 'game', counts: 'score', projection: 221, confidence: 88, reason: 'slow', against: 'a' }],
  player_props: [P('Sam Star', 'Points', 'over', 21.5, 25, 74), P('Sam Star', 'Rebounds', 'over', 7.5, 10, 70), P('Moe Mate', 'Assists', 'over', 5.5, 8, 66)], player_projections: [], team_stats: [] } });
/** An in-game reading that made only Sam's rebounds again, with numbers for him and Moe: carried as run() carries (carryEarlier's own context). */
function landed(pre, o = {}) {
  const g = G(), box = BOX(), f = 18 / 48, own = o.own || { 'Sam Star|Points': 23, 'Moe Mate|Assists': 8.5 };
  const pred = { winner: { team: 'HOM', win_probability: 66 }, projected_points: { away: 109, home: 115 }, team_picks: [], player_props: [P('Sam Star', 'Rebounds', 'over', 7.5, 10, 78)], player_projections: [], team_stats: [], ...(o.pred || {}) };
  const rec = { ver: '1.84.18', sport: 'nba', kind: 'live', label: 'AWY @ HOM', names: NM, at, bar: 60, frac: f, fracRaw: f, live: { away: 70, home: 74, period: '3rd', pnum: 3, clock: '6:00' }, pred };
  put(g, box, { pre });
  const lend = fn => X.nhlQuiet(fn), price = (t, p, alt) => lend(() => X.supportOf(t, p, !!alt, rec, g, box));
  const ctx = { T: 60, sport: 'nba', names: NM, cap: 95, proj: t => ({ projection: own[`${t.player}|${t.market}`] ?? null, range_low: null, range_high: null }), at0: t => (!t.player ? null : /point/i.test(t.market) ? (t.player === 'Sam Star' ? 14 : 9) : /assist/i.test(t.market) ? (t.player === 'Moe Mate' ? 5 : 4) : 6), out: () => null, price, priceOf: price, state: (t, p) => lend(() => X.trackPick(t, p, rec, g, box)), anchored: e => { const st = X.anchorLive(X.trackPick(e.t, e.isProp, e.r, g, box), e.t); return st && !st.done ? st.p * 100 : null; }, note: e => { throw e; } };
  const list = [...X.sorted(pre.pred.team_picks).show.map(t => ({ t, isProp: false, r: pre, done: null })), ...X.sorted(pre.pred.player_props).show.map(t => ({ t, isProp: true, r: pre, done: null }))];
  rec.carried = X.carryEarlier(pred, list, ctx); X.tagBets(pred, NM, 'nba');
  lend(() => X.stampLive0(pred, rec, g, box)); put(g, box, { pre, live: rec }); return { rec, ctx, g, box };
}
const pre0 = PRE(); X.tagBets(pre0.pred, NM, 'nba');
const Z = landed(pre0), row = (r, mk, who = 'Sam Star') => (r.pred.player_props || []).find(t => t.market === mk && t.player === who), pts = row(Z.rec, 'Points'), ast = row(Z.rec, 'Assists', 'Moe Mate'), reb = row(Z.rec, 'Rebounds'), tot = Z.rec.pred.team_picks[0];

// ---------- 1. R-010
T('1a a prop the new reading did not make again is kept with its mark, at the tracker\'s own price and never above what the earlier reading said; the one it made again is its pick', () => {
  const trk = Math.round(100 * X.trackPick(ast, true, Z.rec, Z.g, Z.box).p);
  return [ast && ast.own === 'carry' && ast.carry.off === 1 && ast.carry.conf === 66 && ast.confidence === Math.min(66, trk) && reb && !reb.own && reb.confidence === 78 && !(reb.carry && reb.carry.off), [ast?.confidence, trk, ast?.carry, reb?.carry]]; });
T('1b (guard) a carried total is a pick as before: kept from the pre-game reading, shown, no mark', () => [tot && tot.own === 'carry' && !tot.carry.off && X.sorted(Z.rec.pred.team_picks).show.includes(tot), tot?.carry]);
T('1c sorted() — what every list, tally and combo is made from — has it in no list but its own', () => { const S = X.sorted(Z.rec.pred.player_props), in1 = l => l.some(x => (x.t || x).own === 'carry'); return [!in1(S.show) && !in1(S.hidden) && !in1(S.folded) && S.kept.length >= 1 && S.kept.includes(ast), { show: S.show.length, kept: S.kept.length }]; });
T('1d not a top pick, not a leg of a games list, not among what the panel showed (the learner\'s, the problem log\'s and Edge\'s count of picks)', () => {
  const off = t => t.own === 'carry' && t.market !== 'Total Points', tp = X.topPicks(Z.rec.pred, 9, Z.rec), ml = X.multiLegs(Z.rec, 0, 60, 'main', 'both'), sh = X.shownOf(Z.rec.pred);
  return [!tp.some(x => off(x.t)) && !JSON.stringify(ml).includes('Assists') && !sh.some(([t]) => off(t)) && sh.length === 2, [tp.length, sh.length]]; });
T('1e the Live list: in none of its lists nor its count — neither the kept copy nor the pre-game reading\'s own row of it — and handed out apart, once', () => {
  X.view.tab = 'props'; const B = X.lbBuild(true), A = ['show', 'hit', 'drop', 'held', 'wait'].flatMap(k => B[k] || []), of = l => l.filter(x => /Assists/.test((x.t || x).market)).length;
  return [of(A) === 0 && of(B.off) === 1 && B.show.some(x => x.t.market === 'Rebounds'), [A.map(x => x.t.market), B.off.map(x => `${x.t.market} ${x.pct}`)]]; });
T('1f …the same under Alt lines: the kept line stays in the grey part, its bet no line of the board', () => { const B = X.lbBuild(true, null, 'alt'), A = ['show', 'hit', 'drop', 'held', 'wait'].flatMap(k => B[k] || []); return [B.off.some(x => /Assists/.test(x.t.market)) && !A.some(x => /Assists/.test(x.t.market)), B.off.map(x => x.t.market)]; });
T('1g its card says it plainly, with the chance now and which reading said what', () => { const h = X.keptHtml(X.lbBuild(true).off), w = txt(h); return [/Earlier lines? · the new reading didn't keep (?:it|them)/.test(w) && /Moe Mate Assists Over 5\.5/.test(w) && /\d+%/.test(w) && /pre-game 66%/.test(w) && !/class="g-|class="conf /.test(h), w]; });
T('1h never above what the earlier reading said, however well he goes on; below it, the tracker\'s own number', () => {
  const hot = { ...ast }, f = p => X.keptPct(hot, { p, done: null }, 'nba'); return [f(0.93) === 66 && f(0.41) <= 45 && f(0.41) >= 37, [f(0.93), f(0.41)]]; });
T('1i settled: ✓ when he gets there — still grey, still no pick', () => { const box = BOX(), b = box.find(x => x.playerId === 12); b.statValues = sv({ min: 30, pts: 9, reb: 3, ast: 6, '3fg': '0/0', fg: '0/0', fts: '0/0', pf: 1 }); put(G({ timeRemainingMinutes: 1 }), box, { pre: pre0, live: Z.rec });
  const B = X.lbBuild(true), h = X.keptHtml(B.off), w = txt(h); put(Z.g, Z.box, { pre: pre0, live: Z.rec }); return [!B.hit.some(x => /Assists/.test(x.t.market)) && /✓/.test(w) && /won/.test(w) && /Assists/.test(w), w]; });
T('1j his ★ on it works as on any card: taken, listed under Your bets, priced', () => { const ref = X.sgpRefOf(ast, Z.rec), on = X.mbToggle(Z.rec.at, ref), h = txt(X.mbHtml()), k = X.keptHtml(X.lbBuild(true).off); X.mbToggle(Z.rec.at, ref); return [!!ref && on === true && /Assists/.test(h) && /\d+%/.test(h) && /mbc on/.test(k), h.slice(0, 160)]; });
T('1k the reading\'s own Props cards (not the Live list): the same rows under the picks, no "not shown" in his Projections row', () => { const ks = X.keptOfRec(Z.rec), h = txt(X.keptHtml(ks)), pr = txt(X.playerPropsHtml({ player: 'Moe Mate', team: 'HOM', stats: [] }, Z.rec.pred, Z.rec)); return [ks.length >= 1 && /Assists Over 5\.5/.test(h) && /earlier line \(pre-game 66%\), not kept by this reading/.test(pr) && !/not shown|coin flip/.test(pr), [h, pr]]; });
T('1l kept again by a third reading: still the first reading\'s line and number', () => { const Z3 = landed(Z.rec, {}); /* (Z.rec's shown rows only: a kept prop is carried on through heldOf) */ const list = X.heldOf(Z.rec.pred).map(([t, isProp]) => ({ t, isProp, r: Z.rec, done: null })), p2 = { ...deep(Z.rec.pred), team_picks: [], player_props: [] }; X.carryEarlier(p2, list, Z3.ctx); put(Z.g, Z.box, { pre: pre0, live: Z.rec }); const a3 = p2.player_props.find(t => t.market === 'Assists'); return [a3 && a3.carry.off === 1 && a3.carry.from === 'pre-game' && a3.carry.conf === 66 && a3.carry.at === pre0.at && a3.confidence <= 66 && (a3.reason.match(/Kept from/g) || []).length === 1, [a3?.carry, a3?.reason]]; });
T('1m the panel\'s own lines carried from the reading this one replaces (genCarry): the same mark, the same limit, in no list', () => {
  const gen = { props: [], team: [] }, prev = { ...deep(Z.rec), at: at - 60000, gen: { props: [P('Sam Star', 'Pts + Reb', 'over', 26.5, 31, 72, { gen: 1 })], team: [] } }; X.tagBets({ team_picks: [], player_props: prev.gen.props }, NM, 'nba');
  const out = X.genCarry(gen, prev, { ...Z.ctx, pred: { player_props: [] }, proj: () => ({ projection: 34, range_low: null, range_high: null }), at0: () => 20 }), t = gen.props[0], S = t && X.sorted(gen.props);
  return [out.length === 1 && t.carry.off === 1 && t.confidence <= 72 && !S.show.length && S.kept.length === 1, [t?.confidence, t?.carry]]; });
T('1n (guard) a reading saved before 1.84.18 is drawn and counted as it was: its kept prop has no mark and stays a pick', () => { const old = deep(Z.rec); for (const t of old.pred.player_props) if (t.carry) delete t.carry.off; const S = X.sorted(old.pred.player_props); return [S.show.some(t => t.market === 'Assists') && (!S.kept || !S.kept.length), S.show.map(t => t.market)]; });
T('1o the review is sent the row as before: no new word of the panel\'s', () => { const w = JSON.stringify(X.withRefs(Z.rec.pred)); return [!/"off"/.test(w) && ast.carry.off === 1, (w.match(/"carry":\{[^}]*\}/g) || []).slice(0, 2)]; });

// ---------- 2. R-011
const names = NM, sp = 'nba';
T('2a a prop its own projection doesn\'t back keeps Claude\'s number — main line and safer line —, with nothing written on the pick', () => { const t = P('Sam Star', 'Points', 'over', 25.5, 21, 76, { alt_line: 'Over 23.5', alt_confidence: 84 }), pred = { player_props: [t], team_picks: [] }; X.checkProps(pred); return [t.confidence === 76 && t.alt_confidence === 84 && t.against_own === undefined && t.alt_against_own === undefined, [t.confidence, t.alt_confidence, t.against_own]]; });
T('2b a team count the same', () => { const t = { market: 'Total Corners', pick: 'Over 10.5', team: 'game', counts: 'corners', projection: 9, confidence: 77, reason: 'r', against: 'a' }, pred = { team_picks: [t], player_props: [] }; X.checkTeamStats(pred, 60); return [t.confidence === 77 && t.against_own === undefined, [t.confidence, t.against_own]]; });
T('2c a score pick far above the script\'s own price keeps Claude\'s number', () => { const t = { market: 'Total Points', pick: 'Over 224.5', team: 'game', counts: 'score', confidence: 78 }, pred = { team_picks: [t], player_props: [] }; X.priceCheck(pred, 'nba', () => 44, () => false); return [t.confidence === 78 && !t.cut, [t.confidence, t.cut]]; });
T('2d (guard) soccer\'s goal cap stays (88), and a safer line the script made itself is still held to its own price', () => { const a = { market: 'Total Goals', pick: 'Over 1.5', team: 'game', counts: 'score', confidence: 95 }, b = { market: 'Total Goals', pick: 'Under 2.5', team: 'game', counts: 'score', confidence: 64, alt_pick: 'Under 3.5', alt_confidence: 90, alt_auto: true }, pred = { team_picks: [a, b], player_props: [] }; X.priceCheck(pred, 'soccer', (t, p, alt) => (t === a ? 93 : alt ? 71 : 60), t => t === a); return [a.confidence === 88 && a.cut.why === 'goal' && b.alt_confidence === 71 && b.alt_cut.why === 'price', [a.confidence, b.alt_confidence]]; });
T('2e the check is recorded beside the reading: the script\'s own price, the distance in spreads, the mark — not in pred', () => {
  const t = P('Sam Star', 'Points', 'over', 25.5, 21, 76), u = P('Sam Star', 'Points', 'under', 27.5, 21, 74), pred = { player_props: [t, u], team_picks: [] }; X.checkProps(pred); const o = X.ownKeep(pred, (x, isP, alt) => X.supportOf(x, isP, alt, { sport: 'nba', pred, names }, null, null), 'nba'), [a, b] = o.P;
  return [o.v === 1 && a[0] < 20 && a[1] < -1 && a[4] === 1 && b[0] > 90 && b[1] > 1 && b[4] === 0 && !JSON.stringify(pred).includes('own'), o]; });
T('2f a line its own projection is plainly on the other side of says so on its card, in a few words; one it backs says nothing', () => {
  const t = P('Sam Star', 'Points', 'over', 25.5, 21, 76), u = P('Sam Star', 'Points', 'under', 27.5, 21, 74), rec = { ...deep(Z.rec), own: { v: 1, T: [], P: [] } }; rec.pred.player_props = [t, u]; put(Z.g, Z.box, { pre: rec }); X.cur.data = rec; const a = txt(X.propRow(t)), b = txt(X.propRow(u)); put(Z.g, Z.box, { pre: pre0, live: Z.rec });
  return [/Projects 21 — on the other side of this line/.test(a) && !/other side/.test(b) && !/Lowered from/.test(a), a.slice(a.indexOf('Why'), a.indexOf('Why') + 120)]; });
T('2g (guard) a reading saved before: its card still says what the script did then, and nothing new', () => { const t = P('Sam Star', 'Points', 'over', 25.5, 21, 53, { against_own: 76 }), rec = deep(Z.rec); rec.pred.player_props = [t]; put(Z.g, Z.box, { pre: rec }); X.cur.data = rec; const a = txt(X.propRow(t)); put(Z.g, Z.box, { pre: pre0, live: Z.rec }); return [/Lowered from 76% — Claude priced it against its own projection/.test(a) && !/on the other side/.test(a), a.slice(a.indexOf('Why'), a.indexOf('Why') + 90)]; });
T('2h in play the step after it (1.49, the live maths) holds the lines it held before and none the check used to lower', () => {
  const go = c => { const t = P('Sam Star', 'Points', 'over', 25.5, 21, c), rec = { ...deep(Z.rec), pred: { ...deep(Z.rec.pred), player_props: [t] } }; X.checkProps(rec.pred); X.liveProps(rec.pred, rec, Z.g, Z.box); return [t.confidence, t.cut?.why]; }, live = Math.round(100 * X.trackPick(P('Sam Star', 'Points', 'over', 25.5, 21, 76), true, Z.rec, Z.g, Z.box).p);
  return [go(76)[0] === 76 && live < 45, [go(76), `the live maths ${live}`]]; });

// ---------- 3. the pack
const G1 = (picks, o = {}) => ({ at: at + 9e6, picks, shown: { bar: 60, wins: 1, losses: 1 }, final: { away: 108, home: 111 }, ...o });
const mkRec = (id, slot, o) => [`pred:nba:${id}${slot}`, { start: '2026-12-24T01:00:00Z', model: 'claude-sonnet-5-5', ...o }];
const liveRec = deep(Z.rec); liveRec.saver = 1; liveRec.pred.pmodel = 'claude-haiku-5-5';
if (X.ownKeep) { put(Z.g, Z.box, { pre: pre0, live: Z.rec }); liveRec.own = deep(X.ownKeep(Z.rec.pred, (t, p, a) => X.supportOf(t, p, a, Z.rec, Z.g, Z.box), 'nba')); liveRec.prev = deep(X.prevKeep([{ slot: 'pre', rec: pre0 }], (t, p, r) => X.trackPick(t, p, r, Z.g, Z.box))); }
const iOf = (r, t) => r.pred.player_props.findIndex(x => x.market === t.market && x.player === t.player) + 1;
liveRec.graded = G1([{ ref: 'T1', type: 'team', result: 'win', confidence: 88 }, { ref: `P${iOf(liveRec, reb)}`, type: 'prop', result: 'win', confidence: 78 }, { ref: `P${iOf(liveRec, ast)}`, type: 'prop', result: 'loss', confidence: 60 }]);
const preRec = deep(pre0); preRec.graded = G1([{ ref: 'T1', type: 'team', result: 'win', confidence: 88 }, { ref: 'P1', type: 'prop', result: 'loss', confidence: 74 }, { ref: 'P2', type: 'prop', result: 'win', confidence: 70 }, { ref: 'P3', type: 'prop', result: 'loss', confidence: 66 }]);
const rL = X.btRow(...mkRec(9001, ':live', liveRec)), rP = X.btRow(...mkRec(9001, '', preRec));
T('3a a pick\'s row is as it always was; beside it, in the same order: its key, the script\'s own price, the distance, the mark', () => { const i = rL.p.findIndex(p => p[0] === `P${iOf(liveRec, reb)}`), x = rL.x[i]; return [rL.x.length === rL.p.length && rL.p[i].length === 8 && /^[0-9a-z]{4,7}$/.test(x[0]) && x[1] > 50 && x[2] > 0 && x[3] === 0, [rL.p[i], x]]; });
T('3b the kept prop is there, flagged as carried and not shown: what comes of such lines can still be counted', () => { const p = rL.p.find(q => q[0] === `P${iOf(liveRec, ast)}`); return [p[7] === 'c' && p[6] === 0, p]; });
T('3c the reading\'s saver and picks model; what the tracker said of each earlier line as it landed — the same keys as the earlier reading\'s own', () => { const keys = new Set(rP.x.map(x => x && x[0])); return [rL.sv === 1 && rL.pm === 'claude-haiku-5-5' && rP.sv === 0 && rL.prev.length === 4 && rL.prev.every(q => keys.has(q[0]) && q[1] === 0 && q[2] >= 60 && q[3] >= 0 && q[3] <= 100 && q[4] >= 0 && q[4] <= 100), rL.prev]; });
T('3d a reading saved before 1.84.18 gets its key, price and distance worked out, with no mark', () => { const i = rP.p.findIndex(p => p[0] === 'P1'), x = rP.x[i]; return [x[0] && x[1] > 60 && x[2] > 0.5 && x[3] === null && !rP.prev, x]; });
T('3e (guard) numbers only: no name, no word, no line', () => { const w = JSON.stringify([rL, rP]); return [!/Star|Mate|AWY|HOM|Over|Under|Points|Assists|21\.5|248\.5|reason/.test(w), w.length]; });
T('3f tools/backtest.js: an older pack prints what it always printed, a new one adds its part 9', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rp-v200-')), rows = Array.from({ length: 12 }, (_, i) => [{ ...rP, k: `nba:${9100 + i}` }, { ...rL, k: `nba:${9100 + i}:live` }]).flat(), run = f => execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'backtest.js'), f], { encoding: 'utf8' });
  try { const fN = path.join(dir, 'n.json'), fO = path.join(dir, 'o.json'); fs.writeFileSync(fN, JSON.stringify({ realPredictorBacktest: 1, fields: 2, n: rows.length, rows })); fs.writeFileSync(fO, JSON.stringify({ realPredictorBacktest: 1, n: rows.length, rows: rows.map(({ x, sv: s, pm, prev, ...r }) => r) }));
    const n = run(fN), o = run(fO), head = s => s.split('\n9. ')[0].trim(); return [head(n) === o.split('\n10. ')[0].trim() /* (1.84.33: part 10, the three numbers, on both) */ && !/\n9\. /.test(o) && /9\. WHAT A PACK OF 1\.84\.18 ADDS \(24 readings\)/.test(n) && /earlier props kept grey +12 picks/.test(n) && /the tracker +\d+ picks/.test(n) && /with the cost saver/.test(n) && /claude-haiku-5-5/.test(n), n.split('\n9. ')[1]]; } finally { fs.rmSync(dir, { recursive: true, force: true }); } });
done();
