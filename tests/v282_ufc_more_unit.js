// 1.95.0 — a fighter's page: the fights older than Real's, reach and rank, total strikes, takedowns tried. Everything made up.
'use strict';
const { check, done } = require('./_script'), { feed, tab } = require('./_feed');
const DAY = 864e5, T0 = Date.UTC(2026, 11, 20), iso = (d, h = 20) => new Date(T0 - d * DAY + h * 36e5).toISOString(), ME = '1531';
const NAMES = ['F.me', 'Jon Alpha', 'Ben Bravo', 'Cal Charlie', 'Dee Delta', 'Eli Echo', 'Old One', 'Old Two', 'Old Three'];
// Real: five fights, the newest of them a loss by strikes
const realG = [[10, 'Jon Alpha', 'L', 'Main · R1, 4:02\nPunch', 'KO/TKO'], [200, 'Ben Bravo', 'W', 'Main · R3\n30-27, 30-27, 30-27', 'UD'], [400, 'Cal Charlie', 'W', 'Main · R2, 2:00\nArmbar', 'Sub'], [600, 'Dee Delta', 'W', 'Main · R3\n29-28, 29-28, 29-28', 'UD'], [800, 'Eli Echo', 'W', 'Main · R1, 1:00\nPunch', 'KO/TKO']].map(([d, foe, wl, ctx, how], i) => ({ id: 9000 + i, status: 'final', isClosed: true, season: 2026, day: iso(d, 0).slice(0, 10), dateTime: iso(d), homeTeamId: +ME, awayTeamId: 2000 + i, homeTeam: { id: +ME, key: 'FME', name: 'Fred Me' }, awayTeam: { id: 2000 + i, key: 'FOE', name: foe }, homeTeamScore: wl === 'W' ? 1 : 0, awayTeamScore: wl === 'W' ? 0 : 1, context: ctx, display: { homeScoreDisplay: wl === 'W' ? how : 'L', awayScoreDisplay: wl === 'W' ? 'L' : how }, homeWins: 30, homeLosses: 4, homeTies: 0 }));
const ev = d => ({ id: d, name: 'made up', date: iso(d, 18), status: 'completed' }), me = { id: 77, name: 'Fred Me', height_inches: 70, reach_inches: 74, weight_lbs: 5, stance: 'Orthodox' };
const mk = (id, d, foe, win, m, r, time, detail = null) => ({ id, event: ev(d), fighter1: me, fighter2: { id: 500 + id, name: foe }, winner: win === 1 ? me : win === 0 ? { id: 500 + id, name: foe } : null, result_method: m, result_method_detail: detail, result_round: r, result_time: time, scheduled_rounds: 3, status: 'completed' });
const bdF = [mk(1, 10, 'Jon Alpha', 0, 'KO/TKO', 1, '0:58'), mk(2, 200, 'Ben Bravo', 1, 'Decision', 3, '5:00', '30-27 | 30-27 | 30-27'), mk(3, 400, 'Cal Charlie', 1, 'Submission', 2, '3:00'), mk(4, 600, 'Dee Delta', 1, 'Decision', 3, '5:00', '29-28 | 29-28 | 29-28'), mk(5, 800, 'Eli Echo', 1, 'KO/TKO', 1, '4:00'),
  mk(6, 1000, 'Old One', 1, 'Decision', 3, '5:00', '29-28 | 28-29 | 29-28'), mk(7, 1200, 'Old Two', 0, 'Submission', 2, '1:30'), mk(8, 2000, 'Old Three', 1, 'TKO', 1, '2:00'), { ...mk(9, 5, 'Next Man', 1, 'x', 1, '1:00'), status: 'scheduled', winner: null, result_method: null }];
const st = (fid, who, n) => ({ id: fid * 10 + who, fight_id: fid, fighter: { id: who === 0 ? 77 : 500 + fid }, significant_strikes_landed: n, significant_strikes_attempted: n * 2, head_strikes_landed: n, body_strikes_landed: 0, leg_strikes_landed: 0, total_strikes_landed: n + 5, takedowns_landed: 1, takedowns_attempted: 4, knockdowns: 0, submissions_attempted: 0, control_time_seconds: 90 });
const zero = (fid, who) => ({ ...st(fid, who, 0), total_strikes_landed: 0, takedowns_landed: 0, takedowns_attempted: 0, control_time_seconds: null, significant_strikes_attempted: 0 });
const stats = [1, 2, 3, 4, 5, 6, 7].flatMap(f => [st(f, 0, 10 * f), st(f, 1, 3)]).concat([zero(8, 0), zero(8, 1)]);
const answers = (o = {}) => ({ '/mma/v1/fighters?search=Fred%20Me&per_page=100': { data: o.fighters || [me, { id: 78, name: 'Freddy Me De Santos' }] }, 're:^/mma/v1/fights\\?fighter_ids\\[\\]=77': { data: o.fights || bdF }, 're:^/mma/v1/fight_stats': { data: stats }, '/mma/v1/rankings': { data: [{ weight_class: { name: 'Lightweight' }, rankings: [{ rank: 3, is_champion: false, fighter: { id: 77 } }] }] } });
const names = ['sxPut', 'sxPathUfc', 'sxUfcParse', 'sxSeries', 'bslUf', 'sxEst', 'sxEstQ', 'sxLnOf', 'sxGamesOf', 'sxStatsAll', 'bslStats', 'bslBody', 'sxEnt', 'sxProfile', 'sxUse', 'sxModel', 'bslAs', 'sxLdSolo'];
const sel = { sp: 'ufc', k: 't', id: ME, n: 'Fred Me' }, Q = (stat, x = {}) => ({ stat, part: 'full', venue: 'all', opp: 'all', side: 'o', win: 'szn', sea: 'cur', ...x });
async function open(F, o = {}) {
  const S = tab(names, F, o); S.view.sx = { sel, stat: 'win', part: 'full', mode: 't', venue: 'all', opp: 'all', side: 'o', win: 'szn', sea: 'cur' };
  S.sxPut(S.sxPathUfc(ME), S.sxUfcParse({ games: realG }, 'ufc', ME), 1e9); for (let i = 0; i < 8; i++) { S.bslUf(ME); await S.go(3000); }
  return S;
}
(async () => {
  const F = feed(answers()), S = await open(F), U = S.bslUf(ME);
  check('proven and read: three older fights, newest first', U && U.older.map(g => g.on).join() === 'Old One,Old Two,Old Three', U && U.older.map(g => g.on));
  check('the fight to come is no fight', U && !U.older.some(g => g.on === 'Next Man'));
  const [a, b, c] = U.older;
  check('a split decision: SD, three rounds, the distance', a.sv[0][1] === 'SD' && a.rds === 3 && a.dist === true && a.wl === 'W', a.sv);
  check('a loss by submission at 1:30 of the 2nd: 1.3 rounds, L beside his, theirs in ow', b.sv[0][1] === 'L' && b.ow === 'Sub' && b.rds === 1.3 && b.dist === false, [b.ow, b.rds]);
  check('a TKO at 2:00 of the 1st: 0.4 rounds, KO/TKO', c.sv[0][1] === 'KO/TKO' && c.rds === 0.4, c.rds);
  check('a fight with every number 0 was not kept: no totals for it', !c.bdx && !!a.bdx);
  check('the requests are one each and the contract is kept', F.bad.length === 0 && F.n(/fights\?/) === 1 && F.n(/fight_stats/) === 1, [F.asked]);
  const ser = S.sxSeries(sel, Q('win'));
  check('the chart has 8 fights, five of Real\'s and three older', ser.games.length === 8, ser.games.length);
  check('counted by hand: won 6 of 8', ser.games.filter(g => g.v === 1).length === 6, ser.games.map(g => g.v));
  const td = S.sxSeries(sel, Q('td'));
  check('takedowns: the older fights 1 each, none for the one with nothing kept', td.games.slice(-3).map(g => g.v).join() === '1,1,', td.games.map(g => g.v));
  const ts = S.sxSeries(sel, Q('tstr'));
  check('total strikes: every fight with numbers, Real\'s too (10f + 5)', ts.games.slice(0, 2).map(g => g.v).join() === '15,25', ts.games.map(g => g.v));
  const L = S.sxStatsAll('ufc', 't', 'for', undefined);
  check('the pill stands', S.bslStats(sel, L).some(s => s.key === 'tstr'));
  const paths = [...S.sxUse];
  check('no read of Real is asked for an older fight', !paths.some(p => /bd\d/.test(p)), paths);
  // the page's own line and estimate: Real's fights alone
  const plain = await open(feed({}), {}), P0 = plain.sxLnOf(sel, Q('rds'), 'n', plain.sxSeries(sel, Q('rds')).games), P1 = S.sxLnOf(sel, Q('rds'), 'n', S.sxSeries(sel, Q('rds')).games);
  check('the page\'s line is what it was without the second source', !!P0 && P0.v != null && JSON.stringify(P0.v) === JSON.stringify(P1 && P1.v), [P0, P1]);
  const e0 = plain.sxEst(sel, Q('rds')), e1 = S.sxEst(sel, Q('rds'));
  check('and so is our estimate of the rounds', e0 && e1 && e0.v === e1.v && e0.n === e1.n, [e0 && e0.v, e0 && e0.n, e1 && e1.v, e1 && e1.n]);
  const body = S.bslBody(sel);
  check('the Stats page: ranked, reach, height, stance', body.map(r => `${r.l} ${r.v}`).join('; ') === 'Ranked No. 3 Lightweight; Reach 74 in; Height 5 ft 10 in; Stance Orthodox', body.map(r => `${r.l} ${r.v}`));
  const pf = S.sxProfile(sel, { pg: 'stats' }), flat = JSON.stringify(pf.secs);
  check('the Stats page counts 8 fights and his Takedowns row is filled', pf.n === 8 && /The fighter/.test(flat), pf.n);
  const m = S.sxModel(), seen = m && S.bslAs(m, x => ({ n: x.games.length, sv: x.games.some(g => (g.sv || []).some(v => /TOTAL STR|TD TRIED/.test(v[0]))) }));
  check('what Claude may be told is read from Real\'s five fights alone, none of the second source\'s numbers on them', m && m.games.length === 8 && seen && seen.n === 5 && !seen.sv, [m && m.games.length, seen]);
  check('and the page keeps its eight', S.sxModel().games.length === 8);
  const ld = k => S.sxLdSolo(sel, Q(k), { key: k, kind: 'bin' }, 'full', null, (v, w) => ({ v, ...w }), (v, w) => ({ v, ...w }));
  check('a number for every stat: the chance to win is by Real\'s five', ld('win') && /by their own record, 5 /.test(ld('win').ldb), ld('win'));
  // the lookup must be proven
  const wrong = await open(feed(answers({ fights: [mk(1, 10, 'Someone Else', 0, 'KO/TKO', 1, '0:58'), ...bdF.slice(1)] })));
  check('his newest fight against another man: no proof, nothing shown', wrong.bslUf(ME) === null && wrong.sxSeries(sel, Q('win')).games.length === 5);
  const flip = await open(feed(answers({ fights: [mk(1, 10, 'Jon Alpha', 1, 'KO/TKO', 1, '0:58'), ...bdF.slice(1)] })));
  check('the newest came out the other way: nothing', flip.bslUf(ME) === null);
  const King = feed({ ...answers({ fighters: [] }), '/mma/v1/fighters?search=Me&per_page=100': { data: [{ ...me, name: 'King Me' }] } });
  const k = await open(King);
  check('a nickname where the name should be ("King Green" is Bobby Green): found by the surname, proven by the fights', k.bslUf(ME) && k.bslUf(ME).older.length === 3);
  // bad days
  const off = await open(feed(answers()), { settings: { edgeFeed: false } });
  check('switched off: Real\'s five alone, nothing asked', off.bslUf(ME) === null && off.sxSeries(sel, Q('win')).games.length === 5 && off.bslStats(sel, L).every(s => s.key !== 'tstr'));
  const plan = await open(feed(answers()).plan(/./));
  check('a plan that is over: Real\'s five alone', plan.sxSeries(sel, Q('win')).games.length === 5 && plan.bslUf(ME) === null);
  const slow = await open(feed(answers()).wait(/./, 600, 99));
  check('an answer that never comes: Real\'s five, no waiting word', slow.sxSeries(sel, Q('win')).games.length === 5 && slow.bslUf(ME) === null);
  done();
})();
