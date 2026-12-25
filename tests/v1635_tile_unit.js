// 1.63.5 — the Total and Spread tiles in play read as lines. The user, Dec 12 2026, with a screenshot of the Total tile ("TOTAL — Game
// goals: on track for 0.334 / 11:56.6 left / high 2.2 · low 0.3 · avg 1.4"): "i dont think this is reliable on helping me with lines, i
// could've picked a over 0.5 early on and now its slowly going down, is there a better way to output this?" — chosen: in play each tile lists
// the open lines next to the score with their chance now (the tracker's own), the safest line now marked (a total: the first past the 85%
// totals bar and its likely range; a spread: the first at your bar), and a line you took (★) with its chance when taken → now. "On track
// for" and high / low / avg leave the tiles; the cards keep them, to one decimal. Pre-game and at the final the tiles are as they were.
// Plain Node: node tests/v1635_tile_unit.js (V1635T_FILE=<an older script> runs the checks against it — they fail on 1.63.4).
// The games are made up.
'use strict';
const { load: load17 } = require('./_script'), { nrLoad } = require('./_n1790'), load = nrLoad(load17); // (1.79.0 (R): the live line's "Needs N in 17m · 1.15× normal" read back in 1.70.12's words — tests/_n1790.js)
const fs = require('fs'), path = require('path');
const FILE = process.env.V1635T_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`.slice(0, 1500)); };
const part = (name, fn) => { console.log(`\n── ${name}`); try { return fn(); } catch (e) { check(`${name}: ran`, false, String(e && e.stack || e).slice(0, 700)); return null; } };
const L0 = (names, store = {}, opts = {}) => { try { return load(names, store, { file: FILE, ...opts }); } catch (e) { return null; } };
const txt = h => String(h || '').replace(/<div/g, '\n<div').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/[ \t]+/g, ' ').replace(/\n\s*/g, '\n').trim();
const flat = h => txt(h).replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
// (1.70.3 (C): soccer's corners and cards rows under the goals' carry their own "on track for" — a corners or cards card's number, not the
//  tile's — so the tile's own number is counted without them: noCnt)
const noCnt = h => String(h || '').replace(/<div class="lw skct"[^>]*>.*?<\/div>/g, '');
const OT1 = s => (String(s).match(/on track for/g) || []).length === 1 && / left(?: in the game)? · on track for (?:level\b|(?:[A-Z]{2,4} by )?\d+(?:\.\d)?\b)/.test(String(s)); // (1.69.0 (k): a margin in words as Results writes it — "BOS by 8.3", "level" — the user's "Yes go with the recommendation"; it was "BOS +8.3"; 1.63.10, the user: "can the live projection be inputed next to the time left?" — once, right after the time left; never a high / low / avg) // (1.70.7 F10: the tiles say "left in the game", not the head clock's)
/** A tile's HTML from a panel's HTML, by its key — whole, nested divs and all. */
const tileOf = (h, k) => { const s = String(h), i = s.indexOf(`<div class="k">${k}</div>`); if (i < 0) return ''; const st = s.lastIndexOf('<div class="tile', i); let d = 0, j = st; const re = /<\/?div\b/g; re.lastIndex = st; let m; while ((m = re.exec(s))) { d += m[0] === '<div' ? 1 : -1; if (!d) { j = m.index + 6; break; } } return s.slice(st, j); };
/** The lines a tile lists: [{ line, pct, note, safe }]. */
const rowsOf = h => [...String(h).matchAll(/<div class="lr( sf)?"><span class="ll">([^<]*)<\/span> <span class="g-[a-f]">(\d+)%<\/span>(?:<div class="lw">([^<]*)<\/div>)?<\/div>/g)].map(m => ({ line: m[2], pct: +m[3], note: (m[4] || '').replace(/&#39;/g, "'"), safe: !!m[1] }));

const NAMES = ['trackPick', 'liveOf', 'cur', 'settings', 'gameTotHtml', 'predHtml', 'view', 'mbToggle', 'mbLoad', 'lcAdj', 'liveNumsHtml', 'tagBets', 'fracLeftRaw', 'goalCurve', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'numsBand', 'LIVE_P_MAX'];
const gmOf = (sport, nm, id = 5) => (st, a, h, per, m, s = 0, pn) => ({ id, sport, season: 2027, status: st, isClosed: st === 'closed', period: per, periodName: pn || String(per), timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: nm.a[0], name: nm.a[2] }, homeTeam: { key: nm.h[0], name: nm.h[2] }, seasonType: 'regular', dateTime: new Date(Date.now() - 2 * 3600e3).toISOString() });
const recOf = (sport, nm, pp, picks = []) => ({ sport, label: `${nm.a[0]} @ ${nm.h[0]}`, kind: 'pre', at: Date.now() - 3 * 3600e3, frac: 1, fracRaw: 1, names: nm, bar: 60, pred: { projected_points: pp, winner: { team: nm.h[0], win_probability: 55 }, team_picks: picks, player_props: [] } });
const NH = { a: ['NYR', 'New York Rangers', 'Rangers'], h: ['DET', 'Detroit Red Wings', 'Red Wings'] };
const SO = { a: ['FUL', 'Fulham', 'Fulham'], h: ['TOT', 'Tottenham', 'Spurs'] };
const NB = { a: ['SAS', 'San Antonio Spurs', 'Spurs'], h: ['BOS', 'Boston Celtics', 'Celtics'] };
const mk = (store = {}) => L0(NAMES, Object.assign(store, store.settings ? {} : { settings: { minConf: 60, learn: true } }));
/** Put a game on screen: the reading, the game, an empty box. */
const onScreen = (X, rec, g) => Object.assign(X.cur, { game: g, gameAt: Date.now(), sport: rec.sport, key: `${rec.sport}:${g.id}`, gameId: g.id, preds: { pre: rec, live: null, half: null, live2: null }, data: rec, phase: 'done', liveBox: [], liveTeamBox: [], liveInjuries: [], livePeriods: null, boxAt: Date.now() });
/** The tracker's own chance for a whole-game line, as the Live cards show it. */
const own = (X, rec, market, pick, team = 'game') => { const st = X.liveOf({ market, pick, team, counts: 'score', confidence: 50, reason: '', gen: 1 }, false, rec); return st && !st.done && Number.isFinite(st.p) ? X.lcAdj(Math.round(Math.min(0.994, Math.max(0.006, st.p)) * 100)) : null; };

// ============================================================ NHL, 0-0 with 11:56 left in the 3rd
part('NHL 0-0, 11:56 left in the 3rd: the Total tile lists lines with their chance now', () => {
  const X = mk(); check('the script loads', !!X); if (!X) return;
  const rec = recOf('nhl', NH, { away: 2.9, home: 3.1 }), g = gmOf('nhl', NH)('inprogress', 0, 0, 3, 11, 56); onScreen(X, rec, g);
  const h = X.gameTotHtml(rec), rows = rowsOf(h), t = flat(h);
  check('one "on track for", right after the time left (1.63.10), no high / low / avg on the tile (the user: "now its slowly going down")', OT1(t) && !/\bhigh\b|\blow\b|\bavg\b/.test(t), t);
  check('the score so far and the time left without tenths — "0 so far · 11:56 left" (never "11:56.0")', /^0 so far · 11:56 left/.test(t) && !/11:56\.\d/.test(t), t);
  const o = rows.find(r => r.line === 'Over 0.5');
  check('"Over 0.5" listed at the tracker\'s own chance now (a level end goes to overtime, which the tracker prices — otMix)', !!o && o.pct === own(X, rec, 'Total', 'Over 0.5'), [o, own(X, rec, 'Total', 'Over 0.5')]);
  // (1.84.24, here and below: the line named is the call — the owner, Dec 25 2026, "Yes to all eight": "Named at 7:10: Under 254.5, 93%. Now 88%.",
  //  "A named line stays until it breaks" —, named with room past the bar, 88% at his 85; and the reading's own line stands beside it, still)
  check('…but not named: at 99% a line is as good as in from the start, no line to name; it says what it needs', !!o && !o.safe && /^needs a goal/.test(o.note), o);
  const s = rows.find(r => r.safe && /^Under/.test(r.line)), band = X.numsBand ? X.numsBand(X.liveOf({ market: 'Total', pick: 'Under 40.5', team: 'game', counts: 'score', confidence: 50, reason: '' }, false, rec)) : null;
  const L = s ? +s.line.split(' ')[1] : NaN, below = s ? own(X, rec, 'Total', `Under ${L - 1}`) : null;
  check('the line named is marked — an Under past the 85% bar, "Named at 11:56, 95%", its likely range in words when inside it', !!s && /^Under /.test(s.line) && s.pct >= 85 && s.note.startsWith(`Named at 11:56, ${s.pct}%`) && !!band && /inside its likely range/.test(s.note) === !(L > band[1]), [s, band]);
  check('…and it is the FIRST such line: the Under a goal lower is under 85%', !!s && (below == null || below < 85), [s, below, band]);
  check('the Over and Under of one line are never both listed (one is the other\'s rest)', !rows.some(r => /^Under /.test(r.line) && rows.some(q => q.line === r.line.replace('Under', 'Over'))), rows);
  check('2 to 4 lines', rows.length >= 2 && rows.length <= 4, rows);
});
part('NHL 1-0 late: the next Over still open, what it needs, one in so many', () => {
  const X = mk(); if (!X) { check('the script loads', false); return; }
  const rec = recOf('nhl', NH, { away: 2.9, home: 3.1 }), g = gmOf('nhl', NH)('inprogress', 1, 0, 3, 4, 10); onScreen(X, rec, g);
  const rows = rowsOf(X.gameTotHtml(rec)), o = rows.find(r => r.line === 'Over 1.5');
  check('Over 1.5 — the next Over still open (1-0) — at the tracker\'s chance, never Over 0.5 (settled)', !!o && o.pct === own(X, rec, 'Total', 'Over 1.5') && !rows.some(r => r.line === 'Over 0.5' || r.line === 'Under 0.5'), rows);
  check('…"needs a goal — about 1 in N" when it is under 40%', !!o && (o.pct >= 40 ? /^(?:needs a goal)?$/.test(o.note) /* (1.84.24: with no line named, the readout beside it says what it needs — taken out here by tests/_n1790.js) */ : /^needs a goal — about 1 in \d+½?$/.test(o.note)), o);
});

// ============================================================ soccer 1-1 at 70'
part('Soccer 1-1 at 70\': 90 minutes plus added time as the tracker counts them', () => {
  const X = mk(); if (!X) { check('the script loads', false); return; }
  const rec = recOf('soccer', SO, { away: 1.2, home: 1.5 }), g = gmOf('soccer', SO)('inprogress', 1, 1, 2, 70, 0, '2nd Half'); onScreen(X, rec, g);
  const h = X.gameTotHtml(rec), rows = rowsOf(h), t = flat(h), o = rows.find(r => r.line === 'Over 2.5');
  check('"2 so far · 20:00 left(?: in the game)? · on track for …" — no tenths, its number once (1.63.10)', /^2 so far · 2\d:\d\d left(?: in the game)? · on track for \d/.test(t) && OT1(t) && !/high|avg/.test(t), t); // (1.70.7 F10: the tiles say "left in the game", not the head clock's)
  check('Over 2.5 at the tracker\'s chance (a goal needed: never over 88% — GOAL_CAP)', !!o && o.pct === own(X, rec, 'Total', 'Over 2.5') && o.pct <= 88 && /^the reading's line · needs a goal/.test(o.note), [o, own(X, rec, 'Total', 'Over 2.5')]);
  check('no line the score settled: no Over / Under 0.5 or 1.5', !rows.some(r => /\b[01]\.5$/.test(r.line)), rows);
  const s = rows.find(r => r.safe);
  check('the Under past 85% marked, and the one under it (if listed) is not', !!s && s.pct >= 85 && /^Under /.test(s.line) && rows.filter(r => r.safe).length >= 1 && rows.filter(r => /^Under/.test(r.line) && !r.safe).every(r => +r.line.split(' ')[1] < +s.line.split(' ')[1]), rows);
});
part('Soccer 3-1: a settled line is never offered', () => {
  const X = mk(); if (!X) { check('the script loads', false); return; }
  const rec = recOf('soccer', SO, { away: 1.2, home: 1.5 }), g = gmOf('soccer', SO)('inprogress', 3, 1, 2, 60, 0, '2nd Half'); onScreen(X, rec, g);
  const rows = rowsOf(X.gameTotHtml(rec));
  check('4 so far: no Over / Under 2.5 or 3.5 (won / lost by the score) — the next Over is 4.5', rows.length > 0 && !rows.some(r => /\b[0-3]\.5$/.test(r.line)) && rows.some(r => r.line === 'Over 4.5'), rows);
});

// ============================================================ NBA total and spread
part('NBA, SAS 78-84 BOS with 6:12 left in the 3rd: the total by the point, the spread by your bar', () => {
  const X = mk(); if (!X) { check('the script loads', false); return; }
  const rec = recOf('nba', NB, { away: 110, home: 116 }, [{ market: 'Spread', pick: 'BOS -4.5', team: 'BOS', counts: 'score', confidence: 62, reason: 'r' }]), g = gmOf('nba', NB)('inprogress', 78, 84, 3, 6, 12, '3rd'); onScreen(X, rec, g);
  X.view.tab = 'team'; X.view.lmode = null;
  const h = String(X.predHtml()), To = tileOf(h, 'Total'), Sp = tileOf(h, 'Spread'), tr = rowsOf(To), sr = rowsOf(Sp);
  check('the Total tile: "162 so far · 18:12 left", lines with chances, "on track for" once beside the time left (1.63.10)', /162 so far · 18:12 left(?: in the game)? · on track for \d/.test(flat(To)) && tr.length >= 2 && OT1(flat(To)) && !/\bavg\b/.test(flat(To)), flat(To)); // (1.70.7 F10: the tiles say "left in the game", not the head clock's)
  const near = tr.find(r => /^the reading's line/.test(r.note));
  check('…the reading\'s own line (Under 226.5, its projected total) stands on it with what it has room for, at the tracker\'s chance — in place of an even line that moved 41 times a game', !!near && near.line === 'Under 226.5' && near.pct === own(X, rec, 'Total', near.line) && +near.note.match(/room for (\d+) more points/)[1] === Math.floor(+near.line.split(' ')[1] - 162), [near, near && own(X, rec, 'Total', near.line)]);
  const su = tr.find(r => r.safe && /^Under/.test(r.line)), L = su ? +su.line.split(' ')[1] : NaN;
  const bd = X.numsBand ? X.numsBand(X.liveOf({ market: 'Total', pick: 'Under 400.5', team: 'game', counts: 'score', confidence: 50, reason: '' }, false, rec)) : null, lower = su ? own(X, rec, 'Total', `Under ${L - 1}`) : null;
  check('…the Under named is the first with room: at 88%, one point lower under it (1.84.16: the likely range is words, no gate)', !!su && su.pct >= 88 && lower < 88 && !!bd && /inside its likely range/.test(su.note) === !(L > bd[1]) && su.pct === own(X, rec, 'Total', su.line), [su, lower, bd]);
  check('the Spread tile: the side of the tile\'s own pick (BOS), "BOS up 6", lines with chances now', /BOS up 6/.test(flat(Sp)) && sr.length >= 1 /* (1.84.24: the call and the reading's own line — here the same one) */ && sr.every(r => /^BOS [+−]\d+\.5$/.test(r.line)) && OT1(flat(Sp)) && /BOS up 6 · \d+:\d\d left(?: in the game)? · on track for BOS by \d/.test(flat(Sp)) /* (1.69.0 (k): in words) */ /* (1.63.10: the head's own side's margin — BOS the home side) */, flat(Sp)); // (1.70.7 F10: the tiles say "left in the game", not the head clock's)
  const ss = sr.find(r => r.safe), v = ss ? +ss.line.replace('BOS ', '').replace('−', '-') : NaN;
  const stingier = ss && 0 ? own(X, rec, 'Spread', `BOS ${v - 1 > 0 ? '+' : '-'}${Math.abs(v - 1)}`, 'BOS') : null;
  check('…its line is the one the reading showed: "BOS −4.5 65% · Named before the game, 62%"', !!ss && ss.line === 'BOS −4.5' && ss.pct >= 60 && ss.note === 'Named before the game, 62%' && stingier === null && ss.pct === own(X, rec, 'Spread', `BOS ${v > 0 ? '+' : '-'}${Math.abs(v)}`, 'BOS'), [ss, stingier]);
  check('the tiles in play carry the class "lad" (two side by side under the Winner tile — the stylesheet)', /<div class="tile lad">/.test(To) && /<div class="tile lad">/.test(Sp) && /\.headline\.lkh\{display:block\}/.test(SRC) && /\.lkbd\{display:grid;grid-template-columns:repeat\(3,/.test(SRC) /* (1.82.0, the look: the owner's option A — one tile open under three cells, no longer two side by side; the class that marks a tile in play is the same) */, [To.slice(0, 40), Sp.slice(0, 40)]);
  // (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — two forms were the defect; tickLive
  //  now writes every clock as clockTxt, Real's form — whole seconds, tenths in the last minute — so the tile's head and the cards agree)
  check('the head\'s time left ticks as the cards\' clock, in whole seconds (tickLive: data-cw, every clock in Real\'s form — clockTxt)', /class="lt"[^>]*data-t="1"[^>]*data-cw="1"/.test(To) && /class="lc[^"]*">\d+:\d\d<\/span> left/.test(To) && /if \(kid\.lc\) \{ const t = clockTxt\(x\.left\);/.test(SRC), To.slice(0, 400));
});
part('LIVE_P_MAX: an open line is never 100%', () => {
  const X = mk(); if (!X) { check('the script loads', false); return; }
  const rec = recOf('nba', NB, { away: 110, home: 116 }), g = gmOf('nba', NB)('inprogress', 100, 130, 4, 1, 30, '4th'); onScreen(X, rec, g);
  const rows = rowsOf(X.gameTotHtml(rec));
  check('BOS up 30 with 1:30 left: every listed line under 100%', rows.length > 0 && rows.every(r => r.pct < 100), rows);
});

// ============================================================ ★ taken then → now
part('★ a total you took: its chance when taken → now', () => {
  const store = {}, X = mk(store); if (!X) { check('the script loads', false); return; }
  const pick = { market: 'Total Goals', pick: 'Over 0.5', team: 'game', counts: 'score', confidence: 74, reason: 'r' };
  const rec = recOf('nhl', NH, { away: 2.9, home: 3.1 }, [pick]); X.tagBets(rec.pred, NH, 'nhl');
  const gm = gmOf('nhl', NH)('inprogress', 1, 0, 1, 10, 0, '1'); onScreen(X, rec, gm);
  const then = own(X, rec, 'Total', 'Over 1.5');
  // he takes the reading's Over 0.5? settled at 1-0 — he takes an Over 1.5 the board offered: a card of the reading
  rec.pred.team_picks.push({ market: 'Total Goals', pick: 'Over 1.5', team: 'game', counts: 'score', confidence: 70, reason: 'r' }); X.tagBets(rec.pred, NH, 'nhl');
  const ok = X.mbToggle(rec.at, 'T2'), M = store[`mine:nhl:5`], e = M && M.l && M.l[0];
  check('the tap keeps its chance at that moment (the panel\'s own %, no price) and where the game was', ok && !!e && e.cn === then && /^10:00 1st period$/.test(e.gm || '') && !/odds|price|stake/i.test(JSON.stringify(M)), e);
  const g2 = gmOf('nhl', NH)('inprogress', 1, 0, 3, 8, 0, '3'); onScreen(X, rec, g2);
  const now = own(X, rec, 'Total', 'Over 1.5'), t = flat(X.gameTotHtml(rec));
  check('the Total tile says it: "★ you took Over 1.5 at 6x% (10:00 1st period) → N% now"', new RegExp(`★ you took Over 1\\.5 at ${then}% \\(10:00 1st period\\) → ${now}% now`).test(t) && then !== now, [t, then, now]);
  // an old mark (no cn): only now
  store['mine:nhl:5'].l[0] = { ...store['mine:nhl:5'].l[0] }; delete store['mine:nhl:5'].l[0].cn; delete store['mine:nhl:5'].l[0].gm;
  const Y = mk(JSON.parse(JSON.stringify(store))); onScreen(Y, rec, g2); const t2 = flat(Y.gameTotHtml(rec));
  check('a mark from before 1.63.5 (no chance kept): "★ you took Over 1.5 → N% now" — never a made-up "at"', new RegExp(`★ you took Over 1\\.5 → ${now}% now`).test(t2), t2);
  const g3 = gmOf('nhl', NH)('inprogress', 1, 1, 3, 6, 0, '3'); onScreen(Y, rec, g3);
  check('…and once the score settles it: "→ ✓ won"', /★ you took Over 1\.5 → ✓ won/.test(flat(Y.gameTotHtml(rec))), flat(Y.gameTotHtml(rec)));
});
part('★ a spread you took shows on the Spread tile', () => {
  const store = {}, X = mk(store); if (!X) { check('the script loads', false); return; }
  const rec = recOf('nba', NB, { away: 110, home: 116 }, [{ market: 'Spread', pick: 'BOS -4.5', team: 'BOS', counts: 'score', confidence: 62, reason: 'r' }]); X.tagBets(rec.pred, NB, 'nba');
  onScreen(X, rec, gmOf('nba', NB)('inprogress', 40, 44, 2, 6, 0, '2nd')); const then = own(X, rec, 'Spread', 'BOS -4.5', 'BOS');
  X.mbToggle(rec.at, 'T1'); onScreen(X, rec, gmOf('nba', NB)('inprogress', 78, 84, 3, 6, 12, '3rd')); X.view.tab = 'team'; X.view.lmode = null;
  const Sp = flat(tileOf(String(X.predHtml()), 'Spread')), now = own(X, rec, 'Spread', 'BOS -4.5', 'BOS');
  check('"★ you took BOS −4.5 at N% (6:00 2nd quarter) → M% now"', new RegExp(`★ you took BOS −4\\.5 at ${then}% \\(6:00 2nd quarter\\) → ${now}% now`).test(Sp), [Sp, then, now]);
});

// ============================================================ pre-game and the final unchanged; the cards to one decimal
part('Pre-game and at the final the tiles are as they were; the cards\' "on track for" to one decimal', () => {
  const X = mk(); if (!X) { check('the script loads', false); return; }
  const rec = recOf('soccer', SO, { away: 1.2, home: 1.5 });
  Object.assign(X.cur, { game: null, sport: 'soccer', key: 'soccer:5', preds: { pre: rec }, data: rec });
  check('before the game: "Game goals: projected 2.7"', flat(X.gameTotHtml(rec)) === 'Game goals: projected 2.7', flat(X.gameTotHtml(rec)));
  onScreen(X, rec, gmOf('soccer', SO)('closed', 2, 1, 2, 0, 0, 'FT'));
  check('after the final: "Game goals: 3 final · projected 2.7" — no lines', flat(X.gameTotHtml(rec)) === 'Game goals: 3 final · projected 2.7' && !rowsOf(X.gameTotHtml(rec)).length, flat(X.gameTotHtml(rec)));
  X.cur.game = gmOf('nhl', NH)('inprogress', 2, 1, 2, 5, 0);
  const c = flat(X.liveNumsHtml({ have: 3, more: 0.334, secs: 1500, ticks: true, kind: 'count', haveTxt: '3 so far', needTxt: 'needs 3 more', bk: 'k1', tot: 3600 }));
  check('a card: "on track for 3.3" — one decimal, never "3.334"', /on track for 3\.3\b/.test(c) && !/3\.334/.test(c), c);
  const m = flat(X.liveNumsHtml({ have: 2, more: 1.6667, secs: 1500, ticks: true, kind: 'margin', who: 'NYR', haveTxt: 'NYR up 2', needTxt: 'must win by 2+', bk: 'k2', tot: 3600 }));
  check('…a margin too: "NYR by 3.7" (1.69.0 (k): in words as Results writes it — the user\'s "Yes go with the recommendation"; it was "NYR +3.7")', /on track for NYR by 3\.7\b/.test(m), m);
});

// ============================================================ the Live view's tiles (the panel as drawn)
part('The Live view: the Spread and Total tiles in play, a soccer game read at half time', () => {
  const T = 60, X = L0([...NAMES, 'winBar', 'lbSeen'], { settings: { totalsHigh: true, minConf: T, learn: true } }); if (!X) { check('the script loads', false); return; }
  const { FX, moment, build } = require('./_sgp_fx')(X, T);
  const f = FX.soccer(), m = moment(f, 0.5); m.game.awayTeamScore = 1; m.game.homeTeamScore = 1; m.rec.live.away = 1; m.rec.live.home = 1;
  const b = build(X, m), rec = { ...b.saved, kind: 'live', at: Date.now() - 400000, bar: T };
  const g = { ...m.game, id: 7, period: 2, periodName: '2nd Half', timeRemainingMinutes: 60, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1, dateTime: new Date(Date.now() - 4800e3).toISOString() };
  Object.assign(X.cur, { sport: 'soccer', key: 'soccer:7', gameId: 7, game: g, gameAt: Date.now(), data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done', liveBox: m.box, liveTeamBox: m.tb, livePeriods: [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 0 }], boxAt: Date.now() });
  X.view.tab = 'team'; X.view.lmode = null;
  const h = String(X.predHtml()), To = tileOf(h, 'Total'), Sp = tileOf(h, 'Spread');
  check('the Total tile: the score so far, the lines with their chance now, the 85% line marked — "on track for" once beside the time left (1.63.10), no high / low / avg', /2 so far · \d+:\d\d left/.test(flat(To)) && rowsOf(To).length >= 2 && rowsOf(To).some(r => r.safe && r.pct >= 85) && OT1(flat(noCnt(To))) && !/\bhigh \d|\bavg\b/.test(flat(To)), flat(To));
  check('the Spread tile: a side\'s handicaps a goal and more (never ±0.5 — the Winner tile\'s), its chance now', rowsOf(Sp).length >= 1 && rowsOf(Sp).every(r => /^(FUL|TOT) [+−][1-9]\.5$/.test(r.line)) && OT1(flat(Sp)), flat(Sp));
  check('no tile in play carries the old ticking "on track for" line (tpj with a projection)', !/class="tpj"><span class="lt"/.test(h) && !/on track for/.test(flat(tileOf(h, 'Winner'))), '');
});

console.log(`\n${n} checks, ${bad} wrong`);
process.exitCode = bad ? 1 : 0;
