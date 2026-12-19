// 1.70.5 nhl — the NHL's own scoring model (nhlModel / nhlLive): before the start each side's goals from Real's results (both sides'
// schedules, this season and NHL_PRE.np games of last season), pulled to the league, home ice, regulation and the chance of overtime; in
// play the state walk (nhlWalkS) from the score and the clock. Wired where basketball's and soccer's models are: the free look
// (FL_SPORTS / flSlim / flModel / flWords), the reading's d.model (the blend after Claude answers — no briefing text: nothing new to
// Claude), the tiles' "scoring model now" (mdlKeep / mdlNow → mdlHockey) and modelWeight's start (NHL_MIX_DOUBT).
// Made-up schedules in Real's shapes (no answer of Real's is kept here). On 1.70.4 (RP_FILE=<base>) every check but the guards fails
// (a name the copy lacks makes its checks fail, never the file stop).
'use strict';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\s+${n}\\s*\\(|const\\s+${n}\\s*=)`).test(SRC);
const want = ['nhlModel', 'nhlLive', 'flModel', 'flSlim', 'flWords', 'mdlKeep', 'mdlNow', 'modelWeight', 'NHL_PRE', 'FL_SPORTS', 'cur', 'nhlWalkS', 'nhlQ', 'trackPick'];
const S = load0(want.filter(has), {}, { file: FILE });
const fn = n => (typeof S[n] === 'function' ? S[n] : () => { throw new Error(`${n} is not in this copy`); });
const tryV = f => { try { return f(); } catch (e) { return { err: String(e.message || e) }; } };
const rows = (n, gf, ga, s, v = 'vs') => Array.from({ length: n }, () => ({ s, sc: `${gf}-${ga}`, o: gf > ga ? 'W' : gf < ga ? 'L' : 'L', v }));
const mix = (s, list) => list.flatMap(([n, gf, ga]) => rows(n, gf, ga, s));
const game = { id: 2026020999, sport: 'nhl', season: 2026, seasonType: 'regularseason', awayTeamId: 11, homeTeamId: 22, status: 'scheduled', awayTeam: { key: 'AWY' }, homeTeam: { key: 'HOM' } };
const even = { 11: [...mix(2025, [[20, 3, 3]]), ...mix(2026, [[10, 3, 3]])], 22: [...mix(2025, [[20, 3, 3]]), ...mix(2026, [[10, 3, 3]])] };
const d0 = sched => ({ game, teamIds: [11, 22], flow: { sched } });

// 1. the pre-game model: shape and sums
const m = tryV(() => fn('nhlModel')(d0(even)));
const P = m && m.pre;
check('1a nhlModel answers for two sides with results (pre, sides, nhl)', !!(P && m.nhl && Array.isArray(m.sides) && m.sides.length === 2), m && (m.err || Object.keys(m)));
check('1b its final is regulation plus the overtime goal\'s chance (final = T + otPts, otPts = pot)', !!P && Math.abs(P.final - (P.T + P.otPts)) < 1e-9 && P.otPts === P.pot, P && [P.T, P.otPts, P.final]);
check('1c who wins adds to 1, overtime in it', !!P && Math.abs(P.hw + P.aw - 1) < 1e-9, P && [P.hw, P.aw]);
check('1d two even sides: regulation level about the state walk\'s (21–27%), home ice a little ahead (50–56%)', !!P && P.pot > 0.21 && P.pot < 0.27 && P.hw > 0.5 && P.hw < 0.56, P && [P.pot, P.hw]);
check('1e two even 3-3 sides: about 5.9–6.3 goals in the final (the league\'s NHL_PRE.L pulls in)', !!P && P.final > 5.9 && P.final < 6.3, P && P.final);
const strong = { 11: [...mix(2025, [[20, 2, 4]]), ...mix(2026, [[10, 2, 4]])], 22: [...mix(2025, [[20, 4, 2]]), ...mix(2026, [[10, 4, 2]])] };
const ms = tryV(() => fn('nhlModel')(d0(strong))), Ps = ms && ms.pre;
check('1f the side with the better results is favoured — by less than its own 4-2 results (shrunk to the league)', !!Ps && Ps.hw > 0.65 && Ps.hw < 0.88 && Ps.margin > 1 && Ps.margin < 3, Ps && [Ps.hw, Ps.margin]);
check('1g no results for a side: no model', tryV(() => fn('nhlModel')(d0({ 11: [], 22: even[22] }))) === null);
check('1h last season counts only NHL_PRE.np games', (() => { const np = S.NHL_PRE && S.NHL_PRE.np; if (!np) return false; const a = tryV(() => fn('nhlModel')(d0({ ...even, 11: [...mix(2025, [[200, 6, 0]]), ...mix(2026, [[10, 3, 3]])] }))); return !!a && a.sides && a.sides[0].n === np + 10; })());

// 2. in play: the state walk from the score and the clock
const live = (a, h, per, mm, ss) => ({ ...game, status: 'inprogress', period: per, periodName: ['', '1st', '2nd', '3rd', 'OT'][per], timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h });
const L0 = P ? tryV(() => fn('nhlLive')(P.a, P.h, live(0, 0, 1, 20, 0))) : null;
check('2a at 0-0 and 60:00 left the model in play is the pre-game one (final within 0.06, the home win within 1.5 points)', !!L0 && !L0.err && Math.abs(L0.final - P.final) < 0.06 && Math.abs(L0.hw - P.hw) < 0.015, L0 && [L0.final, P && P.final, L0.hw, P && P.hw]);
const L1 = P ? tryV(() => fn('nhlLive')(P.a, P.h, live(2, 1, 3, 1, 0))) : null;
check('2b up 2-1 with 1:00 left the leader is a heavy favourite (85–97%), the total near 3 plus the pull\'s goals', !!L1 && L1.aw > 0.85 && L1.aw < 0.97 && L1.final > 3.1 && L1.final < 3.7, L1 && [L1.aw, L1.final]);
const L2 = P ? tryV(() => fn('nhlLive')(P.a, P.h, live(2, 2, 4, 3, 0))) : null;
check('2c in overtime: one goal to come, the final the score plus one', !!L2 && L2.ot === true && Math.abs(L2.final - 5) < 1e-9 && Math.abs(L2.hw + L2.aw - 1) < 1e-9, L2);

// 3. the free look
check('3a FL_SPORTS takes the NHL', !!(S.FL_SPORTS && S.FL_SPORTS.has && S.FL_SPORTS.has('nhl')));
const x = tryV(() => fn('flSlim')({ game, teamIds: [11, 22], flow: { sched: even } }, 'nhl'));
check('3b flSlim keeps the NHL\'s rows', !!(x && x.sch && x.sch[11] && x.sch[11].length === 30), x && (x.err || x.sch && x.sch[11] && x.sch[11].length));
const fm = x && !x.err ? tryV(() => fn('flModel')('nhl', { x, ok: 1 }, game)) : null;
check('3c flModel gives the NHL model from the kept rows — the same as nhlModel', !!(fm && fm.pre && P && Math.abs(fm.pre.final - P.final) < 1e-9), fm && (fm.err || fm.pre && fm.pre.final));
const W = fm && fm.pre ? tryV(() => fn('flWords')('nhl', fm, ['AWY', 'HOM'])) : null;
check('3d the free look\'s words: who wins and overtime, never "level" from a rounded hockey score', !!(W && /AWY \d+% · HOM \d+% to win \(overtime \d+%\)/.test(W.pre) && !/level/.test(W.pre)), W && (W.err || W.pre));

// 4. the tiles and the blend
const mk = m && !m.err ? tryV(() => fn('mdlKeep')(m, 'nhl')) : null;
check('4a mdlKeep keeps the NHL\'s regulation goals (s "k")', !!(mk && mk.s === 'k' && Math.abs(mk.a - P.a) < 0.001 && Math.abs(mk.h - P.h) < 0.001), mk);
const now = mk && !mk.err ? tryV(() => fn('mdlNow')({ mk, sport: 'nhl', at: 1 }, live(1, 0, 2, 10, 0), 'nhl')) : null;
check('4b mdlNow walks the NHL in play: { a, h, final }', !!(now && Number.isFinite(now.final) && now.a > 1 && now.final > 1), now);
check('4c modelWeight starts the NHL at 50% model (NHL_MIX_DOUBT 1: no graded record of the model against the reading yet)', (() => { const w = tryV(() => fn('modelWeight')('nhl', false)); return Math.abs(+w - 0.5) < 1e-9; })());

// 5. nothing new to Claude (source): no SCORING MODEL text for the NHL; the blend not said to the picks step or the check
// (the merge of 1.70.5: the NHL's and football's "say nothing to Claude" guards are one — the model's `quiet` flag, football's; the NHL's
//  d.model carries it, model_points keeps `nhl: true` beside `quiet: 1`)
check('5a brief() keeps the NHL model on d.model with no section of its own', /if \(sport === 'nhl'\) \{ try \{ const mdl = nhlModel\(d\); d\.model = mdl \? \{ \.\.\.mdl, quiet: true, keys: \[tk\(game\.awayTeamId\), tk\(game\.homeTeamId\)\] \} : null; \} catch \{ d\.model = null; \} \}/.test(SRC));
check('5b the picks step is not told of the NHL blend', /reading\.model_points && !reading\.model_points\.quiet \/\* \(1\.70\.5: a quiet model's blend — the NHL's, football's — is said to no one/.test(SRC));
check('5c the check step names no SCORING MODEL for the NHL', /reading\.model_points && !reading\.model_points\.quiet \/\* \(1\.70\.5: a quiet model — the NHL's, football's — has no SCORING MODEL section/.test(SRC));
check('5d (guard) no "SCORING MODEL" heading for hockey', !/# SCORING MODEL[^\n]*hockey/i.test(SRC));
// 6. a level game in the 3rd: Real's final always holds at least one more goal, so the game's total is on track for at least the score + 1
//    (a floor only — never more than that where the walk said less of a level end; the price untouched, it was already the overtime's)
const recT = { sport: 'nhl', kind: 'pre', at: Date.now() - 7200000, names: { a: ['AWY', 'A'], h: ['HOM', 'H'] }, frac: 1, fracRaw: 1, pred: { projected_points: { away: 3.1, home: 3.3 }, winner: { team: 'HOM', win_probability: 55 }, team_picks: [], player_props: [] } };
const tot = (sc, per, mm, pk = 'Under 5.5', pn = null) => tryV(() => { const G = { ...live(sc[0], sc[1], per, mm, 0), ...(pn ? { periodName: pn } : {}) }; Object.assign(S.cur, { sport: 'nhl', key: 'nhl:1', gameId: G.id, game: G, watch: { id: G.id, sport: 'nhl' }, preds: { pre: recT }, data: recT, liveBox: [], liveTeamBox: [], livePeriods: [] }); return fn('trackPick')({ market: 'Total Goals', pick: pk, team: 'game', counts: 'score', confidence: 50, reason: '' }, false, recT, G, [], {}); });
const t1 = tot([2, 2], 3, 2), t2 = tot([2, 2], 3, 15), t3 = tot([2, 1], 3, 2), t4 = tot([1, 1], 2, 10), t5 = tot([2, 2], 3, 2, 'Under 4.5'), t6 = tot([2, 2], 3, 0, 'Under 5.5', 'End 3rd');
check('6a level 2-2 with 2:00 left: on track for at least 5 (one more goal, exactly — the floor), Under 5.5 still about 96%', !!(t1 && t1.nums && Math.abs(t1.nums.more - 1) < 1e-9 && t1.p > 0.9 && t1.p < 0.99), t1 && (t1.err || [t1.nums && t1.nums.more, t1.p]));
check('6b (guard) level with 15:00 left: the walk\'s rest is above the floor — left as it was (1.5–1.8)', !!(t2 && t2.nums && t2.nums.more > 1.5 && t2.nums.more < 1.8), t2 && (t2.err || t2.nums && t2.nums.more));
check('6c (guard) not level, or not the 3rd: left as it was (2-1 late 0.6–0.75; 1-1 in the 2nd 3.0–3.45)', !!(t3 && t3.nums && t3.nums.more > 0.6 && t3.nums.more < 0.75 && t4 && t4.nums && t4.nums.more > 3 && t4.nums.more < 3.45), [t3 && (t3.err || t3.nums && t3.nums.more), t4 && (t4.err || t4.nums && t4.nums.more)]);
check('6d (guard) Under 4.5 at 2-2 late is lost whatever happens — 0%', !!(t5 && Math.abs(t5.p) < 1e-9), t5 && (t5.err || t5.p));
check('6e (guard) "End 3rd" level: one more goal decides it, 5 in all', !!(t6 && /one more goal decides it, 5 in all/.test(t6.txt || '')), t6 && (t6.err || t6.txt));
done();
