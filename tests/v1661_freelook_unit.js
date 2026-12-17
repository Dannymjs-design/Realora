// The free look with no API key and "Keep Real's answers" on (the helper browser's notes, Dec 16 2026, v1.66.0: on CLE @ ORL, DUKE @ UCLA
// and MORE @ TENN the short no-key view showed "Real Predictor · no API key … 3.5 MB kept … Save Real's answers · ⚙ Add a key" and no free
// look; "🔧 report not found in the folded v1.66.0 panel"). Its file of Real's answers: CLE @ ORL gathered twice (23:01:49 → 23:01:58, and
// 23:20:57 → 23:21:46), each try reading both sides' schedules and then stopping — the tab left the front — so collect() never returned
// and raTick's flKeep (after the whole gathering) never ran; DUKE @ UCLA and MORE @ TENN: a light read as their tab came to the front and
// no gathering after (raTick runs on an 18 s interval only). Made-up fixtures.
//   node tests/v1661_freelook_unit.js            (7 of its 10 checks fail on 1.66.0)
//   RP_FILE=<a copy of the script> node v1661_freelook_unit.js
'use strict';
process.env.TZ = 'UTC';
const path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const NAMES = ['~raTick', '~flHtml', '~noKeyHtml', '~onClick', 'settings', 'cur', 'view', 'wrappedFetch'];
const json = (status, body) => ({ status, ok: status >= 200 && status < 300, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body) });
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const XHR = { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } };
const NOW = Date.now(), HR = 3600e3;

// ---- a made-up Real (v165h_unit's): an ncaaw game, AWY (3 results listed) @ HOM (12) ----
const A = 11, H = 22, GID = 9001, SEASON = 2027, KEY = `ncaaw:${GID}`;
const team = (id, key, name) => ({ id, key, name, displayName: name, conference: 'X' });
const GAME = { id: GID, sport: 'ncaaw', season: SEASON, seasonType: 'regularseason', status: 'scheduled', dateTime: new Date(NOW + 3 * HR).toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: team(A, 'AWY', 'Away U'), homeTeam: team(H, 'HOM', 'Home U'), period: 1, timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 };
const item = (gid, sc, o, v) => ({ type: 'game', gameId: gid, status: 'final', outcome: o, scoreLabel: sc, venueLabel: v, dateLabel: 'Nov 3', opponent: { id: 900 + (gid % 50) } });
const sched = (season, items) => ({ schedule: { season, summary: {}, filters: [], sections: items.length ? [{ title: 'November', items }] : [] } });
const SCHED = {
  [`${A}:${SEASON - 1}`]: sched(SEASON - 1, []),
  [`${A}:${SEASON}`]: sched(SEASON, [item(5001, '65-79', 'L', '@'), item(5002, '40-123', 'L', '@'), item(5003, '63-95', 'L', '@')]),
  [`${H}:${SEASON - 1}`]: sched(SEASON - 1, []),
  [`${H}:${SEASON}`]: sched(SEASON, Array.from({ length: 12 }, (_, i) => item(6001 + i, i % 2 ? '102-48' : '101-46', 'W', 'vs'))),
};
const FEED = { [A]: { games: [], statsInfo: { games: 10, season: SEASON, stats: { Offense: [{ label: 'ppg', value: '57.9' }], Defense: [{ label: 'oppg', value: '74.3' }] } } }, [H]: { games: [], statsInfo: { games: 12, season: SEASON, stats: { Offense: [{ label: 'ppg', value: '101.5' }], Defense: [{ label: 'oppg', value: '47.0' }] } } } };
// state.hang: paths Real never answers — the page frozen mid-read, then gone (the helper's tab left the front; its next look was a reload)
function realFor(state) {
  return async url => {
    const p = String(url).replace(/^https:\/\/[^/]+/, ''); state.sent.push(p);
    if (state.hang && state.hang.test(p)) return new Promise(() => {});
    let m;
    if (/^\/games\/\d+\/sport\/[a-z]+\/light$/.test(p)) return json(200, { game: GAME });
    if ((m = /^\/teams\/(\d+)\/sport\/[a-z]+\/schedule\?season=(\d+)$/.exec(p))) return json(200, SCHED[`${m[1]}:${m[2]}`] || sched(+m[2], []));
    if ((m = /^\/teams\/(\d+)\/sport\/[a-z]+\/seasonfeed\?season=\d+$/.exec(p))) return json(200, FEED[m[1]] || { games: [] });
    return json(200, {});
  };
}
// (timers: short, except READ_LIMIT's 25 s — a frozen page's read is never given up either)
const timer = (fn, ms) => (ms >= 20000 ? 0 : setTimeout(fn, Math.min(ms, 3)));
async function setup(state) {
  const store = { settings: { minConf: 60, apiKey: '', keepAnswers: true, noKeyShort: true } };
  let S; try { S = load0(NAMES, store, { fetch: realFor(state), setTimeout: timer, win: XHR, ...(FILE ? { file: FILE } : {}) }); } catch (e) { return { err: String(e).slice(0, 200) }; }
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } }); // (Real's sign-in heard)
  state.sent.length = 0;
  Object.assign(S.cur, { watch: { id: GID, sport: 'ncaaw' }, key: KEY, game: GAME, sport: 'ncaaw', phase: 'nokey', step: '', data: null }); S.view.open = true; S.view.settings = false;
  return { S, store };
}
const until = async (f, ms = 1500) => { for (let t = 0; t < ms; t += 10) { if (f()) return true; await sleep(10); } return !!f(); };

(async () => {
  // ---- §1 a gathering cut short after both sides' schedules (CLE @ ORL, both tries) still leaves the free look ----
  {
    const state = { sent: [], hang: /\/momentum$/ }, L = await setup(state);
    if (!L.err) {
      const { S, store } = L;
      S.raTick(NOW); // (never settles: the page froze in the past games' timelines, as the helper's 23:01:58)
      await until(() => state.sent.some(p => /\/momentum$/.test(p)));
      check('(guard) the gathering read both sides\' schedules, then stopped in the past games\' timelines (the file: schedules 23:01:57, momentum 23:01:58, nothing after)',
        state.sent.filter(p => /\/schedule\?season=/.test(p)).length === 4 && state.sent.some(p => /\/momentum$/.test(p)), state.sent.filter(p => /schedule|momentum/.test(p)).slice(0, 6));
      await sleep(30);
      const e = store.flSt && store.flSt[KEY], h = plain(S.flHtml('set'));
      check('§1 no key, Real\'s answers kept, the gathering cut short past the schedules: the free look is kept from them (collect\'s schedule step → flKeep), not only when the whole gathering returns',
        !!e && !!e.x && Array.isArray(e.x.t) && e.x.t.join() === `${A},${H}`, e ? Object.keys(e) : null);
      check('…and the short view shows it ("Free look … AWY n – HOM n · total n · HOM by n") — the helper\'s "NO free-look line"',
        /Free look/.test(h) && /AWY \d+ – HOM \d+ · total \d+ · HOM by \d+/.test(h), h.slice(0, 200));
      check('…no read of its own for it (raTick\'s gathering is still the free look\'s — CLAUDE.md)', !state.sent.some(p => /\/seasonfeed\?season=/.test(p)), state.sent.filter(p => /seasonfeed/.test(p)));
    } else check('§1 (not loaded)', false, L.err);
  }
  // ---- §2 while raTick gathers the game on screen, the free look says so (it said nothing at all) ----
  {
    const state = { sent: [], hang: /\/schedule\?season=/ }, L = await setup(state);
    if (!L.err) {
      const { S } = L;
      S.raTick(NOW);
      await until(() => state.sent.some(p => /\/schedule\?season=/.test(p)));
      const h = plain(S.flHtml('set'));
      check('§2 the gathering under way, before the schedules: "Free look: reading both sides\' results from Real…" (1.66.0: an empty line — the free look\'s own read says it, raTick\'s didn\'t)',
        /Free look: reading both sides' results from Real/.test(h), h.slice(0, 160));
    } else check('§2 (not loaded)', false, L.err);
  }
  // ---- §3 the first gathering starts when the game shows, not on raTick's next 18 s turn (DUKE @ UCLA, MORE @ TENN: a light, no gathering) ----
  {
    const state = { sent: [] }, L = await setup(state);
    if (!L.err) {
      const { S, store } = L;
      S.flHtml('set'); S.flHtml('set'); // (the short view drawn twice; setInterval never fires here)
      await until(() => !!(store.flSt && store.flSt[KEY] && store.flSt[KEY].x), 1500);
      const lights = state.sent.filter(p => p === `/games/${GID}/sport/ncaaw/light`).length;
      check('§3 the short view showing a game with no free look kicks raTick at once: its gathering starts (1.66.0: nothing until the 18 s interval — a tab in front for less never gathered)',
        lights >= 1 && state.sent.some(p => /\/schedule\?season=/.test(p)), state.sent.slice(0, 4));
      check('…once a game: one gathering for two draws', lights === 1, lights);
      await until(() => /Real lists 3 of its 10 games/.test(plain(S.flHtml('set'))), 2000);
      const h3 = plain(S.flHtml('set'));
      check('…and when the whole gathering ends, its season feeds are merged in (flMerge): the full model and its ⚠, as 1.66.0 showed after a whole gathering',
        /AWY 52 – HOM 88 · total 140 · HOM by 36/.test(h3) && /⚠ AWY: Real lists 3 of its 10 games/.test(h3), h3.slice(0, 260));
    } else check('§3 (not loaded)', false, L.err);
  }
  // ---- §4 🔧 and 📈 on the short no-key view ("🔧 report not found in the folded v1.66.0 panel") ----
  {
    const state = { sent: [] }, L = await setup(state);
    if (!L.err) {
      const { S } = L, h = S.noKeyHtml();
      check('§4 the short no-key view\'s foot has 🔧 (the problem report) and 📈, beside ⚙ Add a key', /data-act="diag"/.test(h) && /data-act="record"/.test(h) && /data-act="settings"/.test(h), plain(h).slice(-80));
      const el = { dataset: { act: 'diag' } }; S.onClick({ target: { closest: sel => (/data-act/.test(sel) ? el : null) } });
      check('…and its 🔧 opens the report (view.diag)', S.view.diag === true, S.view.diag);
    } else check('§4 (not loaded)', false, L.err);
  }
  done();
})();
