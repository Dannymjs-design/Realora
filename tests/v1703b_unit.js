// 1.70.3 (B) — the pull window on the NHL's "Empty Net Goal" card (the user, Dec 19 2026, offered "The pull window on the NHL's Empty Net
// Goal card, from the CHI @ OTT watch. It would say something like "OTT likely pulls the goalie from about 1:40 left at 1 down" … It tells
// you when the empty-net and late-total risk starts, which matters for timing a hockey stop loss. Display only, no new reads." — "Build the
// top three"). The card said "OTT up 1 with 4:12 left — the goalie pull is likely late" / "— a pull late if it stays within two"; it now
// says who pulls and when, from the walk's own figures (pullWin / pullSay / PULL_3W beside pullAt), and the LIVE line's and the Total
// tile's own row (nhlNow) says the same clause:
//   • 1 or 2 down, the regular season (PULL_RS: about 1:40 / 2:30 left, the walk's window a minute before it — PULL_RAMP):
//       before the window   "CHI likely pulls its goalie from about 1:40 left at 1 down"
//       in it               "CHI is in its usual pull window (typically about 1:40 left at 1 down)"
//       past its middle     "past CHI's usual pull time (about 1:40 at 1 down) — it can come any moment"
//   • before the 3rd's last 10:00 (ENW_FROM, the level case's switch too): "if it stays 1 down, CHI likely pulls its goalie from about
//     1:40 left in the 3rd"
//   • the play-offs: 1.29's (PULL_SECS: 2:30 / 4:00), unmeasured — said as the panel's estimate: "CHI's pull is priced from about 2:30
//     left at 1 down (an estimate — play-offs unmeasured)", "CHI is in its priced pull window (…)", "past CHI's priced pull time (…, an
//     estimate) — …";
//     never the regular season's; 3 down there: 1.29's own words (no pull)
//   • 3 down, the regular season (PULL_3: the window from where its share first reaches half its peak, 5:40, to the peak, 3:30): "CHI may
//     pull 3 down from about 5:40 left — most often around 3:30", "CHI is in the 3-down pull window (most often around 3:30 left)",
//     "past the 3-down peak (about 3:30 left) — CHI's net can still come out"
//   • level in the 3rd's last 10:00: "whoever falls 1 behind likely pulls its goalie from about 1:40 left" (past it: "can pull at once")
//   • 4 or more apart: "a pull 4 down is rare — the panel prices none until it's closer"
//   • a side's own question: the leader's is the pull's (the same words); a side behind "needs the lead first — it's the side likely to
//     pull, from about 1:40 left at 1 down" (past it: "(usually from about 1:40 at 1 down)"; 3 down, 4+ down: "CHI needs the lead first")
//   • the net already empty (Real's "Empty Net"): the words as before
// Words only: the card's price is 1.70.2's at every state (a guard against 5d23c56, 1.70.2 on main), the row's chance too, and it has no
// price — so no words — at a reading's own moment (noNote, nhlQuiet: the lines sent to Claude) or in the drift trigger's price (noEn).
// Every form fits the second panel's 120 characters (d2l's clip). Section 8 is the review of the first build (677305b): each of its checks
// fails there. Section 9 is the re-review of fcd1d42: each of its checks fails there.
// Made-up games in Real's shapes (no answer of Real's is kept here). "(guard)" checks pass on 677305b and fcd1d42 too; those of sections
// 1–7 and 8.2d, 8.2e and 8.7b on 1.70.2 as well (8.3c and 9.2c, guards of the reviews, fail there: 1.70.2's words, no PULL_3W).
//   node tests/v1703b_unit.js   (RP_FILE=<another copy of the script> runs it on that copy: on 1.70.2 every check but those guards fails,
//   on 677305b every check of section 8 but its guards, on fcd1d42 every check of section 9 but its guard; a name the copy lacks makes
//   its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const pc = r => (r && Number.isFinite(r.p) ? Math.round(r.p * 1000) / 10 : null);
const strip = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// CHI @ OTT, the game the idea came from (Real's game 2026020560) — made up here: the scores and clocks below are the test's own
const AWY = { id: 1, key: 'CHI', name: 'Blackhawks', avatar: 'c1h2i3c4a5' }, HOM = { id: 2, key: 'OTT', name: 'Senators', avatar: 'o1t2t3a4w5' };
/** Real's game with sx seconds of regulation left (its period and clock from them) */
const G = (a, h, sx, x = {}) => { const per = 3 - Math.floor((sx - 1e-9) / 1200), left = sx - (3 - per) * 1200;
  return { id: 560, sport: 'nhl', season: 2026, seasonType: 'regularseason', status: 'inprogress', isClosed: false, period: per, periodName: ['', '1st', '2nd', '3rd'][per],
    timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: Math.round(left % 60), awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: AWY, homeTeam: HOM, ...x }; };
const PO = { seasonType: 'post' };
const note = (display, context = null, av = null) => ({ context, additionalInfo: { ephemeralInfo: { display, ...(av ? { avatarSource: `assets/teams/default/small/${av}.webp` } : {}) } } });
const REC = () => ({ sport: 'nhl', at: Date.now() - 3600e3, kind: 'pre', label: 'CHI @ OTT', names: { a: ['CHI', 'Blackhawks'], h: ['OTT', 'Senators'] }, frac: 1, fracRaw: 1,
  pred: { projected_points: { away: 2.8, home: 3.2 }, winner: { team: 'OTT', win_probability: 56 }, team_picks: [], player_props: [] } });
const NAMES = ['trackPick', 'trackHtml', 'liveBase', 'cur', 'stopSee', 'nhlQuiet', 'pullWin', 'pullSay', 'PULL_RS', 'PULL_SECS', 'PULL_RAMP', 'PULL_3', 'pull3At', 'nhlLiveHtml', 'nhlTileHtml', '~nhlSeen'];
const mk = (names = NAMES, opts = {}) => { const S = opts.src ? load0(names, { settings: { minConf: 60 } }, opts) : load(names, { settings: { minConf: 60 } }, opts); Object.assign(S.cur, { sport: 'nhl', watch: { sport: 'nhl', id: 560 }, key: 'nhl:560' }); return S; };
const set = (S, g) => { Object.assign(S.cur, { game: g, livePeriods: [], liveBox: [], liveTeamBox: [], boxAt: Date.now(), finalBox: null }); return g; };
/** Real's game seen with its notice (the live check's read: stopSee(was, game, at, 'read')), and shown */
const see = (S, g) => { const was = S.cur.game || g; S.stopSee(was, g, Date.now(), 'read'); set(S, { ...g }); return S.cur.game; };
const rec = REC();
const EN = (market, team, pick = 'Yes') => ({ market, pick, team, counts: 'other', confidence: 60, reason: 'r' });
const GAME = EN('Empty Net Goal Scored', 'game'), CHI = EN('CHI Empty Net Goal', 'CHI'), OTT = EN('OTT Empty Net Goal', 'OTT');
const S = mk();
const q = (t, g, o) => { set(S, g); return S.trackPick(t, false, rec, g, [], o); };
const say = (t, g, o) => { const r = q(t, g, o); return r ? r.txt : null; };
const is = (got, want) => [got === want, got];

// ─────────────────────────────── 1. the regular season — the game's question ───────────────────────────────
T('1a. 1 down before the window (2-3, 4:12 left): "OTT up 1 with 4:12 left — CHI likely pulls its goalie from about 1:40 left at 1 down" (1.70.2: "— the goalie pull is likely late")',
  () => is(say(GAME, G(2, 3, 252)), 'OTT up 1 with 4:12 left — CHI likely pulls its goalie from about 1:40 left at 1 down'));
T('1b. …with ~15 min left (before the 3rd\'s last 10:00): the condition and the period, "if it stays 1 down, … in the 3rd" (1.70.2: "— a pull late if it stays within two"; 677305b: the 4:12 words, a forecast — 1.70.3 (B)\'s review)', () => is(say(GAME, G(2, 3, 900)), 'OTT up 1 with ~15 min left — if it stays 1 down, CHI likely pulls its goalie from about 1:40 left in the 3rd'));
T('1c. …with 2:41 left: still before the window (it opens a minute before 1:40 — PULL_RAMP)', () => is(say(GAME, G(2, 3, 161)), 'OTT up 1 with 2:41 left — CHI likely pulls its goalie from about 1:40 left at 1 down'));
T('1d. 1 down inside the window (2:20 left): "CHI is in its usual pull window (typically about 1:40 left at 1 down)"', () => is(say(GAME, G(2, 3, 140)), 'OTT up 1 with 2:20 left — CHI is in its usual pull window (typically about 1:40 left at 1 down)'));
T('1e. …at 2:40 and at 1:40 left: in it (its edges)', () => { const a = say(GAME, G(2, 3, 160)), b = say(GAME, G(2, 3, 100)); return [/ — CHI is in its usual pull window \(typically about 1:40 left at 1 down\)$/.test(a) && / — CHI is in its usual pull window/.test(b), [a, b]]; });
T('1f. 1 down past the usual time, no empty net heard (1:20 left): "past CHI\'s usual pull time (about 1:40 at 1 down) — it can come any moment"', () => is(say(GAME, G(2, 3, 80)), "OTT up 1 with 1:20 left — past CHI's usual pull time (about 1:40 at 1 down) — it can come any moment"));
T('1g. …and with 0:20 left', () => is(say(GAME, G(2, 3, 20)), "OTT up 1 with 0:20 left — past CHI's usual pull time (about 1:40 at 1 down) — it can come any moment"));
T('1h. 2 down before the window (1-3, 4:12): "CHI likely pulls its goalie from about 2:30 left at 2 down"', () => is(say(GAME, G(1, 3, 252)), 'OTT up 2 with 4:12 left — CHI likely pulls its goalie from about 2:30 left at 2 down'));
T('1i. 2 down in the window (3:20 left — it opens at 3:30)', () => is(say(GAME, G(1, 3, 200)), 'OTT up 2 with 3:20 left — CHI is in its usual pull window (typically about 2:30 left at 2 down)'));
T('1j. 2 down past it (2:00 left)', () => is(say(GAME, G(1, 3, 120)), "OTT up 2 with 2:00 left — past CHI's usual pull time (about 2:30 at 2 down) — it can come any moment"));
T('1k. the home side behind (3-2, CHI up 1, 4:12): OTT pulls', () => is(say(GAME, G(3, 2, 252)), 'CHI up 1 with 4:12 left — OTT likely pulls its goalie from about 1:40 left at 1 down'));
T('1l. 3 down (0-3, 4:12): in PULL_3\'s window — "CHI is in the 3-down pull window (most often around 3:30 left)" (1.70.2: "an empty net needs a one- or two-goal game late", though the walk prices a pull at 3; 677305b: "seldom pulls 3 down, and late" beside a price the pull makes most of — 1.70.3 (B)\'s review)',
  () => is(say(GAME, G(0, 3, 252)), 'OTT up 3 with 4:12 left — CHI is in the 3-down pull window (most often around 3:30 left)'));
T('1m. …the figures are PULL_3\'s: its peak (3:30 left), and the window from where its share first reaches half the peak (5:40, to 10 s) — worked out here from PULL_3 itself; never the 1- or 2-down times', () => { const A = S.PULL_3, pk = A.reduce((x, y) => (y[1] > x[1] ? y : x)); let O = null; for (let i = 1; i < A.length && O == null; i++) if (A[i][1] >= pk[1] / 2 && A[i - 1][1] < pk[1] / 2) O = A[i][0] + ((A[i - 1][0] - A[i][0]) * (A[i][1] - pk[1] / 2)) / (A[i][1] - A[i - 1][1]); const w = S.pullWin(3, 252, false); return [w && w.k === 'open' && w.P === pk[0] && w.P === 210 && w.O === Math.round(O / 10) * 10 && w.O === 340, [w, O]]; });
T('1n. level late (2-2, 4:12): "whoever falls 1 behind likely pulls its goalie from about 1:40 left"', () => is(say(GAME, G(2, 2, 252)), 'level with 4:12 left — whoever falls 1 behind likely pulls its goalie from about 1:40 left'));
T('1o. level past the usual time (1:20 left): "past the usual pull time (about 1:40 at 1 down) — whoever falls 1 behind can pull at once"', () => is(say(GAME, G(2, 2, 80)), 'level with 1:20 left — past the usual pull time (about 1:40 at 1 down) — whoever falls 1 behind can pull at once'));
T('1p. (guard) level before the 3rd\'s last 10:00 (~15 min left): 1.65.0 (e)\'s own words', () => is(say(GAME, G(2, 2, 900)), 'level with ~15 min left — an empty net needs a one- or two-goal game late'));
T('1q. 4 apart (0-4, 4:12): "a pull 4 down is rare — the panel prices none until it\'s closer" (677305b: "no pull 4 down", which Real\'s own notice can contradict — 1.70.3 (B)\'s review)', () => is(say(GAME, G(0, 4, 252)), "OTT up 4 with 4:12 left — a pull 4 down is rare — the panel prices none until it's closer"));
T('1r. …5 apart', () => is(say(GAME, G(5, 0, 400)), "CHI up 5 with ~7 min left — a pull 5 down is rare — the panel prices none until it's closer"));

// ─────────────────────────────── 2. the play-offs: 1.29's times, never the regular season's ───────────────────────────────
T('2a. the play-offs, 1 down (4:12 left): "CHI\'s pull is priced from about 2:30 left at 1 down (an estimate — play-offs unmeasured)" (PULL_SECS, 1.29\'s — said as the panel\'s estimate, 1.70.3 (B)\'s review)', () => is(say(GAME, G(2, 3, 252, PO)), "OTT up 1 with 4:12 left — CHI's pull is priced from about 2:30 left at 1 down (an estimate — play-offs unmeasured)"));
T('2b. …in the window at 3:20 (it opens at 3:30): "CHI is in its priced pull window" (fcd1d42: "priced as due now" — 1.70.3 (B)\'s re-review)', () => is(say(GAME, G(2, 3, 200, PO)), 'OTT up 1 with 3:20 left — CHI is in its priced pull window (about 2:30 left at 1 down — an estimate)'));
T('2c. …past it at 2:20', () => is(say(GAME, G(2, 3, 140, PO)), "OTT up 1 with 2:20 left — past CHI's priced pull time (about 2:30 at 1 down, an estimate) — it can come any moment"));
T('2d. 2 down with 4:12 left: in the window (about 4:00 at 2 down — it opens at 5:00)', () => is(say(GAME, G(1, 3, 252, PO)), 'OTT up 2 with 4:12 left — CHI is in its priced pull window (about 4:00 left at 2 down — an estimate)'));
T('2e. 2 down with ~7 min left: before it', () => is(say(GAME, G(1, 3, 400, PO)), "OTT up 2 with ~7 min left — CHI's pull is priced from about 4:00 left at 2 down (an estimate — play-offs unmeasured)"));
T('2f. level late: about 2:30, an estimate', () => is(say(GAME, G(2, 2, 252, PO)), 'level with 4:12 left — whoever falls 1 behind: its pull is priced from about 2:30 left (an estimate)'));
T('2g. (guard) 3 down: no pull there (1.29 has none) — its words, never PULL_3\'s ("seldom", "3:30")', () => { const x = say(GAME, G(0, 3, 252, PO)); return [x === 'OTT up 3 with 4:12 left — an empty net needs a one- or two-goal game late', x]; });
T('2h. (guard) no play-off card ever says the regular season\'s 1:40 — every margin and time', () => { const bad = []; for (const [a, h] of [[2, 3], [1, 3], [0, 3], [2, 2], [0, 4], [3, 2]]) for (const sx of [900, 400, 300, 252, 211, 200, 160, 140, 100, 80, 20]) { const x = say(GAME, G(a, h, sx, PO)); if (x == null || /1:40 left at|1:40 at|about 1:40|3:30 left|seldom/.test(x.replace(/with 1:40 left/, ''))) bad.push(`${a}-${h} ${sx}: ${x}`); } return [!bad.length, bad.slice(0, 4)]; });
T('2i. (guard) …and no regular-season card says the play-offs\' 4:00 or 2:30 at 1 down', () => { const bad = []; for (const sx of [900, 400, 252, 200, 140, 80]) { const x = say(GAME, G(2, 3, sx)), y = say(GAME, G(1, 3, sx)); if (/2:30 left at 1 down|2:30 at 1 down|4:00/.test(x) || /4:00/.test(y)) bad.push([x, y]); } return [!bad.length, bad]; });

// ─────────────────────────────── 3. the net already empty: the words as before ───────────────────────────────
{
  const Sn = mk(); set(Sn, G(2, 3, 100)); const g = see(Sn, G(2, 3, 100, note('Empty Net', 'CHI EN', AWY.avatar)));
  const r = Sn.trackPick(GAME, false, rec, g, []), ro = Sn.trackPick(OTT, false, rec, g, []), rc = Sn.trackPick(CHI, false, rec, g, []);
  T('3a. (guard) Real\'s "Empty Net" (CHI down 1, 1:40 left): "CHI\'s net is empty — OTT up 1 with 1:40 left", nothing added', () => [r && r.txt === "CHI's net is empty — OTT up 1 with 1:40 left" && ro && ro.txt === r.txt && rc && rc.txt === r.txt, [r && r.txt, ro && ro.txt, rc && rc.txt]]);
  const S3 = mk(); set(S3, G(0, 3, 200)); const g3 = see(S3, G(0, 3, 200, note('Empty Net', 'CHI EN', AWY.avatar))), r3 = S3.trackPick(GAME, false, rec, g3, []);
  T('3b. (guard) …3 down with the net empty (3:20 left): the same words, no "seldom"', () => [r3 && r3.txt === "CHI's net is empty — OTT up 3 with 3:20 left", r3 && r3.txt]);
  const Sp = mk(); set(Sp, G(1, 3, 140, PO)); const gp = see(Sp, G(1, 3, 140, { ...PO, ...note('Empty Net', 'CHI EN', AWY.avatar) })), rp = Sp.trackPick(GAME, false, rec, gp, []);
  T('3c. (guard) …the play-offs, 2 down', () => [rp && rp.txt === "CHI's net is empty — OTT up 2 with 2:20 left", rp && rp.txt]);
}

// ─────────────────────────────── 4. a side's own question ───────────────────────────────
T('4a. "OTT Empty Net Goal" with OTT up 1 (its goal into CHI\'s empty net — the pull\'s): the game\'s words', () => { const a = say(OTT, G(2, 3, 252)), b = say(GAME, G(2, 3, 252)); return [a === b && /CHI likely pulls its goalie from about 1:40 left at 1 down$/.test(a), a]; });
T('4b. "CHI Empty Net Goal" with CHI down 1: "CHI needs the lead first — it\'s the side likely to pull, from about 1:40 left at 1 down"', () => is(say(CHI, G(2, 3, 252)), "OTT up 1 with 4:12 left — CHI needs the lead first — it's the side likely to pull, from about 1:40 left at 1 down"));
T('4c. …past the usual time: said as usual, not still to come — "(usually from about 1:40 at 1 down)" (677305b: "from about 1:40 left" at 1:20 left — 1.70.3 (B)\'s review)', () => is(say(CHI, G(2, 3, 80)), "OTT up 1 with 1:20 left — CHI needs the lead first — it's the side likely to pull (usually from about 1:40 at 1 down)"));
T('4d. "OTT Empty Net Goal" with OTT down 2 (CHI up 2, 4:12): OTT needs the lead first — its pull at about 2:30', () => is(say(OTT, G(3, 1, 252)), "CHI up 2 with 4:12 left — OTT needs the lead first — it's the side likely to pull, from about 2:30 left at 2 down"));
T('4e. the play-offs, "CHI Empty Net Goal", CHI down 1: about 2:30, an estimate', () => is(say(CHI, G(2, 3, 252, PO)), 'OTT up 1 with 4:12 left — CHI needs the lead first — its pull is priced from about 2:30 left (an estimate)'));
T('4f. 3 down: "OTT Empty Net Goal" (OTT up 3) PULL_3\'s words; "CHI Empty Net Goal" "CHI needs the lead first"', () => { const a = say(OTT, G(0, 3, 252)), b = say(CHI, G(0, 3, 252)); return [a === say(GAME, G(0, 3, 252)) && /CHI is in the 3-down pull window/.test(a) && b === 'OTT up 3 with 4:12 left — CHI needs the lead first', [a, b]]; });
T('4g. level late: each side\'s question the game\'s words (whoever falls 1 behind)', () => { const a = say(OTT, G(2, 2, 252)), b = say(CHI, G(2, 2, 252)); return [a === b && a === 'level with 4:12 left — whoever falls 1 behind likely pulls its goalie from about 1:40 left', [a, b]]; });
T('4h. 4 apart: the leader\'s question "a pull 4 down is rare", the side behind\'s "CHI needs the lead first" (fcd1d42: the rare words for both — 1.70.3 (B)\'s re-review)', () => { const a = say(OTT, G(0, 4, 252)), b = say(CHI, G(0, 4, 252)); return [a === say(GAME, G(0, 4, 252)) && /a pull 4 down is rare — the panel prices none until it's closer$/.test(a) && b === 'OTT up 4 with 4:12 left — CHI needs the lead first', [a, b]]; });
T('4i. "No" says the same words as "Yes"', () => { const a = say(EN('CHI Empty Net Goal', 'CHI', 'No'), G(2, 3, 252)), b = say(CHI, G(2, 3, 252)); return [a === b && /needs the lead first/.test(a), a]; });

// ─────────────────────────────── 5. the card and the Live board draw the tracker's words ───────────────────────────────
{
  const g = set(S, G(2, 3, 140)), st = S.trackPick(GAME, false, rec, g, []), h = S.trackHtml(GAME, false, rec, st);
  T('5a. the card\'s live line (trackHtml — the Live board\'s card draws the same, lbRowHtml → trackHtml): the window\'s words', () => [/Live: OTT up 1 with 2:20 left — CHI is in its usual pull window \(typically about 1:40 left at 1 down\)/.test(strip(h)), strip(h)]);
  T('5b. (guard) lbRowHtml draws the tracker\'s own words through trackHtml (one card, one wording)', () => [/function lbRowHtml\([^]*?\$\{trackHtml\(t, isProp, rec, st\)\}/.test(SRC), '']);
}

// ─────────────────────────────── 6. nothing reaches Claude; nothing is read, stored or noted ───────────────────────────────
{
  const g = G(2, 3, 140);
  T('6a. (guard) a reading\'s own moment — the lines sent to Claude (trackPick\'s noNote): no price, no words', () => { const a = q(GAME, g, { noNote: true }), b = q(CHI, g, { noNote: true }); return [a === null && b === null, [a, b]]; });
  T('6b. (guard) …run()\'s lend / lendMoment (nhlQuiet): none', () => { set(S, g); const a = S.nhlQuiet(() => S.trackPick(GAME, false, rec, g, [])); return [a === null, a]; });
  T('6c. (guard) the drift trigger\'s price (noEn): none', () => { const a = q(GAME, g, { noEn: true }), b = q(OTT, G(2, 3, 900), { noEn: true }); return [a === null && b === null, [a, b]]; });
  T('6d. (guard) the three lines run() sends Claude (# SECOND LOOK, # KEEP THE EARLIER LINES, # PICKS FROM EARLIER READINGS) price with noNote', () => [(SRC.match(/trackPick\([^()]*(?:\([^()]*\))?[^()]*, \{ noNote: true \}\)/g) || []).length >= 3, (SRC.match(/trackPick\([^()]*(?:\([^()]*\))?[^()]*, \{ noNote: true \}\)/g) || []).length]);
  const blk = (/\/\* 1\.70\.3 \(B\) — the pull window[^]*?\n  const ENW_MEMO = /.exec(SRC) || [''])[0];
  T('6e. the block (pullMS, pullWin, pullSay) reads no storage, makes no request, notes nothing and asks Claude nothing', () => [blk.length > 500 && /function pullWin\(/.test(blk) && /function pullSay\(/.test(blk) && !/\b(gs|gv|gsOk|GM_setValue|GM_getValue|GM_xmlhttpRequest|realGet|bgGet|askClaude|edgeSend|note|noteOnce|fetch)\(/.test(blk), blk.length]);
  T('6f. the card\'s words come from pullSay alone, beside the walk\'s own price (pY unchanged)', () => [/const pY = enSd \? W\.pEN\[enSd === 'a' \? 0 : 1\] : W\.any, m0 = Math\.abs\(a - h\), ld = a > h \? 'a' : 'h';/.test(SRC) && /pullSay\(m0, /.test(SRC) && /return \{ \.\.\.res\(yes \? pY : 1 - pY, say\), en: true \};/.test(SRC), '']);
}

// ─────────────────────────────── 8. its review — each check fails on 677305b (the first build), but those marked "(guard)" ───────────────────────────────
{
  const N3 = (sx, x) => say(GAME, G(0, 3, sx, x)), clause = x => (x ? x.slice(x.indexOf(' — ') + 3) : null);
  const pk = S.PULL_3 ? S.PULL_3.reduce((x, y) => (y[1] > x[1] ? y : x)) : [210, 0.26];
  let O = null; if (S.PULL_3) { const A = S.PULL_3; for (let i = 1; i < A.length && O == null; i++) if (A[i][1] >= pk[1] / 2 && A[i - 1][1] < pk[1] / 2) O = A[i][0] + ((A[i - 1][0] - A[i][0]) * (A[i][1] - pk[1] / 2)) / (A[i][1] - A[i - 1][1]); }
  const O10 = Math.round((O || 340) / 10) * 10;
  // 1. 3 down: the words follow PULL_3 and the clock (the price at 3 down is mostly the 3-down pull itself — 62–81% of it from 10:00 down)
  T('8.1a 3 down before PULL_3\'s window (8:00 left): "CHI may pull 3 down from about 5:40 left — most often around 3:30" (677305b: "seldom pulls 3 down, and late")', () => is(N3(480), 'OTT up 3 with ~8 min left — CHI may pull 3 down from about 5:40 left — most often around 3:30'));
  T('8.1b …past its peak (2:20 left): "past the 3-down peak (about 3:30 left) — CHI\'s net can still come out"', () => is(N3(140), "OTT up 3 with 2:20 left — past the 3-down peak (about 3:30 left) — CHI's net can still come out"));
  T('8.1c …before the 3rd\'s last 10:00 (~50 min): the condition and the period', () => is(N3(3000), 'OTT up 3 with ~50 min left — if it stays 3 down, CHI may pull from about 5:40 left in the 3rd, most often at 3:30'));
  {
    const bad = []; let n = 0;
    for (let sx = 600; sx >= 10; sx -= 10) for (const t of [GAME, OTT]) { const c = clause(say(t, G(0, 3, sx))); n++;
      const want = sx < pk[0] ? 'past' : sx <= O10 ? 'open' : 'soon', got = /^CHI is in the 3-down pull window/.test(c) ? 'open' : /^past the 3-down peak/.test(c) ? 'past' : /^CHI may pull 3 down/.test(c) ? 'soon' : '?', sh = S.pull3At ? S.pull3At(sx) : NaN;
      if (got !== want || /seldom|\blate\b/.test(c) || (want === 'open' && !(sh >= pk[1] / 2 - 0.005))) bad.push([sx, want, c]); }
    T(`8.1d …at every 10 s of the 3rd's last 10:00 (${n} cards, the game's and the leader's own) the words follow PULL_3: "in the window" from where its share first reaches half its peak (pull3At, ${O10} s) to the peak (${pk[0]} s), "past" after it, "may pull" before; never "seldom" or "late"`, () => [n > 100 && !bad.length, bad.slice(0, 4)]);
  }
  {
    const P3 = 'const PULL_3 = [[600, 0], [480, 0.024], [300, 0.159], [210, 0.26], [150, 0.24], [105, 0.226], [75, 0.199], [45, 0.122], [15, 0.077]]';
    const Sx = SRC.includes(P3) ? mk(NAMES.filter(n => has(n.replace(/^~/, ''))), { src: SRC.replace(P3, 'const PULL_3 = [[600, 0], [480, 0.05], [360, 0.2], [240, 0.3], [150, 0.2], [15, 0.05]]') }) : null;
    const at = sx => { if (!Sx) return null; const g = set(Sx, G(0, 3, sx)); const r = Sx.trackPick(GAME, false, rec, g, []); return r ? r.txt : null; };
    T('8.1e …read from PULL_3 itself, never written in the words: with PULL_3 moved (its peak 4:00, half of it at 6:40), the card says 6:40 and 4:00', () => { const a = at(450), b = at(300); return [a === 'OTT up 3 with ~8 min left — CHI may pull 3 down from about 6:40 left — most often around 4:00' && b === 'OTT up 3 with ~5 min left — CHI is in the 3-down pull window (most often around 4:00 left)', [a, b]]; });
  }
  // 2. the LIVE line's and the Total tile's own row say the card's clause (one screen, one wording)
  const row = (Sx, g) => { set(Sx, g); Sx.cur.sport = 'nhl'; return strip(Sx.nhlLiveHtml(rec)); };
  T('8.2a the LIVE line at 1-3 with 1:40 left: "OTT up 2, 1:40 left — past CHI\'s usual pull time (about 2:30 at 2 down) — it can come any moment, an empty-netter ~N%" (677305b: "the goalie pull is likely late" beside the card\'s "past CHI\'s usual pull time")', () => { const x = row(S, G(1, 3, 100)); return [/^OTT up 2, 1:40 left — past CHI's usual pull time \(about 2:30 at 2 down\) — it can come any moment, an empty-netter ~\d+%$/.test(x), x]; });
  T('8.2b …the play-offs, 2 down at 4:40: "CHI is in its priced pull window (about 4:00 left at 2 down — an estimate), an empty-netter ~N%" (1.70.3 (B)\'s re-review: "priced as due now")', () => { const x = row(S, G(1, 3, 280, PO)); return [/^OTT up 2, 4:40 left — CHI is in its priced pull window \(about 4:00 left at 2 down — an estimate\), an empty-netter ~\d+%$/.test(x), x]; });
  {
    const bad = []; let n = 0;
    for (const post of [false, true]) for (const [a, h] of [[2, 3], [1, 3], [3, 2], [3, 1]]) for (const sx of [360, 330, 300, 252, 230, 211, 200, 161, 150, 140, 120, 101, 100, 80, 40, 5]) {
      const g = G(a, h, sx, post ? PO : {}), x = row(S, g), t = strip(S.nhlTileHtml(rec)), c = clause(say(GAME, g)), m = /^\w+ up \d, [\d:.]+ left — (.*), an empty-netter ~\d+%$/.exec(x); n++;
      if (!m || m[1] !== c || !/about \d+:\d\d/.test(c) || t !== x) bad.push([post ? 'PO' : 'RS', `${a}-${h}`, sx, x, c]); }
    T(`8.2c …at every state of the row (${n}: the regular season and the play-offs, either side 1 or 2 down, 6:00 to 0:05 left) its words are the card's clause — when the side behind pulls — and the Total tile's row the LIVE line's`, () => [n > 100 && !bad.length, bad.slice(0, 3)]);
  }
  {
    const REF = '5d23c56', OLDSRC = gitShow(REF), OLD = OLDSRC ? mk(['nhlLiveHtml', 'cur', 'liveBase'], { src: OLDSRC }) : null;
    if (!OLD) noHistory(check, REF, '8.2d the row\'s chance against 1.70.2');
    else { const bad = []; let n = 0;
      for (const post of [false, true]) for (const [a, h] of [[2, 3], [1, 3], [3, 2], [3, 1]]) for (const sx of [360, 300, 252, 200, 150, 100, 40, 5]) { const g = G(a, h, sx, post ? PO : {}), pa = (/~(\d+)%$/.exec(row(S, g)) || [])[1], pb = (/~(\d+)%$/.exec(row(OLD, { ...g })) || [])[1]; n++; if (!pa || pa !== pb) bad.push([sx, pa, pb]); }
      T(`8.2d (guard) the row's empty-netter chance is 1.70.2's (${REF}) at each of its ${n} states — words only`, () => [n > 50 && !bad.length, bad.slice(0, 3)]); }
  }
  T('8.2e (guard) the source strings the older tests read: ladTot\'s `${nhlTileHtml(rl)}${hkTotHtml(rl)}`, the LIVE line\'s `${nhlLiveHtml(` before its `</div>`', () => [SRC.includes('${nhlTileHtml(rl)}${hkTotHtml(rl)}') && /\$\{csLiveHtml\([^]{0,200}\$\{nhlLiveHtml\(/.test(SRC), '']);
  // 3. before the 3rd's last 10:00: the condition and the period, as the level case (ENW_FROM)
  T('8.3a 1 down in the 1st (~50 min left): "if it stays 1 down, CHI likely pulls its goalie from about 1:40 left in the 3rd" (677305b: "CHI likely pulls its goalie from about 1:40 left at 1 down" — a forecast, and read as the period\'s clock)', () => is(say(GAME, G(2, 3, 3000)), 'OTT up 1 with ~50 min left — if it stays 1 down, CHI likely pulls its goalie from about 1:40 left in the 3rd'));
  {
    const bad = []; let n = 0;
    for (const post of [false, true]) for (const [a, h, m] of [[2, 3, 1], [3, 1, 2], [0, 3, 3], [2, 2, 0]]) for (const sx of [3599, 2400, 1500, 1200, 901, 601]) {
      if (post && m === 3) continue;
      const g = G(a, h, sx, post ? PO : {}), tr = a < h ? CHI : OTT, x = clause(say(GAME, g)), y = clause(say(tr, g)); n++;
      const ok = m === 0 ? x === 'an empty net needs a one- or two-goal game late' && y === x : x.startsWith(`if it stays ${m} down, `) && / in the 3rd\b/.test(x) && (m === 3 ? /needs the lead first$/.test(y) : new RegExp(`needs the lead first — at ${m} down late, it's the side (likely|priced) to pull$`).test(y));
      if (!ok) bad.push([post ? 'PO' : 'RS', `${a}-${h}`, sx, x, y]); }
    T(`8.3b …every card with more than 10:00 left (${n}: 1, 2 and 3 down, the game's question and the side behind's, the regular season and the play-offs) says it as the condition, "… in the 3rd"; level keeps 1.65.0 (e)'s words — the same switch (ENW_FROM)`, () => [n > 30 && !bad.length, bad.slice(0, 3)]);
  }
  T('8.3c (guard) from 10:00 left the plain words (the switch at ENW_FROM, as the level case\'s)', () => { const x = say(GAME, G(2, 3, 600)), y = say(GAME, G(2, 2, 600)); return [x === 'OTT up 1 with ~10 min left — CHI likely pulls its goalie from about 1:40 left at 1 down' && y === 'level with ~10 min left — whoever falls 1 behind likely pulls its goalie from about 1:40 left', [x, y]]; });
  // 4. a side's own question past the time it names: said as usual, not still to come
  T('8.4a "CHI Empty Net Goal", CHI down 1 with 0:10 left: "(usually from about 1:40 at 1 down)" (677305b: "from about 1:40 left at 1 down")', () => is(say(CHI, G(2, 3, 10)), "OTT up 1 with 0:10 left — CHI needs the lead first — it's the side likely to pull (usually from about 1:40 at 1 down)"));
  {
    const bad = []; let n = 0;
    for (const post of [false, true]) for (const [a, h, m] of [[2, 3, 1], [1, 3, 2], [3, 2, 1], [3, 1, 2]]) for (const sx of [600, 400, 300, 252, 200, 160, 150, 140, 100, 99, 80, 40, 10]) {
      const P = (post ? S.PULL_SECS : S.PULL_RS)[m], y = clause(say(a < h ? CHI : OTT, G(a, h, sx, post ? PO : {}))); n++;
      if (sx < P ? /from about \d:\d\d left/.test(y) || !/(usually|was priced) from about \d:\d\d\b/.test(y) : !/from about \d:\d\d left/.test(y)) bad.push([post ? 'PO' : 'RS', `${a}-${h}`, sx, y]); }
    T(`8.4b …at every time (${n} cards: 1 and 2 down, either side, the regular season and the play-offs) the side behind's own question says "from about … left" only before its time, and as usual past it`, () => [n > 100 && !bad.length, bad.slice(0, 3)]);
  }
  // 5. 4 or more apart: rare, never denied (Real's notice can say the net is empty there)
  {
    const bad = []; let n = 0;
    for (const post of [false, true]) for (const [a, h] of [[0, 4], [4, 0], [1, 6], [10, 0]]) for (const sx of [3000, 900, 600, 300, 150, 30]) for (const t of [GAME, CHI, OTT]) {
      const x = say(t, G(a, h, sx, post ? PO : {})), m = Math.abs(a - h), lead = a > h ? 'CHI' : 'OTT', behind = t.team === (a > h ? 'OTT' : 'CHI'); n++;
      const want = `${lead} up ${m} with ${x && x.split(' with ')[1].split(' — ')[0]} — ${behind ? `${a > h ? 'OTT' : 'CHI'} needs the lead first` : `a pull ${m} down is rare — the panel prices none until it's closer`}`; // (1.70.3 (B)'s re-review: the side behind's own question — its lead first)
      if (x !== want) bad.push([sx, t.team, x]); }
    T(`8.5a 4 or more apart (${n} cards): "a pull 4 down is rare — the panel prices none until it's closer" (the side behind's own question: "… needs the lead first"), never "no pull" (677305b: "no pull 4 down — …")`, () => [n > 100 && !bad.length, bad.slice(0, 3)]);
  }
  // 6. the play-offs' times are 1.29's, unmeasured: an estimate, never "usual"
  {
    const bad = []; let n = 0, nt = 0;
    for (const [a, h] of [[2, 3], [1, 3], [3, 2], [3, 1], [2, 2], [0, 3], [0, 4]]) for (const sx of [3000, 900, 600, 400, 300, 252, 200, 160, 140, 100, 60, 10]) for (const t of [GAME, CHI, OTT]) {
      const x = say(t, G(a, h, sx, PO)), c = clause(x), tm = /about \d+:\d\d/.test(c); n++; if (tm) nt++; // (tm: it names a pull time — "with 4:12 left" is the clock, not one)
      if (/\b(usual|usually|typically|likely)\b/.test(x) || (tm && !/\bestimate\b/.test(c))) bad.push([`${a}-${h}`, sx, t.team, x]); }
    T(`8.6a no play-off card (${n}) says "usual", "typically" or "likely"; each of the ${nt} that name a pull time says it is an estimate (677305b: "CHI is in its usual pull window (typically about 2:30 left at 1 down)")`, () => [n > 200 && nt > 120 && !bad.length, bad.slice(0, 3)]);
  }
  // 7. every form fits the second panel's 120 characters (d2l: clip(st.txt, 120)) — 4-letter keys, the longest clocks
  {
    const A4 = { id: 1, key: 'UTAH', name: 'Mammoth', avatar: 'u1t2a3h4x5' }, H4 = { id: 2, key: 'MONT', name: 'Canadiens', avatar: 'm1o2n3t4x5' };
    const r4 = { ...REC(), label: 'UTAH @ MONT', names: { a: ['UTAH', 'Mammoth'], h: ['MONT', 'Canadiens'] } };
    const G4 = (a, h, sx, x = {}) => ({ ...G(a, h, sx, x), awayTeam: A4, homeTeam: H4 });
    const qs = ['Yes', 'No'].flatMap(pk => [EN('Empty Net Goal Scored', 'game', pk), EN('UTAH Empty Net Goal', 'UTAH', pk), EN('MONT Empty Net Goal', 'MONT', pk)]);
    let n = 0, max = 0, maxT = ''; const forms = new Set(), long = [];
    const take = r => { if (!r) return; n++; forms.add(r.txt.replace(/\d+:\d\d|~\d+ min|\d+/g, '#')); if (r.txt.length > max) { max = r.txt.length; maxT = r.txt; } if (r.txt.length > 120) long.push(r.txt); };
    for (const post of [false, true]) for (const [a, h] of [[2, 2], [2, 3], [3, 2], [1, 3], [3, 1], [0, 3], [3, 0], [0, 4], [4, 0], [10, 0], [0, 10]]) for (const sx of [3599, 3000, 1500, 1200, 901, 601, 600, 570, 540, 420, 341, 340, 300, 299, 252, 211, 210, 200, 161, 160, 151, 150, 140, 101, 100, 99, 61, 30, 5]) {
      const g = set(S, G4(a, h, sx, post ? PO : {})); for (const t of qs) take(S.trackPick(t, false, r4, g, [])); }
    for (const post of [false, true]) for (const [a, h] of [[2, 3], [1, 3], [0, 3], [3, 2]]) for (const sx of [599, 300, 100, 10]) {
      const side = a < h ? A4 : H4, x = { ...(post ? PO : {}), ...note('Empty Net', `${side.key} EN`, side.avatar) }; const Sn = mk(); set(Sn, G4(a, h, sx, post ? PO : {})); const g = see(Sn, G4(a, h, sx, x)); for (const t of qs) take(Sn.trackPick(t, false, r4, g, [])); }
    T(`8.7a every form of the card's text (${forms.size} forms, ${n} cards — UTAH @ MONT, every margin, both questions' sides, Yes and No, the regular season and the play-offs, ~60 min to 0:05 left, the net empty) is 120 characters or fewer (the longest ${max}: "${maxT}") — 677305b's longest ran past it`, () => [n > 1500 && forms.size >= 20 && !long.length, long.slice(0, 3)]);
    T('8.7b (guard) the second panel clips the tracker\'s text at 120 (d2l)', () => [SRC.includes('<div class="d2l dim small">${esc(clip(st.txt, 120))}</div>'), '']);
  }
}

// ─────────────────────────────── 9. its re-review — each check fails on fcd1d42, but its guard ───────────────────────────────
{
  const clause = x => (x ? x.slice(x.indexOf(' — ') + 3) : null), row = (Sx, g) => { set(Sx, g); Sx.cur.sport = 'nhl'; return strip(Sx.nhlLiveHtml(rec)); };
  // N2: the play-offs' window, as the regular season's ("in its … pull window"), never "due now" — the walk's pull share is 0 at its start
  T('9.1a the play-offs, 1 down at 3:00 (its window, 3:30 to 2:30): "CHI is in its priced pull window (about 2:30 left at 1 down — an estimate)" (fcd1d42: "CHI\'s pull is priced as due now")', () => is(say(GAME, G(2, 3, 180, PO)), 'OTT up 1 with 3:00 left — CHI is in its priced pull window (about 2:30 left at 1 down — an estimate)'));
  {
    const bad = []; let n = 0;
    for (const [a, h, m] of [[2, 3, 1], [3, 2, 1], [1, 3, 2], [3, 1, 2]]) { const P = S.PULL_SECS[m], tr = a < h ? 'CHI' : 'OTT';
      for (let sx = P + 60; sx >= P; sx -= 10) { const g = G(a, h, sx, PO), x = clause(say(GAME, g)), r = sx <= 360 ? row(S, g) : null; n++;
        const want = `${tr} is in its priced pull window (about ${Math.floor(P / 60)}:${String(P % 60).padStart(2, '0')} left at ${m} down — an estimate)`;
        if (x !== want || (r != null && !r.includes(` — ${want}, an empty-netter ~`)) || /due now|\b(usual|usually|typically|likely)\b/.test(x)) bad.push([`${a}-${h}`, sx, x, r]); } }
    T(`9.1b …every card in the play-offs' window (${n}: either side 1 or 2 down, its start to its middle) says it, and the LIVE row the same clause; never "due now"`, () => [n > 20 && !bad.length, bad.slice(0, 3)]);
  }
  // N3: PULL_3W reads a curve at half its peak from its first point, and an empty PULL_3 neither throws at load nor says a 3-down pull
  const P3 = 'const PULL_3 = [[600, 0], [480, 0.024], [300, 0.159], [210, 0.26], [150, 0.24], [105, 0.226], [75, 0.199], [45, 0.122], [15, 0.077]]';
  const with3 = arr => { if (!SRC.includes(P3)) return { err: 'no PULL_3 line' }; try { return { S: mk(NAMES.filter(n => has(n.replace(/^~/, ''))), { src: SRC.replace(P3, `const PULL_3 = ${arr}`) }) }; } catch (e) { return { err: String((e && e.message) || e) }; } };
  {
    const L = with3('[[600, 0.2], [300, 0.3], [150, 0.1], [15, 0.05]]'), w = L.S && L.S.pullWin ? L.S.pullWin(3, 450, false) : null; // (a copy without pullWin — 1.70.2 — fails the check, never the file)
    const x = L.S ? (() => { const g = set(L.S, G(0, 3, 450)); const r = L.S.trackPick(GAME, false, rec, g, []); return r ? r.txt : null; })() : null;
    T('9.2a PULL_3 made up with its first point above half its peak (0.2 of 0.3, at 10:00): the window opens there — 3 down at 7:30 "in the 3-down pull window (most often around 5:00 left)" (fcd1d42: the search began at the peak and the window shrank to nothing — "may pull 3 down from about 5:00 left — most often around 5:00")', () => [!L.err && w && w.k === 'open' && w.O === 600 && w.P === 300 && x === 'OTT up 3 with ~8 min left — CHI is in the 3-down pull window (most often around 5:00 left)', L.err || [w, x]]);
  }
  {
    const L = with3('[]'), ok = L.S && L.S.pullWin && L.S.pullSay, w = ok ? L.S.pullWin(3, 252, false) : null, x = ok ? L.S.pullSay(3, 252, false, 'CHI', false) : null, y = ok ? L.S.pullSay(1, 252, false, 'CHI', false) : null;
    T('9.2b …and an empty PULL_3: the script loads (fcd1d42: the reduce of an empty array threw at load), says no 3-down pull ("none": 1.29\'s words), and the 1-down words stand', () => [!L.err && w && w.k === 'none' && x === 'an empty net needs a one- or two-goal game late' && y === 'CHI likely pulls its goalie from about 1:40 left at 1 down', L.err || [w, x, y]]);
  }
  T('9.2c (guard) today\'s PULL_3: the window as before (its peak 3:30, half of it at 5:40)', () => { const w = S.pullWin(3, 252, false); return [w && w.P === 210 && w.O === 340, w]; });
  // N4: the side behind's own question at 4+ down (and 3 down in the play-offs): its lead first, as at 3 down
  T('9.3a "CHI Empty Net Goal" with CHI 4 down (4:12): "OTT up 4 with 4:12 left — CHI needs the lead first" (fcd1d42: "a pull 4 down is rare — …")', () => is(say(CHI, G(0, 4, 252)), 'OTT up 4 with 4:12 left — CHI needs the lead first'));
  T('9.3b …the play-offs, CHI 3 down: the same (fcd1d42: "an empty net needs a one- or two-goal game late"); the game\'s question keeps 1.29\'s words', () => { const a = say(CHI, G(0, 3, 252, PO)), b = say(GAME, G(0, 3, 252, PO)); return [a === 'OTT up 3 with 4:12 left — CHI needs the lead first' && b === 'OTT up 3 with 4:12 left — an empty net needs a one- or two-goal game late', [a, b]]; });
}

// ─────────────────────────────── 7. the price as 1.70.2's at every state (a guard) ───────────────────────────────
{
  const REF = '5d23c56', OLDSRC = gitShow(REF), OLD = OLDSRC ? mk(['trackPick', 'cur', 'stopSee'], { src: OLDSRC }) : null;
  if (!OLD) noHistory(check, REF, '7. the card\'s price against 1.70.2');
  else {
    const qs = [GAME, CHI, OTT, EN('Empty Net Goal Scored', 'game', 'No'), EN('CHI Empty Net Goal', 'CHI', 'No'), EN('OTT Empty Net Goal', 'OTT', 'No')];
    const scores = [[2, 2], [2, 3], [3, 2], [1, 3], [3, 1], [0, 3], [3, 0], [0, 4], [4, 0], [5, 1]], times = [3300, 2000, 1100, 700, 500, 330, 252, 211, 210, 200, 161, 160, 150, 140, 101, 100, 99, 61, 40, 20, 5];
    let n = 0; const bad = [];
    const cmp = (Sx, Ox, g, gO, tag) => { for (const t of qs) { const a = Sx.trackPick(t, false, rec, g, []), b = Ox.trackPick(t, false, rec, gO, []); n++;
      if (!(a === null && b === null) && !(a && b && a.p === b.p && !!a.en === !!b.en && (a.done || null) === (b.done || null) && a.share === b.share)) bad.push(`${tag} ${t.market} ${t.pick}: ${pc(a)} / ${pc(b)}`); } };
    for (const post of [false, true]) for (const [a, h] of scores) for (const sx of times) { const g = G(a, h, sx, post ? PO : {}); set(S, g); set(OLD, { ...g }); cmp(S, OLD, g, { ...g }, `${post ? 'PO' : 'RS'} ${a}-${h} ${sx}`); }
    // Real's "Empty Net" heard (the 3rd's last 10:00, the side 1 to 3 down)
    for (const post of [false, true]) for (const [a, h] of [[2, 3], [1, 3], [0, 3], [3, 2]]) for (const sx of [500, 250, 140, 60]) {
      const side = a < h ? AWY : HOM, x = { ...(post ? PO : {}), ...note('Empty Net', `${side.key} EN`, side.avatar) };
      const Sn = mk(), On = mk(['trackPick', 'cur', 'stopSee'], { src: OLDSRC }); set(Sn, G(a, h, sx, post ? PO : {})); set(On, G(a, h, sx, post ? PO : {}));
      cmp(Sn, On, see(Sn, G(a, h, sx, x)), see(On, G(a, h, sx, x)), `EN ${post ? 'PO' : 'RS'} ${a}-${h} ${sx}`); }
    T(`7a. (guard) the card's price, its en mark and its settled mark exactly 1.70.2's (${REF}) — ${n} cards: the game's and each side's, Yes and No, the regular season and the play-offs, level to 5 apart, 55:00 to 0:05 left, Real's "Empty Net" heard`, () => [n > 2000 && !bad.length, bad.slice(0, 5)]);
  }
}

done();
