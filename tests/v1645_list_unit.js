// 1.64.5 — what the games list watched on Dec 15 found, and what the helper browser's no-key file showed (Real's answers kept with no
// API key). Made-up fixtures in the shape of those games; every check fails on 1.64.4.
//   node tests/v1645_list_unit.js
'use strict';
const { load, check, done } = require('./_script');
const H = 3600e3, now = Date.now();
const json = (status, body) => ({ status, ok: status >= 200 && status < 300, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body) });
const XHR = class { open() {} setRequestHeader() {} send() {} };

// ── the picker's cost line: with the saver on (the user's default) the list's games are read standard — it never speaks of deep readings ──
{
  const pick = { day: 0, sport: 'nhl', sel: [{ key: 'nhl:1', sport: 'nhl', id: 1, label: 'AAA @ BBB', start: now + 5 * H }], set: null, busy: new Set() };
  const on = load(['pickHtml', 'view'], { settings: { apiKey: 'sk-ant-x', model: 'claude-sonnet-5-5', deep: true, saver: true, dailyBudget: 50 } }, { saver: true });
  on.view.pick = pick; const h1 = on.pickHtml();
  check('saver on: the picker\'s cost line names no deep readings', !/deep readings 90\+ minutes|a deep one up to 15/.test(h1) && /standard readings/.test(h1), (h1.match(/About \$[^<]*/) || [''])[0]);
  const off = load(['pickHtml', 'view'], { settings: { apiKey: 'sk-ant-x', model: 'claude-sonnet-5-5', deep: true, saver: false, dailyBudget: 50 } });
  off.view.pick = { ...pick, busy: new Set() }; const h2 = off.pickHtml();
  check('…with the saver off and deep readings on, it still does', /deep readings 90\+ minutes/.test(h2) && /a deep one up to 15/.test(h2));
}

// ── a team-picks list's late news never speaks of props as legs; the picker calls a game the list holds final "final" ──────────────────
{
  const start = now - 4 * H, names = { a: ['AAA', 'Aces'], h: ['BBB', 'Bears'] };
  const pre = { sport: 'nhl', label: 'AAA @ BBB', at: start - 2 * H, names, live: null, frac: 1, fracRaw: 1,
    pred: { winner: { team: 'BBB', win_probability: 61 }, projected_points: { away: 2.6, home: 3.3 }, team_picks: [{ market: 'Moneyline', pick: 'BBB', confidence: 61, team: 'BBB' }], player_props: [{ player: 'Sam Star', team: 'AAA', market: 'Shots on Goal', line: '3.5', pick: 'over', projection: 4.1, confidence: 66 }] },
    news: { at: start - 20 * 60000, items: [{ kind: 'out', name: 'Sam Star', now: 'Out', lines: 1 }] }, settled: { final: { away: 3, home: 4 } } };
  const store = { settings: { apiKey: 'sk-ant-x', minConf: 60 }, 'pred:nhl:77': pre, multi: { v: 1, sets: [{ id: 'mlist1', made: start - 3 * H, kind: 'team', games: [{ key: 'nhl:77', sport: 'nhl', id: 77, label: 'AAA @ BBB', start }] }] } };
  const S = load(['multiHtml', 'view', 'multiAll', 'pickGameState'], store);
  S.view.multi = S.multiAll()[0].id; S.view.open = true;
  const txt = S.multiHtml().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), ln = (/Late news[^;]*;/.exec(txt) || [''])[0];
  check('a team-picks list: its late news says nothing of props as legs', /Sam Star now Out/.test(ln) && !/props are no legs here/.test(ln), ln);
  check('…and says the team picks were read with him in', /the team picks were read with him in/.test(ln), ln);
  const pk = S.pickGameState({ id: 77, sport: 'nhl', status: 'inprogress', start, periodName: 'OT', awayTeamScore: 3, homeTeamScore: 3, timeRemainingMinutes: 2, timeRemainingSeconds: 39 }, 'nhl');
  check('the picker: a game Real\'s 20-minute-old day list has in play, its reading settled final — "final", not "live · read"', pk.txt === 'final', pk.txt);
}

// ── an empty box in play is no box yet: no "Prop the live tracker can't read" ────────────────────────────────────────────────────────
{
  const S = load(['auditPred', 'diagReport'], { settings: { apiKey: 'sk-ant-x', minConf: 60 } });
  const names = { a: ['NYX', 'Islanders X'], h: ['UTX', 'Utah X'] };
  const rec = { sport: 'nhl', label: 'NYX @ UTX', at: now - H, names, live: null, frac: 1, fracRaw: 1, pred: { winner: { team: 'UTX', win_probability: 55 }, projected_points: { away: 3.2, home: 3.3 }, team_picks: [],
    player_props: [{ player: 'Ann Alpha', team: 'NYX', market: 'Shots on Goal', line: '2.5', pick: 'over', projection: 3.4, confidence: 70 }, { player: 'Bo Beta', team: 'UTX', market: 'Points', line: '0.5', pick: 'over', projection: 0.9, confidence: 66 }] } };
  const game = { id: 545, sport: 'nhl', status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: 14, timeRemainingSeconds: 44, awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'NYX', name: 'Islanders X' }, homeTeam: { key: 'UTX', name: 'Utah X' } };
  S.auditPred(rec, { stats: { playerBoxScores: [], gameBoxScore: { teamBoxScores: [], periods: [] } }, extra: { pbp: { x: 1 } } }, game);
  const rep = S.diagReport();
  check('a box with no player lines 5 minutes in: no "Prop the live tracker can\'t read"', !/Prop the live tracker can't read/.test(rep), rep.split('\n').filter(l => /^\[/.test(l)));
}

// ── her words: the second learner's echo of why props missed, in a women's sport ───────────────────────────────────────────────────────
{
  const S = load(['l2Html', 'learnBlock'], { settings: { apiKey: 'sk-ant-x', minConf: 60, learn: true } });
  const L1 = { games: 9, autopsy: { n: 7, tags: { RANGE: { n: 3 }, ONE: { n: 2 }, CLOSE: { n: 1 } } } };
  const h = S.l2Html('ncaaw', L1), m = (h.match(/props' misses:[^<]*/) || [''])[0];
  check('📈 a women\'s sport: the second learner\'s "props\' misses" says "outside her range" and "kept her on"', /outside her range/.test(m) && /kept her on/.test(m) && !/\bhis\b|\bhim\b/.test(m), m);
  check('…a men\'s sport keeps his', /outside his range/.test((S.l2Html('ncaam', L1).match(/props' misses:[^<]*/) || [''])[0]));
}

// ── the games list's rows: Real's short words for a break said in full ─────────────────────────────────────────────────────────────────
{
  const S = load(['multiNow', 'cur'], { settings: { apiKey: 'sk-ant-x' } });
  const at = (pn, sp = 'nhl') => { Object.assign(S.cur, { key: `${sp}:88`, watch: { id: 88, sport: sp }, game: { id: 88, sport: sp, status: 'inprogress', period: 1, periodName: pn, timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 } }); return S.multiNow({ sport: sp, key: `${sp}:88`, id: 88, start: now - H }, null); };
  const a = at('1st Int'), b = at('Half', 'nba');
  check('a list row at the NHL\'s "1st Int" says "1st intermission"', a.st === 'live' && a.clk === '1st intermission', a);
  check('…and at basketball\'s "Half", "halftime"', b.st === 'live' && b.clk === 'halftime', b);
}

// ── Real's answers with no key: a gathering a page left before it settled is begun again (after RA_RETRY), never twice at once ──────────
(async () => {
  const st = { settings: { minConf: 60, keepAnswers: true, apiKey: '' } };
  const G = { id: 1, sport: 'nba', status: 'scheduled', period: null, awayTeamScore: null, homeTeamScore: null, awayTeamId: 10, homeTeamId: 20, awayTeam: { key: 'A', name: 'A' }, homeTeam: { key: 'H', name: 'H' }, dateTime: new Date(now + 8 * H).toISOString() };
  const NM = ['raTick', 'wrappedFetch', 'cur', 'view'], READ_GIVEUP = 20000; // (the reads' spacing quick; a read's give-up never — the page is gone before it)
  const page = hang => { const sent = []; const S = load(NM, st, { fetch: url => { const u = String(url).replace('https://web.realapp.com', '').split('?')[0]; sent.push(u); if (hang && /\/teams\//.test(u)) return new Promise(() => {}); return Promise.resolve(json(200, /\/light/.test(u) ? { game: G } : { ok: 1 })); }, setTimeout: (fn, ms) => setTimeout(fn, ms >= READ_GIVEUP ? 2 ** 30 : Math.min(ms, 3)), win: { XMLHttpRequest: XHR } }); return { S, sent }; };
  const ready = async S => { await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'tok' } }); Object.assign(S.cur, { watch: { id: 1, sport: 'nba' }, key: 'nba:1', game: G, sport: 'nba', phase: 'nokey' }); S.view.open = true; };
  const p1 = page(true); await ready(p1.S); p1.S.raTick(now); await new Promise(r => setTimeout(r, 1200)); // (the page goes away mid-gathering)
  const s1 = st['ra:st'] && st['ra:st']['nba:1'];
  check('a no-key first-sight gathering cut short: its stage is not marked done (only tried)', p1.sent.includes('/games/1/sport/nba/stats') && s1 && !s1.a && s1.n && s1.n.a === 1, s1);
  const p2 = page(false); await ready(p2.S); p2.sent.length = 0; await p2.S.raTick(now + 60000);
  check('…a reload a minute later does not begin it again yet (another tab may still be at it)', p2.sent.length === 0, p2.sent.slice(0, 5));
  const p3 = page(false); await ready(p3.S); p3.sent.length = 0; await p3.S.raTick(now + 16 * 60000);
  const s3 = st['ra:st']['nba:1'];
  check('…16 minutes on, a new page gathers it again, and this time marks it done', p3.sent.length > 3 && !!s3.a && s3.n.a === 2, [p3.sent.length, s3]);
  done();
  setTimeout(() => process.exit(process.exitCode || 0), 50);
})();
