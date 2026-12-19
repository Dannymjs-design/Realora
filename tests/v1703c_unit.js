// 1.70.3 (C) — soccer's corners and cards on the Total tile in play (the user's choice from the hand-over's ideas: "Corner and card pace on
// soccer's Total tile … Corners and cards are soccer's biggest markets besides goals. The reading already projects them and Real's box
// already counts them, but nothing puts the two side by side during the game." — "Build the top three"). One row each, when Real's team box
// has the column: what Real's box has so far and each side's, where the tracker has the game's total on track for — the very number a
// "Total Corners" / "Total Cards" card shows at the same moment —, and what the reading had, the game's and each side's. Made-up fixtures
// in Real's shapes (tests/_sgp_fx.js's FUL @ TOT). Every check of new behaviour fails on 1.70.2; the "(guard)" checks hold what must not
// change, and pass on both.
//   node tests/v1703c_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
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

const WANT = ['trackPick', 'liveOf', 'liveNumsHtml', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'boardSig', 'BOX_OLD',
  'socTotHtml', 'ladTot', 'socCntOf', 'socCntHtml'];
const SET = { settings: { totalsHigh: false, minConf: 60, learn: true } };
// the reading made at 58:30 (in-game, 0-0 → the fixture's own score at that moment), FUL @ TOT: Corners FUL 5.1 / TOT 4.7 before the game →
// at the reading 3 + 1.785 = 4.785 and 3 + 1.645 = 4.645 (9.43), Claude's "Total Corners" Over 8.5 on that number, its at0 the 6 then
const live = (X, left, more = {}, o = {}) => {
  const { FX, moment, build } = require('./_sgp_fx')(X, 60);
  const f = FX.soccer(); if (o.fx) o.fx(f);
  const m = moment(f, left), b = build(X, m);
  const rec = { ...b.saved, kind: left == null ? 'pre' : 'live', at: Date.now() - (left == null ? 7200000 : 600000), bar: 60, live: m.rec.live, ...more };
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
    X.cur.liveTeamBox = setBox(tb, { cor: 5 }, { cor: 2 }); // (62': FUL 5 · TOT 2)
    const g2 = { ...g, timeRemainingMinutes: 62 }; X.cur.game = g2; X.cur.boxAt = Date.now();
    const s0 = JSON.stringify(X.store);
    const of = fn(X.socCntOf)(rec, g2) || [], html = fn(X.socCntHtml)(rec, g2) || '';
    const s1 = JSON.stringify(X.store);
    const card = rec.pred.team_picks.find(t => t.counts === 'corners');
    const st = X.liveOf(card, false, rec), cardTxt = strip(X.liveNumsHtml(st.nums));
    const ph = String(X.predHtml()), tot = tiles(ph).Total || '';
    return { of: of.map(x => ({ word: x.word, n: x.n, sa: x.sa, sh: x.sh, on: x.on, v: x.F && x.F.v })), rows: rowsOf(html), html, card: { pj: card.projection, at0: card.at0, pick: card.pick }, on: onOf(st), kind: st.nums.kind, cardTxt, tot, totS: strip(tot), stored: s0 !== s1, oddH: odd(html) };
  });
  const c = !r.err && r.of.find(x => x.word === 'corners');
  check(`1a: the Total tile's corners row in play — "Corners: 7 so far (FUL 5 · TOT 2) — on track for ${r.err ? '?' : f1(r.on)} · the reading had 9.4 (FUL 4.8 · TOT 4.6)" (the reading's team_stats: 4.785 + 4.645 at 58:30)`,
    !r.err && r.rows[0] === `Corners: 7 so far (FUL 5 · TOT 2) — on track for ${f1(r.on)} · the reading had 9.4 (FUL 4.8 · TOT 4.6)` && !r.oddH, r.err || r.rows);
  check('1b: …its "on track for" IS the "Total Corners" card\'s: the tracker\'s have + more for Claude\'s card (Over 8.5, at0 6, on 9.43) through liveOf, to 1e-9 — and the card draws the same figure',
    !r.err && c && r.kind === 'count' && Math.abs(c.on - r.on) < 1e-9 && r.card.pj === 9.43 && r.card.at0 === 6 && r.cardTxt.includes(`on track for ${f1(r.on)}`) && Math.abs(c.v - 9.43) < 1e-9, r.err || [c, r.on, r.card, r.cardTxt]);
  const iS = r.totS ? r.totS.indexOf('Since the in-game reading') : -1, iC = r.totS ? r.totS.indexOf('Corners: 7 so far') : -1, iW = r.totS ? r.totS.indexOf('Wait for the drop') : -1;
  check('1c: …drawn on the Total tile (predHtml) under the goals\' rows ("Since the in-game reading…") and before "Wait for the drop", a row of the tile\'s own kind (lw) — never .nolog',
    !r.err && iS >= 0 && iC > iS && (iW < 0 || iC < iW) && /<div class="lw skct" title="/.test(r.tot) && !/class="[^"]*nolog[^"]*"[^>]*>[^<]*Corners:/.test(r.tot), r.err || r.totS);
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
  check('2a: cards counted as a "Total Cards" card counts them — the yellow and red columns added: FUL 2 + 1, TOT 1 → "Cards: 4 so far (FUL 3 · TOT 1) — no reading projects cards" (the reading has no Cards rows)',
    !r.err && r.none.length === 2 && r.none[1] === 'Cards: 4 so far (FUL 3 · TOT 1) — no reading projects cards' && !r.oddH, r.err || r.none);
  check('2b: …its title says which columns it adds and that a second yellow counts as Real\'s box writes it (a straight red is 1)',
    !r.err && /its yellow and red columns added: a straight red is 1, a second yellow counts as Real's box writes it/.test(r.tnone[1] || ''), r.err || r.tnone);
  check(`2c: with the reading's Cards (FUL 2.4 · TOT 1.6): "Cards: 4 so far (FUL 3 · TOT 1) — on track for ${r.err ? '?' : f1(r.on)} · the reading had 4.0 (FUL 2.4 · TOT 1.6)" — the panel's own "Total Cards (both sides)" Over 5.5 card's have + more, to 1e-9 (the line never moves a count's rest)`,
    !r.err && cd && Math.abs(cd.on - r.on) < 1e-9 && r.rows[1] === `Cards: 4 so far (FUL 3 · TOT 1) — on track for ${f1(r.on)} · the reading had 4.0 (FUL 2.4 · TOT 1.6)`, r.err || [r.rows, cd, r.on]);
  check('2d: a box without the red column, or without either: no cards row — the corners\' row as before',
    !r.err && r.noRed.length === 1 && r.noCol.length === 1 && /^Corners: 7 so far \(FUL 5 · TOT 2\)/.test(r.noRed[0]) && r.noRed[0] === r.noCol[0], r.err || [r.noRed, r.noCol]);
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
  check(`3b: an old box with its moment (64', the game at 75'): priced as the card is — at the box's own moment — "Corners: 7 (FUL 5 · TOT 2) as Real's box had it 5 min ago — on track for ${r.err ? '?' : f1(r.cardOn)} · the reading had 9.4 …", the card's own number (bt 5) to 1e-9`,
    !r.err && r.bt === 5 && r.cardBt === 5 && Math.abs(r.on1 - r.cardOn) < 1e-9 && r.old1[0] === `Corners: 7 (FUL 5 · TOT 2) as Real's box had it 5 min ago — on track for ${f1(r.cardOn)} · the reading had 9.4 (FUL 4.8 · TOT 4.6)` && r.cardTxt.includes("as Real's box had it 5 min ago"), r.err || [r.old1, r.bt, r.on1, r.cardOn, r.cardBt]);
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
  check('4a: no reading projects corners: so far and each side\'s alone — "Corners: 7 so far (FUL 5 · TOT 2) — no reading projects corners"', !r.err && r.none[0] === 'Corners: 7 so far (FUL 5 · TOT 2) — no reading projects corners', r.err || r.none);
  check(`4b: a pre-game reading in play (30', 3 · 2): "Corners: 5 so far (FUL 3 · TOT 2) — on track for ${r.err ? '?' : f1(r.onP)} · the reading had 9.8 (FUL 5.1 · TOT 4.7)" — its "Total Corners" card's own number`,
    !r.err && r.pj === 9.8 && Math.abs(r.ofP[0] - r.onP) < 1e-9 && r.preOnly[0] === `Corners: 5 so far (FUL 3 · TOT 2) — on track for ${f1(r.onP)} · the reading had 9.8 (FUL 5.1 · TOT 4.7)`, r.err || [r.preOnly, r.ofP, r.onP]);
  check(`4c: the newest reading (in-game, 25') has no Corners: the Pre-game reading's are used and named — "… — on track for ${r.err ? '?' : f1(r.onQ)} · the Pre-game reading had 9.8 (FUL 5.1 · TOT 4.7)"`,
    !r.err && r.named[0] === `Corners: 5 so far (FUL 3 · TOT 2) — on track for ${f1(r.onQ)} · the Pre-game reading had 9.8 (FUL 5.1 · TOT 4.7)`, r.err || r.named);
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
    !r.err && r.rows[0] === 'Corners: 7 so far (FUL 5 · TOT 2) — no reading projects corners' && r.rows[1] === 'Cards: 3 so far (FUL 2 · TOT 1) — no reading projects cards', r.err || r.rows);
}

// ── 5. the source: ladTot's pieces the older tests read, nothing asked or stored, never a price; the goals' rows as they were ───────────
{
  const lt = (/\n  function ladTot\(r\) \{[\s\S]*?\n  \}\n/.exec(SRC) || [''])[0];
  check('5a: (guard) ladTot keeps `${nhlTileHtml(rl)}${hkTotHtml(rl)}`, its HOOPS line and its FOULG line as written',
    lt.includes('${nhlTileHtml(rl)}${hkTotHtml(rl)}') && lt.includes('if (HOOPS.has(sp)) drop = `${hbTotHtml(rl, g, sp)}${drop}`;') && lt.includes('if (FOULG[sp]) drop = `${foulGHtml(rl, g, sp)}${drop}`;'), lt.length);
  check('5b: ladTot draws the rows after the goals\' — `${socTotHtml(rl, g)}${socCntHtml(rl, g)}${drop}`', lt.includes('if (sp === \'soccer\') drop = `${socTotHtml(rl, g)}${socCntHtml(rl, g)}${drop}`;'), lt.length);
  const blk = (/\/\* 1\.70\.3 \(C\)[\s\S]*?\n  \/\*\* The Total tile in play → \{ html, safe \}/.exec(SRC) || [''])[0], code = blk.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  const bad = ['realGet', 'bgGet', 'askClaude', 'claudeJson', 'edgeSend', 'gs(', 'gsOk(', 'GM_setValue', 'GM_xmlhttpRequest', 'fetch(', 'note(', 'noteOnce(', 'pjSee(', 'trdPSee(', 'liveOf(', 'alertSend'].filter(w => code.includes(w));
  check('5c: the block asks nothing and keeps nothing — no request, no Claude call, no storage, no problem log; the card\'s own look (liveOf / pjSee) left to the card',
    blk.length > 2000 && /function socCntHtml\(/.test(code) && !bad.length, bad.length ? bad : blk.length);
  const X = load(WANT, SET);
  const r = T(() => {
    const { rec, tb, g } = live(X, 0.35);
    const g2 = { ...g, timeRemainingMinutes: 62 }; X.cur.game = g2;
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
    !r.err && r.w && r.wo && r.w.replace(/<div class="lw skct"[^>]*>.*?<\/div>/g, '') === r.wo && JSON.stringify(r.ws) === JSON.stringify(r.wos), r.err || [r.w && r.w.length, r.wo && r.wo.length]);
}
done();
