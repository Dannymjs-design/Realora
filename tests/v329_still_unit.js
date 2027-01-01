// 1.106.3 — live numbers that stood still while what is behind them had moved (the owner, Jan 1 2027: "another issue . data beign updated . fix this and im, pretty sure there is more stuff like this hiding").
//  1. Baseball's score, where Real's own page isn't on the game: Real's box has a run at its next read, and the page said the score of the last live check (36 s apart) with "2 s ago" beside it. Now the score is asked for in the place of the box's next turn.
//  2. The parts of tonight's bar (a shot that turns out to have been on target, 2 shots before and after): drawn again only once the number itself moved.
//  3. A quarter that is over and then put right by Real: the strip said 32, the averages beside it still went by 34.
//  4. The race: tonight's own line of the box and the clock in its bar stood while the number raced stood.
// node tests/v329_still_unit.js; RP_FILE=<another copy> is the script tested.
'use strict';
const { execFile } = require('child_process'), path = require('path'), { world, T, J, FX, G, ALL, words, done, FAST } = require('./_sx179');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), q = (L, p) => L[Math.min(L.length - 1, Math.floor(p * L.length))];
const speed = sc => new Promise(r => execFile(process.execPath, [path.join(__dirname, '_speed_world.js'), J(sc)], { env: { ...process.env, RP_FILE: FILE }, maxBuffer: 5e7, timeout: 200000 }, (e, out) => { try { const x = JSON.parse(out); x.sd.sort((a, b) => a - b); r(x); } catch { r({ sd: [], err: String((e && e.message) || out).slice(0, 300) }); } }));
G.nba.nowPlays = 1;
/** a made-up game at a moment: Real's game and its box */
const at = (sp, L, ph = 'live') => { const g = G[sp], was = [g.phase, g.live, g.T0]; g.phase = ph; g.live = { ...L }; g.T0 = Date.now() - 80 * 60000; const r = JSON.parse(J({ game: { ...FX.gameOf(g), sport: sp }, st: FX.statsOf(g) })); [g.phase, g.live, g.T0] = was; return r; };
const put = (S, sp, x, t = Date.now()) => Object.assign(S.cur, { sport: sp, gameId: String(G[sp].id), key: `${sp}:${G[sp].id}`, watch: { id: G[sp].id, sport: sp }, game: x.game, gameAt: t, phase: 'done', preds: {}, data: null, liveBox: x.st.playerBoxScores, livePeriods: x.st.gameBoxScore.periods, liveTeamBox: x.st.gameBoxScore.teamBoxScores, liveInjuries: [], boxAt: t });
const man = (sp, pos) => { const g = G[sp], p = g.players.find(x => x.teamId === g.a.id && x.position === pos); return { k: 'p', sp, id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.a.key, tid: String(g.a.id), pos }; }, side = sp => ({ k: 't', sp, id: String(G[sp].a.id), n: G[sp].a.name, key: G[sp].a.key });
const cell = (x, id, l) => { const r = x.st.playerBoxScores.find(b => String(b.playerId) === id); return r.statValues.find(v => v.label === l); }, N = ['sxTn', 'sxLvK', 'lapPgTn', 'sxTonight', 'sxSig'];

(async () => {
  /* ---- 1 */
  const o = { place: 'b', away: true, lead: 0, run: true, seconds: 600, g: [45000, 30000] }, [mlb, nba] = await Promise.all([speed({ ...o, sport: 'mlb' }), speed({ ...o, sport: 'nba' })]);
  await T("1a baseball, Real's page elsewhere: a run Real's box has is the page's score within 8 s, 4 typically (before: 12 typically, 21 and more at worst)", async () => [mlb.sd.length > 8 && !mlb.left && q(mlb.sd, 0.5) <= 4 && q(mlb.sd, 1) <= 8, mlb]);
  await T('1b …with not one read of Real more than before (20.5 a minute), GETs alone', async () => [mlb.all <= 20.6 && !mlb.bad && mlb.light <= 3 && mlb.box >= 9, [mlb.all, mlb.box, mlb.light]]); // (the rows of hits and errors under the innings are no runs: by them the box was ahead for good, and every second turn of it went to the score)
  await T('1c a sport with a clock is read as it was: 12 looks at the score a minute, the box as often', async () => [nba.sd.length > 8 && nba.light <= 12 && nba.light >= 11 && nba.box <= 12.5, [nba.sd, nba.light, nba.box]]);

  const fl = await speed({ ...o, sport: 'nba', g: [25000, 30000], seconds: 420, failL: [100, 106] }); await T('1d one read of the score Real fails: the scores that come in the minute its reads rest stand within 7 s, the box telling when to ask (before: 9 s here, 24 on the real page)', async () => [fl.sd.length > 8 && !fl.left && q(fl.sd, 1) <= 7 && fl.all <= 31.3, [fl.sd, fl.all]]);

  /* ---- 2 */
  const F = man('soccer', 'F'), L2 = { period: 2, min: 67, sec: 0, a: 1, h: 1 };
  await T('2. a shot put down as on target after all: two shots before and after, and the parts of his bar are drawn again', async () => {
    const w = await world({ names: N }), x = at('soccer', L2); cell(x, F.id, 'chance').value = 2; cell(x, F.id, 'sot').value = 1; put(w.S, 'soccer', x); await w.open(F, { stat: 'sh' }); const t0 = w.S.sxTonight(F, { stat: 'sh', part: 'full' }), a = w.S.sxTn();
    const y = JSON.parse(J(x)); cell(y, F.id, 'sot').value = 2; put(w.S, 'soccer', y, S0(w)); const t1 = w.S.sxTonight(F, { stat: 'sh', part: 'full' }), b = w.S.sxTn(); return [t0.v === 2 && t1.v === 2 && J(t0.seg) !== J(t1.seg) && a !== b && !/\|/.test(b), [t0.seg, t1.seg, a, b]]; });

  /* ---- 3 */
  const E3 = { period: 3, min: 0, sec: 0, a: 92, h: 86 }, t = side('nba'), q3 = (x, n) => { const P = x.st.gameBoxScore.periods[2], d = n - P.awayTeamScore; P.awayTeamScore += d; x.game.awayTeamScore += d; x.game.periodName = 'End 3rd'; return x; };
  await T("3. a quarter that is over and is put right by Real, 34 to 32, both over the line: the averages go by 32 too (the page is another one, every count of it)", async () => {
    const w = await world({ names: N }); put(w.S, 'nba', q3(at('nba', E3), 34)); const r = await w.open(t, { stat: 'pts', part: 'q3', line: 29.5 }), a = w.S.sxLvK(); put(w.S, 'nba', q3(at('nba', E3), 32), S0(w)); const b = w.S.sxLvK(), T3 = w.S.sxTonight(t, { stat: 'pts', part: 'q3' }); return [T3.v === 32 && T3.s === 'done' && !!a && a !== b, [a, b, T3.v, words(r.part('pj')).slice(0, 60)]]; });
  await T('3b …one still being played is in no average: its number moves the tick alone, never the whole page', async () => {
    const w = await world({ names: N }), L = { period: 3, min: 2, sec: 0, a: 92, h: 86 }, on = n => { const x = q3(at('nba', L), n); x.game.periodName = '3rd'; return x; }; put(w.S, 'nba', on(32)); await w.open(t, { stat: 'pts', part: 'q3', line: 29.5 }); const a = w.S.sxLvK(), s = w.S.sxTn(); put(w.S, 'nba', on(34), S0(w)); return [a === w.S.sxLvK() && s !== w.S.sxTn(), [a, w.S.sxLvK()]]; });

  /* ---- 4 */
  const P = man('nba', 'G'), L3 = { period: 3, min: 5, sec: 12, a: 81, h: 77 };
  await T("4a the race of his rebounds, and only an assist more in the box: the race page has his line of tonight again", async () => {
    const w = await world({ names: N }), x = at('nba', L3); put(w.S, 'nba', x); await w.open(P, { stat: 'reb', pg: 'r' }); const a = w.S.sxTn(), y = JSON.parse(J(x)); cell(y, P.id, 'ast').value += 1; put(w.S, 'nba', y, S0(w)); const b = w.S.sxTn(); return [a !== b && !/\|/.test(b), [a, b]]; });
  await T('4b …and the counts of this moment go on with the clock, by ten seconds of it', async () => {
    const w = await world({ names: N }), x = at('nba', L3); put(w.S, 'nba', x); await w.open(P, { stat: 'reb', pg: 'r' }); const a = w.S.lapPgTn(w.S.view.sx), go = s => { put(w.S, 'nba', { ...x, game: { ...x.game, timeRemainingMinutes: 5, timeRemainingSeconds: s } }, S0(w)); return w.S.lapPgTn(w.S.view.sx); }; return [go(11) === a && go(9) !== a, [a, go(11), go(9)]]; });
  await T("4c the clock in the race's bar runs with the one on the drawing (.sxnc), so the two never say two moments", async () => {
    const w = await world({ names: N, src: FAST.replace('SX_WH_MS = 1200', 'SX_WH_MS = 0') }), x = at('nba', L3); put(w.S, 'nba', x); await w.open(P, { stat: 'pts', pg: 'r' }); const r = await w.till(r => /class="lapgn"/.test(r.h)), m = /so far, (<span class="sxnc">)?5:\d\d/.exec(r.h); return [!!m && !!m[1], (/<div class="lapgn">[\s\S]{0,160}/.exec(r.h) || [words(r.part('lp')).slice(0, 200)])[0]]; });

  /* ---- 5 */
  await T("5. a side's number is as old as the last whole box: after a frame of Real's socket with a man's row alone his page says 1 s, his side's still 9", async () => {
    const w = await world({ names: [...N, 'boxFromPage', 'wsHeard', 'agSay'] }), x = at('nba', L3), t0 = Date.now(); x.st.playerBoxScores.forEach(r => { r.id = r.playerId; delete r.onCourtAt; }); put(w.S, 'nba', x, t0 - 20000); w.S.boxFromPage(G.nba.id, 'nba', x.st, t0 - 9000); await w.open(side('nba'), { stat: 'reb' }); w.S.wsHeard({ playerBoxScores: [JSON.parse(J(x.st.playerBoxScores[0]))] }, t0 - 1000);
    const a = w.S.agSay('nw', t0); w.S.view.sx = { ...w.S.sxBlank(), mode: 'p', sel: P, stat: 'reb', back: {} }; const b = w.S.agSay('nw', t0); return [/^9 s/.test(a && a[0]) && /^1 s/.test(b && b[0]), [a, b]]; });
  done();
})();
function S0(w) { return (+w.S.cur.boxAt || Date.now()) + 1000; }
