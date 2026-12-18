// 1.67.0 (h) — MLB and college baseball in the panel (out of season when it was built: made-up games in Real's shapes only):
//  · bbk on a baseball reading (bbKeepOf): what PITCHING STAFF & PARK works out anyway — each likely starter's leash (bbLkOf), each
//    bullpen tonight (bbPenOf), the park's runs — and the weather Real lists, kept small with the saved reading;
//  · a pitcher's prop card (bbPitHtml): his leash before the first pitch; in play his pitch count, innings, time through the order and the
//    innings his usual exit leaves him; pulled: his numbers final; the reading's starter not in Real's box once his side has pitched;
//  · a batter's prop card in play (bbPaHtml): his spot, his trips so far, who bats before him, the trips to come from his side's outs left;
//  · the Projections tab (bbPenHtml): the bullpens tonight as the reading read them, and in play who has pitched in relief;
//  · the Total tile in play (bbInnHtml): each finished inning against the pre-game reading's own inning rows, the first five;
//  · the Winner tile in the 8th and 9th (bbNinthHtml): what the side behind needs, the leading side's late-inning arms;
//  · the Total tile before the game (bbWxHtml): the weather Real lists, the park's runs;
//  · the stop point under a ★ baseball line (sp*): checkpoints at the ends of the 6th, 7th and 8th innings, in runs.
// MLB pitcher rows: detail / position 'SP' (started 0), relievers 'P'; ip "5.2", p-st "86-58", h, bb, k, er, era; a decision label
// "L (0-1)(BS, 1)"; batters' slot 1–9 in `detail`; period rows "1"…"9" then "H" / "E". Plain Node; the real script through _script.js.
//   node tests/v167h_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const NAMES = ['brief', 'cur', 'view', 'settings', 'diag', 'trackPick', 'liveOf', 'tagBets', 'propRow', 'gameTotHtml', 'ladTot', 'pushTile', 'mbToggle', 'mbHtml', 'leashOf', 'pitcherStarts',
  '~bbKeepOf', '~bbGone', '~bbLkOf', '~bbPenOf', '~bbPitHtml', '~bbPaHtml', '~bbPenHtml', '~bbInnHtml', '~bbNinthHtml', '~bbWxHtml', '~spWhole', '~spRun', '~spLeft'];
const load = (store = {}) => load0(NAMES, { settings: { minConf: 60, learn: true }, ...store }, FILE ? { file: FILE } : {});
const fnOf = (X, n) => { try { const f = X[n]; return typeof f === 'function' ? f : null; } catch { return null; } };
const call = (X, n, ...a) => { const f = fnOf(X, n); if (!f) return undefined; try { return f(...a); } catch (e) { return `THREW ${e && e.message}`; } };
const tryV = f => { try { return f(); } catch (e) { return { err: String((e && e.message) || e).slice(0, 200) }; } };
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/\s+/g, ' ').trim();
const clean = s => !/undefined|NaN|Infinity|\[object|null/.test(String(s));
const noPrice = s => !/\$|odds|price|value|edge|moneyline/i.test(String(s));
const r1 = v => Math.round(v * 10) / 10;

// ===================================================================== fixtures (made up, Real's shapes)
const A = 11, H = 22, NOW = new Date('2026-06-15T23:05:00Z'), GID = 1;
const T = { [A]: { id: A, key: 'MIL', name: 'Brewers' }, [H]: { id: H, key: 'TB', name: 'Rays' } };
const NM = { a: ['MIL', 'Milwaukee', 'Brewers'], h: ['TB', 'Tampa Bay', 'Rays'] };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const day = n => new Date(Date.parse('2026-06-15T12:00:00Z') - n * 864e5).toISOString().slice(0, 10);
const at = n => new Date(+NOW - n * 864e5).toISOString();
const P = (id, name, position, tid = A) => ({ id, displayName: name, firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' '), position, teamId: tid });
const pr = (p, tid, o, x = {}) => ({ playerId: p.id, teamId: tid, player: p, position: x.position ?? p.position, detail: x.detail ?? p.position, started: x.started ?? 0, label: x.label ?? null, statValues: sv(o) });
const ipOf = outs => `${Math.floor(outs / 3)}.${outs % 3}`;
// MIL's rotation and pen (v126's shapes): S1 the key starter, 8 starts read; relievers R1–R5
const S1 = P(101, 'J. Misiorowski', 'SP'), SPs = [S1, P(102, 'F. Peralta', 'SP'), P(103, 'B. Woodruff', 'SP'), P(104, 'Q. Priester', 'SP'), P(105, 'C. Quintana', 'SP')];
const R = [P(201, 'A. Uribe', 'RP'), P(202, 'T. Megill', 'RP'), P(203, 'J. Romero', 'RP'), P(204, 'G. Mears', 'RP'), P(205, 'N. Mears', 'RP')];
const SPOT = P(106, 'T. Spot', 'SP'), TBSP = P(301, 'D. Rasmussen', 'SP', H), TBR = P(302, 'K. Kelly', 'RP', H), TBC = P(303, 'P. Fairbanks', 'RP', H);
const PCS = [86, 94, 101, 88, 97, 92, 99, 90], OUTS = [17, 18, 20, 16, 19, 18, 20, 17];
const s1Row = k => ({ ip: ipOf(OUTS[k]), 'p-st': `${PCS[k]}-${Math.round(PCS[k] * 0.64)}`, h: 5, bb: 2, k: 7, er: 2, era: '2.10' });
const metas = [], deep = {};
const mkG = (id, ago, starterFor, relief) => {
  const opp = 700 + id, home = id % 2 === 0;
  const rows = [pr(starterFor, A, starterFor === S1 ? s1Row(ago === 5 ? 0 : 1) : { ip: '6.0', 'p-st': '90-60', h: 6, bb: 2, k: 6, er: 3, era: '3.50' }, { detail: 'SP', position: 'SP' }),
    ...relief.map(([p, pcs, outs, era, label]) => pr(p, A, { ip: ipOf(outs), 'p-st': `${pcs}-${Math.round(pcs * 0.6)}`, h: 1, bb: 0, k: 1, er: 0, era }, { detail: 'P', position: 'P', label }))];
  deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ r: 4 }) }, { teamId: opp, statValues: sv({ r: 3 }) }], periods: [] }, playerBoxScores: rows, metadata: {} };
  metas.push({ id, sport: 'mlb', season: 2026, seasonType: 'regularseason', status: 'final', isClosed: true, day: day(ago), dateTime: at(ago), homeTeamId: home ? A : opp, awayTeamId: home ? opp : A, homeTeamScore: 4, awayTeamScore: 3 });
};
const REL = { 1: [[R[0], 12, 3, '2.10'], [R[1], 31, 3, '3.00', 'L (0-1)(BS, 1)'], [R[2], 22, 3, '4.50'], [R[4], 10, 3, '6.00']], 2: [[R[0], 15, 3, '2.10']], 6: [[R[3], 25, 6, '2.95']] };
for (let ago = 1; ago <= 10; ago++) mkG(399 + ago, ago, SPs[ago % 5], REL[ago] || []);
mkG(411, 1, SPOT, [[R[4], 12, 3, '6.00']]);
// TB's own recent games (the park's runs): two at home (5-4, 3-2: 7.0 a game), two on the road (6-5, 4-3: 9.0 a game)
const tbG = [{ id: 601, homeTeamId: H, awayTeamId: 801, homeTeamScore: 5, awayTeamScore: 4 }, { id: 602, homeTeamId: H, awayTeamId: 802, homeTeamScore: 3, awayTeamScore: 2 },
  { id: 603, homeTeamId: 803, awayTeamId: H, homeTeamScore: 6, awayTeamScore: 5 }, { id: 604, homeTeamId: 804, awayTeamId: H, homeTeamScore: 4, awayTeamScore: 3 }].map((x, i) => ({ sport: 'mlb', season: 2026, seasonType: 'regularseason', status: 'final', isClosed: true, day: day(i + 1), dateTime: at(i + 1), ...x }));
const s1Log = PCS.map((pc, k) => ({ gameId: k === 0 ? 404 : k === 1 ? 409 : 5000 + k, day: day(5 + 5 * k), played: true, started: 0, detail: null, teamId: A, statValues: sv(s1Row(k)) }));
const DETAILS = [{ label: 'American Family Field' }, { label: 'Dome 72F' }, { label: '0 mph, None' }, { label: 'Home Plate Umpire - J. Doe' }];
const mkD = (o = {}) => {
  const game = { id: GID, sport: 'mlb', season: 2026, seasonType: 'regularseason', status: 'scheduled', day: '2026-06-15', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], ...(o.game || {}) };
  const tb = [...metas.filter(m => m.homeTeamId === H || m.awayTeamId === H), ...tbG];
  return { game, live: false, stats: { gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: [], metadata: { details: DETAILS } }, teamIds: [A, H], deep: { ...deep }, key: [S1], feeds: [{ playerBoxScores: s1Log }], players: { players: [] },
    extra: { pastTalk: {}, pbp: {}, scorebook: {} },
    teamData: [{ team: T[A] }, { games: metas.filter(m => m.homeTeamId === A || m.awayTeamId === A) }, T[A], { team: T[H] }, { games: tb }, T[H]],
    teamFeeds: [{ games: metas.filter(m => m.homeTeamId === A || m.awayTeamId === A) }, { games: tb }], flow: { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] };
};
const gm = Object.fromEntries(metas.map(m => [m.id, m]));
const sumP = PCS.reduce((a, v) => a + v, 0), sumO = OUTS.reduce((a, v) => a + v, 0), PPI = (3 * sumP) / sumO;

// a reading's kept numbers as 1.67.0 keeps them (bbk) — the leash of S1 (exit 93, 90–98, 6+ IP in 5 of 8, 18.2 outs), MIL's pen and TB's
const BBK = {
  v: 1,
  lk: [{ id: '101', s: 'a', nm: 'J. Misiorowski', fn: 'J.', ln: 'Misiorowski', why: 'a key player', n: 8, ex: 93, lo: 90, hi: 98, ppi: r1(PPI), six: 5, xo: 18.2 },
    { id: '301', s: 'h', nm: 'D. Rasmussen', fn: 'D.', ln: 'Rasmussen', why: 'next up in the rotation', n: 5, ex: 84, lo: 80, hi: 88, ppi: 16.1, six: 1, xo: 15.4, t: 'a 62-pitch last start', cap: 72 }],
  pen: { a: { out: [['A. Uribe', '12 yesterday, 15 2 days ago'], ['T. Megill', '31 yesterday']], lim: [['J. Romero', '22 yesterday'], ['N. Mears', '22 yesterday']], rest: [['G. Mears', 2.95]], lev: [['T. Megill', 'out', 1, '31 yesterday']], whole: 3.7, avail: 4.48 },
    h: { out: [], lim: [['K. Kelly', '24 yesterday']], rest: [['P. Fairbanks', 2.4]], lev: [['P. Fairbanks', 'ok', 4, ''], ['K. Kelly', 'lim', 2, '24 yesterday']], whole: 3.2, avail: 3.3 } },
  park: [7, 9], wx: ['Dome 72F', '0 mph, None'],
};
const tp = (market, pick, team, conf) => ({ market, pick, team, counts: 'score', confidence: conf, reason: 'r' });
const pp = (player, market, pick, line, conf) => ({ player, market, pick, line, confidence: conf, reason: 'r' });
// the pre-game reading's own inning rows as READING_SYSTEM asks a baseball reading for them (review of 1.67.0 (h)): I1 (the 1st, 1.1), F5
// (the first five, 4.6) and L4 (innings 6–9, 3.8); INN9 a reading that also gives every inning (I1…I9: 0.9 an inning after the 1st)
const INN = [{ period: 'I1', away: 0.5, home: 0.6 }, { period: 'F5', away: 2.4, home: 2.2 }, { period: 'L4', away: 2.0, home: 1.8 }];
const INN9 = Array.from({ length: 9 }, (_, k) => ({ period: `I${k + 1}`, away: 0.5, home: k === 0 ? 0.6 : 0.4 })).concat([{ period: 'F5', away: 2.4, home: 2.2 }]);
const preRec = (o = {}) => ({ sport: 'mlb', at: +NOW - 3 * 3600e3, kind: 'pre', names: NM, frac: 1, fracRaw: 1, live: null, label: 'MIL @ TB', bar: 60, bbk: BBK,
  pred: { projected_points: { away: 4.6, home: 4.3 }, winner: { team: 'MIL', win_probability: 55 }, period_points: INN, team_picks: [tp('Total Runs', 'Under 10.5', 'game', 70), tp('Run Line', 'TB +1.5', 'TB', 72), tp('MIL Team Total', 'Under 5.5', 'MIL', 66)],
    player_props: [pp('J. Misiorowski', 'Strikeouts', 'over', '6.5', 66), pp('C. Easton', 'Hits', 'over', '0.5', 70), pp('F. Hollis', 'Total Bases', 'over', '1.5', 62), pp('D. Rasmussen', 'Pitching Outs', 'under', '16.5', 64)] }, ...o });
const live = (per, pn, a, h, x = {}) => ({ id: GID, sport: 'mlb', status: 'inprogress', isClosed: false, period: per, periodName: pn, awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], awayTeamScore: a, homeTeamScore: h, seasonType: 'regularseason', ...x });
const sched = () => ({ id: GID, sport: 'mlb', status: 'scheduled', isClosed: false, period: 0, periodName: '', awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], awayTeamScore: 0, homeTeamScore: 0, seasonType: 'regularseason', dateTime: NOW.toISOString() });
const rows = sc => sc.map(([a, h], k) => ({ label: String(k + 1), sequence: k + 1, awayTeamScore: a, homeTeamScore: h })); // (an inning not played yet: [null, null])
const onScreen = (X, g, rec, box = [], per = []) => { Object.assign(X.cur, { sport: 'mlb', key: `mlb:${GID}`, gameId: GID, game: g, gameAt: Date.now(), watch: { id: GID, sport: 'mlb' }, preds: { pre: rec, live: null, half: null, live2: null }, data: rec, phase: 'done', liveBox: box, liveTeamBox: [], liveInjuries: [], livePeriods: per, boxAt: Date.now() }); };
// MIL's nine (away) and TB's nine; a batter row: slot in detail, h/ab, bb
const MBN = ['A. Calloway', 'B. Dunmore', 'C. Easton', 'D. Fairweather', 'E. Galvan', 'F. Hollis', 'G. Ingram', 'H. Jessup', 'I. Kettering'];
const MB = MBN.map((n, k) => P(901 + k, n, 'CF', A));
const bat = (p, tid, slot, ab, bb = 0, h = 0) => pr(p, tid, { 'h/ab': `${h}/${ab}`, r: 0, rbi: 0, tb: h, hr: 0, sb: 0, bb, so: 0 }, { detail: String(slot), position: 'CF' });
const pit = (p, tid, outs, pc, o = {}) => pr(p, tid, { ip: ipOf(outs), 'p-st': `${pc}-${Math.round(pc * 0.64)}`, h: o.h ?? 3, bb: o.bb ?? 1, k: o.k ?? 5, er: o.er ?? 1, era: o.era ?? '3.00' }, { detail: o.sp === false ? 'P' : 'SP', position: o.sp === false ? 'P' : 'SP' });
// the top of the 5th: MIL's 1–5 have been up twice, 6–9 once (14 trips: 13 outs and a walk); TB's starter 13 outs (4.1) — MIL's outs made
const milNine = () => MB.map((p, k) => (k < 5 ? bat(p, A, k + 1, k === 0 ? 1 : 2, k === 0 ? 1 : 0, k === 2 ? 1 : 0) : bat(p, A, k + 1, 1)));

// ===================================================================== 1. what a baseball reading keeps (bbk)
{
  const X = load(), d = mkD();
  const br = tryV(() => X.brief(d));
  const B = d.bbk || {}, lk = (B.lk || {})['101'];
  const st = X.pitcherStarts(mkD(), 101, gm, 'mlb'), Lh = X.leashOf(st);
  check('1a: PITCHING STAFF & PARK keeps the likely starter\'s leash on the briefing\'s data (bbk.lk) — the numbers it says: exit 93 (90–98), 6+ IP in 5 of 8, about 18.2 outs, 15.5 pitches an inning',
    typeof br === 'string' && !!lk && lk.ex === Math.round(Lh.exit) && lk.lo === 90 && lk.hi === 98 && lk.six === 5 && lk.n === 8 && lk.xo === r1(Lh.xOuts) && lk.ppi === r1(PPI) && lk.s === 'a' && lk.nm === 'J. Misiorowski', lk);
  const pa = B.pen?.a;
  check('1b: …and MIL\'s bullpen tonight (bbk.pen.a): likely out A. Uribe and T. Megill, limited J. Romero and N. Mears, rested G. Mears (2.95), T. Megill a leverage arm (his blown-save mark), whole 3.70 / available 4.48',
    !!pa && pa.out.map(x => x[0]).join() === 'A. Uribe,T. Megill' && pa.lim.map(x => x[0]).join() === 'J. Romero,N. Mears' && pa.rest.length === 1 && pa.rest[0][0] === 'G. Mears' && pa.rest[0][1] === 2.95
      && pa.lev.length === 1 && pa.lev[0][0] === 'T. Megill' && pa.lev[0][1] === 'out' && pa.whole === 3.7 && pa.avail === 4.48, pa);
  check('1c: …and the park: TB home games 7.0 runs a game, its road games 9.0 (the same as the section\'s "Runs per game" line)', Array.isArray(B.park) && B.park[0] === 7 && B.park[1] === 9 && /in TB home games 7\.0 · TB road games 9\.0/.test(String(br)), B.park);
  const K = call(X, 'bbKeepOf', d);
  check('1d: bbKeepOf → what the saved reading keeps: v 1, the leash, the pen, the park and Real\'s weather words only ("Dome 72F", "0 mph, None" — never the umpire or the stadium)',
    !!K && K.v === 1 && Array.isArray(K.lk) && K.lk.length === 1 && K.pen && K.pen.a && JSON.stringify(K.park) === '[7,9]' && JSON.stringify(K.wx) === '["Dome 72F","0 mph, None"]', K);
  check('1e: …small (under 2 KB) and nothing undefined in it', !!K && JSON.stringify(K).length < 2000 && clean(JSON.stringify(K)), K && JSON.stringify(K).length);
  check('1f: (guard) the briefing\'s own text is as before: the section\'s leash and bullpen lines are still there', /MIL J\. Misiorowski \(a key player\) — last 8 starts/.test(String(br)) && /MIL bullpen tonight/.test(String(br)));
  check('1g: run()\'s save keeps it with a baseball reading (out.bbk), outside pred', /if \(BB_SPORTS\.test\(sport\)\) \{ try \{ const bk = bbKeepOf\(data\); if \(bk\) out\.bbk = bk; \} catch/.test(SRC));
  const few = call(X, 'bbLkOf', { id: 7, name: 'X' }, 'a', { few: true }), noSide = call(X, 'bbLkOf', { id: 7, name: 'X' }, null, Lh);
  check('1h: (guard) fewer than 3 starts read, or a side not known: no leash kept', few === null && noSide === null, [few, noSide]);
  check('1i: (guard) nothing in the problem log', Object.keys(X.diag.items || {}).length === 0, Object.keys(X.diag.items || {}));
}

// ===================================================================== 2. a pitcher's prop card: his leash before the first pitch
{
  const X = load(), rec = preRec(); X.tagBets(rec.pred, NM, 'mlb'); onScreen(X, sched(), rec);
  const [kProp, , , outsProp] = rec.pred.player_props;
  const h = strip(call(X, 'bbPitHtml', kProp, rec));
  check('2a: before the first pitch, his Strikeouts card: "His leash (last 8 starts): out at ~93 pitches (90–98) · 6+ IP in 5 of 8 · about 18.2 outs"', h === 'His leash (last 8 starts): out at ~93 pitches (90–98) · 6+ IP in 5 of 8 · about 18.2 outs', h);
  const h2 = strip(call(X, 'bbPitHtml', outsProp, rec));
  check('2b: a tight leash says so: "… · leash tight (a 62-pitch last start): about 72 pitches"', /^His leash \(last 5 starts\): out at ~84 pitches \(80–88\) · 6\+ IP in 1 of 5 · about 15\.4 outs · leash tight \(a 62-pitch last start\): about 72 pitches$/.test(h2), h2);
  const row = strip(tryV(() => X.propRow(kProp)));
  check('2c: …drawn on his card (propRow), under the live line', /His leash \(last 8 starts\)/.test(row), row.slice(0, 200));
  const bt = strip(call(X, 'bbPitHtml', rec.pred.player_props[1], rec));
  check('2d: (guard) a batter\'s card has no pitcher\'s line; nor an NBA card', bt === '' && strip(call(X, 'bbPitHtml', kProp, { ...rec, sport: 'nba' })) === '', bt);
}

// ===================================================================== 3. a pitcher's prop card in play
{
  const X = load(), rec = preRec(); X.tagBets(rec.pred, NM, 'mlb');
  const kProp = rec.pred.player_props[0];
  // the bottom of the 5th: S1 61 pitches through 14 outs (3 hits, 1 walk: 18 batters)
  onScreen(X, live(5, 'Bot 5th', 2, 1), rec, [pit(S1, A, 14, 61, { h: 3, bb: 1, k: 5 }), ...milNine()]);
  const L = BBK.lk[0], ppiL = (3 * (61 + 2 * L.ppi)) / (14 + 6), xo = Math.max(1, Math.round(((93 - 61) / ppiL) * 3)); // (review of 1.67.0 (h): the way to his exit in outs)
  const h = strip(call(X, 'bbPitHtml', kProp, rec));
  check(`3a: in play: "61 pitches through 4.2 IP · 3rd time through the order (18 batters faced) · his usual exit ~93 (90–98) → about ${xo} more outs"`, h === `61 pitches through 4.2 IP · 3rd time through the order (18 batters faced) · his usual exit ~93 (90–98) → about ${xo} more outs`, h);
  onScreen(X, live(6, 'Bot 6th', 2, 1), rec, [pit(S1, A, 17, 90, { h: 4, bb: 2, k: 7 })]);
  const near = strip(call(X, 'bbPitHtml', kProp, rec));
  check('3b: 90 pitches (3 from his usual exit): "… → about 1 more out — near it"', /^90 pitches through 5\.2 IP · 3rd time through the order \(23 batters faced\) · his usual exit ~93 \(90–98\) → about 1 more out — near it$/.test(near), near);
  onScreen(X, live(7, 'Top 7th', 2, 1), rec, [pit(S1, A, 18, 99, { h: 4, bb: 2, k: 7 })]);
  check('3c: 99 pitches: "past his usual exit (~93)"', /· past his usual exit \(~93\)$/.test(strip(call(X, 'bbPitHtml', kProp, rec))), strip(call(X, 'bbPitHtml', kProp, rec)));
  onScreen(X, live(7, 'Bot 7th', 2, 1), rec, [pit(S1, A, 15, 80, { h: 4, bb: 2, k: 6 }), pit(R[0], A, 3, 14, { sp: false, h: 0, bb: 0, k: 1 })]);
  // (review of 1.67.0 (h): through his card — a line the tracker can't price in this box, Runs Allowed with no runs column on his row, says it;
  //  a line it does price, his Strikeouts, is settled by the tracker and has no second line)
  const raProp = pp('J. Misiorowski', 'Runs Allowed', 'under', '2.5', 64), pulled = strip(tryV(() => X.propRow(raProp))), kRow = strip(tryV(() => X.propRow(kProp)));
  check('3d: replaced (a reliever has pitched since), on his Runs Allowed card (propRow — the tracker can\'t price it here): "Out of the game: 80 pitches, 5.0 IP, 6 K — his numbers are final"', /Runs Allowed Under 2\.5 [^]*Out of the game: 80 pitches, 5\.0 IP, 6 K — his numbers are final/.test(pulled), pulled.slice(0, 240));
  check('3d2: …his Strikeouts card settled by the tracker alone: "out of the game — ends with 6 → lost", no second line', /Live: out of the game — ends with 6 → lost/.test(kRow) && !/Out of the game:/.test(kRow), kRow.slice(0, 240));
  onScreen(X, live(3, 'Bot 3rd', 0, 1), rec, [pit(SPOT, A, 6, 31, { h: 1, bb: 0, k: 2 })]);
  const other = strip(call(X, 'bbPitHtml', kProp, rec));
  check('3e: the reading\'s starter not in Real\'s box once his side has pitched: "Not in Real\'s box tonight — T. Spot has pitched for his side"', /^Not in Real's box tonight — T\. Spot has pitched for his side$/.test(other), other);
  const g = live(5, 'Bot 5th', 2, 1);
  onScreen(X, g, rec, [pit(S1, A, 14, 61, { h: 3, bb: 1, k: 5 })]);
  const lb = strip(tryV(() => X.propRow(kProp)));
  check('3f: …drawn on his card (propRow) in play', /61 pitches through 4\.2 IP/.test(lb), lb.slice(0, 240));
  check('3g: the Live board\'s prop cards carry it too (lbRowHtml, after the tracker\'s line; not once the line is settled)', /\$\{riskUpHtml\(t, st, rec\)\}\$\{trackHtml\(t, isProp, rec, st\)\}\$\{isProp && !st\?\.done \? bbPitHtml\(t, rec\) \+ bbPaHtml\(t, rec\) : ''\}/.test(SRC));
  onScreen(X, { ...g, status: 'closed', isClosed: true, periodName: 'Final', period: 9 }, rec, [pit(S1, A, 14, 61)]);
  check('3h: (guard) after the final: nothing', strip(call(X, 'bbPitHtml', kProp, rec)) === '');
}

// ===================================================================== 4. a batter's prop card in play: his trips to come
{
  const X = load(), rec = preRec(); X.tagBets(rec.pred, NM, 'mlb');
  const [, hits3, tb6] = rec.pred.player_props;
  // the top of the 5th: TB's starter has 13 outs (4.1); MIL 14 trips (1–5 twice, 6–9 once) — up next: the 6th spot
  onScreen(X, live(5, 'Top 5th', 2, 1), rec, [...milNine(), pit(TBSP, H, 13, 70)]);
  const outs = 13, left = 27 - outs, E = left * ((14 + (38.3 / 27) * 9) / (outs + 9));
  const exp = d0 => { let e = 0; for (let j = 0; j < 6; j++) e += Math.max(0, Math.min(1, E - d0 - 9 * j)); return r1(e); };
  const h3 = strip(call(X, 'bbPaHtml', hits3, rec)), h6 = strip(call(X, 'bbPaHtml', tb6, rec));
  check(`4a: the 3rd hitter: "Batting 3rd · 2 trips to the plate so far · 6 batters ahead of him · about ${exp(6)} more trips (MIL: 14 outs left)"`, h3 === `Batting 3rd · 2 trips to the plate so far · 6 batters ahead of him · about ${exp(6)} more trip${exp(6) === 1 ? '' : 's'} (MIL: 14 outs left)`, h3);
  check(`4b: the 6th hitter, up next: "Batting 6th · 1 trip to the plate so far · MIL's next batter up · about ${exp(0)} more trips"`, h6 === `Batting 6th · 1 trip to the plate so far · MIL's next batter up · about ${exp(0)} more trip${exp(0) === 1 ? '' : 's'} (MIL: 14 outs left)`, h6);
  const sub = [...milNine(), bat(P(990, 'J. Lorimer', 'PH', A), A, 3, 1), pit(TBSP, H, 13, 70)];
  onScreen(X, live(5, 'Top 5th', 2, 1), rec, sub);
  const ph = strip(call(X, 'bbPaHtml', hits3, rec));
  check('4c: another batter has hit in his spot (a substitution — the box doesn\'t say who came in after whom): "Batting 3rd — J. Lorimer has also hit in his spot tonight: one of them has left the game", no trips said', ph === 'Batting 3rd — J. Lorimer has also hit in his spot tonight: one of them has left the game', ph);
  onScreen(X, live(5, 'Top 5th', 2, 1), rec, [...milNine(), pit(TBSP, H, 13, 70)]);
  const row = strip(tryV(() => X.propRow(tb6))), won = strip(tryV(() => X.propRow(hits3)));
  check('4d: …drawn on his card (propRow)', /Batting 6th · 1 trip to the plate so far · MIL's next batter up/.test(row), row.slice(0, 240));
  check('4e: (guard) …but not on a card already settled (C. Easton\'s Hits Over 0.5: he has 1 — won)', /won/.test(won) && !/Batting 3rd/.test(won), won.slice(0, 240));
  check('4f: (guard) a pitcher\'s card, a game not begun, extra innings: no batter\'s line', strip(call(X, 'bbPaHtml', rec.pred.player_props[0], rec)) === ''
    && (onScreen(X, sched(), rec, milNine()), strip(call(X, 'bbPaHtml', hits3, rec)) === '') && (onScreen(X, live(10, 'Top 10th', 3, 3), rec, [...milNine(), pit(TBSP, H, 27, 110)]), strip(call(X, 'bbPaHtml', hits3, rec)) === ''));
}

// ===================================================================== 5. the bullpens on the Projections tab
{
  const X = load(), rec = preRec(); onScreen(X, sched(), rec);
  const h = strip(call(X, 'bbPenHtml', rec));
  check('5a: before the game: "Bullpens tonight … MIL — likely out: A. Uribe (12 yesterday, 15 2 days ago), T. Megill (31 yesterday) · limited: J. Romero (22 yesterday), N. Mears (22 yesterday) · rested: G. Mears (ERA 2.95) · pen ERA 3.70, available tonight 4.48 — weaker than usual"',
    /^Bullpens tonight \(as the reading read them — the last four days' pitches\) MIL — likely out: A\. Uribe \(12 yesterday, 15 2 days ago\), T\. Megill \(31 yesterday\) · limited: J\. Romero \(22 yesterday\), N\. Mears \(22 yesterday\) · rested: G\. Mears \(ERA 2\.95\) · pen ERA 3\.70, available tonight 4\.48 — weaker than usual TB — likely out: nobody · limited: K\. Kelly \(24 yesterday\) · rested: P\. Fairbanks \(ERA 2\.40\) · pen ERA 3\.20, available tonight 3\.30$/.test(h), h);
  onScreen(X, live(7, 'Bot 7th', 2, 1), rec, [pit(S1, A, 18, 92), pit(R[3], A, 2, 14, { sp: false }), pit(TBSP, H, 18, 88)]);
  const l = strip(call(X, 'bbPenHtml', rec));
  check('5b: in play, who has pitched in relief: "… · in relief tonight: G. Mears 14 pitches"', /MIL — likely out: [^]*· in relief tonight: G\. Mears 14 pitches TB — /.test(l) && !/TB — [^]*in relief tonight/.test(l), l);
  check('5c: on the Projections tab, under "who is on with no projection" (not on the half-size view)', /notProjHtml\(plList, lv, FW\) \+ \(FW \? '' : bbPenHtml\(r\)\) \+/.test(SRC));
  check('5d: (guard) another sport: nothing; no reading of the game kept bbk: nothing', strip(call(X, 'bbPenHtml', { ...rec, sport: 'nhl' })) === '' && (onScreen(X, sched(), { ...rec, bbk: undefined }), strip(call(X, 'bbPenHtml', X.cur.data)) === ''));
}

// ===================================================================== 6. the Total tile in play: the innings against the reading
{
  const X = load(), rec = preRec(); X.tagBets(rec.pred, NM, 'mlb');
  // the top of the 5th, 2-1: innings 1–4 went 0, 2, 0, 1 (2-1); the reading had 1.1 for the 1st, 4.6 for the first five and 3.8 for the last four
  const per = rows([[0, 0], [2, 0], [0, 0], [0, 1], [null, null], [null, null], [null, null], [null, null], [null, null]]);
  onScreen(X, live(5, 'Top 5th', 2, 1), rec, [], per);
  const h = strip(call(X, 'bbInnHtml', X.cur.game));
  check('6a: "By inning: 1st 0 (1.1) · first 5: 3 through the 4th (the reading\'s 4.6 for the five)" — what the reading has a figure for, never a bare inning',
    h === 'By inning: 1st 0 (1.1) · first 5: 3 through the 4th (the reading\'s 4.6 for the five)', h);
  const t = tryV(() => X.ladTot(rec));
  check('6b: …on the Total tile in play (ladTot)', !!t && !t.err && /By inning: 1st 0 \(1\.1\) · first 5: 3 through the 4th/.test(strip(t.html)), t && (t.err || strip(t.html).slice(0, 300)));
  onScreen(X, live(5, 'End 5th', 4, 1), rec, [], rows([[0, 0], [2, 0], [0, 0], [0, 1], [2, 0], [null, null], [null, null], [null, null], [null, null]]));
  const e5 = strip(call(X, 'bbInnHtml', X.cur.game));
  check('6c: at the end of the 5th the 5th counts: "By inning: 1st 0 (1.1) · first 5: 5 (the reading\'s 4.6)"', e5 === 'By inning: 1st 0 (1.1) · first 5: 5 (the reading\'s 4.6)', e5);
  onScreen(X, live(7, 'End 7th', 6, 2), rec, [], rows([[0, 0], [2, 0], [0, 0], [0, 1], [2, 0], [1, 0], [1, 1], [null, null], [null, null]]));
  const e7 = strip(call(X, 'bbInnHtml', X.cur.game));
  check('6c2: from the 6th the last four against L4: "… · innings 6–7: 3 (the reading\'s 3.8 for the last four)"', /· first 5: 5 \(the reading's 4\.6\) · innings 6–7: 3 \(the reading's 3\.8 for the last four\)$/.test(e7), e7);
  { const r9 = preRec({ pred: { ...rec.pred, period_points: INN9 } }); // (a reading that gives every inning: each one, and through the last one done)
    onScreen(X, live(5, 'Top 5th', 2, 1), r9, [], per);
    const h9 = strip(call(X, 'bbInnHtml', X.cur.game));
    check('6c3: a reading with every inning\'s row: "By inning: 1st 0 (1.1) · 2nd 2 (0.9) · 3rd 0 (0.9) · 4th 1 (0.9) — through the 4th: 3 runs, the pre-game reading had 3.8 by then (0.8 behind it) · first 5: 3 through the 4th (the reading\'s 4.6 for the five)"',
      h9 === 'By inning: 1st 0 (1.1) · 2nd 2 (0.9) · 3rd 0 (0.9) · 4th 1 (0.9) — through the 4th: 3 runs, the pre-game reading had 3.8 by then (0.8 behind it) · first 5: 3 through the 4th (the reading\'s 4.6 for the five)', h9);
    onScreen(X, live(5, 'End 5th', 4, 1), r9, [], rows([[0, 0], [2, 0], [0, 0], [0, 1], [2, 0], [null, null], [null, null], [null, null], [null, null]]));
    const e9 = strip(call(X, 'bbInnHtml', X.cur.game));
    check('6c4: …at the end of the 5th: "… 5th 2 (0.9) — through the 5th: 5 runs, the pre-game reading had 4.7 by then (0.3 ahead of it) · first 5: 5 (the reading\'s 4.6)"', /5th 2 \(0\.9\) — through the 5th: 5 runs, the pre-game reading had 4\.7 by then \(0\.3 ahead of it\) · first 5: 5 \(the reading's 4\.6\)$/.test(e9), e9); }
  onScreen(X, live(5, 'Top 5th', 1, 1), rec, [], per);
  check('6d: (guard) Real\'s rows ahead of its score (3 runs in the rows, 2 on the board): nothing', strip(call(X, 'bbInnHtml', X.cur.game)) === '');
  onScreen(X, live(1, 'Top 1st', 0, 0), rec, [], rows([[null, null]]));
  check('6e: (guard) the 1st inning: no inning done, nothing', strip(call(X, 'bbInnHtml', X.cur.game)) === '');
  X.cur.preds = { pre: null, live: rec, half: null, live2: null };
  onScreen(X, live(5, 'Top 5th', 2, 1), { ...rec, live: { away: 0, home: 0 } }, [], per); X.cur.preds.pre = { ...rec, live: { away: 0, home: 0 } };
  check('6f: (guard) only the pre-game reading\'s rows (a first look in play is not the yardstick)', strip(call(X, 'bbInnHtml', X.cur.game)) === '');
}

// ===================================================================== 7. the Winner tile in the 8th and 9th
{
  const X = load(), rec = preRec(); X.tagBets(rec.pred, NM, 'mlb');
  onScreen(X, live(9, 'Top 9th', 3, 5), rec, [pit(TBSP, H, 21, 98), pit(TBC, H, 3, 12, { sp: false })]);
  const h = strip(call(X, 'bbNinthHtml', rec, X.cur.game, 'MIL', 'TB'));
  check('7a: the top of the 9th, MIL down 2: "MIL\'s last outs, the top of the 9th: needs 2 to tie, 3 to lead · TB\'s late-inning arms: P. Fairbanks has pitched tonight (12 pitches), K. Kelly limited (24 yesterday)"',
    h === "MIL's last outs, the top of the 9th: needs 2 to tie, 3 to lead · TB's late-inning arms: P. Fairbanks has pitched tonight (12 pitches), K. Kelly limited (24 yesterday)", h);
  onScreen(X, live(9, 'Bot 9th', 4, 3), rec, []);
  const b = strip(call(X, 'bbNinthHtml', rec, X.cur.game, 'MIL', 'TB'));
  check('7b: the bottom of the 9th, TB down 1: "TB bats last, the bottom of the 9th: needs 1 to tie, 2 to win · MIL\'s late-inning arms: T. Megill likely out tonight (31 yesterday)"', b === "TB bats last, the bottom of the 9th: needs 1 to tie, 2 to win · MIL's late-inning arms: T. Megill likely out tonight (31 yesterday)", b);
  onScreen(X, live(8, 'Bot 8th', 2, 4), rec, []);
  const e8 = strip(call(X, 'bbNinthHtml', rec, X.cur.game, 'MIL', 'TB'));
  check('7c: the 8th, TB up 2: "TB up 2 in the 8th — its late-inning arms: P. Fairbanks rested, K. Kelly limited (24 yesterday)"', e8 === 'TB up 2 in the 8th — its late-inning arms: P. Fairbanks rested, K. Kelly limited (24 yesterday)', e8);
  const tile = strip(tryV(() => X.pushTile('<div class="tile"><div class="k">Winner</div><div class="v">TB</div></div>', rec, NM)));
  check('7d: …on the Winner tile in play (pushTile)', /Winner TB TB up 2 in the 8th — its late-inning arms/.test(tile), tile);
  { const r2 = preRec({ bbk: { ...BBK, pen: { ...BBK.pen, h: { ...BBK.pen.h, lev: [['P. Fairbanks', 'ok', 4, '12 yesterday']] } } } }); onScreen(X, live(8, 'Bot 8th', 2, 4), r2, []);
    const av = strip(call(X, 'bbNinthHtml', r2, X.cur.game, 'MIL', 'TB'));
    check('7e: a late arm neither out nor limited who threw lately: "P. Fairbanks available (12 yesterday)" — "rested" only with no days', av === 'TB up 2 in the 8th — its late-inning arms: P. Fairbanks available (12 yesterday)', av); }
  onScreen(X, live(9, 'Top 9th', 1, 7), rec, []);
  check('7f: (guard) a lead of 5+, the 7th, a tie: nothing', strip(call(X, 'bbNinthHtml', rec, X.cur.game, 'MIL', 'TB')) === ''
    && (onScreen(X, live(7, 'Top 7th', 2, 4), rec, []), strip(call(X, 'bbNinthHtml', rec, X.cur.game, 'MIL', 'TB')) === '') && (onScreen(X, live(9, 'Top 9th', 3, 3), rec, []), strip(call(X, 'bbNinthHtml', rec, X.cur.game, 'MIL', 'TB')) === ''));
}

// ===================================================================== 8. the weather and the park before the first pitch
{
  const X = load(), rec = preRec(); onScreen(X, sched(), rec);
  const h = strip(call(X, 'bbWxHtml', rec));
  check('8a: "Weather (Real): Dome 72F · 0 mph, None · TB home games 7.0 runs a game, its road games 9.0"', h === 'Weather (Real): Dome 72F · 0 mph, None · TB home games 7.0 runs a game, its road games 9.0', h);
  const t = strip(tryV(() => X.gameTotHtml(rec)));
  check('8b: …on the Total tile before the first pitch, under "projected" (gameTotHtml)', /projected 8\.9 Weather \(Real\): Dome 72F/.test(t), t);
  { const other = { ...rec, bbk: undefined }; onScreen(X, sched(), rec);
    check('8c: (guard) a reading that is not the game on screen\'s (another game\'s, a copy) never takes the game on screen\'s bbk', strip(call(X, 'bbWxHtml', other)) === '' && strip(call(X, 'bbPenHtml', other)) === '' && strip(call(X, 'bbPitHtml', rec.pred.player_props[0], other)) === ''); }
  check('8d: (guard) no price word; no reading of the game kept bbk: nothing', noPrice(h) && (onScreen(X, sched(), { ...rec, bbk: undefined }), strip(call(X, 'bbWxHtml', X.cur.data)) === ''));
}

// ===================================================================== 9. the stop point under a ★ baseball line, by innings
{
  const X = load(), rec = preRec(); X.tagBets(rec.pred, NM, 'mlb');
  onScreen(X, live(5, 'Top 5th', 2, 1), rec, [], rows([[0, 0], [2, 0], [0, 0], [0, 1], [null, null], [null, null], [null, null], [null, null], [null, null]]));
  const [tot, rl, tt] = rec.pred.team_picks;
  const left = call(X, 'spLeft', X.cur.game, 'mlb');
  check('9a: innings of regulation left in the top of the 5th: 4.5', left === 4.5, left);
  const s1 = strip(call(X, 'spWhole', tot, false, rec) || ''), s2 = strip(call(X, 'spWhole', rl, false, rec) || ''), s3 = strip(call(X, 'spWhole', tt, false, rec) || '');
  check('9b: the game\'s Under 10.5: "Stop point (by this reading\'s numbers): under an even chance if the game has N+ runs after the 6th · N+ after the 7th" (the runs grow toward the line)',
    /^Stop point \(by this reading's numbers\) ?: under an even chance if the game has (\d+)\+ runs after the 6th · (\d+)\+ after the 7th/.test(s1) && (() => { const m = s1.match(/(\d+)\+ runs after the 6th · (\d+)\+ after the 7th/); return m && +m[1] < +m[2] && +m[2] <= 10; })(), s1);
  check('9c: TB +1.5: "… if MIL leads by 2+ after the 6th …" (the run line\'s margin in runs)', /^Stop point \(by this reading's numbers\) ?: under an even chance if MIL leads by \d\+ after the 6th/.test(s2), s2);
  check('9d: MIL\'s team total Under 5.5: "… if MIL has N+ runs after the 6th"', /under an even chance if MIL has \d\+ runs after the 6th/.test(s3), s3);
  check('9e: (guard) no price, odds or "value" in the words; minutes never named', [s1, s2, s3].every(s => noPrice(s) && !/:00|min/.test(s)), [s1, s2, s3]);
  const ok = tryV(() => X.mbToggle(rec.at, 'T1')); tryV(() => X.mbHtml());
  for (let i = 0; i < 400 && fnOf(X, 'spRun'); i++) X.spRun();
  const mb = String(tryV(() => X.mbHtml()) || '');
  check('9f: a ★ on the game\'s Under 10.5: its stop point inside the ★ box (.mbsp.nolog) — "… runs after the 6th"', ok === true && /<div class="mbsp nolog" data-sp="[^"]+">Stop point/.test(mb) && /runs after the 6th/.test(strip(mb)), strip(mb).slice(0, 300));
  onScreen(X, live(8, 'Bot 8th', 2, 1), rec, []);
  check('9g: (guard) the bottom of the 8th (no checkpoint ahead): none; extra innings: none', !call(X, 'spWhole', tot, false, rec) && (onScreen(X, live(10, 'Top 10th', 3, 3), rec, []), call(X, 'spLeft', X.cur.game, 'mlb') == null));
  check('9h: (guard) nothing in the problem log', Object.keys(X.diag.items || {}).length === 0, Object.keys(X.diag.items || {}));
}

// ===================================================================== 10. a starter replaced adds nothing more (bbGone, in the tracker)
{
  const X = load(), rec = preRec(); X.tagBets(rec.pred, NM, 'mlb');
  const kp = rec.pred.player_props[0], hits = rec.pred.player_props[1];
  const st = box => { onScreen(X, live(6, 'Top 6th', 2, 1), rec, box); return tryV(() => X.trackPick(kp, true, rec, X.cur.game, X.cur.liveBox)); };
  const inG = st([pit(S1, A, 15, 80, { k: 6 })]), out = st([pit(S1, A, 15, 80, { k: 6 }), pit(R[0], A, 1, 9, { sp: false })]);
  check('10a: (guard) S1 still in, 6 K, needs 1 more with 3.5 innings left: the tracker still prices more to come', !!inG && inG.p > 0.5 && !inG.done, inG && [inG.p, inG.txt]);
  check('10b: replaced (a reliever has thrown since): his Strikeouts Over 6.5 ends with 6 — "out of the game — ends with 6", lost', !!out && out.p === 0 && out.done === 'lost' && /out of the game/.test(out.txt || ''), out && [out.p, out.txt, out.done]);
  const listed = st([pit(S1, A, 15, 80, { k: 6 }), pit(R[0], A, 0, 0, { sp: false })]), opener = st([pit(SPOT, A, 3, 18, { k: 1 }), pit(S1, A, 12, 61, { k: 6, sp: false })]);
  check('10c: (guard) a reliever listed with no pitch yet: still in; S1 pitching after an opener (not the game\'s starter): never called out', !!listed && listed.p > 0.5 && !listed.done && !!opener && opener.p > 0.5 && !opener.done, [listed && listed.p, opener && opener.p]);
  const two = { ...pit(S1, A, 15, 80, { k: 6 }) }, g = live(6, 'Top 6th', 2, 1), bx = [two, pit(R[0], A, 1, 9, { sp: false })];
  check('10d: (guard) a batting market on a pitcher\'s row is never "out of the game"; a reliever\'s own row never; another sport never', call(X, 'bbGone', two, bx, 'mlb', 'Hits') === null && call(X, 'bbGone', bx[1], bx, 'mlb', 'Strikeouts') === null && call(X, 'bbGone', two, bx, 'nba', 'Strikeouts') === null && call(X, 'bbGone', two, bx, 'mlb', 'Strikeouts') === 'out of the game', [call(X, 'bbGone', two, bx, 'mlb', 'Hits'), call(X, 'bbGone', two, bx, 'mlb', 'Strikeouts')]);
  check('10e: the Projections tab\'s live cells the same (projLive: gone)', /gone: final \? null : goneFor\(bx, sport, cur\.liveTeamBox(?:, g)?\) \|\| bbGone\(bx, box, sport\)/.test(SRC)); // (1.70.0 (d): goneFor's fourth argument, the game — an NHL ejection)
  onScreen(X, g, rec, [pit(S1, A, 15, 80, { k: 6 }), pit(R[0], A, 1, 9, { sp: false }), ...milNine()]);
  const h = tryV(() => X.trackPick(hits, true, rec, X.cur.game, X.cur.liveBox));
  check('10f: (guard) a batter\'s line is as before', !!h && !/out of the game/.test(h.txt || ''), h && h.txt);
}

// ===================================================================== 11. the rules
{
  const block = SRC.slice(SRC.indexOf('/* 1.67.0 (h) — baseball in the panel'), SRC.indexOf('/** (1.63.3) A tennis total on a tile says what it counts'));
  check('11a: no request, no storage, no Claude call in the display block; every shown word through esc()', block.length > 1000 && !/realGet|GM_setValue|GM_getValue|askClaude|claudeJson|fetch\(/.test(block) && /esc\(/.test(block), block.length);
  const fnTxt = n => (SRC.match(new RegExp(`function ${n}\\([\\s\\S]*?\\n  }\\n`)) || [''])[0]; // (review of 1.67.0 (h): each function read whole, and each one found)
  const F11 = ['edgeSummary', 'learnBlock', 'gradeOne', 'gradeOne0', 'withRefs'].map(n => [n, fnTxt(n)]);
  check('11b: (guard) nothing of it to Edge, the review or the learners (edgeSummary / learnBlock / gradeOne / gradeOne0 / withRefs never read bbk)', F11.every(([, f]) => f.length > 200 && !/bbk/.test(f)), F11.map(([n, f]) => `${n} ${f.length}${/bbk/.test(f) ? ' reads bbk' : ''}`));
}
done();
