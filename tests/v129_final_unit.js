// (1.96.0: the NHL's clock is read out of its play-by-play page, the plays with it, where /landing was: the owner, Dec 31 2026: "Count a point or stat as soon as play-by-play has it")
// 1.29 — the final review's fixes (round 1), each a check that fails on the script before them (de1b803):
//  1. the outside scoreboards are not asked while the live lines are paused (Real's sign-in lapsed) or stale (Real stopped answering) —
//     no clock is taken from them then (extTick, as boxSoonFire and Real's own clock read);
//  2. baseball from a level 9th / extra innings: a run line's band and projection come from the very outcomes its price reads (xiGame), and
//     the moneyline's too where those give its own price (extra innings) — never "projected BOS +2.100" once a walk-off has ended it;
//  3. the panel's own lines the score settled while a reading was made are marked, not deleted: hidden while the mark holds, back when
//     Real's store takes the goal back, graded at the final;
//  4. level late in regulation (NHL 3-3 with 0:40 left, NBA level with 0:05): no calm band that states a range the game can't end in;
//  5. the NHL's CDN serving one stale copy again and again (Age past 60), or a frozen origin served fresh: one sighting, asked at ~20 s;
//     a copy more than a minute above Real's own clock is set aside;
//  6. keyed(): a club's code beside a town makes it another club ("Paris FC", "FC Dallas", "Toronto FC");
//  7. keyed(): the nickname Real's own name ends with ("Minnesota Timberwolves" → "Timberwolves", "Indiana Hoosiers" → "Hoosiers");
//  8. the folded list never shows one line twice (one copy of a pick by name, one by key).
// Round 2 (checks marked "round 2" fail on round 1's script, d12d5f2 — most pass on de1b803, which they bring back):
//  2. the moneyline's band and projection in a level 9th stay its own every half-inning, "End 9th" too — never switching to the game's
//     outcomes where two prices happen to meet; in extra innings with a reading made there, its own every half-inning too;
//  3. a panel line a take-back reopened, ended the other way: shown with its ✓ / ✗ — the tab and the Results line count the same lines;
//  4. a level game keeps its band where it still holds the final (NFL 17-17 with 12:00 left, NBA 100-100 with 4:00), and the band never
//     blinks back on as the clock runs down without a score.
// Round 3 (checks marked "round 3" fail on round 2's script, 5c59948):
//  1. the moneyline level in the 9th shows no band (its plain band, the inning's rest, said "likely BOS 0" of a game that can't end level);
//  2+4. a mark Real's take-back undid stays undone (rsReopen): a reopened line that later wins the way it was marked stays on the tab with
//     its ✓, in Top picks, and is graded; a /light behind Real's live store is no take-back;
//  3. tickCalm hides a level line's band where a redraw's test would drop it (lvc), never narrowing it to "likely BOS 0" between redraws.
// Round 4 (checks marked "round 4" fail on round 3's script, 3229113):
//  1. a take-back the 15-s clock read of /light sees first (no live store — the read that usually sees it first) lets go of the marks it
//     undid, as the live check's read does (rsRead: every read the panel takes a score from);
//  2. a level line's tickCalm cut is kept in game seconds between redraws (lvlTickMemo) — a redraw a few seconds later doesn't bisect afresh
//     — and the band and the cut are the very ones a fresh look gives;
//  3. keyed(): "Sheffield Wednesday" is a club, never "SHU Wednesday" (KEYED_DAY_CLUB).
// Round 5 (fails on round 4's script, d104b7a): the 15-s clock read leaves an answer older than the score on screen (asked before a live
//  check that read the goal) — never the score or clock put back, never taken for a take-back.
// Round 6 (fail on round 5's script, ac15bae):
//  1. the clock read's sighting is dated like its score (when it was asked), so a render's noteClock never notes it a second time with
//     another date — a stoppage Real's reads showed three times running holds (1.24.2), never creeping down;
//  2. a started window that runs to the end with overtime in it (a 2nd half, a 4th quarter, the rest of the game) is tested like the whole
//     game: level in the last seconds, no band the game can't end in ("likely BOS 0", "likely BUF 0").
// Round 7 (fails on round 6's script, 6804cd5): a rest-of-the-game line drawn while the game shows a moment before the reading's keeps
//  its own tickCalm cut — never the whole game's line's, or the whole game's its (the window's share in lvlTickMemo's key).
//   node tests/v129_final_unit.js        (V129_FILE=<an older copy of the script> runs the same checks on it)
const { load: load17, check, done } = require('./_script'), { nrLoad } = require('./_n1790'), load = nrLoad(load17); // (1.79.0 (R): the live line's "Needs N in 17m · 1.15× normal" read back in 1.70.12's words — tests/_n1790.js)
const FX = require('./_extclock_fixtures.json');
const FILE = process.env.V129_FILE ? { file: process.env.V129_FILE } : {};
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
const sec = async (name, fn) => { try { await fn(); } catch (e) { skew = 0; check(`${name}: ran without an error`, false, String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')); } };

/** (1.83.5) A short rest, then as long as it takes (20 s at most) for what the next check is about: on a machine busy with other tests 30 and 50 ms were not enough. */
const till = async (ms, f) => { const rest = n => new Promise(r => setTimeout(r, n)); await rest(ms); for (const t = performance.now(); performance.now() - t < 20000 && !f();) await rest(10); await rest(10); };
(async () => {
  // ── 1. paused / stale: the outside scoreboards rest ───────────────────────────────────────────────────────────────────────────────────
  await sec('1. paused / stale: the outside scoreboards rest', async () => {
    const liveUtah = () => ({ id: 77, sport: 'nhl', status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: 4, timeRemainingSeconds: 40, awayTeamScore: 1, homeTeamScore: 2, dateTime: '2026-12-04T03:00:00Z', awayTeam: { key: 'UTAH', name: 'Mammoth' }, homeTeam: { key: 'VGK', name: 'Golden Knights' } });
    const json = (status, body = {}) => ({ status, ok: status >= 200 && status < 300, headers: { get: k => (k === 'content-type' ? 'application/json' : null) }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } });
    const run = async kind => {
      skew = 0; const reqs = [], mode = { v: 'up' };
      const answer = (o, j, age) => { reqs.push({ url: o.url, method: o.method, at: Date.now() }); o.onload({ status: 200, responseHeaders: age != null ? `age: ${age}\r\n` : '', responseText: JSON.stringify(j), finalUrl: o.url }); return { abort() {} }; };
      const gm = o => (/\/v1\/score\//.test(o.url) ? answer(o, FX.nhl_score, 3) : /\/play-by-play/.test(o.url) ? answer(o, FX.nhl_landing, 1) : /espn.*scoreboard\?dates=/.test(o.url) ? answer(o, FX.espn_nhl)
        : /espn.*scoreboard\/\d+/.test(o.url) ? answer(o, FX.espn_nhl.events.find(e => e.id === '401892853')) : undefined);
      const fetch = async url => { if (mode.v === 'down') throw new TypeError('Failed to fetch'); return json(200, /\/light/.test(url) ? { game: liveUtah() } : {}); };
      const S = load(['extTick', 'cur', 'view', 'pausedFor', 'staleFor', 'liveCheck', 'wrappedFetch', 'setUi(v) { ui = v; }'], {}, { ...FILE, gm, fetch, setTimeout: fn => setTimeout(fn, 0), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
      Object.assign(S.cur, { key: 'nhl:77', sport: 'nhl', watch: { id: 77, sport: 'nhl' }, gameId: 77, game: liveUtah(), gameAt: Date.now(), data: { sport: 'nhl', label: 'UTAH @ VGK', names: { a: ['UTAH', 'Utah', 'Mammoth'], h: ['VGK', 'Vegas', 'Golden Knights'] } }, preds: { pre: null, live: null, half: null, live2: null } });
      S.view.open = true;
      S.setUi({ body: { querySelector: sel => (/\.gclk|data-t="1"/.test(sel) ? { nodeType: 1 } : null), querySelectorAll: () => [] } }); // (the LIVE line's clock on screen, as predHtml draws it while paused)
      if (kind === 'stale') { await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } }); mode.v = 'down'; }
      let first = null, blocked = 0;
      for (let s = 0; s < 600; s++) {
        skew = s * 1000;
        if (s % 60 === 0) { try { await S.liveCheck(); } catch { /* as the interval would */ } }
        S.extTick();
        if (S.pausedFor() > 0 || S.staleFor() > 0) { blocked++; if (first == null) first = Date.now(); }
      }
      return { blocked, after: first == null ? -1 : reqs.filter(r => r.at >= first).length, before: first == null ? reqs.length : reqs.filter(r => r.at < first).length, methods: [...new Set(reqs.map(r => r.method))] };
    };
    const P = await run('pause'), T = await run('stale');
    check('1. lines paused (Real\'s sign-in lapsed): the outside scoreboards are not asked while the lines are paused — no clock is taken from them then', P.blocked > 300 && P.after === 0, P);
    check('…stale (Real stopped answering, a sign-in heard): the same', T.blocked > 300 && T.after === 0 && T.before > 0 && T.methods.every(m => m === 'GET'), T);
    skew = 0;
  });

  // ── 2. baseball's run line and moneyline from the 9th on: band and projection from the outcomes the price reads ────────────────────────
  await sec("2. baseball's run line and moneyline from the 9th on: band and projection from the outcomes the price reads", async () => {
    const S = load(['trackPick', 'trackHtml', 'cur', 'liveBase', 'xiGame', 'projLive'], {}, FILE);
    const T = [{ id: 1, key: 'NYY', name: 'Yankees' }, { id: 2, key: 'BOS', name: 'Red Sox' }];
    const G = (a, h, period, periodName) => ({ id: 77, sport: 'mlb', status: 'inprogress', isClosed: false, period, periodName, timeRemainingMinutes: null, timeRemainingSeconds: null, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular' });
    const rec = { sport: 'mlb', at: Date.now() - 3600e3, label: 'NYY @ BOS', names: { a: ['NYY', 'Yankees'], h: ['BOS', 'Red Sox'] }, live: { away: 3, home: 3, period: 'Top 8th', pnum: 8 }, frac: 0.1667, fracRaw: 0.1667,
      pred: { projected_points: { away: 3.6, home: 3.8 }, period_points: [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => ({ period: `I${i}`, away: 0.45, home: 0.5 })), winner: { team: 'BOS', win_probability: 55 }, team_picks: [], player_props: [] } };
    const rows = list => list.map(([label, a, h], i) => ({ label: String(label), sequence: i + 1, awayTeamScore: a, homeTeamScore: h }));
    const per8 = [[1, 0, 1], [2, 1, 0], [3, 0, 0], [4, 1, 1], [5, 0, 0], [6, 1, 0], [7, 0, 1], [8, 0, 0]];
    const tp = (market, pick, team) => ({ market, pick, team, counts: 'score', confidence: 60, reason: 'r' });
    const states = [['3-3 top 10th', G(3, 3, 10, 'Top 10th'), [...per8, [9, 0, 0]]], ['3-3 bottom 10th', G(3, 3, 10, 'Bot 10th'), [...per8, [9, 0, 0], [10, 0, null]]],
      ['3-3 bottom 9th', G(3, 3, 9, 'Bot 9th'), [...per8, [9, 0, null]]], ['4-3 bottom 10th', G(4, 3, 10, 'Bot 10th'), [...per8, [9, 0, 0], [10, 1, null]]],
      ['a walk-off in (5-6 bottom 10th, Real not final yet)', G(5, 6, 10, 'Bot 10th'), [...per8, [9, 0, 0], [10, 2, 3]]]];
    for (const [nm, g, per] of states) {
      Object.assign(S.cur, { game: g, livePeriods: rows(per), liveBox: [], liveTeamBox: [], boxAt: Date.now(), key: 'k', finalBox: null });
      const B = S.liveBase(rec, g), X = S.xiGame(rec, g, B, false);
      const M = new Map(); for (const [k, q] of X.J) { const x = Math.floor(k / 1024), y = k % 1024, m = (g.homeTeamScore + y) - (g.awayTeamScore + x); M.set(m, (M.get(m) || 0) + q); }
      const tot = [...M.values()].reduce((u, v) => u + v, 0), mean = [...M].reduce((u, [m, q]) => u + m * q, 0) / tot;
      const P = S.projLive(rec), fin = P && P.fin ? (P.fin.have[1] + P.fin.more[1]) - (P.fin.have[0] + P.fin.more[0]) : null;
      for (const t of [tp('Run Line', 'BOS -1.5', 'BOS'), tp('Run Line', 'NYY +1.5', 'NYY')]) {
        const st = S.trackPick(t, false, rec, g, []), n = st && st.nums, sg = t.team === 'BOS' ? 1 : -1;
        const cover = n && n.spread && n.spread.d === 'b' ? n.spread.v.reduce((u, [d, q]) => u + (n.have + d + (t.team === 'BOS' ? -1.5 : 1.5) > 0 ? q : 0), 0) : null;
        check(`2. ${nm}: ${t.pick} — its band is the game's own outcomes (its cover chance is the price), its projection their mean margin = the Projections tab's Final`,
          n && n.spread && n.spread.d === 'b' && Math.abs(cover - st.p) < 0.002 && Math.abs((n.have + n.more) - sg * mean) < 0.002 && (fin == null || Math.abs(sg * fin - (n.have + n.more)) < 0.01),
          { p: st && +st.p.toFixed(4), cover: cover && +cover.toFixed(4), proj: n && +(n.have + n.more).toFixed(3), xi: +(sg * mean).toFixed(3), fin: fin && +(sg * fin).toFixed(3), card: txt(S.trackHtml(t, false, rec, { ...st, done: null })) });
      }
    }
    // the moneyline: its own price as before; in extra innings the game's outcomes give that same price — its band and projection from them
    { const g = G(5, 6, 10, 'Bot 10th'); Object.assign(S.cur, { game: g, livePeriods: rows([...per8, [9, 0, 0], [10, 2, 3]]) });
      const t = tp('Moneyline', 'BOS', 'BOS'), st = S.trackPick(t, false, rec, g, []), card = txt(S.trackHtml(t, false, rec, { ...st, done: null }));
      check('…the moneyline once a walk-off is in: "projected BOS +1.000 · likely BOS +1" — never "+2.100 · likely +1 to +4" (a bottom half the game no longer plays); its price as before (100%)', /on track for BOS by 1\.0 · likely BOS by 1$/.test(card) /* (1.69.0 (k): a margin in words as Results writes it — the user's "Yes go with the recommendation"; it was "BOS +1.0 · likely BOS +1") */ && Math.abs(st.p - 1) < 1e-9, card); }
    { const g = G(3, 3, 10, 'Bot 10th'); Object.assign(S.cur, { game: g, livePeriods: rows([...per8, [9, 0, 0], [10, 0, null]]) });
      const t = tp('Moneyline', 'BOS', 'BOS'), st = S.trackPick(t, false, rec, g, []), P = S.projLive(rec), fin = (P.fin.have[1] + P.fin.more[1]) - (P.fin.have[0] + P.fin.more[0]);
      check('…the moneyline level in the bottom 10th: its price as before (73.5%), its projection the Projections tab\'s Final (BOS +0.32, never +1.100)', Math.abs(st.p - 0.735) < 0.002 && Math.abs(st.nums.more - fin) < 0.01, { p: st.p, more: st.nums.more, fin }); }
    { const g = G(3, 3, 9, 'Bot 9th'); Object.assign(S.cur, { game: g, livePeriods: rows([...per8, [9, 0, null]]) });
      const st = S.trackPick(tp('Moneyline', 'BOS', 'BOS'), false, rec, g, []);
      const cov = st.nums.spread && st.nums.spread.d === 'b' ? st.nums.spread.v.reduce((u, [d, q]) => u + (d > 0 ? q : 0), 0) : null;
      check('…in the bottom of the 9th (1.43 — 1.29 kept the plain price there, which still gave the away side runs it can no longer score): the moneyline priced from the game\'s own outcomes, its band and projection from the very same (its cover chance is the price), never a margin of 0 in the band, xo', st.xo === true && cov != null && Math.abs(cov - st.p) < 0.002 && !st.nums.spread.v.some(([d]) => d === 0), { p: st.p, cov, more: st.nums.more, xo: st.xo }); }
    // round 2: by the state, never by two prices meeting — close projections make the game's outcomes give the plain price by chance at the
    // top of the 9th and at "End 9th" (the walk-off doesn't change who wins over a whole inning): the band and projection jumped half a run
    for (const pp of [{ away: 4.5, home: 4.4 }, { away: 4.2, home: 4.2 }]) {
      const r2 = { ...rec, live: { away: 1, home: 1, period: 'Top 5th', pnum: 5 }, frac: 0.55, fracRaw: 0.55, pred: { ...rec.pred, projected_points: pp, period_points: [] } };
      const seen = [['Top 9th', [...per8, [9, null, null]]], ['Mid 9th', [...per8, [9, 0, null]]], ['Bot 9th', [...per8, [9, 0, null]]], ['End 9th', [...per8, [9, 0, 0]]]].map(([pn, per]) => {
        const g = G(3, 3, 9, pn); Object.assign(S.cur, { game: g, livePeriods: rows(per) });
        const st = S.trackPick(tp('Moneyline', 'BOS', 'BOS'), false, r2, g, []); return { pn, d: st.nums.spread && st.nums.spread.d, more: +st.nums.more.toFixed(4), p: +st.p.toFixed(4) };
      });
      // (1.43: by the state still — the top of the 9th and "End 9th" the moneyline's own price, the middle and bottom of the 9th the game's outcomes)
      const [tp9, md9, bt9, en9] = seen;
      check(`…round 2 (1.43): a level 9th, projected ${pp.away}-${pp.home}: by the state, never by two prices meeting — the top of the 9th and "End 9th" the moneyline's own (no band, one price and projection), the middle and the bottom of the 9th the game's outcomes (one price, band and projection)`, [tp9, en9].every(x => x.d !== 'b' && x.more === tp9.more && x.p === tp9.p) && [md9, bt9].every(x => x.d === 'b' && x.more === md9.more && x.p === md9.p), seen);
    }
    // round 3: the moneyline level in the 9th showed its plain band — the rest of the inning, which a level game is never decided by:
    // "likely BOS 0" (a second look projecting 3.6-3.6), "likely BOS −1 to 0" (4.6-4.4). No band there, every half-inning; its price and
    // projection as before (1.28's), the run line on the same side keeps its own band (the game's outcomes)
    for (const [pp, live, fr] of [[{ away: 3.6, home: 3.6 }, { away: 2, home: 2, period: 'Bot 5th', pnum: 5 }, 0.5], [{ away: 4.6, home: 4.4 }, { away: 3, home: 3, period: 'Top 6th', pnum: 6 }, 0.45], [{ away: 4.2, home: 4.2 }, { away: 3, home: 3, period: 'Top 6th', pnum: 6 }, 0.45]]) {
      const r9 = { ...rec, live, frac: fr, fracRaw: fr, pred: { ...rec.pred, projected_points: pp, period_points: [] } };
      const seen = [['Top 9th', [...per8, [9, null, null]]], ['Mid 9th', [...per8, [9, 0, null]]], ['Bot 9th', [...per8, [9, 0, null]]], ['End 9th', [...per8, [9, 0, 0]]]].map(([pn, per]) => {
        const g = G(3, 3, 9, pn); Object.assign(S.cur, { game: g, livePeriods: rows(per) });
        const ml = tp('Moneyline', 'BOS', 'BOS'), st = S.trackPick(ml, false, r9, g, []), rl = tp('Run Line', 'BOS -1.5', 'BOS'), sr = S.trackPick(rl, false, r9, g, []);
        return { pn, card: txt(S.trackHtml(ml, false, r9, { ...st, done: null })).replace(/^.*Live:/, 'Live:'), band: !!st.nums.spread, p: +st.p.toFixed(4), more: +st.nums.more.toFixed(4), rl: !!(sr.nums && sr.nums.spread) };
      });
      const [tp9, md9, bt9, en9] = seen;
      check(`…round 3 (1.43): a level 9th (3-3), read at ${live.period} projecting ${pp.away}-${pp.home}: never "likely BOS 0" — the top of the 9th and "End 9th" no band (their price and projection one), the middle and the bottom of the 9th the game's outcomes' band (one price and projection); the run line keeps its band`,
        seen.every(x => !/likely BOS 0\b|likely BOS [−-]?\d+ to 0\b|likely level\b(?! to)|likely \w+ by \d+ to level\b/.test(x.card) && x.rl) /* (1.69.0 (k): "likely BOS 0" is now said "likely level", "likely BOS −1 to 0" "likely NYY by 1 to level" — the user's "Yes go with the recommendation") */ && [tp9, en9].every(x => !x.band && !/likely/.test(x.card) && x.p === tp9.p && x.more === tp9.more) && [md9, bt9].every(x => x.band && /likely (BOS|NYY|level)/.test(x.card) && x.p === md9.p && x.more === md9.more),
        seen.map(x => `${x.pn}: ${x.card}${x.rl ? ' | run line banded' : ''}`));
    }
    { // a reading made in the top of the 10th, level, nothing scored since: its own view of the extra innings (xiView), which the plain price doesn't read
      const r3 = { ...rec, live: { away: 3, home: 3, period: 'Top 10th', pnum: 10 }, frac: 0.1111, fracRaw: 0.1111, pred: { ...rec.pred, projected_points: { away: 3.9, home: 4.3 }, period_points: [] } };
      const seen = [['Top 10th', [...per8, [9, 0, 0], [10, null, null]]], ['Mid 10th', [...per8, [9, 0, 0], [10, 0, null]]], ['Bot 10th', [...per8, [9, 0, 0], [10, 0, null]]]].map(([pn, per]) => {
        const g = G(3, 3, 10, pn); Object.assign(S.cur, { game: g, livePeriods: rows(per) });
        const st = S.trackPick(tp('Moneyline', 'BOS', 'BOS'), false, r3, g, []); return { pn, d: st && st.nums && st.nums.spread && st.nums.spread.d };
      });
      check('…round 2: extra innings with a reading made there (its own view of them): the moneyline\'s own band every half-inning, never switching with the half', seen.every(x => x.d && x.d === seen[0].d && x.d !== 'b'), seen);
    }
  });

  // ── 3. the panel's own lines a goal settled while the reading was made: marked, hidden, back after a take-back, graded ───────────────────
  await sec("3. the panel's own lines a goal settled while the reading was made: marked, hidden, back after a take-back, graded", async () => {
    const R = load(['readSettled', 'cur', 'cardsHtml', 'storeGame', 'gradeGen', 'genTally', 'rsLine'], { settings: { totalsHigh: false, minConf: 60, learn: false } }, { ...FILE, fetch: async () => ({ status: 200, ok: true, headers: { get: () => null }, json: async () => ({}) }) });
    const BOS = { id: 1, key: 'BOS', name: 'Bruins' }, TOR = { id: 2, key: 'TOR', name: 'Maple Leafs' };
    const nhl = (a, h, period, min, sec = 0, status = 'inprogress') => ({ id: 501, sport: 'nhl', season: 2026, status, isClosed: status === 'final', awayTeamId: 1, homeTeamId: 2, awayTeam: BOS, homeTeam: TOR,
      dateTime: new Date(Date.now() - 90 * 60000).toISOString(), period, periodName: ['', '1st', '2nd', '3rd'][period], timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h });
    const box = () => ({ playerBoxScores: [], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 1, homeTeamScore: 0 }, { label: '2nd', awayTeamScore: 2, homeTeamScore: 1 }, { label: '3rd', awayTeamScore: 0, homeTeamScore: 0 }], teamBoxScores: [] }, stats: { injuries: [] } });
    const g0 = nhl(3, 1, 3, 15, 0);
    const pred = { projected_points: { away: 3.9, home: 1.8 }, period_points: [], team_picks: [{ market: 'Total Goals', pick: 'Over 5.5', confidence: 40, alt_pick: 'Over 4.5', alt_confidence: 74, team: 'game', counts: 'score', reason: 'r' }], player_props: [] };
    const gen = { v: 1, bar: 60, team: [{ gen: 1, market: 'Total Goals', pick: 'Over 5.5', confidence: 41, alt_pick: 'Over 4.5', alt_confidence: 75, team: 'game', counts: 'score', reason: 'From 3.9-1.8' }], props: [] };
    const rec = { at: 7, kind: 'live', sport: 'nhl', label: 'BOS @ TOR', names: { a: ['BOS', 'Bruins'], h: ['TOR', 'Maple Leafs'] }, live: { away: 3, home: 1, period: '3rd', pnum: 3, clock: '15:00' }, fracRaw: 0.25, frac: 0.25, bar: 60, pred, gen };
    Object.assign(R.cur, { key: 'nhl:501', sport: 'nhl', watch: { id: 501, sport: 'nhl' }, game: nhl(4, 1, 3, 13, 30), gameAt: 2000, boxAt: 0, liveBox: [], livePeriods: [] }); // (a BOS goal heard while Claude read)
    R.readSettled(pred, gen, { recNow: rec, gameNow: g0, now: g0, readAt: 1000, data: { stats: box() }, lend: fn => fn() });
    Object.assign(R.cur, { data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done' });
    const held = txt(R.cardsHtml(rec, false, [], null, new Map()));
    check('3. a panel line the newer score settled (Over 4.5 at 4-1) is kept in the reading, marked — and not shown while the mark holds', gen.team.length === 1 && gen.team[0].alt_read_settled === 'won' && gen.team[0].alt_pick === 'Over 4.5' && !/Over 4\.5/.test(held), { kept: gen.team.map(t => [t.pick, t.alt_pick, t.alt_read_settled || '-']), held: held.slice(0, 120) });
    R.storeGame(nhl(4, 1, 3, 13, 0), 3000); R.storeGame(nhl(3, 1, 3, 13, 40), 4000); // (Real's store takes the goal back)
    const back = txt(R.cardsHtml(rec, false, [], null, new Map()));
    check('…Real\'s store takes the goal back (3-1): the line is shown again, open', R.cur.game.awayTeamScore === 3 && /Over 4\.5 75%/.test(back) && /Live: 4 so far, needs 1 more/.test(back), back.slice(0, 200));
    const gr = R.gradeGen(rec, 'nhl', nhl(3, 1, 3, 0, 0, 'final'), box(), true);
    check('…and graded at the final like any line shown (3-1: Over 4.5 lost)', gr && gr.rows && gr.rows.length === 1 && gr.rows[0].done === 'lost' && gr.rows[0].shown === 1, gr);
    // round 2: the line given back ends the other way (Over 4.5 lost at 3-1) — shown with its ✗ at the final, as the Results line counts it
    R.storeGame(nhl(3, 1, 3, 0, 0, 'final'), 5000); R.cur.game = nhl(3, 1, 3, 0, 0, 'final');
    const fin = txt(R.cardsHtml(rec, false, [], null, new Map())), tally = R.genTally(gr);
    check('…round 2: at the 3-1 final the line reopened by the take-back and lost is on the tab with its ✗ — the tab shows the lines the Results line counts', /✗ Total Goals · safer line Over 4\.5/.test(fin) /* (1.70.7 F36) */ && /finished on 4 → lost/.test(fin) && tally.w + tally.l === (R.cardsHtml(rec, false, [], null, new Map()).match(/data-gen="1"/g) || []).length, { tally, fin: fin.slice(0, 300) });
    check('…and a mark the final went against no longer holds: no "won while this reading was being made" for a line that lost', R.rsLine(gen.team[0], false, true, rec) === false, R.rsLine(gen.team[0], false, true, rec));
    const gen2 = JSON.parse(JSON.stringify(gen)); delete gen2.settledInRead; gen2.team[0].alt_read_settled = 'won';
    const gr2 = R.gradeGen({ ...rec, gen: gen2 }, 'nhl', nhl(5, 1, 3, 0, 0, 'final'), box(), true);
    check('…a line whose mark the final bears out (5-1) is left out of the grading, as before (nothing to grade: no row)', gr2 == null, gr2);
  });

  // ── 3b (round 3). a mark a take-back undid stays undone ─────────────────────────────────────────────────────────────────────────────
  await sec('3b. a mark a take-back undid stays undone', async () => {
    const BOS = { id: 1, key: 'BOS', name: 'Bruins' }, TOR = { id: 2, key: 'TOR', name: 'Maple Leafs' }, KEY = 'pred:nhl:501:live';
    const nhl = (a, h, period, min, sec = 0, status = 'inprogress') => ({ id: 501, sport: 'nhl', season: 2026, status, isClosed: status === 'final', awayTeamId: 1, homeTeamId: 2, awayTeam: BOS, homeTeam: TOR,
      dateTime: new Date(Date.now() - 90 * 60000).toISOString(), period, periodName: ['', '1st', '2nd', '3rd'][period], timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h });
    const box = (a3 = 0) => ({ playerBoxScores: [], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 1, homeTeamScore: 0 }, { label: '2nd', awayTeamScore: 2, homeTeamScore: 1 }, { label: '3rd', awayTeamScore: a3, homeTeamScore: 0 }], teamBoxScores: [] }, stats: { injuries: [] } });
    const st = { game: nhl(4, 1, 3, 13, 30), box: box(1) };
    const fetch = async url => { const pth = new URL(url).pathname, body = /\/light$/.test(pth) ? { game: { ...st.game } } : /\/stats$/.test(pth) ? st.box : {};
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } }; };
    // a reading made at 3-1 with 15:00 left; a BOS goal heard while Claude read (4-1 at 13:30) settles Claude's Over 4.5 and the panel's alt Over 4.5
    const tab = async (o = {}) => {
      const store = { settings: { totalsHigh: false } }, R = load(['readSettled', 'cur', 'view', 'cardsHtml', 'storeGame', 'gradeGen', 'genTally', 'rsLine', 'readSettledHtml', 'topPicks', 'liveCheck', 'wrappedFetch', '~rsBack', 'setUi(v) { ui = v; }'], store,
        { ...FILE, fetch, setTimeout: fn => setTimeout(fn, 0), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, ...o });
      Object.assign(store, { settings: { totalsHigh: false, minConf: 60, learn: false, auto: false, apiKey: 'sk-ant-test' } });
      await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); // (Real's page signs a read: the panel can read)
      const g0 = nhl(3, 1, 3, 15, 0);
      const pred = { projected_points: { away: 3.9, home: 1.8 }, period_points: [], team_picks: [{ market: 'Total Goals', pick: 'Over 4.5', confidence: 72, team: 'game', counts: 'score', reason: 'r', against: 'a' }], player_props: [] };
      const gen = { v: 1, bar: 60, team: [{ gen: 1, market: 'Total Goals', pick: 'Over 5.5', confidence: 41, alt_pick: 'Over 4.5', alt_confidence: 75, team: 'game', counts: 'score', reason: 'From 3.9-1.8' },
        { gen: 1, market: 'TOR Team Total', pick: 'Under 2.5', confidence: 80, team: 'TOR', counts: 'score', reason: 'From 1.8' }], props: [] };
      const rec = { at: Date.now() - 60000, kind: 'live', sport: 'nhl', label: 'BOS @ TOR', names: { a: ['BOS', 'Bruins'], h: ['TOR', 'Maple Leafs'] }, live: { away: 3, home: 1, period: '3rd', pnum: 3, clock: '15:00' }, fracRaw: 0.25, frac: 0.25, bar: 60, pred, gen };
      Object.assign(R.cur, { key: 'nhl:501', sport: 'nhl', watch: { id: 501, sport: 'nhl' }, game: nhl(4, 1, 3, 13, 30), gameAt: Date.now(), boxAt: Date.now(), liveBox: [], livePeriods: box(1).gameBoxScore.periods, liveTeamBox: [] });
      R.readSettled(pred, gen, { recNow: rec, gameNow: g0, now: g0, readAt: Date.now() - 120000, data: { stats: box() }, lend: fn => fn() });
      store[KEY] = JSON.parse(JSON.stringify(rec)); // (saved as made)
      Object.assign(R.cur, { data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done' });
      return { R, store, rec, pred, gen };
    };
    const marks = r => [r.pred.team_picks[0].read_settled || '-', r.gen.team[0].alt_read_settled || '-'].join('/');
    { const { R, store, rec, pred, gen } = await tab();
      check('3b. round 3: marked while read (4-1): Claude\'s Over 4.5 and the panel\'s alt Over 4.5 held (out of Top picks and the tab), saved with their marks', marks(rec) === 'won/won' && marks(store[KEY]) === 'won/won' && !R.topPicks(pred, 5, rec).length, marks(store[KEY]));
      R.storeGame(nhl(4, 1, 3, 13, 10)); R.storeGame(nhl(3, 1, 3, 13, 40)); // (Real's store: the goal taken back, its clock put back)
      check('…Real\'s store takes the goal back (3-1): both marks let go — on screen and in the saved reading (one write)', R.cur.game.awayTeamScore === 3 && marks(rec) === '-/-' && marks(store[KEY]) === '-/-' && R.rsBack.key === 'nhl:501', { mem: marks(rec), saved: marks(store[KEY]) });
      R.storeGame(nhl(4, 1, 3, 6, 0)); st.game = nhl(4, 1, 3, 6, 0); // (a real BOS goal later: 4-1 — the same way the lines were marked)
      const tabTxt = txt(R.cardsHtml(rec, false, [], null, new Map()));
      check('…a later real goal (4-1) wins the reopened lines the way they were marked: the panel\'s line stays on the tab with its ✓, Claude\'s pick stays in Top picks, and no "settled while this reading was being made"',
        /✓ Total Goals · safer line Over 4\.5/.test(tabTxt) /* (1.70.7 F36) */ && R.topPicks(pred, 5, rec).some(x => x.t.pick === 'Over 4.5') && !R.readSettledHtml(pred.team_picks, false, rec), { tab: tabTxt.slice(0, 220), top: R.topPicks(pred, 5, rec).map(x => x.t.pick) });
      const fin = nhl(4, 1, 3, 0, 0, 'final'), gr = R.gradeGen(store[KEY], 'nhl', fin, box(1), true), tal = gr ? R.genTally(gr) : null;
      check('…and at the 4-1 final the saved reading grades it (won) beside the never-marked TOR Under 2.5 — the Results line counts the line the tab showed', !!gr && gr.rows.length === 2 && gr.rows.every(r => r.done === 'won') && tal.w === 2, gr); }
    { // a read going down while Real's live store still has the goal is no take-back (a /light a moment behind the store)
      const { R, store, rec } = await tab();
      R.storeGame(nhl(4, 1, 3, 13, 20)); R.storeGame(nhl(4, 1, 3, 13, 10)); // (the store alive, the goal in it)
      st.game = nhl(3, 1, 3, 13, 5); await R.liveCheck();
      const stale = marks(rec), staleSaved = marks(store[KEY]), shown = `${R.cur.game.awayTeamScore}-${R.cur.game.homeTeamScore}`;
      st.game = nhl(4, 1, 3, 12, 0); await R.liveCheck();
      check('…round 3: a live check\'s /light behind Real\'s live store (3-1 while the store has 4-1) lets no mark go; the next read (4-1) holds them as before', shown === '3-1' && R.rsBack.key === '' && stale === 'won/won' && staleSaved === 'won/won' && marks(rec) === 'won/won' && R.rsLine(rec.gen.team[0], false, true, rec) === true, { shown, stale, staleSaved, after: marks(rec) }); }
    { // no live store: a read going down is Real's take-back
      const { R, store, rec } = await tab();
      st.game = nhl(3, 1, 3, 13, 0); await R.liveCheck();
      check('…round 3: with no live store, a live check whose /light goes down (4-1 → 3-1) is Real\'s take-back: the marks are let go, on screen and saved', R.cur.game.awayTeamScore === 3 && marks(rec) === '-/-' && marks(store[KEY]) === '-/-', { mem: marks(rec), saved: marks(store[KEY]) }); }
    { // round 4: no live store, and the 15-s clock read of /light (the 500-ms interval's) sees the take-back before the live check does
      const ints = [], { R, store, rec, pred } = await tab({ setInterval: (fn, ms) => { ints.push([fn, ms]); return ints.length; } });
      R.view.open = true; R.setUi({ body: { querySelector: q => (/\.lt\[data-t="1"\]|\.gclk/.test(q) ? { nodeType: 1 } : null), querySelectorAll: () => [] } }); // (a ticking line on screen: the clock read runs)
      st.game = nhl(3, 1, 3, 13, 40); // (Real takes BOS's goal back)
      const tick = ints.find(x => x[1] === 300); /* (1.66: the store's look every 300 ms — half a second before) */ skew += 20000; tick[0](); await till(50, () => R.cur.game.awayTeamScore === 3); skew -= 20000;
      const shown = `${R.cur.game.awayTeamScore}-${R.cur.game.homeTeamScore}`, after = marks(rec), saved = marks(store[KEY]);
      st.game = nhl(3, 1, 3, 13, 0); await R.liveCheck(); st.game = nhl(4, 1, 3, 6, 0); await R.liveCheck(); // (the live check now sees 3-1 → 3-1, then a real BOS goal: 4-1)
      check('…round 4: with no live store, the 15-s clock read sees the take-back first (4-1 → 3-1): the marks are let go there — on screen and saved; a later real goal (4-1) leaves the panel\'s line on the tab and Claude\'s pick in Top picks',
        !!tick && shown === '3-1' && after === '-/-' && saved === '-/-' && R.rsBack.key === 'nhl:501' && R.rsLine(rec.gen.team[0], false, true, rec) === false && R.topPicks(pred, 5, rec).some(x => x.t.pick === 'Over 4.5') && !R.readSettledHtml(pred.team_picks, false, rec),
        { tick: !!tick, shown, after, saved, rsBack: R.rsBack, top: R.topPicks(pred, 5, rec).map(x => x.t.pick) }); }
    { // round 5: a clock read asked before the goal (3-1) whose answer comes in after a live check read 4-1 is left — no score put back, no take-back
      const resp = body => ({ status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } });
      const hold = { on: false, go: null }, fetchH = async (url, o) => { const pth = new URL(url).pathname;
        if (hold.on && !hold.go && /\/light$/.test(pth)) { const snap = { game: { ...st.game } }; return new Promise(res => { hold.go = () => res(resp(snap)); }); }
        return fetch(url, o); };
      const ints = [], { R, store, rec, pred } = await tab({ fetch: fetchH, setInterval: (fn, ms) => { ints.push([fn, ms]); return ints.length; }, setTimeout: (fn, ms) => (ms >= 20000 ? 0 : setTimeout(fn, 0)) });
      R.view.open = true; R.setUi({ body: { querySelector: q => (/\.lt\[data-t="1"\]|\.gclk/.test(q) ? { nodeType: 1 } : null), querySelectorAll: () => [] } });
      st.game = nhl(3, 1, 3, 15, 10); hold.on = true; // (Real before the goal when the clock read is asked; its answer is slow)
      const tick = ints.find(x => x[1] === 300); /* (1.66: the store's look every 300 ms — half a second before) */ skew += 20000; tick[0](); await till(30, () => hold.go);
      hold.on = false; st.game = nhl(4, 1, 3, 13, 30); await R.liveCheck(); // (the goal: a live check reads 4-1 while the clock read is out)
      const asked = !!hold.go; if (hold.go) hold.go(); await till(150, () => true); skew -= 20000;
      const shown = `${R.cur.game.awayTeamScore}-${R.cur.game.homeTeamScore} ${R.cur.game.timeRemainingMinutes}:${String(R.cur.game.timeRemainingSeconds).padStart(2, '0')}`;
      check('…round 5: a clock read asked before the goal (3-1) and answered after a live check read 4-1 is left: the score and clock stay 4-1 13:30, no take-back is recorded, the marks stay (on screen and saved)',
        asked && shown === '4-1 13:30' && R.rsBack.key === '' && marks(rec) === 'won/won' && marks(store[KEY]) === 'won/won', { asked, shown, rsBack: R.rsBack, mem: marks(rec), saved: marks(store[KEY]) }); }
  });

  // ── 4. level late in regulation: no band that states a range the game can't end in ────────────────────────────────────────────────────
  await sec("4. level late in regulation: no band that states a range the game can't end in", async () => {
    const S = load(['trackPick', 'trackHtml', 'tagBets', 'stampLive0', 'fracLeftRaw', 'cur'], { settings: { totalsHigh: false, minConf: 60 } }, FILE);
    const T = (market, pick, confidence, team = 'game') => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a' });
    const lines = (sport, names, S0, proj, picks, g, per) => {
      const fr = +S.fracLeftRaw(S0, sport).toFixed(4);
      const rec = { at: Date.now() - 1800e3, kind: 'live', sport, label: 'x', names, frac: fr, fracRaw: fr, live: { away: S0.awayTeamScore, home: S0.homeTeamScore, period: S0.periodName, pnum: S0.period }, pred: { projected_points: proj, team_picks: picks, player_props: [] } };
      Object.assign(S.cur, { sport, key: `${sport}:5`, game: S0, gameAt: Date.now(), liveBox: null, livePeriods: per, liveTeamBox: null, data: rec, preds: { pre: null, live: rec, half: null, live2: null } });
      S.tagBets(rec.pred, names, sport); S.stampLive0(rec.pred, rec, S0, null);
      Object.assign(S.cur, { game: g, gameAt: Date.now(), livePeriods: per, boxAt: Date.now() });
      return rec.pred.team_picks.map(t => { const st = S.trackPick(t, false, rec, g, null); return { pick: `${t.market} ${t.pick}`, band: !!(st && st.nums && st.nums.spread), card: txt(S.trackHtml(t, false, rec)) }; });
    };
    const G = (sport, a, h, per, pn, m, s) => ({ id: 5, sport, status: 'inprogress', period: per, periodName: pn, timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, seasonType: 'regular' });
    const NH = { a: ['TOR', 'Toronto', 'Maple Leafs'], h: ['BOS', 'Boston', 'Bruins'] }, perN = [{ label: '1st', awayTeamScore: 1, homeTeamScore: 2 }, { label: '2nd', awayTeamScore: 0, homeTeamScore: 1 }, { label: '3rd', awayTeamScore: 2, homeTeamScore: 0 }];
    const nhlPicks = () => [T('Total Goals', 'Under 6.5', 64), T('BOS Team Total', 'Under 3.5', 62, 'BOS'), T('Moneyline', 'BOS', 70, 'BOS')];
    const late = lines('nhl', NH, G('nhl', 1, 3, 2, '2nd', 10, 0), { away: 2.4, home: 3.9 }, nhlPicks(), G('nhl', 3, 3, 3, '3rd', 0, 40), perN);
    check('4. NHL 3-3 with 0:40 left: the total, the team total and the moneyline show no calm band (the game can\'t end on 3-3 or at 6 goals: one more goal always comes)', late.every(x => !x.band) && late.every(x => !/likely/.test(x.card)), late.map(x => x.card.slice(0, 140)));
    // (1.70.1 (n): the 3rd walked by the game's state — a level game runs colder late (0.82 of its rate from 5:00 to 3:00, 0.63 after:
    //  level with 4:00 left, 22% / 25% of games scored again in regulation, 2025-26 / 2026-27), and this reading's rest from 1-3 counted
    //  BOS's empty-netters (nhlQ), so at 3-3 BOS's own rate is low: with 4:00 left BOS scores again in regulation about 8% of the time,
    //  under the band's 10th — its team total's "likely 3" holds the final about half the time (overtime's goal) and goes, as the rule
    //  says; with 6:00 left the total's and the team total's bands stay)
    const early = lines('nhl', NH, G('nhl', 1, 3, 2, '2nd', 10, 0), { away: 2.4, home: 3.9 }, nhlPicks(), G('nhl', 3, 3, 3, '3rd', 6, 0), perN);
    check('…with 6:00 left the bands stay (a goal in regulation is likely enough; 4:00 before 1.70.1 (n))', early.filter(x => x.band).length >= 2, early.map(x => x.card.slice(0, 140)));
    const NB = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, perB = [{ label: '1st', awayTeamScore: 28, homeTeamScore: 27 }, { label: '2nd', awayTeamScore: 27, homeTeamScore: 28 }, { label: '3rd', awayTeamScore: 27, homeTeamScore: 27 }];
    const nbaPicks = () => [T('Total Points', 'Over 229.5', 64), T('Moneyline', 'CLE', 66, 'CLE')];
    const nb = lines('nba', NB, G('nba', 55, 55, 3, '3rd', 6, 0), { away: 112, home: 114 }, nbaPicks(), G('nba', 110, 110, 4, '4th', 0, 5), perB);
    const nb6 = lines('nba', NB, G('nba', 55, 55, 3, '3rd', 6, 0), { away: 112, home: 114 }, nbaPicks(), G('nba', 110, 110, 4, '4th', 6, 0), perB);
    check('…NBA level with 0:05 left: no band; with 6:00 left the bands stay', nb.every(x => !x.band) && nb6.every(x => x.band), { late: nb.map(x => x.card.slice(0, 120)), early: nb6.map(x => x.card.slice(0, 120)) });
    // round 2: basketball and football by the same test as hockey — the band goes only where it misses the final, not wherever regulation
    // can end level a tenth of the time (most of a level 2nd half in football, the last 5 minutes in basketball)
    const nb4 = lines('nba', NB, G('nba', 55, 55, 3, '3rd', 6, 0), { away: 112, home: 114 }, nbaPicks(), G('nba', 100, 100, 4, '4th', 4, 0), perB);
    check('…round 2: NBA 100-100 with 4:00 left: the bands stay ("likely 218–234", "CLE −4 to +5") — no gauge that comes and goes with every tying basket', nb4.every(x => x.band), nb4.map(x => x.card.slice(0, 140)));
    const NF = { a: ['KC', 'Kansas City', 'Chiefs'], h: ['BUF', 'Buffalo', 'Bills'] }, perF = [{ label: '1st', awayTeamScore: 7, homeTeamScore: 3 }, { label: '2nd', awayTeamScore: 3, homeTeamScore: 7 }, { label: '3rd', awayTeamScore: 7, homeTeamScore: 7 }];
    const nflPicks = () => [T('Total Points', 'Over 47.5', 62), T('Spread', 'BUF -2.5', 61, 'BUF'), T('BUF Team Total', 'Over 24.5', 60, 'BUF'), T('Moneyline', 'BUF', 63, 'BUF')];
    const nf12 = lines('nfl', NF, G('nfl', 17, 14, 3, '3rd', 5, 0), { away: 24, home: 25 }, nflPicks(), G('nfl', 17, 17, 4, '4th', 12, 0), perF);
    check('…round 2: NFL 17-17 with 12:00 left: the total, the spread, the team total and the moneyline keep their bands (each still holds the final about 8 times in 10, overtime included)', nf12.every(x => x.band), nf12.map(x => x.card.slice(0, 140)));
    const nf0 = lines('nfl', NF, G('nfl', 17, 14, 3, '3rd', 5, 0), { away: 24, home: 25 }, nflPicks(), G('nfl', 17, 17, 4, '4th', 0, 40), perF);
    check('…NFL 17-17 with 0:40 left: no band (regulation\'s rest all but certain to end level — the band would say "BUF 0")', nf0.every(x => !x.band), nf0.map(x => x.card.slice(0, 140)));
    // as the clock runs down without a score, a band that went never comes back (the test's edges as smooth as the band's own)
    const run = (sport, names, S0, proj, picks, a, P, pm, per, from) => {
      const fr = +S.fracLeftRaw(S0, sport).toFixed(4);
      const rec = { at: Date.now() - 1800e3, kind: 'live', sport, label: 'x', names, frac: fr, fracRaw: fr, live: { away: S0.awayTeamScore, home: S0.homeTeamScore, period: S0.periodName, pnum: S0.period }, pred: { projected_points: proj, team_picks: picks, player_props: [] } };
      Object.assign(S.cur, { sport, key: `${sport}:5`, game: S0, gameAt: Date.now(), liveBox: null, livePeriods: per, liveTeamBox: null, data: rec, preds: { pre: null, live: rec, half: null, live2: null } });
      S.tagBets(rec.pred, names, sport); S.stampLive0(rec.pred, rec, S0, null);
      const seq = picks.map(() => '');
      for (let left = from; left >= 10; left -= 10) {
        const g = G(sport, a, a, P, ['', '1st', '2nd', '3rd', '4th'][P], Math.floor(left / 60), left % 60); Object.assign(S.cur, { game: g });
        rec.pred.team_picks.forEach((t, i) => { const st = S.trackPick(t, false, rec, g, null); seq[i] += st && st.nums ? (st.nums.spread ? 'b' : '-') : '.'; });
      }
      return rec.pred.team_picks.map((t, i) => ({ pick: `${t.market} ${t.pick}`, seq: seq[i], back: /-b/.test(seq[i].replace(/\./g, '')), firstGone: seq[i].indexOf('-') < 0 ? null : from - 10 * seq[i].indexOf('-') }));
    };
    const blink = [...run('nfl', NF, G('nfl', 10, 7, 3, '3rd', 9, 0), { away: 24, home: 25 }, nflPicks(), 17, 4, 15, perF, 480), ...run('nfl', NF, G('nfl', 3, 3, 2, '2nd', 2, 0), { away: 20, home: 27 }, nflPicks(), 3, 4, 15, perF, 480),
      ...run('nba', NB, G('nba', 55, 55, 3, '3rd', 6, 0), { away: 112, home: 114 }, nbaPicks(), 98, 4, 12, perB, 300), ...run('nhl', NH, G('nhl', 1, 3, 2, '2nd', 10, 0), { away: 2.4, home: 3.9 }, nhlPicks(), 3, 3, 20, perN, 300)];
    check('…round 2: a level game as its clock runs down (NFL from 8:00, NBA and NHL from 5:00, 10 s at a time): a band that went never comes back without a score, and none goes before the last 5 minutes', blink.every(x => !x.back && (x.firstGone == null || x.firstGone <= 300)), blink.map(x => `${x.pick}: ${x.seq}`));
    // round 3: between redraws tickCalm narrows the band with the clock — the band a redraw let through went on to "likely BOS 0" (2-2),
    // "likely 4" (2-2, a 5th goal certain), NBA "likely CLE 0" until the next live check. Run the script's own tickCalm on the card
    // trackHtml draws (stand-in nodes from its data): wherever a band shows, a redraw at that clock shows one too; past that it is hidden
    const C = load(['trackPick', 'trackHtml', 'tagBets', 'stampLive0', 'cur', 'tickCalm'], { settings: { totalsHigh: false, minConf: 60 } }, FILE);
    const sty = () => { const m = new Map(); return { display: '', setProperty: (k, v) => m.set(k, v), getPropertyValue: k => m.get(k) || '' }; };
    const card = html => { const g = /<span class="lg"([^>]*)>/.exec(html); if (!g) return null;
      const ds = {}; for (const [, k, v] of g[1].matchAll(/data-([a-z]+)="([^"]*)"/g)) ds[k] = v.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
      const lb = { style: sty() }, lbv = { textContent: (/<span class="lbv">([^<]*)<\/span>/.exec(html) || [])[1] || '', parentElement: lb }, lgb = { style: sty() }, lgd = { style: sty() };
      const el = { dataset: ds, style: sty(), parentElement: { querySelector: q => (q === '.lbv' ? lbv : null) }, querySelector: q => (q === '.lgb' ? lgb : q === '.lgd' ? lgd : null) };
      return { el, lb, lbv, root: { querySelectorAll: () => (ds.t === '1' ? [el] : []) } }; };
    const tick = (sport, names, proj, pick, a, P, pn, per, at) => {
      const rec = { at: Date.now() - 3 * 3600e3, kind: 'pre', sport, label: 'x', names, pred: { projected_points: proj, team_picks: [pick], player_props: [] } }, k0 = G(sport, 0, 0, 1, '1st', sport === 'nhl' ? 20 : 12, 0);
      Object.assign(C.cur, { sport, key: `${sport}:5`, game: k0, gameAt: Date.now(), liveBox: null, livePeriods: [], liveTeamBox: null, data: rec, preds: { pre: rec, live: null, half: null, live2: null } });
      C.tagBets(rec.pred, names, sport); C.stampLive0(rec.pred, rec, { ...k0, fracKnown: 1 }, null);
      const t = rec.pred.team_picks[0], draw = left => { const g = { ...G(sport, a, a, P, pn, Math.floor(left / 60), left % 60), dateTime: new Date(Date.now() - 2 * 3600e3).toISOString() }; Object.assign(C.cur, { game: g, livePeriods: per, boxAt: Date.now() }); return C.trackHtml(t, false, rec, C.trackPick(t, false, rec, g, null)); };
      const c = card(draw(at)); if (!c) return { pick: t.pick, at, seq: 'no band at the render', bad: 0, hid: false };
      let bad = 0, hid = false, seq = `${at}s likely ${c.lbv.textContent}`;
      for (let run = 5; run <= 60 && at - run >= 0; run += 5) {
        C.tickCalm(run, c.root); const off = c.el.style.display === 'none' && c.lb.style.display === 'none', redraw = card(draw(at - run)); draw(at);
        if (!off && !redraw) bad++; if (off) hid = true;
        seq += ` › ${at - run}s ${off ? '(none)' : `likely ${c.lbv.textContent}`}${!off && !redraw ? ' ← a redraw shows none' : ''}`;
      }
      return { pick: t.pick, at, seq, bad, hid };
    };
    const NH3 = [{ label: '1st', awayTeamScore: 1, homeTeamScore: 0 }, { label: '2nd', awayTeamScore: 1, homeTeamScore: 2 }, { label: '3rd', awayTeamScore: 0, homeTeamScore: 0 }], NB4 = [...perB, { label: '4th', awayTeamScore: 23, homeTeamScore: 23 }];
    // (1.70.1 (n)'s first build R2: at level the pull walk adds its goals into an empty net only after a goal, and the rest no longer counts them as well —
    //  a level end is likelier late, so a level NHL band goes about 80 s sooner than 1.29's: the ML and +1.5 from 4:10, Over 4.5 from 2:30)
    const ticks = [tick('nhl', NH, { away: 3, home: 3 }, T('Moneyline', 'BOS', 60, 'BOS'), 2, 3, '3rd', NH3, 250), tick('nhl', NH, { away: 3, home: 3 }, T('Puck Line', 'TOR +1.5', 70, 'TOR'), 2, 3, '3rd', NH3, 250),
      tick('nhl', NH, { away: 3, home: 3 }, T('Total Goals', 'Over 4.5', 60), 2, 3, '3rd', NH3, 150), tick('nba', NB, { away: 112, home: 114 }, T('Moneyline', 'CLE', 66, 'CLE'), 105, 4, '4th', NB4, 60),
      tick('nba', NB, { away: 112, home: 114 }, T('Total Points', 'Over 210.5', 60), 105, 4, '4th', NB4, 120)];
    check('…round 3: between redraws (tickCalm, a minute of clock) a level line\'s band shows only where a redraw at that clock shows one — gone, never narrowed to "likely BOS 0" or "likely 4" at 2-2 (NHL ML and +1.5 from 4:10, Over 4.5 from 2:30; NBA ML from 1:00, the total from 2:00)',
      ticks.every(x => x.bad === 0 && x.hid) && !ticks.some(x => /likely (BOS|TOR|CLE) 0(?! to)|likely level(?! to)|likely 4(?!–)/.test(x.seq)) /* (1.69.0 (k): a level margin is said "level") */, ticks.map(x => x.seq));
    const far = tick('nhl', NH, { away: 3, home: 3 }, T('Moneyline', 'BOS', 60, 'BOS'), 2, 3, '3rd', NH3, 300);
    check('…a level line far from that point (NHL 2-2 with 5:00 left) keeps its band ticking for the minute, as before', far.bad === 0 && !far.hid && !/none/.test(far.seq), far.seq);
  });

  // ── 4b (round 4). a level line's cut kept in game seconds between redraws ─────────────────────────────────────────────────────────────
  await sec("4b. a level line's cut kept in game seconds between redraws", async () => {
    // KC @ BUF level 20-20 late in the 4th: a redraw every 7 s of clock (store pushes) of five kinds of line, against the same draws each
    // made fresh (a new tab: nothing kept). The band shown, the cut (data-c) and the floor (data-f) in game seconds.
    const T = (market, pick, confidence, team = 'game') => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a' });
    const G = (sport, a, h, per, pn, m, s) => ({ id: 5, sport, status: 'inprogress', period: per, periodName: pn, timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, seasonType: 'regular' });
    const NF2 = { a: ['KC', 'Kansas City', 'Chiefs'], h: ['BUF', 'Buffalo', 'Bills'] }, perF4 = [{ label: '1st', awayTeamScore: 7, homeTeamScore: 3 }, { label: '2nd', awayTeamScore: 3, homeTeamScore: 7 }, { label: '3rd', awayTeamScore: 7, homeTeamScore: 7 }, { label: '4th', awayTeamScore: 3, homeTeamScore: 3 }];
    const picks = () => [T('Total Points', 'Over 47.5', 62), T('Spread', 'BUF -2.5', 61, 'BUF'), T('BUF Team Total', 'Over 24.5', 60, 'BUF'), T('Moneyline', 'BUF', 63, 'BUF'), T('Spread', 'KC +3.5', 61, 'KC')];
    const tabOf = () => load(['trackPick', 'trackHtml', 'tagBets', 'stampLive0', 'cur', 'lvlMemo', 'lvlTickMemo'], { settings: { totalsHigh: false, minConf: 60 } }, FILE);
    const setUp = C => { const rec = { at: Date.now() - 3 * 3600e3, kind: 'pre', sport: 'nfl', label: 'x', names: NF2, pred: { projected_points: { away: 24, home: 25 }, team_picks: picks(), player_props: [] } }, k0 = G('nfl', 0, 0, 1, '1st', 15, 0);
      Object.assign(C.cur, { sport: 'nfl', key: 'nfl:5', game: k0, gameAt: Date.now(), liveBox: null, livePeriods: [], liveTeamBox: null, data: rec, preds: { pre: rec, live: null, half: null, live2: null } });
      C.tagBets(rec.pred, NF2, 'nfl'); C.stampLive0(rec.pred, rec, { ...k0, fracKnown: 1 }, null); return rec; };
    const draw = (C, rec, left) => { const g = G('nfl', 20, 20, 4, '4th', Math.floor(left / 60), left % 60); Object.assign(C.cur, { game: g, livePeriods: perF4, boxAt: Date.now() });
      return rec.pred.team_picks.map(t => { const h = C.trackHtml(t, false, rec, C.trackPick(t, false, rec, g, null)), q = /data-q="([^"]*)"/.exec(h), c = /data-c="([\d.]+)"/.exec(h), f = /data-f="([\d.]+)"/.exec(h);
        return { q: q ? q[1] : null, c: c ? +c[1] * left : null, f: f ? +f[1] * left : null }; }); };
    const K = tabOf(), kr = setUp(K); let cut = 0, fresh = 0, same = 0, n = 0, worse = 0, early = 0;
    for (let left = 470; left >= 20; left -= 7) {
      const kept = draw(K, kr, left), F = tabOf(), fr = draw(F, setUp(F), left);
      kept.forEach((k, i) => { const f = fr[i]; n++;
        if (k.q === f.q) same++;
        if (k.c != null && f.c != null) { cut++; if (Math.abs(k.c - f.c) > 1) worse++; } // (the clock where tickCalm hides the band: within a second of a fresh look)
        else if (k.c != null && f.c == null) early++; // (a kept cut a fresh look doesn't give: hidden where a redraw would show it — never)
        else if (k.c == null && f.c != null && !(k.f != null && k.f >= f.c)) worse++; // (no kept cut: then a floor above where a fresh look cuts — narrowing stops before it)
        if (f.c != null || f.f != null) fresh++; });
    }
    check('4b. round 4: KC @ BUF level 20-20, a redraw every 7 s of clock from 7:50: each card shows the very band a fresh look shows; where a fresh look cuts it, the kept cut is within a second of it, or narrowing stops at a floor above it — a band is never hidden where a fresh look keeps it',
      n > 0 && same === n && worse === 0 && early === 0 && cut > 0 && fresh > 0, { n, same, cut, worse, early, fresh });
    // the cost: a redraw within the kept minutes asks the level test only at the render (r = 1) — no bisection
    const M = tabOf(), mr = setUp(M); draw(M, mr, 400); const t1 = M.lvlMemo.size, k1 = M.lvlTickMemo.size; draw(M, mr, 393); const t2 = M.lvlMemo.size;
    check('…round 4: a redraw 7 s of clock later reuses the kept cuts (lvlTickMemo): it adds only the render\'s own level tests, no bisection (round 3: ~10 a kind of line at every redraw)',
      k1 > 0 && t2 - t1 > 0 && t2 - t1 <= mr.pred.team_picks.length, { firstDraw: t1, kept: k1, added: t2 - t1 });
  });

  // ── 5. the NHL's CDN: a stale copy served again and again, a frozen origin served fresh, a clock far above Real's ─────────────────────────
  await sec("5. the NHL's CDN: a stale copy served again and again, a frozen origin served fresh, a clock far above Real's", async () => {
    const NAMES = ['extTick', 'extObs', 'extState', 'cur', 'view'];
    const liveUtah = (left = 280) => ({ id: 77, sport: 'nhl', status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: left % 60, awayTeamScore: 1, homeTeamScore: 2, dateTime: '2026-12-04T03:00:00Z', awayTeam: { key: 'UTAH', name: 'Mammoth' }, homeTeam: { key: 'VGK', name: 'Golden Knights' } });
    const sim = (landing, secs = 300) => { // (→ the landing page's sightings — the day list's own, at 4:35 when the game is found, aside)
      skew = 0; const t0 = Date.now(), asks = [];
      const answer = (o, j, age) => { o.onload({ status: 200, responseHeaders: `age: ${age}\r\n`, responseText: JSON.stringify(j), finalUrl: o.url }); return { abort() {} }; };
      const gm = o => { const t = (Date.now() - t0) / 1000; if (/\/v1\/score\//.test(o.url)) return answer(o, FX.nhl_score, 0); if (/\/play-by-play/.test(o.url)) { asks.push(t); const { left, run, age } = landing(t); return answer(o, { ...FX.nhl_landing, clock: { ...FX.nhl_landing.clock, secondsRemaining: left, running: run } }, age); } o.onerror({ status: 0 }); return { abort() {} }; }; // (ESPN off)
      const S = load(NAMES, {}, { ...FILE, gm });
      Object.assign(S.cur, { key: 'nhl:77', sport: 'nhl', watch: { id: 77, sport: 'nhl' }, gameId: 77, game: liveUtah(), gameAt: Date.now(), data: { sport: 'nhl', label: 'UTAH @ VGK', names: { a: ['UTAH', 'Utah', 'Mammoth'], h: ['VGK', 'Vegas', 'Golden Knights'] } } });
      S.view.open = true;
      for (let s = 0; s <= secs; s++) { skew = s * 1000; S.extTick(Date.now(), () => true); }
      skew = 0;
      const gaps = asks.slice(1).map((t, i) => t - asks[i]), st = S.extState.get('nhl:77')?.srcs?.nhl || {};
      return { sightings: S.extObs.nhl.filter(o => o.key === 'nhl:77' && o.left !== 275).length, asks: asks.length, minGap: gaps.length ? Math.min(...gaps) : null, ignored: st.ignored || 0 };
    };
    const stale = sim(t => ({ left: 268, run: true, age: 70 + Math.floor(t) })); // (one copy, its Age growing past 60: the origin down, the CDN serving its last copy)
    check('5. the NHL\'s CDN serving one stale copy (Age 70 s and growing) for 5 minutes: one sighting of it, never a fresh "running" one every 3 s; asked at ~12 s (20 s before 1.66\'s 40% cut), not every 3 s', stale.sightings === 1 && stale.minGap >= 11.5 && stale.asks <= 27, stale);
    const frozen = sim(t => ({ left: 268, run: true, age: Math.floor(t) % 19 })); // (the origin's clock stuck, the CDN refreshing its copy every 19 s)
    check('…a frozen origin served fresh (the same running clock, Age 0–18): one sighting', frozen.sightings === 1, frozen);
    const far = sim(() => ({ left: 400, run: true, age: 0 }), 60); // (Real shows 4:40 left; the feed 6:40 — more than a minute above)
    check('…a clock more than a minute above Real\'s own (6:40 against 4:40) is set aside, never taken', far.sightings === 0 && far.ignored >= 1, far);
    const ok = sim(t => ({ left: 274 - Math.floor(t / 19) * 19, run: true, age: Math.floor(t) % 19 }), 120); // (a healthy feed: a new copy every 19 s)
    check('…a healthy feed (a new copy every 19 s, the clock moving) is still taken each time', ok.sightings >= 5, ok);
  });

  // ── 6–7. keyed(): club codes, Real's nickname ─────────────────────────────────────────────────────────────────────────────────────────
  await sec("6–7. keyed(): club codes, Real's nickname", async () => {
    const S = load(['keyed', 'ky', 'brief'], { settings: { totalsHigh: false, minConf: 60 } }, FILE);
    const namesFrom = (sport, A, H) => {
      const game = { id: 5, sport, status: 'scheduled', awayTeamId: 10, homeTeamId: 20, awayTeam: { key: A.key, name: A.short || A.name }, homeTeam: { key: H.key, name: H.short || H.name }, dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamScore: 0, homeTeamScore: 0 };
      const d = { game, teamIds: [10, 20], teamData: [null, null, { team: { id: 10, key: A.key, name: A.name, city: A.city } }, null, null, { team: { id: 20, key: H.key, name: H.name, city: H.city } }], extra: { pastTalk: {} }, players: { players: [] }, posts: { posts: [] }, postComments: [], deep: {}, feeds: [], key: [], polls: [] };
      S.brief(d); return d.names; };
    const rec = (sport, names, players = []) => ({ sport, label: 'x', names, pred: { player_projections: players.map(p => ({ player: p })) } });
    const PSG = namesFrom('soccer', { key: 'LYO', name: 'Lyon', city: 'Lyon', short: 'Lyon' }, { key: 'PSG', name: 'Paris Saint-Germain', city: 'Paris', short: 'PSG' });
    const g1 = S.ky('PSG drew 1-1 with Paris FC on Saturday; Paris FC 1 - Paris Saint-Germain 2; last 5: W v Paris FC. Paris travel well.', rec('soccer', PSG));
    check('6. a club\'s code after a town makes it another club: "Paris FC" stays Paris FC in a PSG reading (never "PSG FC"); Paris alone is still PSG', g1 === 'PSG drew 1-1 with Paris FC on Saturday; Paris FC 1 - PSG 2; last 5: W v Paris FC. PSG travel well.', g1);
    const DAL = namesFrom('nba', { key: 'DAL', name: 'Dallas Mavericks', city: 'Dallas', short: 'Mavs' }, { key: 'SA', name: 'San Antonio Spurs', city: 'San Antonio', short: 'Spurs' });
    const g2 = S.ky('Dallas beat FC Dallas fans to the arena; AC Dallas? Dallas by 4.', rec('nba', DAL));
    check('…before it too: "FC Dallas" stays (never "FC DAL")', g2 === 'DAL beat FC Dallas fans to the arena; AC Dallas? DAL by 4.', g2);
    const TOR = namesFrom('nhl', { key: 'TOR', name: 'Toronto Maple Leafs', city: 'Toronto', short: 'Maple Leafs' }, { key: 'NSH', name: 'Nashville Predators', city: 'Nashville', short: 'Predators' });
    const g3 = S.ky('Toronto share a building with Toronto FC; Nashville SC drew; Nashville -1.5', rec('nhl', TOR));
    check('…"Toronto FC", "Nashville SC" in an NHL reading stay; the sides are keyed', g3 === 'TOR share a building with Toronto FC; Nashville SC drew; NSH -1.5', g3);
    const NYY = namesFrom('mlb', { key: 'NYY', name: 'New York Yankees', city: 'New York', short: 'Yankees' }, { key: 'SD', name: 'San Diego Padres', city: 'San Diego', short: 'Padres' });
    const g4 = S.ky('Yankees CF Aaron Judge and Yankees SS Volpe; San Diego SD', rec('mlb', NYY, ['Aaron Judge']));
    check('…a position after a side ("Yankees CF", "Yankees SS") is that side; a game\'s own key is never a club code', g4 === 'NYY CF Aaron Judge and NYY SS Volpe; SD SD', g4);
    { const sh = S.keyed('Sheffield Wednesday 2 - Sheffield United 1 last week; Sheffield host Leeds.', { a: ['SHU', 'Sheffield United', 'Sheffield', 'Blades'], h: ['LEE', 'Leeds United', 'Leeds'] }),
        sw = S.keyed('Sheffield Wednesday 1 - 1 Leeds; Leeds host Sheffield Wednesday on Saturday.', { a: ['SHW', 'Sheffield Wednesday', 'Sheffield', 'Owls'], h: ['LEE', 'Leeds United', 'Leeds'] });
      check('…round 4: "Sheffield Wednesday" in a Sheffield United reading stays Sheffield Wednesday (never "SHU Wednesday"); as the side itself it is its key', sh === 'Sheffield Wednesday 2 - SHU 1 last week; SHU host LEE.' && sw === 'SHW 1 - 1 LEE; LEE host SHW on Saturday.', { sh, sw }); }
    // 7. the nickname Real's own name ends with
    const MIN = { a: ['MIN', 'Minnesota Timberwolves', 'Minnesota', 'Wolves'], h: ['LAC', 'Los Angeles Clippers', 'Los Angeles', 'Clippers'] };
    const g5 = S.keyed('The Timberwolves lead and Minnesota should hold off the Clippers; the Timberwolves\' bench. Timberwolves -4.5', MIN);
    check('7. "Minnesota Timberwolves" (Real\'s game object says "Wolves"): "the Timberwolves" → MIN, "Timberwolves\'" → MIN\'s, "Timberwolves -4.5" → MIN -4.5', g5 === 'MIN lead and MIN should hold off LAC; MIN\'s bench. MIN -4.5', g5);
    const MAVS = { a: ['DAL', 'Dallas Mavericks', 'Dallas', 'Mavs'], h: ['PHX', 'Phoenix Suns', 'Phoenix', 'Suns'] }, g6 = S.keyed('The Mavericks lean on Dallas\'s bench; the Suns are thin.', MAVS);
    check('…"the Mavericks" (Real\'s "Mavs") → DAL', g6 === 'DAL lean on DAL\'s bench; PHX are thin.', g6);
    const IU = namesFrom('ncaam', { key: 'IU', name: 'Indiana Hoosiers', city: 'Indiana', short: 'Indiana' }, { key: 'PUR', name: 'Purdue Boilermakers', city: 'Purdue', short: 'Purdue' });
    const g7 = S.ky('The Hoosiers lead and the Boilermakers\' guards are cold; Indiana should hold on. Hoosiers -4.5; Indiana State lost.', rec('ncaam', IU));
    check('…college, in Real\'s shape (the game object names the school): "the Hoosiers" → IU, "the Boilermakers\'" → PUR\'s; "Indiana State" stays', IU.a.join() === 'IU,Indiana Hoosiers,Indiana' && g7 === 'IU lead and PUR\'s guards are cold; IU should hold on. IU -4.5; Indiana State lost.', { names: IU.a, got: g7 });
    const HUS = namesFrom('ncaam', { key: 'CONN', name: 'UConn Huskies', city: 'UConn', short: 'UConn' }, { key: 'WASH', name: 'Washington Huskies', city: 'Washington', short: 'Washington' });
    const g8 = S.ky('UConn and Washington are both Huskies; the Huskies of UConn', rec('ncaam', HUS));
    check('…a nickname both sides share ("Huskies") stays as written', g8 === 'CONN and WASH are both Huskies; the Huskies of CONN', g8);
    const MIA = namesFrom('nba', { key: 'ORL', name: 'Orlando Magic', city: 'Orlando', short: 'Orlando' }, { key: 'MIA', name: 'Miami Heat', city: 'Miami', short: 'Miami' });
    const g9 = S.ky('In the heat of the game the Magic need stops; Heat -6.5', rec('nba', MIA)), g10 = S.ky('Heat -6.5', rec('nba', MIA));
    check('…a nickname that is a plain word ("Heat", "Magic") is keyed only as a field of its own', g9 === 'In the heat of the game the Magic need stops; Heat -6.5' && g10 === 'MIA -6.5', [g9, g10]);
  });

  // ── 8. the folded list: one line once ───────────────────────────────────────────────────────────────────────────────────────────────
  await sec('8. the folded list: one line once', async () => {
    const S = load(['sorted', 'foldedHtml', 'tagBets', 'cur'], { settings: { totalsHigh: false, minConf: 60 } }, FILE);
    const names = { a: ['BOS', 'Boston Celtics', 'Boston', 'Celtics'], h: ['DAL', 'Dallas Mavericks', 'Dallas', 'Mavericks'] }; // (the BOS @ DAL screenshot — fold_unit.js's fixture)
    const T = (market, pick, confidence, team, more = {}) => ({ market, pick, confidence, team, counts: 'score', ...more });
    const pred = S.tagBets({ projected_points: { away: 108.5, home: 104.4 }, team_picks: [T('Spread', 'Boston Celtics +6.5', 84, 'BOS', { alt_pick: 'BOS +9.5', alt_confidence: 90 }), T('Spread', 'DAL +8.5', 74, 'DAL'),
      T('Spread', 'Dallas Mavericks +8.5', 74, 'DAL'), T('Total Points (live)', 'Over 204.5', 72, 'game', { alt_pick: 'Over 199.5', alt_confidence: 85 })], player_props: [] }, names, 'nba');
    S.cur.data = { sport: 'nba', label: 'BOS @ DAL', names, pred }; S.cur.sport = 'nba';
    const TP = S.sorted(pred.team_picks, 60);
    const rows = [...String(S.foldedHtml(TP, false)).matchAll(/<div class="wrow">([\s\S]*?)<\/span><\/div>/g)].map(m => txt(m[1]));
    check('8. BOS @ DAL: "DAL +8.5" and "Dallas Mavericks +8.5" (74%, both folded into BOS +6.5 — another line of its market, 1.63.4) read the same once keyed — the folded list says it once', TP.folded.length === 2 && rows.length === 1 && /^Spread DAL \+8\.5 74% — another line of the same market as BOS \+6\.5/.test(rows[0]), { folded: TP.folded.length, rows });
  });
  // ── 9 (round 6). the clock read's sighting once; windows that run into overtime ───────────────────────────────────────────────────────
  await sec('9. the clock read\'s sighting once; windows that run into overtime', async () => {
    { const Tm = [{ id: 1, key: 'BOS', name: 'Celtics' }, { id: 2, key: 'NYK', name: 'Knicks' }];
      const nba = (a, h, min, sec) => ({ id: 9, sport: 'nba', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: Tm[0], homeTeam: Tm[1], dateTime: new Date(Date.now() - 2 * 3600e3).toISOString(), period: 4, periodName: '4th', timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h });
      const st = { game: nba(100, 98, 3, 0) }, resp = body => ({ status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } });
      const fetch = async url => { const pth = new URL(url).pathname; if (/\/light$/.test(pth)) { const snap = { game: { ...st.game } }; skew += 600; return resp(snap); } return resp({}); }; // (each answer 0.6 s after its ask)
      const ints = [], R = load(['cur', 'view', 'clockObs', 'clockNow', 'noteClock', 'wrappedFetch', 'setUi(v) { ui = v; }'], {}, { ...FILE, fetch, setInterval: (fn, ms) => { ints.push([fn, ms]); return ints.length; }, setTimeout: (fn, ms) => (ms >= 20000 ? 0 : setTimeout(fn, 0)), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
      await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      Object.assign(R.cur, { key: 'nba:9', sport: 'nba', watch: { id: 9, sport: 'nba' }, gameId: 9, game: nba(100, 98, 3, 0), gameAt: Date.now(), phase: 'done', preds: { pre: null, live: null, half: null, live2: null } });
      R.view.open = true; R.setUi({ body: { querySelector: q => (/\.lt\[data-t="1"\]|\.gclk/.test(q) ? { nodeType: 1 } : null), querySelectorAll: () => [] } });
      const tick = ints.find(x => x[1] === 300)[0], s0 = skew, read = async () => { skew += 15100; const k = skew; tick(); await till(30, () => skew > k); };
      await read(); R.noteClock(); await read(); st.game = nba(101, 98, 3, 0); await read(); R.noteClock(); // (Real's clock stopped at 3:00 across three reads, the third a made free throw; the panel drawn after the 1st and 3rd)
      const ordered = R.clockObs.every((x, i, a) => !i || x.at > a[i - 1].at); skew += 25000; const e = R.clockNow(); skew += 15000; const e2 = R.clockNow(); skew = s0;
      check('9. round 6: the clock read\'s sighting is noted once, in order, when the panel is drawn after it; Real\'s clock shown stopped at 3:00 three reads running holds 25 s and 40 s later (stopped, never creeping)',
        R.clockObs.length === 3 && ordered && e && e.left === 180 && e.stopped && e2 && e2.left === 180 && e2.stopped, { n: R.clockObs.length, ordered, at25: e && { left: e.left, stopped: e.stopped }, at40: e2 && { left: e2.left, stopped: e2.stopped } }); }
    const S = load(['trackPick', 'trackHtml', 'tagBets', 'stampLive0', 'fracLeftRaw', 'cur'], { settings: { totalsHigh: false, minConf: 60 } }, FILE);
    const T = (market, pick, confidence, team = 'game') => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a' });
    const G = (sport, a, h, per, pn, m, s) => ({ id: 5, sport, status: 'inprogress', period: per, periodName: pn, timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, seasonType: 'regular' });
    const run = (sport, names, S0, proj, picks, g, per) => {
      const fr = +S.fracLeftRaw(S0, sport).toFixed(4);
      const rec = { at: Date.now() - 1800e3, kind: 'live', sport, label: 'x', names, frac: fr, fracRaw: fr, live: { away: S0.awayTeamScore, home: S0.homeTeamScore, period: S0.periodName, pnum: S0.period }, pred: { projected_points: proj, period_points: [], team_picks: picks, player_props: [] } };
      Object.assign(S.cur, { sport, key: `${sport}:5`, game: S0, gameAt: Date.now(), liveBox: null, livePeriods: per, liveTeamBox: null, data: rec, preds: { pre: null, live: rec, half: null, live2: null } });
      S.tagBets(rec.pred, names, sport); S.stampLive0(rec.pred, rec, S0, null);
      Object.assign(S.cur, { game: g, gameAt: Date.now(), livePeriods: per, boxAt: Date.now() });
      return rec.pred.team_picks.map(t => { const st = S.trackPick(t, false, rec, g, null); return { pick: `${t.market} ${t.pick}`, band: !!(st && st.nums && st.nums.spread), card: txt(S.trackHtml(t, false, rec)).slice(0, 150) }; });
    };
    const NB = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, perB = [{ label: '1st', awayTeamScore: 28, homeTeamScore: 27 }, { label: '2nd', awayTeamScore: 27, homeTeamScore: 28 }, { label: '3rd', awayTeamScore: 27, homeTeamScore: 27 }, { label: '4th', awayTeamScore: 28, homeTeamScore: 28 }];
    const NF = { a: ['KC', 'Kansas City', 'Chiefs'], h: ['BUF', 'Buffalo', 'Bills'] }, perF = [{ label: '1st', awayTeamScore: 7, homeTeamScore: 3 }, { label: '2nd', awayTeamScore: 3, homeTeamScore: 7 }, { label: '3rd', awayTeamScore: 7, homeTeamScore: 7 }, { label: '4th', awayTeamScore: 0, homeTeamScore: 0 }];
    const NH = { a: ['BOS', 'Boston', 'Bruins'], h: ['TOR', 'Toronto', 'Maple Leafs'] }, perN = [{ label: '1st', awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', awayTeamScore: 1, homeTeamScore: 1 }, { label: '3rd', awayTeamScore: 0, homeTeamScore: 0 }];
    const nb = run('nba', NB, G('nba', 55, 55, 3, '3rd', 6, 0), { away: 112, home: 114 }, [T('2nd Half Total Points', 'Over 112.5', 64), T('2nd Half Spread', 'CLE -1.5', 61, 'CLE'), T('4th Quarter Total Points', 'Over 56.5', 64)], G('nba', 110, 110, 4, '4th', 0, 5), perB);
    const nf = run('nfl', NF, G('nfl', 10, 10, 2, '2nd', 5, 0), { away: 24, home: 25 }, [T('2nd Half Total Points', 'Over 20.5', 64), T('2nd Half Spread', 'BUF -1.5', 61, 'BUF'), T('Rest of the Game Total Points', 'Over 3.5', 60)], G('nfl', 17, 17, 4, '4th', 0, 30), perF);
    const nh = run('nhl', NH, G('nhl', 2, 2, 2, '2nd', 5, 0), { away: 3, home: 3 }, [T('Rest of the Game Spread', 'BOS -0.5', 60, 'BOS')], G('nhl', 2, 2, 3, '3rd', 0, 40), perN);
    const all = [...nb, ...nf, ...nh];
    check('…round 6: level in the last seconds with overtime next (NBA 110-110 at 0:05, NFL 17-17 at 0:30, NHL 2-2 at 0:40): a 2nd half and the rest of the game show no band ("likely BOS 0", "likely BUF 0" gone), as the whole game\'s lines; a 4th quarter keeps its band (1.79.0 moved this pin: it stops at regulation — the owner, "Exclude OT for 4Q lines (keep OT included for 2H)" —, so its end is fixed and its band holds it)',
      all.every(x => (/4th Quarter/.test(x.pick) ? x.band && /likely/.test(x.card) : !x.band && !/likely/.test(x.card))), all.map(x => `${x.pick}: ${x.card}`));
    const far = run('nba', NB, G('nba', 55, 55, 3, '3rd', 6, 0), { away: 112, home: 114 }, [T('2nd Half Total Points', 'Over 112.5', 64), T('2nd Half Spread', 'CLE -1.5', 61, 'CLE')], G('nba', 100, 100, 4, '4th', 4, 0), perB);
    check('…a 2nd-half line level with 4:00 left keeps its band (as the whole game\'s does)', far.every(x => x.band && /likely/.test(x.card)), far.map(x => `${x.pick}: ${x.card}`));
  });

  // ── 10 (round 7). a rest-of-the-game line and the whole game's keep their own cut ────────────────────────────────────────────────────
  await sec('10', async () => {
    const T = (market, pick, confidence, team = 'game') => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a' });
    const G = (a, h, m, s) => ({ id: 7, sport: 'nba', status: 'inprogress', period: 4, periodName: '4th', timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, seasonType: 'regular' });
    const NB = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, perB = [{ label: '1st', awayTeamScore: 26, homeTeamScore: 27 }, { label: '2nd', awayTeamScore: 27, homeTeamScore: 26 }, { label: '3rd', awayTeamScore: 27, homeTeamScore: 27 }, { label: '4th', awayTeamScore: 20, homeTeamScore: 20 }];
    const PK = { whole: T('Moneyline', 'CLE', 63, 'CLE'), rest: T('Rest of the Game Moneyline', 'CLE', 63, 'CLE'), wholeT: T('Total Points', 'Over 207.5', 62), restT: T('Rest of the Game Total Points', 'Over 5.5', 62) };
    const draw = (kinds, S0, g) => { // (a fresh script each time: lvlTickMemo starts empty)
      const S = load(['trackPick', 'trackHtml', 'tagBets', 'stampLive0', 'fracLeftRaw', 'cur'], { settings: { totalsHigh: false, minConf: 60 } }, FILE), fr = +S.fracLeftRaw(S0, 'nba').toFixed(4);
      const rec = { at: Date.now() - 600e3, kind: 'live', sport: 'nba', label: 'x', names: NB, frac: fr, fracRaw: fr, live: { away: S0.awayTeamScore, home: S0.homeTeamScore, period: S0.periodName, pnum: S0.period }, pred: { projected_points: { away: 106, home: 108 }, period_points: [], team_picks: kinds.map(k => ({ ...PK[k] })), player_props: [] } };
      Object.assign(S.cur, { sport: 'nba', key: 'nba:7', game: S0, gameAt: Date.now(), liveBox: null, livePeriods: perB, liveTeamBox: null, data: rec, preds: { pre: null, live: rec, half: null, live2: null } });
      S.tagBets(rec.pred, NB, 'nba'); S.stampLive0(rec.pred, rec, S0, null);
      Object.assign(S.cur, { game: g, gameAt: Date.now(), livePeriods: perB, boxAt: Date.now() });
      const out = {}; rec.pred.team_picks.forEach((t, i) => { const m = /data-c="([^"]*)"/.exec(S.trackHtml(t, false, rec, S.trackPick(t, false, rec, g, null))); out[kinds[i]] = m ? m[1] : '-'; });
      return out;
    };
    const S0 = G(100, 100, 3, 20), g = G(100, 100, 4, 0), bad = []; // (read at 100-100 with 3:20 left; the game shown is a read behind it: 4:00, still level; 1:30 and 2:20 before 1.79.0's fix round, B-7: a total's range goes earlier now, and each still has its own cut here)
    for (const [w, r] of [['whole', 'rest'], ['wholeT', 'restT']]) {
      const alone = { ...draw([w], S0, g), ...draw([r], S0, g) }, wf = draw([w, r], S0, g), rf = draw([r, w], S0, g);
      if (alone[w] === '-' || alone[r] === '-' || alone[w] === alone[r] || wf[w] !== alone[w] || wf[r] !== alone[r] || rf[w] !== alone[w] || rf[r] !== alone[r]) bad.push({ alone, wf, rf });
    }
    check('10. round 7: a level NBA game shown a read behind the reading\'s moment — the rest of the game\'s line and the whole game\'s each keep their own cut whichever is drawn first (the window\'s share is in lvlTickMemo\'s key)', !bad.length, bad);
  });
  done();
})();
