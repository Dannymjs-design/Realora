// 1.71.3 (E), its re-check, item A — the panel's own lines (genLines) and the stat explorer: every line it makes, in every league, opens the very stat it is
// of, on its own side, part and line — its main line and its safer one —, or is on the short list below of counts the explorer has no pill for (and then
// it opens none: it says so). Found: the words its labels put after a count ("BOS Threes (made)", "KC Sacks (by its defence)" — GEN_LABEL) had closed the link.
// Whole-script load, made-up readings, no network. RP_FILE=<another copy>: the same on that build.
const { load, check, done } = require('./_script');
const S = load(['genLines', 'supportOf', 'trackPick', 'cur', 'sxStats', 'sxResolve', 'sxAsk', 'sxCarry', 'sxRowLine', 'GEN_LABEL', 'GEN_GAME', 'OWN_MARKETS', 'OWN_FAMILY'], { settings: { minConf: 60, totalsHigh: true, learn: true } }, { file: process.env.RP_FILE || undefined });
const TM = { nba: [['BOS', 'Celtics'], ['LAL', 'Lakers']], wnba: [['NYL', 'Liberty'], ['LVA', 'Aces']], ncaam: [['DUKE', 'Blue Devils'], ['UNC', 'Tar Heels']], ncaaw: [['TEX', 'Longhorns'], ['LSU', 'Tigers']], nfl: [['NO', 'Saints'], ['KC', 'Chiefs']], ncaaf: [['OSU', 'Buckeyes'], ['MICH', 'Wolverines']], nhl: [['VGK', 'Golden Knights'], ['TOR', 'Maple Leafs']], mlb: [['NYY', 'Yankees'], ['BOS', 'Red Sox']], ncaabb: [['TEX', 'Longhorns'], ['LSU', 'Tigers']], soccer: [['ARS', 'Arsenal'], ['TOT', 'Tottenham']] };
const FAM = sp => (/^nba|wnba|ncaam|ncaaw$/.test(sp) ? 'hoops' : /^nfl|ncaaf$/.test(sp) ? 'grid' : sp === 'ncaabb' ? 'mlb' : sp);
const SCORE = { nba: [108, 118], wnba: [80, 86], ncaam: [66, 80], ncaaw: [64, 70], nfl: [21, 27], ncaaf: [24, 35], nhl: [2.6, 3.3], mlb: [4.1, 4.9], ncaabb: [5.2, 6.4], soccer: [1.1, 1.8] };
const ROWS = { // every count a reading's team_stats may project (COUNTS), each side's
  hoops: [['threes', 12, 14], ['rebounds', 44, 41], ['assists', 25, 27], ['steals', 7, 8], ['blocks', 4, 5], ['turnovers', 13, 12], ['free throws', 17, 19], ['field goals', 40, 42], ['fouls', 18, 19]],
  grid: [['touchdowns', 2.4, 3.1], ['sacks', 2.2, 3.1], ['turnovers', 1.3, 1.1], ['rushing yards', 110, 130], ['passing yards', 220, 260], ['total yards', 330, 390], ['first downs', 20, 22], ['field goals', 1.6, 1.8], ['interceptions', 0.8, 1.1], ['penalties', 6, 5]],
  nhl: [['shots on goal', 28, 31], ['hits', 22, 24], ['blocked shots', 14, 15], ['penalty minutes', 8, 9]], soccer: [['corners', 4.5, 6.1], ['cards', 2.1, 1.8], ['shots', 11, 15], ['shots on target', 4, 5.5], ['tackles', 16, 18]],
  mlb: [['hits', 8.1, 8.8], ['strikeouts', 8.4, 9.1], ['home runs', 1.1, 1.3], ['walks', 3.1, 3.4], ['stolen bases', 0.7, 0.9]] };
const PARTS = { nba: ['Q1', 'Q2', 'Q3', 'Q4', 'H1', 'H2'], wnba: ['Q1', 'Q2', 'Q3', 'Q4', 'H1', 'H2'], ncaaw: ['Q1', 'Q2', 'Q3', 'Q4'], ncaam: ['H1', 'H2'], nfl: ['Q1', 'Q2', 'Q3', 'Q4', 'H1', 'H2'], ncaaf: ['Q1', 'Q2', 'Q3', 'Q4'], nhl: ['P1', 'P2', 'P3'], mlb: ['I1', 'F5'], ncaabb: ['I1', 'F5'], soccer: ['H1', 'H2'] };
const PLAYERS = { hoops: [['G', { MIN: 35, PTS: 27, REB: 9, AST: 7, '3FG': 3.2, STL: 1.6, BLK: 1.2, TO: 3.1, FTS: 6.2, FG: 9.6, OREB: 2.1, DREB: 7 }]],
  grid: [['QB', { PYDS: 270, PTD: 2.1, 'C/ATT': 24, INT: 0.9, RUYDS: 22, CAR: 4.2 }], ['RB', { RUYDS: 80, CAR: 18, REC: 3.5, REYDS: 28, TGT: 4.6, TD: 0.8 }], ['WR', { REC: 6.5, REYDS: 85, TGT: 9.1, TD: 0.6 }], ['LB', { SOLO: 5, AST: 3.2, SACK: 0.7 }]],
  nhl: [['C', { GOAL: 0.5, AST: 0.8, PTS: 1.3, SOG: 3.4, BLKS: 1.2, HITS: 2.1, FO: 9, GVA: 0.8, TKA: 0.9, TOI: 21 }], ['G', { SV: 27, GA: 2.6 }]], mlb: [['OF', { H: 1.2, TB: 2.1, HR: 0.35, RBI: 0.9, R: 0.9, SB: 0.3, SO: 1.1, BB: 0.6 }], ['SP', { IP: 6, K: 7, H: 5.2, ER: 2.4, BB: 1.9, 'P-ST': 94 }]],
  soccer: [['F', { MIN: 85, GOAL: 0.6, AST: 0.3, CHANCE: 3.4, SOT: 1.5, PASS: 32, TKL: 1.1, CC: 1.6, YELLOW: 0.2 }], ['GK', { SAVE: 3.2, GA: 1.2 }]] };
// what each count is on the explorer: [a side's own, the game's]; null: no pill
const TEAM = { hoops: { threes: ['3pm', 't3pm'], rebounds: ['reb', 'treb'], assists: ['ast'], steals: ['stl'], blocks: ['blk'], turnovers: ['to'], 'free throws': ['ftm'], 'field goals': ['fgm'], fouls: [null] },
  grid: { touchdowns: ['td', 'ttd'], sacks: ['sack', null], turnovers: ['to', null], 'rushing yards': ['ruyds'], 'passing yards': ['pyds'], 'total yards': ['yds'], 'first downs': [null], 'field goals': [null], interceptions: [null], penalties: [null] },
  nhl: { 'shots on goal': ['sog', 'tsog'], hits: ['hits', null], 'blocked shots': ['blks', null], 'penalty minutes': ['pim', null] }, soccer: { corners: ['cor', 'tcor'], cards: ['crd', 'tcrd'], shots: [null, null], 'shots on target': ['sot', null], tackles: ['tkl'] },
  mlb: { hits: ['h', null], strikeouts: ['k', null], 'home runs': [null, null], walks: [null], 'stolen bases': [null] } };
const PLAYER = { hoops: { Points: 'pts', Rebounds: 'reb', Assists: 'ast', 'Made Threes': '3pm', Steals: 'stl', Blocks: 'blk', 'Pts + Reb + Ast': 'pra', 'Pts + Reb': 'pr', 'Pts + Ast': 'pa', 'Reb + Ast': 'ra', Turnovers: 'to', 'Steals + Blocks': 'sb', 'Free Throws Made': 'ftm', 'Made Field Goals': 'fgm', 'Offensive Rebounds': 'oreb', 'Defensive Rebounds': 'dreb' },
  grid: { 'Passing Yards': 'pyds', 'Passing Touchdowns': 'ptd', Completions: 'cmp', Interceptions: 'int', 'Rushing Yards': 'ruyds', 'Rushing Attempts': 'car', Receptions: 'rec', 'Receiving Yards': 'reyds', 'Anytime Touchdown': 'atd', 'Tackles + Assists': 'tkl', Sacks: 'sack', 'Pass Attempts': 'patt', 'Rush + Rec Yards': 'rry', 'Pass + Rush Yards': 'pry', Targets: 'tgt' },
  nhl: { Goals: 'g', Assists: 'a', Points: 'pts', 'Shots on Goal': 'sog', 'Blocked Shots': 'blks', Hits: 'hits', Saves: 'sv', 'Goals Against': 'ga', 'Faceoffs Won': 'fow', Giveaways: 'gva', Takeaways: 'tka', 'Penalty Minutes': 'pim' },
  soccer: { Goals: 'g', Assists: 'a', Shots: 'sh', 'Shots on Target': 'sot', Passes: 'pass', Tackles: 'tkl', Saves: 'sv', 'Goals + Assists': 'gpa', 'Chances Created': null, Cards: 'crd' },
  mlb: { Hits: 'h', 'Total Bases': 'tb', 'Home Runs': 'hr', RBIs: 'rbi', Runs: 'r', 'Hits + Runs + RBIs': 'hrr', 'Stolen Bases': 'sb', Strikeouts: 'k', 'Outs Recorded': 'outs', 'Earned Runs': 'er', 'Hits Allowed': 'ha', Walks: 'bb', 'Pitches Thrown': 'pc' } };
const OWN = { hoops: 'pts', grid: 'pts', nhl: 'g', soccer: 'g', mlb: 'r' }, PN = { Half: 'h', Quarter: 'q', Period: 'p' };
/** A score line's own stat → [stat, part, whose]: whose — a side's key, or 'game'; null no pill. */
const scoreOf = (sp, t) => { const m = /^(1st|2nd|3rd|4th) (Half|Quarter|Period) /.exec(t.market), part = m ? `${PN[m[2]]}${m[1][0]}` : 'full', w = m ? t.market.slice(m[0].length) : t.market;
  if (w === 'Double Chance' || (w === 'Both Teams to Score' && sp === 'nhl')) return null; if (w === 'Both Teams to Score') return ['btts', part, 'game']; if (/^(?:Moneyline|Winner)$/.test(w)) return ['win', part, t.team];
  if (/^(?:Spread|Handicap|Puck Line|Run Line)$/.test(w)) return ['mar', part, t.team]; if (/Team Total$/.test(w)) return [OWN[FAM(sp)], part, t.team]; return /^Total(?: (?:Points|Goals|Runs))?$/.test(w) ? ['tot', part, 'game'] : ['?', w]; };

const sv = o => Object.entries(o).map(([stat, value]) => ({ stat, value, low: value * 0.6, high: value * 1.4 })), none = new Set(), seen = new Set(), words = new Set();
let lines = 0;
for (const sp of Object.keys(SCORE)) {
  const fam = FAM(sp), [a, h] = SCORE[sp], names = { a: TM[sp][0], h: TM[sp][1] }, bad = [], share = p => (p[0] === 'Q' ? 0.25 : p[0] === 'H' ? 0.5 : p[0] === 'P' ? 1 / 3 : p === 'F5' ? 0.55 : 0.11);
  const pls = PLAYERS[fam].map(([pos, o], i) => ({ player: ['Kai Duarte', 'Lon Bright', 'Max Ferro', 'Sam Okoro'][i], team: TM[sp][i % 2][0], stats: sv(o), pos }));
  for (const flip of [false, true]) { // (once each way round: the favourite's lines, then the other side's)
    const A = flip ? h : a, H = flip ? a : h, team_stats = ROWS[fam].flatMap(([s, x, y]) => [[0, flip ? y : x], [1, flip ? x : y]].map(([i, v]) => ({ team: TM[sp][i][0], stat: s, value: v, low: v * 0.6, high: v * 1.4 })));
    const pred = { projected_points: { away: A, home: H }, winner: { team: names[H > A ? 'h' : 'a'][0], win_probability: 62 }, period_points: PARTS[sp].map(p => ({ period: p, away: +(A * share(p)).toFixed(1), home: +(H * share(p)).toFixed(1) })), team_picks: [], player_props: [], player_projections: pls, market_reads: [], team_stats };
    const rec = { sport: sp, label: 'x', names, kind: 'pre', frac: 1, fracRaw: 1, live: null, pred }, k = { id: 1, sport: sp, status: 'inprogress', isClosed: false, awayTeamId: 11, homeTeamId: 12, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true };
    Object.assign(S.cur, { sport: sp, key: `${sp}:1`, game: null, liveBox: null, liveTeamBox: null, preds: {}, data: null });
    const G = S.genLines(pred, { sport: sp, names, live: null, T: 60, fracRaw: 1, support: (t, p, q) => S.supportOf(t, p, q, rec, k, null), track: (t, p) => S.trackPick(t, p, rec, k, null), at: pts => { const r2 = { ...rec, pred: { ...pred, projected_points: pts } }; return { support: t => S.supportOf(t, false, false, r2, k, null), track: t => S.trackPick(t, false, r2, k, null) }; } });
    const g = { id: 1, awayTeamId: 11, homeTeamId: 12, awayTeam: { key: names.a[0], name: names.a[1] }, homeTeam: { key: names.h[0], name: names.h[1] } };
    Object.assign(S.cur, { game: g, data: { sport: sp, names }, liveBox: pls.map((x, i) => ({ playerId: 90 + i, teamId: i % 2 ? 12 : 11, position: x.pos, player: { id: 90 + i, firstName: x.player.split(' ')[0], lastName: x.player.split(' ')[1], position: x.pos } })) });
    for (const [t, prop] of [...(G ? G.team : []).map(t => [t, false]), ...(G ? G.props : []).map(t => [t, true])]) {
      const alt = prop ? t.alt_line : t.alt_pick, what = prop ? t.market : t.counts === 'score' ? null : t.counts, pm = prop ? /^(1st|2nd|3rd|4th) (Half|Quarter|Period) /.exec(t.market) : null, key = prop ? PLAYER[fam][pm ? t.market.slice(pm[0].length) : t.market] : null; // (a player's part line: "1st Half Points")
      const E = prop ? (key === undefined ? ['?', t.market] : key ? [key, pm ? `${PN[pm[2]]}${pm[1][0]}` : 'full', 'p'] : null) : what ? (x => (x === undefined ? ['?', what] : x ? [x, 'full', t.team] : null))((TEAM[fam][what] || [])[t.team === 'game' ? 1 : 0]) : scoreOf(sp, t);
      seen.add(prop ? `p:${fam}:${t.market}` : `t:${fam}:${what || 'score'}`); if (/\(/.test(t.market)) words.add(/\([^)]*\)/.exec(t.market)[0]);
      for (const shown of alt ? [0, 1] : [0]) { lines++;
        const pk = shown ? String(alt) : prop ? `${t.pick === 'under' ? 'Under' : 'Over'} ${t.line}` : String(t.pick), T = shown ? { ...t, promoted: true } : t, m = /([+-]?\d+(?:\.\d+)?)\s*$/.exec(pk);
        let sel = null, x = null, got = ''; try { sel = S.sxResolve(T, S.cur.data, prop ? 'p' : 't') || (t.team === 'game' ? S.sxResolve({ team: names.h[0] }, S.cur.data, 't') : null); x = S.sxAsk(sel, T, pk);
          if (x.so) { const st = S.sxStats(sp, sel.k, x.so.lens || 'for').find(z => z.key === x.so.stat), c = S.sxCarry(x.so, S.sxRowLine(pk, st && st.kind), pk); got = [x.so.stat, x.so.part, prop ? 'p' : x.so.lens === 'game' && !/^(?:win|mar)$/.test(x.so.stat) ? 'game' : `${sel.key}${x.so.lens === 'against' ? ' against' : ''}`, st && st.kind === 'bin' ? '' : c.line, c.side].join(' '); } else got = 'none'; } catch (e) { got = String(e && e.message); }
        if (!E) none.add(`${sp}: ${t.market.replace(/^(?:[A-Z]{2,4}) /, '')}`);
        const want = !E ? 'none' : [...E, E[0] === 'win' || /^(?:btts|atd)$/.test(E[0]) ? '' : m ? +m[1] : null, /^Under|^No$/.test(pk) ? 'u' : 'o'].join(' ');
        if (got !== want) bad.push(`${t.market} · ${pk} [${t.team}] → ${got}, not ${want}`); } }
  }
  check(`${sp}: each of the panel's own lines, main and safer, opens its own stat, side, part and line — or none, where the explorer has no pill for it`, !bad.length, `${bad.length} wrong: ${bad.slice(0, 5).join(' · ')}`);
}
check('…and the lines made cover what genLines writes: hundreds of them, every word its labels put after a count, every count both sides add up to', lines > 700 && [...new Set(Object.values(S.GEN_LABEL).flat().map(x => (/\([^)]*\)/.exec(x) || [])[0]).filter(Boolean))].every(w => words.has(w)), { lines, words: [...words], labels: Object.values(S.GEN_LABEL).flat() });
{ const miss = Object.keys(PLAYER).flatMap(f => (S.OWN_MARKETS[f === 'grid' ? 'football' : f === 'mlb' ? 'baseball' : f] || []).map(x => (Array.isArray(x) ? x[0] : x)).filter(m => typeof m === 'string' && PLAYER[f][m] === undefined).map(m => `${f}: ${m}`));
  check('…every market the panel makes a player\'s line of is known to this test (a new one is to be given its stat, or put on the list of those with no pill)', !miss.length, miss); }
// The counts with no pill here, whole: Real's team box has no season of them the explorer reads, or the game's two sides are not added on it.
const NONE = ['nba: Fouls', 'wnba: Fouls', 'ncaam: Fouls', 'ncaaw: Fouls', ...['nfl', 'ncaaf'].flatMap(s => ['Total Sacks (both defences)', 'Total Turnovers (both sides)', 'First Downs', 'Field Goals', 'Interceptions (by its defence)', 'Penalties'].map(x => `${s}: ${x}`)),
  'nhl: Both Teams to Score', 'nhl: Total Hits (both sides)', 'nhl: Total Blocked Shots (both sides)', 'nhl: Total Penalty Minutes (both sides)', ...['mlb', 'ncaabb'].flatMap(s => ['Total Hits (both sides)', 'Total Strikeouts (both pitching staffs)', 'Total Home Runs (both sides)', 'Home Runs', 'Walks (drawn by its batters)', 'Stolen Bases'].map(x => `${s}: ${x}`)),
  'soccer: Double Chance', 'soccer: Total Shots (both sides)', 'soccer: Total Shots On Target (both sides)', 'soccer: Shots', 'soccer: Chances Created'];
check(`the lines that open no stat are these ${NONE.length} and no other`, JSON.stringify([...none].sort()) === JSON.stringify([...NONE].sort()), { more: [...none].filter(x => !NONE.includes(x)), fewer: NONE.filter(x => !none.has(x)) });
done();
