// 1.56 — the panel where you want it, a second panel, the games you left kept up to date without Claude, your say on which, and the
// games list's readings one after another with no gathering between them (the user's batch, items 14, 16, 18, 21).
//   §1 (item 16: "move the panel around the screen") — panelClamp / panelPlace, a drag by the head kept in ⚙ (settings.panelPos), a press
//      that doesn't move is the head's own tap, the head's click right after a drag no tap, the place applied at mount, Put it back.
//   §2 (item 21: "mark specific previous games as keep live cheap vs pause updates") — bgPriNext's cycle, the chip on the games list's rows
//      (none on results), glAct, bglWanted: the last 3 games left — or only the ones marked keep while any is —, never a paused one or the
//      game on screen, the second panel's game first; bglLeave only for a game with a reading.
//   §3 (item 18: "keep updating them in the background … much cheaper … a fast new read if I come back … promote it to a full read") —
//      bglTick / bglRead with a stand-in Real: GET only, /light and /stats, no Claude call, one game a turn, its summary (score, "N/M on
//      track") on the games list's row, due again only after 2 minutes, a lease held by another tab, a hidden tab, ⚙ off; bglSeed on
//      coming back (the box at once) and bglNote with its Full reading button (data-act="refresh").
//   §4 (item 16: "duplicate it so I can have two of them, and close the duplicate") — d2Open / d2Draw / d2Close in a stand-in page: its
//      own host, the game's lines at your bar with their chance now from the background update's numbers, Team picks / Props, ✕.
//   §5 (item 14: "have the reads multitask instead of processing one-by-one") — bgPfTake (fresh, the same plan) and multiNext(skip).
// Run: node tests/v156_unit.js   (V156_FILE=<an older copy> runs it on one)
'use strict';
const { load } = require('./_script');
const SRC = require('fs').readFileSync(process.env.V156_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const done = () => { console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const quick = (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)));
const has = x => new RegExp(`(?:function |const |let )${x}\\b`).test(SRC);
if (!has('panelClamp')) { check('1.56: panelClamp exists (the panel moves)', false, 'none'); done(); }

const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 40, value: '', get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener(t, f) { (this.ls = this.ls || []).push([t, f]); }, appendChild() {}, remove() { this.removed = true; }, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); },
  getBoundingClientRect() { return { left: parseFloat(this.style.left) || 846, top: parseFloat(this.style.top) || 64 }; } }; return el; };
const fire = (el, type, e) => { for (const [t, f] of el.ls || []) if (t === type) f(e); };
const H = 3600e3, now = Date.now();
const pick = (market, pick, conf, x = {}) => ({ market, pick, confidence: conf, team: 'BOS', counts: 'score', reason: 'r', ...x });
const prop = (player, market, line, conf, x = {}) => ({ player, team: 'BOS', market, line: String(line), pick: 'over', projection: line + 3, confidence: conf, ...x });
const rec = (sport, id, a, h, start, o = {}) => ({ at: start - 2 * H, ver: 'test', kind: 'pre', sport, label: `${a} @ ${h}`, names: { a: [a], h: [h] }, start: new Date(start).toISOString(), bar: 60, live: null,
  pred: { winner: { team: a, win_probability: 64 }, projected_points: { away: 112, home: 108 }, team_picks: [pick('Total Points', 'Over 215.5', 72, { team: 'game' }), pick('Spread', `${a} -2.5`, 66, { team: a })], player_props: [prop('Jay Ess', 'Points', 24.5, 70)] }, ...o });
const game = (id, a, h, st, o = {}) => ({ id, dateTime: new Date(st).toISOString(), status: 'InProgress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: a, name: a }, homeTeam: { key: h, name: h }, awayTeamScore: 60, homeTeamScore: 52, period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, ...o });

(async () => {
  // ============ 1. moving the panel ============
  {
    let root0 = null; const dls = [];
    const doc = { title: '', createElement: () => ({ attachShadow: () => (root0 = mkEl()), remove() {} }), documentElement: { contains: () => true, appendChild() {} }, addEventListener(t, f) { dls.push([t, f]); } };
    const st = { settings: { minConf: 60, open: true, pinned: true } };
    const S = load(['panelClamp', 'panelPlace', 'panelBack', 'dragTap', 'mount', 'render', 'settings', 'view', 'cur', '~ui', 'onClick', 'headHtml', 'SET_NEW'], st, { doc, setTimeout: quick });
    check('1. panelClamp keeps the panel on screen: 80 px of it sideways, its head downward (a 1280 × 800 window; 1.57: its whole width — a 420 px panel at 860 at most); null — its usual place',
      JSON.stringify(S.panelClamp({ x: 5000, y: -40 })) === (has('panelFit') ? '{"x":860,"y":0}' : '{"x":1200,"y":0}') && JSON.stringify(S.panelClamp({ x: 300.4, y: 900 })) === '{"x":300,"y":756}' && S.panelClamp(null) === null && S.panelClamp({ x: 'a', y: 2 }) === null);
    S.mount(); const wrap = root0.querySelector('.wrap'), head = S.ui.head;
    check('…with no place kept the panel is where it always was (top right — no left / top written)', !wrap.style.left && !wrap.style.top && !wrap.style.right, wrap.style);
    const docFire = (type, e) => { for (const [t, f] of dls) if (t === type) f(e); };
    const tgt = { closest: () => null };
    fire(head, 'pointerdown', { button: 0, target: tgt, clientX: 900, clientY: 80, pointerId: 1 });
    docFire('pointermove', { clientX: 902, clientY: 81, pointerId: 1, cancelable: true, preventDefault() {} });
    check('…a press on the head that moves under 5 px moves nothing', !wrap.style.left);
    docFire('pointermove', { clientX: 700, clientY: 180, pointerId: 1, cancelable: true, preventDefault() {} });
    check('…dragged: the panel follows the pointer (846 − 200, 64 + 100)', wrap.style.left === '646px' && wrap.style.top === '164px' && wrap.style.right === 'auto', wrap.style);
    docFire('pointerup', { clientX: 700, clientY: 180, pointerId: 1 });
    check('…let go: its place is kept in the settings (and in settingsNew, so an older tab\'s write never drops it)', JSON.stringify(st.settings.panelPos) === '{"x":646,"y":164}' && S.SET_NEW.includes('panelPos') && JSON.stringify((st.settingsNew || {}).panelPos) === '{"x":646,"y":164}', st.settings.panelPos);
    const open0 = S.view.open;
    let clickFn = null; for (const [t, f] of head.ls) if (t === 'click') clickFn = f;
    clickFn({ target: { closest: () => null } });
    check('…the click a drag ends with is no tap: the panel stays open', S.view.open === open0 && S.dragTap());
    fire(head, 'pointerdown', { button: 0, target: { closest: s => (/data-act/.test(s) ? {} : null) }, clientX: 700, clientY: 180, pointerId: 2 });
    docFire('pointermove', { clientX: 100, clientY: 100, pointerId: 2, cancelable: true, preventDefault() {} });
    check('…a press on one of the head\'s buttons (🎯, ⧉…) never drags', wrap.style.left === '646px');
    docFire('pointerup', { pointerId: 2 });
    // mounted again: the place applied
    root0 = null; S.ui.head = null; const S2 = load(['mount', '~ui'], st, { doc: { ...doc, addEventListener() {} }, setTimeout: quick }); S2.mount();
    check('…a new page (another tab, a reload): the panel opens where you left it', root0.querySelector('.wrap').style.left === '646px' && root0.querySelector('.wrap').style.top === '164px');
    check('…⚙ says it moves by its head, with Put it back once moved', /moves by its head/.test(SRC) && /data-act="panelBack">Put it back/.test(SRC));
    S.onClick({ target: { closest: () => ({ dataset: { act: 'panelBack' } }) }, preventDefault() {}, stopPropagation() {} });
    check('…Put it back: the place forgotten, the panel back top right', st.settings.panelPos === null && wrap.style.left === '' && wrap.style.right === '', [st.settings.panelPos, wrap.style]);
    check('…the head has ⧉ for the second panel (1.83.8: in the game\'s own row, Lists — 🎯 — a word above it)', /<span class="sp"><\/span>(?:<button[^]*)?<button class="pin" data-act="dup"[^>]*>⧉<\/button>/.test(S.headHtml()), S.headHtml());
  }

  // ============ 2. your say on which games are kept up to date ============
  {
    const st = { settings: { minConf: 60, open: true }, 'pred:nba:501': rec('nba', 501, 'BOS', 'DAL', now - H), 'pred:nba:502': rec('nba', 502, 'LAL', 'DEN', now - H), 'pred:nhl:503': rec('nhl', 503, 'TOR', 'MTL', now - H), 'pred:nba:504': rec('nba', 504, 'NYK', 'MIA', now - H) };
    const S = load(['bgPriNext', 'bgPriOf', 'bglWanted', 'bglLeave', 'glRowHtml', 'glRows', 'glAct', 'glSeed', 'cur', 'settings', 'd2Set'], st, { setTimeout: quick });
    check('2. the cycle: auto → keep live cheap → pause → auto', [S.bgPriNext('nba:501'), S.bgPriNext('nba:501'), S.bgPriNext('nba:501')].join('|') === 'keep|pause|' && S.bgPriOf('nba:501') === '');
    S.bglLeave('nba:501'); await sleep(2); S.bglLeave('nba:502'); await sleep(2); S.bglLeave('nhl:503'); await sleep(2); S.bglLeave('nba:504'); S.bglLeave('nba:999');
    check('…a game left with a reading is one to keep up to date; one with none (nba:999) is not', !!st.bgLeft['nba:504'] && !st.bgLeft['nba:999']);
    check('…auto: the last 3 games left, newest first', S.bglWanted().join() === 'nba:504,nhl:503,nba:502', S.bglWanted());
    S.cur.key = 'nhl:503';
    check('…never the game on screen (its own live check reads it)', S.bglWanted().join() === 'nba:504,nba:502', S.bglWanted());
    S.cur.key = null; S.bgPriNext('nba:504'); S.bgPriNext('nba:504');
    check('…a paused game never (NYK @ MIA ⏸)', S.bglWanted().join() === 'nhl:503,nba:502', S.bglWanted());
    S.bgPriNext('nba:501');
    check('…while any game is marked "keep live cheap", only those (BOS @ DAL ⟳)', S.bglWanted().join() === 'nba:501', S.bglWanted());
    S.d2Set({ key: 'nhl:503', tab: 'team' });
    check('…the second panel\'s game first, beside them', S.bglWanted().join() === 'nhl:503,nba:501', S.bglWanted());
    S.d2Set(null);
    S.glSeed(); await sleep(60);
    const rows = S.glRows(''), r1 = rows.find(r => r.k === 'nba:501'), html = S.glRowHtml(r1);
    check('…the games list: each game not over has its chip — ⟳ keep / ⏸ paused / auto (1.83.0: the word; a boxed dot said nothing) — with what it does in its title', /<div class="glw"><button class="glr[^"]*" data-act="glGo"[\s\S]*<\/button><button class="gpri keep" data-act="glPri" data-k="nba:501" title="Keep live cheap[^"]*"[^>]*>⟳<\/button><\/div>/.test(html) && /class="gpri pause"[^>]*>⏸/.test(S.glRowHtml(rows.find(r => r.k === 'nba:504'))) && !/>·<\/button>/.test(html), html);
    S.glAct('glPri', { dataset: { k: 'nba:501' } });
    check('…a tap changes it (keep → pause)', S.bgPriOf('nba:501') === 'pause');
    const doneRow = { k: 'nba:777', e: { l: 'X @ Y', f: [1, 2] }, sec: 'done', gm: null, rd: null, st: now - 30 * H, lab: 'X @ Y' };
    check('…a result has no chip (nothing to keep up to date)', !/gpri/.test(S.glRowHtml(doneRow)));
  }

  // ============ 3. the cheap update ============
  {
    const reads = [], methods = new Set(); let claude = 0;
    const g501 = game(501, 'BOS', 'DAL', now - H);
    const box = { playerBoxScores: [{ playerId: 9, teamId: 1, name: 'Jay Ess', firstName: 'Jay', lastName: 'Ess', stats: [{ label: 'PTS', value: '22' }, { label: 'MIN', value: '30:00' }] }], gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } };
    const f = async (url, init = {}) => { const p = new URL(url).pathname; reads.push(p); methods.add(init.method || 'GET'); await sleep(1);
      const body = /\/games\/501\/sport\/nba\/light$/.test(p) ? { game: g501 } : /\/games\/501\/sport\/nba\/stats$/.test(p) ? box : /\/games\/502\/sport\/nba\/light$/.test(p) ? { game: game(502, 'LAL', 'DEN', now + 5 * H, { status: 'Scheduled', awayTeamScore: 0, homeTeamScore: 0, period: 0, periodName: '' }) } : {};
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    const doc = { hidden: false, title: '' };
    const st = { settings: { totalsHigh: false, minConf: 60, open: true, apiKey: 'sk-ant-test' }, 'pred:nba:501': rec('nba', 501, 'BOS', 'DAL', now - H), 'pred:nba:502': rec('nba', 502, 'LAL', 'DEN', now + 5 * H) };
    const S = load(['bglTick', 'bglRead', 'bglLeave', 'bglWanted', 'bglDue', 'bglSeed', 'bglNote', 'bglSnap', 'bgLiveAll', 'glRowHtml', 'glRows', 'glSeed', 'cur', 'settings', 'wrappedFetch', 'activate', 'TAB_ID'], st,
      { fetch: f, doc, setTimeout: quick, claude: () => { claude++; return {}; }, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); reads.length = 0;
    S.bglLeave('nba:501'); { const t0 = Date.now(); while (Date.now() === t0) { /* a later millisecond, without letting the kick's timer in between (a sleep here raced it: under load the kicked turn read 501 first) */ } } S.bglLeave('nba:502');
    const snap = await S.bglTick();
    check('3. one game a turn: the first due (LAL @ DEN, left last) — its game only: it hasn\'t started (no box)', !!snap && reads.join() === '/games/502/sport/nba/light' && S.bgLiveAll()['nba:502'].st === 'pre', reads);
    st.bglLease = null; reads.length = 0; const s2 = await S.bglTick();
    check('…next turn BOS @ DAL, live: its game and its box — two GETs, no Claude call', !!s2 && reads.join() === '/games/501/sport/nba/light,/games/501/sport/nba/stats' && claude === 0 && [...methods].join() === 'GET', reads);
    const sum = S.bgLiveAll()['nba:501'];
    check('…its summary in storage for the games list: the score, Real\'s period, how many of the newest reading\'s lines at your bar are on track', sum && JSON.stringify(sum.sc) === '[60,52]' && sum.pn === '3rd' && sum.st === 'live' && sum.of >= 2 && sum.of <= 3 && sum.on >= 0 && sum.on <= sum.of, sum); // (lines the tracker can't price on these numbers aren't counted)
    st.bglLease = null; reads.length = 0; await S.bglTick();
    check('…nothing due again before its 2 minutes (the game before the start: 10)', reads.length === 0 && !S.bglDue('nba:501') && !S.bglDue('nba:502'), reads);
    S.glSeed(); await sleep(40);
    const row = S.glRows('').find(r => r.k === 'nba:501');
    check('…the games list\'s row says it: "N/M on track"', row && /\d\/\d on track/.test(strip(S.glRowHtml(row))) && !odd(S.glRowHtml(row)), row && strip(S.glRowHtml(row)));
    // a lease held by another tab, a hidden tab, ⚙ off
    S.bglSnap.clear(); st.bgLive = {}; st.bglLease = { by: 'other-tab', until: Date.now() + 60000 }; reads.length = 0;
    await S.bglTick();
    check('…another tab holds the lease: this one reads nothing', reads.length === 0);
    st.bglLease = null; doc.hidden = true; await S.bglTick();
    check('…a hidden tab reads nothing', reads.length === 0);
    doc.hidden = false; S.settings.cheap = false; st.settings = { ...st.settings, cheap: false }; await S.bglTick();
    check('…⚙ off ("Keep the games I left up to date"): nothing', reads.length === 0 && /data-set="cheap"/.test(SRC));
    S.settings.cheap = true; st.settings = { ...st.settings, cheap: true }; st.bglLease = null; await S.bglTick(); st.bglLease = null; await S.bglTick();
    // coming back
    check('…(read again once allowed)', S.bglSnap.has('nba:501'), [...S.bglSnap.keys()]);
    S.cur.key = 'nba:502';
    S.bglSeed('nba:501'); Object.assign(S.cur, { key: 'nba:501' });
    check('4. back on BOS @ DAL: its box from the background update is on screen at once (cur.liveBox, cur.boxAt) — and the panel says so', S.cur.liveBox === S.bglSnap.get('nba:501').stats.playerBoxScores && S.cur.boxAt > 0 && S.cur.bgSeed && S.cur.bgSeed.key === 'nba:501');
    S.cur.preds = { pre: st['pred:nba:501'] }; S.cur.phase = 'done';
    const note = S.bglNote(st['pred:nba:501']);
    check('…the line: kept up to date while you were away, the panel\'s own numbers, no Claude call — and Full reading (Refresh) to promote it', /Kept up to date in the background while you were away/.test(strip(note)) && /no Claude call/.test(note) && /data-act="refresh"[^>]*>Full reading/.test(note), strip(note));
    S.cur.preds = { pre: st['pred:nba:501'], live: { ...st['pred:nba:501'], at: Date.now() + 1000 } };
    check('…gone once a newer reading is saved (the full reading made)', S.bglNote(st['pred:nba:501']) === '');
  }

  // ============ 4. the second panel ============
  {
    const hosts = []; let roots = [];
    const doc = { hidden: false, title: '', createElement: () => { const h = { id: '', attachShadow: () => { const r = mkEl(); roots.push(r); return r; }, remove() { this.removed = true; } }; hosts.push(h); return h; }, documentElement: { contains: () => true, appendChild() {} }, body: { appendChild() {} }, addEventListener() {} };
    const g501 = game(501, 'BOS', 'DAL', now - H, { awayTeamScore: 80, homeTeamScore: 70 });
    const st = { settings: { totalsHigh: false, minConf: 60, open: true }, 'pred:nba:501': rec('nba', 501, 'BOS', 'DAL', now - H), 'pred:nba:502': rec('nba', 502, 'LAL', 'DEN', now + 5 * H) };
    const ss = new Map(), sessionStorage = { getItem: k => (ss.has(k) ? ss.get(k) : null), setItem: (k, v) => ss.set(k, String(v)), removeItem: k => ss.delete(k) };
    const S = load(['d2Open', 'd2Close', 'd2Draw', 'd2On', 'd2Html', 'bglSnap', 'settings', 'cur', 'glSeed', 'onClick', 'render', '~d2S'], st, { doc, setTimeout: quick, setInterval: () => 0, win: { sessionStorage } });
    S.glSeed(); await sleep(40);
    S.bglSnap.set('nba:501', { at: Date.now() - 60000, game: g501, stats: { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] } }, statsAt: Date.now() - 60000 });
    S.d2Open('nba:501');
    const r = roots[0], hd = r && r.querySelector('.head').innerHTML, bd = r && r.querySelector('.d2x').innerHTML, sel = r && r.querySelector('select[data-d2="game"]');
    check('5. ⧉: a second panel, its own host and place, for another game — BOS @ DAL beside the panel\'s — this tab\'s own (never in the settings every tab shares)', S.d2On() && hosts.some(h => h.id === 'real-predictor-2') && /BOS @ DAL/.test(strip(hd)) && S.d2S.key === 'nba:501' && !('d2' in st.settings) && JSON.parse(ss.get('rpD2')).key === 'nba:501', [hosts.map(h => h.id), strip(hd || '')]);
    check('…its game list, the score and Real\'s period from the background update, how long ago', /<select data-d2="game"/.test(r.innerHTML) && /<option value="nba:501" selected>/.test(sel.innerHTML) && /80-70 · 3rd/.test(strip(bd)) && /updated 1 min ago/.test(strip(bd)), strip(bd || ''));
    check('…Team picks: the newest reading\'s lines at your bar with their chance now (the tracker on those numbers) — read at 72% / 66%', /Total Points: Over 215\.5/.test(strip(bd)) && /title="Its chance now \((?:read|named) at 72%\)"/.test(bd) /* (1.84.31: the game's own total is the call here too, named before the game at 72%) */ && !odd(bd), strip(bd || ''));
    const clickR = e => { for (const [t, f] of r.ls) if (t === 'click') f(e); };
    clickR({ target: { closest: () => ({ dataset: { d2: 'tab', v: 'props' } }) } });
    check('…Props: Jay Ess Points Over 24.5', S.d2S.tab === 'props' && /Jay Ess Points Over 24\.5/.test(strip(r.querySelector('.d2x').innerHTML)), strip(r.querySelector('.d2x').innerHTML));
    const ch = e => { for (const [t, f] of r.ls) if (t === 'change') f(e); };
    ch({ target: { dataset: { d2: 'game' }, value: 'nba:502' } });
    check('…another game picked from its list: LAL @ DEN (not started — as read, no snapshot yet)', S.d2S.key === 'nba:502' && /LAL @ DEN/.test(strip(r.querySelector('.head').innerHTML)) && /As read/.test(r.querySelector('.d2x').innerHTML), strip(r.querySelector('.d2x').innerHTML));
    clickR({ target: { closest: () => ({ dataset: { d2: 'close' } }) } });
    check('…✕ closes it: gone, and forgotten (a reload doesn\'t bring it back)', !S.d2On() && !ss.has('rpD2') && hosts.find(h => h.id === 'real-predictor-2').removed);
  }

  // ============ 5. the games list's readings one after another ============
  {
    const st = { settings: { minConf: 60 } };
    const S = load(['bgPfTake', 'BGQ', 'multiNext', 'multiPut', 'BG_REST_PICK'], st, { setTimeout: quick });
    S.BGQ.pf = new Map([['nba:1', { at: Date.now(), data: { x: 1 }, deep: false }], ['nba:2', { at: Date.now() - 20 * 60000, data: { x: 2 }, deep: false }], ['nba:3', { at: Date.now(), data: { x: 3 }, deep: true }]]);
    check('6. a gathering made while the game before it was with Claude is used once, fresh and on the same plan; stale (15 min+) or another plan (deep vs standard): gathered again',
      S.bgPfTake('nba:1', false)?.x === 1 && S.bgPfTake('nba:1', false) === null && S.bgPfTake('nba:2', false) === null && S.bgPfTake('nba:3', false) === null);
    st.multi = { v: 1, sets: [{ id: 'm1', made: Date.now(), games: [{ key: 'nba:11', sport: 'nba', id: 11, label: 'A @ B', start: Date.now() + 3 * H }, { key: 'nba:12', sport: 'nba', id: 12, label: 'C @ D', start: Date.now() + 4 * H }] }] };
    const a = S.multiNext(), b = S.multiNext(new Set(['nba:11']));
    check('…multiNext(skip): the list\'s next game after the one being read (gathered ahead of its turn)', a && a.key === 'nba:11' && b && b.key === 'nba:12', [a && a.key, b && b.key]);
    check('…the list\'s games follow each other closely (a 4 s rest, not 15 s) — and the prefetch is started at the Claude step, never for a game not on a list', S.BG_REST_PICK === 4000 && /if \(src === 'pick'\) bgPrefetch\(job, signal\)/.test(SRC) && /const ahead = src === 'pick' \? bgPfTake\(key, r\.deep\) : null;/.test(SRC));
  }
  done();
})().catch(e => { console.log('WRONG crashed:', e && e.stack || e); bad++; done(); });
