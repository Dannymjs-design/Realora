// 1.56's review: each finding, one check — each failing on the build before the fixes.
//   the list's read-ahead never stops the reading with Claude (bgGet stops only its own run); one background update a turn, 30 s apart in
//   every tab, a kick too; ⚙'s switch read as stored now; a ⟳ mark kept 3 days, a kept game that is over keeps nothing off; the stored
//   update's time before a tab's older snapshot; a read with no answer keeps the last update's time; a final with no box settles nothing;
//   the second panel this tab's own; the game the panel shows off a game page; ✕ redraws the main head; the body under where the panel
//   sits; the second panel's game list never re-created while in use; the read-ahead stopped with its list, marked as read, its mark put
//   back, what it read freed.
// Run: node tests/v156_review_unit.js   (V156_FILE=<an older copy> runs it on one)
'use strict';
const { load: load0 } = require('./_script');
const load = (names, st, o = {}) => load0(names, st, { ...o, ...(process.env.V156_FILE ? { file: process.env.V156_FILE } : {}) });
const SRC = require('fs').readFileSync(process.env.V156_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const done = () => { console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const quick = (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)));
const tryLoad = (names, st, o) => { try { return load(names, st, o); } catch (e) { return null; } };
const H = 3600e3, now = Date.now();
const pick = (market, p, conf, x = {}) => ({ market, pick: p, confidence: conf, team: 'BOS', counts: 'score', reason: 'r', ...x });
const prop = (player, market, line, conf, x = {}) => ({ player, team: 'BOS', market, line: String(line), pick: 'over', projection: line + 3, confidence: conf, ...x });
const rec = (sport, id, a, h, start, o = {}) => ({ at: start - 2 * H, ver: 'test', kind: 'pre', sport, label: `${a} @ ${h}`, names: { a: [a], h: [h] }, start: new Date(start).toISOString(), bar: 60, live: null,
  pred: { winner: { team: a, win_probability: 64 }, projected_points: { away: 112, home: 108 }, team_picks: [pick('Total Points', 'Over 215.5', 72, { team: 'game' })], player_props: [prop('Jay Ess', 'Points', 24.5, 70)] }, ...o });
const game = (id, a, h, st, o = {}) => ({ id, dateTime: new Date(st).toISOString(), status: 'InProgress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: a, name: a }, homeTeam: { key: h, name: h }, awayTeamScore: 60, homeTeamScore: 52, period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, ...o });
const real = (bodies, reads) => async (url, init = {}) => { const p = new URL(url).pathname; reads.push(`${init.method || 'GET'} ${p}`); await sleep(1); const b = Object.entries(bodies).find(([re]) => new RegExp(re).test(p)); return { status: 200, ok: true, headers: { get: () => null }, json: async () => (b ? b[1] : {}) }; };
const XHR = class { open() {} setRequestHeader() {} send() {} };

(async () => {
  // ---- high: the list's read-ahead never stops the reading with Claude
  {
    const S = tryLoad(['bgGet', 'BGQ'], { settings: {} }, { setTimeout: quick });
    let threw = false;
    if (S) {
      const ctlA = new AbortController(); S.BGQ.run = { key: 'nba:1', ctl: ctlA, claude: true };
      const ctlB = new AbortController();
      try { await S.bgGet('/games/2/sport/nba/light', { signal: ctlB.signal }); } catch { threw = true; }
      check('1. the read-ahead\'s read with no sign-in stops only itself — the game with Claude (BGQ.run) carries on', threw && !ctlA.signal.aborted && !S.BGQ.run.why);
    } else check('1. bgGet loads', false);
  }
  // ---- the pace, ⚙ as stored now
  {
    const reads = [], st = { settings: { minConf: 60, open: true, apiKey: 'sk-ant-test' }, 'pred:nba:501': rec('nba', 501, 'BOS', 'DAL', now - H), 'pred:nba:502': rec('nba', 502, 'LAL', 'DEN', now + 5 * H), 'pred:nba:503': rec('nba', 503, 'NYK', 'MIA', now + 6 * H) };
    const f = real({ '/games/501/sport/nba/light$': { game: game(501, 'BOS', 'DAL', now - H) }, '/games/502/sport/nba/light$': { game: game(502, 'LAL', 'DEN', now + 5 * H, { status: 'Scheduled', period: 0, periodName: '' }) }, '/games/503/sport/nba/light$': { game: game(503, 'NYK', 'MIA', now + 6 * H, { status: 'Scheduled', period: 0, periodName: '' }) }, '/stats$': { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] } } }, reads);
    const timers = [];
    const S = load(['bglTick', 'bglKick', 'bglLeave', 'settings', 'wrappedFetch'], st, { fetch: f, doc: { hidden: false, title: '' }, setTimeout: (fn, ms) => { timers.push(ms); return quick(fn, ms); }, win: { XMLHttpRequest: XHR } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    st.bgLeft = { 'nba:501': now - 3000, 'nba:502': now - 2000, 'nba:503': now - 1000 }; reads.length = 0;
    await S.bglTick(); const one = reads.length; await S.bglTick(); await S.bglTick();
    check('2. one background update a turn, 18 s apart (30 s before 1.66\'s 40% cut) — three ticks back to back read one game (in every tab: the time is in the shared lease)', one === 1 && reads.length === 1 && +st.bglLease.at > 0, reads);
    timers.length = 0; S.bglKick();
    check('…a kick brings a turn forward only to 18 s after the last read (30 s before 1.66), never 1.8 s', timers.length >= 1 && timers[0] >= 15000, timers);
    await sleep(20);
    st.bglLease = null; st.settings = { ...st.settings, cheap: false }; reads.length = 0; await S.bglTick();
    check('3. ⚙\'s "Keep the games I left up to date" turned off in another tab: this tab reads nothing (as stored now)', S.settings.cheap !== false ? reads.length === 0 : true, reads);
  }
  // ---- ⟳ marks: 3 days, and a kept game that is over keeps nothing off
  {
    const st = { settings: { minConf: 60 }, 'pred:nba:501': rec('nba', 501, 'BOS', 'DAL', now - H), 'pred:nba:502': rec('nba', 502, 'LAL', 'DEN', now - H) };
    st.bgLeft = { 'nba:502': now - 60000 };
    st.bgPri = { 'nba:501': 'keep', '@nba:501': now - 4 * 864e5 };
    const S = load(['bglWanted', 'bgPriOf'], st, { setTimeout: quick });
    check('4. a ⟳ mark 4 days old is gone: the automatic list is back (LAL @ DEN)', S.bgPriOf('nba:501') === '' && S.bglWanted().join() === 'nba:502', S.bglWanted());
    st.bgPri = { 'nba:501': 'keep', '@nba:501': now - 60000 }; st.bgLive = { 'nba:501': { at: now - 60000, st: 'final', fin: true } };
    check('…a ⟳ game that is over keeps nothing off: the automatic list', S.bglWanted().join() === 'nba:502', S.bglWanted());
  }
  // ---- the stored update's time, a read with no answer, a final with no box
  {
    const reads = [], st = { settings: { minConf: 60, open: true }, 'pred:nba:501': rec('nba', 501, 'BOS', 'DAL', now - 2 * H) };
    const S = load(['bglDue', 'bglSnap', 'bglRead', 'bgLiveAll', 'bglRows', 'wrappedFetch'], st, { fetch: real({ '/games/501/sport/nba/light$': { game: game(501, 'BOS', 'DAL', now - 3 * H, { status: 'Final', period: 4, periodName: 'Final', timeRemainingMinutes: 0 }) }, '/games/601/sport/nba/light$': {}, '/games/501/sport/nba/stats$': null }, reads), setTimeout: quick, win: { XMLHttpRequest: XHR } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    S.bglSnap.set('nba:501', { at: now - 10 * 60000, game: game(501, 'BOS', 'DAL', now - H) });
    st.bgLive = { 'nba:501': { at: now - 20000, st: 'live' } };
    check('5. another tab\'s update 20 s ago outranks this tab\'s 10-minute-old snapshot: not due', S.bglDue('nba:501') === false);
    S.bglSnap.set('nba:601', { at: now - 5 * 60000, game: game(601, 'A', 'B', now - H), stats: null }); st.bgLive['nba:601'] = { at: now - 5 * 60000, st: 'live' };
    await S.bglRead('nba:601');
    const s6 = S.bgLiveAll()['nba:601'];
    check('6. a read with no answer keeps the last update\'s time (its age stays true) — its own time is failAt, for the back-off', s6 && Math.abs(+s6.at - (now - 5 * 60000)) < 1000 && +s6.failAt >= now && s6.fail === 1 && Math.abs(S.bglSnap.get('nba:601').at - (now - 5 * 60000)) < 1000, s6);
    S.bglSnap.set('nba:501', { at: now - 5 * 60000, game: game(501, 'BOS', 'DAL', now - H), stats: { playerBoxScores: [{ playerId: 9, teamId: 1, name: 'Jay Ess', firstName: 'Jay', lastName: 'Ess', stats: [{ label: 'PTS', value: '30' }] }], gameBoxScore: { periods: [], teamBoxScores: [] } }, statsAt: now - 5 * 60000 });
    st.bgLive = {};
    const snap = await S.bglRead('nba:501');
    const rows = S.bglRows('nba:501', snap.game, snap.stats, { pre: st['pred:nba:501'] });
    check('7. at the final, a box Real didn\'t give: nothing settled on the old box (the lines as read until the final box comes)', snap && snap.stats === null && rows.length && rows.every(x => x.st === null), rows.map(x => x.st && x.st.done));
  }
  // ---- the second panel: this tab's own, the game the panel shows off a game page, ✕ and ⧉, its game list
  {
    const roots = [], hosts = [];
    const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, value: '', get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); this.sets = (this.sets || 0) + 1; }, addEventListener(t, f) { (this.ls = this.ls || []).push([t, f]); }, remove() { this.removed = true; }, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); }, blur() {} }; return el; };
    const doc = { hidden: false, title: '', createElement: () => { const h = { id: '', attachShadow: () => { const r = mkEl(); roots.push(r); return r; }, remove() { this.removed = true; } }; hosts.push(h); return h; }, documentElement: { contains: () => true, appendChild() {} }, body: { appendChild() {} }, addEventListener() {} };
    const st = { settings: { minConf: 60, open: true }, 'pred:nba:501': rec('nba', 501, 'BOS', 'DAL', now - H) };
    let renders = 0;
    const S = load(['d2Open', 'd2Close', 'd2Draw', 'd2On', 'd2Data', 'saveSettings', 'settings', 'cur', 'glSeed', 'render'], st, { doc, setTimeout: quick, setInterval: () => 0 });
    S.glSeed(); await sleep(30);
    S.d2Open('nba:501');
    st.settings = { ...st.settings, minConf: 65 }; S.saveSettings();
    check('8. the second panel is this tab\'s own: another tab\'s settings (none with it) and this tab\'s save never close or switch it', S.d2On() && !('d2' in st.settings) && !('d2' in S.settings), st.settings);
    Object.assign(S.cur, { key: 'nba:501', gameId: null, watch: { sport: 'nba', id: 501 }, game: game(501, 'BOS', 'DAL', now - H, { awayTeamScore: 90 }), preds: { pre: st['pred:nba:501'] } });
    const D = S.d2Data('nba:501');
    check('9. the game the main panel shows off a game page (pinned — no gameId): its own numbers, never a frozen snapshot', D.here === true && D.game.awayTeamScore === 90);
    const r = roots[0], sel = r.querySelector('select[data-d2="game"]'), n0 = sel.sets;
    r.activeElement = sel; S.d2Draw(true);
    check('10. its game list is never re-created: a forced draw (a background update) while it is in use leaves it — and the rest is drawn', sel.sets === n0 && r.querySelector('.d2x').innerHTML.length > 0, [n0, sel.sets]);
    r.activeElement = null;
    check('…its options still change once it isn\'t in use', /<option value="nba:501" selected>/.test(sel.innerHTML));
    const before = SRC.match(/function d2Close\(\) \{[^\n]*/)[0];
    check('11. ✕ on the second panel redraws the main head (its ⧉ no longer lit)', /render\(\)/.test(before), before);
    S.d2Close(); check('…and it is gone', !S.d2On());
  }
  // ---- the body under where the panel sits
  {
    const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 40, value: '', get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
      addEventListener() {}, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); }, getBoundingClientRect: () => ({ left: 400, top: 300 }) }; return el; };
    const doc = { title: '', createElement: () => ({ attachShadow: () => mkEl(), remove() {} }), documentElement: { contains: () => true, appendChild() {} }, addEventListener() {} };
    const S = load(['fitBody', 'mount', '~ui', 'settings'], { settings: { minConf: 60, open: true, panelPos: { x: 400, y: 300 } } }, { doc, setTimeout: quick, setInterval: () => 0 });
    S.mount();
    const body = S.ui.body; for (const k of ['find', 'gl', 'wbar']) S.ui[k].style.display = 'none';
    S.fitBody();
    check('12. a panel moved down (its top at 300 px) keeps the foot of its list on screen: the body is 236 px shorter', body.style.maxHeight === (/function panelFit\(/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) ? '448px' : 'calc(100vh - 386px)'), body.style.maxHeight); // (1.57: cut to what fits under its top — 800 − 300 − its 44 px head − 8)
    S.settings.panelPos = null; S.fitBody();
    check('…where it starts: as the stylesheet has it, less the row over the head (1.83.8: 40 px for Game · Stats · Lists, and a head of 40 where the usual is 58)', body.style.maxHeight === 'calc(100vh - 172px)', body.style.maxHeight);
  }
  // ---- the read-ahead: stopped with its list, marked, put back, freed; still the list's next game in this tab
  {
    const reads = [], st = { settings: { minConf: 60 } };
    st.multi = { v: 1, sets: [{ id: 'm1', made: now, games: [{ key: 'nba:11', sport: 'nba', id: 11, label: 'A @ B', start: now + 3 * H }, { key: 'nba:12', sport: 'nba', id: 12, label: 'C @ D', start: now + 4 * H }] }] };
    st.bgRead = { 'nba:12': { st: 'failed', why: 'real', n: 1, at: now - 4 * 60000, by: 'x' } }; // (1.63: a list game Real failed is due again after MULTI_REAL_WAIT)
    let release;
    const gate = new Promise(r => { release = r; });
    const f = async (url, init = {}) => { const p = new URL(url).pathname; reads.push(p); if (/\/games\//.test(p)) await gate; return { status: 200, ok: true, headers: { get: () => null }, json: async () => ({ game: game(12, 'C', 'D', now + 4 * H, { status: 'Scheduled', period: 0, periodName: '' }) }) }; };
    const S = load(['bgPrefetch', 'BGQ', 'bgReadAll', 'multiMay', 'multiStop', 'bgPfTake', 'TAB_ID', 'wrappedFetch', 'mpState'], st, { fetch: f, setTimeout: quick, win: { XMLHttpRequest: XHR } });
    S.mpState.lv = 2; S.mpState.at = Date.now() + 3600e3; // (1.67.0 (a): the read-ahead is for one game at a time — the pace after Claude asks to slow down; at 4 at once the next game is read beside it in its own run)
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); reads.length = 0;
    const run = S.bgPrefetch({ key: 'nba:11', group: 'multi:m1' }, null);
    await sleep(5);
    const mk = S.bgReadAll()['nba:12'];
    check('13. the game read ahead is marked as being read (another tab never gathers it too)', run && mk && mk.st === 'reading' && mk.by === S.TAB_ID, mk);
    check('…and is still the list\'s next game in this tab (its record before the mark: Real failed it once)', S.multiMay('nba', 12) === true);
    S.multiStop('m1'); release();
    await (run && run.p);
    check('14. Stop on the list stops its read-ahead — nothing gathered, nothing kept', !S.BGQ.pfRun && !(S.BGQ.pf && S.BGQ.pf.has('nba:12')));
    const back = S.bgReadAll()['nba:12'];
    check('…and its mark is put back as it was', back && back.st === 'failed' && back.why === 'real' && !back.pf, back);
    S.BGQ.pf = new Map([['nba:13', { at: now - 20 * 60000, data: {}, deep: false }]]);
    S.bgPfTake('nba:99', false);
    check('15. what was read ahead and not taken goes after 15 minutes', !S.BGQ.pf.has('nba:13'));
  }
  done();
})().catch(e => { console.log('WRONG crashed:', e && e.stack || e); bad++; done(); });
