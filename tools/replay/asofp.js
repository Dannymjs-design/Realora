// Priors without a reading (1.70.13, part TA): what a player and a side do in a game on average, from Real's final boxes of EARLIER games only.
//   const { priorFor } = require('./asofp'); const P = priorFor('nba', gameId | { id, at, a, h, s }, { bf, boxes });
//   P = { players: { [playerId]: { n, of, teamId, name, pos, min, st?, per: { <Real's column label>: a game }, sd: { … }, thin } },
//         teams: { [teamId]: { n, per, sd, thin } }, src: { games: { [teamId]: [game ids] }, league, newest } }
// WHICH GAMES. asof.js's rows of each side this season — its leak rule: a real start strictly before this game's start, or (a date alone) an
//   Eastern day before its day; pre-season, off-season and all-star games out; never the game itself. A row counts when its final box
//   (`games/<sport>/<id>.stats.json.gz`) is on disk — in `bf` (default WORK/bf, or BF), else in the first of `boxes` that has it. The fresh
//   holdout's earlier boxes are in the older backfill: seed.js copies them into its folder (nothing to pass then), or say where they are —
//   priorFor(sport, game, { bf: <fresh>, boxes: [<fresh>, <the older one>] }).
// A PLAYER is in it with one box of the side he played in (basketball: minutes; the NHL: ice time; soccer: minutes on the pitch; football, whose
//   box has no minutes: a row). n = how many, of = the side's boxes on disk, min = his mean minutes in them (null in football), st = the share
//   of them he started (the NBA and the WNBA: Real marks starters only there). thin: under THIN (5) boxes — report those apart. A player who
//   has moved is in it with each side he played for (by this game's two sides); who plays tonight is not said here.
// per. Real's own label → its mean a game he played. A made / tried column ("7/15") is two: the made under the label (`3fg`), the tries under
//   the userscript's own notation (`3fg#2`) — a goalie's `sv/s` the saves, `sv/s#2` the shots. Ice time ("14:12") in minutes. Percentages,
//   averages, ratings and +/- are no counts: left out. A light shrink for small n: k games (K, by sport — fitted on TUNE) of his own mean
//   minutes at his position's rate a minute in the league's boxes so far (football: his position's mean a game):
//   per = (Σ x + k · min · rate) / (n + k). `raw: true` in opts: no shrink. A side's per is its mean a game, shrunk the same way (KT) toward the league's.
// sd. The spread of one game around `per`: his own games' variance (n − 1 of them), pulled (KS games) toward the league's for his number —
//   φ × per + ψ × per², its label's own line over the league's players; a side's: the league's sides' own, pooled within a side —, and
//   widened by the mean's own uncertainty (1 + 1 / (n + k)).
// THE LEAGUE'S numbers (rates, φ, ψ, a side's league mean) come from the boxes of every game on disk that began at least 6 hours before this
//   start (a game still in play then is no final). No number of the game itself, ever: check_leak.js proves both.
// The WNBA's team rebounds are its players' sum in every box: Real's team box counted team rebounds too until Aug 9 2026 and not since.
// Used by run3.js (the stand-in reading of the props' and the team stats' measurement). CLI: node asofp.js <sport> <gameId>
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { asOf } = require('./asof'), { bf: bf0 } = require('./work');
const rdGz = f => { try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8')); } catch { return null; } };
const HOOPS = new Set(['nba', 'wnba', 'ncaam', 'ncaaw']), FOOT = new Set(['nfl', 'ncaaf']);
const THIN = 5, KS = 4, H6 = 6 * 3600000;
const K = { nba: 2, wnba: 2, ncaam: 2, ncaaw: 2, nhl: 3, nfl: 1, ncaaf: 1, soccer: 2 }; // (games; fitted on TUNE — RECON.md "The as-of priors")
const KT = { nba: 6, wnba: 6, ncaam: 3, ncaaw: 2, nhl: 8, nfl: 8, ncaaf: 6, soccer: 2 };
const NO_COUNT = new Set(['+/-', 'rtg', 'eff', 'pavg', 'ruavg', 'reavg', 'avg', 'min', 'pp/s', 'sh/s']);
/** A row's columns as numbers: { label: made, 'label#2': tries, … } — counts only. */
function valsOf(statValues) {
  const o = {};
  for (const v of statValues || []) {
    if (!v || !v.label || /%$/.test(v.label) && !/^fg%$|^xp%$/.test(v.label) || NO_COUNT.has(v.label)) continue;
    const x = v.value; let m;
    if (typeof x === 'number') { if (!/%$/.test(v.label) && Number.isFinite(x)) o[v.label] = x; }
    else if (typeof x === 'string') {
      if ((m = /^(-?\d+)\/(-?\d+)$/.exec(x))) { o[v.label] = +m[1]; o[`${v.label}#2`] = +m[2]; } // (a kicker's fg% / xp% are made / tried)
      else if ((m = /^(\d+):(\d{2})$/.exec(x))) o[v.label] = +m[1] + +m[2] / 60;
      else if (!/%$/.test(v.label) && /^-?\d*\.?\d+$/.test(x)) o[v.label] = +x;
    }
  }
  return o;
}
const minOrd = m => { const x = /^(\d+)/.exec(String(m ?? '')); return x ? +x[1] : null; };
/** One final box → { teams: { tid: vals }, rows: [{ pid, tid, name, pos, min, st, v }] } — the players who played. */
function slimBox(S, sport) {
  const T = (S && S.gameBoxScore && S.gameBoxScore.teamBoxScores) || [], P = (S && S.playerBoxScores) || []; if (!P.length || !T.length) return null;
  const teams = {}, rows = [];
  for (const t of T) teams[String(t.teamId)] = valsOf(t.statValues);
  const flat = sport === 'soccer' && P.every(r => (+r.minutes || 0) <= 1), pit = new Map(); // (a soccer final Real hasn't post-processed says 1 minute for everyone: from the line-ups and the substitutions then)
  if (flat) for (const t of T) { const sm = t.subMinutes || {}; for (const x of Object.values(t.lineup || {})) if (x && x.id != null) pit.set(String(x.id), minOrd(sm[x.id] && sm[x.id].subOffMinute) ?? 90); for (const b of t.bench || []) { const on = b && minOrd(b.subOnMinute ?? (sm[b.id] && sm[b.id].subOnMinute)); if (on != null) pit.set(String(b.id), Math.max(1, 90 - on)); } }
  for (const r of P) {
    if (!r || r.playerId == null || r.didNotPlay === true) continue;
    const pos = String(r.position || ''), p = r.player || {}, v = valsOf(r.statValues);
    let min = null;
    if (FOOT.has(sport)) { if (!Object.keys(v).length || pos === 'OL' || pos === 'LS') continue; }
    else { min = sport === 'nhl' && v.toi != null ? v.toi : flat ? pit.get(String(r.playerId)) ?? 0 : (+r.minutes || 0) + (+r.seconds || 0) / 60; if (!(min > 0)) continue; }
    rows.push({ pid: String(r.playerId), tid: String(r.teamId), name: [p.firstName, p.lastName].filter(Boolean).join(' ') || p.displayName || '', pos, min, st: r.started === 1 || r.started === true ? 1 : 0, v });
  }
  if (HOOPS.has(sport)) for (const l of ['pot', 'pip', 'fbp', 'scp']) if (Object.values(teams).every(t => !t[l])) for (const t of Object.values(teams)) delete t[l]; // (Real's college boxes send these as 0 for both sides: unread, as the script's teamNil)
  if (sport === 'wnba') for (const t of Object.keys(teams)) teams[t].reb = rows.filter(r => r.tid === t).reduce((a, r) => a + (r.v.reb || 0), 0);
  return { teams, rows };
}
const group = (sport, pos) => (HOOPS.has(sport) ? (pos || 'G')[0] : sport === 'nhl' ? (pos === 'G' ? 'G' : pos === 'D' ? 'D' : 'F') : sport === 'soccer' ? (pos || 'M')[0] : pos || '?');
// ---- the boxes on disk, slimmed once a process: by folder and sport
const boxMemo = new Map();
const boxOf = (dir, sport, id) => { const k = `${dir}|${sport}|${id}`; if (!boxMemo.has(k)) { const f = path.join(dir, 'games', sport, `${id}.stats.json.gz`); boxMemo.set(k, fs.existsSync(f) ? slimBox(rdGz(f), sport) : null); } return boxMemo.get(k); };
const findBox = (dirs, sport, id) => { for (const d of dirs) { const b = boxOf(d, sport, id); if (b) return b; } return null; };
// ---- the league as of a moment: running sums over every box on disk, in order of start
const addTo = (o, k, x) => { o[k] = (o[k] || 0) + x; };
const leagueMemo = new Map();
/** Every finished game the folders name — `_chosen.json`, and `_earlier.json` where seed.js brought an older backfill's boxes along — by start: [{ id, at }]. */
function gamesOf(dirs, sport) { const m = new Map(); for (const d of dirs) for (const fn of ['_chosen.json', '_earlier.json']) { let C = []; try { C = JSON.parse(fs.readFileSync(path.join(d, 'games', sport, fn), 'utf8')); } catch { /* none */ } for (const g of C) if (g && g.id != null && !/pre-?season|off-?season|all-?star/i.test(String(g.st || '')) && !m.has(String(g.id)) && Number.isFinite(Date.parse(g.at))) m.set(String(g.id), { id: g.id, at: Date.parse(g.at) }); } return [...m.values()].sort((x, y) => x.at - y.at || String(x.id).localeCompare(String(y.id))); }
const newLeague = () => ({ g: {}, t: { n: {}, s: {} }, tm: new Map(), pl: new Map(), used: 0, newest: null });
function eat(L, B, sport, at) {
  for (const r of B.rows) {
    const g = L.g[group(sport, r.pos)] ||= { n: 0, min: 0, s: {} }; g.n++; g.min += r.min || 0; for (const [l, x] of Object.entries(r.v)) addTo(g.s, l, x);
    let p = L.pl.get(r.pid); if (!p) { p = { n: 0, s: {}, q: {} }; L.pl.set(r.pid, p); } p.n++; for (const [l, x] of Object.entries(r.v)) { addTo(p.s, l, x); addTo(p.q, l, x * x); }
  }
  for (const [t, v] of Object.entries(B.teams)) { let q = L.tm.get(t); if (!q) { q = { n: {}, s: {}, q: {} }; L.tm.set(t, q); } for (const [l, x] of Object.entries(v)) { addTo(L.t.s, l, x); addTo(L.t.n, l, 1); addTo(q.n, l, 1); addTo(q.s, l, x); addTo(q.q, l, x * x); } }
  L.used++; L.newest = at;
}
/** φ and ψ of a label: a player's variance ≈ φ·mean + ψ·mean², least squares over the players with 5+ boxes (weights n − 1) — early in a
 *  season, with under 30 of them, over those with 2+. */
function dispersion(L) {
  if (L.disp && L.dispAt === L.used) return L.disp;
  let five = 0; for (const p of L.pl.values()) if (p.n >= THIN) five++; const from = five >= 30 ? THIN : 2;
  const A = {}; for (const p of L.pl.values()) if (p.n >= from) for (const [l, s] of Object.entries(p.s)) { const m = s / p.n; if (!(m > 0)) continue; const v = Math.max(0, (p.q[l] - p.n * m * m) / (p.n - 1)), w = (p.n - 1) / (m * m), a = A[l] ||= [0, 0, 0, 0, 0]; a[0] += w * m * m; a[1] += w * m * m * m; a[2] += w * m * m * m * m; a[3] += w * v * m; a[4] += w * v * m * m; }
  const o = {}; for (const [l, [xx, xz, zz, xy, zy]] of Object.entries(A)) { const det = xx * zz - xz * xz; let f = det > 1e-9 * xx * zz ? (xy * zz - zy * xz) / det : xy / xx, s = det > 1e-9 * xx * zz ? (zy * xx - xy * xz) / det : 0; if (s < 0) { s = 0; f = xy / xx; } if (f < 0) { f = 0; s = zy / zz; } o[l] = [f, s]; }
  L.disp = o; L.dispAt = L.used; return o;
}
/** A side's label's variance from game to game, pooled over the league's sides with 2+ boxes (within a side — never between them). */
function sideVar(L) {
  if (L.sv && L.svAt === L.used) return L.sv;
  const A = {}; for (const t of L.tm.values()) for (const [l, n] of Object.entries(t.n)) if (n > 1) { const a = A[l] ||= [0, 0]; a[0] += Math.max(0, t.q[l] - t.s[l] * t.s[l] / n); a[1] += n - 1; }
  const o = {}; for (const [l, [q, n]] of Object.entries(A)) if (n >= 10) o[l] = q / n;
  L.sv = o; L.svAt = L.used; return o;
}
/** The league over every box that began 6 h or more before `start` (`tamper`: a test's own change of a box, never memoised). */
function leagueAt(dirs, sport, start, tamper) {
  const lim = start - H6;
  if (tamper) { const L = newLeague(); for (const g of gamesOf(dirs, sport)) { if (g.at > lim) break; const B = tamper(g, findBox(dirs, sport, g.id)); if (B) eat(L, B, sport, g.at); } return L; }
  const k = `${dirs.join('|')}|${sport}`; let M = leagueMemo.get(k); if (!M || M.lim > lim) { M = { list: M ? M.list : gamesOf(dirs, sport), i: 0, L: newLeague(), lim }; leagueMemo.set(k, M); } // (asked in order of start, each box is added once; an earlier start begins again)
  M.lim = lim; while (M.i < M.list.length && M.list[M.i].at <= lim) { const g = M.list[M.i++], B = findBox(dirs, sport, g.id); if (B) eat(M.L, B, sport, g.at); }
  return M.L;
}
const r4 = x => +x.toFixed(4);
/** The mean and the spread of a list of games' numbers, shrunk: k games at `base`, the variance pulled toward the league's (KS games) — a
 *  player's φ·m + ψ·m² ([φ, ψ]), a side's pooled one (a number). */
function meanSd(xs, k, base, disp) {
  const n = xs.length, s = xs.reduce((a, x) => a + x, 0), b = base != null && Number.isFinite(base) ? base : null, per = b == null ? s / n : (s + k * b) / (n + k);
  const m = s / n, own = xs.reduce((a, x) => a + (x - m) * (x - m), 0), lg = typeof disp === 'number' ? disp : Math.max(0, (disp ? disp[0] : 1) * per + (disp ? disp[1] : 0.5) * per * per); // (no line for the label yet — the first days of a season: wide)
  const v = Math.max(0.25 * per, (own + KS * lg) / (n - 1 + KS)); // (never a spread of nothing: a count is a quarter of a Poisson's variance at the least)
  return [per, Math.sqrt(v * (1 + 1 / (n + (b == null ? 0 : k))))];
}
function normGame(sport, game, A) {
  if (game == null) return null;
  if (typeof game !== 'object') return A.game(game);
  const at = game.at != null ? (typeof game.at === 'number' ? game.at : Date.parse(game.at)) : Date.parse(game.dateTime), a = game.a ?? game.awayTeamId, h = game.h ?? game.homeTeamId, s = game.s ?? game.season;
  if (Number.isFinite(at) && a != null && h != null && s != null) return { id: game.id, at, a, h, s };
  return game.id != null ? A.game(game.id) : null;
}
/** The priors of a game's two sides and their players (see the header), or null when the game isn't known. */
function priorFor(sport, game, opts = {}) {
  const dir = opts.bf ? path.resolve(opts.bf) : bf0(), dirs = [...new Set((opts.boxes || [dir]).map(d => path.resolve(d)))], A = asOf(sport, { bf: dir }), G = normGame(sport, game, A);
  if (!G || !Number.isFinite(G.at)) return null;
  const T = opts._tamper, k = opts.raw ? 0 : opts.k ?? K[sport] ?? 2, kt = opts.raw ? 0 : opts.kt ?? KT[sport] ?? 3, L = leagueAt(dirs, sport, G.at, T), D = dispersion(L), SVr = sideVar(L);
  const out = { players: {}, teams: {}, src: { games: {}, league: L.used, newest: L.newest } };
  for (const tid of [G.a, G.h]) {
    const rows = A.rows(tid, G, { prev: false }).filter(r => !/pre-?season|off-?season|all-?star/i.test(String(r.st || ''))), used = [], tv = [], P = new Map();
    for (const r of rows) {
      let B = findBox(dirs, sport, r.gameId); if (T) B = T({ id: r.gameId, at: r.at, date: r.date }, B); if (!B || !B.teams[String(tid)]) continue;
      used.push(r.gameId); tv.push(B.teams[String(tid)]);
      for (const x of B.rows) if (x.tid === String(tid)) { let p = P.get(x.pid); if (!p) { p = { xs: [], name: x.name, pos: x.pos }; P.set(x.pid, p); } p.xs.push(x); p.name = x.name || p.name; p.pos = x.pos || p.pos; }
    }
    out.src.games[String(tid)] = used;
    const n = used.length;
    if (n) {
      const labs = new Set(tv.flatMap(v => Object.keys(v))), per = {}, sd = {};
      for (const l of labs) { const xs = tv.filter(v => v[l] != null).map(v => v[l]); if (!xs.length) continue; const tn = L.t.n[l] || 0, [m, s] = meanSd(xs, kt, tn ? L.t.s[l] / tn : null, SVr[l]); per[l] = r4(m); sd[l] = r4(s); }
      out.teams[String(tid)] = { n, per, sd, thin: n < THIN };
    }
    for (const [pid, p] of P) {
      const m = p.xs.length, g = L.g[group(sport, p.pos)], labs = new Set(p.xs.flatMap(x => Object.keys(x.v))), per = {}, sd = {};
      const min = p.xs[0].min == null ? null : p.xs.reduce((a, x) => a + x.min, 0) / m;
      for (const l of labs) {
        const xs = p.xs.filter(x => x.v[l] != null).map(x => x.v[l]); if (!xs.length) continue;
        const base = g ? (min != null ? (g.min > 0 ? min * (g.s[l] || 0) / g.min : null) : g.n ? (g.s[l] || 0) / g.n : null) : null, [x, s] = meanSd(xs, k, base, D[l]); per[l] = r4(x); sd[l] = r4(s);
      }
      const row = { n: m, of: n, teamId: tid, name: p.name, pos: p.pos, min: min == null ? null : r4(min), per, sd, thin: m < THIN };
      if (sport === 'nba' || sport === 'wnba') row.st = r4(p.xs.reduce((a, x) => a + x.st, 0) / m);
      if (!out.players[pid] || out.players[pid].n < m) out.players[pid] = row; // (a player who changed sides between the two: the side he has more boxes with)
    }
  }
  return out;
}
module.exports = { priorFor, slimBox, valsOf, gamesOf, findBox, THIN, K, KT };
if (require.main === module) {
  const [sport, id] = process.argv.slice(2), P = priorFor(sport, id); if (!P) { console.log('no such game'); process.exit(1); }
  for (const [t, x] of Object.entries(P.teams)) console.log(`side ${t}: ${x.n} earlier boxes${x.thin ? ' (thin)' : ''} — ${Object.entries(x.per).map(([l, v]) => `${l} ${v.toFixed(1)}±${x.sd[l].toFixed(1)}`).join(' ')}`);
  for (const p of Object.values(P.players).sort((x, y) => String(x.teamId).localeCompare(String(y.teamId)) || (y.min || 0) - (x.min || 0))) console.log(`${p.teamId} ${p.name.padEnd(24)} ${p.pos.padEnd(3)} n ${p.n}/${p.of}${p.thin ? ' thin' : ''} min ${p.min == null ? '—' : p.min.toFixed(1)} — ${Object.entries(p.per).map(([l, v]) => `${l} ${v.toFixed(1)}`).join(' ')}`);
}
