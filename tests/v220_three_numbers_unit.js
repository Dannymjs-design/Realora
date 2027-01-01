// 1.84.33 (R-080, R-082) — three numbers between Claude and the card, counted beside the old steps until they have earned it (the owner,
// Dec 25 2026: "Yes to all eight"; the sixth: "The adjusting steps replaced by three simple numbers"; the plan: beside the old steps first).
//   [1] the fit: made-up records with a known level, slope and pre-game step give them back; few games hold it near nothing; both ways
//   [2] a whole reading (run), the old steps' records full: every number of it is 1.84.31's to the digit, and Edge's; what the three numbers
//       would have said is kept beside it; Claude is sent the same words
//   [3] what is kept beside: 95 at most, a total before the game never lifted, no pre-game step for who wins, cut where the card's was cut
//   [4] counted honestly: Claude's number as it came, each bet once a game, one entry a row, two verdicts by the box, carried rows out
//   [5] the record: a review adds its game, the walk gives the same, an older and smaller look never replaces a newer, the oldest added up
//   [6] the switch: the panel's own rule — 100 games of this version on, (a) the lower log-loss, (b) totals before the game as often as the bar
//       says; else beside, looked at again 50 games later; the panel's own lines after it, by theirs
//   [7] once they have taken over: the card has them, once; the old steps move nothing; the panel's own lines ease over, no step
//   [8] "✓ trusted" from 60 graded picks of 15 games
//   [9] the record is there before the first reading is saved
//   [10] 📈 says it in one line; plain words
// Every record here is made up.   Run: node tests/v220_three_numbers_unit.js   (RP_FILE = another copy of the script: 1.84.31's is wrong on most)
'use strict';
const fs = require('fs'), path = require('path'), { load } = require('./_script'), { gitShow, noHistory } = require('./_git');
const FILE = process.env.RP_FILE || undefined, SRC = require('./_v1790').V18435(fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8')); // (1.84.39, the owner's "Fix them": its three put back in the script — tests/_v1790.js; tests/v221_told_now_unit.js holds them)
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`.slice(0, 900)); };
const part = async (name, fn) => { console.log(`\n── ${name}`); try { return await fn(); } catch (e) { check(`${name}: ran`, false, String(e && e.stack || e).slice(0, 500)); return null; } };
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ').replace(/ ([.,:;)])/g, '$1').trim();
const has = x => new RegExp(`(?:function\\*? |const |let |, )${x}\\b(?: =|\\()`).test(SRC);
const L = (names, store = {}, o = {}) => load(names.filter(x => /\(/.test(x) || has(x.replace(/^~/, ''))), store, { file: FILE, ...o });
const DAY = 864e5, now = Date.now(), lg = c => Math.log(c / (100 - c)), pc = z => 100 / (1 + Math.exp(-z));
/** Made-up chance, the same every run. */
const rng = s => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
const names = { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] }, SET = { settings: { minConf: 60, learn: true, open: true } };
/** A record as storage keeps it, from F = its numbers; ON: they have taken over, OWN: the panel's own lines' too. */
const rec = (F, more = {}) => ({ v: 1, at: now, md: ['m'], ct: [''], g: {}, o: null, ot: 0, f: { v: 1, n: 50, a: 0, b: 1, d: 0, m: {}, ...F }, ...more });
const ON = { sw: { n: 100, gn: 100, on: 1, at: 100 } }, OWN = (g = 0, h = 0) => ({ sw: { n: 100, gn: 100, on: 1, at: 100, own: 1, g0: { g, h } } });
/** A reviewed reading of game i. o.c = the numbers of Over 215.5, BOS -3.5, Tatum over 27.5; o.won(ref) decides. */
const mk = (i, o = {}) => {
  const c = o.c || [76, 66, 72], won = o.won || (() => true), slot = o.slot || '', at = now - (300 - i) * DAY + (o.late || 0);
  const pred = { winner: { team: 'BOS', win_probability: 61 }, projected_points: { away: 112, home: 108 },
    team_picks: [{ market: 'Total Points', pick: 'Over 215.5', confidence: c[0], team: 'game', counts: 'score', reason: 'r', against: 'a', alt_pick: 'Over 210.5', alt_confidence: 86 },
      { market: 'Spread', pick: 'BOS -3.5', confidence: c[1], team: 'BOS', counts: 'score', reason: 'r', against: 'a', alt_pick: 'BOS +1.5', alt_confidence: 84, alt_auto: true },
      { market: 'Moneyline', pick: 'BOS', confidence: 61, team: 'BOS', counts: 'score', own: 'winner', reason: 'r', against: 'a' }],
    player_props: [{ player: 'Jayson Tatum', market: 'Points', pick: 'over', line: 27.5, confidence: c[2], reason: 'r', against: 'a' }], player_projections: [] };
  if (o.pred) o.pred(pred);
  const R = (ref, type, x) => ({ ref, type, result: won(ref) ? 'win' : 'loss', confidence: x }), picks = [R('W', 'winner', 61), R('T1', 'team', c[0]), R('T1A', 'alt', 86), R('T2', 'team', c[1]), R('T2A', 'alt', 84), R('T3', 'team', 61), R('P1', 'prop', c[2])];
  if (o.picks) o.picks(picks);
  return [`pred:nba:${1000 + i}${slot}`, { at, ver: '1.84.33', kind: slot ? 'live' : 'pre', sport: 'nba', names, bar: 60, live: slot ? { period: 2 } : null, start: new Date(at + 3600e3).toISOString(), model: 'claude-sonnet-5-5', pred, ...(o.two ? { two: o.two } : {}), ...(o.mp ? { mp: o.mp } : {}),
    graded: { at: at + 5 * 3600e3, picks, learn: { kind: 'pre' }, learned: 1, ...(o.gen ? { gen: o.gen } : {}) } }];
};

(async () => {
  await part('[1] the fit', () => {
    const S = L(['mpFit', 'mpAt', 'mpFold', 'mpPut', 'MP_SD']); if (!S.mpFit) return check('the three numbers are there (mpFit)', false, 'none');
    /** G games of 30 picks whose truth is a level, a slope and a pre-game step on Claude's numbers. */
    const make = (G, a, b, d, seed = 7, md = () => 'm') => { const r = rng(seed), M = { v: 1, g: {}, md: [], ct: [], o: null, ot: 0 };
      for (let i = 0; i < G; i++) { const rows = [], g = i % 2 ? 'p' : 'c'; for (let j = 0; j < 30; j++) { const c = 52 + Math.floor(r() * 44), p = pc(a + b * lg(c) + (g === 'p' ? d : 0) + (md(i) === 'y' ? 0.5 : 0)) / 100; rows.push({ k: `k${j}`, c, w: r() < p ? 1 : 0, g, cat: 'x' }); } S.mpPut(M, `nba:${i}`, S.mpFold(M, [{ at: i + 1, t: i + 1, md: md(i), rows }])); } return S.mpFit(M); };
    const F = make(900, 0.2, 0.8, -0.4);
    check('900 made-up games with level 0.2, slope 0.8 and a pre-game step of −0.4: it finds them', Math.abs(F.a - 0.2) < 0.1 && Math.abs(F.b - 0.8) < 0.08 && Math.abs(F.d + 0.4) < 0.1 && F.n === 900, F);
    const T = make(900, 0, 1, 0, 11); check('a record that needs nothing gets nothing: 80 stays 79 to 81, before the game and in play', [true, false].every(p => Math.abs(S.mpAt(T, 80, p, 'm') - 80) < 1.6), T);
    const U = make(900, 0.3, 1.2, 0, 13); check('both ways: numbers that came in more often than said go up', S.mpAt(U, 80, false, 'm') > 83, S.mpAt(U, 80, false, 'm'));
    const few = make(12, 0.2, 0.8, -0.9, 5); check('12 games hold it back: the pre-game step is under two thirds of the made-up one', few.d > -0.62 && few.d < 0, few);
    const none = S.mpFit({ v: 1, g: {}, md: [], ct: [] }); check('no games: level 0, slope 1, no step', none.a === 0 && none.b === 1 && none.d === 0 && none.n === 0, none);
    const two = make(900, 0, 1, 0, 17, i => (i % 3 ? 'x' : 'y')); check('another model has an offset of its own, starting at nothing: the one most of the record is of has none', two.m.y > 0.2 && two.m.x == null && S.mpAt(two, 70, false, 'y') > S.mpAt(two, 70, false, 'x'), two);
    check('…a model never seen: no offset', S.mpAt(two, 70, false, 'z') === S.mpAt(two, 70, false, 'x'));
  });

  const F0 = { a: 0.1, b: 1.1, d: -0.4 }, up = c => Math.round(pc(0.1 + 1.1 * lg(c))), dn = c => Math.round(Math.max(50, pc(0.1 - 0.4 + 1.1 * lg(c))));
  /** One reading of a made-up NHL game made by the script's own run(): live or before the game; more: what storage holds; src: another script. */
  const whole = async (live, more = {}, src = null) => {
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value })), G = { id: 501, sport: 'nhl', season: 2026, status: live ? 'inprogress' : 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Bruins' }, homeTeam: { id: 2, key: 'TOR', name: 'Maple Leafs' }, dateTime: new Date(now + (live ? -70 : 90) * 60000).toISOString(), ...(live ? { period: 1, periodName: '1st', timeRemainingMinutes: 12, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 } : {}) };
    const box = live ? { playerBoxScores: [], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 0, homeTeamScore: 0 }], teamBoxScores: [{ teamId: 1, statValues: sv({ sog: 5, hits: 4, pim: 0 }) }, { teamId: 2, statValues: sv({ sog: 6, hits: 3, pim: 0 }) }] }, stats: { injuries: [] } } : { playerBoxScores: [], gameBoxScore: null, stats: { injuries: [] } };
    const read = { summary: 's', winner: { team: 'BOS', win_probability: 71, projected_score: 'BOS 4 - TOR 3' }, projected_points: { away: 3.6, home: 2.4 }, period_points: [], team_stats: [], market_reads: [], key_factors: ['x'], risks: ['y'], poll_picks: [],
      player_projections: [{ player: 'David Pastrnak', team: 'BOS', minutes: 20, points: null, stats: [{ stat: 'Shots', projection: 4.2, low: 2, high: 7 }] }] };
    const pick = (market, p, team, c, counts = 'score') => ({ market, pick: p, confidence: c, team, counts, reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }), picks = { team_picks: [pick('Total Goals', 'Over 4.5', 'game', 72), pick('Total Goals', 'Under 8.5', 'game', 87), pick('Puck Line', 'TOR +1.5', 'TOR', 74), pick('Moneyline', 'BOS', 'BOS', 71)], player_props: [{ player: 'David Pastrnak', market: 'Shots on Goal', pick: 'over', line: '2.5', confidence: 76, projection: 4.2, range_low: 2, range_high: 7, reason: 'r', against: 'a', risk: 'x', risk_clear: 70 }] };
    const st = { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, saver: false }, ...JSON.parse(JSON.stringify(more)) }, sent = []; let c = 0;
    const f = async url => { const p = new URL(url).pathname; return { status: 200, ok: true, headers: { get: () => null }, json: async () => (/\/light$/.test(p) ? { game: { ...G } } : /\/stats$/.test(p) ? box : /\/players$/.test(p) ? { players: [] } : /^\/teams\/\d+\/sport\/\w+$/.test(p) ? { team: p.split('/')[2] === '1' ? G.awayTeam : G.homeTeam } : {}) }; };
    const claude = b => { sent.push(JSON.stringify(b)); return JSON.parse(JSON.stringify(++c === 1 ? read : /team_picks/.test(JSON.stringify((b.output_config || b.output_format || b).format || b)) ? picks : read)); };
    const R = L(['run', 'cur', 'wrappedFetch', 'edgeSummary', 'VER'], st, { fetch: f, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))), claude, src: (src || SRC).replace('savedAt = madeAt || Date.now();', `savedAt = madeAt || ${now};`) }); // (one moment for every build: the combos' draws are seeded by it)
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(R.cur, { key: 'nhl:501', gameId: 501, sport: 'nhl', watch: { id: 501, sport: 'nhl' }, preds: { pre: null, live: null, half: null, live2: null } });
    await R.run(!live); const r = st[live ? 'pred:nhl:501:live' : 'pred:nhl:501']; let edge = null; try { edge = JSON.stringify(R.edgeSummary(r, live ? 'pred:nhl:501:live' : 'pred:nhl:501')); } catch (e) { edge = String(e); }
    return { r, sent, st, edge };
  };
  // the old steps' records, each with something to correct: the bands by kind of market, the safer lines' bands, the panel's own lines', the pre-game shrink, the off-script shift
  const OLD = (() => { const S = L(['calibBucket', 'CALIB_V', 'emptyLearn', 'osEmpty', 'osPut']); if (!S.emptyLearn) return {}; const T = (won, k = {}) => { for (const c of [52, 57, 62, 67, 72, 77, 82, 87, 92]) k[S.calibBucket(c)] = { n: 80, hit: Math.round(0.8 * c * 0.8), won: Math.round(80 * won * c / 100), sum: 80 * c, g: 30 }; return k; }, lr = { ...S.emptyLearn(), games: 40, calibV: S.CALIB_V, calib: T(0.85), calibScript: T(0.85), calibBy: {}, gen: { pre: { w: 400, l: 200, p: 0, bands: T(0.85) }, live: { w: 400, l: 200, p: 0, bands: T(0.85) }, cal: { pre: { '*': T(0.85) }, live: { '*': T(0.85) } } } };
    const os = S.osEmpty(); for (let i = 0; i < 40; i++) S.osPut(os, { sp: 'nhl', rows: Array.from({ length: 10 }, (_, j) => [75, j < 5 ? 1 : 0, 1, j < 5 ? 1 : 0]) });
    return { 'learn:nhl': lr, offscript: os, preshrink: { r: 60, b: { 70: { n: 300, sum: 300 * 74, hit: 180 }, 80: { n: 100, sum: 8400, hit: 70 } } }, 'l2:nhl': { v: 3, f: { near: { n: 200, s: 200 * 93, w: 150, g: 60, b: { 9: { n: 200, s: 200 * 93, w: 150, g: 60 } } } } } }; })();
  let RL = null, RP = null;
  await part('[2] a whole reading: the old steps make every number', async () => {
    const BASE = 'a843998', src0 = gitShow(BASE), cut = s => [s.indexOf('  const SGP_MV = '), s.indexOf('  function sgpBits(')], src = src0 && (() => { const [i, j] = cut(src0), [k, l] = cut(SRC); return i > 0 && j > i && k > 0 && l > k ? src0.slice(0, i) + SRC.slice(k, l) + src0.slice(j) : src0; })(); /* (the combos' simulation the build's own in both: how its numbers hang together is R-065's, tests/sgp_links_unit.js — the off-script mark reads it too) */ if (!src) return noHistory(check, BASE, 'the numbers of a reading against 1.84.31');
    const strip = r => { const x = JSON.parse(JSON.stringify(r || {})); for (const k of ['at', 'ver', 'cost', 'two', 'wn' /* (1.84.57: whose number was whose, kept beside) */, 'ms', 'readAt', 'nr' /* (1.84.45, R-024: 2, made with one row for two lines that win together) */]) delete x[k]; delete x.nq; /* (R-066: the mark of a reading whose questionable players are no legs; no number) */ return JSON.stringify(x).replace(/"at":\d{13}/g, '"at":0'); };
    for (const live of [false, true]) {
      const w = live ? 'in play' : 'before the game', A = await whole(live, OLD, src), B = await whole(live, { ...OLD, mapfit: rec({ ...F0, n: 60, s: [-0.4, 40], g: [-0.5, 40], h: [0.5, 40] }) });
      if (live) RL = B; else RP = B; const T = A.r && A.r.pred.team_picks, moved = T ? T.filter(t => +t.raw_confidence > 0 && +t.raw_confidence !== +t.confidence || t.ps0 != null).length : 0;
      check(`${w}: the old steps do move numbers here (${moved} team picks; the panel's own lines ${A.r && A.r.gen ? A.r.gen.team.concat(A.r.gen.props || []).filter(t => t.own_cal).length : 0})`, moved >= 2 && A.r.gen.team.concat(A.r.gen.props || []).some(t => t.own_cal), T);
      check(`${w}: the whole reading as saved — picks, safer lines, the winner, the panel's own lines, its combos, the 90+ stamp — is 1.84.31's to the digit, but for what is kept beside`, !!A.r && !!B.r && strip(A.r) === strip(B.r), (() => { const a = strip(A.r), b = strip(B.r); let i = 0; while (i < a.length && a[i] === b[i]) i++; return [a.slice(i - 150, i + 90), b.slice(i - 150, i + 90)]; })());
      check(`${w}: Edge is sent the same`, !!A.edge && A.edge.length > 40 && A.edge.replace(/1\.84\.\d+|\d{13}|\d{4}-\d\d-\d\dT[\d:.]+Z/g, '') === B.edge.replace(/,"players":\[\[.*?\}\]\](?=[,}])/, '') /* (1.96.0: the players' own projections go with it — tests/v309_bridge_unit.js) */.replace(/1\.84\.\d+|\d{13}|\d{4}-\d\d-\d\dT[\d:.]+Z/g, ''), [A.edge, B.edge]);
      check(`${w}: Claude is sent the same words`, A.sent.length === B.sent.length && A.sent.length >= 2 && A.sent.every((x, j) => x === B.sent[j]), [A.sent.length, B.sent.length, A.sent.findIndex((x, j) => x !== B.sent[j])]);
      const two = B.r && B.r.two, i = B.r ? B.r.pred.team_picks.findIndex(t => t.pick === 'TOR +1.5') : -1, P = B.r && B.r.pred;
      check(`${w}: beside it Claude's 74, the card's number and the three numbers' ${live ? up(74) : dn(74)}; the winner's too; nothing of it in the reading itself`, !!two && two.T[i][0] === 74 && two.T[i][1] === Math.round(P.team_picks[i].confidence) && (two.T[i][4] === (live ? up(74) : dn(74)) || two.T[i][4] === two.T[i][1]) && two.W[0] === 71 && two.W[4] === up(71) && two.f.n === 60 && !two.on && !('two' in P), two);
    }
  });

  await part('[3] what is kept beside', () => {
    const S = L(['twoTake', 'twoMark', 'twoKeep', 'mpCard'], { ...SET, mapfit: rec({ a: 0.6, b: 1.2, d: -0.2, s: [-0.5, 40] }) }); if (!S.twoMark) return check('twoMark', false, 'none');
    const T = (c, pre, k = {}) => Math.round(Math.max(50, Math.min(97, pc(k.s ? lg(c) - 0.5 : 0.6 + (pre && !k.who ? -0.2 : 0) + 1.2 * lg(c)))));
    const go = (pre, late, step = () => {}, end = () => {}) => { const p = mk(1, { c: [80, 81, 72] })[1].pred, W = S.twoTake(p); step(p); S.twoMark(p, W, 'o'); S.twoMark(p, W, 's'); p.team_picks[1].alt_confidence = 82; S.twoMark(p, W, 't'); end(p); return [S.twoKeep(p, W, { pre, late, md: 'm' }), p]; };
    const [a] = go(false, false);
    check('in play: a row is Claude\'s, shown, its safer line\'s, shown, the three numbers\', the safer line\'s; the panel\'s own row has none', JSON.stringify(a.T[0]) === JSON.stringify([80, 80, 86, 86, T(80), T(86)]) && a.T[0][4] > 80 && a.T[2][0] === null && a.T[2][4] === null && JSON.stringify(a.W) === JSON.stringify([61, 61, null, null, T(61, false, { who: 1 }), null]), a);
    check('…the script\'s safer line by its own offset: made at 84, shown at 82, 77 beside', JSON.stringify(a.T[1].slice(2)) === JSON.stringify([84, 82, T(81), T(84, false, { s: 1 })]) && a.T[1][5] < 82, a.T[1]);
    const [b] = go(true, false); check('before the game a total is never lifted: 80 stays 80 and its safer 86 stays 86, though the curve says more; a spread and a prop may rise', T(80, true) > 80 && b.T[0][4] === 80 && b.T[0][5] === 86 && b.T[1][4] === T(81, true) && b.T[1][4] > 81 && b.P[0][4] === T(72, true), b.T);
    const hi = S.mpCard({ a: 0.6, b: 1.2, d: 0, m: {} }, 96, { pre: false, md: 'm' }), lt = S.mpCard({ a: 0.6, b: 1.2, d: 0, m: {} }, 96, { pre: false, late: true, md: 'm' }); check('95 at most while there is game left, as on the card; with hardly any left up to 97', hi === 95 && lt === 97, [hi, lt]);
    const [c, p] = go(false, false, q => { q.team_picks[1].confidence = 76; }, q => { q.team_picks[1].confidence = 70; }); check('the old steps said 76 and a later step cut it to 70: the three numbers\' is cut to 70 as well', JSON.stringify(c.T[1].slice(0, 2)) === '[81,70]' && c.T[1][4] === 70 && p.team_picks[1].confidence === 70, c.T[1]);
    const [d] = go(false, false, q => { q.team_picks[1].confidence = 76; }, q => { q.team_picks[1].confidence = 98; }); check('…a later step that set it (a player gone): both have that number', d.T[1][4] === 98, d.T[1]);
    const nine = L(['twoTake', 'twoMark', 'twoKeep'], { ...SET, mapfit: rec({ ...F0, n: 9 }) }), q = mk(1)[1].pred, k9 = nine.twoKeep(q, nine.twoTake(q), {}); check('under 10 graded games there are no three numbers yet: Claude\'s and the shown one alone', k9.T[0][0] === 76 && k9.T[0][4] === null && !k9.f, k9);
    const off = L(['twoTake', 'twoKeep'], { settings: { minConf: 60, learn: false }, mapfit: rec(F0) }), k0 = off.twoKeep(q, off.twoTake(q), {}); check('⚙ "Learn" off: the same', k0.T[0][4] === null && !k0.f, k0);
  });

  await part('[4] counted honestly', () => {
    const S = L(['mpRead', 'mpFold', 'twoTake', 'twoMark', 'twoKeep', 'gradedPick', 'refMap'], { ...SET, mapfit: rec(F0) }); if (!S.mpRead) return check('mpRead', false, 'none');
    const nw = () => ({ v: 1, g: {}, md: [], ct: [], o: null, ot: 0 }), count = s => (s.match(/.{7}/g) || []).map(x => [x[0], +x.slice(4, 6), +x[6]]);
    const [k, r] = mk(1, { won: ref => ref !== 'P1' }), R = S.mpRead(k, r), rows = R.rows.map(e => [e.g, e.c, e.w]);
    check('one entry a row, at the line the panel showed: the total (76, under the totals bar) by its safer line\'s 86 alone, the spread, the prop, and who wins once', rows.length === 4 && rows.filter(x => x[1] === 86).length === 1 && !rows.some(x => x[1] === 76 || x[1] === 84) && rows.filter(x => x[1] === 61).length === 1, rows);
    check('…who wins under "no step", the others under "before the game"', R.rows.find(e => e.c === 61).g === 'c' && R.rows.filter(e => e.g === 'p').length === 3, rows);
    // Claude said 81; a later step cut it to 70 and kept only its own mark: the record has 81, and the number shown beside it
    const p = mk(2, { c: [76, 81, 72] })[1].pred, W = S.twoTake(p); S.twoMark(p, W, 'o'); S.twoMark(p, W, 's'); S.twoMark(p, W, 't'); p.team_picks[1].confidence = 70; const two = S.twoKeep(p, W, { pre: true, md: 'm' });
    check('both numbers kept for every pick, beside the reading: Claude\'s 81 and the 70 on the card; the panel\'s own row has none of Claude\'s', JSON.stringify(two.T[1].slice(0, 4)) === '[81,70,84,84]' && JSON.stringify(two.T[0].slice(0, 4)) === '[76,76,86,86]' && two.T[2][0] === null && JSON.stringify(two.W.slice(0, 2)) === '[61,61]', two);
    const [k2, r2] = mk(2, { c: [76, 70, 72], two }); check('…and the record is Claude\'s 81, not the 70 a later cut left', S.mpRead(k2, r2).rows.some(e => e.c === 81) && !S.mpRead(k2, r2).rows.some(e => e.c === 70), S.mpRead(k2, r2).rows);
    check('…a reading from before 1.84.33 (no such note) is read as before: its raw number', S.mpRead(...mk(3, { c: [76, 70, 72], pred: q => { q.team_picks[1].raw_confidence = 79; } })).rows.some(e => e.c === 79));
    const d = mk(4, { picks: L0 => { L0[3].result = 'win'; L0[3].disputed = { box: 'loss', review: 'win' }; } }); check('two verdicts: the final box\'s counts', S.mpRead(...d).rows.find(e => e.c === 66).w === 0, S.mpRead(...d).rows);
    check('a push or a void counts nothing', S.mpRead(...mk(5, { picks: L0 => { L0[1].result = 'push'; L0[2].result = 'void'; L0[6].result = 'void'; } })).rows.length === 2);
    check('a kept earlier pick is counted where it was picked', !S.mpRead(...mk(6, { pred: q => { q.player_props[0].own = 'carry'; } })).rows.some(e => e.c === 72));
    check('a review set aside, or none: nothing', S.mpRead(mk(7)[0], { ...mk(7)[1], graded: { ...mk(7)[1].graded, void: 1 } }) === null && S.mpRead(mk(7)[0], { ...mk(7)[1], graded: null }) === null);
    // 1.84.45 (R-024): Moneyline BOS 61 and Spread BOS -0.5 74 are one bet on two rows. A reading that shows them as one row (`nr` 2) files one, the row it showed;
    //  an older one of the same game is folded with it; a game of older readings alone is counted as it was
    { const half = q => { q.team_picks[1] = { ...q.team_picks[1], pick: 'BOS -0.5', confidence: 74, alt_pick: '', alt_confidence: 0, alt_auto: false }; delete q.team_picks[2].own; }, drop = L0 => { L0.splice(4, 1); L0[4].confidence = 61; }, g = (slot, nr, late) => { const [k0, r0] = mk(20, { c: [76, 74, 72], slot, late, pred: half, picks: drop }); return S.mpRead(k0, { ...r0, nr }); };
      const N = L0 => count(S.mpFold(nw(), L0.filter(Boolean))[2]).filter(x => x[1] === 74 || x[1] === 61).map(x => x[1]), one = N([g('', 2, 0)]), mix = N([g('', 1, 0), g(':half', 2, 7200e3)]), two2 = N([g('', 1, 0), g(':half', 1, 7200e3)]);
      check('Moneyline and −0.5 on one card file one entry, the row shown; with an older reading of the game still one; older readings alone as before, two', JSON.stringify([one, mix, two2]) === '[[74],[74],[74,61]]', [one, mix, two2]); }
    // three readings of one game name the same BOS -3.5 at 66, 81 and 90
    const G = [mk(8, { won: () => false }), mk(8, { slot: ':live', late: 2 * 3600e3, c: [76, 81, 72], won: () => false }), mk(8, { slot: ':half', late: 3 * 3600e3, c: [76, 90, 72], won: () => false })].map(x => S.mpRead(...x)), line = S.mpFold(nw(), G);
    const X = S.mpRead(k2, r2), x81 = X.rows.find(e => e.c === 81); check('…with it, for the switch: the shown 70 and the three numbers\' beside', x81 && JSON.stringify(x81.x) === JSON.stringify([70, two.T[1][4]]) && S.mpFold(nw(), [X])[3][0] === X.rows.filter(e => e.x).length && S.mpRead(...mk(3)).rows.every(e => !e.x), x81);
    check('…a reading they made themselves is not counted beside', S.mpRead(k2, { ...r2, two: { ...two, on: 1 } }).rows.every(e => !e.x) && !S.mpRead(k2, { ...r2, two: { ...two, on: 1 } }).tots);
    check('the old steps\' own records are fed as they were: the number a pick kept, never the note', S.gradedPick(S.refMap(r2.pred), { ref: 'T2' }).conf === 70 && S.gradedPick(S.refMap(r2.pred), { ref: 'T2' }, r2.two).conf === 81);
    check('a bet named by three readings of a game counts once, at the number it was first given', count(line[2]).length === 4 && count(line[2]).filter(x => x[1] === 66).length === 1 && !count(line[2]).some(x => x[1] === 81 || x[1] === 90) && line[1] === 3, line);
  });

  await part('[5] the record', () => {
    const store = { ...SET }; for (let i = 0; i < 30; i++) { const [k, r] = mk(i, { won: ref => (i + ref.length) % 4 !== 0 }); store[k] = r; if (i % 3 === 0) { const [k2, r2] = mk(i, { slot: ':live', late: 2 * 3600e3, c: [80, 70, 74], won: ref => (i + ref.length) % 4 !== 0 }); store[k2] = r2; } }
    const S = L(['mpNote', 'mpWalk', 'mpDone', 'mpGet', 'mpSums', 'mpPut', 'mpSave', 'mpFit', 'mpNew', 'storeFam'], store); if (!S.mpNote) return check('mpNote', false, 'none');
    const M = new Map(); for (const k of Object.keys(store).filter(x => /^pred:/.test(x))) S.mpWalk(M, k, store[k]); S.mpDone(M); const A = JSON.parse(JSON.stringify(store.mapfit));
    check('the walk: a line a game (30 games of 40 readings), and the numbers', Object.keys(A.g).length === 30 && A.f.n === 30 && A.g['nba:1000'][1] === 2 && A.at > 0, A.f);
    delete store.mapfit; for (let i = 0; i < 30; i++) S.mpNote(`pred:nba:${1000 + i}`); const B = store.mapfit;
    check('…a review at a time gives the same numbers', B.f.a === A.f.a && B.f.b === A.f.b && B.f.d === A.f.d && B.f.n === 30, [A.f, B.f]);
    const X = JSON.parse(JSON.stringify(A)); S.mpPut(X, 'nba:1000', [1, 1, '']); check('a look at fewer of a game\'s readings never replaces a fuller one', X.g['nba:1000'][1] === 2);
    X.g['nba:1001'][3] = [4, 2, 1.9, 0, 0, 0, 0, 0, 0]; S.mpPut(X, 'nba:1001', [1, 1, 'c001701']); check('…what was counted beside stays when a later look at the game has none of it', JSON.stringify(X.g['nba:1001'].slice(2)) === JSON.stringify(['c001701', [4, 2, 1.9, 0, 0, 0, 0, 0, 0]]), X.g['nba:1001']);
    // past 200 games the oldest are added up: the same sums, nothing counted twice
    const N = { v: 1, at: now, md: ['m'], ct: ['', 'spread'], g: {}, o: null, ot: 0 }; for (let i = 0; i < 230; i++) N.g[`nba:${i}`] = [now - (400 - i) * DAY, 1, `c001${70 + (i % 9)}${i % 4 ? 1 : 0}p0017${i % 9}${i % 3 ? 1 : 0}`];
    const f0 = S.mpFit(N); S.mpSave(N); const f1 = store.mapfit.f;
    check('the newest 200 games stay a line each, the older are added up: the same numbers', Object.keys(N.g).length === 200 && !!N.o && Math.abs(f0.a - f1.a) < 1e-3 && Math.abs(f0.b - f1.b) < 1e-3 && f1.n === 230, [f0, f1]);
    S.mpPut(N, 'nba:3', [now - 397 * DAY, 1, 'c001701']); check('…and a game already added up is not taken again', !N.g['nba:3']);
    check('📈\'s storage list knows its key', S.storeFam ? S.storeFam('mapfit') === S.storeFam('recx') : false);
    check('it holds numbers, the kinds of market and the model\'s name: no team, player, line or key', !/BOS|Celtics|Tatum|215\.5|27\.5|sk-/.test(JSON.stringify(A)), JSON.stringify(A).slice(0, 300));
  });

  await part('[6] the switch', () => {
    const S = L(['mpLook', 'mpSums', 'mpSave', 'mpFold', 'mpRead', 'twoTake', 'twoMark', 'twoKeep', 'MP_LOOK', 'MP_AGAIN', 'MP_TOTS'], { ...SET, mapfit: rec(F0) }); if (!S.mpLook) return check('mpLook', false, 'none');
    check('the rule\'s numbers, written before any of its games: 100 games, again 50 later, 20 totals at least', S.MP_LOOK === 100 && S.MP_AGAIN === 50 && S.MP_TOTS === 20);
    /** G games counted beside, each 5 bets: log-loss shown / three a game, t totals named of which w came in at a bar of 85. */
    const M = (G, was, nu, t = 1, w = i => (i % 10 ? 1 : 0), gen = null) => { const g = {}; for (let i = 0; i < G; i++) g[`nba:${i}`] = [now - i * 1e6, 1, 'c001701', [5, was, nu, t, t ? w(i) : 0, 85 * t, ...(gen ? [30, ...gen] : [0, 0, 0])]]; return { v: 1, md: ['m'], ct: ['', 'x'], g, o: null, ot: 0 }; };
    const at = (m, sw) => { if (sw) m.sw = sw; S.mpLook(m); return m.sw; };
    check('99 games, however good: beside', !at(M(99, 2.5, 2)).on && at(M(99, 2.5, 2)).n === 100);
    const y = at(M(100, 2.5, 2.4)); check('100 games, the lower log-loss, 90 of 100 totals in for a bar of 85: the three numbers take over, by themselves', y.on > 0 && y.at === 100, y);
    const a = at(M(100, 2.4, 2.4)); check('(a) no lower log-loss: beside, and the next look at 150', !a.on && a.n === 150 && a.no === 1, a);
    const b = at(M(100, 2.5, 2, 1, i => (i % 5 ? 1 : 0))); check('(b) the totals came in 80 of 100 for a bar of 85: beside, however much truer the rest', !b.on && b.n === 150, b);
    const c = at(M(100, 2.5, 2, 1, i => (i % 100 < 85 ? 1 : 0))); check('…exactly as often as the bar says is enough', c.on > 0, c);
    const few = M(100, 2.5, 2); Object.values(few.g).forEach((x, i) => { if (i > 18) x[3][3] = x[3][4] = x[3][5] = 0; }); check('…19 totals say nothing yet: beside', !at(few).on);
    const st = { n: 150, gn: 100, no: 1 }; check('149 games: no look in between; 150: looked at again, on all of them', !at(M(149, 2.5, 2), { ...st }).on && at(M(150, 2.5, 2), { ...st }).on > 0);
    const jump = at(M(163, 2.4, 2.5)); check('a look that comes late (163 at once) waits for 200', jump.n === 200 && jump.no === 1, jump);
    const old = M(180, 0, 0); for (const x of Object.values(old.g)) x.length = 3; check('games read before this version count for the fit and never for the switch', !at(old).on && at(old).n === 100 && S.mpSums(old).x[9] === 0 && S.mpSums(old).n.c === 180);
    const back = at(M(200, 2, 2.9, 1, () => 0), { n: 100, gn: 100, on: 5, at: 100 }); check('taken over once, it stays', back.on === 5);
    const o1 = at(M(100, 2.5, 2.4, 1, i => (i % 10 ? 1 : 0), [17, 16])), o2 = at(M(100, 2.5, 2.4, 1, i => (i % 10 ? 1 : 0), [16, 17])), o3 = at(M(100, 2.5, 2.6, 1, i => (i % 10 ? 1 : 0), [17, 16])); check('the panel\'s own lines: only after the three numbers, by (a) on their own games', o1.own > 0 && !o2.own && o2.on > 0 && o2.gn === 150 && !o3.own && !o3.on, [o1, o2, o3]);
    const store = { ...SET }, S2 = L(['mpSave', 'mpOn'], store); store.mapfit = M(100, 2.5, 2.4); const m = store.mapfit; S2.mpSave(m); check('a review that brings the 100th game does it on the spot', store.mapfit.sw.on > 0 && S2.mpOn() === true);
    // (b)'s totals: the main line at the bar, else its safer one; only before the game
    const tot = (c0, a0, won, slot = '') => { const [k, r] = mk(9, { c: [c0, 66, 72], won: ref => won.includes(ref), slot, pred: q => { q.team_picks[0].alt_confidence = a0; } }), W = S.twoTake(r.pred); S.twoMark(r.pred, W, 'o'); const Z = L(['twoKeep', 'mpRead', 'twoTake', 'twoMark'], { ...SET, mapfit: rec({ a: 0, b: 1, d: 0 }) }); r.two = Z.twoKeep(r.pred, W, { pre: !slot, md: 'm' }); r.tb = 85; return Z.mpRead(k, r); };
    check('a total before the game: the main line at 86 is the one named (lost), not its safer line', JSON.stringify(tot(86, 92, ['T1A']).tots) === '[1,0,85]', tot(86, 92, ['T1A']).tots);
    check('…at 80 its safer line at 88 is (won); both under the bar: none', JSON.stringify(tot(80, 88, ['T1A']).tots) === '[1,1,85]' && JSON.stringify(tot(80, 84, ['T1A']).tots) === '[0,0,0]', tot(80, 88, ['T1A']).tots);
    check('…in play none is counted', !tot(86, 92, ['T1A'], ':live').tots);
  });

  await part('[7] once they have taken over', async () => {
    const S = L(['mpApply', 'mpAlts', 'mpOn', 'MP_EASE'], { ...SET, mapfit: rec(F0, ON) }); if (!S.mpOn) return check('mpOn', false, 'none');
    const p = mk(1)[1].pred; p.team_picks.push({ market: 'Moneyline', pick: 'BOS', confidence: 64, team: 'BOS', counts: 'score', reason: 'r', against: 'a' });
    p.player_props.push({ player: 'Jaylen Brown', market: 'Points', pick: 'over', line: 20.5, confidence: 71, alt_line: 'over 17.5', alt_confidence: 84, own: 'carry' });
    S.mpApply(p, { pre: true, md: 'm' }); const t = p.team_picks;
    check('before the game: 76, 66 and 72 go through level, slope and the pre-game step; each keeps Claude\'s number', t[0].confidence === dn(76) && t[1].confidence === dn(66) && p.player_props[0].confidence === dn(72) && t[0].raw_confidence === 76, [t[0].confidence, t[1].confidence, p.player_props[0].confidence, dn(76), dn(66), dn(72)]);
    check('…who wins takes no pre-game step; the panel\'s safer line, its who-wins row and a kept earlier pick stay', p.winner.win_probability === up(61) && t[3].confidence === up(64) && t[1].alt_confidence === 84 && t[2].confidence === 61 && p.player_props[1].confidence === 71 && p.player_props[1].alt_confidence === 84, [p.winner, t]);
    const was = JSON.stringify(p); S.mpApply(p, { pre: true, md: 'm' }); check('…asked twice it moves once', JSON.stringify(p) === was);
    const H = L(['mpApply', 'mpAlts'], { ...SET, mapfit: rec({ a: 0.6, b: 1.2, d: 0, s: [0.6, 40] }, ON) }), h = mk(1)[1].pred; h.team_picks[0].alt_auto = true; H.mpApply(h, { pre: true, md: 'm' }); H.mpAlts(h, { pre: true, md: 'm' });
    check('before the game a total is never lifted, nor its safer line; a spread is, and in play a total too', h.team_picks[0].confidence === 76 && h.team_picks[0].alt_confidence === 86 && h.team_picks[1].confidence > 66 && h.team_picks[1].alt_confidence > 84 && (() => { const q = mk(1)[1].pred; H.mpApply(q, { pre: false, md: 'm' }); return q.team_picks[0].confidence > 76; })(), h.team_picks);
    const off = L(['mpOn'], { settings: { minConf: 60, learn: false }, mapfit: rec(F0, ON) }).mpOn(), nine = L(['mpOn'], { ...SET, mapfit: rec({ ...F0, n: 9 }, ON) }).mpOn(), not = L(['mpOn'], { ...SET, mapfit: rec(F0) }).mpOn(); check('⚙ "Learn" off, or no record to stand on: the old steps\' road (which move nothing then either)', off === false && nine === false && not === false);
    // a whole reading: the old steps' records full, and none of them moves a number
    for (const live of [false, true]) { const B = await whole(live, { ...OLD, mapfit: rec({ ...F0, n: 160 }, ON) }), R0 = live ? RL : RP, T = B.r && B.r.pred.team_picks, x = T && T.find(q => q.pick === 'TOR +1.5'), two = B.r && B.r.two;
      check(`${live ? 'in play' : 'before the game'}, by run(): Claude's 74 is ${live ? up(74) : dn(74)} on the card, once — no band, no shrink, no off-script shift`, !!x && x.raw_confidence === 74 && x.confidence === (live ? up(74) : dn(74)) && x.ps0 == null && x.os0 == null && B.r.pred.winner.win_probability === up(71) && two.on === 1 && two.T[T.indexOf(x)][0] === 74, [x, two]);
      const keys = e => JSON.stringify((function k(o) { return o && typeof o === 'object' && !Array.isArray(o) ? Object.keys(o).sort().map(q => [q, k(o[q])]) : 0; })(JSON.parse(e))); check('…Edge gets the same fields, the winner\'s chance as on the card', !!R0 && keys(B.edge) === keys(R0.edge) && B.edge.includes(String(up(71))), [B.edge, R0 && R0.edge]);
      check('…Claude is sent the same words', !!R0 && B.sent.length === R0.sent.length && B.sent.every((q, j) => q === R0.sent[j])); }
    const near = L(['nearStamp', 'osRule'], { ...SET, 'l2:nba': { v: 3, f: { near: { n: 200, s: 200 * 93, w: 150, g: 60, b: { 9: { n: 200, s: 200 * 93, w: 150, g: 60 } } } } }, mapfit: rec(F0, ON) }); check('…the line at 90% stays 90 for a new reading', JSON.stringify(near.nearStamp('nba')).indexOf('-') < 0 && (R => near.osRule('nhl', R).shift)(OLD.offscript) === 0, near.nearStamp('nba'));
    // the panel's own lines: 85 as priced, 73 by the old correction, 81 by their own offset
    const Lx = (n, o = {}) => L(['mpEase'], { ...SET, mapfit: rec({ g: [lg(81) - lg(85), n], h: [0.4, n] }, o.on ? ON : OWN(100, 100)) }).mpEase, seq = Array.from({ length: 41 }, (_, i) => { const v = Lx(100 + i)('g', 85, 73, false); return v == null ? 73 : v; }), steps = seq.slice(1).map((v, i) => v - seq[i]);
    check('the panel\'s own lines: their old correction (73) the day they take over, their own offset (81) 30 games later, and never more than a third of a point a game on the way', seq[0] === 73 && Math.abs(seq[30] - 81) < 1e-6 && Math.abs(seq[40] - 81) < 1e-6 && Math.max(...steps) < 0.34 && Math.min(...steps) > -1e-9 && S.MP_EASE === 30, seq.map(v => +v.toFixed(1)));
    check('…before theirs have taken over: the old correction', Lx(200, { on: 1 })('g', 85, 73, false) === null);
    check('…a total before the game is never lifted', L(['mpEase'], { ...SET, mapfit: rec({ g: [0.4, 200] }, OWN()) }).mpEase('g', 80, 80, true) === 80 && L(['mpEase'], { ...SET, mapfit: rec({ g: [0.4, 200] }, OWN()) }).mpEase('g', 80, 80, false) > 84);
    const T = L(['mpRead', 'mpFold']), gen = live => ({ live, rows: [{ k: 's', kind: 'score:total', c: 70, c0: 78, done: 'won' }, { k: 's', kind: 'score:spread', c: 66, done: 'lost' }, { k: 'p', c: 60, done: 'void' }] }), two = f => ({ v: 2, T: [], P: [], f: { n: 40, g: f } });
    const old = T.mpRead(...mk(1, { gen: gen(0) })), nu = T.mpRead(...mk(1, { gen: gen(0), two: two([0.4, 14]) })), nu2 = T.mpRead(...mk(1, { gen: gen(0), two: two([0.4, 15]) })), ll = (c, w) => -Math.log(w ? c / 100 : 1 - c / 100), n66 = pc(lg(66) + 0.4);
    check('they are counted from readings of this version on, at the number before their correction; for the switch once their offset stands on 15 games — a total before the game not lifted there either', old.gen === null && JSON.stringify(nu.gen.rows) === '[[78,1],[66,0]]' && !nu.gen.x && nu2.gen.x[0] === 2 && Math.abs(nu2.gen.x[1] - ll(70, 1) - ll(66, 0)) < 1e-6 && Math.abs(nu2.gen.x[2] - ll(78, 1) - ll(n66, 0)) < 1e-6, [nu.gen, nu2.gen]);
  });

  await part('[8] "✓ trusted"', () => {
    const line = (games, per, w) => { const g = {}; for (let i = 0; i < games; i++) g[`nba:${i}`] = [now - (i + 1) * DAY, 1, Array.from({ length: per }, (_, j) => `p001${76}${(i * per + j) % 100 < w ? 1 : 0}`).join('')]; return g; };
    const t = (games, per, w) => { const S = L(['tmBadge', 'cur'], { ...SET, mapfit: rec({}, { ct: ['', 'props over'], g: line(games, per, w) }) }); return S.tmBadge ? S.tmBadge(mk(1)[1].pred.player_props[0], true, mk(1)[1]) : ''; };
    const h = t(20, 5, 80); check('100 graded props over of 20 games said 76, 80 came in: "✓ trusted", and its title says how many games', /✓ trusted/.test(plain(h)) && /100 graded picks of 20 games/.test(h) && !/—/.test(plain(h)), h);
    check('…55 of 11 games, or 60 of 10: nothing yet (20 picks were enough before)', t(11, 5, 80) === '' && t(10, 6, 80) === '');
    check('…said 76, 60 came in: "runs high"', /runs high/.test(plain(t(20, 5, 60))));
  });

  await part('[9] the record is there before the first reading is saved', async () => {
    const more = { ...OLD }; for (let i = 0; i < 14; i++) { const [k, r] = mk(i, { won: ref => (i + ref.length) % 4 !== 0 }); more[k] = r; }
    const B = await whole(true, more), two = B.r && B.r.two;
    check('14 graded readings in storage and no record: made while Claude reads, so this first reading has its three numbers kept beside it already', !!B.st.mapfit && B.st.mapfit.at > 0 && B.st.mapfit.f.n === 14 && !!two && !!two.f && two.f.n === 14 && two.T.some(x => x[4] != null), [B.st.mapfit && B.st.mapfit.f, two]);
    check('…and its card is the old steps\'', !two.on);
  });

  await part('[10] 📈 and the words', () => {
    const S = L(['mpHtml', 'learnBlock', 'getLearn', 'edgeSummary'], { ...SET, mapfit: rec({ a: 0.05, b: 1.1, d: -0.3, n: 40, m: { 'claude-haiku-5-5': -0.2 }, s: [-0.3, 20] }, ON) }); if (!S.mpHtml) return check('mpHtml', false, 'none');
    const h = plain(S.mpHtml()); check('taken over: what 60, 70, 80 and 90 become, in play and before the game, another model\'s offset, the panel\'s own', /^From Claude's number to the card, by your 40 games In play 60 → 6\d · 70 → 7\d · 80 → 8\d · 90 → 9\d Before the game 60 → 5\d · 70 → 6\d · 80 → 7\d · 90 → \d\d Haiku 5\.5 -\d at 75 The panel's own: the safer lines the panel makes 80 → 7\d In use since it came truer than the steps before it on 100 games\.$/.test(h), h);
    const g = (n0, x) => { const r = {}; for (let i = 0; i < n0; i++) r[`nba:${i}`] = [now - i, 1, 'c001701', [1, 1, 1, 0, 0, 0, 0, 0, 0]]; return plain(L(['mpHtml'], { ...SET, mapfit: rec({}, { g: r, ...(x ? { sw: x } : {}) }) }).mpHtml()); };
    const few = g(12); check('while it is counted beside: one line', few === 'A simpler correction is being counted beside this one: 12 of 100 games', few);
    check('…after a look that left it beside: of 150; and never more than the next look', g(112, { n: 150, gn: 100, no: 1 }) === 'A simpler correction is being counted beside this one: 112 of 150 games' && g(0) === 'A simpler correction is being counted beside this one: 0 of 100 games', g(112, { n: 150, gn: 100, no: 1 }));
    check('…the old steps\' own lines stay as they were beside it', /\$\{mpOn\(\) \? '' : \(\(\) => \{ try \{ return psLine\(\); \}[^\n]*\$\{mpHtml\(\)\}/.test(SRC));
    check('no long dash, no "calibration" in it', !/—|calibrat/i.test(h + few), h);
    const lb = String(S.learnBlock); check('what Claude is told of the record, and Edge\'s summary, read none of it', !/\bmp[A-Z]|mapfit|twoOf|\.two\b/.test(lb) && !/\bmp[A-Z]|mapfit|\.two\b/.test(String(S.edgeSummary)));
    const mod = SRC.slice(SRC.indexOf('/* 1.84.33 (R-080'), SRC.indexOf('/* 1.60 — THE OFF-SCRIPT CHECK')); check('the module asks nobody anything: no request, nothing in the problem log', mod.length > 4000 && !/realGet|bgGet|fetch\(|GM_xmlhttp|askClaude|claudeJson|edgeSend|\bnote\(|noteOnce\(/.test(mod));
  });

  console.log(`\n${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0);
})();
