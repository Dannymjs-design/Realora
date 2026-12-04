// 1.29 — a better live clock from outside scoreboards (the user: "a better server or site it can pull from for even more accurate time
// left that accounts for the stops, etc., for all the sports … try everything, test everything, and experiment with it"):
//  - finding Real's game on the NHL's own day list and ESPN's (captured Dec 3 2026, slimmed: tests/_extclock_fixtures.json) — NHL, NBA,
//    college basketball, NFL, college football's neutral sites, MLB (made live by hand: baseball was out of season); the wrong day, the
//    other way round off a neutral site and a nickname alone are no match;
//  - a sighting is taken only in Real's period with Real's score (or one scoring event apart, shown in the last minute);
//  - each stream's lag learnt from moments both ran, the least-lagged one the reference, the freshest news gives the clock, the NHL's own
//    running flag, a source not learnt yet only as a fallback; with no outside clock the clock is Real's own, exactly as 1.24.2 had it;
//  - baseball: ESPN's half-inning and outs as the time-left input ("top 7th, 1 out · ~2.8 innings left");
//  - the requests: GET, anonymous, no headers, the URL only, never a redirect; three failures rest a source 5 minutes, three rests turn it
//    off for the session (noted once); the 🔧 report's line; the request record's words;
//  - the synthetic simulation (tests/_clocksim.js, fixed seeds): the fused clock is never worse than 1.24.2 and clearly better when Real's
//    clock comes sparse or only by reads.
const { load, check, done } = require('./_script');
const { score } = require('./_clocksim');
const FX = require('./_extclock_fixtures.json');
const NAMES = ['extTick', 'extGame', 'extState', 'extObs', 'extSee', 'extPick', 'extList', 'extRealNames', 'espnSight', 'nhlSight', 'nbaSight', 'extDates', 'extScoreOk', 'extRealScore', 'extReport', 'extDead', 'extOffs', 'baseSit', 'baseWhere', 'baseClamp', 'fracLeft', 'liveBase', 'clockNow', 'clockEst', 'flagEst', 'lagPairs', 'lagFrom', 'extLags', 'noteObs', 'clockWho', 'cur', 'view', 'clockObs', 'realHist', 'netOk', 'netWords', 'netAll', 'diag', 'extUseNote'];
const T = (a, b) => ({ a: new Set(a.map(x => x.toLowerCase())), h: new Set(b.map(x => x.toLowerCase())) });
const D = iso => Date.parse(iso);

(async () => {
  // ---- finding the game on the scoreboards
  { const S = load(NAMES, {});
    const nhl = S.extList('nhl', FX.nhl_score), espnNhl = S.extList('espn', FX.espn_nhl);
    const utah = T(['UTAH', 'Utah', 'Mammoth', 'Utah Mammoth'], ['VGK', 'Vegas', 'Golden Knights', 'Vegas Golden Knights']), start = D('2026-12-04T03:00:00Z');
    const p1 = S.extPick(nhl, utah, start), p2 = S.extPick(espnNhl, utah, start);
    check('NHL: UTAH @ VGK found on the NHL\'s own day list (its UTA, the nickname "Mammoth") — the same way round', p1 && nhl[p1.i].id === 2026020458 && !p1.flip, p1 && nhl[p1.i].id);
    check('…and on ESPN\'s NHL scoreboard (event 401892853)', p2 && espnNhl[p2.i].id === '401892853' && !p2.flip, p2 && espnNhl[p2.i].id);
    const kings = T(['MIN', 'Minnesota', 'Wild'], ['LAK', 'Los Angeles', 'Kings']);
    check('…Real\'s LAK is ESPN\'s LA and the NHL\'s LAK: found on both by the nickname and the place', S.extPick(nhl, kings, start) && S.extPick(espnNhl, kings, start) && espnNhl[S.extPick(espnNhl, kings, start).i].id === '401892854');
    check('…the other way round (not a neutral site): no match', S.extPick(espnNhl, T(['VGK', 'Vegas', 'Golden Knights'], ['UTAH', 'Utah', 'Mammoth']), start) === null);
    check('…a day out (the wrong day\'s list): no match — a start within 3 hours only', S.extPick(nhl, utah, start + 86400e3) === null && S.extPick(espnNhl, utah, start - 86400e3) === null);
    const nba = S.extList('espn', FX.espn_nba), jazz = T(['UTA', 'Utah', 'Jazz', 'Utah Jazz'], ['POR', 'Portland', 'Trail Blazers']);
    const p3 = S.extPick(nba, jazz, D('2026-12-04T03:00:00Z'));
    check('NBA: Real\'s UTA is ESPN\'s UTAH — found by the nickname and the place (UTAH @ POR, 401910089)', p3 && nba[p3.i].id === '401910089', p3 && nba[p3.i].id);
    const cbb = S.extList('espn', FX.espn_ncaam);
    const p4 = S.extPick(cbb, T(['UCR', 'UC Riverside', 'Highlanders'], ['UCI', 'UC Irvine', 'Anteaters']), D('2026-12-04T03:00:00Z'));
    check('college basketball (every D1 game, groups=50): UC Riverside @ UC Irvine — not Radford, the other Highlanders', p4 && cbb[p4.i].id === '401917376', p4 && cbb[p4.i].id);
    check('…whole names only: "Washington" @ "Portland" is not Eastern Washington @ Portland State', S.extPick(cbb, T(['Washington'], ['Portland']), D('2026-12-04T03:00:00Z')) === null);
    check('…a nickname each side is enough (the nicknames are unique together): Eagles @ Vikings', (() => { const p = S.extPick(cbb, T(['Eagles'], ['Vikings']), D('2026-12-04T03:00:00Z')); return p && cbb[p.i].id === '401913416'; })());
    const nfl = S.extList('espn', FX.espn_nfl), p5 = S.extPick(nfl, T(['KC', 'Kansas City', 'Chiefs'], ['LAR', 'Los Angeles', 'Rams']), D('2026-12-04T01:15:00Z'));
    check('NFL: KC @ LAR (401873096)', p5 && nfl[p5.i].id === '401873096', p5 && nfl[p5.i].id);
    const cfb = S.extList('espn', FX.espn_ncaaf), uga = T(['UGA', 'Georgia', 'Bulldogs'], ['TEX', 'Texas', 'Longhorns']), p6 = S.extPick(cfb, uga, D('2026-12-05T21:00:00Z'));
    check('college football on a neutral site: Real lists Georgia as away, ESPN as home — found the other way round (sides swapped)', p6 && cfb[p6.i].id === '401869545' && p6.flip === true, p6);
    check('…but "Bulldogs" alone at the start of another game (Louisiana Tech) is not it', (() => { const p = S.extPick(cfb, T(['Bulldogs'], ['Eagles']), D('2026-12-05T00:00:00Z')); return p && cfb[p.i].id === '401869546' && !p.flip; })());
    const mlb = S.extList('espn', FX.mlb_live), p7 = S.extPick(mlb, T(['CLE', 'Cleveland', 'Guardians'], ['CIN', 'Cincinnati', 'Reds']), D(FX.mlb_live.events[0].date));
    check('MLB: CLE @ CIN found', p7 && mlb[p7.i].id === FX.mlb_live.events[0].id);
    const nbaCdn = { scoreboard: { gameDate: '2026-12-03', games: [{ gameId: '0022600345', gameStatus: 2, gameStatusText: 'Q2 5:12', period: 2, gameClock: 'PT05M12.00S', gameTimeUTC: '2026-12-04T03:00:00Z', homeTeam: { teamId: 1610612757, teamName: 'Trail Blazers', teamCity: 'Portland', teamTricode: 'POR', score: 40 }, awayTeam: { teamId: 1610612762, teamName: 'Jazz', teamCity: 'Utah', teamTricode: 'UTA', score: 44 } }] } }; // (made by hand: the NBA's CDN refused the build machine)
    const nl = S.extList('nba', nbaCdn), p8 = S.extPick(nl, jazz, D('2026-12-04T03:00:00Z'));
    check('the NBA\'s own scoreboard: UTA @ POR found, its clock "PT05M12.00S" read as 312 s in the 2nd', p8 && nl[p8.i].id === '0022600345' && S.nbaSight(nl[p8.i].raw).left === 312 && S.nbaSight(nl[p8.i].raw).period === 2);
    check('the day lists: a 10 pm Eastern start is on that day\'s list, the next day\'s as the neighbour; a half past midnight one on its day, the day before next', JSON.stringify(S.extDates(D('2026-12-04T03:00:00Z'))) === '["2026-12-03","2026-12-04"]' && JSON.stringify(S.extDates(D('2026-12-04T05:30:00Z'))) === '["2026-12-04","2026-12-03"]', [S.extDates(D('2026-12-04T03:00:00Z')), S.extDates(D('2026-12-04T05:30:00Z'))]);
    // the sightings each scoreboard gives
    const sNhl = S.nhlSight(FX.nhl_landing), sEsp = S.espnSight(espnNhl[p2.i].raw, 'nhl'), sBrk = S.espnSight(FX.espn_nba_event, 'nba'), sNfl = S.espnSight(nfl[p5.i].raw, 'nfl');
    check('a sighting from the NHL\'s game page: 275 s left in the 1st, running, 1-2', sNhl.state === 'in' && sNhl.period === 1 && sNhl.left === 275 && sNhl.run === true && !sNhl.brk && sNhl.a === 1 && sNhl.h === 2, sNhl);
    check('…from ESPN: 304 s left in the 1st, 1-2 (away, home)', sEsp.left === 304 && sEsp.period === 1 && sEsp.a === 1 && sEsp.h === 2 && !sEsp.brk, sEsp);
    check('…ESPN\'s "End of 1st" is a break: no clock to run', sBrk.brk === true && sBrk.left === null, sBrk);
    check('…NFL 12:14 in the 4th, 9-10', sNfl.left === 734 && sNfl.period === 4 && sNfl.a === 9 && sNfl.h === 10);
    const sMlb = S.espnSight(FX.mlb_live.events[0], 'mlb');
    check('…baseball: the half-inning and the outs ("Top 7th", 1 out), no clock', sMlb.base && sMlb.base.half === 'top' && sMlb.base.outs === 1 && sMlb.period === 7 && sMlb.left === null, sMlb);
    const fin = S.nhlSight(FX.nhl_score.games[0]);
    check('…a finished NHL game is "post" (the source stops)', fin.state === 'post' && fin.brk);
  }

  // ---- the whole round through the panel's own tick: day list, the game page, the requests' shape
  const reqs = [];
  const answer = (o, j, extra = {}) => { reqs.push(o); o.onload({ status: 200, responseHeaders: extra.age != null ? `age: ${extra.age}\r\ncache-control: max-age=19\r\n` : '', responseText: JSON.stringify(j), finalUrl: extra.finalUrl || o.url }); return { abort() {} }; };
  const liveUtah = (left = 280, a = 1, h = 2, period = 1) => ({ id: 77, sport: 'nhl', status: 'inprogress', period, periodName: `${period}st`, timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: left % 60, awayTeamScore: a, homeTeamScore: h, dateTime: '2026-12-04T03:00:00Z', awayTeam: { key: 'UTAH', name: 'Mammoth' }, homeTeam: { key: 'VGK', name: 'Golden Knights' } });
  const setGame = (S, g, key = 'nhl:77') => { Object.assign(S.cur, { key, sport: g.sport, watch: { id: g.id, sport: g.sport }, gameId: g.id, game: g, data: { sport: g.sport, label: 'UTAH @ VGK', names: { a: ['UTAH', 'Utah', 'Mammoth'], h: ['VGK', 'Vegas', 'Golden Knights'] } } }); S.view.open = true; };
  { const gm = o => {
      const u = o.url;
      if (u === 'https://api-web.nhle.com/v1/score/2026-12-03') return answer(o, FX.nhl_score, { age: 7 });
      if (u === 'https://api-web.nhle.com/v1/gamecenter/2026020458/landing') return answer(o, FX.nhl_landing, { age: 0 }); // (fresh — the test runs both rounds within a second)
      if (u === 'https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard?dates=20261203') return answer(o, FX.espn_nhl);
      if (u === 'https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard/401892853') return answer(o, FX.espn_nhl.events.find(e => e.id === '401892853'));
      reqs.push(o); o.onerror({ status: 0 }); return { abort() {} };
    };
    const store = {}, S = load(NAMES, store, { gm });
    setGame(S, liveUtah());
    const t0 = Date.now();
    S.view.open = false; S.extTick(t0, () => true);
    check('nothing is asked while the panel is closed', reqs.length === 0);
    S.view.open = true; S.extTick(t0, () => false);
    check('…nor while no ticking line or LIVE clock is on screen', reqs.length === 0);
    S.cur.game = { ...liveUtah(), status: 'scheduled' }; S.extTick(t0, () => true);
    check('…nor before the game is live', reqs.length === 0);
    S.cur.game = liveUtah();
    S.extTick(t0, () => true);
    check('the first tick asks each source\'s day list once: the NHL\'s for Dec 3 (the start\'s US date), ESPN\'s for 20261203', reqs.map(o => o.url).join(' | ') === 'https://api-web.nhle.com/v1/score/2026-12-03 | https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard?dates=20261203', reqs.map(o => o.url));
    const G = S.extState.get('nhl:77');
    check('…both found the game (NHL 2026020458, ESPN 401892853) and took a sighting each', G.srcs.nhl.id === 2026020458 && G.srcs.espn.id === '401892853' && G.srcs.nhl.phase === 'poll' && G.srcs.espn.phase === 'poll' && S.extObs.nhl.length === 1 && S.extObs.espn.length === 1, [G.srcs.nhl.id, G.srcs.espn.id, S.extObs.nhl.length, S.extObs.espn.length]);
    check('…the NHL\'s snapshot dated by its Age (7 s old)', Math.abs((G.srcs.nhl.next - Date.now()) / 1000 - 13) < 2 && S.extObs.nhl[0].at <= Date.now() - 6500, [(G.srcs.nhl.next - Date.now()) / 1000]);
    S.extTick(t0 + 1000, () => true);
    check('…asked again only when due (ESPN every 6 s, the NHL just after its cache turns over)', reqs.length === 2);
    S.extTick(Date.now() + 20000, () => true);
    check('…then each game\'s own page: the NHL\'s gamecenter landing and ESPN\'s event', reqs.slice(2).map(o => o.url).join(' | ') === 'https://api-web.nhle.com/v1/gamecenter/2026020458/landing | https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard/401892853', reqs.slice(2).map(o => o.url));
    const KEYS = 'anonymous,method,onabort,onerror,onload,ontimeout,redirect,timeout,url';
    check('every request: GET, anonymous (no cookies), no headers, no body, 8 s at most, never a redirect — the URL is all that goes out', reqs.every(o => Object.keys(o).sort().join(',') === KEYS && o.method === 'GET' && o.anonymous === true && o.redirect === 'error' && o.timeout === 8000), Object.keys(reqs[0]).sort().join(','));
    check('…to the three scoreboard hosts only, over https', reqs.every(o => /^https:\/\/(api-web\.nhle\.com|site\.api\.espn\.com|cdn\.nba\.com)\//.test(o.url)));
    const by = S.netAll().by;
    check('the request record counts them (GET to each host) and still says the script is in order', by['GET api-web.nhle.com'] === 2 && by['GET site.api.espn.com'] === 2 && S.netOk({ ...by, 'GET web.realapp.com': 5 }), by);
    check('…in words: "GET only to Real, POST only to Anthropic, GET to outside scoreboards for the live clock"', S.netWords(by) === 'GET only to Real, POST only to Anthropic, GET to outside scoreboards for the live clock', S.netWords(by));
    check('…a POST to a scoreboard, or a GET to any other host, is out of order', !S.netOk({ 'POST api-web.nhle.com': 1 }) && !S.netOk({ 'GET example.com': 1 }) && S.netWords({ 'GET web.realapp.com': 1 }) === 'GET only to Real, POST only to Anthropic');
    S.extUseNote(S.clockNow(), Date.now()); S.extUseNote(S.clockNow(), Date.now() + 1000);
    const rep = S.extReport().join('\n');
    check('the 🔧 report: per game, each source — what it matched (teams, start, its id), requests asked / answered / failed, sightings taken / set aside, the lag — and whose clock the panel showed', /^Outside clocks — nhl UTAH @ VGK \(Real 77\): the NHL's own feed: matched UTA @ VGK, start 2026-12-04 03:00 UTC \(NHL game 2026020458\) — asked 2, answered 2, failed 0; sightings taken 2, set aside as a mismatch 0; the clock the others were measured against \(Real's own clock not seen\) · ESPN: matched UTA @ VGK, start 2026-12-04 03:00 UTC \(ESPN event 401892853\) — asked 2, answered 2, failed 0; sightings taken 1, set aside as a mismatch 0; its lag not learnt \(0 pairs\) · the panel's clock came from: /.test(rep), rep);
    check('…nothing of Real\'s sign-in, the user or the readings in it', !/real-|token|cookie|apiKey|sk-ant/i.test(rep));
  }
  // the neighbouring day, the wrong day
  { const asked = [];
    const gm = o => { asked.push(o.url); if (/score\/2026-12-03$/.test(o.url)) return answer(o, { games: [] }); if (/score\/2026-12-04$/.test(o.url)) return answer(o, FX.nhl_score); if (/dates=2026120[34]/.test(o.url)) return answer(o, { events: [] }); o.onerror({}); return { abort() {} }; };
    const S = load(NAMES, {}, { gm }); setGame(S, liveUtah()); S.extTick(Date.now(), () => true); S.extTick(Date.now() + 1500, () => true);
    const G = S.extState.get('nhl:77');
    check('not on its day\'s list: the neighbouring day is asked a second later — found there', asked.slice(0, 3).join(' | ').includes('score/2026-12-03') && asked.includes('https://api-web.nhle.com/v1/score/2026-12-04') && G.srcs.nhl.id === 2026020458, asked);
    check('…on neither day\'s list (ESPN\'s empty lists): that source stops, saying why — no more asking', G.srcs.espn.phase === 'none' && /not found on its list for 2026-12-03 \/ 2026-12-04/.test(G.srcs.espn.why), G.srcs.espn.why);
    const n = asked.length; S.extTick(Date.now() + 60000, () => true);
    check('…and nothing more is asked of it', asked.filter(u => u.includes('espn')).length === 2 && asked.length === n + 1, asked.slice(n));
    const S2 = load(NAMES, {}, { gm: o => answer(o, /nhle/.test(o.url) ? FX.nhl_score : FX.espn_nhl) }); setGame(S2, { ...liveUtah(), dateTime: '2026-12-05T03:00:00Z' });
    S2.extTick(Date.now(), () => true); S2.extTick(Date.now() + 1500, () => true);
    check('a game a day later than the list\'s (a rematch tomorrow): no match on either day — never another day\'s game', S2.extState.get('nhl:77').srcs.nhl.phase === 'none' && !S2.extObs.nhl.length && !S2.extObs.espn.length);
  }
  // failures, rests, off for the session
  { const urls = []; let mode = 'error';
    const gm = o => { urls.push(o.url); if (mode === 'redirect') return answer(o, FX.nhl_score, { finalUrl: 'https://evil.example.com/x' }); if (mode === '500') { o.onload({ status: 500, responseText: '' }); return { abort() {} }; } if (mode === 'timeout') { o.ontimeout(); return { abort() {} }; } o.onerror({ status: 0 }); return { abort() {} }; };
    const gm2 = o => (/espn\.com/.test(o.url) ? (urls.push(o.url), answer(o, /dates=/.test(o.url) ? FX.espn_nba : FX.espn_nba_event)) : gm(o)); // (ESPN answers: only the NBA's own feed fails)
    const S = load(NAMES, {}, { gm: gm2 }); setGame(S, liveUtah()); S.cur.sport = 'nba'; S.cur.watch.sport = 'nba'; S.cur.key = 'nba:77'; S.cur.game = { ...liveUtah(), sport: 'nba', period: 2, periodName: '2nd' };
    S.cur.data = { sport: 'nba', label: 'UTA @ POR', names: { a: ['UTA', 'Utah', 'Jazz'], h: ['POR', 'Portland', 'Trail Blazers'] } };
    let t = Date.now();
    for (let i = 0; i < 3; i++) { mode = ['error', 'redirect', '500'][i]; t += 7000; S.extTick(t, () => true); }
    const G = S.extState.get('nba:77'), st = G.srcs.nba;
    check('three failures in a row (no answer, a redirect to another host, a 500) → the source rests 5 minutes for the game', st.failed === 3 && st.rests === 1 && st.offUntil > Date.now() + 290000, [st.failed, st.rests]);
    const n = urls.filter(u => u.includes('nba.com')).length; S.extTick(t + 60000, () => true);
    check('…nothing is asked of it while it rests', urls.filter(u => u.includes('nba.com')).length === n);
    mode = 'timeout';
    for (let r = 0; r < 2; r++) { t = st.offUntil; for (let i = 0; i < 3; i++) { t += 7000; S.extTick(t, () => true); } }
    check('…three rests → off for the session, noted once in 🔧 ("An outside clock was turned off for this session")', S.extDead.nba === true && !S.extDead.espn && Object.values(S.diag.items).filter(x => x.kind === 'An outside clock was turned off for this session').length === 1 && /the NBA's own feed: no answer three times in a row, three times over/.test(Object.values(S.diag.items).find(x => x.kind === 'An outside clock was turned off for this session')?.detail || ''), S.extDead);
    const m = urls.length; S.extTick(st.offUntil + 999999, () => true);
    check('…and never asked again — the other source (ESPN) goes on', !urls.slice(m).some(u => u.includes('nba.com')) && urls.slice(m).some(u => u.includes('espn.com')), urls.slice(m));
    check('…the report says so', /the NBA's own feed: not found yet — asked \d+, answered 0, failed \d+, rested 3×, OFF for this session/.test(S.extReport().join('\n')) && /ESPN: matched UTAH @ POR[^·]*\(ESPN event 401910089\)[^·]*in a break \d+/.test(S.extReport().join('\n')), S.extReport().join('\n').slice(0, 600));
  }

  // ---- the sightings: Real's period, Real's score (or one scoring event apart, shown in the last minute)
  { const S = load(NAMES, {}); setGame(S, liveUtah(280, 1, 2));
    const now = Date.now(), st = { name: 'espn', flip: false, hist: [], used: 0, ignored: 0, brk: 0 }, sg = (left, a, h, period = 1, x = {}) => ({ state: 'in', period, left, brk: false, a, h, ...x });
    check('same period, same score: taken', S.extSee('espn', sg(300, 1, 2), now, st) === true && st.used === 1);
    check('another period: set aside (counted as a mismatch)', S.extSee('espn', sg(1100, 1, 2, 2), now + 6000, st) === false && st.ignored === 1);
    check('two goals apart (hockey: one event is one goal): set aside', S.extSee('espn', sg(290, 3, 2), now + 7000, st) === false);
    check('both sides apart: set aside', S.extSee('espn', sg(290, 2, 3), now + 8000, st) === false);
    S.cur.game = liveUtah(270, 2, 2); S.extRealScore(now + 9000); // Real shows a Utah goal first
    check('Real shows a goal the source hasn\'t yet (within the minute): taken — the source is just behind', S.extSee('espn', sg(285, 1, 2), now + 12000, st) === true);
    check('…not once the goal is a minute old on Real and the source still lacks it', S.extSee('espn', sg(280, 1, 2), now + 75000, st) === false);
    S.cur.game = liveUtah(250, 2, 2);
    const st2 = { name: 'nhl', flip: false, hist: [], used: 0, ignored: 0, brk: 0 };
    S.extSee('nhl', sg(240, 2, 2, 1, { run: true }), now + 80000, st2);
    check('a source that shows a goal Real hasn\'t yet: taken while it has shown Real\'s score in the last minute', S.extSee('nhl', sg(230, 2, 3, 1, { run: true }), now + 90000, st2) === true);
    check('a break (an intermission, halftime): no sighting — counted as a break', S.extSee('nhl', { state: 'in', period: 1, left: null, run: false, brk: true, a: 2, h: 2 }, now + 95000, st2) === false && st2.brk === 1);
    const stF = { name: 'espn', flip: true, hist: [], used: 0, ignored: 0, brk: 0 };
    check('a neutral site matched the other way round: its sides are swapped before the score is compared', S.extSee('espn', sg(250, 2, 2), now + 96000, stF) && S.extScoreOk(stF, 2, 2, now + 96000));
  }

  // ---- the NHL's own flag (flagEst)
  { const S = load(NAMES, {});
    const run = [{ period: 1, left: 600, at: 0, run: true }, { period: 1, left: 580, at: 20000, run: true }];
    const e1 = S.flagEst(run, 30000, 'nhl'), e2 = S.flagEst(run, 20000 + 25000, 'nhl'), e3 = S.flagEst(run, 20000 + 60000, 'nhl');
    check('the NHL\'s feed flagged running: the clock runs at the real second up to a little past when the next snapshot is due (25 s)', e1.left === 570 && e1.running && e1.state === 'running' && e2.left === 555, [e1.left, e2.left]);
    check('…then eases toward the share of time it has been running (never past the real second)', e3.left > 580 - 60 && e3.left < 555, e3.left);
    const stop = [{ period: 1, left: 600, at: 0, run: true }, { period: 1, left: 590, at: 20000, run: false }];
    const s1 = S.flagEst(stop, 30000, 'nhl'), s2 = S.flagEst(stop, 44000, 'nhl');
    check('…flagged stopped: it holds (until a little past the next snapshot\'s time)', s1.left === 590 && s1.state === 'stopped' && !s1.running && s2.left === 590, [s1.left, s2.left]);
  }

  // ---- fusion
  const mkG = (left, period = 2, a = 1, h = 1) => ({ id: 77, sport: 'nhl', status: 'inprogress', period, periodName: '2nd', timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: Math.round(left % 60), awayTeamScore: a, homeTeamScore: h, dateTime: '2026-12-04T03:00:00Z' });
  { // no outside clock: Real's own, exactly as 1.24.2
    const S = load(NAMES, {}); setGame(S, mkG(900)); const b = 1.75e12;
    for (let i = 0; i < 6; i++) { S.cur.game = mkG(900 - i * 12); S.noteObs(S.cur.game, b + i * 15000, 'read'); }
    const own = S.clockObs.filter(x => x.key === 'nhl:77' && x.period === 2), e = S.clockEst(own, b + 80000, 'nhl'), c = S.clockNow(b + 80000);
    check('no outside clock: the clock is Real\'s own model\'s, unchanged (from "real", nothing behind)', c.from === 'real' && c.left === e.left && c.state === e.state && c.running === e.running && c.behind === null, [c, e]);
    check('…and the LIVE clock\'s title says so', S.clockWho(c) === "Real's own clock");
  }
  { // the NHL's feed 6 s ahead of Real's (dense) store: learnt, the reference, the clock in its time
    const S = load(NAMES, {}); setGame(S, mkG(900)); const b = 1.75e12, truth = t => 900 - t; // (running throughout)
    const st = { name: 'nhl', flip: false, hist: [], used: 0, ignored: 0, brk: 0 };
    for (let t = 0; t <= 120; t++) {
      S.cur.game = mkG(Math.round(truth(t - 6))); S.noteObs(S.cur.game, b + t * 1000, 'store');
      if (t % 20 === 0) S.extSee('nhl', { state: 'in', period: 2, left: truth(t), run: true, brk: false, a: 1, h: 1 }, b + t * 1000, st);
    }
    const L = S.extLags(b + 121000);
    check('the lag learnt from moments both ran: the NHL\'s feed ~6 s ahead of Real\'s (its lag −6)', L.base === 'real' && Math.abs(L.nhl + 6) <= 1 && L.n.nhl >= 3, L);
    const c = S.clockNow(b + 121000);
    check('…the clock is in the NHL\'s time (the least-lagged stream): the truth, not Real\'s 6 s behind', Math.abs(c.left - truth(121)) <= 1.5 && Math.abs(c.behind - 6) <= 1, [c.left, truth(121), c.from, c.behind]);
    check('…the LIVE clock\'s title says whose it is and how far Real\'s scoreboard runs behind', /^(the clock from the NHL's own feed — Real's scoreboard ~6 s behind it|Real's own clock, moved on ~6 s to the outside clock's time \(Real's scoreboard runs ~6 s behind it\))$/.test(S.clockWho(c)), S.clockWho(c));
    // the truth stops at 138; the NHL's next snapshot (140) says stopped while Real's store, 6 s behind, still runs
    const tr2 = t => truth(Math.min(138, t));
    for (let t = 121; t <= 142; t++) { S.cur.game = mkG(Math.round(tr2(t - 6))); S.noteObs(S.cur.game, b + t * 1000, 'store'); if (t === 140) S.extSee('nhl', { state: 'in', period: 2, left: tr2(140), run: false, brk: false, a: 1, h: 1 }, b + 140000, st); }
    const c2 = S.clockNow(b + 142500), own2 = S.clockEst(S.clockObs.filter(x => x.key === 'nhl:77' && x.period === 2), b + 142500, 'nhl');
    check('the NHL\'s feed says stopped while Real\'s scoreboard still runs (it is behind): the clock holds where the NHL\'s stopped — and says it is stopped', c2.from === 'nhl' && c2.left === tr2(140) && c2.stopped === true && own2.running && own2.left > tr2(140), [c2.from, c2.left, c2.stopped, own2.left]);
  }
  { // a source not learnt yet: only a fallback
    const S = load(NAMES, {}); setGame(S, { ...mkG(600), sport: 'nba', periodName: '2nd' }, 'nba:77'); S.cur.sport = 'nba'; S.cur.watch.sport = 'nba'; const b = 1.75e12;
    const g = l => ({ ...mkG(l), sport: 'nba' });
    S.cur.game = g(600); S.noteObs(S.cur.game, b, 'store'); S.cur.game = g(585); S.noteObs(S.cur.game, b + 20000, 'store');
    const st = { name: 'espn', flip: false, hist: [], used: 0, ignored: 0, brk: 0 };
    S.extSee('espn', { state: 'in', period: 2, left: 560, brk: false, a: 1, h: 1 }, b + 30000, st);
    const c1 = S.clockNow(b + 35000);
    check('ESPN\'s lag not learnt yet: Real\'s clock, fresh, is the one used', c1.from === 'real', c1.from);
    S.extSee('espn', { state: 'in', period: 2, left: 540, brk: false, a: 1, h: 1 }, b + 52000, st);
    const c2 = S.clockNow(b + 55000);
    check('…Real quiet for 30 s+ while ESPN still moves: ESPN fills in (a fallback)', c2.from === 'espn' && c2.left <= 540, [c2.from, c2.left]);
    const c3 = S.clockNow(b + 55000);
    S.cur.game = g(520); S.noteObs(S.cur.game, b + 56000, 'store');
    check('…Real back: Real again', S.clockNow(b + 57000).from === 'real' && c3.from === 'espn');
    const other = { ...st }; S.extSee('espn', { state: 'in', period: 3, left: 700, brk: false, a: 1, h: 1 }, b + 58000, other);
    check('a sighting of another period never reaches the clock', S.extObs.espn.every(x => x.period === 2));
  }
  { // the lag pairs and their median
    const S = load(NAMES, {});
    const X = [], Y = [];
    for (let t = 0; t <= 60; t += 2) Y.push({ key: 'k', period: 1, left: 600 - t, at: t * 1000 });
    for (let t = 1; t <= 60; t += 10) X.push({ key: 'k', period: 1, left: 600 - t + 8, at: t * 1000 });
    const pr = S.lagPairs(X, false, Y, false), L = S.lagFrom(pr, 61000);
    check('lag pairs: a stream 8 s behind another, both running — +8 (shows more time left)', pr.length >= 3 && Math.abs(L - 8) < 0.6, [pr.length, L]);
    check('…two pairs are not enough (null: not learnt)', S.lagFrom(pr.slice(0, 2), 61000) === null);
    check('…kept within ±30 s', S.lagFrom([{ at: 0, d: 80 }, { at: 1000, d: 90 }, { at: 2000, d: 70 }], 3000) === 30);
    const Z = [{ key: 'k', period: 1, left: 600, at: 0 }, { key: 'k', period: 1, left: 600, at: 10000 }, { key: 'k', period: 1, left: 600, at: 20000 }];
    check('…no pairs while one of them is stopped', S.lagPairs(Z, false, Y, false).length === 0);
  }

  // ---- baseball: ESPN's half-inning and outs as the time-left input
  { const S = load(NAMES, {}); const g = { id: 88, sport: 'mlb', status: 'inprogress', period: 7, periodName: 'Top 7th', awayTeamScore: 3, homeTeamScore: 2, dateTime: FX.mlb_live.events[0].date };
    Object.assign(S.cur, { key: 'mlb:88', sport: 'mlb', watch: { id: 88, sport: 'mlb' }, game: g, data: { sport: 'mlb', names: { a: ['CLE'], h: ['CIN'] } } });
    const st = { name: 'espn', flip: false, hist: [], used: 0, ignored: 0, brk: 0 }, sg = S.espnSight(FX.mlb_live.events[0], 'mlb');
    check('before ESPN says where the inning is: half of it assumed, as before', Math.abs(S.fracLeft(g, 'mlb') - (1 - 6.5 / 9)) < 1e-9);
    check('ESPN\'s "Top 7th, 1 out" in Real\'s 7th with Real\'s score: taken', S.extSee('espn', sg, Date.now(), st) === true);
    const bs = S.baseSit(g, 'mlb');
    check('…the share of the inning played: 1 out of the top = 1/6', bs && Math.abs(bs.part - 1 / 6) < 1e-9 && S.baseWhere(bs) === 'top 7th, 1 out', bs);
    check('…the time left counts it: 1 − (6 + 1/6) / 9 of the game', Math.abs(S.fracLeft(g, 'mlb') - (1 - (6 + 1 / 6) / 9)) < 1e-9, S.fracLeft(g, 'mlb'));
    const rec = { sport: 'mlb', pred: { projected_points: { away: 5, home: 4 } }, frac: 1, fracRaw: 1 };
    const lb = S.liveBase(rec, g);
    check('…and the live lines say it: "top 7th, 1 out · ~2.8 innings left"', lb && lb.left === 'top 7th, 1 out · ~2.8 innings left', lb && lb.left);
    const words = ['Bot 7th', 'Mid 7th', 'End 7th'].map(d => { const e = JSON.parse(JSON.stringify(FX.mlb_live.events[0])); e.competitions[0].status.type.shortDetail = d; e.competitions[0].situation.outs = 2; const s2 = S.espnSight(e, 'mlb'); S.extSee('espn', s2, Date.now(), st); const b2 = S.baseSit(g, 'mlb'); return `${S.baseWhere(b2)} ${b2.part.toFixed(3)}`; });
    check('…the bottom (½ + outs / 6), the middle (½) and the end (1) of the inning', JSON.stringify(words) === JSON.stringify(['bottom 7th, 2 outs 0.833', 'middle of the 7th 0.500', 'end of the 7th 1.000']), words);
    S.extSee('espn', sg, Date.now() - 61000, st);
    check('…over a minute old: not used (half an inning, as before)', S.baseSit(g, 'mlb') === null && S.liveBase(rec, g).left === '~2.5 innings left', S.liveBase(rec, g).left);
    S.extSee('espn', sg, Date.now(), st);
    check('…Real in another inning: not used', S.baseSit({ ...g, period: 8 }, 'mlb') === null);
    check('…Real with another score than ESPN had and than Real had then: not used', S.baseSit({ ...g, awayTeamScore: 5 }, 'mlb') === null);
    check('…ESPN\'s 6th while Real is in the 7th: set aside', S.extSee('espn', { ...sg, period: 6 }, Date.now(), st) === false);
    const f0 = 1 - 6.5 / 9, fOut = 1 - (6 + 1 / 6) / 9; // a reading made without outs in the 7th; the outs now put the game earlier in the inning
    check('a reading made in the same inning without the outs: the outs never make the game look earlier than the reading (held at its moment)', S.baseClamp(fOut, f0, 'mlb') === f0 && S.baseClamp(f0 - 0.1, f0, 'mlb') === f0 - 0.1 && S.baseClamp(fOut, f0, 'nba') === fOut);
    check('…so a reading from the middle of the 7th still has its live line once the outs come', !!S.liveBase({ ...rec, frac: f0, fracRaw: f0 }, g));
  }

  // ---- the synthetic simulation (fixed seeds): the fused clock against 1.24.2
  { const out = [];
    for (const sport of ['nhl', 'nba', 'nfl']) for (const real of ['dense', 'sparse', 'reads']) {
      let o = 0, f = 0, n = 0;
      for (const seed of [1, 2, 3]) { const S = load(['clockNow', 'clockEst', 'noteObs', 'extSee', 'cur', 'clockObs'], {}); const r = score(S, sport, real, seed); o += r.old * r.n; f += r.fused * r.n; n += r.n; }
      out.push({ sport, real, old: o / n, fused: f / n });
    }
    const line = out.map(x => `${x.sport} ${x.real} ${x.old.toFixed(2)}→${x.fused.toFixed(2)}`).join(' · ');
    check('simulation: the fused clock is never worse than 1.24.2 (mean error, every sport and every kind of Real stream)', out.every(x => x.fused <= x.old * 1.02 + 0.05), line);
    check('…clearly better with the NHL\'s feed when Real comes sparse or only by reads (25%+ less error)', out.filter(x => x.sport === 'nhl' && x.real !== 'dense').every(x => x.fused <= 0.75 * x.old), line);
    check('…and better with ESPN alone when Real comes sparse (10%+ less error)', out.filter(x => x.sport !== 'nhl' && x.real === 'sparse').every(x => x.fused <= 0.9 * x.old), line);
  }
  done();
})();
