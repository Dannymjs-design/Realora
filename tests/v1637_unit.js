// 1.63.7 — Saturday night's games-list run 2 (NBA, NHL): each defect found, with a check that fails on the build before the fix.
// Plain Node: node tests/v1637_unit.js (V1637_FILE=<an older script> to run the checks against it).
// The games and numbers below are made up, shaped like Real's feed and the games watched.
'use strict';
const path = require('path');
const { load } = require('./_script');
const FILE = process.env.V1637_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const L0 = (names, store = {}, opts = {}) => { try { return load(names, store, { file: FILE, ...opts }); } catch (e) { return { err: String(e).slice(0, 200) }; } };
const tryV = f => { try { return f(); } catch (e) { return { err: String(e).slice(0, 200) }; } };

// D1 — a list row said "due · 8:00 PM" for a game 2½ hours in (after a reload, before the background read it) while the tray said live
{
  const S = L0(['multiNow']);
  const now = Date.now();
  const r = S.err ? { err: S.err } : tryV(() => ({
    long: S.multiNow({ key: 'nhl:1', id: 1, sport: 'nhl', start: now - 157 * 60000 }, {}, now),
    late: S.multiNow({ key: 'nhl:2', id: 2, sport: 'nhl', start: now - 9 * 60000 }, {}, now),
    tennis: S.multiNow({ key: 'tennis:3', id: 3, sport: 'tennis', start: now - 70 * 60000 }, {}, now),
    gone: S.multiNow({ key: 'nba:4', id: 4, sport: 'nba', start: now - 9 * 3600e3 }, {}, now),
  }));
  check('D1: an NHL game 157 minutes past its start, nothing read yet — on ("started", not read yet), never "due"', !!r && !r.err && r.long && r.long.st === 'started', r);
  check('…9 minutes past its start (a late puck drop) is still "due"; a tennis match an hour late is "due"; a game past its likely length is neither (guards)', !!r && !r.err && r.late.st === 'due' && r.tennis.st === 'due' && r.gone.st !== 'started', r);
}

// D2 — Real's NHL intermission ("1st Int" / "2nd Int", 0:00) was shown with a clock: "2nd Int · 0:00"
{
  const S = L0(['multiNow', 'periodLeft', 'boxFastPlay', 'cur']);
  const gm = (pn, m) => ({ id: 9, sport: 'nhl', status: 'inprogress', period: 2, periodName: pn, timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0, awayTeam: { key: 'WSH' }, homeTeam: { key: 'COL' } });
  const r = S.err ? { err: S.err } : tryV(() => {
    Object.assign(S.cur, { key: 'nhl:9', game: gm('2nd Int', 0) });
    const a = S.multiNow({ key: 'nhl:9', id: 9, sport: 'nhl', start: Date.now() - 100 * 60000 }, {});
    Object.assign(S.cur, { game: gm('2nd', 7) });
    const b = S.multiNow({ key: 'nhl:9', id: 9, sport: 'nhl', start: Date.now() - 100 * 60000 }, {});
    return { a, b, left: S.periodLeft(gm('1st Int', 3), 'nhl'), fast: S.boxFastPlay(gm('1st Int', 3), 'nhl') };
  });
  check('D2: an NHL game at "2nd Int" — the list row says the intermission with no clock (it said "2nd Int · 0:00")', !!r && !r.err && r.a && r.a.st === 'live' && !/\d:\d\d/.test(r.a.clk || ''), r && (r.err || r.a));
  check('…an intermission has no period clock to run, and no fast box reads (the short name read as the break it is)', !!r && !r.err && r.left === null && r.fast === false, r && (r.err || { left: r.left, fast: r.fast }));
  check('…in play ("2nd", 7:00) the clock still shows (a guard)', !!r && !r.err && r.b && /7:00/.test(r.b.clk || ''), r && (r.err || r.b));
}

console.log(`${n} checks, ${bad} wrong`);
if (bad) process.exitCode = 1;
