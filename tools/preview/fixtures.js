// tools/preview/fixtures.js — MADE-UP games in the shapes Real's API answers in, for the panel preview (build.js).
//
// Nothing here was captured from Real: every team, player, score and number is invented (the teams are fictional, the players' names are
// made up), so no answer of Real's, no personal data and nothing of Kalshi's is kept in the repository (CLAUDE.md: "captured Real answers
// are never kept in the repo"). The shapes follow REAL-DATA.md and the browser tests' own mocks (tests/goal.js, tests/v162.js…):
//   /games/{id}/sport/{s}/light   { game }
//   /games/{id}/sport/{s}/stats   { gameBoxScore: { periods, teamBoxScores }, playerBoxScores, stats: { differential | momentum }, metadata }
//   /games/{id}/sport/{s}/players { players: [{ id, teamId, firstName, lastName, position, primaryRanking, details: [{ text }] }] }
//   /games/{id}/sport/{s}/posts   { posts } and /polls/{id} { poll } — one "pick the winner" poll a game
//   /teams/{id}/sport/{s}/recentgames, …/schedule — a few past finals, so the briefing and the free look have a season to read
//   /home/{s}/day/next            { content: { games } } — the day's list the games list (🎯) picks from
//
// A game is in one of three phases — 'pre', 'live' or 'final' — set by build.js; its start (T0) never moves: build.js moves the page's
// clock instead, as tools/watch/page.js does, so a reading made before the start is the same reading in play and at the final.
'use strict';

/* a small seeded random number generator: the same numbers every build */
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

const SPORTS = {
  nba: { parts: 4, len: 12, pname: i => ['1st', '2nd', '3rd', '4th'][i], pace: 228, live: { period: 3, min: 5, sec: 12, a: 81, h: 77 }, fin: { a: 112, h: 118 } },
  soccer: { parts: 2, len: 45, pname: i => ['1st', '2nd'][i], pace: 2.7, live: { period: 2, min: 67, sec: 0, a: 1, h: 1 }, fin: { a: 1, h: 2 } },
  nhl: { parts: 3, len: 20, pname: i => ['1st', '2nd', '3rd'][i], pace: 6.2, live: { period: 2, min: 8, sec: 40, a: 2, h: 1 }, fin: { a: 3, h: 2 } },
  nfl: { parts: 4, len: 15, pname: i => ['1st', '2nd', '3rd', '4th'][i], pace: 45, live: { period: 3, min: 6, sec: 30, a: 17, h: 13 }, fin: { a: 24, h: 20 } },
  // (1.70.12 (p)) men's college basketball — two 20-minute halves — for the Periods box's views; its box and game as the NBA's (hoops)
  wnba: { parts: 4, len: 10, pname: i => ['1st', '2nd', '3rd', '4th'][i], pace: 165, live: { period: 3, min: 5, sec: 12, a: 58, h: 55 }, fin: { a: 80, h: 84 } }, // (1.75.0: for a player's Stats page)
  ncaam: { parts: 2, len: 20, pname: i => ['1st', '2nd'][i], pace: 145, live: { period: 1, min: 12, sec: 0, a: 20, h: 17 }, fin: { a: 70, h: 76 } },
};
const HOOP = sp => sp === 'nba' || sp === 'ncaam' || sp === 'wnba'; // (1.70.12 (p): men's college drawn as the NBA's box; 1.75.0: and the WNBA)

/* fictional teams, keys and players (invented names) */
const TEAMS = {
  nba: [{ id: 9101, key: 'RIV', name: 'Comets', city: 'Riverton' }, { id: 9102, key: 'LKP', name: 'Owls', city: 'Lakeport' },
    { id: 9103, key: 'MDW', name: 'Falcons', city: 'Meadowview' }, { id: 9104, key: 'SNC', name: 'Rays', city: 'Sun City' },
    { id: 9105, key: 'GRV', name: 'Bison', city: 'Granite Valley' }, { id: 9106, key: 'PTH', name: 'Herons', city: 'Port Hale' }],
  soccer: [{ id: 9201, key: 'NBR', name: 'Northbridge FC', city: 'Northbridge' }, { id: 9202, key: 'CSU', name: 'Castleford United', city: 'Castleford' }],
  nhl: [{ id: 9301, key: 'FRB', name: 'Wolves', city: 'Frostburg' }, { id: 9302, key: 'GLC', name: 'Glaciers', city: 'Glacier City' }],
  nfl: [{ id: 9401, key: 'BAY', name: 'Mariners', city: 'Bayview' }, { id: 9402, key: 'RRK', name: 'Rams', city: 'Redrock' }],
  wnba: [{ id: 9801, key: 'SVB', name: 'Sirens', city: 'Silver Bay' }, { id: 9802, key: 'CDF', name: 'Comets', city: 'Cedar Falls' }], // (1.75.0)
  ncaam: [{ id: 9501, key: 'HLT', name: 'Hilltoppers', city: 'Hollin State' }, { id: 9502, key: 'MRV', name: 'Mavericks', city: 'Marrow Valley' }],
};
/* more fictional NBA sides, for the games list's own views (a 13-game list, its retries): never the opponents of the six above (pastOf reads
 * TEAMS only — the other views are as they were), found by /teams/{id} as any side is */
const MORE = {
  nba: [['ASH', 'Lynx', 'Ashford'], ['BEL', 'Pioneers', 'Bellmont'], ['CDP', 'Tides', 'Cedar Point'], ['DUN', 'Foxes', 'Dunmore'], ['EWK', 'Kestrels', 'Eastwick'], ['FHV', 'Stags', 'Fairhaven'],
    ['GLR', 'Otters', 'Glenrock'], ['HBV', 'Ravens', 'Harborview'], ['IRW', 'Cyclones', 'Ironwood'], ['JNB', 'Mustangs', 'Juniper Bay'], ['KGF', 'Wardens', 'Kingsfield'], ['LWM', 'Sparrows', 'Lowmoor'],
    ['MBK', 'Harriers', 'Millbrook'], ['NGT', 'Badgers', 'Northgate'], ['OKR', 'Tritons', 'Oakridge'], ['PCR', 'Embers', 'Pinecrest'], ['QYH', 'Voyagers', 'Quarry Hill'], ['RDF', 'Monarchs', 'Redfield'],
    ['STB', 'Breakers', 'Stonebridge'], ['THB', 'Pilots', 'Thornbury'], ['UPF', 'Sentinels', 'Upton Falls'], ['VLM', 'Coyotes', 'Valemont'], ['WBK', 'Ospreys', 'Westbrook'], ['YRW', 'Gales', 'Yarrow'],
    ['ZPB', 'Mariners', 'Zephyr Bay'], ['AMB', 'Larks', 'Amberly'], ['BCW', 'Bobcats', 'Birchwood'], ['CLW', 'Herons', 'Clearwater'], ['DFW', 'Drifters', 'Driftwood'], ['ELH', 'Elks', 'Elmhurst'],
    ['FXH', 'Hounds', 'Foxhollow'], ['GRS', 'Granites', 'Greystone'], ['HLW', 'Owls', 'Hollowell'], ['IVP', 'Ivies', 'Ivyport']].map(([key, name, city], i) => ({ id: 9111 + i, key, name, city })),
};
const FIRST = ['Marcus', 'Theo', 'Jalen', 'Owen', 'Dario', 'Elias', 'Kofi', 'Ruben', 'Silas', 'Nico', 'Andre', 'Felix', 'Mateo', 'Isaac', 'Tobias', 'Caleb', 'Hugo', 'Victor', 'Leon', 'Jonas', 'Emil', 'Rafael', 'Simon', 'Adrian'];
const FIRST_W = ['Amara', 'Tessa', 'Noelle', 'Brynn', 'Imani', 'Skye', 'Marisol', 'Greta', 'Paige', 'Odette', 'Carys', 'Zuri', 'Lena', 'Maren', 'Thea', 'Willa'];
const LAST = ['Okafor', 'Lindqvist', 'Brandt', 'Mercer', 'Ashby', 'Calloway', 'Duarte', 'Fenwick', 'Galloway', 'Hartley', 'Ingram', 'Jansen', 'Kessler', 'Lowell', 'Marsh', 'Navarro', 'Oakes', 'Prescott', 'Quinlan', 'Rowe', 'Sterling', 'Tolliver', 'Vance', 'Whitlock', 'Yates', 'Ziegler', 'Abbott', 'Bancroft', 'Corrigan', 'Delaney'];

/* a side's players by sport: [position, a season line's numbers] */
const ROSTER = {
  nba: [['G', 26.4, 4.1, 7.2], ['F', 21.8, 8.3, 3.0], ['C', 15.2, 11.4, 2.1], ['G', 12.9, 3.2, 4.4], ['F', 10.1, 5.6, 1.8], ['G', 8.4, 2.0, 2.9], ['F', 6.2, 4.1, 1.0], ['C', 4.8, 3.9, 0.6]],
  soccer: [['G', 0, 0, 0], ['D', 1, 0, 0], ['D', 0, 1, 0], ['D', 0, 0, 0], ['D', 2, 1, 0], ['M', 3, 4, 0], ['M', 5, 2, 0], ['M', 2, 6, 0], ['F', 11, 3, 0], ['F', 8, 5, 0], ['F', 6, 2, 0], ['M', 1, 1, 0], ['F', 2, 0, 0]],
  nhl: [['C', 21, 30, 0], ['LW', 17, 22, 0], ['RW', 14, 19, 0], ['D', 5, 24, 0], ['D', 3, 15, 0], ['C', 9, 14, 0], ['LW', 7, 10, 0], ['RW', 6, 9, 0], ['D', 2, 11, 0], ['D', 1, 8, 0], ['G', 0, 0, 0]],
  nfl: [['QB', 0, 0, 0], ['RB', 0, 0, 0], ['WR', 0, 0, 0], ['WR', 0, 0, 0], ['TE', 0, 0, 0], ['K', 0, 0, 0]],
  wnba: [['G', 19.2, 3.8, 6.4], ['F', 17.6, 8.1, 2.4], ['C', 12.3, 9.2, 1.6], ['G', 10.8, 2.9, 3.9], ['F', 8.0, 4.4, 1.5], ['G', 6.1, 1.8, 2.2], ['F', 4.4, 3.0, 0.8], ['C', 3.6, 3.1, 0.4]],
  ncaam: [['G', 16.4, 3.1, 4.2], ['F', 13.8, 6.3, 2.0], ['C', 10.2, 7.4, 1.1], ['G', 9.9, 2.2, 3.4], ['F', 7.1, 4.6, 1.2], ['G', 5.4, 1.5, 1.9], ['F', 4.2, 3.1, 0.6], ['C', 3.8, 2.9, 0.4]],
};

function makePlayers(sport, team, side, rand) {
  return ROSTER[sport].map(([pos, a, b, c], i) => {
    const id = team.id * 100 + i + 1, F = sport === 'wnba' ? FIRST_W : FIRST, fn = F[(team.id + i * 7) % F.length], ln = LAST[(team.id * 3 + i * 5) % LAST.length];
    const det = HOOP(sport) ? `${a.toFixed(1)} pts · ${b.toFixed(1)} reb · ${c.toFixed(1)} ast`
      : sport === 'nhl' ? (pos === 'G' ? 'Expected goalie · .912 SV%' : `${a} goals · ${a + b} pts`)
        : sport === 'soccer' ? (pos === 'G' ? '9 clean sheets' : `${a} goals · ${b} assists`)
          : pos === 'QB' ? `${pos} · 3105 pyds, 22 ptds, 7 int` : pos === 'RB' ? `${pos} · 1012 yds, 9 tds, 31 rec` : pos === 'K' ? `${pos} · 24 fg` : `${pos} · ${845 - i * 120} yds, ${6 - i} tds, ${61 - i * 9} rec`;
    return { id, teamId: team.id, firstName: fn, lastName: ln, position: pos, team: { id: team.id, key: team.key, name: team.name }, primaryRanking: (side === 'a' ? 10 : 11) + i * 20,
      details: [{ text: det }], seasonAverages: { minutes: HOOP(sport) ? Math.max(12, 36 - i * 3) : sport === 'soccer' ? (i < 11 ? 85 : 20) : 18 }, injuryStatus: null, _line: [a, b, c], _rand: rand() };
  });
}

const DEFS = ['LB', 'CB', 'P'];
/** (1.88.0) college football: the NFL's shapes under another name, in no list of these sports (a test that goes through them all goes through the ones it did) */
const GRID = sp => sp === 'nfl' || sp === 'ncaaf'; const hid = (o, v) => Object.defineProperty(o, 'ncaaf', { value: v, enumerable: false });
hid(SPORTS, SPORTS.nfl); hid(ROSTER, ROSTER.nfl); hid(TEAMS, [{ id: 9471, key: 'BYS', name: 'Mudlarks', city: 'Bay State' }, { id: 9472, key: 'RKT', name: 'Prospectors', city: 'Rock Tech' }]);
/** One made-up game. o: { sport, id, away, home (team objects), T0 (its start, ms), seed } */
function makeGame(o) {
  const S = SPORTS[o.sport], rand = rng(o.seed || o.id);
  const fx = { sport: o.sport, id: o.id, a: o.away, h: o.home, T0: o.T0, S, phase: 'pre', seed: o.seed || o.id, deep: !!o.deep, ...(o.mls ? { mls: 1 } : {}), ...(o.clash ? { clash: 1 } : {}), ...(o.short ? { short: +o.short } : {}), ...(o.old ? { old: 1 } : {}), ...(o.whole ? { whole: 1 } : {}), ...(o.solos ? { solos: 1 } : {}) /* (1.88.0: the three who play alone as they were played out, solo.js) */ /* (its whole feeds as full as Real's: deepWhole) */, ...(o.kicks ? { kicks: 1 } : {}) /* (1.86.2: football's feeds with their kicks: deepKicks) */, ...(o.defs || (o.pieces && GRID(o.sport)) ? { defs: 1 } : {}) /* (1.87.1: football's defenders and punters, their plays, and every longest as the plays have it: deepDefs) */, ...(o.more ? { more: 1 } : {}) /* (1.87.1: what Real's plays carry beside the counts: deepMore; basketball's with `whole`) */, ...(o.pieces ? { pieces: 1 } : {}) /* (1.88.0: basketball's past games played out whole, so that Real's box and another feed's plays are of one game: deepPieces, espn.js; football's too, deepGrid) */, ...(o.iceball ? { iceball: 1 } : {}) /* (1.88.0: hockey's and baseball's seasons played out whole, iceball.js; on the first deep game of a page) */, ...(o.unmet ? { unmet: 1 } : {}) /* (feedback batch, Dec 27 2026: tonight's two sides never met) */, ...(o.tg ? { tg: o.tg } : {}) }; // (deep, 1.71.0: its sides' whole season — the stat explorer's preview)
  fx.players = [...makePlayers(o.sport, o.away, 'a', rand), ...makePlayers(o.sport, o.home, 'h', rand)];
  if (fx.defs) for (const [t, side] of [[o.away, 'a'], [o.home, 'h']]) DEFS.forEach((pos, i) => { const k = 90 + i; fx.players.push({ id: t.id * 100 + k, teamId: t.id, firstName: FIRST[(t.id + k * 7) % FIRST.length], lastName: LAST[(t.id * 3 + k * 5) % LAST.length], position: pos, team: { id: t.id, key: t.key, name: t.name }, primaryRanking: (side === 'a' ? 10 : 11) + k * 20, details: [{ text: pos }], seasonAverages: { minutes: 18 }, injuryStatus: null, _line: [0, 0, 0], _rand: 0.5 }); });
  fx.label = `${o.away.key} @ ${o.home.key}`;
  fx.live = o.live || S.live; fx.fin = o.fin || S.fin;
  return fx;
}

const clean = p => { const { _line, _rand, _pf, _cold, ...rest } = p; return rest; }; // (_pf, 1.73.0: a build's own fouls for a player tonight — the explorer's fouled-out view)

/** The share of regulation played in a phase. */
function playedShare(fx) {
  const S = fx.S;
  if (fx.phase === 'pre') return 0; if (fx.phase === 'final') return 1;
  const L = fx.live;
  if (fx.sport === 'soccer') return Math.min(1, L.min / 90);
  return ((L.period - 1) * S.len + (S.len - L.min - L.sec / 60)) / (S.parts * S.len);
}

/** Real's game object as /light and the feed carry it. */
function gameOf(fx) {
  const S = fx.S, g = { id: fx.id, sport: fx.sport, season: 2026, awayTeamId: fx.a.id, homeTeamId: fx.h.id, awayTeam: { id: fx.a.id, key: fx.a.key, name: fx.a.name }, homeTeam: { id: fx.h.id, key: fx.h.key, name: fx.h.name },
    dateTime: new Date(fx.T0).toISOString(), day: new Date(fx.T0).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }), overUnder: fx.sport === 'nba' ? 227.5 : fx.sport === 'nfl' ? 44.5 : undefined, pointSpread: fx.sport === 'nba' ? '-3.5' : undefined,
    conference: fx.sport === 'soccer' ? 'Preview League' : null, ...(fx.tg ? fx.tg.g : {}) }; // (1.84.55: tg — a game at a time of the season: g, Real's fields that say so (its kind of season, the week, both records); last, how many games last season holds; back, how many days further back it ended)
  if (fx.phase === 'pre') return { ...g, status: 'scheduled', isClosed: false, gameEndDateTime: null, period: null, periodName: '', timeRemainingMinutes: null, timeRemainingSeconds: 0, awayTeamScore: HOOP(fx.sport) ? 0 : null, homeTeamScore: HOOP(fx.sport) ? 0 : null };
  if (fx.phase === 'final') return { ...g, status: 'final', isClosed: true, gameEndDateTime: new Date(fx.T0 + (fx.sport === 'nfl' ? 200 : 140) * 60000).toISOString(), period: S.parts, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: fx.fin.a, homeTeamScore: fx.fin.h };
  const L = fx.live;
  const live = { ...g, status: 'inprogress', isClosed: false, gameEndDateTime: null, period: L.period, periodName: fx.sport === 'soccer' ? (L.period === 1 ? 'H1' : 'H2') : S.pname(L.period - 1), timeRemainingMinutes: L.min, timeRemainingSeconds: L.sec, awayTeamScore: L.a, homeTeamScore: L.h };
  if (HOOP(fx.sport)) Object.assign(live, { possessionTeamId: fx.h.id, awayInBonus: false, homeInBonus: true, largestLead: 9, leadChanges: 7, awayTimeoutsRemaining: 4, homeTimeoutsRemaining: 3, display: { isClutchTime: false } });
  if (fx.sport === 'nfl') Object.assign(live, { additionalInfo: { possessionTeamId: fx.h.id, down: 2, distanceToGo: 6, yardsToEndzone: 38, yardLine: 38 } });
  return live;
}

/** The score by part, as far as the phase goes: [[a, h] …] (null for a part not played). */
function partsOf(fx) {
  const S = fx.S, n = S.parts, out = [];
  const tot = fx.phase === 'final' ? fx.fin : fx.phase === 'live' ? fx.live : { a: 0, h: 0 }, cur = fx.phase === 'final' ? n : fx.phase === 'live' ? fx.live.period : 0;
  let ra = tot.a, rh = tot.h;
  for (let i = 0; i < n; i++) {
    if (i >= cur) { out.push(null); continue; }
    const last = i === cur - 1, share = last ? 1 : 1 / (cur - i);
    const a = last ? ra : Math.round(ra * share * (0.85 + 0.3 * ((fx.seed * (i + 3)) % 7) / 7)), h = last ? rh : Math.round(rh * share * (0.85 + 0.3 * ((fx.seed * (i + 5)) % 7) / 7));
    const A = Math.max(0, Math.min(ra, a)), H = Math.max(0, Math.min(rh, h)); out.push([A, H]); ra -= A; rh -= H;
  }
  return out;
}

/** A player's box line at a share f of the game (each player its own share of his side's score). */
function boxRow(fx, p, f, sideScore) {
  const sp = fx.sport, mine = fx.players.filter(x => x.teamId === p.teamId), i = mine.indexOf(p);
  const base = { playerId: p.id, teamId: p.teamId, position: p.position, ...(p._val != null ? { value: String(p._val) } : {}) /* (1.90.0: Real's rating of the game so far) */, player: { id: p.id, firstName: p.firstName, lastName: p.lastName, position: p.position } };
  if (HOOP(sp)) {
    const w = mine.map(x => x._line[0]), W = w.reduce((s, v) => s + v, 0), cold = p._cold ?? 1 /* (a build's own bad night for a player: far off the projection) */, pts = Math.round(cold * sideScore * w[i] / W), share = j => Math.max(10, 36 - j * 3);
    // (his minutes to the second, five a side at every moment as Real's are: a side's minutes that don't add up to the clock are set aside by the
    //  script — plHoops —, and every prop card then goes by the game clock, never "in ~17m")
    const played = (share(i) / mine.reduce((t, _, j) => t + share(j), 0)) * 5 * fx.S.parts * fx.S.len * f, mins = Math.floor(played), secs = Math.min(59, Math.round((played - mins) * 60));
    const fga = Math.max(pts ? 1 : 0, Math.round(pts / 1.15)), fgm = Math.round(pts / 2.4), t3 = Math.round(pts / 9);
    return { ...base, minutes: mins, seconds: secs, starter: i < 5, onCourtAt: i < 5 ? '2026-12-19T00:00:00Z' : null, statValues: [{ label: 'min', value: Math.round(played) }, { label: 'pts', value: pts }, { label: 'reb', value: Math.round(cold * p._line[1] * f) }, { label: 'ast', value: Math.round(cold * p._line[2] * f) },
      { label: 'fg', value: `${fgm}/${fga}` }, { label: '3fg', value: `${t3}/${t3 * 2 + 1}` }, { label: 'fts', value: `${Math.max(0, pts - fgm * 2 - t3)}/${Math.max(0, pts - fgm * 2 - t3) + 1}` }, { label: 'stl', value: Math.round(f * 1.2) }, { label: 'blk', value: Math.round(f * (i === 2 ? 2 : 0.4)) }, { label: 'to', value: Math.round(f * 2) }, { label: 'pf', value: p._pf ?? Math.round(f * (i === 2 ? 4 : 2)) }] };
  }
  if (sp === 'soccer') {
    const mins = Math.round(90 * f * (i < 11 ? 1 : 0.2)), goal = p.position === 'F' && i === 8 ? Math.min(1, sideScore) : 0;
    return { ...base, minutes: mins, statValues: [{ label: 'min', value: mins }, { label: 'goal', value: goal }, { label: 'sot', value: p.position === 'F' ? Math.round(2 * f) : 0 }, { label: 'chance', value: p.position === 'G' ? 0 : Math.round((p.position === 'F' ? 3 : 1) * f) }, { label: 'cc', value: Math.round(f) }, { label: 'yellow', value: i === 6 && f > 0.5 ? 1 : 0 }] };
  }
  if (sp === 'nhl') {
    if (p.position === 'G') return { ...base, minutes: Math.round(60 * f), statValues: [{ label: 'sv/s', value: `${Math.round(26 * f)}/${Math.round(28 * f)}` }, { label: 'toi', value: `${Math.round(60 * f)}:00` }] };
    return { ...base, minutes: Math.round(18 * f), statValues: [{ label: 'g', value: i < 2 ? Math.min(1, Math.max(0, sideScore - i)) : 0 }, { label: 'a', value: i < 3 && sideScore > 0 ? 1 : 0 }, { label: 'sog', value: Math.round((4 - i * 0.3) * f) }, { label: 'toi', value: `${Math.round(19 * f)}:00` }, { label: 'fo', value: p.position === 'C' ? `${Math.round(9 * f)}/${Math.round(17 * f)}` : '0/0' }] };
  }
  // football
  const P = p.position;
  if (P === 'QB') return { ...base, statValues: [{ label: 'c/att', value: `${Math.round(22 * f)}/${Math.round(33 * f)}` }, { label: 'pyds', value: Math.round(255 * f) }, { label: 'ptd', value: Math.round(1.8 * f) }, { label: 'int', value: 0 }, { label: 'rutd', value: 0 }] };
  if (P === 'RB') return { ...base, statValues: [{ label: 'car', value: Math.round(17 * f) }, { label: 'ruyds', value: Math.round(76 * f) }, { label: 'td', value: Math.round(0.7 * f) }] };
  if (P === 'K') return { ...base, statValues: [{ label: 'fg', value: `${Math.round(1.6 * f)}/${Math.round(2 * f)}` }, { label: 'xp', value: `${Math.round(2 * f)}/${Math.round(2 * f)}` }] };
  return { ...base, statValues: [{ label: 'rec', value: Math.round(5 * f) }, { label: 'reyds', value: Math.round(58 * f) }, { label: 'td', value: i === 2 ? Math.round(0.8 * f) : 0 }] };
}

/** Real's /stats answer in the phase ({} before the start). */
function statsOf(fx) {
  if (fx.phase === 'pre') return {};
  const f = playedShare(fx), sc = fx.phase === 'final' ? fx.fin : fx.live, parts = partsOf(fx), sp = fx.sport, S = fx.S;
  const periods = parts.map((p, i) => ({ label: sp === 'soccer' ? `H${i + 1}` : S.pname(i), sequence: i + 1, awayTeamScore: p ? p[0] : null, homeTeamScore: p ? p[1] : null }));
  const team = (t, score) => {
    const sv = HOOP(sp) ? [['fg', `${Math.round(score / 2.4)}/${Math.round(score / 1.15)}`], ['3fg', `${Math.round(score / 9)}/${Math.round(score / 3.6)}`], ['fts', `${Math.round(score / 6)}/${Math.round(score / 5)}`], ['reb', Math.round(44 * f)], ['ast', Math.round(25 * f)], ['to', Math.round(13 * f)], ['stl', Math.round(7 * f)], ['blk', Math.round(5 * f)], ['pf', Math.round(19 * f)]]
      : sp === 'soccer' ? [['cor', Math.round(5 * f + (t === fx.h ? 1 : 0))], ['sot', Math.round(4 * f)], ['chance', Math.round(12 * f)], ['yellow', Math.round(2 * f)], ['red', 0], ['poss', t === fx.h ? 54 : 46]]
        : sp === 'nhl' ? [['sog', Math.round(30 * f)], ['hits', Math.round(22 * f)], ['blks', Math.round(14 * f)], ['pim', Math.round(8 * f)], ['ppo', Math.round(3 * f)], ['pp%', '33.3'], ['fo', `${Math.round(27 * f)}/${Math.round(55 * f)}`]]
          : [['yds', Math.round(350 * f)], ['to', 1], ['sack', Math.round(2 * f)], ['int', 0], ['td', 0], ['pen', Math.round(6 * f)]];
    return { teamId: t.id, statValues: sv.map(([label, value]) => ({ label, value })) };
  };
  const rows = fx.players.map(p => boxRow(fx, p, f, p.teamId === fx.a.id ? sc.a : sc.h));
  const out = { gameBoxScore: { periods, teamBoxScores: [team(fx.a, sc.a), team(fx.h, sc.h)] }, playerBoxScores: rows, stats: {}, metadata: {} };
  if (sp === 'nba' || sp === 'nfl') { // Real's minute-by-minute score (scrub frames): x the share of regulation played
    const n = Math.round(f * S.parts * S.len), fr = []; let a = 0, h = 0;
    for (let m = 0; m <= n; m++) { const t = n ? m / n : 0; a = Math.round(sc.a * t); h = Math.round(sc.h * t + (m % 4 === 1 ? 1 : 0) * (t < 1 ? 1 : 0)); fr.push({ x: (m / (S.parts * S.len)).toFixed(3), awayScore: Math.min(a, sc.a), homeScore: Math.min(h, sc.h) }); }
    out.stats.differential = { scrubFrames: fr, ...(fx.axis ? { momentumAxis: Array.from({ length: S.parts }, (_, q) => ({ period: String(q + 1), label: S.pname(q), timeMax: S.len, x: 100 * q / S.parts })) } : {}) }; // (axis, 1.89.0: as Real sends it, so the frames say when)
    if (sp === 'nba' && fx.phase === 'live') out.stats.activeRun = { away: 8, home: 2, timeElapsed: 142 };
  }
  if (sp === 'nhl') out.stats.momentum = { momentum: Array.from({ length: Math.round(f * 60) }, (_, m) => ({ x: m / 60, y: Math.sin(m / 6) * 0.5 })) };
  if (sp === 'soccer') out.metadata.scorers = { goals: { away: sc.a ? [{ name: `${fx.players[8].firstName.slice(0, 1)}. ${fx.players[8].lastName}`, minutes: ['23\''] }] : [], home: sc.h ? [{ name: 'H', minutes: fx.phase === 'final' ? ['51\'', '84\''] : ['51\''] }] : [] } };
  return out;
}

/** a poll: who wins (Real's own kind), with made-up votes */
const pollIdOf = fx => fx.id * 10 + 1;
function postsOf(fx) { return { posts: [{ id: fx.id * 10, header: 'Game poll', commentCount: 0, additionalInfo: { pollId: pollIdOf(fx) }, content: { nodes: [{ text: `Who wins ${fx.a.key} @ ${fx.h.key}?` }] } }] }; }
function pollOf(fx) {
  return { poll: { id: pollIdOf(fx), awayTeamId: fx.a.id, homeTeamId: fx.h.id, additionalInfo: { type: 'gamewinner' }, locksAt: new Date(fx.T0).toISOString(),
    options: [{ label: fx.a.key, count: 412, priority: 1, additionalInfo: { teamId: fx.a.id } }, { label: fx.h.key, count: 538, priority: 2, additionalInfo: { teamId: fx.h.id } }] } };
}

/* a side's past games: six finals in the weeks before (scores made up) — a deep game's (1.71.0, the stat explorer's preview) its whole
 * season so far, DEEP_N finals, two of them against tonight's other side (the same meeting in both sides' lists) */
function pastOf(fx, team, all) {
  if (fx.deep) return deepPast(fx, team);
  const out = [], rand = rng(team.id * 31 + fx.seed), opps = all.filter(t => t.id !== team.id && t.id !== (team.id === fx.a.id ? fx.h.id : fx.a.id));
  const S = fx.S;
  for (let k = 0; k < 6; k++) {
    const opp = opps[k % Math.max(1, opps.length)] || { id: team.id + 50, key: 'OPP', name: 'Opponents' }, home = k % 2 === 0;
    const base = fx.sport === 'ncaam' ? 72 : fx.sport === 'nba' ? 112 : fx.sport === 'nfl' ? 22 : fx.sport === 'nhl' ? 3 : 1.4, sd = HOOP(fx.sport) ? 11 : fx.sport === 'nfl' ? 8 : 1.4;
    const s1 = Math.max(0, Math.round(base + sd * (rand() - 0.5) * 2)), s2 = Math.max(0, Math.round(base + sd * (rand() - 0.5) * 2));
    const id = fx.id * 100 + team.id % 100 * 10 + k, dt = new Date(fx.T0 - (k + 1) * 2.5 * 864e5);
    out.push({ id, sport: fx.sport, season: 2026, status: 'final', isClosed: true, dateTime: dt.toISOString(), gameEndDateTime: new Date(+dt + 150 * 60000).toISOString(),
      awayTeamId: home ? opp.id : team.id, homeTeamId: home ? team.id : opp.id, awayTeam: home ? opp : team, homeTeam: home ? team : opp,
      awayTeamScore: home ? s2 : s1, homeTeamScore: home ? s1 : s2, period: S.parts, periodName: 'Final' });
  }
  return out;
}
function pastStats(fx, g) {
  const S = fx.S, n = S.parts;
  const split = v => { const out = []; let r = v; for (let i = 0; i < n; i++) { const x = i === n - 1 ? r : Math.round(v / n); out.push(x); r -= x; } return out; };
  const A = split(g.awayTeamScore), H = split(g.homeTeamScore);
  return { gameBoxScore: { periods: A.map((a, i) => ({ label: fx.sport === 'soccer' ? `H${i + 1}` : S.pname(i), sequence: i + 1, awayTeamScore: a, homeTeamScore: H[i] })), teamBoxScores: [] }, playerBoxScores: [] };
}
function scheduleOf(fx, team, all) {
  const items = pastOf(fx, team, all).map(g => { const home = g.homeTeamId === team.id, mine = home ? g.homeTeamScore : g.awayTeamScore, theirs = home ? g.awayTeamScore : g.homeTeamScore;
    return { type: 'game', gameId: g.id, status: 'final', outcome: mine > theirs ? 'W' : mine < theirs ? 'L' : 'T', scoreLabel: `${mine}-${theirs}`, opponent: { id: home ? g.awayTeamId : g.homeTeamId }, venueLabel: home ? 'vs' : '@', dateLabel: new Date(g.dateTime).toDateString().slice(4, 10) }; });
  return { schedule: { sections: [{ title: 'Regular Season', items }] } };
}


/* ---------- (1.71.0) a deep game — the stat explorer's preview ----------
 * The explorer (🔍) reads a side's whole season and each game of it: a player's card and game log, a team's schedule, season feed and team
 * box game by game, each past game's box (period rows, both team boxes, its players' lines) and, for basketball, its play feed with each
 * player's points by quarter. Only a game made with deep: true answers these — every other scenario reads exactly what it read before. All
 * made up, consistent with itself: a side's players' points add up to its score, a player's quarters to his line, the team box to its
 * players' lines; the same meeting of tonight's two sides is the same game in both sides' lists.
 * (1.73.0) The NHL's, football's and soccer's play feeds too (deepFeedOf: every goal, shot, hit, faceoff, catch and carry of the box, in the period
 * the box's own rows and score frames have it), a player's own plays over his seasons (deepOwn — Real's `/players/{id}/sport/{s}/plays/recent`,
 * with what Real leaves out of it: a run for a loss, most faceoffs, others' plays), and last season's playoffs — the newest four games, one series, inside a series'
 * item of the schedule as Real has them. */
const DEEP_N = 22, DEEP_LAST = 14, DEEP_POST = 4, DEEP_MEET = { 4: 0, 13: 1 };
/** (1.84.35) short: a season that has only begun, so many games a side (football's stays its 14), and tonight's two sides met three times last season too; sat (a player's id): out of the oldest of those, as Real lists a man who was — a row of his with no minutes, "played" beside "did not play" */
/** (1.84.46) last is how many seasons back: 0 this one, 1 last, 2 the one before that — a season of its own (before, Real's stand-in gave this season's games again for 2024). old: a player's card lists that season too and tonight's two sides met in it; rise (a player's id): in that season he had a third of the ball he has now; riseY 2025: last season too */
const DEEP_MEET_L = { 5: 2, 8: 3, 11: 4 }, DEEP_MEET_O = { 5: 5, 9: 6 }, deepMeet = (fx, last) => (fx.unmet ? {} : +last === 2 ? (fx.old ? DEEP_MEET_O : {}) : last ? (fx.short ? DEEP_MEET_L : {}) : DEEP_MEET), deepAge = season => (+season === 2025 ? 1 : +season === 2024 ? 2 : 0);
const DEEP_TEAMS = {
  nhl: [['ICV', 'Icebreakers', 'Ice Valley'], ['NRP', 'Narwhals', 'North Point'], ['SLT', 'Stallions', 'Saltmarsh'], ['TMB', 'Timberwolves', 'Timberline'], ['CPR', 'Coppers', 'Copper Ridge'],
    ['WHB', 'Whalers', 'Whitby'], ['BRN', 'Barons', 'Brennan'], ['KST', 'Kestrels', 'Kingston Bay']].map(([key, name, city], i) => ({ id: 9311 + i, key, name, city })),
  soccer: [['ALW', 'Allerwick Town', 'Allerwick'], ['BRF', 'Brayford Rovers', 'Brayford'], ['CHM', 'Chalmers Athletic', 'Chalmers'], ['DNV', 'Danvers City', 'Danvers'], ['EBR', 'Elbridge Albion', 'Elbridge'],
    ['FLM', 'Fallowmere FC', 'Fallowmere'], ['GWT', 'Greywater United', 'Greywater'], ['HMS', 'Holmsby Wanderers', 'Holmsby']].map(([key, name, city], i) => ({ id: 9211 + i, key, name, city })),
  // (1.71.3) football's, for the explorer's receiver and kicker
  nfl: [['CDH', 'Lancers', 'Cedar Hill'], ['DMT', 'Quarrymen', 'Delmont'], ['ESK', 'Chargers', 'Eskridge'], ['FLB', 'Gulls', 'Flatbush Bay'], ['GDN', 'Knights', 'Gladstone'],
    ['HVL', 'Miners', 'Hartsville'], ['KNW', 'Bulls', 'Kenwick'], ['LRD', 'Outlaws', 'Laredo Pass']].map(([key, name, city], i) => ({ id: 9411 + i, key, name, city })),
  wnba: [['ARB', 'Arrows', 'Arbor'], ['BLM', 'Blaze', 'Belmar'], ['CRS', 'Crescents', 'Corsair'], ['DLT', 'Dunes', 'Delta Point'], ['ELM', 'Embers', 'Elmwood'], ['FNT', 'Flyers', 'Fenton']].map(([key, name, city], i) => ({ id: 9811 + i, key, name, city })), // (1.75.0)
  // (1.73.0) men's college basketball's: two halves, for a side's 1st half while it is on
  ncaam: [['ADN', 'Admirals', 'Adena State'], ['BRX', 'Badgers', 'Brixton'], ['CLV', 'Cardinals', 'Clover Tech'], ['DRF', 'Drifters', 'Dorfield'], ['EST', 'Eagles', 'Eastlake'],
    ['FRB', 'Foxes', 'Fairburn'], ['GRN', 'Griffins', 'Granger'], ['HDN', 'Hornets', 'Haldane']].map(([key, name, city], i) => ({ id: 9511 + i, key, name, city })),
};
hid(DEEP_TEAMS, DEEP_TEAMS.nfl.map(t => ({ ...t, id: t.id + 70 })));
const deepOpps = fx => (fx.mls ? MLS.slice(2) : fx.sport === 'nba' ? [...TEAMS.nba.filter(t => t.id !== fx.a.id && t.id !== fx.h.id), ...MORE.nba.slice(0, 6)] : DEEP_TEAMS[fx.sport] || []);
const T3 = t => ({ id: t.id, key: t.key, name: t.name, ...(t.conference ? { conference: t.conference } : {}) });
/** (1.75.0) an MLS side and those it meets: two conferences, a cup beside the league */
const MLS = [['HBC', 'Harbor City SC', 'Eastern'], ['PXR', 'Pine Ridge FC', 'Western'], ['TDW', 'Tidewater SC', 'Eastern'], ['MSV', 'Mesa Vista FC', 'Western'], ['LKN', 'Lake Norden SC', 'Eastern'], ['STP', 'Stonepass FC', 'Western'], ['BRC', 'Birch County SC', 'Eastern'], ['CLT', 'Calder Town FC', 'Western'], ['NVA', 'Nova Bay SC', 'Eastern']].map(([key, name, conference], i) => ({ id: 9250 + i, key, name, city: name, conference }));
const DEEP_SC = { nba: [113, 12], ncaam: [74, 9], wnba: [82, 9], nhl: [3.1, 1.7], soccer: [1.35, 1.15], nfl: [22, 9] }; hid(DEEP_SC, DEEP_SC.nfl);
/** n units spread over k parts (seeded): → counts by part. */
const spreadOver = (n, k, r, w) => { const out = new Array(k).fill(0); const W = w || out.map(() => 1), T = W.reduce((a, b) => a + b, 0); for (let i = 0; i < n; i++) { let x = r() * T, j = 0; while (j < k - 1 && x >= W[j]) { x -= W[j]; j++; } out[j]++; } return out; };
/** a side's past games, this season (DEEP_N) or last (DEEP_LAST): Real's game objects, newest first */
const deepN = (fx, last) => (GRID(fx.sport) ? (last ? (fx.tg && fx.tg.last) || 10 : 14) : last ? (fx.tg && fx.tg.last) || DEEP_LAST : fx.short || DEEP_N), deepGap = fx => (GRID(fx.sport) ? 7 : 2.6); // (1.71.3: football plays once a week)
const deepPost = (fx, k) => k < DEEP_POST && (fx.sport === 'nba' || fx.sport === 'nhl'); // (1.73.0: last season's newest four are the playoffs, one side)
/** (1.74.0) which of a deep NBA side's games this season went to overtime (never a meeting of tonight's two sides): three of 22, the score close, five minutes more, with Real's "OT" row, axis and word on the schedule */
const deepOT = (fx, k, last) => (fx.sport === 'nba' && !last && k % 8 === 5 && !(k in DEEP_MEET)) || (fx.sport === 'nhl' && !last && k % 8 === 3);
/** (1.74.0; the owner: "Lets also add shootout stats for teams") …and which of an NHL side's went to a shoot-out: four of 22 this season — one of them the older meeting of tonight's two sides —, two of last season's 14. Real's final gives its winner one goal; the
 *  shoot-out's own stand in an "SO" row of the box and in the feed's tries (deepTries) */
const deepSO = (fx, k, last) => fx.sport === 'nhl' && (last ? k === 6 || k === 11 : k % 8 === 1 || k === 13);
/** a side's goals in play: the final's, less the one a shoot-out gave its winner */
const deepGoals = (pg, home) => (home ? pg.homeTeamScore : pg.awayTeamScore) - +(!!pg.so && (pg.homeTeamScore > pg.awayTeamScore) === home);
/** (1.84.23) the day a moment falls on in New York: one formatter for all (a new one for each past game was half of what the explorer's tests took) */
const NY_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }), nyDay = t => NY_DAY.format(new Date(t));
/** (1.84.23) a side's past games made once a game and side, handed out as copies: an answer changed on its way changes nobody else's */
const DEEP_KEPT = new WeakMap();
function deepPast(fx, team, last = false) {
  let by = DEEP_KEPT.get(fx); if (!by) DEEP_KEPT.set(fx, (by = new Map())); const k = [team.id, +last, fx.old || 0, fx.T0, fx.seed, fx.a.id, fx.h.id, fx.mls ? 1 : 0, fx.short || 0, fx.unmet || 0, fx.a.key, fx.h.key, fx.a.name, fx.h.name].join('|');
  let L = by.get(k); if (!L) by.set(k, (L = deepPast0(fx, team, last))); return L.map(g => ({ ...g, awayTeam: { ...g.awayTeam }, homeTeam: { ...g.homeTeam } }));
}
function deepPast0(fx, team, last) {
  const other = team.id === fx.a.id ? fx.h : fx.a, opps = deepOpps(fx), [m, sd] = DEEP_SC[fx.sport] || [3, 1.5], S = fx.S, out = [];
  const sc = r => Math.max(0, Math.round(m + sd * (r() + r() + r() - 1.5) * 2));
  for (let k = 0; k < deepN(fx, last); k++) {
    const dt = new Date(fx.T0 - (k + 1) * deepGap(fx) * 864e5 - (k % 3) * 3600e3 - last * 300 * 864e5 - (last ? ((fx.tg && fx.tg.back) || 0) * 864e5 : 0));
    let id, home, us, them, opp; const ot = deepOT(fx, k, last), so = deepSO(fx, k, last);
    if (k in deepMeet(fx, last)) { // tonight's two sides met: one game, in both lists
      const j = deepMeet(fx, last)[k], r = rng(fx.id * 7 + j * 13 + 1); let hs = sc(r), as = sc(r); if (hs === as && fx.sport !== 'soccer') hs += 1; if (so) as = hs > 1 && j % 2 ? hs - 1 : hs + 1;
      const hm = j % 2 === 0 ? fx.a : fx.h; home = hm.id === team.id; us = home ? hs : as; them = home ? as : hs; opp = other; id = fx.id * 1000 + 900 + j;
    } else {
      const r = rng(team.id * 97 + k * 7 + fx.seed + last * 5000); opp = opps[((last && deepPost(fx, k) ? 0 : k * 3) + team.id) % opps.length]; home = (k + team.id) % 2 === 0; us = sc(r); them = sc(r);
      if (us === them && fx.sport !== 'soccer') us += r() < 0.5 ? 1 : -1, us = Math.max(0, us), them = us === them ? them + 1 : them;
      if (fx.sport === 'nhl' && (ot || so)) them = us > 1 && r() < 0.6 ? us - 1 : us + 1;
      else if (ot) them = Math.max(80, us + (r() < 0.5 ? -1 : 1) * (1 + Math.floor(r() * 7)));
      id = fx.id * 1000 + (team.id % 100) * 40 + (last ? 24 : 0) + k + (+last === 2 ? 5e8 : 0) + (last && fx.tg ? 400000 + (team.id % 100) * 60 : 0); // (1.73.0: 20 before — last season's first two games had the ids of this season's last two)
    }
    out.push({ id, sport: fx.sport, season: 2026 - last, status: 'final', isClosed: true, dateTime: dt.toISOString(), gameEndDateTime: new Date(+dt + 150 * 60000).toISOString(),
      day: nyDay(dt), awayTeamId: home ? opp.id : team.id, homeTeamId: home ? team.id : opp.id, awayTeam: T3(home ? opp : team), homeTeam: T3(home ? team : opp),
      awayTeamScore: home ? them : us, homeTeamScore: home ? us : them, period: S.parts + (so ? 2 : ot ? 1 : 0), periodName: so ? 'Final/SO' : ot ? 'Final/OT' : 'Final', ...(ot ? { ot: 1 } : {}), ...(so ? { so: 1 } : {}), ...(last && deepPost(fx, k) ? { post: 1 } : {}) });
  }
  return out;
}
/** a deep game's past game by id → { fx, pg } */
function deepFind(games, id) {
  for (const g of games) if (g.deep) for (const t of [g.a, g.h]) for (const last of [0, 1, 2]) { const pg = deepPast(g, t, last).find(x => +x.id === +id); if (pg) return { fx: g, pg }; }
  return null;
}
/** a basketball side's (or player's) shooting for its points: threes, free throws, the baskets and their tries (pts = 2 × fgm + t3 + ftm) */
function hoopShoot(pts, r) {
  let t3 = Math.min(Math.floor(pts / 3), Math.round(pts * (0.22 + 0.16 * r()) / 3)), ftm = Math.round(pts * (0.08 + 0.14 * r()));
  for (let i = 0; i < 20; i++) { const rem = pts - t3 - ftm; if (rem >= 2 * t3 && rem % 2 === 0 && ftm >= 0) break; if (rem < 2 * t3) { if (t3 > 0) t3--; else ftm--; } else ftm++; }
  const fgm = (pts - t3 - ftm) / 2;
  return { t3, ftm, fgm, fga: fgm + Math.round(fgm * (0.85 + 0.4 * r())) + (pts === 0 && r() < 0.6 ? 2 : 0), tpa: t3 + Math.round(t3 * 1.3 + r() * 2), fta: ftm + (ftm > 0 && r() < 0.45 ? 1 : 0) };
}
/** (1.71.3) a football side's scores for its points: touchdowns, extra points, field goals (6 × td + xp + 3 × fg = points where any do) */
function gridScores(us, r) {
  const L = []; for (let td = 0; td * 6 <= us; td++) for (let xp = Math.max(0, td - 1); xp <= td; xp++) { const rest = us - td * 6 - xp; if (rest >= 0 && rest % 3 === 0 && rest / 3 <= 6) L.push({ td, xp, fg: rest / 3 }); }
  if (!L.length) return { td: 0, xp: 0, fg: Math.floor(us / 3) };
  L.sort((a, b) => Math.abs(a.fg - 1.7) + (a.td - a.xp) * 0.8 - Math.abs(b.fg - 1.7) - (b.td - b.xp) * 0.8); return L[Math.floor(r() * Math.min(2, L.length))];
}
/** (1.77.0) what changed for a few of them, so the marks under a player's bars have something to say: the NBA side's sixth man in the first five of its newest 8 games (its fifth out of it), a skater put on the power play 8 games ago, a midfielder in the
 *  eleven of the newest 5 (a forward out of it), a tight end who missed three games, a batter moved up the order. None of their numbers is another for it. */
const ROLE_N = { nba: 8, nhl: 8, soccer: 5 }, roleNew = (fx, pg, team) => !!ROLE_N[fx.sport] && Date.parse(pg.dateTime) > fx.T0 - 200 * 864e5 && deepPast(fx, team, false).slice(0, ROLE_N[fx.sport]).some(g => g.id === pg.id);
/** each of a side's players' line in a past game → [{ p, sv: [[label, value]], min, started, dnp, x (basketball: his shooting, for the feed) }] */
const svN = (x, lab) => +(x.sv.find(v => v[0] === lab) || [])[1] || 0;
/** (1.73.0) tonight's other side, where a past game was the two of them: its goalie's saves are the other's shots */
const deepFoe = (fx, pg, team) => [fx.a, fx.h].find(t => t.id !== team.id && (pg.awayTeamId === t.id || pg.homeTeamId === t.id)) || null;
function deepLines(fx, pg, team, one = false) {
  const sp = fx.sport, mine = fx.players.filter(p => p.teamId === team.id), r = rng(+pg.id * 11 + team.id), home = pg.homeTeamId === team.id;
  const us = deepGoals(pg, home), them = deepGoals(pg, !home);
  const k = Math.floor((fx.T0 - Date.parse(pg.dateTime)) / (2.6 * 864e5)), out = [];
  if (GRID(sp) && fx.pieces) return deepGridLines(fx, pg, team, mine);
  if (HOOP(sp)) {
    const out1 = i => !!fx.sat && pg.id === fx.id * 1000 + 904 && String(mine[i].id) === String(fx.sat), dnp = i => (i === mine.length - 1 && k % 7 === 3) || out1(i), live = mine.filter((p, i) => !dnp(i)), w = live.map(p => p._line[0] * (0.55 + 0.9 * r()) * (fx.rise && String(p.id) === String(fx.rise) && pg.season <= (fx.riseY || 2024) ? 0.3 : 1)), pts = spreadOver(us, live.length, r, w);
    mine.forEach((p, i) => {
      if (dnp(i)) { out.push({ p, sv: [], min: 0, started: false, dnp: true, ...(out1(i) ? { sat: 1 } : {}) }); return; }
      const j = live.indexOf(p), P = pts[j], x = hoopShoot(P, r); if (fx.whole) x.tpa = Math.min(x.tpa, x.t3 + x.fga - x.fgm); /* (no more threes missed than shots) */ const min = Math.max(8, Math.round(36 - i * 3 + (r() - 0.5) * 8));
      const reb = Math.round(p._line[1] * (0.45 + 1.1 * r())), ast = Math.round(p._line[2] * (0.45 + 1.1 * r())), stl = r() < 0.4 ? 0 : r() < 0.8 ? 1 : 2, blk = p.position === 'C' ? Math.floor(r() * 3) : r() < 0.75 ? 0 : 1, to = Math.round(r() * (i < 4 ? 3.4 : 1.6));
      out.push({ p, x: { ...x, pts: P, ast }, min, started: roleNew(fx, pg, team) ? i < 4 || i === 5 : i < 5, dnp: false, sv: [['min', min], ['pts', P], ['reb', reb], ['ast', ast], ['fg', `${x.fgm}/${x.fga}`], ['3fg', `${x.t3}/${x.tpa}`], ['fts', `${x.ftm}/${x.fta}`], ['stl', stl], ['blk', blk], ['to', to], ['pf', Math.floor(r() * 4)], ['oreb', Math.round(reb * 0.22)], ['dreb', reb - Math.round(reb * 0.22)]] });
    });
    if (fx.pieces && !RAW) { const G = deepPieces(fx, pg); for (const x of out) { const m = !x.dnp && G.men[x.p.id]; if (!m) continue; const all = a => a.reduce((s, v) => s + v, 0); x.sec = all(m.sec); x.min = Math.round(x.sec / 60); const n = k => all(m.c[k] || []), P = { ast: n('ast'), fg: `${n('fgm')}/${n('fga')}`, '3fg': `${n('tpm')}/${n('tpa')}`, fts: `${n('ftm')}/${n('fta')}`, min: x.min }; x.sv = [...x.sv.map(v => (v[0] in P ? [v[0], P[v[0]]] : v)), ['+/-', String(all(m.pm))]]; } }
  } else if (sp === 'nhl') {
    const sk = mine.filter(p => p.position !== 'G'), gl = mine.filter(p => p.position === 'G'), gs = spreadOver(us, sk.length, r, sk.map(p => 0.4 + p._line[0])), as = sk.map(() => 0);
    const gl0 = []; // (1.73.0: each goal's scorer and who passed, for the feed — one man never twice on a goal)
    gs.forEach((g, i) => { for (let n = 0; n < g; n++) { const by = []; for (let a = 0; a < 2; a++) if (r() < 0.85) { let j = Math.floor(r() * sk.length); if (j === i) j = (j + 1) % sk.length; if (by.includes(j)) continue; by.push(j); as[j]++; } gl0.push({ p: sk[i], by: by.map(j => sk[j]) }); } });
    out.goals = gl0;
    sk.forEach((p, i) => { const sog = gs[i] + Math.round((p.position === 'D' ? 1.2 : 2.2) * (0.3 + 1.4 * r())), toi = p.position === 'D' ? 21 : i < 3 ? 18 : 14;
      out.push({ p, min: toi, started: true, dnp: false, sv: [['goal', gs[i]], ['ast', as[i]], ['pts', gs[i] + as[i]], ['sog', sog], ['hits', Math.round(r() * 4)], ['blks', Math.round(r() * (p.position === 'D' ? 4 : 1.5))], ['pim', r() < 0.2 ? 2 : 0],
        ['toi', `${toi + Math.floor(r() * 3)}:${String(Math.floor(r() * 60)).padStart(2, '0')}`], ['fo', p.position === 'C' ? (n => `${Math.round(n * (0.4 + 0.2 * r()))}/${n}`)(Math.round(12 + r() * 10)) : '0/0'], ['+/-', Math.round((us - them) * 0.5 + (r() - 0.5) * 2)], ['pp toi', (q => `${Math.floor(q / 60)}:${String(q % 60).padStart(2, '0')}`)(Math.round((i < 4 || (i === 5 && roleNew(fx, pg, team)) ? 90 + 120 * rng(+pg.id * 17 + p.id)() : 12 * rng(+pg.id * 17 + p.id)())))]] }); });
    gl.forEach(p => { const oth = one ? null : deepFoe(fx, pg, team), r0 = Math.round(24 + r() * 10), sv = oth ? deepLines(fx, pg, oth, true).reduce((n, x) => n + svN(x, 'sog') - svN(x, 'goal'), 0) : r0; out.push({ p, min: 60, started: true, dnp: false, sv: [['sv/s', `${sv}/${sv + them}`], ['ga', them], ['toi', '60:00']] }); });
  } else if (sp === 'soccer') {
    const fw = mine.filter(p => p.position !== 'G'), gk = mine.filter(p => p.position === 'G'), gs = spreadOver(us, fw.length, r, fw.map(p => 0.15 + p._line[0])), as = fw.map(() => 0);
    const gl0 = []; gs.forEach((g, i) => { for (let n = 0; n < g; n++) { const by = []; if (r() < 0.75) { let j = Math.floor(r() * fw.length); if (j === i) j = (j + 1) % fw.length; as[j]++; by.push(fw[j]); } gl0.push({ p: fw[i], by }); } });
    out.goals = gl0;
    fw.forEach((p, i) => { const att = p.position === 'F' ? 1.4 : p.position === 'M' ? 0.7 : 0.25, ch = gs[i] + Math.round(att * 2 * r()), sot = Math.min(ch, gs[i] + Math.round(att * r())), sub = mine.indexOf(p) >= 11;
      out.push({ p, min: sub ? Math.round(10 + r() * 25) : Math.round(70 + r() * 20), started: !sub, dnp: false, sv: [['min', sub ? Math.round(10 + r() * 25) : 90], ['goal', gs[i]], ['ast', as[i]], ['chance', ch], ['sot', sot], ['cc', Math.round(r() * 3 * att)], ['yellow', r() < 0.12 ? 1 : 0], ['red', 0], ['pass', `${Math.round(25 + r() * 30)}/${Math.round(35 + r() * 30)}`]] }); });
    if (fx.pieces && !RAW) { const G = deepPieces(fx, pg); for (const x of out) { const c = !x.dnp && G.men[x.p.id] && G.men[x.p.id].c; if (!c) continue; const n = k => (c[k] || [0, 0]).reduce((s, v) => s + v, 0), P = { cc: n('ca'), pass: `${n('pass')}/${n('pata')}` }; x.sv = [...x.sv.map(v => (v[0] in P ? [v[0], P[v[0]]] : v)), ['tkl', n('tkl')], ['touch', n('touch')], ['disp', n('disp')]]; } } // (1.88.0: as the match was played)
    gk.forEach(p => { const oth = one ? null : deepFoe(fx, pg, team), r0 = Math.round(1 + r() * 4), sv = oth ? deepLines(fx, pg, oth, true).reduce((n, x) => n + svN(x, 'sot') - svN(x, 'goal'), 0) : r0; out.push({ p, min: 90, started: true, dnp: false, sv: [['min', 90], ['save', sv], ['ga', them]] }); });
  } else if (sp === 'nfl') { // (1.71.3) the passer's yards are his receivers' and runners', the touchdowns the score's, the kicker's kicks the rest of it
    const { td, xp, fg } = gridScores(us, r), qb = mine.find(p => p.position === 'QB'), rb = mine.find(p => p.position === 'RB'), ct = mine.filter(p => /^(WR|TE)$/.test(p.position)), k0 = mine.find(p => p.position === 'K');
    const T = spreadOver(td, 5, r, [1.1, 1.0, 0.6, 0.7, 0.2]), rec = [...ct, rb].map((p, i) => { const tg = Math.round([8, 6, 5, 3][i] * (0.5 + r())), c = Math.max(T[[1, 2, 3, -1][i]] || 0, Math.round(tg * (0.5 + 0.35 * r()))), y = c ? Math.round(c * (i === 3 ? 7 : 12) * (0.6 + 0.8 * r())) : 0; return { p, tg: Math.max(tg, c), c, y, td: i < 3 ? T[i + 1] : 0, lng: c ? Math.min(y, Math.round(y / c + (y - y / c) * (0.25 + 0.4 * r()))) : 0 }; });
    const cmp = rec.reduce((a, x) => a + x.c, 0), py = rec.reduce((a, x) => a + x.y, 0), ptd = rec.reduce((a, x) => a + x.td, 0), car = Math.round(13 + r() * 10), ry = Math.round(car * (3 + 2.6 * r())), qc = Math.max(T[4], Math.round(2 + r() * 4)), qy = Math.max(0, Math.round(qc * (r() * 7 - 0.5)));
    const aw = Math.round(7 + r() * 9), it = r() < 0.55 ? 0 : r() < 0.8 ? 1 : 2, att = cmp + Math.max(aw, it + rec.reduce((a, x) => a + x.tg - x.c, 0)); // (1.73.0: his tries hold every ball thrown at a receiver)
    out.grid = { rec, qb, rb, T, car, ry, qc, qy, it, att, cmp };
    if (qb) out.push({ p: qb, min: 0, started: true, dnp: false, sv: [['c/att', `${cmp}/${att}`], ['pyds', py], ['ptd', ptd], ['int', it], ['car', qc], ['ruyds', qy], ['rutd', T[4]], ['sack', Math.floor(r() * 4)]] });
    if (rb) { const x = rec[rec.length - 1]; out.push({ p: rb, min: 0, started: true, dnp: false, sv: [['yds', ry + x.y], ['td', T[0]], ['car', car], ['ruyds', ry], ['rutd', T[0]], ['lng', Math.max(4, Math.round(ry * (0.15 + 0.25 * r())))], ['rec', x.c], ['reyds', x.y], ['retd', 0], ['lng', x.lng], ['tgt', x.tg]] }); }
    for (const x of rec.slice(0, ct.length)) out.push({ p: x.p, min: 0, started: true, dnp: false, sv: [['yds', x.y], ['td', x.td], ['rec', x.c], ['reyds', x.y], ['retd', x.td], ['lng', x.lng], ['tgt', x.tg], ['car', 0], ['ruyds', 0], ['rutd', 0]] });
    if (k0) out.push({ p: k0, min: 0, started: true, dnp: false, sv: [['fg%', `${fg}/${fg + (r() < 0.25 ? 1 : 0)}`], ['xp%', `${xp}/${td}`], ['lng', fg ? Math.round(28 + r() * 27) : 0]] });
    if (fx.defs) deepDefs(mine, rng(+pg.id * 13 + team.id), out);
  }
  return out;
}
/** (1.88.0, makeGame's `pieces`) a past basketball game played out (espn.js' hoops): the baskets, throws and passes in the periods Real's plays have them, everybody's other numbers, who was on the floor and when → its game, the same for both feeds. Real's box then has each man's minutes to the second and his plus / minus, each side's points by how they came, and the largest leads. */
let RAW = 0; const PIECES = new Map();
function deepPieces(fx, pg) {
  const k = `${fx.sport}|${fx.id}|${pg.id}`; if (PIECES.has(k)) return PIECES.get(k); if (GRID(fx.sport)) { const G = deepGrid(fx, pg); PIECES.set(k, G); return G; } RAW++; try {
    if (fx.sport === 'soccer') { const G = socPieces(fx, pg); PIECES.set(k, G); return G; }
    const F = deepFeed(fx, pg, true).plays.slice().reverse(), side = (id) => { const t = [fx.a, fx.h].find(x => x.id === id); if (!t) return { tid: id, men: null, made: null }; const n = (x, l, i = 0) => +String((x.sv.find(v => v[0] === l) || [0, '0'])[1]).split('/')[i] || 0;
      return { tid: id, men: deepLines(fx, pg, t).filter(x => !x.dnp).map(x => ({ id: x.p.id, n: `${x.p.firstName} ${x.p.lastName}`, st: x.started, x: { reb: n(x, 'reb'), oreb: n(x, 'oreb'), ast: n(x, 'ast'), stl: n(x, 'stl'), blk: n(x, 'blk'), to: n(x, 'to'), pf: n(x, 'pf'), fgm: n(x, 'fg'), fga: n(x, 'fg', 1), t3: n(x, '3fg'), tpa: Math.min(n(x, '3fg', 1), n(x, '3fg') + n(x, 'fg', 1) - n(x, 'fg')), ftm: n(x, 'fts'), fta: n(x, 'fts', 1) } })),
        made: F.filter(p => p.teamId === id).map(p => (p.type === 'FreeThrows' ? { q: p.period - 1, id: p.primaryPlayerId, k: 1, m: +p.metadata.fts.split('/')[0], a: +p.metadata.fts.split('/')[1] } : { q: p.period - 1, id: p.primaryPlayerId, k: p.distance > 22 ? 3 : 2, by: p.secondaryPlayerId })) }; };
    const S = fx.S, G = require('./espn.js').hoops({ sp: fx.sport, id: pg.id, len: S.len, n: S.parts, otLen: 5, per: deepPeriods(fx, pg).map(p => [p.awayTeamScore, p.homeTeamScore]), sides: [side(pg.awayTeamId), side(pg.homeTeamId)] }); PIECES.set(k, G); return G;
  } finally { RAW--; }
}
/** (1.88.0) …and a soccer match: the goals, shots and cards as Real's plays have them, both sides' men (the side that isn't tonight's: made up, a keeper and eleven) */
function socPieces(fx, pg) {
  const F = deepFeed(fx, pg).plays.slice().reverse(), T = [pg.awayTeamId, pg.homeTeamId], fn = ['Abe', 'Bo', 'Cy', 'Dov', 'Eli', 'Fitz', 'Gus', 'Hal', 'Ike', 'Jon', 'Kit'], ln = ['Marsh', 'Nance', 'Oakes', 'Pryor', 'Quist', 'Rusk', 'Stroud', 'Tarn', 'Usher', 'Vance', 'Wells'];
  const sides = T.map(tid => { const t = [fx.a, fx.h].find(x => x.id === tid); return { tid, men: t ? deepLines(fx, pg, t).filter(x => !x.dnp).map(x => ({ id: x.p.id, n: `${x.p.firstName} ${x.p.lastName}`, gk: x.p.position === 'G', sub: !x.started, min: x.min })) : [...fn.map((f, i) => ({ id: tid * 100 + 80 + i, n: `${f} ${ln[i]}`, min: 90 })), { id: tid * 100 + 99, n: 'Milo Quill', gk: true, min: 90 }] }; });
  return require('./espn.js').soccer({ id: pg.id, sides, plays: F.filter(p => /^(?:Goal|ShotOnGoal|ShotOffTarget|Card)$/.test(p.type)).map(p => ({ type: p.type, a: p.primaryPlayerId, b: p.type === 'Goal' ? p.secondaryPlayerId : null, h: T.indexOf(p.teamId), q: p.period - 1, m: p.timeRemainingMinutes })) });
}
/** (1.88.0) a past football game played out (espn.js' football), the same for both feeds: its two sides' men and scores are the ones it has without */
function deepGrid(fx, pg) {
  const side = home => { const id = home ? pg.homeTeamId : pg.awayTeamId, us = home ? pg.homeTeamScore : pg.awayTeamScore, t = [fx.a, fx.h].find(x => x.id === id), r = rng(+pg.id * 11 + id), { td, xp, fg } = gridScores(us, r); return { tid: id, key: (home ? pg.homeTeam : pg.awayTeam).key, td, xp, fg, fga: fg + (r() < 0.3 ? 1 : 0), men: t ? fx.players.filter(p => p.teamId === id).map(p => ({ id: p.id, f: p.firstName, l: p.lastName, pos: p.position })) : null }; };
  return require('./espn.js').football({ sp: fx.sport, id: pg.id, per: deepPeriods(fx, pg).map(p => [p.awayTeamScore, p.homeTeamScore]), sides: [side(false), side(true)] });
}
/** …its men's lines, in Real's columns for their position, up to a second of the game (none: all of it)… */
const gridSv = (G, id, pos, z = 1e9) => {
  const n = k => G.n(id, k, 0, z), L = k => G.long(id, k, 0, z); return pos === 'QB' ? [['c/att', `${n('cmp')}/${n('att')}`], ['pyds', n('pyds')], ['pyac', n('pyac')], ['ptd', n('ptd')], ['int', n('int')], ['car', n('car')], ['ruyds', n('ruyds')], ['rutd', n('rutd')], ['sack', n('skt')]] : pos === 'RB' ? [['yds', n('ruyds') + n('reyds')], ['td', n('rutd') + n('retd')], ['car', n('car')], ['ruyds', n('ruyds')], ['rutd', n('rutd')], ['lng', L('lru')], ['rec', n('rec')], ['reyds', n('reyds')], ['yac', n('yac')], ['retd', n('retd')], ['lng', L('lre')], ['tgt', n('tgt')]]
    : /^(?:WR|TE)$/.test(pos) ? [['yds', n('reyds')], ['td', n('retd')], ['rec', n('rec')], ['reyds', n('reyds')], ['yac', n('yac')], ['retd', n('retd')], ['lng', L('lre')], ['tgt', n('tgt')], ['car', 0], ['ruyds', 0], ['rutd', 0]] : pos === 'K' ? [['fg%', `${n('fgm')}/${n('fga')}`], ['xp%', `${n('xpm')}/${n('xpa')}`], ['lng', L('lfg')]] : pos === 'P' ? [['punt', n('punt')], ['puyds', n('puyds')], ['lng', L('lpu')]] : ['solo', 'ast', 'tfl', 'qbh', 'pd', 'ff', 'sack', 'int'].map(k => [k, n({ ast: 'tast', int: 'intd' }[k] || k)]);
};
const deepGridLines = (fx, pg, team, mine) => { const G = deepPieces(fx, pg); return mine.map(p => ({ p, min: 0, started: true, dnp: false, sv: gridSv(G, p.id, p.position) })); };
/** …a side's box, its third downs and trips inside the 20 as Real gives them: the share, and "5/12" to show… */
function deepGridBox(G, h, z = 1e9) {
  const n = k => G.n(h, k, 0, z), sh = (a, b) => (b ? 100 * a / b : 0), nfl = G.o.sp === 'nfl', top = n('top') / 60; return [['yds', n('ruyds') + (nfl ? n('air') : n('pyds')) /* (the NFL's: before the sacks) */], ['top', top, `${Math.floor(top)}:${String(Math.round(n('top') % 60)).padStart(2, '0')}`], ['fd', n('fd')], ['3d%', sh(n('d3m'), n('d3a')), `${n('d3m')}/${n('d3a')}`], ['rz%', sh(n('rzm'), n('rza')), `${n('rzm')}/${n('rza')}`], ['to', n('to')], ['ruyds', n('ruyds')], ['pyds', n('pyds')], ['pty', n('pty')], ['ptyyds', n('ptyyds')], ['sack', n('sack')], ['td', 0], ['int', n('intd')], ['tfl', n('tfl')], ['pd', n('pd')], ['qbh', n('qbh')], ['ff', n('ff')]];
}
/** …and its plays in Real's shapes: who tackled is one man there (soloPlayerId) and nobody's help is said, a foul goes unsaid now and then and so does a tackler, as on Real. z: up to that second. */
function deepGridFeed(fx, pg, z = 1e9) {
  const G = deepPieces(fx, pg), tid = h => (h ? pg.homeTeamId : pg.awayTeamId), P = []; let gone = 0; G.D.forEach((d, di) => d.P.forEach(e => {
    if (e.T > z) return; const h = e.h, left = 900 - e.s, ai = { dedupeKey: `genius_${e.i + 1}`, possessionTeamId: tid(h), noPlay: e.t === 'pen', driveSequence: di + 1, down: e.dn, distanceToGo: e.ds, yardsToEndzone: e.y, totalYardsGained: e.t === 'pen' || e.t === 'kick' || e.t === 'punt' ? 0 : e.g || 0 }, by = e.by && (e.by.length === 1 || e.sep === ',' || G.col) ? e.by[0] : null; if (e.t === 'pen' && ++gone % 5 === 0) return; if (by && e.i % 11 && e.t !== 'sack') ai.soloPlayerId = by; if (by && e.t === 'sack') ai.soloPlayerId = by;
    const x = { kick: ['Kickoff', e.a], punt: ['Punt', e.a], fg: ['FieldGoal', e.a], pen: ['Penalty', e.m], inc: ['PassIncomplete', e.a, e.b, e.pd], int: ['PassIntercepted', e.a, e.b], sack: ['Sack', ...(e.by || []).slice(0, 1), e.b, (e.by || [])[1]], run: ['Rush', e.a], pass: ['PassCompleted', e.a, e.b] }[e.t]; let [type, a, b, c] = x, sub = null, team = /^(?:int|sack)$/.test(e.t) ? 1 - h : e.t === 'pen' ? e.on : h, q = null;
    if (e.t === 'pass') ai.yac = e.yac; if (e.t === 'pen') ai.penalties = [`${e.g}-yd ${e.foul.toLowerCase()}, accepted`]; if (e.td) { sub = type; type = 'Touchdown'; ai.extraPointDetail = e.xp ? 'Extra point is good' : 'Extra point no good'; if (e.t === 'run') b = e.k; else c = e.k; } if (e.fum) { sub = type; type = 'Fumble'; team = 1 - h; q = b; [a, b, c] = [e.rec, e.by[0], e.a]; }
    P.push({ id: +pg.id * 1000 + e.i + 1, gameId: pg.id, sport: fx.sport, day: pg.day, sequence: e.i + 1, period: e.q + 1, timeRemainingMinutes: G.col ? 0 : Math.floor(left / 60), timeRemainingSeconds: G.col ? 0 : left % 60 /* (college's are 0 on every play: its clock stands beside) */, display: { clock: { period: `Q${e.q + 1}`, time: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` } }, type, subType: sub, teamId: tid(team), primaryPlayerId: a ?? null, secondaryPlayerId: b ?? null, tertiaryPlayerId: c ?? null, quaternaryPlayerId: q ?? null, label: { run: `${e.g}-yd rush`, pass: `${e.g}-yd catch`, sack: 'Sack', fg: `${e.ok ? '' : 'Missed '}${e.g}-yd FG`, punt: `${e.g}-yd punt`, pen: `${e.g}-yd ${(e.foul || '').toLowerCase()}, accepted`, inc: 'incomplete pass', int: 'intercepted', kick: '65-yd kickoff' }[e.t], distance: e.t === 'pen' ? (e.on === h ? -e.g : e.g) : e.g ?? null, points: e.td ? 6 + (e.xp ? 1 : 0) : e.t === 'fg' && e.ok ? 3 : 0, awayTeamScore: 0, homeTeamScore: 0, metadata: {}, additionalInfo: ai });
  }));
  const at = deepScores(fx, pg); for (const p of P) { const e = { q: p.period - 1, s: G.P[p.sequence - 1].s }; [p.awayTeamScore, p.homeTeamScore] = [0, 1].map(i => at.filter(o => o.i === i && (o.q < e.q || (o.q === e.q && o.m * 60 <= e.s + 59))).reduce((n, o) => n + o.n, 0)); }
  return { game: { ...pg, period: 4 }, plays: P.reverse() };
}
/** every such game of these fixtures, for espn.js' world() */
const piecesAll = games => games.filter(g => g.pieces).flatMap(g => { const seen = new Set(); return [g.a, g.h].flatMap(t => [0, 1].flatMap(last => deepPast(g, t, last))).filter(pg => !seen.has(pg.id) && seen.add(pg.id)).map(pg => ({ sp: g.sport, id: pg.id, date: pg.dateTime, season: pg.season, post: !!pg.post, a: pg.awayTeam, h: pg.homeTeam, get G() { return deepPieces(g, pg); } })); });
/** a past game's team box for one side: its players' lines added up where the side is tonight's, else made up for its score */
function deepTeamBox(fx, pg, teamId) {
  const sp = fx.sport, team = [fx.a, fx.h].find(t => t.id === teamId), r = rng(+pg.id * 5 + teamId), home = pg.homeTeamId === teamId;
  const us = home ? pg.homeTeamScore : pg.awayTeamScore;
  const L = team ? deepLines(fx, pg, team).filter(x => !x.dnp) : null, sum = lab => L.reduce((s, x) => s + (+(x.sv.find(v => v[0] === lab) || [])[1] || 0), 0);
  const pair = lab => L.reduce((s, x) => { const v = String((x.sv.find(q => q[0] === lab) || [])[1] || '0/0').split('/'); return [s[0] + +v[0], s[1] + +v[1]]; }, [0, 0]).join('/');
  if (HOOP(sp) && fx.pieces) { // (1.88.0: both sides' as the game was played; a fast break's by Real's own tag, tonight's sides alone)
    const G = deepPieces(fx, pg), c = G.side[+home], n = k => (c[k] || []).reduce((s, v) => s + v, 0), own = sp === 'ncaam' ? n('team oreb') + n('team dreb') : 0; return [['fg', `${n('fgm')}/${n('fga')}`], ['3fg', `${n('tpm')}/${n('tpa')}`], ['fts', `${n('ftm')}/${n('fta')}`], ['reb', n('reb') + own], ['ast', n('ast')], ['stl', n('stl')], ['blk', n('blk')], ['to', n('to') + (sp === 'ncaam' ? n('team to') : 0)], ['pf', n('pf')], ['oreb', n('oreb') + (sp === 'ncaam' ? n('team oreb') : 0)], ['dreb', n('dreb') + (sp === 'ncaam' ? n('team dreb') : 0)], ...(sp === 'ncaam' ? [['pip', 0], ['fbp', 0], ['scp', 0], ['pot', 0]] : [['pip', n('pip')], ['scp', n('scp')], ['pot', n('pot')], ['fbp', team ? deepFeed(fx, pg).plays.reduce((s, p) => s + (p.teamId === teamId && p.type === 'FieldGoalMade' && (p.tags || []).includes(240) ? (p.distance > 22 ? 3 : 2) : 0), 0) : 9]])];
  }
  if (HOOP(sp)) {
    if (L) return [['fg', pair('fg')], ['3fg', pair('3fg')], ['fts', pair('fts')], ['reb', sum('reb')], ['ast', sum('ast')], ['stl', sum('stl')], ['blk', sum('blk')], ['to', sum('to')], ['pf', sum('pf')], ['oreb', sum('oreb')], ['dreb', sum('dreb')]];
    const x = hoopShoot(us, r), rb = Math.round(40 + r() * 10); return [['fg', `${x.fgm}/${x.fga}`], ['3fg', `${x.t3}/${x.tpa}`], ['fts', `${x.ftm}/${x.fta}`], ['reb', rb], ['ast', Math.round(22 + r() * 8)], ['stl', Math.round(5 + r() * 5)], ['blk', Math.round(3 + r() * 4)], ['to', Math.round(10 + r() * 6)], ['pf', Math.round(17 + r() * 6)], ['oreb', Math.round(rb * 0.24)], ['dreb', rb - Math.round(rb * 0.24)]]; // (1.78.0: the two that add up to it)
  }
  if (sp === 'nhl') {
    const ppo = Math.floor(1 + r() * 4), ppg = Math.min(us, ppo, Math.floor(r() * 2.2));
    const base = L ? { sog: sum('sog'), hits: sum('hits'), blks: sum('blks'), pim: sum('pim') } : { sog: us + Math.round(22 + r() * 10), hits: Math.round(14 + r() * 14), blks: Math.round(10 + r() * 8), pim: 2 * Math.floor(r() * 5) };
    const fw = Math.round(24 + r() * 10);
    return [['sog', base.sog], ['hits', base.hits], ['blks', base.blks], ['pim', base.pim], ['ppo', ppo], ['pp%', ppo ? (100 * ppg / ppo).toFixed(1) : '0.0'], ['fo', `${fw}/${fw + Math.round(22 + r() * 10)}`]];
  }
  if (sp === 'soccer' && fx.pieces) { const c = deepPieces(fx, pg).side[+home], n = k => (c[k] || [0, 0]).reduce((s, v) => s + v, 0); return [['pos', 50], ['goal', n('goal')], ['cor', n('cor')], ['sot', n('sot')], ['chance', n('chance')], ['ast', n('ast')], ['pass', `${n('pass')}/${n('pata')}`], ['yellow', n('yellow')], ['red', 0], ['tkl', n('tkl')]]; } // (1.88.0: both sides' as it was played)
  if (sp === 'soccer') {
    const ch = L ? sum('chance') : us + Math.round(6 + r() * 8), sot = L ? sum('sot') : Math.min(ch, us + Math.round(2 + r() * 4)), yel = L ? sum('yellow') : Math.floor(r() * 4);
    return [['cor', Math.round(2 + r() * 8)], ['sot', sot], ['chance', ch], ['yellow', yel], ['red', r() < 0.06 ? 1 : 0], ['poss', Math.round(40 + r() * 20)], ['tkl', Math.round(12 + r() * 10)]];
  }
  if (GRID(sp) && fx.pieces) return deepGridBox(deepPieces(fx, pg), +home);
  if (sp === 'nfl') { // (1.71.3)
    const py = L ? sum('pyds') : Math.round(150 + r() * 170), ry = L ? sum('ruyds') : Math.round(70 + r() * 90);
    return [['yds', py + ry], ['pyds', py], ['ruyds', ry], ['fd', Math.round((py + ry) / 17)], ['to', Math.floor(r() * 3)], ['sack', Math.floor(r() * 5)], ['int', r() < 0.5 ? 0 : 1], ['td', 0], ['pen', Math.round(3 + r() * 6)]];
  }
  return [];
}
/** a past game's score by part (Real's period rows, adding up to the final) */
const w0 = (S, r) => Array.from({ length: S.parts }, () => 0.75 + 0.5 * r());
/** (1.74.0) a shoot-out's tries in turn, three a side or till one leads: [{ i (0 the visitors), p: the shooter, k: the goalie, g: scored, m: wide }] — the side's own forwards and goalie where it is one of tonight's, made-up men of the others */
function deepTries(fx, pg) {
  const r = rng(+pg.id * 23 + 9), win = +(pg.homeTeamScore > pg.awayTeamScore), men = i => { const id = i ? pg.homeTeamId : pg.awayTeamId, L = fx.players.filter(p => p.teamId === id); return L.length ? { f: L.filter(p => p.position !== 'G' && p.position !== 'D'), g: L.find(p => p.position === 'G') } : { f: [['Ivo', 'Marsh'], ['Jory', 'Nance'], ['Kit', 'Oakes'], ['Lev', 'Pryor']].map(([firstName, lastName], n) => ({ id: id * 100 + 80 + n, firstName, lastName })), g: { id: id * 100 + 99, firstName: 'Milo', lastName: 'Quist' } }; }, M = [men(0), men(1)];
  for (let go = 0; go < 60; go++) { const c = [0, 0], n = [0, 0], out = [], f0 = r() < 0.5 ? 0 : 1; for (let t = 0; t < 14; t++) { const i = (t + f0) % 2, g = r() < 0.38; out.push({ i, p: M[i].f[n[i] % M[i].f.length], k: M[1 - i].g, g, m: !g && r() < 0.3 }); n[i]++; c[i] += +g;
    const left = x => Math.max(0, 3 - n[x]), dead = n[0] < 3 || n[1] < 3 ? c[0] > c[1] + left(1) || c[1] > c[0] + left(0) : n[0] === n[1] && c[0] !== c[1]; if (dead) { if ((c[1] > c[0]) === !!win) return out; break; } } }
  return [{ i: win, p: M[win].f[0], k: M[1 - win].g, g: true, m: false }, { i: 1 - win, p: M[1 - win].f[0], k: M[win].g, g: false, m: false }];
}
function deepPeriods(fx, pg) {
  const S = fx.S, r = rng(+pg.id * 3 + 1), w = Array.from({ length: S.parts }, () => 0.75 + 0.5 * r());
  if (fx.sport === 'nhl' && (pg.ot || pg.so)) { const g = Math.min(pg.awayTeamScore, pg.homeTeamScore), T = pg.so ? deepTries(fx, pg) : [], w = i => +!!(pg.ot && (i ? pg.homeTeamScore : pg.awayTeamScore) > g), of = i => T.filter(t => t.i === i && t.g).length, A = spreadOver(g, S.parts, r, w0(S, r)), H = spreadOver(g, S.parts, r, w0(S, r));
    return [...A.map((a, i) => [S.pname(i), a, H[i]]), ['OT', w(0), w(1)], ...(pg.so ? [['SO', of(0), of(1)]] : [])].map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h })); }
  const reg = pg.ot ? Math.min(pg.awayTeamScore, pg.homeTeamScore) - 5 - Math.floor(r() * 5) : 0; // (1.74.0: level after regulation, the rest in overtime)
  const A = spreadOver(reg || pg.awayTeamScore, S.parts, r, w), H = spreadOver(reg || pg.homeTeamScore, S.parts, r, w); if (reg) { A.push(pg.awayTeamScore - reg); H.push(pg.homeTeamScore - reg); }
  return A.map((a, i) => ({ label: fx.sport === 'soccer' ? `H${i + 1}` : i >= S.parts ? 'OT' : S.pname(i), sequence: i + 1, awayTeamScore: a, homeTeamScore: H[i] }));
}
const svOf = sv => sv.map(([label, value, shown]) => ({ type: label, label, value, ...(shown != null ? { displayValue: shown } : {}) })); // (shown, 1.88.0: Real's own way of saying it where the value is another)
/** (1.72.0) a deep past NBA game's score frames, one a minute, as Real's /stats carries them (stats.differential): each side's points of a quarter
 *  spread over it — early in some games, late in others —, exact at the quarters' ends */
function deepFrames(fx, pg) {
  const S = fx.S, per = deepPeriods(fx, pg), r = rng(+pg.id * 5 + 7), M = S.parts * S.len + (pg.ot ? 5 : 0), fr = [{ x: '0.000', awayScore: 0, homeScore: 0 }], c = [0, 0];
  per.forEach((p, q) => { const P = [p.awayTeamScore, p.homeTeamScore], k = P.map(() => 0.75 + 0.7 * r()); const len = q >= S.parts ? 5 : S.len; for (let m = 1; m <= len; m++) { const [a, h] = P.map((n, i) => c[i] + Math.round(n * (m / len) ** k[i])); fr.push({ x: ((q * S.len + m) / M).toFixed(3), awayScore: a, homeScore: h }); } c[0] += P[0]; c[1] += P[1]; });
  return { scrubFrames: fr, momentumAxis: per.map((_, q) => ({ period: String(q + 1) /* (Real's overtime has its number too: "4", "P4") */, label: q >= S.parts ? 'OT' : S.pname(q), timeMax: q >= S.parts ? 5 : S.len, x: 100 * q * S.len / M })) };
}
/** …of an NHL or NFL game (stats.momentum: a frame a minute), and a soccer game's scorers with their minutes: each goal, and a football side's points of a
 *  quarter as one score, at a minute of its own. Football's 7:30 is between two frames: a game that scored in that minute has no score for it, as on Real. */
function deepScores(fx, pg) {
  const S = fx.S, per = deepPeriods(fx, pg), r = rng(+pg.id * 11 + 5), ev = [];
  per.forEach((p, q) => p.label === 'SO' ? null : [p.awayTeamScore, p.homeTeamScore].forEach((n, i) => { if (fx.sport === 'nfl') { if (n) ev.push({ q, i, n, m: 1 + Math.floor(r() * S.len) }); } else for (let k = 0; k < n; k++) ev.push({ q, i, n: 1, m: 1 + Math.floor(r() * (fx.sport === 'nhl' && q >= S.parts ? 4 : S.len)) }); }));
  return ev;
}
function deepMinutes(fx, pg) {
  const S = fx.S, ev = deepScores(fx, pg), xt = fx.sport === 'nhl' && (pg.ot || pg.so) ? 5 : 0, M = S.parts * S.len + xt, at = (i, t) => ev.filter(e => e.i === i && e.q * S.len + e.m <= t).reduce((a, e) => a + e.n, 0);
  return { scrubFrames: Array.from({ length: M + 1 }, (_, t) => ({ x: (t / M).toFixed(3), awayScore: at(0, t), homeScore: at(1, t) })), momentumAxis: Array.from({ length: S.parts + +!!xt }, (_, q) => ({ period: String(q + 1) /* (Real's overtime has its number too: "4", "P4") */, label: q >= S.parts ? 'OT' : S.pname(q), timeMax: q >= S.parts ? xt : S.len, x: 100 * q * S.len / M })), momentumEvents: [] };
}
const deepScorers = (fx, pg) => { const L = deepScores(fx, pg), of = i => L.filter(e => e.i === i).map(e => ({ name: 'A. Scorer', minutes: [`${e.q * 45 + e.m}'`] })); return { goals: { away: of(0), home: of(1) } }; };
/** a deep past game's /stats */
function deepStats(fx, pg) {
  const rows = [];
  for (const t of [fx.a, fx.h]) if (pg.awayTeamId === t.id || pg.homeTeamId === t.id) for (const x of deepLines(fx, pg, t)) {
    const p = x.p; rows.push({ playerId: p.id, teamId: p.teamId, position: p.position, started: x.started, didNotPlay: x.dnp || undefined, minutes: x.sec != null ? Math.floor(x.sec / 60) : x.min, seconds: x.sec != null ? x.sec % 60 : 0,
      player: { id: p.id, firstName: p.firstName, lastName: p.lastName, position: p.position }, statValues: svOf(deepLng(fx, pg, x)) });
  }
  return { gameBoxScore: { periods: deepPeriods(fx, pg), teamBoxScores: [pg.awayTeamId, pg.homeTeamId].map(id => ({ teamId: id, statValues: svOf(morePip(fx, pg, id, deepTeamBox(fx, pg, id))) })) }, playerBoxScores: rows, stats: /^(nba|wnba|ncaam|ncaaw)$/.test(fx.sport) /* (1.74.0: every league's boxes carry the frames) */ ? { differential: deepFrames(fx, pg), ...(fx.pieces ? (G => { const m = i => Math.max(...G.lead.map(l => l[i])); return { largestLead: { awayLead: m(0) || null, homeLead: m(1) || null }, leadChanges: 4 }; })(deepPieces(fx, pg)) : {}) } : /^(nhl|nfl)$/.test(fx.sport) ? { momentum: deepMinutes(fx, pg) } : {}, metadata: fx.sport === 'soccer' ? { scorers: deepScorers(fx, pg) } : {} };
}
/** a deep past game's play feed (basketball): each made basket and free-throw trip of tonight's side(s), quarter by quarter, the running
 *  score never going down, and each player's points by quarter so far on his plays (Real's periodPoints) with his assists so far ('2') */
function deepFeed(fx, pg, own = false) {
  if (fx.sport !== 'nba' && !(own && HOOP(fx.sport))) return deepFeedOf(fx, pg); // (own, 1.77.0: a player's own plays in the other leagues too)
  const S = fx.S, PN = S.parts + (pg.ot ? 1 : 0), per = deepPeriods(fx, pg), ev = [], r = rng(+pg.id * 17 + 3), tok = {}; // (tok: each side's assists by quarter — a passer a token, given to a teammate's basket of that quarter, so his running line adds up to his box line)
  for (const t of [fx.a, fx.h]) {
    if (pg.awayTeamId !== t.id && pg.homeTeamId !== t.id) continue;
    for (const x of deepLines(fx, pg, t)) {
      if (x.dnp || !x.x) continue;
      const w = [0, 1, 2, 3].map(() => 0.7 + 0.6 * r()); if (pg.ot) w.push(0.5); const two = spreadOver(x.x.fgm - x.x.t3, PN, r, w), thr = spreadOver(x.x.t3, PN, r, w), trips = Math.ceil(x.x.ftm / 2), ftq = spreadOver(trips, PN, r, w), ast = spreadOver(x.x.ast, PN, r, w);
      let ftLeft = x.x.ftm, ftaLeft = x.x.fta;
      for (let q = 0; q < PN; q++) {
        for (let n = 0; n < two[q]; n++) ev.push({ q, t: r(), p: x.p, kind: 'two' });
        for (let n = 0; n < thr[q]; n++) ev.push({ q, t: r(), p: x.p, kind: 'three' });
        for (let n = 0; n < ast[q]; n++) ((tok[t.id] ||= {})[q] ||= []).push(x.p);
        for (let n = 0; n < ftq[q]; n++) { const m = n === ftq[q] - 1 && q === PN - 1 ? ftLeft : Math.min(ftLeft, 2); if (m <= 0) continue; const a = Math.min(ftaLeft, m + (ftaLeft > ftLeft && r() < 0.5 ? 1 : 0)); ftLeft -= m; ftaLeft -= a; ev.push({ q, t: r(), p: x.p, kind: 'ft', m, a }); }
        if (q === PN - 1 && ftLeft > 0) { ev.push({ q, t: r(), p: x.p, kind: 'ft', m: ftLeft, a: Math.max(ftLeft, ftaLeft) }); ftLeft = 0; }
      }
    }
  }
  ev.sort((a, b) => a.q - b.q || a.t - b.t);
  for (const e of ev) { if (e.kind === 'ft') continue; const L = (tok[e.p.teamId] || {})[e.q] || [], ok = L.map((p, j) => [p, j]).filter(([p]) => p.id !== e.p.id); if (!ok.length) continue; const [b, j] = ok[Math.floor(r() * ok.length)]; L.splice(j, 1); e.by = b; }
  const pp = {}, as = {}, sc = { [pg.awayTeamId]: 0, [pg.homeTeamId]: 0 }, plays = [], N = ev.length;
  ev.forEach((e, i) => {
    const pid = e.p.id, tid = e.p.teamId, q = e.q + 1, pts = e.kind === 'two' ? 2 : e.kind === 'three' ? 3 : e.m; const m = (pp[pid] ||= {}); m[q] = (m[q] || 0) + pts; sc[tid] += pts;
    for (const id of Object.keys(sc)) if (+id !== tid && ![fx.a.id, fx.h.id].includes(+id)) sc[id] = Math.floor((+id === pg.awayTeamId ? pg.awayTeamScore : pg.homeTeamScore) * (i + 1) / N);
    const meta = { [pid]: { periodPoints: { ...m }, 2: as[pid] || 0 } }; let b = null;
    if (e.by) { b = e.by; { as[b.id] = (as[b.id] || 0) + 1; meta[b.id] = { 2: as[b.id], ...(pp[b.id] ? { periodPoints: { ...pp[b.id] } } : {}) }; } }
    if (e.kind === 'ft') meta.fts = `${e.m}/${e.a}`;
    const left = Math.floor((1 - e.t) * (e.q >= S.parts ? 5 : S.len) * 60), clk = { timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: left % 60, display: { clock: { period: q > S.parts ? 'OT' : `${S.parts === 2 ? 'H' : 'Q'}${q}`, time: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` } } }; // (1.72.0: Real's clock on the play)
    plays.push({ id: +pg.id * 1000 + i + 1, sequence: i + 1, period: q, ...clk, type: e.kind === 'ft' ? 'FreeThrows' : 'FieldGoalMade', teamId: tid, primaryPlayerId: pid, secondaryPlayerId: b ? b.id : null,
      label: e.kind === 'three' ? `${24 + (i % 4)}' three` : e.kind === 'two' ? ['layup', 'jumper', 'dunk', 'floater'][i % 4] : `free throws ${e.m}/${e.a}`, distance: e.kind === 'three' ? 24 + (i % 4) : e.kind === 'two' ? 3 + (i % 12) : 15,
      awayTeamScore: sc[pg.awayTeamId], homeTeamScore: sc[pg.homeTeamId], additionalInfo: { nbaGameEventId: i + 1 }, metadata: meta, ...(fx.pieces ? { tags: e.kind !== 'ft' && (i * 7) % 11 < 2 ? [101, 240] : [101] } : {}) });
  });
  return { game: { ...pg, period: PN }, plays: plays.reverse() };
}
/** (1.73.0) an NHL, football or soccer game's feed: every play the box counts, in Real's own shapes (type, who did what by place, the clock, the ids
 *  the script tells a re-sent play by) — a goal in the period and the minute the box's rows and frames have it, the rest anywhere in the game. The side
 *  that isn't tonight's has made-up men (its team's id × 100 + 80 and up): their shots are the goalie's saves. */
function deepFeedOf(fx, pg) {
  if (GRID(fx.sport) && fx.pieces) return deepGridFeed(fx, pg);
  const sp = fx.sport, S = fx.S, r = rng(+pg.id * 19 + 11), ev = [], at = deepScores(fx, pg), any = () => { const q = Math.floor(r() * S.parts); return { q, s: 1 + Math.floor(r() * (S.len * 60 - 2)) }; }; // (s: seconds of the period gone)
  const in1 = e => ({ q: e.q, s: (e.m - 1) * 60 + 1 + Math.floor(r() * 58) }), put = (w, o) => ev.push({ ...w, ...o });
  for (const [i, tid] of [pg.awayTeamId, pg.homeTeamId].entries()) {
    const team = [fx.a, fx.h].find(t => t.id === tid), foeId = i ? pg.awayTeamId : pg.homeTeamId, foe = [fx.a, fx.h].find(t => t.id === foeId), L = team ? deepLines(fx, pg, team) : null, FL = foe ? deepLines(fx, pg, foe) : null, x0 = tid * 100 + 80;
    const keep = FL ? (FL.find(x => x.p.position === 'G') || {}).p : null, kid = keep ? keep.id : foeId * 100 + 99, us = deepGoals(pg, i === 1);
    if (sp === 'nhl' || sp === 'soccer') {
      const G = L ? L.goals : Array.from({ length: us }, (_, n) => ({ p: { id: x0 + (n % 3) }, by: [] })), T = at.filter(e => e.i === i);
      G.forEach((g, n) => { const e = T[n]; if (!e) return; put(in1(e), { tid, type: 'Goal', a: g.p.id, b: g.by[0] && g.by[0].id, c: g.by[1] && g.by[1].id, d: sp === 'nhl' ? kid : null, label: sp === 'nhl' ? 'wrist shot' : `${e.q * 45 + e.m}' right foot` }); });
      const sh = L ? L.map(x => ({ p: x.p, on: svN(x, sp === 'nhl' ? 'sog' : 'sot') - svN(x, 'goal'), off: sp === 'nhl' ? 0 : svN(x, 'chance') - svN(x, 'sot'), x })) : keep ? [{ p: { id: x0 + 4 }, on: svN({ sv: FL.find(x => x.p === keep).sv }, 'save') || +String((FL.find(x => x.p === keep).sv.find(v => v[0] === 'sv/s') || [0, '0'])[1]).split('/')[0], off: 3, x: null }] : [];
      for (const o of sh) {
        for (let n = 0; n < o.on; n++) put(any(), { tid, type: 'ShotOnGoal', a: o.p.id, b: kid, label: sp === 'nhl' ? 'snap shot' : 'shot saved' });
        for (let n = 0; n < o.off; n++) put(any(), { tid, type: 'ShotOffTarget', a: o.p.id, label: 'shot off target' });
        if (!o.x) continue;
        if (sp === 'soccer') { for (let n = 0; n < svN(o.x, 'yellow'); n++) put(any(), { tid, type: 'Card', a: o.p.id, label: 'Yellow Card' }); continue; }
        for (let n = 0; n < svN(o.x, 'hits'); n++) put(any(), { tid, type: 'Hit', a: o.p.id, b: foeId * 100 + 81, label: 'hit' });
        for (let n = 0; n < svN(o.x, 'blks'); n++) put(any(), { tid, type: 'BlockedShot', a: o.p.id, b: foeId * 100 + 82, label: 'blocked-shot' });
        const f = String((o.x.sv.find(v => v[0] === 'fo') || [0, '0/0'])[1]).split('/').map(Number); for (let n = 0; n < f[1]; n++) put(any(), n < f[0] ? { tid, type: 'Faceoff', a: o.p.id, b: foeId * 100 + 83, label: 'faceoff' } : { tid: foeId, type: 'Faceoff', a: foeId * 100 + 83, b: o.p.id, label: 'faceoff' });
      }
    } else if (sp === 'nfl' && L && L.grid) {
      const { rec, qb, rb, T, car, ry, qc, qy, it, att, cmp } = L.grid, Q = at.filter(e => e.i === i && e.n >= 3), tdAt = n => (Q.length ? in1(Q[n % Q.length]) : any()); let nTd = 0;
      const cut = (y, n, loss) => { if (!n) return []; const P = new Array(n).fill(0); let left = y; if (loss && n > 5) { P[0] = -2; left += 2; } for (let k = loss && n > 5 ? 1 : 0; k < n; k++) { const v = k === n - 1 ? left : Math.max(0, Math.min(left, Math.round((left / (n - k)) * (0.4 + 1.2 * r())))); P[k] = v; left -= v; } return P; };
      const run = (p, n, y, td) => cut(y, n, true).forEach((v, k) => { const t = k >= n - td; put(t ? tdAt(nTd++) : any(), { tid, type: t ? 'Touchdown' : 'Rush', sub: t ? 'Rush' : null, a: p.id, y: v, label: `${v}-yd rush` }); });
      if (rb) run(rb, car, ry, T[0]); if (qb) run(qb, qc, qy, T[4]);
      let thrown = cmp; for (const x of rec) if (x.p) { cut(x.y, x.c).forEach((v, k) => { const t = k >= x.c - x.td; put(t ? tdAt(nTd++) : any(), { tid, type: t ? 'Touchdown' : 'PassCompleted', sub: t ? 'PassCompleted' : null, a: x.p.id, b: qb.id, y: v, label: `${v}-yd pass` }); }); for (let k = 0; k < x.tg - x.c; k++) { thrown++; put(any(), { tid, type: 'PassIncomplete', a: x.p.id, b: qb.id, y: 0, label: 'incomplete pass' }); } }
      for (let k = 0; k < it; k++) { thrown++; put(any(), { tid: foeId, own: tid, type: 'PassIntercepted', a: foeId * 100 + 84, b: qb.id, y: 0, label: 'intercepted' }); }
      for (; thrown < att; thrown++) put(any(), { tid, type: 'PassIncomplete', a: qb.id, y: 0, label: 'incomplete pass' });
      if (fx.kicks) deepKicks(L, tid, ev, put, any, at.filter(e => e.i === i && e.n === 3).map(in1));
      if (fx.defs) deepDefPlays(L, tid, foeId, put, any);
    }
  }
  ev.sort((x, y) => x.q - y.q || x.s - y.s);
  const M = q => q * S.len, sc = (i, e) => at.filter(o => o.i === i && (o.q < e.q || (o.q === e.q && o.m * 60 <= e.s + 59))).reduce((n, o) => n + o.n, 0);
  const plays = ev.map((e, i) => { const left = (sp === 'nhl' && e.q >= S.parts ? 5 : S.len) * 60 - e.s, clk = sp === 'soccer' ? { timeRemainingMinutes: M(e.q) + Math.floor(e.s / 60) + 1, timeRemainingSeconds: 0, display: { clock: { period: `H${e.q + 1}`, time: `${M(e.q) + Math.floor(e.s / 60) + 1}'` } } } : { timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: left % 60, display: { clock: { period: sp === 'nhl' && e.q >= S.parts ? 'OT' : `${sp === 'nhl' ? 'P' : 'Q'}${e.q + 1}`, time: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` } } };
    return { id: +pg.id * 1000 + i + 1, gameId: pg.id, sport: sp, day: pg.day, sequence: i + 1, period: e.q + 1, ...clk, type: e.type, subType: e.sub || null, teamId: e.tid, primaryPlayerId: e.a, secondaryPlayerId: e.b ?? null, tertiaryPlayerId: e.c ?? null, quaternaryPlayerId: e.d ?? null, label: e.label, distance: e.y ?? null, ...(e.pts != null ? { points: e.pts } : {}), awayTeamScore: sc(0, e), homeTeamScore: sc(1, e), metadata: {},
      additionalInfo: sp === 'nhl' ? { nhlEventId: i + 1 } : sp === 'nfl' ? { dedupeKey: `genius_${i + 1}`, possessionTeamId: e.own ?? e.tid, noPlay: false, totalYardsGained: e.y < 0 ? 2 * e.y : e.y, ...(e.xp ? { extraPointDetail: e.xp } : {}), ...(e.ai || {}) } : { eventId: i + 1 } }; }); // (Real's totalYardsGained holds a loss twice)
  if (pg.so) { const R = [[], []]; for (const [n, t] of deepTries(fx, pg).entries()) { R[t.i].push({ scored: t.g }); const P = x => ({ id: x.id, firstName: x.firstName, lastName: x.lastName }), tid = t.i ? pg.homeTeamId : pg.awayTeamId; // (as Real sends them: a period of its own, the score left as it was)
    plays.push({ id: +pg.id * 1000 + 900 + n, gameId: pg.id, sport: sp, day: pg.day, sequence: 900 + n, period: S.parts + 2, timeRemainingMinutes: 0, timeRemainingSeconds: 0, display: { clock: { period: 'SO', time: ':00' } }, type: t.g ? 'ShootoutGoal' : t.m ? 'ShootoutMissedShot' : 'ShootoutShotOnGoal', subType: null, teamId: tid, primaryPlayerId: t.p.id, primaryPlayer: P(t.p), secondaryPlayerId: t.k.id, secondaryPlayer: P(t.k), label: t.g ? 'shootout goal' : 'shootout attempt', awayTeamScore: deepGoals(pg, false), homeTeamScore: deepGoals(pg, true), metadata: {}, additionalInfo: { shootoutIndex: n + 1, awayTeamShootoutResults: R[0].map(x => ({ ...x })), homeTeamShootoutResults: R[1].map(x => ({ ...x })) } }); } }
  return { game: { ...pg, period: sp === 'nhl' ? pg.period : S.parts }, plays: plays.reverse() };
}
/** (1.86.2, makeGame's `kicks`) a football side's kicks as Real's feed has them: a field goal is a play of its own that names the kicker first, three points where it went in ("41-yd FG"), none where it didn't ("Missed 41-yd FG"); an extra
 *  point is part of its touchdown, which names the kicker last and says how it went ("Extra point is good", "Extra point no good") */
function deepKicks(L, tid, ev, put, any, threes) {
  const x = L.find(z => z.p.position === 'K'); if (!x) return; const n = (k, i) => +String((x.sv.find(v => v[0] === k) || [0, '0/0'])[1]).split('/')[i] || 0, made = n('fg%', 0), y = k => 22 + (k * 11 + tid + ev.length) % 30;
  ev.filter(e => e.tid === tid && e.type === 'Touchdown').sort((a, b) => a.q - b.q || a.s - b.s).forEach((e, i) => { const ok = i < n('xp%', 0); e.c = x.p.id; e.xp = ok ? 'Extra point is good' : 'Extra point no good'; e.pts = ok ? 7 : 6; });
  for (let k = 0; k < n('fg%', 1); k++) put(k < made && threes[k] ? threes[k] : any(), { tid, type: 'FieldGoal', a: x.p.id, y: y(k), pts: k < made ? 3 : 0, label: `${k < made ? '' : 'Missed '}${y(k)}-yd FG` });
}
/** (1.87.1, makeGame's `defs`) a side's linebacker, cornerback and punter: their lines in Real's columns… */
function deepDefs(mine, r, out) {
  const n = (a, b) => Math.floor(a + r() * (b - a + 1)), L = Object.fromEntries(DEFS.map(k => [k, mine.find(p => p.position === k)])), def = (p, solo, sack, int, pd) => out.push({ p, min: 0, started: true, dnp: false, sv: [['solo', solo], ['ast', n(0, 4)], ['sack', sack], ['tfl', n(0, 2)], ['int', int], ['pd', pd + int], ['qbh', n(0, 2)], ['ff', 0]] });
  if (L.LB) def(L.LB, n(2, 9), [0, 0, 1, 1, 2][n(0, 4)], 0, n(0, 1)); if (L.CB) def(L.CB, n(1, 6), 0, r() < 0.25 ? 1 : 0, n(0, 3)); if (L.P) { const k = n(2, 7), P = Array.from({ length: k }, () => n(34, 58)); out.push({ p: L.P, min: 0, started: true, dnp: false, punts: P, sv: [['punt', k], ['puyds', P.reduce((a, x) => a + x, 0)], ['lng', Math.max(...P)]] }); }
}
/** …and their plays as Real's feed has them: a tackle is named on the other side's run (soloPlayerId), a sack and an interception name the defender first, a pass he broke up names him third (the receiver, the passer, then him), a punt its punter and how far it went */
function deepDefPlays(L, tid, foeId, put, any) {
  const m = k => foeId * 100 + k; for (const x of L) {
    if (x.punts) { for (const y of x.punts) put(any(), { tid, type: 'Punt', a: x.p.id, y, label: `${y}-yd punt` }); continue; } if (!DEFS.includes(x.p.position)) continue;
    for (let k = 0; k < svN(x, 'solo'); k++) put(any(), { tid: foeId, type: 'Rush', a: m(85), y: 1 + (k * 3) % 7, label: `${1 + (k * 3) % 7}-yd rush`, ai: { soloPlayerId: x.p.id } }); for (let k = 0; k < svN(x, 'sack'); k++) put(any(), { tid, own: foeId, type: 'Sack', a: x.p.id, b: m(86), y: -7, label: 'Sack' });
    for (let k = 0; k < svN(x, 'int'); k++) put(any(), { tid, own: foeId, type: 'PassIntercepted', a: x.p.id, b: m(86), y: 0, label: 'intercepted' }); for (let k = 0; k < svN(x, 'pd') - svN(x, 'int'); k++) put(any(), { tid: foeId, type: 'PassIncomplete', a: m(87), b: m(86), c: x.p.id, y: 0, label: 'incomplete pass' });
  }
}
/** (1.87.1, makeGame's `more`) what Real's plays say beside the counts: both sides' ids on each, a shot's xG, where a basket was made, an offensive rebound marked on the miss it came off, and a player's fouls on his running line ('7') at the next play that names him */
function deepMore(fx, pg, f) {
  const hoop = HOOP(fx.sport), P = f.plays.map(p => (/^(?:Goal|ShotOnGoal|ShotOffTarget)$/.test(p.type) || (hoop && p.type === 'FieldGoalMade') ? deepWhere(fx, pg, p) : { ...p, homeTeamId: pg.homeTeamId, awayTeamId: pg.awayTeamId }));
  if (hoop) for (const t of [fx.a, fx.h]) if (pg.awayTeamId === t.id || pg.homeTeamId === t.id) for (const x of deepLines(fx, pg, t)) { if (x.dnp) continue; const id = x.p.id, at = P.slice().reverse(), N = at.filter(p => p.primaryPlayerId === id || p.secondaryPlayerId === id), pf = svN(x, 'pf');
    N.filter(p => p.type === 'FieldGoalMissed' && p.secondaryPlayerId === id).slice(0, svN(x, 'oreb')).forEach(p => { p.additionalInfo = { ...p.additionalInfo, isOffensiveBoard: true }; p.teamId = t.id; }); N.forEach((p, j) => { p.metadata = { ...p.metadata, [id]: { ...((p.metadata || {})[id] || {}), 7: Array.from({ length: pf }, (_, k) => Math.floor((k + 0.5) * N.length / pf)).filter(k => k <= j).length } }; }); }
  return { ...f, plays: P };
}
/** …and a side's points in the paint, as its baskets' places add up */
const morePip = (fx, pg, id, sv) => (fx.more && HOOP(fx.sport) ? [...sv, ['pip', 2 * deepMore(fx, pg, deepFeed(fx, pg)).plays.filter(p => p.type === 'FieldGoalMade' && p.teamId === id && Math.min(p.additionalInfo.x, 100 - p.additionalInfo.x) * 0.94 <= 19 && Math.abs(p.additionalInfo.y / 2 - 25) <= 8).length]] : sv);
/** (makeGame's `defs`) a row's LNG as the game's plays have it: a runner's after his rushing yards, a catch's after his receiving ones, a kicker's after his field goals */
const LNG = new Map();
function deepLng(fx, pg, x) {
  if (fx.more && fx.sport === 'soccer' && !x.dnp) return [...x.sv, ['xG', deepMore(fx, pg, deepFeed(fx, pg)).plays.filter(p => p.primaryPlayerId === x.p.id).reduce((t, p) => t + +(((p.additionalInfo.expectedValues || [])[0] || {}).value || 0), 0).toFixed(2)]]; if (!fx.defs || x.dnp || x.punts || fx.pieces) return x.sv; const k = `${fx.id}|${pg.id}`; if (!LNG.has(k)) LNG.set(k, deepFeed(fx, pg, true).plays); const of = f => LNG.get(k).filter(p => p.primaryPlayerId === x.p.id && f(p)).reduce((m, p) => Math.max(m, p.distance), 0), T = t => p => p.type === t || p.subType === t, W = { ruyds: T('Rush'), reyds: T('PassCompleted'), 'fg%': p => p.type === 'FieldGoal' && p.points > 0 }; let on = null;
  return x.sv.map(([l, v]) => { if (W[l]) on = l; return l === 'lng' && on ? [l, of(W[on])] : [l, v]; });
}
/** (makeGame's `whole`) a past game's feed as full as Real's: basketball's missed shots, rebounds, steals, blocks and turnovers and the NHL's shots wide, each player's running line on every play that names them, and who they are, one of them listed out */
function deepWhole(fx, pg, f) {
  const sp = fx.sport, S = fx.S, hoop = HOOP(sp), r = rng(+pg.id * 41 + 9), P = f.plays.slice().reverse().map(p => ({ ...p, metadata: { ...p.metadata } })), len = S.len * 60, ex = [];
  const add = (type, tid, a, b, o = {}) => { const q = Math.floor(r() * S.parts), left = 1 + Math.floor(r() * (len - 2)); ex.push({ id: +pg.id * 1000 + 600 + ex.length, gameId: pg.id, sport: sp, day: pg.day, period: q + 1, timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: left % 60, display: { clock: { period: `${hoop ? (S.parts === 2 ? 'H' : 'Q') : 'P'}${q + 1}`, time: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` } }, type, teamId: tid, primaryPlayerId: a, secondaryPlayerId: b ?? null, label: '', distance: 12, metadata: {}, additionalInfo: hoop ? { nbaGameEventId: 600 + ex.length } : { nhlEventId: 600 + ex.length }, ...o }); };
  for (const t of [fx.a, fx.h]) { if (pg.awayTeamId !== t.id && pg.homeTeamId !== t.id) continue; const foe = t.id === pg.awayTeamId ? pg.homeTeamId : pg.awayTeamId; for (const x of deepLines(fx, pg, t)) { if (x.dnp) continue; const n = (k, i = 0) => +String((x.sv.find(v => v[0] === k) || [0, '0'])[1]).split('/')[i] || 0;
    if (hoop) { const m3 = n('3fg', 1) - n('3fg'), m2 = n('fg', 1) - n('fg') - m3; for (let i = 0; i < m3; i++) add('FieldGoalMissed', t.id, x.p.id, null, { label: "25' three", distance: 25 }); for (let i = 0; i < m2; i++) add('FieldGoalMissed', t.id, x.p.id, null, { label: "12' jumper" }); for (let i = 0; i < n('reb'); i++) add('FieldGoalMissed', foe, [fx.a.id, fx.h.id].includes(foe) ? null : foe * 100 + 80, x.p.id, { label: "12' jumper" }); for (let i = 0; i < n('stl'); i++) add('Steal', t.id, x.p.id); for (let i = 0; i < n('blk'); i++) add('Block', t.id, x.p.id); for (let i = 0; i < n('to'); i++) add('Turnover', t.id, x.p.id); }
    else if (sp === 'nhl' && x.p.position !== 'G') for (let i = Math.floor(r() * 3); i > 0; i--) add('MissedShot', t.id, x.p.id); } }
  const at = p => p.period * 1e4 + len - p.timeRemainingMinutes * 60 - p.timeRemainingSeconds, A = [...P, ...ex].map((p, i) => [p, i]).sort((x, y) => at(x[0]) - at(y[0]) || x[1] - y[1]).map(x => x[0]), who = new Map(fx.players.map(p => [p.id, p])), L = {}, sick = fx.players.filter(p => p.position !== 'G')[1]; let sc = [0, 0];
  A.forEach((p, i) => { p.sequence = i + 1; if (p.awayTeamScore == null) [p.awayTeamScore, p.homeTeamScore] = sc; else sc = [p.awayTeamScore, p.homeTeamScore]; const a = p.primaryPlayerId, b = p.secondaryPlayerId, up = (id, o) => { if (!who.has(id)) return; const l = (L[id] ||= {}); for (const [k, v] of Object.entries(o)) l[k] = (l[k] || 0) + v; };
    if (hoop) { const th = p.distance > 22 ? 1 : 0; if (p.type === 'FieldGoalMade') { up(a, { 1: 2 + th, 19: 1, 20: 1, 21: th, 22: th }); if (b) up(b, { 2: 1 }); } else if (p.type === 'FieldGoalMissed') { up(a, { 19: 1, 22: th }); if (b) up(b, { 3: 1 }); } else if (p.type === 'FreeThrows') up(a, { 1: +String(p.metadata.fts).split('/')[0] }); else up(a, { Steal: { 4: 1 }, Block: { 5: 1 }, Turnover: { 6: 1 } }[p.type] || {}); }
    else if (sp === 'nhl') { if (p.type === 'Goal' || p.type === 'ShotOnGoal') up(a, { 11: 1, 64: 0 }); if (p.type === 'MissedShot') up(a, { 11: 0, 64: 1 }); }
    for (const id of [a, b]) if (who.has(id) && L[id]) p.metadata[id] = { ...(p.metadata[id] || {}), ...L[id] };
    for (const [k, id] of [['primaryPlayer', a], ['secondaryPlayer', b]]) { const w = who.get(id); if (w) p[k] = { id, firstName: w.firstName, lastName: w.lastName, injuryStatus: w === sick ? 'Out' : null }; } });
  return { ...f, plays: A.reverse() };
}
/** (1.77.0) where on the floor, the ice, the pitch or the field a play of his own happened, in Real's fields (the Pictures page): the end he attacks turns
 *  with the periods, as on Real; every place its own dice, from the play's id, and at the distance the play says */
function deepWhere(fx, pg, x) {
  if (GRID(fx.sport) && fx.pieces) return x;
  const sp = fx.sport, r = rng(+x.id * 31 + 7), S = fx.S, swap = (x.period + (x.teamId === pg.homeTeamId ? 1 : 0)) % 2 === 0, ids = { homeTeamId: pg.homeTeamId, awayTeamId: pg.awayTeamId }, info = o => ({ ...x, ...ids, additionalInfo: { ...x.additionalInfo, ...o } }), f1 = v => +v.toFixed(1), bell = () => (r() + r() + r()) / 1.5 - 1; for (let i = 0; i < 3; i++) r();
  if (HOOP(sp)) { if (x.type !== 'FieldGoalMade') return info({ x: null, y: null }); const d = x.distance, th = (d > 20 ? bell() * 1.25 : (r() - 0.5) * 2.6), si = d * Math.sin(th), ac = 25 + (Math.abs(si) > 22 ? Math.sign(si) * 22.2 : si), up = 5.25 + Math.sqrt(Math.max(0, d * d - (ac - 25) ** 2)); // (feet out from the baseline, feet across)
    return info(swap ? { x: f1((94 - up) / 0.94), y: f1(ac * 2) } : { x: f1(up / 0.94), y: f1((50 - ac) * 2) }); }
  if (sp === 'nhl') { if (x.type !== 'Goal' && x.type !== 'ShotOnGoal') return info({}); const g = x.type === 'Goal', d = Math.round(g ? 7 + 26 * r() * r() + 6 * r() : 9 + 45 * r() ** 1.4), th = bell() * 0.95, X = 89 - d * Math.cos(th), Y = d * Math.sin(th), pp = r() < 0.24, how = (d < 16 ? ['tip-in', 'backhand', 'wrist shot', 'snap shot', 'wrist shot'] : ['wrist shot', 'snap shot', 'wrist shot', 'slap shot', 'snap shot'])[Math.floor(r() * 5)]; return { ...info({ x: Math.round(swap ? -X : X), y: Math.round(swap ? -Y : Y) }), distance: d, label: `${d}' ${pp ? 'power-play ' : ''}${how}${g ? '' : ' shot on goal'}` }; }
  if (sp === 'soccer') { if (!/^(?:Goal|ShotOnGoal|ShotOffTarget)$/.test(x.type)) return info({}); const g = x.type === 'Goal', on = g || x.type === 'ShotOnGoal', d = 4 + 24 * r() ** (g ? 2 : 1.2), th = bell() * 0.9, X = 100 - d * Math.cos(th) / 1.05, Y = 50 + d * Math.sin(th) / 0.68, over = r() < 0.45, xg = Math.max(0.02, Math.min(0.78, 0.62 * Math.exp(-d / 11) + 0.05 * r())), by = r() < 0.7 ? { x: f1(X - 6 - 20 * r()), y: f1(Math.max(4, Math.min(96, 50 + (r() - 0.5) * 84))), type: 'Pass', teamId: x.teamId, playerId: x.primaryPlayerId + 1 } : null;
    return info({ x: f1(X), y: f1(Y), shotY: f1(on ? 45.8 + 8.4 * r() : over ? 44 + 12 * r() : r() < 0.5 ? 39 + 5.5 * r() : 55.5 + 5.5 * r()), shotZ: f1(on ? 2 + 32 * r() : over ? 41 + 25 * r() : 3 + 30 * r()), expectedValues: [{ value: xg.toFixed(4), statType: 23 }], buildUp: [...(by ? [by] : []), { x: f1(X), y: f1(Y), type: x.type, teamId: x.teamId, playerId: x.primaryPlayerId }] }); }
  if (sp === 'nfl') { if (x.additionalInfo.noPlay) return info({}); const y = Math.max(0, x.distance || 0), td = x.type === 'Touchdown', yte = td ? Math.max(1, y) : Math.min(98, y + 2 + Math.floor((84 - Math.min(80, y)) * r())), down = td && yte < 5 ? 1 + Math.floor(r() * 3) : [1, 1, 1, 2, 2, 2, 3, 3, 4][Math.floor(r() * 9)], tg = Math.min(yte, down === 1 ? 10 : 1 + Math.floor(r() * 11)); return info({ yardsToEndzone: yte, down, distanceToGo: tg, fieldLocation: x.type === 'Rush' || x.subType === 'Rush' ? null : ['left', 'middle', 'right'][Math.floor(r() * 3)] }); }
  return info({});
}
/** (1.77.0) how far ahead each side of a finished game got, the clock then, and the times the lead changed hands, as a side's season page gives its newest twenty */
function deepLead(fx, pg) {
  const S = fx.S, L = HOOP(fx.sport) ? deepFrames(fx, pg).scrubFrames.map((f, m) => ({ m, a: f.awayScore, h: f.homeScore })) : (() => { let a = 0, h = 0; return deepScores(fx, pg).sort((x, y) => x.q - y.q || x.m - y.m).map(e => { if (e.i) h += e.n; else a += e.n; return { m: e.q * S.len + e.m, a, h }; }); })();
  let A = 0, H = 0, am = 0, hm = 0, last = 0, ch = 0; for (const f of L) { const d = f.a - f.h; if (d > A) { A = d; am = f.m; } if (-d > H) { H = -d; hm = f.m; } if (d && last && Math.sign(d) !== last) ch++; if (d) last = Math.sign(d); }
  const at = m => { if (fx.sport === 'soccer') return ` ${m}'`; const q = Math.min(S.parts, Math.max(0, Math.ceil(m / S.len) - 1)), ot = q >= S.parts, left = (q + 1) * S.len - m - (ot ? S.len - 5 : 0), s = (m * 37) % 60; return `${left > 0 ? left - 1 : 0}:${String(left > 0 ? s : 0).padStart(2, '0')} ${ot ? 'OT' : `${fx.sport === 'nhl' ? 'P' : S.parts === 2 ? 'H' : 'Q'}${q + 1}`}`; };
  return { largestLead: A || H ? { awayLead: A || null, homeLead: H || null, awayDisplay: A ? at(am) : null, homeDisplay: H ? at(hm) : null } : null, leadChanges: ch };
}
/** (1.73.0) a deep player's own plays, newest first, over both seasons, as Real's `/plays/recent` gives them: the plays he is named first in — his
 *  baskets, shots, catches, runs, never another's that he had a part in, nor a run for a loss — from a day back (`beforeDay`), `limit` at most */
function deepOwn(fx, p, q) {
  const t = [fx.a, fx.h].find(x => x.id === p.teamId), lim = Math.min(1000, +q.get('limit') || 20), day = q.get('beforeDay') || '9999', out = [];
  for (const pg of [...deepPast(fx, t), ...deepPast(fx, t, true), ...(fx.old ? deepPast(fx, t, 2) : [])]) { if (out.length >= lim) break; if (pg.day > day) continue; for (const x of deepFeed(fx, pg, true).plays) if (x.primaryPlayerId === p.id && !(x.type === 'FieldGoal' && !x.points) /* (1.86.2: nor a field goal he missed) */ && !/^Pass(?:Incomplete|Intercepted)$/.test(x.type) /* (1.77.0: as Real — its list of a passer holds the plays he made himself) */ && !(x.type === 'Rush' && x.distance < 0) && !(x.type === 'Faceoff' && x.sequence % 3) && out.length < lim) out.push({ ...deepWhere(fx, pg, x), gameId: pg.id, day: pg.day, sport: fx.sport }); }
  for (const d of fx.dips || []) if (d.pid === p.id) for (const [gid, v] of d.all) { const L = out.filter(x => x.gameId === gid && x.metadata && x.metadata[p.id]), n = L.length; L.forEach((x, i) => { x.metadata = { ...x.metadata, [p.id]: { ...x.metadata[p.id], [d.key]: gid === d.gid && (i === 1 || i === 2) ? v + 1 : i ? Math.min(v, Math.round((v + 1) * (n - i) / n)) : v } }; }); } /* (1.91.0: his line of that count on every play, as Real writes it; one more on two late ones of the game it was taken back in) */
  return { plays: out };
}
/** (1.91.0) Counts a scorer took back, for a deep player: two of the newest ten games that ended on one same number of `label`; in one the player's running line had one more on two late plays (as Real's own plays keep it), the other this browser saw changed after the final → { line: half over that number, store: what the panel keeps of the second }. */
function deepDips(fx, p, label = 'reb', key = '3') {
  const R = deepLog(fx, p, 2026).playerBoxScores.filter(r => !r.didNotPlay).slice(0, 10).map(r => [r, +String((r.statValues.find(v => v.label === label) || {}).value).split('/')[0]]), by = new Map(); for (const x of R) by.set(x[1], [...(by.get(x[1]) || []), x[0]]); const [v, G] = [...by].filter(x => x[1].length > 1).sort((a, b) => b[0] - a[0])[0] || [R[0][1], [R[0][0], R[1][0]]];
  fx.dips = [{ pid: p.id, gid: G[0].gameId, key, all: deepLog(fx, p, 2026).playerBoxScores.concat(deepLog(fx, p, 2025).playerBoxScores).filter(r => !r.didNotPlay).map(r => [r.gameId, +String((r.statValues.find(y => y.label === label) || {}).value).split('/')[0] || 0]) }]; const t = Date.parse(G[1].dateTime); return { line: v + 0.5, gids: G.map(g => g.gameId), store: { v: 1, g: { [`${fx.sport}:${G[1].gameId}`]: { t, K: [G[1].awayTeam.key, G[1].homeTeam.key], f: t + 9e6, p: { [p.id]: { n: `${p.firstName} ${p.lastName}`, d: String(p.teamId), c: [[label, String(v + 1), String(v), t + 13e6, '', 1]] } } } } } };
}
/** a deep player's card, and his season's game log (limit= asked: the explorer's read — the briefing's own read stays as it was) */
function deepCard(fx, p) {
  const t = [fx.a, fx.h].find(x => x.id === p.teamId);
  return { player: { id: p.id, firstName: p.firstName, lastName: p.lastName, position: p.position, teamId: p.teamId, injuryStatus: p.injuryStatus || null, rankings: { primaryRanking: p.primaryRanking } }, team: T3(t), seasonInfo: fx.old && /^(?:nba|nhl)$/.test(fx.sport) ? [2026, 2025, 2024].map(id => ({ id, label: `${id}-${String(id + 1).slice(2)}` })) /* (Real's own names) */ : [{ id: 2026 }, { id: 2025 }, ...(fx.old ? [{ id: 2024 }] : [])], currentSeason: 2026 };
}
function deepLog(fx, p, season) {
  const t = [fx.a, fx.h].find(x => x.id === p.teamId), last = deepAge(season), rows = [];
  for (const pg of deepPast(fx, t, last)) {
    const x = deepLines(fx, pg, t).find(y => y.p.id === p.id); if (!x || (fx.sport === 'nfl' && !last && p.position === 'TE' && [3, 4, 5].includes(deepPast(fx, t, false).findIndex(g => g.id === pg.id)))) continue;
    const home = pg.homeTeamId === t.id, us = home ? pg.homeTeamScore : pg.awayTeamScore, them = home ? pg.awayTeamScore : pg.homeTeamScore;
    rows.push({ playerId: p.id, gameId: pg.id, day: pg.day, dateTime: pg.dateTime, season: pg.season, seasonType: pg.post ? 'postseason' : 'regularseason', gameStatus: 'final', gameResultLabel: us > them ? 'W' : us < them ? 'L' : 'D',
      homeTeamScore: pg.homeTeamScore, awayTeamScore: pg.awayTeamScore, teamId: t.id, homeTeamId: pg.homeTeamId, awayTeamId: pg.awayTeamId, opponentTeamId: home ? pg.awayTeamId : pg.homeTeamId,
      homeTeam: pg.homeTeam, awayTeam: pg.awayTeam, didNotPlay: x.dnp, ...(x.sat ? { played: true, injuryStatus: 'Out' } : {}), minutes: x.sec != null ? Math.floor(x.sec / 60) : x.min, seconds: x.sec != null ? x.sec % 60 : 0, started: x.started, position: p.position, statValues: svOf(deepLng(fx, pg, x)) });
  }
  return { playerBoxScores: rows, statsInfo: { season: 2026 - last, ...(fx.sport === 'nba' ? deepRanks(rows, p, last) : {}) } };
}
/** (1.75.0) an NBA player's season as Real sums it up under his log: his averages with their place in the league (made up from the average alone: a league's usual best and an average man's), and an award for the best scorers */
function deepRanks(rows, p, last) {
  const R = rows.filter(r => !r.didNotPlay && r.seasonType !== 'postseason'), v = (r, k) => { const x = (r.statValues || []).find(y => y && (y.label || y[0]) === k); return parseFloat(x ? (x.value ?? x[1]) : 0) || 0; }, TOP = { pts: [33, 8], reb: [13, 3.5], ast: [11, 2], stl: [2.1, 0.7], blk: [3, 0.4], '3fg': [4.6, 1.1] };
  const stats = Object.entries(TOP).map(([label, [hi, mid]]) => { const t = R.reduce((a, r) => a + v(r, label), 0), a = t / (R.length || 1); return { label, value: a.toFixed(1), rank: Math.max(1, Math.round(1 + 200 * Math.max(0, (hi - a) / (hi - mid)) ** 2)), totalValue: String(Math.round(t)) }; });
  return { sport: 'nba', total: 420, buckets: [{ id: 'regularseason', games: R.length, stats }], ...(!last && +stats[0].value >= 27 ? { awardDisplays: [{ key: 'as', label: 'All-Star' }] } : {}), id: p.id };
}
/** a deep side's schedule (sections by month, the finals with their score, tonight's game and one after it to come) */
function deepSchedule(fx, team, season) {
  const last = deepAge(season), list = deepPast(fx, team, last).slice().reverse(), by = new Map(), rec = { all: [0, 0, 0, 0], home: [0, 0, 0, 0], away: [0, 0, 0, 0] };
  const ym = t => nyDay(t).slice(0, 7), lab = t => new Date(t).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric' });
  const post = []; // (1.73.0: the playoffs' games, inside their series' item)
  const put = (t, it, po) => { if (po) { post.push(it); return; } const k = ym(t); if (!by.has(k)) by.set(k, []); by.get(k).push(it); };
  for (const pg of list) {
    const home = pg.homeTeamId === team.id, us = home ? pg.homeTeamScore : pg.awayTeamScore, them = home ? pg.awayTeamScore : pg.homeTeamScore, oc = us > them ? 'W' : us < them ? 'L' : 'D';
    for (const k of ['all', home ? 'home' : 'away']) rec[k][oc === 'W' ? 0 : oc === 'L' ? (fx.sport === 'nhl' && !pg.post && (pg.ot || pg.so) ? 3 : 1) : 2]++;
    put(Date.parse(pg.dateTime), { type: 'game', gameId: pg.id, status: 'final', outcome: oc, scoreLabel: `${us}-${them}`, opponent: T3(home ? pg.awayTeam : pg.homeTeam), venueLabel: home ? 'vs' : '@', dateLabel: lab(Date.parse(pg.dateTime)), ...(pg.ot || pg.so ? { qualifierLabel: pg.so ? 'SO' : 'OT' } : {}), ...(pg.post ? { seriesGameLabel: `G${post.length + 1}` } : {}), ...(fx.mls ? { competitionLabel: pg.id % 6 === 1 ? 'USOC' : 'MLS' } : {}) }, pg.post);
  }
  if (!last) {
    const other = team.id === fx.a.id ? fx.h : fx.a, home = team.id === fx.h.id, opp = deepOpps(fx)[team.id % 3];
    put(fx.T0, { type: 'game', gameId: fx.id, status: 'scheduled', opponent: T3(other), venueLabel: home ? 'vs' : '@', dateTime: new Date(fx.T0).toISOString(), dateLabel: lab(fx.T0) });
    put(fx.T0 + 2.5 * 864e5, { type: 'game', gameId: fx.id + 7, status: 'scheduled', opponent: T3(opp), venueLabel: '@', dateTime: new Date(fx.T0 + 2.5 * 864e5).toISOString(), dateLabel: lab(fx.T0 + 2.5 * 864e5) });
    const O = deepOpps(fx), D = fx.sport === 'soccer' ? [7, 10, 14] : /^(?:nfl|ncaaf)$/.test(fx.sport) ? [9.5, 16.5, 23.5] : [3.5, 6, 7, 10]; // (1.81.0: what the schedule's sheet lists as coming, a back-to-back among them)
    D.forEach((x, i) => { const t = fx.T0 + x * 864e5, o = O[(team.id + i + 1) % O.length]; put(t, { type: 'game', gameId: fx.id + 8 + i, status: 'scheduled', opponent: T3(o), venueLabel: i % 2 ? '@' : 'vs', dateTime: new Date(t).toISOString(), dateLabel: lab(t) }); });
  }
  const recTxt = a => (fx.sport === 'soccer' ? `${a[0]}-${a[2]}-${a[1]}` : `${a[0]}-${a[1]}${fx.sport === 'nhl' ? `-${a[3]}` : ''}`); // (1.75.0: hockey's three, as Real writes them)
  return { schedule: { season: 2026 - last, summary: { stats: [{ id: 'overall', value: recTxt(rec.all) }, { id: 'home', value: recTxt(rec.home) }, { id: 'away', value: recTxt(rec.away) }] },
    sections: [...by.entries()].map(([k, items]) => ({ id: k, title: new Date(`${k}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), items }))
      .concat(post.length ? [{ id: `postseason-${post[0].gameId}`, title: 'Playoffs', items: [{ type: 'series', id: `series-${post[0].gameId}`, sport: fx.sport, venueLabel: post[0].venueLabel, opponent: post[0].opponent, resultLabel: `${post.filter(x => x.outcome === 'W').length > post.length / 2 ? 'Won' : 'Lost'} ${post.filter(x => x.outcome === 'W').length}-${post.filter(x => x.outcome === 'L').length}`, items: post }] }] : []) } };
}
/** a deep side's season feed: its games and its season's numbers with ranks (never a line or a price) */
/** a past game's own total and the home side's spread, as Real's season feed keeps them of a finished game (numbers only, made up; soccer, hockey and baseball have no spread; none in the play-offs): near what such a game comes to, now and then the very number it came to */
const LINE_AT = { nba: [226, 12, 0.3], wnba: [171, 10, 0.3], ncaam: [153, 12, 0.3], ncaaw: [138, 14, 0.3], nfl: [48, 6, 0.3], ncaaf: [52, 9, 0.3], nhl: [6, 0.8, 0.1], soccer: [2.7, 0.7, 0.1], mlb: [8.4, 1.2, 0.1] };
function lineOf(sport, g) {
  const L = LINE_AT[sport]; if (!L || g.post) return { overUnder: null, pointSpread: null };
  const r = rng(+g.id * 31 + 7), tot = g.homeTeamScore + g.awayTeamScore, mar = g.homeTeamScore - g.awayTeamScore, h = x => Math.round(x * 2) / 2, push = +g.id % 13 === 4, T = push ? tot : h(L[0] + (tot - L[0]) * L[2] + (r() - 0.5) * L[1]);
  const S = /^(?:nba|wnba|ncaam|ncaaw|nfl|ncaaf)$/.test(sport) ? -h(mar * 0.3 + (r() - 0.35) * (sport === 'nfl' ? 9 : 12)) || 0 : null, col = S && /^ncaa[mw]$/.test(sport); // (college basketball: Real names the side that gives the points, and now and then the row's own sign is the other way round)
  return { overUnder: Math.max(sport === 'soccer' ? 1.5 : 1, T), pointSpread: col && +g.id % 9 === 2 ? -S : S, ...(col ? { spreadTeamId: S < 0 ? g.homeTeamId : g.awayTeamId } : {}) };
}
/** (1.77.0) a game made with `clash: true`: the rows of its two sides that meet at the ends of the league's ranks, in place of their own (made up, like every number here), and what Real says beside them: the league's size, the games, soccer's league */
const CLASH = { nba: [{ 'Points per game': ['121.4', 2], '3-pointer %': ['35.9', 16], 'Points allowed per game': ['113.2', 14], '3-pointer % allowed': ['36.6', 19], 'Rebounds per game': ['47.3', 1] }, { 'Points per game': ['112.0', 21], '3-pointer %': ['36.1', 15], 'Points allowed per game': ['121.9', 30], '3-pointer % allowed': ['37.0', 22], 'Rebounds per game': ['40.2', 28] }],
  nhl: [{ 'Goals per game': ['3.2', 14], 'Power play %': ['29.6', 2], 'Penalty kill %': ['80.1', 15], 'Goals allowed per game': ['2.3', 1] }, { 'Goals per game': ['3.8', 2], 'Power play %': ['20.2', 18], 'Penalty kill %': ['71.3', 31], 'Goals allowed per game': ['3.1', 19] }],
  nfl: [{ 'Points per game': ['24.4', 11], 'Passing yards per game': ['221.0', 17], 'Rushing yards per game': ['152.6', 2], 'Points allowed per game': ['21.0', 12], 'Passing yards allowed per game': ['215.5', 14], 'Rushing yards allowed per game': ['112.0', 13] }, { 'Points per game': ['20.1', 24], 'Passing yards per game': ['240.8', 8], 'Rushing yards per game': ['101.4', 25], 'Points allowed per game': ['24.9', 23], 'Passing yards allowed per game': ['228.1', 19], 'Rushing yards allowed per game': ['148.3', 32] }],
  soccer: [{ Goals: ['38', 2], 'Expected goals': ['36.10', 1], Corners: ['88', 7], 'Goals conceded': ['19', 6], 'Expected goals allowed': ['20.41', 7] }, { Goals: ['17', 16], 'Expected goals': ['18.02', 15], Corners: ['61', 13], 'Goals conceded': ['41', 20], 'Expected goals allowed': ['35.80', 18] }],
  ncaam: [{ 'Points per game': ['88.2', 9], 'Rebounds per game': ['38.8', 60], 'Points allowed per game': ['69.9', 122] }, { 'Points per game': ['71.4', 251], 'Rebounds per game': ['33.0', 214], 'Points allowed per game': ['81.6', 347] }] };
const clashStats = (fx, team, games) => { const R = CLASH[fx.sport][team.id === fx.a.id ? 0 : 1], L = Object.entries(R).map(([label, [value, rank]]) => ({ label, displayLabel: label, value, rank })), def = x => /allowed|conceded/.test(x.label); return { total: { nba: 30, nhl: 32, nfl: 32, soccer: 20 }[fx.sport] || 100, games: games.length, ...(fx.sport === 'soccer' ? { conference: 'EPL' } : {}), stats: { Offense: L.filter(x => !def(x)), Defense: L.filter(def) } }; };
function deepTeamFeed(fx, team, season) {
  const games = deepPast(fx, team, deepAge(season)), n = games.length || 1, sum = (f) => games.reduce((s, pg) => s + f(pg), 0) / n;
  const own = pg => (pg.homeTeamId === team.id ? pg.homeTeamScore : pg.awayTeamScore), opp = pg => (pg.homeTeamId === team.id ? pg.awayTeamScore : pg.homeTeamScore);
  const box = (pg, id, lab) => { const v = (deepTeamBox(fx, pg, id).find(x => x[0] === lab) || [])[1]; return String(v ?? 0).includes('/') ? String(v).split('/').map(Number) : +v || 0; };
  const pct = (lab, mine = true) => { let m = 0, a = 0; for (const pg of games) { const v = box(pg, mine ? team.id : (pg.homeTeamId === team.id ? pg.awayTeamId : pg.homeTeamId), lab); if (Array.isArray(v)) { m += v[0]; a += v[1]; } } return a ? (100 * m / a).toFixed(1) : '0.0'; };
  // (a rank that goes with its number — 1.71.2's matchup says which way a rank runs from the two sides' own: a league's usual low and high a row; the defence's and turnovers from the fewest)
  const f1 = v => v.toFixed(1), LG = { Points: fx.sport === 'ncaam' ? [66, 84] : fx.sport === 'wnba' ? [74, 91] : [104, 122], 'Field goal %': [43, 50], '3-point %': [32, 40], Rebounds: [39, 48], Assists: [21, 30], Turnovers: [5, 17, 1] /* (wide: both sides' stood first) */, 'Opponent points': fx.sport === 'nfl' ? [15, 30, 1] : fx.sport === 'ncaam' ? [64, 82, 1] : fx.sport === 'wnba' ? [74, 91, 1] : [104, 122, 1], 'Opponent FG %': [43, 50, 1], 'Opponent 3-point %': [32, 40, 1], Steals: [6, 10], Blocks: [3.5, 7],
    'Points per game': [15, 30], 'Passing yards per game': [170, 280], 'Rushing yards per game': [85, 150], 'Opponent passing yards': [170, 280, 1], Goals: fx.sport === 'soccer' ? [0.7, 2.3] : [2.4, 3.9], 'Shots on goal': [25, 34], 'Power play %': [14, 28], 'Goals against': [2.4, 3.9, 1], 'Penalty kill %': [72, 87], Hits: [15, 28], 'Shots on target': [3, 6.5], Corners: [3.5, 7], 'Goals conceded': [0.7, 2.3, 1], 'Clean sheets': [2, 14] };
  const rk = (label, value) => { const [lo, hi, low] = LG[label] || [0, 1], f = Math.max(0, Math.min(1, (+value - lo) / (hi - lo))); return 1 + Math.round(29 * (low ? f : 1 - f)); };
  const S = HOOP(fx.sport) ? { Offense: [['Points', f1(sum(own))], ['Field goal %', pct('fg')], ['3-point %', pct('3fg')], ['Rebounds', f1(sum(pg => box(pg, team.id, 'reb')))], ['Assists', f1(sum(pg => box(pg, team.id, 'ast')))], ['Turnovers', f1(sum(pg => box(pg, team.id, 'to')))]],
    Defense: [['Opponent points', f1(sum(opp))], ['Opponent FG %', pct('fg', false)], ['Opponent 3-point %', pct('3fg', false)], ['Steals', f1(sum(pg => box(pg, team.id, 'stl')))], ['Blocks', f1(sum(pg => box(pg, team.id, 'blk')))]] }
    : fx.sport === 'nfl' ? { Offense: [['Points per game', f1(sum(own))], ['Passing yards per game', f1(sum(pg => box(pg, team.id, 'pyds')))], ['Rushing yards per game', f1(sum(pg => box(pg, team.id, 'ruyds')))]], Defense: [['Opponent points', f1(sum(opp))], ['Opponent passing yards', f1(sum(pg => box(pg, pg.homeTeamId === team.id ? pg.awayTeamId : pg.homeTeamId, 'pyds')))]] } // (1.71.3)
    : fx.sport === 'nhl' ? { Offense: [['Goals', f1(sum(own))], ['Shots on goal', f1(sum(pg => box(pg, team.id, 'sog')))], ['Power play %', '21.4']], Defense: [['Goals against', f1(sum(opp))], ['Penalty kill %', '79.8'], ['Hits', f1(sum(pg => box(pg, team.id, 'hits')))]] }
      : { Offense: [['Goals', f1(sum(own))], ['Shots on target', f1(sum(pg => box(pg, team.id, 'sot')))], ['Corners', f1(sum(pg => box(pg, team.id, 'cor')))]], Defense: [['Goals conceded', f1(sum(opp))], ['Clean sheets', String(games.filter(pg => opp(pg) === 0).length)]] };
  const stats = Object.fromEntries(Object.entries(S).map(([c, L]) => [c, L.map(([label, value]) => ({ label, displayLabel: label, value, rank: rk(label, value) }))]));
  const top = new Set([...games].sort((a, b) => Date.parse(b.dateTime) - Date.parse(a.dateTime)).slice(0, 20)); // (1.77.0: Real sums the leads up for the newest twenty)
  return { games: games.map(g => (top.has(g) ? { ...g, seasonType: g.post ? 'postseason' : 'regularseason', ...lineOf(fx.sport, g), ...deepLead(fx, g) } : g)), statsInfo: { season: 2026 - deepAge(season), stats, ...(fx.clash && CLASH[fx.sport] && !deepAge(season) ? clashStats(fx, team, games) : {}) } }; // (the newest twenty with the lines they had and the leads each side got to, as Real sends them)
}
/** a deep side's team box game by game (Real's /teamstretch feed) */
function deepStretch(fx, team, season) {
  return { teamBoxScores: deepPast(fx, team, deepAge(season)).map(pg => ({ gameId: pg.id, seasonType: 'regular', teamId: team.id, statValues: svOf(morePip(fx, pg, team.id, deepTeamBox(fx, pg, team.id))), ...(fx.sport === 'soccer' ? { lineup: Object.fromEntries(fx.players.filter(p => p.teamId === team.id).filter((p, i) => (roleNew(fx, pg, team) ? i !== 10 && i < 12 : i < 11)).map((p, i) => [i + 1, p.id])), formationUsed: '433' } : {}) })) };
}
/* ---- (1.71.3) three who play alone — a golfer, a tennis player, a fighter —, opened from the recent lookups: their card and season (a fighter: his
 *  fights, a career's), answered only beside a deep game. The tournaments' names are golf's own (the page shortens them); every result is made up. */
const SOLO = { golf: { id: 9601, n: 'Anders Lindqvist', key: 'SWE' }, tennis: { id: 9602, n: 'Marek Holub', key: 'CZE' }, ufc: { id: 9603, n: 'Dario Fenwick', key: 'FEN' }, mlb: { id: 9604, n: 'Cole Barrett', key: 'HBR', tid: 9694 }, mlbP: { id: 9605, n: 'Reid Ansley', key: 'HBR', tid: 9694 }, mlbT: { id: 9694, n: 'Harbor Gulls', key: 'HBR', tid: 9694 } }; // (1.75.0: a batter, a pitcher and their side)
const soloDay = (T0, days) => nyDay(T0 - days * 864e5);
/** (1.77.0) a tournament's card as Real gives it: each hole's strokes against par over the whole week, the eighteen of them adding up to his score */
function golfCard(par, rounds, i) {
  const r = rng(700 + i * 13), ease = [0, 0.3, -0.4, 0.1, 0.5, 0, 0.6, -0.1, 0.1, 0.2, -0.7, 0, 0.6, -0.2, 0.1, 0.4, -0.3, 0.5], H = ease.map(e => -Math.round((e + (r() - 0.5) * 1.5) * rounds / 2.4)); let d = par - H.reduce((a, b) => a + b, 0);
  while (d) { const k = Math.floor(r() * 18); if (Math.abs(H[k] + Math.sign(d)) <= rounds) { H[k] += Math.sign(d); d -= Math.sign(d); } }
  const nine = o => ({ holes: H.slice(o, o + 9).map((v, k) => ({ par: 4 * rounds, isRed: v > 0, isGreen: v < 0, score: v > 0 ? `+${v}` : v === 0 ? 'E' : v, holeNumber: o + k + 1 })) }); return { score: null, firstNine: nine(0), secondNine: nine(9) };
}
function golfRows(T0) {
  const EV = [['The Genesis Invitational', 'T12'], ['WM Phoenix Open', 'T31'], ['THE PLAYERS Championship', 'CUT'], ['Masters Tournament', 'T7'], ['RBC Heritage', 'T18'], ['PGA Championship', '4'], ['the Memorial Tournament presented by Workday', 'T24'], ['U.S. Open', 'CUT'], ['Travelers Championship', 'T9'],
    ['The Open Championship', 'T15'], ['FedEx St. Jude Championship', '2'], ['BMW Championship', 'T21'], ['TOUR Championship', 'T11'], ['Butterfield Bermuda Championship', '1']], r = rng(41);
  return EV.map(([tn, f], i) => { const cut = f === 'CUT', base = cut ? 73.5 : 68.2 + Math.min(3, (+f.replace(/\D/g, '') || 40) / 12), rs = Array.from({ length: cut ? 2 : 4 }, () => Math.round(base + r() * 3 - 1.5)), par = rs.reduce((a, x) => a + x - 71, 0), d = soloDay(T0, 20 + i * 17);
    return { gameId: 960100 + i, playerId: SOLO.golf.id, teamId: 9691, position: f, positionDisplay: f, label: f, tournamentName: tn, roundScores: rs, currentRound: rs.length, thru: 18, gameStatus: 'final', season: 2026, seasonType: 'Regular Season', day: d, dateTime: `${d}T17:00:00Z`, statValues: svOf([['+/-', par > 0 ? `+${par}` : par ? String(par) : 'E'], ['thru', 18], ['bird', Math.round(rs.length * (3 + r() * 2.5))], ['eag', 0], ['par', rs.length * 11], ['bog', Math.round(rs.length * (1.5 + r() * 1.5))], ['dbl', 0]]), scoreCard: golfCard(par, rs.length, i) }; });
}
/** A match's serve as Real writes it: the points on serve won of all, and the shares of the first and the second (whole points behind each). */
function tennisServe(i, S) { const r = rng(780 + i * 7919), n = S.reduce((a, x) => a + x[0] + x[1], 0) * 3 + 4, a = Math.round(n * (0.55 + r() * 0.18)), w = Math.round(a * (0.62 + r() * 0.18)), b = n - a - 1, v = Math.round(b * (0.4 + r() * 0.2)), pc = (x, y) => `${(100 * x / y).toFixed(1)}%`; return [['1st%', pc(a, n)], ['1st won', pc(w, a)], ['2nd won', pc(v, b)]]; }
function tennisRows(T0) {
  const OP = [['Jannik', 'Voss'], ['Taro', 'Ishii'], ['Felix', 'Auer'], ['Diego', 'Paz'], ['Luca', 'Ferrand']], r = rng(77);
  return Array.from({ length: 18 }, (_, i) => { const win = r() < 0.62, three = r() < 0.42, S = [], one = w => { const l = Math.floor(r() * 5), hi = l === 4 && r() < 0.5 ? 7 : 6, lo = hi === 7 ? (r() < 0.5 ? 5 : 6) : l; return w ? [hi, lo] : [lo, hi]; }; S.push(one(three ? !win : win), one(win)); if (three) S.push(one(win));
    const me = { id: SOLO.tennis.id, firstName: 'Marek', lastName: 'Holub' }, op = { id: 9650 + (i % 5), firstName: OP[i % 5][0], lastName: OP[i % 5][1] }, home = i % 2 === 0, sw = S.filter(x => x[0] > x[1]).length, st = j => S.map(x => ({ games: x[j], isWinner: x[j] > x[1 - j] })), d = soloDay(T0, 3 + i * 9);
    return { gameId: 960200 + i, playerId: SOLO.tennis.id, teamId: 9692, homePlayerId: home ? me.id : op.id, awayPlayerId: home ? op.id : me.id, homePlayer: home ? me : op, awayPlayer: home ? op : me, homeTeamId: home ? 9692 : 9693, awayTeamId: home ? 9693 : 9692, homeTeamScore: home ? sw : S.length - sw, awayTeamScore: home ? S.length - sw : sw, gameResultLabel: win ? 'W' : 'L',
      season: 2026, seasonType: 'Regular Season', day: d, dateTime: `${d}T18:00:00Z`, tournamentName: 'Preview Open', additionalInfo: { bestOf: 3, roundDisplay: ['F', 'SF', 'QF', 'R16', 'R32'][i % 5], groupSubLabel: i < 6 ? 'Hard' : i < 11 ? 'Clay' : 'Grass', homeScoreInfo: { setScores: st(home ? 0 : 1) }, awayScoreInfo: { setScores: st(home ? 1 : 0) } }, statValues: svOf([['aces', Math.floor(2 + r() * 10)], ['df', Math.floor(r() * 5)], ...tennisServe(i, S)]) }; });
}
function ufcRows(T0) {
  const FT = [['Okada', 'KO/TKO', 'L', 'Main · R2, 3:41\nPunches'], ['Marsh', 'UD', 'L', 'Main · R3\n30-27, 29-28, 29-28'], ['Stane', 'L', 'Sub', 'Main · R3, 1:12\nRear naked choke'], ['Whitlock', 'Sub', 'L', 'Prelims · R1, 2:05\nArmbar'], ['Rowe', 'SD', 'L', 'Main · R3\n29-28, 28-29, 29-28'], ['Calder', 'KO/TKO', 'L', 'Prelims · R3, 4:20\nHead kick'], ['Yates', 'L', 'UD', 'Prelims · R3\n30-27, 30-27, 29-28'], ['Vance', 'KO/TKO', 'L', 'Prelims · R1, 0:48\nPunch']];
  return { statsInfo: { season: 'All-time', games: FT.length }, games: FT.map(([n, me, op, context], i) => { const w = me !== 'L', o = { id: 9660 + i, key: n.toUpperCase().slice(0, 3), name: n }, s = { id: SOLO.ufc.id, key: SOLO.ufc.key, name: 'Fenwick' }, home = i % 2 === 0, d = soloDay(T0, 60 + i * 118);
    return { id: 960300 + i, status: 'final', isClosed: true, season: 2026, homeTeamId: home ? s.id : o.id, awayTeamId: home ? o.id : s.id, homeTeam: home ? s : o, awayTeam: home ? o : s, homeTeamScore: home === w ? 1 : 0, awayTeamScore: home === w ? 0 : 1, homeResult: home ? me : op, awayResult: home ? op : me, day: d, dateTime: `${d}T03:00:00Z`, context, display: { homeScoreDisplay: home ? me : op, awayScoreDisplay: home ? op : me } }; }) };
}
/** (1.75.0) a batter, his season over (baseball's isn't on in December): 60 games of his side's, his line in Real's columns; and that side's schedule */
const BB_OPP = [['CBY', 'Cape Bay Terns'], ['MRL', 'Marlow Kings'], ['DNP', 'Denport Rail'], ['SLC', 'Salt Creek Foxes'], ['WHV', 'Westhaven Larks']].map(([key, name], i) => ({ id: 9670 + i, key, name, conference: i % 2 ? 'National League' : 'American League' })), BB_ME = { id: SOLO.mlb.tid, key: SOLO.mlb.key, name: 'Harbor Gulls' };
function mlbGames(T0) {
  const r = rng(53); return Array.from({ length: 60 }, (_, i) => { const o = BB_OPP[Math.floor(i / 3) % 5], home = Math.floor(i / 6) % 2 === 0, us = Math.floor(r() * 8), them = Math.floor(r() * 8), d = soloDay(T0, 84 + Math.floor(i * 1.1)), xi = us === them, lose = xi && us > 0 && i % 2 === 0, w = xi && !lose ? us + 1 : us, ab = 3 + Math.floor(r() * 2.6), h = Array.from({ length: ab }, () => r() < 0.291).filter(Boolean).length, hr = h && r() < 0.24 ? 1 : 0, x2 = h > hr && r() < 0.35 ? 1 : 0, bb = r() < 0.42 ? 1 : 0;
    return { gid: 960400 + i, o, home, us: w, them: lose ? them + 1 : them, d, xt: xi ? 'F/10' : '', sv: [['h/ab', `${h}/${ab}`], ['r', hr + (h + bb > 1 && r() < 0.4 ? 1 : 0)], ['rbi', hr + Math.floor(r() * (h ? 2.2 : 1.15))], ['hr', hr], ['bb', bb], ['so', Math.floor(r() * 2.4)], ['sb', h && r() < 0.14 ? 1 : 0], ['xbh', hr + x2], ['tb', h + 3 * hr + x2], ['lob', Math.floor(r() * 3)]] }; });
}
/** (1.75.0) his side's box in a game (the hits hold the batter's own), and a pitcher's line in every fifth: his runs never more than the other side's */
const mlbBox = g => { const r = rng(g.gid * 7 + 3), n = l => +String((g.sv.find(x => x[0] === l) || [])[1] || 0).split('/')[0], h = Math.max(n('h/ab') + 2, g.us + 1 + Math.floor(r() * 5)), hr = Math.max(n('hr'), Math.min(g.us, Math.floor(r() * 3))); return [['r', g.us], ['h/ab', `${h}/${31 + Math.floor(r() * 6)}`], ['hr', hr], ['bb', n('bb') + 1 + Math.floor(r() * 5)], ['so', n('so') + 4 + Math.floor(r() * 7)], ['sb', n('sb') + (r() < 0.35 ? 1 : 0)], ['lob', 4 + Math.floor(r() * 7)], ['k', 5 + Math.floor(r() * 9)], ['er', Math.max(0, g.them - (r() < 0.2 ? 1 : 0))]]; };
const mlbStarts = G => G.filter((g, i) => i % 5 === 0).map((g, i) => { const r = rng(g.gid * 13 + 1), ip = 4 + Math.floor(r() * 4), er = Math.min(g.them, Math.floor(r() * 4)), w = g.us > g.them, dc = r() < 0.72; return { ...g, lb: dc ? `${w ? 'W' : 'L'} (${i}-${i})` : undefined, sv: [['ip', `${ip}.${Math.floor(r() * 3)}`], ['h', 3 + Math.floor(r() * 5)], ['r', er], ['er', er], ['bb', Math.floor(r() * 4)], ['k', 3 + Math.floor(r() * 8)], ['hr', er ? Math.floor(r() * 2) : 0], ['p-st', `${78 + Math.floor(r() * 24)}-${50 + Math.floor(r() * 16)}`]] }; });
/** (1.78.0) his own plays of a game — his hits, his walk, a sacrifice fly for a run with no hit —, spread over the innings, each with where it landed (mlbHits) and his running line after it (Real's own numbers for it: 9 hits, 21 total bases, 3 runs driven in…) */
function mlbPlays(G) {
  const id = SOLO.mlb.id; return G.slice().reverse().flatMap(g => { const v = Object.fromEntries(g.sv), h = parseInt(v['h/ab'], 10), ab = +v['h/ab'].split('/')[1], r = rng(g.gid * 11 + 5), T = [...Array(v.hr).fill('HomeRun'), ...Array(v.xbh - v.hr).fill('Double'), ...Array(h - v.xbh).fill('Single')].map(t => [r(), t]).sort((a, b) => a[0] - b[0]).map(x => x[1]), n = ab + v.bb, at = Array.from({ length: n }, (_, i) => 1 + Math.min(8, Math.floor((i * 2.25) + r() * 1.4))), L = [...T, ...Array(v.bb).fill('Walk')].map(t => [Math.floor(r() * n), t]), S = new Set(), l = { 2: 0, 3: 0, 5: 0, 9: 0, 10: 0, 14: 0, 16: 0, 21: 0, 35: 0 }, out = [], H = mlbHits(g);
    let left = v.rbi - v.hr, first = T.find(t => t !== 'HomeRun') ? 1 : 0; for (const x of L) { while (S.has(x[0])) x[0] = (x[0] + 1) % n; S.add(x[0]); } if (left > 0 && !T.length) L.push([n - 0.5, 'SacrificeFly']);
    for (const [i, t] of L.sort((a, b) => a[0] - b[0])) { const b = { Single: 1, Double: 2, HomeRun: 4 }[t] || 0; let pt = t === 'HomeRun' ? 1 : 0; if (left > 0 && (t === 'SacrificeFly' || (b && (b < 4 || !first)))) { pt += left; left = 0; } l[3] += pt; if (b) { l[9]++; l[21] += b; if (b > 1) l[35]++; if (b === 2) l[10]++; if (b === 4) { l[2]++; l[5]++; } } l[16] = Math.min(ab, Math.max(l[9], Math.ceil(i + 0.5)));
      const k = H.findIndex(x => x.type === t), at0 = k < 0 ? {} : H.splice(k, 1)[0]; out.push({ ...at0, id: g.gid * 100 + out.length, gameId: g.gid, sport: 'mlb', season: 2026, day: g.d, type: t, primaryPlayerId: id, secondaryPlayerId: 9699, teamId: SOLO.mlb.tid, points: pt, period: at[Math.min(n - 1, Math.floor(i))], sequence: 5 + 6 * out.length, timeRemainingMinutes: 0, timeRemainingSeconds: 0, metadata: { [id]: Object.fromEntries(Object.entries(l).filter(([, x]) => x || 1)) }, additionalInfo: { ...at0.additionalInfo, isTopInning: !g.home, isComplete: true, runners: [] } }); }
    return out.reverse(); });
}
/** (1.77.0) how far ahead each side got and the half-inning of it, as a side's season page gives it ("Bot 4") */
function mlbLead(g) {
  const r = rng(g.gid * 17 + 5), at = [g.them, g.us].map(n => Array.from({ length: n }, () => 1 + Math.floor(r() * 9))), P = [0, 0], top = { 0: null, 1: null }; let ch = 0, last = 0, A = 0, H = 0; // (them, us)
  for (let k = 0; k < 18; k++) { const away = k % 2 === 0, us = away !== g.home, i = us ? 1 : 0; P[i] += at[i].filter(x => x === (k >> 1) + 1).length; const d = g.home ? P[0] - P[1] : P[1] - P[0]; /* (the away side's lead) */ if (d > A) { A = d; top[0] = `Top ${(k >> 1) + 1}`; } if (-d > H) { H = -d; top[1] = `Bot ${(k >> 1) + 1}`; } if (d && last && Math.sign(d) !== last) ch++; if (d) last = Math.sign(d); }
  return { largestLead: A || H ? { awayLead: A || null, homeLead: H || null, awayDisplay: top[0], homeDisplay: top[1] } : null, leadChanges: ch };
}
/** (1.77.0) his hits: where each landed (Real's field: home plate at 125.42, 198.27, two and a half feet a unit), how it left the bat, the pitch he hit */
function mlbHits(g) {
  const r = rng(g.gid * 29 + 11), n = l => +String((g.sv.find(x => x[0] === l) || [])[1] || 0).split('/')[0], h = n('h/ab'), hr = n('hr'), xb = n('xbh') - hr, out = []; let inn = 1;
  for (let k = 0; k < h; k++) { inn = Math.min(9, inn + 1 + Math.floor(r() * 3)); const t = k < hr ? 3 : k < hr + xb ? 1 : 0, ang = (r() + r() - 1) * 44 + 5, far = t === 3 ? 375 + 70 * r() : t ? 250 + 110 * r() : r() < 0.3 ? 90 + 60 * r() : 190 + 90 * r(), rad = ang * Math.PI / 180, L = r() < 0.32, kind = [['4S Fastball', 95], ['Sinker', 93.6], ['Slider', 86], ['Curveball', 79], ['Changeup', 85.5], ['Cutter', 89]][Math.floor(r() * 6)];
    out.push({ id: g.gid * 100 + k, gameId: g.gid, sport: 'mlb', day: g.d, sequence: 10 + inn * 9 + k, period: inn, timeRemainingMinutes: 0, timeRemainingSeconds: 0, type: ['Single', 'Double', 'Triple', 'HomeRun'][t], label: ['single', 'double', 'triple', 'home run'][t], primaryPlayerId: SOLO.mlb.id, teamId: SOLO.mlb.tid, homeTeamId: g.home ? SOLO.mlb.tid : g.o.id, awayTeamId: g.home ? g.o.id : SOLO.mlb.tid, homeTeamScore: g.home ? g.us : g.them, awayTeamScore: g.home ? g.them : g.us, distance: Math.round(far), metadata: {},
      additionalInfo: { isHit: true, isTopInning: !g.home, pitchHand: L ? 'L' : 'R', hitData: { x: +(125.42 + far * Math.sin(rad) / 2.5).toFixed(2), y: +(198.27 - far * Math.cos(rad) / 2.5).toFixed(2), angle: Math.round(t === 3 ? 22 + 14 * r() : t ? 10 + 16 * r() : -14 + 34 * r()), distance: Math.round(far), location: ang < -15 ? 'left' : ang > 15 ? 'right' : 'center', exitVelocity: +(t === 3 ? 99 + 13 * r() : t ? 91 + 17 * r() : 68 + 38 * r()).toFixed(1) }, pitches: [{ x: +((r() + r() - 1) * 1.05).toFixed(3), y: +(1.5 + 2.1 * (r() + r()) / 2).toFixed(3), type: kind[0], speed: +(kind[1] + 3 * (r() - 0.5)).toFixed(1), number: 1 }], strikezone: { top: 3.4, bottom: 1.6 } } }); }
  return out.reverse();
}
function mlbAnswer(T0, pth, sea) {
  const x = SOLO.mlb, [firstName, lastName] = x.n.split(' '), G = +sea === 2026 ? mlbGames(T0) : [];
  if (pth === `/players/${x.id}/sport/mlb`) return { player: { id: x.id, firstName, lastName, position: 'RF', teamId: x.tid }, team: BB_ME, seasonInfo: [{ id: 2026 }, { id: 2025 }], currentSeason: 2026 };
  if (pth === `/players/${x.id}/sport/mlb/seasonfeed`) return { statsInfo: { season: +sea }, playerBoxScores: G.map(g => ({ gameId: g.gid, playerId: x.id, teamId: x.tid, day: g.d, dateTime: `${g.d}T23:00:00Z`, season: 2026, seasonType: 'regularseason', gameStatus: 'final', gameResultLabel: g.us > g.them ? 'W' : 'L', position: 'RF', label: '3', detail: g.gid < 960425 ? '3' : '6', homeTeamId: g.home ? x.tid : g.o.id, awayTeamId: g.home ? g.o.id : x.tid, opponentTeamId: g.o.id, homeTeam: g.home ? BB_ME : g.o, awayTeam: g.home ? g.o : BB_ME, homeTeamScore: g.home ? g.us : g.them, awayTeamScore: g.home ? g.them : g.us, statValues: svOf(g.sv) })) };
  if (pth === `/players/${x.id}/sport/mlb/plays/recent`) return { plays: mlbPlays(G) };
  const y = SOLO.mlbP; if (pth === `/players/${y.id}/sport/mlb`) return { player: { id: y.id, firstName: 'Reid', lastName: 'Ansley', position: 'SP', teamId: y.tid }, team: BB_ME, seasonInfo: [{ id: 2026 }, { id: 2025 }], currentSeason: 2026 };
  if (pth === `/players/${y.id}/sport/mlb/seasonfeed`) return { statsInfo: { season: +sea }, playerBoxScores: mlbStarts(G).map(g => ({ gameId: g.gid, playerId: y.id, teamId: y.tid, day: g.d, dateTime: `${g.d}T23:00:00Z`, season: 2026, seasonType: 'regularseason', gameStatus: 'final', gameResultLabel: g.us > g.them ? 'W' : 'L', position: 'SP', ...(g.lb ? { label: g.lb } : {}), detail: 'SP', homeTeamId: g.home ? y.tid : g.o.id, awayTeamId: g.home ? g.o.id : y.tid, opponentTeamId: g.o.id, homeTeam: g.home ? BB_ME : g.o, awayTeam: g.home ? g.o : BB_ME, homeTeamScore: g.home ? g.us : g.them, awayTeamScore: g.home ? g.them : g.us, statValues: svOf(g.sv) })) };
  if (pth === `/teamstretch/${x.tid}/feed`) return { teamBoxScores: G.map(g => ({ gameId: g.gid, seasonType: 'regular', teamId: x.tid, statValues: svOf(mlbBox(g)) })) };
  if (pth === `/teams/${x.tid}/sport/mlb/seasonfeed`) { const n = G.length || 1, av = f => (G.reduce((a, g) => a + f(g), 0) / n), st = (label, value, rank) => ({ label, displayLabel: label, value, rank }), col = (l, i = 0) => g => +String(mlbBox(g).find(z => z[0] === l)[1]).split('/')[i];
    return { games: G.slice(0, 20).map(g => ({ id: g.gid, sport: 'mlb', season: 2026, status: 'final', isClosed: true, dateTime: `${g.d}T23:00:00Z`, homeTeamId: g.home ? x.tid : g.o.id, awayTeamId: g.home ? g.o.id : x.tid, homeTeam: g.home ? BB_ME : g.o, awayTeam: g.home ? g.o : BB_ME, homeTeamScore: g.home ? g.us : g.them, awayTeamScore: g.home ? g.them : g.us, ...mlbLead(g) })).map(g => ({ ...g, ...lineOf('mlb', g) })),
      statsInfo: { season: +sea, stats: G.length ? { Batting: [st('Batting average', (av(col('h/ab')) / av(col('h/ab', 1))).toFixed(3).replace(/^0/, ''), 9), st('Runs per game', av(g => g.us).toFixed(1), 14), st('Home runs', String(Math.round(av(col('hr')) * n)), 11), st('On-base plus slugging', '.742', 13)], Pitching: [st('Runs allowed per game', av(g => g.them).toFixed(1), 12)], Fielding: [st('Errors', '31', 8)] } : {} } }; }
  if (pth !== `/teams/${x.tid}/sport/mlb/schedule`) return undefined;
  const by = new Map(); for (const g of G.slice().reverse()) { const k = g.d.slice(0, 7); if (!by.has(k)) by.set(k, []); by.get(k).push({ type: 'game', gameId: g.gid, status: 'final', outcome: g.us > g.them ? 'W' : 'L', scoreLabel: `${g.us}-${g.them}`, opponent: g.o, venueLabel: g.home ? 'vs' : '@', dateLabel: new Date(`${g.d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }), ...(g.xt ? { qualifierLabel: g.xt } : {}) }); }
  return { schedule: { season: +sea, summary: { stats: [] }, sections: [...by].map(([k, items]) => ({ id: k, title: new Date(`${k}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), items })) } };
}
const SOLO_W = new Map(), soloWorld = T0 => { if (!SOLO_W.has(T0)) SOLO_W.set(T0, require('./solo.js').world(T0)); return SOLO_W.get(T0); }; // (1.88.0: asked for only by a game made with `solos`)
const ICEBALL = require('./iceball.js'); // (1.88.0)
function soloAnswer(T0, pth, sea) {
  { const b = mlbAnswer(T0, pth, sea); if (b !== undefined) return b; }
  let m; if ((m = /^\/players\/(\d+)\/sport\/(golf|tennis)(\/seasonfeed)?$/.exec(pth)) && +m[1] === SOLO[m[2]].id) {
    const x = SOLO[m[2]], [firstName, lastName] = x.n.split(' ');
    if (!m[3]) return { player: { id: x.id, firstName, lastName, position: m[2] === 'golf' ? '18' : '26', teamId: m[2] === 'golf' ? 9691 : 9692 }, team: { id: m[2] === 'golf' ? 9691 : 9692, key: x.key, name: x.key }, seasonInfo: [{ id: 2026 }, { id: 2025 }], currentSeason: 2026 };
    return { statsInfo: { season: +sea }, playerBoxScores: +sea === 2026 ? (m[2] === 'golf' ? golfRows(T0) : tennisRows(T0)) : [] };
  }
  if (pth === `/teams/${SOLO.ufc.id}/sport/ufc/seasonfeed`) return ufcRows(T0);
  return undefined;
}
/** (1.84.6) Tonight's baskets of a deep NBA game in play that is made with nowPlays: each player's own line of the box as it stands, basket by basket over the time played, newest first, in Real's shape of a play (his points by quarter so far on it). Real's own answers carry them; every other scenario's game has none, as before. */
function nowPlays(fx) {
  const S = fx.S, r = rng(fx.id * 23 + 5), L = fx.live, gone = (L.period - 1) * S.len * 60 + S.len * 60 - L.min * 60 - L.sec, ev = [], n = (b, k, i = 0) => +String((b.statValues.find(v => v.label === k) || {}).value || 0).split('/')[i];
  for (const b of statsOf(fx).playerBoxScores) { const t3 = n(b, '3fg'), ft = n(b, 'fts'), two = Math.max(0, n(b, 'fg') - t3), put = (k, m) => ev.push({ t: Math.floor(r() * gone), b, k, m }); for (let i = 0; i < two; i++) put('jumper', 2); for (let i = 0; i < t3; i++) put('25\' three', 3); for (let i = 0; i < ft; i++) put('free throw', 1); }
  ev.sort((a, b) => a.t - b.t); const pp = {}, sc = [0, 0], day = new Date(fx.T0).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
  return ev.map((e, i) => { const q = Math.floor(e.t / (S.len * 60)), left = S.len * 60 - (e.t - q * S.len * 60), id = e.b.playerId, m = (pp[id] ||= {}); m[q + 1] = (m[q + 1] || 0) + e.m; sc[e.b.teamId === fx.a.id ? 0 : 1] += e.m; const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    return { id: fx.id * 1000 + i + 1, gameId: fx.id, sport: fx.sport, day, sequence: i + 1, period: q + 1, timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: left % 60, display: { clock: { period: `Q${q + 1}`, time } }, type: e.k === 'free throw' ? 'FreeThrows' : 'FieldGoalMade', teamId: e.b.teamId, primaryPlayerId: id, secondaryPlayerId: null, label: e.k, distance: e.m === 3 ? 25 : e.m === 2 ? 9 : 15, awayTeamScore: sc[0], homeTeamScore: sc[1], additionalInfo: { nbaGameEventId: i + 1 }, metadata: { [id]: { periodPoints: { ...m } }, ...(e.k === 'free throw' ? { fts: '1/1' } : {}) } }; }).reverse();
}
/** the deep answers: → the body, or undefined (not a deep read: the answers below as before) */
function deepAnswer(games, full, pth) {
  const D = games.filter(g => g.deep); if (!D.length) return undefined;
  const q = new URLSearchParams(full.split('?')[1] || ''), sea = q.get('season') || 2026; let m;
  { const g = D.find(x => x.solos), s = g && soloWorld(g.T0).answer(full); if (s !== undefined && s) return s; } // (1.88.0)
  if (D[0].iceball) for (const s of ['mlb', 'ncaabb', 'nhl']) { const a = ICEBALL.answer(ICEBALL.season(s, D[0].T0), full); if (a !== undefined) return a; } // (1.88.0)
  { const s = soloAnswer(D[0].T0, pth, sea); if (s !== undefined) return s; } // (1.71.3)
  const side = (sp, id) => { for (const g of D) if (g.sport === sp) for (const t of [g.a, g.h]) if (t.id === +id) return { fx: g, t }; return null; };
  const pl = (sp, id) => { for (const g of D) if (g.sport === sp) { const p = g.players.find(x => x.id === +id); if (p) return { fx: g, p }; } return null; };
  if ((m = /^\/games\/(\d+)\/sport\/nba\/feed$/.exec(pth))) { const g = D.find(x => x.id === +m[1] && x.nowPlays && x.phase === 'live'); if (g) return { game: gameOf(g), players: [], plays: nowPlays(g) }; } // (1.84.6)
  if ((m = /^\/games\/(\d+)\/sport\/(\w+)\/(stats|feed|light)$/.exec(pth))) { const f = deepFind(D, m[1]); if (!f) return undefined; return m[3] === 'stats' ? deepStats(f.fx, f.pg) : m[3] === 'feed' ? (x => (f.fx.more ? deepMore(f.fx, f.pg, x) : x))(f.fx.whole && !/view=scoring/.test(full) ? deepWhole(f.fx, f.pg, deepFeed(f.fx, f.pg)) : deepFeed(f.fx, f.pg)) : { game: f.pg }; }
  if ((m = /^\/players\/(\d+)\/sport\/(\w+)$/.exec(pth))) { const x = pl(m[2], m[1]); return x ? deepCard(x.fx, x.p) : undefined; }
  if ((m = /^\/players\/(\d+)\/sport\/(\w+)\/seasonfeed$/.exec(pth)) && q.has('limit') && (q.has('season') || q.get('limit') !== '40')) { const x = pl(m[2], m[1]); return x ? deepLog(x.fx, x.p, sea) : undefined; } // (1.84.53: a reading's own ask for who sat out one of the last ten, ?limit=40 and no season, is its plain ask with more rows, and this made-up Real has none to that)
  if ((m = /^\/players\/(\d+)\/sport\/(\w+)\/plays\/recent$/.exec(pth))) { const x = pl(m[2], m[1]); if (x && x.fx.nowPlays && x.fx.phase === 'live') { const mine = nowPlays(x.fx).filter(y => y.primaryPlayerId === x.p.id), lim = +q.get('limit') || 20; return { plays: [...mine, ...deepOwn(x.fx, x.p, q).plays].slice(0, lim) }; } return x ? deepOwn(x.fx, x.p, q) : undefined; } // (1.73.0; 1.84.6: tonight's first)
  if ((m = /^\/teams\/(\d+)\/sport\/(\w+)\/(schedule|seasonfeed|players)$/.exec(pth))) {
    const x = side(m[2], m[1]); if (!x) { // (1.73.0: a side they have met — its season's numbers, for the matchup card of an opponent picked from the list)
      if (m[3] !== 'seasonfeed') return undefined; for (const g of D) { const t = g.sport === m[2] ? deepOpps(g).find(o => o.id === +m[1]) : null; if (t) return deepTeamFeed(g, t, sea); } return undefined; }
    if (m[3] === 'schedule') return deepSchedule(x.fx, x.t, sea);
    if (m[3] === 'seasonfeed') return deepTeamFeed(x.fx, x.t, sea);
    return { players: x.fx.players.filter(p => p.teamId === x.t.id).map(clean) };
  }
  if ((m = /^\/teamstretch\/(\d+)\/feed$/.exec(pth))) { const x = side(q.get('sport'), m[1]); return x ? deepStretch(x.fx, x.t, sea) : undefined; }
  return undefined;
}

/**
 * Answers one of "Real"'s GETs from the made-up games. games: every fixture (each with its phase); path: the URL's path and query.
 * → the JSON body, or {} for anything the preview has no made-up answer for (counted in unknown).
 */
function answer(games, full, unknown) {
  const pth = full.split('?')[0]; let m;
  { const d = deepAnswer(games, full, pth); if (d !== undefined) return d; } // (1.71.0: a deep game's season, the stat explorer's preview — only a deep game answers these)
  const byId = id => games.find(g => +g.id === +id);
  const allTeams = sp => TEAMS[sp] || [];
  if ((m = /^\/games\/(\d+)\/sport\/(\w+)\/(light|stats|players|posts|feed|plays)$/.exec(pth))) {
    const fx = byId(m[1]);
    if (!fx) { // a past game's own stats (the briefing's recent games)
      for (const g of games) for (const t of [g.a, g.h]) { const pg = pastOf(g, t, allTeams(g.sport)).find(x => +x.id === +m[1]); if (pg) return m[3] === 'stats' ? pastStats(g, pg) : m[3] === 'light' ? { game: pg } : {}; }
      return {};
    }
    const G = gameOf(fx);
    if (m[3] === 'light') return { game: G };
    if (m[3] === 'stats') return fx.who ? fx.who(statsOf(fx)) : statsOf(fx); // (1.96.0, who: a view's own word on who is on the floor, on the bench, hurt)
    if (m[3] === 'players') return { players: fx.players.map(clean) };
    if (m[3] === 'posts') return postsOf(fx);
    if (m[3] === 'feed') return /[?&]x=1/.test(full) ? { game: G } : { game: G, players: fx.players.map(clean), plays: [], posts: postsOf(fx).posts };
    if (m[3] === 'plays') return { plays: [] };
  }
  if ((m = /^\/polls\/(\d+)$/.exec(pth))) { const fx = games.find(g => pollIdOf(g) === +m[1]); return fx ? pollOf(fx) : {}; }
  // (the day's list: every made-up game of the sport, whatever day is asked — a preview built near midnight Eastern still has games to pick)
  if ((m = /^\/home\/(\w+)\/day\/next$/.exec(pth))) return { content: { games: games.filter(g => g.sport === m[1]).map(gameOf) } };
  if ((m = /^\/games\/(\w+)\/day\/(\d{4}-\d\d-\d\d)$/.exec(pth))) return { games: games.filter(g => g.sport === m[1] && gameOf(g).day === m[2]).map(gameOf) };
  if ((m = /^\/teams\/(\d+)\/sport\/(\w+)\/(recentgames|schedule|seasonfeed)$/.exec(pth))) {
    const fx = games.find(g => g.sport === m[2] && (g.a.id === +m[1] || g.h.id === +m[1])); if (!fx) return {};
    const t = fx.a.id === +m[1] ? fx.a : fx.h;
    if (m[3] === 'schedule') return /season=2026/.test(full) ? scheduleOf(fx, t, allTeams(fx.sport)) : { schedule: { sections: [] } };
    return { games: pastOf(fx, t, allTeams(fx.sport)) };
  }
  if ((m = /^\/teams\/(\d+)\/sport\/(\w+)$/.exec(pth))) { const t = [...allTeams(m[2]), ...(MORE[m[2]] || []), ...(DEEP_TEAMS[m[2]] || [])].find(x => x.id === +m[1]); return t ? { team: { ...t, fullName: `${t.city} ${t.name}` } } : {}; }
  // (1.81.0) Real's own search: the made-up sides and players it holds by a word's beginning, and three more nobody plays tonight
  if ((m = /^\/(players|teams)\/sport\/(\w+)\/search$/.exec(pth))) {
    const w = decodeURIComponent((/[?&]query=([^&]*)/.exec(full) || [])[1] || '').toLowerCase(), hit = n => String(n).toLowerCase().split(' ').some(x => x.startsWith(w)), sp = m[2], T = [...allTeams(sp), ...(MORE[sp] || []), ...(DEEP_TEAMS[sp] || [])];
    if (m[1] === 'teams') return { teams: T.filter(t => hit(`${t.city} ${t.name} ${t.key}`)).map(t => ({ id: t.id, key: t.key, name: t.name, city: t.city })) };
    const far = (FAR[sp] || []).map(([f, l, t, position], i) => ({ id: (sp === 'nba' ? 990701 : 990800 + 20 * Object.keys(FAR).indexOf(sp)) + i, firstName: f, lastName: l, position, ...(t ? { teamId: t, team: { id: t, key: (T.find(x => x.id === t) || {}).key || FAR_K[t] || '' } } : {}) }));
    return { players: [...games.filter(g => g.sport === sp).flatMap(g => g.players.map(p => ({ ...clean(p), team: { id: p.teamId, key: (p.teamId === g.a.id ? g.a : g.h).key } }))), ...far].filter(p => hit(`${p.firstName} ${p.lastName}`)).slice(0, 40) };
  }
  if (/^\/players\/\d+\/sport\/\w+\/seasonfeed$/.test(pth)) return { playerBoxScores: [] };
  if (/^\/odds\/markets$/.test(pth)) return { groups: [], markets: [] };
  if (/^\/comments\//.test(pth)) { const fx = games.find(g => g.chat && pth.endsWith(`/${g.id}`)); return { comments: fx ? fx.chat() : [] }; }
  if (/^\/livefeed\//.test(pth)) return { plays: [] };
  if (/^\/tags\/(\d+)\/sport\/\w+\/info$/.test(pth)) return {};
  const u = pth.replace(/\d+/g, '#'); if (unknown) unknown[u] = (unknown[u] || 0) + 1;
  return {};
}

/** The players only Real's search knows, by sport (1.84.14: every sport's are searched). */
const FAR = { nba: [['Milo', 'Barlow', 9105, 'G'], ['Anders', 'Barlowe', 9111, 'F'], ['Tariq', 'Zorvat', 9106, 'C']], mlb: [['Dane', 'Barlow', 9621, 'OF'], ['Shin', 'Oharada', 9621, 'P']], nfl: [['Curtis', 'Barlow', 9401, 'WR']], ncaam: [['Jo', 'Barlowski', 9502, 'G']], golf: [['Barlow', 'Quade', null, '']], wnba: [['Tia', 'Barlow', 9802, 'F']] }, FAR_K = { 9621: 'HBR' };

/** (1.78.0) The codes Real names a picture by (`avatar`), made up, on every player and side of an answer — a player in eight and a few small schools' sides have none (1.81.0: `avatar: null`, as Real writes it — NO_LOGO, one of them with Real's colour for it) — and the picture itself: a face or a badge drawn here, never one of Real's.
 *  who: the path asked — a fighter, a tennis player and a golfer are named as a side is, and are faces all the same (a code that begins "face": faceOf). */
const NO_LOGO = new Map([[9502, '#7a1f3d44'], ...(DEEP_TEAMS.ncaam || []).slice(0, 2).map(t => [t.id, ''])]);
function faces(o, who) {
  const solo = /\/sport\/(?:ufc|tennis|golf)\b/.test(who || ''), f = x => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) { x.forEach(f); return; } if (x.id != null && x.avatar === undefined && (x.lastName || (x.key && x.name))) { const h = [...String(x.id)].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7), no = x.lastName ? !(h % 8) : NO_LOGO.has(+x.id); x.avatar = no ? null : `made-up-${solo && !x.lastName ? 'face' : x.lastName ? '' : `${String(x.key || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 3)}-`}${h.toString(16)}`; if (no && !x.lastName && NO_LOGO.get(+x.id)) x.primaryColorReal = NO_LOGO.get(+x.id); } for (const k in x) f(x[k]); };
  f(o); return o;
}
/** (1.81.0) The pictures, drawn here from the code alone — a face (skin, hair, a shirt) and a badge with the side's own letters, in colours by the code's number —, so a made-up picture reads as a picture and never as the panel's own stand-in. */
const LOGO_C = [['#c8102e', '#ffffff'], ['#0b5fa5', '#ffd23f'], ['#12715b', '#ffffff'], ['#5b2a86', '#f4c044'], ['#d9541e', '#ffffff'], ['#1b2a49', '#8fd3ff'], ['#f2b417', '#1b1b1b'], ['#7a1430', '#f3e2b8']], SKIN = ['#8d5a3b', '#c98f66', '#e3b28a', '#6d432b', '#f0c8a4'], HAIR = ['#1d1512', '#3a2417', '#6b4423', '#111111', '#a77b45'];
const drawn = (kind, key, h0) => {
  const h = Math.imul(h0 ^ (h0 >>> 5), 2654435761) >>> 0;
  const [c, d] = LOGO_C[h % 8]; if (kind === 'teams') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40"><circle cx="20" cy="20" r="18.5" fill="${c}" stroke="${d}" stroke-width="2.5"/><path d="M4 26q16 9 32 0v3q-16 9-32 0z" fill="${d}" opacity=".55"/><text x="20" y="24" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${key.length > 2 ? 12.5 : 15}" font-weight="800" fill="${d}">${key}</text></svg>`;
  const s = SKIN[(h >>> 3) % 5], r = HAIR[(h >>> 6) % 5], top = (h >>> 9) % 3; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40"><rect width="40" height="40" fill="#d5dbe3"/><path d="M5 40c0-9 6-12.5 15-12.5s15 3.5 15 12.5z" fill="${c}"/><path d="M15.5 24h9v5q-4.5 4-9 0z" fill="${s}"/><ellipse cx="20" cy="17" rx="7.5" ry="9" fill="${s}"/><path d="${['M12 16q0-9 8-9t8 9q-2-5-8-5t-8 5z', 'M11.5 18q-1-12 8.5-12t8.5 12q-1-6-3-7-5 2-11 0-2 1-3 7z', 'M12.5 13q1-6.5 7.5-6.5t7.5 6.5q-7-3-15 0z'][top]}" fill="${r}"/><path d="M17 21.5q3 2 6 0" stroke="#5a2f22" stroke-width="1" fill="none" stroke-linecap="round"/><circle cx="17" cy="16.5" r=".9" fill="#20150f"/><circle cx="23" cy="16.5" r=".9" fill="#20150f"/></svg>`;
};
const FACE_RE = /https:\/\/media\.realapp\.com\/assets\/(players|teams)\/default\/(?:small|medium)\/made-up-(?:face|[A-Za-z0-9]{0,3}-)?[0-9a-f]+\.webp/;
/** The picture an address of FACE_RE's asks for. */
const faceOf = u => { const m = /made-up-(face|[A-Za-z0-9]{0,3}-)?([0-9a-f]+)\.webp/.exec(u), p = m[1] === 'face' || /\/players\//.test(u); return drawn(p ? 'players' : 'teams', p ? '' : String(m[1] || '').replace('-', ''), parseInt(m[2], 16) >>> 0); };

module.exports = { deepDips, soloWorld, piecesAll, gridNow: { sv: (...a) => gridSv(...a), box: (...a) => deepGridBox(...a), feed: (fx, gid, z) => { const pg = [fx.a, fx.h].flatMap(t => [0, 1].flatMap(last => deepPast(fx, t, last))).find(x => String(x.id) === String(gid)); return deepGridFeed(fx, pg, z); } } /* (1.88.0: a made-up football game as Real has it at some second) */, SPORTS, TEAMS, MORE, MLS, SOLO, makeGame, gameOf, statsOf, answer, playedShare, faces, faceOf, FACE_RE, NO_LOGO };
