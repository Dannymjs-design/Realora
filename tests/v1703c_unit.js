// 1.70.3 (C) — soccer's corners and cards on the Total tile in play (the user's choice from the hand-over's ideas: "Corner and card pace on
// soccer's Total tile … Corners and cards are soccer's biggest markets besides goals. The reading already projects them and Real's box
// already counts them, but nothing puts the two side by side during the game." — "Build the top three"). One row each, when Real's team box
// has the column: what Real's box has so far and each side's, where the tracker has the game's total on track for — the very number a
// "Total Corners" / "Total Cards" card shows at the same moment —, and what the reading had, the game's and each side's. Made-up fixtures
// in Real's shapes (tests/_sgp_fx.js's FUL @ TOT). Every check of new behaviour fails on 1.70.2; the "(guard)" checks hold what must not
// change, and pass on both. Its review (sections 6–9): the row on the newest reading's card — the number every corners card on screen
// shows —, one rule for a whole game's team_stats row (tsWhole: fitTeamPicks, genLines and the tile), each side above its own count in
// play, yellow cards said as yellow cards, the minute beside the count, the figure ticking as the card's; each check of it fails on the
// build before it (0195250) — RP_FILE=<that copy> — and on 1.70.2. Its second review (section 10, 7c's length names, 7d against 1.70.2): a name
// that states the game's own length ("Total Corners (90 mins)") is the whole game's, and every reader of "the whole game's row" goes by
// tsWhole — run()'s carry, trackPick0's corner duel, the card window by side, the combos' team numbers and their note, fitTeamPicks' own
// pick; each check of it fails on the build before it (64b5125). Its third review (section 11, 7c's names): the end of a range ("Corners
// 80-90 mins", "Shots (40-60 mins)", "Hits 7-9 innings") is never the game's length, college baseball's "(7 innings)" and "(90 min + extra
// time)" are not the whole game, nor is added time alone ("Corners 90+", "Corners in stoppage time"); a carried part card takes this
// reading's own pick, else its rows, of that very part; each check of it fails on the build before it (82f6a1c). Its fourth review
// (section 12): added time said to be in the count ("(90 mins plus stoppage time)") is the match, a bare "45+" is a count's rung, and a
// carried part never takes the rest of that part, its 3-way or its odd / even; each check of it fails on the build before it (62af423).
//   node tests/v1703c_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
require('./_script').always.noCnt = 1; // (1.84.62: a side's counts at their measured spread are tests/v237_spread_unit.js's; here what is compared with 1.70.2 is everything else)
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git'); // (its second review: 7d compares genLines with 1.70.2 on main)
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
// (a name the copy doesn't have is left out of the load — on 1.70.2 its checks then fail as WRONG, never as a crash)
const has = n => new RegExp(`(?:function\\s+|(?:const|let)\\s+(?:[\\w$]+\\s*=\\s*[^;]*?,\\s*)?)${n.replace(/\$/g, '\\$')}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = f => { try { return f(); } catch (e) { return { err: String(e && e.stack || e).slice(0, 400) }; } };
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const f1 = v => (Math.round(v * 10) / 10).toFixed(1);
const tiles = h => { const out = {}, re = /<div class="tile(?: [\w-]+)*"><div class="k">([^<]*)<\/div>/g, idx = []; let m; while ((m = re.exec(h))) idx.push([m[1], m.index]); idx.forEach(([k, i], j) => { out[k] = h.slice(i, j + 1 < idx.length ? idx[j + 1][1] : i + 8000); }); return out; };
const rowsOf = h => [...String(h || '').matchAll(/<div class="lw skct"[^>]*>(.*?)<\/div>/g)].map(x => strip(x[1]));
const titlesOf = h => [...String(h || '').matchAll(/<div class="lw skct" title="([^"]*)"/g)].map(x => strip(x[1]));
const onOf = st => (st && st.nums ? +st.nums.have + Math.max(0, +st.nums.more) : NaN);

// an in-game reading's team_stats rows stamped with each side's count at its moment (run()'s stampRowsAt0), from the moment's own box
const LAB = sp => ({ Threes: '3fg', Rebounds: 'reb', Corners: 'cor', 'Shots on Target': 'sot', 'Shots on Goal': 'sog', Hits: sp === 'mlb' ? 'h/ab' : 'hits', Sacks: 'sack', Strikeouts: 'k' });
function stampAt0(pred, m) {
  const L = LAB(m.sport);
  for (const x of pred.team_stats || []) {
    if (x.at0 != null || !L[x.stat]) continue;
    const id = m.f.names.a.includes(x.team) ? 1 : 2, t = (m.tb || []).find(q => q.teamId === id), v = t && t.statValues.find(q => q.label === L[x.stat]);
    if (v) x.at0 = parseFloat(v.value);
  }
}
const WANT = ['trackPick', 'liveOf', 'liveNumsHtml', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'boardSig', 'BOX_OLD',
  'socTotHtml', 'ladTot', 'socCntOf', 'socCntHtml', 'fitTeamPicks', 'namesOf', 'tsWhole'];
const SET = { settings: { totalsHigh: false, minConf: 60, learn: true } };
// the reading made at 58:30 (in-game, 0-0 → the fixture's own score at that moment), FUL @ TOT: Corners FUL 5.1 / TOT 4.7 before the game →
// at the reading 3 + 1.785 = 4.785 and 3 + 1.645 = 4.645 (9.43), Claude's "Total Corners" Over 8.5 on that number, its at0 the 6 then
const live = (X, left, more = {}, o = {}) => {
  const { FX, moment, build } = require('./_sgp_fx')(X, 60);
  const f = FX.soccer(); if (o.fx) o.fx(f);
  const m = moment(f, left), b = build(X, m);
  const rec = { ...b.saved, kind: left == null ? 'pre' : 'live', at: Date.now() - (left == null ? 7200000 : 600000), bar: 60, live: m.rec.live, ...more };
  if (left != null) stampAt0(rec.pred, m); // (the review: an in-game reading's rows carry the box at its moment — stampRowsAt0 —, each side above it)
  const g = { ...(left == null ? { id: 7, sport: 'soccer', status: 'inprogress', isClosed: false, period: 1, periodName: '1st Half', timeRemainingMinutes: 30, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'FUL' }, homeTeam: { key: 'TOT' }, seasonType: 'regular', awayTeamScore: 0, homeTeamScore: 0 } : m.game), id: 7, dateTime: new Date(Date.now() - 5400e3).toISOString() };
  const tb = m.tb || [{ teamId: 1, statValues: sv({ cor: 3, sot: 2 }) }, { teamId: 2, statValues: sv({ cor: 2, sot: 1 }) }];
  Object.assign(X.cur, { sport: 'soccer', key: 'soccer:7', gameId: 7, game: g, gameAt: Date.now(), watch: { id: 7, sport: 'soccer' }, data: rec, preds: { pre: left == null ? rec : null, live: left == null ? null : rec, half: null, live2: null }, phase: 'done',
    liveBox: m.box || [], liveTeamBox: tb, livePeriods: m.per || [], liveInjuries: [], boxAt: Date.now(), boxMom: null });
  X.view.tab = 'team'; X.view.lmode = null;
  return { rec, m, g, tb };
};
// a team box: the fixture's own columns, with those given set (and `drop` taken out)
const setBox = (tb, a, h, drop = []) => tb.map((t, i) => { const o = i ? h : a; return { teamId: t.teamId, statValues: [...t.statValues.filter(x => !(x.label in o) && !drop.includes(x.label)), ...sv(o)] }; });
const fn = n => (typeof n === 'function' ? n : () => null);

// ── 1. corners: so far, each side's, on track for — the "Total Corners" card's own number —, the reading's ────────────────────────────
{
  const X = load(WANT, SET);
  const r = T(() => {
    const { rec, tb, g } = live(X, 0.35);
    X.cur.liveTeamBox = setBox(tb, { cor: 5 }, { cor: 2 }); // (64': FUL 5 · TOT 2)
    const g2 = { ...g, timeRemainingMinutes: 64 }; X.cur.game = g2; X.cur.boxAt = Date.now();
    const s0 = JSON.stringify(X.store);
    const of = fn(X.socCntOf)(rec, g2) || [], html = fn(X.socCntHtml)(rec, g2) || '';
    const s1 = JSON.stringify(X.store);
    const card = rec.pred.team_picks.find(t => t.counts === 'corners');
    const st = X.liveOf(card, false, rec), cardTxt = strip(X.liveNumsHtml(st.nums));
    const ph = String(X.predHtml()), tot = tiles(ph).Total || '';
    return { of: of.map(x => ({ word: x.word, n: x.n, sa: x.sa, sh: x.sh, on: x.on, v: x.F && x.F.v })), rows: rowsOf(html), html, card: { pj: card.projection, at0: card.at0, pick: card.pick }, on: onOf(st), kind: st.nums.kind, cardTxt, tot, totS: strip(tot), stored: s0 !== s1, oddH: odd(html) };
  });
  const c = !r.err && r.of.find(x => x.word === 'corners');
  check(`1a: the Total tile's corners row in play — "Corners: 7 in 64' (FUL 5 · TOT 2) — on track for ${r.err ? '?' : f1(r.on)} · the reading had 9.4 (FUL 4.8 · TOT 4.6)" (the reading's team_stats: 4.785 + 4.645 at 58:30)`,
    !r.err && r.rows[0] === `Corners: 7 in 64' (FUL 5 · TOT 2) — on track for ${f1(r.on)} · the reading had 9.4 (FUL 4.8 · TOT 4.6)` && !r.oddH, r.err || r.rows);
  check('1b: …its "on track for" IS the "Total Corners" card\'s: the tracker\'s have + more for Claude\'s card (Over 8.5, at0 6, on 9.43) through liveOf, to 1e-9 — and the card draws the same figure',
    !r.err && c && r.kind === 'count' && Math.abs(c.on - r.on) < 1e-9 && r.card.pj === 9.43 && r.card.at0 === 6 && r.cardTxt.includes(`on track for ${f1(r.on)}`) && Math.abs(c.v - 9.43) < 1e-9, r.err || [c, r.on, r.card, r.cardTxt]);
  const iS = r.totS ? r.totS.indexOf('Since the in-game reading') : -1, iC = r.totS ? r.totS.indexOf("Corners: 7 in 64'") : -1, iW = r.totS ? r.totS.indexOf('Wait for the drop') : -1;
  check('1c: …drawn on the Total tile (predHtml) under the goals\' rows ("Since the in-game reading…") and before "Wait for the drop", a row of the tile\'s own kind (lw) — never .nolog',
    !r.err && iS >= 0 && iC > iS && (iW < 0 || iC > iW) && /<div class="lfx">(?:(?!<div class="lfx").)*<div class="lw skct" title="/.test(r.tot) /* (1.93.0: the tile's notes stand whole, no "▸ N more notes"; 1.70.10 (b): the context rows — the goals' and the corners' — after the lines and the plans (Wait for the drop first): the owner's "zero … buried primary numbers"; it was before Wait for the drop) */ && /<div class="lw skct" title="/.test(r.tot) && !/class="[^"]*nolog[^"]*"[^>]*>[^<]*Corners:/.test(r.tot), r.err || r.totS);
  check('1d: …and nothing is stored by drawing it (Tampermonkey\'s storage the same before and after)', !r.err && r.rows.length === 1 && !r.stored, r.err || [r.rows, r.stored]);
}

// ── 2. cards: the yellow and red columns added, as a "Total Cards" card counts them ────────────────────────────────────────────────
{
  const X = load(WANT, SET);
  const r = T(() => {
    const { rec, tb, g } = live(X, 0.35);
    const g2 = { ...g, timeRemainingMinutes: 62 }; X.cur.game = g2;
    // FUL: 2 yellows and a red, TOT 1 yellow — no Cards row in the reading
    X.cur.liveTeamBox = setBox(tb, { cor: 5, yellow: 2, red: 1 }, { cor: 2, yellow: 1, red: 0 }); X.cur.boxAt = Date.now();
    const none = fn(X.socCntHtml)(rec, g2) || '';
    // the reading's Cards: FUL 2.4 (1 at the reading), TOT 1.6 (0)
    rec.pred.team_stats.push({ stat: 'Cards', team: 'FUL', value: 2.4, at0: 1 }, { stat: 'Cards', team: 'TOT', value: 1.6, at0: 0 }); rec.at += 1;
    X.cur.liveTeamBox = setBox(tb, { cor: 5, yellow: 2, red: 1 }, { cor: 2, yellow: 1, red: 0 }); X.cur.boxAt = Date.now() + 1;
    const html = fn(X.socCntHtml)(rec, g2) || '', of = fn(X.socCntOf)(rec, g2) || [];
    // a card of the game's total of cards on another line — its own pick, the panel's own line words — priced through liveOf
    const card = { market: 'Total Cards (both sides)', pick: 'Over 5.5', team: 'game', counts: 'cards', projection: 4, at0: 1, confidence: 60, reason: '', gen: 1 };
    const st = X.liveOf(card, false, rec);
    // a box with yellows only (no red column): no cards row — the corners' stays
    X.cur.liveTeamBox = setBox(tb, { cor: 5, yellow: 2 }, { cor: 2, yellow: 1 }, ['red']); X.cur.boxAt = Date.now() + 2;
    const noRed = fn(X.socCntHtml)(rec, g2) || '';
    // a box with neither (the fixture's own): the corners' row alone
    X.cur.liveTeamBox = setBox(tb, { cor: 5 }, { cor: 2 }, ['red', 'yellow']); X.cur.boxAt = Date.now() + 3;
    const noCol = fn(X.socCntHtml)(rec, g2) || '';
    return { none: rowsOf(none), tnone: titlesOf(none), rows: rowsOf(html), on: onOf(st), of: of.map(x => ({ word: x.word, n: x.n, on: x.on })), noRed: rowsOf(noRed), noCol: rowsOf(noCol), oddH: odd(html) || odd(none) };
  });
  const cd = !r.err && r.of.find(x => x.word === 'cards');
  check('2a: cards counted as a "Total Cards" card counts them — the yellow and red columns added: FUL 2 + 1, TOT 1 → "Cards: 4 in 62\' (FUL 3 · TOT 1) — no reading projects cards (yellow + red)" (the reading has no Cards rows)',
    !r.err && r.none.length === 2 && r.none[1] === "Cards: 4 in 62' (FUL 3 · TOT 1) — no reading projects cards (yellow + red)" && !r.oddH, r.err || r.none);
  check('2b: …its title says which columns it adds and that a second yellow counts as Real\'s box writes it (a straight red is 1)',
    !r.err && /its yellow and red columns added: a straight red is 1, a second yellow counts as Real's box writes it/.test(r.tnone[1] || ''), r.err || r.tnone);
  check(`2c: with the reading's Cards (FUL 2.4 · TOT 1.6): "Cards: 4 in 62' (FUL 3 · TOT 1) — on track for ${r.err ? '?' : f1(r.on)} · the reading had 4.0 (FUL 2.4 · TOT 1.6)" — the panel's own "Total Cards (both sides)" Over 5.5 card's have + more, to 1e-9 (the line never moves a count's rest)`,
    !r.err && cd && Math.abs(cd.on - r.on) < 1e-9 && r.rows[1] === `Cards: 4 in 62' (FUL 3 · TOT 1) — on track for ${f1(r.on)} · the reading had 4.0 (FUL 2.4 · TOT 1.6)`, r.err || [r.rows, cd, r.on]);
  check('2d: a box without the red column, or without either: no cards row — the corners\' row as before',
    !r.err && r.noRed.length === 1 && r.noCol.length === 1 && /^Corners: 7 in 62' \(FUL 5 · TOT 2\)/.test(r.noRed[0]) && r.noRed[0] === r.noCol[0], r.err || [r.noRed, r.noCol]);
}

// ── 3. freshness: an old box, an all-zero box, extra time, the final ───────────────────────────────────────────────────────────────
{
  const X = load(WANT, SET);
  const r = T(() => {
    const { rec, tb, g } = live(X, 0.35);
    const B = setBox(tb, { cor: 5 }, { cor: 2 }), card = rec.pred.team_picks.find(t => t.counts === 'corners');
    const at = (gm, box, boxAt, mom) => { X.cur.game = gm; X.cur.liveTeamBox = box; X.cur.boxAt = boxAt; X.cur.boxMom = mom || null; return { rows: rowsOf(fn(X.socCntHtml)(rec, gm) || ''), of: fn(X.socCntOf)(rec, gm) || [] }; };
    const gNow = { ...g, timeRemainingMinutes: 75 }, gBox = { ...g, timeRemainingMinutes: 64 };
    const fresh = at(gNow, B, Date.now());
    // a box read 5 minutes ago (Real's box at 64', the game at 75')
    const old0 = at(gNow, setBox(tb, { cor: 5 }, { cor: 2 }), Date.now() - 5 * 60000); // (no moment kept with it: it can't be priced as at its own)
    const t5 = Date.now() - 5 * 60000, oldB = setBox(tb, { cor: 5 }, { cor: 2 });
    const old1 = at(gNow, oldB, t5, { at: t5, key: 'soccer:7', where: X.boardSig(gBox) });
    const st = X.liveOf(card, false, rec);
    const zero = at(gNow, setBox(tb, { cor: 0, sot: 0 }, { cor: 0, sot: 0 }), Date.now() + 1);
    const et = at({ ...g, period: 3, periodName: '1st Half Extra Time', timeRemainingMinutes: 95 }, setBox(tb, { cor: 5 }, { cor: 2 }), Date.now() + 2);
    const fin = at({ ...g, timeRemainingMinutes: 90, status: 'final', isClosed: true }, setBox(tb, { cor: 5 }, { cor: 2 }), Date.now() + 3);
    return { fresh: fresh.rows, old0: old0.rows, old1: old1.rows, bt: old1.of[0] && old1.of[0].bt, on1: old1.of[0] && old1.of[0].on, cardOn: onOf(st), cardBt: st.nums && st.nums.bt, cardTxt: strip(X.liveNumsHtml(st.nums)), zero: zero.rows, et: et.rows, fin: fin.rows };
  });
  check('3a: a box older than BOX_OLD with no moment of its own to price it at: no row (the same box fresh: the row)', !r.err && r.fresh.length === 1 && r.old0.length === 0, r.err || [r.fresh, r.old0]);
  check(`3b: an old box with its moment (64', the game at 75'): priced as the card is — at the box's own moment — "Corners: 7 in 64' (FUL 5 · TOT 2), as Real's box had it 5 min ago — on track for ${r.err ? '?' : f1(r.cardOn)} · the reading had 9.4 …" (the minute the box's own), the card's own number (bt 5) to 1e-9`,
    !r.err && r.bt === 5 && r.cardBt === 5 && Math.abs(r.on1 - r.cardOn) < 1e-9 && r.old1[0] === `Corners: 7 in 64' (FUL 5 · TOT 2), as Real's box had it 5 min ago — on track for ${f1(r.cardOn)} · the reading had 9.4 (FUL 4.8 · TOT 4.6)` && r.cardTxt.includes("as Real's box had it 5 min ago"), r.err || [r.old1, r.bt, r.on1, r.cardOn, r.cardBt]);
  check('3c: an all-zero box (Real has no stats for the game), extra time and the final: no row (fresh at 75\': the row)', !r.err && r.fresh.length === 1 && !r.zero.length && !r.et.length && !r.fin.length, r.err || [r.zero, r.et, r.fin]);
}

// ── 4. which reading: none projects it; the newest doesn't, an older one does; a pre-game reading in play ─────────────────────────────
{
  const X = load(WANT, SET);
  const r = T(() => {
    // the in-game reading without Corners (no row, no card of them)
    const noCor = f => { f.team_stats = f.team_stats.filter(x => x.stat !== 'Corners'); f.team_picks = f.team_picks.filter(t => t.counts !== 'corners'); };
    const L = live(X, 0.35, {}, { fx: noCor }), gL = { ...L.g, timeRemainingMinutes: 62 };
    X.cur.game = gL; X.cur.liveTeamBox = setBox(L.tb, { cor: 5 }, { cor: 2 }); X.cur.boxAt = Date.now();
    // (the fixture's box has no `cor` once its Corners are gone — setBox adds it)
    const none = rowsOf(fn(X.socCntHtml)(L.rec, gL) || '');
    // a pre-game reading of the same game, with Corners FUL 5.1 · TOT 4.7 (Claude's "Total Corners" on 9.8)
    const X2 = load(WANT, SET);
    const P = live(X2, null), recP = P.rec, cardP = recP.pred.team_picks.find(t => t.counts === 'corners');
    const gP = { ...P.g }; X2.cur.game = gP; X2.cur.liveTeamBox = setBox(P.tb, { cor: 3 }, { cor: 2 }); X2.cur.boxAt = Date.now();
    const preOnly = rowsOf(fn(X2.socCntHtml)(recP, gP) || ''), stP = X2.liveOf(cardP, false, recP), onP = onOf(stP), ofP = fn(X2.socCntOf)(recP, gP) || [];
    // …and then an in-game reading at 25' without Corners: the newest has none, the pre-game one is named
    const X3 = load(WANT, SET);
    const Q = live(X3, null), recQ = Q.rec, cardQ = recQ.pred.team_picks.find(t => t.counts === 'corners');
    const { moment, build } = require('./_sgp_fx')(X3, 60);
    const { FX } = require('./_sgp_fx')(X3, 60), fL = FX.soccer(); noCor(fL);
    const mL = moment(fL, 1 - 25 / 90), bL = build(X3, mL);
    const recL = { ...bL.saved, kind: 'live', at: Date.now() - 300000, bar: 60, live: mL.rec.live };
    const gQ = { ...Q.g }; Object.assign(X3.cur, { game: gQ, data: recL, preds: { pre: recQ, live: recL, half: null, live2: null }, liveTeamBox: setBox(Q.tb, { cor: 3 }, { cor: 2 }), liveBox: [], boxAt: Date.now(), boxMom: null, key: 'soccer:7' });
    const named = rowsOf(fn(X3.socCntHtml)(recL, gQ) || ''), stQ = X3.liveOf(cardQ, false, recQ), onQ = onOf(stQ);
    return { none, preOnly, onP, ofP: ofP.map(x => x.on), named, onQ, pj: cardP.projection };
  });
  check('4a: no reading projects corners: so far and each side\'s alone — "Corners: 7 in 62\' (FUL 5 · TOT 2) — no reading projects corners"', !r.err && r.none[0] === "Corners: 7 in 62' (FUL 5 · TOT 2) — no reading projects corners", r.err || r.none);
  check(`4b: a pre-game reading in play (30', 3 · 2): "Corners: 5 in 30' (FUL 3 · TOT 2) — on track for ${r.err ? '?' : f1(r.onP)} · the reading had 9.8 (FUL 5.1 · TOT 4.7)" — its "Total Corners" card's own number`,
    !r.err && r.pj === 9.8 && Math.abs(r.ofP[0] - r.onP) < 1e-9 && r.preOnly[0] === `Corners: 5 in 30' (FUL 3 · TOT 2) — on track for ${f1(r.onP)} · the reading had 9.8 (FUL 5.1 · TOT 4.7)`, r.err || [r.preOnly, r.ofP, r.onP]);
  check(`4c: the newest reading (in-game, 25') has no Corners: the Pre-game reading's are used and named — "… — on track for ${r.err ? '?' : f1(r.onQ)} · the Pre-game reading had 9.8 (FUL 5.1 · TOT 4.7)"`,
    !r.err && r.named[0] === `Corners: 5 in 30' (FUL 3 · TOT 2) — on track for ${f1(r.onQ)} · the Pre-game reading had 9.8 (FUL 5.1 · TOT 4.7)`, r.err || r.named);
}

{
  // rows that aren't the game's count: a part ("1st Half Corners"), booking points (TEAM_STATS reads them as cards), a handicap
  const X = load(WANT, SET);
  const r = T(() => {
    const swap = f => { f.team_stats = [...f.team_stats.filter(x => x.stat !== 'Corners'), { stat: '1st Half Corners', team: 'FUL', value: 2.6 }, { stat: '1st Half Corners', team: 'TOT', value: 2.3 },
      { stat: 'Booking Points', team: 'FUL', value: 25 }, { stat: 'Booking Points', team: 'TOT', value: 20 }, { stat: 'Corner Handicap', team: 'FUL', value: 1.5 }, { stat: 'Corner Handicap', team: 'TOT', value: 1 }];
      f.team_picks = f.team_picks.filter(t => t.counts !== 'corners'); };
    const L = live(X, 0.35, {}, { fx: swap }), gL = { ...L.g, timeRemainingMinutes: 62 };
    X.cur.game = gL; X.cur.liveTeamBox = setBox(L.tb, { cor: 5, yellow: 2, red: 0 }, { cor: 2, yellow: 1, red: 0 }); X.cur.boxAt = Date.now();
    return { rows: rowsOf(fn(X.socCntHtml)(L.rec, gL) || '') };
  });
  check('4d: a part\'s rows (1st Half Corners), booking points and a handicap are no projection of the game\'s count: "— no reading projects corners" / "cards"',
    !r.err && r.rows[0] === "Corners: 7 in 62' (FUL 5 · TOT 2) — no reading projects corners" && r.rows[1] === "Cards: 3 in 62' (FUL 2 · TOT 1) — no reading projects cards (yellow + red)", r.err || r.rows);
}

// ── 5. the source: ladTot's pieces the older tests read, nothing asked or stored, never a price; the goals' rows as they were ───────────
{
  const lt = (/\n  function ladTot\(r\) \{[\s\S]*?\n  \}\n/.exec(SRC) || [''])[0];
  check('5a: (guard) ladTot keeps `${nhlTileHtml(rl)}${hkTotHtml(rl)}`, its HOOPS line and its FOULG line as written',
    lt.includes('${nhlTileHtml(rl)}${hkTotHtml(rl)}') && lt.includes('if (HOOPS.has(sp)) drop = `${hbTotHtml(rl, g, sp)}${drop}`;') && lt.includes('if (FOULG[sp]) drop = `${foulGHtml(rl, g, sp)}${drop}`;'), lt.length);
  check('5b: ladTot draws the rows after the goals\' — `${socTotHtml(rl, g)}${socCntHtml(rl, g, …the head ticks)}${drop}`', lt.includes('if (sp === \'soccer\') drop = `${socTotHtml(rl, g)}${socCntHtml(rl, g, !!(n.ticks && Number.isFinite(+n.secs)))}${drop}`;'), lt.length);
  const blk = (/\/\* 1\.70\.3 \(C\) — soccer's corners and cards[\s\S]*?\n  \/\*\* The Total tile in play → \{ html, safe \}/.exec(SRC) || [''])[0], code = blk.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  const bad = ['realGet', 'bgGet', 'askClaude', 'claudeJson', 'edgeSend', 'gs(', 'gsOk(', 'GM_setValue', 'GM_xmlhttpRequest', 'fetch(', 'note(', 'noteOnce(', 'pjSee(', 'trdPSee(', 'liveOf(', 'alertSend'].filter(w => code.includes(w));
  check('5c: the block asks nothing and keeps nothing — no request, no Claude call, no storage, no problem log; the card\'s own look (liveOf / pjSee) left to the card',
    blk.length > 2000 && /function socCntHtml\(/.test(code) && !bad.length, bad.length ? bad : blk.length);
  const X = load(WANT, SET);
  const r = T(() => {
    const { rec, tb, g } = live(X, 0.35);
    const g2 = { ...g, timeRemainingMinutes: 64 }; X.cur.game = g2;
    X.cur.liveTeamBox = setBox(tb, { cor: 5, yellow: 2, red: 1 }, { cor: 2, yellow: 1, red: 0 }); X.cur.boxAt = Date.now();
    const cnt = fn(X.socCntHtml)(rec, g2) || '';
    // (the cards stay as they are: a red card moves the goals model itself — RED_CARD —, so only the corners column comes and goes)
    X.cur.liveTeamBox = setBox(tb, { cor: 5 }, { cor: 2 }); X.cur.boxAt = Date.now() + 1;
    const with1 = X.ladTot(rec);
    X.cur.liveTeamBox = setBox(tb, {}, {}, ['cor']); X.cur.boxAt = Date.now() + 2;
    const without = X.ladTot(rec);
    return { w: with1 && with1.html, wo: without && without.html, cnt, ws: with1 && with1.safe, wos: without && without.safe };
  });
  const words = r.err ? '' : `${strip(r.cnt)} ${(r.cnt.match(/title="[^"]*"/g) || []).join(' ')}`;
  check('5d: the rows say no price, odds, value or edge', !r.err && rowsOf(r.cnt).length === 2 && !/\bodds\b|\bprices?\b|\bpriced\b|\bvalue\b|\bedge\b|\$/i.test(words), r.err || words);
  check('5e: (guard) the Total tile\'s goals lines are as they were — the tile without the corners column is the tile with it, less its row',
    !r.err && r.w && r.wo && r.w.replace(/<div class="lw skct"[^>]*>.*?<\/div>/g, '').replace(/▸ \d+ more notes?/, '▸ N more') === r.wo.replace(/▸ \d+ more notes?/, '▸ N more') /* (1.70.10 (b): the fold's count says one row fewer; 1.84.16: 2 notes or 1 here, the tile having one row of its own fewer) */ && JSON.stringify(r.ws) === JSON.stringify(r.wos), r.err || [r.w && r.w.length, r.wo && r.wo.length]);
}
// ── 6. (its review, 1) the row on the newest reading's card — the number every corners card on screen shows ──────────────────────────
const lpOf = h => { const m = /<b class="lp[^"]*"[^>]*>([^<]*)<\/b>/.exec(String(h || '')); return m ? m[1] : null; };
const rowHtml = (h, i) => ([...String(h || '').matchAll(/<div class="lw skct"[^>]*>(.*?)<\/div>/g)][i] || [])[1] || '';
const ltData = h => { const m = /<span class="lt"([^>]*)>/.exec(String(h || '')); if (!m) return null; const o = {}; for (const [, k, v] of m[1].matchAll(/data-([\w-]+)="([^"]*)"/g)) o[k] = v; return o; };
// the newest reading made in play at `mins` of the 1st half (the fixture's own moment), with `fx` on its fixture and `edit` on what it saved
const newer = (X, P, mins, fx, edit) => {
  const { FX, moment, build } = require('./_sgp_fx')(X, 60);
  const fL = FX.soccer(); if (fx) fx(fL);
  const mL = moment(fL, 1 - mins / 90), bL = build(X, mL);
  const recL = { ...bL.saved, kind: 'live', at: Date.now() - 300000, bar: 60, live: mL.rec.live };
  if (edit) edit(recL);
  return recL;
};
{
  // p7: the newest (in-game, 40') has Claude's "Total Corners" card (on 12.0, at0 5) but no Corners rows; the Pre-game reading has both
  const X = load(WANT, SET);
  const r = T(() => {
    const P = live(X, null), recP = P.rec;
    const recL = newer(X, P, 40, f => { f.team_stats = f.team_stats.filter(x => x.stat !== 'Corners'); }, R => { const c = R.pred.team_picks.find(t => t.counts === 'corners'); c.projection = 12.0; c.at0 = 5; });
    const gQ = { ...P.g, period: 1, periodName: '1st Half', timeRemainingMinutes: 42, timeRemainingSeconds: 0 };
    Object.assign(X.cur, { game: gQ, data: recL, preds: { pre: recP, live: recL, half: null, live2: null }, liveTeamBox: setBox(P.tb, { cor: 4, yellow: 1, red: 0 }, { cor: 3, yellow: 0, red: 0 }), liveBox: [], boxAt: Date.now(), boxMom: null, key: 'soccer:7' });
    const cL = X.liveOf(recL.pred.team_picks.find(t => t.counts === 'corners'), false, recL), cP = X.liveOf(recP.pred.team_picks.find(t => t.counts === 'corners'), false, recP);
    const hL = X.liveNumsHtml(cL.nums), hP = X.liveNumsHtml(cP.nums), h = fn(X.socCntHtml)(recL, gQ, true) || '';
    return { rows: rowsOf(h), lpL: lpOf(hL), lpP: lpOf(hP), lpT: lpOf(rowHtml(h, 0)), byP: !!cP.by };
  });
  check(`6a: the newest reading's card without its rows (p7): "Corners: 7 in 42' (FUL 4 · TOT 3) — on track for ${r.err ? '?' : r.lpL} · the reading's card had 12.0" — the figure the newest's card and the Pre-game card (priced by it) both show`,
    !r.err && r.lpL && r.lpL === r.lpP && r.byP && r.lpT === r.lpL && r.rows[0] === `Corners: 7 in 42' (FUL 4 · TOT 3) — on track for ${r.lpL} · the reading's card had 12.0`, r.err || r);
}
{
  // p8: the newest (in-game, 50') has rows of the rest of the game (FUL 2.0 at0 4 · TOT 1.5 at0 3) and its card on 3.5 (at0 7)
  const X = load(WANT, SET);
  const r = T(() => {
    const P = live(X, null), recP = P.rec;
    const recL = newer(X, P, 50, null, R => { let k = 0; for (const x of R.pred.team_stats) if (x.stat === 'Corners') { x.value = k ? 1.5 : 2.0; x.at0 = k ? 3 : 4; k++; } const c = R.pred.team_picks.find(t => t.counts === 'corners'); c.projection = 3.5; c.at0 = 7; });
    const gQ = { ...P.g, period: 2, periodName: '2nd Half', timeRemainingMinutes: 55, timeRemainingSeconds: 0 };
    Object.assign(X.cur, { game: gQ, data: recL, preds: { pre: recP, live: recL, half: null, live2: null }, liveTeamBox: setBox(P.tb, { cor: 4, yellow: 1, red: 0 }, { cor: 3, yellow: 0, red: 0 }), liveBox: [], boxAt: Date.now(), boxMom: null, key: 'soccer:7' });
    const cL = X.liveOf(recL.pred.team_picks.find(t => t.counts === 'corners'), false, recL), cP = X.liveOf(recP.pred.team_picks.find(t => t.counts === 'corners'), false, recP);
    const hL = X.liveNumsHtml(cL.nums), hP = X.liveNumsHtml(cP.nums), h = fn(X.socCntHtml)(recL, gQ, true) || '';
    return { rows: rowsOf(h), lpL: lpOf(hL), lpP: lpOf(hP), lpT: lpOf(rowHtml(h, 0)) };
  });
  check(`6b: the newest reading's rows of the rest of the game and its card on them (p8): "Corners: 7 in 55' (FUL 4 · TOT 3) — on track for ${r.err ? '?' : r.lpL} · the reading's card had 10.5" (7 then + 3.5) — the figure both cards show`,
    !r.err && r.lpL && r.lpL === r.lpP && r.lpT === r.lpL && r.rows[0] === `Corners: 7 in 55' (FUL 4 · TOT 3) — on track for ${r.lpL} · the reading's card had 10.5`, r.err || r);
}

// ── 7. (its review, 2 and 5) one rule for the whole game's row: tsWhole — fitTeamPicks, genLines, the tile ────────────────────────────
// (its second review, 1) names that state the game's own length — the whole game's; another length or a stretch of it — never
// (its third review, 1) the end of a range — never the game's length
const LEN_END = [['soccer', 'Cards 80-90 mins'], ['soccer', "Cards 80-90'"], ['soccer', 'Corners 75 - 90 minutes'], ['soccer', "Corners 60-90'"], ['soccer', 'Corners 46-90 mins'], ['soccer', 'Corners 30-90 mins'],
  ['soccer', 'Corners 61 to 90 mins'], ['soccer', 'Corners from 80 to 90 mins'], ['soccer', 'Corners between 80 and 90 minutes'], ['nhl', 'Shots 40-60 min'], ['nhl', 'Shots (40-60 mins)'], ['nfl', 'Touchdowns 45-60 min'],
  ['nba', 'Rebounds 36-48 min'], ['wnba', 'Rebounds 30-40 min'], ['wnba', 'Rebounds 20-40 min'], ['ncaam', 'Rebounds 30-40 min'], ['ncaaw', 'Rebounds 20-40 min'], ['mlb', 'Hits 7-9 innings'], ['ncaabb', 'Hits 7-9 innings']];
// (its third review, 2 and 4) college baseball's "(7 innings)" and the 90 minutes with extra time — and, as cautious, the 90 by a word before it
const LEN_EXTRA = [['ncaabb', 'Hits (7 innings)'], ['soccer', 'Corners (90 min + extra time)'], ['soccer', 'Corners in the first 90 minutes'], ['soccer', "Corners until 90'"], ['soccer', "Corners by 90'"], ['nhl', 'Shots (60 min + OT)']];
// (its third review, 5) added time alone, and a minute by its order
const LEN_ADD = [['soccer', 'Corners 90+'], ['soccer', 'Corners in stoppage time'], ['soccer', 'Corners (stoppage time)'], ['soccer', 'Corners in added time'], ['soccer', 'Corners 45+ mins'], ['soccer', "Corners 90'+"],
  ['soccer', 'Corners — 80th to 90th minute']];
// (its fourth review, 1 and 2) added time said to be in the count, and a count's rung "45+" — the whole game's
const LEN_IN = [['soccer', 'Corners (incl. all stoppage time)'], ['soccer', 'Corners including any stoppage time'], ['soccer', 'Corners (90 mins plus stoppage time)'], ['soccer', 'Corners (90 mins with stoppage time)'],
  ['soccer', 'Corners (90 mins inclusive of stoppage time)'], ['soccer', 'Corners - stoppage time included'], ['soccer', 'Corners w/ stoppage time']];
const LEN_RUNG = [['soccer', 'Tackles 45+'], ['soccer', 'Total Tackles 45+']];
// …and still not: a window running into added time, the 1st half's added time by its minute
const LEN_ADD2 = [['soccer', "Corners between 85' and stoppage time"], ['soccer', "Corners 85' to stoppage time"], ['soccer', 'Corners from 85 mins incl. stoppage time'], ['soccer', 'Corners 80-90 (incl. stoppage time)'],
  ['soccer', "Corners 45'+"], ['soccer', 'Corners 45 min +'], ['soccer', 'Corners 45+2'], ['soccer', 'Corners 45 + 2'], ['soccer', 'Corners 45+ mins'], ['soccer', 'Corners 90+'], ['soccer', "Corners 90'+"]];
const LEN_YES = [['soccer', 'Corners (90 mins)'], ['soccer', 'Corners - 90 Minutes'], ['soccer', 'Corners in 90 minutes'], ['soccer', "Corners 90'"], ['soccer', 'Corners, 90 mins'], ['soccer', 'Shots On Target (90 mins)'],
  ['soccer', 'Cards (90 min + stoppage)'], ['soccer', 'Cards 0-90'], ['soccer', 'Total Corners (90 mins) Over 8.5'], ['nba', 'Rebounds (48 min)'], ['nba', 'Threes in 48 minutes'], ['wnba', 'Threes in 40 minutes'], ['ncaam', 'Rebounds (40 min)'],
  ['nhl', 'Shots on Goal (60 min)'], ['nhl', '60 Minute Shots'], ['nhl', 'Hits (60 minutes)'], ['nfl', 'Touchdowns (60 minutes)'], ['ncaaf', 'Sacks (60 minutes)'], ['mlb', 'Hits (9 innings)'], ['ncaabb', 'Hits (9 innings)'],
  // (its third review: the match with its added time is the whole game's; a line before the length is no range)
  ['soccer', 'Total Corners 9.5 (90 mins incl. stoppage)'], ['soccer', 'Cards (90 mins incl. stoppage time)'], ['soccer', 'Corners (90 min + injury time)'], ['soccer', 'Corners 0 - 90 mins'], ['soccer', 'Total Corners 9.5 - 90 mins'],
  ...LEN_IN, ...LEN_RUNG];
const LEN_NOT = [['soccer', 'Corners (45 mins)'], ['soccer', 'Corners after 90 mins'], ['soccer', 'Corners first 90 minutes'], ['soccer', 'Corners 80-90'], ['soccer', '1st Half Corners (90 mins)'], ['soccer', 'Corners Conceded (90 mins)'],
  ['soccer', 'Corners 0-10 min (90 mins)'], ['nba', 'Rebounds (40 min)'], ['wnba', 'Threes in 48 minutes'], ['nhl', 'Shots (90 mins)'], ['nhl', 'Shots 1st Period'], ['mlb', 'Hits 1st 5 Innings'], ['mlb', 'First 5 Innings Hits'],
  ['mlb', 'Hits (7 innings)'], ['ncaabb', 'First 7 Innings Hits'], ...LEN_END, ...LEN_EXTRA, ...LEN_ADD, ...LEN_ADD2];
{
  const X = load(WANT, SET);
  const WIN = ['1st Half Corners', 'Corners in the first 10 minutes', 'Corners 0-10 min', 'Last 15 minutes corners', 'Corners after 75', 'Corners Conceded'];
  const r = T(() => {
    const { FX, moment } = require('./_sgp_fx')(X, 60);
    const out = {};
    for (const w of WIN) {
      const f = FX.soccer(), c = f.team_stats.filter(x => x.stat === 'Corners');
      f.team_stats = [...c.map(x => ({ ...x, stat: w, value: +(x.value * 0.4).toFixed(1) })), ...f.team_stats];
      const m = moment(f, null), pr = JSON.parse(JSON.stringify(m.pred)), card = pr.team_picks.find(t => t.counts === 'corners');
      card.projection = 10.0;
      X.fitTeamPicks(pr, X.namesOf(m.rec), 'soccer');
      out[w] = card.projection;
    }
    return out;
  });
  check('7a: fitTeamPicks fits "Total Corners Over 8.5" to the whole game\'s rows (5.1 + 4.7 = 9.8) when a part\'s rows come first — "1st Half Corners" (p9: 4.4 before)',
    !r.err && r['1st Half Corners'] === 9.8, r.err || r);
  check('7b: …and when a window of minutes\' or what a side conceded comes first ("Corners in the first 10 minutes", "Corners 0-10 min", "Last 15 minutes corners", "Corners after 75", "Corners Conceded"): 9.8 each',
    !r.err && WIN.slice(1).every(w => r[w] === 9.8), r.err || r);
}
{
  const X = load(WANT, SET);
  const NOT = [['soccer', '1st Half Corners'], ['soccer', 'Corners in the first 10 minutes'], ['soccer', 'Corners 0-10 min'], ['soccer', 'Last 15 minutes corners'], ['soccer', 'Corners after 75'], ['soccer', "Corners 75'"],
    ['soccer', 'Corners Conceded'], ['nhl', 'Shots Against'], ['mlb', 'Hits Allowed'], ['soccer', 'Booking Points'], ['soccer', 'Corner Handicap'], ['soccer', 'Rest of Game Corners'], ['soccer', 'Corners Remaining'], ['soccer', 'Most Corners'], ['soccer', 'Race to 5 Corners'], ['nba', '1st Quarter Rebounds'], ['nhl', '2nd Period Shots on Goal']];
  const YES = [['soccer', 'Corners'], ['soccer', 'Cards'], ['soccer', 'Yellow Cards'], ['soccer', 'Shots on Target'], ['soccer', 'Shots'], ['soccer', 'Fouls'], ['nba', 'Points in the Paint'], ['nba', 'Fast Break Points'], ['nba', 'Bench Points'], ['nba', 'Second Chance Points'], ['nba', 'Points off Turnovers'], ['nba', 'Rebounds'], ['nba', 'Threes'], ['nba', 'Offensive Rebounds'],
    ['nhl', 'Penalty Minutes'], ['nhl', 'Power Play Goals'], ['nhl', 'Faceoffs Won'], ['nhl', 'Blocked Shots'], ['nhl', 'Shots on Goal'], ['nhl', 'Hits'], ['nfl', 'First Downs'], ['nfl', 'Total Yards'], ['nfl', 'Third Down Conversions'], ['nfl', '2-Point Conversions'], ['nfl', 'Field Goals'], ['nfl', 'Sacks'], ['nfl', 'Penalty Yards'],
    ['mlb', 'Strikeouts'], ['mlb', 'Home Runs'], ['mlb', 'Hits + Runs + Errors'], ['mlb', 'Hits'], ['mlb', 'Walks'],
    // (its second review: a name that states the game's own length is the whole game's — Real's soccer wording "Total Corners (90 mins)")
    ...LEN_YES];
  NOT.push(...LEN_NOT);
  const r = T(() => ({ not: NOT.filter(([sp, n]) => X.tsWhole(n, sp) !== false), yes: YES.filter(([sp, n]) => X.tsWhole(n, sp) !== true) }));
  check('7c: tsWhole — no part, window of minutes, "first / last N", "after N", conceded / against / allowed, booking points, handicap, rest of the game, "most" or race is the whole game\'s row; every ordinary row is (basketball\'s "Points in the Paint", "Bench Points", hockey\'s "Penalty Minutes", football\'s "First Downs", "2-Point Conversions") — and so is a name that states the game\'s own length ("Corners (90 mins)", "Cards 0-90", "Rebounds (48 min)", "60 Minute Shots", "Hits (9 innings)"…), another length or a stretch of it never ("Corners 0-10 min", "Corners (45 mins)", "Rebounds (40 min)" in the NBA, "First 7 Innings Hits" in college)',
    !r.err && !r.not.length && !r.yes.length, r.err || r);
}
{
  // genLines' team lines: the same as 1.70.2's (no rule) for every ordinary row — and for the rows named with the game's own length, renamed
  // in as each count's only rows (its second review: the rule's own copy without TS_NOT couldn't see "Corners (90 mins)" refused) —, changed
  // only where a part's, a window's or a conceded row stood before the whole game's
  const BASE = gitShow('5d23c56');
  const GW = ['genLines', 'genPred', 'tagBets', 'supportOf', 'trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings'];
  const MORE = { nba: ['Points in the Paint', 'Fast Break Points', 'Bench Points', 'Offensive Rebounds', 'Turnovers', 'Steals', 'Blocks'], nhl: ['Power Play Goals', 'Penalty Minutes', 'Faceoffs Won', 'Blocked Shots', 'Takeaways', 'Hits'],
    nfl: ['First Downs', 'Total Yards', 'Penalties', 'Penalty Yards', 'Field Goals', 'Touchdowns', 'Interceptions'], mlb: ['Runs', 'Home Runs', 'Walks', 'Stolen Bases', 'Errors', 'Hits + Runs + Errors'], soccer: ['Yellow Cards', 'Cards', 'Fouls', 'Offsides', 'Shots', 'Tackles', 'Saves'] };
  const REN = { soccer: { Corners: 'Corners (90 mins)', 'Shots on Target': 'Shots On Target (90 mins)', Cards: 'Cards (90 min + stoppage)', Fouls: 'Fouls 0-90', Shots: "Shots 90'", 'Yellow Cards': 'Yellow Cards - 90 Minutes' },
    nba: { Rebounds: 'Rebounds (48 min)', Threes: 'Threes in 48 minutes', Steals: 'Steals, 48 mins' }, nhl: { 'Shots on Goal': 'Shots on Goal (60 min)', Hits: 'Hits (60 minutes)', 'Blocked Shots': '60 Minute Blocked Shots' },
    nfl: { Touchdowns: 'Touchdowns (60 minutes)', Sacks: 'Sacks (60 min)', 'First Downs': 'First Downs in 60 minutes' }, mlb: { Hits: 'Hits (9 innings)', Strikeouts: 'Strikeouts (9 innings)', Walks: 'Walks (9 innings)' } };
  // (its fourth review: one load of each build for all 42 runs — the same lines to the digit as a load a run, in a tenth of the time)
  const XS = new Map(), xOf = src => { if (!XS.has(src)) XS.set(src, load0(GW.filter(n => has(n)), { settings: { totalsHigh: false, minConf: 60, learn: true } }, { src: require('./_xs').noMarK(require('./_fbc').noFb(require('./_soc').noSoc(src))) /* (soccer's own clock aside: a side's corners in play move by it; football's too: a side's points) */ })); return XS.get(src); };
  const genTeam = (src, sport, left, add, ren) => {
    const X = xOf(src);
    const fx = require('./_sgp_fx')(X, 60), f = fx.FX[sport](); if (add) add(f);
    const m = fx.moment(f, left); if (left != null) stampAt0(m.pred, m);
    if (ren) for (const x of m.pred.team_stats || []) if (ren[x.stat]) x.stat = ren[x.stat];
    fx.lend(X, m);
    const { pred, rec, game } = m, names = rec.names;
    X.tagBets(pred, names, sport);
    const gen = X.genLines(pred, { sport, names, live: rec.live, T: 60, fracRaw: rec.fracRaw, support: (t, p, a) => X.supportOf(t, p, a, rec, game, m.box), track: (t, p) => X.trackPick(t, p, rec, game, m.box) });
    return ((gen && gen.team) || []).map(t => [t.market, t.pick, t.projection, t.confidence, t.alt_pick, t.alt_confidence, t.at0]);
  };
  const r = BASE == null ? null : T(() => {
    const diff = [], n = { pre: 0, live: 0, ren: 0 }, renMoved = [];
    for (const sp of ['nba', 'soccer', 'nhl', 'nfl', 'mlb']) {
      const add = f => { const [A, H] = [f.names.a[0], f.names.h[0]]; MORE[sp].forEach((st, i) => f.team_stats.push({ stat: st, team: A, value: 3 + i * 1.3 }, { stat: st, team: H, value: 2.6 + i * 1.1 })); };
      const a = genTeam(SRC, sp, null, add), b = genTeam(BASE, sp, null, add); n.pre += a.length; if (JSON.stringify(a) !== JSON.stringify(b)) diff.push([sp, 'pre', a.length, b.length]);
      const c = genTeam(SRC, sp, 0.5), d = genTeam(BASE, sp, 0.5); n.live += c.length; if (JSON.stringify(c) !== JSON.stringify(d)) diff.push([sp, 'live', c.length, d.length]);
      const e = genTeam(SRC, sp, null, add, REN[sp]), e0 = genTeam(BASE, sp, null, add, REN[sp]); n.ren += e.length; if (JSON.stringify(e) !== JSON.stringify(e0)) diff.push([sp, 'pre, the length names', e.length, e0.length]);
      const l = genTeam(SRC, sp, 0.5, null, REN[sp]), l0 = genTeam(BASE, sp, 0.5, null, REN[sp]); if (JSON.stringify(l) !== JSON.stringify(l0)) diff.push([sp, 'live, the length names', l.length, l0.length]);
      if (JSON.stringify(e) !== JSON.stringify(a)) renMoved.push([sp, e.length, a.length]); // (renamed or not, the same lines: GEN_LABEL names them)
    }
    const win = f => { const c = f.team_stats.filter(x => x.stat === 'Corners'); f.team_stats = [...c.map(x => ({ ...x, stat: 'Corners 0-10 min', value: +(x.value * 0.15).toFixed(2) })), ...c.map(x => ({ ...x, stat: 'Corners Conceded', value: x.value + 1 })), ...f.team_stats]; };
    const w1 = genTeam(SRC, 'soccer', null, win), w0 = genTeam(BASE, 'soccer', null, win);
    const cor = L => L.filter(x => /corners/i.test(x[0])).map(x => [x[0], x[2]]);
    return { diff, n, renMoved, w1: cor(w1), w0: cor(w0) };
  });
  if (r == null) { noHistory(check, '5d23c56', '7d / 7e: genLines\' team lines against 1.70.2'); }
  else {
  check('7d: (guard) genLines\' team lines are 1.70.2\'s (5d23c56, no rule) for every ordinary row — five sports, pre-game with 6–7 more rows each, and in play — and for rows named with the game\'s own length ("Corners (90 mins)", "Rebounds (48 min)", "Shots on Goal (60 min)", "Touchdowns (60 minutes)", "Hits (9 innings)"…), the same lines as the plain names',
    !r.err && !r.diff.length && !r.renMoved.length && r.n.pre > 20 && r.n.live > 4 && r.n.ren === r.n.pre, r.err || r);
  check('7e: …and change only where a window\'s ("Corners 0-10 min") or a conceded row stands before "Corners": the corners lines on the whole game\'s rows (FUL 5.1 · TOT 4.7 · 9.8), none of their own',
    !r.err && JSON.stringify(r.w1) !== JSON.stringify(r.w0) && r.w1.length && r.w1.every(([mk, pj]) => (/FUL/.test(mk) ? pj === 5.1 : /TOT/.test(mk) ? pj === 4.7 : pj === 9.8)), r.err || [r.w1, r.w0]);
  }
}

// ── 8. (its review, 4–8) each side above its count, yellow cards, a window's rows on the tile, the minute ─────────────────────────────
{
  const X = load(WANT, SET);
  const r = T(() => {
    // the newest (in-game, 40') rows: FUL 2.0 under its count when read (4), TOT 6.5 over its 3 — the sum (8.5) over 7, one side not; no card of its own
    const P = live(X, null), recP = P.rec;
    const recL = newer(X, P, 40, null, R => { for (const x of R.pred.team_stats) if (x.stat === 'Corners') Object.assign(x, x.team === 'FUL' ? { value: 2.0, at0: 4 } : { value: 6.5, at0: 3 }); R.pred.team_picks = R.pred.team_picks.filter(t => t.counts !== 'corners'); R.gen = null; });
    const gQ = { ...P.g, period: 1, periodName: '1st Half', timeRemainingMinutes: 42, timeRemainingSeconds: 0 };
    Object.assign(X.cur, { game: gQ, data: recL, preds: { pre: recP, live: recL, half: null, live2: null }, liveTeamBox: setBox(P.tb, { cor: 4, yellow: 1, red: 0 }, { cor: 3, yellow: 0, red: 0 }), liveBox: [], boxAt: Date.now(), boxMom: null, key: 'soccer:7' });
    return { rows: rowsOf(fn(X.socCntHtml)(recL, gQ) || '') };
  });
  check('8a: in play each side\'s row must stand above its own count when read (genLines\' rule): FUL 2.0 at its 4 passes the reading by — "… · the Pre-game reading had 9.8 (FUL 5.1 · TOT 4.7)", never "the reading had 8.5"',
    !r.err && /^Corners: 7 in 42' \(FUL 4 · TOT 3\) — on track for \d+\.\d · the Pre-game reading had 9\.8 \(FUL 5\.1 · TOT 4\.7\)$/.test(r.rows[0] || ''), r.err || r.rows);
}
{
  const X = load(WANT, SET);
  const r = T(() => {
    const { rec, tb, g } = live(X, 0.35);
    const g2 = { ...g, timeRemainingMinutes: 62 }; X.cur.game = g2;
    rec.pred.team_stats.push({ stat: 'Yellow Cards', team: 'FUL', value: 2.2, at0: 1 }, { stat: 'Yellow Cards', team: 'TOT', value: 1.9, at0: 0 }); rec.at += 1;
    X.cur.liveTeamBox = setBox(tb, { cor: 5, yellow: 2, red: 1 }, { cor: 2, yellow: 1, red: 0 }); X.cur.boxAt = Date.now();
    return { rows: rowsOf(fn(X.socCntHtml)(rec, g2) || '') };
  });
  check('8b: a reading with yellow cards rows only: "Cards: 4 in 62\' (FUL 3 · TOT 1) — no reading projects all cards (yellow + red) · the reading had 4.1 yellow cards (FUL 2.2 · TOT 1.9)"',
    !r.err && r.rows[1] === "Cards: 4 in 62' (FUL 3 · TOT 1) — no reading projects all cards (yellow + red) · the reading had 4.1 yellow cards (FUL 2.2 · TOT 1.9)", r.err || r.rows);
}
{
  const X = load(WANT, SET);
  const V = [['Corners Conceded', 4.5, 5.0], ['Corners 0-10 min', 1.1, 0.9], ['Corners in the first 10 minutes', 1.1, 0.9], ['Last 15 minutes corners', 1.6, 1.4], ['Corners after 75', 1.6, 1.4]];
  const r = T(() => V.map(([w, a, h]) => {
    const L = live(X, 0.35, {}, { fx: f => { f.team_stats = [...f.team_stats.filter(x => x.stat !== 'Corners'), { stat: w, team: 'FUL', value: a }, { stat: w, team: 'TOT', value: h }]; f.team_picks = f.team_picks.filter(t => t.counts !== 'corners'); } });
    for (const x of L.rec.pred.team_stats) if (x.stat === w) x.at0 = 0;
    const gL = { ...L.g, timeRemainingMinutes: 62 }; X.cur.game = gL; X.cur.liveTeamBox = setBox(L.tb, { cor: 5 }, { cor: 2 }); X.cur.boxAt = Date.now();
    return [w, rowsOf(fn(X.socCntHtml)(L.rec, gL) || '')[0]];
  }));
  check('8c: a window\'s or a conceded row is no projection of the game\'s corners on the tile ("Corners Conceded", "Corners 0-10 min", "… in the first 10 minutes", "Last 15 minutes corners", "Corners after 75"): "— no reading projects corners"',
    !r.err && r.every(([, t]) => t === "Corners: 7 in 62' (FUL 5 · TOT 2) — no reading projects corners"), r.err || r);
}
{
  const X = load(WANT, SET);
  const r = T(() => {
    const P = live(X, null), rec = P.rec, at = gx => { const gg = { ...P.g, ...gx }; X.cur.game = gg; X.cur.boxAt = Date.now(); return (rowsOf(fn(X.socCntHtml)(rec, gg) || '')[0] || '').split(' — ')[0]; };
    X.cur.liveTeamBox = setBox(P.tb, { cor: 3 }, { cor: 2 });
    return [at({}), at({ periodName: 'Halftime', timeRemainingMinutes: 45 }), at({ timeRemainingMinutes: 45, timeRemainingSeconds: 1 }), at({ period: 2, periodName: '2nd Half', timeRemainingMinutes: 62 }), at({ period: 2, periodName: '2nd Half', timeRemainingMinutes: 90, timeRemainingSeconds: 2 })];
  });
  check('8d: the minute beside the count, in Real\'s own form — "in 30\'", "at half-time", "in 45\'+1", "in 62\'", "in 90\'+2" (added time: the minute at 45 / 90, Real\'s seconds the added minute)',
    !r.err && JSON.stringify(r) === JSON.stringify(["Corners: 5 in 30' (FUL 3 · TOT 2)", 'Corners: 5 at half-time (FUL 3 · TOT 2)', "Corners: 5 in 45'+1 (FUL 3 · TOT 2)", "Corners: 5 in 62' (FUL 3 · TOT 2)", "Corners: 5 in 90'+2 (FUL 3 · TOT 2)"]), r.err || r);
}

// ── 9. (its review, 3) the figure ticks as the card's: the same `.lt` data, the same held and glided number ───────────────────────────
{
  const X = load(WANT, SET);
  const r = T(() => {
    const { rec, tb, g } = live(X, 0.35);
    X.cur.liveTeamBox = setBox(tb, { cor: 5 }, { cor: 2 });
    const card = rec.pred.team_picks.find(t => t.counts === 'corners'), look = (gm, tk = true) => { X.cur.game = gm; const st = X.liveOf(card, false, rec), c = X.liveNumsHtml(st.nums), h = fn(X.socCntHtml)(rec, gm, tk) || ''; return { c, t: rowHtml(h, 0) }; };
    const g62 = { ...g, timeRemainingMinutes: 62 }, g63 = { ...g, timeRemainingMinutes: 63 };
    X.cur.boxAt = Date.now();
    const a = look(g62), b = look(g63), off = look(g63, false); // (the same box a minute on: the card holds what is to come between Real's reads — heldN)
    const ph = String(X.predHtml()), tot = tiles(ph).Total || '', head = ltData((/<div class="tpj lhd">([\s\S]*?)<\/div>/.exec(tot) || [])[1]), row = ltData(rowHtml(tot, 0));
    const K = ['s', 'h', 'm', 'k', 't', 'g', 'hd', 'hs'], same = (x, y) => !!x && !!y && K.every(k => x[k] === y[k]);
    return { a: [lpOf(a.c), lpOf(a.t), same(ltData(a.c), ltData(a.t))], b: [lpOf(b.c), lpOf(b.t), same(ltData(b.c), ltData(b.t)), ltData(b.t) && ltData(b.t).hd], off: ltData(off.t), head: head && head.t, row: row && row.t, dg: ltData(a.t) && ltData(a.t).g };
  });
  check('9a: the row\'s figure is the card\'s, in a `.lt` with the card\'s own data (the clock, have / more, its kind, ticking, its glide key) — at a box\'s first draw and held a minute on with the same box',
    !r.err && r.a[0] && r.a[0] === r.a[1] && r.a[2] && r.b[0] === r.b[1] && r.b[2] && r.b[3] === '1' && /Total Corners/.test(r.dg || ''), r.err || r);
  check('9b: …ticking only while the tile\'s head ticks — drawn by the Total tile with the head\'s data-t, and data-t="0" when the head\'s clock doesn\'t (no ticking line put on screen that wasn\'t there)',
    !r.err && r.off && r.off.t === '0' && r.head != null && r.row === r.head, r.err || r);
}
// ── 10. (its second review) a name with the game's own length is the whole game's; every reader of "the whole game's row" by tsWhole ──
// run()'s inner `proj` (the carry's number for a card carried onto a new reading), lifted from the script's own text: from "const proj = (row,
// isProp) => {" to "const at0 = (row, isProp) => { try {", both at eight spaces' indent, with the names it reads
const CARRY = ['countsOf', 'teamOf', 'sideIn', 'teamStatAlts', 'PART_MARKET', ...(SRC.includes('function partMk(') ? ['partMk'] : []), 'tsWhole', 'tsWin', 'tsSameWin']; // (1.84.0: partMk — a part named in any wording, by the sport)
const carryProj = (X, names) => {
  const i0 = SRC.indexOf('        const proj = (row, isProp) => {'), i1 = SRC.indexOf('        const at0 = (row, isProp) => { try {', i0);
  if (i0 < 0 || i1 < 0) throw new Error('run()\'s carry `proj` not found');
  const mk = new Function('P1', 'names', 'sport', 'same', ...CARRY, `${SRC.slice(i0, i1)}\nreturn proj;`);
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  return (P1, row) => { const pj = mk(P1, names, 'soccer', same, ...CARRY.map(n => X[n]))(row, false); return pj ? pj.projection : undefined; };
};
{
  // 1: the newest reading's card worded as Real words it — "Total Corners (90 mins)" — is the card the tile prices (p12)
  const X = load(WANT, SET);
  const r = T(() => {
    const P = live(X, null), recP = P.rec;
    const recL = newer(X, P, 40, f => { f.team_stats = f.team_stats.filter(x => x.stat !== 'Corners'); }, R => { const c = R.pred.team_picks.find(t => t.counts === 'corners'); c.projection = 12.0; c.at0 = 5; c.market = 'Total Corners (90 mins)'; });
    const gQ = { ...P.g, period: 1, periodName: '1st Half', timeRemainingMinutes: 42, timeRemainingSeconds: 0 };
    Object.assign(X.cur, { game: gQ, data: recL, preds: { pre: recP, live: recL, half: null, live2: null }, liveTeamBox: setBox(P.tb, { cor: 4, yellow: 1, red: 0 }, { cor: 3, yellow: 0, red: 0 }), liveBox: [], boxAt: Date.now(), boxMom: null, key: 'soccer:7' });
    const cL = X.liveOf(recL.pred.team_picks.find(t => t.counts === 'corners'), false, recL), h = fn(X.socCntHtml)(recL, gQ, true) || '';
    return { rows: rowsOf(h), lpL: lpOf(X.liveNumsHtml(cL.nums)), lpT: lpOf(rowHtml(h, 0)) };
  });
  check(`10a: the newest reading's card worded as Real words it — "Total Corners (90 mins)" (p12): "Corners: 7 in 42' (FUL 4 · TOT 3) — on track for ${r.err ? '?' : r.lpL} · the reading's card had 12.0", the card's own figure (64b5125: "on track for 12.3 · the Pre-game reading had 9.8")`,
    !r.err && r.lpL && r.lpT === r.lpL && r.rows[0] === `Corners: 7 in 42' (FUL 4 · TOT 3) — on track for ${r.lpL} · the reading's card had 12.0`, r.err || r);
}
{
  // 1: fitTeamPicks and genLines read the rows Real's wording names — "Corners (90 mins)" as each side's only rows
  const X = load(WANT, SET);
  const r = T(() => {
    const { FX, moment } = require('./_sgp_fx')(X, 60);
    const f = FX.soccer(); for (const x of f.team_stats) if (x.stat === 'Corners') x.stat = 'Corners (90 mins)';
    const m = moment(f, null), pr = JSON.parse(JSON.stringify(m.pred)), card = pr.team_picks.find(t => t.counts === 'corners');
    card.projection = 10.0; X.fitTeamPicks(pr, X.namesOf(m.rec), 'soccer');
    X.tagBets(m.pred, m.rec.names, 'soccer');
    const gen = X.genLines(m.pred, { sport: 'soccer', names: m.rec.names, live: m.rec.live, T: 60, fracRaw: m.rec.fracRaw, support: (t, p, a) => X.supportOf(t, p, a, m.rec, m.game, m.box), track: (t, p) => X.trackPick(t, p, m.rec, m.game, m.box) });
    return { fit: card.projection, cor: ((gen && gen.team) || []).filter(t => /corners/i.test(t.market)).map(t => [t.market, t.projection]) };
  });
  check('10b: fitTeamPicks fits "Total Corners Over 8.5" to rows named "Corners (90 mins)" (5.1 + 4.7 = 9.8) — 64b5125 left it at its own 10.0',
    !r.err && r.fit === 9.8, r.err || r);
  check('10c: …and genLines makes the corners lines from them (FUL 5.1 · TOT 4.7; the game\'s is Claude\'s card) — 64b5125 made none',
    !r.err && r.cor.length >= 2 && r.cor.some(([mk]) => /FUL/.test(mk)) && r.cor.some(([mk]) => /TOT/.test(mk)) && r.cor.every(([mk, pj]) => (/FUL/.test(mk) ? pj === 5.1 : /TOT/.test(mk) ? pj === 4.7 : pj === 9.8)), r.err || r);
}
{
  // 2: run()'s carry — an earlier reading's card carried onto a new one takes this reading's whole-game number (run()'s inner `proj`,
  //    lifted from the script's own text: from "const proj = (row, isProp) => {" to "const at0 = (row, isProp) => { try {")
  const X = load([...WANT, ...CARRY], SET);
  const r = T(() => {
    const { FX, moment } = require('./_sgp_fx')(X, 60), m = moment(FX.soccer(), null), names = X.namesOf(m.rec);
    const projOf = carryProj(X, names);
    const base = () => { const P1 = JSON.parse(JSON.stringify(m.pred)); P1.team_picks = P1.team_picks.filter(t => t.counts !== 'corners'); return P1; };
    const half = P1 => { const c = P1.team_stats.filter(x => x.stat === 'Corners'); P1.team_stats = [...c.map(x => ({ ...x, stat: '1st Half Corners', value: +(x.value * 0.4).toFixed(2) })), ...P1.team_stats]; return P1; };
    const row = { market: 'Total Corners', pick: 'Over 8.5', team: 'game', counts: 'corners', projection: 9.0, confidence: 70 };
    const rowH = { market: '1st Half Total Corners', pick: 'Over 4.5', team: 'game', counts: 'corners', projection: 4.0, confidence: 70 };
    const a = projOf(half(base()), row);
    const P2 = base(); P2.team_picks.push({ market: 'Corners 0-10 min', pick: 'Over 1.5', team: 'game', counts: 'corners', projection: 1.4, confidence: 60 }, { market: 'FUL Corners Conceded', pick: 'Over 3.5', team: 'FUL', counts: 'corners', projection: 4.0, confidence: 60 });
    const b = projOf(P2, row), bF = projOf(P2, { ...row, market: 'FUL Corners', pick: 'FUL Over 4.5', team: 'FUL' });
    const P3 = base(); P3.team_picks.push({ market: 'Total Corners', pick: 'Over 8.5', team: 'game', counts: 'corners', projection: 9.6, confidence: 66 }, { market: '1st Half Total Corners', pick: 'Over 3.5', team: 'game', counts: 'corners', projection: 4.2, confidence: 64 });
    const c = projOf(P3, rowH), c0 = projOf(base(), rowH), w = projOf(P3, row);
    return { a, b, bF, c, c0, w };
  });
  check('10d: run()\'s carry: a carried "Total Corners Over 8.5" takes this reading\'s whole-game rows (9.8) when a "1st Half Corners" row comes first (64b5125: 3.92, the half\'s)', !r.err && r.a === 9.8, r.err || r);
  check('10e: …its own pick only of the whole game: a "Corners 0-10 min" or a conceded pick is no projection of it (9.8, FUL 5.1 — 64b5125: 1.4, 4.0); a whole-game pick still is (9.6)',
    !r.err && r.b === 9.8 && r.bF === 5.1 && r.w === 9.6, r.err || r);
  check('10f: …and a carried part ("1st Half Total Corners Over 4.5") takes this reading\'s own pick of that same market (4.2), else — with no rows of that half — no projection; never the whole game\'s (64b5125: 9.6, 9.8)',
    !r.err && r.c === 4.2 && r.c0 === null, r.err || r);
}
{
  // 2: the other readers of "the whole game's row" — trackPick0's corner duel, the card window by side, the combos' team numbers and their
  //    note, fitTeamPicks' own pick — read the same whatever part's, window's or conceded rows the reading lists first
  const X = load([...WANT, 'socCardSideHtml', 'sgpSim', 'sgpVar', 'sgpTsWhy'], SET);
  const r = T(() => {
    const out = {};
    const pre = (pred, word, f = 0.4, nm = '1st Half') => { const c = pred.team_stats.filter(x => x.stat === word); pred.team_stats = [...c.map(x => ({ ...x, stat: `${nm} ${word}`, value: +(x.value * f).toFixed(2) })), ...pred.team_stats]; return pred; };
    // trackPick0's handicap duel (rowPj)
    const P = live(X, 0.35), hc = { market: 'Corner Handicap', pick: 'TOT -1.5', team: 'TOT', counts: 'corners', confidence: 60, reason: '' };
    X.cur.liveTeamBox = setBox(P.tb, { cor: 5 }, { cor: 2 }); X.cur.boxAt = Date.now();
    const r2 = { ...P.rec, at: P.rec.at + 7, pred: pre(JSON.parse(JSON.stringify(P.rec.pred)), 'Corners') };
    const s1 = X.trackPick(hc, false, P.rec, X.cur.game, X.cur.liveBox), s2 = X.trackPick(hc, false, r2, X.cur.game, X.cur.liveBox);
    out.duel = [s1 && s1.p, s2 && s2.p];
    // the card window by side (socCardSideHtml)
    const rc = JSON.parse(JSON.stringify(P.rec)); rc.pred.team_stats.push({ stat: 'Cards', team: 'FUL', value: 2.4 }, { stat: 'Cards', team: 'TOT', value: 1.6 });
    X.cur.liveTeamBox = setBox(P.tb, { cor: 5, yellow: 1, red: 0 }, { cor: 2, yellow: 0, red: 0 });
    const rc2 = JSON.parse(JSON.stringify(rc)); rc2.pred.team_stats.unshift({ stat: 'Cards in the first 10 minutes', team: 'FUL', value: 0.2 }, { stat: 'Cards in the first 10 minutes', team: 'TOT', value: 0.6 });
    out.side = [strip(fn(X.socCardSideHtml)(rc, X.cur.game, 0.3) || ''), strip(fn(X.socCardSideHtml)(rc2, X.cur.game, 0.3) || '')];
    // the combos' team numbers (sgpTeamVar's rest) and their note (sgpTsWhy)
    const { FX, moment, build } = require('./_sgp_fx')(X, 60), m = moment(FX.soccer(), null), b = build(X, m);
    const sv2 = { ...b.saved, at: b.saved.at + 9, pred: pre(JSON.parse(JSON.stringify(b.saved.pred)), 'Corners') };
    const mean = v => (v ? v.v.reduce((a, x) => a + x, 0) / v.v.length : NaN);
    out.sim = [mean(X.sgpVar(X.sgpSim(b.saved, b.out.prep), 'ts:a:cor')), mean(X.sgpVar(X.sgpSim(sv2, b.out.prep), 'ts:a:cor'))];
    const card = { market: 'Total Corners', pick: 'Over 8.5', team: 'game', counts: 'corners', projection: 9.8 };
    out.why = fn(X.sgpTsWhy)(card, sv2.pred, X.namesOf(m.rec), 'soccer');
    // fitTeamPicks' own pick: a window's or a conceded pick keeps its own number
    const pr = JSON.parse(JSON.stringify(m.pred)); pr.team_picks.push({ market: 'Corners 0-10 min', pick: 'Over 1.5', team: 'game', counts: 'corners', projection: 1.4, confidence: 60 }, { market: 'FUL Corners Conceded', pick: 'Over 3.5', team: 'FUL', counts: 'corners', projection: 4.0, confidence: 60 });
    X.fitTeamPicks(pr, X.namesOf(m.rec), 'soccer');
    out.fit = pr.team_picks.filter(t => /0-10|Conceded/.test(t.market)).map(t => t.projection);
    return out;
  });
  check('10g: trackPick0\'s corner duel ("Corner Handicap" · TOT −1.5) prices each side\'s rest from its whole-game row — the same with "1st Half Corners" listed first (64b5125: the half\'s)',
    !r.err && Number.isFinite(r.duel[0]) && r.duel[0] === r.duel[1], r.err || r.duel);
  check('10h: the card window by side (socCardSideHtml) splits by each side\'s whole-game cards — the same with "Cards in the first 10 minutes" listed first',
    !r.err && /a card for FUL \d+%/.test(r.side[0]) && r.side[0] === r.side[1], r.err || r.side);
  check('10i: the combos\' team numbers (sgpTeamVar) draw FUL\'s corners from its whole-game row (mean ≈ 5.1) with "1st Half Corners" listed first — and the guard\'s note (sgpTsWhy) finds no disagreement with a 9.8 card',
    !r.err && Math.abs(r.sim[0] - r.sim[1]) < 1e-9 && Math.abs(r.sim[0] - 5.1) < 0.2 && r.why === '', r.err || [r.sim, r.why]);
  check('10j: fitTeamPicks leaves a window\'s ("Corners 0-10 min" Over 1.5) and a conceded pick ("FUL Corners Conceded" Over 3.5) on their own numbers (1.4, 4.0) — 64b5125 fitted them to 9.8 and FUL\'s 5.1',
    !r.err && JSON.stringify(r.fit) === '[1.4,4]', r.err || r.fit);
}

// ── 11. (its third review) the end of a range, college's "(7 innings)", extra time, added time alone; a carried part's own number ──────
{
  // 1: a window card at the end of the match as the newest reading's corners card — "Corners 80-90 mins" Over 0.5 on 1.4 (p13, 82f6a1c: "on
  //    track for 8.4 · the reading's card had 1.4"): no projection of the game's corners; the tile goes by the Pre-game card, as with none
  const X = load(WANT, SET);
  const WD = ['Corners 80-90 mins', 'Corners 75 - 90 minutes', "Corners 60-90'", 'Corners from 80 to 90 mins'];
  const r = T(() => WD.map(w => {
    const P = live(X, null), recP = P.rec;
    const recL = newer(X, P, 40, f => { f.team_stats = f.team_stats.filter(x => x.stat !== 'Corners'); }, R => { const c = R.pred.team_picks.find(t => t.counts === 'corners'); c.projection = 1.4; c.at0 = 0; c.market = w; c.pick = 'Over 0.5'; delete c.bet; }); // (its bet tag as tagBets wrote it for these words — none)
    const gQ = { ...P.g, period: 1, periodName: '1st Half', timeRemainingMinutes: 42, timeRemainingSeconds: 0 };
    Object.assign(X.cur, { game: gQ, data: recL, preds: { pre: recP, live: recL, half: null, live2: null }, liveTeamBox: setBox(P.tb, { cor: 4, yellow: 1, red: 0 }, { cor: 3, yellow: 0, red: 0 }), liveBox: [], boxAt: Date.now(), boxMom: null, key: 'soccer:7' });
    const cP = X.liveOf(recP.pred.team_picks.find(t => t.counts === 'corners'), false, recP), h = fn(X.socCntHtml)(recL, gQ, true) || '';
    return { w, row: rowsOf(h)[0], lpP: lpOf(X.liveNumsHtml(cP.nums)), lpT: lpOf(rowHtml(h, 0)) };
  }));
  check('11a: a window card at the match\'s end as the newest reading\'s corners card ("Corners 80-90 mins", "… 75 - 90 minutes", "… 60-90\'", "… from 80 to 90 mins", Over 0.5 on 1.4) is no projection of the game\'s corners: "Corners: 7 in 42\' (FUL 4 · TOT 3) — on track for N · the Pre-game reading had 9.8 (FUL 5.1 · TOT 4.7)", N the Pre-game card\'s own figure (82f6a1c: "on track for 8.4 · the reading\'s card had 1.4")',
    !r.err && r.every(x => x.lpP && x.lpT === x.lpP && x.row === `Corners: 7 in 42' (FUL 4 · TOT 3) — on track for ${x.lpP} · the Pre-game reading had 9.8 (FUL 5.1 · TOT 4.7)`), r.err || r);
}
{
  // 1 and 3: run()'s carry, from the card's words and this reading's own
  const X = load([...WANT, ...CARRY], SET);
  const r = T(() => {
    const names = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham', 'Spurs'] }, pj = carryProj(X, names);
    const W = [{ stat: 'Corners', team: 'FUL', value: 5.1 }, { stat: 'Corners', team: 'TOT', value: 4.7 }], H = [{ stat: '1st Half Corners', team: 'FUL', value: 2.3 }, { stat: '1st Half Corners', team: 'TOT', value: 2.0 }];
    const P = (ts, tp = []) => ({ team_stats: JSON.parse(JSON.stringify(ts)), team_picks: tp });
    const card = (market, pick, team = 'game') => ({ market, pick, team, counts: 'corners', projection: 9, confidence: 70 });
    const own = (market, pick, v, team = 'game') => ({ market, pick, team, counts: 'corners', projection: v, confidence: 66 });
    const partC = card('1st Half Total Corners', 'Over 4.5');
    return {
      c7: pj(P(W), card('Corners 80-90 mins', 'Over 0.5')),
      c8: pj(P([{ stat: 'Corners 80-90 mins', team: 'FUL', value: 0.8 }, { stat: 'Corners 80-90 mins', team: 'TOT', value: 0.7 }, ...W]), card('Total Corners', 'Over 8.5')),
      c1: pj(P([...H, ...W]), partC), c2: pj(P([...W, ...H]), partC),
      c3: pj(P([...W, ...H], [own('1st Half Corners', 'Over 3.5', 4.2)]), partC), c3b: pj(P([...W, ...H], [own('1st Half Total Corners', 'Over 3.5', 4.2)]), partC),
      c3c: pj(P(W, [own('Total Corners', 'Over 8.5', 9.6)]), partC),
      side: pj(P([...W, ...H]), card('1st Half FUL Corners', 'FUL Over 2.5', 'FUL')),
      h2: pj(P([...W, ...H]), card('2nd Half Total Corners', 'Over 4.5')),
      h2c: pj(P([...W, ...H], [own('1st Half Corners', 'Over 3.5', 4.2)]), card('2nd Half Total Corners', 'Over 4.5')),
      wn: pj(P([...W, ...H]), card('Corners 0-10 min', 'Over 1.5')),
    };
  });
  check('11b: run()\'s carry: a carried "Corners 80-90 mins" card takes no whole-game number (none — 82f6a1c: 9.8), and a carried "Total Corners" passes over "Corners 80-90 mins" rows listed first (9.8 — 82f6a1c: 1.5)',
    !r.err && r.c7 === null && r.c8 === 9.8, r.err || r);
  check('11c: …a carried part ("1st Half Total Corners") takes this reading\'s own pick of that very half in any wording ("1st Half Corners" 4.2), else its rows of it, the game\'s or a side\'s ("1st Half Corners" FUL 2.3 + TOT 2.0 = 4.3, listed first or last; FUL\'s 2.3) — 82f6a1c: none, none, none, none',
    !r.err && r.c1 === 4.3 && r.c2 === 4.3 && r.c3 === 4.2 && r.side === 2.3, r.err || r);
  check('11d: (guard) …never the whole game\'s (a whole-game pick only: none), another half\'s (a "2nd Half" card beside 1st-half rows and pick: none), and a window keeps its own market\'s match (none) — and an own pick of the same market words still holds (4.2)',
    !r.err && r.c3c === null && r.h2 === null && r.h2c === null && r.wn === null && r.c3b === 4.2, r.err || r);
}
{
  // 1, 2, 4 and 5: tsWhole, name by name
  const X = load(WANT, SET);
  const r = T(() => { const no = L => L.filter(([sp, n]) => X.tsWhole(n, sp) !== false).map(([sp, n]) => `${sp}: ${n}`); return { end: no(LEN_END), inn: no([['ncaabb', 'Hits (7 innings)']]), xt: no([['soccer', 'Corners (90 min + extra time)']]), add: no(LEN_ADD), yes: [['soccer', 'Total Corners 9.5 (90 mins incl. stoppage)'], ['soccer', 'Cards (90 mins incl. stoppage time)'], ['soccer', 'Corners (90 min + injury time)'], ['soccer', 'Cards (90 min + stoppage)'], ['soccer', 'Corners 0 - 90 mins'], ['soccer', 'Cards 0-90'], ['soccer', 'Total Corners 9.5 - 90 mins'], ['ncaabb', 'Hits (9 innings)']].filter(([sp, n]) => X.tsWhole(n, sp) !== true).map(([sp, n]) => `${sp}: ${n}`) }; });
  check('11e: tsWhole — the end of a range is never the game\'s length: "Cards 80-90 mins", "Corners 61 to 90 mins", "Corners between 80 and 90 minutes", "Shots (40-60 mins)", "Touchdowns 45-60 min", "Rebounds 36-48 min", "Rebounds 30-40 min" (WNBA, college), "Hits 7-9 innings"… (82f6a1c: the whole game\'s)',
    !r.err && !r.end.length, r.err || r.end);
  check('11f: …college baseball\'s "Hits (7 innings)" is not its whole game (REG_PERIODS: 9 innings), nor "Corners (90 min + extra time)" the 90 minutes (82f6a1c: both the whole game\'s)',
    !r.err && !r.inn.length && !r.xt.length, r.err || [r.inn, r.xt]);
  check('11g: …nor added time alone, nor a minute by its order: "Corners 90+", "Corners in stoppage time", "Corners (stoppage time)", "Corners in added time", "Corners 45+ mins", "Corners 90\'+", "Corners — 80th to 90th minute" (82f6a1c: the whole game\'s)',
    !r.err && !r.add.length, r.err || r.add);
  check('11h: (guard) …while the match with its added time, "0-90" and a line before the length stay the whole game\'s: "Total Corners 9.5 (90 mins incl. stoppage)", "(90 mins incl. stoppage time)", "(90 min + injury time)", "(90 min + stoppage)", "Corners 0 - 90 mins", "Cards 0-90", "Total Corners 9.5 - 90 mins", college\'s "Hits (9 innings)"',
    !r.err && !r.yes.length, r.err || r.yes);
}

// ── 12. (its fourth review) added time said to be in the count; a count's rung "45+"; a carried part's own pick of the part's count ──────
{
  const X = load([...WANT, ...CARRY], SET);
  const r = T(() => {
    const no = (L, want) => L.filter(([sp, n]) => X.tsWhole(n, sp) !== want).map(([sp, n]) => `${sp}: ${n}`);
    const names = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham', 'Spurs'] }, pj = carryProj(X, names);
    const W = [{ stat: 'Corners', team: 'FUL', value: 5.1 }, { stat: 'Corners', team: 'TOT', value: 4.7 }], H = [{ stat: '1st Half Corners', team: 'FUL', value: 2.3 }, { stat: '1st Half Corners', team: 'TOT', value: 2.0 }];
    const P = (ts, tp = []) => ({ team_stats: JSON.parse(JSON.stringify(ts)), team_picks: tp });
    const card = (market, pick) => ({ market, pick, team: 'game', counts: 'corners', projection: 9, confidence: 70 });
    const own = (market, pick, v) => ({ market, pick, team: 'game', counts: 'corners', projection: v, confidence: 66 });
    const partC = card('1st Half Total Corners', 'Over 4.5');
    return {
      inc: no(LEN_IN, true), add2: no(LEN_ADD2, false), rung: no(LEN_RUNG, true),
      h2: [X.tsWhole('2nd Half Corners incl. stoppage time', 'soccer'), JSON.stringify(X.tsWin && X.tsWin('2nd Half Corners incl. stoppage time', 'soccer'))],
      plus: pj(P([...H, ...W]), card('Total Corners (90 mins plus stoppage time)', 'Over 8.5')),
      with: pj(P([...H, ...W]), card('Corners (90 mins with stoppage time)', 'Over 8.5')),
      rest: pj(P([...W, ...H], [own('Rest of 1st Half Corners', 'Over 0.5', 1.4)]), partC),
      way: pj(P([...W, ...H], [own('1st Half Corners 3-Way', 'FUL', 1)]), partC),
      oe: pj(P([...W, ...H], [own('1st Half Corners Odd/Even', 'Odd', 1)]), partC),
      ex: pj(P([...W, ...H], [own('1st Half Corners Exactly', '4', 1)]), partC),
      half: pj(P([...W, ...H], [own('1st Half Corners', 'Over 3.5', 4.2)]), partC),
    };
  });
  check('12a: tsWhole — added time said to be in the count is the match: "Corners (incl. all stoppage time)", "… including any stoppage time", "(90 mins plus stoppage time)", "(90 mins with stoppage time)", "(90 mins inclusive of stoppage time)", "- stoppage time included", "w/ stoppage time" (62af423: refused)',
    !r.err && !r.inc.length, r.err || r.inc);
  check('12b: (guard) …while a window running into added time, and the 1st half\'s added time by its minute, are not: "Corners between 85\' and stoppage time", "85\' to stoppage time", "from 85 mins incl. stoppage time", "80-90 (incl. stoppage time)", "45\'+", "45 min +", "45+2", "45 + 2", "45+ mins", "90+", "90\'+" — and "2nd Half Corners incl. stoppage time" is the 2nd half (tsWin)',
    !r.err && !r.add2.length && r.h2[0] === false && r.h2[1] === '{"s0":0.5,"s1":1,"what":"2nd half"}', r.err || [r.add2, r.h2]);
  check('12c: run()\'s carry: a carried "Total Corners (90 mins plus stoppage time)" or "Corners (90 mins with stoppage time)" card takes the whole game\'s rows, 9.8, with "1st Half Corners" listed first (62af423: none)',
    !r.err && r.plus === 9.8 && r.with === 9.8, r.err || [r.plus, r.with]);
  check('12d: tsWhole — a count\'s rung "45+" is no added time: "Tackles 45+", "Total Tackles 45+" are the whole game\'s (62af423: refused as the 1st half\'s added time)',
    !r.err && !r.rung.length, r.err || r.rung);
  check('12e: run()\'s carry: a carried "1st Half Total Corners" never takes the rest of that half ("Rest of 1st Half Corners" 1.4), its 3-way (1), its odd / even (1) or an exact count (1) — the half\'s rows, 4.3 (62af423: 1.4, 1, 1, 1); its own "1st Half Corners" pick still (4.2)',
    !r.err && r.rest === 4.3 && r.way === 4.3 && r.oe === 4.3 && r.ex === 4.3 && r.half === 4.2, r.err || r);
}
done();
