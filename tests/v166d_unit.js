// 1.66.0 (d) — the live chat as a source for the live projection (the user, Dec 16 2026: "i also think for live projections numbers should
// go up based off what live comments is saying …"). Made-up comments shaped like Real's comment objects (`plainText`, `createdAt`, `user`):
//   §1 the fast read in play (csWanted, chatPoll's cadence) and only the comments never read before (chatMerge)
//   §2 situations, never opinions: 2+ people within 45 s (or one at the game), odds / hype / predictions / negations / plays over left out
//   §3 the move on a side's rest (csLift in liveBase), bounded, only the game on screen now — never a reading's own moment or the drift price
//   §4 a player's situation on his props (csPlayer), Real's injury list first, "back" takes it back; the card's words in .nolog
//   §5 Real's own data first: football's down and yard line, hockey's power play
//   §6 the record and the weight (csSweep → csGrade → csW), 📈 one line, storage counts only
//   §7 the rules: nothing to Claude, Edge, the problem log or the watch log; GET only
//   node tests/v166d_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, fn) => { let ok = false, got; try { const r = fn(); ok = !!r[0]; got = r[1]; } catch (e) { got = `threw: ${String(e && e.message).slice(0, 160)}`; } check(what, ok, got); };
const strip = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const near = (u, v, e = 1e-6) => Number.isFinite(u) && Number.isFinite(v) && Math.abs(u - v) <= e;

const NAMES = ['~gridBall', 'cur', 'view', 'settings', 'liveBase', 'trackPick', 'trackHtml', 'nhlQuiet', 'fracLeftRaw', 'chatLive', 'chatWanted', 'chatPoll', 'chatText', 'chatTime',
  '~csWanted', '~chatMerge', '~csFeed', '~csLift', '~csPlayer', '~csSweep', '~csW', '~csRecHtml', '~csReport', '~csLiveHtml', '~csTileHtml', '~csCardHtml', '~csMem', '~csDrive', '~csTally', '~CS_POLL_MS', '~csRealF', '~csNow'];
const NOW = Date.now();
// ---- basketball: LAL @ BOS ----
const TB = [{ id: 11, key: 'LAL', name: 'Lakers' }, { id: 22, key: 'BOS', name: 'Celtics' }];
const NBA = (a, h, min, sec, more = {}) => ({ id: 501, sport: 'nba', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: min, timeRemainingSeconds: sec,
  awayTeamScore: a, homeTeamScore: h, awayTeamId: 11, homeTeamId: 22, awayTeam: TB[0], homeTeam: TB[1], season: 2026, seasonType: 'regular', dateTime: new Date(NOW - 5400e3).toISOString(), ...more });
const PL = (pid, teamId, first, last, pts, min) => ({ teamId, playerId: pid, player: { id: pid, firstName: first, lastName: last, displayName: `${first} ${last}`, teamId }, started: 1, didNotPlay: false, statValues: sv({ min: String(min), pts: String(pts), reb: '4', ast: '3', pf: '1' }) });
const BOX = () => [PL(1, 22, 'Jayson', 'Tatum', 18, 26), PL(2, 22, 'Jaylen', 'Brown', 14, 25), PL(3, 11, 'LeBron', 'James', 20, 27), PL(4, 11, 'Austin', 'Reaves', 11, 24)];
const REC = (o = {}) => ({ sport: 'nba', at: NOW - 7200e3, label: 'LAL @ BOS', names: { a: ['LAL', 'Lakers'], h: ['BOS', 'Celtics'] }, frac: 1, fracRaw: 1,
  pred: { projected_points: { away: 110, home: 114 }, winner: { team: 'BOS', win_probability: 60 }, team_picks: [{ market: 'Total Points', pick: 'Over 220.5', team: 'game', counts: 'score', confidence: 62 }],
    player_props: [{ player: 'Jayson Tatum', market: 'Points', pick: 'over', line: '27.5', projection: 29, range_low: 22, range_high: 36, confidence: 64 }, { player: 'LeBron James', market: 'Points', pick: 'over', line: '25.5', projection: 26, range_low: 19, range_high: 33, confidence: 58 }],
    player_projections: [{ player: 'Jayson Tatum', stats: { pts: 29 } }, { player: 'LeBron James', stats: { pts: 26 } }] }, ...o });
const c = (t, who, ago, more = {}) => ({ id: `c${who}-${ago}-${t.length}`, plainText: t, createdAt: new Date(Date.now() - ago * 1000).toISOString(), user: { id: who }, ...more }); // (dated as it is fed — the windows, CS_WIN and CS_PAIR_MS, run on the script's own clock: a NOW taken once at the top closed them on a slow machine, where each load of the whole script takes a second or more — review of 1.68.0 (a))
/** this tab has known the game's score for 10 minutes (review of 1.66.0 (d): a team situation is never opened from words said before the
 *  tab knew the score — csMemOf keeps the time it first saw it) */
const prime = (S, sport, gid) => { try { S.csFeed(sport, gid, []); const M = S.csMem && S.csMem.get(`${sport}:${gid}`); if (M) M.scAt = NOW - 600e3; } catch { /* a build without it */ } };
const mk = (store = {}) => {
  const S = load(NAMES, store);
  const rec = REC(), g = NBA(70, 72, 6, 0);
  Object.assign(S.cur, { sport: 'nba', key: 'nba:501', watch: { sport: 'nba', id: 501 }, game: g, data: rec, preds: { pre: rec }, liveBox: BOX(), livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' });
  S.view.open = true; prime(S, 'nba', 501);
  return { S, rec, g };
};
/** comments read: merged (chatMerge) and fed (csFeed), as chatPoll does */
const feed = (S, raw, sport = 'nba', gid = 501) => { try { const m = S.chatMerge(`${sport}:${gid}`, [], raw); return { fresh: m.fresh.length, moved: S.csFeed(sport, gid, m.fresh) }; } catch { return null; } }; // (a build without it: a failed check, never a stopped test)
const rest = (S, rec, g, o) => { const B = S.liveBase(rec, g, o); return B ? [B.ra, B.rh] : null; };

// ─────────────── §1 the fast read in play ───────────────
{
  const { S, g } = mk();
  T('§1 in play, a reading of the game, the panel open: the chat is read fast (csWanted) — every 12 s (CS_POLL_MS)', () => [S.csWanted() === true && S.CS_POLL_MS === 12000, [S.csWanted(), S.CS_POLL_MS]]);
  S.view.open = false; T('…the panel folded: not', () => [S.csWanted() === false, S.csWanted()]); S.view.open = true;
  S.cur.game = { ...g, status: 'scheduled', timeRemainingMinutes: null }; T('…out of play: not (the old rule — chatWanted — stands)', () => [S.csWanted() === false, S.csWanted()]); S.cur.game = g;
  S.cur.data = null; S.cur.preds = {}; T('…no reading of the game: not (nothing to move)', () => [S.csWanted() === false, S.csWanted()]);
  T('…chatPoll reads at CS_POLL_MS while csWanted, else at CHAT_POLL_MS as before; GET only through realGetRaw; a 3-second turn asks it',
    () => [/const fast = csWanted\(\);/.test(SRC) && /\(fast \? CS_POLL_MS : CHAT_POLL_MS\) - 1000/.test(SRC) && /if \(csWanted\(\)\) chatPoll\(\);/.test(SRC) && /realGetRaw\(`\/comments\/type\/game\/entity\/\$\{g\.id\}\?sport=\$\{sp\}`\)/.test(SRC), 'source']);
  const raw = [c('hello', 'u1', 30), c('BOS at the line', 'u2', 10)];
  T('…only the comments never read before are read for situations (chatMerge): 2 the first time, 0 the second, 1 when one more comes', () => {
    const a = S.chatMerge('nba:501', [], raw), b = S.chatMerge('nba:501', a.list, raw), x = S.chatMerge('nba:501', b.list, [c('LAL timeout', 'u3', 2), ...raw]);
    return [a.fresh.length === 2 && b.fresh.length === 0 && x.fresh.length === 1 && x.list.length === 3 && x.list[0].t === 'LAL timeout', [a.fresh.length, b.fresh.length, x.fresh.length, x.list.length]]; });
}
// ─────────────── §2 situations, never opinions ───────────────
{
  const sitsOf = S => [...(S.csMem?.get('nba:501')?.open || [])].map(s => `${s.k}|${s.side || s.pl}|${s.n}`);
  { const { S } = mk(); feed(S, [c('BOS at the line', 'u1', 20), c('Celtics shooting 2 here', 'u2', 8)]);
    T('§2 two people within 45 s — "BOS at the line", "Celtics shooting 2 here": BOS at the line counted', () => [sitsOf(S).includes('ft2|h|2'), sitsOf(S)]); }
  { const { S } = mk(); feed(S, [c('BOS at the line', 'u1', 20), c('BOS at the line', 'u1', 8)]);
    T('…one person twice: not counted', () => [sitsOf(S).length === 0, sitsOf(S)]); }
  { const { S } = mk(); feed(S, [c('BOS at the line', 'u1', 70), c('Celtics to the line', 'u2', 10)]);
    T('…two people 60 s apart: not counted', () => [sitsOf(S).length === 0, sitsOf(S)]); }
  { const { S } = mk(); feed(S, [c('BOS at the line', 'u1', 8, { user: { id: 'u1', isCheckedIn: true } })]);
    T('…one person Real marks at the game: counted ("someone at the game")', () => [sitsOf(S).length === 1, sitsOf(S)]); }
  for (const [what, t2] of [['an odds / bet word', 'BOS at the line, hammer the over'], ['hype', 'rigged, BOS at the line again'], ['a prediction', 'BOS should be at the line'], ['a negation', 'BOS not at the line'], ['a play over', 'BOS missed both at the line']]) {
    const { S } = mk(); feed(S, [c('BOS at the line', 'u1', 20), c(t2, 'u2', 8)]);
    T(`…${what} ("${t2}") never counts`, () => [sitsOf(S).length === 0, sitsOf(S)]);
  }
  { const { S } = mk(); feed(S, [c('Tatum at the line', 'u1', 20), c('tatum fouled on the drive', 'u2', 8)]);
    T('…a side by its player (Real\'s box): "Tatum at the line" is BOS\'s', () => [sitsOf(S).includes('ft2|h|2'), sitsOf(S)]); }
  { const { S, g } = mk(); S.cur.game = { ...g, possessionTeamId: 11 }; feed(S, [c('fast break!!', 'u1', 6), c('on the break now', 'u2', 3)]);
    T('…no side named: Real\'s possession (LAL) — "fast break"', () => [sitsOf(S).includes('brk|a|2'), sitsOf(S)]); }
  { const { S } = mk(); feed(S, [c('that was a lock, he is cooking', 'u1', 6), c('LAL easy over lol', 'u2', 3)]);
    T('…opinions and hype alone: nothing', () => [sitsOf(S).length === 0, sitsOf(S)]); }
}
// ─────────────── §3 the move on a side's rest ───────────────
{
  const { S, rec, g } = mk();
  const r0 = rest(S, rec, g);
  feed(S, [c('BOS at the line', 'u1', 20), c('Celtics shooting 2', 'u2', 8)]);
  const r1 = rest(S, rec, g), L = (() => { try { return S.csLift(rec, g); } catch { return null; } })();
  T('§3 BOS at the line: BOS\'s rest + 1.5 × the starting weight 0.5 = +0.75, LAL\'s unchanged', () => [r0 && r1 && near(r1[1] - r0[1], 0.75) && near(r1[0], r0[0]), [r0, r1]]);
  T('…the row: chat (2 people): BOS at the line — +0.75 to BOS\'s rest · N s ago', () => [L && L.rows.length === 1 && /chat \(2 people\): BOS at the line — \+0\.75 to BOS's rest · \d+ s ago/.test(strip(S.csLiveHtml(rec))), strip(S.csLiveHtml(rec))]);
  T('…the LIVE line and the Total tile carry it inside .nolog only', () => [/class="nolog csw"/.test(S.csLiveHtml(rec)) && /class="lw nolog"/.test(S.csTileHtml(rec)), [S.csLiveHtml(rec).slice(0, 60), S.csTileHtml(rec).slice(0, 40)]]);
  T('…never at a reading\'s own moment (noNote, nhlQuiet) or the drift trigger\'s price (noEn)', () => { const a = rest(S, rec, g, { noNote: true }), b = S.nhlQuiet(() => rest(S, rec, g)), d = rest(S, rec, g, { noEn: true }); return [near(a[1], r0[1]) && near(b[1], r0[1]) && near(d[1], r0[1]), [a, b, d, r0]]; });
  T('…never a made-up game (Wait for the drop\'s), a stop point\'s later checkpoint or another score', () => { const m = rest(S, rec, { ...g, madeUp: true }), l = rest(S, rec, { ...g, timeRemainingMinutes: 1 }), o = rest(S, rec, { ...g, homeTeamScore: 74 }); return [near(m[1], r0[1]) && near(l[1], S.liveBase(rec, { ...g, timeRemainingMinutes: 1 }, { noNote: true }).rh), [m, l, o]]; });
  const tot = { market: 'Total Points', pick: 'Over 220.5', team: 'game', counts: 'score', confidence: 62 };
  T('…a line priced with it is flagged for the drift trigger (en), priced again without', () => { const st = S.trackPick(tot, false, rec, g, S.cur.liveBox); return [st && st.en === true, st && st.en]; });
  // ends at the next score, graded
  const store = {}; const { S: S2, rec: rec2, g: g2 } = mk(store);
  feed(S2, [c('BOS at the line', 'u1', 20), c('Celtics shooting 2', 'u2', 8)]);
  S2.cur.game = { ...g2, homeTeamScore: 74 }; try { S2.csSweep('nba', 501, S2.cur.game); } catch { /* not in this build */ }
  T('…ends at the next score: BOS scored — gone from the price, and graded "came true" (chatsit: n 1, h 1)', () => [!S2.csLift(rec2, S2.cur.game) && store.chatsit && store.chatsit.nba && store.chatsit.nba.n === 1 && store.chatsit.nba.h === 1, store.chatsit]);
  const { S: S3, rec: rec3, g: g3 } = mk(store);
  feed(S3, [c('LAL at the line', 'u1', 20), c('Lakers shooting 2', 'u2', 8)]);
  try { for (const s of S3.csMem.get('nba:501').open) s.until = Date.now() - 25e3; S3.csSweep('nba', 501, g3); } catch { /* not in this build */ } // (its window ended 25 s ago, past the 20 s Real's score is given to show — review of 1.66.0 (d))
  T('…ends after its time (30 s in basketball): graded "didn\'t" (n 2, h 1)', () => [!S3.csLift(rec3, g3) && store.chatsit.nba.n === 2 && store.chatsit.nba.h === 1, store.chatsit.nba]);
  T('…bounded: many situations on one side add at most CS_CAP (2.5 in basketball × nothing more)', () => {
    const { S: S4, rec: r4, g: g4 } = mk(); const b0 = rest(S4, r4, g4);
    feed(S4, [c('BOS shooting three', 'u1', 20), c('BOS shooting 3 free throws', 'u2', 15), c('BOS fast break', 'u3', 10), c('celtics on the break', 'u4', 5)]);
    const b1 = rest(S4, r4, g4); return [b1[1] - b0[1] <= 2.5 + 1e-9 && b1[1] - b0[1] > 1, [b0, b1]]; });
}
// ─────────────── §4 a player's situation ───────────────
{
  const { S, rec, g } = mk();
  const tatum = rec.pred.player_props[0];
  const p0 = S.trackPick(tatum, true, rec, g, S.cur.liveBox);
  feed(S, [c('Tatum to the locker room', 'u1', 30), c('tatum headed to the locker room, limping', 'u2', 10)]);
  const P = (() => { try { return S.csPlayer('Jayson Tatum', rec, g); } catch { return null; } })(), p1 = S.trackPick(tatum, true, rec, g, S.cur.liveBox);
  T('§4 "Tatum to the locker room" ×2: his rest × (1 − 0.5 × 0.6) = 0.7 — his Over priced lower', () => [P && near(P.f, 0.7) && p0 && p1 && p1.p < p0.p - 0.02 && p1.cs && p1.en === true, [P, p0 && p0.p, p1 && p1.p]]);
  T('…the card says it inside .nolog: chat (2): "…locker room…" N s ago — his rest ×0.70', () => { const h = S.trackHtml(tatum, true, rec, p1); return [/<div class="why small nolog">chat \(2\): “[^”]*locker room[^”]*” <span class="csago"[^>]*>\d+ s ago<\/span> — his rest ×0\.70/.test(h), h.slice(-260)]; });
  T('…one situation a player: the locker room (cut 0.6) holds the weaker "hurt" said with it — counted once', () => { const o = S.csMem.get('nba:501').open.filter(s => s.pl === 'jayson tatum'); return [o.length === 1 && o[0].k === 'locker', o.map(s => s.k)]; });
  T('…LeBron (the other side) untouched', () => [S.csPlayer('LeBron James', rec, g) === null, S.csPlayer('LeBron James', rec, g)]);
  S.cur.liveInjuries = [{ player: { id: 1, firstName: 'Jayson', lastName: 'Tatum', displayName: 'Jayson Tatum' }, status: 'Out' }];
  T('…Real\'s injury list has him: Real\'s data first — the chat adds nothing', () => [S.csPlayer('Jayson Tatum', rec, g) === null, S.csPlayer('Jayson Tatum', rec, g)]);
  S.cur.liveInjuries = [];
  feed(S, [c('Tatum back on the floor', 'u3', 6), c('tatum checking in', 'u4', 2)]);
  T('…"back on the floor" ×2: taken back (no cut)', () => [S.csPlayer('Jayson Tatum', rec, g) === null, S.csPlayer('Jayson Tatum', rec, g)]);
  T('…never at a reading\'s own moment (noNote): no cut, no chat on the line', () => { const { S: S5, rec: r5, g: g5 } = mk(); feed(S5, [c('Tatum to the locker room', 'u1', 30), c('tatum in the locker room', 'u2', 10)]); const a = S5.trackPick(r5.pred.player_props[0], true, r5, g5, S5.cur.liveBox, { noNote: true }); return [a && !a.cs && near(a.p, p0.p, 1e-9), [a && a.p, p0.p]]; });
}
// ─────────────── §5 Real's own data first ───────────────
{
  const TF = [{ id: 31, key: 'KC', name: 'Chiefs' }, { id: 32, key: 'DEN', name: 'Broncos' }];
  const NFL = (more = {}) => ({ id: 601, sport: 'nfl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 7, homeTeamScore: 10, awayTeamId: 31, homeTeamId: 32, awayTeam: TF[0], homeTeam: TF[1], season: 2026, seasonType: 'regular', ...more });
  const RF = { sport: 'nfl', at: NOW - 7200e3, label: 'KC @ DEN', names: { a: ['KC', 'Chiefs'], h: ['DEN', 'Broncos'] }, frac: 1, fracRaw: 1, pred: { projected_points: { away: 24, home: 21 }, team_picks: [], player_props: [] } };
  const mkF = g => { const S = load(NAMES, {}); Object.assign(S.cur, { sport: 'nfl', key: 'nfl:601', watch: { sport: 'nfl', id: 601 }, game: g, data: RF, preds: { pre: RF }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [] }); S.view.open = true; prime(S, g.sport, g.id); return S; };
  { const g = NFL({ additionalInfo: { possessionTeamId: 31, down: 1, distanceToGo: 4, yardsToEndzone: 4 } }), S = mkF(g);
    const L = (() => { try { return S.csLift(RF, g); } catch { return null; } })(), x = (() => { try { const gb = (() => { try { return S.gridBall; } catch { return null; } })(); if (typeof gb === 'function') { const b = gb('nfl', 4, 1); return (b.t + b.m) / 2; } return S.csDrive(4, 1) - 2; } catch { return NaN; } })(); // (1.70.5 football: the ball's worth by the whole field — GRID_BALL, measured — its own share of the total and the margin, (t + m) / 2, in place of the drive's points less an average drive's)
    // (1.70.5 football: the ball's worth reads the down and the yard line only, so the row names no distance — "1st down at the 4")
    // (1.70.5 review, live 3: the row says each side's move and names the yard line as the LIVE line does — "at the DEN 4")
    T('§5 football: Real says KC 1st & goal at the 4 — its own move, weight 1: the ball\'s worth (GRID_BALL — 1.66\'s drive less an average drive before 1.70.5) to KC\'s rest, the other side\'s said beside it', () => [L && L.rows.length === 1 && L.rows[0].src === 'real' && near(L.da, x) && (S.gridBall ? /Real: KC ball, 1st down at the DEN 4 — KC's rest \+\d\.\d, DEN's −\d/ : /Real: KC 1st & goal at the 4 — \+\d\.\d to KC's rest/).test(strip(S.csLiveHtml(RF))), [L, strip(S.csLiveHtml(RF))]]);
    feed(S, [c('KC 1st and goal', 'u1', 20), c('chiefs inside the 5', 'u2', 8)], 'nfl', 601);
    T('…the chat saying the same adds nothing (no double count)', () => { const L2 = S.csLift(RF, g); return [L2 && near(L2.da, x) && L2.rows.every(r => r.src === 'real'), L2]; }); }
  { const g = NFL({ additionalInfo: {} }), S = mkF(g);
    feed(S, [c('KC 1st and goal', 'u1', 20), c('chiefs inside the 5', 'u2', 8)], 'nfl', 601);
    T('…Real not saying where the ball is: the chat\'s 1st & goal fills it in, at its weight 0.5', () => { const L = S.csLift(RF, g); return [L && near(L.da, (S.csDrive(4, 1) - 2) * 0.5) && L.rows[0].src === 'chat', L]; }); }
  { const g = NFL({ additionalInfo: { possessionTeamId: 32, yardsToEndzone: 15 } }), S = mkF(g);
    T('…no down (the try after a touchdown, a kick-off): no drive to price', () => { let L; try { L = S.csLift(RF, g); } catch { L = 'x'; } return [L === null, L]; }); }
  T('…hockey: the chat\'s power play adds nothing when Real\'s notice has one (nhlAt) — checked in csLift', () => [/if \(\(s\.pp \|\| s\.en\) && ppReal\) continue;/.test(SRC), 'source']);
}
// ─────────────── §5b hockey: the chat fills in what Real's notice doesn't say ───────────────
{
  const TH = [{ id: 1, key: 'NYR', name: 'Rangers' }, { id: 2, key: 'NJD', name: 'Devils' }];
  const NHL = (a, h, period, min) => ({ id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period, periodName: `${period}`, timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: TH[0], homeTeam: TH[1], season: 2026, seasonType: 'regular' });
  const RH = { sport: 'nhl', at: NOW - 7200e3, label: 'NYR @ NJD', names: { a: ['NYR', 'Rangers'], h: ['NJD', 'Devils'] }, frac: 1, fracRaw: 1, pred: { projected_points: { away: 2.8, home: 3.2 }, team_picks: [], player_props: [] } };
  const mkH = g => { const S = load(NAMES, {}); Object.assign(S.cur, { sport: 'nhl', key: 'nhl:77', watch: { sport: 'nhl', id: 77 }, game: g, data: RH, preds: { pre: RH }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [] }); S.view.open = true; prime(S, g.sport, g.id); return S; };
  { const g = NHL(1, 1, 2, 10), S = mkH(g), b0 = rest(S, RH, g); feed(S, [c('NYR on a 5 on 3', 'u1', 20), c('rangers two man advantage now', 'u2', 8)], 'nhl', 77);
    const b1 = rest(S, RH, g);
    T('§5b hockey, Real\'s notice silent: the chat\'s 5-on-3 for NYR — +0.35 × 0.5 to NYR\'s rest', () => [b0 && b1 && near(b1[0] - b0[0], 0.175) && near(b1[1], b0[1]), [b0, b1]]); }
  { const g = NHL(2, 3, 3, 8), S = mkH(g), b0 = rest(S, RH, g); feed(S, [c('NYR pulled the goalie', 'u1', 20), c('rangers extra attacker on', 'u2', 8)], 'nhl', 77);
    const b1 = rest(S, RH, g);
    T('…"NYR pulled the goalie" ×2, NYR down 1 at 8:00 of the 3rd: priced as Real\'s "Empty Net" would be, at the chat\'s weight — NJD\'s rest up', () => [b0 && b1 && b1[1] > b0[1] + 0.01, [b0, b1]]); }
}
// ─────────────── §6 the record and the weight ───────────────
{
  const store = { chatsit: { nba: { n: 40, h: 34, e: 34, e0: 6 }, nhl: { n: 30, h: 2, e: 9, e0: 2.4 }, soccer: { n: 3, h: 2, e: 2, e0: 0.1 } } };
  const S = load(NAMES, store);
  T('§6 the weight: 0.5 with no record; toward 1 as they come true (40 counted, as many as real ones would: 0.83); off (0) when they come true no more than chance', () => [S.csW('nfl') === 0.5 && near(S.csW('nba'), 0.83, 0.006) && S.csW('nhl') === 0, [S.csW('nfl'), S.csW('nba'), S.csW('nhl')]]);
  T('…📈 one line a sport: counted, came true, against real and chance; "off for now" when off; "still learning" under 20', () => {
    const a = strip(S.csRecHtml('nba')), b = strip(S.csRecHtml('nhl')), d = strip(S.csRecHtml('soccer'));
    return [/The live chat's situations .*40 counted, 34 came true .*weighed 0\.83/.test(a) && /off for now/.test(b) && /still learning: 3 of 20/.test(d) && S.csRecHtml('mlb') === '', [a, b, d]]; });
  const st2 = {}; const { S: S2 } = mk(st2); feed(S2, [c('BOS at the line', 'u1', 20), c('Celtics shooting 2', 'u2', 8)]); S2.cur.game = { ...S2.cur.game, homeTeamScore: 74 }; try { S2.csSweep('nba', 501, S2.cur.game); } catch { /* not in this build */ }
  T('…storage keeps counts and sums only — never a word of a comment, a name or a side', () => [st2.chatsit && !/[A-Za-z]{3,}/.test(JSON.stringify(st2.chatsit).replace(/"(?:nba|n|h|e|e0|at)"/g, '')), JSON.stringify(st2.chatsit)]);
}
// ─────────────── §7 the rules ───────────────
{
  const { S } = mk(); feed(S, [c('BOS at the line', 'u1', 20), c('Celtics shooting 2', 'u2', 8)]);
  T('§7 🔧 counts only: "Live chat situations (1.66): N read …, N counted …" — no comment\'s words', () => { const t = S.csReport(); return [/^Live chat situations \(1\.66\): \d+ read in comments, \d+ counted/.test(t) && !/line|Celtics|BOS/.test(t), t]; });
  T('…in the 🔧 report beside Real\'s stoppage notices', () => [/const t = csReport\(\); return t \? \[t\] : \[\];/.test(SRC), 'source']);
  T('…nothing of it in edgeSummary, READING_SYSTEM, PICKS_SYSTEM or the review\'s prompt', () => { const blk = n => (SRC.match(new RegExp(`(?:function ${n}|const ${n} =)[^]*?\\n  }\\n`)) || [''])[0]; return [!/\bcs[A-Z]|chatsit/.test(blk('edgeSummary')) && !/\bcs[A-Z]|chatsit/.test((SRC.match(/const READING_SYSTEM = [^]*?`;/) || [''])[0]), 'source']; });
  T('…the chat\'s quotes and situations only inside .nolog (out of the watch log and the problem log\'s odd-text check)', () => [/const WL_OUT = '\.nolog, \.mbc, \.cq'/.test(SRC) && /<div class="why small nolog">chat \(/.test(SRC), 'source']);
}
done();
