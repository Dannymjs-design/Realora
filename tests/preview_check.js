// The panel preview (tools/preview/build.js) kept honest: it builds every listed view — desktop and, where listed, phone —, each standalone
// page holds the panel's root and its own text, carries no JavaScript, and opens with no request of its own; the phone pages carry the
// phone layout's class; and the page made no request that left it (nothing to Real but GETs, nothing anywhere else).
// The measuring audit (tools/preview/audit.js) kept honest too: the build's --audit wrote audit.json and audit.md with every view measured,
// each in the shape the design pass reads (counts, items with a selector path, the primary numbers, the DOM weight); and the audit of two
// standalone pages, run twice, writes the same file both times and asks for nothing.
// Run: node tests/preview_check.js   (Playwright with its Chromium — a cloud container has both; about an hour: it runs the whole build)
//      PREVIEW_OUT=<dir> node tests/preview_check.js   checks a build already made there (with --audit) instead of building again
// Ends with "N checks, 0 wrong" and "errors []". It is not part of run_all.js's unit tests (it is a browser test, and slow).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const BUILD = path.join(__dirname, '..', 'tools', 'preview', 'build.js'), H = require('../tools/preview/harness.js'), A = require('../tools/preview/audit.js');
let checks = 0, wrong = 0; const errs = [];
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${!ok && got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };

(async () => {
  let B = null; try { B = await H.launch(); } catch (e) { console.log(e.message); console.log('0 checks, 1 wrong'); console.log('errors ["no browser"]'); process.exitCode = 1; return; }
  await B.browser.close(); // (the build launches its own; this one only told whether there is a browser)
  const views = JSON.parse(execFileSync(process.execPath, [BUILD, '--list', '--json'], { encoding: 'utf8' }));
  let out = process.env.PREVIEW_OUT;
  if (!out) {
    out = fs.mkdtempSync(path.join(os.tmpdir(), 'rp-preview-'));
    const t0 = Date.now();
    try { const log = execFileSync(process.execPath, [BUILD, `--out=${out}`, '--audit'], { encoding: 'utf8', maxBuffer: 64e6, timeout: 80 * 60000 /* (40 before: 357 views no longer fit) */ }); console.log(log.split('\n').filter(l => /views written|network:|not built|page errors/.test(l)).join('\n')); }
    catch (e) { errs.push(`the build failed: ${String(e.stdout || e.message).split('\n').slice(-6).join(' | ')}`); }
    console.log(`(built in ${Math.round((Date.now() - t0) / 1000)} s)`);
  }
  const rep = (() => { try { return JSON.parse(fs.readFileSync(path.join(out, 'preview.json'), 'utf8')); } catch { return null; } })();
  check('the build wrote its report (preview.json) and the gallery (index.html)', !!rep && fs.existsSync(path.join(out, 'index.html')));
  if (!rep) { console.log(`${checks} checks, ${wrong} wrong`); console.log('errors ' + JSON.stringify(errs)); process.exitCode = 1; return; }
  check('no request left the page (everything not Real or Claude stopped and listed — none was)', rep.network.blocked.length === 0, rep.network.blocked.slice(0, 5));
  check('nothing but GETs to "Real" (the made-up games)', rep.network.realNonGet.length === 0, rep.network.realNonGet.slice(0, 5));
  check('the page did read the made-up games (GETs answered)', rep.network.realGets > 50, rep.network.realGets);
  check('every listed view was built', rep.notCovered.length === 0, rep.notCovered);
  const gallery = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  for (const v of views) for (const device of v.phone ? ['desktop', 'phone'] : ['desktop']) {
    const html = path.join(out, device === 'phone' ? `${v.name}@phone.html` : `${v.name}.html`), png = path.join(out, `${v.name}@${device}.png`);
    const page = fs.existsSync(html) ? fs.readFileSync(html, 'utf8') : '';
    const text = page.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const minText = v.name === 'folded' ? 20 : v.name.startsWith('icon-') || v.name === 'find-none' /* ("Not found", and nothing else) */ ? 100 : 150; // (the folded button in Real's bar: a pill or two, and the panel's name is seven letters shorter)
    const ok = !!page && fs.existsSync(png) && fs.statSync(png).size > 20000 && /<div class="rp-host" id="real-predictor"><div class="wrap[ "]/.test(page) && text.length > minText && !/<script\b/i.test(page) && /\.rp-host\s*\{\s*all:\s*initial/.test(page) && !/:host\b/.test(page.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, ''))
      && (device === 'phone' ? /<div class="wrap[^"]*\bph\b/.test(page) : !/<div class="wrap[^"]*\bph\b/.test(page)) && gallery.includes(path.basename(html));
    check(`${v.name} (${device}): page + screenshot, the panel's root, ${text.length} characters of text, no script${device === 'phone' ? ', the phone layout (.wrap.ph)' : ''}, in the gallery`, ok, { page: !!page, png: fs.existsSync(png), text: text.length });
  }
  // the audit: every built view measured, in its shape
  const aud = (() => { try { return JSON.parse(fs.readFileSync(path.join(out, 'audit.json'), 'utf8')); } catch { return null; } })();
  const built = rep.views.filter(m => !m.missing);
  check('the build\'s audit wrote audit.json and audit.md', !!aud && fs.existsSync(path.join(out, 'audit.md')) && /## By area and device/.test(fs.readFileSync(path.join(out, 'audit.md'), 'utf8')));
  if (aud) {
    const keys = ['overflow', 'designedScroll', 'clipped', 'cramped', 'smallType', 'smallNum', 'smallTaps', 'closeTaps', 'contrast'];
    const missing = built.filter(m => !aud.views.some(v => v.view === m.name && v.device === m.device && !v.missing)).map(m => `${m.name} (${m.device})`);
    check('every built view was measured', missing.length === 0, missing);
    const bad = aud.views.filter(v => !v.missing && !(keys.every(k => Array.isArray(v.items[k]) && v.counts[k] === v.items[k].length) && Array.isArray(v.primary) && v.dom && v.dom.elements > 20 && Array.isArray(v.dom.heaviest) && A.AREAS.includes(v.area)
      && keys.every(k => v.items[k].every(x => typeof x.sel === 'string' && (x.sel.startsWith('.wrap') || x.sel.startsWith('…')))))).map(v => `${v.view} (${v.device})`);
    check('each measure in its shape: counts that match its items, each item with a selector path, the primary numbers, the DOM weight, an area', bad.length === 0, bad);
    const tiles = aud.views.find(v => v.view === 'nba-live-tiles' && v.device === 'phone');
    check('nba-live-tiles (phone): the live total, the margin and the winner\'s chance found among the primary numbers', !!tiles && ['live total', 'margin', 'winner chance'].every(w => tiles.primary.some(p => p.what === w)), tiles && tiles.primary.map(p => p.what));
  }
  // the audit of standalone pages: deterministic, offline
  { const AUD = path.join(__dirname, '..', 'tools', 'preview', 'audit.js'), only = '--only=nba-live-tiles,list-read', runs = [];
    for (let i = 0; i < 2; i++) { try { execFileSync(process.execPath, [AUD, `--dir=${out}`, only], { encoding: 'utf8', timeout: 5 * 60000 }); runs.push(fs.readFileSync(path.join(out, 'audit-pages.json'), 'utf8')); } catch (e) { errs.push(`audit.js failed: ${String(e.stdout || e.message).split('\n').slice(-3).join(' | ')}`); } }
    const j = runs[0] ? JSON.parse(runs[0]) : null;
    check('audit.js on two standalone pages, run twice: the same file both times, four pages measured (desktop and phone), nothing asked', runs.length === 2 && runs[0] === runs[1] && !!j && j.views.length === 4 && j.views.every(v => !v.missing)); }
  // two standalone pages opened as a design tool opens them: no request but the file itself, and the panel drawn where it sits
  const L = await H.launch(), b = L.browser;
  try {
    for (const [vp, file] of [[{ width: 1440, height: 900 }, 'nba-live-tiles.html'], [{ width: 390, height: 844 }, 'nba-live-tiles@phone.html']]) {
      const asked = [], stopOrGo = (u, go, stop) => { if (/^(?:file|data):/.test(u)) return go(); /* (a data: picture — the made-up crests — is in the page itself: Puppeteer reports it, Playwright doesn't; as audit.js) */ asked.push(u); return stop(); };
      let p;
      if (L.kind === 'playwright') { p = await b.newPage({ viewport: vp }); await p.route('**/*', r => stopOrGo(r.request().url(), () => r.continue(), () => r.abort())); }
      else { p = await b.newPage(); await p.setViewport(vp); await p.setRequestInterception(true); p.on('request', r => stopOrGo(r.url(), () => r.continue(), () => r.abort())); }
      p.on('pageerror', e => errs.push(`${file}: ${e.message}`));
      await p.goto('file://' + path.join(out, file));
      const g = await p.evaluate(() => { const w = document.querySelector('#real-predictor .wrap'); if (!w) return null; const r = w.getBoundingClientRect(), cs = getComputedStyle(w); return { l: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height), pos: cs.position, font: cs.fontFamily, bg: getComputedStyle(w.querySelector('.card')).backgroundColor }; });
      const phone = vp.width < 500;
      check(`${file} opened alone: no request but the file, the panel drawn ${phone ? 'full width (the phone layout)' : 'on the right, 420 wide'} in its own colours and system fonts`, asked.length === 0 && !!g && g.pos === 'fixed' && /system-ui/.test(g.font) && g.bg === 'rgb(12, 13, 16)'
        && (phone ? g.w >= 380 : g.w === 420 && g.l > 900) && g.h > 300, { asked, g });
      await p.close();
    }
  } finally { await b.close(); }
  console.log(`${checks} checks, ${wrong} wrong`);
  console.log('errors ' + JSON.stringify(errs));
  if (wrong || errs.length) process.exitCode = 1;
})();
