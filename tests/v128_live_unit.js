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
const tenth = h => h.replace(/(>\d+)\.0(?=<)/g, '$1'); // (1.96.0: "13.0" beside "12.4", its tenth said: taken off to compare)
const partsOf = h => { const i = h.indexOf('<div class="tbl"><table><thead><tr><th>Score by part'), j = h.indexOf('<div class="tbl"><table><thead><tr><th>The reading'); return i < 0 ? '' : h.slice(i, j < 0 ? undefined : j); };
const playersOf = h => { const i = h.indexOf('<div class="tbl"><table><thead><tr><th>Player</th>'); if (i < 0) return ''; const s = h.slice(i), j = s.indexOf('</tbody></table></div>'); return s.slice(0, j + 22).replace(/<tr class="plx">[^]*?<\/td><\/tr>/g, ''); };
const openedOf = h => (h.match(/<tr class="plx">[^]*?<\/td><\/tr>/) || [''])[0];

(async () => {
  const S = load(['predHtml', 'gameProjHtml', 'projLive', 'trackPick0', 'tablesHtml', 'leanHtml', 'fixPercents', 'stampRowsAt0', 'tickAt', 'cur', 'view'], { settings: { minConf: 60 } });
  const F = fixture();
  const show = (game, extra = {}, rec = F.rec) => {
    Object.assign(S.cur, { sport: 'nba', key: 'nba:77', gameId: 77, watch: { id: 77, sport: 'nba' }, game, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveTeamBox: F.teamBox, liveBox: F.box, livePeriods: F.periods, liveInjuries: [], finalBox: undefined, boxAt: Date.now(), ...extra });
    S.view.tab = 'players';
    return n135(String(S.predHtml()));
  };
  S.view.plOpen.add('ind|pascal siakam');

  // ── before the game: exactly as 1.27.1 drew it
  const pre = show({ ...F.game, status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 3600e3).toISOString() });
  check('before the game the score by part and the team numbers are byte for byte as 1.27.1 drew them', tenth(partsOf(pre)) === PRE_PARTS, partsOf(pre).slice(0, 300));
  check('…and so are the player tables (no live cells, no "has … now")', playersOf(pre) === PRE_PLAYERS, playersOf(pre).slice(0, 300));
  check('…no live legend, no running number, no "›", no words from Real\'s box', !/Live: now|Final: actual/.test(pre) && !lts(pre) && !/›/.test(pre) && !/from Real's (final )?box:/.test(pre));

  // ── live: Q3 6:00 left, IND 80-78 (a pre-game reading)
  const live = show(F.game);
  const legend = '<div class="dim small msg">Live: now › on track for · <span class="lt" data-s="1080" data-h="0" data-m="0" data-t="1"><span class="lc">18:00</span> left</span> · <span class="g-a">green</span> above the reading, <span class="g-f">red</span> below</div>'; // (1.70.10 c: the legend ends with the numbers' colours said)
  check('live: one legend on top — "Live: now › on track for", with the game\'s time left running with Real\'s clock (18:00)', live.split(legend).length === 2 && live.indexOf(legend) < live.indexOf('<th>Score by part'), (live.match(/<div class="dim small msg">Live[^]*?<\/div>/) || [''])[0]);
  const parts = partsOf(live);
  check('the part being played is marked (● Q3); the parts played and to come are not', /<th>Q1<\/th><th>Q2<\/th><th>● Q3<\/th><th>Q4<\/th><th>Final<\/th>/.test(parts), (parts.match(/<thead>[^]*?<\/thead>/) || [''])[0]);
  check('…a part played shows what it came to, in bold, the reading\'s number in its title (Q1 IND 25, CLE 30)', parts.includes('<td title="the reading: 27"><b>25</b></td>') && parts.includes('<td title="the reading: 28"><b>30</b></td>') && parts.includes('<td title="the reading: 28"><b>24</b></td>'));
  check('…the part being played: now › on track for, on its own clock (6:00 left of the 3rd: 25 › 25 + 27 × half of it to come, fitted to the Final = 38.4)', parts.includes('<td title="the reading: 27">25 › <span class="lt" data-s="360" data-h="25" data-m="13.4187" data-t="1" data-d="1"><b class="lp">38.4</b></span></td>') && parts.includes('24 › <span class="lt" data-s="360" data-h="24" data-m="14" data-t="1" data-d="1"><b class="lp">38.0</b></span>'), parts.slice(0, 900));
  check('…a part to come says its share of the Final\'s rest, the reading\'s number in its title (Q4 28 → 27.8: 13.4 + 27.8 is the 41.25 the Final still has to come)', parts.includes(AS(28, '27.8')) && Math.abs(13.4187 + 27.8313 - 41.25) < 1e-3);
  check('…Final: now › on track for with the same rest as the picks\' totals (110 × 18 of 48 minutes still to come → 80 › 121.3), the reading\'s own in the title', parts.includes('<td title="the reading: 110 — ' + ADDS + '">80 › <span class="lt" data-s="1080" data-h="80" data-m="41.25" data-t="1" data-d="1"><b class="lp">121.3</b></span></td>'), (parts.match(/<td title="the reading: 110[^]*?<\/td>/) || [''])[0]);
  check('team numbers: Real\'s box now › on track for (threes: 8 made, 12.4 × 18/48 to come → 8 › 12.7), the reading and its range in the title', live.includes('<td title="the reading: 12.4, likely 8–17">8 › <span class="lt" data-s="1080" data-h="8" data-m="4.65" data-t="1" data-d="1"><b class="lp">12.7</b></span></td>'), (live.match(/<td title="the reading: 12\.4[^]*?<\/td>/) || [''])[0]);
  check('…Both adds the two sides (17 › 26.5), the reading\'s sum in its title', live.includes('<td title="the reading: 25.4">17 › <span class="lt" data-s="1080" data-h="17" data-m="9.525" data-t="1" data-d="1"><b class="lp">26.5</b></span></td>'));
  check('…a number Real\'s box doesn\'t count (possession) stays as read, dimmed, and says why', live.includes('<td class="dim" title="Real&#39;s live box doesn&#39;t count this">51</td>') && live.includes('<td class="dim">100</td>'));
  const sk = (live.match(/<td title="has 18 now[^]*?<\/td>/) || [''])[0];
  check('a player\'s counting number ticks in place: the projection alone, 1 decimal, the same weight (PTS: 18 now + 24 × 18/48 → 27.0), "has 18 now" in its title', sk === '<td title="has 18 now · the reading: 24, likely 16–32"><span class="lt" data-s="1080" data-h="18" data-m="9" data-t="1" data-d="1"><span class="lp pv">27.0</span></span></td>', sk);
  // (1.67.0 m2, LAL @ MIN: "9.5/9.4" threes at 7/10 — the tries now run with the made part: 4 tried + 5.5 × 18/48 still to come = 6.1)
  check('…made / tried: the made part runs, and its tries with it ("2.8/6.1", "has 2/4 now", the reading\'s 2.1/5.5 in the title)', live.includes('<td title="has 2/4 now · the reading: 2.1/5.5"><span class="lt" data-s="1080" data-h="2" data-m="0.7875" data-t="1" data-d="1"><span class="lp pv">2.8</span></span>/6.1</td>'), (live.match(/<td title="has 2\/4 now[^]*?<\/td>/) || [''])[0]);
  check('…a percentage stays as read (FG% 51)', /<span class="lp pv">2\.8<\/span><\/span>\/6\.1<\/td><td>51<\/td>/.test(live));
  const opened = openedOf(live);
  check('the opened player row says each counting number, after his props: "PTS 18 › 27.0 · read 24, likely 16–32" (1.70.10 c: the tables\' own form, with the reading and its range — "PTS: has 18 · on track for 27.0" before)', /Not Real's lines, no odds; not graded\.<\/div>[^]*<div class="dim small">Live, from Real's box, now › on track for:<\/div><div class="pp"><span class="mk">PTS<\/span><span>18 › <span class="lt" data-s="1080" data-h="18" data-m="9" data-t="1" data-d="1"><b class="lp">27\.0<\/b><\/span> · read 24, likely 16–32<\/span><\/div>/.test(opened) && /<span class="mk">3FG<\/span><span>2\/4 › [^]*?2\.8<\/b><\/span> made · read 2\.1\/5\.5<\/span>/.test(opened) && !/FG%:/.test(opened), txtOf(opened).slice(-200));
  check('no NaN, undefined or null%, and every number a ticking line carries is a finite number', !odd(live) && attrsFinite(live), (txtOf(live).match(/.{0,40}(NaN|undefined|null%).{0,40}/) || [''])[0]);

  // a player who has fouled out adds nothing more and stops; one not in the box yet starts from 0
  { const box = F.box.map(b => (b.player.lastName === 'Allen' ? { ...b, statValues: sv({ pts: 9, reb: 8, pf: 6 }) } : b));
    const rec = { ...F.rec, pred: { ...F.pred, player_projections: [...F.pred.player_projections, { player: 'Bennedict Mathurin', team: 'IND', stats: [{ stat: 'PTS', value: 14 }] }] } };
    const h = show(F.game, { liveBox: box }, rec);
    const al = (h.match(/<td title="has 9 now[^]*?<\/td>/) || [''])[0], ma = (h.match(/data-k="ind\|bennedict mathurin"[^]*?<\/tr>/) || [''])[0];
    check('a player who has fouled out: his number stays where it is, says why, and doesn\'t run', al === '<td title="has 9 now · fouled out · the reading: 13.6, likely 8–20"><span class="lp pv">9.0</span></td>', al);
    check('a player not in Real\'s box yet (he hasn\'t come on): 0 now, his share of the time left to come (14 × 18/48 = 5.3)', /<td title="has 0 now · the reading: 14"><span class="lt" data-s="1080" data-h="0" data-m="5\.25" data-t="1" data-d="1"><span class="lp pv">5\.3<\/span><\/span><\/td>/.test(ma), ma); }

  // an in-game reading: what is still to come counts from what Real's box had at its moment (at0 for team numbers, pl.at for players)
  { const pred = JSON.parse(JSON.stringify(F.pred));
    pred.team_stats[0].at0 = 5; pred.team_stats[1].at0 = 14; pred.player_projections[0].at = { pts: '10', reb: 3 };
    const rec = { ...F.rec, kind: 'live', fracRaw: 0.5, live: { away: 55, home: 54, period: 2 }, pred };
    const h = show(F.game, {}, rec);
    const ind = (h.match(/<td title="the reading: 12\.4[^]*?<\/td>/) || [''])[0], cle = (h.match(/<td title="the reading: 13,[^]*?<\/td>/) || [''])[0], pts = (h.match(/<td title="has 18 now[^]*?<\/td>/) || [''])[0];
    check('an in-game reading: a team number\'s rest counts from Real\'s box at its moment (12.4 − 5 there, 18 of 24 minutes still to come → 8 + 5.55)', /data-h="8" data-m="5\.55"/.test(ind), ind);
    check('…a whole-game number at or below what the box had then is never read as "what\'s left" (13 with 14 at the reading: not 13 × ¾ more)', /data-h="9" data-m="([\d.]+)"/.test(cle) && Math.abs(+cle.match(/data-m="([\d.]+)"/)[1] - 9.75) > 0.01 && attrsFinite(cle), cle);
    check('…a player\'s from his line at its moment (24 − 10 there, ¾ of it to come → 18 + 10.5 = 28.5)', /data-h="18" data-m="10\.5"[^>]*><span class="lp pv">28\.5</.test(pts), pts); }

  // at a break: held, and the next part hasn't started
  { const g = { ...F.game, period: 2, periodName: 'Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 55, homeTeamScore: 54 };
    const h = show(g, { livePeriods: [F.periods[0], F.periods[1], { label: '3rd', awayTeamScore: null, homeTeamScore: null }, { label: '4th', awayTeamScore: null, homeTeamScore: null }] });
    const p = partsOf(h);
    check('at a break the legend says so and its clock doesn\'t run ("Half · 24:00 left")', h.includes('<div class="dim small msg">Live: now › on track for · Half · 24:00 left · <span class="g-a">green</span> above the reading, <span class="g-f">red</span> below</div>') /* (1.70.10 c: the colours said) */, (h.match(/<div class="dim small msg">Live[^]*?<\/div>/) || [''])[0]);
    check('…the part after it hasn\'t started: no ● and the reading\'s number (Q3 27), the halves played in bold', !/●/.test(p) && p.includes('<td title="the reading: 28"><b>30</b></td>' + AS(27, '27') + AS(28, '28')) && p.includes('55 › <span class="lt" data-s="1440" data-h="55" data-m="55"'), p.slice(0, 600)); }

  // overtime: every part of regulation played; what's left at the plain overtime rate, as the picks have it
  { const g = { ...F.game, period: 5, periodName: 'OT', timeRemainingMinutes: 3, timeRemainingSeconds: 0, awayTeamScore: 105, homeTeamScore: 105 };
    const h = show(g, { livePeriods: [F.periods[0], F.periods[1], F.periods[2], { label: '4th', awayTeamScore: 25, homeTeamScore: 27 }, { label: 'OT', awayTeamScore: 0, homeTeamScore: 0 }] });
    // (1.70.0 (a), its review: level with 3:00 left in overtime is inside the foul game's way in — the Final's ticker holds its measured
    //  points in its base, data-h = 105 + kp, and slides the rest; "105 ›" is still the score, and what is to come is kp + data-m)
    const p = partsOf(h), ms = [...p.matchAll(/105 › <span class="lt" data-s="180" data-h="(105(?:\.\d+)?)" data-m="([\d.]+)"/g)].map(m => +(+m[1] - 105 + +m[2]).toFixed(4));
    check('in overtime every part of regulation shows what it came to (Q4 25 / 27), none marked as being played (1.41: overtime\'s own column is — ● OT)', (p.match(/●/g) || []).length === 1 && /● OT<\/th><th>Final<\/th>/.test(p) && p.includes('<td title="the reading: 28"><b>25</b></td>') && p.includes('<td title="the reading: 28"><b>27</b></td>'));
    check('…the final: 105 › more at the plain overtime rate (the same for both sides, a few points — the reading\'s 110 isn\'t chased)', ms.length === 2 && ms[0] === ms[1] && ms[0] > 2 && ms[0] < 15, ms);
    check('…the legend runs the overtime\'s own clock (3:00)', /Live: now › on track for · <span class="lt" data-s="180"[^>]*><span class="lc">3:00<\/span> left/.test(h) && !odd(h) && attrsFinite(h)); }

  // a bare 0:00 (a free throw at the buzzer may still come): no live line for those seconds — the tab as before
  { const g = { ...F.game, period: 4, periodName: '4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 105, homeTeamScore: 103 };
    const h = show(g, { livePeriods: [F.periods[0], F.periods[1], F.periods[2], { label: '4th', awayTeamScore: 25, homeTeamScore: 25 }] });
    check('a bare 0:00 (no "End"): no live lines for those seconds — the tab as before the game', tenth(partsOf(h)) === PRE_PARTS && playersOf(h) === PRE_PLAYERS && !lts(h) && !/Live: now/.test(h)); }

  // regulation over with a winner ("End 4th"): settled — nothing more to come, nothing runs
  { const g = { ...F.game, period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 105, homeTeamScore: 103 };
    const h = show(g, { livePeriods: [F.periods[0], F.periods[1], F.periods[2], { label: '4th', awayTeamScore: 25, homeTeamScore: 25 }] });
    check('"End 4th" with a winner: the legend names it, every part shows what it came to, the final is the score (105 › 105.0), nothing runs', h.includes('<div class="dim small msg">Live: now › on track for · End 4th · <span class="g-a">green</span> above the reading, <span class="g-f">red</span> below</div>') /* (1.70.10 c) */ && partsOf(h).includes('105 › <b class="lp">105.0</b>') && !lts(partsOf(h)) && !odd(h), partsOf(h).slice(-400)); }

  // after the final, with Real's final box: the actual beside the projection
  { const g = { ...F.game, status: 'final', period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 104 };
    const per = [F.periods[0], F.periods[1], F.periods[2], { label: '4th', awayTeamScore: 28, homeTeamScore: 26 }];
    const noBox = show(g, { livePeriods: per });
    check('after the final without Real\'s final box read for this game (1.35): Real\'s last live box as the final numbers, said so — no longer the tab as before the game', /Final: actual \(projected\), from Real's last live box · its final box is read in a moment/.test(noBox) && partsOf(noBox) !== PRE_PARTS && !lts(noBox));
    const noLive = show(g, { livePeriods: per, liveBox: [], liveTeamBox: [] });
    check('…and with no live box at all, the tab as before the game', tenth(partsOf(noLive)) === PRE_PARTS && playersOf(noLive) === PRE_PLAYERS && !/Final: actual/.test(noLive));
    const h = show(g, { livePeriods: per, finalBox: 'nba:77' });
    check('after the final, with Real\'s final box: "Final: actual (projected)" on top, nothing runs', h.split('<div class="dim small msg">Final: actual (projected)</div>').length === 2 && !lts(h));
    check('…the final score beside the reading\'s ("108 (110)"), each quarter what it came to', partsOf(h).includes('<td title="the reading: 110"><b>108</b> <span class="dim">(110)</span></td>') && partsOf(h).includes('<td title="the reading: 28"><b>28</b></td>'));
    check('…team numbers: the actual in bold, the projection beside it dimmed (threes 8 (12.4), both 17 (25.4))', h.includes('<td title="the reading: 12.4, likely 8–17"><b>8</b> <span class="dim">(12.4)</span></td>') && h.includes('<td title="the reading: 25.4"><b>17</b> <span class="dim">(25.4)</span></td>') && h.includes('<td class="dim" title="Real&#39;s final box doesn&#39;t count this">51</td>'));
    check('…players: the actual in bold, "projected X" in its title; the opened row in words', h.includes('<td title="projected 24, likely 16–32"><b>18</b></td>') && h.includes('<td title="projected 2.1/5.5"><b>2/4</b></td>') && /From Real's final box:<\/div><div class="pp"><span class="mk">PTS:<\/span><span>finished with 18 · projected 24<\/span>/.test(openedOf(h)) && !odd(h)); }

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
    const h = n135(String(S.predHtml())), lv = S.projLive(rec), tot = S.trackPick0({ market: 'Total Goals', pick: 'Over 2.5', team: 'game', counts: 'score', confidence: 60 }, false, rec, g, box, false);
    check('soccer: the 1st half shows what it came to, the 2nd is being played (● 2nd Half, on its own 30 minutes)', /<th>1st Half<\/th><th>● 2nd Half<\/th>/.test(h) && h.includes('<td title="the reading: 0.7"><b>1</b></td>') && /<td title="the reading: 0\.9">0 › <span class="lt" data-s="1800"/.test(h), partsOf(h).slice(0, 500));
    check('…the final\'s rest is the goals model\'s (a red card for LEC: fewer of its goals to come) — exactly what the picks\' total goals line has still to come', !!lv && !!tot?.nums && Math.abs(lv.fin.more[0] + lv.fin.more[1] - tot.nums.more) < 1e-9 && (() => { S.cur.liveTeamBox = tb.map(x => ({ ...x, statValues: x.statValues.map(q => (q.label === 'red' ? { ...q, value: 0 } : q)) })); const m = S.projLive(rec).fin.more[1]; S.cur.liveTeamBox = tb; return m > lv.fin.more[1] * 1.2; })(), { tab: lv && lv.fin.more, pick: tot && tot.nums && tot.nums.more });
    check('…corners and a player\'s shots run too, no NaN', /<td title="the reading: 5\.5, likely 3–8">3 › <span class="lt"/.test(h) && /<td title="has 2 now · the reading: 3\.2"><span class="lt"/.test(h) && !odd(h) && attrsFinite(h)); }

  // baseball: innings, not a clock — the legend says how many are left, and nothing runs between reads
  { const names = { a: ['NYY', 'New York', 'Yankees'], h: ['BOS', 'Boston', 'Red Sox'] };
    const g = { id: 5, sport: 'mlb', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'NYY', name: 'Yankees' }, homeTeam: { key: 'BOS', name: 'Red Sox' }, period: 6, periodName: 'Top 6th', awayTeamScore: 3, homeTeamScore: 2 };
    const pred = { summary: 's', winner: { team: 'Yankees', win_probability: 55 }, projected_points: { away: 4.8, home: 4.1 }, period_points: [{ period: 'F5', away: 2.6, home: 2.2 }, { period: 'I6', away: 0.5, home: 0.4 }, { period: 'I9', away: 0.5, home: 0.4 }],
      team_stats: [{ team: 'NYY', stat: 'hits', value: 8.5 }, { team: 'BOS', stat: 'strikeouts', value: 9 }], market_reads: [], team_picks: [], player_props: [], player_projections: [], statOrder: [], statLines: [] };
    const rec = { at: Date.now() - 6000e3, kind: 'pre', sport: 'mlb', label: 'NYY @ BOS', names, bar: 60, fracRaw: 1, pred };
    const per = [1, 2, 3, 4, 5].map(i => ({ label: String(i), awayTeamScore: i === 2 ? 2 : i === 4 ? 1 : 0, homeTeamScore: i === 3 ? 2 : 0 })).concat([{ label: '6', awayTeamScore: 0, homeTeamScore: null }, { label: 'H', awayTeamScore: 6, homeTeamScore: 4 }, { label: 'E', awayTeamScore: 0, homeTeamScore: 1 }]);
    Object.assign(S.cur, { sport: 'mlb', key: 'mlb:5', gameId: 5, watch: { id: 5, sport: 'mlb' }, game: g, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, liveTeamBox: [{ teamId: 1, statValues: sv({ 'h/ab': '6/22', k: 5 }) }, { teamId: 2, statValues: sv({ 'h/ab': '4/20', k: 7 }) }], liveBox: [], livePeriods: per, finalBox: undefined, boxAt: Date.now() });
    const h = n135(String(S.predHtml()));
    check('baseball: the legend says how many innings are left (no clock to run), the first five shows what it came to (3–2, not the hits row), the inning being played is marked', /<div class="dim small msg">Live: now › on track for · ~\d(\.5)? innings left · <span class="g-a">green<\/span> above the reading, <span class="g-f">red<\/span> below<\/div>/ /* (1.70.10 c) */.test(h) && h.includes('<td title="the reading: 2.6"><b>3</b></td>') && h.includes('<td title="the reading: 2.2"><b>2</b></td>') && /<th>● I6<\/th>/.test(h), (h.match(/<div class="dim small msg">Live[^]*?<\/div>/) || [''])[0]);
    check('…team numbers as now › on track for (hits 6 › …), nothing running between reads, no NaN', /<td title="the reading: 8\.5">6 › <b class="lp">\d+\.\d<\/b><\/td>/.test(h) && !lts(h) && !odd(h)); }

  // one-on-one sports: unchanged
  { const names = { a: ['C. Alcaraz', 'Carlos Alcaraz'], h: ['J. Sinner', 'Jannik Sinner'] };
    const pred = { summary: 's', winner: { team: 'Carlos Alcaraz', win_probability: 55 }, projected_points: { away: 2, home: 1 }, period_points: [{ period: 'Set 1', away: 6, home: 4 }], team_stats: [{ team: 'C. Alcaraz', stat: 'aces', value: 8 }, { team: 'J. Sinner', stat: 'aces', value: 6 }], market_reads: [], team_picks: [], player_props: [], player_projections: [] };
    const rec = { at: Date.now() - 3600e3, kind: 'pre', sport: 'tennis', label: 'Alcaraz v Sinner', names, bar: 60, fracRaw: 1, pred };
    const g = { id: 5, sport: 'tennis', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, period: 2, awayTeamScore: 1, homeTeamScore: 0 };
    Object.assign(S.cur, { sport: 'tennis', key: 'tennis:5', game: g, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, liveTeamBox: [{ teamId: 1, statValues: sv({ aces: 5 }) }] });
    const live = String(S.gameProjHtml(pred, rec));
    S.cur.game = { ...g, status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0 };
    check('one-on-one sports (tennis) are unchanged live: no live numbers, the same markup as before the match', S.projLive(rec) === null && live === String(S.gameProjHtml(pred, rec)) && !lts(live) && !/›/.test(live)); }

  // odd numbers from Claude or Real: never NaN, undefined or a non-finite attribute
  { const pred = JSON.parse(JSON.stringify(F.pred));
    pred.period_points.push({ period: 'Q2', away: 'x', home: null });
    pred.team_stats.push({ team: 'IND', stat: 'Steals', value: 7, low: null, high: '' }, { team: 'CLE', stat: 'Rebounds', value: 40 });
    pred.player_projections[0].stats.push({ stat: 'AST', value: '' }, { stat: 'BLK', value: 'N/A' }, { stat: 'STL', value: 1.2 });
    const box = F.box.map(b => (b.player.lastName === 'Siakam' ? { ...b, statValues: sv({ pts: 18, reb: null, '3fg': 'x/y', ast: '—', stl: '' }) } : b));
    const tb = [{ teamId: 1, statValues: sv({ '3fg': '8/20', stl: '—' }) }, { teamId: 2, statValues: sv({ '3fg': '9/24', reb: 'n/a' }) }];
    const h = show(F.game, { liveBox: box, liveTeamBox: tb }, { ...F.rec, pred });
    check('odd values (a part with "x", a team number Real\'s box writes as "—", a player\'s "N/A" or empty number): no NaN, undefined or null%, every attribute finite', !odd(h) && attrsFinite(h), (txtOf(h).match(/.{0,40}(NaN|undefined|null%).{0,40}/) || [''])[0] || [...h.matchAll(/data-[shmd]="[^"]*"/g)].map(m => m[0]).filter(x => !Number.isFinite(+x.split('"')[1])).slice(0, 4));
    const none = show(F.game, { liveTeamBox: null });
    check('Real\'s live team box not read yet: the team numbers stay as read, dimmed, and say so', none.includes('<td class="dim" title="Real&#39;s live box isn&#39;t read yet">12.4</td>'));
    const noCol = show(F.game, { liveTeamBox: [{ teamId: 1, statValues: sv({ reb: 30 }) }, { teamId: 2, statValues: sv({ reb: 28 }) }] });
    check('…a box without that column: "Real\'s live box doesn\'t count this", Both as read and dimmed', noCol.includes('<td class="dim" title="Real&#39;s live box doesn&#39;t count this">12.4</td>') && noCol.includes('<td class="dim">25.4</td>')); }

  // at0: an in-game reading's team_stats rows keep what Real's box had at its moment
  { const pred = { team_stats: [{ team: 'IND', stat: 'Threes', value: 12.4 }, { team: 'Cavaliers', stat: 'threes', value: 13 }, { team: 'IND', stat: 'Possession', value: 51 }, { team: 'both', stat: 'Threes', value: 25 }] };
    S.stampRowsAt0(pred, { gameBoxScore: { teamBoxScores: F.teamBox }, playerBoxScores: F.box }, F.game, F.names);
    check('an in-game reading\'s team_stats rows are stamped with Real\'s box at its moment (IND threes 8, the Cavaliers\' 9); what the box doesn\'t count, or no side, isn\'t', pred.team_stats[0].at0 === 8 && pred.team_stats[1].at0 === 9 && !('at0' in pred.team_stats[2]) && !('at0' in pred.team_stats[3]), pred.team_stats.map(x => x.at0));
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
    check('…run() stamps them for an in-game reading, after both Claude steps, and the review never sees the stamp (withRefs)', /if \(liveNow\) stampRowsAt0\(res\.pred, data\.stats, now, names\);/.test(src) && src.indexOf('stampRowsAt0(res.pred') > src.indexOf('const res = await askClaude(') && /c\.team_stats\.forEach\(x => \{ if \(x && typeof x === 'object'\) delete x\.at0; \}\)/.test(src)); }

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
      check('tickLive: a line keeps the decimals of its data-d (1, 3), one without — a pick\'s, since 1.63.5 — 1, the legend its clock', JSON.stringify(first) === JSON.stringify([['1', '27.0'], ['3', '27.000'], [null, '27.0'], ['c', '18:00']]), first);
      T.tickLive();
      check('…drawn again with nothing changed: nothing is written', writes.length === 0, writes.splice(0));
      for (let t = 10050; t <= 13000; t += 50) { Date.now = () => t0 + t; T.tickLive(); } // (a frame every 50 ms for 3 s)
      const last = k => (writes.filter(w => w[0] === k).pop() || [])[1];
      check('…3 s later, Real\'s clock running: the projections move with it (≈ 26.975 — 18 + 9 × 1077/1080), the clock ≈ 17:57 — the 1-decimal ones still read 27.0, so they were never written again', Math.abs(+last('3') - 26.975) < 0.003 && /^17:5[67]$/.test(last('c')) && last('1') === undefined && last(null) === undefined, [last('3'), last('c'), last('1'), last(null)]);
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
    check(`the live check, the panel ${what}: ${want ? 'reads Real\'s box once (the Projections tab\'s live numbers come from it)' : 'no box read for it'} — GET only`, stats.length === (want ? 1 : 0) && urls.every(u => /^GET /.test(u)) && (!want || (Q.cur.liveTeamBox || []).length === 2), urls);
  }

  // ── 1.28 review fixes ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // an old box is never "now": the box an in-game reading was made from (or one read before the tab was left) can be an hour old
  { const old = show(F.game, { boxAt: Date.now() - 3600e3 }), p = partsOf(old);
    check('review: a box an hour old — the legend says the box numbers wait for Real\'s next box', /<div class="dim small msg">Live: now › on track for · <span class="lt"[^]*?left<\/span> · the box numbers wait for Real's next box · <span class="g-a">green<\/span> above the reading, <span class="g-f">red<\/span> below<\/div>/ /* (1.70.10 c) */.test(old), (old.match(/<div class="dim small msg">Live[^]*?<\/div>/) || [''])[0]);
    check('…team numbers and Both stay as read, dimmed, and say why (never 8 › 12.7 from that box)', old.includes('<td class="dim" title="waiting for Real&#39;s next box (the last one read is over two minutes old)">12.4</td>') && old.includes('<td class="dim">25.4</td>') && !/>(8|9|17) › <span class="lt"/.test(old), (old.match(/<td[^>]*>12\.4<\/td>|<td title="the reading: 12\.4[^]*?<\/td>/) || [''])[0]);
    check('…the parts played aren\'t read off its period rows (no bold "what it came to"); the part being played is marked, as read; the final runs from the game\'s own score', /<th>● Q3<\/th>/.test(p) && !/<b>(25|30|24)<\/b>/.test(p) && p.includes('<td>27</td><td>28</td><td>27</td>' + AS(28, '27.8') + '<td title="the reading: 110 — the parts may not add up to it exactly">80 › <span class="lt"'), p.slice(0, 600));
    check('…players\' numbers stay as read (no "has 18 now" from that box), no words from it in the opened row', !/has \d+ now/.test(old) && !/Live, from Real's box:/.test(old) && playersOf(old).includes('<td title="likely 16–32">24</td>') && !odd(old));
    const none = show(F.game, { boxAt: 0, liveTeamBox: null, liveBox: [], livePeriods: null });
    check('…no box read at all yet: as before — "isn\'t read yet", and no "wait for the next box" note', none.includes('<td class="dim" title="Real&#39;s live box isn&#39;t read yet">12.4</td>') && !/wait for Real's next box|over two minutes old/.test(none) && !odd(none));
    const fresh = show(F.game, { boxAt: Date.now() - 100e3 });
    check('…a box read 100 s ago (the live check reads it once a minute) is still "now"', fresh.includes('8 › <span class="lt" data-s="1080" data-h="8" data-m="4.65"') && !/wait for Real's next box/.test(fresh));
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
    check('…run() gives the box it lends from an in-game reading its age (cur.boxAt = the read\'s time)', /cur\.liveInjuries = data\.stats\?\.stats\?\.injuries \|\| cur\.liveInjuries; if \(data\.stats\) (?:cur\.boxAt = readAt; \}|\{ const m0 = cur\.boxMom, per = data\.stats\.gameBoxScore\?\.periods, wh = boardSig\(now\); cur\.boxAt = readAt; cur\.boxMom = )/.test(src)); }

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
    const h = n135(String(S.predHtml())), row = (h.match(/data-k="ata\|alex silva"[^]*?<\/tr>/) || [''])[0], bruno = (h.match(/data-k="lec\|bruno silva"[^]*?<\/tr>/) || [''])[0];
    check('review: a player not in his own side\'s rows (Alex Silva, not on yet) starts from 0 — never the other side\'s Bruno Silva\'s 4 shots and 60 minutes', /<td title="has 0 now · the reading: 1\.2">/.test(row) && /<td title="has 0 now · the reading: 25">/.test(row) && !/has (4|60) now/.test(row), row);
    check('…Bruno Silva keeps his own line (4 shots, 60 minutes)', /<td title="has 4 now · the reading: 2\.5">/.test(bruno) && /<td title="has 60 now · the reading: 80">/.test(bruno), bruno); }

  // minutes written as Real writes them ("25:48"): 25.8 minutes, never 25
  { const pred = JSON.parse(JSON.stringify(F.pred));
    pred.player_projections[0].stats.unshift({ stat: 'MIN', value: 36, low: 30, high: 40 }); pred.statOrder = ['MIN', ...pred.statOrder]; pred.player_projections[0].at = { min: '12:30', pts: '10' };
    const rec = { ...F.rec, kind: 'live', fracRaw: 0.5, live: { away: 55, home: 54, period: 2 }, pred };
    const box = F.box.map(b => (b.player.lastName === 'Siakam' ? { ...b, statValues: sv({ min: '25:48', pts: 18, reb: 5, '3fg': '2/4', 'fg%': 55 }) } : b));
    const h = show(F.game, { liveBox: box }, rec), td = (h.match(/<td title="has 25[^"]*"[^]*?<\/td>/) || [''])[0];
    check('review: MIN "25:48" in Real\'s box is 25.8 minutes ("has 25:48 now"), and "12:30" at the reading\'s moment 12.5 (36 − 12.5, ¾ of it to come → 25.8 + 17.625 = 43.4)', /^<td title="has 25:48 now · the reading: 36, likely 30–40"><span class="lt" data-s="1080" data-h="25\.8" data-m="17\.625"[^>]*><span class="lp pv">43\.4<\/span>/.test(td), td);
    check('…the opened row says it the same way ("MIN 25:48 › 43.4" — 1.70.10 c\'s form; "MIN: has 25:48 · on track for 43.4" before)', /<span class="mk">MIN<\/span><span>25:48 › <span class="lt"[^>]*><b class="lp">43\.4<\/b>/.test(openedOf(h)), txtOf(openedOf(h)).slice(-160));
    const fin = show({ ...F.game, status: 'final', period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 104 }, { liveBox: box, finalBox: 'nba:77', livePeriods: [F.periods[0], F.periods[1], F.periods[2], { label: '4th', awayTeamScore: 28, homeTeamScore: 26 }] }, rec);
    check('…after the final: "25:48" in bold, as Real writes it', fin.includes('<td title="projected 36, likely 30–40"><b>25:48</b></td>') && !odd(fin)); }

  // opening the Projections tab on a live game whose box is old reads it now (the live check) — never with a box read in the last minute;
  // the live check reads the box for the tab alone no sooner than 27 s after the last one (45 s before 1.66's 40% cut — PROJ_GAP)
  { const mk = () => { const urls = [], body = u => (/\/light$/.test(u) ? { game: { ...F.game, period: 1, periodName: '1st', timeRemainingMinutes: 6 } } : /\/stats$/.test(u) ? { playerBoxScores: F.box, gameBoxScore: { teamBoxScores: F.teamBox, periods: F.periods }, stats: { injuries: [] } } : {});
      const fetch = async (url, init = {}) => { urls.push(`${(init.method || 'GET').toUpperCase()} ${url}`); const b = body(String(url)); return { status: 200, ok: true, headers: { get: k => (/content-type/i.test(k) ? 'application/json' : null) }, json: async () => b, text: async () => JSON.stringify(b) }; };
      const Q = load(['liveCheck', 'projWake', 'wrappedFetch', 'cur', 'view'], { settings: { minConf: 60, learn: false, apiKey: '', dailyBudget: 50, auto: true } }, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
      return { Q, urls }; };
    const prep = async (Q, urls, boxAt, tab = 'players') => { await Q.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); urls.length = 0;
      Object.assign(Q.cur, { watch: { id: 77, sport: 'nba' }, key: 'nba:77', sport: 'nba', data: F.rec, preds: { pre: F.rec, live: null, half: null, live2: null }, phase: 'done', game: { ...F.game, period: 1, periodName: '1st', timeRemainingMinutes: 6 }, gameAt: Date.now() - 70000, liveTeamBox: F.teamBox, liveBox: F.box, livePeriods: F.periods, boxAt });
      Q.view.tab = tab; Q.view.open = true; };
    const statsOf = urls => urls.filter(u => /\/games\/77\/sport\/nba\/stats$/.test(u)).length;
    { const { Q, urls } = mk(); await prep(Q, urls, Date.now() - 3600e3);
      await Q.projWake(); const n1 = statsOf(urls), age = Date.now() - Q.cur.boxAt; await Q.projWake(); const n2 = statsOf(urls);
      check('review: the Projections tab opened with an hour-old box reads Real\'s box at once (one /stats, GET only), and opening it again right after reads nothing more', n1 === 1 && age < 5000 && n2 === 1 && urls.every(u => /^GET /.test(u)), urls); }
    { const { Q, urls } = mk(); await prep(Q, urls, Date.now() - 20e3);
      await Q.projWake();
      check('…with a box read 20 s ago: nothing is read (never two /stats within the minute)', urls.length === 0, urls); }
    { const { Q, urls } = mk(); await prep(Q, urls, Date.now() - 18e3);
      await Q.liveCheck();
      check('…the live check, the tab open, a box read 18 s ago: the score is read, not the box (the tab alone waits 27 s after a box read — 45 s before 1.66)', statsOf(urls) === 0 && urls.some(u => /\/light$/.test(u)), urls); }
    { const { Q, urls } = mk(); await prep(Q, urls, Date.now() - 30e3);
      await Q.liveCheck();
      check('…a box read 30 s ago: the live check reads it (50 s before 1.66)', statsOf(urls) === 1, urls); }
    { const { Q, urls } = mk(); await prep(Q, urls, Date.now() - 3600e3, 'team');
      await Q.projWake();
      check('…on the Team picks tab nothing is woken', urls.length === 0, urls); } }

  // the reading's own yes/no chances: the side it leans and how sure, in the grade's colour
  check('a yes/no chance shows the side it leans and how sure, in its grade\'s colour (6 → "No 94%" green, 54 → "Yes 54%" red, 81 → "Yes 81%")', S.leanHtml(6) === '<span class="g-a" title="the reading\'s chance of yes: 6%">No 94%</span>' && S.leanHtml(54) === '<span class="g-f" title="the reading\'s chance of yes: 54%">Yes 54%</span>' && S.leanHtml(81) === '<span class="g-b" title="the reading\'s chance of yes: 81%">Yes 81%</span>', [S.leanHtml(6), S.leanHtml(54), S.leanHtml(81)]);
  check('…exactly 50: just "50%", coloured as 50; never a single capital before the % (no grade letters)', S.leanHtml(50) === '<span class="g-f" title="the reading\'s chance of yes: 50%">50%</span>' && ![6, 30, 50, 54, 81, 99].some(v => /\b[A-Z] ?\d*%/.test(txtOf(S.leanHtml(v)))));
  check('…on the Projections tab, the market\'s basis kept as its title (1.41: and where it stands now beside it, live)', live.includes('<tr><td title="close games">Overtime</td><td><span class="g-a" title="the reading\'s chance of yes: 6%">No 94%</span></td><td title="where it stands now'));
  { const p = { market_reads: [{ market: 'a', probability: 0.06 }, { market: 'b', probability: 0.54 }, { market: 'c', probability: 1 }] }, q = { market_reads: [{ market: 'a', probability: 1 }, { market: 'b', probability: 54 }] };
    S.fixPercents(p); S.fixPercents(q);
    check('chances written as decimals are read as percentages (0.06 → 6, 0.54 → 54, a 1 among decimals → 100); a 1 beside 54 stays 1%', p.market_reads.map(x => x.probability).join() === '6,54,100' && q.market_reads.map(x => x.probability).join() === '1,54', [p.market_reads.map(x => x.probability), q.market_reads.map(x => x.probability)]); }
  { const pr = l => { const p = { market_reads: l.map((v, i) => ({ market: 'm' + i, probability: v })) }; S.fixPercents(p); return p.market_reads.map(x => x.probability).join(); };
    check('review: a real sub-1% chance beside whole percentages stays (0.8, 81, 41 — never 80%); a lone 1 stays 1%, and so do 1 and 0; a list of decimals still converts (0.5, 0.25 → 50, 25)', pr([0.8, 81, 41]) === '0.8,81,41' && pr([1]) === '1' && pr([1, 0]) === '1,0' && pr([0.5, 0.25]) === '50,25' && pr([0.06, 0, 1]) === '6,0,100', [pr([0.8, 81, 41]), pr([1]), pr([1, 0]), pr([0.5, 0.25]), pr([0.06, 0, 1])]);
    const p = { market_reads: [{ market: 'Overtime', probability: 0.8 }, { market: 'Both teams 100+', probability: 81 }] }; S.fixPercents(p); S.fixPercents(p);
    check('…read twice (a saved reading shown again) it doesn\'t change, and the panel shows the 0.8% as "No 99%"', p.market_reads[0].probability === 0.8 && S.leanHtml(p.market_reads[0].probability).includes('>No 99%<')); }
  { const T = { reads: [{ market: 'Overtime', probability: 6, result: 'no', actual: 'no overtime' }, { market: 'Both teams 100+', probability: 81, result: 'yes' }, { market: 'A 10-0 run', probability: 50, result: 'yes' }] };
    const h = String(S.tablesHtml(T, F.rec));
    check('the Results tab\'s "Said" column the same way ("No 94%", "Yes 81%", "50%"), what happened beside it', h.includes('<tr><td title="no overtime">Overtime</td><td><span class="g-a" title="the reading\'s chance of yes: 6%">No 94%</span></td><td class="under">no</td></tr>') && h.includes('<td><span class="g-b" title="the reading\'s chance of yes: 81%">Yes 81%</span></td><td class="over">yes</td>') && h.includes('<td><span class="g-f" title="the reading\'s chance of yes: 50%">50%</span></td>'), h.slice(0, 400)); }
  done();
})();
