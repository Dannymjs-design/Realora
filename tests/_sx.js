// tests/_sx.js — the script with the stat explorer (🔍, 1.71.0) cut out: its engine and its page, whole, by their own marks, the twenty-two names the
// rest of the script calls put back as nothing. What is left is this very script without the explorer — the base a test compares with to show
// that the explorer changes nothing but its own page (tests/v171_sx_guard_unit.js), whatever else a later version changes.
'use strict';
const OUT = { SX_SPN: '{}', sxAct: '() => {}', sxAside: 'null', sxAvEv: '() => {}', sxBarShow: '() => {}', sxCover: '() => {}', sxDeco: '() => {}', sxDraw: '() => {}', sxFromEl: '() => {}', sxHeadDeco: '() => {}', sxHeadFit: '() => {}', sxHvOn: '() => {}', sxInput: '() => {}', sxLineType: '() => {}', sxMdPut: '() => {}', sxPin: "() => ''", sxPlLink: "() => ''", sxPvOn: '() => {}', sxQuit: '() => {}', sxSel: '() => {}', sxUncover: '() => {}', sxUnder: 't => t' };
const A0 = '  /* 1.71.0 — the stat explorer: engine (', A1 = '  /* ---- 1.71.0 — the stat explorer: engine (end) */\n', B0 = '  /* 1.71.0 — the stat explorer: the page (', B1 = '  function renderInner() {\n';
/** → { src, cut: the lines taken out, left: the explorer's names still called by what is left (none, or the cut is no longer whole) }, or null
 *  for a script with no explorer. */
const noSx = src => {
  const a0 = src.indexOf(A0), a1 = src.indexOf(A1), b0 = src.indexOf(B0), b1 = src.indexOf(B1);
  if (a0 < 0 && b0 < 0) return null;
  if (!(a0 > 0 && a1 > a0 && b0 > a1 && b1 > b0) || src.indexOf(A0, a0 + 1) > 0 || src.indexOf(B0, b0 + 1) > 0 || src.indexOf(B1, b1 + 1) > 0) throw new Error('the explorer\'s blocks were not found by their marks');
  const eng = src.slice(a0, a1 + A1.length), page = src.slice(b0, b1), names = new Set();
  for (const m of `${eng}\n${page}`.matchAll(/^ {2}(?:async )?(?:const|let|function\*?) +(.*)$/gm)) for (const n of m[1].matchAll(/\b((?:sx|SX)[A-Z]\w*|SX_\w+|SX[PT])\b(?=\s*(?:=[^=>]|,|\(|;))/g)) names.add(n[1]);
  const stub = `  let ${Object.entries(OUT).map(([n, f]) => `${n} = ${f}`).join(', ')}; // (the explorer cut out: tests/_sx.js)\n`;
  const rest = src.slice(0, a0) + stub + src.slice(a1 + A1.length, b0) + src.slice(b1);
  const code = rest.split('\n').filter(l => !/^\s*(?:\/\/|\*|\/\*)/.test(l)).join('\n').replace(stub, '');
  const left = [...names].filter(n => !(n in OUT) && n !== 'SX_SOFT' && new RegExp(`\\b${n}\\b`).test(code.replace(/\/\/ .*$/gm, '')));
  return { src: rest, cut: eng.split('\n').length + page.split('\n').length, left };
};
module.exports = { noSx };
