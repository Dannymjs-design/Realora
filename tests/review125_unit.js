// 1.25 review fixes, plain Node (no installs) through tests/_script.js:
//  · regulation is regulation (flowSummary): Real's momentum axis labels overtime like a period — hockey "P4", "Q5" — so regulation ends
//    after the sport's REG_PERIODS; Real writes each scrub frame's x to 3 decimals but the axis exactly, so a frame rounded up past a
//    boundary is still the one at it; baseball's frames are half-innings (the score once each is over), so an inning ends half an inning
//    before the next inning's mark. HALVES & LEAD SWINGS and SCORING BURSTS read regulation's halves and quarters from it, and take
//    regulation's end from the first overtime's start even in a summary saved before the fix.
//  · the cache: a summary saved before the fix that it changes (flowStale) is read once more when a reading needs it — GET only, through
//    the pool — Real not answering keeps the old one; the ones it doesn't change are left alone; old overtime ones stay out of the
//    league pool.
//  · HALVES & LEAD SWINGS' TONIGHT line from the break on (Real still gives the 1st half's last period then).
//  · the scorers' minutes in order: "45'+2" is 1st-half added time, before a 2nd-half goal at 46' (XG & COMEBACKS, GOALS: WHEN THEY COME).
// The momentum feeds below are shaped like Real's (frames a minute apart, x to 3 decimals; the hockey axis and the baseball frames are
// Real's own numbers from captured games); every number checked was worked out by hand.
const { load, check, done } = require('./_script');
const S = load(['flowSummary', 'periodSummary', 'goalsOf', 'moreReadings', 'stateReadings', 'flowStale', 'flowPool', 'FLOW_FIX', 'diag']);
const A = 11, H = 22, NOW = new Date('2026-11-30T19:45:00Z');
const tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const days = n => new Date(+NOW - n * 864e5).toISOString();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const J = v => JSON.stringify(v);
/** a momentum feed shaped like Real's: one frame a minute (x = minute / length, 3 decimals), the axis at exact x */
const feed = (id, len, scoreAt, axis, fin, o = {}) => ({ game: { id, awayTeamId: o.away || A, homeTeamId: o.home || 900 + id, awayTeamScore: fin[0], homeTeamScore: fin[1], status: 'final', isClosed: true, dateTime: days(o.ago || 1) },
  momentumInfo: { scrubFrames: Array.from({ length: (o.last ?? len) + 1 }, (_, m) => ({ x: (m / len).toFixed(3), awayScore: scoreAt(m)[0], homeScore: scoreAt(m)[1] })), momentumAxis: axis, momentum: [], momentumEvents: o.events || [] } });
const stepScore = list => m => { let s = [0, 0]; for (const [t, a, h] of list) if (m >= t) s = [a, h]; return s; }; // [the minute a frame first shows it, away, home]

// ======================================================= hockey: Real's overtime "P4", and a frame rounded up at the end of the 1st
{
  // LEC (home) scores at 19:30 — Real's frame for minute 20 is x '0.308', past the axis' 0.307692 — ATA at 39:24 and 45:00, LEC at 59:12;
  // LEC wins in overtime at 62:18. Regulation 2-2. The axis is Real's own for a 65-minute game: P1 0, P2 30.769…, P3 61.538…, P4 92.307…
  const axis = ['P1', 'P2', 'P3', 'P4'].map((l, k) => ({ label: l, x: (100 * 20 * k) / 65 }));
  const sc = stepScore([[20, 0, 1], [40, 1, 1], [45, 2, 1], [60, 2, 2], [63, 2, 3]]);
  const ev = [[19.5, H], [39.4, A], [45, A], [59.2, H], [62.3, H]].map(([m, t]) => ({ type: 'Goal', x: (m / 65).toFixed(3), teamId: t === H ? 900 + 1 : A }));
  const j = feed(1, 65, sc, axis, [2, 3], { last: 63, events: ev }), sm = S.flowSummary(j, 'nhl');
  check('nhl: Real\'s "P4" is overtime — the 1/16 timeline ends at 60\' (regulation 2-2, not the final 2-3); the score after the 1st, 2nd and 3rd from the frames at their ends',
    J(sm.lab) === '["P1","P2","P3","P4"]' && J(sm.cum) === '[[0,0],[0,1],[1,1],[2,2],[2,3]]' && J(sm.tl[16]) === '[2,2]' && J(sm.fin) === '[2,3]' && sm.xNow === 1.05 && sm.fv === S.FLOW_FIX, { cum: sm.cum, tl16: sm.tl[16], xNow: sm.xNow });
  check('nhl: …the goal at 19:30 is in the 1st period — Real\'s frame at the end of it reads \'0.308\' against the axis\' 0.307692 (it used to be dropped, the 1st read 0-0)', J(sm.cum[1]) === '[0,1]' && J(sm.tl[5]) === '[0,0]' && J(sm.tl[6]) === '[0,1]', [sm.cum[1], sm.tl[5], sm.tl[6]]);
  const noEv = S.flowSummary(feed(2, 65, sc, axis, [2, 3], { last: 63 }), 'nhl'), gg = S.goalsOf(noEv, 'nhl');
  check('nhl: without Real\'s events goalsOf reads the 1/16 timeline — 4 goals in regulation (2-2), the overtime winner not spread into the last minutes', gg && J(gg.reg) === '[2,2]' && gg.goals.length === 4 && gg.goals.filter(x => x.s === 'h').length === 2 && gg.goals.every(x => x.m <= 60), gg);
  { const axSO = [...['P1', 'P2', 'P3', 'P4'].map((l, k) => ({ label: l, x: (100 * 20 * k) / 70 })), { label: 'SO', x: (100 * 65) / 70 }], soSm = S.flowSummary(feed(3, 70, sc, axSO, [2, 3], { last: 63 }), 'nhl');
    check('nhl: overtime "P4" followed by a shoot-out "SO": regulation ends at the first of the two marks (P4), not at the shoot-out', J(soSm.tl[16]) === '[2,2]', soSm.tl[16]); }
  const g2 = S.goalsOf(sm, 'nhl');
  check('nhl: with Real\'s events: the four regulation goals at their minutes (19.5, 39.4, 45, 59.2), regulation 2-2', g2 && !g2.coarse && J(g2.reg) === '[2,2]' && g2.goals.map(x => `${x.m.toFixed(1)}${x.s}`).join() === '19.5h,39.4a,45.0a,59.2h', g2 && g2.goals.map(x => `${x.m.toFixed(1)}${x.s}`).join());
  const nonOt = S.flowSummary(feed(3, 60, stepScore([[40, 1, 0]]), ['P1', 'P2', 'P3'].map((l, k) => ({ label: l, x: (100 * k) / 3 })), [1, 0]), 'nhl');
  check('nhl without overtime: a goal in the 40th minute (frame \'0.667\' against the axis\' 0.666667) is the 2nd period\'s; the timeline runs to 60\'', J(nonOt.cum) === '[[0,0],[0,0],[1,0],[1,0]]' && J(nonOt.tl[16]) === '[1,0]' && nonOt.xNow === 1, nonOt.cum);
}

// ======================================================= basketball and football overtime: HALVES & LEAD SWINGS, SCORING BURSTS
const nbaAt = m => { // ATA away: Q1 28-25, Q2 22-27 (half 50-52; 47-50 a minute before it), Q3 26-24 (76-76), Q4 24-24 (100-100; 96-97 a minute before), OT 12-8
  const key = { 12: [28, 25], 23: [47, 50], 24: [50, 52], 36: [76, 76], 47: [96, 97], 48: [100, 100], 53: [112, 108] };
  const ks = Object.keys(key).map(Number); let prev = 0, pv = [0, 0];
  for (const k of ks) { if (m <= k) { const w = (m - prev) / (k - prev); return [Math.floor(pv[0] + (key[k][0] - pv[0]) * w), Math.floor(pv[1] + (key[k][1] - pv[1]) * w)]; } prev = k; pv = key[k]; }
  return key[53];
};
const nbaAxis = lab => [0, 1, 2, 3].map(k => ({ label: `Q${k + 1}`, x: (100 * 12 * k) / 53 })).concat([{ label: lab, x: (100 * 48) / 53 }]);
const runMore = (sport, sums, game) => { const d = { game, live: !!game.live, teamIds: [A, H], teamData: [], deep: {}, stats: game.stats || null, flow: { perTeam: { [A]: Object.keys(sums) }, sums, sched: {} }, extra: {}, players: { players: [] } }; const L = []; S.moreReadings(d, L, { tk, when: NOW, sport, solo: false, game }); return L.join('\n'); };
for (const lab of ['Q5', 'OT']) {
  const sums = {};
  for (let k = 0; k < 4; k++) sums['g' + k] = S.flowSummary(feed(100 + k, 53, nbaAt, nbaAxis(lab), [112, 108], { ago: k + 1 }), 'nba');
  const sm = sums.g0;
  check(`nba, overtime labelled "${lab}": the half from the frame at it (50-52 — Real's '0.453' past the axis' 0.45283), regulation 100-100 at the end of the 1/16 timeline`, J(sm.cum.slice(0, 5)) === '[[0,0],[28,25],[50,52],[76,76],[100,100]]' && J(sm.tl[8]) === '[50,52]' && J(sm.tl[16]) === '[100,100]', { cum: sm.cum, tl8: sm.tl[8], tl16: sm.tl[16] });
  const hs = sec(runMore('nba', sums, { id: 1, sport: 'nba', season: 2027, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H }), 'HALVES & LEAD SWINGS');
  check(`nba "${lab}": HALVES reads regulation — 1st half 50.0-52.0, 2nd half 50.0-48.0, won the 2nd half 4 (it used to put the overtime in the 2nd half: 62.0-56.0)`, /ATA \(last 4 — few games on file, read loosely\): 1st half 50\.0-52\.0, 2nd half 50\.0-48\.0 \(regulation\)[^\n]*won the 2nd half 4, lost it 0/.test(hs), (hs.match(/ATA \(last[^\n]*/) || [''])[0]);
}
{ // a summary saved before the fix (no fv; its 1/16 timeline ran through the overtime): HALVES still ends regulation at the overtime's start (cum[P])
  const old = S.flowSummary(feed(110, 53, nbaAt, nbaAxis('Q5'), [112, 108]), undefined); delete old.fv;
  const sums = { g0: old, g1: old, g2: old, g3: old };
  const hs = sec(runMore('nba', sums, { id: 1, sport: 'nba', season: 2027, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H }), 'HALVES & LEAD SWINGS');
  check('nba: an old summary whose timeline ends at the final (112-108) — HALVES takes regulation\'s end from the overtime\'s start: 2nd half 50.0-48.0', J(old.tl[16]) === '[112,108]' && /2nd half 50\.0-48\.0 \(regulation\)/.test(hs) && S.flowStale(old, 'nba'), (hs.match(/ATA \(last[^\n]*/) || [''])[0]);
}
{ // NFL: ATA by quarter 7-0, 3-10 (a field goal with 0:30 left in the half: 7-10 the minute before it), 0-7, 14-7 → 24-24; overtime 6-0
  const nflAt = stepScore([[5, 7, 0], [20, 7, 7], [24, 7, 10], [30, 10, 10], [38, 10, 17], [50, 17, 17], [56, 17, 24], [60, 24, 24], [66, 30, 24]]);
  for (const lab of ['Q5', 'OT']) {
    const axis = [0, 1, 2, 3].map(k => ({ label: `Q${k + 1}`, x: (100 * 15 * k) / 70 })).concat([{ label: lab, x: (100 * 60) / 70 }]);
    const sums = {}; for (let k = 0; k < 4; k++) sums['g' + k] = S.flowSummary(feed(200 + k, 70, nflAt, axis, [30, 24], { last: 66, ago: 7 * (k + 1) }), 'nfl');
    const txt = runMore('nfl', sums, { id: 1, sport: 'nfl', season: 2026, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H });
    const hs = sec(txt, 'HALVES & LEAD SWINGS'), sb = sec(txt, 'SCORING BURSTS');
    check(`nfl "${lab}": the field goal 30 seconds before the half is in the 1st half (Real's '0.429' against 0.428571) — 1st half 10.0-10.0, 2nd 14.0-14.0, level 4`, /1st half 10\.0-10\.0, 2nd half 14\.0-14\.0 \(regulation\)[^\n]*won the 2nd half 0, lost it 0, level 4/.test(hs), (hs.match(/ATA \(last[^\n]*/) || [''])[0]);
    check(`nfl "${lab}": quarter by quarter from regulation — scoreless 3rd quarters 4 (not the 2nd), 14+ only in the 4th (the overtime is no quarter)`, /scored 14\+ in a quarter 4 time\(s\) in 4\/4 games \(1st 0, 2nd 0, 3rd 0, 4th 4\)/.test(sb) && /scoreless in 4 of 16 quarters \(1st 0, 2nd 0, 3rd 4, 4th 0\)/.test(sb), (sb.match(/ATA \(last[^\n]*/) || [''])[0]);
  }
}

// ======================================================= baseball: half-inning frames (Real's own numbers from two captured MLB games)
{
  const mlb = (id, frames, innings, fin) => S.flowSummary({ game: { id, awayTeamId: A, homeTeamId: 900 + id, awayTeamScore: fin[0], homeTeamScore: fin[1], status: 'final', isClosed: true, dateTime: days(1) },
    momentumInfo: { scrubFrames: frames.map(([x, a, h]) => ({ x, awayScore: a, homeScore: h })), momentumAxis: Array.from({ length: innings }, (_, k) => ({ label: `${k + 1}${['st', 'nd', 'rd'][k] || 'th'}`, x: (100 * 2 * k) / (frames.length - 1) })), momentum: [], momentumEvents: [] } }, 'mlb');
  const fr = (n, changes) => { let s = [0, 0]; return Array.from({ length: n }, (_, j) => { if (changes[j]) s = changes[j]; return [(j / (n - 1)).toFixed(3), s[0], s[1]]; }); };
  // 9 innings, 18 frames: the away side scores in the top of the 2nd (frame 2), 5th (8) and 6th (10, two), the home side in the bottom of the 9th (17)
  const g9 = mlb(1, fr(18, { 2: [1, 0], 8: [2, 0], 10: [4, 0], 17: [4, 1] }), 9, [4, 1]);
  check('mlb: after each inning — 0-0, 1-0, 1-0, 1-0, 2-0, 4-0, 4-0, 4-0, final 4-1 (the frame half an inning before the next mark: a mark is the next top half, the away side\'s runs in it are the next inning\'s)',
    J(g9.cum) === '[[0,0],[0,0],[1,0],[1,0],[1,0],[2,0],[4,0],[4,0],[4,0],[4,1]]' && J(g9.tl[16]) === '[4,1]' && g9.xNow === 1, g9.cum);
  // 12 innings, 24 frames: home in the bottom of the 2nd (3), away top 4th (6), home bottom 4th (7), away top 5th (8), away top 12th (22), home two in the bottom 12th (23)
  const g12 = mlb(2, fr(24, { 3: [0, 1], 6: [1, 1], 7: [1, 2], 8: [2, 2], 22: [3, 2], 23: [3, 4] }), 12, [3, 4]);
  check('mlb extra innings: after the 2nd 0-1, the 3rd 0-1 (the 4th\'s top-half run is not the 3rd\'s), the 4th 1-2, the 5th 2-2, regulation (9 innings) 2-2 — the 1/16 timeline ends there, past it the game is in extras',
    J(g12.cum.slice(0, 6)) === '[[0,0],[0,0],[0,1],[0,1],[1,2],[2,2]]' && J(g12.cum[9]) === '[2,2]' && J(g12.cum[11]) === '[2,2]' && J(g12.tl[16]) === '[2,2]' && g12.xNow > 1, { cum: g12.cum, tl16: g12.tl[16], xNow: g12.xNow });
}

// ======================================================= sports the fix doesn't change: the same summary either way
{
  const exact = S.flowSummary(feed(300, 48, nbaAt, nbaAxis('x').slice(0, 4), [100, 100], { last: 48 }), 'wnba'); // (a 4-quarter axis at 0 / 25 / 50 / 75)
  check('a 4-quarter game without overtime: the quarters at 25 / 50 / 75 exactly — a summary saved before the fix in football, the WNBA, college basketball or soccer is left alone (not stale); NBA, hockey and baseball ones are read again; period scores and "none" never',
    !S.flowStale({ ...exact, fv: undefined }, 'wnba') && !S.flowStale({ ...exact, fv: undefined }, 'nfl') && !S.flowStale({ lab: ['H1', 'H2'], tl: [], cum: [] }, 'soccer') && S.flowStale({ ...exact, fv: undefined }, 'nba') && S.flowStale({ lab: ['P1', 'P2', 'P3'] }, 'nhl') && S.flowStale({ lab: ['1st'] }, 'mlb')
      && S.flowStale({ lab: ['Q1', 'Q2', 'Q3', 'Q4', 'OT'] }, 'nfl') && !S.flowStale({ lab: ['P1', 'P2', 'P3'], coarse: true }, 'nhl') && !S.flowStale({ none: 1 }, 'nhl') && !S.flowStale(exact, 'nba'), exact.cum);
}

// ======================================================= the cache: re-read once, gently, GET only; the league pool without old overtime games
const realNow = Date.now;
let skew = 0;
Date.now = () => realNow() + skew;
(async () => {
  for (const sport of ['nhl', 'nfl']) {
    const store = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test' } }, asked = [], methods = new Set();
    let failMom = false, inflight = 0, maxIn = 0;
    const axis = sport === 'nhl' ? ['P1', 'P2', 'P3'].map((l, k) => ({ label: l, x: (100 * k) / 3 })) : [0, 1, 2, 3].map(k => ({ label: `Q${k + 1}`, x: 25 * k }));
    const momOf = id => feed(id, 60, stepScore([[12, 1, 0]]), axis, [1, 0], id === 201 ? { away: H, home: 902 } : { away: A, home: 901 });
    const fetch = async (url, init = {}) => {
      skew += 250; inflight++; maxIn = Math.max(maxIn, inflight);
      try {
        await new Promise(r => setTimeout(r, 3));
        methods.add(String(init.method || 'GET').toUpperCase());
        const u = new URL(url), p = u.pathname; asked.push(p + u.search);
        let body = {};
        if (p === `/games/1/sport/${sport}/light`) body = { game: { id: 1, sport, season: 2026, status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamId: A, homeTeamId: H } };
        else if (p === `/teams/${A}/sport/${sport}/recentgames`) body = { games: [101, 102].map((id, k) => ({ id, sport, status: 'final', isClosed: true, dateTime: new Date(Date.now() - (k + 1) * 864e5).toISOString(), awayTeamId: A, homeTeamId: 901, awayTeamScore: 1, homeTeamScore: 0 })) };
        else if (p === `/teams/${H}/sport/${sport}/recentgames`) body = { games: [{ id: 201, sport, status: 'final', isClosed: true, dateTime: new Date(Date.now() - 864e5).toISOString(), awayTeamId: H, homeTeamId: 902, awayTeamScore: 1, homeTeamScore: 0 }] };
        else if (/^\/games\/\d+\/sport\/[a-z]+\/momentum$/.test(p) && +p.split('/')[2] !== 1) { if (failMom) return { status: 503, ok: false, headers: { get: () => null }, json: async () => ({}), text: async () => '' }; body = momOf(+p.split('/')[2]); }
        return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) };
      } finally { inflight--; }
    };
    const R = load(['collect', 'wrappedFetch', 'flowPool', 'flowSummary'], store, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    // saved before the fix (no fv): 101 a regulation game, 201 an overtime one (5 periods / 4 in hockey); 102 saved with the fix
    const lab = sport === 'nhl' ? ['P1', 'P2', 'P3'] : ['Q1', 'Q2', 'Q3', 'Q4'];
    const oldReg = { a: A, h: 901, lab, cum: [[0, 0], [1, 0], [1, 0], [1, 0], [1, 0]].slice(0, lab.length + 1), fin: [1, 0], tl: Array.from({ length: 17 }, (_, k) => (k >= 4 ? [1, 0] : [0, 0])), ev: [], mo: [], ms: [], xNow: 1, marker: 'old' };
    const oldOt = { ...oldReg, a: H, h: 902, lab: [...lab, sport === 'nhl' ? 'P4' : 'Q5'], cum: [...oldReg.cum.slice(0, -1), [0, 0], [1, 0]].slice(0, lab.length + 2), marker: 'old' };
    store[`flow2:${sport}:101`] = J(oldReg); store[`flow2:${sport}:102`] = J({ ...oldReg, fv: 1, marker: 'new' }); store[`flow2:${sport}:201`] = J(oldOt);
    store.flowidx = J([`flow2:${sport}:101`, `flow2:${sport}:102`, `flow2:${sport}:201`]);
    const moms = () => asked.filter(x => /\/momentum$/.test(x) && !/\/games\/1\//.test(x)).map(x => +x.split('/')[2]).sort();
    const poolIds = () => R.flowPool(sport).map(v => `${v.a}-${v.h}${v.fv ? '+' : ''}`).sort().join();
    check(`${sport}: before any reading the league pool leaves out the old overtime summary (its timeline ran through the overtime) and keeps the rest`, poolIds() === (sport === 'nhl' ? `${A}-901,${A}-901+` : `${A}-901,${A}-901+`), poolIds());
    failMom = true;
    const d0 = await R.collect(1, sport, () => {});
    const n0 = moms(), kept0 = JSON.parse(store[`flow2:${sport}:101`]).marker;
    asked.length = 0; failMom = false;
    const d1 = await R.collect(1, sport, () => {});
    const n1 = moms(), s101 = JSON.parse(store[`flow2:${sport}:101`]), s201 = JSON.parse(store[`flow2:${sport}:201`]);
    asked.length = 0;
    await R.collect(1, sport, () => {});
    const n2 = moms();
    if (sport === 'nhl') {
      check('nhl: the two old summaries are read once more (101 for the frame rounding, 201 for its overtime) — not 102, saved with the fix; Real not answering keeps the old ones for the reading', n0.join() === '101,201' && d0?.flow?.sums?.[101]?.marker === 'old' && d0.flow.sums[201]?.marker === 'old' && kept0 === 'old', { n0, kept: [d0?.flow?.sums?.[101]?.marker, d0?.flow?.sums?.[201]?.marker, kept0] });
      check('nhl: …the next reading reads them again and saves them with the fix (fv); the one after asks for none', n1.join() === '101,201' && s101.fv === 1 && s201.fv === 1 && !s101.marker && d1.flow.sums[101].fv === 1 && !n2.length, { n1, n2, fv: [s101.fv, s201.fv] });
      check('nhl: …and the league pool takes them back in', poolIds() === `${A}-901+,${A}-901+,${H}-902+`, poolIds());
    } else {
      check('nfl: an old regulation summary (quarters at 25 / 50 / 75: nothing changes) is not read again — only the overtime one (201)', n0.join() === '201' && n1.join() === '201' && !n2.length && kept0 === 'old' && JSON.parse(store[`flow2:${sport}:101`]).marker === 'old' && s201.fv === 1, { n0, n1, n2 });
    }
    check(`${sport}: GET only, and never more than 2 reads to Real at once`, methods.size === 1 && methods.has('GET') && maxIn <= 2, { methods: [...methods], maxIn });
  }
  Date.now = realNow;

  // ======================================================= HALVES & LEAD SWINGS: tonight's half from the break on
  {
    const sums = {}; for (let k = 0; k < 4; k++) sums['g' + k] = S.flowSummary(feed(400 + k, 53, nbaAt, nbaAxis('Q5'), [112, 108], { ago: k + 1 }), 'nba');
    const per = (q3, q4) => ({ gameBoxScore: { teamBoxScores: [], periods: [{ label: '1st', awayTeamScore: 30, homeTeamScore: 22 }, { label: '2nd', awayTeamScore: 28, homeTeamScore: 24 }, { label: '3rd', awayTeamScore: q3, homeTeamScore: q3 == null ? null : 8 }, { label: '4th', awayTeamScore: q4, homeTeamScore: q4 }] }, playerBoxScores: [], metadata: {} });
    const g = o => ({ id: 1, sport: 'nba', season: 2027, status: 'inprogress', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeamScore: 58, homeTeamScore: 46, live: true, stats: per(null, null), ...o });
    const tl = o => (sec(runMore('nba', sums, g(o)), 'HALVES & LEAD SWINGS').match(/TONIGHT[^\n]*/) || [''])[0];
    const half = tl({ period: 2, periodName: 'Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0 }), half2 = tl({ period: 2, periodName: 'Halftime', timeRemainingMinutes: 0, timeRemainingSeconds: 0 }), zero = tl({ period: 2, periodName: '2nd', timeRemainingMinutes: 0, timeRemainingSeconds: 0 });
    const q2 = tl({ period: 2, periodName: '2nd', timeRemainingMinutes: 5, timeRemainingSeconds: 0 }), q3 = tl({ period: 3, periodName: '3rd', timeRemainingMinutes: 11, timeRemainingSeconds: 0, awayTeamScore: 68, homeTeamScore: 54, stats: per(10, null) });
    check('halves at the break (Real still gives period 2, "Half" / "Halftime" / 0:00): TONIGHT up 12 at the half — as in the 3rd; not with 5:00 left in the 2nd', [half, half2, zero, q3].every(x => /^TONIGHT: up 12 at the half — in these 4 games/.test(x)) && !q2, { half, zero, q2, q3 });
  }

  // ======================================================= the scorers' minutes in order: 1st-half added time before the 2nd half
  {
    // ATA (away) concedes in 1st-half added time (45'+2) and equalises at 46': it went behind, scored again, avoided defeat
    const deep = {}, metas = [];
    [[["45'+2"], ["46'"]], [[], []], [[], []]].forEach(([hm, am], k) => {
      const id = 300 + k, opp = 700 + k;
      metas.push({ id, sport: 'soccer', season: 2026, status: 'final', isClosed: true, dateTime: days(k + 2), homeTeamId: opp, awayTeamId: A, homeTeamScore: hm.length, awayTeamScore: am.length });
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ goal: am.length, xG: '1.40' }) }, { teamId: opp, statValues: sv({ goal: hm.length, xG: '0.60' }) }], periods: [] }, playerBoxScores: [],
        metadata: { scorers: { goals: { home: hm.map(m => ({ name: 'H', minutes: [m] })), away: am.map(m => ({ name: 'A', minutes: [m] })) } } } };
    });
    const game = { id: 1, sport: 'soccer', season: 2026, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H };
    const d = { game, live: false, teamIds: [A, H], deep, teamData: [null, { games: metas }, null, null, { games: [] }, null], teamFeeds: [{ games: metas }, { games: [] }], flow: { perTeam: {}, sums: {} }, extra: { pbp: {} }, players: { players: [] }, key: [], feeds: [] };
    const L1 = []; S.stateReadings(d, L1, { tk, sport: 'soccer', solo: false, game, pools: {} });
    const xc = sec(L1.join('\n'), 'XG & COMEBACKS');
    check('xG & comebacks: a goal conceded at 45\'+2 comes before the equaliser at 46\' — went behind in 1, ahead on xG in it, scored again, avoided defeat (it read "never went behind")', /of the 1 it went behind in: ahead on xG over the match in 1 — scored again in 1 \(2\+ in 0\), avoided defeat in 1/.test(xc) && !/never went behind/.test(xc), (xc.match(/xG \(last[^\n]*/) || [''])[0]);
    const L2 = []; S.moreReadings({ ...d, stats: { metadata: {} } }, L2, { tk, when: NOW, sport: 'soccer', solo: false, game });
    const gw = sec(L2.join('\n'), 'GOALS: WHEN THEY COME');
    check('goals: when they come — 45\'+2 is a 1st-half goal (in 31-45+), conceded first (before 46\'); the equaliser in 46-60', /ATA \(last 3\): scored 1, conceded 1 · by quarter-hour 1-15' 0–0, 16-30' 0–0, 31-45\+' 0–1, 46-60' 1–0[^\n]*first halves 0–1, second halves 1–0/.test(gw) && /conceded it in 1\/3 \(still won 0, drew 1\)/.test(gw), gw.trim().split('\n').slice(1).join(' / ').slice(0, 400));
  }

  const crashed = Object.values(S.diag.items || {}).filter(it => /reading section crashed|read step crashed/i.test(it.kind)).map(it => `${it.kind}: ${it.detail}`);
  check('no reading section crashed in this file', !crashed.length, crashed);
  done();
})().catch(e => { Date.now = realNow; console.log('WRONG crashed: ' + (e && e.stack || e)); process.exitCode = 1; });
