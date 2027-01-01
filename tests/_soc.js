// Soccer's own clock (the added time played like any other minute, when goals, shots and cards come, what the score does by the minutes
// left, the spread in play) taken out again, for the tests that compare soccer's prices with an older version: they still show that
// nothing ELSE changed. The clock itself is checked in its own file. A script without it is left alone.
function noSoc(src) {
  if (!src.includes('  const SOC_RT = {')) return src;
  const put = (a, b) => { const n = src.split(a).length - 1; if (!n) return; /* (1.98.0: a line of the game view, gone with it) */ if (n !== 1) throw new Error(`_soc.js: ${n} × ${a.slice(0, 90)}`); src = src.replace(a, () => b); };
  put('const SOC_ADD = [3, 6],', 'const SOC_ADD = [2, 4],');
  src = src.replace(/  const stateMult = \(mine, theirs, left = 99\) => \{[^\n]*\n/, '  const stateMult = (mine, theirs) => { const d = mine - theirs, st = [[1, 1], [0.9, 1.07], [0.8, 1.03]][Math.min(2, Math.abs(d))]; return d > 0 ? st[0] : d < 0 ? st[1] : 1; };\n');
  put("  const goalCurve = x => socCurve('goal', Math.max(0, Math.min(1, x)));", '  const goalCurve = x => Math.pow(Math.max(0, Math.min(1, x)), 1.15);');
  put('  const RATE_K = { soccer: { pre: 10, live: 16 } };', '  const RATE_K = { soccer: { pre: 10, live: 4 } };');
  put("[f0 >= 0.97 && fNow >= 0.995 ? 'pre' : 'live']", "[f0 >= 0.97 && a + h === 0 ? 'pre' : 'live']");
  put('  function socShare(kd, game, f0, live) {\n', "  function socShare(kd, game, f0, live) {\n    { const f = baseClamp(fracLeftRaw(game, 'soccer'), f0, 'soccer'), w = kd === 'goal' ? x => 1 - goalCurve(1 - x) : x => x, a = w(f), b = w(f0); return { at: null, f: a, f0: b, k: b > 1e-6 ? Math.min(1, a / b) : 0 }; }\n");
  put('  function socPl(B, mk, op = null) {', '  function socPl(B, mk, op = null) { return 1;');
  put("    if (sp === 'soccer') { const w = socWt(", "    if (0) { const w = socWt(");
  put("secs: sport === 'soccer' ? Math.round(socPlay(game) * 60) : +n.secs", 'secs: +n.secs');
  put('w.hl = +Math.max(0, socPlay(g) - (h === 1 ? 45 + SOC_ADD[1] : 0)).toFixed(2);', 'w.hl = +Math.max(0, socLeft(g) - (h === 1 ? 45 : 0)).toFixed(2);');
  put("socCurve(kd, win.s0), s1: socCurve(kd, win.s1) }", 'win.s0, s1: win.s1 }');
  put("if (sport === 'soccer' && by === 'clock' && cur.game) { try {", 'if (0) { try {');
  return src;
}
module.exports = { noSoc };
