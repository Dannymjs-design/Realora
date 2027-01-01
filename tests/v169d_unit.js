// 1.69.0 (d) — hockey (the NHL): the readings the v1.68.0 report asked for, and the markets the panel couldn't follow.
//   • askedReadings' OVERTIME BUMP, PP UNIT POINTS, PENALTY DISCIPLINE BY PLAYER, LATE GOALS BY TRAILING SIDE, COMEBACK RATE, and in play
//     SHOT QUALITY LIVE and IN-GAME MINUTES SHORTFALL (LIVE_PARTS); SHOT VOLUME & SCORE STATE taken deeper (each shooter's share × tonight's
//     projected shots); their FIX_BUILT rows and READING_SYSTEM's hockey lines
//   • the markets: a side's power plays (ppoCount), faceoffs won (hkTeamFo) and takeaways followed as counts — never as the score —; a
//     skater's power-play goals / assists never read as all his goals / assists; Time on Ice as minutes; "Plus/Minus"; the 60-minute line;
//     a short-handed goal left to the review; the hockey team numbers the reading is asked for
// Made-up fixtures in Real's own shapes (statValues, toi "20:00", pp%, ppo, the summaries' events) — no answer of Real's is kept here, and
// the players' names are invented. Checks marked "(guard)" pass on 1.68.0 / 1.69.0 (a) too.
//   node tests/v169d_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, fn) => { let ok = false, got; try { const r = fn(); ok = !!r[0]; got = r[1]; } catch (e) { got = `threw: ${String(e && e.message).slice(0, 200)}`; } check(what, ok, got); };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const secOf = (txt, name) => { const i = txt.indexOf('\n# ' + name + ' ('); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };

const TEAMS = [{ id: 3, key: 'NYR', name: 'Rangers' }, { id: 4, key: 'PHI', name: 'Flyers' }];
const START = '2026-12-17T00:30:00.000Z';
const G = (a, h, period, periodName, min, sec, more = {}) => ({ id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period, periodName, timeRemainingMinutes: min, timeRemainingSeconds: sec, dateTime: START,
  awayTeamScore: a, homeTeamScore: h, awayTeamId: 3, homeTeamId: 4, awayTeam: TEAMS[0], homeTeam: TEAMS[1], season: 2026, seasonType: 'regularseason', ...more });
const PRE = (more = {}) => ({ id: 77, sport: 'nhl', status: 'scheduled', isClosed: false, dateTime: START, awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 3, homeTeamId: 4, awayTeam: TEAMS[0], homeTeam: TEAMS[1], season: 2026, seasonType: 'regularseason', ...more });
const pl = (id, first, last) => ({ id, firstName: first, lastName: last, displayName: `${first} ${last}` });
const gk = (tid, id, last, svs) => ({ teamId: tid, position: 'G', playerId: id, minutes: 60, player: pl(id, 'Sam', last), statValues: sv({ 'sv/s': svs, toi: '60:00', pim: 0 }) });
const sk = (tid, id, last, o, pos = 'C') => ({ teamId: tid, position: pos, playerId: id, minutes: 18, player: pl(id, 'Alex', last), statValues: sv({ pts: 0, goal: 0, ast: 0, '+/-': 0, pim: 0, sog: 2, hits: 1, blks: 1, toi: '18:00', 'pp toi': '0:00', ...o }) });

// Each side's last 12 read in full (NYR 3: ids 100…111, PHI 4: 200…211). NYR's power plays [5,6,1,2,5,2,6,1,3,2,5,1]: 5+ in 5, 2 or fewer in 6.
// Gale (31, the top unit, 3:00 of power play) has 2 points (1 assist) on a 5+ night, none on 2 or fewer; Hart (32) 1 and 0. Pike (33) takes
// 4 PIM in games 0, 3, 6 and 10 PIM in game 9. Every third game from 1 (1, 4, 7, 10) went to overtime: Gale 24:00 and 4 shots then, 20:00 and 3
// otherwise. Minute by minute (NYR's view): games 0, 3, 6, 9 — down one after two (opp 5', NYR 15', opp 30') and 2 down at 50' (1-3);
// games 1, 4, 7, 10 — 2-2 after regulation (NYR 10', opp 25', NYR 45', opp 50'), won 3-2 in overtime; games 2, 5, 8, 11 — 2 down by 10'
// (opp 5', 10'), back level at 45' and won 3-2 (NYR 30', 45', 55'). PHI: plain 2-3 losses in regulation (opp 10', PHI 20', opp 30', PHI 45', opp 55').
const NYR_PP = [5, 6, 1, 2, 5, 2, 6, 1, 3, 2, 5, 1];
const PAST = () => {
  const game = PRE(), meta = [], deep = {}, sums = {}, perTeam = { 3: [], 4: [] };
  for (let k = 0; k < 12; k++) for (const [tid, oid, base, day] of [[3, 9, 100, 15], [4, 8, 200, 16]]) {
    const id = base + k, home = k % 2 === 0, at = new Date(Date.UTC(2026, 11, day - k, 0, 30)).toISOString(), a = home ? oid : tid, h = home ? tid : oid, me = home ? 'h' : 'a', op = home ? 'a' : 'h';
    const kind = tid === 3 ? k % 3 : 3, ot = kind === 1;
    const us = kind === 0 ? 1 : kind === 3 ? 2 : 3, them = kind === 0 ? 3 : kind === 3 ? 3 : 2, fin = home ? [them, us] : [us, them];
    meta.push({ id, sport: 'nhl', status: 'final', isClosed: true, awayTeamId: a, homeTeamId: h, awayTeamScore: fin[0], homeTeamScore: fin[1], dateTime: at });
    const ppo = tid === 3 ? NYR_PP[k] : 3, hi = ppo >= 5, lo = ppo <= 2;
    const pb = tid === 3 ? [gk(3, 39, 'Jay', '27/30'), gk(oid, 91, 'Opp', '25/28'),
      sk(3, 31, 'Gale', { pts: hi ? 2 : lo ? 0 : 1, ast: hi ? 1 : 0, goal: hi ? 1 : lo ? 0 : 1, sog: ot ? 4 : 3, toi: ot ? '24:00' : '20:00', 'pp toi': '3:00' }),
      sk(3, 32, 'Hart', { pts: hi ? 1 : 0, ast: hi ? 1 : 0, sog: 2, toi: '18:00', 'pp toi': '2:30' }, 'LW'),
      sk(3, 33, 'Pike', { pim: [0, 3, 6].includes(k) ? 4 : k === 9 ? 10 : 0, sog: 1, toi: '15:00' }, 'RW'),
      sk(3, 34, 'Ives', { sog: 2, toi: '22:00', 'pp toi': '0:30' }, 'D')]
      : [gk(4, 49, 'Nash', '26/29'), gk(oid, 81, 'Opp', '27/30'), sk(4, 41, 'Kent', { pts: 1, goal: 1, sog: 3, toi: '19:00', 'pp toi': '2:40' }), sk(4, 42, 'Lowe', { sog: 2, toi: '17:00', 'pp toi': '2:10' }, 'LW')];
    const periods = [{ label: '1st', awayTeamScore: 0, homeTeamScore: 0 }, { label: '2nd', awayTeamScore: 0, homeTeamScore: 0 }, { label: '3rd', awayTeamScore: 0, homeTeamScore: 0 }, ...(ot ? [{ label: 'OT', awayTeamScore: home ? 0 : 1, homeTeamScore: home ? 1 : 0 }] : [])];
    deep[id] = { gameBoxScore: { periods, teamBoxScores: [{ teamId: tid, statValues: sv({ sog: 30, pim: 6, ppo, 'pp%': 20, blks: 12 }) }, { teamId: oid, statValues: sv({ sog: 28, pim: 8, ppo: 3, 'pp%': 25, blks: 13 }) }] }, playerBoxScores: pb };
    perTeam[tid].push(id);
    const g = (m, s) => [null, s, Math.min(3, Math.floor(m / 20) + 1), null, (m - 20 * Math.min(2, Math.floor(m / 20))) / 20];
    const ev = kind === 0 ? [g(5, op), g(15, me), g(30, op), g(50, op)] : kind === 1 ? [g(10, me), g(25, op), g(45, me), g(50, op)] : kind === 2 ? [g(5, op), g(10, op), g(30, me), g(45, me), g(55, me)] : [g(10, op), g(20, me), g(30, op), g(45, me), g(55, op)];
    const reg = ot ? [2, 2] : fin;
    sums[id] = { a, h, t: at, lab: ot ? ['P1', 'P2', 'P3', 'OT'] : ['P1', 'P2', 'P3'], fin, ev, cum: ot ? [[0, 0], [1, 1], [1, 1], reg] : undefined };
  }
  return { game, teamIds: [3, 4], teamData: [{}, { games: meta.filter(m => m.awayTeamId === 3 || m.homeTeamId === 3) }, {}, {}, { games: meta.filter(m => m.awayTeamId === 4 || m.homeTeamId === 4) }, {}], teamFeeds: [], deep, flow: { perTeam, sums }, extra: { pbp: {} },
    players: { players: [] } };
};
// In play: NYR 1-2 PHI, 2nd period 10:00 left (30 minutes played). Tonight's play by play: NYR 10 shots on goal, 5 from the slot, 4 from 20 ft
// or closer, 2 from 40+, 300 ft in all, 1 goal; PHI 12, 3 from the slot, 2 goals. The league on file (40 games): 20 shots a side, 10 from
// the slot with 2 goals there, 3 goals in all — 20% from the slot, 10% elsewhere. NYR's own usual (3 games): 30% from the slot. Tonight's box:
// Gale 6:00 on the ice (his usual 21.2 a game → ~10.6 by now: 57%), Real lists him hurt ("Upper body"); Hart 9:00 (his 18.0 → 9.0: 100%).
const LIVE = (o = {}) => {
  const d = PAST();
  d.game = G(1, 2, 2, '2nd', 10, 0); d.live = true;
  const box = [sk(3, 31, 'Gale', { toi: '6:00', sog: 1 }), sk(3, 32, 'Hart', { toi: '9:00', sog: 1 }, 'LW'), sk(3, 33, 'Pike', { toi: '7:30', pim: o.pim ?? 4 }, 'RW'), sk(3, 34, 'Ives', { toi: '11:00' }, 'D'), sk(4, 41, 'Kent', { toi: '9:30', sog: 2 }), gk(3, 39, 'Jay', '10/12'), gk(4, 49, 'Nash', '9/10')];
  d.stats = { playerBoxScores: box, gameBoxScore: { teamBoxScores: [{ teamId: 3, statValues: sv({ sog: 10, ppo: 2, pim: 4 }) }, { teamId: 4, statValues: sv({ sog: 12, ppo: o.ppo ?? 1, pim: 2 }) }] }, stats: { injuries: o.inj === false ? [] : [{ player: { id: 31, firstName: 'Alex', lastName: 'Gale' }, status: 'Questionable', boxScoreLabel: 'Upper body' }] } };
  const sm = (a, h, ds, sh, extra = {}) => ({ a, h, rf: [1, 2], cf: [10, 12], sn: [[20, 0, 0, 5, 6]], tn: 30, x: { a: { ds: ds[0], sh: { wrist: sh[0] } }, h: { ds: ds[1], sh: { wrist: sh[1] } } }, ...extra });
  d.extra.pbpNow = sm(3, 4, [[10, 300, 4, 1, 2, 0, 5, 1], [12, 420, 2, 1, 6, 1, 3, 1]], [[10, 1], [12, 2]]);
  for (let k = 0; k < 3; k++) d.extra.pbp[100 + k] = { a: 3, h: 9, rf: [2, 1], cf: [30, 28], sn: [[20, 0, 0, 9, 9]], x: { a: { ds: [30, 1050, 6, 1, 10, 0, 9, 2] }, h: { ds: [28, 980, 5, 1, 9, 0, 8, 1] } } };
  return d;
};
const POOL = () => ({ pbp: Array.from({ length: 40 }, (_, k) => ({ a: 1000 + k, h: 2000 + k, rf: [1, 2], cf: [20, 20], sn: [[20, 0, 0, 7, 7]], x: { a: { ds: [20, 600, 8, 2, 4, 0, 10, 2], sh: { wrist: [20, 3] } }, h: { ds: [20, 600, 8, 2, 4, 0, 10, 2], sh: { wrist: [20, 3] } } } })) });
const NAMES = ['cur', 'settings', 'askedReadings', 'stateReadings', 'note', 'fixCover', 'livePart', 'FIX_BUILT', 'READING_SYSTEM', 'trackPick', 'betOf', 'propValue', 'untrackedLive', 'countsOf', 'teamStatAlts', 'teamCount', 'ppoCount', 'hkTeamFo', 'notScore', 'propDecided'];
const S = load(NAMES, { settings: { minConf: 60, open: true, learn: true } });
const tk = x => (x === 3 ? 'NYR' : 'PHI');
const asked = (d, pools = {}) => { const L = []; S.askedReadings(d, L, { tk, sport: 'nhl', solo: false, game: d.game, pools }); return L.join('\n'); };
const state = (d, pools = {}) => { const L = []; S.stateReadings(d, L, { tk, sport: 'nhl', solo: false, game: d.game, pools }); return L.join('\n'); };
const pre = (() => { try { return asked(PAST()); } catch (e) { return `threw ${e.message}`; } })();
const inPlay = (() => { try { return asked(LIVE(), POOL()); } catch (e) { return `threw ${e.message}`; } })();

// ─────────────────────────────── 1. the sections (askedReadings, pre-game) ───────────────────────────────
{
  const ob = secOf(pre, 'OVERTIME BUMP');
  const pp = secOf(pre, 'PP UNIT POINTS');
  const pd = secOf(pre, 'PENALTY DISCIPLINE BY PLAYER');
  const lt = secOf(pre, 'LATE GOALS BY TRAILING SIDE');
  const cb = secOf(pre, 'COMEBACK RATE');
  T('1k (guard) the two in-play sections are not in a pre-game briefing', () => [!/\n# SHOT QUALITY LIVE|\n# IN-GAME MINUTES SHORTFALL/.test(pre), (pre.match(/\n# [A-Z][^(\n]*/g) || []).slice(-8)]);
}

// ─────────────────────────────── 2. in play ───────────────────────────────
{
  const q = secOf(inPlay, 'SHOT QUALITY LIVE');
  const m = secOf(inPlay, 'IN-GAME MINUTES SHORTFALL');
}

// ─────────────────────────────── 3. SHOT VOLUME & SCORE STATE, deeper (stateReadings) ───────────────────────────────
{
  const sv0 = (() => { try { return secOf(state(PAST()), 'SHOT VOLUME & SCORE STATE'); } catch (e) { return `threw ${e.message}`; } })();
}

// ─────────────────────────────── 4. the report's asks are built (FIX_BUILT, LIVE_PARTS, READING_SYSTEM) ───────────────────────────────
{
  const NEW = ['OVERTIME BUMP', 'PP UNIT POINTS', 'PENALTY DISCIPLINE BY PLAYER', 'LATE GOALS BY TRAILING SIDE', 'COMEBACK RATE', 'SHOT QUALITY LIVE', 'IN-GAME MINUTES SHORTFALL'];
  T('4a each asked section\'s own name is covered by its own row for a record marked 12 (the rows are 13: the merge bumps FIX_BUILT_V)', () => [NEW.every(n => S.fixCover(n, 'nhl', 12) === n), NEW.map(n => S.fixCover(n, 'nhl', 12))]);
  T('4b …some other wordings of them, hockey only ("3-on-3 minutes", "power-play unit points", "misconducts", "insurance goals", "blown leads", "high-danger shots live", "TOI drop")', () => { const a = [['3-ON-3 MINUTES', 'OVERTIME BUMP'], ['POWER-PLAY UNIT POINTS', 'PP UNIT POINTS'], ['MISCONDUCTS', 'PENALTY DISCIPLINE BY PLAYER'], ['INSURANCE GOALS', 'LATE GOALS BY TRAILING SIDE'], ['BLOWN LEADS', 'COMEBACK RATE'], ['HIGH-DANGER SHOTS LIVE', 'SHOT QUALITY LIVE'], ['TOI DROP', 'IN-GAME MINUTES SHORTFALL'], ['SHOOTER SHOT SHARE', 'SHOT VOLUME & SCORE STATE']]; return [a.every(([k, to]) => S.fixCover(k, 'nhl', 12) === to) && a.every(([k]) => S.fixCover(k, 'nba', 12) == null), a.map(([k]) => S.fixCover(k, 'nhl', 12))]; });
  T('4c (guard) SHOT VOLUME & SCORE STATE asked under its own name stays a take-deeper ask (its `since` stays 1); the earlier asks keep their sections', () => [S.fixCover('SHOT VOLUME & SCORE STATE', 'nhl', 12) === null && S.fixCover('COMEBACK PROFILE', 'nhl', 12) === 'ONE-GOAL GAMES LATE' && S.fixCover('EMPTY-NET RATE', 'nhl', 12) === 'LATE GOALS & EMPTY NETS', [S.fixCover('SHOT VOLUME & SCORE STATE', 'nhl', 12), S.fixCover('COMEBACK PROFILE', 'nhl', 12)]]);
  T('4d the two in-play sections are parts only an in-game briefing has (LIVE_PARTS) — in hockey', () => [S.livePart('SHOT QUALITY LIVE', 'nhl') && S.livePart('IN-GAME MINUTES SHORTFALL', 'nhl') && !S.livePart('SHOT QUALITY LIVE', 'soccer') && !S.livePart('OVERTIME BUMP', 'nhl'), null]);
}

// ─────────────────────────────── 5. the markets ───────────────────────────────
// A live game the tracker follows: NYR 1-1 NJD-like (here PHI), 2nd period 10:00 left; Real's box as it comes (fo "won/taken", toi "mm:ss").
{
  const g = G(1, 1, 2, '2nd', 10, 0);
  const BOX = [sk(3, 31, 'Gale', { pts: 1, goal: 1, ast: 0, '+/-': 1, pim: 2, sog: 3, toi: '14:12', 'pp toi': '1:30', fo: '5/9', tka: 0 }), sk(3, 32, 'Hart', { fo: '7/12' }, 'LW'), sk(4, 41, 'Kent', { fo: '11/23', '+/-': -1 }), gk(3, 39, 'Jay', '14/15'), gk(4, 49, 'Nash', '14/15')];
  const TBX = [{ teamId: 3, statValues: sv({ sog: 15, hits: 10, blks: 7, pim: 4, ppo: 2, 'pp%': 50, 'fo%': 52, gva: 4, tka: 3 }) }, { teamId: 4, statValues: sv({ sog: 15, hits: 12, blks: 6, pim: 4, ppo: 2, 'pp%': 0, 'fo%': 48, gva: 5, tka: 2 }) }];
  const PARTS = [{ period: 'P1', away: 0.9, home: 1.0 }, { period: 'P2', away: 1.0, home: 1.1 }, { period: 'P3', away: 0.9, home: 1.1 }];
  const REC = { sport: 'nhl', at: Date.parse(START) + 1800e3, label: 'NYR @ PHI', names: { a: ['NYR', 'Rangers'], h: ['PHI', 'Flyers'] }, frac: 1, fracRaw: 1,
    pred: { projected_points: { away: 2.8, home: 3.2 }, period_points: PARTS, winner: { team: 'PHI', win_probability: 55 }, team_picks: [], player_props: [], team_stats: [
      { team: 'NYR', stat: 'Power plays', value: 3.2, low: 1, high: 6 }, { team: 'PHI', stat: 'Power plays', value: 3, low: 1, high: 6 }, { team: 'NYR', stat: 'Faceoffs won', value: 29, low: 24, high: 35 }, { team: 'PHI', stat: 'Faceoffs won', value: 29, low: 24, high: 35 }],
      player_projections: [{ player: 'Alex Gale', team: 'NYR', stats: [{ stat: 'TOI', value: 20.5 }] }] } };
  Object.assign(S.cur, { sport: 'nhl', watch: { sport: 'nhl', id: 77 }, key: 'nhl:77', game: g, livePeriods: [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 0 }, { label: '3rd', sequence: 3, awayTeamScore: null, homeTeamScore: null }], liveBox: BOX, liveTeamBox: TBX, boxAt: Date.now() });
  const tp = (market, pick, team = 'game') => S.trackPick({ market, pick, team, counts: 'other', confidence: 60, reason: 'r' }, false, REC, g, BOX);
  const pp = (market, side, line, projection = 1) => S.trackPick({ player: 'Alex Gale', market, line, pick: side, projection, confidence: 60, reason: 'r' }, true, REC, g, BOX);
  const gale = BOX[0];
  T('5a "Total Power Plays Over 6.5" is the game\'s power plays — 4 so far (Real\'s team box ppo), never the score\'s 2', () => { const r = tp('Total Power Plays', 'Over 6.5'); return [r && /4 power plays so far/.test(r.txt) && S.teamCount(TBX, BOX, null, S.teamStatAlts('Total Power Plays')) === 4, r && r.txt]; });
  T('5b …a side\'s ("NYR Total Power Plays Over 2.5": 2 so far); a ppo of -1 is unread (null), never a count', () => { const r = tp('NYR Total Power Plays', 'Over 2.5', 'NYR'), neg = S.ppoCount([{ teamId: 3, statValues: sv({ ppo: -1 }) }], 3); return [r && /2 power plays so far/.test(r.txt) && neg === null, [r && r.txt, neg]]; });
  T('5c (guard) "Power Play Goals" stays its own count (pp% × ppo: the 1.63.1 entry first), never the power plays', () => { const r = tp('NYR Power Play Goals', 'Over 0.5', 'NYR'); return [r && /power play goal/.test(r.txt) && !/power plays so far/.test(r.txt), r && r.txt]; });
  T('5d "PHI Faceoffs Won Over 29.5" counts the faceoffs PHI\'s skaters won (11 of 23), never the score', () => { const r = tp('PHI Faceoffs Won', 'Over 29.5', 'PHI'); return [r && /11 faceoffs so far/.test(r.txt) && S.hkTeamFo(BOX, TBX, 3) === 12, r && r.txt]; });
  T('5e "Total Takeaways Over 12.5": the team box\'s takeaways (5 so far)', () => { const r = tp('Total Takeaways', 'Over 12.5'); return [r && /5 takeaways so far/.test(r.txt), r && r.txt]; });
  T('5f a skater\'s "Power Play Goals" / "Power Play Assists" are never his goals / assists (no column of their own: unread); "Power Play Points" as before', () => [S.propValue(gale, 'Power Play Goals') == null && S.propValue(gale, 'Power Play Assists') == null && S.propValue({ ...gale, statValues: [...gale.statValues, { label: 'ppg', value: 1 }] }, 'Power Play Goals') === 1, [S.propValue(gale, 'Power Play Goals'), S.propValue(gale, 'Power Play Assists')]]);
  T('5g "Time on Ice" reads Real\'s "14:12" as 14.2 minutes, and is followed live', () => { const v = S.propValue(gale, 'Time on Ice'), r = pp('Time on Ice', 'over', '20.5', 20.5); return [Math.abs(v - 14.2) < 1e-9 && r && /has 14\.2/.test(r.txt), [v, r && r.txt]]; });
  T('5h "Plus/Minus" (Real\'s slash) is his +/- — and, going down as well as up, never decided before the end', () => { const r = pp('Plus/Minus', 'over', '0.5'); return [S.propValue(gale, 'Plus/Minus') === 1 && r && !r.done && r.p < 1, [S.propValue(gale, 'Plus/Minus'), r && r.txt]]; });
  T('5i "60 Minute Line · PHI" is regulation\'s three-way line, followed like "Regulation Winner"', () => { const a = tp('60 Minute Line', 'PHI', 'PHI'), b = tp('Regulation Winner', 'PHI', 'PHI'); return [a && b && a.p === b.p && /level/.test(a.txt), [a && a.txt, b && b.txt]]; });
  T('5k the team numbers the reading projects now settle from the final box: NYR\'s "Power plays" 2, "Faceoffs won" from the skaters\' lines', () => [S.teamCount(TBX, BOX, 3, S.teamStatAlts('power plays')) === 2 && S.teamCount(TBX, BOX, 4, S.teamStatAlts('faceoffs won')) === 11, [S.teamCount(TBX, BOX, 3, S.teamStatAlts('power plays')), S.teamCount(TBX, BOX, 4, S.teamStatAlts('faceoffs won'))]]);
  T('5l (guard) a faceoff percentage is no count of faceoffs won', () => [S.teamStatAlts('Faceoff Win %') == null || JSON.stringify(S.teamStatAlts('Faceoff Win %')) !== JSON.stringify([['fo']]), S.teamStatAlts('Faceoff Win %')]);
}
done();
