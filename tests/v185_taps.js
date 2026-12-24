// 1.85.0 — a press never waits behind a draw nobody tapped for, in a browser with real touches: the real script on the preview's made-up NBA game in
// play, on a phone, a full draw asked for every 100 ms the way a score or a live check asks for one (a stand-in: __ask). Run: node tests/v185_taps.js
// (RP_FILE=<another copy>: 1.83.2 gets the marked ones wrong). Ends with "N checks, 0 wrong" and "errors []". Nothing here talks to Real.
'use strict';
const H = require('../tools/preview/harness.js'), FX = require('../tools/preview/fixtures.js');
const MIN = 60e3, HOUR = 3600e3, T0 = Math.round((Date.now() + 3 * HOUR) / MIN) * MIN;
let checks = 0, wrong = 0; const errs = [];
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${!ok && got !== undefined ? ` → ${JSON.stringify(got)}` : ''}`); };
(async () => {
  const B = await H.launch(); let S;
  try {
    const g = FX.makeGame({ sport: 'nba', id: 880511, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0 });
    S = await H.session(B, { device: 'phone', games: [g], store: { settings: { apiKey: 'sk-ant-test-stand-in', auto: true, dailyBudget: 30, open: true, deep: false, together: false, learnAuto: false, liveUpdates: false } }, speed: [
      ['  function renderNow0() {', '  function renderNow0() { (window.__dr = window.__dr || []).push(Math.round(performance.now())); window.__ask = render;'] ] });
    await S.open(g, 0); await H.until(async () => !!S.store[`pred:nba:${g.id}`], 90000); g.phase = 'live'; await S.open(g, 70 * MIN); await H.until(() => H.has(S.page, '[data-tab="props"]'), 30000); await H.sleep(2500);
    const c = S.page.context ? await S.page.context().newCDPSession(S.page) : await S.page.createCDPSession(), q = (f, a) => H.inRoot(S.page, f, a);
    const touch = (type, p) => c.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
    const at = sel => q((r, s) => { const e = [...r.querySelectorAll(s)].find(x => x.getBoundingClientRect().height > 2); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, sel);
    const ask = on => S.page.evaluate(v => { clearInterval(window.__iv); if (v) window.__iv = setInterval(() => window.__ask(), 100); }, on);
    const now = () => S.page.evaluate(() => performance.now()), draws = (a, b = 1e12) => S.page.evaluate(([x, y]) => (window.__dr || []).filter(t => t > x && t < y).length, [a, b]), tab = () => q(r => (r.querySelector('.tabs .on') || {}).textContent || '');
    await ask(true); { const t = await now(); await H.sleep(1000); const n = await draws(t); check('0 the stand-in asks: with nobody touching, about ten draws a second (guard)', n >= 5, n); }

    { const p = await at('[data-tab="props"]'), el = () => q(r => { const e = r.querySelector('[data-tab="props"]'); const was = window.__el; window.__el = e; return was === e; });
      await touch('touchStart', p); await H.sleep(60); const t = await now(); await el(); await H.sleep(900); const n = await draws(t), same = await el(), prs = await q(r => r.querySelector('[data-tab="props"]').matches('.prs')); await touch('touchEnd'); const t1 = await now(); await H.sleep(700);
      check('1a a finger held on a tab for a second: nothing is drawn under it (1.83.2: ten draws)', n === 0, n); check('1b …so what it stands on is the same button, still marked as pressed (1.83.2: drawn anew, the mark gone)', same && prs, [same, prs]);
      check('1c lifted, the tab opens (guard: this browser finds the new button under the finger)', /^Props/.test((await tab()).trim()), await tab()); check('1d …and the draws that waited come after it', await draws(t1) >= 2, await draws(t1)); }

    { const p = await at('.body .row') || { x: 200, y: 600 }; p.y = Math.min(700, Math.max(420, p.y)); const s0 = await q(r => r.querySelector('.body').scrollTop); await touch('touchStart', p); for (let i = 1; i <= 6; i++) { await touch('touchMove', { x: p.x, y: p.y - i * 20 }); await H.sleep(16); }
      const t = await now(); for (let i = 7; i <= 26; i++) { await touch('touchMove', { x: p.x, y: p.y - 120 - (i - 6) * 6 }); await H.sleep(40); } const n = await draws(t), s1 = await q(r => r.querySelector('.body').scrollTop); await touch('touchEnd'); const t1 = await now(); await H.sleep(900);
      check('2a a finger that scrolls the page: nothing is drawn while it moves, though the browser has let its press go (1.83.2: a draw every 100 ms)', n === 0 && s1 > s0 + 60, [n, s0, s1]); check('2b lifted, the draws come again (guard)', await draws(t1) >= 3, await draws(t1)); }

    { const p = await at('.head'); await touch('touchStart', p); await H.sleep(60); const t = await now(); await H.sleep(5900); const n = await draws(t), n4 = await draws(t, t + 4300); await touch('touchCancel'); check('3 a finger left lying: five seconds at most, then the page is drawn all the same', n4 === 0 && n >= 1, [n4, n]); await H.sleep(300); }

    { await ask(false); await H.sleep(400); const p = await at('[data-tab="team"]'), t = await now(); await touch('touchStart', p); await S.page.evaluate(() => window.__ask()); await touch('touchEnd'); await H.sleep(500); const n = await draws(t); check('4 a quick tap with a draw asked for as the finger lands: one draw, the tap\'s own, which holds what was asked for (1.83.2: two, the tap behind the other)', n === 1 && /^Team/.test((await tab()).trim()), [n, await tab()]); }

    { const m = (type, p, k = {}) => c.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, ...k }), L = { button: 'left', clickCount: 1 }; let ok = 0; const N = 6;
      for (let i = 0; i < N; i++) { const w = /^Team/.test((await tab()).trim()) ? 'props' : 'team', p = await at(`[data-tab="${w}"]`); await m('mouseMoved', p); await m('mousePressed', p, L); await S.page.evaluate(() => window.__ask()); await m('mouseReleased', p, L); await H.sleep(500); if (await q((r, x) => r.querySelector('.tabs .on').dataset.tab === x, w)) ok++; }
      check(`6 a mouse: a draw asked for between the press and the lift, ${N} times: every one of them opens its tab (1.83.5: the click is lost, its button gone from under the pointer)`, ok === N, `${ok} of ${N}`); }

    { await H.sleep(300); const t = await now(); await S.page.evaluate(() => window.__ask()); check('5 nobody touching: a draw asked for is made at once, in the same task (guard)', await draws(t) === 1, await draws(t)); }
    errs.push(...S.errs);
  } catch (e) { errs.push(e.stack || String(e)); } finally { try { if (S) await S.close(); } catch { /* closed */ } await B.browser.close(); }
  console.log(`\n${checks} checks, ${wrong} wrong`); console.log('errors', JSON.stringify(errs)); process.exit(wrong || errs.length ? 1 : 0);
})();
