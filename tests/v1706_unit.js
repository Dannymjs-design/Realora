// 1.70.6 (built as 1.70.5) — the critique's quick fixes (Dec 19 2026): the user, after an Impeccable critique of every view on desktop and phone, chose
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
// (1.70.11: the ★ rows — .mbsp and the ★ line's shared rule — are 12 px now, so they are no longer kept under 11 px; the owner, Dec 21 2026:
//  "bump ★ rows from 10.5 px to at least 12 px for 390 px readability")
const KEEP = new Set(['.ppc text', '.leandot', '.heat', '.rk']);
T('3a. no font-size under 11 px in the stylesheet but the kept few (9.5–10.5 px on 31 rules before)', () => {
  const small = rules.filter(([s, b]) => { const m = /font-size:\s*([\d.]+)px/.exec(b); return m && +m[1] < 11 && !KEEP.has(s); }).map(([s]) => s);
  return [!small.length, small.join(' | ')];
});
// (1.70.11 moved 3b: the ★ line's shared rule is 12 px itself, so 1.70.10 (b)'s separate `.ldr .lw{font-size:12px}` is folded into it)
T('3b. the tile rows at 12 px (11 px until 1.70.10 (b), which reads the desktop tile rows as the phone\'s), and since 1.70.11 the ★ line too (10.5 px before) — one shared rule', () => [/font-size:\s*12px/.test(rule('.ldr .lw,.ldr .lmine')) && !/font-size:\s*(?!12px)[\d.]+px/.test(rule('.ldr .lw')), rule('.ldr .lw,.ldr .lmine')]);
T('3c. what a page must have read is 12 px or more on every device — a chip\'s word, a badge, a tile\'s name and small lines, a table\'s head (1.82.0, the look: a desktop\'s were 11, a phone\'s 11.5) —, and the tiles\' and cards\' live lines 12.5 px on a phone', () => {
  const lab = ['.badge2', '.badge', '.chip', 'th', '.warn', '.trk', '.fc button', '.sw button'].map(s => [s, +(/font-size:\s*([\d.]+)px/.exec(rule(s)) || [])[1]]), live = rules.find(([s]) => s.includes('.wrap.ph .ldr .lw') && s.includes('.wrap.ph .trk .tl')), tile = rule('.tile .k') + rule('.tile :is(.ts,.gtot,.tpj),.pjr'), small = rules.filter(([s, b]) => !/\.(?:sx|hm)/.test(s) && s !== '.leandot' && !/\btext\b/.test(s) && /font(?:-size)?:[^;]*?(\d+(?:\.\d+)?)px/.test(b) && [...b.matchAll(/font(?:-size)?:[^;]*?(\d+(?:\.\d+)?)px/g)].some(m => +m[1] > 0 && +m[1] < 12)).map(([s]) => s);
  return [lab.every(x => x[1] >= 12) && small.length === 0 && live && /12\.5px/.test(live[1]) && (tile.match(/font-size:12px/g) || []).length === 2, `${JSON.stringify(lab)} / ${small.join(' | ')} / ${live?.[1]} / ${tile}`];
});
// (1.70.11 moved 3d: .mbsp 12 px — 10.5 px before)
// (1.82.0, the look: the ✕ is a 36 px button; on a phone a 40 px one with 2 px of tap around it — 44 as before)
T('3d. the ★ elements: .mbc 22 px and .mbsp at 12 px (1.70.11); a ★ line\'s words wrap (no ellipsis) and its × is a 36 px target (44 px on a phone)', () => [/width:\s*22px/.test(rule('.mbc')) && /font-size:\s*12px/.test(rule('.mbsp')) && !/ellipsis/.test(rule('.mbr .mbt')) && /overflow-wrap:\s*anywhere/.test(rule('.mbr .mbt')) && /width:\s*36px;height:\s*36px/.test(rule('.mbx')) && /width:\s*40px;height:\s*40px/.test(rule('.wrap.ph .mbx')) && /inset:\s*-2px/.test(rule('.wrap.ph .mbx::after')), rule('.mbr .mbt')]);

// 4. the chips neutral: "kept · pre-game 80%", the reading's score chip, "2nd look", "your line" were yellow like a warning
T('4. .badge2 on the card\'s own ground, not the warning yellow', () => { const b = rule('.badge2'); return [!/background:\s*var\(--mid\)/.test(b) && /background:\s*var\(--card2\)/.test(b) && /border:/.test(b), b]; });
T('4b. (guard) the hard news badge keeps its own yellow', () => [/rgba\(244,192,68/.test(rule('.badge2.newsb.hard')), rule('.badge2.newsb.hard')]);

// 5. the phone's tap sizes
T('5a. the phone\'s tabs and head buttons 44 px to the finger (1.82.0, the look: a tab is drawn 40 px and its tap reaches 4 px under it)', () => { const t = rules.find(([s]) => s.startsWith('.wrap.ph .tabs button')); return [t && /min-height:\s*40px/.test(t[1]) && /position:\s*relative/.test(rule('.wrap.ph .tabs button')) && /position:absolute;inset:0 0 -4px/.test(rule('.wrap.ph .tabs button::after')) && /padding:0 0 8px/.test(rule('.tabs')) /* (inside the row's own foot: nothing cuts it) */ && /min-height:\s*44px/.test(rule('.wrap.ph .head button')), t?.[1]]; });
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
  // (1.70.7 F3 — the second critique: the desktop's tabs were cut to "P…"; they scroll in one row with the same fade now, and the tab you're on
  //  is brought into view there too — it was "off the phone: nothing moved, no fade")
  T('6d. off the phone the same: the tab you\'re on brought into view, the fade while more lie past the edge', () => { const x = mk(); x.t.closest = () => null; const f = get(x.t); f(); return [x.t.scrollLeft === 450 + 70 - 366 + 40 && x.cls.has('cr'), x.t.scrollLeft]; });
  T('6e. the stylesheet\'s fade and renderNow0 asking for it', () => [rules.some(([s, b2]) => s === '.wrap.ph .tabs.cr::after' && /position:\s*sticky/.test(b2)) && /renderInner\(\);[^\n]*\n\s*try \{ tabsCue\(\); \}/.test(SRC), '']);
}

// 7. destructive buttons away from Done
T('7a. the games list\'s foot holds no "Delete list"; it ends the list\'s own Rename / Pin / Duplicate row', () => {
  // (1.70.7 F17: Copy the list and ★ moved from the foot into the list's "⋯ List" fold, with Rename / Pin / Duplicate / Delete — the foot is Edit games and Done)
  const foot = (/<div class="foot"><span class="sp"><\/span><button class="btn" data-act="(?:multiCopyAll|multiEdit)"[^\n]*/.exec(SRC) || [''])[0];
  const row = (/data-act="multiAgain"[^\n]*<button class="mxdel" data-act="multiDel"[^\n]*/.exec(SRC) || [''])[0];
  return [foot && !/multiDel/.test(foot) && row, foot.slice(0, 80)];
});
{
  let S = null; try { S = load(['diagHtml'], {}, { file: FILE }); } catch (e) { S = { err: e.message }; }
  T('7b. 🔧\'s Clear beside the report\'s count, not in the foot beside Done', () => { const h = S.diagHtml(), f = (/<div class="foot[^"]*">[\s\S]*?<\/div>/.exec(h) || [''])[0]; return [/data-act="closeDiag"/.test(f) && !/diagClear/.test(f) && /<b>Problem report<\/b>[^]*?data-act="diagClear"/.test(h), f.slice(0, 160)]; });
  T('7c. (guard) 🔧 keeps every button (look_unit\'s own list)', () => { const acts = [...S.diagHtml().matchAll(/data-act="([^"]+)"/g)].map(m => m[1]).sort().join(','); return [acts === 'btFile,closeDiag,diagClear,diagCopy,exFold', acts]; });
}
// 8–19. the bigger changes (the user: "id say change everything you found")
{
  let S = null; try { S = load(['headScoreHtml', 'exFold', 'exOn', 'mxStateTxt', 'pickSportOrder', 'workLineHtml'], {}, { file: FILE }); } catch (e) { S = { err: e.message }; }
  const g = { status: 'In progress', period: 3, periodName: '3rd Quarter', timeRemainingMinutes: 5, timeRemainingSeconds: 10, awayTeamScore: 81, homeTeamScore: 77 };
  T('8a. the head says the score and the clock in play: "RIV 81-77 LKP · Q3 5:10", its clock ticking (.gclk)', () => { const h = S.headScoreHtml(g, 'nba', { label: 'RIV @ LKP' }); return [/class="hsc"/.test(h) && /RIV 81-77 LKP · Q3 <span class="hgclk">5:10<\/span>/.test(h), h]; });
  T('8b. …"FINAL" at the final, nothing before the start or for a match of one on one', () => { const f = S.headScoreHtml({ ...g, status: 'Final' }, 'nba', { label: 'RIV @ LKP' }), pre = S.headScoreHtml({ ...g, status: 'Scheduled' }, 'nba', { label: 'RIV @ LKP' }), tn = S.headScoreHtml(g, 'tennis', { label: 'A vs B' }); return [/hsc fin/.test(f) && /FINAL<\/span> RIV 81-77 LKP/.test(f) && pre === '' && tn === '', `${f} | ${pre} | ${tn}`]; });
  T('8c. the head\'s clock ticks with the body\'s (tickLiveNow reads ui.head\'s .gclk too)', () => [/ui\.head\.querySelectorAll\('\.hgclk'\)/.test(SRC), '']);
  T('9a. an explainer is open the first 3 minutes after first sight, then one line with "▸" — its words kept in the page, hidden', () => {
    const h1 = S.exFold('t1', 'why', 'The words.', 'How', '');
    return [/aria-expanded="true"/.test(h1) && /▾ How/.test(h1) && /<div class="exw">The words\.<\/div>/.test(h1), h1];
  });
  T('9b. …later (the first sight 4 minutes back) folded: ▸ and hidden', () => { let L = null; try { L = load(['exFold'], { exSeen: { t2: Date.now() - 4 * 60000 } }, { file: FILE }); } catch (e) { return [false, e.message]; } const h = L.exFold('t2', 'why', 'The words.', 'How'); return [/aria-expanded="false"/.test(h) && /▸ How/.test(h) && /<div class="exw" hidden>The words\.<\/div>/.test(h), h]; });
  T('9c. the Live board, 📈, 🔧 and the picker fold theirs; a tap opens one (exFold in onClick)', () => [["exFold('lb',", "exFold('record',", "exFold('diag',", "exFold('pick',", "if (a === 'exFold')"].every(x => SRC.includes(x)), '']);
  T('9d. the Results tab doesn\'t say where the review stands twice (finalNow leaves reviewTxt to the strip there)', () => [/view\.tab === 'results' \? \(settles \?/.test(SRC), '']);
  T('10. a paused reading holds still (no pulse, ❚❚) and Resume is the main button', () => [/:is\(\.working,\.wait\)\.paused i::before\s*\{\s*content:\s*'❚❚'/.test(CSS) && /animation:\s*none/.test(rule(':is(.working,.wait).paused i')) && /<button class="btn primary" data-act="resumeRead"/.test(SRC) && /class="working\$\{pausedCls\(\)\}"/.test(SRC), rule(':is(.working,.wait).paused i')]); // (1.82.0, the look: one rule for the working line and for a first reading's page)
  T('11. the picks step in plain words — no "(reading is locked)"', () => [!/reading is locked/.test(SRC) && SRC.includes("Picking against the lines — the reading itself is done"), '']);
  T('12. the yes / no table names its column ("Reading", not an empty head over "No 94%")', () => [SRC.includes(`<th>The reading's own chances</th><th title="the reading's own chance of each question's answer — no odds">Reading</th>`), '']);
  T('13. "coin flip" on a tile at a normal weight', () => [/font-weight:\s*500/.test(rule('.tile .v > span.dim')), rule('.tile .v > span.dim')]);
  T('14. Wait for the drop: a line a total, wrapping, no "·" between them', () => [/flex-basis:\s*100%/.test(rule('.scalpcall .scr')) && /display:\s*none/.test(rule('.scalpcall .scs')) && /<span class="scr">/.test(SRC), rule('.scalpcall .scr')]);
  T('15. the results notice on a phone at the foot, clear of the panel\'s head and its folded button', () => [/\.nw\.ph\{bottom:calc\(124px/.test(SRC) /* (1.81.0: above the round button — 64 beside the pill before; 1.82.0, the look: 12 px above it, 8 before) */ && !/\.nw\.ph\{bottom:auto;top:/.test(SRC), '']);
  T('16a. a list game being read says its step once: "Reading both teams…", never "reading… · Reading both teams"', () => { const a = S.mxStateTxt({ state: 'reading…', step: 'Reading both teams' }), b = S.mxStateTxt({ state: 'waiting', step: '' }); return [a === 'Reading both teams…' && b === 'waiting', `${a} | ${b}`]; });
  T('16b. a list\'s scores never break across lines (.mxsc), a game\'s legs hang under it (.mxlg)', () => [/nowrap/.test(rule('.mxsc')) && /border-left/.test(rule('.mxlg')) && /<span class="mxsc">/.test(SRC), rule('.mxlg')]);
  T('17. the picker: no second "Pick games to read" under the head; the sports by family; a picked game marked', () => { const o = S.pickSportOrder(); return [!SRC.includes('<div class="sec">Pick games to read</div>') && o.indexOf('nba') < o.indexOf('wnba') && o.indexOf('wnba') < o.indexOf('nfl') && o.indexOf('ncaaw') < o.indexOf('nhl') && /<div class="row\$\{on \? ' sel' : ''\}">/.test(SRC) && /inset 3px 0 0/.test(rule('.row.sel')), o.join(',')]; });
  T('18. ⚙ in groups, every box one size', () => [['Readings', 'Alerts &amp; saved files', 'Late news &amp; the background', 'The panel', 'Learning &amp; the live clock', 'Your bar &amp; budget'].every(x => SRC.includes(`<div class="sec sg">${x}</div>`)) && /width:44px;height:26px/.test(rule('label.chk input[type=checkbox]')) /* (1.82.0, the look: the same checkbox drawn as a switch, 44 x 26 on every device — 15 px, 18 on a phone, before) */ && (CSS.match(/input\[type=checkbox\]\s*\{[^}]*\b(?:width|height)\s*:/g) || []).length === 1, rule('label.chk input[type=checkbox]')]);
  T('19. "Same call" wraps as a sentence, its ▸ at the right', () => [/display:block/.test(rule('.sfd>.rkh')) && /position:absolute/.test(rule('.sfd>.rkh .cv')), rule('.sfd>.rkh')]);
}
done();
