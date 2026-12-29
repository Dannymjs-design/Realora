// 1.63.2 — the ten items left open after 1.63.0, built on the user's "Yes":
//   §1 a games list's late news (mlTick): a list game read before its last 90 minutes is checked once in them — Real's game, players list
//      (and soccer's box) — and a player now out has his props taken out of the list's legs.
//   §2 totals are legs at 90%+ too (a total was one only at 85–89%: 90%+ was "rarely miss").
//   §3 the list shows team picks, props or both — team picks by default, as the picker says.
//   §4 each leg's chance now and the combo's once its games are on (the cards' own number), from the game on screen or the background's read.
//   §5 the picker weighs the list's cost against what is left of today's budget, and says plainly when it would go past it.
//   §6 the picker's day and the list's times are your own calendar's (Real's Eastern day lists your day overlaps, merged).
//   §7 a failed reading is made again by itself once, a minute later (the panel's and the list's).
//   §8 what Claude already sent is kept: a reading stopped or failed after its first step asks Claude only for the picks again.
//   §9 the phone's Copy legs, Alt lines and ‹ › are finger-size.
//   §10 "I took …" can note Real's own line — a note in this browser only (the user, Dec 11 2026: "Yes").
// The fixtures are made up.   Run: node tests/v1632_unit.js   (V1632_FILE = an older copy runs it on one)
'use strict';
process.env.TZ = 'America/Los_Angeles'; // (§6: a browser outside Eastern time — set before any date is made)
const { load } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.V1632_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const L0 = (names, store = {}, opts = {}) => { try { return load(names, store, { file: FILE, ...opts }); } catch (e) { return { err: String(e) }; } };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
// (1.70.8: READ_LIMIT — 25 s — is kept, as v158_review_unit and v1636_unit keep it: squashed to 3 ms it raced the stand-in Real's 1 ms answer and, on a busy
//  machine — the whole suite side by side —, sometimes won: §1's players list "given up", 4 checks wrong. v165a_unit's two stand-ins the same.)
const sleep = ms => new Promise(r => setTimeout(r, ms)), quick = (fn, ms) => { if (ms === 25000) { const t = setTimeout(fn, 25000); if (t.unref) t.unref(); return t; } return setTimeout(fn, Math.min(+ms || 0, 3)); };
const deep = x => JSON.parse(JSON.stringify(x));
const T = 60;

(async () => {
  // ── the readings the list's checks use: the 1.32 fixtures, built as readingSteps builds them ─────────────────────────────────────
  const NAMES0 = ['sgpBuild', 'sgpLines', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'settings', 'fracLeftRaw', 'goalCurve', 'totRow', 'liveOf', 'lcAdj',
    'multiBuild', 'multiLegs', 'multiBuilt', 'multiOut', 'multiKind', 'multiLegLive', 'multiComboLive', 'multiCardHtml', 'multiLegHtml', 'bglSnap', 'bglWanted', 'multiLiveKeys', 'SGP_SURE', 'NEAR_SURE'];
  const store0 = { settings: { totalsHigh: false, minConf: T, learn: true } };
  const S = L0(NAMES0, store0);
  const okS = !S.err;
  check('loads with the 1.63.2 list functions', okS, S.err);
  let readings = {};
  const FXM = okS ? require('./_sgp_fx')(S, T) : null;
  if (okS) for (const sport of ['nba', 'nhl', 'soccer']) { const m = FXM.moment(FXM.FX[sport]()), b = FXM.build(S, m, { at: 1700000000000 + Object.keys(readings).length }); readings[sport] = { ...deep(b.saved), sport, kind: 'pre', bar: T }; }
  const START = Date.now() + 3 * 3600e3;
  const gamesOf = (R = readings) => ['nba', 'nhl', 'soccer'].map((sp, i) => ({ key: `${sp}:${i === 0 ? 7 : 100 + i}`, sport: sp, id: i === 0 ? 7 : 100 + i, label: R[sp].label, start: START, rec: R[sp] }));

  // ── §3 team picks / props / both ───────────────────────────────────────────────────────────────────────────────────────────────
  if (okS) {
    const g = gamesOf(), rec = g[0].rec;
    const team = S.multiLegs(rec, 0, T), props = S.multiLegs(rec, 0, T, 'main', 'props'), both = S.multiLegs(rec, 0, T, 'main', 'both');
    check('§3 a list\'s legs are team picks by default — no prop (the picker says team picks; props were most of "Best picks")', team.length > 0 && team.every(l => !l.isProp), team.map(l => l.ref));
    check('§3 …"Props" gives props only, "Both" both', props.length > 0 && props.every(l => l.isProp) && both.some(l => l.isProp) && both.some(l => !l.isProp) && both.length === team.length + props.length, [team.length, props.length, both.length]);
    const sT = { id: 'mA', games: g }, sP = { id: 'mA', games: g, kind: 'props' };
    const bT = S.multiBuilt(sT, g, T), bP = S.multiBuilt(sP, g, T);
    check('§3 …the list keeps its choice (multiBuilt reads it — the combos follow it)', S.multiKind(sT) === 'team' && S.multiKind(sP) === 'props' && bT.singles.every(l => !l.isProp) && bP.singles.every(l => l.isProp) && bP.singles.length > 0, [bT.singles.length, bP.singles.length]);
    check('§3 …a choice of three on the list, kept by a tap', /data-act="multiKind" data-k="\$\{k\}"/.test(SRC) && /\['team', 'Team picks'\], \['props', 'Props'\], \['both', 'Both'\]/.test(SRC) && /a === 'multiKind'[^\n]*s\.kind = k; multiPut\(s\)/.test(SRC));
  } else check('§3 team picks / props / both', false, 'not loaded');

  // ── §2 totals at 90%+ are legs ───────────────────────────────────────────────────────────────────────────────────────────────
  if (okS) {
    const R = deep(readings), rec = R.nba, tp = rec.pred.team_picks, i = tp.findIndex(t => S.totRow(t));
    let ok = i >= 0;
    if (ok) { tp[i].confidence = 93; tp[i].alt_pick = ''; tp[i].alt_confidence = 0; }
    const legs = ok ? S.multiLegs(rec, 0, T) : [], ref = `T${i + 1}`;
    check('§2 a total at 93% is a leg (90%+ was "rarely miss" and never one — a total was a leg only at 85–89%)', ok && legs.some(l => l.ref === ref && l.c === 93), legs.map(l => `${l.ref} ${l.c}`));
    const pp = rec.pred.player_props, j = pp.findIndex(t => +t.confidence >= T);
    if (j >= 0) { pp[j].confidence = 93; pp[j].alt_line = ''; pp[j].alt_confidence = 0; }
    const legs2 = j >= 0 ? S.multiLegs(rec, 0, T, 'main', 'both') : [];
    check('§2 …any other line that rarely misses stays out, as before (a prop at 93%)', j >= 0 && legs2.some(l => l.isProp) && !legs2.some(l => l.ref === `P${j + 1}`), legs2.map(l => `${l.ref} ${l.c}`));
  } else check('§2 totals at 90%+', false, 'not loaded');

  // ── §1 a list's late news ─────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const realNow = Date.now; let off = 0; Date.now = () => realNow() + off;
    try {
      const now = realNow(), start = now + 60 * 60000;
      const game = { id: 7, sport: 'nba', status: 'Scheduled', dateTime: new Date(start).toISOString(), awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS', name: 'Celtics' }, homeTeam: { key: 'DAL', name: 'Mavericks' }, awayTeamScore: 0, homeTeamScore: 0, period: 0 };
      const P = (id, teamId, first, last, injuryStatus = '') => ({ id, teamId, firstName: first, lastName: last, name: `${first} ${last}`, injuryStatus, position: 'G' });
      const list0 = [P(11, 1, 'Jay', 'Ess', ''), P(21, 2, 'Luke', 'Dee', '')], list1 = [P(11, 1, 'Jay', 'Ess', 'Out'), P(21, 2, 'Luke', 'Dee', '')];
      const prop = (player, market, line, confidence = 72) => ({ player, market, pick: 'over', line, confidence, reason: 'r', against: 'a', projection: line + 3, range_low: line - 4, range_high: line + 9 });
      const A = L0(['lnSnap']), n0 = A.err ? null : A.lnSnap({ game, players: { players: list0 } }, 'nba');
      const rec = { at: now - 5 * 3600e3, ver: 'test', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names: { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] }, frac: 1, fracRaw: 1, bar: 60, live: null, start: game.dateTime, news0: n0 && { ...n0, at: now - 5 * 3600e3 },
        pred: { winner: { team: 'BOS', win_probability: 58 }, projected_points: { away: 112, home: 108 }, team_picks: [], player_props: [prop('Jay Ess', 'Points', 20.5), prop('Jay Ess', 'Assists', 5.5), prop('Luke Dee', 'Points', 18.5)],
          player_projections: [{ player: 'Jay Ess', team: 'BOS', stats: [{ stat: 'MIN', value: '34' }] }, { player: 'Luke Dee', team: 'DAL', stats: [{ stat: 'MIN', value: '33' }] }] } };
      const reads = [], methods = new Set(); let claude = 0, serve = list1;
      const f = async (url, init = {}) => { const p = new URL(url).pathname; reads.push(p); methods.add(init.method || 'GET'); await sleep(1);
        return { status: 200, ok: true, headers: { get: () => null }, json: async () => (/\/players$/.test(p) ? { players: serve } : /\/light$/.test(p) ? { game } : {}) }; };
      const doc = { hidden: false, title: '' };
      const list = (games, extra = {}) => ({ v: 1, sets: [{ id: 'm1', made: now - 6 * 3600e3, games, ...extra }] });
      const G7 = { key: 'nba:7', sport: 'nba', id: 7, label: 'BOS @ DAL', start };
      const store = { settings: { minConf: 60, open: true, apiKey: 'sk-ant-test' }, 'pred:nba:7': deep(rec), multi: list([G7]) };
      const M = L0(['mlTick', 'multiLegs', 'multiOut', 'cur', 'view', 'settings', 'wrappedFetch'], store, { fetch: f, doc, setTimeout: quick, claude: () => { claude++; return {}; }, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
      if (M.err || !n0) check('§1 the list\'s late-news check exists (mlTick)', false, M.err || 'no lnSnap');
      else {
        await M.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); reads.length = 0;
        Object.assign(M.cur, { key: 'nba:999', sport: 'nba', phase: 'idle' });
        store.multi = list([{ ...G7, start: now + 3 * 3600e3 }]); await M.mlTick();
        check('§1 three hours before the start: Real isn\'t asked', reads.length === 0, reads);
        store.multi = list([G7]); doc.hidden = true; await M.mlTick(); doc.hidden = false;
        check('§1 …in the last 90 minutes but the tab behind another: not asked either', reads.length === 0, reads);
        store.multi = list([G7], { stop: now }); await M.mlTick(); store.multi = list([G7]);
        check('§1 …nor for a list you stopped', reads.length === 0, reads);
        M.cur.key = 'nba:7'; await M.mlTick(); M.cur.key = 'nba:999';
        check('§1 …nor for the game on screen (the late-news check of the panel has it)', reads.length === 0, reads);
        await M.mlTick();
        const nw = store['pred:nba:7'].news;
        check('§1 an hour before, the reading five hours old: Real\'s game and its players list, GET only, no Claude call', reads.join() === '/games/7/sport/nba/light,/games/7/sport/nba/players' && [...methods].join() === 'GET' && claude === 0, reads);
        check('§1 …the player now out is the reading\'s late news', !!nw && nw.items.some(x => x.kind === 'out' && x.name === 'Jay Ess'), nw);
        const legs0 = M.multiLegs(rec, 0, 60, 'main', 'props'), legs1 = M.multiLegs(store['pred:nba:7'], 0, 60, 'main', 'props');
        check('§1 …his props are no legs of the list any more; the others stay', legs0.some(l => l.t.player === 'Jay Ess') && !legs1.some(l => l.t.player === 'Jay Ess') && legs1.some(l => l.t.player === 'Luke Dee'), [legs0.map(l => l.t.player), legs1.map(l => l.t.player)]);
        reads.length = 0; off += 11 * 60000; await M.mlTick();
        check('§1 …once a game: not asked again', reads.length === 0, reads);
        check('§1 …nothing of Real\'s sign-in is kept with it', !/token|dummy/.test(JSON.stringify(nw)));
        // a reading made inside the 90 minutes saw the news itself
        const store2 = { settings: { minConf: 60, open: true, apiKey: 'sk-ant-test' }, 'pred:nba:7': { ...deep(rec), at: realNow() - 20 * 60000 }, multi: list([G7]) }, reads2 = [];
        const M2 = L0(['mlTick', 'cur', 'wrappedFetch'], store2, { fetch: async (u, i) => { reads2.push(new URL(u).pathname); return f(u, i); }, doc, setTimeout: quick, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
        await M2.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); reads2.length = 0; Object.assign(M2.cur, { key: 'nba:999', phase: 'idle' });
        await M2.mlTick();
        check('§1 a list game read inside its last 90 minutes is not asked about (it saw the news)', reads2.length === 0, reads2);
        check('§1 the late news is on the list\'s game row, and its own turn — 18 s, half a minute before 1.66 (the late-news check\'s line cut the same way)', /<b>Late news<\/b>/.test(SRC) && /setInterval\(\(\) => \{ mlTick\(\); \}, 18000 \+ 17\);/.test(SRC) && /setInterval\(\(\) => \{ lnTick\(\); mbTick\(\); \}, 18000 \+ 11\);/.test(SRC));
      }
    } finally { Date.now = realNow; }
  }

  // ── §4 the legs' and the combo's chances now ─────────────────────────────────────────────────────────────────────────────────
  if (okS) {
    const g = gamesOf(), rec = g[0].rec, legs = S.multiLegs(rec, 0, T, 'main', 'both');
    const m = FXM.moment(FXM.FX.nba(), 0.5); FXM.lend(S, m);
    Object.assign(S.cur, { key: 'nba:7', sport: 'nba', preds: { pre: rec }, data: rec });
    const here = legs.map(l => S.multiLegLive(l, g));
    // (1.69.0: the fixture's box rows carry a display name only — Real's own reader was seen sending such rows (MEM @ TEX's review). They are
    //  found now, so a 1st-quarter prop at halftime, its quarter over and no box of the quarter's end, is "can't tell" (null) as with
    //  Real's named rows — before, the rows were never found and the quarter's line was priced from 0 so far: the old expectation's defect)
    const partOver = l => /1st Quarter|1st Half/i.test(String(l.t.market || ''));
    check('§4 the game on screen in play: each leg has its chance now (a part over with no box of its end: none)', here.length > 0 && here.every((v, i) => (v ? v.done || Number.isFinite(v.pct) : partOver(legs[i]))) && here.some(Boolean), here);
    const row = l => (l.alt ? { ...l.t, promoted: true } : l.t), cards = legs.map(l => { const st = S.liveOf(row(l), l.isProp, rec); return st && !st.done ? S.lcAdj(Math.round(st.p * 100), 'nba', S.cur.game) : st && st.done; });
    check('§4 …the cards\' own number (liveOf, the live-chance check)', here.every((v, i) => (!v ? !cards[i] : v.done ? v.done === cards[i] : v.pct === cards[i])), [here.map(v => v && (v.pct ?? v.done)), cards]);
    // the same game read by the background while another game is on screen
    S.bglSnap.set('nba:7', { at: Date.now(), game: m.game, stats: { playerBoxScores: m.box, gameBoxScore: { periods: m.per, teamBoxScores: m.tb }, stats: { injuries: [] } }, statsAt: Date.now() });
    Object.assign(S.cur, { key: 'nhl:1', sport: 'nhl', game: null, liveBox: null, livePeriods: null, liveTeamBox: null, preds: null, data: null });
    const there = legs.map(l => S.multiLegLive(l, g));
    check('§4 …another game on screen: the same numbers from the background\'s read of it', there.every((v, i) => (!here[i] ? !v : v && (v.done ? v.done === here[i].done : v.pct === here[i].pct))), [there.map(v => v && (v.pct ?? v.done)), here.map(v => v && (v.pct ?? v.done))]);
    check('§4 …a game not started has none', S.multiLegLive({ ...legs[0], gi: 1 }, g) === null);
    const x = { size: 2, c: 50, legs: [legs[0], { ...S.multiLegs(g[1].rec, 1, T)[0], gi: 1 }] }, cl = S.multiComboLive(x, g);
    check('§4 the combo\'s chance now: its legs\' now (one not started: as read), multiplied', cl && Math.abs(cl.p - (there[0].p ?? 0) * x.legs[1].c / 100) < 1e-9, [cl, there[0], x.legs[1].c]);
    const card = strip(S.multiCardHtml(x, g, 0, 'm1'));
    check('§4 …on the combo\'s card and on its legs', /· now \d+%/.test(card) && /\d+% now/.test(card), card.slice(0, 300));
    Object.assign(S.view, { open: true, multi: 'm9' }); S.cur.key = 'x:1';
    const st0 = { 'multi': { v: 1, sets: [{ id: 'm9', made: Date.now(), games: [{ key: 'nba:7', sport: 'nba', id: 7, label: 'A @ B', start: Date.now() - 3600e3 }, { key: 'nhl:5', sport: 'nhl', id: 5, label: 'C @ D', start: Date.now() + 3600e3 }] }] }, 'pred:nba:7': rec };
    const W = L0(['bglWanted', 'view', 'cur'], { settings: { minConf: 60 }, ...st0 });
    if (!W.err) Object.assign(W.view, { open: true, multi: 'm9' });
    const w1 = W.err ? null : W.bglWanted(); if (!W.err) W.view.multi = null; const w0 = W.err ? null : W.bglWanted();
    check('§4 while the list shows, its games in play are kept up to date as the games you left are (never one not started); closed, none', !!w1 && w1.includes('nba:7') && !w1.includes('nhl:5') && !w0.includes('nba:7'), [w1, w0]);
  } else check('§4 chances now', false, 'not loaded');

  // ── §5 the budget, §6 the day ─────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const st = { settings: { minConf: 60, dailyBudget: 1, deep: true, model: 'claude-sonnet-5-5', apiKey: 'sk-ant-test' } };
    const K = L0(['pickHtml', 'view', 'settings'], st);
    if (K.err) check('§5 the picker loads', false, K.err);
    else {
      const far = Date.now() + 5 * 3600e3, sel = [1, 2, 3].map(i => ({ key: `nba:${i}`, sport: 'nba', id: i, label: `G${i}`, start: far }));
      K.view.pick = { day: 0, sport: null, sel, set: null, busy: new Set() };
      const h = strip(K.pickHtml());
      check('§5 a list costing more than what is left today says so plainly before it starts', /would go past today's budget/.test(h) && /\$1\.00 left of \$1\.00/.test(h), h.slice(-600));
      K.view.pick.sel = sel.slice(0, 1); K.settings.dailyBudget = 50;
      check('§5 …and nothing of it when it fits (with what is left shown)', !/would go past/.test(strip(K.pickHtml())) && /\$50\.00 left/.test(strip(K.pickHtml())), strip(K.pickHtml()).slice(-400));
    }
    // your day where you are: Friday 8:30 PM in Los Angeles is already Saturday in New York
    const realNow = Date.now, t0 = Date.parse('2026-12-12T04:30:00Z'); Date.now = () => t0;
    try {
      const D = L0(['pickDay', 'pickSrc', 'pickSlate', 'multiWhen', 'view'], {
        'slate:nba:2026-12-11': { at: t0, games: [{ id: 1, start: Date.parse('2026-12-11T23:00:00Z') }, { id: 2, start: Date.parse('2026-12-12T03:00:00Z') }] }, // 3 PM and 7 PM in LA
        'slate:nba:2026-12-12': { at: t0, games: [{ id: 3, start: Date.parse('2026-12-12T06:00:00Z') }, { id: 4, start: Date.parse('2026-12-12T22:00:00Z') }] }, // 10 PM Fri and 2 PM Sat in LA
      });
      if (D.err) check('§6 the picker\'s day loads', false, D.err);
      else {
        check('§6 "Today" is your own Friday — not New York\'s Saturday', D.pickDay(0) === '2026-12-11' && D.pickDay(1) === '2026-12-12', [D.pickDay(0), D.pickDay(1)]);
        check('§6 …which overlaps Real\'s Eastern Friday and Saturday lists', JSON.stringify(D.pickSrc(0)) === '["2026-12-11","2026-12-12"]', D.pickSrc(0));
        const sl = D.pickSlate('nba', 0);
        check('§6 …merged: your Friday\'s games, the 10 PM one from Real\'s Saturday list included, Saturday afternoon\'s not', sl.st === 'ok' && sl.games.map(x => x.id).join() === '1,2,3', sl);
        check('§6 a list game tonight at 10 PM shows its time only (your day), not "Sat 10:00 PM"', !/Sat|Fri/.test(D.multiWhen(Date.parse('2026-12-12T06:00:00Z'))) && /Sat/.test(D.multiWhen(Date.parse('2026-12-12T22:00:00Z'))), [D.multiWhen(Date.parse('2026-12-12T06:00:00Z')), D.multiWhen(Date.parse('2026-12-12T22:00:00Z'))]);
      }
      // on Eastern time, Real's one list is the day as it is — a late game Real files under the day before (1:30 AM) included
      process.env.TZ = 'America/New_York'; const t1 = Date.parse('2026-12-11T15:00:00Z'); Date.now = () => t1;
      const E = L0(['pickSlate', 'pickSrc'], { 'slate:nba:2026-12-11': { at: t1, games: [{ id: 5, start: Date.parse('2026-12-12T00:00:00Z') }, { id: 6, start: Date.parse('2026-12-12T06:30:00Z') }] } });
      const se = E.err ? null : E.pickSlate('nba', 0);
      check('§6 a browser on Eastern time reads one list and keeps it whole (Real\'s late game at 1:30 AM included)', !!se && E.pickSrc(0).length === 1 && se.games.map(x => x.id).join() === '5,6', se || E.err);
    } finally { Date.now = realNow; process.env.TZ = 'America/Los_Angeles'; }
  }

  // ── §7 a failed reading made again, once, a minute later ──────────────────────────────────────────────────────────────────────
  {
    const R = L0(['retryOk', 'RETRY_MS', 'multiMay', 'cur'], { settings: { minConf: 60 }, bgRead: { 'nba:5': { st: 'failed', why: 'claude', n: 1, at: Date.now() - 61000, by: 'x' }, 'nba:6': { st: 'failed', why: 'claude', n: 2, at: Date.now() - 61000, by: 'x' }, 'nba:8': { st: 'failed', why: 'claude', n: 1, at: Date.now() - 20000, by: 'x' } } });
    if (R.err) check('§7 the retry exists', false, R.err);
    else {
      R.cur.key = 'x:1';
      check('§7 a list game Claude failed once is read again a minute later — not before, and not a third time', R.multiMay('nba', 5) === true && R.multiMay('nba', 8) === false && R.multiMay('nba', 6) === false);
      check('§7 the panel\'s reading: once, a minute later — never for Real\'s sign-in, a refused key, no credit, the budget, or a retry', R.RETRY_MS === 60000 && R.retryOk('Claude API error 529', {}) && R.retryOk('Claude did not return a prediction', {}) && !R.retryOk('Claude API error 529', { retried: true })
        && !R.retryOk('no-headers', {}) && !R.retryOk('invalid x-api-key', {}) && !R.retryOk('Your credit balance is too low', {}) && !R.retryOk("past today's budget", {}) && !R.retryOk('cancelled', {}));
      check('§7 …the error says when, and run() is called again with retried', /[Tt]rying again by itself at \$\{/.test(SRC) /* (1.86.1: a sentence of its own) */ && /run\(force, \{ \.\.\.opts, retried: true \}\)/.test(SRC));
      check('§7 a list game Claude failed once holds the list no longer than its own minute (no reader-wide pause)', /why === 'claude' && !\(\+\(was && was\.n\) > 0\)/.test(SRC));
    }
  }

  // ── §8 what Claude already sent is kept ─────────────────────────────────────────────────────────────────────────────────────
  {
    const reading = { summary: 's', winner: { team: 'Cavaliers', win_probability: 64 }, projected_points: { away: 104, home: 112 }, period_points: [], team_stats: [], market_reads: [], player_projections: [], key_factors: ['k'], risks: ['r'] };
    const st = { settings: { minConf: 60, apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5' } };
    let mode = 'fail', steps = [];
    const C = L0(['askClaude', 'r1Kept', 'R1_KEY'], st, { claude: body => { const isRead = /^You are a sharp/.test(body.system); steps.push(isRead ? 'read' : 'picks'); if (isRead) return reading; if (mode === 'fail') return { __status: 400, __message: 'bad request' }; if (mode === 'hold') return { __hold: true }; return { team_picks: [], player_props: [] }; } });
    if (C.err) check('§8 the kept step exists', false, C.err);
    else {
      const ask = (signal = null) => C.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], signal, { r1key: 'nba:7|pre', where: () => 'nba x' });
      // the picks step stopped (Stop / Cancel) after the reading came back
      mode = 'hold'; const ctl = new AbortController(), p = ask(ctl.signal).catch(e => e); await sleep(30); ctl.abort(); await p;
      check('§8 stopped after Claude\'s reading came back: the reading is kept', steps.join() === 'read,picks' && !!C.r1Kept('nba:7|pre', false), steps);
      steps = []; mode = 'ok'; const r2 = await ask();
      check('§8 …Read the rest asks Claude only for the picks', steps.join() === 'picks' && r2 && r2.pred && r2.pred.winner && r2.pred.winner.team === 'Cavaliers', steps);
      check('§8 …and it is let go once the reading is saved (run()\'s and the background\'s save — review 3)', /meRun\.saved = true;\n\s*if \(kind === 'pre' && !\(out\.pred && out\.pred\.picksError\)\) r1Drop/.test(SRC));
      const r1n = () => Object.keys(st).filter(k => /^r1:/.test(k)).length; // (1.68.0 (d) review: each kept first step its own key, r1:{key})
      st[C.R1_KEY] = {}; const r1n0 = r1n(); steps = []; mode = 'ok'; await C.askClaude('BRIEFING', 'LINES', 'LOGS', 'BOS 50-48 2nd', 'nba', () => {}, [], null, [], null, { r1key: null, where: () => 'x' });
      check('§8 never for an in-game reading (no key passed: nothing kept)', !Object.keys(st[C.R1_KEY] || {}).length && r1n() <= r1n0);
      check('§8 a standard reading never stands in for a deep one; another model none', (() => { st[C.R1_KEY] = { k: { at: Date.now(), j: JSON.stringify(reading), deep: false, m: 'claude-sonnet-5-5' } }; const a = !C.r1Kept('k', true) && !!C.r1Kept('k', false); st[C.R1_KEY].k.m = 'claude-opus-5-5'; return a && !C.r1Kept('k', false); })());
      check('§8 readingSteps hands it the game\'s key for a pre-game reading only', /r1key: kind === 'pre' && !liveNow && myKey && !opts\.news \? `\$\{myKey\}\|pre` : null/.test(SRC));
    }
  }

  // ── §9 the phone's tap targets, §10 Real's line in "I took" ─────────────────────────────────────────────────────────────────
  check('§9 the phone layout makes ‹ ›, Copy legs, Alt lines (every list link) and the list\'s chips finger-size (44 px)', /\.wrap\.ph \.gnv, \.wrap\.ph \.lnk\[data-act\^=multi\], \.wrap\.ph \[data-act=multiKind\] \{ min-width: 44px; min-height: 44px;/.test(SRC) && /data-act="multiCopy"/.test(SRC) && /class="lnk" data-act="multiAlt"/.test(SRC) && /class="gnv" data-act="glPrev"/.test(SRC));
  {
    const D = L0(['dropTakeHtml', 'dropTake', 'cur', 'mbLoad'], { settings: { minConf: 60 } });
    if (D.err) check('§10 loads', false, D.err);
    else {
      const t = { market: 'Total Points', pick: 'Under 230.5', confidence: 80, team: 'game', counts: 'score' }, rec = { at: 5, sport: 'nba', label: 'A @ B', names: { a: ['A'], h: ['B'] }, pred: { team_picks: [t], player_props: [] } };
      const h = D.dropTakeHtml(t, rec, 'total|under', { over: false, L: 236.5, c: 86 }, null, { L: 233.5, at: Date.now() });
      check('§10 the waiting total offers "I took Real\'s Under 233.5" beside the panel\'s own line (the user\'s "Yes")', /I took Real&#39;s Under 233\.5|I took Real's Under 233\.5/.test(h) && /data-src="real"/.test(h) && /I took Under 236\.5/.test(h), strip(h));
      const h2 = D.dropTakeHtml(t, rec, 'total|under', { over: false, L: 236.5, c: 86, pd: { 233.5: 'lost' } }, null, { L: 233.5, at: Date.now() }), h3 = D.dropTakeHtml(t, rec, 'total|under', { over: false, L: 236.5, c: 86 }, null, { failed: true });
      check('§10 …never a line the score has settled, nor a read that failed', !/Real/.test(strip(h2)) && !/Real/.test(strip(h3)), [strip(h2), strip(h3)]);
      check('§10 a tap keeps it as your mark, the line and side only — marked as Real\'s, no price', /x: `\$\{String\(shownText\(row, false, names\)\)\.slice\(0, 130\)\}\$\{src === 'real' \? " \(Real's line\)" : ''\}`/.test(SRC) && /\.\.\.\(src === 'real' \? \{ rl: 1 \} : \{\}\)/.test(SRC));
    }
  }
  // ── the review's findings ────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const reading = { summary: 's', winner: { team: 'Cavaliers', win_probability: 64 }, projected_points: { away: 104, home: 112 }, period_points: [], team_stats: [], market_reads: [], player_projections: [], key_factors: ['k'], risks: ['r'] };
    const st = { settings: { minConf: 60, apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5' } };
    let steps = [], mode = 'hold';
    const C = L0(['askClaude', 'r1Kept'], st, { claude: body => { const isRead = /^You are a sharp/.test(body.system); steps.push(isRead ? 'read' : 'picks'); if (isRead) return reading; if (mode === 'hold') return { __hold: true }; if (mode === 'bad') return { __raw: { stop_reason: 'refusal', content: [], usage: { input_tokens: 1, output_tokens: 1 } } }; return { team_picks: [], player_props: [] }; } });
    if (C.err) check('review: loads', false, C.err);
    else {
      const ask = (news, signal = null) => C.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], signal, { r1key: 'nba:8|pre', r1news: news, where: () => 'x' });
      const ctl = new AbortController(), p0 = ask('n1', ctl.signal).catch(e => e); await sleep(30); ctl.abort(); await p0;
      steps = []; mode = 'ok'; await ask('n2');
      check('review 1: late news since the kept reading (a player now listed out) — Claude reads the game again in full, never the reading from before it', steps.join() === 'read,picks', steps);
      check('review 1: …and a reading made for late news ("Read again", the automatic one) never takes a kept one', /r1key: kind === 'pre' && !liveNow && myKey && !opts\.news \?/.test(SRC) && /r1news: kind === 'pre' && !liveNow \? r1News\(data, target\.sport\)/.test(SRC));
      st.r1keep = {}; steps = []; mode = 'bad'; const r = await ask('n3');
      check('review 3: the picks step failing leaves the reading kept — Refresh asks only for the picks (it was let go, and paid again)', !!(r && r.pred && r.pred.picksError) && !!C.r1Kept('nba:8|pre', false, Date.now(), 'n3'), steps);
      check('review 3: …let go only once a reading without a picks failure is saved (the panel\'s and the background\'s)', /if \(kind === 'pre' && !\(out\.pred && out\.pred\.picksError\)\) r1Drop\(`\$\{myKey\}\|pre`\)/.test(SRC) && /if \(!\(out && out\.pred && out\.pred\.picksError\)\) r1Drop\(`\$\{key\}\|pre`\)/.test(SRC));
      check('review 7: a kept reading\'s check step is weighed against the budget at its reading\'s size, not at nothing', /!room\(r1\.kept \? \(\+plan\.usd \|\| 0\) : r1\.cost\)/.test(SRC));
    }
  }
  {
    const now = Date.now();
    const R = L0(['retryOk', 'multiMay', 'cur', 'claudeFailedElse'], { settings: { minConf: 60 }, bgRead: { 'nba:5': { st: 'failed', why: 'claude', n: 1, perm: 1, at: now - 61000, by: 'x' }, 'nba:6': { st: 'failed', why: 'claude', n: 1, at: now - 120000, by: 'x' } } });
    if (R.err) check('review: loads', false, R.err);
    else {
      R.cur.key = 'x:1';
      check('review 4: a refusal, or a request Claude can\'t take (a 4xx), is never asked again a minute later; an overload or a 429 is', !R.retryOk('Claude declined to read this game.', {}, { refusal: true }) && !R.retryOk('prompt is too long', {}, { status: 400 }) && R.retryOk('rate limited', {}, { status: 429 }) && R.retryOk('overloaded', {}, { status: 529 }));
      check('review 2: a list game whose failure can\'t pass in a minute (perm) is not read again a minute later', R.multiMay('nba', 5) === false && R.multiMay('nba', 6) === true);
      check('review 2: another game failed with Claude in the last 10 minutes — Claude itself is failing: the reader pauses as before', R.claudeFailedElse('nba:7') === true && R.claudeFailedElse('nba:5') === true && /!perm && !claudeFailedElse\(key\)/.test(SRC));
    }
  }
  {
    const now = Date.now();
    const R = L0(['claudeFailedElse'], { settings: { minConf: 60 }, bgRead: { 'nba:5': { st: 'failed', why: 'claude', n: 1, perm: 1, refusal: 1, at: now - 61000, by: 'x' } } });
    check('second review 3: Claude declining one list game is not "Claude is failing" — the reader goes on to the next game', !R.err && R.claudeFailedElse('nba:7') === false && /if \(st === 'failed' && !refused && !\(src === 'pick'/.test(SRC) && /refusal: st === 'failed' && refused \? 1 : 0/.test(SRC), R.err);
  }
  {
    const st0 = { settings: { minConf: 60 }, bgPri: { 'nhl:9': 'keep', '@nhl:9': Date.now() }, multi: { v: 1, sets: [{ id: 'm9', made: Date.now(), games: [{ key: 'nba:7', sport: 'nba', id: 7, label: 'A @ B', start: Date.now() - 3600e3 }] }] }, 'pred:nba:7': { at: 1, kind: 'pre', sport: 'nba', live: null, pred: { team_picks: [] } } };
    const W = L0(['bglWanted', 'view', 'cur'], st0);
    if (!W.err) Object.assign(W.view, { open: true, multi: 'm9' });
    const w = W.err ? null : W.bglWanted();
    check('review 5: while a game is marked ⟳ only the marked ones are kept up to date — the list\'s games none', !!w && w.includes('nhl:9') && !w.includes('nba:7'), w || W.err);
    check('review 5: …and the list\'s games in play are read longest-unread first (the first ones no longer take every turn)', /multiLiveKeys\(now, ix\)\.sort\(\(x, y\) => last\(x\) - last\(y\)\)/.test(SRC));
  }
  {
    const realNow = Date.now, t0 = Date.parse('2026-12-12T04:30:00Z'); Date.now = () => t0;
    try {
      const D = L0(['pickSlate'], { 'slate:nba:2026-12-11': { at: t0, games: null }, 'slate:nba:2026-12-12': { at: t0, games: [{ id: 3, start: Date.parse('2026-12-12T06:00:00Z') }] } });
      const sl = D.err ? null : D.pickSlate('nba', 0);
      check('review 10: one of the two day lists failed — the other\'s games still show (it said Real sent none)', !!sl && sl.st === 'ok' && sl.games.map(x => x.id).join() === '3', sl || D.err);
      check('second review 1: …and the panel says some of the day\'s games didn\'t come, with Try again (it stayed silent for 20 minutes)', !!sl && sl.part === true && /sl\.part && sl\.st === 'ok'\) list = `<div class="dim msg">Some of the day's games didn't come from Real\. <button class="lnk" data-act="pickAgain">Try again<\/button><\/div>` \+ list/.test(SRC), sl);
      const E = L0(['pickSlate'], { 'slate:nba:2026-12-11': { at: t0, games: [{ id: 8 }] }, 'slate:nba:2026-12-12': { at: t0, games: [{ id: 4 }, { id: 3, start: Date.parse('2026-12-12T06:00:00Z') }] } });
      const se = E.err ? null : E.pickSlate('nba', 0);
      check('second review 2: a game with no start time comes only from the list of your own date (tomorrow\'s showed as today\'s)', !!se && se.part === false && se.games.map(x => x.id).sort().join() === '3,8', se || E.err);
    } finally { Date.now = realNow; }
  }
  check('review 6: the list\'s late-news check reads Real only with the panel open, as the late-news check', /setNow\('lateNews'\) === false \|\| settings\.open === false \|\| !canRead\(\) \|\| fgBusy\(\) \|\| cur\.phase === 'busy' \|\| \(BGQ\.run && BGQ\.run\.collecting\)/.test(SRC));
  { // (1.63.6: was a text match of the line; multiComboLive now walks the combo by parts — the same rule, checked by what it gives)
    const C = L0(['multiComboLive']), g8 = [{ key: 'nba:1', sport: 'nba', rec: { sport: 'nba', pred: {}, settled: { picks: [{ ref: 'T1', done: 'push' }] } } }, { key: 'nba:2', sport: 'nba', rec: { sport: 'nba', pred: {}, settled: { picks: [{ ref: 'T2', done: 'void' }] } } }, { key: 'nba:3', sport: 'nba', rec: { sport: 'nba', pred: {} } }];
    const r8 = C.err ? C.err : (() => { try { return C.multiComboLive({ size: 3, c: 40, legs: [{ gi: 0, ref: 'T1', c: 70, t: {} }, { gi: 1, ref: 'T2', c: 80, t: {} }, { gi: 2, ref: 'T3', c: 75, t: {} }] }, g8); } catch (e) { return String(e); } })();
    check('review 8: a leg pushed or void counts as in for the combo\'s chance now (it was multiplied in at its chance as read)', !!r8 && r8.pct === 75, r8);
  }
  console.log(`${n} checks, ${bad} wrong`);
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log('WRONG crashed', e && e.stack); process.exit(1); });
