// 1.70.0 (d) — two defects a replay of an NHL game found (CAR @ UTA, Real's game 2026020558, final 0–1), each with its guards:
//   D1  Jarvis (CAR) got "Boarding + Game-misconduct" at P2 16:11 and kept his live lines to the final ("Shots on Goal Under 2.5 · has 0
//       (7:22 on ice) … on track for 0.9", a combo's leg "needs 3 more"). An NHL player given a game misconduct, a match penalty or a
//       gross misconduct is now gone (goneFor → ejOf, from the plays the panel already holds — ejHear / ejSee, no request of its own):
//       his props add nothing more and his cards say "ejected — game misconduct at P2 16:11". A plain major or a 10-minute misconduct is
//       not; a reading's own moment (nhlQuiet / noNote) and a final are priced as before.
//   D2  One power play listed three times on the LIVE line ("P2 12:34 Power play · 12:01 · 11:32"): Real's "5 on 4, 1:52 remaining"
//       counts down, and stopSee took every change of its words as a new sign. A countdown notice is now one sign per kind, side, period
//       and power play while it runs; a new penalty (its time back up, another strength, a goal between) is a new sign.
// Every game below is made up in Real's shapes (the play is Real's own feed's, as its final answer for that game had it).
//   node tests/v170d_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 1.69.0; a name the copy lacks makes its checks fail, never the file stop)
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
const NAMES = ['cur', 'settings', 'trackPick', 'trackPick0', 'goneFor', 'projLive', 'playerOut', 'lbOut', 'nhlQuiet', 'ejHear', 'ejSee', 'ejOf', 'ejMem', 'sgpPrep'];
const mk = (store = { settings: { minConf: 60 } }, opts = {}) => load(NAMES, store, opts);
const onScreen = (S, g, box, rec = REC()) => Object.assign(S.cur, { sport: 'nhl', key: `nhl:${GID}`, gameId: GID, watch: { sport: 'nhl', id: GID }, game: g, data: rec, preds: { pre: rec, live: null, half: null, live2: null },
  liveBox: box, livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), finalBox: null, phase: 'done' });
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
    await safe(() => new Resp(`https://web.realapp.com/games/${GID}/sport/nhl/feed?version=2&view=all&viewFrame=default`, { plays: [EJ()] }).json());
    await new Promise(r => setTimeout(r, 0));
    T('D1. …and the game page\'s own /feed read', () => { const v = S2.goneFor(JARVIS(), 'nhl', [], g); return [/^ejected/.test(String(v || '')), v]; });
    const S3 = mk(); onScreen(S3, g, [JARVIS()]);
    safe(() => S3.ejSee(`/games/${GID}/sport/nhl/plays`, [SHOT, EJ()]));
    T('D1. the panel\'s own read of the game\'s /plays (ejSee, in realGetRaw\'s wrapper: the answer untouched)', () => { const v = S3.goneFor(JARVIS(), 'nhl', [], g); const w = body('async function realGetRaw(path, o = {})'); return [/^ejected/.test(String(v || '')) && /ejSee\(path, b\)[^]*return b;/.test(w), [v, w.slice(0, 220)]]; });
    T('D1. (source) the hearing asks Real nothing and keeps nothing: no read, no storage, no note, nothing to Claude or Edge in it', () => { const i = SRC.indexOf('const EJ_RE = '), j = SRC.indexOf('// (firstVisibleAt', i), blk = i >= 0 && j > i ? SRC.slice(i, j) : ''; const ej = body('  function ejOf('), code = uncomment(blk + ej), bad = code.match(/realGet|bgGet|\bgs\(|gsOk\(|GM_setValue|\bnote\(|noteOnce|askClaude|edgeSend|fetch\(/); return [!!blk && !!ej && !bad, bad ? bad[0] : code.length]; });
    T('D1. (source) every caller that prices tonight passes the game — the tracker\'s three with noNote taking it out, projLive, the combos, the Live board, the back-in check', () => { const n = (SRC.match(/goneFor\(bx, sport, cur\.liveTeamBox, o\.noNote \? null : game\)/g) || []).length; return [n === 3 && /goneFor\(bx, sport, cur\.liveTeamBox, g\) \|\| bbGone/.test(SRC) && /goneFor\(b, sport, cur\.liveTeamBox, gameNow\)/.test(SRC) && /cur\.liveInjuries \|\| \[\] \} \}, cur\.game\)/.test(SRC), n]; });
  })().then(() => d2()).catch(e => { check('the hearing checks ran', false, e && e.message); d2(); });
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
  T('D2. (source) the countdown\'s memory is this tab\'s alone (stopLast), its words never in the 🔧 line', () => { const b = body('  function stopSee('); return [/stopCdOf\(txt, sign\.kind\)/.test(b) && /stopLast\.cd/.test(b) && !/\bgs\(|gsOk\(|GM_setValue|\bnote\(/.test(b), b.length]; });
  done();
}
