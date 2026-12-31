// 1.95.0 — a golfer's page: the holes round by round (held to Real's round scores), strokes gained, the tee time of the next round, the same event in earlier years. Everything made up.
'use strict';
const { check, done } = require('./_script'), { feed, tab } = require('./_feed');
const ME = '900', T = Date.UTC(2026, 10, 19, 13), PAR = [4, 5, 4, 3, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 4, 5];
const holes = (n, diff, upto = 18) => PAR.slice(0, upto).map((par, i) => ({ round_number: n, hole_number: i + 1, par, score: par + (diff[i] || 0) }));
const R1 = holes(1, { 0: -1, 1: -2, 3: 1 }), R2 = holes(2, { 5: 2 }, 18), R3 = holes(3, { 0: -1 }, 9), sum = L => L.reduce((t, x) => t + x.score, 0);
const on = (o = {}) => ({ gid: 'g1', t: T, sea: 2026, at: Date.now(), r: { tournamentName: 'The Made Up Classic', roundScores: [sum(R1), sum(R2)], currentRound: 2, thru: 'F', ...o } });
const sg = (n, t) => ({ round_number: n, sg_total: t, sg_off_tee: 0.5, sg_approach: t - 1, sg_around_green: null, sg_putting: -0.04, birdies: 2, eagles: null });
const tt = (round, when, tee, names) => ({ round_number: round, tee_time: when, start_tee: tee, participants: names.map(([id, n]) => ({ player: { id, display_name: n } })) });
const answers = (o = {}) => ({
  '/pga/v1/tournaments?season=2026&per_page=100': { data: [{ id: 6904, season: 2026, name: 'Made Up Classic', start_date: '2026-11-19T00:00:00.000Z', course_name: 'Seaside' }, { id: 7, season: 2026, name: 'Other Open', start_date: '2026-11-19' }] },
  '/pga/v1/tournaments?season=2025&per_page=100': { data: [{ id: 500, season: 2025, name: 'The Made Up Classic', course_name: 'Plantation' }] }, 're:^/pga/v1/tournaments\\?season=202[34]': { data: [] },
  '/pga/v1/players?search=Jay&per_page=100': { data: [{ id: 55, first_name: 'Jay', last_name: 'Leng', display_name: 'Leng, Jay' }, { id: 56, first_name: 'Jay', last_name: 'Other', display_name: 'Jay Other' }] },
  '/pga/v1/players?search=Leng&per_page=100': { data: [{ id: 55, first_name: 'Jay', last_name: 'Leng', display_name: 'Leng, Jay' }] },
  '/pga/v1/player_scorecards?tournament_ids[]=6904&player_ids[]=55&per_page=100': { data: o.holes || [...R1, ...R2, ...R3] },
  '/pga/v1/player_round_stats?tournament_ids[]=6904&player_ids[]=55&per_page=100': { data: [sg(-1, 3.25), sg(1, 2), sg(2, 1.25)] },
  '/pga/v2/tee_times?tournament_id=6904&round_number=3&per_page=100': { data: [tt(3, '1969-12-31T23:59:59.000Z', 1, [[55, 'Jay Leng']]), tt(3, o.tee || '2026-11-21T15:40:00.000Z', 10, [[55, 'Jay Leng'], [88, 'Bo Partner']])].slice(1) },
  '/pga/v1/tournament_results?tournament_ids[]=500&player_ids[]=55&per_page=100': { data: [{ tournament: { id: 500 }, position: 'T12', par_relative_score: -9, total_score: 271 }] },
});
const names = ['sxPut', 'sxPathLog', 'sxSeaOf', 'bslGfHtml', 'bslGolfer', 'bslGfRounds'];
const sel = { sp: 'golf', k: 'p', id: ME, n: 'Jay Leng', season: 2026 }, M = { sp: 'golf', sel, q: {}, pool: [], card: {} };
const NOW = Date.UTC(2026, 10, 20, 23);
async function open(F, o = {}, ev = on(), now = NOW) { const S = tab(names, F, { t0: now, ...o }); S.view.sx = { sel }; S.sxPut(S.sxPathLog('golf', ME, 2026), { sea: 2026, g: [], on: ev }, 1e9); let h = ''; for (let i = 0; i < 6; i++) { h = S.bslGfHtml(M); await S.go(2000); } return { S, h: S.bslGfHtml(M) }; }
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
(async () => {
  const F = feed(answers()), { S, h } = await open(F), t = text(h);
  S.bslGolfer('Leng, Jay'); await S.go(3000);
  check('found by the whole name in either order, one man only', (S.bslGolfer('Leng, Jay') || {}).id === 55 && (S.bslGolfer('Jay Leng') || {}).id === 55, t.slice(0, 80));
  check('round 1: its strokes and par counted from its holes', t.includes(`Round 1 ${sum(R1)} (−${72 - sum(R1)})`), `${sum(R1)}`);
  check('a round half played is said to be: thru 9', t.includes('thru 9'));
  check('an eagle doubled, a birdie once, a bogey boxed', /class="u2"/.test(h) && /class="u1"/.test(h) && /class="o1"/.test(h) && /class="o2"/.test(h));
  check('strokes gained for the round, a nought as 0 and never −0', t.includes('Strokes gained +2: off the tee +0.5, approach +1, putting 0'), t.slice(t.indexOf('Strokes gained +2'), t.indexOf('Strokes gained +2') + 80));
  check('the tee time of the next round, his tee and partner', /Round 3: \w{3} \d{1,2}:\d\d [AP]M, from the 10th tee, with Bo Partner/.test(t), t.slice(t.indexOf('next tee time'), t.indexOf('next tee time') + 100));
  check('at this event before: the year, the place, to par, the strokes, the other course', t.includes('2025 T12 · −9 · 271 strokes, at Plantation'), t.slice(t.indexOf('before')));
  check('one read of each, the contract kept', F.bad.length === 0 && F.n(/player_scorecards/) === 1 && F.n(/tournament_results/) === 1, F.asked);
  // Real's round score says otherwise
  const bad = await open(feed(answers()), {}, on({ roundScores: [sum(R1) + 1, sum(R2)] }));
  check('a round whose holes don\'t come to Real\'s score is not shown', !text(bad.h).includes('Round 1 ') && text(bad.h).includes('Round 2 '), text(bad.h).slice(0, 200));
  const all = await open(feed(answers()), {}, on({ roundScores: [sum(R1) + 1, sum(R2) + 1] }));
  check('none agrees: no holes at all', !/hole by hole/.test(all.h));
  const two = await open(feed({ ...answers(), '/pga/v1/players?search=Leng&per_page=100': { data: [{ id: 55, first_name: 'Jay', last_name: 'Leng' }, { id: 77, first_name: 'Jay', last_name: 'Leng' }] } }));
  check('two men of one name: nobody', two.h === '', two.h.slice(0, 60));
  const bare = x => (text(x).match(/next tee time (Round \d[^A-Z]*?\d\d [AP]M)/) || [])[1] || '';
  const past = await open(feed(answers()), {}, on(), Date.UTC(2026, 10, 21, 18));
  check('a tee time gone by is not the next one: no card, the rest stands', !/next tee time/.test(past.h) && /hole by hole/.test(past.h), text(past.h).slice(0, 80));
  const four = await open(feed({ ...answers(), '/pga/v2/tee_times?tournament_id=6904&round_number=4&per_page=100': { data: [tt(4, '2026-11-22T15:00:00.000Z', 1, [[55, 'Jay Leng']])] } }), {}, on({ roundScores: [sum(R1), sum(R2), sum(R3), 70], currentRound: 4 }), Date.UTC(2026, 10, 22, 23));
  check('after the fourth round no card says it is next', !/next tee time/.test(four.h), text(four.h).slice(0, 80));
  const late = await open(feed(answers({ tee: '2026-11-22T15:40:00.000Z' })));
  check('a time off the round\'s own day of the event: the time alone, no weekday', /next tee time Round 3: \d{1,2}:\d\d [AP]M, from the 10th/.test(text(late.h)), bare(late.h) || text(late.h).slice(0, 90));
  const wrongman = await open(feed(answers()), {}, on({ roundScores: [sum(R1) + 1, sum(R2) + 1] }));
  check('every round disagrees with Real: the wrong man or event, so no tee time and no earlier years either', wrongman.h === '', text(wrongman.h).slice(0, 120));
  const off = await open(feed(answers()), { settings: { edgeFeed: false } });
  check('switched off: nothing, nothing asked', off.h === '');
  const plan = await open(feed(answers()).plan(/./));
  check('a plan that is over: nothing and no word', plan.h === '');
  const slow = await open(feed(answers()).wait(/./, 600, 99));
  check('an answer that never comes: nothing and no word', slow.h === '');
  done();
})();
