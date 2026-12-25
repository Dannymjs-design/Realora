// 1.70.1 (w1) — UMBC @ MD (women's college, Dec 18 2026, final 54-83) watched on 1.70.0 through the panel and a games list, and what the
// watch found on screen:
//   1  two of UMBC's players are "A. Williams" on Real (Angela and Alaina), with Heidi Williams beside them: "On the floor — UMBC:
//      A. Williams 9m 1F, …, A. Williams 3m 2F" said neither which one, and one Williams on the floor was "Williams" of three (flrHtml)
//   2  "Foul trouble — UMBC: A. Williams 4 fouls, one from out" — which one (ftrHtml)
//   3  the Total tile's held line: "Over 117.5 fell to 86% — the line past the bar moved out" at the 85% bar — it had left for the range
//      rule (inside its likely range), its chance still at the bar (ladTot)
//   4  the Spread tile's model line from the side behind: "scoring model now: MD by 16.0 — 19.3 over on track" beside "on track for MD by
//      35.3" — over / under in UMBC's terms while both figures were MD's (mdlLineHtml)
//   5  at the end of the 2nd quarter Real's clock read 0:00 with 0.8 in its tenths: the LIVE line ran to "0:00.0", every tile and card said
//      "19:59 left" — the ticker slid the lines (priced at Real's whole seconds) by the tenths (tickLeft, startTick)
//   6  "MD up 29 · a blowout: MD's starters likely sit" under "End of the 4th quarter" (blowNoteOf)
//   7  the list's row at "End 4th" (Real's final not posted yet): the winner row lost its chance now and had no ✓ (multiNow's reg)
// and the review's follow-ups (8–11):
//   8  (A) a ★ line's "needs" clock in a last minute ran up to a second ahead of the LIVE clock — ndOf's secs carried Real's tenths
//      (spLeft's periodLeft) and the ticker slid them again from its whole-second base (ndOf, spLeft's `whole`)
//   9  (B) a line's high / low look right after a draw in a last minute was taken unslid, at the whole-second base (pjSee); 9b–9d its
//      re-review: never slid by a clock shown before the tab was hidden, of another game, or more than 12 s above Real's read, nor a game
//      lent to the panel's sums (bglLend) by the screen's clock (lbShownNow — and lbAt the same)
//   10 (C) the Spread tile's held line that became the Winner tile's line said "fell to 87%" at the 85% bar (ladSpread, ladHold's `why`)
//   11 (D) a row with a last name and no display name was "Williams" beside two "A. Williams" (sideNm)
// Made-up rows and games in Real's shapes. Display only: no request, no Claude call, nothing new to Claude, the review, the learners or Edge.
//   node tests/v1701w1_unit.js   (RP_FILE=<another copy of the script> runs it on that copy: on 169043d every check but the "(guard)"
//   ones fails, on e77ddc3 checks 8–11's, on 0105315 9b–9d's; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load17, check, done } = require('./_script'), { nrLoad } = require('./_n1790'), load0 = nrLoad(load17); // (1.79.0 (R): the readout beside a tile's line read back in 1.70.12's words — tests/_n1790.js)
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

// ── the made-up game: UMBC @ MD, women's college (10-minute quarters) ──
const GID = 401916042, A = 2378, H = 120, NM = { a: ['UMBC', 'UMBC Retrievers'], h: ['MD', 'Maryland Terrapins'] }, DT = new Date(Date.now() - 1.5 * 3600e3).toISOString();
const game = (per, mm, ss, a, h, x = {}) => ({ id: GID, sport: 'ncaaw', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: A, homeTeamId: H,
  awayTeam: { id: A, key: 'UMBC', name: 'UMBC' }, homeTeam: { id: H, key: 'MD', name: 'Maryland' }, period: per, periodName: String(per), timeRemainingMinutes: mm, timeRemainingSeconds: ss, clockDecimal: null, awayTeamScore: a, homeTeamScore: h, ...x });
const STAMP = Date.parse('2026-12-18T16:40:00.000Z');
const sv = (min, pf, pts) => [{ type: 8, label: 'min', value: min }, { label: 'pts', value: pts }, { label: 'reb', value: 3 }, { label: 'ast', value: 1 }, { label: 'fg', value: '3/7' }, { label: '3fg', value: '1/3' }, { label: 'fts', value: '1/2' }, { label: 'to', value: 1 }, { label: 'pf', value: pf }];
const row = (id, tid, first, last, disp, mins, on, pf, st) => ({ id: 9000 + id, sport: 'ncaaw', season: 2027, playerId: id, teamId: tid, position: 'G', started: st ? 1 : 0, minutes: mins, seconds: 0,
  onCourtAt: new Date(on ? STAMP : STAMP - 400000).toISOString(), gameStatus: 'inprogress', dateTime: DT, didNotPlay: false, statValues: sv(mins, pf, 6),
  player: { id, sport: 'ncaaw', teamId: tid, firstName: first, lastName: last, displayName: disp }, team: { id: tid, key: tid === H ? 'MD' : 'UMBC' } });
// UMBC: Angela Williams and Alaina Williams (both "A. Williams" on Real), Heidi Williams ("H. Williams"), and four others; MD: eight with names of their own
const UMBC = on => [
  row(1, A, 'Angela', 'Williams', 'A. Williams', 17, on.has(1), 4, true), row(2, A, 'Alaina', 'Williams', 'A. Williams', 16, on.has(2), 2, true), row(3, A, 'Heidi', 'Williams', 'H. Williams', 15, on.has(3), 1, true),
  row(4, A, 'Maddie', 'Crowley', 'M. Crowley', 14, on.has(4), 1, true), row(5, A, 'Rainey', 'Welson', 'R. Welson', 14, on.has(5), 0, true), row(6, A, 'Kenzie', 'Pace', 'K. Pace', 9, on.has(6), 0, false),
  row(7, A, 'Liv', 'Moss', 'L. Moss', 8, on.has(7), 1, false), row(8, A, 'Bree', 'Hall', 'B. Hall', 6, on.has(8), 0, false)];
const MD = () => [[11, 'Oluchi', 'Thiero'], [12, 'Kaylene', 'Smikle'], [13, 'Saylor', 'Poffenbarger'], [14, 'Shiloh', 'Ewers'], [15, 'Amiyah', 'Reynolds'], [16, 'Breanna', 'Ford'], [17, 'Mir', 'Mcleod'], [18, 'Ava', 'Ober']]
  .map(([id, f, l], i) => row(id, H, f, l, `${f[0]}. ${l}`, [18, 17, 16, 15, 15, 9, 8, 6][i], i < 5, 1, i < 5));
const rec = { at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport: 'ncaaw', label: 'UMBC @ MD', names: NM, frac: 1, fracRaw: 1, bar: 60, tb: 85, live: null,
  pred: { summary: 's', winner: { team: 'MD', win_probability: 95, projected_score: 'UMBC 55 - MD 81' }, projected_points: { away: 55, home: 81 },
    team_picks: [{ market: 'Moneyline', pick: 'MD', team: 'MD', counts: 'score', confidence: 95, reason: 'r', against: 'a' }], player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] } };

const NAMES = ['cur', 'view', 'settings', 'tagBets', 'flrHtml', 'ftrHtml', 'sideNm', 'ladTot', 'ladHoldMem', 'mdlLineHtml', 'tickLeft', 'periodLeft', 'startTick', '~tickBase', 'tickAt', 'clockTxt', 'blowNoteOf', 'blowHeadHtml', 'multiNow', 'multiHtml'];
const S = load(NAMES, { settings: { minConf: 60, totalsHigh: true, open: true } });
const setGame = (g, box) => Object.assign(S.cur, { sport: 'ncaaw', key: `ncaaw:${GID}`, gameId: GID, watch: { sport: 'ncaaw', id: GID }, game: g, gameAt: Date.now(), liveBox: box || [...UMBC(new Set([1, 2, 4, 5, 6])), ...MD()], boxAt: Date.now(), livePeriods: [], liveTeamBox: [], liveInjuries: [], data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done' });
if (S.tagBets) S.tagBets(rec.pred, NM, 'ncaaw');

// ── 1. On the floor ──
{
  setGame(game(3, 6, 0, 40, 58));
  const h = () => txt(S.flrHtml(S.cur.game, 'ncaaw', NM));
  const h1 = h();
  T('1. both "A. Williams" on the floor: each by her full name — "Angela Williams 17m 4F", "Alaina Williams 16m 2F" — never "A. Williams" twice', () => [/UMBC : .*Angela Williams 17m 4F/.test(h1) && /Alaina Williams 16m 2F/.test(h1) && !/A\. Williams/.test(h1), h1]);
  setGame(game(3, 6, 0, 40, 58), [...UMBC(new Set([2, 4, 5, 6, 7])), ...MD()]);
  const h2 = h();
  T('…one of them on the floor, the other on the bench: "Alaina Williams", never a bare "Williams" of three', () => [/Alaina Williams 16m 2F/.test(h2) && !/(^|[ ,:]) ?Williams \d/.test(h2.replace(/Alaina Williams/g, '')), h2]);
  setGame(game(3, 6, 0, 40, 58), [...UMBC(new Set([3, 4, 5, 6, 7])), ...MD()]);
  const h3 = h();
  T('…Heidi on the floor: "H. Williams" (her own display name), never "Williams"', () => [/H\. Williams 15m 1F/.test(h3) && !/[:,] Williams /.test(h3), h3]);
  T('(guard) names no one else on the side shares stay the last name: "Crowley 14m 1F", "Thiero 18m 1F"', () => [/Crowley 14m 1F/.test(h3) && /Thiero 18m 1F/.test(h3), h3]);
}

// ── 2. Foul trouble ──
{
  setGame(game(3, 6, 0, 40, 58));
  const h = txt(S.ftrHtml(rec, S.cur.game, 'ncaaw', NM));
  T('2. "Foul trouble — UMBC: Angela Williams 4 fouls, one from out" — not "A. Williams", which her teammate is too', () => [/Foul trouble — UMBC : Angela Williams 4 fouls, one from out/.test(h) && !/A\. Williams/.test(h), h]);
  T('(guard) a starter with a name of her own keeps Real\'s display name (sideNm, display first)', () => {
    const b = [...UMBC(new Set([1, 2, 4, 5, 6])), ...MD()]; b[3].statValues = sv(14, 4, 6); setGame(game(3, 6, 0, 40, 58), b);
    const x = txt(S.ftrHtml(rec, S.cur.game, 'ncaaw', NM)); return [/M\. Crowley 4 fouls, one from out/.test(x), x];
  });
}

// ── 3. the Total tile's held line ──
{
  setGame(game(3, 4, 30, 47, 73));
  const draw = () => txt(S.ladTot(rec)?.html);
  const h0 = draw(), m = /Over (\d+\.5) (\d+)% ← the line past the 85% bar now/.exec(h0);
  T('(guard) the Total tile names its Over past the 85% bar', () => [!!m, h0.slice(0, 400)]);
  // 1.84.16 (the owner, Dec 25 2026, "Yes to all eight", the first): the likely range is no gate — a held Over inside it stays the line and says
  //   so in words; it leaves only when it breaks, 20 points under the bar, and the tile says that once.
  let inR = null;
  if (m && S.ladHoldMem) {
    const L0 = +m[1];
    for (let L = L0 + 1; L <= L0 + 12 && !inR; L++) { S.ladHoldMem.set(`ncaaw:${GID}|tO`, { k: L - 0.5, c0: 88, out: null, B: 85 }); const h = draw(); if (new RegExp(`Over ${L.toFixed(1)} `.replace('.', '\\.')).test(h) && /still the line — 88% when named/.test(h) && !/no longer|moved out|fell to/.test(h)) inR = h; }
    if (!inR) { S.ladHoldMem.set(`ncaaw:${GID}|tO`, { k: L0 + 0.5, c0: 88, out: null, B: 85 }); inR = draw(); }
  }
  T('3. a held Over a point tighter than the first past the bar stays the line (1.84.16; it left for the range rule before)', () => [!!inR && /still the line — 88% when named/.test(inR) && !/moved out/.test(inR), inR && inR.slice(0, 300)]);
  T('(guard) a held line well under the bar leaves, and says at what: "Over N no longer likely: N%"', () => { if (!m || !S.ladHoldMem) return [false, 'no tile']; S.ladHoldMem.set(`ncaaw:${GID}|tO`, { k: +m[1] + 29.5, c0: 86, out: null, B: 85 }); const h = draw(); return [/Over \d+\.5 no longer (?:likely|the line): ([1-5]?\d)%/.test(h) && !/moved out/.test(h), h.slice(0, 300)]; });
}

// ── 4. the model line from the side behind ──
{
  setGame(game(2, 4, 33, 22, 34));
  const n = { ticks: false, secs: 1500 }, mk = (have, more, who, oth) => ({ have, more, kind: 'margin', who, oth });
  const a = txt(S.mdlLineHtml(n, mk(-12, -23.3, 'UMBC', 'MD'), -16));
  // (1.70.12 (s) moved these four pins: the gap is measured against the raw number beside the Settled figure, and named "raw" — "19.3 under
  //  raw", "6.0 toward UMBC from raw"; the direction words, the subject of these checks, are unchanged. RAWW: the word the build under test uses)
  const RAWW = /Settled headline/.test(SRC) ? 'raw' : 'on track';
  T('4. both figures MD\'s, the head UMBC\'s: "scoring model now: MD by 16.0 — 19.3 under on track" (MD\'s 16 under its 35.3) — it said "over"', () => [a === `scoring model now: MD by 16.0 — 19.3 under ${RAWW}`, a]);
  const b = txt(S.mdlLineHtml(n, mk(-1, -3, 'UMBC', 'MD'), 2));
  T('…one figure each side ("UMBC by 2.0" against "MD by 4.0"): "— 6.0 toward UMBC from on track"', () => [b === `scoring model now: UMBC by 2.0 — 6.0 toward UMBC from ${RAWW}`, b]);
  const c = txt(S.mdlLineHtml(n, mk(12, 23.3, 'MD', 'UMBC'), 16));
  T('(guard) the head\'s own side ahead in both: as before — "scoring model now: MD by 16.0 — 19.3 under on track"', () => [c === `scoring model now: MD by 16.0 — 19.3 under ${RAWW}`, c]);
  const d = txt(S.mdlLineHtml(n, { have: 73, more: 70, kind: 'count' }, 148));
  T('(guard) the total: as before — "scoring model now: 148.0 — 5.0 over on track"', () => [d === `scoring model now: 148.0 — 5.0 over ${RAWW}`, d]);
}

// ── 5. the time left at Real's 0:00 with tenths ──
{
  const g = game(2, 0, 0, 32, 41, { clockDecimal: '0.8' });
  setGame(g);
  T('5. Real\'s 0:00 with 0.8 in its tenths: the lines\' clock is Real\'s whole seconds (0), the LIVE line\'s its tenths (0.8)', () => [S.tickLeft && S.tickLeft(g, 'ncaaw') === 0 && S.periodLeft(g, 'ncaaw') === 0.8, [S.tickLeft && S.tickLeft(g, 'ncaaw'), S.periodLeft(g, 'ncaaw')]]);
  let base = null; try { S.startTick(); base = S.tickBase; } catch (e) { base = { err: e.message }; }
  T('…the ticker\'s base is the lines\' clock: the 2nd half\'s 20:00 shown at "0:00.0" is "20:00 left", never "19:59"', () => { const left = base && Number.isFinite(base.left) ? S.tickAt(1200, 0, 0, base.left - 0).left : NaN; return [S.clockTxt(left) === '20:00', { base, shown: S.clockTxt(left) }]; });
  const g2 = game(4, 0, 14, 60, 70, { clockDecimal: '14.5' }); setGame(g2); try { S.startTick(); } catch { /* the base below */ }
  T('…in a last minute the lines\' time left is the LIVE line\'s to the tenth: "0:14.5" at Real\'s 14.5, never "0:14.0"', () => { const b = S.tickBase, left = b ? S.tickAt(14, 0, 0, b.left - 14.5).left : NaN; return [S.clockTxt(left) === '0:14.5', { base: b, shown: S.clockTxt(left) }]; });
  const g3 = game(3, 4, 30, 47, 73); setGame(g3); try { S.startTick(); } catch { /* the base below */ }
  T('(guard) no tenths: the same number as periodLeft (270 s)', () => [S.tickBase && S.tickBase.left === 270 && (!S.tickLeft || S.tickLeft(g3, 'ncaaw') === S.periodLeft(g3, 'ncaaw')), S.tickBase]);
}

// ── 6. the blowout note at the end of regulation ──
{
  const gE = game(4, 0, 0, 54, 83, { periodName: 'End 4th' });
  setGame(gE);
  T('6. "End 4th", MD up 29: no blowout note ("MD\'s starters likely sit") — regulation is over', () => [S.blowNoteOf(gE, 'ncaaw') === null && txt(S.blowHeadHtml(gE, rec)) === '', [S.blowNoteOf(gE, 'ncaaw'), txt(S.blowHeadHtml(gE, rec))]]);
  const g4 = game(4, 3, 0, 49, 78); setGame(g4);
  T('(guard) with 3:00 left and MD up 29: the note as before', () => { const h = txt(S.blowHeadHtml(g4, rec)); return [S.blowNoteOf(g4, 'ncaaw') !== null && /MD up 29/.test(h), h]; });
}

// ── 7. the games list's row at "End 4th" ──
{
  const NOW = Date.now(), store = { settings: { minConf: 60, learn: true }, multi: { v: 1, sets: [{ id: 'm1', made: NOW - 6 * 3600e3, kind: 'team', games: [{ key: `ncaaw:${GID}`, sport: 'ncaaw', id: GID, label: 'UMBC @ MD', start: NOW - 1.9 * 3600e3 }] }] }, [`pred:ncaaw:${GID}`]: JSON.parse(JSON.stringify(rec)) };
  const L = load(['cur', 'view', 'settings', 'multiNow', 'multiHtml', 'tagBets'], store);
  const gE = game(4, 0, 0, 54, 83, { periodName: 'End 4th' });
  Object.assign(L.cur, { sport: 'ncaaw', key: `ncaaw:${GID}`, gameId: GID, watch: { sport: 'ncaaw', id: GID }, game: gE, gameAt: Date.now(), liveBox: [], boxAt: Date.now(), livePeriods: [], liveTeamBox: [], liveInjuries: [], phase: 'done' });
  const nw = L.multiNow ? L.multiNow({ key: `ncaaw:${GID}`, sport: 'ncaaw', id: GID, label: 'UMBC @ MD', start: NOW - 1.9 * 3600e3 }, store[`pred:ncaaw:${GID}`]) : null;
  T('7. multiNow at "End 4th" with a winner: live, and regulation over (reg)', () => [!!nw && nw.st === 'live' && nw.reg === 1, nw]);
  let h = ''; try { L.view.multi = 'm1'; h = txt(L.multiHtml()); } catch (e) { h = `threw: ${e.message}`; }
  const r = (h.match(/UMBC @ MD NCAAW · LIVE[^]*?(?= ⋯|$)/) || [h.slice(0, 300)])[0];
  T('…the list\'s row marks its winner row "✓ MD 95%" while Real\'s final is not posted yet', () => [/LIVE · UMBC 54-83 MD/.test(r) && /✓ MD 95%/.test(r), r]);
  Object.assign(L.cur, { game: game(4, 3, 0, 49, 78) });
  let h2 = ''; try { h2 = txt(L.multiHtml()); } catch (e) { h2 = `threw: ${e.message}`; }
  const r2 = (h2.match(/UMBC @ MD NCAAW · LIVE[^]*?(?= ⋯|$)/) || [h2.slice(0, 300)])[0];
  T('(guard) with 3:00 left: no mark yet', () => [/LIVE · UMBC 49-78 MD/.test(r2) && !/✓/.test(r2), r2]);
}
// ── 8–11. the review's follow-ups (A–D) ──
// A: a ★ line's "needs" clock (ndOf → ndHtml's ticking span) in a period's last minute — its secs came from spLeft's periodLeft, Real's
//    tenths and all, and the ticker slid them again by the whole-second base: "0:41.7" beside the LIVE line's 0:40.7 (0:41.0 before fix 5)
{
  const tp = { market: 'Spread', pick: 'MD -10.5', team: 'MD', counts: 'score', confidence: 80, reason: 'r', against: 'a' };
  const r8 = JSON.parse(JSON.stringify(rec)); r8.pred.winner.win_probability = 80; r8.pred.projected_points = { away: 60, home: 70 }; r8.pred.winner.projected_score = 'UMBC 60 - MD 70'; r8.pred.team_picks = [tp];
  const L = load(['cur', 'view', 'settings', 'tagBets', 'liveOf', 'ndOf', 'tickLeft', 'periodLeft', 'tickAt', 'clockTxt'], { settings: { minConf: 60, open: true } });
  if (L.tagBets) L.tagBets(r8.pred, NM, 'ncaaw');
  const at = g => { Object.assign(L.cur, { sport: 'ncaaw', key: `ncaaw:${GID}`, gameId: GID, watch: { sport: 'ncaaw', id: GID }, game: g, gameAt: Date.now(), liveBox: [], boxAt: Date.now(), livePeriods: [], liveTeamBox: [], liveInjuries: [], data: r8, preds: { pre: r8, live: null, half: null, live2: null }, phase: 'done' });
    const st = L.liveOf(tp, false, r8), N = L.ndOf(tp, r8, st), base = L.tickLeft ? L.tickLeft(g, 'ncaaw') : L.periodLeft(g, 'ncaaw'), shown = L.periodLeft(g, 'ncaaw'), run = base - shown;
    return { line: st && st.nums ? L.clockTxt(L.tickAt(+st.nums.secs, 0, 0, run).left) : null, need: N ? L.clockTxt(L.tickAt(+N.secs, 0, 0, run).left) : null, live: L.clockTxt(shown), secs: [st && st.nums && st.nums.secs, N && N.secs] }; };
  const a = at(game(4, 0, 40, 60, 68, { clockDecimal: '40.7' }));
  T('8. (A) a ★ MD −10.5 at Real\'s 0:40.7 of the 4th: its "needs" clock reads the LIVE line\'s "0:40.7" — never "0:41.7"', () => [a.need === '0:40.7' && a.live === '0:40.7', a]);
  const b = at(game(4, 0, 14, 60, 68, { clockDecimal: '14.5' }));
  T('…at 0:14.5: "0:14.5", the same as the line\'s own clock — never "0:15.5"', () => [b.need === '0:14.5' && b.line === b.need, b]);
  const c = at(game(3, 4, 30, 47, 60));
  T('(guard) no tenths (4:30 of the 3rd): the need\'s clock is the rest of regulation, the line\'s own — 14:30', () => [c.need === '14:30' && c.line === '14:30', c]);
}
// B: pjSee's look right after a draw in a last minute — lbAt() is null then (the clock shown is Real's own, tenths and all), so the look was
//    taken at the whole-second base (0:40, its number unslid) while the card showed it at 0:40.7
{
  const SRC2 = SRC.replace('let lbShown = null, lbTickAt = 0, lbRedrawAt = 0;', 'let lbShown = null, lbTickAt = 0, lbRedrawAt = 0; const lbShownSet = v => { lbShown = v; };');
  const nm9 = ['cur', 'view', 'settings', 'pjSee', 'lbShownSet', '~pjMem', 'tickLeft', 'lbAt', 'bglLend'].filter(n => n === 'lbShownSet' ? SRC2 !== SRC : has(n.replace(/^~/, '')));
  const L = load0(nm9, { settings: { minConf: 60, open: true } }, { src: SRC2 });
  const KEY = `ncaaw:${GID}`, screen = g => Object.assign(L.cur, { sport: 'ncaaw', key: KEY, gameId: GID, watch: { sport: 'ncaaw', id: GID }, game: g, gameAt: Date.now(), liveBox: [], boxAt: Date.now(), livePeriods: [], liveTeamBox: [], liveInjuries: [], data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done' });
  // (the clock shown as tickLive keeps it: this frame's — `at` now — and of the game on screen — `key` —, unless a check says otherwise)
  const shownAt = (secs, period, o = {}) => ({ secs, period, key: KEY, at: Date.now(), ...o });
  const rd = (gk, key) => { const e = L.pjMem && L.pjMem[gk] && L.pjMem[gk].k[`${gk}|${key}`]; return e ? { v: +(+e[0]).toFixed(3), secs: e[5] } : null; };
  const look = (g, shownSecs, key, secs, o = {}) => {
    screen(g);
    if (!L.lbShownSet || !L.pjSee) return null;
    L.lbShownSet(shownAt(shownSecs, +g.period, o));
    L.pjSee({ kind: 'count', wk: `${KEY}|${key}`, have: 100, more: 10, secs, ticks: true, src: 'score' });
    return rd(KEY, key);
  };
  const x = look(game(4, 0, 40, 60, 68, { clockDecimal: '40.7' }), 40.7, 'b1', 40);
  T('9. (B) a high / low look right after a draw at Real\'s 0:40.7: taken at the clock shown — 0:40.7, 110.175 (110 + 10 × 40.7 / 40) — never unslid at 0:40, 110', () => [!!x && Math.abs(x.secs - 40.7) < 1e-9 && x.v === 110.175, x]);
  const y = look(game(4, 0, 40, 60, 68, { clockDecimal: '40.7' }), 38.2, 'b2', 40);
  T('(guard) the clock run on to 0:38.2: slid to it, as before — 38.2, 109.55', () => [!!y && Math.abs(y.secs - 38.2) < 1e-9 && y.v === 109.55, y]);
  const z = look(game(3, 4, 30, 47, 60), 270, 'b3', 270);
  T('(guard) no tenths, the clock shown Real\'s own (4:30): unslid — 270, 110', () => [!!z && z.secs === 270 && z.v === 110, z]);
  // the re-review: the clock shown carries no game and no time — tickLive leaves it as it was when the tab is hidden, the panel shut or the
  // game not in play, so the first draw on coming back (the live check's, a store push) took a look slid 12 s back from a clock a minute old
  const p7 = look(game(3, 4, 30, 47, 60), 400, 'b4', 270, { at: Date.now() - 60e3 });
  T('9b. back to the tab: the clock shown when it was hidden (6:40 of the 3rd, a minute ago), the new read 4:30 — the look at Real\'s read, 4:30 and 110 (the card\'s), never 4:42 and 110.444', () => [!!p7 && p7.secs === 270 && p7.v === 110, p7]);
  const f12 = look(game(3, 4, 30, 47, 60), 400, 'b5', 270);
  T('…this frame\'s clock more than 12 s above Real\'s read: the shown clock takes Real\'s number (glideTo), so does the look — 270, 110', () => [!!f12 && f12.secs === 270 && f12.v === 110, f12]);
  const ok7 = look(game(3, 4, 30, 47, 60), 275, 'b6', 270);
  T('(guard) this frame\'s clock 5 s above Real\'s read: slid to it — 275, 110.185', () => [!!ok7 && ok7.secs === 275 && ok7.v === 110.185, ok7]);
  const oth = look(game(3, 4, 30, 47, 60), 265, 'b7', 270, { key: 'ncaaw:999' });
  T('…a clock shown of another game (the screen moved on): no slide — 270, 110', () => [!!oth && oth.secs === 270 && oth.v === 110, oth]);
  // a game lent to the panel's sums (bglLend — a games list's, a game you left) in the screen's period: never slid by the screen's clock
  let lent = null, atL = 'n/a';
  if (L.bglLend && L.lbShownSet && L.pjSee) {
    screen(game(3, 4, 30, 47, 60)); L.lbShownSet(shownAt(265, 3));
    const OK = 'ncaaw:555', og = { ...game(3, 6, 0, 30, 31), id: 555 };
    L.bglLend(OK, og, null, { pre: rec }, rec, () => { L.pjSee({ kind: 'count', wk: `${OK}|b8`, have: 100, more: 10, secs: 360, ticks: true, src: 'score' }); atL = L.lbAt ? L.lbAt() : 'n/a'; });
    lent = rd(OK, 'b8');
  }
  T('9c. a games list\'s game lent to the sums (bglLend), the screen\'s clock 4:25 of the 3rd: its look at its own read — 6:00, 110 — never slid 95 s to the screen\'s', () => [!!lent && lent.secs === 360 && lent.v === 110, lent]);
  T('…and the board\'s clock (lbAt) is none for it', () => [atL === null, atL && atL.timeRemainingMinutes !== undefined ? `${atL.timeRemainingMinutes}:${atL.timeRemainingSeconds}` : atL]);
  if (L.lbAt && L.lbShownSet) {
    screen(game(3, 4, 30, 47, 60));
    L.lbShownSet(shownAt(265, 3)); const fresh = L.lbAt();
    L.lbShownSet(shownAt(265, 3, { at: Date.now() - 60e3 })); const stale = L.lbAt();
    T('9d. lbAt: the board at this frame\'s clock (4:25), never at one a minute old', () => [!!fresh && +fresh.timeRemainingMinutes === 4 && +fresh.timeRemainingSeconds === 25 && stale === null, [fresh && `${fresh.timeRemainingMinutes}:${fresh.timeRemainingSeconds}`, stale]]);
  } else T('9d. lbAt: the board at this frame\'s clock (4:25), never at one a minute old', () => [false, 'lbAt not loaded']);
  if (L.lbShownSet) L.lbShownSet(null);
}
// C: the Spread tile's held line leaving with its chance still at your bar — it had become the Winner tile's line — said "fell to 90%"
{
  const L = load(['cur', 'view', 'settings', 'tagBets', 'ladSpread', 'ladHoldMem', 'sameBetKey', 'namesOf'], { settings: { minConf: 85, open: true } });
  if (L.tagBets) L.tagBets(rec.pred, NM, 'ncaaw');
  Object.assign(L.cur, { sport: 'ncaaw', key: `ncaaw:${GID}`, gameId: GID, watch: { sport: 'ncaaw', id: GID }, game: game(3, 4, 30, 47, 73), gameAt: Date.now(), liveBox: [], boxAt: Date.now(), livePeriods: [], liveTeamBox: [], liveInjuries: [], data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done' });
  const draw = wlk => txt(L.ladSpread(rec, 'h', wlk)?.html);
  const h0 = draw(null), m = /MD −(\d+\.5) (\d+)% ← the first line at your (\d+)% bar now/.exec(h0);
  T('(guard) the Spread tile names MD\'s first line at your 85% bar', () => [!!m && +m[3] === 85, h0.slice(0, 400)]);
  let h1 = '';
  if (m) {
    const v = -m[1], row = { market: 'Spread', pick: `MD -${m[1]}`, team: 'MD', counts: 'score', confidence: 50, reason: '' };
    const wlk = L.sameBetKey(row, false, false, L.namesOf(rec), 'ncaaw', rec.at);
    L.ladHoldMem.set(`ncaaw:${GID}|sh`, { k: v, c: null, out: null, B: 85 }); h1 = draw(wlk);
  }
  const o = /MD −\d+\.5 is the Winner tile's line now \( ?(\d+)% ?\)/.exec(h1);
  T('10. (C) the line held at the bar now the Winner tile\'s: "MD −N is the Winner tile\'s line now (N%)", never "no longer likely" (1.84.16: no "moved out" after it)', () => [!!o && +o[1] >= 85 && !/no longer|moved out/.test(h1), o ? o[0] : h1.slice(0, 400)]);
  let h2 = '';
  if (m) { L.ladHoldMem.set(`ncaaw:${GID}|sh`, { k: -m[1] - 14, c: null, out: null, B: 85 }); h2 = draw(null); }
  const o2 = /MD −\d+\.5 no longer (?:likely|the line): (\d+)%/.exec(h2);
  T('(guard) a held line that breaks says "no longer likely: N%" (1.84.16: 10 points under a spread\'s bar)', () => [!!o2 && +o2[1] < 75, o2 ? o2[0] : h2.slice(0, 400)]);
}
// D: sideNm's fallback form — a row with a last name and no display name — against the others' own forms: "Williams" beside "A. Williams"
//    and "A. Williams" was taken as a name of her own
{
  const rows = UMBC(new Set([1, 2, 3])); const hw = rows[2]; hw.player = { ...hw.player, displayName: '' };
  const d1 = S.sideNm ? S.sideNm(hw, rows, 'dl') : null, d2 = S.sideNm ? S.sideNm(hw, rows, 'ld') : null;
  T('11. (D) Heidi with no display name, beside the two "A. Williams": "Heidi Williams" both ways — never a bare "Williams"', () => [d1 === 'Heidi Williams' && d2 === 'Heidi Williams', [d1, d2]]);
  T('(guard) a name of her own: "M. Crowley" display first, "Crowley" last name first', () => [S.sideNm && S.sideNm(rows[3], rows, 'dl') === 'M. Crowley' && S.sideNm(rows[3], rows, 'ld') === 'Crowley', S.sideNm && [S.sideNm(rows[3], rows, 'dl'), S.sideNm(rows[3], rows, 'ld')]]);
}
done();
