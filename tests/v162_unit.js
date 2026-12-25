// 1.62 — the phone layout (the user: "Real website wise isnt built for mobile and its screensize" — option 1: the panel as the phone's
// screen, Real's page behind it only for its sign-in). ⚙ "Phone layout" (phone): auto (default) / on / off.
//   [1] phoneNow: auto — a touch screen under PHONE_W wide or under PHONE_H tall (a phone on its side); never a mouse screen, however
//       narrow (1.62 review), a tablet held upright or a page without matchMedia; on / off whatever the screen; an unknown value is auto
//   [2] the setting: in DEFAULTS ('auto') and SET_NEW (an older tab's write never resets it); ⚙ offers it; a change applies at once
//   [3] the source: the stylesheet's phone block (whole screen, places over a desktop place, folded corner button, 16 px fields, sticky
//       tabs, no ⧉); fitBody leaves the list's height to it; the head never drags it; the second panel hidden and the tray moved / hidden;
//       a game you go to opens the panel on a phone; the panel's layout follows a turned phone / a resized window
'use strict';
const fs = require('fs'), path = require('path');
const { load } = require('./_script');
const FILE = process.env.V162_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`.slice(0, 900)); };
const src = fs.readFileSync(FILE, 'utf8');
const mq = ({ w, h, coarse }) => q => { let m = false; const mw = q.match(/max-width:\s*(\d+)px/), mh = q.match(/max-height:\s*(\d+)px/);
  if (mw) m = w <= +mw[1]; else if (mh) m = h <= +mh[1]; else if (/pointer:\s*coarse/.test(q)) m = !!coarse; return { matches: m }; };
const L = (screen, phone) => load(['phoneNow', 'phoneMode', 'settings', 'DEFAULTS', 'SET_NEW', 'PHONE_W', 'PHONE_H'], phone === undefined ? {} : { settings: { phone } }, { file: FILE, win: screen ? { matchMedia: mq(screen) } : {} });

// [1]
try {
  const cases = [
    ['a phone held upright (390 × 844, touch)', { w: 390, h: 844, coarse: true }, undefined, true],
    ['a phone on its side (844 × 390, touch)', { w: 844, h: 390, coarse: true }, undefined, true],
    ['a narrow desktop window (600 × 900, mouse — 1.62 review: snapped, or zoomed)', { w: 600, h: 900, coarse: false }, undefined, false],
    ['a narrow touch window (600 × 900, touch)', { w: 600, h: 900, coarse: true }, undefined, true],
    ['a desktop (1400 × 900, mouse)', { w: 1400, h: 900, coarse: false }, undefined, false],
    ['a short desktop window (1400 × 450, mouse)', { w: 1400, h: 450, coarse: false }, undefined, false],
    ['a tablet held upright (820 × 1180, touch)', { w: 820, h: 1180, coarse: true }, undefined, false],
    ['"Always" on a desktop', { w: 1400, h: 900, coarse: false }, 'on', true],
    ['"Never" on a phone', { w: 390, h: 844, coarse: true }, 'off', false],
    ['an unknown value is Automatic (a phone)', { w: 390, h: 844, coarse: true }, 'sideways', true],
    ['no matchMedia: never by itself', null, undefined, false],
    ['no matchMedia, "Always"', null, 'on', true],
  ];
  for (const [what, sc, ph, want] of cases) { const X = L(sc, ph); check(`[1] ${what}: ${want ? 'the phone layout' : 'the desktop panel'}`, X.phoneNow() === want, X.phoneNow()); }
  { const X = L({ w: 390, h: 844, coarse: true }, 'sideways'); check('[1] phoneMode names an unknown value auto', X.phoneMode() === 'auto', X.phoneMode()); }
  { const X = L({ w: 390, h: 844, coarse: true }); check('[1] PHONE_W 700, PHONE_H 500', X.PHONE_W === 700 && X.PHONE_H === 500); }
} catch (e) { check('[1] ran', false, String(e && e.stack || e)); }

// [2]
try {
  const X = L({ w: 1400, h: 900 });
  check('[2] the setting\'s default is auto', X.DEFAULTS.phone === 'auto' && X.settings.phone === 'auto', X.DEFAULTS.phone);
  check('[2] it is kept apart from an older tab\'s write (SET_NEW)', X.SET_NEW.includes('phone'));
  check('[2] ⚙ offers "Phone layout": Automatic / Always / Never', /data-set="phone"/.test(src) && /Phone layout/.test(src) && /\['auto', 'Automatic[^\]]*\], \['on', 'Always'\], \['off', 'Never'\]/.test(src));
  check('[2] a change applies at once (onChange)', /if \(k === 'phone'\) \{ phoneApply\(\); fitBody\(\); \}/.test(src));
} catch (e) { check('[2] ran', false, String(e && e.stack || e)); }

// [3]
try {
  const css = (src.match(/const CSS = `([^]*?)\n  `;/) || [])[1] || '';
  const ph = css.slice(css.indexOf('.wrap.ph {'));
  check('[3] the phone block fills the screen over any desktop place', /\.wrap\.ph \{ left: 0 !important; top: 0 !important; right: 0 !important; bottom: 0 !important; width: auto !important; height: 100vh; height: 100dvh;/.test(ph));
  check('[3] …its list fills what is left under the head and scrolls on its own', /\.wrap\.ph \.body \{ flex: 1 1 auto; min-height: 0; max-height: none !important; overscroll-behavior: contain;/.test(ph));
  check('[3] …the tabs stay on top while it scrolls', /\.wrap\.ph \.tabs \{ position: sticky; top: 0;/.test(ph) || (/(?:^|\n)\s*\.tabs \{[^}]*position: sticky; top: 0;/.test(css) && !/\.wrap\.ph \.tabs \{[^}]*position:/.test(ph))); // (1.70.7 F25: the tabs are sticky everywhere — the phone block keeps it)
  check('[3] …fields are 16 px', /\.wrap\.ph input, \.wrap\.ph select, \.wrap\.ph textarea \{ font-size: 16px; \}/.test(ph));
  check('[3] …no ⧉ (the second panel) offered', /\.wrap\.ph \[data-act="dup"\] \{ display: none; \}/.test(ph));
  check('[3] …folded: a button in the bottom corner, its head only', /\.wrap\.ph\.shut \{ left: auto !important; top: auto !important; right: 12px !important; bottom: calc\(64px/.test(ph) /* (1.81.0: a round button above Real's own bar, not a pill over it) */ && /\.wrap\.ph\.shut \.card > :not\(\.head\) \{ display: none !important; \}/.test(ph));
  const fit = src.slice(src.indexOf('  function fitBody() {'), src.indexOf('  function renderInner() {'));
  check('[3] fitBody leaves the list\'s height to the phone block', /if \(phoneIs\) \{ if \(ui\.body\.style\.maxHeight\) ui\.body\.style\.maxHeight = ''; return; \}/.test(fit) && fit.indexOf('phoneIs') < fit.indexOf('panelPlace'));
  check('[3] the layout is set before every fit (renderInner) and when the panel is made (mount)', /phoneApply\(\); (?:sxHeadFit\(\); )?fitBody\(\); (?:nvFit\(\); )?\}\n  \}\n  function renderInner0/ /* (1.74.0, #120, moved: the head's call measured between the two — on the phone's own layout; 1.83.8: what the row has no room for, measured last) */.test(src) && /phoneApply\(\); phoneWatch\(\); \/\/ \(1\.62/.test(src));
  const drag = src.slice(src.indexOf('  function panelDrag('), src.indexOf('  function panelDrag(') + 900);
  check('[3] the head never drags the phone layout', /if \(wrap && wrap\.classList && wrap\.classList\.contains\('ph'\)\) return;/.test(drag));
  const apply = src.slice(src.indexOf('  function phoneApply() {'), src.indexOf('  function phoneWatch() {'));
  check('[3] the second panel is hidden on a phone, back on a wide screen', /d2Host\.style\.display = phoneIs \? 'none' : ''/.test(apply) && /function d2Mount\(\)[^]*?phoneApply\(\); \/\/ \(1\.62/.test(src));
  check('[3] the tray sits above the folded button and is hidden while the phone layout is open', /tw\.classList\.toggle\('ph', phoneIs\); tw\.classList\.toggle\('phh', phoneIs && !!view\.open/.test(apply) && /\.tw\.ph\{left:12px;bottom:calc\(124px/.test(src) /* (1.81.0: above the round button; 1.82.0, the look: 12 px above it, 8 before) */ && /\.tw\.phh\{display:none\}/.test(src) && /phoneTray\(\); \/\/ \(1\.62\)/.test(src));
  check('[3] a game you go to opens the panel on a phone', /if \((?:was !== now|\(was !== now \|\| phoneHomeOn\)) && phoneNow\(\)\) \{ view\.open = true;/.test(src));
  check('[3] a turned phone or a resized window: the layout follows (drawn again only when it changes)', /window\.addEventListener\('resize', look/.test(src) && /window\.addEventListener\('orientationchange', look/.test(src) && /if \(phoneNow\(\) === phoneIs\) return;/.test(src));
} catch (e) { check('[3] ran', false, String(e && e.stack || e)); }

// [4] the review's findings
try {
  check('[4] a game opened by the phone layout is open in the settings too (the late-news check reads them)', /if \((?:was !== now|\(was !== now \|\| phoneHomeOn\)) && phoneNow\(\)\) \{ view\.open = true; if \(settings\.open === false\) \{ settings\.open = true; saveSettings\(\); \} \}/.test(src));
  const wanted = src.slice(src.indexOf('  function bglWanted('), src.indexOf('  function bglDue(') + 900);
  check('[4] a second panel hidden by the phone layout is no second panel for the background reads (no read every minute)', /if \(d2Live\(\)\) keys = \[d2S\.key/.test(wanted) && /d2Live\(\) && d2S\.key === key(?: \? BGL_D2_EVERY|, every = ip \? BGL_PRE_EVERY : i2 \? BGL_D2_EVERY)/.test(wanted) /* (1.66 (c) review: bglDue names the second panel's game once, for its cadence and its back-off) */ && !/d2On\(\)/.test(wanted) && /const d2Live = \(\) => d2On\(\) && !phoneIs;/.test(src));
  check('[4] …nor drawn while hidden, and drawn at once when the screen is wide again', /if \(!d2On\(\)\) \{ if \(d2Host\) d2Unmount\(\); return; \}\n      if \(phoneIs\) return;/.test(src) && /if \(was && !phoneIs\) try \{ if \(d2On\(\) && d2Host\) d2Draw\(true\);/.test(src));
  check('[4] the tray comes back when the panel goes (unmount)', /function unmount\(\) \{[^\n]*host = null; try \{ phoneTray\(\); \}/.test(src));
  check('[4] the results notice on a phone never over the folded button (1.81.0: at the foot, above the round button — 64 beside the pill before —; 1.82.0, the look: 124 px up, 12 above it, 120 before)', /wrap\.classList\.toggle\('ph', !!phoneIs\)/.test(src) && /\.nw\.ph\{bottom:calc\(124px/.test(src));
} catch (e) { check('[4] ran', false, String(e && e.stack || e)); }

console.log(`${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
