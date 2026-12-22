// 1.63.4 (b) — Friday night's four games watched through the panel (NCAAW Michigan @ Maryland, NHL Rangers @ Red Wings, NBA Spurs @ Celtics,
// NCAAM Tennessee @ Purdue): the display, saved-state, combo and briefing defects they found, each with a check that fails on 1.63.3.
// Plain Node: node tests/v1634b_unit.js (V1634B_FILE=<an older script> to run the checks against it).
'use strict';
const { load } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.V1634B_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const L0 = (names, store = {}, opts = {}) => { try { return load(names, store, { file: FILE, ...opts }); } catch (e) { return { err: String(e) }; } };
const live = (x = {}) => ({ id: 1, sport: 'ncaam', status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 8, homeTeamScore: 9, awayTeamId: 1, homeTeamId: 2, dateTime: new Date().toISOString(), ...x });

// ===== NCAAW (Michigan @ Maryland)
// 6) after the final, a line the tracker can't price said "as read — not priced live yet" (the NHL's goalie line too)
check('NCAAW 6: a line the tracker can\'t price says "as read — left to the review" once the game is over, never "not priced live yet"',
  /\$\{fin \? 'as read — left to the review' : (?:pov \? `as read — \$\{esc\(pov\)\}` : )?'as read — not priced live yet'\}/.test(SRC) && /const fin = !!cur\.game && playedOut\(cur\.game\); \/\/ \(1\.63\.4/.test(SRC));
// 7) the tab counts at the final left out the settled rows the board draws ("Props (0)" beside 62 won lines)
// (1.69.0 h1, the watch of EIU @ DEP: at "End 4th" the Live list drew its Final lines while the tabs said (0) — the count asked playedOut
//  alone, the list played-out or regulation over with a winner; both now read one rule, lbFinNow, and the old piece was the defect)
check('NCAAW 7: at the final the tab counts what the board draws — its won and lost lines too',
  /S = !FQ && lbFinNow\(r\.sport \|\| cur\.sport\) \? \[\.\.\.B\.show, \.\.\.B\.hit, \.\.\.B\.drop\.filter\(x => x\.why === 'lost'\)\] : B\.show/.test(SRC) && /const fin = lbFinNow\(sport\);/.test(SRC));
// 8) a combo "together 100% now" with a leg open
check('NCAAW 8: an open combo is never 100% — capped at LIVE_P_MAX, as an open line is', /return \{ c: Math\.max\(0\.01, Math\.min\(LIVE_P_MAX \* 100, p \* 100\)\), legs \};/.test(SRC));
// 9) "him / his" on a women's game
{
  const S = L0(['herWords']), H = S.err ? null : S.herWords;
  const a = H ? H('From the reading\'s projection of him', 'ncaaw') : S.err, b = H ? H('Tap a player for his props', 'wnba') : null, c = H ? H('Chat: nothing about him in the last 10 minutes', 'nba') : null;
  check('NCAAW 9: the panel\'s own words about a player are hers on a women\'s game ("projection of her", "Tap a player for her props")', a === 'From the reading\'s projection of her' && b === 'Tap a player for her props', [a, b]);
  check('…"he didn\'t play" → "she didn\'t play", "are his" → "are hers", "His props" → "Her props"; a men\'s game untouched', !!H && H(' (he didn\'t play)', 'ncaaw') === ' (she didn\'t play)' && H('are his', 'wnba') === 'are hers' && H('His props in this reading:', 'ncaaw') === 'Her props in this reading:' && c === 'Chat: nothing about him in the last 10 minutes', H && [H(' (he didn\'t play)', 'ncaaw'), H('are his', 'wnba'), H('His props in this reading:', 'ncaaw'), c]);
  check('…and every place the report named goes through it (projection, Tap a player, chat, off night, no props, What if, outside his range)',
    /herWords\('From the reading\\'s projection of him', sport\)/.test(SRC) && /herWords\('Tap a player for his props'/.test(SRC) && /herWords\('nobody in the chat on him', sp\)/.test(SRC) && /herWords\('an off night for him'/.test(SRC)
    && /herWords\('No props in this reading for him'/.test(SRC) && /herWords\('Tap to take him out of the scenario/.test(SRC) && /herWords\(`outside his range/.test(SRC));
}
// 10) mixed minus signs: "MD high -2.2 · low -4.5" beside bandSigned's "MD −4.5"
{
  // (1.69.0 (k): a side's margin in words as Results writes it — "high NEB by 2.2", with no other side known "high MD down 2.2" — the user's "Yes go with the recommendation"; it was "MD high −2.2 · low −4.5 · avg −3.3")
  const S = L0(['pjFmt']), t = S.err ? S.err : S.pjFmt({ hi: -2.2, lo: -4.5, avg: -3.3 }, NaN, 'margin', 'MD', 'NEB'), t0 = S.err ? S.err : S.pjFmt({ hi: -2.2, lo: -4.5, avg: -3.3 }, NaN, 'margin', 'MD'), u = S.err ? '' : S.pjFmt({ hi: 2.25, lo: -0.3, avg: 1 }, NaN, 'total');
  check('NCAAW 10 / NHL 12: the live projection\'s high / low never write a hyphen for a minus: a margin in words ("high NEB by 2.2 · low NEB by 4.5"), any other number with "−"', t === 'high NEB by 2.2 · low NEB by 4.5 · avg NEB by 3.3' && t0 === 'high MD down 2.2 · low MD down 4.5 · avg MD down 3.3' && u === 'high 2.3 · low −0.3 · avg 1.0' && ![t, t0, u].some(x => /-/.test(x)), [t, t0, u]);
}
// 11) "Lines that rarely miss" corrected after one game — its pre-game and in-game reviews counted it twice
{
  const store = {}, S = L0(['l2Batch', 'l2Shift', 'l2Get'], store);
  let out = S.err;
  if (!S.err) {
    const notes = Array.from({ length: 74 }, (_, i) => ['near', 85, i < 54]); // (said 85, came in 73%)
    S.l2Batch('ncaaw', notes, 'pred:ncaaw:401921855|1000'); S.l2Batch('ncaaw', notes, 'pred:ncaaw:401921855:live|2000');
    const F = S.l2Get('ncaaw').f.near; out = { g: F && F.g, shift: S.l2Shift('ncaaw', 'near', 85) };
  }
  check('NCAAW 11: one blowout\'s two reviews are ONE game (by its id), and the rarely-miss section is corrected only from several games — 148 lines of one game correct nothing', !!out && out.g === 1 && out.shift === 0, out);
  const S2 = L0(['l2Batch', 'l2Shift']);
  let s2 = S2.err;
  if (!S2.err) { for (let gi = 0; gi < 5; gi++) S2.l2Batch('ncaaw', Array.from({ length: 12 }, (_, i) => ['near', 85, i < 8]), `pred:ncaaw:${700 + gi}|${gi}`); s2 = S2.l2Shift('ncaaw', 'near', 85); }
  check('(guard) …five games\' record of it does correct it (said 85, came in 67%: brought down)', typeof s2 === 'number' && s2 < -3, s2);
}
// 12) a team-stat combo leg: a whole-game number at or under the count so far was added again as "still to come" (simulated 0.0%, the tracker 91.4%)
check('NCAAW 12: a team number the reading put at or under the count so far has the tracker\'s rest (its fallback) — never the whole-game number again', // (1.70.13 (M3): the fallback is teamFb's — the usual count shrunk with the game, not its pace —, asked through past())
  /mu = v > at0 \? v - at0 : past\(\) \?\? 0; break;/.test(SRC) && /past = \(\) => \{ const f = sgpTeamPast\(alts, sport, at0, B, /.test(SRC) && !/mu = v > at0 \? v - at0 : v; break;/.test(SRC));
{
  const S = L0(['sgpTeamPast', 'TEAM_STATS']);
  const reb = S.err ? null : (S.TEAM_STATS.find(([w]) => /rebound/.test(String(w))) || [])[1];
  const v = S.err || !reb ? S.err || 'no rebounds row' : S.sgpTeamPast(reb, 'ncaaw', 44, { fNow: 0.15 })?.rest; // (1.70.13 (M3): given the base, it answers { rest, phi } — teamFb)
  check('…its rest at 15% of the game left is small and positive (it was the whole game\'s 47 more)', typeof v === 'number' && v >= 0 && v < 15, v);
}

// ===== NHL (Rangers @ Red Wings)
// 6) "Wait for the drop" judged a wider range than the cards (no keys of the range's memory)
check('NHL 6: the scalp, its plan and a reading\'s own range check take the range the cards hold (bandKeyed: bk / wk / ek)',
  /numsBand\(live \? bandKeyed\(st0, at\(L0\), false, rec\) : st0\)/.test(SRC) && /numsBand\(live \? bandKeyed\(s2, row, false, rec\) : s2\)/.test(SRC) && /numsBand\(liveG && stillHere\(\) \? bandKeyed\(st, r, false, recNow\) : st\)/.test(SRC));
{
  const S = L0(['bandKeyed', 'cur']); let k = S.err;
  if (!S.err) { S.cur.key = 'nhl:5'; const st = { p: 0.9, nums: { have: 3, more: 2 } }; S.bandKeyed(st, { market: 'Total Goals', pick: 'Under 9.5', team: 'game', counts: 'score', confidence: 80 }, false, { at: 1, sport: 'nhl', names: { a: ['NYR'], h: ['DET'] } }); k = st.nums; }
  check('…bandKeyed gives a line the keys liveOf gives its card', !!k && /^nhl:5\|/.test(k.bk || '') && /^nhl:5\|w\|T\|/.test(k.wk || '') && !!k.ek, k);
}
// 7) the likely range widened after a reload (bandMem was this tab's only)
{
  const store = {}, n0 = { kind: 'total', have: 100, spread: { d: 'n' } };
  const A = L0(['bandHold'], store); let out = A.err;
  if (!A.err) {
    A.bandHold('ncaam:7|w|T|total|game', n0, [124, 154], 139, 1200, true);
    const B = L0(['bandHold'], store); // (a reload: a new tab's memory, the same storage)
    out = B.err ? B.err : B.bandHold('ncaam:7|w|T|total|game', n0, [123, 154], 139, 1200, true);
  }
  check('NHL 7 / NCAAM 6: after a reload, with no time passing, a range is never drawn wider than it was shown (124–154 stays 30 wide, never 123–154)', Array.isArray(out) && out[1] - out[0] <= 30, out);
  check('…kept per game in storage (bandmem), bounded', !!store.bandmem && !!store.bandmem['ncaam:7'] && /BM_GAMES = \d+/.test(SRC), Object.keys(store.bandmem || {}));
}
// 8) the Live board's WON list lost part wins after a reload (lbSeen was this tab's only)
{
  const store = { lbseen: { 'nhl:5': { at: Date.now(), q: { 'T|result|p1': 'k-nyr' } } } }, S = L0(['lbSeenOf'], store);
  const m = S.err ? null : S.lbSeenOf('nhl:5');
  check('NHL 8: the board\'s shown lines come back from storage after a reload ("✓ 1st Period 3-Way Result NYR" stays in WON)', !!m && m.get('T|result|p1') === 'k-nyr', S.err || (m && [...m.entries()]));
  check('…the board reads and writes them through it (lbBuild, lbHtml)', /seen = lbSeenOf\(cur\.key\);/.test(SRC) && /byQ = new Map\(\), seen = lbSeenOf\(cur\.key\);/.test(SRC) && /lsDirty\.add\(cur\.key\)/.test(SRC));
}
// 9) a goal for the pick lowered its card: anchorLive anchored to the read-time cap of 95
{
  const S = L0(['anchorLive']), st = { p: 0.997, share: 0.3 };
  const a = S.err ? null : S.anchorLive(st, { market: 'Moneyline', pick: 'DET', confidence: 95, raw_confidence: 99, cap0: 99, live0: 99.73 });
  const b = S.err ? null : S.anchorLive(st, { market: 'Moneyline', pick: 'DET', confidence: 95, live0: 99.73 });
  check('NHL 9: where the read-time cap cut a pick to 95, its card carries the number it cut (99), not the cap — 99.7% stays near 99.7, never pulled to 97', !!a && a.p > 0.99, a || S.err);
  check('…a pick with no number cut keeps 1.63.3\'s rule (95 said where the arithmetic had 99.7: pulled down)', !!b && b.p < a.p, b);
}
// (review of 1.63.4) #7 — raw_confidence is the number before the learner, not the cap's: a pick the learner brought from 97 to 95 (no cap)
// was anchored at 97, its correction undone; the cap's own number is kept as cap0 at the cap step and anchored on
{
  const S = L0(['anchorLive']), st = { p: 0.9, share: 0.3 };
  const a = S.err ? null : S.anchorLive(st, { market: 'Moneyline', pick: 'DET', confidence: 95, raw_confidence: 97, live0: 90 });
  const b = S.err ? null : S.anchorLive(st, { market: 'Moneyline', pick: 'DET', confidence: 95, live0: 90 });
  check('review #7: a pick the learner brought to 95 (raw_confidence 97, nothing cut by the cap) is anchored at its 95, never at the 97 before the learner', !!a && !!b && Math.abs(a.p - b.p) < 1e-9, [a, b]);
  check('…the cap step keeps the number it cut as cap0 / alt_cap0 (and the review\'s briefing never sees it)', /\['confidence', 'raw_confidence', 'cap0'\], \['alt_confidence', 'raw_alt_confidence', 'alt_cap0'\]\]\) if \(\+t\[k\] > 95\) \{ if \(t\[rk\] == null\) t\[rk\] = \+t\[k\]; t\[ck\] = \+t\[k\]; t\[k\] = 95; \}/.test(SRC) && /'raw_alt_confidence', 'cap0', 'alt_cap0', 'ps0'/.test(SRC));
}
// (review of 1.63.4) two tabs on one game: each wrote its own range memory and shown lines over the other's — merged on write
{
  const store = {}, n0 = { kind: 'total', have: 100, spread: { d: 'n' } }, k = 'ncaam:8|w|T|total|game';
  const A = L0(['bandHold', 'bmPersist'], store), B = L0(['bandHold', 'bmPersist'], store); let out = A.err || B.err;
  if (!out) {
    B.bandHold(k, n0, [124, 154], 139, 1200, true); // (tab B shows 30 wide first and loads the store)
    A.bandHold(k, n0, [127, 151], 139, 1200, true); A.bmPersist(); // (tab A: 24 wide, written)
    B.bandHold(k, n0, [124, 154], 139, 1200, true); B.bmPersist(); // (tab B draws again and writes later, its memory 30 wide)
    const C = L0(['bandHold'], store); out = C.err || C.bandHold(k, n0, [120, 158], 139, 1200, true); // (a reload)
  }
  check('review: two tabs on one game — the later tab\'s write keeps the other\'s narrower range (24 wide), never widening it after a reload', Array.isArray(out) && out[1] - out[0] <= 24 + 1e-9, out);
  // (second review of 1.63.4) the merge took the other tab's narrower width from a LATER read into this tab: its next draw at its own read
  // dropped it as "the clock put back" and drew the raw width — 30 wide → 36 wide, nothing having happened in this tab
  { const st3 = {}, A2 = L0(['bandHold', 'bmPersist'], st3, {}), B2 = L0(['bandHold', 'bmPersist'], st3, {}); let w = A2.err || B2.err, kept = null;
    if (!w) { A2.bandHold(k, n0, [124, 154], 139, 1300, true); A2.bandHold(k, n0, [121, 157], 139, 1200, true); B2.bandHold(k, n0, [128, 150], 139, 1140, true); B2.bmPersist(); A2.bmPersist(); w = A2.bandHold(k, n0, [121, 157], 139, 1200, true); A2.bmPersist(); kept = st3.bandmem?.['ncaam:8']?.k?.[k]; }
    check('…a tab whose read is older never takes the other tab\'s width from a later read (its range went 30 → 36 wide at the same read); storage keeps the narrower one', Array.isArray(w) && w[1] - w[0] <= 30 + 1e-9 && kept && kept.w === 22, [w, kept]); }
  const st2 = { lbseen: {} }, P = L0(['lbSeenOf', 'lsPersist', '~lsDirty'], st2), Q = L0(['lbSeenOf', 'lsPersist', '~lsDirty'], st2); let u = P.err || Q.err;
  if (!u) {
    const mq = Q.lbSeenOf('nhl:6'); // (tab Q loads first: nothing stored)
    const mp = P.lbSeenOf('nhl:6'); mp.set('T|a', 'ka'); P.lsDirty.add('nhl:6'); P.lsPersist();
    mq.set('T|b', 'kb'); Q.lsDirty.add('nhl:6'); Q.lsPersist();
    u = Object.keys(st2.lbseen?.['nhl:6']?.q || {}).sort();
  }
  check('…and the board\'s shown lines are the union of both tabs\' (one tab\'s write never drops the other\'s WON line)', Array.isArray(u) && u.join() === 'T|a,T|b', u);
}
// 12) "1 · 13:57", "(at 1-0, 1)"; "✓ 10:00 of play" four times with no span
{
  const S = L0(['partName', 'winSpan']);
  const p = S.err ? [S.err] : [S.partName('1', 'nhl'), S.partName('3', 'nba'), S.partName('4', 'nhl'), S.partName('5', 'mlb'), S.partName('1st', 'nba'), S.partName('Half', 'ncaam')];
  check('NHL 12: a bare period number is its words — "1st period", "3rd quarter", "overtime" past regulation; baseball\'s "5" and other labels as before', JSON.stringify(p) === JSON.stringify(['1st period', '3rd quarter', 'overtime', '5', '1st quarter', 'Half']), p);
  const w = S.err ? [S.err] : [S.winSpan({ s0: 1800, w: 300 }, 'nba'), S.winSpan({ s0: 2100, w: 600 }, 'nhl'), S.winSpan({ s0: 1300, w: 300 }, 'ncaam'), S.winSpan({ s0: 600, w: 600 }, 'nhl')];
  check('NHL 12 / NBA 11: a time window is said on Real\'s clock — "Q2 6:00–1:00", "P2 15:00–5:00", across a break "H1 1:40–H2 16:40", to the end "P3 10:00–0:00"', JSON.stringify(w) === JSON.stringify(['Q2 6:00–1:00', 'P2 15:00–5:00', 'H1 1:40–H2 16:40', 'P3 10:00–0:00']), w);
}

// ===== NBA (Spurs @ Celtics)
check('NBA 6: the Winner tile is never 100% while the game is open (capped at LIVE_P_MAX and its floor)', /pc = Math\.round\(\(top\.done \? top\.p : Math\.min\(LIVE_P_MAX, Math\.max\(1 - LIVE_P_MAX, top\.p\)\)\) \* 100\)/.test(SRC));
check('NBA 7: a lost combo\'s summary calls its other lost legs "lost too", never "open" (and an unsettled one at the final "left to the review")', /doneOf\(k\) === 'lost' \? 'lost too'/.test(SRC) && /cur\.game && playedOut\(cur\.game\) \? 'left to the review' : 'open'/.test(SRC));
check('NBA 8: a kept combo\'s replacement comes from its own tier (a card under your bar never by a newer "Best 2" at the bar)', /const pool = o\.tier === 'under' \? NS\.under : NS\.best/.test(SRC) && /keptCard\(x, `\$\{x\.size\} legs`, \{ tier: 'under' \}\)/.test(SRC));
// 9) an NBA Cup game read as "offseason"; standings of 0-0 with "streak undefined" and "()"
{
  const S = L0(['cupKo', 'seasonKind']);
  const g = { seasonType: 'offseason', subSeasonTypes: ['cup'] }, r = S.err ? [S.err] : [S.cupKo(g), S.seasonKind(g), S.cupKo({ seasonType: 'offseason' }), S.seasonKind({ seasonType: 'postseason' })];
  check('NBA 9: an "offseason" game with subSeasonTypes ["cup"] is the regular season — a cup knockout (and only that)', JSON.stringify(r) === JSON.stringify([true, 'regularseason', false, 'postseason']), r);
  check('…the GAME header, STAKES and the comparison request read it so', /# GAME \(\$\{sport\.toUpperCase\(\)\}\$\{cupKo\(game\) \? `, \$\{cupWords\(sport\)\}`/.test(SRC) && /kind = String\(seasonKind\(g\) \|\| ''\)\.toLowerCase\(\)/.test(SRC) && /st = seasonKind\(game\) \|\| 'regularseason'/.test(SRC));
  check('…a standings row with no games is skipped; never "streak undefined" or an empty "()"', /if \(!\(\(\+s\.wins \|\| 0\) \+ \(\+s\.losses \|\| 0\) \+ \(\+s\.ties \|\| 0\) > 0\)\) continue;/.test(SRC) && !/`streak \$\{s\.streakDescription \|\| s\.streak\}`/.test(SRC) && (/\$\{s\.conference \? ` \(\$\{s\.conference\}\)` : ''\}/.test(SRC) || /\(cn => \(cn \? ` \(\$\{cn\}\)` : ''\)\)\(confName\(s, side\)\)/.test(SRC))); // (1.64.5: the conference by its name — confName — never an empty "()")
}
// 10) briefing wording
{
  const S = L0(['runTxt', 'seasonTxt', 'tlPts']);
  const r = S.err ? [S.err] : [S.runTxt({ away: 3, home: 11, timeElapsed: 274, timeElapsedDisplay: ' in last 4:34' }, 'SAS', 'BOS'), S.seasonTxt(2027, 'nba'), S.seasonTxt(2026, 'nhl'), S.tlPts(11.333333333333332), S.tlPts(6)];
  check('NBA 10: Real\'s active run in words ("BOS 11-3 in the last 4:34"), its season as a season ("2026-27 season" — the NHL\'s by its start year), a timeline\'s points rounded', JSON.stringify(r) === JSON.stringify(['BOS 11-3 in the last 4:34', '2026-27 season', '2026-27 season', '11.3', '6']), r);
  check('…and the briefing uses them (no JSON of the run; HEAD-TO-HEAD by season; Real\'s largest lead when the flow is built from period scores)', /active run: \$\{clip\(runTxt\(game\.activeRun/.test(SRC) && !/JSON\.stringify\(game\.activeRun\)/.test(SRC) && /\$\{seasonTxt\(x\.season, sport\)\}/.test(SRC) && /fn\.coarse && game\?\.largestLead/.test(SRC) && /tlPts\(now\.tl\[2 \* k \+ 2\]\[0\]/.test(SRC));
}
check('NBA WITH / WITHOUT: only a past game whose box lists the side\'s players counts ("has missed all of the last 10" from empty boxes)', /const ids = ids0\.filter\(id => playedIn\[id\]\.size > 0\);/.test(SRC));
// 11) coin flips settled; the Now column; the Total tile; "the game has run against it"
check('NBA 11 / NCAAM 4: a coin flip the game has settled says how it ended (✓ / ✗), and the halftime promise leaves out what halftime can\'t help (a 1st half, a race), listed apart with no promise',
  /settledOr = t => \{ const d = doneOf\(t\); return d \? ` · \$\{stateMark\(d\)\} \$\{endTxt\(d\)\}` : instead0\(t\); \}/.test(SRC) && /flipsH = mode === 'promise' \? flips\.filter\(t => byHalf\(t\)\)/.test(SRC) && /\$\{flipsP\.map\(flipRow\)/.test(SRC) && /no second look<\/div>\$\{flipsH\.map\(flipRow\)/.test(SRC));
{
  const S = L0(['readAsPicks', 'readNow']);
  const rec = { at: 1, sport: 'nba', names: { a: ['SAS', 'Spurs'], h: ['BOS', 'Celtics'] }, label: 'SAS @ BOS', live: null, frac: 1, fracRaw: 1, pred: { projected_points: { away: 110, home: 114 }, period_points: [], team_picks: [], player_props: [] } };
  const g = live({ sport: 'nba', period: 2, timeRemainingMinutes: 5, awayTeamScore: 40, homeTeamScore: 45 });
  const r = S.err ? S.err : S.readNow({ market: 'SAS to lead after the 3rd quarter', team: 'SAS', probability: 45 }, rec, g, []);
  const q = S.err ? S.err : S.readNow({ market: 'SAS to lead after Q3', team: 'SAS', probability: 45 }, rec, g, []);
  check('NBA 11: the Projections tab\'s Now column prices "SAS to lead after the 3rd quarter" (and "after Q3") — it stood blank', !!r && Number.isFinite(r.p) && r.p > 0 && r.p < 0.5 && !!q && Number.isFinite(q.p), [r, q]);
}
{
  const S = L0(['gameTotHtml', 'cur']); let h = S.err;
  if (!S.err) { S.cur.game = null; h = S.gameTotHtml({ sport: 'ncaam', pred: { projected_points: { away: 63.1, home: 76.1 } } }); }
  check('NBA 11 / NCAAM 9: the Total tile writes a projection to one decimal ("projected 139.2", it said 139.0 beside the summary\'s 139.2)', /projected <b>139\.2<\/b>/.test(String(h)), h);
}
{
  const S = L0(['dropLines', 'cur', 'settings'], { settings: { minConf: 60 } });
  let h = S.err;
  if (!S.err) {
    S.cur.game = live({ sport: 'ncaam', period: 1, timeRemainingMinutes: 8, awayTeamScore: 20, homeTeamScore: 25 }); S.cur.sport = 'ncaam';
    const t = { market: '2nd Half TENN Team Total', pick: 'Over 24.5', team: 'TENN', counts: 'score', confidence: 90 };
    const rec = { at: 1, sport: 'ncaam', names: { a: ['TENN', 'Tennessee'], h: ['PUR', 'Purdue'] }, live: { away: 8, home: 9 }, pred: { projected_points: { away: 63, home: 76 } } };
    h = S.dropLines(t, rec, { L: 23.5, over: true, c: 86, px: { 24.5: 91 } }, { L: 24.5, over: true, c: 90, at: Date.now() - 600000, sc: '8-9' }, null, 85).html;
  }
  check('NBA 11 / NCAAM 5: a waiting line whose part hasn\'t started, its chance up, never says "the game has run against it" — its likely range moved', !/the game has run/.test(String(h)) && /likely range has moved/.test(String(h)), h);
}
// ===== NCAAM (Tennessee @ Purdue)
{
  const S = L0(['pjSee', 'pjOf', 'cur']); let a = S.err, b = null;
  if (!S.err) {
    S.cur.game = live({ status: 'halftime', period: 2, periodName: 'Half', timeRemainingMinutes: 20 });
    const t0 = 1e12; for (let i = 0; i < 5; i++) S.pjSee({ wk: 'ncaam:9|w|T|total|game', have: 60, more: 78.5 + i * 0.2, secs: 1200 }, t0 + i * 25000);
    a = S.pjOf({ wk: 'ncaam:9|w|T|total|game' });
    for (let i = 0; i < 5; i++) S.pjSee({ wk: 'ncaam:9|w|T|total|other', have: 60, more: 78.5, secs: 1200 - i * 30 }, t0 + i * 25000);
    b = S.pjOf({ wk: 'ncaam:9|w|T|total|other' });
  }
  check('NCAAM 7: at halftime, Real\'s clock still, the live projection\'s avg takes no more looks (it drifted 136.5 → 136.9 with the number standing)', a === null, a);
  check('(guard) …with the clock running each look counts as before', !!b && b.n === 5, b);
}
check('NCAAM 8: at the final the Live board draws the lines shown that lost ("Lost · N") beside the won ones, as its heading promises', /const lostF = fin \? B\.drop\.filter\(x => x\.why === 'lost'\) : \[\];/.test(SRC) && /\$\{hits\}\$\{losts\}\$\{rows\}/.test(SRC));

console.log(`${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
