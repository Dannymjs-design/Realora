// 1.84.32 — the chance of a long number (a player's points, points + rebounds + assists, passes, yards): three tenths of it from the even curve in place of the count's long tail. Asked by the lead after the count of Dec 25 2026: "Every projection, 'Over by', our line and the counts stay to the digit".
//  1. the chance itself, by this test's own bell;  2. which numbers have it, and which don't;  3. against 1.84.31, every player, stat and line of made-up nights: nothing but the chance (and what is read off it) moves;  4. the line of our own;  5. in play: less of it, by what is behind.
// On 1.84.31 (RP_FILE=<that copy>) every check but those marked (guard) is wrong.
'use strict';
const { check, done, load } = require('./_script'), { World, run, clock } = require('./_hm_world'), { gitShow, noHistory } = require('./_git'), fs = require('fs'), path = require('path'), os = require('os');
const J = JSON.stringify, FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8'), C = clock(Date.parse('2026-12-23T21:00:00Z')), BASE = 'a843998';
const T = async (name, f) => { let ok = false, d; try { [ok, d] = await f(); } catch (e) { d = String(e && e.stack || e).slice(0, 500); } check(name, !!ok, d); };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
/* the bell's share over z, summed by this test: no approximation of the script's */
const bell = z => { const n = 4000, a = z, b = Math.max(z, 0) + 10, h = (b - a) / n; let s = 0; for (let i = 0; i <= n; i++) { const x = a + i * h; s += (i && i < n ? (i % 2 ? 4 : 2) : 1) * Math.exp(-x * x / 2); } return s * h / 3 / Math.sqrt(2 * Math.PI); };
const LONG = { nba: ['pts', 'pra'], wnba: ['pts', 'pra'], soccer: ['pass'], nfl: ['pyds', 'reyds', 'ruyds', 'pry', 'rry'] }, long = (sp, k) => (LONG[sp] || []).includes(k);
const KEYS = { nba: ['pts', 'reb', 'ast', '3pm', 'pra', 'pr', 'pa', 'ra', 'min', 'stl', 'fga'], soccer: ['pass', 'sh', 'sot', 'tkl', 'cc', 'min'], nfl: ['pyds', 'reyds', 'ruyds', 'pry', 'rry', 'rec', 'car', 'cmp', 'ptd'], nhl: ['sog', 'pts', 'hits', 'blks', 'toi'], ncaam: ['pts', 'reb', 'pra'], mlb: ['h', 'tb', 'k', 'outs'] }; KEYS.wnba = KEYS.nba; KEYS.ncaaf = KEYS.nfl;

(async () => {
  /* ---- 1 */
  const P = load(['sxEChance', 'sxEOver', '~sxETl', '~SX_ETL'], {}, { file: FILE }), as = (mu, va, L) => P.sxEOver(mu, va, L), say = (mu, va, L, tl) => P.sxEChance({ mu, va, tl }, L);
  await T('1a seven tenths the count\'s own curve, three tenths the even one round the same mean with the same spread', () => { const bad = []; for (const [mu, va] of [[21.4, 62], [31, 90], [44, 260], [62, 900], [240, 4600], [7, 22]]) for (const d of [-0.5, -0.2, -0.05, 0, 0.05, 0.2, 0.5]) { const L = Math.floor(mu * (1 + d)) + 0.5, w = 0.7 * as(mu, va, L) + 0.3 * bell((L - mu) / Math.sqrt(va)); if (!near(say(mu, va, L, 0.3), w, 2e-6)) bad.push([mu, L, say(mu, va, L, 0.3), w]); } return [!bad.length, bad.slice(0, 3)]; });
  await T('1b a whole line: what lands on it is for neither side, in both curves', () => { const mu = 21.4, va = 62, sd = Math.sqrt(va), o = 0.7 * as(mu, va, 21.5) + 0.3 * bell((21.5 - mu) / sd), u = 1 - 0.7 * as(mu, va, 20.5) - 0.3 * bell((20.5 - mu) / sd); return [near(say(mu, va, 21, 0.3), o / (o + u), 2e-6), [say(mu, va, 21, 0.3), o / (o + u)]]; });
  await T('1c (guard) without the mark it is the count\'s curve, as it was; a higher line is never likelier with it', () => { let ok = near(say(21.4, 62, 21.5), as(21.4, 62, 21.5), 1e-12); for (let L = 0.5, p = 1; L < 70; L += 0.5) { const q = say(21.4, 62, L, 0.3); if (q > p + 1e-9 || q < 0 || q > 1) ok = false; p = q; } return [ok, '']; });
  /* ---- 2 */
  await T('2a which numbers: points and points + rebounds + assists in the NBA and the WNBA, soccer\'s passes, the NFL\'s yards — no small count, no other sport, no college', () => { const all = [...new Set(Object.values(KEYS).flat().concat(['blk', 'stl', 'goal', 'xg', 'sv', 'fpts']))], bad = []; for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw', 'nhl', 'nfl', 'ncaaf', 'soccer', 'mlb', 'ncaabb', 'tennis', 'golf', 'ufc']) for (const k of all) if (!near(P.sxETl(sp, k), long(sp, k) ? 0.3 : 0, 1e-12)) bad.push([sp, k, P.sxETl(sp, k)]); return [!bad.length, bad.slice(0, 5)]; });
  await T('2b only our own estimate\'s: a reading\'s and the model\'s number keep the curve; in play as much of it as is still to come', () => [P.sxETl('nba', 'pts', 'reading') === 0 && P.sxETl('nba', 'pts', 'model') === 0 && near(P.sxETl('nba', 'pts', 'est', 0.5), 0.15) && P.sxETl('nba', 'pts', 'est', 0) === 0 && near(P.sxETl('nba', 'pts', 'est', 1.4), 0.3), '']);

  /* ---- 3–5 */
  const old = gitShow(BASE); if (!old) { noHistory(check, BASE, '3a. against 1.84.31'); done(); return; }
  const tmp = path.join(os.tmpdir(), `rp217-${process.pid}.js`); fs.writeFileSync(tmp, old);
  const NM = ['sxEst', 'sxEstNow', 'sxOwnLine', 'hmGames', 'hmBoard', 'hmPj', 'hmNight', 'hmB', 'sxBlank', '~sxEnVar', '~sxEOver'], SP = { nba: 1, wnba: 1, soccer: 1, nfl: 1, nhl: 1, ncaam: 1 };
  const strip = z => { if (!z) return J(z); const { p, lean, clear, ...o } = z; return J(o); }, one = (a, b) => J(a) === J(b);
  const N = { n: 0, moved: 0, diff: [], other: [], odd: [], own: 0, ownBad: [], live: 0, liveMoved: 0, liveDiff: [], liveOther: [], part: 0, rows: 0, rowDiff: [], rowOther: [], arrows: 0, given: [], mix: [], up: 0, liveMix: [] };
  for (const sp of Object.keys(SP)) {
    const mk = () => World({ sports: { [sp]: { games: 3, sides: 12, per: 4, days: sp === 'nfl' ? 60 : 40, lined: 6 } } }), W = mk(), A = await run(W, NM, { clock: C, file: FILE }), B = await run(mk(), NM, { clock: C, file: tmp }); for (const S of [A, B]) { S.show(); await S.rest(60000); S.hmNight(Date.now(), true); await S.rest(60000); }
    const men = W.sp[sp].G.filter(g => g.day === '2026-12-23').flatMap(g => [g.a, g.h]).flatMap(s => s.players.slice(0, 9));
    for (const p of men) for (const k of KEYS[sp]) { const sel = { k: 'p', sp, id: String(p.id), n: '' }, z0 = A.sxEst(sel, { stat: k, line: null }, 1); if (!z0 || z0.v == null) continue;
      { const a = A.sxOwnLine(sel, { stat: k }), b = B.sxOwnLine(sel, { stat: k }); N.own++; if (!one(a, b)) N.ownBad.push([sp, k, a, b]); }
      for (const part of sp === 'nba' && ['pts', 'pra', 'reb'].includes(k) ? ['full', 'q1', 'h1'] : ['full']) { const v = part === 'full' ? z0.v : (A.sxEst(sel, { stat: k, line: null, part }, 1) || {}).v; if (v == null) continue;
        for (const L of [null, Math.floor(v) + 0.5, Math.max(0.5, Math.floor(v * 0.8) + 0.5), Math.floor(v * 1.25) + 0.5, Math.max(1, Math.round(v))]) { const q = { stat: k, line: L, ...(part === 'full' ? {} : { part }) }, a = A.sxEst(sel, q, 1), b = B.sxEst(sel, q, 1); N.n++; if (part !== 'full') N.part++;
          if (strip(a) !== strip(b)) N.diff.push([sp, k, part, L, a, b]); if (a && 'tl' in a) N.given.push([sp, k]); const mv = a && b && a.p !== b.p; if (mv) { N.moved++; if (part === 'full' ? !long(sp, k) : !['pts', 'pra'].includes(k)) N.other.push([sp, k, part, L, a.p, b.p]); /* (1.84.38: a part's points are counted in baskets, v222_part_chance_unit's to hold) */ }
          else if (!one(a, b)) N.other.push([sp, k, part, L, a, b]);
          if (a && a.lean !== undefined && L != null) { const s = a.lean === 'o' ? a.p >= 0.5495 && a.v >= L - 1e-6 : a.lean === 'u' ? a.p <= 0.4505 && a.v <= L + 1e-6 : true; if (!s) N.odd.push([sp, k, L, a]); if (!!a.clear !== (a.lean ? Math.max(a.p, 1 - a.p) >= 0.6495 : false) && Math.abs(Math.max(a.p, 1 - a.p) - 0.65) > 0.001) N.odd.push([sp, k, L, a]); if (a.lean !== b.lean) { N.arrows++; } }
          if (part === 'full' && L != null && L % 1 && long(sp, k) && a.mu > 0 && a.p > 0.02 && a.p < 0.98) { const w = 0.7 * b.p + 0.3 * bell((L - a.mu) / a.s); if (!near(a.p, w, 0.0035)) N.mix.push([sp, k, L, a.p, w, b.p]); if (L > a.mu * 0.97 && L < a.mu * 1.03) { N.near = (N.near || 0) + 1; if (a.p > b.p) N.up++; } } } }
      /* in play: a quarter, half and nine tenths of the way, with what a man on his average has by then */
      for (const f of [0, 0.25, 0.5, 0.9]) { const has = Math.floor(z0.v * f * 0.9), o = () => ({ f, has, tot: has }), L = Math.floor(z0.v) + 0.5, q = () => ({ stat: k, line: L }), a = A.sxEstNow(sel, q(), o()), b = B.sxEstNow(sel, q(), o()); if (!a && !b) continue; N.live++; if (strip(a) !== strip(b)) N.liveDiff.push([sp, k, f, a, b]);
        if (a.p !== b.p) { N.liveMoved++; if (!long(sp, k)) N.liveOther.push([sp, k, f, a.p, b.p]); } if (long(sp, k) && a.p > 0.02 && a.p < 0.98 && L > has) { const R = a.v - has, sd = a.s, w0 = 0.3 * Math.min(1, R / a.v0), w = (1 - w0) * b.p + w0 * bell((L - has - R) / sd); if (!near(a.p, w, 0.006)) N.liveMix.push([sp, k, f, a.p, w, b.p, a]); } } }
    /* the board's own rows: the number, how far over the line it is */
    for (const g of A.hmGames(sp)) { const h = B.hmGames(sp).find(x => x.id === g.id), R = A.hmBoard(g).rows, Q = B.hmBoard(h).rows; if (R.length !== Q.length) N.rowDiff.push([sp, 'rows', R.length, Q.length]); for (let i = 0; i < R.length; i++) { const a = A.hmPj(R[i], g), b = B.hmPj(Q[i], h); N.rows++; if (strip(a) !== strip(b) || R[i].line !== Q[i].line || R[i].lv !== Q[i].lv) N.rowDiff.push([sp, R[i].key, a, b]); if (!one(a, b) && !(R[i].k === 'p' && long(sp, R[i].key))) N.rowOther.push([sp, R[i].k, R[i].key, a, b]); } }
  }
  fs.unlinkSync(tmp); process.stdout.write(`  ${J({ asked: N.n, chance: N.moved, arrows: N.arrows, own: N.own, live: N.live, liveMoved: N.liveMoved, rows: N.rows, parts: N.part, near: N.near, up: N.up })}\n`);
  await T('3a every projection, its mean, its spread, its games and its words are 1.84.31\'s to the digit, for every player, stat and line (guard) — while the chance of the long ones moved', () => [N.n > 4000 && N.moved > 400 && !N.diff.length, [N.n, N.moved, N.diff.slice(0, 2)]]);
  await T('3b the chance moved for those numbers over the whole game alone: every other stat and sport is wholly as it was, and of a quarter\'s or a half\'s all but points\' and points + rebounds + assists\' chance (1.84.38)', () => [N.moved > 400 && N.part > 200 && !N.other.length, N.other.slice(0, 4)]);
  await T('3c …and to where the two curves put it, by this test\'s own count from 1.84.31\'s chance', () => [N.near > 100 && !N.mix.length, [N.near, N.mix.slice(0, 4)]]);
  await T('3d with the line at the number itself an Over is said higher than it was', () => [N.near > 100 && N.up === N.near, [N.up, N.near]]);
  await T('3e the board\'s rows: number, line and "Over by" the same (guard), no other row changed', () => [N.rows > 100 && !N.rowDiff.length && !N.rowOther.length, [N.rows, N.rowDiff.slice(0, 2), N.rowOther.slice(0, 2)]]);
  await T('3f (guard) an arrow still needs 55 in 100 and the number on its side, a clear one 65; the working isn\'t given out', () => [!N.odd.length && !N.given.length, [N.odd.slice(0, 3), N.given.slice(0, 2)]]);
  await T('4a (guard) the line of our own is the one it was, for everyone and every stat', () => [N.own > 800 && !N.ownBad.length, [N.own, N.ownBad.slice(0, 2)]]);
  await T('5a in play: what a player has, where it is on track to end, its spread: as they were (guard), every other stat wholly', () => [N.live > 2000 && !N.liveDiff.length && !N.liveOther.length, [N.live, N.liveDiff.slice(0, 2), N.liveOther.slice(0, 2)]]);
  await T('5b …and of the chance the even curve has three tenths at the start, less the more of the number is behind', () => [N.liveMoved > 200 && !N.liveMix.length, [N.liveMoved, N.liveMix.length, N.liveMix.slice(0, 3)]]);
  done();
})();
