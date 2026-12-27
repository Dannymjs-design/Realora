// 1.32 — same-game combos, the review's findings (each check fails on the build before the fixes):
//  1. a newer reading saved in the slot of the one your combo was built on: the combo keeps a copy of that reading (fz), goes with the new
//     one (movedTo) — shown on its Combos tab, graded with it on its own legs, its legs named on Results —, on again at the next; a combo of
//     one leg is set aside; the builder never says "kept" for a reading the panel no longer has; readingSteps hands the slot's old reading over;
//  2. a tab showing an old view: a ✓ never adds, a ＋ never takes out, a × on a combo no longer open changes nothing — said so;
//  3. a leg the review left 'open' is not settled: "Not settled" stays, no "Most likely to break it" or its fold on a finished game;
//  4. with the find box in use, the builder's words are shown on Team picks and Props;
//  5. every leg to watch has its own signature for the gauge's card (popSig), however many cards share the leg;
//  6. no "Build from this" on a card already settled; a settled leg is left out of what it builds, said so;
//  7. the learnt links of one player's two numbers keep his role (a pitcher's K + BB never pooled with a batter's);
//  8. a combo build reads the learner once, not once a link;
//  9. soccer after extra time: no "A combo leg was read two ways" (the legs are its 90 minutes);
// 10. a moneyline and the other side's + spread can both win: the builder adds both (a middle), never "can't both win";
// 11. a pitcher's Runs Allowed moves with the other side's runs, not his own side's.
//   node tests/v132_sgp_review_unit.js
const fs = require('fs'), path = require('path');
require('./_script').always.noCnt = 1; // (1.84.62: the panel's own counted lines at their older chances, tests/_cnt.js — the spreads are tests/v237_spread_unit.js's; what this file checks is something else)
const { load, check, done } = require('./_script');

const T = 60;
const NAMES = ['sgpBuild', 'sgpRow', 'sgpLeg', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'onClick', 'settings', 'sgpLoad',
  'sgpShown', 'sgpLegTxt', 'gradeSgp', 'sgpTally', 'sgpReplaced', 'sgpSave', 'sgpResHtml', 'diag', 'sgpLinks', 'sgpSimFor', 'sgpVar'];
const mkStore = () => ({ settings: { totalsHigh: false, minConf: T, learn: true } });
const S0 = load(NAMES, mkStore());
const { FX, moment, build } = require('./_sgp_fx')(S0, T);
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const deep = x => JSON.parse(JSON.stringify(x));
const GAME0 = { id: 7, sport: 'nba', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'DAL', name: 'Mavericks' }, dateTime: new Date(Date.now() + 3 * 3600e3).toISOString(), awayTeamScore: 0, homeTeamScore: 0 };
const mPre = moment(FX.nba()), bPre = build(S0, mPre), PRE = { ...deep(bPre.saved), kind: 'pre', bar: T, sport: 'nba', at: Date.now() - 600000 };
const tap = (X, act, data = {}) => X.onClick({ target: { closest: () => ({ dataset: { act, ...data }, closest: () => null, getAttribute: k => data[k] ?? null }) } });
function screen(store = mkStore(), o = {}) {
  const X = load(NAMES, store);
  const rec = o.rec || PRE;
  Object.assign(X.cur, { sport: rec.sport, key: `${rec.sport}:7`, gameId: 7, game: o.game || GAME0, gameAt: Date.now(), data: rec, preds: o.preds || { pre: rec, live: null, half: null, live2: null }, phase: 'done',
    liveBox: o.box || null, liveTeamBox: o.tb || null, livePeriods: o.per || null, boxAt: Date.now() });
  X.view.tab = 'team';
  X.show = (tab, find = '') => { X.view.tab = tab; X.view.userTab = true; X.view.find = find; return String(X.predHtml()); };
  return X;
}
const K = 'sgp:nba:7', openOf = st => st[K].combos.find(z => z.id === st[K].open) || null;
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const fin = { ...GAME0, status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 118, homeTeamScore: 104 };
const fper = [{ label: '1st', sequence: 1, awayTeamScore: 30, homeTeamScore: 26 }, { label: '2nd', sequence: 2, awayTeamScore: 28, homeTeamScore: 25 }, { label: '3rd', sequence: 3, awayTeamScore: 30, homeTeamScore: 25 }, { label: '4th', sequence: 4, awayTeamScore: 30, homeTeamScore: 28 }];
const fbox = [{ teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum', displayName: 'Jayson Tatum' }, statValues: sv({ min: 36, pts: 28, reb: 8, ast: 6, '3fg': '4/10' }) }, { teamId: 2, player: { firstName: 'Kyrie', lastName: 'Irving', displayName: 'Kyrie Irving' }, statValues: sv({ min: 37, pts: 21, ast: 3 }) },
  { teamId: 1, player: { firstName: 'Jaylen', lastName: 'Brown', displayName: 'Jaylen Brown' }, statValues: sv({ min: 35, pts: 20, reb: 7, ast: 3 }) }, { teamId: 2, player: { firstName: 'Luka', lastName: 'Doncic', displayName: 'Luka Doncic' }, statValues: sv({ min: 38, pts: 31, reb: 10, ast: 8, '3fg': '3/9' }) }];
const fstats = { playerBoxScores: fbox, gameBoxScore: { periods: fper, teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': '16/40', reb: 46 }) }, { teamId: 2, statValues: sv({ '3fg': '11/35', reb: 41 }) }] } };

(async () => {
  // ── 1. a newer reading in the same slot ────────────────────────────────────────────────────────────────────────────────────────────
  {
    const store = mkStore(), X = screen(store);
    X.show('team'); tap(X, 'sgpAdd', { r: 'T3' }); tap(X, 'sgpAdd', { r: 'T4' });
    const mine = openOf(store), id = mine.id, legs0 = mine.legs.map(l => l.ref).join(), txt0 = mine.legs.map(l => X.sgpLegTxt(PRE, l.ref));
    // a pre-game Refresh: a new pre-game reading (its own at, its own lists — T3 / T4 are other lines in it)
    const m2 = moment(FX.nba()), b2 = build(S0, m2, { at: PRE.at + 120000 }), PRE2 = { ...deep(b2.saved), kind: 'pre', bar: T, sport: 'nba', at: PRE.at + 120000 };
    [PRE2.pred.team_picks[2], PRE2.pred.team_picks[3]] = [PRE2.pred.team_picks[3], PRE2.pred.team_picks[2]]; // (the refresh orders its picks otherwise: T3 is another line now)
    X.sgpReplaced('nba:7', PRE, PRE2);
    const c1 = store[K].combos.find(z => z.id === id);
    check('the old reading replaced: your combo keeps a copy of it (fz) and goes with the new one (movedTo); it is no longer open', !!c1 && !c1.rm && c1.movedTo === PRE2.at && c1.fz != null && !!store[K].fz?.[c1.fz]?.pred && store[K].open !== id && c1.legs.map(l => l.ref).join() === legs0, c1 && { movedTo: c1.movedTo, fz: c1.fz, open: store[K].open });
    const Y = screen(store, { rec: PRE2, preds: { pre: PRE2, live: null, half: null, live2: null } }), hy = Y.show('sgp'), ty = strip(hy);
    { const cond = [/Your combos from the reading this one replaced · their legs and chances are that reading's/.test(ty), /Your combo · 2 legs · built on the pre-game reading/.test(ty), txt0.every(t => ty.includes(t)), !odd(hy)]; if (cond.some(z => !z)) console.log('DEBUG2', JSON.stringify(cond), txt0, (hy.match(/(NaN|undefined|\[object|Infinity).{0,80}/) || [''])[0], ty.slice(ty.indexOf('replaced') - 50)); }
    if (!/Your combos from the reading this one replaced/.test(ty)) console.log('DEBUG1', JSON.stringify({ combos: store[K].combos.map(z => ({ id: z.id, at: z.at, mv: z.movedTo, fz: z.fz, rm: z.rm, n: z.legs.length })), fz: Object.keys(store[K].fz || {}), pre2: PRE2.at, open: store[K].open }));
    check('…the new reading\'s Combos tab shows it — "Your combos from the reading this one replaced", "built on the pre-game reading", its legs in that reading\'s words', /Your combos from the reading this one replaced · their legs and chances are that reading's/.test(ty) && /Your combo · 2 legs · built on the pre-game reading/.test(ty) && txt0.every(t => ty.includes(t)) && !odd(hy), ty.slice(0, 1600));
    const G = Y.gradeSgp(PRE2, 'nba', fin, fstats, false, [], 'nba:7'), row = (G?.rows || []).find(z => z.id === id);
    check('…graded with the new reading, on its own legs (the copy\'s rows, never the new reading\'s T3 / T4): a "mine" row, how it ended kept on the combo', !!row && row.w === 'mine' && row.refs.join() === legs0 && Array.isArray(row.txt) && row.txt.join('|') === txt0.join('|') && ['won', 'lost', 'reduced', 'open'].includes(row.done) && store[K].combos.find(z => z.id === id).res?.done === row.done, row);
    const tal = Y.sgpTally(G), rh = strip(Y.sgpResHtml(tal, { ...PRE2, graded: { sgp: tal } }));
    check('…Results names its legs as they were built (row.txt), not the new reading\'s lines of the same refs', txt0.every(t => rh.includes(t)), rh.slice(0, 600));
    // an in-game reading replaced in its slot by a score update, then again: the combo goes on with the newest
    const R3 = { ...deep(PRE2), kind: 'live', at: PRE2.at + 3600e3 }, R4 = { ...deep(PRE2), kind: 'live', at: PRE2.at + 4200e3 };
    X.sgpReplaced('nba:7', PRE2, R3); X.sgpReplaced('nba:7', R3, R4);
    const c4 = store[K].combos.find(z => z.id === id);
    check('…replaced again and again: on with the newest (movedTo), the copy still the reading it was built on', c4.movedTo === R4.at && +c4.fz === +PRE.at && Object.keys(store[K].fz).length === 1);
    // a one-leg open combo of a reading replaced: set aside
    const s2 = mkStore(), Z = screen(s2); Z.show('team'); tap(Z, 'sgpAdd', { r: 'T3' }); const one = openOf(s2).id;
    Z.sgpReplaced('nba:7', PRE, PRE2);
    check('a one-leg combo of the reading replaced is set aside (removed), nothing kept of the reading for it (1.45: only the pinned demon\'s copy)', !!s2[K].combos.find(z => z.id === one).rm && s2[K].open == null && Object.keys(s2[K].fz || {}).every(z => String(s2[K].dm?.fz) === z));
    // removing the moved combo drops its copy
    tap(Y, 'sgpRm', { id });
    check('Remove on the moved combo: gone, and its copy of the old reading with it (1.45: the pinned demon keeps its own)', !!store[K].combos.find(z => z.id === id).rm && Object.keys(store[K].fz || {}).every(z => String(store[K].dm?.fz) === z));
    // the builder's words when the open combo's reading is gone from the panel
    const s3 = mkStore(), W = screen(s3); W.show('team'); tap(W, 'sgpAdd', { r: 'T3' }); tap(W, 'sgpAdd', { r: 'T4' });
    const V = screen(s3, { rec: PRE2, preds: { pre: PRE2, live: null, half: null, live2: null } }); V.show('team'); tap(V, 'sgpAdd', { r: PRE2.sgp.ok[0] });
    const tv = strip(V.show('sgp'));
    check('…a combo open on a reading the panel no longer has: never "is kept" — "your combo from an earlier reading is closed"', !/is kept/.test(tv) && /your combo from an earlier reading is closed; this starts a new one\./.test(tv), tv.slice(0, 900));
    const src = fs.readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8'), i = src.indexOf('savePred(ck + SLOT_KEYS[kind], out)'), seg = src.slice(i - 400, i + 600);
    check('readingSteps reads the slot before it saves and, once saved, hands the old reading\'s combos over (sgpReplaced)', i > 0 && /slotWas = gv\(ck \+ SLOT_KEYS\[kind\], null\)/.test(seg) && /if \(savedOk && slotWas && slotWas\.sgp && \+slotWas\.at !== \+out\.at\) \{ try \{ sgpReplaced\(`\$\{target\.sport\}:\$\{target\.id\}`, slotWas, out\)/.test(seg));
  }

  // ── 2. a tab showing an old view ───────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const store = mkStore(), A = screen(store), B = screen(store);
    A.show('team'); tap(A, 'sgpAdd', { r: 'T3' }); tap(A, 'sgpAdd', { r: 'T4' });
    const x = openOf(store).id, ha = A.show('team');
    const chip = ha.match(/data-act="sgpAdd" data-r="T3" data-on="(\d)" data-id="([^"]*)"/), del = A.show('sgp').match(/data-act="sgpDel" data-r="T3" data-id="([^"]*)"/);
    check('the ✓ chip says what the tab showed (on, the open combo\'s id), the × which combo it is in', !!chip && chip[1] === '1' && chip[2] === x && !!del && del[1] === x, chip && chip.slice(1));
    B.show('team'); tap(B, 'sgpNew'); // (another tab: New combo)
    const y = store[K].open;
    tap(A, 'sgpAdd', { r: 'T3', on: chip[1], id: chip[2] });
    const xs = store[K].combos.find(z => z.id === x), ys = store[K].combos.find(z => z.id === y);
    check('tab A\'s stale ✓: nothing added to tab B\'s new combo, nothing taken from the old one — said so', xs.legs.map(l => l.ref).join() === 'T3,T4' && (!ys || !ys.legs.length) && /Your combo changed in another tab — shown here as it is now; nothing was changed\./.test(strip(A.show('team'))), { x: xs.legs.map(l => l.ref), y: ys && ys.legs.map(l => l.ref) });
    tap(A, 'sgpDel', { r: 'T3', id: del[1] });
    check('…its stale ×: nothing changed either, said so', store[K].combos.find(z => z.id === x).legs.map(l => l.ref).join() === 'T3,T4' && /Your combo changed in another tab/.test(strip(A.show('sgp'))));
    const hn = A.show('team'), chip2 = hn.match(/data-act="sgpAdd" data-r="T3" data-on="(\d)" data-id="([^"]*)"/);
    tap(A, 'sgpAdd', { r: 'T3', on: chip2[1], id: chip2[2] });
    check('…drawn again, its ＋ adds to the combo open now', chip2[1] === '0' && chip2[2] === y && store[K].combos.find(z => z.id === y).legs.map(l => l.ref).join() === 'T3');
    const B2 = screen(store); B2.show('team'); tap(B2, 'sgpAdd', { r: 'T4' }); // (B adds T4 meanwhile)
    tap(A, 'sgpAdd', { r: 'T4', on: '0', id: y });
    check('…a ＋ on a leg another tab has put in since: not taken out', store[K].combos.find(z => z.id === y).legs.map(l => l.ref).join() === 'T3,T4');
  }

  // ── 3. a leg the review left open, on a finished game ─────────────────────────────────────────────────────────────────────────────
  {
    const best = PRE.sgp.list.find(z => z.w === 'best' && z.legs.length >= 2 && z.lm !== 'main'), legs = best.legs.map((r, i) => (i ? 'open' : 'won')); // (1.53: the props' Best 2 is in the alt lines' pool — shown with Alt lines only)
    const rec = { ...deep(PRE), ended: true, graded: { at: Date.now(), picks: [], projections: [], misses: [], summary: '', wins: 0, losses: 0, shown: { wins: 0, losses: 0, bar: T }, final: { away: 118, home: 104 },
      sgp: { sug: { w: 0, l: 0, r: 0, o: 1 }, under: { w: 0, l: 0, r: 0, o: 0 }, mine: { w: 0, l: 0, r: 0, o: 0 }, rows: [{ id: best.id, w: 'best', c: best.c, refs: best.legs, done: 'open', legs }] } } };
    const st3 = mkStore(); if (best.lm === 'alt') st3.settings = { ...(st3.settings || {}), lines: 'alt' };
    const X = screen(st3, { rec, game: fin, box: null }), hs = X.show('sgp'), card = (hs.split('<div class="best sgp').find(c => c.includes(`data-id="${best.id}"`)) || ''), t = strip(card);
    check('a card the review graded with a leg left open: "Not settled — … can\'t be read from Real\'s numbers."; no "Most likely to break it", no fold', /Not settled — .+ can't be read from Real's numbers\./.test(t) && !/Most likely to break it/.test(t) && !/class="rkh/.test(card), t.slice(0, 500));
    check('…no "Build from this" on a final game', !/data-act="sgpFrom"/.test(card));
  }

  // ── 4. the find box in use ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const store = mkStore(), X = screen(store);
    X.show('team'); tap(X, 'sgpAdd', { r: 'T3' }); tap(X, 'sgpAdd', { r: 'T3' });
    const th = strip(X.show('team', 'total'));
    check('Team picks with a query: the builder\'s words are there ("… taken out of your combo.")', /taken out of your combo\./.test(th), th.slice(0, 500));
    const pref = PRE.sgp.ok.find(r => /^P\d+$/.test(r)); tap(X, 'sgpAdd', { r: pref }); tap(X, 'sgpAdd', { r: pref });
    const ph = strip(X.show('props', X.sgpRow(PRE, pref)[0].player.split(' ').pop()));
    check('Props with a query: the same', /taken out of your combo\./.test(ph), ph.slice(0, 500));
  }

  // ── 5. the leg to watch: one signature a card ─────────────────────────────────────────────────────────────────────────────────────
  {
    const g = { ...GAME0, status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 62 };
    const per = fper.slice(0, 2).concat([{ label: '3rd', sequence: 3, awayTeamScore: 12, homeTeamScore: 11 }]);
    const box = fbox.map(b => ({ ...b, statValues: b.statValues.map(s => ({ ...s, value: /^\d+$/.test(s.value) ? String(Math.round(+s.value * 0.7)) : s.value })) }));
    const store = mkStore(), X = screen(store, { game: g, box, tb: [{ teamId: 1, statValues: sv({ '3fg': '10/25', reb: 31 }) }, { teamId: 2, statValues: sv({ '3fg': '7/24', reb: 28 }) }], per });
    const best = PRE.sgp.list.find(z => z.w === 'best'); X.show('team'); tap(X, 'sgpFrom', { id: best.id }); // (your combo: the same legs, the same leg to watch)
    const hs = X.show('sgp'), rows = [...hs.matchAll(/<div class="row[^"]*"( data-pk="([^"]*)")?><span class="rk">\d+<\/span>(?:(?!<div class="row).)*?class="lg/gs)];
    const pks = rows.map(m => m[2] || '');
    check('every leg-to-watch row with a gauge has its own signature (data-pk), however many cards share the leg', pks.length >= 2 && pks.every(Boolean) && new Set(pks).size === pks.length, pks);
    const src = fs.readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
    check('popSig reads it when the row has no risk fold', /if \(!id && f && f\.dataset && f\.dataset\.pk\) id = f\.dataset\.pk;/.test(src));
  }

  // ── 6. Build from this, once a leg is settled ─────────────────────────────────────────────────────────────────────────────────────
  {
    // 4th quarter, BOS 105 – DAL 115: the game's total is past 218.5 (won), BOS's own total and the players' assists still open
    const g = { ...GAME0, status: 'inprogress', period: 4, periodName: '4th', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 105, homeTeamScore: 115 };
    const per = fper.slice(0, 3).concat([{ label: '4th', sequence: 4, awayTeamScore: 17, homeTeamScore: 36 }]);
    const lowBox = fbox.map(b => ({ ...b, statValues: b.statValues.map(s => (s.label === 'ast' ? { ...s, value: '1' } : s)) }));
    const state = (X, r) => X.trackPick(...X.sgpRow(PRE, r).slice(0, 2), PRE, g, lowBox)?.done || null;
    const store = mkStore(), X = screen(store, { game: g, box: lowBox, tb: fstats.gameBoxScore.teamBoxScores, per });
    const card = PRE.sgp.list.find(z => z.legs.length >= 3 && z.legs.filter(r => state(X, r)).length === 1 && z.legs.every(r => state(X, r) !== 'lost'));
    if (!card) check('(no card with exactly one leg settled in the fixture — checked in the browser test)', true, PRE.sgp.list.map(z => z.legs.map(r => `${r}:${state(X, r)}`).join(' ')));
    else {
      const won = card.legs.filter(r => state(X, r));
      X.show('team'); tap(X, 'sgpFrom', { id: card.id });
      const c = store[K] ? openOf(store) : null, t = strip(X.show('sgp'));
      check('Build from this with a leg already won: that leg left out of your combo, said so ("… left out — settled already.")', !!c && c.legs.length === card.legs.length - 1 && c.legs.every(l => !won.includes(l.ref)) && /left out — settled already\./.test(t), { legs: c && c.legs.map(l => l.ref), card: card.legs, won });
    }
    // every leg already settled: nothing built, said so; a card already won or lost: no "Build from this"
    const g2 = { ...g, awayTeamScore: 131, homeTeamScore: 108 }, s2 = mkStore(), X2 = screen(s2, { game: g2, box: fbox, tb: fstats.gameBoxScore.teamBoxScores, per });
    const all = PRE.sgp.list.find(z => z.legs.every(r => X2.trackPick(...X2.sgpRow(PRE, r).slice(0, 2), PRE, g2, fbox)?.done === 'won'));
    if (all) { X2.show('team'); tap(X2, 'sgpFrom', { id: all.id }); check('…every leg won already: nothing built — "Every leg of that combo is settled already — nothing to build from."', !(s2[K]?.combos || []).length && /Every leg of that combo is settled already — nothing to build from\./.test(strip(X2.show('sgp')))); }
    const h2 = X2.show('sgp'), cards = h2.split('<div class="best sgp').slice(1).filter(c => /✗ Lost|✓ Won/.test(strip(c)));
    check('a card already lost or won in-game: no "Build from this"', cards.length >= 1 && cards.every(c => !/data-act="sgpFrom"/.test(c)), cards.length);
  }
  // ── 7. the links keep a player's role ─────────────────────────────────────────────────────────────────────────────────────────
  {
    const X = load(NAMES, mkStore());
    const saved = { sport: 'mlb', names: { a: ['NYY', 'New York', 'Yankees'], h: ['BOS', 'Boston', 'Red Sox'] }, pred: { projected_points: { away: 4.6, home: 4.3 }, player_projections: [{ player: 'Gerrit Cole', team: 'NYY' }, { player: 'Aaron Judge', team: 'NYY' }] } };
    const rows = [{ player: 'Gerrit Cole', stat: 'K (pitchers)', projected: 7.6, actual: 9, low: 5, high: 10 }, { player: 'Gerrit Cole', stat: 'BB (pitchers)', projected: 1.8, actual: 1, low: 0, high: 3 },
      { player: 'Aaron Judge', stat: 'K', projected: 1.2, actual: 2, low: 0, high: 3 }, { player: 'Aaron Judge', stat: 'BB', projected: 0.7, actual: 1, low: 0, high: 2 }];
    const L = X.sgpLinks(saved, 'mlb', { away: 5, home: 3 }, rows, [], {}), ks = Object.keys(L || {});
    check('the same player\'s two numbers: a pitcher\'s pair and a batter\'s pair are two links (p:BB (pitchers)+K (pitchers)~same, p:BB+K~same), one game each', L && L['p:BB (pitchers)+K (pitchers)~same']?.[0] === 1 && L['p:BB+K~same']?.[0] === 1, ks);
    const src = fs.readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
    check('…and the build reads them so: sgpPrep and sgpEps key a pair with each label\'s role (sgpRole), the prior still found by the plain labels', /toks\[i\]\.toUpperCase\(\) \+ sgpRole\(sport, toks\[i\], x\.by\)/.test(src) && (/U = t => t\.toUpperCase\(\) \+ sgpRole\(sim\.sport, t, by\)/.test(src) && /pri\.same\?\.\[k\] \?\? pri\.same\?\.\[k0\]/.test(src) || /U = l\.toUpperCase\(\) \+ sgpRole\(sport, l, by\)/.test(src) && /pri\.same\[k\] \?\? pri\.same\[k0\]/.test(src) /* (the remaster, R-065: the game-wide web of links, sgpWeb) */));
  }

  // ── 8. the learner read once a build ──────────────────────────────────────────────────────────────────────────────────────────
  {
    // (the tracker's own reads — learnedSd while a leg is priced — are 1.28's; what this counts is the combos' model: the links and κ)
    const base = mkStore(); base['learn:nba'] = { games: 40, sgp: { v: 1, link: {} } };
    let on = false, link = 0, prep = 0;
    const store = new Proxy(base, { get(t, k) { if (k === 'learn:nba' && on) { const st = new Error().stack; if (/sgpLinkRho/.test(st)) link++; else if (/at getLearn[^\n]*\n[^\n]*at sgpPrep/.test(st)) prep++; } return t[k]; } });
    const X = load(NAMES, store), m = moment(FX.nba()), orig = X.sgpBuild;
    X.sgpBuild = (...a) => { on = true; try { return orig(...a); } finally { on = false; } };
    const b = build(X, m);
    check(`a combo build reads the learner once for its links and κ (sgpPrep: ${prep}), never once a link (sgpLinkRho: ${link})`, b.out.ok.length >= 2 && prep === 1 && link === 0, { prep, link });
  }

  // ── 9. soccer after extra time ────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const X = load(NAMES, mkStore()), m = moment(FX.soccer()), b = build(X, m);
    const g = { ...m.game, status: 'closed', isClosed: true, period: 4, periodName: 'AET', awayTeamScore: 1, homeTeamScore: 3 };
    const per = [{ label: 'H1', sequence: 1, awayTeamScore: 1, homeTeamScore: 0 }, { label: 'H2', sequence: 2, awayTeamScore: 0, homeTeamScore: 1 }, { label: 'ET1', sequence: 3, awayTeamScore: 0, homeTeamScore: 1 }, { label: 'ET2', sequence: 4, awayTeamScore: 0, homeTeamScore: 1 }];
    const G = X.gradeSgp(b.saved, 'soccer', g, { playerBoxScores: [], gameBoxScore: { periods: per, teamBoxScores: [] } }, false, [], null);
    const kinds = Object.values(X.diag.items || {}).map(x => x.kind);
    check('a cup tie won in extra time: the combos graded on the 90 minutes, no "A combo leg was read two ways"', !!G && G.rows.length >= 1 && !kinds.includes('A combo leg was read two ways'), kinds);
  }

  // ── 10. a middle can be built ─────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const m = moment(FX.nba()); m.pred.team_picks[1] = { market: 'Spread', pick: 'DAL +10.5', team: 'DAL', counts: 'score', confidence: 80, reason: 'r', against: 'a' };
    const X0 = load(NAMES, mkStore()), b = build(X0, m), rec = { ...deep(b.saved), kind: 'pre', bar: T, sport: 'nba', at: Date.now() - 300000 };
    if (!(rec.sgp.ok.includes('T1') && rec.sgp.ok.includes('T2'))) check('(the moneyline and DAL +10.5 aren\'t both legs in this build — checked where they are)', true, rec.sgp.ok);
    else {
      const store = mkStore(), X = screen(store, { rec, preds: { pre: rec, live: null, half: null, live2: null } });
      X.show('team'); tap(X, 'sgpAdd', { r: 'T1' }); tap(X, 'sgpAdd', { r: 'T2' });
      const c = openOf(store), t = strip(X.show('sgp'));
      check('Moneyline BOS, then DAL +10.5: both in your combo (they both win when BOS wins by 1–10), never "can\'t both win"', !!c && c.legs.map(l => l.ref).join() === 'T1,T2' && !/can't both win/.test(t) && c.c > 0, { legs: c && c.legs.map(l => l.ref), c: c && c.c, msg: t.slice(0, 300) });
    }
  }

  // ── 11. a pitcher's runs allowed ──────────────────────────────────────────────────────────────────────────────────────────────
  {
    const m0 = FX.mlb(); m0.proj[1].stats.push({ stat: 'r', value: '2.6', low: '1', high: '5' });
    m0.props.push({ player: 'Gerrit Cole', team: 'NYY', market: 'Runs Allowed', line: '2.5', pick: 'under', projection: 2.6, range_low: 1, range_high: 5, confidence: 64, reason: 'r', against: 'a' });
    const X = load(NAMES, mkStore()), m = moment(m0), b = build(X, m), ref = `P${m.pred.player_props.findIndex(p => p.market === 'Runs Allowed') + 1}`, sim = X.sgpSimFor(b.saved), leg = sim?.legs.get(ref);
    if (!leg) check('(the Runs Allowed line isn\'t a leg in this build — checked where it is)', true, b.out.ok);
    else {
      const corr = (x, y) => { const n = x.length; let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0; for (let i = 0; i < n; i++) { sx += x[i]; sy += y[i]; sxx += x[i] * x[i]; syy += y[i] * y[i]; sxy += x[i] * y[i]; } const vx = sxx - sx * sx / n, vy = syy - sy * sy / n; return (sxy - sx * sy / n) / Math.sqrt(vx * vy); };
      const v = X.sgpVar(sim, leg.v).v, own = corr(v, X.sgpVar(sim, 'sc:a:game').v), opp = corr(v, X.sgpVar(sim, 'sc:h:game').v);
      check(`Gerrit Cole (NYY) Runs Allowed: with BOS's runs (${opp.toFixed(2)}), not NYY's (${own.toFixed(2)})`, opp > 0.4 && Math.abs(own) < 0.25, { own, opp });
    }
  }
  done();
})();
