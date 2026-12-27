#!/usr/bin/env node
// A recorded live game as states (1.79.0, part TA): what Real showed at each round of the recorder (tools/watch/collect.js: a round every
// 75 s — the game's whole feed, then its /stats a moment later; a file only when the answer changed, and index.jsonl of { r, at, n, f }).
//   const { recStates, recGames } = require('./rec');
//   recGames(snapsDir) → [{ sport, id, start, a, h, s, ak, hk, final }] — final: null (never seen final) or { a, h, at, g, tb, rows, pb }: the
//     last final round's score, game object, team rows, period rows and player rows — THE TRUTH, in no state;
//   recStates(snapsDir, sport, id) → [{ at, round, game, tb, rows, pb, boxAt, boxRound, scorers }] — one per recorded round in play, in order.
//     game   Real's live game object as the panel would hold it (the round's feed: clock, period, score, possession, the bonus, timeouts,
//            Real's notice …; there is no /light signed out) — only the fields below: no odds, line, spread or moneyline of Real's game is
//            copied (as recon.js's STATIC_G), nor anything only a final carries;
//     tb     Real's live team rows (every column, soccer's line-ups, bench and subMinutes), rows its period rows, pb its player rows — as
//            they came: real minutes, onCourtAt, ice time (the only states that have them: a finished feed has no shifts or substitutions
//            in basketball and the NHL). NB in the top soccer leagues Real's live rows say `minutes: 1` for everyone (no `min`);
//     boxAt  when that box was read, boxRound its round: the round's own, or — an unchanged answer is not written again — the newest before it.
// A round counts when anything of the game was written in it while the feed says it is in play (breaks included: Real's own words, "Half",
// "End Q1", "1st Int"). A box Real already marks final is never paired with a game still in play (the newest one before it is).
// CLI: node rec.js <snapsDir> [<sport>_<id>] — the games, their rounds in play and what they hold; exits 2 when a state breaks a rule.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const rdGz = f => { try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8')); } catch { return null; } };
const isFin = g => !!g && (g.isClosed === true || /^(final|closed|complete)/i.test(String(g.status || '')));
const inPlay = g => !!g && !isFin(g) && !/^(scheduled|created|pre)/i.test(String(g.status || '')) && !/postpon|cancel|abandon|forfeit|delayed/i.test(String(g.status || ''));
const KEEP = ['id', 'sport', 'season', 'seasonType', 'status', 'dateTime', 'day', 'week', 'channel', 'homeTeamId', 'awayTeamId', 'homePlayerId', 'awayPlayerId', 'homeTeamKey', 'awayTeamKey', 'conference', 'isMatchSport', 'onFieldAmount', 'numTimeoutsTotal',
  'period', 'periodName', 'timeRemainingMinutes', 'timeRemainingSeconds', 'clockDecimal', 'isClosed', 'awayTeamScore', 'homeTeamScore', 'context', 'contextInfo', 'possessionTeamId', 'additionalInfo', 'scorers', 'homeInBonus', 'awayInBonus', 'awayTimeoutsLeft', 'homeTimeoutsLeft', 'largestLead', 'leadChanges', 'activeRun', 'display'];
const slimTeam = t => t && { id: t.id, sport: t.sport, key: t.key, name: t.name, displayName: t.displayName, avatar: t.avatar, conference: t.conference };
const slimG = g => { const o = {}; for (const k of KEEP) if (g[k] !== undefined) o[k] = g[k]; for (const k of ['awayTeam', 'homeTeam', 'awayPlayer', 'homePlayer']) if (g[k]) o[k] = slimTeam(g[k]); return o; };
const DIR = /^([a-z]+)_(\d+)$/;
/** index.jsonl → [{ r, at, n, f }] in order (a line cut short by a stop is skipped). */
const indexOf = dir => { let t = ''; try { t = fs.readFileSync(path.join(dir, 'index.jsonl'), 'utf8'); } catch { return []; } return t.split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(e => e && e.f && Number.isFinite(+e.r)); };
const boxFinal = st => ((st && st.playerBoxScores) || []).some(r => r && isFin({ status: r.gameStatus }));
const boxOf = st => ({ tb: (st && st.gameBoxScore && st.gameBoxScore.teamBoxScores) || null, rows: (st && st.gameBoxScore && st.gameBoxScore.periods) || null, pb: (st && st.playerBoxScores) || null, scorers: (st && st.metadata && st.metadata.scorers) || null });
function recStates(snapsDir, sport, id) {
  const dir = path.join(path.resolve(snapsDir), `${sport}_${id}`), ix = indexOf(dir).filter(e => e.n === 'feed' || e.n === 'stats'), out = [];
  let G = null, box = null; // (Real's newest game object and its newest box of a game still in play)
  for (const r of [...new Set(ix.map(e => +e.r))]) {
    const es = ix.filter(e => +e.r === r), fe = es.filter(e => e.n === 'feed').pop(), se = es.filter(e => e.n === 'stats').pop();
    if (fe) { const F = rdGz(path.join(dir, fe.f)); if (F && F.game) G = F.game; }
    if (se) { const S = rdGz(path.join(dir, se.f)); if (S && !boxFinal(S)) box = { at: se.at, r, ...boxOf(S) }; }
    if (!inPlay(G)) continue;
    out.push({ at: Date.parse((fe || se).at), round: r, game: slimG(G), tb: box && box.tb, rows: box && box.rows, pb: box && box.pb, boxAt: box ? Date.parse(box.at) : null, boxRound: box ? box.r : null, scorers: box && box.scorers });
  }
  return out;
}
function recGames(snapsDir) {
  const root = path.resolve(snapsDir), out = [];
  for (const d of (fs.existsSync(root) ? fs.readdirSync(root) : []).sort()) {
    const m = DIR.exec(d); if (!m) continue; const dir = path.join(root, d), ix = indexOf(dir), feeds = ix.filter(e => e.n === 'feed'); if (!feeds.length) continue;
    const F = rdGz(path.join(dir, feeds[feeds.length - 1].f)), G = F && F.game; if (!G) continue;
    let final = null;
    if (isFin(G)) { const se = ix.filter(e => e.n === 'stats').pop(), S = se ? rdGz(path.join(dir, se.f)) : null; final = { a: +G.awayTeamScore, h: +G.homeTeamScore, at: Date.parse(feeds[feeds.length - 1].at), g: slimG(G), ...boxOf(S) }; }
    out.push({ sport: m[1], id: m[2], start: G.dateTime || null, a: G.awayTeamId, h: G.homeTeamId, s: G.season, ak: (G.awayTeam && G.awayTeam.key) || G.awayTeamKey || null, hk: (G.homeTeam && G.homeTeam.key) || G.homeTeamKey || null, final });
  }
  return out;
}
/** What a state may never hold → [words] (the CLI's and the unit test's check). */
function stateFaults(S) {
  const bad = []; let pr = -1, pa = 0;
  S.forEach((s, i) => { const at = `state ${i} (round ${s.round})`, g = s.game;
    if (isFin(g)) bad.push(`${at}: a final game`); const od = /"([^"]*(?:spread|moneyline|overUnder|odds)[^"]*)":/i.exec(JSON.stringify(g)); if (od) bad.push(`${at}: ${od[1]}`);
    if ((s.pb || []).some(r => r && isFin({ status: r.gameStatus }))) bad.push(`${at}: a final box`); if (!(s.round > pr)) bad.push(`${at}: rounds out of order`); if (!(s.at >= pa)) bad.push(`${at}: goes back in time`);
    if (s.boxRound != null && s.boxRound > s.round) bad.push(`${at}: a box of a later round`); pr = s.round; pa = s.at; });
  return bad;
}
module.exports = { recStates, recGames, stateFaults, slimG };
if (require.main === module) {
  const [root, one] = process.argv.slice(2); if (!root) { console.error('usage: node rec.js <snapsDir> [<sport>_<id>]'); process.exit(2); }
  const HELD = require('./held').here().check(); let bad = 0, nS = 0, nB = 0, lag = 0, lagN = 0, shut = 0;
  for (const g of recGames(root)) {
    if (one && `${g.sport}_${g.id}` !== one) continue; if (HELD.no(g.sport, { id: g.id, at: g.start })) { shut++; continue; } // (a game kept shut: not a word of it, held.js)
    const S = recStates(root, g.sport, g.id), F = stateFaults(S); bad += F.length; nS += S.length;
    const own = S.filter(s => s.boxRound === s.round).length, withPb = S.filter(s => (s.pb || []).length).length; nB += withPb;
    for (const s of S) { if (!s.rows || !s.rows.length) continue; const sc = s.rows.filter(r => !/^(H|E|SO)$/i.test(String(r.label || ''))).reduce((a, r) => a + (+r.awayTeamScore || 0) + (+r.homeTeamScore || 0), 0); lagN++; if (sc !== +s.game.awayTeamScore + +s.game.homeTeamScore) lag++; }
    console.log(`${`${g.sport}_${g.id}`.padEnd(20)} ${g.ak} @ ${g.hk} · ${S.length} rounds in play (${own} with their own box, ${withPb} with players) · ${g.final ? `final ${g.final.a}-${g.final.h}` : 'no final yet'}${F.length ? ` · ${F.length} FAULTS: ${F.slice(0, 3).join('; ')}` : ''}`);
  }
  console.log(`${nS} states, ${nB} with players · the box's own score differs from the game's in ${lag} of ${lagN} (Real's box lags its feed) · faults ${bad}`);
  if (shut) console.log(`${shut} recorded game${shut > 1 ? 's are' : ' is'} shut (held.js) and left out`); if (bad) process.exit(2);
}
