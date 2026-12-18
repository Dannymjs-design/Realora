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
  T('1a OVERTIME BUMP: NYR\'s one-goal finals and how many went past regulation, its overtime record (the minute-by-minute summaries: regulation 2-2, final 3-2)', () => [ob.includes('NYR (last 12 minute by minute): 8 ended one goal apart — 4 of them past regulation (50%) · overtime in 4 of 12 (won 4, lost 0)'), ob.slice(0, 400)]);
  T('1b …the top skaters by ice time in the games that went past regulation against those decided in it: Gale 24.0 / 20.0 min, shots 4.0 / 3.0, points 1.50 / 0.63, assists 0.75 / 0.25 (its period rows say which went to overtime)', () => [/its 4 games that went past regulation \/ 8 decided in it \(last 12 read in full\):.*Alex Gale 24\.0 \/ 20\.0 min, shots on goal 4\.0 \/ 3\.0, points 1\.50 \/ 0\.63, assists 0\.75 \/ 0\.25/.test(ob), ob.split('\n')[3]]);
  T('1c …PHI, never past regulation: its line, no skaters\' split (fewer than 2 overtime games)', () => [ob.includes('PHI (last 12 minute by minute): 12 ended one goal apart — 0 of them past regulation (0%)') && !/PHI[^\n]*\n {2}its top skaters/.test(ob), ob.slice(-300)]);
  const pp = secOf(pre, 'PP UNIT POINTS');
  T('1d PP UNIT POINTS: NYR\'s power plays a game and its 5+ / 2-or-fewer nights; each regular\'s points then (Gale 2.00 with 5+, 0.00 with 2 or fewer; Hart 1.00 / 0.00)', () => [pp.includes('NYR (last 12 read in full): 3.3 power plays a game — 5+ in 5, 2 or fewer in 6') && pp.includes('Alex Gale (3.0 min of power play a game): 5+ power plays 2.00 points (1+ in 5/5, 2+ in 5/5) · 2 or fewer 0.00 points (1+ in 0/6, 2+ in 0/6)') && pp.includes('Alex Hart (2.5 min of power play a game): 5+ power plays 1.00 points'), pp.slice(0, 700)]);
  T('1e …a skater under 2:00 of power play a game is no regular (Ives 0:30); PHI, never 5+, is said at 4+; tonight\'s expected power plays from each side\'s own against the other\'s times short-handed', () => [!/Alex Ives \(/.test(pp) && pp.includes('PHI (last 12 read in full): 3.0 power plays a game — 4+ in 0') && pp.includes('Tonight: NYR ~3.1 power plays (it draws 3.3 a game, PHI is short-handed 3.0) · PHI ~3.0'), pp.slice(-400)]);
  const pd = secOf(pre, 'PENALTY DISCIPLINE BY PLAYER');
  T('1f PENALTY DISCIPLINE BY PLAYER: the games a NYR skater took 4+ and 10+ penalty minutes, how they went, the most penalised (Pike 1.8 a game, 4+ in 4/12, 10+ in 1)', () => [pd.includes('NYR (last 12 read in full): a skater took 4+ penalty minutes (two minors, a double minor or a major) in 4 (went 0-4; the other side had 3.0 power plays then, 3.0 otherwise), 10+ (a misconduct, or a fight with more) in 1') && pd.includes('most penalised: Alex Pike 1.8 a game (4+ in 4/12, 10+ in 1)'), pd.slice(0, 600)]);
  T('1g …what each minor costs: the other side\'s conversion from its own boxes (pp% × ppo) — "each minor NYR takes is about 0.33 of a goal for it"', () => [pd.includes('PHI scored on 33% of its power plays (its last games read in full) — each minor NYR takes is about 0.33 of a goal for it'), pd.slice(0, 900)]);
  const lt = secOf(pre, 'LATE GOALS BY TRAILING SIDE');
  T('1h LATE GOALS BY TRAILING SIDE: down one after two — gave up another (before 57\' and from it) or drew level first; a goal behind at any moment of the 3rd and the next goal against', () => [lt.includes('NYR (last 12 minute by minute): down one after two in 8: gave up another to go 2 down in 4 (before 57\' in 4, from 57\' — the empty net — in 0), drew level first in 4 · a goal behind at some point of the 3rd in 8: conceded the next one there in 4'), lt.slice(0, 700)]);
  T('1i …PHI: down one after two in all 12, level first every time, never 2 down; a goal at 55\' from level is no widening of a one-goal game', () => [lt.includes('PHI (last 12 minute by minute): down one after two in 12: gave up another to go 2 down in 0') && lt.includes('a goal behind at some point of the 3rd in 12: conceded the next one there in 0'), lt.slice(-400)]);
  const cb = secOf(pre, 'COMEBACK RATE');
  T('1j COMEBACK RATE: NYR down 2+ in 8, level later in 4 and won 4; never up 2+ — PHI never either way', () => [cb.includes('NYR (last 12 minute by minute): down 2+ in 8: drew level later in 4 (to overtime 0), won 4 · never up 2+') && cb.includes('PHI (last 12 minute by minute): never down 2+ · never up 2+'), cb]);
  T('1k (guard) the two in-play sections are not in a pre-game briefing', () => [!/\n# SHOT QUALITY LIVE|\n# IN-GAME MINUTES SHORTFALL/.test(pre), (pre.match(/\n# [A-Z][^(\n]*/g) || []).slice(-8)]);
  T('1l nothing undefined or NaN in the new sections', () => { const t = ['OVERTIME BUMP', 'PP UNIT POINTS', 'PENALTY DISCIPLINE BY PLAYER', 'LATE GOALS BY TRAILING SIDE', 'COMEBACK RATE'].map(n => secOf(pre, n)).join('\n') + ['SHOT QUALITY LIVE', 'IN-GAME MINUTES SHORTFALL'].map(n => secOf(inPlay, n)).join('\n'); return [t.length > 2000 && !/undefined|NaN/.test(t), (t.match(/.{60}(undefined|NaN).{20}/) || [t.length])[0]]; });
}

// ─────────────────────────────── 2. in play ───────────────────────────────
{
  const q = secOf(inPlay, 'SHOT QUALITY LIVE');
  T('2a SHOT QUALITY LIVE: NYR\'s shots tonight by spot against its usual, and the goals they would give at the league\'s rates by spot (20% from the slot, 10% elsewhere: ~1.5)', () => [q.includes('NYR tonight: 10 shots on goal with a spot — 5 from the slot (50%), 4 from 20 ft or closer (40%), 2 from 40+ ft, on average 30.0 ft out · 1 goal on 10 shots — ~1.5 goals at the league\'s rates by spot (20% from the slot, 10% elsewhere) · its usual (3 games play by play): 30% from the slot, 20% from 20 ft or closer, 35.0 ft'), q.slice(0, 700)]);
  T('2b …both sides side by side against the score: "So far by spot: NYR ~1.5 – PHI ~1.5, the score 1-2"', () => [q.includes('So far by spot: NYR ~1.5 – PHI ~1.5, the score 1-2'), q.slice(-300)]);
  const m = secOf(inPlay, 'IN-GAME MINUTES SHORTFALL');
  T('2c IN-GAME MINUTES SHORTFALL: Gale 6:00 on the ice after 30 minutes against ~10.6 at his usual 21.2 (57%), Real\'s in-game injury beside it; Hart at his usual is not listed', () => [m.includes('NYR: Alex Gale 6.0 min on the ice so far against ~10.6 at his usual 21.2 a game (57%), 1 shot on goal — Real lists him hurt tonight (Upper body)') && !/Alex Hart/.test(m) && !/Alex Ives/.test(m), m]);
  T('2d (guard) …under 15 minutes played: no line yet (2nd period, 19:00 left — 21 minutes played is past it; 1st period 5:00 left is not)', () => { const d = LIVE(); d.game = G(1, 2, 1, '1st', 5, 0); const t = asked(d, POOL()); return [!/\n# IN-GAME MINUTES SHORTFALL/.test(t), secOf(t, 'IN-GAME MINUTES SHORTFALL').slice(0, 200)]; });
  T('2e PP UNIT POINTS in play: tonight\'s power plays so far from Real\'s team box; a -1 is unread (no line)', () => { const a = secOf(inPlay, 'PP UNIT POINTS'), b = secOf(asked(LIVE({ ppo: -1 }), POOL()), 'PP UNIT POINTS'); return [a.includes('TONIGHT so far (30.0 of 60 min): power plays NYR 2, PHI 1') && !/TONIGHT so far/.test(b), [a.slice(-120), b.slice(-120)]]; });
  T('2f PENALTY DISCIPLINE BY PLAYER in play: a skater with 4+ penalty minutes tonight', () => { const a = secOf(inPlay, 'PENALTY DISCIPLINE BY PLAYER'); return [a.includes('TONIGHT so far: Alex Pike (NYR) 4 PIM'), a.slice(-160)]; });
  T('2g COMEBACK RATE / LATE GOALS BY TRAILING SIDE in play: NYR a goal behind in the 3rd (5:00 left: "the empty net is most of it" only in the last 3); down 2 — its comebacks', () => {
    const d = LIVE(); d.game = G(1, 2, 3, '3rd', 2, 30); d.extra.pbpNow = null; const t = asked(d, POOL()), lt = secOf(t, 'LATE GOALS BY TRAILING SIDE');
    const d2 = LIVE(); d2.game = G(0, 2, 2, '2nd', 5, 0); d2.extra.pbpNow = null; const cb = secOf(asked(d2, POOL()), 'COMEBACK RATE');
    return [lt.includes('TONIGHT: NYR a goal behind with ~2.5 minutes of regulation left — the rows above are its spot; from here the empty net is most of it') && cb.includes('TONIGHT: NYR down 2 with ~25.0 minutes of regulation left'), [lt.slice(-200), cb.slice(-200)]]; });
  T('2h OVERTIME BUMP in play: level in the 3rd — the regular season\'s 5 minutes of 3-on-3', () => { const d = LIVE(); d.game = G(2, 2, 3, '3rd', 8, 0); d.extra.pbpNow = null; const t = secOf(asked(d, POOL()), 'OVERTIME BUMP'); return [t.includes('TONIGHT: level with ~8.0 minutes of regulation left — the regular season\'s overtime is 5 minutes of 3-on-3, then a shoot-out'), t.slice(-200)]; });
}

// ─────────────────────────────── 3. SHOT VOLUME & SCORE STATE, deeper (stateReadings) ───────────────────────────────
{
  const sv0 = (() => { try { return secOf(state(PAST()), 'SHOT VOLUME & SCORE STATE'); } catch (e) { return `threw ${e.message}`; } })();
  T('3a each regular shooter\'s share of his side\'s shots on goal × tonight\'s projected shots, his 2+ / 3+ at that (a Poisson) against his own nights', () => [sv0.includes('NYR\'s shooters by their share of its shots on goal (last 10 read in full; tonight ~29.0 for the side): Alex Gale 11% → ~3.2 (2+ 83%, 3+ 62%; his own 2+ in 10/10, 3+ in 10/10) · Alex Hart 7% → ~1.9 (2+ 58%, 3+ 30%; his own 2+ in 10/10, 3+ in 0/10)'), sv0.slice(-900)]);
  T('3b …the heading says what it is for', () => [/# SHOT VOLUME & SCORE STATE \([^\n]*each regular shooter's share of his side's shots on goal × tonight's projected shots for the side, his 2\+ \/ 3\+ at that against his own 2\+ \/ 3\+ nights/.test(sv0), sv0.slice(0, 200)]);
  T('3c …in play, his shots so far tonight beside it', () => { const t = secOf(state(LIVE(), POOL()), 'SHOT VOLUME & SCORE STATE'); return [/Alex Gale 11% → ~[\d.]+ \([^)]*\) · 1 so far tonight/.test(t), (t.match(/NYR's shooters by their share[^\n]*/) || [''])[0].slice(0, 400)]; });
}

// ─────────────────────────────── 4. the report's asks are built (FIX_BUILT, LIVE_PARTS, READING_SYSTEM) ───────────────────────────────
{
  const NEW = ['OVERTIME BUMP', 'PP UNIT POINTS', 'PENALTY DISCIPLINE BY PLAYER', 'LATE GOALS BY TRAILING SIDE', 'COMEBACK RATE', 'SHOT QUALITY LIVE', 'IN-GAME MINUTES SHORTFALL'];
  T('4a each asked section\'s own name is covered by its own row for a record marked 12 (the rows are 13: the merge bumps FIX_BUILT_V)', () => [NEW.every(n => S.fixCover(n, 'nhl', 12) === n), NEW.map(n => S.fixCover(n, 'nhl', 12))]);
  T('4b …some other wordings of them, hockey only ("3-on-3 minutes", "power-play unit points", "misconducts", "insurance goals", "blown leads", "high-danger shots live", "TOI drop")', () => { const a = [['3-ON-3 MINUTES', 'OVERTIME BUMP'], ['POWER-PLAY UNIT POINTS', 'PP UNIT POINTS'], ['MISCONDUCTS', 'PENALTY DISCIPLINE BY PLAYER'], ['INSURANCE GOALS', 'LATE GOALS BY TRAILING SIDE'], ['BLOWN LEADS', 'COMEBACK RATE'], ['HIGH-DANGER SHOTS LIVE', 'SHOT QUALITY LIVE'], ['TOI DROP', 'IN-GAME MINUTES SHORTFALL'], ['SHOOTER SHOT SHARE', 'SHOT VOLUME & SCORE STATE']]; return [a.every(([k, to]) => S.fixCover(k, 'nhl', 12) === to) && a.every(([k]) => S.fixCover(k, 'nba', 12) == null), a.map(([k]) => S.fixCover(k, 'nhl', 12))]; });
  T('4c (guard) SHOT VOLUME & SCORE STATE asked under its own name stays a take-deeper ask (its `since` stays 1); the earlier asks keep their sections', () => [S.fixCover('SHOT VOLUME & SCORE STATE', 'nhl', 12) === null && S.fixCover('COMEBACK PROFILE', 'nhl', 12) === 'ONE-GOAL GAMES LATE' && S.fixCover('EMPTY-NET RATE', 'nhl', 12) === 'LATE GOALS & EMPTY NETS', [S.fixCover('SHOT VOLUME & SCORE STATE', 'nhl', 12), S.fixCover('COMEBACK PROFILE', 'nhl', 12)]]);
  T('4d the two in-play sections are parts only an in-game briefing has (LIVE_PARTS) — in hockey', () => [S.livePart('SHOT QUALITY LIVE', 'nhl') && S.livePart('IN-GAME MINUTES SHORTFALL', 'nhl') && !S.livePart('SHOT QUALITY LIVE', 'soccer') && !S.livePart('OVERTIME BUMP', 'nhl'), null]);
  T('4e READING_SYSTEM\'s hockey bullet says what each is for, and asks for the new team numbers', () => { const R = String(S.READING_SYSTEM || SRC); return [NEW.every(n => R.includes(n)) && R.includes('hockey: shots on goal, hits, blocked shots, penalty minutes, power plays (the chances it gets), faceoffs won, giveaways, takeaways;'), NEW.filter(n => !R.includes(n))]; });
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
  T('5j a short-handed goal: no box counts it — the review\'s, never "a pick the tracker can\'t follow"', () => [S.untrackedLive({ market: 'Short-Handed Goal Scored', pick: 'No' }, 'nhl') === true && S.untrackedLive({ market: 'Short-Handed Goal Scored', pick: 'No' }, 'nba') !== true, null]);
  T('5k the team numbers the reading projects now settle from the final box: NYR\'s "Power plays" 2, "Faceoffs won" from the skaters\' lines', () => [S.teamCount(TBX, BOX, 3, S.teamStatAlts('power plays')) === 2 && S.teamCount(TBX, BOX, 4, S.teamStatAlts('faceoffs won')) === 11, [S.teamCount(TBX, BOX, 3, S.teamStatAlts('power plays')), S.teamCount(TBX, BOX, 4, S.teamStatAlts('faceoffs won'))]]);
  T('5l (guard) a faceoff percentage is no count of faceoffs won', () => [S.teamStatAlts('Faceoff Win %') == null || JSON.stringify(S.teamStatAlts('Faceoff Win %')) !== JSON.stringify([['fo']]), S.teamStatAlts('Faceoff Win %')]);
}
done();
