#!/usr/bin/env node
// The combos' links, measured (the remaster, R-065): what two numbers of one game have to do with each other, as last season's public box
// scores have it — a player's with his side's score, a team-mate's, an opponent's, a side's own counts — and the simulation giving it back.
// The measured figures stand here on their own (offline, once): a change to SGP_PRIOR needs them changed with it.
//   node tests/sgp_links_unit.js        (RP_FILE=<another copy>: the script before it fails most of these)
'use strict';
const { load, check, done } = require('./_script'), fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const NAMES = ['sgpPrep', 'sgpSim', 'sgpVar', 'sgpLeg', 'sgpPlayers', 'sgpJoint', 'SGP_PRIOR', 'SGP_N', 'SGP_MV', 'cur', 'normInv', ...['sgpWeb', 'sgpKin', 'sgpPri', 'SGP_SAVES'].filter(n => new RegExp(`(?:const|function) ${n}\\b`).test(SRC))];
const S = load(NAMES, { settings: { learn: false } }, { file: FILE }), N = S.SGP_N, near = (a, b, t) => Number.isFinite(a) && Math.abs(a - b) <= t, r2 = v => (Number.isFinite(v) ? +v.toFixed(3) : v);

// ── a plain game of each sport: the regulars a book lists, their usual numbers
const T = {
  nba: { pts: [114, 114], pl: [[26, 8, 7, 2.8, 36], [22, 6, 4, 2.4, 34], [18, 5, 5, 2, 33], [14, 7, 2, 1.6, 30], [11, 4, 3, 1.8, 28], [9, 4, 2.6, 1.4, 22]].map((x, i) => [`P${'abcdef'[i]}`, { pts: [x[0], 7], reb: [x[1], 2.8], ast: [x[2], 2.2], '3fg': [x[3], 1.5], min: [x[4], 5] }]), mk: { pts: 'Points', reb: 'Rebounds', ast: 'Assists', '3fg': 'Threes' }, ts: { Rebounds: 44, Threes: 13 } },
  nfl: { pts: [23, 22], pl: [['Qb', { pyds: [235, 65], ptd: [1.6, 1.1] }], ['Rb', { car: [14, 4.5], ruyds: [62, 28], td: [0.55, 0.7] }], ['Wa', { rec: [5.6, 2.3], reyds: [72, 33], td: [0.45, 0.6] }], ['Wb', { rec: [4.2, 2], reyds: [50, 28], td: [0.33, 0.55] }]], mk: { pyds: 'Passing Yards', ptd: 'Passing Touchdowns', car: 'Rushing Attempts', ruyds: 'Rushing Yards', rec: 'Receptions', reyds: 'Receiving Yards', td: 'Anytime Touchdown' }, ts: { 'Total Yards': 335 } },
  nhl: { pts: [3, 3.1], pl: [['Fa', [3.6, 0.42, 0.6]], ['Fb', [2.9, 0.34, 0.5]], ['Fc', [2.4, 0.28, 0.4]], ['Fd', [2, 0.2, 0.35]]].map(([n, x]) => [n, { sog: [x[0], 1.8], goal: [x[1], 0.6], ast: [x[2], 0.7], pts: [x[1] + x[2], 0.9] }]).concat([['Go', { 'sv/s': [26, 6] }]]), mk: { sog: 'Shots on Goal', goal: 'Goals', ast: 'Assists', pts: 'Points', 'sv/s': 'Saves' }, ts: {} },
  soccer: { pts: [1.3, 1.5], pl: [['Fw', { chance: [3.1, 1.7], sot: [1.25, 1.1], goal: [0.45, 0.65] }], ['Wi', { chance: [2.2, 1.5], sot: [0.85, 0.9], goal: [0.28, 0.5] }], ['Mi', { chance: [1.4, 1.2], sot: [0.5, 0.7], goal: [0.15, 0.38] }]], mk: { chance: 'Shots', sot: 'Shots on Target', goal: 'Goals' }, ts: { Shots: 13, Corners: 5 } },
};
T.ncaam = { ...T.nba, pts: [74, 74] };
function game(sp, o = {}) {
  const x = T[sp], names = { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, proj = [], props = [];
  for (const side of ['AWY', 'HOM']) for (const [p, st] of (o.pl || x.pl)) {
    const player = `${side === 'AWY' ? 'Al' : 'Hu'} ${p}son${side.toLowerCase()}`, rng = v => ({ low: Math.max(0, v[0] - 1.2816 * v[1]), high: v[0] + 1.2816 * v[1] });
    proj.push({ player, team: side, stats: Object.entries(st).map(([stat, v]) => ({ stat, value: String(v[0]), low: String(rng(v).low), high: String(rng(v).high) })) });
    for (const [l, v] of Object.entries(st)) if (x.mk[l]) props.push({ player, team: side, market: x.mk[l], line: String(Math.max(0.5, Math.round(v[0]) - 0.5)), pick: 'over', projection: v[0], range_low: rng(v).low, range_high: rng(v).high, confidence: 60, reason: 'r', against: 'a' });
  }
  const pred = { projected_points: { away: x.pts[0], home: x.pts[1] }, period_points: [], team_stats: ['AWY', 'HOM'].flatMap(team => Object.entries(x.ts).map(([stat, value]) => ({ stat, team, value }))), winner: { team: 'HOM', win_probability: 52 }, team_picks: [], player_props: props, player_projections: proj };
  const g = { id: 7, sport: sp, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true }, rec = { sport: sp, pred, frac: 1, fracRaw: 1, names, live: null, label: 'AWY @ HOM', at: 1.7e12 };
  const prep = S.sgpPrep(rec, { recNow: rec, gameNow: g, data: { label: rec.label }, liveG: false }); prep.seed = o.seed || 777; if (o.kappa != null) prep.kappa = o.kappa;
  return { rec, prep, sim: S.sgpSim(rec, prep), names: proj.map(p => p.player.toLowerCase()) };
}
// numbers that tie share one place, as they were measured
let NI = null; const ni = () => NI || (NI = Float64Array.from({ length: N }, (_, i) => S.normInv((i + 0.5) / N)));
function places(x) {
  if (!x) return null; const v = x.v, o = Uint32Array.from({ length: N }, (_, i) => i).sort((a, b) => v[a] - v[b] || a - b), z = new Float64Array(N);
  if (!x.int) { for (let i = 0; i < N; i++) z[o[i]] = ni()[i]; return z; }
  for (let i = 0; i < N;) { let j = i; while (j < N && v[o[j]] === v[o[i]]) j++; const q = S.normInv((i + j) / 2 / N); for (let k = i; k < j; k++) z[o[k]] = q; i = j; } return z;
}
const cor = (a, b) => { if (!a || !b) return NaN; let x = 0, y = 0, xx = 0, yy = 0, xy = 0; for (let i = 0; i < N; i++) { x += a[i]; y += b[i]; xx += a[i] * a[i]; yy += b[i] * b[i]; xy += a[i] * b[i]; } return (xy - x * y / N) / Math.sqrt((xx - x * x / N) * (yy - y * y / N)); };
/** The average link of a kind: own / opp (a player's number and his side's, the other side's score), mate, foe, same. */
function link(G, how, la, lb) {
  const half = G.names.length / 2, Z = (G.z ||= new Map()), P = k => { if (!Z.has(k)) Z.set(k, places(S.sgpVar(G.sim, k))); return Z.get(k); }, side = i => (i < half ? 'a' : 'h'), pv = (i, l) => P(`pl:${G.names[i]}:${l}`), o = [];
  for (let i = 0; i < G.names.length; i++) { const a = pv(i, la); if (!a) continue;
    if (how === 'own' || how === 'opp') { o.push(cor(a, P(`sc:${how === 'own' ? side(i) : side(i) === 'a' ? 'h' : 'a'}:game`))); continue; }
    if (how === 'tm') { const t = P(`ts:${side(i)}:${lb}`); if (t) o.push(cor(a, t)); continue; }
    for (let j = 0; j < G.names.length; j++) { if (how === 'same' ? i !== j : i === j || (la === lb && j < i) || (side(i) === side(j)) !== (how === 'mate')) continue; const b = pv(j, lb); if (b) o.push(cor(a, b)); } }
  return o.length ? o.reduce((a, b) => a + b, 0) / o.length : NaN;
}

// ── 1. what the games show, and the simulation giving it back
{
  const W = { // [sport, kind, number, the other number, measured (last season's public boxes), how near]
    nba: [['own', 'pts', null, 0.20, 0.04], ['own', 'ast', null, 0.19, 0.04], ['own', 'reb', null, 0, 0.04], ['own', '3fg', null, 0.15, 0.04], ['mate', 'pts', 'pts', -0.03, 0.05], ['mate', 'reb', 'reb', -0.01, 0.05], ['mate', 'ast', 'pts', 0.08, 0.05], ['foe', 'pts', 'pts', 0.02, 0.06], ['same', 'pts', '3fg', 0.67, 0.06], ['same', 'pts', 'reb', 0.25, 0.10]],
    ncaam: [['own', 'pts', null, 0.27, 0.04], ['own', 'ast', null, 0.26, 0.05]],
    nfl: [['own', 'pyds', null, 0.32, 0.05], ['own', 'reyds', null, 0.15, 0.05], ['own', 'rec', null, 0.07, 0.05], ['own', 'ruyds', null, 0.21, 0.05], ['mate', 'pyds', 'reyds', 0.34, 0.08], ['mate', 'pyds', 'rec', 0.28, 0.08], ['mate', 'reyds', 'reyds', 0.12, 0.05], ['foe', 'pyds', 'pyds', 0.10, 0.06], ['foe', 'ruyds', 'ruyds', -0.10, 0.08], ['same', 'rec', 'reyds', 0.76, 0.06], ['mate', 'td', 'td', -0.04, 0.05]],
    nhl: [['own', 'pts', null, 0.44, 0.05], ['own', 'ast', null, 0.33, 0.05], ['own', 'goal', null, 0.28, 0.06], ['own', 'sog', null, 0.03, 0.04], ['mate', 'pts', 'pts', 0.20, 0.06], ['mate', 'goal', 'goal', -0.01, 0.05], ['mate', 'goal', 'ast', 0.14, 0.06], ['foe', 'sog', 'sv/s', 0.26, 0.08], ['same', 'goal', 'sog', 0.32, 0.08]],
    soccer: [['own', 'chance', null, 0.07, 0.05], ['own', 'sot', null, 0.19, 0.05], ['own', 'goal', null, 0.37, 0.12] /* (a goal is his side's: thinned from its goals at his own share, which the games bear out goal for goal) */, ['mate', 'goal', 'goal', -0.03, 0.09], ['mate', 'chance', 'chance', 0.07, 0.05], ['same', 'chance', 'sot', 0.54, 0.08], ['same', 'goal', 'sot', 0.54, 0.09]],
  };
  for (const sp of Object.keys(W)) { const G = game(sp), bad = []; for (const [how, a, b, m, t] of W[sp]) { const v = link(G, how, a, b || a); if (!near(v, m, t)) bad.push(`${how} ${a}${b ? `+${b}` : ''}: ${r2(v)}, measured ${m}`); }
    check(`${sp}: the simulation's links are the measured ones (${W[sp].length} kinds)`, !bad.length, bad); }
  const G = game('nba'), H = game('soccer'); check('a side\'s count and its players: a big man\'s rebounds with his side\'s, a forward\'s shots with his side\'s', link(G, 'tm', 'reb', 'reb') > 0.08 && link(H, 'tm', 'chance', 'chance') > 0.15, [r2(link(G, 'tm', 'reb', 'reb')), r2(link(H, 'tm', 'chance', 'chance'))]);
}

// ── 2. two lines together, as the owner plays them: two team-mates' points Overs
const P2 = (G, sp, legs) => { // legs: [player's place, market, Over / Under, line, chance]
  const P = S.sgpPlayers(G.rec), L = legs.map(([i, l, o, line, c], k) => { const t = G.rec.pred.player_props.find(p => p.player.toLowerCase() === G.names[i] && p.market === T[sp].mk[l]), leg = S.sgpLeg({ ...t, line: String(line), pick: o }, true, G.rec, { P, parts: G.prep.parts }); G.sim.legs.set(`x${k}`, { ...leg, c }); return `x${k}`; });
  return S.sgpJoint(G.sim, L) / legs.reduce((a, x) => a * x[4] / 100, 1); };
{
  const G = game('nba'), a = P2(G, 'nba', [[0, 'pts', 'over', 22.5, 66], [1, 'pts', 'over', 18.5, 66]]), b = P2(game('nba'), 'nba', [[0, 'pts', 'over', 22.5, 66], [6, 'pts', 'over', 22.5, 66]]);
  check('two team-mates\' points Overs at 66%: no likelier together than apart (they come 0.99 times on Real\'s own games; 1.03 to 1.26 was said)', a > 0.96 && a < 1.02, r2(a));
  check('…and two opponents\' nearly so', b > 0.98 && b < 1.03, r2(b));
  const c = P2(game('nfl'), 'nfl', [[0, 'pyds', 'over', 212.5, 64], [2, 'reyds', 'over', 60.5, 64]]); check('a passer\'s yards and his first receiver\'s: likelier together, about 1.13 times', c > 1.08 && c < 1.2, r2(c));
  const d = P2(game('nhl'), 'nhl', [[0, 'pts', 'over', 0.5, 64], [1, 'pts', 'over', 0.5, 57]]); check('two skaters of a side with a point: likelier together (one\'s goal is the other\'s assist), about 1.08 times', d > 1.04 && d < 1.14, r2(d));
}

// ── 3. one goal is one player's
if (S.sgpKin) for (const [sp, l] of [['soccer', 'goal'], ['nhl', 'goal'], ['nfl', 'td']]) {
  const G = game(sp), half = G.names.length / 2, V = G.names.slice(0, half).map(n => S.sgpVar(G.sim, `pl:${n}:${l}`)).filter(Boolean), side = l === 'td' ? G.sim.L.td[0] : null, sc = S.sgpVar(G.sim, 'sc:a:game'); let over = 0;
  for (let i = 0; i < N; i++) { let s = 0; for (const x of V) s += x.v[i]; if (s > (side ? side[i] : sc.v[i])) over++; }
  check(`${sp}: the scorers of a side never have more ${l === 'td' ? 'touchdowns' : 'goals'} between them than the side`, V.length >= 3 && over === 0, [V.length, over]);
  const mean = V.map(x => x.v.reduce((a, b) => a + b, 0) / N), want = T[sp].pl.map(([, st]) => st[l] && st[l][0]).filter(Boolean);
  check(`…and each keeps his own projection (${want.join(', ')})`, mean.every((m, i) => near(m, want[i], 0.03)), mean.map(r2));
} else check('one goal is one player\'s (sgpKin)', false);

// ── 4. κ, the browser's own record of how the legs move together: 0 takes every link away, a half about half of them
{
  const at = k => { const G = game('nfl', { kappa: k }); return [link(G, 'mate', 'pyds', 'reyds'), link(G, 'own', 'pyds', 'pyds')]; }, [a0, b0] = at(0), [a5, b5] = at(0.5), [a1, b1] = at(1);
  check('κ 0: a passer\'s and his receiver\'s yards have nothing to do with each other, nor with the score', Math.abs(a0) < 0.03 && Math.abs(b0) < 0.03, [r2(a0), r2(b0)]);
  check('…at a half between the two', a5 > 0.3 * a1 && a5 < 0.75 * a1 && b5 > 0.5 * b1 && b5 < 0.85 * b1, [r2(a5), r2(a1), r2(b5), r2(b1)]);
}

// ── 5. the web holds together whatever a reading lists: fifteen players a side, every number
if (S.sgpWeb) {
  const pl = Array.from({ length: 15 }, (_, i) => [`P${String.fromCharCode(97 + i)}`, { pts: [25 - i, 7], reb: [4, 2.8], ast: [3, 2.2], '3fg': [1.6, 1.4], min: [30 - i, 5] }]), t0 = process.cpuUsage().user, G = game('nba', { pl }), W = S.sgpWeb(G.sim), ms = (process.cpuUsage().user - t0) / 1e3;
  const bad = W.rows.filter((r, i) => { let v = 0; for (const [b, w] of r) { if (!Number.isFinite(w) || b > i) return true; v += w * w; } return !(v > 0.8 && v < 1.02); });
  check(`thirty players' ${W.rows.length} numbers: every row whole and finite`, W.rows.length >= 120 && !bad.length, bad.length);
  check('…made in under 700 ms of processor time', ms < 700, Math.round(ms));
  const v = S.sgpVar(G.sim, `pl:${G.names[0]}:pts`), m = v.v.reduce((a, b) => a + b, 0) / N; let q = 0; for (let i = 0; i < N; i++) q += (v.v[i] - m) ** 2; check('…and a number keeps its own mean and spread', near(m, 25, 0.3) && near(Math.sqrt(q / N), 7, 0.25), [r2(m), r2(Math.sqrt(q / N))]);
  const i = SRC.indexOf('  function sgpWebToks('), j = SRC.indexOf('  function sgpPropSrc(', i); check('the web asks nobody, stores nothing, logs nothing', i > 0 && j > i && !/\b(?:realGet|bgGet|askClaude|claudeJson|edgeSend|gs|gsOk|note|noteOnce|fetch|GM_\w+)\(/.test(SRC.slice(i, j)));
} else check('the game-wide web of links (sgpWeb)', false);

// ── 6. the words by the table: measured offline, once
check('SGP_MV 2: the record of how the legs move together (κ), learnt on the old links, starts again', S.SGP_MV === 2, S.SGP_MV);
{ const i = SRC.indexOf('How the numbers of one game hang together'), b = SRC.slice(i, i + 2600); check('the table says where it comes from: public box scores, offline, once, kept as constants', i > 0 && /offline, once, kept as constants/.test(b.replace(/\s+/g, ' ')) && /never asks anyone for them/.test(b.replace(/\s+/g, ' '))); }
done();
