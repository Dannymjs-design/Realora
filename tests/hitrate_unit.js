// Hit rates (issue 2 from ATA @ LEC): "De Ketelaere SOT Under 2.5 95% · hit 1/10" meant he went OVER once.
// The panel now always says how often the pick itself won (9/10), counted from Real's game logs where it can.
const { load, check, done } = require('./_script');
const S = load(['ownHitRates', 'pickHitRate', 'hitOf', 'hitTxt', 'propRow', 'topHtml', 'PICKS_SYSTEM', 'PICKS_HINT', 'cur'], { settings: { minConf: 60 } });
const log = (vals, label, extra = {}) => vals.map(v => ({ played: true, statValues: [{ label: 'min', value: 80 }, { label, value: v }], ...extra }));
const games = (cols) => cols[Object.keys(cols)[0]].map((_, i) => ({ played: true, statValues: Object.entries(cols).map(([label, vals]) => ({ label, value: vals[i] })) }));
const d = {
  key: [{ id: 1, firstName: 'Charles', lastName: 'De Ketelaere' }, { id: 2, firstName: 'Nikola', lastName: 'Krstović' }, { id: 3, firstName: 'Ederson', lastName: 'Silva' }],
  feeds: [
    { playerBoxScores: [...games({ sot: [1, 0, 3, 2, 1], goal: [0, 0, 1, 0, 0], pass: ['31/38', '28/35', '40/44', '22/30', '35/41'] }), { played: false, statValues: [] }, ...games({ sot: [0, 2, 1, 0, 1], goal: [0, 1, 0, 0, 0], pass: ['30/36', '29/33', '33/40', '18/25', '41/47'] }), ...games({ sot: [9], goal: [3], pass: ['50/50'] })] }, // an 11th game is not counted
    { playerBoxScores: games({ chance: [3, 2, 1, 4, 0, 2, 2, 5, 1, 3], sot: [1, 1, 0, 2, 0, 1, 1, 3, 0, 1] }) },
    null, // no log for this one
  ],
};
const pred = { player_props: [
  { player: 'Charles De Ketelaere', market: 'Shots on Target', line: '2.5', pick: 'under', projection: 1.1, confidence: 95, hit_rate: '1/10', alt_line: 'Under 3.5', alt_confidence: 97, alt_hit_rate: '0/10' },
  { player: 'Nikola Krstovic', market: 'Shots (own line)', line: '1.5', pick: 'over', projection: 2.3, confidence: 68, hit_rate: '3/10', alt_line: '', alt_confidence: 0 },
  { player: 'C. De Ketelaere', market: 'Passes', line: '32.5', pick: 'over', projection: 31, confidence: 52, hit_rate: '', alt_line: '30+ Passes', alt_confidence: 66, alt_hit_rate: '' },
  { player: 'Ederson', market: 'Tackles', line: '1.5', pick: 'over', projection: 2.2, confidence: 64, hit_rate: '6/10', alt_line: '', alt_confidence: 0 },
  { player: 'Somebody Else', market: 'Shots', line: '0.5', pick: 'over', projection: 1, confidence: 61, hit_rate: '7/10', alt_line: '', alt_confidence: 0 },
  { player: 'Charles De Ketelaere', market: '1st Half Shots on Target', line: '0.5', pick: 'under', projection: 0.4, confidence: 62, hit_rate: '6/10', alt_line: '', alt_confidence: 0 },
  { player: 'Charles De Ketelaere', market: 'Anytime Goalscorer', line: '0.5', pick: 'under', projection: 0.2, confidence: 80, hit_rate: '2/10', alt_line: '', alt_confidence: 0 },
] };
S.ownHitRates(pred, d);
const [dk, kr, pass, ed, other, half, goal] = pred.player_props;
check('De Ketelaere SOT Under 2.5 — over once in ten → the pick won 9/10', dk.hit_rate === '9/10' && dk.hit_src === 'logs', dk.hit_rate);
check('…and its alt line Under 3.5 won 10/10', dk.alt_hit_rate === '10/10' && dk.alt_hit_src === 'logs', dk.alt_hit_rate);
check('an Over counts the games above the line (Krstović shots Over 1.5: 7/10)', kr.hit_rate === '7/10', kr.hit_rate);
check('made/attempted stats use the made number (passes Over 32.5: 4/10)', pass.hit_rate === '4/10', pass.hit_rate);
check('a "30+" rung means 30 or more (6/10)', pass.alt_hit_rate === '6/10', pass.alt_hit_rate);
check('games he didn\'t play are skipped, and only the last ten count', dk.hit_rate.endsWith('/10'));
check('no log for the player: Claude\'s own count is kept and marked', ed.hit_rate === '6/10' && ed.hit_src === 'claude' && other.hit_rate === '7/10' && other.hit_src === 'claude');
check('a first-half market can\'t be counted from whole-game logs: Claude\'s count stays', half.hit_rate === '6/10' && half.hit_src === 'claude');
check('anytime goalscorer Under 0.5: the games he didn\'t score (8/10)', goal.hit_rate === '8/10', goal.hit_rate);
check('pickHitRate needs at least three games', S.pickHitRate(d.feeds[0].playerBoxScores.slice(0, 2), 'Shots on Target', '2.5', false) === null);

// readings saved by older versions hold Claude's count, which for an under was sometimes the games that went over
const h = (t, alt) => { const x = S.hitOf(t, alt); return x && `${x.w}/${x.n}`; };
check('old reading, Under at 95% with "1/10" → shown as 9/10', h({ pick: 'under', confidence: 95, hit_rate: '1/10' }) === '9/10');
check('old reading, Under at 56% with "6/10" → left as 6/10', h({ pick: 'under', confidence: 56, hit_rate: '6/10' }) === '6/10');
check('old reading, Over → never flipped', h({ pick: 'over', confidence: 90, hit_rate: '2/10' }) === '2/10');
check('old reading, under alt line', h({ pick: 'under', confidence: 55, alt_line: 'Under 27.5', alt_confidence: 80, alt_hit_rate: '2/10' }, true) === '8/10');
check('new reading: the stored count is already the pick\'s own — never flipped', h({ pick: 'under', confidence: 95, hit_rate: '1/10', hit_src: 'claude' }) === '1/10');
check('nonsense is left alone', S.hitOf({ pick: 'under', hit_rate: '12/10' }) === null && S.hitOf({ pick: 'over', hit_rate: '' }) === null);

// what the panel says
const row = S.propRow(dk).replace(/<[^>]+>/g, '');
check('the prop row says "won 9 of last 10", never "hit 1/10"', /won 9 of last 10/.test(row) && !/hit 1\/10/.test(row) && /Under 3\.5 97% \(won 10 of last 10\)/.test(row), row.slice(0, 150));
S.cur.data = { sport: 'soccer', names: { a: ['ATA'], h: ['LEC'] }, pred };
const top = S.topHtml({ team_picks: [], player_props: [{ ...dk, confidence: 86, alt_confidence: 89 }] }).replace(/<[^>]+>/g, ' '); // (1.51: a line read at 90%+ is in "Rarely miss", never a top pick — the same prop at 86 / 89 here)
check('top picks say it the same way', /won 10 of last 10|won 9 of last 10/.test(top) && !/hit \d/.test(top), top.replace(/\s+/g, ' ').slice(0, 160));
check('Claude is asked for how often the pick itself won', /THE PICK ITSELF would have won/.test(S.PICKS_SYSTEM) && /"hit_rate":"6\/10"/.test(S.PICKS_HINT));
done();
