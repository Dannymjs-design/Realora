// 1.68.0 (d) — more of the games list, the combos and the slip: a list game not read yet that may start before its turn; the picker's
// game under way with its score and period; the tray's countdown; each list game's paid first step kept while the list reads 4 at once;
// a combo's "needs a high-scoring game" tag (its card and the slip); the slip's "same kind of night" warning and "what breaks it"; and the
// Top picks row that holds your open combo. The combos' readings are tests/_sgp_fx.js's made-up games; the rest is made up in Real's shapes.
// The review's findings (marked "(review N)") each fail on the build before their fix as well.
//   node tests/v168d_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 1.67.0; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
/** A check whose body may throw (a name the copy lacks): a throw is WRONG, with its message. f → [ok, got]. */
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const MIN = 60000, H1 = 3600e3, NOW = Date.now(), deep = x => JSON.parse(JSON.stringify(x));
const fetch = () => new Promise(() => {});

// ── 1. the kept first step: a list's games have room of their own (#140) ──
{
  const list = { id: 'L1', made: NOW - 5 * MIN, kind: 'team', games: [1, 2, 3, 4, 5, 6].map(i => ({ sport: 'nba', id: 100 + i, label: `A${i} @ H${i}`, start: NOW + 2 * H1 })) };
  const S = load(['r1Keep', 'r1All', 'r1Drop', 'settings'], { settings: { minConf: 60, model: 'claude-sonnet-5-5' }, multi: { v: 1, sets: [list] } });
  const raw = JSON.stringify({ winner: { team: 'A', win_probability: 60 } });
  T('1. six list games kept while the list reads (4 at once, two whose picks failed) beside five other readings: every list game\'s first step stays, the others the 4 newest (1.67.0 kept the 4 newest of all)', () => {
    const tick = () => { const t0 = Date.now(); while (Date.now() - t0 < 3) { /* each keep its own moment: newest first is then well defined */ } };
    for (let i = 1; i <= 6; i++) { S.r1Keep(`nba:${100 + i}|pre`, raw, 'm', false); tick(); S.r1Keep(`nhl:${200 + i}|pre`, raw, 'm', false); tick(); }
    const m = S.r1All(), L = Object.keys(m).filter(k => /^nba:/.test(k)), O = Object.keys(m).filter(k => /^nhl:/.test(k));
    return [L.length === 6 && O.length === 4 && !O.includes('nhl:201|pre') && !O.includes('nhl:202|pre'), { list: L.length, other: O }]; });
  T('1. …and one let go at its save leaves the other list games\' kept (r1Drop as before)', () => { S.r1Drop('nba:103|pre'); const m = S.r1All(); return [!m['nba:103|pre'] && !!m['nba:104|pre'] && Object.keys(m).length === 9, Object.keys(m)]; });
  const S2 = load(['r1Keep', 'r1All', 'settings'], { settings: { minConf: 60 }, multi: { v: 1, sets: [list] } });
  T('1. …a game no list holds is capped at R1_MAX (4) as before (guard)', () => { for (let i = 1; i <= 7; i++) { S2.r1Keep(`soccer:${300 + i}|pre`, raw, 'm', false); const t0 = Date.now(); while (Date.now() - t0 < 3) { /* its own moment */ } } return [Object.keys(S2.r1All()).sort().join() === 'soccer:304|pre,soccer:305|pre,soccer:306|pre,soccer:307|pre', Object.keys(S2.r1All())]; });
}
// ── 1b. (review 3) each kept first step its own storage key: a keep, a look-up and a drop touch only their own ──
{
  const raw = JSON.stringify({ winner: { team: 'A', win_probability: 60 } });
  const fresh = (x = {}) => ({ at: Date.now(), j: raw, model: 'm', deep: false, m: 'claude-sonnet-5-5', ns: '', ...x });
  const log = [], st = new Proxy({ settings: { minConf: 60, model: 'claude-sonnet-5-5' } }, { set(t, k, v) { log.push(`set ${String(k)}`); t[k] = v; return true; }, deleteProperty(t, k) { log.push(`del ${String(k)}`); delete t[k]; return true; } });
  const S = load(['r1Keep', 'r1Kept', 'r1Drop', 'storeFam', 'settings'], st);
  T('1. (review 3) a keep writes its own key, "r1:{sport}:{id}|pre" — never the one map (r1keep) every keep and drop read and wrote whole', () => {
    S.r1Keep('nba:1|pre', raw, 'm', false); S.r1Keep('nba:2|pre', raw, 'm', false);
    return [!!st['r1:nba:1|pre'] && !!st['r1:nba:2|pre'] && !('r1keep' in st), Object.keys(st)]; });
  T('1. (review 3) …a drop deletes its own key and writes nothing else — the other game\'s keep untouched', () => {
    log.length = 0; S.r1Drop('nba:1|pre'); return [log.join() === 'del r1:nba:1|pre' && !!st['r1:nba:2|pre'] && !!S.r1Kept('nba:2|pre', false), log]; });
  T('1. (review 3) …a look-up writes nothing', () => { log.length = 0; const k = S.r1Kept('nba:2|pre', false); return [!!k && !log.length && 'r1:nba:2|pre' in st, log]; });
  T('1. (review 3) …an expired keep is let go where it is read, not only at a keep', () => {
    st['r1:nba:9|pre'] = fresh({ at: Date.now() - 4 * H1 }); const k = S.r1Kept('nba:9|pre', false); return [k === null && !('r1:nba:9|pre' in st), Object.keys(st)]; });
  T('1. (review 3) the keys are named in the problem log\'s storage families — "kept first steps"', () => [S.storeFam('r1:nba:1|pre') === 'kept first steps' && S.storeFam('r1keep') === 'kept first steps', [S.storeFam('r1:nba:1|pre'), S.storeFam('r1keep')]]);
  const st2 = { settings: { minConf: 60, model: 'claude-sonnet-5-5' }, r1keep: { 'nba:5|pre': fresh(), 'nba:6|pre': fresh({ at: Date.now() - 4 * H1 }) } };
  const S2 = load(['r1Kept', 'settings'], st2);
  T('1. (review 3) a 1.67.0 tab\'s map is read once and moved at the tab\'s first look: its live entry into a key of its own, the expired let go, the map deleted', () => {
    const k = S2.r1Kept('nba:5|pre', false); return [!!k && k.json.winner.team === 'A' && !!st2['r1:nba:5|pre'] && !st2['r1:nba:6|pre'] && !('r1keep' in st2), Object.keys(st2)]; });
  T('1. …a map a tab not reloaded yet writes after that is still read (guard)', () => { st2.r1keep = { 'nba:7|pre': fresh() }; return [!!S2.r1Kept('nba:7|pre', false), Object.keys(st2)]; });
}

// ── 2. the tray's countdown beside the elapsed clock (#68) ──
{
  const S = load(['trayHtml', 'cur', 'settings'], { settings: { minConf: 60 } });
  const now = Date.now(), run = (x = {}) => ({ key: 'nba:7', label: 'LAL @ MIN', path: '/x', kind: 'pre', at: now - 20000, step: 'Claude is reading the game', pausedMs: 0, plan: null, ctl: { signal: { aborted: false } },
    tm: { start: now - 20000, cur: 'read', at: { real: [now - 20000, now - 10000], read: [now - 10000, 0] }, skip: {}, pausedIn: 0 }, ...x });
  T('2. a reading under way in the tray: its countdown beside its elapsed clock — "about 0:38 left · ready ~…" (std: 20 s of the read and the picks\' 18 s to come)', () => {
    const h = String(S.trayHtml([run()], [])), t = txt(h); return [/data-teta="nba:7"/.test(h) && /0:20 · about 0:38 left · ready ~\d/.test(t), t]; });
  T('2. …none while paused (its row says Paused) or saved (its last steps run on) (guard: no countdown there)', () => {
    const a = String(S.trayHtml([run({ paused: true, pausedAt: now })], [])), b = String(S.trayHtml([run({ saved: true })], [])); return [!/data-teta|left · ready/.test(a + b), [txt(a), txt(b)]]; });
  T('2. …the tray\'s signature leaves the countdown\'s text out (a row is never rewritten for it) and its tick moves it', () => {
    const body = (SRC.match(/function trayDraw\(\) \{[\s\S]*?\n {2}\}\n/) || [''])[0], tick = (SRC.match(/function trayTick\(\) \{[\s\S]*?\n {2}\}\n/) || [''])[0];
    return [/data-teta="\[\^"\]\*">\)\[\^<\]\*\/g, '\$1'\)/.test(body) && /\[data-teta\]/.test(tick), [body.length, tick.length]]; });
}

// ── 3. the picker: a game under way with its score and period (#25) ──
{
  const ed = new Date(NOW).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }), d0 = new Date(NOW), sod = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate()).getTime(), early = t => Math.max(sod + MIN, t);
  const sg = (id, a, h, st, extra = {}) => ({ id, sport: 'nhl', start: st, status: 'scheduled', isClosed: false, a: { key: a }, h: { key: h }, ...extra });
  const st = { settings: { minConf: 60, dailyBudget: 50 }, 'pred:nhl:13': { sport: 'nhl', label: 'LOU @ UK', kind: 'pre', at: NOW - 5 * H1, ver: '1.67.0', bar: 60, pred: { summary: 's', winner: { team: 'UK', win_probability: 60 }, team_picks: [], player_props: [] } },
    bgLive: { 'nhl:13': { at: NOW - MIN, st: 'live', sc: [1, 2], pn: '2nd' } } };
  const games = [sg(13, 'LOU', 'UK', early(NOW - H1)), sg(14, 'BOS', 'TOR', early(NOW - H1), { status: 'inprogress', period: 3, periodName: '3rd' }), sg(15, 'NYR', 'NJD', Math.max(NOW + 2 * MIN, Math.min(sod + 864e5 - 2 * MIN, NOW + 3 * H1)))]; // (1.69.0: inside your own day — 3 hours on, after 21:00 the game to come fell on tomorrow and this guard failed by the clock)
  for (const d of new Set([ed, new Date(NOW + 864e5).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }), new Date(NOW - 864e5).toLocaleDateString('en-CA', { timeZone: 'America/New_York' })])) st[`slate:nhl:${d}`] = { at: NOW, games };
  const S = load(['cur', 'view', 'settings', 'pickHtml'], st);
  let h = ''; try { S.view.pick = { day: 0, sport: 'nhl', busy: new Set(), sel: [], set: null }; h = txt(S.pickHtml()); } catch (e) { h = `threw: ${e.message}`; }
  T('3. the picker: a read game under way says its score and period from the panel\'s own fresher read — "LOU @ UK live · read · LOU 1-2 UK · 2nd period"', () => [/LOU @ UK live · read · LOU 1-2 UK · 2nd period/.test(h), (h.match(/LOU @ UK[^A-Z]{0,60}[A-Z ]{0,12}[^A-Z]{0,30}/) || [h.slice(0, 200)])[0]]);
  T('3. …a game the panel holds no score for says Real\'s list\'s own period, named as Real\'s list — "live — not read before it started · 3rd period on Real\'s list"', () => [/BOS @ TOR live — not read before it started · 3rd period on Real's list/.test(h), (h.match(/BOS @ TOR.{0,80}/) || [''])[0]]);
  T('3. (review 5) the picker\'s live rows read the games index and the background\'s live reads once a drawing, not once a row', () => {
    const n = {}, st3 = new Proxy(deep(st), { get(t, k) { if (typeof k === 'string') n[k] = (n[k] || 0) + 1; return t[k]; } });
    const Y = load(['pickLiveTxt', 'cur', 'settings'], st3), now = Date.now(); for (const k of Object.keys(n)) delete n[k];
    const got = [13, 13, 13, 14].map(id => Y.pickLiveTxt(games.find(x => x.id === id), 'nhl', now));
    return [/LOU 1-2 UK/.test(got[0]) && (n.bgLive || 0) === 1 && (n.gamesIdx || 0) === 1, { reads: { bgLive: n.bgLive, gamesIdx: n.gamesIdx }, got }]; });
  T('3. …a game to come is as it was (guard)', () => [/NYR @ NJD(?! live)/.test(h) && !/NYR @ NJD[^@]*on Real's list/.test(h), (h.match(/NYR @ NJD.{0,40}/) || [''])[0]]);
}

// ── 4. a list game not read yet that may start before its turn (#24) ──
{
  const games = [1, 2, 3, 4, 5].map(i => ({ sport: 'nba', id: 500 + i, label: `A${i} @ H${i}`, start: NOW + 25 * MIN + i * 1000 }));
  const old = [1, 2, 3].map(i => ({ sport: 'nba', id: 600 + i, label: `R${i} @ S${i}`, start: NOW + 4 * H1 }));
  const s = { id: 'L2', made: NOW - 30 * MIN, kind: 'team', games: [...games, ...old] };
  const bgRead = Object.fromEntries(old.map(g => [`nba:${g.id}`, { st: 'saved', ms: 20 * MIN, src: 'pick', at: NOW - 10 * MIN }])); // (three of the list read, 20 minutes each)
  const S = load(['mxQueue', 'mxQueueTxt', 'mxQueueHtml', 'BGQ', 'cur', 'settings'], { settings: { minConf: 60, deep: false }, multi: { v: 1, sets: [s] }, bgRead });
  const w = g => (S.mxQueueTxt ? S.mxQueueTxt(s, { ...g, key: `nba:${g.id}` }) : '');
  T('4. five list games starting in 25 minutes, 4 read at once, 20 minutes a game (the list\'s own): the 5th "reads about 5th — starts in 25 min, may start first"', () => [w(games[4]) === ' · reads about 5th — starts in 25 min, may start first', w(games[4])]);
  T('4. …the first "next in line", the 2nd to 4th nothing (they begin now)', () => [w(games[0]) === ' · next in line' && !w(games[1]) && !w(games[3]), [w(games[0]), w(games[1]), w(games[3])]]);
  T('4. …its row carries a title that says why and that ⋯ Remove takes it out', () => { const h = S.mxQueueHtml(s, { ...games[4], key: 'nba:505' }); return [/title="The list reads its games soonest start first[^"]*⋯ Remove takes it out of the list\."/.test(h) && /reads about 5th/.test(h), h]; });
  T('4. …two of another list\'s games already reading in this tab, begun 2 minutes ago: the 1st and 2nd begin now, the 3rd and 4th only when those are done (in 18 min — past its last 8): flagged too', () => {
    S.BGQ.lr.set('nba:701', { startedAt: NOW - 2 * MIN }); S.BGQ.lr.set('nba:702', { startedAt: NOW - 2 * MIN });
    const got = games.map(w); S.BGQ.lr.clear();
    return [got[0] === ' · next in line' && got[1] === '' && / · reads about 3rd — starts in 25 min, may start first/.test(got[2]) && /reads about 4th/.test(got[3]) && /reads about 5th/.test(got[4]), got]; });
  const s3 = { ...s, stop: NOW };
  const S3 = load(['mxQueueTxt', 'settings'], { settings: { minConf: 60, deep: false }, multi: { v: 1, sets: [s3] }, bgRead });
  T('4. …a stopped list queues nothing: no flag on its rows', () => [S3.mxQueueTxt && S3.mxQueueTxt(s3, { ...games[4], key: 'nba:505' }) === '', S3.mxQueueTxt ? S3.mxQueueTxt(s3, { ...games[4], key: 'nba:505' }) : 'no mxQueueTxt']);
}

// ── 5–7. the combos: the tag, the slip's lines, the Top picks row ──
const NAMES = ['sgpBuild', 'sgpRow', 'sgpLeg', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'onClick', 'settings', 'sgpLoad', 'sgpSimFor', 'sgpCombo',
  'sgpLegTxt', 'sgpCardHtml', 'slipHtml', 'slipItems', 'sgpPriceMine', 'sgpNeedTxt', 'topPicks', 'sgpRefOf', 'pctTxt'];
const mkStore = (extra = {}) => ({ settings: { minConf: 60, learn: true }, ...extra });
const S0 = load0(NAMES.filter(n => has(n) || /^sgp(Build|Row|Leg|SimFor|Combo)$|^(tagBets|genLines|genPred|supportOf|trackPick|cur|view|fracLeftRaw|goalCurve|predHtml|onClick|settings|sgpLoad)$/.test(n)), mkStore(), { fetch, ...(FILE ? { file: FILE } : {}) });
const { FX, moment, build } = require('./_sgp_fx')(S0, 60);
const built = {}; for (const sp of ['nba', 'nhl', 'mlb']) built[sp] = build(S0, moment(FX[sp]()));
const GAME = (id, A, H, hrs, sport = 'nba') => ({ id, sport, status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: A, name: A }, homeTeam: { id: 2, key: H, name: H }, dateTime: new Date(NOW + hrs * H1).toISOString(), awayTeamScore: 0, homeTeamScore: 0 });
const recN = { ...deep(built.nba.saved), kind: 'pre', bar: 60, sport: 'nba', at: NOW - 600000, start: NOW + 2 * H1, label: 'BOS @ DAL' };
const recH = { ...deep(built.nhl.saved), kind: 'pre', bar: 60, sport: 'nhl', at: NOW - 500000, start: NOW + H1, label: 'BOS @ TOR' };
const combo = (id, rec, refs, x = {}) => ({ id, slot: 'pre', at: rec.at, legs: refs.map(r => ({ ref: r, c: rec.sgp.leg[r].c })), c: 50, ind: 48, lift: 1.04, weak: null, weakP: null, tie: null, made: NOW, ed: NOW, ...x });
function screen(store, rec, key) {
  const X = load(NAMES, store, { fetch });
  Object.assign(X.cur, { sport: rec.sport, key, gameId: +key.split(':')[1], game: GAME(+key.split(':')[1], 'BOS', 'DAL', 3, rec.sport), gameAt: NOW, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null, livePeriods: null, boxAt: NOW });
  X.view.lmode = 'pre'; X.view.tab = 'team';
  X.show = tab => { X.view.lmode = 'pre'; X.view.tab = tab; X.view.userTab = true; return String(X.predHtml()); };
  return X;
}

// ── 5. a combo's "needs …" tag (#55) ──
{
  const X = load(['sgpNeedTxt', 'sgpCardHtml', 'cur', 'settings', 'tagBets'], mkStore(), { fetch });
  const N = (tie, rec = recN) => (X.sgpNeedTxt ? X.sgpNeedTxt(tie, rec) : 'no sgpNeedTxt');
  T('5. the tag\'s words from the simulation\'s own driver: a high- / low-scoring game, a blowout / a close game, a side winning, a side scoring / held down', () => {
    const got = [N({ d: 'tot', s: 1 }), N({ d: 'tot', s: -1 }), N({ d: 'blow', s: 1 }), N({ d: 'blow', s: -1 }), N({ d: 'mar', s: 1 }), N({ d: 'mar', s: -1 }), N({ d: 'a', s: 1 }), N({ d: 'h', s: -1 })];
    return [JSON.stringify(got) === JSON.stringify(['needs a high-scoring game', 'needs a low-scoring game', 'needs a blowout', 'needs a close game', 'needs BOS to win', 'needs DAL to win', 'needs BOS scoring', 'needs DAL held down']), got]; });
  T('5. …none for legs that lean on different things (groups) or on little (guard)', () => [N({ g: [[['T1'], 'mar', 1]] }) === '' && N(null) === '', [N({ g: [[['T1'], 'mar', 1]] }), N(null)]]);
  T('5. (review 4) the tag is the slip\'s alone: your combo\'s own card says it in its "Ties:" line, so its head carries none (it said it twice, and on in play and past the final) — the tag\'s words there (§6 shows the slip\'s head)', () => {
    const h = String(X.sgpCardHtml(combo('u1', recN, ['P2', 'P3'], { c: 49, tie: { d: 'blow', s: -1, lo: 58, hi: 12, x: null } }), recN, { mine: true, open: true, head: 'Your combo' })), hd = (h.match(/<div class="h">[\s\S]*?<\/div>/) || [''])[0];
    return [/^<div class="h">Your combo/.test(hd) && !/needs a |needb/.test(hd) && /Ties:/.test(txt(h)) && N({ d: 'blow', s: -1 }) === 'needs a close game', txt(hd)]; });
  T('5. …none on a combo that is settled (guard)', () => {
    const h = String(X.sgpCardHtml({ ...combo('u1', recN, ['P2', 'P3'], { c: 49, tie: { d: 'blow', s: -1 } }), res: { done: 'won', legs: ['won', 'won'], at: NOW } }, recN, { mine: true, head: 'Your combo' }));
    return [!/needs a close game/.test(h), txt((h.match(/<div class="h">[\s\S]*?<\/div>/) || [''])[0])]; });
}

// ── 6. the slip: the tag on each game, the same kind of night, what breaks it (#55, #50, #59) ──
{
  const store = mkStore({ 'pred:nba:11': recN, 'pred:nhl:12': recH,
    'sgp:nba:11': { v: 1, open: 'u1', combos: [combo('u1', recN, ['P1', 'P3'], { c: 49, weak: 'P3', weakP: 71, tie: { d: 'tot', s: 1, lo: 20, hi: 70, x: 225 }, ap: { a: 'P1', b: 'P3', l: 0.8, w: 'a one-sided game cuts his minutes' } })], fz: {} },
    'sgp:nhl:12': { v: 1, open: 'u2', combos: [combo('u2', recH, ['P4', 'gP3'], { c: 55, weak: 'gP3', weakP: 77, tie: null })], fz: {} } });
  const X = screen(store, recN, 'nba:11');
  let h = ''; try { h = String(X.slipHtml()); } catch (e) { h = `threw: ${e.message}`; }
  const t = txt(h);
  T('6. a slip game\'s card head carries its combo\'s tag — "BOS @ DAL · NBA … · together 49% · needs a high-scoring game"', () => [/BOS @ DAL[^·]*· NBA[^·]*(· [^·]*)?· together 49% needs a high-scoring game/.test(t), (t.match(/BOS @ DAL · NBA.{0,120}/) || [''])[0]]);
  T('6. four open legs, all scoring overs, in two games: "⚠ Same kind of night: 4 of the 4 legs still open, across 2 games, need high-scoring games"', () => [/⚠ Same kind of night: 4 of the 4 legs still open, across 2 games, need high-scoring games\./.test(t), (t.match(/Same kind.{0,160}/) || [t.slice(0, 300)])[0]]);
  T('6. what breaks it: the leg least likely when the rest of its game\'s come in (71% < 77%) — without it the slip is 38% (with it 27%)', () => {
    const want = `What breaks it: ${X.sgpLegTxt(recN, 'P3')} (BOS @ DAL) — the leg least likely to come in when the rest of its game's do, 71%; without it the whole slip is 38% (with it 27%).`;
    return [t.includes(want), (t.match(/What breaks it.{0,200}/) || [''])[0]]; });
  T('6. …and the two legs of one game that pull apart, as kept at the tap — with why and how much', () => [new RegExp(`Pulling apart: ${X.sgpLegTxt(recN, 'P1').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} and ${X.sgpLegTxt(recN, 'P3').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\(BOS @ DAL\\) — a one-sided game cuts his minutes; together they come in 20% less often than multiplied\\.`).test(t), (t.match(/Pulling apart.{0,200}/) || [''])[0]]);
  // favourites: BOS moneyline and spread (the reading's winner BOS) and the NHL puck line BOS +1.5 (winner BOS)
  const st2 = mkStore({ 'pred:nba:11': recN, 'pred:nhl:12': recH,
    'sgp:nba:11': { v: 1, open: 'u1', combos: [combo('u1', recN, ['T1', 'T2'], { c: 60, weak: 'T2', weakP: 90 })], fz: {} },
    'sgp:nhl:12': { v: 1, open: 'u2', combos: [combo('u2', recH, ['T2', 'P3'], { c: 55, weak: 'P3', weakP: 80, lift: 0.9, tie: { g: [[['T2'], 'mar', 1], [['P3'], 'mar', -1]] } })], fz: {} } });
  const X2 = screen(st2, recN, 'nba:11');
  let t2 = ''; try { t2 = txt(X2.slipHtml()); } catch (e) { t2 = `threw: ${e.message}`; }
  T('6. sides against their own reading\'s winner: "3 of the 4 legs still open, across 2 games, need the favourites to come through"', () => [/Same kind of night: 3 of the 4 legs still open, across 2 games, need the favourites to come through\./.test(t2), (t2.match(/Same kind.{0,160}/) || [t2.slice(0, 300)])[0]]);
  T('6. …a combo kept before 1.68.0 (no `ap`) that pulls apart (its own lift under 0.95): its tie\'s legs on opposite outcomes of one driver are the pair', () => [new RegExp(`Pulling apart: ${X2.sgpLegTxt(recH, 'T2').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} and ${X2.sgpLegTxt(recH, 'P3').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\(BOS @ TOR\\) — they lean on opposite outcomes\\.`).test(t2), (t2.match(/Pulling apart.{0,160}/) || [''])[0]]);
  // a pair kept at the tap (with its lift) comes before one read off an older combo's tie, whichever game is listed first
  const st4 = mkStore({ 'pred:nba:11': recN, 'pred:nhl:12': recH,
    'sgp:nba:11': { v: 1, open: 'u1', combos: [combo('u1', recN, ['P1', 'P3'], { c: 49, weak: 'P3', weakP: 71, ap: { a: 'P1', b: 'P3', l: 0.8 } })], fz: {} },
    'sgp:nhl:12': { v: 1, open: 'u2', combos: [combo('u2', recH, ['T2', 'P3'], { c: 55, weak: 'P3', weakP: 80, lift: 0.9, tie: { g: [[['T2'], 'mar', 1], [['P3'], 'mar', -1]] } })], fz: {} } });
  const X4 = screen(st4, recN, 'nba:11');
  T('6. …a pair kept at the tap, with its lift, is named before one read off another game\'s older tie (that game listed first)', () => { let t4 = ''; try { t4 = txt(X4.slipHtml()); } catch (e) { t4 = e.message; } const m = (t4.match(/Pulling apart.{0,200}/) || [''])[0]; return [/\(BOS @ DAL\); together they come in 20% less often than multiplied\./.test(m), m]; });
  T('6. …the lines name no price, odds or value (guard)', () => [!/odds|value|fair price|\$/i.test((t.match(/Same kind[\s\S]*?(?=BOS @ DAL · NBA|BOS @ TOR · NHL)/) || [''])[0]), 'ok']);
  // (review 1) "Pulling apart" only where the combo's own card says its legs pull apart: a 1.68.0 combo stored `ap: null` on purpose (every
  // pair 0.95+ — "they move about independently"), so its tie names no pair; an old 2-leg combo only when its own lift is under 0.95. The
  // first game listed (BOS @ TOR, its start the sooner) holds the combo that must not be named, the second the old one that pulls apart.
  const esc0 = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const apartOf = (nhlC, nbaC) => { const Y = screen(mkStore({ 'pred:nba:11': recN, 'pred:nhl:12': recH, 'sgp:nba:11': { v: 1, open: 'u1', combos: [nbaC], fz: {} }, 'sgp:nhl:12': { v: 1, open: 'u2', combos: [nhlC], fz: {} } }), recN, 'nba:11');
    let ty = ''; try { ty = txt(Y.slipHtml()); } catch (e) { ty = `threw: ${e.message}`; } return { Y, m: (ty.match(/Pulling apart.{0,200}/) || [''])[0], order: ty.indexOf('BOS @ TOR · NHL') >= 0 && ty.indexOf('BOS @ TOR · NHL') < ty.indexOf('BOS @ DAL · NBA') }; };
  const oldNba = combo('u1', recN, ['P1', 'P3'], { c: 40, weak: 'P3', weakP: 70, lift: 0.9, tie: { g: [[['P1'], 'mar', 1], [['P3'], 'mar', -1]] } });
  T('6. (review 1) a combo made in 1.68.0 whose pairs all move about independently (`ap: null`, lift 0.96) is never "pulling apart" off its tie — the old one that does pull apart is named instead', () => {
    const r = apartOf(combo('u2', recH, ['T2', 'P3'], { c: 55, lift: 0.96, ap: null, tie: { g: [[['T2'], 'mar', 1], [['P3'], 'mar', -1]] } }), oldNba);
    return [r.order && new RegExp(`^Pulling apart: ${esc0(r.Y.sgpLegTxt(recN, 'P1'))} and ${esc0(r.Y.sgpLegTxt(recN, 'P3'))} \\(BOS @ DAL\\) — they lean on opposite outcomes\\.`).test(r.m), r.m]; });
  T('6. (review 1) …nor an old 2-leg combo (no `ap`) whose own lift is 0.95 or more', () => {
    const r = apartOf(combo('u2', recH, ['T2', 'P3'], { c: 55, lift: 1.02, tie: { g: [[['T2'], 'mar', 1], [['P3'], 'mar', -1]] } }), oldNba);
    return [r.order && /\(BOS @ DAL\)/.test(r.m) && !/\(BOS @ TOR\)/.test(r.m), r.m]; });
  T('6. (review 1) the reviewer\'s own case: BOS @ DAL\'s Moneyline BOS and DAL Threes Over 8.5 priced at the tap (lift 0.96, `ap` null — its card: "they move about independently"), its game listed first: no "Pulling apart" of them', () => {
    const Y = load(['sgpPriceMine', 'sgpSimFor', 'sgpCombo', 'cur', 'settings'], mkStore(), { fetch }), px = Y.sgpPriceMine(recN, ['T1', 'gT3A']);
    const rec1 = { ...recN, start: NOW + 0.5 * H1 }, c1 = combo('u1', rec1, ['T1', 'gT3A'], { c: px.c, ind: px.ind, lift: px.lift, weak: px.weak, weakP: px.weakP, tie: px.tie, ap: px.ap ?? null });
    const Z = screen(mkStore({ 'pred:nba:11': rec1, 'pred:nhl:12': recH, 'sgp:nba:11': { v: 1, open: 'u1', combos: [c1], fz: {} }, 'sgp:nhl:12': { v: 1, open: 'u2', combos: [combo('u2', recH, ['T2', 'P3'], { c: 55, lift: 0.9, tie: { g: [[['T2'], 'mar', 1], [['P3'], 'mar', -1]] } })], fz: {} } }), rec1, 'nba:11');
    let tz = ''; try { tz = txt(Z.slipHtml()); } catch (e) { tz = `threw: ${e.message}`; } const m = (tz.match(/Pulling apart.{0,200}/) || [''])[0];
    return [px.ap == null && px.lift >= 0.95 && px.tie && Array.isArray(px.tie.g) && tz.indexOf('BOS @ DAL · NBA') < tz.indexOf('BOS @ TOR · NHL') && /\(BOS @ TOR\)/.test(m), { lift: px.lift, ap: px.ap, m }]; });
  // (review 2) favourites and underdogs by the side the pick backs (pickSide), never the side its market names
  {
    const Y = load(['slipLeanOf', 'cur', 'settings'], mkStore(), { fetch });
    const tp = (market, pick, team, c) => ({ market, pick, team, counts: 'score', confidence: c });
    const g = (label, a, h, win, picks) => ({ label, sport: 'nba', names: { a, h }, pred: { winner: { team: win, win_probability: 64 }, team_picks: picks, player_props: [] } });
    const its = gs => gs.map((r, i) => ({ key: `nba:${i + 1}`, sport: 'nba', rec: r, c: { legs: r.pred.team_picks.map((t, j) => ({ ref: `T${j + 1}`, c: t.confidence })) }, overAt: 0 }));
    const lean = gs => { const it = its(gs); return Y.slipLeanOf(it, it.map(() => null), it.map(x => x.c.legs.map(() => false))); };
    const A = ['BOS', 'Boston', 'Celtics'], D = ['DAL', 'Dallas', 'Mavericks'], K = ['NYK', 'New York', 'Knicks'], M = ['MIA', 'Miami', 'Heat'];
    T('6. (review 2) "BOS to Win · No" backs DAL, the underdog — with DAL +5.5 and MIA\'s moneyline (both reading NYK / BOS the winners): "need the underdogs to come through", 3 of 3', () => {
      const r = lean([g('BOS @ DAL', A, D, 'BOS', [tp('BOS to Win', 'No', 'BOS', 72), tp('Spread', 'DAL +5.5', 'DAL', 66)]), g('NYK @ MIA', K, M, 'NYK', [tp('Moneyline', 'MIA', 'MIA', 61)])]);
      return [!!r && r.tag === 'dog' && r.n === 3 && r.g === 2, r]; });
    T('6. (review 2) …a margin\'s No and a team total are no side coming through: BOS Winning Margin 11+ · No, a BOS team total Over and NYK\'s moneyline are no favourites\' night', () => {
      const r = lean([g('BOS @ DAL', A, D, 'BOS', [tp('BOS Winning Margin 11+', 'No', 'BOS', 75), tp('BOS Team Total', 'Over 110.5', 'BOS', 70)]), g('NYK @ MIA', K, M, 'NYK', [tp('Moneyline', 'NYK', 'NYK', 70)])]);
      return [typeof Y.slipLeanOf === 'function' && r === null, r]; });
    T('6. (review 2) …and "DAL to Win · No" backs BOS, the favourite: with BOS\'s moneyline and NYK −2.5 (the readings\' winners) "need the favourites to come through", 3 of 3', () => {
      const r = lean([g('BOS @ DAL', A, D, 'BOS', [tp('Moneyline', 'BOS', 'BOS', 70), tp('DAL to Win', 'No', 'DAL', 70)]), g('NYK @ MIA', K, M, 'NYK', [tp('Spread', 'NYK -2.5', 'NYK', 66)])]);
      return [!!r && r.tag === 'fav' && r.n === 3, r]; });
  }
  // (review 5) the slip reads each leg's state once a draw: slipHtml hands its own to the lines under the whole
  T('6. (review 5) each leg\'s end is worked out once a slip draw — slipHtml\'s own rows and its lines (slipXHtml) read the same, never a tracker run per leg again', () => {
    const b = (SRC.match(/function slipHtml\(\) \{[\s\S]*?\n {2}\}\n/) || [''])[0];
    return [/const dn = items\.map\(it => it\.c\.legs\.map\(\(l, i\) => slipLegDone\(it, l\.ref, i\)\)\)/.test(b) && /const d = dn\[gi\]\[i\]/.test(b) && /slipXHtml\(items, ends, P, allEnd, dn\)/.test(b) && (b.match(/slipLegDone\(/g) || []).length === 1, b.length]; });
  // a slip of one leg each in two games: no 3-leg night; the slip of a single leg: no "what breaks it"
  const st3 = mkStore({ 'pred:nba:11': recN, 'sgp:nba:11': { v: 1, open: 'u1', combos: [combo('u1', recN, ['P3'], { c: 67 })], fz: {} } });
  const X3 = screen(st3, recN, 'nba:11');
  T('6. …a slip of one leg says neither (guard)', () => { const t3 = txt(X3.slipHtml()); return [!/Same kind of night|What breaks it|Pulling apart/.test(t3), t3.slice(0, 200)]; });
  // the pair that pulls apart is kept at the tap (sgpPriceMine): the lowest lift of a pair, under 0.95
  T('6. your combo priced at the tap keeps the pair that pulls apart most — `ap` { a, b, l } at the simulation\'s own lowest pair lift', () => {
    const rec = { ...deep(built.mlb.saved), kind: 'pre', bar: 60, sport: 'mlb', at: NOW - 400000 }, ok = rec.sgp.ok.slice(0, 3), px = X.sgpPriceMine ? null : null;
    const Y = load(['sgpPriceMine', 'sgpSimFor', 'sgpCombo', 'cur', 'settings'], mkStore(), { fetch }), p = Y.sgpPriceMine(rec, ok), sim = Y.sgpSimFor(rec);
    let lo = null; for (let i = 0; i < ok.length; i++) for (let j = i + 1; j < ok.length; j++) { const x = Y.sgpCombo(sim, [ok[i], ok[j]]); if (x && (!lo || x.lift < lo.l)) lo = { a: ok[i], b: ok[j], l: x.lift }; }
    return [!px && !!p && !!p.ap && lo && lo.l < 0.95 && p.ap.a === lo.a && p.ap.b === lo.b && p.ap.l === lo.l, { ap: p && p.ap, lo }]; });
}

// ── 7. the Top picks row that holds your open combo (#58) ──
{
  const X0 = screen(mkStore(), recN, 'nba:7');
  let top = []; try { top = X0.topPicks(recN.pred, 5, recN, true); } catch { top = []; }
  const refOf = x => { try { return (X0.sgpRefOf(x.t, recN) || '').replace(/A$/, '') + (x.alt ? 'A' : ''); } catch { return ''; } };
  const i0 = top.findIndex(x => recN.sgp.ok.includes(refOf(x))), r0 = i0 >= 0 ? refOf(top[i0]) : null, other = recN.sgp.ok.find(r => r !== r0 && !top.some(x => refOf(x) === r) && !/A$/.test(r));
  const X = screen(mkStore({ 'pred:nba:7': recN, 'sgp:nba:7': { v: 1, open: 'u1', combos: [combo('u1', recN, [r0 || 'P1', other || 'P2'], { c: 44, weak: r0, weakP: 71 })], fz: {} } }), recN, 'nba:7');
  let h = ''; try { h = X.show('team'); } catch (e) { h = `threw: ${e.message}`; }
  const box = (h.match(/Top picks <span>[\s\S]*?(?=<div class="best|$)/) || [''])[0], t = txt(box);
  T('7. a Top picks row that is your open combo\'s weak leg: "🔗 This leg holds your 2-leg combo — the one most likely to break it (71% when the others come in)"', () => [!!r0 && /🔗 This leg holds your 2-leg combo — the one most likely to break it \(71% when the others come in\)/.test(t), { r0, other, t: t.slice(0, 400) }]);
  T('7. …said once — under that row only (guard)', () => [(t.match(/This leg holds your/g) || []).length <= 1, (t.match(/This leg holds your/g) || []).length]);
  const Xn = screen(mkStore({ 'pred:nba:7': recN }), recN, 'nba:7');
  T('7. …no open combo: no such line (guard)', () => { let hn = ''; try { hn = Xn.show('team'); } catch (e) { hn = e.message; } return [!/This leg holds your/.test(hn), 'none']; });
}

done();
