// 1.65.0 (b) — on the floor now, and garbage time priced from it (the idea of the agent that replayed the user's own STO @ LSU file: Real's
// box stamps each player's row with onCourtAt; the players who share a side's newest stamp are on the floor). Made-up fixtures in the
// shape of Real's basketball boxes; every check of new behaviour fails on 1.64.5, the ones marked (guard) pass on both.
//   node tests/v165b_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`\\b(?:function|const|let)\\s+${n}\\b`).test(SRC);
// (a name the copy under test lacks — 1.64.5 has none of 1.65.0's — is handed back as undefined, so its checks fail rather than the file)
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const Q3END = [{ playerId: 101, teamId: 99, player: { id: 101, firstName: 'ZaKiyah', lastName: 'Johnson' }, statValues: [{ label: 'pts', value: '12' }] }, ...[102, 103, 104].map(id => ({ playerId: id, teamId: 99, player: { id, firstName: 'P', lastName: 'X' + id }, statValues: [{ label: 'pts', value: '6' }] }))];
const S = load(['trackPick', 'cur', 'view', 'predHtml', 'minutesFromHere', 'projLive', 'floorOf', 'floorRest', 'floorHeadHtml', 'floorKeep', 'floorDone', 'floorRout', 'isLive'], { settings: { minConf: 60, learn: true }, pbox: { 'ncaaw:401912975': { at: Date.now(), n: { 3: Q3END } } } }); // (pbox: her box kept at the end of the 3rd — a 4th-quarter prop counts from it)
const call = (fn, ...a) => { try { return typeof fn === 'function' ? fn(...a) : undefined; } catch (e) { return { err: String(e && e.message || e) }; } };

// ── the game: STO (away, 284) @ LSU (home, 99), women's college — four 10-minute quarters, starters by minutes (college boxes mark none) ──
const A = 284, H = 99, names = { a: ['STO', 'Stonehill'], h: ['LSU', 'LSU'] };
const T0 = Date.parse('2026-12-15T18:00:00.000Z');
const PL = {
  101: ['ZaKiyah', 'Johnson', H], 102: ['Jada', 'Williams', H], 103: ['Mikaylah', 'Williams', H], 104: ['Grace', 'Knox', H], 105: ['MiLaysia', 'Fulwiley', H],
  106: ['Lori', 'Reynolds', H], 107: ['Ava', 'Minaeva', H], 108: ['Cara', 'Larry', H], 109: ['Nia', 'Morro', H],
  201: ['Sole', 'Walker', A], 202: ['Bri', 'Paquette', A], 203: ['Mia', 'Sias', A], 204: ['Jo', 'Webster', A], 205: ['Eve', 'Pelletier', A],
  206: ['Rae', 'Roggenburk', A], 207: ['Bea', 'Delaney', A], 208: ['Rio', 'Smith', A],
};
const KEY = { [H]: 'LSU', [A]: 'STO' };
/** A box at a moment: secs (id → seconds played), on (the ids on the floor: Real's newest stamp `at`), off (id → its own older stamp). */
const mkBox = ({ secs, on, off = {}, at, status = 'inprogress', sport = 'ncaaw', pts = {} }) => Object.keys(PL).map(Number).map(id => {
  const [fn, ln, tid] = PL[id], s = secs[id] || 0, st = on.includes(id) ? at : off[id] != null ? off[id] : null;
  return { id: id * 7, sport, playerId: id, teamId: tid, team: { key: KEY[tid], name: KEY[tid] }, player: { id, displayName: `${fn[0]}. ${ln}`, firstName: fn, lastName: ln }, position: 'G', started: 0,
    minutes: Math.floor(s / 60), seconds: s % 60, onCourtAt: st == null ? null : new Date(st).toISOString(), dateTime: '2026-12-15T17:00:00.000Z', gameStatus: status, didNotPlay: false,
    statValues: sv({ min: Math.floor(s / 60), pts: pts[id] ?? 6, reb: 3, ast: 2, to: 1, pf: 1 }) };
});
const bare = box => box.map(b => ({ ...b, onCourtAt: null })); // (the same box with no stamps: 1.64.5's price)
const gm = (per, m, s, a, h, more = {}) => ({ id: 401912975, sport: 'ncaaw', season: 2027, status: 'inprogress', period: per, periodName: String(per), timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: A, homeTeamId: H, awayTeam: { key: 'STO', name: 'Stonehill' }, homeTeam: { key: 'LSU', name: 'LSU' }, ...more });
const pre = { sport: 'ncaaw', label: 'STO @ LSU', kind: 'pre', at: T0 - 3 * 3600e3, frac: 1, fracRaw: 1, names, live: null, pred: { projected_points: { away: 55, home: 85 }, team_picks: [], player_props: [] } };
const prop = (first, last, market, line, pick, projection, lo, hi) => ({ player: `${first} ${last}`, team: KEY[PL[Object.keys(PL).find(k => PL[k][1] === last && PL[k][0] === first)][2]], market, line: String(line), pick, projection, confidence: 60, range_low: lo, range_high: hi });
const tp = (t, g, box, r = pre) => { Object.assign(S.cur || {}, { game: g, sport: 'ncaaw', key: 'ncaaw:401912975', livePeriods: null, liveBox: box, liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null }); return S.trackPick(t, true, r, g, box); };
const more = x => (x && x.nums ? +x.nums.more : NaN);

// minutes so far for a moment E (seconds of the game played): each side's five on the floor share the rest — sums to 5 × E a side
const rout = { // Q4 5:30, STO 26 – LSU 70 (34:30 played): LSU's Johnson and Fulwiley on the bench, three starters and two of the bench on
  101: 1637, 102: 1807, 103: 1698, 104: 1434, 105: 1463, 106: 900, 107: 780, 108: 220, 109: 411,
  201: 1800, 202: 1740, 203: 1680, 204: 1620, 205: 1560, 206: 720, 207: 900, 208: 330 };

{ // ── the cards: on the floor, on the bench, and how long — mid-game, close (Q3 5:00, 1500 s played) ─────────────────────────────────────
  const secs1 = { 101: 1100, 102: 1200, 103: 1150, 104: 1000, 105: 950, 106: 500, 107: 400, 108: 600, 109: 600, 201: 1200, 202: 1150, 203: 1100, 204: 1050, 205: 1000, 206: 500, 207: 500, 208: 1000 };
  const at1 = T0, b1 = mkBox({ secs: secs1, on: [101, 102, 103, 104, 105, 201, 202, 203, 204, 205], off: { 106: at1 - 300e3, 107: at1 - 400e3, 108: at1 - 200e3, 109: at1 - 250e3, 206: at1 - 300e3, 207: at1 - 200e3, 208: at1 - 100e3 }, at: at1 });
  const g1 = gm(3, 5, 0, 48, 50);
  const jo = prop('ZaKiyah', 'Johnson', 'Points', 14.5, 'over', 16, 9, 23);
  const on1 = tp(jo, g1, b1);
  check('a player Real has on the floor: her card says "on the floor (18:20 played)"', on1 && / · on the floor \(18:20 played\)/.test(on1.txt), on1 && on1.txt);
  // three game minutes later (1680 s played): Johnson sat at once (her stamp stays where it was), Reynolds came on for her
  const secs2 = { ...secs1, 102: 1380, 103: 1330, 104: 1180, 105: 1130, 106: 680, 201: 1380, 202: 1330, 203: 1280, 204: 1230, 205: 1180 }, at2 = T0 + 330e3;
  const b2 = mkBox({ secs: secs2, on: [102, 103, 104, 105, 106, 201, 202, 203, 204, 205], off: { 101: at1, 107: at1 - 400e3, 108: at1 - 200e3, 109: at1 - 250e3, 206: at1 - 300e3, 207: at1 - 200e3, 208: at1 - 100e3 }, at: at2 });
  const off2 = tp(jo, gm(3, 2, 0, 52, 55), b2);
  check('…three game minutes after she sat (this tab read the box when she was on): "on the bench 3 min (18:20 played)"', off2 && / · on the bench 3 min \(18:20 played\)/.test(off2.txt), off2 && off2.txt);
  const rey = tp(prop('Lori', 'Reynolds', 'Points', 8.5, 'over', 9, 3, 14), gm(3, 2, 0, 52, 55), b2);
  check('…and the bench player who came on: "on the floor (11:20 played)"', rey && / · on the floor \(11:20 played\)/.test(rey.txt), rey && rey.txt);
  const plain = tp(jo, gm(3, 2, 0, 52, 55), bare(b2));
  check('(guard) a close game: sitting a few minutes changes no price — only the words', off2 && plain && Math.abs(more(off2) - more(plain)) < 1e-9, [more(off2), more(plain)]);
  const brk = tp(jo, gm(3, 0, 0, 52, 55, { periodName: 'End 3rd' }), b2), brkR = tp(prop('Lori', 'Reynolds', 'Points', 8.5, 'over', 9, 3, 14), gm(3, 0, 0, 52, 55, { periodName: 'End 3rd' }), b2);
  check('(guard) at a break nobody is called "on the floor"', brkR && brkR.txt && /needs/.test(brkR.txt) && !/on the floor/.test(brkR.txt), brkR && brkR.txt);
  check('…but who sat still reads "on the bench"', brk && / · on the bench/.test(brk.txt), brk && brk.txt);
}

{ // ── garbage time: the leading side's starter on the bench is likely done; the bench on the floor plays on ─────────────────────────────
  const at = T0 + 3600e3, offs = { 101: at - 65e3, 105: at - 400e3, 201: at - 30e3, 109: at - 120e3, 206: at - 90e3, 207: at - 60e3 };
  const box = mkBox({ secs: rout, on: [102, 103, 104, 106, 107, 202, 203, 204, 205, 208], off: { ...offs, 108: at - 500e3 }, at, pts: { 101: 12 } });
  const g = gm(4, 5, 30, 26, 70);
  const jo = prop('ZaKiyah', 'Johnson', 'Points', 14.5, 'over', 16, 9, 23);
  const f = tp(jo, g, box), b = tp(jo, g, bare(box));
  check('LSU up 44 with 5:30 left, Johnson (a starter) on the bench: "on the bench in garbage time: LSU up 44, likely done"', f && / · on the bench in garbage time: LSU up 44, likely done/.test(f.txt), f && f.txt);
  check('…what is still to come of her points cut well below the blowout cut alone (FLOOR_SAT of her rest)', f && b && more(f) < more(b) * 0.6 && more(f) > 0, [more(f), more(b)]);
  check('…and her Over\'s chance lower', f && b && f.p < b.p, [f && f.p, b && b.p]);
  const to = prop('ZaKiyah', 'Johnson', 'Turnovers', 1.5, 'under', 1.1, 0, 3), tf = tp(to, g, box), tb = tp(to, g, bare(box));
  check('…her Turnovers Under 1.5 (she has 1) more likely to hold than the blowout cut alone says', tf && tb && tf.p > tb.p, [tf && tf.p, tb && tb.p]);
  const wal = tp(prop('Sole', 'Walker', 'Points', 9.5, 'over', 10, 4, 16), g, box), walB = tp(prop('Sole', 'Walker', 'Points', 9.5, 'over', 10, 4, 16), g, bare(box));
  check('…STO\'s starter on the bench (the side 44 down — its starters came back even then): "on the bench", never "likely done"', wal && / · on the bench/.test(wal.txt) && !/likely done/.test(wal.txt), wal && wal.txt);
  check('(guard) …and no cut past the blowout\'s', wal && walB && Math.abs(more(wal) - more(walB)) < 1e-9, [more(wal), more(walB)]);
  const mi = prop('Ava', 'Minaeva', 'Points', 8.5, 'over', 9, 4, 14), mf = tp(mi, g, box), mb = tp(mi, g, bare(box));
  check('LSU\'s bench player on the floor in garbage time: "on the floor in garbage time (13:00 played)", more to come than the blowout lift alone', mf && mb && / · on the floor in garbage time \(13:00 played\)/.test(mf.txt) && more(mf) > more(mb) * 1.2, [mf && mf.txt, more(mf), more(mb)]);
  check('(guard) …never past 85% of the time left at her share of the game so far (13 of 34.5 minutes → ×1.6 at most)', mf && mb && more(mf) <= more(mb) * 1.6 + 1e-9, [more(mf), more(mb)]);
  const kn = tp(prop('Grace', 'Knox', 'Points', 8.5, 'over', 9, 4, 14), g, box);
  check('…a starter still on the floor in the rout: "on the floor", her minutes trimmed (never "the starters sit" while she plays)', kn && / · on the floor \(23:54 played\)/.test(kn.txt) && !/starters sit/.test(kn.txt), kn && kn.txt);
  check('…in her own words (women\'s college: "her minutes trimmed")', kn && /her minutes trimmed/.test(kn.txt), kn && kn.txt);
  // the reading was made at this moment and told she sat (fb): the tracker cuts nothing more than the blowout's change since
  const live = { ...pre, kind: 'live', live: { away: 26, home: 70, period: '4', pnum: 4 }, frac: 0.1375, fracRaw: 0.1375, fb: { 101: 's', 107: 'o' } };
  const kept = tp({ ...jo, at0: 12, projection: 13 }, g, box, live), keptB = tp({ ...jo, at0: 12, projection: 13 }, g, bare(box), live);
  check('(guard) an in-game reading told she sat (fb) is not cut twice', kept && keptB && Math.abs(more(kept) - more(keptB)) < 1e-9, [more(kept), more(keptB)]);
  const keptO = tp({ ...mi, at0: 6, projection: 9 }, g, box, live), keptOB = tp({ ...mi, at0: 6, projection: 9 }, g, bare(box), live);
  check('(guard) …nor a bench player it was told is on the floor lifted twice', keptO && keptOB && Math.abs(more(keptO) - more(keptOB)) < 1e-9, [more(keptO), more(keptOB)]);
  // the same box with 7 minutes left: still garbage, not "likely done" (STO @ LSU: Knox sat 36 up with 10 left and came back)
  const g7 = gm(4, 7, 0, 26, 66), e7 = tp(jo, g7, box);
  check('LSU up 40 with 7:00 left: "on the bench", not yet "likely done"', e7 && / · on the bench/.test(e7.txt) && !/likely done/.test(e7.txt), e7 && e7.txt);
  // a part prop of the 4th quarter (the Q4 reading's pick): she sits — the quarter's Over cut too
  const q4 = { player: 'ZaKiyah Johnson', team: 'LSU', market: '4th Quarter Points', line: '1.5', pick: 'over', projection: 3, confidence: 60, range_low: 0, range_high: 6 };
  const qf = tp(q4, g, box), qb = tp(q4, g, bare(box));
  check('her "4th Quarter Points Over 1.5": lower once she sits for good, and the card says so', qf && qb && qf.p < qb.p && /likely done/.test(qf.txt), [qf && qf.p, qb && qb.p, qf && qf.txt]);

  // floorKeep: what an in-game reading made now is told (the run's fb)
  const fb = call(S.floorKeep, box, g, 'ncaaw');
  check('floorKeep: the leading side\'s starters on the bench (\'s\') and anyone else on the floor (\'o\') — never the trailing side\'s starters', fb && fb['101'] === 's' && fb['105'] === 's' && fb['106'] === 'o' && fb['107'] === 'o' && !fb['201'] && !fb['102'], fb);
  const fbK = call(S.floorKeep, box, g, 'ncaaw', new Set(['101', '107']));
  check('…only of the players MINUTES FROM HERE spoke of (the key players): no one else was told', fbK && JSON.stringify(fbK) === '{"101":"s","107":"o"}', fbK);
  check('…nothing before garbage time deep enough', call(S.floorKeep, box, gm(4, 9, 0, 40, 60), 'ncaaw') === null, call(S.floorKeep, box, gm(4, 9, 0, 40, 60), 'ncaaw'));
  const fbB = call(S.floorKeep, box, gm(4, 0, 0, 26, 70, { periodName: 'End 4th' }), 'ncaaw');
  check('…at a break no one is \'o\' (nobody is on the floor)', fbB !== undefined && (fbB === null || (typeof fbB === 'object' && !fbB.err && !Object.values(fbB).includes('o'))), fbB);
}

{ // ── the guard: a box that doesn't say who is on is read as saying nothing ──────────────────────────────────────────────────────────
  const at = T0 + 3600e3, g = gm(4, 5, 30, 26, 70), jo = prop('ZaKiyah', 'Johnson', 'Points', 14.5, 'over', 16, 9, 23);
  const four = mkBox({ secs: rout, on: [102, 103, 104, 106, 202, 203, 204, 205, 208, 207], off: { 101: at - 65e3, 105: at - 400e3, 107: at - 30e3 }, at });
  const r4 = tp(jo, g, four), r4b = tp(jo, g, bare(four));
  check('(guard) a side with 4 on Real\'s newest stamp: no words, no cut', r4 && r4b && !/on the (floor|bench)/.test(r4.txt) && Math.abs(more(r4) - more(r4b)) < 1e-9, r4 && r4.txt);
  const apart = mkBox({ secs: rout, on: [102, 103, 104, 106, 107], off: { 101: at - 65e3, 105: at - 400e3, 202: at - 60e3, 203: at - 60e3, 204: at - 60e3, 205: at - 60e3, 208: at - 60e3, 201: at - 200e3, 206: at - 200e3, 207: at - 200e3 }, at });
  const ra = tp(jo, g, apart);
  check('(guard) the two sides\' newest stamps a minute apart (one box disagreeing with itself): no words', ra && !/on the (floor|bench)/.test(ra.txt), ra && ra.txt);
  const fin = mkBox({ secs: rout, on: [102, 103, 104, 106, 107, 202, 203, 204, 205, 208], off: { 101: at - 65e3 }, at, status: 'final' });
  check('(guard) a final box: nothing', call(S.floorOf, fin) == null, call(S.floorOf, fin));
  const nhl = mkBox({ secs: rout, on: [], at, sport: 'nhl' });
  check('(guard) a hockey box (no stamps): nothing', call(S.floorOf, nhl) == null, call(S.floorOf, nhl));
  const six = mkBox({ secs: rout, on: [102, 103, 104, 106, 107, 109, 202, 203, 204, 205, 208], off: { 101: at - 65e3 }, at });
  const F6 = call(S.floorOf, six);
  check('a substitution caught mid-way (6 on one side for a moment) is still read', F6 && F6.sides && [...F6.sides.values()].map(s => s.on.size).sort().join(',') === '5,6', F6 && F6.sides && [...F6.sides.values()].map(s => s.on.size));
  check('floorOf is kept per box (one read a box, never per card)', F6 && call(S.floorOf, six) === F6);
  const pre0 = mkBox({ secs: {}, on: [], at, status: 'scheduled' });
  check('(guard) a box before the game: nothing', call(S.floorOf, pre0) == null);
}

{ // ── the LIVE line: "LSU: all five starters on the bench since 3:38 of the 4th" ────────────────────────────────────────────────────
  // 36:22 played (3:38 left), LSU 72-26: Knox the last LSU starter on; 28 game seconds later (3:10) she is off too — the since is from this tab's box
  const E1 = 2182, E2 = 2210, atA = T0 + 3900e3, atB = atA + 45e3;
  const s1 = { 101: 1637, 102: 1807, 103: 1698, 104: 1500, 105: 1463, 106: 1100, 107: 1000, 108: 400, 109: 305, 201: 1900, 202: 1840, 203: 1780, 204: 1720, 205: 1660, 206: 800, 207: 1000, 208: 210 };
  const bA = mkBox({ secs: s1, on: [104, 106, 107, 108, 109, 202, 203, 204, 205, 208], off: { 101: atA - 300e3, 102: atA - 200e3, 103: atA - 180e3, 105: atA - 600e3, 201: atA - 60e3, 206: atA - 90e3, 207: atA - 60e3 }, at: atA });
  const s2 = { ...s1, 106: 1128, 107: 1028, 108: 428, 109: 333, 110: 0, 202: 1868, 203: 1808, 204: 1748, 205: 1688, 208: 238 };
  PL[110] = ['Kia', 'Yarnevich', H];
  const bB = mkBox({ secs: { ...s2, 110: 28 }, on: [106, 107, 108, 109, 110, 202, 203, 204, 205, 208], off: { 104: atA, 101: atA - 300e3, 102: atA - 200e3, 103: atA - 180e3, 105: atA - 600e3, 201: atA - 60e3, 206: atA - 90e3, 207: atA - 60e3 }, at: atB });
  const gA = gm(4, 3, 38, 26, 72), gB = gm(4, 3, 10, 26, 72);
  const head = (g, box) => { Object.assign(S.cur || {}, { game: g, sport: 'ncaaw', key: 'ncaaw:401912975', liveBox: box, boxAt: Date.now() }); const h = call(S.floorHeadHtml, g); return typeof h === 'string' ? h.replace(/<[^>]+>/g, '').trim() : ''; };
  const hA = head(gA, bA);
  check('(guard) four of LSU\'s five starters on the bench: no line', hA === '', hA);
  const hB = head(gB, bB);
  check('all five on the bench: "LSU: all five starters on the bench since 3:38 of the 4th" under the LIVE line', hB === 'LSU: all five starters on the bench since 3:38 of the 4th', hB);
  // the panel itself: the note sits under the LIVE line, and the Projections tab has the dot beside who is on the floor
  const pj = [{ player: 'Lori Reynolds', team: 'LSU', stats: [{ stat: 'MIN', value: 14 }, { stat: 'PTS', value: 6 }] }, { player: 'Grace Knox', team: 'LSU', stats: [{ stat: 'MIN', value: 26 }, { stat: 'PTS', value: 9 }] }];
  const rec = { ...pre, ver: '1.64.5', bar: 60, tb: 85, pred: { ...pre.pred, summary: 's', winner: { team: 'LSU', win_probability: 90 }, key_factors: [], risks: [], player_projections: pj, statOrder: ['MIN', 'PTS'] } };
  const panel = tab => { if (!S.predHtml || !S.view) return ''; try { Object.assign(S.cur, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: gB, sport: 'ncaaw', phase: 'done', key: 'ncaaw:401912975', liveBox: bB, liveTeamBox: [], livePeriods: null, liveInjuries: [], boxAt: Date.now(), boxMom: null, finalBox: null }); S.view.tab = tab; S.view.lmode = null; return S.predHtml(); } catch (e) { return 'ERR ' + (e && e.message); } };
  const pt = panel('team');
  check('the panel: "LSU: all five starters on the bench since 3:38 of the 4th" right under the LIVE line', /<div class="live"[^]*?<\/div><div class="warn note"><b>LSU<\/b>: all five starters on the bench since 3:38 of the 4th<\/div>/.test(pt), (pt.match(/<div class="live"[^]{0,900}/) || [pt.slice(0, 300)])[0]);
  const pp = panel('players'), rowOf = n => (pp.match(new RegExp(`<tr><td><button class="lnk pl"[^>]*>${n}</button>[^]*?</td>`)) || [''])[0];
  check('…the Projections tab: a dot beside Reynolds (on the floor), none beside Knox (on the bench)', /t-ok[^>]*>\s*•/.test(rowOf('Lori Reynolds')) && !/•/.test(rowOf('Grace Knox')), [rowOf('Lori Reynolds'), rowOf('Grace Knox'), pp.slice(0, 200)]);
  delete PL[110];
  const close = head(gm(4, 3, 10, 60, 62), bB);
  check('(guard) a close game: no line', close === '', close);
  S.cur && Object.assign(S.cur, { boxAt: Date.now() - 300e3 });
  const old = typeof S.floorHeadHtml === 'function' ? strip(S.floorHeadHtml(gB)) : '';
  check('(guard) a box older than two minutes: no line', old === '', old);
}

{ // ── MINUTES FROM HERE: the reading is told who is on the floor, who sat and for how long, and who is likely done ───────────────────
  const at = T0 + 3600e3;
  const box = mkBox({ secs: rout, on: [102, 103, 104, 106, 107, 202, 203, 204, 205, 208], off: { 101: at - 65e3, 105: at - 400e3, 201: at - 30e3, 109: at - 120e3, 206: at - 90e3, 207: at - 60e3, 108: at - 500e3 }, at });
  const ids = [101, 102, 103, 104, 105];
  const past = (min, a, h) => ({ statValues: sv({ min, pf: 1, pts: 12 }), awayTeamScore: a, homeTeamScore: h, started: 1 });
  const log = { playerBoxScores: [past(30, 70, 72), past(31, 66, 70), past(29, 50, 85), past(28, 55, 90), past(30, 48, 80), past(32, 70, 68), past(29, 71, 66), past(30, 52, 88)] };
  const mk = (g, bx) => ({ live: true, game: g, teamIds: [A, H], key: ids.map(id => ({ id, teamId: H, firstName: PL[id][0], lastName: PL[id][1] })), stats: { playerBoxScores: bx, stats: { injuries: [] } }, feeds: ids.map(() => log) });
  const mfh = (g, bx) => (S.minutesFromHere(mk(g, bx), { tk: t => KEY[t] || 'X', sport: 'ncaaw', game: g, nameOf: p => p.lastName }) || []).join('\n');
  const g = gm(4, 5, 30, 26, 70), L = mfh(g, box), Lb = mfh(g, bare(box));
  const tot = (txt, n) => { const m = new RegExp(`${n} [\\d.]+ min, \\d+ PF[^→]*→ about ([\\d.]+) total`).exec(txt); return m ? +m[1] : null; };
  check('MINUTES FROM HERE: Johnson "on the bench" and "on the bench in garbage time: likely done"', /Johnson 27\.0 min, 1 PF, on the bench → about [\d.]+ total \([^)]*on the bench in garbage time: likely done/.test(L), L);
  check('…her total near what she has (27 → about 27.5), lower than the blowout cut alone', tot(L, 'Johnson') != null && tot(Lb, 'Johnson') != null && tot(L, 'Johnson') <= 28 && tot(L, 'Johnson') < tot(Lb, 'Johnson'), [tot(L, 'Johnson'), tot(Lb, 'Johnson')]);
  check('…Knox on the floor: ", on the floor now"', /Knox 23\.0 min, 1 PF, on the floor now →/.test(L), L);
  const allOff = mkBox({ secs: rout, on: [106, 107, 108, 109, 202, 203, 204, 205, 208], off: { 101: at - 65e3, 102: at - 30e3, 103: at - 30e3, 104: at - 30e3, 105: at - 400e3, 201: at - 30e3, 206: at - 90e3, 207: at - 60e3 }, at });
  PL[110] = ['Kia', 'Yarnevich', H];
  const allOff2 = mkBox({ secs: { ...rout, 110: 60 }, on: [106, 107, 108, 109, 110, 202, 203, 204, 205, 208], off: { 101: at - 65e3, 102: at - 30e3, 103: at - 30e3, 104: at - 30e3, 105: at - 400e3, 201: at - 30e3, 206: at - 90e3, 207: at - 60e3 }, at: at + 1 });
  delete PL[110];
  const L2 = mfh(g, allOff2);
  check('…the head line: "LSU: all five starters on the bench" when all five sit', /^LIVE 4th quarter 5:30, LSU up 44[^\n]*· LSU: all five starters on the bench/.test(L2), L2.split('\n')[0]);
  check('(guard) …and a box with 4 on a side (the guard) says nothing of the floor', !/on the (floor|bench)/.test(mfh(g, allOff)), mfh(g, allOff).split('\n')[0]);
  check('(guard) a close game\'s 4th quarter: nobody "likely done"', !/likely done/.test(mfh(gm(4, 5, 30, 60, 64), box)));
}

{ // ── the Projections tab: a dot beside who is on the floor, and a starter sitting in a rout stops adding minutes ──────────────────────
  const at = T0 + 3600e3, g = gm(4, 5, 30, 26, 70);
  const box = mkBox({ secs: rout, on: [102, 103, 104, 106, 107, 202, 203, 204, 205, 208], off: { 101: at - 65e3, 105: at - 400e3, 201: at - 30e3, 109: at - 120e3, 206: at - 90e3, 207: at - 60e3, 108: at - 500e3 }, at });
  const pj = [{ player: 'ZaKiyah Johnson', team: 'LSU', stats: [{ stat: 'MIN', value: 30 }, { stat: 'PTS', value: 16 }] }, { player: 'Grace Knox', team: 'LSU', stats: [{ stat: 'MIN', value: 26 }, { stat: 'PTS', value: 9 }] }];
  const rec = { ...pre, pred: { ...pre.pred, player_projections: pj } };
  const run = bx => { Object.assign(S.cur || {}, { game: g, sport: 'ncaaw', key: 'ncaaw:401912975', liveBox: bx, liveTeamBox: [], livePeriods: null, liveInjuries: [], boxAt: Date.now(), boxMom: null, finalBox: null, preds: { pre: rec } }); return call(S.projLive, rec); };
  const lv = run(box), lvB = run(bare(box));
  const minOf = (L, i) => { if (!L || L.err || typeof L.pl !== 'function') return null; const x = L.pl(pj[i], 'MIN', pj[i].stats[0]); return x ? x.have + x.more : null; };
  check('the Projections tab: Knox (on the floor) has the dot, Johnson (on the bench) none', lv && typeof lv.on === 'function' && lv.on(pj[1]) === true && lv.on(pj[0]) === false, lv && lv.err);
  check('…Johnson, sitting for good 44 up, stops adding minutes (on track for under 28, not her pre-game share)', minOf(lv, 0) != null && minOf(lvB, 0) != null && minOf(lv, 0) < 28 && minOf(lv, 0) < minOf(lvB, 0), [minOf(lv, 0), minOf(lvB, 0)]);
}

done();
