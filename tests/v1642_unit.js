// 1.64.2 — Real's answers kept for a replay (⚙ "Keep Real's answers", keepAnswers): a helper browser signed in to Real keeps what Real
// answers the panel's own reads, and with no API key gathers and follows the game on screen without asking Claude — nothing spent.
const path = require('path'), fs = require('fs'), zlib = require('zlib');
const { load, check, done } = require('./_script');
const FILE = process.env.FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const json = (status, body) => ({ status, ok: status >= 200 && status < 300, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body) });
const NAMES = ['raSee', 'raOdds', 'raPump', 'raFlush', 'raChunks', 'raSweep', 'raStatus', 'raTick', 'raFile', 'realGetRaw', 'wrappedFetch', 'settings', 'cur', 'view', 'settingsHtml', 'DEFAULTS', 'RA_GAP', 'RA_LIVE', 'RA_MAX', 'RA_DAYS', '~raQ', '~raBuf', '~raPumping'];
const L0 = (store, o) => { try { return load(NAMES, store, { file: FILE, ...o }); } catch (e) { return { err: String(e).slice(0, 300) }; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
// (1.70.0: an answer is zipped off the read — raPump, CompressionStream — in its own time: a fixed 15 ms wait for it failed this test
//  whenever the machine was busy (the unit tests side by side, tests/run_all.js). So each wait is for the pump to have nothing left,
//  then the old wait on top — the timers stood in for (a flush at 3 ms) as before.)
const idle = async (S, ms) => { const t = Date.now(); while ((S.raQ.length || S.raPumping) && Date.now() - t < 20000) await sleep(2); await sleep(ms); };
const unzip = z => zlib.gunzipSync(Buffer.from(z, 'base64')).toString('utf8');
const rowsOf = st => Object.keys(st).filter(k => /^ra:c:/.test(k)).sort().flatMap(k => st[k]);
const textOf = r => (r[3] === 1 ? r[2] : unzip(r[2]));
const lastTxt = S => { const r = S.raBuf[S.raBuf.length - 1]; return r ? textOf(r) : ''; };

(async () => {
  // ============ §1 what is kept ============
  {
    const st = { settings: { minConf: 60 } }, S = L0(st);
    check('loads', !S.err, S.err);
    if (S.err) return done();
    check('§1 off by default (DEFAULTS.keepAnswers false): nothing kept', S.DEFAULTS.keepAnswers === false && S.raSee('/games/1/sport/nba/stats', { a: 1 }) === false && S.raQ.length === 0);
    S.settings.keepAnswers = true;
    const t0 = Date.now();
    const body = { stats: { a: 1 }, game: { possessionTeamId: 9, pointSpread: -3.5, overUnder: 221.5, odds: { home: -150 }, formattedOdds: '-150', moneylinePrice: 1.6 }, user: { name: 'someone' }, userId: 5, realSessionToken: 'tok', sessionId: 's', myPrediction: 'home', viewerVote: 1, hasVotedFor: 2, email: 'x@y' };
    const kept = S.raSee('/games/1/sport/nba/stats', body, t0); await idle(S, 15);
    const txt = lastTxt(S), j = txt ? JSON.parse(txt) : {};
    check('…on: a game\'s box is kept, as Real sent it', kept === true && j.stats && j.stats.a === 1 && j.game.possessionTeamId === 9 && j.game.pointSpread === -3.5 && j.game.overUnder === 221.5, txt.slice(0, 200));
    check('…never a price-like key, anything of a sign-in, the viewer\'s own marks or a person\'s name (odds, formattedOdds, moneylinePrice, user, userId, realSessionToken, sessionId, myPrediction, viewerVote, hasVotedFor, email)',
      !/odds|Odds|oneyline|"user"|userId|Session|sessionId|myPrediction|viewerVote|hasVoted|email/.test(txt), txt);
    check('…Real\'s chat is never kept (/comments)', S.raSee('/comments/type/game/entity/1?sport=nba', { comments: [{ text: 'hi' }] }, t0) === false && S.raSee('/games/1/sport/nba/comments', { a: 1 }, t0) === false);
    check('…nor anything but game data (an account page, the live feed of the app)', S.raSee('/users/me', { id: 1 }, t0) === false && S.raSee('/livefeed/all/feed', { a: 1 }, t0) === false && S.raSee('/me/wallet', { a: 1 }, t0) === false);
    check('…a team\'s page, a player\'s season, the standings, a poll, Real\'s day list: kept', ['/teams/5/sport/nba', '/players/7/sport/nba/seasonfeed', '/teamstandings/sport/nba', '/polls/3', '/home/nba/day/next?cohort=0&day=2026-12-15'].every((p, i) => S.raSee(p, { x: i }, t0)));
    await idle(S, 15); const n0 = S.raBuf.length;
    check('…the same read again within RA_GAP: not kept', S.raSee('/games/1/sport/nba/stats', { stats: { a: 2 } }, t0 + 1000) === false && S.raQ.length + S.raBuf.length === n0);
    check('…after RA_GAP and unchanged: not kept (the replay serves the copy kept)', S.raSee('/games/1/sport/nba/stats', body, t0 + S.RA_GAP + 1) === false && S.raQ.length + S.raBuf.length === n0);
    const ch = S.raSee('/games/1/sport/nba/stats', { stats: { a: 3 } }, t0 + 2 * S.RA_GAP + 2); await idle(S, 15);
    check('…changed: kept', ch === true && S.raBuf.length === n0 + 1);
    const odds = { groups: [{ id: 4, title: 'Total Points', playerId: null, price: 1 }], markets: [{ id: 8, oddsGroupId: 4, displayName: 'Total', marketType: 'total', status: 'open', americanOdds: -110, outcomes: [{ label: 'Over', formattedLine: 'O 221.5', line: 221.5, price: 1.91, americanOdds: -110, decimalOdds: 1.91, odds: '-110', status: 'open' }] }], prices: [1, 2] };
    S.raSee('/games/1/sport/nba/light', { game: { id: 1, status: 'scheduled', dateTime: new Date(t0 + 3 * 3600e3).toISOString() } }, t0); await idle(S, 15);
    S.raSee('/odds/markets?sport=nba&gameId=1', odds, t0); await idle(S, 15);
    const ot = lastTxt(S), oj = JSON.parse(ot || '{}');
    check('§1 Real\'s lines: the names and the line only — never a price (raOdds)', oj.markets[0].outcomes[0].line === 221.5 && oj.markets[0].outcomes[0].formattedLine === 'O 221.5' && oj.groups[0].title === 'Total Points' && !/price|Odds|"odds"|prices|1\.91|-110/.test(ot), ot);
  }

  // ============ §2 the panel's own reads, and the one that never is ============
  {
    const sent = [], st = { settings: { minConf: 60, keepAnswers: true } };
    const S = L0(st, { fetch: async (url, init) => { sent.push({ url: String(url), m: (init || {}).method }); return json(200, /odds/.test(url) ? { markets: [] } : { game: { id: 1, status: 'inprogress' } }); },
      setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
    const kept = () => S.raQ.length + S.raBuf.length + rowsOf(st).length; // (waiting, or flushed to storage)
    await S.realGetRaw('/games/1/sport/nba/light'); await idle(S, 15);
    const a = kept();
    await S.realGetRaw('/odds/markets?sport=nba&gameId=2', { noKeep: true }); await idle(S, 15);
    check('§2 a read of the panel\'s is kept through realGetRaw; one marked noKeep is not', a === 1 && kept() === 1, [a, kept()]);
    check('…"Wait for the drop" reads Real\'s line in play with noKeep (bookTick)', /realGetRaw\(`\/odds\/markets\?sport=\$\{sp\}&gameId=\$\{g\.id\}`, \{ noKeep: true \}\)/.test(SRC));
    check('…only GETs went to Real', sent.every(x => !x.m || x.m === 'GET'), sent.map(x => x.m));
  }

  // ============ §3 storage and the file ============
  {
    const st = { settings: { minConf: 60, keepAnswers: true } }, made = [];
    const S = L0(st, { setTimeout: () => 0, doc: { body: { appendChild() {} }, createElement: tag => (tag === 'a' ? { style: {}, click() { made.push(this.download); }, remove() {} } : { attachShadow: () => ({ querySelector: () => null, addEventListener() {} }), remove() {} }) } });
    const t0 = Date.now();
    S.raSee('/games/1/sport/nba/light', { game: { id: 1, awayTeamScore: 50 } }, t0);
    S.raSee('/teams/5/sport/nba', { team: { id: 5, name: 'Pacers' } }, t0);
    await S.raPump(); await idle(S, 20);
    check('§3 answers wait in the tab until a chunk is full or RA_FLUSH passes', S.raBuf.length === 2 && !Object.keys(st).some(k => /^ra:c:/.test(k)), S.raBuf.length);
    check('…a flush writes one chunk named by its time and size (no shared list between tabs)', S.raFlush() === true && Object.keys(st).filter(k => /^ra:c:\d+:\d+:/.test(k)).length === 1 && S.raBuf.length === 0);
    const rows = rowsOf(st);
    check('…each answer gzipped where the browser can (CompressionStream), its text whole', rows.length === 2 && (typeof CompressionStream !== 'function' || rows.every(r => r.length === 3)) && JSON.parse(textOf(rows[0])).game.awayTeamScore === 50, rows.map(r => r.length));
    check('…⚙ says how much is kept', /MB kept since/.test(S.raStatus()), S.raStatus());
    const blobs = []; const cou = URL.createObjectURL; URL.createObjectURL = b => { blobs.push(b); return 'blob:x'; };
    let n; try { n = S.raFile(); } finally { URL.createObjectURL = cou; }
    const ftxt = blobs.length ? await blobs[0].text() : '', lines = ftxt.trim().split('\n'), head = lines.length ? JSON.parse(lines[0]) : {};
    check('§3 🔧 "Save Real\'s answers": a file of one answer a line after a line saying what it is', n === 2 && made.length === 1 && /^realora-answers-\d{4}-\d{2}-\d{2}\.jsonl$/.test(made[0]) && head.realPredictorAnswers === 1 && head.n === 2 && lines.length === 3, [n, made, lines.length]); // (1.81.0: the owner: "change panel name to Realora")
    const l1 = lines[1] ? JSON.parse(lines[1]) : {};
    check('…each line: when, which read, the answer (gzip base64 in z, or as it is in b)', l1.p === '/games/1/sport/nba/light' && +l1.t === t0 && JSON.parse(l1.z ? unzip(l1.z) : JSON.stringify(l1.b)).game.awayTeamScore === 50, lines[1] && lines[1].slice(0, 120));
    check('…nothing of a key or the settings in it', !/apiKey|settings|sk-ant/.test(ftxt));
    // the sweep
    st['ra:c:' + (t0 - 4 * 864e5) + ':100:old'] = [[t0 - 4 * 864e5, '/games/9/sport/nba/light', '{}', 1]];
    st['ra:c:' + (t0 - 864e5) + ':' + (S.RA_MAX - 10) + ':big'] = [[t0 - 864e5, '/games/8/sport/nba/light', '{}', 1]];
    S.raSweep(0, t0);
    const left = Object.keys(st).filter(k => /^ra:c:/.test(k));
    check('§3 the sweep: past RA_DAYS let go; over RA_MAX the oldest go first', !left.some(k => /:old$/.test(k)) && !left.some(k => /:big$/.test(k)) && left.length === 1, left);
  }

  // ============ §4 no key: the game gathered and followed, no Claude call ============
  {
    const sent = [], st = { settings: { minConf: 60, keepAnswers: true, apiKey: '' } };
    let G = { id: 1, sport: 'nba', status: 'scheduled', period: null, awayTeamScore: null, homeTeamScore: null, dateTime: new Date(Date.now() + 3 * 3600e3).toISOString() };
    const GAMES = {};
    const S = L0(st, { fetch: async (url, init) => { sent.push({ url: String(url).replace('https://web.realapp.com', ''), m: (init || {}).method }); const id = +((/\/games\/(\d+)\//.exec(String(url)) || [])[1]); return json(200, /\/light/.test(url) ? { game: GAMES[id] || G } : { ok: 1 }); },
      setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } }); // (GM_xmlhttpRequest is the loader's "nope": a Claude call fails the test)
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
    Object.assign(S.cur, { watch: { id: 1, sport: 'nba' }, key: 'nba:1', game: G, sport: 'nba', phase: 'nokey' }); S.view.open = true;
    const now = Date.now();
    await S.raTick(now);
    const first = sent.map(x => x.url.split('?')[0]);
    check('§4 no key: the game on screen is gathered as a reading would (collect: its light, box, players…) — GET only', first.includes('/games/1/sport/nba/light') && first.includes('/games/1/sport/nba/stats') && first.includes('/games/1/sport/nba/players') && sent.every(x => !x.m || x.m === 'GET'), first.slice(0, 12));
    check('…once a stage, kept across tabs (ra:st)', st['ra:st'] && st['ra:st']['nba:1'] && st['ra:st']['nba:1'].a > 0);
    sent.length = 0; await S.raTick(now + 500);
    check('…hours before the start: nothing more', sent.length === 0, sent.map(x => x.url));
    G = { ...G, status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 6, homeTeamScore: 4, dateTime: new Date(Date.now() - 600e3).toISOString() }; S.cur.game = G;
    sent.length = 0; await S.raTick(now + 1000); const t2 = sent.map(x => x.url);
    check('…its first look in play is gathered too (stage l), not past halfway yet', t2.includes('/games/1/sport/nba/light') && t2.length > 3 && st['ra:st']['nba:1'].l > 0 && !st['ra:st']['nba:1'].h, t2.slice(0, 5));
    G = { ...G, period: 3, periodName: '3rd', timeRemainingMinutes: 4, awayTeamScore: 70, homeTeamScore: 72 }; S.cur.game = G;
    sent.length = 0; await S.raTick(now + 2000);
    check('…past halfway (3rd quarter): gathered once more (stage h)', st['ra:st']['nba:1'].h > 0 && sent.length > 3, sent.length);
    sent.length = 0; await S.raTick(now + 3000);
    check('…then in play: only what nothing read in the last RA_LIVE (just read: nothing)', sent.length === 0, sent.map(x => x.url));
    sent.length = 0; await S.raTick(now + S.RA_LIVE + 5000);
    check('…RA_LIVE later: its light, box and plays read again', ['/light', '/stats', '/plays'].every(x => sent.some(s => s.url === `/games/1/sport/nba${x}`)) && sent.length === 3, sent.map(x => x.url));
    G = { ...G, status: 'closed', isClosed: true, gameEndDateTime: new Date().toISOString() }; S.cur.game = G;
    sent.length = 0; await S.raTick(now + 2 * S.RA_LIVE + 9000);
    check('§4 final: its light and box read once (stage f) — never again', sent.map(x => x.url).join(',') === '/games/1/sport/nba/light,/games/1/sport/nba/stats' && st['ra:st']['nba:1'].f > 0, sent.map(x => x.url));
    sent.length = 0; await S.raTick(now + 3 * S.RA_LIVE + 9000);
    check('…and then nothing', sent.length === 0, sent.map(x => x.url));
    // a game first seen in its 3rd quarter: gathered once, every stage it stands in marked
    GAMES[4] = { ...G, id: 4, status: 'inprogress', isClosed: false, gameEndDateTime: null, period: 3, periodName: '3rd', timeRemainingMinutes: 4 };
    sent.length = 0; Object.assign(S.cur, { watch: { id: 4, sport: 'nba' }, key: 'nba:4', game: GAMES[4] });
    const n4 = Date.now(); await S.raTick(n4); const once = sent.length; await S.raTick(n4 + 1000);
    check('§4 a game first seen past halfway: gathered once (a, l and h marked), not three times', once > 3 && sent.length === once && st['ra:st']['nba:4'].a > 0 && st['ra:st']['nba:4'].l > 0 && st['ra:st']['nba:4'].h > 0, [once, sent.length]);
    // the tab behind, the panel shut, signed out, a reading being made, the setting off: nothing read
    const S2 = L0({ settings: { minConf: 60, keepAnswers: true } }, { fetch: async url => { sent.push({ url: String(url) }); return json(200, { game: G }); }, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
    Object.assign(S2.cur, { watch: { id: 2, sport: 'nba' }, key: 'nba:2', game: { ...G, id: 2 }, sport: 'nba', phase: 'nokey' }); S2.view.open = true;
    sent.length = 0; await S2.raTick(now);
    check('§4 signed out (no sign-in heard): nothing read', sent.length === 0, sent.length);
    await S2.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
    sent.length = 0; S2.view.open = false; await S2.raTick(now);
    const shut = sent.length; S2.view.open = true; S2.cur.phase = 'busy'; await S2.raTick(now);
    const busy = sent.length; S2.cur.phase = 'nokey'; S2.settings.keepAnswers = false; await S2.raTick(now);
    check('…the panel shut, a reading under way, the setting off: nothing read', shut === 0 && busy === 0 && sent.length === 0, [shut, busy, sent.length]);
  }

  // ============ §5 with a key: the readings gather; only the live reads are added ============
  {
    const sent = [], st = { settings: { minConf: 60, keepAnswers: true, apiKey: 'sk-ant-test' } };
    const G = { id: 3, sport: 'nhl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 9, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1, dateTime: new Date(Date.now() - 3600e3).toISOString() };
    const S = L0(st, { fetch: async url => { sent.push({ url: String(url).replace('https://web.realapp.com', '') }); return json(200, { game: G }); }, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
    Object.assign(S.cur, { watch: { id: 3, sport: 'nhl' }, key: 'nhl:3', game: G, sport: 'nhl', phase: 'done' }); S.view.open = true;
    sent.length = 0; await S.raTick(Date.now());
    check('§5 with a key: no gathering of its own (a reading gathers, and is kept) — only the light, box and plays in play', sent.map(x => x.url).sort().join(',') === '/games/3/sport/nhl/light,/games/3/sport/nhl/plays,/games/3/sport/nhl/stats' && !st['ra:st'], sent.map(x => x.url));
  }

  // ============ §6 the panel ============
  {
    const S = L0({ settings: { minConf: 60 } });
    const h = S.settingsHtml();
    check('§6 ⚙ "Keep Real\'s answers" (unticked by default), and what it keeps and never keeps', /data-set="keepAnswers"(?![^>]*checked)/.test(h) && /Keep Real's answers/.test(h) && /never its chat, an account page, a price or anything of your sign-in/.test(h) && /no reading, nothing spent/.test(h));
    check('…🔧 "Save Real\'s answers" (raFile) when it is on or anything is kept', /data-act="raFile"/.test(SRC) && /a === 'raFile'/.test(SRC));
    check('…and under the box in ⚙ (a panel with no key shows only ⚙): nothing while off and nothing kept, the button once on', !/data-act="raFile"/.test(h) && (S.settings.keepAnswers = true, /data-act="raFile"[^>]*>Save Real's answers/.test(S.settingsHtml())));
  }
  // ============ §6 the review of 1.64.2 ============
  {
    const st = { settings: { minConf: 60, keepAnswers: true } }, S = L0(st, { setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)) });
    const t0 = Date.now(); let txt = '';
    S.raSee('/games/9/sport/nba/posts', { posts: [{ id: 1, header: 'Who wins?', username: 'fan1', posterId: 5, handle: '@fan', hasVoted: true, voted: 2, avatarUrl: 'x', deviceId: 'd', ownerId: 3, commentCount: 4 }] }, t0); await idle(S, 20);
    { const rows = [...rowsOf(st), ...S.raBuf]; txt = rows.length ? textOf(rows[rows.length - 1]) : ''; } // (kept, or already in storage)
    check('§6 a person\'s or a viewer\'s keys in any case and anywhere in the key are never kept (username, posterId, handle, hasVoted, voted, avatar, device, owner) — the post\'s own fields are', /"header":"Who wins\?"/.test(txt) && /"commentCount":4/.test(txt) && !/username|fan1|posterId|handle|hasVoted|"voted"|avatar|deviceId|ownerId/.test(txt), txt.slice(0, 200));
    S.raSee('/games/9/sport/nba/light', { game: { id: 9, status: 'inprogress', period: 2, dateTime: new Date(t0 - 3600e3).toISOString() } }, t0); await idle(S, 20); const n1 = S.raBuf.length;
    check('§6 Real\'s lines once the game has started are never kept (1.61: Real\'s line in play) — nor where its start is unknown', S.raSee('/odds/markets?sport=nba&gameId=9', { markets: [{ id: 1, outcomes: [{ label: 'Over', line: 220.5 }] }] }, t0 + 1000) === false && S.raSee('/odds/markets?sport=nba&gameId=77', { markets: [] }, t0 + 1000) === false && S.raBuf.length === n1);
    check('§6 the game\'s light with a new status inside the gap is kept (the final: 1.64.2 lost it to the gap)', S.raSee('/games/9/sport/nba/light', { game: { id: 9, status: 'closed', isClosed: true, period: 4, dateTime: new Date(t0 - 3600e3).toISOString() } }, t0 + 5000) === true && S.raSee('/games/9/sport/nba/light', { game: { id: 9, status: 'closed', isClosed: true, period: 4, dateTime: new Date(t0 - 3600e3).toISOString(), x: 1 } }, t0 + 9000) === false);
  }
  {
    // a read Real fails (404) is not asked again every 30 s; nothing is gathered before the game's own light is read
    const sent = [], st = { settings: { minConf: 60, keepAnswers: true, apiKey: 'sk-ant-x' } };
    const G = { id: 3, sport: 'nba', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 5, dateTime: new Date(Date.now() - 3600e3).toISOString() };
    const S = L0(st, { fetch: async url => { sent.push(String(url).replace('https://web.realapp.com', '')); return /\/plays/.test(url) ? json(404, { message: 'no' }) : json(200, { game: G }); },
      setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
    Object.assign(S.cur, { watch: { id: 3, sport: 'nba' }, key: 'nba:3', game: G, sport: 'nba', phase: 'done' }); S.view.open = true;
    const now = Date.now(); await S.raTick(now); sent.length = 0; await S.raTick(now + 30000); await S.raTick(now + 60000);
    check('§6 a read Real failed waits its 2 minutes like any other (1.64.2: /plays asked again every 30 s)', !sent.some(u => /\/plays/.test(u)), sent);
    const st2 = { settings: { minConf: 60, keepAnswers: true, apiKey: '' } }, sent2 = [];
    const S2 = L0(st2, { fetch: async url => { sent2.push(String(url)); return json(200, { game: G }); }, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
    await S2.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } });
    Object.assign(S2.cur, { watch: { id: 3, sport: 'nba' }, key: 'nba:3', game: null, sport: 'nba', phase: 'nokey' }); S2.view.open = true;
    sent2.length = 0; await S2.raTick(Date.now());
    check('§6 no key: nothing gathered before the game\'s own light is read (1.64.2 gathered at first sight, then again once the light said "in play")', sent2.length === 0 && !(st2['ra:st'] || {})['nba:3'], sent2.slice(0, 5));
  }

  done();
})();
