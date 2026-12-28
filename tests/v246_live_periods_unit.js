// The owner's feedback of Dec 27 2026, the live numbers of a period: a stretch with no goal in it says 0 and not "isn't known", a side's counts
// (corners, shots on target…) have a live projection in a part too, and the page says how much of the part picked is left.
// RP_FILE=<another copy of the script> runs it against that one.
'use strict';
const LS = require('./_script'), load0 = LS.load; LS.load = (names, ...a) => load0([...new Set([...names, 'tickLiveNow', 'clockNow', 'noteObs'])], ...a);
const { LG, G, sim, cut, world, words, selT, selP, clock } = require('./_live_sum_world');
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
  // ---- 2. a side's counts in a part (the parts themselves come with the past games' own numbers: here they are switched on by hand)
  const PRT = { soccer: ['h1', 'h2', 'g'], nba: ['q1', 'q2', 'q3', 'h1', 'h2', 'g'], nhl: ['p1', 'p2', 'p3', 'g'], nfl: ['q1', 'q2', 'h1', 'h2', 'g'] }, on = (W, sp) => { for (const l of ['for', 'against', 'game']) for (const x of W.S.sxStats(sp, 't', l, '')) if (x.src === 'box') x.parts = PRT[sp]; };
  const est = (W, r) => { const A = r.m.A; return A ? A.v ?? A.proj : null; };
  for (const [sp, k, lab, per, halves, begun] of [['soccer', 'sot', 'sot', 2, ['h1', 'h2'], 'h2'], ['nhl', 'sog', 'sog', 2, ['p1', 'p2', 'p3'], 'p2'], ['nba', 'reb', 'reb', 3, ['h1', 'h2'], 'h2'], ['nfl', 'yds', 'ruyds reyds', 2, ['h1', 'h2'], 'h1']]) for (const scr of [0, 1]) {
    const W = await world(), s = sim(sp, { seed: 2 }), c = (W.at[sp] = cut(s, { per, left: s.L.len * 0.4 })), mine = t => q0 => lab.split(' ').reduce((a, l) => a + s.P.filter(p => p.tid === t).reduce((b, p) => b + (c.nOf(p.id, q0)[l] || 0), 0), 0); W.list(sp); if (scr) W.screen(sp); on(W, sp); let sum = 0;
    const in_ = { h1: x => (s.L.n === 4 ? x <= 2 : x === 1), h2: x => (s.L.n === 4 ? x > 2 : x === 2), p1: x => x === 1, p2: x => x === 2, p3: x => x === 3 };
    for (const p of halves) { const r = await W.open(selT(sp, 0), Q(p, '', 0, 'for', k), 7), t = T(r), v = mine(s.A)(in_[p]), y = (r.m.A || {}).k === 'no' ? null : (r.m.A || {}).proj; ok(t.s === 'next' ? t.v === null : t.v === v, `2a ${sp} ${k} ${p}${scr ? ' on screen' : ''}: ${J(t.v)} for ${v}`); if (t.s !== 'done') { ok(!/No projection|No number/.test(said(W, r)) && /estimate/.test(said(W, r)), `2a ${sp} ${p}: ${said(W, r)}`); sum += W.S.sxEst(selT(sp, 0), Q(p, '', 0, 'for', k)).v; } else sum += t.v; void y; }
    const w = W.S.sxEst(selT(sp, 0), Q('full', '', 0, 'for', k)).v; ok(Math.abs(sum - w) < 0.06, `2b ${sp} ${k}: the parts come to ${sum}, the game to ${w}`);
    const F = W.calls.filter(x => x.p.startsWith(`/games/${s.id}/`) && /\/feed/.test(x.p)).length; ok(F <= 1, `2c ${sp}: ${F} reads of the game's plays`); void begun;
  }
  { // 2d: corners are in no play of Real's: the 2nd half's are what the box has more than at the break, where the page was open then
    const W = await world(), s = sim('soccer', { seed: 2 }), S = selT('soccer', 0); W.at.soccer = cut(s, { per: 1, left: 0, pn: 'Halftime' }); W.list('soccer'); on(W, 'soccer'); let r = await W.open(S, Q('h1', '', 0, 'for', 'cor'), 30); const h = T(r).v; ok(h === +W.at.soccer.stats.gameBoxScore.teamBoxScores[0].statValues.find(x => x.label === 'cor').value, `2d at the break: ${J(T(r))}`);
    W.at.soccer = cut(s, { per: 2, left: 300 }); W.list('soccer'); r = await W.open(S, Q('h2', '', 0, 'for', 'cor'), 30); const all = +W.at.soccer.stats.gameBoxScore.teamBoxScores[0].statValues.find(x => x.label === 'cor').value; ok(T(r).v === all - h && all > h, `2d the 2nd half's: ${J(T(r))} of ${all} and ${h}`); ok(!W.calls.some(x => x.p.startsWith(`/games/${s.id}/`) && /\/feed/.test(x.p)), '2d no play is read for corners');
    const V = await world(); V.at.soccer = W.at.soccer; V.list('soccer'); on(V, 'soccer'); r = await V.open(S, Q('h2', '', 0, 'for', 'cor'), 20); ok(T(r).v === null && /isn't known/.test(said(V, r)), `2d not open at the break: ${said(V, r)}`); for (const [l, k] of [['for', 'cor'], ['against', 'cor'], ['game', 'tcor'], ['for', 'sot'], ['for', 'crd'], ['for', 'tkl'], ['game', 'tsh']]) { r = await V.open(S, Q('full', '', 0, l, k), 7); ok(/on track now/.test(said(V, r)), `2e the whole game's ${l} ${k}: ${said(V, r)}`); } }
  { // 2f: a stretch long over is counted by its own plays alone
    const W = await world(), s = sim('soccer', { seed: 2 }), c = (W.at.soccer = cut(s, { per: 2, left: 300 })); W.list('soccer'); on(W, 'soccer'); const r = await W.open(selT('soccer', 0), Q('g', 'f', 15, 'for', 'sh'), 7), n0 = s.P.filter(p => p.tid === s.A).reduce((a, p) => a + (c.nOf(p.id, (_, e) => e.x * 90 <= 15).chance || 0), 0); ok(T(r).v === n0, `2f shots in the first 15': ${J(T(r).v)} for ${n0}`); }
  // ---- 3. how much of the part picked is left
  const left = r => ((r.h.match(/<div class="sxtl".*?<\/div>/) || [''])[0]).replace(/<[^>]+>/g, '').replace(/&#39;|&#x27;/g, "'").replace(/\u00a0/g, ' ');
  for (const [sp, per, mm, pn, want] of [
    ['soccer', 1, 36, '', { h1: '1st half: 36 min left', h2: "2nd half: hasn't started", 'h1 f 15': "First 15' of 1H: 6 min left", 'h1 l 15': "Last 15' of 1H: starts at 30'", 'g f 15': "First 15' of the game: 6 min left" }], ['soccer', 1, 0, 'Halftime', { h1: '1st half: over', h2: '2nd half: starts after the break', 'h1 f 15': "First 15' of 1H: over" }],
    ['soccer', 2, 0, '', { h2: '2nd half: added time', 'h2 f 15': "First 15' of 2H: over", 'g f 15': "First 15' of the game: over" }], ['nba', 1, 4.2, '', { q1: '1st quarter: 4:12 left', h1: '1st half: 16:12 left', q2: "2nd quarter: hasn't started", 'q1 l 6': 'Last 6m of 1Q: 4:12 left', 'q1 f 6': 'First 6m of 1Q: over' }],
    ['nba', 1, 0, 'End 1st', { q1: '1st quarter: over', q2: '2nd quarter: starts after the break', h1: '1st half: at the break' }], ['nhl', 2, 10, '', { p2: '2nd period: 10:00 left', p3: "3rd period: hasn't started", p1: '1st period: over' }], ['nfl', 4, 1.5, '', { q4: '4th quarter: 1:30 left', h2: '2nd half: 1:30 left', h1: '1st half: over' }]]) {
    const W = await world(), s = sim(sp, { seed: 1 }); W.at[sp] = cut(s, { per, left: mm * 60, ...(pn ? { pn } : {}) }); W.list(sp);
    for (const k in want) { const [part, cw, mn] = k.split(' '), r = await W.open(selT(sp, 0), Q(part, cw, +mn, 'for', W.S.sxStats(sp, 't', 'for', '').find(x => x.src === 'sc').key), 5); ok(left(r) === want[k], `3a ${sp} ${per} ${mm} ${k}: "${left(r)}" for "${want[k]}"`); }
    const r = await W.open(selT(sp, 0), { stat: null }, 3); ok(!left(r), `3b ${sp}: nothing on the whole game's page`);
  }
  { // 3c: before its game and after it, nothing; and no read of Real is made for it
    const W = await world(), s = sim('nba', { seed: 1 }); W.at.nba = cut(s, { per: 4, left: 0, fin: 1 }); W.list('nba'); const r = await W.open(selT('nba', 0), Q('q1', '', 0, 'for', 'pts'), 5); ok(!left(r), `3c over: ${left(r)}`); }
  { // 3d: with the game on screen it runs with the panel's own clock, a stretch's end counted off it
    const W = await world(), s = sim('nba', { seed: 1 }); W.at.nba = cut(s, { per: 1, left: 500 }); W.list('nba'); W.screen('nba'); const r = await W.open(selT('nba', 0), Q('q1', 'f', 6, 'for', 'pts'), 3), x = (r.h.match(/class="sxnc" data-x="(-?\d+)">([^<]*)</) || []); ok(x[1] === '-360' && x[2] === '2:20 left', `3d drawn: ${x.slice(1)}`);
    if (!W.S.tickLiveNow) ok(false, '3d no ticker'); else { const el = { dataset: { x: '-360' }, textContent: '', classList: { contains: () => false, toggle() {} }, setAttribute() {}, removeAttribute() {}, getAttribute: () => null }, body = { innerHTML: '', scrollTop: 0, style: {}, querySelector: () => null, querySelectorAll: q => (/sxnc/.test(q) ? [el] : []) }; W.S.setUi({ head: { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] }, body }); W.S.noteObs(W.S.cur.game, clock.now, 'read'); W.S.tickLiveNow(true); const c = W.S.clockNow(); const say = v => `${Math.floor((v - 360) / 60)}:${String(Math.floor((v - 360) % 60)).padStart(2, '0')} left`; ok(c && el.textContent === say(c.left), `3d run: "${el.textContent}" at ${J(c && c.left)}`); } }
  await require('./_script').done;
  console.log(`v246_live_periods: ${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log(e); process.exit(1); });
