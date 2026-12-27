// 1.84.0 (b) — the release's payload test for parts 2 and 3: every request a stand-in Claude is sent — the reading, the check of a deep reading, the
// picks and the review, before the start and in play, standard and deep, run()'s in-game path with its held lines — by this build and by 1.81.0 on
// main (881a065: its requests are 1.80.0's), for made-up games in Real's shapes, ten leagues. Each is 1.81.0's byte for byte (the whole JSON body: model, room, schema, system,
// user text) but for
//   (a) the 13 places of the three system prompts that now say what to write where there is nothing to say (tests/_v1840.js: the owner said yes to
//       "a few words at each place", Dec 24 2026; the words are the plan's review's) — each once, in its own prompt, and put back before the comparison;
//   (c) in a review of a reading the panel tagged, the picks' stamp, betsV: 10 where 1.81.0 has 9 (BETS_V — part 4's: a bet's key changed) — exactly
//       as often as 1.81.0 sends it, and nowhere but in a review;
//   (b) in basketball, in a reading made in play, the numbers of two lines (tests/_v1790.js's mask, these two entries alone): SCORING MODEL's
//       "from here: N%" and MINUTES BY GAME SCRIPT's minutes at that chance. Never a word of theirs, never another line, never before the start.
// The games and the harness are tests/v1790_payload_unit.js's, read as written up to its own comparison.
//   node tests/v1840b_payload_unit.js   (RP_FILE=<another copy> compares that copy with 1.81.0)
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
require('./_script').always.noRo = 1; // (1.84.60: a held line in play reads the score too — a number of a line already sent, tests/v235_rest_unit.js's; here football's stands by the clock, as in 1.81.0)
const { gitShow, noHistory } = require('./_git');
const { ITEMS, FROM1840 } = require('./_v1840');
const { MASK, maskLine } = require('./_v1790');
const file = path.join(__dirname, 'v1790_payload_unit.js'), full = fs.readFileSync(file, 'utf8'), end = full.indexOf("// ---------- one request against 1.70.12's");
const m = new Module(file, module); m.filename = file; m.paths = module.paths;
m._compile(full.slice(0, end).replace('body: M56(body)', 'body: body') + '\nmodule.exports = { requests, stepsRun, heldOf, HELD, SRC, check, done, T };', file); // (the bodies as sent)
const { requests, stepsRun, heldOf, HELD, SRC, check, done, T } = m.exports;
const BASE = '881a065', OLD = gitShow(BASE), HOOPS4 = ['nba', 'wnba', 'ncaam', 'ncaaw'];
const TWO = MASK.filter(([nm]) => nm === 'one-sided game from here' || nm === 'minutes at the from-here chance');
const sysTxt = b => (Array.isArray(b.system) ? b.system.map(x => x.text).join('') : String(b.system || '')), KIND = { reading: 'reading', check: 'reading', picks: 'picks', review: 'grade' };
const restOf = b => JSON.stringify({ ...b, system: Array.isArray(b.system) ? b.system.map(x => ({ ...x, text: '' })) : '', messages: (b.messages || []).map((x, i) => (i ? x : { ...x, content: '' })) });
const userOf = b => { const c = b.messages && b.messages[0] && b.messages[0].content; return typeof c === 'string' ? c : JSON.stringify(b.messages); };
const seen = {}, tot = { n: 0, moved: 0, bets: 0 };
const one = (sp, X, Y) => {
  const a = sysTxt(X.body), b = sysTxt(Y.body), its = ITEMS.filter(x => x.sys === KIND[X.k]), n = its.map(x => a.split(x.now).length - 1);
  if (n.some(x => x !== 1)) return [false, { kind: X.k, why: 'a sentence of the 13 missing or twice', n }];
  if (ITEMS.some(x => x.sys !== KIND[X.k] && a.includes(x.now))) return [false, { kind: X.k, why: 'a sentence of another prompt' }];
  if (FROM1840(a) !== b) { const t = FROM1840(a); let i = 0; while (t[i] === b[i]) i++; return [false, { kind: X.k, why: 'the system prompt', here: t.slice(i - 60, i + 120), there: b.slice(i - 60, i + 120) }]; }
  if (restOf(X.body) !== restOf(Y.body)) return [false, { kind: X.k, why: 'model, room, schema or settings' }];
  const xu = userOf(X.body), yu = userOf(Y.body), at = (t, n) => t.split(`"betsV":${n}`).length - 1, old9 = at(yu, 9); // (c)
  if (at(xu, 10) !== old9 || at(xu, 9) || (old9 && X.k !== 'review')) return [false, { kind: X.k, why: 'betsV', n: [at(xu, 10), at(xu, 9), old9] }]; tot.bets += old9;
  const cf = [...yu.matchAll(/"confidence":(\d+)/g)].map(m => +m[1]); let ci = 0; const xc = X.k !== 'review' ? xu : xu.replace(/"confidence":(\d+)/g, (m, n) => { const w = cf[ci++]; if (w != null && +n > w) { tot.conf = (tot.conf || 0) + 1; return `"confidence":${w}`; } return m; }); // (since 1.84.18 the script marks a pick its own projection doesn't bear out and no longer lowers it — his "Yes to all eight": a review sees Claude's own number, higher than the cut one, never lower)
  // (1.84.24, the owner, Dec 25 2026, "Yes to all eight", the first: "Drop 'past its likely range', keep 85 %": the safer line the script gives a total is the first at 85%, past its range
  //  or not, and a total already at 85% is its own line — so in a review that line stands nearer with its own chance, or is not there, never stamped with the range it was made past)
  const SA = /,"alt_pick":"(?:Over|Under) [\d.]+","alt_confidence":(?:8[5-9]|9\d)(?:\.\d+)?/g, AR = /,"alt_range":\[[^\]]*\]/g, nOf = (t, re) => (t.match(re) || []).length, safer = t => (X.k !== 'review' ? t : t.replace(SA, '').replace(AR, ''));
  if (nOf(xu, AR) > nOf(yu, AR) || nOf(xu, SA) > nOf(yu, SA)) return [false, { kind: X.k, why: 'a safer total line more than there was' }];
  const ua = safer(xc.split('"betsV":10').join('"betsV":9')).split('\n'), ub = safer(yu).split('\n'); if (ua.length !== ub.length) return [false, { kind: X.k, why: 'lines of the user text', n: [ua.length, ub.length] }];
  tot.n++; seen[X.k] = (seen[X.k] || 0) + 1;
  for (let i = 0; i < ua.length; i++) if (ua[i] !== ub[i]) { if (!HOOPS4.includes(sp) || maskLine(ua[i], TWO).t !== maskLine(ub[i], TWO).t) return [false, { kind: X.k, why: 'the user text', here: ua[i].slice(0, 260), there: ub[i].slice(0, 260) }]; tot.moved++; if (!/^\s*from here: /.test(ua[i]) && !/from-here/.test(ua[i])) return [false, { why: 'another line', here: ua[i] }]; }
  return [true, X.k];
};
(async () => {
  if (!OLD) { noHistory(check, BASE, 'the requests against 1.81.0'); done(); return; }
  const cmp = async (sp, nm, mk) => {
    let X, Y; try { X = await mk(/pre-game/.test(nm) ? SRC : sp === 'soccer' ? require('./_soc').noSoc(SRC) : /^(?:nfl|ncaaf)$/.test(sp) ? require('./_fbc').noFb(SRC) : /^(?:nba|wnba|ncaam|ncaaw|nhl)$/.test(sp) ? require('./_xs').xsAsWas(SRC) : SRC); /* (basketball's and hockey's own widths back as they were; a soccer or a football reading made in play holds its own clock's figures: tests/v1790_payload_unit.js lists them; one made before the match is compared with the clock on) */ Y = await mk(OLD); } catch (e) { check(`${nm}: the requests could be made`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); return; }
    T(`${nm}: ${X.sink.length} requests (${X.sink.map(x => x.k).join(', ')}) — 1.81.0's byte for byte but for the 13 sentences${HOOPS4.includes(sp) ? ' and, in play, the from-here chance' : ''}`, () => { if (X.sink.map(x => x.k).join() !== Y.sink.map(x => x.k).join() || !X.sink.length) return [false, [X.sink.map(x => x.k), Y.sink.map(x => x.k)]]; const m0 = tot.moved; for (let i = 0; i < X.sink.length; i++) { const r = one(sp, X.sink[i], Y.sink[i]); if (!r[0]) return r; } return [!/pre-game/.test(nm) || tot.moved === m0, tot.moved - m0]; });
  };
  for (const sp of ['ncaam', 'nba', 'wnba', 'ncaaw', 'soccer', 'nhl', 'ncaaf', 'nfl', 'mlb', 'ncaabb']) {
    for (const live of [false, true]) for (const deep of [false, true]) await cmp(sp, `${sp} ${live ? 'in play' : 'pre-game'} ${deep ? 'deep' : 'standard'}${!live && !deep ? ' + review' : ''}`, src => requests(src, sp, { live, deep, review: !live && !deep }));
    if (HELD[sp]) await cmp(sp, `${sp} an in-game update with a total and a player's line held, and its review`, src => stepsRun(src, sp, { ...heldOf(sp), review: true }));
  }
  T('the picks\' stamp was met: in every in-game update\'s review', () => [tot.bets >= 5, tot.bets]);
  T('all four kinds were compared, and the from-here line did move in basketball in play', () => [['reading', 'check', 'picks', 'review'].every(k => seen[k] >= 10) && tot.moved >= 4, { seen, ...tot }]);
  done();
})();
