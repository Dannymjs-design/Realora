// 1.67.0 (m2) — the watch of one NBA game followed through the panel (LAL @ MIN, Dec 16 2026, LAL 121-118): each finding a check that
// fails on the build before the fix. The game's numbers are the watch's own (the reading's kept model, the score at each moment, Real's
// final game object); the readings, boxes and the rest are made up here.
//   D1 the Spread tile's "scoring model now": a 2-minute run swung the margin twice the score's own (11-0 → MIN −21.6)
//   D2 the Live list's head: "is replaced by the next line at your bar" while five questions left with nothing in their place
//   D3 Wait for the drop: "On track for 135.5 … (116.1 → 135.4)" — two figures for one number in one line
//   D4 the Projections tab in play: "9.5/9.4" threes (made over the reading's attempts, Real's box 7/10)
//   D5 a combo card in play: "Most likely to break it" on a leg at 99% now, the ties at the reading's projected score
//   D7 "Winner After 3 Quarters LAL" and "LAL to Lead After 3rd Quarter Yes": one bet, two cards, two chances
//   D8 the review's 20-minute settle wait skipped by Real's old `updatedAt`
//   D9 the Live list at "End Q4" 121-118 (Real still in progress): WON · 75 and no lost list
//   D10 📈's Stored line, measured before the review landed, said "0 reviewed" under "NBA 1 graded reading"
//   the review of (m2) — each a check that fails on (m2) before it (RP_FILE=<(m2) as first committed>):
//   R1 D4's attempts left out of a projected player with an empty box line, or not in the box yet ("0.8" beside the others' "x/y")
//   R2 D2's "the Spread tile names its first line at your bar" for MIN's moneyline while the tile followed LAL
//   R3 D7 missed the 3-way wordings ("3-Way Winner After 2 Periods", "(3-Way)", "Result After 2 Periods"): still two cards
//   node tests/v167m2_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 1.67.0 before (m2); a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
/** A check whose body may throw (a name the copy lacks): a throw is WRONG, with its message. f → [ok, got]. */
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const TA = async (what, f) => { let r; try { r = await f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 44, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener() {}, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const stubDoc = () => { const root = mkEl(); return { createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} } }; };

// ── the game: LAL @ MIN (Real's ids), the reading's names as the watch saved them ──
const GID = 24257, A = 27, H = 16, NM = { a: ['LAL', 'Los Angeles Lakers', 'Los Angeles', 'Lakers'], h: ['MIN', 'Minnesota Timberwolves', 'Minnesota', 'Wolves'] };
const TIP = Date.now() - 3 * 3600e3, DT = new Date(TIP).toISOString();
const game = (per, mm, ss, a, h, x = {}) => ({ id: GID, sport: 'nba', season: 2027, status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: A, homeTeamId: H, awayTeam: { id: A, key: 'LAL', name: 'Lakers' }, homeTeam: { id: H, key: 'MIN', name: 'Timberwolves' },
  period: per, periodName: String(per), timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h, ...x });
const TP = (market, pick, confidence, x = {}) => ({ market, pick, confidence, reason: 'r', against: 'a', ...x });
// the pre-game reading's own team picks, as the watch's reading had them (the ones these checks read)
const PICKS = () => [TP('Moneyline', 'MIN', 61, { team: 'MIN', counts: 'score' }), TP('Spread', 'MIN -1.5', 56, { team: 'MIN', counts: 'score' }), TP('Total Points', 'Under 231.5', 50, { team: 'game', counts: 'score' }),
  TP('1st Half Spread', 'MIN +2.5', 73, { team: 'MIN', counts: 'score' }), TP('LAL Team Total', 'Over 109.5', 66, { team: 'LAL', counts: 'score' }), TP('Game Goes to Overtime', 'No', 94, { team: 'game', counts: 'score' })];
// the reading's kept model (mk) — the watch's own: each side's pre-game rate and the scoring shape
const MK = { v: 1, s: 'h', a: 112.191, h: 113.821, g: [0, 0.063, 0.125, 0.188, 0.25, 0.313, 0.375, 0.438, 0.5, 0.563, 0.625, 0.688, 0.75, 0.813, 0.875, 0.938, 1], n: 0 };
const preRec = (S, picks = PICKS(), x = {}) => {
  const pred = { summary: 's', winner: { team: 'MIN', win_probability: 61, projected_score: 'LAL 112 - MIN 114' }, projected_points: { away: 112.2, home: 113.8 }, poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'],
    player_props: [], player_projections: [], team_picks: picks, ...(x.pred || {}) };
  S.tagBets(pred, NM, 'nba');
  return { at: TIP - 2 * 3600e3, ver: 'test', kind: 'pre', sport: 'nba', label: 'LAL @ MIN', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null, start: DT, mk: MK, pred, ...(x.rec || {}) };
};
const onScreen = (S, rec, g, x = {}) => Object.assign(S.cur, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: g, sport: 'nba', phase: 'done', key: `nba:${GID}`, liveBox: [], liveTeamBox: [], livePeriods: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, ...x });

// ── D1. the scoring model's split: the score's own, never twice it ──
{
  const S = load(['mdlHoops', 'fracLeftRaw', 'hoopsRest', 'ANCH']);
  const at = (p, m, s, a, h) => { const g = { period: p, periodName: String(p), timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, status: 'inprogress' }, v = S.mdlHoops(MK, g, 'nba'), fl = S.fracLeftRaw(g, 'nba');
    return { mg: v.h - v.a, tot: v.final, base: (h + MK.h * fl) - (a + MK.a * fl) }; };
  T('D1. LAL 11-0 with 10:03 of the 1st left: "scoring model now" has MIN about 10 down — the score and the reading\'s rest put it 9.4 (it said 21.6)', () => { const r = at(1, 10, 3, 11, 0); return [Math.abs(r.mg - r.base) < 2.5, r]; });
  T('D1. …0-11 the other way: MIN about 13 up, not 24.6', () => { const r = at(1, 10, 3, 0, 11); return [Math.abs(r.mg - r.base) < 2.5, r]; });
  T('D1. …37-19 with 3:58 left in the 1st (the watch\'s s25): about 18, not 31.8', () => { const r = at(1, 3, 58, 37, 19); return [Math.abs(r.mg - r.base) < 2.5, r]; });
  T('D1. …60-50 at the half: about 9.8, not 13.2', () => { const r = at(3, 12, 0, 60, 50); return [Math.abs(r.mg - r.base) < 1.5, r]; });
  // (1.79.0: the level is anchored — Actual + shrunk pace × shrunk points a possession, hoopsRest — and with no team box on hand, as here, the
  //  pre-game rate alone: 228.4 at 11-0, 244.4 at 37-19, 223.6 at 60-50, where raw pace at 40 minutes of prior had 230.0, 259.3 and 222.2)
  T('D1. the total is what is banked plus the pre-game rate over the time left (228.4 at 11-0, 244.4 at 37-19, 223.6 at 60-50 — within half a point; raw pace had 259.3 at 37-19)', () => { const t = [at(1, 10, 3, 11, 0).tot, at(1, 3, 58, 37, 19).tot, at(3, 12, 0, 60, 50).tot]; return [Math.abs(t[0] - 228.4) < 0.5 && Math.abs(t[1] - 244.4) < 0.5 && Math.abs(t[2] - 223.6) < 0.5, t]; });
  T('(guard) D1. late and close the margin is the score\'s (100-98 with 2:00 left: LAL by 2)', () => { const r = at(4, 2, 0, 100, 98); return [Math.abs(r.mg + 2) < 0.3, r]; });
  // (1.79.0: HOOPS_SPLIT — the split on a tenth of raw pace's weight — is gone with it: each side's own points a possession at ANCH.tot's mdl.s,
  //  none listed for the NBA and the WNBA — the pre-game split as it is; both steps call the one hoopsRest)
  T('D1. hoopsModel\'s in-game step and the tile\'s share one step (hoopsRest), its split never moved by the NBA\'s and the WNBA\'s score', () => [typeof S.hoopsRest === 'function' && !!S.ANCH && S.ANCH.tot.nba.mdl.s === undefined && S.ANCH.tot.wnba.mdl.s === undefined && (SRC.match(/\{ ra, rh, w, how \} = hoopsRest\(sc, expA, expH, share, el, M, sport, /g) || []).length === 2, 'source']);
}

// ── D2. the Live list's head says a question that leaves, and where a winner or spread is ──
{
  const S = load(['tagBets', 'mount', 'cur', 'view', 'lbBuild', 'lbHtml', 'lbSeenOf', 'ladSpread'], { settings: { totalsHigh: false, minConf: 60, open: true, learn: true } }, { doc: stubDoc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });
  S.mount();
  const rec = preRec(S);
  onScreen(S, rec, game(1, 3, 58, 37, 19));
  let tile = ''; try { tile = txt(S.ladSpread(rec, null)?.html); } catch (e) { tile = `threw ${e.message}`; }
  S.view.tab = 'team'; S.view.userTab = true; S.view.lmode = null;
  let h = '', B = null; try { S.lbSeenOf(S.cur.key).clear(); h = txt(S.lbHtml(false)); B = S.lbBuild(false); } catch (e) { h = `threw ${e.message}`; }
  const below = (B?.drop || []).filter(x => x.why === 'below').map(x => x.q);
  T('(guard) D2. LAL 37-19 with 3:58 left in the 1st: Moneyline MIN (read at 61%) left the list with no line of it at the bar', () => [below.some(q => /^T\|moneyline\|game/.test(q)) && !/Moneyline/.test(h.replace(/^[^]*?Live ·[^.]*\./, '').split('No line of these at your bar now')[0] /* (1.84.45: the grey row under the list, below) */), below]);
  T('D2. …the head says so: the question has no line at your bar now — since 1.84.45 it stays under the list, in grey, with its chance now (R-023; the owner, Dec 25 2026: "The line you were shown stays")', () => [/where its question has one \((?:one question has|\d+ questions have) none now, in grey under the list/.test(h) && /No line of these at your bar now .*Moneyline MIN \d+% now, \d+% when read/.test(h), h.slice(0, 500)]);
  // R2 (the review): with no MIN spread shown, the Spread tile follows the side on track — LAL's lines; MIN's moneyline is never sent to it
  T('(guard) R2. …the Spread tile there follows LAL, the side on track (no MIN spread shown): "LAL −N … ← the first line at your 60% bar now"', () => [/^LAL up 18\b/.test(tile) && /LAL −\d+\.5 \d+% Named at 3:58, \d+%/ /* (1.84.24: the line says when it was named — the owner, Dec 25 2026: "'Named at 7:10: Under 254.5, 93%. Now 88%.'") */.test(tile) && !/MIN [+−]\d/.test(tile), tile.slice(0, 300)]);
  T('R2. …so the head names the tile\'s side for a winner or spread of the whole game: "the first line at your bar for LAL, not MIN" (it sent MIN\'s moneyline to the tile: "names its first line at your bar")', () => [/a winner or spread of the whole game: the Spread tile names the first line at your bar for LAL, not MIN\)/.test(h) && !/the Spread tile names its first line at your bar/.test(h), h.slice(0, 520)]);
  onScreen(S, rec, game(1, 9, 0, 8, 16));
  let h0 = '', B0 = null; try { S.lbSeenOf(S.cur.key).clear(); h0 = txt(S.lbHtml(false)); B0 = S.lbBuild(false); } catch (e) { h0 = `threw ${e.message}`; }
  T('(guard) D2. MIN 16-8 in the 1st (every question with a line at the bar): the head as before, no such words', () => [!(B0?.drop || []).some(x => x.why === 'below') && /is replaced by the next line at your bar, won picks shrink to the top/.test(h0) && !/none now/.test(h0), [h0.slice(0, 300), (B0?.drop || []).map(x => x.q)]]);
  // a MIN spread shown (MIN +24.5, read at 70%) — the tile follows MIN, so MIN's moneyline is sent to it (D2's own words; R2's guard: it
  //  passes on (m2) before the review, as the words came in with D2)
  const recS = preRec(S, [...PICKS(), TP('Spread', 'MIN +24.5', 70, { team: 'MIN', counts: 'score' })]);
  onScreen(S, recS, game(1, 3, 58, 37, 19), { key: `nba:${GID}s` }); // (1.84.24: a game of its own — the side named above is the game's until it ends)
  let hS = '', tS = ''; try { S.lbSeenOf(S.cur.key).clear(); hS = txt(S.lbHtml(false)); tS = txt(S.ladSpread(recS, 'h')?.html); } catch (e) { hS = `threw ${e.message}`; }
  T('R2. …predHtml0 hands the Live list the Spread tile it drew (its side, its line at the bar), its hint by the one rule (spreadHintOf)', () => [/lbHtml\(false, \(n, of\) => findLine\(n, of, 'line', 'lines', 'team'\), LS\)/.test(SRC) && /const spHint = ladOn \? spreadHintOf\(r, TP, inWin\) : null;/.test(SRC), 'source']);
  T('D2. …a MIN spread shown (MIN +24.5): the tile follows MIN — "MIN +N … ← the first line at your 60% bar now" — and the head sends Moneyline MIN to it', () => [/MIN \+\d+\.5 \d+% Named (?:at 3:58|before the game), \d+%/.test(tS) && /a winner or spread of the whole game: the Spread tile names its first line at your bar\)/.test(hS), [hS.slice(0, 520), tS.slice(0, 200)]]);
}

// ── D3. Wait for the drop's projection to one decimal, as the tile's head and the trend ──
{
  const S = load(['scalpNum']);
  T('D3. "On track for 249.8" on the strip, as the Total tile\'s head says it (it said 250.0); 135.4 stays 135.4 (it said 135.5)', () => [S.scalpNum(249.8) === '249.8' && S.scalpNum(135.4) === '135.4', [S.scalpNum(249.8), S.scalpNum(135.4)]]);
  T('(guard) D3. a small number to one decimal as before (6.25 → 6.3), a whole one keeps its .0', () => [S.scalpNum(6.25) === '6.3' && S.scalpNum(119) === '119.0', [S.scalpNum(6.25), S.scalpNum(119)]]);
}

// ── D4. the Projections tab in play: a made/attempted cell's attempts run with the made part ──
{
  const S = load(['projLive', 'cur', 'tagBets']);
  const pj = { player: 'Luka Dončić', team: 'LAL', stats: [{ stat: 'MIN', value: 33 }, { stat: 'PTS', value: 35.9, low: 30, high: 42 }, { stat: '3FG', value: 3.6, att: 9.36 }] };
  const rec = preRec(S, PICKS(), { pred: { player_projections: [pj] } });
  const box = [{ playerId: 20001984, teamId: A, player: { id: 20001984, firstName: 'Luka', lastName: 'Dončić' }, minutes: 12, seconds: 0, statValues: [{ label: 'min', value: 12 }, { label: 'pts', value: 31 }, { label: '3fg', value: '7/10' }] }];
  onScreen(S, rec, game(2, 9, 14, 51, 39), { liveBox: box });
  let v = null; try { const lv = S.projLive(rec); v = lv && lv.pl(pj, '3FG', pj.stats[2]); } catch (e) { v = { err: e.message }; }
  T('(guard) D4. LAL 51-39 with 9:14 left in the 2nd, Dončić 7/10 in Real\'s box: the made part runs live (7 now, more to come)', () => [v && v.have === 7 && v.more > 0, v]);
  T('D4. …the attempts run with it — 10 now plus the rest of the reading\'s 9.4, never under the made count (it drew the reading\'s 9.4: "9.5/9.4")', () => [v && Number.isFinite(v.att) && v.att > 10 && v.att > v.have + v.more && v.att < 10 + 9.36, v]);
  T('D4. …and the cell draws them (projLive\'s att in the live cell, the reading\'s own in its title)', () => [/\$\{v\.att != null \? `\/\$\{esc\(r1\(v\.att\)\)\}` : ''\}<\/td>/.test(SRC) && !/\$\{v0\.att != null && Number\.isFinite\(\+v0\.att\) \? `\/\$\{esc\(r1\(v0\.att\)\)\}` : ''\}<\/td>`;/.test(SRC), 'source']);
  // R1 (the review): a projected bench player whose line in Real's box is empty (17 of 35 lines at the watch's 9:14 of the 2nd), and one not
  //  in the box yet among five of his side's — 0 of 0 now, the rest of the reading's 3.4 attempts to come at the made part's cut
  const pjB = { player: 'Dalton Knecht', team: 'LAL', stats: [{ stat: 'MIN', value: 14 }, { stat: '3FG', value: 1.2, att: 3.4 }] };
  const pjN = { player: 'Maxi Kleber', team: 'LAL', stats: [{ stat: 'MIN', value: 6 }, { stat: '3FG', value: 1.2, att: 3.4 }] };
  const recB = preRec(S, PICKS(), { pred: { player_projections: [pj, pjB, pjN] } });
  const ln = (id, f, l, sv) => ({ playerId: id, teamId: A, player: { id, firstName: f, lastName: l }, minutes: 0, seconds: 0, statValues: sv });
  const boxB = [...box, ln(20002001, 'Dalton', 'Knecht', []), ...['Austin Reaves', 'LeBron James', 'Rui Hachimura', 'Deandre Ayton'].map((n, i) => ln(20002100 + i, n.split(' ')[0], n.split(' ')[1], [{ label: 'min', value: 10 }, { label: 'pts', value: 6 }, { label: '3fg', value: '1/3' }]))];
  onScreen(S, recB, game(2, 9, 14, 51, 39), { liveBox: boxB });
  const attOf = p0 => { try { const lv = S.projLive(recB); return lv && lv.pl(p0, '3FG', p0.stats[1]); } catch (e) { return { err: e.message }; } };
  const ok0 = v0 => !!v0 && v0.have === 0 && v0.more > 0 && Number.isFinite(v0.att) && v0.att >= v0.more && v0.att < 3.4 && Math.abs(v0.att / 3.4 - v0.more / 1.2) < 0.02;
  const vB = attOf(pjB), vN = attOf(pjN);
  T('R1. LAL 51-39 at 9:14 of the 2nd, Knecht projected 3FG 1.2/3.4 and his line in Real\'s box empty: 0 of 0 now, the rest of the 3.4 to come — "0.8/2.4", never a bare "0.8" (it gave no att)', () => [ok0(vB), vB]);
  T('R1. …and one not in the box yet, among five of his side\'s: the same', () => [ok0(vN), vN]);
}

// ── D5. a combo card in play: the leg to watch, not the read-time weak leg; the ties said as read ──
{
  const TB = 60, NAMES = ['sgpBuild', 'sgpRow', 'sgpCardHtml', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'isLive'];
  const fetch = () => new Promise(() => {});
  const S = load(NAMES, { settings: { totalsHigh: false, minConf: TB, learn: true } }, { fetch });
  const { FX, moment, build, lend } = require('./_sgp_fx')(S, TB);
  let card = '', pre = '', c = null;
  try {
    const b = build(S, moment(FX.nba())), saved = { ...JSON.parse(JSON.stringify(b.saved)), kind: 'pre', bar: TB, sport: 'nba', at: Date.now() - 600000 };
    c = (saved.sgp.list || []).find(x => x.weak && (x.legs || []).length >= 3) || null;
    Object.assign(S.cur, { sport: 'nba', key: 'nba:7', data: saved, preds: { pre: saved, live: null, half: null, live2: null }, phase: 'done', game: { id: 7, sport: 'nba', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, dateTime: new Date(Date.now() + 3600e3).toISOString() } });
    if (c) pre = txt(S.sgpCardHtml(c, saved));
    lend(S, moment(FX.nba(), 0.6)); Object.assign(S.cur, { data: saved, preds: { pre: saved, live: null, half: null, live2: null }, sport: 'nba', phase: 'done' });
    if (c) card = txt(S.sgpCardHtml(c, saved));
  } catch (e) { card = `threw ${e.message}`; }
  T('(guard) D5. before the game the combo card names the leg most likely to break it, as read', () => [!!c && /Most likely to break it:/.test(pre), pre.slice(0, 400)]);
  T('D5. in play (40% of the game gone): no "Most likely to break it" — the read-time simulation\'s; the leg to watch says which leg now', () => [!!c && card && !/Most likely to break it:/.test(card) && /Leg to watch/.test(card), card.slice(0, 600)]);
  T('D5. …its ties are said as read ("Ties, as read: …"), never as the game now', () => [!!c && (!/Ties/.test(card) || (/Ties, as read:/.test(card) && !/Ties: /.test(card))), (card.match(/Ties[^.]*/) || [''])[0]]);
}

// ── D7. "Winner After 3 Quarters" and "X to Lead After 3rd Quarter · Yes": one bet ──
{
  const S = load(['betOf', 'tagBets', 'sorted', 'trackPick', 'cur', 'settings'], { settings: { totalsHigh: false, minConf: 60 } });
  const w3 = TP('Winner After 3 Quarters', 'LAL', 87, { team: 'LAL', counts: 'score' }), l3 = TP('LAL to Lead After 3rd Quarter', 'Yes', 84, { team: 'LAL', counts: 'score' });
  let bw = null, bl = null; try { bw = S.betOf(w3, false, false, NM, 'nba'); bl = S.betOf(l3, false, false, NM, 'nba'); } catch (e) { bw = { err: e.message }; }
  T('D7. both are LAL ahead after three quarters: the same bet (key, side, line — it gave "Winner After 3 Quarters" none)', () => [!!bw && !!bl && bw.k === bl.k && bw.d === bl.d && bw.l === bl.l && bw.d === 'a', [bw, bl]]);
  let r = null; try { r = S.sorted(S.tagBets({ team_picks: [w3, l3].map(t => ({ ...t })), player_props: [] }, NM, 'nba').team_picks); } catch (e) { r = { err: e.message }; }
  T('D7. …so the cards fold them: one row (the stronger), the other folded under it', () => [r && r.show && r.show.length === 1 && r.show[0].market === 'Winner After 3 Quarters' && r.folded.length === 1 && r.folded[0].t.market === 'LAL to Lead After 3rd Quarter', r && (r.err || { show: r.show.map(x => x.market), folded: r.folded.map(f => [f.t.market, f.why]) })]);
  const rec = preRec(S, [w3, l3].map(t => ({ ...t }))), g = game(3, 6, 0, 84, 79);
  let pw = null, pl = null; try { pw = S.trackPick(rec.pred.team_picks[0], false, rec, g, null); pl = S.trackPick(rec.pred.team_picks[1], false, rec, g, null); } catch (e) { pw = { err: e.message }; }
  T('D7. …and the tracker prices them alike (LAL 84-79 with 6:00 left in the 3rd)', () => [!!pw && !!pl && Number.isFinite(pw.p) && Math.abs(pw.p - pl.p) < 1e-9, [pw && pw.p, pl && pl.p]]);
  let b3 = null, bq = null, bm = null; try { b3 = S.betOf(TP('Winner After 3 Quarters (3-way)', 'Tie', 70), false, false, NM, 'nba'); bq = S.betOf(TP('Winner After 3 Quarters', 'LAL & Over 180.5', 70), false, false, NM, 'nba'); bm = S.betOf(TP('Winning Margin After 3 Quarters', 'LAL by 1-5', 70), false, false, NM, 'nba'); } catch (e) { b3 = { err: e.message }; }
  T('(guard) D7. a 3-way\'s Tie, a margin after three quarters: never the side ahead\'s bet', () => [!(b3 && b3.k === bw?.k) && !(bm && bm.k === bw?.k), [b3, bm]]);
  T('D7. …nor a combo picked on its market ("LAL & Over 180.5"): the pick a side\'s name alone', () => [!!bw && !(bq && bq.k === bw.k), bq]);
  T('D7. the saved readings are tagged again (BETS_V 7, or later: 1.69.0 made it 8)', () => [/const BETS_V = ([7-9]|\d{2,});/.test(SRC), 'source']);
  // R3 (the review): the 3-way wordings — the bare digit went first in the strip and left "way"; "Result" never passed WIN_Q
  const NH = { a: ['NYR', 'New York Rangers', 'New York', 'Rangers'], h: ['NJD', 'New Jersey Devils', 'New Jersey', 'Devils'] };
  const bo = (m, p, nm, sp) => { try { return S.betOf(TP(m, p, 70), false, false, nm, sp); } catch (e) { return { err: e.message }; } };
  const bQ = bo('Winner After 3 Quarters', 'LAL', NM, 'nba'), bP = bo('NYR to Lead After 2nd Period', 'Yes', NH, 'nhl');
  const same3 = [['Winner After 3 Quarters (3-Way)', 'LAL', NM, 'nba', bQ], ['3-Way Winner After 3 Quarters', 'LAL', NM, 'nba', bQ], ['3-Way Winner After 2 Periods', 'NYR', NH, 'nhl', bP], ['Winner After 2nd Period (3 Way)', 'NYR', NH, 'nhl', bP], ['Result After 2 Periods', 'NYR', NH, 'nhl', bP]]
    .map(([m, p, nm, sp, want]) => { const x = bo(m, p, nm, sp); return [`${m} · ${p}`, !!x && !!want && x.k === want.k && x.d === want.d && x.l === want.l && want.l === -0.5, x]; });
  T('R3. "Winner After 3 Quarters (3-Way)", "3-Way Winner After 3 Quarters" · LAL, "3-Way Winner After 2 Periods", "Winner After 2nd Period (3 Way)", "Result After 2 Periods" · NYR: each the side ahead then, its lead\'s bet at −0.5 (they had none)', () => [same3.every(x => x[1]), same3.filter(x => !x[1])]);
  let r3 = null; try { r3 = S.sorted(S.tagBets({ team_picks: [TP('3-Way Winner After 2 Periods', 'NYR', 74, { team: 'NYR', counts: 'score' }), TP('NYR to Lead After 2nd Period', 'Yes', 70, { team: 'NYR', counts: 'score' })], player_props: [] }, NH, 'nhl').team_picks); } catch (e) { r3 = { err: e.message }; }
  T('R3. …so an NHL reading\'s "3-Way Winner After 2 Periods" NYR and "NYR to Lead After 2nd Period" Yes are one card, the other folded under it (two cards at two chances)', () => [r3 && r3.show && r3.show.length === 1 && r3.show[0].market === '3-Way Winner After 2 Periods' && r3.folded.length === 1 && r3.folded[0].why === 'same', r3 && (r3.err || { show: r3.show.map(x => x.market), folded: r3.folded.map(f => [f.t.market, f.why]) })]);
  const other3 = [['3-Way Winner After 2 Periods', 'Tie', NH, 'nhl'], ['Result After 2 Periods', 'Draw', NH, 'nhl'], ['Winner After 3 Quarters (3-Way)', 'Tie', NM, 'nba'], ['Result After 2 Periods', 'NYR & Over 3.5', NH, 'nhl'], ['Half Time Result', 'LAL', NM, 'nba']]
    .map(([m, p, nm, sp]) => { const x = bo(m, p, nm, sp); return [`${m} · ${p}`, !(x && (x.k === bQ?.k || x.k === bP?.k)), x]; });
  T('(guard) R3. a 3-way\'s Tie / Draw, a combo on "Result After 2 Periods", a half-time result: never the side ahead\'s bet', () => [other3.every(x => x[1]), other3.filter(x => !x[1])]);
}

// ── D8. the review waits its 20 minutes whatever Real's updatedAt says ──
(async () => {
  {
    const fetchStandIn = async (url) => { const u = new URL(typeof url === 'string' ? url : url.url || url.href); const body = /\/light$/.test(u.pathname) ? { game: FINAL } : /\/stats$/.test(u.pathname) ? { playerBoxScores: [], gameBoxScore: { periods: [] } } : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    class FakeXHR { open() {} setRequestHeader() {} send() {} }
    // Real's final game as the watch saw it (s58): final, not closed, no end time, not post-processed — its updatedAt the record's own last edit, hours before the tip
    const FINAL = { ...game(4, 0, 0, 121, 118), status: 'final', periodName: 'End Q4', isClosed: false, gameEndDateTime: null, closedAt: null, isPostProcessed: false, updatedAt: new Date(TIP - 5 * 3600e3).toISOString() };
    let calls = 0;
    const store = { settings: { totalsHigh: false, minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true } };
    const S = load(['gradeOne', 'tagBets', 'cur'], store, { fetch: fetchStandIn, win: { XMLHttpRequest: FakeXHR }, claude: () => { calls++; return { picks: [], projections: [], misses: [], reads: [], summary: 's', playbook: [] }; }, setTimeout: (fn, ms) => (ms <= 1000 ? setTimeout(fn, ms) : 0) });
    const x = new FakeXHR(); x.open('GET', 'https://web.realapp.com/livefeed/all/feed'); x.setRequestHeader('real-request-token', 'dummy-token'); x.send(); // Real's page signs a request
    const key = `pred:nba:${GID}`; store[key] = preRec(S);
    let r = null; try { r = await S.gradeOne(key, store[key]); } catch (e) { r = `threw ${e.message}`; }
    const s = store[key] || {};
    T('D8. Real says final with no end time, not post-processed, its updatedAt hours before the tip: no review yet — due 20 minutes after the final was first seen (it went at once)', () => [r === false && calls === 0 && !!s.endSeen && Math.abs(s.gradeAfter - (s.endSeen + 20 * 60000)) < 2000, { r, calls, inMin: s.gradeAfter ? Math.round((s.gradeAfter - Date.now()) / 60000) : null }]);
    T('D8. …the end read alike everywhere: run()\'s ended branch and the review, never updatedAt', () => [!/game\.gameEndDateTime \|\| game\.closedAt \|\| game\.updatedAt/.test(SRC), 'source']);
  }

  // ── D9. the Live list at the end of regulation with a winner, Real still in progress: the lost lines listed ──
  {
    const S = load(['tagBets', 'mount', 'cur', 'view', 'lbBuild', 'lbHtml', 'lbSeenOf'], { settings: { totalsHigh: false, minConf: 60, open: true, learn: true } }, { doc: stubDoc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });
    S.mount();
    const rec = preRec(S);
    onScreen(S, rec, game(4, 0, 0, 121, 118, { periodName: 'End Q4' }), { livePeriods: [['1st', 49, 30], ['2nd', 18, 27], ['3rd', 28, 36], ['4th', 26, 25]].map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h })) });
    S.view.tab = 'team'; S.view.userTab = true; S.view.lmode = null;
    let h = ''; try { S.lbSeenOf(S.cur.key).clear(); h = txt(S.lbHtml(false)); } catch (e) { h = `threw ${e.message}`; }
    T('D9. "End Q4" LAL 121-118, Real\'s status still in progress: the list is the final\'s — "Final · every reading\'s picks, as they ended"', () => [/^Final · every reading's picks, as they ended/.test(h), h.slice(0, 300)]);
    T('D9. …with its lost lines beside the won: "Lost · N … ✗ Moneyline MIN"', () => [/Lost · \d+/.test(h) && /✗[^✓✗]*Moneyline[^✓✗]*MIN/.test(h), (h.match(/Lost · [^]*?(?=Live|$)/) || [h.slice(0, 300)])[0].slice(0, 300)]);
    onScreen(S, rec, game(4, 0, 0, 118, 118, { periodName: 'End Q4' }));
    let hl = ''; try { S.lbSeenOf(S.cur.key).clear(); hl = txt(S.lbHtml(false)); } catch (e) { hl = `threw ${e.message}`; }
    T('(guard) D9. level at "End Q4" (overtime next): the list stays live', () => [/(?:^|Got it )Live · every reading's picks/.test(hl) /* (1.84.24: the game's own total has its card here, so the chips' key stands over the list) */ && !/^Final/.test(hl), hl.slice(0, 200)]);
  }

  // ── D10. 📈's Stored line measured again once a review has landed ──
  {
    const store = { 'learn:nba': { games: 0 } };
    const S = load(['storeMeasure', 'storeMeasureMaybe', 'storeStatNow', 'cur'], store);
    S.cur.sport = 'nba'; S.cur.phase = 'done';
    let st0 = null; try { S.storeMeasure(true); st0 = S.storeStatNow(); } catch (e) { st0 = { err: e.message }; }
    T('(guard) D10. a measure: the stored line\'s numbers', () => [!!st0 && Number.isFinite(+st0.total), st0 && st0.err]);
    store.storeStat = { ...store.storeStat, at: Date.now() - 60000 }; // (a minute old: under the 30 minutes)
    const at0 = store.storeStat.at;
    try { S.storeMeasureMaybe(); } catch { /* the checks say so */ }
    T('(guard) D10. nothing reviewed since: not measured again inside its 30 minutes', () => [store.storeStat.at === at0, store.storeStat.at - at0]);
    store['learn:nba'] = { games: 1 }; // (the review landed: the learner holds its first graded reading)
    try { S.storeMeasureMaybe(); } catch { /* the checks say so */ }
    T('D10. a review landed after the measure: 📈 opened measures again (it waited the 30 minutes and said "0 reviewed")', () => [store.storeStat.at > at0 && store.storeStat.lg && store.storeStat.lg.nba === 1, { at: store.storeStat.at - at0, lg: store.storeStat.lg }]);
  }
  done();
})();
