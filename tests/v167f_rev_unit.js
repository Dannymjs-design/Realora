// 1.67.0 (f) — the NHL: the review's findings, one check each that fails on the build before the fix (checks marked "(guard)" pass there too):
//   f1 hkSpecHtml / hkBoth — Real's team box sends ppo -1 at times (VAN @ ANA, NYI @ COL): unread, never "0 for -1" or "no power plays yet"
//   f2 hkShotHtml — a side's finishing rate only from 10 shots of its own ("1 of 2" below); a play-off 2nd overtime keeps it, a shoot-out never
//   f3 hkOtHtml — the overtime over and level ("End OT", Real's "SO" in period 4): "a shoot-out decides it", never nothing
//   f4 hkKeep / hkPast — a summary built from the period rows (coarse) can't tell an overtime: the box or the play by play says, else unknown
//   f5 hkAfter2 — the 2nd's row of a box read during the 2nd, a goal since: no score after two from it; at the 2nd's end the score itself
//   f6 tests/v167f.js — "the after-two line stays as it was" needs the line there
//   f7 READINGS.html — rebuilt with FACEOFF PACE
//   f8 hkFoLines — a centre Real lists out tonight is named so and his share of the faceoffs goes to those who play
//   f9 slimOld — an NHL reading's `hk` goes with the rest after its review
// Made-up fixtures in Real's own shapes (its labels: sog, pim, pp%, ppo, fo "5/10"); the players' names are invented.
//   node tests/v167f_rev_unit.js     (RP_FILE=<another copy of the script>, RP_V167F=<another copy of tests/v167f.js>, RP_READINGS=<another
//   READINGS.html> run it against those copies)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, fn) => { let ok = false, got; try { const r = fn(); ok = !!r[0]; got = r[1]; } catch (e) { got = `threw: ${String(e && e.message).slice(0, 160)}`; } check(what, ok, got); };
const strip = h => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));

const TEAMS = [{ id: 3, key: 'NYR', name: 'Rangers' }, { id: 4, key: 'PHI', name: 'Flyers' }];
const G = (a, h, period, periodName, min, sec, more = {}) => ({ id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period, periodName, timeRemainingMinutes: min, timeRemainingSeconds: sec,
  awayTeamScore: a, homeTeamScore: h, awayTeamId: 3, homeTeamId: 4, awayTeam: TEAMS[0], homeTeam: TEAMS[1], season: 2026, seasonType: 'regularseason', ...more });
const PARTS = [{ period: 'P1', away: 0.9, home: 1.0 }, { period: 'P2', away: 1.0, home: 1.1 }, { period: 'P3', away: 0.9, home: 1.1 }];
const TS = [{ team: 'NYR', stat: 'Shots on goal', value: 29, low: 24, high: 34 }, { team: 'PHI', stat: 'Shots on goal', value: 27, low: 22, high: 32 }, { team: 'NYR', stat: 'Penalty minutes', value: 8, low: 4, high: 12 }, { team: 'PHI', stat: 'Penalty minutes', value: 9, low: 4, high: 12 }];
const HK = { v: 1, l: { 3: [[6, 1, 0], [3, 1, 0], [4, 2, 2], [3, 2, 0], [4, 4, 0]], 4: [[2, 0, 0], [5, 1, 0], [6, 3, 3], [4, 3, 0], [7, 7, 0]] } };
const REC = (o = {}) => ({ sport: 'nhl', kind: 'pre', at: Date.now() - 3600e3, label: 'NYR @ PHI', names: { a: ['NYR', 'Rangers'], h: ['PHI', 'Flyers'] }, frac: 1, fracRaw: 1,
  pred: { projected_points: { away: 2.8, home: 3.2 }, period_points: PARTS, winner: { team: 'PHI', win_probability: 55 }, team_picks: [], player_props: [], team_stats: TS }, ...o });
const TB = (a, h) => [{ teamId: 3, statValues: sv(a) }, { teamId: 4, statValues: sv(h) }];
const ROWS = (r1, r2, r3 = [null, null]) => [{ sequence: 1, awayTeamScore: r1[0], homeTeamScore: r1[1], label: '1st' }, { sequence: 2, awayTeamScore: r2[0], homeTeamScore: r2[1], label: '2nd' }, { sequence: 3, awayTeamScore: r3[0], homeTeamScore: r3[1], label: '3rd' }];
const NAMES = ['cur', 'ladSt', 'ladPct', 'hkSpecHtml', 'hkShotHtml', 'hkOtHtml', 'hkLeadHtml', 'hkKeep', 'hkFoLines', 'periodSummary', 'slimOld'];
const mk = (store = {}) => load(NAMES, { settings: { minConf: 60, open: true, learn: true }, ...store });
const onScreen = (S, g, rec, o = {}) => { Object.assign(S.cur, { sport: 'nhl', watch: { sport: 'nhl', id: 77 }, key: 'nhl:77', game: g, livePeriods: o.rows || ROWS([0, 0], [0, 0]), liveBox: [], liveTeamBox: o.tb || null, boxAt: o.boxAt || Date.now(), boxMom: o.boxMom || null, finalBox: null, preds: { pre: rec } }); return g; };

// ─────────────────────────────── f1. Real's ppo -1 ───────────────────────────────
{
  const S = mk(), rec = REC(), g = onScreen(S, G(0, 0, 1, '1st', 14, 0), rec);
  T('f1a: VAN @ ANA\'s box (one side\'s ppo -1, nothing else yet): the power plays left out, the penalty minutes kept — never "0 for -1"', () => {
    const h = strip(S.hkSpecHtml(rec, g, TB({ sog: 8, pim: 0, 'pp%': 0, ppo: 0 }, { sog: 2, pim: 0, 'pp%': 0, ppo: -1 }), rec.names)); return [h === 'Penalty minutes 0–0 (the reading 8–9)', h]; });
  T('f1b: NYI @ COL\'s box (ppo -1 and 1 — they add up to 0): never "No power plays yet" while one side has had one', () => {
    const h = strip(S.hkSpecHtml(rec, g, TB({ sog: 2, pim: 2, 'pp%': 0, ppo: -1 }, { sog: 2, pim: 0, 'pp%': 0, ppo: 1 }), rec.names)); return [h === 'Penalty minutes 2–0 (the reading 8–9)', h]; });
  T('f1c: pp% × ppo past the side\'s power plays (a pp% Real wrote wrong): that side\'s goals unread ("?"), never "2 for 1"', () => {
    const h = strip(S.hkSpecHtml(rec, g, TB({ sog: 9, pim: 2, 'pp%': 150, ppo: 1 }, { sog: 7, pim: 2, 'pp%': 0, ppo: 1 }), rec.names)); return [h.startsWith('Power plays NYR ? for 1 · PHI 0 for 1 · penalty minutes 2–2'), h]; });
  T('f1d: (guard) both sides read and both 0: "No power plays yet"', () => {
    const h = strip(S.hkSpecHtml(rec, g, TB({ sog: 3, pim: 0, 'pp%': 0, ppo: 0 }, { sog: 2, pim: 0, 'pp%': 0, ppo: 0 }), rec.names)); return [h === 'No power plays yet · penalty minutes 0–0 (the reading 8–9)', h]; });
}

// ─────────────────────────────── f2. the finishing ───────────────────────────────
{
  const S = mk(), rec = REC({ pred: { ...REC().pred, team_stats: [] } });
  const g1 = onScreen(S, G(1, 1, 1, '1st', 8, 0), rec);
  T('f2a: 2 shots and 8 at 1-1 in the 1st: "scored on 1 of 2 – 1 of 8" — never "50%" beside the league\'s 10%', () => {
    const h = strip(S.hkShotHtml(rec, g1, TB({ sog: 2 }, { sog: 8 }), rec.names)); return [h === 'Shots NYR 2 – PHI 8 · scored on 1 of 2 – 1 of 8 (the league about 10%)', h]; });
  const g2 = onScreen(S, G(1, 2, 1, '1st', 4, 0), rec);
  T('f2b: 2 and 12: the side with 10+ its rate, the other its count ("1 of 2 – 17%")', () => {
    const h = strip(S.hkShotHtml(rec, g2, TB({ sog: 2 }, { sog: 12 }), rec.names)); return [h === 'Shots NYR 2 – PHI 12 · scored on 1 of 2 – 17% (the league about 10%)', h]; });
  const g3 = onScreen(S, G(3, 3, 5, '2OT', 12, 0, { seasonType: 'postseason' }), rec);
  T('f2c: a play-off game\'s second overtime (period 5 — no shoot-out there): the finishing stays', () => {
    const h = strip(S.hkShotHtml(rec, g3, TB({ sog: 40 }, { sog: 38 }), rec.names)); return [h === 'Shots NYR 40 – PHI 38 · scored on 8% – 8% of them (the league about 10%)', h]; });
  const g4 = onScreen(S, G(2, 2, 4, 'SO', 0, 0), rec);
  T('f2d: a regular-season shoot-out Real calls period 4 "SO": no finishing (a shoot-out\'s shots are no shots on goal)', () => {
    const h = strip(S.hkShotHtml(rec, g4, TB({ sog: 30 }, { sog: 28 }), rec.names)); return [h === 'Shots NYR 30 – PHI 28', h]; });
  const g5 = onScreen(S, G(1, 3, 3, '3rd', 10, 0), rec);
  T('f2e: (guard) 10+ each: the rates as before', () => {
    const h = strip(S.hkShotHtml(rec, g5, TB({ sog: 25 }, { sog: 17 }), rec.names)); return [h === 'Shots NYR 25 – PHI 17 · scored on 4% – 18% of them (the league about 10%)', h]; });
}

// ─────────────────────────────── f3. the shoot-out as it begins ───────────────────────────────
{
  const S = mk(), rec = REC();
  const g1 = onScreen(S, G(3, 3, 4, 'End OT', 0, 0), rec);
  T('f3a: a regular-season overtime over at 3-3 ("End OT", 0:00): "a shoot-out decides it" (the tracker\'s card has it settled)', () => [strip(S.hkOtHtml(rec, g1, rec.names)) === 'a shoot-out decides it', S.hkOtHtml(rec, g1, rec.names)]);
  const g2 = onScreen(S, G(3, 3, 4, 'SO', 0, 0), rec);
  T('f3b: …and Real\'s "SO" in period 4', () => [strip(S.hkOtHtml(rec, g2, rec.names)) === 'a shoot-out decides it', S.hkOtHtml(rec, g2, rec.names)]);
  const g3 = onScreen(S, G(2, 2, 4, 'OT', 3, 0), rec);
  T('f3c: (guard) 3:00 of a level overtime left: the 3-on-3 line as before', () => { const h = strip(S.hkOtHtml(rec, g3, rec.names)); return [/^3-on-3 overtime: a shoot-out ~\d+% \(no goal in what is left of it\)$/.test(h), h]; });
  const g4 = onScreen(S, G(2, 2, 4, 'OT', null, null), rec);
  T('f3d: (guard) an overtime with no clock from Real yet: never "a shoot-out decides it"', () => [strip(S.hkOtHtml(rec, g4, rec.names)) !== 'a shoot-out decides it', S.hkOtHtml(rec, g4, rec.names)]);
}

// ─────────────────────────────── f4. hkKeep's overtimes from coarse summaries ───────────────────────────────
{
  const S = mk(), game = { id: 77, sport: 'nhl', status: 'scheduled', awayTeamId: 3, homeTeamId: 4, awayTeam: TEAMS[0], homeTeam: TEAMS[1], dateTime: '2026-12-17T00:30:00.000Z', season: 2026, seasonType: 'regularseason' };
  // three of NYR's games level after two that went to overtime (1-1, 0-0, 1-1, OT 1-0): summarised from Real's period rows (periodSummary)
  const past = k => ({ id: 500 + k, sport: 'nhl', status: 'final', isClosed: true, awayTeamId: 3, homeTeamId: 9, awayTeamScore: 3, homeTeamScore: 2, period: 4, periodName: 'Final/OT', dateTime: new Date(Date.UTC(2026, 11, 10 + k)).toISOString() });
  const stats = { gameBoxScore: { periods: [{ sequence: 1, label: '1st', awayTeamScore: 1, homeTeamScore: 1 }, { sequence: 2, label: '2nd', awayTeamScore: 0, homeTeamScore: 0 }, { sequence: 3, label: '3rd', awayTeamScore: 1, homeTeamScore: 1 }, { sequence: 4, label: 'OT', awayTeamScore: 1, homeTeamScore: 0 }], teamBoxScores: TB({ sog: 30 }, { sog: 28 }) }, playerBoxScores: [] };
  const D = deep => { const sums = {}, d = { game, teamIds: [3, 4], teamData: [], teamFeeds: [], deep: {}, flow: { perTeam: { 3: [501, 502, 503], 4: [] }, sums } };
    for (const k of [1, 2, 3]) { sums[500 + k] = S.periodSummary(stats, past(k), 'nhl'); if (deep) d.deep[500 + k] = stats; } return d; };
  T('f4a: their boxes read in full (an "OT" row): the level bucket says all 3 went to overtime', () => { const k = S.hkKeep(D(true)), x = k && k.l && k.l[3] && k.l[3][2]; return [JSON.stringify(x) === '[3,3,3]', x]; });
  T('f4b: from the summaries alone (they keep regulation\'s labels only): overtimes unknown — null, never a low count of 0', () => { const k = S.hkKeep(D(false)), x = k && k.l && k.l[3] && k.l[3][2]; return [!!x && x[0] === 3 && x[1] === 3 && x[2] === null, x]; });
  const tile = deep => { const S2 = mk(), k = S2.hkKeep(D(deep)), rec = REC({ hk: k && { ...k, l: { ...k.l, 4: HK.l[4] } } }), g = onScreen(S2, G(1, 1, 3, '3rd', 10, 0), rec, { rows: ROWS([1, 0], [0, 1]) }); return strip(S2.hkLeadHtml(rec, g, rec.names)); };
  T('f4c: …the Winner tile at 1-1 after two then says so: "won all 3 (3 went to overtime)"', () => { const h = tile(true); return [/^Level after two \(1-1\) — NYR level after two in 3 of its last 3 — won all 3 \(3 went to overtime\) · PHI level/.test(h), h]; });
  T('f4d: (guard) …and from the summaries alone, no overtime count for NYR (unknown says nothing)', () => { const h = tile(false); return [/^Level after two \(1-1\) — NYR level after two in 3 of its last 3 — won all 3 · PHI level in 6 of its last 24 — won 3 \(3 went to overtime\)$/.test(h), h]; });
}

// ─────────────────────────────── f5. the score after two from an old box ───────────────────────────────
{
  const S = mk(), rec = REC({ hk: HK });
  const W = g => JSON.stringify([g.period, g.periodName, g.timeRemainingMinutes, g.timeRemainingSeconds, null, null, null, g.status, `${g.awayTeamScore}-${g.homeTeamScore}`]);
  const at2 = G(1, 1, 2, '2nd', 10, 0);
  {
    const rows = ROWS([1, 0], [0, 1]), g = onScreen(S, G(2, 1, 3, '3rd', 15, 0), rec, { rows, boxAt: Date.now() - 10 * 60e3 });
    T('f5a: back on the tab in the 3rd at 2-1, the rows a box read at 10:00 of the 2nd (1-1), 10 minutes old, no moment kept for them: nothing — never "Level after two"', () => [S.hkLeadHtml(rec, g, rec.names) === '', strip(S.hkLeadHtml(rec, g, rec.names))]);
  }
  {
    const rows = ROWS([1, 0], [0, 1]), at = Date.now() - 30e3, g = onScreen(S, G(2, 1, 3, '3rd', 19, 30), rec, { rows, boxAt: at, boxMom: { at, key: 'nhl:77', where: W(at2), rows: { per: rows, where: W(at2) } } });
    T('f5b: the same rows from a fresh box read during the 2nd (its own moment kept), a goal since: nothing (rowsBehind — the goal may be the 2nd\'s)', () => [S.hkLeadHtml(rec, g, rec.names) === '', strip(S.hkLeadHtml(rec, g, rec.names))]);
  }
  {
    const rows = ROWS([1, 0], [0, 1], [0, 0]), at = Date.now() - 10 * 60e3, at3 = G(1, 1, 3, '3rd', 18, 0), g = onScreen(S, G(2, 1, 3, '3rd', 6, 0), rec, { rows, boxAt: at, boxMom: { at, key: 'nhl:77', where: W(at3), rows: { per: rows, where: W(at3) } } });
    T('f5c: (guard) rows of a box read in the 3rd (the 2nd over), old, a goal since: the score after two stands', () => { const h = strip(S.hkLeadHtml(rec, g, rec.names)); return [/^Level after two \(1-1\) — /.test(h), h]; });
  }
  {
    const rows = ROWS([1, 0], [0, 0]), g = onScreen(S, G(1, 1, 2, '2nd Int', 0, 0), rec, { rows });
    T('f5d: at the 2nd intermission with an earlier box\'s rows (1-0, the late goal not in them): the score itself, 1-1 — never "NYR up 1"', () => { const h = strip(S.hkLeadHtml(rec, g, rec.names)); return [/^Level after two \(1-1\) — /.test(h), h]; });
  }
}

// ─────────────────────────────── f6. the browser test's after-two check ───────────────────────────────
{
  const t = fs.readFileSync(process.env.RP_V167F || path.join(__dirname, 'v167f.js'), 'utf8'), line = t.split('\n').find(x => /the after-two line stays as it was/.test(x)) || '';
  T('f6: (source) tests/v167f.js: "the after-two line stays as it was" needs the line drawn before and after — never undefined === undefined', () => [/R && R\.hkld && R2 && R2\.hkld === R\.hkld/.test(line), line.slice(0, 200)]);
}

// ─────────────────────────────── f7. READINGS.html ───────────────────────────────
{
  const h = fs.readFileSync(process.env.RP_READINGS || path.join(__dirname, '..', 'READINGS.html'), 'utf8');
  T('f7: (source) READINGS.html has FACEOFF PACE (rebuilt from READINGS.md — tools/readings_html.js)', () => [/FACEOFF PACE/.test(h), null]);
}

// ─────────────────────────────── f8. FACEOFF PACE and a centre out tonight ───────────────────────────────
{
  const S = mk(), sk = (tid, id, last, fo) => ({ teamId: tid, position: 'C', playerId: id, player: { id, firstName: 'Alex', lastName: last, displayName: `Alex ${last}` }, statValues: sv({ fo, toi: '15:00' }) });
  const full = (tid, pb) => ({ gameBoxScore: { teamBoxScores: TB({ sog: 30 }, { sog: 28 }) }, playerBoxScores: pb });
  const Gm = { 3: Array.from({ length: 10 }, () => ({ full: full(3, [sk(3, 31, 'Gale', '11/20'), sk(3, 32, 'Hart', '10/18'), sk(3, 33, 'Irwin', '3/6')]) })), 4: Array.from({ length: 10 }, () => ({ full: full(4, [sk(4, 41, 'Kent', '9/16'), sk(4, 42, 'Lowe', '8/17')]) })) };
  const tk = t => (t === 3 ? 'NYR' : 'PHI'), nameOf = p => p && p.displayName, game = { id: 77, sport: 'nhl', status: 'scheduled', awayTeamId: 3, homeTeamId: 4 };
  const L0 = S.hkFoLines({ teamIds: [3, 4], players: { players: [] } }, Gm, { tk, game, nameOf }), L1 = S.hkFoLines({ teamIds: [3, 4], players: { players: [{ id: 31, injuryStatus: 'Out' }] } }, Gm, { tk, game, nameOf });
  const tonight = L => L.find(x => /^Tonight/.test(x)) || '', took = (L, who) => { const m = new RegExp(`Alex ${who} \\(NYR\\) ~([\\d.]+) taken`).exec(tonight(L)); return m ? +m[1] : null; };
  T('f8a: Real lists NYR\'s top centre Out tonight: his line says so ("[Out tonight]")', () => { const l = L1.find(x => /^NYR/.test(x)) || ''; return [/Alex Gale \[Out tonight\] 20\.0 taken/.test(l), l]; });
  T('f8b: …"Tonight" gives him no faceoffs, and names him out', () => [took(L1, 'Gale') === null && /Alex Gale \(NYR\) listed out tonight: his share spread over the others who play/.test(tonight(L1)), tonight(L1)]);
  T('f8c: …his share goes to the centres who play (their taken together what all three took before)', () => {
    const a = [took(L0, 'Gale'), took(L0, 'Hart'), took(L0, 'Irwin')], b = [took(L1, 'Hart'), took(L1, 'Irwin')];
    return [a.every(Number.isFinite) && b.every(Number.isFinite) && b[0] > a[1] && b[1] > a[2] && Math.abs(b[0] + b[1] - (a[0] + a[1] + a[2])) < 0.2, { before: a, after: b }]; });
  T('f8d: (guard) no one out: the lines as before (no "[… tonight]", every centre in "Tonight")', () => [!/tonight\]/.test(L0.join('\n')) && took(L0, 'Gale') > 0 && !/listed out/.test(tonight(L0)), tonight(L0)]);
}

// ─────────────────────────────── f9. slimOld lets an NHL reading's `hk` go ───────────────────────────────
{
  const k = 'pred:nhl:77', now = Date.now(), r = { at: now - 40 * 864e5, sport: 'nhl', kind: 'pre', pred: { summary: 's' }, hk: { v: 1, g: { 901: [9, 230, 257] }, l: HK.l }, graded: { at: now - 31 * 864e5, learned: true, learn: { sv: 1 } } };
  const S = mk({ [k]: JSON.parse(JSON.stringify(r)) });
  T('f9: a reviewed NHL reading 31 days on with `hk` and no lines or combos: slimmed, its `hk` gone, its picks kept', () => { const ok = S.slimOld(k, JSON.parse(JSON.stringify(r)), now), v = S.store[k]; return [ok === true && v && !('hk' in v) && v.pred && v.pred.summary === 's' && !!v.slim, { ok, keys: v && Object.keys(v) }]; });
}

done();
