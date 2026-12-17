// 1.25 — the readings the misses asked for that are built now (FIX_BUILT: asked name → the section that covers it, per sport). A record's
// old asks for them move, once, to "would have warned" under the new heading (their counts kept), so the 🔧 report, 📈 and the next
// readings stop asking for what is built; a new ask a built section covers counts as "would have warned" for it; an ask nothing covers
// stays an ask; odds are still never asked for. The aliases are whole names ("ZONE COVERAGE TARGETS" is narrower: still an ask);
// an alias an older tab writes after the move goes on the next load; an ask under a section's own name, made with that section in the
// briefing, is a take-deeper ask and stays one (filed under the section's name, its words kept). Plain Node, no installs.
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const src = fs.readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');

(async () => {
  const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
  const old = (add, warned = {}) => ({ games: 6, calibV: 2, rec: { spread: { w: 3, l: 3 } }, calib: {}, fix: { misses: 9, warned, add } }); // (a record kept before 1.25: no mark)
  const store = {
    settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true },
    'learn:nba': old({
      'THREE-POINT VARIANCE': { n: 2, what: 'how often each side shoots under 30% from three', last: 'CLE -7.5', at: 100 },
      'TEAM THREE-POINT VARIANCE': { n: 1, what: '3P% game to game', last: 'IND Over 112.5', at: 200 },
      'BLOWOUT MINUTES': { n: 3, what: "starters' minutes when it's decided by 20+", last: 'Mitchell Over 27.5 pts', at: 150 },
      'ZONE DEFENSE': { n: 2, what: 'lowest scoring against top-10 defences', last: 'CLE Over 115.5', at: 120 }, // (TRANSITION DEFENSE until 1.68.0 (j) built it)
      'BENCH RUNS': { n: 1, what: 'how often each bench gives up an 8-0 run', last: 'CLE 2Q -1.5', at: 130 }, 'CLUTCH FT%': { n: 2, what: 'free throws in the last 5 minutes', last: 'IND +2.5', at: 140 }, // (1.68.0 (j): built now — they move)
      'TARGET SHARE': { n: 1, what: 'a football ask in the wrong sport', last: 'x', at: 90 },
    }, { 'QUARTER SCORING': { n: 4, last: 'CLE 1Q -1.5', at: 50 } }),
    'learn:nfl': old({
      'TARGET SHARE': { n: 2, what: "each receiver's share of the targets, last 5", last: 'Nacua Over 6.5 rec', at: 300 },
      'RUSH SHARE SPLIT': { n: 1, what: 'carries between the backs', last: 'Williams Over 60.5 rush yds', at: 310 },
      'CATCH RATE': { n: 1, what: 'catches per target', last: 'Kupp Over 5.5 rec', at: 320 },
      'ZONE COVERAGE TARGETS': { n: 1, what: 'the top target against a top-10 pass defence', last: 'y', at: 330 },
    }),
  };
  const S = load(['FIX_BUILT', 'FIX_BUILT_V', 'fixCover', 'fixBuilt', 'noteFix', 'getLearn', 'fixTop', 'learnBlock', 'recordHtml', 'diagReport', 'updateLearn', 'diag'], store);

  // ---- the map points at sections that exist
  check('every section the map names is a "# " heading the briefing really writes', S.FIX_BUILT.length >= 13 && S.FIX_BUILT.every(b => src.includes(`\\n# ${b.to} (`) || src.includes(`\\n# ${b.to}\\n`)), S.FIX_BUILT.filter(b => !src.includes(`\\n# ${b.to} (`) && !src.includes(`\\n# ${b.to}\\n`)).map(b => b.to)); // (DEFENSE VS POSITION's heading has no parenthesis)
  check('…each only in the sports that section runs in (basketball\'s threes not in football, hockey\'s shot volume not in soccer)',
    S.fixCover('THREE-POINT VARIANCE', 'nba') === 'THREE-POINT VARIANCE & FREE THROWS' && S.fixCover('THREE-POINT VARIANCE', 'nfl') === null && S.fixCover('SHOT SUPPRESSION', 'nhl') === 'SHOT VOLUME & SCORE STATE' && S.fixCover('SHOT SUPPRESSION', 'soccer') === null
    && S.fixCover('LEAD DECAY', 'nfl') === 'HALVES & LEAD SWINGS' && S.fixCover('LEAD DECAY', 'nhl') === null);
  const ASKED = [['nba', 'THREE-POINT DEPENDENCE', 'THREE-POINT VARIANCE & FREE THROWS'], ['nba', 'N-POINT VARIANCE', 'THREE-POINT VARIANCE & FREE THROWS'], ['nba', 'FT RATE ALLOWED', 'THREE-POINT VARIANCE & FREE THROWS'], ['nba', 'FOUL DISCIPLINE', 'THREE-POINT VARIANCE & FREE THROWS'],
    ['wnba', 'CLOSE-GAME MINUTES', 'MINUTES BY GAME SCRIPT'], ['ncaam', 'MINUTES IN CLOSE GAMES', 'MINUTES BY GAME SCRIPT'], ['nba', 'BLOWOUT MINUTES DECAY', 'MINUTES BY GAME SCRIPT'], ['nba', 'TEAM BLOWOUT MINUTES', 'MINUTES BY GAME SCRIPT'],
    ['nba', 'STEAL DISTRIBUTION', 'STEALS & ASSISTS SPREAD'], ['ncaaw', 'ASSIST SHARE', 'STEALS & ASSISTS SPREAD'],
    ['nba', 'SECOND-HALF SWING', 'HALVES & LEAD SWINGS'], ['nba', 'NND-HALF FADE', 'HALVES & LEAD SWINGS'], ['nba', 'NTH-QUARTER MARGIN', 'HALVES & LEAD SWINGS'], ['nba', 'FIRST-HALF SCORING SHARE', 'HALVES & LEAD SWINGS'], ['nba', 'TRAILING-TEAM SECOND-HALF SCORING', 'HALVES & LEAD SWINGS'],
    ['ncaaf', 'RUSH SHARE SPLIT', 'TARGET & CARRY SHARE'], ['nfl', 'CATCH RATE', 'TARGET & CARRY SHARE'], ['nfl', 'SCORING BURSTS', 'SCORING BURSTS'],
    ['soccer', 'XG GAP PERSISTENCE', 'XG & COMEBACKS'], ['soccer', 'XG DOMINANCE PERSISTENCE', 'XG & COMEBACKS'], ['soccer', 'TRAILING-SIDE SHOT LIFT', 'TRAILING-SIDE PRESSURE'], ['soccer', 'LIVE CHANCE RATE', 'TRAILING-SIDE PRESSURE'],
    ['soccer', 'SET-PIECE TAKERS', 'PENALTIES & SET-PIECE TAKERS'], ['soccer', 'KEEPER XGOTA', 'KEEPERS VS EXPECTED'], ['soccer', 'KEEPER LOAD REGRESSION', 'KEEPERS VS EXPECTED'],
    ['soccer', 'COMEBACKS AWAY FROM HOME', 'XG & COMEBACKS'], // (1.67.0 (g): built — XG & COMEBACKS' "by venue" line; this ask was listed below as one nothing built covered)
    // (1.68.0 (j): basketball's six — each under its own name and the names the reviews asked under)
    ['nba', 'PACE BY QUARTER', 'PACE BY QUARTER'], ['ncaam', 'PACE BY HALF', 'PACE BY QUARTER'], ['wnba', 'POSSESSIONS BY QUARTER', 'PACE BY QUARTER'], ['nba', 'NTH-QUARTER PACE', 'PACE BY QUARTER'], ['ncaaw', 'QUARTERLY PACE', 'PACE BY QUARTER'],
    ['nba', 'BENCH RUNS', 'BENCH RUNS'], ['ncaam', 'BENCH UNIT RUNS', 'BENCH RUNS'], ['nba', 'SECOND-UNIT RUNS', 'BENCH RUNS'], ['wnba', 'RUNS WITH THE BENCH ON', 'BENCH RUNS'],
    ['nba', 'CLUTCH FREE THROWS', 'CLUTCH FREE THROWS'], ['nba', 'CLUTCH FT%', 'CLUTCH FREE THROWS'], ['ncaam', 'CLUTCH FREE-THROW SHOOTING', 'CLUTCH FREE THROWS'], ['nba', 'FREE THROWS IN CLUTCH TIME', 'CLUTCH FREE THROWS'], ['ncaaw', 'LATE-GAME FREE THROWS', 'CLUTCH FREE THROWS'],
    ['nba', 'LEAD PROTECTION IN CLUTCH', 'LEAD PROTECTION IN CLUTCH'], ['nba', 'CLUTCH LEAD PROTECTION', 'LEAD PROTECTION IN CLUTCH'], ['ncaam', 'LATE-LEAD HOLD RATE', 'LEAD PROTECTION IN CLUTCH'], ['wnba', 'CLOSING OUT LEADS', 'LEAD PROTECTION IN CLUTCH'],
    ['nba', 'TRANSITION DEFENSE', 'TRANSITION DEFENSE'], ['nba', 'TRANSITION DEFENCE', 'TRANSITION DEFENSE'], ['nba', 'FAST-BREAK POINTS ALLOWED', 'TRANSITION DEFENSE'], ['nba', 'POINTS IN TRANSITION', 'TRANSITION DEFENSE'],
    ['nba', 'MINUTES PROJECTION FOR RETURNING STARTERS', 'MINUTES FOR RETURNING STARTERS'], ['nba', 'MINUTES PROJECTION AFTER INJURY', 'MINUTES FOR RETURNING STARTERS'], ['nba', 'INJURY MINUTES PROJECTION', 'MINUTES FOR RETURNING STARTERS'], ['ncaam', 'RETURNING STARTER MINUTES', 'MINUTES FOR RETURNING STARTERS'], ['wnba', 'STARTERS BACK FROM INJURY', 'MINUTES FOR RETURNING STARTERS'],
    // (…and the older names that stay with their own sections: LEAD PROTECTION is HALVES & LEAD SWINGS', SCORING RUNS RUNS & BIG QUARTERS', 1ST-QUARTER PACE FIRST QUARTERS', BENCH POINTS SECOND QUARTERS & BENCH UNITS')
    ['nba', 'LEAD PROTECTION', 'HALVES & LEAD SWINGS'], ['nba', 'SCORING RUNS', 'RUNS & BIG QUARTERS'], ['nba', 'NST-QUARTER PACE', 'FIRST QUARTERS'], ['nba', 'BENCH POINTS', 'SECOND QUARTERS & BENCH UNITS'], ['nba', 'RETURN MINUTES', 'RETURN FROM TIME OFF'],
    ['nhl', 'FACEOFF PACE', 'FACEOFF PACE'], ['nhl', 'FACE-OFF WIN RATE', 'FACEOFF PACE'], ['nhl', 'FACEOFFS WON PER GAME', 'FACEOFF PACE'], ['nhl', 'CENTER FACEOFFS', 'FACEOFF PACE'], ['nhl', 'SHOT SHARE BY SCORE', 'SHOT VOLUME & SCORE STATE'], ['nhl', 'SHOT-VOLUME TREND', 'SHOT VOLUME & SCORE STATE'], ['nhl', 'BLOCK VOLUME', 'SHOT VOLUME & SCORE STATE'], ['nhl', 'PP CONVERSION VS PK', 'SPECIAL TEAMS MATCHUP'], ['nhl', 'REMAINING-GOALS PACE', 'LATE GOALS & EMPTY NETS'], ['nhl', 'EMPTY-NET GOALS', 'LATE GOALS & EMPTY NETS'], ['soccer', 'COMEBACKS', 'XG & COMEBACKS'], ['nba', 'TEAM THREE-POINT VARIANCE', 'THREE-POINT VARIANCE & FREE THROWS']];
  check('…the names the reviews asked under (as the learner writes them: "2nd" as NND, "4th" as NTH, "3-point" as N-POINT) find their section', ASKED.every(([sp, n, to]) => S.fixCover(n, sp) === to), ASKED.filter(([sp, n, to]) => S.fixCover(n, sp) !== to).map(([sp, n]) => `${sp} ${n} → ${S.fixCover(n, sp)}`));
  const NOT = [['nba', 'ZONE DEFENSE'], ['nba', 'BENCH MINUTES'], ['nba', 'BENCH LAPSES'], ['nba', 'POSSESSION LENGTH'], ['nba', 'CLUTCH SHOOTING'], // (1.50 built FOUL TROUBLE LOAD: FOUL TROUBLE & MINUTES; 1.68.0 (j) built TRANSITION DEFENSE, BENCH RUNS, PACE BY QUARTER, CLUTCH FREE THROWS — on the list above now)
    // ("REBOUND CHANCES" is built in 1.26: REBOUND & ASSIST CHANCES) ['nba', 'FIRST-TO-SECOND HALF PACE SHIFT'], ['nba', 'INJURY-ADJUSTED MINUTES'],
    ['nfl', 'ZONE COVERAGE TARGETS'], // (1.50 built LIVE PACE: FAST STARTS & GOALS STILL TO COME; 1.67.0 (f) built FACEOFF PACE — on the list above now)
    ['nhl', 'GOALIE REST'], ['soccer', 'LINE-UPS'],
    // (narrower asks that merely contain an alias: nothing builds them — minutes limits are MINUTES WATCH's subject, not game script)
    ['nba', 'MINUTES PROJECTION FOR TWO-WAY PLAYERS'], ['nba', 'LEAD PROTECTION RATE BY OPPONENT'], ['nba', 'PACE BY QUARTER VS TOP DEFENCES'],
    ['nfl', 'ZONE COVERAGE TARGETS'], ['nba', 'LEAD PROTECTION IN TRANSITION'], // (1.67.0 (g): 'COMEBACKS AWAY FROM HOME' moved to ASKED — built; 1.68.0 (j): the returning starters' and LEAD PROTECTION IN CLUTCH too)
    // (1.68.0 (j): TRANSITION DEFENSE is the NBA's only — Real's college boxes list no fast-break points, the WNBA's are not confirmed: still an ask there)
    ['ncaam', 'TRANSITION DEFENSE'], ['ncaaw', 'FAST-BREAK POINTS ALLOWED'], ['wnba', 'TRANSITION DEFENSE'], ['nhl', 'BENCH RUNS'], ['nfl', 'PACE BY QUARTER']];
  check('…and an ask nothing built covers stays an ask (an alias is the whole name, not part of a narrower one)', NOT.every(([sp, n]) => S.fixCover(n, sp) === null), NOT.filter(([sp, n]) => S.fixCover(n, sp)).map(([sp, n]) => `${sp} ${n} → ${S.fixCover(n, sp)}`));

  // ---- an old record: its asks for what is built move to "would have warned" under the new heading, once
  const L = S.getLearn('nba'), F = L.fix, st = store['learn:nba'].fix;
  check('an old record\'s "THREE-POINT VARIANCE" asks (2 + "TEAM THREE-POINT VARIANCE" 1) are now "would have warned: THREE-POINT VARIANCE & FREE THROWS ×3", the newest example kept',
    F.warned['THREE-POINT VARIANCE & FREE THROWS']?.n === 3 && F.warned['THREE-POINT VARIANCE & FREE THROWS'].last === 'IND Over 112.5' && !F.add['THREE-POINT VARIANCE'] && !F.add['TEAM THREE-POINT VARIANCE'], F.warned);
  check('…"BLOWOUT MINUTES" ×3 is MINUTES BY GAME SCRIPT ×3; what was already there (QUARTER SCORING ×4) and the misses count are untouched',
    F.warned['MINUTES BY GAME SCRIPT']?.n === 3 && !F.add['BLOWOUT MINUTES'] && F.warned['QUARTER SCORING']?.n === 4 && F.misses === 9, { warned: Object.keys(F.warned), misses: F.misses });
  check('…"ZONE DEFENSE" (not built) stays an ask, and so does a football ask in a basketball record ("TARGET SHARE")', F.add['ZONE DEFENSE']?.n === 2 && F.add['TARGET SHARE']?.n === 1 && Object.keys(F.add).length === 2, Object.keys(F.add));
  check('…1.68.0 (j): the old record\'s "BENCH RUNS" and "CLUTCH FT%" asks are "would have warned" under BENCH RUNS and CLUTCH FREE THROWS now', F.warned['BENCH RUNS']?.n === 1 && F.warned['CLUTCH FREE THROWS']?.n === 2 && !F.add['BENCH RUNS'] && !F.add['CLUTCH FT%'], { warned: Object.keys(F.warned), add: Object.keys(F.add) });
  check('…saved, with the mark that it was done (the record is moved once)', st.v === S.FIX_BUILT_V && st.warned['THREE-POINT VARIANCE & FREE THROWS']?.n === 3 && !st.add['BLOWOUT MINUTES'] && st.add['ZONE DEFENSE'], { v: st.v, add: Object.keys(st.add) });
  const Lf = S.getLearn('nfl').fix;
  check('an old football record: "TARGET SHARE" ×2, "RUSH SHARE SPLIT" and "CATCH RATE" are TARGET & CARRY SHARE ×4; "ZONE COVERAGE TARGETS" stays an ask',
    Lf.warned['TARGET & CARRY SHARE']?.n === 4 && Lf.warned['TARGET & CARRY SHARE'].last === 'Kupp Over 5.5 rec' && JSON.stringify(Object.keys(Lf.add)) === '["ZONE COVERAGE TARGETS"]', { warned: Lf.warned, add: Object.keys(Lf.add) });
  { const ref = store['learn:nba']; S.getLearn('nba');
    check('…a record already moved, with nothing to move, is not written again', store['learn:nba'] === ref); }
  store['learn:nba'].fix.add['LEAD DECAY'] = { n: 1, what: 'w', last: 'l', at: 400 }; // (written by a tab still on an older version, after the move)
  { const g1 = S.getLearn('nba').fix, s1 = store['learn:nba'].fix;
    check('…an alias an older tab writes after the move ("LEAD DECAY") goes on the next load, and is saved', !g1.add['LEAD DECAY'] && g1.warned['HALVES & LEAD SWINGS']?.n === 1 && !s1.add['LEAD DECAY'] && s1.warned['HALVES & LEAD SWINGS']?.n === 1, { add: Object.keys(g1.add), warned: g1.warned['HALVES & LEAD SWINGS'] }); }
  store['learn:nba'].fix.add['MINUTES BY GAME SCRIPT'] = { n: 1, what: 'split it by quarter', last: 'l', at: 410 }; // (asked with the section in the briefing: take it deeper)
  { const g2 = S.getLearn('nba').fix;
    check('…but an ask under a section\'s own name, in a record moved since that section was built, is a take-deeper ask: left alone', g2.add['MINUTES BY GAME SCRIPT']?.what === 'split it by quarter' && g2.warned['MINUTES BY GAME SCRIPT']?.n === 3, { add: g2.add['MINUTES BY GAME SCRIPT'], warned: g2.warned['MINUTES BY GAME SCRIPT'] }); }
  delete store['learn:nba'].fix.add['MINUTES BY GAME SCRIPT']; delete store['learn:nba'].fix.warned['HALVES & LEAD SWINGS'];
  store['learn:ncaaf'] = old({ 'SCORING BURSTS': { n: 2, what: 'points in 5-minute bursts', last: 'x', at: 500 } });
  { const g3 = S.getLearn('ncaaf').fix;
    check('…an old record\'s ask under the section\'s exact name (asked before it was built) moves once', g3.warned['SCORING BURSTS']?.n === 2 && !g3.add['SCORING BURSTS'] && store['learn:ncaaf'].fix.v === S.FIX_BUILT_V, g3);
    store['learn:ncaaf'].fix.add['SCORING BURSTS'] = { n: 1, what: 'by quarter', last: 'y', at: 600 };
    const g4 = S.getLearn('ncaaf').fix;
    check('…and once moved, the same name asked again later (the section in the briefing) stays an ask', g4.add['SCORING BURSTS']?.what === 'by quarter' && g4.warned['SCORING BURSTS']?.n === 2, g4); }
  delete store['learn:ncaaf'];
  { const big = { fix: { misses: 90, add: { 'BLOWOUT MINUTES': { n: 1, at: 1 } }, warned: Object.fromEntries(Array.from({ length: 80 }, (_, i) => [`READING ${i}`, { n: 5, at: 9 }])) } };
    S.fixBuilt(big, 'nba');
    check('…a full list (80 names) still takes the section moved in — at most 80 kept', Object.keys(big.fix.warned).length === 80 && big.fix.warned['MINUTES BY GAME SCRIPT']?.n === 1, Object.keys(big.fix.warned).length); }

  // ---- what the next readings, 📈 and the 🔧 report say now
  const lb = S.learnBlock('nba'), lbAdd = (lb.match(/Readings your misses asked for[^\n]*/) || [''])[0];
  check('the next readings are told to weigh the built sections more, and asked only for what isn\'t built', /weigh these more: [^\n]*THREE-POINT VARIANCE & FREE THROWS ×3/.test(lb) && /MINUTES BY GAME SCRIPT ×3/.test(lb) && /ZONE DEFENSE — lowest scoring/.test(lbAdd) && !/THREE-POINT VARIANCE|BLOWOUT MINUTES/.test(lbAdd), lbAdd);
  const rh = txtOf(S.recordHtml()), rhAdd = (rh.match(/Readings to add or take deeper:[^(]*/) || [''])[0];
  check('…📈\'s "What would have helped" shows them as readings that would have warned, and asks only for the rest', /Readings that would have warned — weighed more from now on: [^\n]*THREE-POINT VARIANCE & FREE THROWS ×3 · MINUTES BY GAME SCRIPT ×3/.test(rh) && /ZONE DEFENSE ×2/.test(rhAdd) && !/THREE-POINT VARIANCE|BLOWOUT MINUTES/.test(rhAdd), rhAdd);
  const dr = S.diagReport();
  check('…and the 🔧 report stops asking for what is built (THREE-POINT VARIANCE, BLOWOUT MINUTES, TARGET SHARE in football) but still asks for the rest',
    !/add \/ take deeper: (THREE-POINT VARIANCE|TEAM THREE-POINT VARIANCE|BLOWOUT MINUTES) /.test(dr) && !/\[nfl\] add \/ take deeper: (TARGET SHARE|RUSH SHARE SPLIT|CATCH RATE) /.test(dr)
    && /\[nba\] would have warned: THREE-POINT VARIANCE & FREE THROWS ×3/.test(dr) && /\[nfl\] would have warned: TARGET & CARRY SHARE ×4/.test(dr) && /\[nba\] add \/ take deeper: ZONE DEFENSE ×2/.test(dr) && /\[nfl\] add \/ take deeper: ZONE COVERAGE TARGETS ×1/.test(dr),
    (dr.match(/^\[n(ba|fl)\] .*$/gm) || []).map(x => x.slice(0, 70)));

  // ---- new asks, from a review
  // (a reading made before 1.25: the briefing had none of the new sections)
  const PRE = ['GAME', 'MINUTES WATCH', 'GAME FLOW'], NOW = ['GAME', 'MINUTES WATCH', 'MINUTES BY GAME SCRIPT', 'THREE-POINT VARIANCE & FREE THROWS', 'GAME FLOW'];
  const N = {}, nba = (m, sections = PRE) => S.noteFix(N, { pick: 'p', flagged: 'no', underestimated: 'u', reading: '', add: '', ...m }, { sport: 'nba', names, sections });
  nba({ add: "BLOWOUT MINUTES: starters' minutes when the game is decided by 20+" });
  check('a new ask "BLOWOUT MINUTES: …" counts as "would have warned: MINUTES BY GAME SCRIPT", not as one to build', N.fix.warned['MINUTES BY GAME SCRIPT']?.n === 1 && !N.fix.add['BLOWOUT MINUTES'] && N.fix.v === S.FIX_BUILT_V, N.fix);
  nba({ add: 'IND THREE-POINT VARIANCE — how often IND goes cold from three' }); nba({ add: '4th-quarter margin: how much a 10-point lead shrinks' }); nba({ reading: 'SECOND-HALF FADE' });
  check('…the game\'s own team made generic ("IND THREE-POINT VARIANCE"), "4th" read as a number, and a "reading" named that wasn\'t in the briefing but is built now', N.fix.warned['THREE-POINT VARIANCE & FREE THROWS']?.n === 1 && N.fix.warned['HALVES & LEAD SWINGS']?.n === 2 && !Object.keys(N.fix.add).length, { warned: N.fix.warned, add: Object.keys(N.fix.add) });
  nba({ reading: 'MINUTES BY GAME SCRIPT', add: 'BLOWOUT MINUTES: the same thing asked again' });
  check('…one miss that names the section and asks for what it covers counts once', N.fix.warned['MINUTES BY GAME SCRIPT']?.n === 2 && !Object.keys(N.fix.add).length, N.fix.warned['MINUTES BY GAME SCRIPT']);
  nba({ add: 'MINUTES BY GAME SCRIPT: split it by quarter' }, NOW);
  check('…a section that was in that briefing and is asked for again stays an ask (take it deeper)', N.fix.add['MINUTES BY GAME SCRIPT']?.n === 1 && N.fix.add['MINUTES BY GAME SCRIPT'].what === 'split it by quarter' && N.fix.warned['MINUTES BY GAME SCRIPT']?.n === 2, N.fix.add);
  nba({ reading: 'MINUTES BY GAME SCRIPT', add: 'BLOWOUT MINUTES: split by the opponent\'s strength' }, NOW);
  check('…and so does one under another name the section answers to ("BLOWOUT MINUTES"), with the section in the briefing: filed under the section\'s name, its words kept; the reading named counts too',
    N.fix.add['MINUTES BY GAME SCRIPT']?.n === 2 && N.fix.add['MINUTES BY GAME SCRIPT'].what === 'split by the opponent\'s strength' && N.fix.warned['MINUTES BY GAME SCRIPT']?.n === 3 && !N.fix.add['BLOWOUT MINUTES'], { add: N.fix.add, warned: N.fix.warned['MINUTES BY GAME SCRIPT'] });
  nba({ reading: 'GAME', add: '3PT VARIANCE: by the opponent\'s three-point defence' }, NOW);
  check('…(another reading named): "3PT VARIANCE" is THREE-POINT VARIANCE & FREE THROWS, in the briefing — a take-deeper ask, not a "would have warned"',
    N.fix.add['THREE-POINT VARIANCE & FREE THROWS']?.what === 'by the opponent\'s three-point defence' && N.fix.warned['THREE-POINT VARIANCE & FREE THROWS']?.n === 1, { add: N.fix.add['THREE-POINT VARIANCE & FREE THROWS'], warned: N.fix.warned['THREE-POINT VARIANCE & FREE THROWS'] });
  { const moved = S.fixBuilt(N, 'nba');
    check('…the next load leaves those take-deeper asks where they are (fixBuilt moves nothing in a record marked with this version)', !moved.length && N.fix.add['MINUTES BY GAME SCRIPT']?.n === 2 && !!N.fix.add['THREE-POINT VARIANCE & FREE THROWS'], moved); }
  nba({ add: 'ZONE DEFENSE: lowest scoring against top-10 defences' });
  check('…an ask nothing covers stays an ask', N.fix.add['ZONE DEFENSE']?.n === 1 && N.fix.add['ZONE DEFENSE'].what === 'lowest scoring against top-10 defences', N.fix.add['ZONE DEFENSE']);
  const So = {}, Ho = {};
  S.noteFix(So, { pick: 'p', add: "SHOT SUPPRESSION: shots allowed against the opponent's usual" }, { sport: 'soccer', names, sections: ['GAME'] });
  S.noteFix(Ho, { pick: 'p', add: "SHOT SUPPRESSION: shots allowed against the opponent's usual" }, { sport: 'nhl', names, sections: ['GAME'] });
  check('…by sport: "SHOT SUPPRESSION" is hockey\'s SHOT VOLUME & SCORE STATE, but still an ask in soccer', Ho.fix.warned['SHOT VOLUME & SCORE STATE']?.n === 1 && So.fix.add['SHOT SUPPRESSION']?.n === 1 && !So.fix.warned['SHOT VOLUME & SCORE STATE']);
  const Od = {};
  S.noteFix(Od, { pick: 'p', add: 'TARGET SHARE vs prop lines: how often he beats his line' }, { sport: 'nfl', names, sections: ['GAME'] });
  check('…an ask built on betting lines is still never counted, built section or not', !Object.keys(Od.fix.warned).length && !Object.keys(Od.fix.add).length && Object.values(S.diag.items || {}).some(x => /built on odds/.test(x.kind)), Od.fix);
  S.updateLearn('wnba', 'pre', { picks: [], misses: [{ pick: 'LV -4.5', flagged: 'no', underestimated: 'u', reading: '', add: 'LEAD DECAY: how much a halftime lead shrinks' }] }, { sport: 'wnba', names, sections: ['GAME'], pred: {} });
  const W = S.getLearn('wnba').fix;
  check('…and through the review\'s own path (updateLearn, by its sport): "LEAD DECAY" is HALVES & LEAD SWINGS in a new record, already marked', W.warned['HALVES & LEAD SWINGS']?.n === 1 && !Object.keys(W.add).length && W.v === S.FIX_BUILT_V, W);

  // ---- 1.25 review: "EMPTY-NET( GOALS?| RATE)?" — the space inside the group is part of the name (only the top-level " | " separates
  // aliases), so "EMPTY-NET RATE" is LATE GOALS & EMPTY NETS — not a reading to build — and "EMPTY-NETRATE" is nothing
  check('"EMPTY-NET RATE", "EMPTY NET RATE" and "TEAM EMPTY-NET RATE" find LATE GOALS & EMPTY NETS in hockey; the run-together "EMPTY-NETRATE" finds nothing',
    ['EMPTY-NET RATE', 'EMPTY NET RATE', 'TEAM EMPTY-NET RATE', 'EMPTY-NET', 'EMPTY NET GOALS'].every(n => S.fixCover(n, 'nhl') === 'LATE GOALS & EMPTY NETS') && S.fixCover('EMPTY-NETRATE', 'nhl') === null && S.fixCover('EMPTY-NET RATE', 'soccer') === null,
    ['EMPTY-NET RATE', 'EMPTY NET RATE', 'TEAM EMPTY-NET RATE', 'EMPTY-NETRATE'].map(n => `${n} → ${S.fixCover(n, 'nhl')}`));
  { const st2 = { settings: store.settings, 'learn:nhl': old({ 'EMPTY-NET RATE': { n: 3, what: 'how often the side ahead by one adds an empty-netter', last: 'BOS -1.5', at: 500 }, 'EMPTY-NET GOALS': { n: 1, what: 'empty-net goals for and against', last: 'NYR Over 5.5', at: 400 } }) };
    const S2 = load(['getLearn', 'learnBlock', 'noteFix'], st2), F2 = S2.getLearn('nhl').fix;
    check('…an NHL record from before 1.25 with "EMPTY-NET RATE" ×3 and "EMPTY-NET GOALS" ×1: both are "would have warned: LATE GOALS & EMPTY NETS ×4", neither still asked for (the newest example kept)',
      F2.warned['LATE GOALS & EMPTY NETS']?.n === 4 && F2.warned['LATE GOALS & EMPTY NETS'].last === 'BOS -1.5' && !Object.keys(F2.add).length && /weigh these more: [^\n]*LATE GOALS & EMPTY NETS ×4/.test(S2.learnBlock('nhl')) && !/EMPTY-NET RATE/.test(S2.learnBlock('nhl')), { warned: F2.warned, add: F2.add });
    const N2 = {};
    S2.noteFix(N2, { pick: 'p', add: 'Empty-net rate: how often a one-goal lead becomes two late' }, { sport: 'nhl', names, sections: ['GAME', 'GAME FLOW'] });
    check('…and a new review asking "Empty-net rate: …" counts as "would have warned: LATE GOALS & EMPTY NETS", not as a reading to build', N2.fix.warned['LATE GOALS & EMPTY NETS']?.n === 1 && !Object.keys(N2.fix.add).length, N2.fix); }

  // ---- 1.26 review: a section already in the briefing before 1.26 (SCORING MODEL, PACE & EFFICIENCY, WITH / WITHOUT — deepened, not new)
  // that 1.26 only gives new aliases keeps its own-name asks as take-deeper asks: a 1.25 record (v 1) keeps them in "add", only the
  // aliases move; a section that is new in 1.26 (REBOUND & ASSIST CHANCES) still moves its own name once; a 1.25 section given 1.26
  // aliases (soccer's TRAILING-SIDE PRESSURE) keeps its own name too
  { const v1 = (add) => ({ games: 6, calibV: 2, rec: {}, calib: {}, fix: { misses: 5, warned: {}, add, v: 1 } });
    const st3 = { settings: store.settings,
      'learn:nba': v1({ 'PACE & EFFICIENCY': { n: 2, what: 'pace by quarter', last: 'a', at: 10 }, 'WITH / WITHOUT': { n: 1, what: 'his usage without the point guard', last: 'b', at: 11 }, 'SCORING MODEL': { n: 3, what: 'weigh the bench', last: 'c', at: 12 },
        'PACE MATCHUP': { n: 1, what: 'pace against pace', last: 'd', at: 13 }, 'REBOUND & ASSIST CHANCES': { n: 1, what: 'rebound chances', last: 'e', at: 14 } }),
      'learn:soccer': v1({ 'TRAILING-SIDE PRESSURE': { n: 2, what: 'by minute', last: 'f', at: 15 }, 'CORNERS BY GAME STATE': { n: 1, what: 'corners when behind', last: 'g', at: 16 } }),
      'learn:mlb': { games: 3, calibV: 2, rec: {}, calib: {}, fix: { misses: 2, warned: {}, add: { 'PITCHING STAFF & PARK': { n: 1, what: 'by park', last: 'h', at: 17 } } } } }; // (a record from before 1.25: no mark)
    const S3 = load(['getLearn', 'fixCover'], st3), F3 = S3.getLearn('nba').fix, G3 = S3.getLearn('soccer').fix, M3 = S3.getLearn('mlb').fix;
    check('a 1.25 record\'s asks under PACE & EFFICIENCY, WITH / WITHOUT and SCORING MODEL\'s own names stay asks (their words kept) — they were in the briefing when asked',
      F3.add['PACE & EFFICIENCY']?.what === 'pace by quarter' && F3.add['WITH / WITHOUT']?.n === 1 && F3.add['SCORING MODEL']?.what === 'weigh the bench' && !F3.warned['SCORING MODEL'] && !F3.warned['WITH / WITHOUT'], { add: Object.keys(F3.add), warned: F3.warned });
    check('…while the new alias ("PACE MATCHUP") moves to PACE & EFFICIENCY, and a section new in 1.26 (REBOUND & ASSIST CHANCES) moves its own name once',
      !F3.add['PACE MATCHUP'] && F3.warned['PACE & EFFICIENCY']?.n === 1 && !F3.add['REBOUND & ASSIST CHANCES'] && F3.warned['REBOUND & ASSIST CHANCES']?.n === 1 && F3.v === S.FIX_BUILT_V, F3);
    check('…soccer: TRAILING-SIDE PRESSURE (built in 1.25) keeps its own-name ask; "CORNERS BY GAME STATE" (a 1.26 alias) moves', G3.add['TRAILING-SIDE PRESSURE']?.what === 'by minute' && !G3.add['CORNERS BY GAME STATE'] && G3.warned['TRAILING-SIDE PRESSURE']?.n === 1, G3);
    check('…and a record from before 1.25 asking for PITCHING STAFF & PARK (in the briefing since before 1.25) keeps it as an ask', M3.add['PITCHING STAFF & PARK']?.what === 'by park' && !M3.warned['PITCHING STAFF & PARK'], M3);
    check('fixCover: the deepened sections\' own names never move, whatever the record\'s mark; their aliases always do',
      ['SCORING MODEL', 'PACE & EFFICIENCY', 'WITH / WITHOUT'].every(n => S3.fixCover(n, 'nba', 0) === null && S3.fixCover(n, 'nba', 1) === null) && S3.fixCover('BLOWOUT CHANCE', 'nba', 1) === 'SCORING MODEL' && S3.fixCover('MINUTES REDISTRIBUTION', 'wnba', 1) === 'WITH / WITHOUT' && S3.fixCover('REBOUND & ASSIST CHANCES', 'nba', 1) === 'REBOUND & ASSIST CHANCES' && S3.fixCover('REBOUND & ASSIST CHANCES', 'nba', 2) === null); }
  { const st = { settings: { minConf: 60, learn: true }, 'learn:nhl': { games: 6, calibV: 2, rec: {}, calib: {}, fix: { misses: 5, warned: {}, v: 1, add: { 'ICE TIME & ROLE TREND': { n: 2, what: 'his ice time by score state', last: 'a', at: 10 }, 'SHOTS PER 60': { n: 1, what: 'shots per 60', last: 'b', at: 11 } } } } };
    const F = load(['getLearn'], st).getLearn('nhl').fix;
    check('NHL: a 1.25 record\'s take-deeper ask for ICE TIME & ROLE TREND (a section 1.24 already had) stays an ask with its words; its new alias SHOTS PER 60 moves to "would have warned" under it', F.add['ICE TIME & ROLE TREND']?.what === 'his ice time by score state' && !F.add['SHOTS PER 60'] && F.warned['ICE TIME & ROLE TREND']?.n >= 1, { add: Object.keys(F.add), warned: F.warned }); }
  done();
})();
