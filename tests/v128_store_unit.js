// 1.28 store — "how much storage does the learner have? I want to make sure it doesn't run out or remove its data because of storage
// issues, I can provide a lot of space. For the results page it looks like it uses the last read it made, this isn't convenient if it was a
// pre game read; I hope the learner also takes account of pre game reads too." (the user, Dec 3–4 2026)
// Safe writes and reads (a refused write is noted once, never with its value; a failed read never becomes a 1-game record), a daily backup
// of each sport's record restored by itself, "Copy the learner" (the learner only), the storage line, the review queue (gradeq), the Real
// cache's index (6000 / 60 MB, written once a second), every reading counted once (L.counted, learnReconcile), the raised caps, the Results
// tab (pre-game first on a finished game, a strip of every reading, the choice kept in the tab), the counts of pre-game and in-game readings,
// and a confidence check per kind of reading. Real is a stand-in (GET only), Claude too; nothing leaves the machine.
const { load, check, done } = require('./_script');
const sleep = ms => new Promise(r => setTimeout(r, ms));
/** (1.83.5) A short rest, then as long as it takes (20 s at most) for what the next check is about: on a machine busy with other tests 20 and 40 ms were not enough. */
const till = async (ms, f) => { await sleep(ms); for (const t = performance.now(); performance.now() - t < 20000;) { try { if (f()) return; } catch { /* not there yet */ } await sleep(10); } };
const today = () => new Date().toLocaleDateString('en-CA');
const TIMERS = (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)));
const XHR = class { open() {} setRequestHeader() {} send() {} };
const NAMES = ['gsOk', 'gvTry', 'storeFam', 'getLearn', 'updateLearn', 'learnSave', 'learnReconcile', 'learnWalkStep', 'LW', 'gradeOne', 'gradePending', 'gradeqSync', 'gradeqSet',
  'gradeDue', 'savePred', 'patchSaved', 'cachePut', 'cacheFlush', 'cacheIndex', 'storeMeasure', 'storeHtml', 'storeTotalTxt', 'recordHtml', 'settingsHtml', 'onClick', 'cur', 'view', 'diag',
  'settings', 'wrappedFetch', 'predHtml', 'headHtml', 'showSaved', 'loadPreds', 'run', 'activate', 'showPinned', 'calibrate', 'noteCrowd', 'refMap', 'remember', 'learnerCopyTxt',
  'CROWD_SEEN_MAX', 'PATHS_MAX', 'COUNTED_MAX', 'CACHE_MAX', 'CACHE_BYTES', 'gradedCountTxt', 'kindCalTxt', 'gradeHold', 'reviewShort', 'reviewTxt', 'mount', 'render', 'cacheIdxRead'];
const SET = (o = {}) => ({ minConf: 60, learn: true, apiKey: 'sk-ant-SECRET-KEY-1234', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, pinned: true, ...o });
/** A store whose reads or writes can be made to throw, and which counts them (string keys only). */
function trapStore(base, t) {
  return new Proxy(base, {
    get(o, k) { if (typeof k === 'string') { if (t.gets) t.gets.push(k); if (t.failGet && t.failGet(k)) throw new Error('read failed'); } return o[k]; },
    set(o, k, v) { if (t.failSet && t.failSet(k, v)) throw new Error('QUOTA_BYTES quota exceeded'); if (t.sets) t.sets.push(k); o[k] = v; return true; },
  });
}
const LREC = n => ({ games: n, calibV: 2, rec: { spread: { w: 120, l: 100, p: 3 } }, calib: { '65-69': { n: 30, hit: 18, sum: 2010 } }, calibScript: {}, calibBy: {}, statErr: {}, risk: { misses: 0, yes: 0, partly: 0, no: 0 }, playbook: ['Keep it.'], shown: { w: 5, l: 4 }, score: {}, range: { n: 0, in: 0, below: 0, above: 0 }, mix: {}, partErr: {}, teamErr: {}, readRec: {}, readBands: {}, projErr: {} });
const NM = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
const PRED = () => ({ summary: 's', winner: { team: 'CLE', win_probability: 64 }, projected_points: { away: 104, home: 110 }, team_picks: [{ market: 'Spread', pick: 'CLE -4.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a' }],
  player_props: [], player_projections: [], poll_picks: [], key_factors: ['k'], risks: ['r'] });
const mkRec = (o = {}) => ({ at: Date.now() - 5 * 3600e3, ver: '1.28.0', kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: NM, bar: 60, start: new Date(Date.now() - 4 * 3600e3).toISOString(), frac: 1, fracRaw: 1, pred: PRED(), ...o });
const gradedRec = (w, l, o = {}) => mkRec({ ended: true, graded: { at: Date.now() - 3600e3, picks: [{ ref: 'T1', type: 'team', market: 'Spread', pick: 'CLE -4.5', confidence: 66, result: w ? 'win' : 'loss', actual: 'x' }], wins: w, losses: l, shown: { bar: 60, wins: w, losses: l }, summary: `${o.tag || 'PRE-GAME'} REVIEW SUMMARY`, final: { away: 104, home: 112 }, projections: [], misses: [], tables: null }, ...o });
const finGame = id => ({ id, sport: 'nba', season: 2026, status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 104, homeTeamScore: 112, awayTeamId: 1, homeTeamId: 2,
  awayTeam: { id: 1, key: 'IND', name: 'Pacers' }, homeTeam: { id: 2, key: 'CLE', name: 'Cavaliers' }, dateTime: new Date(Date.now() - 4 * 3600e3).toISOString(), gameEndDateTime: new Date(Date.now() - 90 * 60000).toISOString() });
const liveGame = id => ({ ...finGame(id), status: 'inprogress', isClosed: false, isPostProcessed: false, gameEndDateTime: null, period: 1, periodName: '1st', timeRemainingMinutes: 5, awayTeamScore: 20, homeTeamScore: 22, dateTime: new Date(Date.now() - 20 * 60000).toISOString() });
const REVIEW = { picks: [{ ref: 'T1', type: 'team', market: 'Spread', pick: 'CLE -4.5', confidence: 66, result: 'win', actual: 'CLE by 8' }], projections: [], misses: [], reads: [], summary: 'Went well.', playbook: ['Lesson one.'] };
const BOX = { playerBoxScores: [], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 26, homeTeamScore: 28 }, { label: '2nd', awayTeamScore: 26, homeTeamScore: 28 }, { label: '3rd', awayTeamScore: 26, homeTeamScore: 28 }, { label: '4th', awayTeamScore: 26, homeTeamScore: 28 }], teamBoxScores: [] } };
/** A tab with a stand-in Real (GETs answered here: every game is over, or o.game(id)) and a stand-in Claude (the review), signed in. */
async function reviewTab(st, o = {}) {
  const R = { claude: 0, methods: new Set(), paths: [] };
  const fetch = async (url, init = {}) => {
    R.methods.add(String(init.method || 'GET').toUpperCase());
    const p = new URL(url).pathname, m = /\/games\/(\d+)\/sport\/(\w+)\/(light|stats)$/.exec(p);
    R.paths.push(p);
    const body = !m ? {} : m[3] === 'light' ? { game: o.game ? o.game(+m[1]) : finGame(+m[1]) } : BOX;
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) };
  };
  R.S = load(NAMES, st, { fetch, doc: o.doc, win: { XMLHttpRequest: XHR }, setTimeout: o.setTimeout || TIMERS, clipboard: o.clipboard, claude: () => { R.claude++; return REVIEW; } });
  await R.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); // (Real's page signs a request in this tab)
  return R;
}
const kinds = S => Object.values(S.diag.items).map(x => x.kind);
const txt = h => String(h).replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const click = (S, ds) => S.onClick({ target: { closest: () => ({ dataset: ds, closest: () => null, setAttribute() {} }) } });
/** Enough of a DOM for the panel to draw (as v128_cancel_unit's). */
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, scrollTop: 0, value: '', classList: { toggle() {} },
  get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  get textContent() { return this._h.replace(/<[^>]*>/g, ''); }, set textContent(v) { this._h = String(v); },
  addEventListener() {}, appendChild() {}, contains: () => true, querySelectorAll: () => [],
  querySelector(sel) { if (sel === ':scope > [data-view="settings"]') return null; if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const stubDom = () => { const head = mkEl(), body = mkEl(), card = mkEl(), root = mkEl();
  root.querySelector = sel => (sel === '.head' ? head : sel === '.body' ? body : sel === '.card' ? card : null);
  return { body, head, doc: { createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} } } }; };

(async () => {
  // ================================================================ S1: a write Tampermonkey refuses
  {
    const t = {}, st = trapStore({ settings: SET(), 'learn:nba': LREC(412) }, t);
    const S = load(NAMES, st);
    t.failSet = k => k === 'learn:nba' || k === 'pred:nba:1';
    const ok1 = S.gsOk('learn:nba', { games: 413, note: 'VALUE-XYZ' }), ok2 = S.gsOk('learn:nba', { games: 414, note: 'VALUE-XYZ' });
    const notes = () => Object.values(S.diag.items).filter(x => x.kind === 'Could not save to Tampermonkey storage');
    check('a write Tampermonkey refuses returns false and the old value is kept (412 games)', ok1 === false && ok2 === false && st['learn:nba'].games === 412);
    check('…noted once for its family, with the error\'s words — never the value, never the API key', notes().length === 1 && notes()[0].n === 1 && notes()[0].detail === 'learner — QUOTA_BYTES quota exceeded'
      && !JSON.stringify(S.diag).includes('VALUE-XYZ') && !JSON.stringify(S.diag).includes('sk-ant-SECRET'), notes().map(x => x.detail));
    S.gsOk('pred:nba:1', mkRec());
    check('…another family refused is its own note ("saved readings")', notes().length === 2 && notes().some(x => /^saved readings — /.test(x.detail)), notes().map(x => x.detail));
    const res = S.updateLearn('nba', 'pre', { picks: [] }, { at: 1, bar: 60, pred: PRED() }, 'pred:nba:9', Date.now());
    check('updateLearn whose write is refused says so (saved: false) — the stored record is untouched', res.saved === false && st['learn:nba'].games === 412, res.saved);
    check('the families, for the problem log and the storage line', [S.storeFam('learn:nba'), S.storeFam('learnbak:nba'), S.storeFam('pred:nba:1:live'), S.storeFam('pbp2:nba:1'), S.storeFam('flowidx2'), S.storeFam('stand:nba:east'), S.storeFam('diag'), S.storeFam('bgRead'), S.storeFam('settings')].join(' | ')
      === 'learner | learner backup | saved readings | Real summaries cache | Real summaries cache | standings, ratings & tags | problem log | background reader | settings & small');
  }

  // ================================================================ S1: a read that fails never becomes a 1-game record
  {
    const t = {}, st = trapStore({ settings: SET(), 'learn:nba': LREC(412) }, t);
    const S = load(NAMES, st);
    t.failGet = k => k === 'learn:nba';
    const L = S.getLearn('nba'), res = S.updateLearn('nba', 'pre', { picks: [{ ref: 'T1', result: 'win' }] }, { at: 1, bar: 60, pred: PRED() }, 'pred:nba:9', Date.now());
    t.failGet = null;
    check('a read of the record that fails: nothing written — 412 games stay (1.27 wrote a 1-game record over it), updateLearn says it wasn\'t saved', L.games === 0 && res.saved === false && st['learn:nba'].games === 412 && st['learn:nba'].rec.spread.w === 120, { games: st['learn:nba'].games, saved: res.saved });
    check('…and the problem log says the record couldn\'t be read (the sport only)', kinds(S).includes('Could not read the learner\'s record'));
    check('a copy with fewer games is never written over the stored record', S.learnSave('nba', { games: 5 }) === false && st['learn:nba'].games === 412 && kinds(S).includes('The learner kept its stored record'));
    st['learnbak:nba'] = { at: Date.now() - 864e5, day: '2000-01-01', ver: 'x', L: LREC(400) };
    t.failGet = k => k === 'learn:nba';
    const Lb = S.getLearn('nba'), r2 = S.updateLearn('nba', 'pre', { picks: [] }, { at: 2, bar: 60, pred: PRED() }, 'pred:nba:10', Date.now());
    t.failGet = null;
    check('…with a backup, a failed read uses the backup for the moment — and still writes nothing (the record itself may be fine)', Lb.games === 400 && r2.saved === false && st['learn:nba'].games === 412 && st['learnbak:nba'].L.games === 400);
  }
  // …and through the review: the review is kept (learned 0, with what the learner needs), and put into the learner later — no second Claude call
  {
    const t = {}, st = trapStore({ settings: SET(), 'learn:nba': LREC(412), 'pred:nba:501': mkRec() }, t);
    const A = await reviewTab(st);
    t.failGet = k => k === 'learn:nba';
    const ok = await A.S.gradeOne('pred:nba:501', st['pred:nba:501']);
    t.failGet = null;
    const G = st['pred:nba:501'].graded;
    check('the review of a reading whose learner can\'t be read: stored (one Claude call) with learned 0 and the learner\'s inputs — the record untouched', ok && A.claude === 1 && G && G.learned === 0 && G.learn && G.learn.kind === 'pre' && st['learn:nba'].games === 412, { ok, learned: G && G.learned, games: st['learn:nba'].games });
    const B = await reviewTab(st);
    await B.S.gradePending();
    const L2 = st['learn:nba'];
    check('…the next tab\'s daily look puts it in the learner from the saved review (413, counted once, the playbook taken) — no Claude call', L2.games === 413 && L2.counted && L2.counted[`pred:nba:501|${st['pred:nba:501'].at}`] === G.at && A.claude + B.claude === 1 && L2.playbook[0] === 'Lesson one.', { games: L2.games, claude: A.claude + B.claude });
    B.S.LW.day = ''; await B.S.gradePending();
    check('…and never twice (the look again: still 413)', st['learn:nba'].games === 413);
    check('GET only to Real', [...A.methods, ...B.methods].every(m => m === 'GET'), [...A.methods, ...B.methods]);
  }

  // ================================================================ S2: a daily backup, restored by itself
  {
    const st = { settings: SET(), 'learn:nba': LREC(10) };
    const S = load(NAMES, st);
    const up = k => S.updateLearn('nba', 'pre', { picks: [] }, { at: k, bar: 60, pred: PRED() }, `pred:nba:${k}`, Date.now());
    up(1);
    check('the day\'s first change copies the record as it was to learnbak:nba (10 games), then writes the new one (11)', st['learnbak:nba']?.day === today() && st['learnbak:nba'].L.games === 10 && st['learn:nba'].games === 11, st['learnbak:nba'] && st['learnbak:nba'].L.games);
    up(2);
    check('…the second change of the day leaves the backup alone', st['learnbak:nba'].L.games === 10 && st['learn:nba'].games === 12);
    st['learnbak:nba'].day = '2000-01-01'; up(3);
    check('…a new day: the backup is the record before that day\'s first change (12)', st['learnbak:nba'].day === today() && st['learnbak:nba'].L.games === 12 && st['learn:nba'].games === 13);
    delete st['learn:nba'];
    const L = S.getLearn('nba');
    check('a missing record is restored from its backup by itself (written back) and noted', L.games === 12 && st['learn:nba']?.games === 12 && kinds(S).includes('The learner\'s record was missing — restored from its backup'), L.games);
    st['learn:nba'] = 'not a record';
    const S2 = load(NAMES, st);
    check('…an unreadable one (not a record) too', S2.getLearn('nba').games === 12 && st['learn:nba'].games === 12);
    check('a sport with neither a record nor a backup is just empty (nothing written)', S.getLearn('nhl').games === 0 && !('learn:nhl' in st));
  }

  // ================================================================ S2: "Copy the learner" — the learner only
  {
    let clip = null;
    const st = { settings: SET(), edge: { key: 'rk_secretedgekey1234', url: '' }, 'learn:nba': LREC(3), 'learn:nhl': LREC(2), 'learnbak:nba': { at: 1, day: '2000-01-01', ver: 'x', L: LREC(2) }, 'pred:nba:1': gradedRec(1, 0), paths: { '/x': { id: 1, sport: 'nba' } } };
    const S = load(NAMES, st, { clipboard: t => { clip = t; } });
    const html = S.recordHtml();
    check('📈 has "Copy the learner" once there is a record', /data-act="learnCopy"/.test(html) && /Copy the learner/.test(html));
    click(S, { act: 'learnCopy' });
    let j = null; try { j = JSON.parse(clip); } catch { /* checked below */ }
    check('…it copies every sport\'s record as JSON (the same way as the 🔧 report: the clipboard, else Tampermonkey\'s)', !!j && j.realPredictorLearner === 1 && Object.keys(j.learn).sort().join() === 'nba,nhl' && j.learn.nba.games === 3, j && Object.keys(j.learn));
    check('…and nothing else: no settings, no API key, no Edge key, no backups, no readings, no addresses', !/sk-ant|rk_secret|apiKey|"settings"|"edge"|learnbak|pred:|"paths"/.test(clip || 'x'));
    check('…no "Copy the learner" without a record', !/learnCopy/.test(load(NAMES, { settings: SET() }).recordHtml()));
  }

  // ================================================================ S3: the storage line, on a made-up store
  // (1.64: its settings state the saver — the loader adds `saver` to settings without it, and the measure reads what GM_getValue gives)
  {
    const now = Date.now(), base = {
      settings: { ...SET(), saver: false }, 'learn:nba': LREC(3), 'learn:nhl': LREC(1), 'learnbak:nba': { at: 1, day: '2026-12-01', ver: 'x', L: LREC(2) },
      'pred:nba:1': gradedRec(1, 0), 'pred:nba:1:live': gradedRec(0, 1, { live: { away: 50, home: 48, period: 3 } }), 'pred:nba:2': mkRec({ start: new Date(now - 30 * 864e5).toISOString() }), 'pred:nhl:3': mkRec({ graded: { at: now, void: true, summary: 'Game was not played.' } }),
      'flow2:nba:9': JSON.stringify({ tl: [1, 2, 3] }), 'pbp2:nba:8': JSON.stringify({ a: 1 }), flowidx2: JSON.stringify([['flow2:nba:9', 0]]), 'stand:nba:east': { rows: [1, 2] }, diag: { since: 1, items: {} } };
    const size = v => (typeof v === 'string' ? v.length : JSON.stringify(v).length), sum = ks => ks.reduce((a, k) => a + size(base[k]), 0);
    const want = { total: sum(Object.keys(base)), learner: sum(['learn:nba', 'learn:nhl']), backup: sum(['learnbak:nba']), readings: sum(['pred:nba:1', 'pred:nba:1:live', 'pred:nba:2', 'pred:nhl:3']), cache: sum(['flow2:nba:9', 'pbp2:nba:8', 'flowidx2']) };
    const st = JSON.parse(JSON.stringify(base)), S = load(NAMES, st);
    check('before any measure: ⚙ says to open 📈, 📈 says not measured', S.storeTotalTxt() === 'open 📈 to measure it' && /not measured yet/.test(txt(S.storeHtml())), S.storeTotalTxt());
    S.storeMeasure(true);
    const T = st.storeStat, F = n => T.fam[n] || {};
    check('the measure: the total and each family\'s size (the stored JSON\'s length)', T.total === want.total && F('learner').bytes === want.learner && F('learner').n === 2 && F('learner backup').bytes === want.backup && F('saved readings').bytes === want.readings && F('Real summaries cache').bytes === want.cache,
      { total: [T.total, want.total], learner: F('learner').bytes, readings: [F('saved readings').bytes, want.readings], cache: [F('Real summaries cache').bytes, want.cache] });
    check('…the saved readings counted: 4 readings of 3 games, 2 reviewed, 1 waiting, 1 not played, 3 pre-game, 1 in-game, since a month ago; 2 sports', JSON.stringify({ ...T.readings, oldest: undefined }) === JSON.stringify({ n: 4, games: 3, graded: 2, waiting: 1, void: 1, pre: 3, inGame: 1 }) && T.readings.oldest < now - 29 * 864e5 && T.sports === 2, T.readings);
    const idx = JSON.parse(st.flowidx2);
    check('…a cache entry its index didn\'t list is adopted at the front (trimmed first), and a listed one\'s size filled in', idx[0][0] === 'pbp2:nba:8' && idx[1][0] === 'flow2:nba:9' && idx[1][1] === size(base['flow2:nba:9']), idx);
    const line = txt(S.recordHtml());
    check('📈\'s line: learner (2 sports, backups), saved readings (4 of 3 games; 2 reviewed, 1 waiting, 1 not played), the cache (2 of 6,000), other, total — and what is never deleted',
      /Stored: learner \S+ (KB|bytes) \(2 sports, backups \S+ (KB|bytes)\) · saved readings \S+ (KB|bytes) \(4 readings of 3 games since [A-Z][a-z]{2} \d+; 2 reviewed, 1 waiting, 1 not played\) · Real summaries cache \S+ (KB|bytes) \(2 of 6,000\) · other \S+ (KB|bytes) · total \S+ (KB|bytes)/.test(line) && /The learner's record is never deleted/.test(line) /* (1.70.4: the user's 'Slim deeper, then oldest go' — readings it has counted can go, its record never) */ && !/Every Real tab loads/.test(line), (line.match(/Stored:.{0,330}/) || [''])[0]);
    check('…no NaN, undefined, null or [object Object] on 📈 or ⚙', !/NaN|undefined|null|\[object Object\]/.test(line + txt(S.settingsHtml())));
    const S2 = load(NAMES, st);
    check('⚙ shows the total — in another tab too (storeStat is shared)', /^\S+ (KB|bytes) \(details in 📈\)$/.test(S2.storeTotalTxt()) && txt(S2.settingsHtml()).includes(`Storage used: ${S2.storeTotalTxt()}`), S2.storeTotalTxt());
    st.storeStat = { ...T, total: 300e6, sent: 300e6 };
    // (1.70.4: 1.28's "every Real tab loads Tampermonkey's copy of all this — it keeps working, tabs just open slower" was wrong past
    //  64 MB — Tampermonkey hands the script its whole storage in one message and Chrome refuses one over 64 MiB, so the panel
    //  never starts. Past STORE_WARN (54 MB as Tampermonkey hands it over) both 📈 and ⚙ now say so.)
    check('above the warning: 📈 and ⚙ say it is close to what Tampermonkey can start the panel with', /300 MB as Tampermonkey hands it over is close to what it can start the panel with \(about 56\.1 MB, beside the script itself\)/ /* (59.1 before 1.71.2, 58.1 before 1.79.0, 57.1 before 1.84.0: STORE_CODE 11 MB, the script being 8.1 MB as sent) */.test(txt(S2.storeHtml())) && !/it keeps working, tabs just open slower/.test(txt(S2.storeHtml())) && /^300 MB \(details in 📈\) — close to what Tampermonkey can start the panel with$/.test(S2.storeTotalTxt()), S2.storeTotalTxt());
    S2.cur.phase = 'busy';
    check('never measured while a reading is being made', S2.storeMeasure() === false);
    // slices: 25 keys a slice, on the page's own timer
    const t = { gets: [] }, cbs = [], st3 = trapStore(Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`pred:nba:${100 + i}`, mkRec()])), t);
    const S3 = load(NAMES, st3, { setTimeout: fn => { cbs.push(fn); return cbs.length; } });
    const predGets = () => t.gets.filter(k => /^pred:/.test(k)).length;
    cbs.length = 0; t.gets.length = 0; // (the timers the tab set at its start aside)
    S3.storeMeasure(); const a = predGets(); cbs.shift()(); const b = predGets(); cbs.shift()(); const c = predGets();
    check('the measure runs in slices of 25 keys, one per timer turn (25, 50, 60), and writes its result at the end', a === 25 && b === 50 && c === 60 && !!st3.storeStat && st3.storeStat.readings.n === 60, [a, b, c]);
    cbs.length = 0; t.gets.length = 0; click(S3, { act: 'record' });
    check('opening 📈 measures again only when the last measure is 30+ minutes old', predGets() === 0 && cbs.length === 0, [predGets(), cbs.length]);
    st3.storeStat = { ...st3.storeStat, at: Date.now() - 31 * 60000 }; t.gets.length = 0; cbs.length = 0; click(S3, { act: 'record' });
    check('…and does when it is', predGets() === 25 && cbs.length === 1, [predGets(), cbs.length]);
  }

  // ================================================================ S4: the review queue
  {
    const t = {}, st = trapStore({ settings: SET() }, t);
    const A = await reviewTab(st);
    const r501 = mkRec(), start = Date.parse(r501.start);
    A.S.savePred('pred:nba:501', r501);
    check('a reading saved is queued for its review (due 2 hours after its start)', st.gradeq && st.gradeq.q['pred:nba:501'] === start + 2 * 3600e3 && st.gradeq.seen.includes('pred:nba:501'), st.gradeq);
    A.S.patchSaved('pred:nba:501', { gradeAfter: Date.now() + 30 * 60000 });
    check('…a patch that moves its due time moves it in the queue', Math.abs(st.gradeq.q['pred:nba:501'] - (Date.now() + 30 * 60000)) < 2000);
    A.S.patchSaved('pred:nba:501', { gradeAfter: Date.now() - 1000 });
    await A.S.gradePending();
    check('…reviewed: off the queue', !!st['pred:nba:501'].graded && !('pred:nba:501' in st.gradeq.q) && A.claude === 1, { graded: !!st['pred:nba:501'].graded, q: st.gradeq.q });
    A.S.savePred('pred:nba:502', mkRec()); A.S.patchSaved('pred:nba:502', { graded: { at: Date.now(), void: true, summary: 'Game was not played.' } });
    check('a void reading leaves the queue', !('pred:nba:502' in st.gradeq.q));
    st['pred:nba:503'] = mkRec(); // (saved by a tab without the queue — 1.27)
    await A.S.gradePending();
    check('a reading saved by a tab without the queue is found (its key wasn\'t seen) and reviewed', !!st['pred:nba:503'].graded && A.claude === 2, A.claude);
    for (let i = 0; i < 300; i++) st[`pred:nba:${2000 + i}`] = gradedRec(1, 0);
    st['pred:nba:601'] = mkRec({ start: new Date(Date.now() + 3600e3).toISOString() }); st['pred:nba:602'] = mkRec({ start: new Date(Date.now() + 7200e3).toISOString() }); // (not due yet)
    for (let i = 0; i < 4; i++) await A.S.gradePending(); // (the new keys looked at, 150 a round)
    t.gets = []; await A.S.gradePending();
    const reads = t.gets.filter(k => /^pred:/.test(k));
    check('with 300 reviewed readings and 2 waiting, a round reads only the 2 waiting (it read every reading every 3 minutes)', reads.length === 2 && reads.every(k => /60[12]$/.test(k)), reads.length);
    st.gradeq = { ...st.gradeq, ver: '1.27.1' }; t.gets = []; await A.S.gradePending();
    const reads2 = t.gets.filter(k => /^pred:/.test(k)).length;
    check('…once per version every reading is looked at again, a slice (150) a round', reads2 >= 150 && reads2 <= 152 && st.gradeq.ver !== '1.27.1', reads2);
    check('…the queue holds only the readings not reviewed', Object.keys(st.gradeq.q).sort().join() === 'pred:nba:601,pred:nba:602', Object.keys(st.gradeq.q));
  }

  // ================================================================ S5: the Real cache's index
  {
    const t = { sets: [] }, st = trapStore({}, t);
    const S = load(NAMES, st);
    st.flowidx = JSON.stringify(['pbp2:nba:1', 'pbp2:nba:2']); st['pbp2:nba:1'] = '{"a":1}'; st['pbp2:nba:2'] = '{"a":2}'; // (1.27's index)
    t.sets.length = 0;
    for (let i = 0; i < 50; i++) S.cachePut(`flow2:nba:${100 + i}`, { tl: [i] });
    const w0 = t.sets.filter(k => k === 'flowidx2').length;
    check('50 puts: the values are written, the index not yet (batched); the tab sees them all', w0 === 0 && t.sets.filter(k => /^flow2:/.test(k)).length === 50 && S.cacheIndex().length === 52, { w0, idx: S.cacheIndex().length });
    S.cacheFlush();
    const idx = JSON.parse(st.flowidx2);
    check('…one write of the index for all 50; 1.27\'s index taken in (at the front) and kept for a 1.27 tab still open (1.28 final)', t.sets.filter(k => k === 'flowidx2').length === 1 && JSON.parse(st.flowidx).join() === 'pbp2:nba:1,pbp2:nba:2' && idx.length === 52 && idx[0][0] === 'pbp2:nba:1' && idx[2][0] === 'flow2:nba:100' && idx[2][1] === JSON.stringify({ tl: [0] }).length, idx.slice(0, 3));
    S.cachePut('flow2:nba:100', { tl: [1, 2] }); S.cacheFlush();
    const idx2 = JSON.parse(st.flowidx2).map(e => e[0]);
    check('a key saved again moves to the end, listed once (never trimmed with its new value)', idx2[idx2.length - 1] === 'flow2:nba:100' && idx2.filter(k => k === 'flow2:nba:100').length === 1);
    for (let i = 0; i < S.CACHE_MAX; i++) S.cachePut(`top1:nba:${i}`, 1);
    S.cacheFlush();
    const idx3 = JSON.parse(st.flowidx2);
    check(`past ${S.CACHE_MAX} entries the oldest are deleted (the index and the values; 1.27's list loses them too — never taken in again)`, S.CACHE_MAX === 6000 && idx3.length === 6000 && !('pbp2:nba:1' in st) && !('flow2:nba:100' in st) && 'top1:nba:0' in st && idx3[0][0] === 'top1:nba:0' && JSON.parse(st.flowidx).length === 0 && S.cacheIndex().length === 6000, { n: idx3.length, old: st.flowidx });
    const st2 = {}, S2 = load(NAMES, st2), big = 'x'.repeat(Math.round(S2.CACHE_BYTES * 0.35)); // (1.70.4: the cap 24 MB — 60 MB before; three entries of 35% of it, the oldest over)
    for (const k of ['gfeed:1', 'gfeed:2', 'gfeed:3']) { S2.cachePut(k, big); S2.cacheFlush(); }
    check(`past ${S2.CACHE_BYTES / 1e6} MB the oldest go too`, S2.CACHE_BYTES === 24e6 && !('gfeed:1' in st2) && 'gfeed:2' in st2 && 'gfeed:3' in st2 && JSON.parse(st2.flowidx2).map(e => e[0]).join() === 'gfeed:2,gfeed:3');
  }

  // ================================================================ S6: counted once, across tabs; a lost update put back
  {
    const st = { settings: SET(), 'learn:nba': LREC(5) };
    const A = load(NAMES, st), B = load(NAMES, st);
    const saved = { at: 111, bar: 60, pred: PRED() };
    A.updateLearn('nba', 'pre', { picks: [] }, saved, 'pred:nba:7', 5000);
    const r2 = B.updateLearn('nba', 'pre', { picks: [] }, saved, 'pred:nba:7', 5000);
    check('the same reading counted by two tabs: once (6 games) — the second says it was counted already', st['learn:nba'].games === 6 && r2.dup === true && st['learn:nba'].counted['pred:nba:7|111'] === 5000, { games: st['learn:nba'].games, dup: r2.dup });
    B.updateLearn('nba', 'pre', { picks: [] }, { ...saved, at: 222 }, 'pred:nba:7', 6000);
    check('…a new reading in the same slot (another at) is its own', st['learn:nba'].games === 7);
  }
  {
    const st = { settings: SET(), 'learn:nba': LREC(40), 'pred:nba:701': mkRec(), 'pred:nba:701:live': mkRec({ kind: 'live', live: { away: 50, home: 48, period: 3 }, frac: 0.4, fracRaw: 0.4 }) };
    const A = await reviewTab(st);
    const before = JSON.parse(JSON.stringify(st['learn:nba']));
    await A.S.gradeOne('pred:nba:701', st['pred:nba:701']); await A.S.gradeOne('pred:nba:701:live', st['pred:nba:701:live']);
    check('two reviews: 42 games, 1 pre-game and 1 in-game counted apart, both in L.counted', st['learn:nba'].games === 42 && st['learn:nba'].gamesBy.pre === 1 && st['learn:nba'].gamesBy.live === 1 && Object.keys(st['learn:nba'].counted).length === 2 && A.claude === 2, st['learn:nba'].gamesBy);
    st['learn:nba'] = before; // (another tab's older copy written over it: both reviews lost from the learner)
    const B = await reviewTab(st);
    await B.S.gradePending();
    const L = st['learn:nba'];
    check('a new tab\'s daily look puts both back from their saved reviews — 42 games, the in-game one under in-game — with no Claude call', L.games === 42 && L.gamesBy.pre === 1 && L.gamesBy.live === 1 && L.rec['halftime spread']?.w === 1 && B.claude === 0 && kinds(B.S).includes('The learner took back reviews it had missed'), { games: L.games, gb: L.gamesBy, claude: B.claude });
    B.S.LW.day = ''; await B.S.gradePending();
    check('…and a look again counts neither twice', st['learn:nba'].games === 42);
  }
  // the record from before 1.28: its readings are told apart once from the saved reviews (never counted again), pooled tables untouched
  {
    const L0 = LREC(3), st = { settings: SET(), 'learn:nba': L0, 'pred:nba:801': gradedRec(1, 0), 'pred:nba:802': gradedRec(0, 1), 'pred:nba:802:live': gradedRec(1, 0, { live: { away: 50, home: 48, period: 3 } }) };
    const S = load(NAMES, st);
    while (S.learnWalkStep()) { /* slices */ }
    const L = st['learn:nba'];
    check('the first look: 3 graded readings told apart (2 pre-game · 1 in-game) and their own confidence tables filled — the pooled ones untouched, no game counted again', L.games === 3 && L.gamesBy.pre === 2 && L.gamesBy.live === 1 && L.calibKind.pre['65-69'].n > 1.9 && L.calibKind.live['65-69'].n === 1 && JSON.stringify(L.calib) === JSON.stringify(L0.calib) && L.kindSeeded === 1, { gb: L.gamesBy, ck: L.calibKind });
    S.LW.day = ''; while (S.learnWalkStep()) { /* slices */ }
    check('…once only', st['learn:nba'].gamesBy.pre === 2 && st['learn:nba'].calibKind.live['65-69'].n === 1);
    check('📈: "3 graded readings (2 pre-game · 1 in-game)"', txt(S.recordHtml()).includes('NBA 3 graded readings (2 pre-game · 1 in-game)'), (txt(S.recordHtml()).match(/NBA[^)]*\)/) || [''])[0]);
    check('…a record whose readings aren\'t all saved says how many weren\'t told apart', S.gradedCountTxt({ games: 10, gamesBy: { pre: 2, live: 1 } }) === '10 graded readings (2 pre-game · 1 in-game · 7 from before they were counted apart)' && S.gradedCountTxt({ games: 1 }) === '1 graded reading (0 pre-game · 0 in-game · 1 from before they were counted apart)');
  }

  // ================================================================ S7: the caps
  {
    const st = { settings: SET() }, S = load(NAMES, st);
    const L = { crowdSeen: Array.from({ length: 2100 }, (_, i) => `x${i}`) };
    const pred = { poll_picks: [{ poll: 'Total points?', pick: 'Over 220.5', confidence: 70, crowd: '84% Over 220.5' }] };
    S.noteCrowd(L, { picks: [{ ref: 'Q1', result: 'win' }] }, S.refMap(pred), { sport: 'nba', label: 'IND @ CLE', start: 'x', names: NM });
    check('the crowd\'s seen polls: 2000 kept (400 before), the newest last', S.CROWD_SEEN_MAX === 2000 && L.crowdSeen.length === 2000 && /total points/.test(L.crowdSeen[1999]) && L.crowdSeen[0] === 'x101', L.crowdSeen.length);
    for (let i = 0; i < 2100; i++) S.remember(`/g${i}`, { id: i, sport: 'nba' });
    check('the game addresses remembered: 2000 (400 before)', S.PATHS_MAX === 2000 && Object.keys(st.paths).length === 2000 && !st.paths['/g0'] && !!st.paths['/g2099']);
    const C = Object.fromEntries(Array.from({ length: 6000 }, (_, i) => [`pred:nba:${i}|1`, i + 1]));
    st['learn:nba'] = { ...LREC(6000), counted: C };
    S.updateLearn('nba', 'pre', { picks: [] }, { at: 1, bar: 60, pred: PRED() }, 'pred:nba:x', 9e12);
    const Lc = st['learn:nba'];
    check(`L.counted keeps ${S.COUNTED_MAX}: the oldest go and countedBefore remembers up to when — a reading reviewed before then is taken as counted`, Object.keys(Lc.counted).length === 6000 && Lc.countedBefore === 1 && !('pred:nba:0|1' in Lc.counted)
      && S.updateLearn('nba', 'pre', { picks: [] }, { at: 5, bar: 60, pred: PRED() }, 'pred:nba:old', 1).dup === true && st['learn:nba'].games === 6001, { n: Object.keys(Lc.counted).length, before: Lc.countedBefore });
  }

  // ================================================================ C2: a confidence check per kind of reading
  {
    const S = load(NAMES, { settings: SET() }, { mpOff: 1 });
    const L = { games: 50, calib: { '70-74': { n: 40, hit: 20, sum: 40 * 72 } }, calibBy: {}, calibKind: { pre: { '70-74': { n: 20, hit: 18, sum: 20 * 72 } }, live: { '70-74': { n: 10, hit: 2, sum: 720 } } } };
    const p = () => ({ team_picks: [{ market: 'Spread', pick: 'CLE -4.5', confidence: 72 }] }), c = (kind) => S.calibrate(p(), 'nba', L, null, kind).team_picks[0].confidence;
    const pre = c('pre'), live = c('live'), none = c(null);
    check('a pre-game reading: its band has 20 pre-game picks (15+) → their own table (hit 90%: 72 → 79)', pre === 79, pre);
    check('an in-game reading: 10 in-game picks in the band → the pooled table (hit 50%: 72 → 60)', live === 60, live);
    check('…and no kind given: the pooled table, as before', none === 60, none);
    const t = S.kindCalTxt(L);
    check('📈 says which applies', /Confidence check by kind of reading — Pre-game picks 20: 70-74% hit 90% \(all picks 50%\) · In-game picks 10: no band has 15 of them from 6 readings yet\. Once a band has 15 picks of a kind from 6 readings, how far they hit from all picks is added to that kind's correction there \(on top of each kind of market's own\); until then all picks together\./.test(t), t);
    const st = { settings: SET(), 'learn:nba': LREC(4) }, S2 = load(NAMES, st);
    S2.updateLearn('nba', 'half', { picks: [{ ref: 'T1', result: 'win' }] }, { at: 1, bar: 60, pred: { team_picks: [{ market: 'Spread', pick: 'CLE -4.5', confidence: 72 }] } }, 'pred:nba:5:half', 1000);
    const Lk = st['learn:nba'];
    check('a graded in-game reading fills the in-game table only (and the pooled one, as before)', Lk.calibKind.live['70-74'].n === 1 && !Lk.calibKind.pre && Lk.calib['70-74'].n === 1 && Lk.gamesBy.live === 1, Lk.calibKind);
  }

  // ================================================================ R1–R3: the Results tab of a finished game
  {
    // the map's repro: a finished NBA game, the pre-game reading reviewed 9-4, the live one 3-7
    const mk = () => ({ settings: SET({ learn: false }), 'pred:nba:77': gradedRec(9, 4), 'pred:nba:77:live': gradedRec(3, 7, { tag: 'LIVE', kind: 'live', at: Date.now() - 3 * 3600e3, live: { away: 55, home: 60, period: 'Half' } }) });
    const st = mk(), dom = stubDom(), A = await reviewTab(st, { doc: dom.doc });
    A.S.activate({ id: 77, sport: 'nba' }, '/abcd77'); await till(40, () => A.S.cur.data);
    const html = () => A.S.predHtml(), head = () => txt(A.S.headHtml());
    check('a game already over when opened starts on its pre-game reading, on the Results tab — "Went 9-4" (1.27: the last reading, 3-7)', A.S.cur.data && A.S.cur.data.graded.summary === 'PRE-GAME REVIEW SUMMARY' && A.S.view.tab === 'results' && /Went 9-4/.test(head()) && /PRE-GAME REVIEW SUMMARY/.test(txt(html())), { head: head(), tab: A.S.view.tab });
    const strip = (html().match(/<div class="sw rstrip">.*?<\/div>/) || [''])[0];
    check('…a strip of every reading, the pre-game one first, each with its record ("Pre-game 9-4 · Live 3-7"), the one shown marked', /data-which="pre" class="on"[^>]*>Pre-game <b>9-4<\/b>.*data-which="live" class=""[^>]*>Live <b>3-7<\/b>/.test(strip) && /Results 9-4/.test(html()), txt(strip));
    click(A.S, { which: 'live' });
    check('a tap on "Live" shows the live reading\'s review ("Went 3-7")', /LIVE REVIEW SUMMARY/.test(txt(html())) && /Went 3-7/.test(head()) && /data-which="live" class="on"/.test(html()));
    A.S.activate({ id: 77, sport: 'nba' }, '/abcd77'); await till(40, () => A.S.cur.data);
    check('…opened again in this tab: the choice is kept (Live)', /LIVE REVIEW SUMMARY/.test(txt(html())), head());
    click(A.S, { which: 'pre' });
    check('…and back to the pre-game one', /PRE-GAME REVIEW SUMMARY/.test(txt(html())) && /Went 9-4/.test(head()));
    check('GET only to Real; no Claude call', [...A.methods].every(m => m === 'GET') && A.claude === 0);
    // pinned, off the game page: a finished game shows its pre-game reading
    const st2 = mk(); st2.lastGame = { id: 77, sport: 'nba' };
    const B = await reviewTab(st2, { doc: stubDom().doc });
    B.S.showPinned();
    check('pinned off the game page: a finished game shows its pre-game reading', B.S.cur.data && B.S.cur.data.graded.summary === 'PRE-GAME REVIEW SUMMARY');
  }
  {
    // watched to the final: the reading on screen stays; the Results tab is the game's (the pre-game one reviewed, the live one not yet)
    let over = false;
    const st = { settings: SET({ learn: false }), 'pred:nba:79': gradedRec(9, 4), 'pred:nba:79:live': mkRec({ kind: 'live', at: Date.now() - 600000, live: { away: 20, home: 22, period: 1 }, frac: 0.1, fracRaw: 0.1 }) };
    st['pred:nba:79'].ended = false; delete st['pred:nba:79'].graded; // (live: nothing reviewed yet)
    const A = await reviewTab(st, { doc: stubDom().doc, game: id => (over ? finGame(id) : liveGame(id)) });
    A.S.activate({ id: 79, sport: 'nba' }, '/abcd79'); await till(40, () => A.S.cur.data);
    check('watching a live game: the newest reading (live)', A.S.cur.data && A.S.cur.data.kind === 'live' && A.S.view.overAtOpen === false, A.S.cur.data && A.S.cur.data.kind);
    over = true; st['pred:nba:79'] = gradedRec(9, 4); A.S.cur.preds = A.S.loadPreds('pred:nba:79');
    await A.S.run(false); await till(20, () => A.S.cur.data.settled);
    const h = A.S.predHtml();
    check('…the game ends while you watch: the live reading stays on screen (no jump)', A.S.cur.data.kind === 'live' && !A.S.cur.data.graded);
    // (1.30: the live reading is settled from Real's final box the moment the game ends — 1.48, the user: "on results page dont show live by
    //  the box section, it makes confusion": an in-game reading's record shows once its review is in; its strip button says the review is to come)
    check('…the Results tab shows as soon as any reading is reviewed — the strip, the pre-game reading\'s record, the live one\'s review still to come and nothing of it "by the box" (1.48)', A.S.cur.data.settled && /data-tab="results"[^>]*>Results</.test(h) && !/data-tab="results"[^>]*>Results \d/.test(h) && /Pre-game <b>9-4<\/b>/.test(h) && /Live <span class="dim">not reviewed[^<]*<\/span>/.test(h) && !/by the box|settled from Real's final box/.test(h) && /review of the game follows/.test(txt(h)) && /other readings are above/.test(txt(h)), txt((h.match(/<div class="sw rstrip">.*?<\/div>/) || [''])[0]));
    check('…no "undefined", "NaN", "null%" or "[object Object]" on it', !/undefined|NaN|null%|\[object Object\]/.test(txt(h)));
  }
  {
    // a void reading doesn't make a Results tab; with no pre-game reading the first reviewed one opens
    const st = { settings: SET({ learn: false }), 'pred:nba:81': mkRec({ ended: true, graded: { at: Date.now(), void: true, summary: 'Game was not played.' } }) };
    const A = await reviewTab(st, { doc: stubDom().doc });
    A.S.activate({ id: 81, sport: 'nba' }, '/abcd81'); await till(40, () => A.S.cur.data);
    check('a void reading alone: no Results tab', A.S.cur.data && !/data-tab="results"/.test(A.S.predHtml()));
    const st2 = { settings: SET({ learn: false }), 'pred:nba:82:live': gradedRec(2, 1, { tag: 'LIVE', kind: 'live', at: Date.now() - 3 * 3600e3, live: { away: 10, home: 12, period: 1 } }), 'pred:nba:82:live2': gradedRec(1, 2, { tag: 'LATE', kind: 'live2', at: Date.now() - 2 * 3600e3, live: { away: 80, home: 82, period: 4 } }) };
    const B = await reviewTab(st2, { doc: stubDom().doc });
    B.S.activate({ id: 82, sport: 'nba' }, '/abcd82'); await till(40, () => B.S.cur.data);
    check('no pre-game reading: the first reviewed one opens', B.S.cur.data && B.S.cur.data.graded.summary === 'LIVE REVIEW SUMMARY');
  }

  // ================================================================ wave 3 review fixes
  // C2: a kind of market with 15+ picks of its own in a band no longer hides the pre-game / in-game gap (the kind's gap is added on top)
  {
    const band = (n, hit, said) => ({ n, hit, sum: n * said });
    const L = { games: 400, calib: { '65-69': band(60, 40, 67), '70-74': band(60, 42, 72) }, calibScript: {}, calibBy: { spread: { '65-69': band(30, 20, 67), '70-74': band(30, 21, 72) } },
      calibKind: { pre: { '65-69': band(30, 27, 67), '70-74': band(30, 28, 72) }, live: { '65-69': band(30, 10, 67), '70-74': band(30, 10, 72) } }, gamesBy: { pre: 100, live: 300 } };
    const S = load(NAMES, { settings: SET() }, { mpOff: 1 }); // (1.91.0: the old steps' own tests — in a reading the three numbers stand in their place)
    const conf = (kind, market) => S.calibrate({ team_picks: [{ market, pick: market === 'Spread' ? 'CLE -4.5' : 'CLE Over 110.5', confidence: 67 }] }, 'nba', L, null, kind).team_picks[0].confidence;
    const sp = [conf('pre', 'Spread'), conf('live', 'Spread'), conf(null, 'Spread')], tt = [conf('pre', 'Team Total'), conf('live', 'Team Total')];
    check('C2 with a market table of its own (Spread, 30 picks in the band, hit 67%): a pre-game pick still moves by the pre-game gap (67 → 79), an in-game one by the in-game gap (67 → 55); no kind: as before (67)',
      sp[0] === 79 && sp[1] === 55 && sp[2] === 67, sp);
    check('…a market without a table of its own as before (79 / 55)', tt[0] === 79 && tt[1] === 55, tt);
    const W = { games: 40, gamesBy: { pre: 20, live: 20 }, calibV: 2, rec: { spread: { w: 20, l: 20 } }, shown: { w: 20, l: 20 }, calib: { '70-74': band(40, 20, 72) }, calibKind: { pre: { '70-74': band(20, 18, 72) }, live: { '70-74': band(20, 2, 72) } } };
    const S2 = load(NAMES, { settings: SET(), 'learn:nba': W }, { mpOff: 1 }), line = (txt(S2.recordHtml()).match(/Confidence correction in use: [^—]*/) || [''])[0];
    const p = { team_picks: [{ market: 'Spread', pick: 'CLE -4.5', confidence: 72 }] }; S2.calibrate(p, 'nba', undefined, null, 'pre');
    check('📈\'s "Confidence correction in use" gives each kind\'s correction (the pooled -12 alone is used by no reading): "70-74% +7 pre-game, -12 in-game" — a pre-game 72 becomes 79',
      /^Confidence correction in use: 70-74% \+7 pre-game, -12 in-game $/.test(line) && p.team_picks[0].confidence === 79, [line, p.team_picks[0].confidence]);
    const S3 = load(NAMES, { settings: SET(), 'learn:nba': { ...W, calibBy: { spread: { '70-74': band(20, 10, 72) } } } }, { mpOff: 1 }), l3 = (txt(S3.recordHtml()).match(/Confidence correction in use: [^—]*/) || [''])[0];
    check('…a kind of market\'s own band too, with the kind\'s gap on top of it ("spread 70-74% +10 pre-game, -9 in-game": its own -9, +19 for pre-game picks)', /· spread 70-74% \+10 pre-game, -9 in-game $/.test(l3), l3);
    const S4 = load(NAMES, { settings: SET(), 'learn:nba': { ...W, calibKind: {} } }, { mpOff: 1 }), l4 = (txt(S4.recordHtml()).match(/Confidence correction in use: [^—]*/) || [''])[0];
    check('…with no kind tables, one number as before ("70-74% -12")', /^Confidence correction in use: 70-74% -12 $/.test(l4), l4);
  }
  // S4: a read that fails during the once-per-version walk leaves the reading queued (it used to drop it until the next version)
  {
    const t = {}, st = trapStore({ settings: SET(), 'learn:nba': LREC(10), 'pred:nba:501': mkRec(), gradeq: { ver: '1.27.9', q: { 'pred:nba:501': Date.now() - 1000 }, seen: ['pred:nba:501'] } }, t);
    const A = await reviewTab(st);
    let once = true; t.failGet = k => { if (k === 'pred:nba:501' && once) { once = false; return true; } return false; };
    const list = A.S.gradeqSync(); t.failGet = null;
    check('the version walk\'s read of a queued reading fails: it stays queued and unseen (looked at again next round)', 'pred:nba:501' in st.gradeq.q && !st.gradeq.seen.includes('pred:nba:501') && list.includes('pred:nba:501'), st.gradeq);
    for (let i = 0; i < 2; i++) await A.S.gradePending();
    check('…and is reviewed (one Claude call)', !!st['pred:nba:501'].graded && A.claude === 1, A.claude);
  }
  // S5: a read of the cache index that fails during a flush never replaces the index with this tab's puts
  {
    const t = {}, base = { settings: SET() }, idx = [];
    for (let i = 0; i < 50; i++) { base[`flow2:nba:${i}`] = JSON.stringify({ tl: [i] }); idx.push([`flow2:nba:${i}`, 10]); }
    base.flowidx2 = JSON.stringify(idx);
    const st = trapStore(base, t), S = load(NAMES, st);
    let once = true; t.failGet = k => { if (k === 'flowidx2' && once) { once = false; return true; } return false; };
    S.cachePut('flow2:nba:999', { tl: [9] }); S.cacheFlush();
    const after1 = JSON.parse(st.flowidx2).map(e => e[0]);
    check('a flush whose read of the index fails writes nothing (50 entries stay listed; the put waits)', after1.length === 50 && !after1.includes('flow2:nba:999') && S.cacheIndex().length === 51, after1.length);
    S.cacheFlush();
    const after2 = JSON.parse(st.flowidx2).map(e => e[0]);
    check('…the next flush writes it: 51, the new one last', after2.length === 51 && after2[50] === 'flow2:nba:999', after2.length);
    st.flowidx2 = '{not json';
    const rebuilt = S.cacheIdxRead();
    check('an index that can\'t be parsed is rebuilt from the cache\'s own keys (none orphaned)', Array.isArray(rebuilt) && rebuilt.length === 51 && rebuilt.every(e => /^flow2:/.test(e[0])), rebuilt && rebuilt.length);
  }
  // a reviewed reading Tampermonkey won't write: the review isn't paid for again every round
  {
    const t = {}, st = trapStore({ settings: SET(), 'learn:nba': LREC(10), 'pred:nba:501': mkRec() }, t);
    t.failSet = (k, v) => k === 'pred:nba:501' && v && v.graded; // (the reviewed write only — e.g. too big for the store)
    const A = await reviewTab(st);
    for (let i = 0; i < 4; i++) await A.S.gradePending();
    const r = st['pred:nba:501'];
    check('a reviewed write refused: 4 rounds make one Claude call (it made 4), the learner counts it once (11)', A.claude === 1 && st['learn:nba'].games === 11 && !r.graded, { claude: A.claude, games: st['learn:nba'].games });
    check('…other tabs are told to wait (retryAt about an hour, "save"), and the strip says it was reviewed but not saved', r.retryWhy === 'save' && r.retryAt > Date.now() + 50 * 60000 && A.S.reviewShort(r) === 'reviewed, not saved yet' && /Tampermonkey wouldn't save the review/.test(A.S.reviewTxt(r)), [r.retryWhy, A.S.reviewShort(r)]);
    check('…the problem log names the game', kinds(A.S).includes('A review was made but Tampermonkey wouldn\'t save it'));
    t.failSet = null; await A.S.gradePending();
    check('…storage takes it again: the same review is saved with no new Claude call, off the queue, nothing counted twice', !!st['pred:nba:501'].graded && st['pred:nba:501'].graded.learned === 1 && A.claude === 1 && !('pred:nba:501' in st.gradeq.q) && st['learn:nba'].games === 11 && !A.S.gradeHold.has('pred:nba:501'),
      { graded: !!st['pred:nba:501'].graded, claude: A.claude, q: st.gradeq.q });
  }
  // a reading whose lease Tampermonkey won't write: Real isn't read for it every round
  {
    const t = { gets: [] }, st = trapStore({ settings: SET(), 'pred:nba:300': mkRec({ ended: true, gradeAfter: Date.now() - 60000 }) }, t);
    const A = await reviewTab(st);
    t.failSet = k => /^pred:/.test(k);
    const reads = () => A.paths.filter(x => /\/games\/300\//.test(x)).length;
    for (let i = 0; i < 4; i++) await A.S.gradePending();
    const h = A.S.gradeHold.get('pred:nba:300');
    check('a lease Tampermonkey refuses: 4 rounds read nothing from Real for it (they read /light and /stats every round: 8), no Claude call; held in the tab 3 minutes first', reads() === 0 && h && h.n === 1 && h.until > Date.now() + 2 * 60000 && A.claude === 0 && !st['pred:nba:300'].graded, [reads(), h]);
    t.failSet = null; h.until = 0; await A.S.gradePending();
    check('…once storage takes writes and the wait is over, it is reviewed', !!st['pred:nba:300'].graded && !A.S.gradeHold.has('pred:nba:300') && A.claude === 1 && reads() === 2, [A.claude, reads()]);
  }
  // the learner: a record that lost graded readings is restored from a bigger backup, and a smaller record never rotates over it
  {
    const yday = new Date(Date.now() - 864e5).toLocaleDateString('en-CA');
    const st = { settings: SET(), 'learn:nba': LREC(412), 'learnbak:nba': { at: Date.now() - 864e5, day: yday, ver: '1.28.0', L: LREC(412) } };
    const S = load(NAMES, st);
    st['learn:nba'] = { ...LREC(1), rec: { spread: { w: 1, l: 0, p: 0 } } }; // (a tab still on 1.27 whose read failed wrote a 1-game record)
    const L = S.getLearn('nba');
    check('a record with fewer graded readings than its backup (1 against 412) is restored from it and noted', L.games === 412 && st['learn:nba'].games === 412 && kinds(S).includes('The learner\'s record had lost graded readings — restored from its backup'), L.games);
    S.updateLearn('nba', 'pre', { picks: [] }, { at: 5, bar: 60, pred: PRED() }, 'pred:nba:5', Date.now());
    check('…the next review: 413, and the day\'s backup is the 412-game record', st['learn:nba'].games === 413 && st['learnbak:nba'].L.games === 412 && st['learnbak:nba'].day === today());
    const st2 = { settings: SET(), 'learn:nba': LREC(1), 'learnbak:nba': { at: Date.now() - 864e5, day: yday, ver: '1.28.0', L: LREC(412) } };
    const S2 = load(NAMES, st2);
    S2.learnSave('nba', LREC(2));
    check('…a smaller stored record never replaces a bigger backup at the day\'s first change (412 kept)', st2['learnbak:nba'].L.games === 412 && st2['learn:nba'].games === 2, st2['learnbak:nba'].L.games);
    const st3 = { settings: SET(), 'learn:nba': LREC(10), 'learnbak:nba': { at: 1, day: yday, ver: 'x', L: LREC(8) } };
    const S3 = load(NAMES, st3);
    check('…a record bigger than its backup is read as it is (nothing restored)', S3.getLearn('nba').games === 10 && !kinds(S3).some(k => /restored/.test(k)));
  }
  // S3: 📈 opened while a reading is being made — measured once the reading is done (📈 drawn again)
  {
    const st = { settings: SET(), 'learn:nba': LREC(3), 'pred:nba:5': gradedRec(2, 1) };
    const dom = stubDom(), A = await reviewTab(st, { doc: dom.doc, setTimeout: fn => setTimeout(fn, 1) });
    A.S.mount(); A.S.cur.phase = 'busy';
    click(A.S, { act: 'record' }); await sleep(20);
    check('📈 opened during a reading: not measured, and it says when it will be (not "not measured yet"); ⚙ too', !st.storeStat && /Storage: measured once the reading being made is done/.test(txt(A.S.storeHtml())) && A.S.storeTotalTxt() === 'measured in 📈 once the reading being made is done', [txt(A.S.storeHtml()), A.S.storeTotalTxt()]);
    A.S.cur.phase = 'done'; A.S.render(); await till(30, () => st.storeStat);
    check('…the reading done and 📈 drawn again: measured', !!st.storeStat && /Stored: learner/.test(txt(A.S.storeHtml())) && /\(details in 📈\)$/.test(A.S.storeTotalTxt()), A.S.storeTotalTxt());
  }
  // the Results tab: a void reading's words end with one full stop; a missing API key isn't "learning is off"
  {
    const st = { settings: SET({ learn: false }), 'pred:nba:90': gradedRec(9, 4),
      'pred:nba:90:live': mkRec({ kind: 'live', ended: true, at: Date.now() - 4.5 * 3600e3, live: { away: 10, home: 12, period: '1st', clock: '3:00' }, graded: { at: Date.now(), void: true, summary: 'Game was not played.' } }) };
    const A = await reviewTab(st, { doc: stubDom().doc });
    A.S.activate({ id: 90, sport: 'nba' }, '/x90'); await till(40, () => A.S.cur.data);
    click(A.S, { which: 'live' });
    const h = txt(A.S.predHtml());
    check('a void reading on the Results tab: "This reading: Game was not played. The results …" (one full stop)', /This reading: Game was not played\. The results/.test(h) && !/\.\./.test(h), (h.match(/This reading:.{0,60}/) || [''])[0]);
    const S = load(NAMES, { settings: SET({ apiKey: '' }) }), r = mkRec({ ended: true });
    check('no API key (learning on): the strip and the FINAL line say the key is missing, not that learning is off', S.reviewShort(r) === 'not reviewed (no API key in ⚙)' && /once an API key is in ⚙/.test(S.reviewTxt(r))
      && load(NAMES, { settings: SET({ learn: false }) }).reviewShort(r) === 'not reviewed (learning is off)', [S.reviewShort(r), S.reviewTxt(r)]);
  }

  done();
})().catch(e => { console.log('WRONG crashed:', e && e.stack || e); process.exitCode = 1; });
