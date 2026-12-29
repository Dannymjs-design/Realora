// 1.65.2 — the panel with no API key, from the helper browser's LR @ TEX notes (Dec 16 2026): ⚙ reopened on every page load over Real's
// feed, its Done did not close it, a fold was undone at the next look at the game, and folded the panel kept none of Real's answers; after
// a reload the free look showed "Before tip" alone. Made-up fixtures.
//   node tests/v1652_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const NEW = ['noKeyHtml', 'headHtml', 'flTick', 'onClick'];
const NAMES = [...NEW.map(n => `~${n}`), 'settings', 'cur', 'view', 'wrappedFetch'];
const L = (store, o = {}) => {
  let S; try { S = load0(NAMES, store, { ...o, ...(FILE ? { file: FILE } : {}) }); } catch (e) { return { err: String(e).slice(0, 200) }; }
  const F = {}; for (const n of NEW) { try { F[n] = S[n]; } catch { F[n] = undefined; } }
  return { S, F };
};
const json = (status, body) => ({ status, ok: status >= 200 && status < 300, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body) });
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();
const XHR = { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } };
const NOW = Date.now(), GID = 9101;
const GAME = { id: GID, sport: 'ncaaw', season: 2027, seasonType: 'regularseason', status: 'scheduled', dateTime: new Date(NOW + 3 * 3600e3).toISOString(), awayTeamId: 11, homeTeamId: 22, awayTeam: { id: 11, key: 'AWY', name: 'Away' }, homeTeam: { id: 22, key: 'HOM', name: 'Home' }, awayTeamScore: 0, homeTeamScore: 0, period: 0 };
const act = (S, a) => { const el = { dataset: { act: a } }; S.onClick({ target: { closest: sel => (/data-act/.test(sel) ? el : null) } }); };

(async () => {
  // ---- §1 Done with no key: ⚙ closes to the short view, kept from then on ----
  {
    const store = { settings: { minConf: 60, apiKey: '', keepAnswers: true } }, L1 = L(store);
    check('(guard) loads', !L1.err, L1.err);
    if (!L1.err) {
      const { S, F } = L1;
      check('the short view is built (noKeyHtml)', typeof F.noKeyHtml === 'function');
      Object.assign(S.cur, { key: `ncaaw:${GID}`, sport: 'ncaaw', game: GAME, watch: { id: GID, sport: 'ncaaw' }, phase: 'nokey' }); S.view.open = true; S.view.settings = true;
      if (typeof F.onClick === 'function') act({ onClick: F.onClick }, 'closeSettings');
      check('§1 no key: Done leaves ⚙ (view.settings off) and the short view is kept as a setting (noKeyShort, stored) — the helper\'s "Done … did NOT close them"',
        S.view.settings === false && S.settings.noKeyShort === true && store.settings && store.settings.noKeyShort === true, [S.view.settings, S.settings.noKeyShort, store.settings && store.settings.noKeyShort]);
      const h = typeof F.noKeyHtml === 'function' ? F.noKeyHtml() : '', t = plain(h);
      check('…the short view: "No API key: the panel asks Claude nothing", Real\'s answers kept with their Save button, ⚙ to add a key — never Settings\' whole list',
        /data-view="nokey"/.test(h) && /No API key: the panel asks Claude nothing/.test(t) && /data-ra/.test(h) && /Save Real's answers/.test(t) && /data-act="settings"/.test(h) && !/Predict automatically|Daily budget/i.test(t), t.slice(0, 300));
      check('…the draw: ⚙ with no key only until its first Done, then the short view (renderInner0)',
        /if \(view\.settings \|\| nkSet\(\)\)/.test(SRC) && /nkSet = \(\) => cur\.phase === 'nokey' && !noKeyShortOn\(\) && !view\.sx;/.test(SRC) /* (1.87.2: never over Stats) */ && /if \(cur\.phase === 'nokey'\) \{ const nv = [^\n]{0,80}if \(nv\) \{ noKeyPatch\(nv\); return; \} ui\.body\.innerHTML = noKeyHtml\(\);/.test(SRC));
      check('…drawn once, then patched (a draw in the middle of a click would swallow it): the free look and the answers line in place', /function noKeyPatch\(nv\)/.test(SRC) && /<div data-view="nokey"><div data-fl>\$\{fl\}<\/div>/.test(SRC));
      const head = () => (typeof F.headHtml === 'function' ? plain(F.headHtml()) : '');
      check('§1b the head, open on the short view: "Realora · no API key"', /Realora · no API key/.test(head()), head().slice(0, 120)); // (1.81.0: the owner: "change panel name to Realora")
      S.view.open = false;
      check('…folded with Keep Real\'s answers on: it says nothing is kept while folded (raTick needs the panel open)', /folded: Real's answers aren't kept/.test(head()), head().slice(0, 120));
      S.settings.keepAnswers = false; S.view.open = true; S.settings.noKeyShort = false;
      check('…(guard) before any Done: "Add your Claude API key", as before', /Add your Claude API key/.test(head()), head().slice(0, 120));
    }
  }
  // ---- §2 with a key, Done changes no no-key setting ----
  {
    const store = { settings: { minConf: 60, apiKey: 'sk-ant-made-up-key-for-a-test-0000000000' } }, L2 = L(store);
    if (!L2.err && typeof L2.F.onClick === 'function') {
      const { S, F } = L2; S.view.settings = true; act({ onClick: F.onClick }, 'closeSettings');
      check('§2 (guard) with a key, Done closes ⚙ and leaves noKeyShort alone', S.view.settings === false && S.settings.noKeyShort !== true, S.settings.noKeyShort);
    } else check('§2 (not loaded)', false, L2.err);
  }
  // ---- §3 run() never opens a folded panel for "no key" ----
  check('§3 no key: a look at the game opens the panel only where you left it open (run(), both "no key" paths) — a fold was undone at the next look',
    (SRC.match(/cur\.phase = 'nokey';[^\n]{0,80}if \(settings\.open !== false\) view\.open = true;/g) || []).length === 2 && !/cur\.phase = 'nokey'; view\.open = true;/.test(SRC));
  // ---- §4 the free look reads with the panel on screen, whatever the stored fold says (a panel opened over a stored fold) ----
  {
    const store = { settings: { minConf: 60, apiKey: '', open: false } }, sent = [];
    const fetch = async (url, init) => { const p = String(url).replace(/^https:\/\/[^/]+/, ''); sent.push(p); if (/\/light$/.test(p)) return json(200, { game: GAME }); return json(200, {}); };
    const L4 = L(store, { fetch, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)), win: XHR });
    if (!L4.err && typeof L4.F.flTick === 'function') {
      const { S, F } = L4;
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } }); sent.length = 0;
      Object.assign(S.cur, { key: `ncaaw:${GID}`, sport: 'ncaaw', game: GAME, watch: { id: GID, sport: 'ncaaw' }, phase: 'nokey', data: null }); S.view.open = true;
      await F.flTick(NOW);
      check('§4 the panel on screen over a stored fold (settings.open false): the free look still reads (flTick gated on the panel shown, as raTick) — "Before tip" alone after a reload',
        sent.some(p => p === `/games/${GID}/sport/ncaaw/light`), sent);
      S.view.open = false; sent.length = 0; await F.flTick(NOW + 700000);
      check('…(guard) folded: nothing read', sent.length === 0, sent);
    } else check('§4 (not loaded)', false, L4.err);
  }
  // ---- §5 the busy line names no Claude call with no key ----
  check('§5 no key: the busy line reads the game from Real — never "then asking Claude"', /\$\{keyAny\(\) \? 'Reading Real\\'s data, then asking Claude' : 'Reading the game from Real'\}/.test(SRC));
  done();
})();
