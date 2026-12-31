// 1.95.0 (the owner: "When it came in: NBA play-by-play gives the game clock, a real-world timestamp (wallclock) and the players involved"): the time of day a stat came in, in the reader's own clock.
// Made-up games, the stamps written here.   node tests/v286_time_of_day_unit.js   (RP_FILE: another copy of the script)
'use strict';
const X = require('./_sx179.js'), { J, wait, world, done, words, man, side } = X;
const { load, check } = require('./_script');
const SRC = X.SRC.replace('SX_WH_MS = 1200', 'SX_WH_MS = 30');
const FILE = process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js');
const S = load(['sxTodT', 'sxTodSee', 'sxTod3', 'sxTodPut', 'sxTodAt', 'sxTodW', 'sxTodM'], { settings: { apiKey: 'x' } }, { file: FILE });
const T0 = Date.parse('2026-12-20T00:30:00Z'), iso = t => new Date(t).toISOString().replace('T', ' ').replace('Z', '');
const play = (gid, q, m, s, t, x = {}) => ({ gameId: gid, sport: 'nba', period: q, timeRemainingMinutes: m, timeRemainingSeconds: s, createdAt: t == null ? undefined : iso(t), ...x });
const G = (gid, n, at) => { for (let i = 0; i < n; i++) { const s = i * 30, q = Math.floor(s / 720) + 1, l = 720 - (s % 720); S.sxTodSee('nba', play(gid, q, Math.floor(l / 60), l % 60, at(i))); } };
const moment = (q, m, s) => q * 10000 + (720 - (60 * m + s));

(async () => {
  // Real writes UTC with no mark of it
  check("Real's own words are read as UTC", S.sxTodT('2026-12-20 00:30:05.12') === T0 + 5120 && S.sxTodT('2026-12-20T00:30:05Z') === T0 + 5000, S.sxTodT('2026-12-20 00:30:05.12'));
  check('words that are no time give none', !S.sxTodT('') && !S.sxTodT('soon') && !S.sxTodT(null) && !S.sxTodT('2099-01-01 00:00:00'));
  G(1, 100, i => T0 + i * 75e3); // a whole game, two and a half times as long as its clock
  check('a moment of a game that holds together has its time', S.sxTodAt('nba', 1, moment(1, 11, 30)) === T0 + 75e3, S.sxTodAt('nba', 1, moment(1, 11, 30)));
  check('and is said in the reader\'s own clock', /^\d?\d:\d\d [AP]M$/.test(S.sxTodW(T0)), S.sxTodW(T0));
  G(2, 100, i => T0 + i * 40); // written up all at once afterwards: the times run four seconds in all
  check('a game written up all at once afterwards has none', !S.sxTodAt('nba', 2, moment(1, 11, 30)) && !S.sxTodAt('nba', 2, moment(3, 6, 0)));
  G(3, 100, i => (i === 40 ? T0 + 3 * 3600e3 : T0 + i * 75e3)); // one play written again hours later
  check('a play out of turn has none, the others keep theirs', !S.sxTodAt('nba', 3, moment(2, 4, 0)) && !!S.sxTodAt('nba', 3, moment(2, 3, 30)), [S.sxTodAt('nba', 3, moment(2, 4, 0)), S.sxTodAt('nba', 3, moment(2, 3, 30))]);
  G(4, 100, () => null); check('a game with no stamps has none', !S.sxTodAt('nba', 4, moment(1, 11, 30)));
  G(5, 100, i => T0 - i * 75e3); check('times that run against the clock have none', !S.sxTodAt('nba', 5, moment(1, 11, 30)));
  S.sxTodSee('mlb', { gameId: 6, period: 3, createdAt: iso(T0) }); check('baseball has no clock and no time', !S.sxTodM.has('mlb|6'));
  { // ESPN's, where the sport's own counting handed them over
    const L = []; for (let i = 0; i < 100; i++) { const s = i * 30, q = Math.floor(s / 720) + 1, l = 720 - (s % 720); L.push(moment(q, Math.floor(l / 60), l % 60), new Date(T0 + i * 80e3).toISOString()); }
    S.sxTod3('nba', 7, L); check('a play-by-play\'s own wallclock is kept the same way', S.sxTodAt('nba', 7, moment(2, 0, 30)) === T0 + 47 * 80e3, S.sxTodAt('nba', 7, moment(2, 0, 30)));
  }

  // the card: a player of the made-up NBA game, every play stamped with its own moment
  const start = gid => T0 + (+gid % 100) * 3600e3, stamp = p => { const q = +p.period || 1, gone = (q - 1) * 720 + 720 - (60 * (+p.timeRemainingMinutes || 0) + (+p.timeRemainingSeconds || 0)); return iso(start(p.gameId) + gone * 2500); };
  const w = await world({ src: SRC, f: (p, ask) => { const a = ask(); return a && a.plays ? { ...a, plays: a.plays.map(x => (x && x.gameId != null && x.period ? { ...x, createdAt: stamp(x) } : x)) } : a; }, names: ['sxWhR', 'sxWhM', 'sxWhOne', 'sxTodM', 'sxTodW'].filter(X.has) });
  const me = man('nba', 'G');
  await w.open(me, { stat: 'pts', win: 'l10', line: 4.5 });
  let r = null; for (let i = 0; i < 90; i++) { await wait(30); r = await w.settle(); if (r.m.wha && !r.m.wha.wait && !r.m.wha.busy && /class="sxwg"/.test(r.h)) break; }
  const rows = r.part('wg'), times = [...rows.matchAll(/<text class="td"[^>]*>(by )?(\d?\d:\d\d [AP]M)<\/text>/g)];
  check('each game\'s row says when, under its moment', times.length >= 5, times.length);
  const R = w.S.sxWhR(w.S.sxWhM(r.m)), hit = R.rows.filter(x => x.hit && !x.g.tn && !x.r);
  const want = hit.filter(x => !x.no).map(x => w.S.sxTodW(start(x.g.gid) + ((Math.floor(x.c / 10000) - 1) * 720 + (x.c % 10000)) * 2500));
  check('and it is the moment\'s own time', want.length >= 5 && want.every(t => times.some(m => m[2] === t)), `${want.join(' ')} / ${times.map(m => m[2]).join(' ')}`);
  check('the mark on the clock says it too', /, \d?\d:\d\d [AP]M<\/title>/.test(r.part('wh')));
  { const row = hit.find(x => x.tod && !x.no), one = row && words(w.S.sxWhOne(r.m, row.g)); check('the tapped sentence: at the time, then the clock', !row || /at \d?\d:\d\d [AP]M, \d?\d:\d\d left in the (1st|2nd|3rd|4th)/.test(one), one); }
  check('nothing on the page says whose a number is, and no em dash', !/ESPN|—/.test(words(rows)), '');
  done();
})();
