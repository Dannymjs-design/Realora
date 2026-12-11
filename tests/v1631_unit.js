// 1.63.1 — the user: "one of the yes / no questions (game to draw) giv a 80% on no at 2-1 65' the game end in a tie". The 80% was fair
// (a draw from 2-1 with 25 minutes left is about one in five), but "Game to Draw" Yes / No and "FUL or TOT" (either side to win) were
// never followed live — the card held the reading's number and nothing settled them. They are the draw's own maths now (drawRoute).
// The fixtures are made up.   Run: node tests/v1631_unit.js   (V1631_FILE = an older copy runs it on one)
'use strict';
const { load } = require('./_script');
const FILE = process.env.V1631_FILE || undefined;
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${JSON.stringify(got)}`}`); };
let X = null; try { X = load(['trackPick', 'cur', 'fracLeftRaw', 'goalCurve', 'settings'], { settings: { minConf: 60 } }, { file: FILE }); } catch (e) { check('loads', false, String(e)); }
const F = require('./_sgp_fx')(X, 60);
const at = (fl, a, h, fin = false) => {
  const pre = F.moment(F.FX.soccer(), null), m = F.moment(F.FX.soccer(), fl), rec = { ...pre.rec, at: 1700000000000, kind: 'pre' }; F.lend(X, m);
  Object.assign(m.game, { awayTeamScore: a, homeTeamScore: h }, fin ? { status: 'closed', isClosed: true, period: 2, timeRemainingMinutes: 0, timeRemainingSeconds: 0 } : {});
  Object.assign(X.cur, { data: rec, preds: { pre: rec }, game: m.game, sport: 'soccer', key: 'soccer:7' });
  return (mk, pk, extra = {}) => { try { return X.trackPick({ market: mk, pick: pk, confidence: 80, reason: '', ...extra }, false, rec, m.game, null); } catch (e) { return { err: String(e) }; } };
};
const P = st => (st && Number.isFinite(st.p) ? Math.round(st.p * 100) : null);
{
  const T = at(25 / 90, 2, 1), dr = P(T('Match Result', 'Draw')), no = T('Game to Draw', 'No'), yes = T('Draw', 'Yes');
  check('2-1 at 65\': "Game to Draw — No" is followed live, the draw\'s chance the other way round (≈ 80%, the number the user saw)', P(no) != null && Math.abs(P(no) - (100 - dr)) <= 1 && P(no) >= 75 && P(no) <= 90, { no: P(no), draw: dr });
  check('…"Draw — Yes" is the draw\'s own chance', P(yes) === dr, { yes: P(yes), draw: dr });
  check('…"FUL or TOT" (either side to win) is "no draw"', P(T('Double Chance', 'FUL or TOT')) === P(no), P(T('Double Chance', 'FUL or TOT')));
  check('…a side "or Draw" is left as it was', P(T('Double Chance', 'FUL or Draw')) >= 90, P(T('Double Chance', 'FUL or Draw')));
}
{
  const T = at(25 / 90, 2, 2);
  check('2-2 at 65\': "Game to Draw — No" falls under half (it was frozen at the reading\'s number)', P(T('Game to Draw', 'No')) != null && P(T('Game to Draw', 'No')) < 50, P(T('Game to Draw', 'No')));
}
{
  const T = at(0, 2, 2, true), U = at(0, 2, 1, true);
  check('final 2-2: "Game to Draw — No" lost, "Yes" won', T('Game to Draw', 'No')?.done === 'lost' && T('Game to Draw', 'Yes')?.done === 'won', [T('Game to Draw', 'No'), T('Game to Draw', 'Yes')]);
  check('final 2-1: "No" won, "FUL or TOT" won', U('Game to Draw', 'No')?.done === 'won' && U('Double Chance', 'FUL or TOT')?.done === 'won', [U('Game to Draw', 'No'), U('Double Chance', 'FUL or TOT')]);
}
{
  const T = at(25 / 90, 1, 0);
  check('a 1st-half draw asked yes / no is the 1st half\'s (1-0 at the break: "No" won)', T('1st Half - Draw', 'No')?.done === 'won', T('1st Half - Draw', 'No'));
  check('never draw no bet, a handicap, a margin or a 2nd half\'s own result', ['Draw No Bet', 'Asian Handicap Draw', 'Winning Margin Draw', '2nd Half Draw'].every(mk => { const s = T(mk, 'No'); return !s || !/no draw/.test(s.txt || ''); }));
}
// ── the soccer watch (a whole game simulated minute by minute) ──────────────────────────────────────────────────────────────────────
{
  const Y = load(['trackPick', 'cur', 'fracLeftRaw'], { settings: { minConf: 60, learn: true } }, { file: FILE });
  const names = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] };
  const pre = { sport: 'soccer', label: 'FUL @ TOT', names, kind: 'pre', frac: 1, fracRaw: 1, at: 1, live: null, pred: { projected_points: { away: 1.25, home: 1.55 }, team_picks: [], player_props: [] } };
  const half = { ...pre, kind: 'half', atHalf: true, frac: 0.5, fracRaw: 0.5, at: 2, live: { away: 0, home: 0 } };
  const g = (per, m, x, a, h, pn) => ({ id: 7, sport: 'soccer', status: 'inprogress', isClosed: false, period: per, periodName: pn || (per === 1 ? '1st Half' : '2nd Half'), timeRemainingMinutes: m, timeRemainingSeconds: x, awayTeamId: 13, homeTeamId: 11, awayTeamScore: a, homeTeamScore: h });
  const tp = (game, t) => { Object.assign(Y.cur, { data: half, preds: { pre, half }, sport: 'soccer', key: 'soccer:7', game, livePeriods: null }); try { return Y.trackPick({ ...t }, false, pre, game, []); } catch (e) { return { err: String(e) }; } };
  const H1D = { market: '1st Half Result', pick: 'Draw', team: 'game', counts: 'score' };
  check('1st half\'s added time: at 45:00 a 1st-half market is not settled yet (it was "won" with added time to play)', !tp(g(1, 45, 0, 0, 0), H1D)?.done, tp(g(1, 45, 0, 0, 0), H1D));
  check('…a goal at 45\'+2 counts in it — the 1st Half Draw is no "won" at 1-0', tp(g(1, 45, 2, 1, 0), H1D)?.done !== 'won', tp(g(1, 45, 2, 1, 0), H1D));
  check('…at Real\'s break it is over, at the score then (1-0: the 1st Half Draw lost)', tp(g(1, 45, 3, 1, 0, 'Halftime'), H1D)?.done === 'lost', tp(g(1, 45, 3, 1, 0, 'Halftime'), H1D));
  const fl = (per, m, x) => +(Y.fracLeftRaw(g(per, m, x, 0, 0), 'soccer') * 90).toFixed(2);
  const L = [fl(2, 85, 0), fl(2, 88, 0), fl(2, 90, 0), fl(2, 90, 2), fl(2, 90, 4), fl(2, 90, 9)];
  check('the time left runs down through the 2nd half\'s added time — never frozen (it sat at 2.7 minutes from 87\' to the whistle)', L.every((x, i) => i === 0 || x < L[i - 1] || x === 0.25) && L[2] > 2.7 && L[5] === 0.25 && new Set(L).size >= 5, L);
  const B2 = { market: 'Goal in Both Halves', pick: 'No', team: 'game' };
  check('both halves "No" at the break, 0-0: won then (it waited out the break)', tp(g(1, 45, 3, 0, 0, 'Halftime'), B2)?.done === 'won', tp(g(1, 45, 3, 0, 0, 'Halftime'), B2));
}
{
  const Z = load(['trackPick', 'cur'], { settings: { minConf: 60, learn: true } }, { file: FILE });
  const rec = { sport: 'soccer', label: 'FUL @ TOT', names: { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] }, frac: 1, fracRaw: 1, live: null, kind: 'pre', at: 1, pred: { projected_points: { away: 1.25, home: 1.55 }, team_picks: [], player_props: [] } };
  const game = { id: 7, sport: 'soccer', status: 'inprogress', isClosed: false, period: 1, periodName: '1st Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamId: 13, homeTeamId: 11, awayTeamScore: 0, homeTeamScore: 0 };
  const box = [{ teamId: 13, player: { firstName: 'Raul', lastName: 'Jimenez', displayName: 'Raul Jimenez' }, statValues: [{ label: 'min', value: 0 }, { label: 'chance', value: 0 }] }];
  Object.assign(Z.cur, { data: rec, preds: { pre: rec }, sport: 'soccer', key: 'soccer:7', game, liveBox: box });
  const base = { player: 'Raul Jimenez', team: 'FUL', market: 'Shots', line: '2.5', pick: 'under', projection: 2.6, confidence: 52, range_low: 0, range_high: 6, alt_line: 'Under 4.5', alt_confidence: 76, alt_auto: true };
  const m = Z.trackPick({ ...base }, true, rec, game, box), a = Z.trackPick({ ...base, promoted: true }, true, rec, game, box), on = x => x && x.nums ? +(x.nums.have + x.nums.more).toFixed(2) : null;
  check('a safer line the panel made follows the main line\'s projection — one number for one player ("2.594" beside "3.314")', on(m) != null && on(m) === on(a), [on(m), on(a)]);
}
{
  const src = require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
  let W = null; try { W = load(['heldWhy', 'pjTxt', 'pjSee', 'cur'], { settings: { minConf: 60 } }, { file: FILE }); } catch { W = null; }
  let hw = ''; try { hw = W.heldWhy({ market: 'Total Goals', pick: 'Under 4.5', confidence: 63, team: 'game', counts: 'score' }); } catch (e) { hw = String(e); }
  check('a total under 85% says so — not "held back — the other side of an earlier pick" with no earlier pick', /totals bar/.test(hw), hw);
  check('high / low only beside the newest reading\'s number, and always around the number shown', /if \(!n \|\| !n\.pj\) return ''/.test(src) && /hi: Math\.max\(h0\.hi, v\), lo: Math\.min\(h0\.lo, v\)/.test(src));
  check('"1 shot on target" (it said "1 shots on target"); a row kept twice says "Kept from" once', /"1 shot on target"/.test(src) && /replace\(\/\^\(\?:Kept from the/.test(src));
  check('the Winner tile after a drawn final: the named winner is marked lost (no mark before)', /\? stateMark\(d && \(sd === 'a'\) === \(d > 0\) \? 'won' : 'lost'\) : ''/.test(src));
}

// ── the NBA / NHL / NFL games watched by an agent (all made up) ──
{ // a level game late in regulation: a whole-game line that counts overtime prices the overtime a level end brings
  let Y = null; try { Y = load(['trackPick', 'cur'], {}, { file: FILE }); } catch (e) { check('loads (US sports)', false, String(e)); }
  const run = (sport, keys, pp, rows, sc, P0n, t, per, pn, m, s) => {
    const T = [{ id: 1, key: keys[0], name: keys[0] }, { id: 2, key: keys[1], name: keys[1] }];
    const g = { id: 77, sport, status: 'inprogress', isClosed: false, period: per, periodName: pn, timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: sc, homeTeamScore: sc, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular' };
    const rec = { sport, at: Date.now() - 3600e3, names: { a: [keys[0]], h: [keys[1]] }, frac: 1, fracRaw: 1, pred: { projected_points: pp, period_points: [], winner: { team: keys[1], win_probability: 55 }, team_picks: [], player_props: [] } };
    Object.assign(Y.cur, { game: g, livePeriods: rows, liveBox: [], liveTeamBox: [], boxAt: Date.now(), key: 'k', finalBox: null, sport });
    try { return Y.trackPick({ ...t, confidence: 70, reason: 'r' }, false, rec, g, []); } catch (e) { return { err: String(e) }; }
  };
  const nhlRows = [['1st', 1, 0], ['2nd', 0, 1], ['3rd', 1, 1]].map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h }));
  const nhl = (t, m, s) => run('nhl', ['BOS', 'TOR'], { away: 2.9, home: 3.2 }, nhlRows, 2, 3, t, 3, '3rd', m, s);
  const u45 = nhl({ market: 'Total Goals', pick: 'Under 4.5', team: 'game', counts: 'score' }, 0, 5);
  check('NHL 2-2, 0:05 of the 3rd: "Total Goals Under 4.5" can\'t win — a level end goes to overtime, 5 in all (it read 99.2%, then lost)', u45 && Number.isFinite(u45.p) && u45.p < 0.05, u45 && (u45.p ?? u45.err));
  const tt = nhl({ market: 'TOR Team Total', pick: 'Under 2.5', team: 'TOR', counts: 'score' }, 0, 30);
  check('…"TOR Team Total Under 2.5" at 0:30 is near the overtime\'s coin flip (it read 99.6%)', tt && Number.isFinite(tt.p) && tt.p > 0.4 && tt.p < 0.6, tt && (tt.p ?? tt.err));
  const nbaRows = [['1st', 28, 27], ['2nd', 26, 26], ['3rd', 26, 27], ['4th', 26, 26]].map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h }));
  const nba = (t, m, s) => run('nba', ['BOS', 'DAL'], { away: 112, home: 110 }, nbaRows, 106, 4, t, 4, '4th', m, s);
  const tot = nba({ market: 'Total Points', pick: 'Under 225.5', team: 'game', counts: 'score' }, 0, 5), sp = nba({ market: 'Spread', pick: 'BOS +3.5', team: 'BOS', counts: 'score' }, 0, 5), ml = nba({ market: 'Moneyline', pick: 'BOS', team: 'BOS', counts: 'score' }, 0, 5);
  check('NBA 106-106, 0:05 left: "Under 225.5" is no longer 100% (it fell to 6.5% at "End 4th")', tot && Number.isFinite(tot.p) && tot.p < 0.6, tot && (tot.p ?? tot.err));
  check('…"BOS +3.5" is the overtime\'s price, not 100% (82% at "End 4th")', sp && Number.isFinite(sp.p) && sp.p > 0.78 && sp.p < 0.95, sp && (sp.p ?? sp.err));
  check('…the moneyline stays the coin flip it was', ml && Number.isFinite(ml.p) && Math.abs(ml.p - 0.5) < 0.03, ml && (ml.p ?? ml.err));
  check('…and the line says why', tot && /overtime if it ends level/.test(String(tot.txt)), tot && tot.txt);
}
{ // "Wait for the drop": a line the score has already settled is never named as open, nor offered as "I took"
  let D = null; try { D = load(['trackPick', 'cur', 'scalpTarget', 'settings', 'dropLines', 'dropTakeHtml'], { settings: { minConf: 60 } }, { file: FILE }); } catch (e) { check('loads (drop)', false, String(e)); }
  const T = [{ id: 1, key: 'BOS', name: 'Celtics' }, { id: 2, key: 'DAL', name: 'Mavericks' }];
  const g = { id: 77, sport: 'nba', status: 'inprogress', isClosed: false, period: 4, periodName: '4th', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 100, homeTeamScore: 95, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular' };
  const rec = { sport: 'nba', at: Date.now() - 3600e3, names: { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] }, frac: 1, fracRaw: 1, pred: { projected_points: { away: 112, home: 110 }, period_points: [], winner: { team: 'BOS', win_probability: 60 }, team_picks: [], player_props: [] } };
  const rows = [['1st', 28, 27], ['2nd', 26, 26], ['3rd', 26, 27], ['4th', 20, 15]].map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h }));
  Object.assign(D.cur, { game: g, livePeriods: rows, liveBox: [], liveTeamBox: [], boxAt: Date.now(), key: 'k', finalBox: null, sport: 'nba' });
  const t = { market: 'Total Points', pick: 'Over 222.5', team: 'game', counts: 'score', confidence: 70, reason: 'r' }, fm = { L: 190.5, over: true, c: 95, sc: '50-40', at: Date.now() - 240000 };
  let tg = null, dl = '', tk = ''; try { tg = D.scalpTarget(t, rec, 70, true, [190.5, 224.5]); dl = D.dropLines(t, rec, tg, fm, null, 85).html.replace(/<[^>]+>/g, ''); tk = D.dropTakeHtml(t, rec, 'q1', tg, fm).replace(/<[^>]+>/g, ''); } catch (e) { dl = String(e); }
  check('"First named here: Over 190.5" at 195 points says won — not "100% now … still at 85%+"', /Over 190\.5.*won/.test(dl) && !/100% now/.test(dl), dl.slice(0, 160));
  check('…and there is no "☆ I took Over 190.5"', !!tk && !/Over 190\.5/.test(tk), tk);
}
{ // the NHL's power-play goals, from Real's pp% × power plays
  let Q = null; try { Q = load(['trackPick', 'cur'], {}, { file: FILE }); } catch (e) { check('loads (ppg)', false, String(e)); }
  const T = [{ id: 1, key: 'BOS', name: 'Bruins' }, { id: 2, key: 'TOR', name: 'Maple Leafs' }];
  const g = { id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular' };
  const rec = { sport: 'nhl', at: Date.now() - 3600e3, names: { a: ['BOS', 'Bruins'], h: ['TOR', 'Maple Leafs'] }, frac: 1, fracRaw: 1, pred: { projected_points: { away: 2.9, home: 3.2 }, period_points: [], winner: { team: 'TOR', win_probability: 55 }, team_picks: [], player_props: [] } };
  const tb = [{ teamId: 1, statValues: [{ label: 'sog', value: '14' }, { label: 'pp%', value: '0' }, { label: 'ppo', value: '2' }] }, { teamId: 2, statValues: [{ label: 'sog', value: '17' }, { label: 'pp%', value: '50' }, { label: 'ppo', value: '2' }] }];
  Object.assign(Q.cur, { game: g, livePeriods: [], liveBox: [], liveTeamBox: tb, boxAt: Date.now(), key: 'k', finalBox: null, sport: 'nhl' });
  const tr = x => { try { return Q.trackPick({ ...x, confidence: 70, reason: 'r' }, false, rec, g, []); } catch (e) { return { err: String(e) }; } };
  const a = tr({ market: 'TOR Power Play Goals', pick: 'Over 0.5', team: 'TOR', counts: 'other' }), b = tr({ market: 'BOS Power Play Goals', pick: 'Over 0.5', team: 'BOS', counts: 'score' }), c = tr({ market: 'Total Power Play Goals', pick: 'Under 2.5', team: 'game', counts: 'other' });
  check('"TOR Power Play Goals Over 0.5" — one of two power plays scored: won by the power-play count, not the score', a && a.done === 'won' && /power play goal/.test(String(a.txt)), a && a.txt);
  check('…BOS with none (said to count the score) is still open — it read "won, 1 so far" off BOS\'s goal', b && !b.done && Number.isFinite(b.p), b && (b.txt || b.err));
  check('…"Total Power Play Goals Under 2.5" is followed (it was never)', c && Number.isFinite(c.p) && !c.done, c && (c.txt || c.err));
}
{ // the rest, read from the source
  const src = require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
  check('the Live board keeps the range\'s memory by Real\'s last read (its moment ahead of it) — the cards never "put the clock back" and widen it', /nums: \{ \.\.\.x\.nums, ahead: run \}/.test(src) && /\+n\.secs \+ \(\+n0\.ahead \|\| 0\)/.test(src));
  check('the high / low beside a ticking number is redrawn with it (tickLive → pjFmt)', /kid\.pj\.dataset, t = pjFmt\(/.test(src));
  check('an open line is never shown at 100% / 0%', /LIVE_P_MAX = 0\.994/.test(src) && /st\.p > LIVE_P_MAX/.test(src));
  check('the Winner tile\'s coin flip is marked at the final', /W && W\.kind === 'flip' \? tileHtml\('Winner', `\$\{\(\(\) => \{ const g = cur\.game; if \(!g \|\| !playedOut\(g\)\)/.test(src));
  check('the Total tile, level in the NHL\'s overtime: what the tracker says, never a bare "4 so far · projected 4.1"', /if \(st && st\.done && st\.txt\) return `<div class="gtot">/.test(src));
  let S = null; try { S = load(['scalpCallHtml'], {}, { file: FILE }); } catch { S = null; }
  let h = ''; try { h = S.scalpCallHtml([{ mk: 'BOS Rebounds', pk: 'Over 18.5', pct: 70, to: 'Over 17.5' }, { mk: 'DAL Rebounds', pk: 'Over 18.5', pct: 72, to: 'Over 17.5' }]).replace(/<[^>]+>/g, ''); } catch (e) { h = String(e); }
  check('the "Wait for the drop" strip names each line\'s market — two "Over 18.5" were two markets', /BOS Rebounds Over 18\.5/.test(h) && /DAL Rebounds Over 18\.5/.test(h), h.slice(0, 160));
}

// ── the review's findings ──
{
  let Y = null; try { Y = load(['trackPick', 'cur', 'fracLeftRaw'], {}, { file: FILE }); } catch (e) { check('loads (review)', false, String(e)); }
  const us = (sport, keys, pp, rows, a, h, per, pn, m, s2) => (t) => {
    const T = [{ id: 1, key: keys[0], name: keys[0] }, { id: 2, key: keys[1], name: keys[1] }];
    const g = { id: 77, sport, status: 'inprogress', isClosed: false, period: per, periodName: pn, timeRemainingMinutes: m, timeRemainingSeconds: s2, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular' };
    const rec = { sport, at: Date.now() - 3600e3, names: { a: [keys[0]], h: [keys[1]] }, frac: 1, fracRaw: 1, pred: { projected_points: pp, period_points: [], winner: { team: keys[1], win_probability: 55 }, team_picks: [], player_props: [] } };
    Object.assign(Y.cur, { game: g, livePeriods: rows.map(([label, x, y], i) => ({ label, sequence: i + 1, awayTeamScore: x, homeTeamScore: y })), liveBox: [], liveTeamBox: [], boxAt: Date.now(), key: 'k', finalBox: null, sport });
    try { return Y.trackPick({ ...t, counts: 'score', confidence: 70, reason: 'r' }, false, rec, g, []); } catch (e) { return { err: String(e) }; }
  };
  const nhl = us('nhl', ['BOS', 'TOR'], { away: 2.9, home: 3.2 }, [['1st', 1, 0], ['2nd', 0, 1], ['3rd', 1, 1]], 2, 2, 3, '3rd', 0, 5);
  const o4 = nhl({ market: 'Total Goals', pick: 'Over 4', team: 'game' }), t2 = nhl({ market: 'TOR Team Total', pick: 'Over 2', team: 'TOR' });
  check('review: a whole-number line at a level end — NHL 2-2, 0:05: "Over 4" is all but certain (it read 50%), "TOR Team Total Over 2" about three in four (25%)', o4 && o4.p > 0.95 && t2 && t2.p > 0.6 && t2.p < 0.9, [o4 && o4.p, t2 && t2.p]);
  const nba = us('nba', ['BOS', 'DAL'], { away: 112, home: 110 }, [['1st', 28, 27], ['2nd', 26, 26], ['3rd', 26, 27], ['4th', 20, 10]], 100, 90, 4, '4th', 10, 0);
  const u = nba({ market: 'Total Points', pick: 'Under 225.5', team: 'game' }), sp = nba({ market: 'Spread', pick: 'BOS -4.5', team: 'BOS' });
  check('review: NBA 100-90 with 10:00 left — the overtime moves these lines by a hair: no xo, so the drift trigger still watches them', u && !u.xo && sp && !sp.xo && !/overtime if/.test(String(u.txt)), [u && u.xo, sp && sp.xo]);
  const sg = (per, m, a, h, pn, fin) => ({ id: 7, sport: 'soccer', status: fin ? 'closed' : 'inprogress', isClosed: !!fin, period: per, periodName: pn, timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamId: 13, homeTeamId: 11, awayTeamScore: a, homeTeamScore: h });
  const pre = { sport: 'soccer', label: 'FUL @ TOT', names: { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] }, kind: 'pre', frac: 1, fracRaw: 1, at: 1, live: null, pred: { projected_points: { away: 1.25, home: 1.55 }, team_picks: [], player_props: [] } };
  const st = (g, mk, pk) => { Object.assign(Y.cur, { data: pre, preds: { pre }, sport: 'soccer', key: 'soccer:7', game: g, livePeriods: null }); try { return Y.trackPick({ market: mk, pick: pk, confidence: 80, reason: '' }, false, pre, g, []); } catch (e) { return { err: String(e) }; } };
  const g30 = sg(1, 30, 1, 0, '1st Half'), ht = st(g30, 'Half Time Draw', 'No');
  check('review: "Half Time Draw — No" is the 1st half\'s (it was priced and settled as the match\'s)', ht && /^1st half/.test(String(ht.txt)), ht && ht.txt);
  const f00 = sg(2, 90, 0, 0, 'Final', true), combos = ['Score Draw', 'Draw & Both Teams To Score', 'Draw and Under', 'Highest Scoring Half - Tie'].map(mk => [mk, st(mk === 'Highest Scoring Half - Tie' || mk === 'Draw and Under' ? g30 : f00, mk, 'Yes')]);
  check('review: a combination or a score draw is never the plain draw ("Score Draw — Yes" won at 0-0)', combos.every(([, r]) => !r || !/^finished|apart with|level with/.test(String(r.txt || ''))), combos.map(([m, r]) => [m, r && (r.done || r.txt)]));
  const hb = sg(1, 22, 0, 0, 'Hydration Break'), flb = +(Y.fracLeftRaw(hb, 'soccer') * 90).toFixed(1), h1 = st(hb, '1st Half Result', 'Draw');
  check('review: a drinks break at 22\' is no half-time — 68 minutes left, the 1st half open (it settled "won 0-0")', flb === 68 && h1 && !h1.done, [flb, h1 && (h1.done || h1.txt)]);
  const src = require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
  check('review: the Winner tile marks a level final lost only in soccer (UFC and the rest: no score, no mark)', /sd && \(d \|\| \(cur\.sport \|\| r\.sport\) === 'soccer'\) \? stateMark/.test(src));
}

console.log(`\n${n} checks, ${bad} wrong`);
process.exitCode = bad ? 1 : 0;
