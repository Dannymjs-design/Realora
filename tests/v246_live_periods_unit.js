// The owner's feedback of Dec 27 2026, the live numbers of a period: a stretch with no goal in it says 0 and not "isn't known", a side's counts
// (corners, shots on target…) have a live projection in a part too, and the page says how much of the part picked is left.
// RP_FILE=<another copy of the script> runs it against that one.
'use strict';
const { LG, G, sim, cut, world, words, selT, selP } = require('./_live_sum_world');
let n = 0, bad = 0; const ok = (c, w) => { n++; if (!c) { bad++; console.log('WRONG', w); } }, J = JSON.stringify;
/** A game whose goals or points are these alone: [[the side (0 away, 1 home), the minute it was scored in]]. */
const game = (sp, goals, w = 1) => { const s = sim(sp, { seed: 1 }), REG = s.REG / 60; s.ev = s.ev.filter(e => !e.sc); for (const [h, m, k] of goals) s.ev.push({ x: (m - 0.5) / REG, u: [], sc: [h ? s.H : s.A, k || w] }); s.ev.sort((a, b) => a.x - b.x); return s; };
const HOW = { none: c => { delete c.stats.metadata.scorers; }, empty: c => { c.stats.metadata.scorers = { goals: { away: [], home: [] } }; }, noMarks: c => { c.stats.stats = { injuries: [] }; } };
const at = (s, min, how, pn) => { const L = s.L.len / 60, per = Math.min(s.L.n, Math.floor(min / L - 1e-9) + 1), c = cut(s, { per, left: Math.max(0, per * L - min) * 60, ...(pn ? { pn } : {}) }); if (how) HOW[how](c); return c; };
const Q = (part, cw, mn, lens, stat) => ({ stat, lens, part, ...(cw ? { cw, mn } : {}) });
const T = r => r.m.tonight || {}, said = (W, r) => words(W.S.sxPjStrip(r.m));

(async () => {
  // ---- 1. a stretch's goals
  { // 1a: Real sends no list of scorers at 0-0
    for (const scr of [0, 1]) for (const [part, cw, mn, min] of [['h1', 'f', 15, 20], ['h1', 'f', 15, 9], ['h1', 'm', 15, 40], ['h1', 'l', 15, 60], ['g', 'f', 10, 70], ['h2', 'f', 15, 75]]) {
      const W = await world(); W.at.soccer = at(game('soccer', []), min, 'none'); W.list('soccer'); if (scr) W.screen('soccer');
      for (const [lens, stat] of [['for', 'g'], ['against', 'g'], ['game', 'tot'], ['game', 'mar']]) { const key = W.S.sxStats('soccer', 't', lens, '').find(x => x.key === stat); if (!key) { ok(false, `1a no ${stat}`); continue; } const r = await W.open(selT('soccer', 0), Q(part, cw, mn, lens, key.key), 5); ok(T(r).v === 0, `1a ${part} ${cw} ${mn} at ${min}' ${lens} ${key.key}${scr ? ' on screen' : ''}: ${J(T(r).v)} ${said(W, r)}`); }
    }
  }
  { // 1b: a goal is counted by its own minute; the added time of the 1st half is the 1st half's
    const W = await world(), s = game('soccer', [[0, 12], [1, 31], [1, 44]]); W.at.soccer = at(s, 60); W.at.soccer.stats.metadata.scorers.goals.home[1].minutes = ["45+2' (Pen)"]; W.list('soccer');
    for (const [part, cw, mn, v] of [['h1', 'f', 15, 1], ['h1', 'm', 15, 0], ['h1', 'l', 15, 2], ['g', 'f', 30, 1]]) { const r = await W.open(selT('soccer', 0), Q(part, cw, mn, 'game', 'tot'), 5); ok(T(r).v === v, `1b ${part} ${cw} ${mn}: ${J(T(r))}`); }
  }
  { // 1c: the list lags behind the score. The page saw it still level at 16', so the goal isn't in the first 15; the side with none has none
    const W = await world(), s = game('soccer', [[1, 18]]), q = Q('h1', 'f', 15, 'game', 'tot'); W.at.soccer = at(s, 17, 'none'); W.list('soccer'); await W.open(selT('soccer', 0), q, 5); W.at.soccer = at(s, 21, 'empty'); W.list('soccer'); let r = await W.secs(45); ok(T(r).v === 0, `1c seen level at 17': ${J(T(r))}`);
    const V = await world(); V.at.soccer = at(s, 21, 'empty'); V.list('soccer'); r = await V.open(selT('soccer', 0), q, 5); ok(T(r).v === null && T(r).un === 1, `1c nothing says when: not known ${J(T(r))}`);
    r = await V.open(selT('soccer', 0), Q('h1', 'f', 15, 'for', 'g'), 5); ok(T(r).v === 0, `1c the away side has no goal at all: ${J(T(r))}`); r = await V.open(selT('soccer', 1), Q('h1', 'f', 15, 'for', 'g'), 5); ok(T(r).v === null, `1c the home side's isn't known: ${J(T(r))}`);
  }
  { // 1d: a goal of no known minute only matters where it could have fallen
    const W = await world(), s = game('soccer', [[1, 12], [1, 70]]), c = at(s, 80); c.stats.metadata.scorers.goals.home = [{ name: 'H', minutes: ["12'"] }]; W.at.soccer = c; W.list('soccer');
    let r = await W.open(selT('soccer', 0), Q('h1', 'f', 15, 'game', 'tot'), 5); ok(T(r).v === 1, `1d the half ended 0-1, so the other goal came after it: ${J(T(r))}`); r = await W.open(selT('soccer', 0), Q('h2', 'f', 30, 'game', 'tot'), 5); ok(T(r).v === null, `1d it may be in the 2nd half's first 30: ${J(T(r))}`); r = await W.open(selT('soccer', 0), Q('h2', '', 0, 'game', 'tot'), 5); ok(T(r).v === 1, `1d it is in the 2nd half: ${J(T(r))}`);
  }
  // 1e: every sport: 0-0, or level where the page saw it, with Real's marks of the score not there
  for (const [sp, part, mn, min] of [['nhl', 'p1', 10, 15], ['nfl', 'q1', 5, 11], ['nba', 'q1', 6, 9], ['ncaam', 'h1', 5, 12], ['wnba', 'q1', 5, 8], ['nhl', 'p2', 5, 30]]) { if (!LG[sp]) continue; const W = await world(); W.at[sp] = at(game(sp, []), min, 'noMarks'); W.list(sp); for (const st of ['tot', 'mar', 'win']) { const r = await W.open(selT(sp, 0), Q(part, 'f', mn, 'game', st), 5); ok(st === "win" ? [0, 0.5].includes(T(r).v) : T(r).v === 0, `1e ${sp} ${part} first ${mn} ${st}: ${J(T(r))}`); } }
  { const W = await world(), s = game('nhl', [[1, 4], [0, 14]]), q = Q('p1', 'f', 10, 'game', 'tot'); W.at.nhl = at(s, 6, 'noMarks'); W.list('nhl'); await W.open(selT('nhl', 0), q, 5); W.at.nhl = at(s, 11.5, 'noMarks'); W.list('nhl'); await W.secs(30); W.at.nhl = at(s, 16, 'noMarks'); W.list('nhl'); const r = await W.secs(30); ok(T(r).v === 1, `1e nhl, one seen before 10:00 and one after: ${J(T(r))}`); }
  { // 1f: a player with none has none in every part, with no play read for it
    for (const [sp, st, part, cw, mn, min] of [['soccer', 'g', 'h1', 'f', 15, 30], ['nhl', 'g', 'p1', 'f', 5, 12], ['nba', 'stl', 'q1', 'f', 6, 20]]) { const W = await world(), s = game(sp, []); W.at[sp] = at(s, min); W.list(sp); const L = W.at[sp].stats.playerBoxScores, lab = { g: 'goal', stl: 'stl' }[st], b = L.find(x => x.position !== 'G' && x.statValues.some(v => v.label === lab && v.value === '0') && x.statValues.some(v => v.label !== lab && +v.value > 0)), p = s.P.find(x => x.id === b.playerId), sel = selP(sp, p), k = W.S.sxStats(sp, 'p', null, p.pos).find(x => x.key === st);
      const r = await W.open(sel, Q(part, cw, mn, undefined, k.key), 5); ok(T(r).v === 0 && !W.calls.some(c => c.p.includes(`/games/${s.id}/`) && /\/feed/.test(c.p)), `1f ${sp} ${k.key}: ${J(T(r))} ${W.calls.map(c => c.p).filter(x => /feed/.test(x) && x.includes(s.id)).join(' ')}`); } }
  await require('./_script').done;
  console.log(`v246_live_periods: ${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(e); process.exit(1); });
