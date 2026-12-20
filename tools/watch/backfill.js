// tools/watch/backfill.js — "Real" for past games and replayed games, answered from a backfill of Real's own answers (serve.js uses it
// when given `bf`). Nothing here reads the network.
//
// The backfill's layout (written by tools/replay/fetch.js; Real's raw answers, gzipped — never kept in the repository):
//   BF/games/<sport>/<id>.feed.json.gz   Real's whole feed of a finished game (feed?version=2&view=all&viewFrame=default): game, plays, players…
//   BF/games/<sport>/<id>.stats.json.gz  its final box (/stats)
//   BF/games/<sport>/_chosen.json        [{ id, at (start), a, h, … }] the finals chosen
//   BF/sched/<sport>/<teamId>_<season>.json.gz  a side's schedule of a season (/teams/{id}/sport/{s}/schedule?season=)
//   BF/days/<sport>/<YYYY-MM-DD>.json.gz Real's day list of a past day (/home/{sport}/day/next?cohort=0&day=)
//
// What it answers (answer(tab, path, t, inSnaps) → the answer, or undefined: not the backfill's — serve.js answers it as before):
//   a past game (not one the collector's snapshots hold): /feed (view=all: Real's whole feed as fetched; view=top: the same feed's plays Real
//   marks visibleInGameFeed — the harness's stand-in for Real's "Top plays" view, which the backfill did not fetch), /stats (the final box),
//   /plays (the newest 15, as Real's /plays), /light ({ game }), /momentum (the harness's doctoring, momentum='synth': Real's momentum shape —
//   scrubFrames (the score each minute of play), momentumAxis (the periods), momentumEvents (goals, touchdowns, field goals) — built from
//   the feed's plays; momentum='none': { game } alone, Real's answer for a game it has no momentum line for — so the panel builds the game's
//   timeline from the box: periodSummary), /players ({ players } of the feed), /shotchart and /scorebook ({ shots: [] } / {}: not fetched).
//   A schedule by season from BF/sched (else undefined: the collector's team page as before).
//   A replayed game (replay: [{ sport, id, at: ISO }]): the backfilled final replayed on the run's clock, its start moved to `at` — before it
//   as scheduled (the score, the box, the plays taken off), in play as at the moment its game clock has reached (the plays up to it, the
//   score and period of the newest of them, the clock run on, the box's period rows from the plays — no team or player box: the backfill holds
//   the final box only, and a box from the end would tell the panel the future), final once its end is reached (the whole feed and box).
//   Its sides' pages: the team from the game, recentgames / seasonfeed from the backfill's day lists before its original start, schedules cut
//   at its original start. Every doctoring is listed in `doctored` / tab.notes.
// Counters on the tab: tab.bf[kind] = { asked, answered } for every past-game read (kind: feed-all, feed-top, stats, momentum, plays, …) and
// tab.bfMiss — the past games asked for that the backfill does not hold (with their sport).
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const clone = o => JSON.parse(JSON.stringify(o));
const eDay = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
// [regulation periods, a period's minutes, an overtime's minutes]
const REG = { nba: [4, 12, 5], wnba: [4, 10, 5], ncaaw: [4, 10, 5], ncaam: [2, 20, 5], nfl: [4, 15, 10], ncaaf: [4, 15, 15], nhl: [3, 20, 5], soccer: [2, 45, 15] };
const ORD = ['1st', '2nd', '3rd', '4th', 'OT'];
const perName = (sp, p) => (sp === 'soccer' ? `H${p}` : sp === 'nba' || sp === 'wnba' ? (p <= 4 ? `Q${p}` : 'OT') : sp === 'ncaam' || sp === 'ncaaw' ? String(p) : ORD[Math.min(4, p - 1)]);

function makeBackfill(o) {
  const BF = o.BF, momentum = o.momentum || 'synth';
  const cache = new Map(), N = 120;
  function rd(file) {
    if (cache.has(file)) { const v = cache.get(file); cache.delete(file); cache.set(file, v); return v; }
    let v = null; try { v = JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString()); } catch { v = null; }
    while (cache.size >= N) cache.delete(cache.keys().next().value);
    cache.set(file, v); return v;
  }
  const gFile = (sp, id, k) => path.join(BF, 'games', sp, `${id}.${k}.json.gz`);
  const has = (sp, id) => fs.existsSync(gFile(sp, id, 'feed'));
  const feedOf = (sp, id) => rd(gFile(sp, id, 'feed')), statsOf = (sp, id) => rd(gFile(sp, id, 'stats'));
  /** A replayed game's players list: the backfill's feed holds none (a finished game's), so it is made from its final box's players —
   *  each with his team, position and Real's rank order (the harness's doctoring: before the game Real lists them with their rankings). */
  const plMade = new Map();
  function playersOf(sp, id) {
    const k = `${sp}:${id}`; if (plMade.has(k)) return plMade.get(k);
    const F = feedOf(sp, id); let out = (F && Array.isArray(F.players) && F.players.length) ? F.players : null;
    if (!out) { const S = statsOf(sp, id); out = ((S && S.playerBoxScores) || []).filter(b => b && b.player && b.player.id != null).map(b => ({ ...b.player, teamId: b.teamId ?? b.player.teamId, position: b.position || b.player.position || null, gameId: +id, injuryStatus: null, rankings: { playerId: b.player.id, sport: sp, primaryRanking: b.rankOrder ?? null } })); }
    plMade.set(k, out); return out;
  }
  const chosenMemo = {};
  const chosen = sp => chosenMemo[sp] || (chosenMemo[sp] = (() => { try { return new Map(JSON.parse(fs.readFileSync(path.join(BF, 'games', sp, '_chosen.json'), 'utf8')).map(x => [+x.id, x])); } catch { return new Map(); } })());
  const daysMemo = {};
  /** every game of the backfill's day lists of a sport (id → Real's game object) */
  function dayGames(sp) {
    if (daysMemo[sp]) return daysMemo[sp];
    const out = new Map(), dir = path.join(BF, 'days', sp);
    try { for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json.gz')).sort()) { const j = rd(path.join(dir, f)); for (const g of (j && j.content && j.content.games) || []) if (g && g.id != null) out.set(+g.id, g); } } catch { /* none */ }
    return (daysMemo[sp] = out);
  }
  /* ---------------------------------------------------------------- a game's plays on a game clock */
  const plMemo = new Map();
  /** → { plays (oldest first, each with g: seconds of play when it happened), G (the whole game's seconds), P } */
  function timeline(sp, id) {
    const k = `${sp}:${id}`; if (plMemo.has(k)) return plMemo.get(k);
    const F = feedOf(sp, id); const [P, L, OT] = REG[sp] || [4, 12, 5];
    const raw = ((F && F.plays) || []).slice().sort((x, y) => (+x.sequence || 0) - (+y.sequence || 0));
    const gOf = p => { const per = +p.period || 1, rem = (+p.timeRemainingMinutes || 0) * 60 + (+p.timeRemainingSeconds || 0);
      if (sp === 'soccer') return rem; // (soccer's clock counts up: the minute itself)
      return per <= P ? (per - 1) * L * 60 + L * 60 - rem : P * L * 60 + (per - P - 1) * OT * 60 + OT * 60 - rem; };
    const noClock = sp !== 'soccer' && raw.filter(p => !(+p.timeRemainingMinutes) && !(+p.timeRemainingSeconds)).length > raw.length / 2;
    let plays;
    if (noClock) { // (a feed whose plays carry no clock — college football's: each spread evenly over its own period, in order)
      const byP = {}; for (const p of raw) (byP[+p.period || 1] = byP[+p.period || 1] || []).push(p);
      plays = raw.map(p => { const per = +p.period || 1, arr = byP[per], i = arr.indexOf(p), len = (per <= P ? L : OT) * 60, x0 = per <= P ? (per - 1) * L * 60 : P * L * 60 + (per - P - 1) * OT * 60; return { ...p, g: x0 + (i + 1) / (arr.length + 1) * len }; });
    } else { let prev = 0; plays = raw.map(p => { const g = Math.max(prev, gOf(p)); prev = g; return { ...p, g }; }); }
    const G = Math.max(P * L * 60, plays.length ? plays[plays.length - 1].g : 0);
    const v = { plays, G, P, L, OT }; plMemo.set(k, v); if (plMemo.size > 200) plMemo.delete(plMemo.keys().next().value);
    return v;
  }
  /** The score at game-second x: the newest play at or before it that carries both scores. */
  const scoreAt = (TL, x) => { let a = 0, h = 0; for (const p of TL.plays) { if (p.g > x) break; if (p.awayTeamScore != null && p.homeTeamScore != null) { a = +p.awayTeamScore; h = +p.homeTeamScore; } } return [a, h]; };
  /** the period and its clock at game-second x */
  function clockAt(sp, TL, x) {
    const { P, L, OT } = TL; const reg = P * L * 60;
    if (sp === 'soccer') { const m = Math.floor(x / 60); return { period: x < (L + 1) * 60 ? 1 : 2, min: m, sec: Math.floor(x - m * 60) }; }
    let per, rem;
    if (x < reg) { per = Math.floor(x / (L * 60)) + 1; rem = per * L * 60 - x; } else { const k = Math.floor((x - reg) / (OT * 60)); per = P + 1 + k; rem = reg + (k + 1) * OT * 60 - x; }
    rem = Math.max(0, Math.round(rem)); return { period: per, min: Math.floor(rem / 60), sec: rem % 60 };
  }
  /* ---------------------------------------------------------------- past games (final) */
  /** Real's momentum shape built from the feed's plays (the harness's doctoring — see the head). */
  function momentumOf(sp, id, G, upTo = Infinity) {
    const TL = timeline(sp, id), tot = TL.G, { P, L, OT } = TL;
    if (momentum === 'none') return { game: G };
    const fr = []; for (let x = 0; x <= Math.min(tot, upTo); x += 60) { const [a, h] = scoreAt(TL, x); fr.push({ x: +(x / tot).toFixed(3), awayScore: a, homeScore: h }); }
    const ax = [];
    if (sp === 'soccer') { ax.push({ label: 'KO', x: 0 }, { label: 'HT', x: 50 }, { label: 'FT', x: 100 }); }
    else { const per = Math.max(P, ...TL.plays.map(p => +p.period || 1)); for (let p = 1; p <= per; p++) { const x0 = p <= P ? (p - 1) * L * 60 : P * L * 60 + (p - P - 1) * OT * 60; ax.push({ label: p <= P ? (sp === 'nhl' ? `P${p}` : sp === 'ncaam' ? `H${p}` : `Q${p}`) : (p === P + 1 ? 'OT' : `${p - P}OT`), x: +(100 * x0 / tot).toFixed(4) }); } }
    const evT = p => { const pts = +p.points || 0; if (!pts || !p.teamId) return null; if (sp === 'nhl' || sp === 'soccer') return 'goal'; if (sp === 'nfl' || sp === 'ncaaf') return pts >= 6 ? 'touchdown' : pts === 3 ? 'field goal' : pts === 2 ? 'safety' : null; return null; };
    const momentumEvents = TL.plays.filter(p => p.g <= upTo && evT(p)).map(p => ({ type: evT(p), x: +(p.g / tot).toFixed(4), teamId: p.teamId, period: +p.period || null, totalTimeSec: Math.round(p.g) }));
    return { game: G, momentumInfo: { scrubFrames: fr, momentumAxis: ax, momentum: [], momentumEvents } };
  }
  function pastAnswer(tab, sp, id, what, full) {
    const kind = what === 'feed' ? (/view=top/.test(full) ? 'feed-top' : /[?&]x=1/.test(full) ? 'feed-game' : 'feed-all') : what;
    const c = (tab.bf = tab.bf || {})[kind] = (tab.bf[kind] || { asked: 0, answered: 0 }); c.asked++;
    if (!has(sp, id)) { c.notHeld = (c.notHeld || 0) + 1; tab.bfMiss = tab.bfMiss || {}; (tab.bfMiss[sp] = tab.bfMiss[sp] || new Set()).add(+id); return undefined; }
    const F = feedOf(sp, id); if (!F || !F.game) return undefined;
    let out;
    if (kind === 'feed-all') out = F;
    else if (kind === 'feed-top') { out = { ...F, plays: (F.plays || []).filter(p => p.visibleInGameFeed === true) }; noteOnce(tab, 'top', "a past game's Top plays view answered with the plays its whole feed marks visibleInGameFeed (the backfill fetched view=all only)"); }
    else if (kind === 'feed-game') out = { game: F.game };
    else if (what === 'stats') { out = statsOf(sp, id); if (!out) return undefined; }
    else if (what === 'light') out = { game: F.game };
    else if (what === 'plays') out = { plays: (F.plays || []).slice(0, 15) };
    else if (what === 'players') out = { players: F.players || [] };
    else if (what === 'momentum') { out = momentumOf(sp, id, F.game); noteOnce(tab, 'mom', momentum === 'none' ? "a past game's /momentum answered { game } alone (Real's answer with no momentum line): its timeline from the box" : "a past game's /momentum built from its feed's plays (scrub frames a minute apart, the periods, goals / touchdowns) — the backfill holds no momentum answers"); }
    else if (what === 'shotchart') out = { shots: [] };
    else return undefined;
    c.answered++; return out;
  }
  const noteOnce = (tab, k, s) => { tab.bfNoted = tab.bfNoted || {}; if (tab.bfNoted[k]) return; tab.bfNoted[k] = 1; (tab.notes = tab.notes || []).push(s); };
  /* ---------------------------------------------------------------- replayed games */
  const RP = new Map(); // `${sport}:${id}` → { sport, id, shift, orig }
  for (const r of o.replay || []) { const F = feedOf(r.sport, r.id); if (!F || !F.game) continue; const orig = Date.parse(F.game.dateTime); RP.set(`${r.sport}:${+r.id}`, { sport: r.sport, id: +r.id, orig, shift: Date.parse(r.at) - orig, at: Date.parse(r.at) }); }
  const isReplay = (sp, id) => RP.has(`${sp}:${+id}`);
  const shiftIso = (s, d) => (s ? new Date(Date.parse(s) + d).toISOString() : s);
  function shiftG(G, d) { const g = clone(G); for (const k of ['dateTime', 'gameEndDateTime', 'closedAt', 'updatedAt', 'postProcessedAt']) if (g[k]) g[k] = shiftIso(g[k], d); g.day = eDay(Date.parse(g.dateTime)); return g; }
  /** the team ids of replayed games, each with the earliest original start among them (the cut for its pages) */
  const cutOf = new Map(); for (const r of RP.values()) { const F = feedOf(r.sport, r.id); for (const t of [F.game.awayTeamId, F.game.homeTeamId]) { const k = `${r.sport}:${t}`; cutOf.set(k, Math.min(cutOf.get(k) ?? Infinity, r.orig)); } }
  const LONG = { nba: 150, wnba: 130, ncaam: 130, ncaaw: 130, nhl: 160, nfl: 200, ncaaf: 220, soccer: 115 }; // (minutes: an end Real stamped later — a soccer final post-processed weeks on — is capped here)
  const endOf = (F, TL) => { const st = Date.parse(F.game.dateTime), cap = st + (LONG[F.game.sport] || 150) * 60000, e = Date.parse(F.game.gameEndDateTime || F.game.closedAt || '') || cap; return e > st + 30 * 60000 && e <= cap ? e : cap; };
  const stMemo = new Map();
  const reconMemo = new Map(); let RECON = undefined;
  function reconOf(sp, id) {
    if (RECON === undefined) { try { if (!process.env.BF && !process.env.WORK) process.env.BF = BF; RECON = require(o.recon || path.join(__dirname, '..', 'replay', 'recon.js')); } catch { RECON = null; } } // (1.70.5 review: the repository's own tools/replay/recon.js, reading this backfill — BF)
    if (!RECON) return null; const k = `${sp}:${id}`; if (!reconMemo.has(k)) { let R = null; try { R = RECON.statesOf(sp, String(id), { step: 60 }); } catch { R = null; } reconMemo.set(k, R); } return reconMemo.get(k);
  }
  function stateAt(sp, id, t) {
    const r = RP.get(`${sp}:${+id}`); if (!r) return null;
    const F = feedOf(sp, id), S0 = statsOf(sp, id), TL = timeline(sp, id), t0 = t - r.shift;
    const start = r.orig, end = Math.max(start + 30 * 60000, endOf(F, TL));
    const ph = t0 < start ? 'pre' : t0 >= end ? 'fin' : 'in';
    const x = ph === 'in' ? Math.min(TL.G, (t0 - start) / (end - start) * TL.G) : ph === 'fin' ? TL.G : 0;
    const mk = `${sp}:${id}:${ph}:${Math.floor(x / 10)}`; if (stMemo.has(mk)) return stMemo.get(mk);
    let out;
    if (ph === 'fin') { const G = shiftG(F.game, r.shift); out = { G, feed: { ...F, game: G, players: playersOf(sp, id) }, stats: S0 || {}, pre: false, fin: true, doctored: ['a backfilled final replayed (its times moved)'] }; }
    else if (ph === 'pre') {
      const G = shiftG(F.game, r.shift);
      Object.assign(G, { status: 'scheduled', isClosed: false, gameEndDateTime: null, closedAt: null, activeRun: null, largestLead: null, leadChanges: null, awayTeamScore: REG[sp] && sp !== 'soccer' && sp !== 'nhl' ? 0 : null, homeTeamScore: REG[sp] && sp !== 'soccer' && sp !== 'nhl' ? 0 : null, period: 1, periodName: null, timeRemainingMinutes: 0, timeRemainingSeconds: 0, isPostProcessed: false, homeResult: null, awayResult: null });
      if (G.display) G.display = { ...G.display, isClutchTime: false };
      out = { G, feed: { ...F, game: G, plays: [], matchPlayerBoxScores: [], players: playersOf(sp, id) }, stats: {}, pre: true, fin: false, doctored: ['a backfilled game served as before its start'] };
    } else {
      const G = shiftG(F.game, r.shift), ck = clockAt(sp, TL, x), [a, h] = scoreAt(TL, x);
      Object.assign(G, { status: 'inprogress', isClosed: false, gameEndDateTime: null, closedAt: null, activeRun: null, largestLead: null, leadChanges: null, isPostProcessed: false, homeResult: null, awayResult: null,
        awayTeamScore: a, homeTeamScore: h, period: ck.period, periodName: perName(sp, ck.period), timeRemainingMinutes: ck.min, timeRemainingSeconds: ck.sec, clockDecimal: null, updatedAt: new Date(t).toISOString() });
      if (G.display) G.display = { ...G.display, isClutchTime: false };
      const plays = TL.plays.filter(p => p.g <= x).map(({ g, ...p }) => p).reverse(); // (Real's order: newest first)
      // the box's period rows from the plays (the score at each period's end; later periods not played yet: null); no team or player box
      const rows = ((S0 && S0.gameBoxScore && S0.gameBoxScore.periods) || []).map((row, i) => {
        const per = i + 1; if (per > ck.period || !/^\d|^(1st|2nd|3rd|4th|H\d|OT|Q\d)/i.test(String(row.label || ''))) return { ...row, awayTeamScore: null, homeTeamScore: null };
        const upto = q => { let a = 0, hh = 0; for (const p of TL.plays) { if (p.g > x) break; if ((+p.period || 1) <= q && p.awayTeamScore != null && p.homeTeamScore != null) { a = +p.awayTeamScore; hh = +p.homeTeamScore; } } return [a, hh]; }; // (by the plays' own period)
        const e = upto(per), b = per === 1 ? [0, 0] : upto(per - 1);
        return { ...row, awayTeamScore: e[0] - b[0], homeTeamScore: e[1] - b[1] };
      });
      // the live team box, possession and notices from tools/replay/recon.js's rebuild of the game (recon.js — Real's own feed replayed), when it has one
      let tbs = [], rc = null; try { const R = reconOf(sp, id); if (R && R.ok) { for (const s of R.states) { if (s.e > x) break; rc = s; } if (rc && rc.tb) tbs = rc.tb; } } catch { /* none */ }
      if (rc && rc.g) for (const k of ['context', 'possessionTeamId', 'additionalInfo']) if (rc.g[k] !== undefined) G[k] = rc.g[k];
      const stats = { gameBoxScore: { periods: rows, teamBoxScores: tbs }, playerBoxScores: [], stats: {}, metadata: {} };
      out = { G, feed: { ...F, game: G, plays, players: playersOf(sp, id) }, stats, pre: false, fin: false, x, doctored: [tbs.length ? 'a backfilled game replayed in play (its team box rebuilt by tools/replay/recon.js; no player box)' : 'a backfilled game replayed in play (no team or player box: the backfill holds the final box only)'] };
    }
    stMemo.set(mk, out); if (stMemo.size > 400) stMemo.delete(stMemo.keys().next().value);
    return out;
  }
  function replayOn(sp, day, t) { const out = []; for (const r of RP.values()) if (r.sport === sp && eDay(r.at) === day) { const S = stateAt(sp, r.id, t); if (S) out.push(S.G); } return out; }
  /** a replayed game's sides' pages */
  function teamPage(sp, tid, what, t, full) {
    const cut = cutOf.get(`${sp}:${tid}`); if (cut == null) return undefined;
    const games = [...dayGames(sp).values()].filter(g => (+g.homeTeamId === +tid || +g.awayTeamId === +tid) && /final|closed|complete/i.test(String(g.status || '')) && Date.parse(g.dateTime) < cut).sort((p, q) => Date.parse(q.dateTime) - Date.parse(p.dateTime));
    if (what === 'team') { const g = games[0] || [...RP.values()].map(r => feedOf(r.sport, r.id).game).find(g => +g.homeTeamId === +tid || +g.awayTeamId === +tid); const T = g && (+g.homeTeamId === +tid ? g.homeTeam : g.awayTeam); return T ? { team: { ...T, id: +tid, sport: sp } } : {}; }
    if (what === 'recentgames') return { games: games.slice(0, 12) };
    if (what === 'seasonfeed') return { games: games.slice(0, 82) };
    return undefined;
  }
  function schedule(sp, tid, season) {
    const s = rd(path.join(BF, 'sched', sp, `${tid}_${season}.json.gz`)); if (!s) return undefined;
    const cut = cutOf.get(`${sp}:${tid}`); if (cut == null) return s;
    const ch = chosen(sp), dg = dayGames(sp), j = clone(s);
    for (const sec of (j.schedule && j.schedule.sections) || []) sec.items = (sec.items || []).filter(it => { const id = +it.gameId; const at = ch.get(id) ? Date.parse(ch.get(id).at) : dg.get(id) ? Date.parse(dg.get(id).dateTime) : null; return !(at != null && at >= cut); });
    return j;
  }
  function answer(tab, full, t, inSnaps) {
    const pth = full.split('?')[0]; let m;
    if ((m = /^\/games\/(\d+)\/sport\/(\w+)\/(light|stats|players|posts|feed|plays|momentum|gamelineup|teamselect|shotchart|scorebook)$/.exec(pth))) {
      const id = +m[1], sp = m[2], what = m[3];
      if (isReplay(sp, id)) {
        const S = stateAt(sp, id, t); if (!S) return {};
        if (what === 'light') return { game: S.G };
        if (what === 'stats') return S.stats || {};
        if (what === 'players') return { players: S.feed.players || [] };
        if (what === 'feed') return /[?&]x=1/.test(full) ? { game: S.G } : /view=top/.test(full) ? { ...S.feed, plays: (S.feed.plays || []).filter(p => p.visibleInGameFeed === true) } : S.feed;
        if (what === 'plays') return { plays: (S.feed.plays || []).slice(0, 15) };
        if (what === 'momentum') { const r = RP.get(`${sp}:${id}`); return S.pre ? { game: S.G } : momentumOf(sp, id, S.G, S.fin ? Infinity : S.x); }
        return {};
      }
      if (inSnaps(sp, id)) return undefined;
      return pastAnswer(tab, sp, id, what, full);
    }
    if ((m = /^\/teams\/(\d+)\/sport\/(\w+)\/schedule$/.exec(pth))) { const season = (/[?&]season=(\d+)/.exec(full) || [])[1]; if (season) { const s = schedule(m[2], +m[1], +season); if (s !== undefined) { const c = (tab.bf = tab.bf || {}).schedule = (tab.bf.schedule || { asked: 0, answered: 0 }); c.asked++; c.answered++; return s; } } return teamPage(m[2], +m[1], 'schedule', t, full); }
    if ((m = /^\/teams\/(\d+)\/sport\/(\w+)\/(recentgames|seasonfeed)$/.exec(pth))) return teamPage(m[2], +m[1], m[3], t, full);
    if ((m = /^\/teams\/(\d+)\/sport\/(\w+)$/.exec(pth))) return teamPage(m[2], +m[1], 'team', t, full);
    // Real's tag names (the play tags the play-by-play summaries count): the backfill holds none — a made-up name a tag, in Real's shape,
    // so the tag dictionary fills as it would (an empty answer is never kept, and every reading would ask again)
    if ((m = /^\/tags\/(\d+)\/sport\/(\w+)\/info$/.exec(pth))) { noteOnce(tab, 'tags', "Real's tag names answered with a made-up name a tag (`Tag N`, Real's shape) — the backfill holds none"); return { tag: { label: `Tag ${m[1]}`, hashTag: `#tag${m[1]}` }, count: 1 }; }
    return undefined;
  }
  return { answer, stateAt, isReplay, replayOn, has, feedOf, statsOf, timeline, momentumOf, RP, chosen, dayGames };
}
module.exports = { makeBackfill, REG };
