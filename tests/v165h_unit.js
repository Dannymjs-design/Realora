// 1.65.0 (h) — Free look: the script's own scoring model where a game has no reading yet (no API key, Predict automatically off,
// today's budget used, the game held, a games-list game not read yet). No Claude call, no odds, no lines, no picks. Made-up fixtures.
//   node tests/v165h_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
// (the free look's own names read through getters: on a build without them the rest still loads, and each check fails on what it finds)
const FLN = ['flTick', 'flHtml', 'flLine', 'FL_GAP', 'FL_TURN'];
const NAMES = [...FLN.map(n => `~${n}`), 'raTick', 'hoopsModel', 'settingsHtml', 'pickHtml', 'multiHtml', 'wrappedFetch', 'settings', 'cur', 'view', 'HOLD_TXT', 'BGQ'];
const L0 = (store, o = {}) => {
  let S; try { S = load0(NAMES, store, { ...o, ...(FILE ? { file: FILE } : {}) }); } catch (e) { return { err: String(e).slice(0, 200) }; }
  const F = {}; for (const n of FLN) { try { F[n] = S[n]; } catch { F[n] = undefined; } }
  return { cur: S.cur, view: S.view, settings: S.settings, BGQ: S.BGQ, raTick: S.raTick, hoopsModel: S.hoopsModel, settingsHtml: S.settingsHtml, pickHtml: S.pickHtml, multiHtml: S.multiHtml, wrappedFetch: S.wrappedFetch, HOLD_TXT: S.HOLD_TXT, store,
    built: typeof F.flTick === 'function', flTick: F.flTick || (async () => null), flHtml: F.flHtml || (() => ''), flLine: F.flLine || (() => ''), FL_GAP: F.FL_GAP || 600000, FL_TURN: F.FL_TURN || 20000 };
};
const json = (status, body) => ({ status, ok: status >= 200 && status < 300, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body) });
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const XHR = { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } };
const NOW = Date.now(), HR = 3600e3;

// ---- a made-up Real: an ncaaw game between AWY (Real lists 3 of its 10 games — its season feed has them) and HOM (12 listed) ----
const A = 11, H = 22, GID = 9001, SEASON = 2027;
const team = (id, key, name) => ({ id, key, name, displayName: name, conference: 'X' });
const GAME = (o = {}) => ({ id: GID, sport: 'ncaaw', season: SEASON, seasonType: 'regularseason', status: 'scheduled', dateTime: new Date(NOW + 3 * HR).toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: team(A, 'AWY', 'Away U'), homeTeam: team(H, 'HOM', 'Home U'), period: 1, timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, ...o });
const item = (gid, sc, o, v) => ({ type: 'game', gameId: gid, status: 'final', outcome: o, scoreLabel: sc, venueLabel: v, dateLabel: 'Nov 3', opponent: { id: 900 + (gid % 50) } });
const sched = (season, items) => ({ schedule: { season, summary: {}, filters: [], sections: items.length ? [{ title: 'November', items }] : [] } });
const SCHED = {
  [`${A}:${SEASON - 1}`]: sched(SEASON - 1, []),
  [`${A}:${SEASON}`]: sched(SEASON, [item(5001, '65-79', 'L', '@'), item(5002, '40-123', 'L', '@'), item(5003, '63-95', 'L', '@')]),
  [`${H}:${SEASON - 1}`]: sched(SEASON - 1, []),
  [`${H}:${SEASON}`]: sched(SEASON, Array.from({ length: 12 }, (_, i) => item(6001 + i, i % 2 ? '102-48' : '101-46', 'W', 'vs'))),
};
const FEED = { [A]: { games: [], statsInfo: { games: 10, season: SEASON, stats: { Offense: [{ label: 'ppg', value: '57.9' }], Defense: [{ label: 'oppg', value: '74.3' }] } } }, [H]: { games: [], statsInfo: { games: 12, season: SEASON, stats: { Offense: [{ label: 'ppg', value: '101.5' }], Defense: [{ label: 'oppg', value: '47.0' }] } } } };
function realFor(state) { // state: { game, fail: RegExp of paths answered 500, sent: [] }
  return async (url, init) => {
    const p = String(url).replace(/^https:\/\/[^/]+/, ''); state.sent.push({ p, m: (init && init.method) || 'GET' });
    if (state.fail && state.fail.test(p)) return json(500, {});
    let m;
    if ((m = /^\/games\/(\d+)\/sport\/[a-z]+\/light$/.exec(p))) return json(200, { game: +m[1] === GID ? state.game : { ...state.game, id: +m[1] } });
    if ((m = /^\/teams\/(\d+)\/sport\/[a-z]+\/schedule\?season=(\d+)$/.exec(p))) return json(200, (state.sched || SCHED)[`${m[1]}:${m[2]}`] || sched(+m[2], []));
    if ((m = /^\/teams\/(\d+)\/sport\/[a-z]+\/seasonfeed\?season=\d+$/.exec(p))) return json(200, FEED[m[1]] || { games: [] });
    return json(200, {});
  };
}
async function setup(store, state, o = {}) {
  const S = L0(store, { fetch: realFor(state), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)), win: XHR, ...o });
  if (S.err) return S;
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } }); // (Real's sign-in heard)
  state.sent.length = 0;
  return S;
}
const onScreen = (S, game, phase, step = '') => { Object.assign(S.cur, { watch: { id: game.id, sport: game.sport }, key: `${game.sport}:${game.id}`, game, sport: game.sport, phase, step, data: null }); S.view.open = true; };
const paths = st => st.sent.map(x => x.p);

(async () => {
  // ============ §1 no key: the game on screen's free look — 7 GETs once, the model's numbers above ⚙ ============
  {
    const store = { settings: { minConf: 60, apiKey: '' } }, state = { game: GAME(), sent: [] };
    const S = await setup(store, state);
    check('(guard) loads', !S.err, S.err);
    check('the free look is built (flTick, flHtml, flLine)', !S.err && S.built);
    if (S.err) check('§1 (not loaded)', false); else {
    onScreen(S, state.game, 'nokey');
    await S.flTick(NOW);
    const p1 = paths(state);
    check('§1 no key, a basketball game with no reading: its light, both schedules (this season and last) and both season feeds — 7 GETs, GET only',
      p1.length === 7 && p1[0] === `/games/${GID}/sport/ncaaw/light` && [A, H].every(t => p1.includes(`/teams/${t}/sport/ncaaw/schedule?season=${SEASON}`) && p1.includes(`/teams/${t}/sport/ncaaw/schedule?season=${SEASON - 1}`) && p1.includes(`/teams/${t}/sport/ncaaw/seasonfeed?season=${SEASON}`)) && state.sent.every(x => x.m === 'GET'), p1);
    check('…never the whole gathering: no players, box, posts, plays or the lines', p1.length > 0 && !p1.some(x => /\/players|\/stats|\/posts|\/plays|\/odds|\/comments|recentgames|roster/.test(x)), p1);
    const fl = store.flSt && store.flSt[`ncaaw:${GID}`];
    check('…"once a game" kept in storage (flSt: the ask and the slim inputs — results and season numbers, no names)', !!fl && fl.ask > 0 && fl.ok > 0 && fl.x && !/Away U|Home U/.test(JSON.stringify(store.flSt)) && JSON.stringify(store.flSt).length < 4000, fl && Object.keys(fl));
    const h = plain(S.flHtml('set')), set = plain(S.settingsHtml());
    check('§1 above ⚙: "Free look: the script\'s own scoring model, no Claude call"', /Free look · the script's own scoring model, no Claude call/.test(h), h);
    check('…the model\'s score, total and margin: AWY 52 – HOM 88 · total 140 · HOM by 36', /AWY 52 – HOM 88 · total 140 · HOM by 36/.test(h), h);
    check('…⚠ the side Real lists under half of: "AWY: Real lists 3 of its 10 games, so the model uses its season\'s numbers"', /⚠ AWY: Real lists 3 of its 10 games, so the model uses its season's numbers/.test(h) && !/⚠ HOM/.test(h), h);
    check('…no lines, no picks — a reading with picks needs the API key', /No lines, no picks\. A reading with picks needs your Claude API key/ /* (1.86.1: no long dash) */.test(h) && !/%/.test(h.replace(/no Claude call/, '')), h);
    check('…in ⚙ itself (the no-key panel: settingsHtml), on top', set.indexOf('Free look') >= 0 && set.indexOf('Free look') < set.indexOf('Settings'), set.slice(0, 160));
    state.sent.length = 0; await S.flTick(NOW + 60000);
    check('§1 read once: the next turn reads nothing', p1.length === 7 && state.sent.length === 0, paths(state));
    // another tab (or this one reloaded): the same storage — nothing read, the free look shown from it
    const st2 = { game: GAME(), sent: [] }, S2 = await setup(store, st2); onScreen(S2, st2.game, 'nokey');
    await S2.flTick(NOW + 120000);
    check('…another tab or a reload: nothing read again, the free look shown from storage', st2.sent.length === 0 && /AWY 52 – HOM 88/.test(plain(S2.flHtml('set'))), paths(st2));
    // in play: the model from the score
    const live = GAME({ status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 18, homeTeamScore: 42, dateTime: new Date(NOW - HR).toISOString() });
    S2.cur.game = live; state.sent.length = 0;
    await S2.flTick(NOW + 125000); // (in play: the scoring shape made off the draw — nothing read)
    const hl = plain(S2.flHtml('set'));
    check('§1 in play: "Model from here: AWY … – HOM … · total … (±…)" from the score, beside the pre-game line', /Before tip: AWY 52 – HOM 88/.test(hl) && /Model from here: AWY \d+ – HOM \d+ · total \d+ \(±\d+\)/.test(hl), hl);
    const ml = (/Model from here: AWY (\d+) – HOM (\d+) · total (\d+)/.exec(hl) || []).slice(1).map(Number);
    check('…worked from the score: it starts from 18-42 with half the game to go (each side above its score, the total well under 140)', ml.length === 3 && ml[0] > 18 && ml[1] > 42 && ml[2] < 140 && ml[2] > 100, ml);
    check('…no read for it (the kept inputs and the score)', /Model from here/.test(hl) && state.sent.length === 0 && st2.sent.length === 0);
    S2.cur.game = GAME({ status: 'closed', isClosed: true, gameEndDateTime: new Date().toISOString(), awayTeamScore: 30, homeTeamScore: 79 });
    check('§1 (guard) at the final: no free look', plain(S2.flHtml('set')) === '', plain(S2.flHtml('set')));
    }
  }

  // ============ §2 the gates: what never reads ============
  {
    const store = { settings: { minConf: 60, apiKey: '' } }, state = { game: GAME(), sent: [] };
    const S = await setup(store, state);
    if (!S.err) {
      onScreen(S, state.game, 'nokey');
      const tries = [];
      S.view.open = false; await S.flTick(NOW); tries.push(state.sent.length); S.view.open = true;
      S.cur.phase = 'busy'; await S.flTick(NOW); tries.push(state.sent.length); S.cur.phase = 'nokey';
      S.cur.preds = { pre: { at: NOW - HR, sport: 'ncaaw', pred: {} } }; await S.flTick(NOW); tries.push(state.sent.length); S.cur.preds = null;
      const nhl = { ...GAME({ sport: 'golf' }) }; onScreen(S, nhl, 'nokey'); await S.flTick(NOW); tries.push(state.sent.length);
      onScreen(S, GAME({ status: 'closed', isClosed: true }), 'nokey'); await S.flTick(NOW); tries.push(state.sent.length);
      check('§2 (guard) nothing read with the panel shut, a reading under way, a reading saved, a sport with no model (golf — 1.70.5 gave the NHL one), a game over', tries.every(n => n === 0), tries);
      check('…(guard) and none of them shows a free look', (() => { onScreen(S, nhl, 'nokey'); return S.flHtml('set') === ''; })());
    } else check('§2 (not built)', false, S.err);
    // signed out (no sign-in heard)
    const st3 = { game: GAME(), sent: [] }, S3 = L0({ settings: { minConf: 60, apiKey: '' } }, { fetch: realFor(st3), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)), win: XHR });
    if (!S3.err) { onScreen(S3, st3.game, 'nokey'); await S3.flTick(NOW); }
    check('§2 (guard) signed out: nothing read', !S3.err && st3.sent.length === 0, S3.err || paths(st3));
    // a key: only when the reading waits for you
    const st4 = { game: GAME(), sent: [] }, S4 = await setup({ settings: { minConf: 60, apiKey: 'sk-ant-test', auto: true, dailyBudget: 5 } }, st4);
    if (!S4.err) {
      onScreen(S4, st4.game, 'busy'); await S4.flTick(NOW); const a = st4.sent.length;
      onScreen(S4, st4.game, 'ready', 'This game is being read in another tab of Real — the reading shows here once that tab saves it.'); await S4.flTick(NOW); const b = st4.sent.length;
      onScreen(S4, st4.game, 'idle'); await S4.flTick(NOW); const c = st4.sent.length;
      check('§2 (guard) with a key: no read while a reading is made, another tab reads it, or one is about to start', a === 0 && b === 0 && c === 0, [a, b, c]);
      onScreen(S4, st4.game, 'ready', 'Automatic predictions are off.'); await S4.flTick(NOW);
      check('§2 with a key and Predict automatically off: the free look is read (7 GETs)', st4.sent.length === 7, paths(st4));
      const hr = plain(S4.flHtml('ready'));
      check('…shown under the Predict line, "Predict for picks"', /Free look/.test(hr) && /AWY 52 – HOM 88 · total 140 · HOM by 36/.test(hr) && /Predict for picks/.test(hr), hr);
      check('…(guard) never in ⚙ when a key is set', S4.flHtml('set') === '' && !/Free look/.test(plain(S4.settingsHtml())));
      for (const step of ["Today's budget is used up.", S4.HOLD_TXT, 'Reading cancelled — nothing was saved. Press Predict when you want one.']) { onScreen(S4, st4.game, 'ready', step); check(`…also when the reading waits for you: "${String(step).slice(0, 40)}"`, /Free look/.test(plain(S4.flHtml('ready')))); }
    } else check('§2 key (not built)', false, S4.err);
  }

  // ============ §3 Real not answering: asked again after FL_GAP, FL_TRIES asks at most ============
  {
    const store = { settings: { minConf: 60, apiKey: '' } }, state = { game: GAME(), sent: [], fail: /schedule/ };
    const S = await setup(store, state);
    if (!S.err) {
      onScreen(S, state.game, 'nokey');
      await S.flTick(NOW); const n1 = state.sent.length; state.sent.length = 0;
      await S.flTick(NOW + 60000); const n2 = state.sent.length;
      check('§3 Real didn\'t answer: no free look, and not asked again before FL_GAP', n1 > 0 && n2 === 0 && !/AWY 52/.test(plain(S.flHtml('set'))), [n1, n2]);
      state.sent.length = 0; await S.flTick(NOW + S.FL_GAP + 1000); const n3 = state.sent.length;
      state.sent.length = 0; await S.flTick(NOW + 2 * S.FL_GAP + 2000); const n4 = state.sent.length;
      state.sent.length = 0; await S.flTick(NOW + 3 * S.FL_GAP + 3000); const n5 = state.sent.length;
      check('…asked again after FL_GAP, FL_TRIES (3) asks at most', n3 > 0 && n4 > 0 && n5 === 0, [n3, n4, n5]);
      check('…then says so', /Real didn't send both sides' results/.test(plain(S.flHtml('set'))), plain(S.flHtml('set')));
    } else check('§3 (not built)', false, S.err);
  }

  // ============ §4 no key with ⚙ "Keep Real's answers" on: raTick's gathering is the free look — no read of its own ============
  {
    const store = { settings: { minConf: 60, apiKey: '', keepAnswers: true } }, state = { game: GAME(), sent: [] };
    const S = await setup(store, state);
    if (!S.err) {
      onScreen(S, state.game, 'nokey');
      await S.flTick(NOW);
      check('§4 (guard) no key, Keep Real\'s answers on: the free look reads nothing of its own', state.sent.length === 0, paths(state));
      await S.raTick(NOW); await sleep(20);
      const fl = store.flSt && store.flSt[`ncaaw:${GID}`];
      check('…raTick\'s gathering (collect) is kept as the free look', !!fl && !!fl.x && /AWY 52 – HOM 88 · total 140 · HOM by 36/.test(plain(S.flHtml('set'))), plain(S.flHtml('set')));
      const before = state.sent.length; await S.flTick(NOW + 60000);
      check('…and nothing more read for it', !!fl && !!fl.x && state.sent.length === before);
    } else check('§4 (not built)', false, S.err);
  }

  // ============ §5 soccer: the goals model (5 GETs — no season feed), its three outcomes ============
  {
    const SA = 31, SH = 32, SG = 7001;
    const gS = { id: SG, sport: 'soccer', season: 2026, status: 'scheduled', dateTime: new Date(NOW + 2 * HR).toISOString(), awayTeamId: SA, homeTeamId: SH, awayTeam: team(SA, 'AWA', 'Awayton'), homeTeam: team(SH, 'HME', 'Homeburg') };
    const it2 = (gid, sc, o, v) => item(gid, sc, o, v);
    const sch2 = { [`${SA}:2025`]: sched(2025, []), [`${SA}:2026`]: sched(2026, Array.from({ length: 10 }, (_, i) => it2(7100 + i, i % 2 ? '1-1' : '2-1', i % 2 ? 'T' : 'W', i % 2 ? '@' : 'vs'))),
      [`${SH}:2025`]: sched(2025, []), [`${SH}:2026`]: sched(2026, Array.from({ length: 10 }, (_, i) => it2(7200 + i, i % 3 ? '2-0' : '0-1', i % 3 ? 'W' : 'L', i % 2 ? '@' : 'vs'))) };
    const state = { game: gS, sent: [], sched: sch2 }, store = { settings: { minConf: 60, apiKey: '' } };
    const S = await setup(store, state);
    if (!S.err) {
      onScreen(S, gS, 'nokey'); await S.flTick(NOW);
      const p = paths(state);
      check('§5 soccer: the light and both schedules (5 GETs) — no season feed, no standings read', p.length === 5 && !p.some(x => /seasonfeed|standings/.test(x)), p);
      const h = plain(S.flHtml('set'));
      check('…"the script\'s own goals model": its score, total and three outcomes', /own goals model/.test(h) && /AWA \d\.\d – HME \d\.\d · total \d\.\d · AWA \d+% · draw \d+% · HME \d+%/.test(h), h);
      S.cur.game = { ...gS, status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 60, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 };
      state.sent.length = 0; await S.flTick(NOW + 1000); const hs = plain(S.flHtml('set'));
      const ms = /Model from here: AWA (\d\.\d) – HME (\d\.\d) · total (\d\.\d) \(±\d\.\d\) · AWA (\d+)% · draw (\d+)% · HME (\d+)%/.exec(hs);
      check('§5 soccer in play (1-0, 60\'): "Before kick-off" and "Model from here" from the score — goals, total, three outcomes; nothing read', /Before kick-off: AWA/.test(hs) && !!ms && +ms[1] >= 1 && +ms[3] >= 1 && +ms[4] > +ms[6] && state.sent.length === 0, hs);
    } else check('§5 (not built)', false, S.err);
  }

  // ============ §6 the games list: one line for each game you add, one game a turn — never a sweep of the day ============
  {
    const store = { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: true, dailyBudget: 5 } }, state = { game: GAME(), sent: [] };
    const S = await setup(store, state);
    if (!S.err) {
      Object.assign(S.cur, { key: 'nba:1', sport: 'nba', game: null, phase: 'idle' }); S.view.open = true;
      S.view.pick = { day: 0, sport: null, busy: new Set(), set: null, sel: [{ key: `ncaaw:${GID}`, sport: 'ncaaw', id: GID, label: 'AWY @ HOM', start: NOW + 3 * HR }, { key: 'ncaaw:9002', sport: 'ncaaw', id: 9002, label: 'AWY @ HOM', start: NOW + 5 * HR }, { key: 'golf:5', sport: 'golf', id: 5, label: 'NYR @ NJD', start: NOW + 2 * HR }] };
      await S.flTick(NOW); const t1 = paths(state); state.sent.length = 0;
      await S.flTick(NOW + 2000); const t2 = paths(state); state.sent.length = 0;
      await S.flTick(NOW + S.FL_TURN + 3000); const t3 = paths(state); state.sent.length = 0;
      check('§6 the picker\'s games: one a turn (the soonest first), FL_TURN apart', t1.length === 7 && t1.every(x => !/9002/.test(x)) && t2.length === 0 && t3.length === 7 && t3[0] === '/games/9002/sport/ncaaw/light', [t1.length, t2.length, t3[0]]);
      await S.flTick(NOW + 2 * S.FL_TURN + 4000); await S.flTick(NOW + 3 * S.FL_TURN + 5000);
      check('…only the games added: no sport without a model (golf), nothing else of the day', t1.length === 7 && !paths(state).some(x => /golf|\/day\//.test(x)) && state.sent.length === 0, paths(state));
      const ln = S.flLine({ sport: 'ncaaw', id: GID });
      check('§6 each basketball game added gets one line: "model: HOM by 36 · total 140"', ln === 'model: HOM by 36 · total 140', ln);
      let ph = ''; try { ph = plain(S.pickHtml()); } catch (e) { ph = String(e); }
      check('…in the picker, under the game picked', /AWY @ HOM model: HOM by 36 · total 140/.test(ph), ph.slice(0, 300));
      check('…(guard) a game with no free look: no line', S.flLine({ sport: 'golf', id: 5 }) === '' && S.flLine({ sport: 'ncaaw', id: 424242 }) === '');
      // a list's games not read yet (view.multi): the same turn reads them, and the list's row carries the line
      store.multi = { v: 1, sets: [{ id: 'm1', made: Date.now(), games: [{ key: 'ncaaw:9003', sport: 'ncaaw', id: 9003, label: 'AWY @ HOM', start: NOW + 4 * HR }, { key: `ncaaw:${GID}`, sport: 'ncaaw', id: GID, label: 'AWY @ HOM', start: NOW + 3 * HR }] }] };
      S.view.pick = null; S.view.multi = 'm1'; state.sent.length = 0;
      await S.flTick(NOW + 4 * S.FL_TURN + 6000); const t4 = paths(state);
      let mh = ''; try { mh = plain(S.multiHtml()); } catch (e) { mh = String(e); }
      check('§6 a list\'s game not read yet: read in its turn, its row says "model: HOM by 36 · total 140"', t4.length === 7 && t4[0] === '/games/9003/sport/ncaaw/light' && (mh.match(/model: HOM by 36 · total 140/g) || []).length === 2, [t4[0], mh.slice(0, 400)]);
    } else check('§6 (not built)', false, S.err);
  }

  // ============ §7 never a reading: no slot, no learner, no Claude, no Edge ============
  {
    const store = { settings: { minConf: 60, apiKey: '' } }, state = { game: GAME(), sent: [] };
    const S = await setup(store, state); // (GM_xmlhttpRequest is the loader's "nope": a Claude or Edge call would throw)
    if (!S.err) {
      await sleep(80); state.sent.length = 0; // (the page's own start-up work done first — the scorecard's walk, the shrink's — none of it the free look's)
      onScreen(S, state.game, 'nokey'); const k0 = new Set(Object.keys(store)), sv0 = JSON.stringify(Object.fromEntries([...k0].map(k => [k, store[k]])));
      await S.flTick(NOW); S.flHtml('set');
      const added = Object.keys(store).filter(k => !k0.has(k)), same = JSON.stringify(Object.fromEntries([...k0].map(k => [k, store[k]]))) === sv0;
      check('§7 a free look is no reading: it writes flSt alone — no slot, no learner, no scorecard, no pack, nothing else changed', added.join(',') === 'flSt' && same, added);
      check('…(guard) no reading on screen (cur.data, cur.preds untouched)', S.cur.data === null && Object.values(S.cur.preds || {}).every(v => !v), [S.cur.data, S.cur.preds]);
    } else check('§7 (not built)', false, S.err);
  }

  // ============ §8 the wiring and the guards ============
  {
    check('§8 the "ready" view draws the free look under its line (renderInner0)', /: cur\.step \|\| 'Ready\.'\)\}<\/div>(?:\$\{tgCurHtml\(\)[^}]*\})?\$\{flHtml\('ready'\)\}/.test(SRC)); // (1.84.55: the time of the season's own line may stand between the two)
    check('…⚙ patches it in place (patchSettings) and a list row not read yet carries its line (multiHtml)', /put\('\[data-fl\]', flHtml\('set'\), true\)/.test(SRC) && /\(flLine\(g(?:, [^)]*\)?)?\)\)\}\$\{nws\}\$\{nop\}/.test(SRC));
    // hoopsModel with a scoring shape handed in gives what it gives without one (guard)
    let S; try { S = load0(['hoopsModel'], { settings: { minConf: 60 } }, FILE ? { file: FILE } : {}); } catch (e) { S = { err: String(e) }; }
    if (!S.err) {
      const sch = { [A]: Array.from({ length: 8 }, (_, i) => ({ s: SEASON, sc: '70-60', o: 'W', v: '@' })), [H]: Array.from({ length: 8 }, (_, i) => ({ s: SEASON, sc: '80-66', o: 'W', v: 'vs' })) };
      const g = GAME({ status: 'inprogress', period: 3, timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 40, homeTeamScore: 50 });
      const d = { game: g, live: true, teamIds: [A, H], flow: { sched: sch, sums: {}, now: null }, teamFeeds: [] };
      const m1 = S.hoopsModel(d, 'ncaaw'), sh = { g: Array.from({ length: 17 }, (_, k) => k / 16), n: 0 }, m2 = S.hoopsModel({ ...d, flow: { ...d.flow, shape: sh } }, 'ncaaw');
      check('§8 (guard) hoopsModel in play: the same with no pool on file and with the even shape handed in', m1 && m2 && Math.abs(m1.live.T - m2.live.T) < 1e-9, [m1 && m1.live.T, m2 && m2.live.T]);
    }
  }
  // ============ §9 basketball at the tip, 0-0: the pre-game line only (the model's clock floor would read as a drop) ============
  {
    const store = { settings: { minConf: 60, apiKey: '' } }, state = { game: GAME(), sent: [] };
    const S = await setup(store, state);
    if (!S.err) {
      onScreen(S, state.game, 'nokey'); await S.flTick(NOW);
      S.cur.game = GAME({ status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 });
      const h0 = plain(S.flHtml('set'));
      check('§9 in play at 0-0: the pre-game line, no "Model from here" yet', /AWY 52 – HOM 88 · total 140 · HOM by 36/.test(h0) && !/Model from here/.test(h0), h0);
      S.cur.game = GAME({ status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: 9, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 2 });
      await S.flTick(NOW + 1000);
      const h1 = plain(S.flHtml('set'));
      check('…a minute played (past 2% of the game): "Model from here" from the score', /Model from here: AWY \d+ – HOM \d+ · total \d+ \(±\d+\)/.test(h1), h1);
    } else check('§9 (not built)', false, S.err);
  }

  // ============ §10 a reading on its way: the games list reads the game on screen — no free look, nothing read ============
  {
    const store = { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, dailyBudget: 5 } }, state = { game: GAME(), sent: [] };
    const S = await setup(store, state);
    if (!S.err) {
      onScreen(S, state.game, 'ready', 'Automatic predictions are off.');
      S.BGQ.run = { key: `ncaaw:${GID}`, src: 'pick', claude: true, collecting: false, ctl: { signal: { aborted: false } } };
      await S.flTick(NOW);
      check('§10 (guard) your games list reads the game on screen: no free look, nothing read', S.flHtml('ready') === '' && state.sent.length === 0, paths(state));
      // the picker: a game the list reads now is skipped, the next one read
      S.BGQ.run = { key: 'ncaaw:9002', src: 'pick', claude: true, collecting: false, ctl: { signal: { aborted: false } } };
      Object.assign(S.cur, { key: 'nba:1', sport: 'nba', game: null, phase: 'idle' });
      S.view.pick = { day: 0, sport: null, busy: new Set(), set: null, sel: [{ key: 'ncaaw:9002', sport: 'ncaaw', id: 9002, label: 'AWY @ HOM', start: NOW + 2 * HR }, { key: 'ncaaw:9004', sport: 'ncaaw', id: 9004, label: 'AWY @ HOM', start: NOW + 5 * HR }] };
      state.sent.length = 0; await S.flTick(NOW + 1000);
      check('§10 the picker: a game your list is reading now is passed over — the next one is read', state.sent.length === 7 && paths(state)[0] === '/games/9004/sport/ncaaw/light', paths(state)[0]);
      S.BGQ.run = null; S.view.pick = null;
    } else check('§10 (not built)', false, S.err);
  }

  // ============ §11 no key with ⚙ "Keep Real's answers" on: a list's games are never read for their line either ============
  {
    const store = { settings: { minConf: 60, apiKey: '', keepAnswers: true } }, state = { game: GAME(), sent: [] };
    const S = await setup(store, state);
    if (!S.err) {
      Object.assign(S.cur, { key: 'nba:1', sport: 'nba', game: null, phase: 'nokey' }); S.view.open = true;
      S.view.pick = { day: 0, sport: null, busy: new Set(), set: null, sel: [{ key: `ncaaw:${GID}`, sport: 'ncaaw', id: GID, label: 'AWY @ HOM', start: NOW + 3 * HR }] };
      await S.flTick(NOW); await S.flTick(NOW + 60000);
      check('§11 (guard) no key, Keep Real\'s answers on: the picker\'s games are not read for the free look', state.sent.length === 0, paths(state));
    } else check('§11 (not built)', false, S.err);
  }

  // ============ §13 two tabs at once: the second never reads what the first has (storage looked at again right before a read) ============
  {
    const store = { settings: { minConf: 60, apiKey: '' } }, st1 = { game: GAME(), sent: [] }, st2 = { game: GAME(), sent: [] };
    const S1 = await setup(store, st1), S2 = await setup(store, st2);
    if (!S1.err && !S2.err) {
      onScreen(S1, st1.game, 'nokey'); onScreen(S2, st2.game, 'nokey');
      S1.flLine({ sport: 'ncaaw', id: GID }); // (tab 1 has looked at storage: nothing kept yet)
      await S2.flTick(NOW); await S1.flTick(NOW + 1000);
      check('§13 (guard) another tab read the game a moment ago: this tab, its last look at storage still fresh, reads nothing', st2.sent.length === 7 && st1.sent.length === 0, [st2.sent.length, st1.sent.length]);
      check('…and shows the free look the other tab read', /AWY 52 – HOM 88/.test(plain(S1.flHtml('set'))));
    } else check('§13 (not built)', false, S1.err || S2.err);
  }

  // ============ §14 in play: the model's scoring shape (2500 storage reads at most) is made off the draw, in slices — never in a draw ============
  {
    const flowReads = { n: 0 }, base = { settings: { minConf: 60, apiKey: '' } };
    const store = new Proxy(base, { get(t, k) { if (typeof k === 'string' && k.startsWith('flow2:')) flowReads.n++; return t[k]; } });
    const state = { game: GAME(), sent: [] };
    let S; try { S = load0(['~flTick', '~flHtml', '~flShapeMake', '~flShape', 'flowPut', 'cacheFlush', 'scoringShape', 'wrappedFetch', 'cur', 'view'], store, { fetch: realFor(state), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)), win: XHR, ...(FILE ? { file: FILE } : {}) }); } catch (e) { S = { err: String(e) }; }
    let built = false; try { built = !S.err && typeof S.flShapeMake === 'function'; } catch { built = false; }
    if (built) {
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } }); state.sent.length = 0;
      const tl = k => [Math.round(k * 4.4 + (k > 12 ? (k - 12) * 1.5 : 0)), Math.round(k * 4.6 + (k > 12 ? (k - 12) * 2 : 0))]; // (a late-heavy made-up shape)
      for (let i = 0; i < 450; i++) S.flowPut('ncaaw', 70000 + i, { tl: Array.from({ length: 17 }, (_, k) => tl(k + (i % 3 === 0 && k ? 0.2 : 0))), lab: ['1st', '2nd', '3rd', '4th'], fv: 1 });
      S.cacheFlush();
      onScreen(S, state.game, 'nokey'); await S.flTick(NOW);
      S.cur.game = GAME({ status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 30, homeTeamScore: 55 });
      flowReads.n = 0; const h0 = plain(S.flHtml('set')); const inDraw = flowReads.n;
      check('§14 in play, its shape not made yet: the draw reads none of the 450 summaries on file — the pre-game numbers meanwhile', inDraw === 0 && /AWY 52 – HOM 88/.test(h0) && !/Model from here/.test(h0), { inDraw, h0: h0.slice(0, 120) });
      flowReads.n = 0; await S.flTick(NOW + 2000); const made = flowReads.n, h1 = plain(S.flHtml('set')), sh = S.flShape('ncaaw'), ref = S.scoringShape('ncaaw', {});
      check('…made off the draw (flTick), from every summary on file: "Model from here" — no read of Real for it', made === 450 && /Model from here: AWY \d+ – HOM \d+/.test(h1) && state.sent.length === 7, { made, h1: h1.slice(0, 160) });
      check('§14 the shape made in slices is scoringShape\'s own (the same pool, the same numbers)', !!(sh && ref && sh.n === 450 && ref.n === 450 && sh.g.every((v, k) => Math.abs(v - ref.g[k]) < 1e-12)), { sh: sh && sh.n, ref: ref && ref.n });
      flowReads.n = 0; S.cur.game = { ...S.cur.game, awayTeamScore: 32, timeRemainingMinutes: 4 }; const h2 = plain(S.flHtml('set'));
      check('…and a draw at the next score reads none of them again', flowReads.n === 0 && /Model from here/.test(h2), flowReads.n);
    } else check('§14 (not built)', false, S.err || 'no flShapeMake');
  }

  // ============ §12 the picker of many games: storage read once for all their lines, not once a game ============
  {
    let val, reads = 0; const store = { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: true, dailyBudget: 5 } };
    Object.defineProperty(store, 'flSt', { enumerable: true, configurable: true, get() { reads++; return val; }, set(v) { val = v; } });
    const entry = { ask: NOW, n: 1, ok: NOW, x: { v: 1, s: SEASON, t: [A, H], k: ['AWY', 'HOM'], sch: { [A]: [[SEASON, '70-60', 'W', '@'], [SEASON, '60-70', 'L', 'vs'], [SEASON, '66-64', 'W', '@']], [H]: [[SEASON, '80-60', 'W', 'vs'], [SEASON, '82-62', 'W', '@'], [SEASON, '78-58', 'W', 'vs']] } } };
    val = { 'ncaaw:8000': entry };
    const state = { game: GAME(), sent: [] }, S = await setup(store, state);
    if (!S.err) {
      Object.assign(S.cur, { key: 'nba:1', sport: 'nba', game: null, phase: 'idle' }); S.view.open = true;
      const sel = [{ key: 'ncaaw:8000', sport: 'ncaaw', id: 8000, label: 'AWY @ HOM', start: NOW + HR }, ...Array.from({ length: 11 }, (_, i) => ({ key: `ncaaw:${8001 + i}`, sport: 'ncaaw', id: 8001 + i, label: `T${i} @ U${i}`, start: NOW + 2 * HR }))];
      S.view.pick = { day: 0, sport: null, busy: new Set(), set: null, sel };
      reads = 0; let ph = ''; try { ph = plain(S.pickHtml()); ph += ' ' + plain(S.pickHtml()); } catch (e) { ph = String(e); }
      check('§12 the picker\'s 12 games drawn twice: Tampermonkey\'s storage read once for every line (not once a game, not at each draw)', reads === 1 && /AWY @ HOM model: HOM by \d+ · total \d+/.test(ph), { reads, ph: ph.slice(0, 120) });
    } else check('§12 (not built)', false, S.err);
  }
  // ============ review of 1.65.0 h ============
  // §15 (H1) basketball's last seconds: "Model from here" runs down with the clock — fracLeft's 3% floor held ~3% of the game's points to come
  {
    const store = { settings: { minConf: 60, apiKey: '' } }, state = { game: GAME(), sent: [] };
    const S = await setup(store, state);
    if (!S.err) {
      onScreen(S, state.game, 'nokey'); await S.flTick(NOW);
      const at = async (m, sec, a, h, t) => { S.cur.game = GAME({ status: 'inprogress', period: 4, periodName: '4th', timeRemainingMinutes: m, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h }); await S.flTick(t); return plain(S.flHtml('set')); };
      const tot = h => +((/Model from here: AWY \d+ – HOM \d+ · total (\d+)/.exec(h) || [])[1]);
      const h90 = await at(1, 30, 60, 60, NOW + 1000), h5 = await at(0, 5, 60, 60, NOW + 2000), h0 = await at(0, 0, 60, 60, NOW + 3000), hw = await at(0, 0, 58, 61, NOW + 4000);
      check('§15 (H1) 60-60 with 0:05 left in the 4th: the model\'s total is the score and a point at most (it held ~124 — 3% of a game still to come)', tot(h5) <= 121 && tot(h90) > tot(h5), [tot(h90), tot(h5), h5]);
      check('…at 0:00 of the 4th, level: "total 120 · level: overtime next", no ± (regulation\'s total is settled)', /Model from here: AWY 60 – HOM 60 · total 120 · level: overtime next/.test(h0) && !/Model from here:[^·]*·[^(]*\(±/.test(h0), h0);
      check('…at 0:00 of the 4th, not level: the score itself, no ±', /Model from here: AWY 58 – HOM 61 · total 119 (?!\(±|·)/.test(hw), hw);
      const h2 = await at(5, 0, 40, 50, NOW + 5000).then(() => { S.cur.game = GAME({ status: 'inprogress', period: 2, periodName: 'Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 30, homeTeamScore: 40 }); return plain(S.flHtml('set')); });
      check('…(guard) at half-time (0:00 of the 2nd): the model\'s rest of the game, with its ±', /Model from here: AWY \d+ – HOM \d+ · total \d+ \(±\d+\)/.test(h2) && tot(h2) > 100, h2);
    } else check('§15 (not built)', false, S.err);
  }
  // §16 (H1) basketball's first seconds: no "Model from here" before 2% of the game is played — hoopsModel's own floor read a first basket as a drop
  {
    const store = { settings: { minConf: 60, apiKey: '' } }, state = { game: GAME(), sent: [] };
    const S = await setup(store, state);
    if (!S.err) {
      onScreen(S, state.game, 'nokey'); await S.flTick(NOW);
      S.cur.game = GAME({ status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: 9, timeRemainingSeconds: 45, awayTeamScore: 0, homeTeamScore: 2 });
      await S.flTick(NOW + 1000); const h = plain(S.flHtml('set'));
      check('§16 (H1) 0-2 with 15 seconds played: the pre-game line, labelled "Before tip:", no "Model from here" yet', /Before tip: AWY 52 – HOM 88 · total 140/.test(h) && !/Model from here/.test(h), h);
    } else check('§16 (not built)', false, S.err);
  }
  // §17 (H2) no key, "Keep Real's answers" on: a later gathering Real failed part of never takes away the inputs an earlier one kept
  {
    const store = { settings: { minConf: 60, apiKey: '', keepAnswers: true } }, state = { game: GAME(), sent: [] };
    const S = await setup(store, state);
    if (!S.err) {
      onScreen(S, state.game, 'nokey');
      await S.raTick(NOW); await sleep(30);
      const e0 = store.flSt && store.flSt[`ncaaw:${GID}`], n0 = e0 && e0.x ? Object.values(e0.x.sch).map(l => l.length) : null;
      const live = GAME({ status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 8, homeTeamScore: 12 });
      S.cur.game = live; state.game = live; state.fail = /schedule|seasonfeed/;
      await S.raTick(NOW + 60000); await sleep(30);
      const e1 = store.flSt && store.flSt[`ncaaw:${GID}`], n1 = e1 && e1.x ? Object.values(e1.x.sch).map(l => l.length) : null, h = plain(S.flHtml('set'));
      check('§17 (H2) the first look in play, Real failing the schedules and season feeds: each side\'s results kept from the first gathering', !!n0 && n0.join() === '3,12' && !!n1 && n1.join() === n0.join() && Array.isArray(e1.x.fd) && e1.x.fd.every(Boolean), { n0, n1, fd: e1 && e1.x && e1.x.fd });
      check('…the model and its ⚠ stay ("Before tip: AWY 52 – HOM 88", "Real lists 3 of its 10 games")', /Before tip: AWY 52 – HOM 88/.test(h) && /⚠ AWY: Real lists 3 of its 10 games/.test(h) && !/too few/.test(h), h);
    } else check('§17 (not built)', false, S.err);
  }
  // §18 (H3) a games list of read games: looked for once, never again at each turn (a whole saved reading cloned out of storage each look)
  {
    const N = 6, games = Array.from({ length: N }, (_, i) => ({ key: `ncaaw:${8100 + i}`, sport: 'ncaaw', id: 8100 + i, label: `T${i} @ U${i}`, start: NOW + 2 * HR }));
    const base = { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: true, dailyBudget: 5 }, multi: { v: 1, sets: [{ id: 'm1', made: NOW, games }] } };
    for (const g of games) base[`pred:ncaaw:${g.id}`] = { at: NOW - HR, sport: 'ncaaw', pred: { betsV: 999, winner: { team: 'U', win_probability: 60 } } };
    let predReads = 0; const store = new Proxy(base, { get(t, k) { if (typeof k === 'string' && k.startsWith('pred:')) predReads++; return t[k]; } });
    const state = { game: GAME(), sent: [] }, S = await setup(store, state);
    if (!S.err) {
      Object.assign(S.cur, { key: 'nba:1', sport: 'nba', game: null, phase: 'idle' }); S.view.open = true; S.view.multi = 'm1';
      predReads = 0; await S.flTick(NOW); const r1 = predReads;
      predReads = 0; await S.flTick(NOW + 15000); await S.flTick(NOW + 30000); await S.flTick(NOW + 45000); const r2 = predReads;
      check('§18 (H3) a list of 6 read games shown: the first turn looks each up once (its pre-game slot alone), the next turns look up none — nothing read of Real', r1 > 0 && r1 <= N && r2 === 0 && state.sent.length === 0, { r1, r2, sent: state.sent.length });
    } else check('§18 (not built)', false, S.err);
  }
  // §19 (H4) a list you stopped: none of its games read for their line
  {
    const games = [9101, 9102, 9103].map((id, i) => ({ key: `ncaaw:${id}`, sport: 'ncaaw', id, label: 'AWY @ HOM', start: NOW + (2 + i) * HR }));
    const store = { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: true, dailyBudget: 5 }, multi: { v: 1, sets: [{ id: 'm1', made: NOW, stop: NOW - 60000, games }] } };
    const state = { game: GAME(), sent: [] }, S = await setup(store, state);
    if (!S.err) {
      Object.assign(S.cur, { key: 'nba:1', sport: 'nba', game: null, phase: 'idle' }); S.view.open = true; S.view.multi = 'm1';
      for (let i = 0; i < 3; i++) await S.flTick(NOW + i * (S.FL_TURN + 1000));
      check('§19 (H4) a stopped list shown: nothing read of Real for its games\' lines (on 1.64.5 nothing reads: a guard there)', state.sent.length === 0, paths(state));
      store.multi.sets[0].stop = undefined; delete store.multi.sets[0].stop; await S.flTick(NOW + 4 * (S.FL_TURN + 1000));
      check('…resumed: its first game read in its turn', state.sent.length === 7 && paths(state)[0] === '/games/9101/sport/ncaaw/light', paths(state)[0]);
    } else check('§19 (not built)', false, S.err);
  }
  // §20 (H5) in play the pre-game numbers are always labelled; the scoring shape is made with no sign-in heard (it reads nothing of Real's)
  {
    const entry = { ask: NOW, n: 1, ok: NOW, x: { v: 1, s: SEASON, t: [A, H], k: ['AWY', 'HOM'], sch: { [A]: [[SEASON, '70-60', 'W', '@'], [SEASON, '60-70', 'L', 'vs'], [SEASON, '66-64', 'W', '@']], [H]: [[SEASON, '80-60', 'W', 'vs'], [SEASON, '82-62', 'W', '@'], [SEASON, '78-58', 'W', 'vs']] } } };
    const store = { settings: { minConf: 60, apiKey: '' }, flSt: { [`ncaaw:${GID}`]: entry } }, state = { game: GAME(), sent: [] };
    const S = L0(store, { fetch: realFor(state), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)), win: XHR }); // (no sign-in heard)
    if (!S.err) {
      onScreen(S, GAME({ status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 30, homeTeamScore: 55 }), 'nokey');
      const h0 = plain(S.flHtml('set'));
      check('§20 (H5) in play, before the model from here is made: the pre-game line says "Before tip:"', /Before tip: AWY \d+ – HOM \d+ · total \d+/.test(h0), h0);
      for (let i = 0; i < 2; i++) await S.flTick(NOW + i * 15000);
      const h1 = plain(S.flHtml('set'));
      check('…a tab with no sign-in heard: "Model from here" still made (the shape is on file, not Real\'s) — nothing read', /Model from here: AWY \d+ – HOM \d+/.test(h1) && state.sent.length === 0, [h1, paths(state)]);
      const g = { sport: 'ncaaw', id: GID, start: NOW + HR };
      const l0 = S.flLine(g), l1 = S.flLine({ ...g, start: NOW - HR }), l2 = S.flLine(g, true);
      check('§20 (H5) a list game started: "model before the start: …" (the LIVE row\'s, or its start passed); not started: "model: …"', /^model: HOM by \d+ · total \d+$/.test(l0) && /^model before the start: HOM by \d+ · total \d+$/.test(l1) && /^model before the start: /.test(l2), [l0, l1, l2]);
    } else check('§20 (not built)', false, S.err);
  }
  done();
})();
