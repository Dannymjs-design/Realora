/* tools/watch's swarm (Dec 28 2026): however many panels look, Real is one visitor who reads two things at a time and never the same thing twice; an evening kept can be played again;
 * and the report's arithmetic, by hand. Nothing here touches the network. */
const fs = require('fs'), os = require('os'), path = require('path');
const { makeGate, makeReplay, canon } = require('../tools/watch/gate.js'), { report } = require('../tools/watch/swarm-report.js');
let n = 0, bad = 0; const check = (w, ok, x) => { n++; if (!ok) { bad++; console.log(`WRONG ${w}${x === undefined ? '' : ` — ${JSON.stringify(x)}`}`); } else console.log(`ok   ${w}`); };
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'swarm-')), sleep = ms => new Promise(r => setTimeout(r, ms));
/** a browser whose page answers as Real does signed out */
function world(o = {}) {
  const W = { seen: [], now: 0, most: 0, at: [], methods: new Set() };
  const page = () => { const h = {}; return { setRequestInterception: async () => {}, on: (k, f) => { h[k] = f; }, close: async () => {},
    goto: async () => { h.request({ url: () => 'https://mobileweb.realapp.com/x', method: () => 'GET', headers: () => ({ 'real-device-uuid': 'u', cookie: 'no', authorization: 'no' }), continue: async () => {}, abort: async () => {} }); },
    evaluate: async (f, u, hd) => { if (!u) return; W.hdr = hd; const p = u.replace('https://mobileweb.realapp.com', ''); W.seen.push(p); W.at.push(Date.now()); W.most = Math.max(W.most, ++W.now); await sleep(30); W.now--; const a = (o.answer || (() => ({ st: 200, b: { p } })))(p); return { st: a.st, t: JSON.stringify(a.b || {}) }; } }; };
  W.browser = { newPage: async () => page() }; return W;
}
(async () => {
  { const W = world(), g = makeGate({ browser: W.browser, REC: path.join(D, 'a') }), P = Array.from({ length: 40 }, (_, i) => `/players/${i % 8}/sport/nba/seasonfeed?limit=200`), R = await Promise.all(P.map(p => g.get(p)));
    check('forty asks of eight things are eight reads', W.seen.length === 8, W.seen.length); check('and all forty are answered', R.every((r, i) => r.st === 200 && JSON.parse(r.body).p.includes(`/players/${i % 8}/`)));
    check('never more than two at a time', W.most <= 2, W.most); check('never two within 190 ms', W.at.every((t, i) => !i || t - W.at[i - 1] >= 190), W.at.map((t, i) => i && t - W.at[i - 1]));
    check('only Real\'s own words of a visitor are borrowed, never a sign-in', Object.keys(W.hdr).join() === 'real-device-uuid', W.hdr);
    await g.get('/players/3/sport/nba/seasonfeed?limit=200'); check('asked again: no read', W.seen.length === 8);
    const k = W.seen.length; for (const p of ['/games/1/sport/nba/comments', '/odds/markets?gameId=1', '/users/me', '/intellisearch?q=x', '/polls/4', 'https://elsewhere.com/x', '/a b']) check(`never asked: ${p}`, (await g.get(p)).st === 401 && W.seen.length === k);
    check('one question however it is written', canon('/a?b=1&a=2') === canon('/a?a=2&b=1')); }
  { let score = 0; const W = world({ answer: p => (/\/light/.test(p) ? { st: 401 } : /feed/.test(p) ? { st: 200, b: { game: { id: 5, status: 'inprogress', awayTeamScore: ++score } } } : { st: 200, b: { score: ++score } }) }), g = makeGate({ browser: W.browser, REC: path.join(D, 'b'), LIVE: 300 });
    const l = await g.get('/games/5/sport/nba/light'); check('Real refuses /light signed out: the game out of its feed', l.st === 200 && JSON.parse(l.body).game.id === 5, l);
    const a = JSON.parse((await g.get('/games/5/sport/nba/stats')).body).score, b = JSON.parse((await g.get('/games/5/sport/nba/stats')).body).score; const t1 = Date.now(); await sleep(350); const c = JSON.parse((await g.get('/games/5/sport/nba/stats')).body).score;
    check('a live box stands its time, then is read again', a === b && c > b, [a, b, c]);
    const now = { t: t1 }, r = makeReplay({ REC: path.join(D, 'b'), now: () => now.t }), at = async () => JSON.parse((await r.get('/games/5/sport/nba/stats')).body || '{}').score, x = await at(); now.t = Date.now() + 1000; const y = await at(); now.t = 1; const z = await r.get('/games/5/sport/nba/stats');
    check('played again: the box as it stood then, never one from later', x === a && y === c && z.st === 404, [x, y, z]); check('and nothing of it asked of Real', W.seen.length === (await (async () => { await r.get('/players/9/sport/nba'); return W.seen.length; })())); }
  { const O = path.join(D, 'r'); fs.mkdirSync(O); const put = (f, L) => fs.writeFileSync(path.join(O, f), L.map(x => JSON.stringify(x)).join('\n') + '\n'), M = (t, f, has, v) => ({ t, id: 1, sp: 'nba', f, c: `c${f}`, r: [['7', 'pts', 'full', has, v, 'live', 20, '', '']] });
    put('moves.jsonl', [M(0, 0.4, 10, 22), M(60000, 0.41, 10, 28), M(120000, 0.42, 12, 11), M(900000, 0.8, 18, 21)]); put('finals.jsonl', [{ id: 1, sp: 'nba', who: [{ id: '7', n: 'A B', key: 'LKP' }], r: [['7', 'pts', 'full', 24, 24, 'over', 20, '', '']] }]); const R = report(O);
    check('a jump with nothing behind it is told (22 to 28, still 10)', R.nJumps === 1 && R.jumps[0].d === 6 && R.jumps[0].nm === 'A B LKP', R.jumps); check('a number under what they have is told (12, "11")', R.nBroken === 1 && R.broken[0].has === 12);
    const late = R.accuracy.find(x => x.band === 'to 9/10'); check('the miss late: 21 for 24', late && late.miss === 3 && late.before === 4 && Math.abs(late.pace - 1.5) < 1e-9 && Math.abs(late.clock - 2) < 1e-9 && late.bias === -3, late); }
  { const W = world(), g = makeGate({ browser: W.browser, REC: path.join(D, 'c') }), slow = Array.from({ length: 12 }, (_, i) => g.get(`/players/${100 + i}/sport/nhl/seasonfeed?limit=200`)); await sleep(500); const box = g.get('/games/9/sport/nhl/stats'); await box; const k = W.seen.indexOf('/games/9/sport/nhl/stats'); await Promise.all(slow);
    check('a box of tonight goes before the past seasons that were waiting', k >= 0 && k <= 5, W.seen); const W2 = world(), g2 = makeGate({ browser: W2.browser, REC: path.join(D, 'c') }); const r = await g2.get('/players/100/sport/nhl/seasonfeed?limit=200'); check('an evening gone on with: what was read still stands', r.st === 200 && !W2.seen.length, W2.seen); }
  { const s = ['gate.js', 'swarm.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'tools', 'watch', f), 'utf8')).join('\n'); check('GET is the only way it asks', !/method: '(?!GET)/.test(s)); check('no folder of one computer is written in it', !/\/tmp\/claude|\/home\/user/.test(s)); }
  fs.rmSync(D, { recursive: true, force: true }); console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0);
})();
