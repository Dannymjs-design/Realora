// 1.84.3 — the mouse wheel over a row that runs past its edge (the owner, Dec 24 2026: "next up list should scroll side ways when i hover over it and scroll with my mouse wheel i think i have this
// issue on the realora top selections too"). The real script on a computer, a made-up evening, a real mouse with a wheel. Run: node tests/v1843_wheel.js (RP_FILE=<another copy>: 1.84.2 has 1a, 2 and 4 wrong).
// Ends with "N checks, 0 wrong" and "errors []". Nothing here talks to Real.
'use strict';
process.env.PV_GAME = '1'; // (1.98.0: the script with its game view, as this was written for)
const H = require('../tools/preview/harness.js'), FX = require('../tools/preview/fixtures.js'), EV = require('../tools/preview/evening.js');
const HOUR = 3600e3, NOW = '2026-12-23T23:02:00Z'; let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${!ok && got !== undefined ? ` → ${JSON.stringify(got).slice(0, 500)}` : ''}`); };
(async () => {
  const B = await H.launch(); let S;
  try {
    const fx = FX.makeGame({ sport: 'nba', id: 880401, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0: Date.parse(NOW) + HOUR }), W = EV.evening({ now: NOW });
    S = await H.session(B, { device: 'desktop', games: [fx], store: { settings: { apiKey: 'sk-ant-test-stand-in', auto: false, dailyBudget: 30, open: true }, sxSaved: EV.saved(W, {}), ...EV.kept({}, ['2026-12-22T22:30:00Z']) } }); S.evening = W; S.home = true; S.rail = 'dark';
    await S.open(fx, Date.parse(NOW) - Date.now()); await H.until(() => S.page.evaluate(() => { const b = document.getElementById('real-predictor-button'), e = b && b.shadowRoot && b.shadowRoot.querySelector('.b'); if (e) e.click(); return !!e; }), 20000);
    await H.until(() => H.inRoot(S.page, r => !!r.querySelector('.hmg') && !r.querySelector('.hmr.sk')), 60000); await H.sleep(1500);
    const q = (f, a) => H.inRoot(S.page, f, a), box = sel => q((r, s) => { const e = r.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + Math.min(b.width / 2, 120), y: b.top + b.height / 2, more: e.scrollWidth - e.clientWidth }; }, sel), left = sel => q((r, s) => Math.round(r.querySelector(s).scrollLeft), sel), top = () => q(r => Math.round(r.querySelector('.body').scrollTop));
    const roll = async (dy, n = 1, gap = 60) => { for (let i = 0; i < n; i++) { if (S.page.mouse.wheel.length >= 2) await S.page.mouse.wheel(0, dy); else await S.page.mouse.wheel({ deltaY: dy }); await H.sleep(gap); } await H.sleep(600); };

    let p = await box('.hmg'); check('0 the page: Next up runs past its edge (guard)', !!p && p.more > 100, p); await S.page.mouse.move(p.x, p.y); await H.sleep(500);
    let t0 = await top(); await roll(120); const a1 = await left('.hmg'), t1 = await top(); check('1a one turn of the wheel over Next up: the games go sideways, the page stays', a1 >= 60 && t1 === t0, [a1, t0, t1]);
    await roll(-120); const a2 = await left('.hmg'); check('1b …and back', a2 < 5, a2);
    await roll(120, 40, 40); /* (1.90.0: the tiles are wider, with the projected scores: thirty turns stopped 28 px short) */ const end = await left('.hmg'), more = (await box('.hmg')).more, t2 = await top(); check('2 rolled on without a pause it stops at the last game, and the page doesn\'t jump away under it', Math.abs(end - more) <= 2 && t2 === t0, [end, more, t2]);
    await H.sleep(500); await roll(120, 2); check('3 at its end the next turn is the page\'s', (await top()) > t2, [t2, await top()]);
    await q(r => { r.querySelector('.body').scrollTop = 0; r.querySelector('.hmg').scrollLeft = 0; }); await H.sleep(700);
    // (1.84.10: the row of sports by name: the first .hmc of the page is the days', which has room for all three now)
    const chips = await q(r => { const e = r.querySelector('.hmc[data-hmx="sp"]'); if (!e) return null; e.style.width = '150px'; const b = e.getBoundingClientRect(); return { x: b.left + 60, y: b.top + b.height / 2, more: e.scrollWidth - e.clientWidth }; }); if (chips) { await S.page.mouse.move(chips.x, chips.y); await H.sleep(500); await roll(120); } check('4 the row of sports, made too narrow for them: the same', !!chips && chips.more > 20 && (await left('.hmc[data-hmx="sp"]')) > 15, chips);
    await q(r => { r.querySelector('.hmc[data-hmx="sp"]').style.width = ''; }); const b0 = await q(r => { const b = r.querySelector('.body').getBoundingClientRect(), g = r.querySelector('.hmg').getBoundingClientRect(); return { x: g.left + 80, y: g.bottom + 60, g: g.top }; });
    await S.page.mouse.move(b0.x, b0.y); await H.sleep(500); const s0 = await left('.hmg'); t0 = await top(); await roll(60, 14, 90); check('5 a page already rolling goes on rolling when Next up comes under the mouse', (await top()) > t0 + 200, [t0, await top(), s0]);

    // (1.84.10, asked for by the readings' session: a row whose height changes between two draws, now that the games bar is gone — does the list under it still fit at once?)
    { const bad = []; for (const sel of ['.nvrow', '.sxbar', '.head']) { const o = await q((r, x) => { const e = r.querySelector(x), w = r.querySelector('.wrap'), b = r.querySelector('.body'), at = () => [Math.round(w.getBoundingClientRect().bottom), Math.round(b.getBoundingClientRect().height)]; if (!e) return null; const was = [e.style.display, e.style.minHeight], a = at(), h0 = e.getBoundingClientRect().height; e.style.display = ''; e.style.minHeight = `${Math.round(h0 + 90)}px`; return new Promise(z => requestAnimationFrame(() => requestAnimationFrame(() => { const c = at(), h = e.getBoundingClientRect().height; e.style.display = was[0]; e.style.minHeight = was[1]; requestAnimationFrame(() => requestAnimationFrame(() => z([a, c, at(), Math.round(h), innerHeight]))); }))); }, sel);
      if (!o || o[3] < 90 || o[0][0] > o[4] || o[1][0] > o[4] || o[1][1] > o[0][1] - 40 || Math.abs(o[2][1] - o[0][1]) > 1) bad.push([sel, o]); }
      check('6 the row Game · Stats · Lists, the search or the game\'s own row grows between two draws: the list under it gives way at once, the panel stays whole on the screen, and it has its height back after', !bad.length, bad); }
  } finally { if (S) { try { await S.close(); } catch { /* closed */ } } await B.browser.close(); }
  console.log(`${checks} checks, ${wrong} wrong`); console.log('errors', JSON.stringify((S && S.errors) || []));
})().catch(e => { console.log('WRONG the test itself', String(e && e.stack || e).slice(0, 600)); process.exit(1); }).then(() => process.exit(wrong ? 1 : 0));
