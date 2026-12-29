// tools/watch/gameslist.js — the games list (🎯) watched on many real games at once, replayed into the panel.
//
// What it does: runs the real script in headless Chrome, ONE BROWSER PER LIST (each its own Tampermonkey storage — its own "user"), each tab
// holding its own games list on screen. "Real" is answered here from snapshots a separate collector took of Real's signed-out API (GET only):
// every game's newest feed / stats, the teams' pages, Real's day lists. Nothing leaves this machine: every request is answered here or
// aborted — no Real, no Anthropic, no Kalshi, no Edge, no outside clocks (page.js). Claude is a stand-in that reads each game from its own
// snapshot (standin.js: a small simulation per sport — basketball by halves / quarters, hockey by periods, soccer by halves, tennis by
// sets, football by quarters) and writes readings, picks and (empty) reviews in the shapes the script asks for; the snapshots are served
// by serve.js (shared with games.js).
//
// The flow:
//  1. SEED (optional, SEED_AT): the page's clock is set back to SEED_AT and every game that had started by then is served as it was before
//     its start (status scheduled, no score, no box — the harness's doctoring: there is no real snapshot from before). The list is built
//     the way the user does it — 🎯, each sport's day list, ＋ on each game, Read them, Team picks / Props / Both — and the background
//     reader reads every game. Once all are read (or SEED_MAX minutes), the tab is reloaded on the real clock.
//  2. LIVE: the newest snapshot of every game is served; after each new collector round (WORK/collect-round), and SETTLE ms later, every
//     view of every list is dumped to OUT/list<N>/step<NN>/ (panel.txt, diag.txt — the 🔧 report as copied —, store.json, shot.png),
//     and OUT/STATUS.txt is rewritten. It ends when every game is final and FINAL_EXTRA ms have passed (the reviews), or on OUT/stop-gl.
//
// The snapshots (written by a collector — see collect.js beside this in the watch folder, or any tool writing the same layout):
//   WORK/snaps/<sport>_<id>/index.jsonl  lines {r, at, n, f}: round, capture time, endpoint name (feed, stats, light, players, plays), file
//   WORK/snaps/<sport>_<id>/<n>.<round>.json.gz, WORK/teams/<sport>_<team id>/… (team, seasonfeed, schedule), WORK/players/tennis_<id>/…
//   WORK/daylists/index.jsonl + <sport>_<day>.<round>.json.gz (Real's /home/{sport}/day/next?cohort=0&day=…)
//   WORK/plan.json: { lists: [{ n, kind: 'team'|'props'|'both', screen?: 'sport:id', games: [{ id, sport, start, label, a, h }] }],
//                     inject?: [{ sport, id, player: '<last name>' | '*top', at: ISO }] }  (inject: that player served as Out from `at` —
//                     to see the list's late news take his props out; a harness change to Real's data, said in STATUS.txt)
//
// Run:  WORK=<snapshots folder> SCRIPT=<your copy of real-predictor.user.js> [OUT=<dumps folder>] [LISTS=1,2,3]
//       [SEED_AT=2026-12-12T16:15:00Z] [SEED_MAX=45] [SETTLE=90000] [FINAL_EXTRA=1800000] [TZ_PAGE=America/New_York]
//       [OPEN_BEFORE=2] [DUMP_PAR=1] node gameslist.js
// OPEN_BEFORE (hours): a list's browser opens only that long before its first game starts (a two-day plan's Saturday lists wait), and
// closes itself once every game of it is final and FINAL_EXTRA ms past each end (OUT/list<N>/CLOSED: not opened again on a restart) —
// without it every list opens at once and stays open to the end. DUMP_PAR: how many lists are dumped at the same time after a round.
// A list's games are picked on the picker's day chip of each game's own Eastern day (Real's day lists), so a Saturday list built on
// Friday night picks "tomorrow".
// Or GL_CONFIG=<file.json> with the same keys. PUPPETEER_EXECUTABLE_PATH (or CHROME) names the browser; puppeteer from NODE_PATH or the
// repository's node_modules. A restart on the same OUT carries on (each list's store is kept in OUT/list<N>/store.json).
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const CFG = process.env.GL_CONFIG ? JSON.parse(fs.readFileSync(process.env.GL_CONFIG, 'utf8')) : {};
const E = k => (process.env[k] !== undefined ? process.env[k] : CFG[k]);
const WORK = path.resolve(E('WORK') || process.cwd()), OUT = path.resolve(E('OUT') || WORK);
const SCRIPT = path.resolve(E('SCRIPT') || path.join(__dirname, '..', '..', 'real-predictor.user.js'));
const PLAN = JSON.parse(fs.readFileSync(E('PLAN') || path.join(WORK, 'plan.json'), 'utf8'));
const LISTS = String(E('LISTS') || PLAN.lists.map(l => l.n).join(',')).split(',').map(Number);
const SEED_AT = E('SEED_AT') ? Date.parse(E('SEED_AT')) : null, SEED_MAX = +(E('SEED_MAX') || 45) * 60000;
const SETTLE = +(E('SETTLE') || 90000), FINAL_EXTRA = +(E('FINAL_EXTRA') || 1800000), TZ_PAGE = E('TZ_PAGE') || 'America/New_York';
const CHROME = E('PUPPETEER_EXECUTABLE_PATH') || E('CHROME') || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
let puppeteer; try { puppeteer = require('puppeteer'); } catch { puppeteer = require(path.join(__dirname, '..', '..', 'node_modules', 'puppeteer')); }
let loadScriptFns = null; try { loadScriptFns = require(path.join(__dirname, '..', '..', 'tests', '_script.js')).load; } catch { try { if (!E('SCRIPT_TESTS')) throw 0; loadScriptFns = require(E('SCRIPT_TESTS')).load; } catch { loadScriptFns = null; } }
const VERSION = (/@version\s+(\S+)/.exec(fs.readFileSync(SCRIPT, 'utf8')) || [])[1] || '0';
const script = fs.readFileSync(SCRIPT, 'utf8').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });
const log = s => { const l = `${new Date().toISOString().slice(11, 19)} ${s}`; fs.appendFileSync(path.join(OUT, 'gl.log'), l + '\n'); console.log(l); };
/* ------------------------------------------------------------------ the snapshots, the stand-in Claude, the page (shared with games.js) */
const { makeServe, isFin, gameKey } = require('./serve.js');
const { makeStandIn } = require('./standin.js');
const PG = require('./page.js');
const planGames = PLAN.lists.flatMap(l => l.games);
const serve = makeServe({ WORK, planGames, inject: PLAN.inject, seedAt: SEED_AT, cacheN: 400 });
const si = makeStandIn({ gameAt: serve.gameAt, planGames, projAll: process.env.PROJ_ALL === '1' }); // (boxAware off: the answers gameslist.js always had; PROJ_ALL=1: every player projected)
serve.useStandIn(si);
const { gameAt, INJ } = serve;
const OPEN_BEFORE = E('OPEN_BEFORE') != null && E('OPEN_BEFORE') !== '' ? +E('OPEN_BEFORE') * 3600000 : null; // (a list's browser opens this many hours before its first game; unset: every list at once)
const DUMP_PAR = Math.max(1, +(E('DUMP_PAR') || 1)); // (lists dumped at once after a round)
const scriptRaw = fs.readFileSync(SCRIPT, 'utf8');
const tabs = [];
const firstStart = L => Math.min(...L.games.map(g => Date.parse(g.start)));
const SETTINGS0 = { apiKey: 'sk-ant-standin-000', onStats: false, model: 'claude-sonnet-5-5', auto: false, together: false, learnAuto: false, deep: true, dailyBudget: 200, open: true, pinned: true, minConf: 60, learn: true, lateNews: true, alerts: false };
async function openTab(L) {
  const dir = path.join(OUT, `list${L.n}`); fs.mkdirSync(dir, { recursive: true });
  const SF = path.join(dir, 'store.json');
  const tab = { n: L.n, L, dir, store: fs.existsSync(SF) ? JSON.parse(fs.readFileSync(SF, 'utf8')) : null, claude: [], errs: [], real: [], aborted: new Set(), unknown: {}, dayReads: 0, step: 0, notes: [], offHosts: {}, alerts: [] };
  if (!tab.store) tab.store = { settings: { ...SETTINGS0 } };
  const sd = fs.readdirSync(dir).filter(d => /^step\d+$/.test(d)).sort(); tab.step = sd.length ? +sd.pop().slice(4) + 1 : 0;
  tab.seeding = !!(SEED_AT && !fs.existsSync(path.join(dir, 'step00')) && OPEN_BEFORE == null);
  tab.off = tab.seeding ? Date.now() - SEED_AT : 0;
  const scr = L.screen ? L.screen.split(':') : [L.games[L.games.length - 1].sport, String(L.games[L.games.length - 1].id)];
  tab.screen = { sport: scr[0], id: +scr[1] };
  tab.browser = await puppeteer.launch({ args: ['--no-sandbox'], executablePath: CHROME });
  await launchPage(tab);
  tabs.push(tab); return tab;
}
const vnow = tab => Date.now() - (tab.off || 0);
async function launchPage(tab) {
  const p = tab.page = await tab.browser.newPage(); tab.crashed = null; p.on('error', e => { tab.crashed = String((e && e.message) || e || 'crashed'); }); // (the renderer died: the loop opens the list again)
  await p.setViewport({ width: 1400, height: 1100 }); await p.emulateTimezone(TZ_PAGE);
  await PG.attach(p, tab, { serve, si, script, version: VERSION, screen: () => tab.screen, vnow: () => vnow(tab) });
  const S = planGames.find(g => g.sport === tab.screen.sport && +g.id === tab.screen.id);
  await p.goto(`https://www.realapp.com${(S && S.page) || PG.pagePath(tab.screen.sport, tab.screen.id)}`).catch(e => log(`list ${tab.n}: goto ${e.message}`)); // (a game page's address: 8–16 letters and digits, as the panel reads one)
}
/* the panel, read and pressed */
const look = tab => PG.look(tab.page), q = (tab, sel) => PG.q(tab.page, sel), click = (tab, sel) => PG.click(tab.page, sel), until = PG.until, back = tab => PG.back(tab.page);
/** The picker's day for a game: 1 when it is on the Eastern day after the page clock's (the picker's Today / Tomorrow chips) */
const eDay = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: TZ_PAGE });
const dayOf = (tab, g) => (eDay(Date.parse(g.start)) > eDay(vnow(tab)) ? 1 : 0);
async function buildList(tab) {
  const L = tab.L;
  if (!await until(() => q(tab, '[data-act="pickHead"]'), 60000)) { log(`list ${tab.n}: no 🎯 in the panel`); return false; }
  await click(tab, '[data-act="pickHead"]'); await sleep(1500);
  const groups = [...new Set(L.games.map(g => `${g.sport}|${dayOf(tab, g)}`))];
  for (const gk of groups) {
    const [sp, d] = gk.split('|');
    if (!(await q(tab, `[data-act="pickSport"][data-s="${sp}"]`)) && (await q(tab, '[data-act="pickMore"]'))) { await click(tab, '[data-act="pickMore"]'); await sleep(300); } // (1.70.7: the other sports behind "＋ N more")
    await click(tab, `[data-act="pickSport"][data-s="${sp}"]`); await sleep(400);
    if (await q(tab, `[data-act="pickDay"][data-d="${d}"]`)) { await click(tab, `[data-act="pickDay"][data-d="${d}"]`); await sleep(400); } // (a game on the next Eastern day is on the Tomorrow list)
    const gs = L.games.filter(g => g.sport === sp && String(dayOf(tab, g)) === d);
    const ok = await until(() => q(tab, `[data-act="pickTog"][data-k="${sp}:${gs[0].id}"]`), 60000);
    if (!ok) log(`list ${tab.n}: ${sp}'s ${+d ? 'Tomorrow' : 'Today'} list shows no ${gs[0].id}: ${(await look(tab)).replace(/\s+/g, ' ').slice(0, 300)}`);
    for (const g of gs) { const did = await click(tab, `[data-act="pickTog"][data-k="${sp}:${g.id}"]`); if (!did) log(`list ${tab.n}: could not pick ${sp}:${g.id} ${g.label}`); await sleep(250); }
  }
  const picker = await look(tab); fs.writeFileSync(path.join(tab.dir, 'picker-at-build.txt'), picker);
  await click(tab, '[data-act="pickRead"]'); await sleep(1500);
  if (L.kind !== 'team') { await click(tab, `[data-act="multiKind"][data-k="${L.kind}"]`); await sleep(800); }
  log(`list ${tab.n}: built — ${(await look(tab)).replace(/\s+/g, ' ').slice(0, 160)}`);
  return true;
}
const readCount = tab => tab.L.games.filter(g => { const p = tab.store[`pred:${g.sport}:${g.id}`]; return p && p.kind === 'pre' && !p.live; }).length; // (the pre-game slot: pred:{sport}:{id})
async function openList(tab) {
  if (await q(tab, '.wrap [data-act="multiClose"]')) return true;
  for (let k = 0; k < 4 && !(await q(tab, '[data-act="pickHead"]')); k++) { await back(tab); await sleep(800); }
  await click(tab, '[data-act="pickHead"]'); await sleep(1200);
  const id = (tab.store.multi && tab.store.multi.sets || [])[0]?.id;
  if (id && await click(tab, `[data-act="multiOpen"][data-id="${id}"]`)) { await sleep(1200); return true; }
  return click(tab, '[data-act="multiOpen"]');
}
async function saveStore(tab) { const f = path.join(tab.dir, 'store.json'); fs.writeFileSync(f + '.tmp', JSON.stringify(tab.store)); fs.renameSync(f + '.tmp', f); tab.dirty = false; }
async function reloadReal(tab) {
  await saveStore(tab); tab.seeding = false; tab.off = 0;
  await tab.page.close().catch(() => {}); await launchPage(tab);
  await until(() => q(tab, '[data-act="pickHead"]'), 60000); await sleep(3000);
  await openList(tab);
}
/* the dumps */
async function dumpTab(tab, note) {
  const d = path.join(tab.dir, `step${String(tab.step).padStart(2, '0')}`); fs.mkdirSync(d, { recursive: true });
  const views = {};
  try {
    await openList(tab); await sleep(800);
    const kind0 = (tab.store.multi && tab.store.multi.sets || []).find(s => s)?.kind || 'team';
    views[`LIST (${kind0})`] = await look(tab);
    if (await click(tab, '[data-act="multiAlt"]')) { await sleep(800); views['LIST — alt lines open'] = await look(tab); await click(tab, '[data-act="multiAlt"]'); await sleep(500); }
    for (const k of ['team', 'props', 'both'].filter(k => k !== kind0)) { if (await click(tab, `[data-act="multiKind"][data-k="${k}"]`)) { await sleep(800); views[`LIST as ${k} (switched for the dump, then back)`] = await look(tab); } }
    await click(tab, `[data-act="multiKind"][data-k="${kind0}"]`); await sleep(600);
    if (await click(tab, '[data-act="multiEdit"]')) { await sleep(1500); views['PICKER (Edit games)'] = await look(tab); await back(tab); await sleep(800); await openList(tab); }
    await tab.page.screenshot({ path: path.join(d, 'shot.png') }).catch(() => {});
    await click(tab, '[data-act="multiClose"]'); await sleep(800);
    views['GAME ON SCREEN'] = await look(tab);
    if (await click(tab, '[data-act="record"]')) { await sleep(1200); views['RECORD 📈'] = await look(tab); await back(tab); await sleep(600); }
    if (await click(tab, '[data-act="diag"]')) { await sleep(1200); views['DIAG 🔧 (panel)'] = await look(tab); await back(tab); await sleep(600); }
    await openList(tab);
  } catch (e) { views.HARNESS_ERROR = String(e && e.stack || e); }
  await saveStore(tab);
  const now = Date.now(), lines = tab.L.games.map(g => { const S = gameAt(g.sport, g.id, vnow(tab)); return S ? `${gameKey(g).padEnd(18)} ${g.label.padEnd(24)} ${String(S.G.status).padEnd(11)} ${S.G.periodName || ''} ${S.G.timeRemainingMinutes ?? ''}:${S.G.timeRemainingSeconds ?? ''} ${S.G.awayTeamScore ?? '-'}-${S.G.homeTeamScore ?? '-'}${S.pre ? ' (served as before its start)' : ''}` : `${gameKey(g)} no snapshot`; });
  const head = `LIST ${tab.n} (${tab.L.kind}) step ${tab.step} · ${note} · page clock ${new Date(vnow(tab)).toISOString()} · dumped ${new Date(now).toISOString()}\n` +
    `script ${VERSION} · Claude calls ${tab.claude.length} (last: ${tab.claude.slice(-6).join(' | ')}) · GETs served ${tab.gets || 0} · day lists ${tab.dayReads || 0}\n` +
    `page errors: ${tab.errs.slice(-10).join(' || ') || 'none'}\nnon-GET to Real: ${tab.real.join(', ') || 'none'}\naborted (page requests to other hosts): ${[...tab.aborted].join(', ') || 'none'}\noutside hosts the script asked (failed as offline): ${JSON.stringify(tab.offHosts)}\nunknown endpoints (answered {}): ${JSON.stringify(tab.unknown)}\nharness notes: ${tab.notes.slice(-10).join(' || ') || 'none'}\n` +
    `injected (served Out by the harness): ${INJ.filter(x => tab.L.games.some(g => g.sport === x.sport && +g.id === +x.id)).map(x => `${x.sport}:${x.id} ${x.player} from ${x.at}`).join('; ') || 'none'}\n\nGAMES (as served now)\n${lines.join('\n')}\n`;
  const txt = head + Object.entries(views).map(([k, v]) => `\n==================== ${k} ====================\n${v}`).join('\n');
  fs.writeFileSync(path.join(d, 'panel.txt'), txt);
  fs.copyFileSync(path.join(tab.dir, 'store.json'), path.join(d, 'store.json'));
  fs.writeFileSync(path.join(d, 'diag.txt'), PG.diagOf(loadScriptFns, scriptRaw, VERSION, tab.store)); // (the 🔧 report as the panel copies it, its SLOW MOMENTS under the script's own version)
  // older steps keep their store gzipped
  for (const o of fs.readdirSync(tab.dir).filter(x => /^step\d+$/.test(x) && x !== path.basename(d))) { const f = path.join(tab.dir, o, 'store.json'); if (fs.existsSync(f)) { fs.writeFileSync(f + '.gz', zlib.gzipSync(fs.readFileSync(f))); fs.unlinkSync(f); } }
  const odd = txt.match(/.{0,50}(undefined|NaN|\[object Object\]|Infinity).{0,30}/g) || [];
  log(`list ${tab.n} step ${tab.step}: views ${Object.keys(views).length} · claude ${tab.claude.length} · errors ${tab.errs.length} · odd ${odd.length}${odd.length ? ' ' + odd.slice(0, 2).join(' ;; ') : ''}`);
  tab.step++;
}
const pending = () => LISTS.filter(n => !tabs.some(t => t.n === n)).map(n => PLAN.lists.find(l => l.n === n)).filter(Boolean);
function writeStatus(round) {
  const out = [`STATUS ${new Date().toISOString()} · collector round ${round} · this process ${(process.memoryUsage().rss / 1048576).toFixed(0)} MB`];
  try { const nt = fs.readFileSync(path.join(OUT, 'STATUS-NOTE.txt'), 'utf8').trim(); if (nt) out.push(nt); } catch { /* no note */ }
  for (const tab of tabs) {
    const mem = tab.closed || !tab.browser ? '' : ` · Chrome ${PG.memTxt(PG.memTree([tab.browser.process() && tab.browser.process().pid]))}`;
    out.push(`\nLIST ${tab.n} (${tab.L.kind})${tab.closed ? ` — CLOSED ${tab.closed}` : ''}${mem} — next step ${tab.step}${tab.seeding ? ' (seeding: page clock ' + new Date(vnow(tab)).toISOString() + ')' : ''} · read ${readCount(tab)}/${tab.L.games.length} · Claude calls ${tab.claude.length} · page errors ${tab.errs.length}`);
    for (const g of tab.L.games) { const S = gameAt(g.sport, g.id, vnow(tab)); out.push(`  ${gameKey(g).padEnd(18)} ${g.label.padEnd(24)} start ${g.start.slice(11, 16)}Z  ${S ? `${S.G.status} ${S.G.periodName || ''} ${S.G.awayTeamScore ?? '-'}-${S.G.homeTeamScore ?? '-'}` : 'no snapshot'}`); }
  }
  for (const L of pending()) out.push(`\nLIST ${L.n} (${L.kind}) — waiting: opens ${new Date(firstStart(L) - (OPEN_BEFORE || 0)).toISOString().slice(0, 16)}Z · ${L.games.map(g => g.label).join(', ')}`);
  fs.writeFileSync(path.join(OUT, 'STATUS.txt'), out.join('\n') + '\n');
}
const roundNow = () => { try { return +fs.readFileSync(path.join(WORK, 'collect-round'), 'utf8'); } catch { return -1; } };
const listFinal = (L, t = Date.now()) => L.games.every(g => { const S = gameAt(g.sport, g.id, t); return S && S.fin; });
async function pool(xs, n, fn) { const q0 = [...xs]; await Promise.all(Array.from({ length: Math.min(n, q0.length) }, async () => { while (q0.length) { const x = q0.shift(); try { await fn(x); } catch (e) { log(`dump failed: ${e && e.message}`); } } })); }
async function closeTab(tab, why) { tab.closed = why; await saveStore(tab).catch(() => {}); await tab.browser.close().catch(() => {}); log(`list ${tab.n}: closed — ${why}`); }
let stopping = false;
process.on('SIGTERM', async () => { if (stopping) return; stopping = true; log('SIGTERM — saving the stores'); for (const t of tabs) { if (t.closed) continue; try { await saveStore(t); await t.browser.close(); } catch {} } process.exit(0); });
async function buildOrOpen(tab) {
  if (tab.store.multi && tab.store.multi.sets && tab.store.multi.sets.length) { await until(() => q(tab, '[data-act="pickHead"]'), 60000); await sleep(3000); return openList(tab); } // (a list kept from before: opened, not built again)
  return buildList(tab);
}
async function openAndBuild(L) { const tab = await openTab(L); await sleep(2000); await buildOrOpen(tab); return tab; }
(async () => {
  log(`gameslist: lists ${LISTS.join(',')} · script ${VERSION} · seed ${SEED_AT ? new Date(SEED_AT).toISOString() : 'none'}${OPEN_BEFORE != null ? ` · each list opens ${OPEN_BEFORE / 3600000} h before its first game` : ''}`);
  const due = L => OPEN_BEFORE == null || Date.now() >= firstStart(L) - OPEN_BEFORE;
  const finishedLong = L => listFinal(L) && L.games.every(g => { const S = gameAt(g.sport, g.id, Date.now()); return S && Date.now() - (Date.parse(S.G.gameEndDateTime || S.G.closedAt || '') || Date.now()) > FINAL_EXTRA; });
  const first = [];
  for (const L of pending()) { if (!due(L)) continue; if (OPEN_BEFORE != null && fs.existsSync(path.join(OUT, `list${L.n}`, 'CLOSED'))) { log(`list ${L.n}: closed before — left closed`); tabs.push({ n: L.n, L, closed: 'before this run', claude: [], errs: [], store: {}, step: 0 }); continue; } first.push(await openTab(L)); await sleep(2000); }
  await Promise.all(first.map(buildOrOpen)); // (the lists due now built side by side)
  setInterval(() => { for (const t of tabs) if (t.dirty && !t.closed) saveStore(t).catch(() => {}); }, 30000);
  // the seed: wait for the readings, then the real clock
  await Promise.all(tabs.filter(t => t.seeding).map(async tab => {
    const t0 = Date.now(); let lastN = -1;
    while (Date.now() - t0 < SEED_MAX) { const n = readCount(tab); if (n !== lastN) { log(`list ${tab.n}: ${n}/${tab.L.games.length} read (page clock ${new Date(vnow(tab)).toISOString().slice(11, 16)}Z)`); lastN = n; } if (n >= tab.L.games.length) break; await sleep(10000); writeStatus(roundNow()); }
    await sleep(20000); await dumpTab(tab, 'seed — read before the starts, on the page clock set back');
    await reloadReal(tab); log(`list ${tab.n}: on the real clock now`);
  }));
  let lastRound = -1, finAt = 0; const crashes = {};
  for (;;) {
    const open = tabs.filter(t => !t.closed);
    if (fs.existsSync(path.join(OUT, 'stop-gl'))) { for (const tab of open) await dumpTab(tab, 'last step — stopped (stop-gl)'); writeStatus(roundNow()); break; }
    for (const tab of tabs.filter(t => !t.closed && (t.crashed || !t.browser.connected || t.page.isClosed()))) { // (a list whose page or browser died: opened again, its list kept in its storage)
      const why = tab.crashed ? `its page crashed (${tab.crashed.slice(0, 80)})` : !tab.browser.connected ? 'its browser went away' : 'its page closed';
      await saveStore(tab).catch(() => {}); await tab.browser.close().catch(() => {}); tabs.splice(tabs.indexOf(tab), 1);
      tab.crashes = (crashes[tab.n] = (crashes[tab.n] || 0) + 1); log(`list ${tab.n}: ${why} — ${crashes[tab.n] > 3 ? 'given up (4 times)' : 'opened again'}`);
      if (crashes[tab.n] > 3) tabs.push({ n: tab.n, L: tab.L, closed: `${why} — 4 times, given up`, claude: [], errs: [], store: tab.store || {}, step: tab.step });
    }
    for (const L of pending()) if (due(L)) { log(`list ${L.n}: opening (first game ${new Date(firstStart(L)).toISOString().slice(11, 16)}Z)`); await openAndBuild(L); }
    const r = roundNow();
    if (r !== lastRound) {
      lastRound = r; writeStatus(r);
      await sleep(SETTLE);
      await pool(tabs.filter(t => !t.closed), DUMP_PAR, tab => dumpTab(tab, `collector round ${r}`));
      writeStatus(r);
      if (!fs.existsSync(path.join(OUT, 'DUMPS-READY')) && tabs.every(t => t.closed || fs.existsSync(path.join(t.dir, 'step00')))) fs.writeFileSync(path.join(OUT, 'DUMPS-READY'), new Date().toISOString() + '\n');
    }
    if (OPEN_BEFORE != null) { // (each list closes on its own: its games final, FINAL_EXTRA past the last end — the reviews)
      for (const tab of tabs.filter(t => !t.closed)) if (finishedLong(tab.L)) { await dumpTab(tab, 'after the last final + reviews'); fs.writeFileSync(path.join(tab.dir, 'CLOSED'), new Date().toISOString() + '\n'); await closeTab(tab, 'every game final, the reviews done'); writeStatus(r); }
      if (!pending().length && tabs.every(t => t.closed)) break;
    } else {
      if (listsAllFinal()) { if (!finAt) { finAt = Date.now(); log('every game final — the reviews from here'); } }
      if (finAt && Date.now() - finAt > FINAL_EXTRA) { for (const tab of tabs.filter(t => !t.closed)) await dumpTab(tab, 'after the last final + reviews'); break; }
    }
    await sleep(10000);
  }
  for (const tab of tabs.filter(t => !t.closed)) { await saveStore(tab); await tab.browser.close().catch(() => {}); }
  log('gameslist: done'); process.exit(0); // (the 30 s storage save would keep node up for ever)
})().catch(e => { log('GAMESLIST CRASH ' + (e && e.stack || e)); process.exit(1); });
function listsAllFinal() { return LISTS.map(n => PLAN.lists.find(l => l.n === n)).filter(Boolean).every(L => listFinal(L)); }
