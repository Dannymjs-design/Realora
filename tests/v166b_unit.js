// 1.66.0 (b) — the live projection learnt from the game in college basketball (glLearn, in liveBase) and which way a live number has been
// going, said beside it (trd*: "running hot: up 8.0 in the last 10 min (128.0 → 136.0)"), with a warning on a shown total or a ★ line the
// number runs against ("trending toward your Under 139.5 — 61% now, was 84%"). Made-up fixtures (the shapes of Real's answers only).
//   node tests/v166b_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const NAMES = ['cur', 'view', 'settings', '~nhlSh', 'liveBase', 'trackPick', 'trackHtml', 'liveOf', 'pjSee', 'pjOf', 'ladTot', 'ladSpread', 'scalpHtml', 'fracLeftRaw',
  '~glLearn', '~GL_LEARN', '~trdOf', '~trdTxt', '~trdHtml', '~trdWarn', '~trdWarnHtml', '~trdPSee', '~trdLineWords', '~trdMem', '~trdPMem', '~trdGameNums'];
const load = (store = {}) => load0(NAMES, { settings: { minConf: 60, learn: true, totalsHigh: true }, ...store }, FILE ? { file: FILE } : {});
const tryV = f => { try { return f(); } catch (e) { return { err: String((e && e.message) || e).slice(0, 200) }; } };
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const near = (x, y, e) => Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= e;
const realNow = Date.now;
const ord = p => ['1st', '2nd', '3rd', '4th'][p - 1] || `${p}th`;

// ── fixtures: a made-up women's college game, "LR @ TX" (4 quarters of 10 minutes), and NBA / NHL games of the same shape ──────────────
const A = 5101, H = 5102, GID = 9166001, names = { a: ['LR', 'Little Rock'], h: ['TX', 'Texas'] };
const game = (sport, per, m, s, a, h, o = {}) => ({ id: GID, sport, season: 2027, seasonType: 'regular', status: 'inprogress', isClosed: false, period: per, periodName: ord(per), timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: A, homeTeamId: H, awayTeam: { key: 'LR', name: 'Little Rock' }, homeTeam: { key: 'TX', name: 'Texas' }, dateTime: new Date(realNow() - 90 * 60000).toISOString(), ...o });
const pre = (sport, pp, o = {}) => ({ sport, label: 'LR @ TX', kind: 'pre', at: realNow() - 3 * 3600000, ver: '1.65.2', names, tb: 85, frac: 1, fracRaw: 1, pred: { projected_points: pp, winner: { team: 'TX', win_probability: 80 }, team_picks: [], player_props: [] }, ...o });
const onScreen = (S, sport, g, preds) => { Object.assign(S.cur, { sport, key: `${sport}:${GID}`, gameId: GID, game: g, gameAt: realNow(), watch: { id: GID, sport }, preds, data: preds.live || preds.pre, phase: 'done', liveBox: [], liveTeamBox: [], liveInjuries: [], livePeriods: [], boxAt: realNow(), boxMom: null }); };

// ════ 1. college basketball's rest learnt from the game since the reading (glLearn in liveBase) ══════════════════════════════════════
{
  const S = load();
  // a pre-game reading of 60-74; 5:00 left in the 3rd quarter (37.5% of the game left), the score 20-50: TX well above what was expected of it by now
  const rec = pre('ncaaw', { away: 60, home: 74 }), g = game('ncaaw', 3, 5, 0, 20, 50), keep = JSON.stringify(rec);
  onScreen(S, 'ncaaw', g, { pre: rec, live: null, half: null, live2: null });
  const B = tryV(() => S.liveBase(rec, g, { noNote: true })), fl = S.fracLeftRaw(g, 'ncaaw');
  const plainA = 60 * fl, plainH = 74 * fl;
  check('1a: the reading\'s rest from here — before 1.66.0 its rest then × the time left (60 × 0.375 = 22.5, 74 × 0.375 = 27.75)', near(fl, 0.375, 1e-9), { fl });
  check('1b: college basketball learns each side\'s rest from the game since the reading: TX, far above what was expected of it by now, has more to come — LR less', !!B && !B.err && (B.gl?.rh ?? B.rh) > plainH + 0.5 && (B.gl?.ra ?? B.ra) < plainA - 1, B && { ra: B.gl?.ra ?? B.ra, rh: B.gl?.rh ?? B.rh, plainA, plainH }); // (1.70.5 hoops: a 30-point lead late in the 3rd is garbage time too — gtHoops moves the rest after glLearn, so glLearn's own answer is read from B.gl) (1.79.0: learnt in the anchored form, each side's points a possession at 200 possessions of the reading — 0.9 points more to come for TX where 60 points of it gave 2.0: a run no longer read as a rate)
  const gl = tryV(() => S.glLearn('ncaaw', plainA, plainH, fl, 20, 50));
  // (1.79.0, the owner's ruling 4: refitted as shrunk points a possession — 200 possessions a side for the split, 500 for the level — and shrunk pace, as expected here: no team box; 19.1 / 29.7 with 1.66.0's points)
  check('1c: …by glLearn — (n × live + k × prior) / (n + k) on each side\'s points a possession and on the level, bounded 0.6–1.6: 21.0 / 28.6', !!gl && !gl.err && near(gl.ra, 20.96, 0.05) && near(gl.rh, 28.63, 0.05) && near(B.gl?.ra ?? B.ra, gl.ra, 1e-9) && near(B.gl?.rh ?? B.rh, gl.rh, 1e-9) && near(B.gl?.m, gl.m, 1e-12), gl);
  check('1d: the reading\'s own number is never rewritten — its projected score as saved', JSON.stringify(rec) === keep, null);
  const tp = tryV(() => S.trackPick({ market: 'Total Points', pick: 'Under 139.5', team: 'game', counts: 'score', confidence: 70 }, false, rec, g, [], {}));
  const B2 = tryV(() => S.liveBase(rec, g, {})); // (1.70.0 (a), B: the tracker prices the game on screen at the panel's own moment — the late game's shape in its rest; B above is the reading's own moment, noNote)
  check('1e: every line priced from the rest moves with it — the total\'s tracker: still to come = the learnt rest', !!tp && !tp.err && near(+tp.nums?.more, B2.ra + B2.rh, 0.051), tp && { more: tp.nums?.more, rest: B2 && B2.ra + B2.rh });
  // at the reading's own moment nothing is learnt yet
  const recL = { ...pre('ncaaw', { away: 50, home: 70 }), kind: 'live', live: { away: 20, home: 50, period: '3', clock: '5:00' }, frac: fl, fracRaw: fl };
  const B0 = tryV(() => S.liveBase(recL, g, { noNote: true }));
  check('1f: at an in-game reading\'s own moment the rest is the reading\'s (30 and 20 — nothing learnt yet)', !!B0 && !B0.err && near(B0.ra, 30, 1e-9) && near(B0.rh, 20, 1e-9) && !B0.gl, B0 && { ra: B0.ra, rh: B0.rh });
  // the bounds: a side far over everything expected
  const gx = tryV(() => S.glLearn('ncaam', 10, 10, 0.5, 0, 400));
  check('1g: bounded — the level and each side\'s factor never past 0.6–1.6', !!gx && !gx.err && gx.m <= 1.6 + 1e-12 && gx.sh <= 1.6 + 1e-12 && gx.sa >= 0.6 - 1e-12, gx);
  check('1h: …and nothing at k = 1 (no time gone since the reading) or for a sport the games watched showed no gain in', tryV(() => S.glLearn('ncaam', 10, 10, 1, 5, 5) === null && S.glLearn('nba', 10, 10, 0.5, 5, 50) === null && S.glLearn('nhl', 1, 1, 0.5, 0, 3) === null) === true, null);
  // the NBA and the NHL: as before
  for (const [sp, pp, gm, f] of [['nba', { away: 110, home: 118 }, game('nba', 3, 6, 0, 60, 90), 0.375], ['nhl', { away: 2.8, home: 3.2 }, game('nhl', 2, 10, 0, 0, 3), 0.5]]) {
    const S2 = load(), r = pre(sp, pp); onScreen(S2, sp, gm, { pre: r, live: null, half: null, live2: null });
    const b = tryV(() => S2.liveBase(r, gm, { noNote: true })), fx = S2.fracLeftRaw(gm, sp);
    // (1.70.1 (n)'s first build R2: the NHL's rest is the reading's × the season's own share of regulation goals still to come — nhlSh —, not the clock's;
    //  nothing learnt from the game either way)
    let nh = null; try { nh = S2.nhlSh; } catch { nh = null; } // (a copy without it: the clock's own share)
    const sh = sp === 'nhl' && typeof nh === 'function' ? nh(3600 * (1 - fx)) : fx;
    // (1.70.1 (n): the NHL's 3rd walked by the game's state — each side's rate by its own state there (0-3 here), the reading's rest
    //  normalized at its own moment over every path from it (nhlQ: the pull's goals in it) — so its rest is the shape's within 5% (3.8%
    //  under for the side down 3, 1.6% over for the side up 3), never learnt)
    const tl = sp === 'nhl' && typeof nh === 'function' && /NHL_ST_C = /.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) ? 0.05 : 0, nr = (x, y) => (tl ? Math.abs(x - y) <= tl * y : near(x, y, 1e-9));
    check(`1i: ${sp}: the rest is the reading's rest × the time left${sp === 'nhl' ? ' (the NHL: by the season\'s time shape — R2 —, within 5% by the game\'s state in the 3rd — 1.70.1 (n))' : ''}, as before (the games watched: learning made it worse)`, near(fx, f, 1e-9) && !!b && !b.err && nr(b.ra, pp.away * sh) && nr(b.rh, pp.home * sh) && !b.gl, b && { ra: b.ra, rh: b.rh, sh });
  }
}

// ════ 2. which way a live number has been going (trdOf / trdTxt), from the looks pjSee keeps ═══════════════════════════════════════
const tot = (wk, have, more, secs, o = {}) => ({ kind: 'count', have, more, secs, ticks: false, pj: true, wk, ...o });
const looks = (S, wk, from, to, mk = (v, s) => tot(wk, 0, v, s), t0 = 1200, steps = 10, curve = x => x) => { const was = Date.now; let i = 0; try { for (; i <= steps; i++) { const s = t0 - (i * 600) / steps, v = from + (to - from) * curve(i / steps); Date.now = () => realNow() + i * 60000; S.pjSee(mk(v, s), realNow() + i * 60000); } } finally { Date.now = was; } };
{
  const S = load(), g = game('ncaaw', 4, 10, 0, 70, 66); onScreen(S, 'ncaaw', g, { pre: pre('ncaaw', { away: 60, home: 74 }), live: null, half: null, live2: null });
  const wk = `ncaaw:${GID}|w|T|game`;
  looks(S, wk, 128, 136);
  const n = tot(wk, 100, 36, 600), tr = tryV(() => S.trdOf(n)), tx = tryV(() => S.trdTxt(n));
  check('2a: a total that climbed 128 → 136 over the last 10 minutes of game time says so beside it', tx === 'running hot: up 8.0 in the last 10 min (128.0 → 136.0)', tx);
  const h = tryV(() => S.trdHtml(n));
  check('2b: …drawn as a small amber note with its arrow, and what it means on hover (where it has been going, not that it keeps going)', typeof h === 'string' && /class="trd t-mid"/.test(h) && /↗ running hot/.test(h) && /not that it keeps going/.test(h), h);
  check('2b2: …only on the newest reading\'s number, as the looks are (an older reading\'s number now is not where they stand)', tryV(() => S.trdTxt({ ...n, pj: undefined })) === '', tryV(() => S.trdTxt({ ...n, pj: undefined })));
  // a spike gone back; a small move; too few minutes seen
  const S2 = load(); onScreen(S2, 'ncaaw', g, { pre: pre('ncaaw', { away: 60, home: 74 }), live: null, half: null, live2: null });
  looks(S2, wk, 128, 136, undefined, 1200, 10, x => (x < 0.6 ? x * 2.8 : 1)); // (128 → 145 and back to 136)
  check('2c: a number that jumped and came back part way is no trend (the move must be one way)', tryV(() => S2.trdTxt(tot(wk, 100, 36, 600))) === '', tryV(() => S2.trdTxt(tot(wk, 100, 36, 600))));
  const S3 = load(); onScreen(S3, 'ncaaw', g, { pre: pre('ncaaw', { away: 60, home: 74 }), live: null, half: null, live2: null });
  looks(S3, wk, 128, 132);
  check('2d: a move under the sport\'s amount (college: 7 points of the total in 10 minutes) says nothing', tryV(() => S3.trdTxt(tot(wk, 100, 32, 600))) === '', null);
  const S4 = load(); onScreen(S4, 'ncaaw', g, { pre: pre('ncaaw', { away: 60, home: 74 }), live: null, half: null, live2: null });
  looks(S4, wk, 128, 140, undefined, 1200, 1);
  check('2e: …nor two looks alone (three at least, over half the window)', tryV(() => S4.trdTxt(tot(wk, 100, 40, 600))) === '', null);
  check('2f: a number going down is "running cold"', (() => { const S5 = load(); onScreen(S5, 'ncaaw', g, { pre: null, live: null, half: null, live2: null }); looks(S5, wk, 140, 131); return tryV(() => S5.trdTxt(tot(wk, 100, 31, 600))); })() === 'running cold: down 9.0 in the last 10 min (140.0 → 131.0)', null);
  check('2g: a player\'s number "climbing"', (() => { const S5 = load(); onScreen(S5, 'ncaaw', g, { pre: null, live: null, half: null, live2: null }); const pk = `ncaaw:${GID}|w|P|p:jones|pts`; looks(S5, pk, 14, 22); return tryV(() => S5.trdTxt(tot(pk, 15, 7, 600))); })() === 'climbing: up 8.0 in the last 10 min (14.0 → 22.0)', null);
  // a margin: from its own side, and the other side's the other way round
  const S6 = load(); onScreen(S6, 'ncaaw', g, { pre: null, live: null, half: null, live2: null });
  const mk = `ncaaw:${GID}|w|T|mar`, mar = (who, have, more, s) => ({ kind: 'margin', who, have, more, secs: s, ticks: false, pj: true, wk: mk, tot: 2400 });
  looks(S6, mk, 5, 13, (v, s) => mar('TX', 0, v, s));
  // (1.69.0 (k): a margin in words as Results writes it — "TX by 5.0 → 13.0" — the user's "Yes go with the recommendation"; it was "TX +5.0 → +13.0" / "LR −5.0 → −13.0")
  check('2h: a margin says whose way it has been moving: "moving TX\'s way: TX by 5.0 → 13.0"', tryV(() => S6.trdTxt(mar('TX', 4, 9, 600))) === 'moving TX\'s way: TX by 5.0 → 13.0 in the last 10 min', tryV(() => S6.trdTxt(mar('TX', 4, 9, 600))));
  check('2i: …and from the other side, the same margin: "moving away from LR: TX by 5.0 → 13.0"', tryV(() => S6.trdTxt(mar('LR', -4, -9, 600))) === 'moving away from LR: TX by 5.0 → 13.0 in the last 10 min', tryV(() => S6.trdTxt(mar('LR', -4, -9, 600))));
  // the NHL: one goal's move is no trend; two goals' is
  const Sn = load(), gn = game('nhl', 3, 10, 0, 2, 2); onScreen(Sn, 'nhl', gn, { pre: null, live: null, half: null, live2: null });
  const nk = `nhl:${GID}|w|T|game`; looks(Sn, nk, 5.6, 6.6);
  check('2j: the NHL — a total up one goal\'s worth (5.6 → 6.6) is no trend', tryV(() => Sn.trdTxt(tot(nk, 4, 2.6, 600))) === '', null);
  const Sn2 = load(); onScreen(Sn2, 'nhl', gn, { pre: null, live: null, half: null, live2: null }); looks(Sn2, nk, 5.6, 7.4);
  check('2k: …5.6 → 7.4 is: "running hot: up 1.8 in the last 10 min (5.6 → 7.4)"', tryV(() => Sn2.trdTxt(tot(nk, 4, 3.4, 600))) === 'running hot: up 1.8 in the last 10 min (5.6 → 7.4)', tryV(() => Sn2.trdTxt(tot(nk, 4, 3.4, 600))));
  // said from the move's own start: LR @ TEX's 3rd quarter (made-up numbers of its shape) — from the half's 128.6 a dip to 125.4, then the climb
  const at = (S5, k, pts) => { const was = Date.now; try { pts.forEach(([s, v], i) => { Date.now = () => realNow() + i * 60000; S5.pjSee(tot(k, 0, v, s), realNow() + i * 60000); }); } finally { Date.now = was; } };
  const S8 = load(); onScreen(S8, 'ncaaw', game('ncaaw', 3, 0, 15, 29, 76), { pre: null, live: null, half: null, live2: null });
  at(S8, wk, [[1200, 128.6], [1183, 127.5], [1039, 125.4], [890, 130.9], [848, 130.6], [779, 133.0], [615, 139.4]]);
  check('2m: a climb after a dip is said from where it began (the window\'s low): "up 14.0 in the last 7 min (125.4 → 139.4)"', tryV(() => S8.trdTxt(tot(wk, 105, 34.4, 615))) === 'running hot: up 14.0 in the last 7 min (125.4 → 139.4)', tryV(() => S8.trdTxt(tot(wk, 105, 34.4, 615))));
  // a new reading's jump at the half is no trend (SAS @ CLE's shape): the move's own start under a third of the window ago
  const S9 = load(); onScreen(S9, 'nba', game('nba', 3, 10, 15, 67, 67), { pre: null, live: null, half: null, live2: null });
  const bk = `nba:${GID}|w|T|game`; at(S9, bk, [[1762, 238.8], [1669, 240.3], [1484, 236.6], [1440, 242.4], [1335, 243.8]]);
  check('2n: a jump of 7.2 in 2 minutes (a new reading at the half) is no trend — a third of the window at least', tryV(() => S9.trdTxt(tot(bk, 134, 109.8, 1335))) === '', tryV(() => S9.trdTxt(tot(bk, 134, 109.8, 1335))));
  // never once the game is over
  const S7 = load(); onScreen(S7, 'ncaaw', g, { pre: null, live: null, half: null, live2: null }); looks(S7, wk, 128, 136); S7.cur.game = { ...g, status: 'closed', isClosed: true };
  check('2l: nothing once the game is no longer in play', tryV(() => S7.trdTxt(tot(wk, 100, 36, 600))) === '', null);
}

// ════ 3. the warning on a line the number runs against (trdWarn) ═════════════════════════════════════════════════════════════════════
{
  const S = load(), g = game('ncaaw', 4, 10, 0, 70, 66); onScreen(S, 'ncaaw', g, { pre: null, live: null, half: null, live2: null });
  const wk = `ncaaw:${GID}|w|T|game`, ek = `${wk}|under|139.5`, U = (v, s) => tot(wk, 0, v, s, { line: 139.5, dir: 'under', ek });
  const was = Date.now;
  try { for (let i = 0; i <= 10; i++) { const s = 1200 - i * 60, v = 128 + 0.8 * i, p = 0.84 - 0.023 * i; Date.now = () => realNow() + i * 60000; S.pjSee(U(v, s), realNow() + i * 60000); tryV(() => S.trdPSee(U(v, s), p)); } } finally { Date.now = was; }
  const n = { ...U(136, 600), have: 100, more: 36 };
  check('3a: the line\'s words as the panel writes them ("Under 139.5")', tryV(() => S.trdLineWords(n)) === 'Under 139.5', tryV(() => S.trdLineWords(n)));
  const w = tryV(() => S.trdWarn(n, 'Under 139.5', true, 61));
  check('3b: a ★ Under the total climbs toward: "trending toward your Under 139.5 — 61% now, was 84%"', w === 'trending toward your Under 139.5 — 61% now, was 84%', w);
  check('3c: a shown line (not yours): "this"', tryV(() => S.trdWarn(n, 'Under 139.5', false, 61)) === 'trending toward this Under 139.5 — 61% now, was 84%', null);
  const past = { ...n, more: 41.5 };
  check('3d: once the number is past the line: "running past …"', /^running past your Under 139\.5 — 52% now, was 84%$/.test(String(tryV(() => S.trdWarn(past, 'Under 139.5', true, 52)))), tryV(() => S.trdWarn(past, 'Under 139.5', true, 52)));
  check('3e: an Over the number moves toward gets no warning', tryV(() => S.trdWarn({ ...n, dir: 'over', ek }, 'Over 139.5', true, 61)) === '', null);
  check('3f: nor a line whose chance has fallen under 5 points', tryV(() => S.trdWarn(n, 'Under 139.5', true, 81)) === '', null);
  const wh = tryV(() => S.trdWarnHtml(n, 'Under 139.5', true, 61));
  check('3g: drawn as a ⚠ line in the cards\' "bad" colour (no new style)', typeof wh === 'string' && /^<div class="trdw t-bad small"[^>]*>⚠ trending toward your Under 139\.5/.test(wh), wh);
  check('3h: a margin\'s line in the panel\'s words ("TX −5.5")', tryV(() => S.trdLineWords({ kind: 'margin', who: 'TX', line: 5.5, dir: 'over' })) === 'TX −5.5', tryV(() => S.trdLineWords({ kind: 'margin', who: 'TX', line: 5.5, dir: 'over' })));
}

// ════ 4. tab memory only: nothing stored, the high / low record as it was ═══════════════════════════════════════════════════════════
{
  const store = {}, S = load(store), g = game('ncaaw', 4, 10, 0, 70, 66); onScreen(S, 'ncaaw', g, { pre: null, live: null, half: null, live2: null });
  const wk = `ncaaw:${GID}|w|T|game`; looks(S, wk, 128, 136); tryV(() => S.trdPSee(tot(wk, 0, 136, 600, { ek: `${wk}|under|139.5`, line: 139.5, dir: 'under' }), 0.6));
  const keys = Object.keys(S.store);
  check('4a: the trend\'s looks are this tab\'s alone — no storage key of their own', !keys.some(k => /trd|trend/i.test(k)) && tryV(() => S.trdMem instanceof Map && S.trdMem.size >= 1) === true, keys);
  const pj = tryV(() => S.pjOf(tot(wk, 100, 36, 600)));
  check('4b: the high / low / avg record (pjhist) as before: 11 looks, high 136, low 128', !!pj && !pj.err && pj.n === 11 && near(pj.hi, 136, 1e-9) && near(pj.lo, 128, 1e-9), pj);
}

// ════ 5. what the panel draws ═══════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const fnText = name => { const i = SRC.indexOf(`function ${name}(`); if (i < 0) return ''; const j = SRC.indexOf('\n  }\n', i); return SRC.slice(i, j); };
  check('5a: a ★ line\'s warning on a tile is drawn inside the ★ element (lmine nolog — never in the watch log or the problem report)', /<div class="lmine nolog">[^\n]*\$\{tw\}/.test(fnText('ladMine')) && /trdWarnHtml\(st\.nums, words\(e\), true/.test(fnText('ladMine')), null);
  check('5b: …and in "Your bets on this game" inside its box (mbbox nolog)', /trdWarnHtml\(st\.nums, e\.x, true, pctNow\)/.test(fnText('mbHtml')) && /mbbox nolog/.test(fnText('mbHtml')), null);
  const mi = SRC.indexOf('1.66.0 (b) — which way the live projection'), mj = SRC.indexOf('/** Where a shown pick stands right now', mi), mod = mi > 0 && mj > mi ? SRC.slice(mi, mj) : '';
  check('5c: the trend module sends nothing, stores nothing and logs nothing (no request, no storage write, no problem-log line)', !!mod && !/\b(gs|GM_setValue|GM_xmlhttpRequest|realGet|fetch|note|noteOnce|askClaude)\(/.test(mod) && !/\bprice\b|\bodds\b/i.test(mod.replace(/never a price/g, '')), mod.length);
}

// ════ 6. on screen: a game running hot — the Under card, the Total tile and Wait for the drop ═════════════════════════════════════
{
  const S = load(), rec = pre('ncaaw', { away: 60, home: 74 }), preds = { pre: rec, live: null, half: null, live2: null };
  const pick = { market: 'Total Points', pick: 'Under 139.5', team: 'game', counts: 'score', confidence: 72, reason: '' };
  rec.pred.team_picks = [pick];
  const was = Date.now; let last = null, tile = null, card = null;
  try {
    // from the 3rd quarter's start (30-38) the game scores 5 a minute against the reading's 3.35: on track for 135, then higher each minute
    for (let i = 0; i <= 10; i++) {
      const g = game('ncaaw', 3, 10 - i, 0, 30 + 2 * i, 38 + 3 * i); Date.now = () => realNow() + i * 60000; onScreen(S, 'ncaaw', g, preds);
      tryV(() => S.trdGameNums()); last = tryV(() => S.liveOf(pick, false, rec)); card = tryV(() => S.trackHtml(pick, false, rec));
    }
    tile = tryV(() => S.ladTot(rec));
  } finally { Date.now = was; }
  const t = strip(card);
  check('6a: the Under card in play the total climbs past: the warning in place of the number\'s way alone — in words, the climb\'s numbers, no % (1.22: the cards\' live line has no live %)', /on track for/.test(t) && /⚠ (trending toward|running past) this Under 139\.5 — \d+\.\d → \d+\.\d in the last \d+ min/.test(t) && !/%/.test(t), t.slice(0, 400));
  check('6b: the Total tile\'s head says the total has been running hot', !!tile && !tile.err && /running hot: up \d+\.\d in the last 10 min \(\d+\.\d → \d+\.\d\)/.test(strip(tile.html)), tile && strip(tile.html).slice(0, 500));
  const n = last && last.nums, sc = n ? tryV(() => S.trdTxt(n)) : '';
  check('6c: the game\'s own total, priced for the tiles each draw (trdGameNums), has the trend whichever tab is open', typeof sc === 'string' && /^running hot: up/.test(sc), sc);
}

done();
