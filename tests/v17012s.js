// 1.70.12 (s) — the Settled headline in Chrome (the preview's harness: the real script, a made-up NBA game, the stand-in Claude; nothing
// leaves the machine). In play on the Team picks tab:
//   1  the Total and Spread tiles' heads carry the Settled figure (b.sldv) and "raw N" beside it (.sldr .lp) — the raw one ticks every
//      frame, the Settled one is NOT rewritten per frame: its mutations counted over 10 s of the page's own frames
//   2  a raw move of a deadband (made up: the head's .lt redrawn with its data-h 3 points up) reaches the big figure within 2 s (the 1-s
//      turn); a move under the deadband but past its floor reaches it only after the 30-s window
//   3  no page error, no console error, no request leaving the page, nothing but GETs to Real
// node tests/v17012s.js (NODE_PATH / PUPPETEER_EXECUTABLE_PATH as the other browser tests; Playwright's Chromium where it resolves)
'use strict';
process.env.TZ = process.env.TZ || 'America/New_York';
process.env.PV_GAME = '1'; // (1.98.0: the script with its game view, as this was written for)
const H = require('../tools/preview/harness.js'), FX = require('../tools/preview/fixtures.js');
let n = 0, wrong = 0; const errors = [];
const check = (what, ok, got) => { n++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const HOUR = 3600e3, MIN = 60e3, T0 = Math.round((Date.now() + 3 * HOUR) / MIN) * MIN;
const SETTINGS = { apiKey: 'sk-ant-preview-stand-in-not-a-key', auto: true, dailyBudget: 30, open: true, deep: false, together: false, learnAuto: false };
(async () => {
  const B = await H.launch();
  const [a, h] = FX.TEAMS.nba, g = FX.makeGame({ sport: 'nba', id: 7012, away: a, home: h, T0 });
  const S = await H.session(B, { device: 'desktop', games: [g], store: { settings: SETTINGS } });
  try {
    S.latency = 300;
    await S.open(g, 0);
    await H.until(async () => !!S.store['pred:nba:7012'], 90000);
    await H.sleep(3000);
    g.phase = 'live';
    g.live = { ...g.live }; // (this game's own live state — the clock run here, the score moved below)
    const tick = setInterval(() => { const L = g.live; if (L.sec > 0) L.sec--; else if (L.min > 0) { L.min--; L.sec = 59; } }, 1000); // (Real's clock running at the real second)
    const page = await S.open(g, T0 - Date.now() + 70 * MIN);
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
    await H.until(async () => /LIVE/.test(await H.text(page)), 30000);
    await H.sleep(6000);
    await H.click(page, '[data-tab="team"]');
    const got = await H.until(() => H.has(page, '.lt[data-sld] .sldv'), 60000);
    check('1a. in play the Total and Spread heads carry the Settled figure and "raw N" beside it', got && await H.inRoot(page, r => r.querySelectorAll('.lt[data-sld] .sldv').length === 2 && [...r.querySelectorAll('.lt[data-sld] .sldr')].every(x => /^raw /.test(x.textContent))), await H.inRoot(page, r => [...r.querySelectorAll('.ldr .lhd')].map(x => x.innerText.replace(/\s+/g, ' ')).join(' | ')));
    // 1b: count the writes to the big figures and the raw numbers for 10 s (the panel redraws on its own reads in between — a redraw is a new
    // element, so each head's .sldv / .lp is observed through the tile's root and counted by what changed)
    const cnt = await H.inRoot(page, () => new Promise(res => {
      const box = document.getElementById('real-predictor').shadowRoot; const c = { sv: 0, lp: 0, draws: 0 };
      const mo = new MutationObserver(ms => { for (const m of ms) { const t = m.target.nodeType === 3 ? m.target.parentNode : m.target; if (!t || !t.classList) continue; if (m.type === 'childList' && [...m.addedNodes].some(x => x.querySelector && x.querySelector('.sldv') && !t.classList.contains('sldv'))) { c.draws++; continue; } if (t.classList.contains('sldv')) { if (m.type !== 'attributes') c.sv++; } else if (t.classList.contains('lp') && t.closest('.sldr') && (m.type === 'attributes' || !t.dataset.rd)) c.lp++; } });
      mo.observe(box, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['data-x'] }); // (1.84.45, his decision 8: whole points are what it says; the tenth is in data-x)
      setTimeout(() => { mo.disconnect(); res(c); }, 10000);
    }));
    check('1b. over 10 s the raw number beside it ticks (its .lp rewritten) while the big figure is written at most once a second (and only on a change)', cnt && cnt.lp >= 3 && cnt.sv <= 10, cnt);
    // 2: a raw move made by the game itself — the made-up game's score (read by the clock read every 2 s here); the clock held still first
    clearInterval(tick); await H.sleep(5000);
    const sv = () => H.inRoot(page, r => { const e = r.querySelector('.lt[data-sld$="|T"] .sldv'); return e ? e.dataset.x || e.textContent : null; });
    const rw = () => H.inRoot(page, r => { const e = r.querySelector('.lt[data-sld$="|T"] .sldr .lp'); return e ? +(e.dataset.x || e.textContent) : NaN; });
    const s0 = await sv(); g.live.h += 3; const t0 = Date.now();
    const ch = await H.until(async () => (await sv()) !== s0, 15000, 100);
    check('2a. a basket of 3 (the raw total up 3, past the 2-point deadband) reaches the big figure within a read and a second', ch && Date.now() - t0 <= 8000, { s0, now: await sv(), raw: await rw(), ms: Date.now() - t0 });
    await H.sleep(3000); const s1 = await sv(); g.live.a += 1; const tf = Date.now(); await H.until(async () => Math.abs((await rw()) - +s1) >= 0.5, 10000, 200); await H.sleep(5000); const mid = await sv(), rmid = await rw();
    check('2b. a free throw (the raw total up about 1, under the deadband) does not move the big figure at once', mid === s1 && Math.abs(rmid - +s1) < 2, { s1, mid, raw: rmid });
    // (1.79.0: held, the raw number was asked for once, at the very end, and had to be under 1 from the figure: its 0.8–1.0 here is on the floor
    //  itself — half the deadband —, and one run in fifteen read 1.0 with the hold as it should be. Now every look of the wait is kept, and the
    //  rule itself asked: held only while no two looks 30 s apart are both past the floor, and none at the deadband)
    let gapAt = null, f0 = 0, f1 = 0, most = 0; const ch2 = await H.until(async () => { const v = await sv(), q = Math.abs((await rw()) - +s1); if (v !== s1) { gapAt = q; return true; } if (Number.isFinite(q)) { most = Math.max(most, q); if (q > 1.051) { f0 = f0 || Date.now(); f1 = Date.now(); } } return false; }, 45000, 250); const tc = Date.now() - tf;
    check('2c. …it moves only after the 30-s window (or at a full deadband), and then to the raw number; else it holds, the raw number never past the floor over 30 s nor at the deadband', ch2 ? (tc >= 28000 || gapAt >= 1.9) && Math.abs(+(await sv()) - (await rw())) < 0.6 : most > 0 && most < 2 && f1 - f0 < 31500, { s1, now: await sv(), raw: await rw(), changedAfterMs: ch2 ? tc : null, most: +most.toFixed(1), pastMs: f1 - f0 });
  } catch (e) { check('the run itself', false, String(e && e.stack || e).slice(0, 300)); }
  check('3. no page error, no console error', S.errs.length === 0 && errors.length === 0, [...S.errs, ...errors].slice(0, 4));
  check('3b. nothing left the page, nothing but GETs to Real', S.blocked.length === 0 && S.realNonGet.length === 0, { blocked: S.blocked.slice(0, 3), nonGet: S.realNonGet.slice(0, 3) });
  await S.close(); await B.browser.close();
  console.log(`errors ${JSON.stringify(errors)}`); console.log(`${n} checks, ${wrong} wrong`); process.exit(wrong ? 1 : 0);
})();
