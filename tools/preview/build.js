#!/usr/bin/env node
// tools/preview/build.js — the panel, built as standalone pages and screenshots a design tool can look at (Impeccable, a browser, a person).
//
// The panel is drawn by a userscript inside a closed shadow root on someone else's page, so a design tool pointed at the repository finds no
// page to open. This builds one: it runs the REAL script (real-predictor.user.js, loaded with the browser tests' own speed-up strings —
// harness.js) in headless Chromium against MADE-UP games in Real's shapes (fixtures.js) and the stand-in Claude (tools/watch/standin.js),
// walks the panel through its views, and for each view writes into preview/ (git-ignored):
//   <view>.html            the panel's markup as drawn at that moment, with the script's own CSS (taken from the page), on a neutral backdrop —
//                          no JavaScript, system fonts only ( :host rewritten to .rp-host — a comment in each page says so)
//   <view>@phone.html      the same in the phone layout (390 wide), for the views built on a phone too
//   <view>@desktop.png     1440×900, <view>@phone.png 390×844 — both at 2× — the live page as the browser drew it
//   index.html             a gallery of every view
// Nothing leaves this machine: no request to Real, Anthropic or anyone (harness.js; the build fails if the page tried one).
//
//   node tools/preview/build.js [--only=view,view…] [--out=dir] [--phone | --desktop] [--jobs=4] [--list [--json]]
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./harness.js'), FX = require('./fixtures.js');

const ROOT = path.join(__dirname, '..', '..');
const args = process.argv.slice(2), opt = k => { const a = args.find(x => x === `--${k}` || x.startsWith(`--${k}=`)); return a == null ? null : a.includes('=') ? a.slice(a.indexOf('=') + 1) : true; };
const OUT = path.resolve(opt('out') || path.join(ROOT, 'preview'));
const ONLY = opt('only') ? new Set(String(opt('only')).split(',').map(s => s.trim()).filter(Boolean)) : null;
const JOBS = Math.max(1, +opt('jobs') || 4);
const DEVICES = opt('phone') && !opt('desktop') ? ['phone'] : opt('desktop') && !opt('phone') ? ['desktop'] : ['desktop', 'phone'];

const HOUR = 3600e3, MIN = 60e3;
const KEY = 'sk-ant-preview-stand-in-not-a-key'; // (a made-up key: the stand-in Claude answers every call; nothing is sent anywhere)
const SETTINGS = { apiKey: KEY, auto: true, dailyBudget: 30, open: true, deep: false, together: false, learnAuto: false };

/* ---------- the views: name, what state it shows, the scenario that reaches it, whether it is built on a phone too ---------- */
const GAME_SPORTS = [['nba', 'NBA'], ['soccer', 'soccer'], ['nhl', 'NHL'], ['nfl', 'NFL']];
const VIEWS = [];
const V = (name, scen, desc, phone = true) => VIEWS.push({ name, scen, desc, phone });
for (const [sp, nm] of GAME_SPORTS) {
  const main = sp === 'nba' || sp === 'soccer';
  V(`${sp}-pre-team`, sp, `${nm}, before the start, with a reading: Team picks (the Winner / Spread / Total tiles and the picks).`, main);
  V(`${sp}-pre-props`, sp, `${nm}, before the start: Props.`, main);
  V(`${sp}-pre-projections`, sp, `${nm}, before the start: Projections (the reading's tables and every player).`, main);
  if (main) V(`${sp}-pre-polls`, sp, `${nm}, before the start: Polls (Real's poll with the crowd's split).`, false);
  V(`${sp}-live-tiles`, sp, `${nm}, in play: the LIVE line and the Winner / Spread / Total tiles with the path chart.`, true);
  V(`${sp}-live-drop`, sp, `${nm}, in play: "Wait for the drop" (scrolled to it).`, main);
  V(`${sp}-live-board`, sp, `${nm}, in play: the Live board — every reading's picks with their chance now (scrolled to it).`, main);
  V(`${sp}-live-props`, sp, `${nm}, in play: Props — each prop card with its live meter.`, main);
  if (main) V(`${sp}-live-mybets`, sp, `${nm}, in play: "Your bets on this game" after a ★ mark on a pick.`, main);
  V(`${sp}-final-results`, sp, `${nm}, finished: Results.`, main);
}
V('working', 'nba', 'A reading being made: the working line (the step and its clock) with Cancel.', true);
V('folded', 'nba', 'The panel folded to its head.', true);
V('settings', 'nba', '⚙ Settings.', true);
V('record', 'nba', '📈 The record (the learner, spend, storage).', true);
V('problem-log', 'nba', '🔧 The problem log.', true);
V('paused', 'nba', 'Waiting: a reading paused part-way (Resume), before the start.', true);
V('nokey-freelook', 'nokey', 'No API key: the short view with the free look (the model from each side\'s results).', true);
V('list-picker', 'multi', '🎯 The games list: the picker with three games picked.', true);
V('list-reading', 'multi', '🎯 A list being read: its progress (games in flight) and Stop.', true);
V('list-read', 'multi', '🎯 A list read: its rows, best picks across the games and combos.', true);
V('list-home', 'multi', '🎯 "Your lists": the kept lists.', true);

if (opt('list') && opt('json')) { console.log(JSON.stringify(VIEWS)); process.exit(0); }
if (opt('list')) { for (const v of VIEWS) console.log(`${v.name.padEnd(22)} ${v.phone ? 'desktop + phone' : 'desktop        '}  ${v.desc}`); process.exit(0); }
if (ONLY) { const bad = [...ONLY].filter(n => !VIEWS.some(v => v.name === n)); if (bad.length) { console.error(`unknown view(s): ${bad.join(', ')} — node tools/preview/build.js --list`); process.exit(2); } }
const wanted = (name, device) => { const v = VIEWS.find(x => x.name === name); return !!v && (!ONLY || ONLY.has(name)) && (device === 'desktop' || v.phone); };
const scenWanted = (scen, device) => VIEWS.some(v => v.scen === scen && wanted(v.name, device));

/* ---------- capturing a view ---------- */
const manifest = [];
const fileName = (name, device, ext) => (ext === 'png' ? `${name}@${device}.png` : device === 'phone' ? `${name}@phone.html` : `${name}.html`);
/** The panel's markup and its stylesheet, as drawn right now (the shadow root opened by harness.js). */
const serialize = page => page.evaluate(() => {
  const host = document.getElementById('real-predictor'), r = host && host.shadowRoot; if (!r) return null;
  const css = [...r.querySelectorAll('style')].map(s => s.textContent).join('\n');
  // (a field's typed value and a box's ticks live in properties, not attributes: written onto the copy so the snapshot shows them)
  const clone = [...r.childNodes].filter(n => n.nodeName !== 'STYLE').map(n => n.cloneNode(true)), live = [...r.childNodes].filter(n => n.nodeName !== 'STYLE');
  clone.forEach((c, i) => { const a = c.querySelectorAll ? [...c.querySelectorAll('input, select, textarea')] : [], b = live[i].querySelectorAll ? [...live[i].querySelectorAll('input, select, textarea')] : [];
    a.forEach((el, j) => { const s = b[j]; if (!s) return; if (s.type === 'checkbox' || s.type === 'radio') { if (s.checked) el.setAttribute('checked', ''); else el.removeAttribute('checked'); }
      else if (s.tagName === 'SELECT') [...el.options].forEach((o, k) => { if (s.options[k] && s.options[k].selected) o.setAttribute('selected', ''); else o.removeAttribute('selected'); });
      else if (s.tagName === 'TEXTAREA') el.textContent = s.value; else if (s.type !== 'password') el.setAttribute('value', s.value); }); });
  const html = clone.map(n => n.outerHTML || '').join('');
  const wrap = r.querySelector('.wrap');
  return { css, html, wrapClass: wrap ? wrap.className : '', text: (wrap ? wrap.innerText : '').replace(/\s+/g, ' ').trim() };
});
function standalone(view, device, ser, fx) {
  const css = ser.css.replace(/:host\b/g, '.rp-host');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Real Predictor preview — ${H.esc(view.name)}${device === 'phone' ? ' (phone)' : ''}</title>
<!--
  Real Predictor — panel preview: "${H.esc(view.name)}" (${device}). ${H.esc(view.desc)}
  A SNAPSHOT, built by tools/preview/build.js: the panel's own markup serialized from its shadow root at that moment, with the script's
  CSS constant exactly as the page had it. Made-up games and a stand-in Claude; no JavaScript here — clocks don't tick, nothing reacts to a
  hover or a tap, and a list scrolled in the live page shows from its top here.
  Outside a shadow root ":host" matches nothing, so it was rewritten mechanically to ".rp-host" — the wrapper below that stands for the
  panel's host element. Nothing else in the stylesheet was changed. The backdrop (#bd-…) is a neutral stand-in for Real's page.
  DO NOT EDIT THIS FILE: the source of truth is real-predictor.user.js (its CSS constant and …Html functions). Change the script, then run
  node tools/preview/build.js again.
-->
<style>${H.BACKDROP_CSS}</style>
<style>/* real-predictor.user.js — the CSS constant (:host → .rp-host) */
${css}</style>
</head><body>
${H.backdropHtml(H.esc(fx ? fx.a.key : 'AWAY'), H.esc(fx ? fx.h.key : 'HOME'))}
<div class="rp-host" id="real-predictor">${ser.html}</div>
</body></html>
`;
}
/** Scrolls the panel's list so the first element whose own text matches `re` is at its top (the screenshot then shows it). */
const scrollTo = (page, re) => H.inRoot(page, (r, src) => { const rx = new RegExp(src); const els = [...r.querySelectorAll('.body *')].filter(e => e.children.length < 6 && rx.test(e.textContent || ''));
  const e = els.sort((a, b) => (a.textContent || '').length - (b.textContent || '').length)[0]; if (!e) return false; e.scrollIntoView({ block: 'start' }); return true; }, re.source);
const settle = async (page, ms = 900) => { await H.sleep(ms); await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); };

async function capture(S, name, o = {}) {
  const device = S.device; if (!wanted(name, device)) return;
  const view = VIEWS.find(v => v.name === name), page = S.page;
  await settle(page, o.wait || 900);
  if (o.scroll) { const ok = await scrollTo(page, o.scroll); if (!ok) console.log(`   (${name}: "${o.scroll.source}" not found to scroll to)`); await settle(page, 300); }
  const ser = await serialize(page);
  if (!ser) { console.log(`   ✗ ${name} (${device}): the panel was not on the page`); manifest.push({ name, device, missing: true }); return; }
  const png = fileName(name, device, 'png'), html = fileName(name, device, 'html');
  await page.screenshot({ path: path.join(OUT, png) });
  fs.writeFileSync(path.join(OUT, html), standalone(view, device, ser, S.screen));
  manifest.push({ name, device, png, html, wrapClass: ser.wrapClass, textLen: ser.text.length, desc: view.desc });
  console.log(`   ✓ ${name} (${device}) — ${ser.text.length} characters of text`);
}

/* ---------- the scenarios ---------- */
const tab = (S, k) => H.click(S.page, `[data-tab="${k}"]`);
const BUSY = /\b(Reading|Asking|Picking|Checking|Gathering|Working)\b|update:|\.\.\.|…$/;
/** Waits until no reading is being made: no working line, the head not saying a step, and no Claude call for 3 s (90 s at most). */
const waitIdle = async (S, ms = 90000) => {
  let n = -1, since = Date.now();
  await H.until(async () => {
    if (S.claude.length !== n) { n = S.claude.length; since = Date.now(); }
    const busy = await H.inRoot(S.page, (r, src) => !!r.querySelector('.working') || new RegExp(src).test((r.querySelector('.head b')?.innerText || '').trim()), BUSY.source);
    if (busy) since = Date.now();
    return Date.now() - since > 3000;
  }, ms, 400);
};
/** On a phone a page with nothing to show keeps the panel folded to a button (phoneHome): a tap on its head opens it. */
const unfold = S => H.inRoot(S.page, r => { const w = r.querySelector('.wrap'); if (w && w.classList.contains('shut')) { r.querySelector('.head').click(); return true; } return false; });
const T0 = Math.round((Date.now() + 3 * HOUR) / MIN) * MIN;

async function gameScenario(B, device, sport, id) {
  const [a, h] = FX.TEAMS[sport];
  const g = FX.makeGame({ sport, id, away: a, home: h, T0 });
  const S = await H.session(B, { device, games: [g], store: { settings: SETTINGS } });
  try {
    // ---- before the start: a reading made by itself (auto), the stand-in answering slowly enough to see it working
    S.latency = sport === 'nba' ? 6000 : 300;
    await S.open(g, 0);
    if (sport === 'nba') {
      await H.until(() => H.has(S.page, '.working'), 30000); await capture(S, 'working', { wait: 1500 });
      if (wanted('paused', device) && await H.click(S.page, '[data-act="pauseRead"]')) { await capture(S, 'paused', { wait: 500 }); await H.click(S.page, '[data-act="resumeRead"]'); }
    }
    S.latency = 300;
    const ok = await H.until(async () => !!S.store[`pred:${sport}:${id}`], 90000);
    if (!ok) console.log(`   (${sport}: no pre-game reading was saved — ${S.claude.join(', ')})`);
    await waitIdle(S); await H.sleep(1500);
    await tab(S, 'team'); await capture(S, `${sport}-pre-team`);
    await tab(S, 'props'); await capture(S, `${sport}-pre-props`);
    await tab(S, 'players'); await capture(S, `${sport}-pre-projections`);
    await tab(S, 'polls'); await capture(S, `${sport}-pre-polls`);
    await tab(S, 'team');
    if (sport === 'nba') {
      if (wanted('settings', device)) { await H.click(S.page, '[data-act="settings"]'); await capture(S, 'settings'); await H.clickText(S.page, 'button', /^(Done|Back|Close)\b/); await H.sleep(400); }
      if (wanted('record', device)) { await H.click(S.page, '[data-act="record"]'); await capture(S, 'record', { wait: 2500 }); await H.clickText(S.page, 'button', /^(Done|Back|Close)\b/); await H.sleep(400); }
      if (wanted('problem-log', device)) { await H.click(S.page, '[data-act="diag"]'); await capture(S, 'problem-log', { wait: 1500 }); await H.clickText(S.page, 'button', /^(Done|Back|Close)\b/); await H.sleep(400); }
      if (wanted('folded', device)) { await H.inRoot(S.page, r => { const b = r.querySelector('.head b') || r.querySelector('.head'); b.click(); return true; }); await capture(S, 'folded'); await H.inRoot(S.page, r => { (r.querySelector('.head b') || r.querySelector('.head')).click(); return true; }); }
    }
    // ---- in play (the page's clock 70 minutes past the start)
    g.phase = 'live';
    await S.open(g, T0 - Date.now() + 70 * MIN);
    await H.until(async () => /LIVE/.test(await H.text(S.page)), 30000);
    await H.sleep(4000); await waitIdle(S, 90000); await H.sleep(2500);
    await tab(S, 'team'); await capture(S, `${sport}-live-tiles`, { wait: 1500 });
    await capture(S, `${sport}-live-drop`, { scroll: /Wait for the drop/ });
    await capture(S, `${sport}-live-board`, { scroll: /^Live · every reading/ });
    await tab(S, 'props'); await capture(S, `${sport}-live-props`);
    if (wanted(`${sport}-live-mybets`, device)) {
      await tab(S, 'team'); await H.sleep(500);
      await H.click(S.page, '[data-act="mbTog"]'); await H.sleep(800);
      await capture(S, `${sport}-live-mybets`, { scroll: /Your bets on this game/ });
    }
    // ---- finished (3 hours past the start): the review (the saver's batch) answered by the stand-in
    g.phase = 'final';
    await S.open(g, T0 - Date.now() + 3 * HOUR + 20 * MIN);
    await H.until(async () => /FINAL|Results/.test(await H.text(S.page)), 30000);
    await H.until(() => H.has(S.page, '[data-tab="results"]'), 40000);
    await H.sleep(3000);
    await tab(S, 'results'); await capture(S, `${sport}-final-results`, { wait: 1500 });
  } finally { await S.close(); }
  return S;
}

async function nokeyScenario(B, device) {
  const [a, h] = FX.TEAMS.nba.slice(2, 4), g = FX.makeGame({ sport: 'nba', id: 880050, away: a, home: h, T0 });
  const S = await H.session(B, { device, games: [g], store: { settings: { ...SETTINGS, apiKey: '' } } });
  try { await S.open(g, 0); await H.until(async () => /model|Before|free look|key/i.test(await H.text(S.page)), 30000); await H.sleep(6000); await capture(S, 'nokey-freelook', { wait: 2000 }); }
  finally { await S.close(); }
  return S;
}
async function multiScenario(B, device) {
  const T = FX.TEAMS.nba, games = [FX.makeGame({ sport: 'nba', id: 880101, away: T[0], home: T[1], T0 }), FX.makeGame({ sport: 'nba', id: 880102, away: T[2], home: T[3], T0: T0 + 30 * MIN, seed: 7 }),
    FX.makeGame({ sport: 'nba', id: 880103, away: T[4], home: T[5], T0: T0 + 60 * MIN, seed: 11 })];
  const S = await H.session(B, { device, games, store: { settings: { ...SETTINGS, auto: false } } });
  try {
    await S.open(games[0], 0);
    await H.until(() => H.has(S.page, '[data-act="pickHead"]'), 30000); await H.sleep(1500); await unfold(S); await H.sleep(500);
    await H.click(S.page, '[data-act="pickHead"]');
    await H.until(() => H.has(S.page, '[data-act="pickTog"][data-k="nba:880102"]'), 30000);
    for (const id of [880101, 880102, 880103]) { await H.click(S.page, `[data-act="pickTog"][data-k="nba:${id}"]`); await H.sleep(250); }
    await capture(S, 'list-picker');
    S.latency = 5000;
    await H.click(S.page, '[data-act="pickRead"]');
    await H.until(() => H.has(S.page, '.working'), 15000); await H.sleep(5000);
    await capture(S, 'list-reading', { wait: 200 });
    S.latency = 300;
    await H.until(async () => games.every(g => !!S.store[`pred:nba:${g.id}`]), 150000);
    await H.until(async () => !(await H.has(S.page, '.working')), 60000); await H.sleep(2500);
    await capture(S, 'list-read', { wait: 1500 });
    if (wanted('list-home', device)) {
      await H.click(S.page, '[data-act="multiClose"]'); await H.sleep(800);
      await unfold(S); await H.click(S.page, '[data-act="pickHead"]'); await H.sleep(1500);
      if (!/Your lists/.test(await H.text(S.page))) await H.click(S.page, '[data-act="multiHome"]');
      await capture(S, 'list-home', { wait: 1500 });
    }
  } finally { await S.close(); }
  return S;
}

/* ---------- the gallery ---------- */
function gallery() {
  const rows = VIEWS.filter(v => manifest.some(m => m.name === v.name && !m.missing)).map(v => {
    const d = manifest.find(m => m.name === v.name && m.device === 'desktop' && !m.missing), p = manifest.find(m => m.name === v.name && m.device === 'phone' && !m.missing);
    const thumb = d ? d.png : p.png;
    return `<article><a href="${thumb}"><img src="${thumb}" alt="${H.esc(v.name)}" loading="lazy"></a><h2>${H.esc(v.name)}</h2><p>${H.esc(v.desc)}</p>
<p class="ln">${d ? `<a href="${d.html}">page</a> · <a href="${d.png}">desktop png</a>` : ''}${d && p ? ' · ' : ''}${p ? `<a href="${p.html}">phone page</a> · <a href="${p.png}">phone png</a>` : ''}</p></article>`;
  });
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Real Predictor — panel preview</title>
<style>body{margin:0;background:#0b0c0f;color:#dfe3ea;font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}header{padding:24px 28px 8px}h1{margin:0 0 4px;font-size:20px}header p{margin:0;color:#9ba2ae;max-width:72ch}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:18px;padding:18px 28px 40px}article{background:#13151b;border:1px solid #232733;border-radius:12px;padding:10px}
article img{width:100%;height:190px;object-fit:cover;object-position:right top;border-radius:8px;background:#000;display:block}h2{font-size:14px;margin:10px 0 2px}article p{margin:0;color:#9ba2ae;font-size:12.5px}.ln{margin-top:6px!important}a{color:#7fb2ff}</style></head><body>
<header><h1>Real Predictor — panel preview</h1><p>Built ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC by <code>node tools/preview/build.js</code> from real-predictor.user.js, on made-up games with a stand-in Claude. Each view: a standalone page (the panel's markup and its own CSS, no JavaScript) and screenshots. Don't edit these files — change the script and build again.</p></header>
<main>${rows.join('\n')}</main></body></html>`;
}

(async () => {
  const t0 = Date.now();
  let B;
  try { B = await H.launch(); } catch (e) { console.error(`preview: ${e.message}`); process.exit(3); }
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) if (/\.(html|png|json)$/.test(f)) fs.unlinkSync(path.join(OUT, f)); // (always fresh)
  const sessions = [], jobs = [];
  for (const device of DEVICES) {
    for (const [i, [sp]] of GAME_SPORTS.entries()) if (scenWanted(sp, device) || (sp === 'nba' && ['working', 'paused', 'folded', 'settings', 'record', 'problem-log'].some(n => wanted(n, device)))) jobs.push([`${sp} (${device})`, () => gameScenario(B, device, sp, 880001 + i)]);
    if (scenWanted('nokey', device)) jobs.push([`no key (${device})`, () => nokeyScenario(B, device)]);
    if (scenWanted('multi', device)) jobs.push([`games list (${device})`, () => multiScenario(B, device)]);
  }
  try { // (each scenario its own browser context, store and stand-in: JOBS of them side by side)
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(JOBS, jobs.length) }, async () => {
      while (next < jobs.length) { const [label, run] = jobs[next++]; const t1 = Date.now(); console.log(`▶ ${label}`);
        try { await run(); console.log(`■ ${label} — ${Math.round((Date.now() - t1) / 1000)} s`); } catch (e) { console.log(`✗ ${label}: ${e.message}`); } }
    }));
  } finally { await B.browser.close().catch(() => {}); }
  sessions.push(...H.ALL);
  const blocked = sessions.flatMap(s => s.blocked), nonGet = sessions.flatMap(s => s.realNonGet), errs = sessions.flatMap(s => s.errs);
  const off = {}; for (const s of sessions) for (const [k, v] of Object.entries(s.offHosts)) off[k] = (off[k] || 0) + v;
  const report = { built: new Date().toISOString(), seconds: Math.round((Date.now() - t0) / 1000), views: manifest, network: { realGets: sessions.reduce((n, s) => n + s.realGets, 0), blocked, realNonGet: nonGet, stoppedInPage: off }, pageErrors: errs,
    notCovered: VIEWS.flatMap(v => (DEVICES.filter(d => wanted(v.name, d)).filter(d => !manifest.some(m => m.name === v.name && m.device === d && !m.missing)).map(d => `${v.name} (${d})`))) };
  fs.writeFileSync(path.join(OUT, 'preview.json'), JSON.stringify(report, null, 1));
  fs.writeFileSync(path.join(OUT, 'index.html'), gallery());
  console.log(`\n${manifest.filter(m => !m.missing).length} views written to ${OUT}/ in ${report.seconds} s — open ${path.join(OUT, 'index.html')}`);
  console.log(`network: ${report.network.realGets} GETs answered by the made-up games · requests leaving the page: ${blocked.length} · not-GET to Real: ${nonGet.length} · stopped in the page (Tampermonkey's request: ${Object.entries(off).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'})`);
  if (report.notCovered.length) console.log(`not built: ${report.notCovered.join(', ')}`);
  if (errs.length) console.log(`page errors: ${errs.slice(0, 5).join(' || ')}`);
  if (blocked.length || nonGet.length) { console.error(`FAILED: the page tried to reach ${blocked.length ? blocked.slice(0, 5).join(', ') : ''} ${nonGet.join(', ')} — stopped, but the preview must make no such request`); process.exit(1); }
})();
