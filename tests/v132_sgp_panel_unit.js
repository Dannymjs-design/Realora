// 1.32 — same-game combos on the panel (docs/SGP-SPEC.md §6): the Combos tab (its label, when it shows, the intro, the filter line, the
// sections and empty states, the cards — together in its grade's colour, "alone, multiplied" not —, no live %), the teaser under Top picks,
// the ＋ chips, the builder (add, take out, replace a line of the same bet, the 6-leg cap, an Under under the Kalshi filter, another
// reading's combo, Build from this, New combo, Remove, Copy legs) — kept in sgp:{sport}:{id}, a second tab sees it —, the in-game
// words (asOf, "Live: w of n in", the leg to watch with its line and gauge) and the settled lines, and seven tabs on one row.
//   node tests/v132_sgp_panel_unit.js
require('./_script').always.noCnt = 1; // (1.84.62: the panel's own counted lines at their older chances, tests/_cnt.js — the spreads are tests/v237_spread_unit.js's; what this file checks is something else)
const { load: load17, check, done } = require('./_script'), { nrLoad } = require('./_n1790'), load = nrLoad(load17); // (1.79.0 (R): the live line's "Needs N in 17m · 1.15× normal" read back in 1.70.12's words — tests/_n1790.js)

const T = 60;
const NAMES = ['sgpComboRec', 'sgpFailing', 'sgpBuild', 'sgpRow', 'sgpLeg', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'onClick', 'settings', 'sgpLoad',
  'sgpShown', 'sgpLegTxt', 'sgpKalTxt', 'SGP_MINE_MAX', 'gradeSgp', 'sgpTally'];
const clip = [];
const V153 = /const lineMode = /.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')); // (1.53: the combos' main and alt lines apart — these checks were written on legs of both kinds, the alt lines' pool is theirs)
const mkStore = () => ({ settings: { totalsHigh: false, minConf: T, learn: true, ...(V153 ? { lines: 'alt' } : {}) } });
const S0 = load(NAMES, mkStore());
const { FX, moment, build } = require('./_sgp_fx')(S0, T);
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const LIVE_PCT = /\d+% now|now ~?\d+%|~\d+% to/;
const deep = x => JSON.parse(JSON.stringify(x));
const GAME0 = { id: 7, sport: 'nba', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'DAL', name: 'Mavericks' }, dateTime: new Date(Date.now() + 3 * 3600e3).toISOString(), awayTeamScore: 0, homeTeamScore: 0 };

const mPre = moment(FX.nba()), bPre = build(S0, mPre), PRE = { ...deep(bPre.saved), kind: 'pre', bar: T, sport: 'nba', at: Date.now() - 600000 };
const tap = (X, act, data = {}) => X.onClick({ target: { closest: () => ({ dataset: { act, ...data }, closest: () => null, getAttribute: k => data[k] ?? null }) } });
function screen(store = mkStore(), o = {}) {
  const X = load(NAMES, store, { clipboard: t => clip.push(t) });
  const rec = o.rec || PRE;
  Object.assign(X.cur, { sport: rec.sport, key: `${rec.sport}:7`, gameId: 7, game: o.game || GAME0, gameAt: Date.now(), data: rec, preds: o.preds || { pre: rec, live: null, half: null, live2: null }, phase: 'done',
    liveBox: o.box || null, liveTeamBox: o.tb || null, livePeriods: o.per || null, boxAt: Date.now() });
  X.view.lmode = 'pre'; X.view.tab = 'team';
  X.show = tab => { X.view.lmode = 'pre'; X.view.tab = tab; X.view.userTab = true; return String(X.predHtml()); };
  return X;
}

(async () => {
  // ── 1. the tab ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const X = screen(), ht = X.show('team'), nBest = X.sgpShown(PRE).best.length;
    const tabs = strip((ht.match(/<div class="tabs[^"]*">[^]*?<\/div>/) || [''])[0]);
    check('the Combos tab comes after Props, with the count of its best cards', new RegExp(`Props \\(\\d+\\) Combos \\(${nBest}\\) Projections`).test(tabs) && nBest >= 1, tabs);
    const hs = X.show('sgp'), txt = strip(hs);
    check('the intro, word for word', txt.includes('Same-game combos from this reading — every leg is a pick or a line the panel shows, at its own chance. Together counts how the legs move together in the reading\'s own numbers, not their chances multiplied. No odds, no prices.'));
    check('…the filter line while ⚙ "as Kalshi\'s combos list them" is on', txt.includes('Legs as Kalshi\'s combos list them — a side to win or to win by over N, an Over, a player\'s N+, both teams to score. Unders and + spreads: ⚙.'));
    check('…the sections: Best combos · the likeliest at your bar (60%+), Under your bar · the likeliest of each size from 35%', txt.includes('Best combos · the likeliest at your bar (60%+)') && (txt.includes('Under your bar · the likeliest of each size from 35%') || !X.sgpShown(PRE).under.length));
    check('…Your combo with its hint before any tap', txt.includes('Your combo Tap ＋ on any pick or safer line to build a combo — it\'s kept, followed live and graded.'));
    const card = hs.split('<div class="best sgp').slice(1).find(x => x.includes('<div class="h">Best ')) || ''; // (1.36: the demon's card comes first)
    check('…a card: "together" in its grade\'s colour, "alone, multiplied: N% — …" plain, its legs, the ties, the leg most likely to break it, Copy legs · Build from this',
      /· together <b class="g-[a-f]">\d+%<\/b>/.test(card) && /<span class="dim">· alone, multiplied: \d+% — (they move together|they move about independently|they pull apart)<\/span>/.test(card) && /Ties: /.test(strip(card)) && /Most likely to break it: /.test(strip(card)) && /data-act="sgpCopy"/.test(card) && /data-act="sgpFrom"/.test(card), strip(card).slice(0, 400));
    check('…no live %, no NaN — on every tab', ['team', 'props', 'sgp', 'proj'].every(t => { const h = X.show(t); return !LIVE_PCT.test(strip(h)) && !odd(h); }));
    const S2 = mkStore(); S2.settings.sgpYes = false;
    const X2 = screen(S2), t2 = strip(X2.show('sgp'));
    check('⚙ filter off: no filter line, and the cards may hold an Under or a + spread', !t2.includes('Legs as Kalshi\'s combos list them') && X2.sgpShown(PRE).best.length >= nBest, X2.sgpShown(PRE).best.map(x => x.id));
    const S3 = mkStore(); S3.settings.sgp = false;
    const X3 = screen(S3), h3 = X3.show('team');
    check('⚙ "Same-game combos" off: no tab, no teaser, no ＋', !/Combos/.test(strip((h3.match(/<div class="tabs[^"]*">[^]*?<\/div>/) || [''])[0])) && !/sgpteaser|data-act="sgpAdd"/.test(h3) && !/Combos/.test(strip(X3.show('sgp')).slice(0, 60)));
    const old = { ...deep(PRE), sgp: undefined }, X4 = screen(mkStore(), { rec: old });
    check('a reading made before the combos: no tab', !/Combos/.test(strip((X4.show('team').match(/<div class="tabs[^"]*">[^]*?<\/div>/) || [''])[0])));
    const X5 = screen(mkStore(), { rec: old, preds: { pre: PRE, live: old, half: null, live2: null } });
    // (1.42 — the user: "once pre game makes the combo dont touch it": a later reading's tab shows the combos the pre-game reading made)
    check('…while another reading of the game has them: the tab shows the combos that reading made (1.42: the game keeps the pre-game reading\'s)', !strip(X5.show('sgp')).includes('Combos start with the next reading') && /Best \d/.test(strip(X5.show('sgp'))));
  }

  // ── 2. the teaser and the chips ────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const X = screen(), ht = X.show('team'), b = X.sgpShown(PRE).best.slice().sort((x, y) => y.size - x.size || y.c - x.c)[0];
    check('the teaser under Top picks: the best card with the most legs, together in its colour, a link to the tab', new RegExp(`<div class="sgpteaser">Best combo: ${b.legs.length} legs · together <span class="g-[a-f]">${Math.round(b.c)}%</span> · <button class="lnk" data-tab="sgp">Combos ›</button>`).test(ht), (ht.match(/<div class="sgpteaser">.*?<\/div>/) || [''])[0]);
    const chips = [...ht.matchAll(/data-act="sgpAdd" data-r="([^"]+)"/g)].map(x => x[1]);
    check('＋ on the shown rows whose line can be a leg — every chip\'s ref is one of the reading\'s legs', chips.length >= 4 && chips.every(r => PRE.sgp.ok.includes(r)), chips);
  }

  // ── 3. the builder ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const store = mkStore(), X = screen(store);
    X.show('team');
    tap(X, 'sgpAdd', { r: 'T3' }); tap(X, 'sgpAdd', { r: 'T4' });
    const o = store['sgp:nba:7'], c = o?.combos.find(z => z.id === o.open);
    check('＋ twice: your combo kept in sgp:nba:7 — two legs, priced and frozen (together, multiplied, lift, the leg most likely to break it)', !!c && c.legs.map(l => l.ref).join() === 'T3,T4' && Number.isFinite(c.c) && Number.isFinite(c.ind) && Number.isFinite(c.lift) && !!c.weak && c.at === PRE.at, c);
    const ht = X.show('team');
    check('…the chips on those rows say ✓ (in your combo), the teaser shows your combo', /data-act="sgpAdd" data-r="T3"[^>]*>✓<|data-r="T3"[^>]*title="In your combo/.test(ht) && /<div class="sgpteaser">Your combo: 2 legs · together <span class="g-[a-f]">\d+%<\/span>/.test(ht), (ht.match(/<button class="sgpadd[^>]*data-r="T3"[^>]*>[^<]*</) || [''])[0]);
    const hs = strip(X.show('sgp'));
    check('…the tab: "Your combo · 2 legs" with its together line', /Your combo · 2 legs · together \d+%/.test(hs), hs.slice(0, 600));
    const X2 = screen(store);
    check('…a second tab (the same storage) sees it', /Your combo · 2 legs/.test(strip(X2.show('sgp'))));
    tap(X, 'sgpAdd', { r: 'T3' });
    check('＋ again on a leg in the combo takes it out (said so)', store['sgp:nba:7'].combos.find(z => z.id === store['sgp:nba:7'].open).legs.map(l => l.ref).join() === 'T4' && /Total Points.*taken out of your combo/.test(strip(X.show('sgp'))));
    if (PRE.sgp.ok.includes('T2') && PRE.sgp.ok.includes('T2A')) {
      tap(X, 'sgpAdd', { r: 'T2' }); tap(X, 'sgpAdd', { r: 'T2A' });
      const legs = store['sgp:nba:7'].combos.find(z => z.id === store['sgp:nba:7'].open).legs.map(l => l.ref);
      check('a line of the same bet replaces the other: "… replaces … — a combo holds one line of a bet."', legs.includes('T2A') && !legs.includes('T2') && /replaces .* — a combo holds one line of a bet\./.test(strip(X.show('sgp'))), legs);
    } else check('(the fixture shows no spread with its safer line as legs — the replace message is checked in the browser test)', true);
    const under = PRE.sgp.ok.find(r => !PRE.sgp.leg[r].y && /^gP/.test(r));
    if (under) { tap(X, 'sgpAdd', { r: under }); check('a leg Kalshi\'s combos may not list, with the filter on: added, and said so', /Kalshi's combos may not list it\./.test(strip(X.show('sgp'))), under); }
    for (const r of PRE.sgp.ok) { const c2 = store['sgp:nba:7'].combos.find(z => z.id === store['sgp:nba:7'].open); if (c2.legs.length >= X.SGP_MINE_MAX) break; tap(X, 'sgpAdd', { r }); }
    const extra = PRE.sgp.ok.find(r => !store['sgp:nba:7'].combos.find(z => z.id === store['sgp:nba:7'].open).legs.some(l => l.ref === r) && !/^T2/.test(r));
    const n0 = store['sgp:nba:7'].combos.find(z => z.id === store['sgp:nba:7'].open).legs.length;
    tap(X, 'sgpAdd', { r: extra });
    const full = strip(X.show('sgp'));
    check('six legs at most: "A combo here holds up to 6 legs." (or a reason it can\'t go with the others)', n0 <= 6 && store['sgp:nba:7'].combos.find(z => z.id === store['sgp:nba:7'].open).legs.length === n0 && /A combo here holds up to 6 legs\.|can't both win|replaces/.test(full), { n0, extra });
    clip.length = 0;
    const open = store['sgp:nba:7'].open;
    tap(X, 'sgpCopy', { id: open, w: 'mine' });
    const lines = (clip[0] || '').split('\n');
    check('Copy legs: "BOS @ DAL — same-game combo, N legs", "together N% as read pre-game (no odds)", then each leg as an exchange lists it', /^BOS @ DAL — same-game combo, \d legs$/.test(lines[0]) && /^together \d+% as read pre-game \(no odds\)$/.test(lines[1]) && lines.slice(2).every((l, i) => l.startsWith(`${i + 1}. `)) && lines.length >= 4 && !odd(clip[0]), clip[0]);
    tap(X, 'sgpNew');
    const o2 = store['sgp:nba:7'], kept = o2.combos.find(z => z.id === open);
    check('New combo: the one built is kept (2+ legs) under "Your combos", a fresh one opens', !!kept && !kept.rm && o2.open !== open && /Your combos/.test(strip(X.show('sgp'))));
    tap(X, 'sgpRm', { id: open });
    check('Remove: the combo is gone (kept as removed, so another tab\'s copy can\'t bring it back)', !!store['sgp:nba:7'].combos.find(z => z.id === open).rm && !/Your combos/.test(strip(X.show('sgp'))));
    const best = PRE.sgp.list.find(x => x.w === 'best');
    tap(X, 'sgpFrom', { id: best.id });
    const o3 = store['sgp:nba:7'], c3 = o3.combos.find(z => z.id === o3.open);
    check('Build from this: your combo opens with that card\'s legs, priced as the card was', c3 && c3.legs.map(l => l.ref).join() === best.legs.join() && Math.abs(c3.c - best.c) <= 1, { c3: c3 && c3.c, best: best.c });
  }

  // ── 4. another reading's combo ────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const mL = moment(FX.nba(), 0.5), bL = build(S0, mL, { at: PRE.at + 3600e3 }), LIVE = { ...deep(bL.saved), kind: 'live', bar: T, sport: 'nba', at: PRE.at + 3600e3 };
    const store = mkStore(); if (V153) store.settings.sgpYes = false; // (1.53: the in-game reading's alt-line combos here hold an Under — shown with every leg, as the kept one's replacement)
    const X = screen(store, { rec: PRE });
    X.show('team'); tap(X, 'sgpAdd', { r: 'T3' }); tap(X, 'sgpAdd', { r: 'T4' });
    const first = store['sgp:nba:7'].open;
    // (1.69.0 (a): the fixture's box rows carry a display name only, which findBox could not read before 1.69.0 — every player was "not in
    //  the box", and that alone made the kept combo's Assists legs fall. Now the box is read, the fall is made real: the players of the kept
    //  combos' Assists legs have no assists at half time.)
    const astPl = new Set(); for (const x of PRE.sgp.list || []) for (const l of x.legs || []) { const z = X.sgpRow(PRE, typeof l === 'string' ? l : l?.ref); if (z && z[1] && /Assist/.test(z[0].market) && !/\+/.test(z[0].market)) astPl.add(z[0].player); }
    const boxY = mL.box.map(b => astPl.has(b.player?.displayName) ? { ...b, statValues: b.statValues.map(v => (v.label === 'ast' ? { ...v, value: '0' } : v)) } : b);
    const Y = screen(store, { rec: LIVE, preds: { pre: PRE, live: LIVE, half: null, live2: null }, game: mL.game, box: boxY, tb: mL.tb, per: mL.per });
    const hl = Y.show('sgp');
    check('an in-game reading\'s tab keeps the pre-game reading\'s combos (1.42 — no "as read at" an in-game moment, its own combos only in place of one failing)', !/Chances as read at \d+-\d+/.test(strip(hl)) && /Your combo · 2 legs/.test(strip(hl)), strip(hl).slice(0, 200));
    // (1.42) the combos the game keeps: the pre-game reading's — an in-game reading's only in place of one failing
    check('1.42: the reading whose combos the game keeps is the pre-game one (an in-game reading of it, or one alone: its own)', Y.sgpComboRec(LIVE) === PRE && Y.sgpComboRec(PRE) === PRE && (() => { const Z = screen(mkStore(), { rec: LIVE, preds: { pre: null, live: LIVE, half: null, live2: null } }); return Z.sgpComboRec(LIVE) === LIVE; })());
    const fails = [...(PRE.sgp.list || []), ...(PRE.sgp.demon || [])].filter(x => Y.sgpFailing(PRE, x));
    check('…a kept combo failing badly at the in-game moment (its legs now far under where they were read — here two Assists legs read ~88% now ~45%) gives way to the in-game reading\'s, said so; Copy legs only on it (building stays on the kept reading)', fails.length > 0 && /— its legs have fallen far below where they were read — replaced by the 58-55 reading's/.test(strip(hl)) && /data-act="sgpCopy" data-id="[^"]*" data-at="\d+"/.test(hl) && !/data-act="sgpFrom" data-id="[^"]*" data-at=/.test(hl), fails.length);
    check('…and none at the reading\'s own moment before the game (sgpFailing reads nothing until the game is on)', (() => { const Z = screen(mkStore(), { rec: PRE }); return [...(PRE.sgp.list || [])].every(x => Z.sgpFailing(PRE, x) == null); })());
    // (1.42 review) the tab's count is the kept reading's; a reading that made no combos is never the kept one; ind a whole percent;
    // your combos on the game's other readings listed on the kept reading's tab
    check('1.42 review: "Combos (N)" counts the combos the tab draws — the kept reading\'s', (() => { const tb = (Y.show('team').match(/data-tab="sgp"[^>]*>Combos \((\d+)\)/) || [])[1]; return +tb === Y.sgpShown(PRE).best.length; })());
    check('…a reading that made no combos (no line at its bar) is never the one kept', (() => { const P0 = { ...deep(PRE), sgp: { ...PRE.sgp, list: [], demon: [], prep: null } }; const Z = screen(mkStore(), { rec: LIVE, preds: { pre: P0, live: LIVE, half: null, live2: null } }); return Z.sgpComboRec(LIVE) === LIVE; })());
    check('…ind is a whole percent: a combo read at 1% multiplied isn\'t "failing" because its legs now multiply to ~20%', Y.sgpFailing(PRE, { ...PRE.sgp.list[0], ind: 1 }) == null);
    {
      const st2 = mkStore(); st2['sgp:nba:7'] = { v: 1, open: null, combos: [{ id: 'mL1', at: LIVE.at, legs: LIVE.sgp.ok.slice(0, 2).map(ref => ({ ref, c: 80 })), c: 60, ind: 64, made: Date.now() }] };
      const W = screen(st2, { rec: LIVE, preds: { pre: PRE, live: LIVE, half: null, live2: null }, game: mL.game, box: mL.box, tb: mL.tb, per: mL.per }), hw = W.show('sgp');
      check('…your combo built on the in-game reading (before 1.42) is listed on the kept reading\'s tab, on its own reading\'s legs — its buttons name that reading', LIVE.sgp.ok.length < 2 || (/Your combos on the game's other readings/.test(strip(hw)) && /data-act="sgpCopy" data-id="mL1" data-at="\d+"/.test(hw)), strip(hw).slice(0, 300));
      st2['sgp:nba:7'] = { ...st2['sgp:nba:7'], open: 'mL1' }; const W2 = screen(st2, { rec: LIVE, preds: { pre: PRE, live: LIVE, half: null, live2: null }, game: mL.game, box: mL.box, tb: mL.tb, per: mL.per }), hw2 = W2.show('sgp');
      check('…still open there, its legs keep their × (acting on that reading — data-at), and it is named by its reading', LIVE.sgp.ok.length < 2 || (/data-act="sgpDel" data-r="[^"]*" data-id="mL1" data-at="\d+"/.test(hw2) && /Your combo · from the [^ ]+ reading/.test(strip(hw2)) && !/from the first look reading/.test(strip(hw2))), strip(hw2).slice(0, 300));
    }
    // (1.42) the ＋ chips stay on the reading whose combos the game keeps: none on the in-game reading's own cards
    Y.view.lmode = 'slot'; Y.view.which = 'live'; Y.view.tab = 'team'; Y.view.userTab = true; const yc = String(Y.predHtml());
    check('＋ only on the pre-game reading\'s lines (1.42): the in-game reading\'s own cards offer none, and your pre-game combo stays open', !/data-act="sgpAdd"/.test(yc) && store['sgp:nba:7'].open === first);
    {
      const L2 = { ...LIVE, pred: { ...LIVE.pred, team_picks: [], player_props: [] }, gen: null, earlier: [{ at: PRE.at, what: 'pre-game', live: null, names: PRE.names, sport: 'nba', pred: { team_picks: PRE.pred.team_picks, player_props: PRE.pred.player_props } }] }; // (the pre-game picks this reading kept as earlier ones)
      const Z = screen(store, { rec: L2, preds: { pre: PRE, live: L2, half: null, live2: null }, game: mL.game, box: mL.box, tb: mL.tb, per: mL.per });
      Z.view.lmode = 'slot'; Z.view.which = 'live'; Z.view.tab = 'team'; Z.view.userTab = true; const zh = String(Z.predHtml());
      const chips = [...zh.matchAll(/<div class="wrow">(?:(?!<div class="wrow">)[^])*?data-act="sgpAdd" data-r="([^"]+)"/g)].map(m => m[1]);
      check('1.43: ＋ on the earlier rows of the kept reading — the pre-game picks listed under an in-game reading\'s own cards — on that reading\'s own legs', chips.length > 0 && chips.every(ref => PRE.sgp.ok.includes(ref)), chips);
    }
  }

  // ── 5. live and settled ────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    // the pre-game reading followed in the 3rd quarter: BOS 70 – DAL 62 with ~18 minutes left
    const g = { ...GAME0, status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 62 };
    const per = [{ label: '1st', sequence: 1, awayTeamScore: 30, homeTeamScore: 26 }, { label: '2nd', sequence: 2, awayTeamScore: 28, homeTeamScore: 25 }, { label: '3rd', sequence: 3, awayTeamScore: 12, homeTeamScore: 11 }];
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
    const box = [{ teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum', displayName: 'Jayson Tatum' }, statValues: sv({ min: 26, pts: 20, reb: 6, ast: 4, '3fg': '3/7' }) }, { teamId: 2, player: { firstName: 'Kyrie', lastName: 'Irving', displayName: 'Kyrie Irving' }, statValues: sv({ min: 27, pts: 15, ast: 2 }) },
      { teamId: 1, player: { firstName: 'Jaylen', lastName: 'Brown', displayName: 'Jaylen Brown' }, statValues: sv({ min: 25, pts: 14, reb: 5, ast: 2 }) }, { teamId: 2, player: { firstName: 'Luka', lastName: 'Doncic', displayName: 'Luka Doncic' }, statValues: sv({ min: 27, pts: 22, reb: 7, ast: 6, '3fg': '2/7' }) }];
    const tb = [{ teamId: 1, statValues: sv({ '3fg': '10/25', reb: 31 }) }, { teamId: 2, statValues: sv({ '3fg': '7/24', reb: 28 }) }];
    const X = screen(mkStore(), { game: g, box, tb, per }), hs = X.show('sgp'), t = strip(hs);
    check('live: each card says how many legs are in — "Live: w of n in, n−w to go"', /Live: \d of \d in, \d to go/.test(t), t.slice(0, 900));
    // (1.48 — the user: "have the percentages live for the combos same thing with demon": the combos' chances run live, as the Live cards')
    check('…the leg to watch with its live line in words and its gauge — the line itself without a live % (its chance is the leg\'s number on the card)', /Leg to watch — has \d+, needs \d+ more · [\d:.]+ left · on track for [\d.]+ · likely \d+–\d+/.test(t) && /class="lg[ "]/.test(hs) && !/Leg to watch[^·]*\d+% now/.test(t) && !odd(hs), t.slice(0, 1500));
    check('…and each card\'s chance now: "together N% now · read at M%" (1.48)', /together (\d+%|under 1%) now(?: \(about 1 in \d+\))? · read at \d+%/.test(t), t.slice(0, 900));
    const ht = X.show('team');
    check('…the teaser: "Best combo: w of n in · together N% now"', /<div class="sgpteaser">Best combo: \d of \d in · together <(b|span)[^>]*>(\d+%|under 1%)<\/(b|span)> now · /.test(ht), (ht.match(/<div class="sgpteaser">.*?<\/div>/) || [''])[0]);

    // the final, reviewed: the card says how it ended, the teaser too; Results joins the tabs — seven on one row
    const fin = { ...GAME0, status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 118, homeTeamScore: 104 };
    const fper = [...per.slice(0, 2), { label: '3rd', sequence: 3, awayTeamScore: 30, homeTeamScore: 25 }, { label: '4th', sequence: 4, awayTeamScore: 30, homeTeamScore: 28 }];
    const fbox = box.map(b => ({ ...b, statValues: b.statValues.map(s => ({ ...s, value: /^\d+$/.test(s.value) ? String(Math.round(+s.value * 1.4)) : s.value })) }));
    const stats = { playerBoxScores: fbox, gameBoxScore: { periods: fper, teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': '16/40', reb: 46 }) }, { teamId: 2, statValues: sv({ '3fg': '11/35', reb: 41 }) }] } };
    const G = X.gradeSgp(PRE, 'nba', fin, stats, false, [], null), done = { ...deep(PRE), ended: true, graded: { at: Date.now(), picks: [], projections: [], misses: [], summary: '', wins: 0, losses: 0, shown: { wins: 0, losses: 0, bar: T }, final: { away: 118, home: 104 }, sgp: X.sgpTally(G) } };
    const Y = screen(mkStore(), { rec: done, game: fin, box: fbox, tb: stats.gameBoxScore.teamBoxScores, per: fper }), hf = strip(Y.show('sgp'));
    check('settled: "✓ Won — all n legs in." / "✗ Lost — … lost (…)" on the cards, as the review graded them', (/✓ Won — all \d legs in\./.test(hf) || /✗ Lost — .+ lost/.test(hf)) && !odd(hf), hf.slice(0, 700));
    const hf2 = Y.show('team');
    check('…the teaser: "Best combo: ✓ won" or "✗ lost"; no ＋ on a final game', /<div class="sgpteaser">Best combo: (✓ won|✗ lost) · /.test(hf2) && !/data-act="sgpAdd"/.test(hf2));
    const tabs = (hf2.match(/<div class="tabs([^"]*)">([^]*?)<\/div>/) || []);
    check('…seven tabs (Results too) share one row: the "more" class', / more/.test(tabs[1] || '') && (tabs[2] || '').split('<button').length - 1 === 7, strip(tabs[0] || ''));
  }

  // ── 6. tennis, UFC and golf ────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    for (const sport of ['tennis', 'ufc', 'golf']) {
      const X = screen(mkStore(), { rec: { ...deep(PRE), sport } });
      const h = X.show('team');
      check(`${sport}: no Combos tab, no teaser, no ＋ (even with combos on the reading)`, !/>Combos/.test(h) && !/sgpteaser|data-act="sgpAdd"/.test(h));
    }
  }
  done();
})();
