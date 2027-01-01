// 1.93.0 — the page stays put while the line is stepped, in a browser. The owner, Dec 30 2026: "Raising or lowering the line makes the page move down. It should stay put". The real script on the preview's made-up NBA game: a player's page on a phone and on a computer, scrolled to where the line's
// own row is in reach, + and − pressed again and again. Run: node tests/v274_line_stays.js   (RP_FILE=<another copy>: 1.92.0's row moves by 10 px and more). Ends with "N checks, 0 wrong" and "errors []".
'use strict';
process.env.PV_GAME = '1'; // (1.98.0: the script with its game view, as this was written for)
const H = require('../tools/preview/harness.js'), FX = require('../tools/preview/fixtures.js');
const MIN = 60e3, HOUR = 3600e3, T0 = Math.round((Date.now() + 3 * HOUR) / MIN) * MIN; let checks = 0, wrong = 0; const errs = [];
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${JSON.stringify(got)}` : ''}`); };
async function run(B, device) {
  const g = FX.makeGame({ sport: 'nba', id: device === 'phone' ? 880511 : 880512, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0, deep: true }), D = `(${device})`;
  const S = await H.session(B, { device, games: [g], store: { settings: { apiKey: 'sk-ant-test-stand-in', auto: true, dailyBudget: 30, open: true, deep: false, together: false, learnAuto: false }, exSeen: { agree: Date.now() - 2 * HOUR } } }), q = (f, a) => H.inRoot(S.page, f, a);
  const tx = () => q(r => (r.querySelector('[data-view="sx"]') || {}).innerText || ''), steady = async (ms = 40000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await tx(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 1500; }, ms, 200); };
  try {
    await S.open(g, 0); await H.until(async () => !!S.store[`pred:nba:${g.id}`], 90000); await H.sleep(2500); await q(r => { const w = r.querySelector('.wrap'); if (w && w.classList.contains('shut')) r.querySelector('.head').click(); });
    await H.click(S.page, '[data-tab="props"]'); await H.until(() => H.has(S.page, '.sxn'), 20000); await H.click(S.page, '.sxn'); await H.sleep(300); await steady();
    for (const [w, to] of [['its line a little under the top', 0.35], ['its line at the middle', 0.6]]) {
      await q((r, to) => { const b = r.querySelector('.body'), l = r.querySelector('[data-sxp="ln"]'); b.scrollTop += l.getBoundingClientRect().top - b.getBoundingClientRect().top - to * b.clientHeight; }, to); await H.sleep(400);
      const L = []; for (const dir of ['+', '+', '+', '+', '−', '−', '−', '−', '−', '−', '−', '+']) {
        const o = await q(async (r, dir) => { const at = k => { const x = r.querySelector(`[data-sxp="${k}"]`); return x ? x.getBoundingClientRect().top : null; }, val = () => { const i = r.querySelector('.sxln input'); return i ? i.value : ''; }, a = at('ln'), c = at('ch'), v = val(), bt = [...r.querySelectorAll('[data-act="sxLine"]')].find(x => (x.textContent.trim().replace('-', '−') || x.dataset.v) === dir) || [...r.querySelectorAll('[data-act="sxLine"]')][dir === '+' ? 1 : 0]; bt.click(); const S = []; for (let i = 0; i < 12; i++) { await new Promise(z => setTimeout(z, 40)); S.push(Math.abs(at('ln') - a)); } return { ln: Math.max(...S), ch: at('ch') == null || c == null ? 0 : Math.abs(at('ch') - c), ok: val() !== v }; }, dir); L.push(o); }
      check(`${D} ${w}: twelve steps, up and down, and the row under his finger never moves, nor the chart`, L.every(o => o.ok && o.ln <= 1.01 && o.ch <= 2), { row: Math.max(...L.map(o => Math.round(o.ln))), chart: Math.max(...L.map(o => Math.round(o.ch))), stepped: L.filter(o => o.ok).length });
      await H.sleep(1800);
    }
    errs.push(...(S.errors || []));
  } finally { await S.close(); }
}
(async () => { const B = await H.launch(); try { await run(B, 'phone'); await run(B, 'desktop'); } finally { await B.browser.close(); } console.log(`${checks} checks, ${wrong} wrong`); console.log('errors', JSON.stringify(errs)); process.exit(wrong || errs.length ? 1 : 0); })().catch(e => { console.log('WRONG it did not run:', String((e && e.stack) || e).slice(0, 600)); process.exit(1); });
