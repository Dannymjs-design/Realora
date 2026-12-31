// 1.9x — a made-up NBA, told two ways, for the engine's door (tools/engine/door.js) and its feeder (tools/engine/feed_bdl.js).
// Nothing captured from anyone is kept: the sides, players and numbers are invented here. One world W; bdl(W)(path) answers BALLDONTLIE's
// addresses in BALLDONTLIE's shapes, real(W)(path) answers Real's paths in Real's shapes, written here on their own (never through the
// feeder): the same engine fed either way must say the same numbers (tests/v303_engine_door_unit.js).
//   world({ at, days, sides }) → W;  W.live: the game in play (its five who began, its changes, who is on the floor now)
'use strict';
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const nz = (k, s) => (hash(`${k}a`) + hash(`${k}b`) + hash(`${k}c`) - 1.5) * s, add = (d, n) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const FIRST = ['Adam', 'Bruno', 'Cole', 'Dario', 'Emil', 'Felix', 'Gus', 'Hugo', 'Ivan', 'Jonas'], LAST = ['Abel', 'Brand', 'Cruz', 'Dorn', 'Ekholm', 'Faber', 'Grant', 'Holt', 'Ibsen', 'Jansen', 'Keller', 'Lund', 'Moreau', 'Novak', 'Oakes', 'Prior'];
const KEYS = ['RIV', 'LKP', 'DUN', 'MAR', 'HIL', 'FEN', 'OAK', 'BAY'], NAMES = ['Rivers', 'Lakeport', 'Dunmore', 'Marlow', 'Hillcrest', 'Fenwick', 'Oakvale', 'Bayside'], MINS = [35, 33, 31, 29, 27, 21, 17, 13, 9], POS = ['G', 'G', 'F', 'F', 'C', 'G', 'F', 'C', 'G'];
const ET = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });

function world(o = {}) {
  const at = o.at || Date.parse('2027-01-15T01:40:00Z'), T = ET.format(at), n = o.sides || 6, days = o.days || 20;
  const L = Array.from({ length: n }, (_, i) => ({ id: 41 + i, key: KEYS[i], name: NAMES[i], conf: i % 2 ? 'West' : 'East', players: MINS.map((m, j) => ({ id: 7000 + i * 20 + j, first: FIRST[(i * 3 + j) % 10], last: LAST[(i * 5 + j * 3) % 16] + (j > 5 ? 'son' : ''), pos: POS[j], m, j, jersey: 2 + j * 3, r: hash(`r${i}|${j}`), a: hash(`a${i}|${j}`), b: hash(`b${i}|${j}`) })) })), G = [];
  let id = 990100; const day = (d, k, st) => { for (let i = 0; i < n / 2; i++) { const a = L[(i + k) % n], h = L[(n - 1 - i + k * 2) % n]; if (a === h || G.some(g => g.day === d && [g.a, g.h].some(t => t === a || t === h))) continue; G.push({ id: ++id, day: d, t: Date.parse(`${add(d, 1)}T00:10:00Z`) + i * 2 * 3600e3, a, h, st }); } };
  for (let k = days; k >= 1; k--) day(add(T, -k), k, 'final'); day(T, 0, 'pre'); day(add(T, 1), 1, 'pre'); day(add(T, 2), 2, 'pre');
  const tonight = G.filter(g => g.day === T); if (tonight[0]) tonight[0].st = 'live'; // (the first of tonight is on: 3rd quarter, 6:40)
  /** A player's line of a game; `part`: how much of the game is played (a game in play). */
  const line = (g, s, p, part = 1) => { const k = `${g.id}|${p.id}`, sat = hash(`${k}s`) < 0.06 && p.j > 4; if (sat) return null; const mm = Math.max(3, p.m + nz(`${k}m`, 5)) * part, m = Math.floor(mm), sec = Math.floor((mm - m) * 60), q = mm / 36, v = (b, sd, t) => Math.max(0, Math.round(b * q + nz(k + t, sd) * Math.sqrt(part)));
    const f3a = v(6, 5, 'x'), f3 = Math.min(f3a, v(2.2 + p.r, 3, 'y')), f2a = v(8 + p.r * 4, 5, 'q'), f2 = Math.min(f2a, v(4 + p.r * 3, 4, 'z')), fta = v(3.5 + p.r, 4, 'w'), ft = Math.min(fta, v(3 + p.r, 4, 'e')), or = v(1.5, 2, 'o'), dr = v(3 + p.b * 4, 4, 'd');
    return { m, sec, pts: f3 * 3 + f2 * 2 + ft, reb: or + dr, ast: v(2 + p.a * 5, 4, 'a'), stl: v(1, 2, 's'), blk: v(0.6, 2, 'b'), pm: Math.round(nz(`${k}pm`, 14)), fgm: f3 + f2, fga: f3a + f2a, f3, f3a, ft, fta, to: v(2, 3, 't'), pf: Math.min(5, v(2, 3, 'f')), or, dr }; };
  const score = (g, part = 1) => [g.a, g.h].map(s => s.players.reduce((x, p) => { const l = line(g, s, p, part); return x + (l ? l.pts : 0); }, 0));
  const W = { at, T, L, G, line, score, PART: 0.61 /* 3rd quarter, 6:40 left: (24 + 5.33) / 48 */, clock: [3, 6, 40] };
  const lg = tonight[0]; if (lg) { // who began, and three changes a side: [side, who comes on, who goes off, order]
    const ch = []; let ord = 10; for (const s of [lg.a, lg.h]) for (const [i, o2] of [[5, 0], [6, 3], [0, 5]]) ch.push({ s, on: s.players[i], off: s.players[o2], order: (ord += 7) });
    const fl = new Map([lg.a, lg.h].map(s => [s.id, new Set(s.players.slice(0, 5).map(p => p.id))])); for (const c of ch.slice().sort((x, y) => x.order - y.order)) { const S = fl.get(c.s.id); S.delete(c.off.id); S.add(c.on.id); }
    W.live = { g: lg, ch, floor: fl, start: new Map([lg.a, lg.h].map(s => [s.id, s.players.slice(0, 5).map(p => p.id)])) }; }
  return W;
}

// ---- told as BALLDONTLIE tells it (their season 2026 is the one that ends in 2027)
function bdl(W) {
  const team = s => ({ id: s.id, conference: s.conf, division: 'All', city: s.name, name: s.name, full_name: `${s.name} ${s.key}`, abbreviation: s.key }), man = (p, s) => ({ id: p.id, first_name: p.first, last_name: p.last, position: p.pos, jersey_number: String(p.jersey), team_id: s.id });
  const stat = l => ({ min: l.sec ? `${l.m}:${String(l.sec).padStart(2, '0')}` : String(l.m), fgm: l.fgm, fga: l.fga, fg_pct: l.fga ? +(l.fgm / l.fga).toFixed(3) : 0, fg3m: l.f3, fg3a: l.f3a, ftm: l.ft, fta: l.fta, oreb: l.or, dreb: l.dr, reb: l.reb, ast: l.ast, stl: l.stl, blk: l.blk, turnover: l.to, pf: l.pf, pts: l.pts, plus_minus: l.pm });
  const part = g => (g.st === 'live' ? W.PART : 1), game = (g, players) => { const [as, hs] = g.st === 'pre' ? [0, 0] : W.score(g, part(g)), side = s => ({ ...team(s), ...(players ? { players: g.st === 'pre' ? [] : s.players.map(p => { const l = W.line(g, s, p, part(g)); return l ? { ...stat(l), player: man(p, s) } : null; }).filter(Boolean) } : {}) });
    return { id: g.id, date: g.day, datetime: new Date(g.t).toISOString(), season: 2026, status: g.st === 'final' ? 'Final' : g.st === 'live' ? '3rd Qtr' : new Date(g.t).toISOString().replace('.000Z', 'Z'), status_state: g.st === 'final' ? 'final' : g.st === 'live' ? 'in_progress' : 'scheduled', period: g.st === 'final' ? 4 : g.st === 'live' ? W.clock[0] : 0, time: g.st === 'final' ? 'Final' : g.st === 'live' ? `Q${W.clock[0]} ${W.clock[1]}:${W.clock[2]}` : null, postseason: false, postponed: false, home_team_score: hs, visitor_team_score: as, home_team: side(g.h), visitor_team: side(g.a) }; };
  const q = (p, k) => [...p.matchAll(new RegExp(`[?&]${k}(?:\\[\\])?=([^&]+)`, 'g'))].map(m => decodeURIComponent(m[1]));
  return path => {
    const p = String(path); let m;
    if (/^\/v1\/box_scores\/live$/.test(p)) return { data: W.G.filter(g => g.day === W.T).map(g => game(g, true)) };
    if ((m = /^\/v1\/box_scores\?date=(\d{4}-\d\d-\d\d)$/.exec(p))) return { data: W.G.filter(g => g.day === m[1]).map(g => game(g, true)) };
    if (/^\/v1\/games\?/.test(p)) { const D = q(p, 'dates'), S = q(p, 'seasons'); return { data: W.G.filter(g => (D.length ? D.includes(g.day) : S.includes('2026'))).map(g => game(g, false)), meta: { per_page: 100 } }; }
    if (/^\/v1\/lineups\?/.test(p)) { const I = q(p, 'game_ids'); return { data: W.G.filter(g => I.includes(String(g.id)) && g.st !== 'pre').flatMap(g => [g.a, g.h].flatMap(s => s.players.map(pl => ({ id: g.id * 100 + pl.id % 100 + (s === g.h ? 50 : 0), game_id: g.id, starter: pl.j < 5, position: pl.pos, player: man(pl, s), team: team(s) })))), meta: { per_page: 100 } }; }
    if ((m = /^\/v1\/plays\?game_id=(\d+)$/.exec(p))) { const lv = W.live; if (!lv || String(lv.g.id) !== m[1]) return { data: [] }; return { data: [{ game_id: lv.g.id, order: 1, type: 'Jumpball', text: 'Jump ball', period: 1, clock: '12:00', team: team(lv.g.h), participants: [lv.g.a.players[4].id, lv.g.h.players[4].id] }, ...lv.ch.map(c => ({ game_id: lv.g.id, order: c.order, type: 'Substitution', text: `${c.on.first} ${c.on.last} enters the game for ${c.off.first} ${c.off.last}`, period: 2, clock: '5:00', scoring_play: false, team: team(c.s), participants: [c.on.id, c.off.id] }))] }; }
    if (/^\/v1\/stats\?/.test(p)) { const P = q(p, 'player_ids'), I = q(p, 'game_ids'); const rows = []; for (const g of W.G) { if (g.st === 'pre' || (I.length && !I.includes(String(g.id)))) continue; for (const s of [g.a, g.h]) for (const pl of s.players) { if (P.length && !P.includes(String(pl.id))) continue; const l = W.line(g, s, pl, part(g)); if (!l) continue; const [as, hs] = W.score(g, part(g)); rows.push({ id: g.id * 100 + pl.id % 100, ...stat(l), player: man(pl, s), team: team(s), game: { id: g.id, date: g.day, season: 2026, status: g.st === 'final' ? 'Final' : '3rd Qtr', status_state: g.st === 'final' ? 'final' : 'in_progress', period: 4, postseason: false, home_team_score: hs, visitor_team_score: as, home_team_id: g.h.id, visitor_team_id: g.a.id } }); } } return { data: rows, meta: { per_page: 100 } }; }
    if (/^\/v1\/player_injuries\?/.test(p)) return { data: [], meta: { per_page: 100 } };
    if (/^\/v1\/players\/active\?/.test(p)) { const I = q(p, 'team_ids'); return { data: W.L.filter(s => I.includes(String(s.id))).flatMap(s => s.players.map(pl => man(pl, s))), meta: { per_page: 100 } }; }
    return null;
  };
}

// ---- told as Real tells it (Real's own labels and fields, as tests/_hm_world.js and tools/preview/fixtures.js have them)
function real(W) {
  const tm = s => ({ id: s.id, sport: 'nba', key: s.key, name: s.name, displayName: `${s.name} ${s.key}`, conference: s.conf }), part = g => (g.st === 'live' ? W.PART : 1), stamp = new Date(Math.floor(W.at / 1000) * 1000 - 90000).toISOString();
  const row = (g, s, p, st) => { const l = W.line(g, s, p, part(g)), [as, hs] = W.score(g, part(g)), lv = st === 'inprogress' && W.live && W.live.g === g; if (!l && st === 'final') return null;
    const sv = !l ? [] : [['min', l.m], ['pts', l.pts], ['reb', l.reb], ['ast', l.ast], ['stl', l.stl], ['blk', l.blk], ['+/-', l.pm], ['fg%', l.fga ? +(100 * l.fgm / l.fga).toFixed(1) : 0], ['fg', `${l.fgm}/${l.fga}`], ['3fg', `${l.f3}/${l.f3a}`], ['fts', `${l.ft}/${l.fta}`], ['to', l.to], ['pf', l.pf], ['oreb', l.or], ['dreb', l.dr]];
    return { id: `${g.id}${p.id}`, sport: 'nba', season: 2027, gameId: g.id, playerId: p.id, teamId: s.id, position: p.pos, started: p.j < 5 ? 1 : 0, minutes: l ? l.m : 0, seconds: l ? l.sec : 0, dateTime: new Date(g.t).toISOString(), day: g.day, gameStatus: st, seasonType: 'regularseason', didNotPlay: false, played: st === 'final' ? true : undefined, onCourtAt: lv && W.live.floor.get(s.id).has(p.id) ? stamp : null,
      homeTeamId: g.h.id, awayTeamId: g.a.id, opponentTeamId: s === g.h ? g.a.id : g.h.id, homeTeamScore: hs, awayTeamScore: as, gameResultLabel: st === 'final' ? ((hs > as) === (s === g.h) ? 'W' : 'L') : null, statValues: sv.map(([label, value], i) => ({ type: i, label, value })), player: { id: p.id, sport: 'nba', teamId: s.id, firstName: p.first, lastName: p.last, displayName: `${p.first[0]}. ${p.last}` }, team: tm(s), homeTeam: tm(g.h), awayTeam: tm(g.a) }; };
  const rows = (g, st) => [g.a, g.h].flatMap(s => s.players.map(p => row(g, s, p, st)).filter(Boolean));
  const game = g => { const live = g.st === 'live', fin = g.st === 'final', [as, hs] = live || fin ? W.score(g, part(g)) : [null, null]; return { id: g.id, sport: 'nba', season: 2027, seasonType: 'regularseason', status: fin ? 'final' : live ? 'inprogress' : 'scheduled', day: g.day, dateTime: new Date(g.t).toISOString(), homeTeamId: g.h.id, awayTeamId: g.a.id, homeTeam: tm(g.h), awayTeam: tm(g.a), homeTeamScore: hs, awayTeamScore: as, ...(live ? { period: W.clock[0], periodName: '3rd', timeRemainingMinutes: W.clock[1], timeRemainingSeconds: W.clock[2] } : fin ? { period: 4 } : {}) }; };
  return path => {
    const p = String(path), u = decodeURIComponent(p); let m, body = null;
    if ((m = /^\/home\/nba\/day\/next\?cohort=\d+&day=([\d-]+)$/.exec(p))) body = { content: { day: m[1], season: 2027, games: W.G.filter(g => g.day === m[1]).map(game), items: [] } };
    else if ((m = /^\/explore\/sport\/nba\/playerboxscores\/top\?viewFrame=custom&viewFrameInfo=(\{.*\})&limit=\d+$/.exec(u))) { const f = JSON.parse(m[1]); body = { playerBoxScores: W.G.filter(g => g.st === 'final' && g.day >= f.afterDate && g.day <= f.beforeDate).flatMap(g => rows(g, 'final')) }; }
    else if ((m = /^\/games\/(\d+)\/sport\/nba\/stats$/.exec(p))) { const g = W.G.find(x => String(x.id) === m[1]); if (g && g.st !== 'pre') body = { playerBoxScores: rows(g, g.st === 'final' ? 'final' : 'inprogress'), gameBoxScore: { teamBoxScores: [], periods: [] }, stats: { injuries: [] }, game: game(g) }; }
    else if ((m = /^\/players\/(\d+)\/sport\/nba\/seasonfeed\?season=2027&limit=\d+$/.exec(p))) { const s = W.L.find(t => t.players.some(x => String(x.id) === m[1])), pl = s && s.players.find(x => String(x.id) === m[1]); if (pl) body = { playerBoxScores: W.G.filter(g => g.st === 'final' && (g.a === s || g.h === s)).sort((a, b) => b.t - a.t).map(g => row(g, s, pl, 'final')).filter(Boolean), statsInfo: { season: 2027 } }; }
    else if (/^\/explore\/sport\/nba\/news\/recent\?type=injury/.test(p)) body = { news: [] };
    else if ((m = /^\/teams\/(\d+)\/sport\/nba\/players/.exec(p))) { const s = W.L.find(t => String(t.id) === m[1]); if (s) body = { players: s.players.map(pl => ({ id: pl.id, sport: 'nba', teamId: s.id, firstName: pl.first, lastName: pl.last, position: pl.pos, injuryStatus: null, injuryBodyPart: null, status: 'Active' })), info: {} }; }
    else if ((m = /^\/teamstandings\/sport\/nba\/conference\/(\w+)\/division\/all\?season=2027&expanded=true$/.exec(p))) { const c = m[1].replace(/ern$/, ''); body = { teamStandings: W.L.filter(s => s.conf === c).map(s => { const F = W.G.filter(g => g.st === 'final' && (g.a === s || g.h === s)).map(g => { const [a, h] = W.score(g); return g.h === s ? [h, a] : [a, h]; }), n = F.length; return { teamId: s.id, team: tm(s), games: n, wins: F.filter(x => x[0] > x[1]).length, losses: F.filter(x => x[0] < x[1]).length, pointsPerGameFor: +(F.reduce((x, y) => x + y[0], 0) / n).toFixed(2), pointsPerGameAgainst: +(F.reduce((x, y) => x + y[1], 0) / n).toFixed(2) }; }) }; }
    return body ? { st: 200, body: JSON.parse(JSON.stringify(body)) } : { st: 404, body: null };
  };
}
module.exports = { world, bdl, real };
