// 1.73.0 (the merge) — where this version's projections meet the stat explorer (🔍, 1.71.0–1.71.2): one number for one stat on both.
//   a. counts: a kicker's and a side's field goals (Real's `fg%` "2/3") counted once, on the box the explorer reads and on the card; a bare
//      percentage is no count on either; a kicker's market opens no other stat's bars;
//   b. "tonight so far" on the explorer's page is the card's own "has N", for every number both follow, a player's and a side's, by sport;
//   c. a 4th quarter there is regulation's, as 4th-quarter lines are settled now: a side's by Real's period rows and a player's by the plays,
//      in a game that went to overtime — and the same number the panel settles the line on;
//   d. the deep links: a card's label (the player, the market, the line — what the explorer reads) stands word for word beside the new
//      "Needs N in ~Xm" readout, and its words open that very stat, part, line and side.
//   node tests/v1730sx_unit.js   (RP_FILE=<another copy>: 1.71.2 — the explorer without this version's parts — fails a's kicker and c's settling)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`]; } check(what, !!r[0], r[1]); };
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const NAMES = ['cur', 'view', 'propValue', 'teamCount', 'teamStatAlts', 'sxStats', 'sxStatOf', 'sxTeamBoxVal', 'sxValP', 'sxValPart', 'sxPartSc', 'sxFeedParse', 'sxTonight', 'sxResolve', 'sxRowLine', 'sxGo', 'liveOf', 'trackPick', 'trackHtml', 'propRow', 'nvOf', 'tagBets'];
const S = load(NAMES.filter(has), { settings: { minConf: 60, totalsHigh: true } }, { src: SRC });
for (const n of NAMES) if (!(n in S)) S[n] = () => null; // (a copy without a piece: its checks wrong, never the file stopped)
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value })), flat = h => String(h ?? '').replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// ---------- made-up games, in Real's shapes
const NM = { a: ['AAA', 'Aston', 'Aces'], h: ['HHH', 'Harbor', 'Hawks'] };
const G = (sport, x) => ({ id: 77, sport, season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'AAA', name: 'Aces' }, homeTeam: { id: 2, key: 'HHH', name: 'Hawks' }, dateTime: new Date(Date.now() - 3600e3).toISOString(), timeRemainingMinutes: 6, timeRemainingSeconds: 0, ...x });
const row = (id, tid, pos, o, x = {}) => ({ playerId: id, teamId: tid, position: pos, minutes: 0, seconds: 0, didNotPlay: false, started: 1, player: { id, firstName: ['Ann', 'Bea', 'Cal', 'Dee', 'Eli', 'Fay'][id % 6], lastName: `${'BCDFGHKLMN'[Math.floor(id / 10)]}a${'bdfgklmnrs'[id % 10]}on`, position: pos }, statValues: sv(o), ...x });
const HOOP = (p, m) => ({ min: m, pts: p, reb: 5, ast: 4, fg: `${Math.floor(p / 3)}/9`, '3fg': '2/5', fts: '3/4', stl: 1, blk: 2, to: 3, pf: 2, oreb: 1, dreb: 4 });
const TBOX = { hoops: k => ({ reb: 20 + k, ast: 12 + k, fg: `${22 + k}/48`, 'fg%': '46', '3fg': `${6 + k}/18`, fts: `${8 + k}/11`, stl: 4 + k, blk: 2 + k, to: 7 + k, pf: 9 }), grid: k => ({ yds: 210 + k, ruyds: 90 + k, pyds: 120, td: 0, sack: 1 + k, to: k, int: 1, ptyyds: 35 }), nhl: k => ({ sog: 14 + k, hits: 12 + k, blks: 8 + k, pim: 4, ppo: 2, 'pp%': '50%', fo: `${15 + k}/30` }), soccer: k => ({ sot: 3 + k, cor: 4 + k, yellow: 1, red: k, tkl: 9 + k, chance: 7 }), bb: k => ({ 'h/ab': `${5 + k}/20`, k: 6 + k, so: 6 + k, r: 2 + k }) };
const GAMES = {
  nba: { g: G('nba', { period: 3, periodName: '3rd', awayTeamScore: 70, homeTeamScore: 66 }), tb: TBOX.hoops, box: [1, 2, 3, 4, 5].flatMap(i => [row(i, 1, 'G', HOOP(14, 30), { minutes: 30 }), row(20 + i, 2, 'F', HOOP(13, 30), { minutes: 30 })]) },
  ncaam: { g: G('ncaam', { period: 2, periodName: '2nd', timeRemainingMinutes: 10, awayTeamScore: 45, homeTeamScore: 44 }), tb: TBOX.hoops, box: [1, 2, 3, 4, 5].flatMap(i => [row(i, 1, 'G', HOOP(9, 30), { minutes: 30 }), row(20 + i, 2, 'F', HOOP(8, 30), { minutes: 30 })]) },
  nfl: { g: G('nfl', { period: 3, periodName: '3rd', awayTeamScore: 16, homeTeamScore: 14 }), tb: TBOX.grid, box: [1, 2].flatMap(t => [row(t * 20 + 1, t, 'QB', { 'c/att': '14/22', pyds: 160, ptd: 1, int: 1, car: 3, ruyds: 12, rutd: 0 }), row(t * 20 + 2, t, 'RB', { car: 12, ruyds: 55, lng: 14, rutd: 1, rec: 2, tgt: 3, reyds: 11, retd: 0, yds: 66, td: 1 }), row(t * 20 + 3, t, 'WR', { rec: 5, tgt: 8, reyds: 71, lng: 30, retd: 0, yds: 71, td: 0 }), row(t * 20 + 4, t, 'K', { 'fg%': t === 1 ? '3/4' : '0/1', lng: t === 1 ? 47 : 0, 'xp%': '1/1', pts: t === 1 ? 10 : 1 })]) },
  nhl: { g: G('nhl', { period: 2, periodName: '2nd', awayTeamScore: 2, homeTeamScore: 1 }), tb: TBOX.nhl, box: [1, 2].flatMap(t => [row(t * 20 + 1, t, 'C', { goal: 1, ast: 1, pts: 2, sog: 3, hits: 2, blks: 1, toi: '11:30', fo: '8/15', pim: 2 }), row(t * 20 + 2, t, 'D', { goal: 0, ast: 0, pts: 0, sog: 1, hits: 1, blks: 3, toi: '14:05', 'fo%': '55.5' }), row(t * 20 + 3, t, 'G', { 'sv/s': '13/14', toi: '34:00' })]) },
  soccer: { g: G('soccer', { period: 2, periodName: '2nd Half', clock: { minutes: 60 }, timeRemainingMinutes: 30, awayTeamScore: 1, homeTeamScore: 0 }), tb: TBOX.soccer, box: [1, 2].flatMap(t => [row(t * 20 + 1, t, 'F', { min: 60, goal: t === 1 ? 1 : 0, ast: 0, chance: 3, sot: 2, cc: 1, pass: '20/26', tkl: 1, yellow: 1, red: 0 }), row(t * 20 + 2, t, 'G', { min: 60, save: 3, ga: t === 2 ? 1 : 0, pass: '18/25' })]) },
};
const put = (sport, o = {}) => { const x = GAMES[sport], g = o.g || x.g, tb = x.tb ? [{ teamId: 1, statValues: sv(x.tb(1)) }, { teamId: 2, statValues: sv(x.tb(0)) }] : []; Object.assign(S.cur, { sport, game: g, key: `${sport}:77`, gameId: 77, watch: { sport, id: 77 }, gameAt: Date.now(), boxAt: Date.now(), boxMom: null, liveBox: x.box, liveTeamBox: tb, livePeriods: o.per || [], liveInjuries: [], preds: {}, data: null, phase: 'done' }); return { g, tb }; };
const recOf = (sport, pred = {}) => ({ at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport, id: 77, names: NM, label: 'AAA @ HHH', frac: 1, fracRaw: 1, live: null, bar: 60, start: new Date(Date.now() - 3600e3).toISOString(), pred: { summary: 's', winner: { team: 'HHH', win_probability: 60 }, projected_points: { away: { nba: 112, ncaam: 74, nfl: 24, nhl: 3, soccer: 1.4 }[sport], home: { nba: 113, ncaam: 75, nfl: 23, nhl: 3.1, soccer: 1.3 }[sport] }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [], ...pred } });

// ================= a. counts
{
  const { tb } = put('nfl'), pb = GAMES.nfl.box, K = pb.find(b => b.position === 'K' && b.teamId === 1), alts = S.teamStatAlts('Field Goals', 'nfl');
  const box = { real: true, tb: tb.map(t => ({ teamId: t.teamId, sv: t.statValues.map(q => [q.label, String(q.value)]) })), pb: pb.map(b => ({ teamId: b.teamId, playerId: b.playerId, position: b.position, started: b.started, sv: b.statValues.map(q => [q.label, String(q.value)]) })) };
  T('a1. a side\'s field goals, its kicker\'s "3/4": 3 by the explorer\'s box, by the card\'s count — once, never its tries, never both sides\'; the other side 0, the game 3', () => { const f = l => S.sxTeamBoxVal({ mk: 'Field Goals' }, 'nfl', box, '1', '2', l), r = [f('for'), f('against'), f('game'), S.teamCount(tb, pb, 1, alts), S.teamCount(tb, pb, 2, alts)]; return [r.join() === '3,0,3,3,0', r]; });
  T('a2. …and its touchdowns there are the players\' lines\', the kicker\'s line adding none', () => { const r = [S.sxTeamBoxVal({ mk: 'Touchdowns' }, 'nfl', box, '1', '2', 'for'), S.teamCount(tb, pb, 1, S.teamStatAlts('Touchdowns', 'nfl'))]; return [r[0] === r[1] && r[0] === 1, r]; });
  T('a3. a kicker\'s "Field Goals Made", "Extra Points", "Kicking Points" are read on the card (3, 1, 10) and open no other stat\'s bars in the explorer (it has no pill for them)', () => { const r = ['Field Goals Made', 'Extra Points Made', 'Kicking Points'].map(m => [S.propValue(K, m), S.sxStatOf('nfl', 'p', m)]); return [r.map(x => x[0]).join() === '3,1,10' && r.every(x => x[1] === null), r]; });
  T('a4. basketball\'s field goals are its box\'s own, on both: the "fg%" beside it never read', () => { const x = put('nba'), bx = { real: true, tb: x.tb.map(t => ({ teamId: t.teamId, sv: t.statValues.map(q => [q.label, String(q.value)]) })), pb: [] }, r = [S.sxTeamBoxVal({ mk: 'Field Goals Made' }, 'nba', bx, '1', '2', 'for'), S.teamCount(x.tb, GAMES.nba.box, 1, S.teamStatAlts('Field Goals Made', 'nba')), S.propValue(GAMES.nba.box[0], 'Field Goals Made')]; return [r.join() === '23,23,4', r]; });
  T('a5. a bare percentage is no count on either: a defenceman\'s FO% "55.5" draws no faceoffs won, the centre\'s "8/15" is 8', () => { const s = (S.sxStats('nhl', 'p', null, 'C') || []).find(x => x.key === 'fow'), v = i => S.sxValP(s, 'nhl', { sv: GAMES.nhl.box[i].statValues.map(q => [q.label, String(q.value)]) }), r = [v(0), v(1), S.propValue(GAMES.nhl.box[0], 'Faceoffs Won'), S.propValue(GAMES.nhl.box[1], 'Faceoffs Won')]; return [r[0] === 8 && r[1] === null && r[2] === 8 && r[3] == null, r]; });
}

// ================= b. tonight's number is the card's
{
  let n = 0; const seen = {};
  for (const sport of Object.keys(GAMES)) {
    const { g } = put(sport), rec = recOf(sport), bad = [], none = [];
    for (const b of GAMES[sport].box) for (const s of S.sxStats(sport, 'p', null, b.position) || []) {
      if (s.kind !== 'n') continue;
      const t = S.sxTonight({ k: 'p', sp: sport, id: b.playerId, pos: b.position, n: 'x', tid: b.teamId }, { stat: s.key, part: 'full' });
      const pl = `${b.player.firstName} ${b.player.lastName}`, st = S.liveOf({ player: pl, team: b.teamId === 1 ? 'AAA' : 'HHH', market: s.mk, line: `${(t ? t.v : 0) + 40.5}`, pick: 'over', projection: (t ? t.v : 0) + 20, range_low: 0, range_high: 90, confidence: 60 }, true, rec), hv = st && st.nums && Number.isFinite(+st.nums.have) ? +st.nums.have : null;
      if (hv == null || !t) { if (t && st && st.nums) bad.push([pl, s.key, t.v, hv]); else none.push(`${b.position} ${s.key}`); continue; }
      n++; (seen[sport] ||= new Set()).add(s.key); if (Math.abs(hv - t.v) > 0.051) bad.push([pl, s.key, t.v, hv]);
    }
    for (const lens of ['for', 'game']) for (const id of [1, 2]) for (const s of S.sxStats(sport, 't', lens) || []) {
      if (s.kind !== 'n') continue;
      const t = S.sxTonight({ k: 't', sp: sport, id, n: 'x' }, { stat: s.key, part: 'full', lens }), tm = lens === 'game' ? 'game' : id === 1 ? 'AAA' : 'HHH';
      const mk = lens === 'game' ? s.mk : s.src === 'sc' ? `${tm} Team Total` : `${tm} ${s.mk}`, st = S.liveOf({ market: mk, pick: `Over ${(t ? t.v : 0) + 60.5}`, team: tm, projection: (t ? t.v : 0) + 20, confidence: 60, ...(s.src === 'sc' ? { counts: 'score' } : {}) }, false, rec), hv = st && st.nums && Number.isFinite(+st.nums.have) ? +st.nums.have : null;
      if (hv == null || !t) { if (t && st && st.nums) bad.push([tm, s.key, t.v, hv]); else none.push(`${tm} ${s.key}`); continue; }
      n++; (seen[sport] ||= new Set()).add(`${lens}:${s.key}`); if (Math.abs(hv - t.v) > 0.051) bad.push([tm, s.key, t.v, hv]);
    }
    T(`b. ${sport}: every number of tonight on the explorer's page is the card's "has N" (a player's and a side's, for and both sides)`, () => [!bad.length && seen[sport] && seen[sport].size >= 8, { stats: seen[sport] && [...seen[sport]].join(' '), bad, unread: [...new Set(none)].join(', '), at: g.periodName }]);
  }
  T('b. …a 4th quarter\'s, a yes / no\'s: none there (the box holds the whole game)', () => { put('nba'); const f = q => S.sxTonight({ k: 'p', sp: 'nba', id: 1, pos: 'G' }, q); return [f({ stat: 'pts', part: 'q4' }) === null && f({ stat: 'dd', part: 'full' }) === null && f({ stat: 'pts', part: 'full' }).v === 14, n]; });
}

// ================= c. a 4th quarter: regulation's
(async () => {
  const LAB = ['1st', '2nd', '3rd', '4th', 'OT'], NBA = [[26, 27], [27, 26], [25, 25], [28, 28], [12, 6]], NFL = [[7, 3], [7, 7], [3, 7], [7, 7], [6, 0]];
  for (const [sp, xs, L] of [['nba', NBA, 60.5], ['nfl', NFL, 17.5]]) {
    const sum = xs.reduce((t, x) => [t[0] + x[0], t[1] + x[1]], [0, 0]), per = xs.map(([a, h], i) => ({ sequence: i + 1, label: LAB[i], awayTeamScore: a, homeTeamScore: h }));
    const fin = G(sp, { status: 'final', isClosed: true, period: 5, periodName: 'Final/OT', timeRemainingMinutes: 0, awayTeamScore: sum[0], homeTeamScore: sum[1] });
    T(`c1. ${sp}, a game won in overtime: a side's 4Q in the explorer is the period's own row (${xs[3].join('-')}), the overtime in no quarter — and the panel settles "4th Quarter Under ${L}" on that same ${xs[3][0] + xs[3][1]}`, () => {
      const at = part => S.sxPartSc(sp, { per }, { us: sum[0], them: sum[1], home: false }, part), q = ['q1', 'q2', 'q3', 'q4'].map(at);
      put(sp, { g: fin, per }); const st = S.trackPick({ market: '4th Quarter Total', pick: `Under ${L}`, team: 'game', counts: 'score', confidence: 80 }, false, recOf(sp), fin, [], undefined);
      return [JSON.stringify(q) === JSON.stringify(xs.slice(0, 4)) && st && st.done === 'won' && new RegExp(`finished on ${xs[3][0] + xs[3][1]}$`).test(st.txt), [q, st && st.done, st && st.txt]];
    });
  }
  // his plays: 8 points in the 4th, 6 in overtime (Real's own periodPoints); football's catches by the play's period
  const P = []; let id = 1;
  const fg = (per, tot, pp, a, h) => P.push({ id: id, sequence: id++, type: 'FieldGoalMade', period: per, teamId: 1, primaryPlayerId: 1, label: 'layup', distance: 2, awayTeamScore: a, homeTeamScore: h, metadata: { 1: { periodPoints: pp, 2: 0 } } });
  let a = 0; const pp = {}; for (const [per, n] of [[1, 3], [2, 2], [3, 3], [4, 4], [5, 3]]) for (let i = 0; i < n; i++) { a += 2; pp[per] = (pp[per] || 0) + 2; fg(per, a, { ...pp }, a, 0); }
  const sum = await S.sxFeedParse({ plays: P }, 'nba', 'scoring'), g1 = { gid: 1, sv: [['min', '41'], ['pts', '30'], ['ast', '0'], ['fg', '15/22'], ['3fg', '0/2'], ['fts', '0/0']] };
  T('c2. a player\'s 4Q points there: his 8 of the 4th, his 6 of overtime in none of the four quarters', () => { const s = S.sxStats('nba', 'p', null, 'G').find(x => x.key === 'pts'), r = ['q1', 'q2', 'q3', 'q4'].map(q => S.sxValPart(s, 'nba', g1, sum, '1', q)); return [r.map(x => x.v).join() === '6,4,6,8' && r.every(x => !x.ax && !x.far), r]; });
  const F = [[4, 12], [4, 9], [5, 20]].map(([per, y], i) => ({ id: i + 1, sequence: i + 1, type: 'PassCompleted', period: per, teamId: 1, primaryPlayerId: 23, secondaryPlayerId: 21, label: 'pass', distance: y, additionalInfo: { possessionTeamId: 1, totalYardsGained: y } }));
  const sumF = await S.sxFeedParse({ plays: F }, 'nfl', 'all');
  T('c3. …and a receiver\'s 4Q yards: 21, the 20 of overtime out', () => { const s = S.sxStats('nfl', 'p', null, 'WR').find(x => x.key === 'reyds'), r = S.sxValPart(s, 'nfl', { gid: 2, sv: [['rec', '3'], ['tgt', '3'], ['reyds', '41']] }, sumF, '23', 'q4'); return [r.v === 21 && !r.ax, r]; });

  // ================= d. the deep links beside the new words
  {
    const props = [['Points', 28.5, 'over', 25], ['Rebounds', 9.5, 'under', 9], ['Pts + Reb + Ast', 38.5, 'over', 36]].map(([market, line, pick, projection]) => ({ player: 'Bea Badon', team: 'AAA', market, line: String(line), pick, projection, range_low: projection - 9, range_high: projection + 9, confidence: 66, reason: 'r', against: 'a' }));
    const rec = recOf('nba', { player_props: props, player_projections: [{ player: 'Bea Badon', team: 'AAA', stats: [{ stat: 'PTS', value: 25 }, { stat: 'REB', value: 9 }, { stat: 'AST', value: 5 }, { stat: 'MIN', value: 34 }] }] });
    put('nba'); Object.assign(S.cur, { data: rec, preds: { pre: rec } }); S.tagBets(rec.pred, NM, 'nba');
    for (const t of props) T(`d1. "${t.market}" ${t.pick} ${t.line}: the card says what is left to hit, and its label is still the player, the market and the line alone`, () => {
      const h = String(S.propRow(t) || ''), i = h.indexOf('<span class="lbl">'), lb = i < 0 ? '' : h.slice(i, h.indexOf('<span class="conf', i)); // (the label, up to the card's chance)
      const m = /<b>([^<]*)<\/b>(?:<span class="(?!dim)[^>]*>[^<]*<\/span>)*<span class="dim">([^<]*)<\/span>\s*<(?:b|span)[^>]*>([^<]*)<\//.exec(lb) || [];
      return [/(?:Needs|Room for) \d+[^·]* in ~\d+m · [\d.]+× normal/.test(flat(h)) && m[1] === t.player && m[2] === t.market && m[3] === `${t.pick === 'under' ? 'Under' : 'Over'} ${t.line}` && !/Needs|Room for|normal/.test(lb), [m.slice(1), flat(h).slice(0, 220), lb.slice(0, 300)]];
    });
    const go = (t, kind, pk) => { S.view.sx = null; S.view.open = true; S.sxGo({ t, rec, kind, pk }); const q = S.view.sx; return q ? [q.sel && String(q.sel.id), q.stat, q.part, q.lens, q.line, q.side, q.from && q.from.proj].join('|') : null; };
    T('d2. …and its tap opens that very stat, line and side, the reading\'s projection with it', () => { const r = props.map(t => go(t, 'p', `${t.pick === 'under' ? 'Under' : 'Over'} ${t.line}`)); return [r.join(' ') === '1|pts|full|for|28.5|o|25 1|reb|full|for|9.5|u|9 1|pra|full|for|38.5|o|36', r]; });
    const TL = [[{ market: '4th Quarter Total', pick: 'Under 56.5', team: 'game', counts: 'score', projection: 55 }, '2|tot|q4|game|56.5|u|55'], [{ market: '4th Quarter Spread', pick: 'AAA -0.5', team: 'AAA', counts: 'score', projection: 1 }, '1|mar|q4|game|-0.5|o|1'], [{ market: '4th Quarter AAA Team Total', pick: 'Over 27.5', team: 'AAA', counts: 'score', projection: 28 }, '1|pts|q4|for|27.5|o|28'], [{ market: 'Total', pick: 'Over 224.5', team: 'game', counts: 'score', projection: 226 }, '2|tot|full|game|224.5|o|226']];
    T('d3. a 4th-quarter line\'s tap opens the 4Q bars (the total, the spread, a side\'s own), on its line', () => { const r = TL.map(([t]) => go(t, 't', t.pick)); return [r.every((x, i) => x === TL[i][1]), r]; });
  }
  done();
})();
