// 1.67.0 (l) — the panel runs better (the user, Dec 17 2026: "Also check if there is any code that can help the panel run better"; Dec 13:
// "im just having issues with lagging when its in use . i dont want to reduce what we have and i dont want to mess anything up").
// Nothing the panel shows changes — only how much work it takes. Each memo gives what the work it saves gave, and is let go when what it
// was made from changes:
//   §1 learnedSd's record kept a moment (lrnRO): the same spreads as getLearn's, read once for many asks; read again after a write of this
//      tab to a learner's key (stVer, counted in gsOk) and after LRN_MS for another tab's.
//   §2 the league pools kept a moment (poolPairs: flowPool, pbpPool, pbpAll): the same pools; read again after a put / flush, and after
//      POOL_MS for another tab's.
//   §3 BLOWOUTS & DROUGHTS' "same minutes of every game" worked out once a step (avgAt): the section's text the same as 1.66.0's.
//   §4 the live lines' ticker reads a line's data-* once (tickLiveNow's kid.d): the same writes, data-go still on the element.
//   §5 a combo's chance now (sgpCountNow) cut from each leg's draws ranked once (sgpOrd / sgpCut): the same count as sgpBits' at every
//      chance, a leg with a NaN left to sgpBits, two legs ranked a second at most.
//   node tests/v167l_unit.js            (RP_FILE=<an older copy> runs the same checks against it: every § fails on 1.66.0)
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');

const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const BASE = (() => { try { return execFileSync('git', ['show', 'ca2f3c2:real-predictor.user.js'], { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } })();
const baseFile = BASE && /@version\s+1\.66\.0/.test(BASE) ? path.join(os.tmpdir(), `rp_base1660_${process.pid}.user.js`) : null; if (baseFile) fs.writeFileSync(baseFile, BASE);
process.on('exit', () => { try { if (baseFile) fs.unlinkSync(baseFile); } catch { /* gone */ } });
const has = n => new RegExp(`\\b(?:function\\*?\\s+${n}\\b|const\\s+${n}\\s*=|let\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const T = (what, fn) => { try { fn(); } catch (e) { check(`${what} (threw)`, false, String(e && e.stack || e).split('\n').slice(0, 2).join(' | ')); } };
const realNow = Date.now;
const at = t => { Date.now = () => t; };
/** A store whose reads are counted by key. */
const counted = (o = {}) => { const reads = {}; const st = new Proxy(o, { get(t, k) { if (typeof k === 'string') reads[k] = (reads[k] || 0) + 1; return t[k]; } }); return { st, reads, raw: o }; };

(async () => {
  // ── §1 the learner kept a moment ──────────────────────────────────────────────────────────────────────────────────────────────
  T('§1', () => {
    const t0 = realNow(); at(t0);
    const rec = (n, sq) => ({ games: 40, calibV: 2, score: { pre: { n, nt: n, mar: n * sq, tot: n * sq * 2.2, team: n * sq * 0.8 }, live: { n: n >> 1, nt: n >> 1, mar: (n >> 1) * sq, tot: (n >> 1) * sq * 2.2, team: (n >> 1) * sq * 0.8 } } });
    const C = counted({ settings: { minConf: 60 }, 'learn:nba': rec(60, 150) });
    const S = load(['learnedSd', 'getLearn', 'learnSave', ...(has('lrnRO') ? ['lrnRO', 'LRN_MS'] : [])], C.st, { file: FILE });
    const asks = [['mar', 1], ['tot', 1], ['team', 1], ['mar', 0.4], ['tot', 0.25], ['team', 0.6]];
    const fresh = () => asks.map(([w, f]) => S.learnedSd('nba', w, f, S.getLearn('nba'))); // (the uncached way: the record read for each ask)
    const want = fresh(), r0 = C.reads['learn:nba'] || 0;
    let same = true; for (let k = 0; k < 50; k++) for (const [i, [w, f]] of asks.entries()) if (S.learnedSd('nba', w, f) !== want[i]) same = false;
    const reads = (C.reads['learn:nba'] || 0) - r0;
    check('§1 learnedSd with its record kept: the very spreads getLearn\'s record gives, at every part of the game', same && want.every(Number.isFinite), want);
    check('…300 asks read the learner from storage once (each a copy of the whole record before 1.67.0 (l): 300)', reads <= 1, reads);
    // a write of this tab: the next ask reads the new record at once
    S.learnSave('nba', Object.assign(S.getLearn('nba'), rec(200, 90)));
    const after = S.learnedSd('nba', 'mar', 1), want2 = S.learnedSd('nba', 'mar', 1, S.getLearn('nba'));
    check('…a review graded in this tab (learnSave) changes the spreads at the next ask', after === want2 && after !== want[0], { after, want2, before: want[0] });
    // another tab's write (storage changed under it): read again within LRN_MS
    const r1 = (C.reads['learn:nba'] || 0); C.raw['learn:nba'] = rec(400, 60); at(t0 + 500);
    const stale = S.learnedSd('nba', 'mar', 1), r2 = C.reads['learn:nba'] || 0;
    at(t0 + 500 + (S.LRN_MS || 2000) + 1);
    const later = S.learnedSd('nba', 'mar', 1), want3 = S.learnedSd('nba', 'mar', 1, S.getLearn('nba'));
    check('…another tab\'s write: kept for LRN_MS at most (2 s), then read again — the same spreads as its record gives', has('lrnRO') && stale === after && r2 === r1 && later === want3 && later !== after, { stale, after, later, want3, reads: r2 - r1 });
    // the clock going back (a test's, a computer's) never keeps a record
    at(t0 - 10000); C.raw['learn:nba'] = rec(30, 200);
    check('…a clock gone back reads it again', S.learnedSd('nba', 'mar', 1) === S.learnedSd('nba', 'mar', 1, S.getLearn('nba')));
    // a sport is its own
    C.raw['learn:nhl'] = rec(80, 3);
    check('…each sport its own record', S.learnedSd('nhl', 'mar', 1) === S.learnedSd('nhl', 'mar', 1, S.getLearn('nhl')) && S.learnedSd('nhl', 'mar', 1) !== S.learnedSd('nba', 'mar', 1));
    Date.now = realNow;
  });

  // ── §2 the league pools kept a moment ─────────────────────────────────────────────────────────────────────────────────────────
  T('§2', () => {
    const t0 = realNow(); at(t0);
    const tl = (i, k) => { const t = [[0, 0]]; for (let s = 1; s <= 16; s++) t.push([t[s - 1][0] + ((i * 7 + s * 3) % 9), t[s - 1][1] + ((i * 5 + s) % 8)]); return t; };
    const sum = i => ({ a: 1 + (i % 20), h: 21 + (i % 9), t: new Date(t0 - i * 864e5).toISOString(), lab: ['1st', '2nd', '3rd', '4th'], cum: [0, 4, 8, 12, 16].map(k => tl(i)[k]), fin: tl(i)[16], tl: tl(i), fv: 1 });
    const o = { settings: { minConf: 60 } }, idx = [];
    for (let i = 0; i < 300; i++) { const k = `flow2:nba:${5000 + i}`, s = JSON.stringify(sum(i)); o[k] = s; idx.push([k, s.length]); }
    for (let i = 0; i < 40; i++) { const k = `pbp2:soccer:${8000 + i}`, s = JSON.stringify({ pv: 2, st: [[0, 0, 0]], S: 1, run: { a: i % 3 } }); /* (1.84.45: soccer's pool takes its summaries of version 2 alone) */ o[k] = s; idx.push([k, s.length]); }
    o.flowidx2 = JSON.stringify(idx);
    const C = counted(o);
    const S = load(['flowPool', 'pbpPool', 'cachePut', 'cacheFlush', ...(has('poolPairs') ? ['poolPairs', 'POOL_MS'] : [])], C.st, { file: FILE });
    const sig = p => JSON.stringify(p);
    const want = sig(S.flowPool('nba')), n0 = Object.entries(C.reads).filter(([k]) => /^flow2:/.test(k)).reduce((a, [, v]) => a + v, 0);
    let same = true; for (let k = 0; k < 15; k++) if (sig(S.flowPool('nba')) !== want) same = false;
    const n1 = Object.entries(C.reads).filter(([k]) => /^flow2:/.test(k)).reduce((a, [, v]) => a + v, 0) - n0;
    check('§2 flowPool kept a moment: the same pool every time (300 summaries, oldest first)', same && JSON.parse(want).length === 300, JSON.parse(want).length);
    check('…15 more asks (a briefing\'s sections) read no summary from storage again (4500 reads before 1.67.0 (l))', n1 === 0, n1);
    check('…pbpPool the same way: the same pool again, no summary read again', (() => { const a = sig(S.pbpPool('soccer')), r = C.reads['pbp2:soccer:8000'] || 0; const b = sig(S.pbpPool('soccer')); return a === b && JSON.parse(a).length === 40 && (C.reads['pbp2:soccer:8000'] || 0) === r; })());
    // a put of this tab: in the next pool at once
    S.cachePut('flow2:nba:9999', sum(999));
    const p2 = S.flowPool('nba');
    check('…a summary saved in this tab (cachePut, not flushed yet) is in the very next pool', p2.length === 301 && sig(p2[300]) === sig(sum(999)), p2.length);
    S.cacheFlush();
    check('…and after its flush', S.flowPool('nba').length === 301);
    // another tab's put: within POOL_MS kept, then read again
    const k2 = 'flow2:nba:7777'; C.raw[k2] = JSON.stringify(sum(777)); const ix = JSON.parse(C.raw.flowidx2); ix.push([k2, 10]); C.raw.flowidx2 = JSON.stringify(ix);
    at(t0 + 1000); const kept = S.flowPool('nba').length;
    at(t0 + 1000 + (S.POOL_MS || 8000) + 1); const later = S.flowPool('nba');
    check('…another tab\'s summary: in the pool once POOL_MS (8 s) have passed — read again from storage, as before', has('poolPairs') && kept === 301 && later.length === 302 && sig(later[301]) === sig(sum(777)), { kept, later: later.length });
    // the extras given stay the caller's own: the same as before
    const ex = S.flowPool('nba', { 123: sum(5) });
    check('…a reading\'s own summaries (extra) still join the pool, after the saved ones', ex.length === 303 && sig(ex[302]) === sig(sum(5)));
    Date.now = realNow;
  });

  // ── §3 BLOWOUTS & DROUGHTS: the same text, the league's average once a step ───────────────────────────────────────────────────
  T('§3', () => {
    const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
    const A = 11, H = 22, TM = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
    const NOW = new Date('2026-12-02T23:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
    let seed = 11; const R = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const tlOf = (id, a, h, ago, lean) => { const t = [[0, 0]]; for (let k = 0; k < 16; k++) t.push([t[k][0] + Math.round(R() * 12 * (1 + lean)), t[k][1] + Math.round(R() * 12 * (1 - lean))]); return { a, h, t: days(ago), lab: ['1st', '2nd', '3rd', '4th'], cum: [0, 4, 8, 12, 16].map(k => t[k]), fin: t[16], tl: t }; };
    const sums = {}, per = { [A]: [], [H]: [] };
    for (let i = 0; i < 12; i++) { sums[i + 1] = tlOf(i + 1, A, 900 + i, i + 1, i % 3 === 0 ? 0.6 : 0); per[A].push(String(i + 1)); }
    for (let i = 0; i < 12; i++) { sums[i + 101] = tlOf(i + 101, 950 + i, H, i + 1, i % 4 === 0 ? 0.6 : -0.1); per[H].push(String(i + 101)); }
    for (let i = 0; i < 900; i++) sums[1000 + i] = tlOf(1000 + i, 3000 + (i % 30), 3100 + (i % 29), 2 + (i % 60), i % 5 === 0 ? 0.7 : i % 7 === 0 ? -0.7 : 0); // (a league's pool: 900 games, a fifth of them routs)
    const mkD = () => { const game = { id: 1, sport: 'nba', season: 2027, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], period: 0, periodName: '', timeRemainingMinutes: null, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 };
      return { game, live: false, stats: null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {} }, teamData: [{ team: TM[A] }, { games: [] }, TM[A], { team: TM[H] }, { games: [] }, TM[H]], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched: {}, perTeam: per, sums }, posts: { posts: [] }, postComments: [] }; };
    const asked = X => { const L = [], d = mkD(); const t = process.hrtime.bigint(); X.askedReadings(d, L, { tk, sport: 'nba', solo: false, game: d.game, pools: {} }); return { txt: sec(L.join('\n'), 'BLOWOUTS & DROUGHTS'), ms: Number(process.hrtime.bigint() - t) / 1e6 }; };
    const X = load(['askedReadings'], {}, { file: FILE }), Xb = baseFile ? load(['askedReadings'], {}, { file: baseFile }) : null;
    const a = asked(X), b = Xb ? asked(Xb) : null;
    const no169 = s => s.replace(/ · the game's 2nd half after a 20\+ margin at the half either way \(\d+\): [^\n·]*?under that in \d+\/\d+/g, '').replace(/ · a 20\+ margin at the half \(\d+\): the 2nd half totalled [^\n·]*?10th–90th \d+–\d+/g, ''); // (1.69.0 (c) adds these two parts on purpose — the NBA's "2nd Half Total" asks; the rest is still 1.66.0's word for word)
    check('§3 BLOWOUTS & DROUGHTS over a league of 900 games: the section word for word as 1.66.0 writes it (its league line too)', !!b && a.txt.length > 200 && no169(a.txt) === b.txt && /All NBA games on file/.test(a.txt), b ? { len: no169(a.txt).length, base: b.txt.length } : 'no 1.66.0 copy (git show ca2f3c2)');
    check('…the league\'s average "over the same minutes" worked out once a step, not once a game (avgAt)', /const avgAt = \(gs, f\) =>/.test(SRC) && /allAt = avgAt\(gs, \(h, k\) => rateAll\(h\.tl, k, 16\)\)/.test(SRC) && /ownAt = avgAt\(sides, \(h, k\) => rateOwn\(h, k, 16\)\)/.test(SRC));
    if (b) console.log(`      (askedReadings over the pool: ${a.ms.toFixed(0)} ms, 1.66.0 ${b.ms.toFixed(0)} ms)`);
  });

  // ── §4 the ticker reads a line's numbers once ─────────────────────────────────────────────────────────────────────────────────
  T('§4', () => {
    const F = { game: { id: 77, sport: 'nba', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 18, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 48, awayTeam: { key: 'BOS' }, homeTeam: { key: 'DAL' } } };
    const run = file => {
      const writes = [], dsReads = { n: 0 };
      const mk = (d, s = '1080', h = '18', m = '9', g = null) => {
        const lp = { set textContent(v) { writes.push([d, v]); } }, lc = { set textContent(v) { writes.push(['c', v]); } };
        const ds0 = { s, h, m, t: '1', ...(d != null ? { d } : {}), ...(g ? { g, k: 'total' } : {}) };
        const dataset = new Proxy(ds0, { get(t, k) { if (typeof k === 'string') dsReads.n++; return t[k]; }, set(t, k, v) { t[k] = v; writes.push(['ds.' + String(k), v]); return true; }, deleteProperty(t, k) { delete t[k]; writes.push(['ds-' + String(k)]); return true; } });
        return { dataset, querySelector: q => (q === '.lp' ? (d === 'clock' ? null : lp) : q === '.lc' && d === 'clock' ? lc : null) };
      };
      const els = [mk('1'), mk('3'), mk(null), mk('clock', '1080', '0', '0'), mk('2', '1080', '18', '9', 'glide1')];
      const body = { style: {}, scrollTop: 0, innerHTML: '', querySelector: () => null, querySelectorAll: q => (q === '.lt[data-t="1"]' ? els : []) };
      const root = { set innerHTML(v) {}, querySelector: q => (q === '.body' ? body : { innerHTML: '', addEventListener() {} }), addEventListener() {} };
      const X = load(['mount', 'tickLive', 'startTick', 'noteObs', 'cur', 'view'], { settings: { minConf: 60 } }, { file, doc: { hidden: false, createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} }, body: { appendChild() {} }, addEventListener() {} } });
      X.mount(); X.view.open = true;
      const t0 = 1797400000000;
      Object.assign(X.cur, { sport: 'nba', key: 'nba:77', watch: { id: 77, sport: 'nba' }, game: { ...F.game }, gameAt: 0 });
      X.noteObs({ ...F.game, timeRemainingSeconds: 10 }, t0, 'read'); X.noteObs(F.game, t0 + 10000, 'read');
      try {
        at(t0 + 10000); X.startTick(); X.tickLive(); const r1 = dsReads.n;
        for (let t = 10050; t <= 13000; t += 50) { at(t0 + t); X.tickLive(); }
        return { writes, first: r1, rest: dsReads.n - r1 };
      } finally { Date.now = realNow; }
    };
    // (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — tenths on a card's clock were the
    //  defect; every clock is now Real's form, clockTxt: whole seconds, tenths in the last minute. 1.66.0's writes are compared in that form —
    //  each clock write of its put in Real's form, and one that repeats the clock's last text left out, as the ticker writes only a change)
    const realForm = v => { const m = /^(\d+):(\d\d)\.\d$/.exec(String(v)); return m && +m[1] >= 1 ? `${m[1]}:${m[2]}` : v; };
    const asReal = w => { const last = new Map(), out = []; for (const x of w) { if (x[0] === 'c') { const v = realForm(x[1]); if (last.get('c') === v) continue; last.set('c', v); out.push(['c', v]); } else out.push(x); } return out; };
    const a = run(FILE), b0 = baseFile ? run(baseFile) : null, b = b0 ? { ...b0, writes: asReal(b0.writes) } : null;
    check('§4 the live lines tick as before: every write the same, in the same order (3 s of frames, a clock and four lines)', !!b && a.writes.length > 5 && JSON.stringify(a.writes) === JSON.stringify(b.writes), b ? { n: a.writes.length, nb: b.writes.length, first: a.writes.slice(0, 6) } : 'no 1.66.0 copy');
    check('…a line\'s data-* read once, at its first frame — never again in the 60 frames after it (1.66.0 read them every frame)', a.rest === 0 && (!b || b.rest > 1000), { rest: a.rest, base: b && b.rest });
    check('…the glide\'s data-go still written on the element itself (the one data-* the ticker owns)', /if \(go\) el\.dataset\.go = go; else delete el\.dataset\.go;/.test(SRC) && /kid\.d = |d: \{ s: \+ds\.s, h: \+ds\.h, m: \+ds\.m, hs: \+ds\.hs/.test(SRC));
  });

  // ── §5 a combo's chance now: each leg's draws ranked once ─────────────────────────────────────────────────────────────────────
  await (async () => {
    const NAMES = ['sgpBuild', 'sgpSimFor', 'sgpBits', 'sgpCountNow', 'sgpVar', 'fracLeftRaw', 'goalCurve', 'supportOf', 'trackPick', 'tagBets', 'genLines', 'genPred', 'cur', 'settings', 'SGP_N', 'SGP_W', ...(has('sgpOrd') ? ['sgpOrd', 'sgpCut'] : [])];
    let S; try { S = load(NAMES, { settings: { totalsHigh: false, minConf: 60, learn: true } }, { file: FILE }); } catch (e) { check('§5 (the script loads)', false, String(e)); return; }
    const { FX, moment, build } = require('./_sgp_fx')(S, 60);
    const N = S.SGP_N, W = S.SGP_W, pc = b => { let n = 0; for (let w = 0; w < W; w++) { let q = b[w]; while (q) { q &= q - 1; n++; } } return n; };
    /** The 1.66.0 way: a stand-in leg at the chance, sgpBits' own draws. */
    const bitsOld = (sim, ref, p) => { const base = sim.legs.get(ref), k = `~t${ref}|${p}`; sim.legs.set(k, { ...base, c: p * 100 }); try { return sim.bits.get(`${k}|*`) || S.sgpBits(sim, k); } finally { sim.legs.delete(k); sim.bits.delete(`${k}|*`); sim.bits.delete(`${k}|${sim.kappa}`); } };
    const countOld = (sim, legs) => { let A = null; for (const l of legs) { const b = bitsOld(sim, l.ref, l.p); if (!b) return null; if (!A) A = Uint32Array.from(b); else for (let w = 0; w < W; w++) A[w] &= b[w]; } return A ? pc(A) / N : null; };
    const PS = [0, 1e-5, 1 / N, 0.5 / N, 0.013, 0.1, 0.25, 0.3333, 0.5, 0.5 + 0.5 / N, 0.61803, 0.75, 0.9, 0.97, 0.9999, 1 - 1 / N, 1];
    let legsN = 0, kinds = new Set(), bad = [], combos = 0, cbad = [];
    let t = 1797400000000;
    for (const sport of Object.keys(FX)) {
      const m = moment(FX[sport]()), b = build(S, m), sim = S.sgpSimFor(b.saved); if (!sim) { bad.push(`${sport}: no simulation`); continue; }
      const refs = [...sim.legs.keys()].filter(r => !/^~/.test(r));
      for (const ref of refs) {
        const leg = sim.legs.get(ref), x = S.sgpVar(sim, leg.v); if (!x) continue;
        legsN++; kinds.add(x.int ? 'int' : 'cont');
        for (const p of PS) { at(t += 1001); const now = S.sgpCountNow(sim, [{ ref, p }]), old = countOld(sim, [{ ref, p }]); if (now !== old) bad.push(`${sport} ${ref} p=${p}: ${now} vs ${old}`); }
      }
      // two- and three-leg combos at random chances
      let sd = 5; const R = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
      for (let c = 0; c < 40 && refs.length >= 2; c++) {
        const k = 2 + (c % 2), pick = []; while (pick.length < Math.min(k, refs.length)) { const r = refs[Math.floor(R() * refs.length)]; if (!pick.includes(r)) pick.push(r); }
        const legs = pick.map(ref => ({ ref, p: Math.max(1e-4, Math.min(1, R())) }));
        at(t += 1001); const now = S.sgpCountNow(sim, legs), old = countOld(sim, legs); combos++; if (now !== old) cbad.push(`${sport} ${pick.join('+')}: ${now} vs ${old}`);
      }
    }
    check('§5 a leg\'s chance now counted from its draws ranked once: the very count sgpBits gives, at 17 chances from 0 to 1, every leg of the five sports\' combos', legsN > 30 && bad.length === 0 && has('sgpOrd'), { legs: legsN, kinds: [...kinds], bad: bad.slice(0, 5) });
    check('…and every combo of two and three legs at random chances: the same together', combos >= 150 && cbad.length === 0 && has('sgpOrd'), { combos, bad: cbad.slice(0, 5) });
    // the ranking kept; a NaN left to sgpBits; two legs ranked a second
    T('§5b', () => {
      const m = moment(FX.nba()), b = build(S, m), sim = S.sgpSimFor(b.saved), refs = [...sim.legs.keys()].filter(r => !/^~/.test(r));
      at(t += 5000); const o1 = S.sgpOrd(sim, sim.legs.get(refs[0])), o2 = S.sgpOrd(sim, sim.legs.get(refs[0]));
      check('…a leg\'s ranking made once and kept on its simulation (sim.ord)', !!o1 && o1 === o2 && sim.ord instanceof Map);
      at(t += 5000); sim.ord = new Map(); const got = refs.slice(0, 8).map(r => S.sgpOrd(sim, sim.legs.get(r)));
      at(t += 1001); const more = S.sgpOrd(sim, sim.legs.get(refs.slice(0, 8).find((r, i) => got[i] === null)));
      check('…two new legs ranked a second at most — the rest counted by sgpBits till their turn (the same count), the next two a second later', sim.ord.size === 3 && got.filter(Boolean).length >= 2 && got.filter(o => o === null).length >= 1 && !!more, { kept: sim.ord.size, got: got.map(o => (o ? 'ranked' : String(o))) });
      at(t += 5000);
      const leg = sim.legs.get(refs[0]), x = S.sgpVar(sim, leg.v), bogus = { ...leg, v: `${leg.v}#nan` }; const xv = Float64Array.from(x.v); xv[17] = NaN; sim.vars.set(`${bogus.v}|*`, { ...x, v: xv, kd: false });
      sim.legs.set('NANLEG', bogus);
      const oN = S.sgpOrd(sim, bogus), cN = S.sgpCountNow(sim, [{ ref: 'NANLEG', p: 0.5 }]), cO = countOld(sim, [{ ref: 'NANLEG', p: 0.5 }]);
      check('…a leg whose draws hold a NaN is left to sgpBits (false), and counts as it always did', oN === false && cN === cO, { oN, cN, cO });
      sim.legs.delete('NANLEG');
      const cut = S.sgpCut(o1, Math.round(0.42 * N)), old = bitsOld(sim, refs[0], 0.42);
      check('…sgpCut at a chance: the draws themselves the same as sgpBits\' (bit for bit)', cut.length === old.length && cut.every((w, i) => w === old[i]));
    });
    Date.now = realNow;
  })();

  // ── the house rules ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  check('the pinned strings the browser tests replace are still there', SRC.includes('}, 36000);') && SRC.includes('Date.now() - lastLiveCheck < 69000') && SRC.includes("attachShadow({ mode: 'closed' })") && SRC.includes('if (now - sgpTickAt < 1200) return;') && SRC.includes('function tickLive() { return slowTime(\'tick\', tickLiveNow); }'));
  check('every write still goes through gsOk, counted before it is made (stBump): a copy kept of the old value is never used again', /const gsOk = \(k, v\) => \{\s*stBump\(k\);/.test(SRC));
  done();
})();
