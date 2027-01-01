// 1.19: the new readings wired into the script's own maths and into both Claude steps.
//  1. the live tracker: a player substituted off or sent off (soccer) or fouled out (basketball) adds nothing more;
//  2. soccer safer lines are priced by the script's own goals maths, one whole goal at a time, with the 88% cap;
//  3. hit rates are also counted at tonight's venue;
//  4. the reading carries the score by part, team numbers and yes/no chances, and the picks step receives them;
//  5. both prompts name every new section; nothing is cut from the briefing to save cost.
const { load, check, done } = require('./_script');
const bodies = [];
const store = { settings: { totalsHigh: false, minConf: 75, learn: true, apiKey: 'test' } };
const reading = { summary: 's', winner: { team: 'ATA', win_probability: 58, projected_score: 'ATA 2 - LEC 1' }, projected_points: { away: 1.6, home: 1.1 }, player_projections: [], poll_picks: [], key_factors: [], risks: [],
  period_points: [{ period: 'H1', away: 0.7, home: 0.5 }, { period: 'H2', away: 0.9, home: 0.6 }], team_stats: [{ team: 'ATA', stat: 'corners', value: 5.8, low: 3, high: 9 }, { team: 'LEC', stat: 'corners', value: 4.1, low: 2, high: 7 }, { team: 'ATA', stat: 'cards', value: 2.1, low: 1, high: 4 }],
  market_reads: [{ market: 'both teams to score', probability: 54, basis: 'both scored in 3 of ATA\'s last 6' }] };
const S = load(['cur', 'trackPick', 'goneFor', 'soccerAlts', 'ownHitRates', 'hitTxt', 'gameProjHtml', 'askClaude', 'READING_SCHEMA', 'READING_SYSTEM', 'PICKS_SYSTEM', 'GRADE_SYSTEM', 'BRIEF_MAX', 'MODELS', 'GOAL_CAP', 'moreReadings', 'TAG_NEW', 'PBP_MORE', 'TENNIS_MATCHES'], store,
  { claude: body => { bodies.push(body); return /^You are a sharp/.test(body.system) ? reading : { team_picks: [], player_props: [] }; } });
const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };

// ---- 1. the tracker and a player who is no longer on the pitch
{
  const rec = { sport: 'soccer', names, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 1.6, home: 1.1 } } };
  const game = { status: 'inprogress', period: 2, timeRemainingMinutes: 65, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0, awayTeamId: 1, homeTeamId: 2 };
  const row = (id, first, last, sot, extra = {}) => ({ playerId: id, teamId: 1, player: { id, firstName: first, lastName: last }, minutes: 60, statValues: [{ label: 'sot', value: sot }, { label: 'chance', value: sot + 1 }, ...Object.entries(extra).map(([label, value]) => ({ label, value }))] });
  const box = [row(10, 'Charles', 'De Ketelaere', 1), row(11, 'Ademola', 'Lookman', 1), row(12, 'Marten', 'de Roon', 0, { red: 1 }), row(13, 'Ederson', 'Silva', 0), row(14, 'Mario', 'Pasalic', 0)];
  const prop = (player, pick = 'over') => ({ player, market: 'Shots on Target', line: '1.5', pick, projection: 2.2, confidence: 62, range_low: 0, range_high: 4 });
  S.cur.liveTeamBox = [{ teamId: 1, statValues: [], subMinutes: { 10: { subOffMinute: "63'" }, 99: { subOnMinute: "63'" } } }, { teamId: 2, statValues: [] }];
  const off = S.trackPick(prop('Charles De Ketelaere'), true, rec, game, box), on = S.trackPick(prop('Ademola Lookman'), true, rec, game, box);
  check('soccer: a man still on the pitch is priced as before', on && on.p > 0.1 && on.p < 0.9 && !/subbed|sent/.test(on.txt), on && `${Math.round(on.p * 100)}% · ${on.txt}`);
  check('soccer: substituted off on 1 with an Over 1.5 — he can add nothing more, and the tracker says why', off && off.p <= 0.03 && /subbed off 63'/.test(off.txt) && off.done === 'lost', off && `${Math.round(off.p * 100)}% · ${off.txt}`);
  const offU = S.trackPick(prop('Charles De Ketelaere', 'under'), true, rec, game, box);
  check('soccer: the Under on the same man is as good as home', offU && offU.p >= 0.97 && /subbed off 63'/.test(offU.txt), offU && `${Math.round(offU.p * 100)}% · ${offU.txt}`);
  const red = S.trackPick(prop('Marten de Roon'), true, rec, game, box);
  check('soccer: a player sent off adds nothing more either', red && red.p <= 0.03 && /sent off/.test(red.txt), red && red.txt);
  check('soccer: the man who came ON at 63\' is not treated as gone', S.goneFor({ playerId: 99, statValues: [] }, 'soccer', S.cur.liveTeamBox) === null && S.goneFor(box[0], 'soccer', S.cur.liveTeamBox) === "subbed off 63'");
  // basketball
  const recB = { sport: 'nba', names, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 110, home: 108 } } };
  const gameB = { status: 'inprogress', period: 4, timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 92, homeTeamScore: 90, awayTeamId: 1, homeTeamId: 2 };
  const b = (id, last, pts, pf) => ({ playerId: id, teamId: 1, player: { id, firstName: 'A', lastName: last }, minutes: 30, statValues: [{ label: 'pts', value: pts }, { label: 'pf', value: pf }] });
  const boxB = [b(1, 'Six', 18, 6), b(2, 'Five', 18, 5), b(3, 'C', 4, 1), b(4, 'D', 4, 1)];
  const pt = last => ({ player: `A ${last}`, market: 'Points', line: '21.5', pick: 'over', projection: 24, confidence: 60, range_low: 14, range_high: 32 });
  S.cur.liveTeamBox = null;
  const out = S.trackPick(pt('Six'), true, recB, gameB, boxB), in5 = S.trackPick(pt('Five'), true, recB, gameB, boxB);
  check('nba: six fouls — fouled out, nothing more to come', out && out.p <= 0.03 && /fouled out/.test(out.txt), out && `${Math.round(out.p * 100)}% · ${out.txt}`);
  check('nba: five fouls is still in the game (6 is the limit; 5 in college)', in5 && in5.p > 0.03 && !/fouled out/.test(in5.txt) && S.goneFor(boxB[1], 'nba') === null && S.goneFor(boxB[1], 'ncaam') === 'fouled out', in5 && in5.txt);
}

// ---- 2. soccer safer lines from the script's own price
{
  // a stand-in price list: what the goals maths would say for each line
  const PRICE = { 'Over 2.5': 52, 'Over 1.5': 74, 'Over 0.5': 93, 'Under 2.5': 48, 'Under 3.5': 71, 'Under 4.5': 86, 'Under 5.5': 95, 'ATA -0.5': 50, 'ATA +0.5': 78, 'ATA +1.5': 92 };
  const support = (t, isProp, alt) => PRICE[alt ? t.alt_pick : t.pick] ?? null, needs = (t, isProp, alt) => /^Over/.test(alt ? t.alt_pick : t.pick) || /-0\.5$/.test(alt ? t.alt_pick : t.pick);
  const T = (market, pick, confidence, more = {}) => ({ market, pick, confidence, team: 'game', counts: 'score', ...more });
  const pred = { team_picks: [
    T('Total Goals', 'Over 2.5', 55),                                                     // → Over 0.5 is the first that clears 75 (Over 1.5 is 74)
    T('Total Goals', 'Under 2.5', 52, { alt_pick: 'Under 3.9', alt_confidence: 80, alt_auto: true }), // a bell-curve guess is replaced: Under 4.5 at 86
    T('Spread', 'ATA -0.5', 50, { team: 'ATA' }),                                         // → ATA +0.5 at 78
    T('Total Goals', 'Over 6.5', 40),                                                     // the maths has no price for the lines within reach → left alone
    T('Total Goals', 'Under 3.5', 80),                                                    // already over the bar → untouched
    T('Total Goals', 'Over 2.5', 58, { alt_pick: 'Over 1.5', alt_confidence: 82 }),       // Claude's own safer line that clears the bar → kept
    T('Total Corners', 'Over 8.5', 55, { counts: 'corners' }),                            // not a goals market
    T('1st Half Total', 'Over 0.5', 60)] };
  S.soccerAlts(pred, 75, support, needs);
  const [o25, u25, sp, o35, u35, own, cor, half] = pred.team_picks;
  check('Over 2.5 below the bar: the first line that clears 75% by the script\'s own price is Over 0.5 — capped at 88% because it still needs a goal', o25.alt_pick === 'Over 0.5' && o25.alt_confidence === 88 && o25.alt_auto && o25.alt_own, { alt: o25.alt_pick, c: o25.alt_confidence });
  check('Under 2.5: the bell-curve "Under 3.9" is replaced by a whole-goal line with its real price', u25.alt_pick === 'Under 4.5' && u25.alt_confidence === 86 && u25.alt_own, { alt: u25.alt_pick, c: u25.alt_confidence });
  check('a handicap gets one goal more room: ATA -0.5 → ATA +0.5 at 78%', sp.alt_pick === 'ATA +0.5' && sp.alt_confidence === 78, { alt: sp.alt_pick, c: sp.alt_confidence });
  check('a line the maths can\'t price is left alone', !o35.alt_pick && !o35.alt_own);
  check('picks already over the bar, Claude\'s own safer lines, corners and half markets are not touched', !u35.alt_pick && own.alt_pick === 'Over 1.5' && own.alt_confidence === 82 && !own.alt_own && !cor.alt_pick && !half.alt_pick);
  const none = { team_picks: [T('Total Goals', 'Over 2.5', 55, { alt_pick: 'Over 1.2', alt_confidence: 79, alt_auto: true })] };
  S.soccerAlts(none, 95, support, needs);
  check('when no line within reach clears the bar, a bell-curve guess does not stand in for one', !none.team_picks[0].alt_pick && !none.team_picks[0].alt_confidence);
}

// ---- 3. hit rates at tonight's venue
{
  const b = (home, sot) => ({ played: true, teamId: 1, homeTeamId: home ? 1 : 9, awayTeamId: home ? 9 : 1, statValues: [{ label: 'sot', value: sot }] });
  // newest first: away 0, home 2, away 1, home 3, away 0, home 2, away 1, home 2 → over 1.5: 4 of 8 overall, 4 of 4 at home, 0 of 4 away
  const logs = [b(false, 0), b(true, 2), b(false, 1), b(true, 3), b(false, 0), b(true, 2), b(false, 1), b(true, 2)];
  const d = home => ({ game: { awayTeamId: home ? 9 : 1, homeTeamId: home ? 1 : 9 }, key: [{ id: 10, teamId: 1, firstName: 'Charles', lastName: 'De Ketelaere', player: { firstName: 'Charles', lastName: 'De Ketelaere' } }], feeds: [{ playerBoxScores: logs }] });
  const mk = () => ({ player_props: [{ player: 'Charles De Ketelaere', market: 'Shots on Target', line: '1.5', pick: 'over', confidence: 60 }] });
  const atHome = mk(), away = mk();
  S.ownHitRates(atHome, d(true)); S.ownHitRates(away, d(false));
  check('playing at home tonight: 4 of 8 overall, and 4 of 4 at home', atHome.player_props[0].hit_rate === '4/8' && atHome.player_props[0].hit_venue === '4/4' && atHome.player_props[0].hit_at === 'home', atHome.player_props[0]);
  check('playing away tonight: the same 4 of 8, but 0 of 4 away', away.player_props[0].hit_rate === '4/8' && away.player_props[0].hit_venue === '0/4' && away.player_props[0].hit_at === 'away', away.player_props[0]);
  check('the panel shows both counts', /won 4 of last 8/.test(S.hitTxt(atHome.player_props[0])) && /4 of 4 at home/.test(S.hitTxt(atHome.player_props[0])) && /0 of 4 away/.test(S.hitTxt(away.player_props[0])), S.hitTxt(away.player_props[0]).replace(/<[^>]+>/g, ''));
  const under = { player_props: [{ player: 'Charles De Ketelaere', market: 'Shots on Target', line: '1.5', pick: 'under', confidence: 60 }] };
  S.ownHitRates(under, d(false));
  check('an Under counts the games that stayed under: 4 of 4 away', under.player_props[0].hit_venue === '4/4', under.player_props[0].hit_venue);
}

// ---- 4. the reading's three new tables reach the picks step and the panel
(async () => {
  const P = S.READING_SCHEMA.properties;
  check('the reading must return period_points, team_stats and market_reads', ['period_points', 'team_stats', 'market_reads'].every(k => P[k]?.type === 'array' && S.READING_SCHEMA.required.includes(k)) && P.team_stats.items.required.join() === 'team,stat,value,low,high' && P.market_reads.items.required.join() === 'market,team,probability,basis');
  const r = await S.askClaude('BRIEFING', 'Game: total 2.5', 'logs', false, 'soccer');
  const picksBody = bodies.find(b => !/^You are a sharp/.test(b.system)), user = picksBody.messages[0].content;
  check('the picks step is handed all three with the reading', /"period_points":\[\{"period":"H1","away":0\.7,"home":0\.5\}/.test(user) && /"team_stats":\[\{"team":"ATA","stat":"corners","value":5\.8/.test(user) && /"market_reads":\[\{"market":"both teams to score","probability":54/.test(user));
  check('…and they stay on the saved reading', r.pred.period_points.length === 2 && r.pred.team_stats.length === 3 && r.pred.market_reads[0].probability === 54);
  check('the picks step is told what each table prices', /period_points[^\n]*prices every half \/ quarter \/ period/.test(S.PICKS_SYSTEM) && /team_stats[^\n]*prices every market that counts one of those/.test(S.PICKS_SYSTEM) && /market_reads[^\n]*prices the yes\/no markets/.test(S.PICKS_SYSTEM));
  check('requests go only to Anthropic, as POST with the JSON schema — and the reading has room for the extra tables', bodies.length === 2 && bodies[0].max_tokens >= 30000 && !!bodies[0].output_config?.format?.schema?.properties?.team_stats);
  const html = S.gameProjHtml(r.pred, { names }), text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('the Projections tab shows the score by part with the final', /Score by part H1 H2 Final ATA 0\.7 0\.9 1\.6 LEC 0\.5 0\.6 1\.1/.test(text), text.slice(0, 120));
  check('…each side\'s team numbers with the two together (hover: the likely range)', /Team numbers ATA LEC Both corners 5\.8 4\.1 9\.9 cards 2\.1/.test(text) && /title="likely 3–9"/.test(html), text.slice(text.indexOf('Team numbers'), text.indexOf('Team numbers') + 90));
  check('…and the reading\'s own chances for yes/no markets — the side it leans and how sure, in the grade\'s colour (1.28; hover: why)', /both teams to score Yes 54%/.test(text) && /<span class="g-f" title="the reading's chance of yes: 54%">Yes 54%<\/span>/.test(html) && /title="both scored in 3 of ATA&#39;s last 6"|title="both scored in 3 of ATA's last 6"/.test(html), text.slice(-60));
  check('a reading saved before 1.19 (no such tables) shows nothing extra and does not break', S.gameProjHtml({ projected_points: { away: 1, home: 1 } }, { names }) === '');

  // ---- 5. both prompts name the new sections; limits
  const sections = ['WEATHER, VENUE & OFFICIALS', 'STAKES & SETTING', 'RESULTS PROFILE', 'TRAVEL & SCHEDULE SQUEEZE', 'MINUTES WATCH', 'PLAYER PROFILES', "REAL'S PLAY TAGS", "REAL'S BADGES", 'LINE-UPS, FORMATION & BENCH', 'SUBSTITUTIONS', 'GOALS: WHEN THEY COME', 'DISCIPLINE', 'COMPETITION', 'SHOTS IN DETAIL', 'HOW THE SCORES CAME',
    'STARTERS, BENCH & ROTATION', 'THREES, FREE THROWS & WHERE POINTS COME FROM', 'CLOSE GAMES', 'CLUTCH TIME, ASSISTED BASKETS & SHOT RANGE', 'FOUL TROUBLE RIGHT NOW', 'SITUATIONAL FOOTBALL', 'GAME SCRIPT', 'DOWN BY DOWN, DRIVES & BIG PLAYS',
    'SHOTS, FACEOFFS & DISCIPLINE', 'SHOT QUALITY, ZONES & PENALTIES', 'GOALIE REST', 'THREE STARS', 'LEFT / RIGHT SPLITS, PITCH MIX & CONTACT', 'BATTING ORDER', 'MATCH SET-UP, SETS & TIEBREAKS', 'SERVE & RETURN',
    'HALVES & LEAD SWINGS', 'MINUTES BY GAME SCRIPT', 'THREE-POINT VARIANCE & FREE THROWS', 'STEALS & ASSISTS SPREAD', 'TARGET & CARRY SHARE', 'SCORING BURSTS', // (1.25: basketball and football)
    'XG & COMEBACKS', 'TRAILING-SIDE PRESSURE', 'PENALTIES & SET-PIECE TAKERS', 'KEEPERS VS EXPECTED', 'SHOT VOLUME & SCORE STATE', 'SPECIAL TEAMS MATCHUP', 'LATE GOALS & EMPTY NETS', // (1.25: soccer and hockey)
    'MINUTES FROM HERE', 'FOUL LOAD', 'REBOUND & ASSIST CHANCES', 'SHOOTING VS VOLUME', 'THIN-SAMPLE PLAYERS', 'SCORING MODEL', 'PACE & EFFICIENCY', 'WITH / WITHOUT', 'REST & SCHEDULE', 'SCORING BASELINE', // (1.26: basketball — new, then deepened)
    'RED-ZONE TOUCHES', 'QUARTERBACK STARTS', 'PER-PLAY EFFICIENCY', // (1.26: football — new, then deepened; SITUATIONAL FOOTBALL and TARGET & CARRY SHARE are listed above)
    'ICE TIME & ROLE TREND', // (1.26: hockey — deepened; SHOT VOLUME & SCORE STATE and SPECIAL TEAMS MATCHUP are listed above)
    'SHOTS, XG & XA BY PLAYER', // (1.26: soccer — new; SUBSTITUTIONS, TRAILING-SIDE PRESSURE and PENALTIES & SET-PIECE TAKERS, deepened, are listed above)
    'STRIKEOUT MATCHUP', 'WEEKEND VS MIDWEEK', 'PITCHING STAFF & PARK', // (1.26: baseball — new, then deepened; LEFT / RIGHT SPLITS, PITCH MIX & CONTACT is listed above)
    'SETS & TOTAL GAMES MODEL', // (1.26: tennis — new; MATCH SET-UP, SETS & TIEBREAKS and SERVE & RETURN, deepened, are listed above)
    'STRIKES & TAKEDOWNS PER MINUTE', 'RECENT FORM', // (1.26: UFC and golf — new; GAME FLOW's distance line and FIGHTERS' layoff deepen sections already there)
    'ROUND CONDITIONS', 'COURSE HISTORY', // (1.67.0 (j): golf — the two 1.26 left for a signed-in look)
    'SECOND HALF AFTER THE FIRST', 'RUNS & BIG QUARTERS', 'FRONTCOURT, BOARDS & ROTATION', 'FOULS & FREE THROWS FOR AND AGAINST', 'WHO SCORES WHEN THE TEAM SHOOTS WELL', 'SCORING FLOOR', 'RETURN FROM TIME OFF', 'SHOT SHARE TONIGHT', // (1.31: basketball)
    'SHOT SHARE, SHOT TOTALS & BIG LEADS', 'HITS, PACE & SCORE STATE', 'PERIOD ENDS', 'LEADS & HOW EACH SIDE HOLDS THEM', 'LATE IN A LEVEL MATCH', 'HALF-TIME CHANGES', 'CARDS BY PLAYER']; // (1.31: hockey, soccer)
  const missing = sections.filter(x => !S.READING_SYSTEM.includes(x));
  check(`the reading prompt names all ${sections.length} new sections and what each is for`, !missing.length, missing);
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
  const built = sections.filter(x => !src.includes('\\n# ' + x));
  check('…and every one of them is a section the briefing really builds', !built.length, built);
  check('market_reads take the penalty, the power-play goal, the empty-net goal and overtime from their 1.25 sections', /- market_reads:[^\n]*a penalty from PENALTIES & SET-PIECE TAKERS[^\n]*power-play goal for each side from SPECIAL TEAMS MATCHUP, an empty-net goal and overtime from LATE GOALS & EMPTY NETS/.test(S.READING_SYSTEM));
  check('period_points are built from HALVES & LEAD SWINGS and SCORING BURSTS too (1.25)', /- period_points:[^\n]*Build them from[^\n]*HALVES & LEAD SWINGS, SCORING BURSTS[^\n]*not by splitting the final evenly/.test(S.READING_SYSTEM));
  check('(1.32) no prompt speaks of combos: no parlay, same-game or SGP in the reading, picks or review prompts ("combo" only as the props\' P+R+A combos)', ['READING_SYSTEM', 'PICKS_SYSTEM', 'GRADE_SYSTEM'].every(k => !/parlay|same-game|\bsgp\b/i.test(S[k]) && !/combo/i.test(String(S[k]).replace(/and the combos \(P\+R\+A, P\+R, P\+A, R\+A, steals\+blocks\)/, ''))));
  check('the reading still never sees odds: the new prompt text asks for none', !/\bodds\b[^.\n]*use|price[sd]? from the book/i.test(S.READING_SYSTEM.slice(S.READING_SYSTEM.indexOf('IN-DEPTH SECTIONS'), S.READING_SYSTEM.indexOf('Also: INJURIES'))));
  check('the briefing has room for all of it (600k characters) — nothing is trimmed to save cost', S.BRIEF_MAX >= 600000);
  check('Haiku\'s higher rate past 100k tokens is known, so the spend shown stays right with bigger briefings', S.MODELS['claude-haiku-5-5'].bigAt === 100000 && S.MODELS['claude-haiku-5-5'].bigIn === 0.5 && S.MODELS['claude-haiku-5-5'].bigOut === 2.5);
  check('pacing: at most 90 new tag names a reading, 10 baseball games play by play, 8 tennis matches point by point', S.TAG_NEW === 90 && S.PBP_MORE.mlb === 10 && S.TENNIS_MATCHES === 8);
  // (1.25: a second POST, a reading's summary to the user's own Edge — `edgeSend`, to the Edge address alone; see tests/edge_unit.js.)
  check('Real is only ever asked with GET: the script has no other method for it — its POSTs are Anthropic\'s and Edge\'s alone', !/realGet[^\n]*method:\s*'(POST|PUT|PATCH|DELETE)'/.test(src) && (src.match(/method: 'POST'/g) || []).length === 3 /* (1.81.0: a third, their ★ lines to the same Edge — elPost; tests/v181_edge_lines_unit.js) */ && /function elPost\(conf, body, done, path = EL_PATH\) \{\n    const url = conf\.url \+ path;/.test(src) && /EL_PATH = '\/api\/realora\/lines'/.test(src) && /DN_PATH = '\/api\/realora\/notes'/.test(src) && (src.match(/\belPost\((?!conf, body, done, path)/g) || []).length === 9 && (src.match(/\belPost\([^\n]*_PATH\)/g) || []).length === 8 && /PAR_PATH = '\/api\/realora\/numbers'/.test(src) /* (1.96.0: the two numbers compared, asked of the same Edge by the same elPost; tests/v309_bridge_unit.js) */ && /BK_PATH = '\/api\/realora\/board'/.test(src) /* (1.97.0: the lines of the owner's apps are asked of the same Edge, by the same elPost) */ && /BD_PATH = '\/api\/realora\/feed'/.test(src) /* (1.95.0: BALLDONTLIE's numbers are asked of the same Edge, by the same elPost) */ && /STE_PATH = '\/api\/realora\/changes'/.test(src) /* (1.92.0: which stat changes Edge saw is asked of the same Edge, by the same elPost) */ && /ELT_PATH = '\/api\/realora\/test'/.test(src) /* (Dec 28 2026: ⚙'s "Send a test to my phone") */ && /KPT_PATH = '\/api\/realora\/saved'/.test(src) /* (feedback batch, Dec 27 2026: the Saved list goes to the same Edge by the same elPost, at its own path) */ && /return elPost\(c, body, [^\n]*, DN_PATH\);/.test(src) /* (1.84.13: the day's notes to the same Edge go through elPost too, at a path of their own: still three POSTs, two paths) */ && /method: 'POST', url, anonymous: true,/.test(src) && /method: 'POST',\s*\n\s*url: 'https:\/\/api\.anthropic\.com\/v1\/messages'/.test(src) && /method: 'POST', url: conf\.url \+ EDGE_PATH,/.test(src) && !/method: '(PUT|PATCH|DELETE)'/.test(src));

  // ---- Real's badges (decoded through the tag dictionary)
  const tb = (teamId, tags) => ({ teamId, statValues: [], performanceTags: tags });
  const game = { id: 1, sport: 'nba', awayTeamId: 11, homeTeamId: 22, dateTime: '2026-11-30T19:45:00Z' };
  const deep = { 100: { gameBoxScore: { teamBoxScores: [tb(11, [70, 71]), tb(900, [])] }, playerBoxScores: [{ playerId: 5, teamId: 11, player: { displayName: 'A. Scorer' }, performanceTags: [80] }] }, 101: { gameBoxScore: { teamBoxScores: [tb(11, [70]), tb(901, [])] }, playerBoxScores: [{ playerId: 5, teamId: 11, player: { displayName: 'A. Scorer' }, performanceTags: [80, 81] }] } };
  const metas = [100, 101].map((id, k) => ({ id, status: 'final', isClosed: true, dateTime: `2026-11-2${k + 1}T19:00:00Z`, awayTeamId: 11, homeTeamId: 900 + k, awayTeamScore: 100, homeTeamScore: 90 }));
  const L = [];
  S.moreReadings({ game, live: false, teamIds: [11, 22], deep, teamData: [null, { games: metas }, null, null, { games: [] }, null], teamFeeds: [], stats: null, players: null, key: [], feeds: [], extra: { tags: { 70: ['comebackwin', 'Comeback win', 10], 71: ['hotshooting', 'Hot shooting', 10], 80: ['doubledouble', 'Double-double', 10], 81: ['clutch', 'Clutch', 10] } } }, L, { tk: t => (t === 11 ? 'ATA' : 'LEC'), when: new Date(game.dateTime), sport: 'nba', solo: false, game });
  const bd = L.find(x => x.startsWith("\n# REAL'S BADGES")) || '';
  check('Real\'s badges on a side\'s recent games and players are read out by name', /ATA \(last 2\): team — Comeback win ×2, Hot shooting ×1 · players — A\. Scorer: Double-double ×2, Clutch ×1/.test(bd), bd.trim().split('\n')[1]);
  done();
})();
