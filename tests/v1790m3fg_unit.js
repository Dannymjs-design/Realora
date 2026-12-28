// 1.79.0 (M3) — football's field goals from Real's own kicker line: `fg%` "2/3" and `xp%` "3/3" (made / tried) beside `lng` and the counts
// by distance — never an `fg`, an `xp` or a `pts`. 1.69.0 looked for those, so every side had 0: a side's and the game's field goals, the
// longest one, "Field Goal Scored", kicking points, field goals tried, "scored so far: 2 TD · 1 FG", the review's grade of the reading's
// number — and the record it taught ("your field goals run 1.8 high"), let go once. Made-up numbers in Real's labels.
//   node tests/v1790m3fg_unit.js   (RP_FILE=<another copy> runs it against that copy — on 1.70.12 the new behaviours' checks are wrong)
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const WANT = ['cur', 'view', 'trackPick', 'projLive', 'propValue', 'propCols', 'footballFgs', 'fgEither', 'teamCount', 'teamStatAlts', 'FG_ALTS', 'FG_HOOPS', 'gradeTeamNums', 'gradeTables', 'fdMakeTxt', 'getLearn', 'updateLearn', 'learnBlock', 'genCalShift', 'fgErrDrop', 'learnSave', 'learnerRestore', 'learnerCopyTxt'].filter(has);
const store = { settings: { minConf: 60, totalsHigh: false, learn: true } };
const S = load(WANT, store, { src: SRC });
const near = (a, b, d = 1e-6) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < d;
const tryV = f => { try { return f(); } catch (e) { return { err: String(e && e.message || e) }; } };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const pl = (id, teamId, first, last, position, o) => ({ playerId: id, teamId, player: { id, firstName: first, lastName: last, position }, position, statValues: sv(o) });
/** A kicker's line as Real writes it: exactly these nine labels, in this order. */
const K = (id, tid, last, fg, xp, lng = 0) => pl(id, tid, 'Kit', last, 'K', { 'fg%': fg, 'xp%': xp, lng, fgyds: lng, '0-19': '0/0', '20-29': '0/0', '30-39': '0/0', '40-49': '0/0', '50+': '0/0' });
const QB = (id, tid, last, rutd = 0) => pl(id, tid, 'Quin', last, 'QB', { 'c/att': '15/22', pyds: 180, ptd: 1, int: 0, sack: 2, car: 3, ruyds: 12, rutd, lng: 34 });
const RB = (id, tid, last, rutd = 1) => pl(id, tid, 'Rex', last, 'RB', { car: 11, ruyds: 55, rutd, rec: 2, reyds: 15, retd: 0, tgt: 3 });
const A = 1, H = 2, tbox = [{ teamId: A, statValues: sv({ fd: 14, yds: 250, to: 0, sack: 1, td: 0, sfty: 0 }) }, { teamId: H, statValues: sv({ fd: 11, yds: 230, to: 1, sack: 2, td: 0, sfty: 0 }) }];
/** AWY 2 of 3 (56 the longest) and 2 extra points, HOM none tried: AWY 2 TD · 2 FG = 20, HOM 1 TD = 7. */
const base = [QB(10, A, 'Ames'), RB(11, A, 'Boone', 2), K(13, A, 'Cole', '2/3', '2/2', 56), QB(20, H, 'Dane'), RB(21, H, 'East', 1), K(23, H, 'Ford', '0/0', '1/1')];
const names = { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] };
const game = (m, sc = [20, 7], more = {}) => { const per = Math.min(4, Math.floor(m / 15) + 1), left = per * 15 - m; return { id: 9, sport: 'nfl', status: 'inprogress', isClosed: false, awayTeamId: A, homeTeamId: H, awayTeam: { key: 'AWY', name: 'Aways' }, homeTeam: { key: 'HOM', name: 'Homes' }, period: per, periodName: String(per), timeRemainingMinutes: Math.floor(left), timeRemainingSeconds: Math.round((left % 1) * 60), awayTeamScore: sc[0], homeTeamScore: sc[1], ...more }; };
const FINAL = { status: 'final', isClosed: true, period: 4, periodName: '4', timeRemainingMinutes: 0, timeRemainingSeconds: 0 };
const recOf = (sport = 'nfl', team_stats = [], team_picks = []) => ({ at: Date.now() - 7200e3, kind: 'pre', sport, label: 'AWY @ HOM', names, bar: 60, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 24, home: 17 }, period_points: [], team_stats, team_picks, player_props: [], player_projections: [], market_reads: [] } });
const lend = (rec, g, box, tb = tbox, periods = []) => Object.assign(S.cur, { sport: rec.sport, key: `${rec.sport}:9`, watch: { id: 9, sport: rec.sport }, game: g, gameAt: Date.now(), data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: box, liveTeamBox: tb, livePeriods: periods, liveInjuries: [], boxAt: Date.now(), boxMom: null, finalBox: undefined });
const Tm = (market, pick, team, more = {}) => ({ market, pick, team, counts: 'other', confidence: 70, reason: '', ...more });
const tr = (t, g = game(30), box = base, final = false, rec = recOf(), tb = tbox) => { lend(rec, g, box, tb); return tryV(() => S.trackPick(t, false, rec, g, box, final)); };
const say = r => (r ? `${r.done || (Number.isFinite(r.p) ? Math.round(100 * r.p) + '%' : '?')} · ${r.txt || r.err || ''}` : 'null');

// 1 — a side's count
{
  const F = (box, tid, tb = tbox) => tryV(() => S.footballFgs(box, tb, tid));
  check('1a a side\'s field goals are its kicker\'s made ones: "2/3" is 2 (it was 0 on every side)', F(base, A) === 2, F(base, A));
  check('1b … a kicker who tried none ("0/0") is 0, and both sides\' together 2', F(base, H) === 0 && F(base, null) === 2, [F(base, H), F(base, null)]);
  const two = [...base, K(14, A, 'Gray', '1/1', '0/0', 31)];
  check('1c a side with two kickers: theirs added (2 + 1)', F(two, A) === 3 && F(two, null) === 3, [F(two, A), F(two, null)]);
  const none = base.filter(b => b.playerId !== 23);
  check('1d a side with no kicker\'s line at all is unread, never 0 — and so is the two sides\' total', F(none, H) === null && F(none, A) === 2 && F(none, null) === null, [F(none, H), F(none, A), F(none, null)]);
  const gone = base.filter(b => b.teamId === A);
  check('1d2 … a side Real lists no one of (small college sides): the two sides\' total is unread too, never the other\'s alone', F(gone, null) === null && F(gone, A) === 2, [F(gone, null), F(gone, A)]);
  const pct = base.map(b => (b.playerId === 13 ? pl(13, A, 'Kit', 'Cole', 'K', { 'fg%': '66.7', 'xp%': '100', lng: 56 }) : b));
  check('1e a bare percentage ("66.7") is never a count: that side is unread, not 0 and not 67', F(pct, A) === null && F(pct, null) === null && F(pct, H) === 0, [F(pct, A), F(pct, null), F(pct, H)]);
  const old = base.map(b => (b.playerId === 13 ? pl(13, A, 'Kit', 'Cole', 'K', { fg: '2/3', 'fg%': '66.7', lng: 56, 'xp%': '100', pts: 8 }) : b));
  check('1f (guard) a line that does have an `fg` column is read as before', F(old, A) === 2, F(old, A));
  const hb = [pl(1, A, 'Al', 'Ash', 'G', { min: 30, pts: 20, fg: '8/15', '3fg': '2/6', fts: '2/2' }), pl(2, H, 'Bo', 'Bay', 'G', { min: 30, pts: 12, fg: '5/11', '3fg': '1/4', fts: '1/2' })], ht = [{ teamId: A, statValues: sv({ fg: '40/88', 'fg%': '45.5' }) }, { teamId: H, statValues: sv({ fg: '38/85', 'fg%': '44.7' }) }];
  check('1g (guard) basketball\'s box is untouched: no kicks in it, its field goals its team box\'s', F(hb, A, ht) === null && S.fgEither(hb, ht, A) === 40 && S.teamCount(ht, hb, H, S.FG_HOOPS) === 38 && S.propValue(hb[0], 'Field Goals Made') === 8 && S.propValue(hb[0], 'Field Goals Attempted') === 15, [F(hb, A, ht), S.fgEither(hb, ht, A)]);
}
// 2 — the picks
{
  const o = tr(Tm('AWY Total Field Goals', 'Over 1.5', 'AWY')), u = tr(Tm('AWY Total Field Goals', 'Under 2.5', 'AWY', { projection: 2.4 }));
  check('2a a side\'s field goals in play: Over 1.5 with 2 made — won', o && o.done === 'won' && /2 field goals so far, past 1\.5/.test(o.txt), say(o));
  check('2b … Under 2.5: 2 so far, room for none, open at the reading\'s rate (2.4 → 1.2 more at the half)', u && !u.done && u.nums && u.nums.have === 2 && near(u.nums.more, 1.2) && u.p < 0.5, say(u));
  const f1 = tr(Tm('AWY Total Field Goals', 'Over 1.5', 'AWY'), game(60, [20, 7], FINAL), base, true), f2 = tr(Tm('HOM Total Field Goals', 'Over 0.5', 'HOM'), game(60, [20, 7], FINAL), base, true);
  check('2c at the final: AWY Over 1.5 won with 2, HOM Over 0.5 lost with 0', f1 && f1.done === 'won' && f2 && f2.done === 'lost', [say(f1), say(f2)]);
  const g1 = tr(Tm('Total Field Goals Made', 'Over 3.5', 'game')), g2 = tr(Tm('Total Field Goals Made', 'Over 1.5', 'game'), game(60, [20, 7], FINAL), base, true);
  check('2d both sides\' total: 2 so far and 2 more needed in play, Over 1.5 won at the final', g1 && !g1.done && /2 field goals made so far, needs 2 more/.test(g1.txt) && g2 && g2.done === 'won', [say(g1), say(g2)]);
  const l1 = tr(Tm('Longest Field Goal', 'Over 50.5', 'game')), l2 = tr(Tm('AWY Longest Field Goal', 'Under 57.5', 'AWY'), game(60, [20, 7], FINAL), base, true), l3 = tr(Tm('HOM Longest Field Goal', 'Over 30.5', 'HOM'), game(60, [20, 7], FINAL), base, true);
  check('2e the longest field goal: the 56 is past 50.5 in play; Under 57.5 won at the final; a side that made none is left to the review', l1 && l1.done === 'won' && /longest field goal 56, past 50\.5/.test(l1.txt) && l2 && l2.done === 'won' && l3 === null, [say(l1), say(l2), say(l3)]);
  const nk = base.filter(b => b.playerId !== 23), l4 = tr(Tm('Longest Field Goal', 'Under 57.5', 'game'), game(60, [20, 7], FINAL), nk, true);
  check('2f … at the final with one side\'s kicks unread, no line is settled by the other\'s alone', l4 === null, say(l4));
  const y = tr(Tm('Field Goal Scored', 'Yes', 'game')), n0 = tr(Tm('HOM Field Goal Scored', 'No', 'HOM'), game(60, [20, 7], FINAL), base, true), y0 = tr(Tm('HOM Field Goal Scored', 'Yes', 'HOM'));
  check('2g any field goal, yes / no: Yes won on the first made; "HOM Field Goal Scored" · No won at the final; Yes still open in play', y && y.done === 'won' && n0 && n0.done === 'won' && (!y0 || !y0.done), [say(y), say(n0), say(y0)]);
  const two = [...base, K(14, A, 'Gray', '1/1', '0/0', 31)], t2 = tr(Tm('AWY Total Field Goals', 'Over 2.5', 'AWY'), game(30), two);
  check('2h two kickers: Over 2.5 won on 2 + 1', t2 && t2.done === 'won', say(t2));
  const u2 = tr(Tm('HOM Total Field Goals', 'Under 1.5', 'HOM', { projection: 1.4 }), game(30), nk);
  check('2i a side with no kicker\'s line: not followed, never "0 so far"', u2 === null || !/\b0 field goals/.test(u2.txt || ''), say(u2));
}
// 3 — the kicker's own props
{
  const k = base[2], pv = (m, b = k) => tryV(() => S.propValue(b, m)), bare = pl(13, A, 'Kit', 'Cole', 'K', { 'fg%': '66.7', 'xp%': '100', lng: 56 });
  check('3a kicking points: 3 × 2 made + 2 extra points = 8 (it was unread)', pv('Kicking Points') === 8 && pv('Kicker Points') === 8, [pv('Kicking Points')]);
  check('3b field goals tried: 3 (it was unread)', pv('Field Goals Attempted') === 3 && pv('Field Goal Attempts') === 3, [pv('Field Goals Attempted'), pv('Field Goal Attempts')]);
  check('3c (guard) field goals made 2, extra points made 2, the longest 56, as before; "Made Field Goals" 2 too', pv('Field Goals Made') === 2 && pv('Extra Points Made') === 2 && pv('Longest Field Goal') === 56 && pv('Made Field Goals') === 2, [pv('Field Goals Made'), pv('Extra Points Made'), pv('Longest Field Goal'), pv('Made Field Goals')]);
  check('3d a bare percentage is no count of his: made, tried and kicking points unread', pv('Field Goals Made', bare) === null && pv('Field Goals Attempted', bare) === null && pv('Kicking Points', bare) === null, [pv('Field Goals Made', bare), pv('Field Goals Attempted', bare), pv('Kicking Points', bare)]);
  const card = (market, line, projection) => { const t = { player: 'Kit Cole', market, pick: 'over', line, confidence: 66, projection }; lend(recOf(), game(30), base); return tryV(() => S.trackPick(t, true, recOf(), game(30), base)); }, r = card('Kicking Points', 7.5, 9), q = card('Field Goals Attempted', 3.5, 3.4);
  check('3e … so his cards are followed: kicking points 8, past 7.5 — won; field goals tried 3 so far, needs 1 more', r && r.done === 'won' && q && !q.done && q.nums && q.nums.have === 3, [say(r), say(q)]);
}
// 4 — how the points came, and the Projections tab's row
{
  const per = [{ name: '1st', awayTeamScore: 10, homeTeamScore: 0 }, { name: '2nd', awayTeamScore: 10, homeTeamScore: 7 }], g = game(31);
  lend(recOf(), g, base, tbox, per); const t = tryV(() => S.fdMakeTxt(g, 'nfl'));
  check('4a "scored so far": AWY 2 TD · 2 FG — HOM 1 TD (nothing was said once a field goal was made)', /AWY 2 TD · 2 FG — HOM 1 TD/.test(String(t)), t);
  const nk = base.filter(b => b.playerId !== 23), nk2 = base.filter(b => b.playerId !== 13); lend(recOf(), g, nk, tbox, per); const a = tryV(() => S.fdMakeTxt(g, 'nfl')); lend(recOf(), g, nk2, tbox, per); const b = tryV(() => S.fdMakeTxt(g, 'nfl'));
  check('4b … a side with no kicker\'s line has made none where its touchdowns leave no room for one (7 = 1 TD + 1); where they do (20 = 2 TD + 8), nothing is said', /AWY 2 TD · 2 FG — HOM 1 TD/.test(String(a)) && b === '', [a, b]);
  const row = { team: 'AWY', stat: 'field goals', value: 2.4 }, rec = recOf('nfl', [row]); lend(rec, game(30), base); const p = tryV(() => { const L = S.projLive(rec); return L && L.team(row); });
  check('4c the Projections tab\'s field-goal row: 2 so far, 1.2 more (it said 0 so far)', p && p.have === 2 && near(p.more, 1.2), p);
}
// 5 — the review's grade, and the record
{
  const pred = { team_stats: [{ team: 'AWY', stat: 'field goals', value: 2.2 }, { team: 'HOM', stat: 'field goals', value: 1.6 }] }, fin = b => ({ gameBoxScore: { teamBoxScores: tbox }, playerBoxScores: b }), G = b => tryV(() => S.gradeTeamNums(pred, 'nfl', names, game(60, [20, 7], FINAL), fin(b), null));
  const g = G(base), n = G(base.filter(b => b.playerId !== 23));
  check('5a the reading\'s field goals graded from the kickers (AWY 2, HOM 0)', Array.isArray(g) && g.length === 2 && g[0].actual === 2 && g[1].actual === 0, g);
  check('5b … a side with no kicker\'s line isn\'t graded (never "0")', Array.isArray(n) && n.length === 1 && n[0].actual === 2, n);
  const E = (n, sum) => ({ n, sum, abs: sum, rn: 0, in: 0, below: 0, above: 0 });
  const rec0 = (sport, more = {}) => ({ games: 6, wins: 1, n: 1, rec: {}, calib: {}, calibV: 99, teamErr: { pre: { 'field goals': E(6, 11), 'field goals made': E(4, 6), sacks: E(6, 6), 'penalty yards': E(6, 30) }, live: { 'field goals': E(5, 8), turnovers: E(5, 2) } }, ...more });
  for (const sp of ['nfl', 'ncaaf']) {
    store[`learn:${sp}`] = rec0(sp); const L = S.getLearn(sp), st = store[`learn:${sp}`], ks = x => Object.keys(x || {}).sort().join();
    check(`5c ${sp}: the record's false field-goal entries (0 for every side, 1.69.0–1.70.12) are let go, pre-game and in-game, under every name they had — nothing else of it`, ks(L.teamErr.pre) === 'penalty yards,sacks' && ks(L.teamErr.live) === 'turnovers' && ks(st.teamErr.pre) === 'penalty yards,sacks' && L.teamErr.pre.sacks.n === 6 && L.games === 6, [L.teamErr, st.teamErr]);
    L.teamErr.pre['field goals'] = E(4, 1); S.learnSave(sp, L); const L2 = S.getLearn(sp); // (written by the panel's own learnSave: a record written past it is an older tab's — 5n)
    check(`5d ${sp}: once — by its mark, kept in the record: what is learnt after stays`, st.fgV === 1 && L2.teamErr.pre['field goals'] && L2.teamErr.pre['field goals'].n === 4, [st.fgV, L2.teamErr.pre]);
  }
  store['learn:nba'] = { ...rec0('nba'), teamErr: { pre: { 'field goals': E(6, 11) }, live: {} } }; const N = S.getLearn('nba');
  check('5e (guard) basketball\'s record keeps its field goals', !!N.teamErr.pre['field goals'] && !('fgV' in N), N.teamErr);
  // (feedback batch, Dec 28 2026: a lean is told from 20 games on and past chance — tests/v250_told_words_unit.js —, so the same record twenty times as long)
  { const r = rec0('nfl'); r.games = 120; for (const b of Object.values(r.teamErr)) for (const e of Object.values(b)) for (const k of ['n', 'sum', 'abs']) e[k] *= 20; store['learn:nfl'] = r; } const says = String(tryV(() => S.learnBlock('nfl')));
  check('5f so the next reading isn\'t told a false "field goals" run-high — the other numbers of the line stand', /Your team_stats sacks before the game have run 1\.0 too high over 60 games/.test(says) && !/field goals/i.test(says), (says.match(/Your [^\n]*/g) || []).join(' | '));
  // the same zeros under field goals' own keys: the panel's own lines' record (L.gen.cal, L.gen.byKind) and the combos' links (L.sgp.link)
  const bnd = (n, won, sum) => ({ '80-84': { n, won, sum } }), lk = g => ({ g, n: 2 * g, sx: 0.4, sy: -3.1, sxx: 5, syy: 9, sxy: 1.5 });
  const full = () => ({ ...rec0(), kindSeeded: 1, shown: { n: 4, hit: 3 }, partErr: { pre: { Q1: { n: 3, tot: 1, totA: 4, mar: 2, marA: 5 } } }, readRec: { x: { n: 2, yes: 1, sum: 120 } },
    gen: { pre: { w: 9, l: 5, p: 0, bands: bnd(14, 9, 1148) }, live: { w: 3, l: 1, p: 1, bands: bnd(4, 3, 328) }, games: { pre: 6, live: 2 }, calSeeded: 1,
      byKind: { 'team:field goals': { w: 6, l: 6 }, 'team:sacks': { w: 4, l: 1 }, 'team:touchdowns': { w: 2, l: 2 }, 'prop:field goals made': { w: 3, l: 1 }, 'score:total': { w: 5, l: 3 } },
      cal: { pre: { '*': bnd(40, 30, 3280), 'team:field goals': bnd(18, 9, 1476), 'team:field goals|over': bnd(9, 0, 738), 'team:field goals|under': bnd(9, 9, 738), 'team:sacks': bnd(5, 4, 410), 'team:sacks|over': bnd(5, 4, 410), 'prop:field goals made|over': bnd(4, 3, 328) }, live: { '*': bnd(9, 6, 738), 'team:field goals|under': bnd(3, 3, 246), 'team:field goals': bnd(3, 3, 246), 'score:total|under': bnd(2, 1, 164) } } },
    sgp: { v: 1, seeded: 1, pre: { w: 1, l: 1, r: 0, o: 0, bands: {} }, kappa: { pre: 0.9 }, link: { 't:field goals~own': lk(6), 't:sacks~own': lk(6), 't:field goals~opp': lk(6), 't:sacks~opp': lk(6), 'p:FG%~own': lk(5), 'p:FG%+XP%~same': lk(5), 'p:PYDS~own': lk(6) } } });
  const strip = (r, keep) => { const c = JSON.parse(JSON.stringify(r)); delete c.fgV; delete c.fgK; delete c.ydV; delete c.ydK; /* (1.84.0: the NFL's total yards have a mark and a copy of their own — LET_GO) */ delete c.updatedAt; if (keep) return JSON.stringify(c); // (what the record is without field goals' own keys, written out here)
    for (const lv of ['pre', 'live']) { for (const k of ['field goals', 'field goals made']) delete c.teamErr[lv][k]; for (const k of ['', '|over', '|under']) delete c.gen.cal[lv][`team:field goals${k}`]; } delete c.gen.byKind['team:field goals']; for (const k of ['own', 'opp']) delete c.sgp.link[`t:field goals~${k}`]; return JSON.stringify(c); };
  const after = (sp, r) => { delete store[`learnbak:${sp}`]; store[`learn:${sp}`] = r; const L = S.getLearn(sp); return [JSON.parse(JSON.stringify(L)), store[`learn:${sp}`]]; };
  const wrote = (sp, r) => { delete store[`learnbak:${sp}`]; delete store[`learn:${sp}`]; S.learnSave(sp, r); const L = S.getLearn(sp); return [JSON.parse(JSON.stringify(L)), store[`learn:${sp}`]]; }; // (a record this build itself wrote: its field goals are its own)
  for (const sp of ['nfl', 'ncaaf']) {
    const [was] = wrote(sp, { ...full(), fgV: 1 }), [L, st] = after(sp, full()), fgOf = r => [...Object.keys(r.gen.cal.pre), ...Object.keys(r.gen.cal.live), ...Object.keys(r.gen.byKind), ...Object.keys(r.sgp.link)].filter(k => /^t(?:eam)?:.*field goals/.test(k));
    check(`5j ${sp}: the panel's own field-goal lines' record (gen.cal by way and alone, gen.byKind) and the combos' links go with them`, !fgOf(L).length && !fgOf(st).length && L.gen.cal.pre['*'], [fgOf(L), fgOf(st)]);
    check(`5k ${sp}: … and every other key is byte for byte what it was — the pools ('*', the bands, w / l), sacks, a kicker's own numbers —, in the record and as stored`, strip(L, true) === strip(was) && strip(st, true) === strip(was) && fgOf(was).length === 8, [strip(L, true) === strip(was), strip(st, true) === strip(was), fgOf(was).length]);
    const again = JSON.parse(JSON.stringify(st)); again.gen.cal.pre['team:field goals|over'] = bnd(2, 1, 164); again.gen.byKind['team:field goals'] = { w: 1, l: 1 }; again.sgp.link['t:field goals~own'] = lk(1); const [L2] = wrote(sp, again);
    check(`5l ${sp}: once: what the panel learns of them after stays`, st.fgV === 1 && strip(L2, true) === strip(again, true) && fgOf(L2).length === 3, fgOf(L2));
  }
  { const [was] = after('nba', { ...full(), fgV: 1 }), [L] = after('nba', full()); check('5m (guard) basketball\'s record: nothing of it moves', strip(L, true) === strip(was, true) && !!L.gen.byKind['team:field goals'] && !!L.sgp.link['t:field goals~own'], null); }
  // a review made before, counted late (learnReconcile, a restored copy): its table has no `fg` mark
  const T = more => ({ picks: [], misses: [], tables: { live: false, parts: [], reads: [], team: [{ team: 'AWY', stat: 'field goals', projected: 2.2, actual: 0 }, { team: 'AWY', stat: 'sacks', projected: 2, actual: 3 }], ...more } });
  delete store['learnbak:nfl']; store['learn:nfl'] = { games: 0, rec: {}, calib: {} }; const sv0 = { sport: 'nfl', names, sections: ['GAME'], pred: {} };
  const L3 = tryV(() => { S.updateLearn('nfl', 'pre', T({}), sv0); return S.getLearn('nfl').teamErr.pre; }), L4 = tryV(() => { S.updateLearn('nfl', 'pre', T({ fg: 1 }), sv0); return S.getLearn('nfl').teamErr.pre; });
  check('5g a review made while they read 0, counted late, teaches its other numbers only', L3 && !L3['field goals'] && L3.sacks && L3.sacks.n === 1, L3);
  check('5h … one made now teaches its field goals too (gradeTables marks it)', L4 && L4['field goals'] && L4['field goals'].n === 1 && L4.sacks.n === 2, L4);
  // a tab still on 1.70.12 beside this one, on one storage: it reads 0 again, writes it back and leaves the mark (`fgV`) standing — the
  // record's own copy of what this build learnt (`fgK`) tells, and puts it back
  const OLD = gitShow('83a2b52');
  if (!OLD) noHistory(check, '83a2b52', '5n beside a 1.70.12 tab');
  else for (const sp of ['nfl', 'ncaaf']) {
    const O = load(['getLearn', 'updateLearn', 'learnSave', 'learnerCopyTxt'], store, { src: OLD }), ks = o => Object.keys(o || {}).sort().join(), J = x => JSON.stringify(x);
    const FGK = r => [...Object.entries(r.teamErr.pre), ...Object.entries(r.teamErr.live || {}), ...Object.entries(r.gen.cal.pre), ...Object.entries(r.gen.byKind), ...Object.entries(r.sgp.link)].filter(([k]) => /^(?:t(?:eam)?:)?field goals/.test(k));
    // one football game's review as each build files it: the reading said 2.2 field goals; the box had 2, 1.70.12 read 0
    const rev = (n, actual, fg) => ({ picks: [], misses: [], ...(fg ? { fg: 1 } : {}), tables: { live: false, parts: [], reads: [], ...(fg ? { fg: 1 } : {}), team: [{ team: 'AWY', stat: 'field goals', projected: 2.2, actual }, { team: 'AWY', stat: 'sacks', projected: 2, actual: 3 }] },
      gen: { live: false, rows: [{ k: `a${n}`, kind: 'team:field goals', c: 82, shown: true, done: fg ? 'won' : 'lost', d: 'over' }, { k: `b${n}`, kind: 'team:sacks', c: 80, shown: true, done: 'won', d: 'over' }] }, sgpLinks: { 't:field goals~own': [2, 0.1, fg ? 0.1 : -1.5, 1, 2, 0.3], 't:sacks~own': [2, 0.1, 0.4, 1, 2, 0.3] } });
    const start = () => { delete store[`learnbak:${sp}`]; store[`learn:${sp}`] = { ...full(), calibV: 99 }; }, up = (X, n, a, fg) => X.updateLearn(sp, 'pre', rev(n, a, fg), sv0), stored = () => JSON.parse(J(store[`learn:${sp}`]));
    const sv0 = { sport: sp, names, sections: ['GAME'], pred: {} };
    start(); up(S, 1, 2, true); const mine = stored(); up(O, 2, 0, false); const dirty = stored(), L1 = S.getLearn(sp), clean = stored(), L1b = S.getLearn(sp);
    check(`5n ${sp}: an old tab after a new one — it did write its zeros over the record (field goals 1 → 2 games, the mark still there)`, dirty.fgV === 1 && dirty.teamErr.pre['field goals'].n === 2 && dirty.teamErr.pre['field goals'].sum > 2 && mine.teamErr.pre['field goals'].n === 1, [mine.teamErr.pre['field goals'], dirty.teamErr.pre['field goals']]);
    check(`5o ${sp}: … and at the next look they are gone, under all their keys, what this build had learnt of them back to the digit — in the record and as stored`, J(FGK(L1).sort()) === J(FGK(mine).sort()) && J(FGK(clean).sort()) === J(FGK(mine).sort()) && FGK(mine).length === 5, [FGK(mine).map(x => x[0]), FGK(clean)]);
    check(`5p ${sp}: … nothing else of the old tab's game is lost: its sacks, its lines, its game counted`, clean.teamErr.pre.sacks.n === dirty.teamErr.pre.sacks.n && dirty.teamErr.pre.sacks.n === 8 && J(clean.gen.pre) === J(dirty.gen.pre) && J(clean.gen.byKind['team:sacks']) === J(dirty.gen.byKind['team:sacks']) && J(clean.gen.cal.pre['*']) === J(dirty.gen.cal.pre['*']) && J(clean.sgp.link['t:sacks~own']) === J(dirty.sgp.link['t:sacks~own']) && clean.games === dirty.games && dirty.games === mine.games + 1, [clean.teamErr.pre, clean.games, dirty.games]);
    { let n = 0; const w0 = store[`learn:${sp}`]; S.getLearn(sp); n = store[`learn:${sp}`] === w0 ? 0 : 1; check(`5q ${sp}: … once a write of its: a second look finds nothing to do and writes nothing`, n === 0 && J(L1b) === J(L1), n); }
    up(S, 3, 1, true); up(O, 4, 0, false); up(O, 5, 0, false); up(S, 6, 3, true); const two = stored();
    check(`5r ${sp}: new, old, old, new: the three games this build read stay (3 games, 0.6 over in all), the old tab's three go; sacks count all six`, two.teamErr.pre['field goals'].n === 3 && near(two.teamErr.pre['field goals'].sum, 0.6) && two.teamErr.pre.sacks.n === 12 && two.gen.byKind['team:field goals'].w === 3 && !two.gen.byKind['team:field goals'].l, [two.teamErr.pre, two.gen.byKind['team:field goals']]);
    // the other order: the old tab first (its record has no mark), then this build
    start(); up(O, 1, 0, false); const o1 = stored(); up(S, 2, 2, true); const o2 = stored();
    check(`5s ${sp}: a new tab after an old one: the false ones let go before its own game is filed — 1 game, not ${o1.teamErr.pre['field goals'].n + 1}`, !o1.fgV && o1.teamErr.pre['field goals'].n === 7 && o2.fgV === 1 && o2.teamErr.pre['field goals'].n === 1 && near(o2.teamErr.pre['field goals'].sum, 0.2) && !o2.teamErr.pre['field goals made'], [o1.teamErr.pre, o2.teamErr.pre]);
    // a copy of the learner made on the old tab, after both wrote: put back here
    start(); up(S, 1, 2, true); up(O, 2, 0, false); const txt = tryV(() => O.learnerCopyTxt()), bk = tryV(() => JSON.parse(txt)); if (bk && bk.learn && bk.learn[sp]) { bk.learn[sp].rec = { total: { w: 9, l: 6, p: 0 } }; } delete store[`learn:${sp}`]; delete store[`learnbak:${sp}`];
    const rr = tryV(() => S.learnerRestore(JSON.stringify(bk))), b1 = stored(); check(`5t ${sp}: a copy of the learner made there and put back here: its zeros go, the game this build read stays`, rr && rr.rows && rr.rows.some(x => x[0] === sp && x[1] === 'back') && b1.teamErr.pre['field goals'].n === 1 && near(b1.teamErr.pre['field goals'].sum, 0.2) && b1.teamErr.pre.sacks.n === 8, [rr && rr.msg || rr, b1 && b1.teamErr && b1.teamErr.pre]);
  }
  { const OB = OLD && load(['updateLearn'], store, { src: OLD }); if (OB) { delete store['learnbak:nba']; store['learn:nba'] = full(); S.getLearn('nba'); const r = { picks: [], misses: [], tables: { live: false, parts: [], reads: [], team: [{ team: 'AWY', stat: 'field goals', projected: 41, actual: 39 }] } }; S.updateLearn('nba', 'pre', r, { sport: 'nba', names, sections: ['GAME'], pred: {} }); OB.updateLearn('nba', 'pre', r, { sport: 'nba', names, sections: ['GAME'], pred: {} }); const L = S.getLearn('nba'); check('5u (guard) basketball: both tabs\' games stay counted, no mark and no copy in its record', L.teamErr.pre['field goals'].n === 8 && !('fgV' in L) && !('fgK' in L), [L.teamErr.pre, L.fgV]); } }
  const gt = tryV(() => S.gradeTables({ sport: 'nfl', names, pred: { ...recOf().pred, ...pred }, fracRaw: 1 }, 'nfl', game(60, [20, 7], FINAL), fin(base)));
  check('5i … gradeTables\' own mark on football\'s tables', gt && (gt.err ? false : gt.fg === 1), gt && (gt.err || Object.keys(gt)));
}
done();
