// 1.66.0 (b), its review — each finding a check that fails on the build before the fix (dea7567): (1) "was N%" kept past a minute when a
// line is priced each second; (2) a new reading's lone jump is no trend; (3) a slow steady climb is warned by the longer view; (4) the drift
// trigger never spends a reading on a price only glLearn moved; (5) the words say the rest is learnt; (6) trdGameNums leaves pjhist alone.
// Made-up fixtures.   node tests/v166b_rev_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const NAMES = ['cur', 'settings', 'liveBase', 'trackPick', 'anchorLive', 'pjSee', 'pjOf', 'scalpHtml', 'fracLeftRaw', 'mdlLineHtml',
  '~trdOf', '~trdTxt', '~trdWarn', '~trdPSee', '~trdMem', '~trdPMem', '~trdGameNums'];
const load = () => load0(NAMES, { settings: { minConf: 60, learn: true, totalsHigh: true } }, FILE ? { file: FILE } : {});
const tryV = f => { try { return f(); } catch (e) { return { err: String((e && e.message) || e).slice(0, 200) }; } };
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const realNow = Date.now, GID = 9166900;
const game = (sport, per, m, s, a, h) => ({ id: GID, sport, season: 2027, seasonType: 'regular', status: 'inprogress', isClosed: false, period: per, periodName: ['1st', '2nd', '3rd', '4th'][per - 1], timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'LR', name: 'Little Rock' }, homeTeam: { key: 'TX', name: 'Texas' }, dateTime: new Date(realNow() - 90 * 60000).toISOString() });
const names = { a: ['LR', 'Little Rock'], h: ['TX', 'Texas'] };
const reading = (sport, pp, o = {}) => ({ sport, label: 'LR @ TX', kind: 'pre', at: realNow() - 3 * 3600000, ver: '1.65.2', names, tb: 85, frac: 1, fracRaw: 1, pred: { projected_points: pp, winner: { team: 'TX', win_probability: 80 }, team_picks: [], player_props: [] }, ...o });
const onScreen = (S, sport, g, preds = {}) => Object.assign(S.cur, { sport, key: `${sport}:${GID}`, gameId: GID, game: g, gameAt: realNow(), watch: { id: GID, sport }, preds, data: preds.pre || null, phase: 'done', liveBox: [], liveTeamBox: [], liveInjuries: [], livePeriods: [], boxAt: realNow(), boxMom: null });
const wk = `ncaaw:${GID}|w|T|game`, ek = `${wk}|under|139.5`;
const U = (v, secs) => ({ kind: 'count', have: 0, more: v, secs, ticks: false, pj: 1, wk, ek, line: 139.5, dir: 'under' });
// looks at Real's reads: [secs left, the number, the Under's chance], one a game-minute of wall time apart
const feed = (S, pts, t0 = 0) => { const was = Date.now; try { pts.forEach(([secs, v, p], i) => { const now = realNow() + (t0 + i) * 60000; Date.now = () => now; S.pjSee(U(v, secs), now); if (p != null) tryV(() => S.trdPSee(U(v, secs), p)); }); } finally { Date.now = was; } };

// ════ 1. "was N%" holds while the card is priced once a second ════════════════════════════════════════════════════════════════════════
{
  const S = load(); onScreen(S, 'ncaaw', game('ncaaw', 4, 10, 0, 50, 50));
  const was = Date.now;
  try {
    for (let i = 0; i <= 10; i++) {
      const secs = 1800 - i * 60, v = 128 + 0.8 * i, p = (90 - 2.8 * i) / 100, now = realNow() + i * 60000;
      Date.now = () => now; S.pjSee(U(v, secs), now); tryV(() => S.trdPSee(U(v, secs), p));
      // the risk fold in view: the line priced each second at the clock shown, ahead of Real's read…
      if (i > 0) for (let s = 1; s < 60; s++) tryV(() => S.trdPSee(U(v, secs - s), p));
      // …and a draw at Real's read, half a minute behind it
      tryV(() => S.trdPSee(U(v, secs - 29), p));
    }
  } finally { Date.now = was; }
  const w = tryV(() => S.trdWarn(U(136, 1200), 'Under 139.5', true, 62));
  check('R1a: a card priced once a second (its risk fold in view) and drawn at Real\'s read behind it still says the chance when the climb began: "was 90%"', w === 'trending toward your Under 139.5 — 62% now, was 90%', w);
  const a = tryV(() => S.trdPMem.get(ek));
  check('R1b: …its chances kept one a 15 s of game time, in time order, bounded (not one a call)', Array.isArray(a) && a.length >= 30 && a.length <= 60 && a.every((x, i) => !i || x[0] > a[i - 1][0]), Array.isArray(a) ? a.length : a);
}

// ════ 2. a new reading's jump is never a trend by itself ═══════════════════════════════════════════════════════════════════════════════
{
  const flat = [128.4, 127.6, 128.9, 128.1, 128.7, 128.3, 128.8, 128.5, 128.2, 128.6, 128.4].map((v, i) => [1800 - i * 60, v, 0.9]);
  const S = load(); onScreen(S, 'ncaaw', game('ncaaw', 3, 9, 50, 30, 38)); feed(S, [...flat, [1190, 137.5, 0.72]]);
  check('R2a: ten flat minutes, then one look at a halftime reading\'s 137.5 — no trend', tryV(() => S.trdTxt(U(137.5, 1190))) === '', tryV(() => S.trdTxt(U(137.5, 1190))));
  check('R2b: …and no ⚠ on a ★ Under 139.5 for it', tryV(() => S.trdWarn(U(137.5, 1190), 'Under 139.5', true, 72)) === '', tryV(() => S.trdWarn(U(137.5, 1190), 'Under 139.5', true, 72)));
  const S2 = load(); onScreen(S2, 'ncaaw', game('ncaaw', 3, 9, 50, 30, 38)); feed(S2, [[1800, 130], [1600, 128], [1300, 137]]);
  check('R2c: a move of two looks (its start and now — now never counted twice) is no trend', tryV(() => S2.trdTxt(U(137, 1300))) === '', tryV(() => S2.trdTxt(U(137, 1300))));
  // the climb after the jump, read on its own: 137.5 → 145.5 over the next 8 minutes
  const S3 = load(); onScreen(S3, 'ncaaw', game('ncaaw', 3, 2, 0, 30, 38));
  const after = Array.from({ length: 9 }, (_, i) => [1190 - (i + 1) * 60, 137.5 + i, null]);
  feed(S3, [...flat.slice(4), [1190, 137.5], ...after]);
  check('R2d: the climb after a jump is read on its own, from the look that holds it: "up 8.0 in the last 9 min (137.5 → 145.5)"', tryV(() => S3.trdTxt(U(145.5, 650))) === 'running hot: up 8.0 in the last 9 min (137.5 → 145.5)', tryV(() => S3.trdTxt(U(145.5, 650))));
  // with the reading on screen: the looks before its save are another reading's number
  const S4 = load(), lr = reading('ncaaw', { away: 60, home: 74 }, { kind: 'half', at: realNow() + 10.5 * 60000 });
  onScreen(S4, 'ncaaw', game('ncaaw', 3, 2, 0, 30, 38), { pre: reading('ncaaw', { away: 60, home: 70 }), half: lr });
  feed(S4, [...flat.map(([s, v]) => [s, v - 6]), [1190, 137.5], ...after.slice(0, 2)]);
  check('R2e: with the halftime reading on screen, the looks before it are not its number: 122 → 137.5 → 138.5 is no trend', tryV(() => S4.trdTxt(U(138.5, 1070))) === '', tryV(() => S4.trdTxt(U(138.5, 1070))));
}

// ════ 3. a slow steady climb: the longer view ═════════════════════════════════════════════════════════════════════════════════════════
{
  const S = load(); onScreen(S, 'ncaaw', game('ncaaw', 4, 5, 0, 60, 66));
  const pts = Array.from({ length: 31 }, (_, i) => [2100 - i * 60, 128 + 0.65 * i, (90 - 2.3 * i) / 100]);
  feed(S, pts.slice(0, 11));
  const w10 = tryV(() => S.trdWarn(U(134.5, 1500), 'Under 139.5', true, 67));
  check('R3a: 6.5 a 10 minutes — under the sport\'s amount — yet the ★\'s chance down 23 since it was shown: "⚠ the projection has climbed 128.0 → 134.5 since your Under 139.5 was shown — 67% now, was 90%"', w10 === 'the projection has climbed 128.0 → 134.5 since your Under 139.5 was shown — 67% now, was 90%', w10);
  check('R3b: …a shown line that is not yours: "since this Under 139.5 was shown"', tryV(() => S.trdWarn(U(134.5, 1500), 'Under 139.5', false, 67)) === 'the projection has climbed 128.0 → 134.5 since this Under 139.5 was shown — 67% now, was 90%', null);
  check('R3c: …nothing while its chance has fallen less than 15', tryV(() => S.trdWarn(U(134.5, 1500), 'Under 139.5', true, 76)) === '', null);
  feed(S, pts.slice(11, 13), 11);
  check('R3d: the number\'s words say the longer climb once it reaches the sport\'s amount: "running hot: up 7.8 in the last 12 min (128.0 → 135.8)"', tryV(() => S.trdTxt(U(135.8, 1380))) === 'running hot: up 7.8 in the last 12 min (128.0 → 135.8)', tryV(() => S.trdTxt(U(135.8, 1380))));
  // the line was shown before the newest reading: the longer view starts at the reading — "since the reading"
  const S2 = load(), rd = reading('ncaaw', { away: 60, home: 70 }, { kind: 'half', at: realNow() + 4.5 * 60000 });
  onScreen(S2, 'ncaaw', game('ncaaw', 4, 5, 0, 60, 66), { pre: reading('ncaaw', { away: 60, home: 74 }), half: rd });
  feed(S2, pts.slice(0, 16));
  const w2 = tryV(() => S2.trdWarn(U(137.75, 1200), 'Under 139.5', true, 55));
  check('R3e: a line shown before the newest reading: "the projection has climbed 131.3 → 137.8 since the reading — your Under 139.5 55% now, was 79%"', w2 === 'the projection has climbed 131.3 → 137.8 since the reading — your Under 139.5 55% now, was 79%', w2);
}

// ════ 4. the drift trigger never spends a reading on a price only glLearn moved ════════════════════════════════════════════════════════
{
  const S = load(), rec = reading('ncaaw', { away: 60, home: 72 }), t = { market: 'Spread', pick: 'TX -6.5', team: 'TX', counts: 'score', confidence: 75, reason: '' };
  const g = game('ncaaw', 2, 5, 0, 30, 31); onScreen(S, 'ncaaw', g, { pre: rec });
  const p = o => { const st = tryV(() => S.anchorLive(S.trackPick(t, false, rec, g, [], o), t)); return st && Number.isFinite(st.p) ? st : null; };
  const le = p({}), pl = p({ noLearn: true });
  check('R4a: the tracker passes o.noLearn to liveBase — the price without the learnt rest differs from the learnt one', !!le && !!pl && Math.abs(le.p - pl.p) > 0.02, { learnt: le && le.p, plain: pl && pl.p });
  check('R4b: …and marks a price the learnt rest moved (gl), as en marks the empty net', !!le && le.gl === 'learn' /* (1.70.5 (hoops): st.gl names what moved the rest — 'learn', 'gt' or 'both' — for Wait for the drop's words; it was true) */ && !pl.gl, { learnt: le && le.gl, plain: pl && pl.gl });
  check('R4c: the live check\'s drift trigger prices such a line again without it (noLearn), as it does the empty net (noEn)', /if \(\(st\?\.en \|\| st\?\.gl\) && !st\.done\) st = anchorLive\(trackPick\(t, isProp, base, game, cur\.liveBox, \{ noEn: !!st\.en, noLearn: !!st\.gl \}\), t\);/.test(SRC), null);
}

// ════ 5. the words say the rest is learnt from the game ═══════════════════════════════════════════════════════════════════════════════
{
  const pick = { market: 'Total Points', pick: 'Under 122.5', team: 'game', counts: 'score', confidence: 75, reason: '' }; // (1.84.16: 122.5, a line that waits — 128.5 is at 75 to 84% there now, and stands under "About 4 in 5", the owner's "Yes to all eight")
  const rec = reading('ncaaw', { away: 60, home: 74 }); rec.pred.team_picks = [pick];
  const S = load(); onScreen(S, 'ncaaw', game('ncaaw', 3, 5, 0, 20, 50), { pre: rec });
  const h = strip(tryV(() => S.scalpHtml(rec)));
  // (1.70.0 (a), B: 118.8 before the late game's scoring shape moved the women's college rest, 120.9 with it; 1.70.5 (hoops): 119.2 — a 30-point lead late in the 3rd is garbage time, gtHoops — pinned, and liveBase's own number the same; 1.79.0: 119.9 — learnt in the anchored form, points a possession at their own weight, glLearn)
  const B5 = tryV(() => S.liveBase(rec, S.cur.game, {})), own = B5 && Number.isFinite(B5.ra) && Number.isFinite(B5.rh) ? (20 + 50 + B5.ra + B5.rh).toFixed(1) : '?';
  check(`R5a: Wait for the drop in college: "On track for 120 at the reading's rate, learnt from the game so far, from here" — liveBase's own number (${own}) — (not the reading's rate alone; one decimal since 1.67.0 m2 — it said 119.0)`, own === '119.9' && /On track for 120 at the reading's rate, learnt from the game so far and slowed for garbage time, from here/.test(h) /* (1.70.5 (hoops): the words name both moves — glLearn's and gtHoops' — GL_SAY) */ /* (1.84.45: points in whole numbers, as the Total tile says them — 119.9 is 120) */ && !/at the reading's rate from here/.test(h), h.slice(0, 300));
  const pickN = { market: 'Total Points', pick: 'Under 240.5' /* (1.84.27: 215.5 is at 6% by then, and a line under 50% has left the list) */, team: 'game', counts: 'score', confidence: 75, reason: '' };
  const recN = reading('nba', { away: 110, home: 118 }); recN.pred.team_picks = [pickN];
  const S2 = load(); onScreen(S2, 'nba', game('nba', 3, 6, 0, 60, 90), { pre: recN });
  const hN = strip(tryV(() => S2.scalpHtml(recN)));
  check('R5b: …the NBA (no learning) as before: "at the reading\'s rate from here"', /On track for [\d.]+ at the reading's rate from here/.test(hN), hN.slice(0, 300));
  // (1.69.0 (k): the line shows only 3+ points from the head's figure and is said against it, no bracket — "scoring model now: 123.0 — 4.2 over on track" —; the learnt figure is named in its hover; the user's "Yes go with the recommendation"; it was "(the reading, learnt from the game: 118.8)" in the line)
  const mOf = (gl, v) => String(tryV(() => S.mdlLineHtml({ ticks: false, secs: 900 }, { have: 70, more: 48.8, kind: 'count', ...(gl ? { gl: true } : {}) }, v)) || '');
  const m1 = mOf(true, 123), m0 = mOf(false, 123), mNear = mOf(true, 121);
  const old166 = /\(the reading, learnt from the game: 118\.8 ?\)/.test(strip(mOf(true, 121)) + strip(m1));
  // (1.70.12 (s) moved R5c: the gap is measured against the raw number beside the head's Settled figure and named "raw" — "— 4.2 over raw";
  //  "on track" before. Either word passes; the figures and the hover are checked as before)
  check('R5c: the scoring model\'s line, 3+ from the head, is said against it ("— 4.2 over on track") with the learnt figure named in its hover; without learning, the hover says the reading\'s figure alone; 2.2 away it is not shown', old166 ? false : /^scoring model now: 123\.0 — 4\.2 over (?:on track|raw)$/.test(strip(m1)) && /title="[^"]*learnt from the game/.test(m1) && /^scoring model now: 123\.0 — 4\.2 over (?:on track|raw)$/.test(strip(m0)) && !/learnt from the game/.test(m0) && mNear === '', { m1: strip(m1), m0: strip(m0), mNear });
}

// ════ 6. the game's own numbers looked at each draw stay in tab memory — pjhist as before ═══════════════════════════════════════════════
{
  const S = load(), rec = reading('ncaaw', { away: 60, home: 74 }); const was = Date.now;
  try { for (let i = 0; i <= 4; i++) { const now = realNow() + i * 60000; Date.now = () => now; onScreen(S, 'ncaaw', game('ncaaw', 3, 9 - i, 0, 30 + 2 * i, 38 + 3 * i), { pre: rec }); tryV(() => S.trdGameNums()); } } finally { Date.now = was; }
  const keys = Object.keys(S.store), tm = tryV(() => [...S.trdMem.keys()]);
  check('R6: trdGameNums (every draw, whichever tab is open) looks into the trend\'s tab memory only — no pjhist written', !keys.includes('pjhist') && Array.isArray(tm) && tm.some(k => /\|w\|T\|/.test(k)), { keys, tm });
}

done();
