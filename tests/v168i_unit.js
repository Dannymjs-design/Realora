// 1.68.0 (i) — the cards and the Results tab, for every sport: a player's last 10 and his venue / opponent splits on his prop card and the
// Live board's, the trusted-market badge, why a number came down, the typical miss beside the projected total and margin, what the check
// of the reading's numbers found, the players scaled to fit their team, the chat's sighting under a reviewed miss, a player's line by
// period, and where the review stands. All display only. The NBA box below is in the shape of Real's /stats (the players' names made up);
// Real's /playerstretch answers in the shape collect reads (`firstSectionTitle`, `averageStats`); the rest is made up in Real's shapes.
//   node tests/v168i_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check of 1–9 not marked
//   "(guard)" fails on 1.67.0, and every R check not marked "(guard)" on the group's first build, before its review — `git show
//   fa3b210:real-predictor.user.js`; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
/** A check whose body may throw (a name the copy lacks): a throw is WRONG, with its message. f → [ok, got]. */
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const H1 = 3600e3;

// ── the game: SAC @ OKC in the 2nd quarter, 1:15 left, 47-51 ──
const GID = 24255, A = 30, H = 18, NM = { a: ['SAC', 'Kings', 'Sacramento Kings'], h: ['OKC', 'Thunder', 'Oklahoma City Thunder'] };
const game = (x = {}) => ({ id: GID, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: new Date(Date.now() - 0.75 * H1).toISOString(),
  homeTeamId: H, awayTeamId: A, period: 2, periodName: '2', timeRemainingMinutes: 1, timeRemainingSeconds: 15, awayTeamScore: 47, homeTeamScore: 51,
  awayTeam: { id: A, sport: 'nba', key: 'SAC', name: 'Kings' }, homeTeam: { id: H, sport: 'nba', key: 'OKC', name: 'Thunder' }, ...x });
const pre = () => game({ status: 'scheduled', period: 0, periodName: '', timeRemainingMinutes: null, timeRemainingSeconds: null, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 2 * H1).toISOString() });
// a box row as Real's /stats has it: [id, team, first, last, started, minutes, seconds, pts, reb, ast, pf]
const row = (id, tid, first, last, st, mm, ss, pts, reb, ast, pf) => ({ id: 2056026900 + id, sport: 'nba', season: 2027, playerId: 20003700 + id, teamId: tid, position: 'G', started: st, minutes: mm, seconds: ss,
  onCourtAt: new Date().toISOString(), gameStatus: 'inprogress', didNotPlay: false, injuryStatus: null,
  statValues: [{ type: 8, value: mm, label: 'min' }, { type: 1, value: pts, label: 'pts' }, { type: 3, value: reb, label: 'reb' }, { type: 2, value: ast, label: 'ast' }, { type: 25, value: pf, label: 'pf', size: 'sm' }],
  player: { id: 20003700 + id, sport: 'nba', teamId: tid, firstName: first, lastName: last, displayName: `${first[0]}. ${last}`, jersey: id }, team: { id: tid, key: tid === H ? 'OKC' : 'SAC' } });
const BOX = [
  row(12, A, 'Dario', 'Acorn', 1, 17, 19, 8, 2, 5, 2), row(16, A, 'Dom', 'Sable', 1, 14, 58, 12, 9, 2, 3), row(18, A, 'Zeke', 'Lavell', 1, 12, 41, 3, 1, 1, 1), row(14, A, 'Dev', 'Hunt', 1, 16, 52, 6, 4, 0, 1),
  row(2, H, 'Sami', 'Gale', 1, 16, 46, 12, 3, 1, 1), row(4, H, 'Aday', 'Marr', 1, 13, 57, 10, 3, 1, 0), row(6, H, 'Jay', 'Willis', 0, 10, 44, 0, 6, 2, 1), row(8, H, 'Jared', 'Kane', 1, 14, 34, 9, 0, 1, 2)];
const PROJ = (player, team, pts, reb = 4) => ({ player, team, stats: [{ stat: 'min', value: 30 }, { stat: 'pts', value: pts, low: pts * 0.6, high: pts * 1.4 }, { stat: 'reb', value: reb }] });
const rec = (x = {}) => ({ at: Date.now() - 3 * H1, ver: 'test', kind: 'pre', sport: 'nba', label: 'SAC @ OKC', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null, start: new Date(Date.now() - 0.75 * H1).toISOString(),
  pred: { summary: 's', winner: { team: 'OKC', win_probability: 70, projected_score: 'SAC 108 - OKC 116' }, projected_points: { away: 108.4, home: 116.2 },
    team_picks: [{ market: 'Spread', pick: 'OKC -4.5', team: 'OKC', counts: 'score', confidence: 66, reason: 'r', against: 'a' }],
    player_props: [{ player: 'Dario Acorn', team: 'SAC', market: 'Points', pick: 'over', line: '17.5', projection: 19, range_low: 12, range_high: 26, confidence: 66, reason: 'r' },
      { player: 'Dom Sable', team: 'SAC', market: 'Rebounds', pick: 'over', line: '11.5', projection: 13, range_low: 8, range_high: 18, confidence: 68, reason: 'r' },
      { player: 'Sami Gale', team: 'OKC', market: 'Points', pick: 'under', line: '30.5', projection: 28, range_low: 20, range_high: 36, confidence: 64, reason: 'r' }],
    player_projections: [PROJ('Dario Acorn', 'SAC', 18), PROJ('Dom Sable', 'SAC', 14, 13), PROJ('Zeke Lavell', 'SAC', 20), PROJ('Dev Hunt', 'SAC', 11),
      PROJ('Sami Gale', 'OKC', 32), PROJ('Aday Marr', 'OKC', 6), PROJ('Jay Willis', 'OKC', 9), PROJ('Jared Kane', 'OKC', 14)],
    poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] }, ...x });
const onScreen = (S, r, g = game(), box = BOX) => Object.assign(S.cur, { sport: 'nba', key: `nba:${GID}`, gameId: GID, watch: { sport: 'nba', id: GID }, game: g, data: r, preds: { pre: r, live: null, half: null, live2: null },
  liveBox: box, livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' });

// ── 1. a player's last 10 and his splits (#52, #133, #84) ──
const kp = (id, tid, f, l) => ({ id, teamId: tid, firstName: f, lastName: l, position: 'G' });
const logs = pts => pts.map(p => ({ played: true, homeTeamId: H, awayTeamId: A, teamId: A, statValues: [{ label: 'min', value: 30 }, { label: 'pts', value: p }, { label: 'reb', value: 4 }] }));
const STRETCH = (n, pts) => ({ firstSectionTitle: `Averages · ${n} games`, averageStats: [{ label: 'PTS', value: String(pts) }, { label: 'REB', value: '4.2' }] });
const DATA = () => ({ key: [kp(101, A, 'Dario', 'Acorn'), kp(102, H, 'Sami', 'Gale')], feeds: [{ playerBoxScores: logs([20, 25, 18, 30, 22, 23, 19, 27, 21, 24, 40, 40]) }, { playerBoxScores: logs([10, 12, 9]) }],
  splits: { 101: { venue: STRETCH(14, 25.1), vsNow: STRETCH(2, 27), vsLast: STRETCH(4, 22.5), home: false }, 102: { venue: STRETCH(2, 30), vsNow: { firstSectionTitle: 'Averages · 0 games', averageStats: [] }, vsLast: null, home: true } },
  game: { homeTeamId: H, awayTeamId: A } });
{
  const S = load(['cur', 'view', 'settings', 'plsKeep', 'plsHtml', 'bookLineOf', 'propRow', 'lbRowHtml', 'tagBets'], { settings: { minConf: 60, totalsHigh: false, open: true } });
  const r = rec(), d = DATA();
  let K = null; try { K = S.plsKeep(d, r.pred, { props: [{ player: 'Sami Gale', market: 'Points', pick: 'over', line: '9.5', gen: 1 }] }, 'nba', NM); } catch (e) { K = { err: e.message }; }
  const e = K && K.m && K.m['dario acorn|points'];
  T('1. bookLineOf gives the median beside the average: his last 10 played (20 25 18 30 22 23 19 27 21 24) — median 22.5, average 22.9', () => { const b = S.bookLineOf(d)('Dario Acorn', 'Points'); return [!!b && b.med === 22.5 && Math.abs(b.avg - 22.9) < 1e-9 && b.n === 10, b]; });
  T('1. kept at the save as `pls`, outside pred: his last 10 (n 10, median 22.5, avg 22.9), away this season 25.1 in 14, vs OKC 27 in 2 this season and 22.5 in 4 last season', () => [!!e && e.n === 10 && e.md === 22.5 && e.av === 22.9 && JSON.stringify(e.v) === '[14,25.1]' && e.h === 0 && JSON.stringify(e.o) === '[2,27]' && JSON.stringify(e.l) === '[4,22.5]' && e.vs === 'OKC', K]);
  T('1. …a split under its sample left out (at home in 2 of the 3 needed; 0 games against OKC), a part of the game never kept; numbers and the key only', () => {
    const g = K && K.m && K.m['sami gale|points'];
    return [!!K && !!K.m && !K.m['dario acorn|1st half points'] && (!g || (!g.v && !g.o && !g.l)) && Object.keys(K.m).length <= 60 && !JSON.stringify(K).includes('firstSectionTitle'), K]; });
  T('1. the card\'s line: "His numbers last 10: 22.5 median · 22.9 avg · away this season 25.1 (14 games) · vs OKC 27 (2 games this season), 22.5 (4 games last season)"', () => { const h = txt(S.plsHtml(r.pred.player_props[0], { ...r, pls: K })); return [h === 'His numbers last 10: 22.5 median · 22.9 avg · away this season 25.1 (14 games) · vs OKC 27 (2 games this season), 22.5 (4 games last season)', h]; });
  T('1. …her numbers in a women\'s game; a line of the panel\'s own from before 1.68 its average alone (t.book); nothing on a settled card', () => {
    const w = txt(S.plsHtml(r.pred.player_props[0], { ...r, sport: 'wnba', pls: K })), gb = txt(S.plsHtml({ player: 'Jay Willis', market: 'Points', gen: 1, book: { n: 8, avg: 9.25 } }, r)), st = S.plsHtml(r.pred.player_props[0], { ...r, pls: K }, { done: 'won' });
    return [/^Her numbers last 10:/.test(w) && gb === 'His numbers last 8: 9.3 avg' && st === '', { w, gb, st }]; });
  // on the card itself and the Live board's
  const r2 = { ...r, pls: K }; try { S.tagBets(r2.pred, NM, 'nba'); } catch { /* checked below */ }
  onScreen(S, r2, pre());
  T('1. drawn on the prop card (propRow) and on the Live board\'s prop card (lbRowHtml)', () => {
    const a = txt(S.propRow(r2.pred.player_props[0])), b = txt(S.lbRowHtml({ t: r2.pred.player_props[0], rec: r2, isProp: true, pct: 66, c: 66, q: 'q', st: null }, 0, NM));
    return [/His numbers last 10: 22\.5 median/.test(a) && /His numbers last 10: 22\.5 median/.test(b), { a: a.slice(0, 200), b: b.slice(0, 200) }]; });
  T('1. (source) kept in run()\'s save beside the checks (made in slices before it — the review\'s R7), and let go by slimOld', () => [/const pg = plsKeepGen\(data, res\.pred, gen, sport, names\); for \(;;\) \{ const r = pg\.next\(\); if \(r\.done\) \{ pls = r\.value; break; \} yield; \}/.test(SRC) && /if \(pls\) out\.pls = pls;/.test(SRC) && /delete v\.pls;/.test(SRC) && /!r\.hk(?: && !r\.\w+)* && !r\.pls\b/.test(SRC), 'source']);
}

// ── 2. trusted markets (#71) ──
const LEARN = (rec0, score = {}) => ({ games: 40, calibV: 2, rec: rec0, calib: {}, calibBy: {}, calibScript: {}, statErr: {}, playbook: [], risk: { misses: 0, yes: 0, partly: 0, no: 0 }, shown: { w: 0, l: 0 }, score, range: { n: 0, in: 0, below: 0, above: 0 } });
{
  // (1.84.33, R-082: the badge reads the three numbers' record — each bet once a game — from 60 graded picks of 15 games; from 20 before)
  const CT = ['', 'props over', 'props under', 'spread', 'halftime props over', 'total'], MF = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`nba:${i}`, [Date.now() - (i + 1) * 864e5, 1, [[1, 5, 76, 80], [2, 5, 74, 60], [3, 2, 70, 66], [4, 4, 75, 91], [5, 5, 74, 68]].map(([c, per, said, hit]) => Array.from({ length: per }, (_, j) => `p00${c}${said}${((i * per + j) * 37) % 100 < hit ? 1 : 0}`).join('')).join('')]]));
  const S = load(['cur', 'view', 'settings', 'tmBadge', 'tmCat', 'propRow', 'teamRow', 'lbRowHtml', 'tagBets'], { settings: { minConf: 60, open: true }, mapfit: { v: 1, at: Date.now(), md: ['m'], ct: CT, g: MF, o: null, ot: 0 },
    'learn:nba': LEARN({ 'props over': { w: 24, l: 6, p: 0, s: 30 * 76, sn: 30, sw: 24 }, 'props under': { w: 15, l: 10, p: 0, s: 25 * 74, sn: 25, sw: 15 }, spread: { w: 8, l: 4, p: 0, s: 12 * 70, sn: 12, sw: 8 }, 'halftime props over': { w: 20, l: 2, p: 0, s: 22 * 75, sn: 22, sw: 20 }, total: { w: 15, l: 7, p: 0, s: 22 * 74, sn: 22, sw: 15 } }) });
  const r = rec(); onScreen(S, r, pre());
  const P = r.pred.player_props;
  T('2. a prop over: its market\'s 100 graded picks said 76% and 80% came in — "✓ trusted"', () => { const h = S.tmBadge(P[0], true, r); return [/class="tmb ok"/.test(h) && txt(h) === '✓ trusted' && /props over in NBA: the 100 graded picks of 20 games on record, each bet once a game, said 76% on average/.test(h) && /80% came in/.test(h), h]; });
  T('2. a prop under: 100 said 74%, 60% came in — "runs high"', () => { const h = S.tmBadge(P[2], true, r); return [/class="tmb bad"/.test(h) && txt(h) === 'runs high', h]; });
  T('2. (guard) under 60 graded (the spread\'s 40), or between the two (a total said 74%, came in 68%): nothing', () => [S.tmBadge(r.pred.team_picks[0], false, r) === '' && S.tmBadge({ market: 'Total Points', pick: 'Over 220.5', team: 'game' }, false, r) === '', 'none']);
  T('2. an in-game reading reads the in-game record ("in-game props over"); the panel\'s own line and a carried pick: none', () => {
    const live = { ...r, kind: 'live' }, h = S.tmBadge(P[0], true, live);
    return [/in-game props over in NBA: the 80 graded picks of 20 games/.test(h) && S.tmBadge({ ...P[0], gen: 1 }, true, r) === '' && S.tmBadge({ ...P[0], own: 'carry' }, true, r) === '' && S.tmCat({ ...P[0], promoted: true, alt_auto: true }, true, r) === 'safer lines (script)', h]; });
  T('2. on the prop card beside its line, and on the Live board\'s card — the number unchanged', () => {
    try { S.tagBets(r.pred, NM, 'nba'); } catch { /* */ }
    const a = S.propRow(P[0]), b = S.lbRowHtml({ t: P[0], rec: r, isProp: true, pct: 66, c: 66, q: 'q', st: null }, 0, NM);
    return [/class="tmb ok"/.test(a) && /class="tmb ok"/.test(b) && /class="conf [^"]*">66%/.test(a), { a: a.slice(0, 400) }]; });
}

// ── 3. why a number came down (#135) ──
{
  const S = load(['cur', 'settings', 'cdnHtml', 'cdnOf', 'propRow', 'lbRowHtml', 'tagBets'], { settings: { minConf: 60, open: true } });
  const t0 = { player: 'Dario Acorn', team: 'SAC', market: 'Points', pick: 'over', line: '17.5', projection: 19, confidence: 64, reason: 'r' };
  T('3. held to its projection near its line: "↓ read at 64%, first said 78% · held to its projection (near its line)"', () => { const h = S.cdnHtml({ ...t0, cut: { from: 78, why: 'near', sup: 64 } }, 'nba'); return [txt(h) === '↓ read at 64%, first said 78% · held to its projection (near its line)' && /Read at 64%, first said at 78% — held to its projection \(near its line\) \(−14\)/.test(h), h]; });
  T('3. Claude against its own projection, then the track record: the bigger step named, both in the title', () => {
    const h = S.cdnHtml({ ...t0, against_own: 88, raw_confidence: 70, confidence: 64 }, 'nba');
    return [txt(h) === '↓ read at 64%, first said 88% · against its own projection' && /against its own projection \(−18\) · the track record \(−6\)/.test(h), h]; });
  T('3. the live chance (liveProps keeps the number it held as against_own: one step, not two); the pre-game shrink; a player out of the game', () => {
    const a = txt(S.cdnHtml({ ...t0, against_own: 80, cut: { from: 80, why: 'live', sup: 55 }, confidence: 55 }, 'nba')), x = S.cdnOf({ ...t0, against_own: 80, cut: { from: 80, why: 'live', sup: 55 }, confidence: 55 });
    const b = txt(S.cdnHtml({ ...t0, ps0: 72, ps1: 66, confidence: 66 }, 'nba')), c = txt(S.cdnHtml({ ...t0, out_now: 'fouled out', against_own: 70, confidence: 2 }, 'nba'));
    return [a === '↓ read at 55%, first said 80% · held to the live chance' && x.steps.length === 1 && b === '↓ read at 66%, first said 72% · pre-game picks run high' && c === '↓ read at 2%, first said 70% · out of the game', { a, b, c }]; });
  T('3. (guard) a drop under 3 points, a number raised, nothing marked: nothing', () => [S.cdnHtml({ ...t0, raw_confidence: 66, confidence: 64 }, 'nba') === '' && S.cdnHtml({ ...t0, raw_confidence: 60, confidence: 66 }, 'nba') === '' && S.cdnHtml(t0, 'nba') === '', 'none']);
  T('3. on the Live board\'s card under its line (and not on a settled one)', () => { const r = rec(); r.pred.player_props[0] = { ...r.pred.player_props[0], cut: { from: 78, why: 'near', sup: 66 } }; onScreen(S, r, pre()); try { S.tagBets(r.pred, NM, 'nba'); } catch { /* */ } const t = r.pred.player_props[0], h = S.lbRowHtml({ t, rec: r, isProp: true, pct: 66, c: 66, q: 'q', st: null }, 0, NM), d = S.lbRowHtml({ t, rec: r, isProp: true, pct: null, c: 66, q: 'q', st: { done: 'won', p: 1 } }, 0, NM); return [/<div class="why small cdn"[^>]*>↓ read at 66%, first said 78% · held to its projection \(near its line\)<\/div>/.test(h) && !/class="why small cdn"/.test(d), h.slice(0, 600)]; });
}

// ── 4. the typical miss beside the projected total and margin (#131) ──
{
  const st = { settings: { minConf: 60, open: true, totalsHigh: false }, 'learn:nba': LEARN({}, { pre: { n: 20, tot: 20 * 13 * 13, totB: 0, mar: 20 * 12 * 12, marB: 0, nt: 40, team: 0 }, live: { n: 10, tot: 10 * 14 * 14, totB: 0, mar: 10 * 11 * 11, marB: 0, nt: 20, team: 0 } }) };
  const S = load(['cur', 'view', 'settings', 'tyMiss', 'tyTxt', 'tyTile', 'tyLadHtml', 'gameTotHtml', 'fracLeft', 'tileHtml'], st);
  const r = rec(); onScreen(S, r, pre());
  T('4. before the game the Total tile: "Game points: projected 224.6 · typical miss ±13" (the sport\'s 20 graded pre-game readings)', () => { const h = S.gameTotHtml(r, false, false); return [txt(h) === 'Game points: projected 224.6 · typical miss ±13' && /20 graded pre-game readings' projected totals/.test(h), h]; });
  T('4. …the Spread tile: its pick, then "projected OKC by 7.8 · typical miss ±12"', () => { const h = S.tyTile(S.tileHtml('Spread', 'OKC -4.5 66%', 66), r); return [/projected OKC by 7\.8 · typical miss ±12/.test(txt(h)) && /^<div class="tile">[^]*<div class="ts">projected OKC by 7\.8/.test(h), h]; });
  T('4. in play, under the Total and Spread tiles\' heads: the in-game readings\' miss over the share of the game left — "typical miss from here ±N (10 graded in-game readings)"', () => {
    onScreen(S, r, game()); const f = S.fracLeft(S.cur.game, 'nba'), h = txt(S.tyLadHtml(r, 'tot')), want = 14 * Math.sqrt(f), m = /typical miss from here ±(\d+(?:\.\d)?) \(10 graded in-game readings\)/.exec(h);
    const s = txt(S.tyLadHtml(r, 'mar')), ms = /typical miss from here ±(\d+(?:\.\d)?)/.exec(s);
    return [!!m && Math.abs(+m[1] - want) <= 0.51 && !!ms && Math.abs(+ms[1] - 11 * Math.sqrt(f)) <= 0.51, { h, s, want }]; });
  T('4. (guard) under 5 graded readings, a one-on-one sport, the final: nothing', () => {
    const S2 = load(['cur', 'tyTxt', 'tyLadHtml'], { ...st, 'learn:nba': LEARN({}, { pre: { n: 4, tot: 4 * 100, mar: 4 * 100 } }) }); S2.cur.game = pre();
    onScreen(S, r, game({ status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0 }));
    return [S2.tyTxt('nba', 'tot') === '' && S.tyLadHtml(r, 'tot') === '' && S.tyLadHtml({ ...r, sport: 'tennis' }, 'tot') === '', 'none']; });
  T('4. (source) drawn in ladTot and ladSpread under the model line, and on the Spread tile before the game', () => [/mdl \+= tyLadHtml\(rl, 'tot'\);/.test(SRC) && /mdl \+= tyLadHtml\(rl, 'mar'\);/.test(SRC) && /ladTile\('Spread', tyTile\(tile\('Spread', isSpread\), r\), LS\)/.test(SRC), 'source']);
}

// ── 5. what the check of the reading's numbers found (#138) ──
{
  const S = load(['cur', 'settings', 'nckHtml'], { settings: { minConf: 60 } });
  const r = rec();
  T('5. nothing found: "✓ numbers agree" in the reading\'s foot', () => { const h = S.nckHtml({ ...r, checks: { found: [], fixed: 0, left: [], kinds: [] } }); return [txt(h) === '· ✓ numbers agree' && /class="nck ok"/.test(h), h]; });
  T('5. the check step fixed the parts: "✓ numbers checked: the parts didn\'t add up to the score — fixed by the check step"', () => { const h = txt(S.nckHtml({ ...r, checks: { found: ['parts'], fixed: 1, left: [], kinds: [], step: 'ran' } })); return [h === '· ✓ numbers checked: the parts didn\'t add up to the score — fixed by the check step', h]; });
  T('5. left as read (a standard reading); the players scaled to fit; the blend carried in the title', () => {
    const a = S.nckHtml({ ...r, checks: { found: ['winner %', 'players'], fixed: 0, left: ['x'], kinds: ['winner %'], fit: [{ side: 'h', from: 120, to: 116.2 }], carried: { parts: 2, reads: [{ market: 'm', from: 60, to: 64 }], win: { from: 72, to: 70 } } } });
    return [/^· ⚠ numbers checked: the winner's chance didn't fit the margin — left as read \(\+1 more\)$/.test(txt(a)) && /the players added up to more than their team — each player scaled to fit \(Projections\)/.test(a) && /2 parts, 1 yes\/no read, the winner&#39;s chance 72% → 70%|2 parts, 1 yes\/no read, the winner's chance 72% → 70%/.test(a), a]; });
  T('5. (guard) a reading saved without checks, or a one-on-one sport: nothing', () => [S.nckHtml(r) === '' && S.nckHtml({ ...r, sport: 'tennis', checks: { found: [] } }) === '', 'none']);
  T('5. (source) in the reading\'s foot after its made line', () => [/<span class="dim small">\$\{madeLine\}\$\{nckHtml\(r\)\}<\/span>/.test(SRC), 'source']);
}

// ── 6. the players scaled to fit their team (#139) ──
{
  const S = load(['cur', 'settings', 'pfitHtml'], { settings: { minConf: 60 } });
  const r = rec(); const pp = r.pred.player_projections;
  pp[4].stats[1] = { stat: 'pts', value: 29.6, fit_from: 32 }; pp[5].stats[1] = { stat: 'pts', value: 5.6, fit_from: 6 };
  r.checks = { found: ['players'], fixed: 0, left: [], kinds: [], fit: [{ side: 'h', from: 124.5, to: 116.2 }] };
  T('6. "Players scaled to fit their team: OKC\'s listed players added up to 124.5 points, more than the team\'s projected 116.2 — … scaled down to fit (116.2 now) · the most: Sami Gale 32 → 29.6"', () => { const h = txt(S.pfitHtml(r, null)); return [h === 'Players scaled to fit their team: OKC\'s listed players added up to 124.5 points, more than the team\'s projected 116.2 — what each still adds was scaled down to fit (116.2 now) · the most: Sami Gale 32 → 29.6', h]; });
  T('6. (guard) nothing fitted, or the find box searching: nothing', () => [S.pfitHtml(rec(), null) === '' && S.pfitHtml(r, { q: 'x', words: ['x'] }) === '', 'none']);
  T('6. (source) on the Projections tab above the players\' tables', () => [/\+ pfitHtml\(r, FW\)[^\n]*\+ groups\.map\(tableFor\)/.test(SRC), 'source']);
}

// ── 7. the chat's sighting under a reviewed miss (#145) ──
{
  const S = load(['cur', 'settings', 'rvChatHtml', 'rvChatOf'], { settings: { minConf: 60 } });
  const r = rec();
  T('7. "The chat saw: injury — Acorn went to the locker room early in the 3rd", inside .nolog', () => { const h = S.rvChatHtml({ ref: 'P1', pick: 'x', chat: 'INJURY: Acorn went to the locker room early in the 3rd' }, r); return [/^<div class="why nolog rvch"/.test(h) && txt(h) === 'The chat saw: injury — Acorn went to the locker room early in the 3rd', h]; });
  T('7. (guard) the review\'s own rules: a placeholder, the crowd\'s picks, odds or a bet are no sighting', () => [['OTHER: none', 'INJURY: N/A', 'the crowd picked the over', 'odds moved late', 'none', ''].every(c => S.rvChatHtml({ chat: c }, r) === ''), 'none']);
  T('7. (source) under "Why the misses missed", after the reading to add', () => [/A reading to add: \$\{esc\(ky\(x\.add, r\)\)\}<\/div>` : ''\}\$\{rvChatHtml\(x, r(?:, gr)?\)\}<\/div>/.test(SRC), 'source']);
}

// ── 8. a player's line by period (#147) ──
{
  const snap = (pts, reb) => BOX.map(b => ({ playerId: b.playerId, teamId: b.teamId, position: 'G', player: { firstName: b.player.firstName, lastName: b.player.lastName }, statValues: [{ label: 'min', value: '8' }, { label: 'pts', value: String(pts[b.player.lastName] ?? 0) }, { label: 'reb', value: String(reb) }] }));
  const store = { settings: { minConf: 60, open: true }, pbox: { [`nba:${GID}`]: { at: Date.now(), n: { 1: snap({ Acorn: 5, Gale: 7 }, 1) } } } };
  const S = load(['cur', 'settings', 'projLive', 'pperHtml', 'pboxKey'], store);
  const r = rec(); onScreen(S, r);
  const pl = r.pred.player_projections[0], st = Object.fromEntries(pl.stats.map(x => [x.stat, x]));
  T('8. opened under him in play: "By quarter, from Real\'s box at each break: pts: Q1 5 · Q2 so far 3 · reb: Q1 1 · Q2 so far 1" (minutes left out)', () => { const h = txt(S.pperHtml(pl, ['min', 'pts', 'reb'], st, r, S.projLive(r))); return [h === 'By quarter, from Real\'s box at each break: pts: Q1 5 · Q2 so far 3 reb: Q1 1 · Q2 so far 1', h]; });
  T('8. at the half\'s break: the 2nd\'s box is kept — "Q1 5 · Q2 3", nothing under way', () => {
    S.cur.game = game({ periodName: 'Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0 });
    const k = S.pboxKey('nba', GID); const E = { 1: snap({ Acorn: 5 }, 1), 2: snap({ Acorn: 8 }, 2) }; store.pbox[k].n = E;
    const S2 = load(['cur', 'settings', 'projLive', 'pperHtml'], store); onScreen(S2, r, game({ periodName: 'Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0 }));
    const h = txt(S2.pperHtml(pl, ['pts'], st, r, S2.projLive(r))); return [h === 'By quarter, from Real\'s box at each break: pts: Q1 5 · Q2 3', h]; });
  T('8. (guard) a sport the boxes aren\'t kept for, no box kept, or no live numbers: nothing', () => { const S3 = load(['cur', 'settings', 'projLive', 'pperHtml'], { settings: { minConf: 60 } }); onScreen(S3, r); return [S3.pperHtml(pl, ['pts'], st, r, S3.projLive(r)) === '' && S.pperHtml(pl, ['pts'], st, { ...r, sport: 'nhl' }, S.projLive(r)) === '' && S.pperHtml(pl, ['pts'], st, r, null) === '', 'none']; });
  T('8. (source) in the player\'s opened row after his live words', () => [/\$\{plWords\(x, cols, st\)\}\$\{pperHtml\(x, cols, st, r, lv\)\}<\/div>/.test(SRC), 'source']);
}

// ── 9. where the review stands (#151) — in reviewTxt's own sentence on Results (rvFold), only what it doesn't say ──
const stat = (S, x) => (S.rvFold ? String(S.rvFold(x)) : S.rvStatHtml ? txt(S.rvStatHtml(x)) : ''); // (a build before its review: its own line)
{
  const S = load(['cur', 'settings', 'rvStatTxt', 'rvFold', 'rvStatHtml', 'reviewTxt', 'resultsStrip'], { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50 } });
  const r = rec({ ended: true, start: new Date(Date.now() - 4 * H1).toISOString() });
  onScreen(S, r, game({ status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0 }));
  const at = t => new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const BATCH = "Claude is reviewing the game through Anthropic's batch (half price, the cost saver) — the review comes back on its own, usually within the hour";
  T('9. a batch out: reviewTxt\'s sentence, then "· the batch was sent 22 min ago · next look in about 4 min"', () => { const x = { ...r, rvb: { id: 'msgbatch_1', at: Date.now() - 22 * 60000 }, retryAt: Date.now() + 4 * 60000 - 1000, retryWhy: 'batch' }; S.cur.preds.pre = x; const h = String(S.rvFold(x)); return [h === `${BATCH} · the batch was sent 22 min ago · next look in about 4 min`, h]; });
  T('9. Real not answering: "Real didn\'t answer for the game — the review is tried again on its own around <time> · try 3 of 8" (its time once)', () => { const t = Date.now() + 10 * 60000, x = { ...r, retryAt: t, retryWhy: 'real', realFails: 2 }; const h = String(S.rvFold(x)); return [h === `Real didn't answer for the game — the review is tried again on its own around ${at(t)} · try 3 of 8` && h.split(at(t)).length === 2, h]; });
  T('9. its answer unread once; due later; another tab making it', () => {
    const t = Date.now() + 30 * 60000, a = S.rvStatTxt({ ...r, retryAt: t, retryWhy: 'claude', gradeFails: 1 }), due = Date.now() + 15 * 60000, b = S.rvStatTxt({ ...r, gradeAfter: due }), c = S.rvStatTxt({ ...r, gradingAt: Date.now() - 60000, gradingBy: 'other-tab' });
    return [a === "its answer couldn't be read once (the review stops after 3)" && b === `due around ${at(due)}` && /^it is being made in another Real tab/.test(c), { a, b, c }]; });
  T('9. (guard) reviewed, given up, or no review to come (no key, learning off): nothing — reviewTxt says those', () => { const S2 = load(['cur', 'settings', 'rvStatTxt'], { settings: { minConf: 60, learn: true } }); return [S.rvStatTxt({ ...r, graded: { at: 1 } }) === '' && S.rvStatTxt({ ...r, gradeGaveUp: 'real' }) === '' && S2.rvStatTxt(r) === '', 'none']; });
  T('9. (source) folded into reviewTxt\'s sentence where Results says it — the settled readings\' and "This reading:"', () => [/<div class="msg dim">\$\{esc\(rvFold\(r\) \/\*[^*]*\*\/\)\}\.<\/div>/.test(SRC) && /This reading: \$\{esc\(String\(r\.graded\?\.void \? r\.graded\.summary \|\| 'the game wasn\\'t played' : rvFold\(r\)/.test(SRC), 'source']);
}

// ── Its review (R1–R8): each check fails on the build before the fix ──
{
  const r0 = rec({ ended: true, start: new Date(Date.now() - 4 * H1).toISOString() });
  const fin = game({ status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0 });
  // R1 — gradePending's own gates: today's budget spent, a key Anthropic refused — never "due now"
  const day = new Date().toLocaleDateString('en-CA');
  const SB = load(['cur', 'settings', 'rvStatTxt', 'rvFold', 'rvStatHtml', 'reviewTxt'], { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 1 }, spend: { [day]: 5 } }); onScreen(SB, r0, fin);
  T('R1. today\'s budget spent: no "due now" / "due around" — reviewTxt\'s "waits for tomorrow\'s budget" alone', () => { const h = stat(SB, r0); return [!/due now|due around/.test(h) && /waits for tomorrow's budget|^$/.test(h), h]; });
  T('R1. …a batch out with the budget spent: its next look waits for the budget, never "next look in about …"', () => { const x = { ...r0, rvb: { id: 'msgbatch_1', at: Date.now() - 22 * 60000 }, retryAt: Date.now() + 4 * 60000, retryWhy: 'batch' }; SB.cur.preds.pre = x; const h = stat(SB, x); return [!/next look in about/.test(h) && /its next try waits for tomorrow's budget/.test(h), h]; });
  const SK = load(['cur', 'settings', 'rvStatTxt', 'rvFold', 'rvStatHtml', 'reviewTxt', 'keysPrint'], { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50 } }); onScreen(SK, r0, fin);
  T('R1. a key Anthropic refused (reviews paused): no "due now"', () => { SK.store.gradingOffKey = SK.keysPrint(); const h = stat(SK, r0); SK.store.gradingOffKey = ''; return [!/due now|due around/.test(h) && /Reviews are paused|^$/.test(h), h]; });
  // R2 — gradeErrs (a call that failed: no answer, a server error, a rate limit) has no cap of 3 and is not an answer unread
  T('R2. six failed calls: "the call failed 6 times", never "couldn\'t be read" or "3 of 3"', () => { const x = { ...r0, retryAt: Date.now() + 60 * 60000, retryWhy: 'claude', gradeErrs: 6 }; const h = stat(SK, x); return [!/3 of 3|couldn't be read/.test(h) && /the call failed 6 times/.test(h), h]; });
  // R3 — the number first said when liveProps or outProps kept against_own after the track record
  const SC = load(['cdnOf', 'cdnHtml'], { settings: { minConf: 60 } });
  T('R3. liveProps after the track record (Claude 82 → 76 → held to 50): first said 82, the steps add to 32', () => { const x = SC.cdnOf({ player: 'Dario Acorn', market: 'Passing Yards', pick: 'over', line: '220.5', projection: 240, raw_confidence: 82, against_own: 76, cut: { from: 76, sup: 50, why: 'live' }, confidence: 50 }); return [!!x && x.from === 82 && x.steps.reduce((a, s) => a + s[1], 0) === 32, x]; });
  T('R3. outProps after the track record (Claude 80 → 74 → out): first said 80; checkProps\' own number (85, 5+ over the rest) still first', () => {
    const a = SC.cdnOf({ player: 'Dom Sable', market: 'Points', pick: 'over', line: '17.5', projection: 19, raw_confidence: 80, against_own: 74, out_now: 'fouled out', confidence: 2 });
    const b = SC.cdnOf({ player: 'Dom Sable', market: 'Points', pick: 'over', line: '17.5', projection: 12, raw_confidence: 70, against_own: 85, out_now: 'fouled out', confidence: 2 });
    return [!!a && a.from === 80 && !!b && b.from === 85, { a, b }]; });
  // R4 — the number fitPlayers held the players to: the higher of the team's and Claude's own before the blend
  const SF = load(['cur', 'settings', 'pfitHtml', 'fitPlayers'], { settings: { minConf: 60 } });
  T('R4. the players held to Claude\'s own 116 (the blend made it 112): the warning names 116', () => {
    const P = (player, pts) => ({ player, team: 'OKC', stats: [{ stat: 'pts', value: pts }] });
    const reading = { projected_points: { away: 108, home: 112 }, claude_points: { away: 109, home: 116 }, player_projections: [P('A One', 30), P('B Two', 25), P('C Three', 25), P('D Four', 25), P('E Five', 20)] };
    const fit = SF.fitPlayers(reading, { sport: 'nba', names: NM }), h = txt(SF.pfitHtml({ sport: 'nba', names: NM, pred: reading, checks: { found: ['players'], kinds: [], left: [], fit } }, null));
    return [/more than the team's projected 116 \(Claude's own number, before the scoring model's blend made it 112\) — what each still adds was scaled down to fit \(116 now\)/.test(h), h]; });
  // R5 — the ⚠ chip names what is still off first
  const SN = load(['cur', 'settings', 'nckHtml'], { settings: { minConf: 60 } });
  T('R5. the parts fixed, the winner\'s chance still off: "⚠ numbers checked: the winner\'s chance didn\'t fit the margin — still off after the check step (+1 more)"', () => { const h = txt(SN.nckHtml({ sport: 'nba', pred: {}, checks: { found: ['parts', 'winner %'], fixed: 1, left: ['x'], kinds: ['winner %'], step: 'ran' } })); return [h === "· ⚠ numbers checked: the winner's chance didn't fit the margin — still off after the check step (+1 more)", h]; });
  // R6 — noteChat's own gate: a review that had no chat read for the game saw nothing in it
  const SR = load(['cur', 'settings', 'rvChatHtml'], { settings: { minConf: 60 } });
  T('R6. graded.learn.cn 0: no "The chat saw"; with the chat read (cn 12) it shows; the Results line passes the review in', () => {
    const m = { ref: 'P1', pick: 'x', chat: 'INJURY: he looked hurt' }, a = SR.rvChatHtml(m, { ...r0, graded: { learn: { cn: 0 }, misses: [m] } }), b = txt(SR.rvChatHtml(m, { ...r0, graded: { learn: { cn: 12 }, misses: [m] } }));
    return [a === '' && b === 'The chat saw: injury — he looked hurt' && /\$\{rvChatHtml\(x, r, gr\)\}<\/div>/.test(SRC), { a, b }]; });
  // R7 — plsKeep made in slices as a reading lands, a player's logs read once
  const SP = load(['plsKeepGen', 'plsKeep', 'bookLineOf'], { settings: { minConf: 60 } });
  T('R7. plsKeepGen gives the page a turn after each prop it keeps, and its whole run is plsKeep\'s', () => {
    const d = DATA(), props = [{ player: 'Dario Acorn', market: 'Points', pick: 'over', line: '17.5' }, { player: 'Dario Acorn', market: 'Rebounds', pick: 'over', line: '3.5' }, { player: 'Sami Gale', market: 'Points', pick: 'over', line: '9.5' }];
    const g = SP.plsKeepGen(d, { player_props: props }, null, 'nba', NM); let n = 0, out; for (;;) { const x = g.next(); if (x.done) { out = x.value; break; } n++; }
    return [n === 3 && JSON.stringify(out) === JSON.stringify(SP.plsKeep(d, { player_props: props }, null, 'nba', NM)), { n, out }]; });
  T('R7. (guard) bookLineOf the same with its memo: a player outside the key list found in the deep games by his family name, each market his own', () => {
    const d = { key: [], feeds: [], teamData: [{ games: [{ id: 1, dateTime: '2026-12-10T00:00:00Z' }, { id: 2, dateTime: '2026-12-12T00:00:00Z' }] }],
      deep: Object.fromEntries([1, 2].map(id => [id, { playerBoxScores: [0, 1, 2].map(k => ({ playerId: 7, teamId: A, player: { firstName: 'Jay', lastName: 'Willis' }, statValues: [{ label: 'min', value: 20 }, { label: 'pts', value: 10 + id + k }, { label: 'reb', value: 3 }] })).concat([{ playerId: 8, teamId: A, player: { firstName: 'Jo', lastName: 'Gills' }, statValues: [{ label: 'pts', value: 1 }] }]) }])) };
    const b = SP.bookLineOf(d), p = b('Jay Willis', 'Points'), q = b('Jay Willis', 'Rebounds'), z = b('Jo Gills', 'Points');
    return [!!p && p.n === 6 && p.med === 12.5 && !!q && q.avg === 3 && z === null, { p, q, z }]; });
  // R8 — each said once: the review's time in reviewTxt's sentence (no line of its own under the strip), the drop on the Live board only
  const S8 = load(['cur', 'view', 'settings', 'resultsStrip', 'rvFold', 'reviewTxt', 'propRow', 'teamRow', 'lbRowHtml', 'tagBets'], { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, open: true } });
  T('R8. a batch out on Results: the strip draws no review line of its own — the time is said once, in reviewTxt\'s sentence', () => {
    const x = { ...r0, rvb: { id: 'msgbatch_1', at: Date.now() - 22 * 60000 }, retryAt: Date.now() + 4 * 60000, retryWhy: 'batch' }; onScreen(S8, x, fin);
    const h = txt(S8.resultsStrip(x, sl => sl, () => '')) + ' ' + (S8.rvFold ? String(S8.rvFold(x)) : String(S8.reviewTxt(x))); return [!/rvst|Review:/.test(S8.resultsStrip(x, sl => sl, () => '')) && h.split('22 min ago').length === 2, h]; });
  T('R8. why a number came down: not on the Props / Team picks card (its Why line says "Lowered from 78%"), on the Live board\'s card', () => {
    const r = rec(); r.pred.player_props[0] = { ...r.pred.player_props[0], cut: { from: 78, why: 'near', sup: 66 } }; r.pred.team_picks[0] = { ...r.pred.team_picks[0], against_own: 80 }; onScreen(S8, r, pre()); try { S8.tagBets(r.pred, NM, 'nba'); } catch { /* */ }
    const a = S8.propRow(r.pred.player_props[0]), b = S8.teamRow(r.pred.team_picks[0]), c = S8.lbRowHtml({ t: r.pred.player_props[0], rec: r, isProp: true, pct: 66, c: 66, q: 'q', st: null }, 0, NM);
    return [!/class="why small cdn"/.test(a) && !/class="why small cdn"/.test(b) && /Lowered from 78%/.test(txt(a)) && /class="why small cdn"/.test(c), { a: a.slice(0, 300), c: c.slice(0, 300) }]; });
}

done();
