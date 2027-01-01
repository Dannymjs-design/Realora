// 1.65.0 (h), in a browser: the free look — the script's own scoring model where a game has no reading yet. Made-up games (AWY @ HOM,
// women's college), a mocked Real (GET only), no Claude (a call to Anthropic would be counted — none may go):
//   - no API key, three hours before the start: ⚙ (all a panel with no key shows) opens with the free look — the model's score, total and
//     margin, the ⚠ of a side Real lists under half of — from 7 GETs (the light, both schedules this season and last, both season feeds), once
//   - in play: "Model from here" from the score, patched in place in ⚙ as the score moves (⚙ is drawn once, then patched)
//   - the phone layout (iPhone 13), no key: the same free look in ⚙
//   - a key, Predict automatically off: the free look under the "Automatic predictions are off." line, Predict beside it
//   node tests/v165h.js        (RP_FILE=<another copy of the script> runs it against that copy)
const puppeteer = require('puppeteer');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const base = fs.readFileSync(process.env.RP_FILE || path.join(ROOT, 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })"); // (RP_FILE: another copy of the script)
const fast = base.replace('}, 36000);', '}, 2000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 1500').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000')
  .replace('setInterval(() => { flTick(); }, 9000 + 7);', 'setInterval(() => { flTick(); }, 1500);');
const A = 11, H = 22, GID = 77, SEASON = 2027;
const T = { [A]: { id: A, key: 'AWY', name: 'Away U', conference: 'X' }, [H]: { id: H, key: 'HOM', name: 'Home U', conference: 'X' } };
const item = (gid, sc, o, v) => ({ type: 'game', gameId: gid, status: 'final', outcome: o, scoreLabel: sc, venueLabel: v, dateLabel: 'Nov 3', opponent: { id: 900 + (gid % 50) } });
const sched = (season, items) => ({ schedule: { season, summary: {}, filters: [], sections: items.length ? [{ title: 'November', items }] : [] } });
const SCHED = {
  [`${A}:${SEASON}`]: sched(SEASON, [item(5001, '65-79', 'L', '@'), item(5002, '40-123', 'L', '@'), item(5003, '63-95', 'L', '@')]),
  [`${H}:${SEASON}`]: sched(SEASON, Array.from({ length: 12 }, (_, i) => item(6001 + i, i % 2 ? '102-48' : '101-46', 'W', 'vs'))),
};
const FEED = { [A]: { games: [], statsInfo: { games: 10, season: SEASON, stats: { Offense: [{ label: 'ppg', value: '57.9' }], Defense: [{ label: 'oppg', value: '74.3' }] } } }, [H]: { games: [], statsInfo: { games: 12, season: SEASON, stats: { Offense: [{ label: 'ppg', value: '101.5' }], Defense: [{ label: 'oppg', value: '47.0' }] } } } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = []; let n = 0, wrong = 0;
const check = (what, ok, got) => { n++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`.slice(0, 400) : ''}`); };
const PAGE = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Away U vs Home U | Real Sports App</title></head><body><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/${GID}/sport/ncaaw/feed',{headers:{'real-request-token':'t'}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'}}),4000);
</script></body></html>`;
const STUBS = settings => `window.__store={"settings":${JSON.stringify(settings)}}; window.__gm=0;
  window.GM_getValue=(k,d)=>window.__store[k]===undefined?d:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
  window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'t'}}; window.GM_xmlhttpRequest=o=>{ window.__gm++; setTimeout(()=>o.onerror&&o.onerror({status:0}),5); return {abort(){}}; };`;
let browser;
async function open(state, settings, sink, phone = false) {
  const p = await browser.newPage();
  if (phone) await p.emulate(puppeteer.KnownDevices['iPhone 13']);
  p.on('pageerror', e => errors.push(String(e && e.message || e)));
  await p.setRequestInterception(true);
  p.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: PAGE });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' });
      if (r.method() !== 'GET') errors.push(`a ${r.method()} to Real: ${u}`);
      const full = u.replace('https://web.realapp.com', ''), pth = full.split('?')[0]; sink.push([Date.now(), full]); let m;
      const body = pth === `/games/${GID}/sport/ncaaw/light` || /\/feed$/.test(pth) ? { game: state.game }
        : (m = /^\/teams\/(\d+)\/sport\/ncaaw\/schedule$/.exec(pth)) ? (SCHED[`${m[1]}:${(/season=(\d+)/.exec(full) || [])[1]}`] || sched(+(/season=(\d+)/.exec(full) || [])[1], []))
        : (m = /^\/teams\/(\d+)\/sport\/ncaaw\/seasonfeed$/.exec(pth)) ? FEED[m[1]] || { games: [] }
        : (m = /^\/teams\/(\d+)\/sport\/ncaaw$/.exec(pth)) ? { team: T[m[1]] } : { x: pth.length };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.abort(); });
  await p.evaluateOnNewDocument(STUBS(settings));
  await p.evaluateOnNewDocument(fast);
  await p.goto('https://www.realapp.com/AwayHome');
  return p;
}
// (1.82.0, the look: the free look's line laid out in cells — "AWY 52 – HOM 88 · total 140 · HOM by 36" is Margin, Score and Total, the same figures)
const PRE_FL = /Margin HOM by 36 Score 52–88 AWY – HOM Total 140/;
const panel = p => p.evaluate(() => { const h = document.getElementById('real-predictor'), R = h && h.shadowRoot; const body = R && R.querySelector('.body'); const fl = R && R.querySelector('.wibox.fl');
  return { txt: body ? body.innerText.replace(/\s+/g, ' ').trim() : '', fl: fl ? fl.innerText.replace(/\s+/g, ' ').trim() : '', settings: !!(R && R.querySelector('[data-view="settings"]')), flTop: !!(R && R.querySelector('[data-view="settings"] > [data-fl] .wibox.fl')), gm: window.__gm, st: Object.keys(window.__store.flSt || {}) }; });
const until = async (p, ok, most = 30000) => { const t0 = Date.now(); let r = await panel(p); while (!ok(r) && Date.now() - t0 < most) { await sleep(500); r = await panel(p); } return r; };
const ownReads = sink => sink.map(x => x[1]).filter(x => /\/schedule\?|\/seasonfeed\?/.test(x));
(async () => {
  browser = await puppeteer.launch({ args: ['--no-sandbox'], ...(process.env.PUPPETEER_EXECUTABLE_PATH ? { executablePath: process.env.PUPPETEER_EXECUTABLE_PATH } : {}) });
  const START = Math.round((Date.now() + 3 * 3600e3) / 60000) * 60000;
  const pre = () => ({ id: GID, sport: 'ncaaw', season: SEASON, status: 'scheduled', awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], dateTime: new Date(START).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false });
  // ── 1. no key, three hours before the start: ⚙ opens with the free look, from 7 GETs, once ────────────────────────────────────────
  {
    const state = { game: pre() }, sink = [], p = await open(state, { apiKey: '', auto: true, open: true, learn: false }, sink);
    const r = await until(p, x => /HOM by 36/.test(x.fl));
    console.log(`step 1: ${r.fl}`);
    check('no key: ⚙ opens with the free look on top — "Free look · the script\'s own scoring model, no Claude call"', r.settings && r.flTop && /^Free look · the script's own scoring model, no Claude call/.test(r.fl), r.fl);
    check('…the model\'s score, total and margin: AWY 52 – HOM 88 · total 140 · HOM by 36', PRE_FL.test(r.fl), r.fl);
    check('…⚠ AWY: Real lists 3 of its 10 games, so the model uses its season\'s numbers', /⚠ AWY: Real lists 3 of its 10 games, so the model uses its season's numbers/.test(r.fl), r.fl);
    check('…no lines, no picks, no price — and no call to Anthropic', /No lines, no picks/.test(r.fl) && !/\$|odds|price/i.test(r.fl) && r.gm === 0, { gm: r.gm });
    await sleep(6000);
    const own = ownReads(sink);
    check('…read once: both schedules this season and last, both season feeds (6 reads beside the light), GET only', own.length === 6 && new Set(own).size === 6 && own.filter(x => /schedule\?season=2026/.test(x)).length === 2 && own.filter(x => /seasonfeed\?season=2027/.test(x)).length === 2, own);
    check('…"once a game" kept in storage', r.st.includes(`ncaaw:${GID}`), r.st);
    await p.close();
  }
  // ── 2. no key, in play: "Model from here" from the score, patched in ⚙ as the score moves ────────────────────────────────────────
  {
    const live = (a, h, mm) => ({ ...pre(), status: 'inprogress', dateTime: new Date(Date.now() - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: mm, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h });
    const state = { game: live(10, 30, 5) }, sink = [], p = await open(state, { apiKey: '', auto: true, open: true, learn: false }, sink);
    const r1 = await until(p, x => /Model from here/.test(x.fl));
    console.log(`step 2: ${r1.fl}`);
    check('in play, no key: "Before tip" and "Model from here: AWY … – HOM … · total … (±…)"', /Before tip: AWY 52 – HOM 88/.test(r1.fl) && /Model from here Score \d+–\d+ AWY – HOM Total \d+ ±\d+/.test(r1.fl), r1.fl);
    const m1 = (/Model from here (Score \d+–\d+ AWY – HOM Total \d+)/.exec(r1.fl) || [])[1];
    state.game = live(18, 42, 0); // (the score moves: the live check reads it, ⚙ is patched in place)
    const r2 = await until(p, x => { const m = (/Model from here (Score \d+–\d+ AWY – HOM Total \d+)/.exec(x.fl) || [])[1]; return !!m && m !== m1; }, 40000);
    const m2 = (/Model from here (Score \d+–\d+ AWY – HOM Total \d+)/.exec(r2.fl) || [])[1];
    console.log(`  then: ${r2.fl}`);
    check('…the score moves (18-42 at the half): ⚙\'s free look patched with the model from the new score', !!m1 && !!m2 && m1 !== m2 && r2.flTop, [m1, m2]);
    check('…and still read once (no schedule or season feed read again)', ownReads(sink).length === 6, ownReads(sink));
    await p.close();
  }
  // ── 3. the phone layout, no key: the same free look in ⚙ ──────────────────────────────────────────────────────────────────────────
  {
    const state = { game: pre() }, sink = [], p = await open(state, { apiKey: '', auto: true, open: true, learn: false }, sink, true);
    const r = await until(p, x => /HOM by 36/.test(x.fl));
    const ph = await p.evaluate(() => { const h = document.getElementById('real-predictor'), R = h && h.shadowRoot; const w = R && R.querySelector('.wrap'); return { ph: !!(w && w.classList.contains('ph')), cls: w && w.className, W: innerWidth, coarse: matchMedia('(pointer: coarse)').matches }; });
    check('the phone layout (iPhone 13), no key: the free look in ⚙ — AWY 52 – HOM 88 · total 140 · HOM by 36', ph.ph && r.flTop && PRE_FL.test(r.fl), { ph, fl: r.fl });
    await p.close();
  }
  // ── 4. a key, Predict automatically off: under the "Automatic predictions are off." line, above Predict ───────────────────────────
  {
    const state = { game: pre() }, sink = [], p = await open(state, { apiKey: 'sk-ant-test', auto: false, open: true, learn: false, dailyBudget: 5 }, sink);
    const r = await until(p, x => /HOM by 36/.test(x.fl));
    const order = await p.evaluate(() => { const h = document.getElementById('real-predictor'), R = h && h.shadowRoot; const b = R && R.querySelector('.body'); if (!b) return null; const kids = [...b.children]; const i = c => kids.findIndex(e => e.matches(c) || (e.matches('.lkod') && e.querySelector(c))); /* (1.82.0: the message and its buttons in one card) */ return [i('.msg.dim'), i('.wibox.fl'), i('.foot'), b.querySelector('.foot [data-act="refresh"]') ? 1 : 0]; });
    check('a key, Predict automatically off: the free look right under its line, Predict beside it — "Predict for picks"', /Automatic predictions are off\./.test(r.txt) && /Predict for picks/.test(r.fl) && order && order[0] >= 0 && order[1] === order[0] + 1 && order[2] >= 0 && order[3] === 1, { order, fl: r.fl }); // (footTop: the buttons' row is drawn on top)
    check('…(guard) no call to Anthropic', r.gm === 0, r.gm);
    await p.close();
  }
  await browser.close();
  console.log(`${n} checks, ${wrong} wrong`);
  console.log('errors', JSON.stringify(errors));
  process.exit(wrong || errors.length ? 1 : 0);
})().catch(e => { console.log('errors', JSON.stringify([String(e && e.stack || e)])); process.exit(1); });
