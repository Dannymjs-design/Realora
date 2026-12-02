// 1.25 — the readings the misses asked for that are built now (FIX_BUILT: asked name → the section that covers it, per sport). A record's
// old asks for them move, once, to "would have warned" under the new heading (their counts kept), so the 🔧 report, 📈 and the next
// readings stop asking for what is built; a new ask a built section covers counts as "would have warned" for it; an ask nothing covers
// stays an ask; odds are still never asked for. Plain Node, no installs.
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
      'OFFENSE FLOOR': { n: 2, what: 'lowest scoring against top-10 defences', last: 'CLE Over 115.5', at: 120 },
      'TARGET SHARE': { n: 1, what: 'a football ask in the wrong sport', last: 'x', at: 90 },
    }, { 'QUARTER SCORING': { n: 4, last: 'CLE 1Q -1.5', at: 50 } }),
    'learn:nfl': old({
      'TARGET SHARE': { n: 2, what: "each receiver's share of the targets, last 5", last: 'Nacua Over 6.5 rec', at: 300 },
      'RUSH SHARE SPLIT': { n: 1, what: 'carries between the backs', last: 'Williams Over 60.5 rush yds', at: 310 },
      'CATCH RATE': { n: 1, what: 'catches per target', last: 'Kupp Over 5.5 rec', at: 320 },
      'TARGET LEADER VS TOP DEFENSE': { n: 1, what: 'the top target against a top-10 pass defence', last: 'y', at: 330 },
    }),
  };
  const S = load(['FIX_BUILT', 'FIX_BUILT_V', 'fixCover', 'fixBuilt', 'noteFix', 'getLearn', 'fixTop', 'learnBlock', 'recordHtml', 'diagReport', 'updateLearn', 'diag'], store);

  // ---- the map points at sections that exist
  check('every section the map names is a "# " heading the briefing really writes', S.FIX_BUILT.length >= 13 && S.FIX_BUILT.every(b => src.includes(`\\n# ${b.to} (`)), S.FIX_BUILT.filter(b => !src.includes(`\\n# ${b.to} (`)).map(b => b.to));
  check('…each only in the sports that section runs in (basketball\'s threes not in football, hockey\'s shot volume not in soccer)',
    S.fixCover('THREE-POINT VARIANCE', 'nba') === 'THREE-POINT VARIANCE & FREE THROWS' && S.fixCover('THREE-POINT VARIANCE', 'nfl') === null && S.fixCover('SHOT SUPPRESSION', 'nhl') === 'SHOT VOLUME & SCORE STATE' && S.fixCover('SHOT SUPPRESSION', 'soccer') === null
    && S.fixCover('LEAD DECAY', 'nfl') === 'HALVES & LEAD SWINGS' && S.fixCover('LEAD DECAY', 'nhl') === null);
  const ASKED = [['nba', 'THREE-POINT DEPENDENCE', 'THREE-POINT VARIANCE & FREE THROWS'], ['nba', 'N-POINT VARIANCE', 'THREE-POINT VARIANCE & FREE THROWS'], ['nba', 'FT RATE ALLOWED', 'THREE-POINT VARIANCE & FREE THROWS'], ['nba', 'FOUL DISCIPLINE', 'THREE-POINT VARIANCE & FREE THROWS'],
    ['wnba', 'CLOSE-GAME MINUTES', 'MINUTES BY GAME SCRIPT'], ['ncaam', 'MINUTES IN CLOSE GAMES', 'MINUTES BY GAME SCRIPT'], ['nba', 'MINUTES PROJECTION', 'MINUTES BY GAME SCRIPT'], ['nba', 'BLOWOUT MINUTES DECAY', 'MINUTES BY GAME SCRIPT'],
    ['nba', 'STEAL DISTRIBUTION', 'STEALS & ASSISTS SPREAD'], ['ncaaw', 'ASSIST SHARE', 'STEALS & ASSISTS SPREAD'],
    ['nba', 'SECOND-HALF SWING', 'HALVES & LEAD SWINGS'], ['nba', 'NND-HALF FADE', 'HALVES & LEAD SWINGS'], ['nba', 'NTH-QUARTER MARGIN', 'HALVES & LEAD SWINGS'], ['nba', 'FIRST-HALF SCORING SHARE', 'HALVES & LEAD SWINGS'], ['nba', 'TRAILING-TEAM SECOND-HALF SCORING', 'HALVES & LEAD SWINGS'],
    ['ncaaf', 'RUSH SHARE SPLIT', 'TARGET & CARRY SHARE'], ['nfl', 'CATCH RATE', 'TARGET & CARRY SHARE'], ['nfl', 'SCORING BURSTS', 'SCORING BURSTS'],
    ['soccer', 'XG GAP PERSISTENCE', 'XG & COMEBACKS'], ['soccer', 'XG DOMINANCE PERSISTENCE', 'XG & COMEBACKS'], ['soccer', 'TRAILING-SIDE SHOT LIFT', 'TRAILING-SIDE PRESSURE'], ['soccer', 'LIVE CHANCE RATE', 'TRAILING-SIDE PRESSURE'],
    ['soccer', 'SET-PIECE TAKERS', 'PENALTIES & SET-PIECE TAKERS'], ['soccer', 'KEEPER XGOTA', 'KEEPERS VS EXPECTED'], ['soccer', 'KEEPER LOAD REGRESSION', 'KEEPERS VS EXPECTED'],
    ['nhl', 'SHOT SHARE BY SCORE', 'SHOT VOLUME & SCORE STATE'], ['nhl', 'SHOT-VOLUME TREND', 'SHOT VOLUME & SCORE STATE'], ['nhl', 'BLOCK VOLUME', 'SHOT VOLUME & SCORE STATE'], ['nhl', 'PP CONVERSION VS PK', 'SPECIAL TEAMS MATCHUP'], ['nhl', 'REMAINING-GOALS PACE', 'LATE GOALS & EMPTY NETS']];
  check('…the names the reviews asked under (as the learner writes them: "2nd" as NND, "4th" as NTH, "3-point" as N-POINT) find their section', ASKED.every(([sp, n, to]) => S.fixCover(n, sp) === to), ASKED.filter(([sp, n, to]) => S.fixCover(n, sp) !== to).map(([sp, n]) => `${sp} ${n} → ${S.fixCover(n, sp)}`));
  const NOT = [['nba', 'OFFENSE FLOOR'], ['nba', 'BENCH MINUTES'], ['nba', 'QUARTER RUNS'], ['nba', 'PACE BY QUARTER'], ['nba', 'REBOUND CHANCES'], ['nba', 'FOUL TROUBLE LOAD'], ['nba', 'FIRST-TO-SECOND HALF PACE SHIFT'], ['nba', 'INJURY-ADJUSTED MINUTES'],
    ['nfl', 'TARGET LEADER VS TOP DEFENSE'], ['nhl', 'LIVE PACE'], ['nhl', 'GOALIE REST'], ['soccer', 'LINE-UPS']];
  check('…and an ask nothing built covers stays an ask', NOT.every(([sp, n]) => S.fixCover(n, sp) === null), NOT.filter(([sp, n]) => S.fixCover(n, sp)).map(([sp, n]) => `${sp} ${n} → ${S.fixCover(n, sp)}`));

  // ---- an old record: its asks for what is built move to "would have warned" under the new heading, once
  const L = S.getLearn('nba'), F = L.fix, st = store['learn:nba'].fix;
  check('an old record\'s "THREE-POINT VARIANCE" asks (2 + "TEAM THREE-POINT VARIANCE" 1) are now "would have warned: THREE-POINT VARIANCE & FREE THROWS ×3", the newest example kept',
    F.warned['THREE-POINT VARIANCE & FREE THROWS']?.n === 3 && F.warned['THREE-POINT VARIANCE & FREE THROWS'].last === 'IND Over 112.5' && !F.add['THREE-POINT VARIANCE'] && !F.add['TEAM THREE-POINT VARIANCE'], F.warned);
  check('…"BLOWOUT MINUTES" ×3 is MINUTES BY GAME SCRIPT ×3; what was already there (QUARTER SCORING ×4) and the misses count are untouched',
    F.warned['MINUTES BY GAME SCRIPT']?.n === 3 && !F.add['BLOWOUT MINUTES'] && F.warned['QUARTER SCORING']?.n === 4 && F.misses === 9, { warned: Object.keys(F.warned), misses: F.misses });
  check('…"OFFENSE FLOOR" (not built) stays an ask, and so does a football ask in a basketball record ("TARGET SHARE")', F.add['OFFENSE FLOOR']?.n === 2 && F.add['TARGET SHARE']?.n === 1 && Object.keys(F.add).length === 2, Object.keys(F.add));
  check('…saved, with the mark that it was done (the record is moved once)', st.v === S.FIX_BUILT_V && st.warned['THREE-POINT VARIANCE & FREE THROWS']?.n === 3 && !st.add['BLOWOUT MINUTES'] && st.add['OFFENSE FLOOR'], { v: st.v, add: Object.keys(st.add) });
  const Lf = S.getLearn('nfl').fix;
  check('an old football record: "TARGET SHARE" ×2, "RUSH SHARE SPLIT" and "CATCH RATE" are TARGET & CARRY SHARE ×4; "TARGET LEADER VS TOP DEFENSE" stays an ask',
    Lf.warned['TARGET & CARRY SHARE']?.n === 4 && Lf.warned['TARGET & CARRY SHARE'].last === 'Kupp Over 5.5 rec' && JSON.stringify(Object.keys(Lf.add)) === '["TARGET LEADER VS TOP DEFENSE"]', { warned: Lf.warned, add: Object.keys(Lf.add) });
  store['learn:nba'].fix.add['LEAD DECAY'] = { n: 1, what: 'w', last: 'l', at: 400 };
  check('…once per record: an ask written into a record already moved is left where it is', !!S.getLearn('nba').fix.add['LEAD DECAY'] && !S.getLearn('nba').fix.warned['HALVES & LEAD SWINGS']);
  delete store['learn:nba'].fix.add['LEAD DECAY'];
  { const big = { fix: { misses: 90, add: { 'BLOWOUT MINUTES': { n: 1, at: 1 } }, warned: Object.fromEntries(Array.from({ length: 80 }, (_, i) => [`READING ${i}`, { n: 5, at: 9 }])) } };
    S.fixBuilt(big, 'nba');
    check('…a full list (80 names) still takes the section moved in — at most 80 kept', Object.keys(big.fix.warned).length === 80 && big.fix.warned['MINUTES BY GAME SCRIPT']?.n === 1, Object.keys(big.fix.warned).length); }

  // ---- what the next readings, 📈 and the 🔧 report say now
  const lb = S.learnBlock('nba'), lbAdd = (lb.match(/Readings your misses asked for[^\n]*/) || [''])[0];
  check('the next readings are told to weigh the built sections more, and asked only for what isn\'t built', /weigh these more: [^\n]*THREE-POINT VARIANCE & FREE THROWS ×3/.test(lb) && /MINUTES BY GAME SCRIPT ×3/.test(lb) && /OFFENSE FLOOR — lowest scoring/.test(lbAdd) && !/THREE-POINT VARIANCE|BLOWOUT MINUTES/.test(lbAdd), lbAdd);
  const rh = txtOf(S.recordHtml()), rhAdd = (rh.match(/Readings to add or take deeper:[^(]*/) || [''])[0];
  check('…📈\'s "What would have helped" shows them as readings that would have warned, and asks only for the rest', /Readings that would have warned — weighed more from now on: [^\n]*THREE-POINT VARIANCE & FREE THROWS ×3 · MINUTES BY GAME SCRIPT ×3/.test(rh) && /OFFENSE FLOOR ×2/.test(rhAdd) && !/THREE-POINT VARIANCE|BLOWOUT MINUTES/.test(rhAdd), rhAdd);
  const dr = S.diagReport();
  check('…and the 🔧 report stops asking for what is built (THREE-POINT VARIANCE, BLOWOUT MINUTES, TARGET SHARE in football) but still asks for the rest',
    !/add \/ take deeper: (THREE-POINT VARIANCE|TEAM THREE-POINT VARIANCE|BLOWOUT MINUTES) /.test(dr) && !/\[nfl\] add \/ take deeper: (TARGET SHARE|RUSH SHARE SPLIT|CATCH RATE) /.test(dr)
    && /\[nba\] would have warned: THREE-POINT VARIANCE & FREE THROWS ×3/.test(dr) && /\[nfl\] would have warned: TARGET & CARRY SHARE ×4/.test(dr) && /\[nba\] add \/ take deeper: OFFENSE FLOOR ×2/.test(dr) && /\[nfl\] add \/ take deeper: TARGET LEADER VS TOP DEFENSE ×1/.test(dr),
    (dr.match(/^\[n(ba|fl)\] .*$/gm) || []).map(x => x.slice(0, 70)));

  // ---- new asks, from a review
  const N = {}, nba = (m, sections = ['GAME', 'MINUTES WATCH', 'MINUTES BY GAME SCRIPT', 'GAME FLOW']) => S.noteFix(N, { pick: 'p', flagged: 'no', underestimated: 'u', reading: '', add: '', ...m }, { sport: 'nba', names, sections });
  nba({ add: "BLOWOUT MINUTES: starters' minutes when the game is decided by 20+" });
  check('a new ask "BLOWOUT MINUTES: …" counts as "would have warned: MINUTES BY GAME SCRIPT", not as one to build', N.fix.warned['MINUTES BY GAME SCRIPT']?.n === 1 && !N.fix.add['BLOWOUT MINUTES'] && N.fix.v === S.FIX_BUILT_V, N.fix);
  nba({ add: 'IND THREE-POINT VARIANCE — how often IND goes cold from three' }); nba({ add: '4th-quarter margin: how much a 10-point lead shrinks' }); nba({ reading: 'SECOND-HALF FADE' });
  check('…the game\'s own team made generic ("IND THREE-POINT VARIANCE"), "4th" read as a number, and a "reading" named that wasn\'t in the briefing but is built now', N.fix.warned['THREE-POINT VARIANCE & FREE THROWS']?.n === 1 && N.fix.warned['HALVES & LEAD SWINGS']?.n === 2 && !Object.keys(N.fix.add).length, { warned: N.fix.warned, add: Object.keys(N.fix.add) });
  nba({ reading: 'MINUTES BY GAME SCRIPT', add: 'BLOWOUT MINUTES: the same thing asked again' });
  check('…one miss that names the section and asks for what it covers counts once', N.fix.warned['MINUTES BY GAME SCRIPT']?.n === 2, N.fix.warned['MINUTES BY GAME SCRIPT']);
  nba({ add: 'MINUTES BY GAME SCRIPT: split it by quarter' });
  check('…a section that was in that briefing and is asked for again stays an ask (take it deeper)', N.fix.add['MINUTES BY GAME SCRIPT']?.n === 1 && N.fix.warned['MINUTES BY GAME SCRIPT']?.n === 2, N.fix.add);
  nba({ add: 'OFFENSE FLOOR: lowest scoring against top-10 defences' });
  check('…an ask nothing covers stays an ask', N.fix.add['OFFENSE FLOOR']?.n === 1 && N.fix.add['OFFENSE FLOOR'].what === 'lowest scoring against top-10 defences', N.fix.add['OFFENSE FLOOR']);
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
  done();
})();
