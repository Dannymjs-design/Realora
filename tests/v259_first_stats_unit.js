// 1.87.0 — four words of the owner's of Dec 29 2026: every hit rate in its colour ("make the percentages on h2h and szn color coded like it is for l10 etc always. For everything"), the first page Stats ("for Mobile and desktop the first page it should start at is
// stat explorer") — the page itself in tests/v259_first_page.js, a browser —, and the soccer Real doesn't have among the night's games (tests/v253_more_matches_unit.js 2a to 2d3, tests/v254_more_stats_unit.js 11). RP_FILE=<another copy>: 1.86.3 fails 1a to 2b.
'use strict';
const fs = require('fs'), path = require('path'), { check, done, load } = require('./_script'), SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8'), J = JSON.stringify;
const T = async (n, f) => { let ok = false, d; try { [ok, d] = await f(); } catch (e) { d = String((e && e.stack) || e).slice(0, 400); } check(n, !!ok, d); };
(async () => {
  const S = load(['sxCl', 'confClass', 'settings', '~nvFirst', 'view'], {}, { src: SRC });
  await T('1a no rate is grey: 0 to 100 % each has one of the cards\' own colours, 45 to 59 % orange', () => { const L = Array.from({ length: 101 }, (_, i) => S.sxCl(i)); return [L.every(c => /^g-[a-z]$/.test(c)) && [45, 50, 59].every(i => L[i] === 'g-d') && L[60] === S.confClass(60) && L[44] === S.confClass(44) && L[80] === S.confClass(80) && L[59] !== L[30], L.join()]; });
  await T('1b nothing takes a rate\'s colour away any more: not few games, not a window that isn\'t the one picked', () => { const i = SRC.indexOf('  function sxKpiHtml('), b = SRC.slice(i, SRC.indexOf('\n  }\n', i)); return [i > 0 && /cls = pc == null \? 'na' : sxCl\(pc\)/.test(b) && !/'(?:mi|few|dull)'/.test(b) && !/\.sxsp[^{}]*\.few\{[^}]*color/.test(SRC), b.match(/cls = [^,;]*/)]; });
  await T('2a the panel starts on Stats as it comes (no box to find in ⚙), and a tab begins there once', () => [/onStats: true, saver: true \}/.test(SRC) && typeof S.nvFirst === 'function' && !/data-set="onStats"/.test(SRC), typeof S.nvFirst]);
  await T('2b …every place a page can start from asks for it: a game opened, a page with none, the panel unfolded', () => { const f = n => { const i = SRC.search(new RegExp(`\\n  (?:async )?function ${n}\\(`)); return SRC.slice(i, SRC.indexOf('\n  }\n', i)); }; return [/nvFirst\(\)/.test(f('activate')) && /nvFirst\(\)/.test(f('showPinned')) && /nvNew/.test(f('panelFlip')) && /nvNew = false/.test(SRC), [f('activate').length, f('showPinned').length, f('panelFlip').length]]; });
  done();
})();
