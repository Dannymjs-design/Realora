// 1.68.0 (e) — the NHL: the watching agents' other ideas (the user, Dec 17 2026: "I like 1 , 2, 3, 4 what do u recommend and see if u
// can do the leftover ideas"). Display only, from what the panel reads anyway and what an NHL reading keeps (`hk`, beside 1.67.0 (f)'s):
//   • hkxKeep (in hkKeep) — the goalies' starts and rest, their bad nights, each side's PDO, the period ends, the 3rd's goals by minute,
//     the empty-net share, SAVES PROJECTION's shots and save rates, the league's late goals (hkLgSee)
//   • hkPreWin — the Winner tile before the game: likely in net and his rest, his bad nights, PDO
//   • hkGkNews / hkGkNoteHtml / hkGkRowHtml — the goalie Real names in net since the reading, on the late news and a games-list row
//   • hkGkCardHtml — a goalie's saves / goals-against card: SAVES PROJECTION before the game, saves on track in play
//   • hkLateHtml — the Total tile in the 3rd: the goals still to come from this minute, the empty-net share
//   • hkBlowLiveHtml / hkHoldHtml — the Winner tile in play: a starter pulled or shelled; a period's last 6 minutes
//   • hkResHtml — Results: power-play and empty-net goals at the final
//   • hkSvLadderHtml — the Projections expand: Saves 20+ / 25+ / 30+
//   • hkFirstWrap — "When the first goal comes": who scores first, a goal of its own in the first 5 / 10 minutes
// Made-up fixtures in Real's own shapes (sv/s "27/29", toi, ppo, pp%, the summaries' events) — no answer of Real's is kept here, and the
// players' names are invented. Checks marked "(guard)" pass on 1.67.0 too.
//   node tests/v168e_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
/** one check: fn → [ok, got]; a throw (a function 1.67.0 doesn't have) is a failed check, never a stopped test */
const T = (what, fn) => { let ok = false, got; try { const r = fn(); ok = !!r[0]; got = r[1]; } catch (e) { got = `threw: ${String(e && e.message).slice(0, 160)}`; } check(what, ok, got); };
const strip = h => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));

const TEAMS = [{ id: 3, key: 'NYR', name: 'Rangers' }, { id: 4, key: 'PHI', name: 'Flyers' }];
const START = '2026-12-17T00:30:00.000Z';
const G = (a, h, period, periodName, min, sec, more = {}) => ({ id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period, periodName, timeRemainingMinutes: min, timeRemainingSeconds: sec, dateTime: START,
  awayTeamScore: a, homeTeamScore: h, awayTeamId: 3, homeTeamId: 4, awayTeam: TEAMS[0], homeTeam: TEAMS[1], season: 2026, seasonType: 'regularseason', ...more });
const PRE = (more = {}) => ({ id: 77, sport: 'nhl', status: 'scheduled', isClosed: false, dateTime: START, awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 3, homeTeamId: 4, awayTeam: TEAMS[0], homeTeam: TEAMS[1], season: 2026, seasonType: 'regularseason', ...more });
const PARTS = [{ period: 'P1', away: 0.9, home: 1.0 }, { period: 'P2', away: 1.0, home: 1.1 }, { period: 'P3', away: 0.9, home: 1.1 }];
const TS = [{ team: 'NYR', stat: 'Shots on goal', value: 29, low: 24, high: 34 }, { team: 'PHI', stat: 'Shots on goal', value: 31, low: 26, high: 36 }, { team: 'NYR', stat: 'Power-play goals', value: 0.7, low: 0, high: 2 }, { team: 'PHI', stat: 'Power-play goals', value: 0.6, low: 0, high: 2 }];
const pl = (id, first, last) => ({ id, firstName: first, lastName: last, displayName: `${first} ${last}` });
const gk = (tid, id, last, svs, toi) => ({ teamId: tid, position: 'G', playerId: id, minutes: +toi.split(':')[0], player: pl(id, 'Sam', last), statValues: sv({ 'sv/s': svs, 'sv%': 0, pp: 0, pim: 0, ast: 0, toi }) });
const sk = (tid, id, last, o, pos = 'C') => ({ teamId: tid, position: pos, playerId: id, minutes: 14, seconds: 12, player: pl(id, 'Alex', last), statValues: sv({ pts: 1, goal: 1, ast: 0, '+/-': 1, pim: 0, sog: 2, hits: 1, blks: 2, gva: 1, tka: 0, ...o }) });
const TB = (a, h) => [{ teamId: 3, statValues: sv(a) }, { teamId: 4, statValues: sv(h) }];
const ROWS = (r1, r2) => [{ sequence: 1, awayTeamScore: r1[0], homeTeamScore: r1[1], label: '1st' }, { sequence: 2, awayTeamScore: r2[0], homeTeamScore: r2[1], label: '2nd' }, { sequence: 3, awayTeamScore: null, homeTeamScore: null, label: '3rd' }];

// Each side's last 10 read in full. NYR (3): Sam Jay (39) started 8 — the newest two days before tonight —, Sam Kirk (38) 2; 27 of 29 and
// 20 of 23; its opponents' goalies 25 of 29 (4+ against: a bad night every time). PHI (4): Sam Nash (49) all 10, the newest last night —
// 27 of 29 in 6, 22 of 26 in 4 (4+ against); its opponents' 27 of 30. Minute by minute: NYR scored at 10', its opponent at 50', NYR at
// 57'; PHI's opponent at 12', PHI at 55' and 58'. Real's tags on 6 games' goals in their last 10 minutes: 2 into an empty net of 12.
const PAST = () => {
  const game = PRE(), meta = [], deep = {}, sums = {}, perTeam = { 3: [], 4: [] }, pbp = {};
  for (let k = 0; k < 10; k++) for (const [tid, oid, base, day] of [[3, 9, 100, 15], [4, 8, 200, 16]]) {
    const id = base + k, home = k % 2 === 0, at = new Date(Date.UTC(2026, 11, day - 2 * k, 0, 30)).toISOString(), a = home ? oid : tid, h = home ? tid : oid;
    const fin = tid === 3 ? (home ? [1, 2] : [2, 1]) : home ? [1, 2] : [2, 1];
    meta.push({ id, sport: 'nhl', status: 'final', isClosed: true, awayTeamId: a, homeTeamId: h, awayTeamScore: fin[0], homeTeamScore: fin[1], dateTime: at });
    const pb = tid === 3 ? [k < 8 ? gk(3, 39, 'Jay', '27/29', '60:00') : gk(3, 38, 'Kirk', '20/23', '60:00'), gk(oid, 91, 'Opp', '25/29', '60:00'), sk(3, 31, 'Gale', {})]
      : [k < 6 ? gk(4, 49, 'Nash', '27/29', '60:00') : gk(4, 49, 'Nash', '22/26', '60:00'), gk(oid, 81, 'Opp', '27/30', '60:00'), sk(4, 41, 'Kent', {})];
    deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: tid, statValues: sv({ sog: 29, pim: 6 }) }, { teamId: oid, statValues: sv({ sog: 29, pim: 8 }) }] }, playerBoxScores: pb };
    perTeam[tid].push(id);
    const me = home ? 'h' : 'a', op = home ? 'a' : 'h';
    const ev = tid === 3 ? [[null, me, 1, null, 0.5], [null, op, 3, null, 0.5], [null, me, 3, null, 0.85]] : [[null, op, 1, null, 0.6], [null, me, 3, null, 0.75], [null, me, 3, null, 0.9]];
    sums[id] = { a, h, t: at, lab: ['P1', 'P2', 'P3'], fin, ev };
    if (k < 3) pbp[id] = { a, h, gl: [[52, me, 1, []], [58.5, me, 2, k === 0 ? [501] : []]] };
  }
  return { game, teamIds: [3, 4], teamData: [{}, { games: meta.filter(m => m.awayTeamId === 3 || m.homeTeamId === 3) }, {}, {}, { games: meta.filter(m => m.awayTeamId === 4 || m.homeTeamId === 4) }, {}], teamFeeds: [], deep, flow: { perTeam, sums },
    extra: { pbp, tags: { 501: ['EmptyNet', 'Empty Net Goal', 12] } }, players: { players: [{ id: 39, teamId: 3, position: 'G', firstName: 'Sam', lastName: 'Jay' }, { id: 49, teamId: 4, position: 'G', firstName: 'Sam', lastName: 'Nash' }] },
    hkSv: { 3: [29.5, { 39: 0.912, 38: 0.9 }], 4: [31.2, { 49: 0.905 }] } }; // (SAVES PROJECTION's, by the goalies' side: the shots they face, each likely goalie's save rate)
};
const NAMES = ['cur', 'view', 'settings', 'stateReadings', 'askedReadings', 'ladSt', 'ladPct', 'ladTot', 'projLive', 'lnNote', 'lnSnap', 'propChance', 'ownProj', 'hkKeep', 'hkWinTile', 'hkTotHtml', 'hkNetHtml',
  'hkLgSee', 'hkxKeep', 'hkxRec', 'hkPreWin', 'hkGoalieTxt', 'hkBadTxt', 'hkPdoTxt', 'hkGkNews', 'hkGkNew', 'hkGkNoteHtml', 'hkGkRowHtml', 'hkGkCardHtml', 'hkLateHtml', 'hkBlowLiveHtml', 'hkHoldHtml', 'hkEnOf', 'hkResHtml', 'hkSvLadderHtml', 'hkFirstWrap'];
const mk = () => load(NAMES, { settings: { minConf: 60, open: true, learn: true } });
const S0 = mk();
const HKX = (() => { try { return S0.hkKeep(PAST()); } catch { return null; } })();
const REC = (o = {}) => ({ sport: 'nhl', kind: 'pre', at: Date.parse(START) - 5 * 3600e3, label: 'NYR @ PHI', names: { a: ['NYR', 'Rangers'], h: ['PHI', 'Flyers'] }, frac: 1, fracRaw: 1,
  pred: { projected_points: { away: 2.8, home: 3.2 }, period_points: PARTS, winner: { team: 'PHI', win_probability: 55 }, team_picks: [], player_props: [], team_stats: TS,
    player_projections: [{ player: 'Sam Jay', team: 'NYR', stats: [{ stat: 'sv/s', value: 27, low: 21, high: 33 }] }, { player: 'Sam Nash', team: 'PHI', stats: [{ stat: 'sv/s', value: 26, low: 20, high: 32 }] }] }, hk: HKX, ...o });
const onScreen = (S, g, rec, o = {}) => { Object.assign(S.cur, { sport: 'nhl', watch: { sport: 'nhl', id: 77 }, key: 'nhl:77', game: g, livePeriods: o.rows || ROWS([0, 0], [0, 0]), liveBox: o.box || [], liveTeamBox: o.tb || [], boxAt: o.boxAt || Date.now(), finalBox: o.finalBox || null, preds: { pre: rec }, data: rec }); return g; };
const TILE = '<div class="tile"><div class="k">Winner</div><div class="v">PHI 55%</div></div>';

// ─────────────────────────────── 1. what a reading keeps (hkxKeep, in hkKeep) ───────────────────────────────
{
  const k = HKX || {};
  T('1a: each side\'s days since its last game, its games read in full, its goalies by starts — the newest start\'s days, out tonight or not (ids and names only)', () => [k.r && JSON.stringify(k.r[3]) === '{"d":2,"n":10,"g":[["39","Sam Jay",8,2,0],["38","Sam Kirk",2,18,0]]}' && JSON.stringify(k.r[4]) === '{"d":1,"n":10,"g":[["49","Sam Nash",10,1,0]]}', k.r]);
  T('1b: each of the two sides\' goalies\' bad nights (4+ against or pulled) and every start on file (both sides\' games and their opponents\')', () => [k.b && JSON.stringify(k.b) === '{"38":[2,0,0],"39":[8,0,0],"49":[10,4,0]}' && JSON.stringify(k.bl) === '[40,14]', [k.b, k.bl]]);
  T('1c: each side\'s PDO parts from the goalies\' lines: [games, goals for, shots on the other goalies, goals against, shots on its own]', () => [k.p && JSON.stringify(k.p[3]) === '[10,40,290,22,278]' && JSON.stringify(k.p[4]) === '[10,30,300,28,278]', k.p]);
  T('1d: the period ends minute by minute — NYR led with 6 left in the 1st and 2nd in all 10 and held, PHI trailed in all three and drew level in the 3rd', () => [k.e && JSON.stringify(k.e[3].L) === '[[10,10],[10,10],[0,0]]' && JSON.stringify(k.e[3].f) === '[0,0,10]' && JSON.stringify(k.e[4].T) === '[[10,0],[10,0],[10,10]]' && JSON.stringify(k.e[4].f) === '[0,0,20]', k.e]);
  T('1e: the 3rd\'s goals by minute in each side\'s games (50\' and 57\'; 55\' and 58\')', () => [k.t && k.t[3][0] === 10 && k.t[3][1 + 9] === 10 && k.t[3][1 + 16] === 10 && k.t[4][1 + 14] === 10 && k.t[4][1 + 17] === 10 && k.t[3].length === 21, k.t]);
  T('1f: the empty-net share from Real\'s tags (games read play by play, goals in their last 10 minutes, empty-net among them) and SAVES PROJECTION\'s numbers', () => [JSON.stringify(k.en) === '[6,12,2]' && k.s && k.s[3][0] === 29.5 && k.s[3][1][39] === 0.912 && k.s[4][1][49] === 0.905, [k.en, k.s]]);
  T('1g: (guard) 1.67.0 (f)\'s own keep stands beside it (v, g)', () => [k.v === 1 && k.g && k.g[39] && k.g[39][0] === 8, k.g]);
  T('1h: the league\'s goals the briefing counted (hkLgSee): by minute of the 3rd, and the games with a goal in each period\'s last 6 minutes', () => {
    const d = {}; S0.hkLgSee(d, 't', [[{ m: 45.5 }, { m: 59.9 }, { m: 10 }], [{ m: 41 }]]); S0.hkLgSee(d, 'pe', [[{ m: 15 }, { m: 39 }], [{ m: 59 }], [{ m: 5 }]]);
    return [JSON.stringify(d.hkLg.t) === JSON.stringify([2, 1, 0, 0, 0, 0, 1, ...Array(13).fill(0), 1]) && JSON.stringify(d.hkLg.pe) === '[3,1,1,1]', d.hkLg]; });
  T('1i: (source) the briefing stashes its own numbers for the save — SAVES PROJECTION\'s d.hkSv, LATE GOALS\' and PERIOD ENDS\' league counts', () => [/\(d\.hkSv \|\|= \{\}\)\[def\] = \[\+\(\+xs\[att\]\)\.toFixed\(1\)/.test(SRC) && /hkLgSee\(d, 't', all\.map\(r => r\.goals\)\)/.test(SRC) && /hkLgSee\(d, 'pe', pool\.map\(g => g\.goals\)\)/.test(SRC), null]);
  T('1k: the briefing itself stashes them: SAVES PROJECTION\'s shots and save rates (by the goalies\' side), LATE GOALS\' league minutes of the 3rd', () => {
    const d = PAST(); delete d.hkSv; const sums = Object.values(d.flow.sums), L = [];
    S0.stateReadings(d, L, { tk: x => (x === 3 ? 'NYR' : 'PHI'), sport: 'nhl', solo: false, game: d.game, pools: { flow: [...sums, ...sums, ...sums] } });
    return [JSON.stringify(d.hkSv) === '{"3":[29,{"38":0.894,"39":0.906}],"4":[29,{"49":0.9}]}' && d.hkLg && d.hkLg.t && d.hkLg.t[0] === 60 && d.hkLg.t[1 + 9] === 30, [d.hkSv, d.hkLg]]; });
  T('1l: …and PERIOD ENDS\' league games with a goal in each period\'s last 6 minutes (40+ minute by minute)', () => {
    const d = PAST(); for (let i = 0; i < 45; i++) d.flow.sums[900 + i] = { a: 50, h: 51, t: '2026-12-01T00:00:00Z', lab: ['P1', 'P2', 'P3'], fin: [1, 1], tl: Array.from({ length: 17 }, (_, k) => (k < 5 ? [0, 0] : k < 9 ? [1, 0] : [1, 1])), ev: [[null, 'a', 1, null, 0.9], [null, 'h', 2, null, 0.2]] };
    S0.askedReadings(d, [], { tk: x => (x === 3 ? 'NYR' : 'PHI'), sport: 'nhl', solo: false, game: d.game, pools: {} });
    return [d.hkLg && JSON.stringify(d.hkLg.pe) === '[45,45,0,0]', d.hkLg]; });
  T('1j: small — under 2 KB as JSON', () => [JSON.stringify(k).length < 2048 && JSON.stringify(k).length > 300, JSON.stringify(k).length]);
}

// ─────────────────────────────── 2. the Winner tile before the game (#105, #117, #118) ───────────────────────────────
{
  const S = mk(), rec = REC();
  onScreen(S, PRE(), rec);
  const h = has('hkPreWin') ? S.hkPreWin(TILE, rec, rec.names) : TILE, t = strip(h);
  T('2a: likely in net and his rest: "NYR Sam Jay (8 of the last 10 starts) — 1 day\'s rest · PHI Sam Nash (10 of the last 10 starts) — back-to-back: he started last night"', () => [t.includes('Likely in net: NYR Sam Jay (8 of the last 10 starts) — 1 day\'s rest · PHI Sam Nash (10 of the last 10 starts) — back-to-back: he started last night'), t]);
  T('2b: his bad nights beside every start on file: "4+ against or pulled: Sam Jay 0 of 8 · Sam Nash 4 of 10 — every start on file 35%"', () => [t.includes('4+ against or pulled: Sam Jay 0 of 8 · Sam Nash 4 of 10 — every start on file 35%'), t]);
  T('2c: PDO over each side\'s games read in full, far from 100 called out: "NYR 105.9 (13.8% · .921, last 10) — running hot · PHI 99.9 (10.0% · .899, last 10)"', () => [t.includes('PDO (shooting % + save %): NYR 105.9 (13.8% · .921, last 10) — running hot · PHI 99.9 (10.0% · .899, last 10) — far from 100 tends to even out'), t]);
  T('2d: inside the tile (before its last </div>), the tile itself as it was', () => [h.startsWith(TILE.slice(0, -6)) && h.endsWith('</div>') && /<div class="ts hkgr"/.test(h) && /<div class="ts hkpdo"/.test(h), h.slice(0, 200)]);
  const rN = REC({ news0: { at: rec.at, gk: { PHI: ['Sam Ford', 'Confirmed goalie'] } } });
  onScreen(S, PRE(), rN);
  T('2e: the goalie Real names in net first ("Real: Confirmed goalie"), even one with no start in the games read', () => { const x = strip(S.hkPreWin(TILE, rN, rN.names)); return [x.includes('PHI Sam Ford (Real: Confirmed goalie)') && !x.includes('Sam Nash 4 of 10'), x]; });
  onScreen(S, G(1, 0, 1, '1st', 12, 0), rec);
  T('2f: (guard) in play, another sport, a reading without the new fields: the tile untouched', () => { if (!has('hkPreWin')) return [true, 'n/a']; const a = S.hkPreWin(TILE, rec, rec.names); onScreen(S, PRE(), rec); const b = S.hkPreWin(TILE, { ...rec, sport: 'nba' }, rec.names), c = S.hkPreWin(TILE, REC({ hk: { v: 1, g: { 39: [8, 216, 232] } } }), rec.names); return [a === TILE && b === TILE && c === TILE, [a, b, c].map(strip)]; });
  T('2g: (source) the pre-game Winner tile is drawn through it, the Live view\'s through hkWinTile as before', () => [/hkPreWin\(WL \? hkWinTile\(pushTile\(/.test(SRC) && /p\.winner\?\.win_probability\), r, nm\) \/\* \(1\.68\.0 \(e\)/.test(SRC), null]);
}

// ─────────────────────────────── 3. the goalie Real names in net, since the reading (#17) ───────────────────────────────
{
  const S = mk();
  T('3a: a late-news check keeps Real\'s word on the goalies (lnSnap\'s gk) — and lnTick and the games list\'s check both carry it', () => { const n1 = S.lnSnap({ game: PRE(), players: { players: [{ id: 49, teamId: 4, position: 'G', firstName: 'Sam', lastName: 'Nash', details: [{ text: 'Confirmed Goalie' }] }] } }, 'nhl'), x = S.hkGkNews(n1);
    return [JSON.stringify(x) === '{"gk":{"PHI":["Sam Nash","Confirmed Goalie"]}}' && (SRC.match(/\.\.\.xokNews\(r\.news0, n1, r\), \.\.\.hkGkNews\(n1\)/g) || []).length === 2 && JSON.stringify(S.hkGkNews({ gk: {} })) === '{}', x]; });
  const r = REC({ news0: { at: 1, gk: { NYR: ['Sam Jay', 'Expected goalie'] } }, news: { at: Date.parse('2026-12-16T23:41:00Z'), items: [], gk: { NYR: ['Sam Jay', 'Confirmed goalie'], PHI: ['Sam Nash', 'Expected goalie'] } } });
  onScreen(S, PRE(), r);
  T('3b: the notice: each side Real named since (a firmer word for NYR, a name for PHI): "In net tonight … NYR Sam Jay — Confirmed goalie · PHI Sam Nash — Expected goalie"', () => { const h = strip(S.hkGkNoteHtml(r)); return [h === 'In net tonight (Real\'s players list, checked 11:41 PM): NYR Sam Jay — Confirmed goalie · PHI Sam Nash — Expected goalie. Named since this reading.', h]; });
  T('3c: …in the late-news notice itself (lnNote), with no other news', () => { const h = strip(S.lnNote(r)); return [h.includes('In net tonight') && !h.includes('Late news since this reading'), h]; });
  const same = REC({ news0: { at: 1, gk: { NYR: ['Sam Jay', 'Confirmed goalie'] } }, news: { at: 2, items: [], gk: { NYR: ['Sam Jay', 'Confirmed goalie'] } } });
  const swap = REC({ news0: { at: 1, gk: { NYR: ['Sam Jay', 'Expected goalie'] } }, news: { at: 2, items: [{ kind: 'out', name: 'Sam Jay', team: 'NYR', now: 'not in net — Sam Kirk: Confirmed goalie' }], gk: { NYR: ['Sam Kirk', 'Confirmed goalie'] } } });
  T('3d: (guard) nothing new since the reading — nothing; another goalie the late news already names ("not in net — …") — not said twice', () => [!has('hkGkNoteHtml') || (S.hkGkNoteHtml(same) === '' && S.hkGkNoteHtml(swap) === ''), has('hkGkNoteHtml') ? [S.hkGkNoteHtml(same), S.hkGkNoteHtml(swap)] : 'n/a']);
  T('3e: another goalie with no such item: "(the reading had Sam Jay)"', () => { const x = REC({ news0: { at: 1, gk: { NYR: ['Sam Jay', 'Expected goalie'] } }, news: { at: 2, items: [], gk: { NYR: ['Sam Kirk', 'Confirmed goalie'] } } }); const h = strip(S.hkGkNoteHtml(x)); return [h.includes('NYR Sam Kirk — Confirmed goalie (the reading had Sam Jay)'), h]; });
  onScreen(S, G(0, 0, 1, '1st', 19, 0), r);
  T('3f: (guard) once the game is on: nothing (the Total tile says who is in net)', () => [!has('hkGkNoteHtml') || S.hkGkNoteHtml(r) === '', null]);
  T('3g: a games-list row before its start: "In net (Real, since its reading): NYR Sam Jay (Confirmed goalie) · PHI Sam Nash (Expected goalie)"; in play nothing', () => {
    const a = strip(S.hkGkRowHtml({ sport: 'nhl', rec: r }, null)), b = S.hkGkRowHtml({ sport: 'nhl', rec: r }, { st: 'live' });
    return [a === 'In net (Real, since its reading): NYR Sam Jay (Confirmed goalie) · PHI Sam Nash (Expected goalie)' && b === '' && /\$\{nws\}\$\{nop\}\$\{hkGkRowHtml\(g, nw\)\}/.test(SRC), [a, b]]; });
}

// ─────────────────────────────── 4. a goalie's saves card (#106) ───────────────────────────────
{
  const S = mk(), rec = REC({ news0: { at: 1, gk: { PHI: ['Sam Nash', 'Confirmed goalie'] } } }), card = (player, market, team) => ({ player, market, pick: 'over', line: '25.5', team, confidence: 60, reason: '' });
  onScreen(S, PRE(), rec);
  T('4a: before the game: SAVES PROJECTION\'s own numbers, his starts and rest, Real\'s word — "faces ~29.5 shots at .912 → ~26.9 saves, ~2.6 against · 8 of NYR\'s last 10 starts, 1 day\'s rest"', () => { const h = strip(S.hkGkCardHtml(card('Sam Jay', 'Saves', 'NYR'), rec, null)); return [h === 'SAVES PROJECTION: faces ~29.5 shots at .912 → ~26.9 saves, ~2.6 against · 8 of NYR\'s last 10 starts, 1 day\'s rest', h]; });
  T('4b: …PHI\'s, with Real\'s word: "· Real: Confirmed goalie"', () => { const h = strip(S.hkGkCardHtml(card('Sam Nash', 'Goals Against', 'PHI'), rec, null)); return [h === 'SAVES PROJECTION: faces ~31.2 shots at .905 → ~28.2 saves, ~3.0 against · 10 of PHI\'s last 10 starts, back-to-back: he started last night · Real: Confirmed goalie', h]; });
  const box = [gk(3, 39, 'Jay', '14/15', '26:00'), gk(4, 49, 'Nash', '10/12', '26:00'), sk(3, 31, 'Gale', {})];
  onScreen(S, G(2, 1, 2, '2nd', 14, 0), rec, { box });
  T('4c: in play: the shots to come and the rate they are priced at, no total of its own (its review: the tracker says "on track for") — "14 saves on 15 shots so far · ~16.7 more shots in the 34 min left at .912 (SAVES PROJECTION\'s rate, shrunk to the league)"', () => { const h = strip(S.hkGkCardHtml(card('Sam Jay', 'Saves', 'NYR'), rec, null)); return [h === '14 saves on 15 shots so far · ~16.7 more shots in the 34 min left at .912 (SAVES PROJECTION\'s rate, shrunk to the league)', h]; });
  T('4d: goals against: the same, at his own rate', () => { const h = strip(S.hkGkCardHtml(card('Sam Nash', 'Goals Against', 'PHI'), rec, null)); return [h === '10 saves on 12 shots so far · ~17.7 more shots in the 34 min left at .905 (SAVES PROJECTION\'s rate, shrunk to the league)', h]; });
  const box2 = [gk(3, 39, 'Jay', '10/14', '22:00'), gk(3, 38, 'Kirk', '6/6', '12:00'), gk(4, 49, 'Nash', '10/12', '34:00')];
  onScreen(S, G(1, 4, 2, '2nd', 6, 0), rec, { box: box2 });
  T('4e: pulled: his numbers are final', () => { const h = strip(S.hkGkCardHtml(card('Sam Jay', 'Saves', 'NYR'), rec, null)); return [h === 'Pulled — 10 saves on 14 shots, 4 against: his numbers are final', h]; });
  T('4f: (guard) a save-% card, a skater\'s card, a settled card: nothing', () => [!has('hkGkCardHtml') || (S.hkGkCardHtml(card('Sam Nash', 'Save %', 'PHI'), rec, null) === '' && S.hkGkCardHtml(card('Alex Gale', 'Shots on Goal', 'NYR'), rec, null) === '' && S.hkGkCardHtml(card('Sam Nash', 'Saves', 'PHI'), rec, { done: 'won' }) === ''), null]);
  T('4g: (source) the Props tab\'s card and the Live board\'s carry it beside baseball\'s', () => [/bbPaHtml\(t, cur\.data\)\}\$\{st\?\.done \? '' : hkGkCardHtml\(t, cur\.data, st\)\}/.test(SRC) && /bbPaHtml\(t, rec\) : ''\}\$\{isProp && !st\?\.done \? hkGkCardHtml\(t, rec, st\) : ''\}/.test(SRC), null]);
}

// ─────────────────────────────── 5. the 3rd's goals still to come (#114) ───────────────────────────────
{
  const S = mk(), rec = REC();
  rec.hk = { ...rec.hk, lg: { t: [40, ...Array(20).fill(2)] } };
  onScreen(S, G(1, 1, 3, '3rd', 7, 30), rec);
  T('5a: the 3rd with 7:30 left (52\' played): each side\'s games and the league\'s, the empty-net share — "NYR\'s games 1.0, PHI\'s 2.0 a game (the league 0.4)"', () => { const h = strip(S.hkLateHtml(rec)); return [h === "Goals still to come from 52': NYR's games 1.0, PHI's 2.0 a game (the league 0.4) · 17% of the goals in their games' last 10 minutes went into an empty net (Real's tags, 6 games)", h]; });
  onScreen(S, G(1, 1, 3, '3rd', 3, 0), rec);
  T('5b: with 3:00 left (57\' played): NYR\'s 57\' goal is past, PHI\'s 58\' still to come; the league\'s last three minutes', () => { const h = strip(S.hkLateHtml(rec)); return [h.startsWith(`Goals still to come from 57': NYR's games 0.0, PHI's 1.0 a game (the league ${(6 / 40).toFixed(1)})`), h]; });
  onScreen(S, G(1, 1, 3, '3rd', 2, 30), rec);
  T('5b2: with 2:30 left a minute\'s goals count by the part of it still to come (half of PHI\'s 58th)', () => { const h = strip(S.hkLateHtml(rec)); return [h.startsWith("Goals still to come from 57': NYR's games 0.0, PHI's 0.5 a game"), h]; });
  onScreen(S, G(1, 1, 3, '3rd', 7, 30), rec, { boxAt: Date.now() - 300e3 });
  T('5c: on the Total tile (hkTotHtml) — even with a box older than 2 minutes, the box\'s own rows waiting', () => { const h = S.hkTotHtml(rec); return [/<div class="lw hklt"/.test(h) && !/hksh|hknet|hksp/.test(h), strip(h)]; });
  onScreen(S, G(1, 1, 2, '2nd', 7, 30), rec);
  T('5d: (guard) the 2nd, the 3rd intermission, a reading without the counts: nothing', () => { const a = has('hkLateHtml') ? S.hkLateHtml(rec) : ''; onScreen(S, G(1, 1, 3, 'End 3rd', 0, 0), rec); const b = has('hkLateHtml') ? S.hkLateHtml(rec) : ''; onScreen(S, G(1, 1, 3, '3rd', 7, 30), REC({ hk: { v: 1 } })); const c = has('hkLateHtml') ? S.hkLateHtml(REC({ hk: { v: 1 } })) : ''; return [a === '' && b === '' && c === '', [a, b, c]]; });
}

// ─────────────────────────────── 6. the Winner tile in play: a starter pulled or shelled (#117), the period's end (#119) ───────────────────────────────
{
  const S = mk(), rec = REC();
  const box = [gk(3, 39, 'Jay', '18/19', '35:00'), gk(4, 49, 'Nash', '9/12', '22:00'), gk(4, 48, 'Moss', '8/8', '13:00')];
  onScreen(S, G(4, 1, 2, '2nd', 5, 0), rec, { box, rows: ROWS([3, 1], [0, 0]) });
  T('6a: PHI\'s starter pulled (goalieNow): "PHI pulled Sam Nash after 3 against on 12 — 4+ or pulled in 4 of his last 10 starts (every start on file 35%)"', () => { const h = strip(S.hkBlowLiveHtml(rec, S.cur.game, rec.names)); return [h === 'PHI pulled Sam Nash after 3 against on 12 — 4+ or pulled in 4 of his last 10 starts (every start on file 35%)', h]; });
  const box2 = [gk(3, 39, 'Jay', '18/19', '35:00'), gk(4, 49, 'Nash', '9/12', '35:00')];
  onScreen(S, G(4, 1, 2, '2nd', 5, 0), rec, { box: box2, rows: ROWS([3, 1], [0, 0]) });
  T('6b: 3+ against the one still in net: "Sam Nash (PHI) 3 against on 12 shots — 4+ or pulled in 4 of his last 10 starts"', () => { const h = strip(S.hkBlowLiveHtml(rec, S.cur.game, rec.names)); return [h.startsWith('Sam Nash (PHI) 3 against on 12 shots — 4+ or pulled in 4 of his last 10 starts'), h]; });
  T('6c: the period\'s last 6 minutes, a lead: "NYR up 3 with 5:00 left in the 2nd: NYR led with 6 min left in the 2nd in 10 of its last 10 — still led at the break in all 10 · PHI trailed then in 10 of its last 10 — level or better at the break in 0"', () => { const h = strip(S.hkHoldHtml(rec, S.cur.game, rec.names)); return [h === 'NYR up 3 with 5:00 left in the 2nd: NYR led with 6 min left in the 2nd in 10 of its last 10 — still led at the break in all 10 · PHI trailed then in 10 of its last 10 — level or better at the break in 0', h]; });
  const recL = REC(); recL.hk = { ...recL.hk, lg: { pe: [50, 20, 22, 30] } };
  onScreen(S, G(1, 1, 3, '3rd', 4, 12), recL, { box: box2 });
  T('6d: level in the 3rd: each side\'s goals in that stretch and the league\'s — "Level with 4:12 left in the 3rd — goals in a 3rd\'s last 6 min: NYR\'s games 1.00 for, 0.00 against · PHI\'s games 2.00 for, 0.00 against · the league: … 60% of 3rd periods"', () => { const h = strip(S.hkHoldHtml(recL, S.cur.game, recL.names)); return [h === "Level with 4:12 left in the 3rd — goals in a 3rd's last 6 min: NYR's games 1.00 for, 0.00 against · PHI's games 2.00 for, 0.00 against · the league: a goal in the last 6 min of 60% of 3rd periods", h]; });
  onScreen(S, G(4, 1, 2, '2nd', 7, 0), rec, { box: box2, rows: ROWS([3, 1], [0, 0]) });
  T('6e: (guard) 7:00 left, the intermission: no period-end line', () => { const a = has('hkHoldHtml') ? S.hkHoldHtml(rec, S.cur.game, rec.names) : ''; onScreen(S, G(4, 1, 2, '2nd Int', 0, 0), rec, { box: box2 }); const b = has('hkHoldHtml') ? S.hkHoldHtml(rec, S.cur.game, rec.names) : ''; return [a === '' && b === '', [a, b]]; });
  const S2 = mk(); onScreen(S2, G(4, 1, 2, '2nd', 5, 0), rec, { box, rows: ROWS([3, 1], [0, 0]) }); // (a tab of its own: goalieNow's memory of tonight's ice time is the tab's)
  T('6f: both on the live Winner tile (hkWinTile)', () => { const h = S2.hkWinTile(TILE, rec, rec.names); return [/<div class="ts hkbl"[^>]*>PHI pulled/.test(h) && /<div class="ts hkhd"[^>]*>NYR up 3 with 5:00 left/.test(h), strip(h)]; });
}

// ─────────────────────────────── 7. Results: special teams at the final (#136) ───────────────────────────────
{
  const S = mk(), rec = REC();
  const fb = [gk(3, 39, 'Jay', '28/30', '58:00'), gk(4, 49, 'Nash', '25/28', '57:30'), sk(3, 31, 'Gale', { goal: 2 }), sk(3, 32, 'Hart', { goal: 2 }), sk(4, 41, 'Kent', { goal: 2 })];
  const tb = TB({ sog: 28, 'pp%': 50, ppo: 4, pim: 6 }, { sog: 30, 'pp%': 0, ppo: 3, pim: 8 });
  onScreen(S, G(4, 2, 3, 'Final', 0, 0, { status: 'final', isClosed: true }), rec, { box: fb, tb, finalBox: 'nhl:77' });
  T('7a: "Special teams at the final, from Real\'s box: power-play goals NYR 2 – PHI 0 (on 4 and 3 power plays; the reading 0.7–0.6) · empty-net goals NYR 1 – PHI 0."', () => { const h = strip(S.hkResHtml(rec)); return [h === 'Special teams at the final, from Real\'s box: power-play goals NYR 2 – PHI 0 (on 4 and 3 power plays; the reading 0.7–0.6) · empty-net goals NYR 1 – PHI 0.', h]; });
  T('7b: a box that doesn\'t hold every goal: no empty-net word (never "none" from a short box)', () => { const short = fb.slice(0, 4); onScreen(S, G(4, 2, 3, 'Final', 0, 0, { status: 'final', isClosed: true }), rec, { box: short, tb, finalBox: 'nhl:77' }); const h = strip(S.hkResHtml(rec)); return [h === 'Special teams at the final, from Real\'s box: power-play goals NYR 2 – PHI 0 (on 4 and 3 power plays; the reading 0.7–0.6).', h]; });
  T('7c: (guard) before Real\'s final box is in, or in play: nothing', () => { onScreen(S, G(4, 2, 3, 'Final', 0, 0, { status: 'final', isClosed: true }), rec, { box: fb, tb }); const a = has('hkResHtml') ? S.hkResHtml(rec) : ''; onScreen(S, G(4, 2, 3, '3rd', 2, 0), rec, { box: fb, tb, finalBox: 'nhl:77' }); const b = has('hkResHtml') ? S.hkResHtml(rec) : ''; return [a === '' && b === '', [a, b]]; });
  T('7d: (source) the Results tab draws it — the graded reading\'s and the one settled from Real\'s box', () => [/\+ hkResHtml\(r\) \/\* \(1\.68\.0 \(e\)[^*]*\*\/ \+ tablesHtml\(gr\.tables, r\)/.test(SRC) && /rfTilesHtml\(r, se\.final\) \/\* \(1\.67\.0 \(k\)\) \*\/\}\$\{hkResHtml\(r\)/.test(SRC), null]);
}

// ─────────────────────────────── 8. the saves ladder on the Projections tab (#56) ───────────────────────────────
{
  const S = mk(), P0 = REC().pred, jay = P0.player_projections[0];
  const rec = REC({ pred: { ...P0, player_props: [{ player: 'Sam Jay', team: 'NYR', market: 'Saves', pick: 'over', line: '26.5', confidence: 55, projection: 27, reason: '' }] } });
  onScreen(S, PRE(), rec);
  T('8a: before the game, a goalie with a prop of his: 20+ / 25+ / 30+ priced as the panel prices a count from his projection (propChance)', () => {
    const h = S.hkSvLadderHtml(jay, rec), O = S.ownProj(jay, 'nhl', rec).find(x => x.market === 'Saves'), c = k => Math.round(100 * Math.min(0.99, Math.max(0.01, S.propChance(O.t, `${k}+`, true, O.count))));
    return [strip(h) === `Saves ladder · projects 27.0 · PHI's shots on goal: the reading 31 20+ ${c(20)}% 25+ ${c(25)}% 30+ ${c(30)}%` && c(20) > c(25) && c(25) > c(30), strip(h)]; });
  T('8b: (guard) no prop of his before the game: nothing (the panel\'s own lines under his row list these rungs)', () => [!has('hkSvLadderHtml') || S.hkSvLadderHtml(jay, REC()) === '', null]);
  const box = [gk(3, 39, 'Jay', '21/22', '40:00'), gk(4, 49, 'Nash', '20/22', '40:00')];
  onScreen(S, G(1, 2, 3, '3rd', 20, 0), rec, { box, rows: ROWS([1, 1], [0, 1]) });
  T('8c: in play by the tracker from his saves now: 20+ settled ✓, the others priced — and his goals against now (gaAt)', () => { const h = strip(S.hkSvLadderHtml(jay, rec)); return [/^Saves ladder · has 21 on 22 shots, 1 against · PHI's shots on goal: the reading 31(, on track for \d+)? ✓\s?20\+ 25\+ \d+% 30\+ \d+%$/.test(h), h]; });
  onScreen(S, G(1, 2, 3, 'Final', 0, 0, { status: 'final', isClosed: true }), rec, { box });
  T('8d: (guard) at the final: nothing (the panel\'s own lines mark how each ended); (source) drawn in the expand', () => [(!has('hkSvLadderHtml') || S.hkSvLadderHtml(jay, rec) === '') && /\$\{playerPropsHtml\(x, p, r\)\}\$\{hkSvLadderHtml\(x, r\)\}(?:\$\{[^{}]*\})*\$\{plWords\(x, cols, st\)\}/.test(SRC), null]);
}

// ─────────────────────────────── 9. who scores first (#40, the NHL's) ───────────────────────────────
{
  const S = mk(), rec = REC(), W = '<div class="watch wins"><div class="h">When the first goal comes</div><div class="wrow wn"><b>A goal in the first 5 minutes</b></div></div>';
  // piecewise Poisson by the reading's own period rows: P1 0.9 / 1.0, P2 1.0 / 1.1, P3 0.9 / 1.1
  let surv = 1, fa = 0, fh = 0; for (const [a, h] of [[0.9, 1.0], [1.0, 1.1], [0.9, 1.1]]) { const l = a + h, q = 1 - Math.exp(-l); fa += (surv * q * a) / l; fh += (surv * q * h) / l; surv *= Math.exp(-l); }
  const pc = v => Math.round(100 * v), e5 = (l, m) => pc(1 - Math.exp((-l * m) / 20));
  T('9a: "Scores first NYR N% · PHI M%" (and no goal in regulation, when it is 0.5%+) and a goal of its own in the first 5 / 10 minutes', () => { const h = strip(S.hkFirstWrap(W, rec, 'nhl')); return [h.endsWith(`Scores first NYR ${pc(fa)}% · PHI ${pc(fh)}%${surv >= 0.005 ? ` (no goal in regulation ${pc(surv)}%)` : ''}A goal of its own in the first 5 / 10 minutes NYR ${e5(0.9, 5)}% / ${e5(0.9, 10)}% · PHI ${e5(1.0, 5)}% / ${e5(1.0, 10)}%`) && pc(fa) + pc(fh) + pc(surv) >= 99, h]; });
  T('9b: inside the box (before its last </div>); soccer\'s box untouched (group f\'s own)', () => { const h = S.hkFirstWrap(W, rec, 'nhl'); return [h.startsWith(W.slice(0, -6)) && h.endsWith('</div></div>') && S.hkFirstWrap(W, rec, 'soccer') === W, h.slice(-120)]; });
  T('9c: no projected score: the box as it was; (source) winHtml draws it before the game', () => [(!has('hkFirstWrap') || S.hkFirstWrap(W, REC({ pred: { ...REC().pred, projected_points: {} } }), 'nhl') === W) && /hkFirstWrap\(winPreHtml\(r, sport\), r, sport\)/.test(SRC), null]);
}

// ─────────────────────────────── 10. nothing of it leaves the tab ───────────────────────────────
{
  const blk = (SRC.match(/\/\* 1\.68\.0 \(e\) — the NHL[\s\S]*?\n  function hkFirstWrap[\s\S]*?\n    \} catch \{ return html; \}\n  \}\n/) || [''])[0];
  T('10a: (source) the module asks nothing of Real or Claude, writes nothing to storage and logs nothing', () => [!!blk && blk.length > 8000 && !/GM_setValue|GM_xmlhttpRequest|\bgs\(|gsOk\(|realGet|askClaude|claudeJson|edgeSend|noteOnce\(|\bnote\(|alertSend/.test(blk), blk.length]);
  T('10b: a team key or a goalie\'s name with markup is drawn as text (esc)', () => {
    const S = mk(), rec = REC({ news0: { at: 1 }, news: { at: 2, items: [], gk: { '<i>NY': ['<b>Sam', 'Confirmed goalie'] } } }), bad = { ...TEAMS[0], key: '<i>NY' };
    onScreen(S, PRE({ awayTeam: bad }), rec);
    const h = [S.hkPreWin(TILE, rec, rec.names), S.hkGkNoteHtml(rec), S.hkGkRowHtml({ sport: 'nhl', rec }, null)].join('');
    return [h.includes('&lt;i&gt;NY') && h.includes('&lt;b&gt;Sam') && !/<i>|<b>Sam/.test(h), strip(h).slice(0, 300)]; });
  T('10c: (guard) slimOld lets `hk` go with the reading\'s other keeps', () => [/delete v\.hk\b|\bhk\b[^\n]{0,80}slimOld|slimOld[\s\S]{0,4000}\.hk\b/.test(SRC), null]);
}

// ─────────────────────────────── 11. its review ───────────────────────────────
{
  const mkR = () => load([...NAMES, 'playerPropsHtml', 'trackPick', 'anchorLive', 'propRow', 'hkLadMemo', 'hkProjMemo', 'hkOnTrack'], { settings: { minConf: 60, open: true, learn: true } });
  const prop = { player: 'Sam Jay', team: 'NYR', market: 'Saves', pick: 'over', line: '25.5', confidence: 60, projection: 27, range_low: 21, range_high: 33, reason: '' };
  const sf = f => { try { return f(); } catch (e) { return `threw: ${String(e && e.message).slice(0, 80)}`; } }; // (a function 1.67.0 doesn't have: a failed check, never a stopped test)
  const recP = REC({ pred: { ...REC().pred, player_props: [prop] } }), jay = recP.pred.player_projections[0], nash = recP.pred.player_projections[1];
  { // R1: the in-play ladder's rungs at the reading's own price — never a made-up 50% backed out at puck drop
    const S = mkR(); onScreen(S, PRE(), recP); const pre = strip(sf(() => S.hkSvLadderHtml(jay, recP))), pc = k => +((pre.match(new RegExp(`${k}\\+ (\\d+)%`)) || [])[1]);
    onScreen(S, G(0, 0, 1, '1st', 19, 30), recP, { box: [gk(3, 39, 'Jay', '0/0', '0:30'), gk(4, 49, 'Nash', '0/0', '0:30')] });
    const live = strip(sf(() => S.hkSvLadderHtml(jay, recP))), lc = k => +((live.match(new RegExp(`${k}\\+ (\\d+)%`)) || [])[1]);
    T('11a (R1): 30 s into the game, 0 saves: each rung within 6 points of its pre-game price (95 / 70 / 30 → about 94 / 71 / 27), never ~50% across', () => [[20, 25, 30].every(k => Number.isFinite(lc(k)) && Number.isFinite(pc(k)) && Math.abs(lc(k) - pc(k)) <= 6) && lc(20) > lc(25) && lc(25) > lc(30), `pre: ${pre} | live: ${live}`]);
  }
  { // R2: a pulled goalie's rungs: his numbers are final
    const S = mkR(); onScreen(S, G(1, 4, 2, '2nd', 6, 0), recP, { box: [gk(3, 39, 'Jay', '10/14', '22:00'), gk(3, 38, 'Kirk', '6/6', '12:00'), gk(4, 49, 'Nash', '10/12', '34:00')] });
    const lad = strip(sf(() => S.hkSvLadderHtml(jay, recP)));
    T('11b (R2): pulled at 10 saves: every rung above them ✗, none priced', () => [/^Saves ladder · pulled — has 10 on 14 shots, 4 against/.test(lad) && /✗\s?20\+ ✗\s?25\+ ✗\s?30\+$/.test(lad) && !/\d+\+ \d+%/.test(lad), lad]);
  }
  { // R3: a goalie with no prop: one ladder in his expand (the panel's own lines), in play too
    const S = mkR(), rec = REC();
    onScreen(S, G(1, 2, 3, '3rd', 20, 0), rec, { box: [gk(3, 39, 'Jay', '21/22', '40:00'), gk(4, 49, 'Nash', '20/22', '40:00')], rows: ROWS([1, 1], [0, 1]) });
    const own = strip(sf(() => S.playerPropsHtml(jay, rec.pred, rec))), lad = sf(() => S.hkSvLadderHtml(jay, rec));
    T('11c (R3): in play, no prop of his: no second ladder beside ownLines\' Saves rungs', () => [/Saves · 27.*25\+ \d+%/.test(own) && lad === '', [own, strip(lad)]]);
  }
  { // R4: Real's first box of the game: both goalies at 0:00, the backup listed first
    const S = mkR(); onScreen(S, G(0, 0, 1, '1st', 20, 0), recP, { box: [gk(3, 38, 'Kirk', '0/0', '0:00'), gk(3, 39, 'Jay', '0/0', '0:00'), gk(4, 49, 'Nash', '0/0', '0:00')] });
    const h = strip(sf(() => S.hkGkCardHtml(prop, recP, null))), l = strip(sf(() => S.hkSvLadderHtml(jay, recP)));
    T('11d (R4): at puck drop the starter\'s card never says "Not in net now — Sam Kirk is"; his ladder is priced', () => [h !== '' && !/Not in net now|Pulled/.test(h) && /20\+ \d+%/.test(l), [h, l]]);
    onScreen(S, G(0, 0, 1, '1st', 12, 0), recP, { box: [gk(3, 38, 'Kirk', '0/0', '0:00'), gk(3, 39, 'Jay', '5/5', '8:00'), gk(4, 49, 'Nash', '4/4', '8:00')] });
    const k = strip(sf(() => S.hkGkCardHtml({ ...prop, player: 'Sam Kirk' }, recP, null)));
    T('11e: (guard) once a goalie has ice time, the backup\'s card says who is in net', () => [k === 'Not in net now — Sam Jay is', k]);
  }
  { // R5: one "on track" number on the saves card
    const S = mkR(), t = { ...prop, confidence: 85 }, rec = REC({ pred: { ...REC().pred, player_props: [t] } });
    onScreen(S, G(2, 1, 2, '2nd', 14, 0), rec, { box: [gk(3, 39, 'Jay', '14/15', '26:00'), gk(4, 49, 'Nash', '10/12', '26:00'), sk(3, 31, 'Gale', {})] });
    const row = strip(sf(() => S.propRow(t))), a = (row.match(/on track for (\d+\.\d)/) || [])[1];
    T('11f (R5): the card\'s tracker says "on track for N"; the new line only the shots to come and the rate, no "saves on track" of its own', () => [!!a && /~16\.7 more shots in the 34 min left at \.912 \(SAVES PROJECTION's rate/.test(row) && !/saves on track|against on track/.test(row), row.slice(0, 400)]);
    onScreen(S, G(2, 2, 4, 'OT', 3, 0), rec, { box: [gk(3, 39, 'Jay', '24/26', '63:00'), gk(4, 49, 'Nash', '20/22', '63:00')] });
    const ot = sf(() => S.hkGkCardHtml(t, rec, null)), nk = REC({ pred: rec.pred, hk: { ...rec.hk, s: undefined } });
    onScreen(S, G(2, 1, 2, '2nd', 14, 0), nk, { box: [gk(3, 39, 'Jay', '14/15', '26:00'), gk(4, 49, 'Nash', '10/12', '26:00')] });
    const no = sf(() => S.hkGkCardHtml(t, nk, null));
    T('11g: in overtime, or with no SAVES PROJECTION kept: nothing (the line would only repeat the tracker)', () => [ot === '' && no === '', [strip(ot), strip(no)]]);
  }
  { // R6 / R7: said once, and only a firmer word
    const S = mkR();
    const swap = REC({ news0: { at: 1, gk: { NYR: ['Sam Jay', 'Expected goalie'] } }, news: { at: 2, items: [{ kind: 'out', name: 'Sam Jay', team: 'NYR', now: 'not in net — Sam Kirk: Confirmed goalie', lines: 0 }], gk: { NYR: ['Sam Kirk', 'Confirmed goalie'] } } });
    onScreen(S, PRE(), swap);
    const row = sf(() => S.hkGkRowHtml({ sport: 'nhl', rec: swap }, null));
    T('11h (R6): a list row whose late news already says "not in net — Sam Kirk": no "In net … Sam Kirk" again', () => [row === '', strip(row)]);
    const weak = REC({ news0: { at: 1, gk: { NYR: ['Sam Jay', 'Confirmed goalie'] } }, news: { at: 2, items: [], gk: { NYR: ['Sam Jay', 'Expected goalie'] } } });
    const n = sf(() => S.hkGkNoteHtml(weak)), rw = sf(() => S.hkGkRowHtml({ sport: 'nhl', rec: weak }, null));
    T('11i (R7): Confirmed → Expected is no news (the notice and the row)', () => [n === '' && rw === '', [strip(n), strip(rw)]]);
  }
  { // perf: the ladder's memo by player; hkOnTrack's by reading
    const S = mkR(), both = REC({ pred: { ...REC().pred, player_props: [prop, { ...prop, player: 'Sam Nash', team: 'PHI' }] } });
    onScreen(S, G(1, 2, 3, '3rd', 20, 0), both, { box: [gk(3, 39, 'Jay', '21/22', '40:00'), gk(4, 49, 'Nash', '20/22', '40:00')], rows: ROWS([1, 1], [0, 1]) });
    const a1 = sf(() => S.hkSvLadderHtml(jay, both)), b1 = sf(() => S.hkSvLadderHtml(nash, both)), a2 = sf(() => S.hkSvLadderHtml(jay, both));
    T('11j (perf): two goalies\' expands open at once: each keeps its own ladder (by player) — the same draw again', () => [a1 !== '' && b1 !== '' && a1 === a2 && S.hkLadMemo instanceof Map && S.hkLadMemo.size === 2, S.hkLadMemo && S.hkLadMemo.size]);
    const old = { ...both, at: both.at - 3600e3 }; S.cur.preds = { pre: old, live: both };
    const row = both.pred.team_stats[1]; sf(() => { S.hkOnTrack(old, [row]); S.hkOnTrack(both, [row]); S.hkOnTrack(old, [row]); });
    T('11k (perf): an older reading\'s Projections tab and the Total tile\'s newest keep their own projection (hkOnTrack by reading)', () => [S.hkProjMemo instanceof Map && S.hkProjMemo.size === 2, S.hkProjMemo && S.hkProjMemo.size]);
  }
}

done();
