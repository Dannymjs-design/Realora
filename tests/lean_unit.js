// Top picks that all lean on the same outcome (issue 5 from ATA @ LEC): the top picks all needed a low-scoring game,
// so one early goal sank several at once. The panel now says so when 3+ of the top picks (and 60% of them) share a lean.
const { load, check, done } = require('./_script');
const S = load(['topPicks', 'leanOf', 'leanFlag', 'topHtml', 'cur'], { settings: { minConf: 60 } });
const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
const T = (market, pick, confidence, team = 'game', counts = 'score', more = {}) => ({ market, pick, confidence, team, counts, ...more });
const P = (player, market, line, pick, confidence, more = {}) => ({ player, market, line, pick, confidence, projection: 1, ...more });
const rec = pred => ({ sport: 'soccer', names, pred: { player_projections: [{ player: 'Charles De Ketelaere', team: 'ATA' }, { player: 'Nikola Krstović', team: 'LEC' }], ...pred } });
const flagOf = pred => S.leanFlag(S.topPicks(pred), rec(pred));

// the reading from the report: the four main picks and the best prop
const ata = { team_picks: [T('Total Goals', 'Under 3.5', 80), T('LEC Team Total', 'Under 1.5', 78, 'LEC'), T('Both Teams To Score', 'No', 76), T('1st Half Total Goals', 'Under 1.5', 74), T('Moneyline (3-way)', 'ATA', 61, 'ATA')],
  player_props: [P('Charles De Ketelaere', 'Shots on Target', '2.5', 'under', 95)] };
const f = flagOf(ata);
check('ATA @ LEC: four of the top five need a low-scoring game → flagged', !!f && f.tag === 'low' && f.n === 4 && f.of === 5, f && f.txt);
check('…in plain words, naming what would sink them', !!f && /4 of these 5 need a low-scoring game — one early goal hurts them all at once\./.test(f.txt));
check('…and the shots-on-target prop is not counted as part of it', !!f && f.hit.length === 4 && !f.hit.includes(0), f && f.hit);
const html = S.topHtml(ata, rec(ata)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
check('the top-picks box carries the warning', /Same bet, 4 times: 4 of these 5 need a low-scoring game/.test(html), html.slice(0, 190));
check('each pick that shares the lean is marked', (S.topHtml(ata, rec(ata)).match(/leandot/g) || []).length === 4);

// a spread-out list is left alone
const mixed = { team_picks: [T('Total Goals', 'Under 3.5', 80), T('Moneyline (3-way)', 'ATA or Draw (double chance)', 78, 'ATA'), T('Total Corners', 'Over 8.5', 74, 'game', 'corners'), T('Total Cards', 'Under 5.5', 70, 'game', 'cards')], player_props: [P('Charles De Ketelaere', 'Shots on Target', '2.5', 'under', 95)] };
check('a spread-out top five is not flagged', flagOf(mixed) === null);
check('…and its box has no warning', !/Same bet/.test(S.topHtml(mixed, rec(mixed))));

// leaning on one side
const side = { team_picks: [T('Moneyline', 'ATA', 72, 'ATA'), T('Spread', 'ATA -0.5', 70, 'ATA'), T('ATA Team Total', 'Over 1.5', 68, 'ATA'), T('Total Cards', 'Under 5.5', 64, 'game', 'cards')], player_props: [P('Charles De Ketelaere', 'Goals', '0.5', 'over', 63)] };
const fs = flagOf(side);
check('four picks on Atalanta having a good game → flagged by team', !!fs && fs.tag === 'a' && fs.n === 4 && /lean on ATA having a good game/.test(fs.txt), fs && fs.txt);

// goals wanted everywhere
const high = { team_picks: [T('Total Goals', 'Over 1.5', 82), T('Both Teams To Score', 'Yes', 70), T('2nd Half Total Goals', 'Over 0.5', 77)], player_props: [] };
check('all three need goals → "All 3 need goals"', /All 3 need goals — a slow, tight game hurts them all at once\./.test(flagOf(high)?.txt || ''), flagOf(high)?.txt);

// a stat market has its own lean
const corners = { team_picks: [T('Total Corners', 'Over 8.5', 80, 'game', 'corners'), T('ATA Corners', 'Over 4.5', 74, 'ATA', 'corners'), T('1st Half Corners', 'Over 3.5', 70, 'game', 'corners')], player_props: [] };
check('three corner overs → "plenty of corners"', /All 3 lean on plenty of corners/.test(flagOf(corners)?.txt || ''), flagOf(corners)?.txt);

// tags
const tags = (t, isProp = false, alt = false) => [...S.leanOf(t, isProp, alt, names, () => 'a')].sort().join(',');
check('Under on a team total → low; Over on it → high + that team', tags(T('LEC Team Total', 'Under 1.5', 70, 'LEC')) === 'low' && tags(T('LEC Team Total', 'Over 0.5', 70, 'LEC')) === 'h,high');
check('clean sheet → low + that side; draw → draw; touchdowns under → its own stat', tags(T('ATA Clean Sheet', 'Yes', 60, 'ATA')) === 'a,low' && tags(T('Moneyline (3-way)', 'Draw', 60)) === 'draw' && tags(T('Total Touchdowns', 'Under 4.5', 60, 'game', 'touchdowns')) === 'touchdowns low');
check('props: goals / points lean with the score, shots and passes don\'t', tags(P('X', 'Anytime Goalscorer', '0.5', 'under', 80), true) === 'low' && tags(P('X', 'Points', '24.5', 'over', 70), true) === 'a,high' && tags(P('X', 'Shots on Goal', '2.5', 'under', 80), true) === '' && tags(P('X', 'Passes', '40.5', 'over', 80), true) === '');
check('an alt line is read in its own direction', tags(P('X', 'Goals', '0.5', 'over', 50, { alt_line: 'Under 1.5', alt_confidence: 90 }), true, true) === 'low');
check('fewer than three top picks: nothing to flag', S.leanFlag(S.topPicks({ team_picks: [T('Total Goals', 'Under 3.5', 80), T('Both Teams To Score', 'No', 76)], player_props: [] }), rec({})) === null);
check('basketball wording has no "one early goal"', /need a low-scoring game — a fast, high-scoring game hurts them all at once/.test(S.leanFlag(S.topPicks({ team_picks: [T('Total', 'Under 228.5', 80), T('1st Half Total', 'Under 114.5', 76), T('BOS Team Total', 'Under 118.5', 72, 'BOS')], player_props: [] }), { sport: 'nba', names: { a: ['BOS'], h: ['NYK'] }, pred: {} })?.txt || ''));
done();
