// 1.64.5 — what the watches of Dec 15 found (Campbell @ Duke, NY Rangers @ New Jersey …). Made-up fixtures in the shape of those games; every check fails on 1.64.4.
//   node tests/v1645_unit.js
'use strict';
const { load, check, done } = require('./_script');
const NAMES = ['keyOrder', 'trackPick', 'cur', 'minutesFromHere', 'blowKeeps', 'brief', 'genLead', 'lbBuild', 'stopOf', 'genLines', 'tagBets', 'sorted', 'lbHtml', 'scalpHtml', '~scalpSum', 'lbSeenOf', 'lsLast', 'ladSpread', 'sameBetKey', 'trackPick0', 'untrackedLive', 'lnSnap', 'lnDiff', 'ownProj', 'readNow'];
const S = load(NAMES, { settings: { minConf: 60, learn: true } });
const names = { a: ['CAMP', 'Campbell'], h: ['DUKE', 'Duke'] };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));

// ── D1: a side whose players Real gives no season minutes and no ranking — its key players by Real's own points line, not its list order ──
{
  const pl = (id, last, pts) => ({ id, teamId: 2097, lastName: last, firstName: 'P', seasonAverages: {}, primaryRanking: null, details: pts == null ? null : [{ text: `${pts} pts, 1.0 reb, 0.0 ast`, priority: 1 }] });
  const list = [pl(1, 'Fringe1', 0.0), pl(2, 'Fringe2', 0.5), pl(3, 'Fringe3', null), pl(4, 'Fringe4', 1.1), pl(5, 'Star1', 15.2), pl(6, 'Star2', 13.0), pl(7, 'Star3', 11.4), pl(8, 'Star4', 9.9), pl(9, 'Star5', 8.8), pl(10, 'Fringe5', 0.3), pl(11, 'Fringe6', 2.0)];
  const nine = S.keyOrder(list, new Set()).slice(0, 9).map(p => p.lastName);
  check('Campbell-like side (no minutes, no ranking): its five leading scorers are among its nine key players', ['Star1', 'Star2', 'Star3', 'Star4', 'Star5'].every(n => nine.includes(n)), nine);
  check('…in points order at the top', nine.slice(0, 5).join(',') === 'Star1,Star2,Star3,Star4,Star5', nine);
  const ranked = [{ ...pl(20, 'R1', 3.0), primaryRanking: 100 }, { ...pl(21, 'R2', 20.0), primaryRanking: 400 }, pl(22, 'NoRank', 25.0)];
  check('…Real\'s ranking still comes before the points line where it has one', S.keyOrder(ranked, new Set()).map(p => p.lastName).join(',') === 'R1,R2,NoRank');
  check('…anyone with a prop first, and an Out player never', S.keyOrder([pl(30, 'A', 20), { ...pl(31, 'Prop', 1) }, { ...pl(32, 'Out', 30), injuryStatus: 'Out' }], new Set([31])).map(p => p.lastName).join(',') === 'Prop,A');
}

// ── D2/D3: the blowout's cut — on a starter's live props (the tracker), and at the halftime break (MINUTES FROM HERE) ──────────────────
const gm = (per, m, a, h, status = 'inprogress') => ({ id: 401909570, sport: 'ncaam', season: 2027, status, period: per, periodName: String(per), timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 2097, homeTeamId: 150, awayTeam: { key: 'CAMP', name: 'Campbell' }, homeTeam: { key: 'DUKE', name: 'Duke' } });
const brow = (id, last, tid, min, pts, started = 0) => ({ playerId: id, teamId: tid, started, player: { id, firstName: { Blackwell: 'John' }[last] || 'P', lastName: last } /* (1.84.47: his own first name: another one is another man) */, statValues: sv({ min, pts, reb: 3, ast: 2, '3fg': '1/3', pf: 1 }) });
{
  const box = [brow(1, 'Sarr', 150, 21, 9), brow(2, 'Blackwell', 150, 22, 10), brow(3, 'Boumtje', 150, 19, 9), brow(4, 'Boozer', 150, 20, 6), brow(5, 'Ngongba', 150, 18, 12), brow(6, 'Foster', 150, 10, 4), brow(7, 'Wilkins', 150, 8, 3), brow(8, 'Waddles', 2097, 22, 8)];
  const rec = { sport: 'ncaam', label: 'CAMP @ DUKE', kind: 'pre', at: Date.now() - 2 * 3600e3, frac: 1, fracRaw: 1, names, live: null, pred: { projected_points: { away: 58, home: 90 }, team_picks: [], player_props: [] } };
  const tp = (t, g, r = rec) => { Object.assign(S.cur, { game: g, sport: 'ncaam', key: 'ncaam:401909570', livePeriods: null, liveBox: box, liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null }); return S.trackPick(t, true, r, g, box); };
  const sarr = { player: 'P Sarr', team: 'DUKE', market: 'Points', line: '11.5', pick: 'over', projection: 10.1, confidence: 55, range_low: 4, range_high: 17 };
  const close = tp(sarr, gm(2, 10, 60, 64)), blow = tp(sarr, gm(2, 10, 30, 66));
  check('a Duke starter\'s points Over, 10:00 left and 36 up: far less to come than in a close game (the starters sit)', close && blow && blow.nums && close.nums && blow.nums.more < close.nums.more * 0.6, [close && close.nums && close.nums.more, blow && blow.nums && blow.nums.more]);
  check('…and his chance lower', close && blow && blow.p < close.p, [close && close.p, blow && blow.p]);
  check('…the card says why', blow && /blowout/.test(blow.txt), blow && blow.txt);
  const own = { ...rec, bk: { 1: [1, 30] } }, kept = tp(sarr, gm(2, 10, 30, 66), own);
  check('…a starter whose own blowouts kept him on (the reading kept them: bk) loses nothing', kept && kept.nums && close.nums && Math.abs(kept.nums.more - close.nums.more) < 0.05, kept && kept.nums && kept.nums.more);
  const live30 = { ...rec, kind: 'half', live: { away: 25, home: 55, period: '1', pnum: 1 }, frac: 0.5, fracRaw: 0.5 }, sarrL = { ...sarr, at0: 5, projection: 8 };
  const atRead = tp(sarrL, gm(2, 10, 30, 66), live30), noBlowRead = tp(sarrL, gm(2, 10, 30, 66), { ...live30, live: { away: 40, home: 42, period: '1', pnum: 1 } });
  check('…a reading made at the half 30 up took the blowout in: no second cut (only what is new since)', atRead && noBlowRead && atRead.nums.more > noBlowRead.nums.more, [atRead && atRead.nums.more, noBlowRead && noBlowRead.nums.more]);
  const g1 = gm(1, 5, 10, 40); const first = tp(sarr, g1), firstClose = tp(sarr, gm(1, 5, 25, 25));
  check('…in the 1st half a 30-point lead cuts nothing yet', first && firstClose && Math.abs(first.nums.more - firstClose.nums.more) < 1e-6, [first && first.nums.more, firstClose && firstClose.nums.more]);
}
{
  const ids = [1, 2, 3, 4, 5];
  const past = (min, a, h) => ({ statValues: sv({ min, pf: 1, pts: 8 }), awayTeamScore: a, homeTeamScore: h, started: 1 });
  const log = { playerBoxScores: [past(30, 70, 72), past(31, 66, 70), past(22, 50, 85), past(21, 55, 90), past(23, 48, 80), past(32, 70, 68), past(29, 71, 66), past(20, 52, 88)] };
  const mk = g => ({ live: true, game: g, teamIds: [2097, 150], key: ids.map(id => ({ id, teamId: 150, firstName: 'P', lastName: 'Duke' + id })), stats: { playerBoxScores: ids.map(id => ({ playerId: id, teamId: 150, started: 1, statValues: sv({ min: 15, pf: 1, pts: 8 }) })), stats: { injuries: [] } }, feeds: ids.map(() => log) });
  const tot = g => { const d = mk(g), L = S.minutesFromHere(d, { tk: t => (t === 150 ? 'DUKE' : 'CAMP'), sport: 'ncaam', game: g, nameOf: p => p.lastName }); const m = /Duke1 15\.0 min, 1 PF → about ([\d.]+) total/.exec(L.join('\n')); return m ? +m[1] : null; };
  const atHalf = tot(gm(1, 0, 25, 55, 'halftime')), aMinLater = tot(gm(2, 19, 25, 55));
  check('MINUTES FROM HERE at college halftime 30 up: a starter\'s rest cut for the blowout as a minute later (not 28 then 20)', atHalf != null && aMinLater != null && Math.abs(atHalf - aMinLater) <= 2, [atHalf, aMinLater]);
  const nbaG = { ...gm(2, 0, 40, 72, 'halftime'), sport: 'nba' }, d2 = { ...mk(nbaG) }, L2 = S.minutesFromHere(d2, { tk: t => (t === 150 ? 'H' : 'A'), sport: 'nba', game: nbaG, nameOf: p => p.lastName }).join('\n');
  check('…the NBA\'s halftime (the 2nd at 0:00) the same', /garbage time|blowout/.test(L2), L2);
  const bk = S.blowKeeps(mk(gm(2, 10, 30, 60)), 'ncaam');
  check('blowKeeps: each key player\'s blowout keep and usual minutes, for the saved reading', bk && Array.isArray(bk['1']) && bk['1'].length === 2 && bk['1'][0] >= 0.35 && bk['1'][0] <= 1 && bk['1'][1] > 20, bk);
}

// ── D4: "(bench)" and "started N/M" only over games whose starters Real marks ───────────────────────────────────────────────────
{
  const game = { id: 401909570, sport: 'ncaam', season: 2027, status: 'scheduled', dateTime: '2026-12-16T00:00:00Z', awayTeamId: 2097, homeTeamId: 150, awayTeam: { key: 'CAMP', name: 'Campbell' }, homeTeam: { key: 'DUKE', name: 'Duke' } };
  const ng = { id: 77, teamId: 150, firstName: 'Patrick', lastName: 'Ngongba II', position: 'C' };
  const lrow = (k, gid, st) => ({ gameId: gid, day: `2026-12-${String(10 - k).padStart(2, '0')}`, teamId: 150, homeTeamId: 150, awayTeamId: 900 + k, gameResultLabel: 'W 80-60', started: st, statValues: sv({ min: 26, pts: 14, reb: 7 }), homeTeamScore: 80, awayTeamScore: 60 });
  const rows = Array.from({ length: 10 }, (_, k) => lrow(k, 5000 + k, k === 9 ? 1 : 0));
  const fullMarked = { playerBoxScores: [1, 2, 3, 4, 5].map(i => ({ playerId: 100 + i, teamId: 150, started: 1, statValues: sv({ min: 30 }) })).concat([{ playerId: 77, teamId: 150, started: 0, statValues: sv({ min: 12 }) }]) };
  const mkD = deep => ({ game, key: [ng], feeds: [{ playerBoxScores: rows }], teamIds: [2097, 150], teamData: [], players: { players: [ng] }, stats: {}, deep, extra: {}, flow: {} });
  let txt = ''; try { txt = S.brief(mkD({})); } catch (e) { txt = 'threw ' + e.message; }
  const kp = (txt.split('# KEY PLAYERS')[1] || '').split('\n# ')[0];
  check('KEY PLAYERS: a college game whose box marks no starter never calls him "(bench)"', kp.length > 0 && !/\(bench\)/.test(kp), kp.split('\n').slice(0, 4));
  let txt2 = ''; try { txt2 = S.brief(mkD({ 5003: fullMarked })); } catch (e) { txt2 = 'threw ' + e.message; }
  const kp2 = (txt2.split('# KEY PLAYERS')[1] || '').split('\n# ')[0];
  check('…a game whose box marks Duke\'s five without him: "(bench)" there only', (kp2.match(/\(bench\)/g) || []).length === 1, (kp2.match(/\(bench\)/g) || []).length);
  check('…MINUTES WATCH and the minutes trend never say "started 1/10" over games Real marks no starters in', !/started 1\/10/.test(txt), (txt.match(/started [^·;)]*/g) || []).slice(0, 3));
}

// ── D5: the Live board's 40 own prop lines are the strongest by the line shown — and a won one at the bar is in WON ──────────────────
{
  const mkL = (i, c, ac) => ({ gen: 1, player: `P${i} X`, team: 'DUKE', market: 'Points', line: String(10.5 + i), pick: 'over', confidence: c, alt_line: ac ? `Over ${5.5 + i}` : '', alt_confidence: ac || 0 });
  const props = [...Array.from({ length: 45 }, (_, i) => mkL(i, 52, 90 - i * 0.1)), mkL(45, 68, 0), mkL(46, 58, 0)];
  const lead = S.genLead(props, 'main');
  check('genLead (main lines): a 68% line with no safer line, 46th by its best line, is among the 40', lead.length === 40 && lead.includes(props[45]) && lead.includes(props[46]), lead.length);
  check('…in the list\'s own order', lead.every((t, i) => i === 0 || props.indexOf(t) > props.indexOf(lead[i - 1])));
  const alt = S.genLead(props, 'alt');
  check('…in alt-lines mode by the safer lines: the strong safer lines kept, the line with none left out', alt.length === 40 && !alt.includes(props[45]), alt.length);
}
{
  const g = gm(2, 15, 33, 45);
  const won = { gen: 1, player: 'John Blackwell', team: 'DUKE', market: 'Points', line: '10.5', pick: 'over', projection: 13, range_low: 8, range_high: 18, confidence: 68, alt_line: '', alt_confidence: 0 };
  const pre = { sport: 'ncaam', label: 'CAMP @ DUKE', kind: 'pre', at: Date.now() - 3 * 3600e3, frac: 1, fracRaw: 1, names, live: null, pred: { projected_points: { away: 58, home: 90 }, team_picks: [], player_props: [] }, gen: { team: [], props: [won] } };
  const box = [brow(31, 'Blackwell', 150, 24, 15), brow(32, 'Sarr', 150, 22, 6), brow(33, 'Boozer', 150, 20, 4), brow(34, 'Waddles', 2097, 22, 9)];
  Object.assign(S.cur, { key: 'ncaam:401909570', gameId: 401909570, sport: 'ncaam', game: g, liveBox: box, liveTeamBox: [], liveInjuries: [], livePeriods: null, boxAt: Date.now(), boxMom: null, preds: { pre, live: null, half: null, live2: null } });
  S.cur.data = pre;
  let B = null; try { B = S.lbBuild(true); } catch (e) { B = { err: e.message, hit: [] }; }
  check('Live board (props): the panel\'s own line at the bar that won before the board drew it is in WON', B && B.hit && B.hit.some(x => x.t.player === 'John Blackwell'), B && (B.err || B.hit.map(x => x.t.player)));
}

// ── D6: the foul notice keeps a name's "Jr." ─────────────────────────────────────────────────────────────────────────────────
{
  const a = S.stopOf('Personal foul on A. Wright Jr.', 'ncaam');
  check('"Personal foul on A. Wright Jr." → "Foul on A. Wright Jr." (not "…Wright Jr")', a && a.label === 'Foul on A. Wright Jr.', a && a.label);
  const b = S.stopOf('Foul on E. Dëmin', 'nba');
  check('…"Foul on E. Dëmin" as before', b && b.label === 'Foul on E. Dëmin', b && b.label);
}

// ── D7: the 1st-half lean is measured from his points — on a points line only, never his threes or assists ─────────────────────
{
  const pred = { projected_points: { away: 60, home: 86 }, period_points: [{ period: 'H1', away: 28, home: 42 }, { period: 'H2', away: 32, home: 44 }], player_projections: [{ player: 'John Blackwell', team: 'DUKE', stats: [{ stat: 'PTS', value: 18 }, { stat: '3PM', value: 2.6 }, { stat: 'AST', value: 3.2 }, { stat: 'REB', value: 5 }] }], team_picks: [], player_props: [] };
  const run = h1 => { const o = S.genLines(pred, { sport: 'ncaam', names, live: null, T: 60, fracRaw: 1, h1 }); return (o.props || []).filter(t => t.part === '1st Half'); };
  const base = run(() => null), leaned = run(() => ({ r: 1.3, n: 8, own: 0.62 }));
  const pj = (L, m) => { const t = L.find(x => x.market === `1st Half ${m}`); return t ? t.projection : null; };
  check('a 1st-half points line takes his own lean (×1.3)', pj(leaned, 'Points') != null && pj(base, 'Points') != null && pj(leaned, 'Points') > pj(base, 'Points'), [pj(base, 'Points'), pj(leaned, 'Points')]);
  const t3b = pj(base, 'Assists'), t3l = pj(leaned, 'Assists');
  check('…his 1st-half assists line does not', t3b != null && t3l != null && Math.abs(t3b - t3l) < 1e-9, [t3b, t3l, base.map(t => t.market)]);
  const rs = leaned.filter(t => !/Points/.test(t.market)).map(t => t.reason).join(' ');
  check('…nor says "of his points" on it', !/1st halves/.test(rs), rs.slice(0, 200));
}

// ── D8: a winner joined to the total under two wordings — one row ────────────────────────────────────────────────────────────
{
  const pred = { team_picks: [{ market: 'DUKE & Over 147.5', pick: 'Yes', team: 'DUKE', confidence: 64, reason: '' }, { market: 'Moneyline & Total', pick: 'DUKE & Over 147.5', team: 'DUKE', confidence: 61, reason: '' }, { market: 'Moneyline', pick: 'DUKE', team: 'DUKE', confidence: 90, reason: '' }], player_props: [] };
  S.tagBets(pred, names, 'ncaam');
  const [x, y, ml] = pred.team_picks;
  check('"DUKE & Over 147.5 · Yes" and "Moneyline & Total · DUKE & Over 147.5" fold as one bet (yn_bet)', x.yn_bet && y.yn_bet && x.yn_bet.k === y.yn_bet.k && x.yn_bet.d === y.yn_bet.d, [x.yn_bet, y.yn_bet]);
  check('…still no bet of their own, and never the moneyline\'s', !x.bet && !y.bet && ml.bet && ml.bet.k !== x.yn_bet.k);
  const shown = S.sorted(pred.team_picks, 60).show;
  check('…the cards show one of the two (the stronger) and the moneyline', shown.length === 2 && shown.some(t => t.market === 'DUKE & Over 147.5') && !shown.some(t => t.market === 'Moneyline & Total'), shown.map(t => `${t.market} ${t.pick}`));
  const p2 = { team_picks: [{ market: 'DUKE & Over 147.5', pick: 'Yes', team: 'DUKE', confidence: 64 }, { market: 'DUKE & Over 150.5', pick: 'Yes', team: 'DUKE', confidence: 60 }, { market: '1st Half DUKE & Over 70.5', pick: 'Yes', team: 'DUKE', confidence: 60 }], player_props: [] };
  S.tagBets(p2, names, 'ncaam');
  check('…another line, or a half, is another bet', p2.team_picks[0].yn_bet.k !== p2.team_picks[1].yn_bet.k && !p2.team_picks[2].yn_bet);
}


// ══ NYR @ NJD (NHL, Dec 15): the shoot-out and empty-net yes / no, who Real names in net, a goalie's goals against when read in play,
//    "Wait for the drop" (a pick now too; the line the board showed leads; an Over with nothing lower), the Spread tile's lines ══
{
const nhlNames = { a: ['NYR', 'New York Rangers', 'New York', 'Rangers'], h: ['NJD', 'New Jersey Devils', 'New Jersey', 'Devils'] };
const now = Date.now();
const G = o => ({ id: 2026020539, sport: 'nhl', season: 2027, seasonType: 'regularseason', status: 'inprogress', awayTeamId: 3, homeTeamId: 1, awayTeam: { key: 'NYR', name: 'Rangers' }, homeTeam: { key: 'NJD', name: 'Devils' }, dateTime: new Date(now - 30 * 60000).toISOString(), ...o });
const pp = (a, h) => ({ projected_points: { away: a, home: h }, period_points: [1, 2, 3].map(i => ({ period: 'P' + i, away: +(a / 3).toFixed(2), home: +(h / 3).toFixed(2) })), player_props: [] });
const mk = (kind, at, live, frac, pred) => { S.tagBets(pred, nhlNames, 'nhl'); return { sport: 'nhl', label: 'NYR @ NJD', kind, at, names: nhlNames, tb: 85, frac, fracRaw: frac, live, pred }; };
const row = (l, a, h, i) => ({ label: l, sequence: i, awayTeamScore: a, homeTeamScore: h });
const setCur = (g, preds, rows) => { Object.assign(S.cur, { key: 'nhl:2026020539', gameId: 2026020539, sport: 'nhl', game: g, preds, data: preds.live2 || preds.half || preds.live || preds.pre, liveBox: [], liveTeamBox: [], liveInjuries: [], livePeriods: rows, boxAt: Date.now(), boxMom: null }); };
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
{
  const pre = mk('pre', now - 3 * 3600e3, null, 1, { ...pp(2.6, 3.3), team_picks: [{ market: 'Total Goals', pick: 'Over 5.5', team: 'game', counts: 'score', confidence: 54, projection: 5.9, alt_pick: 'Over 2.5', alt_confidence: 92, alt_auto: true, in_range: [3, 9], reason: 'r' }] });
  const live = mk('live', now - 5 * 60000, { away: 0, home: 0, period: '1', pnum: 1, clock: '16:25' }, 0.94, { ...pp(2.44, 3.1), team_picks: [{ market: 'Total Goals', pick: 'Under 6.5', team: 'game', counts: 'score', confidence: 68, projection: 5.54, alt_pick: 'Under 9.5', alt_confidence: 94, alt_auto: true, alt_own: true, in_range: [3, 9], alt_range: [3, 9], reason: 'r' },
    { market: 'Total Goals', pick: 'Over 2.5', team: 'game', counts: 'score', projection: 5.9, confidence: 91, reason: 'Kept from the pre-game reading (92% then) — r', own: 'carry', carry: { from: 'pre-game', conf: 92, at: now - 3 * 3600e3 }, alt_pick: '', alt_confidence: 0 }] });
  setCur(G({ period: 1, periodName: '1st', timeRemainingMinutes: 16, timeRemainingSeconds: 10, awayTeamScore: 0, homeTeamScore: 0 }), { pre, live, half: null, live2: null }, [row('1st', 0, 0, 1)]);
  let B = null; try { B = S.lbBuild(false); } catch { /* the checks below say so */ }
  const html = txt(S.scalpHtml(S.cur.data, B)), sum = S.scalpSum;
  // (1.84.24, the owner, Dec 25 2026, "Yes to all eight": the game's own total is the call, the line the tile names — where the reading has a pick on
  //  both sides, both can win, both are cards; "a pick now too" is a side's total's, v169h1's 10b)
  check('a total at 85%+ beside its question\'s card is a card of its own, never "nothing to wait for"', ['Over 2.5', 'Under 8.5' /* (9.5 before 1.84.25's hockey totals) */].every(p => (B.show || []).some(x => (x.t.promoted ? x.t.alt_pick : x.t.pick) === p && x.pct >= 85)) && !(B.wait || []).some(x => x.pct >= 85) && !/Under 8\.5[^]{0,300}nothing to wait for/.test(html), html.slice(0, 300));
  check('…and off the strip on top', !(sum || []).some(x => /Under 9\.5/.test(x.pk)), sum);
}

{
  const nj = (pick, c, extra = {}) => ({ market: 'NJD Total Goals', pick, team: 'NJD', counts: 'score', confidence: c, projection: 3.3, reason: 'r', alt_pick: '', alt_confidence: 0, ...extra });
  const pre = mk('pre', now - 3 * 3600e3, null, 1, { ...pp(2.6, 3.3), team_picks: [nj('Under 6.5', 92)] });
  const live = mk('live', now - 20 * 60000, { away: 0, home: 0, period: '1', pnum: 1, clock: '19:00' }, 0.99, { ...pp(2.5, 3.2), team_picks: [nj('Under 4.5', 70, { projection: 3.2 })] });
  const P = { pre, live, half: null, live2: null };
  setCur(G({ period: 1, periodName: '1st', timeRemainingMinutes: 18, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 }), P, [row('1st', 0, 0, 1)]);
  S.lbSeenOf(S.cur.key).clear(); let h1 = ''; try { h1 = txt(S.lbHtml(false)); } catch { /* the checks below say so */ }
  setCur(G({ period: 1, periodName: '1st', timeRemainingMinutes: 12, timeRemainingSeconds: 39, awayTeamScore: 0, homeTeamScore: 3 }), P, [row('1st', 0, 3, 1)]);
  let B = null; try { B = S.lbBuild(false); } catch { /* the checks below say so */ }
  const w = (B.wait || []).find(x => /NJD Total Goals/.test(x.t.market));
  // (1.84.24: "The line you were shown stays" — three goals on, it is the card still, said with what it was named at; it waits for nothing until it breaks)
  const kp = (B.show || []).find(x => /NJD Total Goals/.test(x.t.market));
  check('the line the board showed last (NJD Under 6.5) leads its question, not a line never shown: still its card', /NJD Under 6\.5|Under 6\.5/.test(h1) && !w && kp && kp.t.pick === 'Under 6.5' && kp.pct < 85 && !!kp.kept, [w && w.t.pick, kp && [kp.t.pick, kp.pct, kp.kept]]);
}

{ // D8: an Over whose every lower line is short is off the strip
  const pre = mk('pre', now - 3 * 3600e3, null, 1, { ...pp(2.6, 3.3), team_picks: [{ market: 'NYR Total Goals', pick: 'Over 1.5', team: 'NYR', counts: 'score', confidence: 64, projection: 2.6, reason: 'r', alt_pick: '', alt_confidence: 0 }] });
  setCur(G({ period: 2, periodName: '2nd Int', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 2 }), { pre, live: null, half: null, live2: null }, [row('1st', 0, 1, 1), row('2nd', 0, 1, 2)]);
  let B = null; try { B = S.lbBuild(false); } catch { /* the checks below say so */ }
  const html = txt(S.scalpHtml(S.cur.data, B)), sum = S.scalpSum;
  check('an Over with no lower line at 85% (every one checked) is off the strip on top', (B.wait || []).some(x => /NYR Total Goals/.test(x.t.market)) && !(sum || []).some(x => /Over 1\.5/.test(x.pk)), sum);
  check('…and the list doesn\'t hold it (1.84.27, R-042: under 50% now it is said as gone, once; it said "no lower line of it reaches 85% … nothing to wait for")', /Gone: NYR Total Goals Over 1\.5 \d+%/.test(html) && !/Over 1\.5 \d+% now/.test(html), html.slice(0, 400));
}
{ // D7: the spread tile in a level game late
  const pre = mk('pre', now - 3 * 3600e3, null, 1, { ...pp(2.6, 3.3), team_picks: [], winner: { team: 'NJD', confidence: 58 } });
  setCur(G({ period: 3, periodName: '3rd', timeRemainingMinutes: 2, timeRemainingSeconds: 30, awayTeamScore: 2, homeTeamScore: 2 }), { pre, live: null, half: null, live2: null }, [row('1st', 1, 1, 1), row('2nd', 1, 0, 2), row('3rd', 0, 1, 3)]);
  const wlk = S.sameBetKey({ market: 'Puck Line', pick: 'NJD +1.5', team: 'NJD', counts: 'score', confidence: 97 }, false, false, nhlNames, 'nhl', pre.at);
  let r = null; try { r = S.ladSpread(pre, 'h', wlk); } catch { /* the checks below say so */ }
  const t = txt(r && (r.html || r.body || r));
  check('a level game\'s spread tile: the line near even is −1.5 (the nearest the margin of a tie in rounded chances), not "must win by 4+"', /−1\.5/.test(t) && !/−3\.5/.test(t), t.slice(0, 200));
  check('…and the line named on it says when (1.84.24), never "the first line"', /NJD \+1\.5 \d+% Named (?:at|before)/.test(t) && !/the (?:first|next) line at your/.test(t), t.slice(0, 200));
}
{ // D2: "Game Decided by Shootout" followed and settled
  const rec = mk('pre', now - 3600e3, null, 1, { ...pp(2.6, 3.3), team_picks: [], market_reads: [{ market: 'overtime', team: 'game', probability: 16 }] });
  const t = { market: 'Game Decided by Shootout', pick: 'No', team: 'game', counts: 'score', confidence: 93 };
  const run = (o, rows, pick = 'No') => { const g = G(o); setCur(g, { pre: rec, live: null, half: null, live2: null }, rows); Object.assign(S.cur, { liveBox: { gameBoxScore: { periods: rows, teamBoxScores: [] }, playerBoxScores: [] } }); try { return S.trackPick0({ ...t, pick }, false, rec, g, S.cur.liveBox, false, false, {}); } catch (e) { return { err: e.message }; } };
  let r = run({ period: 1, periodName: '1st', timeRemainingMinutes: 19, timeRemainingSeconds: 30, awayTeamScore: 0, homeTeamScore: 0 }, [row('1st', 0, 0, 1)]);
  check('"Game Decided by Shootout" · No in play (P1 19:30, 0-0): followed near what it was read at', !!r && Number.isFinite(r.p) && r.p > 0.85 && !r.done, r);
  r = run({ status: 'final', isClosed: true, period: 3, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 4 }, [row('1st', 1, 1, 1), row('2nd', 0, 1, 2), row('3rd', 1, 2, 3)]);
  check('…a final won in regulation: No is won', !!r && r.done === 'won', r);
  r = run({ status: 'final', isClosed: true, period: 4, periodName: 'Final/OT', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 2 }, [row('1st', 1, 1, 1), row('2nd', 1, 0, 2), row('3rd', 0, 1, 3), row('OT', 1, 0, 4)]);
  check('…won in overtime by a goal: No is won', !!r && r.done === 'won', r);
  r = run({ status: 'inprogress', period: 5, periodName: 'SO', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 2 }, [row('1st', 1, 1, 1), row('2nd', 1, 0, 2), row('3rd', 0, 1, 3), row('OT', 0, 0, 4)]);
  check('…the shoot-out under way: No is lost', !!r && r.done === 'lost', r);
  r = run({ status: 'final', isClosed: true, period: 5, periodName: 'Final/SO', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 2 }, [row('1st', 1, 1, 1), row('2nd', 1, 0, 2), row('3rd', 0, 1, 3), row('OT', 0, 0, 4), row('SO', 1, 0, 5)]);
  check('…a final the shoot-out decided (its goal added to the winner): No is lost, Yes won', !!r && r.done === 'lost' && run({ status: 'final', isClosed: true, period: 5, periodName: 'Final/SO', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 2 }, [row('1st', 1, 1, 1), row('2nd', 1, 0, 2), row('3rd', 0, 1, 3), row('OT', 0, 0, 4), row('SO', 1, 0, 5)], 'Yes').done === 'won', r);
}
{ // D3: "Empty Net Goal Scored" settled from the box at the final
  const rec = mk('pre', now - 3600e3, null, 1, { ...pp(2.6, 3.3), team_picks: [] });
  const gk = (id, tid, sv) => ({ playerId: id, teamId: tid, position: 'G', player: { id, firstName: 'G', lastName: 'K' + id, position: 'G' }, statValues: [{ label: 'sv/s', value: sv }, { label: 'toi', value: '59:46' }] });
  const sk = (id, tid, g) => ({ playerId: id, teamId: tid, position: 'C', player: { id, firstName: 'S', lastName: 'K' + id, position: 'C' }, statValues: [{ label: 'goal', value: String(g) }, { label: 'sog', value: '3' }] });
  const fin = { status: 'final', isClosed: true, period: 3, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0 }, rows3 = [row('1st', 1, 1, 1), row('2nd', 1, 0, 2), row('3rd', 1, 1, 3)];
  const go = (o, box, pick) => { const g = G(o); setCur(g, { pre: rec, live: null, half: null, live2: null }, rows3); return S.trackPick0({ market: 'Empty Net Goal Scored', pick, team: 'game', confidence: 62 }, false, rec, g, box, false, false, {}); };
  const box0 = [gk(1, 3, '19/21'), gk(2, 1, '28/31'), sk(11, 3, 2), sk(12, 3, 1), sk(21, 1, 2)];
  let r = go({ ...fin, awayTeamScore: 3, homeTeamScore: 2 }, box0, 'No');
  check('a 3-2 final with every goal on a goalie (Real\'s box): "Empty Net Goal Scored" · No is won', !!r && r.done === 'won', r);
  const box1 = [gk(1, 3, '19/21'), gk(2, 1, '28/30'), sk(11, 3, 2), sk(12, 3, 1), sk(21, 1, 2)];
  r = go({ ...fin, awayTeamScore: 3, homeTeamScore: 2 }, box1, 'Yes');
  check('…a goal on no goalie (skaters\' 5, goalies\' 4): Yes is won', !!r && r.done === 'won', r);
  check('…in play it is left to the review, never logged as a pick the tracker can\'t read', S.untrackedLive({ market: 'Empty Net Goal Scored', pick: 'No' }, 'nhl') === true && !S.untrackedLive({ market: 'Total Goals', pick: 'Over 5.5' }, 'nhl'));
}
{ // D4: who Real names in net
  const game = { id: 2026020539, sport: 'nhl', awayTeamId: 3, homeTeamId: 1, awayTeam: { key: 'NYR', name: 'Rangers' }, homeTeam: { key: 'NJD', name: 'Devils' } };
  const Gk = (id, t, f, l, tag) => ({ id, teamId: t, firstName: f, lastName: l, position: 'G', injuryStatus: 'Active', details: tag ? [{ text: tag, color: 'green', priority: 1 }] : [] });
  const before = { players: [Gk(901, 1, 'Carl', 'Netman', 'Expected goalie'), Gk(902, 1, 'Jon', 'Backup', ''), Gk(903, 3, 'Ivo', 'Stopper', 'Confirmed goalie')] };
  const after = { players: [Gk(901, 1, 'Carl', 'Netman', ''), Gk(902, 1, 'Jon', 'Backup', 'Confirmed goalie'), Gk(903, 3, 'Ivo', 'Stopper', 'Confirmed goalie')] };
  const rec = { sport: 'nhl', kind: 'pre', pred: { player_projections: [{ player: 'Carl Netman', team: 'NJD', stats: [{ stat: 'SV', value: 26 }] }], player_props: [{ player: 'Carl Netman', market: 'Saves', line: '25.5', pick: 'over', confidence: 54 }], team_picks: [] }, gen: { props: [] } };
  const n0 = S.lnSnap({ game, players: before }, 'nhl'), n1 = S.lnSnap({ game, players: after }, 'nhl');
  let items = []; try { items = S.lnDiff(n0, n1, rec); } catch (e) { items = ['ERR ' + e.message]; }
  check('late news: another goalie named in net since the reading is news about the one it projected', items.some(x => /Netman/.test(x.name || '') && x.kind === 'out'), JSON.stringify(items));
  let b = ''; try { b = S.brief({ game: { ...game, status: 'scheduled', dateTime: '2026-12-16T00:00:00.000Z', season: 2027, seasonType: 'regularseason' }, sport: 'nhl', teamIds: [3, 1], teamData: [null, null, { team: { id: 3, key: 'NYR', name: 'Rangers' } }, null, null, { team: { id: 1, key: 'NJD', name: 'Devils' } }], players: before, extra: {}, deep: {}, key: [] }); } catch (e) { b = 'ERR ' + e.message; }
  check('the briefing names who Real lists in net tonight', /# IN NET TONIGHT/.test(b) && /NYR Ivo Stopper: Confirmed goalie/.test(b) && /NJD Carl Netman: Expected goalie/.test(b), (b.match(/# IN NET[^#]*/) || ['none'])[0]);
}
{ // D1: a goalie's goals against when read in play: shots less saves
  const pl = { player: 'Ivo Stopper', team: 'NYR', stats: [{ stat: 'SV', value: 11.9 }, { stat: 'GA', value: 3.56 }], at: { 'sv/s': '12/14', 'sv%': 85.7, toi: '32:22' } };
  const rec = { sport: 'nhl', kind: 'half', frac: 0.458, fracRaw: 0.4578, live: { away: 0, home: 2, period: '2', pnum: 2, clock: '7:28' }, names: nhlNames, pred: { ...pp(2.4, 3.6), team_picks: [] } };
  let ga = null; try { ga = S.ownProj(pl, 'nhl', rec).find(x => x.market === 'Goals Against'); } catch (e) { ga = { err: e.message }; }
  check('a goalie\'s goals against at an in-game reading\'s moment is shots less saves (12/14 → 2), not 0', ga && ga.t && ga.t.at0 === 2, ga && (ga.err || ga.t && ga.t.at0));
}
{ // the Projections tab's last column: a read no pick follows ("NJD power-play goal"), settled by the final box
  const rec = mk('pre', now - 4 * 3600e3, null, 1, { ...pp(2.6, 3.3), team_picks: [], market_reads: [{ market: 'NJD power-play goal', team: 'NJD', probability: 55, basis: 'b' }, { market: 'NYR power-play goal', team: 'NYR', probability: 40, basis: 'b' }] });
  const g = G({ status: 'final', isClosed: true, period: 3, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 2 });
  setCur(g, { pre: rec, live: null, half: null, live2: null }, [row('1st', 0, 2, 1), row('2nd', 0, 0, 2), row('3rd', 3, 0, 3)]);
  S.cur.liveTeamBox = [{ teamId: 3, statValues: [{ label: 'sog', value: '31' }, { label: 'pp%', value: '33.3' }, { label: 'ppo', value: '3' }] }, { teamId: 1, statValues: [{ label: 'sog', value: '21' }, { label: 'pp%', value: '0' }, { label: 'ppo', value: '2' }] }];
  let a = null, b = null; try { a = S.readNow(rec.pred.market_reads[0], rec, g, []); b = S.readNow(rec.pred.market_reads[1], rec, g, []); } catch (e) { a = { err: e.message }; }
  check('the Projections tab at the final: "NJD power-play goal" settled by Real\'s box (0% on 2 chances → No), "NYR power-play goal" (33.3% on 3 → Yes)', a && a.done === 'no' && b && b.done === 'yes', [a, b]);
}
}

done();
