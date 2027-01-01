// 1.71.2 — the stat explorer in a browser (the critique's findings only a real page shows): the real script on the preview's made-up NBA game
// (tools/preview/harness.js), opened from a pick card on a phone, then on a desktop. Run: node tests/v1712_sx.js   (RP_FILE=<another copy>:
// 1.71.1 gets the marked ones wrong). Ends with "N checks, 0 wrong" and "errors []".
// (1.71.3: the filters and the periods are lists now — picked here as a person's tap leaves them, by their change —; and what only a browser
// shows of the new page: no two labels of a chart touching in the font really used, every chart as wide as its card, the page redrawn to a
// phone turned, and the list or the button last used still holding the focus.)
// (1.72.0: a period split by the clock — its row on one line of a 360 px phone, a tap on it that asks Real nothing and keeps the focus —, and in play
// the number a player is on track for, moving by itself. 1.71.3's page gets those wrong.)
'use strict';
process.env.PV_GAME = '1'; // (1.98.0: the script with its game view, as this was written for)
const H = require('../tools/preview/harness.js'), FX = require('../tools/preview/fixtures.js');
const MIN = 60e3, HOUR = 3600e3, T0 = Math.round((Date.now() + 3 * HOUR) / MIN) * MIN;
let checks = 0, wrong = 0; const errs = [];
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${!ok && got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };

async function run(B, device) {
  const g = FX.makeGame({ sport: 'nba', id: device === 'phone' ? 880501 : 880502, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0, deep: true }), D = `(${device})`;
  const S = await H.session(B, { device, games: [g], store: { settings: { apiKey: 'sk-ant-test-stand-in', auto: true, dailyBudget: 30, open: true, deep: false, together: false, learnAuto: false }, exSeen: { agree: Date.now() - 2 * HOUR } } });
  const size = v => (S.page.setViewportSize ? S.page.setViewportSize(v) : S.page.setViewport({ ...v, deviceScaleFactor: 2, isMobile: true, hasTouch: true })); // (1.79.0: puppeteer's name for it too — the harness takes either browser, and the CI has puppeteer)
  const q = (f, a) => H.inRoot(S.page, f, a), tx = () => q(r => (r.querySelector('[data-view="sx"]') || {}).innerText || '');
  const steady = async (ms = 30000) => { let last = null, since = Date.now(); await H.until(async () => { const t = await tx(); if (t !== last) { last = t; since = Date.now(); } return !!t && Date.now() - since > 900; }, ms, 200); };
  const go = async sel => { const ok = await H.click(S.page, sel); await H.sleep(150); await steady(); return ok; };
  const pick = async (k, v) => { const ok = await q((r, [k, v]) => { const e = r.querySelector(`select[data-sxf="${k}"]`); if (!e || ![...e.options].some(o => o.value === v)) return false; e.focus(); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); return true; }, [k, v]); await H.sleep(150); await steady(60000); return ok; };
  /** The labels of every chart that touch or overlap, in the font the page really used; and any chart narrower or wider than its place. */
  const touch = () => q(r => { const bad = []; for (const c of r.querySelectorAll('.sxv .sxcw svg')) for (const s of ['.v', '.op', 'text:not([class]),text[class=""],text.on:not(.op),text.po']) { const L = [...c.querySelectorAll(s)].filter(t => !/^@$/.test(t.textContent)).map(t => ({ t: t.textContent, b: t.getBoundingClientRect() })).sort((a, b) => a.b.left - b.b.left); L.forEach((x, i) => { if (i && x.b.left - L[i - 1].b.right < 1.5 && Math.abs(x.b.top - L[i - 1].b.top) < 10) bad.push(`${L[i - 1].t}|${x.t} ${Math.round((x.b.left - L[i - 1].b.right) * 10) / 10}`); }); } for (const c of r.querySelectorAll('.sxv .sxcr:not(.sxld)')) { const p = c.parentElement.getBoundingClientRect(), x = c.getBoundingClientRect(), w = [...c.children].reduce((a, e) => a + e.getBoundingClientRect().width, 0); if (Math.abs(w - x.width) > 1.5 || x.right > p.right + 1) bad.push(`a chart ${Math.round(w)} in ${Math.round(x.width)}`); } return bad; });
  try {
    await S.open(g, 0); await H.until(async () => !!S.store[`pred:nba:${g.id}`], 90000); await H.sleep(2500);
    await q(r => { const w = r.querySelector('.wrap'); if (w && w.classList.contains('shut')) r.querySelector('.head').click(); });
    await H.click(S.page, '[data-tab="props"]'); await H.until(() => H.has(S.page, '.sxn'), 20000);
    await go('.sxn');
    check(`${D} a card's name opens his page, its answer said`, await q(r => !!r.querySelector('[data-view="sx"] .sxc') && (!r.querySelector('.sxan') || /of\slast\s10/.test(r.querySelector('.sxan').innerText))));
    // (1.71.3's second review, 30) a phone's first screen, 844 px tall: every bar of the card's page whole on it (its foot was under 800, beside a 49 px strip)
    if (device === 'phone') { await size({ width: 390, height: 844 }); await H.sleep(700); await steady(); const f = await q(r => { r.querySelector('.body').scrollTop = 0; const b = [...r.querySelectorAll('[data-sxp="ch"] .sxcw rect')].filter(x => /^b[oupng]\b/.test(x.getAttribute('class'))).map(x => x.getBoundingClientRect()), l = r.querySelector('[data-sxp="ch"] .sxcw').getBoundingClientRect(); return { n: b.length, top: Math.round(Math.min(...b.map(x => x.top))), foot: Math.round(Math.max(...b.map(x => x.bottom))), end: Math.round(l.bottom) }; });
      check(`${D} (1.71.3, its review 30) all ten bars, their dates and opponents on a phone's first screen (1.84.5, moved: the insight card stands under the projection strip, 66 px; the bars give way to it — sxFold — and the dates and opponents are still whole on it, with 4 px to spare at 844, 90 at the owner's 932; the strip of 1.83.4 had already taken 12 of the 50 px there were)`, f.n === 10 && f.foot <= 806 && f.end <= 842, f); }
    // F8 / F25: the answer stays in view as the page scrolls
    const stick = await q(async r => { const b = r.querySelector('.body'); b.scrollTop = 620; await new Promise(z => setTimeout(z, 300)); /* (1.86.1: the strip comes in once the page has moved, not in the same breath) */ const a = r.querySelector('[data-sxp="ab"]>div'); if (!a) return null; const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(), el = r.elementFromPoint ? r.elementFromPoint(x.x + 20, x.y + 8) : null; return { top: Math.round(x.top - y.top), seen: !!(el && a.contains(el)), sc: b.scrollTop }; });
    check(`${D} F25: scrolled to the filters, the answer is still at the top (1.74.0, #51: in one line) of the panel, over what passes under it`, !!stick && stick.sc > 200 && stick.top >= -14 && stick.top <= 12 && stick.seen, stick);
    // F4 / F25: a filter tapped there says itself beside the answer, on screen
    const had = await pick('venue', 'away');
    const chip = await q(r => { const c = r.querySelector('.sxaf button'), b = r.querySelector('.body').getBoundingClientRect(); if (!c) return null; const x = c.getBoundingClientRect(); return { t: c.innerText, on: x.top >= b.top - 2 && x.bottom <= b.bottom }; });
    check(`${D} F4: "Away ×" beside the answer, on screen where the filter was picked`, had && !!chip && /Away ×/.test(chip.t) && chip.on, chip);
    check(`${D} (1.71.3) the list just used keeps the focus as the page is drawn again`, await q(r => !!r.activeElement && r.activeElement.matches('select[data-sxf="venue"]') && r.activeElement.value === 'away'), await q(r => (r.activeElement || {}).outerHTML?.slice(0, 80)));
    await go('.sxaf button'); check(`${D} …and a tap takes it off`, await q(r => !r.querySelector('.sxaf')));
    // (1.77.0, its review 1) the star, tapped in the page: it says "Saved" at once, and "Save" again on a second tap (the page wasn't drawn again: a second tap let go what had just been kept, with the button saying "Save" all along)
    // (1.83.6, moved: the mark is a bookmark that opens a box first: the page with no side, and "Remove" in the same box)
    { const say = () => q(r => { const b = r.querySelector('.sxsv'); return b ? `${b.innerText.trim()} ${b.getAttribute('aria-pressed')}` : ''; }), a = await say(); await H.click(S.page, '.sxsv'); await H.sleep(400); await H.click(S.page, '[data-act="sxSvP"][data-v=""]'); await H.sleep(700); const b = await say(), n = (S.store.sxSaved || []).length; await H.click(S.page, '.sxsv'); await H.sleep(400); await H.click(S.page, '[data-act="sxSvR"]'); await H.sleep(700); const c = await say();
      check(`${D} (1.77.0, its review) the star says what a tap did: Save, Saved, Save`, a === 'Save false' && b === 'Saved true' && c === 'Save false' && n === 1 && !(S.store.sxSaved || []).length, [a, b, c, n]); }
    { const bad = await touch(); check(`${D} (1.71.3, F41) no two labels of a chart touch, each chart as wide as its card`, !bad.length, bad.slice(0, 6)); }
    // (1.71.3, F43 / F45) a press keeps its place: the focus on the side just pressed, the answer said once to a screen reader
    { const s = await q(r => { const b = r.querySelector('[data-act="sxSide"][data-v="u"]'), o = b && b.getAttribute('aria-pressed') === 'true' ? r.querySelector('[data-act="sxSide"][data-v="o"]') : b; o.focus(); o.click(); return o.dataset.v; }); await H.sleep(250); await steady();
      const f = await q(r => { const a = r.activeElement, l = r.querySelector('.sxlv'), n = r.querySelector('.sxan'); return { v: a && a.dataset.act === 'sxSide' ? a.dataset.v : a && a.outerHTML.slice(0, 60), say: l && l.textContent, an: n && n.innerText }; }), z = x => String(x || '').replace(/\s+/g, ' ').trim();
      check(`${D} (1.71.3, F43) the side just pressed keeps the focus; F45: its answer said in the live region`, f.v === s && !!z(f.say) && z(f.say).startsWith(z(f.an)), f); }
    // (1.71.3, F44) a list reached by keyboard while it stands under the answer: brought out from under it
    { const o = await q(async r => { const b = r.querySelector('.body'), s = r.querySelector('select[data-sxf="venue"]'), an = () => Math.max(...['an', 'ab'].map(k => r.querySelector(`[data-sxp="${k}"]`).getBoundingClientRect().bottom)) /* (1.74.0, #51: the one line that stays on top) */; if (!s) return null; r.querySelector('[data-act="sxWin"]').focus({ preventScroll: true }); b.scrollTop = 0; for (let i = 0; i < 120 && s.getBoundingClientRect().top - an() > -24; i++) b.scrollTop += 8; await new Promise(z => setTimeout(z, 60)); const was = s.getBoundingClientRect().top - an(); s.focus(); await new Promise(z => setTimeout(z, 400)); return { was: Math.round(was), now: Math.round(s.getBoundingClientRect().top - an()) }; });
      check(`${D} (1.71.3, F44) a list focused under the answer comes out from under it`, !!o && o.was < 0 && o.now >= 0, o); await q(r => { r.querySelector('.body').scrollTop = 0; }); }
    // (1.71.3, F42) ‹ is ‹'s to its very edge
    { const e = await q(r => { const b = r.querySelector('.sxh .sxbk').getBoundingClientRect(), n = r.querySelector('.sxh b').getBoundingClientRect(), el = r.elementFromPoint(b.right - 1, b.top + b.height / 2); return { mine: !!(el && el.closest('.sxbk')), gap: Math.round(n.left - b.right), w: Math.round(b.width), h: Math.round(b.height) }; });
      check(`${D} (1.71.3, F40 / F42) ‹ is 28 px or more each way and nothing lies over it`, e.mine && e.gap >= 4 && e.w >= 28 && e.h >= 28, e); }
    // F31: the log's edge
    const cut = await q(r => { const t = r.querySelector('.sxlog'); if (!t) return null; t.scrollIntoView({ block: 'start' }); const w = t.getBoundingClientRect(), C = parseFloat(getComputedStyle(t).getPropertyValue('--cut')) || 0, th = [...t.querySelectorAll('thead th')].map(x => x.getBoundingClientRect()), more = t.scrollWidth - t.clientWidth > 4, half = th.find(x => x.left < w.right - 1 && x.right > w.right + 0.5); return { more, cr: t.classList.contains('cr'), C, half: half ? Math.round(w.right - half.left) : 0 }; });
    check(`${D} F31: the log's edge fades while more columns lie past it, and the column it cuts through is hidden whole`, !!cut && (!cut.more || (cut.cr && Math.abs(cut.C - cut.half) <= 2)), cut);
    check(`${D} (1.71.3, F49) …and no blank strip stands where the cut one was`, !!cut && cut.C <= 6, cut);
    const end = await q(async r => { const t = r.querySelector('.sxlog'); t.scrollLeft = 1e6; await new Promise(z => setTimeout(z, 200)); return t.classList.contains('cr'); });
    check(`${D} …and no fade at the log's right end`, end === false, end);
    // (its review 12) a row of the log tapped while it is scrolled sideways: the columns stay where they were
    { const o = await q(async r => { const t = r.querySelector('.sxlog'); t.scrollIntoView({ block: 'center' }); t.scrollLeft = 90; await new Promise(z => setTimeout(z, 100)); const was = t.scrollLeft; r.querySelector('.sxlog tbody tr:nth-child(3) button').click(); await new Promise(z => setTimeout(z, 500)); const n = r.querySelector('.sxlog'); return { was, now: n.scrollLeft, on: !!n.querySelector('tr.on') }; });
      check(`${D} (1.71.3, its review 12) a log row tapped: its columns stay scrolled where they were`, !!o && o.on && (o.was < 4 || Math.abs(o.now - o.was) <= 1), o); await q(r => { const b = r.querySelector('.sxst [data-act="sxBar"]'); if (b) b.click(); }); await steady(); }
    // F29 / F30: the season's bars all fit; the line's number in view
    await q(r => { r.querySelector('.body').scrollTop = 0; });
    await go('[data-act="sxWin"][data-v="szn"]');
    const fit = await q(r => { const c = r.querySelector('.sxcw'), p = r.querySelector('.tpt'), B = c.closest('.sxcr') || c, b = B.getBoundingClientRect(), x = p.getBoundingClientRect(); return { sw: c.scrollWidth, cw: c.clientWidth, sl: Math.round(c.scrollLeft), bars: c.querySelectorAll('.hit:not([data-g="~"])').length, nums: [...c.querySelectorAll('text.v:not(.pn)')].filter(e => e.getBoundingClientRect().height >= 11).length, pill: x.right <= b.right + 1 && x.left >= b.left }; });
    // (1.84.2; the owner, Dec 24 2026: "i know on pickfinder they hide the numbers when using l20 but we arent going to do that show all numbers": the season's bars were narrowed to the panel, their numbers left out; now each has its number and room for it, the chart opened at its newest end)
    check(`${D} F29: the season's ${fit.bars} bars each with its number, the chart at its newest end, the line's number in view`, fit.bars >= 20 && fit.nums === fit.bars && fit.sw - fit.cw - fit.sl <= 2 && fit.pill, fit);
    { const bad = await touch(); check(`${D} (1.71.3, F41) …nor two labels of the season's bars`, !bad.length, bad.slice(0, 6)); }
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
    // (its review 11) a line typed and another stat tapped within its 300 ms: the wait dropped, the new stat's own line kept
    { const o = await q(async r => { const v = () => (r.querySelector('[data-sxl]') || {}).value, e = r.querySelector('[data-sxl]'), was = e.value; e.focus(); e.value = '44.5'; e.dispatchEvent(new Event('input', { bubbles: true, composed: true })); await new Promise(z => setTimeout(z, 60)); r.querySelector('[data-act="sxStat"][data-v="reb"]').click(); await new Promise(z => setTimeout(z, 90)); const at = v(); await new Promise(z => setTimeout(z, 700)); return { was, at, then: v(), st: (r.querySelector('[data-act="sxStat"].on') || {}).innerText }; });
      check(`${D} (1.71.3, its review 11) a typed line is never put on the stat tapped after it`, /REB/.test(o.st || '') && o.then !== '44.5' && o.then === o.at, o); await go('[data-act="sxStat"][data-v="pts"]'); }
    // (its last check) a line typed with the keys, then a window's tile pressed at once with a real press: the line is read and the tap counts too (the draw between the press and its lift had written the tile anew)
    { const at = s => q((r, s) => { const e = r.querySelector(s); e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, s); await at('[data-act="sxWin"][data-v="l5"]'); const f = await q(r => { const e = r.querySelector('[data-sxl]'), was = e.value; e.focus(); e.select(); return was; });
      await S.page.keyboard.type('22.5'); const [x, y] = await at('[data-act="sxWin"][data-v="l5"]'); await S.page.mouse.move(x, y); await S.page.mouse.down(); await H.sleep(90); await S.page.mouse.up(); await H.sleep(500);
      const o = await q(r => ({ v: (r.querySelector('[data-sxl]') || {}).value, on: ((r.querySelector('[data-act="sxWin"].on') || {}).dataset || {}).v })); check(`${D} (1.71.3, its last check) a window pressed right after a line was typed: both are taken`, o.v === '22.5' && o.on === 'l5', o);
      await go('[data-act="sxWin"][data-v="l10"]'); await q((r, v) => { const e = r.querySelector('[data-sxl]'); e.focus(); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true, composed: true })); e.blur(); }, f); await steady(); }
    // F28: the periods behind one button
    const pts = await q(r => { const e = r.querySelector('select[data-sxf="part"]'); return e ? e.options.length : 0; }); await pick('part', 'q1');
    // (1.73.0, #2: his points by quarter are one read of the whole season now — 22 games; it was the newest 10, "10 READ")
    check(`${D} F28 / F11: the Period list; 1Q's answer over his whole season, no "10 READ"`, pts >= 5 && /1Q/.test(await q(r => (r.querySelector('.sxan') || {}).innerText || '')) && !/10 READ/.test(await tx()) && /\b(?:SZN|BOTH)\b/.test(await tx()) /* (1.90.0: under 25 games this season, both seasons by itself) */, `${pts}`);
    // F36: a game of the log by keyboard
    const key = await q(r => { const b = r.querySelector('.sxlog tbody button'); if (!b) return null; b.focus(); return r.activeElement === b; }); if (key) { await S.page.keyboard.press('Enter'); await H.sleep(400); }
    check(`${D} F36: a game in the log takes the focus and opens with Enter`, key === true && await q(r => !!r.querySelector('.sxst,.sxdt'))); // (1.74.0, #44: on a phone under its own row)
    // (1.72.0) the quarter by its clock: the row under the filters, a tap on it answered from the plays already read
    { await S.page.evaluate(() => 1); const asked = [], on = r => { if (/\/games\/\d+\/sport\/nba\/feed\?/.test(r.url())) return; /* (1.93.0: the page reads its games' plays back to the season's start by itself, once each: v273_by_itself_unit) */ if (/^https:\/\/web\.realapp\.com\/(?!livefeed\/all\/feed$)/.test(r.url())) /* (1.84.2: but the stand-in page's own feed read, every 45 s: never the panel's) */ asked.push(r.url().replace('https://web.realapp.com', '')); };
      const full = await q(r => ({ row: [...r.querySelectorAll('.sxck button')].map(b => b.innerText.trim().replace(/\s+/g, ' ')).join(' | '), an: (r.querySelector('.sxan') || {}).innerText, ln: (r.querySelector('[data-sxl]') || {}).value, }));
      S.page.on('request', on); const did = await q(r => { const b = r.querySelector('.sxck [data-v="l"]'); if (!b) return false; b.focus(); b.click(); return true; }); await H.sleep(300); await steady();
      const l = await q(r => { const a = r.activeElement, z = r.querySelector('.sxan'); return { an: z && z.innerText.replace(/\s+/g, ' '), f: a && a.dataset.act === 'sxCw' ? a.dataset.v : a && a.outerHTML.slice(0, 80), ln: (r.querySelector('[data-sxl]') || {}).value, bars: r.querySelectorAll('[data-sxp="ch"] .sxcw .hit:not([data-g="~"])').length /* (1.84.11, moved: tonight's places are tapped too) */ }; });
      check(`${D} (1.72.0; 1.74.0: each stretch's average and share in its own cell, no "Last 2m" beside them — it is the last with 2 minutes picked) "Full 1Q | First 6m | Last 6m" under the filters`, /^Full 1Q [\d.]+ \| First 6m [\d.]+ · \d+% \| Last 6m [\d.]+ · \d+%$/.test(full.row), full);
      check(`${D} (1.72.0) Last 6m tapped: the answer says it, ten games on the chart, the button keeps the focus`, did && /last 6m of 1Q: \d+ of last 10/.test(l.an || '') && l.f === 'l' && l.bars === 10, l);
      await q(r => r.querySelector('.sxck [data-v="full"]')?.click()); await H.sleep(300); await steady(); S.page.off('request', on);
      check(`${D} (1.72.0) …and Full brings the quarter's own line back; Real was asked nothing for any of it`, did && !asked.length && await q((r, v) => r.querySelector('[data-sxl]').value === v, full.ln), { asked: asked.slice(0, 5), ln: full.ln });
      // (1.74.0; the owner, Dec 23 2026: "also first xm last xm") X from the row's own list: the same list on the page after it, nothing asked of Real; then the game's last 5 minutes from the Period list
      S.page.on('request', on); const m3 = await q(r => { const e = r.querySelector('select[data-sxf="mn"]'); if (!e) return false; e.__was = 1; e.focus(); e.value = '3'; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); return true; }); await H.sleep(300); await steady();
      const x3 = await q(r => { const e = r.querySelector('select[data-sxf="mn"]'); return { same: !!(e && e.__was), foc: r.activeElement === e, row: [...r.querySelectorAll('.sxck button')].map(b => b.innerText.trim().split(/\s*\n/)[0]).join(' | '), an: (r.querySelector('.sxan') || {}).innerText }; }); S.page.off('request', on);
      check(`${D} (1.74.0) 3 minutes picked: "First 3m | Mid 6m | Last 3m", the list the same one and still in the focus, Real asked nothing`, m3 && x3.same && x3.foc && x3.row === 'Full 1Q | First 3m | Mid 6m | Last 3m' && !asked.length, { ...x3, asked });
      await pick('part', 'g:l'); const g5 = await q(r => ({ an: (r.querySelector('.sxan') || {}).innerText.replace(/\s+/g, ' '), per: r.querySelector('.sxsl[data-sxq="part"] b').textContent })); check(`${D} (1.74.0) "Last 5 min of the game" in the Period list: one pick, the answer says it`, /last 5m of the game: \d+ of last \d+/.test(g5.an) && g5.per === 'Last 5m', g5); }
    if (device === 'phone') {
      // F40 / F28: a narrow phone, nothing past the panel's edge
      for (const w of [390, 360, 320]) {
        await size({ width: w, height: 800 }); await H.sleep(700); await go('[data-act="sxWin"][data-v="l5"]'); await go('[data-act="sxWin"][data-v="l10"]');
        const o = await q(r => { const b = r.querySelector('.body'), W = b.clientWidth, L = [...r.querySelectorAll('.sxv .sxk > *, .sxv .sxln > *, .sxv .sxan, .sxv .sxst, .sxv .sxsl, .sxv .sxpj > *, .sxv .sxft > *, .sxv .sxmt table')].filter(e => e.getBoundingClientRect().right > b.getBoundingClientRect().left + W + 0.5).map(e => e.innerText.slice(0, 20)); const T = [...r.querySelectorAll('.sxv .sxk b, .sxv .sxk em, .sxv .sxk i, .sxv .sxsl > b, .sxv .sxsl > span')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.innerText); return { sw: b.scrollWidth, W, L, T }; });
        check(`${D} F40: at ${w} px nothing runs past the panel's edge and no number is cut`, o.sw <= o.W && !o.L.length && !o.T.length, o);
        const bad = await touch(); check(`${D} (1.71.3, F41) at ${w} px, the charts redrawn to it: no two labels touch`, !bad.length, bad.slice(0, 6));
        for (const [part, tap] of [['q1', 'f'], ['g:l', '']]) { // (1.74.0: a quarter with 3 minutes at each end, the game with 5 — four cells each)
          await pick('part', part); if (tap) await go(`.sxck [data-v="${tap}"]`);
          const ck = await q(r => { const W = r.querySelector('.body').getBoundingClientRect(), e = r.querySelector('.sxck'), P = r.querySelector('.sxsl[data-sxq="part"] b'), M = r.querySelector('.sxmn'); if (!e || !M) return { no: 1 }; const L = [...e.querySelectorAll('button')].map(b => { const x = b.getBoundingClientRect(), t = [...b.children].map(c => { const g = document.createRange(); g.selectNodeContents(c); return g.getBoundingClientRect(); }), hi = Math.max(...t.map(y => y.width)); return { t: b.innerText, top: Math.round(x.top), h: x.height, cut: hi > x.width + 0.5 || x.right > W.right || x.left < W.left, w: [Math.round(hi), Math.round(x.width)] }; }); return { n: L.length, sc: e.scrollWidth - e.clientWidth, row: new Set(L.map(x => x.top)).size, h: Math.min(...L.map(x => x.h), M.getBoundingClientRect().height), cut: L.filter(x => x.cut).map(x => x.t), per: P.scrollWidth - P.clientWidth, w: L.map(x => x.w.join('/')).join(' ') }; });
          check(`${D} (1.72.0; 1.74.0) at ${w} px the row of stretches (${part}): four on one line, 40 px tall, no word cut, no scroll, "Last 5m" whole in the Period control`, ck.n === 4 && ck.sc <= 0 && ck.row === 1 && ck.h >= 39.5 && !ck.cut.length && ck.per <= 0, ck); }
      }
      const small = await q(r => [...r.querySelectorAll('.sxv button, .sxv input, .sxv select')].filter(e => { const b = e.getBoundingClientRect(); return b.width && !e.closest('.sxlog,.sxmf,.sxex,.exb') && !e.matches('.exb,[data-act="exFold"]') && b.height < 39.5; }).filter(e => { e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, hit = d => { const t = r.elementFromPoint(x, y + d); return !!t && (t === e || e.contains(t)); }; return !(hit(-19.5) && hit(19.5)); }) /* (what a finger meets counts: a link in a line of small print keeps its line's height, its 40 px drawn past it — "‹ Over 9.5 REB · 79%", 17 px high, 41 to a finger) */.map(e => `${e.innerText || e.value} ${Math.round(e.getBoundingClientRect().height)}`));
      check(`${D} every control still 40 px or taller`, small.length === 0, small.slice(0, 8));
      const folds = await q(r => [...r.querySelectorAll('.sxv .sxex .exb, .sxv .sxmf .exb')].map(e => `${e.innerText.trim().slice(0, 24)} ${Math.round(e.getBoundingClientRect().height)}`));
      check(`${D} (1.71.3, F22) …"What these mean" and the matchup's fold too`, folds.length >= 1 && folds.every(x => +x.split(' ').pop() >= 40) /* (1.93.0: the matchup's rows stand whole, no fold) */, folds);
    } else {
      const low = await q(r => [...r.querySelectorAll('.sxv .fc button, .sxv .sw button')].filter(e => e.getBoundingClientRect().height < 23.5).map(e => e.innerText));
      check(`${D} F49: the pills 24 px or taller`, low.length === 0, low.slice(0, 6));
    }
    // F7 / F50: a game's total from the cards, then the other side
    await go('[data-act="sxClose"]'); await H.click(S.page, '[data-tab="team"]'); await H.until(() => H.has(S.page, '.sxm'), 20000);
    const src = await q(r => { const e = [...r.querySelectorAll('.sxm')].find(x => /^Total Points/.test(x.innerText.trim())) || null; if (!e) return null; const t = e.closest('.lbl').innerText.replace(/\s+/g, ' '); e.click(); return t; }); await H.sleep(300); await steady();
    const ln = (/(Over|Under) ([\d.]+)/.exec(src || '') || []);
    const tot = await q(r => ({ v: (r.querySelector('[data-sxl]') || {}).value, h: (r.querySelector('.sxh b') || {}).innerText, l: (r.querySelector('[data-act="sxScope"].on') || { dataset: {} }).dataset.v }));
    check(`${D} F7: "${src}" opens the home side's Game page at that line`, !!src && tot.v === ln[2] && tot.l === 'both' /* (1.78.0: the switch's third part, "Game" before) */ && !!tot.h, tot);
    const flip = await go('[data-act="sxFlip"]'); const other = await q(r => ({ v: (r.querySelector('[data-sxl]') || {}).value, h: (r.querySelector('.sxh b') || {}).innerText }));
    check(`${D} F50: one tap to the other side, the line kept`, flip === true && other.v === tot.v && !!other.h && other.h !== tot.h, other);
    // F23: out of the search by its own ‹ (1.73.0, #42: after "See …" one ‹ is the first side again, the next the panel)
    await go('[data-act="sxClose"]'); const one = await q(r => (r.querySelector('.sxh b') || {}).innerText); check(`${D} #42: ‹ after the other side is the first side, as it was`, one === tot.h, one);
    await H.click(S.page, '[data-act="sxClose"]'); await H.sleep(400); await go('[data-act="sxOpen"]'); await q(r => { const f = r.querySelector('[data-sx]'); f.focus(); f.click(); f.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true })); }); await H.until(() => H.has(S.page, '[data-fp="you"] [data-act="sxPick"][title*="last open"]'), 5000); await go('[data-fp="you"] [data-act="sxPick"][title*="last open"]'); const again = await q(r => (r.querySelector('.sxh b') || {}).innerText); await go('.sxh [data-act="sxClose"]'); // (1.74.0, #30: the page as it was left, ‹ from it the search; 1.83.8: Stats lands on its first page, and that page is the search field's first row, "last open"; since the page under the field has its sections, it is a face under "Yours", its title saying "last open")
    const bk = await q(r => { const b = r.querySelector('.sxbar [data-act="sxClose"]'); if (!b) return false; b.click(); return true; }); await H.sleep(400);
    check(`${D} F23: the search has its own ‹, back to the panel; #30: the page he left is one tap under the field`, again === tot.h && bk && await q(r => !r.querySelector('[data-view="sx"]')), { again, bk });
  } catch (e) { errs.push(`${device}: ${String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')}`); }
  errs.push(...(S.errs || []).map(x => `${device}: ${x}`)); await S.close();
}
/** A player's page open on a game in play, nobody tapping, every kept answer run out (10 minutes made 6 s): his points move, his row and the hollow bar follow,
 *  and not one of the page's own reads (his card, his log, the opponent's season) is asked of Real. */
async function live(B) {
  const g = FX.makeGame({ sport: 'nba', id: 880503, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0, deep: true }), D = '(live, phone)';
  const S = await H.session(B, { device: 'phone', games: [g], speed: [['SX_TTL = 10 * 60e3', 'SX_TTL = 6000']], store: { settings: { apiKey: 'sk-ant-test-stand-in', auto: true, dailyBudget: 30, open: true, deep: false, together: false, learnAuto: false }, exSeen: { agree: Date.now() - 2 * HOUR } } });
  const q = (f, a) => H.inRoot(S.page, f, a), own = [], all = [], OWN = /^\/players\/\d+\/sport\/nba($|\/seasonfeed\?.*limit=200)|^\/teamstretch\/\d+\/feed/; // (the explorer's own shapes, a side's /teamstretch feed too — its /stats is a reading's (collect), never the explorer's: a card, a log of 200 — a live update the panel makes meanwhile gathers its players' plain /seasonfeed and the sides' feeds, as every reading does)
  try {
    await S.open(g, 0); await H.until(async () => !!S.store[`pred:nba:${g.id}`], 90000); await H.sleep(1500);
    g.phase = 'live'; S.stall = true; await S.open(g, 3 * HOUR + 70 * MIN); await H.until(async () => /LIVE/.test(await H.text(S.page)), 40000); await H.sleep(3000);
    await q(r => { const w = r.querySelector('.wrap'); if (w && w.classList.contains('shut')) r.querySelector('.head').click(); });
    await H.click(S.page, '[data-tab="props"]'); await H.until(() => H.has(S.page, '.sxn'), 20000); await H.click(S.page, '.sxn');
    const now = () => q(r => { const t = (r.querySelector('.sxpj') || {}).innerText || '' /* (1.83.4, moved: the strip — now is its big number, on track, beside what it "had") */, big = r.querySelector('.sxpj .p2:not(.old) > b'), b = [...r.querySelectorAll('[data-sxp="ch"] .sxcw .v:not(.pn)')].pop() /* (1.84.11, moved: the projected bar beside it has its own number) */; /* (1.71.3: the supporting stats' chart stands under it) */ return { t: /* (1.86.1: "19 points so far", in words) */ (/Tonight: ([\d.]+)(?: PTS| points)? so far/.exec(t.replace(/\s+/g, ' ')) || [])[1] || null, bar: b ? b.textContent : null, bw: !!r.querySelector('.bw'), tr: /on track now|\bhad [\d.]/.test(t) && big ? big.textContent : null, pj: (r.querySelector('.sxcw .v.pn') /* (1.84.11, moved: it stands on its bar) */ || {}).textContent || null, len: ((r.querySelector('[data-view="sx"]') || {}).innerText || '').length }; });
    await H.until(async () => { const x = await now(); return x && x.t != null && x.bw; }, 40000); const a = await now();
    check(`${D} F19: his number tonight, in words and as the hollow bar`, !!a.t && a.bar === a.t && a.bw, a);
    { const o = await q(async r => { const X = s => [...r.querySelectorAll(`[data-sxp="${s}"] .sxcw .hit:not([data-g="~"])`)].map(e => { const b = e.getBoundingClientRect(); return [e.dataset.g, Math.round(b.left), Math.round(b.width)].join(); }), one = () => { const a = X('ch'), b = X('su'); return { n: a.length, same: a.length > 0 && a.join() === b.join(), a: a.slice(-1)[0], b: b.slice(-1)[0] }; }, L = [one()]; r.querySelector('[data-act="sxWin"][data-v="szn"]').click(); await new Promise(z => setTimeout(z, 900)); L.push(one()); r.querySelector('[data-act="sxWin"][data-v="l10"]').click(); await new Promise(z => setTimeout(z, 600)); return L; });
      check(`${D} (1.71.3, its review 8) tonight's column drawn: every grey bar still right under its own, ten games and a season`, o.every(x => x.same), o); }
    await H.sleep(9000); // (every answer the page kept has run out)
    S.page.on('request', r => { const p = r.url().replace('https://web.realapp.com', ''); if (r.method() !== 'GET' || p === r.url()) return; all.push(p); if (OWN.test(p)) own.push(p); });
    const el0 = await q(r => { const e = r.querySelector('[data-sxp="lg"]'); if (!e) return false; e.__same = 1; r.querySelector('.body').scrollTop = 120; return true; });
    g.live.a += 24; g.live.h += 27; await H.until(async () => { const x = await now(); return x && x.t !== a.t; }, 60000); await H.sleep(2500); const b = await now();
    check(`${D} R2: his points moved with nobody tapping: the row and the bar follow`, b.t !== a.t && b.bar === b.t && b.len > a.len * 0.9, { a, b });
    check(`${D} (1.72.0) in play the dotted line stands where he is on track to end, said in the reading's tile, and moved with him`, !!a.tr && a.pj === a.tr && !!b.tr && b.pj === b.tr && b.tr !== a.tr, { a, b });
    check(`${D} R2: …and the page asked Real nothing, stood where it was, its log the very same one`, own.length === 0 && el0 && await q(r => r.querySelector('[data-sxp="lg"]').__same === 1 && r.querySelector('.body').scrollTop === 120), { own: own.slice(0, 5), all: all.slice(0, 20) });
    await q(r => { const e = r.querySelector('select[data-sxf="venue"]'); e.value = 'home'; e.dispatchEvent(new Event('change', { bubbles: true, composed: true })); }); await H.until(async () => own.length > 0, 8000);
    check(`${D} …a tap reads again what has run out`, own.length > 0, own.length);
  } catch (e) { errs.push(`live: ${String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')}`); }
  errs.push(...(S.errs || []).map(x => `live: ${x}`)); await S.close();
}
(async () => {
  let B = null; try { B = await H.launch(); } catch (e) { console.log(e.message); console.log('0 checks, 1 wrong'); console.log('errors ["no browser"]'); process.exitCode = 1; return; }
  await Promise.all([run(B, 'phone'), run(B, 'desktop'), live(B)]); await B.browser.close();
  console.log(`${checks} checks, ${wrong} wrong`); console.log('errors ' + JSON.stringify(errs)); if (wrong || errs.length) process.exitCode = 1;
})();
