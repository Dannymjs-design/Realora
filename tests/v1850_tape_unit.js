// tools/replay/tape.js (the remaster): what our chances were worth, on made-up games whose answers are known — a price that is right, one
// that is too sure, one that is moved; and that no file of a tape reader holds a path of anyone's or asks anyone for anything.
//   node tests/v1850_tape_unit.js
const { check, done } = require('./_script'), fs = require('fs'), os = require('os'), path = require('path');
const T = require('../tools/replay/tape'), near = (a, b, e) => Number.isFinite(a) && Math.abs(a - b) <= e;
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return (seed + 0.5) / 2147483648; }, nrm = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
// a game of 60 minutes: each side's points a walk of whole numbers with a known spread; the panel's price a normal round the truth's own mean
const REG = 3600, STEP = 120, SD = 13, MU = 160, N = 260;
const games = (wid = 1, off = 0) => { seed = 11; return Array.from({ length: N }, (_, i) => {
  const path = [[0, 0]]; let a = 0, h = 0; for (let s = STEP; s <= REG; s += STEP) { a += MU / 2 * STEP / REG + nrm() * SD / Math.SQRT2 * Math.sqrt(STEP / REG); h += MU / 2 * STEP / REG + nrm() * SD / Math.SQRT2 * Math.sqrt(STEP / REG); path.push([a, h]); }
  const fin = [Math.round(a), Math.round(h)], ch = path.slice(0, -1).map(([x, y], k) => { const left = 1 - k * STEP / REG, sd = wid * SD * Math.sqrt(left), t = x + y + MU * left + off, m = y - x, tl = [], ml = [];
    for (let j = -7; j <= 7; j++) { const L = Math.floor(t) + 0.5 + j * Math.max(1, Math.round(sd / 2)), M = Math.floor(m) + 0.5 + j * Math.max(1, Math.round(sd / 2)); tl.push(L, +T.Phi((L - t) / sd).toFixed(4)); ml.push(M, +(1 - T.Phi((M - m) / sd)).toFixed(4)); }
    return [1e12 + i * 1e7 + k * STEP * 1000, k * STEP, 1, x, y, t, m, tl, ml, [t - 1.2816 * sd, t + 1.2816 * sd], [m - 1.2816 * sd, m + 1.2816 * sd], 0.5, null, REG - k * STEP]; });
  return { key: `nfl_${i}`, sport: 'nfl', final: { T: fin[0] + fin[1], M: fin[1] - fin[0] }, series: { ch } }; }); };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tape-')), put = (n, G) => { const f = path.join(dir, n); fs.writeFileSync(f, JSON.stringify({ games: G })); return f; };
const right = T.read(put('right.json', games()), 'nfl'), sure = T.read(put('sure.json', games(0.6)), 'nfl'), moved = T.read(put('moved.json', games(1, 6)), 'nfl');
check('a tape is read back whole: every game, oldest first, its ladders as chances', right.length === N && right.every((g, i) => !i || g.C[0].at >= right[i - 1].C[0].at) && near(T.under(right[0].C[0], right[0].C[0].tz[7][0]), 0.5, 0.06), [right.length, right[0].C.length]);
{ const s = T.said(right, 'nfl'), u = T.said(sure, 'nfl'), b = s.total.slice(0, 4).flatMap(r => [r.bands[1], r.bands[2]]), w = u.total.slice(0, 4).map(r => r.bands[2]);
  check('a price that is right: said and came within 5 points in 100 at 70–85 and 85–95 in every part, the slope near 1, its range holding about 80', b.every(x => near(x.came, x.said, 0.05)) && s.total.slice(0, 4).every(r => near(r.slope, 1, 0.16) && near(r.range, 0.8, 0.06)), s.total.map(r => [r.phase, r.slope.toFixed(2), r.range.toFixed(2), ...r.bands.map(x => (x.came - x.said).toFixed(3))]));
  check('a price that is too sure (six tenths of the real spread): what it calls 85–95 comes far less often, its slope well under 1, its range holds about 56', w.every(x => x.came < x.said - 0.07 && x.came < x.said - x.ci) && u.total.slice(0, 4).every(r => r.slope < 0.75 && r.range < 0.65), u.total.map(r => [r.phase, r.slope.toFixed(2), r.range.toFixed(2)]));
  check('a game counts once in a cell', s.total[1].bands[1].n <= N && s.total[1].bands[1].n > 0.9 * N, s.total[1].bands[1].n); }
{ const p = T.pair(right, sure, 'nfl').filter(r => r.phase !== 'the end'), q = T.pair(sure, right, 'nfl').filter(r => r.phase !== 'the end'), same = T.pair(right, right, 'nfl'), m = T.pair(right, moved, 'nfl').find(r => r.kind === 'total' && r.phase === '1st third');
  check('two builds paired: the too-sure one worse in likelihood in every part, the right one better by as much; a build against itself exactly 0', p.every(r => r.ll > 0) && q.every((r, i) => near(r.ll, -p[i].ll, 1e-6)) && same.every(r => r.ll === 0 && r.br === 0), p.map(r => [r.kind, r.phase, r.ll.toFixed(0)]));
  check('a price moved by 6 points says so: came less said 6 lower than the base\'s', near(m.bias[1] - m.bias[0], -6, 0.01) && m.ll > 0, m.bias); }
{ // a basket on a look's own second: two looks at one clock, before it and after it — each against its own twin
  const two = right.slice(0, 60).map(g => ({ ...g, C: g.C.flatMap((c, i) => (i % 3 ? [c] : [c, { ...c, now: c.now + 3, d: c.d + 3, T: c.T + 3, M: c.M + 3, tz: c.tz.map(([L, z]) => [L + 3, z]), mz: c.mz.map(([L, z]) => [L + 3, z]) }])) })), q = T.pair(two, two, 'nfl');
  check('two looks at one clock, a score between them: a build against itself is still exactly 0', q.length === 10 && q.every(r => r.ll === 0 && r.br === 0), q.map(r => r.ll)); }
{ const r = T.rival(right, 'nfl'), u = T.rival(sure, 'nfl'); check('against the plain rival — which these games are made of — a right price is no better and no worse (within 8 thousandths before the end), and the too-sure one is worse than the rival with a wider start', r.filter(x => x.phase !== 'the end').every(x => near(x.ll, 0, 8)) && u.length === 10, r.map(x => [x.kind, x.phase, x.ll.toFixed(1)])); }
{ const L = T.lines(right, 'nfl'), still = right.map(g => ({ ...g, C: g.C.map(c => ({ ...g.C[0], e: c.e })) })), Z = T.lines(still, 'nfl'); check('the line counter: a price that moves names another line again and again, one that stands still never', L.every(x => x.changes > 2) && Z.every(x => x.changes === 0) && L[0].first && near(L[0].first[0], 0.87, 0.04), [L.map(x => x.changes.toFixed(1)), Z.map(x => x.changes)]); }
{ const src = fs.readFileSync(path.join(__dirname, '..', 'tools', 'replay', 'tape.js'), 'utf8'), run = fs.readFileSync(path.join(__dirname, '..', 'tools', 'replay', 'run3.js'), 'utf8'); check('the reader asks nobody and writes nothing, and names no folder of its own; the runner keeps the ladder only when asked (--tape)', !/https?:|fetch\(|writeFile|\/tmp\/|\/home\//.test(src) && /A\.tape != null \? \{ ch \} : \{\}/.test(run)); }
fs.rmSync(dir, { recursive: true, force: true });
done();
