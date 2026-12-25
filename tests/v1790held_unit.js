// 1.79.0 — the lines of earlier readings Claude is told of in play ("# PICKS FROM EARLIER READINGS", each with where it stands now, and a drift
// update's moved lines), when the reading finishes after you moved to another game. Two cases, and only the first is changed:
//   ANOTHER GAME'S BOX (1, 2, 4a — the fix): the panel held the other game's team box, period rows and injury list, and 1.70.12 priced this
//     game's lines beside them: its corners settled this game's total, a player taken off here was still on. They are priced with the game
//     read's own now, as "# KEEP THE EARLIER LINES" has been since 1.30.
//   NO BOX YET, OR THIS GAME'S OWN (3, 4b — left as 1.70.12 has it, a team number's line byte for byte, the owner having frozen what Claude gets): with no team box on the
//     panel a team number's line has no "now" at all, and it goes on having none, though the reading holds one; with the game read itself on
//     screen the line is priced with the box on screen, a live check older or not.
// A games list's readings are pre-game ones: they hold no earlier line in play (5). Made-up games in Real's shapes, a stand-in Claude.
//   node tests/v1790held_unit.js   (RP_FILE=<another copy> runs it against that copy — on 1.70.12: 1a, 1b, 2a, 2b and 4a are wrong)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const A = 11, H = 22, sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const pl = (id, teamId, first, last, box) => ({ playerId: id, teamId, player: { id, firstName: first, lastName: last }, statValues: sv(box) });
const TM = { [A]: { id: A, key: 'AWY', name: 'Aways' }, [H]: { id: H, key: 'HOM', name: 'Homes' }, 33: { id: 33, key: 'OTA', name: 'Others' }, 44: { id: 44, key: 'OTH', name: 'Hosts' } };
const NOW = new Date(Date.now() - 80 * 60000).toISOString();
const LIVE = { soccer: { period: 2, periodName: '2nd Half', timeRemainingMinutes: 70, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 }, nba: { period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 66 } };
const game = (id, sport, a, h, more = {}) => ({ id, sport, season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: NOW, awayTeamId: a, homeTeamId: h, awayTeam: TM[a], homeTeam: TM[h], ...LIVE[sport], ...more });
const box = (a, h, col, star) => [pl(7, a, 'Jo', 'Starr', star), ...[1, 2, 3, 4, 5].flatMap(i => [pl(a * 10 + i, a, `Al${'bcdef'[i - 1]}`, `Away${'bcdef'[i - 1]}`, col), pl(h * 10 + i, h, `Ha${'bcdef'[i - 1]}`, `Home${'bcdef'[i - 1]}`, col)])];
/** Soccer's team boxes in Real's shape: corners a side, and one substitution map for the game (the same in both). */
const tbox = (a, h, ca, ch, subs = {}) => [[a, ca], [h, ch]].map(([teamId, cor]) => ({ teamId, statValues: sv({ sog: 4, cor, yellow: 1, red: 0, xG: '1.1' }), subMinutes: subs }));
const P = { confidence: 82, reason: 'r', against: 'a', risk: 'x', risk_clear: 70 };
const prop = (market, line, projection) => ({ ...P, player: 'Jo Starr', team: 'AWY', market, pick: 'over', line, projection, range_low: projection * 0.6, range_high: projection * 1.4 });
const PRE = { soccer: { team: [{ ...P, market: 'Total Corners', pick: 'Over 7.5', team: 'game', counts: 'other', projection: 10.5, confidence: 88 }], props: [prop('Shots', 2.5, 4)], pts: [1.4, 1.2] }, nba: { team: [], props: [prop('Points', 21.5, 27)], pts: [112, 110] } };
const stats = (sport, tb, star, inj = []) => ({ playerBoxScores: box(A, H, sport === 'soccer' ? { min: 70, chance: 1, sot: 0, g: 0 } : { min: 24, pts: 8, reb: 3 }, star), gameBoxScore: { teamBoxScores: tb, periods: sport === 'soccer' ? [{ sequence: 1, label: 'H1', awayTeamScore: 1, homeTeamScore: 0 }] : [[26, 24], [25, 27], [19, 15]].map(([x, y], i) => ({ sequence: i + 1, label: ['1st', '2nd', '3rd'][i], awayTeamScore: x, homeTeamScore: y })) }, stats: { injuries: inj } });

/** The requests of one in-play reading of game 1 (readingSteps — run()'s own way), the panel showing `scr` — { key, ... } put on `cur`. */
async function steps(sport, st, scr, o = {}) {
  const sink = [], pr = o.pr || PRE[sport], reading = { summary: 's', winner: { team: 'Homes', win_probability: 55, projected_score: 'x' }, projected_points: { away: pr.pts[0], home: pr.pts[1] }, team_picks: [], player_props: [], player_projections: [], key_factors: [], risks: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
  const claude = body => { const t = JSON.stringify(body), k = t.includes('# THE READING (fixed)') ? 'picks' : 'reading'; sink.push({ k, t: body.messages.map(m => (typeof m.content === 'string' ? m.content : m.content.map(c => c.text || '').join('\n'))).join('\n') }); return k === 'picks' ? { team_picks: [], player_props: [] } : JSON.parse(JSON.stringify(reading)); };
  const store = { settings: { apiKey: 'sk-ant-test', minConf: 60, saver: false, learn: false, dailyBudget: 50, model: 'claude-sonnet-5-5', totalsHigh: false } };
  const S = load(['cur', 'readingSteps', 'wrappedFetch', 'heldReadings'], store, { src: o.src || SRC, claude, fetch: async () => ({ status: 200, ok: true, headers: { get: () => null }, json: async () => ({}) }), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))) });
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  const names = { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, at0 = Date.now() - 4 * 3600e3;
  const pre = { at: at0, ver: '1.79.0', start: NOW, kind: 'pre', sport, label: 'AWY @ HOM', names, bar: 60, frac: 1, fracRaw: 1, live: null, pred: { ...reading, team_picks: pr.team, player_props: pr.props } };
  const g = game(1, sport, A, H, o.g), d = { game: g, live: true, stats: st, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, tags: {}, pbp: {} }, teamData: [{ team: TM[A] }, { games: [] }, TM[A], { team: TM[H] }, { games: [] }, TM[H]], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched: { [A]: [], [H]: [] }, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] };
  Object.assign(S.cur, { phase: 'done', preds: { pre: null, live: null, half: null, live2: null }, livePeriods: null, liveTeamBox: null, liveBox: null, liveInjuries: null }, scr || {});
  const was = { tb: S.cur.liveTeamBox, bx: S.cur.liveBox, inj: S.cur.liveInjuries, per: S.cur.livePeriods };
  await S.readingSteps({ target: { id: 1, sport }, kind: o.kind || 'live', game: g, data: d, predsThen: { pre }, opts: o.drift ? { reason: 'drift' } : {}, signal: new AbortController().signal, onStep: () => {}, myKey: `${sport}:1`, readAt: Date.now(), atHalf: false, bg: !!o.bg, label: 'AWY @ HOM' });
  const picks = (sink.find(x => x.k === 'picks') || {}).t || '', part = (h, t = picks) => { const i = t.indexOf(h); return i < 0 ? '' : t.slice(i).split('\n\n')[0]; };
  return { held: part('# PICKS FROM EARLIER READINGS').split('\n').slice(1), keep: part('# KEEP THE EARLIER LINES').split('\n').slice(1), all: sink.map(x => x.t).join('\n'), same: S.cur.liveTeamBox === was.tb && S.cur.liveBox === was.bx && S.cur.liveInjuries === was.inj && S.cur.livePeriods === was.per, S };
}
const line = (L, re) => (L || []).find(l => re.test(l)) || '';
(async () => {
  const star = { min: 55, chance: 1, sot: 0, g: 0 }, off = { 7: { subOffMinute: "55'" } };
  const here = stats('soccer', tbox(A, H, 5, 2, off), star);
  // another game on screen — soccer:2, in play, its own player taken off, its own corners
  const scr = { key: 'soccer:2', sport: 'soccer', watch: { id: 2, sport: 'soccer' }, game: game(2, 'soccer', 33, 44), gameAt: Date.now(), boxAt: Date.now(), liveBox: box(33, 44, { min: 70, chance: 2, sot: 1, g: 0 }, { min: 70, chance: 3, sot: 1, g: 0 }), liveTeamBox: tbox(33, 44, 9, 1, { 331: { subOffMinute: "60'" } }), livePeriods: [{ sequence: 1, label: 'H1', awayTeamScore: 1, homeTeamScore: 0 }], liveInjuries: [] };
  const M = await steps('soccer', here, scr), hP = line(M.held, /Starr/), hC = line(M.held, /Corners/);
  check('1a a reading that finishes after you moved on: a player taken off in the game read is said so in its held line — he adds nothing more', /subbed off 55/.test(hP) && !/~(?:[3-9]\d|100)% now/.test(hP), hP || M.held);
  check('1b … the read game\'s own corners stand beside its corners line (7 so far), never the other game\'s and never none', /7 (?:total )?corners so far/i.test(hC) && !/10 (?:total )?corners/i.test(hC), hC || M.held);
  check('1c … and the panel\'s own state is the screen\'s again after it', M.same, null);
  // the player taken off is the other game's, the read game's still on: same id in both boxes
  const still = await steps('soccer', stats('soccer', tbox(A, H, 5, 2), star), { ...scr, liveTeamBox: tbox(33, 44, 9, 1, off) }), sP = line(still.held, /Starr/);
  check('2a a player off in the game on screen is never taken for one off in the game read', sP && !/subbed off/.test(sP) && /~\d+% now/.test(sP), sP || still.held);
  // his own game's injury list
  const inj = [{ playerId: 7, player: { id: 7, firstName: 'Jo', lastName: 'Starr' }, status: 'Out for the game' }], bstar = { min: 20, pts: 15, reb: 4 };
  const scrN = { key: 'nba:2', sport: 'nba', watch: { id: 2, sport: 'nba' }, game: game(2, 'nba', 33, 44), gameAt: Date.now(), boxAt: Date.now(), liveBox: box(33, 44, { min: 24, pts: 9, reb: 3 }, bstar), liveTeamBox: [], livePeriods: [], liveInjuries: [] };
  const I = await steps('nba', stats('nba', [], bstar, inj), scrN), iP = line(I.held, /Starr/), I0 = await steps('nba', stats('nba', [], bstar), { ...scrN, liveInjuries: inj }), i0 = line(I0.held, /Starr/), pc = l => +((l.match(/~(\d+)% now/) || [])[1] ?? NaN);
  check('2b Real\'s injury list is the read game\'s own: out there, his Over is nearly gone; out in the game on screen only, it isn\'t', iP && i0 && (/lost|out|hurt|injur/i.test(iP) || pc(iP) < 15) && pc(i0) >= 20 && !/hurt|injur|out for/i.test(i0), [iP, i0]);
  // the game on screen is the one read, its box on screen from before the substitution
  const own = { ...scr, key: 'soccer:1', watch: { id: 1, sport: 'soccer' }, game: game(1, 'soccer', A, H), liveBox: here.playerBoxScores, liveTeamBox: tbox(A, H, 5, 2, off), livePeriods: here.gameBoxScore.periods };
  const O = await steps('soccer', here, own); check('3a (guard) the game read on screen with the same box: the same words as with another game there', O.held.length === 2 && O.held.join('|') === M.held.join('|') || O.held.length === 2 && /subbed off 55/.test(line(O.held, /Starr/)), [O.held, M.held]);
  // left as 1.70.12 has it: the same requests' lines from 1.70.12 itself — a team number's byte for byte; a player's but for the two digits
  // 1.79.0's own minutes move in it on purpose (his chance now, what he is expected to add — tests/v1790_payload_unit.js's mask)
  const OLD = gitShow('83a2b52'), dig = l => l.replace(/~\d+% now/, '~#% now').replace(/expected ~\d+\.\d more/, 'expected ~# more'), asOld = (x, y) => x.length === y.length && x.every((l, i) => (/Starr/.test(l) ? dig(l) === dig(y[i]) : l === y[i])), held2 = async (what, scr2, re) => { const [x, y] = [await steps('soccer', here, scr2, { src: require('./_soc').noSoc(SRC) /* (the numbers by the minutes, as 1.70.12: soccer's own clock aside) */ }), await steps('soccer', here, scr2, { src: OLD })]; check(what, x.held.length === 2 && asOld(x.held, y.held) && re.test(line(x.held, /Corners/)), { here: x.held, there: y.held }); }, mv = x => (x.all.match(/[^\n]*Starr[^\n]*when made →[^\n]*/) || [''])[0];
  if (!OLD) noHistory(check, '83a2b52', '3b–3g and 4b against 1.70.12');
  else {
    const bare = /Over 7\.5 — 88% pre-game$/;
    await held2('3b the game read on screen, no team box on the panel yet: the corners line has no "now", byte for byte 1.70.12\'s — though the reading\'s own box has 7', { ...own, liveTeamBox: null }, bare);
    await held2('3c … nor with an empty one', { ...own, liveTeamBox: [] }, bare);
    await held2('3d … nor with nothing on the panel at all (a game just opened)', { key: 'soccer:1', sport: 'soccer', watch: own.watch, game: own.game }, bare);
    await held2('3e another game on screen, its team box not in yet: none either, byte for byte', { ...scr, liveTeamBox: null }, bare);
    await held2('3f … nor with nothing of the other game on the panel', { key: 'soccer:2', sport: 'soccer', watch: scr.watch, game: scr.game }, bare);
    await held2('3g the game read on screen with a box from before the substitution: the box on screen, byte for byte', { ...own, liveTeamBox: tbox(A, H, 4, 2) }, /6 corners so far/);
  }
  // a drift update: the lines that moved (sent when no earlier line is left to keep)
  const D = await steps('soccer', here, scr, { drift: true, pr: { ...PRE.soccer, team: [] } }), dm = (D.all.match(/[^\n]*Starr[^\n]*when made →[^\n]*/) || [''])[0];
  check('4a a drift update\'s moved lines are priced the same way beside another game\'s box', /subbed off 55/.test(dm), dm);
  if (OLD) for (const [w, s2] of [['the game read on screen with no box yet', { ...own, liveTeamBox: null }], ['another game on screen with none', { ...scr, liveTeamBox: null }]]) { const [x, y] = [await steps('soccer', here, s2, { drift: true, pr: { ...PRE.soccer, team: [] } }), await steps('soccer', here, s2, { drift: true, pr: { ...PRE.soccer, team: [] }, src: OLD })]; check(`4b a drift update's moved lines, ${w}: as 1.70.12 words them`, x.held.length === 1 && asOld(x.held, y.held) && !!mv(x) && asOld([mv(x)], [mv(y)]), [x.held, y.held, mv(x), mv(y)]); }
  // a games list's reading
  const B = await steps('soccer', here, scr, { kind: 'pre', bg: true });
  check('5 (guard) a games list\'s reading is a pre-game one, even were its game to start under it: no earlier line held, none kept', !B.held.length && !B.keep.length && B.S.heldReadings({ pre: { at: 1, pred: {} } }, 'pre').length === 0, [B.held, B.keep]);
  done();
})().catch(e => { check('the test ran', false, e && e.stack); done(); });
