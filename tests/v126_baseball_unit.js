// 1.26 — Grok's baseball readings (Batch 5), MLB and college, each with its numbers worked out by hand:
//  the college starter (Real's college box marks him only `started: 1`, anywhere in the list — the bullpen leaves him out), PITCHING
//  STAFF & PARK's STARTER LEASH (pitches an inning and a batter, the usual exit and its P25–P75, 6+ inning starts, the outs and batters to
//  expect, a tight leash after a short start or a long gap, strikeouts at his own rate, live: the outs still to come; college: by weekend
//  and midweek) and BULLPEN AVAILABILITY (likely out / limited from the last four days' pitches, a doubleheader one day, the rested arms,
//  the pen's ERA weighted by innings, whole against available), STRIKEOUT MATCHUP (log5 of his shrunk strikeout rate and the nine he faces
//  by his hand, slot weights from the batters his leash gives him, the whiff check, live), WEEKEND VS MIDWEEK (college day tags: a series'
//  Thursday opener and Monday finale are weekend games, a postseason game is left out; runs and starters by kind; tonight's kind) and the
//  VELOCITY TREND (his primary fastball by outing from the saved summaries' mix; tonight's per-inning speed `iv` from pbpExtras).
// The boxes, logs and summaries are made up but shaped like Real's (MLB pitcher rows: detail / position 'SP' with started 0, relievers
// 'P'; college: every pitcher 'P', the starter started 1; ip "5.2", p-st "86-58", h, bb, k, er, era, a decision label "L (0-1)(BS, 1)";
// batters' slot in `detail`; season-feed rows carry Real's lines, which are never read). Plain Node; the real script through _script.js.
const { load, check, done } = require('./_script');
const S = load(['brief', 'playReadings', 'pbpSummary', 'outsOf', 'isStartRow', 'gameStarter', 'pitcherStarts', 'leashOf', 'likelyStarters', 'log5', 'slotWeights', 'dayTag', 'fbType', 'MLB_K', 'READING_SYSTEM', 'fixCover', 'diag']);
const A = 11, H = 22, NOW = new Date('2026-06-15T23:05:00Z'); // a Monday night (US), 2026-06-15
const T = { [A]: { id: A, key: 'MIL', name: 'Brewers' }, [H]: { id: H, key: 'TB', name: 'Rays' } };
const tk = t => (t === A ? 'MIL' : t === H ? 'TB' : 'T' + t);
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const line = (txt, re) => (txt.match(re) || [''])[0];
const clean = txt => !/undefined|NaN|Infinity|\[object/.test(txt);
const noLines = txt => !/13\.25|333\.25|555/.test(txt);
const has = (txt, s) => txt.includes(s);
const f1 = v => v.toFixed(1), f2 = v => v.toFixed(2);
const day = n => new Date(Date.parse('2026-06-15T12:00:00Z') - n * 864e5).toISOString().slice(0, 10); // the US day n days before tonight
const at = n => new Date(+NOW - n * 864e5).toISOString();
const P = (id, name, position, tid = A, extra = {}) => ({ id, displayName: name, firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' '), position, teamId: tid, ...extra });
const pr = (p, tid, o, x = {}) => ({ playerId: p.id, teamId: tid, player: p, position: x.position ?? p.position, detail: x.detail ?? p.position, started: x.started ?? 0, label: x.label ?? null, statValues: sv(o) });
const ipOf = outs => `${Math.floor(outs / 3)}.${outs % 3}`;

// ===================================================================== the helpers
check('outsOf: "5.2" → 17, "6.0" → 18, "0.1" → 1, "-" → null', S.outsOf('5.2') === 17 && S.outsOf('6.0') === 18 && S.outsOf(0.1) === 1 && S.outsOf('-') === null);
check('isStartRow: MLB detail SP (started 0) and college started 1 are starts; an unmarked MLB log row with 70 pitches is one only by inference (card P / SP); a college "P" row Real doesn\'t mark is never one — college marks every start (1.26 review); a reliever is not',
  S.isStartRow({ detail: 'SP', started: 0, statValues: [] }, 'mlb') === true && S.isStartRow({ detail: 'P', position: 'P', started: 1, statValues: [] }, 'ncaabb') === true
  && S.isStartRow({ detail: null, started: 0, statValues: sv({ ip: '2.2', 'p-st': '70-46' }) }, 'mlb', 'P') === 'inferred' && S.isStartRow({ detail: null, started: 0, statValues: sv({ ip: '2.2', 'p-st': '70-46' }) }, 'ncaabb', 'P') === false
  && S.isStartRow({ detail: 'P', position: 'P', started: 0, statValues: sv({ ip: '5.0', 'p-st': '65-45' }) }, 'ncaabb', 'P') === false && S.isStartRow({ detail: null, started: 0, statValues: sv({ ip: '1.0', 'p-st': '15-10' }) }, 'mlb', 'RP') === false);
{ // log5 and slot weights (STRIKEOUT MATCHUP)
  const m = S.log5(0.27, 0.24, 0.222), w = S.slotWeights(22.4);
  check(`log5: p .27 against b .24 (league .222) → ${m.toFixed(3)} (≈ .290)`, Math.abs(m - 0.2904) < 0.0006, m);
  check('slot weights for 22.4 batters: slots 1–4 three times, slot 5 2.4, slots 6–9 twice (they add up to 22.4)', w.map(v => +v.toFixed(2)).join() === '3,3,3,3,2.4,2,2,2,2' && Math.abs(w.reduce((a, v) => a + v, 0) - 22.4) < 1e-9, w);
  check('MLB_K is the league\'s .222', S.MLB_K === 0.222);
}
{ // day tags (WEEKEND VS MIDWEEK)
  const same = set => k => set.has(k);
  check('dayTag: Fri / Sat / Sun weekend; Tue / Wed midweek; a Thursday opener before Friday against the same side → weekend; a lone Thursday → midweek; a Monday finale after Sunday → weekend; postseason → tournament',
    S.dayTag('2026-03-13', 'regularseason') === 'weekend' && S.dayTag('2026-03-14') === 'weekend' && S.dayTag('2026-03-15') === 'weekend' && S.dayTag('2026-03-10') === 'midweek' && S.dayTag('2026-03-11') === 'midweek'
    && S.dayTag('2026-03-12', 'regularseason', same(new Set([1]))) === 'weekend' && S.dayTag('2026-03-12', 'regularseason') === 'midweek' && S.dayTag('2026-03-16', 'regularseason', same(new Set([-1]))) === 'weekend' && S.dayTag('2026-05-30', 'postseason') === 'tournament');
  // (1.26 review) the direction matters: a Monday opening a Mon–Tue set and a Thursday closing a Wed–Thu set are midweek; a Thursday in a
  // Wed–Thu–Fri run is still a weekend opener (the same side the next day)
  check('dayTag: a Monday with the same side on Tuesday → midweek; a Thursday after Wednesday\'s game against the same side → midweek; a Thursday with the same side Wednesday and Friday → weekend',
    S.dayTag('2026-03-16', 'regularseason', same(new Set([1]))) === 'midweek' && S.dayTag('2026-03-12', 'regularseason', same(new Set([-1]))) === 'midweek' && S.dayTag('2026-03-12', 'regularseason', same(new Set([-1, 1]))) === 'weekend');
}
{ // the primary fastball: the family type he throws most; a cutter only when it is his most-thrown pitch
  check('fbType: 4S Fastball over Sinker; Cutter when it leads everything; none without a fastball', S.fbType({ '4S Fastball': [40], Sinker: [20], Slider: [30] }) === '4S Fastball' && S.fbType({ Cutter: [50], Sinker: [20], Curveball: [10] }) === 'Cutter'
    && S.fbType({ Cutter: [10], Sinker: [20], Slider: [40] }) === 'Sinker' && S.fbType({ Slider: [40], Curveball: [10] }) === null);
}

// ===================================================================== an MLB fixture
// MIL: five starters in turn (S1 started 5 and 10 days ago), relievers R1–R5; a doubleheader yesterday (game 411, four hours before 400,
// started by a spot starter — so the last five starters are Quintana, Priester, Woodruff, the spot starter, Peralta: next up Quintana)
const S1 = P(101, 'J. Misiorowski', 'SP'), SPs = [S1, P(102, 'F. Peralta', 'SP'), P(103, 'B. Woodruff', 'SP'), P(104, 'Q. Priester', 'SP'), P(105, 'C. Quintana', 'SP')];
const R = [P(201, 'A. Uribe', 'RP'), P(202, 'T. Megill', 'RP'), P(203, 'J. Romero', 'RP'), P(204, 'G. Mears', 'RP'), P(205, 'N. Mears', 'RP')];
const SPOT = P(106, 'T. Spot', 'SP'), TBSP = P(301, 'D. Rasmussen', 'SP', H), TBR = P(302, 'K. Kelly', 'RP', H);
const nine = Array.from({ length: 9 }, (_, k) => P(901 + k, `TB Bat${k + 1}`, 'CF', H));
// S1's last 8 starts (newest first): pitches and outs; 5 hits, 2 walks, 7 strikeouts, 2 earned runs each
const PCS = [86, 94, 101, 88, 97, 92, 99, 90], OUTS = [17, 18, 20, 16, 19, 18, 20, 17];
const s1Row = (k, o = {}) => ({ ip: ipOf(o.outs ?? OUTS[k]), 'p-st': `${o.pc ?? PCS[k]}-${Math.round((o.pc ?? PCS[k]) * 0.64)}`, h: 5, bb: 2, k: 7, er: o.er ?? 2, era: '2.10' });
const metas = [], deep = {};
const mkG = (id, ago, starterFor, relief, o = {}) => {
  const opp = 700 + id, home = id % 2 === 0;
  const rows = [pr(starterFor, A, starterFor === S1 ? s1Row(ago === 5 ? 0 : 1) : { ip: '6.0', 'p-st': '90-60', h: 6, bb: 2, k: 6, er: 3, era: '3.50' }, { detail: 'SP', position: 'SP' }),
    ...relief.map(([p, pcs, outs, era, label]) => pr(p, A, { ip: ipOf(outs), 'p-st': `${pcs}-${Math.round(pcs * 0.6)}`, h: 1, bb: 0, k: 1, er: 0, era }, { detail: 'P', position: 'P', label }))];
  deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ r: 4 }) }, { teamId: opp, statValues: sv({ r: 3 }) }], periods: [] }, playerBoxScores: rows, metadata: {} };
  metas.push({ id, sport: 'mlb', season: 2026, seasonType: 'regularseason', status: 'final', isClosed: true, day: day(ago), dateTime: at(ago), homeTeamId: home ? A : opp, awayTeamId: home ? opp : A, homeTeamScore: 4, awayTeamScore: 3, pointSpread: -13.25, overUnder: 333.25, awayMoneyline: 555, ...(o.meta || {}) });
};
// relievers: R1 12 yesterday and 15 the day before → likely out; R2 31 yesterday → out; R3 22 yesterday → limited; R4 rested (6 days ago);
// R5 10 + 12 in yesterday's doubleheader → 22 in one day → limited. ERAs 2.10 / 3.00 / 4.50 / 2.95 / 6.00; R2's decision carries "(BS, 1)"
const REL = { 1: [[R[0], 12, 3, '2.10'], [R[1], 31, 3, '3.00', 'L (0-1)(BS, 1)'], [R[2], 22, 3, '4.50'], [R[4], 10, 3, '6.00']], 2: [[R[0], 15, 3, '2.10']], 6: [[R[3], 25, 6, '2.95']] };
for (let ago = 1; ago <= 10; ago++) mkG(399 + ago, ago, SPs[ago % 5], REL[ago] || []);
mkG(411, 1, SPOT, [[R[4], 12, 3, '6.00']], { meta: { dateTime: new Date(+NOW - 864e5 - 4 * 3600e3).toISOString() } }); // the doubleheader's other game, the same day
const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
// S1 is a key player: his game log (season feed rows: gameId, day; no SP mark — his card says SP, so 50+ pitches is a start)
const s1Log = PCS.map((pc, k) => ({ gameId: k === 0 ? 404 : k === 1 ? 409 : 5000 + k, day: day(5 + 5 * k), played: true, started: 0, detail: null, teamId: A, statValues: sv(s1Row(k)) }));
const mkD = (o = {}) => {
  const d0 = { ...deep, ...(o.deep || {}) };
  const game = { id: 1, sport: o.sport || 'mlb', season: 2026, seasonType: 'regularseason', status: o.live ? 'inprogress' : 'scheduled', day: '2026-06-15', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], ...(o.game || {}) };
  const m0 = [...metas, ...(o.metas || [])];
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: d0, key: o.key || [S1], feeds: o.feeds || [{ playerBoxScores: o.log || s1Log }], players: { players: o.players || [] },
    extra: { pastTalk: {}, pbp: o.pbp || {}, scorebook: o.scorebook || {}, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: m0.filter(m => m.homeTeamId === A || m.awayTeamId === A) }, T[A], { team: T[H] }, { games: m0.filter(m => m.homeTeamId === H || m.awayTeamId === H) }, T[H]],
    teamFeeds: [{ games: m0.filter(m => m.homeTeamId === A || m.awayTeamId === A) }, { games: m0.filter(m => m.homeTeamId === H || m.awayTeamId === H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] };
};
const gm = Object.fromEntries(metas.map(m => [m.id, m]));

// ===================================================================== STARTER LEASH
const sumP = PCS.reduce((a, v) => a + v, 0), sumO = OUTS.reduce((a, v) => a + v, 0), sumBF = sumO + 8 * 7, ppi = (3 * sumP) / sumO, exitM = sumP / 8;
const xOuts = Math.min(20, 0.5 * (sumO / 8) + 0.5 * ((94 / ppi) * 3)), xBF = (xOuts * sumBF) / sumO, kR = 56 / sumBF;
{
  const st = S.pitcherStarts(mkD(), 101, gm, 'mlb'), Lh = S.leashOf(st);
  check('pitcherStarts: his 8 log starts, newest first (the two in the boxes read in full counted once — the log row wins); told from the pitch counts (no SP mark in his log)', st.length === 8 && st.map(s => s.pc).join() === PCS.join() && st.inferred === true, st.map(s => s.pc));
  check(`leashOf: ${f1(ppi)} pitches an inning, ${f1(sumP / sumBF)} a batter, exits at ${Math.round(exitM)} (P25–P75 90–98), 6+ IP in 5/8, most 20 outs → ${f1(xOuts)} outs, ${f1(xBF)} batters; K rate ${Math.round(100 * kR)}% → ${f1(kR * xBF)} K`,
    f1(Lh.ppi) === '15.5' && Math.round(Lh.lo) === 90 && Math.round(Lh.hi) === 98 && Lh.six === 5 && Lh.outsMax === 20 && Math.abs(Lh.xOuts - xOuts) < 1e-9 && f1(Lh.xOuts) === '18.2' && f1(Lh.xBF) === f1(xBF) && !Lh.tight, { ppi: Lh.ppi, lo: Lh.lo, hi: Lh.hi, xOuts: Lh.xOuts, xBF: Lh.xBF });
  const tight = S.leashOf([{ pc: 68, outs: 12, er: 1, h: 4, bb: 1, k: 4, bf: 17, day: day(5) }, ...st.slice(1)]);
  const notTight = S.leashOf([{ pc: 60, outs: 8, er: 6, h: 8, bb: 2, k: 2, bf: 18, day: day(5) }, ...st.slice(1)]);
  check('a 68-pitch last start with 1 earned run → leash tight, about 78 pitches (outs capped at 78 at his rate); 60 pitches with 6 earned runs (knocked out) → not', tight.tight && tight.cap === 78 && Math.abs(tight.xOuts - Math.min(tight.xOuts, (78 / tight.ppi) * 3)) < 1e-9 && !notTight.tight, [tight.tight, tight.cap, notTight.tight]);
  const gapL = S.leashOf([{ ...st[0], day: day(5) }, { ...st[1], day: day(25) }, ...st.slice(2)]);
  check('15+ days between his last two starts → tight ("20 days between his last two starts")', /20 days between his last two starts/.test(gapL.tight || ''), gapL.tight);
  check('fewer than 3 starts → no expectation', S.leashOf(st.slice(0, 2)).few === true && S.leashOf(st.slice(0, 2)).xOuts === undefined);
  const ps = sec(S.brief(mkD()), 'PITCHING STAFF & PARK'), l1 = line(ps, / {2}MIL J\. Misiorowski[^\n]*/);
  check('PITCHING STAFF & PARK: his leash line (a key player), the numbers above in words', has(l1, `MIL J. Misiorowski (a key player) — last 8 starts (newest first ${PCS.join(', ')} pitches; starts inferred from pitch counts): ${f1(ppi)} pitches an inning, ${f1(sumP / sumBF)} a batter, exits at 93 (90–98), 6+ IP in 5/8, most 20 outs → about ${f1(xOuts)} outs, ~${f1(xBF)} batters; at his own K rate (${Math.round(100 * kR)}%) ~${f1(kR * xBF)} K`), l1);
  check('(1.27) …in MLB the own-K-rate figure says STRIKEOUT MATCHUP\'s K replaces it where it lists him — one K instruction, not two', has(l1, `~${f1(kR * xBF)} K (before the matchup — STRIKEOUT MATCHUP's K replaces this where it lists him)`), l1.slice(-120));
  check('…next up in the rotation with only 2 starts read: "too few starts read for a leash"; other starters with fewer than 3 are left out; nothing undefined; no line from the season-feed rows',
    has(ps, '  MIL C. Quintana (next up in the rotation) — only 2 starts read (90 pitches, 18 outs; 90 pitches, 18 outs): too few starts read for a leash') && !/F\. Peralta \(started lately\)/.test(ps) && clean(ps) && noLines(ps), ps.split('\n').filter(x => /^ {2}MIL [A-Z]\. /.test(x)).map(x => x.slice(0, 60)));
  // live: tonight he has thrown 61 pitches through 14 outs
  const live = mkD({ live: true, game: { status: 'inprogress', period: 5 }, stats: { gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: [pr(S1, A, { ip: '4.2', 'p-st': '61-40', h: 3, bb: 1, k: 5, er: 1 }, { detail: 'SP', position: 'SP' })] } });
  const ppiL = (3 * (61 + 2 * ppi)) / 20, rest = ((exitM - 61) / ppiL) * 3, lv = sec(S.brief(live), 'PITCHING STAFF & PARK');
  check(`live: "tonight 61 pitches through 14 outs (13.1 an inning) → at his usual ~93 about ${f1(rest)} more outs, ~${f1(14 + rest)} in all" (tonight's starter first)`, has(lv, `MIL J. Misiorowski (tonight's starter) — last 8 starts`) && has(lv, `\n    tonight 61 pitches through 14 outs (13.1 an inning) → at his usual ~93 about ${f1(rest)} more outs, ~${f1(14 + rest)} in all`), line(lv, / {4}tonight[^\n]*/));
}

// (1.26 review) live, the starter already replaced (80 pitches, 15 outs, 6 K; a reliever since, 14 pitches through 3 outs): his line is final
{
  const pulled = mkD({ live: true, game: { status: 'inprogress', period: 7 }, stats: { gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: [pr(S1, A, { ip: '5.0', 'p-st': '80-52', h: 4, bb: 2, k: 6, er: 2 }, { detail: 'SP', position: 'SP' }), pr(R[0], A, { ip: '1.0', 'p-st': '14-9', h: 0, bb: 0, k: 1, er: 0 }, { detail: 'P', position: 'P' })] } });
  const lp = sec(S.brief(pulled), 'PITCHING STAFF & PARK');
  check('live, the starter replaced: "tonight: out of the game — 80 pitches, 15 outs, 6 K (final)", no more outs projected', has(lp, '\n    tonight: out of the game — 80 pitches, 15 outs, 6 K (final)') && !/tonight 80 pitches through 15 outs/.test(lp), line(lp, / {4}tonight[^\n]*/));
  const still = mkD({ live: true, game: { status: 'inprogress', period: 6 }, stats: { gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: [pr(S1, A, { ip: '5.0', 'p-st': '80-52', h: 4, bb: 2, k: 6, er: 2 }, { detail: 'SP', position: 'SP' }), pr(R[0], A, { ip: '0.0', 'p-st': '0-0', h: 0, bb: 0, k: 0, er: 0 }, { detail: 'P', position: 'P' })] } });
  check('…a reliever listed with no pitch thrown yet: the starter is still in — his outs still projected', /\n {4}tonight 80 pitches through 15 outs/.test(sec(S.brief(still), 'PITCHING STAFF & PARK')));
  const opener = mkD({ live: true, game: { status: 'inprogress', period: 5 }, stats: { gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: [pr(SPOT, A, { ip: '1.0', 'p-st': '18-12', h: 0, bb: 0, k: 1, er: 0 }, { detail: 'SP', position: 'SP' }), pr(S1, A, { ip: '3.2', 'p-st': '55-36', h: 2, bb: 1, k: 4, er: 0 }, { detail: 'P', position: 'P' })] } });
  check('…an opener started ahead of him and he is pitching now: still in (the opener is not the one who replaced him)', /tonight 55 pitches through 11 outs/.test(sec(S.brief(opener), 'PITCHING STAFF & PARK')) && !/tonight: out of the game/.test(sec(S.brief(opener), 'PITCHING STAFF & PARK')));
}

// ===================================================================== BULLPEN AVAILABILITY
{
  const ps = sec(S.brief(mkD()), 'PITCHING STAFF & PARK'), bp = line(ps, / {2}MIL bullpen tonight[^\n]*/);
  // pen ERA by innings: R1 2.10 × 6 outs, R2 3.00 × 3, R3 4.50 × 3, R4 2.95 × 6, R5 6.00 × 6 → whole 3.70; without R1 and R2 → 4.48 — weaker
  const whole = (2.1 * 6 + 3 * 3 + 4.5 * 3 + 2.95 * 6 + 6 * 6) / 24, avail = (4.5 * 3 + 2.95 * 6 + 6 * 6) / 15;
  check('likely out: A. Uribe (12 yesterday, 15 2 days ago), T. Megill (31 yesterday; a blown-save mark) · limited: J. Romero (22 yesterday), N. Mears (10 + 12 in a doubleheader = 22 yesterday)',
    has(bp, 'likely out: A. Uribe (12 yesterday, 15 2 days ago; ERA 2.10), T. Megill (31 yesterday; 1 save / hold / blown-save mark in these games; ERA 3.00)') && has(bp, 'limited: J. Romero (22 yesterday), N. Mears (22 yesterday)'), bp);
  check(`rested: G. Mears (ERA 2.95, 1 app) · pen ERA by use: whole ${f2(whole)}, available tonight ${f2(avail)} — weaker than usual`, has(bp, 'rested: G. Mears (ERA 2.95, 1 app)') && has(bp, `pen ERA by use: whole ${f2(whole)}, available tonight ${f2(avail)} — weaker than usual`) && !/bullpen, last 3 days/.test(ps), bp);
  check('…the starters are not in the pen (S1 and the others started their games)', !/bullpen tonight[^\n]*(Misiorowski|Peralta|Woodruff)/.test(ps));
  // (1.26 review) tonight is game 2 of a doubleheader: game 1, earlier today, had G. Mears (rested before) throw 32 and a fresh arm 8 — they
  // count like yesterday: G. Mears out ("32 earlier today"), the other limited ("8 earlier today"); neither rested
  const FR = P(206, 'R. Fresh', 'RP');
  const g1 = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ r: 2 }) }, { teamId: 777, statValues: sv({ r: 1 }) }], periods: [] }, playerBoxScores: [pr(SPOT, A, { ip: '6.0', 'p-st': '90-60', h: 6, bb: 2, k: 6, er: 1, era: '3.50' }, { detail: 'SP', position: 'SP' }),
    pr(R[3], A, { ip: '2.0', 'p-st': '32-20', h: 1, bb: 0, k: 2, er: 0, era: '2.40' }, { detail: 'P', position: 'P' }), pr(FR, A, { ip: '1.0', 'p-st': '8-6', h: 0, bb: 0, k: 1, er: 0, era: '1.80' }, { detail: 'P', position: 'P' })], metadata: {} };
  const m1 = { id: 412, sport: 'mlb', season: 2026, seasonType: 'regularseason', status: 'final', isClosed: true, day: day(0), dateTime: new Date(+NOW - 5 * 3600e3).toISOString(), homeTeamId: A, awayTeamId: 777, homeTeamScore: 2, awayTeamScore: 1 };
  const dh = line(sec(S.brief(mkD({ deep: { 412: g1 }, metas: [m1] })), 'PITCHING STAFF & PARK'), / {2}MIL bullpen tonight[^\n]*/);
  check('doubleheader, game 1 earlier today: G. Mears "likely out (32 earlier today…)", R. Fresh "limited (8 earlier today)" — neither rested', /likely out: [^·]*G\. Mears \(32 earlier today; ERA 2\.40\)/.test(dh) && has(dh, 'R. Fresh (8 earlier today)') && /limited: [^·]*R\. Fresh/.test(dh) && !/rested: [^·]*(G\. Mears|R\. Fresh)/.test(dh), dh);
}

// ===================================================================== the college starter, WEEKEND VS MIDWEEK
{
  // college: every pitcher 'P'; the starter is the THIRD row listed, started 1, two relievers listed before him (as in Real's captured college boxes)
  const OU = P(501, 'J. Rose', 'P'), C1 = P(502, 'J. Bodin', 'P'), C2 = P(503, 'T. Chmielewski', 'P');
  const cdeep = {}, cmetas = [];
  // tonight is Tuesday 16 June; "ago" counts back from Monday 15. The schedule (ago: weekday, opponent): 1 Sun 801, 2 Sat 801, 3 Fri 801 — a weekend series; 6 Tue 802 — midweek;
  // 7 Mon 803 (after Sun 8 803: a finale) — weekend; 8 Sun 803, 9 Sat 803; 11 Thu 804 (before Fri 10 804: an opener) — weekend, 10 Fri 804;
  // 13 Tue 805 — midweek; 14 Mon 806 alone — midweek; 20 Tue: a postseason game — left out
  const sched = [[1, 801, 6, 2], [2, 801, 5, 3], [3, 801, 7, 4], [6, 802, 11, 8], [7, 803, 4, 2], [8, 803, 5, 5], [9, 803, 3, 1], [10, 804, 6, 2], [11, 804, 8, 3], [13, 805, 12, 9], [14, 806, 10, 7], [20, 807, 2, 3, 'postseason']];
  const sums = {}, ids = [];
  sched.forEach(([ago, opp, us, them, st], k) => {
    const id = 600 + k, home = k % 2 === 0, x = { id, sport: 'ncaabb', season: 2026, seasonType: st || 'regularseason', status: 'final', isClosed: true, day: day(ago), dateTime: at(ago), homeTeamId: home ? A : opp, awayTeamId: home ? opp : A, homeTeamScore: home ? us : them, awayTeamScore: home ? them : us };
    cmetas.push(x); ids.push(id);
    sums[id] = { a: x.awayTeamId, h: x.homeTeamId, t: x.dateTime, fin: [x.awayTeamScore, x.homeTeamScore], cum: [], lab: [], tl: [], ms: [], ev: [] };
    // boxes for the newest 10: the weekend starter (started 1) lasts 6 innings on 95 pitches, the midweek one 3 on 50
    if (k < 10) {
      const wk = [1, 2, 3, 7, 8, 9, 10, 11].includes(ago), sp = wk ? OU : P(510 + k, `Mid Starter${k}`, 'P');
      cdeep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ r: us }) }, { teamId: opp, statValues: sv({ r: them }) }], periods: [] },
        playerBoxScores: [pr(C1, A, { ip: '1.1', 'p-st': '25-15', h: 1, bb: 1, k: 1, er: 0, era: '3.00' }, { detail: 'P', position: 'P' }), pr(C2, A, { ip: '0.2', 'p-st': '17-10', h: 1, bb: 0, k: 1, er: 1, era: '4.91' }, { detail: 'P', position: 'P' }),
          pr(sp, A, wk ? { ip: '6.0', 'p-st': '95-60', h: 5, bb: 2, k: 7, er: 2, era: '2.55' } : { ip: '3.0', 'p-st': '50-30', h: 4, bb: 2, k: 3, er: 3, era: '5.10' }, { detail: 'P', position: 'P', started: 1 })], metadata: {} };
    }
  });
  const d = { ...mkD({ sport: 'ncaabb', key: [], feeds: [] }), deep: cdeep, flow: { sched: {}, perTeam: { [A]: ids }, sums } };
  d.teamData[1] = { games: cmetas }; d.teamFeeds[0] = { games: cmetas }; d.game = { ...d.game, sport: 'ncaabb', day: '2026-06-16', dateTime: '2026-06-16T23:00:00Z' }; // tonight: Tuesday 16 June
  const br = S.brief(d), ps = sec(br, 'PITCHING STAFF & PARK');
  check('college: the starting pitchers line names the started-1 pitcher (listed third), not the first reliever listed', /MIL starting pitchers \(oldest → newest\):[^\n]*J\. Rose 6\.0 IP/.test(ps) && !/starting pitchers[^\n]*J\. Bodin 1\.1 IP/.test(ps), line(ps, /MIL starting pitchers[^\n]*/).slice(0, 160));
  check('…and the bullpen leaves him out (J. Bodin and T. Chmielewski are the pen)', /MIL bullpen tonight[^\n]*/.test(ps) && !/bullpen tonight[^\n]*J\. Rose/.test(ps) && /bullpen tonight[^\n]*college staffs move arms/.test(ps), line(ps, / {2}MIL bullpen tonight[^\n]*/).slice(0, 200));
  const wm = sec(br, 'WEEKEND VS MIDWEEK'), wl = line(wm, /MIL \(last[^\n]*/);
  // weekend: ago 1, 2, 3, 7 (Monday finale), 8, 9, 10, 11 (Thursday opener) = 8 games: scored 6+5+7+4+5+3+6+8 = 44, allowed 2+3+4+2+5+1+2+3 = 22
  // midweek: ago 6, 13, 14 = 3 games: scored 11+12+10 = 33, allowed 8+9+7 = 24; the postseason game left out
  check('WEEKEND VS MIDWEEK: weekend 8 — scored 5.5, allowed 2.8 (total 8.3) · midweek 3 — scored 11.0, allowed 8.0 (19.0) · 1 tournament game left out', has(wl, 'weekend 8 — scored 5.5, allowed 2.8 (total 8.3)') && has(wl, 'midweek 3 — scored 11.0, allowed 8.0 (total 19.0)') && has(wl, '1 tournament game left out'), wl);
  // the boxes (newest 10): weekend starts by J. Rose 6.0 IP, 95 pitches, 2 ER — 8 of them (ago 1, 2, 3, 7, 8, 9, 10, 11); midweek 3.0 IP, 50 pitches (ago 6) — only 1 → thin
  check('…the starters by kind: weekend 6.0 IP, 95 pitches, 2.0 ER, 5+ IP in 8/8; midweek 3.0 IP, 50 pitches, 3.0 ER (thin); pitchers a game', has(wl, 'starters 6.0 IP, 95 pitches, 2.0 ER, 5+ IP in 8/8, 3.0 pitchers a game') && /midweek 3 — [^·]*starters 3\.0 IP, 50 pitches, 3\.0 ER, 5\+ IP in 0\/\d+/.test(wl), wl);
  check('tonight: Tuesday — a midweek game', has(wm, 'tonight: Tuesday — a midweek game'), line(wm, /tonight:[^\n]*/));
  const wl2 = line(sec(S.brief({ ...d, flow: { sched: {}, perTeam: {}, sums: {} } }), 'WEEKEND VS MIDWEEK'), /MIL \(last[^\n]*/);
  check('…with no minute-by-minute or period sums, the listed games\' final scores give the same rows', has(wl2, 'weekend 8 — scored 5.5, allowed 2.8 (total 8.3)') && has(wl2, 'midweek 3 — scored 11.0, allowed 8.0 (total 19.0)'), wl2.slice(0, 120));
  check('MLB has no WEEKEND VS MIDWEEK', !sec(S.brief(mkD()), 'WEEKEND VS MIDWEEK'));
}
{ // (1.26 review) college: a starter whose newest outing was a long relief stint (65 pitches, 5.0 IP) behind another pitcher's started-1 start —
  // as in Real's captured college boxes (C. Glauber behind R. Lynch) — is no start: his three real starts are the sample, no tight leash
  const ST = P(520, 'C. Glauber', 'P'), OTH = P(521, 'R. Lynch', 'P'), cdeep = {}, cmetas = [];
  [[2, false], [7, true], [14, true], [21, true]].forEach(([ago, starts], k) => {
    const id = 680 + k, opp = 880 + k;
    cmetas.push({ id, sport: 'ncaabb', season: 2026, seasonType: 'regularseason', status: 'final', isClosed: true, day: day(ago), dateTime: at(ago), homeTeamId: A, awayTeamId: opp, homeTeamScore: 5, awayTeamScore: 3 });
    cdeep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ r: 5 }) }, { teamId: opp, statValues: sv({ r: 3 }) }], periods: [] },
      playerBoxScores: starts ? [pr(ST, A, { ip: '6.0', 'p-st': '95-60', h: 5, bb: 2, k: 7, er: 2 }, { detail: 'P', position: 'P', started: 1 })]
        : [pr(OTH, A, { ip: '4.0', 'p-st': '58-36', h: 4, bb: 1, k: 3, er: 2 }, { detail: 'P', position: 'P', started: 1 }), pr(ST, A, { ip: '5.0', 'p-st': '65-45', h: 3, bb: 1, k: 4, er: 1 }, { detail: 'P', position: 'P', started: 0 })], metadata: {} };
  });
  const d = { ...mkD({ sport: 'ncaabb', key: [], feeds: [], players: [{ ...ST, teamId: A }, { ...OTH, teamId: A }] }), deep: cdeep };
  d.teamData[1] = { games: cmetas }; d.teamFeeds[0] = { games: cmetas }; d.game = { ...d.game, sport: 'ncaabb' };
  const st = S.pitcherStarts(d, 520, Object.fromEntries(cmetas.map(m => [m.id, m])), 'ncaabb');
  check('college: a long relief outing behind another\'s started-1 start is no start — his starts are 95, 95, 95, none inferred', st.map(x => x.pc).join() === '95,95,95' && !st.inferred, st.map(x => x.pc));
  const l = line(sec(S.brief(d), 'PITCHING STAFF & PARK'), / {2}MIL C\. Glauber[^\n]*/);
  check('…his leash line: exits at 95, about 18.0 outs, no "leash tight", nothing inferred', has(l, 'exits at 95') && /18\.0 outs/.test(l) && !/leash tight|inferred/.test(l), l);
}
{ // college: one starter's leash by kind — weekend starts (Fri 12, Sat 6, Sun 31 May: 95 pitches, 18 outs), midweek (Tue 9, Wed 3, Tue 26 May: 50, 9)
  const OU = P(501, 'J. Rose', 'P'), cdeep = {}, cmetas = [];
  [[3, true], [6, false], [9, true], [12, false], [15, true], [20, false]].forEach(([ago, wk], k) => {
    const id = 650 + k, opp = 850 + k;
    cmetas.push({ id, sport: 'ncaabb', season: 2026, seasonType: 'regularseason', status: 'final', isClosed: true, day: day(ago), dateTime: at(ago), homeTeamId: A, awayTeamId: opp, homeTeamScore: 5, awayTeamScore: 3 });
    cdeep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ r: 5 }) }, { teamId: opp, statValues: sv({ r: 3 }) }], periods: [] }, playerBoxScores: [pr(OU, A, wk ? { ip: '6.0', 'p-st': '95-60', h: 5, bb: 2, k: 7, er: 2 } : { ip: '3.0', 'p-st': '50-30', h: 4, bb: 2, k: 3, er: 3 }, { detail: 'P', position: 'P', started: 1 })], metadata: {} };
  });
  const d = { ...mkD({ sport: 'ncaabb', key: [], feeds: [] }), deep: cdeep };
  d.teamData[1] = { games: cmetas }; d.teamFeeds[0] = { games: cmetas }; d.game = { ...d.game, sport: 'ncaabb' };
  const l = line(sec(S.brief(d), 'PITCHING STAFF & PARK'), / {2}MIL J\. Rose[^\n]*/);
  check('college leash by day: "by day: weekend 3 — exits at 95, 18.0 outs a start · midweek 3 — exits at 50, 9.0 outs a start"', has(l, '· by day: weekend 3 — exits at 95, 18.0 outs a start · midweek 3 — exits at 50, 9.0 outs a start'), l.slice(-160));
  check('(1.27) college (no STRIKEOUT MATCHUP): the leash\'s own-K-rate figure is the K, no word of the matchup', /at his own K rate \(\d+%\) ~[\d.]+ K/.test(l) && !/STRIKEOUT MATCHUP/.test(l), l.slice(0, 260));
}

// ===================================================================== STRIKEOUT MATCHUP and VELOCITY TREND (MLB, from the play by play)
{
  // two saved summaries of MIL games with S1 pitching (h R; 4S Fastball 96.0 in the older, 94.3 in the newer) and TB's games: its nine
  // against right-handers (each 40 PA, 10 K) and the team (300 PA, 75 K)
  const vhTB = { R: [300, 270, 70, 110, 8, 75, 25], L: [100, 90, 22, 33, 2, 20, 8] }, bat = Object.fromEntries(nine.map(p => [p.id, { s: 'h', R: [40, 36, 9, 14, 1, 10, 3], L: [10, 9, 2, 3, 0, 2, 1] }]));
  const pit = (fb, n) => ({ [S1.id]: { s: 'a', h: 'R', o: 1, pa: 25, k: 7, bb: 2, hit: 5, hr: 1, n, sw: 12, cs: 15, fps: [25, 16], mix: { '4S Fastball': [20, +(fb * 20).toFixed(1), 20, 2], Slider: [30, 2550, 30, 10] }, ct: [0, 0, 0, 0, 0], vs: { L: [10, 2, 3, 1], R: [15, 3, 4, 1] } } });
  const pbp = {
    409: { a: A, h: 709, x: { a: { vh: { R: [30, 27, 7, 10, 1, 7, 2] } }, h: { vh: { R: [30, 27, 7, 10, 1, 7, 2] } } }, pit: pit(96.0, 50), bat: {} }, // 10 days ago
    404: { a: A, h: 704, x: { a: { vh: { R: [30, 27, 7, 10, 1, 7, 2] } }, h: { vh: { R: [30, 27, 7, 10, 1, 7, 2] } } }, pit: pit(94.3, 50), bat: {} }, // 5 days ago
    450: { a: 750, h: H, x: { a: { vh: { R: [30, 27, 7, 10, 1, 7, 2] } }, h: { vh: vhTB } }, pit: {}, bat },
  };
  const scorebook = { 450: { a: { team: 750, lineup: [] }, h: { team: H, lineup: nine.map((p, k) => [k + 1, p.id, p.displayName, 4]) } } };
  const metas2 = [{ id: 450, sport: 'mlb', season: 2026, status: 'final', isClosed: true, day: day(2), dateTime: at(2), homeTeamId: H, awayTeamId: 750, homeTeamScore: 3, awayTeamScore: 2 }];
  const d = mkD({ pbp, scorebook, metas: metas2 });
  const run = dd => { const L = []; S.playReadings(dd, L, { tk, sport: 'mlb', solo: false, game: dd.game }); return L.join('\n'); };
  const txt = run(d), km = sec(txt, 'STRIKEOUT MATCHUP'), k1 = line(km, /MIL J\. Misiorowski[^\n]*/);
  const ph = (56 + 150 * 0.222) / (sumBF + 150), Tm = (75 + 200 * 0.222) / (300 + 200), b = (10 + 60 * Tm) / (40 + 60), m = S.log5(ph, b), xK = m * xBF, spr = 1.28 * Math.sqrt(xBF * m * (1 - m)) * 1.2;
  const pc1 = v => `${(100 * v).toFixed(1)}%`;
  check(`STRIKEOUT MATCHUP: ${pc1(56 / sumBF)} struck out (shrunk ${pc1(ph)}) · TB's nine against right-handers ${pc1(b)} (last game's nine) → matchup ${pc1(m)} × ${f1(xBF)} batters ≈ ${f1(xK)} K (about ${Math.round(xK - spr)}–${Math.round(xK + spr)})`,
    has(k1, `MIL J. Misiorowski (right-handed; a key player): ${pc1(56 / sumBF)} of batters struck out in his last 8 starts (shrunk ${pc1(ph)}) · TB's nine against right-handers ${pc1(b)} (last game's nine — tonight's not confirmed) → matchup ${pc1(m)} × ${f1(xBF)} batters ≈ ${f1(xK)} K (about ${Math.round(xK - spr)}–${Math.round(xK + spr)})`), k1);
  check('…no whiff check under 150 of his pitches in the read games; nothing undefined; no line from the season-feed rows', !/swings and misses/.test(k1) && clean(km) && noLines(txt));
  // no hand known anywhere → both sides together; the team rate against all pitchers
  const pbp2 = JSON.parse(JSON.stringify(pbp)); for (const k of ['409', '404']) pbp2[k].pit[S1.id].h = null;
  const k2 = line(sec(run(mkD({ pbp: pbp2, scorebook, metas: metas2 })), 'STRIKEOUT MATCHUP'), /MIL J\. Misiorowski[^\n]*/);
  const TmA = (95 + 200 * 0.222) / (400 + 200), bA = (12 + 60 * TmA) / (50 + 60);
  check(`no hand known: overall rates — TB's nine against all pitchers ${pc1(bA)}`, has(k2, 'hand unknown — both sides together') && has(k2, `TB's nine against all pitchers ${pc1(bA)}`), k2);
  // the whiff check: 160 of his pitches with 30 misses (18.8%) against p̂/2 (12.7%) → +1 point
  const pbp3 = JSON.parse(JSON.stringify(pbp)); for (const k of ['409', '404']) Object.assign(pbp3[k].pit[S1.id], { n: 80, sw: 15 });
  const k3 = line(sec(run(mkD({ pbp: pbp3, scorebook, metas: metas2 })), 'STRIKEOUT MATCHUP'), /MIL J\. Misiorowski[^\n]*/);
  check(`whiff check: 160 pitches, 18.8% swings and misses → matchup ${pc1(m + 0.01)}`, has(k3, 'swings and misses 18.8%') && has(k3, `matchup ${pc1(m + 0.01)} (+1 point: misses above his rate)`), k3);
  // live: 5 strikeouts through 14 outs on 61 pitches → 5 + the batters left × m
  const live = mkD({ pbp, scorebook, metas: metas2, live: true, game: { status: 'inprogress', period: 5 }, stats: { gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: [pr(S1, A, { ip: '4.2', 'p-st': '61-40', h: 3, bb: 1, k: 5, er: 1 }, { detail: 'SP', position: 'SP' })] } });
  const ppiL = (3 * (61 + 2 * ppi)) / 20, restO = ((exitM - 61) / ppiL) * 3, remBF = (restO * sumBF) / sumO;
  const kl = line(sec(run(live), 'STRIKEOUT MATCHUP'), / {2}tonight[^\n]*/);
  check(`live: "tonight 5 K through 14 outs → ~${f1(5 + remBF * m)} K (${f1(remBF)} more batters at the matchup rate)"`, has(kl, `tonight 5 K through 14 outs → ~${f1(5 + remBF * m)} K (${f1(remBF)} more batters at the matchup rate)`), kl);
  // (1.26 review) the starter already replaced (6 K through 15 outs, a reliever since): his strikeouts are final
  const gone = mkD({ pbp, scorebook, metas: metas2, live: true, game: { status: 'inprogress', period: 7 }, stats: { gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: [pr(S1, A, { ip: '5.0', 'p-st': '80-52', h: 4, bb: 2, k: 6, er: 2 }, { detail: 'SP', position: 'SP' }), pr(R[0], A, { ip: '1.0', 'p-st': '14-9', h: 0, bb: 0, k: 1, er: 0 }, { detail: 'P', position: 'P' })] } });
  const kg = line(sec(run(gone), 'STRIKEOUT MATCHUP'), / {2}tonight[^\n]*/);
  check('live, the starter replaced: "tonight: out of the game — 6 K in 15 outs (final)", no more batters projected', kg === '  tonight: out of the game — 6 K in 15 outs (final)', kg);
  // VELOCITY TREND: 96.0 then 94.3 → −1.7 vs before ⚠ (one earlier outing: thin)
  const lr = sec(txt, 'LEFT / RIGHT SPLITS'), v1 = line(lr, / {2}J\. Misiorowski[^\n]*/);
  check('VELOCITY TREND: "4S Fastball by outing (oldest → newest) 96.0, 94.3 (−1.7 vs before ⚠ — thin: one earlier outing)"', has(v1, '· 4S Fastball by outing (oldest → newest) 96.0, 94.3 (−1.7 vs before ⚠ — thin: one earlier outing)'), v1.slice(-140));
  const one = JSON.parse(JSON.stringify(pbp)); delete one['409'];
  check('…one outing → no trend', !/by outing/.test(sec(run(mkD({ pbp: one, scorebook, metas: metas2 })), 'LEFT / RIGHT SPLITS')));
  // tonight: 95.5 in the 1st, 93.2 in the 5th (iv) → −2.3 since his 1st inning — tiring; 94.2 tonight against the usual 95.15
  const now = { a: A, h: H, x: { a: { vh: { R: [10, 9, 2, 3, 0, 2, 1] } }, h: {} }, pit: { [S1.id]: { ...pit(94.2, 40)[S1.id], iv: { 1: [477.5, 5], 5: [466, 5] }, ivt: '4S Fastball' } }, bat: {} };
  const tv = sec(run({ ...live, extra: { ...live.extra, pbpNow: now } }), 'LEFT / RIGHT SPLITS'), tl = line(tv, / {2}J\. Misiorowski \(MIL[^\n]*/);
  check('TONIGHT: "4S Fastball 94.2 tonight vs 95.2 usual (−1.0) · −2.3 since his 1st inning — tiring"', has(tl, '4S Fastball 94.2 tonight vs 95.2 usual (−1.0)') && has(tl, '−2.3 since his 1st inning — tiring'), tl.slice(-160));
}

// ===================================================================== pbpExtras: tonight's per-inning fastball speed (iv)
{
  const pitch = (type, speed) => ({ type, speed, call: 'B', label: 'Ball' });
  const play = (seq, inning, pitches) => ({ id: seq, sequence: seq, type: 'Strikeout', teamId: H, period: inning, primaryPlayerId: 901, secondaryPlayerId: 101, label: 'Strikeout swinging', additionalInfo: { pitchHand: 'R', batSide: 'L', pitches } });
  const feed = { game: { id: 1, awayTeamId: A, homeTeamId: H, status: 'inprogress' }, plays: [play(1, 1, [pitch('4S Fastball', 96), pitch('4S Fastball', 95), pitch('Slider', 85)]), play(2, 1, [pitch('4S Fastball', 95.5), pitch('Sinker', 94)]), play(3, 5, [pitch('4S Fastball', 93), pitch('4S Fastball', 93.4), pitch('Slider', 84)])] };
  const sm = S.pbpSummary(feed, 'mlb'), P1 = sm?.pit?.[101];
  check('pbpExtras: tonight\'s pitcher keeps his primary fastball by inning — iv {1: [286.5, 3], 5: [186.4, 2]}, ivt "4S Fastball" (the sinker is not his primary)', P1 && P1.ivt === '4S Fastball' && JSON.stringify(P1.iv) === JSON.stringify({ 1: [286.5, 3], 5: [186.4, 2] }), P1 && { iv: P1.iv, ivt: P1.ivt });
}

// ===================================================================== wiring
{
  const RS = S.READING_SYSTEM;
  check('READING_SYSTEM: the baseball bullet names STRIKEOUT MATCHUP, WEEKEND VS MIDWEEK, the leash, the bullpen line and the velocity trend', /· Baseball —[^\n]*STRIKEOUT MATCHUP/.test(RS) && /· Baseball —[^\n]*WEEKEND VS MIDWEEK/.test(RS) && /· Baseball —[^\n]*leash/.test(RS) && /· Baseball —[^\n]*likely out or limited/.test(RS) && /· Baseball —[^\n]*fastball down 1\.5\+ mph/.test(RS));
  check('FIX_BUILT: the asks these cover are filed under the built sections', S.fixCover('STARTER LEASH', 'mlb', 1) === 'PITCHING STAFF & PARK' && S.fixCover('BULLPEN FATIGUE', 'ncaabb', 1) === 'PITCHING STAFF & PARK' && S.fixCover('K MATCHUP', 'mlb', 1) === 'STRIKEOUT MATCHUP'
    && S.fixCover('WEEKEND STARTERS', 'ncaabb', 1) === 'WEEKEND VS MIDWEEK' && S.fixCover('VELOCITY DROP', 'mlb', 1) === 'LEFT / RIGHT SPLITS, PITCH MIX & CONTACT' && S.fixCover('STARTER LEASH', 'nba', 1) === null
    && S.fixCover('K MATCHUP', 'ncaabb', 1) === null && S.fixCover('WEEKEND STARTERS', 'mlb', 1) === null && S.fixCover('VELOCITY DROP', 'ncaabb', 1) === null); // (MLB-only and college-only sections)
}
const crashed = Object.values(S.diag.items || {}).filter(it => /reading section crashed|play-by-play reading crashed|Play-by-play detail could not be read/i.test(it.kind)).map(it => `${it.kind}: ${it.detail}`);
check('no reading section crashed along the way', !crashed.length, crashed);
done();
