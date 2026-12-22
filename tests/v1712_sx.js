// 1.71.2 — the stat explorer in a browser (the critique's findings only a real page shows): the real script on the preview's made-up NBA game
// (tools/preview/harness.js), opened from a pick card on a phone, then on a desktop. Run: node tests/v1712_sx.js   (RP_FILE=<another copy>:
// 1.71.1 gets the marked ones wrong). Ends with "N checks, 0 wrong" and "errors []".
'use strict';
const H = require('../tools/preview/harness.js'), FX = require('../tools/preview/fixtures.js');
const MIN = 60e3, HOUR = 3600e3, T0 = Math.round((Date.now() + 3 * HOUR) / MIN) * MIN;
let checks = 0, wrong = 0; const errs = [];
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${!ok && got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };

async function run(B, device) {
  const g = FX.makeGame({ sport: 'nba', id: device === 'phone' ? 880501 : 880502, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0, deep: true }), D = `(${device})`;
  const S = await H.session(B, { device, games: [g], store: { settings: { apiKey: 'sk-ant-test-stand-in', auto: true, dailyBudget: 30, open: true, deep: false, together: false, learnAuto: false }, exSeen: { agree: Date.now() - 2 * HOUR } } });
  const q = (f, a) => H.inRoot(S.page, f, a), tx = () => q(r => (r.querySelector('[data-view="sx"]') || {}).innerText || '');
  const steady = async (ms = 30000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await tx(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 900; }, ms, 200); };
  const go = async sel => { const ok = await H.click(S.page, sel); await H.sleep(150); await steady(); return ok; };
  try {
    await S.open(g, 0); await H.until(async () => !!S.store[`pred:nba:${g.id}`], 90000); await H.sleep(2500);
    await q(r => { const w = r.querySelector('.wrap'); if (w && w.classList.contains('shut')) r.querySelector('.head').click(); });
    await H.click(S.page, '[data-tab="props"]'); await H.until(() => H.has(S.page, '.sxn'), 20000);
    await go('.sxn');
    check(`${D} a card's name opens his page, its answer said`, await q(r => !!r.querySelector('[data-view="sx"] .sxc') && (!r.querySelector('.sxan') || /of last 10/.test(r.querySelector('.sxan').innerText))));
    // F8 / F25: the answer stays in view as the page scrolls
    const stick = await q(r => { const b = r.querySelector('.body'); b.scrollTop = 620; const a = r.querySelector('.sxan'); if (!a) return null; const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(), el = r.elementFromPoint ? r.elementFromPoint(x.x + 20, x.y + 8) : null; return { top: Math.round(x.top - y.top), seen: !!(el && a.contains(el)), sc: b.scrollTop }; });
    check(`${D} F25: scrolled to the filters, the answer is still at the top of the panel, over what passes under it`, !!stick && stick.sc > 200 && stick.top >= -14 && stick.top <= 12 && stick.seen, stick);
    // F4 / F25: a filter tapped there says itself beside the answer, on screen
    await go('[data-act="sxVenue"][data-v="away"]');
    const chip = await q(r => { const c = r.querySelector('.sxaf button'), b = r.querySelector('.body').getBoundingClientRect(); if (!c) return null; const x = c.getBoundingClientRect(); return { t: c.innerText, on: x.top >= b.top - 2 && x.bottom <= b.bottom }; });
    check(`${D} F4: "Away ×" beside the answer, on screen where the filter was tapped`, !!chip && /Away ×/.test(chip.t) && chip.on, chip);
    await go('.sxaf button'); check(`${D} …and a tap takes it off`, await q(r => !r.querySelector('.sxaf')));
    // F31: the log's edge
    const cut = await q(r => { const t = r.querySelector('.sxlog'); if (!t) return null; t.scrollIntoView({ block: 'start' }); const w = t.getBoundingClientRect(), C = parseFloat(getComputedStyle(t).getPropertyValue('--cut')) || 0, th = [...t.querySelectorAll('thead th')].map(x => x.getBoundingClientRect()), more = t.scrollWidth - t.clientWidth > 4, half = th.find(x => x.left < w.right - 1 && x.right > w.right + 0.5); return { more, cr: t.classList.contains('cr'), C, half: half ? Math.round(w.right - half.left) : 0 }; });
    check(`${D} F31: the log's edge fades while more columns lie past it, and the column it cuts through is hidden whole`, !!cut && (!cut.more || (cut.cr && Math.abs(cut.C - cut.half) <= 2)), cut);
    const end = await q(async r => { const t = r.querySelector('.sxlog'); t.scrollLeft = 1e6; await new Promise(z => setTimeout(z, 200)); return t.classList.contains('cr'); });
    check(`${D} …and no fade at the log's right end`, end === false, end);
    // F29 / F30: the season's bars all fit; the line's number in view
    await q(r => { r.querySelector('.body').scrollTop = 0; });
    await go('[data-act="sxWin"][data-v="szn"]');
    const fit = await q(r => { const c = r.querySelector('.sxcw'), p = r.querySelector('.tpt'), B = c.closest('.sxcr') || c, b = B.getBoundingClientRect(), x = p.getBoundingClientRect(); return { sw: c.scrollWidth, cw: c.clientWidth, bars: c.querySelectorAll('.hit').length, pill: x.right <= b.right + 1 && x.left >= b.left }; });
    check(`${D} F29: the season's ${fit.bars} bars fit the panel, the line's number in view`, fit.bars >= 20 && fit.sw - fit.cw <= 2 && fit.pill, fit);
    const last = await q(r => { const t = [...r.querySelectorAll('.sxcw text')].filter(x => /^\d+\/\d+$/.test(x.textContent)).pop(), c = r.querySelector('.sxcw').getBoundingClientRect(), x = t.getBoundingClientRect(); return { t: t.textContent, over: Math.round((x.right - c.right) * 10) / 10 }; });
    check(`${D} …the newest game's date not cut off by the line's column`, last.over <= 0.5, last);
    await go('[data-act="sxWin"][data-v="l10"]');
    // F12: another stat tapped with the cursor in the line's field
    await q(r => r.querySelector('[data-sxl]').focus()); await H.sleep(150);
    await q(r => r.querySelector('[data-act="sxStat"][data-v="dd"]').click()); await steady();
    check(`${D} F12: with the cursor in the line's field, another stat's row is its own (a double-double: Yes | No, no number left over)`, await q(r => !r.querySelector('[data-sxl]') && /Yes/.test((r.querySelector('[data-act="sxSide"]') || {}).innerText || '')), await q(r => (r.querySelector('[data-sxl]') || {}).value));
    await go('[data-act="sxStat"][data-v="pts"]');
    // F39
    const typed = await q(async r => { const e = r.querySelector('[data-sxl]'), was = e.value; e.focus(); e.value = 'abc'; e.dispatchEvent(new Event('input', { bubbles: true, composed: true })); e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); e.blur(); await new Promise(z => setTimeout(z, 500)); return { was, now: r.querySelector('[data-sxl]').value }; });
    check(`${D} F39: "abc" left in the field: the last good line back`, typed.was === typed.now, typed);
    // F28: the periods behind one button
    await go('[data-act="sxPart"][data-v="open"]'); const pts = await q(r => r.querySelectorAll('.sxpt [data-act="sxPart"]').length); await go('.sxpt [data-act="sxPart"][data-v="q1"]'); await steady(60000);
    check(`${D} F28 / F11: "Full ▾" opens the periods; 1Q's answer and its "10 READ"`, pts >= 5 && /1Q/.test(await q(r => (r.querySelector('.sxan') || {}).innerText || '')) && /10 READ/.test(await tx()), `${pts}`);
    // F36: a game of the log by keyboard
    const key = await q(r => { const b = r.querySelector('.sxlog tbody button'); if (!b) return null; b.focus(); return r.activeElement === b; }); if (key) { await S.page.keyboard.press('Enter'); await H.sleep(400); }
    check(`${D} F36: a game in the log takes the focus and opens with Enter`, key === true && await q(r => !!r.querySelector('.sxst')));
    if (device === 'phone') {
      // F40 / F28: a narrow phone, nothing past the panel's edge
      for (const w of [390, 360, 320]) {
        await (S.page.setViewportSize ? S.page.setViewportSize({ width: w, height: 800 }) : S.page.setViewport({ width: w, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true })); /* (1.72.0: puppeteer's name for it too — the harness takes either browser, and the CI has puppeteer) */ await H.sleep(700); await go('[data-act="sxWin"][data-v="l5"]'); await go('[data-act="sxWin"][data-v="l10"]');
        const o = await q(r => { const b = r.querySelector('.body'), W = b.clientWidth, L = [...r.querySelectorAll('.sxv .sxk > *, .sxv .sxln > *, .sxv .sxan, .sxv .sxst')].filter(e => e.getBoundingClientRect().right > b.getBoundingClientRect().left + W + 0.5).map(e => e.innerText.slice(0, 20)); const T = [...r.querySelectorAll('.sxv .sxk b')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.innerText); return { sw: b.scrollWidth, W, L, T }; });
        check(`${D} F40: at ${w} px nothing runs past the panel's edge and no number is cut`, o.sw <= o.W && !o.L.length && !o.T.length, o);
      }
      const small = await q(r => [...r.querySelectorAll('.sxv button, .sxv input')].filter(e => { const b = e.getBoundingClientRect(); return b.width && !e.closest('.sxlog,.sxmf,.sxex,.exb') && !e.matches('.exb,[data-act="exFold"]') && b.height < 39.5; }).map(e => `${e.innerText || e.value} ${Math.round(e.getBoundingClientRect().height)}`));
      check(`${D} every control still 40 px or taller`, small.length === 0, small.slice(0, 8));
    } else {
      const low = await q(r => [...r.querySelectorAll('.sxv .fc button, .sxv .sw button')].filter(e => e.getBoundingClientRect().height < 23.5).map(e => e.innerText));
      check(`${D} F49: the pills 24 px or taller`, low.length === 0, low.slice(0, 6));
    }
    // F7 / F50: a game's total from the cards, then the other side
    await go('[data-act="sxClose"]'); await H.click(S.page, '[data-tab="team"]'); await H.until(() => H.has(S.page, '.sxm'), 20000);
    const src = await q(r => { const e = [...r.querySelectorAll('.sxm')].find(x => /^Total Points/.test(x.innerText.trim())) || null; if (!e) return null; const t = e.closest('.lbl').innerText.replace(/\s+/g, ' '); e.click(); return t; }); await H.sleep(300); await steady();
    const ln = (/(Over|Under) ([\d.]+)/.exec(src || '') || []);
    const tot = await q(r => ({ v: (r.querySelector('[data-sxl]') || {}).value, h: (r.querySelector('.sxh b') || {}).innerText, l: (r.querySelector('[data-act="sxLens"].on') || {}).innerText }));
    check(`${D} F7: "${src}" opens the home side's Game page at that line`, !!src && tot.v === ln[2] && tot.l === 'Game' && !!tot.h, tot);
    const flip = await go('[data-act="sxFlip"]'); const other = await q(r => ({ v: (r.querySelector('[data-sxl]') || {}).value, h: (r.querySelector('.sxh b') || {}).innerText }));
    check(`${D} F50: one tap to the other side, the line kept`, flip === true && other.v === tot.v && !!other.h && other.h !== tot.h, other);
    // F23: out of the search by its own ‹
    await go('[data-act="sxClose"]'); await go('[data-act="sxOpen"]');
    const bk = await q(r => { const b = r.querySelector('.sxbar [data-act="sxClose"]'); if (!b) return false; b.click(); return true; }); await H.sleep(400);
    check(`${D} F23: the search has its own ‹, back to the panel`, bk && await q(r => !r.querySelector('[data-view="sx"]')));
  } catch (e) { errs.push(`${device}: ${String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')}`); }
  errs.push(...(S.errs || []).map(x => `${device}: ${x}`)); await S.close();
}
/** A player's page open on a game in play, nobody tapping, every kept answer run out (10 minutes made 6 s): his points move, his row and the hollow bar follow,
 *  and not one of the page's own reads (his card, his log, the opponent's season) is asked of Real. */
async function live(B) {
  const g = FX.makeGame({ sport: 'nba', id: 880503, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0, deep: true }), D = '(live, phone)';
  const S = await H.session(B, { device: 'phone', games: [g], speed: [['SX_TTL = 10 * 60e3', 'SX_TTL = 6000']], store: { settings: { apiKey: 'sk-ant-test-stand-in', auto: true, dailyBudget: 30, open: true, deep: false, together: false, learnAuto: false }, exSeen: { agree: Date.now() - 2 * HOUR } } });
  const q = (f, a) => H.inRoot(S.page, f, a), own = [], all = [], OWN = /^\/players\/\d+\/sport\/nba($|\/seasonfeed\?.*limit=200)|^\/teamstretch\//; // (the explorer's own shapes: a card, a log of 200 — a live update the panel makes meanwhile gathers its players' plain /seasonfeed and the sides' feeds, as every reading does)
  try {
    await S.open(g, 0); await H.until(async () => !!S.store[`pred:nba:${g.id}`], 90000); await H.sleep(1500);
    g.phase = 'live'; S.stall = true; await S.open(g, 3 * HOUR + 70 * MIN); await H.until(async () => /LIVE/.test(await H.text(S.page)), 40000); await H.sleep(3000);
    await q(r => { const w = r.querySelector('.wrap'); if (w && w.classList.contains('shut')) r.querySelector('.head').click(); });
    await H.click(S.page, '[data-tab="props"]'); await H.until(() => H.has(S.page, '.sxn'), 20000); await H.click(S.page, '.sxn');
    const now = () => q(r => { const t = (r.querySelector('.sxrd') || {}).innerText || '', b = [...r.querySelectorAll('.sxcw .v')].pop(); return { t: (/Tonight: ([\d.]+) so far/.exec(t.replace(/\s+/g, ' ')) || [])[1] || null, bar: b ? b.textContent : null, bw: !!r.querySelector('.bw'), len: ((r.querySelector('[data-view="sx"]') || {}).innerText || '').length }; });
    await H.until(async () => { const x = await now(); return x && x.t != null && x.bw; }, 40000); const a = await now();
    check(`${D} F19: his number tonight, in words and as the hollow bar`, !!a.t && a.bar === a.t && a.bw, a);
    await H.sleep(9000); // (every answer the page kept has run out)
    S.page.on('request', r => { const p = r.url().replace('https://web.realapp.com', ''); if (r.method() !== 'GET' || p === r.url()) return; all.push(p); if (OWN.test(p)) own.push(p); });
    const el0 = await q(r => { const e = r.querySelector('[data-sxp="lg"]'); if (!e) return false; e.__same = 1; r.querySelector('.body').scrollTop = 120; return true; });
    g.live.a += 24; g.live.h += 27; await H.until(async () => { const x = await now(); return x && x.t !== a.t; }, 60000); await H.sleep(2500); const b = await now();
    check(`${D} R2: his points moved with nobody tapping: the row and the bar follow`, b.t !== a.t && b.bar === b.t && b.len > a.len * 0.9, { a, b });
    check(`${D} R2: …and the page asked Real nothing, stood where it was, its log the very same one`, own.length === 0 && el0 && await q(r => r.querySelector('[data-sxp="lg"]').__same === 1 && r.querySelector('.body').scrollTop === 120), { own: own.slice(0, 5), all: all.slice(0, 20) });
    await H.click(S.page, '[data-act="sxVenue"][data-v="home"]'); await H.until(async () => own.length > 0, 8000);
    check(`${D} …a tap reads again what has run out`, own.length > 0, own.length);
  } catch (e) { errs.push(`live: ${String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')}`); }
  errs.push(...(S.errs || []).map(x => `live: ${x}`)); await S.close();
}
(async () => {
  let B = null; try { B = await H.launch(); } catch (e) { console.log(e.message); console.log('0 checks, 1 wrong'); console.log('errors ["no browser"]'); process.exitCode = 1; return; }
  await Promise.all([run(B, 'phone'), run(B, 'desktop'), live(B)]); await B.browser.close();
  console.log(`${checks} checks, ${wrong} wrong`); console.log('errors ' + JSON.stringify(errs)); if (wrong || errs.length) process.exitCode = 1;
})();
