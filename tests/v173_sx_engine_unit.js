// 1.73.0 (E) — the stat explorer's engine, its 1.72.0 critique (120 findings; the owner, Dec 23 2026: "Fix all 120"): the numbers and the reads.
// Every check here fails on 1.72.0 (RP_FILE=<that copy>) unless its name says "guard". Every number is set against this test's own count of the same
// made-up rows (Real's shapes, nothing captured): tools/preview/fixtures.js' deep seasons, and small games written out here.
//  1. #1 sxOpps — every opponent;  2. #2 / #4 a player's periods over a whole season from one read, and what falls back to the feeds;
//  3. #3 / #7 / #77 / #78 how deep, the noughts, the meetings, the 100-game team box;  4. #8 / #9 / #75 football's yards and tries, soccer's goals;
//  5. #10 / #11 / #13 / #14 / #76 / #81 which games count;  6. #12 / #80 overtime and the 90 minutes, as the tracker settles them;
//  7. #65 / #66 / #79 / #82 a feed that is none, an old answer kept, the memory, an empty box;  8. the preview's fixtures add up.
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path'), FX = require('../tools/preview/fixtures.js');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const RJ = (status, body = {}) => ({ status, ok: status >= 200 && status < 300, headers: { get: k => (k === 'content-type' ? 'application/json' : null) }, json: async () => JSON.parse(JSON.stringify(body)) });
Object.defineProperty(globalThis, 'performance', { configurable: true, writable: true, value: { now: () => Number(process.hrtime.bigint() / 1000n) / 1000, timeOrigin: Date.now(), getEntriesByType: t => (t === 'navigation' ? [{ type: 'navigation' }] : []) } });
const wait = ms => new Promise(r => setTimeout(r, ms)), J = x => JSON.stringify(x);
const ST = (f, ms, ...a) => { const t = setTimeout(f, Math.min(+ms || 0, +ms >= 3000 ? +ms : +ms / 12), ...a); if (+ms >= 3000 && t && t.unref) t.unref(); return t; }; // (the pool's gaps, a twelfth: no test here is about them)
const has = n => new RegExp(`(?:function\\*?|const|let) ${n}\\b`).test(SRC); // (a copy of the script without a name: its checks are wrong, never a crash)
const T = async (name, f) => { let ok = false, d; try { [ok, d] = await f(); } catch (e) { d = String(e && e.stack || e).slice(0, 300); } check(name, !!ok, d); };
const SV = o => (Array.isArray(o) ? o : Object.entries(o)).map(([label, value]) => ({ label, value }));
const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;

/* ---- the made-up seasons: tools/preview/fixtures.js' deep games, one a sport */
const T0 = Date.parse('2026-12-20T00:00:00Z'), DEEP = Object.fromEntries([['nba', 880501], ['nhl', 880601], ['nfl', 880701], ['soccer', 880801]].map(([sp, id]) => [sp, FX.makeGame({ sport: sp, id, away: FX.TEAMS[sp][0], home: FX.TEAMS[sp][1], T0, deep: true })])), GAMES = Object.values(DEEP);
const memo = new Map(), fx = p => { if (!memo.has(p)) memo.set(p, FX.answer(GAMES, p, {})); return memo.get(p); };
const who = (sp, pos, n = 0) => { const g = DEEP[sp], p = g.players.filter(x => x.teamId === g.a.id && x.position === pos)[n]; return { k: 'p', sp, id: String(p.id), n: `${p.firstName} ${p.lastName}`, pos: p.position }; };
const team = (sp, side = 'a') => ({ k: 't', sp, id: String(DEEP[sp][side].id), n: DEEP[sp][side].name, key: DEEP[sp][side].key });
const logOf = (sel, s = 2026) => fx(`/players/${sel.id}/sport/${sel.sp}/seasonfeed?season=${s}&limit=200`).playerBoxScores.filter(r => !r.didNotPlay);
const cell = (r, l) => { const v = (r.statValues.find(x => x.label === l) || {}).value; return v == null ? null : +String(v).split('/')[0]; };
/** this test's own count of a player's plays in one game: over the periods, the seconds left from lo to hi */
const count = (sel, gid, k, pers, lo = -1, hi = 1e9) => {
  const L = fx(`/games/${gid}/sport/${sel.sp}/feed?version=2&view=all`).plays.filter(p => pers.includes(p.period) && (x => x >= lo && x <= hi)(sel.sp === 'soccer' ? p.timeRemainingMinutes : p.timeRemainingMinutes * 60 + p.timeRemainingSeconds)), me = L.filter(p => String(p.primaryPlayerId) === sel.id);
  const sum = f => me.reduce((n, p) => n + f(p), 0);
  if (k === 'pts') return sum(p => (p.type === 'FreeThrows' ? +p.metadata.fts.split('/')[0] : /three/.test(p.label) ? 3 : 2));
  if (k === '3pm') return sum(p => (/three/.test(p.label) ? 1 : 0));
  if (k === 'fgm') return sum(p => (p.type === 'FreeThrows' ? 0 : 1));
  if (k === 'sog') return sum(p => (/^(Goal|ShotOnGoal)$/.test(p.type) ? 1 : 0));
  if (k === 'sh') return sum(p => (/^(Goal|ShotOnGoal|ShotOffTarget)$/.test(p.type) ? 1 : 0));
  if (k === 'reyds') return sum(p => (p.type === 'PassCompleted' || p.subType === 'PassCompleted' ? p.distance : 0));
  if (k === 'rec') return sum(p => (p.type === 'PassCompleted' || p.subType === 'PassCompleted' ? 1 : 0));
  if (k === 'ruyds') return sum(p => (p.type === 'Rush' || p.subType === 'Rush' ? p.distance : 0));
  if (k === 'ast') return L.filter(p => p.type !== 'FreeThrows' && String(p.secondaryPlayerId) === sel.id).length;
};

(async () => {
  const calls = []; let tamper = null; // (tamper(path, body) → another answer: { st, body } | undefined)
  const ANS = new Map(), NAMES = ['sxEnt', 'sxSeries', 'sxPace', 'sxCalc', 'sxStatBy', 'sxValPart', 'sxFeedParse', 'sxPlaysOf', 'sxBoxParse', 'sxPartSc', 'sxSchedParse', 'sxLogParse', 'sxUfcParse', 'sxStretchParse', 'sxCells', 'sxMap', 'sxSv', 'sxPut', 'sxPeek', 'sxState', 'sxFailing', 'sxMem', 'sxErr', 'sxFly', 'sxSerMemo', 'sxAbort', 'sxQuick',
    'view', 'cur', 'wrappedFetch', 'canRead', 'trackPick', 'partOtCounts', 'gameWindow', '~fixMem', '~sxOpps', '~sxHand', '~sxOtIn', '~sxHeld', '~sxOwnOff'];
  const mk = async () => { const S = load(NAMES, {}, { file: process.env.RP_FILE || undefined, win: { Response: class { json() { return Promise.resolve({}); } }, location: { reload() {} }, addEventListener() {} }, doc: { hidden: false, readyState: 'interactive', addEventListener() {} }, setTimeout: ST,
      fetch: async url => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); const p = url.replace('https://web.realapp.com', ''); calls.push(p); await wait(1); const b = ANS.has(p) ? ANS.get(p) : fx(p), t = tamper && tamper(p, b); if (t) return RJ(t.st || 200, t.body); return ANS.has(p) || Object.keys(b).length ? RJ(200, b) : RJ(404, {}); } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } }); S.view.open = true; S.view.sx = { q: {} }; return S; };
  let S = await mk();
  const fresh = () => { S.sxAbort(); S.sxMem.clear(); S.sxErr.clear(); S.sxFly.clear(); S.sxSerMemo.clear(); if (has('fixMem')) S.fixMem.clear(); if (has('sxHand')) S.sxHand.clear(); /* (the merge: a side's results handed between the page and the model's look, two minutes) */ calls.length = 0; tamper = null; };
  /** the page's own way: drawn again as answers land, until nothing is being read */
  const run = async (sel, q, ms = 6000) => { S.view.sx = { sel, q }; const t0 = realNow(); let r; for (;;) { r = S.sxSeries(sel, q); if ((r.st !== 'load' && !r.busy && !r.meetBusy && !/Reading|so far/.test(r.note || '')) || realNow() - t0 > ms) return r; await wait(8); } };
  /** (The merge with the finder's part: a player's coming opponent is known from his side's schedule now, so the meetings with it — the newest 4 — are read beside the newest
   *  games.) How many of them lie past the newest k and cost a read (stat: only games he had one in). */
  const meets = (sel, L, k, stat) => { let o = null; try { o = (S.sxOpps(sel, {}) || []).find(x => x.next); } catch { o = null; } return o ? L.map((x, i) => [x, i]).filter(([x]) => String(x.opponentTeamId) === String(o.tid)).slice(0, 4).filter(([x, i]) => i >= k && (!stat || cell(x, stat))).length : 0; };
  const feeds = () => calls.filter(p => /\/feed\?/.test(p) && /^\/games/.test(p)).length, owns = () => calls.filter(p => /plays\/recent/.test(p)).length, V = r => r.games.map(g => g.v);

  /* ======== 1. sxOpps (#1) */
  const opps = (sel, q) => (has('sxOpps') ? S.sxOpps(sel, q) : null);
  { const sel = team('nba'), sched = s => fx(`/teams/${sel.id}/sport/nba/schedule?season=${s}`).schedule.sections.flatMap(x => x.items.flatMap(i => (i.type === 'series' ? i.items : [i]))).filter(i => i.outcome), mine = L => { const m = {}; for (const i of L) m[i.opponent.id] = (m[i.opponent.id] || 0) + 1; return m; };
    await run(sel, { stat: 'pts', lens: 'for', part: 'full', sea: 'both' }); calls.length = 0;
    const a = opps(sel, { sea: 'cur' }), b = opps(sel, { sea: 'both' }), c1 = mine(sched(2026)), c0 = mine(sched(2025));
    await T('1a #1 every opponent of this season with its games, the coming one first, then by key A–Z — against this test\'s own count of the schedule', () => [!!a && a.length === Object.keys(c1).length && a.every(o => o.n === c1[o.tid] && o.nl === 0 && o.key && o.name) && a[0].next === true && a[0].tid === String(DEEP.nba.h.id) && a.slice(1).every(o => !o.next) && J(a.slice(1).map(o => o.key)) === J(a.slice(1).map(o => o.key).sort()), a && a.map(o => [o.key, o.n, o.next])]);
    await T('1b …both seasons: the games of both, `nl` how many of them were last season\'s (the playoffs\' too)', () => [!!b && b.reduce((n, o) => n + o.n, 0) === sched(2026).length + sched(2025).length && b.every(o => o.nl === (c0[o.tid] || 0) && o.n === (c1[o.tid] || 0) + (c0[o.tid] || 0)) && b.some(o => o.nl >= 4), b && b.map(o => [o.key, o.n, o.nl])]);
    await T('1c …whatever filter is on, and it reads nothing', () => [!!a && J(opps(sel, { sea: 'cur', opp: a[2].tid, venue: 'home' })) === J(a) && !calls.length, calls]);
    await T('1d guard: …a filter by one of them (q.opp a team\'s id): its games alone', async () => { const id = Object.keys(c1).find(k => c1[k] === 3), r = await run(sel, { stat: 'pts', lens: 'for', part: 'full', opp: id }); return [r.games.length === 3 && r.games.every(g => g.oppTid === id), [r.games.length, id]]; });
    await T('1e …a coming opponent not met yet is listed, with no games', () => { const x = opps(sel, { sea: 'cur', from: { opp: '9106' } }); return [!!x && x[0].tid === '9106' && x[0].next && x[0].n === (c1[9106] || 0) && !!x[0].key, x && x[0]]; }); }

  /* ======== 2. a player's periods from the read of his season's own plays (#2, #4) */
  const LAST = [['nba', who('nba', 'F'), 'pts', 'q1', [1]], ['nba', who('nba', 'G'), '3pm', 'h2', [3, 4]], ['nhl', who('nhl', 'C'), 'sog', 'p1', [1]], ['nfl', who('nfl', 'WR'), 'reyds', 'h1', [1, 2]], ['soccer', who('soccer', 'F'), 'sh', 'h1', [1]]];
  for (const [sp, sel, stat, part, pers] of LAST) await T(`2a #2 ${sp} ${stat} ${part}: every game of the season by the read of his own plays — no play feed of a game read —, each number this test's own count of the whole feed`, async () => {
    fresh(); const L = logOf(sel), want = L.map(r => count(sel, r.gameId, stat, pers)), r = await run(sel, { stat, part });
    return [J(V(r)) === J(want) && r.want === L.length && r.have === L.length && r.total === L.length && r.cap === 0 && r.more === 0 && r.one === true && owns() === 1 && feeds() === 0 && !r.games.some(g => g.ax), { v: V(r), want, own: owns(), feeds: feeds(), n: [r.have, r.want, r.total, r.more, r.one] }];
  });
  await T('2b …the stretches of the period by the clock from the same read, nothing more asked: the first, the last and the last 2 minutes are the whole feed\'s own', async () => {
    fresh(); const sel = who('nba', 'F'), L = logOf(sel), bad = []; for (const [cw, lo, hi] of [['f', 360, 720], ['l', 0, 359], ['c', 0, 119]]) { const r = await run(sel, { stat: 'pts', part: 'q1', cw }), w = L.map(x => count(sel, x.gameId, 'pts', [1], lo, hi)); if (J(V(r)) !== J(w)) bad.push([cw, V(r), w]); }
    const h = who('nhl', 'C'), r2 = await run(h, { stat: 'sog', part: 'p3', cw: 'l' }), w2 = logOf(h).map(x => count(h, x.gameId, 'sog', [3], 0, 599)); if (J(V(r2)) !== J(w2)) bad.push(['nhl', V(r2), w2]);
    return [!bad.length && owns() === 2 && !feeds(), { bad: bad.slice(0, 1), own: owns(), feeds: feeds() }];
  });
  await T('2c #4 both seasons: last season\'s periods too, one more read — asked from the day after its last game back — and the playoffs\' games among them', async () => {
    fresh(); const sel = who('nba', 'F'), L = [...logOf(sel), ...logOf(sel, 2025)], r = await run(sel, { stat: 'pts', part: 'q1', sea: 'both' }), want = L.map(x => count(sel, x.gameId, 'pts', [1])), p = calls.filter(x => /plays\/recent/.test(x) && /season=2025/.test(x));
    return [J(V(r)) === J(want) && r.want === L.length && !r.cap && r.one === true && owns() === 2 && !feeds() && p.length === 1 && /&beforeDay=\d{4}-\d\d-\d\d$/.test(p[0]) && r.games.filter(g => g.post).length === logOf(sel, 2025).filter(x => x.seasonType === 'postseason').length, { n: [r.have, r.want, L.length], p, post: r.games.filter(g => g.post).length }];
  });
  await T('2d a game whose own plays don\'t come to his box number: among the newest 10 by its own feed (one read); further back no number, counted in the note, `more` says how many reads would have them, and "all" reads them', async () => {
    fresh(); const sel = who('nba', 'F'), L = logOf(sel), want = L.map(x => count(sel, x.gameId, 'pts', [1])), cut = new Set([L[2].gameId, L[15].gameId]), off = new Set(cut); tamper = (p, b) => (/plays\/recent/.test(p) ? { body: { plays: b.plays.filter(x => !(off.has(x.gameId) && off.delete(x.gameId))) } } : undefined);
    const r = await run(sel, { stat: 'pts', part: 'q1' }), f1 = feeds(), w = want.map((v, i) => (i === 15 ? null : v)), r2 = await run(sel, { stat: 'pts', part: 'q1', pn: 'all' });
    return [J(V(r)) === J(w) && f1 === 1 && r.more === 1 && /1 didn't add up/.test(r.note) && J(V(r2)) === J(want) && feeds() === 2 && r2.more === 0, { v: V(r), f: [f1, feeds()], more: [r.more, r2.more], note: r.note }];
  });
  await T('2e …and where fewer than four in five of the games he had any come to the box, the read is not trusted: the feeds, as 1.72.0 (the noughts alone would pull the average down)', async () => {
    fresh(); const sel = who('nba', 'F'), L = logOf(sel), off = new Set(L.filter((_, i) => i % 3 === 0).map(x => x.gameId)); tamper = (p, b) => (/plays\/recent/.test(p) ? { body: { plays: b.plays.filter(x => !(off.has(x.gameId) && off.delete(x.gameId))) } } : undefined);
    const r = await run(sel, { stat: 'pts', part: 'q1' }); return [r.want === 10 && r.cap === 10 && r.total === L.length && r.more === L.length - 10 - meets(sel, L, 10) && feeds() === 10 + meets(sel, L, 10) && owns() === 1 && J(V(r).slice(0, 10)) === J(L.slice(0, 10).map(x => count(sel, x.gameId, 'pts', [1]))), { n: [r.want, r.cap, r.more], feeds: feeds() }];
  });
  await T('2f that read refused (403) or failed: each game\'s feed, as 1.72.0 — the page never says Real didn\'t answer for it, it isn\'t asked again (three minutes on, another stat), and Real stays readable', async () => {
    const sel = who('nba', 'F'), out = [], keep = S;
    for (const st of [500, 403]) { S = await mk(); fresh(); tamper = p => (/plays\/recent/.test(p) ? { st, body: {} } : undefined); const r = await run(sel, { stat: 'pts', part: 'q1' }), f = S.sxFailing(r.use), n = owns(), r2 = await run(sel, { stat: '3pm', part: 'q1' }); skew += 3 * 60e3; const r3 = await run(sel, { stat: 'fgm', part: 'q1' }); out.push([st, r.st, r.have, r.want, r.more, f, n, owns(), S.canRead(), Math.min(r2.have, r3.have), meets(sel, logOf(sel), 10)]); }
    S.sxAbort(); S = keep; return [out.every(x => x[1] === 'ok' && x[2] === 10 && x[3] === 10 && x[4] === logOf(sel).length - 10 - x[10] && x[5] === false && x[6] === 1 && x[7] === 1 && x[8] === true && x[9] === 10), out];
  });
  await T('2g a runner\'s carries and yards never go by it — Real leaves the runs for a loss out of it —: the feeds, whose losses are counted', async () => {
    fresh(); const sel = who('nfl', 'RB'), L = logOf(sel), r = await run(sel, { stat: 'ruyds', part: 'h1' }), w = L.slice(0, 10).map(x => count(sel, x.gameId, 'ruyds', [1, 2])); return [owns() === 0 && feeds() === 10 + meets(sel, L, 10, 'ruyds') && J(V(r).slice(0, 10)) === J(w), { own: owns(), feeds: feeds(), v: V(r).slice(0, 10), w }];
  });
  await T('2i a filter reads nothing more once that read is in — one opponent\'s only game, the road games —, and never changes which numbers are trusted', async () => {
    fresh(); const sel = who('nba', 'F'), L = logOf(sel), all = await run(sel, { stat: 'pts', part: 'q1' }), n = calls.length, m = {}; for (const x of L) m[x.opponentTeamId] = (m[x.opponentTeamId] || 0) + 1; const one = Object.keys(m).find(k => m[k] === 1 && L.findIndex(x => String(x.opponentTeamId) === k) > 9) || Object.keys(m).find(k => m[k] === 1);
    const a = await run(sel, { stat: 'pts', part: 'q1', opp: one }), b = await run(sel, { stat: 'pts', part: 'q1', venue: 'away' }), w = f => all.games.filter(f).map(g => g.v); return [a.games.length === 1 && J(V(a)) === J(w(g => g.oppTid === one)) && J(V(b)) === J(w(g => !g.home)) && b.want === b.total && calls.length === n && a.one && b.one, { one, a: V(a), b: V(b).length, more: calls.slice(n) }];
  });
  await T('2h an answer cut at its limit: the games newer than its oldest day by it, the rest not guessed', async () => {
    fresh(); const sel = who('nba', 'F'), L = logOf(sel), want = L.map(x => count(sel, x.gameId, 'fgm', [1])), at = L.findIndex((x, i) => i > 10 && count(sel, x.gameId, 'fgm', [1, 2, 3, 4]) > 3);
    tamper = (p, b) => { const m = /plays\/recent\?.*limit=(\d+)/.exec(p); if (!m) return undefined; const k = b.plays.findIndex(x => x.gameId === L[at].gameId) + 2, L2 = b.plays.slice(0, k); while (L2.length < +m[1]) L2.push({ ...b.plays[k - 1], id: 9e9 + L2.length, type: 'Period' }); return { body: { plays: L2 } }; };
    const r = await run(sel, { stat: 'fgm', part: 'q1' }); return [at > 10 && r.want === at && r.cap === at && r.more === L.length - at - meets(sel, L, at) && J(V(r).map((v, i) => (i < at ? v : null))) === J(want.map((v, i) => (i < at ? v : null))) && feeds() === meets(sel, L, at), { at, n: [r.want, r.cap, r.more], v: V(r), feeds: feeds() }];
  });

  /* ======== 3. how deep (#3, #7, #77, #78) */
  await T('3a a stat with no such read (assists): the newest 10 by their feeds; q.pn 20, then "all" — each number the feed\'s own; what is already held is never read again', async () => {
    fresh(); const sel = who('nba', 'F'), L = logOf(sel), n = L.length, w = L.map(x => count(sel, x.gameId, 'ast', [1])), r = await run(sel, { stat: 'ast', part: 'q1' }), f1 = feeds(), mt = meets(sel, L, r.want, 'ast'), r2 = await run(sel, { stat: 'ast', part: 'q1', pn: 20 }), f2 = feeds(), r3 = await run(sel, { stat: 'ast', part: 'q1', pn: 'all' }), f3 = feeds(), r4 = await run(sel, { stat: 'ast', part: 'q1' }), nz = k => L.slice(0, k).filter(x => cell(x, 'ast')).length;
    return [r.want >= 10 && r.total === n && r.more === L.slice(r.want).filter(x => cell(x, 'ast')).length - mt && r2.want >= 20 && f2 === nz(20) + meets(sel, L, 20, 'ast') && r3.want === n && !r3.cap && !r3.more && f3 === nz(n) && J(V(r3)) === J(w) && r4.want === n && feeds() === f3 && !owns(), { n: [r.want, r.more, r2.want, r3.want, r4.want, n], f: [f1, f2, f3, feeds()], v: V(r3), w }];
  });
  await T('3b #78 a game he had none in is 0 in every part with nothing read', async () => {
    fresh(); const sel = who('nba', 'C', 1), L = logOf(sel), z = L.filter(x => cell(x, 'ast') === 0).length, r = await run(sel, { stat: 'ast', part: 'q2', pn: 'all' }); return [z > 2 && feeds() === L.length - z && r.have === L.length && r.games.every((g, i) => cell(L[i], 'ast') !== 0 || g.v === 0), { z, feeds: feeds(), n: L.length }];
  });
  await T('3b2 guard: …but where none of the reads came, his noughts alone are not drawn as a season of nothing: no number, and the page is told the period failed', async () => {
    fresh(); const sel = who('nba', 'C', 1); tamper = p => (/\/feed\?/.test(p) ? { st: 500, body: {} } : undefined); const r = await run(sel, { stat: 'ast', part: 'q2' }); return [r.have === 0 && r.busy === 0 && r.failPart === true && V(r).every(v => v == null) && r.want >= 10, [r.have, r.want, r.busy, r.failPart, V(r)]];
  });
  await T('3c #7 the games against the coming opponent are read along with the newest ones: every one of them (2 here, the 5th and the 14th game back), as rows — and [] where there was none yet, null while one is missing', async () => {
    fresh(); const sel = who('nba', 'F'), L = logOf(sel), nx = String(DEEP.nba.h.id), at = L.map((x, i) => (String(x.opponentTeamId) === nx ? i : -1)).filter(i => i >= 0), r = await run(sel, { stat: 'ast', part: 'q1', from: { opp: nx } }), none = await run(sel, { stat: 'ast', part: 'q1', from: { opp: '99999' } });
    tamper = p => (p.includes(`/games/${L[at[1]].gameId}/`) ? { st: 500, body: {} } : undefined); const bad = await run(sel, { stat: 'reb', part: 'q1', from: { opp: nx } });
    return [at.length === 2 && at[1] >= 10 && Array.isArray(r.meet) && J(r.meet.map(g => [g.gid, g.v])) === J(at.map(i => [String(L[i].gameId), count(sel, L[i].gameId, 'ast', [1])])) && r.meetN === 2 && J(none.meet) === '[]' && bad.meet === null && bad.meetN === 2, { at, meet: r.meet && r.meet.map(g => [g.gid, g.v]), none: none.meet, bad: bad.meet }];
  });
  await T('3d #3 a side\'s parts, box by box: the newest 20 (the meetings among them), "all" the season — each the box\'s own period row', async () => {
    fresh(); const sel = team('nba'), it = fx(`/teams/${sel.id}/sport/nba/schedule?season=2026`).schedule.sections.flatMap(x => x.items).filter(i => i.outcome), own = id => { const b = fx(`/games/${id}/sport/nba/stats`).gameBoxScore, a = b.teamBoxScores[0].teamId === +sel.id; return b.periods[0][a ? 'awayTeamScore' : 'homeTeamScore']; };
    const r = await run(sel, { stat: 'pts', lens: 'for', part: 'q1' }), n1 = calls.filter(p => /\/stats$/.test(p)).length, r2 = await run(sel, { stat: 'pts', lens: 'for', part: 'q1', pn: 'all' });
    return [r.want === 20 && r.cap === 20 && r.total === 22 && r.more === 2 && n1 === 20 && r2.want === 22 && r2.have === 22 && !r2.cap && !r2.more && r2.games.every(g => g.v === own(g.gid)) && r2.games.length === it.length && calls.filter(p => /\/stats$/.test(p)).length === 22, { n: [r.want, r.cap, r.more, n1, r2.want], v: V(r2) }];
  });

  /* ---- small games of its own, in Real's shapes */
  const TM = { 1: ['AAA', 'Aces'], 2: ['BBB', 'Bees'], 3: ['CCC', 'Cats'], 4: ['DDD', 'Dogs'] }, lab = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  const item = (gid, d, opp, us, them, o = {}) => ({ type: 'game', gameId: gid, dateLabel: lab(d), venueLabel: o.at ? '@' : 'vs', opponent: { id: opp, key: TM[opp][0], name: TM[opp][1] }, status: 'final', outcome: o.oc || (us > them ? 'W' : us < them ? 'L' : 'D'), scoreLabel: `${us}-${them}`, qualifierLabel: o.q || null, dateTime: null, ...o.x });
  const sched = (sp, sections, sea = 2026) => { ANS.set(`/teams/1/sport/${sp}/schedule?season=${sea}`, { schedule: { season: sea, summary: { stats: [] }, sections } }); ANS.set(`/teams/1/sport/${sp}/seasonfeed?season=${sea}`, { statsInfo: { season: sea, stats: {} }, games: [{ homeTeamId: 1, homeTeam: { key: 'AAA', name: 'Aces' }, awayTeamId: 9 }] }); };
  const box = (per, o = {}) => ({ gameBoxScore: { periods: per.map((x, i) => ({ label: o.lab ? o.lab[i] : i > 3 ? 'OT' : ['1st', '2nd', '3rd', '4th'][i], sequence: i + 1, awayTeamScore: x[0], homeTeamScore: x[1] })), teamBoxScores: (o.tb || [{ reb: 40, sog: 30, h: 9, ab: 34 }, { reb: 44, sog: 28, h: 7, ab: 31 }]).map((v, i) => ({ teamId: (o.ids || [2, 1])[i], statValues: SV(v) })) }, playerBoxScores: o.pl || [], stats: {} });
  const sel1 = (sp, o = {}) => ({ k: 't', sp, id: '1', n: 'Aces', key: 'AAA', season: 2026, ...o });

  /* ======== 4. the plays (#8, #9, #75) */
  const q15 = (i, o) => ({ id: 500 + i, sequence: i, period: 1, timeRemainingMinutes: 9, timeRemainingSeconds: i, display: { clock: { time: `9:${String(i).padStart(2, '0')}` } }, teamId: 1, additionalInfo: { possessionTeamId: 1, dedupeKey: `g${i}`, noPlay: false, ...o.ai }, ...o, ai: undefined });
  const NF = { plays: [
    q15(1, { type: 'Rush', primaryPlayerId: 11, distance: -2, ai: { totalYardsGained: -4 } }), q15(2, { type: 'Rush', primaryPlayerId: 11, distance: 9, ai: { totalYardsGained: 9 } }),
    q15(3, { type: 'PassCompleted', primaryPlayerId: 12, secondaryPlayerId: 10, distance: 14, ai: { totalYardsGained: 14 } }), q15(4, { type: 'PassIncomplete', primaryPlayerId: 10, distance: 0, ai: { totalYardsGained: 0 } }), q15(5, { type: 'PassIncomplete', primaryPlayerId: 12, secondaryPlayerId: 10, ai: { totalYardsGained: 0 } }),
    q15(6, { type: 'Fumble', subType: 'PassCompleted', teamId: 2, primaryPlayerId: 90, secondaryPlayerId: 91, tertiaryPlayerId: 12, quaternaryPlayerId: 10, distance: 31, label: 'Fumble recovered on 6-yd pass', ai: { totalYardsGained: 6 } }), q15(7, { type: 'Fumble', subType: 'Rush', teamId: 2, primaryPlayerId: 90, tertiaryPlayerId: 11, distance: 5, label: 'Fumble recovered on -3-yd rush', ai: { totalYardsGained: -6 } })] };
  const nfv = async (k, sv, pid, pos) => { const s = S.sxStatBy('nfl', 'p', null, k, pos), sum = await S.sxFeedParse(NF, 'nfl', 'all'); return S.sxValPart(s, 'nfl', { sv: S.sxSv(SV(sv)) }, sum, String(pid), 'q1'); };
  await T('4a #8 a run for a loss is its own distance, once (Real\'s total holds it twice): −2, 9 and a run of −3 that ended in a lost fumble are 3 carries for 4 yards — the box\'s own', async () => { const a = await nfv('ruyds', { car: 3, ruyds: 4, rec: 0, reyds: 0 }, 11, 'RB'), b = await nfv('car', { car: 3, ruyds: 4, rec: 0, reyds: 0 }, 11, 'RB'); return [a.v === 4 && !a.ax && b.v === 3 && !b.ax, [a, b]]; });
  await T('4b #75 a throw at nobody is the passer\'s try alone, and a catch that ended in a lost fumble the receiver\'s catch and the passer\'s completion: 2 of 4 for 20; 2 catches, 3 targets, 20 yards', async () => {
    const at = await nfv('patt', { 'c/att': '2/4', pyds: 20, ptd: 0, int: 0, car: 0, ruyds: 0 }, 10, 'QB'), py = await nfv('pyds', { 'c/att': '2/4', pyds: 20, ptd: 0, int: 0, car: 0, ruyds: 0 }, 10, 'QB'), W = { rec: 2, reyds: 20, retd: 0, tgt: 3, car: 0, ruyds: 0 }, L = []; for (const k of ['rec', 'reyds', 'tgt']) L.push(await nfv(k, W, 12, 'WR'));
    return [at.v === 4 && !at.ax && py.v === 20 && !py.ax && J(L.map(x => [x.v, x.ax])) === J([[2, false], [20, false], [3, false]]), [at, py, L]];
  });
  await T('4c #9 soccer: Real numbers each side\'s plays apart — two goals with one number, one a side, are two', async () => {
    const g = (i, tid, pid, m) => ({ id: 700 + i, sequence: i, type: 'Goal', period: 1, teamId: tid, primaryPlayerId: pid, timeRemainingMinutes: m, label: 'left foot', additionalInfo: { eventId: 131 } }), P = S.sxPlaysOf({ plays: [g(1, 1, 21, 12), g(2, 2, 22, 30)] }, 'soccer'), re = S.sxPlaysOf({ plays: [g(1, 1, 21, 12), { ...g(3, 1, 21, 12) }] }, 'soccer');
    return [P.length === 2 && re.length === 1, [P.length, re.length]];
  });

  /* ======== 5. which games count (#10, #11, #13, #14, #76, #81) */
  sched('nba', [{ id: 'preseason-1', title: 'Preseason', items: [item(301, '2025-10-10', 2, 90, 99)] }, { id: '2025-12-1', title: 'December', items: [item(302, '2025-12-12', 3, 120, 110)] }, { id: 'offseason-303', title: 'Offseason', items: [item(303, '2025-12-16', 4, 124, 113)] }, { id: 'allstar-304', title: 'All-star', items: [item(304, '2026-02-15', 2, 40, 41)] }, { id: '2026-04-1', title: 'April', items: [item(305, '2026-04-10', 2, 101, 100)] },
    { id: 'postseason-306', title: 'Playoffs', items: [{ type: 'series', id: 'series-306', opponent: { id: 3, key: 'CCC', name: 'Cats' }, resultLabel: 'Lost 1-2', items: [item(306, '2026-04-20', 3, 99, 105), item(307, '2026-04-22', 3, 111, 103), item(308, '2026-04-25', 3, 88, 96, { at: 1 })] }] }, { id: 'offseason-309', title: 'Offseason', items: [item(309, '2026-07-10', 4, 83, 90), item(310, '2026-07-12', 4, 87, 80)] }]);
  await T('5a #10 / #11 / #76 the playoffs\' games (inside their series), and the Cup final Real files under "offseason", count; the July Summer League, the All-Star and the preseason don\'t', async () => { fresh(); const r = await run(sel1('nba'), { stat: 'pts', lens: 'for', part: 'full' }); return [J(r.games.map(g => g.gid)) === J(['308', '307', '306', '305', '303', '302']) && J(V(r)) === J([88, 111, 99, 101, 124, 120]), r.games.map(g => [g.gid, g.v])]; });
  const lrow = (gid, d, o = {}) => ({ gameId: gid, playerId: 5, teamId: 1, awayTeamId: 2, homeTeamId: 1, opponentTeamId: 2, awayTeam: { key: 'BBB', name: 'Bees' }, homeTeam: { key: 'AAA', name: 'Aces' }, awayTeamScore: 90, homeTeamScore: 100, gameResultLabel: 'W', season: 2026, seasonType: 'regularseason', gameStatus: 'final', day: d, dateTime: `${d}T23:00:00Z`, statValues: SV({ min: '30:00', pts: gid % 100, reb: 3 }), ...o });
  await T('5b #11 / #14 / #76 a player\'s log the same: the game he is playing (Real\'s row says "inprogress"), a suspended one, July\'s and an All-Star game are no finished game of his season', () => { const L = S.sxLogParse({ statsInfo: { season: 2026 }, playerBoxScores: [lrow(907, '2026-07-20', { gameStatus: 'inprogress' }), lrow(931, '2026-07-10', { seasonType: 'offseason' }), lrow(912, '2026-04-02'), lrow(915, '2026-03-30', { gameStatus: 'suspended' }), lrow(940, '2026-02-15', { seasonType: 'allstar' }), lrow(921, '2025-12-16', { seasonType: 'offseason' })] }, 'nba', '5'); return [J(L.g.map(g => g.gid)) === J(['912', '921']), L.g.map(g => g.gid)]; });
  await T('5c #81 a doubleheader: both dated noon by Real, listed as played — the second is the newer; a suspended game is neither finished nor the next one', () => { const X = S.sxSchedParse({ schedule: { season: 2026, sections: [{ id: '2026-06-1', title: 'June', items: [item(401, '2026-06-20', 2, 3, 2), item(402, '2026-06-21', 2, 5, 1), item(403, '2026-06-21', 2, 0, 4), item(404, '2026-06-22', 3, 1, 1, { x: { status: 'suspended', outcome: null } }), item(405, '2026-06-24', 4, 0, 0, { x: { status: 'scheduled', outcome: null, dateTime: '2026-06-24T17:00:00Z' } })] }] } }, 'mlb', '1'); return [J(X.g.map(g => g.gid)) === J(['403', '402', '401']) && X.next && X.next.gid === '405', [X.g.map(g => g.gid), X.next && X.next.gid]]; });
  await T('5d #13 a fighter\'s record is Real\'s own (9-2), off his newest fight — not a count of the two Real lists —, and how many it lists is said apart', async () => {
    const f = (id, d, us, w, l) => ({ id, status: 'final', isClosed: true, season: 2026, homeTeamId: 51, awayTeamId: 60 + id % 10, homeTeam: { id: 51, key: 'SIL', name: 'Silva' }, awayTeam: { id: 60 + id % 10, key: 'OPP', name: 'Opponent' }, homeTeamScore: us, awayTeamScore: 1 - us, homeWins: w, homeLosses: l, homeTies: 0, awayWins: 3, awayLosses: 3, day: d, dateTime: `${d}T03:00:00Z`, context: 'Main · R3', display: { homeScoreDisplay: us ? 'UD' : 'L' } });
    ANS.set('/teams/51/sport/ufc/seasonfeed', { statsInfo: { season: 'All-time' }, games: [f(8801, '2026-03-01', 0, 9, 1), f(8802, '2026-09-01', 0, 9, 2)] }); fresh(); const sel = { k: 't', sp: 'ufc', id: '51', n: 'Silva' }; await run(sel, { stat: 'win' }); const c = S.sxEnt(sel).card; return [c.rec === '9-2' && c.listed === 2, [c.rec, c.listed]];
  });

  /* ======== 6. overtime and the 90 minutes (#12, #80) */
  sched('nba', [{ id: '2026-03-1', title: 'March', items: [item(501, '2026-03-01', 2, 118, 112, { q: 'OT' }), item(502, '2026-03-03', 2, 100, 90)] }]);
  const OTB = box([[25, 20], [25, 30], [25, 25], [25, 25], [12, 18]]), PB = [{ playerId: 5, teamId: 1, player: { id: 5, firstName: 'Ira', lastName: 'Vale' }, statValues: SV({ min: '40:00', pts: 21, reb: 5, ast: 1, fg: '9/15', '3fg': '3/6', fts: '0/0' }) }]; OTB.playerBoxScores = PB;
  ANS.set('/games/501/sport/nba/stats', OTB); ANS.set('/games/502/sport/nba/stats', box([[20, 25], [20, 25], [25, 25], [25, 25]]));
  await T('6a #12 a side\'s 2nd half and 4th quarter carry the overtime, and the page is told (ot; each such game says how much came there); its 1st half, 3rd quarter and the stretches never do', async () => {
    fresh(); const o = {}; for (const p of ['h2', 'q4', 'h1', 'q3']) { const r = await run(sel1('nba'), { stat: 'pts', lens: 'for', part: p }); o[p] = [V(r), !!r.ot, r.games.map(g => g.ot ?? null)]; } const g = await run(sel1('nba'), { stat: 'tot', lens: 'game', part: 'h2' });
    return [J(o) === J({ h2: [[50, 68], true, [null, 18]], q4: [[25, 43], true, [null, 18]], h1: [[50, 50], false, [null, null]], q3: [[25, 25], false, [null, null]] }) && J(V(g)) === J([100, 130]), [o, V(g)]];
  });
  await T('6b …which is how the panel\'s own tracker settles the same bet: at this final, Over half a point under the explorer\'s number wins and Over half a point above it loses — the 2nd half\'s and the 4th quarter\'s totals, a side\'s and both sides\'', async () => {
    const was = { ...S.cur }, G = { id: 501, sport: 'nba', season: 2026, status: 'final', isClosed: true, dateTime: '2026-03-01T23:00:00Z', awayTeamId: 2, homeTeamId: 1, awayTeam: { key: 'BBB', name: 'Bees' }, homeTeam: { key: 'AAA', name: 'Aces' }, awayTeamScore: 112, homeTeamScore: 118, period: 5, periodName: 'Final/OT' }, rec = { at: Date.parse('2026-03-01T20:00:00Z'), sport: 'nba', gameId: 501, names: { a: ['BBB', 'Bees'], h: ['AAA', 'Aces'] }, pred: { projected_points: { away: 110, home: 112 }, player_projections: [], team_picks: [], player_props: [] } };
    Object.assign(S.cur, { sport: 'nba', gameId: 501, game: G, livePeriods: OTB.gameBoxScore.periods, liveTeamBox: OTB.gameBoxScore.teamBoxScores, liveBox: PB }); const out = [];
    for (const [stat, lens, part, mk1, tm] of [['tot', 'game', 'h2', '2nd Half Total Points', 'game'], ['tot', 'game', 'q4', '4th Quarter Total Points', 'game'], ['pts', 'for', 'h2', 'Aces 2nd Half Total Points', 'AAA'], ['pts', 'for', 'q4', 'Aces 4th Quarter Total Points', 'AAA']]) {
      const n = S.sxSeries(sel1('nba'), { stat, lens, part }).games.find(g => g.gid === '501').v, at = l => { const t = S.trackPick({ market: mk1, pick: `Over ${l}`, team: tm, counts: 'score', confidence: 60 }, false, rec, G, PB); return t && t.done ? (t.won ?? (t.p != null ? t.p > 0.5 : null)) : `open ${t && J(t).slice(0, 120)}`; }; out.push([part, n, at(n - 0.5), at(n + 0.5)]); }
    Object.assign(S.cur, was); for (const k of Object.keys(S.cur)) if (!(k in was)) delete S.cur[k]; return [out.every(x => x[2] === true && x[3] === false) && out[0][1] === 130, out];
  });
  await T('6c …a player\'s 2nd half carries his overtime, his 4th quarter doesn\'t — the tracker\'s own rule of a player\'s part, asked of it for every sport and part', async () => {
    const QP = [{ 1: 3 }, { 1: 3, 2: 3 }, { 1: 3, 2: 3, 3: 3 }, { 1: 3, 2: 3, 3: 6 }, { 1: 3, 2: 3, 3: 6, 4: 3 }, { 1: 3, 2: 3, 3: 6, 4: 3, 5: 3 }, { 1: 3, 2: 3, 3: 6, 4: 3, 5: 6 }]; // (Real's running points by period on each play)
    const pl = (i, per, o = {}) => ({ id: 900 + i, sequence: i, period: per, type: 'FieldGoalMade', label: "25' three", distance: 25, teamId: 1, primaryPlayerId: 5, timeRemainingMinutes: 3, timeRemainingSeconds: i, display: { clock: { time: `3:${String(i).padStart(2, '0')}` } }, awayTeamScore: 0, homeTeamScore: 3 * i, additionalInfo: { nbaGameEventId: i }, metadata: { 5: { periodPoints: QP[i - 1] } }, ...o });
    const sum = await S.sxFeedParse({ plays: [1, 2, 3, 3, 4, 5, 5].map((p, i) => pl(i + 1, p)) }, 'nba', 'scoring'), st = S.sxStatBy('nba', 'p', null, 'pts'), g = { sv: S.sxSv(SV({ min: '40:00', pts: 21, fg: '7/9', '3fg': '7/9', fts: '0/0' })) }, v = p => S.sxValPart(st, 'nba', g, sum, '5', p), W = { h1: '1st half', h2: '2nd half', q1: '1st quarter', q4: '4th quarter', p3: '3rd period' };
    const rule = []; if (has('sxOtIn')) for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw', 'nfl', 'ncaaf', 'nhl', 'soccer', 'mlb']) for (const p of Object.keys(W)) if (/^(h2|q4|p3)$/.test(p) && S.sxOtIn(sp, p, 'p') !== S.partOtCounts(W[p], sp)) rule.push([sp, p]);
    return [v('h2').v === 15 && v('h2').ot === 6 && v('q4').v === 3 && v('q4').ot == null && v('h1').v === 6 && has('sxOtIn') && !rule.length, [v('h2'), v('q4'), v('h1'), rule]];
  });
  await T('6d guard: hockey\'s 3rd period never carries the overtime goal', async () => { sched('nhl', [{ id: '2026-03-1', title: 'March', items: [item(511, '2026-03-01', 2, 3, 2, { q: 'OT' })] }]); ANS.set('/games/511/sport/nhl/stats', box([[1, 0], [0, 1], [1, 1], [0, 1]], { lab: ['1st', '2nd', '3rd', 'OT'] })); fresh(); const r = await run(sel1('nhl'), { stat: 'g', lens: 'for', part: 'p3' }); return [V(r)[0] === 1 && !r.ot, [V(r), r.ot]]; });
  await T('6e the period\'s share of its first and last stretch is of regulation: with an overtime game in the 2nd half\'s numbers the two still add up to all of it', async () => {
    const mkf = L => ({ plays: L.map(([per, m, n], i) => ({ id: 950 + i, sequence: i + 1, period: per, type: 'FieldGoalMade', label: "25' three", distance: 25, teamId: 1, primaryPlayerId: 5, timeRemainingMinutes: m, timeRemainingSeconds: 10, display: { clock: { time: `${m}:10` } }, awayTeamScore: 0, homeTeamScore: 3 * (i + 1), additionalInfo: { nbaGameEventId: i + 1 }, metadata: { 5: { periodPoints: L.slice(0, i + 1).reduce((o, [q]) => ({ ...o, [q]: (o[q] || 0) + 3 }), {}) } }, n })) });
    ANS.set('/players/5/sport/nba', { player: { id: 5, firstName: 'Ira', lastName: 'Vale', position: 'G', teamId: 1 }, team: { id: 1, key: 'AAA', name: 'Aces' }, seasonInfo: [{ id: 2026 }], currentSeason: 2026 }); const ln = n => SV({ min: '30:00', pts: 3 * n, fg: `${n}/9`, '3fg': `${n}/9`, fts: '0/0', reb: 1 });
    ANS.set('/players/5/sport/nba/seasonfeed?season=2026&limit=200', { statsInfo: { season: 2026 }, playerBoxScores: [lrow(601, '2026-03-02', { statValues: ln(6) }), lrow(602, '2026-03-01', { statValues: ln(4) })] }); tamper = null;
    for (const [gid, L] of [[601, [[1, 5], [3, 9], [3, 2], [4, 1], [5, 3], [5, 1]]], [602, [[2, 5], [3, 8], [4, 5], [4, 4]]]]) for (const vw of ['scoring', 'all']) ANS.set(`/games/${gid}/sport/nba/feed?version=2&view=${vw}&viewFrame=default`, mkf(L)); fresh();
    const sel = { k: 'p', sp: 'nba', id: '5', n: 'Ira Vale' }, r = await run(sel, { stat: 'pts', part: 'h2' }); await run(sel, { stat: 'pts', part: 'h2', cw: 'f' }); await run(sel, { stat: 'pts', part: 'h2', cw: 'l' }); const p = S.sxPace(sel, { stat: 'pts', part: 'h2' });
    return [J(V(r)) === J([15, 9]) && r.ot === true && J(r.games.map(g => g.ot ?? null)) === J([6, null]) && !!p && p.f.avg === 3 && p.l.avg === 4.5 && Math.abs(p.f.share - 1 / 3) < 0.001 && Math.abs(p.l.share - 0.5) < 0.001, { v: V(r), ot: r.games.map(g => g.ot ?? null), p }];
  });
  sched('soccer', [{ id: '2026-05-1', title: 'May', items: [item(521, '2026-05-01', 2, 3, 2, { q: 'AET' }), item(522, '2026-05-08', 3, 1, 1, { oc: 'W', q: 'Pens' }), item(523, '2026-05-15', 4, 2, 0), item(524, '2026-05-20', 2, 2, 1, { q: 'AET' })] }]);
  ANS.set('/games/521/sport/soccer/stats', box([[1, 1], [1, 1], [0, 1]], { lab: ['H1', 'H2', 'ET'] })); ANS.set('/games/522/sport/soccer/stats', box([[1, 0], [0, 1]], { lab: ['H1', 'H2'] })); ANS.set('/games/524/sport/soccer/stats', box([[1, 1]], { lab: ['H1'] }));
  await T('6f #80 a cup game past the 90 minutes is counted on the 90, as its bets settle: 2-2 then 3-2 is a draw of four goals, a shoot-out win a draw; without Real\'s halves it has no number — and the page says so', async () => {
    fresh(); const w = await run(sel1('soccer'), { stat: 'win', lens: 'game', part: 'full' }), t = await run(sel1('soccer'), { stat: 'tot', lens: 'game', part: 'full' }), m = await run(sel1('soccer'), { stat: 'mar', lens: 'game', part: 'full' });
    return [J(t.games.map(g => [g.gid, g.v, g.xt || null])) === J([['524', null, 'AET'], ['523', 2, null], ['522', 2, 'Pens'], ['521', 4, 'AET']]) && J(V(m)) === J([null, 2, 0, 0]) && V(w)[1] === 1 && !V(w)[2] && !V(w)[3] && V(w)[0] === null && /3 went past 90 minutes/.test(t.note) && t.st === 'ok' && !t.busy, { t: t.games.map(g => [g.gid, g.v, g.xt]), m: V(m), w: V(w), note: t.note }];
  });

  /* ======== 7. what Real has none of, old answers, the memory (#65, #66, #77, #79, #82) */
  await T('7a #65 a game Real has no play-by-play of is answered, not failed: the page is done with it, says how many, offers no Try again, and it isn\'t asked again', async () => {
    fresh(); const sel = who('nba', 'F'), L = logOf(sel).filter(x => cell(x, 'ast')), no = new Set([String(L[1].gameId), String(L[4].gameId)]); tamper = p => { const m = /^\/games\/(\d+)\/.*\/feed/.exec(p); return m && no.has(m[1]) ? { body: { game: {}, plays: [], ...(m[1] === String(L[4].gameId) ? { plays: undefined, isFeedDisabled: true } : {}) } } : undefined; };
    const r = await run(sel, { stat: 'ast', part: 'q1' }, 2500), n = calls.length, r2 = await run(sel, { stat: 'ast', part: 'q1', side: 'u' }, 800), p = `/games/${L[1].gameId}/sport/nba/feed?version=2&view=scoring&viewFrame=default`;
    return [r.busy === 0 && r.have === r.want && r.noFeed === 2 && /no play-by-play for 2 of these games/.test(r.note) && S.sxFailing(r.use) === false && S.sxState(p) === 'none' && calls.length === n && r2.noFeed === 2, { n: [r.have, r.want, r.busy, r.noFeed], fail: S.sxFailing(r.use), st: S.sxState(p), note: r.note }];
  });
  await T('7b #66 a page left open past ten minutes keeps its numbers while Real is asked again, and keeps them when Real doesn\'t answer (`asOf`: from when they are); then the new ones', async () => {
    fresh(); const sel = team('nba'), q = { stat: 'pts', lens: 'for', part: 'full' }, r = await run(sel, q), v = J(V(r)), t = Date.now(); skew += 11 * 60e3; await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok2' } }); /* (Real's own page keeps the sign-in fresh) */ const n = calls.length; tamper = () => ({ st: 500, body: {} });
    const a = S.sxSeries(sel, q); await wait(250); const b = S.sxSeries(sel, q), asked = calls.length > n, f = S.sxFailing(b.use); tamper = null; skew += 61e3; S.sxSeries(sel, q); await wait(250); const c = S.sxSeries(sel, q); /* (the clock stays on: the pool's next turn is booked by it) */
    return [a.st === 'ok' && J(V(a)) === v && b.st === 'ok' && J(V(b)) === v && asked && b.asOf > 0 && Math.abs(b.asOf - t) < 5000 && f === false && c.st === 'ok' && J(V(c)) === v && c.asOf == null, { a: [a.st, a.games.length], b: [b.st, b.games.length, b.asOf && b.asOf - t], f, c: [c.st, c.asOf] }];
  });
  await T('7c #79 the memory holds a whole season\'s page: 300 answers are 300, 401 are 400 — and what the page on screen was drawn from is never the one let go', async () => {
    fresh(); const sel = team('nba'), r = await run(sel, { stat: 'pts', lens: 'for', part: 'q1', pn: 'all' }), used = [...r.use]; for (let i = 0; i < 300; i++) S.sxPut(`x${i}`, { i }, 6e7); const n1 = S.sxMem.size, held = used.filter(p => S.sxMem.has(p)).length; for (let i = 300; i < 900; i++) S.sxPut(`x${i}`, { i }, 6e7);
    const u2 = used.filter(p => S.sxMem.has(p)).length, big = S.sxPut('big', 'x'.repeat(9e6), 6e7); return [n1 >= 300 + used.length && held === used.length && S.sxMem.size === 400 && u2 === used.length && S.sxMem.has('x899') && !S.sxMem.has('x0') && big === false, { n1, used: used.length, held, u2, size: S.sxMem.size }];
  });
  { const N = 130, items = [], D = i => new Date(Date.UTC(2026, 3, 1) + i * 864e5).toISOString().slice(0, 10); for (let i = 0; i < N; i++) items.push([D(i), item(6000 + i, D(i), 2 + (i % 3), 4 + (i % 5), 3)]); const by = {}; for (const [d, it] of items) (by[d.slice(0, 7)] ||= []).push(it);
    sched('mlb', Object.entries(by).map(([k, L]) => ({ id: `${k}-1`, title: k, items: L }))); const hits = i => 5 + (i * 7) % 9;
    ANS.set('/teamstretch/1/feed?sport=mlb&numGames=1000&currNumGames=0&location=allLocations&season=2026', { teamBoxScores: items.slice(-100).reverse().map(([, it]) => ({ gameId: it.gameId, seasonType: 'regularseason', statValues: SV(it.gameId === 6120 ? { 'h/ab': '0/0', hr: 0, bb: 0, so: 0 } : { 'h/ab': `${hits(it.gameId - 6000)}/33`, hr: 1, bb: 3, so: 8 }) })) });
    for (let i = 0; i < 30; i++) ANS.set(`/games/${6000 + i}/sport/mlb/stats`, box([[1, 1]], { tb: [{ 'h/ab': '1/30', hr: 0, bb: 2, so: 5 }, { 'h/ab': `${hits(i)}/33`, hr: 1, bb: 3, so: 8 }] }));
    const own = i => (i === 120 ? null : hits(i));
    await T('7d #77 / #82 baseball: Real\'s answer is a side\'s newest 100 games — the rest of its 130 are said to be past it, never counted as games with no number — and "all" reads them box by box; a box of nothing but noughts is no number, and is said', async () => {
      fresh(); const r = await run(sel1('mlb'), { stat: 'h', lens: 'for', part: 'full' }), n1 = calls.filter(p => /\/stats$/.test(p)).length, r2 = await run(sel1('mlb'), { stat: 'h', lens: 'for', part: 'full', pn: 'all' }), w = Array.from({ length: N }, (_, k) => own(N - 1 - k));
      return [r.want === 100 && r.cap === 100 && r.total === N && r.more === 30 && n1 === 0 && J(V(r)) === J(w.map((v, i) => (i < 100 ? v : null))) && /stops at 100/.test(r.note) && /no team numbers for 1 of these games/.test(r.note) && r2.want === N && r2.have === N && !r2.cap && !r2.more && J(V(r2)) === J(w) && calls.filter(p => /\/stats$/.test(p)).length === 30, { n: [r.want, r.cap, r.more, n1, r2.want, r2.have], note: r.note, bad: V(r2).findIndex((v, i) => v !== w[i]) }];
    }); }

  /* ======== 8. the preview's own seasons */
  await T('8a tools/preview/fixtures.js: every past NHL, football and soccer game\'s feed adds up to its box — each player\'s line in full, a side\'s goals period by period —, and last season\'s playoffs are a series', async () => {
    const bad = []; let n = 0; for (const sp of ['nhl', 'nfl', 'soccer']) { const g = DEEP[sp], ids = new Set(); for (const t of [g.a, g.h]) for (const s of [2026, 2025]) for (const x of fx(`/teams/${t.id}/sport/${sp}/schedule?season=${s}`).schedule.sections.flatMap(y => y.items.flatMap(i => (i.type === 'series' ? i.items : [i])))) if (x.outcome) ids.add(x.gameId);
      for (const id of [...ids].filter((_, i) => i % 3 === 0)) { const b = fx(`/games/${id}/sport/${sp}/stats`), sum = await S.sxFeedParse(fx(`/games/${id}/sport/${sp}/feed?version=2&view=all`), sp, 'all'), goals = {}; if (!sum || !sum.P) { bad.push([sp, id, 'no feed']); continue; }
        for (const p of b.playerBoxScores) { const c = S.sxCells(sum, String(p.playerId), S.sxMap(S.sxSv(p.statValues)), sp); n++; if (Object.keys(c.bad).length) bad.push([sp, id, p.position, c.bad]); if (sp !== 'nfl') for (const [q, v] of Object.entries(c.per)) { const k = `${p.teamId}:${q}`; goals[k] = (goals[k] || 0) + +(v.goal || 0); } }
        if (sp !== 'nfl') b.gameBoxScore.periods.forEach((r, i) => b.gameBoxScore.teamBoxScores.forEach((t, j) => { const k = `${t.teamId}:${i + 1}`; if (k in goals && goals[k] !== (j ? r.homeTeamScore : r.awayTeamScore)) bad.push([sp, id, k, goals[k]]); })); } }
    const po = ['nba', 'nhl'].map(sp => fx(`/teams/${DEEP[sp].a.id}/sport/${sp}/schedule?season=2025`).schedule.sections.filter(s => /^postseason/.test(s.id)).map(s => [s.items[0].type, s.items[0].items.length])); return [n > 400 && !bad.length && J(po) === J([[['series', 4]], [['series', 4]]]), { n, bad: bad.slice(0, 3), wrong: bad.length, po }];
  });
  await T('9 guard: nothing but GETs of Real\'s own paths, no odds or line path, and the source asks nothing of anyone else', () => { const P = [...memo.keys()]; return [!P.some(p => /odds|market|wager|predict/i.test(p)) && SRC.includes("realGetRaw(path, { signal: sig, noKeep: true"), P.filter(p => /odds|market/.test(p))]; });
  Date.now = realNow; S.sxAbort(); done(); process.exit(process.exitCode || 0);
})();
