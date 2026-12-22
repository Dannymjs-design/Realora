// Players' lines at any moment of a finished game, rebuilt STRICT from the feed's own plays (1.70.13, part TA).
//   const { plineOf } = require('./pline'); const P = plineOf(sport, finalStats, { game });
//   for (const p of playsInGameOrder) P.see(p);  …  P.rows({ per, e }) → rows in Real's /stats → playerBoxScores shape at that moment.
// WHERE THE NUMBERS COME FROM. Each play's `metadata[playerId]` is that player's running line at that moment, in Real's stat-type ids (the
// same ids as the box's `type`); a snapshot can be partial (a Block play can carry `reb` only), so the newest value of EACH KEY is his
// line then — never the newest snapshot whole. The ids were measured against Real's final boxes on 30 finals a sport (RECON.md, "Players'
// lines"); an id not measured, or measured below ~90 % exact, is left out — never guessed. A few columns come from the plays themselves:
//   basketball — free throws made = pts − 2·FGM − 3PM of the running line; attempted = the FreeThrows plays' "m/a" and an and-1's own
//     ("0/1" / "1/1" on the basket's play, `metadata.fts`), never under the made;
//   the NHL — faceoffs taken: each Faceoff play's two players (the winner's count is the running line's own); a goalie's shots against: a
//     goal reaches his line only on his next save, so it is counted on him until then;
//   football — rushing and receiving touchdowns: the Touchdown plays (their first player, by the play's subType); a college quarterback's
//     rushing yards less the yards lost on his sacks (Real's college box counts them, its running line doesn't; the NFL's counts neither);
//   soccer — cards from the Card plays (tag 9220 red, else yellow), minutes on the pitch from the starting XI (the final box's `lineup`,
//     or — a box with no line-up — its players who are not on its bench list: both are known at kick-off) and the Substitution plays
//     (minute = the play's own clock), Real's way: 90 − 75 = 15 for a sub on at 75'. Added time adds nothing at the end (Real's final
//     box: 90 for a full match). A Substitution play names its two players in either order (on first in ~84 % of TUNE's plays, off first
//     in the rest): the one already on the pitch is the one going off. NB Real's LIVE box gives soccer minutes in some competitions only
//     (the EFL's does; the Bundesliga's, the Premier League's and LaLiga's say 1 for everyone, with no `min`, until after the final):
//     what a candidate reads there live is the line-ups and `subMinutes` of the team boxes, which these minutes stand for.
// IDENTITY ONLY from the game's own final box — playerId, teamId, position, the player's names and jersey, and `started` in the NBA / WNBA
// (Real marks starters only there; who starts is known at the tip) — **never** a stat value, minutes, `didNotPlay` or anything else of the
// final. A number the plays cannot rebuild is ABSENT from the row (not 0, not the final): basketball's and the NHL's rows carry NO minutes
// (a finished feed has no substitution or shift), no +/-, no oreb / dreb, no time on ice; football's none of snaps. A player is in the
// rows from his first appearance (a running line, or a play naming him), an NBA / WNBA starter and a soccer starter from the start.
// Fouls run late: a foul has no play of its own in Real's feed and reaches the running line only on the player's next play (check_pline.js
// counts it).
'use strict';
const HOOPS = new Set(['nba', 'wnba', 'ncaam', 'ncaaw']), FOOT = new Set(['nfl', 'ncaaf']);
const famOf = sport => (HOOPS.has(sport) ? 'hoops' : FOOT.has(sport) ? 'foot' : sport);
// metadata id → [label, Real's type] (measured: RECON.md). A pair column ("m/a") is built from two ids.
const MAP = {
  hoops: { 1: 'pts', 2: 'ast', 3: 'reb', 4: 'stl', 5: 'blk', 6: 'to', 7: 'pf', 19: 'fga', 20: 'fgm', 21: '3pm', 22: '3pa' },
  nhl: { 1: 'pts', 2: 'goal', 3: 'ast', 5: 'pim', 11: 'sog', 24: 'sv', 25: 'sa', 60: 'hits', 61: 'blks', 62: 'gva', 63: 'tka', 66: 'fow' },
  foot: { 1: 'yds', 3: 'td', 15: 'fl', 30: 'ptd', 31: 'pyds', 32: 'int', 33: 'att', 34: 'cmp', 41: 'sack', 60: 'ruyds', 61: 'car', 90: 'reyds', 91: 'tgt', 92: 'rec', 125: 'solo', 129: 'dsack', 132: 'ff', 133: 'fr', 135: 'dint', 164: 'fgm', 165: 'fga', 173: 'punt' },
  soccer: { 1: 'goal', 2: 'ast', 10: 'chance', 11: 'sot', 17: 'save' },
};
const SV = (type, label, value) => ({ type, value, label });
const isThree = p => { const l = String(p.label || p.metricLabel || ''); if (/\btwo\b|layup|dunk|tip|hook|floater|alley|putback/i.test(l)) return false; if (/\bthree\b|\bbomb\b|3-?pt|3-point|heave/i.test(l)) return true; const d = +p.distance; return Number.isFinite(d) && d >= 22; };
const ftOf = p => { const m = /(\d+)\s*\/\s*(\d+)/.exec(String(p.label || p.metricLabel || (p.metadata && p.metadata.fts) || '')); if (m) return [+m[1], +m[2]]; const t = +(p.additionalInfo && p.additionalInfo.totalFreeThrows); return [+p.points || 0, Number.isFinite(t) && t > 0 ? t : Math.max(1, +p.points || 0)]; };
const QB = new Set(['QB']), DEF = new Set(['DB', 'LB', 'DL', 'DE', 'DT', 'CB', 'S', 'OLB', 'ILB', 'MLB', 'NT', 'FS', 'SS']);
/** The final box's identity of each player (never a number of the final). */
function identityOf(finalStats, sport) {
  const id = new Map(), lineup = new Map();
  for (const r of (finalStats && finalStats.playerBoxScores) || []) {
    if (!r || r.playerId == null) continue; const p = r.player || {};
    id.set(String(r.playerId), { playerId: r.playerId, teamId: r.teamId, position: r.position || null, started: (sport === 'nba' || sport === 'wnba') && (r.started === 1 || r.started === true) ? 1 : (sport === 'nba' || sport === 'wnba') ? 0 : undefined,
      player: { id: p.id != null ? p.id : r.playerId, sport, teamId: p.teamId != null ? p.teamId : r.teamId, firstName: p.firstName || null, lastName: p.lastName || null, displayName: p.displayName || null, jersey: p.jersey != null ? p.jersey : null } });
  }
  if (sport === 'soccer') for (const t of (finalStats && finalStats.gameBoxScore && finalStats.gameBoxScore.teamBoxScores) || []) for (const x of Object.values(t.lineup || {})) if (x && x.id != null) lineup.set(String(x.id), t.teamId); // (the starting XI: known at kick-off)
  if (sport === 'soccer') for (const t of (finalStats && finalStats.gameBoxScore && finalStats.gameBoxScore.teamBoxScores) || []) { // (a box with no line-up — 11 of TUNE's 585 with player rows: Real has no id for one player of one side, and leaves both line-ups empty —: the side's players who are not on its bench list are the eleven, or the ten it knows)
    if ([...lineup.values()].some(v => String(v) === String(t.teamId)) || !Array.isArray(t.bench) || !t.bench.length) continue;
    const sub = new Set(t.bench.map(x => x && String(x.id))), xi = [...id.values()].filter(x => String(x.teamId) === String(t.teamId) && !sub.has(String(x.playerId))); if (xi.length === 11 || xi.length === 10) for (const x of xi) lineup.set(String(x.playerId), t.teamId);
  }
  return { id, lineup };
}
/** A soccer play's minute as Real's clock shows it (the clock counts up: the minute itself; added time "45+3" stays 45 / 90). */
const socMin = p => { const m = +p.timeRemainingMinutes; return Number.isFinite(m) ? m : null; };
function plineOf(sport, finalStats, opts = {}) {
  const fam = famOf(sport), M = MAP[fam]; if (!M) return null;
  const { id: ID, lineup } = identityOf(finalStats, sport);
  const SUB1 = sport === 'soccer' && String(opts.id != null ? opts.id : '').length >= 9 ? 1 : 0; // (measured on TUNE: games Real numbers from 100000000 on — EFL, Liga MX — count a player coming on from the minute before: on at 59' plays 32 (the rest 90 − 59 = 31); off at 46' plays 46 in both)
  const L = new Map(), seen = new Set(), fta = new Map(), fot = new Map(), cards = new Map(), on = new Map(), off = new Map(), gaP = new Map(), inNet = new Map(), rutd = new Map(), retd = new Map(), lost = new Map(), subM = new Map(); // (football: touchdowns by play, a college quarterback's yards lost on sacks)
  const add = (m, k, n) => m.set(k, (m.get(k) || 0) + n);
  const appear = pid => { if (pid != null) seen.add(String(pid)); };
  if (sport === 'nba' || sport === 'wnba') for (const [k, x] of ID) if (x.started === 1) seen.add(k);
  if (sport === 'soccer') for (const k of lineup.keys()) { seen.add(k); on.set(k, 0); }
  function see(p) {
    if (!p || p.deletedAt) return;
    const md = p.metadata;
    if (md && typeof md === 'object') for (const [k, v] of Object.entries(md)) {
      if (!/^\d+$/.test(k) || !v || typeof v !== 'object') continue;
      let o = L.get(k); if (!o) { o = {}; L.set(k, o); }
      for (const [kk, vv] of Object.entries(v)) if (M[kk] && typeof vv === 'number' && Number.isFinite(vv)) o[kk] = vv;
      if (fam === 'nhl' && v[25] != null) { gaP.delete(k); const I = ID.get(k); if (I && I.position === 'G') inNet.set(String(I.teamId), k); } // (a goalie's shots against now include every goal so far)
      seen.add(k);
    }
    for (const q of [p.primaryPlayerId, p.secondaryPlayerId, p.tertiaryPlayerId]) if (sport !== 'soccer') appear(q); // (soccer: who is on is the XI and the subs — a play's buildUp names are read off no player)
    const t = p.type;
    if (fam === 'hoops') {
      if (t === 'FreeThrows' && p.primaryPlayerId != null) add(fta, String(p.primaryPlayerId), ftOf(p)[1]);
      else if (t === 'FieldGoalMade' && p.primaryPlayerId != null) { const m = /^(\d+)\/(\d+)$/.exec(String((md && md.fts) || '')), n = m ? +m[2] : (+p.points || 0) - (isThree(p) ? 3 : 2) > 0 ? 1 : 0; if (n > 0) add(fta, String(p.primaryPlayerId), n); } // (an and-1, made or missed)
    }
    if (fam === 'foot' && !(p.additionalInfo && p.additionalInfo.noPlay)) {
      if (t === 'Touchdown' && p.primaryPlayerId != null) { if (p.subType === 'Rush') add(rutd, String(p.primaryPlayerId), 1); else if (p.subType === 'PassCompleted') add(retd, String(p.primaryPlayerId), 1); }
      if (t === 'Sack' && sport === 'ncaaf') { const y = Math.abs(+(p.additionalInfo && p.additionalInfo.totalYardsGained)) || 0, q = [p.primaryPlayerId, p.secondaryPlayerId, p.tertiaryPlayerId].find(x => x != null && (ID.get(String(x)) || {}).position === 'QB'); if (q != null && y) add(lost, String(q), y); }
    }
    if (fam === 'nhl' && t === 'Goal' && !/empty[\s-]*net/i.test(String(p.label || p.metricLabel || ''))) { for (const [tid, gk] of inNet) if (String(tid) !== String(p.teamId) && !(md && md[gk] && md[gk][25] != null)) add(gaP, gk, 1); } // (a goal reaches the goalie's line only on his next save: counted till then, on the goalie his side last had in net)
    if (fam === 'nhl' && t === 'Faceoff') for (const q of [p.primaryPlayerId, p.secondaryPlayerId]) if (q != null) add(fot, String(q), 1);
    if (fam === 'soccer') {
      if (t === 'Card' && p.primaryPlayerId != null) { const k = String(p.primaryPlayerId), c = cards.get(k) || { y: 0, r: 0 }; if ((p.tags || []).includes(9220)) c.r++; else c.y++; cards.set(k, c); }
      if (t === 'Substitution') { // (Real names the player coming on first in most feeds and the one going off first in others: the one on the pitch now is the one going off)
        const m = socMin(p), a = p.primaryPlayerId != null ? String(p.primaryPlayerId) : null, b = p.secondaryPlayerId != null ? String(p.secondaryPlayerId) : null, isOn = k => k != null && on.has(k) && !off.has(k);
        const [kOn, kOff] = isOn(b) && !isOn(a) ? [a, b] : isOn(a) && !isOn(b) ? [b, a] : [a, b];
        const at = `${+p.timeRemainingMinutes}${+p.timeRemainingSeconds > 0 ? `+${+p.timeRemainingSeconds}` : ''}'`; if (m != null) { if (kOff != null) subM.set(kOff, { ...subM.get(kOff), subOffMinute: at }); if (kOn != null) subM.set(kOn, { ...subM.get(kOn), subOnMinute: at }); }
        if (kOff != null) off.set(kOff, m); if (kOn != null && !on.has(kOn)) { on.set(kOn, m != null ? m - SUB1 : null); seen.add(kOn); }
      }
      if (md) for (const k of Object.keys(md)) if (/^\d+$/.test(k) && !on.has(k) && !lineup.has(k)) seen.delete(k); // (a running line of a player not on — a bench player Real lists — is no appearance)
    }
  }
  /** The rows at a moment: at = { min } (soccer: the minute played in the half, its added minutes counted — Real's live box: 46 at 45+1, 91
   *  at 90+1; the end of the game 90, as Real's final box) — only soccer reads it. */
  function rows(at = {}) {
    const out = [];
    for (const k of seen) {
      const I = ID.get(k); if (!I) continue; // (no identity: not in Real's box — left out)
      const o = L.get(k) || {}, g = id => (o[id] != null ? o[id] : 0), sv = [];
      let minutes;
      if (fam === 'hoops') {
        const pts = g(1), fgm = g(20), fga = Math.max(g(19), fgm), tpm = g(21), tpa = Math.max(g(22), tpm), ftm = Math.max(0, pts - 2 * fgm - tpm), fa = Math.max(fta.get(k) || 0, ftm);
        sv.push(SV(1, 'pts', pts), SV(3, 'reb', g(3)), SV(2, 'ast', g(2)), SV(4, 'stl', g(4)), SV(5, 'blk', g(5)), SV(26, 'fg', `${fgm}/${fga}`), SV(27, '3fg', `${tpm}/${tpa}`), SV(28, 'fts', `${ftm}/${fa}`), SV(6, 'to', g(6)), SV(25, 'pf', g(7)));
      } else if (fam === 'nhl') {
        if (I.position === 'G') { const sa = Math.max(g(25) + (gaP.get(k) || 0), g(24)); sv.push(SV(34, 'sv/s', `${g(24)}/${sa}`), SV(5, 'pim', g(5)), SV(3, 'ast', g(3))); }
        else { const ft = Math.max(fot.get(k) || 0, g(66)); sv.push(SV(1, 'pts', g(1)), SV(2, 'goal', g(2)), SV(3, 'ast', g(3)), SV(5, 'pim', g(5)), SV(11, 'sog', g(11)), SV(60, 'hits', g(60)), SV(61, 'blks', g(61)), SV(62, 'gva', g(62)), SV(63, 'tka', g(63)), ft > 0 ? SV(77, 'fo', `${g(66)}/${ft}`) : SV(6, 'fo%', '.0')); } // (Real's live box: `fo` once he has taken one, else `fo%` ".0")
      } else if (fam === 'foot') {
        const pos = String(I.position || ''), ry = g(60) - (lost.get(k) || 0), rt = rutd.get(k) || 0, ct = retd.get(k) || 0;
        if (QB.has(pos)) sv.push(SV(44, 'c/att', `${g(34)}/${Math.max(g(33), g(34))}`), SV(31, 'pyds', g(31)), SV(30, 'ptd', g(30)), SV(32, 'int', g(32)), SV(61, 'car', g(61)), SV(60, 'ruyds', ry), SV(62, 'rutd', rt), SV(41, 'sack', g(41)), SV(15, 'fl', g(15)));
        else if (DEF.has(pos)) sv.push(SV(125, 'solo', g(125)), SV(135, 'int', g(135)), SV(129, 'sack', g(129)), SV(132, 'ff', g(132)), SV(133, 'fr', g(133)));
        else if (pos === 'K') sv.push(SV(171, 'fg%', `${g(164)}/${Math.max(g(165), g(164))}`));
        else if (pos === 'P') sv.push(SV(173, 'punt', g(173)));
        else if (pos === 'LS' || pos === 'OL') continue; // (no line the plays carry)
        else { sv.push(SV(1, 'yds', g(1)), SV(3, 'td', g(3)), SV(61, 'car', g(61)), SV(60, 'ruyds', ry), SV(62, 'rutd', rt), SV(92, 'rec', g(92)), SV(90, 'reyds', g(90)), SV(95, 'retd', ct), SV(15, 'fl', g(15))); if (sport === 'nfl') sv.push(SV(91, 'tgt', g(91))); } // (college boxes carry no targets)
      } else if (fam === 'soccer') {
        const m0 = on.has(k) ? on.get(k) : null; if (m0 == null) continue;
        const now = Number.isFinite(+at.min) ? +at.min : null, end = off.has(k) && off.get(k) != null ? Math.min(90, off.get(k)) : now;
        minutes = end == null ? undefined : Math.max(0, end - Math.min(90, m0));
        const c = cards.get(k) || { y: 0, r: 0 };
        if (I.position === 'G') sv.push(SV(17, 'save', g(17)));
        else sv.push(...(minutes != null ? [SV(15, 'min', String(minutes))] : []), SV(1, 'goal', g(1)), SV(2, 'ast', g(2)), SV(10, 'chance', String(g(10))), SV(11, 'sot', String(g(11))), SV(12, 'yellow', c.y), SV(13, 'red', c.r));
      }
      const row = { id: null, sport, playerId: I.playerId, teamId: I.teamId, position: I.position, ...(I.started !== undefined ? { started: I.started } : {}), ...(minutes != null ? { minutes, seconds: 0 } : {}), statValues: sv, player: { ...I.player }, src: 'plays' };
      out.push(row);
    }
    return out;
  }
  /** A side's count summed over its players' lines (basketball's reb / ast / pf): the rows given, by label. */
  const sum = (rws, teamId, label) => rws.filter(r => String(r.teamId) === String(teamId)).reduce((a, r) => { const v = (r.statValues || []).find(x => x.label === label); return a + (v ? +v.value || 0 : 0); }, 0);
  /** Real's `subMinutes` at this moment (the whole game's map): who came on and who went off by the rule above, the minute in the box's own
   *  words ("46'", "90+1'") from the play's clock — the words of 3,767 of 3,805 substitutions in TUNE's final boxes. */
  const subs = () => Object.fromEntries([...subM].map(([k, v]) => [k, { ...v }]));
  return { see, rows, sum, subs, fam, ids: () => [...seen] };
}
const PLINE_V = 8; // (bumped with any change of the rebuild: recon's pb cache is keyed by it)
module.exports = { PLINE_V, plineOf, MAP, famOf, identityOf, isThree, ftOf };
