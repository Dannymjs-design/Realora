// 1.70.3 (B) — the pull window on the NHL's "Empty Net Goal" card (the user, Dec 19 2026, offered "The pull window on the NHL's Empty Net
// Goal card, from the CHI @ OTT watch. It would say something like "OTT likely pulls the goalie from about 1:40 left at 1 down" … It tells
// you when the empty-net and late-total risk starts, which matters for timing a hockey stop loss. Display only, no new reads." — "Build the
// top three"). The card said "OTT up 1 with 4:12 left — the goalie pull is likely late" / "— a pull late if it stays within two"; it now
// says who pulls and when, from the walk's own figures (pullWin / pullSay beside pullAt):
//   • 1 or 2 down, the regular season (PULL_RS: about 1:40 / 2:30 left, the walk's window a minute before it — PULL_RAMP):
//       before the window   "CHI likely pulls its goalie from about 1:40 left at 1 down"
//       in it               "CHI is in its usual pull window (typically about 1:40 left at 1 down)"
//       past its middle     "past CHI's usual pull time (about 1:40 at 1 down) — it can come any moment"
//   • the play-offs: 1.29's (PULL_SECS: 2:30 / 4:00), never the regular season's; 3 down there: 1.29's own words (no pull)
//   • 3 down, the regular season (PULL_3): "CHI seldom pulls 3 down, and late — its net is empty in about 1 game in 4 at most, around 3:30 left"
//   • level in the 3rd's last 10:00: "whoever falls 1 behind likely pulls its goalie from about 1:40 left" (past it: "can pull at once")
//   • 4 or more apart: "no pull 4 down — an empty net needs a closer game late"
//   • a side's own question: the leader's is the pull's (the same words); a side behind "needs the lead first: the net likely emptied late
//     is its own, from about 1:40 left at 1 down"
//   • the net already empty (Real's "Empty Net"): the words as before
// Words only: the card's price is 1.70.2's at every state (a guard against 5d23c56, 1.70.2 on main), and it has no price — so no words — at
// a reading's own moment (noNote, nhlQuiet: the lines sent to Claude) or in the drift trigger's price (noEn).
// Made-up games in Real's shapes (no answer of Real's is kept here). "(guard)" checks pass on 1.70.2 too.
//   node tests/v1703b_unit.js   (RP_FILE=<another copy of the script> runs it on that copy: on 1.70.2 every check not marked "(guard)"
//   fails; a name the copy lacks makes its checks fail, never the file stop)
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
const NAMES = ['trackPick', 'trackHtml', 'liveBase', 'cur', 'stopSee', 'nhlQuiet', 'pullWin', 'pullSay', 'PULL_RS', 'PULL_SECS', 'PULL_RAMP', 'PULL_3', '~nhlSeen'];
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
T('1b. …with ~15 min left: the same clause (1.70.2: "— a pull late if it stays within two")', () => is(say(GAME, G(2, 3, 900)), 'OTT up 1 with ~15 min left — CHI likely pulls its goalie from about 1:40 left at 1 down'));
T('1c. …with 2:41 left: still before the window (it opens a minute before 1:40 — PULL_RAMP)', () => is(say(GAME, G(2, 3, 161)), 'OTT up 1 with 2:41 left — CHI likely pulls its goalie from about 1:40 left at 1 down'));
T('1d. 1 down inside the window (2:20 left): "CHI is in its usual pull window (typically about 1:40 left at 1 down)"', () => is(say(GAME, G(2, 3, 140)), 'OTT up 1 with 2:20 left — CHI is in its usual pull window (typically about 1:40 left at 1 down)'));
T('1e. …at 2:40 and at 1:40 left: in it (its edges)', () => { const a = say(GAME, G(2, 3, 160)), b = say(GAME, G(2, 3, 100)); return [/ — CHI is in its usual pull window \(typically about 1:40 left at 1 down\)$/.test(a) && / — CHI is in its usual pull window/.test(b), [a, b]]; });
T('1f. 1 down past the usual time, no empty net heard (1:20 left): "past CHI\'s usual pull time (about 1:40 at 1 down) — it can come any moment"', () => is(say(GAME, G(2, 3, 80)), "OTT up 1 with 1:20 left — past CHI's usual pull time (about 1:40 at 1 down) — it can come any moment"));
T('1g. …and with 0:20 left', () => is(say(GAME, G(2, 3, 20)), "OTT up 1 with 0:20 left — past CHI's usual pull time (about 1:40 at 1 down) — it can come any moment"));
T('1h. 2 down before the window (1-3, 4:12): "CHI likely pulls its goalie from about 2:30 left at 2 down"', () => is(say(GAME, G(1, 3, 252)), 'OTT up 2 with 4:12 left — CHI likely pulls its goalie from about 2:30 left at 2 down'));
T('1i. 2 down in the window (3:20 left — it opens at 3:30)', () => is(say(GAME, G(1, 3, 200)), 'OTT up 2 with 3:20 left — CHI is in its usual pull window (typically about 2:30 left at 2 down)'));
T('1j. 2 down past it (2:00 left)', () => is(say(GAME, G(1, 3, 120)), "OTT up 2 with 2:00 left — past CHI's usual pull time (about 2:30 at 2 down) — it can come any moment"));
T('1k. the home side behind (3-2, CHI up 1, 4:12): OTT pulls', () => is(say(GAME, G(3, 2, 252)), 'CHI up 1 with 4:12 left — OTT likely pulls its goalie from about 1:40 left at 1 down'));
T('1l. 3 down (0-3, 4:12): "CHI seldom pulls 3 down, and late — its net is empty in about 1 game in 4 at most, around 3:30 left" (PULL_3\'s own; 1.70.2: "an empty net needs a one- or two-goal game late", though the walk prices a pull at 3)',
  () => is(say(GAME, G(0, 3, 252)), 'OTT up 3 with 4:12 left — CHI seldom pulls 3 down, and late — its net is empty in about 1 game in 4 at most, around 3:30 left'));
T('1m. …the figures are PULL_3\'s: its peak share 26% at 3:30 left (1 in 4) — never the 1- or 2-down times', () => { const w = S.pullWin(3, 252, false), pk = S.PULL_3.reduce((x, y) => (y[1] > x[1] ? y : x)); return [w && w.k === 'rare' && w.P === pk[0] && w.P === 210 && w.top === pk[1] && Math.round(1 / w.top) === 4, w]; });
T('1n. level late (2-2, 4:12): "whoever falls 1 behind likely pulls its goalie from about 1:40 left"', () => is(say(GAME, G(2, 2, 252)), 'level with 4:12 left — whoever falls 1 behind likely pulls its goalie from about 1:40 left'));
T('1o. level past the usual time (1:20 left): "past the usual pull time (about 1:40 at 1 down) — whoever falls 1 behind can pull at once"', () => is(say(GAME, G(2, 2, 80)), 'level with 1:20 left — past the usual pull time (about 1:40 at 1 down) — whoever falls 1 behind can pull at once'));
T('1p. (guard) level before the 3rd\'s last 10:00 (~15 min left): 1.65.0 (e)\'s own words', () => is(say(GAME, G(2, 2, 900)), 'level with ~15 min left — an empty net needs a one- or two-goal game late'));
T('1q. 4 apart (0-4, 4:12): "no pull 4 down — an empty net needs a closer game late"', () => is(say(GAME, G(0, 4, 252)), 'OTT up 4 with 4:12 left — no pull 4 down — an empty net needs a closer game late'));
T('1r. …5 apart: "no pull 5 down"', () => is(say(GAME, G(5, 0, 400)), 'CHI up 5 with ~7 min left — no pull 5 down — an empty net needs a closer game late'));

// ─────────────────────────────── 2. the play-offs: 1.29's times, never the regular season's ───────────────────────────────
T('2a. the play-offs, 1 down (4:12 left): "from about 2:30 left at 1 down" (PULL_SECS)', () => is(say(GAME, G(2, 3, 252, PO)), 'OTT up 1 with 4:12 left — CHI likely pulls its goalie from about 2:30 left at 1 down'));
T('2b. …in the window at 3:20 (it opens at 3:30)', () => is(say(GAME, G(2, 3, 200, PO)), 'OTT up 1 with 3:20 left — CHI is in its usual pull window (typically about 2:30 left at 1 down)'));
T('2c. …past it at 2:20', () => is(say(GAME, G(2, 3, 140, PO)), "OTT up 1 with 2:20 left — past CHI's usual pull time (about 2:30 at 1 down) — it can come any moment"));
T('2d. 2 down with 4:12 left: in the window (about 4:00 at 2 down — it opens at 5:00)', () => is(say(GAME, G(1, 3, 252, PO)), 'OTT up 2 with 4:12 left — CHI is in its usual pull window (typically about 4:00 left at 2 down)'));
T('2e. 2 down with ~7 min left: before it', () => is(say(GAME, G(1, 3, 400, PO)), 'OTT up 2 with ~7 min left — CHI likely pulls its goalie from about 4:00 left at 2 down'));
T('2f. level late: about 2:30', () => is(say(GAME, G(2, 2, 252, PO)), 'level with 4:12 left — whoever falls 1 behind likely pulls its goalie from about 2:30 left'));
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
T('4b. "CHI Empty Net Goal" with CHI down 1: "CHI needs the lead first: the net likely emptied late is its own, from about 1:40 left at 1 down"', () => is(say(CHI, G(2, 3, 252)), 'OTT up 1 with 4:12 left — CHI needs the lead first: the net likely emptied late is its own, from about 1:40 left at 1 down'));
T('4c. …past the usual time too (its own net, never "it can come any moment" for its goal)', () => is(say(CHI, G(2, 3, 80)), 'OTT up 1 with 1:20 left — CHI needs the lead first: the net likely emptied late is its own, from about 1:40 left at 1 down'));
T('4d. "OTT Empty Net Goal" with OTT down 2 (CHI up 2, 4:12): OTT needs the lead first — its own net at about 2:30', () => is(say(OTT, G(3, 1, 252)), 'CHI up 2 with 4:12 left — OTT needs the lead first: the net likely emptied late is its own, from about 2:30 left at 2 down'));
T('4e. the play-offs, "CHI Empty Net Goal", CHI down 1: about 2:30', () => is(say(CHI, G(2, 3, 252, PO)), 'OTT up 1 with 4:12 left — CHI needs the lead first: the net likely emptied late is its own, from about 2:30 left at 1 down'));
T('4f. 3 down: "OTT Empty Net Goal" (OTT up 3) PULL_3\'s words; "CHI Empty Net Goal" "CHI needs the lead first"', () => { const a = say(OTT, G(0, 3, 252)), b = say(CHI, G(0, 3, 252)); return [/CHI seldom pulls 3 down, and late/.test(a) && b === 'OTT up 3 with 4:12 left — CHI needs the lead first', [a, b]]; });
T('4g. level late: each side\'s question the game\'s words (whoever falls 1 behind)', () => { const a = say(OTT, G(2, 2, 252)), b = say(CHI, G(2, 2, 252)); return [a === b && a === 'level with 4:12 left — whoever falls 1 behind likely pulls its goalie from about 1:40 left', [a, b]]; });
T('4h. 4 apart: either side\'s question "no pull 4 down"', () => { const a = say(OTT, G(0, 4, 252)), b = say(CHI, G(0, 4, 252)); return [a === b && /no pull 4 down — an empty net needs a closer game late$/.test(a), [a, b]]; });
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
