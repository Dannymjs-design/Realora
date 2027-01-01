// 1.64.5, in a browser: Real's answers kept with no API key — what the helper browser's file of Dec 15 showed (the panel replayed from it
// with no key). Made-up games (IND @ CLE), a mocked Real (GET only), no Claude:
//   - a finished game with no key still shows the panel with ⚙ (where "Save Real's answers" is) — it showed only "This game has finished"
//   - ⚙'s line under "Keep Real's answers" says what is kept once the gathering has kept it — it stayed "Nothing kept yet — open a game."
//   - the gathering never reads Real's chat (/comments): nothing of it is kept or used
//   - no key, a game past halfway: the live check's automatic halftime look doesn't start a reading that only reads /light again
const puppeteer = require('puppeteer');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const base = fs.readFileSync(path.join(ROOT, 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const fast = base.replace('}, 36000);', '}, 2000);').replace('Date.now() - lastLiveCheck < 69000', 'Date.now() - lastLiveCheck < 1500').replace('Date.now() - lastAutoRun < 180000', 'Date.now() - lastAutoRun < 3000')
  .replace('setInterval(() => { raTick(); }, 18000);', 'setInterval(() => { raTick(); }, 1500);').replace('RA_FLUSH = 120000', 'RA_FLUSH = 5000');
const T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = []; let n = 0, wrong = 0;
const check = (what, ok, got) => { n++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`.slice(0, 400) : ''}`); };
const PAGE = `<!doctype html><html><head><title>Pacers vs Cavaliers | Real Sports App</title></head><body><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/77/sport/nba/feed',{headers:{'real-request-token':'t'}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'}}),2000);</script></body></html>`;
const STUBS = settings => `window.__store={"settings":${JSON.stringify(settings)}};
  window.GM_getValue=(k,d)=>window.__store[k]===undefined?d:JSON.parse(JSON.stringify(window.__store[k])); window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]};
  window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_info={script:{version:'t'}}; window.GM_xmlhttpRequest=o=>{ setTimeout(()=>o.onerror&&o.onerror({status:0}),5); return {abort(){}}; };`;
let browser;
async function open(game, settings, sink) {
  const p = await browser.newPage();
  p.on('pageerror', e => errors.push(String(e && e.message || e)));
  await p.setRequestInterception(true);
  p.on('request', r => { const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: PAGE });
    if (u.startsWith('https://web.realapp.com/')) { const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' });
      if (r.method() !== 'GET') errors.push(`a ${r.method()} to Real: ${u}`);
      const pth = u.replace('https://web.realapp.com', '').split('?')[0]; sink.push([Date.now(), pth]);
      const body = pth === '/games/77/sport/nba/light' || /\/feed$/.test(pth) ? { game } : /\/teams\/\d+\/sport\/nba$/.test(pth) ? { team: T[pth.split('/')[2]] } : { x: pth.length, pad: 'p'.repeat(6000) };
      return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); }
    return r.abort(); });
  await p.evaluateOnNewDocument(STUBS(settings));
  await p.evaluateOnNewDocument(fast);
  await p.goto('https://www.realapp.com/PacersCavs');
  return p;
}
const settle = async (sink, most = 90000) => { let k = -1, still = 0; const t0 = Date.now(); while ((still < 6 || sink.length < 10) && Date.now() - t0 < most) { await sleep(1000); if (sink.length === k) still++; else { still = 0; k = sink.length; } } };
(async () => {
  browser = await puppeteer.launch({ args: ['--no-sandbox'], ...(process.env.PUPPETEER_EXECUTABLE_PATH ? { executablePath: process.env.PUPPETEER_EXECUTABLE_PATH } : {}) });
  const START = Math.round((Date.now() + 3 * 3600e3) / 60000) * 60000;
  // ── 1. three hours before the start, no key, Keep Real's answers on: the gathering keeps Real's answers, ⚙ says so, no chat read ──
  {
    const game = { id: 77, sport: 'nba', season: 2027, status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(START).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false };
    const sink = [], p = await open(game, { apiKey: '', auto: true, open: true, learn: false, keepAnswers: true }, sink);
    await settle(sink); await sleep(12000);
    const r = await p.evaluate(() => { const h = document.getElementById('real-predictor'); const el = h && h.shadowRoot && h.shadowRoot.querySelector('[data-ra]'); return { line: el ? el.textContent.trim() : null, chunks: Object.keys(window.__store).filter(k => /^ra:c:/.test(k)).length }; });
    const reads = sink.map(x => x[1]).filter(x => !/livefeed|\/feed$/.test(x)), chat = reads.filter(x => /^\/comments\//.test(x));
    console.log(`step 1: ${reads.length} reads of the game's data, ${r.chunks} chunk(s) kept`);
    check('no key, the game gathered: Real\'s answers kept', r.chunks > 0 && reads.length > 10, r.chunks);
    check('…⚙\'s line says what is kept (not "Nothing kept yet")', r.line && !/Nothing kept yet/.test(r.line) && /kept since/.test(r.line), r.line);
    check('…and Real\'s chat was never read', chat.length === 0, chat);
    await p.close();
  }
  // ── 2. a finished game, no key: the panel still shows ⚙ and its "Save Real's answers" ─────────────────────────────────────────────
  {
    const game = { id: 77, sport: 'nba', season: 2027, status: 'final', isPostProcessed: true, isClosed: true, awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(Date.now() - 3 * 3600e3).toISOString(), period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 101, homeTeamScore: 110 };
    const sink = [], p = await open(game, { apiKey: '', auto: true, open: true, learn: false, keepAnswers: true }, sink);
    await sleep(10000);
    const r = await p.evaluate(() => { const h = document.getElementById('real-predictor'), R = h && h.shadowRoot; return { txt: R ? [...R.children].filter(e => e.tagName !== 'STYLE').map(e => e.innerText).join(' / ').replace(/\s+/g, ' ').slice(0, 200) : '', save: !!(R && R.querySelector('[data-act="raFile"]')) }; });
    check('a finished game with no key: the panel shows ⚙ with "Save Real\'s answers" (not only "This game has finished")', r.save, r.txt);
    await p.close();
  }
  // ── 3. no key, in play past halfway: no reading started by the halftime look — no second /light right behind the live check's ────────
  {
    const game = { id: 77, sport: 'nba', season: 2027, status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(Date.now() - 90 * 60000).toISOString(), period: 3, periodName: '3', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 75, isClosed: false };
    const sink = [], p = await open(game, { apiKey: '', auto: true, open: true, learn: false }, sink);
    await sleep(8000); const n0 = sink.length; await sleep(30000);
    const L = sink.slice(n0).filter(x => x[1] === '/games/77/sport/nba/light').map(x => x[0]); let pairs = 0; for (let i = 1; i < L.length; i++) if (L[i] - L[i - 1] < 400) pairs++;
    check('no key, past halfway: the live check reads /light, and no reading reads it again right behind (pairs within 400 ms)', L.length >= 5 && pairs === 0, { reads: L.length, pairs });
    await p.close();
  }
  await browser.close();
  console.log(`${n} checks, ${wrong} wrong`);
  console.log('errors', JSON.stringify(errors));
  process.exit(wrong || errors.length ? 1 : 0);
})().catch(e => { console.log('errors', JSON.stringify([String(e && e.stack || e)])); process.exit(1); });
