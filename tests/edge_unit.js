// 1.26 — EDGE: each sports reading's summary goes to the user's own Edge server, and nothing else does.
// The user, Dec 2 2026: "this is a advanced request , i was seeing if on autoexit if i have a line that my other repo realora has info
// on state the projected outcome , if this isn't possible let me know , this will only be for sports of course and will help me set
// stop losses". Checks: nothing is sent without a key; with one, one POST to the Edge address with only the summary's fields, no
// cookies, the Edge key alone in its header (never the API key, never Real's sign-in); the winner's side, the names, the record and the
// typical miss as Edge takes them; tennis, golf and UFC never sent; the outcome in ⚙ ("Edge: sent …" / "not sent — why"); the key
// never shown again once saved; the request record allows a POST to the Edge address and says so.
const { load, check, done } = require('./_script');

const KEY = 'rk_' + 'aB3_dE5-gH7'.repeat(4).slice(0, 43);
const API_KEY = 'sk-ant-test-NEVER-SENT';
const sent = [];
let answer = { ok: true };
const store = {
  settings: { apiKey: API_KEY },
  'learn:nfl': { games: 61, rec: { winner: { w: 40, l: 21, p: 0 }, total: { w: 31, l: 21, p: 2 }, spread: { w: 18, l: 17, p: 1 }, moneyline: { w: 5, l: 5, p: 0 },
    'halftime winner': { w: 9, l: 3, p: 0 }, 'halftime total': { w: 4, l: 4, p: 0 } }, calibV: 2, score: { pre: { n: 52, tot: 52 * 10.6 * 10.6, mar: 52 * 9.2 * 9.2 } } },
};
const S = load(['edgeSummary', 'edgeSend', 'edgeConf', 'edgeStatusTxt', 'edgeChange', 'edgeSettingsHtml', 'edgeWinnerSide', 'netOk', 'netAll', 'netTally', 'diagReport', 'view', 'EDGE_DEFAULT'], store, {
  claude: (body, o) => { sent.push({ body, o }); return answer.status ? { __status: answer.status } : answer.net ? { __networkError: 'down' } : answer.finalUrl ? { __finalUrl: answer.finalUrl } : { ok: true }; },
});
const tick = () => new Promise(r => setTimeout(r, 5));

const NAMES = { a: ['LAC', 'Chargers', 'Los Angeles', 'Los Angeles Chargers'], h: ['BAL', 'Ravens', 'Baltimore', 'Baltimore Ravens', 'Baltimore <Ravens>', 'Baltimore Ravens'] };
const REC = {
  at: Date.UTC(2026, 10, 16, 15, 0), ver: 'test', start: '2026-11-16T18:00:00Z', kind: 'pre', names: NAMES, label: 'LAC @ BAL', sport: 'nfl',
  pred: { winner: { team: 'LAC', win_probability: 68, projected_score: 'LAC 27 - BAL 20' }, projected_points: { away: 27, home: 20 }, team_picks: [{ market: 'Spread', pick: 'LAC -6.5', confidence: 61 }], player_props: [{ player: 'J. Herbert', market: 'Passing Yards', line: '255.5' }], summary: 'a secret reading' },
  live: null, lines: { spread: -6.5, total: 44.5 }, briefChars: 412000,
};

(async () => {
  // No key: nothing is sent.
  check('no Edge key: nothing is sent, and ⚙ says it is off', S.edgeSend(REC, 'pred:nfl:88123') === false && sent.length === 0 && S.edgeStatusTxt() === 'Edge: off — no key, so nothing is sent.', S.edgeStatusTxt());
  check('…the address is Edge\'s own until one is typed', S.edgeConf().url === 'https://edgehq.up.railway.app' && S.EDGE_DEFAULT === 'https://edgehq.up.railway.app');

  // The key in ⚙: checked, saved, and never put back in the field.
  const field = (edge, value) => ({ dataset: { edge }, value });
  const bad = field('key', 'sk-ant-api03-something');
  S.edgeChange(bad);
  check('a key that isn\'t Edge\'s is refused, said, and the field emptied', !S.edgeConf().key && /isn't an Edge key/.test(S.view.edgeBad) && bad.value === '' && !store.edge, S.view.edgeBad);
  const good = field('key', '  ' + KEY + ' ');
  S.edgeChange(good);
  check('Edge\'s key is saved under its own name (apart from the settings with the API key), and the field emptied', S.edgeConf().key === KEY && store.edge.key === KEY && store.settings.edge === undefined && good.value === '');
  const html = S.edgeSettingsHtml();
  check('…never shown again in full: ⚙ shows its last four only', !html.includes(KEY) && html.includes(`saved (…${KEY.slice(-4)})`) && html.includes('Remove the key'), html.match(/placeholder="saved[^"]*"/)?.[0]);
  S.edgeChange(field('url', 'http://edge.example.com'));
  check('an address that isn\'t https is refused', /https/.test(S.view.edgeBad) && S.edgeConf().url === 'https://edgehq.up.railway.app', S.view.edgeBad);

  // The summary.
  const body = S.edgeSummary(REC, 'pred:nfl:88123');
  check('the summary is these fields and no others', JSON.stringify(Object.keys(body)) === JSON.stringify(['v', 'sport', 'league', 'gameId', 'slot', 'readAt', 'start', 'away', 'home', 'winner', 'total', 'margin', 'live', 'ver', 'record', 'miss']), Object.keys(body));
  { // (1.32) a reading's same-game combos stay off Edge: the summary is the same with them and without
    const withSgp = S.edgeSummary({ ...REC, sgp: { v: 1, bar: 60, ok: ['T1', 'T2'], leg: { T1: { c: 68, y: 1 }, T2: { c: 66, y: 1 } }, list: [{ id: 'c1', w: 'best', size: 2, legs: ['T1', 'T2'], c: 51, ind: 45, lift: 1.13, y: 1 }] } }, 'pred:nfl:88123');
    check('…a reading\'s same-game combos never reach it (the same summary with and without, no combo key)', JSON.stringify(withSgp) === JSON.stringify(body) && !/sgp|combo|legs/i.test(JSON.stringify(withSgp)));
  }
  { // (1.96.0, "Approved, all 7") …and of a reading made before the game with projections for its players, those numbers: one field more, and no other (tests/v309_bridge_unit.js has what is in it)
    const withPl = S.edgeSummary({ ...REC, pred: { ...REC.pred, player_projections: [{ player: 'Justin Hale', team: 'LAC', stats: [{ stat: 'C/ATT', value: 22, att: 33 }, { stat: 'PYDS', value: 255.5, low: 180, high: 320 }] }] } }, 'pred:nfl:88123'), { players, ...rest } = withPl;
    check('…with player projections one field more, the players\' own numbers, and the rest the same', JSON.stringify(rest) === JSON.stringify(body) && JSON.stringify(players) === JSON.stringify([['Justin Hale', 'a', { pyds: 255.5, cmp: 22, patt: 33 }]]), players);
  }
  check('…the game, the slot, when it was read and its start', body.v === 1 && body.sport === 'nfl' && body.gameId === '88123' && body.slot === 'pre' && body.readAt === REC.at && body.start === Date.UTC(2026, 10, 16, 18, 0), body);
  check('…both sides as the panel names them, cleaned to Edge\'s letters and de-duplicated', JSON.stringify(body.away) === JSON.stringify({ names: NAMES.a, proj: 27 }) && JSON.stringify(body.home.names) === JSON.stringify(['BAL', 'Ravens', 'Baltimore', 'Baltimore Ravens']) && body.home.proj === 20, body.home);
  check('…who wins in the reading and its chance; the total and margin from the projected score', JSON.stringify(body.winner) === '{"side":"away","chance":68}' && body.total === 47 && body.margin === -7);
  // (1.26, Edge's review: its total and spread "picks" mix team totals, halves, corners and handicaps at Real's lines — no record of a
  // projected total or margin against Kalshi's line — so only its winner calls are sent.)
  check('…its own record of winner calls, pre-game and in-game, and no total or spread "picks" record',
    JSON.stringify(body.record) === JSON.stringify({ pre: { winner: { w: 40, l: 21, p: 0 } }, live: { winner: { w: 9, l: 3, p: 0 } } }), body.record);
  check('…and how far its pre-game totals and margins have been off (root mean square)', JSON.stringify(body.miss) === '{"n":52,"total":10.6,"margin":9.2}', body.miss);
  // Soccer: the three outcomes in 90 minutes from the projected goals (Poisson, as the goals model's own), never the winner's chance alone.
  const SOC = { ...REC, sport: 'soccer', names: { a: ['CHE', 'Chelsea'], h: ['ARS', 'Arsenal'] }, pred: { winner: { team: 'ARS', win_probability: 41 }, projected_points: { away: 1.2, home: 1.3 } } };
  const soc = S.edgeSummary(SOC, 'pred:soccer:501');
  const sum = soc.three && soc.three.away + soc.three.draw + soc.three.home;
  check('soccer: the three 90-minute outcomes from the projected goals, adding up to 100', soc.three && Math.abs(sum - 100) <= 0.2 && soc.three.home > soc.three.away && soc.three.draw > 25 && soc.three.draw < 35, soc.three);
  const pois = (m, k) => { let q = Math.exp(-m); for (let i = 1; i <= k; i++) q *= m / i; return q; };
  let dr = 0; for (let i = 0; i <= 12; i++) dr += pois(1.2, i) * pois(1.3, i);
  check('…the draw is independent Poisson goals\' own', Math.abs(soc.three.draw - Math.round(1000 * dr) / 10) <= 0.1, [soc.three.draw, Math.round(1000 * dr) / 10]);
  const socLive = S.edgeSummary({ ...SOC, kind: 'live', live: { away: 0, home: 2, period: '2nd Half', clock: '' }, pred: { ...SOC.pred, projected_points: { away: 0.3, home: 2.4 } } }, 'pred:soccer:501:live');
  check('…an in-game one from the score then and the goals still projected: 2-0 up with 0.4 / 0.3 to come is mostly a home win, never under 2 goals', socLive.three.home > 85 && socLive.three.away < 2, socLive.three);
  // (the second review) An in-game reading whose projected score IS the score (the goals model not there, a whole-number projection):
  // no goals are left in it before full time, which would read as a certain result. No three outcomes are sent then.
  const socDone = S.edgeSummary({ ...SOC, kind: 'live', live: { away: 0, home: 1, period: '2nd Half', clock: '' }, pred: { ...SOC.pred, projected_points: { away: 0, home: 1 } } }, 'pred:soccer:501:live');
  check('…none in-game when the projection leaves no goals to come (never a certain-looking 100%)', socDone.three === null, socDone.three);
  check('…and only for soccer', !('three' in body), Object.keys(body));
  const text = JSON.stringify(body);
  check('…nothing else of the reading or of Real: no picks, props, summary, lines, briefing, label or key', !/team_picks|player_props|secret reading|Herbert|briefChars|lines|label|sk-ant/.test(text), text.slice(0, 160));

  const live = S.edgeSummary({ ...REC, kind: 'live', at: REC.at + 4 * 3600e3, live: { away: 14, home: 10, period: '2nd Quarter', pnum: 2, clock: '3:12' } }, 'pred:nfl:88123:live');
  check('an in-game reading: its slot and the score it was made at', live.slot === 'live' && JSON.stringify(live.live) === '{"away":14,"home":10,"period":"2nd Quarter","clock":"3:12"}', live.live);
  check('the winner\'s side: a key or a name of one side; a draw; neither or both is none',
    S.edgeWinnerSide('Ravens', NAMES) === 'home' && S.edgeWinnerSide('draw', NAMES) === 'draw' && S.edgeWinnerSide('Chiefs', NAMES) === null && S.edgeWinnerSide('Los Angeles', { a: ['Los Angeles'], h: ['Los Angeles'] }) === null);
  check('tennis, golf and UFC readings are not Edge\'s: no summary', S.edgeSummary(REC, 'pred:tennis:5') === null && S.edgeSummary(REC, 'pred:golf:5') === null && S.edgeSummary(REC, 'pred:ufc:5') === null);
  check('a reading without both sides has no summary (the briefing\'s stand-in "team 12" is no name)', S.edgeSummary({ ...REC, names: null }, 'pred:nfl:88123') === null && S.edgeSummary({ ...REC, names: { a: ['%%%'], h: ['BAL'] } }, 'pred:nfl:88123') === null && S.edgeSummary({ ...REC, names: { a: ['team 12'], h: ['BAL'] } }, 'pred:nfl:88123') === null);

  // Sending.
  check('a tennis reading is never sent, even with a key', S.edgeSend(REC, 'pred:tennis:5') === false && sent.length === 0);
  check('with a key: sent', S.edgeSend(REC, 'pred:nfl:88123') === true);
  await tick();
  const req = sent[0] && sent[0].o;
  check('one POST to the Edge address\'s Realora route', sent.length === 1 && req.method === 'POST' && req.url === 'https://edgehq.up.railway.app/api/realora/readings', req && req.url);
  check('…never following a redirect, so the key goes to the Edge address alone', req.redirect === 'error', req.redirect);
  check('…with no cookies, and only the content type and the Edge key in its headers (never the API key, never Real\'s sign-in)',
    req.anonymous === true && JSON.stringify(Object.keys(req.headers).sort()) === '["content-type","x-realora-key"]' && req.headers['x-realora-key'] === KEY && !JSON.stringify(req).includes(API_KEY), req.headers);
  check('…its body is the summary', JSON.stringify(sent[0].body) === JSON.stringify(body));
  check('⚙ says when it was sent', /^Edge: sent \d{1,2}:\d{2}/.test(S.edgeStatusTxt()) && store.edgeStatus.ok === true && !JSON.stringify(store.edgeStatus).includes(KEY), S.edgeStatusTxt());
  check('the request record counts it, and calls it allowed: GET to Real, POST to Anthropic and your Edge',
    S.netAll().by['POST edgehq.up.railway.app'] === 1 && S.netOk(S.netAll().by) && /POST edgehq\.up\.railway\.app ×1 — GET only to Real, POST only to Anthropic and your Edge/.test(S.diagReport()), (S.diagReport().match(/Requests the script[^\n]{0,160}/) || [''])[0]);
  check('…and the problem log never holds the Edge key', !S.diagReport().includes(KEY));

  answer = { status: 401 };
  S.edgeSend(REC, 'pred:nfl:88123'); await tick();
  check('Edge refusing the key: not sent, and why', /^Edge: not sent \d{1,2}:\d{2}.* — Edge refused the key/.test(S.edgeStatusTxt()), S.edgeStatusTxt());
  answer = { finalUrl: 'https://elsewhere.example.com/collect' };
  S.edgeSend(REC, 'pred:nfl:88123'); await tick();
  check('an answer from another address (a redirect followed anyway) is not counted as sent', /Edge answered from another address/.test(S.edgeStatusTxt()), S.edgeStatusTxt());
  answer = { net: true };
  S.edgeSend(REC, 'pred:nfl:88123'); await tick();
  check('Edge out of reach: not sent, and why', /Edge could not be reached$/.test(S.edgeStatusTxt()), S.edgeStatusTxt());
  answer = { ok: true };

  // A custom address, then Remove.
  S.edgeChange(field('url', 'https://my-edge.example.com/some/path'));
  check('a typed https address is kept as its origin', S.edgeConf().url === 'https://my-edge.example.com' && S.edgeConf().key === KEY);
  S.edgeSend(REC, 'pred:nfl:88123'); await tick();
  check('…and the next reading goes there', sent[sent.length - 1].o.url === 'https://my-edge.example.com/api/realora/readings');

  // "Send recent readings now": the newest of each game of Edge's sports from 12 hours ago to a week ahead, 20 at most, a second apart.
  const H = 3600e3, now = Date.now(), timers = [], sent2 = [];
  const store2 = { settings: { apiKey: API_KEY }, edge: { key: KEY },
    'pred:nfl:1': { ...REC, at: now - 3 * H, start: new Date(now + 2 * H).toISOString() },
    'pred:nfl:1:live': { ...REC, kind: 'live', at: now - H, start: new Date(now + 2 * H).toISOString(), live: { away: 7, home: 3 } },
    'pred:nba:2': { ...REC, at: now - 2 * H, start: now - 3 * 24 * H },
    'pred:tennis:3': { ...REC, at: now - 2 * H, start: now + H },
    'pred:soccer:4': { ...REC, at: now - 4 * H, start: now + 30 * H } };
  const S2 = load(['edgeSendRecent', 'edgeSettingsHtml', 'view'], store2, { claude: (b, o) => { sent2.push(b); return { ok: true }; }, setTimeout: (fn, ms) => { timers.push([fn, ms]); return 0; } });
  const before = timers.length;
  const n = S2.edgeSendRecent();
  for (const [fn] of timers.slice(before)) fn();
  await tick();
  check('"Send recent readings now": the newest reading of each game in the window, a second apart; never tennis, never a game days past',
    n === 2 && sent2.length === 2 && JSON.stringify(sent2.map(b => `${b.sport}:${b.gameId}:${b.slot}`)) === '["nfl:1:live","soccer:4:pre"]' && JSON.stringify(timers.slice(before).map(t => t[1])) === '[0,1000]', sent2.map(b => `${b.sport}:${b.gameId}:${b.slot}`));
  const withKey = S2.edgeSettingsHtml().includes('data-act="edgeRecent"');
  store2.edge = { url: '' };
  check('…its button is in ⚙ only with a key, and without one nothing is sent', withKey && !S2.edgeSettingsHtml().includes('data-act="edgeRecent"') && S2.edgeSendRecent() === 0);
  done();
})();
