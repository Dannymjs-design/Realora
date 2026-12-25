// 1.84.49 — wrong and missing numbers on the stat pages, the second round (docs/HISTORY.md): hockey's shots, blocks and saves by period, a goalie's save percentage over a window, football's touchdowns and interceptions by
// quarter, a small college's half-listed season. The owner, Dec 25 2026: "Missing stat/ wrong stats are a huge issue so make sure you fix any issues with a addon of ultra code".
// Made-up games in Real's shapes: the plays, the running line on each (metadata[his id]) and the box, as Real's own answers have them. Each check but (guard) is wrong on 1.84.43:
// `git show ddb3a89:real-predictor.user.js > /tmp/b.js`, then RP_FILE=/tmp/b.js node tests/v225a_real_stats_unit.js
'use strict';
const X = require('./_sx179.js'), { FX, J, T, words, G, ALL, man, side, world, wait, done } = X, clone = x => JSON.parse(J(x));
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
(async () => {
  const w0 = await world({ names: ['sxFeedParse', 'sxCells', 'sxValPart', 'sxStatBy', 'sxCalc', 'sxMap', 'sxSv', 'sxCwin'] }), S = w0.S;
  /** Plays written short → Real's: [type, period, "m:ss" left, first man, second man, his line and the others' { id: { code: n } }, more]. */
  const feed = (sp, L) => ({ game: { id: 1, awayTeamId: 1, homeTeamId: 2 }, plays: L.map(([type, period, clk, a, b, md, o = {}], i) => { const [m, s] = String(clk || '').split(':'); return { id: 1000 + i, sequence: i + 1, type, subType: o.st || null, period, timeRemainingMinutes: clk ? +m : 0, timeRemainingSeconds: clk ? +s : 0, display: { clock: { time: clk || null, period: String(period) } }, primaryPlayerId: a, secondaryPlayerId: b ?? null, teamId: o.tm || 1, label: o.lb || type, distance: o.y ?? null, awayTeamScore: o.a || 0, homeTeamScore: o.h || 0, additionalInfo: { ...(o.ev ? { nhlEventId: o.ev } : {}), ...(sp === 'nhl' ? {} : { possessionTeamId: o.pos || o.tm || 1 }), ...(o.ai || {}) }, metadata: md || {}, tags: o.tags || [], ...(o.x || {}) }; }) });
  const sum = async (sp, L) => { let r = S.sxFeedParse(feed(sp, L), sp); if (r && r.then) r = await r; if (r && r.next) { let x; do x = r.next(); while (!x.done); r = x.value; } return r; };
  const at = (sp, id, box, F, part, st, cw, mn) => { const s = S.sxStatBy(sp, 'p', null, st, /^int$/.test(st) ? 'QB' : ''), r = S.sxValPart(s, sp, { sv: S.sxSv(sv(box)), box: [] }, F, String(id), part, cw, mn); return r.v == null ? null : `${r.ax ? '≈' : ''}${r.v}`; };
  const by = (sp, id, box, F, parts, st) => parts.split(' ').map(p => at(sp, id, box, F, p, st)).join(' ');
  /* ---- 1. hockey: shots, saves and blocks by period */
  { const L = [
      ['ShotOnGoal', 1, '18:00', 11, 91, { 11: { 11: 1 }, 91: { 24: 1 } }, { ev: 5 }],
      ['ShotOnGoal', 1, '9:00', 11, 91, { 11: { 11: 2 }, 91: { 24: 2 } }, { ev: 9 }],
      ['ShotOnGoal', 2, '19:00', 11, 91, { 11: { 11: 3 }, 91: { 24: 3 } }, { ev: 21 }],
      ['ShotOnGoal', 2, '15:00', 11, 91, { 11: { 11: 4 }, 91: { 24: 4 } }, { ev: 30 }], // (looked at again: it went wide)
      ['MissedShot', 2, '15:00', 11, null, { 11: { 11: 3 } }, { ev: 30 }],
      ['ShotOnGoal', 2, '8:00', 11, 91, { 11: { 11: 3 }, 91: { 24: 3 } }, { ev: 34 }], // (his line doesn't move: none)
      ['Hit', 2, '7:00', 11, 12, { 11: { 11: 3, 60: 1 } }, { ev: 35 }],
      ['BlockedShot', 2, '6:00', 12, 11, { 12: { 61: 1 } }, { ev: 36 }],
      ['BlockedShot', 3, '16:00', 12, 13, { 12: { 61: 1 } }, { ev: 40 }], // (a teammate's shot: Real's box has no block for it)
      ['ShotOnGoal', 3, '12:00', 11, 91, { 11: { 11: 4, 60: 1 }, 91: { 24: 4 } }, { ev: 44 }],
      ['Goal', 3, '3:00', 11, null, { 11: { 1: 1, 2: 1, 11: 5, 60: 1 } }, { ev: 50, a: 1, x: { quaternaryPlayerId: 91 } }],
      ['BlockedShot', 3, '1:00', 12, 11, { 12: { 61: 2 } }, { ev: 52 }]];
    const F = await sum('nhl', L), sh = { goal: 1, ast: 0, pts: 1, sog: 5, hits: 1, blks: 0, gva: 0, tka: 0, toi: '20:00' }, gl = { 'sv/s': '4/5', 'sv%': '80.0', toi: '60:00' }, df = { goal: 0, ast: 0, pts: 0, sog: 0, hits: 0, blks: 2, gva: 0, tka: 0, toi: '20:00' };
    await T('1. a shot on goal that went wide when Real looked again, and one his own line never had: his 2nd period has 1 shot on goal, not 3', () => [by('nhl', 11, sh, F, 'p1 p2 p3', 'sog') === '2 1 2', by('nhl', 11, sh, F, 'p1 p2 p3', 'sog')]);
    await T('2. the goalie\'s saves by period come to his box\'s 4 (they had no number: the plays had 6)', () => [by('nhl', 91, gl, F, 'p1 p2 p3', 'sv') === '2 1 1', by('nhl', 91, gl, F, 'p1 p2 p3', 'sv')]);
    await T('3. a block of a teammate\'s shot is none, as his box has it: 1 in the 2nd, 1 in the 3rd', () => [by('nhl', 12, df, F, 'p1 p2 p3', 'blks') === '0 1 1', by('nhl', 12, df, F, 'p1 p2 p3', 'blks')]);
    await T('4. by the clock too: the 2nd period\'s first 10 minutes have his 1 shot, its last 10 none', () => [at('nhl', 11, sh, F, 'p2', 'sog', 'f', 10) === '1' && at('nhl', 11, sh, F, 'p2', 'sog', 'l', 10) === '0', [at('nhl', 11, sh, F, 'p2', 'sog', 'f', 10), at('nhl', 11, sh, F, 'p2', 'sog', 'l', 10)]]);
    await T('5. a goal listed first as a shot on goal under the same number is one shot on goal', async () => { const F2 = await sum('nhl', [['ShotOnGoal', 1, '5:00', 11, 91, { 11: { 11: 1 } }, { ev: 5 }], ['Goal', 1, '5:00', 11, null, { 11: { 1: 1, 2: 1, 11: 1 } }, { ev: 5, a: 1 }]]); const b = { ...sh, sog: 1 }; return [at('nhl', 11, b, F2, 'p1', 'sog') === '1' && at('nhl', 11, b, F2, 'p1', 'g') === '1', [at('nhl', 11, b, F2, 'p1', 'sog'), at('nhl', 11, b, F2, 'p1', 'g')]]; });
  }
  /* ---- 2. a goalie's save percentage over some games: his saves of his shots */
  { const ME = man('nhl', 'G'), LOG = /^\/players\/(\d+)\/sport\/nhl\/seasonfeed\?season=(\d+)/, N = [[30, 32], [4, 9], [27, 30], [20, 24], [35, 36]];
    const f = (p, ask) => { const a = clone(ask()), m = LOG.exec(p); if (!m || !a || !a.playerBoxScores || m[1] !== ME.id) return a; const L = a.playerBoxScores.slice().sort((x, y) => Date.parse(y.dateTime) - Date.parse(x.dateTime)); L.forEach((r, i) => { const [s, n] = N[i % 5]; r.statValues = r.statValues.map(x => (x.label === 'sv/s' ? { ...x, value: `${s}/${n}` } : x)); }); return { ...a, playerBoxScores: L }; };
    const w = await world({ names: ['sxSnaps'], f }); let r = await w.open(ME, { stat: 'svp', line: 89.5, side: 'o', sea: 'cur', win: 'l5' }); for (let i = 0; i < 40 && r.m.busy; i++) { await wait(10); r = await w.settle(); }
    const G5 = r.m.games.slice(0, 5), t = N.reduce((a, [s, n]) => [a[0] + s, a[1] + n], [0, 0]), want = +(100 * t[0] / t[1]).toFixed(1), was = +(N.reduce((a, [s, n]) => a + 100 * s / n, 0) / 5).toFixed(1);
    await T('6. the last 5\'s save percentage is his saves of all his shots, not the average of five percentages', () => [G5.length === 5 && Math.abs(r.m.calc.w.l5.avg - want) < 1e-9 && Math.abs(want - was) > 2, [r.m.calc.w.l5.avg, want, was]]);
    await T('7. and the gap to the line, home and away, and the chip "Avg L10" by the same rule', () => { const w5 = r.m.calc, pct = L => { const k = L.map(g => N[r.m.games.indexOf(g) % 5]), x = k.reduce((a, [s, n]) => [a[0] + s, a[1] + n], [0, 0]); return 100 * x[0] / x[1]; }, L10 = r.m.games.slice(0, 10), c = (r.m.snaps || []).find(s => s.k === 'l10'); return [Math.abs(w5.home.avg - pct(r.m.games.filter(g => g.home))) < 0.051 && Math.abs(w5.away.avg - pct(r.m.games.filter(g => !g.home))) < 0.051 && !!c && Math.abs(c.x - pct(L10)) < 0.051, [w5.home.avg, w5.away.avg, c && c.x, pct(L10)]]; });
    await T('8. (guard) how often he was over the line, and the bars, are game by game as before', () => [r.m.calc.w.l5.h === N.filter(([s, n]) => +(100 * s / n).toFixed(1) > 89.5).length && G5.every((g, i) => g.v === +(100 * N[i][0] / N[i][1]).toFixed(1)), [r.m.calc.w.l5.h, G5.map(g => g.v)]]);
  }
  /* ---- 3. football: touchdowns and interceptions by quarter */
  { const C = (o, i) => ({ ...o, fps: 1, 1: i }), rec = { rec: 1, reyds: 8, tgt: 1, car: 0, ruyds: 0, rutd: 0, retd: 1, td: 1 }, Q = 'q1 q2 q3 q4';
    const F1 = await sum('ncaaf', [['Touchdown', 1, '5:00', 21, 31, { 21: C({ 3: 1, 90: 8, 91: 1, 92: 1 }, 1), 31: C({ 30: 1, 31: 8, 33: 1, 34: 1 }, 1) }, { st: 'PassCompleted', y: 8, a: 7, ai: { dedupeKey: 'g_1' }, x: { sequence: 30 } }], ['Touchdown', 1, '5:00', 21, 31, { 21: C({ 3: 1, 90: 8, 91: 1, 92: 1 }, 2), 31: C({ 30: 1, 31: 8, 33: 1, 34: 1 }, 2) }, { st: 'PassCompleted', y: 8, a: 7, ai: { dedupeKey: 'g_2' }, x: { sequence: 30 } }], ['Rush', 2, '9:00', 22, null, { 22: C({ 60: 3, 61: 1 }, 3) }, { y: 3, a: 7, x: { sequence: 40 } }]]);
    await T('9. a touchdown Real lists twice under two keys is one: 1 in the 1st quarter of his game\'s 1, not 2 — and his one catch', () => [by('ncaaf', 21, rec, F1, Q, 'tds') === '1 0 0 0' && by('ncaaf', 21, rec, F1, Q, 'rec') === '1 0 0 0', [by('ncaaf', 21, rec, F1, Q, 'tds'), by('ncaaf', 21, rec, F1, Q, 'rec')]]);
    const F2 = await sum('ncaaf', [['Touchdown', 1, '1:51', 21, 31, { 21: C({ 3: 1, 90: 6, 91: 1, 92: 1 }, 1) }, { st: 'PassCompleted', y: 6, a: 7, h: 13 }], ['PassIncomplete', 2, '9:00', 21, 31, { 21: C({ 90: 6, 91: 2, 92: 1 }, 2) }, { a: 7, h: 10 }], ['Touchdown', 3, '4:57', 21, 31, { 21: C({ 3: 1, 90: 78, 91: 3, 92: 2 }, 3) }, { st: 'PassCompleted', y: 72, a: 13, h: 20 }]]), b2 = { rec: 2, reyds: 78, tgt: 3, car: 0, ruyds: 0, rutd: 0, retd: 1, td: 1 };
    await T('10. a touchdown Real took back (gone from his line at his next play) isn\'t in the 1st quarter; the one he had in the 3rd is', () => [by('ncaaf', 21, b2, F2, Q, 'tds') === '0 0 1 0' && by('ncaaf', 21, b2, F2, Q, 'retd') === '0 0 1 0', [by('ncaaf', 21, b2, F2, Q, 'tds'), by('ncaaf', 21, b2, F2, Q, 'retd')]]);
    const qb = { 'c/att': '1/4', pyds: 9, ptd: 0, int: 2, car: 0, ruyds: 0, rutd: 0 }, P = (n, i) => C({ 31: 9, 33: n, 34: 1, ...(i ? { 32: i } : {}) }, n);
    const F3 = await sum('ncaaf', [['PassCompleted', 1, '9:00', 21, 31, { 31: P(1) }, { y: 9 }], ['PassIntercepted', 3, '9:00', 51, 31, { 31: P(2, 1) }, { tm: 2, pos: 1, ai: { dedupeKey: 'g_1' }, x: { sequence: 2 } }], ['PassIntercepted', 3, '9:00', 51, 31, { 31: P(2, 1) }, { tm: 2, pos: 1, ai: { dedupeKey: 'g_2' }, x: { sequence: 2 } }], ['Touchdown', 4, '5:00', 52, null, { 52: C({ 3: 1 }, 1) }, { st: 'PassIntercepted', tm: 2, pos: 2, h: 7 }], ['PassIncomplete', 4, '2:00', 21, 31, { 31: P(4, 2) }, { h: 7 }]]);
    await T('11. his interceptions: 1 in the 3rd (Real lists it twice), and 1 in the 4th, run back for a touchdown, that names the man who ran it alone', () => [by('ncaaf', 31, qb, F3, Q, 'int').replace(/≈/g, '') === '0 0 1 1', by('ncaaf', 31, qb, F3, Q, 'int')]);
    const F4 = await sum('nfl', [['Rush', 1, '9:00', 24, null, { 24: C({ 60: 4, 61: 1 }, 1) }, { y: 4 }], ['Touchdown', 4, '7:02', 24, null, { 24: C({ 3: 1, 60: 4, 61: 1 }, 2) }, { st: 'Punt', y: 67, a: 7 }]]), b4 = { td: 1, car: 1, ruyds: 4, rutd: 0, rec: 0, reyds: 0, retd: 0, tgt: 0 };
    await T('12. a punt run back is a touchdown of the 4th quarter (it was in none)', () => [by('nfl', 24, b4, F4, Q, 'tds') === '0 0 0 1' && by('nfl', 24, b4, F4, Q, 'rutd') === '0 0 0 0', [by('nfl', 24, b4, F4, Q, 'tds'), by('nfl', 24, b4, F4, Q, 'rutd')]]);
    const F5 = await sum('ncaaf', [['Touchdown', 2, '5:00', 26, null, { 26: C({ 3: 1, 60: 34, 61: 1 }, 1) }, { st: 'Rush', y: 34, a: 7 }]]), b5 = { td: 0, car: 1, ruyds: 34, rutd: 0, rec: 0, reyds: 0, retd: 0, tgt: 0 };
    await T('13. a touchdown the box doesn\'t have, and no line that explains it: no number for the quarter, never 1 of a game\'s 0', () => [by('ncaaf', 26, b5, F5, Q, 'tds') === 'null null null null'.replace(/null/g, '') || [...'1234'].every(q => at('ncaaf', 26, b5, F5, `q${q}`, 'tds') == null), [...'1234'].map(q => at('ncaaf', 26, b5, F5, `q${q}`, 'tds'))]);
  }
  /* ---- 4. soccer: sent off by a second yellow */
  { const F = await sum('soccer', [['Card', 1, '32:00', 41, null, {}, { lb: 'Yellow card' }], ['Card', 1, '45:00', 41, null, {}, { lb: 'Red card', tags: [9220] }]]), b = { min: 45, goal: 0, ast: 0, chance: 0, sot: 0, yellow: 0, red: 1 };
    await T('14. two yellows and the red: Real\'s box has the red alone, and so has the 1st half — 1 card, not 2', () => [at('soccer', 41, b, F, 'h1', 'crd') === '1' && at('soccer', 41, b, F, 'h2', 'crd') === '0', [at('soccer', 41, b, F, 'h1', 'crd'), at('soccer', 41, b, F, 'h2', 'crd')]]); }
  /* ---- 5. a season Real lists only in part */
  { const TS = side('ncaam', false), P = man('ncaam', 'G'), few = (L, n, f) => L.slice().sort((a, b) => Date.parse(b.dateTime) - Date.parse(a.dateTime)).filter(f).slice(0, n);
    const cut = on => (p, ask) => { const a = clone(ask()); if (!a || !on) return a; const cur = !/season=2025/.test(p);
      if (cur && new RegExp(`^/teams/${TS.id}/sport/ncaam/seasonfeed`).test(p) && a.statsInfo) { const st = a.statsInfo.stats || {}; a.statsInfo = { ...a.statsInfo, games: 14, stats: { ...st, Offense: [{ label: 'ppg', displayLabel: 'Points per game', value: '63.1', rank: 233 }, ...(st.Offense || []).filter(x => !/points per game/i.test(x.displayLabel || ''))] } }; }
      if (cur && new RegExp(`^/teams/${TS.id}/sport/ncaam/schedule`).test(p)) { const F = a.schedule.sections.flatMap(x => x.items).filter(x => x.status === 'final'), no = new Set(F.slice(0, -4)); for (const x of a.schedule.sections) x.items = x.items.filter(y => !no.has(y)); return a; }
      if (cur && new RegExp(`^/players/${P.id}/sport/ncaam/seasonfeed`).test(p) && a.playerBoxScores) { a.playerBoxScores = few(a.playerBoxScores, 3, r => !r.didNotPlay); const L = ((a.statsInfo || {}).stats || []).filter(x => !/^(?:g|pts)$/.test(x.label)); a.statsInfo = { season: 2026, ...(a.statsInfo || {}), games: 13, stats: [{ label: 'g', displayLabel: 'Games played', value: 13 }, { label: 'pts', displayLabel: 'Points per game', value: '15.7' }, ...L] }; }
      return a; };
    const go = async (on, sel, q) => { const w = await world({ f: cut(on) }); let r = await w.open(sel, { sea: 'cur', seaX: true, seaA: 0, win: 'szn', ...q }); for (let i = 0; i < 40 && r.m.busy; i++) { await wait(10); r = await w.settle(); } return r; };
    const a = await go(true, TS, { stat: 'pts', lens: 'for', line: 60.5, side: 'o' }), n = a.m.games.length, an = words(a.part('an'));
    await T('15. a side Real lists 4 games of, and counts 14 of: said beside the answer, with Real\'s own average of all 14, and its record as that of the listed ones', () => [n === 4 && /Real lists 4 of 14 games this season · all 14 avg 63\.1/.test(an) && /of 4 listed/.test(an) && !/of 4 this season/.test(an) && !/this season: \d of 4/.test(a.t), [n, an, words(a.part('hd')).slice(0, 80)]]);
    const b = await go(true, P, { stat: 'pts', line: 10.5, side: 'o' }), bn = words(b.part('an')), c = await go(true, P, { stat: 'pts', line: 10.5, side: 'o', pg: 's' });
    await T('16. and a player with 3 of 13: on the chart and on the Stats page', () => [b.m.games.length === 3 && /Real lists 3 of 13 games this season · all 13 avg 15\.7/.test(bn) && /The 3 games Real lists, of 13 this season/.test(c.t), [b.m.games.length, bn, (/The 3 games[^A]*/.exec(c.t) || [c.t.slice(0, 200)])[0]]]);
    const d = await go(false, TS, { stat: 'pts', lens: 'for', line: 60.5, side: 'o' });
    await T('17. (guard) a side whose games are all listed says nothing of it', () => [d.m.games.length > 5 && !/Real lists|listed/.test(d.t), [d.m.games.length, (/.{30}listed.{20}/.exec(d.t) || [''])[0]]]); }
  done();
})();
