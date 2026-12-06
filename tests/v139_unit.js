// 1.39 — the same call (the user, after NJD @ PIT 7-4, where the pre-game reading picked one low-scoring game five ways — total Under 5.5,
// the 1st-period under, PIT's team total under, PIT +1.5 and +2.5 — and lost all five: "yes build the same-outcome fold"). Team picks that
// need one outcome of the game show the strongest as a card and the rest folded under it, on the cards, the Live board and Top picks.
//  1. callOf: what each kind of team pick needs (a low-scoring game, plenty of goals, a side, few / plenty of a team number), and what is
//     never folded (props, a margin, overtime, a handicap on a count, one-on-one sports); a + handicap of 1.5+ in a goal / run sport on the
//     side the reading doesn't pick to win needs a low, close game — on the side it picks, and in basketball, it is that side's
//  2. the Team picks cards: NJD @ PIT as read — Total Under 5.5 with "Same call · 3 more need a low-scoring, close game too", the other
//     three full cards in the fold (closed), the moneyline and the shots on their own; a click opens it (no re-draw) and it stays open
//  3. the find box: every row flat; props never folded
//  4. Top picks: one a call, the rest counted on it
//  5. the Live board: the same call under the line with the best chance now; the folded lines re-priced every second like the others
//  6. display only: sorted(), the saved reading and what the learner counts are as before
const { load, check, done } = require('./_script');

const S = load(['callOf', 'callTxt', 'sameFold', 'predHtml', 'onClick', 'view', 'cur', 'sorted', 'shownOf', 'topPicks', 'topHtml', 'lbBuild', 'lbHtml', '~lbLive', 'lbSeen', 'propValue', 'trackPick', 'whyNoTrack', 'ynLast', 'sgpTsWhy'],
  { settings: { minConf: 60, auto: true, learn: true, dailyBudget: 3, liveBoard: true } });
const text = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
/** The whole of the first element that starts with `open` (its divs balanced) — a fold's body, with nothing after it. */
const block = (h, open) => { const i = h.indexOf(open); if (i < 0) return ''; const re = /<div\b|<\/div>/g; re.lastIndex = i; let d = 0, m; while ((m = re.exec(h))) { d += m[0] === '</div>' ? -1 : 1; if (!d) return h.slice(i, m.index + 6); } return h.slice(i); };
const names = { a: ['NJD', 'Devils', 'New Jersey Devils'], h: ['PIT', 'Penguins', 'Pittsburgh Penguins'] };
const T = (market, pick, confidence, team = 'game', counts = 'score', more = {}) => ({ market, pick, confidence, team, counts, reason: 'GOALIES: both sides keep it tight.', risk: 'SHOTS IN DETAIL: a fast start opens it up', risk_clear: 70, ...more });
const mkRec = (team_picks, more = {}) => ({ at: Date.now() - 30 * 60000, ver: 'test', kind: 'pre', sport: 'nhl', label: 'NJD @ PIT', names, frac: 1, fracRaw: 1, bar: 60, live: null, model: 'm', cost: 0.1,
  pred: { summary: 'A tight, low game.', winner: { team: 'NJD', win_probability: 58, projected_score: 'NJD 3 - PIT 2' }, projected_points: { away: 2.9, home: 2.4 }, team_picks, player_props: [
    { player: 'Sidney Crosby', market: 'Shots on Goal', line: '2.5', pick: 'under', projection: 2.2, confidence: 66, reason: 'r', risk: 'r', risk_clear: 70 },
    { player: 'Luke Hughes', market: 'Shots on Goal', line: '2.5', pick: 'under', projection: 2.1, confidence: 64, reason: 'r', risk: 'r', risk_clear: 70 }], player_projections: [], poll_picks: [], key_factors: ['k'], risks: ['r'] }, ...more });
// the NJD @ PIT reading, as its review described it
const picks = () => [T('Moneyline', 'NJD', 65, 'NJD'), T('Puck Line', 'PIT +2.5', 80, 'PIT'), T('Total Goals', 'Under 5.5', 84), T('1st Period Total Goals', 'Under 1.5', 75), T('PIT Team Total Goals', 'Under 2.5', 72, 'PIT'), T('Total Shots on Goal', 'Over 58.5', 70, 'game', 'shots on goal')];
const rec = mkRec(picks());
const show = (game, tab = 'team', lm = 'pre', data = rec, preds = { pre: data, live: null, half: null, live2: null }) => { Object.assign(S.cur, { data, preds, game, sport: 'nhl', phase: 'done', key: 'nhl:1', liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [] }); S.view.tab = tab; S.view.userTab = true; S.view.lmode = lm; S.view.lbAll.clear(); return String(S.predHtml()); };

// ── 1. callOf ──
{
  const k = (t, r = rec) => { const c = S.callOf(t, r); return c ? c.k + (c.close ? ' close' : '') : null; };
  const got = [k(T('Total Goals', 'Under 5.5', 84)), k(T('1st Period Total Goals', 'Under 1.5', 75)), k(T('PIT Team Total Goals', 'Under 2.5', 72, 'PIT')), k(T('Puck Line', 'PIT +2.5', 80, 'PIT')), k(T('Puck Line', 'PIT +1.5', 70, 'PIT')),
    k(T('Moneyline', 'NJD', 65, 'NJD')), k(T('Puck Line', 'NJD -1.5', 61, 'NJD')), k(T('Puck Line', 'NJD +1.5', 88, 'NJD')), k(T('NJD Team Total Goals', 'Over 2.5', 66, 'NJD')), k(T('Total Shots on Goal', 'Over 58.5', 70, 'game', 'shots on goal')), k(T('NJD Shots on Goal', 'Over 30.5', 70, 'NJD', 'shots on goal'))];
  const want = ['score:low', 'score:low', 'score:low', 'score:low close', 'score:low close', 'side:a', 'side:a', 'side:a', 'score:high', 'stat shots on goal:high', 'stat shots on goal:high'];
  check('callOf: the unders, the 1st period and PIT\'s total need a low-scoring game; PIT +2.5 / +1.5 (the side the reading doesn\'t pick) a low, close one; NJD\'s moneyline, −1.5 and +1.5 (the side it picks) are NJD\'s; NJD\'s total over is plenty of goals; both sides\' shots overs are plenty of shots', JSON.stringify(got) === JSON.stringify(want), got);
  const soc = mkRec([], { sport: 'soccer', names: { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] } }); soc.pred.winner.team = 'ATA';
  const got2 = [k(T('Both Teams To Score', 'No', 70), soc), k(T('Both Teams To Score', 'Yes', 70), soc), k(T('Double Chance', 'LEC or Draw', 70, 'LEC'), soc), k(T('Draw No Bet', 'ATA', 70, 'ATA'), soc), k(T('Total Corners', 'Under 9.5', 70, 'game', 'corners'), soc), k(T('Asian Handicap', 'LEC +1.5', 72, 'LEC'), soc)];
  check('…soccer: both teams to score No / Yes, a double chance and draw no bet are their side\'s, corners few, LEC +1.5 a low, close game', JSON.stringify(got2) === JSON.stringify(['score:low', 'score:high', 'side:h', 'side:a', 'stat corners:low', 'score:low close']), got2);
  const nba = mkRec([], { sport: 'nba', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] } }); nba.pred.winner.team = 'CLE';
  check('…basketball: IND +8.5 (the side the reading doesn\'t pick) is IND\'s, never the low-scoring call; Under 228.5 is', k(T('Spread', 'IND +8.5', 72, 'IND'), nba) === 'side:a' && k(T('Total Points', 'Under 228.5', 72), nba) === 'score:low', [k(T('Spread', 'IND +8.5', 72, 'IND'), nba), k(T('Total Points', 'Under 228.5', 72), nba)]);
  const never = [T('Game decided by 1 goal or less (incl. OT)', 'Yes', 70), T('Overtime', 'No', 70), T('Corner Handicap', 'LEC +2.5', 70, 'LEC'), T('Moneyline (3-way)', 'Draw', 60), { player: 'Sidney Crosby', market: 'Goals', line: '0.5', pick: 'under', confidence: 80 }];
  const ten = mkRec([], { sport: 'tennis', names: { a: ['C. Alcaraz'], h: ['J. Sinner'] } });
  check('…never folded: a margin, overtime, a handicap on corners, a draw, a player\'s prop, any pick in a one-on-one sport', never.every(t => S.callOf(t, soc) === null && S.callOf(t, rec) === null) && S.callOf(T('Total Games', 'Under 22.5', 70), ten) === null, never.map(t => k(t, soc)));
  check('…in words: "a low-scoring, close game", "plenty of goals", "NJD to come through", "plenty of shots on goal", "few corners"', S.callTxt({ k: 'score:low', close: true }, rec) === 'a low-scoring, close game' && S.callTxt({ k: 'score:high' }, rec) === 'plenty of goals' && S.callTxt({ k: 'side:a', side: 'a' }, rec) === 'NJD to come through' && S.callTxt(S.callOf(T('Total Shots on Goal', 'Over 58.5', 70, 'game', 'shots on goal'), rec), rec) === 'plenty of shots on goal' && S.callTxt(S.callOf(T('Total Corners', 'Under 9.5', 70, 'game', 'corners'), soc), soc) === 'few corners');
}

// ── 2. the Team picks cards ──
const saved0 = JSON.stringify(rec);
const pre = show(null);
{
  const cards = pre.split('<div class="row').slice(1).filter(r => !/class="rk"/.test(r.split('<div class="pick">')[0]));
  const fold = (pre.match(/<div class="sfd"><button class="rkh" data-act="same" data-k="([^"]*)" aria-expanded="false"><b>Same call<\/b> · (\d+) more need ([^<]*?) too — they win or lose with this one<span class="cv"><\/span><\/button><div class="sfb">/) || []);
  check('the cards: Total Under 5.5 (84%, the strongest of the low-scoring call) carries "Same call · 3 more need a low-scoring, close game too — they win or lose with this one", closed', fold[2] === '3' && fold[3] === 'a low-scoring, close game' && /Total Goals<\/span><b>Under 5\.5<\/b>[\s\S]*?<div class="sfd">/.test(pre), fold.slice(1));
  const sfb = block(pre, '<div class="sfb">'), inFold = ['PIT +2.5', '1st Period Total Goals', 'PIT Team Total Goals'].map(w => sfb.indexOf(w)), confs = [...sfb.matchAll(/<span class="conf [^"]*">(\d+)%<\/span>/g)].map(m => +m[1]).slice(0, 3);
  check('…in the fold, full cards, strongest first: PIT +2.5 (80), the 1st period under (75), PIT\'s total under (72) — each with its own Why and its own risk fold', inFold.every(i => i >= 0) && confs.join() === '80,75,72' && (sfb.match(/data-act="risk"/g) || []).length >= 3 && (sfb.match(/<span class="wl">Why<\/span>/g) || []).length >= 3, confs);
  check('…the moneyline (NJD\'s) and the shots over (plenty of shots) are cards of their own; no other fold', /Moneyline<\/span><b>NJD<\/b>/.test(pre) && /Total Shots on Goal<\/span><b>Over 58\.5<\/b>/.test(pre) && (pre.match(/data-act="same"/g) || []).length === 1 && cards.length === 6, cards.length);
  const key = fold[1], click = k => { const box = { classList: { on: null, toggle(c, v) { this.on = v; } } }; const el = { dataset: { act: 'same', k }, closest: () => box, setAttribute() {} }; S.onClick({ target: { closest: () => el } }); return box.classList.on; };
  const opened = click(key), again = show(null);
  check('…a click opens it with no re-draw, and a re-draw (a live re-draw) keeps it open; a second click folds it', opened === true && S.view.sameOpen.has(key) && /<div class="sfd open"><button class="rkh" data-act="same" data-k="[^"]*" aria-expanded="true">/.test(again) && click(key) === false && !S.view.sameOpen.has(key), [...S.view.sameOpen]);
  const tiles = text(pre.split('<div class="tile">').slice(1, 4).join(' '));
  check('…the tiles still show their own markets (Spread PIT +2.5 80%, Total Under 5.5 84%)', /PIT \+2\.5/.test(tiles) && /Under 5\.5/.test(tiles), tiles.slice(0, 160));
}

// ── 3. the find box, props ──
{
  S.view.find = 'pit'; const f = show(null); S.view.find = '';
  check('the find box: every row flat — no fold while it searches ("pit": PIT +2.5 and PIT\'s total each a card)', !/data-act="same"/.test(f) && /Puck Line<\/span><b>PIT \+2\.5<\/b>/.test(f) && /PIT Team Total Goals<\/span><b>(PIT )?Under 2\.5<\/b>/.test(f), (f.match(/<span class="dim">[^<]*<\/span><b>[^<]*<\/b>/g) || []).join(' | ').slice(0, 300));
  const pp = show(null, 'props');
  check('…props are never folded (Crosby and Hughes, both shots unders, each a card)', !/data-act="same"/.test(pp) && /Sidney Crosby/.test(pp) && /Luke Hughes/.test(pp));
}

// ── 4. Top picks ──
{
  const top = S.topPicks(rec.pred, 5, rec), h = text(S.topHtml(rec.pred, rec));
  check('Top picks: one a call — Under 5.5 (+3 on Team picks), the shots over, the moneyline and the two props; never PIT +2.5 / the 1st period / PIT\'s total beside Under 5.5', top.length === 5 && top.filter(x => x.call?.k === 'score:low').length === 1 && top.find(x => x.call?.k === 'score:low').same === 3 && /Same call · 3 more on Team picks need a low-scoring, close game too/.test(h) && !/PIT \+2\.5|1st Period|PIT Team Total/.test(h), top.map(x => `${x.t.market} ${x.alt ? x.t.alt_pick : x.t.pick}`).join(' | '));
}

// ── 5. the Live board ──
{
  const live = { id: 1, sport: 'nhl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 54, awayTeamScore: 3, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2 };
  const recL = mkRec([T('Moneyline', 'NJD', 70, 'NJD'), T('NJD Team Total Goals', 'Over 3.5', 66, 'NJD'), T('Total Goals', 'Over 6.5', 64), T('PIT Team Total Goals', 'Over 2.5', 62, 'PIT'), T('Total Shots on Goal', 'Over 58.5', 75, 'game', 'shots on goal')],
    { kind: 'half', at: Date.now() - 5 * 60000, live: { away: 3, home: 2, period: '2nd', pnum: 2, clock: '8:54' }, frac: 0.4817, fracRaw: 0.4817 });
  recL.pred.projected_points = { away: 4.6, home: 3.4 }; recL.pred.winner.projected_score = 'NJD 5 - PIT 3';
  const h = show(live, 'team', 'live', recL, { pre: null, live: null, half: recL, live2: null });
  const rows = [...h.matchAll(/<div class="row lbr e-\w" data-fl="([^"]*)" data-li="(\d+)">/g)].map(m => +m[2]), fold = (h.match(/data-act="same" data-k="samelb\|[^"]*"[^>]*><b>Same call<\/b> · (\d+) more need ([^<]*?) too/) || []);
  const inFold = block(h, '<div class="sfb">').match(/data-li="(\d+)"/g) || [];
  check('the Live board: the goals overs (NJD\'s total, the game total, PIT\'s total) under the one with the best chance now — "Same call · 2 more need plenty of goals too"; the moneyline and the shots on their own', fold[1] === '2' && fold[2] === 'plenty of goals' && (h.match(/data-act="same"/g) || []).length === 1, fold.slice(1));
  check('…the folded lines are board rows like the others (data-li): re-priced every second, their % and colour moving with the clock', inFold.length === 2 && rows.length === 5 && S.lbLive.length === 5 && new Set(rows).size === 5 && inFold.every(m => S.lbLive[+m.match(/\d+/)[0]]?.pct > 0), { rows, inFold, L: S.lbLive.map(x => x ? `${x.t.market} ${x.pct}` : null) });
  const seen = S.lbSeen.get('nhl:1');
  check('…and counted as shown on the board (a folded line that later wins is a hit, one that falls under your bar a drop)', !!seen && seen.size === 5, seen && seen.size);
}

// ── 6. display only ──
{
  check('display only: sorted() shows every pick as before (6 team picks), shownOf — what the learner counts as shown — too, and the saved reading is unchanged by drawing it', S.sorted(rec.pred.team_picks).show.length === 6 && S.shownOf(rec.pred).length === 8 && JSON.stringify(rec) === saved0);
}
// ── 7. the report after 1.38 ──
{
  // "Hits (own line)" / "Over 1.5" at 0-0, 18:51 of the 1st — "box labels …,hits,… · why: no box column for the market": Real shows a count
  // with nothing in it yet as a dash or a blank
  const row = v => ({ statValues: [['pts', '0'], ['goal', '0'], ['sog', '1'], ['hits', v], ['blks', '0'], ['toi', '1:09']].map(([label, value]) => ({ label, value })) });
  const vals = ['-', '', null, '0', '2'].map(v => S.propValue(row(v), 'Hits (own line)'));
  check('report: a blank or a dash in a count column the player has is none (0), beside his other numbers; a number as before', vals.join(',') === '0,0,0,0,2', vals);
  const dnp = { statValues: [['sog', '-'], ['hits', '-'], ['toi', '']].map(([label, value]) => ({ label, value })) }, gk = { statValues: [['sv/s', '3/3'], ['ga', '0'], ['toi', '1:09']].map(([label, value]) => ({ label, value })) };
  check('…a row with nothing readable at all (a player who hasn\'t been on), or a row without the column (a goalie\'s), stays unread', S.propValue(dnp, 'Hits') === null && S.propValue(gk, 'Hits') === null);
  // "Game Margin" / "Decided by 5 or fewer - No" — "why: none of the usual checks"
  const names2 = { a: ['MILW', 'Milwaukee Panthers', 'Milwaukee'], h: ['NIU', 'Northern Illinois Huskies', 'Northern Illinois'] };
  const g = { id: 270, sport: 'ncaam', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 58, awayTeamScore: 52, homeTeamScore: 56, awayTeamId: 2459, homeTeamId: 270 };
  const r2 = { at: Date.now() - 60000, kind: 'live', sport: 'ncaam', label: 'MILW @ NIU', names: names2, live: { away: 52, home: 56, period: '2nd', pnum: 2, clock: '10:58' }, frac: 10.97 / 40, fracRaw: 10.97 / 40, pred: { projected_points: { away: 70, home: 76 }, winner: { team: 'NIU' } } };
  Object.assign(S.cur, { game: g, sport: 'ncaam', liveBox: [], livePeriods: [], liveTeamBox: [] });
  const tk = pick => { try { return S.trackPick({ market: 'Game Margin', pick, confidence: 64, team: 'game', counts: 'score' }, false, r2, g, []); } catch (e) { return null; } };
  const lead = tk('No - Decided by 5 or fewer'), tails = ['Decided by 5 or fewer - No', 'Decided by 5 or fewer: No', 'Decided by 5 or fewer (No)', 'Decided by 5 or fewer — No'].map(tk), yes = tk('Decided by 5 or fewer - Yes');
  check('report: "Decided by 5 or fewer - No" is tracked as the No it is — the answer after the question, after a dash, a colon or in brackets — as "No - Decided by 5 or fewer" was', !!lead && tails.every(x => x && x.p === lead.p && x.txt === lead.txt) && /needs 6\+ at the end/.test(lead.txt), tails.map(x => x && x.txt));
  check('…"- Yes" the other way round', !!yes && Math.abs(yes.p + lead.p - 1) < 1e-9 && /needs 5 or fewer at the end/.test(yes.txt), yes && yes.txt);
  check('…and only a margin\'s question is read that way ("Both teams to score - No", "Over 5.5 - No" left as written)', S.ynLast('Both teams to score - No') === 'Both teams to score - No' && S.ynLast('Over 5.5 - No') === 'Over 5.5 - No' && S.ynLast('Winning margin 6 or more: Yes') === 'Yes Winning margin 6 or more');
  // "Total Hits (own line): Over 33.5 — simulated 88.1%, the tracker 71.1%"
  const pred = { team_stats: [{ stat: 'Hits', team: 'COL', value: 21 }, { stat: 'Hits', team: 'NYR', value: 21.5 }] }, n3 = { a: ['COL', 'Avalanche'], h: ['NYR', 'Rangers'] };
  const w1 = S.sgpTsWhy({ market: 'Total Hits (own line)', pick: 'Over 33.5', team: 'game', counts: 'hits', projection: 36 }, pred, n3), w2 = S.sgpTsWhy({ market: 'NYR Hits', pick: 'Over 18.5', team: 'NYR', counts: 'hits', projection: 21.5 }, pred, n3), w3 = S.sgpTsWhy({ market: 'Total Hits', pick: 'Over 33.5', team: 'game', counts: 'hits' }, pred, n3);
  check('report: a team leg set aside says why — the pick\'s own projection against the reading\'s team numbers (36 against 42.5), nothing when they agree, and when the pick has none', w1 === ' — the pick projects 36, the reading\'s team numbers 42.5' && w2 === '' && /has no projection of its own; the reading's team numbers say 42\.5/.test(w3), [w1, w2, w3]);
}
done();
