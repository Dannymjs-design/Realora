// (the owner, Dec 28 2026: "if h2h is at 0 there should be a animation of the ~ slidding into the h2h spot and h2h card disappearing but with a delay so iser can see it was no h2h data") In a real page: "H2H, none" stands, then the similar teams' tile slides into its place.
// Run: node tests/v251_similar_slide.js   (Playwright with its Chromium; about 40 seconds)
'use strict';
process.env.PV_GAME = '1'; // (1.98.0: the script with its game view, as this was written for)
const H = require('../tools/preview/harness.js'), FX = require('../tools/preview/fixtures.js'); let n = 0, bad = 0; const errs = [], check = (w, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${w}${got === undefined ? '' : ` → ${JSON.stringify(got)}`}`); };
(async () => {
  const B = await H.launch(), at = Date.now() - 3600e3, T0 = Math.floor(Date.now() / 60e3) * 60e3 + 3 * 3600e3, T = FX.TEAMS.nba;
  const run = async (id, unmet) => {
    const g = FX.makeGame({ sport: 'nba', id, away: T[0], home: T[1], T0, deep: true, unmet }), p = g.players.find(x => x.teamId === g.a.id), who = { k: 'p', sp: 'nba', id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.a.key, tid: String(g.a.id), at };
    const S = await H.session(B, { device: 'phone', games: [g], store: { settings: { apiKey: 'sk-ant-test', auto: false, open: true, pinned: true, insights: false }, sxRecent: [who], exSeen: { agree: at, sx: at } } });
    await S.open(g, 0); S.page.on('pageerror', e => errs.push(String(e))); await H.until(() => H.has(S.page, '[data-act="sxOpen"]'), 30000); await H.sleep(800); if (await H.has(S.page, '.wrap.shut')) await H.click(S.page, '.head'); await H.click(S.page, '[data-act="sxOpen"]'); await H.sleep(700);
    const at1 = () => H.inRoot(S.page, (r, nm) => [...r.querySelectorAll('[data-act="sxPick"]')].findIndex(x => x.textContent.includes(nm)), p.lastName); if ((await at1()) < 0) { await H.inRoot(S.page, r => r.querySelector('.sxbar input').focus()); await S.page.evaluate(() => 0); await H.click(S.page, '.sxbar input'); }
    await H.until(async () => (await at1()) >= 0, 20000); await H.inRoot(S.page, (r, nm) => { [...r.querySelectorAll('[data-act="sxPick"]')].find(x => x.textContent.includes(nm)).click(); }, p.lastName);
    const L = [], t0 = Date.now(); let shot = 0; while (Date.now() - t0 < 16000) { const x = await H.inRoot(S.page, r => { const b = v => { const e = r.querySelector(`.sxty [data-v="${v}"]`); return e ? { t: [...e.children].filter(c => !c.classList.contains('czg')).map(c => c.textContent.trim()).join(' '), g: (e.querySelector('.czg') || {}).textContent || '', a: [...e.children].reduce((n, c) => n + c.getAnimations().length, 0), w: Math.round(e.getBoundingClientRect().width) } : null; }; return { h: b('h2h'), l: b('like') }; }); if (x && x.h) L.push({ ms: Date.now() - t0, ...x }); if (shot < 4 && process.env.SHOT && x && ((x.h && x.h.g) || (x.l && x.l.a))) await S.page.screenshot({ path: `${process.env.SHOT}/slide-${unmet ? 0 : 2}-${shot++}.png`, clip: { x: 0, y: 420, width: 390, height: 180 } }); await H.sleep(25); }
    await S.close(); return L;
  };
  const A = await run(880471, true), none = A.filter(x => /^H2H .*none/.test(x.h.t)), like = A.filter(x => /^≈ /.test(x.h.t)), both = A.filter(x => x.h.g);
  check('nobody met yet: "H2H, none" is there first, for a second and more', none.length > 0 && like.length > 0 && like[0].ms - none[0].ms >= 1100 && none.every(x => x.ms < like[0].ms), [none.length && none[0].h.t, like.length && like[0].h.t, like.length && none.length && like[0].ms - none[0].ms]);
  check('…then the similar teams\' tile comes into the same place, moving, the old words going out over it', both.length > 0 && both.every(x => /^≈ /.test(x.h.t) && /H2H/.test(x.h.g) && x.h.a > 0) && A.every(x => !x.l), both.length && both[0].h);
  check('…once: what went out is gone, nothing moves any more, the tile is as wide as before', like.slice(-20).every(x => !x.h.g && !x.h.a) && Math.abs(like[like.length - 1].h.w - none[0].h.w) <= 14, [none[0] && none[0].h.w, like.length && like[like.length - 1].h.w]);
  const C = await run(880501, false), l2 = C.filter(x => x.l);
  check('two real games: H2H stays where it is, the similar teams\' tile comes in beside it', l2.length > 0 && C.every(x => /^H2H /.test(x.h.t) && !x.h.g) && /^≈ /.test(l2[0].l.t) && l2.some(x => x.l.a > 0) && l2.slice(-20).every(x => !x.l.a), l2.length && [C[0].h.t, l2[0].l.t]);
  await B.browser.close(); console.log(`${n} checks, ${bad} wrong`); console.log('errors ' + JSON.stringify(errs)); process.exitCode = bad || errs.length ? 1 : 0;
})();
