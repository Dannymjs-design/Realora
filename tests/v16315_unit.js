// 1.63.15 — the watch log of Dec 13 2026 (v1.63.13: BOS @ CAR, NHL; BOS @ BKN, NBA; NO @ CAR, NFL):
//   §1 back on the tab at 19:53 of the 3rd, the team box still the one read at 9:40 of the 2nd: "Total Shots On Goal Under 53.5" 99%
//      and "BOS SOG Under 20.5" 95% — 25 shots priced with 20 minutes to come, when 10 minutes of shots were missing (the next box: 33).
//      A count from a box older than BOX_OLD is priced from the box's own moment and says so (boxThen, cur.boxMom).
//   §2 the period rows of that box: "3rd Period CAR Team Total · 1 so far" — the 2nd-period goal since the rows were read credited to the
//      3rd. Rows read in an earlier part, the score on since, say nothing of the part now (rowsBehind) until the next box.
//   §3 Real's "Foul on E. Dëmin" read "Foul on E. D" (STOP_FOUL_ON: a name's letters are any language's).
//   §4 the watch log named a game "away @ home" when its one view was "Waiting for the game…" (wlSee's label).
//   §5 BOS @ BKN: "on track for 97.1 · high 104.7 · low 97.1 · avg 101.4 · likely 92–113" — the log kept the re-draw's text, before the
//      ticker's first frame (its number at the clock shown, its range at Real's read a minute behind): the log's look is taken in the frame
//      after the ticker's. And the high / low record mixed the two clocks: a card's look at Real's read is taken at the clock shown (pjSee).
//   §6 the review of 1.63.15: rows complete when the box was read kept (per part asked), the gap at the end of a part, soccer's extra time;
//      the range never widened when an old box's moment prices a line; a count the card holds kept as held in the high / low record; the
//      time windows at the clock now; a reading newer than the box still priced; a combo's demon leg kept at the box's moment.
//   §7 the second review: a baseball box read during an inning (no clock: "0") or a soccer box read in a drinks break is no end of the part;
//      a watched line priced at the box's moment as its card is; a reading's own rows lent while another game is on screen judged by its game.
//   node tests/v16315_unit.js   (FILE=path to run the checks against another build)
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.FILE || null, opt = FILE ? { file: FILE } : {};

// ============ the watch log of Dec 13 (BOS @ CAR, BOS @ BKN, NO @ CAR) ============
{
  // back on the tab at 19:53 of the 3rd, the box still the one read at 9:40 of the 2nd (36 minutes before)
  let Q = null; try { Q = load(['trackPick', 'cur', 'boardSig', 'BOX_OLD'], {}, opt); } catch (e) { check('loads (stale box)', false, String(e)); }
  const T = [{ id: 1, key: 'BOS', name: 'Bruins' }, { id: 2, key: 'CAR', name: 'Hurricanes' }];
  const g0 = { id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 9, timeRemainingSeconds: 40, awayTeamScore: 1, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular' };
  const gNow = { ...g0, period: 3, periodName: '3rd', timeRemainingMinutes: 19, timeRemainingSeconds: 53, homeTeamScore: 3 };
  const rec = { sport: 'nhl', live: { away: 1, home: 2, period: '2nd', pnum: 2, clock: '9:40' }, at: Date.now() - 37 * 60e3, names: { a: ['BOS', 'Bruins', 'Boston'], h: ['CAR', 'Hurricanes', 'Carolina'] }, frac: 0.494, fracRaw: 0.494, label: 'BOS @ CAR', pred: { projected_points: { away: 2.4, home: 3.8 }, period_points: [{ period: 'P3', away: 1.0, home: 1.2 }], team_stats: [{ stat: 'Shots on Goal', team: 'BOS', value: 19 }, { stat: 'Shots on Goal', team: 'CAR', value: 34.5 }], winner: { team: 'CAR', win_probability: 79 }, team_picks: [], player_props: [] } };
  const tb = [{ teamId: 1, statValues: [{ label: 'sog', value: '8' }, { label: 'pp%', value: '0' }, { label: 'ppo', value: '1' }] }, { teamId: 2, statValues: [{ label: 'sog', value: '17' }, { label: 'pp%', value: '50' }, { label: 'ppo', value: '2' }] }];
  const per = [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 1 }, { label: '3rd', sequence: 3, awayTeamScore: null, homeTeamScore: null }];
  const lend = (age, game, periods = per) => { const at = Date.now() - age; Object.assign(Q.cur, { key: 'nhl:77', sport: 'nhl', game, livePeriods: periods, liveBox: [], liveTeamBox: tb, boxAt: at, boxMom: { at, key: 'nhl:77', where: Q.boardSig(g0), rows: { per: periods, where: Q.boardSig(g0) } }, finalBox: null }); };
  const tr = (x, game) => { try { return Q.trackPick({ confidence: 80, reason: 'r', ...x }, false, rec, game, Q.cur.liveBox); } catch (e) { return { err: String(e) }; } };
  const sog = { market: 'Total Shots On Goal (both sides)', pick: 'Under 53.5', team: 'game', counts: 'shots on goal' };
  if (Q) {
    lend(36 * 60e3, gNow); const old = tr(sog, gNow);
    lend(30e3, g0); const atRead = tr(sog, g0);
    check('a team number from a box 36 minutes old, the game 10 minutes on: priced as at the box\'s moment (25 shots with 29:40 to come — as when it was read), never 25 with 20 minutes to come (it read 99%)', old && atRead && Math.abs(old.p - atRead.p) < 0.02 && old.p < 0.8, [old && old.p, atRead && atRead.p, old && (old.txt || old.err)]);
    check('…and it says so ("as Real\'s box had it 36 min ago"), its clock not ticking on the card', old && /as Real's box had it 36 min ago/.test(String(old.txt)) && old.nums && old.nums.ticks === false && /36 min ago/.test(String(old.nums.note)), old && [old.txt, old.nums && old.nums.note]);
    lend(60e3, gNow); const fresh = tr(sog, gNow);
    check('…a box a minute old (the panel reads it every minute): priced at the clock now, as before', fresh && !fresh.boxThen && fresh.p > old.p, [fresh && fresh.p, fresh && fresh.txt]);
    lend(36 * 60e3, gNow); const score = tr({ market: 'Total Goals', pick: 'Under 9.5', team: 'game', counts: 'score' }, gNow);
    check('…the score\'s lines (Real\'s score, pushed as it changes) are never held back', score && !score.boxThen && !/box had it/.test(String(score.txt)), score && score.txt);
    // the period rows of the 2nd, read at 9:40 of it: CAR's goal after it is not the 3rd's
    lend(36 * 60e3, gNow); const p3 = tr({ market: '3rd Period CAR Team Total', pick: 'Under 3.5', team: 'CAR', counts: 'score' }, gNow);
    check('rows read at 9:40 of the 2nd, the score 1-3 now: CAR\'s 3rd-period goals are not "1 so far" (the goal since may be the 2nd\'s) — nothing until the next box', !p3 || !/1 so far/.test(String(p3.txt)), p3 && p3.txt);
    const per3 = [per[0], { ...per[1], homeTeamScore: 2 }, { label: '3rd', sequence: 3, awayTeamScore: 0, homeTeamScore: 0 }];
    lend(10e3, gNow, per3); const p3b = tr({ market: '3rd Period CAR Team Total', pick: 'Under 3.5', team: 'CAR', counts: 'score' }, gNow);
    check('…the next box (the 3rd\'s row in it, the 2nd 0-2): CAR 0 so far in the 3rd, followed', p3b && /0 so far/.test(String(p3b.txt)) && Number.isFinite(p3b.p), p3b && (p3b.txt || p3b.err));
    const per2 = [per[0], per[1], { label: '3rd', sequence: 3, awayTeamScore: null, homeTeamScore: null }];
    lend(10e3, { ...gNow, homeTeamScore: 2 }, per2); const p3c = tr({ market: '3rd Period CAR Team Total', pick: 'Under 3.5', team: 'CAR', counts: 'score' }, { ...gNow, homeTeamScore: 2 });
    check('…rows from the 2nd that hold every goal (1-2, no goal since): the 3rd starts at 1-2, followed', p3c && /0 so far/.test(String(p3c.txt)), p3c && (p3c.txt || p3c.err));
  }
}
{
  // Real's notice "Foul on E. Dëmin" read "Foul on E. D"
  let S = null; try { S = load(['stopOf'], {}, opt); } catch (e) { check('loads (stopOf)', false, String(e)); }
  const lab = t => { try { return S.stopOf(t, 'nba')?.label; } catch (e) { return String(e); } };
  const got = ['Foul on E. Dëmin', 'Foul on Nikola Jokić Free throws', 'Shooting foul on Jonas Valančiūnas', 'Foul on Ömer Yurtseven', 'Foul on E. Dëmin'].map(lab);
  check('a foul notice names the player in any language\'s letters: E. Dëmin, Nikola Jokić (not "Joki"), Jonas Valančiūnas, Ömer Yurtseven (not a bare "Foul"), an accent sent apart', got[0] === 'Foul on E. Dëmin' && got[1] === 'Foul on Nikola Jokić' && got[2] === 'Foul on Jonas Valančiūnas' && got[3] === 'Foul on Ömer Yurtseven' && got[4] === 'Foul on E. Dëmin', got);
  const keep = ['Foul on Tatum. Brown to the line', 'Foul on Luka Doncic Free throws', 'Foul on Shai Gilgeous-Alexander', 'Foul on Freddie Gillespie'].map(lab);
  check('…as before for the rest: "Tatum" (a full stop ends it), "Luka Doncic" (before "Free throws"), a hyphen, "Freddie" (not the word "Free")', keep.join('|') === 'Foul on Tatum|Foul on Luka Doncic|Foul on Shai Gilgeous-Alexander|Foul on Freddie Gillespie', keep);
}
{
  // the watch log's game named "away @ home" when its one view was "Waiting for the game…"
  const store = {};
  let W = null; try { W = load(['wlSee', 'wlIx', 'cur', 'settings', 'view'], { settings: { watchLog: true } }, { ...opt, store }); } catch (e) { check('loads (watch log)', false, String(e)); }
  if (W) {
    Object.assign(W.cur, { key: 'nfl:19650', game: null, preds: {} }); W.view.open = true; W.view.tab = 'team';
    W.wlSee('Waiting for the game… and more words to be long enough', 1e12);
    const lab1 = W.wlIx()['nfl:19650']?.lab;
    Object.assign(W.cur, { game: { id: 19650, status: 'inprogress', awayTeam: { key: 'NO' }, homeTeam: { key: 'CAR' }, awayTeamScore: 3, homeTeamScore: 7, period: 2, periodName: '2nd' } });
    W.wlSee('LIVE · NO 3-7 CAR · 2nd quarter, the panel drawn', 1e12 + 200000);
    const lab2 = W.wlIx()['nfl:19650']?.lab;
    check('the watch log names a game whose sides aren\'t read yet as such ("nfl game · its sides not read yet"), never "away @ home" — and by its sides once a view knows them', lab1 && !/away @ home/.test(lab1) && /sides not read yet/.test(lab1) && lab2 === 'NO @ CAR', [lab1, lab2]);
  }
}

{
  // §5a the high / low record: a card's look priced at Real's read (8:24 left of the 2nd) while the panel's clock shows 7:24
  const src = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('let lbShown = null, ', 'let lbShown = null; globalThis.__lbShown = v => { lbShown = v; }; let ');
  let P = null; try { P = load(['pjSee', 'pjLoad', 'cur'], {}, { src }); } catch (e) { check('loads (pjSee)', false, String(e)); }
  if (P) {
    const T = [{ id: 1, key: 'BOS', name: 'Celtics' }, { id: 2, key: 'BKN', name: 'Nets' }];
    Object.assign(P.cur, { key: 'nba:5', sport: 'nba', game: { id: 5, sport: 'nba', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 24, awayTeamScore: 30, homeTeamScore: 34, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1] } });
    const n = (wk, x = {}) => ({ wk, kind: 'total', have: 64, more: 38.5, secs: 504, ticks: true, ...x });
    const rec = wk => { const g = P.pjLoad()['nba:5']; return g && g.k ? g.k[wk] : null; };
    globalThis.__lbShown({ secs: 444, period: 2, key: 'nba:5', at: Date.now() }); P.pjSee(n('nba:5|w|T|h1tot'), 1e12); // (1.70.1 (w1) re-review: the clock shown as tickLive keeps it — this frame's, of this game)
    const a = rec('nba:5|w|T|h1tot'), want = 64 + 38.5 * 444 / 504;
    check('a card\'s look priced at Real\'s read (102.5 at 8:24) while the panel shows 7:24 is kept where the ticker shows it (~97.9) — never a high no screen showed', !!a && Math.abs(a[0] - want) < 0.05 && Math.abs(a[1] - want) < 0.05, a);
    globalThis.__lbShown(null); P.pjSee(n('nba:5|w|T|h1b'), 1e12);
    const b = rec('nba:5|w|T|h1b');
    check('…with no clock run past Real\'s read, as before (102.5)', !!b && Math.abs(b[0] - 102.5) < 1e-9, b);
    globalThis.__lbShown(null);
  }
}
{
  // §5b the watch log's look taken in the frame after the ticker's, not in the re-draw
  const src = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')
    .replace('let host = null, root = null, ui = null;', 'let host = null, root = null, ui = null; globalThis.__ui = v => { ui = v; };')
    .replace('let tickRaf = 0, ', 'let tickRaf = 0; globalThis.__tick = v => { tickRaf = v; }; let ');
  const q = [], rafWas = globalThis.requestAnimationFrame; globalThis.requestAnimationFrame = cb => q.push(cb);
  let R = null; try { R = load(['render', 'wlIx', 'cur', 'view', 'settings'], { settings: { watchLog: true } }, { src }); } catch (e) { check('loads (render)', false, String(e)); }
  if (R) {
    const body = { textContent: '', querySelectorAll: () => [], querySelector: () => null, cloneNode() { return { textContent: body.textContent, querySelectorAll: () => [] }; } };
    globalThis.__ui({ body }); globalThis.__tick(7);
    Object.assign(R.cur, { key: 'nba:5', sport: 'nba', game: null, preds: {} }); Object.assign(R.view, { open: true, tab: 'team' });
    body.textContent = 'Team picks · 1st Half Total Under 107.5 · has 64, needs 44+ more · on track for 97.0 · likely 93–111'; // (the re-draw's own: its range at Real's read)
    try { R.render(); } catch { /* the stand-in page has no panel to draw */ }
    body.textContent = 'Team picks · 1st Half Total Under 107.5 · has 64, needs 44+ more · on track for 97.0 · likely 88–106'; // (the ticker's frame: both at the clock shown)
    for (let i = 0; i < q.length && i < 50; i++) { try { q[i](); } catch { /* a frame of the stand-in page */ } }
    const kept = Object.keys(R.store).filter(k => /^wl:nba:5:/.test(k)).map(k => JSON.stringify(R.store[k])).join(' ');
    check('the watch log keeps the text the ticker\'s frame left on screen ("likely 88–106" round "on track for 97.0"), never the re-draw\'s own (its range at Real\'s read, "93–111")', /88–106/.test(kept) && !/93–111/.test(kept), kept.slice(0, 300));
  }
  globalThis.requestAnimationFrame = rafWas;
}
{
  // ============ §6 the review of 1.63.15 ============
  let Q = null; try { Q = load(['trackPick', 'cur', 'boardSig', 'liveOf', 'bandHtml', 'winRest', 'sgpLegNow', 'gameAtLeft'], {}, opt); } catch (e) { check('loads (review)', false, String(e)); }
  const T = [{ id: 1, key: 'BOS', name: 'Bruins' }, { id: 2, key: 'CAR', name: 'Hurricanes' }];
  const g0 = { id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 9, timeRemainingSeconds: 40, awayTeamScore: 1, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular' };
  const per = [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 1 }, { label: '3rd', sequence: 3, awayTeamScore: null, homeTeamScore: null }];
  const rec = { sport: 'nhl', at: Date.now() - 90 * 60e3, names: { a: ['BOS', 'Bruins', 'Boston'], h: ['CAR', 'Hurricanes', 'Carolina'] }, frac: 1, fracRaw: 1, label: 'BOS @ CAR', pred: { projected_points: { away: 2.4, home: 3.8 }, period_points: [{ period: 'P2', away: 0.8, home: 1.2 }, { period: 'P3', away: 1.0, home: 1.2 }], team_stats: [], winner: { team: 'CAR', win_probability: 79 }, team_picks: [], player_props: [] } };
  const tb = [{ teamId: 1, statValues: [{ label: 'sog', value: '8' }] }, { teamId: 2, statValues: [{ label: 'sog', value: '17' }] }];
  const put = (key, game, periods, age, where, x = {}) => { const at = Date.now() - age; Object.assign(Q.cur, { key, sport: key.split(':')[0], game, livePeriods: periods, liveBox: [], liveTeamBox: tb, liveInjuries: null, boxAt: at, boxMom: where ? { at, key, where, rows: { per: periods, where } } : null, finalBox: null, preds: { pre: rec }, data: rec, ...x }); };
  const tr = (t, r, game) => { try { return Q.trackPick({ confidence: 70, reason: 'r', team: 'game', counts: 'score', ...t }, false, r, game, Q.cur.liveBox); } catch (e) { return { err: String(e) }; } };
  const txt = r => (r ? `${r.done || ''} ${r.txt || r.err || ''}`.trim() : null);
  if (Q) {
    // a) the BOS @ CAR box (read at 9:40 of the 2nd), now in the 3rd: the 1st period's row was complete — its line settled as before
    const gNow = { ...g0, period: 3, periodName: '3rd', timeRemainingMinutes: 19, timeRemainingSeconds: 53, homeTeamScore: 3 };
    put('nhl:77', gNow, per, 36 * 60e3, Q.boardSig(g0));
    const p1 = tr({ market: '1st Period Total Goals', pick: 'Under 2.5' }, rec, gNow);
    check('review a: rows read at 9:40 of the 2nd keep the 1st period (its row complete then): "1st Period Total Goals Under 2.5" settled on its 2 goals, never left blank', !!p1 && /won/.test(txt(p1)), txt(p1));
    // b) NBA: the box read at halftime (Q1, Q2 complete, Q3 empty), now 10:30 of the 3rd, 9 points since
    const N = [{ id: 1, key: 'BOS', name: 'Celtics' }, { id: 2, key: 'BKN', name: 'Nets' }];
    const nh = { id: 5, sport: 'nba', status: 'inprogress', isClosed: false, period: 2, periodName: 'Halftime', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 55, homeTeamScore: 54, awayTeamId: 1, homeTeamId: 2, awayTeam: N[0], homeTeam: N[1] };
    const nNow = { ...nh, period: 3, periodName: '3rd', timeRemainingMinutes: 10, timeRemainingSeconds: 30, awayTeamScore: 59, homeTeamScore: 59 };
    const nper = [{ label: '1st', sequence: 1, awayTeamScore: 27, homeTeamScore: 28 }, { label: '2nd', sequence: 2, awayTeamScore: 28, homeTeamScore: 26 }, { label: '3rd', sequence: 3, awayTeamScore: null, homeTeamScore: null }, { label: '4th', sequence: 4, awayTeamScore: null, homeTeamScore: null }];
    const nrec = { sport: 'nba', at: Date.now() - 60 * 60e3, names: { a: ['BOS', 'Celtics'], h: ['BKN', 'Nets'] }, frac: 1, fracRaw: 1, label: 'BOS @ BKN', pred: { projected_points: { away: 112, home: 115 }, period_points: [{ period: 'Q3', away: 28, home: 29 }], winner: { team: 'BKN', win_probability: 60 }, team_picks: [], player_props: [] } };
    put('nba:5', nNow, nper, 40e3, Q.boardSig(nh), { preds: { pre: nrec }, data: nrec });
    const q3 = tr({ market: '3rd Quarter Total Points', pick: 'Over 50.5' }, nrec, nNow), h1 = tr({ market: '1st Half Total Points', pick: 'Over 105.5' }, nrec, nNow);
    check('review b: the box read at halftime, 9 points since: the 3rd quarter "9 so far" and the 1st half Over 105.5 won — the rows of the parts over when it was read are final', /9 so far/.test(txt(q3) || '') && /won/.test(txt(h1) || ''), [txt(q3), txt(h1)]);
    // c) the gap: at the end of the 2nd, rows read at 9:40 of it and a goal since — the 2nd's line is never "won, finished on 1"
    const gEnd = { ...g0, periodName: 'End 2nd', timeRemainingMinutes: 0, timeRemainingSeconds: 0, homeTeamScore: 3 };
    put('nhl:77', gEnd, per, 10 * 60e3, Q.boardSig(g0));
    const p2 = tr({ market: '2nd Period Total Goals', pick: 'Under 1.5' }, rec, gEnd);
    check('review c: at the end of the 2nd, its rows read at 9:40 of it and CAR\'s goal since: "2nd Period Total Goals Under 1.5" is never "won, finished on 1" (the 2nd had 2) — it waits for the next box', !p2 || !/won|finished on 1/.test(txt(p2)), txt(p2));
    // d) soccer extra time: rows of the two halves, the box read in extra time, a goal in it — the 90 minutes settled
    const S = [{ id: 1, key: 'ARS', name: 'Arsenal' }, { id: 2, key: 'CHE', name: 'Chelsea' }];
    const sg = { id: 9, sport: 'soccer', status: 'inprogress', isClosed: false, period: 3, periodName: '1st Extra Time', timeRemainingMinutes: 98, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2, awayTeam: S[0], homeTeam: S[1] };
    const srec = { sport: 'soccer', at: Date.now() - 3 * 3600e3, names: { a: ['ARS', 'Arsenal'], h: ['CHE', 'Chelsea'] }, frac: 1, fracRaw: 1, label: 'ARS @ CHE', pred: { projected_points: { away: 1.4, home: 1.2 }, winner: { team: 'ARS', win_probability: 45 }, team_picks: [], player_props: [] } };
    put('soccer:9', sg, [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 0 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 1 }], 20e3, Q.boardSig({ ...sg, timeRemainingMinutes: 96, awayTeamScore: 1 }), { preds: { pre: srec }, data: srec });
    const su = tr({ market: 'Total Goals', pick: 'Under 2.5' }, srec, sg), sd = tr({ market: 'Match Result', pick: 'Draw' }, srec, sg);
    check('review d: soccer in extra time (rows of the two halves only, the box read in extra time, a goal in it): the 90 minutes\' Under 2.5 and the draw settled won', /won/.test(txt(su) || '') && /won/.test(txt(sd) || ''), [txt(su), txt(sd)]);
    // e) the range when an old box's moment comes to price a line: never wider than it was shown
    const sog = { market: 'Total Shots On Goal (both sides)', pick: 'Under 53.5', team: 'game', counts: 'shots on goal', confidence: 80, reason: 'r', projection: 50 };
    const at = (m, s) => ({ ...g0, timeRemainingMinutes: m, timeRemainingSeconds: s });
    const band = (age, game) => { put('nhl:77', game, per, age, Q.boardSig(g0), { preds: { pre: rec }, data: rec }); const st = Q.liveOf(sog, false, rec); const h = st && st.nums ? Q.bandHtml(st.nums) : ''; const m = /(\d+)–(\d+)/.exec(String(h).replace(/<[^>]+>/g, ' ')); return m ? [+m[1], +m[2], st.boxThen || 0] : null; };
    band(60e3, at(8, 40)); const b1 = band(100e3, at(8, 0)), b2 = band(130e3, at(7, 30)); // (the box read a minute, then 100 s, then 130 s before: the clock running on)
    check('review e: the range when the box passes 2 minutes and the line is priced at its moment: never wider than it was just shown (the clock is not put back)', !!b1 && !!b2 && b2[2] > 0 && b2[1] - b2[0] <= b1[1] - b1[0], [b1, b2]);
    // f) the time windows (a card in the next 10 minutes): the clock now, never the old box's moment
    const L = [{ id: 1, key: 'LEE', name: 'Leeds' }, { id: 2, key: 'LIV', name: 'Liverpool' }];
    const w0 = { id: 19, sport: 'soccer', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd Half', timeRemainingMinutes: 60, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2, awayTeam: L[0], homeTeam: L[1] };
    const wNow = { ...w0, timeRemainingMinutes: 72 };
    const wrec = { sport: 'soccer', at: Date.now() - 3 * 3600e3, names: { a: ['LEE', 'Leeds'], h: ['LIV', 'Liverpool'] }, frac: 1, fracRaw: 1, label: 'LEE @ LIV', pred: { projected_points: { away: 1.2, home: 1.6 }, team_stats: [{ stat: 'Cards', team: 'game', value: 4.5 }], winner: { team: 'LIV', win_probability: 55 }, team_picks: [], player_props: [] } };
    put('soccer:19', wNow, [], 12 * 60e3, Q.boardSig(w0), { liveTeamBox: [{ teamId: 1, statValues: [{ label: 'yellow', value: '1' }, { label: 'red', value: '0' }] }, { teamId: 2, statValues: [{ label: 'yellow', value: '2' }, { label: 'red', value: '0' }] }], preds: { pre: wrec }, data: wrec });
    let wr = null; try { wr = Q.winRest(wrec, wNow, 'soccer', 'cards'); } catch (e) { wr = { err: String(e) }; }
    check('review f: a card window\'s time left is the clock now\'s (72\': 18 minutes and the added time), never the old box\'s moment (60\': 30)', !!wr && wr.secs > 0 && wr.secs < 1500, wr);
    // g) a reading made after the box held (its own read of the box failed): still priced
    const gN = { ...g0, timeRemainingMinutes: 2, timeRemainingSeconds: 0 };
    const lrec = { ...rec, live: { away: 1, home: 2, period: '2nd', pnum: 2, clock: '4:00' }, at: Date.now() - 3 * 60e3, frac: 0.4, fracRaw: 0.4 };
    put('nhl:77', gN, per, 8 * 60e3, Q.boardSig(g0), { preds: { live: lrec }, data: lrec });
    const nr = tr({ market: 'Total Shots On Goal (both sides)', pick: 'Under 40.5', counts: 'shots on goal', projection: 36 }, lrec, gN);
    check('review g: a reading newer than the box it can be priced with keeps its live line (the clock now, as before) — never blank, never "the live tracker can\'t read"', !!nr && !nr.err && Number.isFinite(nr.p), txt(nr));
    // h) a combo's demon leg on a team number: kept at the old box's moment, never re-priced from that box at the clock shown
    const gNow2 = { ...g0, period: 2, timeRemainingMinutes: 0, timeRemainingSeconds: 30 };
    const drec = { ...rec, sgp: { dl: { d1: { t: { market: 'Total Shots On Goal (both sides)', pick: 'Under 53.5', team: 'game', counts: 'shots on goal', confidence: 80, reason: 'r', demon: { p0: 80 } }, p: false } }, leg: { d1: { c: 80 } } } };
    put('nhl:77', { ...g0, timeRemainingMinutes: 4, timeRemainingSeconds: 0 }, per, 36 * 60e3, Q.boardSig(g0), { preds: { pre: drec }, data: drec });
    let dl = null; try { dl = Q.sgpLegNow(drec, 'd1', Q.gameAtLeft(Q.cur.game, 'nhl', 200)); } catch (e) { dl = { err: String(e) }; }
    check('review h: a combo\'s demon leg on shots: priced at the old box\'s moment, as its card is — never that box\'s 25 shots with only the clock shown left', !!dl && !!dl.boxThen, dl && [dl.p, dl.txt || dl.err]);
    void gNow2;
  }
}
{
  // review: the high / low record of a count from the box, through the card's own pricing — the card holds it (heldN), so does the record
  const src = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('let lbShown = null, ', 'let lbShown = null; globalThis.__lbShown = v => { lbShown = v; }; let ');
  let P = null; try { P = load(['liveOf', 'pjLoad', 'cur', 'liveNumsHtml'], {}, { src }); } catch (e) { check('loads (pj box)', false, String(e)); }
  if (P) {
    const N = [{ id: 1, key: 'BOS', name: 'Celtics' }, { id: 2, key: 'BKN', name: 'Nets' }];
    const game = { id: 5, sport: 'nba', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 24, awayTeamScore: 30, homeTeamScore: 34, awayTeamId: 1, homeTeamId: 2, awayTeam: N[0], homeTeam: N[1] };
    const box = [{ teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum' }, statValues: [{ label: 'pts', value: '10' }, { label: 'min', value: '14' }] }, { teamId: 1, player: { firstName: 'A', lastName: 'B' }, statValues: [{ label: 'pts', value: '2' }] }, { teamId: 2, player: { firstName: 'C', lastName: 'D' }, statValues: [{ label: 'pts', value: '3' }] }];
    const prop = { player: 'Jayson Tatum', market: 'Points', pick: 'over', line: 24.5, projection: 27, confidence: 70, reason: 'r' };
    const prec = { sport: 'nba', at: Date.now() - 10 * 60e3, label: 'BOS @ BKN', names: { a: ['BOS', 'Celtics'], h: ['BKN', 'Nets'] }, frac: 1, fracRaw: 1, pred: { projected_points: { away: 110, home: 112 }, team_picks: [], player_props: [prop] } };
    Object.assign(P.cur, { key: 'nba:5', sport: 'nba', game, liveBox: box, liveTeamBox: [], livePeriods: [], boxAt: Date.now() - 30e3, preds: { pre: prec }, data: prec });
    globalThis.__lbShown({ secs: 444, period: 2, key: 'nba:5', at: Date.now() }); // (1.70.1 (w1) re-review: this frame's clock, of this game)
    let st = null; try { st = P.liveOf(prop, true, prec); } catch (e) { st = { err: String(e) }; }
    const drawn = st && st.nums ? String(P.liveNumsHtml(st.nums)).replace(/<[^>]+>/g, ' ') : '', on = /on track for\s+([\d.]+)/.exec(drawn), e = st && st.nums ? P.pjLoad()['nba:5']?.k?.[st.nums.wk] : null;
    check('review: a player\'s points from the box, the panel\'s clock a minute past Real\'s read: the high / low record takes the number the card holds (on track for, unslid) — never one no screen showed', !!on && !!e && Math.abs(e[0] - +on[1]) < 0.051, [on && on[1], e]);
    globalThis.__lbShown(null);
  }
}
{
  // ============ §7 the second review of 1.63.15 ============
  let Q = null; try { Q = load(['scoreAt', 'trackPick', 'cur', 'boardSig', 'gameAtLeft', 'watchNow', 'periodLeft'], {}, opt); } catch (e) { check('loads (second review)', false, String(e)); }
  const txt = r => (r ? `${r.done || ''} ${r.txt || r.err || ''}`.trim() : null);
  if (Q) {
    // a) MLB: the box read in the bottom of the 5th at 2-1, the home side scored 2 after it, now the top of the 6th at 2-3
    const B = [{ id: 1, key: 'BOS', name: 'Red Sox' }, { id: 2, key: 'NYY', name: 'Yankees' }];
    const gBox = { id: 9, sport: 'mlb', status: 'inprogress', isClosed: false, period: 5, periodName: 'Bot 5th', awayTeamScore: 2, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2, awayTeam: B[0], homeTeam: B[1] };
    const gNow = { ...gBox, period: 6, periodName: 'Top 6th', homeTeamScore: 3 };
    const per = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => ({ label: String(i), sequence: i, awayTeamScore: i <= 5 ? (i === 2 ? 2 : 0) : null, homeTeamScore: i <= 4 ? (i === 3 ? 1 : 0) : i === 5 ? 0 : null }));
    const at = Date.now() - 90e3, wb = Q.boardSig(gBox);
    const rec = { sport: 'mlb', at: Date.now() - 3 * 3600e3, names: { a: ['BOS', 'Red Sox'], h: ['NYY', 'Yankees'] }, frac: 1, fracRaw: 1, label: 'BOS @ NYY', pred: { projected_points: { away: 4.4, home: 4.8 }, winner: { team: 'NYY', win_probability: 55 }, team_picks: [], player_props: [] } };
    Object.assign(Q.cur, { key: 'mlb:9', sport: 'mlb', game: gNow, livePeriods: per, liveBox: [], liveTeamBox: [], boxAt: at, boxMom: { at, key: 'mlb:9', where: wb, rows: { per, where: wb } }, preds: { pre: rec }, data: rec });
    let f5 = null; try { f5 = Q.trackPick({ market: 'First 5 Innings Total Runs', pick: 'Under 4.5', team: 'game', counts: 'score', confidence: 70, reason: 'r' }, false, rec, gNow, []); } catch (e) { f5 = { err: String(e) }; }
    check('second review a: a baseball box read in the bottom of the 5th (no clock — never "0:00"), two runs since: "First 5 Innings Total Runs Under 4.5" is never "won, finished on 3" (it had 5)', !f5 || !/won|finished on 3/.test(txt(f5)), txt(f5));
    // b) soccer: the box read in a drinks break at 22' (1-0), a goal at 35' since, now 55'
    const S = [{ id: 1, key: 'ARS', name: 'Arsenal' }, { id: 2, key: 'CHE', name: 'Chelsea' }];
    const sb = { id: 3, sport: 'soccer', status: 'inprogress', isClosed: false, period: 1, periodName: 'Drinks Break', timeRemainingMinutes: 22, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: S[0], homeTeam: S[1] };
    const sn = { ...sb, period: 2, periodName: '2nd Half', timeRemainingMinutes: 55, awayTeamScore: 2 };
    const srec = { sport: 'soccer', at: Date.now() - 3 * 3600e3, names: { a: ['ARS', 'Arsenal'], h: ['CHE', 'Chelsea'] }, frac: 1, fracRaw: 1, label: 'ARS @ CHE', pred: { projected_points: { away: 1.4, home: 1.2 }, winner: { team: 'ARS', win_probability: 45 }, team_picks: [], player_props: [] } };
    const sper = [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 0 }, { label: '2nd', sequence: 2, awayTeamScore: null, homeTeamScore: null }], ws = Q.boardSig(sb);
    Object.assign(Q.cur, { key: 'soccer:3', sport: 'soccer', game: sn, livePeriods: sper, liveBox: [], liveTeamBox: [], boxAt: at, boxMom: { at, key: 'soccer:3', where: ws, rows: { per: sper, where: ws } }, preds: { pre: srec }, data: srec });
    let h1 = null; try { h1 = Q.trackPick({ market: '1st Half Total Goals', pick: 'Under 1.5', team: 'game', counts: 'score', confidence: 70, reason: 'r' }, false, srec, sn, []); } catch (e) { h1 = { err: String(e) }; }
    check('second review b: a soccer box read in a drinks break at 22\', a goal at 35\' since: "1st Half Total Goals Under 1.5" is never "won, finished on 1" (the half had 2)', !h1 || !/won|finished on 1/.test(txt(h1)), txt(h1));
    // c) a watched line (◎), priced at the clock shown: the old box's moment, as its card
    const T = [{ id: 1, key: 'BOS', name: 'Bruins' }, { id: 2, key: 'CAR', name: 'Hurricanes' }];
    const h0 = { id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 9, timeRemainingSeconds: 40, awayTeamScore: 1, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular' };
    const hNow = { ...h0, period: 3, periodName: '3rd', timeRemainingMinutes: 19, timeRemainingSeconds: 53, homeTeamScore: 3 };
    const hrec = { sport: 'nhl', at: Date.now() - 90 * 60e3, names: { a: ['BOS', 'Bruins'], h: ['CAR', 'Hurricanes'] }, frac: 1, fracRaw: 1, label: 'BOS @ CAR', pred: { projected_points: { away: 2.4, home: 3.8 }, team_stats: [], winner: { team: 'CAR', win_probability: 79 }, team_picks: [], player_props: [] } };
    const hper = [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 1 }, { label: '3rd', sequence: 3, awayTeamScore: null, homeTeamScore: null }];
    const hat = Date.now() - 36 * 60e3, wh = Q.boardSig(h0);
    Object.assign(Q.cur, { key: 'nhl:77', sport: 'nhl', game: hNow, livePeriods: hper, liveBox: [], liveTeamBox: [{ teamId: 1, statValues: [{ label: 'sog', value: '8' }] }, { teamId: 2, statValues: [{ label: 'sog', value: '17' }] }], boxAt: hat, boxMom: { at: hat, key: 'nhl:77', where: wh, rows: { per: hper, where: wh } }, finalBox: null, preds: { pre: hrec }, data: hrec });
    const row = { market: 'Total Shots On Goal (both sides)', pick: 'Under 53.5', team: 'game', counts: 'shots on goal', confidence: 80, reason: 'r' };
    const shown = Q.gameAtLeft(hNow, 'nhl', Q.periodLeft(hNow, 'nhl') - 3), w = { id: 'w1', at: hrec.at, isProp: false, row, made: Date.now(), hist: [] };
    let n1 = null, n2 = null; try { n1 = Q.watchNow(w, hrec, hNow, Q.cur.liveBox); n2 = Q.watchNow(w, hrec, shown, Q.cur.liveBox); } catch (e) { n2 = { err: String(e) }; }
    check('second review c: a watched line on an old box (36 min), priced at the clock shown 3 s on: the same as at Real\'s read — the box\'s moment, never its 25 shots over the time left now (98%)', !!n1 && !!n2 && n1.c === n2.c && n2.c < 80, [n1 && n1.c, n2 && (n2.c ?? n2.err)]);
    // d) a reading's own NHL rows lent while an NBA game is on screen (its box read at 6:00 of the 1st): judged by the NHL game they came with
    const NB = { id: 5, sport: 'nba', status: 'inprogress', isClosed: false, period: 1, periodName: '1st', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 12, homeTeamScore: 10 };
    const HN = { id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: 19, timeRemainingSeconds: 50, awayTeamScore: 3, homeTeamScore: 2 };
    const lent = [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', sequence: 2, awayTeamScore: 1, homeTeamScore: 1 }, { label: '3rd', sequence: 3, awayTeamScore: null, homeTeamScore: null }];
    const nbRows = [{ label: '1st', sequence: 1, awayTeamScore: 12, homeTeamScore: 10 }], nat = Date.now() - 20e3, wn = Q.boardSig(NB);
    Object.assign(Q.cur, { key: 'nba:5', sport: 'nba', game: NB, livePeriods: lent, boxAt: nat, boxMom: { at: nat, key: 'nba:5', where: wn, rows: { per: nbRows, where: wn } } });
    let sa = null; try { sa = Q.scoreAt(2 / 3, 'nhl', {}, HN); } catch (e) { sa = String(e); }
    check('second review d: a reading\'s own rows of another game, lent while an NBA game in its 1st is on screen: the NHL game\'s two periods read 2-2 from its rows, never judged by the NBA box\'s moment', JSON.stringify(sa) === '[2,2]', sa);
  }
}
done();
