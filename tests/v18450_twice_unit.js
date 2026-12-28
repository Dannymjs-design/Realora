/* 1.84.50 — what a press doesn't change is not worked out again. On a player's page one draw asked for every part of a stat (for the insight), and the
 * memory of those answers held 18 of the sixty a page asks; and for each game of the list the whole list was counted once more, only to know how many
 * plays to ask Real for. The script is run with a counter in it; the pages of four players and two sides must be those of a script that remembers nothing, letter for letter.
 * RP_FILE=<another copy>: 3b, 4, 6, 7 and 8 are wrong on 1.84.48. */
const { SRC, world, man, side, check, done, wait, has } = require('./_sx179'), { load } = require('./_script');
const put = (s, a, b) => { if (!s.includes(a)) throw new Error(`not in the script: ${a}`); return s.replace(a, b); };
const N = { ser: [], map: 0 }; globalThis.__n47 = N;
const COUNT = put(put(SRC, '  function sxSeries0(sel, q) {', '  function sxSeries0(sel, q) { globalThis.__n47.ser.push([q.stat, q.part, q.cw, q.lens, q.sea, q.venue, q.opp, q.pn].join("|"));'), '  const sxMap = ', '  const sxMap = (...a) => { globalThis.__n47.map++; return sxMap__0(...a); }, sxMap__0 = ');
/** Its stays and its waits cut short, so the reads that follow a page's first look are in as well. */
const quick = s => put(put(s, 'const SX_WH_MS = 1200', 'const SX_WH_MS = 5'), 'const SX_HOLD_MS = ', 'const SX_HOLD_MS = 0 * ');
const calm = async w => { let q = 0, c = -1, h = ''; for (let i = 0; i < 300 && q < 4; i++) { await wait(8); await w.settle(); const x = w.look().h; if (x === h && w.calls.length === c) q++; else q = 0; h = x; c = w.calls.length; } return w.look(); };
(async () => {
  { const w = await world({ src: quick(COUNT) }); await w.open(man('nba', 'G'), { stat: 'pts', line: 14.5 }); await calm(w); await w.act('sxWin', { v: 'l5' }); await calm(w);
    const press = (a, d) => { N.ser = []; N.map = 0; w.S.sxAct(a, { dataset: d, getAttribute: () => null }); const r = w.look(); return { r, ser: N.ser, map: N.map }; };
    const L10 = press('sxWin', { v: 'l10' }), ln = press('sxLine', { v: '1' }), un = press('sxSide', { v: 'u' }), reb = press('sxStat', { v: 'reb' }), l2 = press('sxLine', { v: '1' }), twice = a => a.length - new Set(a).size;
    check('0. (guard) each press is drawn: ten bars, the line moved, Under, rebounds', /last 10/i.test(L10.r.t) && /15\.5/.test(ln.r.t) && /Under 15\.5/.test(un.r.t) && /Under [\d.]+ (?:rebounds|REB)/i.test(reb.r.t), [L10.r.t.slice(0, 60), un.r.t.slice(0, 60), reb.r.part('an').slice(0, 90)]);
    check('1. a window and the line work out no series of games again; the side its own four at most (the side is in the answer)', L10.ser.length === 0 && ln.ser.length === 0 && un.ser.length <= 4 /* (1.84.75: and the similar teams' own) */, [L10.ser.length, ln.ser.length, un.ser.length]);
    check('2. another stat works out each question once: itself, its meetings and its parts', reb.ser.length > 0 && twice(reb.ser) === 0 && reb.ser.length <= 12, [reb.ser.length, twice(reb.ser)]);
    check('3. and with the line moved on it, none', l2.ser.length === 0, l2.ser.length);
    const ast = press('sxStat', { v: 'ast' }), pra = press('sxStat', { v: 'pra' }), back = press('sxStat', { v: 'pts' }); check('3b. back on a stat he looked at before, two others between: nothing is worked out again', ast.ser.length > 0 && pra.ser.length > 0 && back.ser.length === 0, [ast.ser.length, pra.ser.length, back.ser.length]);
    check('4. a game\'s box line is opened under 300 times a press (each of its games a few times, not the whole list once a game)', [L10, ln, un, reb, l2].every(x => x.map < 300), [L10, ln, un, reb, l2].map(x => x.map)); }
  { const w = await world({ src: quick(COUNT) }); await w.open(man('nba', 'G'), { stat: 'pts', line: 14.5 }); await calm(w); const k = w.S.view.sx; N.ser = []; w.look(); w.look(); check('5. drawn twice more with nothing read between: nothing worked out', N.ser.length === 0 && !!k, N.ser.length); }
  // every page twice in one moment: as remembered, then with nothing remembered, each number worked out where it is asked. Letter for letter (made against 1.84.43 the same way: 490 pages of 14 players and 10 sides, none differed)
  if (!has('sxOnceM')) check('6. it remembers nothing here', false); else {
    const off = 'globalThis.__off47', src = quick([['if (sxSerV !== sxVer) {', `if (${off} || sxSerV !== sxVer) {`], ['if (!m.M.has(k)) m.M.set(k, f()); return m.M.get(k); };\n  const sxLabsG', `if (${off}) return f(); if (!m.M.has(k)) m.M.set(k, f()); return m.M.get(k); };\n  const sxLabsG`], ['if (w && w.k === k) return w.r;', `if (!${off} && w && w.k === k) return w.r;`], ['if (!o.mem) return f();', `if (${off} || !o.mem) return f();`]].reduce((t, [a, b]) => put(t, a, b), SRC));
    const w = await world({ src, names: ['sxWhMs'] }), bad = []; let n = 0, more = 0;
    const step = async t => { await calm(w); const D = Date.now, at = D(); Date.now = () => at; try { const c = w.calls.length, a = w.look().h; globalThis.__off47 = 1; w.S.sxWhMs.k = ''; const b = w.look().h; n++; more += w.calls.length - c; if (a !== b) { let i = 0; while (a[i] === b[i]) i++; bad.push(`${t}: ${a.slice(i - 40, i + 80)} / ${b.slice(i - 40, i + 80)}`); } } finally { globalThis.__off47 = 0; w.S.sxWhMs.k = ''; Date.now = D; } };
    for (const [t, sel, sts] of [['nba guard', man('nba', 'G'), ['reb', 'ast', 'pra']], ['nfl passer', man('nfl', 'QB'), ['ptd', 'cmp']], ['nhl centre', man('nhl', 'C'), ['ast', 'sog']], ['soccer forward', man('soccer', 'F'), ['sot']], ['nhl side', side('nhl', 0), ['mar']], ['nba side', side('nba', 1), ['mar', 'win']]]) {
      await w.open(sel, {}); await step(`${t}, open`); for (const v of ['l5', 'szn']) { await w.act('sxWin', { v }); await step(`${t}, ${v}`); }
      for (const v of sts) { await w.act('sxStat', { v }); await step(`${t}, ${v}`); await w.act('sxLine', { v: '1' }); await step(`${t}, ${v} +1`); }
      const P = (w.look().m.st || {}).parts || []; for (const p of ['q1', 'h2', 'p3'].filter(p => P.includes(p))) { await w.act('sxPart', { v: p }); await step(`${t}, ${p}`); } }
    check(`6. (guard) ${n} pages of four players and two sides, a press each: as with nothing remembered, letter for letter`, n > 40 && bad.length === 0, bad.slice(0, 3));
    check('6b. (guard) and nothing asked of Real for it', more === 0, more); }
  // his next report names a tap's own work, and an answer read
  { const S = load(['slowTime', 'slowDiag'], {}, { src: SRC }), hold = ms => { const t = performance.now(); while (performance.now() - t < ms); }; S.slowTime('tap', () => { hold(58); S.slowTime('draw', () => hold(5)); }); S.slowTime('land', () => hold(56)); const d = S.slowDiag();
    check('7. the 🔧 report\'s slow moments name a tap\'s own work and an answer read', /a tap's own work ×1/.test(d) && /an answer read ×1/.test(d) && !/panel redrawn/.test(d), d); }
  check('8. …and both are timed where they run: the click, and an answer taken in', /rdTapped\(\(\) => slowTime\('tap', \(\) => onClick\(e\)\), el\)/.test(SRC) && /return slowTime\('land', \(\) => \{ try \{ sxAvSee\(b, path\)/.test(SRC));
  done();
})().catch(e => { console.log('WRONG threw', e.stack); process.exit(1); });
