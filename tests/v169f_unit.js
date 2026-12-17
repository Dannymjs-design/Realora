// 1.69.0 (f) — football (NFL and college): the readings the v1.68.0 report's misses asked for — EXPLOSIVE PLAYS, QUARTERBACK RUNS, PASS RUSH
// VS PROTECTION, BAD-DEFENSE FLOOR, FIRST-HALF SCORING, PASS VOLUME WHEN TRAILING, DEFENSIVE DEPLETION — and TARGET & CARRY SHARE taken deeper
// (by the score at the half, the quarterback and the last 3), READING_SYSTEM's lines for them (and the one-script caution), their FIX_BUILT
// rows; and the markets the tracker followed as the wrong number or not at all: penalty yards, punts, time of possession, third-down
// conversions, a longest touchdown (never the touchdowns count), a longest field goal, a side's field goals (its kickers' made ones), a
// field goal in a part, tackles for loss, QB hits, passing + rushing and rushing + receiving touchdowns, extra points and kicking points.
// Plain Node, the real script through tests/_script.js; RP_FILE=<another copy> runs it against that copy (the base, 54c95dd: every check
// fails there but seven — no odds read, no section crashed, TARGET & CARRY SHARE's text clean, and the four marked "(unchanged)"). The listed
// games carry odds fields in a Proxy that records any read.
const { load, check, done } = require('./_script');
const S = load(['askedReadings', 'moreReadings', 'READING_SYSTEM', 'FIX_BUILT', 'fixCover', 'readingKey', 'diag', 'trackPick', 'propValue', 'betOf', 'gradeTeamNums', 'cur', 'auditPred'],
  { settings: { totalsHigh: false, minConf: 60 } }, process.env.RP_FILE ? { file: process.env.RP_FILE } : {});
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name + ' ('); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = txt => !/NaN|Infinity|undefined|\[object/.test(txt);
const has = (txt, s) => txt.includes(s);
const ODDS = /spread|overunder|moneyline|odds|line$|price/i, oddsRead = new Set();
const watch = o => new Proxy(o, { get(t, k) { if (typeof k === 'string' && ODDS.test(k)) oddsRead.add(k); return t[k]; } });
const crashed = () => Object.values(S.diag.items || {}).filter(it => /crashed/i.test(it.kind)).map(it => it.detail);

const A = 11, H = 22, LG = [A, H, 3001, 3002, 3003, 3004, 3005, 3006, 3007, 3008, 3009, 3010];
const KEY = { [A]: 'LAC', [H]: 'LV' }, kOf = t => KEY[t] || 'O' + t, tk = t => kOf(t);
const T = { [A]: { id: A, key: 'LAC', name: 'Chargers' }, [H]: { id: H, key: 'LV', name: 'Raiders' } };
const NOW = new Date('2026-12-14T21:00:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
const metaRow = (id, home, away, hs, as, ago) => watch({ id, sport: 'nfl', season: 2026, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home, awayTeamId: away, homeTeamScore: hs, awayTeamScore: as,
  homeTeam: T[home] || { id: home, key: kOf(home) }, awayTeam: T[away] || { id: away, key: kOf(away) }, pointSpread: -3.5, overUnder: 44.5, awayMoneyline: 150, homeMoneyline: -170 });
const pl = (tid, id, first, last, pos, o) => ({ teamId: tid, playerId: id, player: { id, firstName: first, lastName: last, position: pos }, position: pos, statValues: sv(o) });
const per = q => q.map(([h, a], i) => ({ label: ['1st', '2nd', '3rd', '4th'][i], homeTeamScore: h, awayTeamScore: a }));

// ---------------------------------------------------------------- the league minute by minute (BAD-DEFENSE FLOOR, FIRST-HALF SCORING)
// 12 sides, four rounds of a circle schedule (each side 8 games, home to i + r and away to i − r); a side scores 21 + its offence − the
// other's defence; every game's points by quarter 20% / 30% / 20% / the rest. What the sections should say is counted here on its own.
const O = [-8, -2, 6, 5, 4, 3, 2, 1, 0, -1, -6, -7], D = [-3, -7, 5, 4, 3, 2, 1, 0, -1, -2, -6, 2];
const pts = (o, d) => Math.max(0, Math.round(21 + O[o] - D[d])), qs = s => { const q1 = Math.round(s * 0.2), q2 = Math.round(s * 0.3), q3 = Math.round(s * 0.2); return [q1, q2, q3, s - q1 - q2 - q3]; };
const sums = {}, perTeam = {}, LGAMES = [];
let gid = 7000;
for (let r = 1; r <= 4; r++) for (let i = 0; i < 12; i++) {
  const hI = i, aI = (i + r) % 12, id = ++gid, hs = pts(hI, aI), as = pts(aI, hI), qh = qs(hs), qa = qs(as), ago = 1 + ((r - 1) * 12 + i) * 0.5;
  const cum = [[0, 0]]; for (let k = 0; k < 4; k++) cum.push([cum[k][0] + qa[k], cum[k][1] + qh[k]]);
  const tl = []; for (let s = 0; s <= 16; s++) { const k = Math.floor(s / 4), f = (s % 4) / 4; tl.push(s === 16 ? cum[4] : [Math.round(cum[k][0] + f * qa[k]), Math.round(cum[k][1] + f * qh[k])]); }
  sums[id] = { a: LG[aI], h: LG[hI], t: days(ago), lab: ['1st', '2nd', '3rd', '4th'], cum, fin: cum[4], tl, fv: 1 };
  for (const t of [LG[hI], LG[aI]]) (perTeam[t] ||= []).push(String(id));
  LGAMES.push({ id, h: LG[hI], a: LG[aI], hs, as, qh, qa, ago });
}
// the league's rates and bottom fifths, counted here
const rate = new Map(); for (const g of LGAMES) for (const [t, f, a] of [[g.h, g.hs, g.as], [g.a, g.as, g.hs]]) { const e = rate.get(t) || { f: [], a: [] }; e.f.push(f); e.a.push(a); rate.set(t, e); }
const av = a => a.reduce((x, y) => x + y, 0) / a.length, f1 = v => v.toFixed(1);
const R = new Map([...rate].map(([t, e]) => [t, { pf: av(e.f), pa: av(e.a) }]));
const wO = new Set([...R].sort((x, y) => x[1].pf - y[1].pf).slice(0, 3).map(x => x[0])), wD = new Set([...R].sort((x, y) => y[1].pa - x[1].pa).slice(0, 3).map(x => x[0]));
const both = []; for (const g of LGAMES) for (const [o, d, f] of [[g.a, g.h, g.as], [g.h, g.a, g.hs]]) if (wO.has(o) && wD.has(d)) both.push(f);
const rkO = t => 1 + [...R.values()].filter(v => v.pf > R.get(t).pf).length, rkD = t => 1 + [...R.values()].filter(v => v.pa < R.get(t).pa).length;

// ---------------------------------------------------------------- each side's games read in full (d.deep), days 20–27
// LAC at home in all 8 (ids 501–508, 501 newest): the even ones behind at the half 3-14 and lost 17-28, the odd ones ahead 14-3 and won 24-10.
// Herbert started 501–506 (behind: 28/45, 320 yds, 1 INT, 3 sacks taken, 6 carries for 35; ahead: 18/28, 210, 0, 1, 2 for 8 — a rushing TD in
// 501), Heinicke 507 (25/40, 280, behind) and 508 (15/22, 160) and came on in relief in 502 (5/8, 40). Targets: Allen 11 behind / 7 ahead
// (longest catch 35 / 18), McConkey 6 (22), Dissly 4 (12), Dobbins 2; carries: Dobbins 10 behind / 20 ahead, Vidal 5. Defence: sacks 1 / 3
// made and 3 / 1 allowed, QB hits 2 / 6 made and 7 / 3 allowed; 400 / 300 yards allowed. Its linemen DE1, DT1, NT1, DE2 and corners CB1,
// CB2: DT1, NT1 and DE2 missing in 501 and 503, DE2 in 505; CB1 missing in 501, 503, 505.
const deep = {}, metas = [];
const posLine = (tid, oppT, i) => {
  const even = i % 2 === 0, rows = [];
  const qbA = i <= 5 ? ['Justin', 'Herbert', 1001] : ['Taylor', 'Heinicke', 1002];
  const qbS = i <= 5 ? (even ? { 'c/att': '28/45', pyds: 320, ptd: 2, int: 1, sack: 3, car: 6, ruyds: 35, rutd: i === 0 ? 1 : 0 } : { 'c/att': '18/28', pyds: 210, ptd: 1, int: 0, sack: 1, car: 2, ruyds: 8, rutd: 0 })
    : even ? { 'c/att': '25/40', pyds: 280, ptd: 1, int: 1, sack: 3, car: 1, ruyds: 2, rutd: 0 } : { 'c/att': '15/22', pyds: 160, ptd: 1, int: 0, sack: 1, car: 1, ruyds: 3, rutd: 0 };
  rows.push(pl(tid, qbA[2], qbA[0], qbA[1], 'QB', qbS));
  if (i === 1) rows.push(pl(tid, 1002, 'Taylor', 'Heinicke', 'QB', { 'c/att': '5/8', pyds: 40, ptd: 0, int: 0, sack: 0, car: 0, ruyds: 0, rutd: 0 }));
  rows.push(pl(tid, 1101, 'Keenan', 'Allen', 'WR', { rec: even ? 7 : 5, reyds: 70, reavg: 10, retd: 0, lng: even ? 35 : 18, tgt: even ? 11 : 7 }));
  rows.push(pl(tid, 1102, 'Ladd', 'McConkey', 'WR', { rec: 4, reyds: 50, reavg: 12.5, retd: 0, lng: 22, tgt: 6 }));
  rows.push(pl(tid, 1103, 'Will', 'Dissly', 'TE', { rec: 3, reyds: 25, reavg: 8.3, retd: 0, lng: 12, tgt: 4 }));
  rows.push(pl(tid, 1201, 'JK', 'Dobbins', 'RB', { car: even ? 10 : 20, ruyds: even ? 50 : 90, rutd: 0, rec: 2, reyds: 10, retd: 0, tgt: 2 }));
  rows.push(pl(tid, 1202, 'Kimani', 'Vidal', 'RB', { car: 5, ruyds: 20, rutd: 0 }));
  const dl = [[1301, 'DE1', 'DE'], [1302, 'DT1', 'DT'], [1303, 'NT1', 'NT'], [1304, 'DE2', 'DE']], gone = i === 0 || i === 2 ? [1302, 1303, 1304] : i === 4 ? [1304] : [];
  for (const [id, nm, ps] of dl) if (!gone.includes(id)) rows.push(pl(tid, id, 'D', nm, ps, { tkl: 3, sack: 0, pd: 0 }));
  if (!(i === 0 || i === 2 || i === 4)) rows.push(pl(tid, 1401, 'C', 'CB1', 'CB', { tkl: 4, pd: 2 }));
  rows.push(pl(tid, 1402, 'C', 'CB2', 'CB', { tkl: 3, pd: 1 }));
  rows.push(pl(oppT, 90000 + i, 'Opp', 'QB' + i, 'QB', { 'c/att': '20/30', pyds: 220, car: 5, ruyds: 30, rutd: 0 }));
  return rows;
};
for (let i = 0; i < 8; i++) {
  const id = 501 + i, even = i % 2 === 0, opp = 900 + i, hs = even ? 17 : 24, as = even ? 28 : 10;
  metas.push(metaRow(id, A, opp, hs, as, 20 + i));
  deep[id] = { gameBoxScore: { periods: per(even ? [[0, 7], [3, 7], [7, 7], [7, 7]] : [[7, 0], [7, 3], [3, 7], [7, 0]]),
    teamBoxScores: [{ teamId: A, statValues: sv({ sack: even ? 1 : 3, qbh: even ? 2 : 6, yds: 330 }) }, { teamId: opp, statValues: sv({ sack: even ? 3 : 1, qbh: even ? 7 : 3, yds: even ? 400 : 300 }) }] },
    playerBoxScores: posLine(A, opp, i), metadata: {} };
}
// LV away in all 8 (ids 601–608): O'Connell started all (22/34, 230 yds, 2 carries for 6), won 20-17 (even, ahead 10-3 at the half) and lost
// 13-24 (odd, behind 3-10); its sacks 4 / 2 made and 2 allowed, QB hits 8 / 5 made and 4 allowed; the starters it faced ran 4 times for 20
for (let i = 0; i < 8; i++) {
  const id = 601 + i, even = i % 2 === 0, opp = 950 + i, us = even ? 20 : 13, them = even ? 17 : 24;
  metas.push(metaRow(id, opp, H, them, us, 20 + i));
  deep[id] = { gameBoxScore: { periods: per(even ? [[3, 7], [0, 3], [7, 7], [7, 3]] : [[7, 0], [3, 3], [7, 3], [7, 7]]),
    teamBoxScores: [{ teamId: H, statValues: sv({ sack: even ? 4 : 2, qbh: even ? 8 : 5, yds: 310 }) }, { teamId: opp, statValues: sv({ sack: 2, qbh: 4, yds: 320 }) }] },
    playerBoxScores: [pl(H, 2001, 'Aidan', 'OConnell', 'QB', { 'c/att': '22/34', pyds: 230, ptd: 1, int: 1, sack: 2, car: 2, ruyds: 6, rutd: 0 }), pl(H, 2101, 'Davante', 'Adams', 'WR', { rec: 6, reyds: 80, lng: 25, tgt: 9 }),
      pl(H, 2201, 'Zamir', 'White', 'RB', { car: 15, ruyds: 60, rutd: 0, rec: 1, reyds: 5, tgt: 1 }), pl(opp, 95000 + i, 'Opp', 'Q' + i, 'QB', { 'c/att': '18/30', pyds: 200, car: 4, ruyds: 20 })], metadata: {} };
}
// the league games' own rows for both sides (dates, sides, scores) — BAD-DEFENSE FLOOR's last 10
for (const g of LGAMES) if (g.h === A || g.a === A || g.h === H || g.a === H) metas.push(metaRow(g.id, g.h, g.a, g.hs, g.as, g.ago));
// play by play (501–506, 601–606): LAC [runs of 10+, pass plays of 20+, runs, pass plays] behind 3, 4, 20, 45 / ahead 2, 1, 25, 30, its
// defence allows 4, 3, 22, 35; LV 2, 2, 22, 36, allows 3, 3, 20, 40. Herbert's carries inside the 20 / 10 and a TD there in 501; Dobbins 2
// carries inside the 10 a game.
const pbp = {};
for (let i = 0; i < 6; i++) {
  const even = i % 2 === 0, ply = { 1201: [2, 2, 10, 10, 50, 0, 3, 0, 0, 2, 0, 0] }; if (i === 0) ply[1001] = [0, 0, 0, 6, 35, 0, 1, 1, 0, 1, 1, 1];
  pbp[501 + i] = { a: 900 + i, h: A, ended: true, pv: 1, x: { h: { ex: even ? [3, 4, 20, 45] : [2, 1, 25, 30], ply }, a: { ex: [4, 3, 22, 35] } } };
  pbp[601 + i] = { a: H, h: 950 + i, ended: true, pv: 1, x: { a: { ex: [2, 2, 22, 36], ply: { 2201: [1, 1, 5, 15, 60, 0, 2, 0, 0, 1, 0, 0] } }, h: { ex: [3, 3, 20, 40] } } };
}
const players = [pl(A, 1001, 'Justin', 'Herbert', 'QB', {}).player, pl(A, 1002, 'Taylor', 'Heinicke', 'QB', {}).player, { id: 1302, firstName: 'D', lastName: 'DT1', position: 'DT' }, { id: 1501, firstName: 'Rashawn', lastName: 'Slater', position: 'OT' }]
  .map(p => ({ ...p, teamId: A, injuryStatus: p.id === 1001 || p.id === 1302 || p.id === 1501 ? 'Out' : 'Active' }));
const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
const game = { id: 1, sport: 'nfl', season: 2026, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: 0, awayTeamScore: 0, homeTeamScore: 0 };
const d = { game, live: false, stats: null, teamIds: [A, H], deep, key: [], feeds: [], players: { players }, extra: { pastTalk: {}, pbp },
  teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: { sched: {}, perTeam, sums }, posts: { posts: [] }, postComments: [] };

(async () => {
  oddsRead.clear();
  const L = []; S.askedReadings(d, L, { tk, sport: 'nfl', solo: false, game, pools: {} });
  const txt = L.join('\n');
  check('the asked readings read no odds field of the listed games (askedReadings)', oddsRead.size === 0, [...oddsRead]);

  // ============================================================ EXPLOSIVE PLAYS
  { const s = sec(txt, 'EXPLOSIVE PLAYS');
    // LAC over 6: pass plays of 20+ 15 of 225 (7%, 2.5 a game of 37.5), runs of 10+ 15 of 135 (11%) · allows 18 of 210 (9%, 3.0), 24 of 132 (18%)
    check('EXPLOSIVE PLAYS: LAC pass plays of 20+ on 7% of its dropbacks (2.5 a game of 37.5), runs of 10+ on 11% · its defence allows 9% (3.0 a game), 18% of runs',
      has(s, 'LAC (last 6 play by play): pass plays of 20+ on 7% of its dropbacks (2.5 a game of 37.5), runs of 10+ on 11% of its runs (2.5 a game) · its DEFENCE allows 20+ on 9% of dropbacks (3.0 a game), 10+ on 18% of runs'), s.slice(0, 500));
    check('…the starter\'s passing yards by big pass plays that game: 3+ (3) 320 yds · 0–2 (3) 210', has(s, "its starter's passing yards by its big pass plays that game: 3+ of 20+ (3) 320 yds · 0–2 (3) 210 yds"), s.slice(0, 700));
    check('…longest catch a game: Keenan Allen 20+ in 4 of 8, 30+ in 4 · Ladd McConkey 20+ in 8 of 8, 30+ in 0 (median 22) — by targets',
      has(s, 'longest catch a game (last 8 read in full, the games he caught one): Keenan Allen 20+ in 4 of 8, 30+ in 4') && has(s, 'Ladd McConkey 20+ in 8 of 8, 30+ in 0 (median 22) · Will Dissly 20+ in 0 of 8'), s.slice(0, 900));
    // LV: 12 of 216 (6%, 2.0 of 36.0), 12 of 132 (9%) · allows 18 of 240 (8%), 18 of 120 (15%) · league 63 of 891 (7%), runs 69 of 519 (13%)
    check('…LV 6% (2.0 a game of 36.0), allows 8%; the league 7% of dropbacks, 13% of runs', has(s, 'LV (last 6 play by play): pass plays of 20+ on 6% of its dropbacks (2.0 a game of 36.0)') && has(s, 'its DEFENCE allows 20+ on 8% of dropbacks (3.0 a game), 10+ on 15% of runs') && has(s, 'The league (NFL games on file play by play): pass plays of 20+ on 7% of dropbacks, runs of 10+ on 13% of runs'), s);
    // MATCHUP: LAC (15 + 7.07) / 325 × (18 + 7.07) / 340 ÷ 0.0707 × (37.5 + 40) / 2 ≈ 2.7 · LV (12 + 7.07) / 316 × (18 + 7.07) / 310 ÷ 0.0707 × (36 + 35) / 2 ≈ 2.5
    const Lp = 63 / 891, m1 = (((15 + 100 * Lp) / 325) * ((18 + 100 * Lp) / 340) / Lp) * ((37.5 + 40) / 2), m2 = (((12 + 100 * Lp) / 316) * ((18 + 100 * Lp) / 310) / Lp) * ((36 + 35) / 2);
    check(`…MATCHUP: LAC ≈ ${f1(m1)} on ≈38.8 dropbacks · LV ≈ ${f1(m2)} on ≈35.5`, has(s, `MATCHUP — tonight's pass plays of 20+: LAC ≈ ${f1(m1)} on ≈38.8 dropbacks · LV ≈ ${f1(m2)} on ≈35.5 dropbacks`), s.split('\n').filter(x => /MATCHUP/.test(x)).join(''));
    check('…clean', s && clean(s), s.slice(0, 200)); }

  // ============================================================ QUARTERBACK RUNS
  { const s = sec(txt, 'QUARTERBACK RUNS');
    // Herbert (6 starts): 24 carries, 129 yards → 4.0 and 21.5 a game, median 21.5 → 22, 20+ in 3, 40+ 0, 1 TD; 24 of the side's 144 carries
    // in those games (Dobbins 90, Vidal 30, his own 24)
    check('QUARTERBACK RUNS: Justin Herbert [Out tonight] started 6 of 8: 4.0 carries and 21.5 rushing yards a game (median 22), 20+ in 3 of 6, 40+ in 0, 1 TD, 17% of the carries',
      has(s, "LAC — Justin Herbert [Out tonight] (started 6 of the last 8 read in full): 4.0 carries and 21.5 rushing yards a game (median 22), 20+ yards in 3 of 6, 40+ in 0, 1 rushing TD in all · 17% of his side's carries"), s.slice(0, 500));
    check('…by the game: behind at the half (3) 6.0 carries, 35.0 yds · ahead or level (3) 2.0, 8.0 · in wins (3) 2.0 · in losses (3) 6.0',
      has(s, 'by the game: behind at the half (3) 6.0 carries, 35.0 yds · ahead or level at the half (3) 2.0 carries, 8.0 yds · in wins (3) 2.0 carries, 8.0 yds · in losses (3) 6.0 carries, 35.0 yds'), s.slice(0, 800));
    check('…near the goal line: 1 carry inside the 20, 1 of the side\'s 13 inside the 10 (8%), 1 TD there', has(s, "near the goal line (last 6 play by play): 1 carries inside the 20, 1 of his side's 13 inside the 10 (8%), 1 TD there"), s.slice(0, 900));
    check('…LV\'s defence lets the starters it faced run 4.0 times for 20.0 yards; LAC\'s 5.0 for 30.0 under LV\'s O\'Connell', has(s, "LV's defence allows 4.0 carries and 20.0 rushing yards a game by the starters it faced (last 8 read in full)") && has(s, "LAC's defence allows 5.0 carries and 30.0 rushing yards a game by the starters it faced"), s);
    check('…clean', s && clean(s)); }

  // ============================================================ PASS RUSH VS PROTECTION
  { const s = sec(txt, 'PASS RUSH VS PROTECTION');
    check('PASS RUSH VS PROTECTION: LAC sacks 2.0 made and 2.0 allowed, QB hits 4.0 made and 5.0 allowed · 3+ made (4): 4-0, +14.0, 10.0 allowed · 0–1 (4): 0-4, −11.0, 28.0',
      has(s, 'LAC (last 8 read in full): sacks 2.0 made and 2.0 allowed a game, QB hits 4.0 made and 5.0 allowed · 3+ sacks made (4): 4-0, margin +14.0, 10.0 points allowed · 0–1 (4): 0-4, margin -11.0, 28.0 allowed'), s.slice(0, 600));
    // sacked 3+: 320 × 3 + 280 → 310, 1 INT, 17 points · 0–1: 210 × 3 + 160 → 197.5 → 198, 0 INT, 24
    check('…its starter sacked 3+ (4): 310 passing yds, 1.0 INT, 17.0 points · 0–1 (4): 198, 0.0, 24.0', has(s, 'its starter sacked 3+ (4): 310 passing yds, 1.0 INT, 17.0 points · 0–1 (4): 198 passing yds, 0.0 INT, 24.0 points'), s.slice(0, 900));
    check('…MATCHUP: LAC\'s quarterback ≈ 2.5 sacks, ≈ 5.8 hits, 1 lineman listed out · LV\'s ≈ 2.0 sacks, ≈ 4.0 hits',
      has(s, "MATCHUP — LAC's quarterback ≈ 2.5 sacks (LAC allows 2.0, LV makes 3.0), ≈ 5.8 hits, 1 of its linemen listed out tonight · LV's quarterback ≈ 2.0 sacks (LV allows 2.0, LAC makes 2.0), ≈ 4.0 hits"), s.split('\n').pop());
    check('…clean', s && clean(s)); }

  // ============================================================ BAD-DEFENSE FLOOR
  { const s = sec(txt, 'BAD-DEFENSE FLOOR');
    const med = a => { const b = a.slice().sort((x, y) => x - y), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; };
    check(`BAD-DEFENSE FLOOR: the league — a bottom-fifth offence against a bottom-fifth defence (${both.length}) scored ${f1(av(both))} (median ${Math.round(med(both))}), 17 or fewer in ${both.filter(v => v <= 17).length}`,
      both.length >= 4 && has(s, `a bottom-fifth offence against a bottom-fifth defence (${both.length}) scored ${f1(av(both))} points (median ${Math.round(med(both))}), 17 or fewer in ${both.filter(v => v <= 17).length} of ${both.length}, 24+ in ${both.filter(v => v >= 24).length}`), s.slice(0, 600));
    const a = R.get(A);
    check(`…LAC: offence ${rkO(A)} of 12 (${f1(a.pf)} a game), defence ${rkD(A)} of 12 (${f1(a.pa)} allowed) — a bottom-fifth offence`, has(s, `LAC: offence ${rkO(A)} of 12 (${f1(a.pf)} a game), defence ${rkD(A)} of 12 (${f1(a.pa)} allowed) — a bottom-fifth offence`) && wO.has(A), s);
    // its last 10 listed games: the league's and the ones read in full (against sides the league has no rate of)
    const last = [...LGAMES.filter(g => g.h === A || g.a === A).map(g => (g.h === A ? { o: g.a, us: g.hs, ago: g.ago } : { o: g.h, us: g.as, ago: g.ago })), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ o: 900 + i, us: i % 2 ? 24 : 17, ago: 20 + i }))]
      .sort((x, y) => x.ago - y.ago).slice(0, 10), wd = last.filter(x => wD.has(x.o));
    check(`…its last ${last.length} against bottom-fifth defences (${wd.length}): scored ${f1(av(wd.map(x => x.us)))}`, wd.length > 0 && has(s, `against bottom-fifth defences in its last ${last.length} (${wd.length}): scored ${f1(av(wd.map(x => x.us)))} (${wd.map(x => x.us).join(', ')})`), s);
    check('…TONIGHT LAC meets a bottom-fifth defence (LV) as a bottom-fifth offence itself', wD.has(H) && has(s, `TONIGHT it meets a bottom-fifth defence (LV allows ${f1(R.get(H).pa)}) as a bottom-fifth offence itself`), s);
    check('…clean', s && clean(s)); }

  // ============================================================ FIRST-HALF SCORING
  { const s = sec(txt, 'FIRST-HALF SCORING');
    const rows = t => LGAMES.filter(g => g.h === t || g.a === t).sort((x, y) => x.ago - y.ago).slice(0, 10).map(g => { const me = g.h === t, q = me ? g.qh : g.qa, o = me ? g.qa : g.qh; return { f: q[0] + q[1], a: o[0] + o[1], q1f: q[0], q1a: o[0] }; });
    const ra = rows(A), rh = rows(H), F = r => av(r.map(x => x.f)), Aa = r => av(r.map(x => x.a)), tot = ra.map(x => x.f + x.a);
    check(`FIRST-HALF SCORING: LAC (last ${ra.length}): 1st half ${f1(F(ra))}-${f1(Aa(ra))}, the 1st-half total ${f1(av(tot))} — 13 or fewer in ${tot.filter(v => v <= 13).length}`,
      has(s, `LAC (last ${ra.length} minute by minute): 1st half ${f1(F(ra))}-${f1(Aa(ra))}`) && has(s, `the game's 1st-half total ${f1(av(tot))} — 13 or fewer in ${tot.filter(v => v <= 13).length} of ${ra.length}, 24+ in ${tot.filter(v => v >= 24).length} · 1st quarter ${f1(av(ra.map(x => x.q1f)))}-${f1(av(ra.map(x => x.q1a)))}`), s.slice(0, 500));
    const ta = (F(ra) + Aa(rh)) / 2, th = (F(rh) + Aa(ra)) / 2;
    check(`…TONIGHT from both sides: LAC ≈ ${f1(ta)}, LV ≈ ${f1(th)} — the 1st half ≈ ${f1(ta + th)}`, has(s, `TONIGHT from both sides: LAC ≈ ${f1(ta)} (its 1st halves and what LV allows), LV ≈ ${f1(th)} — the 1st half ≈ ${f1(ta + th)}`), s);
    const pfs = [...R.values()].map(v => v.pf).sort((x, y) => x - y), mid = pfs[6], lo = t => R.get(t).pf < mid, low = LGAMES.filter(g => lo(g.h) && lo(g.a)), h1 = g => g.qh[0] + g.qh[1] + g.qa[0] + g.qa[1];
    check(`…the league: all games (48) 1st half ${f1(av(LGAMES.map(h1)))} · both offences in the bottom half (${low.length}) ${f1(av(low.map(h1)))}`, low.length >= 4 && has(s, `all games (48) 1st half ${f1(av(LGAMES.map(h1)))}`) && has(s, `both offences in the league's bottom half (${low.length}) 1st half ${f1(av(low.map(h1)))}`), s.split('\n').pop());
    check('…clean', s && clean(s)); }

  // ============================================================ PASS VOLUME WHEN TRAILING
  { const s = sec(txt, 'PASS VOLUME WHEN TRAILING');
    check('PASS VOLUME WHEN TRAILING: Herbert 36.5 attempts, 265 yds a game — behind at the half (3) 45.0, 320 · behind by 10+ (3) · ahead or level (3) 28.0, 210 · the other side scored 28+ (3) 45.0, 320',
      has(s, 'LAC — Justin Herbert [Out tonight] (started 6 of the last 8 read in full): 36.5 attempts, 265 yds a game — behind at the half (3) 45.0 attempts, 320 yds · behind by 10+ at the half (3) 45.0 attempts, 320 yds · ahead or level at the half (3) 28.0 attempts, 210 yds · the other side scored 28+ (3) 45.0 attempts, 320 yds'), s.slice(0, 600));
    check('…Taylor Heinicke started 2: 31.0 attempts, 220 yds · behind at the half (1) 40.0, 280 · came on in relief (1): 8 attempts, 40 yds (final 24-10)',
      has(s, 'Taylor Heinicke started 2: 31.0 attempts, 220 yds · behind at the half (1) 40.0 attempts, 280 yds') && has(s, 'came on in relief (1): Taylor Heinicke 8 attempts, 40 yds (final 24-10)'), s);
    check('…TONIGHT Herbert is listed Out — the quarterbacks listed: Taylor Heinicke (started 2 of these)', has(s, 'TONIGHT Justin Herbert is listed Out — the quarterbacks listed: Taylor Heinicke (started 2 of these)'), s);
    check('…clean', s && clean(s)); }

  // ============================================================ DEFENSIVE DEPLETION
  { const s = sec(txt, 'DEFENSIVE DEPLETION');
    check('DEFENSIVE DEPLETION: LAC\'s 4 regular linemen — all there (5) 13.6 points, 320 yards · 1–2 missing (1) 28.0, 400 · 3+ missing (2) 28.0, 400',
      has(s, "LAC (last 8 read in full; missing = no line in that game's box): its 4 regular linemen (D DE1 DE, D DE2 DE, D DT1 DT, D NT1 NT): all there (5) 13.6 points, 320 yards allowed · 1–2 missing (1) 28.0 points, 400 yards allowed · 3+ missing (2) 28.0 points, 400 yards allowed")
      || has(s, 'its 4 regular linemen (') && has(s, ': all there (5) 13.6 points, 320 yards allowed · 1–2 missing (1) 28.0 points, 400 yards allowed · 3+ missing (2) 28.0 points, 400 yards allowed'), s.slice(0, 600));
    check('…its top two corners (C CB2, C CB1): both there (5) 13.6, 320 · one or both missing (3) 28.0, 400', has(s, 'its top two corners (C CB2, C CB1): both there (5) 13.6 points, 320 yards allowed · one or both missing (3) 28.0 points, 400 yards allowed'), s);
    check('…TONIGHT listed out: 1 of its regular linemen (D DT1), 0 of its top two corners; LV (no defenders\' lines) has none', has(s, 'TONIGHT listed out: 1 of its regular linemen (D DT1), 0 of its top two corners') && !/\nLV /.test(s), s);
    check('…clean', s && clean(s)); }
  check('no section crashed (askedReadings)', !crashed().length, crashed());

  // ============================================================ TARGET & CARRY SHARE, deeper (moreReadings)
  { const M = []; S.moreReadings(d, M, { tk, when: NOW, sport: 'nfl', solo: false, game }); const s = sec(M.join('\n'), 'TARGET & CARRY SHARE');
    // Allen's targets: behind 44 of 92 (48%, 4 games), ahead 28 of 76 (37%); with Herbert 54 of 126 (43%, 6), with Heinicke 18 of 42 (43%, 2);
    // the last 3 29 of 65 (45%) against 43 of 103 (42%) before · Dobbins' carries (the quarterbacks' left out): behind 40 of 60 (67%), ahead 80 of 100 (80%)
    check('TARGET & CARRY SHARE deeper: Keenan Allen targets 43% (8) — at the half behind by 4+ 48% (4), ahead by 4+ 37% (4) · with Justin Herbert 43% (6), with Taylor Heinicke 43% (2) · last 3 45% (3) against 42% (5) before',
      has(s, 'share by script, quarterback and form (last 8 read in full; the number in brackets is games): Keenan Allen targets 43% (8) — at the half behind by 4+ 48% (4), ahead by 4+ 37% (4) · with Justin Herbert 43% (6), with Taylor Heinicke 43% (2) · last 3 45% (3) against 42% (5) before'), s.slice(0, 1600));
    check('…JK Dobbins carries 75% (8) — behind by 4+ 67% (4), ahead by 4+ 80% (4)', has(s, 'JK Dobbins carries 75% (8) — at the half behind by 4+ 67% (4), ahead by 4+ 80% (4)'), s.split('\n').filter(x => /Dobbins carries/.test(x)).join('') || s.slice(-600));
    check('…the section\'s header says so', has(s, "each one's share over the last 10 by the score at the half, by who started at quarterback and in the last 3 against before"), s.slice(0, 300));
    check('…clean', s && clean(s)); }

  // ============================================================ READING_SYSTEM, FIX_BUILT
  for (const nm of ['EXPLOSIVE PLAYS', 'QUARTERBACK RUNS', 'PASS RUSH VS PROTECTION', 'BAD-DEFENSE FLOOR', 'FIRST-HALF SCORING', 'PASS VOLUME WHEN TRAILING', 'DEFENSIVE DEPLETION', "TARGET & CARRY SHARE's share by script, quarterback and form"])
    check(`READING_SYSTEM's football bullet says what ${nm} is for`, new RegExp(`Football —[^\\n]*${nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\(`).test(S.READING_SYSTEM));
  check("READING_SYSTEM: a line that holds in one game script only is given that script's chance (the off-script record's 57.3 said / 26.5 hit)", /Football —[^\n]*holds in one game script only[^\n]*give it the script's chance/.test(S.READING_SYSTEM));
  check('READING_SYSTEM: football team_stats include field goals (made, by its kicker)', /football: touchdowns \(every one the team scores\), [^;]*\bpenalties, field goals \(made, by its kicker\);/.test(S.READING_SYSTEM));
  const ASK = { 'EXPLOSIVE-PLAY RATE': 'EXPLOSIVE PLAYS', 'QB DESIGNED RUNS & SCRAMBLES': 'QUARTERBACK RUNS', 'PASS RUSH VS PROTECTION': 'PASS RUSH VS PROTECTION', 'BAD-DEFENSE FLOOR': 'BAD-DEFENSE FLOOR',
    'PASS VOLUME WHEN TRAILING': 'PASS VOLUME WHEN TRAILING', 'DEFENSIVE DEPLETION SCORING': 'DEFENSIVE DEPLETION', 'FIRST-HALF SCORING': 'FIRST-HALF SCORING' };
  for (const [ask, to] of Object.entries(ASK)) check(`FIX_BUILT: the ask ${ask} is covered by ${to} (nfl and ncaaf; a record moved at 12)`, ['nfl', 'ncaaf'].every(sp => S.fixCover(S.readingKey(ask), sp, 12) === to), ['nfl', 'ncaaf'].map(sp => S.fixCover(S.readingKey(ask), sp, 12)));
  check('FIX_BUILT: none of them is covered in basketball (unchanged)', Object.keys(ASK).every(ask => S.fixCover(S.readingKey(ask), 'nba', 12) == null || S.fixCover(S.readingKey(ask), 'nba', 12) !== ASK[ask]));

  // ============================================================ the markets (SEA @ SF in the 3rd, 8:00 left, 17-10)
  const pb = (id, tid, first, last, pos, o) => ({ playerId: id, teamId: tid, player: { id, firstName: first, lastName: last, position: pos }, position: pos, statValues: sv(o) });
  const SA = 1, SH = 2, box = [
    pb(10, SA, 'Geno', 'Smith', 'QB', { 'c/att': '15/22', pyds: 180, ptd: 1, int: 0, sack: 2, car: 3, ruyds: 12, rutd: 0, lng: 34 }),
    { ...pb(11, SA, 'Kenneth', 'Walker', 'RB', {}), statValues: [['yds', 70], ['td', 1], ['car', 11], ['ruyds', 55], ['rutd', 1], ['lng', 14], ['rec', 2], ['reyds', 15], ['retd', 0], ['lng', 9], ['tgt', 3]].map(([label, value]) => ({ label, value })) },
    pb(12, SA, 'Jaxon', 'Smith-Njigba', 'WR', { rec: 5, reyds: 62, retd: 0, lng: 22, tgt: 7 }),
    pb(13, SA, 'Jason', 'Myers', 'K', { fg: '2/2', 'fg%': '100', lng: 44, 'xp%': '100', pts: 8 }),
    pb(14, SA, 'Boye', 'Mafe', 'LB', { tkl: 4, solo: 3, ast: 1, sack: 1, tfl: 1, qbh: 2 }),
    pb(20, SH, 'Brock', 'Purdy', 'QB', { 'c/att': '12/20', pyds: 150, ptd: 0, int: 1, sack: 1, car: 4, ruyds: 20, rutd: 1 }),
    pb(21, SH, 'Christian', 'McCaffrey', 'RB', { car: 14, ruyds: 60, rutd: 0, rec: 3, reyds: 20, retd: 0, tgt: 4 }),
    pb(23, SH, 'Jake', 'Moody', 'K', { fg: '1/2', 'fg%': '50', lng: 51, 'xp%': '100', pts: 4 }),
  ];
  const tbox = [{ teamId: SA, statValues: sv({ fd: 14, yds: 250, pyds: 165, ruyds: 85, to: 0, pty: 3, ptyyds: 25, sack: 1, int: 1, td: 0, sfty: 0, top: '17:00', qbh: 2, tfl: 3 }) }, { teamId: SH, statValues: sv({ fd: 11, yds: 230, pyds: 140, ruyds: 90, to: 1, pty: 5, ptyyds: 40, sack: 2, int: 0, td: 0, sfty: 0, qbh: 3, tfl: 2 }) }];
  S.cur.liveBox = box; S.cur.liveTeamBox = tbox;
  S.cur.livePeriods = [{ name: '1st', awayTeamScore: 7, homeTeamScore: 3 }, { name: '2nd', awayTeamScore: 10, homeTeamScore: 7 }, { name: '3rd', awayTeamScore: 0, homeTeamScore: 0 }];
  const g2 = { sport: 'nfl', status: 'inprogress', period: 3, timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 17, homeTeamScore: 10, awayTeamId: SA, homeTeamId: SH, awayTeam: { key: 'SEA' }, homeTeam: { key: 'SF' } };
  const rec = { sport: 'nfl', label: 'SEA @ SF', names: { a: ['SEA', 'Seattle Seahawks', 'Seahawks'], h: ['SF', 'San Francisco 49ers', '49ers'] }, frac: 1, fracRaw: 1, live: null,
    pred: { projected_points: { away: 24, home: 21 }, period_points: [{ part: 'Q1', away: 7, home: 3 }, { part: 'Q2', away: 7, home: 7 }, { part: 'Q3', away: 3, home: 7 }, { part: 'Q4', away: 7, home: 4 }], team_stats: [] } };
  const Tm = (market, pick, team, counts = 'other', conf = 70) => ({ market, pick, team, counts, confidence: conf });
  const tr = t => { try { return S.trackPick(t, false, rec, g2, box); } catch (e) { return { err: e.message }; } }, txtOf = r => (r ? `${r.done || Math.round(r.p * 100) + '%'} ${r.txt || r.err || ''}` : 'null');
  { const r = tr(Tm('SEA Total Penalty Yards', 'Over 50.5', 'SEA')); check('a side\'s penalty yards are its ptyyds (25 so far) — never its total yards (250)', r && /25 penalty yards so far/.test(r.txt) && !r.done, txtOf(r)); }
  for (const [m, p] of [['SEA Punts', 'Over 3.5'], ['SEA Time of Possession', 'Over 30.5'], ['SEA Third Down Conversions', 'Over 5.5'], ['Two-Point Conversion Made', 'Over 0.5']]) { const r = tr(Tm(m, p, 'SEA')); check(`"${m}" ${p} is not the score: not followed (it was SEA's points)`, r == null, txtOf(r)); }
  { const r = tr(Tm('Longest Touchdown', 'Over 40.5', 'game', 'touchdowns')); check('"Longest Touchdown" Over 40.5 (counts: touchdowns) is a length: not followed as the touchdowns count', r == null, txtOf(r)); }
  { const r = tr(Tm('Longest Field Goal', 'Over 45.5', 'game')); check('"Longest Field Goal" Over 45.5: SF\'s kicker\'s 51 — won', r && r.done === 'won' && /longest field goal 51, past 45.5/.test(r.txt), txtOf(r)); }
  { const r = tr(Tm('SEA Longest Field Goal', 'Over 45.5', 'SEA', 'other', 60)); check('"SEA Longest Field Goal" Over 45.5: Myers\' 44 so far — open, priced by the props\' longest rule', r && !r.done && r.p > 0 && r.p < 0.6 && /longest field goal so far 44, needs one past 45.5/.test(r.txt), txtOf(r)); }
  { const r = tr(Tm('SEA Total Field Goals', 'Over 1.5', 'SEA')); check('"SEA Total Field Goals" Over 1.5: its kicker\'s 2 made — won (it was never followed)', r && r.done === 'won' && /2 field goals so far, past 1.5/.test(r.txt), txtOf(r)); }
  { const r = tr(Tm('Total Field Goals Made', 'Over 3.5', 'game')); check('"Total Field Goals Made" Over 3.5: 3 so far, needs 1 more', r && !r.done && /3 field goals (?:made )?so far, needs 1 more/.test(r.txt) /* (the merge with 1.69.0 (c): the market's own "made" said) */, txtOf(r)); }
  { const r = tr(Tm('Field Goal Scored', 'Yes', 'game')); check('"Field Goal Scored" · Yes: the field goals count\'s Over 0.5 — won', r && r.done === 'won' && /field goals? so far/.test(r.txt), txtOf(r)); }
  { const r = tr(Tm('SF Field Goal Scored in 1st Quarter', 'Yes', 'SF')); check('"SF Field Goal Scored in 1st Quarter" · Yes: SF\'s 3 points in it — a field goal, won', r && r.done === 'won' && /3 points for SF — a field goal/.test(r.txt), txtOf(r)); }
  { const r = tr(Tm('SEA Field Goal Scored in 1st Quarter', 'Yes', 'SEA')); check('…"SEA Field Goal Scored in 1st Quarter": SEA\'s 7 points could hold one or not — left to the review (unchanged)', r == null, txtOf(r)); }
  { const r = tr(Tm('SEA Tackles for Loss', 'Over 4.5', 'SEA')); check('"SEA Tackles for Loss" Over 4.5: its tfl (3 so far) — never its tackles', r && /3 tackles for loss so far/.test(r.txt), txtOf(r)); }
  { const r = tr(Tm('SEA QB Hits', 'Over 4.5', 'SEA')); check('"SEA QB Hits" Over 4.5: its qbh (2 so far)', r && /2 qb hits so far/i.test(r.txt), txtOf(r)); }
  { const b = S.betOf(Tm('Total Tackles for Loss', 'Over 10.5', 'game'), false, false, rec.names, 'nfl'), q = S.betOf(Tm('SEA QB Hits', 'Over 4.5', 'SEA'), false, false, rec.names, 'nfl');
    check('betOf: tackles for loss and QB hits keyed as their own counts (tfl, qbh) — never tackles or hits', b && /stat tfl/.test(b.k) && q && /stat qbh/.test(q.k), [b && b.k, q && q.k]); }
  { const k = S.betOf(Tm('Total Field Goals Attempted', 'Over 4.5', 'game'), false, false, rec.names, 'nfl'), r = tr(Tm('Total Field Goals Attempted', 'Over 4.5', 'game'));
    check('…a field goal\'s tries, rate or misses are never the made count ("Total Field Goals Attempted": no "field goals so far", no stat fg key) (unchanged)', !(k && /stat fg/.test(k.k)) && !(r && /field goals so far/.test(r.txt || '')), [k && k.k, txtOf(r)]); }
  const P = (player, market, pick = 'over') => ({ player, market, pick, line: '1.5', projection: 1.5, confidence: 70 });
  const row = nm => box.find(x => `${x.player.firstName} ${x.player.lastName}` === nm);
  check('"Passing + Rushing TDs": his passing and rushing touchdowns added (1 + 0) — it read the rushing ones alone', S.propValue(row('Geno Smith'), 'Passing + Rushing TDs') === 1, S.propValue(row('Geno Smith'), 'Passing + Rushing TDs'));
  check('"Rushing + Receiving Touchdowns": 1 rushing + 0 receiving', S.propValue(row('Kenneth Walker'), 'Rushing + Receiving Touchdowns') === 1, S.propValue(row('Kenneth Walker'), 'Rushing + Receiving Touchdowns'));
  check('"Extra Points Made" from a bare XP% of 100 is no count (it read 100 extra points)', S.propValue(row('Jason Myers'), 'Extra Points Made') == null, S.propValue(row('Jason Myers'), 'Extra Points Made'));
  const k2 = pb(30, SA, 'Kick', 'Er', 'K', { fg: '2/3', xp: '3/3', lng: 48 });
  check('"Extra Points Made" from a kicker\'s xp 3/3: 3; "Kicking Points" with no pts column: 3 × 2 + 3 = 9', S.propValue(k2, 'Extra Points Made') === 3 && S.propValue(k2, 'Kicking Points') === 9, [S.propValue(k2, 'Extra Points Made'), S.propValue(k2, 'Kicking Points')]);
  { const r = S.trackPick(P('Geno Smith', 'Passing + Rushing TDs'), true, rec, g2, box); check('…and the tracker follows "Passing + Rushing TDs" from 1', r && /has 1\b/.test(r.txt), txtOf(r)); }
  // the review's grade of a reading's football team_stats: field goals from the kickers' lines
  { const fin = { gameBoxScore: { teamBoxScores: tbox }, playerBoxScores: box }, gr = S.gradeTeamNums({ team_stats: [{ team: 'SEA', stat: 'field goals', value: 2.2 }, { team: 'SF', stat: 'field goals', value: 1.6 }] }, 'nfl', rec.names, g2, fin, null);
    check('gradeTeamNums: football field goals graded from the kickers\' lines (SEA 2, SF 1)', gr.length === 2 && gr[0].actual === 2 && gr[1].actual === 1, gr); }
  // the problem log: a football field-goal count with no kicker's line in Real's box says so (it said only "no count for it", as for a count
  // the panel never reads)
  { for (const k of Object.keys(S.diag.items || {})) delete S.diag.items[k];
    const box2 = box.filter(b => b.position !== 'K'); S.cur.liveTeamBox = tbox;
    const r2 = { ...rec, at: Date.now(), kind: 'live', bar: 60, frac: 0.45, fracRaw: 0.45, live: { away: 17, home: 10, period: '3rd' }, pred: { ...rec.pred, winner: { team: 'Seahawks', win_probability: 66 }, market_reads: [], player_props: [],
      team_picks: [{ market: 'Total Field Goals Made', pick: 'Under 3.5', team: 'game', counts: 'other', confidence: 70, reason: 'r', against: 'a' }] } };
    try { S.auditPred(r2, { stats: { gameBoxScore: { periods: [], teamBoxScores: tbox }, playerBoxScores: box2 }, extra: { pbp: { 1: {} } }, flow: {} }, g2); } catch (e) { console.log('auditPred', e.message); }
    const it = Object.values(S.diag.items || {}).filter(x => /Pick the live tracker can't read/.test(x.kind)), tx = JSON.stringify(it);
    check('🔧: "Total Field Goals Made" with no kicker\'s line in Real\'s box — "can\'t read … no kicker\'s line: a side\'s field goals are its kickers\'"', it.length === 1 && /Total Field Goals Made/.test(tx) && /why: not the score — the live box has no count for it \(no kicker's line/.test(tx), tx.slice(0, 500)); }
  // basketball's field goals: left as they were (unchanged)
  { const nb = { sport: 'nba', status: 'inprogress', period: 3, timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 80, homeTeamScore: 75, awayTeamId: SA, homeTeamId: SH, awayTeam: { key: 'BOS' }, homeTeam: { key: 'NYK' } };
    const nrec = { sport: 'nba', label: 'BOS @ NYK', names: { a: ['BOS', 'Boston Celtics', 'Celtics'], h: ['NYK', 'New York Knicks', 'Knicks'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 112, home: 108 } } };
    S.cur.liveTeamBox = [{ teamId: SA, statValues: sv({ fg: '30/62', pts: 80 }) }, { teamId: SH, statValues: sv({ fg: '28/60', pts: 75 }) }];
    let r; try { r = S.trackPick(Tm('Total Field Goals Made', 'Over 80.5', 'game'), false, nrec, nb, []); } catch (e) { r = { err: e.message }; }
    check('basketball "Total Field Goals Made" is not counted from a kicker\'s field goals (unchanged)', !r || !/field goals? so far/.test(String(r.txt || '')), txtOf(r)); }
  done();
})();
