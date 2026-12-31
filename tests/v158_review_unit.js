// 1.58's review: each finding, one check or more — each failing on the build before the fixes.
//   late news kept across tabs and a reload (the 10 minutes, the one automatic reading), never from a tab's older copy of the reading, its
//   gates asked again after its own read; the second opinion's cost held while it is with Claude; the backtest pack's refs; what the learner
//   takes back from a copy; desktop alerts while the tab shows in a window not in use; ★ on a reading since replaced, results only from
//   Real's firm final box, counted once, let go by the game's start; "against your bet" only when both cannot win; What if (what a keeper
//   allows, blocked shots, a team-mate out, your bar now, the panel's own lines); the second opinion's notice; late news' words and
//   counts; the live-chance bands; a slimmed reading's combos; 📈's colours; the scorecard's two weeks; tools/backtest.js's --set.
// Run: node tests/v158_review_unit.js   (V158_FILE=<an older copy of the script> runs it on one; V158_TOOL=<an older tools/backtest.js> with it)
'use strict';
const { load: load0 } = require('./_script');
const fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const load = (names, store = {}, opts = {}) => load0(names, store, { file: process.env.V158_FILE || undefined, ...opts });
let n = 0, bad = 0, off = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
/** One finding's checks: a crash (a function the older copy doesn't have) is a WRONG check, never the end of the file. */
const part = async (what, fn) => { off = 0; try { await fn(); } catch (e) { check(`${what} (this part could not run)`, false, String((e && e.message) || e).slice(0, 200)); } };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const sleep = ms => new Promise(r => setTimeout(r, ms)), copy = v => JSON.parse(JSON.stringify(v));
const until = async (fn, ms = 1500) => { for (let t = 0; t < ms && !fn(); t += 10) await sleep(10); return !!fn(); };
const quick = (fn, ms) => { if (ms === 25000) { const t = setTimeout(fn, 25000); if (t.unref) t.unref(); return t; } return setTimeout(fn, Math.min(+ms || 0, 3)); }; // (the script's waits run fast; READ_LIMIT — 25 s — is kept, or a read is given up after 3 ms)
const DAY = 864e5, MIN = 60000, now = Date.now();
const realNow = Date.now; Date.now = () => realNow() + off; // (the clock a part moves forward: off += … — back at the real time for the next part)
const XHR = class { open() {} setRequestHeader() {} send() {} };
const T = (market, pick, confidence, team = 'game', counts = 'score', more = {}) => ({ market, pick, confidence, team, counts, reason: 'r', against: 'a', ...more });
const Pp = (player, market, pick, line, projection, lo, hi, confidence = 70, more = {}) => ({ player, market, pick, line, projection, range_low: lo, range_high: hi, confidence, reason: 'r', against: 'a', ...more });
const BD = { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] }, AL = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
const sent = []; global.GM_notification = o => sent.push(`${o.title} | ${o.text}`); // (the loader hands the script no GM_notification: a global stands in for Tampermonkey's)

// ---- the late-news game: BOS @ DAL in 50 minutes, a pre-game reading made half an hour ago
const game = { id: 7, sport: 'nba', status: 'Scheduled', dateTime: new Date(now + 50 * MIN).toISOString(), awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS', name: 'Celtics' }, homeTeam: { key: 'DAL', name: 'Mavericks' }, awayTeamScore: 0, homeTeamScore: 0, period: 0 };
const P = (id, teamId, first, last, injuryStatus = '') => ({ id, teamId, firstName: first, lastName: last, name: `${first} ${last}`, injuryStatus, position: 'G' });
const list0 = [P(11, 1, 'Jay', 'Ess', ''), P(12, 1, 'Dee', 'White', 'Questionable'), P(13, 1, 'Al', 'Bench', 'Out'), P(21, 2, 'Luke', 'Dee', ''), P(22, 2, 'Kai', 'Eye', 'Out'), P(23, 2, 'Deep', 'Sub', '')];
const list1 = [P(11, 1, 'Jay', 'Ess', 'Out'), P(12, 1, 'Dee', 'White', 'Doubtful'), P(13, 1, 'Al', 'Bench', ''), P(21, 2, 'Luke', 'Dee', 'Questionable'), P(22, 2, 'Kai', 'Eye', ''), P(23, 2, 'Deep', 'Sub', 'Out')];
const lp = (player, market, pick = 'over', line = 20.5, confidence = 70) => ({ player, market, pick, line, confidence, reason: 'r', against: 'a' });
const snap = list => load(['lnSnap']).lnSnap({ game, players: { players: list } }, 'nba');
const lnRec = (over = {}) => ({ at: now - 30 * MIN, ver: 'test', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names: BD, frac: 1, fracRaw: 1, bar: 60, live: null, start: game.dateTime, news0: { ...snap(list0), at: now - 30 * MIN },
  pred: { winner: { team: 'BOS', win_probability: 58 }, projected_points: { away: 112, home: 108 }, team_picks: [], player_props: [lp('Jay Ess', 'Points'), lp('Jay Ess', 'Assists', 'over', 5.5), lp('Luke Dee', 'Points', 'under', 30.5), lp('Kai Eye', 'Rebounds', 'over', 4.5)],
    player_projections: [{ player: 'Jay Ess', team: 'BOS', stats: [{ stat: 'MIN', value: '34' }] }, { player: 'Dee White', team: 'BOS', stats: [{ stat: 'MIN', value: '30' }] }, { player: 'Luke Dee', team: 'DAL', stats: [{ stat: 'MIN', value: '36' }] }] }, ...over });
const READ = { summary: 's', winner: { team: 'BOS', win_probability: 60, projected_score: 'BOS 110 - DAL 106' }, projected_points: { away: 110, home: 106 }, period_points: [], team_stats: [], market_reads: [], player_projections: [{ player: 'Luke Dee', team: 'DAL', stats: [{ stat: 'MIN', value: '36' }, { stat: 'PTS', value: '28' }] }], key_factors: ['GAME: x'], risks: ['GAME: y'], poll_picks: [] };
const PICKS = { team_picks: [T('Moneyline', 'BOS', 70, 'BOS', 'score', { still_open: true })], player_props: [] };
const LNSET = { minConf: 60, open: true, apiKey: 'sk-ant-test', dailyBudget: 50, learn: false };
/** One tab of Real over `store`: a stand-in Real that counts what it is asked, a stand-in Claude that counts its calls (o.hold: never answers). */
async function tab(store, o = {}) {
  const t = { reads: [], claude: 0, serve: o.serve || list1, fail: false, slow: 0, doc: { hidden: false, title: '', ...(o.doc || {}) } };
  const f = async url => { const p = new URL(url).pathname; t.reads.push(p); await sleep(1);
    if (t.slow && /\/players$/.test(p)) { const ms = t.slow; t.slow = 0; await sleep(ms); }
    if (t.fail && /\/players$/.test(p)) return { status: 500, ok: false, headers: { get: () => null }, json: async () => ({}) };
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => (/\/games\/7\/sport\/nba\/players$/.test(p) ? { players: t.serve } : /\/games\/7\/sport\/nba\/light$/.test(p) ? { game } : {}) }; };
  const S = load(['lnTick', 'cur', 'wrappedFetch', 'run', 'READING_SYSTEM', 'declineAuto', ...(o.names || [])], store, { fetch: f, doc: t.doc, setTimeout: quick, win: { XMLHttpRequest: XHR }, claude: body => { t.claude++; return o.hold ? { __hold: true } : body.system === S.READING_SYSTEM ? READ : PICKS; } });
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); t.reads.length = 0;
  t.S = S; t.asked = () => t.reads.filter(p => /players$/.test(p)).length;
  t.open = rec => { Object.assign(S.cur, { key: 'nba:7', sport: 'nba', game, watch: { sport: 'nba', id: 7 }, phase: 'done', preds: { pre: copy(rec), live: null, half: null, live2: null } }); S.cur.data = S.cur.preds.pre; };
  t.settle = async () => { await sleep(60); await until(() => S.cur.phase !== 'busy', 4000); };
  return t;
}

(async () => {
  // ---- 1. late news: the ten minutes and the one automatic reading hold in every tab, and through a Refresh and a reload
  await part('late news in two tabs', async () => {
    const rec = lnRec(), store = { settings: { ...LNSET }, 'pred:nba:7': rec };
    const A = await tab(store, { hold: true }), B = await tab(store, { hold: true }); A.open(rec); B.open(rec); B.doc.hidden = true;
    await A.S.lnTick(); await until(() => A.claude > 0);
    A.doc.hidden = true; B.doc.hidden = false; await B.S.lnTick(); await until(() => B.claude > 0, 400);
    check('late news: with a starter ruled out, a second tab on the game does not ask Real for the list again inside ten minutes', A.asked() >= 1 && B.asked() === 0, { A: A.asked(), B: B.asked() });
    check('…and does not read the game again while the first tab\'s automatic reading is with Claude', A.claude === 1 && B.claude === 0, { A: A.claude, B: B.claude });
    const st = (store.lnSt || {})['nba:7'] || {};
    check('…the time of the last ask and the one automatic reading are kept in storage (times only)', st.ask > 0 && st.done > 0 && Object.values(st).every(v => typeof v === 'number'), store.lnSt);
  });
  await part('late news after a failed read', async () => {
    const rec = lnRec(), store = { settings: { ...LNSET, newsAuto: false }, 'pred:nba:7': rec };
    const A = await tab(store); A.open(rec); A.fail = true; await A.S.lnTick();
    const B = await tab(store); B.open(rec); off += 30000; await B.S.lnTick(); // (a reload, or another tab, half a minute later)
    check('late news: Real not answering is asked again in ten minutes — a reload half a minute later does not ask sooner', A.asked() === 1 && B.asked() === 0, { A: A.asked(), B: B.asked() });
  });
  await part('one automatic late-news reading a game', async () => {
    const rec = lnRec(), store = { settings: { ...LNSET, totalsHigh: false }, 'pred:nba:7': rec }, sv = () => store['pred:nba:7'];
    const A = await tab(store); A.open(rec);
    await A.S.lnTick(); await A.settle(); const auto = A.claude, read1 = sv().lnRead;
    off += MIN; await A.S.run(true); await A.settle(); // the user's own Refresh a minute later: a new reading, without the mark
    off += 23 * MIN; const B = await tab(store); B.serve = [...list1.filter(p => p.id !== 21), P(21, 2, 'Luke', 'Dee', 'Out')]; // …the page reloaded, and one more starter ruled out
    B.open(sv()); await B.S.lnTick(); await B.settle();
    check('late news: after the one automatic reading, your own Refresh and a reload, a second starter ruled out is said — and the game is not read again by itself', auto === 2 && (read1 === 1 || (Array.isArray(read1) && read1.length > 0)) && A.claude === 4 && B.asked() === 1 && B.claude === 0 && /Luke Dee/.test(JSON.stringify((sv().news || {}).items || [])), { auto, read1, A: A.claude, asked: B.asked(), B: B.claude, news: sv().news });
  });
  // ---- 2. a tab holding an older copy of the reading does nothing
  await part('late news from a tab\'s older copy', async () => {
    const rec = lnRec(), store = { settings: { ...LNSET, newsAuto: false }, 'pred:nba:7': rec };
    const B = await tab(store); B.open(rec);
    store['pred:nba:7'] = { ...rec, at: now - MIN, news0: { ...snap(list1), at: now - MIN } }; // another tab's Refresh a minute ago: read WITH Jay Ess out
    off += 12 * MIN; await B.S.lnTick();
    check('late news: a tab that still holds the earlier reading asks nothing and writes no news onto the newer one (it saw that news itself)', B.asked() === 0 && !store['pred:nba:7'].news && store['pred:nba:7'].at === now - MIN, { asked: B.asked(), news: store['pred:nba:7'].news });
  });
  // ---- 3. the gates are asked again once the check's own read is back
  await part('late news, the gates after the read', async () => {
    const rec = lnRec(), store = { settings: { ...LNSET }, 'pred:nba:7': rec };
    const A = await tab(store, { hold: true }); A.open(rec); A.slow = 500; // Real answers the check's read after half a second…
    const tick = A.S.lnTick(); await sleep(40); A.S.run(true).catch(() => {}); // …and you press Refresh meanwhile
    await until(() => A.claude > 0, 3000); await tick; await sleep(300);
    check('late news: a reading you started while the check was asking Real is left alone — not stopped for an automatic one', A.claude === 1 && A.S.cur.phase === 'busy', { claude: A.claude, phase: A.S.cur.phase });
    const store2 = { settings: { ...LNSET }, 'pred:nba:7': rec }, C = await tab(store2, { hold: true }); C.open(rec); C.S.declineAuto('nba:7', 'pre');
    await C.S.lnTick(); await until(() => C.claude > 0, 500);
    check('…and a game whose automatic reading you cancelled is told the news but not read by itself', C.asked() === 1 && C.claude === 0 && !!(store2['pred:nba:7'].news || {}).items, { asked: C.asked(), claude: C.claude });
  });
  // ---- 4. the second opinion's cost is held while it is with Claude
  await part('the second opinion and the budget', async () => {
    const mk = id => ({ at: now - id, ver: 'test', kind: 'pre', deep: true, sport: 'nba', label: 'G' + id, names: BD, frac: 1, fracRaw: 1, bar: 60, live: null, start: game.dateTime, pred: { winner: { team: 'BOS', win_probability: 60 }, projected_points: { away: 112, home: 108 }, team_picks: [], player_props: [], player_projections: [] } });
    const day = new Date().toLocaleDateString('en-CA'), calls = [];
    const store = { settings: { minConf: 60, apiKey: 'sk-ant-test', dailyBudget: 3, second: true, model: 'claude-sonnet-5-5' }, spend: { [day]: 2.0 }, 'pred:nba:1': mk(1), 'pred:nba:2': mk(2) };
    const S = load(['op2Run', 'heldElse'], store, { claude: body => { calls.push(body); return { __hold: true }; } });
    S.op2Run({ key: 'pred:nba:1', out: store['pred:nba:1'], briefing: 'b', sport: 'nba', game }); await sleep(20);
    const held = S.heldElse(null);
    S.op2Run({ key: 'pred:nba:2', out: store['pred:nba:2'], briefing: 'b', sport: 'nba', game }); await sleep(20);
    check('a second opinion with Claude holds its cost against today\'s budget — a second one that would go past it is not asked', calls.length === 1 && held > 0.5 && held < 1 && Object.keys(store.spendHeld || {}).some(k => /^op2:/.test(k)), { calls: calls.length, held, keys: Object.keys(store.spendHeld || {}) });
  });
  // ---- 5. the backtest pack keeps a review's ref only when it is one
  await part('the backtest pack\'s refs', async () => {
    const rec = extra => ({ at: now - 40 * DAY, ver: '1.57.0', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names: BD, frac: 1, fracRaw: 1, bar: 60, live: null, start: new Date(now - 40 * DAY).toISOString(), model: 'claude-sonnet-5-5',
      pred: { winner: { team: 'BOS', win_probability: 61 }, projected_points: { away: 112, home: 108 }, team_picks: [T('Celtics Team Total', 'Over 110.5', 72, 'BOS')], player_props: [{ player: 'Jay Ess', market: 'Points', pick: 'over', line: 27.5, confidence: 68, projection: 30, reason: 'r', against: 'a' }], player_projections: [] },
      graded: { at: now - 39 * DAY, learn: { sv: 1 }, learned: true, picks: [{ ref: 'W', type: 'winner', market: 'Winner', pick: 'BOS', confidence: 61, result: 'win' }, { ref: 'T1', type: 'team', market: 'Celtics Team Total', pick: 'Over 110.5', confidence: 72, result: 'win' }, { ref: 'P1', type: 'prop', market: 'Jay Ess Points', pick: 'over 27.5', confidence: 68, result: 'win' }, ...extra] } });
    const store = { settings: { minConf: 60 }, 'pred:nba:9': rec([]), 'pred:nba:10': rec([{ ref: 'Ess 30', type: 'prop', market: 'Jay Ess Points', pick: 'over 29.5', confidence: 64, result: 'loss' }]) };
    const pack = JSON.parse(load(['btPack'], store).btPack().txt), row = pack.rows.find(r => r.k === 'nba:10') || { p: [] };
    check('the backtest pack: a review\'s ref that is no ref (a player\'s name in it) is left out — the pick still counts, without it', row.p.length === 4 && row.p.filter(p => p[0] === '').length === 1 && !/Ess|Celtics|110\.5/.test(JSON.stringify(pack)), row.p.map(p => p[0]));
  });
  // ---- 6. the learner is put back only from a record
  await part('the learner put back from a copy', async () => {
    const real = () => ({ games: 120, rec: { total: { w: 60, l: 40, p: 0 } }, calib: {}, shown: { w: 70, l: 50 } });
    const put = (learn, stored = { 'learn:nba': real() }) => { const store = { settings: { minConf: 60 }, ...stored }, S = load(['learnerRestore'], store); let res = null; try { res = S.learnerRestore(JSON.stringify({ realPredictorLearner: 1, learn })); } catch (e) { res = { msg: String(e) }; } return { store, res }; };
    const a = put({ nba: { games: 5000 } });
    check('the learner put back: a copy that only claims more games — no tally by market — is not put over 120 graded readings', a.store['learn:nba'].games === 120 && !a.store['learnbak:nba'] && /Left alone/.test(a.res.msg), a.res.msg);
    const b = put({ nba: { games: '500', rec: { total: { w: 300, l: 200 } } } });
    check('…nor one whose count of games is not a number', b.store['learn:nba'].games === 120, b.res.msg);
    const c = put({ nba: { games: 400, rec: { total: { w: 3, l: 2, p: 0 } }, calib: {} } });
    check('…nor one whose tally by market does not account for its games (400 games, 5 picks)', c.store['learn:nba'].games === 120, c.res.msg);
    const d = put({ zz: { games: 3, rec: { total: { w: 2, l: 1 } } }, settings: { games: 3, rec: { total: { w: 2, l: 1 } }, apiKey: 'x' } }, {});
    check('…only for a sport the panel reads: nothing is stored under another name', !Object.keys(d.store).some(k => /^learn/.test(k)) && Object.keys(d.store.settings).join() === 'minConf', Object.keys(d.store));
    const good = { games: 130, rec: { total: { w: 100, l: 30, p: 0 } }, calib: {}, shown: { w: 80, l: 50 } };
    const e = put({ nba: good }), f = put({ nba: { ...good, junk: 'x'.repeat(2.1e6) } });
    check('…a record with more graded readings is put back; the same record 2 MB larger than any real one is refused', e.store['learn:nba'].games === 130 && f.store['learn:nba'].games === 120 && JSON.stringify(f.store['learn:nba']).length < 5000, { e: e.res.msg, f: f.res.msg });
  });
  // ---- 7. desktop alerts while Real's tab shows in a window that is not the one in use
  await part('desktop alerts', async () => {
    const news = async focus => { sent.length = 0; const rec = lnRec(), store = { settings: { ...LNSET, newsAuto: false, alerts: true }, 'pred:nba:7': rec }, A = await tab(store, { doc: { hasFocus: () => focus } }); A.open(rec); await A.S.lnTick(); return { n: sent.filter(x => x.startsWith('📰 Realora · Late news | ')).length /* (1.93.0: the owner: "Add emojis to the notifications.") */, said: Object.keys(store.alerted || {}).length }; };
    const inUse = await news(true), away = await news(false);
    check('desktop alerts: late news found while Real\'s tab shows in a window you are not in is sent; in the window you are in the panel says it, no alert', inUse.n === 0 && inUse.said === 1 && away.n === 1, { inUse, away });
    sent.length = 0;
    const rec = { at: now - 40 * MIN, ver: 'test', kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names: AL, frac: 1, fracRaw: 1, bar: 60, live: null, start: new Date(now - 60 * MIN).toISOString(), pred: { winner: { team: 'ATA', win_probability: 52 }, projected_points: { away: 1.5, home: 1.0 }, team_picks: [T('Total Goals', 'Under 2.5', 70)], player_props: [], player_projections: [] }, gen: { team: [], props: [] } };
    const g = (status, period, min, a, h) => ({ id: 1, sport: 'soccer', status, period, timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, periodName: 'H1', awayTeamId: 1, homeTeamId: 2, dateTime: rec.start });
    const store = { settings: { minConf: 60, alerts: true }, 'pred:soccer:1': rec }, S = load(['mbToggle', 'mbTick', 'tagBets', 'cur', 'settingsHtml'], store, { doc: { hidden: false, title: '', hasFocus: () => false } });
    S.tagBets(rec.pred, AL, 'soccer'); const pre = copy(rec);
    Object.assign(S.cur, { key: 'soccer:1', sport: 'soccer', phase: 'done', preds: { pre, live: null, half: null, live2: null }, data: pre, game: g('Scheduled', 0, 0, 0, 0), liveBox: [] });
    S.mbToggle(pre.at, 'T1'); S.cur.game = g('inprogress', 1, 20, 1, 1); S.mbTick(); const s0 = sent.length; S.cur.game = g('inprogress', 1, 22, 1, 1); S.mbTick(); // 1-1 after 20': your Under 2.5 is well under an even chance — (1.84.21, R-085, his "Fewer false alarms", Dec 24 2026) told once it has been so for a minute of play, not at the first look
    check('…and so is "one of your bets is slipping" — once it has lasted a minute of play (1.84.21)', s0 === 0 && sent.length === 1 && /slipping/.test(sent[0]) && store['mine:soccer:1'].l[0].sl === 1, sent);
    const txt = strip(S.settingsHtml());
    check('⚙ says which alerts need Real\'s tab still showing in its window (a slipping bet, late news)', /Desktop alerts[^.]*its window is not the one you are in[^.]*\.[^.]*still the one showing in its window[^.]*: also when a bet of yours falls under an even chance, and when late news/.test(txt), (/Desktop alerts.{0,300}/.exec(txt) || [''])[0]);
  });
  // ---- 8. ★ on a reading since replaced: taken, and settled
  const HOUR = 3600e3;
  const soc = (at, picks, more = {}) => ({ at, ver: 't', kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names: AL, frac: 1, fracRaw: 1, bar: 60, live: null, start: new Date(now - 3 * HOUR).toISOString(), pred: { winner: { team: 'ATA', win_probability: 52 }, projected_points: { away: 1.5, home: 1 }, team_picks: picks, player_props: [], player_projections: [] }, gen: { team: [], props: [] }, ...more });
  const sg = (status, a, h, more = {}) => ({ id: 1, sport: 'soccer', status, period: 2, timeRemainingMinutes: 90, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, periodName: 'H2', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'ATA', name: 'Atalanta' }, homeTeam: { key: 'LEC', name: 'Lecce' }, dateTime: new Date(now - 3 * HOUR).toISOString(), ...more });
  const onScreen = (S, rec, g, key = 'soccer:1') => Object.assign(S.cur, { key, sport: 'soccer', phase: 'done', preds: { pre: rec, live: null, half: null, live2: null }, data: rec, game: g, liveBox: [] });
  const won1 = { firm: true, at: now, final: { away: 1, home: 0 }, picks: [{ ref: 'T1', done: 'won' }], lines: {}, open: 0, shown: { bar: 60, w: 1, l: 0, p: 0 } };
  await part('★ on a row of a reading since replaced', async () => {
    const mk = (at, picks, more = {}) => ({ at, ver: 'test', kind: 'live', sport: 'nba', label: 'BOS @ DAL', names: BD, frac: 0.6, fracRaw: 0.6, bar: 60, live: { away: 50, home: 44, period: 'Q2', pnum: 2 }, start: new Date(now - 4 * HOUR).toISOString(), pred: { winner: { team: 'BOS', win_probability: 66 }, projected_points: { away: 114, home: 106 }, team_picks: picks, player_props: [], player_projections: [] }, gen: { team: [], props: [] }, ...more });
    const first = mk(now - 20 * MIN, [T('Spread', 'BOS -3.5', 72, 'BOS')]), upd = mk(now - 5 * MIN, [T('Moneyline', 'BOS', 80, 'BOS')], { earlier: [first] });
    const store = { settings: { minConf: 60, totalsHigh: false } }, S = load(['mbToggle', 'mbChip', 'tagBets', 'cur'], store);
    for (const r of [first, upd]) S.tagBets(r.pred, BD, 'nba');
    Object.assign(S.cur, { key: 'nba:1', sport: 'nba', phase: 'done', watch: { id: 1, sport: 'nba' }, preds: { pre: null, live: upd, half: null, live2: null }, data: upd, liveBox: [], game: { id: 1, sport: 'nba', status: 'inprogress', period: 2, periodName: 'Q2', timeRemainingMinutes: 4, timeRemainingSeconds: 0, awayTeamScore: 56, homeTeamScore: 50, awayTeamId: 1, homeTeamId: 2 } });
    const drawn = /data-act="mbTog"/.test(S.mbChip('T1', first, null)), took = S.mbToggle(first.at, 'T1');
    check('★ on a Live-board row of a reading a later update replaced is taken (its ☆ was drawn, the tap did nothing)', drawn && took === true && ((store['mine:nba:1'] || {}).l || []).map(e => e.x).join() === 'Spread: BOS -3.5', { drawn, took, held: store['mine:nba:1'] });
    // …and the game ends off screen: both readings settled for good, the first kept under `earlier`
    const f2 = { ...first, settled: { ...won1, final: { away: 118, home: 104 } } }, u2 = { ...upd, earlier: [f2], settled: { ...won1, final: { away: 118, home: 104 } } };
    const st2 = { settings: { minConf: 60 }, 'pred:nba:1:live': u2, 'mine:nba:1': { at: now, sp: 'nba', lab: 'BOS @ DAL', l: [{ r: f2.at, ref: 'T1', p: 0, a: 0, t: f2.pred.team_picks[0], x: 'Spread: BOS -3.5', c: 72, at: f2.at + 1000, lv: 1 }, { r: u2.at, ref: 'T1', p: 0, a: 0, t: u2.pred.team_picks[0], x: 'Moneyline: BOS', c: 80, at: u2.at + 1000, lv: 1 }], rs: {} } };
    load(['mbResolve'], st2).mbResolve('nba', 1);
    check('…a mark on the replaced reading is settled from that reading\'s own settlement, kept with the one that replaced it', st2['mine:nba:1'].l.map(e => e.res).join() === 'won,won' && (st2.mybets || {}).w === 2, { l: st2['mine:nba:1'].l.map(e => [e.x, e.res || null]), rec: st2.mybets });
  });
  await part('a mark on a reading read again before the start', async () => {
    const r1 = soc(now - 5 * HOUR, [T('Total Goals', 'Under 3.5', 80)]), store = { settings: { minConf: 60 }, 'pred:soccer:1': copy(r1) };
    const S = load(['mbToggle', 'mbResolve', 'mbTick', 'cur'], store); onScreen(S, r1, sg('Scheduled', 0, 0)); S.mbToggle(r1.at, 'T1');
    // read again before the start — the same pick in the new reading — then you move to another game, and this one ends 1-0
    store['pred:soccer:1'] = { ...soc(now - 4 * HOUR, [T('Total Goals', 'Under 3.5', 78)]), settled: won1, graded: { at: now, picks: [{ ref: 'T1', type: 'team', result: 'win', confidence: 78 }], shown: { bar: 60, wins: 1, losses: 0 } } };
    onScreen(S, null, sg('Scheduled', 0, 0, { id: 2 }), 'soccer:2'); S.cur.preds = {};
    const out = S.mbResolve('soccer', 1), e = (store['mine:soccer:1'] || { l: [{}] }).l[0];
    check('★ on a pre-game reading read again since: the same bet (question, side, line) in the settled reading of the game settles it into your record', out === true && e.res === 'won' && e.f === 1 && (store.mybets || {}).w === 1, { out, e: { res: e.res, f: e.f }, rec: store.mybets });
  });
  await part('a mark settled by the firm final box', async () => {
    const r1 = soc(now - 5 * HOUR, [T('Total Goals', 'Under 3.5', 80)]), store = { settings: { minConf: 60 }, 'pred:soccer:1': copy(r1) };
    const S = load(['mbToggle', 'settleGame', 'cur'], store); onScreen(S, r1, sg('Scheduled', 0, 0)); S.mbToggle(r1.at, 'T1');
    // read again with another pick (no reading holds your bet any more), reviewed; you are on another game when Real's firm box comes
    store['pred:soccer:1'] = { ...soc(now - 4 * HOUR, [T('Match Result', 'ATA', 61, 'ATA')]), graded: { at: now, picks: [{ ref: 'T1', type: 'team', result: 'win', confidence: 61 }], shown: { bar: 60, wins: 1, losses: 0 } } };
    onScreen(S, null, sg('Scheduled', 0, 0, { id: 2 }), 'soccer:2'); S.cur.preds = {};
    const fin = sg('Final', 1, 0, { isClosed: true, isPostProcessed: true });
    S.settleGame('soccer', 1, fin, { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] } }, true);
    const e = (store['mine:soccer:1'] || { l: [{}] }).l[0];
    check('★ on a reading no slot holds any more: Real\'s firm final box settles it from the row kept with the mark (final 1-0, your Under 3.5 won)', e.res === 'won' && e.f === 1 && (store.mybets || {}).w === 1 && !(store.mybets || {}).l, { e: { res: e.res, f: e.f }, rec: store.mybets });
  });
  // ---- 9. a result is filed only on Real's final box, once firm   ---- 10. …the marks first, once
  await part('your bets filed on the firm final box', async () => {
    const rec = soc(now - 3 * HOUR, [T('Total Goals', 'Under 3.5', 80)]), firm = sg('final', 1, 0, { isPostProcessed: true });
    const mk = names => { const store = { settings: { minConf: 60 }, 'pred:soccer:1': copy(rec) }, S = load(names, store); S.tagBets(rec.pred, AL, 'soccer'); onScreen(S, rec, sg('Scheduled', 0, 0)); S.mbToggle(rec.at, 'T1'); return S; };
    const C = mk(['mbToggle', 'mbTick', 'tagBets', 'cur']);
    C.cur.game = sg('final', 1, 0); C.cur.finalBox = null; C.mbTick(); // Real's game reads final; the box this tab holds is still the last live one
    const early = copy({ res: C.store['mine:soccer:1'].l[0].res || null, rec: C.store.mybets || null });
    C.cur.finalBox = 'soccer:1'; C.cur.game = firm; C.mbTick(); // Real's final box is in, and firm
    check('your bets: nothing is filed from the last live box the moment the game reads final — only on Real\'s final box, once it is firm', early.res === null && early.rec === null && (C.store.mybets || {}).w === 1 && C.store['mine:soccer:1'].l[0].f === 1, { early, rec: C.store.mybets });
    const A = mk(['mbToggle', 'mbHtml', 'mbTick', 'tagBets', 'cur']), B = load(['mbResolve'], A.store);
    A.cur.finalBox = 'soccer:1'; A.cur.game = firm; A.mbHtml(); // the strip is drawn: this tab's copy of the marks, a second old at most
    A.store['pred:soccer:1'].settled = won1; B.mbResolve('soccer', 1); // another tab's settle round files the result…
    const one = (A.store.mybets || {}).w; A.mbTick(); // …and this tab's half-minute turn follows inside the same second
    check('…and two tabs never count one result twice (the marks are read fresh, and say "counted" before the record does)', one === 1 && A.store.mybets.w === 1 && A.store.mybets.last.length === 1, { one, rec: A.store.mybets });
    const inner = { settings: { minConf: 60 }, 'pred:soccer:2': { at: 5, sport: 'soccer', pred: { team_picks: [], player_props: [] }, settled: { firm: true, picks: [{ ref: 'T1', done: 'won' }], lines: {} } }, 'mine:soccer:2': { at: now, sp: 'soccer', l: [{ r: 5, ref: 'T1', p: 0, a: 0, t: {}, x: 'Total Goals: Over 2.5', c: 74, at: 1 }], rs: {} } };
    let full = false; const st = new Proxy(inner, { set(t, k, v) { if (full && /^mine:/.test(String(k))) throw new Error('QuotaExceededError'); t[k] = v; return true; } });
    const D = load(['mbResolve'], st); full = true; for (let i = 0; i < 3; i++) D.mbResolve('soccer', 2);
    check('…and when storage refuses the marks, nothing is counted (it was counted again on every round)', !inner.mybets, inner.mybets);
  });
  // ---- 11. old marks are let go by the game's start, never on a failed read
  await part('your bets\' clean-up', async () => {
    const line = at => [{ r: 111, ref: 'T1', p: 0, a: 0, t: { market: 'Total', pick: 'Under 47.5', confidence: 70 }, x: 'Total: Under 47.5', c: 70, at }], mark = (at, start) => ({ at, sp: 'nfl', lab: 'DAL @ PHI', l: line(at), rs: { 111: { at: 111, sport: 'nfl', start: new Date(start).toISOString(), pred: {} } } });
    const inner = { settings: { minConf: 60 }, 'mine:nfl:77': mark(now - 5.2 * DAY, now + 6 * HOUR), 'mine:nfl:78': mark(now - 9 * DAY, now - 8 * DAY), 'mine:nfl:79': mark(now - 9 * DAY, now - 8 * DAY) };
    const st = new Proxy(inner, { get(t, k) { if (k === 'mine:nfl:78') throw new Error('read failed'); return t[k]; } });
    load(['mbTick'], st).mbTick();
    check('your bets: a line marked five days before its game is kept until the game (let go by the game\'s start, not the day it was marked)', !!inner['mine:nfl:77'] && !inner['mine:nfl:79'], Object.keys(inner));
    check('…and marks that could not be read just now are never let go', !!inner['mine:nfl:78'], Object.keys(inner));
  });
  // ---- 12. "against your bet" only when the two lines cannot both win
  await part('against your bet', async () => {
    const mk = (at, tp, pp, more = {}) => ({ at, ver: 'test', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names: BD, frac: 1, fracRaw: 1, bar: 60, live: null, start: new Date(now + HOUR).toISOString(), pred: { winner: { team: 'BOS', win_probability: 60 }, projected_points: { away: 114, home: 108 }, team_picks: tp, player_props: pp, player_projections: [] }, gen: { team: [], props: [] }, ...more });
    const pre = mk(now - 40 * MIN, [T('Total Points', 'Over 215.5', 70), T('Spread', 'BOS -3.5', 64, 'BOS')], [Pp('Jalen Williams', 'Points', 'over', 20.5, 23, 18, 28, 70)]);
    const S = load(['mbToggle', 'mbSide', 'tagBets', 'cur'], { settings: { minConf: 60, totalsHigh: false }, 'pred:nba:1': pre }); S.tagBets(pre.pred, BD, 'nba');
    Object.assign(S.cur, { key: 'nba:1', sport: 'nba', phase: 'done', preds: { pre, live: null, half: null, live2: null }, data: pre, game: { id: 1, sport: 'nba', status: 'Scheduled', awayTeamId: 1, homeTeamId: 2, awayTeamScore: 0, homeTeamScore: 0, period: 0, dateTime: pre.start }, liveBox: [] });
    for (const ref of ['T1', 'T2', 'P1']) S.mbToggle(pre.at, ref);
    const live = mk(now - MIN, [T('Total Points', 'Under 210.5', 66), T('Total Points', 'Under 239.5', 72), T('Spread', 'DAL +2.5', 63, 'DAL'), T('Spread', 'DAL +9.5', 75, 'DAL')], [Pp('Jalen Williams', 'Points', 'under', 18.5, 16, 12, 20, 66), Pp('Jalen Williams', 'Points', 'under', 26.5, 23, 18, 28, 72)], { kind: 'live', live: { away: 50, home: 48, period: 'Q2', pnum: 2 } });
    S.tagBets(live.pred, BD, 'nba');
    const ag = (t, isProp) => /against your bet/.test(S.mbSide(t, isProp)), tp = live.pred.team_picks, pp = live.pred.player_props;
    check('holding Over 215.5: Under 210.5 is "against your bet", Under 239.5 is not (216 to 239 wins both)', ag(tp[0], false) && !ag(tp[1], false), [ag(tp[0], false), ag(tp[1], false)]);
    check('holding BOS -3.5: DAL +2.5 is against it, DAL +9.5 is not (Boston by 4 to 9 wins both)', ag(tp[2], false) && !ag(tp[3], false), [ag(tp[2], false), ag(tp[3], false)]);
    check('holding a player\'s Points Over 20.5: his Under 18.5 is against it, his Under 26.5 is not', ag(pp[0], true) && !ag(pp[1], true), [ag(pp[0], true), ag(pp[1], true)]);
  });
  // ---- 13. What if
  const wiGame = (sport, names, pts, tp, pp, projs, settings = { minConf: 60, totalsHigh: false }, more = {}) => {
    const rec = { at: now - 30 * MIN, ver: 'test', kind: 'pre', sport, label: `${names.a[0]} @ ${names.h[0]}`, names, frac: 1, fracRaw: 1, bar: 60, live: null, start: new Date(now + HOUR).toISOString(), pred: { winner: { team: names.a[0], win_probability: 60 }, projected_points: pts, team_picks: tp, player_props: pp, player_projections: projs }, gen: { team: [], props: [] }, ...more };
    const S = load(['wiRows', 'cur'], { settings });
    Object.assign(S.cur, { key: sport + ':9', sport, phase: 'done', preds: { pre: rec, live: null, half: null, live2: null }, data: rec, game: { id: 9, sport, status: 'Scheduled', awayTeamId: 1, homeTeamId: 2, awayTeamScore: 0, homeTeamScore: 0, period: 0, dateTime: rec.start }, liveBox: [] });
    return (W, re) => { const rows = S.wiRows(rec, { tot: 0, mar: 0, out: [], ...W }).rows; return re ? rows.find(x => re.test(x.txt)) || { d: NaN, why: 'no such row' } : rows; };
  };
  const pj = (player, team, stat, value) => ({ player, team, stats: [{ stat, value: String(value) }] });
  await part('What if: what a keeper or a pitcher allows', async () => {
    const soccer = wiGame('soccer', { a: ['ARS', 'Arsenal'], h: ['CHE', 'Chelsea'] }, { away: 1.7, home: 1.1 }, [T('Total Goals', 'Under 3.5', 70)], [Pp('Robby Keeper', 'Goals Conceded', 'under', 1.5, 1.7, 1, 3, 61), Pp('Robby Keeper', 'Saves', 'over', 2.5, 3.6, 2, 5, 66)], [pj('Robby Keeper', 'CHE', 'SV', 3.6)]);
    const up = soccer({ mar: 2 }, /Goals Conceded/), down = soccer({ mar: -2 }, /Goals Conceded/);
    check('What if: with the OTHER side a goal better, a keeper\'s "Goals Conceded Under 1.5" is less likely; with his own side a goal better, more likely', up.d < -5 && down.d > 5, { up: up.d, down: down.d });
    const mlb = wiGame('mlb', { a: ['NYY', 'Yankees'], h: ['BOS', 'Red Sox'] }, { away: 4.8, home: 4.1 }, [T('Total Runs', 'Over 7.5', 64)], [Pp('Garry Ace', 'Earned Runs', 'under', 2.5, 2.1, 1, 4, 64)], [pj('Garry Ace', 'NYY', 'K', 7.4)]);
    const his = mlb({ mar: 2 }, /Earned Runs/), theirs = mlb({ mar: -2 }, /Earned Runs/);
    check('…a pitcher\'s "Earned Runs Under 2.5" likewise follows the runs of the side he faces', his.d > 5 && theirs.d < -5, { his: his.d, theirs: theirs.d });
    const nhl = wiGame('nhl', { a: ['TOR', 'Maple Leafs'], h: ['MTL', 'Canadiens'] }, { away: 3.4, home: 2.7 }, [T('Total Goals', 'Over 5.5', 62)], [Pp('Nick Center', 'Blocked Shots', 'over', 0.5, 0.9, 0, 2, 61)], [pj('Nick Center', 'MTL', 'G', 0.3)]);
    const blk = nhl({ tot: 10 }, /Blocked Shots/), blk2 = nhl({ mar: 2 }, /Blocked Shots/);
    check('…"Blocked Shots" is a defender\'s number: left as read, not moved with the score as shots are', blk.d === 0 && blk2.d === 0 && /left as read/.test(blk.why), { d: [blk.d, blk2.d], why: blk.why });
  });
  await part('What if: a player out, your bar', async () => {
    const nba = wiGame('nba', BD, { away: 114, home: 108 }, [T('Spread', 'BOS -3.5', 64, 'BOS')], [Pp('Jay Ess', 'Points', 'over', 27.5, 30, 24, 36, 68), Pp('Bee Tee', 'Points', 'over', 21.5, 24, 19, 29, 68), Pp('Luke Dee', 'Points', 'under', 33.5, 30, 24, 36, 67)], [pj('Jay Ess', 'BOS', 'PTS', 30), pj('Bee Tee', 'BOS', 'PTS', 24), pj('Luke Dee', 'DAL', 'PTS', 30)]);
    const out = { out: ['Jay Ess'] }, own = nba(out, /Jay Ess/), mate = nba(out, /Bee Tee/), other = nba(out, /Luke Dee/), side = nba(out, /BOS -3\.5/);
    check('What if a player is out: his own lines are off and his side\'s score lines fall — a team-mate\'s scoring prop is not priced lower for it (who picks up his points is a reading\'s call)', own.off === true && side.d < -10 && mate.d === 0, { own: own.off, side: side.d, mate: mate.d });
    check('…a scoring prop that simply does not move is not called "not a scoring number"', other.d === 0 && !other.why && !mate.why, { other: other.why, mate: mate.why });
    const gen = { v: 1, team: [{ gen: 1, market: 'Total Points', team: 'game', counts: 'score', pick: 'Under 239.5', projection: 222, confidence: 90, alt_pick: '', alt_confidence: 0, reason: 'From', against: 'x', still_open: true }, { gen: 1, market: 'Spread', team: 'DAL', counts: 'score', pick: 'DAL +12.5', projection: 6, confidence: 80, alt_pick: '', alt_confidence: 0, reason: 'From', against: 'x', still_open: true }], props: [] };
    const at75 = wiGame('nba', BD, { away: 114, home: 108 }, [T('Spread', 'BOS -3.5', 64, 'BOS'), T('Moneyline', 'BOS', 78, 'BOS')], [Pp('Jay Ess', 'Points', 'over', 27.5, 30, 24, 36, 68)], [pj('Jay Ess', 'BOS', 'PTS', 30)], { minConf: 75, totalsHigh: false }, { gen })({ mar: -2 }).map(x => x.txt);
    check('What if prices the cards at your bar now (75) — not the bar the reading was made at (60)', at75.includes('Moneyline: BOS') && !at75.some(x => /BOS -3\.5|Jay Ess/.test(x)), at75);
    check('…the panel\'s own lines at your bar among them', at75.includes('Total Points: Under 239.5') && at75.includes('Spread: DAL +12.5'), at75);
  });
  // ---- 14. the second opinion's notice
  await part('the second opinion\'s notice', async () => {
    const mk = (more = {}) => ({ at: now - 10 * MIN, ver: 'test', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names: BD, frac: 1, fracRaw: 1, bar: 60, live: null, deep: true, start: new Date(now + 2 * HOUR).toISOString(),
      pred: { winner: { team: 'BOS', win_probability: 60 }, projected_points: { away: 114, home: 108 }, team_picks: [T('Total Points', 'Over 215.5', 70), T('Spread', 'BOS -3.5', 64, 'BOS'), T('Total Points', 'Over 219.5', 40), T('1st Half Total Points', 'Over 108.5', 35), T('BOS Team Total', 'Over 112.5', 45, 'BOS', 'score', { alt_pick: 'Over 110.5', alt_confidence: 52 })],
        player_props: [Pp('Jay Ess', 'Points', 'over', 27.5, 30, 24, 36, 68), Pp('Luke Dee', 'Points', 'under', 33.5, 30, 24, 36, 67)], player_projections: [] }, gen: { team: [], props: [] }, ...more });
    const g9 = { id: 9, sport: 'nba', status: 'Scheduled', awayTeamId: 1, homeTeamId: 2, awayTeamScore: 0, homeTeamScore: 0, period: 0 };
    const second = (a, h) => ({ winner: { team: 'BOS', win_probability: 58 }, projected_points: { away: a, home: h }, player_projections: [pj('Jay Ess', 'BOS', 'PTS', 30), pj('Luke Dee', 'DAL', 'PTS', 30)] });
    const S = load(['op2Compare', 'op2Note', 'op2Mark'], { settings: { minConf: 60, totalsHigh: false } });
    const op = S.op2Compare(mk(), second(110.8, 105.8), g9), txt = strip(S.op2Note(mk({ op2: op })));
    check('the second opinion\'s notice counts the cards on the panel at your bar ("1 of the 4 lines at your bar") — not every pick and safer line of the reading', /\b1 of the 4 lines at your bar is 10\+ points less likely/.test(txt) && !!S.op2Mark('T1', mk({ op2: op })), txt);
    check('…every priced line\'s move is kept with the reading (the ones that moved little, the props)', ['T1', 'T2', 'P1', 'P2'].every(r => Number.isFinite(op.rows[r])) && op.rows.T2 > -10, op.rows);
    const z = strip(S.op2Note(mk({ op2: S.op2Compare(mk(), second(113.8, 108), g9) })));
    check('…a total a fifth of a point lower prints "0 against the first", never "-0"', /\(0 against the first\)/.test(z) && !/\(-0 /.test(z), z);
  });
  // ---- 15. late news' words and counts
  await part('late news\' words', async () => {
    const S = load(['lnDiff', 'lnNote', 'lnMark', 'lnKind', 'lnSnap', 'cur'], { settings: { minConf: 60 } }); S.cur.game = game; S.cur.sport = 'nba';
    const rec = lnRec(), n0 = rec.news0, withKai = st => S.lnSnap({ game, players: { players: list0.map(p => (p.id === 22 ? { ...p, injuryStatus: st } : p)) } }, 'nba');
    const q = { ...rec, news: { at: now, items: S.lnDiff(n0, withKai('Questionable'), rec) } }, gone = { ...rec, news: { at: now, items: S.lnDiff(n0, withKai(''), rec) } };
    const kai = rec.pred.player_props[3], tq = strip(S.lnNote(q)), tg = strip(S.lnNote(gone));
    check('late news: Out → Questionable reads "is no longer listed out — now Questionable (was Out)", never "is back"', /Kai Eye \(DAL\) is no longer listed out — now Questionable \(was Out\)/.test(tq) && !/is back/.test(tq), tq);
    check('…a player gone from the list reads "is no longer listed as out (was Out)"', /Kai Eye \(DAL\) is no longer listed as out \(was Out\)/.test(tg) && !/is back/.test(tg), tg);
    check('…and his card\'s mark says the same ("now Questionable" / "no longer listed out")', /late news: now Questionable/.test(S.lnMark(kai, q)) && /late news: no longer listed out/.test(S.lnMark(kai, gone)), [strip(S.lnMark(kai, q)), strip(S.lnMark(kai, gone))]);
    check('Real\'s status words: GTD and DTD are in doubt; IL, "10-Day IL" and a bare "Injured" are out', ['GTD', 'DTD'].every(x => S.lnKind(x) === 'q') && ['IL', '10-Day IL', 'Injured', 'Injured List'].every(x => S.lnKind(x) === 'out') && S.lnKind('Illness') === 'other', ['GTD', 'DTD', 'IL', '10-Day IL', 'Injured'].map(S.lnKind));
    // "N of this reading's lines are his": the cards shown at the bar (70 here) — one of his eight lines from 50%
    const S7 = load(['lnDiff', 'lnSnap', 'cur'], { settings: { minConf: 70 } }), lp7 = (market, line, confidence, more = {}) => ({ player: 'Jay Ess', market, pick: 'over', line: String(line), confidence, projection: line + 2, reason: 'r', against: 'a', ...more });
    const r7 = { at: now - 30 * MIN, kind: 'pre', sport: 'nba', names: BD, bar: 70, live: null, gen: { v: 1, team: [], props: ['Rebounds', 'Assists', 'Threes Made', 'Pts + Reb', 'Pts + Ast', 'Steals'].map((m, i) => lp7(m, 5.5 + i, 52 + i, { gen: 1, alt_line: '', alt_confidence: 0, still_open: true })) },
      pred: { team_picks: [], player_props: [lp7('Points', 27.5, 74), lp7('Points + Assists', 33.5, 55)], player_projections: [{ player: 'Jay Ess', team: 'BOS', stats: [] }] } };
    Object.assign(S7.cur, { key: 'nba:7', sport: 'nba', game, data: r7, preds: { pre: r7 } });
    const d7 = S7.lnDiff(S7.lnSnap({ game, players: { players: list0 } }, 'nba'), S7.lnSnap({ game, players: { players: list1 } }, 'nba'), r7);
    check('"N of this reading\'s lines are his" counts the cards the panel shows at your bar (1), not every line of his from 50% (8)', d7.length >= 1 && d7[0].name === 'Jay Ess' && d7[0].lines === 1, d7[0]);
    // soccer: the eleven posted since the reading
    const sgame = { id: 3, sport: 'soccer', status: 'Scheduled', dateTime: game.dateTime, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'ATA', name: 'Atalanta' }, homeTeam: { key: 'LEC', name: 'Lecce' } };
    const el = Array.from({ length: 11 }, (_, i) => ({ id: 100 + i, firstName: 'Starter', lastName: 'No' + i })), bench = [{ id: 150, firstName: 'Marco', lastName: 'Verde' }];
    const s0 = S.lnSnap({ game: sgame, players: { players: [] } }, 'soccer'), s1 = S.lnSnap({ game: sgame, players: { players: [] }, stats: { gameBoxScore: { teamBoxScores: [{ teamId: 1, lineup: Object.fromEntries(el.map((q, i) => [i + 1, q])), bench }] } } }, 'soccer');
    const sp = name => ({ player: name, market: 'Shots', pick: 'over', line: 1.5, confidence: 70, reason: 'r', against: 'a' }), srec = { at: now, kind: 'pre', sport: 'soccer', names: AL, bar: 60, live: null, pred: { team_picks: [], player_props: [sp('Marco Verde'), sp('Gianni Azzurro')], player_projections: [pj('Marco Verde', 'ATA', 'MIN', 80), pj('Gianni Azzurro', 'ATA', 'MIN', 85)] } };
    const ds = S.lnDiff(s0, s1, srec).filter(x => x.kind === 'bench').map(x => x.name);
    check('soccer: "not in the starting eleven" only for a player Real\'s own lists know under that name (on its bench) — a name written another way is not news', ds.join() === 'Marco Verde', ds);
  });
  // ---- 16. the live-chance bands
  await part('live chances: a band from enough games', async () => {
    const store = { settings: { minConf: 60 } }, S = load(['l2Batch', 'l2Shift'], store);
    for (let g = 1; g <= 4; g++) S.l2Batch('nba', [['live:half', 65, true], ['live:half', 65, false]], `lc|nba|${g}`); // four games on the mark at 65%
    S.l2Batch('nba', Array.from({ length: 12 }, () => ['live:half', 85, false]), 'lc|nba|5'); // the fifth: twelve lines at 85%, one blow-out, lost together
    const one = S.l2Shift('nba', 'live:half', 85, true), b = copy(store['learn2:nba'].f['live:half'].b[8]);
    for (let g = 6; g <= 24; g++) S.l2Batch('nba', [['live:half', 85, false], ['live:half', 85, false]], `lc|nba|${g}`); // (R-066: a band of 20 games; 5 before)
    const five = S.l2Shift('nba', 'live:half', 85, true);
    check('live chances: twelve lines of ONE game in a band correct nothing, though the checkpoint has its five games — the band itself must come from twenty (R-066: five before), 6 points at most', one === 0 && b.g === 1 && five === -6, { one, b, five });
  });
  await part('live chances: kept until they can be filed', async () => {
    const lc = (at = now) => ({ at, c: { 'live:q1': [[5, 'T1', 70], [5, 'T2', 60]] } }), rd = (more = {}) => ({ at: 5, sport: 'soccer', pred: { team_picks: [], player_props: [] }, settled: { firm: true, picks: [{ ref: 'T1', done: 'won' }], lines: {} }, ...more });
    const inner = { settings: { minConf: 60 }, 'livec:soccer:1': lc(), 'pred:soccer:1': rd({ graded: { at: now, picks: [{ ref: 'T1', result: 'win' }, { ref: 'T2', result: 'loss' }] } }) };
    let failing = true; const st = new Proxy(inner, { get(t, k) { if (failing && k === 'learn2:soccer') throw new Error('read failed'); return t[k]; } });
    const S = load(['lcResolve'], st), out = S.lcResolve('soccer', 1), kept = !!inner['livec:soccer:1'];
    failing = false; S.lcResolve('soccer', 1);
    check('live chances: when the second learner cannot be read just then, the game\'s kept chances stay for the next round — and are filed then', out === false && kept && !inner['livec:soccer:1'] && ((inner['learn2:soccer'] || {}).f || {})['live:q1']?.n === 2, { out, kept, f: (inner['learn2:soccer'] || {}).f });
    // settled by the box (T1), one line only the review can grade (T2), the review still to come
    const st2 = { settings: { minConf: 60 }, 'livec:soccer:1': lc(), 'pred:soccer:1': rd() }, S2 = load(['lcResolve'], st2), early = S2.lcResolve('soccer', 1), waits = !!st2['livec:soccer:1'] && !st2['learn2:soccer'];
    st2['pred:soccer:1'].graded = { at: now, picks: [{ ref: 'T1', result: 'win' }, { ref: 'T2', result: 'loss' }] }; S2.lcResolve('soccer', 1);
    const F = ((st2['learn2:soccer'] || {}).f || {})['live:q1'] || {};
    check('…while a line is still open and its reading not yet reviewed, the box\'s settlement waits for the review — then both lines are filed', early === false && waits && F.n === 2 && F.w === 1 && !st2['livec:soccer:1'], { early, waits, F });
    // …and a game never reviewed: the clean-up files what is known before letting the chances go
    const st3 = { settings: { minConf: 60 }, 'livec:soccer:1': lc(now - 4 * DAY), 'pred:soccer:1': rd() }; load(['lcTick'], st3).lcTick();
    const F3 = ((st3['learn2:soccer'] || {}).f || {})['live:q1'] || {};
    check('…the clean-up after three days files what is known (the box\'s line) before it lets the kept chances go', !st3['livec:soccer:1'] && F3.n === 1 && F3.w === 1, { left: !!st3['livec:soccer:1'], F3 });
  });
  // ---- 17. a slimmed reading still shows its combos' record
  await part('a slimmed reading\'s combos', async () => {
    const z = (w, l) => ({ w, l, r: 0, o: 0 }), gsgp = { sug: z(2, 1), under: z(0, 0), mine: z(1, 0), demon: { ...z(0, 0), hit: 0 }, rows: [{ id: 'a', w: 'best', c: 61, refs: ['T1', 'gT2'], done: 'won', legs: ['won', 'won'] }, { id: 'm', w: 'mine', c: 40, refs: ['T1', 'gP3'], done: 'won', legs: ['won', 'won'] }] };
    const store = { settings: { minConf: 60 }, 'pred:nba:1': { at: now - 50 * DAY, ver: '1.57.0', kind: 'pre', sport: 'nba', names: BD, bar: 60, pred: { team_picks: [T('Total', 'Over 210.5', 70)], player_props: [] },
      gen: { team: [{ market: 'Spread', pick: 'BOS -3.5', confidence: 64 }, { market: 'Total', pick: 'Under 230.5', confidence: 66 }], props: [{ player: 'A', market: 'Points', line: '10.5', pick: 'over', confidence: 61 }, { player: 'B', market: 'Points', line: '11.5', pick: 'over', confidence: 61 }, { player: 'C', market: 'Rebounds', line: '6.5', pick: 'over', confidence: 63 }] }, sgp: { v: 1, bar: 60, list: [{ id: 'a' }], leg: {}, ok: [] },
      graded: { at: now - 40 * DAY, picks: [{ ref: 'T1', type: 'team', result: 'win', confidence: 70 }], learned: 1, learn: { sv: 1, kind: 'pre' }, gen: { w: 3, l: 1, p: 0, team: { w: 1, l: 0 }, props: { w: 2, l: 1 } }, sgp: gsgp, shown: { bar: 60, wins: 1, losses: 0 } } } };
    const S = load(['learnWalkStep', 'sgpResHtml'], store); while (S.learnWalkStep()) { /* the day's walk slims it */ }
    const a = store['pred:nba:1'], txt = strip(S.sgpResHtml(a.graded.sgp, a));
    check('a reading slimmed a month after its review still shows its combos\' record on the Results tab — a leg that was one of the panel\'s own lines named as that, never a bare ref', !!a.slim && !a.sgp && /Same-game combos: the panel's 2-1/.test(txt) && /yours 1-0/.test(txt) && /one of the panel's own lines/.test(txt) && !/\bg[TP]\d/.test(txt), txt);
  });
  // ---- 18. 📈's colour: said against hit over the same picks
  await part('📈\'s colours', async () => {
    const store = { settings: { minConf: 60, learn: true }, 'learn:nba': { games: 300, rec: { total: { w: 200, l: 100, p: 0 } }, calib: {}, shown: { w: 200, l: 100 } } }, S = load(['updateLearn', 'recTone', 'recSaid'], store);
    for (let i = 1; i <= 5; i++) { const at = now - (20 - i) * DAY; // five 90% totals since 1.58, all won, onto a record of 200-100 from before it
      S.updateLearn('nba', 'pre', { picks: [{ ref: 'T1', type: 'team', result: 'win', confidence: 90 }], projections: [], misses: [] }, { at, ver: '1.58.0', kind: 'pre', sport: 'nba', bar: 60, live: null, names: BD, start: new Date(at + HOUR).toISOString(), pred: { winner: { team: 'BOS', win_probability: 61 }, team_picks: [T('Total Points', 'Over 210.5', 90)], player_props: [] } }, `pred:nba:${i}`, at + 5 * HOUR); }
    const r = store['learn:nba'].rec.total;
    check('📈: a market 200-100 before 1.58, then five 90% picks that all won, is green — what its picks said is held against how THOSE picks did, not the lifetime rate', r.w === 205 && r.sn === 5 && S.recSaid(r) === 90 && S.recTone(r) === 'over' && S.recTone({ w: 205, l: 100, s: 450, sn: 5, sw: 3 }) === 'under', r);
  });
  // ---- 19. the scorecard's "last two weeks"
  await part('the scorecard\'s warning', async () => {
    const S = load(['scWarn', 'scWeek'], { settings: {} }), b = (sw, sl) => ({ n: 10, sw, sl, ss: 0, sn: 0, ww: 0, wl: 0 });
    const card = first => { const w = {}; for (let i = first + 7; i >= first; i--) w[S.scWeek(now - i * 7 * DAY)] = { nfl: i <= first + 1 ? b(10, 15) : b(24, 6) }; return { w, v: {} }; }; // eight weeks, the last two 20-30 after 144-36
    const inSeason = S.scWarn('nfl', card(0)), off = S.scWarn('nfl', card(18));
    check('the scorecard: "the last two weeks\' picks…" is said in season, and not of a sport whose last readings were 18 weeks ago', inSeason.length === 1 && /last two weeks/.test(inSeason[0]) && off.length === 0, { inSeason, off });
  });
  // ---- 20. tools/backtest.js (with V158_FILE the tool is the one beside this test unless V158_TOOL names an older copy — without it these two are left out)
  if (process.env.V158_FILE && !process.env.V158_TOOL) console.log('      (tools/backtest.js: not run on an older copy of the script alone — V158_TOOL=<an older tools/backtest.js> runs its two checks)');
  else await part('tools/backtest.js', async () => {
    const store = { settings: { minConf: 60 } }, at = path.join(__dirname, '..', 'tools', 'backtest.js'), f = path.join(os.tmpdir(), `v158-review-pack-${process.pid}.json`);
    for (let i = 0; i < 24; i++) { const t = now - (40 - i) * DAY; store[`pred:nba:${100 + i}`] = { at: t, ver: '1.58.0', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names: BD, bar: 60, frac: 1, fracRaw: 1, live: null, start: new Date(t + HOUR).toISOString(), model: 'm',
      pred: { winner: { team: 'BOS', win_probability: 61 }, projected_points: { away: 112, home: 108 }, team_picks: [T('Spread', 'BOS -3.5', 64, 'BOS')], player_props: [{ ...lp('Jay Ess', 'Points', 'over', 27.5, 70), against_own: 84 }, { ...lp('Luke Dee', 'Assists', 'under', 8.5, 48), against_own: 80 }], player_projections: [] },
      graded: { at: t + 5 * HOUR, picks: [{ ref: 'W', type: 'winner', result: i % 3 ? 'win' : 'loss', confidence: 61 }, { ref: 'T1', type: 'team', result: i % 2 ? 'win' : 'loss', confidence: 64 }, { ref: 'P1', type: 'prop', result: i % 3 ? 'loss' : 'win', confidence: 70 }, { ref: 'P2', type: 'prop', result: 'win', confidence: 48 }], shown: { bar: 60, wins: 2, losses: 1 }, learn: { kind: 'pre' }, learned: 1 } }; }
    fs.writeFileSync(f, load(['btPack'], store).btPack().txt);
    // (an older copy of the tool is run in the tool's own place, so its require of ../tests/_script still finds the loader)
    const run = (...a) => (process.env.V158_TOOL ? spawnSync(process.execPath, ['-e', `const M = require('module'), m = new M(${JSON.stringify(at)}); m.filename = ${JSON.stringify(at)}; m.paths = M._nodeModulePaths(${JSON.stringify(path.dirname(at))}); process.argv = [process.argv[0], ${JSON.stringify(at)}, ...${JSON.stringify([f, ...a])}]; m._compile(require('fs').readFileSync(${JSON.stringify(process.env.V158_TOOL)}, 'utf8'), ${JSON.stringify(at)});`], { encoding: 'utf8' }) : spawnSync(process.execPath, [at, f, ...a], { encoding: 'utf8' }));
    try {
      const x = run('--set', 'TOT_BAR=60'), y = run('--set', 'OP2_GAP=3', '--set', 'CAL_READS=40');
      check('tools/backtest.js --set with a number the replayed check never reads (TOT_BAR, OP2_GAP) says so and prints no "with TOT_BAR=…" line; one it does read (CAL_READS) is tried', /--set TOT_BAR: .*never reads TOT_BAR/.test(x.stderr) && !/with TOT_BAR=/.test(x.stdout) && /rules as they are/.test(x.stdout) && /--set OP2_GAP: .*never reads OP2_GAP/.test(y.stderr) && /with CAL_READS=40/.test(y.stdout) && !/OP2_GAP=/.test(y.stdout), { x: [x.stderr.trim().slice(0, 160), (/.*with TOT_BAR.*/.exec(x.stdout) || [''])[0].trim()], y: y.stderr.trim().slice(0, 160) });
      let R = null; try { R = JSON.parse(run('--json').stdout); } catch { R = null; }
      const sum = o => Object.values(o || {}).reduce((q, t) => q + t.n, 0);
      check('…its first section counts a pick Claude put at 80% that the projection\'s check took under 50% (the biggest moves) — under 50% it is in no band and at no bar', !!R && R.steps.claude.n === 96 && sum(R.bands) === 72, R && { claude: R.steps.claude.n, bands: sum(R.bands) });
    } finally { try { fs.unlinkSync(f); } catch { /* the temp folder's own */ } }
  });
  Date.now = realNow;
  console.log(`${n} checks, ${bad} wrong`); if (bad) process.exitCode = 1;
  process.exit(bad ? 1 : 0);
})();
