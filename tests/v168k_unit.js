// 1.68.0 (k) — Real's polls and the free look, more of them (the watching agents' ideas the user took): Real's over / under poll priced
// as a total card is, the crowd's path as this tab read it again, more poll picks settled from Real's final before the review, how
// crowds that lopsided did on the sport's polls; each side's form in the free look and on a games-list row; today's other games of the
// league against their pre-game reading's total. Everything here is made up in Real's shapes.
//   node tests/v168k_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 1.67.0 but R1's first, which 1.67.0 had right; every "R" check — the review's findings — fails on the build
//   before the review's fixes (be692f9); a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
/** A check whose body may throw (a name the copy lacks): a throw is WRONG, with its message. f → [ok, got]. */
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 44, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener() {}, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const stubDoc = () => { const root = mkEl(); return { createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} } }; };
const H1 = 3600e3;
// (the date-bound sections: Date.now moved to 6 PM UTC of the run's own day, so a game a few hours back is still "today" whatever the hour)
const atSix = at0 => { const d = new Date(at0()); d.setUTCHours(18, 0, 0, 0); const off = d.getTime() - at0(); return () => at0() + off; };

// ── the made-up game: AWY @ HOM, women's college (four 10-minute quarters) ──
const GID = 7101, A = 11, H = 22, NM = { a: ['AWY', 'Away U', 'Away University'], h: ['HOM', 'Home U', 'Home University'] };
const DT = new Date(Date.now() - 2 * H1).toISOString();
const game = (per, mm, ss, a, h, x = {}) => ({ id: GID, sport: 'ncaaw', season: 2027, status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: A, homeTeamId: H, awayTeam: { id: A, key: 'AWY', name: 'Away U' }, homeTeam: { id: H, key: 'HOM', name: 'Home U' }, period: per, periodName: ['', '1st', '2nd', '3rd', '4th', 'OT'][per], timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h, ...x });
const fin = (a, h, x = {}) => game(4, 0, 0, a, h, { status: 'closed', isClosed: true, periodName: 'Final', gameEndDateTime: new Date(Date.now() - 600e3).toISOString(), ...x });
const rows = list => list.map(([a, h], i) => ({ label: ['1st', '2nd', '3rd', '4th', 'OT'][i], sequence: i + 1, awayTeamScore: a, homeTeamScore: h }));
const Q40_80 = rows([[10, 20], [10, 20], [10, 20], [10, 20]]); // (40-80: 20-40 at the half)
const rec0 = (x = {}) => ({ at: Date.now() - 3 * H1, ver: 'test', kind: 'pre', sport: 'ncaaw', label: 'AWY @ HOM', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null, start: DT,
  pred: { summary: 's', winner: { team: 'HOM', win_probability: 97, projected_score: 'AWY 45 - HOM 85' }, projected_points: { away: 45, home: 85 }, team_picks: [], player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] }, ...x });
const live = (names = [], store = {}) => load(['cur', 'view', 'settings', 'mount', ...names], { settings: { totalsHigh: true, minConf: 60, open: true, learn: true }, ...store }, { doc: stubDoc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });
const onScreen = (S, g, data, x = {}) => { Object.assign(S.cur, { game: g, sport: 'ncaaw', key: `ncaaw:${GID}`, gameId: GID, data, preds: { pre: data, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: [], livePeriods: [], liveInjuries: [], boxAt: Date.now(), finalBox: null, ...x }); };
// Real's polls as the reading kept them (rpolls): the spread poll, the over / under, and a "Who wins?"
const SPREAD = { id: 5501, h: 'Spread', q: 'Pick the team to cover the spread', sd: 'HOM by 40.5', o: [{ l: 'AWY', n: 69, s: 'a' }, { l: 'HOM', n: 1163, s: 'h' }] };
const TOTAL = { id: 5502, h: 'Over/under', q: 'Total points 131.5', o: [{ l: 'Over', n: 298 }, { l: 'Under', n: 254 }] };
const WHO = { id: 5503, h: 'Winner', q: 'Who wins?', o: [{ l: 'AWY', n: 30, s: 'a' }, { l: 'HOM', n: 170, s: 'h' }] };
const RP = { at: Date.now() - 3 * H1, l: [SPREAD, TOTAL, WHO] };

// ── 1. Real's over / under poll priced as a total card is ──
{
  const S = live(['rpTotOf', 'rpTotalNowHtml', 'rpollsHtml']);
  T('1. Real\'s over / under poll read as the game\'s total: "Total points 131.5" → 131.5, Over first', () => { const x = S.rpTotOf(TOTAL, NM, 'ncaaw'); return [!!x && x.v === 131.5 && x.ov === 0 && x.un === 1, x]; });
  T('…(guard) not another question: a side\'s total, goals on a basketball game, a poll posted in play, a spread poll', () => {
    const q = [{ ...TOTAL, q: 'HOM total points 70.5' }, { ...TOTAL, q: 'Total goals 131.5' }, { ...TOTAL, lv: 1 }, { ...TOTAL, sd: 'HOM by 40.5' }, { ...TOTAL, q: 'Total points 131.5 in the 1st half' }];
    const got = q.map(P => S.rpTotOf(P, NM, 'ncaaw')); return [got.every(x => x == null), got]; });
  const r = rec0({ rpolls: RP });
  onScreen(S, { ...game(1, 10, 0, 0, 0), status: 'scheduled', dateTime: new Date(Date.now() + H1).toISOString() }, r);
  T('…before the game: "Real\'s poll: Over 131.5 — N% by the reading\'s numbers" (the crowd\'s side; the reading\'s 130 has it under half)', () => { const t = txt(S.rpTotalNowHtml(TOTAL, -1, r)); const m = /^Real's poll: Over 131\.5 — (\d+)% by the reading's numbers$/.exec(t); return [!!m && +m[1] < 50, t]; });
  T('…the reading\'s own option when it picked one: "Under 131.5"', () => { const t = txt(S.rpTotalNowHtml(TOTAL, 1, r)); const m = /^Real's poll: Under 131\.5 — (\d+)% by the reading's numbers$/.exec(t); return [!!m && +m[1] > 50, t]; });
  onScreen(S, game(4, 1, 0, 40, 80), r);
  T('…in play: "Real\'s poll: Over 131.5 — N% now", by the tracker (120 with 1:00 left: the Over is a long way off)', () => { const t = txt(S.rpTotalNowHtml(TOTAL, -1, r)); const m = /^Real's poll: Over 131\.5 — (\d+)% now$/.exec(t); return [!!m && +m[1] < 30, t]; });
  T('…on the Polls tab, under its poll', () => { const t = txt(S.rpollsHtml(r, [], () => '')); return [/Total points 131\.5 .*Real's poll: Over 131\.5 — \d+% now/.test(t), t.slice(0, 500)]; });
  onScreen(S, fin(40, 80), r);
  T('…at the final: "✗ the game went Under (120)" for the crowd\'s Over, "✓" for the reading\'s Under', () => { const o = txt(S.rpTotalNowHtml(TOTAL, -1, r)), u = txt(S.rpTotalNowHtml(TOTAL, 1, r)); return [/^Real's poll: Over 131\.5 — ✗ the game went Under \(120\)$/.test(o) && /^Real's poll: Under 131\.5 — ✓ the game went Under \(120\)$/.test(u), [o, u]]; });
  T('…(guard) never a price: no odds, moneyline or multiplier on it', () => { const h = String(S.rpTotalNowHtml(TOTAL, -1, r)); return [h !== '' && !/odds|moneyline|\$|×/i.test(h) && !/price/i.test(txt(h)), h]; });
}

// ── 2. the crowd's path as this tab read the poll again ──
(async () => {
  {
    const votes = [[298, 254], [330, 270], [380, 270], [430, 270]];
    let at = 0;
    const opt = (id, label, count, pri, ai) => ({ id, odds: null, count, label, pollId: 5502, priority: pri, additionalInfo: { odds: null, ...ai }, isLocked: false });
    const f = async url => { const p = new URL(url).pathname; const v = votes[Math.min(at, votes.length - 1)];
      const body = /^\/polls\/5502$/.test(p) ? { poll: { id: 5502, type: 'singleselect', size: 2, locksAt: '2099-01-01T00:00:00.000Z', additionalInfo: { type: 'totaloverunder', overUnderAmount: '131.5' }, gameId: GID, sport: 'ncaaw', options: [opt(3, 'Over', v[0], 0, { over: true }), opt(4, 'Under', v[1], 1, { over: false })] } } : {};
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    let S = null;
    try {
      S = load(['rpPoll', 'rpNowHtml', 'rpLive', 'rpollsHtml', 'cur', 'view', 'settings', 'wrappedFetch', 'mount'], { settings: { totalsHigh: true, minConf: 60, open: true, learn: true } },
        { fetch: f, doc: stubDoc(), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)) });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      const r = rec0({ rpolls: { at: Date.now() - H1, l: [TOTAL] } }), pre = { ...game(1, 10, 0, 0, 0), status: 'scheduled', dateTime: new Date(Date.now() + H1).toISOString() };
      onScreen(S, pre, r); S.view.open = true; S.view.tab = 'polls';
      const at0 = Date.now;
      try {
        for (let i = 1; i < votes.length; i++) { at = i; Date.now = () => at0() + i * 5 * 60000; await S.rpPoll(); }
        const x = S.rpLive && S.rpLive.get(`ncaaw:${GID}`)?.get('5502');
        T('2. each read again kept in this tab (rpLive): three reads, their votes', () => [!!x && Array.isArray(x.h) && x.h.length === 3 && x.h[2].tn === 700, x && x.h]);
        const t = txt(S.rpNowHtml(TOTAL, 0, r));
        T('…the crowd\'s path under the poll: "Over 54% → 55% → 58% → 61% since the reading · 3 reads over 10 min" (it said 54% → 61%)', () => [/^Real's crowd now: Over 54% → 55% → 58% → 61% since the reading · 3 reads over 10 min · 700 votes \(\+148\)$/.test(t), t]);
        // (the same share twice in a row is one step; RP_HIST reads kept at most)
        for (let i = 0; i < 12; i++) { at = 3; Date.now = () => at0() + (20 + i) * 60000; S.rpLive.get(`ncaaw:${GID}`).get('5502').at = 0; await S.rpPoll(); }
        const x2 = S.rpLive.get(`ncaaw:${GID}`).get('5502'), t2 = txt(S.rpNowHtml(TOTAL, 0, r));
        T('…reads with no new votes keep the path (only a move is kept, 8 at most) and are counted: "15 reads over 26 min"', () => [x2.h.length === 3 && /Over 54% → 55% → 58% → 61% since the reading · 15 reads over 26 min/.test(t2), [x2.h.length, t2]]);
        for (let i = 0; i < 9; i++) { at = 3; votes[3] = [440 + 10 * i, 270]; Date.now = () => at0() + (40 + i) * 60000; S.rpLive.get(`ncaaw:${GID}`).get('5502').at = 0; await S.rpPoll(); }
        const x3 = S.rpLive.get(`ncaaw:${GID}`).get('5502'), t3 = txt(S.rpNowHtml(TOTAL, 0, r));
        T('…at most 8 moves kept, the path cut to the reading\'s share and the last four: "54% → … → 63% → 64% → 65% → 66%"', () => [x3.h.length === 8 && /^Real's crowd now: Over 54% → … → 63% → 64% → 65% → 66% since the reading · 24 reads over 43 min/.test(t3), [x3.h.length, t3]]);
        Date.now = () => at0() + 120 * 60000; const t4 = txt(S.rpNowHtml(TOTAL, 0, r));
        T('R6. (review) the reads\' own stretch, from the first to the last — over an hour later still "24 reads over 43 min", never "in the last 1 h 55 min"', () => [/· 24 reads over 43 min ·/.test(t4), t4]);
        T('…(guard) nothing of it stored', () => [!JSON.stringify(S.store || {}).includes('5502'), Object.keys(S.store || {})]);
      } finally { Date.now = at0; }
      // one read again: 1.66's own words, as before
      const S1 = live(['rpNowHtml', 'rpLive']); const r1 = rec0({ rpolls: { at: Date.now() - H1, l: [TOTAL] } }); onScreen(S1, game(2, 5, 0, 20, 30), r1);
      S1.rpLive.set(`ncaaw:${GID}`, new Map([['5502', { at: Date.now(), o: [{ l: 'Over', n: 330 }, { l: 'Under', n: 270 }], tn: 600, lk: null }]]));
      T('…(guard) one read again with no path kept: "Over 54% → 55% since the reading · 600 votes (+48)"', () => { const t1 = txt(S1.rpNowHtml(TOTAL, 0, r1)); return [t1 === "Real's crowd now: Over 54% → 55% since the reading · 600 votes (+48)", t1]; });
    } catch (e) { check('the crowd\'s path (the run)', false, `threw: ${e && e.stack}`); }
  }

  // ── 3. more poll picks settled from Real's final before the review ──
  {
    const S = live(['pbParse', 'pbEval', 'pbSettle', 'predHtml', 'rpollsHtml']);
    const c = { nm: NM, sp: 'ncaaw' };
    const P = (q, pk, x = {}) => S.pbParse(q, pk, { ...c, ...x });
    T('3. read: a margin "Will HOM win by 10+?" Yes → HOM by 10 or more', () => { const d = P('Will HOM win by 10+?', 'Yes'); return [!!d && d.kind === 'margin' && d.s === 'h' && d.need === 10 && !d.no, d]; });
    T('…"Will AWY win by more than 9.5?" No → AWY by 10, the No', () => { const d = P('Will AWY win by more than 9.5?', 'No'); return [!!d && d.kind === 'margin' && d.s === 'a' && d.need === 10 && d.no, d]; });
    T('…a side\'s total "HOM total points: over or under 75.5?" Over', () => { const d = P('HOM total points: over or under 75.5?', 'Over'); return [!!d && d.kind === 'total' && d.s === 'h' && d.line === 75.5 && d.over && !d.pt, d]; });
    T('…a part\'s winner "Who wins the 1st half?" HOM, a part\'s total "1st half total points over or under 62.5" Under', () => { const a = P('Who wins the 1st half?', 'HOM'), b = P('1st half total points over or under 62.5', 'Under'); return [a?.kind === 'partWin' && a.s === 'h' && a.pt?.n === 1 && a.pt?.k === 'half' && b?.kind === 'total' && !b.s && b.pt?.n === 1 && b.line === 62.5 && !b.over, [a, b]]; });
    T('…"Will HOM lead at halftime?" Yes → the 1st half\'s winner', () => { const d = P('Will HOM lead at halftime?', 'Yes'); return [d?.kind === 'partWin' && d.s === 'h' && d.pt?.n === 1, d]; });
    T('…Real\'s spread poll by its own line: HOM on "HOM by 40.5" → HOM −40.5', () => { const d = P('Pick the team to cover the spread', 'HOM', { sd: 'HOM by 40.5' }); return [d?.kind === 'spread' && d.s === 'h' && d.v === -40.5, d]; });
    T('(guard) left to the review: a margin in a part, a side with a line of its own, a player, the 2nd half\'s margin in a race, two parts', () => {
      const got = [P('Will HOM win by 10+ in the 1st half?', 'Yes'), P('Who wins?', 'HOM -6.5'), P('Kay Starr over or under 20.5 points?', 'Over'), P('Who wins the 1st half and the 2nd half?', 'HOM'), P('Who reaches 20 points first?', 'HOM'), P('Who wins the rest of the game?', 'HOM')];
      return [got.every(x => x == null), got]; });
    const E = (d, a, h, F) => S.pbEval(d, { a, h, F, sp: 'ncaaw' });
    T('3. settled by the final 40-80: HOM by 10+ won · AWY by 10+ "No" won · HOM over 75.5 won (by the score)', () => { const got = [E(P('Will HOM win by 10+?', 'Yes'), 40, 80), E(P('Will AWY win by more than 9.5?', 'No'), 40, 80), E(P('HOM total points: over or under 75.5?', 'Over'), 40, 80)]; return [got.every(x => x && x.done === 'won' && x.by === 'score'), got]; });
    T('…the spread poll HOM −40.5 lost (40 by 40), −40 a push', () => { const a = E(P('Pick the team to cover the spread', 'HOM', { sd: 'HOM by 40.5' }), 40, 80), b = E(P('Pick the team to cover the spread', 'HOM', { sd: 'HOM by 40' }), 40, 80); return [a?.done === 'lost' && b?.done === 'push', [a, b]]; });
    // finalFacts of the final with its rows: the halves 20-40 / 20-40
    const S2 = load(['finalFacts']);
    const FF = (rowsIn, a = rowsIn.reduce((n, x) => n + x.awayTeamScore, 0), h = rowsIn.reduce((n, x) => n + x.homeTeamScore, 0)) => S2.finalFacts('ncaaw', fin(a, h), { gameBoxScore: { periods: rowsIn, teamBoxScores: [] } }, NM, null);
    const F = FF(Q40_80);
    T('…the 1st half\'s winner (HOM 40-20) and its total (60, Under 62.5) from Real\'s period rows — "by the box"', () => { const a = E(P('Who wins the 1st half?', 'HOM'), 40, 80, F), b = E(P('1st half total points over or under 62.5', 'Under'), 40, 80, F); return [a?.done === 'won' && a.by === 'box' && b?.done === 'won' && b.by === 'box', [a, b]]; });
    T('…(guard) no rows that add up to the final: nothing', () => { const bad = FF(rows([[10, 20], [10, 20], [10, 20], [5, 20]]), 40, 80); const a = E(P('Who wins the 1st half?', 'HOM'), 40, 80, bad); const b = E(P('Who wins the 1st half?', 'HOM'), 40, 80, null); return [a == null && b == null, [a, b]]; });
    const FO = FF(rows([[20, 15], [15, 15], [20, 15], [15, 25], [8, 5]])); // (70-70 after regulation — the 1st half 35-30 —, 78-75 in overtime)
    T('…(guard) overtime played: the 2nd half and the 4th quarter are left to the review; the 1st half still settles', () => { const a = E(P('Who wins the 2nd half?', 'HOM'), 78, 75, FO), b = E(P('Who wins the 4th quarter?', 'HOM'), 78, 75, FO), c1 = E(P('Who wins the 1st half?', 'AWY'), 78, 75, FO); return [a == null && b == null && c1?.done === 'won', [a, b, c1]]; });
    T('…(guard) a level part settles nothing', () => { const L = FF(rows([[20, 10], [0, 10], [10, 30], [10, 30]])); return [L.halves && L.halves[0][0] === 20 && L.halves[0][1] === 20 && E(P('Who wins the 1st half?', 'HOM'), 40, 80, L) == null, L.halves]; });
    // soccer: both teams to score and a margin on the 90 minutes — readTruth's strict rules
    {
      const SN = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham', 'Tottenham Hotspur'] };
      const S3 = load(['pbParse', 'pbEval', 'finalFacts']);
      const sg = { id: 9, sport: 'soccer', season: 2027, status: 'closed', isClosed: true, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'FUL' }, homeTeam: { key: 'TOT' }, awayTeamScore: 1, homeTeamScore: 2, period: 2 };
      const SF = S3.finalFacts('soccer', sg, { gameBoxScore: { periods: [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 0 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 2 }], teamBoxScores: [] } }, SN, null);
      const ev = (q, pk) => S3.pbEval(S3.pbParse(q, pk, { nm: SN, sp: 'soccer' }), { a: 1, h: 2, F: SF, sp: 'soccer' });
      T('3. soccer: "Both teams to score?" Yes won, "Will TOT win by 2+?" Yes lost, "Will TOT lead at halftime?" Yes lost — by the box', () => { const got = [ev('Both teams to score?', 'Yes'), ev('Will TOT win by 2+?', 'Yes'), ev('Will TOT lead at halftime?', 'Yes')]; return [got[0]?.done === 'won' && got[1]?.done === 'lost' && got[2]?.done === 'lost' && got.every(x => x.by === 'box'), got]; });
      T('…(guard) no rows for the 90 minutes: nothing, not even who wins (soccer\'s final may hold extra time)', () => { const a = S3.pbEval(S3.pbParse('Both teams to score?', 'Yes', { nm: SN, sp: 'soccer' }), { a: 1, h: 2, F: null, sp: 'soccer' }), b = S3.pbEval(S3.pbParse('Will TOT win?', 'Yes', { nm: SN, sp: 'soccer' }), { a: 1, h: 2, F: null, sp: 'soccer' }); return [a == null && b == null, [a, b]]; });
      // a cup game to extra time: 1-1 after 90 minutes, 1-3 at the end
      const ET = S3.finalFacts('soccer', { ...sg, awayTeamScore: 1, homeTeamScore: 3 }, { gameBoxScore: { periods: [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 0 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 1 }, { label: 'ET1', sequence: 3, awayTeamScore: 0, homeTeamScore: 1 }, { label: 'ET2', sequence: 4, awayTeamScore: 0, homeTeamScore: 1 }], teamBoxScores: [] } }, SN, null);
      const ev2 = (q, pk) => S3.pbEval(S3.pbParse(q, pk, { nm: SN, sp: 'soccer' }), { a: 1, h: 3, F: ET, sp: 'soccer' });
      T('…a cup game to extra time is settled on its 90 minutes (1-1): "Will TOT win by 2+?" lost, "Total goals over or under 2.5?" Under won; "Will TOT win?" level — left alone', () => { const got = [ev2('Will TOT win by 2+?', 'Yes'), ev2('Total goals over or under 2.5?', 'Under'), ev2('Will TOT win?', 'Yes')]; return [got[0]?.done === 'lost' && got[1]?.done === 'won' && got[1].by === 'box' && got[2] == null, got]; });
    }
    // on the Polls tab: before the review, from Real's final — the score's own, and the box's with its words
    const picks = [{ poll: 'Will HOM win by 10+?', pick: 'Yes', confidence: 80 }, { poll: 'Who wins the 1st half?', pick: 'HOM', confidence: 75 }, { poll: 'Pick the team to cover the spread', pick: 'HOM', confidence: 55 }, { poll: 'Who scores more in the paint?', pick: 'HOM', confidence: 60 }];
    const r = rec0({ rpolls: RP, pred: { ...rec0().pred, poll_picks: picks } });
    const tab = (rr, x = {}) => { S.mount(); onScreen(S, fin(40, 80), rr, { livePeriods: Q40_80, ...x }); S.view.tab = 'polls'; S.view.userTab = true; return txt(S.predHtml()); };
    let t = ''; try { t = tab(r); } catch (e) { t = `threw ${e.message}`; }
    T('3. the Polls tab: "Will HOM win by 10+?" Won (by the final score)', () => [/Will HOM win by 10\+\? Yes 80% .{0,200}?Won \(by the final score — the review will confirm\)/.test(t), t.slice(0, 600)]);
    T('…"Who wins the 1st half?" Won (by Real\'s final box — the review will confirm)', () => [/Who wins the 1st half\? HOM 75% .{0,200}?Won \(by Real's final box — the review will confirm\)/.test(t), (t.match(/Who wins the 1st half.{0,200}/) || [])[0]]);
    T('…Real\'s spread poll pick by its own line: Lost', () => [/Pick the team to cover the spread .{0,400}?Lost \(by the final score/.test(t), (t.match(/Pick the team to cover.{0,300}/) || [])[0]]);
    T('…(guard) a question the box doesn\'t settle waits for the review', () => [!/in the paint\? HOM 60% .{0,80}?(Won|Lost)/.test(t), (t.match(/in the paint.{0,120}/) || [])[0]]);
    const rg = { ...r, graded: { at: Date.now(), final: { away: 40, home: 80 }, picks: [{ ref: 'Q2', type: 'poll', result: 'loss', actual: 'HOM lost the 1st half' }] } };
    let t2 = ''; try { t2 = tab(rg); } catch (e) { t2 = `threw ${e.message}`; }
    T('…(guard) the review\'s grade, once it is there, is the one shown', () => [/Who wins the 1st half\? HOM 75% .{0,200}?Lost — HOM lost the 1st half/.test(t2) && !/Who wins the 1st half\? HOM 75% .{0,200}?by Real's final box/.test(t2), (t2.match(/Who wins the 1st half.{0,200}/) || [])[0]]);
    let t3 = ''; try { S.mount(); onScreen(S, game(4, 3, 0, 40, 78), r); S.view.tab = 'polls'; t3 = txt(S.predHtml()); } catch (e) { t3 = `threw ${e.message}`; }
    T('…(guard) nothing settled before the final', () => [!/(Won|Lost) \(by/.test(t3), (t3.match(/Will HOM win by 10.{0,120}/) || [])[0]]);
    let t4 = ''; try { t4 = tab(r, { livePeriods: [] }); } catch (e) { t4 = `threw ${e.message}`; }
    T('…(guard) no period rows read: the 1st half waits, the score\'s own still settle', () => [/Will HOM win by 10\+\? Yes 80% .{0,200}?Won/.test(t4) && !/Who wins the 1st half\? HOM 75% .{0,120}?Won/.test(t4), (t4.match(/Who wins the 1st half.{0,160}/) || [])[0]]);
  }

  // ── 4. how crowds that lopsided did on the sport's polls (the daily walk) ──
  {
    const store = {};
    const who = (id, n0, n1) => ({ id, h: 'Winner', q: 'Who wins?', o: [{ l: 'AWY', n: n0, s: 'a' }, { l: 'HOM', n: n1, s: 'h' }] });
    const saved = (id, fa, fh, polls, x = {}) => { store[`pred:ncaaw:${id}`] = { ...rec0({ rpolls: { at: Date.now() - 5 * 864e5, l: polls } }), at: Date.now() - 5 * 864e5, graded: { at: Date.now() - 4 * 864e5, final: { away: fa, home: fh } }, ...x }; };
    // five finished games with an 80–89% crowd on HOM to win: it won four
    saved(1, 60, 70, [who(11, 15, 85)]); saved(2, 60, 70, [who(21, 12, 88)]); saved(3, 72, 70, [who(31, 18, 82)]); saved(4, 50, 70, [who(41, 14, 86)]); saved(5, 50, 70, [who(51, 16, 84)]);
    saved(6, 50, 70, [{ ...who(61, 4, 15) }]); // (under 20 votes: left out)
    saved(7, 50, 70, [who(71, 15, 85)], { graded: { void: true, at: 1 } }); // (a void review: left out)
    store['pred:ncaaw:8'] = { ...rec0({ rpolls: { at: 1, l: [who(81, 15, 85)] } }), settled: { at: 1, firm: false, final: { away: 70, home: 60 } } }; // (a settlement not made firm: left out)
    store['pred:ncaaw:9'] = { ...rec0({ rpolls: { at: 1, l: [who(91, 10, 90), { ...TOTAL, id: 92, o: [{ l: 'Over', n: 60 }, { l: 'Under', n: 40 }] }] } }), settled: { at: 1, firm: true, final: { away: 70, home: 80 } } }; // (firm: counted — 90+ won, the Over 60% won)
    const S = live(['learnWalkStep', 'LW', 'rcRows', 'rcHtml', 'rpollsHtml'], store);
    T('4. one reading\'s polls against its final: [key, band, won]', () => { const x = S.rcRows('pred:ncaaw:9', store['pred:ncaaw:9']); return [JSON.stringify(x) === JSON.stringify([['ncaaw:9:91', '90+', 1], ['ncaaw:9:92', '60–69', 1]]), x]; });
    try { S.LW.day = ''; S.LW.keys = null; while (S.learnWalkStep(50)) { /* the walk */ } } catch (e) { check('the walk ran', false, String(e && e.stack)); }
    const R = S.store.rpcrowd;
    T('4. the daily walk keeps the record: counts only, per sport and band (rpcrowd)', () => [!!R && R.v === 1 && JSON.stringify(R.s) === JSON.stringify({ ncaaw: { '80–89': [4, 5], '90+': [1, 1], '60–69': [1, 1] } }), R]);
    T('…(guard) nothing but counts in it: no question, option or team', () => [!!R && !/Who wins|AWY|HOM|Over/.test(JSON.stringify(R)), JSON.stringify(R || {})]);
    const r = rec0({ rpolls: { at: 1, l: [who(5503, 30, 170)] } }); onScreen(S, { ...game(1, 10, 0, 0, 0), status: 'scheduled' }, r);
    T('…beside a crowd\'s split: "80–89% crowds on NCAAW polls won 4 of 5"', () => { const t = txt(S.rcHtml(who(5503, 30, 170), r)); return [t === '80–89% crowds on NCAAW polls won 4 of 5', t]; });
    T('…on the Polls tab under the poll', () => { const t = txt(S.rpollsHtml(r, [], () => '')); return [/Who wins\? AWY 15% 30 HOM 85% 170 .{0,80}80–89% crowds on NCAAW polls won 4 of 5/.test(t), t.slice(0, 300)]; });
    T('…(guard) none under 5 polls in its band (the 90+ band has 1), nor beside a poll of a kind the record doesn\'t count (a stat battle, a part)', () => { const a = txt(S.rcHtml(who(5503, 5, 195), r)), b = txt(S.rcHtml({ id: 9, h: 'x', q: 'Who scores more in the paint?', o: [{ l: 'AWY', n: 30, s: 'a' }, { l: 'HOM', n: 170, s: 'h' }] }, r)), c2 = txt(S.rcHtml({ id: 10, h: 'x', q: 'Who wins the 1st half?', o: [{ l: 'AWY', n: 30, s: 'a' }, { l: 'HOM', n: 170, s: 'h' }] }, r)); return [a === '' && b === '' && c2 === '', [a, b, c2]]; });
    T('…(guard) never a reading\'s input: the record is not the learner\'s crowd record (L.crowd) and not in the briefing\'s words', () => [!/rpcrowd|rcGet|rcHtml/.test((SRC.match(/function learnBlock[^]*?\n  }\n/) || [''])[0]) && !/rcGet\(|rpcrowd/.test((SRC.match(/function crowdLine[^]*?\n  }\n/) || [''])[0]), null]);
  }

  // ── 5. each side's form in the free look and on a games-list row ──
  {
    // Real's schedule rows as the free look keeps them: [season, score, outcome, venue], oldest first
    const R = (s, sc, o, v) => [s, sc, o, v];
    const x = { v: 1, s: 2027, t: [A, H], k: ['AWY', 'HOM'], sch: {
      [A]: [R(2026, '70-60', 'W', 'vs'), R(2027, '60-70', 'L', '@'), R(2027, '72-60', 'W', 'vs'), R(2027, '55-68', 'L', '@'), R(2027, '66-64', 'W', '@'), R(2027, '81-59', 'W', 'vs'), R(2027, '58-75', 'L', '@')],
      [H]: [R(2027, '90-50', 'W', 'vs'), R(2027, '88-52', 'W', 'vs'), R(2027, '61-64', 'L', '@'), R(2027, '95-40', 'W', 'vs'), R(2027, '77-70', 'W', 'vs'), R(2027, '84-60', 'W', '@'), R(2027, '70-72', 'L', 'vs')] } };
    const S = live(['fmSide', 'fmTxt', 'fmHtml', 'fmRowHtml', 'fmPickHtml', 'flHtml'], { flSt: { [`ncaaw:${GID}`]: { ask: Date.now() - 60000, n: 1, ok: Date.now() - 60000, x } } });
    T('5. each side\'s last 5 this season, oldest first, the average margin and the record where it plays tonight', () => { const W = S.fmTxt(x, null, 'ncaaw'); return [W[0] === 'AWY W L W W L · avg +1 · 1-3 away' && W[1] === 'HOM L W W W L · avg +16 · 4-1 at home', W]; });
    T('…the list row\'s words: "AWY W L W W L avg +1, 1-3 away · HOM …"', () => { const t = txt(S.fmRowHtml({ sport: 'ncaaw', id: GID, key: `ncaaw:${GID}` })); return [t === 'form: AWY W L W W L avg +1, 1-3 away · HOM L W W W L avg +16, 4-1 at home', t]; });
    T('…(guard) last season\'s games never in it, and a side with fewer says so: "(3 games)"', () => { const y = { ...x, sch: { [A]: [R(2026, '70-60', 'W', 'vs'), R(2027, '60-70', 'L', '@'), R(2027, '72-60', 'W', 'vs'), R(2027, '66-64', 'W', '@')], [H]: [] } }; const W = S.fmTxt(y, null, 'ncaaw'); return [W[0] === 'AWY L W W · avg +1 (3 games) · 1-1 away' && W[1] === '', W]; });
    T('…soccer: drawn games and a won-drawn-lost record', () => { const y = { v: 1, s: 2027, t: [1, 2], k: ['FUL', 'TOT'], sch: { 1: [R(2027, '1-1', 'T', '@'), R(2027, '2-0', 'W', 'vs'), R(2027, '0-1', 'L', '@')], 2: [R(2027, '3-1', 'W', 'vs')] } }; const W = S.fmTxt(y, null, 'soccer'); return [W[0] === 'FUL D W L · avg +0.3 (3 games) · 0-1-1 away' && W[1] === 'TOT W · avg +2.0 (1 game) · 1-0-0 at home', W]; });
    onScreen(S, { ...game(1, 10, 0, 0, 0), status: 'scheduled', dateTime: new Date(Date.now() + H1).toISOString() }, null, { phase: 'nokey' });
    let h = ''; try { h = txt(S.flHtml('set')); } catch (e) { h = `threw ${e.message}`; }
    T('5. the free look box: "Form, last 5: AWY W L W W L · avg +1 · 1-3 away HOM …"', () => [/Free look .*Form, last 5: AWY W L W W L · avg \+1 · 1-3 away HOM L W W W L · avg \+16 · 4-1 at home/.test(h), h.slice(0, 400)]);
    T('…the picker\'s game not read yet carries it too', () => { const t = txt(S.fmPickHtml({ sport: 'ncaaw', id: GID, key: `ncaaw:${GID}` }, new Map())); return [/^form: AWY W L W W L avg \+1, 1-3 away · HOM/.test(t), t]; });
    T('…(guard) not beside a game the picker has a reading of', () => { const t = txt(S.fmPickHtml({ sport: 'ncaaw', id: GID, key: `ncaaw:${GID}` }, new Map([[`ncaaw:${GID}`, rec0()]]))); return [t === '', t]; });
    T('…wired: the list row after its model line, the picker after its note (source)', () => [/\(flLine\(g(?:, [^)]*\)?)?\)\)\}\$\{nws\}\$\{nop\}/.test(SRC) && /fmRowHtml\(g\)\}` : ''\)\)\(flLine\(g/.test(SRC) && /\(mxPickNote\(g, recs\)\)\}\$\{fmPickHtml\(g, recs\)\}/.test(SRC), null]);
    T('…(guard) a free look is still no reading: no request, nothing stored by the form', () => [!/realGet|gs\(|gsOk\(/.test((SRC.match(/const FM_N = 5;[^]*?\/\*\* The panel drawn again once a free look is in/) || ['realGet'])[0]), null]);
  }

  // ── 6. today's other games of the league against their pre-game reading's total ──
  {
    const at6 = Date.now; Date.now = atSix(at6); // (the day's games 1–4 h before an hour ago: a fixed 6 PM UTC, so the run's own hour never moves them to another day)
    const day = Date.now() - 1 * H1;
    const ix = { v: 1, g: {
      'ncaaw:1': { s: 'ncaaw', id: '1', l: 'BCU @ DCU', st: day - 4 * H1, f: [60, 70], pp: [58, 64], sl: { pre: 'p' } },
      'ncaaw:2': { s: 'ncaaw', id: '2', l: 'ECU @ FCU', st: day - 3 * H1, f: [80, 75], pp: [70, 70], sl: { pre: 'p', live: 'l' } }, // (an in-game reading too: its pre-game reading read from its slot)
      'ncaaw:3': { s: 'ncaaw', id: '3', l: 'GCU @ HCU', st: day - 2 * H1, f: [50, 52], pp: [60, 60], sl: { pre: 'p' } },
      'ncaaw:4': { s: 'ncaaw', id: '4', l: 'ICU @ JCU', st: day - 1 * H1, pp: [60, 60], sl: { pre: 'p' } }, // (not final: left out)
      'nba:5': { s: 'nba', id: '5', l: 'BOS @ NYK', st: day - 3 * H1, f: [120, 110], pp: [110, 110], sl: { pre: 'p' } }, // (another league)
      'ncaaw:6': { s: 'ncaaw', id: '6', l: 'KCU @ LCU', st: day - 50 * H1, f: [70, 70], pp: [60, 60], sl: { pre: 'p' } }, // (another day)
      [`ncaaw:${GID}`]: { s: 'ncaaw', id: String(GID), l: 'AWY @ HOM', st: day, pp: [45, 85], sl: { pre: 'p' } } } };
    const store = { gamesIdx: ix, 'pred:ncaaw:2': rec0({ label: 'ECU @ FCU', pred: { ...rec0().pred, projected_points: { away: 72, home: 74 } } }) };
    const S = live(['tcHtml', 'predHtml'], store);
    const g = game(2, 4, 0, 20, 30, { dateTime: new Date(day).toISOString() }); onScreen(S, g, rec0({ start: g.dateTime }));
    let h0 = ''; try { h0 = txt(S.tcHtml(S.cur.data)); } catch (e) { h0 = `threw ${e.message}`; }
    await new Promise(res => setTimeout(res, 60));
    let h1 = ''; try { h1 = txt(S.tcHtml(S.cur.data)); } catch (e) { h1 = `threw ${e.message}`; }
    T('6. first nothing (a pre-game slot to read, off the draw — never half a card), then the card', () => [h0 === '' && h1 !== '', [h0, h1.slice(0, 80)]]);
    T('…"Today\'s other NCAAW games read here: 3 final — 2 over the pre-game reading\'s total, 1 under · ±0 on average" (+8, +9, −18)', () => [/^Today's other NCAAW games read here: 3 final — 2 over the pre-game reading's total, 1 under · ±0 on average/.test(h1), h1]);
    T('…each game: "BCU 60-70 DCU (read 122, +8) · ECU 80-75 FCU (read 146, +9) · GCU 50-52 HCU (read 120, −18)"', () => [/BCU 60-70 DCU \(read 122, \+8\) · ECU 80-75 FCU \(read 146, \+9\) · GCU 50-52 HCU \(read 120, −18\)$/.test(h1), h1]);
    let hp = ''; try { S.mount(); S.view.tab = 'team'; hp = txt(S.predHtml()); } catch (e) { hp = `threw ${e.message}`; }
    T('…under the tiles', () => [/Today's other NCAAW games read here/.test(hp), hp.slice(0, 300)]);
    onScreen(S, fin(40, 80, { dateTime: new Date(day).toISOString() }), rec0({ start: g.dateTime }));
    T('…(guard) none at the final', () => [txt(S.tcHtml(S.cur.data)) === '', null]);
    const S2 = live(['tcHtml'], { gamesIdx: { v: 1, g: { 'ncaaw:1': ix.g['ncaaw:1'] } } }); onScreen(S2, g, rec0({ start: g.dateTime }));
    T('…(guard) none from one game alone', () => [txt(S2.tcHtml(S2.cur.data)) === '', null]);
    // soccer: the same competition only, by Real's own conference
    const SX = { v: 1, g: { 'soccer:1': { s: 'soccer', id: '1', l: 'ARS @ CHE', st: day - 3 * H1, f: [2, 1], pp: [1.2, 1.3], sl: { pre: 'p' } }, 'soccer:2': { s: 'soccer', id: '2', l: 'LIV @ MCI', st: day - 2 * H1, f: [0, 0], pp: [1.4, 1.5], sl: { pre: 'p' } } } };
    const S3 = live(['tcHtml'], { gamesIdx: SX }); const sg = { ...g, sport: 'soccer', conference: 'Premier League' };
    Object.assign(S3.cur, { game: sg, sport: 'soccer', key: `soccer:${GID}`, data: { ...rec0(), sport: 'soccer' }, preds: {}, phase: 'done' });
    T('…(guard) soccer: a game whose competition the panel doesn\'t hold is left out (Real\'s store has none here)', () => [txt(S3.tcHtml(S3.cur.data)) === '', null]);
    T('…(guard) from this browser alone: no request, no Claude call in it (source)', () => [!/realGet|askClaude|claudeJson|GM_xmlhttpRequest/.test((SRC.match(/const TC_MIN = 2[^]*?\/\*\* The games being read now/) || ['realGet'])[0]), null]);
    Date.now = at6;
  }

  // ── its review ──
  {
    // R1. a poll pick the review graded void stays the review's; after a review nothing says "the review will confirm"
    const S = live(['predHtml']);
    const picks = [{ poll: 'Will HOM win by 10+?', pick: 'Yes', confidence: 70 }, { poll: 'Who wins the 1st half?', pick: 'HOM', confidence: 75 }, { poll: 'Who wins?', pick: 'HOM', confidence: 90 }];
    const r = rec0({ pred: { ...rec0().pred, poll_picks: picks }, graded: { at: Date.now() - 60e3, final: { away: 40, home: 80 }, picks: [{ ref: 'Q1', type: 'poll', market: 'Will HOM win by 10+?', pick: 'Yes', result: 'void', actual: "Real's numbers can't settle it" }] } });
    let t = ''; try { S.mount(); onScreen(S, fin(40, 80), r, { livePeriods: Q40_80 }); S.view.tab = 'polls'; S.view.userTab = true; t = txt(S.predHtml()); } catch (e) { t = `threw ${e.message}`; }
    T('R1. (review — 1.67.0 had it right) a pick the review graded void: "Not settled — the review couldn\'t tell", never settled by the box over it', () => [/Will HOM win by 10\+\? Yes 70% Not settled — the review couldn't tell/.test(t) && !/Will HOM win by 10\+\? Yes 70% Won/.test(t), (t.match(/Will HOM win by 10.{0,160}/) || [])[0]]);
    T('…a pick the review left out: "Won (by Real\'s final box)" — no "the review will confirm" once it has been', () => [/Who wins the 1st half\? HOM 75% Won \(by Real's final box\)/.test(t), (t.match(/Who wins the 1st half.{0,120}/) || [])[0]]);
    T('…nor on what the score alone settles: "Won (by the final score)"', () => [/Who wins\? HOM 90% Won \(by the final score\)/.test(t) && !/the review will confirm/.test(t), (t.match(/Who wins\? HOM 90%.{0,120}/) || [])[0]]);
  }
  {
    // R2. soccer's Today card: the competition kept on the saved reading (cp) and the games index
    const atR2 = Date.now; Date.now = atSix(atR2); // (as section 6: a fixed 6 PM UTC)
    const day = Date.now() - H1;
    const SX = { v: 1, g: { 'soccer:1': { s: 'soccer', id: '1', l: 'ARS @ CHE', st: day - 3 * H1, f: [2, 1], pp: [1.2, 1.3], sl: { pre: 'p' }, cp: 'Premier League' }, 'soccer:2': { s: 'soccer', id: '2', l: 'LIV @ MCI', st: day - 2 * H1, f: [0, 0], pp: [1.4, 1.5], sl: { pre: 'p' }, cp: 'Premier League' },
      'soccer:3': { s: 'soccer', id: '3', l: 'BAR @ RMA', st: day - 2 * H1, f: [3, 3], pp: [1.4, 1.5], sl: { pre: 'p' }, cp: 'LaLiga' } } };
    const S = live(['tcHtml', 'glEntry'], { gamesIdx: SX });
    const sg = { ...game(1, 10, 0, 0, 0), sport: 'soccer', status: 'scheduled', dateTime: new Date(day).toISOString(), conference: 'Premier League' };
    Object.assign(S.cur, { game: sg, sport: 'soccer', key: `soccer:${GID}`, data: { ...rec0(), sport: 'soccer', start: sg.dateTime }, preds: {}, phase: 'done' });
    let t = ''; try { t = txt(S.tcHtml(S.cur.data)); } catch (e) { t = `threw ${e.message}`; }
    T('R2. (review) soccer: "Today\'s other Premier League games read here: 2 final — …" (LaLiga\'s left out)', () => [/^Today's other Premier League games read here: 2 final — 1 over the pre-game reading's total, 1 under/.test(t) && /ARS 2-1 CHE \(read 2\.5, \+0\.5\) · LIV 0-0 MCI \(read 2\.9, −2\.9\)$/.test(t), t]);
    T('…the games index keeps a reading\'s competition (glEntry), and a soccer reading is saved with Real\'s own (run())', () => { const e = S.glEntry('soccer', 4, { pre: { at: 1, label: 'FUL @ TOT', cp: 'Premier League', start: sg.dateTime, pred: { projected_points: { away: 1, home: 1 } } } }); return [!!e && e.cp === 'Premier League' && /if \(sport === 'soccer' && typeof game\.conference === 'string' && game\.conference\.trim\(\)\) out\.cp = game\.conference\.trim\(\)\.slice\(0, 40\);/.test(SRC), e && e.cp]; });
    Date.now = atR2;
  }
  {
    // R3. Real's over / under poll in soccer after extra time: the mark and its words agree, on the 90 minutes
    const SN = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] };
    const S = live(['rpTotalNowHtml']);
    const TG = { id: 9, h: 'Over/under', q: 'Total goals 2.5', o: [{ l: 'Over', n: 300 }, { l: 'Under', n: 100 }] };
    const r = rec0({ sport: 'soccer', label: 'FUL @ TOT', names: SN, pred: { ...rec0().pred, winner: { team: 'TOT', win_probability: 60 }, projected_points: { away: 1.1, home: 1.5 } }, rpolls: { at: Date.now() - 3 * H1, l: [TG] } });
    const sg = { id: GID, sport: 'soccer', season: 2027, status: 'closed', isClosed: true, dateTime: DT, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'FUL' }, homeTeam: { id: 2, key: 'TOT' }, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 2, gameEndDateTime: new Date(Date.now() - 600e3).toISOString() };
    const per = [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 0 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 1 }, { label: 'ET1', sequence: 3, awayTeamScore: 0, homeTeamScore: 1 }, { label: 'ET2', sequence: 4, awayTeamScore: 0, homeTeamScore: 0 }];
    Object.assign(S.cur, { game: sg, sport: 'soccer', key: `soccer:${GID}`, gameId: GID, data: r, preds: { pre: r, live: null, half: null, live2: null }, phase: 'done', livePeriods: per, liveTeamBox: [], finalBox: `soccer:${GID}`, liveBox: null });
    let u = '', o = '', n = ''; try { u = txt(S.rpTotalNowHtml(TG, 1, r)); o = txt(S.rpTotalNowHtml(TG, 0, r)); S.cur.livePeriods = []; n = txt(S.rpTotalNowHtml(TG, 1, r)); } catch (e) { u = `threw ${e.message}`; }
    T('R3. (review) soccer after extra time (1-1 after 90, 1-2 final): "✓ the game went Under (2)", the Over "✗ the game went Under (2)"', () => [u === "Real's poll: Under 2.5 — ✓ the game went Under (2)" && o === "Real's poll: Over 2.5 — ✗ the game went Under (2)", [u, o]]);
    T('…with no rows for its 90 minutes, no number: "the game went …" (never the final\'s 3)', () => [/^Real's poll: Under 2\.5 — [✓✗] the game went (Over|Under)$/.test(n), n]);
  }
  {
    // R4 / R5. pbParse and rpTotOf: a team's total names its side; a total says what it totals
    const S = live(['pbParse', 'rpTotOf', 'rcRows', 'rpollsOf']);
    const c = { nm: NM, sp: 'ncaaw' };
    T('R4. (review) "Team total points: over or under 110.5?" with no side named is the review\'s — never the game\'s total', () => { const d = S.pbParse('Team total points: over or under 110.5?', 'Under', c); return [d == null, d]; });
    T('…(guard) "HOM team total points: over or under 75.5?" still a side\'s total', () => { const d = S.pbParse('HOM team total points: over or under 75.5?', 'Over', c); return [d?.kind === 'total' && d.s === 'h', d]; });
    const opt = (id, label, count, pri, ai) => ({ id, count, label, pollId: 501, priority: pri, additionalInfo: { ...ai } });
    const poll = { poll: { id: 501, type: 'singleselect', additionalInfo: { type: 'totaloverunder', overUnderAmount: '88.5' }, homeTeamId: H, awayTeamId: A, options: [opt(7, 'Over', 10, 0, { over: true }), opt(8, 'Under', 30, 1, { over: false })] } };
    const post = { id: 5, content: { nodes: [{ size: 2, type: 'Poll', pollId: 501 }] }, additionalInfo: { pollId: 501 }, header: 'Over/under' };
    let P = null; try { P = S.rpollsOf({ polls: [poll], posts: { posts: [post] } }).l[0]; } catch { P = null; }
    T('R5. (review) a total poll whose words don\'t say what it totals ("Total 88.5", "Over/under" — Real\'s kind is a rebounds total too): not priced, not settled, not counted', () => {
      const a = P ? S.rpTotOf(P, NM, 'ncaaw') : 'no poll', b = S.pbParse('Total 88.5', 'Under', c), rc = S.rcRows('pred:ncaaw:77', { ...rec0({ rpolls: { at: 1, l: [{ ...P, o: [{ l: 'Over', n: 10 }, { l: 'Under', n: 30 }] }] } }), graded: { at: 1, final: { away: 40, home: 40 } } });
      return [!!P && P.q === 'Total 88.5' && a == null && b == null && Array.isArray(rc) && rc.length === 0, [P && P.q, a, b, rc]]; });
    T('…(guard) its header may say it: "Total 131.5" under "Total points" is priced', () => { const x = S.rpTotOf({ ...TOTAL, q: 'Total 131.5', h: 'Total points' }, NM, 'ncaaw'); return [!!x && x.v === 131.5, x]; });
  }

  // ── the wiring ──
  T('wired: the Polls tab draws the total and the crowd\'s record under each poll; the walk keeps the record', () => [/const tl = \(P, o\) => `\$\{rpNowHtml\(P, o, r\)\}\$\{rpSpreadNowHtml\(P, r\)\}\$\{rpTotalNowHtml\(P, o, r\)\}\$\{rcHtml\(P, r\)\}`/.test(SRC) && /rcPut\(LW\.rc, rcRows\(k, r\)\)/.test(SRC) && /rcDone\(LW\.rc\)/.test(SRC), null]);
  done();
  process.exit(process.exitCode || 0);
})();
