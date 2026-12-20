// 1.22 — what the user asked for after the IND @ CLE game (Dec 2 2026): no "% to hit now" on the picks (it scared them off picks that
// could still win — the reading's own number stays, coloured by the American grading scale: 90+ green, 80s lime, 70s yellow, 60s orange,
// under 60 red, "just colour wise", never the letters); hover a pick for its one main risk and the chance it doesn't happen, live, taken
// from the readings; the misses teach which reading would have warned (or which to add), per sport; a single quarter is graded apart.
// And the reading is made from where the game is once everything has been gathered. Fixtures are shaped like Real's NBA responses.
const V152 = /function dataRisk\(/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')); // (1.52: a main risk on every prop, each line its own chance, the name coloured — items 9, 10)
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const realNow = Date.now;
let skew = 0;
Date.now = () => realNow() + skew; // (the script shares this clock: a test can make the gathering "take" a minute)

(async () => {
  const store = { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true } };
  const S = load(['gradeOf', 'confClass', 'gradeHtml', 'riskHtml', 'trackHtml', 'trackPick', 'predHtml', 'topHtml', 'cur', 'view', 'tagBets', 'stampLive0', 'fracLeftRaw', 'liveOf', 'marketCat',
    'briefSections', 'sideWords', 'noteFix', 'fixTop', 'learnBlock', 'recordHtml', 'diagReport', 'updateLearn', 'getLearn', 'fixPercents', 'PICKS_SCHEMA', 'PICKS_SYSTEM', 'READING_SYSTEM', 'GRADE_SCHEMA', 'GRADE_SYSTEM', 'shownConf', 'CSS', 'diag', 'teamStatChance', 'poisChance'], store);

  // ---- the colours: the American grading scale, colour only
  const G = [[100, 'a'], [97, 'a'], [90, 'a'], [89, 'b'], [80, 'b'], [79, 'c'], [73, 'c'], [70, 'c'], [69.6, 'c'], [69, 'd'], [60, 'd'], [59, 'f'], [45, 'f']];
  check('each % is coloured by the American grading scale: 90+ green (A), 80s lime (B), 70s yellow (C), 60s orange (D), under 60 red (F) — 69.6 shows as 70, so yellow', G.every(([c, g]) => S.confClass(c) === `g-${g}`), G.filter(([c, g]) => S.confClass(c) !== `g-${g}`));
  check('…"just colour wise": the number alone, never a letter', S.gradeHtml(73) === '73%' && S.gradeHtml(88.4) === '88%' && !/class="gr"|\.gr \{/.test(S.CSS), S.gradeHtml(73));
  check('…five colours of their own, green → lime → yellow → orange → red', ['--ga', '--gb', '--gc', '--gd', '--gf'].every(v => new RegExp(`${v}: #[0-9a-f]{6}`).test(S.CSS)) && ['a', 'b', 'c', 'd', 'f'].every(g => S.CSS.includes(`.g-${g} { color: var(--g${g}); }`)), (S.CSS.match(/--g[a-f]: #[0-9a-f]{6}/g) || []).join(' '));

  // ---- the live panel: IND @ CLE, a 2nd-quarter reading made at 22-33, the game now 28-33
  const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
  const Gm = (a, h, min, sec, more = {}) => ({ id: 77, sport: 'nba', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, ...more });
  const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
  const box = (siakam3, allenReb) => [pl(1, 'Pascal', 'Siakam', { min: 15, pts: 11 + (siakam3 - 1) * 3, reb: 3, '3fg': `${siakam3}/${siakam3 + 2}` }), pl(2, 'Jarrett', 'Allen', { min: 14, pts: 8, reb: allenReb, '3fg': '0/0' })];
  const S0 = Gm(22, 33, 10, 32), box0 = box(1, 6);
  Object.assign(S.cur, { liveBox: box0, liveTeamBox: null, livePeriods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }], sport: 'nba', key: 'nba:77' });
  const T = (market, pick, confidence, more = {}) => ({ market, pick, confidence, reason: 'r', against: 'a', ...more });
  const rec = { at: Date.now(), kind: 'live', sport: 'nba', names, label: 'IND @ CLE', frac: +S.fracLeftRaw(S0, 'nba').toFixed(3), fracRaw: +S.fracLeftRaw(S0, 'nba').toFixed(4), live: { away: 22, home: 33, period: '2nd', pnum: 2, clock: '10:32' },
    pred: { summary: 's', winner: { team: 'Cleveland Cavaliers', win_probability: 76 }, projected_points: { away: 104, home: 118 }, team_picks: [
      T('1st Half Spread (own line)', 'CLE -7.5', 73, { team: 'CLE', counts: 'score', risk: 'QUARTER SCORING: IND has won the 2nd quarter in 7 of its last 10', risk_clear: 70 }),
      T('Spread', 'CLE -7.5', 66, { team: 'CLE', counts: 'score', alt_pick: 'CLE -2.5', alt_confidence: 78, risk: 'GAME SCRIPT: a big lead sits CLE\'s starters early', risk_clear: 75 }),
      T('Moneyline', 'CLE', 76, { team: 'CLE', counts: 'score' })],
    player_props: [{ player: 'Pascal Siakam', market: 'Made Threes', line: '2.5', pick: 'under', projection: 2.2, confidence: 66, range_low: 1, range_high: 4, reason: 'r', against: 'a', at0: 1, risk: 'HOT HANDS: Siakam 3 of 4 from three in the 1st', risk_clear: 68 }] } };
  S.tagBets(rec.pred, names, 'nba'); S.stampLive0(rec.pred, rec, S0, box0);
  S.cur.data = rec; S.cur.preds = { pre: null, live: rec, half: null, live2: null }; S.cur.phase = 'done'; S.view.lmode = 'pre'; S.view.tab = 'team';
  S.cur.game = Gm(28, 33, 9, 42); S.cur.liveBox = box(2, 7);
  const html = String(S.predHtml()), txt = txtOf(html);
  check('no "% to hit now" anywhere on the picks — no live %, no meter, no "slipped into the red" box', !/now ~|~\d+% now|% now\b|slipped into the red|class="meter"/.test(html + txt), (txt.match(/.{30}(now ~|% now|slipped).{30}/) || ['(none)'])[0]);
  check('…each pick keeps the reading\'s own number, in its band\'s colour (73% and 76% yellow, 66% orange) — no letters', /<span class="conf g-c">73%<\/span>/.test(html) && /<span class="conf g-d">66%<\/span>/.test(html) && /<span class="conf g-c">76%<\/span>/.test(html) && !/class="gr"|\b[A-F][+-]? \d+%/.test(txt), (html.match(/<span class="conf [^"]*">[^<]*<\/span>/g) || []).slice(0, 5));
  check('…the edge of each row is its band\'s colour, not a live one', /class="row e-c"/.test(html) && /class="row e-d"/.test(html) && !/ s-(ok|bad)\b/.test(html), (html.match(/class="row[^"]*"/g) || []).slice(0, 5));
  check('…what the game has done to a pick is said in words ("Live: …"), with no % in it', /Live: [^%]*?(down|up|needs|has|must|level|so far)/.test(txt), (txt.match(/Live: [^·]{0,90}/) || [''])[0]);
  check('…and the panel says the picks are as read then (basketball: the "made at 22-33" line; a goal / run / touchdown sport gets its own note)', /made, at 22-33 2nd quarter; its picks and grades are as read then — the line under each pick says how it's going/.test(txt) && !/where it stands now/.test(txt), (txt.match(/Reasons on each card[^.]*\./) || [''])[0]);
  const spr = rec.pred.team_picks[0], sprHtml = S.riskHtml(spr, S.liveOf(spr, false, rec)), sprTxt = txtOf(sprHtml);
  check('a pick\'s one main risk, from the reading (named in its fold), and the chance it doesn\'t happen (70%, yellow)', /^Main risk ?: the quarter scoring QUARTER SCORING: IND has won the 2nd quarter/.test(sprTxt) /* (1.70.7 F15: "Main risk: the quarter scoring", never the section's name in capitals) */ && /<span class="g-c">70%<\/span> that it doesn't happen/.test(sprHtml), sprTxt);
  check('…live: the game moved against the pick (a 6-0 IND run), so that chance is lower now', +(sprTxt.match(/now (\d+)%/) || [])[1] < 70, sprTxt.match(/now .*/)?.[0]);
  check('1.24: the risk is folded at the foot of its card — a button that opens it with a click (no hover, no tabindex on the card)', /<div class="row e-c"><div class="pick">/.test(html) && /<div class="rkf"><button class="rkh" data-act="risk" data-k="c\|[^"]*" aria-expanded="false"><b>Main risk<\/b><span class="rkc">:<\/span> <span class="(dim|g-[a-f])"( data-rkp)?>the quarter scoring<\/span>/.test(html) /* (1.70.7 F15) */ && !/tabindex/.test(html), (html.match(/<div class="rkf">.{0,140}/) || [''])[0]);
  check('…the stylesheet opens it only when unfolded, never on hover (and no "up" class any more)', /\.rkf\.open > \.risk \{ display: block; \}/.test(S.CSS) && !/:hover > \.risk|:focus-visible > \.risk|\.up > \.risk/.test(S.CSS));
  { S.cur.game = S0; S.cur.liveBox = box0; const at0 = txtOf(S.riskHtml(spr, S.liveOf(spr, false, rec)));
    check('…at the moment the reading was made, "now" is the same as when made (so it isn\'t shown twice)', /70% that it doesn't happen/.test(at0) && !/ now /.test(at0), at0); S.cur.game = Gm(28, 33, 9, 42); S.cur.liveBox = box(2, 7); }
  const sp2 = rec.pred.team_picks[1], altTxt = txtOf(S.riskHtml({ ...sp2, promoted: true }, null)), mainTxt = txtOf(S.riskHtml(sp2, null));
  if (V152) check('…1.52 (item 9: "a main risk per alt line, showing how it changes"): the main line keeps its 75%, the safer line (CLE -2.5) has its own — higher: more is needed to beat it — and each card shows both', /^Main risk[^]*75% that it doesn't happen/.test(mainTxt) && +(altTxt.match(/(\d+)% that it doesn't happen/) || [])[1] > 75 && /At the main line [^:]*: 75%/.test(altTxt), { main: mainTxt.match(/\d+% that/)?.[0], safer: altTxt.match(/\d+% that/)?.[0] });
  else check('…one risk, one chance: the safer line (CLE -2.5) shows the same chance as its main line — more room changes the bet, not whether it happens', /75% that it doesn't happen/.test(altTxt) && /75% that it doesn't happen/.test(mainTxt), { main: mainTxt.match(/\d+% that/)?.[0], safer: altTxt.match(/\d+% that/)?.[0] });
  check('…"now" is measured from the row that priced the bet: a newer reading\'s 55% row at 55% moves nothing', !/ now /.test(txtOf(S.riskHtml(spr, { p: 0.55, c0: 55, by: { kind: 'half' } }))) && / now /.test(txtOf(S.riskHtml(spr, { p: 0.55 }))), txtOf(S.riskHtml(spr, { p: 0.55, c0: 55, by: {} })));
  check('…never 0% or 100%: the box keeps to 1–99', /99% that it doesn't happen/.test(txtOf(S.riskHtml({ ...spr, risk_clear: 99.8 }, { p: 1 }))) && !/100%/.test(txtOf(S.riskHtml({ ...spr, risk_clear: 99.8 }, { p: 1 }))) && /1% that it doesn't happen/.test(txtOf(S.riskHtml({ ...spr, risk_clear: 0.2 }, null))), txtOf(S.riskHtml({ ...spr, risk_clear: 99.8 }, { p: 1 })));
  check('…settled: the box says how it ended', /The pick won/.test(txtOf(S.riskHtml(spr, { done: 'won', p: 1 }))), txtOf(S.riskHtml(spr, { done: 'won', p: 1 })));
  check('a pick from a reading before 1.22 (no main risk) still has its fold: its own case against it, with no chance attached; a pick with neither has none (1.22.2 — "the hover feature isn\'t working on it")', txtOf(S.riskHtml({ market: 'Moneyline', pick: 'CLE', confidence: 76, against: 'IND are 8-2 on the road' }, null)) === 'Against it IND are 8-2 on the road' && S.riskHtml({ market: 'Moneyline', pick: 'CLE', confidence: 76 }, null) === '', txtOf(S.riskHtml({ market: 'Moneyline', pick: 'CLE', confidence: 76, against: 'IND are 8-2 on the road' }, null)));
  { const fx = S.fixPercents({ team_picks: [{ confidence: 0.66, risk_clear: 0.74 }], player_props: [{ confidence: 70, risk_clear: 68 }] });
    check('…a risk_clear Claude writes as 0.74 is read as 74% (as every confidence is), never shown as 1%', fx.team_picks[0].risk_clear === 74 && fx.player_props[0].risk_clear === 68 && /never a 0-1 decimal/.test(S.PICKS_SCHEMA.properties.team_picks.items.properties.risk_clear.description), [fx.team_picks[0].risk_clear, fx.player_props[0].risk_clear]); }
  { const top = String(S.topHtml(rec.pred, rec)), tt = txtOf(top);
    check('Top picks: the number in its colour, no live % (a chip only once a pick is settled); how it\'s going sits in its fold, not a tooltip', !/now ~|% now/.test(tt) && /<span class="conf g-[a-f]">\d+%<\/span>/.test(top) && /<div class="rk2">Live: (?:(?!<\/div>)[^%])+<\/div>/.test(top) && !/title="Live:/.test(top), (top.match(/<div class="rk2">Live:[^<]*/) || [''])[0]); } // (1.23: the card's own numbers line)
  { const st = { ...S.liveOf(spr, false, rec), by: { kind: 'half', atHalf: true, fracRaw: 0.5, sport: 'nba' } }, tr = txtOf(S.trackHtml(spr, false, rec, st));
    check('a card priced by a newer reading says whose numbers, in words — never a %', /Live: .* · by the halftime reading/.test(tr) && !/%/.test(tr), tr); }
  { rec.pred.market_reads = [{ market: 'Overtime', probability: 6, basis: 'b' }, { market: 'A 10-0 run', probability: 41, basis: 'b' }]; S.view.lmode = 'pre'; S.view.tab = 'players'; const ph = String(S.predHtml()); S.view.lmode = 'pre'; S.view.tab = 'team'; delete rec.pred.market_reads;
    check('the reading\'s own yes/no chances (Projections tab): the side it leans and how sure, in the grade\'s colour (1.28 — P(yes) 6 is "No 94%"), every row intact', /<td[^>]*>Overtime<\/td><td><span class="g-a" title="the reading's chance of yes: 6%">No 94%<\/span><\/td>/.test(ph) && /<td[^>]*>A 10-0 run<\/td><td><span class="g-f" title="the reading's chance of yes: 41%">No 59%<\/span><\/td>/.test(ph) && !/class=">/.test(ph), (ph.match(/The reading's own chances.{0,260}/) || [''])[0]); }
  { S.cur.game = { ...Gm(104, 118, 0, 0), status: 'closed', isClosed: true, period: 4, periodName: 'Final' }; const fin = txtOf(String(S.predHtml()));
    check('at the final: each pick says how it finished (won / lost) — still no %', /Final: [^%]{0,120}→ (won|lost)/.test(fin) && !/now ~|% now/.test(fin), (fin.match(/Final: [^→]{0,80}→ \w+/) || [''])[0]);
    S.cur.game = Gm(28, 33, 9, 42); }
  { const mrec = { sport: 'mlb', label: 'NYY @ BOS', names: { a: ['NYY', 'New York', 'Yankees'], h: ['BOS', 'Boston', 'Red Sox'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 4.2, home: 4.8 } } };
    const mg = { id: 9, sport: 'mlb', status: 'inprogress', period: 6, periodName: 'Top 6th', awayTeamScore: 2, homeTeamScore: 3, awayTeamId: 1, homeTeamId: 2 };
    const r9 = S.trackPick({ market: 'Total Runs', pick: 'Over 8.5', confidence: 60, team: 'game', counts: 'score' }, false, mrec, mg, null);
    check('baseball says how much is left in innings, never as a % of the game', !!r9 && /innings left/.test(r9.txt) && !/%/.test(r9.txt), r9 && r9.txt); }

  { // 1.22.1 — the 🔧 report's COL @ BOS line: "COL Penalty Minutes: Over 8.5 — said 62%, the score and clock say ~88% (6 penalty minutes so
    // far, needs 3 more with ~40 min left (expected ~5.0 more))". Penalty minutes come 2 at a time: 3 more minutes is two more minors (~71%).
    const pim = { market: 'COL Penalty Minutes', pick: 'Over 8.5', confidence: 62, team: 'COL', counts: 'penalty minutes', projection: 11, at0: 6 };
    const own = S.teamStatChance(pim, pim.pick), two = 1 - Math.exp(-2.5) * (1 + 2.5);
    check('penalty minutes are counted a minor (2 minutes) at a time: needing 3 more with ~5 expected is two more penalties (~71%), not 88%', Math.abs(own - two) < 0.005 && Math.abs(S.poisChance(5, 6, 8.5, true) - 0.875) < 0.01, { now: +(own * 100).toFixed(1), byTheMinute: +(S.poisChance(5, 6, 8.5, true) * 100).toFixed(1) });
    const nrec = { sport: 'nhl', label: 'COL @ BOS', names: { a: ['COL', 'Colorado', 'Avalanche'], h: ['BOS', 'Boston', 'Bruins'] }, frac: 0.667, fracRaw: 0.667, live: { away: 1, home: 1, period: '1st', pnum: 1 }, pred: { projected_points: { away: 3, home: 3 } } };
    const ng = { id: 5, sport: 'nhl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 20, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2 };
    const keepTB = S.cur.liveTeamBox; S.cur.liveTeamBox = [{ teamId: 1, statValues: [{ label: 'pim', value: 6 }] }, { teamId: 2, statValues: [{ label: 'pim', value: 4 }] }];
    const lv = S.trackPick({ ...pim, projection: 11 }, false, nrec, ng, null); S.cur.liveTeamBox = keepTB;
    check('…the live tracker prices it the same way (6 so far, ~40 min left)', !!lv && !lv.done && lv.p < 0.8 && lv.p > 0.55 && /6 penalty minutes so far, needs 3 more/.test(lv.txt), lv && { p: +(lv.p * 100).toFixed(1), txt: lv.txt }); }

  { // 1.22.2 — a game page Real opened from its own cache (no feed asked for): the game by the page title's two teams, from the saved readings
    const st3 = { settings: { minConf: 60 } }, now = Date.now(), r0 = (names, start, at) => ({ at, start: new Date(start).toISOString(), kind: 'pre', names, label: 'x', pred: { team_picks: [], player_props: [] } });
    st3['pred:nba:77'] = r0({ a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, now - 30 * 60e3, now - 3 * 3600e3);
    st3['pred:nba:41'] = r0({ a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, now - 9 * 86400e3, now - 9 * 86400e3); // (their last meeting: another game)
    st3['pred:nba:52:live'] = r0({ a: ['LAL', 'Los Angeles', 'Lakers'], h: ['HOU', 'Houston', 'Rockets'] }, now - 3600e3, now - 3600e3);
    const by = title => { const R = load(['gameByTitle', 'titleTeams'], st3, { doc: { title } }); return [R.titleTeams(), R.gameByTitle('/AbCdEfGh12')]; };
    const [t1, g1] = by('Pacers vs Cavaliers Predictions, Odds & Preview - Dec 2, 2026 | Real Sports App'), [, g2] = by('Lakers vs Rockets | Real Sports App'), [, g3] = by('Knicks vs Heat Predictions, Odds & Preview | Real Sports App'), [t4, g4] = by('Real Sports App');
    check('a game Real opens from its cache is found by the page title\'s two teams — today\'s game, not their last meeting; a live slot counts too; teams with no saved reading, or no teams in the title, give nothing', JSON.stringify(t1) === '["Pacers","Cavaliers"]' && g1?.id === 77 && g1.sport === 'nba' && g2?.id === 52 && g3 === null && t4 === null && g4 === null, { t1, g1, g2, g3, t4 }); }

  // ---- the two steps: a main risk for every pick, from the readings; short stretches; no live % quoted back
  const tp = S.PICKS_SCHEMA.properties.team_picks.items, pp = S.PICKS_SCHEMA.properties.player_props.items;
  check('the picks step gives every pick a risk and the chance it does NOT happen (team picks and props, required)', ['risk', 'risk_clear'].every(k => tp.properties[k] && pp.properties[k] && tp.required.includes(k) && pp.required.includes(k)));
  check('…taken from the reading, naming the reading it comes from; the reading names the reading behind each risk and key factor', /risk and risk_clear: for every pick, the ONE thing most likely to beat it, taken from the reading/.test(S.PICKS_SYSTEM) && /Start every key factor and every risk with the name of the reading it comes from/.test(S.READING_SYSTEM));
  check('…and never quotes a live "now" % in a reason, against or risk (those figures are for Claude only)', /Never put a live or "now" percentage in a reason, against or risk/.test(S.PICKS_SYSTEM));
  check('…a single quarter, period or inning needs a clearer edge (the 70% quarter pick that lost "right out of the gate")', /SHORT STRETCHES: a single quarter, period or inning is short/.test(S.PICKS_SYSTEM));
  const MC = [['1st Quarter Spread', 'CLE -2.5', 'quarter / period'], ['Q3 Total', 'Over 55.5', 'quarter / period'], ['2nd Period Total', 'Under 1.5', 'quarter / period'], ['1st Inning Run', 'Yes', 'quarter / period'],
    ['7th Inning Total', 'Under 1.5', 'quarter / period'], ['I1 Runs', 'Over 0.5', 'quarter / period'], ['1st Qtr Spread', 'CLE -1.5', 'quarter / period'], ['Quarter 1 Total', 'Over 50.5', 'quarter / period'], ['Period 1 Total', 'Under 1.5', 'quarter / period'],
    ['1st Half Spread', 'CLE -4.5', 'spread'], ['First 5 Innings Total', 'Over 4.5', 'total'], ['Spread', 'CLE -7.5', 'spread'], ['IND 3P Made', 'Over 12.5', 'total'], ['2nd Set Total Games', 'Over 9.5', 'total']];
  check('…and graded apart, so the track record says how short stretches do (any single quarter / period / inning — not halves, not the first five, not "3P" threes)', MC.every(([m, p, c]) => S.marketCat('team', m, p) === c), MC.filter(([m, p, c]) => S.marketCat('team', m, p) !== c).map(([m, p]) => `${m} → ${S.marketCat('team', m, p)}`));
  check('…Claude\'s safer line on a quarter is a quarter pick too (the shown version of a coin flip)', S.marketCat('alt', '1st Quarter Spread', 'CLE +1.5') === 'quarter / period' && S.marketCat('alt', 'Spread', 'CLE +4.5') === 'alt lines');

  // ---- the misses teach which reading would have helped
  const mi = S.GRADE_SCHEMA.properties.misses.items.properties;
  check('the review says, for every miss (by its ref), which reading would have warned of it — and which to add or take deeper — never one built on odds', !!mi.reading && !!mi.add && !!mi.ref && /THE READINGS IT WAS MADE FROM/.test(S.GRADE_SYSTEM) && /Never name or ask for a reading built on odds, prices, betting lines, line movement/.test(S.GRADE_SYSTEM));
  const brief = 'x\n# GAME (NBA) IND @ CLE\n…\n# LIVE NOW — IND 22 - 33 CLE, 2nd quarter\n…\n# FOUL TROUBLE RIGHT NOW (basketball, live: 6 fouls and a player is out)\n…\n# QUARTER SCORING: by quarter\n# IND — LAST 12 (newest first)\n# CLE SEASON STATS (per game) — rank\n# Cavaliers HOME SPLITS\n';
  const secs = S.briefSections(brief, S.sideWords(names, ['Cleveland Cavaliers']));
  check('a reading keeps the readings it was made from, the game\'s own teams made generic (one reading, one name, in every game of the sport)', JSON.stringify(secs) === JSON.stringify(['GAME', 'LIVE NOW', 'FOUL TROUBLE RIGHT NOW', 'QUARTER SCORING', 'TEAM — LAST N', 'TEAM SEASON STATS', 'TEAM HOME SPLITS']), secs);
  const saved1 = { sport: 'nba', names, sections: ['LIVE NOW', 'QUARTER SCORING', 'TEAM SEASON STATS'], pred: {} };
  S.updateLearn('nba', 'pre', { picks: [], misses: [
    { pick: 'CLE 1st Quarter -2.5', flagged: 'no', underestimated: 'IND\'s bench run', reading: 'QUARTER SCORING', add: 'BENCH LAPSES: how often each bench gives up an 8-0 run, last 20 games' },
    { pick: 'Siakam Under 2.5 threes', flagged: 'partly', underestimated: 'his hot start', reading: 'Quarter scoring', add: '' },
    { pick: 'Allen Under 10.5 rebounds', flagged: 'no', underestimated: 'IND missed 30 shots', reading: 'N/A', add: 'NEW: LONG REBOUNDS — misses each side gives up, by quarter: last 20' },
    { pick: 'IND +3.5', flagged: 'no', underestimated: 'a buzzer three', reading: 'None', add: '—' },
    { pick: 'CLE team total over', flagged: 'no', underestimated: 'x', reading: 'IND SEASON STATS', add: 'LINE MOVEMENT: how far the spread moved before tip-off' },
    { pick: 'CLE -7.5', flagged: 'no', underestimated: 'y', reading: 'BENCH MINUTES', add: 'New reading: POSSESSION LENGTH: possessions per quarter' }] }, saved1);
  const fx = S.fixTop(S.getLearn('nba'), 10), wn = fx && Object.fromEntries(fx.warned.map(([k, e]) => [k, e.n])), ad = fx && Object.fromEntries(fx.add.map(([k, e]) => [k, e.n]));
  check('…counted per sport: QUARTER SCORING would have warned twice; another team\'s "IND SEASON STATS" is the same reading as TEAM SEASON STATS', fx && wn['QUARTER SCORING'] === 2 && wn['TEAM SEASON STATS'] === 1 && !wn.IND && !wn['IND SEASON STATS'], wn);
  check('…the readings to add are named by what comes before the first separator (BENCH LAPSES, LONG REBOUNDS, POSSESSION LENGTH — 1.26 builds rebound chances, so another name)', fx && ad['BENCH LAPSES'] === 1 && ad['LONG REBOUNDS'] === 1 && ad['POSSESSION LENGTH'] === 1, ad);
  check('…"None" / "N/A" / "—" count for nothing, and a reading the briefing didn\'t have (BENCH MINUTES) counts as one to build', fx && !Object.keys({ ...wn, ...ad }).some(k => /^(NONE|N\/A|—)$/.test(k)) && ad['BENCH MINUTES'] === 1 && !wn['BENCH MINUTES'], { ...wn, ...ad });
  check('…a reading built on odds or line movement is never counted (a hard rule) — and the problem log says one was left out', fx && !Object.keys(ad).some(k => /LINE|ODDS/.test(k)) && Object.values(S.diag.items || {}).some(x => /built on odds/.test(x.kind)), Object.keys(ad));
  { const L = S.getLearn('nba'); const keepW = { ...L.fix.warned }; L.fix.warned = Object.fromEntries(Array.from({ length: 80 }, (_, i) => [`READING ${i}`, { n: 5, at: 1 }])); S.noteFix(L, { pick: 'x', reading: 'BRAND NEW READING' }, { sport: 'nba', names, sections: ['BRAND NEW READING'] });
    check('…the list keeps at most 80 names, and never drops the one just named (a new reading can always start counting)', Object.keys(L.fix.warned).length === 80 && L.fix.warned['BRAND NEW READING']?.n === 1, Object.keys(L.fix.warned).length); L.fix.warned = keepW; L.fix.misses--; }
  { // only the misses of picks the panel showed, once per bet
    const pred = { team_picks: [{ market: '1st Quarter Spread', pick: 'LV -1.5', confidence: 55, alt_pick: 'LV +2.5', alt_confidence: 72, team: 'LV', counts: 'score' }, { market: 'Spread', pick: 'LV -4.5', confidence: 64, team: 'LV', counts: 'score' }, { market: 'Total', pick: 'Over 160.5', confidence: 52, team: 'game', counts: 'score' }], player_props: [] };
    S.updateLearn('wnba', 'pre', { picks: [], misses: [{ ref: 'T1', pick: 'LV -1.5', flagged: 'no', underestimated: 'u', reading: 'QUARTER SCORING', add: '' }, { ref: 'T1a', pick: 'LV +2.5', flagged: 'no', underestimated: 'u', reading: 'QUARTER SCORING', add: '' }, { ref: 'T2', pick: 'LV -4.5', flagged: 'no', underestimated: 'u', reading: 'REST & SCHEDULE', add: '' }, { ref: 'T3', pick: 'Over 160.5', flagged: 'no', underestimated: 'u', reading: 'PACE', add: '' }] }, { sport: 'wnba', bar: 60, names: { a: ['LV'], h: ['NY'] }, sections: ['QUARTER SCORING', 'REST & SCHEDULE', 'PACE'], pred });
    const f2 = S.fixTop(S.getLearn('wnba'), 10), w2 = f2 && Object.fromEntries(f2.warned.map(([k, e]) => [k, e.n]));
    check('…only misses of picks the panel showed count, once per bet: the quarter bet (main + safer line) once, the shown spread — not the hidden coin flip', w2 && w2['QUARTER SCORING'] === 1 && w2['REST & SCHEDULE'] === 1 && !w2.PACE, w2); }
  const lb = S.learnBlock('nba');
  check('…the next readings are told to weigh the readings that would have warned more, and to think the missing ones through', /weigh these more: QUARTER SCORING ×2/.test(lb) && /Readings your misses asked for[^\n]*BENCH LAPSES — how often each bench gives up an 8-0 run/.test(lb) && !/LINE MOVEMENT|NONE/.test(lb), (lb.match(/Readings[^\n]*/g) || []).join(' | '));
  const rh = txtOf(S.recordHtml());
  check('…📈 shows what would have helped, per sport', /What would have helped \(from \d+ reviewed misses\)/.test(rh) && /QUARTER SCORING ×2/.test(rh) && /Readings to add or take deeper: [^)]*BENCH LAPSES ×1/.test(rh), (rh.match(/What would have helped.{0,160}/) || [''])[0]);
  const dr = S.diagReport(), drl = dr.split('\n'), at = drl.findIndex(l => /^READINGS THE MISSES ASKED FOR/.test(l));
  check('…and the 🔧 report carries the readings the misses asked for, near the top (the report is cut at 60 000 characters), so they can be sent back and built', at > 0 && at <= 6 && /^Real's sign-in on this tab/.test(drl[3]) && /\[nba\] add \/ take deeper: BENCH LAPSES ×1 — how often each bench gives up an 8-0 run/.test(dr) && dr.indexOf('READINGS THE MISSES') < dr.indexOf('[A review asked for a reading built on odds'), drl.slice(0, 6).map(l => l.slice(0, 60)));

  // ---- the review itself, end to end: told which readings were used; its answer reaches the learner and the Results tab
  {
    const store2 = { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
    const fin = { id: 78, sport: 'nba', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 112, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'IND', name: 'Pacers' }, homeTeam: { id: 2, key: 'CLE', name: 'Cavaliers' }, gameEndDateTime: new Date(Date.now() - 3600e3).toISOString() };
    const fetch2 = async url => { const p = new URL(url).pathname; const body = /\/light$/.test(p) ? { game: fin } : /\/stats$/.test(p) ? { playerBoxScores: box(4, 12), gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 30, homeTeamScore: 28 }], teamBoxScores: [] } } : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    let asked = '';
    const R = load(['gradeOne', 'wrappedFetch', 'getLearn', 'fixTop'], store2, { fetch: fetch2, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: body => { asked = JSON.stringify(body.messages); return { picks: [{ ref: 'T1', type: 'team', market: '1st Quarter Spread', pick: 'CLE -2.5', confidence: 70, result: 'loss', actual: 'IND won the 1st 30-28' }], projections: [], misses: [{ ref: 'T1', pick: 'CLE 1st Quarter -2.5', flagged: 'no', underestimated: 'IND\'s fast start', reading: 'QUARTER SCORING', add: 'BENCH LAPSES: 8-0 runs given up per quarter' }], reads: [], summary: 's', playbook: [] }; } });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    const key = 'pred:nba:78';
    store2[key] = { at: Date.now() - 4 * 3600e3, kind: 'pre', sport: 'nba', label: 'IND @ CLE', names, bar: 60, sections: ['GAME', 'QUARTER SCORING', 'FOUL TROUBLE RIGHT NOW'], pred: { team_picks: [{ market: '1st Quarter Spread', pick: 'CLE -2.5', confidence: 70, team: 'CLE', counts: 'score', reason: 'r', against: 'a' }], player_props: [] } };
    const ok = await R.gradeOne(key, store2[key]);
    check('the review is told which readings the prediction was made from', ok && /THE READINGS IT WAS MADE FROM:\\nGAME · QUARTER SCORING · FOUL TROUBLE RIGHT NOW/.test(asked), (asked.match(/THE READINGS IT WAS MADE FROM:[^"]{0,90}/) || ['(not in the review)'])[0]);
    const f2 = R.fixTop(R.getLearn('nba')), g2 = store2[key].graded;
    check('…and its answer reaches the learner (the shown pick\'s miss, counted for NBA) and stays on the graded reading for the Results tab', f2 && f2.warned[0][0] === 'QUARTER SCORING' && f2.add[0][0] === 'BENCH LAPSES' && g2?.misses?.[0]?.reading === 'QUARTER SCORING', { fix: f2 && f2.warned.map(x => x[0]), graded: g2?.misses?.[0] });
    check('…the learner files a quarter pick under "quarter / period"', !!R.getLearn('nba').rec['quarter / period'], Object.keys(R.getLearn('nba').rec));
  }

  // ---- the reading starts from where the game is once everything has been gathered
  const runOnce = async (sport, gameObj, opts = {}) => {
    const id = gameObj.id, st = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
    let lights = 0, statsN = 0, claudeN = 0, firstBrief = '';
    const f = async url => {
      const p = new URL(url).pathname; let body = {};
      if (new RegExp(`/games/${id}/sport/${sport}/light$`).test(p)) { lights++; body = { game: { ...(opts.lightAt ? opts.lightAt(lights) : gameObj) } }; }
      else if (new RegExp(`/games/${id}/sport/${sport}/stats$`).test(p)) { statsN++; body = opts.statsAt ? opts.statsAt(statsN, lights) : { playerBoxScores: box(1, 6), gameBoxScore: { periods: [], teamBoxScores: [] } }; }
      else if (/\/players$/.test(p)) { if (!opts.fast) skew += 20000; body = opts.players || { players: [] }; } // (collect only: the gathering "takes" 20 s)
      if (body && body.__status) return { status: body.__status, ok: false, headers: { get: () => null }, json: async () => ({}) };
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body };
    };
    const read = { summary: 's', winner: { team: 'x', win_probability: 60, projected_score: '1-0' }, projected_points: { away: 104, home: 118 }, team_picks: [{ market: 'Spread', pick: 'CLE -7.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'GAME SCRIPT: x', risk_clear: 70 }], player_props: [], player_projections: [], key_factors: [], risks: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
    const R = load(['run', 'cur', 'wrappedFetch'], st, { fetch: f, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: body => { claudeN++; if (!firstBrief) firstBrief = JSON.stringify(body.messages); return read; } });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(R.cur, { key: `${sport}:${id}`, gameId: id, sport, watch: { id, sport }, preds: { pre: null, live: null, half: null, live2: null } });
    await R.run(opts.force !== false);
    const k = Object.keys(st).find(x => /^pred:/.test(x));
    return { saved: k ? st[k] : null, lights, statsN, claudeN, firstBrief };
  };
  { const g = Gm(22, 33, 10, 32, { season: 2026, awayTeam: { id: 1, key: 'IND', name: 'Pacers' }, homeTeam: { id: 2, key: 'CLE', name: 'Cavaliers' }, dateTime: new Date(Date.now() - 50 * 60000).toISOString() });
    const moved = { ...g, awayTeamScore: 28, timeRemainingMinutes: 9, timeRemainingSeconds: 42 };
    const r1 = await runOnce('nba', g, { lightAt: n => (n >= 3 ? moved : g) });
    check('a reading of a live game is made from the score once everything is gathered (22-33 when it began, 28-33 a minute later)', r1.saved?.live?.away === 28 && r1.saved?.live?.home === 33 && /28 - 33/.test(r1.firstBrief), { live: r1.saved?.live, lights: r1.lights });
    check('…and it keeps the readings it was made from, the teams made generic', Array.isArray(r1.saved?.sections) && r1.saved.sections.includes('GAME') && !r1.saved.sections.some(x => /\b(IND|CLE)\b/.test(x)), r1.saved?.sections?.slice(0, 8));
    const r2 = await runOnce('nba', g, { lightAt: n => (n >= 3 ? moved : g), statsAt: (n, lights) => (lights >= 3 ? { __status: 503 } : { playerBoxScores: box(1, 6), gameBoxScore: { periods: [], teamBoxScores: [] } }) });
    check('…but never the new score without its own box: Real\'s box not answering keeps what was gathered (22-33)', r2.saved?.live?.away === 22 && r2.claudeN === 2, { live: r2.saved?.live });
    const r3 = await runOnce('nba', g, { lightAt: n => (n >= 3 ? { ...g, awayTeamScore: 104, homeTeamScore: 118, status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0 } : g) });
    check('…a game decided while it was gathered isn\'t paid for: no Claude call, nothing saved', r3.claudeN === 0 && !r3.saved, { claude: r3.claudeN, saved: !!r3.saved });
    const level = n => (n >= 3 ? { ...g, period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 100, homeTeamScore: 100 } : g);
    const r6 = await runOnce('nba', g, { lightAt: level, force: false }), r7 = await runOnce('nba', g, { lightAt: level });
    check('…an automatic reading stops once regulation\'s clock has run out (level at "End 4th"), as the live check would; a Refresh still reads for the overtime', r6.claudeN === 0 && !r6.saved && r7.claudeN === 2 && !!r7.saved, { automatic: r6.claudeN, refresh: r7.claudeN });
    const r4 = await runOnce('nba', g, { fast: true, lightAt: n => (n >= 3 ? moved : g) });
    check('…a gathering that was quick anyway reads nothing more (no extra GETs)', r4.lights === 2 && r4.saved?.live?.away === 22, { lights: r4.lights }); }
  { const USA = 312911, ESP = 152926, SH = 4329433, AL = 4329426;
    const P = { [SH]: { id: SH, sport: 'tennis', teamId: USA, firstName: 'Ben', lastName: 'Shelton', displayName: 'B. Shelton', isMatchPlayer: true }, [AL]: { id: AL, sport: 'tennis', teamId: ESP, firstName: 'Carlos', lastName: 'Alcaraz', displayName: 'C. Alcaraz', isMatchPlayer: true } };
    const F = { [USA]: { id: USA, sport: 'tennis', key: 'USA', name: 'USA' }, [ESP]: { id: ESP, sport: 'tennis', key: 'ESP', name: 'Spain' } };
    const tg = { id: 501, sport: 'tennis', status: 'inprogress', awayTeamId: USA, homeTeamId: ESP, awayTeam: F[USA], homeTeam: F[ESP], awayPlayerId: SH, homePlayerId: AL, awayPlayer: P[SH], homePlayer: P[AL], dateTime: new Date(Date.now() - 40 * 60000).toISOString(), period: 2, periodName: '2nd Set', awayTeamScore: 1, homeTeamScore: 0, season: 2026 };
    const r5 = await runOnce('tennis', tg, { players: { players: [{ ...P[SH], team: F[USA] }, { ...P[AL], team: F[ESP] }] } });
    check('…tennis keeps its players as the sides (no re-read that would bring back the flags): "Ben Shelton vs Carlos Alcaraz"', /Ben Shelton/.test(r5.saved?.label || '') && !/team \d+/.test(r5.saved?.label || '') && r5.lights === 2, { label: r5.saved?.label, lights: r5.lights }); }
  Date.now = realNow;
  done();
})().catch(e => { Date.now = realNow; console.log('WRONG crashed: ' + (e && e.stack || e)); process.exitCode = 1; });
