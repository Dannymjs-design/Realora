// 1.70.5 — the critique's quick fixes (Dec 19 2026): the user, after an Impeccable critique of every view on desktop and phone, chose
// "Quick fixes first": the head's buttons given a colour (⧉, ✕, ↗, "↶ Undo delete", "‹ 🎯", "Slip N", "🎯 0/3" were drawn near-black on
// the dark head), the faint grey readable, nothing under 11 px (the ★ elements left as they are), the yellow chips neutral, the phone's
// tap sizes and its tab row's cue, and the games list's "Delete list" and 🔧's "Clear" away from Done. Display only. Each check below
// fails on 1.70.4 (RP_FILE=<its copy>, e.g. `git show 0833cce:real-predictor.user.js`), but the guards.
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + e.message]; } check(what, !!r[0], r[1]); };
const a0 = SRC.indexOf('const CSS = `'), CSS = a0 > 0 ? SRC.slice(a0, SRC.indexOf('\n  `;', a0)) : '';
const rules = []; { const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(CSS))) rules.push([m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' '), m[2]]); }
const rule = sel => rules.filter(([s]) => s === sel).map(([, b]) => b).join(';');
const vars = Object.fromEntries([...CSS.matchAll(/--([a-z0-9]+):\s*(#[0-9a-f]{6})/g)].map(m => [m[1], m[2]]));
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

T('0. (guard) the stylesheet and its colours are read', () => [CSS.length > 20000 && rules.length > 500 && vars.mute && vars.card && vars.dim, `${CSS.length} chars, ${rules.length} rules`]);

// 1. the head's buttons: .pin had no colour, so under :host { all: initial } a text glyph took the browser's own dark buttontext
T('1a. .pin has a colour of its own (⧉ measured 1.05:1 on the head before)', () => [/(^|;)\s*color:\s*var\(--(dim|txt)\)/.test(rule('.pin')), rule('.pin')]);
T('1b. .pin.on is the text colour (↶ Undo delete, ‹ 🎯, Slip N, 🎯 0/3 when on)', () => [/color:\s*var\(--txt\)/.test(rule('.pin.on')), rule('.pin.on')]);
T('1c. an unlit .pin at 0.6 or more (0.35 before)', () => { const o = +(/opacity:\s*([\d.]+)/.exec(rule('.pin')) || [])[1]; return [o >= 0.6, o]; });

// 2. the faint grey at 4.5:1 on every ground it sits on
T('2. --mute at 4.5:1 or more on the panel, its head, its cards (3.55–4.13 before)', () => { const r = ['bg', 'head', 'card', 'card2'].map(k => +ratio(vars.mute, vars[k]).toFixed(2)); return [r.every(x => x >= 4.5), `${vars.mute}: ${r.join(' ')}`]; });
T('2b. (guard) --dim still above --mute, so the two greys stay two', () => [ratio(vars.dim, vars.card) > ratio(vars.mute, vars.card) + 0.8, `${ratio(vars.dim, vars.card).toFixed(2)} vs ${ratio(vars.mute, vars.card).toFixed(2)}`]);

// 3. nothing under 11 px, but the ★ elements (left as they are), a glyph (.leandot, .heat), the numbered dot (.rk) and the path chart's own units
const KEEP = new Set(['.ppc text', '.leandot', '.heat', '.rk', '.mbsp', '.ldr .lw,.ldr .lmine']);
T('3a. no font-size under 11 px in the stylesheet but the kept few (9.5–10.5 px on 31 rules before)', () => {
  const small = rules.filter(([s, b]) => { const m = /font-size:\s*([\d.]+)px/.exec(b); return m && +m[1] < 11 && !KEEP.has(s); }).map(([s]) => s);
  return [!small.length, small.join(' | ')];
});
T('3b. the tile rows at 11 px (.ldr .lw after the ★ line\'s shared rule), the ★ line itself as it was (10.5 px)', () => [/font-size:\s*11px/.test(rule('.ldr .lw')) && /font-size:\s*10\.5px/.test(rule('.ldr .lw,.ldr .lmine')), rule('.ldr .lw')]);
T('3c. the phone\'s labels bigger than the desktop\'s (the chips, tile names, table heads; the tiles\' and cards\' live lines 12.5 px)', () => {
  const lab = rules.find(([s]) => s.includes('.wrap.ph .badge2') && s.includes('.wrap.ph .tile .k') && s.includes('.wrap.ph th')), live = rules.find(([s]) => s.includes('.wrap.ph .tile .tpj') && s.includes('.wrap.ph .trk .tl'));
  return [lab && /11\.5px/.test(lab[1]) && live && /12\.5px/.test(live[1]), `${lab?.[1]} / ${live?.[1]}`];
});
T('3d. (guard) the ★ elements untouched: .mbc 22 px, .mbsp, .mbr .mbt still cut with an ellipsis', () => [/width:\s*22px/.test(rule('.mbc')) && /font-size:\s*10\.5px/.test(rule('.mbsp')) && /text-overflow:\s*ellipsis/.test(rule('.mbr .mbt')), rule('.mbc').slice(0, 60)]);

// 4. the chips neutral: "kept · pre-game 80%", the reading's score chip, "2nd look", "your line" were yellow like a warning
T('4. .badge2 on the card\'s own ground, not the warning yellow', () => { const b = rule('.badge2'); return [!/background:\s*var\(--mid\)/.test(b) && /background:\s*var\(--card2\)/.test(b) && /border:/.test(b), b]; });
T('4b. (guard) the hard news badge keeps its own yellow', () => [/rgba\(244,192,68/.test(rule('.badge2.newsb.hard')), rule('.badge2.newsb.hard')]);

// 5. the phone's tap sizes
T('5a. the phone\'s tabs and head buttons 44 px tall', () => { const t = rules.find(([s]) => s.startsWith('.wrap.ph .tabs button')); return [t && /min-height:\s*44px/.test(t[1]) && /min-height:\s*44px/.test(rule('.wrap.ph .head button')), t?.[1]]; });
T('5b. ◎ and ＋ take a 44 px tall tap on the phone without growing (a ::after 11 px over and under the 22 px button)', () => { const r = rules.find(([s]) => s.includes('.wrap.ph .wch::after')); return [r && /top:\s*-11px/.test(r[1]) && /bottom:\s*-11px/.test(r[1]) && /position:\s*relative/.test(rule('.wrap.ph .wch, .wrap.ph .sgpadd')), r?.[1]]; });
T('5c. the slot switch, the risk fold and the chips on the phone 36 px or more', () => [/min-height:\s*36px/.test(rule('.wrap.ph .sw button')) && /min-height:\s*40px/.test(rule('.wrap.ph .rkh')) && /min-height:\s*36px/.test(rule('.wrap.ph .fc button')), rule('.wrap.ph .sw button')]);

// 6. the phone's tab row: the tab you're on brought into view, a fade while more tabs lie past the right edge
{
  const a = SRC.indexOf('const tabsSeen = new WeakSet();'), b = SRC.indexOf('\n  }\n', SRC.indexOf('function tabsCue()', a));
  const mk = () => { let cue = null; const cls = new Set(); const on = { offsetLeft: 450, offsetWidth: 70 }; const t = { scrollWidth: 620, clientWidth: 366, scrollLeft: 0, offsetLeft: 12, classList: { toggle: (c, v) => (v ? cls.add(c) : cls.delete(c)), remove: c => cls.delete(c), contains: c => cls.has(c) }, closest: q => (q === '.wrap.ph' ? {} : null), querySelector: q => (q === 'button.on' ? on : null), addEventListener: (k, f) => { if (k === 'scroll') cue = f; } }; on.offsetParent = t; return { t, cls, scroll: x => { t.scrollLeft = x; cue && cue(); } }; };
  const get = t => (a > 0 && b > a ? new Function('ui', `${SRC.slice(a, b + 4)}; return tabsCue;`)({ body: { querySelector: q => (q === '.tabs' ? t : null) } }) : null);
  T('6a. a new tab row brings the tab you\'re on into view and fades its right edge while more lie past it', () => { const x = mk(), f = get(x.t); f(); return [x.t.scrollLeft === 450 + 70 - 366 + 40 && x.cls.has('cr'), `${x.t.scrollLeft} ${[...x.cls]}`]; });
  T('6b. scrolled to its end, no fade; back, the fade again', () => { const x = mk(), f = get(x.t); f(); x.scroll(620 - 366); const end = !x.cls.has('cr'); x.scroll(10); return [end && x.cls.has('cr'), [...x.cls].join()]; });
  T('6c. the same row on screen again keeps where you scrolled it', () => { const x = mk(), f = get(x.t); f(); x.scroll(20); f(); return [x.t.scrollLeft === 20, x.t.scrollLeft]; });
  T('6d. off the phone: nothing moved, no fade', () => { const x = mk(); x.t.closest = () => null; const f = get(x.t); f(); return [x.t.scrollLeft === 0 && !x.cls.has('cr'), x.t.scrollLeft]; });
  T('6e. the stylesheet\'s fade and renderNow0 asking for it', () => [rules.some(([s, b2]) => s === '.wrap.ph .tabs.cr::after' && /position:\s*sticky/.test(b2)) && /renderInner\(\);[^\n]*\n\s*try \{ tabsCue\(\); \}/.test(SRC), '']);
}

// 7. destructive buttons away from Done
T('7a. the games list\'s foot holds no "Delete list"; it ends the list\'s own Rename / Pin / Duplicate row', () => {
  const foot = (/<div class="foot"><span class="sp"><\/span><button class="btn" data-act="multiCopyAll"[^\n]*/.exec(SRC) || [''])[0];
  const row = (/data-act="multiAgain"[^\n]*<button class="mxdel" data-act="multiDel"[^\n]*/.exec(SRC) || [''])[0];
  return [foot && !/multiDel/.test(foot) && row, foot.slice(0, 80)];
});
{
  let S = null; try { S = load(['diagHtml'], {}, { file: FILE }); } catch (e) { S = { err: e.message }; }
  T('7b. 🔧\'s Clear beside the report\'s count, not in the foot beside Done', () => { const h = S.diagHtml(), f = (/<div class="foot[^"]*">[\s\S]*?<\/div>/.exec(h) || [''])[0]; return [/data-act="closeDiag"/.test(f) && !/diagClear/.test(f) && /<b>Problem report<\/b>[^]*?data-act="diagClear"/.test(h), f.slice(0, 160)]; });
  T('7c. (guard) 🔧 keeps every button (look_unit\'s own list)', () => { const acts = [...S.diagHtml().matchAll(/data-act="([^"]+)"/g)].map(m => m[1]).sort().join(','); return [acts === 'btFile,closeDiag,diagClear,diagCopy', acts]; });
}
done();
