// (the visual review of 1.95.0, its 10: no long dash in the panel's own words: "Live: now", "Final: actual", a comma or a full stop elsewhere)
// 1.28 — the Projections tab, live (the user: "i just saw a total tackles move from 30 to 29 to 38 — we might need something similar to a
// live projection we have for the picks"). While the game on screen is on, each number there shows what Real's box has now and where it
// is projected to end ("8 › 15.4"), from the picks' own live arithmetic (liveBase / teamRest), the projection running with Real's clock
// between reads; after the final, with Real's final box, the actual beside the projection. Before the game — and in one-on-one sports —
// the tab is exactly as it was. Also: the reading's own yes/no chances coloured by how sure they are ("No 94%"), the live check reading
// the box for the Projections tab, team_stats rows stamped with the box at an in-game reading's moment. The fixture is made up but shaped
// like Real's (an NBA game, IND @ CLE).
// (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — the old tenths on every card clock were the defect; every clock is now Real's form: whole seconds, tenths in the last minute)
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load, check, done } = require('./_script');
const { n135 } = require('./_n135'); // (1.35's colours left out — see tests/_n135.js)
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const odd = h => /\bNaN\b|\bundefined\b|\bnull%|Infinity|\[object/.test(txtOf(h)) || /data-[a-z]+="(NaN|undefined|null|Infinity|-Infinity)"/.test(h);
const attrsFinite = h => [...String(h).matchAll(/data-([shmd])="([^"]*)"/g)].every(m => m[2] !== '' && Number.isFinite(+m[2]));
const lts = h => (String(h).match(/class="lt"/g) || []).length;

const fixture = () => {
  const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
  const game = { id: 77, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'IND', name: 'Pacers' }, homeTeam: { key: 'CLE', name: 'Cavaliers' }, period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 80, homeTeamScore: 78, dateTime: new Date(Date.now() - 5400e3).toISOString() };
  const pred = { summary: 's', winner: { team: 'Cavaliers', win_probability: 58 }, projected_points: { away: 110, home: 112 },
    period_points: [{ period: 'Q1', away: 27, home: 28 }, { period: 'Q2', away: 28, home: 28 }, { period: 'Q3', away: 27, home: 28 }, { period: 'Q4', away: 28, home: 28 }],
    team_stats: [{ team: 'IND', stat: 'Threes', value: 12.4, low: 8, high: 17 }, { team: 'CLE', stat: 'Threes', value: 13, low: 9, high: 18 },
      { team: 'IND', stat: 'Possession', value: 51 }, { team: 'CLE', stat: 'Possession', value: 49 }],
    market_reads: [{ market: 'Overtime', probability: 6, basis: 'close games' }, { market: 'A 10-0 run', probability: 50, basis: 'runs' }, { market: 'Both teams 100+', probability: 81 }],
    team_picks: [], player_props: [],
    player_projections: [
      { player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'PTS', value: 24, low: 16, high: 32 }, { stat: 'REB', value: 7, low: 4, high: 11 }, { stat: '3FG', value: 2.1, att: 5.5 }, { stat: 'FG%', value: 51 }] },
      { player: 'Jarrett Allen', team: 'CLE', stats: [{ stat: 'PTS', value: 13.6, low: 8, high: 20 }, { stat: 'REB', value: 10.2, low: 6, high: 15 }] }],
    statOrder: ['PTS', 'REB', '3FG', 'FG%'], statLines: [] };
  const rec = { at: Date.now() - 6000e3, kind: 'pre', sport: 'nba', label: 'IND @ CLE', names, bar: 60, fracRaw: 1, pred };
  const teamBox = [{ teamId: 1, statValues: sv({ '3fg': '8/20', reb: 30, pts: 80 }) }, { teamId: 2, statValues: sv({ '3fg': '9/24', reb: 28, pts: 78 }) }];
  const box = [{ teamId: 1, player: { firstName: 'Pascal', lastName: 'Siakam' }, statValues: sv({ pts: 18, reb: 5, '3fg': '2/4', 'fg%': 55 }) },
    { teamId: 2, player: { firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ pts: 9, reb: 8 }) },
    { teamId: 1, player: { firstName: 'Tyrese', lastName: 'Haliburton' }, statValues: sv({ pts: 12 }) },
    { teamId: 2, player: { firstName: 'Donovan', lastName: 'Mitchell' }, statValues: sv({ pts: 21 }) }];
  const periods = [{ label: '1st', awayTeamScore: 25, homeTeamScore: 30 }, { label: '2nd', awayTeamScore: 30, homeTeamScore: 24 }, { label: '3rd', awayTeamScore: 25, homeTeamScore: 24 }, { label: '4th', awayTeamScore: null, homeTeamScore: null }];
  return { names, game, pred, rec, teamBox, box, periods };
};

// the Projections tab as 1.27.1 drew it for this reading (pinned from that version): before the game nothing may change
const PRE_PARTS = '<div class="tbl"><table><thead><tr><th>Score by part</th><th>Q1</th><th>Q2</th><th>Q3</th><th>Q4</th><th>Final</th></tr></thead><tbody><tr><td>IND</td><td>27</td><td>28</td><td>27</td><td>28</td><td><b>110</b></td></tr><tr><td>CLE</td><td>28</td><td>28</td><td>28</td><td>28</td><td><b>112</b></td></tr></tbody></table></div><div class="tbl"><table><thead><tr><th>Team numbers</th><th>IND</th><th>CLE</th><th>Both</th></tr></thead><tbody><tr><td>threes</td><td title="likely 8–17">12.4</td><td title="likely 9–18">13</td><td>25.4</td></tr><tr><td>possession</td><td>51</td><td>49</td><td>100</td></tr></tbody></table></div>';
const PRE_PLAYERS = '<div class="tbl"><table><thead><tr><th>Player</th><th>PTS</th><th>REB</th><th>3FG</th><th>FG%</th></tr></thead><tbody><tr class="team-h"><td colspan="5">IND</td></tr><tr><td><button class="lnk pl" data-act="pl" data-k="ind|pascal siakam" aria-expanded="true">Pascal Siakam</button></td><td title="likely 16–32">24</td><td title="likely 4–11">7</td><td>2.1/5.5</td><td>51</td></tr><tr class="team-h"><td colspan="5">CLE</td></tr><tr><td><button class="lnk pl" data-act="pl" data-k="cle|jarrett allen" aria-expanded="false">Jarrett Allen</button></td><td title="likely 8–20">13.6</td><td title="likely 6–15">10.2</td><td></td><td></td></tr></tbody></table></div>';
// (1.84.61: the parts are shared out from the Final, so they add up to it. The rows here come to 27 + 28 = 55 for IND where the rest had 41.25 for a rest of 41.5: 13.4 and 27.8 in place of 13.5 and 28; the title says what the reading had)
const AS = (r, v) => `<td title="the reading: ${r} — from here, its share of the Final's rest">${v}</td>`, ADDS = 'the parts add up to it — each is shown to a tenth, so the parts as shown can be 0.1 or 0.2 off it from the rounding alone';
const tenth = h => h.replace(/(>\d+)\.0(?=<)/g, '$1'); // (1.100.0: "13.0" beside "12.4", its tenth said: taken off to compare)
const partsOf = h => { const i = h.indexOf('<div class="tbl"><table><thead><tr><th>Score by part'), j = h.indexOf('<div class="tbl"><table><thead><tr><th>The reading'); return i < 0 ? '' : h.slice(i, j < 0 ? undefined : j); };
const playersOf = h => { const i = h.indexOf('<div class="tbl"><table><thead><tr><th>Player</th>'); if (i < 0) return ''; const s = h.slice(i), j = s.indexOf('</tbody></table></div>'); return s.slice(0, j + 22).replace(/<tr class="plx">[^]*?<\/td><\/tr>/g, '').replace(/<span class="pst [^>]*>[^<]*<\/span>/g, '') /* (1.96.0: whether he is playing stands beside his name — v310_status_unit's) */; };
const openedOf = h => (h.match(/<tr class="plx">[^]*?<\/td><\/tr>/) || [''])[0];

(async () => {
  const S = load(['projLive', 'trackPick0', 'tickAt', 'cur', 'view'], { settings: { minConf: 60 } });
  const F = fixture();
  const show = (game, extra = {}, rec = F.rec) => {
    Object.assign(S.cur, { sport: 'nba', key: 'nba:77', gameId: 77, watch: { id: 77, sport: 'nba' }, game, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveTeamBox: F.teamBox, liveBox: F.box, livePeriods: F.periods, liveInjuries: [], finalBox: undefined, boxAt: Date.now(), ...extra });
    S.view.tab = 'players';
    return n135(String(S.predHtml()));
  };
  S.view.plOpen.add('ind|pascal siakam');

  // ── before the game: exactly as 1.27.1 drew it


  // ── live: Q3 6:00 left, IND 80-78 (a pre-game reading)
  const legend = '<div class="dim small msg">Live: now › on track for · <span class="lt" data-s="1080" data-h="0" data-m="0" data-t="1"><span class="lc">18:00</span> left</span> · <span class="g-a">green</span> above the reading, <span class="g-f">red</span> below</div>'; // (1.70.10 c: the legend ends with the numbers' colours said)
  // (1.67.0 m2, LAL @ MIN: "9.5/9.4" threes at 7/10 — the tries now run with the made part: 4 tried + 5.5 × 18/48 still to come = 6.1)


  // a player who has fouled out adds nothing more and stops; one not in the box yet starts from 0
  { const box = F.box.map(b => (b.player.lastName === 'Allen' ? { ...b, statValues: sv({ pts: 9, reb: 8, pf: 6 }) } : b));
    const rec = { ...F.rec, pred: { ...F.pred, player_projections: [...F.pred.player_projections, { player: 'Bennedict Mathurin', team: 'IND', stats: [{ stat: 'PTS', value: 14 }] }] } };
     }

  // an in-game reading: what is still to come counts from what Real's box had at its moment (at0 for team numbers, pl.at for players)
  { const pred = JSON.parse(JSON.stringify(F.pred));
    pred.team_stats[0].at0 = 5; pred.team_stats[1].at0 = 14; pred.player_projections[0].at = { pts: '10', reb: 3 };
    const rec = { ...F.rec, kind: 'live', fracRaw: 0.5, live: { away: 55, home: 54, period: 2 }, pred };
     }

  // at a break: held, and the next part hasn't started
  { const g = { ...F.game, period: 2, periodName: 'Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 55, homeTeamScore: 54 };
     }

  // overtime: every part of regulation played; what's left at the plain overtime rate, as the picks have it
  { const g = { ...F.game, period: 5, periodName: 'OT', timeRemainingMinutes: 3, timeRemainingSeconds: 0, awayTeamScore: 105, homeTeamScore: 105 };
    // (1.70.0 (a), its review: level with 3:00 left in overtime is inside the foul game's way in — the Final's ticker holds its measured
    //  points in its base, data-h = 105 + kp, and slides the rest; "105 ›" is still the score, and what is to come is kp + data-m)
     }

  // a bare 0:00 (a free throw at the buzzer may still come): no live line for those seconds — the tab as before
  { const g = { ...F.game, period: 4, periodName: '4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 105, homeTeamScore: 103 };
     }

  // regulation over with a winner ("End 4th"): settled — nothing more to come, nothing runs
  { const g = { ...F.game, period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 105, homeTeamScore: 103 };
     }

  // after the final, with Real's final box: the actual beside the projection
  { const g = { ...F.game, status: 'final', period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 104 };
    const per = [F.periods[0], F.periods[1], F.periods[2], { label: '4th', awayTeamScore: 28, homeTeamScore: 26 }];
     }

  // soccer: the halves, the goals model's rest for the final (a red card, tonight's xG) — the very rest the picks' totals use
  { const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
    const g = { id: 9, sport: 'soccer', status: 'inprogress', awayTeamId: 11, homeTeamId: 22, awayTeam: { key: 'ATA', name: 'Atalanta' }, homeTeam: { key: 'LEC', name: 'Lecce' }, period: 2, periodName: '2nd Half', timeRemainingMinutes: 60, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 };
    const pred = { summary: 's', winner: { team: 'Atalanta', win_probability: 55 }, projected_points: { away: 1.6, home: 1.1 }, period_points: [{ period: '1st Half', away: 0.7, home: 0.5 }, { period: '2nd Half', away: 0.9, home: 0.6 }],
      team_stats: [{ team: 'ATA', stat: 'corners', value: 5.5, low: 3, high: 8 }, { team: 'LEC', stat: 'corners', value: 4.2 }], market_reads: [], team_picks: [], player_props: [],
      player_projections: [{ player: 'Ademola Lookman', team: 'ATA', stats: [{ stat: 'SHOTS', value: 3.2 }, { stat: 'G', value: 0.4 }] }], statOrder: [], statLines: [] };
    const rec = { at: Date.now() - 6000e3, kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names, bar: 60, fracRaw: 1, pred };
    const tb = [{ teamId: 11, statValues: sv({ xG: '0.9', red: 0, corners: 3 }) }, { teamId: 22, statValues: sv({ xG: '0.3', red: 1, corners: 2 }) }];
    const box = [{ teamId: 11, player: { firstName: 'Ademola', lastName: 'Lookman' }, statValues: sv({ shots: 2, g: 1 }) }, ...['B', 'D', 'F'].map((n, i) => ({ teamId: i % 2 ? 11 : 22, player: { firstName: 'X', lastName: n }, statValues: [] }))];
    Object.assign(S.cur, { sport: 'soccer', key: 'soccer:9', gameId: 9, watch: { id: 9, sport: 'soccer' }, game: g, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, liveTeamBox: tb, liveBox: box, livePeriods: [{ label: 'H1', awayTeamScore: 1, homeTeamScore: 0 }, { label: 'H2', awayTeamScore: 0, homeTeamScore: 0 }], finalBox: undefined, boxAt: Date.now() });
     }

  // baseball: innings, not a clock — the legend says how many are left, and nothing runs between reads
  { const names = { a: ['NYY', 'New York', 'Yankees'], h: ['BOS', 'Boston', 'Red Sox'] };
    const g = { id: 5, sport: 'mlb', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'NYY', name: 'Yankees' }, homeTeam: { key: 'BOS', name: 'Red Sox' }, period: 6, periodName: 'Top 6th', awayTeamScore: 3, homeTeamScore: 2 };
    const pred = { summary: 's', winner: { team: 'Yankees', win_probability: 55 }, projected_points: { away: 4.8, home: 4.1 }, period_points: [{ period: 'F5', away: 2.6, home: 2.2 }, { period: 'I6', away: 0.5, home: 0.4 }, { period: 'I9', away: 0.5, home: 0.4 }],
      team_stats: [{ team: 'NYY', stat: 'hits', value: 8.5 }, { team: 'BOS', stat: 'strikeouts', value: 9 }], market_reads: [], team_picks: [], player_props: [], player_projections: [], statOrder: [], statLines: [] };
    const rec = { at: Date.now() - 6000e3, kind: 'pre', sport: 'mlb', label: 'NYY @ BOS', names, bar: 60, fracRaw: 1, pred };
    const per = [1, 2, 3, 4, 5].map(i => ({ label: String(i), awayTeamScore: i === 2 ? 2 : i === 4 ? 1 : 0, homeTeamScore: i === 3 ? 2 : 0 })).concat([{ label: '6', awayTeamScore: 0, homeTeamScore: null }, { label: 'H', awayTeamScore: 6, homeTeamScore: 4 }, { label: 'E', awayTeamScore: 0, homeTeamScore: 1 }]);
    Object.assign(S.cur, { sport: 'mlb', key: 'mlb:5', gameId: 5, watch: { id: 5, sport: 'mlb' }, game: g, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, liveTeamBox: [{ teamId: 1, statValues: sv({ 'h/ab': '6/22', k: 5 }) }, { teamId: 2, statValues: sv({ 'h/ab': '4/20', k: 7 }) }], liveBox: [], livePeriods: per, finalBox: undefined, boxAt: Date.now() });
     }

  // one-on-one sports: unchanged
  { const names = { a: ['C. Alcaraz', 'Carlos Alcaraz'], h: ['J. Sinner', 'Jannik Sinner'] };
    const pred = { summary: 's', winner: { team: 'Carlos Alcaraz', win_probability: 55 }, projected_points: { away: 2, home: 1 }, period_points: [{ period: 'Set 1', away: 6, home: 4 }], team_stats: [{ team: 'C. Alcaraz', stat: 'aces', value: 8 }, { team: 'J. Sinner', stat: 'aces', value: 6 }], market_reads: [], team_picks: [], player_props: [], player_projections: [] };
    const rec = { at: Date.now() - 3600e3, kind: 'pre', sport: 'tennis', label: 'Alcaraz v Sinner', names, bar: 60, fracRaw: 1, pred };
    const g = { id: 5, sport: 'tennis', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, period: 2, awayTeamScore: 1, homeTeamScore: 0 };
    Object.assign(S.cur, { sport: 'tennis', key: 'tennis:5', game: g, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, liveTeamBox: [{ teamId: 1, statValues: sv({ aces: 5 }) }] });
    S.cur.game = { ...g, status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0 };
     }

  // odd numbers from Claude or Real: never NaN, undefined or a non-finite attribute
  { const pred = JSON.parse(JSON.stringify(F.pred));
    pred.period_points.push({ period: 'Q2', away: 'x', home: null });
    pred.team_stats.push({ team: 'IND', stat: 'Steals', value: 7, low: null, high: '' }, { team: 'CLE', stat: 'Rebounds', value: 40 });
    pred.player_projections[0].stats.push({ stat: 'AST', value: '' }, { stat: 'BLK', value: 'N/A' }, { stat: 'STL', value: 1.2 });
    const box = F.box.map(b => (b.player.lastName === 'Siakam' ? { ...b, statValues: sv({ pts: 18, reb: null, '3fg': 'x/y', ast: '—', stl: '' }) } : b));
    const tb = [{ teamId: 1, statValues: sv({ '3fg': '8/20', stl: '—' }) }, { teamId: 2, statValues: sv({ '3fg': '9/24', reb: 'n/a' }) }];
     }

  // at0: an in-game reading's team_stats rows keep what Real's box had at its moment
  { const pred = { team_stats: [{ team: 'IND', stat: 'Threes', value: 12.4 }, { team: 'Cavaliers', stat: 'threes', value: 13 }, { team: 'IND', stat: 'Possession', value: 51 }, { team: 'both', stat: 'Threes', value: 25 }] };
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
     }

  // tickLive: the decimals from data-d, written only when they change
  { const writes = [], mk = (d, s = '1080', h = '18', m = '9') => { const lp = { set textContent(v) { writes.push([d, v]); } }, lc = { set textContent(v) { writes.push(['c', v]); } }; return { dataset: { s, h, m, t: '1', ...(d != null ? { d } : {}) }, querySelector: q => (q === '.lp' ? (d === 'clock' ? null : lp) : q === '.lc' && d === 'clock' ? lc : null) }; };
    const els = [mk('1'), mk('3'), mk(null), mk('clock', '1080', '0', '0')]; // (1.63.5: a pick's line — no data-d — to one decimal too)
    const body = { style: {}, scrollTop: 0, innerHTML: '', querySelector: () => null, querySelectorAll: q => (q === '.lt[data-t="1"]' ? els : []) };
    const root = { set innerHTML(v) {}, querySelector: q => (q === '.body' ? body : { innerHTML: '', addEventListener() {} }), addEventListener() {} };
    const T = load(['mount', 'tickLive', 'startTick', 'noteObs', 'cur', 'view', 'tickAt'], { settings: { minConf: 60 } }, { doc: { hidden: false, createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} }, body: { appendChild() {} }, addEventListener() {} } });
    T.mount(); T.view.open = true;
    const realNow = Date.now, t0 = realNow();
    Object.assign(T.cur, { sport: 'nba', key: 'nba:77', watch: { id: 77, sport: 'nba' }, game: { ...F.game }, gameAt: 0 });
    T.noteObs({ ...F.game, timeRemainingSeconds: 10 }, t0, 'read'); T.noteObs(F.game, t0 + 10000, 'read'); // (Real's clock ran 10 s in 10 s: running)
    try {
      Date.now = () => t0 + 10000; T.startTick(); T.tickLive();
      const first = writes.splice(0);
      T.tickLive();
      check('…drawn again with nothing changed: nothing is written', writes.length === 0, writes.splice(0));
      for (let t = 10050; t <= 13000; t += 50) { Date.now = () => t0 + t; T.tickLive(); } // (a frame every 50 ms for 3 s)
      const last = k => (writes.filter(w => w[0] === k).pop() || [])[1];
      check('tickAt: the time left runs down and the projection with it, never past the end', JSON.stringify(T.tickAt(1080, 18, 9, 3)) === JSON.stringify({ left: 1077, proj: 18 + 9 * 1077 / 1080 }) && T.tickAt(360, 25, 13.5, 400).proj === 25);
    } finally { Date.now = realNow; } }

  // the live check reads Real's box for the Projections tab (one /stats a minute, as for the picks) — and not when nothing needs it
  for (const [what, tab, open, want] of [['open on Projections', 'players', true, true], ['on Team picks with no picks to follow', 'team', true, false], ['folded away', 'players', false, false]]) {
    const urls = [], body = u => (/\/light$/.test(u) ? { game: { ...F.game } } : /\/stats$/.test(u) ? { playerBoxScores: F.box, gameBoxScore: { teamBoxScores: F.teamBox, periods: F.periods }, stats: { injuries: [] } } : {});
    const fetch = async (url, init = {}) => { urls.push(`${(init.method || 'GET').toUpperCase()} ${url}`); const b = body(String(url)); return { status: 200, ok: true, headers: { get: k => (/content-type/i.test(k) ? 'application/json' : null) }, json: async () => b, text: async () => JSON.stringify(b) }; };
    const Q = load(['liveCheck', 'wrappedFetch', 'cur', 'view'], { settings: { minConf: 60, learn: false, apiKey: '', dailyBudget: 50, auto: true } }, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
    await Q.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); // (Real's page signs a request: the panel may read)
    urls.length = 0;
    const g1 = { ...F.game, period: 1, periodName: '1st', timeRemainingMinutes: 6 }; // (the 1st quarter: no halftime look due)
    Object.assign(Q.cur, { watch: { id: 77, sport: 'nba' }, key: 'nba:77', sport: 'nba', data: F.rec, preds: { pre: F.rec, live: null, half: null, live2: null }, phase: 'done', game: g1, gameAt: Date.now() - 70000, liveTeamBox: null, liveBox: [] });
    Q.view.tab = tab; Q.view.open = open;
    await Q.liveCheck();
    const stats = urls.filter(u => /\/games\/77\/sport\/nba\/stats$/.test(u));
  }

  // ── 1.28 review fixes ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // an old box is never "now": the box an in-game reading was made from (or one read before the tab was left) can be an hour old
  { 
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
     }

  // a player not in his own side's rows hasn't come on — never another side's player who shares his last name
  { const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
    const g = { id: 9, sport: 'soccer', status: 'inprogress', awayTeamId: 11, homeTeamId: 22, awayTeam: { key: 'ATA', name: 'Atalanta' }, homeTeam: { key: 'LEC', name: 'Lecce' }, period: 2, periodName: '2nd Half', timeRemainingMinutes: 60, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 };
    const pred = { summary: 's', winner: { team: 'Atalanta', win_probability: 55 }, projected_points: { away: 1.6, home: 1.1 }, period_points: [], team_stats: [], market_reads: [], team_picks: [], player_props: [],
      player_projections: [{ player: 'Alex Silva', team: 'ATA', stats: [{ stat: 'SHOTS', value: 1.2 }, { stat: 'MIN', value: 25 }] }, { player: 'Bruno Silva', team: 'LEC', stats: [{ stat: 'SHOTS', value: 2.5 }, { stat: 'MIN', value: 80 }] }], statOrder: ['SHOTS', 'MIN'], statLines: [] };
    const rec = { at: Date.now() - 6000e3, kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names, bar: 60, fracRaw: 1, pred };
    const box = [{ teamId: 11, player: { firstName: 'Ademola', lastName: 'Lookman' }, statValues: sv({ shots: 2, min: 60 }) }, { teamId: 22, player: { firstName: 'Bruno', lastName: 'Silva' }, statValues: sv({ shots: 4, min: 60 }) },
      { teamId: 11, player: { firstName: 'X', lastName: 'B' }, statValues: sv({ shots: 0, min: 60 }) }, { teamId: 22, player: { firstName: 'X', lastName: 'D' }, statValues: sv({ shots: 1, min: 60 }) }];
    Object.assign(S.cur, { sport: 'soccer', key: 'soccer:9', gameId: 9, watch: { id: 9, sport: 'soccer' }, game: g, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, liveTeamBox: [{ teamId: 11, statValues: sv({ xG: '0.9', red: 0 }) }, { teamId: 22, statValues: sv({ xG: '0.3', red: 0 }) }], liveBox: box, livePeriods: [], finalBox: undefined, boxAt: Date.now() });
    S.view.tab = 'players';
     }

  // minutes written as Real writes them ("25:48"): 25.8 minutes, never 25
  { const pred = JSON.parse(JSON.stringify(F.pred));
    pred.player_projections[0].stats.unshift({ stat: 'MIN', value: 36, low: 30, high: 40 }); pred.statOrder = ['MIN', ...pred.statOrder]; pred.player_projections[0].at = { min: '12:30', pts: '10' };
    const rec = { ...F.rec, kind: 'live', fracRaw: 0.5, live: { away: 55, home: 54, period: 2 }, pred };
    const box = F.box.map(b => (b.player.lastName === 'Siakam' ? { ...b, statValues: sv({ min: '25:48', pts: 18, reb: 5, '3fg': '2/4', 'fg%': 55 }) } : b));
     }

  // opening the Projections tab on a live game whose box is old reads it now (the live check) — never with a box read in the last minute;
  // the live check reads the box for the tab alone no sooner than 27 s after the last one (45 s before 1.66's 40% cut — PROJ_GAP)
  { const mk = () => { const urls = [], body = u => (/\/light$/.test(u) ? { game: { ...F.game, period: 1, periodName: '1st', timeRemainingMinutes: 6 } } : /\/stats$/.test(u) ? { playerBoxScores: F.box, gameBoxScore: { teamBoxScores: F.teamBox, periods: F.periods }, stats: { injuries: [] } } : {});
      const fetch = async (url, init = {}) => { urls.push(`${(init.method || 'GET').toUpperCase()} ${url}`); const b = body(String(url)); return { status: 200, ok: true, headers: { get: k => (/content-type/i.test(k) ? 'application/json' : null) }, json: async () => b, text: async () => JSON.stringify(b) }; };
      const Q = load(['liveCheck', 'wrappedFetch', 'cur', 'view'], { settings: { minConf: 60, learn: false, apiKey: '', dailyBudget: 50, auto: true } }, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
      return { Q, urls }; };
    const prep = async (Q, urls, boxAt, tab = 'players') => { await Q.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); urls.length = 0;
      Object.assign(Q.cur, { watch: { id: 77, sport: 'nba' }, key: 'nba:77', sport: 'nba', data: F.rec, preds: { pre: F.rec, live: null, half: null, live2: null }, phase: 'done', game: { ...F.game, period: 1, periodName: '1st', timeRemainingMinutes: 6 }, gameAt: Date.now() - 70000, liveTeamBox: F.teamBox, liveBox: F.box, livePeriods: F.periods, boxAt });
      Q.view.tab = tab; Q.view.open = true; };
    const statsOf = urls => urls.filter(u => /\/games\/77\/sport\/nba\/stats$/.test(u)).length;
    { const { Q, urls } = mk(); await prep(Q, urls, Date.now() - 3600e3);
       const n1 = statsOf(urls), age = Date.now() - Q.cur.boxAt;  const n2 = statsOf(urls);
       }
    { const { Q, urls } = mk(); await prep(Q, urls, Date.now() - 20e3);
      check('…with a box read 20 s ago: nothing is read (never two /stats within the minute)', urls.length === 0, urls); }
    { const { Q, urls } = mk(); await prep(Q, urls, Date.now() - 18e3);
      await Q.liveCheck();
      check('…the live check, the tab open, a box read 18 s ago: the score is read, not the box (the tab alone waits 27 s after a box read — 45 s before 1.66)', statsOf(urls) === 0 && urls.some(u => /\/light$/.test(u)), urls); }
    { const { Q, urls } = mk(); await prep(Q, urls, Date.now() - 30e3);
      await Q.liveCheck();
       }
    { const { Q, urls } = mk(); await prep(Q, urls, Date.now() - 3600e3, 'team');
      check('…on the Team picks tab nothing is woken', urls.length === 0, urls); } }

  // the reading's own yes/no chances: the side it leans and how sure, in the grade's colour
  { const p = { market_reads: [{ market: 'a', probability: 0.06 }, { market: 'b', probability: 0.54 }, { market: 'c', probability: 1 }] }, q = { market_reads: [{ market: 'a', probability: 1 }, { market: 'b', probability: 54 }] };
     }
  { const pr = l => { const p = { market_reads: l.map((v, i) => ({ market: 'm' + i, probability: v })) }; S.fixPercents(p); return p.market_reads.map(x => x.probability).join(); };
    const p = { market_reads: [{ market: 'Overtime', probability: 0.8 }, { market: 'Both teams 100+', probability: 81 }] };  
     }
  { const T = { reads: [{ market: 'Overtime', probability: 6, result: 'no', actual: 'no overtime' }, { market: 'Both teams 100+', probability: 81, result: 'yes' }, { market: 'A 10-0 run', probability: 50, result: 'yes' }] };
     }
  done();
})();
