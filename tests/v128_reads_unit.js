// 1.28 (unit "reads") — the reading's yes/no chances: graded right, and checked against the reading's own projected score.
//  - FUL @ TOT: Real calls Tottenham "Spurs", so "Tottenham to score in the 1st half" named no side the reading knew and the final box
//    graded it as "a goal in the 1st half" (yes — FUL scored), against the review's right "no" ("A yes/no read was graded two ways …
//    the box was used"). Now a one-side question whose wording keeps a word that could be a team the names don't know is the review's
//    (READ_SIDED / readUnnamed), a side-dependent disagreement is left ungraded, the team pages' full names reach d.names, and each read
//    carries its side in a `team` field.
//  - The same reading's "both teams to score 52%" beside its projected FUL 1.3 – TOT 0.8 (36–40% before kick-off): each read is now
//    priced from the reading's own projected score (stampReads → own / own_q / own_c), the problem log notes a chance that doesn't fit
//    (auditPred), and the Projections tab shows "From its score" beside each chance.
// Box shapes are Real's own: soccer period rows "H1" / "H2", metadata.scorers.redCards, NHL pp% × ppo, MLB innings 1…9 plus "H" / "E" and
// the team box's hr.
const { load, check, done } = require('./_script');

const store = { settings: { minConf: 60, learn: true, apiKey: 'test' } };
const S = load(['readTruth', 'readSettledAt', 'readMoment', 'readKind', 'readUnnamed', 'readSide', 'readWho', 'nameWordSide', 'finalFacts', 'gradeReads', 'gradeTables', 'tablesHtml',
  'readAsPicks', 'readPrice', 'stampReads', 'readFit', 'readScoreTxt', 'momentGame', 'liveBase', 'trackPick0', 'auditPred', 'gameProjHtml', 'withRefs', 'brief', 'goalsModel',
  'READING_SYSTEM', 'READING_SCHEMA', 'READING_HINT', 'diag', 'cur', 'CSS'], store);
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const per = (rows, labels) => rows.map(([a, h], i) => ({ sequence: i + 1, awayTeamScore: a, homeTeamScore: h, label: labels ? labels[i] : ['1st', '2nd', '3rd', '4th', 'OT'][i] }));
const g = (a, h, more = {}) => ({ id: 9, awayTeamId: 10, homeTeamId: 20, awayTeamScore: a, homeTeamScore: h, status: 'final', ...more });
const FT = { a: ['FUL', 'Fulham'], h: ['TOT', 'Spurs'] }; // what the reading knew: the game's key and Real's short name
const notes = re => Object.values(S.diag.items).filter(x => re.test(x.kind));
const clearNotes = () => { for (const k of Object.keys(S.diag.items)) delete S.diag.items[k]; };

// ---- 1. the user's case: FUL won 1-0, FUL's goal in the 1st half, Spurs didn't score
const ful = S.finalFacts('soccer', g(1, 0), { gameBoxScore: { periods: per([[1, 0], [0, 0]], ['H1', 'H2']), teamBoxScores: [] }, metadata: { scorers: { goals: { away: [{ minutes: ["23'"] }], home: [] }, redCards: { away: [], home: [{ minutes: ["61'"] }] } } } }, FT, null);
{
  const T = (m, team) => S.readTruth(m, 'soccer', ful, team);
  check('FUL @ TOT: "Tottenham to score in the 1st half" — Tottenham is no name the reading knew: the box leaves it to the review (it said yes before)', T('Tottenham to score in the 1st half') === null && S.readUnnamed('Tottenham to score in the 1st half', 'soccer', FT) === 'tottenham', S.readUnnamed('Tottenham to score in the 1st half', 'soccer', FT));
  check('…with the reading\'s own team field (TOT) the box reads it as TOT\'s: no', T('Tottenham to score in the 1st half', 'TOT') === false);
  check('…a team field "game" while the wording keeps a word that could be a side: still the review\'s', T('Tottenham to score in the 1st half', 'game') === null);
  check('…a team field that names the other side from the wording\'s: the review\'s', T('Spurs to score in the 1st half', 'FUL') === null && T('Spurs to score in the 1st half', 'TOT') === false);
  check('the game-wide wordings are still the box\'s: a goal in the 1st half yes (four wordings), goals in both halves no', ['Goal in the 1st half', '1st half goal', 'Will there be a goal in the 1st half?', 'A goal in the first half'].every(m => T(m) === true) && T('Goals in both halves') === false);
  check('Tottenham in both halves / to keep a clean sheet / clean sheet for Tottenham / red card — all the review\'s', ['Tottenham to score in both halves', 'Tottenham to keep a clean sheet', 'Clean sheet for Tottenham', 'Tottenham red card'].every(m => T(m) === null));
  check('…while Spurs (a name it knows) are read as theirs: Spurs clean sheet no, Spurs red card yes (Real\'s scorers list one), FUL clean sheet yes', T('Spurs clean sheet') === false && T('Spurs red card') === true && T('FUL clean sheet') === true && T('a red card') === true);
  check('the side read from a word of a side\'s full name (Tottenham of "Tottenham Hotspur"), never from a word both share', S.nameWordSide('Tottenham to score', { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham Hotspur'] }) === 'h' && S.nameWordSide('United to score', { a: ['MUN', 'Manchester United'], h: ['NEW', 'Newcastle United'] }) === null && S.readSide('Fulham or Tottenham', { a: ['Fulham'], h: ['Tottenham Hotspur'] }) === null);
  check('…so with the team page\'s name in the names, "Tottenham to score in the 1st half" is TOT\'s: no', S.readTruth('Tottenham to score in the 1st half', 'soccer', { ...ful, names: { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham Hotspur', 'Spurs'] } }) === false);
}
// ---- 2. direction fixes: win to nil needs the win, "to be shut out" is the side's own 0, a bare "X shut out" reads either way
{
  const nil = S.finalFacts('soccer', g(0, 0), { gameBoxScore: { periods: per([[0, 0], [0, 0]], ['H1', 'H2']), teamBoxScores: [] } }, FT, null);
  check('0-0: FUL to win to nil no, TOT to win to nil no (both kept clean sheets, nobody won)', S.readTruth('FUL to win to nil', 'soccer', nil) === false && S.readTruth('TOT to win to nil', 'soccer', nil) === false && S.readTruth('FUL clean sheet', 'soccer', nil) === true);
  check('either side to win to nil: 0-0 no, 1-0 yes', S.readTruth('Either side to win to nil', 'soccer', nil) === false && S.readTruth('Either side to win to nil', 'soccer', ful) === true);
  check('FUL to keep a clean sheet (1-0) yes; a clean sheet (either side) yes', S.readTruth('FUL to keep a clean sheet', 'soccer', ful) === true && S.readTruth('a clean sheet', 'soccer', ful) === true);
  const HN = { a: ['BOS', 'Bruins'], h: ['CHI', 'Blackhawks'] }, hk = S.finalFacts('nhl', g(0, 3), { gameBoxScore: { periods: per([[0, 1], [0, 1], [0, 1]], ['1st', '2nd', '3rd']), teamBoxScores: [{ teamId: 10, statValues: sv({ sog: 25, 'pp%': 0, ppo: 3 }) }, { teamId: 20, statValues: sv({ sog: 33, 'pp%': 50, ppo: 2 }) }] } }, HN, null);
  check('NHL CHI 3-0 BOS: "BOS to be shut out" yes (BOS kept to 0), "CHI shutout" yes, "CHI to be shut out" no', S.readTruth('BOS to be shut out', 'nhl', hk) === true && S.readTruth('CHI shutout', 'nhl', hk) === true && S.readTruth('CHI to be shut out', 'nhl', hk) === false);
  check('…"Bruins shut out" could be either way round: the review\'s', S.readTruth('Bruins shut out', 'nhl', hk) === null);
  check('…power-play goal: CHI yes (50% of 2), a power-play goal yes; "B\'s power-play goal" (no name it knows) the review\'s', S.readTruth('CHI power-play goal', 'nhl', hk) === true && S.readTruth('a power-play goal', 'nhl', hk) === true && S.readTruth("B's power-play goal", 'nhl', hk) === null);
  const YN = { a: ['NYY', 'Yankees'], h: ['BOS', 'Red Sox'] }, inn = [[0, 2], [0, 0], [1, 0], [0, 0], [0, 1], [0, 0], [2, 0], [0, 0], [0, 0]].map(([a, h], i) => ({ sequence: i + 1, awayTeamScore: a, homeTeamScore: h, label: i + 1 })).concat([{ label: 'H', awayTeamScore: 7, homeTeamScore: 6 }, { label: 'E', awayTeamScore: 0, homeTeamScore: 1 }]);
  const bb = S.finalFacts('mlb', g(3, 3, { awayTeamScore: 3, homeTeamScore: 3 }), { gameBoxScore: { periods: inn, teamBoxScores: [{ teamId: 10, statValues: sv({ 'h/ab': '7/33', hr: 1 }) }, { teamId: 20, statValues: sv({ 'h/ab': '6/31', hr: 0 }) }] } }, YN, null);
  check('baseball (Real\'s innings with H / E rows): a run in the 1st yes; Yankees in the 1st no, Red Sox yes; "Bombers to score in the 1st inning" the review\'s', S.readTruth('a run in the 1st inning', 'mlb', bb) === true && S.readTruth('Yankees to score in the 1st inning', 'mlb', bb) === false && S.readTruth('Red Sox to score in the 1st inning', 'mlb', bb) === true && S.readTruth('Bombers to score in the 1st inning', 'mlb', bb) === null);
  check('…home runs: a home run yes, Yankees home run yes, Red Sox no, "Bronx Bombers home run" the review\'s', S.readTruth('a home run', 'mlb', bb) === true && S.readTruth('Yankees home run', 'mlb', bb) === true && S.readTruth('Red Sox home run', 'mlb', bb) === false && S.readTruth('Bronx Bombers home run', 'mlb', bb) === null);
}
// ---- 3. box against review
{
  clearNotes();
  const pred = { market_reads: [{ market: 'Tottenham to score in the 1st half', probability: 30, basis: 'x' }, { market: 'both teams to score', probability: 52, basis: 'x' }, { market: 'Spurs to score in the 1st half', probability: 30, basis: 'x' }, { market: 'a goal in the 1st half', probability: 70, basis: 'x' }, { market: 'Tottenham to score in the 1st half', team: 'TOT', probability: 30, basis: 'x' }] };
  const reviewed = [{ ref: 'M1', result: 'no', actual: 'H1 finished 1-0, Spurs did not score' }, { ref: 'M2', result: 'yes', actual: 'mistaken' }, { ref: 'M3', result: 'yes', actual: 'mistaken' }, { ref: 'M4', result: 'no', actual: 'mistaken' }, { ref: 'M5', result: 'no', actual: 'Spurs did not score' }];
  const R = S.gradeReads(pred, 'soccer', ful, reviewed), by = R.map(x => `${x.result}/${x.by}`);
  check('the user\'s report line can\'t happen again: "Tottenham to score in the 1st half" is no (the review\'s), never yes by the box', by[0] === 'no/review' && !notes(/graded two ways/).some(x => /Tottenham/.test(x.detail)), by);
  check('a question that needs no side: the box still wins (both teams to score: no) and the note reads as before', by[1] === 'no/box' && notes(/graded two ways/).some(x => /^soccer "both teams to score": the final box says no, the review said yes \(mistaken\) — the box was used$/.test(x.detail)), notes(/graded two ways/).map(x => x.detail));
  check('a side the box read (Spurs → TOT) and the review read otherwise: left ungraded, and the note says how the box read it', by[2] === 'unknown/disputed' && notes(/graded two ways/).some(x => /^soccer "Spurs to score in the 1st half": the final box \(as about TOT\) says no, the review said yes \(mistaken\) — left ungraded$/.test(x.detail)));
  check('a one-side kind worded for either side: the box wins, said "as about either side"', by[3] === 'yes/box' && notes(/graded two ways/).some(x => /^soccer "a goal in the 1st half": the final box \(as about either side\) says yes, the review said no \(mistaken\) — the box was used$/.test(x.detail)));
  check('with the team field the box reads TOT and agrees with the review: no, no note', by[4] === 'no/box' && notes(/graded two ways/).length === 3, by[4]);
  const T = S.gradeTables({ pred, names: FT, frac: 1, fracRaw: 1, sport: 'soccer' }, 'soccer', g(1, 0), { gameBoxScore: { periods: per([[1, 0], [0, 0]], ['H1', 'H2']), teamBoxScores: [] } }, null, reviewed, false), html = S.tablesHtml(T, { names: FT, sport: 'soccer' });
  check('the Results tab says how many were read two ways and left ungraded', /1 more read one way by the final box and another by the review — left ungraded/.test(html), (html.match(/<div class="dim small">[^<]*<\/div>/g) || []).join(' '));
  // readSettledAt at an in-game reading's moment (FUL 1-0)
  const M = S.readMoment({ live: { away: 1, home: 0, pnum: 2 }, names: FT, halfScore: [1, 0] }, 'soccer');
  check('settled at an in-game moment: "Spurs clean sheet" at FUL 1-0 yes; "Tottenham clean sheet" (no name it knows) not taken as settled — the review\'s verdict stands', S.readSettledAt('Spurs clean sheet', 'soccer', M) === true && S.readSettledAt('Tottenham clean sheet', 'soccer', M) === false && S.readSettledAt('Tottenham clean sheet', 'soccer', M, 'TOT') === true);
  check('…"FUL to be shut out" at FUL 1-0 is settled (FUL has scored); "TOT to be shut out" is not', S.readSettledAt('FUL to be shut out', 'soccer', M) === true && S.readSettledAt('TOT to be shut out', 'soccer', M) === false);
}
// ---- 4. d.names: the team page's full name and the game's short one both reach the names (no new request)
{
  const game = { id: 5, sport: 'soccer', status: 'scheduled', awayTeamId: 10, homeTeamId: 20, awayTeam: { key: 'FUL', name: 'Fulham', displayName: 'Fulham' }, homeTeam: { key: 'TOT', name: 'Spurs', displayName: 'Spurs' }, dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamScore: 0, homeTeamScore: 0 };
  const d = { game, teamIds: [10, 20], teamData: [null, null, { team: { id: 10, key: 'FUL', name: 'Fulham', city: 'London' } }, null, null, { team: { id: 20, key: 'TOT', name: 'Tottenham Hotspur', city: 'London' } }], extra: { pastTalk: {} }, players: { players: [] }, posts: { posts: [] }, postComments: [], deep: {}, feeds: [], key: [], polls: [] };
  let ok = true; try { S.brief(d); } catch (e) { ok = e.message; }
  check('d.names for soccer: TOT is known as "Tottenham Hotspur" (its page) and "Spurs" (the game) — the key first', ok === true && d.names.h[0] === 'TOT' && d.names.h.includes('Tottenham Hotspur') && d.names.h.includes('Spurs') && d.names.a[0] === 'FUL', d.names);
}
// ---- 5. stampReads: each chance priced from the reading's own projected score, at its moment
const stamp = (sport, names, pp, reads, live = null, extra = {}) => {
  const pred = { projected_points: pp, market_reads: reads.map(m => (typeof m === 'string' ? { market: m, probability: 50, basis: 'x' } : { basis: 'x', ...m })), ...extra };
  const rec = { sport, names, frac: live ? live.frac : 1, fracRaw: live ? live.frac : 1, live: live ? { away: live.a, home: live.h, period: live.period, pnum: live.pnum } : null, halfScore: live?.half || null, pred };
  S.stampReads(pred, rec, { awayTeamId: 10, homeTeamId: 20 }, null);
  return { pred, rec, at: m => pred.market_reads.find(x => x.market === m) };
};
const near = (v, w, e = 0.15) => Number.isFinite(v) && Math.abs(v - w) <= e;
{
  const live = (pa) => stamp('soccer', FT, { away: pa, home: 0.8 }, [{ market: 'Both teams to score', probability: 52 }, { market: 'Draw', probability: 28 }, 'Fulham to win', 'Spurs clean sheet', 'Tottenham to score in the 1st half', 'A red card', 'A penalty', 'FUL to score first', 'Goals in both halves'], { a: 1, h: 0, frac: 0.5, period: '2nd Half', pnum: 2, half: [1, 0] });
  const a = live(1.4), b = live(2.0);
  check('soccer at FUL 1-0 (the half), projected FUL 1.4 – TOT 0.8: both teams to score 50.3 (the tracker) / 55.1 (plain Poisson) — the reading\'s 52 fits', near(a.at('Both teams to score').own, 50.3) && near(a.at('Both teams to score').own_q, 55.1), [a.at('Both teams to score').own, a.at('Both teams to score').own_q]);
  check('…the draw 24.6 / 28.2 — the reading\'s 28 fits', near(a.at('Draw').own, 24.6) && near(a.at('Draw').own_q, 28.2), [a.at('Draw').own, a.at('Draw').own_q]);
  check('…with FUL projected 2.0 the draw falls to 17.1 / 19.3', near(b.at('Draw').own, 17.1) && near(b.at('Draw').own_q, 19.3), [b.at('Draw').own, b.at('Draw').own_q]);
  check('…not priced: Tottenham (no name it knows), a red card, a penalty, who scores first, and Spurs clean sheet (settled at 1-0)', ['Tottenham to score in the 1st half', 'A red card', 'A penalty', 'FUL to score first', 'Spurs clean sheet'].every(m => a.at(m).own === undefined));
  check('…goals in both halves at the half: FUL\'s 1st-half goal is in, so the 2nd half\'s chance of a goal', a.at('Goals in both halves').own > 50 && a.at('Goals in both halves').own < 80, a.at('Goals in both halves').own);
  const pre = stamp('soccer', FT, { away: 1.3, home: 0.8 }, [{ market: 'Both teams to score', probability: 52 }, 'A goal in the 1st half', 'FUL to keep a clean sheet', 'TOT to lead at half-time'], null, { claude_points: { away: 1.6, home: 1.1 }, period_points: [{ period: 'H1', away: 0.55, home: 0.35 }, { period: 'H2', away: 0.75, home: 0.45 }] });
  check('before kick-off, projected FUL 1.3 – TOT 0.8: both teams to score 35.8 / 40.1 — the reading\'s 52 is 12–16 points high', near(pre.at('Both teams to score').own, 35.8) && near(pre.at('Both teams to score').own_q, 40.1), [pre.at('Both teams to score').own, pre.at('Both teams to score').own_q]);
  check('…with Claude\'s own score (1.6 – 1.1) before the blend kept apart: own_c', pre.at('Both teams to score').own_c > 45 && pre.at('Both teams to score').own_c < 50, pre.at('Both teams to score').own_c);
  check('…a goal in the 1st half from the reading\'s own H1 row (0.55 + 0.35): 1 − e^−0.9 = 59.3 plain', near(pre.at('A goal in the 1st half').own_q, 59.3), pre.at('A goal in the 1st half'));
  check('…a clean sheet is the other side kept to 0: FUL\'s = e^−0.8 = 44.9 plain', near(pre.at('FUL to keep a clean sheet').own_q, 44.9), pre.at('FUL to keep a clean sheet'));
  const hk = stamp('nhl', { a: ['CHI', 'Blackhawks'], h: ['BOS', 'Bruins'] }, { away: 2.7, home: 3.1 }, ['overtime', 'CHI shutout', 'BOS to be shut out', 'a shutout', 'game decided by 1 or fewer', 'BOS to win', 'a power-play goal for BOS', 'an empty-net goal', 'CHI to score first', 'Bruins shut out']);
  check('hockey before the drop, 2.7 – 3.1: overtime 16.8, CHI shutout = BOS to be shut out 4.5, decided by 1 47.3, BOS to win 56.5 (plain = the tracker\'s)', near(hk.at('overtime').own, 16.8) && near(hk.at('CHI shutout').own, 4.5) && near(hk.at('BOS to be shut out').own, 4.5) && near(hk.at('game decided by 1 or fewer').own, 47.3) && near(hk.at('BOS to win').own, 56.5) && hk.at('overtime').own_q === hk.at('overtime').own, hk.pred.market_reads.map(x => [x.market, x.own]));
  check('…not priced: a power-play goal, an empty-net goal, who scores first, "Bruins shut out"', ['a power-play goal for BOS', 'an empty-net goal', 'CHI to score first', 'Bruins shut out'].every(m => hk.at(m).own === undefined));
  const YN = { a: ['NYY', 'Yankees'], h: ['BOS', 'Red Sox'] };
  const bb = stamp('mlb', YN, { away: 4.4, home: 4.1 }, ['a run in the 1st inning', 'extra innings', 'NYY to win', 'a home run'], null, { period_points: [{ period: 'I1', away: 0.55, home: 0.5 }] });
  const bb0 = stamp('mlb', YN, { away: 4.4, home: 4.1 }, ['a run in the 1st inning']);
  check('baseball, 4.4 – 4.1 with a 1st-inning row 0.55 – 0.5: a run in the 1st 45.5 (from that row), extra innings 9.9, NYY to win 52.7; a home run not priced', near(bb.at('a run in the 1st inning').own, 45.5) && near(bb.at('extra innings').own, 9.9) && near(bb.at('NYY to win').own, 52.7) && bb.at('a home run').own === undefined, bb.pred.market_reads.map(x => [x.market, x.own]));
  check('…without the reading\'s own 1st-inning row, a run in the 1st is not priced (an even ninth of the game is no 1st inning)', bb0.at('a run in the 1st inning').own === undefined);
  const nba = stamp('nba', { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, { away: 112, home: 118 }, ['overtime', 'a game decided by 5 or fewer', 'CLE to lead at half-time', 'IND to score first']);
  check('basketball, 112 – 118: the tracker\'s price only — overtime 2.9, decided by 5 or fewer 30.9, CLE ahead at the half 63.8; no plain-Poisson price; who scores first not priced', near(nba.at('overtime').own, 2.9) && near(nba.at('a game decided by 5 or fewer').own, 30.9) && near(nba.at('CLE to lead at half-time').own, 63.8) && nba.at('overtime').own_q === undefined && nba.at('IND to score first').own === undefined, nba.pred.market_reads.map(x => [x.market, x.own]));
  const nfl = stamp('nfl', { a: ['KC', 'Chiefs'], h: ['BUF', 'Bills'] }, { away: 24, home: 27 }, ['overtime', 'a one-score game', 'a defensive or special-teams touchdown']);
  check('football, 24 – 27: overtime and a one-score game priced, a defensive touchdown not', nfl.at('overtime').own > 1 && nfl.at('overtime').own < 8 && nfl.at('a one-score game').own > 25 && nfl.at('a one-score game').own < 50 && nfl.at('a defensive or special-teams touchdown').own === undefined && nfl.at('overtime').own_q === undefined, nfl.pred.market_reads.map(x => [x.market, x.own]));
  const ten = stamp('tennis', { a: ['Shelton'], h: ['Alcaraz'] }, { away: 1, home: 2 }, ['a tiebreak in the match', 'Alcaraz to win the first set']);
  check('one-on-one sports: nothing priced (the projected score is a stand-in count there)', ten.pred.market_reads.every(x => x.own === undefined));
  check('the review never sees the panel\'s own prices', JSON.stringify(S.withRefs(pre.pred).market_reads).indexOf('own') === -1 && pre.at('Both teams to score').own != null);
  // liveBase: plain is Poisson, the default unchanged
  const g1 = { sport: 'soccer', status: 'inprogress', awayTeamId: 10, homeTeamId: 20, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true }, r1 = { sport: 'soccer', names: FT, live: null, frac: 1, fracRaw: 1, pred: { projected_points: { away: 1.3, home: 0.8 } } };
  const B0 = S.liveBase(r1, g1), B1 = S.liveBase(r1, g1, { plain: true });
  check('liveBase: { plain } drops the negative binomial size (plain Poisson); without it the size is there as before', B0.szA > 0 && B1.szA === null && B1.ra === B0.ra, [B0.szA, B1.szA]);
}
// ---- 6. the audit: a chance that doesn't fit its own projected score
{
  const F = (sport, p, own, q) => S.readFit({ market: 'x', probability: p, own, own_q: q }, { sport });
  check('thresholds, goals: 10+ points from the nearer price is off, 9 isn\'t; in the tails 8% against 2% is off, 3% against 6% isn\'t', F('soccer', 62, 51, 52).off === true && F('soccer', 60, 49, 51).off === false && F('soccer', 8, 2, 2).off === true && F('soccer', 3, 6, 6).off === false);
  check('…a chance between the two prices is no gap at all', F('soccer', 52, 50.3, 55.1).d === 0 && F('soccer', 52, 50.3, 55.1).off === false);
  check('thresholds, basketball / football (one cruder price): 12+ points, or 5+ and 0.5 on the probit scale', F('nba', 62, 50).off === true && F('nba', 61, 50).off === false && F('nba', 10, 2.9).off === true && F('nba', 14, 9).off === false && F('soccer', 14, 9).off === false, [62, 61, 10, 14].map((p, i) => F('nba', p, [50, 50, 2.9, 9][i]).off));
  const game = { id: 9, sport: 'soccer', status: 'scheduled', awayTeamId: 10, homeTeamId: 20, awayTeamScore: 0, homeTeamScore: 0 };
  clearNotes();
  const pre = stamp('soccer', FT, { away: 1.3, home: 0.8 }, [{ market: 'Both teams to score', probability: 52 }, { market: 'The draw', probability: 28 }], null, { claude_points: { away: 1.6, home: 1.1 } });
  S.auditPred({ ...pre.rec, at: Date.now() }, null, game);
  const n1 = notes(/doesn't fit its own projected score/);
  check('the pre-game FUL @ TOT reading: exactly one note — both teams to score 52% against 36–40% from FUL 1.30 – TOT 0.80, and Claude\'s own score\'s price beside it', n1.length === 1 && /^soccer "Both teams to score" 52% — its projected score FUL 1\.30 – TOT 0\.80 \(before kick-off\) gives 36–40% · Claude's own FUL 1\.60 – TOT 1\.10 before the scoring model's blend: \d+%$/.test(n1[0]?.detail || ''), n1.map(x => x.detail));
  clearNotes();
  const inG = stamp('soccer', FT, { away: 1.4, home: 0.8 }, [{ market: 'Both teams to score', probability: 52 }, { market: 'Draw', probability: 28 }], { a: 1, h: 0, frac: 0.5, period: '2nd Half', pnum: 2, half: [1, 0] });
  S.auditPred({ ...inG.rec, at: Date.now() }, null, { ...game, status: 'inprogress', period: 2, awayTeamScore: 1, homeTeamScore: 0 });
  check('the in-game reading at 1-0 (1.4 – 0.8): 52% and 28% fit — no note', notes(/doesn't fit its own projected score/).length === 0, notes(/doesn't fit/).map(x => x.detail));
  clearNotes();
  const old = { sport: 'soccer', names: FT, frac: 1, fracRaw: 1, live: null, at: Date.now(), pred: { projected_points: { away: 1.3, home: 0.8 }, market_reads: [{ market: 'Both teams to score', probability: 52, basis: 'x' }] } };
  S.auditPred(old, null, game);
  check('a reading saved before 1.28 (no own) is priced on the fly', notes(/doesn't fit its own projected score/).length === 1 && old.pred.market_reads[0].own === undefined);
  clearNotes();
  const nba = stamp('nba', { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, { away: 112, home: 118 }, [{ market: 'overtime', probability: 6 }, { market: 'a game decided by 5 or fewer', probability: 33 }]);
  S.auditPred({ ...nba.rec, at: Date.now() }, null, { ...game, sport: 'nba' });
  check('basketball: overtime 6% against 2.9 and decided by 5 or fewer 33% against 30.9 — no false alarm', notes(/doesn't fit its own projected score/).length === 0, notes(/doesn't fit/).map(x => x.detail));
}
// ---- 7. the panel: "From its score" beside the reading's own chances
{
  const pre = stamp('soccer', FT, { away: 1.3, home: 0.8 }, [{ market: 'Both teams to score', probability: 52 }, { market: 'The draw', probability: 28 }, { market: 'A red card', probability: 22 }]);
  const html = String(S.gameProjHtml(pre.pred, pre.rec, null)), row = m => (html.match(new RegExp(`<tr><td[^>]*>${m}</td>.*?</tr>`)) || [''])[0];
  check('a third column "From its score" for a reading with own', /<th>The reading's own chances<\/th><th><\/th><th class="dim" title="[^"]*">From its score<\/th>/.test(html));
  check('…in the reading\'s own Yes / No orientation, amber past the audit\'s line: Yes 52% · Yes 36–40%', /<td class="off" title="[^"]*FUL 1\.30 – TOT 0\.80 \(before kick-off\)[^"]*doesn't fit the reading's own projected score">Yes 36–40%<\/td>/.test(row('Both teams to score')), row('Both teams to score'));
  check('…the draw (28%, a No lean) beside "No 71%" (28.7 by both), dim: it fits', /<td class="dim" title="[^"]*">No 71%<\/td>/.test(row('The draw')), row('The draw'));
  check('…a chance the score can\'t price keeps an empty cell', /<td><\/td><\/tr>$/.test(row('A red card')), row('A red card'));
  check('…no "undefined", "NaN" or "null%" anywhere', !/undefined|NaN|null%|\[object/.test(html));
  const old = { projected_points: { away: 1.3, home: 0.8 }, market_reads: [{ market: 'Both teams to score', probability: 52, basis: 'x' }] };
  check('a reading saved before 1.28 keeps the two-column table', !/From its score/.test(String(S.gameProjHtml(old, { sport: 'soccer', names: FT }, null))));
  check('the amber colour is one short rule in the stylesheet', /\.tbl \.off \{ color: var\(--mid\); \}/.test(S.CSS));
  // the Results tab: the graded read keeps its own price, shown beside
  const T = S.gradeTables(pre.rec, 'soccer', g(1, 0), { gameBoxScore: { periods: per([[1, 0], [0, 0]], ['H1', 'H2']), teamBoxScores: [] } }, null, [], false);
  const rh = S.tablesHtml(T, { ...pre.rec });
  check('the Results tab: "From its score" between Said and Happened', /<th>Question<\/th><th>Said<\/th><th class="dim"[^>]*>From its score<\/th><th>Happened<\/th>/.test(rh) && /Both teams to score<\/td><td>.*?<\/td><td class="off"[^>]*>Yes 36–40%<\/td><td class="under">no<\/td>/.test(rh), (rh.match(/<tr><td[^>]*>Both teams.*?<\/tr>/) || [''])[0]);
}
// ---- 8. the prompts
{
  const it = S.READING_SCHEMA.properties.market_reads.items;
  check('market_reads carry the side each is about (team: a key, \'game\', or \'\' — a plain string, required, so \'\' is allowed)', it.properties.team?.type === 'string' && it.required.includes('team') && /'game'/.test(it.properties.team.description) && !('minLength' in it.properties.team));
  check('…and the reply\'s shape shows it', /"market_reads":\[\{"market":"overtime","team":"game","probability":6/.test(S.READING_HINT));
  check('READING_SYSTEM: name a side by its key, with team = that key or \'game\'', /Name a side by its key exactly as the briefing writes it/.test(S.READING_SYSTEM) && /team = 'game' for a question about both or either side/.test(S.READING_SYSTEM));
  check('…and every chance agrees with its own projected_points and period_points, starting from Poisson on its own goals (0.8 → 55%)', /Make every chance agree with your own projected_points and period_points/.test(S.READING_SYSTEM) && /0\.8 → 55%, 1\.3 → 73%/.test(S.READING_SYSTEM) && /fix the score or the chance/.test(S.READING_SYSTEM));
  check('…still no odds or prices asked for', !/\b(odds|moneyline|implied probability)\b/i.test((S.READING_SYSTEM.match(/Name a side by its key[^\n]*/) || [''])[0]));
}
// ---- 9. SCORING MODEL in-game: the model's own chances from here
{
  const T = { 10: { id: 10, key: 'FUL', name: 'Fulham' }, 20: { id: 20, key: 'TOT', name: 'Spurs' } };
  // the schedule rows goalsModel reads (as tests/soccer_live_unit.js builds them)
  const sched = (scores, home) => scores.map(([us, them], i) => ({ g: 100 + i, s: 2026, sc: `${Math.max(us, them)}-${Math.min(us, them)}`, o: us > them ? 'W' : us < them ? 'L' : 'D', opp: 50 + i, v: home(i) ? 'vs' : '@', d: 'x' }));
  const fulG = [[2, 1], [1, 1], [3, 0], [1, 2], [2, 0], [1, 1], [2, 2], [0, 1], [3, 1], [2, 1]], totG = [[0, 1], [1, 1], [1, 2], [0, 2], [2, 1], [1, 1], [0, 0], [1, 3], [1, 2], [2, 2]];
  const live = { id: 5, sport: 'soccer', season: 2026, status: 'inprogress', awayTeamId: 10, homeTeamId: 20, awayTeam: T[10], homeTeam: T[20], dateTime: new Date(Date.now() - 60 * 60000).toISOString(), period: 2, periodName: '2nd Half', timeRemainingMinutes: 45, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 };
  const d = { game: live, live: true, teamIds: [10, 20], teamData: [], extra: { pastTalk: {} }, players: { players: [] }, posts: { posts: [] }, postComments: [], deep: {}, feeds: [], key: [], polls: [], stats: null, flow: { sched: { 10: sched(fulG, i => i % 2 === 0), 20: sched(totG, i => i % 2 === 1) }, sums: {} } };
  let m = null; try { m = S.goalsModel(d); } catch (e) { m = e.message; }
  const L = m && m.live;
  check('goalsModel in-game: the model\'s own chances from here, from the score plus each side\'s goals still to come (independent Poisson)', !!L && Number.isFinite(L.hw) && Math.abs(L.hw + L.dr + L.aw - 1) < 0.01 && L.bt < 1 - Math.exp(-L.rest[1]) + 0.01 && L.bt > 1 - Math.exp(-L.rest[1]) - 0.01 && L.aw > L.hw, L ? { hw: L.hw, dr: L.dr, aw: L.aw, bt: L.bt, rest: L.rest } : m);
  let b = ''; try { b = S.brief({ ...d, flow: { ...d.flow } }); } catch (e) { b = e.message; }
  check('…and SCORING MODEL\'s "Right now" line names them', /Right now \(.*\): expected from here .* · the model's own chances from here: [^,]+ win \d+%, draw \d+%, [^·]+ win \d+% · over 2\.5 goals \d+% · both teams to score \d+%/.test(b), (b.match(/Right now[^\n]*/) || [String(b).slice(0, 200)])[0]);
}
done();
