// 1.72.0 (the merge, stage 2) — a player's own opportunity (M1), the readout (R) and the box's rhythm (L2) joined to the rest. Each join with a
// check that fails without it (on a part's own build: RP_FILE=<copy>), the guards marked:
//   a. M1 × AP: a 2nd-half prop counts overtime by the same rule as every part (partOtCounts) — its chance in his minutes before the horn, his
//      share of it once there, priced as the mixture his whole game's lines are; a 4th quarter's and a 1st half's carry none
//   b. M1 × M3: a kicker's lines (read since M3) go by the clock, and the readout says so
//   c. M1 × M2: a rout is taken out of his line once — fewer minutes at the same rate, whatever the total's own late maths do —, card = tab
//   d. M1 → R: "Needs 20 in ~26m · 1.09× normal" steady through a routine rest; why his minutes are cut, in the title; none where nothing is needed
//   e. the gauge's card: a player's pace over his own minutes, and whose number "normal" is and what the time is, in words a phone can read
//   g. the blowout's words: never "minutes trimmed" where nothing was taken off him
//   k. an NFL tie at the end of its overtime, and college football's overtime without a clock
//   j. what reads a chance: the drift trigger, the stop point, a games list's leg, a combo's leg, the live-chance check
//   node tests/v1720mg2_unit.js   (made-up games in Real's shapes; no answer of Real's is kept here)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const NAMES = ['cur', 'view', 'settings', 'trackPick', 'projLive', 'plOpp', 'oppMem', 'liveBase', 'liveOf', 'trackHtml', 'nvOf', 'nvTip', 'popHtml', 'popAlt', 'pop', 'partSnapNote', 'partBoxes', 'blowNoteOf', 'blowHeadHtml', 'bglLend', 'sgpLegNow', 'tagBets', 'spWhole', 'SLIP_PTS', 'PROP_NAMES'];
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=`).test(SRC);
const X = load(NAMES.filter(has), { settings: { minConf: 60, learn: true, totalsHigh: true } }, { src: SRC });
for (const n of NAMES) if (!(n in X)) X[n] = n === 'oppMem' || n === 'partBoxes' ? new Map() : () => null; // (a copy without a piece: its checks wrong, never the file stopped)
const flat = h => String(h ?? '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// ---------- a basketball game in Real's shapes: Sam Star (HOM, a starter projected for 34 of 48) and whoever covers his rest; both sides' minutes add up to the clock's
const LG = { nba: [4, 12], wnba: [4, 10], ncaam: [2, 20], ncaaw: [4, 10] }, A = 1, H = 2, names = { a: ['AWY', 'Away'], h: ['HOM', 'Home'] };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const T0 = Date.parse('2026-12-19T00:00:00Z'), wall = e => T0 + e * 96e3;
function gm(sp, e, a, h, more = {}) {
  const [P, pm] = LG[sp], REG = P * pm; let per, left;
  if (e < REG) { per = Math.floor(e / pm + 1e-9) + 1; left = per * pm - e; } else if (!more.ot) { per = P; left = 0; } else { per = P + 1; left = 5 - (e - REG); }
  const s = Math.round(left * 60);
  return { id: 7000 + P * pm, sport: sp, season: 2027, status: 'inprogress', period: per, periodName: String(per), timeRemainingMinutes: Math.floor(s / 60), timeRemainingSeconds: s % 60, awayTeamScore: a, homeTeamScore: h, awayTeamId: A, homeTeamId: H, awayTeam: { key: 'AWY', name: 'Away' }, homeTeam: { key: 'HOM', name: 'Home' }, ...more };
}
function box(sp, e, me, o = {}) {
  const marks = sp === 'nba' || sp === 'wnba', rows = [];
  const add = (id, tid, first, last, mins, on, st, stats, off) => rows.push({ id: id * 7, sport: sp, playerId: id, teamId: tid, team: { key: tid === A ? 'AWY' : 'HOM' }, player: { id, firstName: first, lastName: last, displayName: `${first[0]}. ${last}` }, position: 'F', started: marks && st ? 1 : 0,
    ...(o.noMin ? {} : { minutes: Math.floor(mins), seconds: Math.round((mins % 1) * 60) }), onCourtAt: on ? new Date(wall(e)).toISOString() : new Date(wall(off ?? 0)).toISOString(), dateTime: '2026-12-19T00:00:00Z', gameStatus: 'inprogress', didNotPlay: false, statValues: sv(o.noMin ? (({ min, ...x }) => x)(stats) : stats) });
  add(11, H, 'Sam', 'Star', me.m, me.on, true, { min: Math.round(me.m), pts: me.pts ?? 0, reb: me.reb ?? 0, ast: me.ast ?? 0, '3fg': me.t3 ?? '0/0', fg: me.fg ?? '0/0', fts: me.ft ?? '0/0', pf: me.pf ?? 0, to: 0, stl: 0, blk: 0 }, me.off);
  const E = o.frozenAt ?? e;
  for (const id of [12, 13, 14, 15]) add(id, H, 'Mate', 'H' + id, E, true, true, { min: Math.round(E), pts: 9, reb: 2, ast: 1, pf: 1 });
  add(16, H, 'Bo', 'Bench', Math.max(0, E - me.m), !me.on, false, { min: Math.round(Math.max(0, E - me.m)), pts: 3, reb: 1, ast: 0, pf: 1 }, me.on ? e - 1 : null);
  for (const id of [21, 22, 23, 24, 25]) add(id, A, 'Opp', 'A' + id, E, true, true, { min: Math.round(E), pts: 9, reb: 2, ast: 1, pf: 1 });
  add(26, A, 'Al', 'Bench', 0, false, false, { min: 0, pts: 0, reb: 0, ast: 0, pf: 0 }, 0);
  return rows;
}
const put = (X, sp, g, b, more = {}) => Object.assign(X.cur, { game: g, sport: sp, key: `${sp}:${g.id}`, gameId: g.id, watch: { sport: sp, id: g.id }, livePeriods: null, liveBox: b, liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, preds: {}, data: null, finalBox: null, ...more });
const PTS = { player: 'Sam Star', team: 'HOM', market: 'Points', line: '22.5', pick: 'over', projection: 24, confidence: 62, range_low: 16, range_high: 32 };
const REB = { player: 'Sam Star', team: 'HOM', market: 'Rebounds', line: '7.5', pick: 'over', projection: 9, confidence: 75, range_low: 5, range_high: 13 };
let at0 = T0 - 3 * 3600e3;
const pre = (sp, props = [PTS, REB], o = {}) => { const u = (LG[sp][0] * LG[sp][1]) / 48; return { sport: sp, label: 'AWY @ HOM', kind: 'pre', at: ++at0, frac: 1, fracRaw: 1, names, live: null, pred: { projected_points: { away: 110, home: 114 }, team_picks: [], player_props: props.map(p => ({ ...p })), player_projections: [{ player: 'Sam Star', team: 'HOM', stats: [{ stat: 'MIN', value: 34 * u }, { stat: 'PTS', value: 24 }, { stat: 'REB', value: 9 }, { stat: 'AST', value: 5 }] }] }, ...o }; };
/** A halftime reading: he had `pts` and `reb` in m minutes; Claude has him adding 12 and 4.5 in his other 17 (of 48). */
const half = (sp, m, pts, reb, o = {}) => { const u = (LG[sp][0] * LG[sp][1]) / 48; return pre(sp, [{ ...PTS, at0: pts, projection: pts + 12, range_low: pts + 6, range_high: pts + 18 }, { ...REB, at0: reb, projection: reb + 4.5, range_low: reb + 2, range_high: reb + 7 }], { kind: 'half', frac: 0.5, fracRaw: 0.5, atHalf: true, live: { away: 55, home: 57, period: '2', pnum: LG[sp][0] / 2 },
  pred: { projected_points: { away: 110, home: 114 }, team_picks: [], player_props: [{ ...PTS, at0: pts, projection: pts + 12, range_low: pts + 6, range_high: pts + 18 }, { ...REB, at0: reb, projection: reb + 4.5, range_low: reb + 2, range_high: reb + 7 }], player_projections: [{ player: 'Sam Star', team: 'HOM', at: { min: Math.round(m), pts, reb, ast: 2, pf: o.pf0 ?? 1 }, stats: [{ stat: 'MIN', value: Math.round(m) + 17 * u }, { stat: 'PTS', value: pts + 12 }, { stat: 'REB', value: reb + 4.5 }, { stat: 'AST', value: 5 }] }] }, ...(o.rec || {}) }); };
/** One card priced: { on, p, st } at game minute e. */
const at = (X, sp, rec, i, e, me, o = {}) => { const g = gm(sp, e, o.a ?? Math.round(2.3 * e), o.h ?? Math.round(2.35 * e), o.g || {}), b = box(sp, e, me, o); put(X, sp, g, b, o.cur || {}); const t = typeof i === 'object' ? i : rec.pred.player_props[i], st = X.trackPick(t, true, rec, g, b, o.opts); return { on: st && st.nums ? +st.nums.have + +st.nums.more : null, p: st ? 100 * st.p : null, st, n: (st && st.nums) || {}, g, b }; };
const f1 = v => (v == null ? v : Math.round(v * 10) / 10);

const fresh = () => { X.oppMem.clear(); };
/** One card as it is drawn at minute e of 48 (scaled to the league's game): { st, h, line, v (its readout), tip, p, on }. */
const card = (sp, rec, i, e, me, o = {}) => {
  const u = (LG[sp][0] * LG[sp][1]) / 48, g = gm(sp, e * u, o.a ?? Math.round(2.3 * e * u), o.h ?? Math.round(2.35 * e * u), o.g || {}), b = box(sp, e * u, { ...me, m: me.m * u, off: me.off != null ? me.off * u : undefined }, o);
  put(X, sp, g, b, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', ...(o.cur || {}) });
  const t = rec.pred.player_props[i], st = X.liveOf(t, true, rec), h = st ? X.trackHtml(t, true, rec, st) : '', v = st && st.nums ? X.nvOf(st.nums, t, true, rec) : null;
  return { t, st, h, g, b, line: flat(h), v, tip: v ? X.nvTip(v) : '', p: st ? 100 * st.p : null, on: st && st.nums ? +st.nums.have + +st.nums.more : null, n: (st && st.nums) || {} };
};
const brkBox = (sp, n, E, me) => X.partSnapNote(gm(sp, E, 50, 50, { period: n, periodName: n === LG[sp][0] / 2 ? 'Halftime' : `End ${n}` }), box(sp, E, me), sp);

// ---------- a. a 2nd-half prop and overtime
{
  const H2 = { ...PTS, market: '2nd Half Points', line: '14.5', projection: 13, range_low: 8, range_high: 18 }, Q4 = { ...PTS, market: '4th Quarter Points', line: '7.5', projection: 7, range_low: 3, range_high: 11 }, H1 = { ...PTS, market: '1st Half Points', line: '12.5', projection: 12, range_low: 7, range_high: 17 }, WG = { ...PTS, line: '25.5' };
  for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw']) {
    const [P, pm] = LG[sp], REG = P * pm, u = REG / 48, r = pre(sp, [H2, WG, Q4, H1]), me = { m: 34, on: true, pts: 24 }, s1 = 1 / 60 / u, ot = { ot: 1, period: P + 1, periodName: 'OT' };
    fresh(); brkBox(sp, P / 2, REG / 2, { m: 17 * u, on: false, off: REG / 2, pts: 11 }); if (P === 4) brkBox(sp, 3, 36 * u, { m: 26 * u, on: true, pts: 18 });
    const lv = [100, 100], at4 = (i, e, m = me, g = {}, s = lv) => card(sp, r, i, e, m, { a: s[0], h: s[1], g });
    const a = at4(0, 48 - s1), b = at4(0, 48, me, { periodName: P === 4 ? 'End 4th' : 'End 2nd' }), c = at4(0, 48 + s1, me, ot);
    T(`a1 ${sp}: "2nd Half Points" 2 short, level at 0:01 — no step at the horn (within 15 points of "End" and of overtime's first second), his share of the overtime in it (a cliff before: 0%, then 75%)`, () => [a.p > 60 && Math.abs(a.p - b.p) <= 15 && Math.abs(b.p - c.p) <= 1.5, [a, b, c].map(x => f1(x.p))]);
    T(`a2 ${sp}: …in overtime he counts his share of it (0.9 of 5:00), not the clock: 4.5 minutes, the readout by his own`, () => [c.n.mlBy === 'min' && Math.abs(c.n.ml - 4.5) < 0.05 && c.n.mw === 'ot' && b.n.mlBy === 'min' && c.v && c.v.by === 'min' && /h(?:is|er) share of the overtime/.test(c.tip), [c.n.ml, c.n.mlBy, c.n.mw, c.tip]]);
    T(`a3 ${sp}: …the minutes his whole game's line has left are the 2nd half's, before the horn and after it`, () => { const q = [[47, { m: 33, on: true, pts: 24 }, {}], [48 - s1, me, {}], [48 + s1, me, ot]].map(([e, m, g]) => [at4(0, e, m, g).n.ml, at4(1, e, m, g).n.ml]); return [q.every(([x, y]) => x > 0 && Math.abs(x - y) <= 0.35), q]; });
    if (P === 4) T(`a4 ${sp}: (guard) a 4th quarter's prop stops at regulation: nothing of an overtime at 0:01, settled at the horn`, () => { const x = at4(2, 48 - s1), y = at4(2, 48, me, { periodName: 'End 4th' }), z = at4(2, 48 + s1, me, ot); return [x.st && !x.st.done && x.n.more < 0.1 && x.p <= 1.1 && [y, z].every(q => q.st && q.st.done === 'lost'), [x.p, x.n.more, y.st && y.st.done, z.st && z.st.done]]; });
    T(`a5 ${sp}: (guard) a 1st half's has no overtime in it: 0:01 before the half is its end`, () => { fresh(); const x = card(sp, r, 3, 24 - s1, { m: 17, on: true, pts: 11 }, { a: 50, h: 50 }); return [x.st && x.n.more < 0.1, [x.n.more, x.p]]; });
    T(`a6 ${sp}: (guard) no overtime likely (14 back): the 2nd half's line is his minutes left alone`, () => { fresh(); const x = card(sp, r, 0, 47, { m: 33, on: true, pts: 24 }, { a: 90, h: 104 }); return [x.st && x.n.ml > 0 && x.n.ml <= 1.05 * u + 0.05, [x.n.ml, x.p]]; });
  }
}

// ---------- b. a kicker's lines
T('b1 "Field Goals Made" of a kicker (Real writes it under fg%): counted, by the clock — he has no minutes —, and the readout says so', () => {
  const t = { player: 'Jon Foot', team: 'AAA', market: 'Field Goals Made', line: '1.5', pick: 'over', projection: 1.8, confidence: 62, range_low: 0, range_high: 3 }, g = { id: 9801, sport: 'nfl', season: 2026, status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 15, timeRemainingSeconds: 0, awayTeamScore: 10, homeTeamScore: 13, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'AAA' }, homeTeam: { key: 'BBB' } };
  const r = { sport: 'nfl', at: 1, kind: 'pre', names: { a: ['AAA', 'Aces'], h: ['BBB', 'Bees'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 24, home: 21 }, team_picks: [], player_props: [t], player_projections: [{ player: 'Jon Foot', team: 'AAA', stats: [{ stat: 'FG', value: 1.8 }] }] } };
  const row = (id, f, l, tid, o) => ({ playerId: id, teamId: tid, player: { id, firstName: f, lastName: l }, position: 'K', didNotPlay: false, statValues: sv(o) }), b = [row(3, 'Jon', 'Foot', 1, { 'fg%': '1/1', 'xp%': '1/1', lng: 41, pts: 4 }), row(9, 'Max', 'Boot', 2, { 'fg%': '2/2', 'xp%': '1/1', lng: 38, pts: 7 }), ...[21, 22, 23, 24].map(i => row(i, 'R' + i, 'Back' + i, i % 2 + 1, { car: 6, ruyds: 25 }))];
  put(X, 'nfl', g, b, { data: r, preds: { pre: r, live: null, half: null, live2: null }, phase: 'done' });
  const st = X.liveOf(t, true, r), n = st && st.nums, v = n && X.nvOf(n, t, true, r), line = flat(st ? X.trackHtml(t, true, r, st) : '');
  // (its review: C-17 — 1.11× beside an Over at 59 % would argue with it, so the card has the count without the ratio; A-14 — "by the clock" on the card)
  return [n && n.have === 1 && n.mlBy === 'clock' && Math.abs(n.more - 0.9) < 0.05 && v && v.by === 'clock' && Math.abs(v.x - 10 / 9) < 0.005 && / · Needs 1(?: [A-Z]+)? in 30m by the clock · on track for /.test(line) && /no minutes of his to go by/.test(X.nvTip(v)), [n && [n.have, n.more, n.mlBy], line]];
});

// ---------- c. a rout is taken out of his line once
for (const sp of ['nba', 'ncaam']) T(`c1 ${sp}: 30 up from 34:00 on: his line loses minutes, never rate — "more" over his minutes left is the level game's to 1% —, and the tab's cell is the card's`, () => {
  const r = pre(sp), out = [];
  for (const [e, m, on] of [[34, 26, true], [38, 27, false], [42, 29, true]]) { const q = [[96, 98], [70, 100]].map(([a, h]) => { fresh(); const x = card(sp, r, 0, e, { m, on, off: on ? undefined : 34, pts: 17 }, { a, h }), pl = r.pred.player_projections[0], c = X.projLive(r)?.pl(pl, 'PTS', pl.stats[1]); return { rate: x.n.more / x.n.ml, ml: x.n.ml, on: x.on, tab: c ? +c.have + +c.more : null }; }); out.push(q); }
  return [out.every(([a, b]) => Math.abs(a.rate / b.rate - 1) < 0.01 && b.ml <= a.ml + 1e-6 && [a, b].every(z => Math.abs(z.on - z.tab) < 0.02)) && out[1][1].ml < 0.7 * out[1][0].ml, out.map(q => q.map(z => [f1(z.ml), +z.rate.toFixed(3), f1(z.on), z.tab && f1(z.tab)]))];
});

// ---------- d. the readout by his own minutes
{
  const r = pre('nba', [{ ...PTS, line: '24.5' }, REB]);
  T('d1 a starter sitting his routine 6 minutes (8:00 to 14:00): "Needs 20 in ~26m" stands still, its figure within 0.05 of the last minute he played (by the game clock 1.00× became 1.18×)', () => { fresh(); const x = [[8, 8, true], [10, 8, false], [12, 8, false], [14, 8, false], [14.5, 8.5, true]].map(([e, m, on]) => card('nba', r, 0, e, { m, on, off: 8, pts: 5 })); const re = /Needs 20 in ~2[67]m · 1\.\d\d× normal/, f = x.map(c => (c.v ? c.v.x : NaN)); return [x.every(c => re.test(c.line) && c.v.by === 'min') && Math.max(...f) - Math.min(...f) <= 0.05, x.map(c => (re.exec(c.line) || [c.line])[0])]; });
  const why = (e, me, o = {}) => { fresh(); return card('nba', r, 0, e, me, o); };
  T('d2 the title says why his minutes are cut: foul trouble, sat past a routine rest, the blowout, likely done', () => { const a = why(20, { m: 9, on: false, off: 9, pts: 6, pf: 4 }), b = why(30, { m: 9, on: false, off: 9, pts: 6 }), c = why(36, { m: 26, on: false, off: 30, pts: 16 }, { a: 70, h: 104 }), z = why(43, { m: 27, on: false, off: 35, pts: 17 }, { a: 80, h: 112 }); return [/cut for foul trouble/.test(a.tip) && /he has sat past a routine rest/.test(b.tip) && /cut for the blowout/.test(c.tip) && (z.v ? /likely done/.test(z.tip) : true) && z.n.mw === 'sat', [a, b, c, z].map(x => [x.n.mw, x.tip])]; });
  // (d3 and g1 moved with the review's C-3: at a break in a rout, and before the 4th quarter of one, his price is the measured mix of the
  //  starters who come back out and those who don't — the 4th at 0.26 of their own rate past 30 —, so a cut IS made 34 up at 2:00 of the 3rd
  //  and 30 up at the 2nd half's tip, and the card says so; before, both said nothing and his number fell by 36 points once he sat)
  T('d3 …and says nothing of a cut where none was made: a routine rest, a plain night, 14 up while he plays on; 34 up with the 4th to come it says the blowout, about 4 minutes left', () => { const a = why(12, { m: 8, on: false, off: 8, pts: 5 }), b = why(30, { m: 22, on: true, pts: 15 }), c = why(34, { m: 26, on: true, pts: 16 }, { a: 86, h: 100 }), z = why(34, { m: 26, on: true, pts: 16 }, { a: 66, h: 100 }); return [[a, b, c].every(x => x.v && x.v.by === 'min' && !/cut/.test(x.tip) && !/trimmed|starters sit/.test(x.line)) && z.n.mw === 'blow' && /cut for the blowout/.test(z.tip) && z.n.ml > 3 && z.n.ml < 5.5, [a, b, c, z].map(x => [x.n.mw, x.line])]; });
  T('d4 no minutes of his in Real\'s box: the clock, said on the card ("in 28m by the clock", no "~" — its review, A-14)', () => { const a = why(20, { m: 9, on: true, pts: 6 }, { noMin: true }); return [a.v && a.v.by === 'clock' && / in 28m by the clock · /.test(a.line) && /no minutes of his to go by/.test(a.tip), a.line]; });
  T('d4b …in women\'s games "no minutes of hers", "a minute of hers"', () => { fresh(); const q = pre('wnba', [{ ...PTS, line: '24.5' }]), a = card('wnba', q, 0, 20, { m: 9, on: true, pts: 6 }, { noMin: true }); return [/no minutes of hers to go by/.test(a.tip), a.tip]; });
  T('d5 settled, fouled out, ruled out, regulation over: no readout; and never an odd one over a whole game — "Infinity×", "NaN×", "~0m"', () => {
    const won = why(40, { m: 30, on: true, pts: 26 }), out = why(40, { m: 27, on: false, off: 39, pts: 16, pf: 6 }), inj = why(30, { m: 12, on: false, off: 14, pts: 6 }, { cur: { liveInjuries: [{ playerId: 11, teamId: H, player: { id: 11, firstName: 'Sam', lastName: 'Star' }, status: 'Out', boxScoreLabel: 'out' }] } }), end = why(48, { m: 34, on: true, pts: 20 }, { a: 100, h: 104, g: { periodName: 'End 4th' } });
    const bad = []; let n = 0; for (let e = 1; e < 48; e += 0.5) for (const share of [0.15, 0.7, 1]) for (const lead of [0, 25]) { const x = why(e, { m: e * share, on: share > 0.5, off: e * share, pts: Math.round(e * share * 0.6) }, { a: Math.round(2 * e), h: Math.round(2 * e) + (e > 20 ? lead : 0) }); n++; if (/Infinity|NaN|undefined|~0m| 0\.00×/.test(x.line) || (x.v && !(x.v.x > 0 && x.v.left > 0))) bad.push([e, share, lead, x.line]); }
    return [[won, out, inj, end].every(x => !/normal/.test(x.line)) && out.st.done && won.st.done === 'won' && n > 500 && !bad.length, [[won, out, inj, end].map(x => x.line), bad.slice(0, 3)]]; });
  T('d6 a prop with no projection: priced from its confidence, "(est.)" on the card', () => { fresh(); const q = pre('nba', [{ player: 'Sam Star', team: 'HOM', market: 'Rebounds', line: '7.5', pick: 'over', confidence: 75 }]), c = card('nba', q, 0, 8, { m: 8, on: true, pts: 5, reb: 2 }); return [c.n.rc === 1 && c.n.mlBy === 'min' && / in ~2\dm · /.test(c.line) && /\(est\.\)/.test(c.line), [c.n.rc, c.line]]; });
}

// ---------- e. the gauge's card
{
  const unesc = s => String(s).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const gauge = c => { const m = /<span class="lg"([^>]*)>/.exec(c.h), d = {}; if (m) for (const [, k, v] of m[1].matchAll(/data-([a-z]+)="([^"]*)"/g)) d[k] = unesc(v); return { dataset: d, closest: () => null, getBoundingClientRect: () => ({ left: 0, width: 240 }) }; };
  const pop = (c, secs, alt = null) => { const g = gauge(c), k = { x: { proj: c.on, left: secs, rest: c.n.more }, band: [15, 30] }; return flat(X.popHtml(g, k, alt).replace(/<\/span><span>/g, ' ').replace(/<\/div>/g, ' | ')); };
  const r = pre('nba', [{ ...PTS, line: '24.5' }, REB]);
  T('e1 a player\'s: his pace over his own minutes ("needs 0.77 a minute of his"), and a row saying whose number normal is and what the time is — "Normal 0.71 a minute, the pre-game reading\'s · ~22m: his expected minutes left" (its review, C-8: "going at 0.71" stood beside it, the same number under two names; tonight\'s own rate is "so far")', () => { fresh(); const c = card('nba', r, 0, 18, { m: 12, on: true, pts: 8 }), t = pop(c, 1800); return [/Pace needs 0\.7\d a minute of his · so far 0\.67 \|/.test(t) && /Normal 0\.71 a minute, the pre-game reading's · ~22m: his expected minutes left \|/.test(t), t]; });
  T('e2 …the alt line under the finger the same, by its own need', () => { fresh(); const c = card('nba', r, 0, 18, { m: 12, on: true, pts: 8 }), t = pop(c, 1800, { v: 29.5, own: false }); return [/Pace needs 1\.00 a minute of his/.test(t) && /Normal 0\.71 a minute, the pre-game reading's · ~22m/.test(t), t]; });
  T('e3 …cut minutes say why, as the title does', () => { fresh(); const c = card('nba', r, 0, 20, { m: 9, on: false, off: 9, pts: 6, pf: 4 }), t = pop(c, 1680); return [/his expected minutes left \(cut for foul trouble\)/.test(t), t]; });
  T('e4 no minutes of his: the clock\'s pace as before, and the row says there are none', () => { fresh(); const c = card('nba', r, 0, 20, { m: 9, on: true, pts: 6 }, { noMin: true }), t = pop(c, 1680); return [/Pace needs 0\.68 a minute(?: · expected 0\.\d\d)? \|/.test(t) && !/of his ·/.test(t) && /Normal 0\.50 a minute, the pre-game reading's · 28m: the time left on the game clock — no minutes of his to go by/.test(t), t]; });
  T('e5 a line with no readout (a total already past): no Normal row', () => { fresh(); const c = card('nba', r, 0, 18, { m: 12, on: true, pts: 8 }), g = gauge(c); delete g.dataset.nv; const t = flat(X.popHtml(g, { x: { proj: c.on, left: 1800, rest: c.n.more }, band: [15, 30] })); return [!/Normal/.test(t) && /needs [\d.]+ a minute · expected [\d.]+/.test(t), t]; });
}

// ---------- g. the blowout's words
T('g1 at the 2nd half\'s tip 14 up nothing is taken off him — no "minutes trimmed", no "starters sit", no cut in the title; 30 up his minutes are "trimmed" (the measured mix, the 4th to come) — never "the starters sit" while he is out there', () => { const at = M => { fresh(); return card('nba', pre('nba'), 0, 24.2, { m: 17, on: true, pts: 12 }, { a: 42, h: 42 + M }); }, c = at(14), z = at(30); return [c.v && !/trimmed|starters sit/.test(c.line + c.st.txt) && !/cut/.test(c.tip) && c.n.mw === undefined && /his minutes trimmed/.test(z.st.txt) && !/starters sit/.test(z.line + z.st.txt) && z.n.mw === 'blow', [c, z].map(x => [x.line, x.st.txt, x.n.mw])]; });
T('g2 the LIVE line\'s note where the floor isn\'t known says what a coach does ("may rest early"), never "minutes likely trimmed"', () => { const r = pre('nba'), seen = new Set(); for (let e = 24; e < 48; e += 1) for (let M = 10; M < 40; M += 1) { const g = gm('nba', e, 70, 70 + M); put(X, 'nba', g, [], { liveBox: null, data: r }); const m = /starters ([a-z ]+)</.exec(X.blowHeadHtml(g, r)); if (m) seen.add(m[1].trim()); } return [seen.has('may rest early') && seen.has('likely sit') && seen.size === 2, [...seen]]; });

// ---------- j. what reads a chance (the weights as shipped)
T('j1 the drift trigger: a routine rest alone takes at most 6 points off a shown line (SLIP_PTS is 20), four leagues, a rest in each half', () => { const out = []; for (const sp of Object.keys(LG)) { fresh(); const r = pre(sp), p = (e, m, on, off, pts) => card(sp, r, 0, e, { m, on, off, pts }).p; const a = p(8, 8, true, undefined, 6), b = p(14, 8, false, 8, 6); p(22, 15, true, undefined, 11); const c = p(30, 23, true, undefined, 16), d = p(36, 23, false, 30, 16); out.push([sp, ...[a, b, c, d].map(f1)]); } return [X.SLIP_PTS === 20 && out.every(([, a, b, c, d]) => a - b <= 6 && c - d <= 6), out]; });
T('j2 a games list\'s leg and a combo\'s leg (the game lent, as of its read) are the card\'s chance and "on track for"', () => { fresh(); const r = pre('nba'); X.tagBets(r.pred, names, 'nba'); const c = card('nba', r, 0, 38, { m: 27, on: false, off: 34, pts: 17 }, { a: 84, h: 96 }), S0 = { playerBoxScores: c.b, gameBoxScore: { periods: null, teamBoxScores: [] }, stats: { injuries: [] } }; put(X, 'nba', gm('nba', 1, 0, 0, { id: 1 }), [], {}); const w = X.bglLend(`nba:${c.g.id}`, c.g, S0, { pre: r }, r, () => X.liveOf(r.pred.player_props[0], true, r)), n = X.bglLend(`nba:${c.g.id}`, c.g, S0, { pre: r }, r, () => X.liveOf(r.pred.player_props[0], true, r, { noPn: 1 })); return [w && n && Math.abs(100 * w.p - c.p) < 0.6 && Math.abs(100 * n.p - c.p) < 0.6 && Math.abs(+w.nums.have + +w.nums.more - c.on) < 0.15, [c.p, w && 100 * w.p, n && 100 * n.p]]; });
T('j3 a ★ line\'s stop point: worked out from the same prices, its counts rising as the time runs down', () => { fresh(); const t = { ...PTS, pick: 'under', line: '27.5' }, r = pre('nba', [t]); X.tagBets(r.pred, names, 'nba'); card('nba', r, 0, 30, { m: 22, on: true, pts: 14 }); const s = flat(X.spWhole(r.pred.player_props[0], true, r)), n = [...s.matchAll(/(\d+)\+ (?:points )?with (\d+):00/g)].map(m => [+m[1], +m[2]]); return [/Stop point/.test(s) && n.length >= 2 && n.slice(0, 3).every((x, i, q) => !i || x[1] < q[i - 1][1] || x[0] >= q[i - 1][0]) && n.every(x => x[0] > 14 && x[0] <= 28), s]; });

// ---------- k. two overtimes the clock says nothing about (left by the review of the totals, B)
{
  const PK = (market, pick, team = 'game') => ({ market, pick, team, counts: 'score', confidence: 62, reason: 'r', against: 'a' });
  const MK = [PK('Moneyline', 'HOM', 'HOM'), PK('Spread', 'HOM -3.5', 'HOM'), PK('Spread', 'AWY +3.5', 'AWY'), PK('Total Points', 'Over 57.5'), PK('Total Points', 'Under 57.5'), PK('2nd Half Total', 'Over 30.5'), PK('Moneyline 3-Way', 'Draw'), PK('Home Team Total', 'Over 27.5', 'HOM')];
  const row = (q, l, v) => ({ sequence: q, label: l, awayTeamScore: v, homeTeamScore: v }), ft = (sp, o) => {
    const g = { id: 8800, sport: sp, season: 2026, seasonType: 'regularseason', status: 'inprogress', isClosed: false, period: 5, periodName: 'End OT', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 27, homeTeamScore: 27, awayTeamId: A, homeTeamId: H, awayTeam: { key: 'AWY', name: 'Away' }, homeTeam: { key: 'HOM', name: 'Home' }, ...o };
    const r = { sport: sp, label: 'AWY @ HOM', kind: 'pre', at: T0 - 3 * 3600e3, frac: 1, fracRaw: 1, names, live: null, pred: { projected_points: { away: 24, home: 26 }, team_picks: MK.map(t => ({ ...t })), player_props: [], player_projections: [] } };
    Object.assign(X.cur, { game: g, sport: sp, key: `${sp}:8800`, gameId: 8800, watch: { sport: sp, id: 8800 }, livePeriods: [row(1, '1st', 7), row(2, '2nd', 7), row(3, '3rd', 3), row(4, '4th', 7), row(5, 'OT', 3)], liveBox: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, preds: { pre: r }, data: r, finalBox: null });
    return r.pred.team_picks.map(t => X.trackPick(t, false, r, g, []));
  }, st = L => L.map(x => (x ? x.done || Math.round(1000 * x.p) / 10 : null));
  T('k1 an NFL game level when its one overtime ends is over: every line as at Real\'s final — a push, the draw won, the total settled —, none priced on another overtime (27-27: Over 57.5 was 61%)', () => { const a = st(ft('nfl', {})), b = st(ft('nfl', { status: 'closed', isClosed: true, periodName: 'Final' })); return [a.every(x => typeof x === 'string') && JSON.stringify(a) === JSON.stringify(b), [a, b]]; });
  T('k2 …the play-offs play on; level at the end of the 4th is an overtime to come (guard)', () => { const L = [ft('nfl', { seasonType: 'postseason' }), ft('nfl', { period: 4, periodName: 'End 4th' })].map(st); return [L.every(l => l.slice(0, 5).every(x => typeof x === 'number')), L]; });
  T('k3 college football\'s overtime has no clock: a tile\'s and a card\'s time left says so ("7:30 left" before), level or a side ahead; the line\'s own words too (moved with the second round, D2-6: they said "~15 min left")', () => { const L = [ft('ncaaf', { periodName: 'OT' }), ft('ncaaf', { periodName: 'OT', homeTeamScore: 30 })].map(l => l.filter(x => x && !x.done)); return [L.every(l => l.length >= 3 && l.every(x => x.nums && x.nums.secs == null && x.nums.ticks === false && x.nums.leftTxt === 'overtime, no clock' && / with no clock/.test(x.txt) && !/ left/.test(x.txt))), L.map(l => l.map(x => [x.nums?.secs, x.nums?.leftTxt, x.txt]))[1].slice(0, 2)]; });
  T('k4 …an NFL overtime\'s clock still shows (guard)', () => { const l = ft('nfl', { periodName: 'OT', timeRemainingMinutes: 6 }).filter(x => x && !x.done); return [l.length > 3 && l.every(x => x.nums.secs === 360), l.map(x => x.nums.secs)]; });
}
done();
