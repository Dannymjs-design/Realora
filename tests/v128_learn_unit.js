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
  const S = load(['gradePlayerProj', 'projBoxRow', 'projRange', 'projLines', 'updateLearn', 'getLearn', 'learnBlock', 'rangeFactor', 'recordHtml', 'diag', 'PROJ_LABELS'], { settings: { minConf: 60, learn: true } });

  // ---- reading the final box
  const rows = S.gradePlayerProj({ player_projections: PROJ }, 'nba', { playerBoxScores: BOX });
  const by = Object.fromEntries(rows.map(r => [`${r.player}|${r.stat}`, r]));
  check('every player who played and every column projected that his line has: Siakam MIN, PTS, REB, FG, AST; Allen PTS, REB, FTS; Herb Jones (Herbert in the box) PTS, REB',
    Object.keys(by).sort().join(', ') === ['Herb Jones|PTS', 'Herb Jones|REB', 'Jarrett Allen|FTS', 'Jarrett Allen|PTS', 'Jarrett Allen|REB', 'Pascal Siakam|AST', 'Pascal Siakam|FG', 'Pascal Siakam|MIN', 'Pascal Siakam|PTS', 'Pascal Siakam|REB'].join(', '), Object.keys(by));
  check('…a made / tried column by its made part (FG 9/18 → 9, FTS 2/4 → 2), minutes from mm:ss (34:12 → 34.2)', by['Pascal Siakam|FG']?.actual === 9 && by['Jarrett Allen|FTS']?.actual === 2 && Math.abs(by['Pascal Siakam|MIN']?.actual - 34.2) < 1e-9, [by['Pascal Siakam|FG'], by['Jarrett Allen|FTS'], by['Pascal Siakam|MIN']]);
  check('…% columns and +/- are never graded', !rows.some(r => /%|\+\/-/.test(r.stat)), rows.map(r => r.stat));
  check('…a player who didn\'t play is left out: 0:00 on the sheet, and one Real marks out', !rows.some(r => /Haliburton|Garland/.test(r.player)), rows.map(r => r.player));
  check('…Jalen Williams is never graded on Jaylin Williams\'s line, nor a player the box doesn\'t have', !rows.some(r => /Williams|Somebody/.test(r.player)));
  check('…its range comes along (PTS 15–29), and an older reading without ranges is graded without one', by['Pascal Siakam|PTS']?.low === 15 && by['Pascal Siakam|PTS']?.high === 29 && by['Herb Jones|PTS']?.low === null && by['Herb Jones|PTS']?.projected === 10, [by['Pascal Siakam|PTS'], by['Herb Jones|PTS']]);
  check('two rows that fit the same name equally: none (can\'t tell)', S.projBoxRow([pl(7, 'J', 'Smith', 1, { pts: 1 }), pl(8, 'J', 'Smith', 2, { pts: 2 })], 'John Smith') === null && S.projBoxRow(BOX, 'Siakam Pascal')?.playerId === 1);
  check('an all-zero box (Real has no numbers for the game) grades nothing', S.gradePlayerProj({ player_projections: PROJ }, 'nba', { playerBoxScores: BOX.map(b => ({ ...b, statValues: b.statValues.map(q => ({ ...q, value: 0 })) })) }).length === 0);
  const golf = S.gradePlayerProj({ player_projections: [{ player: 'Scottie Scheffler', stats: [{ stat: 'SCORE', value: -12 }] }, { player: 'Rory McIlroy', stats: [{ stat: 'SCORE', value: -10 }] }] }, 'golf',
    { playerBoxScores: [{ player: { firstName: 'Scottie', lastName: 'Scheffler' }, position: 'T3', statValues: sv({ pos: 'T3', score: '-14' }) }, { player: { firstName: 'Rory', lastName: 'McIlroy' }, position: 'CUT', statValues: sv({ pos: 'CUT', score: '+2' }) }] });
  check('golf: a signed score is read as it is (-14) and graded as the score to par, a missed cut is left out (its line is two rounds)', golf.length === 1 && golf[0].actual === -14 && golf[0].projected === -12 && golf[0].stat === 'TO PAR', golf);
  const nobody = S.gradePlayerProj({ player_projections: ['A One', 'B Two', 'C Three', 'D Four'].map(player => ({ player, stats: [{ stat: 'PTS', value: 10 }] })) }, 'nba', { playerBoxScores: BOX });
  check('none of 4+ projected players in the box: noted in the problem log, nothing graded', nobody.length === 0 && Object.values(S.diag.items || {}).some(x => /Player projections could not be checked/.test(x.kind) && /none of the 4 players projected/.test(x.detail)), Object.values(S.diag.items || {}).map(x => x.kind));

  // ---- the record: pre-game and in-game apart
  const saved = { sport: 'nba', bar: 60, pred: { team_picks: [], player_props: [], player_projections: PROJ } };
  S.updateLearn('nba', 'pre', { picks: [], projBox: { live: false, rows } }, saved);
  let L = S.getLearn('nba'), e = L.projErr.pre.PTS;
  check('the record: PTS — Siakam +(21.5−25) −3.5, Allen +2, Herb Jones +1 → n 3, sum −0.5, missed by 6.5 in all', e && e.n === 3 && Math.abs(e.sum + 0.5) < 1e-9 && Math.abs(e.abs - 6.5) < 1e-9, e);
  check('…ranges: Siakam 25 in 15–29, Allen 12 in 9–19 (Herb Jones had none) → 2 checked, 2 caught', e.rn === 2 && e.in === 2 && e.below === 0 && e.above === 0, e);
  const ast = L.projErr.pre.AST;
  check('…AST 5 above 3.5\'s 2–4.5: counted above the high', ast && ast.rn === 1 && ast.above === 1 && Math.abs(ast.sum + 1.5) < 1e-9, ast);
  check('…kept before the game only; one graded reading counted', !L.projErr.live && L.projErr.games.pre === 1, L.projErr.games);
  S.updateLearn('nba', 'half', { picks: [], projBox: { live: true, rows: rows.slice(0, 3) } }, saved);
  L = S.getLearn('nba');
  check('an in-game reading goes to its own record (live), never into the pre-game one', L.projErr.live?.PTS?.n === 1 && L.projErr.pre.PTS.n === 3 && L.projErr.games.live === 1, L.projErr.live);
  S.updateLearn('nba', 'pre', { picks: [] }, saved);
  check('a review without the script\'s grading (no final box) leaves the record as it was', S.getLearn('nba').projErr.pre.PTS.n === 3 && S.getLearn('nba').projErr.games.pre === 1);
  { // the 40 most graded stats are kept
    const many = Array.from({ length: 45 }, (_, i) => ({ player: 'P', stat: `S${i}`, projected: 1, actual: 1, low: null, high: null }));
    S.updateLearn('wnba', 'pre', { picks: [], projBox: { live: false, rows: many.concat(many.slice(0, 5)) } }, saved);
    const keys = Object.keys(S.getLearn('wnba').projErr.pre);
    check(`at most ${S.PROJ_LABELS} stats per kind of reading, the most graded kept`, keys.length === 40 && ['S0', 'S1', 'S2', 'S3', 'S4'].every(k => keys.includes(k)), keys.length);
  }

  // ---- what the next reading is told
  let lb = S.learnBlock('nba');
  check('under 30 graded values for every stat: no line yet', !/Player projections before the game/.test(lb), (lb.match(/Player projections[^\n]*/) || ['(none)'])[0]);
  { const L2 = S.getLearn('nba'); L2.statErr = { pts: { n: 5, sum: 10, abs: 20 }, stl: { n: 4, sum: -2, abs: 4 } }; S.store['learn:nba'] = L2; }
  lb = S.learnBlock('nba');
  check('…and five values of the reviews\' samples are no lean: told as none (feedback batch, Dec 28 2026: from 20 games on and past chance alone — tests/v250_told_words_unit.js)', /^None of your numbers has run high or low by more than chance would give\. Correct nothing for it\.$/m.test(lb) && !/Projection bias|\bpts\b|\bstl\b/.test(lb), lb);
  const prow = [{ stat: 'PTS', projected: 22, actual: 20, low: 15, high: 29 }, { stat: 'PTS', projected: 18, actual: 21, low: 16, high: 19 }, { stat: 'REB', projected: 7, actual: 6, low: 4, high: 9 }];
  for (let i = 0; i < 14; i++) S.updateLearn('nba', 'pre', { picks: [], projBox: { live: false, rows: prow.map(r => ({ player: 'X', ...r })) } }, saved);
  L = S.getLearn('nba');
  check('…31 PTS values graded (3 + 2 × 14), REB 17', L.projErr.pre.PTS.n === 31 && L.projErr.pre.REB.n === 17, { PTS: L.projErr.pre.PTS.n, REB: L.projErr.pre.REB.n });
  // (feedback batch, Dec 28 2026: the next reading is told of a stat only from 20 games on and past chance, of the ranges from 100 of them, a band the panel doesn't correct not at all — tests/v250_told_words_unit.js)
  lb = S.learnBlock('nba');
  check('fifteen games, 31 PTS values, 48 ranges: nothing told yet but that there is nothing', /\nNone of your numbers has run high or low by more than chance would give\. Correct nothing for it\./.test(lb) && !/Player projections|\bREB\b|\bPTS\b|ranges caught/.test(lb), lb);
  const at15 = JSON.stringify(S.store['learn:nba']);
  for (let i = 0; i < 30; i++) S.updateLearn('nba', 'pre', { picks: [], projBox: { live: false, rows: prow.map(r => ({ player: 'X', ...r })) } }, saved);
  { const L2 = S.getLearn('nba'); L2.statErr = { pts: { n: 300, sum: 900, abs: 1200 }, stl: { n: 300, sum: -300, abs: 360 } }; L2.range = { n: 140, in: 70, below: 35, above: 35 }; S.store['learn:nba'] = L2; }
  lb = S.learnBlock('nba');
  check('45 games: REB, 1 high in nearly every one, is told with the part to correct (1.0 × 45 / 65); PTS, half a point low and missing by 2.5, is not', /^Your REB have run 0\.9 too high over 45 games, more than chance gives: take about 0\.6 off\.$|^Your REB have run 1\.0 too high over 45 games, more than chance gives: take about 0\.7 off\.$/m.test(lb) && !/\bPTS\b/.test(lb), lb);
  check('…the ranges, 138 of them: 5 of 6, then 2 of 3 in each of 44 → 93 of 138 = 67% → "widen them"', /^Player projections before the game, graded on Real's final box for every player: their low–high ranges caught 67% \(aim for 80%\): 0% came in below the low, 33% above the high — widen them\.$/m.test(lb), (lb.match(/Player projections[^\n]*/) || ['(none)'])[0]);
  check('…of the reviews\' own samples only the stat the script doesn\'t grade (stl, not pts), and their range line gives way to the script\'s', /^Your stl have run 1\.0 too low over \d+ games: add about 0\.\d\.$/m.test(lb) && !/Your pts/.test(lb) && !/Your low–high stat ranges caught/.test(lb), lb);
  S.store['learn:nba'] = JSON.parse(at15);
  check('in-game: no line under 100 ranges', !/Player projections in in-game readings/.test(S.learnBlock('nba')));
  for (let i = 0; i < 30; i++) S.updateLearn('nba', 'half', { picks: [], projBox: { live: true, rows: [{ player: 'X', stat: 'PTS', projected: 20, actual: 19, low: 17, high: 23 }] } }, saved);
  check('…31 in-game values: their ranges not yet, the lean (+1 thirty times, −3.5 once) told as in-game\'s own', !/Player projections in in-game readings/.test(S.learnBlock('nba')) && /^Your PTS in in-game readings have run 0\.9 too high over 31 games, more than chance gives: take about 0\.5 off\.$/m.test(S.learnBlock('nba')), S.learnBlock('nba'));
  check('no NaN, undefined or null anywhere in the track record text', !/NaN|undefined|null/.test(S.learnBlock('nba')));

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
  check('📈 shows the new record: player projections before the game, every player, from Real\'s final box — top stats with bias, miss and n — and in-game apart', /Player projections before the game \(every player, from Real's final box, 15 games\): PTS -0\.5 \(±2\.5, 31\) · REB \+0\.8 \(±1\.0, 17\) · ranges caught 69% \(n=48\)/.test(rh) && /Player projections in-game \(every player, from Real's final box, 31 readings\): PTS \+0\.9/.test(rh), (rh.match(/Player projections.{0,140}/g) || []).join(' | '));
  check('…its heading says exactly what is graded and by whom', /Every finished game is graded against Real's final numbers\. The picks, the winner and the poll picks: by the review\. Every player's projection on the Projections tab — each player who played, each count the reading projected that Real's final box has \(no % columns, plus-minus, averages or rates; innings pitched counted in outs; golf: the score to par and the finishing place\), with a pitcher's and a goalie's numbers, and a passer's interceptions and sacks, kept apart from the others': by the script itself \(the review checks a sample of them too\)\./.test(rh), (rh.match(/Every finished game.{0,520}/) || [''])[0]);
  check('…the reviews\' "Projection bias" keeps only the other stats', /Projection bias, other stats \(the reviews' samples\): stl -0\.5/.test(rh) && !/Projection bias[^:]*: [^<]*\bpts\b/.test(rh), (rh.match(/Projection bias[^·]{0,80}/) || [''])[0]);
  check('…no NaN, undefined or null on 📈', !/NaN|undefined|null/.test(rh));

  // ---- the review end to end: gradeOne grades every projection on the final box it already reads, once per reading
  {
    const store2 = { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
    const fin = { id: 78, sport: 'nba', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 112, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'IND', name: 'Pacers' }, homeTeam: { id: 2, key: 'CLE', name: 'Cavaliers' }, gameEndDateTime: new Date(Date.now() - 3600e3).toISOString() };
    const gets = [];
    const fetch2 = async (url, init) => { const p = new URL(url).pathname; gets.push((init && init.method) || 'GET'); const body = /\/light$/.test(p) ? { game: fin } : /\/stats$/.test(p) ? { playerBoxScores: BOX, gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 30, homeTeamScore: 28 }], teamBoxScores: [] } } : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    let reviews = 0;
    const R = load(['gradeOne', 'wrappedFetch', 'getLearn', 'diag'], store2, { fetch: fetch2, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: () => { reviews++; return { picks: [{ ref: 'T1', type: 'team', market: 'Moneyline', pick: 'CLE', confidence: 64, result: 'win', actual: 'CLE won 112-108' }], projections: [{ player: 'Pascal Siakam', stat: 'PTS', projected: 21.5, actual: 25 }], misses: [], reads: [], summary: 's', playbook: [] }; } });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
    const mk = (kind, extra = {}) => ({ at: Date.now() - 4 * 3600e3, kind, sport: 'nba', label: 'IND @ CLE', names, bar: 60, pred: { team_picks: [{ market: 'Moneyline', pick: 'CLE', confidence: 64, team: 'CLE', counts: 'score', reason: 'r', against: 'a' }], player_props: [], player_projections: PROJ }, ...extra });
    store2['pred:nba:78'] = mk('pre');
    store2['pred:nba:78:live'] = mk('live', { live: { away: 50, home: 48, period: 3 }, frac: 0.4, fracRaw: 0.4 });
    const ok1 = await R.gradeOne('pred:nba:78', store2['pred:nba:78']);
    const Lg = R.getLearn('nba');
    check('a finished game\'s review grades every player projection on the final box it already read (GET only to Real, one review) — an older reading\'s { label: value } stats among them no longer stop the review', ok1 && Lg.projErr?.pre?.PTS?.n === 3 && Lg.projErr.pre.FG?.n === 1 && !Lg.projErr.live && reviews === 1 && gets.every(m => m === 'GET'), { ok1, pre: Lg.projErr?.pre && Object.keys(Lg.projErr.pre), gets });
    check('…the review\'s own pairs still go into its sample as before', Lg.statErr?.pts?.n === 1 && store2['pred:nba:78'].graded?.projections?.length === 1, Lg.statErr);
    check('…and the problem log has nothing new from it', !Object.values(R.diag.items || {}).some(x => /projection/i.test(x.kind)), Object.values(R.diag.items || {}).map(x => x.kind));
    const again = await R.gradeOne('pred:nba:78', store2['pred:nba:78']);
    check('a reading already reviewed is never graded again: the record counts the game once', again === false && R.getLearn('nba').projErr.pre.PTS.n === 3 && R.getLearn('nba').projErr.games.pre === 1 && reviews === 1);
    const ok2 = await R.gradeOne('pred:nba:78:live', store2['pred:nba:78:live']);
    const Lh = R.getLearn('nba');
    check('the in-game slot is its own reading: graded once, into the in-game record', ok2 && Lh.projErr.live?.PTS?.n === 3 && Lh.projErr.pre.PTS.n === 3 && Lh.projErr.games.live === 1 && reviews === 2, Lh.projErr.games);
    // (1.28 store: the learner's inputs are kept with the review, compact, so a learner write that was refused or written over is put back
    // later without a Claude call — learnReconcile; nowhere else on the reading)
    check('…the per-player grading is kept on the reading only as the learner\'s compact inputs (graded.learn.pb), nowhere else', !('projBox' in (store2['pred:nba:78'].graded || {})) && !JSON.stringify({ ...store2['pred:nba:78'].graded, learn: null }).includes('Herb Jones') && Array.isArray(store2['pred:nba:78'].graded?.learn?.pb?.rows) && Array.isArray(store2['pred:nba:78'].graded.learn.pb.rows[0]));
  }

  // ---- after review (1.28): golf on Real's own labels, football's averages, innings pitched, one label by role, 📈's two lines
  {
    const G = load(['gradePlayerProj', 'updateLearn', 'getLearn', 'learnBlock', 'recordHtml'], { settings: { minConf: 60, learn: true } });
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
    const gr = G.gradePlayerProj({ player_projections: gp }, 'golf', { playerBoxScores: gbox });
    const gb = Object.fromEntries(gr.map(r => [`${r.player}|${r.stat}`, r]));
    check('golf on Real\'s labels: the score to par (+/-, "SCORE TO PAR") and the place (POSITION, POS — Real\'s "T3" is 3rd) are graded, "E" is level par', Object.keys(gb).sort().join(', ') === 'Rory McIlroy|POSITION, Rory McIlroy|TO PAR, Scottie Scheffler|POSITION, Scottie Scheffler|TO PAR'
      && gb['Scottie Scheffler|TO PAR']?.actual === -14 && gb['Scottie Scheffler|TO PAR']?.projected === -12 && gb['Scottie Scheffler|POSITION']?.actual === 3 && gb['Rory McIlroy|POSITION']?.projected === 8 && gb['Rory McIlroy|TO PAR']?.actual === 0, gr);
    check('…a missed cut and a made-cut-didn\'t-finish are left out, holes played and a score in strokes (274) are no projection to grade', !gr.some(r => /Rahm|Schauffele/.test(r.player)) && !gr.some(r => r.projected === 274 || r.projected === 18), gr.map(r => `${r.player}|${r.stat}`));
    check('…a place range written best-to-worst (10 / 1) is read as 1–10', gb['Scottie Scheffler|POSITION']?.low === 1 && gb['Scottie Scheffler|POSITION']?.high === 10 && gb['Scottie Scheffler|TO PAR']?.low === -16, gb['Scottie Scheffler|POSITION']);
    G.updateLearn('golf', 'pre', { picks: [], projBox: { live: false, rows: gr } }, { sport: 'golf', bar: 60, pred: { team_picks: [], player_props: [] } });
    const Lg = G.getLearn('golf').projErr?.pre;
    check('…and golf adds to the record (TO PAR: -12 vs -14 and -10 vs E → +2 and -10; POSITION +1 and +3)', Lg?.['TO PAR']?.n === 2 && Lg['TO PAR'].sum === -8 && Lg.POSITION?.n === 2 && Lg.POSITION.sum === 4 && Lg.POSITION.rn === 1 && Lg.POSITION.in === 1, Lg);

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
    const fr = G.gradePlayerProj({ player_projections: fp }, 'nfl', { playerBoxScores: fbox });
    check('football: the per-attempt averages (pavg, ruavg, reavg) are never graded as counts — a receiver with no carry (ruavg 0.0) is no miss', !fr.some(r => /AVG/.test(r.stat)) && fr.some(r => r.stat === 'CAR') && fr.some(r => r.stat === 'PYDS') && fr.some(r => r.player === 'Drake London' && r.stat === 'REC'), fr.map(r => `${r.player}|${r.stat}`));
    check('…a passer\'s interceptions (thrown) and sacks (taken) are kept apart from a defender\'s (made)', fr.some(r => r.player === 'Kirk Cousins' && r.stat === 'INT (passers)') && fr.some(r => r.player === 'Kirk Cousins' && r.stat === 'SACK (passers)') && fr.some(r => r.player === 'Jessie Bates' && r.stat === 'INT') && fr.some(r => r.player === 'Jessie Bates' && r.stat === 'SACK'), fr.map(r => `${r.player}|${r.stat}`));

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
    const br = G.gradePlayerProj({ player_projections: bp }, 'mlb', { playerBoxScores: bbox });
    const bb = Object.fromEntries(br.map(r => [`${r.player}|${r.stat}`, r]));
    const near = (x, y) => Math.abs(x - y) < 1e-9;
    check('baseball: a starter\'s innings pitched is graded, both sides read in outs (6.1 → 19, Real\'s 6.2 → 20; kept in innings: 6.33 vs 6.67, range 4.2–7.1 → 4.67–7.33)', bb['Gerrit Cole|IP (pitchers)'] && near(bb['Gerrit Cole|IP (pitchers)'].projected, 19 / 3) && near(bb['Gerrit Cole|IP (pitchers)'].actual, 20 / 3) && near(bb['Gerrit Cole|IP (pitchers)'].low, 14 / 3) && near(bb['Gerrit Cole|IP (pitchers)'].high, 22 / 3), bb['Gerrit Cole|IP (pitchers)']);
    check('…a projection in plain decimals (1.5 innings) is read as innings', bb['Tanner Scott|IP (pitchers)'] && near(bb['Tanner Scott|IP (pitchers)'].projected, 1.5) && near(bb['Tanner Scott|IP (pitchers)'].actual, 1), bb['Tanner Scott|IP (pitchers)']);
    check('…a pitcher\'s hits (allowed) and strikeouts are kept apart from a batter\'s; ERA and AVG never graded', bb['Gerrit Cole|H (pitchers)']?.actual === 6 && bb['Gerrit Cole|K (pitchers)']?.actual === 8 && bb['Mookie Betts|H']?.actual === 1 && bb['Mookie Betts|K']?.actual === 1 && !br.some(r => /ERA|AVG/.test(r.stat)), Object.keys(bb));
    G.updateLearn('mlb', 'pre', { picks: [], projBox: { live: false, rows: br } }, { sport: 'mlb', bar: 60, pred: { team_picks: [], player_props: [] } });
    const Lb = G.getLearn('mlb').projErr.pre;
    check('…and the record keeps them apart: H (pitchers) 5 vs 6, H 1.2 vs 1', Lb['H (pitchers)']?.n === 1 && near(Lb['H (pitchers)'].sum, -1) && Lb.H?.n === 1 && near(Lb.H.sum, 0.2), Object.keys(Lb));

    const nbox = [pl(41, 'Igor', 'Shesterkin', 1, { 'sv/s': '31/33', ga: 2, toi: '59:12' }, { position: 'G' }), pl(42, 'Artemi', 'Panarin', 1, { g: 1, a: 1, sog: 4, toi: '19:40' }, { position: 'LW' })];
    const nr = G.gradePlayerProj({ player_projections: [{ player: 'Igor Shesterkin', stats: [{ stat: 'SV/S', value: 28 }, { stat: 'TOI', value: 60 }] }, { player: 'Artemi Panarin', stats: [{ stat: 'SOG', value: 3.5 }, { stat: 'TOI', value: 20 }] }] }, 'nhl', { playerBoxScores: nbox });
    check('hockey: a goalie\'s line is kept apart (SV/S (goalies) by its saves, TOI (goalies)), a skater\'s TOI is a skater\'s', nr.some(r => r.stat === 'SV/S (goalies)' && r.actual === 31) && nr.some(r => r.stat === 'TOI (goalies)') && nr.some(r => r.player === 'Artemi Panarin' && r.stat === 'TOI'), nr.map(r => `${r.player}|${r.stat}`));
  }
  { // 📈: a stat the script's line shows (10+ graded values) is never in the reviews' "other stats" line too
    const st = { settings: { minConf: 60, learn: true } }, R = load(['updateLearn', 'getLearn', 'learnBlock', 'recordHtml'], st);
    const sv0 = { sport: 'nba', bar: 60, pred: { team_picks: [], player_props: [] } };
    for (let i = 0; i < 12; i++) R.updateLearn('nba', 'pre', { picks: [], projBox: { live: false, rows: [{ player: 'X', stat: 'PTS', projected: 20, actual: 20, low: 15, high: 25 }] } }, sv0);
    const Lr = R.getLearn('nba'); Lr.statErr = { pts: { n: 5, sum: 10, abs: 10 }, stl: { n: 4, sum: -2, abs: 4 } }; st['learn:nba'] = Lr;
    const rh = txtOf(R.recordHtml());
    check('📈: PTS (12 of the script\'s) is on the script\'s line and not again in the reviews\' "other stats" — stl is', /Player projections before the game \(every player, from Real's final box, 12 games\): PTS \+0\.0/.test(rh) && /Projection bias, other stats \(the reviews' samples\): stl -0\.5/.test(rh) && !/Projection bias[^:]*: [^<]*\bpts\b/.test(rh), (rh.match(/Projection bias.{0,60}/) || ['(none)'])[0]);
    const lb = R.learnBlock('nba');
    check('…while the next reading is told of neither: twelve games are too few (feedback batch, Dec 28 2026)', /Correct nothing for it\./.test(lb) && !/Projection bias|Player projections|\bpts\b/i.test(lb), lb);
    Lr.statErr = { pts: { n: 5, sum: 10, abs: 10 } }; st['learn:nba'] = Lr;
    check('…with only PTS in the reviews\' sample, no reviews\' line on 📈 at all', !/Projection bias/.test(txtOf(R.recordHtml())));
    const Lk = R.getLearn('mlb'); for (let i = 0; i < 10; i++) R.updateLearn('mlb', 'pre', { picks: [], projBox: { live: false, rows: [{ player: 'Y', stat: 'K (pitchers)', projected: 6, actual: 7 }] } }, { ...sv0, sport: 'mlb' });
    const Lk2 = R.getLearn('mlb'); Lk2.statErr = { k: { n: 6, sum: -3, abs: 6 }, rbi: { n: 3, sum: 1, abs: 2 } }; st['learn:mlb'] = Lk2;
    const rh2 = txtOf(R.recordHtml());
    check('…a stat kept by role on the script\'s line ("K (pitchers)") leaves the reviews\' "k" out too', /K \(pitchers\) -1\.0/.test(rh2) && /Projection bias, other stats \(the reviews' samples\): rbi/.test(rh2) && !/Projection bias[^:]*: [^<]*\bk\b/.test(rh2), (rh2.match(/MLB.{0,40}|Projection bias.{0,40}/g) || []).join(' | '));
    void Lk;
  }
  done();
})();
