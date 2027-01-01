// 1.87.0 / 1.87.2 — the first page (the owner, Dec 29 2026: "for Mobile and desktop the first page it should start at is stat explorer"): the real script in a browser on the preview's made-up games, on a desktop and on a phone. The panel opens on Stats,
// with the game of Real's page picked there (1.98.0: the one place a game has). Run: node tests/v259_first_page.js (RP_FILE=<another copy>: 1.86.3 opens on the game). 1.87.2 (the owner: "when opened it doesnt go to stat explorer page . Atleast not for mobile"): opened again from the fold, a second game tapped on Real, no API key: Stats each time, the game picked there; 1.87.0 fails those. Ends with "N checks, 0 wrong" and "errors []".
'use strict';
const H = require('../tools/preview/harness.js'), FX = require('../tools/preview/fixtures.js'), MIN = 60e3, HOUR = 3600e3, T0 = Math.round((Date.now() + 3 * HOUR) / MIN) * MIN;
let checks = 0, wrong = 0; const errs = [], check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${!ok && got !== undefined ? ` → ${JSON.stringify(got)}` : ''}`); };
async function run(B, device) {
  const mk = (id, a, h) => FX.makeGame({ sport: 'nba', id, away: FX.TEAMS.nba[a], home: FX.TEAMS.nba[h], T0 }), g = mk(880601, 0, 1), g2 = mk(880602, 2, 3), D = `(${device})`, S = await H.session(B, { device, games: [g, g2], store: { settings: { apiKey: 'sk-ant-test-stand-in', auto: true, dailyBudget: 30, open: true, deep: false, together: false, learnAuto: false, onStats: true }, exSeen: { agree: Date.now() - 2 * HOUR } } });
  const at = () => H.inRoot(S.page, r => { const n = r.querySelector('.nvw.on'), v = r.querySelector('.body [data-view]'); return { word: n ? n.innerText.trim() : '', view: v ? v.dataset.view : '', shut: r.querySelector('.body').style.display === 'none' }; });
  try {
    await S.open(g, 0); await H.until(async () => (await at()).word, 30000); const a = await at(); check(`${D} opened on a game's page, the panel shows Stats, its first page`, a.word === 'Stats' && a.view === 'hm' && !a.shut, a);
    const gp = x => H.until(() => H.inRoot(S.page, (r, k) => new RegExp(k).test((r.querySelector('.gp') || {}).innerText || ''), `${x.a.key}[\\s\\S]*${x.h.key}`), 20000); check(`${D} …with the page's own game picked: its score or its start, who wins, the total and the margin`, await gp(g));
    const to = x => S.page.evaluate(([p, id]) => { history.pushState({}, '', p); return fetch(`https://web.realapp.com/games/${id}/sport/nba/feed?version=2`, { headers: { 'real-auth-info': 'x' } }).then(r => r.json()).catch(() => 0); }, [H.pagePath(x), x.id]);
    const picked = gp, fold = async () => { await H.click(S.page, '[data-act="nvFold"]'); await H.sleep(500); }, unfold = async () => { await H.click(S.page, '.wrap .head'); await H.sleep(700); };
    await H.click(S.page, '[data-act="nvSaved"]'); await H.sleep(600); if (device === 'phone') { await fold(); check(`${D} folded`, (await at()).shut, await at()); }
    await to(g2); check(`${D} another game tapped on Real while he is on Saved${device === 'phone' ? ' and the panel is folded' : ''}: Stats, on that game`, (await H.until(async () => (await at()).word === 'Stats' && !(await at()).shut, 15000)) && await picked(g2), await at());
    await H.click(S.page, '[data-act="nvSaved"]'); await H.sleep(500); await fold(); await unfold(); { const e = await at(); check(`${D} folded on Saved and opened again: as he left it`, e.word === 'Saved' && !e.shut, e); }
    await S.open(g, 0); await H.until(async () => (await at()).word, 30000); check(`${D} the page loaded again: Stats first`, (await at()).word === 'Stats', await at());
  } catch (e) { errs.push(`${device}: ${e.stack || e}`); } finally { errs.push(...S.errs.slice(0, 3)); await S.close?.(); }
}
/** No API key in this browser (each has its own storage: a phone's may never have had one): Stats needs none. */
async function bare(B, device) {
  const g = FX.makeGame({ sport: 'nba', id: 880611, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0 }), D = `(${device}, no key)`, S = await H.session(B, { device, games: [g], store: { settings: { apiKey: '', auto: true, open: true, onStats: true } } });
  const at = () => H.inRoot(S.page, r => { const n = r.querySelector('.nvw.on'), v = r.querySelector('.body [data-view]'); return { word: n && n.offsetParent ? n.innerText.trim() : '', view: v ? v.dataset.view : '' }; });
  try {
    await S.open(g, 0); await H.until(async () => (await at()).view, 30000); await H.sleep(1500); { const e = await at(); check(`${D} a game opened: Stats`, e.word === 'Stats' && e.view === 'hm', e); }
  } catch (e) { errs.push(`${device} bare: ${e.stack || e}`); } finally { errs.push(...S.errs.slice(0, 3)); await S.close?.(); }
}
(async () => { let B = null; try { B = await H.launch(); } catch (e) { console.log(e.message); console.log('0 checks, 1 wrong'); console.log('errors ["no browser"]'); process.exit(1); } try { await Promise.all(['desktop', 'phone'].map(d => run(B, d))); await Promise.all(['desktop', 'phone'].map(d => bare(B, d))); } finally { await B.browser.close(); } console.log(`${checks} checks, ${wrong} wrong`); console.log('errors', JSON.stringify(errs)); process.exit(wrong || errs.length ? 1 : 0); })();
