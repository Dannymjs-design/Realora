// 1.28 — "are team numbers projection and whatever else on that page part of the learner's stuff?" The Projections tab's player tables
// are now graded by the script itself: every player who played, every column the reading projected that Real's final box has (the made
// part of a made / tried column, minutes from mm:ss; never a % column, +/- or a rate), before the game and in-game apart (L.projErr).
// The next reading is told once a stat has 30 graded values (the reviews' sample only for the stats without enough of the script's), the
// panel's own lines take their range from the script's pre-game range checks once there are 100, and 📈 shows it.
// Fixtures are shaped like Real's responses (box columns by Real's labels, lower case; made / tried "9/18"; minutes "34:12").
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const pl = (id, first, last, teamId, stats, extra = {}) => ({ playerId: id, teamId, player: { id, firstName: first, lastName: last }, statValues: sv(stats), ...extra });
const BOX = [
  pl(1, 'Pascal', 'Siakam', 1, { min: '34:12', pts: 25, reb: 7, ast: 5, fg: '9/18', '3fg': '3/7', fts: '4/5', 'fg%': '50.0', '+/-': '+6' }),
  pl(2, 'Jarrett', 'Allen', 2, { min: '30:00', pts: 12, reb: 11, ast: 1, fg: '5/8', '3fg': '0/0', fts: '2/4', 'fg%': '62.5', '+/-': '-3' }),
  pl(3, 'Tyrese', 'Haliburton', 1, { min: '0:00', pts: 0, reb: 0, ast: 0, fg: '0/0' }), // on the sheet, never on the floor
  pl(4, 'Darius', 'Garland', 2, { min: '', pts: 0 }, { didNotPlay: true }), // Real marks him out
  pl(5, 'Jaylin', 'Williams', 2, { min: '12:00', pts: 4, reb: 3 }), // not Jalen
  pl(6, 'Herbert', 'Jones', 2, { min: '28:30', pts: 9, reb: 4 }),
];
const PROJ = [
  { player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'MIN', value: 33 }, { stat: 'PTS', value: 21.5, low: 15, high: 29 }, { stat: 'REB', value: 6, low: 4, high: 9 }, { stat: 'FG', value: 8, att: 17, low: 5, high: 11 }, { stat: 'FG%', value: 47 }, { stat: '+/-', value: 3 }, { stat: 'AST', value: 3.5, low: 2, high: 4.5 }] },
  { player: 'Jarrett Allen', team: 'CLE', stats: [{ stat: 'PTS', value: 14, low: 9, high: 19 }, { stat: 'REB', value: 10.5, low: 7, high: 14 }, { stat: 'FTS', value: 3, att: 4.5 }] },
  { player: 'Tyrese Haliburton', team: 'IND', stats: [{ stat: 'PTS', value: 18, low: 10, high: 26 }] },
  { player: 'Darius Garland', team: 'CLE', stats: [{ stat: 'PTS', value: 20, low: 12, high: 28 }] },
  { player: 'Jalen Williams', team: 'CLE', stats: [{ stat: 'PTS', value: 15, low: 8, high: 22 }] },
  { player: 'Herb Jones', team: 'CLE', stats: { PTS: 10, REB: 5 } }, // an older reading's shape: { label: value }, no ranges
  { player: 'Somebody Else', team: 'IND', stats: [{ stat: 'PTS', value: 7 }] },
];

(async () => {
  const S = load(['projRange', 'projLines', 'getLearn', 'rangeFactor', 'recordHtml', 'diag'], { settings: { minConf: 60, learn: true } });

  // ---- reading the final box

  // ---- the record: pre-game and in-game apart
  const saved = { sport: 'nba', bar: 60, pred: { team_picks: [], player_props: [], player_projections: PROJ } };
  L = S.getLearn('nba');
  { // the 40 most graded stats are kept
    const many = Array.from({ length: 45 }, (_, i) => ({ player: 'P', stat: `S${i}`, projected: 1, actual: 1, low: null, high: null }));
  }

  // ---- what the next reading is told
  { const L2 = S.getLearn('nba'); L2.statErr = { pts: { n: 5, sum: 10, abs: 20 }, stl: { n: 4, sum: -2, abs: 4 } }; S.store['learn:nba'] = L2; }
  const prow = [{ stat: 'PTS', projected: 22, actual: 20, low: 15, high: 29 }, { stat: 'PTS', projected: 18, actual: 21, low: 16, high: 19 }, { stat: 'REB', projected: 7, actual: 6, low: 4, high: 9 }];
  L = S.getLearn('nba');
  // (feedback batch, Dec 28 2026: the next reading is told of a stat only from 20 games on and past chance, of the ranges from 100 of them, a band the panel doesn't correct not at all — tests/v250_told_words_unit.js)
  const at15 = JSON.stringify(S.store['learn:nba']);
  { const L2 = S.getLearn('nba'); L2.statErr = { pts: { n: 300, sum: 900, abs: 1200 }, stl: { n: 300, sum: -300, abs: 360 } }; L2.range = { n: 140, in: 70, below: 35, above: 35 }; S.store['learn:nba'] = L2; }
  S.store['learn:nba'] = JSON.parse(at15);

  // ---- rangeFactor: the script's own pre-game range checks once there are 100
  {
    const st = { settings: { minConf: 60, learn: true } }, R = load(['rangeFactor', 'getLearn'], st);
    const Lr = { range: { n: 60, in: 30, below: 15, above: 15 }, projErr: { pre: { PTS: { n: 90, rn: 90, in: 81, below: 5, above: 4 } } } };
    const before = R.rangeFactor(Lr);
    check('under 100 of the script\'s range checks: the reviews\' sample as before (50% caught → wider)', before > 1.3, before.toFixed(2));
    Lr.projErr.pre.REB = { n: 20, rn: 20, in: 18, below: 1, above: 1 };
    const after = R.rangeFactor(Lr);
    check('100+: the script\'s own (99 of 110 caught → a little narrower), whatever the reviews\' sample says', after < 1 && after > 0.7, after.toFixed(2));
    Lr.projErr.live = { PTS: { n: 500, rn: 500, in: 100, below: 200, above: 200 } };
    check('…in-game range checks never count toward it', Math.abs(R.rangeFactor(Lr) - after) < 1e-12);
    check('a record with neither: 1', R.rangeFactor({}) === 1 && R.rangeFactor(null) === 1);
  }

  // ---- 📈
  const rh = txtOf(S.recordHtml());
  check('…no NaN, undefined or null on 📈', !/NaN|undefined|null/.test(rh));

  // ---- the review end to end: gradeOne grades every projection on the final box it already reads, once per reading
  {
    const store2 = { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
    const fin = { id: 78, sport: 'nba', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 112, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'IND', name: 'Pacers' }, homeTeam: { id: 2, key: 'CLE', name: 'Cavaliers' }, gameEndDateTime: new Date(Date.now() - 3600e3).toISOString() };
    const gets = [];
    const fetch2 = async (url, init) => { const p = new URL(url).pathname; gets.push((init && init.method) || 'GET'); const body = /\/light$/.test(p) ? { game: fin } : /\/stats$/.test(p) ? { playerBoxScores: BOX, gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 30, homeTeamScore: 28 }], teamBoxScores: [] } } : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    let reviews = 0;
    const R = load(['wrappedFetch', 'getLearn', 'diag'], store2, { fetch: fetch2, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: () => { reviews++; return { picks: [{ ref: 'T1', type: 'team', market: 'Moneyline', pick: 'CLE', confidence: 64, result: 'win', actual: 'CLE won 112-108' }], projections: [{ player: 'Pascal Siakam', stat: 'PTS', projected: 21.5, actual: 25 }], misses: [], reads: [], summary: 's', playbook: [] }; } });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
    const mk = (kind, extra = {}) => ({ at: Date.now() - 4 * 3600e3, kind, sport: 'nba', label: 'IND @ CLE', names, bar: 60, pred: { team_picks: [{ market: 'Moneyline', pick: 'CLE', confidence: 64, team: 'CLE', counts: 'score', reason: 'r', against: 'a' }], player_props: [], player_projections: PROJ }, ...extra });
    store2['pred:nba:78'] = mk('pre');
    store2['pred:nba:78:live'] = mk('live', { live: { away: 50, home: 48, period: 3 }, frac: 0.4, fracRaw: 0.4 });
    const Lg = R.getLearn('nba');
    check('…and the problem log has nothing new from it', !Object.values(R.diag.items || {}).some(x => /projection/i.test(x.kind)), Object.values(R.diag.items || {}).map(x => x.kind));
    const Lh = R.getLearn('nba');
    // (1.28 store: the learner's inputs are kept with the review, compact, so a learner write that was refused or written over is put back
    // later without a Claude call — learnReconcile; nowhere else on the reading)
  }

  // ---- after review (1.28): golf on Real's own labels, football's averages, innings pitched, one label by role, 📈's two lines
  {
    const G = load(['getLearn', 'recordHtml'], { settings: { minConf: 60, learn: true } });
    const gbox = [ // a golfer's row as Real writes it: the place in `position`, the score to par as `+/-`, holes as `thru`
      { player: { firstName: 'Scottie', lastName: 'Scheffler' }, position: 'T3', statValues: sv({ '+/-': '-14', thru: 'F', birdies: 22 }) },
      { player: { firstName: 'Rory', lastName: 'McIlroy' }, position: '5', statValues: sv({ '+/-': 'E', thru: 'F', birdies: 15 }) },
      { player: { firstName: 'Jon', lastName: 'Rahm' }, position: 'CUT', statValues: sv({ '+/-': '+3', thru: 'F', birdies: 6 }) },
      { player: { firstName: 'Xander', lastName: 'Schauffele' }, position: 'MDF', statValues: sv({ '+/-': '+1', thru: 'F', birdies: 9 }) },
    ];
    const gp = [
      { player: 'Scottie Scheffler', stats: [{ stat: 'POSITION', value: 4, low: 10, high: 1 }, { stat: '+/-', value: -12, low: -16, high: -8 }, { stat: 'THRU', value: 18 }] },
      { player: 'Rory McIlroy', stats: [{ stat: 'POS', value: 'T8' }, { stat: 'SCORE TO PAR', value: -10 }, { stat: 'SCORE', value: 274 }] },
      { player: 'Jon Rahm', stats: [{ stat: 'POSITION', value: 12 }, { stat: '+/-', value: -6 }] },
      { player: 'Xander Schauffele', stats: [{ stat: 'POSITION', value: 15 }, { stat: '+/-', value: -5 }] },
    ];
    const Lg = G.getLearn('golf').projErr?.pre;

    const fbox = [ // Real's NFL lines (tests/lines_unit.js): a QB's pavg, a runner's ruavg / reavg — per-attempt averages, no counts
      pl(21, 'Bijan', 'Robinson', 1, { yds: 120, td: 1, car: 20, ruyds: 90, ruavg: '4.5', rutd: 1, lng: 22, rec: 3, reyds: 30, reavg: '10.0', retd: 0 }),
      pl(22, 'Kirk', 'Cousins', 1, { 'c/att': '22/31', pyds: 258, pavg: '8.3', ptd: 2, int: 1, rtg: '104.2', car: 2, ruyds: 3, ruavg: '1.5', sack: 3 }),
      pl(23, 'Drake', 'London', 1, { yds: 80, td: 0, rec: 6, reyds: 80, reavg: '13.3', car: 0, ruyds: 0, ruavg: '0.0' }),
      pl(24, 'Jessie', 'Bates', 2, { tot: 7, solo: 5, sack: 1, int: 1, td: 0 }),
    ];
    const fp = [
      { player: 'Bijan Robinson', stats: [{ stat: 'CAR', value: 18, low: 14, high: 23 }, { stat: 'RUAVG', value: 4.2, low: 3, high: 6 }, { stat: 'REAVG', value: 8, low: 4, high: 12 }] },
      { player: 'Kirk Cousins', stats: [{ stat: 'PYDS', value: 245 }, { stat: 'PAVG', value: 7.1, low: 5, high: 9 }, { stat: 'INT', value: 0.6 }, { stat: 'SACK', value: 2.2 }] },
      { player: 'Drake London', stats: [{ stat: 'REC', value: 5.5 }, { stat: 'RUAVG', value: 3 }] },
      { player: 'Jessie Bates', stats: [{ stat: 'INT', value: 0.3 }, { stat: 'SACK', value: 0.4 }] },
    ];

    const bbox = [
      pl(31, 'Gerrit', 'Cole', 1, { ip: '6.2', h: 6, r: 2, er: 2, bb: 1, k: 8, hr: 1, 'p-st': '98-64', era: '3.10' }, { position: 'SP' }),
      pl(32, 'Mookie', 'Betts', 2, { ab: 4, r: 1, h: 1, rbi: 0, hr: 0, bb: 1, k: 1, avg: '.290' }),
      pl(33, 'Tanner', 'Scott', 2, { ip: '1.0', h: 0, r: 0, er: 0, bb: 0, k: 2, hr: 0, 'p-st': '15-10', era: '2.40' }, { position: 'RP' }),
    ];
    const bp = [
      { player: 'Gerrit Cole', stats: [{ stat: 'IP', value: 6.1, low: 4.2, high: 7.1 }, { stat: 'K', value: 7 }, { stat: 'H', value: 5 }, { stat: 'ERA', value: 3 }] },
      { player: 'Mookie Betts', stats: [{ stat: 'H', value: 1.2 }, { stat: 'K', value: 0.8 }, { stat: 'AVG', value: 0.3 }] },
      { player: 'Tanner Scott', stats: [{ stat: 'IP', value: 1.5 }] },
    ];
    const near = (x, y) => Math.abs(x - y) < 1e-9;
    const Lb = G.getLearn('mlb').projErr.pre;

    const nbox = [pl(41, 'Igor', 'Shesterkin', 1, { 'sv/s': '31/33', ga: 2, toi: '59:12' }, { position: 'G' }), pl(42, 'Artemi', 'Panarin', 1, { g: 1, a: 1, sog: 4, toi: '19:40' }, { position: 'LW' })];
  }
  { // 📈: a stat the script's line shows (10+ graded values) is never in the reviews' "other stats" line too
    const st = { settings: { minConf: 60, learn: true } }, R = load(['getLearn', 'recordHtml'], st);
    const sv0 = { sport: 'nba', bar: 60, pred: { team_picks: [], player_props: [] } };
    const Lr = R.getLearn('nba'); Lr.statErr = { pts: { n: 5, sum: 10, abs: 10 }, stl: { n: 4, sum: -2, abs: 4 } }; st['learn:nba'] = Lr;
    const rh = txtOf(R.recordHtml());
    Lr.statErr = { pts: { n: 5, sum: 10, abs: 10 } }; st['learn:nba'] = Lr;
    check('…with only PTS in the reviews\' sample, no reviews\' line on 📈 at all', !/Projection bias/.test(txtOf(R.recordHtml())));
    const Lk = R.getLearn('mlb'); 
    const Lk2 = R.getLearn('mlb'); Lk2.statErr = { k: { n: 6, sum: -3, abs: 6 }, rbi: { n: 3, sum: 1, abs: 2 } }; st['learn:mlb'] = Lk2;
    const rh2 = txtOf(R.recordHtml());
    void Lk;
  }
  done();
})();
