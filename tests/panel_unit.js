// Panel wording checks without a browser (the panel is built as text first):
//  • issue 3 from ATA @ LEC — "4 picks have slipped" listed only 3: now all are listed, or the rest are counted ("and 3 more");
//  • the Total / Spread tiles show the whole game's line in goals / points — not corners, a half, or one team's total;
//  • while a fresh read is made, the reading on screen stays up (with a line saying what's happening) instead of going blank.
const { load, check, done } = require('./_script');
const S = load(['predHtml', 'andMore', 'cur', 'view', 'settings', 'trackPick'], { settings: { minConf: 60, auto: true } });
const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
const T = (market, pick, confidence, team = 'game', counts = 'score', more = {}) => ({ market, pick, confidence, team, counts, reason: 'r', ...more });
const reading = team_picks => ({ at: Date.now() - 20 * 60000, ver: 'test', kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names, frac: 1, fracRaw: 1, bar: 60, live: null, model: 'claude-sonnet-5-5', cost: 0.1,
  pred: { summary: 'Tight, low-scoring game expected.', winner: { team: 'ATA', win_probability: 52, projected_score: 'ATA 1 - LEC 1' }, projected_points: { away: 1.4, home: 1.1 }, team_picks, player_props: [], player_projections: [], poll_picks: [], key_factors: [], risks: [] } });
const live = (a, h, min) => ({ id: 61698, sport: 'soccer', status: 'inprogress', period: 1, timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, periodName: 'H1' });
const show = (rec, game) => { S.cur.data = rec; S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.game = game; S.cur.sport = 'soccer'; S.cur.phase = 'done'; S.view.tab = 'team'; return S.predHtml(); };
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

// ---- the slipped banner: ATA went 1-0 at 5' and 2-0 at 6'
const four = reading([T('Total Goals', 'Under 3.5', 80), T('LEC Team Total', 'Under 1.5', 78, 'LEC'), T('ATA Team Total', 'Under 2.5', 76, 'ATA'), T('Both Teams To Score', 'No', 76), T('1st Half Total Goals', 'Under 1.5', 74), T('Moneyline (3-way)', 'Draw', 62),
  T('Total Corners', 'Over 8.5', 66, 'game', 'corners', { projection: 10 })]);
const banner = html => (text(html).match(/\d+ picks? ha(?:ve|s) slipped .*?(?=A fresh read|Press Refresh)/) || [''])[0]; // 1.21: "N picks have slipped — now under 50%, or 20+ points below where they were made"
const b4 = banner(show(four, live(2, 0, 6)));
const said = +(b4.match(/(\d+) picks? ha(?:ve|s) slipped/) || [])[1], listed = (b4.match(/→ ~\d+%/g) || []).length;
check('2-0 after 6\': four picks have slipped (Under 3.5, ATA Under 2.5, BTTS No, the draw)', said === 4, b4.slice(0, 330));
check('…and lists every one of them (the count matches the list)', said === listed && !/and \d+ more/.test(b4), `${said} said, ${listed} listed`);
const nine = reading([...Array(9)].map((_, i) => T(`Goals market ${'ABCDEFGHI'[i]}`, `Under ${2.5 + (i % 2)}`, 80 - i)));
const b9 = banner(show(nine, live(2, 0, 6)));
const said9 = +(b9.match(/(\d+) picks have slipped/) || [])[1], listed9 = (b9.match(/→ ~\d+%/g) || []).length, more9 = +(b9.match(/and (\d+) more/) || [])[1] || 0;
check('nine slipped: the first five are listed and the rest are counted', said9 === 9 && listed9 === 5 && more9 === 4, `${said9} said, ${listed9} listed, and ${more9} more`);
check('andMore: short lists whole, long lists add up', S.andMore(['a', 'b', 'c', 'd']).length === 4 && S.andMore(['a', 'b', 'c', 'd', 'e', 'f']).length === 6 && S.andMore([1, 2, 3, 4, 5, 6, 7]).join() === '1,2,3,4,5,and 2 more');
check('the score line shows the live score', /LIVE · ATA 2-0 LEC/.test(text(show(four, live(2, 0, 6)))));

// ---- the tiles
const tiles = html => Object.fromEntries([...html.matchAll(/<div class="k">([^<]+)<\/div><div class="v">(.*?)<\/div>/g)].map(m => [m[1], text(m[2]).trim()]));
const t1 = tiles(show(reading([T('Total Corners', 'Over 7.5', 90, 'game', 'corners', { projection: 10 }), T('1st Half Total Goals', 'Under 1.5', 85), T('LEC Total Goals', 'Under 1.5', 83, 'LEC'), T('Total Goals', 'Under 3.5', 80),
  T('1st Half Spread', 'ATA +0.5', 88, 'ATA'), T('Asian Handicap', 'ATA +1.5', 81, 'ATA')]), null));
check('Total tile is the game total in goals — not corners, a half, or one team\'s', /^Under 3\.5 80%$/.test(t1.Total), t1.Total);
check('Spread tile is the whole game\'s — not the 1st-half spread', /^ATA \+1\.5 81%$/.test(t1.Spread), t1.Spread);
const t2 = tiles(show(reading([T('Total Corners', 'Over 7.5', 90, 'game', 'corners', { projection: 10 })]), null));
check('no game total among the picks: no Total tile at all (rather than a corners line)', t2.Total === undefined, JSON.stringify(t2));
const t3 = tiles(show(reading([{ market: 'Total', pick: 'Over 2.5', confidence: 71, reason: 'r' }, { market: 'Spread', pick: 'ATA -0.5', confidence: 64, reason: 'r' }]), null)); // an older reading: no team / counts fields
check('older readings without team / counts still fill both tiles', /^Over 2\.5 71%$/.test(t3.Total) && /^ATA -0\.5 64%$/.test(t3.Spread), JSON.stringify(t3));

// ---- a fresh read on its way: the current reading stays up
show(four, live(2, 0, 6)); S.cur.phase = 'busy'; S.cur.step = 'Score changed (0-0 → 2-0): reading the game so far';
const busy = S.predHtml();
check('during a fresh read the picks and the live score stay on screen', /class="working"/.test(busy) && /Score changed \(0-0 → 2-0\)/.test(busy) && /LIVE · ATA 2-0 LEC/.test(text(busy)) && /Under 3\.5/.test(busy));
check('…and there\'s no Refresh button to press twice', !/data-act="refresh"/.test(busy));
S.cur.phase = 'done';
check('nothing odd printed anywhere', !/undefined|NaN|\[object Object\]|null%/.test(text(show(four, live(2, 0, 6))) + text(show(nine, live(2, 1, 16)))));
done();
