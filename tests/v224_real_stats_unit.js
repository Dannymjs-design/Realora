// 1.84.43 — wrong numbers on a stat page, found by holding 1.26 million of the panel's numbers against Real's own rows. The owner, Dec 25 2026: "Missing stat/ wrong stats are a huge issue so make sure you fix any issues with a addon of ultra code".
// Made-up seasons in Real's shapes (tools/preview/fixtures.js); every number checked is counted here from those answers. Each check but (guard) is wrong on 1.84.42: `git show <it>:real-predictor.user.js > /tmp/b.js`, then RP_FILE=/tmp/b.js node tests/v224_real_stats_unit.js
'use strict';
const X = require('./_sx179.js'), { FX, J, T, words, G, ALL, man, side, world, wait, done } = X, CUR = 2026, LAST = 2025, LOG = /^\/players\/(\d+)\/sport\/(\w+)\/seasonfeed\?season=(\d+)/, t = r => Date.parse(r.dateTime);
const clone = x => JSON.parse(J(x)), val = (r, l) => parseFloat((r.statValues.find(x => x.label === l) || {}).value), av = L => L.reduce((a, b) => a + b, 0) / L.length;
const W = g => world({ names: ['sxSnaps', 'sxHowOf', 'sxDy'], f: (p, ask) => g(p, clone(ask())) || clone(ask()) });
const calm = async w => { let r = await w.settle(); for (let i = 0; i < 40 && (r.m.seaP || r.m.busy); i++) { await wait(10); r = await w.settle(); } return r; };
const rows = (sel, y, g) => (g(`/players/${sel.id}/sport/${sel.sp}/seasonfeed?season=${y}&limit=200`, clone(FX.answer(ALL, `/players/${sel.id}/sport/${sel.sp}/seasonfeed?season=${y}&limit=200`, {}))) || {}).playerBoxScores.filter(r => !r.didNotPlay).sort((a, b) => t(b) - t(a));
(async () => {
  /* ---- 1. the G League: rows of it in an NBA player's log, as Real lists them (seasonType "developmentleague", a side of its own, big numbers) */
  { const ME = man('nba', 'F'), dv = (r, i) => ({ ...clone(r), id: 9e6 + i, gameId: 400000081 + i, seasonType: 'developmentleague', statValues: r.statValues.map(x => (x.label === 'pts' ? { ...x, value: '41' } : x)) });
    const g = (p, a) => { const m = LOG.exec(p); if (!m || m[2] !== 'nba' || !a || !a.playerBoxScores) return a; const L = a.playerBoxScores; return +m[3] === CUR ? { ...a, playerBoxScores: [...L.slice(0, 9), ...L.slice(9, 15).map(dv)] } : a; };
    const w = await W(g); await w.open(ME, { stat: 'pts', line: 14.5, sea: 'cur', seaX: true, seaA: 0, win: 'szn' }); const r = await calm(w), nba = rows(ME, CUR, g).filter(x => x.seasonType !== 'developmentleague').map(x => val(x, 'pts'));
    await T('1. six G League games in his log are no games of his NBA season: how many, the average and the bars are the NBA\'s alone', () => [r.m.games.length === nba.length && nba.length <= 9 && Math.abs(r.m.calc.w.all.avg - av(nba)) < 1e-9 && !r.m.games.some(x => +x.v === 41), [r.m.games.length, nba.length, r.m.calc.w.all.avg, av(nba)]]); }
  /* ---- 2. both seasons on the page */
  { const ME = man('nba', 'F'), g = (p, a) => a, w = await W(g); await w.open(ME, { stat: 'pts', line: 14.5, sea: 'both', win: 'szn' }); const r = await calm(w), A = rows(ME, CUR, g).map(x => val(x, 'pts')), B = rows(ME, LAST, g).map(x => val(x, 'pts')), all = av([...A, ...B]), one = av(A);
    await T('2. both seasons on: the chip "Avg BOTH" is both seasons\' average, as the tile beside it', () => { const c = (r.m.snaps || []).find(s => s.k === 'szn'), x = c && (c.x ?? c.v); return [!!c && Math.abs(x - all) < 1e-9 && Math.abs(all - one) > 1e-6, [x, all, one]]; });
    await T('3. a game of the older season has its year once ("10/22/25", never "10/22/25/25")', () => { const D = r.m.games.map(x => w.S.sxDy(r.m, x)), two = D.filter(x => /\d+\/\d+\/\d+\/\d+/.test(x)), yr = D.filter(x => /^\d+\/\d+\/\d\d$/.test(x)), m2 = { cg: [{ sea: 2026 }] }; const own = w.S.sxDy(m2, { d: '10/22/25', y: 2025, sea: 2025 }), add = w.S.sxDy(m2, { d: '10/22', y: 2025, sea: 2025 }); return [!two.length && own === '10/22/25' && add === '10/22/25', [two.slice(0, 2), yr.length, own, add]]; }); }
  /* ---- 3. one game this season, last season's on the page */
  { const ME = man('nfl', 'RB'), g = (p, a) => { const m = LOG.exec(p); return m && m[2] === 'nfl' && +m[3] === CUR && a && a.playerBoxScores ? { ...a, playerBoxScores: a.playerBoxScores.slice().sort((x, y) => t(y) - t(x)).slice(0, 1) } : a; };
    const w = await W(g); await w.open(ME, { stat: 'ruyds' }); const r = await calm(w), n = rows(ME, CUR, g).length + rows(ME, LAST, g).length;
    await T('4. back after one game this season: a line, the last ten and the average of all the games on the page, not "no line to count from one game"', () => [n > 5 && r.m.games.length === n && r.m.line != null && r.m.calc && r.m.calc.w.all.n === n && !/no line to count/.test(r.t), [n, r.m.games.length, r.m.line, words(r.part('an')).slice(0, 90)]]);
    const w1 = await W((p, a) => { const b = g(p, a), m = LOG.exec(p); return m && m[2] === 'nfl' && +m[3] < CUR && b && b.playerBoxScores ? { ...b, playerBoxScores: [] } : b; }); await w1.open(ME, { stat: 'ruyds' }); const r1 = await calm(w1);
    await T('5. (guard) one game in all: still no line made of it', () => [r1.m.games.length === 1 && r1.m.calc == null || !(r1.m.calc && r1.m.calc.w.all.n > 1), [r1.m.games.length, r1.m.line]]); }
  /* ---- 4. hockey: how a goal came */
  { const w = await W((p, a) => a), pid = '77', P = lb => [{ type: 'Goal', label: lb, primaryPlayerId: 77, additionalInfo: {} }], how = lb => { try { return String(w.S.sxHowOf(P(lb), 'nhl', pid)[0] || ''); } catch (e) { return `threw ${e.message}`; } };
    await T('6. a short-handed goal as Real writes it ("18\' lead-taking shorthand goal") is one', () => [/S/.test(how("18' lead-taking shorthand goal").slice(0, 3)) && /S/.test(how("13' shorthand backhand goal").slice(0, 3)), [how("18' lead-taking shorthand goal"), how("13' shorthand backhand goal")]]);
    await T('7. (guard) a power-play goal and one at even strength are what they were', () => [/P/.test(how("12' power-play goal").slice(0, 3)) && !/[PS]/.test(how("30' wrist-shot goal").slice(0, 2)), [how("12' power-play goal"), how("30' wrist-shot goal")]]); }
  done();
})();
