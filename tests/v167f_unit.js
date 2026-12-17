// 1.67.0 (f) — the NHL (Real's NHL games of Dec 16–17 followed in its own answers: a 3-0 3rd with the home side on the power play, two
// 1-1 1st periods, a power play with :11 left). What a hockey watcher wanted on the tiles and the prop cards, from what the panel reads anyway:
//   • hkOtHtml — the Winner tile from the 2nd intermission: the overtime and shoot-out chance (the tracker's own questions, as a card prices them)
//   • hkLeadHtml / hkKeep's `l` — the Winner tile: each side's own record from tonight's margin after two periods
//   • hkSpecHtml — the Total tile: tonight's power plays (pp% × ppo) and penalty minutes, beside the reading's
//   • hkShotHtml — the Total tile: shots on goal tonight and the finishing, the reading's shots and where they are on track to end
//   • hkNetHtml / hkKeep's `g` — the Total tile: the goalie in net now, his saves tonight against his own last games
//   • hkChip / hkKeep's `f` — a live prop card's chip: a goalie's save rate, a centre's faceoffs, a skater's power-play time
//   • FACEOFF PACE (hkFoLines) — the briefing's faceoffs section (on fixbuilt's "nothing built" list until now)
// Made-up fixtures in Real's own shapes (its labels: sog, fo%, pim, pp%, ppo, sv/s, fo "5/10", toi, "pp toi") — no answer of Real's is kept
// here, and the players' names are invented. Checks marked "(guard)" pass on 1.66.0 too.
//   node tests/v167f_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
/** one check: fn → [ok, got]; a throw (a function 1.66.0 doesn't have) is a failed check, never a stopped test */
const T = (what, fn) => { let ok = false, got; try { const r = fn(); ok = !!r[0]; got = r[1]; } catch (e) { got = `threw: ${String(e && e.message).slice(0, 160)}`; } check(what, ok, got); };
const strip = h => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));

const TEAMS = [{ id: 3, key: 'NYR', name: 'Rangers' }, { id: 4, key: 'PHI', name: 'Flyers' }];
const G = (a, h, period, periodName, min, sec, more = {}) => ({ id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period, periodName, timeRemainingMinutes: min, timeRemainingSeconds: sec,
  awayTeamScore: a, homeTeamScore: h, awayTeamId: 3, homeTeamId: 4, awayTeam: TEAMS[0], homeTeam: TEAMS[1], season: 2026, seasonType: 'regularseason', ...more });
const PARTS = [{ period: 'P1', away: 0.9, home: 1.0 }, { period: 'P2', away: 1.0, home: 1.1 }, { period: 'P3', away: 0.9, home: 1.1 }];
const TS = [{ team: 'NYR', stat: 'Shots on goal', value: 29, low: 24, high: 34 }, { team: 'PHI', stat: 'Shots on goal', value: 27, low: 22, high: 32 }, { team: 'NYR', stat: 'Penalty minutes', value: 8, low: 4, high: 12 }, { team: 'PHI', stat: 'Penalty minutes', value: 9, low: 4, high: 12 }];
const HK = { v: 1, g: { 901: [9, 230, 257] }, f: { 911: [10, 105, 200] }, l: { 3: [[6, 1, 0], [3, 1, 0], [4, 2, 2], [3, 2, 0], [4, 4, 0]], 4: [[2, 0, 0], [5, 1, 0], [6, 3, 3], [4, 3, 0], [7, 7, 0]] } };
const REC = (o = {}) => ({ sport: 'nhl', kind: 'pre', at: Date.now() - 3600e3, label: 'NYR @ PHI', names: { a: ['NYR', 'Rangers'], h: ['PHI', 'Flyers'] }, frac: 1, fracRaw: 1,
  pred: { projected_points: { away: 2.8, home: 3.2 }, period_points: PARTS, winner: { team: 'PHI', win_probability: 55 }, team_picks: [], player_props: [], team_stats: TS }, ...o });
const pl = (id, first, last) => ({ id, firstName: first, lastName: last, displayName: `${first} ${last}` });
const gk = (tid, id, last, svs, toi) => ({ teamId: tid, position: 'G', playerId: id, minutes: +toi.split(':')[0], player: pl(id, 'Sam', last), statValues: sv({ 'sv/s': svs, 'sv%': 0, pp: 0, pim: 0, ast: 0, toi }) });
const sk = (tid, id, last, o, pos = 'C') => ({ teamId: tid, position: pos, playerId: id, minutes: 14, seconds: 12, player: pl(id, 'Alex', last), statValues: sv({ pts: 1, goal: 1, ast: 0, '+/-': 1, pim: 0, sog: 2, hits: 1, blks: 2, gva: 1, tka: 0, ...o }) });
const TB = (a, h) => [{ teamId: 3, statValues: sv(a) }, { teamId: 4, statValues: sv(h) }];
const BOX = [gk(3, 901, 'Ames', '22/25', '45:25'), gk(4, 902, 'Brook', '17/17', '45:30'), sk(4, 911, 'Cole', { fo: '5/10', toi: '14:12', 'pp toi': '02:32', 'sh toi': '03:42' }), sk(4, 912, 'Dunn', { 'fo%': '.0', toi: '16:01', 'pp toi': '00:00' }, 'D')];
const TBOX = TB({ sog: 25, hits: 16, 'fo%': '53.3', pim: 19, 'pp%': 0, ppo: 3, blks: 11, tka: 5, gva: 16 }, { sog: 17, hits: 12, 'fo%': '46.7', pim: 15, 'pp%': 25, ppo: 4, blks: 9, tka: 4, gva: 12 });
const ROWS = (r1, r2) => [{ sequence: 1, awayTeamScore: r1[0], homeTeamScore: r1[1], label: '1st' }, { sequence: 2, awayTeamScore: r2[0], homeTeamScore: r2[1], label: '2nd' }, { sequence: 3, awayTeamScore: null, homeTeamScore: null, label: '3rd' }];
const NAMES = ['cur', 'view', 'ladSt', 'ladPct', 'ladTot', 'projLive', 'propMinsOf', 'moreReadings', 'fixCover', 'FIX_BUILT_V', 'READING_SYSTEM',
  'hkOtHtml', 'hkLeadHtml', 'hkWinTile', 'hkTotHtml', 'hkSpecHtml', 'hkShotHtml', 'hkNetHtml', 'hkChip', 'hkKeep', 'hkFoLines'];
const mk = () => load(NAMES, { settings: { minConf: 60, open: true, learn: true } });
const onScreen = (S, g, rec, o = {}) => { Object.assign(S.cur, { sport: 'nhl', watch: { sport: 'nhl', id: 77 }, key: 'nhl:77', game: g, livePeriods: o.rows || ROWS([0, 0], [0, 0]), liveBox: o.box || BOX, liveTeamBox: o.tb || TBOX, boxAt: o.boxAt || Date.now(), finalBox: null, preds: { pre: rec } }); return g; };
const card = m => ({ market: m, pick: 'Yes', team: 'game', counts: 'score', confidence: 50, reason: '' });

// ─────────────────────────────── 1. overtime and the shoot-out on the Winner tile ───────────────────────────────
{
  const S = mk(), rec = REC({ hk: HK });
  const g1 = onScreen(S, G(1, 1, 3, '3rd', 10, 0), rec, { rows: ROWS([1, 0], [0, 1]) });
  T('1a: level 1-1 with 10:00 of the 3rd left: "Overtime ~N% · a shoot-out ~M%" — the same numbers a card on either question shows (ladSt / ladPct)', () => {
    const h = strip(S.hkOtHtml(rec, g1, rec.names)), ot = S.ladPct(S.ladSt(rec, card('Game goes to overtime'))), so = S.ladPct(S.ladSt(rec, card('Game decided by shootout')));
    return [ot >= 30 && ot <= 65 && so >= 8 && so < ot && h === `Overtime ~${ot}% · a shoot-out ~${so}%`, { h, ot, so }]; });
  const g2 = onScreen(S, G(2, 2, 2, '2nd Int', 0, 0), rec, { rows: ROWS([1, 1], [1, 1]) });
  T('1b: from the 2nd intermission (level 2-2): its own chance, lower than with 10:00 of the 3rd left at 1-1', () => { const h = strip(S.hkOtHtml(rec, g2, rec.names)), m = /^Overtime ~(\d+)% · a shoot-out ~(\d+)%$/.exec(h); return [!!m && +m[1] >= 15 && +m[1] < 45, h]; });
  const g3 = onScreen(S, G(0, 3, 3, '3rd', 13, 39), rec, { rows: ROWS([0, 2], [0, 1]) });
  T('1c: PHI up 3 with 13:39 left: nothing (under 3%)', () => [S.hkOtHtml(rec, g3, rec.names) === '', S.hkOtHtml(rec, g3, rec.names)]);
  const g4 = onScreen(S, G(1, 1, 2, '2nd', 10, 0), rec);
  T('1d: the middle of the 2nd: nothing yet', () => [S.hkOtHtml(rec, g4, rec.names) === '', S.hkOtHtml(rec, g4, rec.names)]);
  const g5 = onScreen(S, G(2, 2, 4, 'OT', 3, 0), rec);
  T('1e: a regular-season overtime with 3:00 left: "3-on-3 overtime: a shoot-out ~N%" (its card\'s number)', () => { const h = strip(S.hkOtHtml(rec, g5, rec.names)), so = S.ladPct(S.ladSt(rec, card('Game decided by shootout'))); return [/^3-on-3 overtime: a shoot-out ~\d+% \(no goal in what is left of it\)$/.test(h) && h.includes(`~${so}%`), { h, so }]; });
  const g6 = onScreen(S, G(2, 2, 4, 'OT', 12, 0, { seasonType: 'postseason' }), rec);
  T('1f: a play-off overtime: "sudden-death overtime: the next goal wins" (no shoot-out)', () => [strip(S.hkOtHtml(rec, g6, rec.names)) === 'sudden-death overtime: the next goal wins', S.hkOtHtml(rec, g6, rec.names)]);
  const g6b = onScreen(S, G(2, 2, 5, '2OT', 15, 0, { seasonType: 'postseason' }), rec);
  T('1f2: …a play-off game\'s second overtime too (never "a shoot-out")', () => [strip(S.hkOtHtml(rec, g6b, rec.names)) === 'sudden-death overtime: the next goal wins', S.hkOtHtml(rec, g6b, rec.names)]);
  const g7 = onScreen(S, G(2, 2, 5, 'SO', 0, 0), rec);
  T('1g: the shoot-out itself: "a shoot-out decides it"', () => [strip(S.hkOtHtml(rec, g7, rec.names)) === 'a shoot-out decides it', S.hkOtHtml(rec, g7, rec.names)]);
  const g8 = onScreen(S, G(3, 2, 4, 'Final/OT', 0, 0, { status: 'final', isClosed: true }), rec);
  T('1h: (guard) a final: nothing', () => [!has('hkOtHtml') || S.hkOtHtml(rec, g8, rec.names) === '', has('hkOtHtml') ? S.hkOtHtml(rec, g8, rec.names) : 'n/a']);
  onScreen(S, g1, rec, { rows: ROWS([1, 0], [0, 1]) });
  T('1i: the live Winner tile carries it (hkWinTile after pushTile), another sport\'s tile untouched', () => { const w = '<div class="tile"><div class="k">Winner</div>PHI 55%</div>', h = S.hkWinTile(w, rec, rec.names), o = S.hkWinTile(w, { ...rec, sport: 'nba' }, rec.names);
    return [/^<div class="tile"><div class="k">Winner<\/div>PHI 55%<div class="ts hkot"[^>]*>Overtime ~<b>\d+%<\/b>/.test(h) && h.endsWith('</div>') && o === w, h]; });
  T('1j: (source) the Live view\'s Winner tile is drawn through it', () => [/WL \? hkWinTile\(pushTile\((?:wn3Tile\(WL, [^)]*\)|WL), r, nm\), r, nm\)/.test(SRC), null] /* (1.67.0: soccer's three outcomes — (g)'s wn3Tile — drawn inside it) */);
}

// ─────────────────────────────── 2. after two periods: each side's own record ───────────────────────────────
{
  const S = mk(), rec = REC({ hk: HK });
  const g = onScreen(S, G(0, 3, 3, '3rd', 13, 39), rec, { rows: ROWS([0, 2], [0, 1]) });
  T('2a: PHI up 3 after two (Real\'s period rows): "After two PHI up 3 — NYR trailed by 2+ after two in 6 of its last 20 — won 1 · PHI led by 2+ in 7 of its last 24 — won all 7"', () => {
    const h = strip(S.hkLeadHtml(rec, g, rec.names)); return [h === 'After two PHI up 3 — NYR trailed by 2+ after two in 6 of its last 20 — won 1 · PHI led by 2+ in 7 of its last 24 — won all 7', h]; });
  const gl = onScreen(S, G(1, 1, 3, '3rd', 10, 0), rec, { rows: ROWS([1, 0], [0, 1]) });
  T('2b: level after two: "Level after two (1-1)", and how many of those went to overtime', () => { const h = strip(S.hkLeadHtml(rec, gl, rec.names)); return [h === 'Level after two (1-1) — NYR level after two in 4 of its last 20 — won 2 (2 went to overtime) · PHI level in 6 of its last 24 — won 3 (3 went to overtime)', h]; });
  const gi = onScreen(S, G(1, 2, 2, '2nd Int', 0, 0), rec, { rows: [] });
  T('2c: at the 2nd intermission with no period rows yet: the score itself is the score after two (PHI up 1)', () => { const h = strip(S.hkLeadHtml(rec, gi, rec.names)); return [/^After two PHI up 1 — NYR trailed by one after two in 3 of its last 20 — won 1 · PHI led by one in 4 of its last 24 — won 3$/.test(h), h]; });
  const go = onScreen(S, G(2, 2, 4, 'OT', 3, 0), rec);
  T('2d: overtime, a reading without `hk` (made before 1.67.0), period rows ahead of the score: nothing', () => { const a = S.hkLeadHtml(rec, go, rec.names), b = S.hkLeadHtml(REC(), onScreen(S, G(0, 3, 3, '3rd', 13, 39), REC(), { rows: ROWS([0, 2], [0, 1]) }), rec.names), c = S.hkLeadHtml(rec, onScreen(S, G(0, 1, 3, '3rd', 13, 39), rec, { rows: ROWS([0, 2], [0, 1]) }), rec.names); return [a === '' && b === '' && c === '', [a, b, c]]; });
  onScreen(S, g, rec, { rows: ROWS([0, 2], [0, 1]) });
  T('2e: on the Winner tile too, under the overtime line\'s place', () => { const h = S.hkWinTile('<div class="tile">x</div>', rec, rec.names); return [/<div class="ts hkld"[^>]*>After two PHI up 3/.test(h), h]; });
}

// ─────────────────────────────── 3. the Total tile: shots, the goalies, special teams ───────────────────────────────
{
  const S = mk(), rec = REC({ hk: HK });
  onScreen(S, G(0, 3, 3, '3rd', 13, 39), rec, { rows: ROWS([0, 2], [0, 1]) });
  const P = S.projLive(rec), ta = P && P.team(TS[0]), th = P && P.team(TS[1]), on = ta && th ? `${Math.round(ta.have + ta.more)}–${Math.round(th.have + th.more)}` : '?';
  T('3a: shots on goal tonight and the finishing, the reading\'s shots and where the Projections tab has them on track to end', () => { const h = strip(S.hkShotHtml(rec, S.cur.game, TBOX, rec.names)); return [h === `Shots NYR 25 – PHI 17 · scored on 0% – 18% of them (the league about 10%) · the reading 29–27, on track for ${on}` && on !== '?', h]; });
  T('3b: the goalie in net now on each side, his saves tonight beside his own last games the reading read ("his last 9 .895"; none kept for the other: tonight alone)', () => { const h = strip(S.hkNetHtml(rec, S.cur.game, BOX, rec.names)); return [h === 'In net: Sam Ames 22 of 25 (.880 · his last 9 .895) · Sam Brook 17 of 17 (1.000)', h]; });
  T('3c: power plays (pp% × ppo, Real has no power-play goals column) and penalty minutes beside the reading\'s', () => { const h = strip(S.hkSpecHtml(rec, S.cur.game, TBOX, rec.names)); return [h === 'Power plays NYR 0 for 3 · PHI 1 for 4 · penalty minutes 19–15 (the reading 8–9)', h]; });
  T('3d: Real\'s own way of writing pp% (33.3 of 6): 2 for 6', () => { const tb = TB({ sog: 22, 'pp%': 33.3, ppo: 6, pim: 19 }, { sog: 28, 'pp%': 28.6, ppo: 7, pim: 13 }); const h = strip(S.hkSpecHtml(rec, S.cur.game, tb, rec.names)); return [h.startsWith('Power plays NYR 2 for 6 · PHI 2 for 7 · penalty minutes 19–13'), h]; });
  T('3e: a relieved starter: the goalie in now, and whom he came in for', () => {
    const box = [gk(3, 901, 'Ames', '10/14', '25:10'), gk(3, 903, 'Ford', '6/6', '18:20'), gk(4, 902, 'Brook', '17/17', '45:30')];
    const h = strip(S.hkNetHtml(rec, onScreen(S, G(0, 4, 3, '3rd', 16, 30), rec, { box, rows: ROWS([0, 3], [0, 1]) }), box, rec.names)); return [/^In net: Sam Ford 6 of 6 \(1\.000\) — in for Sam Ames \(10 of 14\) · Sam Brook 17 of 17/.test(h), h]; });
  onScreen(S, G(0, 3, 3, '3rd', 13, 39), rec, { rows: ROWS([0, 2], [0, 1]) });
  T('3f: all three on the Total tile in play (ladTot), under the power play\'s line', () => { const L = S.ladTot(rec), h = L && L.html; return [!!h && /<div class="lw hksh"[^>]*>Shots /.test(h) && /<div class="lw hknet"[^>]*>In net: /.test(h) && /<div class="lw hksp"[^>]*>Power plays /.test(h), strip(h).slice(0, 400)]; });
  onScreen(S, G(0, 3, 3, '3rd', 13, 39), rec, { rows: ROWS([0, 2], [0, 1]), boxAt: Date.now() - 180e3 });
  T('3g: a box older than 2 minutes (the tab away): the rows wait for the next', () => [S.hkTotHtml(rec) === '', strip(S.hkTotHtml(rec))]);
  onScreen(S, G(0, 0, 1, '1st', 19, 30), rec, { tb: TB({ sog: 0, 'pp%': 0, ppo: 0, pim: 0 }, { sog: 0, 'pp%': 0, ppo: 0, pim: 0 }), box: [] });
  T('3h: the opening seconds (an all-zero box): nothing', () => [S.hkTotHtml(rec) === '', strip(S.hkTotHtml(rec))]);
  T('3i: (guard) another sport\'s Total tile: nothing of it', () => [!has('hkTotHtml') || S.hkTotHtml({ ...rec, sport: 'nba' }) === '', null]);
}

// ─────────────────────────────── 4. the prop cards' chip ───────────────────────────────
{
  const S = mk(), rec = REC({ hk: HK });
  onScreen(S, G(0, 3, 3, '3rd', 13, 39), rec, { rows: ROWS([0, 2], [0, 1]) });
  const t = (player, market, team = 'PHI') => ({ player, market, pick: 'Over 1.5', team, confidence: 60, reason: '' });
  T('4a: a faceoffs-won card: "14:12 on ice · won 5 of 10, his last 10 53%" (his faceoffs the reading read: 105 of 200)', () => { const c = S.propMinsOf(t('Alex Cole', 'Faceoffs Won'), rec, null); return [c && c.chip === '14:12 on ice · won 5 of 10, his last 10 53%' && c.b === null, c]; });
  T('4b: …the same player\'s shots card, priced off the same box: his power-play time instead ("2:32 on the PP") — each market its own chip', () => { const c = S.propMinsOf(t('Alex Cole', 'Shots on Goal'), rec, null), p = S.propMinsOf(t('Alex Cole', 'Points'), rec, null); return [c && c.chip === '14:12 on ice · 2:32 on the PP' && p && p.chip === c.chip, [c, p]]; });
  T('4c: a goalie\'s saves card: ".880 tonight, his last 9 .895"', () => { const c = S.propMinsOf(t('Sam Ames', 'Saves', 'NYR'), rec, null); return [c && c.chip === '45:25 on ice · .880 tonight, his last 9 .895', c]; });
  T('4d: (guard) no power-play time, a blocked-shots line, a reading with nothing kept: the ice time alone', () => { const a = S.propMinsOf(t('Alex Dunn', 'Shots on Goal'), rec, null), b = S.propMinsOf(t('Alex Cole', 'Blocked Shots'), rec, null); return [a && a.chip === '16:01 on ice' && b && b.chip === '14:12 on ice', [a, b]]; });
  T('4e: a reading made before 1.67.0 (no `hk`): tonight\'s faceoffs alone', () => { const c = S.propMinsOf(t('Alex Cole', 'Faceoffs Won'), { ...REC(), at: rec.at + 1 }, null); return [c && c.chip === '14:12 on ice · won 5 of 10', c]; });
}

// ─────────────────────────────── 5. what a reading keeps (hkKeep) and FACEOFF PACE ───────────────────────────────
// Each side's last 10 read in full: NYR's centres 31 (11/20), 32 (10/18), 33 (3/6) and a goalie 39 (27/30); PHI's 41 (9/16), 42 (8/17), 43
// (6/12 in its last 5 only) and 49 (25/27); the summaries' score after two and the finals (one game went past regulation each).
const PAST = () => {
  const game = { id: 77, sport: 'nhl', status: 'scheduled', awayTeamId: 3, homeTeamId: 4, awayTeam: TEAMS[0], homeTeam: TEAMS[1], dateTime: '2026-12-17T00:30:00.000Z', season: 2026, seasonType: 'regularseason' };
  const meta = [], deep = {}, sums = {}, perTeam = { 3: [], 4: [] };
  const tbx = (tid, oid) => [{ teamId: tid, statValues: sv({ sog: 30, 'fo%': '52', pim: 8, 'pp%': 20, ppo: 3 }) }, { teamId: oid, statValues: sv({ sog: 28, 'fo%': '48', pim: 6, 'pp%': 0, ppo: 2 }) }];
  for (let k = 0; k < 11; k++) for (const [tid, oid, base] of [[3, 9, 100], [4, 8, 200]]) {
    const id = base + k, home = k % 2 === 0, at = new Date(Date.UTC(2026, 11, 15 - k)).toISOString(), a = home ? oid : tid, h = home ? tid : oid;
    const us = k % 3 === 0 ? 2 : 4, them = k % 3 === 0 ? 3 : 1, fin = home ? [them, us] : [us, them];
    meta.push({ id, sport: 'nhl', status: 'final', isClosed: true, awayTeamId: a, homeTeamId: h, awayTeamScore: fin[0], homeTeamScore: fin[1], dateTime: at });
    const pb = tid === 3 ? [sk(3, 31, 'Gale', { fo: '11/20' }), sk(3, 32, 'Hart', { fo: '10/18' }), sk(3, 33, 'Irwin', { fo: '3/6' }), gk(3, 39, 'Jay', '27/30', '60:00'), sk(oid, 91, 'Opp', { fo: '27/58' })]
      : [sk(4, 41, 'Kent', { fo: '9/16' }), sk(4, 42, 'Lowe', { fo: '8/17' }), sk(4, 43, 'Moss', { fo: k < 5 ? '6/12' : '0/0' }), gk(4, 49, 'Nash', '25/27', '60:00'), sk(oid, 81, 'Opp', { fo: '22/45' })];
    deep[id] = k === 10 ? { gameBoxScore: { teamBoxScores: [{ teamId: tid, statValues: sv({ sog: 0, pim: 0 }) }, { teamId: oid, statValues: sv({ sog: 0, pim: 0 }) }] }, playerBoxScores: pb } : { gameBoxScore: { teamBoxScores: tbx(tid, oid) }, playerBoxScores: pb }; // (the 11th: Real's all-zero box — no game)
    perTeam[tid].push(id);
    sums[id] = { a, h, lab: k === 3 ? ['P1', 'P2', 'P3', 'OT'] : ['P1', 'P2', 'P3'], cum: [[0, 0], [0, 0], [fin[0] - 1, fin[1] - 1], fin], fin };
  }
  return { game, teamIds: [3, 4], teamData: [{}, { games: meta.filter(m => m.awayTeamId === 3 || m.homeTeamId === 3) }, {}, {}, { games: meta.filter(m => m.awayTeamId === 4 || m.homeTeamId === 4) }, {}], teamFeeds: [], deep, flow: { perTeam, sums } };
};
{
  const S = mk(), d = PAST();
  T('5a: hkKeep: each goalie\'s games, saves and shots and each skater\'s faceoffs over the last 10 read in full (an all-zero box left out) — counts by id, no name', () => {
    const k = S.hkKeep(d); return [k && k.v === 1 && JSON.stringify(k.g) === '{"39":[10,270,300],"49":[10,250,270]}' && JSON.stringify(k.f) === '{"31":[10,110,200],"32":[10,100,180],"33":[10,30,60],"41":[10,90,160],"42":[10,80,170],"43":[5,30,60]}', k]; });
  T('5b: …and each side\'s result from every margin after two (its summaries: a game past regulation counted as such)', () => { const k = S.hkKeep(d), n = x => x.reduce((t, y) => t + y[0], 0); return [k && k.l && n(k.l[3]) === 11 && n(k.l[4]) === 11 && k.l[3][4][0] === 7 && k.l[3][4][1] === 7 && k.l[3][1][0] === 4 && k.l[3][1][2] === 1, k && k.l]; });
  T('5c: (source) run() keeps it on an NHL reading (`hk`), outside its picks', () => [/if \(sport === 'nhl'\) \{ try \{ const hk = hkKeep\(data\); if \(hk\) out\.hk = hk; \}/.test(SRC), null]);
  const tk = t => (t === 3 ? 'NYR' : 'PHI'), L = [];
  try { S.moreReadings(d, L, { tk, when: Date.UTC(2026, 11, 17), sport: 'nhl', solo: false, game: d.game }); } catch (e) { L.push(`threw ${e.message}`); }
  const fp = L.find(x => /# FACEOFF PACE \(/.test(x)) || '';
  T('5d: FACEOFF PACE in the briefing: each side\'s faceoffs a game and win rate, its regular centres\' taken and won a game', () => [/\nNYR \(last 10\): 44\.0 faceoffs a game \(44–44\), won 55% · Alex Gale 20\.0 taken, 11\.0 won a game \(55%, 10 games\) · Alex Hart 18\.0 taken, 10\.0 won a game \(56%, 10 games\) · Alex Irwin 6\.0 taken/.test(fp) && /\nPHI \(last 10\): 39\.0 faceoffs a game \(33–45\), won 51% · Alex Lowe 17\.0 taken, 8\.0 won a game \(47%, 10 games\) · Alex Kent 16\.0 taken/.test(fp), fp.slice(0, 600)]);
  T('5e: …tonight\'s expected faceoffs (both sides\' games) and each centre\'s share, won at his rate pulled toward 50% against the other side\'s (log5)', () => {
    // Gale: (110 + 50) / (200 + 100) = .533 against PHI's .506 → 52%; his share 20 / 44 of 41.5 faceoffs → 18.9 taken, 9.8 won
    return [/\nTonight: about 42 faceoffs \(both sides' games\)[^\n]*\(NYR 55%, PHI 51%\): Alex Gale \(NYR\) ~18\.9 taken, ~9\.8 won \(52%\)/.test(fp), fp.split('\n').find(x => /^Tonight/.test(x))]; });
  T('5f: …and live, tonight\'s so far from Real\'s box', () => {
    const d2 = { ...PAST(), stats: { gameBoxScore: { teamBoxScores: TBOX }, playerBoxScores: [sk(3, 31, 'Gale', { fo: '7/12' }), sk(4, 41, 'Kent', { fo: '5/12' })] } }, g2 = { ...d2.game, status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 0 }, L2 = [];
    try { S.moreReadings({ ...d2, game: g2 }, L2, { tk, when: Date.UTC(2026, 11, 17), sport: 'nhl', solo: false, game: g2 }); } catch (e) { L2.push(`threw ${e.message}`); }
    const f2 = L2.find(x => /# FACEOFF PACE \(/.test(x)) || ''; return [/\nLive — tonight so far: NYR won 7 of 12 \(Alex Gale 7 of 12\) · PHI won 5 of 12 \(Alex Kent 5 of 12\)/.test(f2), f2.split('\n').slice(-1)[0]]; });
  T('5g: READING_SYSTEM says what it is for (the hockey bullet)', () => [/Also \(1\.67\.0\): FACEOFF PACE [^\n]*faceoffs-won props/.test(String(S.READING_SYSTEM)), null]);
  T('5h: the review\'s asks under faceoffs now point at it (fixCover), and the record\'s mark moves to 11 (or later: 1.68.0 (j) made it 12)', () => [S.fixCover('FACEOFF PACE', 'nhl') === 'FACEOFF PACE' && S.fixCover('FACE-OFF WIN RATE', 'nhl') === 'FACEOFF PACE' && S.fixCover('FACEOFF PACE', 'nba') === null && S.FIX_BUILT_V >= 11, [S.fixCover('FACEOFF PACE', 'nhl'), S.FIX_BUILT_V]]);
  T('5i: (guard) a side with under 3 games read: no line for it (and no "Tonight")', () => { const d3 = PAST(); for (const id of Object.keys(d3.deep)) if (+id >= 200 && +id < 208) delete d3.deep[id]; const L3 = []; S.moreReadings(d3, L3, { tk, when: Date.UTC(2026, 11, 17), sport: 'nhl', solo: false, game: d3.game }); const f3 = L3.find(x => /# FACEOFF PACE \(/.test(x)) || ''; return [!/\nPHI \(last/.test(f3) && !/\nTonight/.test(f3), f3.slice(0, 300)]; });
}

// ─────────────────────────────── 6. nothing of it leaves the tab ───────────────────────────────
{
  const blk = (SRC.match(/\/\* 1\.67\.0 \(f\) — the NHL[\s\S]*?\n  function hkFoLines[\s\S]*?\n    return out;\n  }\n/) || [''])[0];
  T('6a: (source) the module asks nothing of Real or Claude, writes nothing to storage and logs nothing', () => [!!blk && blk.length > 4000 && !/GM_setValue|GM_xmlhttpRequest|\bgs\(|gsOk\(|realGet|askClaude|claudeJson|edgeSend|noteOnce\(|\bnote\(/.test(blk), blk.length]);
  T('6b: a team key or a player name with markup in it is drawn as text (esc) on every row', () => {
    const S = mk(), rec = REC({ hk: HK }), bad = { ...TEAMS[0], key: '<i>NY' }, box = [gk(3, 901, '<i>Ames', '22/25', '45:25'), ...BOX.slice(1)];
    const g = onScreen(S, G(0, 3, 3, '3rd', 13, 39, { awayTeam: bad }), rec, { rows: ROWS([0, 2], [0, 1]), box });
    const h = [S.hkTotHtml(rec), S.hkLeadHtml(rec, g, rec.names), S.hkNetHtml(rec, g, box, rec.names)].join('');
    return [h.includes('&lt;i&gt;NY') && h.includes('&lt;i&gt;Ames') && !/<i>/.test(h), h.slice(0, 300)]; });
}

done();
