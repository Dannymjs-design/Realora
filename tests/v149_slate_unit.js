// 1.49 review — learning mode's day lists of a sport you haven't read: one with no game still to come is kept for the rest of its day, but
// a list read BEFORE its own day (tomorrow's, read after 9 PM Eastern, empty then) is kept two hours only — games Real adds to it later
// (a play-off game confirmed after tonight's) are seen the next day, and the read goes to the sport learning mode knows least.
//   node tests/v149_slate_unit.js
process.env.TZ = 'America/New_York';
const { load, check, done } = require('./_script');
const XHR = { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } };
const quick = (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)));
(async () => {
  const realNow = Date.now; let NOW = Date.parse('2026-12-06T21:30:00-05:00'); Date.now = () => NOW;
  const mkG = (sport, id, start) => ({ id, sport, season: 2027, status: 'scheduled', day: '2026-12-07', dateTime: new Date(start).toISOString(), awayTeamId: id * 2, homeTeamId: id * 2 + 1,
    awayTeam: { id: id * 2, key: 'A' + id, name: 'Away' + id }, homeTeam: { id: id * 2 + 1, key: 'H' + id, name: 'Home' + id }, period: 0, periodName: null, awayTeamScore: 0, homeTeamScore: 0, isClosed: false });
  let published = false; const fetched = [];
  const t5pm = Date.parse('2026-12-07T17:00:00-05:00'), t7pm = Date.parse('2026-12-07T19:00:00-05:00');
  const f = async url => {
    const u = new URL(url), m = /^\/home\/([a-z]+)\/day\/next$/.exec(u.pathname), day = u.searchParams.get('day'); fetched.push(m ? `${m[1]}:${day}` : u.pathname);
    let games = [];
    if (m && m[1] === 'nba' && day === '2026-12-07' && published) games = [mkG('nba', 21, t5pm), mkG('nba', 22, t7pm)];
    if (m && m[1] === 'soccer' && day === '2026-12-07') games = [mkG('soccer', 11, Date.parse('2026-12-07T23:30:00-05:00'))];
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => ({ content: { games } }) };
  };
  const st = { settings: { minConf: 60, learn: true, learnAuto: true, learnPerDay: 2, auto: true, apiKey: 'sk-ant-test', dailyBudget: 50, model: 'claude-sonnet-5-5' }, 'learn:soccer': { games: 50, calibV: 2 }, 'pred:soccer:900': { at: 1, sport: 'soccer' } };
  const S = load(['bgNextLearn', 'wrappedFetch'], st, { fetch: f, win: XHR, setTimeout: quick });
  const sign = () => S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  await sign(); fetched.length = 0;
  await S.bgNextLearn();
  check('Dec 6, 9:30 PM ET: today\'s and tomorrow\'s lists read (the NBA\'s for Dec 7 empty then)', fetched.includes('nba:2026-12-07') && Array.isArray(st['slate:nba:2026-12-07']?.games) && !st['slate:nba:2026-12-07'].games.length, fetched.length);
  published = true; NOW = Date.parse('2026-12-07T16:00:00-05:00'); await sign(); fetched.length = 0;
  const j = await S.bgNextLearn();
  check('Dec 7, 4 PM ET: the NBA\'s list read again — never kept all day from the night before — and its 5 PM game is the day\'s read', fetched.includes('nba:2026-12-07') && j && j.key === 'nba:21', { asked: fetched, job: j && j.key });
  fetched.length = 0; NOW += 30 * 60000; await S.bgNextLearn();
  check('…an empty list read on its own day (the WNBA\'s, off-season) is kept for the rest of it', !fetched.includes('wnba:2026-12-07') && !fetched.includes('mlb:2026-12-07'), fetched);
  Date.now = realNow;
  done();
})();
