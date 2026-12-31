// 1.95.0 — a tennis player's page: ranking and points, career, the meetings of all time; serve and return by set only where Real's own don't come to the points it counts. Everything made up.
'use strict';
const { check, done } = require('./_script'), { feed, tab } = require('./_feed');
const ME = '900', day = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
const p = (id, n) => ({ id, full_name: n, first_name: n.split(' ')[0], last_name: n.split(' ').slice(1).join(' ') });
const me = p(1, 'Ann Made'), foe = p(2, 'Bea Other');
const odd = [['1st%', '60.5%'], ['1st won', '47.8%'], ['2nd won', '45.0%'], ['df', '4'], ['SVPW', '36/76']], good = [['1st%', '58.7%'], ['1st won', '70.5%'], ['2nd won', '53.6%'], ['df', '3'], ['SVPW', '46/75']];
const ms = (n, a, b, c, t, r) => ({ set_number: n, first_serve_pct: a, first_serve_points_won_pct: b, second_serve_points_won_pct: c, total_service_points_won_pct: t, total_return_points_won_pct: r });
const answers = (o = {}) => ({
  '/atp/v1/players?search=Made&per_page=100': { data: o.atp || [] }, '/wta/v1/players?search=Made&per_page=100': { data: o.wta || [me] },
  '/wta/v1/players?search=Other&per_page=100': { data: [foe] }, '/atp/v1/players?search=Other&per_page=100': { data: [] },
  '/wta/v1/rankings?player_ids[]=1&per_page=100': { data: [{ player: me, rank: 7, points: 3210, ranking_date: o.date || day(3) }] },
  '/wta/v1/player_career_stats?player_ids[]=1': { data: [{ player: me, singles_wins: 120, singles_losses: 40, career_titles: 3 }] },
  '/wta/v1/head_to_head?player1_id=1&player2_id=2': { data: { player1: foe, player2: me, player1_wins: 2, player2_wins: 5 } },
  're:^/wta/v1/matches\\?player_ids\\[\\]=1': { data: [{ id: 33, player1: me, player2: foe, tournament: { start_date: day(12), end_date: day(8) } }] },
  '/wta/v1/match_stats?match_ids[]=33&player_ids[]=1&per_page=100': { data: [ms(0, 45, 50, 46, 47.8, 40), ms(1, 50, 55, 45, 50, 38), ms(2, 40, 45, 45, 45, 42)] },
});
const names = ['sxSee', 'bslTnHtml', 'bslServeOdd', 'bslTen'];
const sel = { sp: 'tennis', k: 'p', id: ME, n: 'Ann Made' }, M = (o = {}) => ({ sp: 'tennis', sel, q: o.bar ? { bar: o.bar } : {}, pool: o.pool || [], card: { next: { oppTid: '901', opp: 'Other' } } });
const g = (box, o = {}) => ({ gid: 'm1', t: Date.now() - 10 * 864e5, opp: 'Other', oppFull: 'Bea Other', box, ...o });
async function open(F, o = {}, m = M()) { const S = tab(names, F, o); S.view.sx = { sel }; S.sxSee('t', 'tennis', '901', 'Bea Other', ''); let h = ''; for (let i = 0; i < 8; i++) { h = S.bslTnHtml(m); await S.go(2000); } return { S, h: S.bslTnHtml(m), m }; }
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
(async () => {
  const F = feed(answers()), { S, h } = await open(F), t = text(h);
  check('ranking and points', t.includes('Ranking No. 7 · 3,210 points'), t);
  check('career record and titles', t.includes('Career 120-40 in singles · 3 titles'));
  check('all time against the next, from this player\'s side (5-2, not 2-5)', t.includes('All time vs Other 5-2 ahead'), t);
  check('the contract is kept, one read each', F.bad.length === 0 && F.n(/rankings/) === 1 && F.n(/head_to_head/) === 1, F.asked);
  check('Real\'s serve figures come to its points: 58.7% of 75, over second serves less the doubles', S.bslServeOdd(good) === false);
  check('and here they don\'t', S.bslServeOdd(odd) === true);
  const pool = [g(odd)], bad = await open(feed(answers()), {}, M({ bar: 'm1', pool }));
  check('a match whose figures don\'t add up: theirs, set by set', /Set 1 1st in 50% · won on 1st 55%, 2nd 45% · return points won 38%/.test(text(bad.h)) && /Set 2 /.test(text(bad.h)), text(bad.h));
  const fine = await open(feed(answers()), {}, M({ bar: 'm1', pool: [g(good)] }));
  check('a match that does: nothing by set, and no read for it', !/by set/.test(fine.h) && !fine.S.bdSt('/wta/v1/matches?player_ids[]=1&season=2026&per_page=100'), text(fine.h));
  const both = await open(feed(answers({ atp: [me] })));
  check('the same whole name on both tours: nothing', both.h === '', text(both.h));
  const old = await open(feed(answers({ date: day(90) })));
  check('a ranking of three months ago is not said', !text(old.h).includes('Ranking'));
  const off = await open(feed(answers()), { settings: { edgeFeed: false } });
  check('switched off: nothing', off.h === '');
  const plan = await open(feed(answers()).plan(/./));
  check('a plan that is over: nothing and no word', plan.h === '');
  const slow = await open(feed(answers()).wait(/./, 600, 99));
  check('an answer that never comes: nothing and no word', slow.h === '');
  done();
})();
