// 1.70.8 (ncaaw) — women's college basketball's games the 1.70.5 tuning run could not price, and what the panel does with their shapes.
//   Real serves no women's college season before 2027 (signed out: every last-season schedule and season feed empty), and lists a small
//   school's games only against the sides it covers — so a side can come to a game with no listed result at all.
//   §1 hoopsModel: a side Real lists none of, whose season feed counts its games (points for and against), is modelled on those season
//      numbers (HOOPS_SEASON0) — 1.70.5 gave the whole game no model (SHORT_LIST needs one listed game). A side with nothing at all — a
//      season opener with no last season — still has none: no prior is made up.
//   §2 the free look with no model says why, by side (flNoModelTxt): "AWY has no finished game on Real this season yet, and Real lists
//      none from last season" — 1.70.5's "Real lists too few of these sides' results" said nothing of which or why.
//   §3 SCORING MODEL's "topped up with last season" only where last season's games are in the numbers (HOOPS_TOPUP_SAID): a women's side
//      with 1–2 games and no last season was told it was topped up.
//   §4 (guards) men's college and the NBA: hoopsModel's answer the same as 1.70.5's to the last digit wherever 1.70.5 had one.
//   node tests/v1708_ncaaw_unit.js   (RP_FILE=<another copy> runs it against that copy — every check not marked "(guard)" fails on 1.70.5)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
require('./_script').always.noOti = 1; // (the NBA's overtime counted once in its totals is tests/lab_ot_once_unit.js's; the NBA is a guard here)
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE && !opts.src ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

const A = 30, H = 18, SEASON = 2027;
const game = (sport, x = {}) => ({ id: 7706, sport, season: SEASON, seasonType: 'regularseason', status: 'scheduled', isClosed: false, dateTime: new Date(Date.now() + 3600e3).toISOString(),
  awayTeamId: A, homeTeamId: H, awayTeam: { id: A, key: 'AWY', name: 'Aways' }, homeTeam: { id: H, key: 'HOM', name: 'Homes' }, period: 0, awayTeamScore: 0, homeTeamScore: 0, ...x });
const row = (s, us, them, v = 'vs') => ({ s, sc: us > them ? `${us}-${them}` : `${them}-${us}`, o: us > them ? 'W' : 'L', v });
const feed = (G, ppg, oppg) => ({ statsInfo: { games: G, season: SEASON, stats: [{ label: 'ppg', value: ppg }, { label: 'oppg', value: oppg }] } });
const dOf = (sport, schA, schH, feeds = [null, null]) => ({ game: game(sport), teamIds: [A, H], flow: { sched: { [A]: schA, [H]: schH }, sums: {}, noShape: 1 }, teamFeeds: feeds, deep: {}, extra: {}, stats: null });
const homeRows = [row(SEASON, 80, 60), row(SEASON, 75, 70, '@'), row(SEASON, 90, 55), row(SEASON, 68, 71, '@'), row(SEASON, 85, 62)];
const NAMES = ['hoopsModel', 'HOOPS_SEASON0', 'HOOPS_TOPUP_SAID', 'flSlim', 'flModel', 'flNoModelTxt', 'flKeys', 'flWords', 'SHORT_LIST', 'seasonOf'];
const S = load(NAMES, { settings: { minConf: 60, learn: true } }), S0 = S;

// ── §1 hoopsModel ──
{
  // a small school on the night of its first listed game: none listed, its season feed 6 games at 61.5 for, 72.0 against
  const d = dOf('ncaaw', [], homeRows, [feed(6, 61.5, 72), feed(5, 79.6, 63.6)]);
  const m = S.hoopsModel(d, 'ncaaw');
  T('§1 a side Real lists none of, with its season feed: a model (1.70.5: none)', () => [!!m && !!m.pre && Number.isFinite(m.pre.final), m && m.pre]);
  T('§1 that side is modelled on its season numbers, said as such (season, listed 0, n = the feed\'s games)', () => { const s = m && m.sides[0]; return [!!s && s.season === true && s.listed === 0 && s.n === 6 && s.f === 61.5 && s.ag === 72, s]; });
  T('§1 the projected score from those numbers: away (61.5 + 63.6) / 2, home (79.6 + 72) / 2', () => [!!m && Math.abs(m.pre.a - (61.5 + 63.6) / 2) < 1e-9 && Math.abs(m.pre.h - (79.6 + 72) / 2) < 1e-9, m && m.pre]);
  T('§1 the free look\'s path the same (flSlim → flModel)', () => { const x = S.flSlim(d, 'ncaaw'); const fm = x && S.flModel('ncaaw', { x, ok: 1 }, game('ncaaw')); return [!!fm && Math.abs(fm.pre.final - m.pre.final) < 1e-9, fm && fm.pre]; });
  T('§1 its words: "Real lists 0 of its 6 games, so the model uses its season\'s numbers"', () => { const w = S.flWords('ncaaw', m, ['AWY', 'HOM']); return [w.warns.some(t => /AWY: Real lists 0 of its 6 games, so the model uses its season's numbers/.test(t)), w.warns]; });
  // (guards) no data at all — a season opener: still no model; and a feed with no points: none
  T('(guard) §1 a side with no listed game and no season feed (a season opener, no last season on Real): no model — no prior made up', () => [S.hoopsModel(dOf('ncaaw', [], homeRows, [null, feed(5, 79.6, 63.6)]), 'ncaaw') === null, 'none']);
  T('(guard) §1 a season feed without its points: no model', () => [S.hoopsModel(dOf('ncaaw', [], homeRows, [{ statsInfo: { games: 6, season: SEASON, stats: [] } }, null]), 'ncaaw') === null, 'none']);
  T('(guard) §1 a season feed of another season: no model', () => [S.hoopsModel(dOf('ncaaw', [], homeRows, [{ statsInfo: { ...feed(6, 61.5, 72).statsInfo, season: 2026 } }, null]), 'ncaaw') === null, 'none']);
}

// ── §2 the free look's words with no model ──
{
  const x = S.flSlim ? S.flSlim(dOf('ncaaw', [], homeRows, [null, null]), 'ncaaw') : null;
  T('§2 flNoModelTxt names the side and why: no finished game this season, none from last season', () => { const t = S.flNoModelTxt('ncaaw', { x }, ['AWY', 'HOM']); return [/^no model for this game: AWY has no finished game on Real this season yet, and Real lists none from last season\.$/.test(t), t]; });
  T('§2 both sides at their season opener: both named', () => { const x2 = S.flSlim(dOf('ncaaw', [], [], [null, null]), 'ncaaw'); const t = S.flNoModelTxt('ncaaw', { x: x2 }, ['AWY', 'HOM']); return [/AWY has no finished game[^;]*; HOM has no finished game/.test(t), t]; });
  T('§2 flHtml uses it (not 1.70.5\'s "Real lists too few of these sides\' results" alone)', () => [/Free look: \$\{esc\(flNoModelTxt\(cur\.sport, e, flKeys\(e\.x, cur\.game\)\)\)\}/.test(SRC), 'flHtml']);
}

// ── §3 "topped up with last season" ──
{
  T('§3 SCORING MODEL\'s topped-up clause asks that last season\'s games are in the numbers (n > cur), for both sides', () => [(SRC.match(/(sa|sh)\.cur < 3 && \(!HOOPS_TOPUP_SAID \|\| \1\.n > \1\.cur\) \? ', topped up with last season'/g) || []).length === 2 && S.HOOPS_TOPUP_SAID === true, 'source']);
  const m = S.hoopsModel(dOf('ncaaw', [row(SEASON, 70, 60), row(SEASON, 66, 75)], homeRows, [null, null]), 'ncaaw');
  T('(guard) §3 a women\'s side with 2 games and no last season: n === cur (so no "topped up")', () => [!!m && m.sides[0].n === 2 && m.sides[0].cur === 2, m && m.sides[0]]);
  const m2 = S.hoopsModel(dOf('ncaam', [row(SEASON - 1, 70, 60), row(SEASON - 1, 72, 61), row(SEASON, 66, 75)], homeRows, [null, null]), 'ncaam');
  T('(guard) §3 men\'s side with 1 game and last season\'s: n > cur (still "topped up")', () => [!!m2 && m2.sides[0].n > m2.sides[0].cur, m2 && m2.sides[0]]);
}

// ── §4 (guards) men's college and the NBA as 1.70.5 wherever 1.70.5 had a model ──
{
  const src5 = gitShow('9a55bde'); // (1.70.5 on main)
  if (!src5) noHistory(check, '9a55bde', '§4 hoopsModel against 1.70.5');
  else {
    const O = load0(['hoopsModel', 'flSlim', 'flModel'], { settings: { minConf: 60, learn: true } }, { src: src5 });
    let n = 0, bad = 0, ex = null;
    // (1.70.8 merge) the merged build's other basketball piece — HOOPS_PRE's NBA home edge and men's `pts` (tests/v1708_hoops_unit.js) — set
    // back to 1.70.5's HOOPS_PRE, so this guard still checks this piece alone: hoopsModel as 1.70.5 wherever 1.70.5 had a model.
    const S = /const HOOPS_PRE = \{[^\n]*\};/.test(SRC) ? load0(['hoopsModel'], { settings: { minConf: 60, learn: true } }, { src: SRC.replace(/const HOOPS_PRE = \{[^\n]*\};/, 'const HOOPS_PRE = { ncaam: { bM: 1.25 } };') }) : S0;
    for (const sport of ['ncaam', 'nba', 'ncaaw']) for (const cases of [
      [homeRows, homeRows.slice(0, 2), [null, null]],
      [[row(SEASON - 1, 70, 60), row(SEASON - 1, 72, 61)], homeRows, [null, feed(5, 79.6, 63.6)]],
      [[row(SEASON, 70, 60)], homeRows, [feed(9, 70, 66), null]], // (SHORT_LIST: 1 of 9 listed)
      [homeRows, [row(SEASON, 60, 70)], [feed(5, 79.6, 63.6), feed(2, 60, 70)]],
    ]) {
      const a = S.hoopsModel(dOf(sport, ...cases), sport), b = O.hoopsModel(dOf(sport, ...cases), sport); n++;
      if (a && a.pre) delete a.pre.pace; // (1.79.0: the possessions a side the two are expected at, kept beside the points for the model in play — tests/v1790m2_unit.js)
      if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; ex = [sport, a && a.pre, b && b.pre]; }
    }
    T(`(guard) §4 hoopsModel the same as 1.70.5 wherever 1.70.5 had a model (${n} cases, NBA, men's and women's college)`, () => [bad === 0, ex]);
  }
}
done();
