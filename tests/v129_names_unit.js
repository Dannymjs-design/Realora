// 1.29, unit "names" — one name per side. The user: "i see for one read it would show for example spelling out the full team name then next
// updated read only has its team abbreviations why not stick to 1? is this a prompt issue?" It was: READING_SYSTEM named keys only for
// market_reads, PICKS_SYSTEM only for markets and picks. Now
//  - all three prompts name every side by its key (READING_SYSTEM: winner.team, the score, summary, key factors, risks, basis, team fields,
//    poll picks — tennis / UFC / golf as before; PICKS_SYSTEM: reasons, against and risk too; GRADE_SYSTEM: what the Results tab shows);
//  - readings already saved read the same way: keyed(text, names) writes a side's other names as its key wherever the panel shows text —
//    whole words, longest first, never a name both sides share, never a one-word name that is a plain word, never inside a player's name or
//    another place's name, never a key changed — display only (nothing stored changes, every check reads the stored words).
const { load, check, done } = require('./_script');
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const S = load(['keyed', 'kNames', 'ky', 'brief', 'READING_SYSTEM', 'PICKS_SYSTEM', 'GRADE_SYSTEM', 'cur', 'view', 'predHtml', 'headHtml', 'teamRow', 'shownText', 'teamPickTxt',
  'riskKey', 'sideIn', 'sorted', 'boardRowHtml', 'tablesHtml', 'gameProjHtml', 'topHtml', 'watchHtml', 'foldedHtml'], { settings: { totalsHigh: false, minConf: 60, learn: true } });

// ── A. the prompts ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
{ const RS = S.READING_SYSTEM, PS = S.PICKS_SYSTEM, GS = S.GRADE_SYSTEM;
  const nl = (T, re) => (T.split('\n').find(l => re.test(l)) || '');
  const rn = nl(RS, /^Names:/), pn = nl(PS, /^Names:/), gn = nl(GS, /^Names:/);
  check('READING_SYSTEM: a "Names:" line near the top — every side by its key exactly as the briefing writes it (IU, PUR)', RS.split('\n').findIndex(l => /^Names:/.test(l)) > 0 && RS.split('\n').findIndex(l => /^Names:/.test(l)) < 5 && /key exactly as the briefing writes it \(e\.g\. IU, PUR\)/.test(rn), rn.slice(0, 120));
  check('…everywhere it names a side: winner.team, projected_score, the summary, key factors, risks, every basis, every team field, poll picks', ['winner.team', 'projected_score', 'the summary', 'key factors', 'risks', 'every basis', 'every team field', 'poll picks about a side'].every(w => rn.includes(w)), rn);
  check('…never its city, nickname or full name; players by the name Real lists', /never its city, nickname or full name/.test(rn) && /players by the name Real lists/.test(rn));
  check('…tennis / UFC winner.team stays a name, golf a player — the same as the older line that says so', /Tennis and UFC: the sides are the players \/ fighters[^.]*winner\.team is a name/.test(rn) && /golf: winner\.team is a player/.test(rn) && /For UFC and tennis, the two sides are the fighters\/players \(winner\.team is a name/.test(RS));
  check('…market_reads keep their own key rule', /Name a side by its key exactly as the briefing writes it \("TOT to score in the 1st half"/.test(RS));
  check('PICKS_SYSTEM: the same for every reason, against and risk — keys, as for markets', /^Names: a side is its key/.test(pn) && /every reason, against and risk/.test(pn) && /never its city, nickname or full name/.test(pn) && /Name teams by their key \(BOS, DAL\), whatever the line calls them/.test(PS), pn);
  check('GRADE_SYSTEM: what the Results tab shows (summary, actual, underestimated, add, playbook) names sides by their keys', /summary, every actual, underestimated and add, and the playbook/.test(gn) && /never its city, nickname or full name/.test(gn), gn); }

// ── B. keyed() on Real's shapes ────────────────────────────────────────────────────────────────────────────────────────────────────────
// (Real's shapes, as collect() builds d.names: the key, Real's team-page name — the full name in US sports, "Washington Wizards", the club's
// own in soccer, "Everton" —, its city, "city name" when the name doesn't hold the city, then the game's own names: "Wizards")
const NBA = { a: ['IND', 'Indiana Pacers', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland Cavaliers', 'Cleveland', 'Cavaliers'] };
const CBB = { a: ['IU', 'Indiana Hoosiers', 'Indiana'], h: ['PUR', 'Purdue Boilermakers', 'Purdue'] }; // (1.29, final review: Real's shape — the game object names the school, "Indiana", never the nickname)
const NHL = { a: ['LA', 'Los Angeles Kings', 'Los Angeles', 'Kings'], h: ['ANA', 'Anaheim Ducks', 'Anaheim', 'Ducks'] };
const LAX = { a: ['LAL', 'Los Angeles Lakers', 'Los Angeles', 'Lakers'], h: ['LAC', 'Los Angeles Clippers', 'Los Angeles', 'Clippers'] };
const SOC = { a: ['FUL', 'Fulham', 'London', 'London Fulham'], h: ['TOT', 'Tottenham Hotspur', 'London', 'London Tottenham Hotspur', 'Tottenham', 'Spurs'] };
const MAD = { a: ['ATM', 'Atlético Madrid', 'Madrid', 'Atlético'], h: ['RMA', 'Real Madrid', 'Madrid', 'Real'] };
const MIA = { a: ['ORL', 'Orlando Magic', 'Orlando', 'Magic'], h: ['MIA', 'Miami Heat', 'Miami', 'Heat'] };
const NFL = { a: ['PHI', 'Philadelphia Eagles', 'Philadelphia', 'Eagles'], h: ['DAL', 'Dallas Cowboys', 'Dallas', 'Cowboys'] };
const NOP = { a: ['NO', 'New Orleans Pelicans', 'New Orleans', 'Pelicans'], h: ['MEM', 'Memphis Grizzlies', 'Memphis', 'Grizzlies'] };
const NYX = { a: ['NYR', 'New York Rangers', 'New York', 'Rangers'], h: ['NYI', 'New York Islanders', 'New York', 'Islanders'] };
const K = (txt, N) => S.keyed(txt, N);
const cases = [
  ['NBA: "Indiana Pacers" → IND, "the Pacers\'" → "IND\'s", a city → its key', NBA, 'The Indiana Pacers have won 5 straight; the Pacers\' bench and Cleveland\'s defence', 'IND have won 5 straight; IND\'s bench and CLE\'s defence'],
  ['…a market and a pick: "Indiana Pacers Team Total" → "IND Team Total", "Cavaliers -4.5" → "CLE -4.5"', NBA, 'Indiana Pacers Team Total · Cavaliers -4.5 · Cleveland Cavaliers +1.5', 'IND Team Total · CLE -4.5 · CLE +1.5'],
  ['…another team named like a side is left alone ("Indiana Fever", "Indiana State", "Cleveland State", "Miami (OH)")', NBA, 'Indiana Fever and Indiana State; Cleveland State won', 'Indiana Fever and Indiana State; Cleveland State won'],
  ['…never inside a longer word ("Indianapolis", "Clevelanders")', NBA, 'Indianapolis crowd, Clevelanders', 'Indianapolis crowd, Clevelanders'],
  ['…a key already there is one key ("IND Pacers", "Pacers (IND)" → IND); keys are never changed', NBA, 'IND Pacers vs Pacers (IND) — IND and CLE', 'IND vs IND — IND and CLE'],
  ['…a reading\'s own name in capitals is untouched', NBA, 'FOUL TROUBLE RIGHT NOW: Indiana sits Siakam', 'FOUL TROUBLE RIGHT NOW: IND sits Siakam'],
  ['college: "Indiana Hoosiers" / "Indiana" → IU, "Boilermakers" → PUR, "Indiana-Purdue" → "IU-PUR"', CBB, 'Indiana Hoosiers at Purdue; Indiana beat Indiana State; the Boilermakers lost; Indiana-Purdue', 'IU at PUR; IU beat Indiana State; PUR lost; IU-PUR'],
  ['…a place word before it makes another school ("North Indiana", "West Purdue" left)', CBB, 'beat North Indiana and West Purdue', 'beat North Indiana and West Purdue'],
  ['NHL: "Los Angeles Kings" → LA, "Anaheim Ducks" / "Ducks" → ANA; "Kings" alone is a plain word, left', NHL, 'The Los Angeles Kings visit Anaheim; the Ducks lost 4 straight; the Kings\' power play', 'LA visit ANA; ANA lost 4 straight; the Kings\' power play'],
  ['LAL vs LAC: the full names and nicknames, never the "Los Angeles" both share', LAX, 'Los Angeles Lakers vs Los Angeles Clippers in Los Angeles; the Lakers beat the Clippers', 'LAL vs LAC in Los Angeles; LAL beat LAC'],
  ['soccer: "Tottenham Hotspur" / "Spurs" → TOT ("Spurs\'" → "TOT\'s"), "Tottenham Hotspur Stadium" left, the town both are in ("London") left', SOC, 'Spurs to score; Tottenham Hotspur clean sheet; Spurs\' press at Tottenham Hotspur Stadium; Fulham sit deep in London', 'TOT to score; TOT clean sheet; TOT\'s press at Tottenham Hotspur Stadium; FUL sit deep in London'],
  ['Real Madrid vs Atlético Madrid: the full names → RMA / ATM, "Atlético" → ATM; "Madrid" (both) and "Real" (a plain word) left', MAD, 'Real Madrid vs Atlético Madrid, the Madrid derby; Real press high; Atlético sit deep', 'RMA vs ATM, the Madrid derby; Real press high; ATM sit deep'],
  ['the stoplist: Miami Heat vs Orlando Magic — "the heat of the game", "Heat" and "Magic" alone untouched; the full names and cities keyed', MIA, 'In the heat of the game the Heat lean on Orlando\'s size — Miami Heat at Orlando Magic; Magic numbers', 'In the heat of the game the Heat lean on ORL\'s size — MIA at ORL; Magic numbers'],
  ['a key that is a word ("NO" for New Orleans) stays as it is; "New Orleans Pelicans" → NO', NOP, 'NO has no answer for the New Orleans Pelicans\' size; Memphis by 6', 'NO has no answer for NO\'s size; MEM by 6'],
  ['two sides sharing a city: "New York" left alone, the nicknames keyed', NYX, 'New York Rangers at New York Islanders: the Rangers in New York', 'NYR at NYI: NYR in New York'],
  ['a player named like a city ("Dallas Goedert", PHI) — without the reading\'s players, the name after it keeps "Dallas" whole', NFL, 'Dallas Goedert has 5 catches; Dallas\'s defence; Dallas-Fort Worth', 'Dallas Goedert has 5 catches; DAL\'s defence; Dallas-Fort Worth'],
  ['…and with the reading\'s players (kNames hands them in): his name is never touched, mid-sentence or at its start', { ...NFL, players: ['Dallas Goedert', 'Jalen Hurts'] }, 'Expect Dallas Goedert over Dallas. Dallas Goedert again', 'Expect Dallas Goedert over DAL. Dallas Goedert again'],
  ['a nickname another school shares ("Auburn Tigers" in an LSU game) is that school — at a sentence\'s start too; after a full stop it is the side', { a: ['LSU', 'LSU Tigers', 'Tigers'], h: ['ALA', 'Alabama Crimson Tide', 'Alabama', 'Crimson Tide'] }, 'Auburn Tigers beat Alabama. Tigers at home; the Crimson Tide\'s defense', 'Auburn Tigers beat ALA. LSU at home; ALA\'s defense'],
  ['names with no city (a team page Real didn\'t answer): "Cleveland Cavaliers" stays whole — never half a name ("Cleveland CLE")', { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, 'Cleveland Cavaliers by 7; the Pacers\' bench. Cavaliers -4.5', 'Cleveland Cavaliers by 7; IND\'s bench. CLE -4.5'],
];
for (const [what, N, txt, want] of cases) { const got = K(txt, N); check(what, got === want, got); }
check('keyed is idempotent: keying keyed text changes nothing', cases.every(([, N, txt]) => K(K(txt, N), N) === K(txt, N)));
check('text that names no side, empty text, no names: returned as it is', K('Over 220.5', NBA) === 'Over 220.5' && K('', NBA) === '' && K(null, NBA) === '' && K('Indiana Pacers', null) === 'Indiana Pacers' && K('Indiana Pacers', { a: ['IND'], h: ['CLE'] }) === 'Indiana Pacers');

// ── B2. after review: on names collect() / brief() builds from Real's own team pages ─────────────────────────────────────────────────────
// (captured: NBA "Washington Wizards" / city "Washington", college "Oklahoma Sooners" / "Oklahoma", soccer "Milan" / city "Milano")
const namesFrom = (sport, A, H) => {
  const game = { id: 5, sport, status: 'scheduled', awayTeamId: 10, homeTeamId: 20, awayTeam: { key: A.key, name: A.short || A.name }, homeTeam: { key: H.key, name: H.short || H.name }, dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamScore: 0, homeTeamScore: 0 };
  const d = { game, teamIds: [10, 20], teamData: [null, null, { team: { id: 10, key: A.key, name: A.name, city: A.city } }, null, null, { team: { id: 20, key: H.key, name: H.name, city: H.city } }], extra: { pastTalk: {} }, players: { players: [] }, posts: { posts: [] }, postComments: [], deep: {}, feeds: [], key: [], polls: [] };
  S.brief(d); return d.names; };
const recOf = (sport, names, players = []) => ({ sport, label: 'x', names, pred: { player_projections: players.map(p => ({ player: p })) } });
{ const EVE = namesFrom('soccer', { key: 'EVE', name: 'Everton', city: 'Liverpool' }, { key: 'ARS', name: 'Arsenal', city: 'London' });
  check('brief() writes a town Real\'s own name doesn\'t hold beside it ("Liverpool Everton", "London Arsenal") — the shape the town rule reads', EVE.a.join() === 'EVE,Everton,Liverpool,Liverpool Everton' && EVE.h.join() === 'ARS,Arsenal,London,London Arsenal', EVE);
  const got = S.ky('FORM: Everton lost the Merseyside derby to Liverpool 2-0; Arsenal beat Chelsea in London.', recOf('soccer', EVE));
  check('soccer: a side\'s town is never the side — Everton\'s "Liverpool" is another club, Arsenal\'s "London" a city', got === 'FORM: EVE lost the Merseyside derby to Liverpool 2-0; ARS beat Chelsea in London.', got);
  const LAZ = namesFrom('soccer', { key: 'NAP', name: 'Napoli', city: 'Napoli' }, { key: 'LAZ', name: 'Lazio', city: 'Roma' }), g2 = S.ky('Lazio are unbeaten since losing the derby to Roma; Napoli travel well.', recOf('soccer', LAZ));
  check('…Lazio\'s "Roma" stays Roma; a club named like its town ("Napoli") is keyed', g2 === 'LAZ are unbeaten since losing the derby to Roma; NAP travel well.', g2);
  const ROM = namesFrom('soccer', { key: 'ROM', name: 'Roma', city: 'Roma' }, { key: 'LAZ', name: 'Lazio', city: 'Roma' }), g3 = S.ky('Roma beat Lazio; Lazio lost to Roma', recOf('soccer', ROM));
  check('…in the derby itself Lazio\'s town is Roma\'s own name, and only Roma\'s: "Roma" → ROM', g3 === 'ROM beat LAZ; LAZ lost to ROM', g3);
  const DER = namesFrom('soccer', { key: 'EVE', name: 'Everton', city: 'Liverpool' }, { key: 'LIV', name: 'Liverpool', city: 'Liverpool' }), g4 = S.ky('Everton host Liverpool; Liverpool -1.5', recOf('soccer', DER));
  check('…Everton vs Liverpool: "Liverpool" is LIV (Everton\'s town is LIV\'s name, not a name they share)', g4 === 'EVE host LIV; LIV -1.5', g4);
  const TOT = namesFrom('soccer', { key: 'LIV', name: 'Liverpool', city: 'Liverpool' }, { key: 'TOT', name: 'Tottenham Hotspur', city: 'London', short: 'Spurs' }), g5 = S.ky('LIV travel to London to face Spurs; the north London derby; Tottenham Hotspur Yellow Cards · Tottenham Hotspur Red Cards', recOf('soccer', TOT));
  check('…"London" stays London for TOT; "Yellow Cards" / "Red Cards" are a market\'s words', g5 === 'LIV travel to London to face TOT; the north London derby; TOT Yellow Cards · TOT Red Cards', g5);
  const WAS = namesFrom('nba', { key: 'DAL', name: 'Dallas Mavericks', city: 'Dallas', short: 'Mavericks' }, { key: 'WAS', name: 'Washington Wizards', city: 'Washington', short: 'Wizards' });
  check('US sports: Real\'s name holds its city ("Washington Wizards") — no "city name" made, the city is the side', WAS.h.join() === 'WAS,Washington Wizards,Washington,Wizards' && S.ky('Washington by 3', recOf('nba', WAS)) === 'WAS by 3', WAS.h);
  const g6 = S.ky('INJURIES: Dallas without P.J. Washington (ankle) is thin at the four; P. Washington too.', recOf('nba', WAS, ['Luka Doncic', 'Kyrie Irving']));
  check('a player written with initials ("P.J. Washington", "P. Washington") the reading doesn\'t project is never a key', g6 === 'INJURIES: DAL without P.J. Washington (ankle) is thin at the four; P. Washington too.', g6);
  const TEX = namesFrom('ncaaf', { key: 'TEX', name: 'Texas Longhorns', city: 'Texas', short: 'Longhorns' }, { key: 'ARK', name: 'Arkansas Razorbacks', city: 'Arkansas', short: 'Razorbacks' });
  const g7 = S.ky('Texas beat Texas A&M 24-17; Arkansas beat Arkansas–Pine Bluff by 41; Texas lost to Texas–Arlington.', recOf('ncaaf', TEX));
  check('another school after the name: a code with "&" ("Texas A&M") or an en dash ("Arkansas–Pine Bluff", "Texas–Arlington") leaves it', g7 === 'TEX beat Texas A&M 24-17; ARK beat Arkansas–Pine Bluff by 41; TEX lost to Texas–Arlington.', g7);
  const MIAc = namesFrom('ncaaf', { key: 'MIA', name: 'Miami Hurricanes', city: 'Miami', short: 'Hurricanes' }, { key: 'FSU', name: 'Florida State Seminoles', city: 'Florida State', short: 'Seminoles' });
  const g8 = S.ky('Miami beat Miami (Ohio) and Miami (OH); Miami (MIA) by 7; Hurricanes (Over 52.5); Miami (Fla.)', recOf('ncaaf', MIAc));
  check('…"(Ohio)", "(OH)", "(Fla.)" after it: another school; its own key absorbed, a market\'s word fine', g8 === 'MIA beat Miami (Ohio) and Miami (OH); MIA by 7; MIA (Over 52.5); Miami (Fla.)', g8);
  const IND = namesFrom('nba', { key: 'IND', name: 'Indiana Pacers', city: 'Indiana', short: 'Pacers' }, { key: 'CLE', name: 'Cleveland Cavaliers', city: 'Cleveland', short: 'Cavaliers' });
  const g9 = S.ky('Indiana (Haliburton out) is thin; Pacers (Haliburton) too', recOf('nba', IND, ['Tyrese Haliburton']));
  check('…but a player\'s name or a phrase in brackets is no school ("Indiana (Haliburton out)" → IND)', g9 === 'IND (Haliburton out) is thin; IND (Haliburton) too', g9);
  const AMER = namesFrom('ncaam', { key: 'AMER', name: 'American Eagles', city: 'American', short: 'Eagles' }, { key: 'NAVY', name: 'Navy Midshipmen', city: 'Navy', short: 'Midshipmen' }), g10 = S.ky('Their All-American guard; American beat Navy', recOf('ncaam', AMER));
  check('a word glued before it ("All-American") is a compound, never a key', g10 === 'Their All-American guard; AMER beat Navy', g10);
  const RMA = namesFrom('soccer', { key: 'BAR', name: 'Barcelona', city: 'Barcelona' }, { key: 'RMA', name: 'Real Madrid', city: 'Madrid' }), g11 = S.ky('Madrid lost to Atlético de Madrid; Real Madrid at home', recOf('soccer', RMA));
  check('…a particle before it ("Atlético de Madrid") makes another club', g11 === 'RMA lost to Atlético de Madrid; RMA at home', g11);
  const g12 = S.ky("Despite Indiana's pace, Given Cleveland's size. Although Indiana leads, Unless Indiana hits, Because Cleveland rebounds, Like Indiana.", recOf('nba', IND));
  check('the plain words a sentence starts with ("Despite", "Given", "Although", "Unless", "Because", "Like") leave the name keyed', g12 === "Despite IND's pace, Given CLE's size. Although IND leads, Unless IND hits, Because CLE rebounds, Like IND.", g12);
  const g13 = S.ky('Indiana Pacers Offensive Rebounds · Cavaliers Fast Break Points · Cavaliers Paint Points · Pacers Second Chance Points · Pacers Made Threes · Pacers Largest Lead · Pacers Personal Fouls · Cleveland beat Indiana Nov 3', recOf('nba', IND));
  check('a market\'s own words after the name ("Offensive Rebounds", "Fast Break Points", "Made Threes", "Largest Lead"…) and dates ("Nov 3")', g13 === 'IND Offensive Rebounds · CLE Fast Break Points · CLE Paint Points · IND Second Chance Points · IND Made Threes · IND Largest Lead · IND Personal Fouls · CLE beat IND Nov 3', g13);
  const SOX = namesFrom('mlb', { key: 'NYY', name: 'New York Yankees', city: 'New York', short: 'Yankees' }, { key: 'BOS', name: 'Boston Red Sox', city: 'Boston', short: 'Red Sox' });
  const ALA = namesFrom('ncaaf', { key: 'LSU', name: 'LSU Tigers', city: 'LSU', short: 'Tigers' }, { key: 'ALA', name: 'Alabama Crimson Tide', city: 'Alabama', short: 'Crimson Tide' });
  const g14 = S.ky('the Red Sox bullpen; the Yankees lineup; the Boston Red Sox', recOf('mlb', SOX)), g15 = S.ky("the Crimson Tide's defense", recOf('ncaaf', ALA));
  check('"the" + a nickname that is the end of Real\'s name ("the Red Sox", "the Crimson Tide") → the key, as "the Pacers"', g14 === 'BOS bullpen; NYY lineup; BOS' && g15 === "ALA's defense", [g14, g15]);
  check('…and "Boston Red Sox" in a Celtics game is the Red Sox: "Red" is no market\'s word ("Red Cards" is)', S.ky('the Boston Red Sox', recOf('nba', { a: ['NYK', 'New York Knicks', 'New York', 'Knicks'], h: ['BOS', 'Boston Celtics', 'Boston', 'Celtics'] })) === 'the Boston Red Sox');
  const OM = namesFrom('nba', { key: 'ORL', name: 'Orlando Magic', city: 'Orlando', short: 'Magic' }, { key: 'MIA', name: 'Miami Heat', city: 'Miami', short: 'Heat' }), om = recOf('nba', OM);
  const fields = ['Heat', 'Heat -6.5', 'Magic +6.5', 'Magic 100 - Heat 108', '70% Heat', 'Heat 66%', 'Heat (MIA)'].map(t => S.ky(t, om));
  check('a field that is a side\'s name and nothing else is keyed even for a plain-word name ("Heat", "Heat -6.5", "Magic 100 - Heat 108", "70% Heat")', fields.join('|') === 'MIA|MIA -6.5|ORL +6.5|ORL 100 - MIA 108|70% MIA|MIA 66%|MIA', fields);
  check('…free text with it is left as before ("the heat of the game", "the Heat lean on…", "Heat check")', S.ky('the heat of the game', om) === 'the heat of the game' && S.ky('the Heat lean on Adebayo', om) === 'the Heat lean on Adebayo' && S.ky('Heat check', om) === 'Heat check');
  const OKC = namesFrom('nba', { key: 'OKC', name: 'Oklahoma City Thunder', city: 'Oklahoma City', short: 'Thunder' }, { key: 'UTA', name: 'Utah Jazz', city: 'Utah', short: 'Jazz' });
  check('…the same for Thunder / Jazz; a name both sides share is never a field ("Los Angeles")', S.ky('Thunder -9.5', recOf('nba', OKC)) === 'OKC -9.5' && S.ky('Jazz', recOf('nba', OKC)) === 'UTA' && S.ky('Los Angeles', recOf('nba', LAX)) === 'Los Angeles'); }

// ── C. kNames: team sports only ───────────────────────────────────────────────────────────────────────────────────────────────────────
{ const ten = { sport: 'tennis', label: 'C. Alcaraz vs J. Sinner', names: { a: ['C. Alcaraz', 'Carlos Alcaraz', 'Alcaraz'], h: ['J. Sinner', 'Jannik Sinner', 'Sinner'] }, pred: {} };
  check('tennis, UFC, golf: no keyed() — shown as written ("Carlos Alcaraz" stays)', S.kNames(ten) === null && S.ky('Carlos Alcaraz holds serve', ten) === 'Carlos Alcaraz holds serve' && S.kNames({ ...ten, sport: 'ufc' }) === null && S.kNames({ sport: 'golf', names: null }) === null);
  const rec = { sport: 'nba', label: 'IND @ CLE', names: NBA, pred: { player_projections: [{ player: 'Tyrese Haliburton', team: 'Indiana Pacers' }], player_props: [{ player: 'Donovan Mitchell' }] } };
  const kn = S.kNames(rec);
  check('a team sport: its sides\' names and the players the reading names', kn && kn.a === NBA.a && kn.h === NBA.h && kn.players.join() === 'Tyrese Haliburton,Donovan Mitchell', kn);
  check('a reading saved without names (only its label\'s keys): nothing to write, text as it is', S.ky('Indiana Pacers by 6', { sport: 'nba', label: 'IND @ CLE', pred: {} }) === 'Indiana Pacers by 6'); }

// ── D. two readings of one game — one in full names, one in keys — read the same ─────────────────────────────────────────────────────────
const pick = (market, pk, o = {}) => ({ market, pick: pk, team: o.team || 'CLE', counts: 'score', confidence: o.c || 66, reason: o.reason || 'r', against: o.against || 'a', risk: o.risk || 'PACE & EFFICIENCY: a fast game', risk_clear: 70, ...o.x });
const reading = full => {
  const n = (f, k) => (full ? f : k);
  return { at: Date.now() - 60000, ver: 'test', kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: NBA, bar: 60, frac: 1, fracRaw: 1, live: null, pred: {
    summary: n('The Cavaliers should handle the Indiana Pacers at home; Cleveland by 7.', 'CLE should handle IND at home; CLE by 7.'),
    winner: { team: n('Cleveland Cavaliers', 'CLE'), win_probability: 66, projected_score: n('Indiana Pacers 108 - Cleveland Cavaliers 115', 'IND 108 - CLE 115') },
    projected_points: { away: 108, home: 115 },
    team_picks: [
      pick('Spread', n('Cavaliers -4.5', 'CLE -4.5'), { c: 64, reason: n('Cleveland\'s defence holds Indiana to 108', 'CLE\'s defence holds IND to 108'), against: n('the Pacers shoot 38% from three', 'IND shoot 38% from three'), risk: n('PACE & EFFICIENCY: Indiana pushes the pace', 'PACE & EFFICIENCY: IND pushes the pace') }),
      pick(n('Indiana Pacers Team Total', 'IND Team Total'), 'Under 110.5', { team: 'IND', c: 67, reason: n('Indiana scores 106 on the road', 'IND scores 106 on the road'), risk: n('THREES: Indiana gets hot', 'THREES: IND gets hot') }),
      pick('Moneyline', n('Indiana Pacers', 'IND'), { team: 'IND', c: 52, x: { alt_pick: n('Indiana Pacers +9.5', 'IND +9.5'), alt_confidence: 75 } }),
    ],
    player_props: [],
    player_projections: [{ player: 'Tyrese Haliburton', team: n('Indiana Pacers', 'IND'), stats: [{ stat: 'PTS', value: 20 }] }, { player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'PTS', value: 21 }] }, { player: 'Donovan Mitchell', team: n('Cleveland Cavaliers', 'CLE'), stats: [{ stat: 'PTS', value: 26 }] }],
    poll_picks: [{ poll: 'Who wins?', pick: n('Cavaliers', 'CLE'), confidence: 64, crowd: n('58% Cavaliers / 42% Pacers', '58% CLE / 42% IND') }],
    period_points: [], team_stats: [{ team: n('Indiana Pacers', 'IND'), stat: 'threes', value: 13, low: 9, high: 17 }, { team: 'CLE', stat: 'threes', value: 14, low: 10, high: 18 }],
    market_reads: [{ market: n('Cleveland to lead at half-time', 'CLE to lead at half-time'), team: 'CLE', probability: 61, basis: n('the Cavaliers win 60% of 1st halves', 'CLE win 60% of 1st halves') }],
    key_factors: [n('SCORING MODEL: Cleveland 115, Indiana 108', 'SCORING MODEL: CLE 115, IND 108')], risks: [n('THREES: the Pacers get hot from three', 'THREES: IND get hot from three')],
  } };
};
const game = { id: 7, sport: 'nba', status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'IND', name: 'Pacers' }, homeTeam: { key: 'CLE', name: 'Cavaliers' }, period: 0, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 3600e3).toISOString() };
const show = (rec, tab) => { Object.assign(S.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null }); S.view.lmode = 'pre'; S.view.tab = tab; S.view.userTab = true; return String(S.predHtml()); };
const tileOf = h => txtOf((h.split('<div class="headline">')[1] || '').split('<div class="tabs')[0]);
const rowsOf = h => [...h.matchAll(/<div class="row (?:e-|s-)[^"]*">([\s\S]*?)<\/div><\/div><\/div>/g)].map(m => txtOf(m[1])).filter(t => !/^\d /.test(t));
const F = reading(true), Kr = reading(false), F0 = JSON.stringify(F);
{ const hF = show(F, 'team'), hK = show(Kr, 'team');
  // (1.69.0 (r), R4: the Spread tile writes a line's minus as the card does — "CLE −4.5")
  check('the Winner, Spread tiles: the same for both readings ("CLE 66%", "CLE −4.5 64%")', tileOf(hF) === tileOf(hK) && /Winner CLE 66%/.test(tileOf(hF)) && /Spread CLE −4\.5 64%/.test(tileOf(hF)), [tileOf(hF), tileOf(hK)]);
  check('…the summary the same: "CLE should handle IND at home; CLE by 7."', txtOf((hF.split('<div class="lead">')[1] || '').split('</div>')[0]) === 'CLE should handle IND at home; CLE by 7.' && (hF.split('<div class="lead">')[1] || '').split('</div>')[0] === (hK.split('<div class="lead">')[1] || '').split('</div>')[0], txtOf((hF.split('<div class="lead">')[1] || '').split('</div>')[0]));
  const rF = S.sorted(F.pred.team_picks).show.map(t => txtOf(S.teamRow(t))), rK = (S.cur.data = Kr, S.sorted(Kr.pred.team_picks).show.map(t => txtOf(S.teamRow(t))));
  check('…every pick row the same — market, pick, reason, against and its risk fold ("IND Team Total Under 110.5", "Moneyline · alt IND +9.5")', rF.length === 3 && rF.join('|') === rK.join('|') && rF.some(r => /^IND Team Total Under 110\.5/.test(r)) && rF.some(r => /^Spread · safer line IND \+9\.5/.test(r) /* (1.70.7 F36: "· alt" → "· safer line"; 1.84.44, R-025: a handicap under its own name, its main line under its own) */ && /Main line Moneyline IND is a coin flip/.test(r)) && rF.some(r => /CLE ?'s defence holds IND to 108/.test(r) && /IND pushes the pace/.test(r)), rF);
  S.cur.data = F;
  const hdF = txtOf(S.headHtml()); S.cur.data = Kr; const hdK = txtOf(S.headHtml());
  check('…the head\'s title the same: "CLE 66% · IND 108 - CLE 115"', hdF === hdK && /CLE 66% · (?:IND 108 - CLE 115|proj\. IND 108–115 CLE)/.test(hdF) /* (1.70.7 F4: "proj.", by ppTxt's rule) */, [hdF, hdK]);
  const tF = txtOf(S.topHtml(F.pred, F)), tK = txtOf(S.topHtml(Kr.pred, Kr));
  check('…Top picks the same', tF === tK && /IND Team Total/.test(tF), tF.slice(0, 160)); }
{ const wF = txtOf(show(F, 'why')), wK = txtOf(show(Kr, 'why'));
  check('the Why tab (key factors, risks) the same', wF.split('Key factors')[1] === wK.split('Key factors')[1] && /SCORING MODEL: CLE 115, IND 108/.test(wF) && /THREES: IND get hot from three/.test(wF), wF.split('Key factors')[1]?.slice(0, 120)); }
{ const pF = txtOf(show(F, 'polls')), pK = txtOf(show(Kr, 'polls'));
  check('the Polls tab: the pick and the crowd\'s split by key (the poll\'s own question is Real\'s words)', pF.split('Who wins?')[1] === pK.split('Who wins?')[1] && /Who wins\? CLE 64%/.test(pF) && /Crowd: 58% CLE \/ 42% IND/.test(pF), pF.split('Who wins?')[1]?.slice(0, 80)); }
{ const hF = show(F, 'players'), hK = show(Kr, 'players');
  const heads = h => [...h.matchAll(/<tr class="team-h"><td[^>]*>([^<]*)<\/td>/g)].map(m => m[1]);
  check('the Projections tab: the players grouped by key — "Indiana Pacers" and "IND" one group, as the reading in keys', heads(hF).join() === 'IND,CLE' && heads(hK).join() === 'IND,CLE', [heads(hF), heads(hK)]);
  const mF = (hF.match(/The reading's own chances[\s\S]*?<\/table>/) || [''])[0], mK = (hK.match(/The reading's own chances[\s\S]*?<\/table>/) || [''])[0];
  check('…the reading\'s own chances: the question and its basis by key', txtOf(mF) === txtOf(mK) && /CLE to lead at half-time/.test(mF) && /title="CLE win 60% of 1st halves"/.test(mF), txtOf(mF)); }
{ const gr = (full, rec) => ({ ...rec, ended: true, graded: { at: Date.now(), wins: 1, losses: 1, shown: { bar: 60, wins: 1, losses: 1 }, final: { away: 104, home: 112 },
    summary: full ? 'The Cavaliers won by 8; Indiana\'s threes kept it close.' : 'CLE won by 8; IND\'s threes kept it close.',
    picks: [{ ref: 'T1', type: 'team', market: 'Spread', pick: full ? 'Cavaliers -4.5' : 'CLE -4.5', confidence: 64, result: 'win', actual: full ? 'Cleveland won by 8' : 'CLE won by 8' }],
    misses: [{ ref: 'T2', pick: full ? 'Indiana Pacers Team Total Under 110.5' : 'IND Team Total Under 110.5', flagged: 'partly', underestimated: full ? 'the Pacers\' threes' : 'IND\'s threes', reading: 'THREES', add: '' }],
    projections: [], tables: { parts: [], team: [{ team: full ? 'Indiana Pacers' : 'IND', stat: 'threes', projected: 13, actual: 16 }], reads: [{ market: full ? 'Cleveland to lead at half-time' : 'CLE to lead at half-time', probability: 61, result: 'yes', actual: full ? 'Cleveland led 55-50' : 'CLE led 55-50' }] } } });
  const rF = gr(true, F), rK = gr(false, Kr), gF = txtOf(show(rF, 'results')), gK = txtOf(show(rK, 'results'));
  check('the Results tab: the review\'s summary, picks, actuals, misses and tables the same — by key', gF === gK && /CLE won by 8; IND's threes kept it close\./.test(gF) && /Spread CLE -4\.5/.test(gF) && /Actual: CLE won by 8/.test(gF) && /IND Team Total Under 110\.5/.test(gF) && /Underestimated: IND's threes/.test(gF) && /IND threes 13 16/.test(gF) && /CLE to lead at half-time/.test(gF), gF.slice(0, 300)); }
check('nothing stored changes: the reading is as written after every tab was drawn', JSON.stringify(F) === F0);
{ const t = F.pred.team_picks[0];
  check('display only: the stored text still drives every check — shownText, teamPickTxt, the risk key and sideIn read "Cavaliers -4.5" as written', S.shownText(t, false) === 'Spread: Cavaliers -4.5' && S.teamPickTxt(t, false) === 'Cavaliers -4.5' && /Cavaliers -4\.5$/.test(S.riskKey('c', 1, t, false)) && S.sideIn(t.pick, NBA) === 'h', S.shownText(t, false)); }

// ── D2. after review: a reading whose side fields hold a plain-word nickname ("Heat") reads as one in keys ───────────────────────────────
{ const OM = { a: ['ORL', 'Orlando Magic', 'Orlando', 'Magic'], h: ['MIA', 'Miami Heat', 'Miami', 'Heat'] };
  const g2 = { id: 8, sport: 'nba', status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'ORL', name: 'Magic' }, homeTeam: { key: 'MIA', name: 'Heat' }, period: 0, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 3600e3).toISOString() };
  const rd = full => { const n = (f, k) => (full ? f : k); return { at: Date.now() - 60000, ver: 'test', kind: 'pre', sport: 'nba', label: 'ORL @ MIA', names: OM, bar: 60, frac: 1, fracRaw: 1, live: null, pred: {
    summary: n('Miami should win.', 'MIA should win.'), winner: { team: n('Heat', 'MIA'), win_probability: 66, projected_score: n('Magic 100 - Heat 108', 'ORL 100 - MIA 108') }, projected_points: { away: 100, home: 108 },
    team_picks: [pick('Spread', n('Heat -6.5', 'MIA -6.5'), { team: 'MIA', c: 70 })], player_props: [],
    player_projections: [{ player: 'Bam Adebayo', team: n('Heat', 'MIA'), stats: [{ stat: 'PTS', value: 20 }] }, { player: 'Paolo Banchero', team: n('Magic', 'ORL'), stats: [{ stat: 'PTS', value: 24 }] }],
    poll_picks: [{ poll: 'Who wins?', pick: n('Heat', 'MIA'), confidence: 64, crowd: n('70% Heat', '70% MIA') }], period_points: [], team_stats: [], market_reads: [], key_factors: [], risks: [] } }; };
  const showG = (rec, tab) => { Object.assign(S.cur, { sport: 'nba', key: 'nba:8', gameId: 8, game: g2, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null }); S.view.lmode = 'pre'; S.view.tab = tab; S.view.userTab = true; return String(S.predHtml()); };
  const A = rd(true), B = rd(false), A0 = JSON.stringify(A);
  const tA = tileOf(showG(A, 'team')), tB = tileOf(showG(B, 'team'));
  // (1.69.0 (r), R4: the tile's minus is the card's, "MIA −6.5")
  check('ORL @ MIA, one reading with "Heat", one with "MIA": the Winner and Spread tiles the same ("Winner MIA 66% · Spread MIA −6.5 70%")', tA === tB && /Winner MIA 66%/.test(tA) && /Spread MIA −6\.5 70%/.test(tA), [tA, tB]);
  S.cur.data = A; const hA = txtOf(S.headHtml()); S.cur.data = B; const hB = txtOf(S.headHtml());
  check('…the head\'s title the same ("MIA 66% · ORL 100 - MIA 108")', hA === hB && /MIA 66% · (?:ORL 100 - MIA 108|proj\. ORL 100–108 MIA)/.test(hA) /* (1.70.7 F4) */, [hA, hB]);
  const heads = h => [...h.matchAll(/<tr class="team-h"><td[^>]*>([^<]*)<\/td>/g)].map(m => m[1]);
  check('…the Projections tab\'s groups the same (MIA, ORL — never "Heat" beside "MIA")', heads(showG(A, 'players')).sort().join() === 'MIA,ORL' && heads(showG(B, 'players')).sort().join() === 'MIA,ORL', [heads(showG(A, 'players')), heads(showG(B, 'players'))]);
  const pA = txtOf(showG(A, 'polls')), pB = txtOf(showG(B, 'polls'));
  check('…the Polls tab the same ("MIA 64%", "Crowd: 70% MIA")', pA.split('Who wins?')[1] === pB.split('Who wins?')[1] && /Who wins\? MIA 64%/.test(pA) && /Crowd: 70% MIA/.test(pA), pA.split('Who wins?')[1]?.slice(0, 60));
  check('…and nothing stored changes', JSON.stringify(A) === A0); }

// ── E. the board: each game's rows in its own reading's names ────────────────────────────────────────────────────────────────────────
{ S.cur.data = Kr; // (the game on screen is another one)
  const other = { at: Date.now(), sport: 'nba', label: 'LAL @ LAC', names: LAX, pred: { team_picks: [pick('Spread', 'Clippers -3.5', { team: 'LAC' })], player_props: [], player_projections: [] } };
  const row = txtOf(S.boardRowHtml({ g: { rec: other, label: other.label, key: 'nba:9' }, t: other.pred.team_picks[0], isProp: false, alt: false, c: 66 }, 0));
  check('a board row: the pick in its own game\'s keys ("Clippers -3.5" → "LAC -3.5"), never the game on screen\'s', /LAL @ LAC · Spread LAC -3\.5/.test(row), row);
  const ten = { at: Date.now(), sport: 'tennis', label: 'C. Alcaraz vs J. Sinner', names: { a: ['C. Alcaraz', 'Carlos Alcaraz', 'Alcaraz'], h: ['J. Sinner', 'Jannik Sinner', 'Sinner'] }, pred: { team_picks: [pick('Match Winner', 'Carlos Alcaraz', { team: 'C. Alcaraz' })], player_props: [], player_projections: [] } };
  const tr = txtOf(S.boardRowHtml({ g: { rec: ten, label: ten.label, key: 'tennis:3' }, t: ten.pred.team_picks[0], isProp: false, alt: false, c: 66 }, 0));
  check('…a tennis game on the board is shown as written', /Match Winner Carlos Alcaraz/.test(tr), tr); }

done();
