// Checks the multi-game tester itself, end to end, with no network: a stand-in Real (two sport pages, three games, an app that
// signs its reads and also tries a POST) and a stand-in Claude. It runs one short session and checks what the tester did:
// it found the live games, opened a tab for each, forced the cheap model, never let the page hold the API key, blocked the POST,
// read the panels and wrote a report.   node tools/multigame/selftest.js
'use strict';
const os = require('os'), fs = require('fs'), path = require('path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'multigame-'));
Object.assign(process.env, { DATA_DIR: dir, RUN_MINUTES: process.env.RUN_MINUTES || '2.5', SNAP_SECONDS: '10', MAX_GAMES: '3', MIN_GAMES: '2', SPORTS: 'nba,nhl', BUDGET_USD: '1' });
delete process.env.ANTHROPIC_API_KEY; delete process.env.SCRIPT_URL;
const T = require('./run.js');

let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };

// ---- the parts that need no browser
const at = { day: 'Tue', date: '2026-12-01', hm: '18:00', mins: 18 * 60 };
check('a game in its 2nd quarter reads as live', T.classify('IND @ CLE Q2 5:32 22-33', at).state === 'live');
check('a 7:30 PM tip-off reads as starting in 90 minutes', T.classify('BOS @ NYK 7:30 PM', at).inMin === 90, T.classify('BOS @ NYK 7:30 PM', at));
check('a finished game reads as final', T.classify('LAL 101 GSW 99 Final', at).state === 'final');
check('Real\'s spaced tip-off time is read', T.classify('15-6 Wolves 14-6 Trail Blazers 9 : 00 PM NBC POR by 2.5 1.4k', at).inMin === 180);
check('Real\'s live cards read as live', ['104 Knicks 112 Bulls 4 : 43 4th 250.9k 9 - 0 in last 1:36', '55 Clippers 44 Suns Half AZFa 154.1k 1.6', '5 Jazz 6 Warriors 10 : 19 1st NBCS 33.2k'].every(t => T.gameLike(t) && T.classify(t, at).state === 'live'));
check('a play card is not taken for a game', !T.gameLike('97-99 Q4 2:08 7.2 Blocked shot') && !T.gameLike('5-6 Q1 10:19 2.9 Two J. Green · 2 pt 1'));
check('a final reads as final', T.classify('124 Pacers 107 Cavaliers Final 257.4k 6.4', at).state === 'final');
check('tomorrow\'s game is not "soon"', T.classify('BOS @ NYK Tomorrow 7:30 PM', at).state === 'later');
const picked = T.pickGames([{ sport: 'nba', url: 'a', state: 'live' }, { sport: 'nba', url: 'b', state: 'live' }, { sport: 'nhl', url: 'c', state: 'live' }, { sport: 'nba', url: 'd', state: 'scheduled', inMin: 20 }, { sport: 'nba', url: 'e', state: 'scheduled', inMin: 300 }], 3);
check('live games first, a sport at a time (nba, nhl, then nba)', picked.map(g => g.url).join('') === 'acb', picked.map(g => g.url));

// ---- a stand-in Real
const teams = { 77: { sport: 'nba', a: { id: 1, key: 'IND', name: 'Pacers' }, h: { id: 2, key: 'CLE', name: 'Cavaliers' }, path: 'IndCleGame1', label: '22 Pacers 33 Cavaliers 5 : 32 2nd 120.4k' },
  88: { sport: 'nhl', a: { id: 3, key: 'TOR', name: 'Maple Leafs' }, h: { id: 4, key: 'MTL', name: 'Canadiens' }, path: 'TorMtlGame1', label: '1 Maple Leafs 2 Canadiens 12 : 00 2nd 40.1k' } };
const gameOf = id => { const t = teams[id]; return { id, sport: t.sport, season: 2026, status: 'inprogress', awayTeamId: t.a.id, homeTeamId: t.h.id, awayTeam: t.a, homeTeam: t.h, dateTime: new Date(Date.now() - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 5, timeRemainingSeconds: 32, awayTeamScore: t.sport === 'nba' ? 22 : 1, homeTeamScore: t.sport === 'nba' ? 33 : 2, isClosed: false, gameEndDateTime: null }; };
const sportPage = sport => `<!doctype html><title>${sport} | Real</title><body>${Object.values(teams).filter(t => t.sport === sport).map(t => `<a href="https://www.realapp.com/${t.path}">${t.label}</a>`).join('<br>')}
  ${sport === 'nba' ? '<br><a href="https://www.realapp.com/BosNykGame1">BOS @ NYK Tomorrow 7:30 PM</a><br><a href="https://www.realapp.com/PlayCardCode1">22-33 Q2 5:32 7.2 Blocked shot</a><br><a href="https://www.realapp.com/FinalGame01">124 Pacers 107 Cavaliers Final 257.4k</a>' : ''}
  <script>setTimeout(()=>fetch('https://web.realapp.com/home/${sport}/next',{headers:{'real-request-token':'t'}}),100)</script></body>`;
const gamePage = id => `<!doctype html><html><head><title>Game | Real Sports App</title></head><body><h1>Game</h1><script>
  const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/${id}/sport/${teams[id].sport}/feed',{headers:{'real-request-token':'t'+Date.now()}}),300);
  setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),3000);
  setTimeout(()=>appFetch('https://web.realapp.com/analytics/event',{method:'POST',body:'{}'}).catch(()=>{}),1500);</script></body></html>`;
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const intercept = r => {
  const u = r.url();
  if (u.startsWith('https://www.realapp.com/')) {
    const p = u.replace('https://www.realapp.com/', '');
    const t = Object.entries(teams).find(([, x]) => x.path === p);
    r.respond({ contentType: 'text/html', body: /^(nba|nhl)$/.test(p) ? sportPage(p) : t ? gamePage(+t[0]) : '<!doctype html><body>Real</body>' }); return true;
  }
  if (u.startsWith('https://web.realapp.com/')) {
    if (r.method() === 'OPTIONS') { r.respond({ status: 204, headers: cors, body: '' }); return true; }
    if (r.method() !== 'GET') return false; // left to the tester, which must block it
    const m = /\/games\/(\d+)\/sport\/\w+\/(\w+)/.exec(u.split('?')[0]); let body = {};
    if (m && teams[m[1]]) { const g = gameOf(+m[1]); if (m[2] === 'light' || m[2] === 'feed') body = { game: g }; else if (m[2] === 'players') body = { players: [] }; }
    r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) }); return true;
  }
  return false;
};

// ---- a stand-in Claude
const read = { summary: 'Close game.', winner: { team: 'Home', win_probability: 61, projected_score: '100 - 104' }, projected_points: { away: 100, home: 104 },
  team_picks: [{ market: 'Moneyline', pick: 'Home', confidence: 61, counts: 'score', reason: 'r', against: 'a', risk: 'r', risk_clear: 70 }],
  player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [], team_stats: [], market_reads: [] };
const asked = [];
const claude = async (body, headers) => { asked.push({ model: body.model, key: headers['x-api-key'] }); await new Promise(r => setTimeout(r, 800));
  return { json: { stop_reason: 'end_turn', usage: { input_tokens: 120000, output_tokens: 3000 }, content: [{ type: 'text', text: JSON.stringify(read) }] } }; };

(async () => {
  const browser = await T.launch();
  let R;
  try { R = await T.runSession({ browser, intercept, claude }); } finally { await browser.close(); }
  const md = fs.readFileSync(path.join(dir, 'runs', R.runId, 'report.md'), 'utf8');
  check('it found the two live games and left tomorrow\'s out', R.games.length === 2 && R.games.every(g => g.state === 'live'), R.games.map(g => g.label));
  check('both games were read by Claude', R.games.every(g => R.claude.some(c => c.game === g.label)), R.claude.map(c => c.game));
  check('every Claude call went out on the cheap model', asked.length > 0 && asked.every(a => a.model === T.CFG.model), [...new Set(asked.map(a => a.model))]);
  check('the page only ever held the placeholder, never a key', asked.every(a => a.key === 'placeholder-seen'));
  check('the tester priced a long prompt at the higher rate ($0.0675 a call)', Math.abs(R.claude[0].usd - (120000 * 0.5 + 3000 * 2.5) / 1e6) < 1e-9, R.claude[0].usd);
  check('the app\'s POST to Real was blocked and counted', R.blocked.some(b => b.method === 'POST'), R.blocked.slice(0, 2));
  check('the panels were read (snapshots written)', fs.readdirSync(path.join(dir, 'runs', R.runId)).some(f => f.startsWith('panel-')));
  check('a readings was saved for each game', Object.keys(JSON.parse(fs.readFileSync(path.join(dir, 'store.json'), 'utf8'))).filter(k => /^pred:/.test(k)).length >= 2);
  check('the report lists the games and the blocked request', /## Games/.test(md) && /POST \/analytics\/event/.test(md));
  check('the panel\'s stylesheet is not read as panel text (no "100%" from its CSS)', !R.odd['a percentage over 100%'], Object.keys(R.odd));
  check('no crash from the script itself', !Object.keys(R.pageErrors).some(k => k.startsWith('[script]')), Object.keys(R.pageErrors));
  console.log('\n----- report -----\n' + md.slice(0, 3000));
  console.log(`${checks} checks, ${wrong} wrong`); process.exitCode = wrong ? 1 : 0;
})().catch(e => { console.error(e.stack || e); process.exit(1); });
