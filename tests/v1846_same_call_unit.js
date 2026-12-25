// 1.84.31 — the call on Top picks and in the second panel too. The plan the owner said yes to, Dec 25 2026: "one line everywhere". 1.84.24 named the game's own total and
//   spread once and kept the line until it broke, and the tiles, the Live list and "Wait for the drop" say it; Top picks (a reading's own page while
//   the game is on) and ⧉ the second panel still showed the reading's: "Total Points (alternate): Over 199.5 99%" beside "Under 248.5 93%".
//   §1 five made-up games walked: Top picks, the second panel, the tiles and the list name the same lines at the same chances · §2 the order and
//   the words · §3 what stays: a line you took, a settled row, the legs · §4 the second panel's other game · §5 nothing else moves: the readings,
//   the learner's inputs and every count, byte for byte 1.84.28's.
//   Games made up in Real's shapes; nothing leaves the machine.
// Run: node tests/v1846_same_call_unit.js   (RP_FILE=<another copy of the script>: on 1.84.28 §1, §2 and §4 fail)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path'), os = require('os');
const { load: load0, check, done, hasName } = require('./_script'), { gitShow, noHistory } = require('./_git');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const loadOf = file => { const has = hasName(fs.readFileSync(file, 'utf8')); return (names, st = {}, o = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), st, { ...o, file }); }, load = loadOf(FILE);
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').replace(/ (?=[.,:](?:\s|$))/g, '').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : e}`); } check(what, !!r[0], r[0] ? undefined : r[1]); };
const SP = { nba: { P: 4, M: 12, T: [109, 115], pts: [2, 2, 3, 1], gap: 28, step: 30, mk: 'Total Points', PN: ['1st', '2nd', '3rd', '4th'] }, ncaam: { P: 2, M: 20, T: [68, 74], pts: [2, 2, 3, 1], gap: 34, step: 30, mk: 'Total Points', PN: ['1st Half', '2nd Half'] }, nfl: { P: 4, M: 15, T: [21, 24], pts: [7, 3, 7], gap: 430, step: 45, mk: 'Total Points', PN: ['1st', '2nd', '3rd', '4th'] }, nhl: { P: 3, M: 20, T: [2.8, 3.2], pts: [1], gap: 600, step: 45, mk: 'Total Goals', PN: ['1st', '2nd', '3rd'] }, soccer: { P: 2, M: 45, T: [1.2, 1.6], pts: [1], gap: 1900, step: 60, mk: 'Total Goals', PN: ['1st Half', '2nd Half'] } };
const NM = { a: ['RIV', 'Rivers', 'Rivers'], h: ['LKP', 'Lakeport', 'Lakeport'] }, NOW = Date.now();
const recOf = (sp, picks = [], more = {}) => ({ at: NOW - 3 * 3600e3, ver: 'test', kind: 'pre', sport: sp, label: 'RIV @ LKP', names: NM, frac: 1, fracRaw: 1, bar: 60, tb: 85, nr: 1, live: null,
  pred: { summary: 's', winner: { team: 'LKP', win_probability: 64 }, projected_points: { away: SP[sp].T[0], home: SP[sp].T[1] }, team_picks: picks, player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] }, ...more });
const pick = (market, pk, c, more = {}) => ({ market, pick: pk, team: /^(Over|Under)/.test(pk) ? 'game' : pk.split(' ')[0], counts: 'score', confidence: c, alt_pick: '', alt_confidence: 0, reason: 'r', against: 'a', ...more });
const prop = (player, line, c) => ({ player, market: 'Rebounds', pick: 'over', line, projection: line + 3, confidence: c, alt_line: '', alt_confidence: 0, reason: 'r', against: 'a' });
const at = (sp, t, a, h, id = 77) => { const D = SP[sp], len = D.M * 60, p = Math.min(D.P, Math.floor(t / len) + 1), left = Math.max(0, p * len - t), up = sp === 'soccer', s = up ? t : left; return { id, sport: sp, season: 2027, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: p, periodName: D.PN[p - 1], timeRemainingMinutes: Math.floor(s / 60), timeRemainingSeconds: Math.floor(s % 60), awayTeamScore: a, homeTeamScore: h, awayTeam: { id: 1, sport: sp, key: 'RIV', name: 'Rivers' }, homeTeam: { id: 2, sport: sp, key: 'LKP', name: 'Lakeport' }, dateTime: new Date(NOW - 3600e3).toISOString() }; };
const put = (S, sp, preds, g, id = 77) => { const P = { pre: null, live: null, half: null, live2: null, ...preds }; Object.assign(S.cur, { sport: sp, key: `${sp}:${id}`, gameId: id, watch: { sport: sp, id }, game: { ...g, id }, data: P.pre, preds: P, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: NOW, phase: 'done' }); };
const rng = seed => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const NAMES = ['cur', 'settings', 'view', 'ladTot', 'ladSpread', 'lbBuild', 'tagBets', 'nlNow', 'topHtml', 'topPicks', '~d2S', 'd2Set', 'd2Html', 'bglSnap', 'bglRows', 'bglOnTrack', 'predHtml', 'mbLoad', 'mbToggle', 'sgpRefOf', 'icTopOf', '~icTop', 'boardOn', 'shownOf', 'settleOf', 'updateLearn', 'getLearn', 'learnInputs', 'nlLines', 'betOf', 'multiLegs', 'sorted'];
const starred = h => [...String(h).matchAll(/<div class="lr sf[^"]*"><span class="ll">([^<]*)<\/span> <span class="g-[a-f]">(\d+)%<\/span>/g)].map(m => [m[1].replace(/&minus;|−/g, '-'), +m[2]]);
const same = (x, y) => x[0] === y[0] && x[1] === y[1], minus = s => s.replace(/&minus;|−/g, '-');
/** Top picks' cards → { line, c, said, card }; the second panel's rows → the same. */
const topOf = h => String(h).split('<div class="row').slice(1).map(z => ({ line: minus((/<\/span><b>([^<]*)<\/b>/.exec(z) || [])[1] || ''), mk: (/<span class="dim">([^<]*)<\/span><b>/.exec(z) || [])[1] || '', c: +((/<span class="conf[^>]*>(\d+)%/.exec(z) || [])[1]), said: txt((/<div class="lbm[^>]*>([^]*?)<\/div>/.exec(z) || [])[1]), nl: /^ nlr"/.test(z) }));
const d2Of = h => String(h.body).split('<div class="d2r">').slice(1).map(z => { const t = txt((/<span class="d2t">([^]*?)<\/span><span class="conf/.exec(z) || [])[1]), m = /^(.*?): (.*)$/.exec(minus(t)) || [0, '', minus(t)]; return { mk: m[1], line: m[2], c: +((/<span class="conf[^>]*>(\d+)%/.exec(z) || [])[1]), said: txt((/<div class="d2l dim small">(Named|As good|Was as)([^<]*)/.exec(z) || []).slice(1).join('')), mark: (/d2m ([^"]*)"/.exec(z) || [])[1] || '' }; });
const isTot = m => /^Total( Points| Goals)?$/.test(m), D2 = (S, key) => { S.d2Set({ key, tab: 'team' }); return S.d2Html(); };

// ── §1 five games walked ──
const kept = {};
for (const sp of Object.keys(SP)) {
  const D = SP[sp], st = { settings: { minConf: 60, totalsHigh: true, learn: false } }, S = load(NAMES, st), ts = D.T[0] + D.T[1], low = ts < 12, r = rng(sp.length * 7919 + sp.charCodeAt(0)), reg = D.P * D.M * 60;
  const pre = recOf(sp, [pick(D.mk, `Under ${Math.round(ts + (low ? 3 : 0.12 * ts)) + 0.5}`, 86), pick('Spread', low ? 'RIV +1.5' : `RIV +${Math.round(D.T[1] - D.T[0]) + 3.5}`, 66)]); pre.pred.player_props = [prop('Arlo Benn', 5.5, 74), prop('Milo Dent', 4.5, 71)]; S.tagBets(pre.pred, NM, sp);
  let half = null, a = 0, h = 0, bad = [], tp = 0, dp = 0, moved = 0, gone = 0, said = 0;
  for (let t = D.step; t < reg - 5; t += D.step) {
    if (r() < D.step / D.gap) { const k = D.pts[Math.floor(r() * D.pts.length)]; if (r() < D.T[0] / ts) a += k; else h += k; }
    if (!half && t >= reg / 2 + 60) { const fl = 1 - t / reg; half = recOf(sp, [pick(D.mk, `Under ${Math.round(a + h + ts * fl + (low ? 3 : 14)) + 0.5}`, 87)], { at: NOW - 60e3, kind: 'half', frac: fl, fracRaw: fl, live: { away: a, home: h, period: Math.floor(t / (D.M * 60)) + 1 } }); half.pred.projected_points = { away: a + D.T[0] * fl, home: h + D.T[1] * fl }; S.tagBets(half.pred, NM, sp); }
    put(S, sp, { pre, half }, at(sp, t, a, h)); S.cur.boxAt = NOW + t;
    let TS, SS, B, tops, two, N; try { TS = starred(S.ladTot(half || pre)?.html); SS = starred(S.ladSpread(half || pre)?.html); B = S.lbBuild(false).show.filter(x => x.nl); tops = topOf(S.topHtml(pre.pred, pre)); two = d2Of(D2(S, `${sp}:77`)); N = S.nlNow(); } catch (e) { bad.push(`threw ${e.stack.split('\n').slice(0, 3).join(' ')}`); break; }
    const own = pre.pred.team_picks.map(x => x.pick), U = N && N.U, open = C => C && !C.e;
    for (const [who, L] of [['Top picks', tops], ['the second panel', two]]) for (const x of L) {
      if (x.mark === 's-won' || x.mark === 's-lost' || Number.isNaN(x.c)) continue; const tot = isTot(x.mk), spr = x.mk === 'Spread'; if (!tot && !spr) continue; if (who === 'Top picks') tp++; else dp++;
      const tile = tot ? TS : SS; if (/^Named/.test(x.said)) said++;
      if (!/^(?:As|Was as) good as in/.test(x.said) && !tile.some(y => same(y, [x.line, x.c]))) bad.push(`t${t} ${who} ${x.mk} ${x.line} ${x.c}% (${x.said}), the tile ${JSON.stringify(tile)}`);
      if (!/^(?:As|Was as) good as in/.test(x.said) && !B.some(y => minus(String(y.t.promoted ? y.t.alt_pick : y.t.pick)) === x.line && y.pct === x.c)) bad.push(`t${t} ${who} ${x.line} ${x.c}% is no card of the list: ${B.map(y => [y.t.pick, y.pct])}`);
      if (!own.map(minus).includes(x.line)) moved++;
    }
    if (U && U.e && U.e.w === 1) { gone++; if (tops.some(x => isTot(x.mk) && /^Under/.test(x.line)) || two.some(x => isTot(x.mk) && /^Under/.test(x.line))) bad.push(`t${t} the Under has broken, and is still on a list`); }
    if (tops.some((x, i) => i && x.nl && tops[i - 1].c < x.c && !/s-/.test(x.mk) && tops[i - 1].mk !== 'Rebounds')) bad.push(`t${t} the call is under a weaker one`);
  }
  kept[sp] = { st, preS: JSON.stringify(pre), halfS: JSON.stringify(half) };
  T(`1. ${sp}: Top picks ${tp} times and the second panel ${dp} times showed the game's total or spread — each time the tile's and the list's own line, at their chance; ${moved} of them not the line the reading had`, () => [!bad.length && tp > 20 && dp > 20 && moved > 10 && said > 20, [bad.length, bad.slice(0, 4), tp, dp, moved, gone, said]]);
}

// ── §2 the order and the words ──
{
  const S = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: false } }), pre = recOf('nba', [pick('Total Points', 'Under 256.5', 86), pick('LKP Team Total', 'Over 100.5', 88, { team: 'LKP' })]); pre.pred.player_props = [prop('Arlo Benn', 5.5, 74)]; S.tagBets(pre.pred, NM, 'nba');
  put(S, 'nba', { pre }, at('nba', 900, 34, 36)); S.nlNow(); put(S, 'nba', { pre }, at('nba', 1100, 40, 45)); S.cur.boxAt++; const C = S.nlNow(), h = S.topHtml(pre.pred, pre), L = topOf(h), x = L.find(z => isTot(z.mk)), tile = starred(S.ladTot(pre)?.html);
  T('2a. the call is a card of Top picks with its chance now, when it was named and at what', () => [x && x.nl && x.line === `Under ${C.U.k}` && tile.some(y => same(y, [x.line, x.c])) && /^Named (?:before the game|at \S+), \d+%/.test(x.said), [x, tile, C && C.U]]);
  T('2b. …placed by its chance now: nothing weaker stands above it', () => [x && L.indexOf(x) === L.filter(z => z.c > x.c).length, L.map(z => [z.line, z.c])]);
  T('2c. …in its ring\'s colour, not grey as read (the row says it is the call)', () => [/if \(was && !r\.classList\.contains\('nlr'\) && /.test(fs.readFileSync(FILE, 'utf8')) && /<div class="row nlr">/.test(h) && /<span class="conf g-[a-f]" title="Its chance now \(named at \d+%\)">/.test(h), h.slice(0, 500)]);
  const S2 = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: false } }), p2 = recOf('nba', [pick('Total Points', 'Under 229.5', 62, { alt_pick: 'Under 243.5', alt_confidence: 86 })]); S2.tagBets(p2.pred, NM, 'nba'); put(S2, 'nba', { pre: p2 }, at('nba', 300, 12, 10)); S2.nlNow(); put(S2, 'nba', { pre: p2 }, at('nba', 1500, 90, 64)); S2.cur.boxAt++; S2.nlNow(); put(S2, 'nba', { pre: p2 }, at('nba', 1850, 100, 74)); S2.cur.boxAt++; const C2 = S2.nlNow(), y = topOf(S2.topHtml(p2.pred, p2)).find(z => isTot(z.mk));
  T('2d. where the call is another line than this page\'s reading had, the reading\'s own is named after it', () => [y && C2.U && !C2.U.e && y.line === `Under ${C2.U.k}` && y.line !== 'Under 243.5' && / · this reading: Under 243\.5, 86%$/.test(y.said), [y, C2 && C2.U]]);
  T('2e. the folded button says the same line at the same chance', () => { if (!S.icTopOf) return [false, 'none']; const v = S.icTopOf(pre), z = topOf(S.topHtml(pre.pred, pre))[0]; return [v && v.c === z.c, [v, z]]; });
}

// ── §3 what stays ──
{
  const st = { settings: { minConf: 60, totalsHigh: true, learn: false } }, S = load(NAMES, st), pre = recOf('nba', [pick('Total Points', 'Under 256.5', 86), pick('Spread', 'RIV +9.5', 66)]); S.tagBets(pre.pred, NM, 'nba');
  put(S, 'nba', { pre }, at('nba', 900, 34, 36)); S.nlNow(); S.mbToggle(pre.at, S.sgpRefOf(pre.pred.team_picks[0], pre)); S.mbToggle(pre.at, S.sgpRefOf(pre.pred.team_picks[1], pre));
  put(S, 'nba', { pre }, at('nba', 1500, 40, 90)); S.cur.boxAt++; S.nlNow(); put(S, 'nba', { pre }, at('nba', 1900, 46, 96)); S.cur.boxAt++; const C = S.nlNow(), two = d2Of(D2(S, 'nba:77')), top = topOf(S.topHtml(pre.pred, pre));
  T('3a. (guard) a line you took (★) keeps its row as it is: the call has moved on, and nothing stands beside it', () => [S.mbLoad('nba:77').l.length === 2 && C.S && C.S.k !== 9.5 && two.some(x => x.line === 'RIV +9.5') && two.filter(x => x.mk === 'Spread').length === 1 && !two.some(x => x.said) && !top.some(x => x.nl), [S.mbLoad('nba:77').l.length, C && C.S, two, top]]);
  const S2 = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: false } }), p2 = recOf('nba', [pick('Total Points', 'Over 199.5', 88)]); S2.tagBets(p2.pred, NM, 'nba'); put(S2, 'nba', { pre: p2 }, at('nba', 2300, 104, 101)); const z = d2Of(D2(S2, 'nba:77')), o = z.filter(x => isTot(x.mk));
  T('3b. (guard) a row the score has settled stays as it ended: Over 199.5 with 205 on the board', () => [o.length === 1 && o[0].line === 'Over 199.5' && o[0].mark === 's-won', z]);
  T('3c. (guard) before the game and after it both are as they were: the reading\'s own lines', () => { put(S2, 'nba', { pre: p2 }, { ...at('nba', 0, 0, 0), status: 'scheduled', period: 0 }); const a1 = topOf(S2.topHtml(p2.pred, p2)); return [a1.some(x => x.line === 'Over 199.5' && x.c === 88 && !x.nl), a1]; });
  T('3d. (guard) a games list\'s legs stay as read', () => { if (!S.multiLegs) return [false, 'none']; const L = S.multiLegs(pre, 0, 60); return [Array.isArray(L) && L.length === 2 && !L.some(l => l.nl || l.t.nl) && L.every(l => /^(?:Under 256\.5|RIV \+9\.5)$/.test(l.t.pick)), (L || []).map(l => l.t && l.t.pick)]; });
}

// ── §4 the second panel's other game ──
{
  const st = { settings: { minConf: 60, totalsHigh: true, learn: false } }, S = load(NAMES, st), mine = recOf('nba', [pick('Total Points', 'Under 256.5', 86)]), oth = recOf('nba', [pick('Total Points', 'Under 252.5', 87), pick('Spread', 'RIV +9.5', 66)]); S.tagBets(mine.pred, NM, 'nba'); S.tagBets(oth.pred, NM, 'nba'); st['pred:nba:78'] = oth;
  put(S, 'nba', { pre: mine }, at('nba', 900, 34, 36)); const N0 = S.nlNow(), k0 = JSON.stringify(st.linecalls['nba:77']), snap = (t, a, h, n) => S.bglSnap.set('nba:78', { at: NOW + n, game: at('nba', t, a, h, 78), stats: { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] } }, statsAt: NOW + n });
  snap(900, 40, 38, 1); const r1 = d2Of(D2(S, 'nba:78')), K = st.linecalls['nba:78'], t1 = r1.find(x => isTot(x.mk));
  T('4a. another game beside the one on screen: its call by the same rule, kept in the same place', () => [t1 && K && K.U && t1.line === `Under ${K.U.k}` && /^Named /.test(t1.said), [r1, K]]);
  T('4b. …the calls of the game on screen untouched', () => [JSON.stringify(st.linecalls['nba:77']) === k0 && S.nlNow() === N0 && S.cur.key === 'nba:77', [st.linecalls['nba:77']]]);
  snap(1500, 100, 70, 2); const h2 = D2(S, 'nba:78'), K2 = st.linecalls['nba:78'];
  T('4c. …it breaks there as on a tile: no Under on the list, why under the rows, and until when', () => [K2.U && K2.U.e && K2.U.e.w === 1 && !d2Of(h2).some(x => isTot(x.mk) && /^Under/.test(x.line)) && /Under [\d.]+ broken (?:at|in) [^.]*, no longer likely: \d+%[^.]*\. No new line until/.test(txt(h2.body)), [K2.U, txt(h2.body)]]);
  snap(2100, 112, 84, 3); D2(S, 'nba:78'); snap(2130, 112, 84, 4); const r4 = d2Of(D2(S, 'nba:78')), T4 = r4.find(x => isTot(x.mk)); put(S, 'nba', { pre: oth }, at('nba', 2130, 112, 84, 78), 78); S.cur.boxAt++; const tile = starred(S.ladTot(oth)?.html), tx = txt(S.ladTot(oth)?.html);
  T('4d. …and once that game is opened its tile names that very line, named when it was', () => [T4 && tile.some(y => y[0] === T4.line) && tx.includes(T4.said), [T4, tile, tx.slice(0, 300)]]);
  put(S, 'nba', { pre: mine }, at('nba', 960, 34, 36)); const c0 = [0, 0]; const f = S.bglRows('nba:78', at('nba', 2130, 112, 84, 78), S.bglSnap.get('nba:78').stats, { pre: oth });
  T('4e. (guard) the games bar\'s count is still of the reading\'s own rows', () => [f.length === 2 && f.every(x => !x.nl) && S.bglOnTrack(f).of === 2, f.map(x => x.t.pick)]);
}

// ── §5 nothing else moves ──
{
  const BASE = gitShow('f2406d5'); if (!BASE) noHistory('f2406d5', '§5: the learner\'s inputs, the counts and the readings against 1.84.28');
  else {
    const f0 = path.join(os.tmpdir(), `rp-v1846-${process.pid}.js`); fs.writeFileSync(f0, BASE);
    const go = file => { const now0 = Date.now; Date.now = () => NOW; try { return go0(file); } finally { Date.now = now0; } }, go0 = file => { // (the clock held still, one moment for both builds)
      const L = loadOf(file), out = {};
      for (const sp of ['nba', 'nfl', 'nhl']) {
        const D = SP[sp], reg = D.P * D.M * 60, st = { settings: { minConf: 60, totalsHigh: true, learn: true } }, S = L(NAMES, st), { preS, halfS } = kept[sp], pre = JSON.parse(preS), half = JSON.parse(halfS), low = D.T[0] < 12, W = [];
        st[`pred:${sp}:77`] = pre; st[`pred:${sp}:77:half`] = half;
        for (const [f, a, h] of [[0.2, 0.2, 0.25], [0.45, 0.6, 0.4], [0.55, 0.62, 0.55], [0.8, 0.9, 0.8], [0.97, 1, 1.1]]) {
          put(S, sp, { pre, half: f > 0.5 ? half : null }, at(sp, Math.round(reg * f), Math.round(D.T[0] * a), Math.round(D.T[1] * h))); S.cur.boxAt += Math.round(reg * f);
          for (const lm of ['pre', 'live']) { S.view.lmode = lm; S.view.tab = 'team'; const H = String(S.predHtml()); W.push(lm, (H.match(/data-tab="\w+"[^>]*>[^<]*(?:<[^>]*>)?\(\d+\)/g) || H.match(/(?:Team picks|Props)[^(]{0,60}\(\d+\)/g) || []).join('|').replace(/<[^>]+>/g, '')); }
          D2(S, `${sp}:77`); const R = S.bglRows(`${sp}:77`, S.cur.game, null, { pre, half: null }); W.push(JSON.stringify(S.bglOnTrack(R)), JSON.stringify([S.shownOf(pre.pred), S.shownOf(half.pred)]), S.lbBuild(false).show.length);
        }
        const fin = { ...at(sp, reg, low ? 3 : D.T[0] - 2, low ? 4 : D.T[1] + 6), status: 'closed', isClosed: true, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0 }, box = { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] } };
        const se = [pre, half].map(r => S.settleOf(r, sp, fin, box, true)), g = r => ({ picks: [...r.pred.team_picks.map((x, i) => ({ ref: `T${i + 1}`, market: x.market, pick: x.pick, confidence: x.confidence, result: i ? 'loss' : 'win' })), ...r.pred.player_props.map((x, i) => ({ ref: `P${i + 1}`, market: x.market, pick: x.pick, confidence: x.confidence, result: 'win' }))], projections: [], misses: [], tables: null, scoreErr: { total: 3, margin: 2 }, playbook: [] });
        const I = [pre, half].map((r, i) => S.learnInputs(g(r), i ? 'half' : 'pre')); [pre, half].forEach((r, i) => S.updateLearn(sp, i ? 'half' : 'pre', g(r), r, `pred:${sp}:77${i ? ':half' : ''}`, NOW));
        const strip = v => JSON.stringify(v, (k, x) => (k === 'at' && x > NOW - 6e4 ? 0 : x)), { linecalls, pjhist, pjpath, ...rest } = st;
        out[sp] = { W, se: strip(se), I: JSON.stringify(I), pre: JSON.stringify(pre) === preS, half: JSON.stringify(half) === halfS, learn: strip(Object.fromEntries(Object.entries(rest).filter(([k]) => /^(?:learn|pred)/.test(k)))), keys: Object.keys(rest).sort().join(',') };
      }
      return out;
    };
    let A = null, B = null; try { A = go(FILE); B = go(f0); } catch (e) { A = { err: e.stack.split('\n').slice(0, 4).join(' ') }; } finally { fs.rmSync(f0, { force: true }); }
    for (const sp of ['nba', 'nfl', 'nhl']) {
      const a = A && A[sp], b = B && B[sp], dif = (x, y) => { const X = String(x), Y = String(y); let i = 0; while (i < X.length && X[i] === Y[i]) i++; return [X.slice(Math.max(0, i - 60), i + 80), Y.slice(Math.max(0, i - 60), i + 80)]; };
      T(`5a. ${sp}: both readings byte for byte as saved after every page was drawn, and what the learner is given from their review the same`, () => [a && b && a.pre && a.half && a.I === b.I, A && (A.err || [a.pre, a.half])]);
      T(`5b. ${sp}: the learner's record and every saved reading after updateLearn, byte for byte 1.84.28's`, () => [a && b && a.learn === b.learn && a.learn.length > 800, a && b && dif(a.learn, b.learn)]);
      // (1.84.45: the Live list has a card of the total's other line too, as its tile does: its count, and the Live tab's, may be one more. Every other count as it was)
      const live1 = W => W.map((x, i) => (i % 7 === 3 ? String(x).replace(/Team picks \(\d+\)/, 'Team picks') : i % 7 === 6 ? 0 : x)), more = a && b ? a.W.map((x, i) => (i % 7 === 6 ? x - b.W[i] : 0)) : [];
      T(`5c. ${sp}: the settled marks, what each reading showed, the tabs' counts, the games bar's and the list's: the same`, () => [a && b && a.se === b.se && JSON.stringify(live1(a.W)) === JSON.stringify(live1(b.W)) && more.every(d => d === 0 || d === 1) && a.W.some(x => /\(\d+\)/.test(x)), a && b && [dif(a.se, b.se), a.W.filter((x, i) => x !== b.W[i]).slice(0, 4)]]);
      T(`5d. ${sp}: nothing new in storage`, () => [a && b && a.keys === b.keys, a && b && [a.keys, b.keys]]);
    }
  }
}
done();
