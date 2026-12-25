// 1.54 — the line watcher, its main risk over time, the game's chat on a watched line, and the second learner (the user's batch, items 8,
//   11, 22: "a line watcher for team and player props … enter the line I'm looking at so it becomes a real-time watcher with live info on
//   that specific line. If chat is discussing something related to that pick or line, factor that in as a confidence boost"; "a second
//   learner that continuously checks all the extra features for accuracy and adapts/corrects anything that becomes inaccurate"; "on the line
//   watcher, show a tiny sparkline of how the main risk % has moved over the last 10–15 minutes").
//   §1 which lines can be watched, the bar's default, the watched row at your number
//   §2 its chance before the game (the reading's own numbers) and in play (the tracker), settled
//   §3 the chat: eyewitness reports of 2+ people move it, a bet / a prediction / one person never; fading; the second learner's weight
//   §4 the main risk at your number and its line over 15 minutes
//   §5 the panel: ◎ on a card, the bar drawn once, Watch, "Watching · N", ×, another tab's watched lines kept
//   §6 the second learner: its record by bands, its correction, the time windows, the rarely-miss cut, 📈
//   §7 the rules: GET only (one comments read a minute, only while wanted), nothing to Claude or Edge, never a pick
// Run: node tests/v154_unit.js   (V154_FILE=<an older copy> runs it on one)
'use strict';
const { load } = require('./_script');
const SRC = require('fs').readFileSync(process.env.V154_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const done = () => { console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const has = names => names.filter(x => new RegExp(`(?:function |const |let )${x.replace('~', '')}\\b`).test(SRC));
const T = 60;
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 40, value: '', className: '', get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener(t, f) { (this.ls = this.ls || []).push([t, f]); }, appendChild() {}, remove() {}, contains: () => true, focus() {}, select() {}, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };

(async () => {
  if (!/function watchNow\b/.test(SRC)) { check('1.54 present (watchNow)', false, 'none'); return done(); }
  const NM = ['watchKind', 'watchDefault', 'watchRow', 'watchNow', 'watchRisk', 'watchTxt', 'sparkHtml', 'chatNudge', 'chatPlayerHits', 'chatLive', 'chatWanted', 'chatPoll', 'watchLoad', 'watchSave', 'watchAdd', 'watchDrop',
    'watchBarOpen', 'watchesHtml', 'watchChip', 'l2Note', 'l2Batch', 'l2Shift', 'l2Fix', 'l2Chat', 'l2ChatW', 'l2Html', 'l2Get', 'nearSure', 'winHtml', 'updateLearn', 'getLearn', 'supportOf', 'trackPick', 'momentGame', 'cur', 'view', 'settings',
    'sgpBuild', 'sgpRow', 'tagBets', 'genLines', 'genPred', 'fracLeftRaw', 'goalCurve', 'predHtml', 'mount', 'render', 'onClick', '~ui', 'NEAR_SURE', 'WATCH_HIST'];
  const store = { settings: { totalsHigh: false, minConf: T, learn: true, open: true } };
  let fetched = [];
  const X = load([...has(NM), '~ui'], store, { file: process.env.V154_FILE, mpOff: 1 /* (1.91.0: the 90% line's shift is a record only) */, doc: { title: '', createElement: () => ({ attachShadow: () => mkEl(), remove() {} }), documentElement: { contains: () => true, appendChild() {} } }, fetch: async (u, o) => { fetched.push([String(u), (o && o.method) || 'GET']); throw new Error('no-headers'); } });
  const { FX, moment, build } = require('./_sgp_fx')(X, T);
  const m = moment(FX.nba()), b = build(X, m);
  const REC = { ...JSON.parse(JSON.stringify(b.saved)), kind: 'pre', bar: T, sport: 'nba', at: Date.now() - 600000 };
  const P = REC.pred.player_props, TPk = REC.pred.team_picks;
  const tatum = P.find(t => t.player === 'Jayson Tatum'), spread = TPk.find(t => /Spread/.test(t.market)), total = TPk.find(t => t.market === 'Total Points'), ml = TPk.find(t => t.market === 'Moneyline');
  // ============ 1. which lines, the bar's default, the row at your number ============
  {
    check('1. a prop, a total and a handicap can be watched at your own number; a moneyline (no number) can\'t', X.watchKind(tatum, true) === 'ou' && X.watchKind(total, false) === 'ou' && X.watchKind(spread, false) === 'hcp' && X.watchKind(ml, false) == null, [X.watchKind(tatum, true), X.watchKind(total, false), X.watchKind(spread, false), X.watchKind(ml, false)]);
    const d1 = X.watchDefault(tatum, true), d2 = X.watchDefault(spread, false), d3 = X.watchDefault({ ...spread, promoted: true }, false);
    check('…the bar opens on the card\'s own line: Tatum Over 24.5, BOS −4.5, the safer line shown → BOS +2.5', d1.L === 24.5 && d1.dir === 'over' && d2.L === -4.5 && d3.L === 2.5, [d1, d2, d3]);
    const r1 = X.watchRow(tatum, true, 27.5, 'under'), r2 = X.watchRow(spread, false, -2.5, 'side'), r3 = X.watchRow(total, false, 224.5, 'under');
    check('…the watched row is the card\'s bet at your number: "Under 27.5" for Tatum\'s points, "BOS -2.5", "Under 224.5" — the rest of the card kept (projection, range, team)', r1.line === '27.5' && r1.pick === 'under' && r1.projection === tatum.projection && r1.range_high === tatum.range_high && r2.pick === 'BOS -2.5' && r2.team === 'BOS' && r3.pick === 'Under 224.5' && !('bet' in r1) && !('confidence' in r1), [r1, r2, r3]);
    check('…a number that is no line (a prop under 0) gives no row', X.watchRow(tatum, true, -3, 'over') == null);
  }
  // ============ 2. its chance before the game and in play ============
  const GAME = { id: 7, sport: 'nba', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'DAL', name: 'Mavericks' }, dateTime: new Date(Date.now() + 3 * 3600e3).toISOString() };
  Object.assign(X.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game: GAME, gameAt: Date.now(), data: REC, preds: { pre: REC, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null, livePeriods: null, liveInjuries: [], boxAt: Date.now() });
  {
    const w = L => ({ id: 'x', at: REC.at, isProp: true, row: X.watchRow(tatum, true, L, 'over'), hist: [] });
    const a = X.watchNow(w(22.5), REC, GAME, null), c = X.watchNow(w(24.5), REC, GAME, null), e = X.watchNow(w(29.5), REC, GAME, null);
    const sup = Math.round(X.supportOf(X.watchRow(tatum, true, 24.5, 'over'), true, false, REC, X.momentGame(REC, GAME), null));
    check('2. before the game: its chance from the reading\'s own numbers (supportOf at the reading\'s moment) — Over 24.5 at the card\'s own price', !!c && c.c === Math.max(1, Math.min(99, sup)), [c && c.c, sup]);
    check('…a lower line is likelier, a higher one less likely (Over 22.5 > Over 24.5 > Over 29.5), all whole numbers 1–99', a.c > c.c && c.c > e.c && [a, c, e].every(x => x.c >= 1 && x.c <= 99), [a.c, c.c, e.c]);
    const tw = { id: 'y', at: REC.at, isProp: false, row: X.watchRow(spread, false, -1.5, 'side'), hist: [] }, tw2 = { ...tw, row: X.watchRow(spread, false, -8.5, 'side') };
    const t1 = X.watchNow(tw, REC, GAME, null), t2 = X.watchNow(tw2, REC, GAME, null);
    check('…a handicap: BOS −1.5 likelier than BOS −8.5', !!t1 && !!t2 && t1.c > t2.c, [t1 && t1.c, t2 && t2.c]);
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
    const box = pts => [{ playerId: 9, teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum' }, statValues: sv({ pts, min: 18 }) }, ...[2, 3, 4, 5].map(i => ({ playerId: i, teamId: 1, player: { firstName: 'P' + i, lastName: 'Q' + i }, statValues: sv({ pts: 6, min: 15 }) }))];
    const live = { ...GAME, status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 46 };
    const l1 = X.watchNow(w(24.5), REC, live, box(16)), l2 = X.watchNow(w(24.5), REC, live, box(25));
    check('3. in play: the tracker at the game as it stands — ahead of his pace a likelier line, past it settled won', !!l1 && l1.c > 0 && !l1.done && !!l2 && l2.done === 'won', [l1 && l1.c, l2 && l2.done]);
  }
  // ============ 3. the chat ============
  {
    const now = Date.now(), wt = { id: 'z', at: REC.at, isProp: true, row: X.watchRow(tatum, true, 24.5, 'over'), hist: [] }, wu = { ...wt, row: X.watchRow(tatum, true, 24.5, 'under') };
    const put = list => X.chatLive.set('nba:7', { at: now, list: list.map(([t, who, ago]) => ({ t, who, at: now - ago * 1000 })) });
    put([['Tatum rolled his ankle, went to the locker room', 'u1', 30], ['tatum is limping bad', 'u2', 60]]);
    const n1 = X.chatNudge(wt, 'nba', GAME), n2 = X.chatNudge(wu, 'nba', GAME);
    check('4. the chat: two people saw Tatum hurt in the last minutes → his Over down, his Under up (a probit nudge, at most ±0.4)', !!n1 && n1.z < 0 && n2.z > 0 && Math.abs(n1.z) <= 0.4 && n1.lines.some(l => l.k === 'hurt' && l.n === 2), n1);
    put([['Tatum rolled his ankle', 'u1', 30]]);
    check('…one person alone moves nothing (the line says so)', X.chatNudge(wt, 'nba', GAME).z === 0);
    put([['Tatum over 24.5 lock, hammer it', 'u1', 30], ['tatum gonna go off tonight', 'u2', 40], ['Tatum on fire', 'u3', 20], ['tatum is cooking', 'u4', 25]]);
    const n3 = X.chatNudge(wt, 'nba', GAME);
    check('…a bet, a prediction or hype never moves a line (1.24.2: the crowd is no evidence) — "hot" is said, never counted', n3.z === 0 && !n3.lines.some(l => l.eff), n3);
    put([['Tatum rolled his ankle, went to the locker room', 'u1', 540], ['tatum is limping bad', 'u2', 560]]);
    const n4 = X.chatNudge(wt, 'nba', GAME);
    check('…it fades over 10 minutes (9 minutes ago: a sliver of the move)', n4.z < 0 && Math.abs(n4.z) < Math.abs(n1.z) / 4, [n4.z, n1.z]);
    put([['Tatum rolled his ankle, went to the locker room', 'u1', 30], ['tatum is limping bad', 'u2', 60]]);
    const base = X.watchNow(wt, REC, GAME, null);
    check('…in the watched line\'s chance: moved from the reading\'s own number (cz under raw)', !!base && base.cz < base.raw && base.chat && base.chat.z < 0, base);
    X.chatLive.delete('nba:7');
    check('…nothing about him in the chat: nothing moves', X.watchNow(wt, REC, GAME, null).cz === X.watchNow(wt, REC, GAME, null).raw);
  }
  // ============ 4. the main risk at your number, its line ============
  {
    const w = { id: 'r', at: REC.at, isProp: false, row: X.watchRow(total, false, 224.5, 'over'), hist: [], rk: { risk: 'PACE & EFFICIENCY: both slow down late in a close game', clear: 70, c: 70 } };
    const R1 = X.watchRisk(w, REC, 70), R2 = X.watchRisk(w, REC, 50);
    check('5. the main risk at your number: Claude\'s risk, its chance moved by the probit step from the card\'s chance to yours (70% → it happens 30%; at 50% more often)', !!R1 && R1.happen === 30 && R1.name === 'PACE & EFFICIENCY' && !!R2 && R2.happen > R1.happen, [R1, R2]);
    const R3 = X.watchRisk({ ...w, rk: { risk: '', clear: null, c: 70 }, isProp: true, row: X.watchRow(tatum, true, 26.5, 'over') }, REC, 55);
    check('…with no risk of Claude\'s on the card, the line\'s own numbers say it (dataRisk), its chance the line\'s own', !!R3 && R3.happen === 45 && R3.txt.length > 10, R3);
    const now = Date.now(), up = [[now - 14 * 60000, 70, 30], [now - 9 * 60000, 66, 34], [now - 4 * 60000, 60, 40], [now, 55, 45]], down = up.map(([t, c, r]) => [t, 100 - c, 100 - r]);
    const s1 = X.sparkHtml(up, now), s2 = X.sparkHtml(down, now), s0 = X.sparkHtml([[now, 60, 40]], now);
    check('6. its line over the last 15 minutes: a small line (svg) that says which way — rising +15, falling −15; one point: drawn as the game runs', /<svg/.test(s1) && /rising \+15 in 14 min/.test(strip(s1)) && /falling -15 in 14 min/.test(strip(s2)) && !/<svg/.test(s0) && !odd(s1 + s2), [strip(s1), strip(s2)]);
    const s3 = X.sparkHtml([[now - 20 * 60000, 70, 10], [now - 18 * 60000, 70, 90], [now - 60000, 70, 30], [now, 70, 31]], now);
    check('…only the last 15 minutes count (an older point is left out) — steady within 2 points', /steady over 1 min/.test(strip(s3)), strip(s3));
  }
  // ============ 5. the panel ============
  {
    X.mount(); X.view.open = true; X.view.tab = 'props'; X.view.userTab = true; X.view.lmode = 'pre';
    X.render();
    const body = X.ui.body.innerHTML;
    const keys = [...body.matchAll(/data-act="watchOpen" data-wk="([^"]+)"/g)].map(x => x[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'"));
    check('7. ◎ on each prop card with a line (data-act="watchOpen")', keys.length >= 3 && keys.some(k => /Tatum/.test(k)), keys.slice(0, 3));
    const tk = keys.find(k => /Jayson Tatum Points/.test(k));
    X.onClick({ target: { closest: () => ({ dataset: { act: 'watchOpen', wk: tk }, closest: () => null, getAttribute: () => null }) } });
    check('…a tap opens the bar (drawn once in mount(), shown now) on that card\'s line: "Jayson Tatum · Points", 24.5', X.ui.wbar.style.display === '' && X.ui.wbl.textContent === 'Jayson Tatum · Points' && X.ui.wl.value === '24.5' && !!X.view.wPend, [X.ui.wbar.style.display, X.ui.wbl.textContent, X.ui.wl.value]);
    X.ui.wl.value = '27.5';
    X.onClick({ target: { closest: () => ({ dataset: { act: 'wdir', v: 'under' }, closest: () => null, getAttribute: () => null }) } });
    X.onClick({ target: { closest: () => ({ dataset: { act: 'watchAdd' }, closest: () => null, getAttribute: () => null }) } });
    const st = store['watchl:nba:7'];
    check('…Under, 27.5, Watch: kept per game in storage (the row at your number, its chance when added, the risk\'s first point), the bar closed', !!st && st.list.length === 1 && st.list[0].row.pick === 'under' && st.list[0].row.line === '27.5' && st.list[0].c0 >= 1 && st.list[0].hist.length === 1 && X.ui.wbar.style.display === 'none', st);
    X.render();
    const h = strip(X.ui.body.innerHTML);
    check('…"Watching · 1" on top of Props: Tatum Points Under 27.5, your line, its chance, when added, the main risk with its line', /Watching · 1/.test(h) && /Jayson Tatum Points Under 27\.5 your line \d+%/.test(h) && /when you added it/.test(h) && /Main risk/.test(h) && !odd(X.ui.body.innerHTML), h.slice(0, 400));
    const wat = (X.ui.body.innerHTML.match(/<div class="wat">[^]*?<\/div><\/div><\/div>/) || [''])[0];
    check('…never a pick: no ＋ on it, nothing added to the reading\'s props', !!wat && !/sgpAdd/.test(wat) && !REC.pred.player_props.some(t => t.player === 'Jayson Tatum' && t.line === '27.5' && t.pick === 'under'), wat.slice(0, 200));
    X.ui.wl.value = 'abc'; X.onClick({ target: { closest: () => ({ dataset: { act: 'watchOpen', wk: tk }, closest: () => null, getAttribute: () => null }) } }); X.ui.wl.value = 'abc';
    X.onClick({ target: { closest: () => ({ dataset: { act: 'watchAdd' }, closest: () => null, getAttribute: () => null }) } });
    check('…a number that isn\'t one says so in the bar, adds nothing', /type a number/.test(X.ui.wmsg.textContent) && store['watchl:nba:7'].list.length === 1, X.ui.wmsg.textContent);
    // another tab's watched line is kept at the next save
    const other = { ...store['watchl:nba:7'].list[0], id: 'wOther', row: { ...store['watchl:nba:7'].list[0].row, line: '30.5' } };
    store['watchl:nba:7'] = { ...store['watchl:nba:7'], list: [...store['watchl:nba:7'].list, other] };
    const id0 = store['watchl:nba:7'].list[0].id;
    X.onClick({ target: { closest: () => ({ dataset: { act: 'unwatch', wid: id0 }, closest: () => null, getAttribute: () => null }) } });
    const after = store['watchl:nba:7'];
    check('…× stops watching it (a tombstone kept, so another tab\'s copy never brings it back) — and another tab\'s watched line is kept', !!after && after.list.length === 1 && after.list[0].id === 'wOther' && after.gone.includes(id0), after);
    X.view.tab = 'team'; X.render();
    const th = X.ui.body.innerHTML;
    check('…team picks: ◎ on a total and a handicap, never on the moneyline', /data-wk="[^"]*Total Points[^"]*"/.test(th) && /data-wk="[^"]*Spread[^"]*"/.test(th) && !/data-wk="[^"]*Moneyline[^"]*"/.test(th));
  }
  // ============ 6. the second learner ============
  {
    for (let i = 0; i < 40; i++) X.l2Note('nba', 'watch', 70, i % 2 === 0);
    const sh = X.l2Shift('nba', 'watch', 72), fx = X.l2Fix('nba', 'watch', 72);
    check('8. the second learner: 40 watched lines said 70%, came in 50% → it corrects that band down (shrunk by its count, at most 12 points)', sh < -10 && sh >= -12 && Math.round(fx) === 72 + Math.round(sh), [sh, fx]);
    check('…another band with no record of its own and the feature under 30: no correction', X.l2Shift('nba', 'watch', 35) === -12 || X.l2Shift('nba', 'watch', 35) <= 0);
    check('…its record kept apart from the first learner (learn2:{sport}), never in learn:', !!store['learn2:nba'] && !!store['learn2:nba'].f.watch && store['learn2:nba'].f.watch.n === 40 && !JSON.stringify(store['learn:nba'] || {}).includes('"watch"'));
    for (let i = 0; i < 12; i++) X.l2Chat('nba', 60, 45, i % 3 !== 0 ? false : true);
    const cw = X.l2ChatW('nba');
    check('…the chat\'s moves on watched lines weighed by how they did: moves that helped (Brier) weigh more than 1, up to 1.5', cw > 1 && cw <= 1.5, cw);
    // the rarely-miss cut takes its correction
    const pp = { player: 'Jayson Tatum', team: 'BOS', market: 'Points', line: '15.5', pick: 'over', confidence: 91 };
    const before = X.nearSure(pp, true, null, 'nhl');
    // (1.63.4: the rarely-miss section is corrected from several games' record — LC_GAMES — never one game's lines; these come from five)
    if (X.l2Batch) for (let gi = 0; gi < 5; gi++) X.l2Batch('nhl', Array.from({ length: 8 }, (_, i) => ['near', 91, (gi * 8 + i) % 10 < 7]), `pred:nhl:${900 + gi}|${gi}`); else for (let i = 0; i < 40; i++) X.l2Note('nhl', 'near', 91, i % 10 < 7);
    const after = X.nearSure(pp, true, null, 'nhl');
    check('…the lines that rarely miss: read at 91 and come in 70% → the cut takes the correction (no longer "rarely miss")', before === true && after === false, [before, after]);
    const html = X.l2Html('nba', X.getLearn('nba'));
    check('9. 📈 "The second learner": each feature with said / came in / its correction, the chat\'s weight', /The second learner/.test(html) && /Your watched lines: 40 settled · said 70% · came in 50% · correcting -1[0-2]/.test(strip(html)) && /chat's moves on watched lines: 12 settled · they helped · weight ×1\.\d\d/.test(strip(html)) && !odd(html), strip(html));
  }
  // ============ 6b. the time windows feed it ============
  {
    const store2 = { settings: { totalsHigh: false, minConf: T } }, W = load(has(['winHtml', 'cur', 'l2Get', 'l2Shift']), store2, { file: process.env.V154_FILE });
    const recS = { sport: 'soccer', at: 6, pred: { projected_points: { away: 1.4, home: 1.6 }, team_stats: [{ stat: 'Cards', away: 2, home: 2 }], team_picks: [], player_props: [], player_projections: [] }, names: { a: ['AAA'], h: ['HHH'] }, frac: 1, fracRaw: 1, live: null, label: 'AAA @ HHH' };
    const gS = { id: 79, sport: 'soccer', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, period: 2, periodName: '2nd', awayTeamScore: 0, homeTeamScore: 0 };
    const at = (min, a, h) => { Object.assign(W.cur, { sport: 'soccer', key: 'soccer:79', game: { ...gS, timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h }, data: recS, liveBox: [], liveTeamBox: [], livePeriods: [], boxAt: Date.now() }); return W.winHtml(recS); };
    at(60, 0, 0);
    const w0 = store2['winl:soccer:79'].w.find(x => x.k === 'score');
    check('10. a time window keeps its chance at its start (p0) — what the second learner checks', !!w0 && w0.p0 >= 1 && w0.p0 <= 99, w0);
    for (let mm = 61; mm <= 64; mm++) at(mm, 0, 0);
    at(65, 1, 0);
    const L2 = store2['learn2:soccer'];
    check('…a goal at 65\': the window says it came — and the second learner waits for its end (a "yes" and a "no" alike need the panel there at the end)', !(L2 && L2.f['win:score']), L2);
    at(66, 1, 0); at(67, 1, 0); at(68, 1, 0); at(69, 1, 0); at(70, 1, 0); at(71, 1, 0);
    const L2b = store2['learn2:soccer'], F0 = L2b && L2b.f['win:score'];
    check('…its end seen (70\'): the "win:score" record gets it — its chance at the start, came in', !!F0 && F0.n === 1 && F0.w === 1 && Math.round(F0.s) === w0.p0, L2b);
    for (let mm = 72; mm <= 80; mm++) at(mm, 1, 0);
    check('…once a window: never counted twice as it is drawn again', store2['learn2:soccer'].f['win:score'].n >= 1 && store2['learn2:soccer'].f['win:score'].n <= 2 && store2['learn2:soccer'].f['win:score'].w === 1, store2['learn2:soccer'].f['win:score']);
  }
  // ============ 7. the rules ============
  {
    check('11. the chat is read GET only, through Real\'s own read pool (realGetRaw), 36 s apart (a minute before 1.66\'s 40% cut), only while something reads it', /realGetRaw\(`\/comments\/type\/game\/entity\/\$\{g\.id\}\?sport=\$\{sp\}`\)/.test(SRC) && /CHAT_POLL_MS = 36000/.test(SRC) && /setInterval\(\(\) => \{ chatPoll\(\); \}, 9000\);/.test(SRC) && !/\}, 60000\);\s*\/\/ \(1\.54/.test(SRC));
    fetched = [];
    X.view.open = true; X.cur.game = { ...GAME, status: 'scheduled', dateTime: new Date(Date.now() + 5 * 3600e3).toISOString() };
    check('…no watched line of a game on now or within the hour: no chat read wanted, none asked', X.chatWanted() === false);
    await X.chatPoll(); await new Promise(r => setTimeout(r, 20));
    check('…and none sent', fetched.length === 0, fetched);
    check('…nothing of it reaches Claude, the review, Edge or the first learner (no watch / chat field in a reading, an Edge summary or learn:)', !/watchl|learn2|chatLive/.test((SRC.match(/function edgeSummary[^]*?\n  }\n/) || [''])[0]) && !/watchl|learn2/.test((SRC.match(/const READING_SYSTEM = [^]*?`;/) || [''])[0]));
    check('…the watcher\'s module adds no keyboard shortcut (no keydown / keyup listener)', !/addEventListener\('key(down|up|press)'/.test((SRC.match(/\/\* 1\.54 — the line watcher[^]*?\/\* --- the Live board --- \*\//) || [''])[0]));
  }
  done();
})();
