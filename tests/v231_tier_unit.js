// 1.84.55 — college basketball's margin before a game from each side's results WITH who they were against (HOOPS_TIER, hoopsTierDiff; built and frozen Dec 24 2026 as "p1",
// tools/replay/pending). The owner, asked "Should I start building the ten steps in this order, with all six decisions as recommended?" — the second: these margins live now, their
// numbers and what Claude reads of them, January's games as the check —, Dec 25 2026: "Yes".
//   §1 the constants, the frozen ones to the letter.  §2 the margin by hand, men's and women's.  §3 the sides with less to read: Real's season numbers, no conference of its own, a word
//   with no level, no word on an opponent.  §4 (guards) nothing names a conference: the model is 1.84.52's to the last digit; the NBA and the WNBA are whatever the rows carry; the total
//   never moves.  §5 the free look keeps what it needs (flSlim, flModel), the gathering the opponent's conference; one kept by an older version says its old margin everywhere.
//   §6 the briefing: the same lines, the listed ones' numbers, and in women's college the home-edge words its points now make true.
//   §7 every request of ten sports, this build against itself with the levels out: men's college, numbers; women's, those and the home-edge words at their three places; the other eight
//   sports byte for byte. (Every comparison with an older build takes the levels out first: tests/_v1790.js, noTier.)
// The fixtures are made up, in Real's shapes.
//   node tests/v231_tier_unit.js   (RP_FILE=<another copy> runs it against that copy — every check not marked "(guard)" fails on 1.84.52)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path'), Module = require('module');
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share are tests/v234_lead_back_unit.js's; the NBA is a guard here)
require('./_script').always.noOti = 1; // (the NBA's overtime counted once in its totals is tests/lab_ot_once_unit.js's; the NBA is a guard here)
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const OFF = require('./_v1790').noTier(SRC); // (the levels taken out: the model as it was)
const BASE_REF = 'd3b430e', OLD = gitShow(BASE_REF); // (1.84.52 on main)
const has = (src, n) => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(src);
const NAMES = ['hoopsModel', 'HOOPS_TIER', 'HOOPS_PRE', 'HOOPS_MODEL', 'hoopsTierDiff', 'hoopsPts', 'flSlim', 'flModel', 'brief', 'cur'];
const L1 = src => load0(NAMES.filter(n => has(src, n)), { settings: { minConf: 75, learn: true } }, { src });
const S = L1(SRC), N = L1(OFF), O = OLD ? L1(OLD) : null;
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const near = (x, y, e = 1e-9) => Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= e;
const HT = S.HOOPS_TIER || {};

// ---------- fixtures: an 11-game list a side, each game with the opponent's conference as Real's schedule item names it
const A = 11, H = 22, NOW = Date.parse('2026-12-20T20:00:00Z'); Date.now = () => NOW;
let gid = 5000;
const list = (n, s, gen, oc) => Array.from({ length: n }, (_, i) => { const [us, them] = gen(i); return { g: gid++, s, sc: `${Math.max(us, them)}-${Math.min(us, them)}`, o: us > them ? 'W' : 'L', opp: 900 + i, v: i % 2 ? '@' : 'vs', d: 'Nov 1', ...(oc ? { oc: oc[i % oc.length] } : {}) }; });
const GA = b => i => [b - 8 + (i % 5) * 3, b + 6 + (i % 3) * 4], GH = b => i => [b + 6 + (i % 4) * 2, b - 6 + (i % 3) * 3], BASE = { ncaam: 72, ncaaw: 64, nba: 110, wnba: 82 };
const OCA = ['SEC', 'Big 12', 'SWAC', 'MEAC', null, 'SWAC', 'ACC', 'SWAC'], OCH = ['SWAC', 'MEAC', 'Big South', 'ACC', 'Sun Belt', 'OVC', 'Big 12', 'NEC'];
const finals = (sp, tid, gen) => Array.from({ length: 12 }, (_, i) => { const [us, them] = gen(i), home = i % 2 === 0, opp = 700 + tid * 20 + i; return { id: 60000 + tid * 100 + i, sport: sp, status: 'final', isClosed: true, dateTime: new Date(NOW - (i + 2) * 864e5).toISOString(), homeTeamId: home ? tid : opp, awayTeamId: home ? opp : tid, homeTeamScore: home ? us : them, awayTeamScore: home ? them : us }; });
const SEASON = sp => (sp === 'wnba' ? 2026 : 2027);
const dOf = (sp, o = {}) => {
  gid = 5000; const s = SEASON(sp), n = o.n || 11, tm = { [A]: { id: A, key: 'AWY', name: 'Aways', ...('ca' in o ? { conference: o.ca } : { conference: 'SWAC' }) }, [H]: { id: H, key: 'HOM', name: 'Homes', ...('ch' in o ? { conference: o.ch } : { conference: 'SEC' }) } };
  const sched = { [A]: [...list(30, s - 1, GA(BASE[sp]), o.noOc ? null : OCA), ...list(o.na ?? n, s, GA(BASE[sp]), o.noOc ? null : o.oca || OCA)], [H]: [...list(30, s - 1, GH(BASE[sp]), o.noOc ? null : OCH), ...list(n, s, GH(BASE[sp]), o.noOc ? null : OCH)] };
  const game = { id: 1, sport: sp, season: s, seasonType: 'regularseason', status: o.live ? 'inprogress' : 'scheduled', dateTime: new Date(NOW + 3600e3).toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: tm[A], homeTeam: tm[H], ...(o.live ? { period: sp === 'ncaam' ? 2 : 3, periodName: sp === 'ncaam' ? '2nd' : '3rd', timeRemainingMinutes: sp === 'ncaam' ? 14 : 4, timeRemainingSeconds: 0, awayTeamScore: 41, homeTeamScore: 45 } : {}) };
  return { game, live: !!o.live, stats: null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, tags: {}, pbp: {} }, teamData: [{ team: tm[A] }, { games: finals(sp, A, GA(BASE[sp])) }, tm[A], { team: tm[H] }, { games: finals(sp, H, GH(BASE[sp])) }, tm[H]], teamFeeds: o.feeds || [{ games: [] }, { games: [] }], flow: { sched, perTeam: {}, sums: {}, noShape: 1 }, posts: { posts: [] }, postComments: [], polls: [] };
};
const mdl = (X, sp, o) => X.hoopsModel(dOf(sp, o), sp);
// the rating by hand: the listed games' (margin + the opponent's level) averaged, pulled toward the side's own level
const lvl = (t, c) => (c == null || c === '' ? t[''] : c in t ? t[c] : 0);
const byHand = (sp, rows, own) => { const t = HT[sp].t, k = HT[sp].k, sc = rows.map(r => { const [x, y] = r.sc.split('-').map(Number); return (r.o === 'W' ? x - y : y - x) + lvl(t, r.oc); }), adj = sc.reduce((a, b) => a + b, 0) / sc.length; if (!(typeof own === 'string' && own in t)) return adj; const w = rows.length / (rows.length + k); return w * adj + (1 - w) * t[own]; };
const cur = (d, tid) => d.flow.sched[tid].filter(r => r.s === d.game.season);

// ================= 1. the constants
T('1a. HOOPS_TIER holds men\'s and women\'s college only — no NBA, no WNBA —, each with k 5 and a level a conference', () => [!!HT.ncaam && !!HT.ncaaw && Object.keys(HT).length === 2 && HT.ncaam.k === 5 && HT.ncaaw.k === 5 && Object.keys(HT.ncaam.t).length >= 32 && Object.keys(HT.ncaaw.t).length >= 30, Object.keys(HT)]);
T('1b. …and they are the frozen candidate\'s to the letter (tools/replay/pending/p1_RULE.md: never tuned again)', () => { const h = require('crypto').createHash('md5').update(JSON.stringify(HT)).digest('hex'); return [h === '2a9b42eda3fe9e85fc13b27a185c4363', h]; });
T('1c. the levels are whole points against the D1 average: the power conferences on top, the SWAC and the MEAC at the foot, and an opponent with no conference named far below in men\'s (a non-D1 side), near the average in women\'s (mostly an AAC or Summit side)', () => { const m = HT.ncaam.t, w = HT.ncaaw.t; return [Object.values(m).every(Number.isInteger) && Object.values(w).every(Number.isInteger) && m.SEC >= 10 && m['Big 10'] >= 10 && m.SWAC <= -8 && m.MEAC <= -8 && m[''] <= -30 && w.SEC >= 15 && w.SWAC <= -10 && Math.abs(w['']) <= 8 && m.SEC - m.SWAC >= 20 && w.SEC - w.SWAC >= 30, { m: [m.SEC, m.SWAC, m['']], w: [w.SEC, w.SWAC, w['']] }]; });
T('1d. the constant is one line a test can take out (const HOOPS_TIER = { … };), and with it out the script is the model as it was', () => [OFF !== SRC && Object.keys(N.HOOPS_TIER || { x: 1 }).length === 0, OFF !== SRC]);

// ================= 2. the margin by hand
for (const sp of ['ncaam', 'ncaaw']) {
  T(`2a. ${sp}: the margin is the two ratings' whole difference + home 3 — each rating its listed games' (margin + the opponent's conference level) averaged, pulled toward its own conference's level by n / (n + 5)`, () => { const d = dOf(sp), m = S.hoopsModel(d, sp), want = byHand(sp, cur(d, H), 'SEC') - byHand(sp, cur(d, A), 'SWAC') + 3; return [near(m.pre.margin, want, 1e-9) && m.pre.tier === true, { got: m.pre.margin, want }]; });
  T(`2b. ${sp === 'ncaam' ? '(guard: men\'s did already) ' : ''}${sp}: the points carry it — home less away is the margin, and they add up to the model's total`, () => { const m = mdl(S, sp); return [near(m.pre.h - m.pre.a, m.pre.margin) && near(m.pre.h + m.pre.a, m.pre.T), [m.pre.a, m.pre.h, m.pre.margin]]; });
  T(`2c. ${sp}: a power side that has beaten the foot of the game against a small school that has lost to the top of it — the margin is far past the model's as it was (the half of the two sides' own margins${sp === 'ncaam' ? ' × 1.25' : ''})`, () => { const m = mdl(S, sp), n = mdl(N, sp), was = sp === 'ncaam' ? n.pre.margin : n.pre.margin; return [m.pre.margin > was + 5 && !n.pre.tier, { now: m.pre.margin, was }]; });
  T(`2d. ${sp}: the same two sides' own margins against the other kind of schedule (the power side's wins over power sides, the small school's losses to small schools) are a much larger margin still — who they were against is read`, () => { const d1 = dOf(sp), d2 = dOf(sp); for (const r of d2.flow.sched[H]) r.oc = 'SEC'; for (const r of d2.flow.sched[A]) r.oc = 'SWAC'; const m1 = S.hoopsModel(d1, sp), m2 = S.hoopsModel(d2, sp); return [m2.pre.margin > m1.pre.margin + 10, [m1.pre.margin, m2.pre.margin]]; });
  T(`2e. ${sp}: few games, more of its own conference's level — with 3 games listed a side's rating is 3/8 its games and 5/8 its conference`, () => { const d = dOf(sp, { n: 3 }), m = S.hoopsModel(d, sp), want = byHand(sp, cur(d, H), 'SEC') - byHand(sp, cur(d, A), 'SWAC') + 3; return [near(m.pre.margin, want) && cur(d, H).length === 3, { got: m.pre.margin, want }]; });
}

// ================= 3. the sides with less to read
T('3a. women\'s college, a side on Real\'s season numbers (its list holds 2 of its 12 games): no opponents to read, so its own conference\'s level stands for its schedule — its rating (its season margin + the level) pulled toward the level', () => { const feeds = [{ statsInfo: { games: 12, season: 2027, stats: [{ label: 'ppg', value: '58.0' }, { label: 'oppg', value: '66.0' }] } }, { games: [] }], d = dOf('ncaaw', { na: 2, feeds }), m = S.hoopsModel(d, 'ncaaw'), t = HT.ncaaw.t, w = 12 / 17, ra = w * (58 - 66 + t.SWAC) + (1 - w) * t.SWAC; return [m.sides[0].season === true && near(m.pre.margin, byHand('ncaaw', cur(d, H), 'SEC') - ra + 3), { got: m.pre.margin, ra }]; });
T('3b. a side whose conference Real doesn\'t name (women\'s AAC and Summit sides): its own games alone, no pull', () => { const d = dOf('ncaaw', { ca: null }), m = S.hoopsModel(d, 'ncaaw'), want = byHand('ncaaw', cur(d, H), 'SEC') - byHand('ncaaw', cur(d, A), null) + 3; return [near(m.pre.margin, want), { got: m.pre.margin, want }]; });
T('3c. an opponent with no conference named takes the level kept under \'\', and a word with no level the D1 average (0)', () => { const d = dOf('ncaam', { oca: [null, 'A New League', 'SEC'] }), m = S.hoopsModel(d, 'ncaam'), want = byHand('ncaam', cur(d, H), 'SEC') - byHand('ncaam', cur(d, A), 'SWAC') + 3; return [near(m.pre.margin, want), { got: m.pre.margin, want }]; });
T('3d. a list in which nothing names an opponent\'s conference (one kept before they were) is read as a side with no opponents to read: its own margin + its own conference\'s level', () => { const d = dOf('ncaam', { noOc: 1 }), m = S.hoopsModel(d, 'ncaam'), t = HT.ncaam.t, w = 11 / 16, r = (s, c) => w * (s.f - s.ag + t[c]) + (1 - w) * t[c]; return [m.pre.tier === true && near(m.pre.margin, r(m.sides[1], 'SEC') - r(m.sides[0], 'SWAC') + 3), m.pre.margin]; });

// ================= 4. guards
const slim = m => JSON.stringify(m, (k, v) => (k === 'rows' ? undefined : typeof v === 'number' ? Math.round(v * 1e9) / 1e9 : v));
if (!O) noHistory(check, BASE_REF, '§4 against 1.84.52');
else {
  for (const sp of ['ncaam', 'ncaaw']) for (const live of [false, true]) T(`4a. (guard) ${sp} ${live ? 'in play' : 'pre-game'}: where nothing names a conference — neither side's own, no opponent's — the model is ${BASE_REF}'s to the last digit`, () => { const o = { noOc: 1, ca: undefined, ch: undefined, live }, a = slim(mdl(S, sp, o)), b = slim(mdl(O, sp, o)); return [a === b && !/"tier"/.test(a), a.slice(0, 160)]; });
  for (const sp of ['nba', 'wnba']) for (const live of [false, true]) T(`4b. (guard) ${sp} ${live ? 'in play' : 'pre-game'}: ${BASE_REF}'s to the last digit, whatever the rows and the sides carry`, () => { const a = slim(mdl(S, sp, { live })), b = slim(mdl(O, sp, { live })); return [a === b, a.slice(0, 160)]; });
  for (const sp of ['ncaam', 'ncaaw']) T(`4c. ${sp}: the total is ${BASE_REF}'s — only the split of it moves`, () => { const a = mdl(S, sp), b = mdl(O, sp); return [near(a.pre.T, b.pre.T) && Math.abs(a.pre.margin - b.pre.margin) > 3, [a.pre.T, b.pre.T, a.pre.margin, b.pre.margin]]; });
}
T('4d. (guard) with the levels taken out, both college leagues are the model as it was: men\'s points carry half the difference × 1.25 + 3, women\'s are each side\'s scoring and the other\'s allowing', () => { const m = mdl(N, 'ncaam'), w = mdl(N, 'ncaaw'), h = x => (x.sides[1].f + x.sides[0].ag) / 2 - (x.sides[0].f + x.sides[1].ag) / 2; return [near(m.pre.margin, h(m) * 1.25 + 3) && near(m.pre.h - m.pre.a, m.pre.margin) && near(w.pre.margin, h(w) + 3) && near(w.pre.h - w.pre.a, h(w)), [m.pre.margin, w.pre.margin]]; });

// ================= 5. the free look and the gathering keep what the margin reads
for (const sp of ['ncaam', 'ncaaw']) T(`5a. ${sp}: the free look's kept inputs hold each row's opponent conference and the two sides' own (flSlim), and its model is the gathering's own margin (flModel)`, () => { const d = dOf(sp), x = S.flSlim(d, sp), m0 = S.hoopsModel(dOf(sp), sp), m = S.flModel(sp, { x, ok: 1 }, { ...d.game, awayTeam: { key: 'AWY' }, homeTeam: { key: 'HOM' } }); return [x.sch[A].every(r => r.length === 5) && x.sch[A].some(r => r[4] === 'SEC') && Array.isArray(x.c) && x.c[0] === 'SWAC' && x.c[1] === 'SEC' && !!m && near(m.pre.margin, m0.pre.margin) && near(m.pre.h - m.pre.a, m0.pre.margin), { c: x.c, row: x.sch[A][x.sch[A].length - 1], m: m && m.pre.margin, m0: m0.pre.margin }]; });
T('5b. (guard) the NBA\'s kept rows are four long, as they were, and name no conference', () => { const x = S.flSlim(dOf('nba'), 'nba'); return [x.sch[A].every(r => r.length === 4) && !('c' in x), x.sch[A][0]]; });
T('5c. the gathering and the free look keep the opponent\'s conference of each schedule item for college basketball as for football — a field of an answer already read, no new read', () => { const n = SRC.split('...(GRID_MODEL[sport] || HOOPS_TIER[sport] ? { oc: it.opponent?.conference || null } : {})').length - 1; return [n === 2, n]; });
T('5d. the block reads nothing and stores nothing: from its comment to hoopsModel\'s doc, no request, no storage, no word to Claude or the problem log', () => { const a = SRC.indexOf('college basketball\'s margin before a game, from each side\'s results WITH who they were against'), b = SRC.indexOf('/* 1.79.0 — the rest of a basketball game as the script\'s own model has it'), blk = a > 0 && b > a ? SRC.slice(SRC.lastIndexOf('/*', a), b).replace(/\/\*[^]*?\*\//g, '') : ''; return [!!blk && !/realGet|bgGet|fetch\(|GM_|askClaude|claudeJson|edgeSend|note\(|noteOnce\(|gs\(/.test(blk) && /Measured offline, once/.test(SRC.slice(a, b)), blk.length]; });

{ const old = x => ({ ...x, c: undefined, sch: Object.fromEntries(Object.entries(x.sch).map(([k, v]) => [k, v.map(r => r.slice(0, 4))])) }), keys = { awayTeam: { key: 'AWY' }, homeTeam: { key: 'HOM' } };
  for (const sp of ['ncaam', 'ncaaw']) T(`5e. (guard) ${sp}: a free look kept by 1.84.52 (rows four long, no conference) says its old margin wherever it is asked — with the game on screen's own conferences and without —, never one worked out of half of what the margin reads`, () => { const d = dOf(sp), x = old(S.flSlim(d, sp)), a = S.flModel(sp, { x, ok: 2 }, d.game), b = S.flModel(sp, { x, ok: 3 }, { ...d.game, ...keys }), w = mdl(N, sp).pre; return [!a.pre.tier && !b.pre.tier && near(a.pre.margin, w.margin) && near(b.pre.margin, w.margin) && near(a.pre.h, w.h) && near(b.pre.h, w.h), [a.pre.margin, b.pre.margin, w.margin]]; }); }

// ================= 6. what Claude reads: the same words, the listed lines' numbers
const MOVED = [/^Before tip: /, /^One-sided game: /, /^ {2}by 20\+ /, /^ {2}from here: /, /^Right now \(/, /^Tonight the SCORING MODEL's regulation score splits this way/, /^# HOME & ROAD SCORING \(/];
const num = s => s.replace(/ \(\+[\d.]+ for the chance of overtime → [\d.]+\)/, '').replace(/\d+(?:\.\d+)?/g, '#'); // (the overtime clause is there only from 0.3 points: a larger margin has less of it)
for (const sp of ['ncaam', 'ncaaw']) for (const live of [false, true]) {
  T(`6a. ${sp} ${live ? 'in play' : 'pre-game'}: the briefing with the levels against the one without — the same lines in the same order; only SCORING MODEL's "Before tip", "One-sided game" (its "by 20+" and "from here"), "Right now" (in play) and PERIOD SHARES' split of the model's score (before the tip) differ${sp === 'ncaaw' ? ', and HOME & ROAD SCORING\'s heading' : ''}, and each of those in its numbers alone${sp === 'ncaaw' ? ' but for the home-edge words' : ''}`, () => {
    if (!S.brief || !N.brief) return [false, 'no brief'];
    const x = S.brief(dOf(sp, { live })).split('\n'), y = N.brief(dOf(sp, { live })).split('\n'), bad = [], hit = new Set();
    if (x.length !== y.length) return [false, [x.length, y.length]];
    for (let i = 0; i < x.length; i++) { if (x[i] === y[i]) continue; const k = MOVED.findIndex(r => r.test(x[i])); if (k < 0) { bad.push(x[i].slice(0, 90)); continue; } hit.add(k);
      const same = sp === 'ncaaw' && (k === 0 || k === 1 || k === 6) ? true : num(x[i]) === num(y[i]); if (!same) bad.push(`words: ${x[i].slice(0, 90)}`); }
    return [!bad.length && hit.has(0) && hit.has(1) && (live ? hit.has(4) : hit.has(5)) && (sp !== 'ncaaw' || hit.has(6)), bad.length ? bad : [...hit]];
  });
}
T('6b. women\'s college: its points now hold the home edge, and the words say so — "These team totals already hold the league\'s home edge.", no "which the Before tip points leave out" beside the one-sided margin, and HOME & ROAD SCORING\'s heading the clause men\'s college has', () => { const b = S.brief(dOf('ncaaw')), l1 = b.split('\n').find(l => /^Before tip: /.test(l)) || '', one = b.split('\n').find(l => /^One-sided game: /.test(l)) || '', hr = b.split('\n').find(l => /^# HOME & ROAD SCORING/.test(l)) || ''; return [/\. These team totals already hold the league's home edge\.$/.test(l1) && !/home edge/.test(one) && hr.includes("the SCORING MODEL's totals already hold the league's home edge: a side's own home / road gap well beyond it") && !hr.includes('do not hold'), [l1.slice(-70), hr.slice(250, 330)]]; });
T('6c. (guard) women\'s college where nothing names a conference: the words are as they were ("do not hold", the margin\'s own home-edge clause)', () => { const b = S.brief(dOf('ncaaw', { noOc: 1, ca: undefined, ch: undefined })), l1 = b.split('\n').find(l => /^Before tip: /.test(l)) || '', one = b.split('\n').find(l => /^One-sided game: /.test(l)) || ''; return [/These team totals do not hold the league's home edge\.$/.test(l1) && /this margin holds the league's home edge, HOM \+3\.0, which the Before tip points leave out/.test(one), [l1.slice(-60), one.slice(120, 300)]]; });
T('6d. (guard) the NBA\'s briefing is the same with the levels and without', () => { const a = S.brief(dOf('nba')), b = N.brief(dOf('nba')); return [a === b && a.length > 500, a.length]; });

// ================= 7. every request: this build against itself with the levels out
// the games and the harness are tests/v1790_payload_unit.js's, read as written up to its own comparison (its clock stands still at 2026-12-02), its home side an SEC one and college basketball's rows naming their opponents' conferences
const file = path.join(__dirname, 'v1790_payload_unit.js'), full = fs.readFileSync(file, 'utf8'), end = full.indexOf("// ---------- one request against 1.70.12's"), m = new Module(file, module);
m.filename = file; m.paths = module.paths; const put = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`the harness moved: ${a}`); return s.replace(a, () => b); };
m._compile(put(put(put(full.slice(0, end), 'body: M56(body)', 'body: body'), "sport === 'nfl' || sport === 'ncaaf' ? { oc:", "/^nc?f|^ncaa[mwf]$/.test(sport) ? { oc:"), "name: 'Homes', conference: 'MAC'", "name: 'Homes', conference: 'SEC'") + '\nmodule.exports = { requests, stepsRun, heldOf, HELD };', file);
const { requests, stepsRun, heldOf, HELD } = m.exports;
const userOf = b => { const c = b.messages && b.messages[0] && b.messages[0].content; return typeof c === 'string' ? c : JSON.stringify(b.messages); };
const restOf = b => JSON.stringify({ ...b, messages: (b.messages || []).map((x, i) => (i ? x : { ...x, content: '' })) });
const LINES = [...MOVED, /^projected_points blend the reading \(/, /^\{"summary":/], EDGE1 = " — this margin holds the league's home edge, HOM +3.0, which the Before tip points leave out"; // (the picks step's line of the two numbers blended; a review's own copy of the reading)
const HR = ["the SCORING MODEL's totals already hold the league's home edge: a side's own home / road gap well beyond it, over 8+ games each way, is worth a nudge toward tonight's side of it", "the SCORING MODEL's team totals do not hold the league's home edge in this league, so that edge is still to be counted: beyond it, a side's own home / road gap, over 8+ games each way, is worth a nudge toward tonight's side of it"];
/** a line of the build without the levels with what the three places say in women's college put in: the words this build must have there (its numbers aside) */
const words = (l, sp) => (sp !== 'ncaaw' ? l : l.replace("These team totals do not hold the league's home edge.", "These team totals already hold the league's home edge.").replace(EDGE1, '').replace(HR[1], () => HR[0]));
const side = l => num(l).replace(/\b(?:AWY|HOM) \+#/g, 'X +#'); // (which of the two the margin is for is part of the number)
(async () => {
  for (const sp of ['ncaam', 'ncaaw', 'nba', 'wnba', 'soccer', 'nhl', 'nfl', 'ncaaf', 'mlb', 'ncaabb']) { const bad = [], met = new Set(), place = [0, 0, 0], kinds = new Set(); let n = 0, moved = 0; const col = sp === 'ncaam' || sp === 'ncaaw';
    const cmp = (X, Y, w) => { if (X.length !== Y.length || !X.length) return bad.push([w, X.length, Y.length]); X.forEach((x, i) => { n++; kinds.add(x.k); const y = Y[i], u = userOf(x.body).split('\n'), v = userOf(y.body).split('\n'); if (JSON.stringify(x.body) === JSON.stringify(y.body)) return; moved++;
      if (!col || x.k !== y.k || restOf(x.body) !== restOf(y.body)) return bad.push([w, x.k, 'the kind, the prompt, the model, the schema or a setting']); if (u.length !== v.length) return bad.push([w, x.k, 'a line more or less']);
      u.forEach((l, k) => { const o = v[k]; if (l === o) return; const at = LINES.findIndex(r => r.test(l)); if (at < 0) return bad.push([w, x.k, l.slice(0, 120)]); met.add(at);
        if (at === 8) { const a = JSON.parse(l), b = JSON.parse(o), p = a.model_points, q = b.model_points; delete a.model_points; delete b.model_points; if (JSON.stringify(a) !== JSON.stringify(b) || Object.keys(p).join() !== Object.keys(q).join() || p.weight !== q.weight || Math.abs(p.total - q.total) > 0.3) bad.push([w, x.k, p, q]); return; } // (the review's copy of the reading: the model's own points in it, nothing else)
        if (side(l) !== side(words(o, sp))) bad.push([w, x.k, l.slice(0, 200), o.slice(0, 200)]);
        const tot = z => (/^(?:Before tip|Right now).*?, total ([\d.]+)/.exec(z) || [])[1]; if (tot(l) !== tot(o)) bad.push([w, x.k, 'the total', tot(l), tot(o)]);
        if (sp === 'ncaaw') [["These team totals already hold the league's home edge.", l], [EDGE1, o], [HR[0], l]].forEach(([z, t], q) => { if (t.includes(z)) place[q]++; }); }); }); };
    for (const live of [false, true]) for (const deep of [false, true]) { const f = src => requests(src, sp, { live, deep, review: !live && !deep }); cmp((await f(SRC)).sink, (await f(OFF)).sink, `${live ? 'in play' : 'before'}, ${deep ? 'deep' : 'standard'}`); }
    if (HELD[sp]) { const f = src => stepsRun(src, sp, { ...heldOf(sp), review: true }); cmp((await f(SRC)).sink, (await f(OFF)).sink, 'an update with its held lines'); }
    const all = ['reading', 'check', 'picks', 'review'].every(k => kinds.has(k));
    if (!col) check(`7. (guard) ${sp}: ${n} requests (the reading, the check, the picks, the review; before the start and in play, standard and deep${HELD[sp] ? ', an update with its held lines' : ''}), each the same with the levels and without, byte for byte`, !bad.length && !moved && n > 8 && all, bad.length ? bad.slice(0, 3) : n);
    else check(`7. ${sp}: ${n} requests: the prompts, the schemas and every line but the model's own are the same; those lines differ in their numbers${sp === 'ncaaw' ? ' and in the home-edge words at their three places ("Before tip", the one-sided margin, HOME & ROAD SCORING\'s heading), men\'s college\'s own' : ' alone'}; the total before the overtime\'s part never`, OFF !== SRC && !bad.length && moved === n && n > 8 && all && [0, 1, 3, 4, 5, 7, 8].every(k => met.has(k)) && (sp === 'ncaam' ? !met.has(6) : place.every(k => k > 0)), bad.length ? bad.slice(0, 3) : { n, moved, lines: [...met].sort((a, b) => a - b), place }); }
  done();
})().catch(e => { check('the file ran to its end', false, String(e && e.stack || e).slice(0, 600)); done(); });
