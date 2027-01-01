// 1.106.0 — the race's handle never dies, in a browser. The page's tester, Jan 1 2027: "Hold it about 5 s while a game is on: the picture jumps back to "Now" under the finger, and after that no drag or tap works
// on any player until a reload." A draw nobody tapped for waits 5 s at most for a held press (BD_BUSY_MAX), then wrote the picture again: the pointerup of the hold never came and the page took no finger any more.
// The real script on the preview's made-up NBA game that is on, its clock and score moved on every 2.5 s: on a phone with real touches, on a computer with the mouse. The handle is held 5, 8 and 15 s; then it is
// dragged again, a line is tapped, another player is opened and dragged; the finger leaves the picture, a second finger comes, the page is scrolled while held, the tab is hidden while held.
// Run: node tests/v324_race_hold.js   (RP_FILE=<another copy>: on 1.105.0 the hold ends under the finger and nothing takes a finger after it). Ends with "N checks, 0 wrong" and "errors []".
'use strict';
const H = require('../tools/preview/harness.js'), FX = require('../tools/preview/fixtures.js');
const MIN = 60e3, HOUR = 3600e3; let checks = 0, wrong = 0; const errs = [];
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${JSON.stringify(got)}` : ''}`); };
async function run(B, device) {
  const T = FX.TEAMS.nba, D = `(${device})`, g = FX.makeGame({ sport: 'nba', id: device === 'phone' ? 880961 : 880962, away: T[0], home: T[1], T0: Math.round(Date.now() / MIN) * MIN - 85 * MIN, deep: true }); g.phase = 'live'; g.nowPlays = 1;
  const at = Date.now() - HOUR, P = pos => { const p = g.players.find(x => x.teamId === g.h.id && x.position === pos); return { k: 'p', sp: 'nba', id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.h.key, tid: String(g.h.id), at }; }, A = P('G'), C = P('F');
  const S = await H.session(B, { device, games: [g], store: { settings: { apiKey: 'sk-ant-test-stand-in', auto: false, dailyBudget: 30, open: true, deep: false, together: false, learnAuto: false }, sxRecent: [A, C], exSeen: { agree: at, sx: at } } }), q = (f, a) => H.inRoot(S.page, f, a);
  const tx = () => q(r => ((r.querySelector('[data-sxp="lp"]') || {}).innerText || '').replace(/\d+ s ago/g, '')), steady = async (ms = 30000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await tx(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1800 && !/Working it out|are being read|Reading (?:his|her|its)/.test(t); }, ms, 300).catch(() => {}); };
  const open = async x => { await H.toSearch(S); await H.sleep(800); await H.pickName(S, new RegExp(x.n)); await H.sleep(500); await steady(8000); if (!(await H.has(S.page, '[data-act="sxPgV"][data-v="r"].on'))) { await H.click(S.page, '[data-act="sxPgV"][data-v="r"]'); await H.sleep(300); } await steady(); };
  const top = () => q(r => { const b = r.querySelector('.body'), e = r.querySelector('[data-lk="pic"]'); if (e) b.scrollTop = e.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - 8; return true; });
  const pic = () => q(r => { const e = r.querySelector('.lapp svg'); if (!e) return null; const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; });
  const st = () => q(r => { const p = r.querySelector('.lapp'); return { dr: !!r.querySelector('.lapp.dr'), pill: (r.querySelector('.laph text') || {}).textContent || '', an: ((r.querySelector('.lapa') || {}).innerText || '').split('\n')[0], same: p ? (p.__held ? 1 : 0) : -1, on: [...r.querySelectorAll('.lapgi')].findIndex(e => e.classList.contains('on')), sc: r.querySelector('.body').scrollTop }; });
  const mark = () => q(r => { const p = r.querySelector('.lapp'); if (p) p.__held = 1; return !!p; });
  let cdp = null; const tch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: (pts || []).map(([x, y], id) => ({ x: Math.round(x), y: Math.round(y), id })) });
  const M = device === 'phone' ? { down: p => tch('touchStart', [p]), move: p => tch('touchMove', [p]), up: () => tch('touchEnd', []) } : { down: async p => { await S.page.mouse.move(p[0], p[1]); await S.page.mouse.down(); }, move: p => S.page.mouse.move(p[0], p[1]), up: () => S.page.mouse.up() };
  const tick = () => { g.live.sec = (g.live.sec + 47) % 60; if (g.live.sec > 40 && g.live.min > 0) g.live.min--; g.live.h += 2; }; // (the clock runs, a score lands)
  /** The handle taken at f0 and drawn to f1, then held `sec` seconds while the game goes on; `mid` does something while it is held. → what stood while held and after it was let go */
  const hold = async (f0, f1, sec, mid) => {
    await top(); await H.sleep(300); const b = await pic(), at = (f, dy = 0) => [b[0] + b[2] * f, b[1] + b[3] * 0.5 + dy]; await mark(); await M.down(at(f0)); for (let i = 1; i <= 6; i++) { await M.move(at(f0 + (f1 - f0) * i / 6)); await H.sleep(30); } const a = await st(); const seen = [];
    const t0 = Date.now(); let did = false; while (Date.now() - t0 < sec * 1000) { await H.sleep(2500); tick(); if (mid && !did) { did = true; await mid(at, b); } seen.push(await st()); }
    const h = await st(); await M.up(); await H.sleep(700); const e = await st(); return { a, seen, h, e };
  };
  const back = async () => { if (await H.has(S.page, '.lapnw')) await q(r => { const e = r.querySelector('.lapnw'); if (e && e.style.visibility !== 'hidden') e.click(); return true; }); await H.sleep(600); };
  /** After whatever came before: the page still takes a finger. A fresh drag moves the handle while held, and let go it stays. */
  const alive = async what => { await back(); await top(); await H.sleep(300); const b = await pic(), at = f => [b[0] + b[2] * f, b[1] + b[3] * 0.5], s0 = await st(); await M.down(at(0.6)); for (let i = 1; i <= 6; i++) { await M.move(at(0.6 - 0.25 * i / 6)); await H.sleep(30); } const m = await st(); await M.up(); await H.sleep(700); const e = await st();
    check(`${what}: a drag takes again, the handle follows and stays where it was let go ${D}`, m.dr && m.pill !== s0.pill && !/^Now/.test(m.pill) && e.pill === m.pill && !e.dr, [s0.pill, m.pill, e.pill]); await back(); };
  try {
    await S.open(g, 0); cdp = device === 'phone' ? await S.page.context().newCDPSession(S.page) : null; await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(1200); await H.unfold(S); await open(A);
    for (const sec of [5, 8, 15]) {
      const r = await hold(0.55, 0.3, sec), pills = [r.a.pill, ...r.seen.map(x => x.pill)];
      check(`held ${sec} s while the clock runs and scores land: the handle stays at his moment under the finger, the picture is never written away ${D}`, r.a.dr && !/^Now/.test(r.a.pill) && pills.every(p => p === r.a.pill) && r.seen.every(x => x.dr && x.same === 1), pills);
      check(`…let go after ${sec} s: his moment stands ${D}`, r.e.pill === r.a.pill && !r.e.dr, [r.a.pill, r.e.pill, r.e.an]);
      await alive(`after a hold of ${sec} s`);
    }
    { const b0 = await st(); await top(); const b = await pic(), game = await q(r => { const p = r.querySelectorAll('.lpp'); const e = p[3]; if (!e) return null; const L = e.getTotalLength(), pt = e.getPointAtLength(L * 0.7), m = e.getScreenCTM(); return [pt.x * m.a + m.e, pt.y * m.d + m.f]; });
      if (game) { if (device === 'phone') { await tch('touchStart', [game]); await H.sleep(60); await tch('touchEnd', []); } else await S.page.mouse.click(game[0], game[1]); await H.sleep(500); } const a = await st(); check(`a tap on a past game's line names it in the bar, the page where it was ${D}`, !!b && !!game && a.on > 0 && b0.on === 0 && Math.abs(a.sc - (await st()).sc) < 1, [b0.on, a.on]);
      if (device === 'phone') { await tch('touchStart', [[b[0] + b[2] * 0.12, b[1] + 40]]); await H.sleep(60); await tch('touchEnd', []); } else await S.page.mouse.click(b[0] + b[2] * 0.12, b[1] + 40); await H.sleep(500); check(`…and a tap on empty ground goes back to tonight's ${D}`, (await st()).on === 0, (await st()).on); }
    { const r = await hold(0.55, 0.35, 6, async (at) => { await M.move(at(0.35, 400)); await H.sleep(200); await M.move(at(0.2, 700)); }); check(`the finger leaves the picture while held, and lets go outside it: nothing hangs ${D}`, !r.e.dr, [r.h.pill, r.e.pill]); await alive('after leaving the picture'); }
    if (device === 'phone') { const r = await hold(0.55, 0.35, 6, async (at) => { await tch('touchStart', [at(0.35), at(0.7, 60)]); await H.sleep(300); await tch('touchMove', [at(0.33), at(0.72, 80)]); await H.sleep(300); await tch('touchEnd', [at(0.33)]); }); check(`a second finger comes and goes while the first holds: nothing hangs ${D}`, !r.e.dr, [r.h.pill, r.e.pill]); await alive('after a second finger'); }
    { const r = await hold(0.55, 0.35, 6, async () => { await q(r => { r.querySelector('.body').scrollTop += 140; return true; }); }); check(`the page is scrolled while held: nothing hangs ${D}`, !r.e.dr, [r.h.pill, r.e.pill]); await alive('after a scroll while held'); }
    { const vis = h => S.page.evaluate(h => { window.__rpHid = h; document.dispatchEvent(new Event('visibilitychange')); }, h); const r = await hold(0.55, 0.35, 8, async () => { await vis(true); await H.sleep(2500); await vis(false); }); check(`the tab is hidden and shown again while held: nothing hangs ${D}`, !r.e.dr, [r.h.pill, r.e.pill]); await alive('after the tab was hidden'); }
    await open(C); await alive('on another player');
  } catch (e) { errs.push(`${device}: ${String(e && e.stack || e).slice(0, 400)}`); } finally { await S.close(); }
}
(async () => {
  const B = await H.launch(); try { for (const d of (process.env.RP_DEVICE ? [process.env.RP_DEVICE] : ['phone', 'desktop'])) await run(B, d); } finally { await B.browser.close(); }
  console.log(`${checks} checks, ${wrong} wrong`); console.log('errors', JSON.stringify(errs)); process.exit(wrong || errs.length ? 1 : 0);
})().catch(e => { console.log('WRONG it did not run:', String((e && e.stack) || e).slice(0, 600)); process.exit(1); });
