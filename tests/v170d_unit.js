// 1.70.0 (d) — two defects a replay of an NHL game found (CAR @ UTA, Real's game 2026020558, final 0–1), each with its guards:
//   D1  Jarvis (CAR) got "Boarding + Game-misconduct" at P2 16:11 and kept his live lines to the final ("Shots on Goal Under 2.5 · has 0
//       (7:22 on ice) … on track for 0.9", a combo's leg "needs 3 more"). An NHL player given a game misconduct, a match penalty or a
//       gross misconduct is now gone (goneFor → ejOf, from the plays the panel already holds — ejHear / ejSee, no request of its own):
//       his props add nothing more and his cards say "ejected — game misconduct at P2 16:11". A plain major or a 10-minute misconduct is
//       not; a reading's own moment (nhlQuiet / noNote) and a final are priced as before.
//   D2  One power play listed three times on the LIVE line ("P2 12:34 Power play · 12:01 · 11:32"): Real's "5 on 4, 1:52 remaining"
//       counts down, and stopSee took every change of its words as a new sign. A countdown notice is now one sign per kind, side, period
//       and power play while it runs; a new penalty (its time back up, another strength, a goal between) is a new sign.
//   Its review (each a check that fails on 83ed515, the first build of this group): an ejection is kept by its PLAY — the same play heard
//       again without the words takes it back — and his own box overrules it (his time on ice past a shift over the first box after it);
//       a feed of a game not in play is not heard (a past final's, read for its play-by-play, pushed a live game's out of the memory);
//       "Aggressor" and a 10-minute "Abuse-of-officials" are ejections; a reading made after one leaves his props out at the save
//       (outProps, the picks carried, the panel's own lines — never what goes to Claude); his time on ice ends as "7:22"; a part not begun
//       settles as the whole game's lines do. D2: a power play's side is Real's own (the game's context — "5 on 4" names no team);
//       its time judged by the game's clock, however long play stood; the power play shown again once a TV timeout inside it has gone.
//   Its re-review (each a check that fails on dce4821, the build of its review): his first time on ice is taken only from the box on
//       screen read after the play was heard (a box from before it — the tab away — made his time at the play look like a shift); a play
//       he played on after is left out of the choice, so a later ejection of his is read; a play with no id is matched by its player,
//       period and clock within 3 s (one play heard with and without an id is one; its sibling major or a shot at that second never takes
//       it back); a part settled in play for a player gone stays settled at the final. D2: a sighting with no side is the power play of
//       either side whose time fits — only a known, different side is another.
//   Its third round (each a check that fails on c278687, the build of the re-review and R3): the first time on ice only from the game on
//       screen's own box as its read put it there (boxReadAt — a box lent in its place: another game's by bglLend, with the clock's now as
//       its time, the second panel's, a reading's moment, the problem log's look, starts nothing); a no-id major beside the ejection with
//       its id in one answer never takes it back.
// Every game below is made up in Real's shapes (the play is Real's own feed's, as its final answer for that game had it).
//   node tests/v170d_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — on 1.69.0 every check
//   fails but the "(guard)"s and four "(review)"s that 1.69.0, with neither change, passes as well; on 83ed515 every "(review)" fails,
//   every "(guard)" and "(review guard)" passes; on dce4821 every "(re-review)" fails, on c278687 every "(third round)", every guard of each round passes — a "(re-review
//   guard)" holds what the rounds before built, so 1.69.0 and 83ed515 fail some; a name the copy lacks makes its checks fail, never the
//   file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const safe = f => { try { return f(); } catch { return undefined; } };
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').replace(/ ([:,)])/g, '$1').trim();
const uncomment = c => String(c).replace(/\/\*[^]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const body = head => { const i = SRC.indexOf(head); if (i < 0) return ''; const j = SRC.indexOf('\n  }\n', i); return SRC.slice(i, j < 0 ? i + 4000 : j); };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const H1 = 3600e3;

const GID = 2026020558, CAR = { id: 12, sport: 'nhl', key: 'CAR', name: 'Hurricanes', avatar: '6a76e25bb5' }, UTA = { id: 59, sport: 'nhl', key: 'UTA', name: 'Mammoth', avatar: '80061448c3' };
const NM = { a: ['CAR', 'Hurricanes', 'Carolina Hurricanes'], h: ['UTA', 'Mammoth', 'Utah Mammoth'] };
const G = (period, min, sec, x = {}) => ({ id: GID, sport: 'nhl', season: 2026, seasonType: 'regularseason', status: 'inprogress', isClosed: false, period, periodName: ['', '1st', '2nd', '3rd', 'OT'][period] || 'OT', timeRemainingMinutes: min, timeRemainingSeconds: sec,
  awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 12, homeTeamId: 59, awayTeam: CAR, homeTeam: UTA, dateTime: new Date(Date.now() - 1.5 * H1).toISOString(), ...x });
const REC = (x = {}) => ({ sport: 'nhl', at: Date.now() - 2 * H1, ver: 'test', kind: 'pre', label: 'CAR @ UTA', names: NM, frac: 1, fracRaw: 1, live: null,
  pred: { summary: 's', winner: { team: 'UTA', win_probability: 55 }, projected_points: { away: 2.6, home: 3.0 }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] }, ...x });
const row = (id, first, last, tid, o, x = {}) => ({ playerId: id, teamId: tid, position: 'RW', player: { id, sport: 'nhl', teamId: tid, firstName: first, lastName: last, displayName: `${first[0]}. ${last}` }, statValues: sv(o), ...x });
const JARVIS = () => row(8482093, 'Seth', 'Jarvis', 12, { pts: 0, goal: 0, ast: 0, '+/-': 0, pim: 15, sog: 0, hits: 1, toi: '07:22' });
const AHO = () => row(8478427, 'Sebastian', 'Aho', 12, { pts: 0, goal: 0, ast: 0, pim: 0, sog: 2, toi: '15:10' }, { position: 'C' });
const COOLEY = () => row(8483431, 'Logan', 'Cooley', 59, { pts: 1, goal: 1, ast: 0, pim: 2, sog: 3, toi: '14:02' }, { position: 'C' });
/** Real's own penalty play (the shape of the final feed's: label / detail / metricLabel, primaryPlayerId, display.clock) */
const PEN = (label, pid, first, last, tid, period, min, sec, x = {}) => ({ id: 2036496483 + pid % 1000 + period * 7 + min, gameId: GID, sport: 'nhl', points: 0, primaryPlayerId: pid, secondaryPlayerId: 8479369, teamId: tid, opponentTeamId: tid === 12 ? 59 : 12, type: 'Penalty', subType: null,
  detail: label, label, metricLabel: label, description: null, context: null, period, timeRemainingMinutes: min, timeRemainingSeconds: sec, homeTeamScore: 0, awayTeamScore: 0, additionalInfo: { penaltyMinutes: /game|match/i.test(label) ? 15 : 2 },
  primaryPlayer: pid != null ? { id: pid, sport: 'nhl', teamId: tid, firstName: first, lastName: last, displayName: `${first[0]}. ${last}` } : { sport: 'nhl', teamId: tid, firstName: first, lastName: last },
  display: { clock: { period: `P${period}`, time: `${min}:${String(sec).padStart(2, '0')}`, isClutchTime: false } }, ...x });
const EJ = () => PEN('Boarding + Game-misconduct', 8482093, 'Seth', 'Jarvis', 12, 2, 16, 11);
const SHOT = { type: 'Shot', gameId: GID, sport: 'nhl', label: 'Shot on goal', primaryPlayerId: 8478427, teamId: 12, period: 2, timeRemainingMinutes: 15, timeRemainingSeconds: 50 };
const NAMES = ['cur', 'settings', 'trackPick', 'trackPick0', 'goneFor', 'projLive', 'playerOut', 'lbOut', 'nhlQuiet', 'ejHear', 'ejSee', 'ejOf', 'ejMem', 'outProps', 'dropSettled', 'boxReadSet', 'bglLend'];
const mk = (store = { settings: { minConf: 60 } }, opts = {}) => load(NAMES, store, opts);
const onScreen = (S, g, box, rec = REC()) => { Object.assign(S.cur, { sport: 'nhl', key: `nhl:${GID}`, gameId: GID, watch: { sport: 'nhl', id: GID }, game: g, data: rec, preds: { pre: rec, live: null, half: null, live2: null },
  liveBox: box, livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), finalBox: null, phase: 'done' }); safe(() => S.boxReadSet && S.boxReadSet(box, S.cur.boxAt)); return S.cur; };
/** the box on screen read at t (its read put it there: readLiveBox0's boxAt — the third round's boxReadAt, and cur.boxAt as before) */
const boxAtSet = (S, t) => { S.cur.boxAt = t; safe(() => S.boxReadSet && S.boxReadSet(S.cur.liveBox, t)); };
const prop = (market, pick, line, projection, lo, hi, player = 'Seth Jarvis') => ({ player, market, pick, line: String(line), projection, range_low: lo, range_high: hi, confidence: 70, reason: 'r' });
const tr = (S, t, g, rec = S.cur.data, o) => S.trackPick(t, true, rec, g, S.cur.liveBox, o);

// ─────────────────────────────── D1. an ejected NHL player ───────────────────────────────
{
  const store = { settings: { minConf: 60 } }, S = mk(store), store0 = { settings: { minConf: 60 } }, S0 = mk(store0); // (S0: the same calls, no ejection heard — what the panel's other memories write either way)
  const g = G(2, 15, 48), box = [JARVIS(), AHO(), COOLEY()]; onScreen(S, g, box);
  const under = prop('Shots on Goal', 'under', 2.5, 2.1, 1, 4), over = prop('Shots on Goal', 'over', 1.5, 2.1, 1, 4);
  const before = safe(() => tr(S, under, g));
  T('D1. (guard) no ejection heard: Jarvis\'s "Shots on Goal Under 2.5" at P2 15:48 is open and priced ("has 0 …")', () => [before && !before.done && /has 0/.test(before.txt), before && [before.p, before.done, before.txt]]);
  safe(() => S.ejHear(GID, { plays: [SHOT, EJ()] })); // (the feed's answer of the reading's own read, or of Real's page)
  const u = safe(() => tr(S, under, g)), o = safe(() => tr(S, over, g));
  T('D1. Jarvis\'s game misconduct heard in the game\'s plays: "Shots on Goal Under 2.5" settled now — won, "ejected — game misconduct at P2 16:11 — ends with 0"', () => [u && u.done === 'won' && u.gone === true && /^ejected — game misconduct at P2 16:11 — ends with 0$/.test(u.txt), u && [u.p, u.done, u.txt]]);
  T('D1. …"Shots on Goal Over 1.5" at 0: lost now, nothing on track', () => [o && o.done === 'lost' && /ejected/.test(o.txt) && !/on track/.test(o.txt), o && [o.done, o.txt]]);
  T('D1. …goneFor names him so for the game on screen: "ejected — game misconduct at P2 16:11"', () => { const v = S.goneFor(JARVIS(), 'nhl', [], g); return [v === 'ejected — game misconduct at P2 16:11', v]; });
  T('D1. …the Projections tab: his row adds nothing more (projLive\'s gone, what is to come 0)', () => { const P = S.projLive(S.cur.data), c = P && P.pl({ player: 'Seth Jarvis', team: 'CAR' }, 'sog', { value: 2.1 }); return [!!c && /ejected/.test(String(c.gone || '')) && c.more === 0 && c.ticks === false, c]; });
  T('D1. …the Live board takes him for a player out of the game (lbOut → playerOut with the game on screen)', () => { const w = S.lbOut('Seth Jarvis', 'nhl'); return [/^ejected — game misconduct/.test(String(w || '')), w]; });
  T('D1. (guard) his teammate on the same box is untouched: Aho\'s "Shots on Goal Over 1.5" open', () => { const a = tr(S, prop('Shots on Goal', 'over', 3.5, 3.4, 2, 5, 'Sebastian Aho'), g); return [a && !a.done && !/ejected/.test(a.txt), a && a.txt]; });
  T('D1. (guard) a reading\'s own moment never takes it — nhlQuiet (run()\'s lend) and trackPick\'s noNote price him as before', () => { const q = S.nhlQuiet(() => tr(S, under, g)), n = tr(S, under, g, S.cur.data, { noNote: true }); return [q && !q.done && n && !n.done && /has 0/.test(q.txt) && Math.abs(q.p - before.p) < 1e-9 && Math.abs(n.p - before.p) < 1e-9, [q && q.txt, n && n.txt]]; });
  T('D1. (guard) a moment before the play (an older box\'s, P2 17:30): not gone yet', () => { const v = S.goneFor(JARVIS(), 'nhl', [], G(2, 17, 30)); return [v === null, v]; });
  T('D1. (guard) at the final, what the review and the settle read is as before: the box\'s final, no "ejected"', () => { const gf = G(3, 0, 0, { status: 'final', isClosed: true, gameEndDateTime: new Date().toISOString(), homeTeamScore: 1 }); const v = S.goneFor(JARVIS(), 'nhl', [], gf); return [v === null, v]; });
  T('D1. (guard) goneFor with no game (the briefing\'s, the review\'s autopsy, the chat\'s grading): as before', () => { const v = S.goneFor(JARVIS(), 'nhl', []); return [v === null, v]; });
  safe(() => { onScreen(S0, g, [JARVIS(), AHO(), COOLEY()]); tr(S0, under, g); tr(S0, over, g); S0.goneFor(JARVIS(), 'nhl', [], g); const P = S0.projLive(S0.cur.data); if (P) P.pl({ player: 'Seth Jarvis', team: 'CAR' }, 'sog', { value: 2.1 }); S0.lbOut('Seth Jarvis', 'nhl'); tr(S0, prop('Shots on Goal', 'over', 3.5, 3.4, 2, 5, 'Sebastian Aho'), g); S0.nhlQuiet(() => tr(S0, under, g)); tr(S0, under, g, S0.cur.data, { noNote: true }); });
  T('D1. (guard) nothing stored by it, no problem log: the storage as the same calls leave it with no ejection heard', () => [JSON.stringify(Object.keys(store).sort()) === JSON.stringify(Object.keys(store0).sort()) && !Object.keys(store).some(k => /diag|ej/i.test(k)), [Object.keys(store), Object.keys(store0)]]);
}
{ // the name, when the play carries no id
  const S = mk(), g = G(2, 10, 0); onScreen(S, g, [JARVIS(), AHO()]);
  const noId = (first, last, tid = 12) => PEN('Boarding + Game-misconduct', null, first, last, tid, 2, 16, 11, { primaryPlayerId: null });
  safe(() => S.ejHear(GID, [noId('Seth', 'Jarvis')]));
  T('D1. a play with no id: matched by his full name and side ("Seth Jarvis", CAR)', () => { const v = S.goneFor(JARVIS(), 'nhl', [], g); return [/^ejected/.test(String(v || '')), v]; });
  const S2 = mk(); onScreen(S2, g, [JARVIS()]);
  safe(() => S2.ejHear(GID, [noId('S.', 'Jarvis'), noId('Seth', 'Jarvis', 59), noId('Jordan', 'Jarvis')]));
  T('D1. (guard) …never by an initial ("S. Jarvis"), another side\'s Seth Jarvis or another first name (Jordan Jarvis)', () => { const v = S2.goneFor(JARVIS(), 'nhl', [], g); return [v === null, v]; });
  const S3 = mk(); onScreen(S3, g, [JARVIS()]);
  safe(() => S3.ejHear(GID, [PEN('Boarding + Game-misconduct', 8400001, 'Seth', 'Jarvis', 12, 2, 16, 11)]));
  T('D1. (guard) …and two ids that differ are two players, whatever the names', () => { const v = S3.goneFor(JARVIS(), 'nhl', [], g); return [v === null, v]; });
}
{ // what is no ejection
  const S = mk(), g = G(3, 5, 0); onScreen(S, g, [JARVIS(), AHO(), COOLEY()]);
  safe(() => S.ejHear(GID, [PEN('Misconduct', 8482093, 'Seth', 'Jarvis', 12, 2, 16, 11, { additionalInfo: { penaltyMinutes: 10 } }), PEN('Fighting', 8478427, 'Sebastian', 'Aho', 12, 2, 12, 0, { additionalInfo: { penaltyMinutes: 5 } }), PEN('Roughing', 8483431, 'Logan', 'Cooley', 59, 1, 4, 0)]));
  T('D1. (guard) a 10-minute misconduct, a fighting major and a minor: nobody is gone, the cards stay open', () => { const a = S.goneFor(JARVIS(), 'nhl', [], g), b = S.goneFor(AHO(), 'nhl', [], g), c = S.goneFor(COOLEY(), 'nhl', [], g), t = tr(S, prop('Shots on Goal', 'under', 2.5, 2.1, 1, 4), g); return [a === null && b === null && c === null && t && !t.done, [a, b, c, t && t.txt]]; });
  const S2 = mk(); onScreen(S2, g, [COOLEY()]);
  safe(() => S2.ejHear(GID, [PEN('Match-penalty', 8483431, 'Logan', 'Cooley', 59, 3, 9, 4), PEN('Slashing + Gross-misconduct', 8478427, 'Sebastian', 'Aho', 12, 3, 8, 0)]));
  T('D1. a match penalty and a gross misconduct are ejections too: "ejected — match penalty at P3 9:04"', () => { const a = S2.goneFor(COOLEY(), 'nhl', [], g), b = S2.goneFor(AHO(), 'nhl', [], g); return [a === 'ejected — match penalty at P3 9:04' && /^ejected — gross misconduct/.test(String(b || '')), [a, b]]; });
  const S3 = mk(); Object.assign(S3.cur, { sport: 'nba', key: 'nba:5', gameId: 5, watch: { sport: 'nba', id: 5 } });
  safe(() => S3.ejHear(5, [{ ...EJ(), gameId: 5, sport: 'nba' }]));
  T('D1. (guard) another sport: nothing heard, goneFor as before', () => { const v = S3.goneFor(row(8482093, 'Seth', 'Jarvis', 12, { pf: 2, pts: 4 }), 'nba', [], { ...G(2, 5, 0), id: 5, sport: 'nba' }); return [v === null, v]; });
}
{ // (review) the play, not the player: the same play heard again without the words takes it back; his own box overrules it
  const S = mk(), g = G(2, 15, 48); onScreen(S, g, [JARVIS(), AHO(), COOLEY()]);
  safe(() => S.ejHear(GID, { plays: [EJ()] }));
  const fixed = { ...EJ(), detail: 'Boarding', label: 'Boarding', metricLabel: 'Boarding', additionalInfo: { penaltyMinutes: 5 } };
  safe(() => S.ejHear(GID, { plays: [fixed] }));
  T('D1. (review) the same play (its id) heard again as plain "Boarding" — the game misconduct taken back on review, Real\'s label corrected: not gone', () => { const v = S.goneFor(JARVIS(), 'nhl', [], g); return [v === null, v]; });
  const S2 = mk(); onScreen(S2, g, [JARVIS()]);
  safe(() => S2.ejHear(GID, { plays: [EJ()] })); safe(() => S2.ejHear(GID, { plays: [{ ...EJ(), deletedAt: new Date().toISOString() }] }));
  T('D1. (review) …or the play deleted (Real\'s deletedAt): not gone', () => { const v = S2.goneFor(JARVIS(), 'nhl', [], g); return [v === null, v]; });
  const S3 = mk(); onScreen(S3, g, [JARVIS()]);
  safe(() => S3.ejHear(GID, { plays: [EJ()] })); safe(() => S3.ejHear(GID, { plays: [SHOT, PEN('Hooking', 8482093, 'Seth', 'Jarvis', 12, 2, 9, 0)] }));
  T('D1. (review guard) another play of his without the words (a later minor) leaves the game misconduct as it was', () => { const v = S3.goneFor(JARVIS(), 'nhl', [], g); return [/^ejected — game misconduct at P2 16:11$/.test(String(v || '')), v]; });
  // his box: the first box after the play has 7:22 on ice; at P3 10:00 his box says 12:40 and 2 shots — he played on
  const S4 = mk(); onScreen(S4, g, [JARVIS(), AHO(), COOLEY()]);
  safe(() => S4.ejHear(GID, { plays: [EJ()] })); boxAtSet(S4, Date.now() + 1000); // (the box on screen read after the play was heard — re-review: the first time on ice only from such a box)
  const u0 = safe(() => tr(S4, prop('Shots on Goal', 'under', 2.5, 2.1, 1, 4), g));
  const j2 = row(8482093, 'Seth', 'Jarvis', 12, { pts: 1, goal: 1, ast: 0, pim: 5, sog: 2, toi: '12:40' }), g3 = G(3, 10, 0);
  onScreen(S4, g3, [j2, AHO(), COOLEY()]);
  const u1 = safe(() => tr(S4, prop('Shots on Goal', 'under', 2.5, 2.1, 1, 4), g3));
  T('D1. (review) his box overrules it: 7:22 on ice after the play, 12:40 and 2 shots at P3 10:00 — "Shots on Goal Under 2.5" open again ("has 2 …"), never "won — ejected … ends with 2"', () => [u0 && u0.done === 'won' && u1 && !u1.done && /has 2/.test(u1.txt) && !/ejected/.test(u1.txt), [u0 && u0.txt, u1 && [u1.done, u1.txt]]]);
  T('D1. (review) …and from then on, a box of an earlier moment after the play too (he played on: kept with the play)', () => { const v = S4.goneFor(JARVIS(), 'nhl', [], g); return [v === null, v]; });
  const S5 = mk(); onScreen(S5, g, [row(8482093, 'Seth', 'Jarvis', 12, { sog: 0, toi: '07:02' })]);
  safe(() => S5.ejHear(GID, { plays: [EJ()] })); boxAtSet(S5, Date.now() + 1000);
  const a5 = S5.goneFor(row(8482093, 'Seth', 'Jarvis', 12, { sog: 0, toi: '07:02' }), 'nhl', [], g), b5 = S5.goneFor(JARVIS(), 'nhl', [], G(2, 15, 0)), c5 = S5.goneFor(JARVIS(), 'nhl', [], G(3, 2, 0));
  T('D1. (review guard) a box read just before the whistle (7:02, then 7:22 on ice — 20 s of the shift he was penalised on): still ejected', () => [/^ejected/.test(String(a5 || '')) && /^ejected/.test(String(b5 || '')) && /^ejected/.test(String(c5 || '')), [a5, b5, c5]]);
}
{ // (review) "Aggressor" and abuse of officials
  const S = mk(), g = G(3, 5, 0); onScreen(S, g, [JARVIS(), AHO(), COOLEY()]);
  safe(() => S.ejHear(GID, [PEN('Instigator + Instigator-misconduct + Aggressor', 8482093, 'Seth', 'Jarvis', 12, 2, 16, 11, { additionalInfo: { penaltyMinutes: 22 } }), PEN('Abuse-of-officials', 8483431, 'Logan', 'Cooley', 59, 3, 9, 4, { additionalInfo: { penaltyMinutes: 10 } })]));
  T('D1. (review) "Aggressor" (the NHL files it as a game misconduct) and a 10-minute "Abuse-of-officials" (its game misconduct): ejected', () => { const a = S.goneFor(JARVIS(), 'nhl', [], g), b = S.goneFor(COOLEY(), 'nhl', [], g); return [/^ejected — game misconduct \(aggressor\) at P2 16:11$/.test(String(a || '')) && /^ejected — game misconduct \(abuse of officials\) at P3 9:04$/.test(String(b || '')), [a, b]]; });
  const S2 = mk(); onScreen(S2, g, [JARVIS(), AHO(), COOLEY()]);
  safe(() => S2.ejHear(GID, [PEN('Abuse-of-officials', 8482093, 'Seth', 'Jarvis', 12, 2, 16, 11, { additionalInfo: { penaltyMinutes: 2 } }), PEN('Abusive-language', 8478427, 'Sebastian', 'Aho', 12, 2, 12, 0, { additionalInfo: { penaltyMinutes: 10 } }), PEN('Abuse-of-officials + Misconduct', 8483431, 'Logan', 'Cooley', 59, 3, 9, 4, { additionalInfo: { penaltyMinutes: 12 } })]));
  T('D1. (guard) abuse of officials as a 2-minute minor, "Abusive-language" alone (as often a 10-minute misconduct) and a minor + misconduct: nobody gone', () => { const a = S2.goneFor(JARVIS(), 'nhl', [], g), b = S2.goneFor(AHO(), 'nhl', [], g), c = S2.goneFor(COOLEY(), 'nhl', [], g); return [a === null && b === null && c === null, [a, b, c]]; });
}
{ // (review) a reading made after the ejection: his props left out at the save — outProps / dropSettled after Claude has answered
  const S = mk(), g = G(2, 15, 48), box = [JARVIS(), AHO(), COOLEY()]; onScreen(S, g, box);
  safe(() => S.ejHear(GID, { plays: [EJ()] }));
  const stats = { playerBoxScores: box, gameBoxScore: { teamBoxScores: [] }, stats: { injuries: [] } };
  const pred = { ...REC().pred, player_props: [prop('Shots on Goal', 'under', 2.5, 1.0, 0, 2), prop('Shots on Goal', 'over', 3.5, 3.4, 2, 5, 'Sebastian Aho')] };
  const rec = REC({ pred });
  safe(() => S.nhlQuiet(() => S.outProps(pred, 'nhl', rec, g, stats))); // (run()'s step 2a: inside the reading's own moment)
  const jv = pred.player_props[0], ah = pred.player_props[1];
  T('D1. (review) outProps at the save: Jarvis\'s prop marked out ("ejected — game misconduct at P2 16:11"), priced as he ends — his Under at 98', () => [/^ejected — game misconduct at P2 16:11$/.test(String(jv.out_now || '')) && jv.confidence === 98 && jv.against_own === 70 && !ah.out_now, [jv.out_now, jv.confidence, ah.out_now]]);
  const p2 = safe(() => S.dropSettled(JSON.parse(JSON.stringify(pred)), g, NM, 'nhl'));
  T('D1. (review) …and dropSettled leaves it out of the saved picks: never a free "won" for the learner', () => [!!p2 && p2.player_props.length === 1 && p2.player_props[0].player === 'Sebastian Aho', p2 && p2.player_props.map(t => t.player)]);
  T('D1. (guard) …while what goes to Claude never reads it: playerOut without the save, and inside the reading\'s moment (nhlQuiet), says nothing', () => { const a = S.playerOut('Seth Jarvis', 'nhl', stats), b = S.nhlQuiet(() => S.playerOut('Seth Jarvis', 'nhl', stats, g)); return [a === null && b === null, [a, b]]; });
}
{ // (review) the words a settled line ends with: his time on ice as Real writes it; a part not begun settles too
  const S = mk(), g = G(2, 15, 48); onScreen(S, g, [JARVIS(), AHO(), COOLEY()]);
  safe(() => S.ejHear(GID, { plays: [EJ()] }));
  const t1 = safe(() => tr(S, prop('Time On Ice', 'over', 17.5, 18, 15, 21), g)), t2 = safe(() => tr(S, prop('3rd Period Shots on Goal', 'over', 0.5, 0.8, 0, 2), g)), t3 = safe(() => tr(S, prop('3rd Period Shots on Goal', 'under', 0.5, 0.8, 0, 2), g));
  T('D1. (review) "Time On Ice Over 17.5": lost, "ends with 7:22" (never "7.366666666666666")', () => [t1 && t1.done === 'lost' && /ends with 7:22$/.test(t1.txt), t1 && [t1.done, t1.txt]]);
  T('D1. (review) a part not begun ("3rd Period Shots on Goal"): settled as the whole game\'s — Over lost, Under won, "ends with 0" — never 2 / 98 left open', () => [t2 && t2.done === 'lost' && t3 && t3.done === 'won' && /ejected — game misconduct at P2 16:11 — ends with 0$/.test(t2.txt), [t2 && [t2.done, t2.p, t2.txt], t3 && [t3.done, t3.p]]]);
}
{ // where it is heard: the feeds Real's page reads itself (Response.json), and the panel's own reads (realGetRaw) — no request of its own
  class Resp { constructor(url, j) { this.url = url; this.status = 200; this._j = j; } json() { return Promise.resolve(this._j); } text() { return Promise.resolve(JSON.stringify(this._j)); } }
  const S = mk({ settings: { minConf: 60 } }, { win: { Response: Resp } });
  (async () => {
    const g = G(2, 15, 0); onScreen(S, g, [JARVIS()]);
    const other = { ...EJ(), gameId: 2026020999, primaryPlayerId: 1, primaryPlayer: { id: 1, firstName: 'A', lastName: 'B' } };
    await safe(() => new Resp('https://web.realapp.com/livefeed/all/feed?version=2', { plays: [SHOT, EJ(), other, { type: 'Card', sport: 'soccer', gameId: 9 }] }).json());
    await new Promise(r => setTimeout(r, 0));
    T('D1. Real\'s page\'s own /livefeed/all/feed heard (no request of the panel\'s): Jarvis gone, the game by its id', () => { const v = S.goneFor(JARVIS(), 'nhl', [], g); return [/^ejected — game misconduct at P2 16:11$/.test(String(v || '')), v]; });
    const S2 = mk({ settings: { minConf: 60 } }, { win: { Response: Resp } }); onScreen(S2, g, [JARVIS()]);
    await safe(() => new Resp(`https://web.realapp.com/games/${GID}/sport/nhl/feed?version=2&view=all&viewFrame=default`, { game: G(2, 15, 0), plays: [EJ()] }).json()); // (Real's /feed answer carries its game)
    await new Promise(r => setTimeout(r, 0));
    T('D1. …and the game page\'s own /feed read', () => { const v = S2.goneFor(JARVIS(), 'nhl', [], g); return [/^ejected/.test(String(v || '')), v]; });
    const S3 = mk(); onScreen(S3, g, [JARVIS()]);
    safe(() => S3.ejSee(`/games/${GID}/sport/nhl/plays`, [SHOT, EJ()]));
    T('D1. the panel\'s own read of the game\'s /plays (ejSee, in realGetRaw\'s wrapper: the answer untouched)', () => { const v = S3.goneFor(JARVIS(), 'nhl', [], g); const w = body('async function realGetRaw(path, o = {})'); return [/^ejected/.test(String(v || '')) && /ejSee\(path, b\)[^]*return b;/.test(w), [v, w.slice(0, 220)]]; });
    T('D1. (source) the hearing asks Real nothing and keeps nothing: no read, no storage, no note, nothing to Claude or Edge in it', () => { const i = SRC.indexOf('const EJ_RE = '), j = SRC.indexOf('// (firstVisibleAt', i), blk = i >= 0 && j > i ? SRC.slice(i, j) : ''; const ej = body('  function ejOf('), code = uncomment(blk + ej), bad = code.match(/realGet|bgGet|\bgs\(|gsOk\(|GM_setValue|\bnote\(|noteOnce|askClaude|edgeSend|fetch\(/); return [!!blk && !!ej && !bad, bad ? bad[0] : code.length]; });
    T('D1. (source) every caller that prices tonight passes the game — the tracker\'s three with noNote taking it out, projLive, the Live board, the back-in check; run()\'s steps after Claude has answered at the save (outProps, the picks carried, the panel\'s own lines and their carry)', () => { const n = (SRC.match(/goneFor\(bx, sport, cur\.liveTeamBox, o\.noNote \? null : game\)/g) || []).length, m = (SRC.match(/playerOut\((?:row\.player|name), sport, data\.stats, gameNow, true\)/g) || []).length; return [n === 3 && m === 3 && /goneFor\(bx, sport, cur\.liveTeamBox, g\) \|\| bbGone/.test(SRC) && /playerOut\(t\.player, sport, stats, game, true\)/.test(SRC) && /cur\.liveInjuries \|\| \[\] \} \}, cur\.game\)/.test(SRC), [n, m]]; });
    T('D1. (review) a final\'s /feed (a past game collect() reads for its play-by-play) is not heard, nor a /feed with no game; a live one still is', () => { const S4 = mk(); onScreen(S4, g, [JARVIS()]); const fin = { ...G(3, 0, 0), id: 2026020100, status: 'final', isClosed: true }; S4.ejSee('/games/2026020100/sport/nhl/feed?version=2&view=all&viewFrame=default', { game: fin, plays: [{ ...EJ(), gameId: 2026020100 }] }); S4.ejSee('/games/2026020101/sport/nhl/feed?version=2&view=all&viewFrame=default', { plays: [{ ...EJ(), gameId: 2026020101 }] }); S4.ejSee(`/games/${GID}/sport/nhl/feed?version=2&view=all&viewFrame=default`, { game: g, plays: [EJ()] }); const ks = [...S4.ejMem.keys()]; return [ks.length === 1 && ks[0] === String(GID), ks]; });
    T('D1. (review) …so six past finals read never push a live game\'s ejection out of the memory', () => { const S5 = mk(); onScreen(S5, g, [JARVIS()]); const BG = 2026020600; S5.ejHear(BG, { plays: [{ ...EJ(), gameId: BG, primaryPlayerId: 777, primaryPlayer: { id: 777, firstName: 'Ann', lastName: 'Other', teamId: 30 }, teamId: 30 }] }); for (let i = 0; i < 6; i++) { const past = 2026020100 + i; S5.ejSee(`/games/${past}/sport/nhl/feed?version=2&view=all&viewFrame=default`, { game: { ...G(3, 0, 0), id: past, status: 'final', isClosed: true }, plays: [{ ...EJ(), gameId: past, primaryPlayerId: 900 + i }] }); } const v = S5.goneFor(row(777, 'Ann', 'Other', 30, { sog: 0, toi: '5:00' }), 'nhl', [], { ...G(2, 10, 0), id: BG, awayTeamId: 30, homeTeamId: 31 }); return [/^ejected/.test(String(v || '')) && S5.ejMem.size === 1, [v, [...S5.ejMem.keys()]]]; });
  })().then(() => d2()).catch(e => { check('the hearing checks ran', false, e && e.message); d2(); });
}

// ─────────────────────────────── 1.70.0 (d), its re-review (D1 and the part settle) ───────────────────────────────
{ // (re-review, 1) his first time on ice only from a box read after the play was heard
  const J = toi => row(8482093, 'Seth', 'Jarvis', 12, { pts: 0, goal: 0, ast: 0, pim: 15, sog: 0, toi });
  const S = mk(), g = G(2, 14, 0), b0 = [J('5:30'), AHO(), COOLEY()]; onScreen(S, g, b0); boxAtSet(S, Date.now() - 60e3); // (the box on screen from before the play: the tab was away while he was thrown out)
  safe(() => S.ejHear(GID, { game: g, plays: [EJ()] })); // (Real's page's feed, heard on return before the panel's own box)
  const a = S.goneFor(b0[0], 'nhl', [], g), l = safe(() => S.lbOut('Seth Jarvis', 'nhl'));
  const see = (gg, toi, d) => { const b = [J(toi), AHO(), COOLEY()]; onScreen(S, gg, b); boxAtSet(S, Date.now() + d); return b; };
  const g1 = G(2, 13, 40), b1 = see(g1, '7:22', 1000), b = S.goneFor(b1[0], 'nhl', [], g1), st = safe(() => tr(S, prop('Shots on Goal', 'under', 2.5, 2.1, 1, 4), g1));
  const g2 = G(3, 15, 0), b2 = see(g2, '7:22', 2000), c = S.goneFor(b2[0], 'nhl', [], g2);
  T('D1. (re-review) a box from before the play (5:30 on ice) and then the next (7:22, his time at the play): still ejected at P2 13:40 and P3 15:00 — never "back" by a shift he never played', () => [[a, l, b, c].every(v => /^ejected — game misconduct at P2 16:11$/.test(String(v || ''))), [a, l, b, c]]);
  T('D1. (re-review) …his "Shots on Goal Under 2.5" won — "ejected … ends with 0", never open again', () => [!!st && st.done === 'won' && /ejected — game misconduct at P2 16:11 — ends with 0/.test(st.txt), st && [st.done, st.txt]]);
  const g3 = G(3, 10, 0), b3 = see(g3, '9:10', 3000), d = S.goneFor(b3[0], 'nhl', [], g3);
  T('D1. (re-review guard) …a box with 9:10 on ice (he played on) takes it back', () => [d === null, d]);
  const S2 = mk(), b4 = [J('7:02'), AHO(), COOLEY()]; onScreen(S2, g, b4); safe(() => S2.ejHear(GID, { game: g, plays: [EJ()] })); boxAtSet(S2, Date.now() + 1000);
  const cp = J('7:02'), e = S2.goneFor(cp, 'nhl', [], g), f = S2.goneFor(J('8:30'), 'nhl', [], G(2, 12, 0));
  T('D1. (re-review guard) a copy of his row of the box on screen (his id, the same time on ice) is that box: 7:02, then 8:30 on ice — taken back', () => [/^ejected/.test(String(e || '')) && f === null, [e, f]]);
}
{ // (re-review, 4) a play he played on after never hides a later ejection of his
  const J = toi => row(8482093, 'Seth', 'Jarvis', 12, { pts: 0, goal: 0, ast: 0, pim: 17, sog: 0, toi });
  const S = mk(), e1 = PEN('Roughing + Game-misconduct', 8482093, 'Seth', 'Jarvis', 12, 1, 10, 0), e2 = PEN('Boarding + Game-misconduct', 8482093, 'Seth', 'Jarvis', 12, 3, 10, 0);
  const see = (gg, toi, d) => { const b = [J(toi), AHO(), COOLEY()]; onScreen(S, gg, b); boxAtSet(S, Date.now() + d); return S.goneFor(b[0], 'nhl', [], gg); };
  safe(() => S.ejHear(GID, { game: G(1, 5, 0), plays: [e1] }));
  const a = see(G(1, 5, 0), '3:00', 1000), b = see(G(1, 1, 0), '4:30', 2000);
  T('D1. (re-review guard) a game misconduct at P1 10:00 he played on after (3:00, then 4:30 on ice): taken back', () => [/at P1 10:00$/.test(String(a || '')) && b === null, [a, b]]);
  safe(() => S.ejHear(GID, { game: G(3, 9, 0), plays: [e1, e2] }));
  const c = see(G(3, 9, 0), '12:00', 3000), d = see(G(3, 5, 0), '12:00', 4000);
  T('D1. (re-review) …his second, at P3 10:00, is read: "ejected — game misconduct at P3 10:00" at P3 9:00 and P3 5:00 (12:00 on ice)', () => [/^ejected — game misconduct at P3 10:00$/.test(String(c || '')) && /at P3 10:00$/.test(String(d || '')), [c, d]]);
}
{ // (re-review, 5) a play with no id: matched by its player, period and clock within a few seconds
  const g = G(2, 14, 0), noId = (x = {}) => { const p = { ...EJ(), ...x }; delete p.id; return p; };
  const FIX = { label: 'Boarding', detail: 'Boarding', metricLabel: 'Boarding', additionalInfo: { penaltyMinutes: 5 } };
  const S = mk(); onScreen(S, g, [JARVIS()]);
  safe(() => S.ejHear(GID, { game: g, plays: [noId()] })); const a = S.goneFor(JARVIS(), 'nhl', [], g);
  safe(() => S.ejHear(GID, { game: g, plays: [noId({ ...FIX, timeRemainingSeconds: 10, display: { clock: { period: 'P2', time: '16:10', isClutchTime: false } } })] }));
  const b = S.goneFor(JARVIS(), 'nhl', [], g);
  T('D1. (re-review) a play with no id, heard again a second off as "Boarding" (16:10, not 16:11): taken back', () => [/^ejected/.test(String(a || '')) && b === null, [a, b]]);
  const S2 = mk(); onScreen(S2, g, [JARVIS()]);
  safe(() => S2.ejHear(GID, { game: g, plays: [EJ()] })); safe(() => S2.ejHear(GID, { game: g, plays: [noId()] }));
  const n2 = safe(() => S2.ejMem.get(String(GID)).size);
  safe(() => S2.ejHear(GID, { game: g, plays: [{ ...EJ(), ...FIX }] })); const c = S2.goneFor(JARVIS(), 'nhl', [], g);
  T('D1. (re-review) one play heard with its id and without (another view of the feed): one ejection kept, and the "Boarding" its id is heard with takes it back', () => [n2 === 1 && c === null, [n2, c]]);
  const S3 = mk(); onScreen(S3, g, [JARVIS()]);
  safe(() => S3.ejHear(GID, { game: g, plays: [noId(), noId(FIX)] })); const d = S3.goneFor(JARVIS(), 'nhl', [], g);
  safe(() => S3.ejHear(GID, { game: g, plays: [{ type: 'Shot', gameId: GID, sport: 'nhl', label: 'Shot on goal', primaryPlayerId: 8482093, teamId: 12, period: 2, timeRemainingMinutes: 16, timeRemainingSeconds: 11 }] }));
  const e = S3.goneFor(JARVIS(), 'nhl', [], g);
  T('D1. (re-review) with no ids, the major beside its game misconduct in the same answer, then a shot of his at the same second, never take it back', () => [/^ejected/.test(String(d || '')) && /^ejected/.test(String(e || '')), [d, e]]);
  const S4 = mk(); onScreen(S4, g, [JARVIS()]);
  safe(() => S4.ejHear(GID, { game: g, plays: [noId()] })); safe(() => S4.ejHear(GID, { game: g, plays: [noId({ ...FIX, timeRemainingSeconds: 1, display: { clock: { period: 'P2', time: '16:01', isClutchTime: false } } })] }));
  const f = S4.goneFor(JARVIS(), 'nhl', [], g);
  const S5 = mk(); onScreen(S5, g, [JARVIS()]);
  safe(() => S5.ejHear(GID, { game: g, plays: [{ ...EJ(), id: 9001, ...FIX }, { ...EJ(), id: 9002, label: 'Game-misconduct', detail: 'Game-misconduct', metricLabel: 'Game-misconduct', additionalInfo: { penaltyMinutes: 10 } }] }));
  safe(() => S5.ejHear(GID, { game: g, plays: [{ ...EJ(), id: 9001, ...FIX }] })); const h = S5.goneFor(JARVIS(), 'nhl', [], g);
  T('D1. (re-review guard) another penalty of his 10 s off (16:01) leaves it; two plays with ids (the major, its game misconduct) are two, the major heard again leaves the other', () => [/^ejected/.test(String(f || '')) && /^ejected/.test(String(h || '')), [f, h]]);
}
{ // (re-review, 3) a part settled in play for a player gone stays settled at the final
  const NB = load(['trackPick', 'trackPick0', 'cur', 'settings', 'pboxKey'], { settings: { minConf: 60 } });
  const nm = { a: ['DEN', 'Denver Nuggets', 'Denver', 'Nuggets'], h: ['POR', 'Portland Trail Blazers', 'Portland', 'Trail Blazers'] };
  const BG = o => ({ id: 24244, sport: 'nba', season: 2027, status: 'inprogress', isClosed: false, period: 3, periodName: '3', timeRemainingMinutes: 4, timeRemainingSeconds: 0, awayTeamScore: 80, homeTeamScore: 70, awayTeamId: 20, homeTeamId: 19, awayTeam: { key: 'DEN', name: 'Nuggets' }, homeTeam: { key: 'POR', name: 'Trail Blazers' }, ...o });
  const brow = (id, first, last, tid, o) => ({ playerId: id, teamId: tid, player: { id, firstName: first, lastName: last }, statValues: sv(o) });
  const g = BG({}), rec = { sport: 'nba', label: 'DEN @ POR', kind: 'half', live: { away: 55, home: 50 }, at: Date.now() - 15 * 60e3, frac: 0.5, fracRaw: 0.5, names: nm, pred: { projected_points: { away: 115, home: 105 }, team_picks: [], player_props: [] } };
  const box = [brow(9, 'Donovan', 'Clingan', 19, { min: 25, pts: 12, reb: 8, ast: 3, pf: 6 })];
  safe(() => { Object.assign(NB.cur, { game: g, sport: 'nba', key: 'nba:24244', livePeriods: null, liveBox: box, liveTeamBox: [], liveInjuries: [], liveStats: null }); NB.cur.partPq = { k: NB.pboxKey('nba', 24244), rows: { 2: [brow(9, 'Donovan', 'Clingan', 19, { pts: 6 })] } }; });
  const tp = (pick, gg, o) => { try { const x = NB.trackPick({ player: 'Donovan Clingan', market: '4th Quarter Points', line: '2.5', pick, projection: 3, range_low: 1, range_high: 6, confidence: 70, reason: '' }, true, rec, gg, box, o); return x && { p: x.p, done: x.done || null, txt: x.txt }; } catch (e) { return { err: e.message }; } };
  const o0 = tp('over', g), u0 = tp('under', g), q = tp('under', g, { noNote: true });
  const gF = BG({ status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 110, homeTeamScore: 100 });
  safe(() => { NB.cur.game = gF; });
  const oF = tp('over', gF), uF = tp('under', gF);
  T('D1. (re-review guard) fouled out in the 3rd: "4th Quarter Points" Over 2.5 lost, Under won in play — "fouled out — ends with 0"', () => [o0 && o0.done === 'lost' && u0 && u0.done === 'won' && /fouled out — ends with 0/.test(u0.txt), [o0, u0, q]]);
  T('D1. (re-review) …and at the final with no box at the 3rd\'s end, as in play — Over lost, Under won, never open (null)', () => [!!oF && oF.done === 'lost' && !!uF && uF.done === 'won' && /fouled out — ends with 0/.test(uF.txt), [oF, uF]]);
  const S = mk(), gn = G(2, 14, 0), b = [JARVIS(), AHO(), COOLEY()]; onScreen(S, gn, b); safe(() => S.ejHear(GID, { game: gn, plays: [EJ()] })); boxAtSet(S, Date.now() + 1000);
  const P3 = prop('3rd Period Shots on Goal', 'over', 0.5, 0.7, 0, 2), a = safe(() => tr(S, P3, gn)), qn = safe(() => tr(S, P3, gn, S.cur.data, { noNote: true }));
  const gE = G(3, 0, 0, { status: 'closed', isClosed: true, periodName: 'Final', homeTeamScore: 1 }); S.cur.game = gE; const fE = safe(() => tr(S, P3, gE));
  T('D1. (re-review) ejected at P2 16:11: "3rd Period Shots on Goal Over 0.5" lost in play, and at the final as in play ("ejected … ends with 0") — a reading\'s own moment priced between (noNote) clears nothing', () => [!!a && a.done === 'lost' && !!qn && !qn.done && !!fE && fE.done === 'lost' && /ejected — game misconduct at P2 16:11 — ends with 0/.test(fE.txt), [a && a.txt, qn && qn.txt, fE && [fE.done, fE.txt]]]);
  const S2 = mk(), J = toi => row(8482093, 'Seth', 'Jarvis', 12, { pts: 0, goal: 0, ast: 0, pim: 15, sog: 0, toi }), b2 = [J('7:22'), AHO(), COOLEY()]; onScreen(S2, gn, b2); safe(() => S2.ejHear(GID, { game: gn, plays: [EJ()] })); boxAtSet(S2, Date.now() + 1000);
  const a2 = safe(() => tr(S2, P3, gn)); const g9 = G(2, 9, 0), b9 = [J('9:00'), AHO(), COOLEY()]; onScreen(S2, g9, b9); boxAtSet(S2, Date.now() + 2000); const m2 = safe(() => tr(S2, P3, g9));
  S2.cur.game = gE; const f2 = safe(() => tr(S2, P3, gE));
  T('D1. (re-review guard) an ejection his box takes back (9:00 on ice) leaves the part as before at the final: never "ejected … ends with 0"', () => [!!a2 && a2.done === 'lost' && !!m2 && !m2.done && !(f2 && /ejected/.test(String(f2.txt || ''))), [a2 && a2.txt, m2 && m2.txt, f2 && f2.txt]]);
}

// ─────────────────────────────── 1.70.0 (d), its third round ───────────────────────────────
{ // (third round, 1) a pricing with a box lent in the place of the game on screen's own never starts his time on ice
  const JT = toi => row(8482093, 'Seth', 'Jarvis', 12, { pts: 0, goal: 0, ast: 0, pim: 15, sog: 0, toi });
  const spin = ms => { const w = Date.now() + ms; while (Date.now() < w); };
  const U = prop('Shots on Goal', 'under', 2.5, 2.1, 1, 4), won = x => !!x && x.done === 'won' && /ejected — game misconduct at P2 16:11/.test(String(x.txt || ''));
  const show = x => x && [x.done || null, x.txt];
  { // a list game or a game you left (the reviewer's p14 (2)): heard from the live feed while another game is on screen, priced by bglLend
    const S = mk(), rec = REC(), g999 = G(1, 10, 0, { id: 999 });
    Object.assign(S.cur, { sport: 'nhl', key: 'nhl:999', gameId: 999, watch: { sport: 'nhl', id: 999 }, game: g999, data: rec, preds: { pre: rec }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now() - 60e3, finalBox: null });
    safe(() => S.ejHear(GID, [EJ()])); spin(5); // (the live feed's array: the games in play, this one's penalty plays)
    const gNew = G(2, 14, 0), stale = { playerBoxScores: [JT('5:30'), AHO(), COOLEY()] }; // (the background's box kept from the read before the play — keepOld — with a newer game)
    const a = safe(() => S.bglLend(`nhl:${GID}`, gNew, stale, { pre: rec }, rec, () => S.trackPick(U, true, rec, gNew, stale.playerBoxScores)));
    spin(5); const nxt = { playerBoxScores: [JT('7:22'), AHO(), COOLEY()] }, g2 = G(2, 12, 0); // (the next background read: his time at the play)
    const b = safe(() => S.bglLend(`nhl:${GID}`, g2, nxt, { pre: rec }, rec, () => S.trackPick(U, true, rec, g2, nxt.playerBoxScores)));
    const g3 = G(2, 11, 0); onScreen(S, g3, [JT('7:22'), AHO(), COOLEY()], rec); boxAtSet(S, Date.now() + 5); // (then the game opened: its own box, read after the hearing)
    const c = safe(() => tr(S, U, g3)), m = safe(() => [...S.ejMem.get(String(GID)).values()].map(y => !!y.back));
    T('D1. (third round) a game not on screen priced by bglLend with the box the background kept from before the play (5:30), then its next read (7:22, his time at the play): his Shots Under 2.5 stays won — "ejected …" —, and on opening the game too', () => [won(a) && won(b) && won(c) && Array.isArray(m) && m.every(v => !v), [show(a), show(b), show(c), m]]);
  }
  { // the second panel showing the game on screen: bglLend lends the box on screen itself, with the clock's now as cur.boxAt
    const S = mk(), g = G(2, 14, 0), b0 = [JT('5:30'), AHO(), COOLEY()];
    onScreen(S, g, b0); boxAtSet(S, Date.now() - 60e3); // (the box on screen read a minute before the play was heard — the tab away)
    safe(() => S.ejHear(GID, { game: g, plays: [EJ()] })); spin(5);
    const a = safe(() => S.bglLend(`nhl:${GID}`, g, { playerBoxScores: S.cur.liveBox, gameBoxScore: { periods: [], teamBoxScores: [] } }, S.cur.preds, S.cur.data, () => S.trackPick(U, true, S.cur.data, g, S.cur.liveBox)));
    const g1 = G(2, 13, 0); onScreen(S, g1, [JT('7:22'), AHO(), COOLEY()]); boxAtSet(S, Date.now() + 1000);
    const c = safe(() => tr(S, U, g1)), d = S.goneFor(S.cur.liveBox[0], 'nhl', [], g1);
    T('D1. (third round) the second panel on the game on screen (bglLend of the box on screen, older than the play), then the next box (7:22): still ejected — the lend\'s now is never that box\'s read', () => [won(a) && won(c) && /^ejected/.test(String(d || '')), [show(a), show(c), d]]);
  }
  { // a box lent in the place of the box on screen for one pricing (run()'s lend, the problem log's look — auditPred): the reading's gathered box
    const S = mk(), g = G(2, 14, 0), b1 = [JT('7:22'), AHO(), COOLEY()];
    onScreen(S, g, b1); safe(() => S.ejHear(GID, { game: g, plays: [EJ()] })); boxAtSet(S, Date.now() + 1000); // (the box on screen: read after the hearing)
    const keep = S.cur.liveBox, gath = [JT('5:30'), AHO(), COOLEY()]; S.cur.liveBox = gath; const a = safe(() => tr(S, U, g)); S.cur.liveBox = keep; // (a gathering's box from before the play)
    const c = safe(() => tr(S, U, G(2, 13, 0))), e = safe(() => S.goneFor(JT('9:00'), 'nhl', [], G(2, 10, 0)));
    T('D1. (third round) a box lent for one pricing (a reading\'s gathered box, 5:30) starts nothing: the box on screen (7:22) still has him ejected', () => [won(a) && won(c), [show(a), show(c)]]);
    T('D1. (third round guard) …and the box on screen still decides: 9:00 on ice (he played on) takes it back', () => [e === null, e]);
  }
  T('D1. (third round, source) readLiveBox0 and bglSeed mark the box they put on screen with its own read\'s time (boxReadSet), and ejOf\'s first time on ice reads that mark for the game on screen (cur.watch), never cur.boxAt', () => {
    const rl = /cur\.liveBox = st\.playerBoxScores; boxReadSet\(st\.playerBoxScores, boxAt\);/.test(SRC), bs = /cur\.liveBox = s\.stats\.playerBoxScores \|\| null; boxReadSet\(cur\.liveBox, \+s\.statsAt\);/.test(SRC);
    const ej = uncomment(body('  function ejOf(')), fr = /boxReadAt\.get\(cur\.liveBox\)/.test(ej) && /String\(W\.id\) !== String\(game\.id\)/.test(ej) && !/cur\.boxAt/.test(ej);
    return [rl && bs && fr, { rl, bs, fr }]; });
}
{ // (third round, 2) the no-id sibling guard when one answer mixes ids (the reviewer's p15)
  const g = G(2, 14, 0), maj = (() => { const p = { ...EJ(), label: 'Boarding', detail: 'Boarding', metricLabel: 'Boarding', additionalInfo: { penaltyMinutes: 5 } }; delete p.id; return p; })();
  const S = mk(); onScreen(S, g, [JARVIS()]);
  safe(() => S.ejHear(GID, { game: g, plays: [EJ(), maj] })); const a = S.goneFor(JARVIS(), 'nhl', [], g);
  const S2 = mk(); onScreen(S2, g, [JARVIS()]);
  safe(() => S2.ejHear(GID, { game: g, plays: [EJ()] })); const h0 = safe(() => [...S2.ejMem.get(String(GID)).values()][0].h);
  safe(() => S2.ejHear(GID, { game: g, plays: [EJ(), maj] })); const b = S2.goneFor(JARVIS(), 'nhl', [], g);
  safe(() => S2.ejHear(GID, { game: g, plays: [maj, EJ()] })); const c = S2.goneFor(JARVIS(), 'nhl', [], g), h1 = safe(() => [...S2.ejMem.get(String(GID)).values()][0].h);
  T('D1. (third round) one answer with the ejection (its id) and a no-id major beside it, in either order: never taken back — the entry kept from its first hearing', () => [[a, b, c].every(v => /^ejected — game misconduct at P2 16:11$/.test(String(v || ''))) && h0 != null && h1 === h0, [a, b, c, h0, h1]]);
  const S3 = mk(); onScreen(S3, g, [JARVIS()]);
  safe(() => S3.ejHear(GID, { game: g, plays: [EJ()] })); safe(() => S3.ejHear(GID, { game: g, plays: [{ ...EJ(), label: 'Boarding', detail: 'Boarding', metricLabel: 'Boarding', additionalInfo: { penaltyMinutes: 5 } }, maj] }));
  const d = S3.goneFor(JARVIS(), 'nhl', [], g);
  T('D1. (third round guard) the ejection\'s own play heard by its id without the words (taken back on review) still takes it back, a no-id major beside it or not', () => [d === null, d]);
}

// ─────────────────────────────── D2. one power play, one sign ───────────────────────────────
function d2() {
  const note = (display, context = null) => ({ liveNote: display, context });
  const L = (min, sec, display, x = {}) => ({ ...G(2, min, sec, x), ...note(display, display ? 'UTA PP' : null) });
  const run = (S, steps) => { let was = null; const out = []; for (const [at, g] of steps) { S.cur.game = { ...g }; out.push(S.stopSee(was, g, at, 'store')); was = g; } return out; };
  const stl = S => txt(S.stlHtml(S.cur.game, 'nhl'));
  const rep = S => String(safe(() => S.stopReport()) || '');
  const NM2 = ['cur', 'settings', 'stopSee', 'stlHtml', 'stopHtml', 'stopShow', 'stopReport'];
  const at0 = Date.now() - 600e3;
  { // the replay's own: a power play's notice counting down at 12:34, 12:01, 11:32 — then a TV timeout, then play on
    const store = { settings: { minConf: 60 } }, S = load(NM2, store), k0 = JSON.stringify(Object.keys(store).sort()); onScreen(S, G(2, 13, 0), []);
    const r = run(S, [[at0, L(13, 0, '')], [at0 + 26e3, L(12, 34, '5 on 4, 2:00 remaining')], [at0 + 59e3, L(12, 1, '5 on 4, 1:27 remaining')], [at0 + 88e3, L(11, 32, '5 on 4, 0:58 remaining')], [at0 + 120e3, L(11, 0, '5 on 4, 0:26 remaining')], [at0 + 140e3, L(10, 40, '5 on 4, 0:26 remaining, TV timeout')], [at0 + 230e3, L(10, 40, '')]]);
    T('D2. Real\'s "5 on 4, M:SS remaining" counting down (2:00 → 1:27 → 0:58 → 0:26): one sign — only its first sighting a new one', () => [r[1] === true && r[2] === false && r[3] === false && r[4] === false, r]);
    T('D2. …the LIVE line\'s log lists the power play once, at its first clock: "2nd 12:34 Power play · 10:40 TV timeout" — never "12:01 · 11:32" again', () => { const h = stl(S); return [/12:34 Power play/.test(h) && !/12:01|11:32|11:00/.test(h) && (h.match(/Power play/g) || []).length === 1 && /10:40 TV timeout/.test(h), h]; });
    T('D2. …the 🔧 line counts it once: "pp 1", kinds only', () => { const t = rep(S); return [/\bpp 1\b/.test(t) && /\bmedia 1\b/.test(t) && /2 seen/.test(t) && !/remaining|5 on 4|UTA/.test(t), t]; });
    T('D2. (guard) the TV timeout with the countdown in its words is still a sign of its own that holds the clock', () => [r[5] === true && /media 1/.test(rep(S)) && /the clock held at 1\b/.test(rep(S)), rep(S)]);
    T('D2. (guard) nothing stored', () => [JSON.stringify(Object.keys(store).sort()) === k0, Object.keys(store)]);
  }
  { // while it runs the LIVE line keeps showing it: its words as now, its time from the last sighting
    const S = load(NM2, { settings: { minConf: 60 } }); onScreen(S, G(2, 13, 0), []);
    const a = Date.now() - 100e3;
    run(S, [[a, L(13, 0, '')], [a + 5e3, L(12, 55, '5 on 4, 2:00 remaining')], [a + 50e3, L(12, 10, '5 on 4, 1:15 remaining')], [a + 95e3, L(11, 25, '5 on 4, 0:30 remaining')]]);
    T('D2. (guard) 95 s on, the sign shown on the LIVE line is the power play (stopHtml: "Power play")', () => { const s = txt(S.stopHtml()); return [/^Power play/.test(s), s]; });
  }
  { // a new penalty is a new sign
    const S = load(NM2, { settings: { minConf: 60 } }); onScreen(S, G(2, 13, 0), []);
    const r = run(S, [[at0, L(13, 0, '')], [at0 + 20e3, L(12, 40, '5 on 4, 2:00 remaining')], [at0 + 60e3, L(12, 0, '5 on 4, 1:20 remaining')], [at0 + 70e3, L(11, 50, '5 on 3, 1:58 remaining')], [at0 + 100e3, L(11, 20, '5 on 3, 1:28 remaining')]]);
    T('D2. (guard) a second penalty (5 on 4 → 5 on 3): a new sign', () => [r[1] === true && r[3] === true, r]);
    T('D2. …each power play\'s countdown one sign: "pp 2" in the 🔧 line, not 4', () => [r[2] === false && r[4] === false && /\bpp 2\b/.test(rep(S)), [r, rep(S)]]);
    const S2 = load(NM2, { settings: { minConf: 60 } }); onScreen(S2, G(2, 13, 0), []);
    const r2 = run(S2, [[at0, L(13, 0, '')], [at0 + 20e3, L(12, 40, '5 on 4, 0:40 remaining')], [at0 + 60e3, L(12, 0, '5 on 4, 0:05 remaining')], [at0 + 70e3, L(11, 50, '')], [at0 + 90e3, L(11, 30, '5 on 4, 2:00 remaining')]]);
    T('D2. (guard) a new power play after the last ran out (its time back up to 2:00): a new sign', () => [r2[1] === true && r2[4] === true, r2]);
    T('D2. …the two counted as two, not three: "pp 2"', () => [r2[2] === false && /\bpp 2\b/.test(rep(S2)), [r2, rep(S2)]]);
    const S3 = load(NM2, { settings: { minConf: 60 } }); onScreen(S3, G(2, 13, 0), []);
    const r3 = run(S3, [[at0, L(13, 0, '')], [at0 + 20e3, L(12, 40, '5 on 4, 2:00 remaining')], [at0 + 30e3, L(12, 30, '', { homeTeamScore: 1 })], [at0 + 40e3, L(12, 28, '5 on 4, 1:58 remaining', { homeTeamScore: 1 })]]);
    T('D2. (guard) a goal between (the score moved): the power play after it is a new sign, even at a time under the last one\'s', () => [r3[1] === true && r3[3] === true, r3]);
  }
  { // (review) the other side's power play: Real's "5 on 4" names no team — the side is the game's context ("UTA PP", "CAR PP")
    const S = load(NM2, { settings: { minConf: 60 } }); onScreen(S, G(2, 13, 0), []);
    const C = (min, sec, display, ctx) => ({ ...G(2, min, sec), ...note(display, ctx) });
    const r = run(S, [[at0, C(12, 10, '', null)], [at0 + 5e3, C(12, 0, '5 on 4, 2:00 remaining', 'UTA PP')], [at0 + 30e3, C(11, 35, '5 on 4, 1:35 remaining', 'UTA PP')], [at0 + 45e3, C(11, 20, '5 on 4, 1:20 remaining', 'UTA PP')],
      [at0 + 60e3, C(11, 20, '4 on 4, 1:20 remaining', null)], [at0 + 110e3, C(10, 30, '4 on 4, 0:50 remaining', null)], [at0 + 150e3, C(10, 0, '5 on 4, 0:40 remaining', 'CAR PP')], [at0 + 170e3, C(9, 40, '5 on 4, 0:20 remaining', 'CAR PP')]]);
    T('D2. (review) UTA\'s power play, a 4 on 4, then CAR\'s with 0:40 left: CAR\'s is a sign of its own — "pp 2" in the 🔧 line, the log naming each side', () => { const t = rep(S), h = stl(S); return [/\bpp 2\b/.test(t) && /2 seen/.test(t) && /Power play UTA/.test(h) && /10:00 Power play CAR/.test(h), [t, h, r]]; });
    const S2 = load(NM2, { settings: { minConf: 60 } }); onScreen(S2, G(2, 13, 0), []);
    const r2 = run(S2, [[at0, C(12, 10, '', null)], [at0 + 5e3, C(12, 0, '5 on 4, 2:00 remaining', 'UTA PP')], [at0 + 35e3, C(11, 30, '5 on 4, 1:30 remaining', 'UTA PP')], [at0 + 40e3, C(11, 30, '5 on 3, 2:00 remaining', 'UTA PP')],
      [at0 + 100e3, C(10, 30, '5 on 3, 1:00 remaining', 'UTA PP')], [at0 + 130e3, C(10, 0, '5 on 4, 0:30 remaining', 'UTA PP')]]);
    T('D2. (review) the same side, by the game\'s clock: the first minor run out at 10:00 (1:30 at 11:30 less the 1:30 played), the 5 on 4 left with the second\'s 0:30 is a new sign — never folded into the first by its old 1:30', () => [r2[5] === true && /\bpp 3\b/.test(rep(S2)), [r2, rep(S2)]]);
  }
  { // (review) a stoppage over 3 minutes inside one power play (a TV timeout, a review): one power play still
    const S = load(NM2, { settings: { minConf: 60 } }); onScreen(S, G(2, 13, 0), []);
    const r = run(S, [[at0, L(13, 0, '')], [at0 + 26e3, L(12, 34, '5 on 4, 2:00 remaining')], [at0 + 59e3, L(12, 1, '5 on 4, 1:27 remaining')], [at0 + 70e3, L(11, 50, '5 on 4, 1:16 remaining')],
      [at0 + 100e3, L(11, 50, '5 on 4, 1:16 remaining, TV timeout')], [at0 + 260e3, L(11, 50, '5 on 4, 1:16 remaining')], [at0 + 280e3, L(11, 30, '5 on 4, 0:56 remaining')]]);
    T('D2. (review) play stood 160 s at 11:50: the log "2nd 12:34 Power play UTA · 11:50 TV timeout" — the power play never listed again, "pp 1 · media 1"', () => { const h = stl(S), t = rep(S); return [(h.match(/Power play/g) || []).length === 1 && /12:34 Power play/.test(h) && /11:50 TV timeout/.test(h) && /\bpp 1\b/.test(t) && /\bmedia 1\b/.test(t) && /2 seen/.test(t), [h, t, r]]; });
  }
  { // (review) after a TV timeout inside it, the power play shown again once play is on — neither counted nor logged again
    const S = load(NM2, { settings: { minConf: 60 } }); onScreen(S, G(2, 13, 0), []);
    const a = Date.now() - 200e3;
    const r = run(S, [[a, L(13, 0, '')], [a + 5e3, L(12, 55, '5 on 4, 2:00 remaining')], [a + 40e3, L(12, 20, '5 on 4, 1:25 remaining')], [a + 60e3, L(12, 20, '5 on 4, 1:25 remaining, TV timeout')],
      [a + 170e3, L(12, 20, '5 on 4, 1:25 remaining')], [a + 195e3, L(11, 55, '5 on 4, 1:00 remaining')]]);
    const sh = S.stopShow(), t = rep(S);
    T('D2. (review) play on (11:55, 1:00 left on it): the LIVE line shows the power play again — never the TV timeout, never nothing', () => [!!sh && sh.kind === 'pp' && /^Power play/.test(txt(S.stopHtml())), [sh && sh.kind, txt(S.stopHtml()), r]]);
    T('D2. (review guard) …the 🔧 line as it was: "pp 1 · media 1"', () => [/\bpp 1\b/.test(t) && /\bmedia 1\b/.test(t) && /2 seen/.test(t), t]);
    const S2 = load(NM2, { settings: { minConf: 60 } }); onScreen(S2, G(2, 13, 0), []);
    run(S2, [[a, L(13, 0, '')], [a + 5e3, L(12, 55, '5 on 4, 2:00 remaining')], [a + 40e3, L(12, 20, '5 on 4, 1:25 remaining')], [a + 60e3, L(12, 20, '5 on 4, 1:25 remaining, TV timeout')], [a + 170e3, L(12, 20, '5 on 4, 1:25 remaining')]]);
    T('D2. (review guard) …while the clock still stands at the TV timeout\'s 12:20, the TV timeout stays the sign shown', () => { const s2 = S2.stopShow(); return [!!s2 && s2.kind === 'media', s2 && s2.kind]; });
  }
  { // (re-review, 2) Real's side comes and goes: a sighting with no side is the power play of either side whose time fits
    const C = (min, sec, display, ctx) => ({ ...G(2, min, sec), ...note(display, ctx) });
    const run2 = (S, steps) => { const was = { store: null, read: null }, out = []; for (const [at, g, ch] of steps) { S.cur.game = { ...g }; out.push(S.stopSee(was[ch], g, at, ch)); was[ch] = g; } return out; };
    const a = Date.now() - 300e3;
    const S = load(NM2, { settings: { minConf: 60 } }); onScreen(S, G(2, 13, 0), []);
    const r = run2(S, [[a, C(12, 20, '', null), 'store'], [a + 5e3, C(12, 0, '5 on 4, 2:00 remaining', 'UTA PP'), 'store'], [a + 35e3, C(11, 30, '5 on 4, 1:30 remaining', null), 'store'],
      [a + 65e3, C(11, 0, '5 on 4, 1:00 remaining', null), 'store'], [a + 95e3, C(10, 30, '5 on 4, 0:30 remaining', 'UTA PP'), 'store']]);
    const sh = S.stopShow(a + 95e3), t = rep(S);
    T('D2. (re-review) UTA\'s context on its first sighting only (none at 11:30 and 11:00, back at 10:30): one power play — "pp 1", the sign shown still UTA\'s', () => [/\bpp 1\b/.test(t) && /1 seen/.test(t) && !!sh && sh.kind === 'pp' && sh.side === 'h', [r, t, sh && [sh.kind, sh.side]]]);
    const S2 = load(NM2, { settings: { minConf: 60 } }); onScreen(S2, G(2, 13, 0), []);
    const r2 = run2(S2, [[a, C(12, 20, '', null), 'store'], [a + 1e3, C(12, 19, '', null), 'read'], [a + 5e3, C(12, 0, '5 on 4, 2:00 remaining', 'UTA PP'), 'store'], [a + 15e3, C(11, 50, '5 on 4, 1:50 remaining', null), 'read'],
      [a + 35e3, C(11, 30, '5 on 4, 1:30 remaining', 'UTA PP'), 'store'], [a + 55e3, C(11, 10, '5 on 4, 1:10 remaining', null), 'read']]);
    T('D2. (re-review) Real\'s store with the context, its read without: one power play — "pp 1", never "11:50 Power play" on the LIVE line', () => { const t2 = rep(S2), h2 = stl(S2); return [/\bpp 1\b/.test(t2) && /1 seen/.test(t2) && !/Power play/.test(h2), [r2, t2, h2]]; });
    const S3 = load(NM2, { settings: { minConf: 60 } }); onScreen(S3, G(2, 13, 0), []);
    const r3 = run2(S3, [[a, C(12, 20, '', null), 'store'], [a + 5e3, C(12, 0, '5 on 4, 2:00 remaining', null), 'store'], [a + 35e3, C(11, 30, '5 on 4, 1:30 remaining', 'UTA PP'), 'store'],
      [a + 45e3, C(11, 20, '4 on 4, 1:20 remaining', null), 'store'], [a + 135e3, C(10, 0, '5 on 4, 0:40 remaining', 'CAR PP'), 'store'], [a + 155e3, C(9, 40, '5 on 4, 0:20 remaining', null), 'store']]);
    const sh3 = S3.stopShow(a + 155e3), t3 = rep(S3);
    T('D2. (re-review) no side at first, then UTA\'s: one power play, its side learnt — CAR\'s (a known, different side) is the second: "pp 2", the sign shown CAR\'s', () => [/\bpp 2\b/.test(t3) && /2 seen/.test(t3) && !!sh3 && sh3.kind === 'pp' && sh3.side === 'a', [r3, t3, sh3 && sh3.side, stl(S3)]]); // (stopSee's true is also a redraw asked for — nhlSee's: the 🔧 count says what is a sign)
    const S4 = load(NM2, { settings: { minConf: 60 } }); onScreen(S4, G(2, 13, 0), []);
    const r4 = run2(S4, [[a, C(12, 20, '', null), 'store'], [a + 5e3, C(12, 0, '5 on 4, 0:30 remaining', 'UTA PP'), 'store'], [a + 40e3, C(11, 25, '', null), 'store'], [a + 60e3, C(11, 5, '5 on 4, 2:00 remaining', null), 'store']]);
    T('D2. (re-review guard) a power play with no side whose time is back up (a new penalty) is a new sign: "pp 2"', () => [/\bpp 2\b/.test(rep(S4)) && /2 seen/.test(rep(S4)), [r4, rep(S4)]]);
  }
  T('D2. (source) the countdown\'s memory is this tab\'s alone (stopLast), its words never in the 🔧 line', () => { const b = body('  function stopSee('); return [/stopCdOf\(txt, sign\.kind\)/.test(b) && /stopLast\.cd/.test(b) && !/\bgs\(|gsOk\(|GM_setValue|\bnote\(/.test(b), b.length]; });
  done();
}
