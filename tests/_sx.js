// tests/_sx.js — the script with the stat explorer (🔍, 1.71.0) cut out: its engine and its page, whole, by their own marks, the twenty-two names the
// rest of the script calls put back as nothing. What is left is this very script without the explorer — the base a test compares with to show
// that the explorer changes nothing but its own page (tests/v171_sx_guard_unit.js), whatever else a later version changes.
// 1.81.0: the main screen (Tonight, `hm*`) is the same kind of page, only to look at, and is cut out with it, its engine and its page by their
// own marks. The names of the two that the rest calls — what hears Real's lists, 📈's room, the folded button, the search field, and the ★ lines
// to Edge, which read a market with the explorer's own words — are the second list: a new one goes there by hand, after a look at who calls it.
'use strict';
const OUT = { nxIdOf: '() => null' /* (feedback batch, Dec 27 2026: a golfer's id by his name) */, SX_SPN: '{}', sxAct: '() => {}', sxAside: 'null', sxAvEv: '() => {}', sxBarShow: '() => {}', sxCover: '() => {}', sxDeco: '() => {}', sxDraw: '() => {}', sxFromEl: '() => {}', sxHeadDeco: '() => {}', sxHeadFit: '() => {}', sxHvOn: '() => {}', sxInput: '() => {}', sxLineType: '() => {}', sxMdPut: '() => {}', sxPair: '() => {}', sxPin: "() => ''", sxPlLink: "() => ''", sxPvOn: '() => {}', sxQuit: '() => {}', sxSel: '() => {}', sxUncover: '() => {}', sxUnder: 't => t' };
Object.assign(OUT, { sxAsk: '() => null', sxStats: '() => []', sxFam: "() => ''", sxCarry: '() => ({})', sxRowLine: '() => null', sxSideIn: '() => null', sxNoNames: "() => ({ t: '' })", sxCutPart: '() => ({})', sxWords: "() => ({ w: '' })", sxPickN: "() => ({ w: '' })", SX_NUMW: '/$^/', // (the ★ lines to Edge)
  sxFx: '() => {}', sxGoTop: '() => {}', sxUl: 'null', sxStart: '() => {}', sxOpen: '() => {}', sxGo: '() => {}', sxSkDraw: '() => {}', sxSvDraw: '() => {}', sxSvGo: 'null', // (the search field, the folded button, the explainer of a page with no game, the schedule's sheet; 1.83.6: the box a page is kept with, and a kept row's tap named in the stylesheet)
  sxInReport: "() => ''" /* (1.84.5: the insights' line in 🔧) */, sxSrReport: "() => ''", nxHear: '() => {}' /* (1.84.14: the search's own line in 🔧, and the names it hears in Real's answers) */, sxResolve: '() => null', sxFace: "() => ''", sxTile: "() => ''", sxAvW: 'new Map()', sxAvPut: '() => {}', SX_SOLO: 'new Set()' }); // (1.82.0, the look: a prop's photo with its side's colour, the head's two logos and a list's, drawn once the page is — lkFace, lkHead, lkGame)
const HM = { ownNum: '() => null' /* (1.84.57: our own number for a player's stat, asked from the readings' side: with no main screen there are no rows for it) */, hmHear: '() => {}', hmTrim: '() => 0', hmShown: '() => false', hmHomeAt: 'false', hmHoldGame: '() => false', hmKick: '() => {}', hmBar: '() => {}', hmAct: '() => {}', tgCurHtml: "() => ''" /* (1.84.55: the time of the season on the game's own page) */ }, HMB = ['engine', 'the page'].map(w => [new RegExp(`^  /\\* [\\d.]+ — the main screen(?: \\("Tonight"\\))?: ${w}\\b`, 'm'), new RegExp(`^  /\\* ---- [\\d.]+ — the main screen: ${w} \\(end\\) \\*/\\n`, 'm')]);
// 1.84.13: the day's recommended picks (`dn*`; 1.84.57: and our numbers kept from before a game, `pg*`, and what they learn, `mis*`, right behind them) are chosen from the main screen's own numbers: their block goes out with it, the names ⚙, 📈 and 🔧 call put back as nothing.
const DN0 = "  /* 1.84.13 — the day's recommended picks", DN1 = '  /* 1.58 — my bets. The panel knew what it showed', DN = "  const dnSoon = () => {}, dnReport = () => '', dnRecHtml = () => '', dnSetTxt = () => '', dnWhyTxt = () => '', DN_MAX = 0, DN_PER = 0, DN_READS = 0, pgLand = () => {}, pgHtml = () => '', pgTrim = () => 0, misF = () => 1, misPct = () => '', rpnSee = () => {}, rpnBtn = () => '', rpnCard = () => '', rpnMiss = () => '', rpnDiag = () => '', rpnAct = () => {};\n";
const noDn = src => { const a = src.indexOf(DN0), b = src.indexOf(DN1, a); if (a < 0) return src; if (b < 0 || src.indexOf(DN0, a + 1) > 0) throw new Error('the day\'s notes were not found by their marks'); return src.slice(0, a) + DN + src.slice(b); };
// 1.85.0: More matches (`mm*`) is a page of the same place, drawn with the main screen's and the explorer's own parts: its block goes out with them, the names the panel's draw and taps call put back as nothing.
const MM0 = '  /* 1.85.0 — More matches: soccer Real', MM1 = '  /* ---- 1.85.0 — More matches (end) */\n', MMS = '  const mmDraw = () => {}, mmHead = () => {}, mmAct = () => {}, mmEs = () => false;\n';
const noMm = src => { const a = src.indexOf(MM0), b = src.indexOf(MM1, a); if (a < 0) return src; if (b < 0 || src.indexOf(MM0, a + 1) > 0) throw new Error('More matches was not found by its marks'); return noS2(src.slice(0, a) + MMS + src.slice(b + MM1.length)); };
// 1.86.0: the second source of a college side's games (`s2*`) serves those two places alone, and goes out with them.
const S20 = '  /* 1.86.0 — a second source for a college side', S21 = '  /* ---- 1.86.0 — a second source (end) */\n', noS2 = src => { const a = src.indexOf(S20), b = src.indexOf(S21, a); if (a < 0) return src; if (b < 0 || src.indexOf(S20, a + 1) > 0) throw new Error('the second source was not found by its marks'); return src.slice(0, a) + src.slice(b + S21.length); };
/** The main screen's two blocks out → { src, cut: its lines, names } (a script without one: as it is). */
const noHm = src0 => { const names = new Set(); let cut = 0, src = noMm(noDn(src0));
  for (const [A, E] of HMB) { const a = src.search(A), e = E.exec(src); if (a < 0 && !e) continue; if (a < 0 || !e || e.index < a) throw new Error('the main screen\'s blocks were not found by their marks'); const b = src.slice(a, e.index + e[0].length); cut += b.split('\n').length; for (const m of b.matchAll(/^ {2}(?:async )?(?:const|let|function\*?) +(.*)$/gm)) for (const n of m[1].matchAll(/\b(hm[A-Z]\w*|HM_\w+|HM)\b(?=\s*(?:=[^=>]|,|\(|;))/g)) names.add(n[1]); src = src.slice(0, a) + src.slice(e.index + e[0].length); }
  return { src, cut, names }; };
const A0 = '  /* 1.71.0 — the stat explorer: engine (', A1 = '  /* ---- 1.71.0 — the stat explorer: engine (end) */\n', B0 = '  /* 1.71.0 — the stat explorer: the page (', B1 = '  function renderInner() {\n';
// 1.84.57: the player estimate's own maths and tables are shared (the readings' side asks for our number too): they stand inside the explorer's engine between their own marks and are left in, with the few names of the two pages they call put back as nothing.
const N0 = '  /* ==== shared: the player estimate', N1 = '  /* ==== shared: the player estimate (end) */\n', NEU = { sxGridPos: "() => ''", hmGames: '() => []', HM_AHEAD: '[]', hmB: '() => ({ va: new Map() })', hmTG: '() => []' };
const shared = eng => { const i = eng.indexOf(N0), j = eng.indexOf(N1); if (i < 0) return ''; if (j < i) throw new Error('the shared estimate was not found by its marks'); return eng.slice(i, j + N1.length); };
/** → { src, cut: the lines taken out, left: the explorer's names still called by what is left (none, or the cut is no longer whole) }, or null
 *  for a script with no explorer. */
const noSx = src0 => {
  const h = noHm(src0), src = h.src;
  const a0 = src.indexOf(A0), a1 = src.indexOf(A1), b0 = src.indexOf(B0), b1 = src.indexOf(B1);
  if (a0 < 0 && b0 < 0) return null;
  if (!(a0 > 0 && a1 > a0 && b0 > a1 && b1 > b0) || src.indexOf(A0, a0 + 1) > 0 || src.indexOf(B0, b0 + 1) > 0 || src.indexOf(B1, b1 + 1) > 0) throw new Error('the explorer\'s blocks were not found by their marks');
  const eng = src.slice(a0, a1 + A1.length), page = src.slice(b0, b1), names = new Set(h.names), neu = shared(eng), of = (x, f) => { for (const m of x.matchAll(/^ {2}(?:async )?(?:const|let|function\*?) +(.*)$/gm)) for (const n of m[1].matchAll(/\b((?:sx|SX)[A-Z]\w*|SX_\w+|SX[PT])\b(?=\s*(?:=[^=>]|,|\(|;))/g)) f(n[1]); };
  of(`${eng.replace(neu, () => '')}\n${page}`, n => names.add(n)); of(neu, n => names.delete(n)); // (what is shared is still there to be called)
  const all = { ...OUT, ...(h.cut ? HM : {}), ...(neu ? NEU : {}) }, stub = `  let ${Object.entries(all).map(([n, f]) => `${n} = ${f}`).join(', ')}; // (the explorer cut out: tests/_sx.js)\n`;
  const rest = src.slice(0, a0) + stub + neu + src.slice(a1 + A1.length, b0) + src.slice(b1);
  const code = rest.split('\n').filter(l => !/^\s*(?:\/\/|\*|\/\*)/.test(l)).join('\n').replace(stub, '');
  const left = [...names].filter(n => !(n in all) && n !== 'SX_SOFT' && new RegExp(`\\b${n}\\b`).test(code.replace(/\/\/ .*$/gm, '')));
  return { src: rest, cut: eng.split('\n').length + page.split('\n').length + h.cut, left, neu };
};
module.exports = { noSx };
