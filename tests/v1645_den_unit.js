// 1.64.5 — what the Denver @ Portland watch of Dec 15 found (an agent with a stand-in Claude, watched from the 4th quarter to the final and the
// reviews). Made-up fixtures in the shape of that game; every check fails on 1.64.4.
//   node tests/v1645_den_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const load = (names, store = {}, opts = {}) => load0(names, store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const names = { a: ['DEN', 'Denver Nuggets', 'Denver', 'Nuggets'], h: ['POR', 'Portland Trail Blazers', 'Portland', 'Trail Blazers'] };
const G = o => ({ id: 24244, sport: 'nba', season: 2027, status: 'inprogress', isClosed: false, period: 4, periodName: '4', timeRemainingMinutes: 10, timeRemainingSeconds: 45, awayTeamScore: 96, homeTeamScore: 75, awayTeamId: 20, homeTeamId: 19, awayTeam: { key: 'DEN', name: 'Nuggets' }, homeTeam: { key: 'POR', name: 'Trail Blazers' }, dateTime: new Date(Date.now() - 2 * 3600e3).toISOString(), ...o });
const row = (id, first, last, tid, o) => ({ playerId: id, teamId: tid, player: { id, firstName: first, lastName: last }, statValues: sv(o) });

{ // the review's play by play must hold the whole game before a part prop is settled from it (Jokić's and Murray's 1st halves came to 0)
  const S = load(['pqRows', 'pqWhole']);
  const box = [row(1, 'Nikola', 'Jokić', 20, { pts: 30, ast: 9 }), row(2, 'Jamal', 'Murray', 20, { pts: 20, ast: 6 }), row(3, 'Aaron', 'Gordon', 20, { pts: 14, ast: 2 }), row(4, 'Ja', 'Morant', 19, { pts: 22, ast: 5 }), row(5, 'Donovan', 'Clingan', 19, { pts: 13, ast: 3 })];
  const per = (a, b, c, d) => [[a, 0, 0], [b, 0, 0], [c, 0, 0], [d, 0, 0]];
  const whole = { 1: ['a', per(6, 8, 9, 7)], 2: ['a', per(5, 5, 4, 6)], 3: ['a', per(4, 3, 4, 3)], 4: ['h', per(6, 5, 6, 5)], 5: ['h', per(3, 4, 3, 3)] };
  const lastPlays = { 1: ['a', per(0, 0, 0, 7)], 2: ['a', per(0, 0, 0, 4)], 4: ['h', per(0, 0, 0, 5)] }; // a feed of the game's last plays only
  const w = S.pqRows({ pq: whole, P: 4 }, box, 'nba'), p = S.pqRows({ pq: lastPlays, P: 4 }, box, 'nba');
  const h1 = rows => { const r = rows && rows[2] && rows[2].find(x => x.playerId === 1); return r ? +r.statValues.find(q => q.label === 'pts').value : null; };
  check('a play by play that adds up to the final box: Jokić\'s 1st half read from it (14)', h1(w) === 14, h1(w));
  check('…one with only the last plays (a fifth of the box): nothing read from it — the part is left to the review', p === null, p && h1(p));
  const over = { ...whole, 1: ['a', per(12, 12, 9, 7)] }; // Jokić above his own 30
  check('…a player above his own box by more than a correction: not read either', S.pqRows({ pq: over, P: 4 }, box, 'nba') === null);
  const ot = { ...whole }; // overtime in the box (Jokić 30 includes 6 in OT) — the play by play counts regulation only
  const boxOt = box.map(b => (b.playerId === 1 ? row(1, 'Nikola', 'Jokić', 20, { pts: 36, ast: 9 }) : b));
  check('…with overtime played, regulation\'s play by play is still read', S.pqRows({ pq: ot, P: 5 }, boxOt, 'nba') !== null);
}

{ // a player who fouled out ends with what he has: his props are settled in play
  const T = load(['trackPick', 'cur', 'settings'], { settings: { minConf: 60 } });
  const g = G({ timeRemainingMinutes: 5, timeRemainingSeconds: 32, awayTeamScore: 107, homeTeamScore: 92 });
  const rec = { sport: 'nba', label: 'DEN @ POR', kind: 'live2', live: { away: 96, home: 75 }, at: Date.now() - 15 * 60e3, frac: 0.78, fracRaw: 0.78, names, pred: { projected_points: { away: 122, home: 98.7 }, team_picks: [], player_props: [] } };
  const box = [row(9, 'Donovan', 'Clingan', 19, { min: 27, pts: 13, reb: 8, ast: 3, pf: 6 })];
  Object.assign(T.cur, { game: g, sport: 'nba', key: 'nba:24244', livePeriods: null, liveBox: box, liveTeamBox: [], liveInjuries: [], liveStats: null });
  const tr = (market, line, pick, projection, lo, hi) => T.trackPick({ player: 'Donovan Clingan', market, line, pick, projection, range_low: lo, range_high: hi, confidence: 61, reason: '' }, true, rec, g, box);
  const a = tr('Assists', '3.5', 'under', 3.4, 3, 5), r = tr('Rebounds', '12.5', 'under', 9.9, 8, 12), p = tr('Points', '15.5', 'over', 16, 12, 20);
  check('Clingan fouled out with 3 assists: "Assists Under 3.5" won now, "fouled out — ends with 3"', a && a.done === 'won' && /fouled out — ends with 3/.test(a.txt), a && [a.p, a.done, a.txt]);
  check('…"Rebounds Under 12.5" won; "Points Over 15.5" at 13 lost', r && r.done === 'won' && p && p.done === 'lost', [r && r.done, p && p.done]);
}

{ // a part prop stands at its count inside the part when a reading is made — never his whole game (a carried "1st Half Points Over 7.5" held at 95%)
  const S = load(['partAt0', 'pboxKey', 'cur']);
  const box = [row(1, 'Nikola', 'Jokić', 20, { pts: 25, ast: 7 })], t = { player: 'Nikola Jokić', market: '1st Half Points', line: '7.5', pick: 'over', projection: 11.9, range_low: 8, range_high: 16 };
  const q4 = G(), q2 = G({ period: 2, periodName: '2', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 40, homeTeamScore: 38 }), q3 = G({ period: 3, periodName: '3', timeRemainingMinutes: 8, timeRemainingSeconds: 0 });
  const ended = S.partAt0(t, q4, 'nba', box, 0.224), mid = S.partAt0(t, q2, 'nba', [row(1, 'Nikola', 'Jokić', 20, { pts: 9 })], 0.625);
  S.cur.partPq = { k: S.pboxKey('nba', 24244), rows: { 2: [row(1, 'Nikola', 'Jokić', 20, { pts: 14 })] } }; // his box at the half
  const h2 = S.partAt0({ ...t, market: '2nd Half Points' }, q3, 'nba', [row(1, 'Nikola', 'Jokić', 20, { pts: 20 })], 0.333);
  check('the 1st half over (4th quarter): no count of the part as read (null), never his 25', ended === null, ended);
  check('…in the 2nd quarter: his game so far is the 1st half so far (9)', mid === 9, mid);
  check('…a "2nd Half Points" read in the 3rd: his game less his box at the half (20 − 14 = 6)', h2 === 6, h2);
  check('…a whole-game prop is not a part one (undefined: his game as before)', S.partAt0({ ...t, market: 'Points' }, q4, 'nba', box, 0.224) === undefined);
  const runAt0 = (SRC.match(/if \(liveNow\) for \(const t of res\.pred\.player_props \|\| \[\]\) \{[^\n]*/) || [''])[0], carryAt0 = (SRC.match(/const at0 = \(row, isProp\) => \{ try \{\n[^\n]*/) || [''])[0];
  check('run()\'s at0 step and the carry\'s at0 both read a part prop through partAt0', /partAt0\(/.test(runAt0) && /partAt0\(/.test(carryAt0), [runAt0.slice(0, 120), carryAt0.slice(0, 160)]);
}

{ // a part prop whose part is over says so on the Live board — not "as read — not priced live yet" through the 4th quarter
  const S = load(['cur', 'lbRowHtml'], { settings: { minConf: 60 } });
  Object.assign(S.cur, { game: G(), sport: 'nba', key: 'nba:24244', liveBox: [], livePeriods: null, liveTeamBox: [], liveInjuries: [] });
  const rec = { sport: 'nba', kind: 'pre', at: Date.now() - 3 * 3600e3, names, pred: { team_picks: [], player_props: [] } };
  const card = t => strip(S.lbRowHtml({ t, rec, isProp: true, asRead: true, c: 84, pct: 84, q: 'q' }, 0, names));
  const j = card({ player: 'Nikola Jokić', market: '1st Half Points', line: '7.5', pick: 'over', confidence: 84 }), w = card({ player: 'Nikola Jokić', market: 'Points', line: '27.5', pick: 'over', confidence: 70 });
  check('"Jokić 1st Half Points Over 7.5" in the 4th: "1st half: over — … the review settles it"', /1st half: over — .*the review settles it/.test(j) && !/not priced live yet/.test(j), j.slice(0, 220));
  check('…a whole-game line the tracker can\'t price still says "not priced live yet"', /not priced live yet/.test(w), w.slice(0, 160));
}

done();
