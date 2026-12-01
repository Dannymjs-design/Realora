// Replay harness: the real userscript in a headless browser, fed REAL responses captured from Real (see tools/crawl.js; the
// captured responses themselves are not part of the project — make a fresh set first)
// for one sport, with the game put into a live state, and a stand-in Claude that answers with sport-typical picks (including the
// awkward ones: both sides of a market, the same pick under two names, part-game markets, team-stat markets, yes/no markets).
// Collects: page errors, the script's own problem log, non-GET requests to Real, odd text on the panel, the briefing it built.
//   node tools/replay.js <bodies dir> <sport> [out dir]        MODE=pre for a game that hasn't started (default: a live game)
// Read the printed notes with care: a stand-in Claude with made-up lines will always trip "Confidence far from the live math".
const puppeteer = require('puppeteer');
const fs = require('fs'), path = require('path');
const BOD = process.argv[2], SPORT = process.argv[3], OUT = process.argv[4] || __dirname;
const script = fs.readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')
  .replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })").replace('}, 60000);', '}, 4000);')
  .replace('Date.now() - lastLiveCheck < 115000', 'Date.now() - lastLiveCheck < 3000').replace('Date.now() - lastLiveCheck > 20000', 'Date.now() - lastLiveCheck > 2000');
const read = f => { const j = JSON.parse(fs.readFileSync(path.join(BOD, f), 'utf8')); return j.body || j; };
const files = fs.readdirSync(BOD).filter(f => f.startsWith(SPORT + '___'));
const feeds = files.filter(f => /_feed_version/.test(f)).map(read).filter(j => j && j.game);
const statsAll = files.filter(f => /_stats/.test(f)).map(read).filter(j => (j.gameBoxScore?.teamBoxScores || []).length === 2);
const sfeeds = files.filter(f => /teams_\{id\}_sport_\{sport\}_seasonfeed/.test(f)).map(read).filter(j => (j.games || []).length);
const teamPages = files.filter(f => /teams_\{id\}_sport_\{sport\}(__\d)?\.json$/.test(f)).map(read).filter(j => j && j.team);
const polls = files.filter(f => /polls_\{id\}/.test(f)).map(read).filter(j => j && j.poll);
const clone = x => JSON.parse(JSON.stringify(x));
const solo = SPORT === 'tennis', PRE = process.env.MODE === 'pre'; // MODE=pre: the game hasn't started (the commonest reading)

// ---- tonight's game: a real game with a real box, put into a live state
const withBox = feeds.map(f => ({ f, st: statsAll.find(s => { const ids = s.gameBoxScore.teamBoxScores.map(t => t.teamId); return ids.includes(f.game.homeTeamId) && ids.includes(f.game.awayTeamId); }) })).filter(x => x.st && (x.st.playerBoxScores || []).length);
const base = withBox.sort((a, b) => (b.f.plays || []).length - (a.f.plays || []).length)[0] || { f: feeds.sort((a, b) => (b.plays || []).length - (a.plays || []).length)[0], st: null };
const G0 = clone(base.f.game), A = G0.awayTeamId, H = G0.homeTeamId, GID = G0.id;
const LIVE = { soccer: { period: 1, min: 30, sec: 0, a: 1, h: 0 }, nba: { period: 2, min: 6, sec: 0, a: 48, h: 44 }, wnba: { period: 2, min: 5, sec: 0, a: 36, h: 33 }, ncaam: { period: 1, min: 8, sec: 0, a: 27, h: 24 }, ncaaw: { period: 2, min: 5, sec: 0, a: 28, h: 25 },
  nfl: { period: 2, min: 7, sec: 0, a: 10, h: 7 }, ncaaf: { period: 2, min: 7, sec: 0, a: 14, h: 10 }, nhl: { period: 2, min: 12, sec: 0, a: 1, h: 2 }, mlb: { period: 4, min: 0, sec: 0, a: 2, h: 1 }, ncaabb: { period: 4, min: 0, sec: 0, a: 3, h: 2 }, tennis: { period: 2, min: 0, sec: 0, a: 1, h: 0 } }[SPORT];
const LATER = { soccer: { min: 41, a: 2, h: 0 }, nba: { min: 1, a: 60, h: 48 }, wnba: { min: 1, a: 46, h: 35 }, ncaam: { min: 2, a: 39, h: 27 }, ncaaw: { min: 1, a: 38, h: 27 }, nfl: { min: 1, a: 17, h: 7 }, ncaaf: { min: 1, a: 21, h: 10 }, nhl: { min: 3, a: 3, h: 2 }, mlb: { period: 5, a: 5, h: 1 }, ncaabb: { period: 5, a: 6, h: 2 }, tennis: { a: 1, h: 0 } }[SPORT];
let phase = 0; // 0 = as read, 1 = the game has moved
const gameNow = () => { if (PRE) return { ...G0, status: 'scheduled', isClosed: false, gameEndDateTime: null, closedAt: null, period: null, periodName: null, timeRemainingMinutes: null, timeRemainingSeconds: null, awayTeamScore: null, homeTeamScore: null, dateTime: new Date(Date.now() + 2 * 3600e3).toISOString() };
  const s = phase ? { ...LIVE, ...LATER } : LIVE; return { ...G0, status: 'inprogress', isClosed: false, gameEndDateTime: null, closedAt: null, period: s.period, periodName: ({ soccer: 'H' + s.period, mlb: 'Top ' + s.period, ncaabb: 'Top ' + s.period }[SPORT]) || ['', '1st', '2nd', '3rd', '4th'][s.period], timeRemainingMinutes: s.min, timeRemainingSeconds: s.sec || 0, awayTeamScore: s.a, homeTeamScore: s.h, dateTime: new Date(Date.now() - 3600e3).toISOString() }; };
const TPL = solo ? { [A]: base.f.matchPlayerBoxScores?.awayPlayerBoxScore?.player, [H]: base.f.matchPlayerBoxScores?.homePlayerBoxScore?.player } : null;
const keyOf = t => (solo && TPL[t] ? TPL[t].lastName : (t === A ? G0.awayTeam?.key : G0.homeTeam?.key)) || 'T' + t, nameOf = t => (solo && TPL[t] ? `${TPL[t].firstName} ${TPL[t].lastName}` : (t === A ? G0.awayTeam?.name : G0.homeTeam?.name)) || keyOf(t);
const tonight = base.st ? clone(base.st) : { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] }, metadata: {}, stats: {} };
// a live box: about a third of the final numbers
const scale = v => { if (typeof v === 'number') return Math.round(v * 0.4 * 10) / 10; const m = /^(\d+)\/(\d+)$/.exec(String(v)); if (m) return `${Math.round(m[1] * 0.4)}/${Math.round(m[2] * 0.4)}`; const n = +v; return Number.isFinite(n) && String(v).trim() !== '' && !/[:%.]/.test(String(v)) ? String(Math.round(n * 0.4)) : v; };
for (const b of tonight.playerBoxScores || []) { for (const q of b.statValues || []) q.value = scale(q.value); if (Number.isFinite(+b.minutes)) b.minutes = Math.round(b.minutes * 0.4); }
for (const t of tonight.gameBoxScore?.teamBoxScores || []) for (const q of t.statValues || []) q.value = scale(q.value);
const boxPlayers = (tonight.playerBoxScores || []).filter(b => b.player && (b.teamId === A || b.teamId === H));
const players = (base.f.players || []).length ? base.f.players : boxPlayers.map(b => ({ ...b.player, id: b.playerId, teamId: b.teamId, position: b.position, injuryStatus: 'Active', seasonAverages: { minutes: b.minutes || 20 }, primaryRanking: 50 }));
if (PRE) { tonight.playerBoxScores = []; tonight.stats = {}; if (tonight.gameBoxScore) { tonight.gameBoxScore.periods = []; for (const t of tonight.gameBoxScore.teamBoxScores || []) t.statValues = []; if (SPORT !== 'soccer') tonight.gameBoxScore.teamBoxScores = []; } }
if (solo && !players.length) for (const k of ['awayPlayerBoxScore', 'homePlayerBoxScore']) { const pb = base.f.matchPlayerBoxScores?.[k]; if (pb?.player) players.push({ ...pb.player, id: pb.playerId, teamId: pb.player.teamId }); }

// ---- each side's earlier games: real box scores and real play-by-play, re-pointed at these two teams
const past = {}; let pid = 880000;
const mkPast = (t, k) => { const id = ++pid, home = k % 2 === 0, opp = 70000 + k + (t === A ? 0 : 500), st = statsAll.length ? statsAll[k % statsAll.length] : null;
  const per = (st?.gameBoxScore?.periods || []).filter(p => !/^[HE]$/.test(String(p.label))), hs = per.reduce((x, p) => x + (+p.homeTeamScore || 0), 0), as = per.reduce((x, p) => x + (+p.awayTeamScore || 0), 0);
  past[id] = { id, home: home ? t : opp, away: home ? opp : t, other: k >= 100, st, feed: feeds.length ? feeds[k % feeds.length] : null, hs, as, at: new Date(Date.now() - (k + 1) * (SPORT === 'nfl' || SPORT === 'ncaaf' ? 7 : 3) * 864e5 - 3600e3).toISOString() };
  return id; };
const recent = { [A]: Array.from({ length: 8 }, (_, k) => mkPast(A, k)), [H]: Array.from({ length: 8 }, (_, k) => mkPast(H, k + 3)) };
if (solo) for (const t of [A, H]) for (let k = 0; k < 3; k++) recent[t].push(mkPast(t, 100 + k)); // three matches of ANOTHER player under the same flag
const tpid = (teamId, p) => (teamId === A || teamId === H ? (p.other ? 555000 + (teamId % 1000) : TPL[teamId]?.id) : 600000 + (teamId % 100000));
const tpl = (teamId, p) => { const id = tpid(teamId, p); return (teamId === A || teamId === H) && !p.other ? TPL[teamId] : { id, firstName: 'Other', lastName: 'Player' + (id % 1000), displayName: 'O. Player' + (id % 1000), teamId }; };
const meta = id => { const p = past[id]; return { id, sport: SPORT, season: G0.season, seasonType: 'regularseason', status: 'final', isClosed: true, gameEndDateTime: p.at, day: p.at.slice(0, 10), dateTime: p.at, homeTeamId: p.home, awayTeamId: p.away, homeTeamScore: p.hs, awayTeamScore: p.as,
  homeTeam: { id: p.home, key: p.home === A || p.home === H ? keyOf(p.home) : 'O' + (p.home % 1000), name: 'Opp' }, awayTeam: { id: p.away, key: p.away === A || p.away === H ? keyOf(p.away) : 'O' + (p.away % 1000), name: 'Opp' }, conference: G0.conference || null, additionalInfo: solo ? base.f.game.additionalInfo : undefined, ...(solo ? { homePlayerId: tpid(p.home, p), awayPlayerId: tpid(p.away, p), homePlayer: tpl(p.home, p), awayPlayer: tpl(p.away, p), homeTeam: p.home === A ? G0.awayTeam : p.home === H ? G0.homeTeam : { id: p.home, key: 'XXX', name: 'Elsewhere' }, awayTeam: p.away === A ? G0.awayTeam : p.away === H ? G0.homeTeam : { id: p.away, key: 'XXX', name: 'Elsewhere' } } : {}) }; };
const pastStats = id => { const p = past[id]; if (!p.st) return {}; const c = clone(p.st), tb = c.gameBoxScore.teamBoxScores, map = { [tb[0].teamId]: p.away, [tb[1].teamId]: p.home };
  for (const t of tb) t.teamId = map[t.teamId]; for (const b of c.playerBoxScores || []) b.teamId = map[b.teamId] ?? b.teamId; return c; };
const pastFeed = id => { const p = past[id]; if (!p.feed) return {}; const c = clone(p.feed), g = c.game, map = { [g.awayTeamId]: p.away, [g.homeTeamId]: p.home };
  for (const pl of c.plays || []) { pl.teamId = map[pl.teamId] ?? pl.teamId; if (pl.additionalInfo?.possessionTeamId != null) pl.additionalInfo.possessionTeamId = map[pl.additionalInfo.possessionTeamId] ?? pl.additionalInfo.possessionTeamId; }
  Object.assign(g, { id, awayTeamId: p.away, homeTeamId: p.home, status: 'final', isClosed: true, gameEndDateTime: p.at }, solo ? { homePlayerId: tpid(p.home, p), awayPlayerId: tpid(p.away, p) } : {}); return c; };
const logOf = pl => { const row = boxPlayers.find(b => b.playerId === pl) || (base.st?.playerBoxScores || []).find(b => b.playerId === pl); if (!row) return { playerBoxScores: [] };
  const full = (base.st?.playerBoxScores || []).find(b => b.playerId === pl) || row;
  return { playerBoxScores: (recent[row.teamId] || []).slice(0, 8).map((id, k) => { const p = past[id]; return { ...clone(full), id: 5e6 + k, gameId: id, played: true, didNotPlay: false, day: p.at.slice(0, 10), dateTime: p.at, homeTeamId: p.home, awayTeamId: p.away, homeTeamScore: p.hs, awayTeamScore: p.as, gameResultLabel: `${p.hs > p.as ? 'W' : 'L'} ${p.hs}-${p.as}` }; }), statsInfo: { stats: [] } }; };

// ---- the stand-in Claude: sport-typical answers built from the real teams and players
const PTS = { soccer: [1.4, 1.2], nba: [112, 108], wnba: [82, 79], ncaam: [74, 70], ncaaw: [68, 64], nfl: [24, 20], ncaaf: [28, 24], nhl: [3.1, 2.8], mlb: [4.4, 4.1], ncaabb: [6.2, 5.1], tennis: [13, 10] }[SPORT];
const KA = keyOf(A), KH = keyOf(H), NA = nameOf(A), NH = nameOf(H), tot = PTS[0] + PTS[1], big = tot > 30;
const half = v => (big ? Math.round(v) + 0.5 : Math.floor(v) + 0.5);
const MARKET = { pts: 'Points', reb: 'Rebounds', ast: 'Assists', '3fg': 'Threes', sot: 'Shots on Target', pass: 'Passes', goal: 'Goals', chance: 'Shots', sog: 'Shots on Goal', 'sv/s': 'Saves', pyds: 'Passing Yards', ruyds: 'Rushing Yards', rec: 'Receptions', reyds: 'Receiving Yards', 'h/ab': 'Hits', tb: 'Total Bases', k: 'Strikeouts', rbi: 'RBIs', tkl: 'Tackles', hits: 'Hits', blk: 'Blocks', stl: 'Steals', 'c/att': 'Completions', car: 'Carries', save: 'Saves' };
const num = v => { const m = /^(-?\d+(?:\.\d+)?)/.exec(String(v ?? '')); return m ? +m[1] : null; };
const stars = [A, H].flatMap(t => (base.st?.playerBoxScores || []).filter(b => b.teamId === t && b.player && (b.minutes || 0) > 0).sort((x, y) => (y.minutes || 0) - (x.minutes || 0)).slice(0, 4));
const props = [];
for (const b of stars) { const nm = `${b.player.firstName || ''} ${b.player.lastName || ''}`.trim(); let n = 0;
  for (const q of b.statValues || []) { const mk = MARKET[q.label], v = num(q.value); if (!mk || v == null || n >= 2) continue; n++; const line = Math.max(0.5, Math.floor(v * 0.8) + 0.5), over = n % 2 === 1;
    props.push({ player: nm, market: mk, line: String(line), pick: over ? 'over' : 'under', projection: over ? line + 1.2 : Math.max(0, line - 1.2), confidence: over ? 68 : 57, hit_rate: '6/10', alt_line: `${over ? 'Over' : 'Under'} ${over ? Math.max(0.5, line - 2) : line + 3}`, alt_confidence: 84, alt_hit_rate: '8/10', range_low: Math.max(0, line - 4), range_high: line + 6, reason: 'r', against: 'a', still_open: true, rechecked: false }); } }
const TP = (market, pick, confidence, team, counts = 'score', more = {}) => ({ market, pick, team, counts, confidence, projection: tot, alt_pick: '', alt_confidence: 0, reason: 'r', against: 'a', still_open: true, rechecked: false, ...more });
const sp = big ? 4.5 : 1.5;
const team_picks = [
  TP('Spread', `${KA} -${sp}`, 62, KA, 'score', { alt_pick: `${KA} +${sp}`, alt_confidence: 82 }),
  TP('Spread', `${NH} +${sp + (big ? 4 : 1)}`, 74, KH), TP('Spread', `${KH} +${sp + (big ? 4 : 1)}`, 74, KH),          // the other side, twice (one by key, one by name)
  TP('Moneyline', KA, 61, KA),
  TP(`Total ${big ? 'Points' : SPORT === 'mlb' || SPORT === 'ncaabb' ? 'Runs' : 'Goals'} (live line)`, `Over ${half(tot - (big ? 6 : 0.5))}`, 66, 'game', 'score', { alt_pick: `Over ${half(tot - (big ? 14 : 1.5))}`, alt_confidence: 85 }),
  TP('Total', `Under ${half(tot + (big ? 12 : 1.5))}`, 71, 'game'),                                                          // both sides of the total
  TP(`${KA} Team Total`, `Over ${half(PTS[0] - (big ? 4 : 0.6))}`, 64, KA), TP(`${NH} Team Total`, `Under ${half(PTS[1] + (big ? 6 : 1))}`, 67, KH),
  ...(SPORT === 'soccer' ? [TP('1st Half Result', 'Draw', 61, 'game'), TP('1st Half Total Goals', 'Under 1.5', 72, 'game'), TP('Both Teams to Score', 'Yes', 63, 'game'), TP('Double Chance', `${KA} or Draw`, 80, KA), TP('Total Corners', 'Over 8.5', 66, 'game', 'corners', { projection: 10.1 }), TP(`${KA} Corners`, 'Over 3.5', 70, KA, 'corners', { projection: 5.2 }), TP('Total Cards', 'Under 5.5', 68, 'game', 'cards', { projection: 4.1 }), TP('Asian Handicap', `${KA} -0.5`, 60, KA), TP(`${KH} Clean Sheet`, 'No', 74, KH), TP('2nd Half Total Goals', 'Over 0.5', 80, 'game')]
    : SPORT === 'nhl' ? [TP('Puck Line', `${KH} +1.5`, 76, KH), TP('2nd Period Total Goals', 'Over 1.5', 62, 'game'), TP('3rd Period Total', 'Under 2.5', 70, 'game'), TP('Total Shots on Goal', 'Over 58.5', 63, 'game', 'shots on goal', { projection: 61 }), TP(`${KA} Shots on Goal`, 'Over 28.5', 66, KA, 'shots on goal', { projection: 31 }), TP('Game Goes to Overtime', 'No', 78, 'game'), TP('Total Penalty Minutes', 'Under 14.5', 61, 'game', 'penalty minutes', { projection: 12 })]
    : SPORT === 'mlb' || SPORT === 'ncaabb' ? [TP('Run Line', `${KH} +1.5`, 72, KH), TP('First 5 Innings Total', 'Under 5.5', 66, 'game'), TP('First 5 Innings Run Line', `${KA} -0.5`, 60, KA), TP('Total Hits', 'Over 15.5', 62, 'game', 'hits', { projection: 17 }), TP('5th Inning Total', 'Under 0.5', 64, 'game'), TP('Extra Innings', 'No', 88, 'game')]
    : SPORT === 'nfl' || SPORT === 'ncaaf' ? [TP('1st Half Spread', `${NH} +3.5`, 67, KH), TP('1st Half Total', 'Over 20.5', 63, 'game'), TP('3rd Quarter Total', 'Under 10.5', 65, 'game'), TP('Total Touchdowns', 'Over 4.5', 64, 'game', 'touchdowns', { projection: 5.4 }), TP('Total Sacks', 'Under 5.5', 66, 'game', 'sacks', { projection: 4.2 }), TP(`${KA} First Downs`, 'Over 18.5', 62, KA, 'first downs', { projection: 20 }), TP('Game Goes to Overtime', 'No', 90, 'game')]
    : SPORT === 'tennis' ? [TP('Set Handicap', `${KA} -1.5`, 60, KA), TP('Total Games', 'Over 21.5', 66, 'game'), TP('1st Set Winner', KA, 64, KA), TP('Tiebreak in Match', 'Yes', 61, 'game')]
    : [TP('1st Half Spread', `${NH} +3.5`, 67, KH), TP('1st Half Total', `Over ${half(tot / 2 - 4)}`, 64, 'game'), TP('3rd Quarter Total', `Under ${half(tot / 4 + 4)}`, 63, 'game'), TP('Total Threes', 'Over 22.5', 62, 'game', 'threes', { projection: 24.5 }), TP('Total Rebounds', 'Under 92.5', 61, 'game', 'rebounds', { projection: 88 }), TP(`${KA} Assists`, 'Over 22.5', 63, KA, 'assists', { projection: 25 }), TP('Game Goes to Overtime', 'No', 92, 'game')]),
];
const projRows = stars.slice(0, 6).map(b => ({ player: `${b.player.firstName || ''} ${b.player.lastName || ''}`.trim(), team: keyOf(b.teamId), stats: (b.statValues || []).slice(0, 14).map(q => { const m = /^(\d+)\/(\d+)$/.exec(String(q.value)); return m ? { stat: String(q.label).toUpperCase(), value: +m[1], att: +m[2], low: 0, high: +m[2] } : { stat: String(q.label).toUpperCase(), value: num(q.value) ?? 0, low: 0, high: (num(q.value) ?? 0) * 1.6 + 1 }; }) }));
const reading = { summary: `${KA} ${PRE ? 'are the pick' : 'lead and should hold on'}.`, winner: { team: KA, win_probability: 61, projected_score: `${KA} ${PTS[0]} - ${KH} ${PTS[1]}` }, projected_points: { away: PTS[0], home: PTS[1] }, player_projections: projRows,
  poll_picks: [], period_points: [{ period: 'H1', away: PTS[0] / 2, home: PTS[1] / 2 }, { period: 'H2', away: PTS[0] / 2, home: PTS[1] / 2 }], team_stats: [{ team: KA, stat: 'corners', value: 5, low: 2, high: 8 }, { team: KH, stat: 'corners', value: 4, low: 2, high: 7 }], market_reads: [{ market: 'overtime', probability: 7, basis: 'b' }], key_factors: ['k'], risks: ['r'] };

(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'], executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1000 });
  const errs = [], real = [], unknown = {};
  p.on('pageerror', e => errs.push(String(e.stack || e).split('\n').slice(0, 3).join(' | ')));
  await p.setRequestInterception(true);
  p.on('request', r => {
    const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: `<!doctype html><html><head><title>${NA} vs ${NH} | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>game</h1><script>const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/${GID}/sport/${SPORT}/feed?x=1',{headers:{'Content-Type':'application/json','real-request-token':'tok','real-auth-info':'auth'}}),300);</script></body></html>` });
    if (!u.startsWith('https://web.realapp.com/')) return r.continue();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS' };
    if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' });
    const full = u.replace('https://web.realapp.com', ''), pth = full.split('?')[0]; real.push(r.method() + ' ' + pth);
    let body = {}, m;
    if ((m = /^\/games\/(\d+)\/sport\/\w+\/(light|stats|players|posts|feed|momentum|plays|gamelineup|teamselect|shotchart|scorebook|situational-insight)$/.exec(pth))) {
      const id = +m[1], what = m[2], mine = id === GID;
      if (what === 'light') body = { game: mine ? gameNow() : meta(id) };
      else if (what === 'stats') body = mine ? tonight : past[id] ? pastStats(id) : {};
      else if (what === 'players') body = { players };
      else if (what === 'posts') body = { posts: base.f.posts || [] };
      else if (what === 'feed') body = mine ? (/x=1/.test(full) ? { game: gameNow() } : { ...clone(base.f), game: gameNow() }) : past[id] ? pastFeed(id) : {};
      else body = {};
    } else if ((m = /^\/teams\/(\d+)\/sport\/\w+\/recentgames$/.exec(pth))) body = { games: (recent[+m[1]] || []).map(meta) };
    else if ((m = /^\/teams\/(\d+)\/sport\/\w+\/seasonfeed$/.exec(pth))) { const sf = sfeeds.find(s => s.statsInfo?.teamId === +m[1]) || sfeeds[0]; body = { games: [...(recent[+m[1]] || []).map(meta), { ...meta(recent[+m[1]]?.[0] || Object.keys(past)[0]), id: 990000 + +m[1] % 1000, status: 'scheduled', isClosed: false, gameEndDateTime: null, dateTime: new Date(Date.now() + 2 * 864e5).toISOString() }], statsInfo: sf?.statsInfo, statsInfoByConference: sf?.statsInfoByConference }; }
    else if ((m = /^\/teams\/(\d+)\/sport\/\w+\/schedule$/.exec(pth))) body = /season=/.test(full) && full.includes('season=' + G0.season) ? { schedule: { sections: [{ title: 'Season', items: (recent[+m[1]] || []).map(id => { const g = past[id], home = g.home === +m[1], us = home ? g.hs : g.as, them = home ? g.as : g.hs; return { type: 'game', gameId: id, status: 'final', outcome: us > them ? 'W' : us < them ? 'L' : 'D', scoreLabel: `${Math.max(us, them)}-${Math.min(us, them)}`, opponent: { id: home ? g.away : g.home }, venueLabel: home ? 'vs' : '@', dateLabel: g.at.slice(5, 10) }; }) }] } } : {};
    else if ((m = /^\/teams\/(\d+)\/sport\/\w+$/.exec(pth))) body = teamPages.find(t => t.team.id === +m[1]) || { team: { id: +m[1], key: keyOf(+m[1]), name: nameOf(+m[1]), city: 'City' } };
    else if ((m = /^\/players\/(\d+)\/sport\/\w+\/seasonfeed$/.exec(pth))) body = logOf(+m[1]);
    else if ((m = /^\/polls\/(\d+)$/.exec(pth))) body = polls[0] || {};
    else if ((m = /^\/tags\/(\d+)\/sport\/\w+\/info$/.exec(pth))) body = { tag: { id: +m[1], label: 'Tag ' + m[1], hashTag: 'tag' + m[1] }, count: 100 };
    else if (/^\/odds\/markets$/.test(pth)) body = { groups: [], markets: [{ id: 1, displayName: 'Spread', marketType: 'SPREAD', outcomes: [{ label: NA, formattedLine: `-${sp}` }, { label: NH, formattedLine: `+${sp}` }] }, { id: 2, displayName: 'Total', marketType: 'TOTAL', outcomes: [{ label: 'Over', formattedLine: String(half(tot)) }, { label: 'Under', formattedLine: String(half(tot)) }] }] };
    else if (/^\/comments\//.test(pth)) body = { comments: [{ plainText: `${NA} look sharp tonight` }] };
    else unknown[pth.replace(/\d+/g, '#')] = (unknown[pth.replace(/\d+/g, '#')] || 0) + 1;
    return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
  });
  await p.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('gm')||'{}');
    window.GM_getValue=(k,d)=>(k in window.__store?window.__store[k]:d); window.GM_setValue=(k,v)=>{window.__store[k]=v;try{sessionStorage.setItem('gm',JSON.stringify(window.__store))}catch(e){}};
    window.GM_deleteValue=(k)=>{delete window.__store[k]}; window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'audit'}}; window.__bodies=[];
    window.GM_xmlhttpRequest=(o)=>{ const body=JSON.parse(o.data); window.__bodies.push({system:String(body.system).slice(0,30),user:body.messages[0].content,url:o.url,method:o.method});
      const obj=/^You are a sharp/.test(body.system)?${JSON.stringify(reading)}:/^You turn a finished/.test(body.system)?${JSON.stringify({ team_picks, player_props: props })}:{picks:[]};
      setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:90000,output_tokens:6000},content:[{type:'text',text:JSON.stringify(obj)}]})}),300); };`);
  await p.evaluateOnNewDocument(script);
  await p.goto('https://www.realapp.com/AuditGame1');
  await p.evaluate(() => { GM_setValue('settings', { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 50, open: true, pinned: true, learn: true, minConf: 60 }); });
  await p.reload();
  const t0 = Date.now(); let got = false;
  while (Date.now() - t0 < 420000) { got = await p.evaluate(() => Object.keys(window.__store).some(k => /^pred:/.test(k) && window.__store[k] && window.__store[k].pred)); if (got) break; await new Promise(r => setTimeout(r, 1500)); }
  const panel = () => p.evaluate(() => { const h = document.getElementById('real-predictor'); const root = h && h.shadowRoot; return root ? root.textContent.replace(/\s+/g, ' ') : ''; });
  const click = tab => p.evaluate(tab => { const r = document.getElementById('real-predictor')?.shadowRoot; const b = r && [...r.querySelectorAll('[data-tab]')].find(x => x.dataset.tab === tab); if (b) b.click(); }, tab);
  await new Promise(r => setTimeout(r, 6000));
  const out = { sport: SPORT, game: `${KA} @ ${KH} (${GID})`, readSecs: Math.round((Date.now() - t0) / 1000), gotReading: got, panels: {} };
  for (const tab of ['team', 'props', 'players', 'polls', 'why']) { await click(tab); await new Promise(r => setTimeout(r, 500)); out.panels[tab] = await panel(); }
  await click('team');
  phase = 1; await new Promise(r => setTimeout(r, 14000)); // the game moves; a few live checks pass
  out.panels.teamLater = await panel(); await click('props'); await new Promise(r => setTimeout(r, 500)); out.panels.propsLater = await panel();
  const bodies = await p.evaluate(() => window.__bodies);
  const diag = await p.evaluate(() => window.__store.diag);
  out.claude = bodies.map(x => `${x.method} ${x.url} · ${x.system}`);
  out.notes = Object.values(diag?.items || {}).map(it => `[${it.kind}] ×${it.n} — ${it.detail}${it.samples?.[0] ? ' ‹' + it.samples[0].slice(17, 260) + '›' : ''}`);
  out.errors = errs; out.nonGet = real.filter(x => !/^GET /.test(x)); out.realCalls = real.length; out.unknown = unknown;
  const briefing = (bodies.find(x => /^You are a sharp/.test(x.system)) || {}).user || '';
  out.briefChars = briefing.length; out.sections = (briefing.match(/\n# [^\n(—]*/g) || []).map(x => x.slice(3).trim());
  out.briefOdd = (briefing.match(/[^\n]{0,70}(undefined|NaN|\[object Object\]|Infinity)[^\n]{0,50}/g) || []).slice(0, 12);
  out.panelOdd = Object.entries(out.panels).flatMap(([k, v]) => (v.match(/.{0,60}(undefined|NaN|\[object Object\]|Infinity).{0,40}/g) || []).slice(0, 4).map(x => `${k}: ${x}`));
  out.saved = await p.evaluate(() => { const k = Object.keys(window.__store).find(k => /^pred:/.test(k)); const v = k && window.__store[k]; return v ? { key: k, kind: v.kind, team: (v.pred.team_picks || []).map(t => `${t.market}: ${t.pick} ${t.confidence}${t.alt_pick ? ` | alt ${t.alt_pick} ${t.alt_confidence}` : ''}${t.bet ? ` {${t.bet.k} ${t.bet.d} ${t.bet.l}}` : ' {no bet}'}${t.closing ? ' CLOSING' : ''}${t.cut ? ' cut' : ''}`), props: (v.pred.player_props || []).length } : null; });
  fs.writeFileSync(path.join(OUT, `brief-${SPORT}.txt`), briefing); fs.writeFileSync(path.join(OUT, `report-${SPORT}.json`), JSON.stringify(out, null, 1));
  await p.screenshot({ path: path.join(OUT, `shot-${SPORT}.png`) });
  console.log(`== ${SPORT} ${out.game}: reading ${got ? 'made in ' + out.readSecs + 's' : 'NOT MADE'} · ${out.realCalls} Real calls, non-GET ${out.nonGet.length} · brief ${out.briefChars} chars, ${out.sections.length} sections · errors ${errs.length} · notes ${out.notes.length} · odd brief ${out.briefOdd.length} / panel ${out.panelOdd.length}`);
  for (const e of errs) console.log('   ERROR', e.slice(0, 400));
  for (const n of out.notes) console.log('   note', n.slice(0, 420));
  for (const o of [...out.briefOdd, ...out.panelOdd]) console.log('   odd', o.slice(0, 200));
  if (Object.keys(unknown).length) console.log('   unanswered:', Object.entries(unknown).map(([k, v]) => `${k}×${v}`).join(' ').slice(0, 500));
  await b.close();
})();
