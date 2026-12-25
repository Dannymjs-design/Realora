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
  T('§2', () => {
    const t0 = realNow(); at(t0);
    // the index refused once
    const C = refusing(league(t0));
    const S = load(['flowPool', 'pbpPool'], C.st, { file: FILE });
    C.fail.flowidx2 = 1;
    const n0 = S.flowPool('nba').length; at(t0 + 50); const n1 = S.flowPool('nba').length; at(t0 + 5000); const r = sum(C.reads, /^flow2:/); const n2 = S.flowPool('nba').length;
    check('§2 the cache\'s index refused once: that one ask has no pool, the next — 50 ms on — the whole league (200), as 1.66.0', n0 === 0 && n1 === 200 && n2 === 200, { n0, n1, n2 });
    check('…the pool read then is kept as before: an ask 5 s on reads no summary again', sum(C.reads, /^flow2:/) - r === 0, sum(C.reads, /^flow2:/) - r);
    // one summary refused once
    at(t0 + 60000);
    const D = refusing(league(t0));
    const S2 = load(['flowPool'], D.st, { file: FILE });
    D.fail['flow2:nba:5100'] = 1;
    const m0 = S2.flowPool('nba').length; at(t0 + 60050); const m1 = S2.flowPool('nba').length;
    check('…one summary refused once: that ask is one short (199), the next has it (200) — never a short pool for 8 s', m0 === 199 && m1 === 200, { m0, m1 });
    // a summary the index lists but storage no longer has (another tab's trim): not a refusal — the pool is kept as before
    at(t0 + 120000);
    const E = refusing(league(t0, 200, 3));
    const S3 = load(['flowPool'], E.st, { file: FILE });
    const k0 = S3.flowPool('nba').length, e0 = sum(E.reads, /^flow2:/); for (let i = 1; i <= 15; i++) { at(t0 + 120000 + i * 100); S3.flowPool('nba'); }
    check('…a summary listed but gone (another tab\'s trim) is no refusal: the pool (200) still kept — 15 more asks read no summary', k0 === 200 && sum(E.reads, /^flow2:/) - e0 === 0, { k0, reads: sum(E.reads, /^flow2:/) - e0 });
    // pbpPool the same way
    at(t0 + 180000);
    const po = { settings: { minConf: 60 } }, pidx = []; for (let i = 0; i < 40; i++) { const k = `pbp2:soccer:${8000 + i}`, s = JSON.stringify({ pv: 2, st: [[0, 0, 0]], S: 1 }); /* (1.84.45: soccer's pool takes its summaries of version 2 alone) */ po[k] = s; pidx.push([k, s.length]); } po.flowidx2 = JSON.stringify(pidx);
    const P = refusing(po), S4 = load(['pbpPool'], P.st, { file: FILE }); P.fail.flowidx2 = 1;
    const p0 = S4.pbpPool('soccer').length; at(t0 + 180050); const p1 = S4.pbpPool('soccer').length;
    check('…pbpPool the same: the index refused once, the next ask has its 40', p0 === 0 && p1 === 40, { p0, p1 });
    Date.now = realNow;
  });

  // ── §3 (l4) BLOWOUTS & DROUGHTS: the league's timelines read under half as often, for the same text ──────────────────────────
  T('§3', () => {
    const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
    const A = 11, H = 22, TM = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
    const NOW = new Date('2026-12-02T23:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
    const reads = { n: 0 };
    const counted = a => new Proxy(a, { get(t, k) { if (typeof k === 'string' && /^\d+$/.test(k)) reads.n++; return t[k]; } }); // (each read of a timeline's row)
    const mkSums = () => {
      let seed = 11; const R = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
      const tlOf = (a, h, ago, lean) => { const t = [[0, 0]]; for (let k = 0; k < 16; k++) t.push([t[k][0] + Math.round(R() * 12 * (1 + lean)), t[k][1] + Math.round(R() * 12 * (1 - lean))]); return { a, h, t: days(ago), lab: ['1st', '2nd', '3rd', '4th'], cum: [0, 4, 8, 12, 16].map(k => t[k]), fin: t[16], tl: counted(t) }; };
      const sums = {}, per = { [A]: [], [H]: [] };
      for (let i = 0; i < 12; i++) { sums[i + 1] = tlOf(A, 900 + i, i + 1, i % 3 === 0 ? 0.6 : 0); per[A].push(String(i + 1)); }
      for (let i = 0; i < 12; i++) { sums[i + 101] = tlOf(950 + i, H, i + 1, i % 4 === 0 ? 0.6 : -0.1); per[H].push(String(i + 101)); }
      for (let i = 0; i < 900; i++) sums[1000 + i] = tlOf(3000 + (i % 30), 3100 + (i % 29), 2 + (i % 60), i % 5 === 0 ? 0.7 : i % 7 === 0 ? -0.7 : 0); // (900 games, a fifth of them routs — v167l_unit §3's league)
      return { sums, per };
    };
    const asked = X => { const { sums, per } = mkSums(), L = [];
      const game = { id: 1, sport: 'nba', season: 2027, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], period: 0, periodName: '', timeRemainingMinutes: null, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 };
      const d = { game, live: false, stats: null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {} }, teamData: [{ team: TM[A] }, { games: [] }, TM[A], { team: TM[H] }, { games: [] }, TM[H]], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched: {}, perTeam: per, sums }, posts: { posts: [] }, postComments: [] };
      reads.n = 0; X.askedReadings(d, L, { tk, sport: 'nba', solo: false, game, pools: {} }); return { txt: sec(L.join('\n'), 'BLOWOUTS & DROUGHTS'), n: reads.n }; };
    const a = asked(load(['askedReadings'], {}, { file: FILE })), b = baseFile ? asked(load(['askedReadings'], {}, { file: baseFile })) : null;
    const no169 = s => s.replace(/ · the game's 2nd half after a 20\+ margin at the half either way \(\d+\): [^\n·]*?under that in \d+\/\d+/g, '').replace(/ · a 20\+ margin at the half \(\d+\): the 2nd half totalled [^\n·]*?10th–90th \d+–\d+/g, ''); // (1.69.0 (c) adds these two parts on purpose — the NBA's "2nd Half Total" asks; the rest is still 1.66.0's word for word)
    check('§3 BLOWOUTS & DROUGHTS over 900 games: word for word 1.66.0\'s, and the league\'s timelines read under half as often (the average once a step — avgAt; measured, not a pattern over the source)', !!b && a.txt.length > 200 && no169(a.txt) === b.txt && a.n < 0.5 * b.n, b ? { reads: a.n, base: b.n, ratio: +(a.n / b.n).toFixed(3), same: no169(a.txt) === b.txt } : 'no 1.66.0 copy (git show ca2f3c2)');
  });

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
  T('§4', () => {
    // (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — tenths on a card's clock were the
    //  defect; every clock is now Real's form, clockTxt: whole seconds, tenths in the last minute. 1.66.0's writes are compared in that form —
    //  each clock write of its put in Real's form, and one that repeats the clock's last text left out, as the ticker writes only a change)
    const realForm = v => { const m = /^(\d+):(\d\d)\.\d$/.exec(String(v)); return m && +m[1] >= 1 ? `${m[1]}:${m[2]}` : v; };
    const asReal = w => { const last = new Map(), out = []; for (const x of w) { if (/\.lc$/.test(x[0]) && x[1] === 't') { const v = realForm(x[2]); if (last.get(x[0]) === v) continue; last.set(x[0], v); out.push([x[0], 't', v]); } else out.push(x); } return out; };
    // (1.69.0 (k), the user's "Yes go with the recommendation": the high / low / avg left the card's text for the number's hover — 1.66.0's
    //  .pjr text is its title now, in pjTip's words —, and a margin is written as Results writes it — 1.66.0's "CLE +7.9" is "CLE by 7.9",
    //  "CLE −2.0" "BOS by 2.0" (BOS the game's other side), 0 "level". 1.66.0's writes are compared in that form.)
    const k169 = SRC.includes('const pjTip = ');
    const TIP = t => `Has ranged tonight: ${t}. The live number moves with the game: this is where it has been in this tab, not where it may end.`; // (1.84.45, R-030: "has ranged tonight" for what was, "likely" for what may come; "Where this tab has seen it on track for: …" before)
    const marW = v => { const m = /^(CLE|BOS) ([+−])(\d+\.\d)$/.exec(String(v)); if (!m) return v; if (+m[3] === 0) return 'level'; return m[2] === '+' ? `${m[1]} by ${m[3]}` : `${m[1] === 'CLE' ? 'BOS' : 'CLE'} by ${m[3]}`; };
    const as169 = w => (!k169 ? w : w.map(x => (/\.pjr$/.test(x[0]) && x[1] === 't' ? [x[0].replace(/\.pjr$/, '.lp'), 'title', TIP(x[2])] : x[0] === 'F.lp' && x[1] === 't' ? [x[0], 't', marW(x[2])] : x)));
    const a = tick(FILE), b = baseFile ? as169(asReal(tick(baseFile))) : null;
    const kinds = new Set(a.filter(w => w[1] === '+' || w[1] === '-').map(w => `${w[0]}${w[1]}${w[2]}`));
    const colours = ['A.lc+g-a', 'A.lc+g-c', 'A.lp+g-c', 'A.lp+g-d', 'C.lp+g-b', 'D.lp+g-b'].every(k => kinds.has(k)) && (k169 ? a.some(w => w[0] === 'A.lp' && w[1] === 'title' && /high 28\.5/.test(String(w[2]))) : a.some(w => w[0] === 'A.pjr')) && a.some(w => w[0] === 'F.lp' && /CLE/.test(String(w[2])));
    check('§4 the ticker on lines with every data-* it reads: the same writes as 1.66.0 — text, colour classes, the high / low, data-go — in the same order', !!b && colours && JSON.stringify(a) === JSON.stringify(b), b ? { n: a.length, nb: b.length, colours, swaps: [...kinds].slice(0, 12) } : 'no 1.66.0 copy');
    // the comparison has teeth: a line's missing data-l read as a number (NaN passes `!= ''`) takes the projection's colour, not the reference's
    const mut = SRC.includes(' l: ds.l,') ? tmpFile('mut_l', SRC.replace(' l: ds.l,', ' l: +ds.l,')) : null;
    const m = mut ? tick(mut) : null;
    check('…and it would catch a line\'s data-l read as a number (`l: +ds.l`: a line with no data-l loses its reference colour)', !!m && JSON.stringify(m) !== JSON.stringify(a) && !m.some(w => w[0] === 'C.lp' && w[1] === '+') && a.some(w => w[0] === 'C.lp' && w[1] === '+'), m ? { n: m.length } : 'no `l: ds.l` in the ticker');
  });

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
