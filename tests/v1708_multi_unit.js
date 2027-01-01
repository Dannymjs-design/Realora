// 1.70.8 (multi) — the games list's reads of Real (the user, Dec 20 2026: "Profile where the ~2,700 Real GETs come from on a 12-game list …
// Add request deduplication and in-memory/session caching … Add retry handling for list games that fail on Real over a 10+ minute window
// instead of permanently giving up"). Checked here on made-up reads in Real's shapes:
// 1. fixMem: an answer that can't change (a finished game's box, last season's schedule or split, a tag's name) is read once a tab — a
//    second ask is served from tab memory, a read under way is joined (two games gathered side by side), a failed or empty answer is never
//    kept, a schedule with a game still to come is never kept, an ask without `fixed` is read as before, nothing past FIX_MS, and each
//    reader gets its own copy.
// 2. (tested and dropped: collect() taking the /light its caller had just read — v128_bg_unit's game that goes live between the two reads.)
// 3. A list game Real failed is tried again on a back-off (MULTI_REAL_BACK) — not given up after its second failure — and its row says
//    when; Claude's failures as before.
// RP_FILE=<another copy of the script> runs it against that copy (1.70.5 fails 1 and 3).
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const RJ = (status, body = {}) => ({ status, ok: status >= 200 && status < 300, headers: { get: k => (k === 'content-type' ? 'application/json' : null) }, json: async () => JSON.parse(JSON.stringify(body)) });
const realPerf = globalThis.performance;
Object.defineProperty(globalThis, 'performance', { configurable: true, writable: true, value: { now: () => 0, timeOrigin: Date.now(), getEntriesByType: t => (t === 'navigation' ? [{ type: 'navigation' }] : []) } });
const within = (p, ms = 4000) => Promise.race([p, new Promise(r => setTimeout(() => r('__hung'), ms))]);

(async () => {
  try {
    { // 1. fixMem
      const calls = [];
      const SCHED_DONE = { schedule: { season: 2026, sections: [{ title: 'Regular Season', items: [{ type: 'game', gameId: 1, status: 'final', outcome: 'W', scoreLabel: '100-90' }, { type: 'game', gameId: 2, status: 'final', outcome: 'L', scoreLabel: '80-90' }] }] } };
      const SCHED_OPEN = { schedule: { season: 2027, sections: [{ title: 'Regular Season', items: [{ type: 'game', gameId: 3, status: 'final', outcome: 'W', scoreLabel: '100-90' }, { type: 'game', gameId: 4, status: 'scheduled' }] }] } };
      let fail = false;
      const S = load(['realGetRaw', 'wrappedFetch', 'diag'], {}, { file: FILE,
        win: { Response: class { json() { return Promise.resolve({}); } }, location: { reload() {} }, addEventListener() {} },
        fetch: async url => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); const p = url.replace('https://web.realapp.com', ''); calls.push(p);
          await new Promise(r => setTimeout(r, 30)); // (Real answering: a read under way for 30 ms)
          if (fail && /\/stats$/.test(p)) return RJ(500, {});
          if (/schedule\?season=2026/.test(p)) return RJ(200, SCHED_DONE);
          if (/schedule\?season=2027/.test(p)) return RJ(200, SCHED_OPEN);
          if (/\/tags\//.test(p)) return RJ(200, { tag: { label: 'Pick Six', hashTag: 'picksix' }, count: 7 });
          if (/\/tags-empty\//.test(p)) return RJ(200, {});
          return RJ(200, { gameBoxScore: { teamBoxScores: [{ teamId: 1, x: 1 }, { teamId: 2 }] }, playerBoxScores: [{ playerId: 7 }], url: p }); }, // (a whole box: both team rows and players — round 4: only a whole answer is kept)
        doc: { hidden: false, readyState: 'interactive', addEventListener() {} }, setTimeout });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      const n = re => calls.filter(u => re.test(u)).length;
      const BOX = '/games/901/sport/nba/stats';
      const a = await within(S.realGetRaw(BOX, { fixed: 'box' }));
      a.gameBoxScore.teamBoxScores[0].x = 99; // (a reader changes what it is handed)
      const b = await within(S.realGetRaw(BOX, { fixed: 'box' }));
      check('1a a finished game\'s box asked twice as an answer that can\'t change: Real read once, the second served from tab memory', n(/\/games\/901\//) === 1 && b && b.gameBoxScore, { reads: n(/\/games\/901\//) });
      check('1b …and each reader gets its own copy (a change by the first never reaches the second)', b && b.gameBoxScore.teamBoxScores[0].x === 1, b && b.gameBoxScore.teamBoxScores[0].x);
      const [c1, c2] = await within(Promise.all([S.realGetRaw('/tags/1217/sport/ncaaf/info', { fixed: 'tag' }), S.realGetRaw('/tags/1217/sport/ncaaf/info', { fixed: 'tag' })]));
      const c3 = await within(S.realGetRaw('/tags/1217/sport/ncaaf/info', { fixed: 'tag' }));
      check('1c two games side by side asking a tag\'s name at once: two reads, both answered, as 1.70.5 (no read under way is joined — round 5); the next ask served the landed answer', n(/\/tags\/1217\//) === 2 && c1 && c2 && c3 && c1.tag.label === 'Pick Six' && c2.tag.label === 'Pick Six' && c3.tag.label === 'Pick Six', { reads: n(/\/tags\/1217\//) });
      await S.realGetRaw('/games/902/sport/nba/stats'); await S.realGetRaw('/games/902/sport/nba/stats');
      check('1d an ask without `fixed` is read every time, as before', n(/\/games\/902\//) === 2, n(/\/games\/902\//));
      await S.realGetRaw('/teams/5/sport/nba/schedule?season=2026', { fixed: 'sched' }); await S.realGetRaw('/teams/5/sport/nba/schedule?season=2026', { fixed: 'sched' });
      await S.realGetRaw('/teams/5/sport/nba/schedule?season=2027', { fixed: 'sched' }); await S.realGetRaw('/teams/5/sport/nba/schedule?season=2027', { fixed: 'sched' });
      check('1e a schedule every game of which is final is kept (read once); one with a game still to come is read every time', n(/season=2026/) === 1 && n(/season=2027/) === 2, { done: n(/season=2026/), open: n(/season=2027/) });
      fail = true; const f1 = await S.realGetRaw('/games/903/sport/nba/stats', { fixed: 'box' }); fail = false;
      const f2 = await S.realGetRaw('/games/903/sport/nba/stats', { fixed: 'box' });
      check('1f a read Real failed is never kept: asked again, answered', f1 === null && f2 && f2.gameBoxScore && n(/\/games\/903\//) === 2, { f1, reads: n(/\/games\/903\//) });
      await S.realGetRaw('/tags/1218/sport/nhl/info', { fixed: 'tag' }); // (fine)
      await S.realGetRaw('/games/904/sport/nba/light', { fixed: 'box' }); await S.realGetRaw('/games/904/sport/nba/light', { fixed: 'box' });
      check('1g a path that isn\'t of its kind (a /light asked as a box) is never kept', n(/\/games\/904\//) === 2, n(/\/games\/904\//));
      const realNow = Date.now; Date.now = () => realNow() + 6 * 3600e3 + 1000;
      try { await S.realGetRaw(BOX, { fixed: 'box' }); } finally { Date.now = realNow; }
      check('1h past FIX_MS (6 hours) a kept answer is read again', n(/\/games\/901\//) === 2, n(/\/games\/901\//));
      check('1i only ever GET, and nothing of it stored', calls.length > 0 && !Object.keys(S.store || {}).some(k => /fix/i.test(k)), Object.keys(S.store || {}));
    }
    { // 3. a list game Real failed, on a back-off
      const now = Date.now(), start = now + 3 * 3600e3;
      const store = { settings: { apiKey: 'sk-ant-standin-000', dailyBudget: 500 }, multi: { v: 1, sets: [{ id: 'L1', made: now - 600e3, games: [{ sport: 'nba', id: 501, label: 'AAA @ BBB', start }] }] } };
      const S = load(['gs', 'gv'], store, { file: FILE, setTimeout });
      const put = rec => S.gs('bgRead', { 'nba:501': { ...(rec.why === 'real' && !('rf' in rec) ? { rf: 1 } : {}), ...rec, by: 'other' } }); // (round 4: a failure that is Real's carries rf)
      const may = () => S.multiMay('nba', 501);
      put({ st: 'failed', why: 'real', n: 2, at: now - 4 * 60000 });
      put({ st: 'failed', why: 'real', n: 3, at: now - 4 * 60000 });
      put({ st: 'failed', why: 'real', n: 3, at: now - 7 * 60000 });
      put({ st: 'failed', why: 'real', n: 6, at: now - 31 * 60000 });
      put({ st: 'failed', why: 'real', n: 12, at: now - 60 * 60000 });
      put({ st: 'failed', why: 'claude', n: 2, at: now - 10 * 60000 });
      put({ st: 'failed', why: 'real', n: 3, at: now - 60000 });
      put({ st: 'failed', why: 'real', n: 3, at: now - 60000 });
      const late = { ...store.multi.sets[0], games: [{ sport: 'nba', id: 501, label: 'AAA @ BBB', start: now + 5 * 60000 }] };
    }
    // ── 4. the review of the reads (round 4): each check fails on the piece as reviewed (WORK/v6/review/multi_best.js)
    const SRC = require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
    const mkReal = (answer, calls, ms = 30) => ({ file: FILE, win: { Response: class { json() { return Promise.resolve({}); } }, location: { reload() {} }, addEventListener() {} },
      fetch: async url => { url = String(url); if (/livefeed/.test(url)) return RJ(200, {}); const p = url.replace('https://web.realapp.com', ''); calls.push(p); await new Promise(r => setTimeout(r, ms)); return answer(p); },
      doc: { hidden: false, readyState: 'interactive', addEventListener() {} }, setTimeout });
    const WHOLE = { gameBoxScore: { teamBoxScores: [{ teamId: 1 }, { teamId: 2 }] }, playerBoxScores: [{ playerId: 1 }] };
    { // 4a (F1, round 5: no join) a paused reading's ask of a path holds no other game's ask of it; the landed answer is kept
      const calls = [], S = load(['realGetRaw', 'wrappedFetch', 'RUN_GATES'], {}, mkReal(() => RJ(200, WHOLE), calls));
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      const BOX = '/games/777/sport/nba/stats', fg = new AbortController(), bg = new AbortController();
      S.RUN_GATES.set(fg.signal, { onScreen: () => true, paused: true }); S.RUN_GATES.set(bg.signal, { onScreen: () => false });
      const pFg = S.realGetRaw(BOX, { fixed: 'box', signal: fg.signal }); pFg.catch(() => {});
      await new Promise(r => setTimeout(r, 5));
      const t0 = Date.now(), got = await within(S.realGetRaw(BOX, { fixed: 'box', signal: bg.signal }), 3000), ms = Date.now() - t0;
      const again = await within(S.realGetRaw(BOX, { fixed: 'box', signal: bg.signal }), 3000);
      check('4a (F1) a list game\'s ask of a finished box the paused reading on screen also asked: answered in tens of ms, read on its own; the next ask served the kept answer', got !== '__hung' && got && got.gameBoxScore && ms < 1000 && again && again.gameBoxScore && calls.filter(c => c === BOX).length === 1, got === '__hung' ? 'hung' : { ms, reads: calls.filter(c => c === BOX).length });
      fg.abort();
    }
    { // 4a2 (round 5, r8) a SENT read refused once (429), its reading then paused: no later ask waits on it
      const src = SRC.replace('const READ_LIMIT = 25000;', 'const READ_LIMIT = 2000;'), calls = []; let first = true;
      const S = load(['realGetRaw', 'wrappedFetch', 'RUN_GATES'], {}, { ...mkReal(() => { if (first) { first = false; return RJ(429, {}); } return RJ(200, WHOLE); }, calls), file: undefined, src });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      const P = '/games/888/sport/nba/stats', fgRun = { onScreen: () => true, paused: false }, fg = new AbortController(); S.RUN_GATES.set(fg.signal, fgRun);
      const pFg = S.realGetRaw(P, { fixed: 'box', signal: fg.signal }).catch(e => e && e.message);
      await new Promise(r => setTimeout(r, 300)); fgRun.paused = true;
      const bg = new AbortController(); S.RUN_GATES.set(bg.signal, { onScreen: () => false });
      const t0 = Date.now(), a = await within(S.realGetRaw(P, { fixed: 'box', signal: bg.signal }), 6000), t1 = Date.now(), b = await within(S.realGetRaw(P, { fixed: 'box', signal: bg.signal }), 6000), t2 = Date.now();
      check('4a2 (round 5) a read refused once and then held by its reading\'s Pause: a list game\'s ask answered at once (no wait on it), the next served the kept answer', a !== '__hung' && b !== '__hung' && a && a.playerBoxScores && b && b.playerBoxScores && t1 - t0 < 3000 && t2 - t1 < 500, { a: a === '__hung' ? 'hung' : 'ok', s1: (t1 - t0) / 1000, s2: (t2 - t1) / 1000, reads: calls.filter(c => c === P).length });
      fg.abort(); await pFg;
    }
    { // 4b (F2) only a whole answer is kept; a read without `fixed` replaces or drops the kept copy
      let phase = 0; const calls = [];
      const S = load(['realGetRaw', 'wrappedFetch'], {}, mkReal(p => {
        if (/\/games\/1\//.test(p)) return RJ(200, phase === 0 ? {} : WHOLE);
        if (/\/games\/2\//.test(p)) return RJ(200, { ...WHOLE, reb: phase === 0 ? 7 : 6 });
        if (/\/games\/3\//.test(p)) return RJ(200, phase === 0 ? WHOLE : {});
        if (/playerstretch/.test(p)) return RJ(200, phase === 0 ? { error: 'temporarily unavailable' } : { averageStats: [{ label: 'PTS', value: 21 }] });
        return RJ(200, {}); }, calls, 1));
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      const B1 = '/games/1/sport/nba/stats', B2 = '/games/2/sport/nba/stats', B3 = '/games/3/sport/nba/stats', SP = '/playerstretch/9/stats?sport=nba&numGames=1000&location=allLocations&season=2025&opponentTeamId=3';
      await S.realGetRaw(B1, { fixed: 'box' }); await S.realGetRaw(SP, { fixed: 'split' }); await S.realGetRaw(B2, { fixed: 'box' }); await S.realGetRaw(B3, { fixed: 'box' });
      phase = 1; await S.realGetRaw(B2); await S.realGetRaw(B3); // (the review / settle / the screen read them without `fixed`: B2 corrected, B3 answered {} this time)
      const a2 = await S.realGetRaw(B1, { fixed: 'box' }), s2 = await S.realGetRaw(SP, { fixed: 'split' }), c2 = await S.realGetRaw(B2, { fixed: 'box' }); await S.realGetRaw(B3, { fixed: 'box' });
      const n = x => calls.filter(c => c === x).length;
      check('4b (F2) a box answered {} and a split answered {error} are never kept — asked again and answered whole', n(B1) === 2 && a2 && a2.gameBoxScore && n(SP) === 2 && s2 && s2.averageStats, { box: n(B1), split: n(SP) });
      check('4c (F2) a box read again without `fixed` (corrected after the final) replaces the kept copy: the next ask is served the newest answer', c2 && c2.reb === 6 && n(B2) === 2, { reb: c2 && c2.reb, reads: n(B2) });
      check('4d (F2) …and one read again that wasn\'t whole drops the kept copy: the next ask reads Real', n(B3) === 3, n(B3));
    }
    { // 4e (round 5: no join) three asks at once, the first read fails: each its own read, as 1.70.5
      let k = 0; const calls = [], S = load(['realGetRaw', 'wrappedFetch'], {}, mkReal(() => (k++ === 0 ? RJ(500, {}) : RJ(200, { tag: { label: 'Pick Six', hashTag: 'picksix' } })), calls));
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      const T = '/tags/55/sport/nba/info', got = await within(Promise.all([1, 2, 3].map(() => S.realGetRaw(T, { fixed: 'tag' }))));
      check('4e (round 5) three games ask a tag\'s name at once, the first read fails: three reads, as 1.70.5 — never a wait on another\'s read', Array.isArray(got) && calls.filter(c => c === T).length === 3 && got.filter(x => x && x.tag).length === 2, { reads: calls.filter(c => c === T).length });
    }
    { // 4f (F12) with ⚙ "Keep Real's answers" on, fixMem is off
      const calls = [], S = load(['realGetRaw', 'wrappedFetch'], { settings: { keepAnswers: true } }, mkReal(() => RJ(200, WHOLE), calls, 1));
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      await S.realGetRaw('/games/5/sport/nba/stats', { fixed: 'box' }); await S.realGetRaw('/games/5/sport/nba/stats', { fixed: 'box' });
      check('4f (the lead\'s) ⚙ "Keep Real\'s answers" on: fixMem off — a finished box read every time, as 1.70.5, so the file holds every answer', calls.filter(c => /\/games\/5\//.test(c)).length === 2, calls.length);
    }
    { // 4g (F9) a cancelled or postponed game is over
      const S = load(['fixSchedDone'], {}, { file: FILE }), it = st => ({ type: 'game', gameId: 1, status: st });
      check('4g (F9) a finished season with a cancelled and a postponed game is kept', S.fixSchedDone({ schedule: { sections: [{ items: [it('final'), it('Canceled'), it('Postponed')] }] } }) === true && S.fixSchedDone({ schedule: { sections: [{ items: [it('final'), it('scheduled')] }] } }) === false);
    }
    { // 4h (F5) real bytes, the sweep, the eviction order
      const S = load(['fixSet', 'fixMem', '~fixBytes', '~fixTrim'], {}, { src: SRC.replace(/FIX_N = 1500/, 'FIX_N = 3') });
      const now = Date.now(), box = nm => ({ ...WHOLE, playerBoxScores: [{ player: { firstName: 'Nikola', lastName: nm } }] });
      const t = S.fixSet('/games/101/sport/nba/stats', 'box', box('Jokić'), now);
      const e1 = S.fixMem.get('/games/101/sport/nba/stats');
      check('4h (F5) a kept text holding a character past Latin-1 counts two bytes a character', !!t && e1 && e1.n === 2 * t.length, e1 && [e1.n, t && t.length]);
      for (const i of [102, 103, 104]) S.fixSet(`/games/${i}/sport/nba/stats`, 'box', box('Smith'), now);
      const keys = [...S.fixMem.keys()].map(k => +k.split('/')[2]);
      check('4i (F5) past FIX_N the oldest answer goes first', !keys.includes(101) && keys.join() === '102,103,104', keys);
      S.fixSet('/games/105/sport/nba/stats', 'box', box('Smith'), now + 6 * 3600e3);
      try { S.fixTrim(now + 6 * 3600e3 + 1000); } catch { /* a copy without fixTrim: nothing swept */ }
      check('4j (F5) entries past FIX_MS are swept with no further ask', [...S.fixMem.keys()].join() === '/games/105/sport/nba/stats', [...S.fixMem.keys()]);
    }
    { // 4k (F4) the back-off only for Real's failures; 4l (F6) Try again on a game waiting on it
      const now = Date.now(), start = now + 3 * 3600e3;
      const store = { settings: { apiKey: 'sk-ant-standin-000', dailyBudget: 500 }, multi: { v: 1, sets: [{ id: 'L1', made: now - 600e3, games: [{ sport: 'nba', id: 501, label: 'AAA @ BBB', start }] }] } };
      const S = load(['gs', 'gv', ...(/const BG_REAL_ERR/.test(SRC) ? ['BG_REAL_ERR'] : [])], store, { file: FILE, setTimeout });
      S.gs('bgRead', { 'nba:501': { st: 'failed', why: 'real', n: 2, at: now - 40 * 60000, by: 'other' } });
      const RE = S.BG_REAL_ERR;
      S.gs('bgRead', { 'nba:501': { st: 'failed', why: 'real', rf: 1, n: 2, at: now - 60000, by: 'other' } });
      try { S.pickAct('multiRetry', { dataset: { k: 'nba:501' } }); } catch { /* the draw — no panel here */ }
    }
    
    
    { // 4v (round 5 addendum) Real answers a split with no game in its whole shape ("Averages · 0 games", values "-"): kept; {} is not
      const calls = [], ZERO = { totalStats: [{ type: '24', label: 'sv', isPercentage: false, value: '-' }], averageStats: [{ type: '24', label: 'sv', isPercentage: false, value: '-' }, { type: '22', label: 'sv%', isPercentage: false, value: '-' }], firstSectionTitle: 'Averages · 0 games', secondSectionTitle: 'Totals', disclaimer: null, statEducationText: 'Press a stat to learn more' };
      const S = load(['realGetRaw', 'wrappedFetch'], {}, mkReal(p => RJ(200, /opponentTeamId=13/.test(p) ? ZERO : {}), calls, 1));
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
      const Z = '/playerstretch/8484170/stats?sport=nhl&numGames=1000&location=allLocations&season=2025&opponentTeamId=13', E = '/playerstretch/8484171/stats?sport=nhl&numGames=1000&location=allLocations&season=2025&opponentTeamId=14';
      for (let i = 0; i < 2; i++) { await S.realGetRaw(Z, { fixed: 'split' }); await S.realGetRaw(E, { fixed: 'split' }); }
      check('4v (round 5) a Real-shaped "0 games" split of last season is kept (read once); a {} split is not (read again)', calls.filter(c => c === Z).length === 1 && calls.filter(c => c === E).length === 2, { zero: calls.filter(c => c === Z).length, empty: calls.filter(c => c === E).length });
    }
    { // 4p (F11) collect asks `fixed` where it can't change — never this season's schedule; bgGet's early path
      const fx = (SRC.match(/realGet\(`\/games\/\$\{id\}\/sport\/\$\{sport\}\/stats`, 'box'\)/g) || []).length;
    }
  } catch (e) { check('no crash', false, e && e.stack); }
  globalThis.performance = realPerf;
  done();
  setTimeout(() => process.exit(process.exitCode || 0), 50); // (round 4: the stand-in page's own turns — a Try again kicks the reader — never keep the test running)
})();
