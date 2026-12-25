// 1.62.1 — the button on every Real page (the user sent a recording of Real's home page on his phone, no panel: "yes add the button"):
//   [1] phoneHome: on a phone a page with nothing to show keeps the panel, folded each time it comes on; on a wide screen it is gone (kept
//       while ⚙ is open); showPinned calls it where it used to show nothing (no game read, none saved, a game left with no reading)
//   [2] it draws: the head "Realora" (its dot green once Real's sign-in is heard), the body how to get a reading, the key first when // (1.81.0: the owner: "change panel name to Realora")
//       none, a word when Real hasn't signed the page in, ⚙ 📈 🔧; a game (activate, the games list through it) takes over
//   [3] a phone turned to a wide screen drops it
//   [4] the review's four: a reading of the game left landing meanwhile shows; a key typed in from the button reads nothing; back to the
//       same game opens it; turned wide with ⚙ open, kept
'use strict';
const fs = require('fs'), path = require('path');
const FILE = process.env.V1621_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`.slice(0, 900)); };
const src = fs.readFileSync(FILE, 'utf8');
const fnOf = name => { const i = src.indexOf(`  function ${name}(`); if (i < 0) return ''; const j = src.indexOf('\n  }\n', i); return src.slice(i, j + 4); };
try {
  const ph = fnOf('phoneHome');
  check('[1] phoneHome exists', !!ph);
  check('[1] on a phone: the panel kept (mounted when gone), folded each time it comes on, drawn only when it changes', /if \(!was\) \{ phoneHomeOn = true; view\.open = false;/.test(ph) && /if \(!on\) mount\(\);/.test(ph) && /if \(!was \|\| !on\) render\(\);/.test(ph));
  check('[1] not a phone, nor a page with the button in Real\'s side bar (1.81.0: homeOk): gone (kept while ⚙ is open)', /if \([^\n]*!(?:phoneNow|homeOk)\(\)[^\n]*\{ if \(phoneHomeOn && view\.settings\) return true; if \(phoneHomeOn\) \{ phoneHomeOn = false; unmount\(\); \} return false; \}/.test(ph));
  const sp = fnOf('showPinned');
  check('[1] showPinned: no game read yet → the button', /if \(!last\) return void phoneHome\(\);/.test(sp));
  check('[1] …none saved for the last game → the button', /if \(!showSaved\(\)\) return void phoneHome\(\);/.test(sp));
  check('[1] …a game left with no reading → the button (a wide screen: gone, as before)', /return void \(phoneHome\(\) \|\| unmount\(\)\);/.test(sp));
  check('[1] …the button on a screen no longer a phone\'s goes first', /^  function showPinned\(\) \{\n    if \(phoneHomeOn && !(?:phoneNow|homeOk)\(\)\) return void phoneHome\(\);/.test(sp));
  check('[2] the head: "Realora", its dot by the sign-in', /if \(phoneHomeNow\(\)\)[^\n]*\n\s*return `<span class="dot \$\{canRead\(\) \? 'done' : 'off'\}"><\/span><b>Realora<\/b>/.test(src)); // (1.81.0: the owner: "change panel name to Realora")
  const hh = fnOf('phoneHomeHtml');
  check('[2] the body: how to get a reading, the key first when none, the sign-in word, ⚙ 📈 🔧', /Open a game on Real/.test(hh) && /keyAny\(\) \? '' : [^\n]*API key/.test(hh) && /canRead\(\) \? ''/.test(hh) && /data-act="record"/.test(hh) && /data-act="diag"/.test(hh) && /data-act="settings"/.test(hh));
  check('[2] the body is drawn after ⚙, 📈, 🔧, 🎯 and the slip (they open over it)', /if \(view\.diag\) \{[^\n]*\n    if \(phoneHomeNow\(\)\) \{ icSgn = canRead\(\); ui\.body\.innerHTML = phoneHomeHtml\(\); footTop\(\); lookPage\('odd'\); return; \}/.test(src)); // (1.82.0, the look: laid out right after, as every page)
  check('[2] a game takes over (activate)', /phoneHomeOn = false; \/\/ \(1\.62\.1: a game/.test(fnOf('activate')));
  check('[3] a phone turned to a wide screen drops it', /if \(phoneHomeOn && !(?:phoneIs|homeOk\(true\))(?: && !view\.settings)?\) \{ phoneHomeOn = false; unmount\(\); return; \}/.test(src));
  // [4] the review's findings
  check('[4] a reading of the game left that lands meanwhile shows (the button\'s head and body only while nothing is to show)', /const phoneHomeNow = \(\) => phoneHomeOn && !cur\.data && cur\.phase !== 'busy' && !\(cur\.unseen && cur\.unseen\.path === location\.pathname\);/.test(src) && /if \(phoneHomeNow\(\)\) \{ let slN = 0;/.test(src) && /if \(phoneHomeNow\(\)\) \{ icSgn = canRead\(\); ui\.body\.innerHTML = phoneHomeHtml\(\);/.test(src) && !/if \(phoneHomeOn\) \{ ui\.body/.test(src));
  check('[4] …and showPinned lets the button go before its "already showing" return', /if \(phoneHomeOn && \(cur\.data \|\| cur\.phase === 'busy' \|\| unseenHere\)\) \{ phoneHomeOn = false;[^\n]*\n    if \(cur\.offPage && host/.test(sp));
  check('[4] a key typed in from the button never reads the game left', /if \(cur\.phase === 'nokey' && cur\.offPage\) cur\.phase = 'idle';/.test(ph) && /if \(cur\.phase === 'nokey' && keyAny\(\) && !cur\.offPage\) \{ cur\.phase = 'ready'; run\(true\); \}/.test(src));
  check('[4] back to the same game from the button: it opens', /if \(\(was !== now \|\| phoneHomeOn\) && phoneNow\(\)\) \{ view\.open = true;/.test(src) && src.indexOf('(was !== now || phoneHomeOn)') < src.indexOf('phoneHomeOn = false; // (1.62.1: a game'));
  check('[4] a phone turned wide keeps the button while ⚙ is open', /if \(phoneHomeOn && !(?:phoneIs|homeOk\(true\)) && !view\.settings\) \{ phoneHomeOn = false; unmount\(\); return; \}/.test(src));
} catch (e) { check('ran', false, String(e && e.stack || e)); }
console.log(`${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
