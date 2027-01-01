// tools/engine/feed_bdl.js — BALLDONTLIE's answers in the shapes of Real's, for the engine behind tools/engine/door.js.
//
// The owner, Dec 31 2026: "Work out which public feeds can stand in for Real's data, and don't put my Real login on the server without
// asking." On Edge's server there is no Real. The script (loaded whole by the door) still asks for Real's own paths; this file answers them
// from BALLDONTLIE, which Edge already reads (its server/bdlRead.ts: one queue a league, a closed list of addresses, the key). So:
//
//   const { feed, LEAGUES } = require('./feed_bdl');
//   await feed(realPath, bdl) → { st: 200 | 404 | 503, body }        503: something it needs is not here yet (asked again at the next look)
//   bdl(path, { ttlMs }) → Promise<object | null>                    an address of theirs, no host; null: not here (yet), not on the plan, down
//
// The ids in every answer are BALLDONTLIE's own (a player's, a side's, a game's): the engine never sees one of Real's and does not care.
// A season is named as Real names it, by the year it ends in (theirs 2026 is 2027 here) where the league runs over two years.
//
// Paths answered (everything else 404; nothing with odds, props, lines or a price is ever asked of them, and no such field is read):
//   /home/{s}/day/next?cohort=&day=                       a day's games                 ← {front}games?dates[]=
//   /explore/sport/{s}/playerboxscores/top?…              everyone's rows of some days  ← games of those days, then their players' rows by game
//   /games/{id}/sport/{s}/stats                           a game's box, in play or over ← the NBA: box_scores/live, box_scores?date=; others: rows by game
//   /players/{id}/sport/{s}/seasonfeed?season=&limit=     a player's season, for L30    ← rows by player and season
//   /games/{id}/sport/nba/feed?version=2&view=all&…       a game's plays, for the race  ← plays?game_id= (the NBA alone: see playsOf)
//   /edge/sport/nba/race?season=                          the race's table: none of Real's, Edge's own ← /nba/v1/edge_race (server/bdlRace.ts), none yet: 404
//   /explore/sport/{s}/news/recent?type=injury            who is hurt                   ← player_injuries
//   /teams/{id}/sport/{s}/players?season=                 a side's players, each with how he stands ← players/active + player_injuries
//   /teamstandings/sport/{s}/conference/{c}/division/{d}  games and points a game, for and against  ← the season's games, counted here
//
// What their box does not say and Real's does — who started, who is on the floor — is put in from their line-ups and their plays (the NBA):
// measured on a live game, those two alone decide whether the number in play is the panel's (docs/HISTORY.md, the engine's entry).
// Nothing is guessed: a man who cannot be placed is left out, a five that does not come to five is not said.
'use strict';

const num = x => typeof x === 'number' && Number.isFinite(x);
const ET = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
const etDay = ms => ET.format(ms), addDay = (d, n) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const daysOf = (a, b) => { const L = []; for (let d = a; d <= b && L.length < 60; d = addDay(d, 1)) L.push(d); return L; };
const ORD = ['', '1st', '2nd', '3rd', '4th'];
const FOREVER = Infinity;

/** A league: where its addresses begin, which of them has the players' rows of a game, how its seasons are named, and its row in Real's words. */
const LG = {
  nba: { front: '/v1/', men: 'stats', live: 1, cross: 1, row: hoopsRow, lineups: 1, plays: 1, hurt: 1, squad: 1 },
  nhl: { front: '/nhl/v1/', men: 'box_scores', cross: 1, row: iceRow, hurt: 1, goals: 1 },
  nfl: { utc: 1, front: '/nfl/v1/', men: 'stats', cross: 0, row: gridRow, hurt: 1, squad: 1 },
  ncaam: { utc: 1, front: '/ncaab/v1/', men: 'player_stats', cross: 1, row: hoopsRow, squad: 1, half: 1 },
  ncaaw: { utc: 1, front: '/ncaaw/v1/', men: 'player_stats', cross: 1, row: hoopsRow, squad: 1 },
  ncaaf: { utc: 1, front: '/ncaaf/v1/', men: 'player_stats', cross: 0, row: gridRow, squad: 1 },
};
const LEAGUES = Object.keys(LG);

/** What is learnt along the way and asked for by number later: a game's day and sides, a side's names. Memory of this process only. */
const MEM = { g: new Map(), t: new Map() };
const keyG = (sp, id) => `${sp}|${id}`;

async function pages(bdl, path, ttlMs) {
  const out = []; let cur = null; for (let i = 0; i < 60; i++) { const j = await bdl(path + (cur ? `&cursor=${cur}` : ''), { ttlMs }); if (!j || !Array.isArray(j.data)) return null; out.push(...j.data); cur = j.meta && j.meta.next_cursor; if (!cur) return out; } return out;
}
const ids = (k, L) => [...new Set(L.map(String))].sort().map(i => `&${k}[]=${i}`).join('');

// ---- Real's shapes
const awayOf = g => g.visitor_team || g.away_team || {}, homeOf = g => g.home_team || {};
function teamOf(sp, t) { const o = { id: t.id, sport: sp, key: String(t.abbreviation || t.tricode || '').slice(0, 14), name: String(t.name || t.full_name || t.college || '').slice(0, 40), displayName: String(t.full_name || t.name || ''), conference: t.conference ?? t.conference_name ?? null, division: t.division ?? t.division_name ?? null }; if (t.id != null) MEM.t.set(`${sp}|${t.id}`, o); return o; }
const seasonOf = (sp, g) => (num(g.season) ? g.season + (LG[sp].cross ? 1 : 0) : null);
/** Where a game stands, in Real's words: its status, its period, its clock (a break: the period that ended, at 0:00). Each league writes its clock its own way ("Q3 1:49", "END Q3", "12:41", ":09 - 2nd Half"). */
function stateOf(g, sp) {
  const ss = String(g.status_state || ''), st = String(g.status || ''), tm = [g.time, g.time_remaining, g.period_detail].map(x => (typeof x === 'string' ? x : '')).join(' '), off = g.postponed === true || /postponed|cancel|abandon/.test(ss);
  if (off) return { status: 'postponed' }; if (ss === 'final' || /^final/i.test(st)) return { status: 'final', period: g.period || null }; if (ss !== 'in_progress') return { status: 'scheduled' };
  const C = LG[sp] || {}, p = +g.period || 1, half = /half\s?time|^\s*half\s*$/i.test(`${st} ${tm}`), int = g.in_intermission === true, end = /\bend\b/i.test(tm) || half || int, m = /(\d{0,2}):(\d\d)/.exec(tm), s = !m && /(\d{1,2}\.\d)/.exec(tm), ot = p > (C.half ? 2 : C.goals ? 3 : 4);
  const name = half ? 'Half' : int ? `${ORD[p] || 'OT'} Int` : end ? `End ${ot ? 'OT' : ORD[p]}` : ot ? 'OT' : ORD[p];
  return { status: 'inprogress', period: p, periodName: name, timeRemainingMinutes: end ? 0 : m ? +m[1] || 0 : 0, timeRemainingSeconds: end ? 0 : m ? +m[2] : s ? Math.floor(+s[1]) : 0 };
}
const scoreOf = (g, s) => (s === 'h' ? g.home_team_score ?? g.home_score : g.visitor_team_score ?? g.away_team_score ?? g.away_score) ?? null;
function gameOf(sp, g) {
  const a = awayOf(g), h = homeOf(g), aid = a.id ?? g.visitor_team_id, hid = h.id ?? g.home_team_id, iso = x => (typeof x === 'string' && /^\d{4}-\d\d-\d\dT/.test(x) ? x : ''), t = Date.parse(iso(g.datetime) || iso(g.start_time_utc) || iso(g.date) || iso(g.status)) || 0, S = stateOf(g, sp); if (g.id == null || aid == null || hid == null) return null;
  const d0 = String(g.game_date || g.date || ''), day = /^\d{4}-\d\d-\d\d$/.test(d0) ? d0 : t ? etDay(t) : d0.slice(0, 10); MEM.g.set(keyG(sp, g.id), { day, t, aid, hid, final: S.status === 'final' });
  return { id: g.id, sport: sp, season: seasonOf(sp, g), seasonType: g.postseason ? 'postseason' : 'regularseason', day, dateTime: t ? new Date(t).toISOString() : null, homeTeamId: hid, awayTeamId: aid, ...(a.id != null ? { awayTeam: teamOf(sp, a) } : {}), ...(h.id != null ? { homeTeam: teamOf(sp, h) } : {}), ...(num(g.week) ? { week: g.week } : {}),
    homeTeamScore: S.status === 'scheduled' ? null : scoreOf(g, 'h'), awayTeamScore: S.status === 'scheduled' ? null : scoreOf(g, 'a'), ...S };
}
/** A basketball player's line of one game → Real's row: its labels, made / tried as "5/9", the minutes whole and to the second. */
function hoopsRow(r) {
  const [m, s] = String(r.min ?? '0').split(':').map(x => +x || 0), sec = s || 0, pct = (a, b) => (b > 0 ? +(100 * a / b).toFixed(1) : 0), n = k => +r[k] || 0, played = m + sec > 0 || ['pts', 'reb', 'ast', 'stl', 'blk', 'fga', 'fta', 'pf', 'turnover'].some(k => n(k) > 0);
  return { played, minutes: m, seconds: sec, sv: [['min', m], ['pts', n('pts')], ['reb', n('reb')], ['ast', n('ast')], ['stl', n('stl')], ['blk', n('blk')], ...(num(r.plus_minus) ? [['+/-', r.plus_minus]] : []), ['fg%', pct(n('fgm'), n('fga'))], ['fg', `${n('fgm')}/${n('fga')}`], ['3fg', `${n('fg3m')}/${n('fg3a')}`], ['fts', `${n('ftm')}/${n('fta')}`], ['to', n('turnover')], ['pf', n('pf')], ['oreb', n('oreb')], ['dreb', n('dreb')]] };
}
/** Hockey: a skater's line, or a goalie's ("21/24" saves of shots). Faceoffs come as a share alone: left out, never made up. */
function iceRow(r) {
  const [m, s] = String(r.time_on_ice || '0:00').split(':').map(x => +x || 0), n = k => +r[k] || 0, toi = `${String(m).padStart(2, '0')}:${String(s || 0).padStart(2, '0')}`, played = m + (s || 0) > 0, ps = (a, b) => (num(r[a]) && num(r[b]) ? [`${r[a]}/${r[b]}`] : []);
  if (/^G/.test(String(r.position || '')) || num(r.shots_against)) return { played, minutes: m, seconds: s || 0, started: r.starter === true, sv: [['sv/s', `${n('saves')}/${n('shots_against')}`], ['sv%', n('shots_against') ? +(100 * n('saves') / n('shots_against')).toFixed(1) : 0], ...ps('power_play_saves', 'power_play_shots_against').map(v => ['pp/s', v]), ...ps('shorthanded_saves', 'shorthanded_shots_against').map(v => ['sh/s', v]), ['toi', toi]] };
  return { played, minutes: m, seconds: s || 0, sv: [['pts', n('goals') + n('assists')], ['goal', n('goals')], ['ast', n('assists')], ['+/-', n('plus_minus')], ['pim', n('penalty_minutes')], ['sog', n('shots_on_goal')], ['hits', n('hits')], ['blks', n('blocked_shots')], ['gva', n('giveaways')], ['tka', n('takeaways')], ['toi', toi]] };
}
/** Football: what a man has a number of, in Real's labels (a passer's line, a runner's and a catcher's, a kicker's, a defender's). Real gives a football row no minutes. */
function gridRow(r) {
  const h = k => num(r[k]), n = k => +r[k] || 0, sv = [], int = h('passing_interceptions') ? 'passing_interceptions' : null, dint = h('defensive_interceptions') ? 'defensive_interceptions' : h('interceptions') ? 'interceptions' : null, dsk = h('defensive_sacks') ? 'defensive_sacks' : !h('passing_attempts') && h('sacks') ? 'sacks' : null;
  if (h('passing_attempts')) sv.push(['c/att', `${n('passing_completions')}/${n('passing_attempts')}`], ['pyds', n('passing_yards')], ['ptd', n('passing_touchdowns')], ['int', int ? n(int) : 0], ['car', n('rushing_attempts')], ['ruyds', n('rushing_yards')], ['rutd', n('rushing_touchdowns')]);
  else if (h('rushing_attempts') || h('receptions') || h('receiving_targets')) sv.push(['yds', n('rushing_yards') + n('receiving_yards')], ['td', n('rushing_touchdowns') + n('receiving_touchdowns')], ['car', n('rushing_attempts')], ['ruyds', n('rushing_yards')], ['rutd', n('rushing_touchdowns')], ['rec', n('receptions')], ['reyds', n('receiving_yards')], ['retd', n('receiving_touchdowns')], ...(h('receiving_targets') ? [['tgt', r.receiving_targets]] : []));
  else if (h('field_goal_attempts')) sv.push(['fg%', `${n('field_goals_made')}/${n('field_goal_attempts')}`], ...(h('long_field_goal_made') ? [['lng', r.long_field_goal_made]] : []));
  else if (h('total_tackles') || dint || dsk) sv.push(['solo', n('solo_tackles')], ['ast', Math.max(0, n('total_tackles') - n('solo_tackles'))], ['tfl', n('tackles_for_loss')], ['int', dint ? n(dint) : 0], ['sack', dsk ? n(dsk) : 0], ['pd', n('passes_defended')]);
  else if (h('punts')) sv.push(['punt', n('punts')], ['puyds', n('punt_yards')]);
  return { played: sv.length > 0, minutes: sv.length ? 1 : 0, seconds: 0, sv };
}
const posOf = (sp, x) => (sp === 'nhl' && /^[LR]$/.test(x) ? `${x}W` : x).slice(0, 6); // (hockey's wings are LW and RW at Real)
const manOf = (sp, p, tid) => ({ id: p.id, sport: sp, teamId: tid, firstName: p.first_name || '', lastName: p.last_name || '', displayName: `${String(p.first_name || '').slice(0, 1)}. ${p.last_name || ''}` });
/** One player's row of one game, as Real's lists and boxes have it. G: the game in Real's shape; st: 'final' | 'inprogress'; x: { started, onCourtAt }. */
function rowOf(sp, r, tid, G, st, x = {}) {
  const p = r.player || {}, c = LG[sp].row(r), home = String(tid) === String(G.homeTeamId), t = id => MEM.t.get(`${sp}|${id}`) || { id, sport: sp }; if (p.id == null || tid == null) return null;
  return { id: `${G.id}-${p.id}`, sport: sp, season: G.season, gameId: G.id, playerId: p.id, teamId: tid, position: posOf(sp, String(p.position_abbreviation || p.position_code || r.position || p.position || '')), started: x.started || c.started ? 1 : 0, minutes: c.minutes, seconds: c.seconds, dateTime: G.dateTime, day: G.day, gameStatus: st, seasonType: G.seasonType,
    didNotPlay: st === 'final' ? !c.played : false, played: st === 'final' ? c.played : undefined, onCourtAt: x.onCourtAt || null, injuryStatus: null, homeTeamId: G.homeTeamId, awayTeamId: G.awayTeamId, opponentTeamId: home ? G.awayTeamId : G.homeTeamId, homeTeamScore: G.homeTeamScore, awayTeamScore: G.awayTeamScore,
    gameResultLabel: st !== 'final' || !num(G.homeTeamScore) || !num(G.awayTeamScore) ? null : (G.homeTeamScore > G.awayTeamScore) === home ? 'W' : 'L', statValues: c.played || st !== 'final' ? (c.played ? c.sv : []).map(([label, value], i) => ({ type: i, label, value })) : [],
    player: manOf(sp, p, tid), team: t(tid), homeTeam: G.homeTeam || t(G.homeTeamId), awayTeam: G.awayTeam || t(G.awayTeamId) };
}

// ---- the answers
/** A day's games. Today's and yesterday's are looked at again; a day further back is over. */
async function listOf(sp, day, bdl, ttl) {
  const now = etDay(Date.now()), old = day < addDay(now, -2), D = LG[sp].utc ? [day, addDay(day, 1)] : [day], out = []; // (utc: a league whose list goes by the day in London: an evening game in America is on the next one's)
  for (const d of D) { const L = await pages(bdl, `${LG[sp].front}games?per_page=100&dates[]=${d}`, ttl ?? (old ? FOREVER : 20000)); if (!L) return null; for (const g of L) { const G = gameOf(sp, g); if (G && G.day === day && !out.some(x => x.id === G.id)) out.push(G); } }
  return out;
}
/** Who started, by game (the NBA's line-ups) → Map game → Set of players; a game with none listed has no entry. null: not here yet. */
async function startersOf(sp, gids, bdl, ttlMs) {
  const out = new Map(); if (!LG[sp].lineups || !gids.length) return out; { const L = await pages(bdl, `${LG[sp].front}lineups?per_page=100${ids('game_ids', gids)}`, ttlMs); if (!L) return null; for (const x of L) if (x && x.starter === true && x.player) { const k = String(x.game_id); if (!out.has(k)) out.set(k, new Set()); out.get(k).add(String(x.player.id)); } }
  for (const [k, s] of out) if (s.size !== 10) out.delete(k); /* (five a side or nothing is said) */ return out;
}
/** Everyone's rows of the finished games of some days. The NBA with their day's boxes (one answer a day: opt.boxes), else by the games' own rows. */
async function bulkOf(sp, from, to, bdl) {
  const now = etDay(Date.now()), rows = []; for (const day of daysOf(from, to)) { if (day > now) break;
    if (LG[sp].live && feed.opt.boxes) { const old = day < addDay(now, -1), ttl = old ? FOREVER : 10 * 60000, D = await bdl(`${LG[sp].front}box_scores?date=${day}`, { ttlMs: ttl }); if (!D || !Array.isArray(D.data)) return null; const F = D.data.filter(g => stateOf(g, sp).status === 'final'); if (!F.length) continue; let S = new Map(); if (feed.opt.starters) { S = await startersOf(sp, F.map(g => g.id), bdl, ttl); if (!S) return null; }
      for (const g of F) { const G = gameOf(sp, g), five = S.get(String(g.id)); if (G) for (const [t, tid] of [[awayOf(g), G.awayTeamId], [homeOf(g), G.homeTeamId]]) for (const r of t.players || []) { const x = rowOf(sp, r, tid, G, 'final', { started: !!(five && five.has(String(r.player && r.player.id))) }); if (x) rows.push(x); } } continue; } const G = await listOf(sp, day, bdl); if (!G) return null; const F = G.filter(g => g.status === 'final'); if (!F.length) continue; const old = day < addDay(now, -1), ttl = old ? FOREVER : 10 * 60000;
    const R = await pages(bdl, `${LG[sp].front}${LG[sp].men}?per_page=100${ids('game_ids', F.map(g => g.id))}`, ttl); if (!R) return null; let S = new Map(); if (feed.opt.starters) { S = await startersOf(sp, F.map(g => g.id), bdl, ttl); if (!S) return null; }
    const by = new Map(F.map(g => [String(g.id), g])); for (const r of R) { const gid = String((r.game && r.game.id) ?? r.game_id ?? ''), g = by.get(gid), tid = (r.team && r.team.id) ?? r.team_id; if (!g || tid == null) continue; const x = rowOf(sp, r, tid, g, 'final', { started: !!(S.get(gid) && S.get(gid).has(String(r.player && r.player.id))) }); if (x) rows.push(x); } }
  return { playerBoxScores: rows };
}
/** Who is on the floor now, from their plays: the five who began, then every change in order → Map side → Set of five | null where it does not come to five. */
function floorOf(plays, starters, sides) {
  const on = new Map(sides.map(t => [String(t.id), new Set(t.start)])), bad = new Set(); let n = 0;
  for (const p of (plays || []).slice().sort((a, b) => (a.order || 0) - (b.order || 0))) { if (!/substitution/i.test(String(p.type || '')) || !Array.isArray(p.participants) || p.participants.length !== 2) continue; const tid = String((p.team && p.team.id) ?? ''), S = on.get(tid); if (!S) continue; const [a, b] = p.participants.map(String); n++;
    // ("X enters the game for Y": the first comes on, the second goes off; told by who is on, never by the order alone)
    const inn = S.has(b) && !S.has(a) ? a : S.has(a) && !S.has(b) ? b : null, out = inn === a ? b : inn === b ? a : null; if (!inn) { bad.add(tid); continue; } S.delete(out); S.add(inn); }
  const R = new Map(); for (const [t, S] of on) R.set(t, S.size === 5 && !bad.has(t) ? S : null); R.n = n; return R;
}
/** A league whose box is its players' rows by game (filled in per league below). */
async function otherBox(sp, id, bdl) {
  const C = LG[sp], m = MEM.g.get(keyG(sp, id)); if (!m || !m.day) return { st: 404 }; const L = await listOf(sp, m.day, bdl, m.final ? FOREVER : 0); if (!L) return { st: 503 }; const G = L.find(x => String(x.id) === id); if (!G || G.status === 'scheduled' || G.status === 'postponed') return { st: 404 };
  const st = G.status === 'final' ? 'final' : 'inprogress', R = await pages(bdl, `${C.front}${C.men}?per_page=100${ids('game_ids', [id])}`, st === 'final' ? FOREVER : 0); if (!R) return { st: 503 }; let S = new Map(); if (C.lineups && feed.opt.starters) { const x = await startersOf(sp, [id], bdl, st === 'final' ? FOREVER : 5 * 60000); if (x) S = x; } const five = S.get(id) || null, tidOf = r => (r.team && r.team.id) ?? r.team_id, pidOf = r => String(r.player && r.player.id);
  let F = null; if (st === 'inprogress' && C.plays && five && feed.opt.floor) { const P = await bdl(`${C.front}plays?game_id=${id}`, { ttlMs: 0 }); if (P && Array.isArray(P.data)) F = floorOf(P.data, five, [G.awayTeamId, G.homeTeamId].map(t => ({ id: t, start: R.filter(r => String(tidOf(r)) === String(t) && five.has(pidOf(r))).map(pidOf) }))); }
  const at = new Date(Math.floor(Date.now() / 1000) * 1000).toISOString(), rows = R.map(r => { const fl = F ? F.get(String(tidOf(r))) : null; return rowOf(sp, r, tidOf(r), G, st, { started: !!(five && five.has(pidOf(r))), onCourtAt: fl && fl.has(pidOf(r)) ? at : null }); }).filter(Boolean);
  return { st: 200, body: { playerBoxScores: rows, gameBoxScore: { teamBoxScores: [], periods: [] }, stats: { injuries: [] }, game: G, feed: { by: 'balldontlie', starters: !!five, floor: !!(F && [...F.values()].every(Boolean)) } } };
}
/** A game's box. The NBA: every game that is on is in one answer of theirs; one that is over is in its day's. */
async function boxOf(sp, gid, bdl) {
  const C = LG[sp], id = String(gid), m = MEM.g.get(keyG(sp, id)); if (!C.live || !feed.opt.boxes) return otherBox(sp, id, bdl);
  const L = await bdl(`${C.front}box_scores/live`, { ttlMs: 0 }); let g = L && Array.isArray(L.data) ? L.data.find(x => String(x.id) === id) : null; if (!L && !(m && m.final)) return { st: 503 };
  if (g && stateOf(g, sp).status === 'scheduled') return { st: 404 }; // (not begun: no box)
  if (!g) { if (!m || !m.day) return { st: 404 }; const D = await bdl(`${C.front}box_scores?date=${m.day}`, { ttlMs: m.final ? FOREVER : 30000 }); if (!D) return { st: 503 }; g = Array.isArray(D.data) ? D.data.find(x => String(x.id) === id) : null; if (!g || stateOf(g, sp).status === 'scheduled') return { st: 404 }; }
  const live = stateOf(g, sp).status === 'inprogress';
  const G = gameOf(sp, g), a = awayOf(g), h = homeOf(g), st = G.status === 'final' ? 'final' : 'inprogress', men = [[a, G.awayTeamId], [h, G.homeTeamId]];
  let S = new Map(), F = null; if (C.lineups && feed.opt.starters) { const x = await startersOf(sp, [id], bdl, st === 'final' ? FOREVER : 5 * 60000); if (x) S = x; }
  const five = S.get(id) || null;
  if (live && C.plays && five && feed.opt.floor) { const P = await bdl(`${C.front}plays?game_id=${id}`, { ttlMs: 0 }); if (P && Array.isArray(P.data)) F = floorOf(P.data, five, men.map(([t, tid]) => ({ id: tid, start: (t.players || []).map(p => String(p.player && p.player.id)).filter(x => five.has(x)) }))); }
  const at = new Date(Math.floor(Date.now() / 1000) * 1000).toISOString(), rows = [];
  for (const [t, tid] of men) { const fl = F ? F.get(String(tid)) : null; for (const r of t.players || []) { const pid = String(r.player && r.player.id), x = rowOf(sp, r, tid, G, st, { started: !!(five && five.has(pid)), onCourtAt: fl && fl.has(pid) ? at : null }); if (x) rows.push(x); } }
  const per = s => ['q1', 'q2', 'q3', 'q4', 'ot1', 'ot2', 'ot3'].map(q => g[`${s}_${q}`]).filter(num);
  return { st: 200, body: { playerBoxScores: rows, gameBoxScore: { teamBoxScores: [], periods: [] }, stats: { injuries: [] }, game: G, feed: { by: 'balldontlie', starters: !!five, floor: !!(F && [...F.values()].every(Boolean)), periods: { away: per('visitor'), home: per('home') } } } };
}
/** A player's own season (for L30). Their rows name the day of a game and not its hour: an evening hour stands in, said so (`hour: 0`). */
async function logOf(sp, pid, season, bdl) {
  const y = season - (LG[sp].cross ? 1 : 0), R = await pages(bdl, `${LG[sp].front}${LG[sp].men}?per_page=100${ids('player_ids', [pid])}${ids('seasons', [y])}`, 30 * 60000); if (!R) return null; const rows = [];
  for (const r of R) { const g = r.game || {}; if (g.id == null) continue; const m = MEM.g.get(keyG(sp, g.id)), whole = gameOf(sp, g), d0 = String(g.game_date || g.date || '').slice(0, 10); if (whole ? whole.status !== 'final' : g.status_state ? g.status_state !== 'final' : !(m && m.final) && !(Date.parse(g.date) < Date.now() - 864e5)) continue; const t = (whole && Date.parse(whole.dateTime)) || (m && m.t) || Date.parse(`${d0}T23:30:00Z`) || 0, G = whole || { id: g.id, season: seasonOf(sp, g), seasonType: g.postseason ? 'postseason' : 'regularseason', day: (m && m.day) || d0, dateTime: t ? new Date(t).toISOString() : null, homeTeamId: g.home_team_id ?? (m && m.hid), awayTeamId: g.visitor_team_id ?? (m && m.aid), homeTeamScore: scoreOf(g, 'h'), awayTeamScore: scoreOf(g, 'a') }, x = rowOf(sp, r, (r.team && r.team.id) ?? r.team_id, G, 'final'); if (x) rows.push(x); }
  rows.sort((a, b) => Date.parse(b.dateTime) - Date.parse(a.dateTime)); return { playerBoxScores: rows, statsInfo: { season } };
}
/** Who is hurt. Their note begins with its day ("Nov 16: …"): that is when it was written; with none, now. */
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function hurtAt(desc, now) { const m = /^([A-Z][a-z]{2})\w* (\d{1,2}):/.exec(String(desc || '')), i = m ? MON.indexOf(m[1].toLowerCase()) : -1; if (i < 0) return now; const d = new Date(now), t = Date.UTC(d.getUTCFullYear(), i, +m[2], 17); return t > now + 2 * 864e5 ? Date.UTC(d.getUTCFullYear() - 1, i, +m[2], 17) : t; }
async function hurtOf(sp, bdl) { if (!LG[sp].hurt) return []; const L = await pages(bdl, `${LG[sp].front}player_injuries?per_page=100`, 4 * 60000); if (!L) return null; const now = Date.now(); return L.filter(x => x && x.player && x.player.id != null && x.status).map(x => ({ p: x.player, st: String(x.status), body: (/\(([a-z ]{3,24})\)/i.exec(String(x.description || '')) || [])[1] || '', at: hurtAt(x.description, now) })); }
async function newsOf(sp, bdl) { const H = await hurtOf(sp, bdl); if (!H) return null; return { news: H.map(x => ({ id: x.p.id, playerId: x.p.id, teamId: x.p.team_id ?? null, sport: sp, content: { injuryStatus: x.st, injuryBodyPart: x.body, previousInjuryStatus: null }, createdAt: new Date(x.at).toISOString(), player: { ...manOf(sp, x.p, x.p.team_id ?? null), injuryStatus: x.st }, team: MEM.t.get(`${sp}|${x.p.team_id}`) || { id: x.p.team_id } })) }; }
async function squadOf(sp, tid, bdl) { if (!LG[sp].squad) return undefined; const P = await pages(bdl, `${LG[sp].front}players/active?per_page=100${ids('team_ids', [tid])}`, 6 * 3600e3), H = P && await hurtOf(sp, bdl); if (!P || !H) return null; const by = new Map(H.map(x => [String(x.p.id), x])); return { players: P.map(p => { const h = by.get(String(p.id)); return { ...manOf(sp, p, +tid), position: p.position || '', injuryStatus: h ? h.st : null, injuryBodyPart: h ? h.body : null, status: 'Active' }; }), info: {} }; }
/** A league table as the script's model reads it: games, points a game for and against, from the season's finished games. Real's "Eastern" is their "East". */
async function tableOf(sp, conf, div, season, bdl) {
  const y = season - (LG[sp].cross ? 1 : 0), G = await pages(bdl, `${LG[sp].front}games?per_page=100${ids('seasons', [y])}`, 12 * 3600e3); if (!G) return null; const T = new Map(), add = (t, f, a) => { if (!t || t.id == null) return; const e = T.get(t.id) || { t, n: 0, f: 0, a: 0, w: 0 }; e.n++; e.f += f; e.a += a; e.w += f > a ? 1 : 0; T.set(t.id, e); };
  for (const g of G) { if (g.postseason || !/final/i.test(String(g.status_state || g.status || '')) || !num(scoreOf(g, 'h')) || !num(scoreOf(g, 'a'))) continue; const hs = scoreOf(g, 'h'), as = scoreOf(g, 'a'); add(homeOf(g), hs, as); add(awayOf(g), as, hs); }
  const lo = x => String(x ?? '').replace(/ern$/i, '').toLowerCase(), c = lo(conf), d = String(div).toLowerCase(), cf = t => t.conference ?? t.conference_name, dv = t => t.division ?? t.division_name; return { teamStandings: [...T.values()].filter(e => lo(cf(e.t)) === c && (d === 'all' || String(dv(e.t) || '').toLowerCase().startsWith(d.slice(0, 3)))).map(e => ({ teamId: e.t.id, team: teamOf(sp, e.t), games: e.n, wins: e.w, losses: e.n - e.w, pointsPerGameFor: +(e.f / e.n).toFixed(2), pointsPerGameAgainst: +(e.a / e.n).toFixed(2), goalsFor: e.f, goalsAgainst: e.a })) };
}

/** A game's plays of theirs (the NBA's) as one of Real's feeds, for the race: one answer a game serves every player of both sides, and a finished game's never changes.
 *  A play of Real's names who did it and what kind it was; the script counts from that (baskets, threes, tries, free throws by the trip, assists, steals, blocks, turnovers) and, for what
 *  Real's plays only carry as a man's running line, from the line: a rebound is such a play here, with his rebounds so far on it (Real's code 3). Nothing is guessed: a play that names
 *  nobody is nobody's, and the engine lets a game into a race only where these come to his box. Fouls, changes and stoppages are left out: the race counts none of them.
 *  No score is put on a play: theirs can stand an older one on a later play (a free throw at 5-18 after a basket at 7-17), which the script would read as a basket taken back. A missed three they write
 *  with neither "three" nor its feet is a try nobody can tell: such a game then doesn't come to his box for threes tried, and is left out of that race alone. */
function playsOf(sp, gid, list) {
  if (sp !== 'nba' || !Array.isArray(list)) return null; const out = [], reb = new Map(); let n = 0;
  for (const p of list.slice().sort((a, b) => (a.order || 0) - (b.order || 0))) {
    const t = String(p.text || '').replace(/\s+/g, ' '), A = (Array.isArray(p.participants) ? p.participants : []).map(x => (x && typeof x === 'object' ? x.id : x)).filter(x => x != null), per = +p.period || 0, ft = /\b(\d{1,2})-foot\b/.exec(t), ck = /^(\d{1,2}):(\d\d)(?:\.\d+)?$|^(\d{1,2}(?:\.\d+)?)$/.exec(String(p.clock || '').trim()); if (!(per > 0) || !A.length) continue;
    const base = { gameId: +gid, period: per, label: t, teamId: p.team && p.team.id != null ? p.team.id : null, ...(ft ? { distance: +ft[1] } : {}), ...(ck ? { display: { clock: { time: ck[3] != null ? ck[3] : `${+ck[1]}:${ck[2]}` } } } : {}) };
    const put = (type, a, x = {}) => { n++; out.push({ id: n, sequence: n, type, primaryPlayerId: a, ...base, ...x, additionalInfo: { nbaGameEventId: n } }); };
    if (p.shooting_play) {
      const made = /\bmakes\b/i.test(t); if (!made && !/\bmisses\b|\bblocks\b/i.test(t)) continue;
      if (/free throw/i.test(t) || /^free throw/i.test(String(p.type || ''))) put('FreeThrows', A[0], { metadata: { fts: `${made ? 1 : 0}/1` } });
      else if (made) { if (p.score_value !== 2 && p.score_value !== 3) continue; put('FieldGoalMade', A[0], { points: p.score_value, ...(/\bassists\)/i.test(t) && A[1] != null ? { secondaryPlayerId: A[1] } : {}) }); }
      else { put('FieldGoalMissed', A[0]); if (/\bblocks\b/i.test(t) && A[1] != null) put('Block', A[1]); }
    } else if (/\brebound\b/i.test(t)) { const k = String(A[0]), v = (reb.get(k) || 0) + 1; reb.set(k, v); put('Rebound', A[0], { metadata: { [k]: { 3: v } } }); }
    else if (/\bturnover\b|offensive charge/i.test(t)) { if (/\bsteals\)/i.test(t) && A[1] != null) put('Steal', A[1], { secondaryPlayerId: A[0] }); else put('Turnover', A[0]); }
  }
  return { plays: out };
}
/** Their list of a game's plays is whole once it says the game ended. One that was read while the game was on (for who is on the floor) is not: it is asked for once more, six hours old at the most, and until a whole one comes there is no feed (503: asked again another time). */
const wholeGame = P => !!P && Array.isArray(P.data) && P.data.some(p => /^end game$/i.test(String(p.type || '').trim()) || /^end of game$/i.test(String(p.text || '').trim()));
async function feedOf(sp, gid, bdl) { if (!LG[sp] || !LG[sp].plays || sp !== 'nba') return undefined; const path = `${LG[sp].front}plays?game_id=${gid}`; let P = await bdl(path, { ttlMs: FOREVER }); if (P && !wholeGame(P)) P = await bdl(path, { ttlMs: 6 * 3600e3 }); return wholeGame(P) ? playsOf(sp, gid, P.data) : null; }

async function feed(realPath, bdl) {
  const p = String(realPath || ''), ok = b => (b ? { st: 200, body: b } : { st: 503, body: null }); let m;
  if (/odds|prop|predict|fantasy|contract|wager/i.test(p) || typeof bdl !== 'function') return { st: 404, body: null };
  try {
    if ((m = /^\/home\/(\w+)\/day\/next\?cohort=\d+&day=(\d{4}-\d\d-\d\d)$/.exec(p)) && LG[m[1]]) { const G = await listOf(m[1], m[2], bdl); return ok(G && { content: { day: m[2], season: (G[0] && G[0].season) || null, games: G, items: [] } }); }
    if ((m = /^\/explore\/sport\/(\w+)\/playerboxscores\/top\?viewFrame=custom&viewFrameInfo=([^&]+)&limit=\d+$/.exec(p)) && LG[m[1]]) { let f = null; try { f = JSON.parse(decodeURIComponent(m[2])); } catch { f = null; } if (!f || !/^\d{4}-\d\d-\d\d$/.test(f.afterDate) || !/^\d{4}-\d\d-\d\d$/.test(f.beforeDate)) return { st: 404, body: null }; return ok(await bulkOf(m[1], f.afterDate, f.beforeDate, bdl)); }
    if ((m = /^\/games\/(\d+)\/sport\/(\w+)\/stats$/.exec(p)) && LG[m[2]]) { const r = await boxOf(m[2], m[1], bdl); return r.st === 200 ? r : { st: r.st, body: null }; }
    if ((m = /^\/players\/(\d+)\/sport\/(\w+)\/seasonfeed\?season=(\d{4})&limit=\d+$/.exec(p)) && LG[m[2]]) return ok(await logOf(m[2], m[1], +m[3], bdl));
    if ((m = /^\/games\/(\d+)\/sport\/(\w+)\/feed\?version=2&view=all&viewFrame=default$/.exec(p)) && LG[m[2]]) { const b = await feedOf(m[2], m[1], bdl); return b === undefined ? { st: 404, body: null } : ok(b); }
    if ((m = /^\/edge\/sport\/nba\/race\?season=(20\d\d)$/.exec(p))) { const b = await bdl(`/nba/v1/edge_race?season=${m[1]}`, { ttlMs: 55 * 60e3 }); return b && Array.isArray(b.games) && b.games.length ? { st: 200, body: b } : { st: 404, body: null }; }
    if ((m = /^\/explore\/sport\/(\w+)\/news\/recent\?type=injury/.exec(p)) && LG[m[1]]) return ok(await newsOf(m[1], bdl));
    if ((m = /^\/teams\/(\d+)\/sport\/(\w+)\/players(?:\?season=\d+)?$/.exec(p)) && LG[m[2]]) { const b = await squadOf(m[2], m[1], bdl); return b === undefined ? { st: 404, body: null } : ok(b); }
    if ((m = /^\/teamstandings\/sport\/(\w+)\/conference\/(\w+)\/division\/(\w+)\?season=(\d{4})&expanded=true$/.exec(p)) && LG[m[1]]) return ok(await tableOf(m[1], m[2], m[3], +m[4], bdl));
  } catch { return { st: 503, body: null }; }
  return { st: 404, body: null };
}
/** boxes: the NBA's evenings from their day's boxes (the largest plan; false: by each game's rows, which the middle plan has). starters: the history's and the live box's "who started" from their line-ups (the plan must have them: with none, set false, or the evenings never fill). floor: who is on the floor from their plays. */
feed.opt = { starters: true, floor: true, boxes: true };
module.exports = { feed, LEAGUES, floorOf, playsOf, LG };
