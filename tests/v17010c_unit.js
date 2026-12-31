// (the visual review of 1.95.0, its 10: no long dash in the panel's own words: "Live: now", "Final: actual", a comma or a full stop elsewhere)
// 1.70.10 (c) — the design pass on the live projections view (Dec 20 2026; the owner: "Run the Impeccable design upgrades across … the live
// projections view …: zero horizontal overflow, cramped pills, or buried primary numbers … Cut dense prose and visual clutter"). Drawing only:
// no number, no read, nothing new to Claude, Edge, the review, the learners or the problem log; the ★ elements stay .nolog. Every check below
// is wrong on the build before (RP_FILE=<its copy>, e.g. the base `c169747`), but the guard.
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + e.message]; } check(what, !!r[0], r[1]); };
const a0 = SRC.indexOf('const CSS = `'), CSS = a0 > 0 ? SRC.slice(a0, SRC.indexOf('\n  `;', a0)) : '';
const rules = []; { const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(CSS))) rules.push([m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' '), m[2]]); }
const rule = sel => rules.filter(([s]) => s === sel).map(([, b]) => b).join(';');
const fnSrc = head => { const i = SRC.indexOf(head); if (i < 0) return ''; const j = SRC.indexOf('\n  }\n', i); return SRC.slice(i, j < 0 ? i + 4000 : j); };
const has = n => new RegExp(`(?:const|let|function)\\s+${n.replace(/^~/, '')}\\b`).test(SRC);
const L = (names, store = {}) => load(names.filter(has), store, { file: FILE });
const txt = h => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

T('0. (guard) the stylesheet is read', () => [CSS.length > 20000 && rules.length > 500, `${CSS.length} chars`]);

// c1 — the player tables: the name column sticky, never crushed; on a phone "· N props" its own line
T('c1a. a table\'s first column is sticky on the left, on the card\'s ground, its corner above the rows', () => { const r = rule('.tbl td:first-child,.tbl th:first-child'); return [/position:sticky/.test(r) && /left:0/.test(r) && /background:var\(--card\)/.test(r) && /z-index:2/.test(rule('.tbl thead th:first-child')), r]; });
T('c1b. a player\'s name cell keeps 7.5em (NFL\'s six columns crushed names to three lines)', () => [/min-width:7\.5em/.test(rule('.tbl td:has(>.pl)')), rule('.tbl td:has(>.pl)')]);
T('c1c. "· 2 props" is its own small line under the name (1.82.0, the look: on every device — the row has his face beside both)', () => [/display:block/.test(rule('.tbl td:first-child>.dim.small')), '']);
T('c1d. the ▸ never stands alone on a line: it leads the small line under the name, and with no such line stays with the name (a no-break space before it) — ▾ once open, both ways (1.82.0, the look)', () => [/content:"▸ "/.test(rule('.tbl .pl~.dim.small::before')) && /content:"▾ "/.test(rule('.tbl .pl[aria-expanded=true]~.dim.small::before')) && /\.tbl \.pl:not\(:has\(~\.dim\.small\)\)::after\{content:'\u00a0▸'/.test(CSS) && /content:'\u00a0▾'/.test(CSS), '']);

// c9 — the name cell the 36 px tap on a phone (the button's ::before over the sticky cell), the desktop as it was
T('c9. on a phone the player row is 36 px and the whole name cell taps his button', () => [/height:36px/.test(rule('.wrap.ph .tbl td:has(>.pl)')) && /position:absolute/.test(rule('.wrap.ph .tbl .pl::before')) && /inset:0/.test(rule('.wrap.ph .tbl .pl::before')), '']);

// c6 — the heads: the first balanced, the others wrap on a phone ("FROM ITS SCORE" no longer squeezes "THE READING'S OWN CHANCES" into 4 lines)
T('c6. the first head balanced, the phone\'s other heads wrap', () => [/text-wrap:balance/.test(rule('.tbl thead th:first-child')) && /white-space:normal/.test(rule('.wrap.ph .tbl th')), '']);

// c2 / c7 — what a player has now, reachable by a tap: the opened row in the tables' own form, with the reading's number and range;
// before the game the reading's numbers and ranges; the phone's foot says tap, the desktop's hover
T('c2a. the opened row in play: "PTS 20 › 29.5 · read 26.4, likely 13–42" — now › on track for, the reading and its range', () => { const s = SRC; return [/`\$\{esc\(v\.nowTxt\)\} › \$\{projNumHtml\(v\.have/.test(s) && /\$\{rdTxt\(st\[c\]\)\}/.test(s) && /Live, from Real\\'s box, now › on track for:/.test(s), '']; });
T('c2b. the cells keep the projection alone, "has N now" in their title (1.28)', () => [/<td title="has \$\{esc\(v\.nowTxt\)\} now/.test(SRC), '']);
T('c7a. before the game the opened row gives the reading\'s numbers and their likely range', () => [/The reading's numbers and their likely range:/.test(SRC), '']);
T('c7b. the foot: on a phone "tap … what he has now and each number\'s likely range", on the desktop "hover"', () => [/what he has now and each number\\'s likely range/.test(SRC) && /' · hover a number for its likely range'/.test(SRC), '']);

// c15 — the colours of the live numbers said
T('c15. the live legend says green is above the reading, red below', () => [/<span class="g-a">green<\/span> above the reading, <span class="g-f">red<\/span> below/.test(fnSrc('function projLive(')), '']);

// c8 — Running ahead / behind: one player a line
T('c8. Running ahead / behind: a player a line, "now › on track for (read)" said by each heading', () => { const f = fnSrc('function pmvHtml('); return [/const one = x => `<div><b>/.test(f) && /now › on track for \(read\)/.test(f) && !/<br>/.test(f), '']; });

// c13 — the players on with no projection: the count first, the names one tap away
{
  const S = L(['notProjHtml', 'cur', 'view']);
  T('c13. "On, with no projection in this reading: 3 players" — the names and minutes folded, all still in the page', () => {
    if (!S.notProjHtml) return [false, 'no notProjHtml'];
    const b = (f, l, id, m) => ({ player: { firstName: f, lastName: l, id }, teamId: 1, statValues: [{ label: 'MIN', value: m }] });
    S.cur.liveBox = [b('Ann', 'Ames', 1, 17), b('Bo', 'Bell', 2, 12), b('Cy', 'Cole', 3, 9)];
    const h = S.notProjHtml([], { final: false }, '');
    return [/On, with no projection in this reading: 3 players/.test(txt(h)) && /<div class="exw" hidden>Ann Ames \(17 min\), Bo Bell \(12 min\), Cy Cole \(9 min\)\.<\/div>/.test(h) && /data-act="exFold"/.test(h), h];
  });
}

// c4 / c5 — "Wait for the drop": the explanation folds; Real's line said once when it is the same for every row
T('c4. the explanation under the rows is an exFold ("How this works"), its words as they were', () => { const f = fnSrc('function scalpHtml('); return [/\$\{exFold\('drop', 'dim small msg', `A total is a pick only at/.test(f) && /No price, no odds\.`, 'How this works'\)/.test(f), '']; });
T('c5a. "None of Real\'s lines …" the same on every row: once under the rows ("any of these totals"), out of each row', () => { const f = fnSrc('function scalpHtml('); return [/nones\.every\(x => x === nones\[0\]\)/.test(f) && /'on these totals'/ /* (1.84.27: "Real has no single line on this total right now." — its words, no read time) */.test(f) && /z\.h = z\.h\.replace\(NONE_RE, ''\)/.test(f) && /\$\{oneNone\}/.test(f), '']; });
T('c5b. …and only for two rows or more, each row its own otherwise; the sentence still drawn per row by dropLines', () => [/rows\.length > 1 && nones\[0\]/.test(fnSrc('function scalpHtml(')) && /Real has no single line on this total right now\./.test(fnSrc('function dropLines(')), '']);
{
  // the regex scalpHtml uses, against dropLines' own sentence
  const m = /const NONE_RE = (\/.*?\/), nones/.exec(SRC);
  T('c5c. the rows\' regex finds dropLines\' sentence, read time and all', () => { if (!m) return [false, 'no NONE_RE']; const re = eval(m[1]); return [re.test('<div class="why dim small nolog">Real has no single line on this total right now.</div>'), m[1]]; });
}
T('c14. the combo teasers sit clear of the drop box\'s border', () => [/margin-top:6px/.test(rule('.watch.scalp+.sgpteaser')), '']);

// c10 / c16 — the LIVE line: its extras by class, at 12 px on a phone; the box tighter with the head's score, the first extra beside LIVE
T('c10a. no LIVE extra row carries an inline style', () => [!/class="(?:lgs|stlg|brkw|brkp|nhw|fdw)" style=/.test(SRC) && !/csw" style=/.test(SRC), '']);
// (1.70.10, the merge: the LIVE line's rows at the tiles' row size — 12 px on a desktop (b10), 12.5 on a phone — one size for one kind of row across the areas; 11 / 12 px in c's own build)
T('c10b. the rows\' style in the stylesheet (1.82.0, the look: one quiet line, 13 px dim, its rows after one another with a dot between; at a break a card, the break words 15 px bold on a line of their own)', () => [/font-size:13px/.test(rule('.live')) && /color:var\(--dim\)/.test(rule('.live')) && rules.some(([s, b]) => /^\.live>:is\([^)]*\.lgs[^)]*\)~:is\([^)]*\.fdw\)::before$/.test(s) && /content:" · "/.test(b)) && ['.live>.brkw', '.live>.brkp'].every(k => rules.some(([x, b]) => x.split(',').some(y => y.trim() === k) && /display:block/.test(b))) /* (1.83.0: the two written out — a list at a selector's end is slow to match) */ && /font-size:15px;font-weight:650/.test(rule('.live>.brkw')), '']);
T('c10c. the rows\' order as the tests read it (lgs → fd → cs → nhl, then </div>; stl before brk)', () => [/\$\{lgsHtml\([^]*?\$\{fdLiveHtml\([^]*?\$\{csLiveHtml\([^]*?\$\{nhlLiveHtml\([^`]*?\)\}<\/div>/.test(SRC) && /\$\{stlHtml\(g0, sp0\)[^]*?\$\{brkHeadHtml\(/.test(SRC), '']);
T('c16a. with the head\'s score its own is not said again, nor LIVE (1.82.0, the look: no box at all; a tighter one before)', () => [/display:none/.test(rule('.live[data-hs]>:is(i,.lv,.sep)')) && !/border|background/.test(rule('.live')), [rule('.live'), rule('.live[data-hs]>:is(i,.lv,.sep)')]]);
T('c16b. …and its rows run on as one text (1.82.0, the look: a line each before)', () => [!/flex/.test(rule('.live')) && !rules.some(([s, b]) => /^\.live>:is\(/.test(s) && /flex-basis/.test(b)), '']);

// c17 — the final: the boxed score hidden where the head has it ("FINAL RIV 112-118 LKP"), "after overtime" kept
T('c17a. the final\'s line carries data-hs when the head shows the score', () => [/<div class="live fin"\$\{hsOn \? ' data-hs' : ''\}>/.test(SRC) && SRC.indexOf('const hsOn = ') < SRC.indexOf('const finalNow = '), '']);
T('c17b. at a final "after overtime" stays, and the box with it', () => [/display:inline/.test(rule('.live.fin[data-hs]>.per')) && /display:block/.test(rule('.live.fin[data-hs]:has(>.per)')) /* (1.82.0: a line of text, no flex box) */, '']);

// c11 / c12 — the ★ row and a card's head on a phone (layout only; .nolog and the marks' data as they were)
T('c11. a ★ row\'s "took at …" whole on its own line, on every device', () => [/display:grid;grid-template-columns:18px minmax\(0,1fr\) auto auto/.test(rule('.mbr')) && /grid-area:2\/2/.test(rule('.mbr>.small')), '']); // (1.82.0, the look: a row a mark — ★, the pick over "took at …", its chance now, ✕ — in a grid: the second line of the pick's own column; a wrapped line on a phone alone before)
T('c12. on a phone the name leads every card (the kept chip after the line), the line never split', () => [/order:9/.test(rule('.wrap.ph .lbl>.badge2')) && /white-space:nowrap/.test(rule('.wrap.ph .lbl>:is(.over,.under,b:has(>:is(.over,.under)))')), '']);

done();
