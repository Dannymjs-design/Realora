// 1.58 — the review of the repository: its fixes, and the ten features built after it.
//   §1 the fixes: a confidence band corrects only once its picks come from enough readings (bandOk — fifteen picks from one game used to
//      be enough), 📈 colours a market against what its picks said (never 52.4%, a sportsbook's break-even), old reviewed readings slimmed
//      (slimOld: the panel's own lines and combos let go 30 days after the review, everything the learner reads kept), Fable 5.2 in the
//      model list, the dead declarations gone, READINGS.html built from READINGS.md.
// Run: node tests/v158_unit.js   (V158_FILE=<an older copy> runs it on one)
'use strict';
const { load } = require('./_script');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const FILE = process.env.V158_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const done = () => { console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const has = x => new RegExp(`(?:function |const |let )${x}\\b`).test(SRC);
const L0 = (names, store = {}, opts = {}) => load(names, store, { file: FILE, ...opts });
const DAY = 864e5, now = Date.now();
if (!has('bandOk')) { check('1.58: bandOk exists (a band needs enough readings)', false, 'none'); done(); }

(async () => {
  // ── §1 the fixes ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  { const S = L0(['calShift', 'calibNote', 'bandOk', 'bandReads', 'fadeTable', 'CAL_MIN', 'CAL_READS']);
    const x = c => ({ conf: c, it: null, isAlt: false, script: false, base: 'total' });
    // fifteen picks of one reading in a band: no correction (one game taken many ways)
    const L1 = { calib: {}, calibBy: {}, calibKind: {} }, seen = new Set();
    for (let i = 0; i < 20; i++) S.calibNote(L1, x(72), i < 6, 'pre', seen);
    check('20 picks of ONE reading in the 70-74 band: counted, but the band does not correct yet', L1.calib['70-74'].n === 20 && L1.calib['70-74'].g === 1 && !S.bandOk(L1.calib['70-74']) && S.calShift(L1.calib, 72) === 0, L1.calib['70-74']);
    // the same picks from eight readings: it corrects
    const L2 = { calib: {}, calibBy: {}, calibKind: {} };
    for (let r = 0; r < 8; r++) { const sn = new Set(); for (let i = 0; i < 3; i++) S.calibNote(L2, x(72), (r * 3 + i) % 3 === 0, 'pre', sn); }
    const d2 = S.calShift(L2.calib, 72);
    check('24 picks from 8 readings: the band corrects (downward: they said 72 and hit a third)', L2.calib['70-74'].g === 8 && S.bandOk(L2.calib['70-74']) && d2 < -5, { g: L2.calib['70-74'].g, d2 });
    check('…and the market\'s own table and the kind\'s count the readings too', L2.calibBy.total['70-74'].g === 8 && L2.calibKind.pre['70-74'].g === 8, L2.calibBy);
    // a band from before 1.58 (no g): read as a reading per 2.5 picks — every band that corrected before still does
    const old = { '70-74': { n: 15, hit: 6, sum: 15 * 72 } };
    check('a band saved before 1.58 with 15 picks still corrects', S.bandOk(old['70-74']) && S.bandReads(old['70-74']) === 6 && S.calShift(old, 72) < 0, S.calShift(old, 72));
    const Lo = { calib: JSON.parse(JSON.stringify(old)), calibBy: {}, calibKind: {} }; S.calibNote(Lo, x(72), true, 'pre', new Set());
    check('…and its first new reading starts from that estimate', Math.abs(Lo.calib['70-74'].g - 7) < 1e-9 && Lo.calib['70-74'].n === 16, Lo.calib['70-74']);
    const f = { a: { n: 10, hit: 5, sum: 700, g: 4 } }; S.fadeTable(f, 0.5);
    check('the readings fade with the picks', f.a.g === 2 && f.a.n === 5, f);
  }
  { const S = L0(['recTone', 'recSaid']);
    check('📈: a market that said 70% and came in 69% is green; one that said 70% and came in 60% is not', S.recTone({ w: 69, l: 31, s: 7000, sn: 100, sw: 69 }) === 'over' && S.recTone({ w: 60, l: 40, s: 7000, sn: 100, sw: 60 }) === 'under');
    check('…a record from before 1.58 (no confidences kept): green when it won more than it lost', S.recTone({ w: 11, l: 10 }) === 'over' && S.recTone({ w: 10, l: 11 }) === 'under' && S.recSaid({ w: 1, l: 1 }) === null);
    check('no 52.4 left in the script', !/52\.4(?!, ncaaw: 49\.5)/.test(SRC) /* (1.93.0: a league's usual of one of its stats, no percentage) */);
  }
  { // old reviewed readings slimmed
    const gen = { team: Array.from({ length: 30 }, (_, i) => ({ market: 'Total', pick: 'Over ' + i, confidence: 60 })), props: Array.from({ length: 200 }, (_, i) => ({ player: 'P' + i, market: 'Points', line: '10.5', pick: 'over', confidence: 61, reason: 'From the projection' })) };
    const rd = (o = {}) => ({ at: now - 50 * DAY, ver: '1.50.0', kind: 'pre', sport: 'nba', pred: { team_picks: [{ market: 'Total', pick: 'Over 210.5', confidence: 70 }], player_props: [], player_projections: [{ player: 'A', stats: [] }] },
      gen: JSON.parse(JSON.stringify(gen)), sgp: { v: 1, list: [{ id: 'x' }], leg: { T1: { c: 70 } } }, graded: { at: now - 40 * DAY, picks: [{ ref: 'T1', result: 'win' }], learned: 1, learn: { sv: 1, gn: { rows: [] } }, gen: { w: 3, l: 1 } }, ...o });
    const store = { 'pred:nba:1': rd(), 'pred:nba:2': rd({ graded: { at: now - 5 * DAY, picks: [], learned: 1, learn: { sv: 1 } } }), 'pred:nba:3': rd({ graded: undefined }), 'pred:nba:4': rd({ graded: { at: now - 40 * DAY, picks: [] } }),
      'pred:nba:5': rd({ graded: { at: now - 40 * DAY, void: true } }) };
    const S = L0(['slimOld', 'learnWalkStep', 'storeHtml', 'sgpHtml', 'settings'], store);
    const before = JSON.stringify(store['pred:nba:1']).length;
    while (S.learnWalkStep()) { /* the day's walk */ }
    const a = store['pred:nba:1'];
    check('a reading reviewed 40 days ago lets go of its own lines and combos', !a.gen && !a.sgp && a.slim && a.slim.gen === 230 && JSON.stringify(a).length < before / 5, { slim: a.slim, len: JSON.stringify(a).length, before });
    check('…and keeps its picks, projections and the review with the learner\'s inputs', a.pred.team_picks.length === 1 && a.pred.player_projections.length === 1 && a.graded.learn.sv === 1 && a.graded.gen.w === 3 && a.graded.picks.length === 1);
    check('a reading reviewed 5 days ago is left whole', !!store['pred:nba:2'].gen && !store['pred:nba:2'].slim);
    check('a reading not reviewed yet is left whole', !!store['pred:nba:3'].gen && !!store['pred:nba:3'].sgp);
    check('a review the learner has no inputs for is left whole', !!store['pred:nba:4'].gen);
    check('a game not played is slimmed too', !store['pred:nba:5'].gen && !!store['pred:nba:5'].slim);
    check('the tally (numbers only)', store.slimStat && store.slimStat.n === 2 && store.slimStat.bytes > 1000 && Object.keys(store.slimStat).sort().join() === 'at,bytes,n', store.slimStat);
    check('the Combos tab of a slimmed reading says so', /let go a month after its review/.test(strip(S.sgpHtml(a))), strip(S.sgpHtml(a)));
    // ⚙ off: nothing touched
    const st2 = { settings: { slim: false }, 'pred:nba:1': rd() };
    const S2 = L0(['learnWalkStep'], st2); while (S2.learnWalkStep()) { /* */ }
    check('⚙ "Slim old readings" off: nothing is touched', !!st2['pred:nba:1'].gen && !st2['pred:nba:1'].slim && !st2.slimStat);
  }
  { const S = L0(['MODELS', 'DEEP_COST', 'effortFor']);
    const f = S.MODELS['claude-fable-5-2'];
    check('Fable 5.2 is in the model list at its own prices, its deep readings counted at twice Opus 5.5\'s', !!f && f.inUsd === 8 && f.outUsd === 40 && f.crUsd === 0.2 && S.DEEP_COST.fable === 2 * S.DEEP_COST.opus, f);
    check('…a deep reading asks it for high effort (never xhigh), Sonnet as before', S.effortFor('claude-fable-5-2', 'xhigh') === 'high' && S.effortFor('claude-sonnet-5-5', 'xhigh') === 'xhigh');
  }
  check('the dead declarations are gone', !['fmtOdds', 'Z75', 'esc0', 'bgCanFinish', 'GEN_SHOW'].some(x => new RegExp(`\\b${x}\\b`).test(SRC)), ['fmtOdds', 'Z75', 'esc0', 'bgCanFinish', 'GEN_SHOW'].filter(x => new RegExp(`\\b${x}\\b`).test(SRC)));
  if (!process.env.V158_FILE) { let out = ''; try { out = execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'readings_html.js'), '--check'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { out = String(e.stderr || e.message); }
    check('READINGS.html is what tools/readings_html.js builds from READINGS.md', /up to date/.test(out), out.trim()); }
  // ── §2 the live-chance check ──────────────────────────────────────────────────────────────────────────────────────────────
  { const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
    const T = (market, pick, confidence, team = 'game', counts = 'score', more = {}) => ({ market, pick, confidence, team, counts, reason: 'r', against: 'a', ...more });
    const rec = { at: now - 40 * 60000, ver: 'test', kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names, frac: 1, fracRaw: 1, bar: 60, live: null,
      pred: { winner: { team: 'ATA', win_probability: 52 }, projected_points: { away: 1.5, home: 1.0 },
        team_picks: [T('Total Goals', 'Under 3.5', 80, 'game', 'score', { alt_pick: 'Under 4.5', alt_confidence: 90 }), T('LEC Team Total', 'Under 1.5', 78, 'LEC'), T('Asian Handicap', 'LEC +1.5', 72, 'LEC')], player_props: [], player_projections: [] },
      gen: { team: [{ gen: 1, market: 'ATA Team Total', team: 'ATA', counts: 'score', pick: 'ATA Over 1.5', projection: 1.5, confidence: 64, reason: 'r', against: 'a' }], props: [] } };
    const store = { settings: { minConf: 60 }, 'pred:soccer:1': rec };
    const realNow = Date.now; let off = 0; Date.now = () => realNow() + off;
    try {
      const S = L0(['lcTick', 'lcResolve', 'lcAdj', 'lcElapsed', 'lcFeat', 'l2Html', 'l2Shift', 'getLearn', 'cur', 'view', 'LC_GAMES'], store);
      const g = (period, min, a = 1, h = 0) => ({ id: 1, sport: 'soccer', status: 'inprogress', period, timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, periodName: period === 1 ? 'H1' : 'H2', awayTeamId: 1, homeTeamId: 2 });
      const mine = S.cur.preds = { pre: store['pred:soccer:1'], live: null, half: null, live2: null };
      Object.assign(S.cur, { data: mine.pre, sport: 'soccer', phase: 'done', key: 'soccer:1', liveBox: [] });
      const at = game => { S.cur.game = game; off += 21000; S.lcTick(); };
      check('the share of the game played: 25\' of a soccer match is a quarter in, 46\' the half; none after the final or for tennis', Math.abs(S.lcElapsed(g(1, 25), 'soccer') - 25 / 90) < 0.02 && S.lcFeat(S.lcElapsed(g(2, 46), 'soccer')) === 'live:half' && S.lcElapsed({ ...g(2, 90), status: 'final' }, 'soccer') === null && S.lcElapsed(g(1, 25), 'tennis') === null, S.lcElapsed(g(1, 25), 'soccer'));
      at(g(1, 10));
      check('10\' in: nothing kept yet', !store['livec:soccer:1']);
      at(g(1, 25));
      const q1 = store['livec:soccer:1'] && store['livec:soccer:1'].c['live:q1'];
      check('25\' in: each open line\'s chance now is kept with its reading and ref — one a question, Claude\'s and the panel\'s own', Array.isArray(q1) && q1.length >= 3 && q1.every(x => x.length === 3 && +x[0] === +rec.at && /^(g?T)\d+A?$/.test(x[1]) && x[2] >= 1 && x[2] <= 99) && q1.some(x => /^gT/.test(x[1])) && new Set(q1.map(x => x[1].replace(/A$/, ''))).size === q1.length, q1);
      const copy = JSON.stringify(q1); at(g(1, 28, 2, 0));
      check('…once a checkpoint: a later look in the same stretch changes nothing', JSON.stringify(store['livec:soccer:1'].c['live:q1']) === copy);
      at(g(2, 47, 2, 0));
      check('47\' in: the half\'s chances kept too, priced at the score then', Array.isArray(store['livec:soccer:1'].c['live:half']) && JSON.stringify(store['livec:soccer:1'].c['live:half']) !== copy, store['livec:soccer:1'].c);
      at(g(2, 82, 2, 1));
      check('a checkpoint the panel wasn\'t there for (82\': past the three-quarter stretch) is skipped', !store['livec:soccer:1'].c['live:q3']);
      check('only numbers and refs are kept — nothing of the picks\' words', !/Under|Total|ATA|LEC/.test(JSON.stringify(store['livec:soccer:1'])), JSON.stringify(store['livec:soccer:1']).slice(0, 200));
      // the game ends: a provisional settlement waits, a firm one files
      const refs = [...new Set(q1.map(x => x[1]))];
      store['pred:soccer:1'] = { ...store['pred:soccer:1'], settled: { firm: false, picks: refs.filter(r => !/^g/.test(r)).map(r => ({ ref: r, done: 'won' })), lines: Object.fromEntries(refs.filter(r => /^g/.test(r)).map(r => [r, 'lost'])) } };
      check('settled only provisionally: nothing filed yet', S.lcResolve('soccer', 1) === false && !!store['livec:soccer:1'] && !store['learn2:soccer']);
      store['pred:soccer:1'].settled.firm = true;
      const nKept = store['livec:soccer:1'].c['live:q1'].length + store['livec:soccer:1'].c['live:half'].filter(x => refs.includes(x[1])).length;
      S.lcResolve('soccer', 1);
      const F = (store['learn2:soccer'] || {}).f || {};
      check('settled for good: each kept chance is filed against how its line ended, the checkpoint\'s game counted once, the store let go', F['live:q1'] && F['live:q1'].n === q1.length && F['live:q1'].g === 1 && F['live:q1'].w === q1.filter(x => !/^g/.test(x[1])).length && F['live:half'] && F['live:half'].g === 1 && !store['livec:soccer:1'], { F, nKept });
      const n1 = F['live:q1'].n; store['livec:soccer:1'] = { at: Date.now(), c: { 'live:q1': q1 } }; S.lcResolve('soccer', 1);
      check('…never twice for a game', store['learn2:soccer'].f['live:q1'].n === n1, store['learn2:soccer'].f['live:q1']);
      check('📈 lists it and says from how many games it moves a number (R-066: 20 of like lines, 5 before)', /Live chances — a quarter of the game in: \d+ settled/.test(strip(S.l2Html('soccer', S.getLearn('soccer')))) && /from 1 game, moves a number from 20 games of like lines/.test(strip(S.l2Html('soccer', S.getLearn('soccer')))), strip(S.l2Html('soccer', S.getLearn('soccer'))));
      // the correction (R-066): a band that ran 20 points high over 60 games comes down by 6, the most it moves; over 5 games it doesn't (−12 before)
      const mk = gms => ({ v: 1, f: { 'live:half': { n: 40, s: 3200, w: 24, g: gms, b: { 8: { n: 40, s: 3200, w: 24, g: gms } } } }, chat: { n: 0, bp: 0, bn: 0 } });
      const A = L0(['lcAdj'], { 'learn2:soccer': mk(60) }), B = L0(['lcAdj'], { 'learn2:soccer': mk(5) });
      check('a live 80% at the half that has come in 60% over 60 games shows 74%; over 5 games still 80%; no record: as the tracker says', A.lcAdj(80, 'soccer', g(2, 47)) === 74 && B.lcAdj(80, 'soccer', g(2, 47)) === 80 && S.lcAdj(55, 'nba', { status: 'inprogress', period: 2, timeRemainingMinutes: 6, timeRemainingSeconds: 0 }) === 55, [A.lcAdj(80, 'soccer', g(2, 47)), B.lcAdj(80, 'soccer', g(2, 47))]);
      check('…and only where that point of the game has a record of its own (the first quarter\'s chances are left alone)', A.lcAdj(80, 'soccer', g(1, 25)) === 80);
    } finally { Date.now = realNow; }
    check('results coming in file the game\'s live chances (gradeNews → lcResolve)', /function gradeNews[\s\S]{0,400}lcResolve\(sport, id, P\)/.test(SRC));
  }
  // ── §3 the late-news check ────────────────────────────────────────────────────────────────────────────────────────────────
  // (1.70.0: every timer of the script's is run within 3 ms here but Real's give-up — READ_LIMIT, 25 s —, kept at its own time as
  //  v158_review_unit keeps it: at 3 ms it raced the stand-in Real's 1 ms answer and won about once in a hundred runs on a busy machine —
  //  the unit tests side by side —, the players list "given up after 25 s" and the late news never saved. None here is meant to give up.)
  { const RL = L0(['READ_LIMIT']).READ_LIMIT, sleep = ms => new Promise(r => setTimeout(r, ms));
    const quick = (fn, ms) => { if (ms === RL) { const t = setTimeout(fn, ms); if (t.unref) t.unref(); return t; } return setTimeout(fn, Math.min(+ms || 0, 3)); };
    const start = now + 50 * 60000; // the game starts in 50 minutes
    const game = { id: 7, sport: 'nba', status: 'Scheduled', dateTime: new Date(start).toISOString(), awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS', name: 'Celtics' }, homeTeam: { key: 'DAL', name: 'Mavericks' }, awayTeamScore: 0, homeTeamScore: 0, period: 0 };
    const P = (id, teamId, first, last, injuryStatus = '') => ({ id, teamId, firstName: first, lastName: last, name: `${first} ${last}`, injuryStatus, position: 'G' });
    const list0 = [P(11, 1, 'Jay', 'Ess', ''), P(12, 1, 'Dee', 'White', 'Questionable'), P(13, 1, 'Al', 'Bench', 'Out'), P(21, 2, 'Luke', 'Dee', ''), P(22, 2, 'Kai', 'Eye', 'Out'), P(23, 2, 'Deep', 'Sub', ''), P(99, 5, 'Other', 'Team', 'Out')];
    const S0 = L0(['lnSnap', 'lnDiff', 'lnKind', 'lnHard']);
    const n0 = S0.lnSnap({ game, players: { players: list0 } }, 'nba');
    check('what a pre-game reading keeps: the listed statuses of the two sides\' players — names, side keys and Real\'s words; nobody healthy, nobody of another team', n0 && n0.n === 7 && Object.keys(n0.st).sort().join() === '12,13,22' && JSON.stringify(n0.st[12]) === '["Dee White","BOS","Questionable"]', n0);
    check('…none for a one-on-one sport', S0.lnSnap({ game, players: { players: list0 } }, 'tennis') === null);
    check('Real\'s status words: out / doubtful / suspended are out, questionable and game-time are in doubt, nothing is nothing', ['Out', 'Doubtful', 'Out for season', 'Suspended', 'Injured Reserve'].every(x => S0.lnKind(x) === 'out') && ['Questionable', 'Game Time Decision', 'Day-To-Day', 'Probable'].every(x => S0.lnKind(x) === 'q') && S0.lnKind('') === '' && S0.lnKind('Active') === '' && S0.lnKind('Without') === 'other', ['Out', 'Doubtful', 'Questionable', 'Without'].map(S0.lnKind));
    const prop = (player, market, pick = 'over', line = 20.5, confidence = 70) => ({ player, market, pick, line, confidence, reason: 'r', against: 'a' });
    const rec = { at: now - 30 * 60000, ver: 'test', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names: { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] }, frac: 1, fracRaw: 1, bar: 60, live: null, start: game.dateTime, news0: { ...n0, at: now - 30 * 60000 },
      pred: { winner: { team: 'BOS', win_probability: 58 }, projected_points: { away: 112, home: 108 }, team_picks: [],
        player_props: [prop('Jay Ess', 'Points'), prop('Jay Ess', 'Assists', 'over', 5.5), prop('Luke Dee', 'Points', 'under', 30.5), prop('Kai Eye', 'Rebounds', 'over', 4.5)],
        player_projections: [{ player: 'Jay Ess', team: 'BOS', stats: [{ stat: 'MIN', value: '34' }] }, { player: 'Dee White', team: 'BOS', stats: [{ stat: 'MIN', value: '30' }] }, { player: 'Luke Dee', team: 'DAL', stats: [{ stat: 'MIN', value: '36' }] }] } };
    const list1 = [P(11, 1, 'Jay', 'Ess', 'Out'), P(12, 1, 'Dee', 'White', 'Doubtful'), P(13, 1, 'Al', 'Bench', ''), P(21, 2, 'Luke', 'Dee', 'Questionable'), P(22, 2, 'Kai', 'Eye', ''), P(23, 2, 'Deep', 'Sub', 'Out'), P(99, 5, 'Other', 'Team', '')];
    const n1 = S0.lnSnap({ game, players: { players: list1 } }, 'nba'), d1 = S0.lnDiff(rec.news0, n1, rec);
    const by = Object.fromEntries(d1.map(x => [x.name, x]));
    check('what changed, for the players the reading counted on: ruled out (with how many of its lines are his), questionable → doubtful, newly questionable, back from out', by['Jay Ess'] && by['Jay Ess'].kind === 'out' && by['Jay Ess'].lines === 2 && by['Dee White'] && by['Dee White'].kind === 'out' && by['Dee White'].was === 'Questionable' && by['Luke Dee'] && by['Luke Dee'].kind === 'q' && by['Kai Eye'] && by['Kai Eye'].kind === 'back' && by['Al Bench'] && by['Al Bench'].kind === 'back', d1);
    check('…never a player the reading neither projected nor picked (a deep reserve ruled out is no news for it), and the ones ruled out come first', !by['Deep Sub'] && !by['Other Team'] && d1[0].kind === 'out' && d1[0].name === 'Jay Ess' && S0.lnHard(d1), d1.map(x => x.name));
    check('nothing changed: nothing said', S0.lnDiff(rec.news0, S0.lnSnap({ game, players: { players: list0 } }, 'nba'), rec).length === 0);
    check('an empty list from Real is no answer — never "everyone is back"', S0.lnDiff(rec.news0, S0.lnSnap({ game, players: { players: [] } }, 'nba'), rec).length === 0);
    // soccer: an eleven posted since the reading
    { const sg = { ...game, sport: 'soccer', awayTeam: { key: 'ATA', name: 'Atalanta' }, homeTeam: { key: 'LEC', name: 'Lecce' } };
      const xi = (tid, names) => ({ teamId: tid, lineup: Object.fromEntries(names.map((nm, i) => [i + 1, { id: 100 * tid + i, firstName: nm.split(' ')[0], lastName: nm.split(' ').slice(1).join(' '), name: nm }])) });
      const eleven = ['Marco Uno', 'Luca Due', 'Paolo Tre', 'Gio Quattro', 'Ale Cinque', 'Teo Sei', 'Nico Sette', 'Rico Otto', 'Dino Nove', 'Elio Dieci', 'Ugo Undici'];
      const s0 = S0.lnSnap({ game: sg, players: { players: [P(1, 1, 'Ademola', 'Star')] }, stats: { gameBoxScore: { teamBoxScores: [] } } }, 'soccer');
      const s1 = S0.lnSnap({ game: sg, players: { players: [P(1, 1, 'Ademola', 'Star')] }, stats: { gameBoxScore: { teamBoxScores: [xi(1, eleven), xi(2, eleven.slice(0, 6))] } } }, 'soccer');
      const srec = { kind: 'pre', pred: { player_props: [{ player: 'Ademola Star', market: 'Shots', pick: 'over', line: 2.5, confidence: 70 }], player_projections: [{ player: 'Ademola Star', team: 'ATA', stats: [{ stat: 'MIN', value: '85' }] }, { player: 'Marco Uno', team: 'Atalanta', stats: [{ stat: 'MIN', value: '90' }] }, { player: 'Late Sub', team: 'ATA', stats: [{ stat: 'MIN', value: '20' }] }, { player: 'Home Man', team: 'LEC', stats: [{ stat: 'MIN', value: '90' }] }] } };
      const sd = S0.lnDiff(s0, s1, srec);
      check('soccer: an eleven posted since the reading — the player it counted on who isn\'t in it; never a projected substitute, never a side whose eleven isn\'t posted in full', Object.keys(s1.xi).join() === 'ATA' && sd.length === 1 && sd[0].kind === 'bench' && sd[0].name === 'Ademola Star' && sd[0].lines === 1, { xi: Object.keys(s1.xi), sd });
      check('…an eleven the reading already saw is no news', S0.lnDiff(s1, s1, srec).length === 0);
    }
    // the check itself: when, how often, what it asks Real for, what it shows — and the one automatic reading
    const realNow = Date.now; let off = 0; Date.now = () => realNow() + off;
    try {
      const reads = [], methods = new Set(); let claude = 0, serve = list0;
      const f = async (url, init = {}) => { const p = new URL(url).pathname; reads.push(p); methods.add(init.method || 'GET'); await sleep(1); return { status: 200, ok: true, headers: { get: () => null }, json: async () => (/\/games\/7\/sport\/nba\/players$/.test(p) ? { players: serve } : {}) }; };
      const doc = { hidden: false, title: '' }, store = { settings: { minConf: 60, open: true, apiKey: 'sk-ant-test', newsAuto: false }, 'pred:nba:7': rec };
      const S = L0(['lnTick', 'lnNote', 'lnMark', 'cur', 'view', 'settings', 'wrappedFetch', 'LN_GAP', 'LN_LEAD'], store, { fetch: f, doc, setTimeout: quick, claude: () => { claude++; return {}; }, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); reads.length = 0;
      Object.assign(S.cur, { key: 'nba:7', sport: 'nba', game, phase: 'done', preds: { pre: JSON.parse(JSON.stringify(rec)), live: null, half: null, live2: null } }); S.cur.data = S.cur.preds.pre;
      const far = { ...game, dateTime: new Date(now + 3 * 3600000).toISOString() };
      S.cur.game = far; await S.lnTick();
      check('three hours before the start: Real isn\'t asked', reads.length === 0, reads);
      S.cur.game = game; doc.hidden = true; await S.lnTick(); doc.hidden = false; S.settings.lateNews = false; store.settings = { ...store.settings, lateNews: false }; await S.lnTick(); S.settings.lateNews = true; store.settings = { ...store.settings, lateNews: true };
      check('50 minutes before it, but the tab behind another or ⚙ "Late news" off: not asked either', reads.length === 0, reads);
      await S.lnTick();
      check('in front, 50 minutes before the start, the reading 30 minutes old: one GET — Real\'s players list of that game', reads.join() === '/games/7/sport/nba/players' && [...methods].join() === 'GET' && claude === 0, reads);
      check('…nothing changed: looked at, nothing to say', store['pred:nba:7'].news && store['pred:nba:7'].news.items.length === 0 && S.lnNote(S.cur.preds.pre) === '', store['pred:nba:7'].news);
      reads.length = 0; await S.lnTick(); off += 5 * 60000; await S.lnTick();
      check('…not again inside 10 minutes', reads.length === 0, reads);
      serve = list1; off += 6 * 60000; await S.lnTick();
      const nw = store['pred:nba:7'].news, note = strip(S.lnNote(S.cur.preds.pre));
      check('10 minutes on, a starter ruled out: asked once more, and the reading says what it was read before', reads.length === 1 && nw.items.length >= 4 && /Late news since this reading/.test(note) && /Jay Ess \(BOS\) is now Out · 2 of this reading's lines are his/.test(note) && /Dee White \(BOS\) is now Doubtful \(was Questionable\)/.test(note) && /Kai Eye \(DAL\) is no longer listed as out \(was Out\)/.test(note) && /Read again/.test(note) && !odd(note), note);
      check('…with Read again (the panel\'s own full reading), and each of his cards marked', /data-act="refresh"/.test(S.lnNote(S.cur.preds.pre)) && /late news: Out/.test(strip(S.lnMark({ player: 'Jay Ess' }, S.cur.preds.pre))) && /late news: no longer listed out/.test(strip(S.lnMark({ player: 'Kai Eye' }, S.cur.preds.pre))) && S.lnMark({ player: 'Luke Dee' }, S.cur.preds.pre) === '' && S.lnMark({ player: 'Nobody Else' }, S.cur.preds.pre) === '');
      check('…no Claude call for the check, and with "read again by itself" off none after it', claude === 0);
      check('only names, side keys and Real\'s status words are kept — nothing of Real\'s sign-in', !/token|dummy|real-/.test(JSON.stringify(store['pred:nba:7'].news)) && !/token|dummy/.test(JSON.stringify(store['pred:nba:7'].news0)));
      // once started or graded the notice goes
      check('a reading already reviewed, or an in-game one, shows no late-news notice', S.lnNote({ ...S.cur.preds.pre, graded: { at: 1 } }) === '' && S.lnNote({ ...S.cur.preds.pre, kind: 'live', live: { period: 2 } }) === '');
      reads.length = 0; off += 11 * 60000; S.cur.game = { ...game, status: 'inprogress', period: 1, timeRemainingMinutes: 10, timeRemainingSeconds: 0 }; await S.lnTick();
      check('once the game is on, Real isn\'t asked any more', reads.length === 0, reads);
    } finally { Date.now = realNow; }
    check('the check has its own interval — 18 s, half a minute before 1.66\'s 40% cut (the chat\'s and the results notice\'s its own, cut the same way), and a pre-game reading keeps what it saw', /setInterval\(\(\) => \{ lnTick\(\); mbTick\(\); \}, 18000 \+ 11\);/.test(SRC) && /setInterval\(\(\) => \{ chatPoll\(\); \}, 9000\);/.test(SRC) && /setInterval\(newsTick, 2400\);/.test(SRC) && /out\.news0 = n0/.test(SRC));
    check('⚙ has both switches, on by default and kept by an older tab', /data-set="lateNews"/.test(SRC) && /data-set="newsAuto"/.test(SRC) && /lateNews: true, newsAuto: true/.test(SRC) && /'lateNews', 'newsAuto'[,\]]/.test(SRC));
  }
  // ── §4 the scorecard over time ─────────────────────────────────────────────────────────────────────────────────────────────
  { const mon = new Date(2026, 10, 30, 12), sun = new Date(2026, 11, 6, 23, 30), nextMon = new Date(2026, 11, 7, 0, 30);
    const S0 = L0(['scWeek', 'scVer', 'scRow', 'scWorse', 'scEmpty']);
    check('a week is Monday to Sunday by the game\'s start: Sunday night still last week, half past midnight the next', S0.scWeek(mon) === '2026-11-30' && S0.scWeek(sun) === '2026-11-30' && S0.scWeek(nextMon) === '2026-12-07', [S0.scWeek(mon), S0.scWeek(sun), S0.scWeek(nextMon)]);
    check('a version is its first two numbers (1.57.2 and 1.57.0 are one version)', S0.scVer('1.57.2') === '1.57' && S0.scVer('1.57.0') === '1.57' && S0.scVer('test') === '' && S0.scVer(undefined) === '');
    // a saved, reviewed reading
    const R = (sport, id, slot, ver, start, wins, losses, more = {}) => [`pred:${sport}:${id}${slot}`, { at: +start - 3600000, ver, kind: slot ? 'live' : 'pre', sport, start: new Date(+start).toISOString(), live: slot ? { period: 2 } : null, pred: { team_picks: [], player_props: [] },
      graded: { at: +start + 4 * 3600000, picks: [{ ref: 'W', type: 'winner', result: more.winner || 'win', confidence: 60 }], shown: { bar: 60, wins, losses, ...(more.said ? { said: more.said * (wins + losses), sn: wins + losses } : {}) }, learn: { kind: 'pre' }, learned: 1, ...(more.void ? { void: 1 } : {}) } }];
    const row = S0.scRow(...R('nba', 1, '', '1.57.3', mon, 4, 1, { said: 72 }));
    check('a reviewed reading\'s line: its sport, week, version, what the panel showed of it and what those picks said, its winner call', row.sp === 'nba' && row.w === '2026-11-30' && row.v === '1.57' && row.sw === 4 && row.sl === 1 && row.sn === 5 && Math.abs(row.ss - 360) < 1e-6 && row.ww === 1 && row.wl === 0, row);
    check('…an in-game reading counts its picks but never a winner call; a review set aside counts nothing', (r => r.ww + r.wl === 0 && r.sw === 2)(S0.scRow(...R('nba', 1, ':live', '1.57.3', mon, 2, 0))) && S0.scRow(...R('nba', 2, '', '1.57', mon, 2, 0, { void: 1 })) === null && S0.scRow('pred:nba:3', { at: 1, ver: '1.57' }) === null);
    // the daily walk rebuilds it whole
    const W = d => new Date(2026, 9, 5 + 7 * d, 19); // eight Mondays from Oct 5
    const store = { settings: { minConf: 60, learn: true, slim: false } };
    let id = 100;
    for (let w = 0; w < 8; w++) for (let i = 0; i < 6; i++) { const late = w >= 6, [k, v] = R('nba', ++id, '', late ? '1.58.0' : w >= 3 ? '1.57.1' : '1.56.0', +W(w) + i * 3600000, late ? 2 : 4, late ? 3 : 1, { said: 74, winner: i % 3 ? 'win' : 'loss' }); store[k] = v; }
    { const [k, v] = R('nhl', 900, '', '1.57.0', W(4), 3, 1); store[k] = v; }
    const S = L0(['learnWalkStep', 'scGet', 'scHtml', 'scWarn', 'scNote', 'scDiag', 'diagReport', 'SC_MIN'], store);
    let guard = 0; while (S.learnWalkStep(20) && guard++ < 50);
    const C = store.scard;
    check('after the walk the scorecard is there: eight weeks and three versions of basketball, hockey apart', C && Object.keys(C.w).length === 8 && Object.keys(C.v).sort().join() === '1.56,1.57,1.58' && C.w['2026-10-05'].nba.n === 6 && C.w['2026-10-05'].nba.sw === 24 && C.w['2026-10-05'].nba.sl === 6 && C.v['1.57'].nhl.n === 1 && C.v['1.57'].nba.n === 18 && C.v['1.58'].nba.sw === 24 && C.v['1.58'].nba.sl === 36, C && C.v);
    check('…winner calls counted (4 right of 6 each week)', C.w['2026-10-05'].nba.ww === 4 && C.w['2026-10-05'].nba.wl === 2, C.w['2026-10-05'].nba);
    const copy = JSON.stringify({ w: C.w, v: C.v });
    S.scNote('pred:nba:101', store['pred:nba:101']);
    check('a review landing is on it at once', store.scard.w['2026-10-05'].nba.n === 7 && store.scard.add['pred:nba:101'] === 1);
    S.scNote('pred:nba:101', store['pred:nba:101']);
    check('…once', store.scard.w['2026-10-05'].nba.n === 7);
    // a new day's walk: rebuilt from the readings — the added one neither lost nor doubled
    const S2 = L0(['learnWalkStep'], store); guard = 0; while (S2.learnWalkStep(20) && guard++ < 50);
    check('the next walk rebuilds it from the saved readings: the same numbers, nothing doubled', JSON.stringify({ w: store.scard.w, v: store.scard.v }) === copy && Object.keys(store.scard.add).length === 0, store.scard.w['2026-10-05']);
    // a review saved after the walk passed its key is carried over
    { const [k, v] = R('nba', 990, '', '1.58.0', W(7), 1, 4, { said: 70 }); store[k] = v; S.scNote(k, v);
      const S3 = L0(['scDone', 'scGet'], store); const before = store.scard.v['1.58'].nba.n; S3.scDone({ w: {}, v: {} }, new Set());
      check('a review saved while the walk was under way is not lost when the walk writes', store.scard.v['1.58'].nba.n === 1 && before === 13 && store.scard.v['1.58'].nba.sl === 4, store.scard.v);
      delete store[k]; const S4 = L0(['learnWalkStep'], store); guard = 0; while (S4.learnWalkStep(20) && guard++ < 50); }
    // what 📈 says
    const html = S.scHtml('nba'), txt = strip(html);
    check('📈 lists the weeks (newest first) and the versions, each with its reads, its record, its hit rate against what the picks said', /Over time/.test(txt) && /week of Nov 23 6 reads 12-18 40% said 74 winner 4-2/.test(txt) && /week of Oct 5 6 reads 24-6 80% said 74/.test(txt) && txt.indexOf('week of Nov 23') < txt.indexOf('week of Nov 16') && /version 1\.58 12 reads 24-36 40% said 74/.test(txt) && /version 1\.56 18 reads 72-18 80%/.test(txt) && !odd(txt), txt);
    check('…a week that hit well under what its picks said is marked, one that held is not', /<td class="under"[^>]*><span class="rate"><i style="width:40%">/.test(html) && /<td class="over"[^>]*><span class="rate"><i style="width:80%">/.test(html));
    // (the warning for the last two weeks needs them within 21 days of today: the clock is held at the fixtures' own week, so the check
    //  does not go stale as the calendar moves past them)
    const realNow = Date.now; Date.now = () => +new Date(2026, 10, 30, 12);
    let warn; try { warn = S.scWarn('nba'); } finally { Date.now = realNow; }
    check('it says so when the newest version reads clearly worse than the ones before, and the last two weeks than the weeks before', warn.length === 2 && /Since version 1\.58 the picks shown have hit 40% \(60 in 12 readings\) against 80% before it \(180 in 36\)/.test(warn[0]) && /The last two weeks' picks shown have hit 40% \(60 in 12 readings\) against 80% in the weeks before \(180 in 36\)/.test(warn[1]) && /class="warn"/.test(html), warn);
    check('…in the 🔧 report too', /SCORECARD — a version or the last two weeks reading worse than before: nba: Since version 1\.58/.test(S.diagReport()), S.scDiag());
    check('a sport with one week and one version: nothing listed, nothing warned', S.scHtml('nhl') === '' && S.scWarn('nhl').length === 0);
    const e = () => S0.scEmpty(), mk = (sw, sl, n = Math.ceil((sw + sl) / 4)) => ({ ...e(), sw, sl, n });
    check('a drop is only called on enough picks and beyond chance: 12-8 after 140-60 is not one, 9-11 after 140-60 is; 7 points lower on thousands is not (under 8 points)', S0.scWorse(mk(12, 8), mk(140, 60)) === null && !!S0.scWorse(mk(9, 11), mk(140, 60)) && S0.scWorse(mk(630, 370), mk(700, 300)) === null && S0.scWorse(mk(5, 10), mk(140, 60)) === null, [S0.scWorse(mk(12, 8), mk(140, 60)), S0.scWorse(mk(9, 11), mk(140, 60))]);
    check('the scorecard is numbers only — no pick, no player, no game', !/[A-Za-z]{4,}/.test(JSON.stringify(store.scard).replace(/"pred:[a-z]+:\d+"/g, '').replace(/"(nba|nhl|add)"/g, '')), JSON.stringify(store.scard).slice(0, 200));
  }
  // ── §5 the evidence meter ─────────────────────────────────────────────────────────────────────────────────────────────────
  { const store = { settings: { minConf: 60, totalsHigh: false } }; // (the fixture's shown picks are totals at 60–84%: 1.57's totals bar off)
    const S = L0(['evOf', 'evLearn', 'evLevel', 'evFoot', 'evNote', 'evLine', 'updateLearn', 'getLearn', 'cur', 'EV_NEED', 'EV_THIN'], store);
    const base = Array.from({ length: 20 }, (_, i) => `SECTION ${String.fromCharCode(65 + i)}`), sometimes = ['WEATHER', 'RARE ONE'];
    check('no profile yet: a reading gets no evidence figure (nothing to measure against)', S.evOf('nba', 'pre', base, 300000) === null);
    for (let i = 0; i < 5; i++) S.evLearn('nba', 'pre', [...base, ...(i % 2 ? sometimes : [])], 300000);
    check(`…nor from fewer than ${S.EV_NEED} readings`, S.evOf('nba', 'pre', base, 300000) === null, store['ev:nba']);
    for (let i = 0; i < 6; i++) S.evLearn('nba', 'pre', [...base, ...(i === 0 ? sometimes : [])], 300000);
    const full = S.evOf('nba', 'pre', base, 310000);
    check('a reading with every usual section: 100% — a section that is only sometimes there is not "usual"', full && full.p === 100 && full.u === 20 && full.m.length === 0 && full.c === 103, full);
    const thin = S.evOf('nba', 'pre', base.slice(0, 13), 180000);
    check('one that came without seven of its twenty: 65%, the missing ones named, its briefing 60% of the usual size', thin && thin.p === 65 && thin.m.length === 7 && thin.m.includes('SECTION T') && thin.c === 60, thin);
    check('pre-game and in-game readings are measured apart (no in-game profile yet)', S.evOf('nba', 'live', base, 300000) === null);
    check('the levels: 95+ all, 80–94 most, under 80 thin', S.evLevel(100) === 'full' && S.evLevel(95) === 'full' && S.evLevel(94) === 'most' && S.evLevel(80) === 'most' && S.evLevel(79) === 'thin');
    // a section added in a new version becomes usual within a few readings; a retired one stops being missed
    for (let i = 0; i < 8; i++) S.evLearn('nba', 'pre', [...base.slice(1), 'NEW SECTION'], 300000);
    const later = S.evOf('nba', 'pre', [...base.slice(1), 'NEW SECTION'], 300000);
    check('a section a version retired stops being missed within a few readings (and a new one is not yet "usual": no reading is marked down for lacking it)', later && later.p === 100 && later.u === 19 && !later.m.includes('SECTION A') && S.evOf('nba', 'pre', base.slice(1), 300000).p === 100, later);
    for (let i = 0; i < 20; i++) S.evLearn('nba', 'pre', [...base.slice(1), 'NEW SECTION'], 300000);
    check('…the new one is usual once it has been there a few weeks of readings: a reading without it is then one short', (x => x && x.u === 20 && x.p === 95 && x.m.join() === 'NEW SECTION')(S.evOf('nba', 'pre', base.slice(1), 300000)), S.evOf('nba', 'pre', base.slice(1), 300000));
    check('the profile is section names and counts only — and stays small', Object.keys(store['ev:nba'].pre.s).length <= 30 && JSON.stringify(store['ev:nba']).length < 2000, JSON.stringify(store['ev:nba']).length);
    // what the panel says
    const rThin = { sport: 'nba', kind: 'pre', live: null, ev: thin, at: now }, rFull = { sport: 'nba', kind: 'pre', live: null, ev: full, at: now };
    S.cur.phase = 'done';
    const note = strip(S.evNote(rThin));
    check('a thin reading says so on top, names what Real didn\'t give it, and offers Read again', /This reading had less to go on than usual — 65% of the 20 sections a pre-game reading of this sport usually has\. Real didn't give it: section [a-z], .* and 1 more\./.test(note) && /data-act="refresh"/.test(S.evNote(rThin)) && !odd(note), note);
    check('…a full one says nothing on top; both carry the figure at the foot (with what was missing in its title)', S.evNote(rFull) === '' && /evidence 100%/.test(strip(S.evFoot(rFull))) && /class="under">evidence 65%/.test(S.evFoot(rThin)) && /missing: section/.test(S.evFoot(rThin)) && S.evFoot({ sport: 'nba' }) === '');
    check('…no Read again on an in-game reading or one whose game is over; nothing once reviewed', !/data-act/.test(S.evNote({ ...rThin, live: { period: 2 } })) && !/data-act/.test(S.evNote({ ...rThin, ended: true })) && S.evNote({ ...rThin, graded: { at: 1 } }) === '');
    // the learner's record by level
    const sv = (ev, id) => ({ at: now - 5 * 3600000, ver: 'test', kind: 'pre', sport: 'nba', bar: 60, live: null, ev, names: { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] }, pred: { team_picks: [{ market: 'Total', pick: 'Over 210.5', confidence: 70, team: 'game', counts: 'score' }], player_props: [] } });
    const g = won => ({ picks: [{ ref: 'W', type: 'winner', result: won ? 'win' : 'loss', confidence: 60 }, { ref: 'T1', type: 'team', result: won ? 'win' : 'loss', confidence: 70 }], projections: [], misses: [] });
    for (let i = 0; i < 6; i++) S.updateLearn('nba', 'pre', g(i < 5), sv(full), `pred:nba:${500 + i}`, now - i);
    for (let i = 0; i < 6; i++) S.updateLearn('nba', 'pre', g(i < 2), sv(thin), `pred:nba:${600 + i}`, now - 10 - i);
    const B = S.getLearn('nba').byEv;
    check('the learner keeps how readings did by level: winner calls and the picks shown', B && B.full.n === 6 && B.full.ww === 5 && B.full.wl === 1 && B.full.sw === 5 && B.full.sl === 1 && B.thin.n === 6 && B.thin.ww === 2 && B.thin.sw === 2 && B.thin.sl === 4, B);
    check('…and 📈 says it once two levels have five readings each', /Readings with all their usual material \(6\): picks shown 5-1 \(83%\), winner right 5 of 6 · with under 80% \(6\): picks shown 2-4 \(33%\), winner right 2 of 6/.test(S.evLine(S.getLearn('nba'))), S.evLine(S.getLearn('nba')));
    check('a reading is measured before it joins the profile, and both ride the reading\'s own save', /const ev = evOf\(sport, liveG \? 'live' : 'pre', out\.sections, briefing\.length\); if \(ev\) out\.ev = ev; evLearn\(/.test(SRC));
  }
  // ── §6 the learner put back, and kept as a file ───────────────────────────────────────────────────────────────────────────
  { const Lrec = (games, more = {}) => ({ games, gamesBy: { pre: games, live: 0 }, rec: { total: { w: games, l: 1, p: 0 } }, calib: { '70-74': { n: 20, hit: 14, sum: 1440, g: 8 } }, shown: { w: games, l: 2 }, ...more });
    const F2 = n => ({ v: 1, f: { 'live:half': { n, s: n * 70, w: n / 2, g: 3, b: {} } }, chat: { n: 0, bp: 0, bn: 0 } });
    const old = { settings: { minConf: 60, apiKey: 'sk-ant-SECRET', edgeKey: 'EDGE-SECRET' }, 'learn:nba': Lrec(412), 'learn:nhl': Lrec(30), 'learn2:nba': F2(40), 'pred:nba:1': { at: 1 } };
    const A = L0(['learnerCopyTxt'], old), copy = A.learnerCopyTxt(), j = JSON.parse(copy);
    check('the copy: every sport\'s record and its second learner\'s notes — the learner only: no setting, no key, no reading', j.realPredictorLearner === 1 && Object.keys(j.learn).sort().join() === 'nba,nhl' && j.learn.nba.games === 412 && j.learn2 && j.learn2.nba.f['live:half'].n === 40 && !/SECRET|apiKey|edgeKey|pred:/.test(copy), Object.keys(j));
    // a new browser: nothing stored
    const fresh = { settings: { minConf: 60 } };
    const B = L0(['learnerRestore', 'getLearn', 'lrLine', 'lrHtml', 'lrTake', 'view', 'diagReport', 'learnerFile'], fresh);
    const r1 = B.learnerRestore(copy);
    check('put back into an empty browser: both sports, their records whole, the second learner\'s notes with them', r1.ok && r1.rows.map(r => r.slice(0, 2).join(':')).sort().join() === 'nba:back,nhl:back' && fresh['learn:nba'].games === 412 && fresh['learn:nba'].calib['70-74'].g === 8 && fresh['learn:nhl'].games === 30 && fresh['learn2:nba'].f['live:half'].n === 40 && B.getLearn('nba').games === 412, r1);
    check('…it says what it did, and the 🔧 report notes it', /Put back: NBA \(412 graded readings\), NHL \(30 graded readings\)/.test(r1.msg) && /The learner was put back from a copy/.test(B.diagReport()), r1.msg);
    // a browser that has moved on: its fuller record is kept
    const mixed = { settings: { minConf: 60 }, 'learn:nba': Lrec(500, { mark: 'mine' }), 'learn:nhl': Lrec(12, { mark: 'mine' }), 'learn2:nba': F2(90) };
    const C = L0(['learnerRestore'], mixed), r2 = C.learnerRestore(copy);
    check('a sport where this browser holds as many graded readings or more is kept as it is; one with fewer is put back', r2.ok && mixed['learn:nba'].games === 500 && mixed['learn:nba'].mark === 'mine' && mixed['learn:nhl'].games === 30 && !mixed['learn:nhl'].mark && mixed['learn2:nba'].f['live:half'].n === 90 && /Put back: NHL \(30 graded readings, over 12\)/.test(r2.msg) && /Kept as it is: NBA \(500 here, 412 in the copy\)/.test(r2.msg), r2.msg);
    check('…what was there goes to the day\'s backup first', mixed['learnbak:nhl'] && mixed['learnbak:nhl'].L.games === 12 && mixed['learnbak:nhl'].L.mark === 'mine', mixed['learnbak:nhl'] && mixed['learnbak:nhl'].L.games);
    const again = JSON.stringify(mixed); C.learnerRestore(copy);
    check('putting the same copy back twice changes nothing more', (() => { const a = JSON.parse(again), b = JSON.parse(JSON.stringify(mixed)); delete a.diag; delete b.diag; return JSON.stringify(a) === JSON.stringify(b); })());
    // what isn't a copy
    const D = L0(['learnerRestore'], { settings: {}, 'learn:nba': Lrec(5, { mark: 'mine' }) }), st = D.store;
    const no = [D.learnerRestore('hello'), D.learnerRestore('{"learn":{"nba":{"games":999}}}'), D.learnerRestore(JSON.stringify({ realPredictorLearner: 1, learn: [] })), D.learnerRestore(''), D.learnerRestore('x'.repeat(13e6))];
    check('text that isn\'t a copy of the learner changes nothing and says so', no.every(r => !r.ok && /nothing was changed/.test(r.msg)) && st['learn:nba'].games === 5 && st['learn:nba'].mark === 'mine', no.map(r => r.msg));
    const evil = D.learnerRestore('{"realPredictorLearner":1,"learn":{"nba":{"games":20,"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},"rec":{"total":{"w":1,"l":0,"p":0}},"fn":"x","nan":1e999},"NBA":{"games":9},"../x":{"games":9},"mlb":{"games":"many"},"nfl":{"games":7,"rec":[1,2]}}}');
    check('what is put back is plain data: no key that reaches a prototype, only lower-case sport names, a record that isn\'t one left alone', evil.ok && st['learn:nba'].games === 20 && ({}).polluted === undefined && !Object.prototype.hasOwnProperty.call(st['learn:nba'], '__proto__') && !Object.keys(st['learn:nba']).includes('constructor') && st['learn:nba'].nan === null && !st['learn:NBA'] && !st['learn:../x'] && !st['learn:mlb'] && !st['learn:nfl'] && /Left alone: MLB \(not a record\), NFL \(not a record\)/.test(evil.msg), evil.msg);
    // 📈
    check('📈 says the learner lives only in this browser until a file is saved', /lives only in this browser's Tampermonkey storage/.test(strip(B.lrLine())), strip(B.lrLine()));
    fresh.learnFile = { at: Date.now() - 20 * DAY, games: 400 };
    check('…and when the file is old and much has been graded since: worth saving again', /Learner file last saved 20 days ago · 42 graded readings since — worth saving again ?\./.test(strip(B.lrLine())), strip(B.lrLine()));
    fresh.learnFile = { at: Date.now() - 2 * DAY, games: 440 };
    check('…a recent one just says when', /Learner file last saved 2 days ago · 2 graded readings since\.$/.test(strip(B.lrLine())), strip(B.lrLine()));
    B.view.lrOpen = true; const box = B.lrHtml();
    check('"Put back…" opens a file field and a paste field — read the moment a copy is there, no key to press', /type="file"[^>]*data-lr="file"/.test(box) && /<textarea[^>]*data-lr="txt"/.test(box) && /only where the copy holds more graded readings/.test(strip(box)) && !/<button/.test(box));
    check('the panel wires it: Save as a file, Put back…, the file field\'s own listener, a pasted copy taken when whole', /data-act="learnFile"/.test(SRC) && /data-act="learnBack"/.test(SRC) && /fi\.addEventListener\('change', e => \{ e\.stopPropagation\(\); lrFile\(fi\); \}\)/.test(SRC) && /el\.dataset\.lr === 'txt' && !e\.isComposing/.test(SRC));
    check('the file is read in the browser and goes nowhere: no request in the restore', (() => { const a = SRC.indexOf('function learnerRestore'), b = SRC.indexOf('function lrTake'); const body = SRC.slice(a, b); return a > 0 && b > a && !/GM_xmlhttpRequest|fetch\(|realGet|askClaude|edgeSend/.test(body); })());
  }
  // ── §7 the backtest pack ──────────────────────────────────────────────────────────────────────────────────────────────────
  { const names = { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] };
    const mk = (id, i, slot = '') => { const hi = i % 4 !== 0; // three in four of the 78s win; the 64s win half the time
      const pred = { winner: { team: 'BOS', win_probability: 61, raw_win_probability: 58 }, projected_points: { away: 112, home: 108 },
        team_picks: [{ market: 'Total Points', pick: 'Over 215.5', confidence: 78, raw_confidence: 82, team: 'game', counts: 'score', reason: 'SECRET WORDS', against: 'a', alt_pick: 'Over 210.5', alt_confidence: 88, alt_auto: true },
          { market: 'Spread', pick: 'BOS -3.5', confidence: 64, team: 'BOS', counts: 'score', reason: 'r', against: 'a' }, { market: 'DAL Team Total', pick: 'Under 109.5', confidence: 55, team: 'DAL', counts: 'score', reason: 'r', against: 'a' }],
        player_props: [{ player: 'Jayson Tatum', market: 'Points', pick: 'over', line: 27.5, confidence: 70, against_own: 84, raw_confidence: 74, reason: 'r', against: 'a' }], player_projections: [] };
      return [`pred:nba:${id}${slot}`, { at: now - (60 - i) * DAY, ver: i < 20 ? '1.56.0' : '1.57.2', kind: slot ? 'live' : 'pre', sport: 'nba', label: 'BOS @ DAL', names, bar: 60, frac: 1, fracRaw: 1, live: slot ? { period: 3 } : null, start: new Date(now - (60 - i) * DAY + 3600000).toISOString(), model: 'claude-sonnet-5-5', ...(i % 5 === 0 ? { deep: true } : {}), ...(i >= 20 ? { ev: { p: i % 2 ? 100 : 70, u: 20, m: [] } } : {}), pred,
        graded: { at: now - (60 - i) * DAY + 5 * 3600000, picks: [{ ref: 'W', type: 'winner', result: i % 3 ? 'win' : 'loss', confidence: 61 }, { ref: 'T1', type: 'team', result: hi ? 'win' : 'loss', confidence: 78 }, { ref: 'T1A', type: 'alt', result: 'win', confidence: 88 }, { ref: 'T2', type: 'team', result: i % 2 ? 'win' : 'loss', confidence: 64 }, { ref: 'T3', type: 'team', result: 'push', confidence: 55 }, { ref: 'P1', type: 'prop', result: i % 3 === 0 ? 'win' : 'loss', confidence: 70 }], shown: { bar: 60, wins: 2, losses: 1 }, learn: { kind: 'pre' }, learned: 1 } }]; };
    const store = { settings: { minConf: 60, apiKey: 'sk-ant-SECRET', edgeKey: 'EDGE-SECRET' }, 'pred:nba:999': { at: now, ver: '1.57.2', kind: 'pre', sport: 'nba', pred: { team_picks: [], player_props: [] } } };
    for (let i = 0; i < 40; i++) { const [k, v] = mk(100 + i, i, i % 10 === 9 ? ':live' : ''); store[k] = v; }
    store['pred:nba:777'] = { ...mk(777, 3)[1], graded: { ...mk(777, 3)[1].graded, void: 1 } };
    const S = L0(['btPack', 'btRow', 'BT_MAX'], store), P = S.btPack(), j = JSON.parse(P.txt);
    check('the pack: every reviewed reading (none unreviewed, none set aside), oldest review first', j.realPredictorBacktest === 1 && j.n === 40 && j.rows.length === 40 && j.rows[0].k === 'nba:100' && j.rows[39].k === 'nba:139:live' && j.rows.every((r, i) => !i || r.ga >= j.rows[i - 1].ga), [j.n, j.rows[0].k]);
    const r0 = j.rows[0], by = Object.fromEntries(r0.p.map(p => [p[0], p]));
    check('a reading in it: its sport, slot, version, bar — and each graded pick as numbers: kind of market, shown / before the track record / Claude\'s own, won, shown', r0.sp === 'nba' && r0.kd === 'pre' && r0.ver === '1.56.0' && r0.bar === 60 && r0.deep === 1 && by.T1 && by.T1[2] === 78 && by.T1[3] === 82 && by.T1[5] === 0 && by.T1[6] === 1 && by.P1[2] === 70 && by.P1[3] === 74 && by.P1[4] === 84 && by.W[2] === 61 && by.W[3] === 58 && by.T1A[7] === 's' && by.T1A[2] === 88, r0);
    check('…a push is no pick; an in-game reading is marked; the evidence figure rides along', !by.T3 && j.rows[9].kd === 'live' && j.rows[9].lv === 1 && j.rows[21].ev === 100 && j.rows[20].ev === 70 && r0.ev === undefined);
    check('numbers only: no team, no player, no pick\'s words, no line, no setting, no key', !/Tatum|Celtics|BOS|DAL|Over|Under|215\.5|27\.5|SECRET|apiKey|edgeKey|label|reason/.test(P.txt), (P.txt.match(/Tatum|Celtics|BOS|DAL|Over|Under|215\.5|27\.5|SECRET|apiKey|edgeKey|label|reason/) || [])[0]);
    check('🔧 has the button, and saving the pack makes no request', /data-act="btFile"/.test(SRC) && (() => { const a = SRC.indexOf('function btRow'), b0 = SRC.indexOf('/* 1.64.2 — REAL\'S ANSWERS KEPT FOR A REPLAY'), b = b0 > a ? b0 : SRC.indexOf('/* 1.58 — the learner put back'); /* (1.64.2: Real's answers kept sit between — their own reads, checked by v1642_unit) */ const body = SRC.slice(a, b); return a > 0 && b > a && !/GM_xmlhttpRequest|fetch\(|realGet|askClaude|edgeSend/.test(body); })());
    // the tool reads it
    const tmp = path.join(require('os').tmpdir(), `rp-backtest-${process.pid}.json`); fs.writeFileSync(tmp, P.txt);
    try {
      const run = (...a) => execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'backtest.js'), tmp, ...a], { encoding: 'utf8' });
      const out = run();
      check('tools/backtest.js reads the pack: the steps after Claude with their Brier scores', /BACKTEST · 40 reviewed readings · \d+ graded picks/.test(out) && /Claude's own number\s+\d+ picks · said [\d.]+% · hit [\d.]+% · [+-]?[\d.]+ · Brier 0\.\d{4}/.test(out) && /after its projection's check/.test(out) && /what the panel showed/.test(out) && !/NaN|undefined/.test(out), out.slice(0, 900));
      check('…the picks the projection check moved (the prop: said 84, shown from 74) and the ones the later steps moved, each before → after', /the 40 picks the projection check moved: Brier 0\.\d{4} → 0\.\d{4} \(said 84\.0% → 74\.0%/.test(out) && /picks the later steps moved/.test(out), (out.match(/· the .*moved.*/g) || []).join(' | '));
      check('…said against hit by band and by kind of market, each bar\'s record, and the picks shown by version, slot, evidence and deep / standard', /75-79\s+40 picks · said 78\.0% · hit 75\.0%/.test(out) && /by kind of market/.test(out) && /60%\+\s+\d+ picks/.test(out) && /80%\+/.test(out) && /BY VERSION[\s\S]*1\.56\s+\d+ picks[\s\S]*1\.57\s+\d+ picks/.test(out) && /BY SLOT[\s\S]*pre-game[\s\S]*in-game/.test(out) && /BY EVIDENCE[\s\S]*all its usual material[\s\S]*under 80%/.test(out) && /DEEP AGAINST STANDARD[\s\S]*deep readings[\s\S]*standard readings/.test(out), out.slice(900, 2600));
      const rp = /no correction at all\s+Brier (0\.\d{4})[\s\S]*the script's rules as they are \((\d+) moved\)\s+Brier (0\.\d{4})/.exec(out);
      check('…and the learner\'s confidence check replayed in review order with the script\'s own functions: it moves picks once the bands have enough readings, and is truer than no correction here (the props said 74 and hit a third)', !!rp && +rp[2] > 0 && +rp[3] < +rp[1], rp && rp.slice(1));
      const alt = run('--set', 'CAL_READS=40');
      const rpa = /with CAL_READS=40 \((\d+) moved\)\s+Brier (0\.\d{4})/.exec(alt);
      check('--set tries another rule beside it: with bands needing 40 readings the check never starts on 40 readings', !!rpa && +rpa[1] < +rp[2], rpa && rpa.slice(1));
      const js = JSON.parse(run('--json', '--sport', 'nba'));
      check('--json gives the same as data; --sport and --since choose the readings', js.readings === 40 && js.steps.claude.n > 0 && js.replay.base.raw.n > 0 && /No reviewed readings/.test(run('--sport', 'nhl')) && JSON.parse(run('--json', '--since', new Date(now - 30 * DAY).toISOString())).readings < 40);
    } finally { try { fs.unlinkSync(tmp); } catch { /* gone */ } }
    { const tmp2 = path.join(require('os').tmpdir(), `rp-notpack-${process.pid}.json`); fs.writeFileSync(tmp2, '{"learn":{}}'); let bad2 = '';
      try { execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'backtest.js'), tmp2], { encoding: 'utf8', stdio: 'pipe' }); } catch (e) { bad2 = String(e.stderr || ''); } finally { try { fs.unlinkSync(tmp2); } catch { /* gone */ } }
      check('a file that isn\'t a pack is refused by name', /not a backtest pack/.test(bad2), bad2); }
  }
  // ── §8 my bets ────────────────────────────────────────────────────────────────────────────────────────────────────────────
  { const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
    const T = (market, pick, confidence, team = 'game', counts = 'score', more = {}) => ({ market, pick, confidence, team, counts, reason: 'r'.repeat(400), against: 'a', ...more });
    const mkRec = (at, picks, more = {}) => ({ at, ver: 'test', kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names, frac: 1, fracRaw: 1, bar: 60, live: null, start: new Date(now + 3600000).toISOString(),
      pred: { winner: { team: 'ATA', win_probability: 52 }, projected_points: { away: 1.5, home: 1.0 }, analysis: 'x'.repeat(5000), team_picks: picks, player_props: [], player_projections: [] }, gen: { team: [], props: [] }, ...more });
    const rec = mkRec(now - 40 * 60000, [T('Total Goals', 'Under 3.5', 80, 'game', 'score', { alt_pick: 'Under 4.5', alt_confidence: 90 }), T('LEC Team Total', 'Under 1.5', 78, 'LEC'), T('Asian Handicap', 'LEC +1.5', 72, 'LEC')]);
    const store = { settings: { minConf: 60 }, 'pred:soccer:1': rec, 'learn:soccer': { games: 30, shown: { w: 60, l: 40 }, rec: {}, calib: {} } };
    const S = L0(['mbToggle', 'mbChip', 'mbHtml', 'mbSide', 'mbResolve', 'mbTick', 'mbRecHtml', 'mbLoad', 'tagBets', 'teamRow', 'cur', 'view', 'loadPreds', 'cacheKey'], store);
    S.tagBets(rec.pred, names, 'soccer'); store['pred:soccer:1'] = JSON.parse(JSON.stringify(rec));
    const pre = JSON.parse(JSON.stringify(rec));
    const g = (period, min, a = 0, h = 0, status = 'inprogress') => ({ id: 1, sport: 'soccer', status, period, timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, periodName: period === 1 ? 'H1' : 'H2', awayTeamId: 1, homeTeamId: 2, dateTime: rec.start });
    Object.assign(S.cur, { key: 'soccer:1', sport: 'soccer', phase: 'done', preds: { pre, live: null, half: null, live2: null }, data: pre, game: { ...g(0, 0), status: 'Scheduled' }, liveBox: [] });
    check('every open card has ☆ — "I took this"', /class="mbc" data-act="mbTog" data-r="T1" data-at="\d+"[^>]*aria-pressed="false">☆/.test(S.mbChip('T1', pre)) && /class="mbc"/.test(S.teamRow(pre.pred.team_picks[0], null, 'T1')), S.mbChip('T1', pre));
    check('a tap marks it: kept with what it said, its row and what the tracker needs of its reading — not its long texts', S.mbToggle(pre.at, 'T1') === true && (M => M && M.l.length === 1 && M.l[0].ref === 'T1' && M.l[0].c === 80 && /Total Goals: Under 3\.5/.test(M.l[0].x) && M.l[0].b && M.l[0].b[1] === 'under' && M.l[0].t.market === 'Total Goals' && !M.l[0].t.reason && M.rs[pre.at] && M.rs[pre.at].pred.projected_points.away === 1.5 && !M.rs[pre.at].pred.analysis && M.rs[pre.at].pred.team_picks.length === 0 && !M.rs[pre.at].gen)(store['mine:soccer:1']), store['mine:soccer:1'] && store['mine:soccer:1'].l[0]);
    S.mbToggle(pre.at, 'T2A') ; S.mbToggle(pre.at, 'T1A');
    check('…its safer line can be taken too (T1A); a ref the reading doesn\'t have is not', store['mine:soccer:1'].l.length === 2 && store['mine:soccer:1'].l[1].ref === 'T1A' && store['mine:soccer:1'].l[1].c === 90 && /Under 4\.5/.test(store['mine:soccer:1'].l[1].x), store['mine:soccer:1'].l.map(e => e.ref));
    check('the card now shows ★, and the game has "Your bets" on top with what each said when taken', /class="mbc on"[^>]*aria-pressed="true">★/.test(S.mbChip('T1', pre)) && /Your bets on this game \(2\)/.test(strip(S.mbHtml())) && /★ Total Goals: Under 3\.5 80% when you took it/.test(strip(S.mbHtml())) && !odd(S.mbHtml()), strip(S.mbHtml()));
    S.mbToggle(pre.at, 'T1A');
    check('another tap takes the mark off', store['mine:soccer:1'].l.length === 1 && !/T1A/.test(JSON.stringify(store['mine:soccer:1'].l.map(e => e.ref))));
    // in play: its chance now
    S.cur.game = g(1, 30, 0, 0);
    const live1 = strip(S.mbHtml());
    check('in play: the strip shows its chance now', /Total Goals: Under 3\.5 80% when you took it \d+%/.test(live1), live1);
    // the other side, in a newer reading
    const liveRec = mkRec(now - 5 * 60000, [T('Total Goals', 'Over 3.5', 66), T('LEC Team Total', 'Under 1.5', 70, 'LEC')], { kind: 'live', live: { away: 2, home: 1, period: 'H2' } });
    S.tagBets(liveRec.pred, names, 'soccer');
    check('a card on the other side of a bet you hold says so; the same side and other markets don\'t', /against your bet/.test(S.mbSide(liveRec.pred.team_picks[0], false)) && S.mbSide(liveRec.pred.team_picks[1], false) === '' && S.mbSide(pre.pred.team_picks[0], false) === '');
    // the pre-game reading is replaced (a refresh): the held line is still followed
    const pre2 = mkRec(now - 60000, [T('Both Teams To Score', 'No', 70)]); S.cur.preds.pre = pre2; S.cur.data = pre2; store['pred:soccer:1'] = JSON.parse(JSON.stringify(pre2));
    S.cur.game = g(2, 60, 1, 0);
    const live2 = strip(S.mbHtml());
    check('its reading replaced by a newer one: the line stays on top and is still priced (from what was kept with the mark)', /Total Goals: Under 3\.5 80% when you took it \d+%/.test(live2), live2);
    // the game ends 2-0: the tracker settles it, the record takes it once
    S.cur.game = g(2, 90, 2, 0, 'final'); S.mbTick(); S.mbTick();
    check('the game just over, Real\'s final box not in yet: the strip shows what the tracker has, and nothing is filed (review: a result filed is for good — the last live box can be a basket short)', !store['mine:soccer:1'].l[0].res && !store.mybets && /✓ won/.test(strip(S.mbHtml())), store['mine:soccer:1'].l[0]);
    S.cur.finalBox = S.cur.key; S.cur.game.isPostProcessed = true; S.mbTick(); S.mbTick();
    const R = store.mybets;
    check('the game over 2-0: Under 3.5 is won, marked ✓, and in your record once', store['mine:soccer:1'].l[0].res === 'won' && store['mine:soccer:1'].l[0].f === 1 && R && R.w === 1 && R.l === 0 && R.by.soccer.w === 1 && R.last.length === 1 && R.sn === 1 && R.s === 80 && /✓ won/.test(strip(S.mbHtml())), R);
    check('…a counted line keeps its mark (no × on it), and nothing new is taken once the game is over', !/data-act="mbTog"/.test(S.mbHtml()) && S.mbToggle(pre.at, 'T1') === false && S.mbChip('T1', pre2) === '');
    // results by ref from the saved readings (a game not on screen)
    const rec2 = mkRec(now - 3 * 3600000, [T('Total Goals', 'Over 2.5', 74), T('Asian Handicap', 'LEC +1.5', 71, 'LEC'), T('Corners', 'Over 9.5', 68, 'game', 'corners')]);
    store['pred:soccer:2'] = { ...rec2, settled: { firm: false, picks: [{ ref: 'T1', done: 'lost' }], lines: {} } };
    store['mine:soccer:2'] = { at: Date.now(), sp: 'soccer', l: [{ r: rec2.at, ref: 'T1', p: 0, a: 0, t: {}, x: 'Total Goals: Over 2.5', c: 74, at: 1 }, { r: rec2.at, ref: 'T2', p: 0, a: 0, t: {}, x: 'Asian Handicap: LEC +1.5', c: 71, at: 1 }, { r: rec2.at, ref: 'T3', p: 0, a: 0, t: {}, x: 'Corners: Over 9.5', c: 68, at: 1 }], rs: {} };
    S.mbResolve('soccer', 2);
    check('a provisional settlement files nothing', store.mybets.w === 1 && store.mybets.l === 0 && !store['mine:soccer:2'].l[0].res);
    store['pred:soccer:2'].settled.firm = true; store['pred:soccer:2'].graded = { at: Date.now(), picks: [{ ref: 'T2', type: 'team', result: 'push', confidence: 71 }, { ref: 'T3', type: 'team', result: 'win', confidence: 68, disputed: true }] };
    S.mbResolve('soccer', 2); S.mbResolve('soccer', 2);
    check('settled for good: lost by the box, a push by the review; a disputed result waits — each counted once', store.mybets.w === 1 && store.mybets.l === 1 && store.mybets.p === 1 && store.mybets.sn === 2 && store['mine:soccer:2'].l[2].res === undefined && store.mybets.last.length === 3, store.mybets);
    check('📈 leaves "they said" out until three of your bets are counted', !/They said/.test(strip(S.mbRecHtml())));
    store.mybets = { ...store.mybets, s: store.mybets.s + 70, sn: 3 };
    const rh = strip(S.mbRecHtml());
    // (1.84.21, R-083 — his "The record says what was expected", Dec 24 2026: "They said 75% …" is "Expected 1.5 — they said 75% …" now)
    check('📈: your own record beside everything the panel showed, what they said, the last ones', /YOUR BETS the lines you marked ★ 1-1-1 \(50%\)/.test(rh) && /Expected 1\.5 — they said 75% on average when you took them\. Everything the panel showed: 60-40 \(60%\)\./.test(rh) && /SOCCER 1-1/.test(rh) && /✗ Total Goals: Over 2\.5 · 74%/.test(rh) && !odd(rh), rh);
    check('a mark is a note in this browser: no stake, no price — and the module makes no request', (() => { const a = SRC.indexOf('const MB_DAYS'), b = SRC.indexOf('// ---- the second panel'); const body = SRC.slice(a, b); return a > 0 && b > a && !/GM_xmlhttpRequest|fetch\(|realGet|askClaude|edgeSend|odds|price\b|stake\b/i.test(body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '').replace(/as the Live board prices it/g, '')); })());
    check('results coming in settle your bets too, and the late news\'s turn (18 s since 1.66) marks the game on screen', /mbResolve\(sport, id, P\)/.test(SRC) && /setInterval\(\(\) => \{ lnTick\(\); mbTick\(\); \}, 18000 \+ 11\);/.test(SRC));
  }
  // ── §9 desktop alerts ─────────────────────────────────────────────────────────────────────────────────────────────────────
  { const sent = []; global.GM_notification = o => { sent.push(o); };
    try {
      const doc = { hidden: true, title: '' }, store = { settings: { minConf: 60, alerts: true } };
      const S = L0(['alertSend', 'mbResolve', 'settings'], store, { doc });
      check('with ⚙ Desktop alerts on and Real\'s tab behind another: a browser notification, the panel\'s own words', S.alertSend('a|1', 'your bet won', '✓ Total Goals: Under 3.5 · ATA @ LEC') === true && sent.length === 1 && sent[0].title === '✅ Realora · Your bet won' && /Under 3\.5/.test(sent[0].text) && typeof sent[0].onclick === 'function', sent[0]); // (1.93.0: the owner: "Add emojis to the notifications." The emoji of its kind, then Realora, then the news)
      check('…each alert once (whichever tab sees it first: the id is kept a day)', S.alertSend('a|1', 'your bet won', 'again') === false && sent.length === 1 && Object.keys(store.alerted).join() === 'a|1');
      doc.hidden = false;
      check('…in front the panel says it: no notification — and none later for the same thing', S.alertSend('a|2', 'late news', 'x') === false && sent.length === 1 && !!store.alerted['a|2'] && (doc.hidden = true) && S.alertSend('a|2', 'late news', 'x') === false && sent.length === 1);
      store.alerted['old'] = Date.now() - 2 * DAY; S.alertSend('a|3', 't', 'x');
      check('…ids older than a day are let go', !store.alerted.old && sent.length === 2);
      // one of your bets settles while the tab is behind
      const rec2 = { at: now - 3 * 3600000, sport: 'soccer', kind: 'pre', label: 'ATA @ LEC', pred: { team_picks: [], player_props: [] }, settled: { firm: true, picks: [{ ref: 'T1', done: 'lost' }, { ref: 'T2', done: 'push' }], lines: {} } };
      store['pred:soccer:2'] = rec2; store['mine:soccer:2'] = { at: Date.now(), sp: 'soccer', lab: 'ATA @ LEC', l: [{ r: rec2.at, ref: 'T1', p: 0, a: 0, t: {}, x: 'Total Goals: Over 2.5', c: 74, at: 1 }, { r: rec2.at, ref: 'T2', p: 0, a: 0, t: {}, x: 'Asian Handicap: LEC +1.5', c: 71, at: 1 }], rs: {} };
      S.mbResolve('soccer', 2); S.mbResolve('soccer', 2);
      check('one of your bets settling is told once (a push is not news)', sent.length === 3 && sent[2].title === '❌ Realora · Your bet lost' && /✗ Total Goals: Over 2\.5 · ATA @ LEC/.test(sent[2].text), sent.slice(2)); // (1.93.0: the owner: "Add emojis to the notifications." The emoji of its kind, then Realora, then the news)
      // off (the default): nothing
      const st2 = { settings: { minConf: 60 } }, S2 = L0(['alertSend'], st2, { doc: { hidden: true, title: '' } });
      check('off by default: nothing is sent and nothing kept', S2.alertSend('b|1', 't', 'x') === false && sent.length === 3 && !st2.alerted && /alerts: false[,} ]/.test(SRC));
    } finally { delete global.GM_notification; }
    const S3 = L0(['alertSend'], { settings: { minConf: 60, alerts: true } }, { doc: { hidden: true, title: '' } });
    check('a Tampermonkey without notifications: no alert, no error', S3.alertSend('c|1', 't', 'x') === false);
    check('the script asks Tampermonkey for it (@grant GM_notification), ⚙ has the switch, and the four kinds are wired', /^\/\/ @grant\s+GM_notification$/m.test(SRC) && /data-set="alerts"/.test(SRC) && /alertSend\(`mb\|/.test(SRC) && /alertSend\(`sl\|/.test(SRC) && /alertSend\(`ln\|/.test(SRC) && /alertSend\(`rd\|/.test(SRC));
    check('@name and @namespace are as they were', /^\/\/ @name\s+Real Predictor/m.test(SRC) && (SRC.match(/^\/\/ @namespace\s+(\S+)/m) || [])[1] === (fs.readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8').match(/^\/\/ @namespace\s+(\S+)/m) || [])[1]);
  }
  // ── §10 what if ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  { const names = { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] };
    const T = (market, pick, confidence, team = 'game', counts = 'score', more = {}) => ({ market, pick, confidence, team, counts, reason: 'r', against: 'a', ...more });
    const Pp = (player, market, pick, line, projection, lo, hi, confidence = 70) => ({ player, market, pick, line, projection, range_low: lo, range_high: hi, confidence, reason: 'r', against: 'a' });
    const rec = { at: now - 30 * 60000, ver: 'test', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names, frac: 1, fracRaw: 1, bar: 60, live: null, start: new Date(now + 3600000).toISOString(),
      pred: { winner: { team: 'BOS', win_probability: 60 }, projected_points: { away: 114, home: 108 },
        team_picks: [T('Total Points', 'Over 215.5', 70), T('Spread', 'BOS -3.5', 64, 'BOS'), T('DAL Team Total', 'Under 112.5', 66, 'DAL')],
        player_props: [Pp('Jayson Tatum', 'Points', 'over', 27.5, 30, 24, 36, 68), Pp('Jayson Tatum', 'Rebounds', 'over', 7.5, 8.6, 6, 11, 66), Pp('Luka Doncic', 'Points', 'under', 33.5, 30, 24, 36, 67)],
        player_projections: [{ player: 'Jayson Tatum', team: 'BOS', stats: [{ stat: 'PTS', value: '30' }, { stat: 'MIN', value: '36' }] }, { player: 'Luka Doncic', team: 'DAL', stats: [{ stat: 'PTS', value: '30' }] }] }, gen: { team: [], props: [] } };
    const S = L0(['wiRows', 'wiRec', 'wiCan', 'wiHtml', 'wiAct', 'wiSide', 'cur', 'view'], { settings: { minConf: 60, totalsHigh: false } }); // (1.57's totals bar off: the totals are picks; with it on — below)
    Object.assign(S.cur, { key: 'nba:9', sport: 'nba', phase: 'done', preds: { pre: rec, live: null, half: null, live2: null }, data: rec, game: { id: 9, sport: 'nba', status: 'Scheduled', awayTeamId: 1, homeTeamId: 2, awayTeamScore: 0, homeTeamScore: 0, period: 0, dateTime: rec.start }, liveBox: [] });
    const rowsOf = W => { const { X, rows } = S.wiRows(rec, { tot: 0, mar: 0, out: [], ...W }); return { X, by: Object.fromEntries(rows.map(x => [x.txt, x])), rows }; };
    const k = { over: 'Total Points: Over 215.5', spr: 'Spread: BOS -3.5', dal: 'DAL Team Total: Under 112.5', pts: 'Jayson Tatum Points Over 27.5', reb: 'Jayson Tatum Rebounds Over 7.5', luka: 'Luka Doncic Points Under 33.5' };
    const z = rowsOf({});
    check('as read: every line at the bar has the script\'s own price, and nothing moves', z.rows.length === 6 && z.rows.every(x => x.d === 0 && Number.isFinite(x.base) && x.wi === x.c) && Math.abs(z.X.a - 114) < 1e-9, z.rows.map(x => [x.txt, x.base && Math.round(x.base)]));
    const lo = rowsOf({ tot: -10 });
    check('the total 10% lower: the projected score follows (102.6 – 97.2), the Over falls, the Under on DAL\'s total rises, the spread barely moves', Math.abs(lo.X.a - 102.6) < 0.01 && Math.abs(lo.X.h - 97.2) < 0.01 && lo.by[k.over].d < -10 && lo.by[k.over].wi < 70 && lo.by[k.dal].d > 5 && Math.abs(lo.by[k.spr].d) < 6, [lo.by[k.over].d, lo.by[k.dal].d, lo.by[k.spr].d].map(Math.round));
    check('…a side\'s scoring props move with its score (his points Over falls, the other side\'s points Under rises); his rebounds are left as read', lo.by[k.pts].d < -5 && lo.by[k.luka].d > 5 && lo.by[k.reb].d === 0 && /left as read/.test(lo.by[k.reb].why), [lo.by[k.pts].d, lo.by[k.luka].d, lo.by[k.reb].why]);
    const mg = rowsOf({ mar: 2 });
    check('the margin leaning 6 to the away side, the total kept: BOS -3.5 rises, the game total doesn\'t move, DAL\'s Under rises', Math.abs(mg.X.a + mg.X.h - 222) < 1e-6 && Math.abs(mg.X.a - 117) < 1e-6 && mg.by[k.spr].d > 5 && Math.abs(mg.by[k.over].d) < 1 && mg.by[k.dal].d > 2, [mg.by[k.spr].d, mg.by[k.over].d, mg.by[k.dal].d].map(Math.round));
    const out = rowsOf({ out: ['Jayson Tatum'] });
    check('a player out: his own lines are off, half his projected points come off his side (114 → 99), so BOS -3.5 and the Over fall', out.by[k.pts].off && out.by[k.reb].off && out.by[k.pts].wi === null && Math.abs(out.X.a - 99) < 1e-6 && Math.abs(out.X.h - 108) < 1e-6 && out.by[k.spr].d < -15 && out.by[k.over].d < -10 && !out.by[k.luka].off, [out.X.a, out.by[k.spr].d, out.by[k.over].d]);
    check('a what-if confidence is the line\'s own, moved by the change in the script\'s price — never under 1 or over 99', out.rows.every(x => x.off || (x.wi >= 1 && x.wi <= 99 && x.wi === Math.round(Math.max(1, Math.min(99, x.c + x.d))))));
    check('the reading itself is never changed', rec.pred.projected_points.away === 114 && rec.pred.player_props[0].projection === 30);
    check('only for a pre-game reading before the start: not in play, not reviewed, not a one-on-one sport', S.wiCan(rec) && !S.wiCan({ ...rec, live: { period: 2 } }) && !S.wiCan({ ...rec, graded: { at: 1 } }) && !S.wiCan({ ...rec, sport: 'tennis' }) && (() => { const g = S.cur.game; S.cur.game = { ...g, status: 'inprogress', period: 1, timeRemainingMinutes: 5 }; const v = S.wiCan(rec); S.cur.game = g; return !v; })());
    // the box
    S.view.wiOpen = false;
    check('the Projections tab has "What if… ▸" — closed until tapped', /data-act="wiOpen"[^>]*>What if… ▸/.test(S.wiHtml(rec)) && !/wiTot/.test(S.wiHtml(rec)));
    S.wiAct('wiOpen', {}); const open0 = S.wiHtml(rec);
    check('open: the total, the margin and the players to take out — buttons only', (open0.match(/data-act="wiTot"/g) || []).length === 7 && (open0.match(/data-act="wiMar"/g) || []).length === 5 && /data-act="wiOut" data-v="Jayson Tatum"/.test(open0) && /BOS \+6/.test(strip(open0)) && /DAL \+3/.test(strip(open0)) && /Pick a scenario above/.test(strip(open0)) && !/<input|<select/.test(open0));
    S.wiAct('wiTot', { dataset: { v: '-10' } }); S.wiAct('wiOut', { dataset: { v: 'Jayson Tatum' } });
    const open1 = strip(S.wiHtml(rec));
    check('a scenario set: the score as read and what-if, each line that moves with its confidence before → after, the lines that are off', /BOS 89\.1 – 97\.2 DAL \(as read 114 – 108\)/.test(open1) && /Total Points: Over 215\.5 70% → \d+% -\d+/.test(open1) && /Jayson Tatum Points Over 27\.5 68% → off he is out in this scenario/.test(open1) && /A rough guide, not a reading/.test(open1) && !odd(open1), open1);
    S.wiAct('wiOut', { dataset: { v: 'Jayson Tatum' } }); S.wiAct('wiReset', {});
    check('"As read" clears it; a value that isn\'t one of the steps is ignored', S.view.wi.tot === 0 && S.view.wi.out.length === 0 && (S.wiAct('wiTot', { dataset: { v: '37' } }), S.view.wi.tot === 0));
    check('what-if makes no request and saves nothing', (() => { const a = SRC.indexOf('const WI_TOT'), b = SRC.indexOf('/* 1.58 — desktop alerts.'); const body = SRC.slice(a, b); return a > 0 && b > a && !/GM_xmlhttpRequest|fetch\(|realGet|askClaude|edgeSend|\bgs\(|gsOk\(|GM_setValue/.test(body); })());
  }
  // ── §11 a second opinion ──────────────────────────────────────────────────────────────────────────────────────────────────
  { const sleep = ms => new Promise(r => setTimeout(r, ms));
    const sse = obj => { const text = JSON.stringify(obj), ev = (type, data) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
      return ev('message_start', { message: { id: 'msg_01', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 20000, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, output_tokens: 1 } } })
        + ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }) + ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text } }) + ev('content_block_stop', { index: 0 })
        + ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 900 } }) + ev('message_stop', {}); };
    const names = { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] };
    const T = (market, pick, confidence, team = 'game', counts = 'score', more = {}) => ({ market, pick, confidence, team, counts, reason: 'r', against: 'a', ...more });
    const Pp = (player, market, pick, line, projection, lo, hi, confidence = 70) => ({ player, market, pick, line, projection, range_low: lo, range_high: hi, confidence, reason: 'r', against: 'a' });
    const mk = (more = {}) => ({ at: now - 10 * 60000, ver: 'test', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names, frac: 1, fracRaw: 1, bar: 60, live: null, deep: true, start: new Date(now + 2 * 3600000).toISOString(),
      pred: { winner: { team: 'BOS', win_probability: 60 }, projected_points: { away: 114, home: 108 },
        team_picks: [T('Total Points', 'Over 215.5', 70), T('Spread', 'BOS -3.5', 64, 'BOS'), T('DAL Team Total', 'Under 112.5', 66, 'DAL'), T('Corners', 'Over 9.5', 61, 'game', 'corners')],
        player_props: [Pp('Jayson Tatum', 'Points', 'over', 27.5, 30, 24, 36, 68), Pp('Luka Doncic', 'Points', 'under', 33.5, 30, 24, 36, 67)], player_projections: [] }, gen: { team: [], props: [] }, ...more });
    const game = { id: 9, sport: 'nba', status: 'Scheduled', awayTeamId: 1, homeTeamId: 2, awayTeamScore: 0, homeTeamScore: 0, period: 0 };
    const second = (team, p, a, h, tatum = 30, luka = 30) => ({ winner: { team, win_probability: p }, projected_points: { away: a, home: h }, player_projections: [{ player: 'Jayson Tatum', team: 'BOS', stats: [{ stat: 'PTS', value: String(tatum) }] }, { player: 'Luka Doncic', team: 'DAL', stats: [{ stat: 'PTS', value: String(luka) }] }] });
    const S0 = L0(['op2Compare', 'op2Note', 'op2Mark', 'op2Line', 'updateLearn', 'getLearn', 'OP2_GAP'], { settings: { minConf: 60, totalsHigh: false } }); // (the fixture's totals are at 60–84%: 1.57's totals bar off)
    const same = S0.op2Compare(mk(), second('Celtics', 58, 113.5, 108.5), game);
    check('a second reading that says the same: agrees (a side named by its key or its name), the totals level, no line 10+ points less likely', same.agree === true && same.w.p === 58 && same.dTot === 0 && same.dMar === -1 && same.weak === 0 && same.n >= 5 && Object.values(same.rows).every(d => d > -10), same);
    const diff = S0.op2Compare(mk(), second('DAL', 55, 104, 110, 24, 30), game);
    check('one that has the other side winning in a lower game: differs, total −8, margin −12', diff.agree === false && diff.w.team === 'DAL' && diff.dTot === -8 && diff.dMar === -12, diff);
    check('…each line priced by the script on both readings\' numbers: BOS -3.5 and the Over clearly less likely, his points Over too (30 → 24); a team count is left out', diff.rows.T2 <= -15 && diff.rows.T1 <= -10 && diff.rows.P1 <= -10 && diff.rows.T4 === undefined && diff.weak >= 3 && !(diff.rows.P2 <= -10), diff.rows);
    const blended = S0.op2Compare(mk({ pred: { ...mk().pred, claude_points: { away: 116, home: 110 } } }), second('BOS', 60, 116, 110), game);
    check('the first reading\'s score moved by the scoring model after Claude: the second is compared with Claude\'s own, and priced with the same move', blended.dTot === 0 && blended.dMar === 0 && Object.values(blended.rows).length >= 3 && Object.values(blended.rows).every(d => d === 0), blended);
    // the notice and the marks
    const rA = mk({ op2: same }), rD = mk({ op2: diff });
    check('the panel says they agree…', /Second opinion agrees — asked again from the same briefing: Celtics 58% \(first: BOS 60%\) · its total 222 \(0 against the first\) · none of the \d+ lines at your bar is 10\+ points less likely/.test(strip(S0.op2Note(rA))) && !odd(S0.op2Note(rA)), strip(S0.op2Note(rA)));
    check('…or that they differ on who wins, with what that means', /The second opinion differs on who wins — asked again from the same briefing it has DAL 55% \(first: BOS 60%\) · its total 214 \(-8 against the first\) · \d+ of the \d+ lines at your bar are 10\+ points less likely on its numbers \(marked\)\. The same material read twice gave two answers/.test(strip(S0.op2Note(rD))), strip(S0.op2Note(rD)));
    check('…and a card whose line the second reading\'s numbers make 10+ points less likely is marked; the others are not', /2nd opinion -\d+/.test(strip(S0.op2Mark('T2', rD))) && S0.op2Mark('T4', rD) === '' && S0.op2Mark('T2', rA) === '' && S0.op2Mark('T2', mk()) === '');
    // the call itself
    const run = async (settings, out, o = {}) => { const calls = [], store = { settings: { minConf: 60, apiKey: 'sk-ant-test', dailyBudget: 20, ...settings }, 'pred:nba:9': JSON.parse(JSON.stringify(out)), ...(o.store || {}) };
      const S = L0(['op2Run', 'READING_SYSTEM', 'cur'], store, { claude: body => { calls.push(body); return body.stream ? { __sse: sse(o.answer || second('DAL', 55, 104, 110, 24, 30)) } : (o.answer || second('DAL', 55, 104, 110, 24, 30)); } });
      const res = await S.op2Run({ key: 'pred:nba:9', out, briefing: '# GAME\nBOS @ DAL\n# SECTION B\nfacts', sport: 'nba', game, tag: o.tag || null }); await sleep(5);
      return { calls, store, res, S }; };
    const off = await run({}, mk());
    check('off by default: no second call, nothing on the reading', off.calls.length === 0 && off.res === false && !off.store['pred:nba:9'].op2 && /second: false[,} ]/.test(SRC));
    const on = await run({ second: true }, mk());
    check('⚙ on, a deep pre-game reading saved: one more call — the reading\'s own system prompt and the same briefing, nothing of the first answer in it', on.calls.length === 1 && on.calls[0].system === on.S.READING_SYSTEM && /Briefing:\n\n# GAME\nBOS @ DAL\n# SECTION B\nfacts$/.test(on.calls[0].messages[0].content) && !/114|win_probability|Over 215\.5|Tatum/.test(on.calls[0].messages[0].content) && on.calls[0].stream === true, on.calls[0] && String(on.calls[0].messages[0].content).slice(-120));
    check('…its answer held against the first and kept on the saved reading, with what it cost', on.res === true && (op => op && op.agree === false && op.dTot === -8 && op.rows.T2 <= -15 && op.cost > 0)(on.store['pred:nba:9'].op2), on.store['pred:nba:9'].op2);
    check('…counted in today\'s spend under its own tag', (on.store.spendBy && Object.values(on.store.spendBy)[0] && Object.values(on.store.spendBy)[0].second > 0) || /tag: 'second'/.test(SRC), on.store.spendBy);
    for (const [what, st, out, o] of [['a standard reading', { second: true }, mk({ deep: false }), {}], ['an in-game reading', { second: true }, mk({ live: { period: 2 }, kind: 'live' }), {}], ['learning mode\'s own reading', { second: true }, mk(), { tag: 'learn' }]]) {
      const x = await run(st, out, o); check(`never for ${what}`, x.calls.length === 0 && !x.store['pred:nba:9'].op2, x.calls.length); }
    const poor = await run({ second: true, dailyBudget: 0.5 }, mk());
    check('past today\'s budget: not asked — the reading says nothing of a second opinion', poor.calls.length === 0 && poor.store['pred:nba:9'].op2 && poor.store['pred:nba:9'].op2.skip === 'budget' && S0.op2Note(poor.store['pred:nba:9']) === '', poor.store['pred:nba:9'].op2);
    const newer = await run({ second: true }, mk(), { store: {} }); const st3 = { settings: { minConf: 60, apiKey: 'sk-ant-test', dailyBudget: 20, second: true }, 'pred:nba:9': { ...mk(), at: now } };
    { const S = L0(['op2Run'], st3, { claude: body => ({ __sse: sse(second('DAL', 55, 104, 110)) }) }); const res = await S.op2Run({ key: 'pred:nba:9', out: mk(), briefing: 'b', sport: 'nba', game }); await sleep(5);
      check('a reading replaced while the second was being asked is left alone', res === false && !st3['pred:nba:9'].op2 && newer.res === true); }
    const bad = await run({ second: true }, mk(), { answer: { projected_points: { away: 1, home: 2 } } });
    check('an answer without a reading: no second opinion, a line in the problem log', bad.res === false && !bad.store['pred:nba:9'].op2);
    // the learner's record
    const g = won => ({ picks: [{ ref: 'W', type: 'winner', result: won ? 'win' : 'loss', confidence: 60 }, { ref: 'T1', type: 'team', result: 'loss', confidence: 70 }, { ref: 'T2', type: 'team', result: 'loss', confidence: 64 }, { ref: 'T3', type: 'team', result: 'win', confidence: 66 }, { ref: 'P2', type: 'prop', result: 'win', confidence: 67 }], projections: [], misses: [] });
    for (let i = 0; i < 3; i++) S0.updateLearn('nba', 'pre', g(false), mk({ op2: diff, at: now - i * 1000 }), `pred:nba:${700 + i}`, now - i);
    for (let i = 0; i < 2; i++) S0.updateLearn('nba', 'pre', g(true), mk({ op2: same, at: now - 50000 - i * 1000 }), `pred:nba:${710 + i}`, now - 100 - i);
    const O = S0.getLearn('nba').op2;
    check('the learner keeps how shown picks did when the second opinion left them standing and when it priced them lower, and the winner when the two agreed or not', O && O.n === 5 && O.weak.l === 6 && O.weak.w === 0 && O.hold.w === 10 && O.hold.l === 4 && O.wa.w === 2 && O.wd.l === 3, O);
    check('…📈 says it', /Second opinions \(5 readings\): picks it left standing 10-4 \(71%\) · picks it priced 10\+ lower 0-6 \(0%\) · winner when both agreed 2-0 \(100%\) · winner when they differed 0-3 \(0%\)/.test(S0.op2Line(S0.getLearn('nba'))), S0.op2Line(S0.getLearn('nba')));
    check('the second opinion is asked after the reading is saved, never waited on; ⚙ has its switch', /if \(savedOk && kind === 'pre' && !liveG && out\.deep\) \{ try \{ setTimeout\(\(\) => \{ op2Run\(/.test(SRC) && /data-set="second"/.test(SRC));
  }

  // ── 12. with 1.57 (merged under it): the totals bar ───────────────────────────────────────────────────────────────────────────────────
  console.log('\n§12 beside 1.57\'s totals bar');
  { const now = Date.now(), names = { a: ['BOS', 'Celtics', 'Boston Celtics'], h: ['DAL', 'Mavericks', 'Dallas Mavericks'] };
    const T = (market, pick, confidence, team = 'game') => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a' });
    // what if: a total that waits for the drop is priced too
    const rec = { at: now - 30 * 60000, ver: '1.58.0', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names, frac: 1, fracRaw: 1, bar: 60, live: null, start: new Date(now + 3600000).toISOString(),
      pred: { winner: { team: 'BOS', win_probability: 60 }, projected_points: { away: 114, home: 108 }, team_picks: [T('Total Points', 'Over 215.5', 70), T('Spread', 'BOS -3.5', 64, 'BOS'), T('Total Points (1st Half)', 'Under 118.5', 88)], player_props: [], player_projections: [] }, gen: { team: [], props: [] } };
    const S = L0(['wiRows', 'cur', 'sorted'], { settings: { minConf: 60 } });
    Object.assign(S.cur, { key: 'nba:9', sport: 'nba', phase: 'done', preds: { pre: rec, live: null, half: null, live2: null }, data: rec, game: { id: 9, sport: 'nba', status: 'Scheduled', awayTeamId: 1, homeTeamId: 2, awayTeamScore: 0, homeTeamScore: 0, period: 0, dateTime: rec.start }, liveBox: [] });
    const shown = S.sorted(rec.pred.team_picks, 60).show.map(r => r.pick);
    const lo = S.wiRows(rec, { tot: -10, mar: 0, out: [] }), by = Object.fromEntries(lo.rows.map(x => [x.txt, x]));
    check('the totals bar on (1.57\'s default): a total at 70% is no pick — and What if still prices it, marked as waiting, once', !shown.includes('Over 215.5') && by['Total Points: Over 215.5 (waits for the drop)'] && by['Total Points: Over 215.5 (waits for the drop)'].d < -10 && lo.rows.filter(x => /Over 215\.5/.test(x.txt)).length === 1 && !!by['Spread: BOS -3.5'], lo.rows.map(x => [x.txt, Math.round(x.d)]));
    check('…a total at the totals bar is a pick as ever (no mark)', lo.rows.some(x => /Under 118\.5$/.test(x.txt)) && !lo.rows.some(x => /Under 118\.5 \(waits/.test(x.txt)), lo.rows.map(x => x.txt));
    // the backtest pack: what was shown THEN
    const mk = (id, ver) => [`pred:nba:${id}`, { at: now - 5 * 864e5, ver, kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names, bar: 60, frac: 1, fracRaw: 1, live: null, start: new Date(now - 5 * 864e5 + 3600000).toISOString(),
      pred: { winner: { team: 'BOS', win_probability: 61 }, projected_points: { away: 112, home: 108 }, team_picks: [T('Total Points', 'Over 215.5', 78), T('Spread', 'BOS -3.5', 64, 'BOS')], player_props: [], player_projections: [] },
      graded: { at: now - 4 * 864e5, picks: [{ ref: 'T1', type: 'team', result: 'win', confidence: 78 }, { ref: 'T2', type: 'team', result: 'loss', confidence: 64 }] } }];
    const store = { settings: { minConf: 60 } }; for (const [k, v] of [mk(1, '1.56.0'), mk(2, '1.57.0'), mk(3, '1.58.0')]) store[k] = v;
    const B = L0(['btPack', 'sorted'], store), rows = Object.fromEntries(JSON.parse(B.btPack().txt).rows.map(r => [r.ver, Object.fromEntries(r.p.map(p => [p[0], p[6]]))]));
    check('the pack marks a 78% total of a 1.56 reading as shown (it was), of a 1.57 / 1.58 reading as not (the totals bar held it back); the spread either way', rows['1.56.0'].T1 === 1 && rows['1.57.0'].T1 === 0 && rows['1.58.0'].T1 === 0 && rows['1.56.0'].T2 === 1 && rows['1.58.0'].T2 === 1, rows);
    check('…and the panel\'s own bar is as it was afterwards', !B.sorted(store['pred:nba:1'].pred.team_picks, 60).show.some(r => r.pick === 'Over 215.5'));
  }
  done();
})();
