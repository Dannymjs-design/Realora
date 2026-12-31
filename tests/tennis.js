// (the visual review of 1.95.0, its 10: no long dash in the panel's own words: "Live: now", "Final: actual", a comma or a full stop elsewhere)
// Tennis end to end, in a browser, against a Real shaped the way Real really is for tennis: the "teams" of a match are FLAGS (USA,
// Spain), the players are awayPlayerId / homePlayerId, and what Real returns for the USA flag holds every American's matches.
// Before 1.19.2 the script read this as "USA vs Spain" and took a countryman's results for the player's own.
//   node tests/tennis.js        (needs puppeteer — see run_all.js)
const puppeteer = require('puppeteer');
const fs = require('fs');
const script = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })").replace('}, 36000);', '}, 4000);');
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };

const USA = 312911, ESP = 152926, ITA = 222000, SHELTON = 4329433, ALCARAZ = 4329426, FRITZ = 4329440, SINNER = 4329450, GID = 9001;
const pl = (id, first, last, teamId, rank) => ({ id, sport: 'tennis', teamId, firstName: first, lastName: last, displayName: `${first[0]}. ${last}`, isMatchPlayer: true, overallRank: rank, injuryStatus: null });
const P = { [SHELTON]: pl(SHELTON, 'Ben', 'Shelton', USA, 4), [ALCARAZ]: pl(ALCARAZ, 'Carlos', 'Alcaraz', ESP, 3), [FRITZ]: pl(FRITZ, 'Taylor', 'Fritz', USA, 6), [SINNER]: pl(SINNER, 'Jannik', 'Sinner', ITA, 1) };
const F = { [USA]: { id: USA, sport: 'tennis', key: 'USA', name: 'USA', displayName: 'USA' }, [ESP]: { id: ESP, sport: 'tennis', key: 'ESP', name: 'Spain', displayName: 'Spain' }, [ITA]: { id: ITA, sport: 'tennis', key: 'ITA', name: 'Italy', displayName: 'Italy' } };
const day = n => new Date(Date.now() - n * 864e5).toISOString();
const sets = (mine, theirs) => ({ tournamentName: 'ATP Finals', groupSubLabel: 'Hard', bestOf: 3, roundDisplay: 'RR', round: 'RR', awayScoreInfo: { setScores: mine.map((g, k) => ({ games: g, isWinner: g > theirs[k] })) }, homeScoreInfo: { setScores: theirs.map((g, k) => ({ games: g, isWinner: g > mine[k] })) } });
const match = (id, awayP, homeP, ago, mine, theirs) => ({ id, sport: 'tennis', season: 2026, status: 'final', isClosed: true, gameEndDateTime: day(ago), day: day(ago).slice(0, 10), dateTime: day(ago), awayTeamId: P[awayP].teamId, homeTeamId: P[homeP].teamId, awayTeam: F[P[awayP].teamId], homeTeam: F[P[homeP].teamId],
  awayPlayerId: awayP, homePlayerId: homeP, awayPlayer: P[awayP], homePlayer: P[homeP], awayTeamScore: mine.filter((g, k) => g > theirs[k]).length, homeTeamScore: theirs.filter((g, k) => g > mine[k]).length, additionalInfo: sets(mine, theirs), conference: 'ATP' });
// under the USA flag: three of Shelton's matches and two of Fritz's; under Spain: Alcaraz's three
const M = [match(101, SHELTON, SINNER, 2, [6, 7], [4, 6]), match(102, SHELTON, FRITZ, 5, [7, 6], [6, 3]), match(103, SINNER, SHELTON, 9, [6, 6], [3, 4]), match(104, FRITZ, SINNER, 3, [2, 1], [6, 6]), match(105, SINNER, FRITZ, 7, [6, 6], [0, 2]),
  match(201, ALCARAZ, SINNER, 2, [6, 3, 6], [4, 6, 3]), match(202, FRITZ, ALCARAZ, 4, [3, 4], [6, 6]), match(203, ALCARAZ, SINNER, 8, [7, 6], [6, 4])];
const byFlag = flag => M.filter(m => m.awayTeamId === flag || m.homeTeamId === flag);
// tonight: the game as /light gives it — no player objects, only their ids
const tonight = { id: GID, sport: 'tennis', season: 2026, seasonType: 'regularseason', status: 'scheduled', isClosed: false, gameEndDateTime: null, dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamId: USA, homeTeamId: ESP, awayTeam: F[USA], homeTeam: F[ESP], awayPlayerId: SHELTON, homePlayerId: ALCARAZ, conference: 'ATP',
  additionalInfo: { tournamentName: 'ATP Finals', tournamentLevel: 'atp_finals', groupSubLabel: 'Hard', bestOf: 3, round: 'Final', roundDisplay: 'F', awaySeed: 4, homeSeed: 2 } };
const pt = (server, winner, a, h, o = {}) => ({ server, winner, awayScore: a, homeScore: h, isAce: !!o.ace, isDoubleFault: false, firstServeFault: !!o.fault });
const feedOf = m => ({ game: m, plays: [
  ...Array.from({ length: 4 }, (_, k) => ({ id: m.id * 100 + k, type: 'Game', additionalInfo: { server: 'away', isBreak: false, points: [pt('away', 'away', 1, 0, { ace: true }), pt('away', 'away', 2, 0), pt('away', 'home', 2, 1, { fault: true }), pt('away', 'away', 3, 1), pt('away', 'away', 4, 1)] } })),
  ...Array.from({ length: 4 }, (_, k) => ({ id: m.id * 100 + 10 + k, type: 'Game', additionalInfo: { server: 'home', isBreak: k === 0, points: [pt('home', 'home', 0, 1), pt('home', 'away', 1, 1), pt('home', 'home', 1, 2), pt('home', 'home', 1, 3), pt('home', k === 0 ? 'away' : 'home', k === 0 ? 2 : 1, k === 0 ? 3 : 4)] } }))] });
const logOf = pid => ({ playerBoxScores: M.filter(m => m.awayPlayerId === pid || m.homePlayerId === pid).map((m, k) => ({ id: 7e6 + m.id, playerId: pid, teamId: P[pid].teamId, gameId: m.id, played: true, day: m.day, dateTime: m.dateTime, homeTeamId: m.homeTeamId, awayTeamId: m.awayTeamId, homePlayerId: m.homePlayerId, awayPlayerId: m.awayPlayerId, homeTeam: m.homeTeam, awayTeam: m.awayTeam,
  gameResultLabel: 'W 2-0', statValues: [{ label: 'aces', value: 8 + k }, { label: 'df', value: 2 }] })), statsInfo: { stats: [] } });
const reading = { summary: 'Alcaraz to win in two tight sets.', winner: { team: 'Carlos Alcaraz', win_probability: 68, projected_score: 'Shelton 9 - Alcaraz 13' }, projected_points: { away: 9, home: 13 }, player_projections: [], poll_picks: [],
  period_points: [{ period: 'S1', away: 4, home: 6 }, { period: 'S2', away: 5, home: 7 }], team_stats: [{ team: 'Ben Shelton', stat: 'aces', value: 11, low: 6, high: 16 }], market_reads: [{ market: 'a tiebreak in the match', probability: 41, basis: 'both hold serve over 80%' }], key_factors: ['k'], risks: ['r'] };
const T = (market, pick, confidence, team) => ({ market, pick, team, counts: 'score', confidence, projection: 22, alt_pick: '', alt_confidence: 0, reason: 'r', against: 'a', still_open: true, rechecked: false });
const picks = { team_picks: [T('Match Winner', 'Alcaraz', 72, 'Carlos Alcaraz'), T('Moneyline', 'Ben Shelton', 61, 'Ben Shelton'), T('Game Handicap', 'Shelton +4.5', 74, 'Ben Shelton'), T('Game Handicap', 'C. Alcaraz -2.5', 70, 'Carlos Alcaraz'), T('Total Games', 'Over 21.5', 66, 'game'), T('Shelton Total Games', 'Over 9.5', 64, 'Ben Shelton'), T('1st Set Winner', 'Alcaraz', 64, 'Carlos Alcaraz')], player_props: [] };

(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 950 });
  const errs = [], real = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request', r => {
    const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: `<!doctype html><html><head><title>Shelton vs Alcaraz | Real Sports App</title></head><body style="background:#000"><script>const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/${GID}/sport/tennis/feed?x=1',{headers:{'Content-Type':'application/json','real-request-token':'tok','real-auth-info':'auth'}}),300);</script></body></html>` });
    if (!u.startsWith('https://web.realapp.com/')) return r.continue();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS' };
    if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' });
    const full = u.replace('https://web.realapp.com', ''), pth = full.split('?')[0]; real.push(r.method() + ' ' + pth);
    let body = {}, m;
    if ((m = /^\/games\/(\d+)\/sport\/tennis\/(light|stats|players|feed)$/.exec(pth))) {
      const id = +m[1], g = id === GID ? tonight : M.find(x => x.id === id);
      if (m[2] === 'light') body = { game: g };
      else if (m[2] === 'players') body = { players: [P[SHELTON], P[ALCARAZ]] };
      else if (m[2] === 'feed') body = id === GID ? { game: tonight, plays: [], matchPlayerBoxScores: { awayPlayerBoxScore: { playerId: SHELTON, player: P[SHELTON] }, homePlayerBoxScore: { playerId: ALCARAZ, player: P[ALCARAZ] } } } : g ? feedOf(g) : {};
      else if (g && id !== GID) body = { playerBoxScores: [g.awayPlayerId, g.homePlayerId].map(pid => ({ playerId: pid, teamId: P[pid].teamId, player: P[pid], minutes: 0, statValues: [{ label: 'aces', value: 7 }, { label: 'df', value: 2 }] })), gameBoxScore: { periods: [], teamBoxScores: [] } };
    } else if ((m = /^\/teams\/(\d+)\/sport\/tennis\/recentgames$/.exec(pth))) body = { games: byFlag(+m[1]) };
    else if ((m = /^\/teams\/(\d+)\/sport\/tennis$/.exec(pth))) body = { team: F[+m[1]] || null };
    else if ((m = /^\/players\/(\d+)\/sport\/tennis\/seasonfeed$/.exec(pth))) body = logOf(+m[1]);
    return r.respond({ contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
  });
  await p.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('gm')||'{}');
    window.GM_getValue=(k,d)=>(k in window.__store?window.__store[k]:d); window.GM_setValue=(k,v)=>{window.__store[k]=v;sessionStorage.setItem('gm',JSON.stringify(window.__store))};
    window.GM_deleteValue=(k)=>{delete window.__store[k]}; window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.__bodies=[];
    window.GM_xmlhttpRequest=(o)=>{ if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ const body=((b)=>{if(b&&Array.isArray(b.system))b.system=b.system.map(x=>x.text).join('');const m=b&&b.messages&&b.messages[0];if(m&&Array.isArray(m.content))m.content=m.content.map(x=>x.text).join('');return b;})(JSON.parse(o.data)); window.__bodies.push({system:String(body.system).slice(0,30),user:body.messages[0].content,url:o.url});
      const obj=/^You are a sharp/.test(body.system)?${JSON.stringify(reading)}:${JSON.stringify(picks)};
      setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:9000,output_tokens:2000},content:[{type:'text',text:JSON.stringify(obj)}]})}),200); };`);
  await p.evaluateOnNewDocument(script);
  await p.goto('https://www.realapp.com/TennisGame1');
  await p.evaluate(() => { GM_setValue('settings', { apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5', auto: true, dailyBudget: 9, open: true, pinned: true, learn: true, minConf: 60 }); });
  await p.reload();
  const t0 = Date.now(); while (!(await p.evaluate(() => Object.keys(window.__store).some(k => /^pred:/.test(k)))) && Date.now() - t0 < 120000) await new Promise(r => setTimeout(r, 500));
  await new Promise(r => setTimeout(r, 2500));
  const rec = await p.evaluate(() => { const k = Object.keys(window.__store).find(k => /^pred:/.test(k)); return k ? window.__store[k] : null; });
  const bodies = await p.evaluate(() => window.__bodies), brief = (bodies.find(x => /^You are a sharp/.test(x.system)) || {}).user || '';
  const panel = await p.evaluate(() => (document.getElementById('real-predictor')?.shadowRoot?.textContent || '').replace(/\s+/g, ' '));
  const diag = await p.evaluate(() => window.__store.diag);
  check('a reading was made', !!rec && !!rec.pred);
  check('the match is named after its players, not their flags', rec?.label === 'Ben Shelton vs Carlos Alcaraz' && /Ben Shelton vs Carlos Alcaraz/.test(panel) && !/USA vs Spain/.test(panel), rec?.label);
  check('the saved reading knows both players by name (for the picks\' sides)', (rec?.names?.a || []).includes('Shelton') && (rec?.names?.h || []).includes('Carlos Alcaraz'), rec?.names);
  check('the briefing introduces the two players, each with his flag', /# PLAYERS\nBen Shelton \(B\. Shelton\) · USA[^\n]*\nCarlos Alcaraz \(C\. Alcaraz\) · Spain/.test(brief), (brief.match(/# PLAYERS\n[^\n]*\n[^\n]*/) || [''])[0]);
  check('Shelton\'s history is his own three matches — not the five under the USA flag', /# Ben Shelton — LAST 3 /.test(brief) && /# Carlos Alcaraz — LAST 3 /.test(brief), (brief.match(/# Ben Shelton — LAST[^\n]*/) || [''])[0]);
  check('his opponents are named (Sinner, Fritz), and Fritz\'s own results are nowhere counted as Shelton\'s', /Jannik Sinner/.test(brief) && /Ben Shelton — last 3 matches 2-1 · sets 4-2/.test(brief), (brief.match(/Ben Shelton — last 3 matches[^\n]{0,60}/) || [''])[0]);
  check('serve and return are per player, by name', /Ben Shelton — last 3 matches point by point: first serve in/.test(brief) && /Carlos Alcaraz — last 3 matches point by point/.test(brief));
  check('the game line and the seeds use the players\' names', /Ben Shelton vs Carlos Alcaraz — /.test(brief) && /seeds: Ben Shelton 4, Carlos Alcaraz 2/.test(brief));
  check('Real is asked for the two flags\' pages (its only way in), and for both players\' own logs', real.includes(`GET /teams/${USA}/sport/tennis/recentgames`) && real.includes(`GET /teams/${ESP}/sport/tennis/recentgames`) && real.includes(`GET /players/${SHELTON}/sport/tennis/seasonfeed`) && !real.some(x => x.includes(`/teams/${SHELTON}/`)));
  const tp = rec?.pred?.team_picks || [], bet = k => tp[k]?.bet;
  check('the picks\' sides are the players: Alcaraz to win and Shelton to win are two sides of one bet', bet(0)?.k === bet(1)?.k && bet(0).d === 'h' && bet(1).d === 'a', [bet(0), bet(1)]);
  check('…shown as one row each: the other side of the match winner and another line of the game handicap (the two can both win — 1.63.4) are folded, with the reason', /One row per bet/.test(panel) && /Moneyline Ben Shelton 61%(?: —|,) the other side of Alcaraz \(72%\)/ /* (1.84.1, the look: a comma where a long dash stood) */.test(panel) && /Game Handicap C\. Alcaraz -2\.5 70%, another line of the same market as Shelton \+4\.5 \(74%\)\. The two can both win/.test(panel), (panel.match(/One row per bet.{0,260}/) || [''])[0]);
  check('the match total, one player\'s games and the 1st-set winner are their own rows', bet(4)?.k !== bet(5)?.k && !bet(6) && (/Total Games ?Over 21\.5/.test(panel) || /wait for the drop ?Over 21\.5 games 66%/.test(panel)) /* (1.84.27, his "Yes to all eight", R-042: a total under 75% stands on its tile alone, and a player's own is no longer listed) */ && /1st Set Winner ?Alcaraz/.test(panel), [bet(4)?.k, bet(5)?.k]);
  const notes = Object.values(diag?.items || {}).map(it => it.kind);
  check('nothing in the problem log about crashes or picks the tracker can\'t read', !notes.some(k => /crash|can.t read/i.test(k)), notes);
  check('nothing odd on the panel', !/undefined|NaN|\[object Object\]/.test(panel));
  console.log('errors: ' + JSON.stringify(errs) + ' · Real non-GET: ' + real.filter(x => !/^GET /.test(x)).length);
  console.log(`${checks} checks, ${wrong} wrong`);
  await b.close(); if (wrong) process.exitCode = 1;
})();
