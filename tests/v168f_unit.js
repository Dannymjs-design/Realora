// 1.68.0 (f) — soccer, from the watching agents' ideas the user chose: who scores first and the quarter-hours before kick-off, the card
// window by side, the next goal on the Spread tile, the moving rest and the goals against tonight's xG on the Total tile, the comeback and
// ten-men notes on the Winner tile, the penalty taker's and Real's matchday squad's badges on a prop card, the cup stage on the game head,
// each league's added time on 📈, and what the briefing counted kept on the reading as `sk` (numbers and names only, outside `pred`, let go
// by slimOld). Display only: no request, no Claude call, nothing new to Claude. Made-up fixtures in Real's shapes. Every check of new
// behaviour fails on 1.67.0; the "(guard)" checks hold what must not change — on 1.67.0 they fail too where they call a function it
// hasn't got, but 2g (the NHL's own box, as it was) passes on both.
//   node tests/v168f_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
// (a name the copy doesn't have is left out of the load — on 1.67.0 its checks then fail as WRONG, never as a crash)
const has = n => new RegExp(`(?:function\\s+|(?:const|let)\\s+(?:[\\w$]+\\s*=\\s*[^;]*?,\\s*)?)${n.replace(/\$/g, '\\$')}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = f => { try { return f(); } catch (e) { return { err: String(e && e.stack || e).slice(0, 300) }; } };
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const pc = p => Math.round(Math.max(0, Math.min(1, p)) * 100);
const to100 = ps => { const s = ps.reduce((x, y) => x + y, 0), raw = ps.map(p => (100 * p) / s), fl = raw.map(Math.floor); let left = 100 - fl.reduce((x, y) => x + y, 0); for (const [, i] of raw.map((v, i) => [v - fl[i], i]).sort((x, y) => y[0] - x[0])) { if (left <= 0) break; fl[i]++; left--; } return fl; };

// ── 1. what the briefing counted, kept on the reading (socKeep → `sk`) ───────────────────────────────────────────────────────────
const A = 11, H = 22, TM = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const NOW = new Date('2026-12-02T23:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
const metaRow = (id, t, home, us, them, ago, opp = 900 + id) => ({ id, sport: 'soccer', season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t,
  homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? TM[t] : { id: opp, key: 'O' + opp }, awayTeam: home ? { id: opp, key: 'O' + opp } : TM[t] });
const mkD = (o = {}) => { const metas = o.metas || [], of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport: 'soccer', season: 2027, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], period: 0, awayTeamScore: 0, homeTeamScore: 0, ...(o.game || {}) };
  return { game, live: false, stats: o.stats || null, teamIds: [A, H], deep: o.deep || {}, key: [], feeds: [], players: o.players || { players: [] }, extra: { pastTalk: {}, ...(o.extra || {}) },
    teamData: [{ team: TM[A] }, { games: of(A) }, TM[A], { team: TM[H] }, { games: of(H) }, TM[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] }; };
const tbox = (t, o) => ({ teamId: t, statValues: sv(o.sv || {}), lineup: o.lineup, bench: o.bench, subMinutes: o.subMinutes });
const full = (A0, B0, o = {}) => ({ gameBoxScore: { teamBoxScores: [A0, B0] }, playerBoxScores: o.players || [], metadata: { scorers: o.scorers || {}, details: o.details || [] } });
const st5 = (m, g = [0, 0, 0, 0, 0]) => ({ m, s: [0, 0, 0, 0, 0], o: [0, 0, 0, 0, 0], x: [0, 0, 0, 0, 0], g });
{
  const S = load(['askedReadings', 'stateReadings', 'socKeep', 'diag', 'RED_CARD'], {});
  const state = (d, pools = {}) => { const L = []; S.stateReadings(d, L, { tk, sport: 'soccer', solo: false, game: d.game, pools }); return L.join('\n'); };
  const asked = (d, pools = {}) => { const L = []; S.askedReadings(d, L, { tk, sport: 'soccer', solo: false, game: d.game, pools }); return L.join('\n'); };
  const r = T(() => {
    // PENALTIES: ATA took 3 in 3 matches (Ivo Kahn, 2 scored), conceded 1; LEC none. XG & COMEBACKS' classes: every match on file (20) —
    // 12 with the away side behind 0-1 at 30' with 4× the leader's xG (1.2 to 0.3; 6 came back level), 8 behind and out-created (0.2 to 0.9)
    const stS = () => ({ a: st5([0, 20, 50, 20, 0]), h: st5([0, 20, 50, 20, 0]) });
    const pbp = { 100: { a: A, h: 1000, pv: 1, st: stS(), pk: [['a', 1109, 1, 30]], gl: [] }, 101: { a: A, h: 1001, pv: 1, st: stS(), pk: [['a', 1109, 0, 60], ['h', 7777, 1, 70]], gl: [] },
      102: { a: 1002, h: A, pv: 1, st: stS(), pk: [['h', 1109, 1, 20]], gl: [] }, 200: { a: 1200, h: H, pv: 1, st: stS(), pk: [], gl: [] }, 201: { a: 1201, h: H, pv: 1, st: stS(), pk: [], gl: [] } };
    const pool = Array.from({ length: 20 }, (_, k) => (k < 12 ? { a: 5000 + k, h: 5100 + k, pv: 1, pk: [], sn: [[30, 0, 1, 1.2, 0.3], [60, 0, 1, 1.5, 0.4]], rf: k < 6 ? [1, 1] : [0, 1] } : { a: 5000 + k, h: 5100 + k, pv: 1, pk: [], sn: [[30, 0, 1, 0.2, 0.9]], rf: [0, 2] }));
    const players = { players: [{ id: 1109, teamId: A, firstName: 'Ivo', lastName: 'Kahn', displayName: 'Ivo Kahn', position: 'F' }] };
    const dS = mkD({ extra: { pbp }, players }); state(dS, { pbp: pool });
    // REFEREE (v150's): ATA's 6 — 3 with M. Oliver (6 cards each), 3 others (4); LEC's 6 at 3 → the two sides' 4.0, his shift +0.86 (6 − 4) × 3/7
    const deepR = {}, metasR = [], ref = [{ label: 'Main Official - M. Oliver' }];
    for (let k = 0; k < 6; k++) { const id = 800 + k, him = k < 3; metasR.push(metaRow(id, A, false, 1, 0, k + 1)); deepR[id] = full(tbox(A, { sv: { yellow: him ? 3 : 2, red: 0, sot: 4 } }), tbox(900 + id, { sv: { yellow: him ? 3 : 2, red: 0, sot: 3 } }), { details: him ? ref : [] }); }
    for (let k = 0; k < 6; k++) { const id = 850 + k; metasR.push(metaRow(id, H, true, 1, 0, k + 1)); deepR[id] = full(tbox(H, { sv: { yellow: 2, red: 0, sot: 4 } }), tbox(900 + id, { sv: { yellow: 1, red: 0, sot: 3 } })); }
    const dR = mkD({ metas: metasR, deep: deepR, stats: { metadata: { details: ref } } }); asked(dR);
    const dR2 = mkD({ metas: metasR, deep: deepR }); asked(dR2); // (no referee named: nothing of his kept)
    // RED CARDS (v150's): ATA 4 matches a man down from 60' (60' 11 v 11 scoring 1, 30' a man down conceding 1); the league 40 matches
    const deepM = {}, metasM = [];
    for (let k = 0; k < 8; k++) { const id = 200 + k; metasM.push(metaRow(id, A, false, 1, 1, k + 1)); deepM[id] = full(tbox(A, { sv: { sot: 4, chance: 10, yellow: 2, red: 0, pos: 50 } }), tbox(900 + id, { sv: { sot: 3, chance: 9, yellow: 1, red: 0, pos: 50 } })); }
    const pbpM = {};
    for (let i = 0; i < 4; i++) pbpM[300 + i] = { a: A, h: 900 + i, P: 2, rf: [1, 1], gl: [], x: { a: {}, h: {} }, st: { a: st5([0, 0, 90, 0, 0]), h: st5([0, 0, 90, 0, 0]) }, rc: [[60, 'a', 0, 0]],
      mx: { a: { m: [60, 30, 0], s: [6, 3, 0], o: [2, 1, 0], x: [0.6, 0.3, 0], g: [1, 0, 0], c: [2, 2, 0] }, h: { m: [60, 0, 30], s: [5, 0, 6], o: [2, 0, 3], x: [0.5, 0, 0.9], g: [0, 0, 1], c: [1, 0, 0] } } };
    const lgP = [];
    for (let i = 0; i < 30; i++) lgP.push({ a: 5000 + i, h: 6000 + i, P: 2, rf: [1, 1], rc: [], x: { a: {}, h: {} }, st: { a: { m: [0, 0, 90, 0, 0], s: [0, 0, 9, 0, 0], o: [0, 0, 3, 0, 0], x: [0, 0, 0.9, 0, 0], g: [0, 0, 1, 0, 0] }, h: { m: [0, 0, 90, 0, 0], s: [0, 0, 9, 0, 0], o: [0, 0, 3, 0, 0], x: [0, 0, 0.9, 0, 0], g: [0, 0, 1, 0, 0] } } });
    for (let i = 0; i < 10; i++) { const drew = i < 5; lgP.push({ a: 7000 + i, h: 8000 + i, P: 2, rf: drew ? [1, 1] : [0, 1], rc: [[60, 'a', 0, 0]], x: { a: {}, h: {} }, st: { a: st5([0, 0, 90, 0, 0]), h: st5([0, 0, 90, 0, 0]) },
      mx: { a: { m: [60, 30, 0], s: [6, 2, 0], o: [2, 1, 0], x: [0.6, 0.2, 0], g: [0, drew ? 1 : 0, 0], c: [1, 1, 0] }, h: { m: [60, 0, 30], s: [6, 0, 5], o: [2, 0, 2], x: [0.6, 0, 0.6], g: [0, 0, 1], c: [1, 0, 0] } } }); }
    const dM = mkD({ metas: metasM, deep: deepM, extra: { pbp: pbpM } }); asked(dM, { pbp: lgP });
    // one reading's briefing data with all four, and a cup stage; the knockout and a second leg's aggregate
    const dAll = { ...dS, refK: dR.refK, mdK: dM.mdK, stats: { metadata: { stageName: 'Round of 16' } } };
    const sk = S.socKeep ? S.socKeep(dAll, dAll.game) : null;
    const g2 = { ...dS.game, context: 'Second leg\nAgg: 2-1' }, skAgg = S.socKeep ? S.socKeep({ stats: { metadata: { stageName: 'Regular Season' } } }, g2) : null;
    const skLg = S.socKeep ? S.socKeep({ stats: { metadata: { stageName: 'Regular Season' } } }, dS.game) : 'x';
    return { pkK: dS.pkK, xcK: dS.xcK, refK: dR.refK, refK2: dR2.refK, mdK: dM.mdK, sk, skAgg, skLg };
  });
  check('1a: PENALTIES & SET-PIECE TAKERS keeps each side\'s usual taker for the reading — ATA: Ivo Kahn (id 1109), took 3 of its 3, scored 2, its chance of a penalty tonight; LEC with none taken: nothing',
    !r.err && r.pkK && r.pkK[A] && r.pkK[A].id === '1109' && r.pkK[A].nm === 'Ivo Kahn' && r.pkK[A].t === 3 && r.pkK[A].s === 2 && r.pkK[A].of === 3 && r.pkK[A].p > 0 && r.pkK[A].p < 100 && !r.pkK[H], r.err || r.pkK);
  check('1b: XG & COMEBACKS keeps its classes\' counts — every match on file (20): behind with 3×+ the leader\'s xG at 12 checkpoints, 6 scored again, 6 level or better; behind with less xG 8, none back',
    !r.err && r.xcK && JSON.stringify(r.xcK.p) === JSON.stringify({ b: [12, 6, 0, 6, 0], u: [12, 6, 0, 6, 0], l: [8, 0, 0, 0, 0], n: 20 }), r.err || r.xcK);
  check('1c: REFEREE & LATE CARDS keeps the referee and his shift — M. Oliver, 3 of the 12 matches, 6.0 a match against 4.0, the two sides\' 4.0, shift +0.86; with no referee named nothing is kept',
    !r.err && r.refK && r.refK.nm === 'M. Oliver' && r.refK.n === 3 && r.refK.h === 6 && r.refK.all === 4 && r.refK.N === 12 && r.refK.b === 4 && r.refK.sh === 0.86 && r.refK2 === undefined, r.err || [r.refK, r.refK2]);
  // ATA's 4: 11 v 11 240' (4 scored), a man down 120' (4 conceded: LEC's goals a man up); the league: a man down 1.83×, a man up 3.67× the 11 v 11 goals
  check('1d: RED CARDS & TEN MEN keeps each side\'s goals by the men on the pitch — ATA 11 v 11 240\', a man down 120\', 4 scored at 11 v 11, 4 conceded a man down — and the league\'s multipliers (1.833, 3.667, 40 matches)',
    !r.err && r.mdK && JSON.stringify(r.mdK[A]) === JSON.stringify({ m: [240, 120, 0], g: [4, 0, 0], ga: [0, 4, 0], n: 4 }) && JSON.stringify(r.mdK.lg) === JSON.stringify([1.833, 3.667, 40]), r.err || r.mdK);
  const sz = r.sk ? JSON.stringify(r.sk).length : 0;
  check('1e: socKeep → `sk`: the taker, the classes, the referee, the ten men and the cup stage ("Round of 16", a knockout) — numbers and names only, under 2 KB',
    !r.err && r.sk && r.sk.pk?.[A]?.nm === 'Ivo Kahn' && r.sk.xc?.p?.n === 20 && r.sk.ref?.nm === 'M. Oliver' && r.sk.md?.lg?.length === 3 && r.sk.cup === 'ko' && r.sk.st === 'Round of 16' && sz > 0 && sz < 2048
      && JSON.stringify(r.sk).split(/"(?:nm|st)":"[^"]*"/).every(s => !/[A-Za-z]{4,}\s[A-Za-z]{3,}/.test(s.replace(/"[a-z]{1,3}":/g, ''))), r.err || { sz, sk: r.sk });
  check('1f: a second leg: Real\'s context "Agg: 2-1" kept as the aggregate (cup "agg", its line); a league match with nothing to keep: null', !r.err && r.skAgg && r.skAgg.cup === 'agg' && r.skAgg.cx === 'Agg: 2-1' && r.skLg === null, r.err || [r.skAgg, r.skLg]);
}
{
  // run()'s save keeps it beside the other sports' kept numbers, outside `pred`; slimOld lets it go with the lines after the review
  const save = /if \(sport === 'soccer'\) \{ try \{ const sk = socKeep\(data, game\); if \(sk\) out\.sk = sk; \}/.test(SRC);
  const S = load(['slimOld'], {});
  const k = 'pred:soccer:77', now = Date.now(), rec = { at: now - 40 * 864e5, sport: 'soccer', kind: 'pre', pred: { summary: 's' }, gen: { team: [], props: [] }, sk: { pk: { 11: { id: '1109', nm: 'Ivo Kahn', t: 3, s: 2, of: 3, p: 20 } } }, graded: { at: now - 31 * 864e5, learned: true, learn: { sv: 1 } } };
  S.store[k] = JSON.parse(JSON.stringify(rec));
  const r = T(() => { const ok = S.slimOld(k, JSON.parse(JSON.stringify(rec)), now), v = S.store[k]; return { ok, sk: v && 'sk' in v, pred: v?.pred?.summary, slim: !!v?.slim }; });
  check('1g: run()\'s save keeps `sk` on a soccer reading (out.sk, beside hk / bbk); slimOld drops it with the lines 30 days after the review, the picks kept', save && !r.err && r.ok === true && r.sk === false && r.pred === 's' && r.slim, { save, r });
  // (review of 1.68.0 (f), F2) a reading with `sk` and no lines or combos of its own is slimmed too — slimOld's early gate knows `sk`, as it knows `hk`
  const k2 = 'pred:soccer:78', rec2 = { ...JSON.parse(JSON.stringify(rec)), gen: undefined }; delete rec2.gen; S.store[k2] = JSON.parse(JSON.stringify(rec2));
  const r2 = T(() => { const ok = S.slimOld(k2, JSON.parse(JSON.stringify(rec2)), now), v = S.store[k2]; return { ok, sk: v && 'sk' in v, slim: !!v?.slim }; });
  check('1h: (review F2) a reviewed soccer reading 31 days on with `sk` and no lines or combos: slimmed, `sk` gone', !r2.err && r2.ok === true && r2.sk === false && r2.slim, r2);
}

// ── 2. before kick-off: who scores first, each side by 15' / 30' / half-time, the quarter-hours, the referee ───────────────────────
{
  const S = load(['winHtml', 'cur', 'planShares', 'socPreHtml'], { settings: { minConf: 60 } });
  const names = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] };
  const g = { id: 5, sport: 'soccer', status: 'scheduled', period: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'FUL' }, homeTeam: { key: 'TOT' }, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 3600e3).toISOString() };
  const mk = (more = {}, pp = [{ period: 'H1', away: 0.6, home: 0.5 }, { period: 'H2', away: 0.8, home: 0.6 }]) => ({ sport: 'soccer', kind: 'pre', at: Date.now() - 60000, names, label: 'FUL @ TOT', pred: { projected_points: { away: 1.4, home: 1.1 }, period_points: pp, team_picks: [], player_props: [] }, ...more });
  const show = rec => { Object.assign(S.cur, { sport: rec.sport || 'soccer', game: { ...g, sport: rec.sport || 'soccer' }, key: `${rec.sport || 'soccer'}:5`, preds: { pre: rec, live: null, half: null, live2: null }, data: rec }); return String(S.winHtml(rec)); };
  const gt = { n: 12, b: [10, 9, 8, 2, 2, 1] }; // (as run() saves GOALS: WHEN THEY COME's: n its matches, b the goals of each quarter-hour — 32, lopsided early)
  const r = T(() => {
    const full0 = show(mk({ gt, sk: { ref: { nm: 'M. Oliver', n: 3, h: 6, all: 4, N: 12, b: 4, sh: 0.86 } } }));
    const few = show(mk({ gt: { n: 6, b: [1, 1, 2, 1, 2, 2] }, sk: { ref: { nm: 'M. Oliver', n: 2, h: 6, all: 4, N: 12, b: 4, sh: null } } }));
    const noH1 = show(mk({}, []));
    const nhl = show({ ...mk({ gt }), sport: 'nhl', pred: { projected_points: { away: 3, home: 3.2 }, period_points: [], team_picks: [], player_props: [] } });
    const many = show(mk({ gt: { n: 8, b: [4, 4, 5, 5, 6, 6] } })); // (30 goals in 8 matches)
    return { full: full0, few, noH1, nhl, many, sh: S.planShares(mk({ gt })), sh0: S.planShares(mk({})) };
  });
  const t = strip(r.full);
  // the reading's halves: FUL 0.6 / 0.8, TOT 0.5 / 0.6 — the first goal by the halves at their own rates
  const L1 = 1.1, L2 = 1.4, fst = (x1, x2) => (x1 / L1) * (1 - Math.exp(-L1)) + Math.exp(-L1) * (x2 / L2) * (1 - Math.exp(-L2));
  const [pA, pH, p0] = to100([fst(0.6, 0.8), fst(0.5, 0.6), Math.exp(-(L1 + L2))]), by = (x, m) => pc(1 - Math.exp((-x * m) / 45));
  check(`2a: before kick-off "Who scores first": First goal · FUL ${pA}% · TOT ${pH}% · no goal ${p0}% — the reading's own halves, whole to 100`,
    !r.err && t.includes(`First goal · FUL ${pA}% · TOT ${pH}% · no goal ${p0}%`) && pA + pH + p0 === 100 && /Who scores first · from this reading's own score and 1st half \(FUL 0\.6, TOT 0\.5\)/.test(t) && !odd(r.full), r.err || t.slice(0, 600));
  const noGoal = +(/No goal before half-time (\d+)%/.exec(t) || [])[1];
  check(`2b: each side to score by 15' / 30' / half-time (FUL ${by(0.6, 15)}% · ${by(0.6, 30)}% · ${by(0.6, 45)}%, TOT ${by(0.5, 15)}% · …) — on the box above it's own basis: neither by half-time is its "No goal before half-time" (${noGoal}%)`,
    !r.err && t.includes(`FUL to score by 15' ${by(0.6, 15)}% · by 30' ${by(0.6, 30)}% · by half-time ${by(0.6, 45)}%`) && t.includes(`TOT to score by 15' ${by(0.5, 15)}% · by 30' ${by(0.5, 30)}% · by half-time ${by(0.5, 45)}%`)
      && Math.abs((1 - by(0.6, 45) / 100) * (1 - by(0.5, 45) / 100) * 100 - noGoal) <= 1.5, r.err || t.slice(0, 600));
  // the quarter-hours: each half's goals spread by these sides' goal minutes (planShares)
  const q = [...String(r.full).matchAll(/<div class="rpo skq"><span>([^<]*)<\/span>[\s\S]*?<span class="small">([\d.]+)<\/span>/g)].map(m => [m[1], +m[2]]);
  const sh = r.sh || [], s1 = sh[0] + sh[1] + sh[2], s2 = sh[3] + sh[4] + sh[5], want = sh.map((s, k) => (k < 3 ? (1.1 * s) / s1 : (1.4 * s) / s2));
  check('2c: "When the goals come": six quarter-hours (1–15\' … 76–90\'+), the 1st half\'s three adding to its 1.1 goals and the 2nd\'s to 1.4, each by these sides\' last 12 matches (32 goals)',
    !r.err && q.length === 6 && q[0][0] === "1–15'" && q[5][0] === "76–90'+" && q.every(([, v], k) => Math.abs(v - want[k]) < 0.006) && Math.abs(q[0][1] + q[1][1] + q[2][1] - 1.1) < 0.02 && Math.abs(q[3][1] + q[4][1] + q[5][1] - 1.4) < 0.02 && /these sides' last 12 matches \(32 goals\)/.test(t), r.err || [q, t.slice(0, 400)]);
  // (review of 1.68.0 (f), F1c) the sides' own minutes are read: lopsided early, the strip is not the usual curve's
  const sh0 = r.sh0 || [], s01 = sh0[0] + sh0[1] + sh0[2], w0 = sh0.map((s, k) => (k < 3 ? (1.1 * s) / s01 : (1.4 * (s)) / (sh0[3] + sh0[4] + sh0[5])));
  check('2c2: (guard — review F1c, the fixture) the sides\' own minutes move it — the 1st quarter-hour above, the 3rd below what the usual curve alone gives', !r.err && q.length === 6 && q[0][1] > w0[0] + 0.02 && q[2][1] < w0[2] + 0.01 && JSON.stringify(sh) !== JSON.stringify(sh0), r.err || { q, w0 });
  const tm = strip(r.many);
  check('2c3: (review F1) the gate counts goals, not matches — 30 goals in 8 matches: drawn, "these sides\' last 8 matches (30 goals)"', !r.err && /When the goals come/.test(tm) && /these sides' last 8 matches \(30 goals\)/.test(tm), r.err || tm.slice(0, 400));
  check('2d: the referee\'s line with 3+ of his matches — "Referee M. Oliver: 6.0 cards a match in 3 of these sides\' last 12 … his shift +0.9 on the two sides\' own 4.0 …: ~4.9 cards"',
    !r.err && /Referee M\. Oliver ?: 6\.0 cards a match in 3 of these sides' last 12 matches on file \(4\.0 in all of them\) → his shift \+0\.9 on the two sides' own 4\.0, pulled toward 0 by 4 matches: ~4\.9 cards/.test(t), r.err || t.slice(-300));
  const tf = strip(r.few);
  check('2e: (guard) fewer than 10 goals (9 in 6 matches): no quarter-hours; 2 of the referee\'s matches: no referee line — who scores first still there', !r.err && /First goal ·/.test(tf) && !/When the goals come/.test(tf) && !/Referee/.test(tf), r.err || tf);
  check('2f: a reading with no 1st half: 45% of each side\'s goals, said', !r.err && /\(FUL 0\.6, TOT 0\.5 — 45% of each side's goals, the reading gives no 1st half\)/.test(strip(r.noH1)), r.err || strip(r.noH1).slice(0, 300));
  check('2g: (guard) the NHL\'s box is the one it had — no "Who scores first"', !r.err && /When the first goal comes/.test(strip(r.nhl)) && !/Who scores first/.test(strip(r.nhl)), r.err || strip(r.nhl));
}

// ── 3–6. in play: the card window by side, the Spread tile's next goal, the Total tile's moving rest, the Winner tile's notes ──────
const WANT = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'frSee', 'liveBase', 'soccerRest', 'RED_CARD',
  'srOf', 'socTotHtml', 'socDueHtml', 'socCardSideHtml', 'socWinNote', 'winHtml'];
const tiles = h => { const out = {}, re = /<div class="tile(?: [\w-]+)*"><div class="k">([^<]*)<\/div>/g, idx = []; let m; while ((m = re.exec(h))) idx.push([m[1], m.index]); idx.forEach(([k, i], j) => { out[k] = h.slice(i, j + 1 < idx.length ? idx[j + 1][1] : i + 8000); }); return out; };
const live = (X, left, more = {}) => {
  const { FX, moment, build } = require('./_sgp_fx')(X, 60);
  const f = FX.soccer(), m = moment(f, left), b = build(X, m);
  const rec = { ...b.saved, kind: 'live', at: Date.now() - 600000, bar: 60, live: m.rec.live, ...more };
  const g = { ...m.game, id: 7, dateTime: new Date(Date.now() - 5400e3).toISOString() };
  Object.assign(X.cur, { sport: 'soccer', key: 'soccer:7', gameId: 7, game: g, gameAt: Date.now(), watch: { id: 7, sport: 'soccer' }, data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done', liveBox: m.box, liveTeamBox: m.tb, livePeriods: m.per, liveInjuries: [], boxAt: Date.now() });
  X.view.tab = 'team'; X.view.lmode = null;
  return { rec, m, g };
};
const box = (m, a, h) => [{ teamId: 1, statValues: [...m.tb[0].statValues, ...sv(a)] }, { teamId: 2, statValues: [...m.tb[1].statValues, ...sv(h)] }];
{
  const X = load(WANT, { settings: { totalsHigh: false, minConf: 60, learn: true } });
  const r = T(() => {
    // the reading at 58:30, 1-1 (no xG kept); now 64', FUL 1-2 TOT, FUL 1.90 xG to TOT's 0.40
    const { rec, m, g } = live(X, 0.35);
    X.cur.liveTeamBox = box(m, { xG: '1.90', red: 0, yellow: 1 }, { xG: '0.40', red: 0, yellow: 2 });
    X.cur.game = { ...g, timeRemainingMinutes: 62, awayTeamScore: 1, homeTeamScore: 2 }; X.cur.boxAt = Date.now(); const t0 = tiles(String(X.predHtml())); // (62': a goal is still likelier than not before the end, so the plan has its minute)
    const g2 = { ...g, timeRemainingMinutes: 64, awayTeamScore: 1, homeTeamScore: 2 }; X.cur.game = g2; X.cur.boxAt = Date.now() + 1; // (64': under a tenth of a goal expected since the reading says nothing yet — SK_TOT_MIN)
    const h = String(X.predHtml()), t = tiles(h), s = X.srOf ? X.srOf(rec, g2) : null, B = X.liveBase(rec, g2);
    const back = s ? X.soccerRest(Math.max(0, +rec.pred.projected_points.away - B.a0), Math.max(0, +rec.pred.projected_points.home - B.h0), B.a0, B.h0, B.a, B.h, B.f0, B.fNow, { tempoA: s.tA, tempoH: s.tH, ...(B.sq ? { tk: B.sq('goal').k, at: B.sq('goal').at } : {}) }) : null; // (tk / at: soccer's own clock, as liveBase hands it)
    // FUL's xG 2.30 now: behind its chances
    X.cur.liveTeamBox = box(m, { xG: '2.30', red: 0, yellow: 1 }, { xG: '0.40', red: 0, yellow: 2 }); X.cur.boxAt = Date.now() + 2;
    const behind = strip(X.socTotHtml ? X.socTotHtml(rec, g2) : '');
    // the same game read before kick-off: since kick-off, its chances all of tonight's xG
    const pre = { ...rec, kind: 'pre', live: null, at: Date.now() - 7200e3, frac: 1, fracRaw: 1 };
    const sp = X.srOf ? X.srOf(pre, g2) : null, preT = strip(X.socTotHtml ? X.socTotHtml(pre, g2) : '');
    const fin = X.srOf ? X.srOf(rec, { ...g2, status: 'final', isClosed: true }) : 'x';
    return { tot: strip(t.Total), tot0: strip(t0.Total), spr: strip(t0.Spread), s, B: { ra: B.ra, rh: B.rh }, back: back && { ra: back.ra, rh: back.rh }, behind, sp, preT, fin, oddH: odd(t.Total) || odd(t.Spread) };
  });
  const due = (/Next goal · (1 in 2 by [^ ]+)/.exec(r.tot0 || '') || [])[1]; // (1.84.27: the minute with its chance — "due around 90'+2" before)
  check('4a: the Spread tile in play says the next goal — the Total tile\'s own held minute ("1 in 2 by 90\'+5") — and what its line needs of it: "TOT +1.5 holds unless FUL outscore TOT by 3 from here" (TOT up 1)',
    !r.err && !!due && r.spr.includes(`Next goal · ${due.trim()}: TOT +1.5 holds unless FUL outscore TOT by 3 from here`) && !r.oddH, r.err || [due, r.spr]);
  check('5a: the Total tile explains the moving rest — "Since the in-game reading: FUL 0 goals — 0.06 expected → its rate ×1.00 · TOT 1 goal — 0.05 expected → its rate ×1.03" and that the reading kept no xG of its moment',
    !r.err && r.s && r.tot.includes(`Since the in-game reading: FUL 0 goals — ${r.s.eA.toFixed(2)} expected → its rate ×${r.s.tA.toFixed(2)} · TOT 1 goal — ${r.s.eH.toFixed(2)} expected → its rate ×${r.s.tH.toFixed(2)}`) && r.s.tH > 1 && /the reading kept no xG of its moment/.test(r.tot), r.err || r.tot);
  check('5b: …its numbers are liveBase\'s own: soccerRest with them gives liveBase\'s rest for each side (no drift)', !r.err && r.back && Math.abs(r.back.ra - r.B.ra) < 1e-9 && Math.abs(r.back.rh - r.B.rh) < 1e-9, r.err || [r.back, r.B]);
  check('5c: goals against tonight\'s xG — "TOT 2 from 0.40 xG — running ahead of its chances"; FUL at 2.30 xG with 1: "FUL 1 from 2.30 xG — behind its chances"',
    !r.err && /Goals against tonight's xG: TOT 2 from 0\.40 xG — running ahead of its chances/.test(r.tot) && /Goals against tonight's xG: FUL 1 from 2\.30 xG — behind its chances · TOT 2 from 0\.40 xG — running ahead of its chances/.test(r.behind), r.err || [r.tot, r.behind]);
  check('5d: a pre-game reading in play: "Since kick-off", its chances tonight\'s xG (2.30 and 0.40), the chances two-thirds', !r.err && r.sp && r.sp.sA === 2.3 && r.sp.sH === 0.4 && /^Since kick-off: FUL 2\.30 xG, 1 goal — [\d.]+ expected → its rate ×[\d.]+ · TOT 0\.40 xG, 2 goals/.test(r.preT) && /the chances count two-thirds, the goals a third/.test(r.preT), r.err || [r.sp, r.preT]);
  check('5e: (guard) a final: nothing', !r.err && r.fin === null, r.err || r.fin);
}
{
  // the Spread tile's words for each case (socDueHtml at the same moment, the side behind / level / ahead)
  const X = load(WANT, { settings: { totalsHigh: false, minConf: 60, learn: true } });
  const r = T(() => {
    const { rec, m, g } = live(X, 0.35);
    X.cur.liveTeamBox = box(m, { xG: '1.90', red: 0 }, { xG: '0.40', red: 0 });
    const g2 = { ...g, timeRemainingMinutes: 62, awayTeamScore: 1, homeTeamScore: 2 }; X.cur.game = g2;
    const w = (S, sd, lead, v) => strip(X.socDueHtml(rec, g2, S, sd, lead, [{ v, st: 'open', pc: 50, safe: true }]));
    return { behind1: w('FUL', 'a', -1, 0.5), level2: w('FUL', 'a', 0, -1.5), ahead1: w('TOT', 'h', 1, -0.5), none: X.socDueHtml(rec, g2, 'TOT', 'h', 1, []) };
  });
  check('4b: "FUL +0.5 needs it to be FUL\'s" (behind by 1) · "FUL −1.5 needs 2 more FUL goals than TOT\'s from here" (level) · "TOT −0.5 goes if it is FUL\'s" (up 1); no line: nothing',
    !r.err && /: FUL \+0\.5 needs it to be FUL's$/.test(r.behind1) && /: FUL −1\.5 needs 2 more FUL goals than TOT's from here$/.test(r.level2) && /: TOT −0\.5 goes if it is FUL's$/.test(r.ahead1) && r.none === '', r.err || r);
}
{
  // the card window by side: its chance split by each side's cards still to come in the reading's team numbers
  const X = load(WANT, { settings: { totalsHigh: false, minConf: 60, learn: true } });
  const r = T(() => {
    const { rec, m, g } = live(X, 0.35, {});
    rec.pred.team_stats = [...rec.pred.team_stats, { stat: 'Cards', team: 'FUL', value: 2.4 }, { stat: 'Cards', team: 'TOT', value: 1.6 }];
    rec.sk = { ref: { nm: 'A. Taylor', n: 4, h: 5.5, all: 4.1, N: 12, b: 4.2, sh: 0.62 } };
    X.cur.liveTeamBox = box(m, { yellow: 1, red: 0 }, { yellow: 0, red: 0 });
    const g2 = { ...g, timeRemainingMinutes: 60, awayTeamScore: 1, homeTeamScore: 1 }; X.cur.game = g2;
    const d = strip(X.socCardSideHtml(rec, g2, 0.8));
    const none = strip(X.socCardSideHtml({ ...rec, pred: { ...rec.pred, team_stats: rec.pred.team_stats.filter(x => x.stat !== 'Cards') }, sk: null }, g2, 0.8));
    const w = strip(X.winHtml(rec));
    return { d, none, w };
  });
  // FUL 2.4 − 1 so far = 1.4 to come, TOT 1.6 → FUL's share 1.4 / 3.0 of a window at 0.8 cards
  const sA = 1.4 / 3, wa = pc(1 - Math.exp(-0.8 * sA)), wh = pc(1 - Math.exp(-0.8 * (1 - sA)));
  check(`3a: a running card window by side — "a card for FUL ${wa}% · for TOT ${wh}%" (FUL\'s 2.4 less its 1 so far, TOT\'s 1.6), together the window\'s ${pc(1 - Math.exp(-0.8))}%, then the referee`,
    !r.err && r.d.startsWith(`· by side: a card for FUL ${wa}% · for TOT ${wh}% (split by each side's cards still to come in this reading's team numbers)`) && Math.abs(100 - (100 - wa) * (100 - wh) / 100 - pc(1 - Math.exp(-0.8))) <= 1 && /Referee A\. Taylor ?: 5\.5 cards a match in 4/.test(r.d), r.err || r.d);
  check('3b: …drawn under the "Next 10 minutes · A card" row of the time windows', !r.err && /Next 10 minutes · [^·]*· A card \d+%[^·]*· by side: a card for FUL \d+% · for TOT \d+%/.test(r.w), r.err || r.w);
  check('3c: (guard) no card numbers for the sides and no referee: nothing', !r.err && r.none === '', r.err || r.none);
}
{
  // the Winner tile: the side behind out-creating the leader, and ten men
  const X = load(WANT, { settings: { totalsHigh: false, minConf: 60, learn: true } });
  const xcP = { b: [40, 18, 6, 14, 5], u: [12, 7, 3, 6, 2], l: [60, 20, 5, 15, 6], n: 80 };
  const r = T(() => {
    const { rec, m, g } = live(X, 0.35, { sk: { xc: { p: xcP }, md: { 1: { m: [900, 120, 60], g: [12, 0, 2], ga: [10, 3, 0], n: 10 }, lg: [0.7, 1.3, 120] } } });
    const on = (mm, a, h, bx) => { X.cur.liveTeamBox = bx; X.cur.boxAt = Date.now() + mm; const g2 = { ...g, timeRemainingMinutes: mm, awayTeamScore: a, homeTeamScore: h }; X.cur.game = g2; return g2; };
    const W = (mm, a, h, bx, rc = rec) => strip(X.socWinNote(rc, on(mm, a, h, bx), 'FUL', 'TOT'));
    const huge = W(62, 1, 2, box(m, { xG: '1.90', red: 0 }, { xG: '0.40', red: 0 }));
    const big = W(62, 1, 2, box(m, { xG: '0.90', red: 0 }, { xG: '0.40', red: 0 }));
    const own = W(62, 1, 2, box(m, { xG: '1.90', red: 0 }, { xG: '0.40', red: 0 }), { ...rec, sk: { xc: { p: { ...xcP, n: 9 }, o: { b: [11, 5, 1, 4, 1], u: [3, 1, 0, 1, 0], l: [20, 4, 0, 5, 1], n: 12 } } } });
    const thin = W(62, 1, 2, box(m, { xG: '1.90', red: 0 }, { xG: '0.40', red: 0 }), { ...rec, sk: { xc: { p: { ...xcP, n: 9 }, o: { b: [4, 2, 0, 2, 0], u: [2, 1, 0, 1, 0], l: [6, 1, 0, 1, 0], n: 6 } } } });
    const early = (() => { X.cur.liveTeamBox = box(m, { xG: '1.90', red: 0 }, { xG: '0.40', red: 0 }); X.cur.boxAt = Date.now() + 25; return strip(X.socWinNote(rec, { ...g, period: 1, periodName: '1st Half', timeRemainingMinutes: 25, awayTeamScore: 0, homeTeamScore: 1 }, 'FUL', 'TOT')); })(), late = W(85, 1, 2, box(m, { xG: '1.90', red: 0 }, { xG: '0.40', red: 0 })), level = W(62, 2, 2, box(m, { xG: '1.90', red: 0 }, { xG: '0.40', red: 0 }));
    const ten = W(62, 1, 1, box(m, { xG: '0.70', red: 1 }, { xG: '0.60', red: 0 }));
    const tenM = W(62, 1, 1, box(m, { xG: '0.70', red: 1 }, { xG: '0.60', red: 0 }), { ...rec, sk: null });
    const tile = (() => { on(62, 1, 2, box(m, { xG: '1.90', red: 1 }, { xG: '0.40', red: 0 })); return strip(tiles(String(X.predHtml())).Winner); })();
    // (review of 1.68.0 (f)) the league's multipliers kept, no side with 30'+ in that state: the goals model's own RED_CARD, the league's said as the league's
    const lgOnly = W(62, 1, 1, box(m, { xG: '0.70', red: 1 }, { xG: '0.60', red: 0 }), { ...rec, sk: { md: { lg: [0.55, 1.45, 120] } } });
    // …a reading made after the red has it in its own numbers (liveBase takes only the reds since the reading)
    const after = (() => { const ra = { ...rec, sk: { md: { lg: [0.55, 1.45, 120] } }, reds: [1, 0] }; X.cur.preds = { ...X.cur.preds, live: ra }; try { return W(62, 1, 1, box(m, { xG: '0.70', red: 1 }, { xG: '0.60', red: 0 }), ra); } finally { X.cur.preds = { ...X.cur.preds, live: rec }; } })();
    const two = W(62, 1, 1, box(m, { xG: '0.70', red: 2 }, { xG: '0.60', red: 0 }), { ...rec, sk: null });
    const both = W(62, 1, 1, box(m, { xG: '0.70', red: 2 }, { xG: '0.60', red: 1 }), { ...rec, sk: null });
    return { huge, big, own, thin, early, late, level, ten, tenM, tile, lgOnly, after, two, both };
  });
  check('6a: the Winner tile, FUL 1-2 down at 62\' with 4.7× TOT\'s xG — "sides behind with 3×+ the leader\'s xG at 30\'–75\' scored again in 58% and took a point or more in 50% (12 matches on file, every league) · behind with less xG than the leader: 25%"',
    !r.err && r.huge === "FUL behind with 4.7× TOT's xG (1.90 to 0.40) — sides behind with 3×+ the leader's xG at 30'–75' scored again in 58% and took a point or more in 50% (12 matches on file, every league) · behind with less xG than the leader: 25%", r.err || r.huge);
  check('6b: 2.3× (0.90 to 0.40): the 2×+ class — 45% scored again, 35% a point', !r.err && /^FUL behind with 2\.3× TOT's xG \(0\.90 to 0\.40\) — sides behind with 2×\+ the leader's xG at 30'–75' scored again in 45% and took a point or more in 35% \(40 matches on file, every league\)/.test(r.big), r.err || r.big);
  check('6c: under 15 matches on file every league: these sides\' own — 3×+ has 3 there, so the 2×+ class, 11 of them; under 10 of either: nothing', !r.err && /2×\+ the leader's xG at 30'–75' scored again in 45% and took a point or more in 36% \(11 of these sides' own matches\)/.test(r.own) && r.thin === '', r.err || [r.own, r.thin]);
  check('6d: (guard) at 25\' or 85\', or level: no comeback note', !r.err && r.early === '' && r.late === '' && r.level === '', r.err || [r.early, r.late, r.level]);
  // FUL a man down: its own 11 v 11 1.20 scored / 1.00 conceded per 90 (900'), × 0.70 / 1.30 the league's — shrunk over its 120' a man down by one match
  const sc = (0 + 1.2 * 0.7) / ((120 + 90) / 90), cc = (3 + 1.0 * 1.3) / ((120 + 90) / 90);
  check(`6e: ten men — "Ten men: FUL a man down — FUL a man down in its matches on file (120'): ~${sc.toFixed(1)} scored, ~${cc.toFixed(1)} conceded per 90 (each pulled toward its 11 v 11 rate × 0.70 / 1.30, the league's on file, one match's weight)"`,
    !r.err && r.ten === `Ten men: FUL a man down — FUL a man down in its matches on file (120'): ~${sc.toFixed(1)} scored, ~${cc.toFixed(1)} conceded per 90 (each pulled toward its 11 v 11 rate × 0.70 / 1.30, the league's on file, one match's weight)`, r.err || r.ten);
  check('6f: …with nothing kept: the goals model\'s own — "the goals model takes 0.75× FUL\'s goals and 1.30× TOT\'s from here" (RED_CARD, 1.70.5: 0.68× and 1.22× before)', !r.err && r.tenM === "Ten men: FUL a man down — the goals model takes 0.75× FUL's goals and 1.30× TOT's from here", r.err || r.tenM);
  check('6f2: (review F3) the league\'s multipliers kept and no side\'s own: the goals model\'s RED_CARD (0.75 / 1.3 since 1.70.5; 0.68 / 1.22 before), the league\'s as "the league\'s on file"',
    !r.err && r.lgOnly === "Ten men: FUL a man down — the goals model takes 0.75× FUL's goals and 1.30× TOT's from here · the league's on file: a man down 0.55×, a man up 1.45× the 11 v 11 goals (120 matches)", r.err || r.lgOnly);
  check('6f3: (review F3) a reading made after the red: nothing of the goals model taking more — "read after the red: the reading\'s own numbers have it"', !r.err && /^Ten men: FUL a man down — read after the red: the reading's own numbers have it/.test(r.after || '') && !/goals model takes/.test(r.after), r.err || r.after);
  check('6f4: (review) two reds — "Nine men: FUL 2 men down" at 0.75² / 1.3² (1.70.5; 0.68² / 1.22² before); FUL 2, TOT 1 — "Nine men: FUL 9 v TOT\'s 10"',
    !r.err && r.two === "Nine men: FUL 2 men down — the goals model takes 0.56× FUL's goals and 1.69× TOT's from here" && r.both === "Nine men: FUL 9 v TOT's 10 — the goals model takes 0.73× FUL's goals and 1.27× TOT's from here", r.err || [r.two, r.both]);
  check('6g: both drawn on the Winner tile in play', !r.err && /FUL behind with 4\.7× TOT's xG/.test(r.tile) && /Ten men: FUL a man down/.test(r.tile), r.err || r.tile);
}

// ── 7. a prop card: the usual penalty taker and Real's matchday squad ─────────────────────────────────────────────────────────────
{
  const X = load([...WANT, 'socTagHtml'], { settings: { totalsHigh: false, minConf: 60, learn: true } });
  const P = (id, first, last) => ({ id, firstName: first, lastName: last, displayName: `${first} ${last}` });
  const xi = (t, ids) => Object.fromEntries(ids.map((p, k) => [String(k + 1), p]));
  const fulXI = [P(101, 'Raul', 'Jimenez'), ...Array.from({ length: 10 }, (_, k) => P(110 + k, 'Ful', `Player${k}`))], totXI = [P(201, 'Son', 'Heung-min'), ...Array.from({ length: 10 }, (_, k) => P(210 + k, 'Tot', `Player${k}`))];
  const tbOf = (fx, bench) => [{ teamId: 1, lineup: xi(1, fx), bench: bench || [P(150, 'Ben', 'Chwell')], statValues: [] }, { teamId: 2, lineup: xi(2, totXI), bench: [P(250, 'Tot', 'Sub')], statValues: [] }];
  const pk = { 1: { id: '101', nm: 'Raul Jimenez', t: 4, s: 3, of: 5, p: 22 } };
  const r = T(() => {
    const { rec, g } = live(X, 0.35, { sk: { pk } });
    X.cur.liveTeamBox = tbOf(fulXI); X.cur.liveBox = [];
    const prop = (player, market) => ({ player, market, line: '0.5', pick: 'over', projection: 0.4, confidence: 60, reason: 'r' });
    const tag = (t, rc = rec) => X.socTagHtml(t, rc);
    const taker = tag(prop('Raul Jimenez', 'Anytime Goalscorer')), shots = tag(prop('Raul Jimenez', 'Shots on Target')), once = tag(prop('Raul Jimenez', 'Anytime Goalscorer'), { ...rec, sk: { pk: { 1: { ...pk[1], t: 1 } } } });
    X.cur.liveTeamBox = tbOf([P(199, 'Some', 'One'), ...fulXI.slice(1)], [P(101, 'Raul', 'Jimenez')]);
    const off = tag(prop('Raul Jimenez', 'Anytime Goalscorer'));
    // (review of 1.68.0 (f), F4) Real's lineup is the starting eleven: on off the bench since 60' — his bench entry's subOnMinute, his box minutes
    X.cur.liveTeamBox = tbOf([P(199, 'Some', 'One'), ...fulXI.slice(1)], [{ ...P(101, 'Raul', 'Jimenez'), subOnMinute: "60'" }]); X.cur.liveBox = [{ teamId: 1, player: P(101, 'Raul', 'Jimenez'), minutes: 15, statValues: sv({ min: 15 }) }];
    const onSub = tag(prop('Raul Jimenez', 'Anytime Goalscorer'));
    X.cur.liveTeamBox = tbOf([P(199, 'Some', 'One'), ...fulXI.slice(1)], [P(101, 'Raul', 'Jimenez')]); // (no subOnMinute: his minutes in Real's box alone)
    const onBox = tag(prop('Raul Jimenez', 'Anytime Goalscorer'));
    X.cur.liveBox = [];
    X.cur.liveTeamBox = [{ ...tbOf(fulXI)[0], subMinutes: { 101: { subOffMinute: "75'" } } }, tbOf(fulXI)[1]]; // (one of the eleven, taken off at 75')
    const offT = tag(prop('Raul Jimenez', 'Anytime Goalscorer'));
    X.cur.liveTeamBox = tbOf(fulXI);
    const bench = tag(prop('Ben Chwell', 'Shots')), out = tag(prop('Zed Nobody', 'Shots')), graded = tag(prop('Zed Nobody', 'Shots'), { ...rec, graded: { at: 1 } });
    const ln = tag(prop('Ben Chwell', 'Shots'), { ...rec, kind: 'pre', live: null, news: { items: [{ name: 'Ben Chwell', kind: 'bench' }] } });
    const lnBoard = X.socTagHtml(prop('Ben Chwell', 'Shots'), { ...rec, kind: 'pre', live: null, news: { items: [{ name: 'Ben Chwell', kind: 'bench' }] } }, true); // (the Live board's row)
    const nba = tag(prop('Raul Jimenez', 'Anytime Goalscorer'), { ...rec, sport: 'nba' });
    // the Props tab: the taker's badge on his goalscorer card
    const rp = rec.pred.player_props.find(x => x.player === 'Raul Jimenez' && /Goalscorer/.test(x.market)); if (rp) { rp.confidence = 72; rp.projection = 0.62; rp.range_high = 2; } // (shown at the bar)
    const near = h => /Raul Jimenez[\s\S]{0,4000}?takes the penalties/.test(h) || /takes the penalties[\s\S]{0,4000}?Raul Jimenez/.test(h);
    X.view.tab = 'props'; X.view.lmode = null; const board = String(X.predHtml()); // (in play: the Live board — lbRowHtml)
    X.view.lmode = 'slot'; const cards = String(X.predHtml()); X.view.lmode = null; // (the reading's own cards — propRow)
    return { taker, shots, once, off, onSub, onBox, offT, lnBoard, bench, out, graded, ln, nba, onBoard: near(board) && /lbr|lbq|class="lb/.test(board), onCard: near(cards) };
  });
  check('7a: the usual taker\'s goalscorer card — "takes the penalties" (he took 4 of FUL\'s 5, scored 3; FUL ~22% to get one tonight in its title)', !r.err && /<span class="badge2 newsb skpk" title="[^"]*he took 4 of its 5 and scored 3; FUL ~22% to get a penalty tonight[^"]*">takes the penalties<\/span>/.test(r.taker || ''), r.err || r.taker);
  check('7b: (guard) not on his shots card, nor with 1 penalty taken', !r.err && r.shots === '' && r.once === '', r.err || [r.shots, r.once]);
  check('7c: Real\'s eleven without him: "usual penalty taker — not in the XI" (and no bench badge beside it)', !r.err && />usual penalty taker — not in the XI<\/span>$/.test(r.off || '') && /newsb hard skpk/.test(r.off) && !/sub's share/.test(r.off), r.err || r.off);
  check('7c2: (review F4) the taker on off the bench at 60\' — "takes the penalties · on 60\'", never "not in the XI", no bench badge; on by his box minutes alone — "takes the penalties"',
    !r.err && /<span class="badge2 newsb skpk" title="[^"]*on off the bench at 60'[^"]*">takes the penalties · on 60'<\/span>$/.test(r.onSub || '') && !/not in the XI|sub's share|hard/.test(r.onSub) && /">takes the penalties<\/span>$/.test(r.onBox || '') && !/not in the XI|hard/.test(r.onBox), r.err || [r.onSub, r.onBox]);
  check('7c3: (review F4) one of the eleven taken off at 75\' — "usual penalty taker — off 75\'" (someone else takes them now)', !r.err && /newsb hard skpk" title="[^"]*taken off at 75': someone else takes them now[^"]*">usual penalty taker — off 75'<\/span>$/.test(r.offT || ''), r.err || r.offT);
  check('7d: Real\'s matchday squad: on the bench — "on the bench — a sub\'s share"; in neither — "not in the matchday squad"', !r.err && />on the bench — a sub's share<\/span>/.test(r.bench || '') && /newsb hard sksq[^>]*>not in the matchday squad<\/span>/.test(r.out || ''), r.err || [r.bench, r.out]);
  check('7e: (guard) a graded reading, the late news\'s own bench mark on a pre-game reading, another sport: none', !r.err && r.graded === '' && r.ln === '' && r.nba === '', r.err || [r.graded, r.ln, r.nba]);
  check('7f: …drawn on his line on the Live board and on his prop card on the Props tab', !r.err && r.onBoard === true && r.onCard === true, r.err || [r.onBoard, r.onCard]);
  // (review of 1.68.0 (f)) the Live board draws no lnMark of its own: its row asks socTagHtml for the late news's mark the Props tab's card shows
  const lbSrc = /\$\{socTagHtml\(t, rec, true\)\}/.test(SRC.slice(SRC.indexOf('function lbRowHtml'), SRC.indexOf('function lbRowHtml') + 20000));
  check('7g: (review) the late news\'s "not starting" on the Live board too — the same mark lnMark draws on the Props tab\'s card', !r.err && lbSrc && /^ <span class="badge2 newsb hard" title="Late news since this reading[^"]*">late news: not starting<\/span>$/.test(r.lnBoard || ''), r.err || { lbSrc, lnBoard: r.lnBoard });
}

// ── 8. the game head: a cup stage, a second leg's aggregate ───────────────────────────────────────────────────────────────────────
{
  const X = load([...WANT, 'socCupHtml'], { settings: { totalsHigh: false, minConf: 60, learn: true } });
  const r = T(() => {
    const { rec, g } = live(X, 0.35, { sk: { cup: 'ko', st: 'Round of 16' } });
    const ko = strip(X.socCupHtml(rec)), grp = strip(X.socCupHtml({ ...rec, sk: { cup: 'ko', st: 'Group Stage' } }));
    const stg = n => strip(X.socCupHtml({ ...rec, sk: { cup: 'ko', st: n } })), named = ['Apertura', 'Championship Round', 'Relegation Round', 'Quarter-finals', 'Semi-final', 'Final', 'Play-off Round', 'League Phase'].map(stg);
    X.cur.game = { ...g, context: 'Second leg · Agg: 2-1' }; const agg = strip(X.socCupHtml({ ...rec, sk: null }));
    X.cur.game = { ...g, context: 'Second leg on aggregate' }; const agg2 = strip(X.socCupHtml({ ...rec, sk: null }));
    X.cur.game = g; const kept = strip(X.socCupHtml({ ...rec, sk: { cup: 'agg', cx: 'Agg 0-1' } }));
    const none = X.socCupHtml({ ...rec, sk: null }), nba = X.socCupHtml({ ...rec, sport: 'nba' });
    const head = /<span class="game">FUL @ TOT <span class="badge2 newsb skcup"[^>]*>knockout<\/span>/.test(String(X.predHtml()));
    return { ko, grp, agg, agg2, kept, none, nba, head, named };
  });
  check('8a: a knockout from Real\'s stage — "knockout"; a group stage — "cup · Group Stage"', !r.err && r.ko === 'knockout' && r.grp === 'cup · Group Stage', r.err || [r.ko, r.grp]);
  check('8a2: (review) only a stage named as a knockout is one — "Apertura", "Championship Round", "Relegation Round" are Real\'s own names; quarter-finals, a semi-final, the final, a play-off round: "knockout"; a league phase: "cup · League Phase"',
    !r.err && JSON.stringify(r.named) === JSON.stringify(['Apertura', 'Championship Round', 'Relegation Round', 'knockout', 'knockout', 'knockout', 'knockout', 'cup · League Phase']), r.err || r.named);
  check('8b: a second leg where Real\'s context gives it — "second leg · agg 2-1"; no score in it: "second leg — aggregate"; the line kept on the reading: "second leg · agg 0-1"', !r.err && r.agg === 'second leg · agg 2-1' && r.agg2 === 'second leg — aggregate' && r.kept === 'second leg · agg 0-1', r.err || [r.agg, r.agg2, r.kept]);
  check('8c: (guard) nothing kept, or another sport: none', !r.err && r.none === '' && r.nba === '', r.err || [r.none, r.nba]);
  check('8d: …on the game head beside the label', !r.err && r.head === true, r.err || r.head);
}

// ── 9. 📈: each league's added time against what the panel said ─────────────────────────────────────────────────────────────────
{
  const SAK = (SRC.match(/SA_KEY = '([a-z0-9]+)'/) || [])[1] || 'socadd'; // (1.70.1 (w2) review: the measure's key as the script names it — 'socadd2' since it was begun afresh)
  const store = { [SAK]: { v: 1, all: [66, 55, 14], lg: { 'Premier League': [36, 30, 8], 'La Liga': [10, 10, 2], Bundesliga: [20, 15, 4] } } };
  const X = load(['saRecHtml', 'recordHtml', 'saFactor'], store);
  const r = T(() => ({ s: strip(X.saRecHtml ? X.saRecHtml('soccer') : ''), nba: X.saRecHtml ? X.saRecHtml('nba') : 'x', f: X.saFactor('Premier League'), f2: X.saFactor('Bundesliga') }));
  check('9a: "Added time by league": the Premier League 1.20× (8 halves), the Bundesliga 1.33× (4) — each with the factor the panel now uses — and every league 1.20× (14); La Liga\'s 2 halves left out',
    !r.err && r.s.startsWith('Added time by league (each half watched to its end') && r.s.includes(`Premier League 1.20× (8 halves) — now says ×${r.f.toFixed(2)} · Bundesliga 1.33× (4 halves) — now says ×${r.f2.toFixed(2)} · every league 1.20× (14 halves)`) && !/La Liga/.test(r.s) && r.nba === '', r.err || r.s);
  const X2 = load(['recordHtml'], { ...JSON.parse(JSON.stringify(store)), 'learn:soccer': { games: 3 } });
  const X3 = load(['recordHtml'], { 'learn:soccer': { games: 3 } });
  const r2 = T(() => ({ on: strip(X2.recordHtml()), off: strip(X3.recordHtml()) }));
  check('9b: …on 📈\'s soccer block; with no halves watched, nothing', !r2.err && /Added time by league/.test(r2.on) && !/Added time by league/.test(r2.off) && /soccer|Soccer/.test(r2.off), r2.err || [r2.on.slice(0, 200), r2.off.slice(0, 200)]);
}

// ── 10. what never changes: nothing of it is sent to Claude, nothing new stored, nothing outside soccer ─────────────────────────────
{
  const blk = '/*' + ((SRC.split('/* 1.68.0 (f) — soccer')[1] || '').split('/* 1.54 — the line watcher')[0]), code = blk.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  // the functions that send or log a reading: the briefing, the reading's lines to Claude, Edge, the learner's lines, the review, 🔧, the watch log
  const fnOf = name => { const i = SRC.search(new RegExp(`\\n  (?:async )?function\\*? ?${name}\\(`)); if (i < 0) return null; const j = SRC.indexOf('\n  function', i + 10), k = SRC.indexOf('\n  async function', i + 10); return SRC.slice(i, Math.min(...[j, k].filter(x => x > 0))); };
  const out = ['briefGen', 'withRefs', 'edgeSummary', 'learnBlock', 'gradeOne0', 'diagReport', 'wlBodyTxt'].map(n => [n, fnOf(n)]);
  check('10a: (the block) no request, no storage write, no Claude call, no price word in its code — and `sk` read by none of the briefing, the lines to Claude, Edge, the learner\'s lines, the review, 🔧 or the watch log',
    blk.length > 1000 && !/\b(?:realGet|realGetRaw|bgGet|askClaude|claudeJson|gs\(|gsOk\(|GM_setValue|GM_xmlhttpRequest|fetch\()/.test(blk) && !/\b(?:odds|moneyline|price|value bet|edge)\b/i.test(code)
      && out.every(([, f]) => f && !/\.sk\b|\bsk\b/.test(f)) && (SRC.match(/\bout\.sk = sk\b/g) || []).length === 1, { len: blk.length, missing: out.filter(([, f]) => !f).map(([n]) => n), reads: out.filter(([, f]) => f && /\.sk\b|\bsk\b/.test(f)).map(([n]) => n) });
}
done();
