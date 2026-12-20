// 1.70.5 — tools/replay (the method the 1.70.5 models were judged by, brought into the repository): its rebuild of a game from Real's feed
// (recon.js) and its scoreboard (score2.js) run on tiny made-up games in Real's shapes — never a captured answer — so the tools cannot
// rot silently. And the data stays out of the repository: a tool run without WORK stops and says so.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const { check, done } = require('./_script');
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const RP = path.join(__dirname, '..', 'tools', 'replay');
const R = require(path.join(RP, 'recon.js'));

// a made-up NHL game in Real's shapes: 2-1, a goal in each period, odds fields on the game that must never be copied
const A = 1, H = 2, t0 = Date.parse('2026-11-10T00:10:00Z');
const game = { id: 9, sport: 'nhl', season: 2026, seasonType: 'regularseason', dateTime: '2026-11-10T00:00:00Z', awayTeamId: A, homeTeamId: H, awayTeam: { id: A, key: 'AAA', name: 'Aways' }, homeTeam: { id: H, key: 'HHH', name: 'Homes' }, awayTeamScore: 2, homeTeamScore: 1, status: 'final', isClosed: true, overUnder: 6.5, pointSpread: 1.5, awayMoneyline: 120 };
let seq = 0;
const pl = (period, m, s, a, h, type = 'Faceoff', teamId = A, x = {}) => ({ sequence: ++seq, period, timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, type, teamId, realCreatedAt: new Date(t0 + seq * 60000).toISOString(), ...x });
const plays = [pl(1, 20, 0, 0, 0), pl(1, 12, 30, 1, 0, 'Goal', A, { points: 1 }), pl(1, 0, 0, 1, 0, 'Period'), pl(2, 20, 0, 1, 0), pl(2, 5, 0, 1, 1, 'Goal', H, { points: 1 }), pl(2, 0, 0, 1, 1, 'Period'), pl(3, 20, 0, 1, 1), pl(3, 3, 10, 2, 1, 'Goal', A, { points: 1 }), pl(3, 0, 0, 2, 1, 'Period')];
const stats = { gameBoxScore: { periods: [{ sequence: 1, label: '1st', awayTeamScore: 1, homeTeamScore: 0 }, { sequence: 2, label: '2nd', awayTeamScore: 0, homeTeamScore: 1 }, { sequence: 3, label: '3rd', awayTeamScore: 1, homeTeamScore: 0 }], teamBoxScores: [] }, playerBoxScores: [] };
const r = R.fromFiles('nhl', 9, { game, plays }, stats);
T('recon: a made-up NHL game rebuilt — a state each minute of the three periods and one after each goal, ending on Real\'s final', () => [r.ok && r.final.a === 2 && r.final.h === 1 && r.states.filter(s => s.kind === 'score').length === 3 && r.states.length >= 60, { ok: r.ok, reason: r.reason, n: r.states && r.states.length, final: r.final }]);
T('recon: the states go forward in game time and the score never goes down', () => { let e = -1, a = 0, h = 0, ok = true; for (const s of r.states) { if (s.e < e || s.sc[0] < a || s.sc[1] < h) ok = false; e = s.e; a = s.sc[0]; h = s.sc[1]; } return [ok, r.states.slice(0, 3).map(s => [s.e, s.sc])]; });
T('recon: a state at 12:30 of the 1st holds Real\'s live game then — in progress, 1st, 12:30, 1-0', () => { const s = r.states.find(x => x.kind === 'score'); return [s && s.g.status === 'inprogress' && s.g.period === 1 && s.g.timeRemainingMinutes === 12 && s.g.timeRemainingSeconds === 30 && s.sc.join('-') === '1-0', s && s.g]; });
T('recon: no odds field of Real\'s game is ever copied (overUnder, pointSpread, moneylines)', () => { const t = JSON.stringify(r); return [!/overUnder|pointSpread|Moneyline/i.test(t), (t.match(/overUnder|pointSpread|Moneyline/i) || [''])[0]]; });
const bad = R.fromFiles('nhl', 9, { game: { ...game, awayTeamScore: 3 }, plays }, stats);
T('recon: plays that don\'t reach Real\'s final — the game is left out with its reason, never a crash', () => [bad && bad.ok === false && /final 3-1/.test(bad.reason), bad && bad.reason]);

// score2 on two made-up result files: the base 1 off on the total everywhere, the candidate 0.5
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rp-replay-'));
const res = d => ({ games: [0, 1, 2].map(i => ({ key: `nhl_${i}`, sport: 'nhl', L: 5.5, final: { T: 5, M: 1 }, states: [{ k: 'kick', f: 0, sc: [0, 0], T: 5 + d, M: 1, pH: 0.6, pO: 0.4 }, { k: 'grid', f: 0.5, sc: [1, 1], T: 5 - d, M: 1, pH: 0.6, pO: 0.4 }] })) });
fs.writeFileSync(path.join(tmp, 'base.json'), JSON.stringify(res(1))); fs.writeFileSync(path.join(tmp, 'cand.json'), JSON.stringify(res(0.5)));
const sc = spawnSync(process.execPath, [path.join(RP, 'score2.js'), path.join(tmp, 'base.json'), path.join(tmp, 'cand.json'), '--json'], { encoding: 'utf8' });
let J = null; try { J = JSON.parse(sc.stdout); } catch { J = null; }
T('score2: Total MAE by phase (Pre and Mid: 1.0 on the base), the candidate paired against it (0.5, Δ −0.5)', () => { const P = J && J.sports.nhl; return [!!P && Math.abs(P.Pre.totMAE - 1) < 1e-9 && Math.abs(P.Mid.totMAE - 1) < 1e-9 && Math.abs(P.Pre.cands[0].totMAE.cand - 0.5) < 1e-9 && Math.abs(P.Pre.cands[0].totMAE.d + 0.5) < 1e-9 && P.Pre.games === 3, { err: sc.stderr.slice(0, 200), P: P && P.Pre }]; });
const tab = spawnSync(process.execPath, [path.join(RP, 'score2.js'), path.join(tmp, 'base.json')], { encoding: 'utf8' });
T('score2: prints its table', () => [/nhl/.test(tab.stdout) && /Pre\s+3/.test(tab.stdout) && /TotMAE/.test(tab.stdout), tab.stdout.slice(0, 300)]);
// (1.70.6 review) score2 refuses files priced with different priors (absent = 'margin', 1.70.5's runner) unless --mixed
fs.writeFileSync(path.join(tmp, 'pts.json'), JSON.stringify({ ...res(0.5), priorAs: 'points' })); fs.writeFileSync(path.join(tmp, 'mar.json'), JSON.stringify({ ...res(0.5), priorAs: 'margin' }));
const mixed = spawnSync(process.execPath, [path.join(RP, 'score2.js'), path.join(tmp, 'base.json'), path.join(tmp, 'pts.json'), '--json'], { encoding: 'utf8' });
T('score2: a margin file (no priorAs) against a points file — refused, saying why', () => [mixed.status === 2 && /different priors/.test(mixed.stderr) && /--mixed/.test(mixed.stderr), { status: mixed.status, err: mixed.stderr.slice(0, 200) }]);
const mixOk = spawnSync(process.execPath, [path.join(RP, 'score2.js'), path.join(tmp, 'base.json'), path.join(tmp, 'pts.json'), '--json', '--mixed'], { encoding: 'utf8' }), alike = spawnSync(process.execPath, [path.join(RP, 'score2.js'), path.join(tmp, 'base.json'), path.join(tmp, 'mar.json'), '--json'], { encoding: 'utf8' });
T('score2: …compared with --mixed; and a missing priorAs reads as \'margin\' (base vs margin: compared)', () => [mixOk.status === 0 && alike.status === 0, [mixOk.status, alike.status]]);
// the data stays outside: no WORK, no run
const env = { ...process.env }; delete env.WORK; delete env.BF;
const nw = spawnSync(process.execPath, [path.join(RP, 'run2.js'), '--sport=nhl', '--set=tune', '--limit=1'], { encoding: 'utf8', env });
T('run2.js without WORK stops and says where the data goes (never into the repository)', () => [nw.status === 2 && /set WORK/.test(nw.stderr), { status: nw.status, err: nw.stderr.slice(0, 200) }]);
const inRepo = spawnSync(process.execPath, [path.join(RP, 'run2.js'), '--sport=nhl', '--set=tune', '--limit=1'], { encoding: 'utf8', env: { ...env, WORK: path.join(__dirname, '..', 'tools') } });
T('run2.js with a WORK inside the repository stops', () => [inRepo.status === 2 && /inside it/.test(inRepo.stderr), { status: inRepo.status, err: inRepo.stderr.slice(0, 200) }]);
const fe = spawnSync(process.execPath, [path.join(RP, 'fetch.js')], { encoding: 'utf8', env });
T('fetch.js without WORK stops before loading puppeteer or reading anything', () => [fe.status === 2 && /set WORK/.test(fe.stderr), { status: fe.status, err: fe.stderr.slice(0, 200) }]);
T('fetch.js is a command only: required as a module it throws, reading nothing', () => { try { require(path.join(RP, 'fetch.js')); return [false, 'loaded']; } catch (e) { return [/is a command/.test(e.message), e.message]; } });
const st = spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'watch', 'stress.js')], { encoding: 'utf8', env });
T('tools/watch/stress.js without WORK stops before writing anything', () => [st.status === 2 && /set WORK/.test(st.stderr), { status: st.status, err: st.stderr.slice(0, 200) }]);
T('tools/replay and tools/watch hold no absolute scratch path', () => { const bad = []; for (const d of ['replay', 'watch']) for (const f of fs.readdirSync(path.join(__dirname, '..', 'tools', d))) { if (!/\.(js|md|sh)$/.test(f)) continue; const t = fs.readFileSync(path.join(__dirname, '..', 'tools', d, f), 'utf8'); if (/\/tmp\/claude|scratchpad|\/home\/user\//.test(t)) bad.push(f); } return [!bad.length, bad]; });
fs.rmSync(tmp, { recursive: true, force: true });
done();
