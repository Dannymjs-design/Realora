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
  check('2-2 at 65\': "Game to Draw — No" falls to about even (it was frozen at the reading\'s 80; under half until soccer\'s own clock gave the last 25 minutes their added time and late goals: 53)', P(T('Game to Draw', 'No')) != null && P(T('Game to Draw', 'No')) <= 55, P(T('Game to Draw', 'No')));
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
  // (1.70.7 F39: the coin flip's tile is winLeadTile's — at the final "✓ LKP won — leaned LKP", the mark its lean's; it was drawn in place)
  check('the Winner tile\'s coin flip is marked at the final', /W && \(W\.kind === 'row' \|\| W\.kind === 'flip'\) \? winLeadTile\(W, r, nm, finOf\)/.test(src) && /function winLeadTile\(W, r, nm, fin\) \{[^]*?if \(g && playedOut\(g\)\) \{[^]*?stateMark\(res\)/.test(src));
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

// The real game watched (Nuggets @ Warriors, GSW 142–117): each defect the agent found, with the panel's 🔧 entries behind it
{
  let Z = null; try { Z = load(['hoopsModel', 'trackPick', 'betOf', 'playerOut', 'pjSee', 'pjTxt', 'againstProj', 'gameWindow', 'cur', 'settings'], { settings: { minConf: 60 } }, { file: FILE }); } catch (e) { check('loads (the real game)', false, String(e)); }
  if (Z) {
    const names = { a: ['DEN', 'Nuggets'], h: ['GSW', 'Warriors'] };
    const gm = (st, a, h, per, m, s = 0, pn) => ({ id: 25115, sport: 'nba', season: 2027, status: st, isClosed: st === 'final', period: per, periodName: pn || String(per), timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 20, homeTeamId: 26, awayTeam: { key: 'DEN', name: 'Nuggets' }, homeTeam: { key: 'GSW', name: 'Warriors' } });
    const rec = { sport: 'nba', label: 'DEN @ GSW', kind: 'pre', at: Date.now() - 2 * 3600e3, frac: 1, fracRaw: 1, names, pred: { projected_points: { away: 114, home: 120 }, team_picks: [], player_props: [] } };
    const tp = (t, g, box = null, prop = false, r = rec) => { Object.assign(Z.cur, { game: g, sport: 'nba', key: 'nba:25115', livePeriods: null, liveBox: box, liveTeamBox: [], liveInjuries: [] }); try { return Z.trackPick({ confidence: 70, reason: '', ...t }, prop, r, g, box); } catch (e) { return { err: String(e) }; } };
    // 1 — an earlier read's minute-by-minute position kept beside a newer clock: the model projected a 302-point game ("Claude far from the scoring model")
    const sched = () => Array.from({ length: 8 }, () => ({ s: 2027, sc: '115-113', o: 'W' }));
    const md = x => { try { return Z.hoopsModel({ game: gm('inprogress', 69, 84, 3, 6, 1), live: true, teamIds: [20, 26], flow: { sched: { 20: sched(), 26: sched() }, sums: {}, now: x == null ? null : { xNow: x } } }, 'nba')?.live?.T; } catch (e) { return String(e); } };
    check('real game: an old minute-by-minute position (30% played) beside a clock at 62% is left out — the model\'s total as the clock\'s (it read 330)', Math.abs(md(0.375) - md(null)) < 1, [md(0.375), md(null)]);
    // 2 — "DEN to Win" · No
    const no = { market: 'DEN to Win', pick: 'No', team: 'DEN', counts: 'score' };
    const fin = tp(no, gm('final', 117, 142, 4, 0)), liv = tp(no, gm('inprogress', 16, 23, 1, 4, 6)), b = Z.betOf(no, false, false, names, 'nba');
    check('real game: "DEN to Win" · No won when GSW won by 25 (it said "lost"), and is GSW\'s side live and in its bet', fin && fin.done === 'won' && liv && liv.p > 0.5 && b && b.d === 'h', [fin && fin.done, liv && liv.p, b]);
    const nk = Z.betOf({ market: 'NO to Win', pick: 'NO', team: 'NO' }, false, false, { a: ['NO', 'Pelicans'], h: names.h }, 'nba');
    check('…a pick that is a team\'s own key ("NO", New Orleans) is still that team', nk && nk.d === 'a', nk);
    // 3 — a margin, both halves, the first three quarters
    const q1 = gm('inprogress', 7, 2, 1, 10, 35), mg = tp({ market: 'DEN Win Margin 1-5', pick: 'Yes', team: 'DEN', counts: 'score' }, q1), bh = tp({ market: 'DEN to Win Both Halves', pick: 'No', team: 'DEN', counts: 'score' }, q1);
    check('real game: "DEN Win Margin 1-5" and "DEN to Win Both Halves" are never priced as DEN to win (both read 71% "up 5")', !(mg && /^up 5 with/.test(String(mg.txt))) && !(bh && /^up 5 with/.test(String(bh.txt))), [mg && mg.txt, bh && bh.txt]);
    const w3 = tp({ market: 'Winner After 3 Quarters', pick: 'DEN', team: 'DEN', counts: 'score' }, q1), l3 = tp({ market: 'DEN to Lead After 3rd Quarter', pick: 'Yes', team: 'DEN', counts: 'score' }, q1);
    check('real game: "Winner After 3 Quarters" and "to Lead After 3rd Quarter" are the first three quarters (one was the game\'s moneyline, the other never followed)', w3 && /first 3 quarters/.test(String(w3.txt)) && l3 && /first 3 quarters/.test(String(l3.txt)), [w3 && w3.txt, l3 && l3.txt]);
    const q3 = Z.gameWindow('3rd quarter total over 55.5', 'nba', rec, 1);
    check('…the 3rd quarter alone is still the 3rd quarter', q3 && q3.s0 === 0.5 && q3.s1 === 0.75, q3);
    // 4 — "Winning" holds the word "inning"
    const wn = Z.gameWindow('den winning margin 1-5 no', 'nba', rec, 1), src = require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
    check('real game: "Winning Margin" is no inning market (gameWindow said it can\'t be followed; the 🔧 log: "Live tracker skips part-game markets")', wn !== false && /const PART_GAME = \/quarter\|period\|\\binnings\?\\b\|/.test(src), wn);
    // 5 — a player Real marks out
    const row = (f, l, tid, extra = {}) => ({ playerId: l.length, teamId: tid, player: { firstName: f, lastName: l, injuryStatus: extra.inj || null }, didNotPlay: !!extra.dnp, statValues: extra.dnp ? [] : [{ label: 'min', value: '20' }, { label: 'ast', value: '4' }, { label: 'pts', value: String(extra.pts ?? 8) }] });
    const box = [row('Draymond', 'Green', 26, { dnp: 1, inj: 'Out' }), row('Stephen', 'Curry', 26), row('Nikola', 'Jokic', 20, { pts: 4 }), row('Jamal', 'Murray', 20), row('Aaron', 'Gordon', 20)];
    const out = Z.playerOut('Draymond Green', 'nba', { playerBoxScores: box, stats: { injuries: [] } }), dg = tp({ player: 'Draymond Green', market: 'Assists', line: '1.5', pick: 'over', projection: 3, range_low: 0, range_high: 7 }, gm('inprogress', 55, 61, 2, 0, 0, 'Half'), box, true);
    check('real game: Draymond Green, "Out" and not playing, is out — his props void (they were priced "has 0, needs 2 more"; 🔧 "Confidence far from the live math")', !!out && dg && dg.done === 'void', [out, dg && (dg.done || dg.txt)]);
    // 6 — a 1st-quarter prop after the quarter, its break box never read
    const jq = tp({ gen: 1, part: '1st Quarter', player: 'Nikola Jokic', team: 'DEN', market: '1st Quarter Points', line: '6.5', pick: 'under', projection: 6.1, range_low: 2.8, range_high: 9.4 }, gm('inprogress', 41, 38, 2, 7, 27), box, true);
    check('real game: a 1st-quarter Under 6.5 with 4 in his whole game so far is won in the 2nd (it was not followed, and the board held "0:10 left · 99%")', jq && jq.done === 'won', jq && (jq.done || jq.txt));
    check('…and the board keeps a last price for a moment only', /LB_LAST_MS = 90000/.test(src) && /Date\.now\(\) - last\.get\(k\)\.at < LB_LAST_MS/.test(src));
    // 7 — a margin's high / low from either side
    Z.cur.game = gm('inprogress', 41, 38, 2, 7); let t0 = Date.now() - 3600e3; const see = (who, v) => { Z.pjSee({ wk: 'nba:25115|margin|game', kind: 'margin', who, have: 0, more: v, pj: 1 }, t0); t0 += 30000; };
    [6.5, 3.0, 1.4].forEach(v => see('DEN', v)); [13.6, 11.5, 9.0, 6.2].forEach(v => see('GSW', v));
    const dt = Z.pjTxt({ wk: 'nba:25115|margin|game', kind: 'margin', who: 'DEN', have: 0, more: 5.3, pj: 1 });
    check('real game: a DEN margin row\'s low counts the looks taken from GSW\'s side (it read "low +1.4" ten minutes after DEN was on track to lose by 13.6)', /low GSW by 13\.6/.test(dt), dt); // (1.63.4: a minus written "−", as the panel writes it elsewhere; 1.69.0 (k): a margin in words as Results writes it — DEN −13.6 is "GSW by 13.6" — the user's "Yes go with the recommendation")
    // 8 — a kept prop with no projection of its newer reading
    check('real game: a prop with no projection is never "against its own projection" (🔧 "Pick against its own reading … but projects null" ×11)', Z.againstProj({ projection: null }, 'Over 18.5', true) === false && Z.againstProj({ projection: 12 }, 'Over 18.5', true) === true);
    check('…its card says "No projection", never "Projects  ·", and a kept row keeps its own number where the newer reading has none', /'No projection'/.test(src) && /Object\.assign\(row, projKept\(ctx\.proj\(row, isProp\)\)\)/.test(src));
    // the review of the real game's fixes: three new wrong settles and the No's older gaps, each checked here
    const F2 = (a, h) => gm('final', a, h, 4, 0), tx = r => (r && !r.err ? `${r.done || Math.round(r.p * 100) + '%'} ${r.txt}` : r && r.err);
    const mr = [tp({ market: 'Winning Margin', pick: 'DEN 21-25', team: 'game', counts: 'score' }, F2(128, 105)), tp({ market: 'Winning Margin', pick: 'DEN 21-25', team: 'game', counts: 'score' }, F2(140, 100))];
    check('review: "Winning Margin" · DEN 21-25 is never read as DEN −25 (lost at 23 apart, won at 40)', mr.every(r => !r || !r.done), mr.map(tx));
    const sp = tp({ market: 'Spread', pick: 'DEN+1.5', team: 'DEN', counts: 'score' }, F2(100, 101));
    check('…a handicap written against its team ("DEN+1.5") is still one', sp && sp.done === 'won', tx(sp));
    const wt = [['Winning Team and Total', 'DEN and Under 250.5'], ['Winning Team & Total', 'DEN & Over 220.5'], ['Moneyline & Total', 'DEN & Over 220.5']].map(([m, k]) => tp({ market: m, pick: k, team: 'game', counts: 'score' }, F2(110, 130)));
    check('review: a winner joined to a total is never the total alone ("DEN and Under 250.5" won with DEN beaten) — since 1.63.4 both legs: lost with DEN beaten', wt.every(r => r && r.done === 'lost'), wt.map(tx));
    const odd = ['Jon Jones to Win Inside the Distance', 'DEN to Win the Coin Toss', 'DEN to Win Opening Kickoff', 'DEN to Win Tip-Off', 'DEN to Win in Regulation'];
    const ob = odd.map(m => [Z.betOf({ market: m, pick: 'No' }, false, false, names, 'nba'), tp({ market: m, pick: 'No', team: 'DEN', counts: 'score' }, F2(117, 142))]);
    check('review: a No to a side question ("to Win the Coin Toss", "Inside the Distance", "in Regulation") is never the other side\'s moneyline, nor followed as its Yes', ob.every(([b, r]) => b === null && (!r || !r.done)), ob.map(([b, r]) => [b, tx(r)]));
    const ot = tp({ market: 'DEN to Win (incl. OT)', pick: 'No', team: 'DEN', counts: 'score' }, F2(142, 117)), h1 = tp({ market: 'DEN to Win 1st Half', pick: 'No', team: 'DEN', counts: 'score' }, gm('inprogress', 50, 40, 2, 3));
    check('review: "DEN to Win (incl. OT)" · No lost when DEN won (it read "won, no overtime"); "DEN to Win 1st Half" · No is GSW\'s side of the half (it was 99% with DEN up 10)', ot && ot.done === 'lost' && h1 && h1.p < 0.05, [tx(ot), tx(h1)]);
    { // the Live board keeps a line the score settled after its price can no longer be read
      const L = load(['lbPool', 'cur', 'settings'], { settings: { minConf: 60 } }, { file: FILE });
      check('review: the board forgets only open prices — a won line stays won past 90 s', /\(last\.get\(k\)\.st\.done \|\| Date\.now\(\) - last\.get\(k\)\.at < LB_LAST_MS\)/.test(src) && typeof L.lbPool === 'function');
    }
    { // the second review: team names with "Win…", more joins of a total, "ML", "(incl. OT)"
      const W = { a: ['DAL', 'Wings', 'Dallas'], h: ['LV', 'Aces', 'Las Vegas'] }, gw = { ...gm('final', 90, 80, 4, 0), sport: 'wnba', awayTeam: { key: 'DAL', name: 'Wings' }, homeTeam: { key: 'LV', name: 'Aces' } };
      const rw = { ...rec, sport: 'wnba', names: W, pred: { ...rec.pred, projected_points: { away: 82, home: 84 } } };
      Object.assign(Z.cur, { game: gw, sport: 'wnba' }); const wa = Z.trackPick({ market: 'Total Points - Wings & Aces', pick: 'Over 160.5', team: 'game', counts: 'score', confidence: 70, reason: '' }, false, rw, gw, []);
      check('review 2: a plain total of two teams with "Wings" in a name is still followed ("Wings & Aces" · Over 160.5 won at 170)', wa && wa.done === 'won', tx(wa));
      const S = { a: ['BHA', 'Brighton'], h: ['WOL', 'Wolves'] }, gs = { ...gm('final', 2, 1, 2, 0), sport: 'soccer', awayTeam: { key: 'BHA', name: 'Brighton' }, homeTeam: { key: 'WOL', name: 'Wolves' } }, rs = { ...rec, sport: 'soccer', names: S, pred: { ...rec.pred, projected_points: { away: 1.3, home: 1.2 } } };
      const cs = [['Match Result/Total Goals', 'WOL/Over 2.5'], ['1X2 & Total', 'WOL & Over 2.5'], ['Draw & Under', 'Draw & Under 3.5'], ['BTTS & Total Goals', 'No & Under 3.5']].map(([m, k]) => { Object.assign(Z.cur, { game: gs, sport: 'soccer' }); try { return [Z.trackPick({ market: m, pick: k, team: 'game', counts: 'score', confidence: 70, reason: '' }, false, rs, gs, []), Z.betOf({ market: m, pick: k, team: 'game', counts: 'score' }, false, false, S, 'soccer')]; } catch (e) { return [{ err: String(e) }, null]; } });
      check('review 2: a result, a draw or BTTS joined to a total by a slash, "1X2 &", "Draw &" is never the total alone — not settled, no total bet (each "won" at 2-1)', cs.every(([r, b]) => (!r || r.done !== 'won') && b === null) && cs.slice(0, 2).every(([r]) => r && r.done === 'lost'), cs.map(([r, b]) => [tx(r), b])); // (1.63.4: "WOL/Over 2.5" and "WOL & Over 2.5" priced as both legs — lost at 2-1 away)
      const ml = Z.betOf({ market: 'DEN ML', pick: 'No' }, false, false, names, 'nba');
      check('review 2: "DEN ML" · No is GSW\'s moneyline (it was DEN\'s own)', ml && ml.d === 'h', ml);
      const oy = tp({ market: 'DEN to Win (incl. OT)', pick: 'Yes', team: 'DEN', counts: 'score' }, F2(142, 117));
      check('review 2: "DEN to Win (incl. OT)" · Yes won when DEN won (it read "lost, no overtime")', oy && oy.done === 'won', tx(oy));
    }
    // the minor two
    const tf = tp({ market: 'Total', pick: 'Over 201.5', team: 'game', counts: 'score' }, gm('final', 117, 142, 4, 0));
    check('real game: a final total says "finished with 259, past 201.5" (it said "259 so far")', tf && /^finished with 259, past 201\.5/.test(String(tf.txt)), tf && tf.txt);
    check('…a main line under the totals bar reads "is under the 85% totals bar" (it read "under the totals bar (85%) (67%)")', /`is under the \$\{totBar\(\)\}% totals bar`/.test(src));
  }
}

console.log(`\n${n} checks, ${bad} wrong`);
process.exitCode = bad ? 1 : 0;
