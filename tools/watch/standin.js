// tools/watch/standin.js — the stand-in Claude for the watch harnesses (gameslist.js, games.js). Nothing is sent anywhere: it reads each
// game from its own snapshot (serve.js's gameAt) and writes readings, picks and (empty) reviews in the shapes the script asks for — a small
// simulation per sport: basketball by halves / quarters, hockey by periods, soccer by halves, tennis by sets, football (NFL, college) by
// quarters with touchdowns and field goals.
//
// makeStandIn({ gameAt, planGames, boxAware }) → { SPEC, standIn(kind, sport, id, t), answer(sys, msg, t), topPlayer, gameOfBriefing, … }
//   boxAware (games.js): a game in play's player projections and props start from what each player has in Real's box now (the season's
//            rate for the rest) — gameslist.js leaves it off, and its answers are what they were before this module.
//   projAll (games.js; gameslist.js with PROJ_ALL=1): player_projections for every player likely to play, as READING_SYSTEM asks ("for
//            every player likely to play meaningful minutes on both teams") — off, the 6 to 8 prop players only, as before. The props
//            (the picks step) are the same either way.
//   answer(sys, msg, t) → { what, g, o } — what a Claude call gets: 'reading' (READING_SYSTEM with the briefing's # GAME line), 'check' (a
//            deep reading's check step: the reading it was sent, unchanged — the saver's check carries no briefing to find the game by),
//            'picks' (PICKS_SYSTEM: the game from the reading's "(stand-in · sport:id)" tag), 'review' (GRADE_SYSTEM: an empty review).
'use strict';
const { isFin, hoops, foot } = require('./serve.js');
const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
const pc = x => Math.max(1, Math.min(99, Math.round(x * 100)));
const half5 = v => Math.floor(v) + 0.5;
let seedN = 1; const rnd = () => { seedN = (seedN * 1103515245 + 12345) & 0x7fffffff; return seedN / 0x7fffffff; };
const pois = l => { let L = Math.exp(-l), k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; };
const gauss = () => { const u = Math.max(1e-9, rnd()), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const ORD = ['1st', '2nd', '3rd', '4th'];
const SPEC = { nba: { parts: 4, len: 12, ot: 5, T: 228, M: 3, sdPart: 7, unit: 'Points', part: i => `${['1st', '2nd', '3rd', '4th'][i]} Quarter`, pp: i => `Q${i + 1}` },
  ncaam: { parts: 2, len: 20, ot: 5, T: 145, M: 3.5, sdPart: 8.5, unit: 'Points', part: i => `${i + 1 === 1 ? '1st' : '2nd'} Half`, pp: i => `H${i + 1}` },
  ncaaw: { parts: 4, len: 10, ot: 5, T: 136, M: 3.5, sdPart: 6.5, unit: 'Points', part: i => `${['1st', '2nd', '3rd', '4th'][i]} Quarter`, pp: i => `Q${i + 1}` }, // (1.66.1: a women's college list had no readings — stateOf read no SPEC for it)
  nhl: { parts: 3, len: 20, ot: 5, T: 6.1, M: 0.25, unit: 'Goals', part: i => `${['1st', '2nd', '3rd'][i]} Period`, pp: i => `P${i + 1}` },
  soccer: { parts: 2, len: 45, T: 2.65, M: 0.3, unit: 'Goals', part: i => `${i ? '2nd' : '1st'} Half`, pp: i => `H${i + 1}` },
  // football: four 15-minute quarters; the NFL's overtime 10 minutes and a regular-season tie possible, college's always decided
  nfl: { parts: 4, len: 15, ot: 10, T: 44, M: 2.5, unit: 'Points', part: i => `${ORD[i]} Quarter`, pp: i => `Q${i + 1}`, maxM: 17, ties: true },
  ncaaf: { parts: 4, len: 15, ot: 0, T: 55, M: 3.5, unit: 'Points', part: i => `${ORD[i]} Quarter`, pp: i => `Q${i + 1}`, maxM: 28 } };
const Pr = (D, fn) => D.reduce((s, o) => s + (fn(o) ? 1 : 0), 0) / D.length;
const mean = (D, fn) => D.reduce((s, o) => s + fn(o), 0) / D.length;
const qtl = (xs, q) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.max(0, Math.floor(q * s.length)))]; };
const nameOf = p => `${p.firstName || ''} ${p.lastName || ''}`.trim();
const tp = (market, pick, p, team, counts, projection, extra = {}) => ({ market, pick, confidence: pc(p), team, counts, projection: Math.round(projection * 100) / 100, alt_pick: '', alt_confidence: 0, reason: 'stand-in model', against: 'variance', risk: 'GAME SCRIPT: stand-in', risk_clear: 70, still_open: true, rechecked: false, ...extra });
const GRADE = { picks: [], projections: [], misses: [], reads: [], summary: 'Stand-in review.', playbook: [] };
/** A player's number in Real's box now: the first number of the column (a made / tried "3/7" reads 3), 0 when he has none. */
function boxNum(stats, pid, ...labels) {
  const b = ((stats && stats.playerBoxScores) || []).find(x => x.playerId === pid); if (!b) return 0;
  for (const lab of labels) { const v = (b.statValues || []).find(s => String(s.label).toLowerCase() === lab); if (v) { const m = /^-?[\d.]+/.exec(String(v.value)); if (m) return +m[0]; } }
  return 0;
}
const teamNum = (stats, tid, ...labels) => { const t = (((stats && stats.gameBoxScore) || {}).teamBoxScores || []).find(x => x.teamId === tid); if (!t) return 0;
  for (const lab of labels) { const v = (t.statValues || []).find(s => String(s.label).toLowerCase() === lab); if (v) { const m = /^-?[\d.]+/.exec(String(v.value)); if (m) return +m[0]; } } return 0; };

/** a box row as the feed's player objects are */
const boxAsP = b => ({ id: b.playerId, firstName: b.player.firstName || '', lastName: b.player.lastName || b.player.displayName || '', teamId: b.teamId, position: b.position || b.player.position || '' });

function makeStandIn(opt) {
  const gameAt = opt.gameAt, planGames = opt.planGames || [], boxAware = !!opt.boxAware, projAll = !!opt.projAll;
  /** The game so far: minutes played, each part's score so far. */
  function stateOf(sport, G, stats) {
    const S = SPEC[sport], live = !!G && !isFin(G) && G.status !== 'scheduled', fin = isFin(G), per = +G.period || 1;
    const a0 = live || fin ? +G.awayTeamScore || 0 : 0, h0 = live || fin ? +G.homeTeamScore || 0 : 0;
    let el = 0;
    if (fin) el = S.parts * S.len;
    else if (live) {
      if (sport === 'soccer') { const mm = +G.timeRemainingMinutes || 0, ht = /^(HT|half)/i.test(String(G.periodName || '')) || /half/i.test(String(G.status || '')); el = ht ? 45 : Math.min(per >= 2 ? 90 : 45, per >= 2 && mm < 45 ? mm + 45 : mm); }
      else { const rem = (+G.timeRemainingMinutes || 0) + (+G.timeRemainingSeconds || 0) / 60; el = per <= S.parts ? (per - 1) * S.len + (S.len - rem) : S.parts * S.len; }
    }
    const periods = (stats && stats.gameBoxScore && stats.gameBoxScore.periods) || [];
    const partNow = Math.min(S.parts, Math.floor(el / S.len) + 1);
    const done = [];
    for (let i = 0; i < S.parts; i++) { const r = periods[i]; done.push(r && r.awayTeamScore != null ? { a: +r.awayTeamScore || 0, h: +r.homeTeamScore || 0 } : null); }
    return { live, fin, el, a0, h0, done, partNow };
  }
  /** Draws of the whole game: [{ A, H, parts: [[a, h]…] }] — the rest of the game at the pre-game rates. */
  function simulate(sport, G, stats, n = 3000) {
    const S = SPEC[sport], st = stateOf(sport, G, stats);
    let T = +G.overUnder || S.T, M = S.M; // home margin
    if (hoops(sport)) { const sp = parseFloat(G.pointSpread); if (Number.isFinite(sp)) M = (G.awayTeamRank && !G.homeTeamRank) ? -Math.abs(sp) : Math.abs(sp); }
    if ((sport === 'ncaam' || sport === 'ncaaw') && T > 200) T = S.T; /* (the NBA's totals are 200+: kept) */
    const rate = { a: (T - M) / 2 / (S.parts * S.len), h: (T + M) / 2 / (S.parts * S.len) };
    const out = [];
    for (let k = 0; k < n; k++) {
      const parts = []; let A = 0, H = 0;
      for (let i = 0; i < S.parts; i++) {
        const p0 = i * S.len, p1 = p0 + S.len, left = Math.max(0, p1 - Math.max(p0, st.el)), played = st.done[i] && st.el >= p1 ? st.done[i] : null;
        let a = 0, h = 0;
        if (played) { a = played.a; h = played.h; }
        else {
          if (st.el > p0 && st.el < p1) { const sofar = st.done[i] || { a: st.a0 - parts.reduce((s, x) => s + x[0], 0), h: st.h0 - parts.reduce((s, x) => s + x[1], 0) }; a = Math.max(0, sofar.a); h = Math.max(0, sofar.h); }
          if (hoops(sport)) { const sd = S.sdPart * Math.sqrt(left / S.len); a += Math.max(0, rate.a * left + sd * gauss()); h += Math.max(0, rate.h * left + sd * gauss()); a = Math.round(a); h = Math.round(h); }
          else { a += pois(rate.a * left); h += pois(rate.h * left); }
        }
        parts.push([a, h]); A += a; H += h;
      }
      if (st.fin) { A = st.a0; H = st.h0; }
      else if (sport !== 'soccer' && A === H) { if (sport === 'nhl') { if (rnd() < 0.5) A++; else H++; } else { A += Math.round(8 + 4 * gauss()); H += Math.round(8 + 4 * gauss()); if (A === H) H++; } }
      out.push({ A, H, parts });
    }
    return { draws: out, st, T, M, rate };
  }
  function keysOf(sport, G, feed) {
    if (sport === 'tennis') { const pl = id => (feed.players || []).find(p => p.id === id) || (G.awayPlayerId === id ? G.awayPlayer : G.homePlayer) || {}; const k = p => `${String(p.firstName || '').slice(0, 1)}. ${p.lastName || ''}`.trim(); return { a: k(pl(G.awayPlayerId)), h: k(pl(G.homePlayerId)), an: `${pl(G.awayPlayerId).firstName || ''} ${pl(G.awayPlayerId).lastName || ''}`.trim(), hn: `${pl(G.homePlayerId).firstName || ''} ${pl(G.homePlayerId).lastName || ''}`.trim() }; }
    return { a: (G.awayTeam && G.awayTeam.key) || 'AWAY', h: (G.homeTeam && G.homeTeam.key) || 'HOME', an: (G.awayTeam && G.awayTeam.name) || '', hn: (G.homeTeam && G.homeTeam.name) || '' };
  }
  /** The players the props are about: by sport, from the feed's season lines (details), never one Real lists Out. */
  function propPlayers(sport, G, feed, K) {
    const P = (feed.players || []).filter(p => p && p.injuryStatus !== 'Out' && (p.teamId === G.awayTeamId || p.teamId === G.homeTeamId));
    const det = p => (p.details || []).map(d => d.text || '').join(' ');
    const num = (p, re) => { const m = re.exec(det(p)); return m ? +m[1] : null; };
    const side = p => (p.teamId === G.awayTeamId ? K.a : K.h);
    if (hoops(sport)) return P.map(p => ({ p, side: side(p), pts: num(p, /([\d.]+) pts/), reb: num(p, /([\d.]+) reb/), ast: num(p, /([\d.]+) ast/) })).filter(x => x.pts != null).sort((a, b) => b.pts - a.pts).slice(0, 6);
    if (sport === 'nhl') return P.filter(p => p.position !== 'G').map(p => ({ p, side: side(p), pts: num(p, /(\d+) pts/), g: num(p, /(\d+) goal/) })).filter(x => x.pts != null).sort((a, b) => b.pts - a.pts).slice(0, 6)
      .concat(P.filter(p => p.position === 'G' && (boxAware ? /(Expected|Confirmed) goalie/i : /Expected goalie/i).test(det(p))).map(p => ({ p, side: side(p), goalie: true })));
    if (sport === 'soccer') { const byRank = P.filter(p => /^(F|M)$/.test(p.position || '')).sort((a, b) => (+a.primaryRanking || 9999) - (+b.primaryRanking || 9999)); return byRank.slice(0, 6).map(p => ({ p, side: side(p), fwd: p.position === 'F' })); }
    return [];
  }
  /** (a game in play: the feed's details are tonight's line, not the season's — the players by Real's ranking, with typical numbers) */
  /** (boxAware) a game in play whose feed lists no players (signed out, Real drops them once a game is on, and no capture before it had
   *  them): its players from Real's box itself — the most minutes first, as `player` objects the way the feed's are */
  function boxPlayers(sport, G, stats, K) {
    const rows = ((stats && stats.playerBoxScores) || []).filter(b => b && b.player && (b.teamId === G.awayTeamId || b.teamId === G.homeTeamId) && !b.didNotPlay);
    const mins = b => (+b.minutes || 0) + (+b.seconds || 0) / 60, side = b => (b.teamId === G.awayTeamId ? K.a : K.h), asP = boxAsP;
    if (foot(sport)) return rows.map(b => ({ b, p: asP(b) }));
    const P = rows.filter(b => sport !== 'nhl' || !/^G$/i.test(b.position || '')).sort((x, y) => mins(y) - mins(x)).slice(0, 6);
    const out = P.map((b, i) => hoops(sport) ? { p: asP(b), side: side(b), pts: 16 - i, reb: 5, ast: 3 } : sport === 'nhl' ? { p: asP(b), side: side(b), pts: 24 - i * 2, g: 10 - i } : { p: asP(b), side: side(b), fwd: /F/.test(b.position || '') || i < 2 });
    if (sport === 'nhl') for (const b of rows.filter(b => /^G$/i.test(b.position || '') && mins(b) > 0)) out.push({ p: asP(b), side: side(b), goalie: true });
    return out;
  }
  /** (projAll) every player likely to play, for player_projections: basketball by his season line, his minutes shared out of the side's
   *  5 × the game's length by it (10 a side at most, 38 minutes at most — 36 in college); hockey every skater with a season line (18 a side
   *  at most) and the side's goalie (the expected one, else the best ranked); soccer eleven a side by Real's ranking (the best-ranked keeper
   *  first) and three off the bench. A game in play whose feed lists no players: everyone in Real's box who has played, at his rate so far. */
  function projPlayers(sport, G, feed, K, stats, f0) {
    const rk = p => +p.primaryRanking || 9999, S = SPEC[sport], out = [];
    const P = (feed.players || []).filter(p => p && p.injuryStatus !== 'Out' && (p.teamId === G.awayTeamId || p.teamId === G.homeTeamId));
    const det = p => (p.details || []).map(d => d.text || '').join(' ');
    const num = (p, re) => { const m = re.exec(det(p)); return m ? +m[1] : null; };
    if (!P.length) return boxAware && stats ? projFromBox(sport, G, stats, K, f0) : [];
    for (const tid of [G.awayTeamId, G.homeTeamId]) {
      const side = tid === G.awayTeamId ? K.a : K.h, mine = P.filter(p => p.teamId === tid);
      if (hoops(sport)) {
        const sc = x => x.pts + 0.7 * x.reb + 0.7 * x.ast;
        const L = mine.map(p => ({ p, side, pts: num(p, /([\d.]+) pts/), reb: num(p, /([\d.]+) reb/) || 0, ast: num(p, /([\d.]+) ast/) || 0 })).filter(x => x.pts != null).sort((a, b) => sc(b) - sc(a)).slice(0, 10);
        shareMins(L, sc, 5 * S.parts * S.len, sport === 'nba' ? 38 : 36); out.push(...L);
      } else if (sport === 'nhl') {
        const sk = mine.filter(p => p.position !== 'G').map(p => ({ p, side, pts: num(p, /(\d+) pts/), g: num(p, /(\d+) goal/) })).filter(x => x.pts != null).sort((a, b) => b.pts - a.pts).slice(0, 18);
        for (const x of sk) x.sog = Math.round(Math.min(4.5, Math.max(0.8, 1 + 6 * (x.g || 0) / 30)) * 10) / 10;
        const gs = mine.filter(p => p.position === 'G').sort((a, b) => rk(a) - rk(b)), gk = gs.find(p => /(Expected|Confirmed) goalie/i.test(det(p))) || gs[0];
        out.push(...sk); if (gk) out.push({ p: gk, side, goalie: true });
      } else if (sport === 'soccer') {
        const gk = mine.filter(p => p.position === 'G').sort((a, b) => rk(a) - rk(b))[0], of = mine.filter(p => /^(D|M|F)$/.test(p.position || '')).sort((a, b) => rk(a) - rk(b));
        if (gk) out.push({ p: gk, side, keeper: true, min: 90 });
        of.slice(0, 13).forEach((p, i) => out.push({ p, side, fwd: p.position === 'F', def: p.position === 'D', min: i < 10 ? (p.position === 'D' ? 90 : 78) : 22 }));
      }
    }
    return out;
  }
  /** (projAll) a side's minutes shared out by each player's season line, none over the cap (what a capped player can't take goes to the rest) */
  function shareMins(L, sc, total, cap) {
    if (!L.length) return; const w = L.map(x => Math.pow(Math.max(0.5, sc(x)) + 1, 0.8)); let m = w.map(() => 0), left = total, open = L.map(() => true);
    for (let k = 0; k < 6 && left > 0.01; k++) { const W = w.reduce((s, v, i) => s + (open[i] ? v : 0), 0); if (!W) break;
      for (let i = 0; i < L.length; i++) if (open[i]) m[i] += left * w[i] / W;
      left = 0; for (let i = 0; i < L.length; i++) if (m[i] > cap) { left += m[i] - cap; m[i] = cap; open[i] = false; } }
    L.forEach((x, i) => { x.min = Math.round(m[i] * 2) / 2; });
  }
  /** (projAll, boxAware) a game in play whose feed lists no players: everyone in Real's box who has played, his minutes and line at his rate so far */
  function projFromBox(sport, G, stats, K, f0) {
    const rows = ((stats && stats.playerBoxScores) || []).filter(b => b && b.player && (b.teamId === G.awayTeamId || b.teamId === G.homeTeamId) && !b.didNotPlay);
    const mins = b => (+b.minutes || 0) + (+b.seconds || 0) / 60, side = b => (b.teamId === G.awayTeamId ? K.a : K.h), f = Math.max(0.08, f0 || 0), S = SPEC[sport];
    if (hoops(sport)) { const cap = sport === 'nba' ? 40 : 38;
      return rows.filter(b => mins(b) > 0).map(b => { const m = mins(b), mn = Math.min(cap, Math.max(m, m / f)), r = (v, pr) => Math.round((v + pr * 4) / (m + 4) * mn * 10) / 10;
        return { p: boxAsP(b), side: side(b), min: Math.round(mn * 2) / 2, pts: r(boxNum(stats, b.playerId, 'pts'), 0.4), reb: r(boxNum(stats, b.playerId, 'reb'), 0.17), ast: r(boxNum(stats, b.playerId, 'ast'), 0.09) }; }); }
    if (sport === 'nhl') return rows.filter(b => !/^G$/i.test(b.position || '')).map(b => ({ p: boxAsP(b), side: side(b), pts: 10, g: 4, sog: 1.8 }))
      .concat(rows.filter(b => /^G$/i.test(b.position || '') && mins(b) > 0).map(b => ({ p: boxAsP(b), side: side(b), goalie: true })));
    if (sport === 'soccer') return rows.filter(b => mins(b) > 0 || f < 0.1).map(b => /^G$/i.test(b.position || '') ? { p: boxAsP(b), side: side(b), keeper: true, min: 90 }
      : { p: boxAsP(b), side: side(b), fwd: /F/.test(b.position || ''), def: /^D$/i.test(b.position || ''), min: Math.min(S.parts * S.len, Math.round(Math.max(mins(b), mins(b) / f))) });
    return [];
  }
  function propPlayersAny(sport, G, feed, K, stats) {
    if (boxAware && stats && !(feed.players || []).some(p => p && (p.teamId === G.awayTeamId || p.teamId === G.homeTeamId))) { const bx = boxPlayers(sport, G, stats, K); if (bx.length) return bx; }
    const a = propPlayers(sport, G, feed, K); if (a.filter(x => !x.goalie).length || sport === 'soccer' && a.length) return a;
    const P = (feed.players || []).filter(p => p && p.injuryStatus !== 'Out' && (p.teamId === G.awayTeamId || p.teamId === G.homeTeamId) && p.position !== 'G').sort((x, y) => (+x.primaryRanking || 9999) - (+y.primaryRanking || 9999)).slice(0, 6);
    const side = p => (p.teamId === G.awayTeamId ? K.a : K.h);
    return P.map((p, i) => hoops(sport) ? { p, side: side(p), pts: 16 - i, reb: 5, ast: 3 } : sport === 'nhl' ? { p, side: side(p), pts: 24 - i * 2, g: 10 - i } : { p, side: side(p), fwd: /F/.test(p.position || '') || i < 2 });
  }
  /** (the '*top' injection) the first prop player of a game */
  function topPlayer(sport, feed) { const G = feed.game; if (!G) return 0; const K = keysOf(sport, G, feed); const pl = foot(sport) ? footPlayers(sport, G, feed, K) : propPlayersAny(sport, G, feed, K); return pl[0] ? pl[0].p.id : 0; }

  function standIn(kind, sport, id, t) {
    const S0 = gameAt(sport, id, t); if (!S0) return null;
    const { G, feed, stats } = S0, K = keysOf(sport, G, feed), tag = `(stand-in · ${sport}:${id})`;
    if (sport === 'tennis') return tennisStandIn(kind, G, feed, K, tag);
    if (foot(sport)) return footStandIn(kind, sport, G, feed, stats, K, tag);
    if (!SPEC[sport]) return null;
    const S = SPEC[sport], { draws: D, st } = simulate(sport, G, stats), unit = S.unit;
    const pa = mean(D, o => o.A), ph = mean(D, o => o.H), tot = pa + ph, wA = Pr(D, o => o.A > o.H), wH = Pr(D, o => o.H > o.A), dr = 1 - wA - wH;
    const fav = wA >= wH ? K.a : K.h, favA = fav === K.a, mar = o => (favA ? o.A - o.H : o.H - o.A);
    const live = boxAware && st.live, f0 = st.el / (S.parts * S.len), left0 = Math.max(0.03, 1 - f0); // (boxAware: the props from the box now)
    if (kind === 'reading') {
      const period_points = Array.from({ length: S.parts }, (_, i) => ({ period: S.pp(i), away: Math.round(mean(D, o => o.parts[i][0]) * 10) / 10, home: Math.round(mean(D, o => o.parts[i][1]) * 10) / 10 }));
      const pl = propPlayersAny(sport, G, feed, K, stats), f = st.el / (S.parts * S.len);
      const plP = projAll ? projPlayers(sport, G, feed, K, stats, f0) : [], PL = plP.length ? plP : pl.slice(0, 8), r2 = v => Math.round(v * 100) / 100;
      const socF = x => (x.min ? x.min / 90 : 1); // (projAll: a substitute's share)
      const player_projections = PL.map(x => ({ player: nameOf(x.p), team: x.side, stats: hoops(sport) ? [{ stat: 'MIN', value: x.min || 30 }, { stat: 'PTS', value: x.pts, low: Math.round(x.pts * 0.5), high: Math.round(x.pts * 1.6) }, { stat: 'REB', value: x.reb || 0 }, { stat: 'AST', value: x.ast || 0 }]
        : sport === 'nhl' ? (x.goalie ? [{ stat: 'SV', value: 26, low: 18, high: 34 }] : [{ stat: 'G', value: Math.round((x.g || 0) / 30 * 100) / 100 }, { stat: 'A', value: Math.round(((x.pts || 0) - (x.g || 0)) / 30 * 100) / 100 }, { stat: 'SOG', value: x.sog || 2.6, low: 0, high: 6 }])
        : x.keeper ? [{ stat: 'MIN', value: 90 }] : [...(x.min ? [{ stat: 'MIN', value: x.min }] : []), { stat: 'SOT', value: r2((x.fwd ? 1.1 : x.def ? 0.25 : 0.6) * socF(x)), low: 0, high: 3 }, { stat: 'G', value: r2((x.fwd ? 0.35 : x.def ? 0.05 : 0.15) * socF(x)) }] }));
      if (live) for (const [i, row] of player_projections.entries()) liveProj(sport, PL[i], row, stats, left0);
      const rec = { summary: `${fav} ${st.live ? 'should hold on' : 'are the pick'} — ${K.a} ${pa.toFixed(1)}-${ph.toFixed(1)} ${K.h} ${tag}.`,
        winner: { team: sport === 'soccer' && dr > Math.max(wA, wH) ? 'Draw' : fav, win_probability: pc(Math.max(wA, wH, sport === 'soccer' ? dr : 0)), projected_score: `${K.a} ${hoops(sport) ? Math.round(pa) : pa.toFixed(1)} - ${K.h} ${hoops(sport) ? Math.round(ph) : ph.toFixed(1)}` },
        projected_points: { away: Math.round(pa * 10) / 10, home: Math.round(ph * 10) / 10 }, player_projections, poll_picks: [], period_points,
        team_stats: sport === 'soccer' ? [{ team: K.a, stat: 'corners', value: 4.6, low: 2, high: 8 }, { team: K.h, stat: 'corners', value: 5.4, low: 2, high: 9 }] : sport === 'nhl' ? [{ team: K.a, stat: 'shots on goal', value: 28, low: 21, high: 36 }, { team: K.h, stat: 'shots on goal', value: 30, low: 22, high: 38 }] : [{ team: K.a, stat: 'threes', value: 7.5, low: 4, high: 12 }, { team: K.h, stat: 'threes', value: 8, low: 4, high: 12 }],
        market_reads: [{ market: sport === 'soccer' ? 'both teams to score' : 'overtime', team: 'game', probability: sport === 'soccer' ? pc(Pr(D, o => o.A > 0 && o.H > 0)) : 6, basis: 'stand-in' }], key_factors: ['stand-in'], risks: ['stand-in'] };
      void f; return rec;
    }
    if (kind !== 'picks') return null;
    const team_picks = [];
    const totNow = st.a0 + st.h0;
    // who wins
    if (sport === 'soccer') {
      const b3 = [[K.a, wA, K.a], [K.h, wH, K.h], ['Draw', dr, 'game']].sort((x, y) => y[1] - x[1])[0];
      team_picks.push(tp('Moneyline (3-way)', b3[0], b3[1], b3[2], 'score', pa - ph));
      const dc = [[`${K.a} or Draw`, wA + dr, K.a], [`${K.h} or Draw`, wH + dr, K.h]].sort((x, y) => y[1] - x[1])[0];
      team_picks.push(tp('Double Chance', dc[0], dc[1], dc[2], 'score', 0));
      const btts = Pr(D, o => o.A > 0 && o.H > 0); team_picks.push(tp('Both Teams To Score', btts >= 0.5 ? 'Yes' : 'No', Math.max(btts, 1 - btts), 'game', 'score', tot));
    } else team_picks.push(tp('Moneyline', fav, Math.max(wA, wH), fav, 'score', Math.abs(pa - ph)));
    // the spread / puck line
    if (hoops(sport)) { const L = half5(Math.max(0.5, Math.abs(pa - ph) - 2)), p = Pr(D, o => mar(o) > L), dog = favA ? K.h : K.a; team_picks.push(tp('Spread', `${fav} -${L}`, p, fav, 'score', Math.abs(pa - ph), { alt_pick: `${dog} +${L + 9}`, alt_confidence: pc(Pr(D, o => -mar(o) < L + 9)) })); }
    if (sport === 'nhl') { const dog = favA ? K.h : K.a, p = Pr(D, o => -mar(o) < 1.5); team_picks.push(tp('Puck Line', `${dog} +1.5`, p, dog, 'score', Math.abs(pa - ph))); }
    // the total: Real's line, and one well below (a total at 90%+)
    { const L = +G.overUnder || half5(tot), po = Pr(D, o => o.A + o.H > L), ov = po >= 0.5, step = hoops(sport) ? 10 : 1, alt = ov ? L - step : L + step;
      team_picks.push(tp(`Total ${unit}`, `${ov ? 'Over' : 'Under'} ${L}`, ov ? po : 1 - po, 'game', 'score', tot, { alt_pick: `${ov ? 'Over' : 'Under'} ${alt}`, alt_confidence: pc(ov ? Pr(D, o => o.A + o.H > alt) : Pr(D, o => o.A + o.H < alt)) }));
      const far = hoops(sport) ? half5(qtl(D.map(o => o.A + o.H), 0.08)) : Math.max(0.5, half5(qtl(D.map(o => o.A + o.H), 0.06)) - 1);
      if (far > totNow) team_picks.push(tp(`Total ${unit} (alternate)`, `Over ${far}`, Pr(D, o => o.A + o.H > far), 'game', 'score', tot)); }
    // each side's total
    for (const [k, fn, pr] of [[K.a, o => o.A, pa], [K.h, o => o.H, ph]]) { const L = hoops(sport) ? half5(pr - 6) : Math.max(0.5, half5(pr - 1.5)); if (L > (k === K.a ? st.a0 : st.h0)) team_picks.push(tp(`${k} Team Total`, `Over ${L}`, Pr(D, o => fn(o) > L), k, 'score', pr)); }
    // the first part
    if (st.partNow <= 1 && !st.fin) { const t1 = mean(D, o => o.parts[0][0] + o.parts[0][1]), L = hoops(sport) ? half5(t1 + 4) : Math.max(0.5, half5(t1)); team_picks.push(tp(`${S.part(0)} Total ${unit}`, `Under ${L}`, Pr(D, o => o.parts[0][0] + o.parts[0][1] < L), 'game', 'score', t1));
      const m1 = mean(D, o => o.parts[0][0] - o.parts[0][1]), s1 = m1 >= 0 ? K.a : K.h; if (hoops(sport)) team_picks.push(tp(`${S.part(0)} Winner`, s1, Pr(D, o => (s1 === K.a ? o.parts[0][0] > o.parts[0][1] : o.parts[0][1] > o.parts[0][0])), s1, 'score', Math.abs(m1))); }
    if (sport === 'nhl') { const ot = Pr(D, o => o.parts.reduce((s, x) => s + x[0], 0) === o.parts.reduce((s, x) => s + x[1], 0)); team_picks.push(tp('Game Goes to Overtime', ot >= 0.5 ? 'Yes' : 'No', Math.max(ot, 1 - ot), 'game', 'score', 0)); }
    if (hoops(sport)) { const m = favA; team_picks.push(tp(`${m ? K.a : K.h} Winning Margin 1-5`, 'No', Pr(D, o => !(mar(o) >= 1 && mar(o) <= 5)), fav, 'score', Math.abs(pa - ph))); }
    if (sport === 'soccer') { team_picks.push(tp('Total Corners', 'Over 7.5', 0.62, 'game', 'corners', 10)); team_picks.push(tp('Total Cards', 'Under 5.5', 0.66, 'game', 'cards', 4.2)); }
    if (sport === 'nhl') team_picks.push(tp('Total Shots on Goal', 'Over 52.5', 0.64, 'game', 'shots on goal', 58));
    // props
    const player_props = [];
    const f = st.el / (S.parts * S.len);
    const prop = (who, market, line, pick, proj, sd, extra = {}) => { const p = pick === 'over' ? Phi((proj - line) / sd) : Phi((line - proj) / sd), al = pick === 'over' ? Math.max(0.5, line - (sd > 3 ? 5 : 1)) : line + (sd > 3 ? 5 : 1), ap = pick === 'over' ? Phi((proj - al) / sd) : Phi((al - proj) / sd);
      player_props.push({ player: who, market, line: String(line), pick, projection: Math.round(proj * 10) / 10, confidence: Math.max(51, pc(p)), hit_rate: '6/10', alt_line: `${pick === 'over' ? 'Over' : 'Under'} ${al}`, alt_confidence: pc(ap), alt_hit_rate: '8/10', range_low: Math.max(0, Math.floor(proj - 1.6 * sd)), range_high: Math.ceil(proj + 1.6 * sd), reason: 'stand-in', against: 'minutes', risk: 'MINUTES WATCH: stand-in', risk_clear: 70, still_open: true, rechecked: false, ...extra }); };
    if (live) { for (const [i, x] of propPlayersAny(sport, G, feed, K, stats).entries()) liveProps(sport, x, i, stats, left0, prop); return { team_picks, player_props }; }
    for (const [i, x] of propPlayersAny(sport, G, feed, K).entries()) {
      const nm = nameOf(x.p), left = Math.max(0.03, 1 - f);
      if (hoops(sport)) { const L = half5(x.pts - (i % 2 ? 2 : 0.5)); prop(nm, 'Points', L, x.pts * 1.04 >= L ? 'over' : 'under', x.pts * 1.04, 5.5 * Math.sqrt(left)); if ((x.reb || 0) > 5) prop(nm, 'Rebounds', half5(x.reb - 1.5), 'over', x.reb, 2.4 * Math.sqrt(left)); if ((x.ast || 0) > 4) prop(nm, 'Assists', half5(x.ast - 1.5), 'over', x.ast, 2 * Math.sqrt(left)); }
      else if (sport === 'nhl') { if (x.goalie) prop(nm, 'Saves', 23.5, 'over', 27, 5); else { prop(nm, 'Shots on Goal', 1.5, 'over', 2.7, 1.3); prop(nm, 'Points', 0.5, (x.pts || 0) / 30 > 0.75 ? 'over' : 'under', (x.pts || 0) / 30 + 0.3, 0.6); } }
      else if (sport === 'soccer') { prop(nm, 'Shots on Target', 0.5, 'over', x.fwd ? 1.2 : 0.8, 0.7); if (x.fwd) prop(nm, 'Anytime Goalscorer', 0.5, 'under', 0.35, 0.45); }
    }
    return { team_picks, player_props };
  }
  /* (boxAware) a player's projections in play: what he has now plus his season's rate for the time left */
  function liveProj(sport, x, row, stats, left) {
    if (!x || !row) return;
    const id = x.p.id, put = (stat, now, rest, sp) => { const s = row.stats.find(y => y.stat === stat); if (!s) return; const v = Math.round((now + rest * left) * 10) / 10; s.value = v; if (s.low != null) s.low = Math.max(now, Math.floor(v - sp * Math.sqrt(left))); if (s.high != null) s.high = Math.ceil(v + sp * Math.sqrt(left)); };
    if (hoops(sport)) { put('PTS', boxNum(stats, id, 'pts'), x.pts || 0, 9); put('REB', boxNum(stats, id, 'reb'), x.reb || 0, 4); put('AST', boxNum(stats, id, 'ast'), x.ast || 0, 3); const mn = row.stats.find(y => y.stat === 'MIN'); if (mn) mn.value = Math.round(boxNum(stats, id, 'min') + (x.min || 30) * left); }
    else if (sport === 'nhl') { if (x.goalie) put('SV', boxNum(stats, id, 'sv/s', 'sv'), 26, 8); else { put('G', boxNum(stats, id, 'goal', 'g'), (x.g || 0) / 30, 1); put('A', boxNum(stats, id, 'ast', 'a'), ((x.pts || 0) - (x.g || 0)) / 30, 1); put('SOG', boxNum(stats, id, 'sog'), x.sog || 2.6, 3); } }
    else if (sport === 'soccer') { const sf = x.min ? x.min / 90 : 1; put('SOT', boxNum(stats, id, 'sot', 'shots on target'), (x.fwd ? 1.1 : x.def ? 0.25 : 0.6) * sf, 1.5); put('G', boxNum(stats, id, 'goal', 'g'), (x.fwd ? 0.35 : x.def ? 0.05 : 0.15) * sf, 1);
      const mn = row.stats.find(y => y.stat === 'MIN'); if (mn && x.min) { const m0 = boxNum(stats, id, 'min'); mn.value = Math.round(Math.max(m0, m0 + x.min * left)); } }
  }
  function liveProps(sport, x, i, stats, left, prop) {
    const nm = nameOf(x.p), id = x.p.id, line = (now, proj, off) => Math.max(now + 0.5, half5(proj - off));
    const one = (market, now, rate, sd0, off = 0.5) => { const proj = now + rate * left, L = line(now, proj, off); prop(nm, market, L, proj >= L ? 'over' : 'under', proj, Math.max(0.35, sd0 * Math.sqrt(left))); };
    if (hoops(sport)) { one('Points', boxNum(stats, id, 'pts'), (x.pts || 0) * 1.04, 5.5, i % 2 ? 2 : 0.5); if ((x.reb || 0) > 5) one('Rebounds', boxNum(stats, id, 'reb'), x.reb, 2.4, 1.5); if ((x.ast || 0) > 4) one('Assists', boxNum(stats, id, 'ast'), x.ast, 2, 1.5); }
    else if (sport === 'nhl') { if (x.goalie) one('Saves', boxNum(stats, id, 'sv/s', 'sv'), 27, 5, 3.5); else { one('Shots on Goal', boxNum(stats, id, 'sog'), 2.7, 1.3, 1); one('Points', boxNum(stats, id, 'pts'), (x.pts || 0) / 30 + 0.3, 0.6, 0); } }
    else if (sport === 'soccer') { one('Shots on Target', boxNum(stats, id, 'sot', 'shots on target'), x.fwd ? 1.2 : 0.8, 0.7, 0.5); if (x.fwd) { const g = boxNum(stats, id, 'goal', 'g'); if (!g) prop(nm, 'Anytime Goalscorer', 0.5, 'under', 0.35 * left, 0.45); } }
  }

  /* ---------------------------------------------------------------- football (NFL, college) */
  /** Draws of a football game: touchdowns and field goals by quarter at the sides' rates from Real's total and spread; overtime. */
  function footSim(sport, G, stats, n = 3000) {
    const S = SPEC[sport], st = stateOf(sport, G, stats);
    let T = parseFloat(G.overUnder); if (!(T > 20 && T < 95)) T = S.T;
    const sp = parseFloat(G.pointSpread); let M = Number.isFinite(sp) ? -sp : S.M; M = Math.max(-S.maxM, Math.min(S.maxM, M)); // (Real's pointSpread: the home side's line — "-16.5", home by 16.5)
    const len = S.parts * S.len, rate = { a: Math.max(0.05, (T - M) / 2 / len), h: Math.max(0.05, (T + M) / 2 / len) };
    const tdNow = side => footTdsNow(stats, side === 'a' ? G.awayTeamId : G.homeTeamId, side === 'a' ? st.a0 : st.h0);
    const td0 = { a: st.live ? tdNow('a') : 0, h: st.live ? tdNow('h') : 0 };
    const score = (r, left) => { let pts = 0, td = 0; const ntd = pois(0.7 * r * left / 7), nfg = pois(0.3 * r * left / 3); for (let i = 0; i < ntd; i++) { const u = rnd(); pts += u < 0.05 ? 6 : u < 0.09 ? 8 : 7; td++; } pts += 3 * nfg; return { pts, td, fg: nfg }; };
    const out = [];
    for (let k = 0; k < n; k++) {
      const parts = []; let A = 0, H = 0, tdA = td0.a, tdH = td0.h, fgA = 0, fgH = 0;
      for (let i = 0; i < S.parts; i++) {
        const p0 = i * S.len, p1 = p0 + S.len, left = Math.max(0, p1 - Math.max(p0, st.el)), played = st.done[i] && st.el >= p1 ? st.done[i] : null;
        let a = 0, h = 0;
        if (played) { a = played.a; h = played.h; }
        else {
          if (st.el > p0 && st.el < p1) { const sofar = st.done[i] || { a: st.a0 - parts.reduce((s, x) => s + x[0], 0), h: st.h0 - parts.reduce((s, x) => s + x[1], 0) }; a = Math.max(0, sofar.a); h = Math.max(0, sofar.h); }
          if (left > 0) { const x = score(rate.a, left), y = score(rate.h, left); a += x.pts; h += y.pts; tdA += x.td; tdH += y.td; fgA += x.fg; fgH += y.fg; }
        }
        parts.push([a, h]); A += a; H += h;
      }
      let ot = false;
      if (st.fin) { A = st.a0; H = st.h0; }
      else if (A === H) { ot = true; const aWins = rnd() < rate.a / (rate.a + rate.h);
        if (S.ties && rnd() < 0.07) { /* a regular-season NFL tie */ }
        else if (rnd() < (sport === 'ncaaf' ? 0.25 : 0.55)) { if (aWins) { A += 3; fgA++; } else { H += 3; fgH++; } }
        else if (aWins) { A += sport === 'ncaaf' ? 7 : 6; tdA++; } else { H += sport === 'ncaaf' ? 7 : 6; tdH++; } }
      out.push({ A, H, parts, tdA, tdH, fgA, fgH, ot });
    }
    return { draws: out, st, T, M, rate, td0 };
  }
  /** a side's touchdowns so far from Real's box: runners' and receivers' td, quarterbacks' rushing ones, the defence's (`td` on the team box) */
  function footTdsNow(stats, tid, pts) {
    const rows = ((stats && stats.playerBoxScores) || []).filter(x => x.teamId === tid);
    if (!rows.length) return Math.round((+pts || 0) / 7.2);
    let n = 0; for (const r of rows) { const v = lab => { const s = (r.statValues || []).find(y => String(y.label).toLowerCase() === lab); const m = s && /^\d+/.exec(String(s.value)); return m ? +m[0] : 0; };
      n += /^QB$/i.test(r.position || '') ? v('rutd') : v('td'); }
    return n + teamNum(stats, tid, 'td');
  }
  /** a football side's prop players: its quarterback, its lead runner, two receivers — by Real's ranking, never one listed Out
   *  (wide — projAll's player_projections: its quarterback, three runners, six receivers) */
  function footPlayers(sport, G, feed, K, stats, wide) {
    const nRb = wide ? 3 : 1, nWr = wide ? 6 : 2;
    let P = (feed.players || []).filter(p => p && p.injuryStatus !== 'Out' && (p.teamId === G.awayTeamId || p.teamId === G.homeTeamId));
    if (!P.length && boxAware && stats) { // (no players listed: Real's box — a passer by his passing yards, a runner by rushing, receivers by receiving)
      const rows = boxPlayers(sport, G, stats, K), yd = (b, l) => boxNum(stats, b.p.id, l), byTeam = tid => rows.filter(x => x.p.teamId === tid), out = [];
      for (const tid of [G.awayTeamId, G.homeTeamId]) { const side = tid === G.awayTeamId ? K.a : K.h, mine = byTeam(tid), top = (l, n) => mine.filter(x => yd(x, l) > 0).sort((a, b) => yd(b, l) - yd(a, l)).slice(0, n);
        const qb = top('pyds', 1)[0], rbs = top('ruyds', nRb + 1).filter(x => x !== qb).slice(0, nRb), wr = top('reyds', nWr);
        if (qb) out.push({ p: qb.p, side, role: 'QB', pyds: sport === 'nfl' ? 225 : 240, ptd: 1.5 });
        for (const [i, rb] of rbs.entries()) out.push({ p: rb.p, side, role: 'RB', ruyds: (sport === 'nfl' ? 62 : 75) / (i + 1), td: 0.55 / (i + 1) });
        for (const [i, w] of wr.entries()) out.push({ p: w.p, side, role: 'WR', reyds: i ? Math.max(12, 45 - 7 * (i - 1)) : 68, rec: i ? Math.max(1.2, 3.8 - 0.5 * (i - 1)) : 5.2, td: i ? Math.max(0.08, 0.3 - 0.04 * (i - 1)) : 0.45 }); }
      return out;
    }
    const det = p => (p.details || []).map(d => d.text || '').join(' ');
    const num = (p, re) => { const m = re.exec(det(p)); return m ? +String(m[1]).replace(/,/g, '') : null; };
    const gp = tid => Math.max(1, (tid === G.awayTeamId ? (+G.awayWins || 0) + (+G.awayLosses || 0) + (+G.awayTies || 0) : (+G.homeWins || 0) + (+G.homeLosses || 0) + (+G.homeTies || 0)) || 12);
    const per = (v, tid) => (v == null ? null : Math.round(v / gp(tid) * 100) / 100); // (Real's lines are the season's totals: a game's from the side's games played)
    const NF = sport === 'nfl', rk = p => +p.primaryRanking || 9999, out = [];
    for (const tid of [G.awayTeamId, G.homeTeamId]) {
      const side = tid === G.awayTeamId ? K.a : K.h, mine = P.filter(p => p.teamId === tid).sort((x, y) => rk(x) - rk(y)), pos = re => mine.filter(p => re.test(p.position || ''));
      const qb = pos(/^QB$/i)[0], rbs = pos(/^(RB|HB|FB)$/i).slice(0, nRb), wr = pos(/^(WR|TE)$/i).slice(0, nWr);
      // (Real's lines, as its feed writes them: "QB · 2395 pyds, 19 ptds, 4 int", "RB · 1617 yds, 18 tds, 38 rec", "WR · 647 yds, 4 tds, 42 rec" — a season's totals;
      //  a runner's plain "yds" his rushing, a receiver's his receiving)
      const tdOf = (p, big) => per(num(p, /([\d.]+)\s*(?:rush(?:ing)?\s*|rec(?:eiving)?\s*)?(?:tds?|rutds?|retds?)\b/i), tid, big);
      if (qb) out.push({ p: qb, side, role: 'QB', pyds: per(num(qb, /([\d,.]+)\s*(?:pass(?:ing)?\s*(?:yds|yards)|pyds)\b/i), tid, 600) ?? (NF ? 225 : 240), ptd: per(num(qb, /([\d.]+)\s*(?:pass(?:ing)?\s*(?:td|tds)|ptds?)\b/i), tid, 4.5) ?? 1.5 });
      for (const [i, rb] of rbs.entries()) { const td = tdOf(rb, 2.5); out.push({ p: rb, side, role: 'RB', ruyds: per(num(rb, /([\d,.]+)\s*(?:rush(?:ing)?\s*(?:yds|yards)|ruyds|yds)\b/i), tid, 250) ?? (NF ? 62 : 75) / (i + 1), td: td == null ? 0.55 / (i + 1) : Math.min(1.4, Math.max(0.15, td)) }); }
      for (const [i, w] of wr.entries()) { const td = tdOf(w, 2.5); out.push({ p: w, side, role: 'WR', reyds: per(num(w, /([\d,.]+)\s*(?:rec(?:eiving)?\s*(?:yds|yards)|reyds|yds)\b/i), tid, 250) ?? (i ? 45 : 68), rec: per(num(w, /([\d.]+)\s*(?:rec(?!\s*(?:yds|yards|yd)\b)\b|receptions|catches)/i), tid, 20) ?? (i ? 3.8 : 5.2), td: td == null ? (i ? 0.3 : 0.45) : Math.min(1.2, Math.max(0.1, td)) }); }
    }
    return out;
  }
  function footStandIn(kind, sport, G, feed, stats, K, tag) {
    const S = SPEC[sport], { draws: D, st, td0 } = footSim(sport, G, stats), unit = S.unit;
    const pa = mean(D, o => o.A), ph = mean(D, o => o.H), tot = pa + ph, wA = Pr(D, o => o.A > o.H), wH = Pr(D, o => o.H > o.A);
    const fav = wA >= wH ? K.a : K.h, favA = fav === K.a, dog = favA ? K.h : K.a, mar = o => (favA ? o.A - o.H : o.H - o.A);
    const f = st.el / (S.parts * S.len), left = Math.max(0.03, 1 - f), liveBox = st.live;
    const pl = footPlayers(sport, G, feed, K, stats), plP = projAll ? footPlayers(sport, G, feed, K, stats, true) : pl;
    const nowOf = (x, ...labs) => (liveBox ? boxNum(stats, x.p.id, ...labs) : 0);
    const proj = (x, labs, rate) => nowOf(x, ...labs) + rate * left;
    if (kind === 'reading') {
      const period_points = Array.from({ length: S.parts }, (_, i) => ({ period: S.pp(i), away: Math.round(mean(D, o => o.parts[i][0]) * 10) / 10, home: Math.round(mean(D, o => o.parts[i][1]) * 10) / 10 }));
      const player_projections = plP.map(x => ({ player: nameOf(x.p), team: x.side, stats: x.role === 'QB' ? [{ stat: 'PYDS', value: Math.round(proj(x, ['pyds'], x.pyds)), low: Math.round(proj(x, ['pyds'], x.pyds) - 70 * Math.sqrt(left)), high: Math.round(proj(x, ['pyds'], x.pyds) + 70 * Math.sqrt(left)) }, { stat: 'PTD', value: Math.round(proj(x, ['ptd'], x.ptd) * 10) / 10 }]
        : x.role === 'RB' ? [{ stat: 'RUYDS', value: Math.round(proj(x, ['ruyds'], x.ruyds)), low: Math.max(0, Math.round(proj(x, ['ruyds'], x.ruyds) - 35 * Math.sqrt(left))), high: Math.round(proj(x, ['ruyds'], x.ruyds) + 35 * Math.sqrt(left)) }, { stat: 'TD', value: Math.round(proj(x, ['td'], x.td) * 100) / 100 }]
          : [{ stat: 'REYDS', value: Math.round(proj(x, ['reyds'], x.reyds)), low: Math.max(0, Math.round(proj(x, ['reyds'], x.reyds) - 30 * Math.sqrt(left))), high: Math.round(proj(x, ['reyds'], x.reyds) + 30 * Math.sqrt(left)) }, { stat: 'REC', value: Math.round(proj(x, ['rec'], x.rec) * 10) / 10 }, { stat: 'TD', value: Math.round(proj(x, ['td'], x.td) * 100) / 100 }] }));
      const tA = mean(D, o => o.tdA), tH = mean(D, o => o.tdH), r1 = v => Math.round(v * 10) / 10;
      return { summary: `${fav} ${st.live ? 'should hold on' : 'are the pick'} — ${K.a} ${pa.toFixed(1)}-${ph.toFixed(1)} ${K.h} ${tag}.`,
        winner: { team: fav, win_probability: pc(Math.max(wA, wH)), projected_score: `${K.a} ${Math.round(pa)} - ${K.h} ${Math.round(ph)}` },
        projected_points: { away: r1(pa), home: r1(ph) }, player_projections, poll_picks: [], period_points,
        team_stats: [{ team: K.a, stat: 'touchdowns', value: r1(tA), low: Math.max(td0.a, Math.floor(tA - 1.6)), high: Math.ceil(tA + 1.8) }, { team: K.h, stat: 'touchdowns', value: r1(tH), low: Math.max(td0.h, Math.floor(tH - 1.6)), high: Math.ceil(tH + 1.8) },
          { team: K.a, stat: 'sacks', value: 2.4, low: 0, high: 5 }, { team: K.h, stat: 'sacks', value: 2.6, low: 0, high: 5 }, { team: K.a, stat: 'field goals', value: r1(mean(D, o => o.fgA)), low: 0, high: 4 }, { team: K.h, stat: 'field goals', value: r1(mean(D, o => o.fgH)), low: 0, high: 4 }],
        market_reads: [{ market: 'overtime', team: 'game', probability: Math.max(1, Math.round(100 * Pr(D, o => o.ot))), basis: 'stand-in' }], key_factors: ['stand-in'], risks: ['stand-in'] };
    }
    if (kind !== 'picks') return null;
    const team_picks = [], totNow = st.a0 + st.h0, absM = Math.abs(pa - ph);
    team_picks.push(tp('Moneyline', fav, Math.max(wA, wH), fav, 'score', absM));
    { const L = half5(Math.max(0.5, absM - 1.5)), p = Pr(D, o => mar(o) > L); team_picks.push(tp('Spread', `${fav} -${L}`, p, fav, 'score', absM, { alt_pick: `${dog} +${L + 7}`, alt_confidence: pc(Pr(D, o => -mar(o) < L + 7)) })); }
    { const L = +G.overUnder || half5(tot), po = Pr(D, o => o.A + o.H > L), ov = po >= 0.5, alt = ov ? L - 7 : L + 7;
      team_picks.push(tp(`Total ${unit}`, `${ov ? 'Over' : 'Under'} ${L}`, ov ? po : 1 - po, 'game', 'score', tot, { alt_pick: `${ov ? 'Over' : 'Under'} ${alt}`, alt_confidence: pc(ov ? Pr(D, o => o.A + o.H > alt) : Pr(D, o => o.A + o.H < alt)) }));
      const far = half5(qtl(D.map(o => o.A + o.H), 0.08)); if (far > totNow) team_picks.push(tp(`Total ${unit} (alternate)`, `Over ${far}`, Pr(D, o => o.A + o.H > far), 'game', 'score', tot)); }
    for (const [k, fn, pr, now] of [[K.a, o => o.A, pa, st.a0], [K.h, o => o.H, ph, st.h0]]) { const L = half5(pr - 6.5); if (L > now) team_picks.push(tp(`${k} Team Total`, `Over ${L}`, Pr(D, o => fn(o) > L), k, 'score', pr)); }
    const partT = i => mean(D, o => o.parts[i][0] + o.parts[i][1]);
    if (st.partNow <= 2 && !st.fin) { const t1 = partT(0) + partT(1), L = half5(t1 + 3.5); team_picks.push(tp(`1st Half Total ${unit}`, `Under ${L}`, Pr(D, o => o.parts[0][0] + o.parts[0][1] + o.parts[1][0] + o.parts[1][1] < L), 'game', 'score', t1));
      const m1 = mean(D, o => o.parts[0][0] + o.parts[1][0] - o.parts[0][1] - o.parts[1][1]), s1 = m1 >= 0 ? K.a : K.h, sm = o => (s1 === K.a ? 1 : -1) * (o.parts[0][0] + o.parts[1][0] - o.parts[0][1] - o.parts[1][1]);
      team_picks.push(tp('1st Half Spread', `${s1} +2.5`, Pr(D, o => sm(o) > -2.5), s1, 'score', Math.abs(m1))); }
    if (st.partNow <= 1 && !st.fin) { const t = partT(0), L = half5(t + 3); team_picks.push(tp(`1st Quarter Total ${unit}`, `Under ${L}`, Pr(D, o => o.parts[0][0] + o.parts[0][1] < L), 'game', 'score', t)); }
    for (const i of [1, 2, 3]) { if (st.partNow > i + 1 || st.fin) continue; const t = partT(i), L = Math.max(0.5, half5(t - 3.5)); team_picks.push(tp(`${S.part(i)} Total ${unit}`, `Over ${L}`, Pr(D, o => o.parts[i][0] + o.parts[i][1] > L), 'game', 'score', t)); }
    if (st.partNow <= 3 && !st.fin) { const m3 = mean(D, o => o.parts.slice(0, 3).reduce((s, x) => s + x[0] - x[1], 0)), s3 = m3 >= 0 ? K.a : K.h; team_picks.push(tp('Winner After 3 Quarters', s3, Pr(D, o => { const d = o.parts.slice(0, 3).reduce((s, x) => s + x[0] - x[1], 0); return s3 === K.a ? d > 0 : d < 0; }), s3, 'score', Math.abs(m3))); }
    { const tds = mean(D, o => o.tdA + o.tdH), L = Math.max(td0.a + td0.h + 0.5, half5(tds - 1)), p = Pr(D, o => o.tdA + o.tdH > L); team_picks.push(tp('Total Touchdowns', `Over ${L}`, p, 'game', 'touchdowns', tds)); }
    team_picks.push(tp('Game Goes to Overtime', 'No', 1 - Pr(D, o => o.ot), 'game', 'score', 0));
    team_picks.push(tp('Total Sacks', 'Over 3.5', 0.6, 'game', 'sacks', 5));
    // props: the quarterback's passing, the runner's rushing and a touchdown, the receivers' yards and catches
    const player_props = [];
    const prop = (who, market, line, pick, pj, sd, extra = {}) => { const p = pick === 'over' ? Phi((pj - line) / sd) : Phi((line - pj) / sd), step = sd > 20 ? 15 : sd > 3 ? 10 : 1, al = pick === 'over' ? Math.max(0.5, line - step) : line + step, ap = pick === 'over' ? Phi((pj - al) / sd) : Phi((al - pj) / sd);
      player_props.push({ player: who, market, line: String(line), pick, projection: Math.round(pj * 10) / 10, confidence: Math.max(51, pc(p)), hit_rate: '6/10', alt_line: `${pick === 'over' ? 'Over' : 'Under'} ${al}`, alt_confidence: pc(ap), alt_hit_rate: '8/10', range_low: Math.max(0, Math.floor(pj - 1.6 * sd)), range_high: Math.ceil(pj + 1.6 * sd), reason: 'stand-in', against: 'game script', risk: 'GAME SCRIPT: stand-in', risk_clear: 70, still_open: true, rechecked: false, ...extra }); };
    const one = (x, market, labs, rate, sd0, off) => { const now = nowOf(x, ...labs), pj = now + rate * left, L = Math.max(now + 0.5, half5(pj - off)); prop(nameOf(x.p), market, L, pj >= L ? 'over' : 'under', pj, Math.max(0.5, sd0 * Math.sqrt(left))); };
    for (const [i, x] of pl.entries()) {
      if (x.role === 'QB') { one(x, 'Passing Yards', ['pyds'], x.pyds, 55, i % 2 ? 12 : 4); one(x, 'Passing Touchdowns', ['ptd'], x.ptd, 0.9, 0.3); }
      else if (x.role === 'RB') { one(x, 'Rushing Yards', ['ruyds'], x.ruyds, 24, 6); const tdn = nowOf(x, 'td'); if (!tdn) prop(nameOf(x.p), 'Anytime Touchdown', 0.5, x.td * left > 0.5 ? 'over' : 'under', x.td * left, 0.5); }
      else { one(x, 'Receiving Yards', ['reyds'], x.reyds, 24, 5); one(x, 'Receptions', ['rec'], x.rec, 1.8, 0.8); }
    }
    return { team_picks, player_props };
  }

  function tennisStandIn(kind, G, feed, K, tag) {
    const ai = G.additionalInfo || {}, best = +ai.bestOf || 3, need = Math.ceil(best / 2), sa = +G.awayTeamScore || 0, sh = +G.homeTeamScore || 0, live = G.status !== 'scheduled' && !isFin(G);
    const rk = p => +((feed.players || []).find(x => x.id === p) || {}).primaryRanking || 50;
    const pSet = 0.5 + Math.max(-0.2, Math.min(0.2, (rk(G.homePlayerId) - rk(G.awayPlayerId)) / 100));
    const D = []; for (let k = 0; k < 3000; k++) { let a = live ? sa : 0, h = live ? sh : 0, games = 0; while (a < need && h < need) { const w = rnd() < pSet; const l = Math.floor(rnd() * 4); games += 4 + Math.min(3, l) + (l === 3 && rnd() < 0.5 ? 1 : 0); if (w) a++; else h++; } D.push({ a, h, games }); }
    const wA = Pr(D, o => o.a > o.h), fav = wA >= 0.5 ? K.a : K.h, sets = mean(D, o => o.a + o.h), games = mean(D, o => o.games);
    if (kind === 'reading') return { summary: `${fav} should win ${tag}.`, winner: { team: fav, win_probability: pc(Math.max(wA, 1 - wA)), projected_score: `${K.a} ${mean(D, o => o.a).toFixed(1)} - ${K.h} ${mean(D, o => o.h).toFixed(1)}` }, projected_points: { away: Math.round(mean(D, o => o.a) * 10) / 10, home: Math.round(mean(D, o => o.h) * 10) / 10 },
      player_projections: [], poll_picks: [], period_points: [], team_stats: [{ team: K.a, stat: 'games', value: Math.round(games / 2 * 10) / 10, low: 8, high: 22 }, { team: K.h, stat: 'games', value: Math.round(games / 2 * 10) / 10, low: 8, high: 22 }], market_reads: [], key_factors: ['stand-in'], risks: ['stand-in'] };
    const L = best - 0.5, po = Pr(D, o => o.a + o.h > L), GL = half5(games);
    return { team_picks: [tp('Match Winner', fav, Math.max(wA, 1 - wA), fav, 'score', sets), tp('Total Sets', `${po >= 0.5 ? 'Over' : 'Under'} ${L}`, Math.max(po, 1 - po), 'game', 'score', sets),
      tp('Total Games', `Over ${GL - 6}`, Pr(D, o => o.games > GL - 6), 'game', 'score', games)], player_props: [] };
  }
  /** Which game a reading's briefing is about: its "# GAME (SPORT…)" heading and the line under it — the sides' keys ("Memphis Tigers (MEM)",
   *  a tennis player's initial and last name) among the plan's games of that sport, the nearest start to the line's own: Real moves a
   *  game's dateTime to the real tip (02:00 → 02:10), so the plan's start is matched within 6 hours, never exactly. */
  function gameOfBriefing(txt) {
    const m = /# GAME \(([A-Z]+)[^\n]*\n([^\n]+)/.exec(txt); if (!m) return null; const sport = m[1].toLowerCase(), line = m[2];
    const tm = /\w{3}, \d\d \w{3} \d{4} \d\d:\d\d:\d\d GMT/.exec(line), at = tm ? Date.parse(tm[0]) : NaN;
    const off = g => (Number.isFinite(at) ? Math.abs(Date.parse(g.start) - at) : 0);
    const has = g => { if (g.sport === 'tennis') { const [a, h] = String(g.label).split(' v '); return line.includes(a) && line.includes(h); } const [a, h] = String(g.label).split(' @ '); return line.includes(`(${a})`) && line.includes(`(${h})`); };
    const hits = planGames.filter(g => g.sport === sport && off(g) <= 6 * 3600000 && has(g)).sort((x, y) => off(x) - off(y));
    if (hits.length) return hits[0];
    const same = planGames.filter(g => g.sport === sport && Number.isFinite(at) && off(g) === 0); return same.length === 1 ? same[0] : null;
  }
  /** A deep reading's check step: the reading it was sent ("# YOUR READING (to check)"), as it was — the stand-in agrees with itself. */
  function checkOf(msg) {
    const i = msg.indexOf('# YOUR READING (to check)\n'); if (i < 0) return null;
    const s = msg.slice(i + '# YOUR READING (to check)\n'.length), j = s.indexOf('\n# ');
    try { return JSON.parse(j < 0 ? s : s.slice(0, j)); } catch { return null; }
  }
  /** What one Claude call gets → { what, g, o } (o null: the stand-in had no answer) */
  function answer(sys, msg, t) {
    let o = null, what = String(sys).slice(0, 24), g = null;
    if (/^You are a sharp/.test(sys)) {
      const c = checkOf(msg); if (c) { o = c; what = 'check'; const m = /\(stand-in · (\w+):(\d+)\)/.exec(String(c.summary || '')); g = m ? { sport: m[1], id: +m[2] } : null; }
      else { g = gameOfBriefing(msg); o = g ? standIn('reading', g.sport, g.id, t) : null; what = 'reading'; }
    }
    else if (/^You turn a finished/.test(sys)) { const m = /\(stand-in · (\w+):(\d+)\)/.exec(msg); g = m ? { sport: m[1], id: +m[2] } : null; o = g ? standIn('picks', g.sport, g.id, t) : null; what = 'picks'; }
    else if (/^You review your own/.test(sys)) { o = GRADE; what = 'review'; }
    return { what, g, o };
  }
  return { SPEC, stateOf, simulate, footSim, keysOf, propPlayers, propPlayersAny, footPlayers, topPlayer, standIn, gameOfBriefing, answer, GRADE };
}
module.exports = { makeStandIn, SPEC, Phi, boxNum };
