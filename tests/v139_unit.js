// 1.39 — the same call (the user, after NJD @ PIT 7-4, where the pre-game reading picked one low-scoring game five ways — total Under 5.5,
// the 1st-period under, PIT's team total under, PIT +1.5 and +2.5 — and lost all five: "yes build the same-outcome fold"). Team picks that
// need one outcome of the game show the strongest as a card and the rest folded under it, on the cards, the Live board and Top picks.
//  1. callOf: what each kind of team pick needs (a low-scoring game, plenty of goals, a side, few / plenty of a team number), and what is
//     never folded (props, a margin, overtime, a handicap on a count, one-on-one sports); a + handicap of 1.5+ in a goal / run sport on the
//     side the reading doesn't pick to win needs a low, close game — on the side it picks, and in basketball, it is that side's
//  2. the Team picks cards: NJD @ PIT as read — Total Under 5.5 with "Same call · 2 more need a low-scoring game too", PIT +2.5 and the
//     1st period's Under full cards in the fold (closed); PIT's own Under (it pulls against PIT +2.5), the moneyline and the shots on their
//     own; a click opens it (no re-draw) and it stays open
//  3. the find box: every row flat; props never folded
//  4. Top picks: one a call, the rest counted on it
//  5. the Live board: the same call under the line with the best chance now; the folded lines re-priced every second like the others
//  6. display only: sorted(), the saved reading and what the learner counts are as before
const { load, check, done } = require('./_script');

const S = load(['callOf', 'callFits', 'callTxt', 'sameFold', 'sameHtml', 'predHtml', 'onClick', 'view', 'cur', 'sorted', 'shownOf', 'topPicks', 'topHtml', 'lbBuild', 'lbHtml', '~lbLive', 'lbSeen', 'propValue', 'trackPick', 'whyNoTrack', 'ynLast', 'sgpTsWhy', 'LB_SHOW', 'CSS'],
  { settings: { totalsHigh: false, minConf: 60, auto: true, learn: true, dailyBudget: 3, liveBoard: true } });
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
  const C = (t, r = rec) => S.callOf(t, r), fits = (a, b, r = rec, r2 = r) => S.callFits(C(a, r), C(b, r2));
  const U55 = T('Total Goals', 'Under 5.5', 84), P1 = T('1st Period Total Goals', 'Under 1.5', 75), PITu = T('PIT Team Total Goals', 'Under 2.5', 72, 'PIT'), NJDu = T('NJD Team Total Goals', 'Under 3.5', 70, 'NJD');
  const P25 = T('Puck Line', 'PIT +2.5', 80, 'PIT'), P15 = T('Puck Line', 'PIT +1.5', 70, 'PIT'), ML = T('Moneyline', 'NJD', 65, 'NJD'), N15m = T('Puck Line', 'NJD -1.5', 61, 'NJD'), N15p = T('Puck Line', 'NJD +1.5', 88, 'NJD');
  const NJDo = T('NJD Team Total Goals', 'Over 2.5', 66, 'NJD'), PITo = T('PIT Team Total Goals', 'Over 2.5', 66, 'PIT'), O55 = T('Total Goals', 'Over 5.5', 66), SOG = T('Total Shots on Goal', 'Over 58.5', 70, 'game', 'shots on goal'), NSOG = T('NJD Shots on Goal', 'Over 30.5', 70, 'NJD', 'shots on goal');
  check('callOf / callFits: the game Under folds the 1st period\'s Under, PIT\'s and NJD\'s team-total Unders, PIT +2.5 and +1.5 (the side the reading doesn\'t pick: a low, close game); NJD\'s moneyline, −1.5 and +1.5 go together; the game total Over with each side\'s; the game\'s shots with NJD\'s',
    [P1, PITu, NJDu, P25, P15].every(x => fits(U55, x)) && fits(ML, N15m) && fits(ML, N15p) && fits(O55, NJDo) && fits(O55, PITo) && fits(SOG, NSOG) && C(P25).close === 'h' && !C(U55).close,
    [P1, PITu, NJDu, P25, P15].map(x => fits(U55, x)));
  check('…(1.39 review) never: each side\'s team total together (NJD\'s Under with PIT\'s, NJD\'s Over with PIT\'s), the underdog\'s + handicap with its own Under, a side with the low-scoring call, the Under with an Over, a 1st-period Under with a side\'s total',
    !fits(NJDu, PITu) && !fits(NJDo, PITo) && !fits(P25, PITu) && !fits(PITu, P25) && fits(P25, NJDu) && fits(P25, P15) && !fits(ML, U55) && !fits(U55, O55) && !fits(P1, PITu),
    [fits(NJDu, PITu), fits(NJDo, PITo), fits(P25, PITu), fits(PITu, P25), fits(P25, NJDu), fits(P25, P15), fits(ML, U55), fits(U55, O55), fits(P1, PITu)]);
  const soc = mkRec([], { sport: 'soccer', names: { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] } }); soc.pred.winner.team = 'TOT';
  const FU = T('FUL Total Goals', 'Under 1.5', 76, 'FUL'), FP = T('Asian Handicap', 'FUL +1.5', 71, 'FUL'), BN = T('Both Teams To Score', 'No', 64), TU = T('TOT Total Goals', 'Under 2.5', 66, 'TOT'), GU = T('Total Goals', 'Under 2.5', 70);
  check('…soccer (the review\'s FUL @ TOT, TOT picked): FUL +1.5 never with FUL\'s own Under 1.5 nor both teams to score No (they pull against it), but with the game\'s Under and TOT\'s; BTTS No with the game Under and with FUL\'s Under',
    !fits(FU, FP, soc) && !fits(FP, FU, soc) && !fits(BN, FP, soc) && !fits(FP, BN, soc) && fits(GU, FP, soc) && fits(FP, TU, soc) && fits(GU, BN, soc) && fits(FU, BN, soc),
    [fits(FU, FP, soc), fits(BN, FP, soc), fits(GU, FP, soc), fits(FP, TU, soc), fits(GU, BN, soc), fits(FU, BN, soc)]);
  check('…soccer: a double chance and draw no bet are their side\'s, corners their own count', fits(T('Double Chance', 'TOT or Draw', 70, 'TOT'), T('Draw No Bet', 'TOT', 70, 'TOT'), soc) && C(T('Total Corners', 'Under 9.5', 70, 'game', 'corners'), soc).unit === 'stat corners' && !fits(T('Total Corners', 'Under 9.5', 70, 'game', 'corners'), GU, soc));
  const nba = mkRec([], { sport: 'nba', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] } }); nba.pred.winner.team = 'CLE';
  const H1 = T('1st Half Total', 'Under 116.5', 66), H2 = T('2nd Half Total', 'Under 112.5', 61), GT = T('Total Points', 'Under 228.5', 72), Q1 = T('1st Quarter Spread', 'CLE -1.5', 62, 'CLE'), CML = T('Moneyline', 'CLE', 69, 'CLE'), CSP = T('Spread', 'CLE -6.5', 64, 'CLE');
  check('…basketball (the review\'s IND @ CLE): the 1st half\'s Under never with the 2nd half\'s (each its own stretch), both with the game\'s; a 1st-quarter spread never with the game\'s moneyline, the game\'s spread with it; IND +8.5 is IND\'s, never the low-scoring call',
    !fits(H1, H2, nba) && fits(GT, H1, nba) && fits(H2, GT, nba) && !fits(CML, Q1, nba) && fits(CML, CSP, nba) && C(T('Spread', 'IND +8.5', 72, 'IND'), nba).kind === 'side' && !C(T('Spread', 'IND +8.5', 72, 'IND'), nba).close,
    [fits(H1, H2, nba), fits(GT, H1, nba), fits(CML, Q1, nba), fits(CML, CSP, nba)]);
  const mlb = mkRec([], { sport: 'mlb', names: { a: ['NYY', 'Yankees'], h: ['BOS', 'Red Sox'] } }); mlb.pred.winner.team = 'NYY';
  check('…baseball: NYY\'s strikeouts never with BOS\'s (two pitching staffs); the first five innings\' moneyline never with the game\'s', !fits(T('NYY Strikeouts', 'Over 7.5', 66, 'NYY', 'strikeouts'), T('BOS Strikeouts', 'Over 7.5', 63, 'BOS', 'strikeouts'), mlb) && !fits(T('Moneyline', 'NYY', 64, 'NYY'), T('F5 Moneyline', 'NYY', 62, 'NYY'), mlb) && fits(T('Moneyline', 'NYY', 64, 'NYY'), T('Run Line', 'NYY -1.5', 55, 'NYY'), mlb));
  const never = [T('Game decided by 1 goal or less (incl. OT)', 'Yes', 70), T('Overtime', 'No', 70), T('Corner Handicap', 'LEC +2.5', 70, 'LEC'), T('Moneyline (3-way)', 'Draw', 60), { player: 'Sidney Crosby', market: 'Goals', line: '0.5', pick: 'under', confidence: 80 }];
  const ten = mkRec([], { sport: 'tennis', names: { a: ['C. Alcaraz'], h: ['J. Sinner'] } });
  check('…never folded: a margin, overtime, a handicap on corners, a draw, a player\'s prop, any pick in a one-on-one sport', never.every(t => S.callOf(t, soc) === null && S.callOf(t, rec) === null) && S.callOf(T('Total Games', 'Under 22.5', 70), ten) === null, never.map(t => JSON.stringify(C(t, soc))));
  check('…in words: "a low-scoring, close game", "plenty of goals", "NJD to come through", "plenty of shots on goal", "few corners"', S.callTxt(C(P25), rec) === 'a low-scoring, close game' && S.callTxt(C(O55), rec) === 'plenty of goals' && S.callTxt(C(ML), rec) === 'NJD to come through' && S.callTxt(C(SOG), rec) === 'plenty of shots on goal' && S.callTxt(C(T('Total Corners', 'Under 9.5', 70, 'game', 'corners'), soc), soc) === 'few corners', [S.callTxt(C(P25), rec), S.callTxt(C(O55), rec), S.callTxt(C(ML), rec), S.callTxt(C(SOG), rec)]);
}

// ── 2. the Team picks cards ──
const saved0 = JSON.stringify(rec);
const pre = show(null);
{
  const cards = pre.split('<div class="row').slice(1).filter(r => !/class="rk"/.test(r.split('<div class="pick">')[0]));
  const fold = (pre.match(/<div class="sfd"><button class="rkh" data-act="same" data-k="([^"]*)" aria-expanded="false"><b>Same call<\/b> · (\d+) more need ([^<]*?) too — they win or lose with this one<span class="cv"><\/span><\/button><div class="sfb">/) || []);
  check('the cards: Total Under 5.5 (84%, the strongest of the low-scoring call) carries "Same call · 2 more need a low-scoring game too — they win or lose with this one", closed (review: "close" only when every pick in it needs a close game)', fold[2] === '2' && fold[3] === 'a low-scoring game' && /Total Goals<\/span><b>Under 5\.5<\/b>[\s\S]*?<div class="sfd">/.test(pre), fold.slice(1));
  const sfb = block(pre, '<div class="sfb">'), inFold = ['PIT +2.5', '1st Period Total Goals'].map(w => sfb.indexOf(w)), confs = [...sfb.matchAll(/<span class="conf [^"]*">(\d+)%<\/span>/g)].map(m => +m[1]).slice(0, 3);
  check('…in the fold, full cards, strongest first: PIT +2.5 (80), the 1st period under (75) — each with its own Why and its own risk fold; never PIT\'s own Under (the review: it pulls against PIT +2.5 — every pick in a fold fits every other)', inFold.every(i => i >= 0) && confs.join() === '80,75' && !/PIT Team Total Goals/.test(sfb) && (sfb.match(/data-act="risk"/g) || []).length >= 2 && (sfb.match(/<span class="wl">Why<\/span>/g) || []).length >= 2, confs);
  check('…PIT\'s total under, the moneyline (NJD\'s) and the shots over (plenty of shots) are cards of their own; no other fold', /PIT Team Total Goals<\/span><b>(PIT )?Under 2\.5<\/b>/.test(pre) && /Moneyline<\/span><b>NJD<\/b>/.test(pre) && /Total Shots on Goal<\/span><b>Over 58\.5<\/b>/.test(pre) && (pre.match(/data-act="same"/g) || []).length === 1 && cards.length === 6, cards.length);
  const key = fold[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'), keys = JSON.parse(key), click = k => { const box = { classList: { on: null, toggle(c, v) { this.on = v; } } }; const el = { dataset: { act: 'same', k }, closest: () => box, setAttribute() {} }; S.onClick({ target: { closest: () => el } }); return box.classList.on; };
  const opened = click(key), again = show(null);
  check('…a click opens it with no re-draw, and a re-draw (a live re-draw) keeps it open; a second click folds it', opened === true && keys.length === 3 && keys.every(k => S.view.sameOpen.has(k)) && /<div class="sfd open"><button class="rkh" data-act="same" data-k="[^"]*" aria-expanded="true">/.test(again) && click(key) === false && !keys.some(k => S.view.sameOpen.has(k)), [...S.view.sameOpen]);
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
  const top = S.topPicks(rec.pred, 5, rec, true), h = text(S.topHtml(rec.pred, rec));
  check('Top picks: one a call — Under 5.5 (+3: each needs a low-scoring game — no claim there that they win or lose together, so PIT\'s own Under is counted too), the shots over, the moneyline and the two props; never PIT +2.5 / the 1st period / PIT\'s total beside Under 5.5; "close" only when every pick counted is (review)', top.length === 5 && top.filter(x => x.call?.unit === 'score' && x.call.dir === 'low').length === 1 && top.find(x => x.call?.unit === 'score' && x.call.dir === 'low').same === 3 && /Same call · 3 more picks need a low-scoring game too/.test(h) && !/PIT \+2\.5|1st Period|PIT Team Total/.test(h), top.map(x => `${x.t.market} ${x.alt ? x.t.alt_pick : x.t.pick}`).join(' | '));
}

// ── 5. the Live board ──
{
  const live = { id: 1, sport: 'nhl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 54, awayTeamScore: 3, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2 };
  const recL = mkRec([T('Moneyline', 'NJD', 70, 'NJD'), T('NJD Team Total Goals', 'Over 3.5', 66, 'NJD'), T('Total Goals', 'Over 5.5', 64), T('PIT Team Total Goals', 'Over 2.5', 62, 'PIT'), T('Total Shots on Goal', 'Over 58.5', 75, 'game', 'shots on goal')],
    { kind: 'half', at: Date.now() - 5 * 60000, live: { away: 3, home: 2, period: '2nd', pnum: 2, clock: '8:54' }, frac: 0.4817, fracRaw: 0.4817 });
  recL.pred.projected_points = { away: 4.6, home: 3.4 }; recL.pred.winner.projected_score = 'NJD 5 - PIT 3';
  const h = show(live, 'team', 'live', recL, { pre: null, live: null, half: recL, live2: null });
  // (1.84.24, the owner, Dec 25 2026, one line everywhere: the Spread tile's line — NJD +1.5, no reading's own here — is on the list too, the moneyline
  //  folded under it: a sixth row, a second fold; the goals' fold is the one asked)
  const FH = (h.split(/(?=<div class="sfd)/).find(x => /plenty of goals/.test(x.slice(0, 700))) || '');
  const rows = [...h.matchAll(/<div class="row lbr e-\w" data-fl="([^"]*)" data-li="(\d+)">/g)].map(m => +m[2]), fold = (FH.match(/data-act="same" data-k="\[&quot;samelb\|[^"]*"[^>]*><b>Same call<\/b> · (\d+) more needs? ([^<]*?) too/) || []);
  const inFold = block(FH, '<div class="sfb">').match(/data-li="(\d+)"/g) || [];
  check('the Live board: NJD\'s total Over under the game total Over 5.5, the one with the best chance now — "Same call · 1 more needs plenty of goals too"; PIT\'s total Over its own (each side\'s total fits the game\'s, never the other side\'s — and every line in a fold fits every other); the moneyline and the shots on their own', fold[1] === '1' && fold[2] === 'plenty of goals' && (h.match(/data-act="same"/g) || []).length === 2 && /it wins or loses with this one|to come through/.test(h), [fold.slice(1), (h.match(/data-act="same"/g) || []).length]);
  check('…the folded line is a board row like the others (data-li): re-priced every second, its % and colour moving with the clock', inFold.length === 1 && rows.length === 7 /* (1.84.44, the owner, Dec 25 2026: "One line everywhere": the total's other call, named on the tile, is a card too) */ && S.lbLive.length === 7 && new Set(rows).size === 7 && inFold.every(m => S.lbLive[+m.match(/\d+/)[0]]?.pct > 0), { rows, inFold, L: S.lbLive.map(x => x ? `${x.t.market} ${x.pct}` : null) });
  const seen = S.lbSeen.get('nhl:1');
  check('…and counted as shown on the board (a folded line that later wins is a hit, one that falls under your bar a drop)', !!seen && seen.size === 7, seen && seen.size);
}

// ── 5b. (1.39 review) the board's "and N more" counts the lines left off, folds included; a folded card that won keeps its own colours ──
{
  const live = { id: 1, sport: 'nhl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 54, awayTeamScore: 3, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2 };
  const recL = mkRec([T('Moneyline', 'NJD', 70, 'NJD'), T('NJD Team Total Goals', 'Over 3.5', 66, 'NJD'), T('Total Goals', 'Over 5.5', 64), T('PIT Team Total Goals', 'Over 2.5', 62, 'PIT')],
    { kind: 'half', at: Date.now() - 5 * 60000, live: { away: 3, home: 2, period: '2nd', pnum: 2, clock: '8:54' }, frac: 0.4817, fracRaw: 0.4817 });
  recL.pred.projected_points = { away: 4.6, home: 3.4 };
  const keep = S.LB_SHOW.team; S.LB_SHOW.team = 1;
  let h = ''; try { h = show(live, 'team', 'live', recL, { pre: null, live: null, half: recL, live2: null }); } finally { S.LB_SHOW.team = keep; }
  const drawn = (h.match(/data-li="\d+"/g) || []).length, more = +(/and (\d+) more at your bar/.exec(h) || [])[1];
  check('1.51 ("show everything"): the board is never cut — every line drawn, a head\'s folded lines too, no "and N more at your bar"', drawn === 6 /* (1.84.24: the Spread tile's line with them; 1.84.44: and the total's other call) */ && !Number.isFinite(more) && !/more at your bar/.test(h), { drawn, more });
  check('a folded card that won keeps its own colours under a head that lost: the lost card\'s dim pick reaches only its own pick (.row.s-lost > .pick b), never the cards in its fold', /\.row\.s-lost > \.pick b \{ color: var\(--dim\); \}/.test(S.CSS) && !/\.row\.s-lost \.pick b/.test(S.CSS));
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
// ── 8. the second review ──
{
  const C = (t, r = rec) => S.callOf(t, r);
  const nba = mkRec([], { sport: 'nba', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] } }); nba.pred.winner.team = 'CLE';
  // (1) a bare Yes / No answers its question: never the side betOf reads from the team, only a total the Total tile reads as Over / Under, or BTTS
  const yn1 = C(T('PIT Team Total Over 3.5?', 'No', 72, 'PIT')), yn2 = C(T('Total Goals Over 5.5?', 'No', 84)), yn3 = C(T('Total Goals 6+?', 'Yes', 70)), yn4 = C(T('CLE -9.5 (win by 10+)?', 'No', 70, 'CLE'), nba), yn5 = C(T('Will CLE win?', 'Yes', 70, 'CLE'), nba), yn6 = C(T('Both Teams To Score', 'No', 64));
  check('review: a bare No on "PIT Team Total Over 3.5?" is PIT\'s low total — never "PIT to come through" beside PIT −1.5; "Total Goals Over 5.5?" · No the game\'s low-scoring call, "Total Goals 6+?" · Yes plenty of goals; a No on CLE −9.5 or a Yes on "Will CLE win?" no call; both teams to score No as before',
    yn1?.kind === 'tot' && yn1.dir === 'low' && yn1.who === 'h' && !S.callFits(yn1, C(T('Puck Line', 'PIT -1.5', 62, 'PIT'))) && yn2?.kind === 'tot' && yn2.dir === 'low' && yn2.who === 'game' && yn3?.dir === 'high' && yn4 === null && yn5 === null && yn6?.btts === true && yn6.dir === 'low',
    [yn1, yn2, yn3, yn4, yn5].map(x => JSON.stringify(x)));
  const recQ = mkRec([T('Moneyline', 'NJD', 65, 'NJD'), T('Puck Line', 'PIT +2.5', 80, 'PIT'), T('Total Goals Over 5.5?', 'No', 84), T('1st Period Total Goals', 'Under 1.5', 75), T('PIT Team Total Goals', 'Under 2.5', 72, 'PIT')]);
  const hq = show(null, 'team', 'pre', recQ), fq = (hq.match(/<b>Same call<\/b> · (\d+) more need ([^<]*?) too/) || []);
  check('…the NJD @ PIT reading as Real words it ("Total Goals Over 5.5?" · No 84%): its low-scoring call heads the fold — 2 more (PIT +2.5, the 1st period) need a low-scoring game too', fq[1] === '2' && fq[2] === 'a low-scoring game' && /Total Goals Over 5\.5\?<\/span><b>[^<]*No<\/b>[\s\S]*?<div class="sfd">/.test(hq), fq.slice(1));
  // (2) a fold's words: "close" only when every pick in it needs a close game
  const P25 = T('Puck Line', 'PIT +2.5', 80, 'PIT'), P15 = T('Puck Line', 'PIT +1.5', 70, 'PIT'), U55 = T('Total Goals', 'Under 5.5', 66), PITu = T('PIT Team Total Goals', 'Under 2.5', 64, 'PIT');
  const f1 = S.sameFold([P25, P15], t => t, () => rec), f2 = S.sameFold([P25, U55, PITu], t => t, () => rec);
  check('…a fold\'s words: PIT +2.5 with PIT +1.5 "a low-scoring, close game"; PIT +2.5 with the game Under "a low-scoring game" (the Under needs no close game); PIT\'s own Under never in a fold with PIT +2.5 (every pick in a fold fits every other)',
    f1.length === 1 && S.callTxt(f1[0].call, rec) === 'a low-scoring, close game' && f2.length === 2 && f2[0].same.length === 1 && S.callTxt(f2[0].call, rec) === 'a low-scoring game' && f2[1].pick === 'Under 2.5', [S.callTxt(f1[0].call, rec), f2.length, S.callTxt(f2[0].call, rec)]);
  const regs = S.sameFold([T('Regulation Total Goals', 'Under 5.5', 70), T('PIT Regulation Total Goals', 'Under 2.5', 66, 'PIT')], t => t, () => rec), soc = mkRec([], { sport: 'soccer', names: { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] } });
  check('…its words never the rest of a market\'s name: regulation\'s and 90 minutes\' goals are "a low-scoring game" / "plenty of goals", a team number by its own name ("few corners", "few bookings") — never "few regulation", "few cor"',
    regs.length === 1 && S.callTxt(regs[0].call, rec) === 'a low-scoring game' && S.callTxt(C(T('Total Goals 90 Minutes', 'Over 2.5', 70), soc), soc) === 'plenty of goals' && S.callTxt(C(T('Total Corners', 'Under 9.5', 70, 'game', 'other'), soc), soc) === 'few corners' && S.callTxt(C(T('Total Bookings', 'Under 4.5', 70, 'game', 'other'), soc), soc) === 'few bookings',
    [S.callTxt(regs[0]?.call, rec), S.callTxt(C(T('Total Goals 90 Minutes', 'Over 2.5', 70), soc), soc), S.callTxt(C(T('Total Corners', 'Under 9.5', 70, 'game', 'other'), soc), soc), S.callTxt(C(T('Total Bookings', 'Under 4.5', 70, 'game', 'other'), soc), soc)]);
  const nbaW = mkRec([], { sport: 'nba', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] } });
  check('…(verify) a total named its own way by the market\'s words: "Total Field Goals Made" is "few field goals made", never "few field made"', S.callTxt(C(T('Total Field Goals Made', 'Under 80.5', 66), nbaW), nbaW) === 'few field goals made', S.callTxt(C(T('Total Field Goals Made', 'Under 80.5', 66), nbaW), nbaW));
  // (3) a rest-of-the-game bet is its own stretch — from its reading's moment
  const recH = mkRec([], { kind: 'half', live: { away: 3, home: 0, period: '2nd', pnum: 2, clock: '20:00' }, frac: 0.5, fracRaw: 0.5 });
  const rML = C(T('Rest of the Game Moneyline', 'NJD', 62, 'NJD'), recH), rPL = C(T('Rest of Game Puck Line', 'NJD -1.5', 58, 'NJD'), recH), ML = C(T('Moneyline', 'NJD', 66, 'NJD'));
  check('…a rest-of-the-game moneyline (the halftime reading, at 3-0) is its own stretch (from the half on) — never folded under the game\'s moneyline ("it wins or loses with this one": NJD can lose the rest 1-2 and win 4-2); with the same reading\'s rest-of-the-game puck line it is',
    String(rML?.w) === '0.5,1' && !S.callFits(ML, rML) && !S.callFits(rML, ML) && S.callFits(rML, rPL), [rML, rPL].map(x => JSON.stringify(x)));
  // (4) a settled line never heads a fold nor goes into one
  const preS = mkRec([T('1st Period Total Goals', 'Under 1.5', 85), T('Total Goals', 'Under 5.5', 80), T('Moneyline', 'NJD', 66, 'NJD')]);
  const gS = { id: 1, sport: 'nhl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 19, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 0, awayTeamId: 1, homeTeamId: 2 };
  const per = [{ label: '1st', awayTeamScore: 2, homeTeamScore: 0, sequence: 1 }, { label: '2nd', awayTeamScore: 0, homeTeamScore: 0, sequence: 2 }, { label: '3rd', awayTeamScore: null, homeTeamScore: null, sequence: 3 }];
  Object.assign(S.cur, { data: preS, preds: { pre: preS, live: null, half: null, live2: null }, game: gS, sport: 'nhl', phase: 'done', key: 'nhl:1', liveBox: [], livePeriods: per, liveTeamBox: [], liveInjuries: [] });
  S.view.tab = 'team'; S.view.userTab = true; S.view.lmode = 'pre';
  const hs = String(S.predHtml()), tops = S.topPicks(preS.pred, 5, preS, true), u55 = tops.find(x => x.t.market === 'Total Goals');
  check('…at 2-0 in the 2nd: the 1st period\'s Under 1.5 (lost) is a card of its own — the open game Under 5.5 never folded under it ("it wins or loses with this one"), and in Top picks the open Under keeps its place, never counted on the lost one',
    !/data-act="same"/.test(hs) && /1st Period Total Goals<\/span><b>Under 1\.5<\/b>/.test(hs) && /Total Goals<\/span><b>Under 5\.5<\/b>/.test(hs) && !!u55 && !tops.some(x => x.same), tops.map(x => `${x.t.market} ${x.t.pick}${x.same ? ` +${x.same}` : ''}`));
  // (5) the Live board's fold keeps its open state by its lines: the head (the best chance now) can change
  S.view.sameOpen.clear();
  const call = { kind: 'tot', unit: 'score', dir: 'low', who: 'game', w: [0, 1] }, k1 = 'samelb|nhl:1|total|score|game|under', k2 = 'samelb|nhl:1|total|score|h|under';
  const was = S.sameHtml({ same: [{}], call }, [k1, k2], rec, () => ''), dk = (/data-k="([^"]*)"/.exec(was) || [])[1].replace(/&quot;/g, '"');
  const el = { dataset: { act: 'same', k: dk }, closest: () => null, setAttribute() {} }; S.onClick({ target: { closest: () => el } });
  const swapped = S.sameHtml({ same: [{}], call }, [k2, k1], rec, () => ''), other = S.sameHtml({ same: [{}], call }, [k2, 'samelb|nhl:1|another'], rec, () => '');
  check('…the Live board: a fold opened stays open when its lines trade places (PIT\'s Under the best chance now, the game Under in its fold) — kept by each line\'s question, never the head\'s call; a fold that holds one of them is open too',
    /<div class="sfd open">/.test(swapped) && /<div class="sfd open">/.test(other) && S.view.sameOpen.has(k1) && S.view.sameOpen.has(k2), [...S.view.sameOpen]);
  S.view.sameOpen.clear();
  // (verify) the answer with the side after it is the answer too; New Orleans' key is a side
  const nfl = mkRec([], { sport: 'nfl', names: { a: ['NO', 'Saints'], h: ['ATL', 'Falcons'] } }); nfl.pred.winner.team = 'NO';
  const yk = C(T('PIT Team Total Over 3.5?', 'No (PIT)', 72, 'PIT')), nk = C(T('Spread', 'NO -3.5', 66, 'NO'), nfl);
  check('…"No (PIT)" on "PIT Team Total Over 3.5?" is PIT\'s low total, as a bare No; "NO −3.5" is New Orleans\' spread, never an answer', yk?.kind === 'tot' && yk.dir === 'low' && yk.who === 'h' && nk?.kind === 'side' && nk.side === 'a', [yk, nk].map(x => JSON.stringify(x)));
  // (6) the report fixes, reviewed: a dash is 0 only once he has been on; a margin joined to another question is never settled on the margin alone
  const row = kv => ({ statValues: Object.entries(kv).map(([label, value]) => ({ label, value })) });
  check('review: a dash is none only for a player who has been on (minutes or ice time above 0) — a backup goalie listed who never played ("sv/s" -, ga 0, toi blank), an unused sub (min 0) stay unread, left to the review\'s void',
    S.propValue(row({ 'sv/s': '-', ga: '0', 'sv%': '-', toi: '' }), 'Saves') === null && S.propValue(row({ min: '0', goal: '0', chance: '-', pass: '-' }), 'Shots') === null && S.propValue(row({ min: '12', goal: '0', chance: '-', pass: '8/10' }), 'Shots') === 0,
    [S.propValue(row({ 'sv/s': '-', ga: '0', 'sv%': '-', toi: '' }), 'Saves'), S.propValue(row({ min: '0', goal: '0', chance: '-' }), 'Shots'), S.propValue(row({ min: '12', goal: '0', chance: '-', pass: '8/10' }), 'Shots')]);
  const gF = { id: 270, sport: 'ncaam', status: 'final', period: 2, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 60, homeTeamScore: 75, awayTeamId: 2459, homeTeamId: 270 };
  const rF = { at: Date.now() - 3 * 3600000, kind: 'pre', sport: 'ncaam', label: 'MILW @ NIU', names: { a: ['MILW', 'Milwaukee'], h: ['NIU', 'Northern Illinois'] }, live: null, frac: 1, fracRaw: 1, pred: { projected_points: { away: 66, home: 72 }, winner: { team: 'NIU' } } };
  Object.assign(S.cur, { game: gF, sport: 'ncaam', liveBox: [], livePeriods: [], liveTeamBox: [] });
  const tc = (market, pick) => { try { return S.trackPick({ market, pick, confidence: 60, team: 'game', counts: 'score' }, false, rF, gF, []); } catch { return null; } };
  const combo = [tc('Winning Margin & Total', 'Winning margin 6+ & Over 140.5 - Yes'), tc('Winning Margin & Total', 'Yes - Winning margin 6+ & Over 140.5'), tc('Game Margin', 'Decided by 10 or more and BTTS - Yes')], plain = tc('Game Margin', 'Winning margin 6 or over - Yes');
  check('…a margin question joined to another ("Winning margin 6+ & Over 140.5", "… and BTTS") is never settled on the margin alone — the answer after it or before it (60-75: 15 apart, 135 in all); "6 or over" is the margin\'s own words',
    combo.every(x => !x || !x.done) && plain?.done === 'won' && S.ynLast('Winning margin 6+ & Over 140.5 - Yes') === 'Winning margin 6+ & Over 140.5 - Yes', [...combo, plain].map(x => x && `${x.done || ''} ${x.txt}`));
  const n3 = { a: ['COL', 'Avalanche'], h: ['NYR', 'Rangers'] }, pr = { team_stats: [{ stat: 'Hits', team: 'COL', value: 21 }, { stat: 'Hits', team: 'NYR', value: 21.5 }] };
  check('…a combo note reads a team pick\'s side as the tracker does — "NYR Hits" with an empty team field is NYR\'s (21.5 against 21.5: nothing to say), never the game\'s 42.5', S.sgpTsWhy({ market: 'NYR Hits', pick: 'Over 18.5', team: '', counts: 'hits', projection: 21.5 }, pr, n3) === '' && S.sgpTsWhy({ market: 'NYR Hits', pick: 'Over 18.5', counts: 'hits', projection: 21.5 }, pr, n3) === '');
}
done();
