// tools/watch/games.js — every game of a plan watched deep, one at a time a game page, replayed into the panel.
//
// What it does: runs the real script in headless Chrome with ONE BROWSER CONTEXT PER GAME (each its own Tampermonkey storage — its own
// "user", as if that game were the one the user had open), each page holding that game's page with the panel open for the game's whole
// life: from PRE_LEAD minutes before its start (the panel's own automatic pre-game reading, the stand-in Claude answering) through play
// (the panel's automatic in-game readings, plus a Refresh pressed once past halfway — the 2nd intermission in hockey — and once late, as
// harness.js's read2 did) to POST minutes after its final (the reviews). "Real" is answered from a collector's snapshots exactly as
// gameslist.js answers it (serve.js, page.js, standin.js are shared), with two of games.js's own: a feed captured once the game was on
// carries no players signed out, so the players list from the newest capture before it is served (Real's own page had them); and
// football's ball (down, distance, yard line, possession) is put on the game from tonight's newest play when the game carries none —
// each said in the dump's head as the harness's doctoring.
//
// Nothing leaves this machine (page.js): Real's GETs answered from the snapshots, a request to Real that is not a GET answered 405 and
// listed, Claude answered by the stand-in (reviews as batches too, as the saver sends them), every other host — the outside clocks
// (api-web.nhle.com, site.api.espn.com, cdn.nba.com, sdataprod.ncaa.com), Kalshi, Edge — failed as offline and counted.
//
// Settings: the script's DEFAULTS (nothing written but these) with a stand-in API key, so the panel reads — Kalshi's clock off and no Edge
// key, as DEFAULTS have them. BUDGET sets the daily budget (default: DEFAULTS' own); SETTINGS='{"learnAuto":false}' merges any others.
// The stand-in reports token use by the request's length (USAGE=len), so spend in ⚙ / 🔧 is about what Claude would charge. Its readings
// project every player likely to play, as READING_SYSTEM asks of player_projections (PROJ_ALL=0: the prop players only, as gameslist.js).
//
// After each new collector round (WORK/collect-round — or, replaying with CLOCK_FROM, the newest round the snapshots hold at the page
// clock), and SETTLE ms later, every running game in play or final is dumped (pre-game: its first round and every PRE_EVERY-th) to
//   OUT/<sport>_<id>/step<NN>/panel.txt  the panel as shown, then per reading (pre-game, newest in-game, each other slot): the head (the
//                                        LIVE line, the tiles) once and each tab's body — Team picks (with Wait for the drop), Props and
//                                        Combos in both line modes (the Live board), Projections, Polls, Why, Results once final — folded
//                                        groups opened for the read —, and on the newest reading the Projections tab again with every
//                                        player's row opened (his own lines, ladders, line by part; PLAYERS=0: not); then 📈 and the 🔧 view
//                       diag.txt        the 🔧 report as the panel copies it (worked out in Node from the store: nothing marked sent)
//                       store.json      the game's Tampermonkey storage (older steps' gzipped) · shot.png
// and OUT/STATUS.txt (every game: waiting / opens at / open / closed, the score served, readings kept, Claude calls, errors; memory).
//
// Run:  WORK=<snapshots> [OUT=<folder>] [PLAN=<plan.json>] [GAMES=nba:24256,nhl:2026020548 | GAMES=<file, one sport:id a line>]
//       [MAXG=8] [PER_BROWSER=8] [PRE_LEAD=75] [POST=30] [SETTLE=60000] [PRE_EVERY=3] [DUMP_PAR=2] [CLOCK_FROM=2026-12-17T01:25:00Z]
//       [BUDGET=3] [SETTINGS='{…}'] [REFRESH=half,late|none] [TZ_PAGE=America/New_York] [PROJ_ALL=0] [PLAYERS=0]
//       [SCRIPT=<real-predictor.user.js>] node games.js
// MAXG games run at once; the rest wait by start, and when more are due than there are places, one of each sport not running first, then
// the earliest. A game due while every place is taken opens later in play (its pre-game reading missed — said in STATUS). Control files:
// OUT/stop-games (dump every game and stop), OUT/<sport>_<id>/read2 (press Refresh on that game once, then removed). SIGTERM saves every
// game's storage; a restart on the same OUT carries on (the page clock too: OUT/games-state.json keeps its offset). A page whose renderer
// dies, or whose browser goes away, is opened again with its storage (3 times at most). A Claude call the stand-in can't place is answered
// empty and its request kept as OUT/<sport>_<id>/unanswered-<n>.txt (the first 5).
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { execSync } = require('child_process');
const E = k => process.env[k];
const WORK = path.resolve(E('WORK') || process.cwd()), OUT = path.resolve(E('OUT') || path.join(WORK, 'games-out'));
const SCRIPT = path.resolve(E('SCRIPT') || path.join(__dirname, '..', '..', 'real-predictor.user.js'));
const PLAN = JSON.parse(fs.readFileSync(E('PLAN') || path.join(WORK, 'plan.json'), 'utf8'));
const MAXG = Math.max(1, +(E('MAXG') || 8)), PER_BROWSER = Math.max(1, +(E('PER_BROWSER') || 8)), PRE_LEAD = +(E('PRE_LEAD') || 75) * 60000, POST = +(E('POST') || 30) * 60000;
const SETTLE = +(E('SETTLE') || 60000), PRE_EVERY = Math.max(1, +(E('PRE_EVERY') || 3)), DUMP_PAR = Math.max(1, +(E('DUMP_PAR') || 2));
const TZ_PAGE = E('TZ_PAGE') || 'America/New_York', USAGE = E('USAGE') || 'len', REFRESH = String(E('REFRESH') || 'half,late').split(',').filter(x => x && x !== 'none');
const CHROME = E('PUPPETEER_EXECUTABLE_PATH') || E('CHROME') || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
let puppeteer; try { puppeteer = require('puppeteer'); } catch { puppeteer = require(path.join(__dirname, '..', '..', 'node_modules', 'puppeteer')); }
let loadScriptFns = null; try { loadScriptFns = require(path.join(__dirname, '..', '..', 'tests', '_script.js')).load; } catch { loadScriptFns = null; }
const scriptRaw = fs.readFileSync(SCRIPT, 'utf8'), VERSION = (/@version\s+(\S+)/.exec(scriptRaw) || [])[1] || '0';
const PG = require('./page.js'), { makeServe, isFin, gameKey } = require('./serve.js'), { makeStandIn } = require('./standin.js');
const script = PG.openScript(scriptRaw), sleep = PG.sleep;
fs.mkdirSync(OUT, { recursive: true });
const log = s => { const l = `${new Date().toISOString().slice(11, 19)} ${s}`; fs.appendFileSync(path.join(OUT, 'games.log'), l + '\n'); console.log(l); };
/* ------------------------------------------------------------------ the games */
const planAll = (() => { const seen = new Map(); for (const g of [...(PLAN.games || []), ...(PLAN.lists || []).flatMap(l => l.games)]) if (!seen.has(gameKey(g))) seen.set(gameKey(g), g); return [...seen.values()]; })();
const chosen = (() => {
  const s = E('GAMES'); if (!s) return planAll;
  const txt = fs.existsSync(s) ? fs.readFileSync(s, 'utf8') : s, keys = txt.split(/[\s,]+/).filter(x => /^\w+:\d+$/.test(x));
  const out = keys.map(k => planAll.find(g => gameKey(g) === k)).filter(Boolean);
  for (const k of keys) if (!planAll.some(g => gameKey(g) === k)) log(`GAMES names ${k}, which the plan doesn't have — left out`);
  return out;
})().sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
const serve = makeServe({ WORK, planGames: planAll, inject: PLAN.inject, keepPlayers: true, footBall: true, cacheN: 120 });
const si = makeStandIn({ gameAt: serve.gameAt, planGames: planAll, boxAware: true, projAll: process.env.PROJ_ALL !== '0' }); // (every player likely to play projected — PROJ_ALL=0: the prop players only)
serve.useStandIn(si);
/* the state kept across a restart: the page clock's offset and each game's place in its life */
const SF = path.join(OUT, 'games-state.json');
const ST = fs.existsSync(SF) ? JSON.parse(fs.readFileSync(SF, 'utf8')) : { off: E('CLOCK_FROM') ? Date.now() - Date.parse(E('CLOCK_FROM')) : 0, began: new Date().toISOString(), games: {} };
if (E('CLOCK_FROM') && !fs.existsSync(SF)) log(`page clock from ${E('CLOCK_FROM')} (${Math.abs(Math.round(ST.off / 60000))} min ${ST.off > 0 ? 'behind' : 'ahead of'} this computer's)`);
const REPLAY = ST.off > 60000, vnow = () => Date.now() - ST.off;
const saveState = () => { fs.writeFileSync(SF + '.tmp', JSON.stringify(ST, null, 1)); fs.renameSync(SF + '.tmp', SF); };
const gs0 = g => (ST.games[gameKey(g)] ||= { state: 'waiting', step: 0, rounds: 0, refreshed: {} });
const dirOf = g => path.join(OUT, `${g.sport}_${g.id}`);
const startMs = g => Date.parse(g.start);
/** The page clock's collector round: the collector's own count live; replaying, the newest round the snapshots hold at the page clock. */
function roundNow() {
  if (!REPLAY) { try { return +fs.readFileSync(path.join(WORK, 'collect-round'), 'utf8'); } catch { /* below */ } }
  let r = -1; const t = vnow(); for (const g of chosen) r = Math.max(r, serve.roundOf(g.sport, g.id, t)); return r;
}
/** How far the game is: minutes played of regulation (the stand-in's own count), or null before the start */
function playedOf(g, S) { if (!S || S.pre || !S.G || S.G.status === 'scheduled') return null; if (!si.SPEC[g.sport]) return null; const st = si.stateOf(g.sport, S.G, S.stats); return { el: st.el, all: si.SPEC[g.sport].parts * si.SPEC[g.sport].len }; }
const endOf = (S, rec) => Date.parse((S && S.G && (S.G.gameEndDateTime || S.G.closedAt)) || '') || rec.finSeen || vnow();
/* ------------------------------------------------------------------ the browsers and the pages */
const browsers = []; // { b, n }
async function browserFor() {
  let B = browsers.find(x => x.n < PER_BROWSER && x.b.connected);
  if (!B) { B = { b: await puppeteer.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'], executablePath: CHROME }), n: 0 }; browsers.push(B); log(`browser ${browsers.length} started`); }
  B.n++; return B;
}
const tabs = new Map(); // game key → tab
async function openGame(g) {
  const rec = gs0(g), dir = dirOf(g); fs.mkdirSync(dir, { recursive: true });
  const sfile = path.join(dir, 'store.json');
  const settings = { apiKey: 'sk-ant-standin-000', onStats: false, ...(E('BUDGET') ? { dailyBudget: +E('BUDGET') } : {}), ...(E('SETTINGS') ? JSON.parse(E('SETTINGS')) : {}) };
  const store = fs.existsSync(sfile) ? JSON.parse(fs.readFileSync(sfile, 'utf8')) : { settings };
  const B = await browserFor(), ctx = await B.b.createBrowserContext(), page = await ctx.newPage();
  const tab = { g, key: gameKey(g), dir, store, B, ctx, page, off: ST.off, claude: [], errs: [], real: [], aborted: new Set(), unknown: {}, notes: [], offHosts: {}, alerts: [], gets: 0, busy: null };
  page.on('error', e => { tab.crashed = String((e && e.message) || e || 'crashed'); }); // (the page's renderer died: the loop opens the game again)
  await page.setViewport({ width: 1400, height: 1100 }); await page.emulateTimezone(TZ_PAGE);
  await PG.attach(page, tab, { serve, si, script, version: VERSION, usage: USAGE, screen: () => ({ sport: g.sport, id: +g.id }), vnow });
  await page.goto(`https://www.realapp.com${g.page || PG.pagePath(g.sport, g.id)}`).catch(e => log(`${tab.key}: goto ${e.message}`));
  const t = vnow(), S = serve.gameAt(g.sport, g.id, t);
  rec.state = 'open'; rec.openedAt = new Date(t).toISOString(); rec.openedLate = t > startMs(g) ? `opened ${Math.round((t - startMs(g)) / 60000)} min after its start${S && S.fin ? ' (already final)' : ''}` : '';
  saveState(); tabs.set(tab.key, tab);
  log(`${tab.key} ${g.label}: opened (page clock ${new Date(t).toISOString().slice(11, 16)}Z, start ${g.start.slice(11, 16)}Z${rec.openedLate ? ', ' + rec.openedLate : ''})`);
  return tab;
}
async function saveStore(tab) { const f = path.join(tab.dir, 'store.json'); fs.writeFileSync(f + '.tmp', JSON.stringify(tab.store)); fs.renameSync(f + '.tmp', f); tab.dirty = false; }
async function closeGame(tab, why) {
  const rec = gs0(tab.g); await saveStore(tab).catch(() => {});
  await tab.ctx.close().catch(() => {}); tab.B.n--; tabs.delete(tab.key);
  rec.state = 'closed'; rec.closedAt = new Date(vnow()).toISOString(); rec.why = why; saveState();
  log(`${tab.key}: closed — ${why}`);
}
/* ------------------------------------------------------------------ the panel, read and pressed */
const tabList = page => page.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.querySelectorAll('.tabs [data-tab]')].map(x => x.dataset.tab) : []; });
const lmList = page => page.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...new Set([...r.querySelectorAll('[data-lm]')].map(x => x.dataset.lm))] : []; });
const busyNow = page => page.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return !!(r && (r.querySelector('.working') || /Working|Reading the game|Asking Claude|Reading both|left · ready|Waiting for/.test(r.textContent || ''))); });
async function toMain(page) { for (let k = 0; k < 6; k++) { if ((await tabList(page)).length) return true; if (!(await PG.click(page, '.nvw[data-act="nvGame"]')) && !(await PG.back(page))) await sleep(300); await sleep(900); } return false; } // (since 1.83.8 the way back is the word Game in the panel's first row)
/** The panel's text with its folds opened for the read (groups, risks, safer lines, details) and shut again: { full, head, body } —
 *  head: what sits above the tabs (the game row, working line, notices, LIVE line, tiles, your bets), body: what sits under them. */
const grab = page => page.evaluate(() => {
  const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return { full: '', head: '', body: '' };
  const undo = [];
  for (const e of r.querySelectorAll('.catg.shut')) { e.classList.remove('shut'); undo.push(() => e.classList.add('shut')); }
  for (const e of r.querySelectorAll('.rkf:not(.open), .sfd:not(.open)')) { e.classList.add('open'); undo.push(() => e.classList.remove('open')); }
  for (const e of r.querySelectorAll('details:not([open])')) { e.open = true; undo.push(() => { e.open = false; }); }
  const full = [...r.children].filter(e => e.tagName !== 'STYLE').map(e => e.innerText || '').join('\n');
  const tb = r.querySelector('.tabs'); let head = '', body = full;
  if (tb && tb.parentElement) { const kids = [...tb.parentElement.children], i = kids.indexOf(tb); head = kids.slice(0, i).map(e => e.innerText || '').join('\n'); body = kids.slice(i + 1).map(e => e.innerText || '').join('\n'); }
  for (const f of undo) f();
  return { full, head, body };
});
const lineModeNow = page => page.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; const b = r && r.querySelector('.lmsw [data-act="lines"].on'); return b ? b.dataset.v : null; });
const TAB_NAME = { results: 'Results', team: 'Team picks', props: 'Props', sgp: 'Combos', players: 'Projections', polls: 'Polls', why: 'Why' };
/** The Projections tab's player rows opened one by one (keys null: every shut one — 80 at most —, the keys opened returned) or shut again
 *  (the keys given): each a tap as a user's, waiting for the panel to draw it — a player's own lines, ladders, words and line by part. */
const plToggle = (page, keys) => page.evaluate(async keys => {
  const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return [];
  const sl = ms => new Promise(f => setTimeout(f, ms)), btn = k => [...r.querySelectorAll('[data-act="pl"]')].find(b => b.dataset.k === k);
  const want = keys ? 'false' : 'true', todo = keys || [...r.querySelectorAll('[data-act="pl"][aria-expanded="false"]')].map(b => b.dataset.k).slice(0, 80), done = [];
  for (const k of todo) { const b = btn(k); if (!b || b.getAttribute('aria-expanded') === want) continue; b.click(); done.push(k);
    for (let i = 0; i < 40; i++) { await sl(50); const c = btn(k); if (c && c.getAttribute('aria-expanded') === want) break; } }
  return done;
}, keys || null);
const PLAYERS = process.env.PLAYERS !== '0'; // (every player opened on the newest reading's Projections, once a dump — PLAYERS=0: not)
async function dumpGame(tab, note) {
  const t0 = Date.now(), { page, g } = tab, rec = gs0(g), d = path.join(tab.dir, `step${String(rec.step).padStart(2, '0')}`); fs.mkdirSync(d, { recursive: true });
  const views = [], add = (k, v) => views.push([k, v]);
  try {
    const main = await toMain(page);
    add('PANEL (as shown)', (await grab(page)).full);
    if (main) {
      const lms = await lmList(page), mode0 = await lineModeNow(page);
      const dumpTabs = async (label, every) => {
        const h = await grab(page); add(`${label} — HEAD (the LIVE line, the tiles)`, h.head);
        for (const t of await tabList(page)) {
          await PG.click(page, `.tabs [data-tab="${t}"]`); await sleep(650);
          add(`${label} / ${TAB_NAME[t] || t}`, (await grab(page)).body);
          if (t === 'players' && every && PLAYERS) { // (the projection per player: each row opened, read, and shut again as it was)
            const ks = await plToggle(page, null); if (ks.length) { add(`${label} / Projections — every player opened (${ks.length})`, (await grab(page)).body); await plToggle(page, ks); } }
          if ((t === 'props' || t === 'sgp') && await PG.q(page, '.lmsw [data-act="lines"]')) { // (the Live board's other line mode, then back)
            const m = await lineModeNow(page), other = m === 'alt' ? 'main' : 'alt';
            if (await PG.click(page, `.lmsw [data-act="lines"][data-v="${other}"]`)) { await sleep(650); add(`${label} / ${TAB_NAME[t]} — ${other === 'alt' ? 'safer lines (alt)' : 'main lines'} mode`, (await grab(page)).body); await PG.click(page, `.lmsw [data-act="lines"][data-v="${m || 'main'}"]`); await sleep(400); }
          }
        }
      };
      if (lms.includes('pre')) { await PG.click(page, '[data-lm="pre"]'); await sleep(800); await dumpTabs('PRE-GAME READING', !lms.includes('live')); }
      if (lms.includes('live')) { await PG.click(page, '[data-lm="live"]'); await sleep(800); await dumpTabs('NEWEST IN-GAME READING', true); }
      if (!lms.includes('pre') && !lms.includes('live')) await dumpTabs('READING', true);
      // each in-game reading on its own (≡ N: the slots' row — "In-game", "Halftime", "Update"…): its own cards
      const slotsOf = () => page.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...new Set([...r.querySelectorAll('[data-lm="slot"][data-which]')].map(x => x.dataset.which))] : []; });
      const open0 = await page.evaluate(() => { const b = document.getElementById('real-predictor')?.shadowRoot?.querySelector('[data-act="slotsTog"]'); return b ? b.dataset.open === '1' : null; });
      const slots = open0 == null ? [] : open0 ? await slotsOf() : (await PG.click(page, '[data-act="slotsTog"]'), await sleep(500), await slotsOf());
      if (slots.length) {
        for (const s of slots) { if (s === 'pre') continue; if (await PG.click(page, `[data-lm="slot"][data-which="${s}"]`)) { await sleep(700); add(`SLOT ${s} — HEAD`, (await grab(page)).head); for (const t of ['results', 'team', 'props', 'players']) { if (await PG.click(page, `.tabs [data-tab="${t}"]`)) { await sleep(600); add(`SLOT ${s} / ${TAB_NAME[t]}`, (await grab(page)).body); } } } }
        await toMain(page);
        if (!open0 && await page.evaluate(() => document.getElementById('real-predictor')?.shadowRoot?.querySelector('[data-act="slotsTog"]')?.dataset.open === '1')) { await PG.click(page, '[data-act="slotsTog"]'); await sleep(300); } // (the row shut again, as it was)
      }
      if (lms.includes('live')) { await PG.click(page, '[data-lm="live"]'); await sleep(400); }
      await PG.click(page, '.tabs [data-tab="team"]'); await sleep(400);
      if (mode0 && mode0 !== await lineModeNow(page)) await PG.click(page, `.lmsw [data-act="lines"][data-v="${mode0}"]`);
    }
    if (await PG.click(page, '[data-act="record"]')) { await sleep(1200); add('RECORD 📈', (await grab(page)).full); await toMain(page); }
    if (await PG.click(page, '[data-act="diag"]')) { await sleep(1200); add('DIAG 🔧 (the panel\'s view)', (await grab(page)).full); await toMain(page); }
    await PG.click(page, '.tabs [data-tab="team"]'); await sleep(300);
    await page.screenshot({ path: path.join(d, 'shot.png') }).catch(() => {});
  } catch (e) { add('HARNESS_ERROR', String(e && e.stack || e)); }
  await saveStore(tab);
  const t = vnow(), S = serve.gameAt(g.sport, g.id, t), G = S && S.G;
  const preds = Object.entries(tab.store).filter(([k]) => k === `pred:${g.sport}:${g.id}` || k.startsWith(`pred:${g.sport}:${g.id}:`)).map(([k, v]) => `${k.split(':').slice(3).join(':') || 'pre'} ${v && v.at ? new Date(v.at).toISOString().slice(11, 16) + 'Z' : '?'}${v && v.graded ? ' (reviewed)' : ''}`);
  const head = `GAME ${tab.key} ${g.label} · start ${g.start} · step ${rec.step} · ${note} · page clock ${new Date(t).toISOString()} · dumped ${new Date().toISOString()}\n` +
    `served: ${G ? `${G.status} ${G.periodName || ''} ${G.timeRemainingMinutes ?? ''}:${G.timeRemainingSeconds ?? ''} ${G.awayTeamScore ?? '-'}-${G.homeTeamScore ?? '-'}` : 'no snapshot'}${S ? ` · feed captured ${S.feedAt}${S.statsAt ? `, stats ${S.statsAt}` : ''}` : ''}${S && S.pre ? ' · (served as before its start: the harness\'s doctoring)' : ''}${S && S.doctored.length ? ` · harness doctoring: ${S.doctored.join('; ')}` : ''}\n` +
    `script ${VERSION} · readings kept: ${preds.join(', ') || 'none'} · Claude calls ${tab.claude.length} (last: ${tab.claude.slice(-6).join(' | ')}) · GETs served ${tab.gets}${rec.openedLate ? ` · ${rec.openedLate}` : ''}${Object.keys(rec.refreshed).length ? ` · Refresh pressed: ${Object.entries(rec.refreshed).map(([k, v]) => `${k} ${v}`).join(', ')}` : ''}\n` +
    `page errors: ${tab.errs.slice(-10).join(' || ') || 'none'}\nnon-GET to Real: ${tab.real.join(', ') || 'none'}\naborted (page requests to other hosts): ${[...tab.aborted].join(', ') || 'none'}\noutside hosts the script asked (failed as offline): ${JSON.stringify(tab.offHosts)}\nunknown endpoints (answered {}): ${JSON.stringify(tab.unknown)}\nharness notes: ${tab.notes.slice(-10).join(' || ') || 'none'}\ndesktop alerts: ${tab.alerts.slice(-5).join(' || ') || 'none'}\n`;
  const txt = head + views.map(([k, v]) => `\n==================== ${k} ====================\n${v}`).join('\n');
  fs.writeFileSync(path.join(d, 'panel.txt'), txt);
  fs.copyFileSync(path.join(tab.dir, 'store.json'), path.join(d, 'store.json'));
  fs.writeFileSync(path.join(d, 'diag.txt'), PG.diagOf(loadScriptFns, scriptRaw, VERSION, tab.store));
  for (const o of fs.readdirSync(tab.dir).filter(x => /^step\d+$/.test(x) && x !== path.basename(d))) { const f = path.join(tab.dir, o, 'store.json'); if (fs.existsSync(f)) { fs.writeFileSync(f + '.gz', zlib.gzipSync(fs.readFileSync(f))); fs.unlinkSync(f); } }
  const odd = txt.match(/.{0,50}(undefined|NaN|\[object Object\]|Infinity).{0,30}/g) || [];
  log(`${tab.key} step ${rec.step}: ${views.length} views · ${G ? `${G.status} ${G.awayTeamScore ?? '-'}-${G.homeTeamScore ?? '-'}` : '-'} · readings ${preds.length} · claude ${tab.claude.length} · errors ${tab.errs.length} · odd ${odd.length} · ${((Date.now() - t0) / 1000).toFixed(0)} s${odd.length ? ' ' + odd.slice(0, 2).join(' ;; ') : ''}`);
  rec.step++; rec.lastDump = new Date(t).toISOString(); saveState();
}
/** Refresh pressed once a game is past halfway (hockey: at its 2nd intermission) and once late (80% played) — as a user looking in would —,
 *  and whenever OUT/<game>/read2 is there. Not while the panel is working, nor within 8 minutes of a reading it made itself. */
async function refreshCheck(tab) {
  const { g, page } = tab, rec = gs0(g), S = serve.gameAt(g.sport, g.id, vnow()), P = playedOf(g, S);
  const asked = fs.existsSync(path.join(tab.dir, 'read2'));
  let why = asked ? 'read2' : null;
  if (!why && P && !S.fin) { const f = P.el / P.all;
    if (REFRESH.includes('half') && !rec.refreshed.half && (g.sport === 'nhl' ? P.el >= 40 : f >= 0.5)) why = 'half';
    else if (REFRESH.includes('late') && !rec.refreshed.late && rec.refreshed.half && f >= 0.8) why = 'late'; }
  if (!why) return;
  if (await busyNow(page)) return;
  const newest = Math.max(0, ...Object.entries(tab.store).filter(([k]) => k.startsWith(`pred:${g.sport}:${g.id}`)).map(([, v]) => +(v && v.at) || 0));
  if (why !== 'read2' && (!newest || vnow() - newest < 8 * 60000)) return; // (no reading yet, or the panel read it itself just now: a little later)
  await toMain(page);
  if (await PG.q(page, '[data-lm="live"]')) { await PG.click(page, '[data-lm="live"]'); await sleep(500); }
  const ok = await PG.click(page, '[data-act="refresh"]');
  if (!ok) { tab.noBtn = tab.noBtn || {}; if (!tab.noBtn[why]) { tab.noBtn[why] = 1; log(`${tab.key}: no Refresh button on screen for the ${why} refresh — tried again each turn`); } return; } // (a reading under way: not marked done)
  if (asked) { try { fs.unlinkSync(path.join(tab.dir, 'read2')); } catch { /* gone */ } }
  if (why !== 'read2') rec.refreshed[why] = `${new Date(vnow()).toISOString().slice(11, 16)}Z`;
  saveState(); log(`${tab.key}: Refresh pressed (${why})`);
}
/* ------------------------------------------------------------------ memory, status */
function memNow() { // (page.js's memTree over every browser's process tree)
  const m = PG.memTree(browsers.map(B => B.b.process() && B.b.process().pid)); m.node = process.memoryUsage().rss; return m;
}
let statusAt = 0;
function writeStatus(round) {
  const m = memNow(), t = vnow(); statusAt = Date.now();
  const out = [`STATUS ${new Date().toISOString()} · page clock ${new Date(t).toISOString()}${REPLAY ? ' (replay)' : ''} · collector round ${round} · script ${VERSION}`,
    `running ${tabs.size}/${MAXG} · browsers ${browsers.length} · Chrome ${m.pss ? `${(m.pss / 1048576).toFixed(2)} GB (PSS: shared pages split; ${(m.rss / 1048576).toFixed(2)} GB RSS added up)` : `${(m.rss / 1048576).toFixed(2)} GB RSS`} in ${m.procs} processes (${m.cpu != null ? m.cpu.toFixed(0) + '% of a core over their lives' : ''}) · this process ${(m.node / 1048576).toFixed(0)} MB${tabs.size ? ` · about ${((m.pss || m.rss) / 1024 / Math.max(1, tabs.size)).toFixed(0)} MB a game` : ''}`];
  try { const nt = fs.readFileSync(path.join(OUT, 'STATUS-NOTE.txt'), 'utf8').trim(); if (nt) out.push(nt); } catch { /* none */ }
  for (const g of chosen) {
    const rec = gs0(g), tab = tabs.get(gameKey(g)), S = tab || (rec.state === 'waiting' && due(g)) ? serve.gameAt(g.sport, g.id, t) : null, G = S && S.G; // (only the games open or due: a feed is ~1 MB to read)
    if (G) rec.last = `${G.status} ${G.periodName || ''} ${G.awayTeamScore ?? '-'}-${G.homeTeamScore ?? '-'}`;
    const served = rec.last || (fs.existsSync(path.join(WORK, 'snaps', `${g.sport}_${g.id}`)) ? 'not read yet' : 'no snapshot yet');
    const st = rec.state === 'waiting' ? `waiting — opens ${new Date(startMs(g) - PRE_LEAD).toISOString().slice(11, 16)}Z` : rec.state === 'open' ? `open since ${String(rec.openedAt).slice(11, 16)}Z · step ${rec.step}${tab ? ` · Claude ${tab.claude.length} · errors ${tab.errs.length}` : ''}` : `${rec.state}${rec.why ? ' — ' + rec.why : ''} · steps ${rec.step}`;
    out.push(`  ${gameKey(g).padEnd(18)} ${String(g.label).padEnd(26)} start ${g.start.slice(5, 16)}Z  ${st} · served ${served}${rec.openedLate ? ` · ${rec.openedLate}` : ''}`);
  }
  fs.writeFileSync(path.join(OUT, 'STATUS.txt'), out.join('\n') + '\n');
}
/* ------------------------------------------------------------------ the loop */
async function pool(xs, n, fn) { const q0 = [...xs]; await Promise.all(Array.from({ length: Math.min(n, q0.length) }, async () => { while (q0.length) { const x = q0.shift(); try { await fn(x); } catch (e) { log(`${x.key}: ${e && e.message}`); } } })); }
const due = g => vnow() >= startMs(g) - PRE_LEAD;
/** The waiting games to open now, at most `free`: one of each sport not running first (the earliest of each), then the earliest. */
function pickOpen(free) {
  const t = vnow(), waiting = chosen.filter(g => gs0(g).state === 'waiting' && due(g));
  const out = [];
  for (const g of waiting) { const S = serve.gameAt(g.sport, g.id, t), rec = gs0(g); if (S && S.fin && t - endOf(S, rec) > POST) { rec.state = 'missed'; rec.why = 'over before a place was free'; } }
  const W = waiting.filter(g => gs0(g).state === 'waiting');
  const running = new Set([...tabs.values()].map(x => x.g.sport));
  for (const g of W) { if (out.length >= free) break; if (!running.has(g.sport) && !out.some(x => x.sport === g.sport)) out.push(g); }
  for (const g of W) { if (out.length >= free) break; if (!out.includes(g)) out.push(g); }
  return out;
}
let stopping = false;
async function stopAll(why) { if (stopping) return; stopping = true; log(`${why} — saving every game's storage`); for (const tab of tabs.values()) { try { await saveStore(tab); } catch { /* next */ } } saveState(); for (const B of browsers) await B.b.close().catch(() => {}); process.exit(0); }
process.on('SIGTERM', () => stopAll('SIGTERM'));
process.on('SIGINT', () => stopAll('SIGINT'));
(async () => {
  log(`games: ${chosen.length} games · MAXG ${MAXG} · script ${VERSION} · page clock ${new Date(vnow()).toISOString()}${REPLAY ? ' (replay)' : ''} · pre-game from ${PRE_LEAD / 60000} min before · closes ${POST / 60000} min after the final`);
  for (const g of chosen) if (gs0(g).state === 'open') gs0(g).state = 'waiting'; // (a restart: the games that were open open again, their storage kept)
  setInterval(() => { for (const tab of tabs.values()) if (tab.dirty) saveStore(tab).catch(() => {}); }, 30000);
  let lastRound = null, dumping = null, roundAt = 0;
  for (;;) {
    if (fs.existsSync(path.join(OUT, 'stop-games'))) { if (dumping) await dumping; await pool([...tabs.values()], DUMP_PAR, tab => dumpGame(tab, 'last step — stopped (stop-games)')); writeStatus(roundNow()); await stopAll('stop-games'); }
    const t = vnow();
    // a page whose renderer died, or whose browser went away: closed and opened again at once (its storage is kept here), 3 times at most
    for (const tab of [...tabs.values()]) {
      if (tab.busy || !(tab.crashed || tab.page.isClosed() || !tab.B.b.connected)) continue;
      const rec = gs0(tab.g), why = tab.crashed ? `its page crashed (${tab.crashed.slice(0, 80)})` : !tab.B.b.connected ? 'its browser went away' : 'its page closed';
      await saveStore(tab).catch(() => {}); await tab.ctx.close().catch(() => {}); tab.B.n--; tabs.delete(tab.key);
      rec.crashes = (rec.crashes || 0) + 1; rec.state = rec.crashes > 3 ? 'closed' : 'waiting'; if (rec.crashes > 3) rec.why = `${why} — 4 times, given up`; saveState();
      log(`${tab.key}: ${why} — ${rec.crashes > 3 ? 'given up (4 times)' : 'opened again, its storage kept'}`);
    }
    // close the games done with: final, POST past its end, and dumped since
    for (const tab of [...tabs.values()]) {
      const rec = gs0(tab.g), S = serve.gameAt(tab.g.sport, tab.g.id, t);
      if (S && S.fin && !rec.finSeen) { rec.finSeen = t; saveState(); }
      if (S && S.fin && t - endOf(S, rec) > POST && !tab.busy) { tab.busy = (tab.ref || Promise.resolve()).then(() => dumpGame(tab, 'after the final + the reviews (closing)')).then(() => closeGame(tab, `final, ${POST / 60000} min past its end`)).finally(() => { tab.busy = null; }); }
    }
    // open the games due, as places free up
    const free = MAXG - tabs.size;
    if (free > 0) for (const g of pickOpen(free)) { try { await openGame(g); } catch (e) { log(`${gameKey(g)}: could not open — ${e && e.message}`); } }
    // a new round: SETTLE ms on, dump the games in play and final (pre-game ones their first round and every PRE_EVERY-th)
    const r = roundNow();
    if (r !== lastRound && !roundAt) roundAt = Date.now() + (lastRound == null ? 20000 : SETTLE);
    if (roundAt && Date.now() >= roundAt && !dumping) {
      roundAt = 0; lastRound = r; writeStatus(r);
      const list = [...tabs.values()].filter(tab => { if (tab.busy) return false; const rec = gs0(tab.g), S = serve.gameAt(tab.g.sport, tab.g.id, vnow()); const pre = !S || S.pre || (S.G && S.G.status === 'scheduled'); rec.rounds = (rec.rounds || 0) + 1; return !pre || rec.step === 0 || rec.rounds % PRE_EVERY === 0; });
      dumping = pool(list, DUMP_PAR, tab => { const p = (tab.ref || Promise.resolve()).then(() => dumpGame(tab, `collector round ${r}`)); tab.busy = p; return p.finally(() => { tab.busy = null; }); }).then(() => { writeStatus(r); dumping = null; });
    }
    if (!dumping && Date.now() - statusAt > 60000) writeStatus(r); // (STATUS.txt once a minute too: the page clock, memory, the games opened and closed)
    for (const tab of tabs.values()) if (!tab.busy && !tab.ref) { tab.ref = refreshCheck(tab).catch(e => log(`${tab.key}: refresh ${e && e.message}`)).finally(() => { tab.ref = null; }); }
    if (!tabs.size && chosen.every(g => !['waiting', 'open'].includes(gs0(g).state))) { if (dumping) await dumping; writeStatus(r); log('games: every game done'); break; }
    await sleep(5000);
  }
  saveState(); for (const B of browsers) await B.b.close().catch(() => {}); process.exit(0); // (the 30 s storage save would keep node up for ever)
})().catch(e => { log('GAMES CRASH ' + (e && e.stack || e)); process.exit(1); });
