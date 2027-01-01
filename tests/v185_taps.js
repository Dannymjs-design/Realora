// 1.85.0 — a press never waits behind a draw nobody tapped for, in a browser with real touches: the real script on the preview's made-up NBA game in
// play, on a phone, a full draw asked for every 100 ms the way a score or a live check asks for one (a stand-in: __ask). Run: node tests/v185_taps.js
// (RP_FILE=<another copy>: 1.83.2 gets the marked ones wrong). Ends with "N checks, 0 wrong" and "errors []". Nothing here talks to Real.
'use strict';
const H = require('../tools/preview/harness.js'), FX = require('../tools/preview/fixtures.js');
const MIN = 60e3, HOUR = 3600e3, T0 = Math.round((Date.now() + 3 * HOUR) / MIN) * MIN;
let checks = 0, wrong = 0; const errs = [];
const TB = { props: '.sxpv [data-v="s"]', team: '.sxpv [data-v="c"]' }; /* (1.98.0: the two words over a player's page, where the game's own tabs stood) */
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${!ok && got !== undefined ? ` → ${JSON.stringify(got)}` : ''}`); };
(async () => {
  const B = await H.launch(); let S;
  try {
    const g = FX.makeGame({ sport: 'nba', id: 880511, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0 }), g2 = FX.makeGame({ sport: 'nba', id: 880512, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0, deep: true });
    S = await H.session(B, { device: 'phone', games: [g, g2], store: { settings: { apiKey: 'sk-ant-test-stand-in', auto: true, dailyBudget: 30, open: true, deep: false, together: false, learnAuto: false, liveUpdates: false } }, speed: [
      ['  function renderNow0() {', '  function renderNow0() { (window.__dr = window.__dr || []).push(Math.round(performance.now())); window.__ask = render; window.__goal = () => { cur.game = { ...cur.game, homeTeamScore: 300 + (window.__gn = (window.__gn || 0) + 1) }; };'] ] });
    g.phase = 'live'; await S.open(g, 70 * MIN); await H.sleep(2000); await H.unfold(S); const pl = g.players.find(p => p.teamId === g.h.id); await H.toPlayer(S, pl); await H.until(() => H.has(S.page, TB.props), 30000); await H.sleep(3500);
    let c = S.page.context ? await S.page.context().newCDPSession(S.page) : await S.page.createCDPSession(); const q = (f, a) => H.inRoot(S.page, f, a);
    const touch = (type, p) => c.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
    const at = sel => q((r, s) => { const e = [...r.querySelectorAll(s)].find(x => x.getBoundingClientRect().height > 2); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, sel);
    const ask = on => S.page.evaluate(v => { clearInterval(window.__iv); if (v) window.__iv = setInterval(() => window.__ask(), 100); }, on);
    const now = () => S.page.evaluate(() => performance.now()), draws = (a, b = 1e12) => S.page.evaluate(([x, y]) => (window.__dr || []).filter(t => t > x && t < y).length, [a, b]), tab = () => q(r => (r.querySelector('.sxpv .on') || {}).textContent || '');
    await ask(true); { const t = await now(); await H.sleep(1000); const n = await draws(t); check('0 the stand-in asks: with nobody touching, about ten draws a second (guard)', n >= 5, n); }

    { const p = await at(TB.props), el = () => q((r, s) => { const e = r.querySelector(s); const was = window.__el; window.__el = e; return was === e; }, TB.props);
      await touch('touchStart', p); await H.sleep(60); const t = await now(); await el(); await H.sleep(900); const n = await draws(t), same = await el(), prs = await q((r, s) => r.querySelector(s).matches('.prs'), TB.props); await touch('touchEnd'); const t1 = await now(); await H.sleep(700);
      check('1a a finger held on a tab for a second: nothing is drawn under it (1.83.2: ten draws)', n === 0, n); check('1b …so what it stands on is the same button, still marked as pressed (1.83.2: drawn anew, the mark gone)', same && prs, [same, prs]);
      check('1c lifted, the tab opens (guard: this browser finds the new button under the finger)', /^Stats/.test((await tab()).trim()), await tab()); check('1d …and the draws that waited come after it', await draws(t1) >= 2, await draws(t1)); }

    { const p = await at('.body .sxr') || { x: 200, y: 600 }; p.y = Math.min(700, Math.max(420, p.y)); const s0 = await q(r => r.querySelector('.body').scrollTop); await touch('touchStart', p); for (let i = 1; i <= 6; i++) { await touch('touchMove', { x: p.x, y: p.y - i * 20 }); await H.sleep(16); }
      const t = await now(); for (let i = 7; i <= 26; i++) { await touch('touchMove', { x: p.x, y: p.y - 120 - (i - 6) * 6 }); await H.sleep(40); } const n = await draws(t), s1 = await q(r => r.querySelector('.body').scrollTop); await touch('touchEnd'); const t1 = await now(); await H.sleep(900);
      check('2a a finger that scrolls the page: nothing is drawn while it moves, though the browser has let its press go (1.83.2: a draw every 100 ms)', n === 0 && s1 > s0 + 60, [n, s0, s1]); check('2b lifted, the draws come again (guard)', await draws(t1) >= 3, await draws(t1)); }

    { const p = await at('.nvw.on') || { x: 200, y: 600 }; await touch('touchStart', p); await H.sleep(60); const t = await now(); await H.sleep(5900); const n = await draws(t), n4 = await draws(t, t + 4300); await touch('touchCancel'); check('3 a finger left lying: five seconds at most, then the page is drawn all the same', n4 === 0 && n >= 1, [n4, n]); await H.sleep(300); }

    await q(r => { r.querySelector('.body').scrollTop = 0; }); await H.sleep(400);
    { await ask(false); const N = []; let to = ''; for (let i = 0; i < 3 && !N.includes(1); i++) { await H.sleep(400); to = /^Chart/.test((await tab()).trim()) ? 'props' : 'team'; const p = await at(TB[to]), t = await now(); await touch('touchStart', p); await S.page.evaluate(() => window.__ask()); await touch('touchEnd'); await H.sleep(500); N.push(await draws(t)); } // (three tries: a live check of the page's own can land in the same half second)
      check('4 a quick tap with a draw asked for as the finger lands: one draw, the tap\'s own, which holds what was asked for (1.83.2: two, the tap behind the other)', N.includes(1) && await q((r, x) => r.querySelector('.sxpv .on').dataset.v === x, to === 'props' ? 's' : 'c'), [N, await tab()]); }

    { const m = (type, p, k = {}) => c.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, ...k }), L = { button: 'left', clickCount: 1 }; let ok = 0; const N = 6;
      for (let i = 0; i < N; i++) { const w = /^Chart/.test((await tab()).trim()) ? 'props' : 'team', p = await at(TB[w]); await m('mouseMoved', p); await m('mousePressed', p, L); await S.page.evaluate(() => window.__ask()); await m('mouseReleased', p, L); await H.sleep(500); if (await q((r, x) => r.querySelector('.sxpv .on').dataset.v === x, w === 'props' ? 's' : 'c')) ok++; }
      check(`6 a mouse: a draw asked for between the press and the lift, ${N} times: every one of them opens its tab (1.83.5: the click is lost, its button gone from under the pointer)`, ok === N, `${ok} of ${N}`);
      const n0 = async () => S.page.evaluate(() => (window.__dr || []).length); await H.sleep(1200); await S.page.evaluate(() => { window.addEventListener('pointermove', () => { window.__pm = performance.now(); }, true); }); let held = 0, came = 0, T = 0; for (let i = 0; i < 6; i++) { const p = await at(TB[i % 2 ? 'team' : 'props']); await m('mouseMoved', { x: p.x, y: p.y + 60 }); await H.sleep(500); const a = await n0(); await m('mouseMoved', { x: p.x, y: p.y + (i % 2 ? 3 : 0) }); const b = await S.page.evaluate(async () => { const n = window.__dr.length; window.__ask(); await new Promise(r => setTimeout(r, 60)); return [window.__dr.length - n, Math.round(performance.now() - window.__pm)]; }); /* (counted only where it was all over within the 200 ms: the machine may be busy) */ if (b[1] < 190) { T++; if (!b[0]) held++; } await H.sleep(500); if (await n0() > a) came++; }
      check('7 a mouse on its way: a draw nobody asked for waits until it stands still — a note that goes by itself moved the tabs from under it right before the press —, then it comes', T >= 1 && held === T && came === 6, { T, held, came }); }

    { const p = await at('.sxpv .on'), m = (x, y) => c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); let at1 = 0, T = 0; for (let i = 0; i < 4; i++) { await m(p.x, p.y + 60); await H.sleep(600); await m(p.x + 2, p.y + 62); const b = await S.page.evaluate(async () => { const n = window.__dr.length, t0 = window.__pm; window.__goal(); window.__ask(); await new Promise(r => setTimeout(r, 60)); return [window.__dr.length - n, Math.round(performance.now() - t0)]; }); if (b[1] < 190) { T++; if (b[0]) at1++; } await H.sleep(400); }
      check('8b a new score while the mouse is on its way: drawn at once, never held (1.66.0: "There needs to be zero delay for this")', T >= 1 && at1 === T, { T, at1 }); }

    { await H.sleep(300); const n = await S.page.evaluate(() => { const a = (window.__dr || []).length; window.__ask(); return window.__dr.length - a; }); check('5 nobody touching: a draw asked for is made at once, in the same task (guard)', n === 1, n); } // (counted inside that task: the panel's own next draw came in between, once, on a busy machine)

    // (tests/v1712_sx.js: a line typed in the explorer, then a window pressed at once: the line was taken, the window not — the field's own change drew the page between the press and its click)
    { const m = (type, p) => c.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 }), st = () => q(r => [(r.querySelector('[data-sxl]') || {}).value, ((r.querySelector('[data-act="sxWin"].on') || { dataset: {} }).dataset.v)]), press = { mouse: async p => { await m('mousePressed', p); await H.sleep(60); await m('mouseReleased', p); }, finger: async p => { await touch('touchStart', p); await H.sleep(60); await touch('touchEnd'); } };
      await S.open(g2, 0); await H.sleep(2500); c = S.page.context ? await S.page.context().newCDPSession(S.page) : await S.page.createCDPSession(); await H.toPlayer(S, g2.players.find(p => p.teamId === g2.h.id)); await H.until(() => q(r => r.querySelectorAll('[data-sxp="ch"] .sxc rect').length > 9 && !!r.querySelector('[data-act="sxWin"][data-v="l20"]')), 30000); await H.sleep(2500);
      for (const [by, v, w] of [['mouse', '3.5', 'l20'], ['finger', '6.5', 'l5']]) { const f = await at('[data-sxl]'); await press.mouse(f); await H.sleep(200); await q(r => r.querySelector('[data-sxl]').select()); await S.page.keyboard.type(v); await press[by](await at(`[data-act="sxWin"][data-v="${w}"]`)); await H.sleep(900); const o = await st(); check(`8 ${by}: a line typed (${v}), then ${w.toUpperCase()} pressed at once: both are taken`, o[0] === v && o[1] === w, o); } }
    errs.push(...S.errs);
  } catch (e) { errs.push(e.stack || String(e)); } finally { try { if (S) await S.close(); } catch { /* closed */ } await B.browser.close(); }
  console.log(`\n${checks} checks, ${wrong} wrong`); console.log('errors', JSON.stringify(errs)); process.exit(wrong || errs.length ? 1 : 0);
})();
