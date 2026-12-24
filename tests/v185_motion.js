// 1.85.0 — motion, in a browser with real touches: the real script on the preview's made-up NBA game, on a phone whose system asks for less motion (the
// owner's does; 1.45: "fix it where it works even with that enabled"). After each tap what moves is read off the browser itself. Run: node tests/v185_motion.js
// (RP_FILE=<another copy>: 1.83.2 moves nothing). Ends with "N checks, 0 wrong" and "errors []". Nothing here talks to Real.
'use strict';
const H = require('../tools/preview/harness.js'), FX = require('../tools/preview/fixtures.js');
const MIN = 60e3, HOUR = 3600e3, T0 = Math.round((Date.now() + 3 * HOUR) / MIN) * MIN;
let checks = 0, wrong = 0; const errs = [];
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${!ok && got !== undefined ? ` → ${JSON.stringify(got).slice(0, 700)}` : ''}`); };
(async () => {
  const B = await H.launch(); let S;
  try {
    const g = FX.makeGame({ sport: 'nba', id: 880521, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0, deep: true });
    S = await H.session(B, { device: 'phone', games: [g], store: { settings: { apiKey: 'sk-ant-test-stand-in', auto: true, dailyBudget: 30, open: true, deep: false, together: false, learnAuto: false, liveUpdates: false }, thSeen: { night: '', id: '', at: 0 } }, speed: [
      ['  function renderNow0() {', '  function renderNow0() { window.__ask = render;'] ] });
    await S.open(g, 0); await H.until(async () => !!S.store[`pred:nba:${g.id}`], 90000); await H.sleep(2500);
    if (S.page.emulateMedia) await S.page.emulateMedia({ reducedMotion: 'reduce' }); else await S.page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    const cdp = async () => (S.page.context ? S.page.context().newCDPSession(S.page) : S.page.createCDPSession()); let c = await cdp(); const q = (f, a) => H.inRoot(S.page, f, a), say = [];
    const hook = () => q(r => { const P = Element.prototype, A = P.animate; window.__mv = []; P.animate = function (k, o) { const e = this, R = e.getRootNode(); if (R !== r) return A.call(e, k, o); const w = o && o.pseudoElement ? 'line' : e.matches('.body') ? 'body' : e.matches('.head') ? 'head' : e.dataset.hmp ? `hm:${e.dataset.hmp}` : e.dataset.sxp ? `sx:${e.dataset.sxp}` : e.matches('rect,path,text') ? `${e.localName}.${(e.getAttribute('class') || '').split(' ')[0]}` : e.matches('.gl,.gmx,.sdc,.sdk') ? e.className.split(' ')[0] : e.closest('[data-sxp]') ? `num:${e.closest('[data-sxp]').dataset.sxp}` : e.parentElement && e.parentElement.matches('.body') ? 'row' : e.localName; window.__mv.push({ w, k: k[0], ms: o.duration, d: o.delay || 0, p: Object.keys(Object.assign({}, ...k)).filter(x => x !== 'offset') }); return A.call(e, k, o); }; }); await hook();
    /** A finger's tap on the first of `sel` in view → what the tap itself moved: { word: count }, and each kind's first keyframe. */
    const tap = async (sel, ms = 700) => {
      const p = await q((r, s) => { const e = [...r.querySelectorAll(s)].find(x => { const b = x.getBoundingClientRect(); return b.height > 2 && b.bottom > 1; }); if (!e) return null; if (e.getBoundingClientRect().bottom > innerHeight - 10) e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, sel); if (!p) return { none: sel };
      await H.sleep(120); await S.page.evaluate(() => { window.__mv.length = 0; }); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] }); await H.sleep(50); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await H.sleep(ms);
      const L = (await S.page.evaluate(() => window.__mv.slice())).filter(y => !/^translate\(0px, /.test(y.k.transform || '')) /* (the Live list's own slide of a card to its new place, 1.34's: not this) */, n = {}, f = {}; for (const x of L) { n[x.w] = (n[x.w] || 0) + 1; f[x.w] = f[x.w] || x; } const o = { n, f, L, end: Math.max(0, ...L.map(x => x.ms + x.d)) }; say.push(`${sel}: ${JSON.stringify(n)} · over in ${o.end} ms`); all.push(...L); return o;
    }, all = [], from = (o, w) => (o.f && o.f[w] ? `${o.f[w].k.transform || ''} ${o.f[w].k.opacity ?? ''}`.trim() : '');

    let o = await tap('[data-tab="props"]'); check('1a a tab: what stands under the tabs comes from its side; the tabs, the tiles and the head stay', o.n && o.n.row >= 2 && !o.n.body && !o.n.head && from(o, 'row') === 'translateX(12px) 0.4', o);
    o = await tap('[data-tab="team"]'); check('1b …and from the other side on the way back', from(o, 'row') === 'translateX(-12px) 0.4', o);
    o = await tap('.body [data-act="mbTog"]'); check('1c ☆, whatever stands lit beside it: nothing slides (guard)', !!o.n && !Object.keys(o.n).length, o);
    o = await tap('.nvw[data-nv="lists"]'); check('2a another word: its page from the right, the line under the words goes there, the second row only fades in', from(o, 'body') === 'translateX(28px) 0.4' && o.n.line === 1 && from(o, 'head') === '0.4', o);
    o = await tap('.nvw[data-nv="stats"]', 1500); check('2b …to a word on the left the line goes back; the main screen\'s parts come one after another, over in 360 ms', o.n.line === 1 && !o.n.body && Object.keys(o.n).filter(k => /^hm:/.test(k)).length >= 3 && o.L.filter(x => /^hm:/.test(x.w)).some(x => x.d > 0) && o.end <= 360, o);
    o = await tap('.nvw[data-nv="game"]'); check('2c …and Game from the left', from(o, 'body') === 'translateX(-28px) 0.4' && o.n.line === 1, o);
    o = await tap('.nvw[data-nv="game"]'); check('3a the games open from their corner, what is behind goes dim', from(o, 'gl') === 'scale(.94) 0' && o.n.gmx === 1 && !o.n.body, o);
    o = await tap('.gmx'); check('3b shut at once (guard)', !Object.keys(o.n || { x: 1 }).length, o);

    await tap('[data-tab="props"]'); await H.until(() => H.has(S.page, '.sxn'), 20000); o = await tap('.sxn', 6000); check('4a a player\'s page: a page deeper, from the right', from(o, 'body') === 'translateX(28px) 0.4', o);
    o = await tap('[data-act="sxLine"][data-v="1"]'); check('4b +: the line goes there from where it was; the bars stay; the numbers it changed take a step', o.n && o.n['line.th'] === undefined && Object.keys(o.n).length > 0 && !o.n['rect.bo'] && !o.n['rect.bu'] && o.L.some(x => /translateY\(/.test(x.k.transform || '') && x.ms === 160), o);
    o = await tap('[data-act="sxWin"][data-v="l5"]'); check('4c another window: its bars grow from the foot, the page itself stays', (o.n['rect.bo'] || 0) + (o.n['rect.bu'] || 0) >= 3 && !o.n.body && /scaleY\(\.05\)/.test(o.L.find(x => /^rect/.test(x.w)).k.transform) && o.end <= 320, o);
    o = await tap('[data-act="sxSide"]:not(.on)'); check('4d the other side: colours swap at once, no bar and no line moves', !Object.keys(o.n).some(k => /^(rect|path|line|body|row)/.test(k)), o);
    o = await tap('.sxpv>:not(.on)', 1500); check('4e Chart to Stats: the page under its head comes from the side', Object.keys(o.n).some(k => /^sx:/.test(k)) && !o.n['sx:hd'] && !o.n.body, o);
    o = await tap('.sxbk,.lkbk', 1500); check('4f back to the game it was opened from: its word\'s side, the left', from(o, 'body') === 'translateX(-28px) 0.4' && o.n.line === 1, o);
    await tap('.nvw[data-nv="stats"]', 1200); o = await tap('.head [data-act="hmSv"]'); check('4g the Saved list is a page deeper: from the right, no line moves', from(o, 'body') === 'translateX(28px) 0.4' && !o.n.line, o);
    o = await tap('.body .sxbk'); check('4h ‹ within a word: from the left, a little less and quicker', from(o, 'body') === 'translateX(-20px) 0.5' && o.f.body.ms === 180, o);

    { await H.sleep(500); await S.page.evaluate(() => { window.__mv.length = 0; for (let i = 0; i < 5; i++) window.__ask(); }); await H.sleep(300); const n = await S.page.evaluate(() => window.__mv.length); check('5a five draws nobody tapped for: nothing moves (guard)', n === 0, n); }
    { const a = await q(r => { const f = s => { const b = r.querySelector(s).getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }; return [f('.nvw[data-nv="lists"]'), f('.nvw[data-nv="stats"]')]; }); for (const p of [a[0], a[1], a[0]]) { await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] }); await H.sleep(20); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await H.sleep(40); }
      await H.sleep(700); const r = await q(r => [r.getAnimations().filter(a => a.playState !== 'finished' && !(a.animationName || a.transitionProperty)).length, r.querySelector('.nvw.on').dataset.nv, getComputedStyle(r.querySelector('.body')).transform]); check('5b three words in a row, 60 ms apart: the last one\'s page, nothing left moving, nothing left standing aside', r[0] === 0 && r[1] === 'lists' && r[2] === 'none', r); }
    g.phase = 'live'; await S.open(g, 70 * MIN); await H.until(() => H.has(S.page, '.lkbd .lkbc'), 30000); await H.sleep(2500); c = await cdp(); await hook();
    o = await tap('.lkbd .lkbc:not(.on)'); check('6a in play, another of the three cells: its card comes from its side, alone', !!o.n && Object.keys(o.n).length === 1 && Object.values(o.n)[0] === 1 && /^translateX\(-?12px\) 0.4$/.test(from(o, Object.keys(o.n)[0])), o);
    o = await tap('.body [data-act="risk"][aria-expanded="false"]'); check('6b a fold: only what it opened comes, 6 px from above', !!o.L && o.L.length >= 1 && o.L.length <= 3 && o.L.every(y => y.k.transform === 'translateY(-6px)'), o);
    check('5c transform and opacity alone, nothing longer than 360 ms, nothing that repeats', all.length > 60 && all.every(x => x.p.every(k => /^(transform|opacity|transformOrigin)$/.test(k)) && x.ms + x.d <= 360), [all.length, all.filter(x => !(x.p.every(k => /^(transform|opacity|transformOrigin)$/.test(k)) && x.ms + x.d <= 360)).slice(0, 3)]);
    console.log(say.join('\n')); errs.push(...S.errs);
  } catch (e) { errs.push(e.stack || String(e)); } finally { try { if (S) await S.close(); } catch { /* closed */ } await B.browser.close(); }
  console.log(`\n${checks} checks, ${wrong} wrong`); console.log('errors', JSON.stringify(errs)); process.exit(wrong || errs.length ? 1 : 0);
})();
