// 1.68.0 (b) — basketball's lines from what the panel already holds (NBA, WNBA, men's and women's college; the readers' ideas #38, #82,
// #108, #109, #126, #127, #141, chosen by the user — "see if u can do the leftover ideas"): who wins the next 5 minutes (winSideRow), a
// cold or hot 1st half on a points card (hbHcHtml, the reading's `hb.hc`), leads into the 4th and overtime (hbHeldHtml / hbOtHtml, `hb.ll`),
// the same spot in each side's own games (hbSpotHtml, GAME FLOW's summaries), who absorbs the minutes of a teammate out (hbWoHtml, `hb.wo`),
// the largest lead, lead changes and ties so far (hbSoFarHtml) and a one-sided game's chance on a starter's Over (hbBlowHtml). The shapes
// are Real's; the teams, players and numbers made up.
//   node tests/v168b_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 1.67.0; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
/** A check whose body may throw (a name the copy lacks): a throw is WRONG, with its message. f → [ok, got]. */
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp((-z * z) / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };

// ── the made-up game: AWY @ HOM, NBA (four 12-minute quarters), as Real's /light and the store send it ──
const GID = 26801, A = 30, H = 18, NM = { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, DT = new Date(Date.now() - 3600e3).toISOString();
const game = (per, mm, ss, a, h, x = {}) => ({ id: GID, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: A, homeTeamId: H,
  awayTeam: { id: A, key: 'AWY', name: 'Aways' }, homeTeam: { id: H, key: 'HOM', name: 'Homes' }, period: per, periodName: String(per), timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h, ...x });
const sched = () => ({ ...game(1, 12, 0, 0, 0), status: 'scheduled', period: 0, periodName: '', dateTime: new Date(Date.now() + 3600e3).toISOString() });
const sv = (min, pts, fg = '3/7', reb = 3, ast = 2) => [{ type: 8, label: 'min', value: min }, { label: 'pts', value: String(pts) }, { label: 'reb', value: String(reb) }, { label: 'ast', value: String(ast) }, { label: 'fg', value: fg }, { label: '3fg', value: '1/3' }, { label: 'fts', value: '1/2' }, { label: 'pf', value: '1' }];
const row = (id, tid, nm, mins, st, pts, fg, x = {}) => ({ id: 9000 + id, sport: 'nba', playerId: id, teamId: tid, position: 'G', started: st ? 1 : 0, minutes: mins, seconds: 0, gameStatus: 'inprogress', dateTime: DT, didNotPlay: false,
  statValues: sv(`${mins}:00`, pts, fg), player: { id, sport: 'nba', teamId: tid, firstName: nm.split(' ')[0], lastName: nm.split(' ')[1] }, team: { id: tid, key: tid === H ? 'HOM' : 'AWY' }, ...x });
const HOM_P = [[1, 'Kai Starr'], [2, 'Lou Moss'], [3, 'Ari Reyes'], [4, 'Bo Lund'], [5, 'Cy Hart'], [6, 'Dex Vale'], [7, 'Eli Cole'], [8, 'Fin Ross']];
const AWY_P = [[11, 'Ike Knox'], [12, 'Jon Webb'], [13, 'Kit Lam'], [14, 'Lev Ng'], [15, 'Max Ott'], [16, 'Ned Pratt'], [17, 'Oz Quin'], [18, 'Pat Rudd']];
const BOX = (m = 17) => [...HOM_P.map((p, i) => row(p[0], H, p[1], i < 5 ? m : 8, i < 5, 8)), ...AWY_P.map((p, i) => row(p[0], A, p[1], i < 5 ? m : 8, i < 5, 8))];
const PERIODS = (...q) => [1, 2, 3, 4].map(k => ({ sequence: k, label: ['1st', '2nd', '3rd', '4th'][k - 1], awayTeamScore: q[k - 1] ? q[k - 1][0] : null, homeTeamScore: q[k - 1] ? q[k - 1][1] : null }));
const PP = (player, market, pick, line, c = 70) => ({ player, market, pick, line, confidence: c, projection: line + 2, range_low: line - 8, range_high: line + 8, reason: 'r' });
const MINP = (player, min) => ({ player, stats: [{ stat: 'MIN', value: String(min) }, { stat: 'PTS', value: '20' }] });
const rec0 = (x = {}, pp = { away: 112, home: 116 }) => ({ at: Date.now() - 2 * 3600e3, ver: 'test', kind: 'pre', sport: 'nba', label: 'AWY @ HOM', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 's', winner: { team: 'HOM', win_probability: 60, projected_score: `AWY ${pp.away} - HOM ${pp.home}` }, projected_points: pp,
    team_picks: [{ market: 'Total Points', pick: 'Over 220.5', team: 'game', counts: 'score', confidence: 62, reason: 'r', against: 'a' }],
    player_props: [PP('Kai Starr', 'Points', 'over', 21.5)], player_projections: [MINP('Kai Starr', 34), MINP('Dex Vale', 14)], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] }, ...x });
const NAMES = ['cur', 'view', 'settings', 'winHtml', 'winLoad', 'winPastRows', 'winRecTxt', 'winTally', 'winSideRow', 'winSideTxt', 'liveBase', 'learnedSd', 'hcSee', 'llSee', 'woSee', 'hbKeep', 'hbRec', 'hbHcHtml', 'hbWoHtml',
  'hbBlowHtml', 'hbSoFarHtml', 'hbSpotHtml', 'hbHeldHtml', 'hbOtHtml', 'hbPropHtml', 'hbSpreadHtml', 'hbTotHtml', 'ladSpread', 'ladTot', 'propRow', 'frSee', 'liveFr', 'ndRows', 'slimOld', 'store'];
const timers = [];
const mk = (store = {}) => load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: true, open: true }, ...store }, { setTimeout: f => { timers.push(f); return timers.length; } });
const flush = () => { for (let i = 0; i < 2000 && timers.length; i++) { const f = timers.shift(); try { f(); } catch { /* a slice's own guard */ } } };
const setGame = (S, g, x = {}) => { Object.assign(S.cur, { sport: 'nba', key: `nba:${GID}`, gameId: GID, watch: { sport: 'nba', id: GID }, game: g, gameAt: Date.now(), liveBox: BOX(), livePeriods: null, liveTeamBox: null, liveInjuries: [], boxAt: Date.now(), phase: 'done', ...x }); };
const put = (S, rec, slot = 'pre') => { S.cur.preds = { pre: null, live: null, half: null, live2: null, [slot]: rec }; S.cur.data = rec; };

// ── 1. who wins the next 5 minutes (winSideRow): each side's points from the tracker's own rests, followed to its end ─────────────────
{
  const S = mk(); timers.length = 0;
  const rec = rec0(); put(S, rec);
  setGame(S, game(2, 8, 0, 40, 44)); // (Q2 8:00 left: 32:00 of regulation — the window runs to Q2 3:00)
  let h1 = ''; try { h1 = S.winHtml(rec); } catch (e) { h1 = `threw ${e.message}`; }
  const L = (() => { try { return S.liveBase(rec, S.cur.game); } catch { return null; } })(), ma = L ? (L.ra * 300) / L.secs : NaN, mh = L ? (L.rh * 300) / L.secs : NaN;
  const p = 1 - phi((0.5 - (mh - ma)) / Math.sqrt(1.6 * (ma + mh)));
  T('1. the time windows add "Next 5 minutes · Q2 8:00–3:00 · HOM wins the stretch (about HOM 11.x – AWY 10.x)" from the tracker\'s own rests', () => { const t = txt(h1); return [new RegExp(`Next 5 minutes · Q2 8:00–3:00 · HOM wins the stretch \\(about HOM ${mh.toFixed(1)} – AWY ${ma.toFixed(1)}\\) ${Math.round(p * 100)}%`).test(t), `${t} | expected ${mh.toFixed(1)} / ${ma.toFixed(1)} ${Math.round(p * 100)}%`]; });
  const st0 = S.store[`winl:nba:${GID}`] || { w: [] };
  T('…kept with the game\'s windows: the points window first as before, the side window beside it (the side expected to score more named at its start)', () => { const w = st0.w; return [w.length === 2 && w[0].k === 'pts' && w[1].k === 'side' && w[1].f === 'h' && w[1].fk === 'HOM' && w[1].ok === 'AWY' && w[1].v0.join() === '40,44' && w[1].w === 300 && w[1].p0 === Math.round(p * 100), JSON.stringify(w)]; });
  T('…its chance names the other side and the level in its title', () => [/title="AWY \d+% · level \d+% — the stretch's own points/.test(h1), h1.slice(0, 900)]);
  setGame(S, game(2, 5, 30, 44, 50));
  const h2 = (() => { try { return txt(S.winHtml(rec)); } catch (e) { return `threw ${e.message}`; } })();
  T('…under way: "These 5 minutes … HOM wins the stretch (about … · 6-4 so far)" — the favourite\'s count first', () => [/These 5 minutes · Q2 8:00–3:00 · HOM wins the stretch \(about HOM [\d.]+ – AWY [\d.]+ · 6-4 so far\) \d+%/.test(h2), h2]);
  setGame(S, game(2, 3, 10, 46, 52)); try { S.winHtml(rec); } catch { /* the check below says it */ }
  setGame(S, game(2, 2, 50, 46, 52));
  const h3 = (() => { try { return txt(S.winHtml(rec)); } catch (e) { return `threw ${e.message}`; } })();
  const st3 = S.store[`winl:nba:${GID}`] || { w: [] }, w1 = st3.w.find(x => x.k === 'side' && x.done);
  T('…ended, seen inside it to its last seconds and no score since: "✓ Q2 8:00–3:00: HOM won the stretch 8-6"', () => [/✓ Q2 8:00–3:00: HOM won the stretch 8-6/.test(h3) && w1 && w1.done === 'yes' && w1.c.join() === '8,6', h3]);
  T('…never given to the second learner (display only): no l2 mark on it', () => [w1 && w1.l2 === undefined && !Object.keys(S.store).some(k => /^l2/.test(k)), w1 && JSON.stringify(w1)]);
  T('…and the next stretch starts from now', () => { const w = st3.w.filter(x => x.k === 'side' && !x.done); return [w.length === 1 && w[0].v0.join() === '46,52' && /Next 5 minutes · Q2 2:50–Q3 9:50 · HOM wins the stretch/.test(h3), JSON.stringify(w)]; });
  setGame(S, game(3, 9, 0, 60, 58)); // (back after the window's end with the score moved: whether HOM won it can't be told)
  const h4 = (() => { try { return txt(S.winHtml(rec)); } catch (e) { return `threw ${e.message}`; } })(), st4 = S.store[`winl:nba:${GID}`] || { w: [] };
  T('…a score first seen after its end says nothing (unseen) — never a ✓ or ✗', () => [st4.w.some(x => x.k === 'side' && x.done === 'unseen') && !/Q2 2:50–Q3 9:50: HOM/.test(h4), h4]);
  T('…the game\'s record counts them as "stretches", apart from the points', () => {
    const W = (k, done, p0) => ({ k, done, p0, s0: 1000, w: 300, ...(k === 'pts' ? { th: 20 } : { fk: 'HOM', c: done === 'yes' ? [9, 7] : [5, 8] }) });
    const s = { w: [W('pts', 'yes', 55), W('pts', 'no', 52), W('pts', 'yes', 60), W('side', 'yes', 58), W('side', 'no', 62), W('side', 'yes', 60)] }, t = txt(S.winRecTxt(s));
    return [/points: 2 of 3 came in · they said 56% on average at their start; stretches: 2 of 3 came in · they said 60% on average at their start/.test(t), t]; });
  T('…and "HOM didn\'t win the stretch (5-8)" for one it lost', () => { const t = S.winSideTxt({ k: 'side', done: 'no', fk: 'HOM', c: [5, 8] }); return [t === "HOM didn't win the stretch (5-8)", t]; });
  const S2 = mk(); put(S2, rec);
  setGame(S2, game(4, 0, 50, 100, 104));
  T('(guard) …never started in the last minute of regulation', () => { const h = txt(S2.winHtml(rec)); return [!/wins the stretch/.test(h), h]; });
  setGame(S2, game(5, 3, 0, 108, 108));
  T('(guard) …nor in overtime', () => { const h = txt(S2.winHtml(rec)); return [!/wins the stretch/.test(h) && !(S2.store[`winl:nba:${GID}`] || { w: [] }).w.some(x => x.k === 'side'), h]; });
  T('(guard) another sport\'s windows have none: the NHL\'s, soccer\'s', () => { const r = S2.winSideRow(rec, game(2, 8, 0, 1, 1), 'nhl', { w: 600, unit: '10 minutes', ev: [] }, { w: [] }, false); return [r === '', r]; });
}

// ── 2. a cold or hot 1st half on a points card (hcSee → `hb.hc` → hbHcHtml) ─────────────────────────────────────────────────────────
{
  const S = mk();
  const ph = new Map([['1', [['h', 8, 3, 7, 7, 3, 6], ['h', 1, 0, 6, 9, 4, 8], ['h', 9, 4, 8, 6, 2, 6], ['h', 2, 1, 5, 8, 3, 7], ['h', 7, 3, 6, 6, 2, 5], ['h', 10, 4, 9, 5, 2, 6]]],
    ['2', [['h', 12, 6, 8, 3, 1, 4], ['h', 4, 2, 6, 7, 3, 6], ['h', 10, 5, 7, 5, 2, 5], ['h', 5, 2, 5, 8, 3, 6], ['h', 6, 3, 6, 7, 3, 6]]], ['9', [['h', 4, 2, 4, 4, 2, 4], ['h', 5, 2, 5, 3, 1, 4]]]]);
  const d = {}; try { S.hcSee(d, ph); } catch { /* the check says it */ }
  T('2. HOT & COLD STARTS\' halves kept by player: usual 1st half, games, cold halves and his 2nd half after them / in the others, hot the same', () => { const o = d.hbHc || {}; return [JSON.stringify(o['1']) === JSON.stringify([6.2, 6, 2, 8.5, 6, 0, null, null]) && JSON.stringify(o['2']) === JSON.stringify([7.4, 5, 0, null, null, 2, 4, 7.3]) && !o['9'], JSON.stringify(o)]; });
  const rec = rec0({ hb: { v: 1, hc: { 1: [7.1, 12, 5, 8.2, 6.9, 0, null, null], 2: [6.4, 12, 0, null, null, 3, 4, 6.5] } } }); put(S, rec);
  const snap = [row(1, H, 'Kai Starr', 17, true, 2, '1/7'), row(2, H, 'Lou Moss', 16, true, 14, '6/8'), row(3, H, 'Ari Reyes', 15, true, 6), row(11, A, 'Ike Knox', 17, true, 9), row(12, A, 'Jon Webb', 16, true, 7)].map(b => ({ playerId: b.playerId, teamId: b.teamId, player: { firstName: b.player.firstName, lastName: b.player.lastName }, statValues: b.statValues }));
  S.store.pbox = { [`nba:${GID}`]: { at: Date.now(), n: { 2: snap } } };
  setGame(S, game(2, 0, 0, 50, 52, { periodName: 'Half' }));
  const card = (t, R = rec) => { try { return txt(S.hbHcHtml(t, R, S.cur.game, 'nba')); } catch (e) { return `threw ${e.message}`; } };
  T('…at the break, his 1st half from the box the panel kept then: "Cold at the break: 2 in the 1st half (usual 7.1) — in his 5 cold halves he scored 8.2 after (his other 2nd halves 6.9)"', () => { const s = card(PP('Kai Starr', 'Points', 'over', 21.5)); return [s === 'Cold at the break: 2 in the 1st half (usual 7.1) — in his 5 cold halves he scored 8.2 after (his other 2nd halves 6.9)', s]; });
  T('…a hot one: "Hot at the break: 14 on 6/8 in the 1st half — in his 3 hot halves he scored 4.0 after (his other 2nd halves 6.5)"', () => { const s = card(PP('Lou Moss', '2nd Half Points', 'under', 8.5)); return [s === 'Hot at the break: 14 on 6/8 in the 1st half — in his 3 hot halves he scored 4.0 after (his other 2nd halves 6.5)', s]; });
  T('…on the prop card itself (propRow)', () => { let h = ''; try { h = txt(S.propRow(PP('Kai Starr', 'Points', 'over', 21.5))); } catch (e) { h = `threw ${e.message}`; } return [/Cold at the break: 2 in the 1st half \(usual 7\.1\)/.test(h), h.slice(0, 700)]; });
  T('…never on a rebounds card, a 1st-half points card, or a player with no row kept', () => { const a = card(PP('Kai Starr', 'Rebounds', 'over', 5.5)), b = card(PP('Kai Starr', '1st Half Points', 'over', 9.5)), c = card(PP('Ari Reyes', 'Points', 'over', 12.5)); return [a === '' && b === '' && c === '', JSON.stringify([a, b, c])]; });
  setGame(S, game(3, 4, 0, 70, 72));
  T('…still said through the 3rd', () => [/^Cold at the break/.test(card(PP('Kai Starr', 'Points', 'over', 21.5))), card(PP('Kai Starr', 'Points', 'over', 21.5))]);
  setGame(S, game(4, 10, 0, 80, 82));
  T('…gone in the 4th (men\'s college: the last 10 minutes)', () => { const s = card(PP('Kai Starr', 'Points', 'over', 21.5)); return [s === '', s]; });
  setGame(S, game(2, 6, 0, 30, 34));
  T('…nothing before the break (the 1st half isn\'t whole)', () => { const s = card(PP('Kai Starr', 'Points', 'over', 21.5)); return [s === '', s]; });
  const S2 = mk(); put(S2, rec); setGame(S2, game(2, 0, 0, 50, 52, { periodName: 'Half' }));
  T('…nothing when the panel kept no box at the break (never a box of another moment)', () => { let s = ''; try { s = S2.hbHcHtml(PP('Kai Starr', 'Points', 'over', 21.5), rec, S2.cur.game, 'nba'); } catch (e) { s = `threw ${e.message}`; } return [s === '', s]; });
}

// ── 3. leads into the 4th and overtime (llSee → `hb.ll` → hbHeldHtml on the Spread tile, hbOtHtml on the Total tile) ──────────────────
{
  const S = mk();
  const sm = () => ({}), R = (mQ, fin, me = 1, mR = null) => ({ sm: sm(), mQ, fin, me, mR: mR == null ? fin[me] - fin[1 - me] : mR });
  const shared = R(12, [100, 110]);
  const d = {}; try { S.llSee(d, [shared, shared, R(-11, [104, 96]), R(12, [101, 99]), R(0, [110, 104], 1, 0), R(3, [99, 103])], [R(12, [100, 110]), R(-4, [100, 100], 1, 0)], 10.94, () => false); } catch { /* the check says it */ }
  T('3. LATE LEADS & OVERTIME\'s games kept by the margin into the 4th: [games, the side ahead then won, overtime] — one row a game', () => { const o = d.hbLl || {}; return [o.s && JSON.stringify(o.s[3]) === '[3,2,0]' && JSON.stringify(o.s[0]) === '[1,0,1]' && JSON.stringify(o.s[1]) === '[1,1,0]' && JSON.stringify(o.l[1]) === '[1,0,1]' && o.o === 10.9, JSON.stringify(o)]; });
  const ll = { s: [[6, 0, 1], [11, 6, 2], [9, 7, 0], [17, 15, 1], [4, 4, 0], [3, 3, 0]], l: [[80, 0, 14], [402, 250, 28], [600, 480, 9], [312, 284, 3], [150, 146, 0], [90, 89, 0]], o: 10.9 };
  const rec = rec0({ hb: { v: 1, ll } }); put(S, rec);
  setGame(S, game(4, 8, 0, 80, 92), { livePeriods: PERIODS([25, 28], [24, 26], [21, 28], [10, 10]) });
  const sp = () => { try { const x = S.ladSpread(rec); return x ? txt(x.html) : 'null'; } catch (e) { return `threw ${e.message}`; } }, tot = () => { try { const x = S.ladTot(rec); return x ? txt(x.html) : 'null'; } catch (e) { return `threw ${e.message}`; } };
  T('…the Spread tile in the 4th: "HOM led by 12 into the 4th — leads of 10–14 then held in 15 of these sides\' 17 games · the league\'s 91% (312)"', () => { const t = sp(); return [/HOM led by 12 into the 4th — leads of 10–14 then held in 15 of these sides' 17 games · the league's 91% \(312\)/.test(t), t]; });
  T('(guard) …no overtime line on the Total tile for a 12-point game', () => { const t = tot(); return [!/went to overtime/.test(t) && t !== 'null', t]; });
  setGame(S, game(4, 6, 0, 85, 88), { livePeriods: PERIODS([25, 26], [27, 26], [26, 28], [7, 8]) });
  T('…the Total tile in a close one: "HOM by 2 into the 4th — games 1–4 then went to overtime in 2 of these sides\' 11 · the league\'s 7% (402) — an overtime adds ~10.9 points"', () => { const t = tot(); return [/HOM by 2 into the 4th — games 1–4 then went to overtime in 2 of these sides' 11 · the league's 7% \(402\) — an overtime adds ~10\.9 points/.test(t), t]; });
  setGame(S, game(3, 0, 0, 78, 80, { periodName: 'End 3rd' }), { livePeriods: PERIODS([25, 26], [27, 26], [26, 28], null) });
  T('…at the 3rd\'s end the score now is the margin going in', () => { const t = tot(); return [/HOM by 2 into the 4th — games 1–4 then went to overtime/.test(t), t]; });
  setGame(S, game(3, 5, 0, 60, 70), { livePeriods: PERIODS([25, 28], [24, 26], [11, 16], null) });
  T('(guard) …nothing before the 4th', () => { const a = sp(), b = tot(); return [!/into the 4th/.test(a + b), a + ' | ' + b]; });
  setGame(S, game(4, 8, 0, 80, 92), { livePeriods: PERIODS([25, 28], [24, 26], [21, 28], [10, 10]) });
  const recThin = rec0({ hb: { v: 1, ll: { s: [[1, 0, 0], [1, 0, 0], [1, 0, 0], [3, 3, 0], [0, 0, 0], [0, 0, 0]], l: [[2, 0, 0], [2, 0, 0], [2, 0, 0], [10, 9, 0], [0, 0, 0], [0, 0, 0]] } } }); put(S, recThin);
  T('(guard) …nothing from too few games (these sides 5, the league 15)', () => { const t = sp(); return [!/into the 4th/.test(t), t]; });
  // men's college: two halves — the margin with 10 minutes left from Real's minute frames
  const SC = mk(), gC = { ...game(2, 6, 0, 52, 61), sport: 'ncaam' }, recC = { ...rec0({ hb: { v: 1, ll } }), sport: 'ncaam' };
  put(SC, recC); setGame(SC, gC, { sport: 'ncaam', key: `ncaam:${GID}`, watch: { sport: 'ncaam', id: GID } });
  const fr = Array.from({ length: 35 }, (_, i) => ({ x: (i / 40).toFixed(3), awayScore: Math.round(i * 1.4), homeScore: Math.round(i * 1.4) + (i >= 30 ? 12 : Math.floor(i / 3)) }));
  try { SC.frSee(GID, { stats: { differential: { scrubFrames: fr } } }); } catch { /* the check says it */ }
  T('…men\'s college: "HOM led by 12 with 10 minutes left — …" from Real\'s frames at 30:00', () => { let t = ''; try { t = txt(SC.hbHeldHtml(recC, SC.cur.game, 'ncaam', 'AWY', 'HOM')); } catch (e) { t = `threw ${e.message}`; } return [/^HOM led by 12 with 10 minutes left — leads of 10–14 then held in 15 of these sides' 17 games · the league's 91% \(312\)$/.test(t), t]; });
}

// ── 4. the same spot in each side's own last games (hbSpotHtml over GAME FLOW's summaries — ndRows, read off the draw) ─────────────────
{
  // each sixteenth 5 points a side, the home side's margin d at the 10th (it grows to d by then), e more by the end of regulation (spread
  // over the last six sixteenths, so the score only climbs — GAME FLOW's own rule: wholeTl)
  const sumOf = (a, h, t, d, e) => { const tl = Array.from({ length: 17 }, (_, k) => [5 * k, 5 * k + Math.round((d * Math.min(k, 10)) / 10) + Math.round((e * Math.max(0, k - 10)) / 6)]); return { a, h, t: new Date(t).toISOString(), lab: ['Q1', 'Q2', 'Q3', 'Q4'], cum: [[0, 0], tl[4], tl[8], tl[12], tl[16]], fin: tl[16], mo: [], first: null, maxA: 0, maxH: 0, ev: [], tl, ms: [], xNow: 1, run10: null, fv: 1 }; };
  const st = {}, idx = [], putS = (id, v) => { st[`flow2:nba:${id}`] = JSON.stringify(v); idx.push([`flow2:nba:${id}`, 100]); };
  // HOM (home, 18) in 20 games: up 5–11 at the 10th in 8 of them — ahead at the end in 6, level in 1, behind in 1; the rest up 20 or down
  const HOMd = [[8, 4], [6, 2], [10, -3], [5, 1], [11, 6], [7, 0], [9, -12], [6, -6], [20, 0], [-4, 0], [-8, 2], [15, 1], [0, 0], [-1, 3], [2, 2], [25, 1], [-20, 4], [3, 0], [1, 1], [18, -2]];
  HOMd.forEach(([dd, e], j) => putS(7000 + j, sumOf(900 + j, H, Date.now() - (j + 2) * 864e5, dd, e)));
  // AWY (away in each of these, 30): its margin is −(home's) — down 5–11 at the 10th in 6 of them, ahead at the end in 1
  const AWYd = [[8, 4], [6, 2], [10, -12], [5, 1], [11, 6], [7, 3], [-3, 0], [-15, 0], [2, 2], [0, 0]];
  AWYd.forEach(([dd, e], j) => putS(8000 + j, sumOf(A, 950 + j, Date.now() - (j + 2) * 864e5, dd, e)));
  st.flowidx2 = JSON.stringify(idx);
  const S = mk(st); timers.length = 0;
  const rec = rec0(); put(S, rec);
  setGame(S, game(3, 6, 0, 50, 58)); // (30:00 of 48 played: the 10th sixteenth exactly; HOM up 8)
  const h0 = (() => { try { const x = S.ladSpread(rec); return x ? txt(x.html) : 'null'; } catch (e) { return `threw ${e.message}`; } })();
  T('4. the first draw reads the sides\' past games off the draw (a timer\'s turn) and says nothing yet', () => [timers.length >= 1 && !/Same spot/.test(h0), `${timers.length} ${h0.slice(0, 200)}`]);
  flush();
  const h1 = (() => { try { const x = S.ladSpread(rec); return x ? txt(x.html) : 'null'; } catch (e) { return `threw ${e.message}`; } })();
  T('…then the Spread tile: "Same spot (HOM up 5–11 here): HOM in 8 of its last 20 — ahead at the end of regulation in 6, level in 1 · AWY down 5–11 in 6 of its last 10 — ahead at the end of regulation in 1"', () => [/Same spot \(HOM up 5–11 here\): HOM in 8 of its last 20 — ahead at the end of regulation in 6, level in 1 · AWY down 5–11 in 6 of its last 10 — ahead at the end of regulation in 1 · from here: median 62 more points \(these 14\)/.test(h1), h1]);
  T('…its title says what it is counted from, and that no chance reads it', () => { let h = ''; try { h = S.hbSpotHtml(S.cur.game, 'nba', 'AWY', 'HOM'); } catch (e) { h = `threw ${e.message}`; } return [/title="Each side's own last games \(GAME FLOW, minute by minute\)[^"]*Display only: no chance reads it\."/.test(h), h.slice(0, 300)]; });
  setGame(S, game(1, 10, 0, 4, 6));
  T('…nothing in the first tenth of the game', () => { let h = ''; try { h = S.hbSpotHtml(S.cur.game, 'nba', 'AWY', 'HOM'); } catch (e) { h = `threw ${e.message}`; } return [h === '', h]; });
  setGame(S, game(3, 6, 0, 58, 58));
  T('…level: "Same spot (level within 1 here): HOM in 3 of its last 20 — …" — AWY\'s one level game not said (3 at least), nor in the median (4 games at least, of the sides said)', () => { let h = ''; try { h = txt(S.hbSpotHtml(S.cur.game, 'nba', 'AWY', 'HOM')); } catch (e) { h = `threw ${e.message}`; } return [h === 'Same spot (level within 1 here): HOM in 3 of its last 20 — ahead at the end of regulation in 2, level in 1', h]; });
}

// ── 5. who absorbs the minutes of a teammate out (woSee → `hb.wo` → hbWoHtml) ─────────────────────────────────────────────────────────
{
  const S = mk();
  const ids = [1, 2, 3, 4, 5, 6, 7, 8], playedIn = {}, stat = {}, weight = { 1: 30, 4: 20, 2: 10, 3: 1 }, names = { 1: 'Kai Starr', 4: 'Bo Lund', 2: 'Lou Moss', 3: 'Ari Reyes' };
  for (const id of ids) { playedIn[id] = new Set([1, 2, 3]); if (id <= 5) playedIn[id].add(4); }
  for (const pid of [1, 2, 3, 4]) { stat[pid] = {}; for (const id of ids) stat[pid][id] = { min: pid === 1 ? (id <= 5 ? 26 : 32) : 20, pts: pid === 1 ? (id <= 5 ? 20 : 24) : 10, reb: 5, ast: 3, '3fg': 2 }; }
  const d = {}; try { S.woSee(d, H, ids, playedIn, stat, weight, names, [{ id: 4, name: 'Bo Lund' }]); } catch { /* the check says it */ }
  T('5. WITH / WITHOUT\'s games kept: a player who missed 3+ and played 3+, each teammate with 3+ games and 40+ minutes each way, with him and without', () => { const o = d.hbWo && d.hbWo[String(H)]; const kai = o && o[0] && o[0][2].find(x => x[0] === 'Kai Starr'); return [o && o.length === 1 && o[0][0] === 'Bo Lund' && o[0][1] === 3 && JSON.stringify(kai) === JSON.stringify(['Kai Starr', 5, 130, 100, 25, 15, 10, 3, 96, 72, 15, 9, 6]), JSON.stringify(d.hbWo)]; });
  const wo = { [H]: [['Bo Lund', 4, [['Kai Starr', 8, 208, 160, 40, 30, 16, 4, 128, 96, 20, 14, 8]]]] };
  let nAt = Date.now() - 3600e3; const n0 = st => ({ at: (nAt += 1000), n: 16, st: { 4: ['Bo Lund', 'HOM', st] } }); // (each check of the late news its own moment, as two checks are)
  const recO = rec0({ hb: { v: 1, wo }, news0: n0('Out') }); put(S, recO); setGame(S, sched());
  const say = (t, r = recO) => { try { return txt(S.hbWoHtml(t, S.hbRec(r), S.cur.game, 'nba')); } catch (e) { return `threw ${e.message}`; } };
  T('…a points card: "Bo Lund (Out) — in 4 games without him: 32.0 min (with him 26.0) · 0.75 pts a minute (with him 0.77)"', () => { const s = say(PP('Kai Starr', 'Points', 'over', 21.5)); return [s === 'Bo Lund (Out) — in 4 games without him: 32.0 min (with him 26.0) · 0.75 pts a minute (with him 0.77)', s]; });
  T('…PRA a minute on a PRA card', () => { const s = say(PP('Kai Starr', 'Points + Rebounds + Assists', 'over', 31.5)); return [/· 1\.02 PRA a minute \(with him 1\.11\)$/.test(s), s]; });
  T('…on the prop card (propRow)', () => { let h = ''; try { h = txt(S.propRow(PP('Kai Starr', 'Points', 'over', 21.5))); } catch (e) { h = `threw ${e.message}`; } return [/Bo Lund \(Out\) — in 4 games without him: 32\.0 min \(with him 26\.0\)/.test(h), h.slice(0, 700)]; });
  const recQ = rec0({ hb: { v: 1, wo }, news0: n0('Questionable') }); put(S, recQ);
  T('…nothing while he is only questionable', () => { const s = say(PP('Kai Starr', 'Points', 'over', 21.5), recQ); return [s === '', s]; });
  const recD = rec0({ hb: { v: 1, wo }, news0: n0('Doubtful') }); put(S, recD);
  T('…a doubtful one counts (the late news\'s "out" — doubtful included)', () => { const s = say(PP('Kai Starr', 'Points', 'over', 21.5), recD); return [/^Bo Lund \(Doubtful\) — in 4 games/.test(s), s]; });
  put(S, recO); setGame(S, game(2, 6, 0, 30, 34)); // (Real's box has Bo Lund on: he played after all)
  T('…nothing once Real\'s box has him playing', () => { const s = say(PP('Kai Starr', 'Points', 'over', 21.5)); return [s === '', s]; });
  setGame(S, game(2, 6, 0, 30, 34), { liveBox: BOX().filter(b => b.playerId !== 4) });
  T('…and still said in play while he isn\'t in the box', () => { const s = say(PP('Kai Starr', 'Points', 'over', 21.5)); return [/^Bo Lund \(Out\)/.test(s), s]; });
  T('…never on his own card', () => { const s = say(PP('Bo Lund', 'Points', 'over', 11.5)); return [s === '', s]; });
}

// ── 6. the largest lead, lead changes and ties so far (hbSoFarHtml): Real's own counts, the score now, its frames where they cover the game ──
{
  const S = mk(); const rec = rec0(); put(S, rec);
  // 30:00 played (Q3 6:00): a frame a minute from 0, tied at minutes 4 and 11, the lead changing hands 7 times (minutes 2, 3, 6, 8, 9, 10, 12)
  const sc = [[0, 0], [2, 0], [2, 3], [4, 3], [5, 5], [7, 6], [7, 9], [9, 10], [12, 10], [12, 13], [14, 13], [15, 15], [15, 18]];
  const fr = Array.from({ length: 31 }, (_, i) => { const [a0, h0] = sc[Math.min(i, sc.length - 1)]; const add = Math.max(0, i - 12); return { x: (i / 48).toFixed(4), awayScore: a0 + 2 * add, homeScore: h0 + 3 * add }; });
  const last = fr[fr.length - 1]; // (33 – 54: HOM up 21)
  try { S.frSee(GID, { stats: { differential: { scrubFrames: fr } } }); } catch { /* the check says it */ }
  setGame(S, game(3, 6, 0, last.awayScore, last.homeScore, { largestLead: { awayLead: 3, homeLead: 14, awayDisplay: '', homeDisplay: '' }, leadChanges: 9 }));
  const say = () => { try { return txt(S.hbSoFarHtml(S.cur.game, 'nba', 'AWY', 'HOM')); } catch (e) { return `threw ${e.message}`; } };
  T('6. the Spread tile: "So far: largest lead AWY 3 · HOM 21 · 9 lead changes · tied 2+ times" — the score now past Real\'s last read, Real\'s count of lead changes (above the frames\' 7), the frames\' ties as a floor', () => { const s = say(); return [s === 'So far: largest lead AWY 3 · HOM 21 · 9 lead changes · tied 2+ times', s]; });
  T('…drawn on the Spread tile', () => { let t = ''; try { const x = S.ladSpread(rec); t = x ? txt(x.html) : 'null'; } catch (e) { t = `threw ${e.message}`; } return [/So far: largest lead AWY 3 · HOM 21 · 9 lead changes · tied 2\+ times/.test(t), t]; });
  setGame(S, game(3, 6, 0, last.awayScore, last.homeScore));
  T('…the frames alone: their counts are floors — "AWY 2", "7+ lead changes"', () => { const s = say(); return [s === 'So far: largest lead AWY 2 · HOM 21 · 7+ lead changes · tied 2+ times', s]; });
  setGame(S, game(3, 6, 0, last.awayScore, last.homeScore, { largestLead: { awayLead: 3, homeLead: 14 }, leadChanges: 5 }));
  T('…Real\'s count under what its own frames show (a read behind them): the frames\' "7+"', () => { const s = say(); return [s === 'So far: largest lead AWY 3 · HOM 21 · 7+ lead changes · tied 2+ times', s]; });
  const S2 = mk(); put(S2, rec);
  try { S2.frSee(GID, { stats: { differential: { scrubFrames: fr.slice(12) } } }); } catch { /* the check says it */ }
  setGame(S2, game(3, 6, 0, last.awayScore, last.homeScore, { largestLead: { awayLead: 3, homeLead: 14 }, leadChanges: 5 }));
  T('…frames that don\'t cover the game from its start: Real\'s own counts and the score now, no ties', () => { let s = ''; try { s = txt(S2.hbSoFarHtml(S2.cur.game, 'nba', 'AWY', 'HOM')); } catch (e) { s = `threw ${e.message}`; } return [s === 'So far: largest lead AWY 3 · HOM 21 · 5 lead changes', s]; });
  const S3 = mk(); put(S3, rec); setGame(S3, game(3, 6, 0, 40, 44));
  T('…nothing with neither Real\'s counts nor frames (the head already says the lead)', () => { let s = ''; try { s = S3.hbSoFarHtml(S3.cur.game, 'nba', 'AWY', 'HOM'); } catch (e) { s = `threw ${e.message}`; } return [s === '', s]; });
  setGame(S3, game(1, 9, 0, 6, 6, { largestLead: { awayLead: 0, homeLead: 0 }, leadChanges: 0 }));
  T('…"no lead change yet" when Real counts none', () => { let s = ''; try { s = txt(S3.hbSoFarHtml(S3.cur.game, 'nba', 'AWY', 'HOM')); } catch (e) { s = `threw ${e.message}`; } return [s === 'So far: no lead change yet', s]; });
}

// ── 7. a one-sided game's chance on a starter's Over (hbBlowHtml): the reading's own margin at the tracker's spread ─────────────────────
{
  const S = mk();
  const recB = rec0({}, { away: 100, home: 118 }); put(S, recB); setGame(S, sched());
  const s5 = (() => { try { return S.learnedSd('nba', 'mar', 0.5); } catch { return NaN; } })(), sd = (s5 / Math.SQRT1_2) * Math.sqrt(0.75), mu = 0.75 * 18;
  const pB = b => 1 - phi((b - 0.5 - mu) / sd) + phi((-b + 0.5 - mu) / sd), e15 = Math.round(100 * pB(15)), e20 = Math.round(100 * pB(20));
  const say = (t, r = recB) => { try { return txt(S.hbBlowHtml(t, r, S.cur.game, 'nba')); } catch (e) { return `threw ${e.message}`; } };
  T('7. before the game, a starter\'s Over: "One-sided game: N% that a side leads by 15+ after the 3rd (20+: M%) — in a rout the starters sit"', () => { const s = say(PP('Kai Starr', 'Points', 'over', 21.5)); return [s === `One-sided game: ${e15}% that a side leads by 15+ after the 3rd (20+: ${e20}%) — in a rout the starters sit`, `${s} | expected ${e15} / ${e20}`]; });
  T('…on the prop card (propRow)', () => { let h = ''; try { h = txt(S.propRow(PP('Kai Starr', 'Points', 'over', 21.5))); } catch (e) { h = `threw ${e.message}`; } return [h.includes(`One-sided game: ${e15}% that a side leads by 15+ after the 3rd`), h.slice(0, 700)]; });
  T('…never on an Under, a bench player (14 minutes projected) or a 1st-half line', () => { const a = say(PP('Kai Starr', 'Points', 'under', 21.5)), b = say(PP('Dex Vale', 'Points', 'over', 6.5)), c = say(PP('Kai Starr', '1st Half Points', 'over', 10.5)); return [a === '' && b === '' && c === '', JSON.stringify([a, b, c])]; });
  const recC = rec0({}, { away: 112, home: 114 }); put(S, recC);
  T('…nothing for a game read as close (under 25%)', () => { const s = say(PP('Kai Starr', 'Points', 'over', 21.5), recC); return [s === '', s]; });
  put(S, recB); setGame(S, game(2, 6, 0, 40, 58));
  const L = (() => { try { return S.liveBase(recB, S.cur.game); } catch { return null; } })();
  const muL = L ? L.h - L.a + (L.rh - L.ra) * ((L.fNow - 0.25) / L.fNow) : NaN, sdL = L ? (s5 / Math.SQRT1_2) * Math.sqrt(L.fNow - 0.25) : NaN;
  const pL = b => 1 - phi((b - 0.5 - muL) / sdL) + phi((-b + 0.5 - muL) / sdL);
  T('…in play from here, liveBase\'s rests: "From here: N% that a side leads by 15+ after the 3rd (20+: M%) — …"', () => { const s = say(PP('Kai Starr', 'Points', 'over', 21.5)); return [s === `From here: ${Math.round(100 * pL(15))}% that a side leads by 15+ after the 3rd (20+: ${Math.round(100 * pL(20))}%) — in a rout the starters sit`, `${s} | expected ${Math.round(100 * pL(15))}`]; });
  T('…in play only for a starter (Real\'s box)', () => { const s = say(PP('Dex Vale', 'Points', 'over', 6.5)); return [s === '', s]; });
  setGame(S, game(3, 2, 0, 50, 84));
  T('…nothing once the rout\'s own cut is in force (blowRest — the card\'s badge says it)', () => { const s = say(PP('Kai Starr', 'Points', 'over', 21.5)); return [s === '', s]; });
  setGame(S, game(4, 9, 0, 70, 82));
  T('…nothing after the 3rd', () => { const s = say(PP('Kai Starr', 'Points', 'over', 21.5)); return [s === '', s]; });
  const SC = mk(), recN = { ...rec0({}, { away: 60, home: 78 }), sport: 'ncaam' }; put(SC, recN); setGame(SC, { ...sched(), sport: 'ncaam' }, { sport: 'ncaam', key: `ncaam:${GID}` });
  T('…men\'s college says "with 10 minutes left"', () => { let s = ''; try { s = txt(SC.hbBlowHtml(PP('Kai Starr', 'Points', 'over', 21.5), recN, SC.cur.game, 'ncaam')); } catch (e) { s = `threw ${e.message}`; } return [/^One-sided game: \d+% that a side leads by 15\+ with 10 minutes left/.test(s), s]; });
}

// ── 8. what is kept, and where it is drawn ────────────────────────────────────────────────────────────────────────────────────────
{
  const S = mk();
  const d = { hbHc: { 1: [6.2, 6, 2, 8.5, 6, 0, null, null] }, hbLl: { s: [[1, 0, 1]], l: [[1, 0, 1]], o: 10.9 }, hbWo: { 18: [['Bo Lund', 3, [['Kai Starr', 5, 130, 100, 25, 15, 10, 3, 96, 72, 15, 9, 6]]]] } };
  T('8. hbKeep: `hb` = { v: 1, hc, ll, wo } — numbers and names only, small', () => { let o = null; try { o = S.hbKeep(d, 'nba'); } catch (e) { return [false, `threw ${e.message}`]; } return [o && o.v === 1 && o.hc && o.ll && o.wo && JSON.stringify(o).length < 600, JSON.stringify(o)]; });
  T('…none for another sport, none from nothing', () => { let a = 1, b = 1; try { a = S.hbKeep(d, 'nhl'); b = S.hbKeep({}, 'nba'); } catch (e) { return [false, `threw ${e.message}`]; } return [a === null && b === null, JSON.stringify([a, b])]; });
  T('…kept by the save beside college\'s cb, outside pred; let go by slimOld with gen and hk', () => [/if \(HOOPS\.has\(sport\)\) \{ try \{ const hb = hbKeep\(data, sport\); if \(hb\) out\.hb = hb;/.test(SRC) && /delete v\.hk; delete v\.hb;/.test(SRC), 'source']);
  T('…and 1.67.0 (c)\'s sh / sv / rn saved with the reading as bk and fb are (they were set on recNow alone)', () => [/for \(const k of \['sh', 'sv', 'rn'\]\) if \(recNow\[k\]\) out\[k\] = recNow\[k\];/.test(SRC) && SRC.indexOf("for (const k of ['sh', 'sv', 'rn'])") > SRC.indexOf('const out = { at: savedAt'), 'source']);
  T('…the sections keep them as they write their lines: HOT & COLD STARTS (hcSee), LATE LEADS & OVERTIME (llSee), WITH / WITHOUT (woSee)', () => [/try \{ hcSee\(d, qHist\(gs\.map\(x => x\.sm\), 'ph'/.test(SRC) && /try \{ llSee\(d, d\.teamIds\.flatMap\(tid => rowsOf\(tid\)\), poolGet\(\), otPts, isOt\); \}/.test(SRC) && /try \{ woSee\(d, tid, ids, playedIn, stat, weight, names, hurt\); \}/.test(SRC), 'source']);
  T('…drawn on the Spread tile (hbS after Real\'s run, before the late-game lines), the Total tile, the prop card and the Live board', () => [/\$\{run\}\$\{hbS\}\$\{cw\}\$\{fdS\}\$\{body\}/.test(SRC) && /drop = `\$\{hbTotHtml\(rl, g, sp\)\}\$\{drop\}`/.test(SRC) && /\$\{gfCardHtml\(t, true\)\}\$\{hbPropHtml\(t, st, cur\.data\)\}/.test(SRC) && /bbPaHtml\(t, rec\) : ''\}\$\{isProp && !st\?\.done \? hbPropHtml\(t, st, rec\) : ''\}/.test(SRC), 'source']);
  T('…the side window drawn by winHtml after the points window', () => [/const sr = winSideRow\(r, g, sport, S, st, lateNo\); if \(sr\) rows\.push\(sr\);[^\n]*\n\s*if \(JSON\.stringify\(st\.w\) !== was\) winSave/.test(SRC), 'source']);
  // nothing stored or asked by the lines themselves
  const S2 = mk(); const rec = rec0({ hb: { v: 1, ll: { s: [[6, 0, 1], [11, 6, 2], [9, 7, 0], [17, 15, 1], [4, 4, 0], [3, 3, 0]], l: [[80, 0, 14], [402, 250, 28], [600, 480, 9], [312, 284, 3], [150, 146, 0], [90, 89, 0]], o: 10.9 } } }); put(S2, rec);
  setGame(S2, game(4, 8, 0, 80, 92, { largestLead: { awayLead: 2, homeLead: 14 }, leadChanges: 3 }), { livePeriods: PERIODS([25, 28], [24, 26], [21, 28], [10, 10]) });
  const keys0 = Object.keys(S2.store).sort().join(',');
  let h = ''; try { h = S2.hbSpreadHtml(rec, S2.cur.game, 'nba', NM) + S2.hbTotHtml(rec, S2.cur.game, 'nba'); } catch (e) { h = `threw ${e.message}`; }
  T('(guard) the tiles\' lines store nothing and ask Real for nothing (the stand-in fetch would throw)', () => [/So far:/.test(txt(h)) && /HOM led by 12 into the 4th/.test(txt(h)) && Object.keys(S2.store).sort().join(',') === keys0, txt(h)]);
  T('(guard) nothing in a final', () => { setGame(S2, { ...game(4, 0, 0, 100, 110), status: 'closed', isClosed: true }); let x = ''; try { x = S2.hbSpreadHtml(rec, S2.cur.game, 'nba', NM) + S2.hbTotHtml(rec, S2.cur.game, 'nba'); } catch (e) { x = `threw ${e.message}`; } return [x === '', x]; });
}

done();
