// 1.67.0 (b) — the review's findings, one check (or two) a finding, each failing on the build before the fix:
//   b1  "Copy legs" on a combo the list no longer holds: the list drawn again — never a TypeError (the guard had gone into a comment)
//   b2  Best picks' sport and order are one list's — a list of one sport never opens on "· NHL only" with no chip to undo it
//   b3  the list's alerts while Real's tab is behind another: their own turn (a timer), not a drawing of the list
//   b4  Edit games: the kept summary (marks by the old games' places) made again, the games left out only those still listed
//   b5  a row's "(read 2 min ago)" moves with the time: its age is in bgWatch's word for the list
//   b6  the head's "🎯 <list> · d/N read" counts a game the games index let go by its saved reading (as the shelf does)
//   b7  the alt lines' combos filed by their chance now (G9's rule); "this list's bar" wherever the list's own bar is meant
//   b8  "its reading $…" and "This list's readings" only for the list's own readings — never another list's, never one read by hand
//   b9  Delete lets a reading of the list with Claude run while Undo can bring it back — stopped once it can't
//   b10 the way back to a list (Lists; "‹ 🎯" before 1.83.8) is one, once: let go when the list (or the shelf) opens or the list closes
//   b11 the picker loads each picked game's readings once a drawing (the cost line and the game's note read the same)
// The readings are the 1.32 fixtures, built as readingSteps builds them; Real is never asked (no fetch in these checks).
//   node tests/v167b_rev_unit.js      (RP_FILE=<another copy of the script> runs it against that copy — the base fails its checks)
'use strict';
process.env.TZ = 'America/New_York';
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const deep = x => JSON.parse(JSON.stringify(x));
const T = 60, HR = 3600e3, MIN = 60000;
const has = (S, n) => { try { return S && !S.err && S[n] !== undefined; } catch { return false; } };
const tryV = (f, d = null) => { try { return f(); } catch (e) { return d === 'err' ? `THREW ${String(e && e.message || e)}` : d; } };
const NEW = ['mxAgoSig', 'mxBarName', 'mxRecOf', 'mxAlertTick', 'MX_UNDO', 'mxRecord'];
const NAMES = ['cur', 'view', 'settings', 'BGQ', 'multiHtml', 'multiBuild', 'multiBuilt', 'multiGames', 'multiPut', 'multiGet', 'multiAll', 'multiLegs', 'multiTop', 'multiSig', 'multiLegLive', 'multiComboLive',
  'multiComboSt', 'multiHomeHtml', 'headHtml', 'pickHtml', 'pickOpen', 'pickCost', 'onClick', 'fracLeftRaw', 'goalCurve', 'sgpBuild', 'sgpLines', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'totRow',
  'liveOf', 'lcAdj', 'loadPreds', 'cacheKey', 'multiRec', 'mxNowC', 'MULTI_HOME', ...NEW.map(n => `~${n}`)];
const L0 = (store = {}, opts = {}) => { // (a name the copy doesn't have is left out — the base loads, and fails the checks that need it)
  let names = NAMES.slice();
  for (let i = 0; i < 40; i++) { try { return load(names, store, { file: FILE, ...opts }); } catch (e) { const m = /ReferenceError: (\w+) is not defined/.exec(String(e && e.stack || e)); if (!m) return { err: String(e) }; names = names.filter(n => n.replace(/^~/, '') !== m[1]); } }
  return { err: 'too many names missing' };
};
const click = (S, act, data = {}, d = null) => tryV(() => S.onClick({ target: { closest: () => ({ dataset: { act, ...data }, getAttribute: () => null }) } }), d);
const settingsOf = (x = {}) => ({ minConf: T, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: false, together: false, deep: false, model: 'claude-sonnet-5-5', open: true, pinned: true, totalsHigh: false, ...x });

// ── the readings: nba (BOS @ DAL), nhl (BOS @ TOR), soccer (FUL @ TOT) — the 1.32 fixtures, built as readingSteps builds them ─────────
const S0 = L0({ settings: settingsOf({ learn: true }) });
const FXM = S0.err ? null : require('./_sgp_fx')(S0, T);
const READ = {};
if (FXM) for (const sport of ['nba', 'nhl', 'soccer']) { const m = FXM.moment(FXM.FX[sport]()), b = FXM.build(S0, m, { at: 1700000000000 + Object.keys(READ).length }); READ[sport] = { ...deep(b.saved), sport, kind: 'pre', bar: T, auto: 'pick', cost: 0.42 }; }
const IDS = { nba: 7, nhl: 101, soccer: 102 };
const NOW = Date.now(), START = NOW + 3 * HR;
const gOf = (sp, start = START) => ({ key: `${sp}:${IDS[sp]}`, sport: sp, id: IDS[sp], label: READ[sp] ? READ[sp].label : `${sp} game`, start });
const storeOf = (x = {}) => { const st = { settings: settingsOf(x.settings), ...(x.st || {}) }; for (const sp of x.read || ['nba', 'nhl', 'soccer']) if (READ[sp]) st[`pred:${sp}:${IDS[sp]}`] = { ...deep(READ[sp]), ...((x.recs || {})[sp] || {}) }; return st; };
const listOf = (id, games, extra = {}) => ({ id, made: NOW - 1000, games, ...extra });

(async () => {
  check('loads the script and builds the three readings', !S0.err && Object.keys(READ).length === 3, S0.err);

  // ── b1 "Copy legs" on a combo no longer in the list ─────────────────────────────────────────────────────────────────────────────
  {
    let copied = ''; const st = storeOf(), S = L0(st, { clipboard: t => { copied = t; } });
    tryV(() => S.multiPut(listOf('m1', [gOf('nba'), gOf('nhl'), gOf('soccer')])));
    Object.assign(S.view, { open: true, multi: 'm1' });
    const r = click(S, 'multiCopy', { k: 'nba:7/T99,nhl:101/T98', lm: 'main' }, 'err');
    check('b1 "Copy legs" on a combo the list no longer holds (a reading landed, the bar moved in another tab): the list drawn again — no TypeError, nothing copied', !/^THREW/.test(String(r)) && copied === '', { r, copied: copied.slice(0, 80) });
    const s = S.multiGet('m1'), games = tryV(() => S.multiGames(s), []), B = tryV(() => S.multiBuilt(s, games, T), { combos: [] }), x = (B.combos || [])[0];
    const r2 = x ? click(S, 'multiCopy', { k: S.multiSig(x, games), lm: 'main' }, 'err') : 'no combo';
    check('…a combo it holds: copied as before', !/^THREW|no combo/.test(String(r2)) && /\d legs across \d games, together \d+%/.test(copied), { r2, copied: copied.slice(0, 120) });
  }

  // ── b2 the best picks' sport and order: one list's ──────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st);
    tryV(() => S.multiPut(listOf('mA', [gOf('nba'), gOf('nhl')], { name: 'Two sports' })));
    tryV(() => S.multiPut(listOf('mD', [gOf('nba')], { name: 'One sport' })));
    Object.assign(S.view, { open: true, multi: 'mA' });
    click(S, 'multiSp', { k: 'nhl' });
    const hA = strip(tryV(() => S.multiHtml(), ''));
    click(S, 'multiOpen', { id: 'mD' });
    const hD = strip(tryV(() => S.multiHtml(), ''));
    check('b2 NHL picked on a two-sport list, then a list of NBA alone opened: its own best picks — never "· NHL only" with nothing over the bar and no chip to undo it', / · NHL only/.test(hA) && !/NHL only/.test(hD) && !/No team pick over/.test(hD) && /Best team picks across the games/.test(hD), (hD.match(/Best team picks[^]{0,160}/) || [hD.slice(0, 200)])[0]);
    click(S, 'multiOpen', { id: 'mA' });
    check('…the two-sport list again: its own choice kept (NHL only)', / · NHL only/.test(strip(tryV(() => S.multiHtml(), ''))));
  }

  // ── b3 the list's alerts while Real's tab is behind another: through their own timer ───────────────────────────────────────────────
  {
    const sent = []; global.GM_notification = o => { sent.push(o); };
    try {
      const ivs = [], doc = { hidden: true, title: '' }, st = storeOf({ settings: { alerts: true } }), now = Date.now();
      const S = L0(st, { doc, setInterval: (fn, ms) => { ivs.push({ fn, ms }); return ivs.length; } });
      tryV(() => S.multiPut(listOf('m3', [gOf('nba', now - 3 * HR), gOf('nhl', now - 2 * HR)], { name: 'Late' })));
      const s = S.multiGet('m3'), games = tryV(() => S.multiGames(s), []), B = tryV(() => S.multiBuilt(s, games, T), { singles: [] }), top = tryV(() => S.multiTop(B.singles), []);
      const lost = top.find(l => games[l.gi] && games[l.gi].key === 'nba:7');
      if (lost) st['pred:nba:7'].settled = { at: now, picks: [{ ref: lost.ref, done: 'lost' }] }; // (the game over while you were on another tab: settlePending marks it — no drawing of the list)
      const tick = ivs.filter(x => /mxAlertTick/.test(String(x.fn)));
      for (const x of tick) tryV(() => x.fn());
      const got = sent.map(o => `${o.title} | ${o.text}`);
      check('b3 Real\'s tab behind another, a leg of a list settled lost: the alert comes from the list\'s own turn (a timer) — not only from a drawing of the list, which never happens while the tab is hidden', !!lost && tick.length === 1 && got.length === 1 && /^❌ Realora · A leg lost \| BOS @ DAL: .+ — lost \(Late\)/.test(got[0]), { lost: lost && lost.ref, timers: tick.length, got }); // (1.93.0: the owner: "Add emojis to the notifications.")
      doc.hidden = false; tryV(() => { Object.assign(S.view, { open: true, multi: 'm3' }); S.multiHtml(); });
      for (const x of tick) tryV(() => x.fn());
      check('…back on the tab: the list drawn, nothing sent twice; its turn sends nothing while you look', sent.length === 1 && Object.keys(st.alerted || {}).some(k => /^ml\|x\|nba:7\|/.test(k)), { n: sent.length, ids: Object.keys(st.alerted || {}) });
    } finally { delete global.GM_notification; }
  }

  // ── b4 Edit games: the kept summary made again ──────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st), now = Date.now();
    const sum = { at: now, k: 'team', T, r: 2, n: 2, t: { l: [5, 3, 0, 0, 0, 0], c: [1, 2, 0, 0], n: 0, nc: 0 }, m: [[0, 'T1', 0, 'w'], [1, 'T1', 0, 'l'], [1, 'T2', 0, 'l']] };
    tryV(() => S.multiPut(listOf('mS', [gOf('nba', now - 26 * HR), gOf('nhl', now - 26 * HR)], { name: 'Sat', sum, cut: ['nhl:101'] })));
    tryV(() => S.pickOpen('mS')); if (S.view.pick) S.view.pick.sel = [gOf('nba', now - 26 * HR), gOf('soccer', now + 20 * HR)];
    click(S, 'pickRead');
    const s1 = S.multiGet('mS') || {}, rec = has(S, 'mxRecord') ? tryV(() => S.mxRecord(now), {}) : {};
    check('b4 Edit games — the NHL game out, tomorrow\'s soccer game in: the kept summary (its marks by the old games\' places) is let go, the game left out no longer listed', s1.games && s1.games.length === 2 && !('sum' in s1) && !('cut' in s1) && rec.lists === 0, { sum: !!s1.sum, cut: s1.cut, lists: rec.lists, sp: rec.sp });
    tryV(() => S.multiPut(listOf('mT', [gOf('nba', now - 26 * HR), gOf('nhl', now - 26 * HR)], { name: 'Sun', sum, cut: ['nhl:101'] })));
    tryV(() => S.pickOpen('mT')); click(S, 'pickRead');
    const s2 = S.multiGet('mT') || {};
    check('…Save with the same games: the summary and the game left out kept', !!s2.sum && JSON.stringify(s2.cut) === '["nhl:101"]', { sum: !!s2.sum, cut: s2.cut });
  }

  // ── b5 a row's read age moves with the time ─────────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st), now = Date.now(), real = Date.now;
    tryV(() => S.multiPut(listOf('m5', [gOf('nba', now - 40 * MIN), gOf('nhl')])));
    st.bgLive = { 'nba:7': { st: 'live', at: now - 2 * MIN, sc: [50, 48], pn: '3rd' } };
    Object.assign(S.view, { open: true, multi: 'm5' });
    const h0 = strip(tryV(() => S.multiHtml(), '')), a0 = has(S, 'mxAgoSig') ? S.mxAgoSig('m5') : null;
    let a1 = null, h1 = '';
    try { Date.now = () => real() + 8 * MIN; a1 = has(S, 'mxAgoSig') ? S.mxAgoSig('m5') : null; h1 = strip(tryV(() => S.multiHtml(), '')); } finally { Date.now = real; }
    check('b5 "(read 2 min ago)" with Real\'s reads stopped: 8 minutes on, the word bgWatch draws the list by has moved — the row then says "(read 10 min ago)"', /\(read 2 min ago\)/.test(h0) && a0 !== null && a1 !== null && a0 !== a1 && /\(read 10 min ago\)/.test(h1), { a0, a1, h1: (h1.match(/LIVE · BOS 50-48 DAL[^)]*\)/) || [''])[0] });
    check('…the list\'s word in bgWatch carries the rows\' ages', /sig = JSON\.stringify\(\[view\.multi, s \? multiGames\(s\)[^\n]*mxAgoSig\(view\.multi\)\]\)/.test(SRC));
  }

  // ── b6 the head's read count ───────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st), now = Date.now();
    tryV(() => S.multiPut(listOf('m6', [gOf('nba', now - 12 * 864e5), gOf('nhl', now - 12 * 864e5), gOf('soccer', now - 12 * 864e5)], { name: 'Old' })));
    Object.assign(S.view, { open: true, multi: 'm6' }); S.cur.phase = 'ready';
    const hd = strip(tryV(() => S.headHtml(), ''));
    check('b6 a list 12 days old, its three games read, none in the games index any more (10 days): the head says "🎯 Old · 3/3 read", as its card on the shelf', /(?:🎯 )?Old · 3\/3 read/.test(hd) /* (1.70.7 F26: the list's head title carries no 🎯 of its own) */, hd.slice(0, 120));
  }

  // ── b7 the alt lines' combos filed by now; the list's own bar named so ────────────────────────────────────────────────────────────
  if (FXM) {
    const st = storeOf({ read: ['nba', 'nhl'] }), S = L0(st), now = Date.now();
    tryV(() => S.multiPut(listOf('m7', [gOf('nba', now - HR), gOf('nhl')])));
    const games = S.multiGames(S.multiGet('m7')), m = FXM.moment(FXM.FX.nba(), 0.5); FXM.lend(S, m);
    Object.assign(S.cur, { key: 'nba:7', sport: 'nba', preds: { pre: games[0].rec }, data: games[0].rec });
    Object.assign(S.view, { open: true, multi: 'm7', multiAlt: true });
    const AB = tryV(() => S.multiBuilt(S.multiGet('m7'), games, T, 'alt'), { combos: [] }), h = tryV(() => S.multiHtml(), '');
    const altAt = h.indexOf('Combos of alt lines across the games'), under = h.indexOf('<div class="sec">Under ', altAt);
    const rows = (AB.combos || []).map(x => { const nowC = S.mxNowC(x, games), i = h.indexOf(`data-k="${S.multiSig(x, games)}"`, altAt); return { c: x.c, was: x.under, nowC, filedUnder: i > under && under > altAt, want: nowC < T }; });
    const moved = rows.filter(r => r.was !== r.want);
    check('b7 the alt lines\' combos with a game on: filed at or under the bar by their chance now — "now 61%" no longer under "Under your bar" (G9, for the alt fold too)', altAt > 0 && moved.length > 0 && rows.every(r => r.filedUnder === r.want) && /Under your bar <span[^>]*>· from \d+% — by the chance now once a game is on/.test(h.slice(altAt)), rows);
    const st2 = storeOf({ read: ['nba', 'nhl'] }); let copied = ''; const S2 = L0(st2, { clipboard: t => { copied = t; } });
    tryV(() => S2.multiPut(listOf('m7b', [gOf('nba'), gOf('nhl')], { min: 75, kind: 'both' })));
    Object.assign(S2.view, { open: true, multi: 'm7b', multiAlt: true });
    const h2 = strip(tryV(() => S2.multiHtml(), '')); click(S2, 'multiCopyAll');
    check('…a list on 75%+ with ⚙ at 60: "this list\'s bar" wherever its bar is meant — the alt fold, "Under …", a row\'s props, the copy — never "your bar" with the list\'s number', !/\byour bar\b/.test(h2) && /this list's bar \(75%\+\)/.test(h2) && /— \d+ games, this list's bar 75%/.test(copied), { your: (h2.match(/.{0,40}\byour bar\b.{0,40}/g) || []).slice(0, 4), copy: copied.split('\n')[0] });
  }

  // ── b8 the list's own readings ─────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const t0 = 1700000000000; // (the fixtures' readings are made at t0 + 0…2)
    const st = storeOf({ recs: { nba: { autoList: 'mA8' }, nhl: { auto: undefined, at: t0 + 5000 } } }), S = L0(st);
    tryV(() => S.multiPut({ id: 'mA8', made: t0 - 1000, games: [gOf('nba'), gOf('soccer')] }));
    tryV(() => S.multiPut({ id: 'mB8', made: t0 + 1000, games: [gOf('nba'), gOf('nhl'), gOf('soccer')], name: 'B' }));
    Object.assign(S.view, { open: true, multi: 'mB8' });
    click(S, 'multiRow', { k: 'nba:7' }); const hN = strip(tryV(() => S.multiHtml(), ''));
    click(S, 'multiRow', { k: 'nhl:101' }); const hH = strip(tryV(() => S.multiHtml(), ''));
    check('b8 a game list A paid for, on list B made after it: "read for another list" — never "its reading $0.42"; one read by hand since B was made: "read on its own"', /read for another list/.test(hN) && !/its reading \$0\.42/.test(hN) && /read on its own/.test(hH), { nba: (hN.match(/(read for another list|its reading \$[\d.]+|read before this list)/) || [''])[0], nhl: (hH.match(/(read on its own|read before this list|its reading)/) || [''])[0] });
    Object.assign(S.view, { multi: 'mA8', mlRow: 'mA8|nba:7' }); const hA = strip(tryV(() => S.multiHtml(), ''));
    check('…B\'s spend strip counts none of them (no "This list\'s readings" for what another list or you paid); A\'s counts its own — the one it names and the one read for a list since it was made', !/This list's readings/.test(hN) && !/This list's readings/.test(hH) && /This list's readings: \$0\.84 for 2/.test(hA) && /its reading \$0\.42/.test(hA), { B: (hN.match(/This list's readings[^·]*/) || ['none'])[0], A: (hA.match(/This list's readings[^·]*/) || ['none'])[0] });
    check('…a list\'s reading names its list (bgReadOne: autoList on the saved reading)', /\.\.\.\(lr && job\.group \? \{ autoList: String\(job\.group\)\.replace\(\/\^multi:\/, ''\) \} : \{\}\) \}, beforeSave/.test(SRC));
  }

  // ── b9 Delete and Undo: a reading of the list with Claude never stopped while Undo can bring it back ────────────────────────────────
  {
    const tos = [], st = storeOf({ read: ['nhl', 'soccer'] }), S = L0(st, { setTimeout: (fn, ms) => { tos.push({ fn, ms }); return tos.length; } });
    tryV(() => S.multiPut(listOf('m9', [gOf('nba'), gOf('nhl'), gOf('soccer')], { name: 'Nine' })));
    if (!S.BGQ.lr) S.BGQ.lr = new Map(); const ctl = new AbortController();
    S.BGQ.lr.set('nba:7', { key: 'nba:7', src: 'pick', group: 'multi:m9', ctl, step: 'Claude is reading the game (no odds)', claude: true });
    Object.assign(S.view, { open: true, multi: 'm9' });
    click(S, 'multiDel');
    const a0 = ctl.signal.aborted;
    click(S, 'multiUndo');
    for (const x of tos.filter(x => x.ms > (has(S, 'MX_UNDO') ? S.MX_UNDO : 10000) + 1000)) tryV(() => x.fn());
    check('b9 Delete then Undo within its 10 s: the reading of the list\'s game with Claude runs on — never stopped, paid for and read again from the start', !!S.multiGet('m9') && a0 === false && ctl.signal.aborted === false, { deletedStopped: a0, afterUndo: ctl.signal.aborted });
    tos.length = 0; Object.assign(S.view, { multi: 'm9' }); click(S, 'multiDel');
    const a1 = ctl.signal.aborted, later = tos.filter(x => x.ms > (has(S, 'MX_UNDO') ? S.MX_UNDO : 10000) + 1000);
    for (const x of later) tryV(() => x.fn());
    check('…deleted and not brought back: its readings under way stopped once Undo can no longer bring it back', !S.multiGet('m9') && a1 === false && later.length === 1 && ctl.signal.aborted === true, { atDelete: a1, timers: later.length, after: ctl.signal.aborted });
    const ctl2 = new AbortController(); S.BGQ.lr.set('nhl:101', { key: 'nhl:101', src: 'pick', group: 'multi:m9s', ctl: ctl2, step: 'x' });
    tryV(() => S.multiPut(listOf('m9s', [gOf('nhl'), gOf('soccer')], { stop: Date.now() }))); S.view.mlUndo = null; S.view.multi = 'm9s'; tos.length = 0;
    click(S, 'multiDel'); click(S, 'multiUndo');
    check('…a list you had stopped: Undo brings it back stopped, as it was', !!S.multiGet('m9s') && !!S.multiGet('m9s').stop);
  }

  // ── b10 the way back let go once the list is back ─────────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st);
    tryV(() => S.multiPut(listOf('m10', [gOf('nba'), gOf('nhl')], { name: 'Ten' })));
    Object.assign(S.view, { open: true, multi: 'm10' });
    click(S, 'multiGo', { k: 'nba:7' });
    const h0 = S.view.mlBack; click(S, 'pickHead'); const h1 = S.view.multi;
    click(S, 'multiClose'); click(S, 'pickHead'); const h2 = S.view.multi;
    check('b10 Open on Real, Lists back to the list, then Done: Lists no longer leads back to it for the rest of the night — it opens Your lists', h0 === 'm10' && h1 === 'm10' && !S.view.mlBack && h2 === S.MULTI_HOME, { h0, h1, h2, back: S.view.mlBack });
    click(S, 'multiOpen', { id: 'm10' }); click(S, 'multiGo', { k: 'nba:7' }); click(S, 'multiHome');
    check('…and "Your lists" opened lets it go too', !S.view.mlBack);
  }

  // ── b11 the picker: each picked game's readings loaded once a drawing ─────────────────────────────────────────────────────────────
  {
    const st0 = storeOf({ read: ['nba', 'nhl'] }); let on = false, n = 0;
    const st = new Proxy(st0, { get(t, k) { if (on && typeof k === 'string' && k.startsWith('pred:nba:7')) n++; return t[k]; } });
    const S = L0(st);
    tryV(() => S.pickOpen()); if (S.view.pick) S.view.pick.sel = [gOf('nba'), gOf('nhl')];
    on = true; n = 0; tryV(() => S.multiRec(S.loadPreds(S.cacheKey('nba', 7)))); const one = n;
    n = 0; const h = tryV(() => S.pickHtml(), ''); const drawn = n; on = false;
    check('b11 the picker drawn with BOS @ DAL picked: its readings read once — the cost line and its note "read · …" from the same look', one > 0 && drawn === one && /read · /.test(strip(h)), { oneLoad: one, inADrawing: drawn });
  }
  done();
})().catch(e => { console.log('WRONG the test crashed: ' + (e && e.stack || e)); done(); });
