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
  check('golf: a signed score is read as it is (-14), a missed cut is left out (its line is two rounds), and the place is no count', golf.length === 1 && golf[0].actual === -14 && golf[0].projected === -12, golf);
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
  check('…meanwhile the reviews\' "Projection bias" line names every stat it has, as before', /^Projection bias \(projected minus actual; \+ means you project too high\): pts \+2\.0 avg \(miss by 4\.0, n=5\), stl -0\.5 avg/m.test(lb), (lb.match(/Projection bias[^\n]*/) || ['(none)'])[0]);
  const prow = [{ stat: 'PTS', projected: 22, actual: 20, low: 15, high: 29 }, { stat: 'PTS', projected: 18, actual: 21, low: 16, high: 19 }, { stat: 'REB', projected: 7, actual: 6, low: 4, high: 9 }];
  for (let i = 0; i < 14; i++) S.updateLearn('nba', 'pre', { picks: [], projBox: { live: false, rows: prow.map(r => ({ player: 'X', ...r })) } }, saved);
  L = S.getLearn('nba');
  check('…31 PTS values graded (3 + 2 × 14), REB 17', L.projErr.pre.PTS.n === 31 && L.projErr.pre.REB.n === 17, { PTS: L.projErr.pre.PTS.n, REB: L.projErr.pre.REB.n });
  lb = S.learnBlock('nba');
  const line = (lb.match(/Player projections before the game[^\n]*/) || [''])[0];
  check('30+ values: the next reading is told PTS\'s bias, miss and n — graded on Real\'s final box for every player — and its ranges', /^Player projections before the game, graded on Real's final box for every player \(projected minus actual, \+ = too high\): PTS -0\.5 \(miss by 2\.5, n=31\) — their low–high ranges caught \d+% \(aim for 80%\)/.test(line) && !/REB/.test(line), line);
  check('…ranges caught: the first game 5 of 6 (AST above), then 2 of 3 in each of 14 (a PTS above) → 33 of 48 = 69% → "widen them"', /ranges caught 69% \(aim for 80%\): 0% came in below the low, 31% above the high — widen them\./.test(line), line);
  check('…the reviews\' line keeps only the stats without enough of the script\'s (stl, not pts)', /^Projection bias for the other stats \(the reviews' samples; projected minus actual; \+ means you project too high\): stl -0\.5 avg/m.test(lb) && !/Projection bias[^\n]*\bpts\b/.test(lb), (lb.match(/Projection bias[^\n]*/) || ['(none)'])[0]);
  { const L3 = S.getLearn('nba'); L3.range = { n: 40, in: 20, below: 10, above: 10 }; S.store['learn:nba'] = L3; }
  check('…and the reviews\' own range line gives way to the script\'s once that is quoted', !/Your low–high stat ranges caught/.test(S.learnBlock('nba')));
  check('in-game: no line under 30 values', !/Player projections in in-game readings/.test(S.learnBlock('nba')));
  for (let i = 0; i < 30; i++) S.updateLearn('nba', 'half', { picks: [], projBox: { live: true, rows: [{ player: 'X', stat: 'PTS', projected: 20, actual: 19, low: 17, high: 23 }] } }, saved);
  const lline = (S.learnBlock('nba').match(/Player projections in in-game readings[^\n]*/) || [''])[0];
  check('…then one short line of its own (n 31: −3.5 once, +1 thirty times → +0.9 a value; every range caught)', /^Player projections in in-game readings \(full-game numbers against Real's final box, \+ = too high\): PTS \+0\.9 \(miss by 1\.1, n=31\) — ranges caught 100%\./.test(lline), lline);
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
  check('…its heading says exactly what is graded and by whom', /Every finished game is graded against Real's final numbers\. The picks, the winner and the poll picks: by the review\. Every player's projection on the Projections tab — each player who played, each column Real's final box has \(no % columns, \+\/- or rates\): by the script itself \(the review checks a sample of them too\)\./.test(rh), (rh.match(/Every finished game.{0,330}/) || [''])[0]);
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
    check('…nothing of the per-player grading is saved on the reading itself (the record holds it)', !('projBox' in (store2['pred:nba:78'].graded || {})) && !JSON.stringify(store2['pred:nba:78'].graded).includes('Herb Jones'));
  }
  done();
})();
