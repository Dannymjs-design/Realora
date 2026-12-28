// 1.26 — the shared groundwork for Grok's readings (Batch 0):
//  - one play-by-play summary version per sport (PBP_V / pbpV): a saved summary older than its sport's number is read once more; 1.25's
//    soccer / hockey summaries (stv, the score states) count as version 1; football was at 1 since Batch 2 (its `ply` field). 1.84.45: soccer and
//    football at 2, basketball at 1 (the play-by-play's counts put right): one saved under its sport's version is read once more, once;
//  - FIX_BUILT_V 2, and the sports FIX_BUILT rows can name;
//  - the opponent tiers hoisted out of SCORING BASELINE into the shared scope — the section's text is the same as 1.25's, word for word;
//  - "(bench)" in KEY PLAYERS — LAST GAMES only for basketball (every MLB log line and a soccer keeper's 90 minutes said "(bench)").
// The fixtures are made up but shaped like Real's responses. Plain Node, no installs.
const { load, check, done } = require('./_script');
const A = 11, H = 22, NOW = Date.now();
const days = n => new Date(NOW - n * 864e5).toISOString();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } };

const S = load(['brief', 'pbpSummary', 'PBP_V', 'pbpV', 'FIX_BUILT_V', 'FIX_BUILT', 'fixCover', 'diag']);

// ===================================================================== the summary version
check('PBP_V: hockey at 1 (1.25\'s score states); soccer and football at 2, basketball at 1 (1.84.45: the counts put right); baseball none', S.PBP_V.soccer === 2 && S.PBP_V.nhl === 1 && S.PBP_V.nfl === 2 && S.PBP_V.ncaaf === 2 && S.PBP_V.nba === 1 && !S.PBP_V.mlb, S.PBP_V);
check('pbpV: a summary stamped pv reads as that; 1.25\'s stv as 1; nothing as 0', S.pbpV({ pv: 3 }) === 3 && S.pbpV({ stv: 1 }) === 1 && S.pbpV({}) === 0 && S.pbpV(null) === 0 && S.pbpV({ pv: 2, stv: 1 }) === 2);
{
  const feed = sport => ({ game: { awayTeamId: A, homeTeamId: H, status: 'final', isClosed: true }, plays: [{ sequence: 1, teamId: A, type: sport === 'soccer' ? 'Goal' : 'FieldGoalMade', period: 1, timeRemainingMinutes: 10, points: sport === 'soccer' ? 1 : 2, awayTeamScore: sport === 'soccer' ? 1 : 2, homeTeamScore: 0 }] });
  const so = S.pbpSummary(feed('soccer'), 'soccer'), nb = S.pbpSummary(feed('mlb'), 'mlb');
  check('pbpSummary stamps the sport\'s version (soccer pv 2 since 1.84.45, stv kept); a sport without one gets neither', so.pv === 2 && so.stv === 1 && nb.pv === undefined && nb.stv === undefined, { soccer: [so.pv, so.stv], mlb: [nb.pv, nb.stv] });
}

// ===================================================================== FIX_BUILT
check('FIX_BUILT_V is 2 or later (1.26; 3 since 1.31)', S.FIX_BUILT_V >= 2);
check('every FIX_BUILT row names sports that exist (FIX_SPORTS: baseball, tennis, UFC and golf too)', S.FIX_BUILT.every(b => b.sports.size && ![...b.sports].includes(undefined)), S.FIX_BUILT.filter(b => [...b.sports].includes(undefined)).map(b => b.to));

// ===================================================================== SCORING BASELINE, the same text after the hoist
// (each side's season games against a ranked opponent, a standings row above / below .500, Real's rated list, and a smaller program;
// the rows also carry Real's lines, which are never read)
function fixture(sport) {
  const games = (tid, list) => list.map(([opp, us, them, home, rank], k) => ({ id: tid * 1000 + k, sport, season: 2027, status: 'final', isClosed: true, dateTime: days(k + 1), homeTeamId: home ? tid : opp, awayTeamId: home ? opp : tid, homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? T[tid] : { id: opp, key: 'O' + opp }, awayTeam: home ? { id: opp, key: 'O' + opp } : T[tid], ...(rank ? (home ? { awayTeamRank: rank } : { homeTeamRank: rank }) : {}), pointSpread: -13.25, overUnder: 333.25 }));
  const ga = games(A, [[301, 80, 70, true, 12], [302, 90, 60, false], [303, 75, 77, true], [304, 100, 55, false], [305, 70, 72, true, 5], [306, 88, 66, false]]);
  const gh = games(H, [[401, 66, 70, false], [302, 85, 64, true], [402, 70, 60, false, 20], [403, 95, 50, true], [404, 60, 75, false]]);
  const standings = { tables: { c1: { rows: [{ id: 302, w: 10, l: 2, rk: 1, name: 'Strong U' }, { id: 303, w: 3, l: 9, rk: 2 }, { id: A, w: 5, l: 1, rk: 3 }, { id: 401, w: 6, l: 6, rk: 4 }] }, T25: { rows: [{ id: 301, rk: 12 }] } }, labels: { c1: 'Conf' } };
  const game = { id: 1, sport, season: 2027, status: 'scheduled', dateTime: new Date(NOW + 3600e3).toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], homeTeamRank: 18 };
  return { game, teamIds: [A, H], teamData: [{ team: T[A] }, { games: ga }, T[A], { team: T[H] }, { games: gh }, T[H]], teamFeeds: [{ games: ga }, { games: gh }], extra: { standings, ranks: { primary: { team: [[404, 1]] } }, pastTalk: {} }, players: { players: [] }, posts: { posts: [] }, postComments: [], deep: {}, feeds: [], key: [], polls: [] };
}
{ // (the texts below are what 1.25.0 wrote for these games, word for word; feedback batch, Dec 28 2026: a men's college game totals about 150, the width is SCORING MODEL's, the common measure only from 5 games a side and with no verdict — tests/v250_told_words_unit.js)
  const W = {
    ncaam: '\n# SCORING BASELINE & DATA COVERAGE (start projected_points here, then adjust)\nATA — 6 finished games on Real this season: vs strong opponents 3g 80.0-67.3 (total 147.3) · vs average 1g 75.0-77.0 (total 152.0) · vs smaller programs 2g 94.0-60.5 (total 154.5) · all 6g 83.8-66.7 (total 150.5)\nLEC — 5 finished games on Real this season: vs strong opponents 3g 71.7-66.3 (total 138.0) · vs average 1g 66.0-70.0 (total 136.0) · vs smaller programs 1g 95.0-50.0 (total 145.0) · all 5g 75.2-63.8 (total 139.0)\nBaseline tonight (from results only): ATA 74.7 – LEC 70.9, total 145.6 · a typical NCAAM game totals about 150, and totals land within about ±17.0 of expectation in two of three games · ATA faces a strong opponent, LEC faces a strong opponent · venue not included\n',
  };
  const t = S.brief(fixture('ncaam')), base = sec(t, 'SCORING BASELINE');
  check('SCORING BASELINE (college, three tiers): the same text as 1.25 after the opponent tiers moved to the shared scope', base === W.ncaam, base);
  check('…and the rows\' lines (pointSpread, overUnder) never reach the briefing', !/13\.25|333\.25|spread|over\/?under/i.test(base));
  for (const sport of ['nba', 'nfl', 'soccer']) {
    const b = sec(S.brief(fixture(sport)), 'SCORING BASELINE');
    check(`SCORING BASELINE (${sport}): tiers read as before — strong (ranked / above .500 / rated), the rest .500-or-worse, no smaller programs`, /vs strong opponents 3g 80\.0-67\.3/.test(b) && /vs \.500-or-worse 3g 87\.7-66\.0/.test(b) && /LEC — 5 finished games on Real this season: vs strong opponents 3g/.test(b) && !/smaller programs/.test(b), b.split('\n')[2]);
  }
}

// ===================================================================== "(bench)" only in basketball
{
  const base = sport => {
    const game = { id: 1, sport, season: 2027, status: 'scheduled', dateTime: new Date(NOW + 3600e3).toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H] };
    const p = { id: 5, displayName: 'Bench Guy', firstName: 'Bench', lastName: 'Guy', teamId: A, position: sport === 'mlb' ? 'SS' : sport === 'soccer' ? 'GK' : 'G' };
    const rows = [1, 2].map(k => ({ played: true, day: `Nov ${k}`, teamId: A, homeTeamId: A, awayTeamId: 900 + k, gameResultLabel: 'W 5-3', started: k === 1 ? 0 : 1, minutes: 90, statValues: sv(sport === 'mlb' ? { ab: 4, h: 1 } : { min: 90 }) }));
    return { game, teamIds: [A, H], teamData: [{ team: T[A] }, { games: [] }, T[A], { team: T[H] }, { games: [] }, T[H]], teamFeeds: [], extra: { pastTalk: {} }, players: { players: [p] }, posts: { posts: [] }, postComments: [], deep: {}, feeds: [{ playerBoxScores: rows }], key: [p], polls: [] };
  };
  const logOf = sport => sec(S.brief(base(sport)), 'KEY PLAYERS');
  const nba = logOf('nba'), mlb = logOf('mlb'), soc = logOf('soccer');
  check('KEY PLAYERS — LAST GAMES: a basketball row with started 0 still says "(bench)", once', (nba.match(/\(bench\)/g) || []).length === 1, nba.split('\n').filter(l => /Nov/.test(l)));
  check('…an MLB row and a soccer keeper\'s row with started 0 say nothing of the kind', !/\(bench\)/.test(mlb) && !/\(bench\)/.test(soc) && /Nov 1 vs/.test(mlb) && /Nov 1 vs/.test(soc), [mlb.split('\n').find(l => /Nov 1/.test(l)), soc.split('\n').find(l => /Nov 1/.test(l))]);
}

// ===================================================================== collect(): soccer's and football's summary of the version now kept (1.84.45: 2), an older one read once more
const realNow = Date.now;
let skew = 0;
Date.now = () => realNow() + skew;
(async () => {
  for (const sport of ['soccer', 'nfl']) {
    const store = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test' } }, asked = [], methods = new Set();
    const old = { a: A, h: 901, P: 2, S: {}, pl: {}, ended: true, sc: [], tg: {}, x: { a: {}, h: {} } };
    const feedOf = id => ({ game: { id, awayTeamId: A, homeTeamId: 901, status: 'final', isClosed: true }, plays: [{ id: 1, sequence: 1, teamId: A, type: sport === 'soccer' ? 'Goal' : 'Rush', period: 1, timeRemainingMinutes: 10, timeRemainingSeconds: 0, points: sport === 'soccer' ? 1 : 6, awayTeamScore: sport === 'soccer' ? 1 : 6, homeTeamScore: 0, label: 'score' }] });
    const fetch = async (url, init = {}) => {
      skew += 250;
      methods.add(String(init.method || 'GET').toUpperCase());
      const u = new URL(url), p = u.pathname; asked.push(p + u.search);
      let body = {};
      if (p === `/games/1/sport/${sport}/light`) body = { game: { id: 1, sport, season: 2026, status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamId: A, homeTeamId: H } };
      else if (p === `/teams/${A}/sport/${sport}/recentgames`) body = { games: [101, 102].map((id, k) => ({ id, sport, status: 'final', isClosed: true, dateTime: new Date(Date.now() - (k + 1) * 864e5).toISOString(), awayTeamId: A, homeTeamId: 901, awayTeamScore: 1, homeTeamScore: 0 })) };
      else if (/^\/games\/\d+\/sport\/[a-z]+\/feed$/.test(p) && u.searchParams.get('view') === 'all') body = feedOf(+p.split('/')[2]);
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) };
    };
    const R = load(['collect', 'wrappedFetch'], store, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    store[`pbp2:${sport}:101`] = JSON.stringify(sport === 'soccer' ? { ...old, stv: 1, pv: 2, st: { a: {}, h: {} } } : { ...old, pv: 2 }); // saved with the version now (1.84.45: 2; before, soccer's stv and football's pv 1)
    store[`pbp2:${sport}:102`] = JSON.stringify(old);                                        // saved before 1.25
    store.flowidx = JSON.stringify([`pbp2:${sport}:101`, `pbp2:${sport}:102`]);
    const feeds = () => asked.filter(x => /\/feed\?/.test(x) && /view=all/.test(x)).map(x => +x.split('/')[2]).sort();
    const d1 = await R.collect(1, sport, () => {});
    const n1 = feeds(); asked.length = 0;
    await R.collect(1, sport, () => {});
    const n2 = feeds();
    if (sport === 'soccer') {
      const saved = JSON.parse(store[`pbp2:${sport}:102`]);
      check('soccer: a summary saved with pv 2 is not read again; the one from before 1.25 is, once, and saved with pv 2', n1.join() === '102' && !n2.length && saved.pv === 2 && saved.stv === 1 && !!d1?.extra?.pbp?.[101], { n1, n2, pv: saved.pv });
    } else {
      const saved = JSON.parse(store[`pbp2:${sport}:102`]);
      check('nfl: a summary saved with pv 2 is not read again; the one from before 1.26 is, once, and saved with pv 2', n1.join() === '102' && !n2.length && saved.pv === 2 && !!d1?.extra?.pbp?.[101], { n1, n2, pv: saved.pv });
    }
    check(`${sport}: GET only`, methods.size === 1 && methods.has('GET'), [...methods]);
  }
  Date.now = realNow;
  const crashed = Object.values(S.diag.items || {}).filter(it => /reading section crashed/i.test(it.kind)).map(it => it.detail);
  check('no reading section crashed in this file', !crashed.length, crashed);
  done();
})();
