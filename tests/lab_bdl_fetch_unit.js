// The lab's downloader of BALLDONTLIE's answers (tools/lab/bdl_fetch.js) against a made-up server: pages, a 429, a stop half way, a refusal, and a key that is never written down.
'use strict';
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
let n = 0, bad = 0; const ok = (w, c) => { n++; if (!c) bad++; console.log(`${c ? 'ok   ' : 'WRONG'} ${w}`); };
const W = fs.mkdtempSync(path.join(os.tmpdir(), 'bdlt-')), KEY = 'test-key-0123456789-abcdef', asked = []; let slow = 0, auth = true;
const srv = http.createServer((q, r) => { asked.push(q.url); if (q.headers.authorization !== KEY) auth = false; const u = new URL(q.url, 'http://x'), c = +(u.searchParams.get('cursor') || 0), send = (s, b, h = {}) => { r.writeHead(s, { 'content-type': 'application/json', ...h }); r.end(typeof b === 'string' ? b : JSON.stringify(b)); };
  if (u.pathname === '/mma/v1/rankings') return send(401, 'Unauthorized'); if (u.pathname === '/mma/v1/events' && !slow++) return send(429, 'Too many');
  if (u.pathname === '/mma/v1/events') return u.searchParams.get('year') === '2026' ? send(200, { data: [{ id: 100 + c, date: '2026-05-01', status: 'final' }], meta: c < 2 ? { next_cursor: c + 1 } : {} }) : send(200, { data: [], meta: {} });
  if (/injury_snapshots/.test(u.pathname)) return send(200, { data: [{ snapshot_id: c < 2 ? 'a' : 'b' + c }], meta: { next_cursor: c + 1 } }); /* a day of many snapshots: the first is two pages long */
  if (u.pathname === '/mma/v1/fights') return send(200, { data: u.searchParams.getAll('event_ids[]').map(i => ({ id: +i * 10 })), meta: {} }); return send(200, { data: [{ id: 1 }], meta: {} }); });
const run = (ms = 60e3, lg = 'mma') => new Promise(res => { const p = spawn(process.execPath, [path.join(__dirname, '../tools/lab/bdl_fetch.js'), `--only=${lg}`], { env: { ...process.env, WORK: W, BDL_TEST: `http://127.0.0.1:${srv.address().port}` } }); let o = ''; p.stdout.on('data', d => { o += d; }); p.stderr.on('data', d => { o += d; }); const t = setTimeout(() => p.kill('SIGKILL'), ms); p.on('exit', () => { clearTimeout(t); res(o); }); });
srv.listen(0, '127.0.0.1', async () => {
  const none = await run(5000); ok('no key: it waits and asks nothing', /waiting for the key/.test(none) && !asked.length);
  fs.writeFileSync(path.join(W, 'bdl-key.txt'), `\uFEFF${KEY}\r\n`);
  const a = await run(); const idx = fs.readFileSync(path.join(W, 'bdl/raw/mma/index.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  ok('it ends', /all done/.test(a)); ok('the key goes in the header every time', auth); ok('all three pages of a list', idx.filter(x => x.p.includes('events?year=2026')).length === 3); ok('a 429 is waited out and asked again', asked.filter(x => x === '/mma/v1/events?year=2026&per_page=100').length === 2);
  ok('what hangs on a list is asked by its rows', asked.some(x => x.startsWith('/mma/v1/fights?event_ids[]=')) && asked.filter(x => x.startsWith('/mma/v1/fights?')).join().includes('event_ids[]=102')); ok('a refusal is asked twice and left', asked.filter(x => x === '/mma/v1/rankings').length === 2);
  const all = [a, fs.readFileSync(path.join(W, 'bdl/fetch.log'), 'utf8'), fs.readFileSync(path.join(W, 'bdl/raw/mma/index.jsonl'), 'utf8')].join('\n'); ok('the key is in no log, no index, no output', !all.includes(KEY)); ok('nothing about odds was asked', !asked.some(x => /odds|prop|futures|dfs|fantasy/.test(x)));
  const I = path.join(W, 'bdl/raw/mma/index.jsonl'); fs.writeFileSync(I, idx.slice(0, 4).map(x => JSON.stringify(x)).join('\n') + '\n{"p":"/mma/v1/ev'); fs.appendFileSync(I, '\n'); const k = asked.length; await run(); const again = asked.slice(k);
  ok('stopped half way: what is kept is not asked again', !idx.slice(0, 4).some(x => again.includes(x.p + (x.c ? `&cursor=${x.c}` : ''))) && again.length > 0); const k2 = asked.length; await run(); ok('a third time asks only what was refused', asked.slice(k2).every(x => x === '/mma/v1/rankings'));
  const k3 = asked.length; await run(60e3, 'nhl'); const D = asked.slice(k3).filter(x => x.includes('injury_snapshots?date=2026-12-15')); ok('of a day\'s injury snapshots only the first is read, whole', D.length === 3);
  console.log(`${n} checks, ${bad} wrong`); srv.close(); fs.rmSync(W, { recursive: true, force: true }); process.exitCode = bad ? 1 : 0;
});
