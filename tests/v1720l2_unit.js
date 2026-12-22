// 1.72.0 (L2) — the live box reads timed to Real's own box's steps (rh*, beside boxFastTick). Real refreshes a basketball game's box every 10
// or 15 s (the NBA) or 30 s (a women's college game) and stamps the players on the floor at each refresh; the steps are learnt from this
// tab's own answers and a read waits for the next one — within what 1.70.12's own poll would have read (the allowance: H).
//   A  the steps learnt — 10, 15, 30 s and the NBA's uneven 10 / 15 — and read as they come, whatever Real's clock says against this one's;
//   B  the ceiling: never more /stats than 1.70.12 in any of these worlds, never 11 in a minute by the steps;
//   C  a rhythm lost: the steps change on the way (10 → 30, 30 → 10);
//   D  no rhythm → 1.70.12's reads, the very same ones: no stamps, another sport, a step shorter than the poll can follow; steps too uneven;
//      a box that moves between its stamps (rhSee); a clock set in mid-game;
//   E  every rule of 1.70.12 stands with a rhythm known: the 3-s mark, another tab's lease, this tab's renewals, Real's rate limit, a
//      reading being made, Real's socket, a hidden tab, a folded panel, a break, a dead ball;
//   F  a score's read waits for the step that can bring it — and goes at once where Real's store moves with the box;
//   G  the live check reads no box a step hasn't changed; the 🔧 line; what an answer costs;
//   H  the allowance (the review of the joined build, D-8; the user: "Add zero extra Real GETs per live update"): in no ten minutes of any of
//      these worlds more box reads than 1.70.12 — every one of them was over in some ten minutes before it (9179c3d: up to 33).
// (the allowance, on the checks before it: with Real's store ahead of its box 1.70.12's own poll reads as little as one box in 12 s, so of
// Real's 10-s steps about one in six is left for the next — A1, A4, A5, A6, C2, E7, E9 and G1 say so where they said "each step")
// The worlds are tests/_vt_world.js: the whole script on a virtual clock against a stand-in Real (made-up answers in Real's shapes). They
// are compared with 1.70.12 as released (83a2b52, tests/_git.js).
// Run: node tests/v1720l2_unit.js   (ends "N checks, 0 wrong"; RP_FILE=<1.70.12's copy>: the behaviour checks are wrong there)
const fs = require('fs'), os = require('os'), path = require('path'), { execFile } = require('child_process');
const { load } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const OLD = path.join(os.tmpdir(), `rp-83a2b52-${process.pid}.user.js`), oldSrc = gitShow('83a2b52'); if (oldSrc) fs.writeFileSync(OLD, oldSrc);
process.on('exit', () => { try { fs.unlinkSync(OLD); } catch { /* none written */ } });
// (two worlds at a time)
let busy = 0; const waiting = [];
const world = (sc, file = FILE) => new Promise(res => { const go = () => { busy++; execFile(process.execPath, [path.join(__dirname, '_vt_world.js'), JSON.stringify(sc)], { env: { ...process.env, RP_FILE: file }, maxBuffer: 64e6, timeout: 600000 }, (e, out) => {
  busy--; const n = waiting.shift(); if (n) n(); let w; try { w = JSON.parse(String(out).trim().split('\n').pop()); } catch { w = { err: String(e || 'no answer') }; } w.reads ||= []; w.steps ||= []; res(w); }); }; if (busy < 2) go(); else waiting.push(go); });
const at = w => w.reads.filter(r => /\/stats$/.test(r.p)).map(r => r.at);
const gaps = xs => xs.slice(1).map((t, i) => t - xs[i]);
const min = a => (a.length ? Math.min(...a) : Infinity), max = a => (a.length ? Math.max(...a) : -Infinity);
const med = a => { const b = a.slice().sort((p, q) => p - q); return b.length ? b[Math.floor(b.length / 2)] : NaN; };
const S1 = x => +(x / 1000).toFixed(1);
/** How long after a step was served it was first read, for the steps served from `from` to `to` (s). */
const lateOf = (w, from, to) => w.steps.filter(x => x[1] >= from * 1000 && x[1] < to * 1000).map(x => (x[2] == null ? 1e6 : x[2] - x[1]));
/** The most reads in any 60 s, from `from` (s). */
const most = (xs, from = 0) => max(xs.filter(t => t >= from * 1000).map((t, i, a) => a.filter(u => u >= t && u < t + 60000).length));
const avgOf = a => a.reduce((p, q) => p + q, 0) / a.length;
/** The most `n` holds over `o` in any ten minutes (the first ones shorter), ends 5 s apart → [reads, the end in s]. */
const overIn = (o, n, end) => { let m = -Infinity, e = 0; const c = (a, t) => a.filter(x => x > t - 600000 && x <= t).length; for (let t = 30000; t <= end; t += 5000) { const d = c(n, t) - c(o, t); if (d > m) { m = d; e = t / 1000; } } return [m, e]; };
const NBA = [10000, 10000, 15000, 10000, 15000, 10000, 10000];
const now = (steps, o = {}) => ({ seconds: 300, lat: 120, steps, store: 'now', ...o });
(async () => {
  // ================================================================================================================================
  // A — the steps learnt, and read as they come
  // ================================================================================================================================
  const [a10, a15, a30, aJ, aSk, aSk2, aPub] = await Promise.all([
    world(now([10000])), world(now([15000])), world(now([30000], { seconds: 420 })), world(now(NBA, { seconds: 420 })),
    world(now([10000], { skew: -37000 })), world(now([10000], { skew: 185000 })), world(now([10000], { pub: [300, 900, 500, 1300, 200, 700, 1000, 400] }))]);
  { const L = lateOf(a10, 90, 290);
    check('A1 Real\'s box in 10-s steps, its store ahead of it (the score and the clock pushed as they happen): a step read at a median 1.5 s or less, at most one in four left for the next, from a minute and a half on (1.70.12: the lag rule\'s 6-, 9- and 12-s levels — several seconds)', med(L) <= 1500 && L.filter(x => x > 5000).length <= L.length / 4 && max(L) <= 13000, { med: S1(med(L)), left: L.filter(x => x > 5000).length, n: L.length, max: S1(max(L)), reads: at(a10).length }); }
  { const L = lateOf(a15, 120, 280); check('A2 in 15-s steps: the same', med(L) <= 1000 && max(L) <= 5000, { med: S1(med(L)), max: S1(max(L)), reads: at(a15).length }); }
  { const L = lateOf(a30, 180, 390); check('A3 in 30-s steps (the women\'s college game probed): the same, from three minutes on', med(L) <= 1500 && max(L) <= 6000, { med: S1(med(L)), max: S1(max(L)), reads: at(a30).length }); }
  { const L = lateOf(aJ, 120, 400); check('A4 in the NBA\'s own uneven steps (10, 10, 15, 10, 15, 10, 10 s): 4.5 s late on average at most (1.70.12: 5.8 — with 47 reads to these 40), none 12 s', avgOf(L) <= 4500 && max(L) <= 12000 && at(aJ).length <= 42, { mean: S1(avgOf(L)), med: S1(med(L)), max: S1(max(L)), reads: at(aJ).length }); }
  check('A5 Real\'s clock 37 s behind this computer\'s, or 3 minutes ahead of it: read at the same moments, to the turn', at(a10).length > 10 && at(a10).join() === at(aSk).join() && at(a10).join() === at(aSk2).join() && med(lateOf(aSk, 90, 290)) <= 1500, { same: at(a10).join() === at(aSk).join(), same2: at(a10).join() === at(aSk2).join() });
  { const L = lateOf(aPub, 90, 280); check('A6 steps served 0.2 to 1.3 s after their stamps, unevenly: still a median of 2 s or less, a mean under 5 s (1.70.12: 7.2 and 6.5)', med(L) <= 2000 && avgOf(L) <= 5000, { med: S1(med(L)), mean: S1(avgOf(L)), n: L.length }); }
  // ================================================================================================================================
  // B — the ceiling: against 1.70.12 as released, world by world
  // ================================================================================================================================
  {
    const W = { 'the store ahead, 10 s': now([10000]), 'the store ahead, 15 s': now([15000]), 'the store ahead, 30 s': now([30000], { seconds: 420 }), 'the store ahead, the NBA\'s': now(NBA, { seconds: 420, first: 6400 }),
      'the store with the box, 10 s': now([10000], { store: 'with' }), 'the store with the box, 15 s': now([15000], { store: 'with' }), 'the store with the box, 30 s': now([30000], { store: 'with' }), 'the store with the box, the NBA\'s': now(NBA, { store: 'with' }),
      'the store 10 s behind the box, 10 s': now([10000], { store: 10000 }), 'the store 10 s behind the box, the NBA\'s': now(NBA, { store: 10000 }), 'no store, 10 s': now([10000], { noStore: true, store: 'with' }), 'no store, 30 s': now([30000], { noStore: true, store: 'with' }) };
    if (!oldSrc) noHistory(check, '83a2b52', 'B the reads world by world against 1.70.12');
    else {
      const rs = await Promise.all(Object.entries(W).map(async ([k, sc]) => { const [o, n] = await Promise.all([world(sc, OLD), world(sc)]); return { k, sc, o, n }; }));
      for (const { k, sc, o, n } of rs) {
        const no = at(o).length, nn = at(n).length, from = 100000, known = at(n).filter(t => t >= from).length, stepsN = n.steps.filter(x => x[1] >= from).length, Lo = lateOf(o, 90, sc.seconds - 30), Ln = lateOf(n, 90, sc.seconds - 30), avg = a => a.reduce((p, q) => p + q, 0) / a.length;
        check(`B1 (${k}): no more box reads than 1.70.12 — nor in any stretch of it —, and a step read no later on average`, no > 0 && nn <= no && overIn(at(o), at(n), sc.seconds * 1000)[0] <= 0 && avg(Ln) <= avg(Lo) * 1.05 + 100, { reads: [no, nn], late: [S1(avg(Lo)), S1(avg(Ln))], known: [stepsN, known] });
      }
      const by = k => rs.find(r => r.k === k), less = (k, f) => at(by(k).n).length <= at(by(k).o).length * f;
      check('B2 far fewer where 1.70.12 read at 4 s all along (Real\'s store behind its box): under six in ten; and where its 12-s rest fell inside a step (15 s, the store with the box): under eight in ten', less('the store 10 s behind the box, 10 s', 0.6) && less('the store 10 s behind the box, the NBA\'s', 0.6) && less('the store with the box, 15 s', 0.8), { behind: [at(by('the store 10 s behind the box, 10 s').o).length, at(by('the store 10 s behind the box, 10 s').n).length], with15: [at(by('the store with the box, 15 s').o).length, at(by('the store with the box, 15 s').n).length] });
      const caps = rs.map(r => most(at(r.n), 90)); check('B3 once the steps are known, never 11 box reads in any minute (the poll at 4 s: 15), the live check\'s and a score\'s with them', max(caps) <= 10, caps);
    }
  }
  // ================================================================================================================================
  // C — the steps change on the way
  // ================================================================================================================================
  const [cUp, cDown] = await Promise.all([world(now([[0, [10000]], [150, [30000]]], { seconds: 480 })), world(now([[0, [30000]], [210, [10000]]], { seconds: 600 }))]);
  { const L = lateOf(cUp, 270, 440); check('C1 10-s steps that become 30-s ones: three reads past the step that brought nothing and the poll is 1.70.12\'s until the new step is learnt — then each is read as it comes, under four box reads a minute', med(L) <= 1500 && at(cUp).filter(t => t >= 300000).length <= 12, { med: S1(med(L)), max: S1(max(L)), last3min: at(cUp).filter(t => t >= 300000).length }); }
  { const L = lateOf(cDown, 420, 570), all = lateOf(cDown, 210, 420); check('C2 30-s steps that become 10-s ones: seen (one read past the middle of a long step in two minutes — RH_CHECK), learnt, and read as they come three and a half minutes on', med(L) <= 1000 && max(all) <= 30500, { med: S1(med(L)), max: S1(max(L)), until: all.map(S1) }); }
  // ================================================================================================================================
  // D — no rhythm: 1.70.12's reads
  // ================================================================================================================================
  if (!oldSrc) noHistory(check, '83a2b52', 'D the same reads as 1.70.12 with no rhythm');
  else {
    const W = { 'a box with no stamps': now([10000], { stamps: false, seconds: 180 }), 'another sport, stamps or not (hockey)': now([10000], { sport: 'nhl', seconds: 180 }), 'steps of 5 s': now([5000], { seconds: 180 }), 'steps of 7, 22, 12, 31 s (no two alike)': now([7000, 22000, 12000, 31000], { seconds: 180 }) };
    for (const [k, sc] of Object.entries(W)) { const [o, n] = await Promise.all([world(sc, OLD), world(sc)]); check(`D1 (guard) ${k}: every read at the very moment 1.70.12 makes it`, at(o).length >= 9 && JSON.stringify(o.reads) === JSON.stringify(n.reads), { n: [at(o).length, at(n).length] }); }
  }
  {
    const has = /\n  function rhSee\(/.test(SRC), S = has ? load(['rhSee', 'rh', 'rhStep', 'rhPace', 'rhReset', 'liveSt'], { settings: {} }, { file: FILE }) : null;
    const T0 = 1e12, row = s => [{ onCourtAt: null }, { onCourtAt: new Date(s).toISOString() }, { onCourtAt: new Date(s - 40000).toISOString() }];
    const learn = () => { S.rhReset(); for (let t = 0; t <= 34000; t += 4000) S.rhSee('nba:1', row(T0 + Math.floor(t / 10000) * 10000), T0 + t + 300, t % 10000 < 4000); }; // (a read every 4 s of a box in 10-s steps)
    if (S) learn(); const known = S && S.rh.P, next = S && S.rh.next - T0;
    if (S) S.rhSee('nba:1', row(T0 + 30000), T0 + 36300, true); // (the same stamp, and yet what the box shows moved)
    check('D2 a box that moves between its stamps tells no steps: what was learnt is let go at once — and learnt again only from new ones', known === 10000 && next >= 39000 && next <= 41000 && S.rh.P === 0 && S.rh.next === 0, S ? { known, next, after: [S.rh.P, S.rh.next] } : 'no rhSee');
    check('D3 which lengths make a rhythm: 10, 10 · 10, 15, 10 · 30, 30 do; 10, 15 (none twice) · 10, 30, 10, 30 (too uneven) · 5, 5 (the poll is as quick) · 12, 17, 22 don\'t', !!S && S.rhStep([10000, 10000]) === 10000 && S.rhStep([10000, 15000, 10000]) === 10000 && S.rhStep([30000, 30020]) === 30000 && !S.rhStep([10000, 15000]) && !S.rhStep([10000, 30000, 10000, 30000]) && !S.rhStep([5000, 5000]) && !S.rhStep([12000, 17000, 22000]) && !S.rhStep([10000]));
    check('D4 the next length by the pace of the last ones: 15, 10, 15, 10, 15, 10 → 15 next, one step on → 10; all of 10 → 10; leaning later (too many reads too soon) → 15 sooner', !!S && S.rhPace([15000, 10000, 15000, 10000, 15000, 10000], 10000, 0) === 15000 && S.rhPace([10000, 15000, 10000, 15000, 10000, 15000], 10000, 0) === 10000 && S.rhPace([10000, 10000, 10000], 10000, 5000) === 10000 && S.rhPace([10000, 10000, 15000, 10000, 10000], 10000, 0) === 10000 && S.rhPace([10000, 10000, 15000, 10000, 10000], 10000, 4000) === 15000);
    // a clock set on the way: 25 steps of 10 s, a read at each due moment (and as told after one too soon), this computer's clock 8 s on (or back) from the 8th
    const jump = J => { S.rhReset(); let a = T0, k = 0, off = 0; const lateBy = []; const box = t => T0 + Math.floor((t - off - T0) / 10000) * 10000; let was = 0;
      for (let i = 0; i < 90 && a < T0 + 250000; i++) { if (a - T0 > 80000 && !off) { off = J; a += J; } const s = box(a); if (s !== was) { if (was) lateBy.push(a - off - s); was = s; S.rhSee('nba:1', row(s), a, true); } else S.rhSee('nba:1', row(s), a, false); k++; a = Math.max(a + 3000, S.rh.next ? S.rh.next - (S.rh.back || 0) : a + 4000); }
      return { late: lateBy.slice(-6).map(S1), n: k }; };
    const j1 = S && jump(8000), j2 = S && jump(-8000);
    check('D5 this computer\'s clock set 8 s on or back in mid-game: a dozen steps later each is read within a second and a half of its coming again', !!S && [j1, j2].every(j => j.late.length === 6 && j.late.every(x => x >= 0 && x <= 1.5)), S ? { on: j1, back: j2 } : 'no rhSee');
    let ms = null; if (S) { const big = Array.from({ length: 36 }, (_, i) => ({ onCourtAt: new Date(T0 - i * 1000).toISOString() })); S.rhReset(); const t0 = process.hrtime.bigint(); for (let i = 0; i < 2000; i++) S.rhSee('nba:1', big, T0 + i, false); ms = Number(process.hrtime.bigint() - t0) / 1e6 / 2000; }
    check('G3 what an answer costs: 36 rows looked at in under a quarter of a millisecond (one answer in 3 s at most)', ms != null && ms < 0.25, ms == null ? 'no rhSee' : `${ms.toFixed(4)} ms`);
  }
  // ================================================================================================================================
  // E — every rule of 1.70.12 with a rhythm known (10-s steps, the store ahead, learnt in the first minute)
  // ================================================================================================================================
  const K = o => now([10000], { seconds: 300, ...o });
  const [eMark, eLease, eLeaseO, eOwn, eStorm, eStormO, eBusy, eWs, eHide, eFold, eBreak, eBreakO, eDead] = await Promise.all([
    world(K({ events: [[123000, 'gather'], [131500, 'gather'], [140600, 'gather'], [171000, 'gather']] })),
    world(K({ leaseOther: 1, seconds: 150 })), oldSrc ? world(K({ leaseOther: 1, seconds: 150 }), OLD) : Promise.resolve(null),
    world(now([30000], { seconds: 420 })),
    world(K({ seconds: 480, storm: [120, 150], only429: 'stats$' })), oldSrc ? world(K({ seconds: 480, storm: [120, 150], only429: 'stats$' }), OLD) : Promise.resolve(null),
    world(K({ events: [[120000, 'phase', 'busy'], [200000, 'phase', 'done']] })),
    world(K({ events: Array.from({ length: 30 }, (_, i) => [120000 + i * 2000, 'wsr']) })),
    world(K({ events: [[120000, 'hide', true], [180000, 'hide', false]] })),
    world(K({ events: [[120000, 'fold']] })),
    world(K({ events: [[120000, 'prd', { period: 2, periodName: 'Halftime' }], [180000, 'prd', { period: 3, periodName: '3rd' }]], settings: { liveAi: false } })), oldSrc ? world(K({ events: [[120000, 'prd', { period: 2, periodName: 'Halftime' }], [180000, 'prd', { period: 3, periodName: '3rd' }]], settings: { liveAi: false } }), OLD) : Promise.resolve(null),
    world(K({ dead: [120, 230], store: 'now' }))]);
  const live = w => med(lateOf(w, 70, 115)) <= 1500; // (the rhythm known before each case begins)
  { const xs = at(eMark), bad = []; for (const g of eMark.gathers || []) { const i = xs.findIndex(t => t >= g); const nx = xs[i + 1]; if (nx - xs[i] < 3000) bad.push([S1(xs[i]), S1(nx)]); }
    const own = xs.filter(t => !(eMark.gathers || []).some(g => t - g >= 0 && t - g < 200)), close = own.filter(t => xs.some(u => u < t && t - u < 3000)); check('E1 the 3-s mark: with the steps known, no box read of the live paths inside 3 s of the last one sent — a reading\'s gathering just before the due moment too', live(eMark) && (eMark.gathers || []).length === 4 && !bad.length && !close.length, { known: live(eMark), bad, close: close.map(S1) }); }
  if (!eLeaseO) noHistory(check, '83a2b52', 'E2 another tab\'s lease'); else check('E2 (guard) another tab holds the game\'s lease: 1.70.12\'s reads to the moment (12 s, a score at most one in 6 s) — the steps never quicken a tab without it', at(eLease).length > 8 && at(eLease).join() === at(eLeaseO).join() && min(gaps(at(eLease))) >= 5800, { n: at(eLease).length, min: min(gaps(at(eLease))) });
  { const lw = (eOwn.leaseW || []).filter(t => t >= 115000); check('E3 this tab\'s own lease in 30-s steps, its reads brought by the scores: written again at them, never 45 s apart, so a second visible tab stays at its 12 s', med(lateOf(eOwn, 180, 390)) <= 1500 && lw.length >= 8 && max(gaps(lw)) < 45000, { n: lw.length, max: S1(max(gaps(lw))) }); }
  if (!eStormO) noHistory(check, '83a2b52', 'E4 Real\'s rate limit'); else { const xs = at(eStorm).filter(t => t >= 144000 && t < 410000), ox = at(eStormO).filter(t => t >= 144000 && t < 410000); check('E4 Real\'s rate limit on the box: the poll steps to 12 s for its 5 minutes — 1.70.12\'s reads through them, to the moment, the steps known or not', live(eStorm) && eStorm.liveSt && eStorm.liveSt.e429 > 0 && eStorm.liveSt.steps === 1 && xs.length >= 18 && xs.join() === ox.join(), { known: live(eStorm), steps: eStorm.liveSt, n: [xs.length, ox.length] }); }
  { const xs = at(eBusy).filter(t => t >= 121000 && t < 200000), sc = xs.length; check('E5 a reading of the game being made: 1.70.12\'s 12 s and its score reads, no more by the steps', live(eBusy) && sc >= 5 && sc <= 27 && min(gaps(xs)) >= 3000, { known: live(eBusy), n: sc }); }
  { const xs = at(eWs).filter(t => t >= 123000 && t < 180000); check('E6 Real\'s socket bringing this game\'s box: the steps aren\'t followed (a score\'s read as 1.70.12\'s)', live(eWs) && min(gaps(xs)) >= 3000 && xs.length <= 20, { known: live(eWs), n: xs.length }); }
  { const xs = at(eHide), h = xs.filter(t => t > 121000 && t < 180000), b = xs.filter(t => t >= 180000 && t < 192000); check('E7 the tab hidden: no box read; back in front, the steps forgotten — 1.70.12\'s reads (three in the first 12 s) until they are learnt again, and then read as they come', live(eHide) && h.length === 0 && b.length >= 3 && med(lateOf(eHide, 240, 290)) <= 1500, { known: live(eHide), hidden: h.map(S1), back: b.map(S1), later: S1(med(lateOf(eHide, 240, 290))) }); }
  { const xs = at(eFold).filter(t => t > 121000); check('E8 the panel folded: the live check\'s box reads alone (one in 36 s)', live(eFold) && xs.length >= 3 && min(gaps(xs)) >= 30000, { known: live(eFold), reads: xs.map(S1) }); }
  if (!eBreakO) noHistory(check, '83a2b52', 'E9 a break'); else { const cut = w => at(w).filter(t => t > 121000 && t < 235000), xs = cut(eBreak); check('E9 a break (halftime, a minute — the score still moving in this world): the steps forgotten — 1.70.12\'s reads to the moment through it and the 3rd quarter\'s first minute, until they are learnt again; then read as they come', live(eBreak) && xs.length >= 10 && xs.join() === cut(eBreakO).join() && med(lateOf(eBreak, 265, 290)) <= 2500, { known: live(eBreak), n: [xs.length, cut(eBreakO).length], later: S1(med(lateOf(eBreak, 265, 290))) }); }
  { const xs = at(eDead).filter(t => t > 134000 && t < 230000); check('E10 a dead ball, nothing new from Real: the 12-s rest stands — no step brings a read sooner', live(eDead) && xs.length >= 6 && min(gaps(xs)) >= 11500, { known: live(eDead), reads: xs.map(S1) }); }
  // ================================================================================================================================
  // F — a score's read waits for the step that can bring it
  // ================================================================================================================================
  {
    // (30-s steps; the store pushes a score 8 s and 16 s into the step served at 210 s, the clock running)
    const ev = [[31000, 'score', [42, 38]], [64000, 'score', [42, 40]], [95000, 'score', [44, 40]], [126000, 'score', [44, 42]]], f1 = x => world(now([30000], { seconds: 270, scoreEvery: 0, events: [...ev, ...x] }));
    const [f, f0] = await Promise.all([f1([[218000, 'score', [46, 42]], [226000, 'score', [46, 44]]]), f1([])]), inside = w => at(w).filter(t => t >= 212000 && t < 239000), xs = inside(f), d = at(f).filter(t => t >= 239900 && t < 243000);
    check('F1 two scores inside a 30-s step: no box read for them — the box there is still the old one (the same reads as with neither: at most the one in two minutes that looks for a shorter step) — until the step comes (1.70.12: at once, or at the slowest level\'s turn, and again)', xs.length <= 1 && xs.join() === inside(f0).join() && d.length === 1, { inside: xs.map(S1), without: inside(f0).map(S1), due: d.map(S1) });
    // (the store moves with the box, a quiet clock between: each batch's score read at once, though sooner than the step was due)
    const g = await world(now([[0, [15000]], [150, [13000]]], { seconds: 200, store: 'with', scoreEvery: 7000 })), L = lateOf(g, 150, 190);
    check('F2 Real\'s store moving with its box: a step that comes 2 s sooner than the last ones, told by the score it pushes — read at once, not at the moment it was due', L.length >= 2 && max(L) <= 1000, L.map(S1));
  }
  // ================================================================================================================================
  // G — the live check, the 🔧 line
  // ================================================================================================================================
  {
    const w = a10, xs = at(w).filter(t => t >= 90000 && t < 290000), out = xs.filter(t => { const s = w.steps.filter(x => x[1] <= t).pop(); return s && t - s[1] > 5000; }), lights = w.reads.filter(r => /\/light$/.test(r.p)).map(r => r.at);
    check('G1 the score moved since the box, the next step not due: the live check reads the score alone — no box read of any kind past the middle of a step (1.70.12: one or more a step)', xs.length >= 16 && !out.length && lights.length >= 6, { out: out.map(S1), lights: lights.length, n: xs.length });
    const S = /\n  function rhSee\(/.test(SRC) ? load(['liveSt', 'liveStReport'], { settings: {} }, { file: FILE }) : null; if (S) { Object.assign(S.liveSt.rd, { poll: 9 }); S.liveSt.lvl.beat = 61000; S.liveSt.step = { 10: 5, 15: 2 }; }
    check('G2 the 🔧 line says the poll\'s time by Real\'s own box and the steps seen — counts only', !!S && /timed to Real's own box 61 s \(Real's box refreshed in steps of 10 s ×5, 15 s ×2\)/.test(S.liveStReport()), S ? S.liveStReport().slice(-220) : 'none');
  }
  // ================================================================================================================================
  // H — the allowance: in no ten minutes more box reads than 1.70.12, world by world
  // ================================================================================================================================
  if (!oldSrc) noHistory(check, '83a2b52', 'H the reads over any ten minutes against 1.70.12');
  else {
    // (made-up step lengths, serving delays and baskets by a small generator: the first round's 144 worlds, whose names these are — c: the
    //  store ahead of the box, b: with it, t: 10 s behind; on: served on time, pub: 0 to 1.5 s late, outl: one in ten 4.5 s late, quiet: the clock only pushed with a score)
    const rng = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296, arr = (n, f, s) => { const r = rng(s); return Array.from({ length: n }, (_, i) => Math.round(f(i, r))); };
    const P = { P9: [9000], P10: [10000], P15: [15000], P20: [20000], P30: [30000], J: NBA, J2: [10000, 15000], JR: arr(200, (i, r) => (r() < .65 ? 10000 : 15000), 3), JW: arr(200, (i, r) => 9000 + r() * 6000, 5), irr: arr(200, (i, r) => 5000 + r() * 30000, 7), Q: arr(200, i => 5000 * (Math.ceil((i + 1) * 11700 / 5000) - Math.ceil(i * 11700 / 5000)), 1), skip: arr(200, (i, r) => (r() < .8 ? 10000 : 20000), 9) };
    const C = { on: {}, pub: { pub: arr(97, (i, r) => r() * 1500, 11) }, outl: { pub: arr(97, (i, r) => 300 + r() * 600 + (r() < .1 ? 4500 : 0), 13) }, quiet: { quiet: true } }, set = {}; let k = 0;
    for (const [c, cx] of Object.entries(C)) for (const [s, store] of [['c', 'now'], ['b', 'with'], ['t', 10000]]) for (const [p, steps] of Object.entries(P)) { k++; set[`${c} ${s}${p}`] = { lat: 120, steps, store, first: 1500 + (k * 733) % 9000, scoreEvery: arr(60, (i, r) => 4000 + r() * 22000, 100 + k), ...cx }; }
    const of = 'on cP10 1020|on cJR 670|on cJW 955|on cirr 1125|on cQ 870|on cskip 1155|on bJW 740|on tirr 605|pub cP9 660|pub cP10 755|pub cJ 895|pub cJ2 930|pub cJR 650|pub cJW 790|pub cirr 820|pub cQ 875|pub cskip 1200|pub tirr 1035|outl cP9 750|outl cP10 805|outl cJ 1015|outl cJ2 1025|outl cJR 1040|outl cJW 905|outl cirr 1150|outl cQ 760|outl cskip 720|outl birr 1145|outl tirr 750|outl tskip 1155|quiet cP9 760|quiet cP10 1190|quiet cJ 620|quiet cJ2 615|quiet cJR 905|quiet cJW 1195|quiet cirr 660|quiet cQ 1130|quiet bJ 765|quiet bJR 1190|quiet birr 1125|quiet bQ 685|quiet tirr 680';
    const BASKETS = [21000, 21000, 7000, 14000, 14000, 7000], skews = Array.from({ length: 29 }, (_, i) => [60000 * (i + 1), 'skew', i % 2 ? -2000 : 2000]);
    const W = { '10-s steps, a score every 7 s, the first step at 10 s — the review\'s world': now([10000], { seconds: 900 }), 'the stamps drifting 2 s on and back each minute': now([10000], { seconds: 900, events: skews }), 'the stamps vanishing at 200 s': now([10000], { seconds: 900, events: [[200000, 'stamps', false]] }), 'the stamps coming at 200 s': now([10000], { seconds: 900, stamps: false, events: [[200000, 'stamps', true]] }),
      'the stamps coming and going, answers of 200 ms': now([10000], { seconds: 1080, lat: 200, events: [200, 320, 500, 620, 800, 920].map((t, i) => [t * 1000, 'stamps', i % 2 === 1]) }), 'the NBA\'s steps, a score every 7 s': now(NBA, { seconds: 900, first: 6400 }), 'the NBA\'s steps served 0 to 1.5 s late': now(NBA, { seconds: 900, first: 5100, pub: [0, 700, 1500, 300, 1100, 50, 1300, 900, 200] }),
      '10-s steps, baskets 7 to 21 s apart': now([10000], { seconds: 720, first: 8300, scoreEvery: BASKETS }), 'the NBA\'s steps, baskets 7 to 21 s apart': now(NBA, { seconds: 960, first: 5100, scoreEvery: BASKETS }) };
    for (const x of of.split('|')) { const i = x.lastIndexOf(' '), n = x.slice(0, i); W[n] = { ...set[n], seconds: +x.slice(i + 1) }; }
    const rs = await Promise.all(Object.entries(W).map(async ([n, sc]) => { const [o, w] = await Promise.all([world(sc, OLD), world(sc)]); return { n, sc, o: at(o), w: at(w) }; }));
    for (const { n, sc, o, w } of rs) { const [d, e] = overIn(o, w, sc.seconds * 1000); check(`H1 (${n}): in no ten minutes more box reads than 1.70.12`, o.length > 20 && w.length > 20 && d <= 0 && w.length <= o.length, { reads: [o.length, w.length], most: d, at: e }); }
    const T = rs.reduce((p, x) => [p[0] + x.o.length, p[1] + x.w.length], [0, 0]); check('H2 and all of them together: a tenth fewer at least', T[1] <= T[0] * 0.9, T);
  }
  console.log(`${checks} checks, ${wrong} wrong`);
  process.exit(wrong ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
