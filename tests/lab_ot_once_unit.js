// The projection lab, H21 — the NBA's overtime counted once. A side's season average holds its overtimes; the model added the chance of one on top: 0.66 points a game on 393 games. The owner said yes on
// Dec 30 2026, told that the same model speaks in what Claude is told. So: the NBA's expected total 0.66 lower, half a side; its margin, its overtime chance and every other league to the digit; and in what
// Claude is sent for an NBA game only numbers, never a word; for any other league nothing at all.
//   node tests/lab_ot_once_unit.js        RP_FILE=<an older copy>: the first checks fail
// (The games and the harness are tests/v1790_payload_unit.js's, read as written up to its own comparison, as tests/v234_lead_payload_unit.js does.)
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module'), { noOti } = require('./_oti'), { load } = require('./_script');
const file = path.join(__dirname, 'v1790_payload_unit.js'), full = fs.readFileSync(file, 'utf8'), end = full.indexOf("// ---------- one request against 1.70.12's"), m = new Module(file, module); m.filename = file; m.paths = module.paths;
m._compile(full.slice(0, end).replace('body: M56(body)', 'body: body') + '\nmodule.exports = { requests, mkD, LIVE_G, check, done, T };', file);
const { requests, mkD, LIVE_G, check, done, T } = m.exports, NEW = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8'), OLD = noOti(NEW), near = (a, b, e = 1e-9) => Math.abs(a - b) < e;
const A = load(['hoopsModel'], {}, { src: NEW }), B = load(['hoopsModel'], {}, { src: OLD });
for (const live of [false, true]) {
  const d = sp => mkD(sp, live ? { live: true, game: LIVE_G[sp] } : {}), a = A.hoopsModel(d('nba'), 'nba'), b = B.hoopsModel(d('nba'), 'nba'), w = live ? 'in play' : 'before the tip';
  T(`the NBA ${w}: the expected total 0.66 lower, 0.33 a side`, () => [near(b.pre.T - a.pre.T, 0.66) && near(b.pre.a - a.pre.a, 0.33) && near(b.pre.h - a.pre.h, 0.33), [b.pre.T, a.pre.T]]);
  T(`…its margin, overtime chance and spread to the digit`, () => [near(b.pre.margin, a.pre.margin) && near(b.pre.otPts, a.pre.otPts) && b.pre.sd === a.pre.sd, [a.pre.margin, b.pre.margin]]);
  T(`…the total with its overtime is the points and that chance, once`, () => [near(a.pre.final, a.pre.a + a.pre.h + a.pre.otPts), a.pre]);
  if (live) T('…in play it takes no more than its share of the time left', () => { const x = b.live.T - a.live.T; return [x > 0 && x < 0.66 && near(a.live.h - a.live.a, b.live.h - b.live.a, 0.01), x]; });
  for (const sp of ['wnba', 'ncaam', 'ncaaw']) T(`(guard) ${sp} ${w}: to the digit`, () => { const x = JSON.stringify(A.hoopsModel(d(sp), sp)); return [x.length > 50 && x === JSON.stringify(B.hoopsModel(d(sp), sp)), x.slice(0, 80)]; });
}
const strip = s => String(s).replace(/\d+(?:\.\d+)?/g, '#');
(async () => {
  let moved = 0;
  for (const [sp, live] of [['nba', false], ['nba', true], ['wnba', false], ['ncaam', false], ['ncaam', true], ['ncaaw', false], ['nfl', false], ['nhl', false]]) {
    let X, Y; try { X = await requests(NEW, sp, { live }); Y = await requests(OLD, sp, { live }); } catch (e) { check(`${sp}: the requests could be made`, false, String(e && e.stack || e).slice(0, 300)); continue; }
    const x = JSON.stringify(X.sink), y = JSON.stringify(Y.sink), nm = `${sp} ${live ? 'in play' : 'before'}: what Claude is sent (${X.sink.length})`;
    if (sp !== 'nba') { T(`(guard) ${nm} is the same byte for byte`, () => [X.sink.length > 0 && x === y, '']); continue; }
    if (x !== y) moved++; T(`${nm}: the same words, only numbers`, () => { const p = strip(x), q = strip(y); let i = 0; while (i < p.length && p[i] === q[i]) i++; return [X.sink.length > 0 && p === q, p === q ? '' : [p.slice(i - 90, i + 90), q.slice(i - 90, i + 90)]]; });
    const G = s => (/Before tip: [^\n\\]*/.exec(s) || [''])[0]; T(`…and "Before tip" says the lower total`, () => { const n = s => +(/total ([\d.]+)/.exec(G(s)) || [])[1]; return [near(n(y) - n(x), 0.66, 0.11), [G(y).slice(0, 90), G(x).slice(0, 90)]]; });
  }
  check('the change reaches what Claude is told, as the owner was told it would', moved === 2, moved); done();
})();
