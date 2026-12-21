// Continuous harness: one page for the whole game; each new snapshot replaces what "Real" answers; dumps the panel after each.
// Nothing leaves this machine: every request is answered here or aborted. No Anthropic, no Kalshi, no Edge, no outside clocks.
// Written for a basketball game (Nuggets @ Warriors, Dec 2026): the stand-in Claude below projects a 48-minute game and writes NBA-shaped
// picks — adapt it (minutes, scoring rate, markets) for another sport. See tools/watch/README.md.
// Env: GID, SPORT, A / H (team ids), KA / KH (team keys), PAGE (the game's www.realapp.com address), WORK (the folder of snapshots s00, s01…,
// team_<away>, team_<home>, past/), PRE ("away,home" pre-game points).
const puppeteer = require('puppeteer');
const fs = require('fs'), path = require('path');
const HERE = process.env.WORK || process.cwd();
const E = process.env, GID = +E.GID, SPORT = E.SPORT || 'nba', A = +E.A, H = +E.H, KA = E.KA, KH = E.KH, PAGE = E.PAGE;
if (!GID || !A || !H || !KA || !KH || !PAGE) { console.error('set GID SPORT A H KA KH PAGE (and WORK) — see README.md'); process.exit(2); }
const script = fs.readFileSync((process.env.SCRIPT || path.join(__dirname, '..', '..', '..', 'real-predictor.user.js')), 'utf8')
  .replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
const build = require(path.join(HERE,'build_tennis.js'))({ fs, path, HERE, GID, SPORT, A, H, KA, KH, E });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let S = null, cur = null;
const START = process.argv[2] || 's07';
const snaps = () => fs.readdirSync(HERE).filter(d => /^s\d\d$/.test(d) && fs.existsSync(path.join(HERE, d, 'index.json'))).sort();
let store = {}; const SF = path.join(HERE, 'store2.json'); if (fs.existsSync(SF)) store = JSON.parse(fs.readFileSync(SF, 'utf8'));
if (!store.settings) { const s0 = path.join(HERE, 'store_pre.json'); if (fs.existsSync(s0)) store = JSON.parse(fs.readFileSync(s0, 'utf8')); }
const log = s => fs.appendFileSync(path.join(HERE, 'h2.log'), `${new Date().toISOString().slice(11, 19)} ${s}\n`);
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'], executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1000 });
  let errs = [], real = [], unknown = {}, aborted = [], claude = [];
  p.on('pageerror', e => errs.push(String(e.stack || e).split('\n').slice(0, 3).join(' | ')));
  await p.exposeFunction('__claudeAns', (sys, msg) => { claude.push(sys.slice(0, 30)); try { fs.writeFileSync(path.join(HERE, cur, `ask${claude.length}_${sys.slice(9, 20).replace(/\W/g, '')}.txt`), sys + '\n\n=====USER=====\n' + (msg || '')); } catch (e) {} const o = /^You are a sharp/.test(sys) ? S.reading : /^You turn a finished/.test(sys) ? S.picks : /^You review your own/.test(sys) ? (S.gradeFn ? S.gradeFn(msg) : S.grade) : { picks: [] }; return JSON.stringify(o); });
  await p.setRequestInterception(true);
  p.on('request', r => {
    const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: `<!doctype html><html><head><title>${S.idx.title}</title></head><body style="background:#000;color:#ddd"><h1>game</h1><script>const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/${GID}/sport/${SPORT}/feed?x=1',{headers:{'Content-Type':'application/json','real-request-token':'tok','real-auth-info':'auth'}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'Content-Type':'application/json','real-request-token':'tok','real-auth-info':'auth'}}),45000);</script></body></html>` });
    if (!u.startsWith('https://web.realapp.com/')) { if (!u.startsWith('data:') && !u.startsWith('blob:')) aborted.push(u.slice(0, 80)); return r.abort(); }
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS' };
    if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' });
    const full = u.replace('https://web.realapp.com', ''), pth = full.split('?')[0]; real.push(r.method() + ' ' + full);
    let body = {}, m; const { G, stats, feed, polls, markets, teamGet, pastBox, pastFeed, playerLog } = S;
    if ((m = /^\/games\/(\d+)\/sport\/\w+\/(light|stats|players|posts|feed|momentum|plays|gamelineup|teamselect|shotchart|scorebook|situational-insight)$/.exec(pth))) {
      const id = +m[1], what = m[2], mine = id === GID;
      if (mine) { if (what === 'light') body = { game: G }; else if (what === 'stats') body = stats || {}; else if (what === 'players') body = { players: feed.players || [] }; else if (what === 'posts') body = { posts: feed.posts || [] }; else if (what === 'feed') body = /x=1/.test(full) ? { game: G } : (/view=all/.test(full) && S.allF ? S.allF : feed); else if (what === 'plays') body = { plays: (feed.plays || []).slice(0, 15) }; else body = {}; }
      else { if (what === 'stats') body = pastBox(id) || {}; else if (what === 'feed') body = pastFeed(id) || {}; else body = {}; }
    } else if ((m = /^\/teams\/(\d+)\/sport\/\w+\/recentgames$/.exec(pth))) { const sf = teamGet(+m[1], /seasonfeed$/); body = { games: (sf?.games || []).filter(g => g.isClosed || g.status === 'final' || g.status === 'closed').slice(0, 12) }; }
    else if ((m = /^\/teams\/(\d+)\/sport\/\w+\/seasonfeed$/.exec(pth))) body = teamGet(+m[1], /seasonfeed$/) || {};
    else if ((m = /^\/teams\/(\d+)\/sport\/\w+\/schedule/.exec(pth))) body = teamGet(+m[1], /schedule$/) || {};
    else if ((m = /^\/teams\/(\d+)\/sport\/\w+$/.exec(pth))) body = teamGet(+m[1], new RegExp(`^/teams/\\d+/sport/${SPORT}$`)) || {};
    else if ((m = /^\/players\/(\d+)\/sport\/\w+\/seasonfeed$/.exec(pth))) body = playerLog(+m[1]) || { playerBoxScores: [] };
    else if ((m = /^\/polls\/(\d+)$/.exec(pth))) body = polls.find(x => x.poll && x.poll.id === +m[1]) || polls[0] || {};
    else if ((m = /^\/tags\/(\d+)\/sport\/\w+\/info$/.exec(pth))) body = { tag: { id: +m[1], label: 'Tag ' + m[1], hashTag: 'tag' + m[1] }, count: 100 };
    else if (/^\/odds\/markets$/.test(pth)) body = markets;
    else if (/^\/comments\//.test(pth)) body = { comments: [] };
    else unknown[pth.replace(/\d+/g, '#')] = (unknown[pth.replace(/\d+/g, '#')] || 0) + 1;
    return r.respond({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
  });
  await p.evaluateOnNewDocument(`window.__store=${JSON.stringify(store)};
    window.GM_getValue=(k,d)=>(k in window.__store?window.__store[k]:d); window.GM_setValue=(k,v)=>{window.__store[k]=v;};
    window.GM_deleteValue=(k)=>{delete window.__store[k]}; window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_notification=()=>{}; window.GM_info={script:{version:'1.63.1'}};
    window.GM_xmlhttpRequest=(o)=>{ if(!/^https:\\/\\/api\\.anthropic\\.com\\//.test(o.url||'')){ setTimeout(()=>o.onerror&&o.onerror({status:0,error:'offline in harness'}),50); return {abort(){}}; }
      let body={}; try{ body=JSON.parse(o.data);}catch(e){}
      const sys=String(Array.isArray(body.system)?body.system.map(x=>x.text||'').join(' '):body.system||'');
      let ab=false; const um=(body.messages||[]).map(m=>Array.isArray(m.content)?m.content.map(x=>x.text||'').join(''):String(m.content||'')).join('\\n---\\n'); window.__claudeAns(sys, um).then(txt=>setTimeout(()=>{ if(!ab) o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:90000,output_tokens:6000},content:[{type:'text',text:txt}]})}); },400)); return {abort(){ab=true; o.onabort&&o.onabort();}}; };`);
  await p.evaluateOnNewDocument(script);
  const panel = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return ''; return [...r.children].filter(e => e.tagName !== 'STYLE').map(e => e.innerText || '').join('\n'); });
  const busy = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return !!(r && (r.querySelector('.working') || /Working|Reading the game|Asking Claude|Reading both|Reading (?:odds|lines)|left · ready|Reading \d+ games|Waiting for/.test(r.textContent || ''))); });
  const clickSel = sel => p.evaluate(sel => { const r = document.getElementById('real-predictor')?.shadowRoot; const b = r && r.querySelector(sel); if (b) { b.click(); return true; } return false; }, sel);
  const tabList = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.querySelectorAll('.tabs [data-tab]')].map(x => x.dataset.tab) : []; });
  const overflow = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return []; const out = []; const wrap = r.querySelector('.wrap') || r.firstElementChild; const W = wrap && wrap.getBoundingClientRect();
    for (const el of r.querySelectorAll('*')) { const bb = el.getBoundingClientRect(); if (!bb.width || !W) continue; if (el.scrollWidth > el.clientWidth + 2 && /hidden|clip/.test(getComputedStyle(el).overflowX) && (el.innerText || '').trim() && !/\b(sw|tabs|chips|fl)\b/.test(el.className)) out.push(`clipped ${el.tagName}.${el.className}: ${(el.innerText || '').trim().slice(0, 80)}`); }
    return [...new Set(out)].slice(0, 30); });
  const toMain = async () => { for (let k = 0; k < 6; k++) { const n = (await tabList()).length; if (n) return true; await p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; const bs = r ? [...r.querySelectorAll('button')].filter(x => /^(Done|Back|Close)\b/.test((x.innerText || '').trim()) && x.offsetParent) : []; if (bs[0]) bs[0].click(); }); await sleep(1500); } log('could not get back to the tabs'); return false; };
  const dumpAll = async (dir, note) => {
    const views = {}; await toMain();
    const dump = async label => { for (const t of await tabList()) { await clickSel(`.tabs [data-tab="${t}"]`); await sleep(700); views[`${label}/${t}`] = await panel(); const o = await overflow(); if (o.length) views[`${label}/${t}#overflow`] = o.join('\n'); } };
    const hasLm = await p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.querySelectorAll('[data-lm]')].map(x => x.dataset.lm) : []; });
    if (hasLm.includes('pre')) { await clickSel('[data-lm="pre"]'); await sleep(800); await dump('PRE'); }
    const slots = await p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...new Set([...r.querySelectorAll('[data-which]')].map(x => x.dataset.which))] : []; });
    if (hasLm.length && slots.length > 1) { await clickSel('[data-act="slotsTog"]'); await sleep(500); for (const s of slots) { if (s === 'pre') continue; if (await clickSel(`[data-lm="slot"][data-which="${s}"]`)) { await sleep(700); for (const t of ['team', 'props', 'players']) { await clickSel(`.tabs [data-tab="${t}"]`); await sleep(600); views[`SLOT-${s}/${t}`] = await panel(); } } } }
    if (hasLm.includes('live')) { await clickSel('[data-lm="live"]'); await sleep(800); await dump('LIVE'); }
    if (!hasLm.length) await dump('MAIN');
    await clickSel('.tabs [data-tab="team"]'); await sleep(500);
    await clickSel('[data-act="record"]'); await sleep(1200); views.RECORD = await panel();
    await p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; const bt = r && [...r.querySelectorAll('button')].find(x => /^(Done|Back)/.test((x.innerText || '').trim())); if (bt) bt.click(); }); await sleep(800);
    await toMain(); await clickSel('[data-act="diag"]'); await sleep(1200); views.DIAG = await panel();
    await p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; const bt = r && [...r.querySelectorAll('button')].find(x => /^(Done|Back)/.test((x.innerText || '').trim())); if (bt) bt.click(); }); await sleep(500);
    await toMain(); if (hasLm.includes('live')) { await clickSel('[data-lm="live"]'); await sleep(500); }
    await clickSel('.tabs [data-tab="team"]');
    await p.screenshot({ path: path.join(dir, 'shot2.png') });
    const out = await p.evaluate(() => window.__store); fs.writeFileSync(SF, JSON.stringify(out));
    fs.writeFileSync(path.join(dir, 'preds2.json'), JSON.stringify(Object.fromEntries(Object.entries(out).filter(([k]) => /^pred:/.test(k))), null, 1));
    fs.writeFileSync(path.join(dir, 'diag2.json'), JSON.stringify(out.diag || {}, null, 1));
    const G = S.G, txt = Object.entries(views).map(([k, v]) => `\n==================== ${k} ====================\n${v}`).join('\n');
    fs.writeFileSync(path.join(dir, 'panel2.txt'), `GAME ${G.status} P${G.period} ${G.periodName} ${G.timeRemainingMinutes}:${G.timeRemainingSeconds} ${KA} ${G.awayTeamScore}-${G.homeTeamScore} ${KH} · captured ${S.idx.idx.slice(-1)[0]?.at} · dumped ${new Date().toISOString()} ${note}\nstand-in proj DEN ${S.pa} GSW ${S.ph} tot ${S.tot} f ${S.f.toFixed(3)}\nclaude calls so far: ${claude.join(' | ')}\nerrors: ${errs.join(' || ')}\nnonGET: ${real.filter(x => !/^GET /.test(x)).join(', ')}\naborted: ${[...new Set(aborted)].join(', ')}\nunknown: ${JSON.stringify(unknown)}\n` + txt);
    const odd = txt.match(/.{0,60}(undefined|NaN|\[object Object\]|Infinity|\bnull\b).{0,40}/g) || [];
    log(`${dir}: ${G.status} ${G.periodName} ${G.timeRemainingMinutes}:${G.timeRemainingSeconds} ${G.awayTeamScore}-${G.homeTeamScore} · views ${Object.keys(views).length} · claude ${claude.length} · errors ${errs.length} · odd ${odd.length} ${odd.slice(0, 3).join(' ;; ')}`);
  };
  const all0 = snaps(); let i0 = all0.indexOf(START); if (i0 < 0) i0 = 0;
  S = build(path.join(HERE, all0[i0])); cur = all0[i0];
  await p.goto(PAGE);
  await sleep(20000); const t0 = Date.now(); while (Date.now() - t0 < 300000 && await busy()) await sleep(2000);
  await sleep(40000); await dumpAll(path.join(HERE, cur), 'first');
  let done = 0;
  for (;;) {
    const list = snaps(), nx = list.find(d => d > cur);
    if (!nx) { if (fs.existsSync(path.join(HERE, 'stop2'))) break; await sleep(10000); continue; }
    cur = nx; S = build(path.join(HERE, cur)); log(`now serving ${cur}`);
    if (fs.existsSync(path.join(HERE, 'read2'))) { fs.unlinkSync(path.join(HERE, 'read2')); await sleep(5000); await clickSel('[data-lm="live"]'); await sleep(500); const ok = await clickSel('[data-act="refresh"]'); log(`refresh pressed: ${ok}`); await sleep(5000); }
    await sleep(15000); const t1 = Date.now(); while (Date.now() - t1 < 300000 && await busy()) await sleep(2000);
    await sleep(70000); // a live check or two on the new state
    await dumpAll(path.join(HERE, cur), '');
    if (S.fin) { done++; if (done >= 2) { await sleep(120000); await dumpAll(path.join(HERE, cur), 'final+2min'); break; } }
  }
  await b.close();
})().catch(e => { log('HARNESS2 CRASH ' + (e && e.stack || e)); process.exit(1); });
