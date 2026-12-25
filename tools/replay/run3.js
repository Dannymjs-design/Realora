#!/usr/bin/env node
// run3 (1.79.0) — prices every moment of a game through the SCRIPT'S OWN pricing (tests/_script.js: liveBase, trackPick, projLive,
// propChance, teamStatChance …), never a re-implementation: the game total and margin exactly as run2.js prices them (the same prior, the
// same line — a run3 result's `states` hold run2's numbers: `--check2=<run2 result>` proves it), and besides them, from a stand-in reading
// built from as-of priors (asofp.js: earlier final boxes only), TEAM-STAT rows and PLAYER-PROP rows, each priced moment by moment.
// Two sources of games:
//   backfill (default): BF/split/<sport>.json's tune / hold ids, each rebuilt from Real's feed by recon.js (statesOf with `pb`: the players'
//     running lines — no minutes in basketball or the NHL, a finished feed has none), priors from asof.js (totals) and asofp.js.
//   --rec=<snapsDir>: a recorded live slate (tools/watch/collect.js's layout) through rec.js: each recorded round in play is a moment (one that
//     says nothing new — the same clock, score and box, an intermission's — once), priced with Real's own live box of that round (real
//     minutes, ice time, every team column) and Real's notice; the truth is the recording's own final box.
// usage:
//   node tools/replay/run3.js --sport=<s> [--set=tune|hold|all] [--file=<script copy>] [--priorFrom=<run3 result>] [--lines=<run3 result>]
//        [--step=60] [--pstep=60] [--out=<file>] [--jobs=1..3] [--only=id,id] [--limit=N] [--bf=<backfill folder>] [--boxes=<folder>,…]
//        [--margin] [--noprops] [--noteam] [--nototals] [--series[=15] [--tape]] [--parts] [--sigma=<file>] [--check2=<run2 result>] [--rule=<file>]
//   node tools/replay/run3.js --rec=<snapsDir> [--sport=<s>] [--only=…] [--file=…] [--priorFrom=…] [--lines=…] [--jobs=N] …
//   --bf     the backfill the games come from (else BF, else WORK/bf). --boxes: more backfill folders whose final boxes count as EARLIER
//            games for the player / side priors (the fresh holdout's games: the season before them lives in another folder).
//   --limit  N games spread evenly over the set, oldest to newest (run2's takes the first N).
//   --priorFrom / --lines  the base result: both arms then share every prior (total, side, player), every spread and every line.
//   --tape   with --series: our chance for a ladder of lines at every moment (series.ch) — what tape.js reads: said against came, two builds
//            paired, the plain rival, how often a named line changes.
//   --parts  the quarters, halves and periods too (games[].parts): each before the game, as it begins and half way — its own total and margin as the
//            tracker has them, and its chance on a ladder of lines round them (the base's own lines with --lines), against Real's period rows; and the
//            players' first quarter, half or period (games[].first): the whole-game number times the part's share, as a reading that gives no range says
//            it, priced before the game (the card's own price and the tracker's) and half way, against his line rebuilt from the plays at the part's end.
//   --sigma  score3.js --sigma-out's file, written into the result, so the stability thresholds are the same in both arms.
//   --rule   a written rule that opens shut games (held.js): it covers them and names this script's md5. Without one they are left out, or stop the run
//            where --only names one; the result's `held` says how many, and the rule.
// THE STAND-IN READING (no Claude call): pred.projected_points = the totals prior (run2's); player_projections = each chosen player's as-of
// means, minutes included; player_props = one Over a family at L = floor(mean) + 0.5, projection = the mean, range = mean ∓ 1.2816 σ (its
// 10th / 90th) and confidence = THE PRIOR'S OWN CHANCE AT THE LINE (the script's propChance) — the tracker backs a counted prop's rate out
// of the confidence, so anything else would price the baseline off a made-up number; team_stats / team_picks the same for each side's
// counts (teamStatChance). What a basketball reading keeps beside its picks and the panel's price reads — `bk` (a player's usual minutes
// and what a blowout leaves him), `sv` / `hs` (his tries a minute, his shooting) and `sh` (a side's shooting) — is made from the same means.
// HOW A ROW IS PRICED. The projected final T is the card's own `have + more`, read off a line far away (Over 9999.5) so it is there at every
// moment, a won line's included; the chance is asked at three lines: the main one and the two floor(mean ∓ σ) + 0.5. A prop's lines are
// priced as the panel prices its own safer line (promoted + alt_auto: the main line's rate, the other line's number) — one rate for one
// player, and the confidence unrounded. At the kick-off, where Real's box has no row or column of his yet, the script's own kick-off
// stand-in (kickoff / fracKnown 1, momentGame's) prices it, as stampLive0 does. Tp is the Projections tab's number (projLive).
// Output (JSON): { …run2's fields, rows3: true, eps: { T, M } (or by sport), sigma?, pstep, games: [ { …run2's game; states as run2's, each
//   with mT / mM (the scoring model in play — the tiles' "scoring model now" — total and margin, or null) and sT / sM (the spread the
//   tracker prices the total and margin with, where it is a normal's: basketball); players: { pid: prior }, sides: { a|h: prior }, ps: [[f,
//   period, game s, kind, at?]] (the rows' moments), mins?: { pid: [his minutes at each] } (basketball, a recording), rows: [ { id, kind
//   'prop'|'team', fam, mk, who, name, side, mu, sd, n, thin, min, L: [main, lo, hi], cf: [the prior's chance at each, %], fin (the truth),
//   v: [[have, T, Tp, p0, p1, p2] | null per moment], live0: [T − mu, p0 − the prior's chance] at the first moment } ], series?
//   (settled.js's rows) } ], skipped, exceptions, missing: { why: n } }. A row that can't be priced or settled, or whose plays count more
//   than Real's final, is left out and counted in `missing`, never made up.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { spawn } = require('child_process');
const A = Object.fromEntries(process.argv.slice(2).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return m ? [m[1], m[2]] : [a, '']; }));
if (A.bf) process.env.BF = path.resolve(A.bf);
const WORK = require('./work').work(), BF = require('./work').bf(), BOXES = [BF, ...String(A.boxes || '').split(',').filter(Boolean).map(x => path.resolve(x))];
const t0 = Date.now();
const SET = A.set || 'tune', REC = 'rec' in A ? path.resolve(A.rec || path.join(WORK, 'snaps')) : null;
const SPORTS = ['nba', 'wnba', 'ncaam', 'ncaaw', 'nhl', 'nfl', 'ncaaf', 'soccer'];
const fileArg = A.file || path.join(__dirname, '..', '..', 'real-predictor.user.js');
const OUTF = A.out || path.join(WORK, 'res3', `${REC ? `rec_${path.basename(REC)}${A.sport ? `_${A.sport}` : ''}` : `${A.sport}_${SET}`}_${path.basename(fileArg, '.js')}.json`);
const rdJ = f => JSON.parse(fs.readFileSync(f, 'utf8')), rdGz = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(f))), HELD = require('./held').here().script(fileArg).check();

// ---------------------------------------------------------------- the families (Real's market words as the panel reads them)
// prop: [family, market, the prior's columns added, the least mean to be a line worth pricing]; team: [family, market, columns]
const HOOPS = new Set(['nba', 'ncaam', 'ncaaw', 'wnba']), FOOT = new Set(['nfl', 'ncaaf']);
const PROPS = {
  hoops: [['pts', 'Points', ['pts'], 4], ['reb', 'Rebounds', ['reb'], 1.5], ['ast', 'Assists', ['ast'], 1], ['3pm', 'Threes', ['3fg'], 0.5], ['stlblk', 'Steals + Blocks', ['stl', 'blk'], 0.5], ['to', 'Turnovers', ['to'], 0.5], ['pra', 'Points + Rebounds + Assists', ['pts', 'reb', 'ast'], 8]],
  nhl: [['sog', 'Shots on Goal', ['sog'], 0.8], ['pts', 'Points', ['pts'], 0.3], ['saves', 'Saves', ['sv/s'], 10]],
  soccer: [['shots', 'Shots', ['chance'], 0.5], ['sot', 'Shots on Target', ['sot'], 0.3]],
  foot: [['pyds', 'Passing Yards', ['pyds'], 80], ['ruyds', 'Rushing Yards', ['ruyds'], 10], ['reyds', 'Receiving Yards', ['reyds'], 10], ['rec', 'Receptions', ['rec'], 1]],
};
// (--pairs: more kinds of a player's line, asked for the combos' links alone)
if ('pairs' in A) { PROPS.nhl.push(['goal', 'Goals', ['goal'], 0.12], ['ast', 'Assists', ['ast'], 0.25], ['blk', 'Blocked Shots', ['blks'], 0.8]); PROPS.foot.push(['ptd', 'Passing Touchdowns', ['ptd'], 0.6], ['td', 'Touchdowns', ['td'], 0.15], ['car', 'Rush Attempts', ['car'], 4]); PROPS.soccer.push(['goal', 'Goals', ['goal'], 0.12], ['tkl', 'Tackles', ['tkl'], 0.8]); }
const TEAMS = {
  hoops: [['reb', 'Rebounds', ['reb']], ['ast', 'Assists', ['ast']], ['3pm', 'Threes', ['3fg']], ['to', 'Turnovers', ['to']], ['ftm', 'Free Throws Made', ['fts']]],
  nhl: [['sog', 'Shots on Goal', ['sog']], ['hits', 'Hits', ['hits']]],
  soccer: [['cor', 'Corners', ['cor']], ['shots', 'Shots', ['chance']], ['sot', 'Shots on Target', ['sot']], ['cards', 'Cards', ['yellow', 'red']]],
  foot: [['yds', 'Total Yards', ['yds']], ['to', 'Turnovers', ['to']]],
};
const OTHER_COUNT = { soccer: ['sot'] }; // (on the backfill only: Real's live team box counts shots on target as its plays do, its final box about 0.73 of them — RECON.md —, so the path and its truth are two numbers)
const TRIES = { hoops: [['3-Point Attempts', '3fg#2'], ['Field Goals Made', 'fg'], ['Field Goals Attempted', 'fg#2'], ['Free Throws Attempted', 'fts#2']], nhl: [['Power Plays', 'ppo']] }; // (rows a reading's team_stats also carries: a made count's tries, read by a volume × conversion price)
const famOf = s => (HOOPS.has(s) ? 'hoops' : FOOT.has(s) ? 'foot' : s);
const MIN_MIN = { hoops: 10, nhl: 8, soccer: 30, foot: 0 }, MIN_N = 2; // (a player's mean minutes — ice time — a game, and earlier boxes, to be chosen; under 5 boxes: `thin`, scored apart)
// The parts of a game: [the panel's word, from, to] in its periods. SHARE1: a player's own points in the first part, as a share of his game (the script's
// SX_EQ, 1.84.52: a stand-in's, so written here — it must not move with the script that is priced); every other count by the clock.
const Q4 = [['1st Quarter', 0, 1], ['1st Half', 0, 2], ['2nd Half', 2, 4], ['4th Quarter', 3, 4]], H2 = [['1st Half', 0, 1], ['2nd Half', 1, 2]], PARTS = { nba: Q4, wnba: Q4, ncaaw: Q4, ncaam: H2, nfl: Q4, ncaaf: Q4, nhl: [['1st Period', 0, 1], ['2nd Period', 1, 2], ['3rd Period', 2, 3]], soccer: H2 }, SHARE1 = { nba: 0.266, wnba: 0.247, ncaaw: 0.247, ncaam: 0.476 };
const FAR = 9999.5, REG_P = { nba: 4, wnba: 4, ncaaw: 4, ncaam: 2, nhl: 3, nfl: 4, ncaaf: 4, soccer: 2 };

// ---------------------------------------------------------------- the game list
function gameList() {
  if (REC) {
    const at = new Map(require('./rec').recGames(REC).filter(g => SPORTS.includes(g.sport)).map(g => [`${g.sport}_${g.id}`, g])); let L = [...at.keys()].sort();
    if (A.sport) L = L.filter(k => k.startsWith(`${A.sport}_`));
    if (A.only) L = L.filter(k => A.only.split(',').some(o => k === o || k.endsWith(`_${o}`)));
    return [...new Set(L.map(k => at.get(k).sport))].flatMap(s => HELD.open(s, L.filter(k => at.get(k).sport === s), { get: k => ({ id: at.get(k).id, at: at.get(k).start }), named: !!A.only, quiet: !!A.part, many: true })).sort();
  }
  if (!SPORTS.includes(A.sport)) throw new Error(`--sport=<${SPORTS.join('|')}>`);
  const sf = path.join(BF, 'split', `${A.sport}.json`), all = () => rdJ(path.join(BF, 'games', A.sport, '_chosen.json')).filter(g => g && g.id != null && g.st !== 'offseason').sort((x, y) => Date.parse(x.at) - Date.parse(y.at)).map(g => g.id);
  if (!fs.existsSync(sf) && SET !== 'all') throw new Error(`${sf} is not there — split.js makes it (a sport with no split, as the WNBA's one finished season: --set=all)`);
  const sp = fs.existsSync(sf) ? rdJ(sf) : { tune: all(), hold: [] };
  let L = SET === 'all' ? [...sp.tune, ...sp.hold] : sp[SET]; if (!L) throw new Error('--set=tune|hold|all');
  L = L.map(String);
  if (A.only) L = L.filter(id => A.only.split(',').includes(id));
  let at = new Map(); try { at = new Map(rdJ(path.join(BF, 'games', A.sport, '_chosen.json')).map(g => [String(g.id), g.at])); } catch { /* (no list: the start is known once the game is read, and asked about then) */ }
  L = HELD.open(A.sport, L, { get: id => ({ id, at: at.get(id) }), named: !!A.only, quiet: !!A.part });
  if (A.limit && +A.limit < L.length) { const n = +A.limit, k = L.length / n; L = Array.from({ length: n }, (_, i) => L[Math.floor(i * k)]); }
  return L;
}

// ---------------------------------------------------------------- the parent: the games over child processes (the same result for any N)
const JOBS = Math.max(1, Math.min(3, +A.jobs || 1));
if (!A.part && JOBS > 1) {
  const L = gameList(); fs.mkdirSync(path.dirname(OUTF), { recursive: true });
  const parts = Array.from({ length: Math.min(JOBS, Math.max(1, L.length)) }, (_, i) => i), tmp = parts.map(i => `${OUTF}.part${i}`);
  const argv = process.argv.slice(2).filter(a => !/^--(out|jobs|part|check2)=/.test(a));
  Promise.all(parts.map(i => new Promise((res, rej) => { const c = spawn(process.execPath, [__filename, ...argv, `--part=${i}/${parts.length}`, `--out=${tmp[i]}`, '--jobs=1'], { stdio: ['ignore', 'ignore', 'inherit'] }); c.on('exit', code => (code === 0 ? res() : rej(new Error(`part ${i} exited ${code}`)))); }))).then(() => {
    const P = tmp.map(rdJ), out = { ...P[0], games: [], skipped: {}, exceptions: {}, missing: {} };
    const by = new Map(); for (const p of P) for (const g of p.games) by.set(String(g.key), g);
    for (const k of L) { const key = REC ? k : `${A.sport}_${k}`; if (by.has(key)) out.games.push(by.get(key)); }
    if (REC) for (const p of P) Object.assign(out.eps, p.eps);
    for (const f of ['skipped', 'exceptions', 'missing']) { const m = {}; for (const p of P) for (const [k, v] of Object.entries(p[f] || {})) m[k] = (m[k] || 0) + v; for (const k of Object.keys(m).sort()) out[f][k] = m[k]; }
    finish(out, parts.length); for (const f of tmp) fs.unlinkSync(f);
  }).catch(e => { console.error(e.message); process.exit(1); });
} else main();

/** The result written (a part's quietly), its totals compared with a run2 result's where asked. */
function finish(out, jobs = 1) {
  out.ms = Date.now() - t0; out.jobs = jobs;
  if (A.check2 && !A.part) { // (the proof: the totals are run2's to the last digit on the same games)
    const R2 = new Map(rdJ(A.check2).games.map(g => [String(g.key), g])), KS = ['k', 'at', 'f', 'fs', 'per', 'clk', 'sc', 'T', 'M', 'Tl', 'Ml', 'pH', 'pA', 'pU', 'pO', 'err']; let same = 0, diff = 0, nM = 0;
    for (const g of out.games) { const b = R2.get(String(g.key)); if (!b || !g.states) continue; const ok = b.L === g.L && b.states.length === g.states.length && g.states.every((s, i) => KS.every(k => JSON.stringify(s[k]) === JSON.stringify(b.states[i][k]))); if (ok) { same++; nM += g.states.length; } else diff++; }
    out.check2 = { games: same + diff, same, diff, moments: nM }; console.log(`check2: ${same} of ${same + diff} games' totals identical to run2's (${nM} moments)${diff ? ` — ${diff} DIFFER` : ''}`); if (diff || !same) process.exitCode = 3;
  }
  fs.mkdirSync(path.dirname(OUTF), { recursive: true }); fs.writeFileSync(OUTF, JSON.stringify(out));
  if (A.part) return;
  const done = out.games.filter(g => (g.states && g.states.length) || (g.rows && g.rows.length)), ex = Object.entries(out.exceptions).sort((a, b) => b[1] - a[1]), n = k => done.reduce((a, g) => a + (g.rows || []).filter(r => r.kind === k).length, 0);
  console.log(`${OUTF}: ${done.length} games · ${done.reduce((a, g) => a + (g.states || []).length, 0)} total moments · ${n('prop')} prop rows, ${n('team')} team rows · ${(out.ms / 1000).toFixed(1)} s · jobs ${out.jobs} · skipped ${JSON.stringify(out.skipped)} · missing ${JSON.stringify(out.missing)} · script exceptions ${ex.reduce((a, x) => a + x[1], 0)}${ex.length ? ` (top: ${ex.slice(0, 3).map(([m, c]) => `${c}× ${m}`).join(' | ')})` : ''}`);
}

// ---------------------------------------------------------------- one process: one load of the script, its share of the games
function main() {
  const { load } = require('../../tests/_script.js');
  const src = fs.readFileSync(fileArg, 'utf8');
  const NAMES = ['cur', 'liveBase', 'trackPick', 'flSlim', 'flModel', 'fracLeftRaw', 'mdlKeep', 'mdlNow', 'isLive', 'nhlSee', 'FL_SPORTS', 'projLive', 'propChance', 'teamStatChance', 'propValue', 'sldRule', 'findBox', 'pidOf', 'blowKeep', 'bxFirst', 'bxLast', 'saMem', 'numsBand', ...('pairs' in A ? ['sgpPrep', 'sgpSim', 'sgpPlayers', 'sgpLeg', 'sgpJoint', 'betOf'] : [])].filter(n => new RegExp(`\\b(?:const|let|function)\\s+${n}\\b`).test(src)); // (an older copy lacks the newest: what needs it is then left out, never a crash)
  const S = load(NAMES, { settings: { minConf: 60, learn: true, totalsHigh: true, saver: true } }, { src, saver: true });
  const recon = require('./recon'), { asOf } = require('./asof'), { naivePrior } = require('./naive');
  const out = { file: path.relative(WORK, path.resolve(fileArg)), md5: require('crypto').createHash('md5').update(fs.readFileSync(fileArg)).digest('hex') /* (the script priced: gate.js checks that every sport's result is of one copy an arm) */, sport: A.sport || null, set: REC ? 'rec' : SET, src: REC ? `rec:${path.basename(REC)}` : 'backfill', priorMode: A.priorFrom ? `from ${path.basename(A.priorFrom)}` : 'script/naive', priorAs: 'margin' in A ? 'margin' : 'points', recon: REC ? null : `v${'noprops' in A && 'noteam' in A ? recon.RECON_V : recon.RECON_V_PB} strict`, rows3: true, step: +A.step || 60, pstep: REC ? null : +A.pstep || 60, eps: {}, games: [], skipped: {}, exceptions: {}, missing: {} };
  if (A.sigma) out.sigma = rdJ(path.resolve(A.sigma));
  const VER = (/@version\s+(\S+)/.exec(src) || [])[1] || '1.70.4'; // (the stand-in reading is one this copy of the script made)
  const inc = (o, k) => { o[k] = (o[k] || 0) + 1; }, skip = r => inc(out.skipped, r), miss = r => inc(out.missing, r), exc = (e, where) => inc(out.exceptions, `${where}: ${String(e && e.message || e).slice(0, 120)}`);
  const tryIt = (where, f, d = null) => { try { return f(); } catch (e) { exc(e, where); return d; } };
  const fin = g => !!g && (g.isClosed === true || /final|closed|complete/i.test(String(g.status || '')));
  const mapG = (f, ok) => new Map(rdJ(f).games.filter(ok).map(g => [String(g.key), g]));
  const priorFrom = A.priorFrom ? mapG(A.priorFrom, g => g.prior) : null, linesG = A.lines ? mapG(A.lines, g => g.L != null) : null;
  let L = gameList(); if (HELD.note()) out.held = HELD.note();
  if (A.part) { const [i, n] = A.part.split('/').map(Number); L = L.filter((_, k) => k % n === i); }
  const epsOf = sp => tryIt('sldRule', () => { if (!S.sldRule) return { T: null, M: null }; const t = S.sldRule(sp, 'T'), m = S.sldRule(sp, 'M'); return { T: t ? t.db / 2 : null, M: m ? m.db / 2 : null }; }, { T: null, M: null }); // (half the script's own Settled deadband: the smallest move that counts as one, on the raw number)

  // ---- run2.js's scriptModel, word for word
  function scriptModel(sport, G, d) {
    if (!S.FL_SPORTS.has(sport)) return null;
    const x = S.flSlim(d, sport); if (!x) return null;
    const m = S.flModel(sport, { x, ok: 1 }, G); if (!m || !m.pre) return null;
    if (sport === 'soccer') return { prior: { a: m.pre.a, h: m.pre.h }, m, pre: { T: m.pre.T, hw: m.pre.hw, dr: m.pre.dr, aw: m.pre.aw } };
    if (!Number.isFinite(m.pre.final)) return null;
    const T = m.pre.final, mg = m.pre.margin;
    if (!('margin' in A) && Number.isFinite(m.pre.a) && Number.isFinite(m.pre.h)) { const ot = T - (m.pre.a + m.pre.h); return { prior: { a: m.pre.a + ot / 2, h: m.pre.h + ot / 2 }, m, pre: { T, margin: m.pre.h - m.pre.a } }; }
    return { prior: { a: (T - mg) / 2, h: (T + mg) / 2 }, m, pre: { T, margin: mg } };
  }
  const newTab = () => { if (S.saMem) S.saMem.clear(); }; // (soccer's added time is kept by the minute for a few seconds of the wall clock: each pass over a game begins without the last pass's, so a result never depends on how fast the machine is)
  const msOf = x => (typeof x === 'number' ? x : Date.parse(x));
  // ---- the panel's state at a moment, as run2.js sets it
  const setCur = (sport, id, G, s, at, rec) => {
    const boxAt = s.boxAt != null ? msOf(s.boxAt) : at;
    Object.assign(S.cur, { sport, key: `${sport}:${id}`, gameId: id, game: G, gameAt: at, watch: { id, sport }, preds: { pre: rec }, data: rec, phase: 'done', liveBox: s.pb || [], liveTeamBox: s.tb || [], liveInjuries: [], livePeriods: s.per || [], boxAt, boxMom: { at: boxAt, key: `${sport}:${id}`, where: null, rows: s.per ? { per: s.per, where: null } : null } });
  };
  const nhlNote = (sport, s, G, kA, kH) => {
    if (sport !== 'nhl' || 'nonhl' in A) return;
    if (!s.x) { if (s.kind === 'rec') tryIt('nhlSee', () => S.nhlSee(G, G, Date.now())); return; } // (a recorded round carries Real's own notice — "5 on 4, 1:42 remaining", "Empty Net")
    const pp = s.x.pp, key = pp ? (pp.side === 'a' ? kA : kH) : null, sec = pp ? Math.max(1, Math.round(pp.secs)) : 0;
    const own = { ...G, liveNote: pp ? `${pp.n[0]} on ${pp.n[1]}, ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} remaining` : '', context: pp ? `${key} PP` : null };
    tryIt('nhlSee', () => S.nhlSee(own, G, Date.now()));
  };
  const atOf = s => msOf(s.at);
  const mkRec = (row, ctx, mdl) => {
    const { sport, startMs, names, kA, kH } = ctx, prior = row.prior;
    const rec = { sport, label: row.label, kind: 'pre', at: startMs - 3600000, ver: VER, om: { v: 1 } /* (as run() marks its own: props priced on minutes; an older copy knows no such mark) */, names, tb: 85, frac: 1, fracRaw: 1, pred: { projected_points: { away: +prior.a.toFixed(2), home: +prior.h.toFixed(2) }, winner: { team: prior.h >= prior.a ? kH : kA, win_probability: 60 }, team_picks: [], player_props: [] } };
    const mk = mdl ? tryIt('mdlKeep', () => S.mdlKeep(mdl, sport)) : null; if (mk) rec.mk = mk;
    return rec;
  };

  // ---- the game total and margin: run2.js's priceGame, word for word in what it records; and the scoring model in play (mT / mM)
  function priceTotals(row, ctx, rec) {
    const { sport, id, first, states, kA, kH } = ctx; newTab();
    const winRow = k => ({ market: 'Moneyline', pick: k, team: k, counts: 'score', confidence: 50, reason: '' });
    const totRow = { market: 'Total', pick: `Under ${row.L}`, team: 'game', counts: 'score', confidence: 50, reason: '' };
    const sprRow = k => ({ market: 'Spread', pick: `${k} -0.5`, team: k, counts: 'score', confidence: 50, reason: '' });
    for (const s of states) {
      const G = { ...first, ...s.g };
      if (!(S.isLive(G) && !fin(s.g))) continue;
      setCur(sport, id, G, s, atOf(s), rec); nhlNote(sport, s, G, kA, kH);
      const kd = s.kind || (s.kick ? 'kick' : 'rec');
      let lb = null; try { lb = S.liveBase(rec, G, {}); } catch (e) { exc(e, 'liveBase'); lb = { err: String(e && e.message || e) }; }
      if (!lb || !Number.isFinite(lb.ra) || !Number.isFinite(lb.rh)) { row.states.push({ k: kd, f: s.f, err: (lb && lb.err) || 'no rest' }); continue; }
      const sa = +G.awayTeamScore || 0, sh = +G.homeTeamScore || 0, pOf = (t, w) => tryIt('trackPick', () => { const x = S.trackPick(t, false, rec, G, s.pb || [], {}); return w ? w(x) : x && Number.isFinite(x.p) ? x.p : null; });
      const pH = pOf(winRow(kH)), pA = pOf(winRow(kA));
      const sOf = t => (t && t.nums && t.nums.spread && t.nums.spread.d === 'n' && +t.nums.spread.s > 0 ? +(+t.nums.spread.s).toFixed(3) : null);
      let Tt = null, sT = null, sM = null; const pU = pOf(totRow, t => { sT = sOf(t); if (t && t.nums && Number.isFinite(+t.nums.have) && Number.isFinite(+t.nums.more)) Tt = Math.max(+t.nums.have, +t.nums.have + +t.nums.more); return t && Number.isFinite(t.p) ? t.p : null; });
      const Mt = pOf(sprRow(kH), t => (sM = sOf(t), t && t.nums && t.nums.kind === 'margin' && Number.isFinite(+t.nums.have) && Number.isFinite(+t.nums.more) ? +t.nums.have + +t.nums.more : null));
      const fp = tryIt('fracLeftRaw', () => 1 - S.fracLeftRaw(G, sport)), mv = rec.mk && fp >= 0.02 ? tryIt('mdlNow', () => S.mdlNow(rec, G, sport)) : null; // (from 2 % of the game, where the panel's own line of the model from here begins)
      row.states.push({ k: kd, at: s.at, f: s.f != null ? s.f : (s.kick ? 0 : fp), fs: s.kick ? 0 : fp, per: G.period, clk: `${G.timeRemainingMinutes}:${String(G.timeRemainingSeconds).padStart(2, '0')}`, sc: [sa, sh], T: Tt != null ? Tt : sa + sh + lb.ra + lb.rh, M: Mt != null ? Mt : sh + lb.rh - (sa + lb.ra), Tl: sa + sh + lb.ra + lb.rh, Ml: sh + lb.rh - (sa + lb.ra), pH, pA, pU, pO: pU == null ? null : 1 - pU, mT: mv ? +(+mv.final).toFixed(4) : null, mM: mv ? +(mv.h - mv.a).toFixed(4) : null, sT, sM });
    }
  }

  // ---- the stand-in reading's rows
  const lineOf = x => (Number.isFinite(x) && x >= 0 ? Math.floor(x) + 0.5 : null), num = v => (v != null && Number.isFinite(+v) ? +v : null);
  const famMean = (p, cols) => { let m = 0, v = 0; for (const c of cols) { const x = num(p.per && p.per[c]), s = num(p.sd && p.sd[c]); if (x == null) return null; m += x; v += s ? s * s : 0; } return { mu: m, sd: Math.sqrt(v) }; }; // (a sum's spread: its columns' own, added as if apart — the prior carries no covariance)
  const nameOfBox = b => [S.bxFirst(b), S.bxLast(b)].filter(Boolean).join(' ').trim();
  /** The reading's rows for a game, from the priors (P) or from a base result's own rows (--priorFrom / --lines: the same lines, spreads and
   *  priors in both arms). fbox: the game's final box — tonight's name and side of a player only (who he is, never what he did). */
  function buildRows(sport, game, rec, P, base, fbox) {
    const F = famOf(sport), names = rec.names, kOf = sd => names[sd][0], rows = [], pr = rec.pred;
    const sideOf = tid => (String(tid) === String(game.a) ? 'a' : String(tid) === String(game.h) ? 'h' : null), ident = new Map((fbox || []).map(b => [String(S.pidOf(b)), b]));
    const players = base ? base.players || {} : {}, sides = base ? base.sides || {} : {};
    if (!base) {
      for (const [pid, p] of Object.entries((P && P.players) || {})) {
        const b = ident.get(pid), sd = sideOf(b ? b.teamId : p.teamId), name = (b && nameOfBox(b)) || p.name;
        if (!sd || !name || !(p.n >= MIN_N) || (MIN_MIN[F] && !(p.min >= MIN_MIN[F]))) continue;
        players[pid] = { name, pos: p.pos, side: sd, n: p.n, thin: !!p.thin || p.n < 5, min: num(p.min), per: p.per, sd: p.sd };
      }
      for (const [tid, t] of Object.entries((P && P.teams) || {})) { const sd = sideOf(tid); if (sd && t.n >= MIN_N) sides[sd] = { n: t.n, thin: !!t.thin || t.n < 5, per: t.per, sd: t.sd }; }
    }
    const r4 = v => +v.toFixed(4), baseRows = base ? new Map((base.rows || []).map(r => [r.id, r])) : null;
    const known = (id, m, sd0) => { if (baseRows) { const b = baseRows.get(id); return b ? { mu: b.mu, sd: b.sd, Ls: b.L } : null; } if (!m) return null; const mu = r4(m.mu), s1 = r4(m.sd > 0 ? m.sd : sd0(mu)); return { mu, sd: s1, Ls: [lineOf(mu), lineOf(mu - s1), lineOf(mu + s1)] }; }; // (rounded as the result keeps them: a candidate given them back prices the very same row)
    const pct = c => +(100 * c).toFixed(3);
    const keep = { bk: {}, sv: {}, hs: {}, sh: {} };
    for (const [pid, p] of Object.entries(players)) {
      if (ident.has(pid)) { const b = tryIt('findBox', () => S.findBox(fbox, p.name)); if (!b || String(S.pidOf(b)) !== pid) { miss('player left out: his name finds another row (two of one name)'); continue; } }
      const stats = Object.entries(p.per || {}).filter(([c, v]) => num(v) != null && !/#/.test(c) && c !== 'min' && c !== 'toi').map(([stat, v]) => ({ stat, value: +(+v).toFixed(3) }));
      if (p.min != null) stats.unshift({ stat: sport === 'nhl' ? 'toi' : 'min', value: +p.min.toFixed(2) });
      const pp = { player: p.name, team: kOf(p.side), stats }; pr.player_projections.push(pp);
      if (F === 'hoops' && p.n >= 3 && p.min > 0) { const g = k => num(p.per[k]);
        keep.bk[pid] = [+tryIt('blowKeep', () => S.blowKeep({ usual: p.min, blowN: 0 }).full, 0.35).toFixed(2), +p.min.toFixed(1)]; // (no blowouts of his own known: the script's league share)
        if (g('fg#2') != null && g('3fg#2') != null && g('fts#2') != null) { keep.sv[pid] = [+(g('fg#2') / p.min).toFixed(3), +(g('3fg#2') / p.min).toFixed(3), +(g('fts#2') / p.min).toFixed(3), p.n]; keep.hs[pid] = [...['fg', 'fg#2', '3fg', '3fg#2', 'fts', 'fts#2'].map(k => +((g(k) || 0) * p.n).toFixed(2)), p.n]; } }
      for (const [fam, mk, cols, least] of PROPS[F] || []) {
        const id = `p:${pid}:${fam}`, m = famMean(p, cols), K = known(id, m && m.mu >= least ? m : null, mu => Math.max(1, 0.35 * mu)); if (!K) continue;
        const { mu, sd, Ls } = K, t = { player: p.name, team: kOf(p.side), market: mk, pick: 'over', line: String(Ls[0]), projection: r4(mu), range_low: r4(mu - 1.2816 * sd), range_high: r4(mu + 1.2816 * sd), confidence: 50, reason: '' };
        const cf = Ls.map(x => (x == null ? null : tryIt('propChance', () => S.propChance(t, String(x), true, undefined, true))));
        if (!Number.isFinite(cf[0])) { miss(`no prior chance (${fam})`); continue; }
        t.confidence = pct(cf[0]); pr.player_props.push(t);
        const at = (x, c) => ({ ...t, promoted: true, alt_auto: true, alt_line: `Over ${x}`, alt_confidence: c == null ? 1 : pct(c) }); // (the panel's own safer line: the main line's rate at another number)
        rows.push({ id, kind: 'prop', fam, mk, who: pid, name: p.name, side: p.side, mu: r4(mu), sd: r4(sd), n: p.n, thin: !!p.thin, min: p.min != null ? +p.min.toFixed(2) : null, L: Ls, cf: cf.map(c => (c == null ? null : pct(c))), v: [], X: { pp, cols, far: at(FAR, null), at: Ls.map((x, i) => (x == null ? null : at(x, cf[i]))) } });
      }
    }
    const ts = [];
    for (const sdK of ['a', 'h']) {
      const s = sides[sdK]; if (!s) continue;
      for (const [fam, mk, cols] of TEAMS[F] || []) {
        if (!REC && (OTHER_COUNT[F] || []).includes(fam)) { miss(`t:${fam} rows left out: Real's final box counts it otherwise than its plays`); continue; }
        const id = `t:${sdK}:${fam}`, m = famMean(s, cols), K = known(id, m && m.mu > 0 ? m : null, Math.sqrt); if (!K) continue;
        const { mu, sd, Ls } = K, at = x => ({ market: mk, pick: `Over ${x}`, team: kOf(sdK), projection: r4(mu), confidence: 50, reason: '' });
        const cf = Ls.map(x => (x == null ? null : tryIt('teamStatChance', () => S.teamStatChance(at(x), `Over ${x}`))));
        if (!Number.isFinite(cf[0])) { if (!/yds/.test(cols[0])) { miss(`no prior chance (team ${fam})`); continue; } for (let i = 0; i < 3; i++) if (Ls[i] != null) cf[i] = null; } // (yards come in lumps: the script gives no chance of its own before the game — its tracker's is asked at the kick-off)
        const mkAt = (x, c) => ({ ...at(x), confidence: c == null ? 50 : pct(c) }), t = mkAt(Ls[0], cf[0]), row = { team: kOf(sdK), stat: mk, value: r4(mu) };
        pr.team_picks.push(t); ts.push(row);
        rows.push({ id, kind: 'team', fam, mk, who: sdK, name: kOf(sdK), side: sdK, mu: r4(mu), sd: r4(sd), n: s.n, thin: !!s.thin, L: Ls, cf: cf.map(c => (c == null ? null : pct(c))), v: [], X: { ts: row, cols, far: mkAt(FAR, null), at: Ls.map((x, i) => (x == null ? null : mkAt(x, cf[i]))) } });
      }
      for (const [stat, col] of TRIES[F] || []) { const v = num(s.per && s.per[col]); if (v > 0) ts.push({ team: kOf(sdK), stat, value: r4(v) }); }
      if (F === 'hoops') { const g = k => num(s.per && s.per[k]); if (s.n >= 3 && g('fg#2') > 0) keep.sh[String(sdK === 'a' ? game.a : game.h)] = [...['fg', 'fg#2', '3fg', '3fg#2', 'fts', 'fts#2'].map(k => +((g(k) || 0) * s.n).toFixed(2)), s.n]; }
    }
    pr.team_stats = ts;
    for (const [k, o] of Object.entries(keep)) if (Object.keys(o).length) rec[k] = o;
    return { rows, players, sides };
  }
  const numIn = v => { if (typeof v === 'number') return v; const m = /^\s*(-?\d+(?:\.\d+)?)/.exec(String(v ?? '')); return m ? +m[1] : NaN; };
  /** What it came to: the player's line in Real's final box as the panel settles it (overtime included), a side's column(s) of the final
   *  team box — null (left out, a void bet) when he did not play or the column isn't there. */
  function truthOf(r, fbox, ftb, gm) {
    if (r.kind === 'prop') { const b = (fbox || []).find(x => String(S.pidOf(x)) === String(r.who)); if (!b || b.didNotPlay || b.played === false || !(b.statValues || []).length) return null; const v = tryIt('propValue', () => S.propValue(b, r.mk)); return Number.isFinite(v) ? v : null; }
    const tid = String(r.side === 'a' ? gm.a : gm.h), t = (ftb || []).find(x => String(x.teamId) === tid); if (!t) return null;
    if (gm.sport === 'wnba' && r.fam === 'reb') return (fbox || []).filter(x => String(x.teamId) === tid).reduce((a, b) => a + (numIn(((b.statValues || []).find(v => v.label === 'reb') || {}).value) || 0), 0); // (Real's WNBA team box counted team rebounds until Aug 9 2026 and not since: the players' sum throughout, as the prior and the rebuilt box)
    let s = 0; for (const c of r.X.cols) { const v = (t.statValues || []).find(x => x.label === c), n = v ? numIn(v.value) : NaN; if (!Number.isFinite(n)) return null; s += n; } return s;
  }
  /** The rows' moments: every recorded round; on the backfill the kick-off and the first state at or after each `pstep` of game clock. */
  function rowMoments(states, isRec) {
    if (isRec) return states;
    const step = +A.pstep || 60, o = []; let next = 0;
    for (const s of states) { if (!o.length || s.e >= next - 1e-6) { o.push(s); next = (Math.floor(s.e / step + 1e-9) + 1) * step; } }
    return o;
  }
  function priceRows(gRow, ctx, rec, rows) {
    const { sport, id, first, states, kA, kH } = ctx; gRow.ps = []; newTab();
    const numsT = x => (x && x.nums && Number.isFinite(+x.nums.have) && Number.isFinite(+x.nums.more) ? [+x.nums.have, +x.nums.have + Math.max(0, +x.nums.more)] : null), r5 = v => +(+v).toFixed(5), r4 = v => +(+v).toFixed(4);
    const bench = ctx.isRec ? [] : Object.entries(gRow.players || {}).map(([pid, p]) => ({ playerId: +pid, teamId: p.side === 'a' ? first.awayTeamId : first.homeTeamId, position: p.pos, player: { id: +pid, displayName: p.name }, statValues: [] })); // (a rebuilt box lists a player from his first play; Real's own lists everybody from the start: in a game's first plays — under four rows, no box to the script — those not on it yet stand with an empty line)
    for (const s0 of rowMoments(states, ctx.isRec)) {
      const pb = (s0.pb || []).length < 4 && s0.kind !== 'start' && bench.length ? [...(s0.pb || []), ...bench.filter(b => !(s0.pb || []).some(x => String(S.pidOf(x)) === String(b.playerId)))] : s0.pb || [], s = { ...s0, pb }, G = { ...first, ...s.g };
      if (!(S.isLive(G) && !fin(s.g))) continue;
      const at = atOf(s), kd = s.kind || (s.kick ? 'kick' : 'rec');
      setCur(sport, id, G, s, at, rec); S.cur.boxAt = Date.now(); S.cur.boxMom.at = S.cur.boxAt; // (the box is this moment's own — never "older than BOX_OLD", which the Projections tab leaves unread)
      nhlNote(sport, s, G, kA, kH);
      const fp = tryIt('fracLeftRaw', () => 1 - S.fracLeftRaw(G, sport)), f = s.f != null ? s.f : s.kick ? 0 : fp, kick = f === 0 && (kd === 'start' || !!s.kick), K = kick ? { ...G, kickoff: true, fracKnown: 1 } : null;
      if (f >= 1 && (+G.period || 1) <= REG_P[sport]) continue; // (regulation over: nothing left to project)
      gRow.ps.push([f == null ? null : r5(f), +G.period || null, s.e != null ? Math.round(s.e) : null, kd, ...(ctx.isRec ? [at] : [])]);
      if (ctx.isRec && HOOPS.has(sport)) { gRow.mins = gRow.mins || {}; for (const b of pb) { const k = String(S.pidOf(b)), m = +b.minutes + (+b.seconds || 0) / 60; if (gRow.players[k] && Number.isFinite(m)) (gRow.mins[k] = gRow.mins[k] || [])[gRow.ps.length - 1] = +m.toFixed(2); } } // (his minutes so far, a recording's alone: score3 finds his bench stints in them)
      const PL = tryIt('projLive', () => S.projLive(rec));
      for (const r of rows) {
        const isP = r.kind === 'prop', X = r.X, ask = t => tryIt(`trackPick ${r.kind}`, () => S.trackPick(t, isP, rec, G, pb, {})) || (K ? tryIt(`trackPick ${r.kind}`, () => S.trackPick(t, isP, rec, K, pb, {})) : null);
        const fr = ask(X.far); let w = numsT(fr);
        if (!w && isP && fr && fr.done && fr.done !== 'void') { const v = tryIt('propValue', () => S.propValue(S.findBox(pb, r.name), r.mk)); if (Number.isFinite(v)) w = [v, v]; } // (fouled out, sent off, over: the card says "ends with N" — N is his projected final)
        if (!w) { r.v.push(null); continue; }
        let Tp = null;
        if (PL) { if (isP && PL.pl) { let sum = 0; for (const c of X.cols) { const st = X.pp.stats.find(x => x.stat === c), y = st ? tryIt('projLive pl', () => PL.pl(X.pp, c, { value: st.value })) : null; if (!y || !Number.isFinite(y.have)) { sum = null; break; } sum += y.have + (Number.isFinite(y.more) ? y.more : 0); } Tp = sum; }
          else if (!isP && PL.team) { const y = tryIt('projLive team', () => PL.team(X.ts)); if (y && Number.isFinite(y.have)) Tp = y.have + (Number.isFinite(y.more) ? y.more : 0); } }
        const ps = X.at.map(t => { if (!t) return null; const x = ask(t); return x && Number.isFinite(x.p) ? r5(x.p) : null; });
        r.v.push([w[0], r4(w[1]), Tp == null ? null : r4(Tp), ...ps]);
        if (!r.live0) r.live0 = [r4(w[1] - r.mu), ps[0] != null && r.cf[0] != null ? r4(ps[0] - r.cf[0] / 100) : null];
      }
    }
    return rows.filter(r => { const n = r.v.filter(Boolean).length, k = `${r.kind === 'prop' ? 'p' : 't'}:${r.fam}`, last = r.v.filter(Boolean).pop();
      if (last && !ctx.isRec && !/yds$/.test(r.fam) && last[0] > r.fin + Math.max(1, 0.1 * r.fin)) { miss(`${k} rows left out: the plays count more than Real's final (a feed Real corrected)`); return false; } // (a count only goes up: the path is of another number than its truth, a few rows in a hundred)
      if (n < r.v.length / 2) { miss(`${k} rows left out: not priced at half their moments (no such column in the box)`); return false; } if (n < r.v.length) out.missing[`${k} moments not priced`] = (out.missing[`${k} moments not priced`] || 0) + r.v.length - n; return true; });
  }

  // ---- (--parts) a quarter, a half, a period: the panel's own number and a ladder of lines round it, before the game, as it begins and half way
  const PLAD = { hoops: ['Total Points', [-12, -8, -4, 0, 4, 8, 12], [-9, -6, -3, 0, 3, 6, 9]], foot: ['Total Points', [-10, -7, -3, 0, 3, 7, 10], [-7, -3, 0, 3, 7]], nhl: ['Total Goals', [-2, -1, 0, 1, 2], [-1, 0, 1]], soccer: ['Total Goals', [-2, -1, 0, 1, 2], [-1, 0, 1]] };
  /** per: Real's period rows of the final box; base: the base result's parts, whose lines are taken. → [{ part, when, T, M, fT, fM, L: [[line, P(over)]], S: [[home margin, P(past it)]] }] or null. */
  function priceParts(row, ctx, rec, per, base) {
    const { sport, id, first, states, kH } = ctx, NP = REG_P[sport], [word, up, dn] = PLAD[famOf(sport)], P = (per || []).filter(r => /^(1st|2nd|3rd|4th|h1|h2|p?1|p?2|p?3|p?4|q[1-4])$/i.test(String(r.label ?? r.sequence))).slice(0, NP).map(r => [+r.awayTeamScore, +r.homeTeamScore]), F = row.final, sum = L => L.reduce((a, r) => [a[0] + r[0], a[1] + r[1]], [0, 0]), reg = sum(P);
    if (P.length < NP || P.flat().some(x => !Number.isFinite(x))) { miss('parts left out: no period rows'); return null; } if (reg[0] > F.a || reg[1] > F.h) { miss('parts left out: the period rows are past the final'); return null; }
    const old = base ? new Map(base.map(r => [`${r.part}|${r.when}`, r])) : null, out3 = []; newTab();
    for (const [part, a, z] of PARTS[sport]) for (const [when, f] of [['before the game', 0], ...(a ? [['as it begins', a / NP]] : []), ['half way', (a + z) / 2 / NP]]) {
      const b = old && old.get(`${part}|${when}`); if (old && !b) continue; const s = states.find(x => !fin(x.g) && (x.kick ? 0 : x.f) >= f - 1e-6); if (!s) { miss(`parts: ${part} ${when}, no such moment`); continue; }
      const G = { ...first, ...s.g, ...(s.kick ? { kickoff: true, fracKnown: 1 } : {}) }; if (!S.isLive(G)) continue; setCur(sport, id, G, s, atOf(s), rec);
      const ask = t => tryIt('trackPick part', () => S.trackPick({ team: 'game', counts: 'score', confidence: 50, reason: '', ...t }, false, rec, G, s.pb || [], {})), numT = x => (x && x.nums && Number.isFinite(+x.nums.have) && Number.isFinite(+x.nums.more) ? +x.nums.have + +x.nums.more : null), pT = x => (x && Number.isFinite(x.p) ? +x.p.toFixed(4) : null);
      const T = numT(ask({ market: `${part} ${word}`, pick: 'Over 999.5' })), M = numT(ask({ market: `${part} Spread`, pick: `${kH} -0.5`, team: kH })), k = sum(P.slice(a, z)), ot = z === NP && 2 * (z - a) === NP && sport !== 'soccer' ? [F.a - reg[0], F.h - reg[1]] : [0, 0]; // (overtime counts in a 2nd half, as the panel settles it; not in a 4th quarter or a 3rd period)
      if (T == null) { miss(`parts: ${part} ${when}, no number`); continue; } const r = { part, when, T, M, fT: k[0] + ot[0] + k[1] + ot[1], fM: k[1] + ot[1] - k[0] - ot[0], L: [], S: [] };
      for (const L of b ? b.L.map(x => x[0]) : up.map(d => Math.floor(T) + 0.5 + d).filter(L => L >= 0.5)) { const p = pT(ask({ market: `${part} ${word}`, pick: `Over ${L}` })); if (p != null) r.L.push([L, p]); }
      if (M != null) for (const x of b ? b.S.map(q => q[0]) : dn.map(d => Math.round(M) + d - 0.5)) { const p = pT(ask({ market: `${part} Spread`, pick: `${kH} ${-x > 0 ? '+' : ''}${-x}`, team: kH })); if (p != null) r.S.push([x, p]); }
      out3.push(r);
    }
    return out3;
  }
  /** The players' first quarter (half, period): → [{ id, fam, mk, who, name, side, n, thin, mu, L: [main, lo, hi], cf: [the card's own price of each Over with no range, %], fin, v: [[have, T, p0, p1, p2] before the game, the same half way] }]. */
  function priceFirst(row, ctx, rec, rows, base) {
    const { sport, id, first, states } = ctx, NP = REG_P[sport], word = PARTS[sport][0][0], old = base ? new Map(base.map(r => [r.id, r])) : null, one = states.filter(s => !fin(s.g) && (+s.g.period || 1) === 1), done = states.find(s => (+s.g.period || 1) === 2 && Array.isArray(s.pb) && s.pb.length); newTab();
    const AT = [states.find(s => !fin(s.g) && (s.kick || s.f === 0)), one.find(s => !s.kick && s.f >= 0.5 / NP - 1e-6)]; if (!done || AT.some(s => !s)) { miss('first part left out: its moments are not in the plays'); return null; } const r4 = v => +(+v).toFixed(4), out3 = [];
    for (const r of rows) {
      const share = r.fam === 'pts' && SHARE1[sport] ? SHARE1[sport] : 1 / NP, b = old && old.get(r.id); if (old && !b) continue; const mu = b ? b.mu : r4(r.mu * share), sd = r.sd * Math.sqrt(share), mk = `${word} ${r.mk}`, L = b ? b.L : [mu, mu - sd, mu + sd].map(lineOf), t = { player: r.name, team: rec.names[r.side][0], market: mk, pick: 'over', line: String(L[0]), projection: mu, confidence: 50, reason: '' };
      const end = tryIt('findBox', () => S.findBox(done.pb, r.name)), y = end ? tryIt('propValue', () => S.propValue(end, r.mk)) : 0; if (!Number.isFinite(y) || (!/yds$/.test(r.fam) && y > r.fin + Math.max(1, 0.1 * r.fin))) { miss(`first part: ${r.fam} left out, no line of his at its end`); continue; } // (not in the plays yet: nothing so far)
      const o = { id: r.id, fam: r.fam, mk, who: r.who, name: r.name, side: r.side, n: r.n, thin: r.thin, mu, L, cf: L.map(x => (x == null ? null : tryIt('propChance', () => S.propChance({ ...t, line: String(x) }, String(x), true, undefined, true)))).map(c => (Number.isFinite(c) ? +(100 * c).toFixed(3) : null)), fin: y, v: [] };
      for (const s of AT) { const pb = s.pb || [], G = { ...first, ...s.g, ...(s.kick ? { kickoff: true, fracKnown: 1 } : {}) }; setCur(sport, id, G, s, atOf(s), rec); S.cur.boxAt = Date.now(); S.cur.boxMom.at = S.cur.boxAt; const ask = x => tryIt('trackPick first', () => S.trackPick({ ...t, promoted: true, alt_auto: true, alt_line: `Over ${x}`, alt_confidence: 1 }, true, rec, G, pb, {})), w = ask(FAR), nn = w && w.nums; o.v.push(nn && Number.isFinite(+nn.have) && Number.isFinite(+nn.more) ? [+nn.have, r4(+nn.have + Math.max(0, +nn.more)), ...L.map(x => { const q = x == null ? null : ask(x); return q && Number.isFinite(q.p) ? +q.p.toFixed(5) : null; })] : null); }
      out3.push(o);
    }
    return out3;
  }

  // ---- one game
  function priorTotals(sport, key, st, AS, gm, rows) { // → { prior, how, pre, mdl } — run2's backfill prior, word for word (the model itself in both arms: the reading keeps its rates)
    const G0 = { ...st, status: 'scheduled', awayTeamScore: 0, homeTeamScore: 0, period: 1 }, fl = t => AS.flRows(t, gm);
    const d = { game: G0, teamIds: [st.awayTeamId, st.homeTeamId], flow: { sched: { [st.awayTeamId]: fl(st.awayTeamId), [st.homeTeamId]: fl(st.homeTeamId) } }, teamFeeds: [], extra: {} };
    if (HOOPS.has(sport)) d.teamFeeds = [st.awayTeamId, st.homeTeamId].map(t => { const v = AS.seasonAvg(t, gm); return v ? { statsInfo: { games: v.G, season: st.season, stats: [{ label: 'ppg', value: v.ppg }, { label: 'oppg', value: v.oppg }] } } : null; });
    if (sport === 'soccer' && st.conference) d.extra.standings = { tables: { [st.conference]: { rows: AS.tableOf(st.conference, gm) } } };
    const sm = tryIt('flModel', () => scriptModel(sport, G0, d)), mdl = sm ? sm.m : null;
    if (priorFrom) { const p = priorFrom.get(key); return p ? { prior: p.prior, how: p.how, pre: p.pre || null, mdl } : { prior: null, how: null, pre: null, mdl }; }
    if (sm) return { prior: sm.prior, how: 'script', pre: sm.pre, mdl };
    const p = naivePrior(sport, { s: st.season }, rows); return p ? { prior: { a: p.a, h: p.h }, how: 'naive', pre: null, mdl } : { prior: null, how: null, pre: null, mdl };
  }
  function oneGame(sport, id, st, states, finalSc, fbox, ftb, extra = {}, per = null) {
    const AS = asOf(sport), key = `${sport}_${id}`, startMs = Date.parse(st.dateTime), kA = (st.awayTeam && st.awayTeam.key) || st.awayTeamKey || 'AWY', kH = (st.homeTeam && st.homeTeam.key) || st.homeTeamKey || 'HOM';
    const gm = AS.game(id) || { id: st.id, at: startMs, a: st.awayTeamId, h: st.homeTeamId, s: st.season }, asRows = { a: AS.rows(st.awayTeamId, gm), h: AS.rows(st.homeTeamId, gm) };
    const row = { key, id: String(id), sport, set: REC ? 'rec' : SET, label: `${kA} @ ${kH}`, start: st.dateTime, ...extra, prior: null, how: null, pre: null, final: finalSc, asof: { a: asRows.a.length, h: asRows.h.length }, states: [] };
    const { mdl, ...pt } = priorTotals(sport, key, st, AS, gm, asRows); Object.assign(row, pt);
    if (!row.prior) { row.noPrior = true; skip(priorFrom ? 'not in the base result' : 'no prior (no as-of results for a side)'); return row; }
    const bl = linesG && linesG.get(key); row.L = bl ? bl.L : Math.floor(row.prior.a + row.prior.h) + 0.5;
    const names = { a: [kA, (st.awayTeam && st.awayTeam.name) || kA], h: [kH, (st.homeTeam && st.homeTeam.name) || kH] };
    const ctx = { sport, id: st.id, first: st, startMs, states, kA, kH, names, isRec: !!REC };
    if (!('nototals' in A)) priceTotals(row, ctx, mkRec(row, ctx, mdl));
    if ('parts' in A) { const p = priceParts(row, ctx, mkRec(row, ctx, null), per, bl && bl.parts); if (p) row.parts = p; }
    if ('noprops' in A && 'noteam' in A) return row;
    const rec = mkRec(row, ctx, mdl), g2 = { sport, a: st.awayTeamId, h: st.homeTeamId }, baseG = [linesG, priorFrom].map(m => m && m.get(key)).find(g => g && g.rows) || null; rec.pred.player_projections = [];
    const P = baseG ? null : tryIt('priorFor', () => require('./asofp').priorFor(sport, { id: st.id, at: startMs, a: g2.a, h: g2.h, s: st.season, dateTime: st.dateTime }, { bf: BF, boxes: BOXES }));
    if (!P && !baseG) { miss('no player / side prior'); return row; }
    const B = buildRows(sport, g2, rec, P, baseG, fbox); row.players = B.players; row.sides = B.sides;
    let rows = B.rows.filter(r => !(r.kind === 'prop' && 'noprops' in A) && !(r.kind === 'team' && 'noteam' in A));
    for (const r of rows) { r.fin = truthOf(r, fbox, ftb, g2); if (r.fin == null) miss(`${r.kind} left out: did not play, or no such column at the final`); }
    if ('parts' in A && !('noprops' in A)) { const q = priceFirst(row, ctx, rec, rows.filter(r => r.kind === 'prop'), bl && bl.first); if (q) row.first = q; }
    if ('pairs' in A) { row.pk = tryIt('pairs', () => pairsOf(row, ctx, rec, rows.filter(r => r.fin != null), finalSc)); return row; }
    row.rows = priceRows(row, ctx, rec, rows.filter(r => r.fin != null)).map(({ X, ...r }) => r);
    return row;
  }

  /** (--pairs) Two lines of one game before it starts, as the combos price them together → { 'how|line A|line B': [pairs, both came, said together,
   *  the two chances multiplied, A came, B came, A said, B said] } — how: same (one player), mate, foe, own / opp (a player and his own side's or
   *  the other side's points), win / lose (a player and his side winning or losing), tm / tf (a side's count and a player). pairs.js reads it. */
  function pairsOf(row, ctx, rec, rows, fin) {
    const { sport, kA, kH, first } = ctx, K = { ...first, status: 'inprogress', isClosed: false, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true }, legs = [], out = {};
    setCur(sport, ctx.id, K, { pb: [], tb: [], per: [] }, ctx.startMs, rec); Object.assign(S.cur, { liveBox: null, liveTeamBox: null, livePeriods: null, liveInjuries: null, game: null });
    const prep = S.sgpPrep(rec, { recNow: rec, gameNow: K, data: { label: rec.label }, liveG: false }); if (!prep) return null;
    const P = S.sgpPlayers(rec), add = (rw, isP, c, hit, m) => { if (!(c >= 0.5 && c <= 0.92) || hit == null) return; const l = S.sgpLeg(rw, isP, rec, { P, parts: prep.parts }); if (l) legs.push({ ref: `x${legs.length}`, l: { ...l, c: 100 * c }, c, hit: hit ? 1 : 0, ...m }); };
    for (const r of rows) for (const [i, over] of [[0, r.cf[0] >= 50], [1, true], [2, false]]) {
      const L = r.L[i], cf = r.cf[i]; if (L == null || cf == null) continue; const c = (over ? cf : 100 - cf) / 100, t = `${over ? 'Over' : 'Under'} ${L}`, b = r.X.at[i];
      add(r.kind === 'prop' ? { ...b, promoted: true, alt_line: t, alt_confidence: 100 * c } : { ...b, pick: t, confidence: 100 * c }, r.kind === 'prop', c, over ? r.fin > L : r.fin < L, { k: r.kind === 'prop' ? 'p' : 't', f: r.fam, o: over ? 'o' : 'u', s: r.side, w: r.who });
    }
    const sc = (market, pick, team, hit, m) => { const t = { market, pick, team, counts: 'score', confidence: 50, reason: '' }; try { t.bet = S.betOf(t, false, false, rec.names, sport); } catch { /* */ } const x = tryIt('trackPick', () => S.trackPick(t, false, rec, K, [], {})); if (x && Number.isFinite(x.p)) add(t, false, x.p, hit, { k: 's', o: '', ...m }); };
    for (const [k, s, w] of [[kA, 'a', fin.a > fin.h], [kH, 'h', fin.h > fin.a]]) if (sport !== 'soccer') sc('Moneyline', k, k, w, { f: 'win', s });
    const T = Math.floor(row.prior.a + row.prior.h) + 0.5; sc('Total', `Over ${T}`, 'game', fin.T > T, { f: 'total', o: 'o', s: null }); sc('Total', `Under ${T}`, 'game', fin.T < T, { f: 'total', o: 'u', s: null });
    for (const [k, s] of [[kA, 'a'], [kH, 'h']]) { const L = Math.floor(row.prior[s]) + 0.5; sc(`${k} Team Total`, `Over ${L}`, k, fin[s] > L, { f: 'pts', o: 'o', s }); sc(`${k} Team Total`, `Under ${L}`, k, fin[s] < L, { f: 'pts', o: 'u', s }); }
    prep.seed = 4242; const sim = S.sgpSim(rec, prep); for (const x of legs) sim.legs.set(x.ref, x.l);
    for (let i = 0; i < legs.length; i++) for (let j = i + 1; j < legs.length; j++) {
      let a = legs[i], b = legs[j]; if (a.l.v === b.l.v || a.k === 's' && b.k === 's') continue;
      if (a.k === 'p' && b.k !== 'p' || (a.k === b.k && `${a.f}${a.o}` > `${b.f}${b.o}`)) [a, b] = [b, a]; // (the side's line first, else by name)
      const how = a.k === 'p' ? (a.w === b.w ? 'same' : a.s === b.s ? 'mate' : 'foe') : b.k === 't' ? (a.k === 's' ? null : a.s === b.s ? 'tw' : 'tt') : a.k === 't' ? (a.s === b.s ? 'tm' : 'tf') : a.f === 'total' ? 'game' : a.f === 'win' ? (a.s === b.s ? 'win' : 'lose') : a.s === b.s ? 'own' : 'opp';
      if (!how) continue; const q = S.sgpJoint(sim, [a.ref, b.ref]); if (q == null) continue;
      const k = `${how}|${a.f}${a.o ? ` ${a.o}` : ''}|${b.f}${b.o ? ` ${b.o}` : ''}`, e = out[k] || (out[k] = [0, 0, 0, 0, 0, 0, 0, 0]); const r = q / (a.c * b.c), kb = `${how}|lift ${r < 0.9 ? 'under .9' : r < 0.97 ? '.9-.97' : r < 1.03 ? 'none' : r < 1.1 ? '1.03-1.1' : r < 1.2 ? '1.1-1.2' : r < 1.35 ? '1.2-1.35' : 'over 1.35'}|`, eb = out[kb] || (out[kb] = [0, 0, 0, 0, 0, 0, 0, 0]);
      [1, a.hit * b.hit, q, a.c * b.c, a.hit, b.hit, a.c, b.c].forEach((v, z) => { e[z] += v; eb[z] += v; });
    }
    // what the panel would show: of the lines at 60 % and up, one a player and none twice, the combos of 2, 3 and 4 it makes likeliest together
    // against their chances multiplied (the ones a search goes for: where a link said too strong costs the most)
    const L6 = legs.filter(x => x.c >= 0.6 && x.c <= 0.85), apart = (S0, x) => S0.every(y => y.l.v !== x.l.v && !(y.k === 'p' && x.k === 'p' && y.w === x.w) && !(y.k === 's' && x.k === 's')), J = S0 => { const q = S.sgpJoint(sim, S0.map(x => x.ref)), p = S0.reduce((z, x) => z * x.c, 1); return q == null ? null : { S: S0, q, p, r: q / p }; };
    const put = (k, T) => { for (const c of T) { const e = out[k] || (out[k] = [0, 0, 0, 0, 0, 0, 0, 0]); [1, c.S.every(x => x.hit) ? 1 : 0, c.q, c.p, c.S.reduce((z, x) => z + x.hit, 0) / c.S.length, 1, c.S.reduce((z, x) => z + x.c, 0) / c.S.length, 1].forEach((v, z) => { e[z] += v; }); } }; let Q = [];
    for (let i = 0; i < L6.length; i++) for (let j = i + 1; j < L6.length; j++) if (apart([L6[i]], L6[j])) { const c = J([L6[i], L6[j]]); if (c) Q.push(c); }
    for (const n of [2, 3, 4]) { Q.sort((x, y) => y.r - x.r); Q = Q.slice(0, 15); put(`best|${n} legs|`, Q); if (n === 4) break; const seen = new Set(), U = []; for (const c of Q) for (const x of L6) { if (c.S.includes(x) || !apart(c.S, x)) continue; const S1 = [...c.S, x], id = S1.map(y => y.ref).sort().join(); if (seen.has(id)) continue; seen.add(id); const d = J(S1); if (d) U.push(d); } Q = U; }
    for (const k in out) out[k] = out[k].map(v => +v.toFixed(4)); return out;
  }

  if (REC) runRec(); else runBackfill();
  finish(out);

  function runBackfill() {
    const sport = A.sport, wantPb = !('noprops' in A && 'noteam' in A) || 'parts' in A; out.eps = epsOf(sport);
    for (const id of L) {
      let R; try { R = recon.statesOf(sport, id, { step: out.step, ...(wantPb ? { pb: true } : {}) }); } catch (e) { skip(`recon crash: ${String(e.message).slice(0, 60)}`); continue; }
      if (!R.ok) { skip(R.shut ? 'shut (held.js)' : R.reason.replace(/\d+-\d+/g, 'N-N')); continue; }
      if (wantPb && !R.states.some(s => Array.isArray(s.pb) && s.pb.length)) miss('games whose states carry no player lines (pb)');
      const st = R.static, F = sport === 'soccer' ? R.final.reg : R.final, Sx = tryIt('final box', () => rdGz(path.join(BF, 'games', sport, `${id}.stats.json.gz`)));
      if (!Sx) miss('no final box');
      const states = R.squad ? R.states.map(s => (Array.isArray(s.tb) ? { ...s, tb: s.tb.map(t => ({ ...t, ...(R.squad[String(t.teamId)] || {}) })) } : s)) : R.states; // (soccer's line-ups and benches, known at kick-off: a substitute is priced as one, as the panel does)
      const row = oneGame(sport, id, st, states, { a: F.a, h: F.h, T: F.a + F.h, M: F.h - F.a, so: R.final.so || null }, Sx && Sx.playerBoxScores, Sx && (Sx.gameBoxScore || {}).teamBoxScores, { clock: R.clock }, Sx && (Sx.gameBoxScore || {}).periods);
      if ('series' in A && row.prior) row.series = tryIt('series', () => seriesOf(sport, id, st, row));
      out.games.push(row);
    }
  }

  function runRec() {
    const recM = require('./rec'), finals = new Map(recM.recGames(REC).map(g => [`${g.sport}_${g.id}`, g]));
    const KICK = { nba: [1, '1st', 12], wnba: [1, '1st', 10], ncaam: [1, '1st', 20], ncaaw: [1, '1st', 10], nhl: [1, '1st', 20], nfl: [1, '1st', 15], ncaaf: [1, '1st', 15], soccer: [1, 'H1', 0] };
    for (const k of L) {
      const fg = finals.get(k), sport = fg.sport, id = fg.id; out.eps[sport] = out.eps[sport] || epsOf(sport);
      if (!fg.final) { skip('not final yet'); out.games.push({ key: k, sport, pending: true }); continue; }
      let RS = null; try { RS = recM.recStates(REC, sport, id); } catch (e) { skip(`recStates crash: ${String(e.message).slice(0, 60)}`); continue; }
      if (!RS || !RS.length) { skip('no recorded round in play'); continue; }
      const g0 = RS[0].game, st = { ...g0, status: 'scheduled' }, F = fg.final, Fg = F.g || F.game || {}, sc = (s, x) => +(F[s] ?? Fg[x]);
      let fa = sc('a', 'awayTeamScore'), fh = sc('h', 'homeTeamScore');
      if (!Number.isFinite(fa) || !Number.isFinite(fh)) { skip('no final score in the recording'); continue; }
      if (sport === 'soccer' && Array.isArray(F.rows)) { const reg = F.rows.filter(r => /^(1st|2nd|h1|h2|1|2)$/i.test(String(r.label ?? r.sequence))); if (reg.length === 2) { fa = reg.reduce((x, r) => x + (+r.awayTeamScore || 0), 0); fh = reg.reduce((x, r) => x + (+r.homeTeamScore || 0), 0); } } // (the 90 minutes, as the backfill's truth)
      const [per, pn, m] = KICK[sport], kick = { at: Date.parse(g0.dateTime) || msOf(RS[0].at), kick: 1, f: 0, g: { status: 'inprogress', isClosed: false, period: per, periodName: pn, timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, clockDecimal: null, possessionTeamId: null, additionalInfo: null, scorers: null, context: null }, tb: null, per: null, pb: [] };
      const said = s => JSON.stringify([s.game.period, s.game.timeRemainingMinutes, s.game.timeRemainingSeconds, s.game.awayTeamScore, s.game.homeTeamScore, s.boxRound ?? s.boxAt]), RN = RS.filter((s, i) => !fin(s.game) && !(i && said(s) === said(RS[i - 1]))); // (a round whose clock, score and box are the last one's says nothing new — an intermission read a dozen times over: one moment, not a dozen)
      const states = [kick, ...RN.map(s => ({ at: msOf(s.at), boxAt: s.boxAt ?? null, kind: 'rec', round: s.round, g: s.game, tb: s.tb, per: s.rows, pb: s.pb || [] }))];
      for (const s of states) if (s.f == null) s.f = tryIt('fracLeftRaw', () => ((+s.g.period || 1) > REG_P[sport] ? 1 : +(1 - S.fracLeftRaw({ ...st, ...s.g }, sport)).toFixed(5)));
      out.games.push(oneGame(sport, id, st, states, { a: fa, h: fh, T: fa + fh, M: fh - fa }, F.pb || null, F.tb || null, { rec: path.basename(REC) }, F.rows || null));
    }
  }

  // ---- (--series, the backfill only) the tiles' raw heads on a fine grid (default 15 s of game clock, and every score), each state set at
  //      Real's real time by the plays' realCreatedAt (monotone from the end): what settled.js replays the Settled headline over
  function seriesOf(sport, id, st, row) {
    const R0 = require('./recon'), R = R0.statesOf(sport, id, { step: +A.series || 15, noCache: true, ...(sport === 'soccer' ? { pb: true } : {}) }); if (!R.ok) return null; // (soccer: its line-ups with it)
    const TM = (rdGz(path.join(BF, 'games', sport, `${id}.feed.json.gz`)).plays || []).filter(p => p && !p.deletedAt && p.period != null).map(p => ({ per: +p.period, e: R0.elapsedOf(sport, p), t: Date.parse(p.realCreatedAt) || null, seq: +p.sequence || 0, sc: [+p.awayTeamScore, +p.homeTeamScore] })).filter(p => p.e != null && p.t);
    TM.sort((x, y) => x.per - y.per || x.e - y.e || x.seq - y.seq); for (let i = TM.length - 2; i >= 0; i--) if (TM[i].t > TM[i + 1].t) TM[i].t = TM[i + 1].t;
    const useMap = TM.length > 20 && R.realOk && R.clock === 'real';
    let j = 0; const tOf = s => {
      if (!useMap) return atOf(s);
      while (j < TM.length && (TM[j].per < s.g.period || (TM[j].per === s.g.period && TM[j].e < s.e))) j++;
      let k = j; const at = []; while (k < TM.length && TM[k].per === s.g.period && TM[k].e === s.e) { at.push(TM[k]); k++; }
      if (at.length) { if (s.kind === 'score') { const h = at.find(p => p.sc[0] === s.sc[0] && p.sc[1] === s.sc[1]); if (h) return h.t; } return s.kind === 'score' ? at[at.length - 1].t : at[0].t; }
      const prev = j > 0 ? TM[j - 1] : null, next = j < TM.length ? TM[j] : null;
      if (prev && next && prev.per === next.per) return prev.t + (next.t - prev.t) * (s.e - prev.e) / Math.max(1e-9, next.e - prev.e);
      if (prev && next) return prev.per === s.g.period ? prev.t + (s.e - prev.e) * 1000 * 2.5 : next.t - (next.e - s.e) * 1000 * 2.5;
      return (prev || next).t;
    };
    const kA = (st.awayTeam && st.awayTeam.key) || 'AWY', kH = (st.homeTeam && st.homeTeam.key) || 'HOM', names = { a: [kA, (st.awayTeam && st.awayTeam.name) || kA], h: [kH, (st.homeTeam && st.homeTeam.name) || kH] };
    const rec = mkRec(row, { sport, startMs: Date.parse(st.dateTime), names, kA, kH }, null);
    const far = Math.floor(2 * (row.prior.a + row.prior.h) + 20) + 0.5, mk = (market, pick, team) => ({ market, pick, team, counts: 'score', confidence: 50, reason: '' });
    const totRow = mk('Total', `Under ${far}`, 'game'), sprRow = mk('Spread', `${kH} +${far}`, kH), uRow = mk('Total', `Under ${row.L}`, 'game');
    const kp = n => (Number.isFinite(+(n && n.kp)) ? +n.kp : 0), r4 = v => Math.round(v * 1e4) / 1e4, fnum = v => (v != null && Number.isFinite(+v) ? +v : null), o = [], ch = []; let lastT = -Infinity; newTab();
    const ladder = ladderOf(sport, rec, kA, kH, mk), REALNOW = Date.now;
    for (const s of R.states) {
      const G = { ...st, ...s.g }; if (!(S.isLive(G) && !fin(s.g))) continue;
      let at = tOf(s); if (!(at >= lastT)) at = lastT; lastT = at;
      setCur(sport, id, G, { ...s, boxAt: null }, at, rec); nhlNote(sport, s, G, kA, kH);
      const [t, m, u] = [totRow, sprRow, uRow].map(x => tryIt('series', () => S.trackPick(x, false, rec, G, s.pb || [], {}))), tn = t && t.nums, mn = m && m.nums && m.nums.kind === 'margin' ? m.nums : null;
      if (!tn || !Number.isFinite(+tn.have) || !Number.isFinite(+tn.more)) continue;
      if (A.tape != null) { Date.now = () => at; try { ch.push([at, +s.e.toFixed(1), +G.period, s.sc[0], s.sc[1], ...ladder(G, s, +tn.have + +tn.more, mn ? +mn.have + +mn.more : null), fnum(tn.secs)]); } finally { Date.now = REALNOW; } }
      o.push([at, s.e, +G.period, fnum(tn.secs), s.kind === 'score' ? 1 : s.kind === 'start' ? 2 : 0, s.sc[0], s.sc[1], r4(+tn.have + kp(tn)), r4(+tn.more - kp(tn)), tn.ticks ? 1 : 0, fnum(tn.secs), mn ? r4(+mn.have + kp(mn)) : null, mn ? r4(+mn.more - kp(mn)) : null, mn && mn.ticks ? 1 : 0, mn ? fnum(mn.secs) : null, u && Number.isFinite(u.p) ? +u.p.toFixed(2) : null, s.x && s.x.reds ? s.x.reds[0] + s.x.reds[1] : 0]);
    }
    return { step: +A.series || 15, tsrc: useMap ? 'plays' : R.realOk ? 'recon' : 'scaled', st: o, ...(A.tape != null ? { ch } : {}) };
  }
  /** (--tape) Our chance for a ladder of lines round the projected total and margin at one moment → [the total, the margin, [line, P(under), …],
   *  [home margin past, P, …], the total's likely range, the margin's, the home side's chance to win, (soccer) the away side's]. */
  function ladderOf(sport, rec, kA, kH, mk) {
    const fb = /^(?:nfl|ncaaf)$/.test(sport), big = fb || /^(?:nba|wnba|ncaam|ncaaw)$/.test(sport), K = fb ? 16 : 7, sg = x => (x > 0 ? `-${x}` : `+${-x}`);
    return (G, s, T, M) => {
      const ask = (mkt, pick, team) => S.trackPick(mk(mkt, pick, team), false, rec, G, s.pb || [], {}), P = (...a) => { const x = ask(...a); return x && !x.done && Number.isFinite(x.p) ? +x.p.toFixed(4) : null; }, band = x => { const b = S.numsBand ? S.numsBand(x) : null; return Array.isArray(b) ? [b[0], b[1]] : null; };
      const step = b => { const sd = big ? Math.max(1, b ? (b[1] - b[0]) / 2.56 : 6) : 1; return big ? Math.max(1, Math.round(sd / (fb ? 5 : 2))) : 1; }, now = s.sc[0] + s.sc[1], tl = [], ml = [];
      const e = Math.floor(T) + 0.5, bt = band(ask('Total', `Under ${e}`, 'game')), d = step(bt); for (let k = big ? -K : -8; k <= (big ? K : 9); k++) { const L = e + k * d; if (L < now) continue; const p = P('Total', `Under ${L}`, 'game'); if (p != null) tl.push(L, p); }
      let bm = null; if (M != null) { const e2 = Math.floor(M) + 0.5; bm = band(ask('Spread', `${kH} ${sg(e2)}`, kH)); const d2 = step(bm); for (let k = big ? -K : -4; k <= (big ? K : 4); k++) { const x = e2 + k * d2, p = P('Spread', `${kH} ${sg(x)}`, kH); if (p != null) ml.push(x, p); } }
      const soc = sport === 'soccer'; return [+T.toFixed(2), M == null ? null : +M.toFixed(2), tl, ml, bt, bm, P(soc ? 'Match Result' : 'Moneyline', kH, kH), soc ? P('Match Result', kA, kA) : null];
    };
  }
}
