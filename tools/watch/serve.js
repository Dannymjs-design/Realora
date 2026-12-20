// tools/watch/serve.js — "Real", answered from a collector's snapshots (collect.js's layout), for the watch harnesses (gameslist.js, games.js).
//
// Nothing here reads the network: every answer is a snapshot the collector took of Real's signed-out API (GET only), or a made-up empty
// answer ({}) counted as unknown. The layout (collect.js writes it):
//   WORK/snaps/<sport>_<id>/index.jsonl  lines {r, at, n, f}: round, capture time, endpoint name (feed, stats, light, players, plays), file
//   WORK/snaps/<sport>_<id>/<n>.<round>.json.gz, WORK/teams/<sport>_<team id>/… (team, seasonfeed, schedule), WORK/players/tennis_<id>/…
//   WORK/daylists/index.jsonl + <sport>_<day>.<round>.json.gz (Real's /home/{sport}/day/next?cohort=0&day=…)
//
// makeServe({ WORK, planGames, inject, seedAt, keepPlayers, footBall, cacheN }) → { snapOf, gameAt, dayListAt, teamFile, answerReal, … }
//   planGames   the plan's games ({ id, sport, start, … }) — a game's start is the plan's
//   inject      [{ sport, id, player: '<last name>' | '*top', at: ISO }]: that player served as Out from `at` (gameslist's late-news check)
//   seedAt      gameslist's seed: before a game's start, no elevens / lineups (stats {}) while the page clock is set back
//   keepPlayers a feed with no players (signed-out Real drops them once a game is on) is served with the newest players list captured
//               before it — the players Real's own page had (games.js; gameslist.js serves the feed as captured)
//   footBall    football: the ball (possessionTeamId, down, distanceToGo, yardsToEndzone) from tonight's newest play, put on the game as
//               Real's /light has it (signed out, /light is refused and the feed's game carries no additionalInfo) — the harness's
//               doctoring, flagged on the answer (S.doctored) so a dump says so
//   cacheN      parsed snapshots kept in memory (a feed is ~1 MB of JSON; default 160)
//   bf          a backfill of Real's own answers for past games (BF/games/<sport>/<id>.feed.json.gz + .stats.json.gz, BF/sched, BF/days —
//               backfill.js): every past game a reading asks for (its whole feed, Top plays, box, light, momentum built from the plays,
//               shotchart) answered from it, counted on tab.bf (asked / answered / notHeld by kind) and tab.bfMiss (ids not held);
//               the replayed games' schedules and team pages as of their (moved) start
//   replay      [{ sport, id, at }]: backfilled games replayed as if played from `at` (pre-game → in play — score, clock, period rows,
//               the plays so far, the team box from WORK/infra/recon.js where it rebuilds one — → final), listed on that day's list
//   momentum    'synth' (default: a past game's /momentum made from its plays) or 'none' (Real's answer with no momentum line)
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const clone = o => JSON.parse(JSON.stringify(o));
const startOf = g => Date.parse(g.dateTime || '') || 0;
const isFin = g => !!g && (g.isClosed === true || /final|closed|complete/i.test(String(g.status || '')));
const hoops = s => s === 'ncaam' || s === 'nba' || s === 'ncaaw';
const foot = s => s === 'nfl' || s === 'ncaaf';
const gameKey = g => `${g.sport}:${g.id}`;

function makeServe(o) {
  const WORK = o.WORK, planGames = o.planGames || [], seedAt = o.seedAt || null, keepPlayers = !!o.keepPlayers, footBall = !!o.footBall, CACHE_N = +o.cacheN || 160;
  const BFX = o.bf ? require('./backfill.js').makeBackfill({ BF: o.bf, replay: o.replay || [], momentum: o.momentum || 'synth' }) : null; // (the lead's backfill: past games' whole feed and final box, schedules; backfilled games replayed live)
  const ixCache = new Map(), fileCache = new Map();
  function ixOf(dir) {
    const f = path.join(WORK, dir, 'index.jsonl'); if (!fs.existsSync(f)) return [];
    const sz = fs.statSync(f).size, c = ixCache.get(f); if (c && c.sz === sz) return c.v;
    const v = fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => { try { const e = JSON.parse(l); e.t = Date.parse(e.at); return e; } catch { return null; } }).filter(Boolean);
    ixCache.set(f, { sz, v }); return v;
  }
  function readGz(dir, file) {
    const f = path.join(WORK, dir, file);
    if (fileCache.has(f)) { const v = fileCache.get(f); fileCache.delete(f); fileCache.set(f, v); return v; } // (most recently used last)
    let v = null; try { v = JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString()); } catch { v = null; }
    while (fileCache.size >= CACHE_N) fileCache.delete(fileCache.keys().next().value);
    fileCache.set(f, v); return v;
  }
  /** The newest capture of `name` at or before t (else the first one, `early`). → { v, early, at } | null */
  function snapOf(dir, name, t) {
    const es = ixOf(dir).filter(e => e.n === name); if (!es.length) return null;
    let e = null; for (const x of es) if (x.t <= t) e = x;
    const early = !e; if (!e) e = es[0];
    return { v: readGz(dir, e.f), early, at: e.at, r: e.r };
  }
  /** The newest round of any capture of a game at or before t (−1: none yet). */
  const roundOf = (sport, id, t) => { let r = -1; for (const e of ixOf(`snaps/${sport}_${id}`)) if (e.t <= t && e.r > r) r = e.r; return r; };
  /** A game served as it was before its start (the harness's doctoring for gameslist's seed: no capture from then). */
  function preGame(g0) {
    const g = clone(g0), sp = g.sport;
    Object.assign(g, { status: 'scheduled', isClosed: false, gameEndDateTime: null, closedAt: null, activeRun: null, largestLead: null, leadChanges: null, updatedAt: null,
      awayTeamScore: hoops(sp) ? 0 : null, homeTeamScore: hoops(sp) ? 0 : null, period: 1,
      periodName: sp === 'nhl' ? '1st' : sp === 'soccer' ? 'H1' : sp === 'tennis' ? 'Set 1' : null, timeRemainingMinutes: sp === 'nhl' ? 20 : 0, timeRemainingSeconds: 0 });
    if (g.additionalInfo && typeof g.additionalInfo === 'object') { const ai = g.additionalInfo; for (const s of ['awayScoreInfo', 'homeScoreInfo']) if (ai[s]) ai[s] = { ...ai[s], setScores: [], gameScore: null, isServing: false }; delete ai.possessionTeamId;
      if (foot(sp)) for (const k of ['down', 'distanceToGo', 'yardsToEndzone', 'yardLine', 'fieldPosition']) delete ai[k]; }
    if (g.display) g.display = { ...g.display, isClutchTime: false };
    return g;
  }
  /** (keepPlayers) the newest feed at or before t that lists players — its players */
  const plMemo = new Map();
  function playersBefore(dir, t) {
    const es = ixOf(dir).filter(e => e.n === 'feed' && e.t <= t), k = `${dir}|${es.length}`;
    if (plMemo.has(k)) return plMemo.get(k);
    let out = null;
    for (let i = es.length - 1; i >= 0 && !out; i--) { const v = readGz(dir, es[i].f); if (v && Array.isArray(v.players) && v.players.length) out = v.players; }
    if (!out) for (const e of ixOf(dir).filter(e => e.n === 'feed')) { const v = readGz(dir, e.f); if (v && Array.isArray(v.players) && v.players.length) { out = v.players; break; } } // (none before: the first that has them)
    plMemo.set(k, out); if (plMemo.size > 400) plMemo.delete(plMemo.keys().next().value);
    return out;
  }
  /** (footBall) tonight's newest play that names the ball: { possessionTeamId, down, distanceToGo, yardsToEndzone } | null */
  function ballOf(feed, id) {
    const ps = (feed.plays || []).filter(p => p && (p.gameId == null || +p.gameId === +id));
    let best = null, bk = -Infinity;
    for (const p of ps) {
      const ai = p.additionalInfo && typeof p.additionalInfo === 'object' ? p.additionalInfo : p;
      const down = +(ai.down ?? p.down), dist = ai.distanceToGo ?? p.distanceToGo, yte = ai.yardsToEndzone ?? p.yardsToEndzone, team = ai.possessionTeamId ?? p.possessionTeamId ?? p.teamId;
      if (!(down >= 1 && down <= 4) || team == null) continue;
      const k = +(p.sequence ?? p.playSequence ?? 0) || Date.parse(p.dateTime || p.createdAt || '') || 0;
      if (k > bk) { bk = k; best = { possessionTeamId: +team, down, ...(dist != null ? { distanceToGo: +dist } : {}), ...(yte != null ? { yardsToEndzone: +yte } : {}) }; }
    }
    return best;
  }
  /** One game at time t: { G, feed, stats, pre (doctored), fin, doctored } */
  function gameAt(sport, id, t) {
    if (BFX && BFX.isReplay(sport, id)) return BFX.stateAt(sport, id, t); // (a backfilled game replayed live, shifted onto the run's clock)
    const dir = `snaps/${sport}_${id}`, fs0 = snapOf(dir, 'feed', t); if (!fs0 || !fs0.v) return null;
    let feed = fs0.v; const st = snapOf(dir, 'stats', t); let stats = st && st.v || {};
    const pg = planGames.find(x => x.sport === sport && +x.id === +id), start = pg ? Date.parse(pg.start) : startOf(feed.game);
    let pre = false; const doctored = [];
    if (t < start && feed.game && feed.game.status !== 'scheduled') { pre = true; feed = { ...feed, game: preGame(feed.game), plays: [], matchPlayerBoxScores: [] }; stats = {}; }
    else if (t < start - 75 * 60000 && seedAt && t < Date.now() - 60000) stats = {}; // (seed: no elevens / lineups before their time)
    if (keepPlayers && !(feed.players || []).length) { const pl = playersBefore(dir, t); if (pl) { feed = { ...feed, players: pl }; doctored.push('players list from an earlier capture'); } }
    if (footBall && foot(sport) && !pre && feed.game && feed.game.status !== 'scheduled' && !isFin(feed.game)) {
      const ai0 = feed.game.additionalInfo && typeof feed.game.additionalInfo === 'object' ? feed.game.additionalInfo : {};
      if (ai0.down == null) { const b = ballOf(feed, id); if (b) { feed = { ...feed, game: { ...feed.game, additionalInfo: { ...ai0, ...b } } }; doctored.push('the ball from tonight\'s newest play'); } }
    }
    const inj = injFor(sport, id, t, feed);
    if (inj.length) { feed = { ...feed, players: (feed.players || []).map(p => inj.includes(p.id) ? { ...p, injuryStatus: 'Out' } : p) }; doctored.push('a player served as Out'); }
    return { G: feed.game, feed, stats, pre, fin: isFin(feed.game), doctored, feedAt: fs0.at, statsAt: st && st.at };
  }
  /* the late-news injections */
  const INJ = (o.inject || []).map(x => ({ ...x, t: Date.parse(x.at) }));
  const injResolved = new Map();
  let topOf = null; // (the stand-in's players: set by useStandIn)
  function injFor(sport, id, t, feed) {
    const out = [];
    for (const x of INJ) { if (x.sport !== sport || +x.id !== +id || t < x.t) continue;
      const k = `${sport}:${id}:${x.player}`; let pid = injResolved.get(k);
      if (pid == null) { if (x.player === '*top') pid = topOf ? topOf(sport, feed) || 0 : 0; else { const p = (feed.players || []).find(p => p.lastName === x.player); pid = p ? p.id : 0; } injResolved.set(k, pid); }
      if (pid) out.push(pid); }
    return out;
  }
  function dayListAt(sport, day, t) {
    const s = snapOf('daylists', `${sport}_${day}`, t);
    const j = s && s.v ? clone(s.v) : { content: { day, games: [] } }; if (!j.content) j.content = { day, games: [] }; if (!Array.isArray(j.content.games)) j.content.games = [];
    const gs = j.content.games;
    for (let i = 0; i < gs.length; i++) { const x = gs[i]; if (Date.parse(x.dateTime) > t && x.status !== 'scheduled') gs[i] = preGame(x); }
    if (BFX) for (const g of BFX.replayOn(sport, day, t)) if (!gs.some(x => +x.id === +g.id)) gs.push(g); // (the replayed games, on the day they are shifted to)
    return j;
  }
  /** A team page: the newest capture at or before t, else the first one (a team read again for a later game is served as it was then). */
  function teamFile(sport, tid, name, t = Infinity) { const s = snapOf(`teams/${sport}_${tid}`, name, t); return s ? s.v : null; }
  /* Real's lines (numbers only) for the game: the lines the stand-in's picks use */
  let picksOf = null; const mkMemo = new Map();
  function marketsFor(sport, id, t) {
    const mk0 = `${sport}:${id}:${Math.floor(t / 60000)}`; if (mkMemo.has(mk0)) return mkMemo.get(mk0);
    const p = picksOf ? picksOf(sport, id, t) : null; if (!p) return { groups: [], markets: [] };
    let k = 0; const mk = (name, outs) => ({ id: ++k, displayName: name, marketType: 'X', outcomes: outs.map(([label, line]) => ({ label, formattedLine: line == null ? '' : String(line) })) });
    const ms = [];
    for (const x of p.team_picks) { const m = /^(Over|Under) ([\d.]+)$/.exec(x.pick), s = /^(\S+) ([+-][\d.]+)$/.exec(x.pick);
      if (m) ms.push(mk(x.market, [['Over', m[2]], ['Under', m[2]]])); else if (s) ms.push(mk(x.market, [[s[1], s[2]]])); else ms.push(mk(x.market, [[x.pick, null]])); }
    for (const x of p.player_props) ms.push(mk(`${x.player} ${x.market}`, [['Over', x.line], ['Under', x.line]]));
    const out = { groups: [], markets: ms }; mkMemo.set(mk0, out); if (mkMemo.size > 300) mkMemo.delete(mkMemo.keys().next().value);
    return out;
  }
  /** (1.70.8) A made-up "0 games" split in Real's shape: the sport's usual rows, every value "-". */
  function emptySplit(sport) {
    const L = /^(nba|wnba|ncaam|ncaaw)$/.test(sport) ? ['pts', 'reb', 'ast', 'stl', 'blk', '3pm', 'min'] : sport === 'nhl' ? ['g', 'a', 'pts', 'sog', 'pim', 'toi'] : sport === 'soccer' ? ['g', 'a', 'sh', 'sot', 'min'] : /^(nfl|ncaaf)$/.test(sport) ? ['pyds', 'ptd', 'ruyds', 'rec', 'recyds', 'td'] : ['pts'];
    const row = (l, i) => ({ type: String(i + 1), label: l, isPercentage: false, value: '-' });
    return { totalStats: L.map(row), averageStats: L.map(row), firstSectionTitle: 'Averages · 0 games', secondSectionTitle: 'Totals', disclaimer: null, statEducationText: 'Press a stat to learn more' };
  }
  /** One of Real's GETs, answered (tab: the harness's counters — unknown, dayReads). */
  function answerReal(tab, full, t) {
    const pth = full.split('?')[0]; let m;
    if (BFX) { const a = BFX.answer(tab, full, t, (sp, id) => !!snapOf(`snaps/${sp}_${id}`, 'feed', t)); if (a !== undefined) return a; } // (a past game, a replayed one, a schedule by season: the backfill)
    if ((m = /^\/games\/(\d+)\/sport\/(\w+)\/(light|stats|players|posts|feed|plays|momentum|gamelineup|teamselect|shotchart|scorebook|situational-insight)$/.exec(pth))) {
      const id = +m[1], sp = m[2], what = m[3], S = gameAt(sp, id, t);
      if (!S) return {};
      if (what === 'light') return { game: S.G };
      if (what === 'stats') return S.stats || {};
      if (what === 'players') return { players: S.feed.players || [] };
      if (what === 'posts') return { posts: S.feed.posts || [] };
      if (what === 'feed') return /[?&]x=1/.test(full) ? { game: S.G } : S.feed;
      if (what === 'plays') return { plays: (S.feed.plays || []).slice(0, 15) };
      return {};
    }
    if ((m = /^\/home\/(\w+)\/day\/next$/.exec(pth))) { tab.dayReads = (tab.dayReads || 0) + 1; return dayListAt(m[1], (/[?&]day=([\d-]+)/.exec(full) || [])[1], t); }
    if ((m = /^\/games\/(\w+)\/day\/(\d{4}-\d\d-\d\d)$/.exec(pth))) { // the day's games of a sport (TODAY IN THIS COMPETITION, the pool's past days): Real's own answer
      // where a collector had one (signed out it has none), else the games of Real's home list of that day as it stood at t
      const own = snapOf('daylists', `g_${m[1]}_${m[2]}`, t); if (own && own.v && Array.isArray(own.v.games)) return own.v;
      if (snapOf('daylists', `${m[1]}_${m[2]}`, t)) { const j = dayListAt(m[1], m[2], t); tab.notes = tab.notes || []; if (!tab.dayGames) { tab.dayGames = 1; tab.notes.push(`/games/{sport}/day/{day} answered from Real's home list of that day (signed out Real refuses it)`); } return { games: (j.content && j.content.games) || [] }; }
      const u = pth.replace(/\d+/g, '#'); tab.unknown = tab.unknown || {}; tab.unknown[u] = (tab.unknown[u] || 0) + 1; return {};
    }
    if ((m = /^\/teams\/(\d+)\/sport\/(\w+)\/recentgames$/.exec(pth))) { const sf = teamFile(m[2], m[1], 'seasonfeed', t); return { games: ((sf && sf.games) || []).filter(g => isFin(g) && startOf(g) < t).slice(0, 12) }; }
    if ((m = /^\/teams\/(\d+)\/sport\/(\w+)\/(seasonfeed|schedule)$/.exec(pth))) return teamFile(m[2], m[1], m[3], t) || {};
    if ((m = /^\/teams\/(\d+)\/sport\/(\w+)$/.exec(pth))) return teamFile(m[2], m[1], 'team', t) || {};
    if ((m = /^\/players\/(\d+)\/sport\/tennis(\/seasonfeed)?$/.exec(pth))) { const s = snapOf(`players/tennis_${m[1]}`, m[2] ? 'seasonfeed' : 'player', t); return s ? s.v : (m[2] ? { playerBoxScores: [] } : {}); }
    if (/^\/players\/\d+\/sport\/\w+\/seasonfeed$/.test(pth)) return { playerBoxScores: [] };
    if ((m = /^\/polls\/(\d+)$/.exec(pth))) return {};
    // (1.70.8) a player's split the recordings don't hold: Real always answers a split with its whole shape, and for a player with no game in it
    // "Averages · 0 games" with its usual rows at "-" (the lead's probe, signed out) — made up here in that shape, never a captured answer
    if (/^\/playerstretch\/\d+\/stats$/.test(pth)) return emptySplit(new URLSearchParams(full.split('?')[1] || '').get('sport'));
    if (/^\/tags\/(\d+)\/sport\/\w+\/info$/.test(pth)) { const id = +/\/tags\/(\d+)/.exec(pth)[1]; return { tag: { id, label: 'Tag ' + id, hashTag: 'tag' + id }, count: 100 }; }
    if (/^\/odds\/markets$/.test(pth)) { const q = new URLSearchParams(full.split('?')[1] || ''); return marketsFor(q.get('sport'), +q.get('gameId'), t); }
    if (/^\/comments\//.test(pth)) return { comments: [] };
    if (/^\/livefeed\//.test(pth)) return { plays: [] };
    const u = pth.replace(/\d+/g, '#'); tab.unknown = tab.unknown || {}; tab.unknown[u] = (tab.unknown[u] || 0) + 1;
    return {};
  }
  /** the stand-in Claude's picks (Real's lines) and players (the '*top' injection) */
  function useStandIn(si) { picksOf = (sp, id, t) => si.standIn('picks', sp, id, t); topOf = (sp, feed) => si.topPlayer(sp, feed); }
  return { ixOf, readGz, snapOf, roundOf, preGame, gameAt, dayListAt, teamFile, marketsFor, answerReal, useStandIn, INJ, BFX };
}
/** A game page's address on www.realapp.com: 8–16 letters and digits, as Real's own short codes are (the panel reads no other page as a game's). */
function pagePath(sport, id) {
  let s = `w${sport}${id}`.replace(/[^A-Za-z0-9]/g, '');
  if (s.length > 16) s = `w${sport.slice(0, 3)}${(+id).toString(36)}`.slice(0, 16);
  while (s.length < 8) s += 'x';
  return '/' + s;
}
/** "Dec 18, 2026" (Eastern), as Real's page title writes a game's date */
const titleDate = ms => new Date(ms).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric' });
module.exports = { makeServe, pagePath, titleDate, isFin, startOf, hoops, foot, clone, gameKey };
