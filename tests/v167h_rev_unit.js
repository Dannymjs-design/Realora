// 1.67.0 (h) — the review's findings on MLB and college baseball (h1–h8; h9 is the group's own test file, tests/v167h_unit.js). Each
// check fails on the build before the fix (RP_FILE=<that copy> runs it there) unless it is marked "(guard)":
//  · h1 bbInnHtml: the innings against the reading's own rows as a reading has them — I1, F5 and L4 (READING_SYSTEM asks for those), plus
//    I2…I9 when one gives them; an inning with no figure of the reading's never listed;
//  · h2 spGen: no stop point on a baseball pitcher's own line (the tracker spreads his rest over innings his leash won't give him);
//  · h3 bbGone: the game's starter by Real's own mark only (SP, or college's started 1) — never the first pitcher listed; bbPenHtml's
//    "in relief tonight" the same;
//  · h4 bbPitHtml: the way to his usual exit in outs, never a decimal of an inning beside the IP's thirds;
//  · h5 bbInnHtml: Real's rows older than the score (their sum isn't the board's): nothing said;
//  · h6 bbPenHtml: nothing after the final;
//  · h7 slimOld: bbk goes with gen / sgp / biWas;
//  · h8 bbPaHtml: the home side ahead in the 9th bats only if the other side draws level — no trips said.
// Made-up games in Real's shapes (as tests/v167h_unit.js). Plain Node; the real script through _script.js.
//   node tests/v167h_rev_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const NAMES = ['cur', 'view', 'settings', 'diag', 'trackPick', 'tagBets', 'propRow', 'slimOld',
  '~bbGone', '~bbPitHtml', '~bbPaHtml', '~bbPenHtml', '~bbInnHtml', '~spWhole'];
const load = (store = {}) => load0(NAMES, { settings: { minConf: 60, learn: true }, ...store }, FILE ? { file: FILE } : {});
const call = (X, n, ...a) => { let f = null; try { f = X[n]; } catch { f = null; } if (typeof f !== 'function') return undefined; try { return f(...a); } catch (e) { return `THREW ${e && e.message}`; } };
const tryV = f => { try { return f(); } catch (e) { return { err: String((e && e.message) || e).slice(0, 200) }; } };
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/\s+/g, ' ').trim();
const r1 = v => Math.round(v * 10) / 10;

// ===================================================================== fixtures (made up, Real's shapes — as tests/v167h_unit.js)
const A = 11, H = 22, NOW = new Date('2026-06-15T23:05:00Z'), GID = 1;
const T = { [A]: { id: A, key: 'MIL', name: 'Brewers' }, [H]: { id: H, key: 'TB', name: 'Rays' } };
const NM = { a: ['MIL', 'Milwaukee', 'Brewers'], h: ['TB', 'Tampa Bay', 'Rays'] };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const P = (id, name, position, tid = A) => ({ id, displayName: name, firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' '), position, teamId: tid });
const pr = (p, tid, o, x = {}) => ({ playerId: p.id, teamId: tid, player: p, position: x.position ?? p.position, detail: x.detail ?? p.position, started: x.started ?? 0, label: x.label ?? null, statValues: sv(o) });
const ipOf = outs => `${Math.floor(outs / 3)}.${outs % 3}`;
const S1 = P(101, 'J. Misiorowski', 'SP'), R0 = P(201, 'A. Uribe', 'RP'), TBSP = P(301, 'D. Rasmussen', 'SP', H);
const PCS = [86, 94, 101, 88, 97, 92, 99, 90], OUTS = [17, 18, 20, 16, 19, 18, 20, 17];
const PPI = (3 * PCS.reduce((a, v) => a + v, 0)) / OUTS.reduce((a, v) => a + v, 0);
const BBK = {
  v: 1,
  lk: [{ id: '101', s: 'a', nm: 'J. Misiorowski', fn: 'J.', ln: 'Misiorowski', why: 'a key player', n: 8, ex: 93, lo: 90, hi: 98, ppi: r1(PPI), six: 5, xo: 18.2 }],
  pen: { a: { out: [['A. Uribe', '12 yesterday, 15 2 days ago']], lim: [['J. Romero', '22 yesterday']], rest: [['G. Mears', 2.95]], lev: [], whole: 3.7, avail: 4.48 },
    h: { out: [], lim: [['K. Kelly', '24 yesterday']], rest: [['P. Fairbanks', 2.4]], lev: [['P. Fairbanks', 'ok', 4, '']], whole: 3.2, avail: 3.3 } },
  park: [7, 9], wx: ['Dome 72F'],
};
const tp = (market, pick, team, conf) => ({ market, pick, team, counts: 'score', confidence: conf, reason: 'r' });
const pp = (player, market, pick, line, conf) => ({ player, market, pick, line, confidence: conf, reason: 'r' });
// the rows a baseball reading has (READING_SYSTEM: "I1", "F5", "L4"): the 1st 1.1, the first five 4.6, the last four 3.8
const INN = [{ period: 'I1', away: 0.5, home: 0.6 }, { period: 'F5', away: 2.4, home: 2.2 }, { period: 'L4', away: 2.0, home: 1.8 }];
const preRec = (o = {}) => ({ sport: 'mlb', at: +NOW - 3 * 3600e3, kind: 'pre', names: NM, frac: 1, fracRaw: 1, live: null, label: 'MIL @ TB', bar: 60, bbk: BBK,
  pred: { projected_points: { away: 4.6, home: 4.3 }, winner: { team: 'MIL', win_probability: 55 }, period_points: INN, team_picks: [tp('Total Runs', 'Under 10.5', 'game', 70)],
    player_props: [pp('J. Misiorowski', 'Strikeouts', 'over', '6.5', 66), pp('F. Hollis', 'Total Bases', 'over', '1.5', 62)] }, ...o });
const live = (per, pn, a, h, x = {}) => ({ id: GID, sport: 'mlb', status: 'inprogress', isClosed: false, period: per, periodName: pn, awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], awayTeamScore: a, homeTeamScore: h, seasonType: 'regularseason', ...x });
const rows = sc => sc.map(([a, h], k) => ({ label: String(k + 1), sequence: k + 1, awayTeamScore: a, homeTeamScore: h }));
const onScreen = (X, g, rec, box = [], per = []) => { Object.assign(X.cur, { sport: 'mlb', key: `mlb:${GID}`, gameId: GID, game: g, gameAt: Date.now(), watch: { id: GID, sport: 'mlb' }, preds: { pre: rec, live: null, half: null, live2: null }, data: rec, phase: 'done', liveBox: box, liveTeamBox: [], liveInjuries: [], livePeriods: per, boxAt: Date.now() }); };
const bat = (p, tid, slot, ab, bb = 0, h = 0) => pr(p, tid, { 'h/ab': `${h}/${ab}`, r: 0, rbi: 0, tb: h, hr: 0, sb: 0, bb, so: 0 }, { detail: String(slot), position: 'CF' });
const pit = (p, tid, outs, pc, o = {}) => pr(p, tid, { ip: ipOf(outs), 'p-st': `${pc}-${Math.round(pc * 0.64)}`, h: o.h ?? 3, bb: o.bb ?? 1, k: o.k ?? 5, er: o.er ?? 1, era: o.era ?? '3.00' }, { detail: o.sp === false ? 'P' : 'SP', position: o.sp === false ? 'P' : 'SP' });
const MB = ['A. Calloway', 'B. Dunmore', 'C. Easton', 'D. Fairweather', 'E. Galvan', 'F. Hollis', 'G. Ingram', 'H. Jessup', 'I. Kettering'].map((n, k) => P(901 + k, n, 'CF', A));
const TBN = ['K. Arroyo', 'L. Baird', 'M. Castro', 'N. Diaz', 'O. Ellis', 'Q. Frost', 'R. Gomez', 'S. Hart', 'U. Ivers'].map((n, k) => P(951 + k, n, 'CF', H));
const milNine = () => MB.map((p, k) => (k < 5 ? bat(p, A, k + 1, k === 0 ? 1 : 2, k === 0 ? 1 : 0, k === 2 ? 1 : 0) : bat(p, A, k + 1, 1)));
// TB after eight innings at the plate (24 outs, 30 trips): spots 1–3 up four times, 4–9 three — the 4th spot up next
const tbNine = () => TBN.map((p, k) => bat(p, H, k + 1, k < 3 ? 4 : 3));
const P1 = rows([[0, 0], [2, 0], [0, 0], [0, 1]]);

// ===================================================================== h1: the innings against the reading's own I1 / F5 / L4
{
  const X = load(), rec = preRec(); X.tagBets(rec.pred, NM, 'mlb');
  onScreen(X, live(5, 'Top 5th', 2, 1), rec, [], P1.concat(rows([[null, null]]).map(q => ({ ...q, label: '5', sequence: 5 }))));
  const a = strip(call(X, 'bbInnHtml', X.cur.game));
  check('h1a: the top of the 5th, a reading with I1 / F5 / L4: only what the reading has a figure for — "By inning: 1st 0 (1.1) · first 5: 3 through the 4th (the reading\'s 4.6 for the five)" (no bare 2nd / 3rd / 4th)',
    a === "By inning: 1st 0 (1.1) · first 5: 3 through the 4th (the reading's 4.6 for the five)", a);
  onScreen(X, live(5, 'End 5th', 4, 1), rec, [], rows([[0, 0], [2, 0], [0, 0], [0, 1], [2, 0]]));
  const e5 = strip(call(X, 'bbInnHtml', X.cur.game));
  check('h1b: the end of the 5th: "By inning: 1st 0 (1.1) · first 5: 5 (the reading\'s 4.6)" (no bare 5th)', e5 === "By inning: 1st 0 (1.1) · first 5: 5 (the reading's 4.6)", e5);
  onScreen(X, live(7, 'End 7th', 6, 2), rec, [], rows([[0, 0], [2, 0], [0, 0], [0, 1], [2, 0], [1, 0], [1, 1]]));
  const e7 = strip(call(X, 'bbInnHtml', X.cur.game));
  check('h1c: from the 6th the last four against L4: "… · first 5: 5 (the reading\'s 4.6) · innings 6–7: 3 (the reading\'s 3.8 for the last four)"',
    e7 === "By inning: 1st 0 (1.1) · first 5: 5 (the reading's 4.6) · innings 6–7: 3 (the reading's 3.8 for the last four)", e7);
  onScreen(X, live(7, 'Top 7th', 5, 1), rec, [], rows([[0, 0], [2, 0], [0, 0], [0, 1], [2, 0], [1, 0], [null, null]]));
  const t7 = strip(call(X, 'bbInnHtml', X.cur.game));
  check('h1d: one inning of the four: "… · the 6th: 1 (the reading\'s 3.8 for the last four)"', /· the 6th: 1 \(the reading's 3\.8 for the last four\)$/.test(t7), t7);
  onScreen(X, live(10, 'Top 10th', 4, 4), rec, [], rows([[0, 0], [2, 0], [0, 0], [0, 1], [0, 0], [1, 0], [0, 1], [0, 0], [1, 2], [null, null]]));
  const x10 = strip(call(X, 'bbInnHtml', X.cur.game));
  check('h1e: extra innings: the last four whole — "· innings 6–9: 5 (the reading\'s 3.8)"', /· first 5: 3 \(the reading's 4\.6\) · innings 6–9: 5 \(the reading's 3\.8\)$/.test(x10), x10);
  // a reading that does give I2…I9 (with no L4: summed from I6–I9)
  const full = preRec({ pred: { ...rec.pred, period_points: Array.from({ length: 9 }, (_, k) => ({ period: `I${k + 1}`, away: 0.5, home: k === 0 ? 0.6 : 0.4 })).concat([{ period: 'F5', away: 2.4, home: 2.2 }]) } });
  onScreen(X, live(5, 'Top 5th', 2, 1), full, [], P1);
  const f4 = strip(call(X, 'bbInnHtml', X.cur.game));
  check('h1f: (guard) a reading with every inning: as before — "By inning: 1st 0 (1.1) · 2nd 2 (0.9) · 3rd 0 (0.9) · 4th 1 (0.9) — through the 4th: 3 runs, the pre-game reading had 3.8 by then (0.8 behind it) · first 5: …"',
    f4 === "By inning: 1st 0 (1.1) · 2nd 2 (0.9) · 3rd 0 (0.9) · 4th 1 (0.9) — through the 4th: 3 runs, the pre-game reading had 3.8 by then (0.8 behind it) · first 5: 3 through the 4th (the reading's 4.6 for the five)", f4);
  onScreen(X, live(7, 'End 7th', 6, 2), full, [], rows([[0, 0], [2, 0], [0, 0], [0, 1], [2, 0], [1, 0], [1, 1]]));
  const f7 = strip(call(X, 'bbInnHtml', X.cur.game));
  check('h1g: …and its last four summed from I6–I9 when it has no L4: "· innings 6–7: 3 (the reading\'s 3.6 for the last four)"', /— through the 7th: 8 runs, the pre-game reading had 6\.5 by then \(1\.5 ahead of it\) · first 5: 5 \(the reading's 4\.6\) · innings 6–7: 3 \(the reading's 3\.6 for the last four\)$/.test(f7), f7);
  onScreen(X, live(2, 'Top 2nd', 0, 0), full, [], rows([[0, 0]]));
  const f1 = strip(call(X, 'bbInnHtml', X.cur.game));
  check('h1h: after the 1st alone no "through the 1st" (the 1st says it): "By inning: 1st 0 (1.1) · first 5: 0 through the 1st …"', f1 === "By inning: 1st 0 (1.1) · first 5: 0 through the 1st (the reading's 4.6 for the five)", f1);
}

// ===================================================================== h2: no stop point on a baseball pitcher's own line
{
  const X = load(), rec = preRec(); X.tagBets(rec.pred, NM, 'mlb');
  // the top of the 5th: S1 at 5 K, 61 pitches, 14 outs — his usual exit ~93 leaves him about 7 more outs, the stop point would name the 7th and 8th
  onScreen(X, live(5, 'Top 5th', 2, 1), rec, [pit(S1, A, 14, 61, { h: 3, bb: 1, k: 5 }), ...milNine(), pit(TBSP, H, 13, 70)], P1);
  const k = call(X, 'spWhole', rec.pred.player_props[0], true, rec);
  check('h2a: a starter\'s Strikeouts Over 6.5: no stop point (none of "after the 7th / 8th" — innings his leash won\'t give him)', !k, strip(k));
  const tot = strip(call(X, 'spWhole', rec.pred.team_picks[0], false, rec) || '');
  check('h2b: (guard) the game\'s total keeps its stop point', /^Stop point \(by this reading's numbers\) ?: under an even chance if the game has \d+\+ runs after the 6th/.test(tot), tot);
  check('h2c: the rule in spGen, by the pitcher\'s own row and a pitching market', /SP_RUNS\.test\(sp\) && statMap\(bx\.statValues\)\.ip != null && BB_PIT_MK\.test\(String\(t\.market \|\| ''\)\)\) return null/.test(SRC));
}

// ===================================================================== h3: the game's starter by Real's own mark only
{
  const X = load(), rec = preRec(); X.tagBets(rec.pred, NM, 'mlb');
  const RS = P(202, 'R. Relief', 'P'), ST = P(203, 'S. Starter', 'P');
  // a box with no starter mark (every pitcher 'P', started 0), the reliever pitching now listed first
  const rel = pr(RS, A, { ip: '1.1', 'p-st': '22-14', h: 1, bb: 0, k: 2, er: 0 }, { detail: 'P', position: 'P' }), st = pr(ST, A, { ip: '5.0', 'p-st': '80-52', h: 4, bb: 2, k: 6, er: 2 }, { detail: 'P', position: 'P' });
  const box = [rel, st];
  check('h3a: no mark in the box: the reliever pitching now is never "out of the game"', call(X, 'bbGone', rel, box, 'mlb', 'Strikeouts') === null, call(X, 'bbGone', rel, box, 'mlb', 'Strikeouts'));
  check('h3b: (guard) …nor the starter who was pulled (none called out with no mark, as before 1.67)', call(X, 'bbGone', st, box, 'mlb', 'Strikeouts') === null, call(X, 'bbGone', st, box, 'mlb', 'Strikeouts'));
  const relR = { ...rel, detail: '', position: '', player: { ...RS, position: 'SP' } }, stR = { ...st, detail: '', position: '' };
  check('h3c: a reliever whose roster card says SP, no mark on tonight\'s rows: never "out of the game"', call(X, 'bbGone', relR, [relR, stR], 'mlb', 'Strikeouts') === null, call(X, 'bbGone', relR, [relR, stR], 'mlb', 'Strikeouts'));
  const st1 = { ...st, started: 1 }, b1 = [rel, st1];
  check('h3d: (guard) college\'s started 1 on the starter: he is out of the game once the reliever has thrown; the reliever never', call(X, 'bbGone', st1, b1, 'ncaabb', 'Strikeouts') === 'out of the game' && call(X, 'bbGone', rel, b1, 'ncaabb', 'Strikeouts') === null);
  // the tracker: the reliever's own Strikeouts Over 2.5 is still priced (not settled at 2)
  const rp = pp('R. Relief', 'Strikeouts', 'over', '2.5', 62);
  onScreen(X, live(7, 'Top 7th', 2, 1), rec, box);
  const tr = tryV(() => X.trackPick(rp, true, rec, X.cur.game, X.cur.liveBox));
  check('h3e: in the tracker the reliever\'s Strikeouts Over 2.5 is still priced, never settled "out of the game"', !!tr && !tr.err && !tr.done && !/out of the game/.test(tr.txt || ''), tr && [tr.p, tr.txt, tr.done]);
  // the Projections tab's "in relief tonight": with no mark nobody can be told from the starter — not said
  onScreen(X, live(7, 'Top 7th', 2, 1), rec, box);
  const pen = strip(call(X, 'bbPenHtml', rec));
  check('h3f: Bullpens tonight with no mark in the box: no "in relief tonight" (the starter is never named in relief)', /^Bullpens tonight/.test(pen) && !/in relief tonight/.test(pen), pen);
  onScreen(X, live(7, 'Top 7th', 2, 1), rec, [rel, { ...st, detail: 'SP', position: 'SP' }]);
  const pen2 = strip(call(X, 'bbPenHtml', rec));
  check('h3g: (guard) with Real\'s SP mark: "in relief tonight: R. Relief 22 pitches"', /MIL — [^]*· in relief tonight: R\. Relief 22 pitches TB — /.test(pen2), pen2);
}

// ===================================================================== h4: the way to his usual exit in outs
{
  const X = load(), rec = preRec(); X.tagBets(rec.pred, NM, 'mlb');
  const kProp = rec.pred.player_props[0], L = BBK.lk[0];
  onScreen(X, live(5, 'Bot 5th', 2, 1), rec, [pit(S1, A, 14, 61, { h: 3, bb: 1, k: 5 })]);
  const outs = n => Math.max(1, Math.round(((93 - n.pc) / ((3 * (n.pc + 2 * L.ppi)) / (n.o + 6))) * 3));
  const h = strip(call(X, 'bbPitHtml', kProp, rec)), o61 = outs({ pc: 61, o: 14 });
  check(`h4a: 61 pitches through 4.2 IP: "… his usual exit ~93 (90–98) → about ${o61} more outs" — never a decimal of an inning`, h === `61 pitches through 4.2 IP · 3rd time through the order (18 batters faced) · his usual exit ~93 (90–98) → about ${o61} more outs`, h);
  onScreen(X, live(6, 'Bot 6th', 2, 1), rec, [pit(S1, A, 17, 90, { h: 4, bb: 2, k: 7 })]);
  const n = strip(call(X, 'bbPitHtml', kProp, rec));
  check('h4b: 90 pitches through 5.2 IP, 3 from his exit: "→ about 1 more out — near it" (never "about 0.2 more innings", which reads as two outs)', /· his usual exit ~93 \(90–98\) → about 1 more out — near it$/.test(n), n);
}

// ===================================================================== h5: Real's rows older than the score — nothing said
{
  const X = load(), rec = preRec(); X.tagBets(rec.pred, NM, 'mlb');
  // TB scored 2 in the bottom of the 4th: the board says 2-2 and the top of the 5th, Real's rows still the box before it (the 4th 0-0)
  onScreen(X, live(5, 'Top 5th', 2, 2), rec, [], rows([[0, 0], [2, 0], [0, 0], [0, 0]]));
  const h = strip(call(X, 'bbInnHtml', X.cur.game));
  check('h5a: the rows add up to 2 with 4 on the board: nothing (no "through the 4th: 2 runs")', h === '', h);
  onScreen(X, live(5, 'Top 5th', 3, 1), rec, [], rows([[0, 0], [2, 0], [0, 0], [0, 1]]));
  check('h5b: a run in the inning in play that Real\'s rows don\'t have yet (3-1 on the board, 2-1 in the rows): nothing', strip(call(X, 'bbInnHtml', X.cur.game)) === '', strip(call(X, 'bbInnHtml', X.cur.game)));
  onScreen(X, live(5, 'Top 5th', 3, 1), rec, [], rows([[0, 0], [2, 0], [0, 0], [0, 1], [1, null]]));
  { const c = strip(call(X, 'bbInnHtml', X.cur.game)); check('h5c: (guard) the inning in play\'s row holding it: said', /^By inning: 1st 0 \(1\.1\)/.test(c) && /first 5: 3 through the 4th/.test(c), c); }
}

// ===================================================================== h6: Bullpens tonight — nothing after the final
{
  const X = load(), rec = preRec();
  onScreen(X, live(9, 'Final', 4, 3, { status: 'closed', isClosed: true }), rec, []);
  const h = strip(call(X, 'bbPenHtml', rec));
  check('h6a: a finished game: no "Bullpens tonight"', h === '', h);
  onScreen(X, live(3, 'Top 3rd', 1, 0), rec, []);
  const done1 = { ...rec, ended: true, graded: { at: +NOW } };
  check('h6b: a reading whose game is over (ended, graded) — another game\'s, or a copy: nothing', strip(call(X, 'bbPenHtml', done1)) === '', strip(call(X, 'bbPenHtml', done1)));
  check('h6c: (guard) in play: still there', /^Bullpens tonight/.test(strip(call(X, 'bbPenHtml', rec))));
}

// ===================================================================== h7: slimOld lets bbk go
{
  const DAY = 864e5, now = Date.now();
  const rd = { at: now - 50 * DAY, ver: '1.67.0', kind: 'pre', sport: 'mlb', pred: { team_picks: [], player_props: [], player_projections: [] }, gen: { team: [{ market: 'Total', pick: 'Over 8.5', confidence: 60 }], props: [] },
    bbk: BBK, graded: { at: now - 40 * DAY, picks: [], learned: 1, learn: { sv: 1 } } };
  const store = { 'pred:mlb:1': JSON.parse(JSON.stringify(rd)) };
  const X = load(store);
  const ok = call(X, 'slimOld', 'pred:mlb:1', store['pred:mlb:1'], now);
  const v = X.store['pred:mlb:1'];
  check('h7a: a baseball reading slimmed 30 days after its review lets bbk go with gen and sgp', ok === true && !!v && !v.gen && !('bbk' in v) && !!v.slim, v && { ok, bbk: 'bbk' in v, gen: !!v.gen });
}

// ===================================================================== h8: the home side ahead in the 9th
{
  const X = load(), rec = preRec(); X.tagBets(rec.pred, NM, 'mlb');
  const t6 = pp('Q. Frost', 'Hits', 'over', '0.5', 60); // (TB's 6th hitter — two from up)
  const box = () => [...tbNine(), pit(S1, A, 24, 101), ...milNine(), pit(TBSP, H, 24, 99)];
  onScreen(X, live(9, 'Top 9th', 3, 5), rec, box());
  const h = strip(call(X, 'bbPaHtml', t6, rec));
  check('h8a: the top of the 9th, TB (home) up 5-3: "Batting 6th · 3 trips to the plate so far · 2 batters ahead of him · TB bats in the 9th only if MIL draws level" — no trips to come said',
    h === 'Batting 6th · 3 trips to the plate so far · 2 batters ahead of him · TB bats in the 9th only if MIL draws level', h);
  onScreen(X, live(9, 'Top 9th', 5, 5), rec, box());
  const tie = strip(call(X, 'bbPaHtml', t6, rec));
  check('h8b: (guard) level in the 9th: TB bats — "… about N more trip (TB: 3 outs left)"', /^Batting 6th · 3 trips to the plate so far · 2 batters ahead of him · about [\d.]+ more trips? \(TB: 3 outs left\)$/.test(tie), tie);
  onScreen(X, live(9, 'Top 9th', 3, 5), rec, box());
  const mil = strip(call(X, 'bbPaHtml', pp('F. Hollis', 'Total Bases', 'over', '1.5', 62), rec));
  check('h8c: (guard) the side behind in the top of the 9th keeps its outs: "(MIL: 3 outs left)"', /\(MIL: 3 outs left\)$/.test(mil), mil);
}
done();
