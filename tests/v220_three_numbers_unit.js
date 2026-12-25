// 1.91.0 (R-080, R-082) — three numbers between Claude and the card (the owner, Dec 25 2026: "Yes to all eight"; the sixth: "The adjusting
// steps replaced by three simple numbers").
//   [1] the fit: made-up records with a known level, slope and pre-game step give them back; few games hold it near nothing; both ways
//   [2] on a reading: once, both ways, Claude's number kept; no pre-game step for who wins; the panel's own rows and safer lines left alone
//   [3] when it is off: under 10 graded games, ⚙ "Learn" off, no record
//   [4] counted honestly: Claude's number as it came, each bet once a game, one entry a row, two verdicts by the box, carried rows out
//   [5] the record: a review adds its game, the walk gives the same, an older and smaller look never replaces a newer, the oldest added up
//   [6] the steps that went: bands, pre-game shrink, off-script shift, the 90% line's shift move nothing any more; the marks stay
//   [7] the panel's own lines and the safer lines it makes: the old correction until 15 of their games are graded, then one offset each
//   [8] "✓ trusted" from 60 graded picks of 15 games
//   [9] a whole reading (run): the card has the three numbers' per cent, both numbers kept beside the reading, none of it sent to Claude
//   [10] 📈 says it in one line; plain words
// Every record here is made up.   Run: node tests/v220_three_numbers_unit.js   (RP_FILE = another copy of the script: 1.90.0's is wrong on most)
'use strict';
const fs = require('fs'), path = require('path'), { load } = require('./_script');
const FILE = process.env.RP_FILE || undefined, SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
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
/** A record as storage keeps it, from F = the numbers in use. */
const rec = (F, more = {}) => ({ v: 1, at: now, md: ['m'], ct: [''], g: {}, o: null, ot: 0, f: { v: 1, n: 50, a: 0, b: 1, d: 0, m: {}, ...F }, ...more });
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
  return [`pred:nba:${1000 + i}${slot}`, { at, ver: '1.91.0', kind: slot ? 'live' : 'pre', sport: 'nba', names, bar: 60, live: slot ? { period: 2 } : null, start: new Date(at + 3600e3).toISOString(), model: 'claude-sonnet-5-5', pred, ...(o.two ? { two: o.two } : {}), ...(o.mp ? { mp: o.mp } : {}),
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
  await part('[2] on a reading', () => {
    const S = L(['mpApply'], { ...SET, mapfit: rec(F0) }); if (!S.mpApply) return check('mpApply', false, 'none');
    const p = mk(1)[1].pred; p.team_picks.push({ market: 'Moneyline', pick: 'BOS', confidence: 64, team: 'BOS', counts: 'score', reason: 'r', against: 'a' });
    p.player_props.push({ player: 'Jaylen Brown', market: 'Points', pick: 'over', line: 20.5, confidence: 71, alt_line: 'over 17.5', alt_confidence: 84, own: 'carry' });
    S.mpApply(p, { pre: true, md: 'm' }); const t = p.team_picks;
    check('before the game: 76, 66 and 72 go through level, slope and the pre-game step', t[0].confidence === dn(76) && t[1].confidence === dn(66) && p.player_props[0].confidence === dn(72), [t[0].confidence, t[1].confidence, p.player_props[0].confidence, dn(76), dn(66), dn(72)]);
    check('…Claude\'s own safer line too; each keeps Claude\'s number', t[0].alt_confidence === dn(86) && t[0].raw_confidence === 76 && t[0].raw_alt_confidence === 86, t[0]);
    check('…who wins takes no pre-game step: the winner\'s 61 and Claude\'s moneyline 64 by level and slope alone', p.winner.win_probability === up(61) && p.winner.raw_win_probability === (up(61) === 61 ? undefined : 61) && t[3].confidence === up(64), [p.winner, t[3]]);
    check('…the safer line the panel made, its who-wins row and a kept earlier pick stay as they were', t[1].alt_confidence === 84 && t[2].confidence === 61 && p.player_props[1].confidence === 71 && p.player_props[1].alt_confidence === 84, [t[1], t[2], p.player_props[1]]);
    const was = JSON.stringify(p); S.mpApply(p, { pre: true, md: 'm' }); check('…asked twice it moves once', JSON.stringify(p) === was);
    const q = mk(2)[1].pred; S.mpApply(q, { pre: false, md: 'm' }); check('in play: no step, so 76 goes UP', q.team_picks[0].confidence === up(76) && up(76) > 76, q.team_picks[0]);
    const z = mk(3, { c: [50, 99, 45] })[1].pred; S.mpApply(z, { pre: true, md: 'm' }); check('never under 50 or over 97; a number under 50 is left alone', z.team_picks[0].confidence === 50 && z.team_picks[1].confidence <= 97 && z.player_props[0].confidence === 45, z.team_picks.map(x => x.confidence));
  });

  await part('[3] when it is off', () => {
    const go = store => { const S = L(['mpApply'], store), p = mk(1)[1].pred, was = JSON.stringify(p); if (!S.mpApply) return null; const r = S.mpApply(p, { pre: true, md: 'm' }); return r === null && JSON.stringify(p) === was; };
    check('under 10 graded games Claude\'s number stands as it came', go({ ...SET, mapfit: rec({ ...F0, n: 9 }) }) === true && go({ ...SET, mapfit: rec({ ...F0, n: 10 }) }) === false);
    check('no record yet, or ⚙ "Learn" off: the same', go({ ...SET }) === true && go({ settings: { minConf: 60, learn: false }, mapfit: rec(F0) }) === true);
  });

  await part('[4] counted honestly', () => {
    const S = L(['mpRead', 'mpFold', 'twoTake', 'twoKeep', 'gradedPick', 'refMap']); if (!S.mpRead) return check('mpRead', false, 'none');
    const nw = () => ({ v: 1, g: {}, md: [], ct: [], o: null, ot: 0 }), count = s => (s.match(/.{7}/g) || []).map(x => [x[0], +x.slice(4, 6), +x[6]]);
    const [k, r] = mk(1, { won: ref => ref !== 'P1' }), R = S.mpRead(k, r), rows = R.rows.map(e => [e.g, e.c, e.w]);
    check('one entry a row, at the line the panel showed: the total (76, under the totals bar) by its safer line\'s 86 alone, the spread, the prop, and who wins once', rows.length === 4 && rows.filter(x => x[1] === 86).length === 1 && !rows.some(x => x[1] === 76 || x[1] === 84) && rows.filter(x => x[1] === 61).length === 1, rows);
    check('…who wins under "no step", the others under "before the game"', R.rows.find(e => e.c === 61).g === 'c' && R.rows.filter(e => e.g === 'p').length === 3, rows);
    // Claude said 81; a later step cut it to 70 and kept only its own mark: the record has 81, and the number shown beside it
    const p = mk(2, { c: [76, 81, 72] })[1].pred, W = S.twoTake(p); p.team_picks[1].confidence = 70; const two = S.twoKeep(p, W);
    check('both numbers kept for every pick, beside the reading: Claude\'s 81 and the 70 on the card; the panel\'s own row and its safer line have none of Claude\'s', JSON.stringify(two.T[1]) === '[81,70,null,84]' && JSON.stringify(two.T[0]) === '[76,76,86,86]' && two.T[2][0] === null && JSON.stringify(two.W) === '[61,61]', two);
    const [k2, r2] = mk(2, { c: [76, 70, 72], two }); check('…and the record is Claude\'s 81, not the 70 a later cut left', S.mpRead(k2, r2).rows.some(e => e.c === 81) && !S.mpRead(k2, r2).rows.some(e => e.c === 70), S.mpRead(k2, r2).rows);
    check('…a reading from before 1.91.0 (no such note) is read as before: its raw number', S.mpRead(...mk(3, { c: [76, 70, 72], pred: q => { q.team_picks[1].raw_confidence = 79; } })).rows.some(e => e.c === 79));
    const d = mk(4, { picks: L0 => { L0[3].result = 'win'; L0[3].disputed = { box: 'loss', review: 'win' }; } }); check('two verdicts: the final box\'s counts', S.mpRead(...d).rows.find(e => e.c === 66).w === 0, S.mpRead(...d).rows);
    check('a push or a void counts nothing', S.mpRead(...mk(5, { picks: L0 => { L0[1].result = 'push'; L0[2].result = 'void'; L0[6].result = 'void'; } })).rows.length === 2);
    check('a kept earlier pick is counted where it was picked', !S.mpRead(...mk(6, { pred: q => { q.player_props[0].own = 'carry'; } })).rows.some(e => e.c === 72));
    check('a review set aside, or none: nothing', S.mpRead(mk(7)[0], { ...mk(7)[1], graded: { ...mk(7)[1].graded, void: 1 } }) === null && S.mpRead(mk(7)[0], { ...mk(7)[1], graded: null }) === null);
    // three readings of one game name the same BOS -3.5 at 66, 81 and 90
    const G = [mk(8, { won: () => false }), mk(8, { slot: ':live', late: 2 * 3600e3, c: [76, 81, 72], won: () => false }), mk(8, { slot: ':half', late: 3 * 3600e3, c: [76, 90, 72], won: () => false })].map(x => S.mpRead(...x)), line = S.mpFold(nw(), G);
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
    // past 200 games the oldest are added up: the same sums, nothing counted twice
    const N = { v: 1, at: now, md: ['m'], ct: ['', 'spread'], g: {}, o: null, ot: 0 }; for (let i = 0; i < 230; i++) N.g[`nba:${i}`] = [now - (400 - i) * DAY, 1, `c001${70 + (i % 9)}${i % 4 ? 1 : 0}p0017${i % 9}${i % 3 ? 1 : 0}`];
    const f0 = S.mpFit(N); S.mpSave(N); const f1 = store.mapfit.f;
    check('the newest 200 games stay a line each, the older are added up: the same numbers', Object.keys(N.g).length === 200 && !!N.o && Math.abs(f0.a - f1.a) < 1e-3 && Math.abs(f0.b - f1.b) < 1e-3 && f1.n === 230, [f0, f1]);
    S.mpPut(N, 'nba:3', [now - 397 * DAY, 1, 'c001701']); check('…and a game already added up is not taken again', !N.g['nba:3']);
    check('📈\'s storage list knows its key', S.storeFam ? S.storeFam('mapfit') === S.storeFam('recx') : false);
    check('it holds numbers, the kinds of market and the model\'s name: no team, player, line or key', !/BOS|Celtics|Tatum|215\.5|27\.5|sk-/.test(JSON.stringify(A)), JSON.stringify(A).slice(0, 300));
  });

  await part('[6] the steps that went', () => {
    const S = L(['MP_ON', 'nearStamp', 'osRule', 'osEmpty', 'osPut', 'psApply']); if (S.MP_ON === undefined) return check('MP_ON', false, 'none');
    const run = SRC.slice(SRC.indexOf('const twoW = twoTake('), SRC.indexOf('const out = { at: savedAt'));
    check('in a reading the bands, the pre-game shrink and the safer lines\' bands are behind the switch', S.MP_ON === true && /if \(!MP_ON\) calibrate\(/.test(run) && /if \(!MP_ON && kind === 'pre' && !liveG && settings\.learn\) \{ try \{ psApply/.test(run) && /if \(!MP_ON \|\| !mpAlts\(res\.pred\)\) calibrateScriptAlts\(/.test(run));
    const R = S.osEmpty(); for (let i = 0; i < 40; i++) S.osPut(R, { sp: 'nba', rows: Array.from({ length: 10 }, (_, j) => [75, j < 5 ? 1 : 0, 1, j < 5 ? 1 : 0]) });
    const x = S.osRule('nba', R); check('the off-script check marks and keeps its cap, and moves no number (its lines said 75, half came in)', !!x && x.shift === 0 && x.ready === true, x);
    const near = L(['nearStamp', '~l2Get'], { ...SET, 'l2:nba': { v: 3, f: { near: { n: 200, s: 200 * 93, w: 150, g: 60, b: { 9: { n: 200, s: 200 * 93, w: 150, g: 60 } } } } } }).nearStamp('nba');
    check('the line at 90% stays 90 in every sport for a new reading', JSON.stringify(near).indexOf('-') < 0, near);
  });

  await part('[7] the panel\'s own lines and its safer lines', () => {
    const alt = store => { const S = L(['mpAlts'], store), p = mk(1)[1].pred; if (!S.mpAlts) return null; return [S.mpAlts(p), p.team_picks[1].alt_confidence, p.team_picks[1].raw_alt_confidence, p.team_picks[0].alt_confidence]; };
    check('14 graded games of its safer lines: not used yet (the old correction stands)', JSON.stringify(alt({ ...SET, mapfit: rec({ s: [-0.5, 14] }) })) === '[false,84,null,86]' || JSON.stringify(alt({ ...SET, mapfit: rec({ s: [-0.5, 14] }) })) === JSON.stringify([false, 84, undefined, 86]), alt({ ...SET, mapfit: rec({ s: [-0.5, 14] }) }));
    const a = alt({ ...SET, mapfit: rec({ s: [-0.5, 15] }) }); check('…from 15 on: one offset, 84 → 76, what it was kept; Claude\'s own safer line left alone', a && a[0] === true && a[1] === Math.round(pc(lg(84) - 0.5)) && a[2] === 84 && a[3] === 86, a);
    const S = L(['mpOwn'], { ...SET, mapfit: rec({ g: [0.3, 20], h: [-0.3, 20] }) }); check('its own lines before the game and in play: each its own offset, up or down', S.mpOwn && S.mpOwn('g', 70) > 74 && S.mpOwn('h', 70) < 66 && S.mpOwn('s', 70) === null, S.mpOwn && [S.mpOwn('g', 70), S.mpOwn('h', 70)]);
    const T = L(['mpRead', 'mpFold']); const gen = live => ({ live, rows: [{ c: 70, c0: 78, done: 'won' }, { c: 66, done: 'lost' }, { c: 60, done: 'void' }] });
    if (T.mpRead) { const old = T.mpRead(...mk(1, { gen: gen(0) })), nu = T.mpRead(...mk(1, { gen: gen(0), mp: { v: 1, n: 12 } }));
      check('counted from readings of this version on, at the number before their correction', old.gen === null && nu.gen.g === 'g' && JSON.stringify(nu.gen.rows) === '[[78,1],[66,0]]', [old.gen, nu.gen]); }
  });

  await part('[8] "✓ trusted"', () => {
    const line = (games, per, w) => { const g = {}; for (let i = 0; i < games; i++) g[`nba:${i}`] = [now - (i + 1) * DAY, 1, Array.from({ length: per }, (_, j) => `p001${76}${(i * per + j) % 100 < w ? 1 : 0}`).join('')]; return g; };
    const t = (games, per, w) => { const S = L(['tmBadge', 'cur'], { ...SET, mapfit: rec({}, { ct: ['', 'props over'], g: line(games, per, w) }) }); return S.tmBadge ? S.tmBadge(mk(1)[1].pred.player_props[0], true, mk(1)[1]) : ''; };
    const h = t(20, 5, 80); check('100 graded props over of 20 games said 76, 80 came in: "✓ trusted", and its title says how many games', /✓ trusted/.test(plain(h)) && /100 graded picks of 20 games/.test(h) && !/—/.test(plain(h)), h);
    check('…55 of 11 games, or 60 of 10: nothing yet (20 picks were enough before)', t(11, 5, 80) === '' && t(10, 6, 80) === '');
    check('…said 76, 60 came in: "runs high"', /runs high/.test(plain(t(20, 5, 60))));
  });

  await part('[9] a whole reading', async () => {
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value })), G = { id: 501, sport: 'nhl', season: 2026, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Bruins' }, homeTeam: { id: 2, key: 'TOR', name: 'Maple Leafs' }, dateTime: new Date(now - 70 * 60000).toISOString(), period: 1, periodName: '1st', timeRemainingMinutes: 12, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 };
    const box = { playerBoxScores: [], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 0, homeTeamScore: 0 }], teamBoxScores: [{ teamId: 1, statValues: sv({ sog: 5, hits: 4, pim: 0 }) }, { teamId: 2, statValues: sv({ sog: 6, hits: 3, pim: 0 }) }] }, stats: { injuries: [] } };
    const read = { summary: 's', winner: { team: 'BOS', win_probability: 58, projected_score: 'BOS 4 - TOR 3' }, projected_points: { away: 3.4, home: 2.8 }, period_points: [], team_stats: [], market_reads: [], player_projections: [], key_factors: ['LIVE NOW: x'], risks: ['LIVE NOW: y'], poll_picks: [] };
    const pick = (market, p, team, c) => ({ market, pick: p, confidence: c, team, counts: 'score', reason: 'r', against: 'a', risk: 'LIVE NOW: x', risk_clear: 70 }), picks = { team_picks: [pick('Total Goals', 'Over 4.5', 'game', 70), pick('Total Goals', 'Under 8.5', 'game', 78)], player_props: [] };
    const go = async mapfit => {
      const st = { settings: { totalsHigh: false, minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true }, ...(mapfit ? { mapfit } : {}) }, sent = [], reads = []; let c = 0;
      const f = async url => { const p = new URL(url).pathname; reads.push(p); return { status: 200, ok: true, headers: { get: () => null }, json: async () => (/\/light$/.test(p) ? { game: { ...G } } : /\/stats$/.test(p) ? box : /\/players$/.test(p) ? { players: [] } : /^\/teams\/\d+\/sport\/\w+$/.test(p) ? { team: p.split('/')[2] === '1' ? G.awayTeam : G.homeTeam } : {}) }; };
      const R = L(['run', 'cur', 'wrappedFetch', 'diag'], st, { fetch: f, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))), claude: b => { sent.push(JSON.stringify(b)); return ++c % 2 ? JSON.parse(JSON.stringify(read)) : JSON.parse(JSON.stringify(picks)); } });
      await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      Object.assign(R.cur, { key: 'nhl:501', gameId: 501, sport: 'nhl', watch: { id: 501, sport: 'nhl' }, preds: { pre: null, live: null, half: null, live2: null } });
      await R.run(false); return { r: st['pred:nhl:501:live'], sent };
    };
    const A = await go(null), B = await go(rec({ a: 0.2, b: 1, d: -0.5 })), T = B.r && B.r.pred.team_picks;
    check('no record: the reading saves with Claude\'s numbers on its cards', !!A.r && A.r.pred.team_picks.some(t => +(t.raw_confidence ?? t.confidence) === 70 || t.confidence === 70), A.r && A.r.pred.team_picks);
    check('with one: Claude\'s 70 is 74 on the card, in play with no pre-game step', !!T && T.find(t => t.pick === 'Over 4.5') && T.find(t => t.pick === 'Over 4.5').raw_confidence === 70 && T.find(t => t.pick === 'Over 4.5').confidence <= 74 && (T.find(t => t.pick === 'Over 4.5').cut ? true : T.find(t => t.pick === 'Over 4.5').confidence === 74), T);
    const i = T ? T.findIndex(t => t.pick === 'Over 4.5') : -1;
    check('…both numbers are kept beside the reading, not in it, with the three numbers used', !!B.r && !!B.r.two && B.r.two.T[i][0] === 70 && B.r.two.T[i][1] === T[i].confidence && B.r.two.W[0] === 58 && B.r.mp && B.r.mp.a === 0.2 && !('two' in B.r.pred) && !('mp' in B.r.pred), B.r && [B.r.two, B.r.mp]);
    check('…Claude is sent the same words with and without it', A.sent.length === B.sent.length && A.sent.length >= 2 && A.sent.every((x, j) => x === B.sent[j]), [A.sent.length, B.sent.length, A.sent.findIndex((x, j) => x !== B.sent[j])]);
  });

  await part('[10] 📈 and the words', () => {
    const S = L(['mpHtml', 'learnBlock', 'getLearn'], { ...SET, mapfit: rec({ a: 0.05, b: 1.1, d: -0.3, n: 40, m: { 'claude-haiku-5-5': -0.2 }, s: [-0.3, 20] }) }); if (!S.mpHtml) return check('mpHtml', false, 'none');
    const h = plain(S.mpHtml()); check('what 60, 70, 80 and 90 become, in play and before the game, another model\'s offset, the panel\'s own', /^From Claude's number to the card, by your 40 games In play 60 → 6\d · 70 → 7\d · 80 → 8\d · 90 → 9\d Before the game 60 → 5\d · 70 → 6\d · 80 → 7\d · 90 → \d\d Haiku 5\.5 -\d at 75 The panel's own: the safer lines the panel makes 80 → 7\d$/.test(h), h);
    const few = plain(L(['mpHtml'], { ...SET, mapfit: rec({ n: 4 }) }).mpHtml()); check('…under 10 games it says so', /4 games graded\. Until 10 a card says Claude's own number\./.test(few), few);
    check('no long dash, no "calibration" in it', !/—|calibrat/i.test(h + few), h);
    const lb = String(S.learnBlock); check('what Claude is told of the record reads none of it', !/\bmp[A-Z]|mapfit|twoOf|\.two\b/.test(lb));
    const mod = SRC.slice(SRC.indexOf('/* 1.91.0 (R-080'), SRC.indexOf('/* 1.60 — THE OFF-SCRIPT CHECK')); check('the module asks nobody anything: no request, nothing in the problem log', mod.length > 4000 && !/realGet|bgGet|fetch\(|GM_xmlhttp|askClaude|claudeJson|edgeSend|\bnote\(|noteOnce\(/.test(mod));
  });

  console.log(`\n${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0);
})();
