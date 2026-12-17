// 1.66.1 (b): what a ★ line needs, in plain words ("ORL must win the rest by 12 — they've done that in 2 of their last 20"), and
// "usually back" on a benched starter's prop card ("on the bench 3 min — usually back after about 5 min"). Made-up data shaped as Real
// sends it. Every check fails on the build before (ba64c4f).
//   node tests/v1661b_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));

// ── the game: CLE (away, 1) @ ORL (home, 2), NBA ──────────────────────────────────────────────────────────────────────────────────
const NOW = Date.now(), names = { a: ['CLE', 'Cleveland'], h: ['ORL', 'Orlando'] }, START = new Date(NOW - 2 * 3600e3).toISOString();
const row = (market, pick, team = 'game', counts = 'score') => ({ market, pick, team, counts, confidence: 74, reason: '' });
const pre = { at: NOW - 3 * 3600e3, sport: 'nba', kind: 'pre', frac: 1, fracRaw: 1, names, label: 'CLE @ ORL', pred: { projected_points: { away: 112, home: 110 }, team_picks: [row('Spread', 'ORL +6.5', 'ORL'), row('Total Points', 'Over 189.5'), row('Total Points', 'Under 173.5'), row('Total Corners', 'Over 9.5', 'game', 'corners')], player_props: [{ player: 'Jalen Suggs', team: 'ORL', market: 'Points', line: '14.5', pick: 'over', projection: 16, confidence: 66, range_low: 9, range_high: 23 }] } };
const G = o => ({ id: 77, sport: 'nba', status: 'inprogress', period: 3, periodName: '3', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 80, homeTeamScore: 62, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'CLE', name: 'Cavaliers' }, homeTeam: { key: 'ORL', name: 'Magic' }, dateTime: START, ...o });

// ── the sides' past games minute by minute, as GAME FLOW keeps them (flow2:{sport}:{id}, a 1/16 grid of regulation, period starts) ────
// Each side scores 7 a sixteenth; d is ORL's (or CLE's) margin over the last 7 sixteenths (its 21:00), added at the end.
const sumOf = (a, h, t, d, coarse = false, hm = 'h') => {
  const tl = Array.from({ length: 17 }, (_, k) => [7 * k, 7 * k]);
  const i = hm === 'h' ? 1 : 0; if (d >= 0) tl[16][i] += d; else tl[16][1 - i] += -d;
  const cum = [[0, 0], tl[4], tl[8], tl[12], tl[16]];
  return { a, h, t: new Date(t).toISOString(), lab: ['Q1', 'Q2', 'Q3', 'Q4'], cum, fin: tl[16], mo: [], first: null, maxA: 0, maxH: 0, ev: [], tl, ms: [], xNow: 1, run10: null, ...(coarse ? { coarse: true } : { fv: 1 }) };
};
const ORL_D = [15, 12, 11, 8, 5, 3, 0, 0, -2, -4, 6, 1, -8, 2, 9, -1, 4, 7, -6, 10]; // (newest first: 12+ in 2 of 20)
const flowStore = ({ orl = ORL_D, cle = 20, coarseOne = false } = {}) => {
  const st = {}, idx = [];
  const put = (id, v) => { st[`flow2:nba:${id}`] = JSON.stringify(v); idx.push([`flow2:nba:${id}`, 100]); };
  orl.forEach((d, j) => put(5000 + j, sumOf(j % 2 ? 2 : 31, j % 2 ? 32 : 2, NOW - (j + 1) * 864e5, d, coarseOne && j === 3, j % 2 ? 'a' : 'h')));
  if (orl.length >= 20) { put(5900, sumOf(2, 33, NOW - 30 * 864e5, 20)); put(5901, sumOf(34, 2, NOW - 31 * 864e5, 25, false, 'a')); } // (older than the last 20: never counted)
  put(5999, sumOf(2, 35, NOW + 864e5, 30)); // (a game after this one's start: never counted)
  for (let j = 0; j < cle; j++) put(6000 + j, sumOf(1, 40 + j, NOW - (j + 1) * 864e5 - 3600e3, 0));
  st.flowidx2 = JSON.stringify(idx); return st;
};

// ── 1. the need, from the tracker's own numbers ───────────────────────────────────────────────────────────────────────────────────
{
  const S = load(['liveOf', 'ndOf', 'ndTxt', 'cur'], { settings: { minConf: 60 } });
  const say = (t, g) => { Object.assign(S.cur, { key: 'nba:77', sport: 'nba', id: 77, preds: { pre }, data: pre, game: g, liveBox: [], liveTeamBox: [], livePeriods: null, liveInjuries: [], boxAt: Date.now() }); const st = S.liveOf(t, false, pre), N = S.ndOf(t, pre, st, g, 'nba'); return N ? txt(S.ndTxt(N, null)) : null; };
  const q3 = G();
  T('a spread: ORL +6.5 down 18 with 20:00 left — "ORL must win the rest by 12"', () => { const s = say(row('Spread', 'ORL +6.5', 'ORL'), q3); return [s === 'ORL must win the rest by 12', s]; });
  T('…the other side: CLE −11.5 up 18 — "CLE can lose the rest by up to 6"', () => { const s = say(row('Spread', 'CLE -11.5', 'CLE'), q3); return [s === 'CLE can lose the rest by up to 6', s]; });
  T('…ORL +6.5 down 6 — "ORL needs a tie or better in the rest"', () => { const s = say(row('Spread', 'ORL +6.5', 'ORL'), G({ awayTeamScore: 68 })); return [s === 'ORL needs a tie or better in the rest', s]; });
  T('…a whole line says its push: ORL +7 down 18 — "must win the rest by 12 (by exactly 11: a push)"', () => { const s = say(row('Spread', 'ORL +7', 'ORL'), q3); return [s === 'ORL must win the rest by 12 (by exactly 11: a push)', s]; });
  T('a winner: a level end goes to overtime — "ORL must win the rest by 19 (by 18 forces overtime)"', () => { const s = say(row('Moneyline', 'ORL', 'ORL'), q3); return [s === 'ORL must win the rest by 19 (by 18 forces overtime)', s]; });
  T('a total: Over 189.5 at 142 — "needs 48 more in 20:00 — 2.4 a minute"', () => { const s = say(row('Total Points', 'Over 189.5'), q3); return [s === 'needs 48 more in 20:00 — 2.4 a minute', s]; });
  T('…an Under: Under 173.5 at 142 — "can allow 31 more in 20:00"', () => { const s = say(row('Total Points', 'Under 173.5'), q3); return [/^can allow 31 more in 20:00 — 1\.6 a minute or less$/.test(s), s]; });
  T('…a side\'s total: ORL Over 95.5 at 62 — "ORL needs 34 more in 20:00 — 1.7 a minute"', () => { const s = say(row('Team Total', 'Over 95.5', 'ORL'), q3); return [s === 'ORL needs 34 more in 20:00 — 1.7 a minute', s]; });
  T('a part\'s line over that part\'s time left: 1st Quarter Over 55.5 at 16-14 with 6:00 left — "needs 26 more in 6:00 — 4.3 a minute"', () => { const s = say(row('1st Quarter Total Points', 'Over 55.5'), G({ period: 1, periodName: '1', timeRemainingMinutes: 6, awayTeamScore: 16, homeTeamScore: 14 })); return [s === 'needs 26 more in 6:00 — 4.3 a minute', s]; });
  T('…a 1st-half spread in the 2nd quarter — "ORL must win the rest of the 1st half by 8"', () => { const s = say(row('1st Half Spread', 'ORL +2.5', 'ORL'), G({ period: 2, periodName: '2', timeRemainingMinutes: 5, awayTeamScore: 60, homeTeamScore: 50 })); return [s === 'ORL must win the rest of the 1st half by 8', s]; });
  T('…a part not begun: the whole of it — "needs 111 in the 2nd half — 4.6 a minute"', () => { const s = say(row('2nd Half Total Points', 'Over 110.5'), G({ period: 1, periodName: '1', timeRemainingMinutes: 6, awayTeamScore: 16, homeTeamScore: 14 })); return [s === 'needs 111 in the 2nd half — 4.6 a minute', s]; });
  T('the time left ticks with the cards\' clock (a .lt span the ticker runs)', () => { Object.assign(S.cur, { game: q3 }); const t = row('Total Points', 'Over 189.5'), st = S.liveOf(t, false, pre), h = S.ndTxt(S.ndOf(t, pre, st, q3, 'nba'), null); return [/<span class="lt" data-s="1200"[^>]*data-t="1" data-cw="1"><span class="lc">20:00<\/span><\/span>/.test(h), h]; });
  T('nothing for a team\'s count, in overtime, or once the line is settled', () => {
    const c = say(row('Total Corners', 'Over 9.5', 'game', 'corners'), q3), ot = say(row('Spread', 'ORL +6.5', 'ORL'), G({ period: 5, periodName: 'OT', timeRemainingMinutes: 3, awayTeamScore: 100, homeTeamScore: 100 })), won = say(row('Total Points', 'Over 139.5'), q3);
    return [c === null && ot === null && won === null, JSON.stringify([c, ot, won])];
  });
  T('nothing for a soccer winner\'s level end: a 3-way line has no push', () => {
    const sg = { id: 9, sport: 'soccer', status: 'inprogress', period: 2, periodName: '2', timeRemainingMinutes: 70, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0, awayTeamId: 1, homeTeamId: 2, dateTime: START };
    const r = { ...pre, sport: 'soccer', pred: { ...pre.pred, projected_points: { away: 1.2, home: 1.4 } } }; Object.assign(S.cur, { key: 'soccer:9', sport: 'soccer', preds: { pre: r }, data: r, game: sg });
    const t = row('Match Result', 'ORL', 'ORL'), st = S.liveOf(t, false, r), N = S.ndOf(t, r, st, sg, 'soccer'), s = N ? txt(S.ndTxt(N, null)) : null;
    return [s === 'ORL must win the rest by 2', s];
  });
}

// ── 2. "they've done that in N of their last M" — from the sides' past games the panel keeps, never a new read ─────────────────────
{
  const S = load(['liveOf', 'ndOf', 'ndTxt', 'ndHist', 'ndScanGen', 'genWhole', 'cur'], { settings: { minConf: 60 }, ...flowStore() });
  const before = Date.parse(START);
  const scan = X => { try { return X.genWhole(X.ndScanGen('nba', [1, 2], before)); } catch { return null; } }; // (the build before has none: its checks fail, the file runs on)
  const rows = scan(S);
  T('the sides\' past games are read from storage: each side\'s newest 20 before this game (an older one and a later one left out)', () => [rows && rows['2'] && rows['2'].length === 20 && rows['1'].length === 20 && !rows['2'].some(r => ['5900', '5901', '5999'].includes(r.id)), rows && JSON.stringify([rows['2']?.length, rows['1']?.length, rows['2']?.map(r => r.id).slice(0, 3)])]);
  const say = (t, R, g = G()) => { Object.assign(S.cur, { key: 'nba:77', sport: 'nba', id: 77, preds: { pre }, data: pre, game: g, liveBox: [], liveTeamBox: [], livePeriods: null, liveInjuries: [], boxAt: Date.now() }); const st = S.liveOf(t, false, pre), N = S.ndOf(t, pre, st, g, 'nba'); return N ? txt(S.ndTxt(N, S.ndHist(N, R))) : null; };
  T('"ORL must win the rest by 12 — they\'ve done that in 2 of their last 20 (over the last 21:00 of a game)"', () => { const s = say(row('Spread', 'ORL +6.5', 'ORL'), { rows }); return [s === "ORL must win the rest by 12 — they've done that in 2 of their last 20 (over the last 21:00 of a game)", s]; });
  T('a game total over both sides\' games: "…; 16 of the two sides\' last 40 games had that"', () => { const s = say(row('Total Points', 'Over 241.5'), { rows }); return [/^needs 100 more in 20:00 — 5\.0 a minute; 16 of the two sides' last 40 games had that \(over the last 21:00 of a game\)$/.test(s), s]; });
  T('a side\'s Under: "…; they\'ve stayed within that in 8 of their last 20"', () => { const s = say(row('Team Total', 'Under 112.5', 'ORL'), { rows }); return [/^ORL can add up to 50 more in 20:00 — 2\.5 a minute or less; they've stayed within that in 8 of their last 20 \(over the last 21:00 of a game\)$/.test(s), s]; });
  T('a part\'s line: the same stretch of a part ("over the last 6:00 of a 1st quarter")', () => { const s = say(row('1st Quarter Spread', 'ORL +0.5', 'ORL'), { rows }, G({ period: 1, periodName: '1', timeRemainingMinutes: 6, awayTeamScore: 16, homeTeamScore: 14 })); return [/^ORL must win the rest of the 1st quarter by 2 — they've done that in 0 of their last 20 \(over the last 6:00 of a 1st quarter\)$/.test(s), s]; });
  const S2 = load(['ndScanGen', 'genWhole'], { ...flowStore({ coarseOne: true }) }), rowsC = scan(S2);
  T('a summary built from period scores among them: whole periods, said ("over the last 2 quarters")', () => { const s = say(row('Spread', 'ORL +6.5', 'ORL'), { rows: rowsC }); return [s === "ORL must win the rest by 12 — they've done that in 2 of their last 20 (over the last 2 quarters)", s]; });
  const S3 = load(['ndScanGen', 'genWhole'], { ...flowStore({ orl: ORL_D.slice(0, 5), cle: 0 }) }), rows5 = scan(S3);
  T('fewer than 6 games held: the need alone, no history made up', () => { const s = say(row('Spread', 'ORL +6.5', 'ORL'), { rows: rows5 }); return [s === 'ORL must win the rest by 12', s]; });
  T('none held at all: the need alone', () => { const s = say(row('Spread', 'ORL +6.5', 'ORL'), null); return [s === 'ORL must win the rest by 12', s]; });
}

// ── 3. under the ★ lines: "Your bets on this game" and the tiles' "★ you took …", inside .nolog, next to the stop point ──────────────
{
  const at = NOW - 600000, mark = { r: pre.at, ref: 'T1', p: 0, a: 0, x: 'Spread: ORL +6.5', c: 74, at, lv: 0, b: ['spread|nba|orl', 'h', -6.5] };
  const timers = [];
  const store = { settings: { minConf: 60 }, 'mine:nba:77': { l: [mark, { r: pre.at, ref: 'P1', p: 1, a: 0, x: 'Jalen Suggs Points Over 14.5', c: 66, at, lv: 0 }], rs: {} }, ...flowStore() };
  const S = load(['mbHtml', 'ladMine', 'ndRows', 'cur', 'store'], store, { setTimeout: f => { timers.push(f); return timers.length; } });
  Object.assign(S.cur, { key: 'nba:77', sport: 'nba', id: 77, preds: { pre }, data: pre, game: G(), liveBox: [], liveTeamBox: [], livePeriods: null, liveInjuries: [], boxAt: Date.now() });
  timers.length = 0; // (the script's own start-up timers — the daily walk, the scorecard… — are not this one's)
  const h0 = S.mbHtml(), keys0 = Object.keys(store).sort().join(','); // (what the strip's own pricing writes as before — pjhist, the scorecard…)
  T('the strip: the need under ORL +6.5, in its own .nolog element inside the ★ box', () => [/<div class="mbbox nolog">[\s\S]*<div class="mbsp mbnd nolog">ORL must win the rest by 12<\/div>/.test(h0), h0.slice(0, 900)]);
  T('…nothing for the ★ prop (Suggs Points)', () => [(h0.match(/mbnd/g) || []).length === 1, (h0.match(/mbnd/g) || []).length]);
  T('the sides\' past games are read off the draw (a timer\'s turn), never in it: the first draw has the need alone', () => [timers.length >= 1 && !/they've done that/.test(h0), timers.length]);
  for (let i = 0; i < 400 && timers.length; i++) { const f = timers.shift(); try { f(); } catch { /* the slice's own guard */ } }
  const h1 = S.mbHtml();
  T('…and once read, the next draw says the history: "— they\'ve done that in 2 of their last 20 (over the last 21:00 of a game)"', () => [/<div class="mbsp mbnd nolog">ORL must win the rest by 12 — they've done that in 2 of their last 20 \(over the last 21:00 of a game\)<\/div>/.test(h1), txt(h1).slice(0, 400)]);
  const l1 = S.ladMine('spread|nba|orl', e => `ORL ${e.b[2] > 0 ? '+' : ''}${e.b[2]}`);
  T('the tile\'s "★ you took …": the same words inside its .nolog line', () => [/<div class="lmine nolog">★ you took[\s\S]*<div class="mbsp mbnd nolog">ORL must win the rest by 12 — they've done that in 2 of their last 20/.test(l1), l1.slice(0, 600)]);
  T('reading the past games and saying the history store nothing (tab memory only); nothing was asked of Real', () => [/they've done that/.test(h1) && Object.keys(store).sort().join(',') === keys0, Object.keys(store).filter(k => !keys0.split(',').includes(k))]);
  Object.assign(S.cur, { game: G({ status: 'final', isClosed: true, awayTeamScore: 110, homeTeamScore: 96 }) });
  T('nothing once the game is over (the line settled), where in play it said the need', () => [/mbnd/.test(h0) && !/mbnd/.test(S.mbHtml()), '']);
  T('the two places draw it next to the stop point (ndHtml before spHtml)', () => [/\$\{ndHtml\(e, x, st\)\}\$\{spHtml\(e, M, now\)\}/.test(SRC) && /\$\{ndHtml\(e, x, st\)\}\$\{spHtml\(e, M, pctNow\)\}/.test(SRC), '']);
}

// ── 4. "usually back" on a benched starter's prop card ─────────────────────────────────────────────────────────────────────────────
{
  // ORL (2) @ home: starters 21–25, bench 26–29; CLE (1): starters 11–15, bench 16–17. Real's onCourtAt stamps; seconds played per box.
  const T0 = Date.parse('2026-12-17T01:00:00.000Z');
  const PL = { 21: ['Jalen', 'Suggs', 2, 1], 22: ['Paolo', 'Banchero', 2, 1], 23: ['Franz', 'Wagner', 2, 1], 24: ['Wendell', 'Carter', 2, 1], 25: ['Goga', 'Bitadze', 2, 1], 26: ['Cole', 'Anthony', 2, 0], 27: ['Tristan', 'Silva', 2, 0], 28: ['Jett', 'Howard', 2, 0], 29: ['Mac', 'McClung', 2, 0],
    11: ['Donovan', 'Mitchell', 1, 1], 12: ['Darius', 'Garland', 1, 1], 13: ['Evan', 'Mobley', 1, 1], 14: ['Jarrett', 'Allen', 1, 1], 15: ['Max', 'Strus', 1, 1], 16: ['Sam', 'Merrill', 1, 0], 17: ['Ty', 'Jerome', 1, 0] };
  const KEY = { 1: 'CLE', 2: 'ORL' };
  const mkBox = (E, at, on, off, secs, pf = {}) => {
    const s = { ...secs }; for (const id of [24, 25, 11, 12, 13, 14, 15]) s[id] = E; // (always on)
    const orl = [21, 22, 23, 24, 25, 26, 27, 28].reduce((t, id) => t + (s[id] || 0), 0); s[29] = Math.max(0, 5 * E - orl); // (the side's minutes add up to five at a time)
    return Object.keys(PL).map(Number).map(id => { const [fn, ln, tid, st] = PL[id], x = s[id] || 0, stamp = on.includes(id) || [24, 25, 11, 12, 13, 14, 15].includes(id) ? at : off[id] != null ? off[id] : null;
      return { id: id * 7, sport: 'nba', playerId: id, teamId: tid, team: { key: KEY[tid], name: KEY[tid] }, player: { id, displayName: `${fn[0]}. ${ln}`, firstName: fn, lastName: ln }, position: 'G', started: st, minutes: Math.floor(x / 60), seconds: x % 60, onCourtAt: stamp == null ? null : new Date(stamp).toISOString(), dateTime: '2026-12-17T00:30:00.000Z', gameStatus: 'inprogress', didNotPlay: false, statValues: sv({ min: Math.floor(x / 60), pts: 8, reb: 3, ast: 2, pf: pf[id] ?? 1 }) }; });
  };
  const s = (t) => T0 + t * 1000;
  const B = [ // [E (s played), stamp now, ORL on besides 24/25, off stamps, seconds]
    mkBox(360, s(0), [21, 22, 23], {}, { 21: 360, 22: 360, 23: 360 }),
    mkBox(480, s(100), [22, 23, 26], { 21: s(50) }, { 21: 420, 22: 480, 23: 480, 26: 60 }),
    mkBox(720, s(300), [22, 23, 26], { 21: s(50) }, { 21: 420, 22: 720, 23: 720, 26: 300 }),
    mkBox(840, s(400), [21, 22, 23], { 26: s(390) }, { 21: 480, 22: 840, 23: 840, 26: 360 }),
    mkBox(960, s(500), [22, 26, 27], { 21: s(450), 23: s(480) }, { 21: 540, 22: 960, 23: 936, 26: 420, 27: 24 }),
    mkBox(1080, s(600), [21, 22, 23], { 26: s(590), 27: s(590) }, { 21: 600, 22: 1080, 23: 960, 26: 420, 27: 80 }),
    mkBox(1200, s(700), [26, 27, 28], { 21: s(650), 22: s(690), 23: s(660) }, { 21: 660, 22: 1188, 23: 1032, 26: 450, 27: 90, 28: 10 }),
  ];
  const b8 = mkBox(1500, s(1000), [26, 27, 28], { 21: s(650), 22: s(690), 23: s(660) }, { 21: 660, 22: 1188, 23: 1032, 26: 750, 27: 390, 28: 310 });
  const gm = (per, m, o = {}) => ({ id: 88, sport: 'nba', status: 'inprogress', period: per, periodName: String(per), timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 48, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'CLE' }, homeTeam: { key: 'ORL' }, dateTime: START, ...o });
  const nm = { a: ['CLE', 'Cleveland'], h: ['ORL', 'Orlando'] };
  const rec = { at: NOW - 3 * 3600e3, sport: 'nba', kind: 'pre', frac: 1, fracRaw: 1, names: nm, label: 'CLE @ ORL', bk: { 22: [0.6, 36] }, pred: { projected_points: { away: 112, home: 110 }, team_picks: [], player_props: [] } };
  const prop = (pl, line = 14.5) => ({ player: pl, team: 'ORL', market: 'Points', line: String(line), pick: 'over', projection: line + 2, confidence: 66, range_low: line - 6, range_high: line + 8 });
  const S = load(['trackHtml', 'trackPick', 'floorOf', 'rbOf', 'rbTxt', 'cur'], { settings: { minConf: 60, learn: true } });
  const at = (box, g, r = rec) => { Object.assign(S.cur, { key: 'nba:88', sport: 'nba', id: 88, preds: { pre: r }, data: r, game: g, liveBox: box, liveTeamBox: [], livePeriods: null, liveInjuries: [], boxAt: Date.now(), boxMom: null }); };
  const card = (pl, box, g, r = rec) => { at(box, g, r); return txt(S.trackHtml(prop(pl), true, r)); };
  B.forEach((b, i) => { at(b, gm(1, 12 - Math.round((360 + i * 120) / 60))); S.floorOf(b); });
  const q2 = gm(2, 4);
  const c1 = card('Jalen Suggs', B[6], q2);
  T('Suggs on the bench 1 min, two rests tonight this tab saw (6 and 2 min): "on the bench 1 min — usually back after about 4 min (his rests tonight)"', () => [/ · on the bench 1 min — usually back after about 4 min \(his rests tonight\)/.test(c1), c1]);
  const c2 = card('Paolo Banchero', B[6], q2);
  T('Banchero just sat, no rest of his seen: his season\'s minutes the reading kept — "usually back after about 4 min, from his 36 minutes a game"', () => [/ · on the bench — usually back after about 4 min, from his 36 minutes a game/.test(c2), c2]);
  const c3 = card('Franz Wagner', B[6], q2);
  T('Wagner, one rest tonight and no season figure: "back after about 2 min last time"', () => [/ · on the bench — back after about 2 min last time/.test(c3), c3]);
  const c4 = card('Jalen Suggs', b8, gm(3, 11));
  T('…six minutes on, past his usual: "usually back after about 4 min (his rests tonight); past that now"', () => [/ · on the bench 6 min — usually back after about 4 min \(his rests tonight\); past that now/.test(c4), c4]);
  T('the tracker\'s own words (what an in-game reading is sent) carry none of it — display only', () => { at(B[6], q2); const st = S.trackPick(prop('Jalen Suggs'), true, rec, q2, B[6]); return [/usually back/.test(c1) && !!st && / · on the bench 1 min/.test(st.txt || '') && !/usually back|back after/.test(JSON.stringify(st)), st && st.txt]; });
  T('nothing at a break (the same box in play says it)', () => { const c = card('Jalen Suggs', B[6], gm(2, 0, { periodName: 'Half' })); return [/usually back/.test(c1) && !/usually back|back after/.test(c), c]; });
  T('nothing for a starter on the floor, or a bench player who sat', () => { const a = card('Goga Bitadze', B[6], q2), b = card('Cole Anthony', B[5], gm(2, 6)); return [/usually back/.test(c1) && !/usually back|back after/.test(a + b), [a, b]]; });
  T('nothing for a player fouled out', () => { const bx = B[6].map(r => (r.playerId === 21 ? { ...r, statValues: sv({ min: 11, pts: 8, pf: 6 }) } : r)); const c = card('Jalen Suggs', bx, q2); return [/usually back/.test(c1) && !/usually back|back after/.test(c), c]; });
  T('nothing in garbage time when he is likely done (the floor\'s "likely done")', () => { const c = card('Jalen Suggs', b8, gm(4, 5, { awayTeamScore: 70, homeTeamScore: 102 })); return [/usually back/.test(c4) && !/usually back|back after/.test(c) && /likely done/.test(c), c]; });
  T('nothing with no data: no rest seen and no season figure', () => { const r2 = { ...rec, at: rec.at + 1, bk: null }, c = card('Paolo Banchero', B[6], q2, r2); return [/usually back/.test(c2) && /on the bench/.test(c) && !/usually back|back after/.test(c), c]; });
  T('women\'s basketball says "her" ("from her 31 minutes a game")', () => { const w = typeof S.rbTxt === 'function' ? S.rbTxt({ m: 5, how: 'season', usual: 31, bm: null }, 'ncaaw') : ''; return [w === ' — usually back after about 5 min, from her 31 minutes a game', w]; });
}
done();
