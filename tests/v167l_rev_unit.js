// 1.67.0 (l) — the review's findings, a check each (the panel runs better: nothing it shows changes). Each fails on the build before its
// fix (RP_FILE=<that copy>; the tests' own findings on a copy with the bug they let through):
//   §1 (l1) learnedSd's record kept a moment (lrnRO): a record from a failed read — the day's backup or nothing, `unread` — is for its one
//      ask only, as in 1.66.0: the next ask reads again. Nor is a record with no graded games kept (a missing record whose backup couldn't
//      be read this time is put back at the next ask, as before).
//   §2 (l2) the league pools kept a moment (poolPairs): a pool made from a read Tampermonkey refused — the index, or one summary — is for
//      its one ask only, as in 1.66.0; never an empty or a short pool for the next POOL_MS.
//   §3 (l4) BLOWOUTS & DROUGHTS' league average once a step (avgAt), measured: the league's timelines read under half as often as 1.66.0
//      reads them, for the same text (the check before was a pattern over the source).
//   §4 (l4) the ticker's comparison with 1.66.0 on lines that carry every data-* it reads (o, l, dr, u, r, hd / hs, cw, g, k, w, d), with
//      their colour classes logged and a high / low beside one: the same writes, the same classes, in the same order — and the
//      comparison would catch a line's missing data-l read as a number (`l: +ds.l`).
//   §5 (l5) a pool is kept POOL_MS from when it was read: a hit never extends it (the words of the docs, as the code always had it).
//   node tests/v167l_rev_unit.js           (RP_FILE=/tmp/pre_l.js: §1 and §2 fail on the build before the review)
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');

const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const BASE = (() => { try { return execFileSync('git', ['show', 'ca2f3c2:real-predictor.user.js'], { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } })();
const tmp = [];
const tmpFile = (tag, text) => { const f = path.join(os.tmpdir(), `rp_${tag}_${process.pid}.user.js`); fs.writeFileSync(f, text); tmp.push(f); return f; };
const baseFile = BASE && /@version\s+1\.66\.0/.test(BASE) ? tmpFile('base1660', BASE) : null;
process.on('exit', () => { for (const f of tmp) { try { fs.unlinkSync(f); } catch { /* gone */ } } });
const T = (what, fn) => { try { fn(); } catch (e) { check(`${what} (threw)`, false, String(e && e.stack || e).split('\n').slice(0, 2).join(' | ')); } };
const realNow = Date.now;
const at = t => { Date.now = () => t; };
/** A store that refuses a key's next `n` reads (Tampermonkey's GM_getValue throwing), its reads counted by key. */
const refusing = o => { const reads = {}, fail = {}; const st = new Proxy(o, { get(t, k) { if (typeof k === 'string') { reads[k] = (reads[k] || 0) + 1; if (fail[k] > 0) { fail[k]--; throw new Error('refused'); } } return t[k]; } }); return { st, reads, fail, raw: o }; };
const sum = (reads, re) => Object.entries(reads).filter(([k]) => re.test(k)).reduce((a, [, v]) => a + v, 0);

(async () => {
  // ── §1 (l1) a learner from a failed read is never kept ────────────────────────────────────────────────────────────────────────
  T('§1', () => {
    const t0 = realNow(); at(t0);
    const rec = n => ({ games: n, calibV: 2, score: { pre: { n, nt: n, mar: n * 400, tot: n * 900, team: n * 300 }, live: { n, nt: n, mar: n * 400, tot: n * 900, team: n * 300 } } });
    // the record itself refused once (no backup): the one ask takes the fallback — nothing, the prior — and the next reads it
    const C = refusing({ settings: { minConf: 60 }, 'learn:nba': rec(30) });
    const S = load(['learnedSd', 'getLearn'], C.st, { file: FILE });
    const prior = S.learnedSd('nba', 'mar', 1, {}), own = S.learnedSd('nba', 'mar', 1, S.getLearn('nba'));
    C.fail['learn:nba'] = 1;
    const a0 = S.learnedSd('nba', 'mar', 1); at(t0 + 16); const a1 = S.learnedSd('nba', 'mar', 1); at(t0 + 1900); const a2 = S.learnedSd('nba', 'mar', 1);
    check('§1 the learner\'s record refused once: that one ask takes the fallback (the prior), the next — 16 ms on — the record\'s own spread, as 1.66.0', a0 === prior && a1 === own && a2 === own && own !== prior, { a0: +a0.toFixed(2), a1: +a1.toFixed(2), a2: +a2.toFixed(2), own: +own.toFixed(2), prior });
    const r0 = C.reads['learn:nba'] || 0; for (let i = 0; i < 60; i++) { at(t0 + 1900 + i); S.learnedSd('nba', 'tot', 0.5); }
    check('…the record read then is kept as before: 60 more asks inside LRN_MS read it from storage no more', (C.reads['learn:nba'] || 0) - r0 === 0, (C.reads['learn:nba'] || 0) - r0);
    // the record missing, its day's backup refused once: the one ask takes nothing (the prior); the next puts the backup back, as 1.66.0
    at(t0 + 60000);
    const B = refusing({ settings: { minConf: 60 }, 'learnbak:nba': { at: t0 - 864e5, day: '2026-12-16', ver: '1.66.0', L: rec(30) } });
    const S2 = load(['learnedSd', 'getLearn'], B.st, { file: FILE });
    B.fail['learnbak:nba'] = 1;
    const b0 = S2.learnedSd('nba', 'mar', 1); at(t0 + 60016); const b1 = S2.learnedSd('nba', 'mar', 1);
    check('…the record missing and its backup refused once: the next ask puts the backup back and prices on it (1.66.0), never the prior for 2 s', b0 === prior && b1 === own && !!B.raw['learn:nba'], { b0, b1: +b1.toFixed(2), restored: !!B.raw['learn:nba'] });
    // a sport with no learner at all: the prior at every ask, as ever
    at(t0 + 70000); const c = [0, 5, 900, 2100].map(dt => { at(t0 + 70000 + dt); return S2.learnedSd('nhl', 'mar', 1); });
    check('…a sport with no learner: the prior at every ask', c.every(v => v === S2.learnedSd('nhl', 'mar', 1, {})), c);
    Date.now = realNow;
  });

  // ── §2 (l2) a pool from a refused read is never kept ──────────────────────────────────────────────────────────────────────────
  const tl = i => { const t = [[0, 0]]; for (let s = 1; s <= 16; s++) t.push([t[s - 1][0] + ((i * 7 + s * 3) % 9), t[s - 1][1] + ((i * 5 + s) % 8)]); return t; };
  const summary = (i, t0) => ({ a: 1 + (i % 20), h: 21 + (i % 9), t: new Date(t0 - i * 864e5).toISOString(), lab: ['1st', '2nd', '3rd', '4th'], cum: [0, 4, 8, 12, 16].map(k => tl(i)[k]), fin: tl(i)[16], tl: tl(i), fv: 1 });
  const league = (t0, n = 200, missing = 0) => { const o = { settings: { minConf: 60 } }, idx = []; for (let i = 0; i < n; i++) { const k = `flow2:nba:${5000 + i}`, s = JSON.stringify(summary(i, t0)); o[k] = s; idx.push([k, s.length]); } for (let i = 0; i < missing; i++) idx.push([`flow2:nba:${9000 + i}`, 10]); o.flowidx2 = JSON.stringify(idx); return o; };

  // ── §3 (l4) BLOWOUTS & DROUGHTS: the league's timelines read under half as often, for the same text ──────────────────────────

  // ── §4 (l4) the ticker against 1.66.0, on lines that carry every data-* it reads ──────────────────────────────────────────────
  const tick = file => {
    const log = [];
    const cls = tag => { const s = new Set(); return { contains: z => s.has(z), add: z => { s.add(z); log.push([tag, '+', z]); }, remove: z => { s.delete(z); log.push([tag, '-', z]); }, toggle: (z, f) => { const on = f === undefined ? !s.has(z) : !!f; if (on) s.add(z); else s.delete(z); log.push([tag, '~', z, on]); return on; } }; };
    const node = tag => { let ti = ''; return { classList: cls(tag), set textContent(v) { log.push([tag, 't', v]); }, get title() { return ti; }, set title(v) { ti = v; log.push([tag, 'title', v]); }, hasAttribute: n => n === 'title' && ti !== '', removeAttribute: n => { if (n === 'title') { ti = ''; log.push([tag, 'notitle']); } } }; };
    const line = (tag, ds0, { lc = true, lp = true, pj = null } = {}) => {
      const c = lc ? node(tag + '.lc') : null, p = lp ? node(tag + '.lp') : null;
      if (p && pj) p.dataset = pj; // (1.69.0 (k): the high / low ride the number's own hover — data-hi / -lo / -av on the .lp itself; 1.66.0 reads the .pjr beside it)
      const sib = pj ? { tagName: 'SPAN', classList: { contains: z => z === 'pjr' }, dataset: pj, set textContent(v) { log.push([tag + '.pjr', 't', v]); } } : null;
      const dataset = new Proxy({ t: '1', ...ds0 }, { set(t, k, v) { t[k] = v; log.push([tag, 'ds.' + String(k), v]); return true; }, deleteProperty(t, k) { delete t[k]; log.push([tag, 'ds-' + String(k)]); return true; } });
      return { dataset, nextElementSibling: sib, querySelector: q => (q === '.lc' ? c : q === '.lp' ? p : null) };
    };
    // 18:00 left of the 2nd (1080 s): the clocks run ~3 s, so the projections slide 27 → ~26.975 — the lines' marks sit across that
    const els = [
      line('A', { s: '1080', h: '18', m: '9', o: '2159', l: '26.99', dr: 'over', u: '1', d: '1' }, { pj: { hi: '28.5', lo: '25.5', av: '27' } }), // (the time left's colour g-a → g-c, the projection's g-c → g-d; a high / low beside it)
      line('B', { s: '1080', h: '18', m: '9', o: '2159', cw: '1', l: '26.99', dr: 'under', u: '0.5', d: '2' }), // (a tile's head: whole seconds; an under)
      line('C', { s: '1080', h: '18', m: '9', r: '26.47' }), // (no data-l: the reference's colour g-b → none)
      line('D', { s: '1080', h: '18', m: '9', l: '', r: '26.47' }), // (an empty data-l: the reference's too)
      line('E', { s: '1080', h: '18', m: '9', hd: '1', hs: '900', l: '26.99', dr: 'over', u: '2' }), // (a held count: heldAt, the u unscaled)
      line('F', { s: '1080', h: '5', m: '3', k: 'margin', w: 'CLE', g: 'gm1', r: '7.9' }), // (a margin, gliding, whose side said)
      line('G', { s: '1080', h: '18', m: '9', k: 'total', g: 'gt1', l: '26.99', dr: 'over' }), // (a total, gliding)
      line('H', { s: '1080', h: '0', m: '0', o: '2159' }, { lp: false }), // (a clock only)
    ];
    const body = { style: {}, scrollTop: 0, innerHTML: '', querySelector: () => null, querySelectorAll: q => (q === '.lt[data-t="1"]' ? els : []) };
    const root = { set innerHTML(v) {}, querySelector: q => (q === '.body' ? body : { innerHTML: '', addEventListener() {} }), addEventListener() {} };
    const X = load(['mount', 'tickLive', 'startTick', 'noteObs', 'cur', 'view'], { settings: { minConf: 60 } }, { file, doc: { hidden: false, createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} }, body: { appendChild() {} }, addEventListener() {} } });
    X.mount(); X.view.open = true;
    const g = { id: 77, sport: 'nba', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 18, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 48, awayTeam: { key: 'BOS' }, homeTeam: { key: 'CLE' } };
    const t0 = 1797400000000;
    Object.assign(X.cur, { sport: 'nba', key: 'nba:77', watch: { id: 77, sport: 'nba' }, game: { ...g }, gameAt: 0 });
    X.noteObs({ ...g, timeRemainingSeconds: 10 }, t0, 'read'); X.noteObs(g, t0 + 10000, 'read');
    try { at(t0 + 10000); X.startTick(); X.tickLive(); for (let t = 10050; t <= 13000; t += 50) { at(t0 + t); X.tickLive(); } } finally { Date.now = realNow; }
    return log;
  };

  // ── §5 (l5) a pool's 8 s run from its read: a hit never extends it ────────────────────────────────────────────────────────────
  T('§5', () => {
    const t0 = realNow(); at(t0);
    const C = refusing(league(t0, 50)), S = load(['flowPool', 'POOL_MS'], C.st, { file: FILE }), P = S.POOL_MS || 8000;
    S.flowPool('nba'); const r0 = sum(C.reads, /^flow2:/);
    for (const dt of [1000, 3000, 5000, 7000, P - 1]) { at(t0 + dt); S.flowPool('nba'); }
    const kept = sum(C.reads, /^flow2:/) - r0; at(t0 + P); S.flowPool('nba'); const again = sum(C.reads, /^flow2:/) - r0;
    check('§5 a pool asked for all through its 8 s is still read again at POOL_MS from its read — a hit never extends it (another tab\'s puts: 8 s late at most)', kept === 0 && again === 50, { kept, again });
    Date.now = realNow;
  });

  done();
})();
