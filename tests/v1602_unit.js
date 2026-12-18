// 1.60.2 — the user's report after 1.60.1 (MCI @ BAR, in play 0-1 at 53:00): "Confidence far from the live math — E. Anderson Passes Over
// 32.5 — said 73%, ~2% (has 15, needs 18 more … subbed off 50')" and "Odd confidence — E. Anderson Goals + Assists (own line) Under 0.5 98%".
// An earlier reading's prop was carried into the new one at its projection's price with the player already off, and a prop of a player out
// (outProps prices it 2 / 98) stayed among the picks. Each check fails on 1.60.1. The fixtures are made up.
// Run: node tests/v1602_unit.js   (V1602_FILE = an older copy runs it on one)
'use strict';
const { load } = require('./_script');
const path = require('path');
const FILE = process.env.V1602_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));

const NAMES = ['outProps', 'dropSettled', 'carryEarlier', 'genLines', 'goneFor', 'findBox', 'cur', 'settings'], ST = () => ({ settings: { minConf: 60, learn: true, totalsHigh: true } });
let S; try { S = load(['playerOut', 'lbOut', ...NAMES], ST(), { file: FILE }); } catch { S = load(NAMES, ST(), { file: FILE }); } // (1.60.1 has no playerOut)
const names = { a: ['MCI', 'Man City', 'Manchester City'], h: ['BAR', 'Barcelona'] };
const pl = (teamId, playerId, first, last, stats) => ({ teamId, playerId, player: { firstName: first, lastName: last }, statValues: sv(stats) });
const game = { id: 7, sport: 'soccer', status: 'inprogress', period: 2, periodName: '2nd Half', timeRemainingMinutes: 53, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2 };
const stats = {
  playerBoxScores: [pl(1, 'p9', 'Elliot', 'Anderson', { min: 50, pass: '15/18', goal: 0, ast: 0 }), pl(1, 'p10', 'Phil', 'Foden', { min: 53, pass: '30/34', goal: 0, ast: 0, sot: 1 })],
  gameBoxScore: { teamBoxScores: [{ teamId: 1, subMinutes: { p9: { subOffMinute: "50'" } } }, { teamId: 2 }], periods: [] },
  stats: { injuries: [] } };
const outOf = name => { try { const f = S.playerOut; return typeof f === 'function' ? f(name, 'soccer', stats) : null; } catch { return null; } };

// ── 1. carryEarlier: an earlier Over on a player now off is slipping, never kept at its projection's price ──
{
  const pre = { at: Date.now() - 3 * 3600e3, kind: 'pre', sport: 'soccer', names };
  const prop = (pick, line, c, o = {}) => ({ player: 'E. Anderson', team: 'MCI', market: 'Passes', line, pick, confidence: c, projection: 40, range_low: 28, range_high: 52, reason: 'r', against: 'a', ...o });
  const ctx = { T: 60, sport: 'soccer', names, cap: 95, proj: () => ({ projection: 40, range_low: 28, range_high: 52 }), at0: () => 15, state: () => ({ done: null }), anchored: () => null,
    price: () => 73, priceOf: () => 73, out: row => outOf(row.player) };
  const P = { team_picks: [], player_props: [] };
  const o = S.carryEarlier(P, [{ t: prop('over', '32.5', 78), isProp: true, r: pre, done: null }, { t: prop('under', '45.5', 70), isProp: true, r: pre, done: null }], ctx);
  check('the rule finds him out: subbed off at 50\'', /subbed off 50/.test(String(outOf('E. Anderson') || '')), outOf('E. Anderson'));
  check('an earlier "Passes Over 32.5" for a player subbed off is not carried at its projection\'s 73% — it is slipping', !P.player_props.some(t => t.pick === 'over') && o.slipping.some(x => /Over 32\.5/.test(x.txt)), { props: P.player_props, slip: o.slipping });
  check('…his earlier Under is not carried either (what he has is final: nothing more to back)', !P.player_props.some(t => t.pick === 'under'), P.player_props);
  // a player still on is carried as before
  const P2 = { team_picks: [], player_props: [] };
  S.carryEarlier(P2, [{ t: { ...prop('over', '32.5', 78), player: 'P. Foden' }, isProp: true, r: pre, done: null }], ctx);
  // (review) a won Over of his gets no next line; the same line in this reading of a player out is slipping, not "kept"
  const P3 = { team_picks: [], player_props: [] };
  const o3 = S.carryEarlier(P3, [{ t: prop('over', '12.5', 80), isProp: true, r: pre, done: 'won' }], ctx);
  check('(review) a won Over of a player now off gets no next line', !P3.player_props.length && !o3.next.length, { props: P3.player_props, next: o3.next });
  const P4 = { team_picks: [], player_props: [{ ...prop('over', '32.5', 2), out_now: "subbed off 50'", against_own: 70 }] };
  const o4 = S.carryEarlier(P4, [{ t: prop('over', '32.5', 78), isProp: true, r: pre, done: null }], ctx);
  check('(review) the same line in this reading (outProps\' 2%): the earlier Over is slipping, not counted as kept', o4.slipping.length === 1 && !o4.kept.length && !P4.player_props[0].carry, { slip: o4.slipping, kept: o4.kept });
  check('a player still on is carried as before (73%)', P2.player_props.length === 1 && P2.player_props[0].confidence === 73 && P2.player_props[0].own === 'carry', P2.player_props);
}

// ── 2. outProps then dropSettled: Claude's own prop of a player out leaves the picks (the report's Under 0.5 at 98%) ──
{
  const rec = { sport: 'soccer', names, live: { away: 0, home: 1, period: '2nd Half', pnum: 2, clock: '53:00' }, frac: 0.41, fracRaw: 0.41, pred: { projected_points: { away: 1.1, home: 1.6 } } };
  const lend = fn => { Object.assign(S.cur, { liveBox: stats.playerBoxScores, livePeriods: [], liveTeamBox: stats.gameBoxScore.teamBoxScores, liveInjuries: [], preds: {} }); return fn(); };
  const pred = { team_picks: [], player_props: [
    { player: 'E. Anderson', team: 'MCI', market: 'Goals + Assists (own line)', line: '0.5', pick: 'under', confidence: 80, projection: 0.1, still_open: true },
    { player: 'P. Foden', team: 'MCI', market: 'Passes', line: '45.5', pick: 'over', confidence: 66, projection: 50, range_low: 40, range_high: 60, still_open: true }] };
  S.outProps(pred, 'soccer', rec, game, stats, lend);
  const an = pred.player_props[0];
  check('outProps still prices his Under 0.5 as won in all but name (98, out_now: subbed off)', an.confidence === 98 && /subbed off/.test(an.out_now || ''), an);
  S.dropSettled(pred, game, names, 'soccer');
  check('dropSettled leaves the prop of a player out of the game out of the picks — no 98% Under on the board', !pred.player_props.some(t => t.player === 'E. Anderson'), pred.player_props.map(t => t.player));
  check('…a player still on stays', pred.player_props.some(t => t.player === 'P. Foden'), pred.player_props.map(t => t.player));
  check('(review) counted apart: not "the score had already decided" (removed 0, removed_out 1)', pred.removed === 0 && pred.removed_out === 1, [pred.removed, pred.removed_out]);
}

// ── 3. genLines: no panel line for a player out of the game ──
{
  const pred = { projected_points: { away: 1.1, home: 1.6 }, team_stats: [], team_picks: [], player_props: [], player_projections: [
    { player: 'E. Anderson', team: 'MCI', stats: [{ stat: 'PASS', value: 40, att: 46, low: 28, high: 52 }, { stat: 'SOT', value: 1.2, low: 0, high: 3 }] },
    { player: 'P. Foden', team: 'MCI', stats: [{ stat: 'PASS', value: 50, att: 56, low: 40, high: 60 }, { stat: 'SOT', value: 1.6, low: 0, high: 4 }] }] };
  const seen = [];
  let g = null; try { g = S.genLines(pred, { sport: 'soccer', names, live: null, T: 60, fracRaw: 1, out: name => { seen.push(name); return null; } }); } catch (e) { g = { err: String(e) }; }
  // pre-game: the rule is never asked (a player can't be out before kick-off by this rule)
  check('pre-game, the panel\'s own lines never ask whether a player is out', !seen.length, seen);
  const src = require('fs').readFileSync(FILE, 'utf8');
  check('in play, genLines skips a player the rule finds out (and the reading passes it the rule)', /if \(live && typeof ctx\.out === 'function'[^\n]*ctx\.out\(pl\.player\)[^\n]*\) continue;/.test(src) && /genLines(?:Gen)?\(res\.pred, \{[^\n]*out: name => playerOut\(name, sport, data\.stats(?:, gameNow, true)?\)/.test(src));
  check('(review) the reading\'s card says why they were left out', /p\.removed_out \? `<div class="dim msg">\$\{p\.removed_out\} prop[^\n]*players out of the game/.test(src));
  check('(review) flipCheck: a prop of a player out goes against no earlier pick', /delete t\.flip; delete t\.alt_flip;\n\s*if \(isProp && t\.out_now\) continue;/.test(src));
  check('…and carryEarlier is passed the same rule (1.70.0 (d)\'s review: with the game and the save after it — an ejection read at the save)', /out: row => playerOut\(row\.player, sport, data\.stats(?:, gameNow, true)?\)/.test(src));
}

// ── 4. (review) the Live board: an earlier reading's open line on a player now out is no row ──
{
  let r = null; try { Object.assign(S.cur, { liveBox: stats.playerBoxScores, liveTeamBox: stats.gameBoxScore.teamBoxScores, liveInjuries: [] }); r = [S.lbOut('E. Anderson', 'soccer'), S.lbOut('P. Foden', 'soccer')]; } catch (e) { r = String(e); }
  check('(review) the Live board\'s rule reads the box it holds: Anderson out, Foden on', Array.isArray(r) && /subbed off/.test(r[0] || '') && r[1] == null, r);
  const src = require('fs').readFileSync(FILE, 'utf8');
  check('(review) lbPool leaves out an open prop line of a player out', /if \(isProp && !\(st && st\.done\) && lbOut\(row\.player, rec\.sport\)\) continue;/.test(src));
}

console.log(`\n${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
