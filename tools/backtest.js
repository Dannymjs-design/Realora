// (1.99.0: the panel no longer makes picks, so it saves no pack; this reads the ones saved before.)
// Reads a backtest pack (🔧 "Save the backtest pack" in the panel) and says how the readings in it actually did:
//   node tools/backtest.js <pack.json> [more packs…] [--sport nba] [--since 2026-11-01] [--set CAL_READS=4 --set CAL_MIN=20] [--json]
// A pack is numbers only — for each reviewed reading its sport, slot, times, version, bar and evidence figure, and for each graded pick
// its ref, its kind of market, the confidences (Claude's own → after the pick's own projection had its say → what the panel showed),
// whether it was shown and whether it won. No team, player, line or pick's words; no settings or keys.
// What it prints:
//   1. the steps after Claude: did each one make the numbers truer? (Brier score — lower is better — and said against hit)
//   2. said against hit by confidence band, and by kind of market (where the panel runs high or low)
//   3. what each bar would have shown (60 … 85): how many picks and how often they won
//   4. the same record by version, by slot (pre-game / in-game), by evidence level and for deep readings
//   6. (1.58.4) the pre-game shrink replayed the same way (psK / psPut — --set PS_R0=… tries another rule)
//   5. a replay of the learner's confidence check over the readings in the order they were reviewed, with the script's REAL functions
//      (calShift, calibNote, bandOk …) — and, with --set NAME=VALUE, the same replay under another rule beside it, so a change to the
//      check is tried on what actually happened before it ships.
//   7. (1.60) the losses by reading: do the misses of a reading's shown picks come in bunches?
//   8. (1.60) the off-script check replayed in review order (osRule / osPut — --set OS_MIN=… tries another rule): the lines leaning on
//      one game script against the rest, with and without the shift, and the rows shown with and without the cap.
//   9. (1.84.18, R-003) what a pack of 1.84.18 or later adds — nothing is printed for an older one, whose sections 1–8 are as they always were:
//      the script's own price of each line beside Claude's number, the lines the projection's check marked (it lowers none since 1.84.18),
//      how far the line is from the reading's own projection (in spreads), the cost saver, the models, the earlier lines kept grey, and what the
//      tracker said of each earlier reading's line as a new reading of the game landed.
//   10. (1.84.33) the three numbers counted beside the old steps, replayed with the script's own mpFold / mpFit / mpCard: each reading's own picks
//      said by the numbers the other games reviewed before it was made give (95 at most, a total before the game never lifted), beside Claude's
//      number as it came and what the panel showed then; the totals named at 85 before the game; the numbers now; and what the panel's own
//      switch (mpLook) would have decided on these games.
// Nothing is sent anywhere; the script is loaded the way the unit tests load it (tests/_script.js: timers never fire, any request throws).
'use strict';
const fs = require('fs'), path = require('path');
const { load } = require('../tests/_script');
const SCRIPT = path.join(__dirname, '..', 'real-predictor.user.js');

const args = process.argv.slice(2), files = [], sets = [], opt = { sport: null, since: 0, json: false };
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--sport') opt.sport = String(args[++i] || '').toLowerCase();
  else if (a === '--since') opt.since = Date.parse(args[++i] || '') || 0;
  else if (a === '--set') { const m = /^([A-Z][A-Z0-9_]*)=(-?\d+(?:\.\d+)?)$/.exec(args[++i] || ''); if (!m) { console.error('--set takes NAME=number (a constant of the script, e.g. CAL_READS=4)'); process.exit(2); } sets.push([m[1], m[2]]); }
  else if (a === '--json') opt.json = true;
  else if (a.startsWith('--')) { console.error(`unknown option ${a}`); process.exit(2); }
  else files.push(a);
}
if (!files.length) { console.error('usage: node tools/backtest.js <pack.json> [more packs…] [--sport nba] [--since 2026-11-01] [--set NAME=number] [--json]'); process.exit(2); }

/** The packs' readings, one each (the newest copy of a reading wins), oldest review first. */
function readPacks(list) {
  const by = new Map();
  for (const f of list) {
    let j = null; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.error(`${f}: could not be read as JSON (${e.message})`); process.exit(2); }
    if (!j || j.realPredictorBacktest !== 1 || !Array.isArray(j.rows)) { console.error(`${f}: not a backtest pack (🔧 "Save the backtest pack" makes one)`); process.exit(2); }
    for (const r of j.rows) { if (!r || typeof r.k !== 'string' || !Array.isArray(r.p)) continue; const old = by.get(r.k); if (!old || (+r.ga || 0) >= (+old.ga || 0)) by.set(r.k, r); }
  }
  return [...by.values()].filter(r => (!opt.sport || r.sp === opt.sport) && (+r.ga || +r.at || 0) >= opt.since).sort((a, b) => (+a.ga || 0) - (+b.ga || 0));
}

// ---- measures
const BANDS = ['50-54', '55-59', '60-64', '65-69', '70-74', '75-79', '80-84', '85-89', '90+'];
const bandOf = c => (c >= 90 ? '90+' : BANDS[Math.max(0, Math.min(7, Math.floor((c - 50) / 5)))]);
const tally = () => ({ n: 0, w: 0, said: 0, brier: 0 });
const add = (t, c, won) => { t.n++; t.w += won; t.said += c; t.brier += (c / 100 - won) ** 2; };
const pc = (a, b) => (b ? `${Math.round(100 * a / b)}%` : '—');
const line = t => (t.n ? `${String(t.n).padStart(5)} picks · said ${(t.said / t.n).toFixed(1)}% · hit ${(100 * t.w / t.n).toFixed(1)}% · ${(d => `${d > 0 ? '+' : ''}${d.toFixed(1)}`)(100 * t.w / t.n - t.said / t.n)} · Brier ${(t.brier / t.n).toFixed(4)}` : '    0 picks');
const pad = (s, n) => String(s).padEnd(n);
const verOf = v => (/^(\d+\.\d+)/.exec(String(v || '')) || [])[1] || '?';

/** A pick's three numbers: Claude's own → after its own projection's check → what the panel showed. null: not a pick the check covers. */
function stages(p) {
  const [, , fin, raw, own, , , flag] = p;
  if (flag === 'c' || flag === 'w' || !Number.isFinite(fin)) return null; // (carried picks are counted where they were picked; a who-wins row made from the winner is the winner)
  const checked = raw >= 50 ? raw : fin, claude = own >= 50 ? own : checked;
  if (!(claude >= 50)) return null; // (a pick is one Claude put at 50%+ — a pick a later step took under 50 is still in section 1: its biggest moves)
  return { claude, checked, fin, low: !(fin >= 50) };
}

function analyse(rows) {
  const R = { readings: rows.length, picks: 0, sports: {}, from: 0, to: 0, steps: { claude: tally(), checked: tally(), fin: tally() }, moved: { check: tally(), checkWas: tally(), cal: tally(), calWas: tally() },
    bands: {}, cats: {}, bars: {}, shown: tally(), ver: {}, slot: {}, ev: {}, deep: { deep: tally(), std: tally() }, own: { claude: tally(), script: tally(), panel: tally() } };
  for (const r of rows) {
    R.sports[r.sp] = (R.sports[r.sp] || 0) + 1; const t = +r.ga || +r.at || 0; if (t) { R.from = R.from ? Math.min(R.from, t) : t; R.to = Math.max(R.to, t); }
    const slot = r.kd === 'pre' && !r.lv ? 'pre-game' : 'in-game', evL = r.ev == null ? null : r.ev >= 95 ? 'all its usual material' : r.ev >= 80 ? 'most of it' : 'under 80%';
    for (const p of r.p) {
      const [, cat, fin, , , won, shown, flag] = p; R.picks++;
      const who = flag === 's' ? 'script' : flag === 'g' ? 'panel' : 'claude'; if (fin >= 50) add(R.own[who], fin, won);
      const s = stages(p); if (!s) continue;
      if (flag !== 's' && flag !== 'g') { // Claude's own picks through the steps
        add(R.steps.claude, s.claude, won); add(R.steps.checked, s.checked, won); add(R.steps.fin, s.fin, won);
        if (s.claude !== s.checked) { add(R.moved.checkWas, s.claude, won); add(R.moved.check, s.checked, won); }
        if (s.checked !== s.fin) { add(R.moved.calWas, s.checked, won); add(R.moved.cal, s.fin, won); }
      }
      if (s.low) continue; // (shown under 50%: no band, no bar)
      add((R.bands[bandOf(s.fin)] ||= tally()), s.fin, won); add((R.cats[cat || '?'] ||= tally()), s.fin, won);
      for (const b of [60, 65, 70, 75, 80, 85]) if (s.fin >= b) add((R.bars[b] ||= tally()), s.fin, won);
      if (shown) { add(R.shown, s.fin, won); add((R.ver[verOf(r.ver)] ||= tally()), s.fin, won); add((R.slot[slot] ||= tally()), s.fin, won); if (evL) add((R.ev[evL] ||= tally()), s.fin, won); if (slot === 'pre-game') add(R.deep[r.deep ? 'deep' : 'std'], s.fin, won); }
    }
  }
  return R;
}

/** The learner's confidence check replayed over the readings in review order, with the script's own functions.
 *  → { raw, replay, shipped } tallies over the picks the check covers (each pick is corrected from the record as it stood BEFORE its reading). */
// What each replayed section runs of the script — and so which of its numbers a --set can move there (1.60 review: one list for all three
// printed "with OS_MIN=60" over the learner's check and the shrink, which never read it, and refused OS_CAP, which section 8 reads itself).
const REPLAYED = { 5: ['calShift', 'calibNote', 'calibFade', 'kindFade', 'kindTable', 'bandOk', 'bandReads', 'fadeTable', 'calibBucket'], 6: ['psK', 'psPut'], 8: ['osRule', 'osPut', 'osLeanOf'] };
const REPLAY_OWN = { 8: ['OS_CAP', 'OS_SHARE'] }; // (read by the replay itself)
/** The numbers of the script a replayed section reads (so --set can say when a name is not one of them). */
function replayReads(sec) {
  const src = fs.readFileSync(SCRIPT, 'utf8'); let S = null; try { S = load(REPLAYED[sec], { settings: { minConf: 60, learn: true } }, { src }); } catch { return []; } // (a script from before the section's rule)
  const text = REPLAYED[sec].map(n => { try { return String(S[n]); } catch { return ''; } }).join('\n');
  return [...new Set([...(text.match(/\b[A-Z][A-Z0-9_]{2,}\b/g) || []), ...(REPLAY_OWN[sec] || [])])].filter(n => new RegExp(`\\b${n} = -?\\d+(?:\\.\\d+)?\\b`).test(src)).sort();
}
function replay(rows, setList) {
  let src = fs.readFileSync(SCRIPT, 'utf8'); const done = [];
  for (const [name, val] of setList) { const re = new RegExp(`\\b${name} = -?\\d+(?:\\.\\d+)?\\b`); if (!re.test(src)) { console.error(`--set ${name}: the script has no "${name} = <number>"`); process.exit(2); } src = src.replace(re, `${name} = ${val}`); done.push(`${name}=${val}`); }
  const S = load(['calShift', 'calibNote', 'calibFade', 'kindFade', 'kindTable'], { settings: { minConf: 60, learn: true } }, { src });
  const Ls = {}, T = { raw: tally(), replay: tally(), shipped: tally(), moved: 0 };
  for (const r of rows) {
    const L = (Ls[r.sp] ||= { calib: {}, calibBy: {}, calibKind: {}, calibScript: {} }), kd = r.kd === 'pre' && !r.lv ? 'pre' : 'live', seen = new Set(), notes = [];
    for (const p of r.p) {
      const [ref, cat, fin, raw, , won, , flag] = p; if (!(raw >= 50) || !(fin >= 50) || flag === 'c' || flag === 'w') continue;
      const script = flag === 's';
      let c = raw; try { c = raw + (script ? S.calShift(L.calibScript, raw) : S.calShift(L.calib, raw, L.calibBy[cat] || null, S.kindTable(L, kd))); } catch { c = raw; }
      c = Math.round(Math.max(50, Math.min(97, c)));
      add(T.raw, raw, won); add(T.replay, c, won); add(T.shipped, fin, won); if (c !== raw) T.moved++;
      notes.push([{ conf: raw, isAlt: /A$/.test(String(ref)), script, base: cat, it: null }, !!won]);
    }
    S.calibFade(L); S.kindFade(L, kd);
    for (const [x, won] of notes) S.calibNote(L, x, won, kd, seen);
  }
  return { sets: done, ...T };
}
/** 1.58.4 — the pre-game shrink replayed in review order with the script's own psK / psPut: each pre-game reading's own picks (Claude's lines
 *  and their safer lines — not the script's, the panel's, a carried one or the winner) said at 50 + k × (c − 50), k from every pre-game
 *  reading reviewed before it; c is the number before the shrink (a pick's 9th field where the shrink moved it). */
function psReplay(rows, setList) {
  let src = fs.readFileSync(SCRIPT, 'utf8'); const done = [];
  for (const [name, val] of setList) { const re = new RegExp(`\\b${name} = -?\\d+(?:\\.\\d+)?\\b`); if (re.test(src)) { src = src.replace(re, `${name} = ${val}`); done.push(`${name}=${val}`); } }
  const S = load(['psK', 'psPut', 'psEmpty'], { settings: { minConf: 60, learn: true } }, { src }), pool = S.psEmpty(), T = { raw: tally(), shrunk: tally(), shownRaw: tally(), shown: tally() };
  for (const r of rows) {
    if (!(r.kd === 'pre' && !r.lv)) continue;
    const who = new Set(r.p.filter(p => p[1] === 'moneyline').map(p => String(p[0]).toUpperCase())); // (a who-wins row is never shrunk — nor its safer line)
    const list = r.p.filter(p => !p[7] && !/^[WQ]/i.test(String(p[0])) && p[1] !== 'winner' && p[1] !== 'polls' && !who.has(String(p[0]).toUpperCase().replace(/A$/, ''))) /* (a team pick or a prop, its line or its safer line — a ref the pack could not keep is one too) */.map(p => ({ c: Number.isFinite(p[8]) ? p[8] : Number.isFinite(p[9]) ? p[9] : p[2], won: p[5], shown: p[6] })).filter(x => x.c >= 50 && x.c <= 100); // (1.60: where the shrink moved nothing but the off-script shift did, the number before that — a pick's 10th field)
    const k = S.psK(pool);
    for (const x of list) { const c2 = Math.round(50 + k * (x.c - 50)); add(T.raw, x.c, x.won); add(T.shrunk, c2, x.won); if (x.shown) { add(T.shownRaw, x.c, x.won); add(T.shown, c2, x.won); } }
    S.psPut(pool, list.map(x => [x.c, x.won]));
  }
  T.end = S.psK(pool); return { sets: done, ...T };
}

/** 1.60 — the pre-game readings' shown picks, reading by reading: how their losses are spread. → { games, picks, losses, top (the worst
 *  15% of the readings), held (the losses they hold), disp (the spread of losses from reading to reading over what picks missing each on
 *  its own — at the chance it showed — would give: 1 is no bunching) }, or null under 5 readings of 5+ shown picks. */
function bunch(rows) {
  const G = [];
  for (const r of rows) {
    if (!(r.kd === 'pre' && !r.lv)) continue;
    let n = 0, l = 0, e = 0, v = 0;
    for (const p of r.p) { const [, , fin, , , won, shown, flag] = p; if (!shown || flag === 'c' || flag === 'w' || !(fin >= 50)) continue; const q = 1 - fin / 100; n++; l += won ? 0 : 1; e += q; v += q * (1 - q); }
    if (n >= 5) G.push({ n, l, e, v });
  }
  if (G.length < 5) return null;
  const sum = f => G.reduce((a, g) => a + f(g), 0), top = Math.max(1, Math.round(G.length * 0.15)), exp = sum(g => g.v);
  return { games: G.length, picks: sum(g => g.n), losses: sum(g => g.l), top, held: G.slice().sort((a, b) => b.l - a.l).slice(0, top).reduce((a, g) => a + g.l, 0), disp: exp > 0 ? sum(g => (g.l - g.e) ** 2) / exp : null };
}
/** 1.60 — the off-script check replayed in review order with the script's own osRule / osPut: each pre-game reading made since 1.60 (its
 *  picks carry their worst script, their chance there and its cut — fields 11–13; the reading its final score) is read with the rule the
 *  readings reviewed before it give. The shift on the leaning lines; the cap on the rows shown, roughly (the strongest of a script kept —
 *  the panel folds rows first, which a pack cannot redo). */
function osReplay(rows, setList) {
  let src = fs.readFileSync(SCRIPT, 'utf8'); const done = [];
  for (const [name, val] of setList) { const re = new RegExp(`\\b${name} = -?\\d+(?:\\.\\d+)?\\b`); if (re.test(src)) { src = src.replace(re, `${name} = ${val}`); done.push(`${name}=${val}`); } }
  let S = null; try { S = load(['osRule', 'osPut', 'osEmpty', 'osCame', 'osLeanOf', 'OS_SCR', 'OS_CAP', 'OS_SHARE'], { settings: { minConf: 60, learn: true } }, { src }); } catch { return null; } // (a script from before 1.60)
  const rec = S.osEmpty(), T = { n: 0, lean: tally(), leanShift: tally(), rest: tally(), came: { n: 0, w: 0 }, not: { n: 0, w: 0 }, shown: { w: 0, l: 0 }, open: { w: 0, l: 0 }, capped: { w: 0, l: 0 } };
  const marked = p => p.length >= 13 && Number.isFinite(p[10]) && Number.isFinite(p[11]) && S.OS_SCR[p[10]];
  for (const r of rows) {
    if (!(r.kd === 'pre' && !r.lv) || !r.p.some(marked)) continue;
    const who = new Set(r.p.filter(p => p[1] === 'moneyline').map(p => String(p[0]).toUpperCase())), fsc = Array.isArray(r.fs) && r.fs.length === 2 ? r.fs : null;
    const rule = S.osRule(r.sp, rec), put = []; T.n++;
    for (const p of r.p) {
      if (!marked(p) || p[7] || /^[WQ]/i.test(String(p[0])) || who.has(String(p[0]).toUpperCase().replace(/A$/, ''))) continue; // (the lines the shift may move — as the shrink's)
      const c = Number.isFinite(p[9]) ? p[9] : p[2]; if (!(c >= 50 && c <= 100)) continue;
      const s = S.OS_SCR[p[10]], lean = !!S.osLeanOf([s, p[11]]), came = lean && fsc && Number.isFinite(p[12]) ? (S.osCame(s, p[12], fsc[0], fsc[1]) ? 1 : 0) : null;
      if (lean) { add(T.lean, c, p[5]); add(T.leanShift, rule && rule.shift < 0 ? Math.max(50, Math.round(c + rule.shift)) : c, p[5]); if (came != null) { const z = came ? T.came : T.not; z.n++; z.w += p[5]; } } else add(T.rest, c, p[5]);
      put.push([c, p[5], lean ? 1 : 0, came]);
    }
    // (1.60 review: a row the panel's own cap left out is marked not shown, with its 14th field 1 — the replay starts from the rows as
    //  they would stand with no cap at all, and counts its K from them)
    const shown = r.p.filter(p => (p[6] || p[13]) && p[7] !== 'c' && p[7] !== 'w'), K = Math.max(S.OS_CAP, Math.floor(S.OS_SHARE * shown.length)), by = {};
    for (const p of shown) { if (p[6]) T.shown[p[5] ? 'w' : 'l']++; T.open[p[5] ? 'w' : 'l']++; const lean = marked(p) && S.osLeanOf([S.OS_SCR[p[10]], p[11]]); if (!lean || !(rule && rule.cap)) T.capped[p[5] ? 'w' : 'l']++; else (by[lean] ||= []).push(p); }
    for (const xs of Object.values(by)) for (const p of xs.sort((a, b) => b[2] - a[2]).slice(0, K)) T.capped[p[5] ? 'w' : 'l']++;
    if (put.length) S.osPut(rec, { sp: r.sp, rows: put });
  }
  T.end = Object.keys(rec.s).sort().map(sp => { const R = S.osRule(sp, rec); return [sp, R ? { ready: R.ready, shift: R.shift, cap: R.cap } : null]; });
  return { sets: done, ...T };
}

/** 1.84.33 — the three numbers in the order the readings were made: each reading's own picks of Claude's (his number as it came, 50%+; a line of
 *  the panel's, a carried one, polls left out) and the script's safer lines, said by the numbers fitted on the OTHER games reviewed before it was
 *  made — as the card would say them (mpCard: 95 at most while there is game left, a total before the game never lifted; which later step cut a
 *  number the pack doesn't say) —, one entry a row and each bet once a game where the pack knows the bet (`x`, 1.84.18 on). From the first MP_GAMES games on.
 *  → tallies with their log-loss, whole, the newest third of games, before the game, in play; the totals before the game named at 85 (the main
 *  line, else its safer one); the script's safer lines; and what the panel's own rule (mpLook) would have decided on these games. */
function mpReplay(rows) {
  let S = null; try { S = load(['mpFold', 'mpFit', 'mpCard', 'mpPut', 'mpLook', 'mpSums', 'MP_GAMES'], { settings: { minConf: 60, learn: true } }, { src: fs.readFileSync(SCRIPT, 'utf8') }); } catch { return null; } // (a script from before 1.84.33)
  const M = { v: 1, at: 0, md: [], ct: [], g: {}, o: null, ot: 0 }, gkOf = r => r.k.split(':').slice(0, 2).join(':'), games = new Map(), order = [...new Set(rows.map(gkOf))], late = new Set(order.slice(Math.floor(order.length * 2 / 3)));
  const t2 = () => ({ claude: tally(), shown: tally(), three: tally() }), T = { all: t2(), late: t2(), pre: t2(), live: t2(), script: t2(), totals: t2(), moved: 0, bar: { 60: t2(), 75: t2(), 85: t2() } };
  const put = (t, c, won) => { add(t, c, won); const p = Math.max(0.015, Math.min(0.985, c / 100)); t.ll = (t.ll || 0) - Math.log(won ? p : 1 - p); }, put3 = (t, c, f, n, won) => { put(t.claude, c, won); put(t.shown, f, won); put(t.three, n, won); };
  const said = [...rows].sort((a, b) => (+a.at || 0) - (+b.at || 0)), done = rows.map(r => [+r.ga || 0, r]).sort((a, b) => a[0] - b[0]), kept = new Map(); let q = 0;
  const review = r => { const e = kept.get(r); if (!e) return; const gk = gkOf(r); if (!games.has(gk)) games.set(gk, []); games.get(gk).push(e); S.mpPut(M, gk, S.mpFold(M, games.get(gk))); if (!M.sw || !M.sw.on) S.mpLook(M); };
  for (const r of said) {
    while (q < done.length && done[q][0] < (+r.at || 0)) review(done[q++][1]); // (what was reviewed by the time it was made)
    const gk = gkOf(r), own = M.g[gk]; delete M.g[gk]; const F = S.mpFit(M), use = F.n >= S.MP_GAMES; if (own) M.g[gk] = own; // (never its own game)
    const pre = r.kd === 'pre' && !r.lv, md = r.pm || r.md || '', cx = { pre, md, late: !!r.lv && Number.isFinite(+r.fr) && !(+r.fr > 0.1) }, by = new Map(), tot = new Map(); let mainCat = '';
    r.p.forEach((p, i) => {
      const [ref, cat0, fin, raw, , won, shown, flag] = p, R = String(ref || `?${i}`).toUpperCase(), alt = /A$/.test(R) || cat0 === 'alt lines', base = R.replace(/A$/, ''); if (!alt) mainCat = cat0; const cat = alt && mainCat ? mainCat : cat0;
      if (flag === 'c' || flag === 'w' || flag === 'g' || cat0 === 'polls' || !(raw >= 50) || !Number.isFinite(fin)) return;
      const c = raw, who = !alt && (cat0 === 'winner' || cat0 === 'moneyline'), s = flag === 's', isTot = cat === 'total', f = Math.max(3, fin); let n = null;
      if (use) { n = S.mpCard(F, c, cx, { who, s, tot: isTot });
        if (s) put3(T.script, c, f, n, won); else { if (n !== c) T.moved++; for (const t of [T.all, ...(late.has(gk) ? [T.late] : []), pre ? T.pre : T.live]) put3(t, c, f, n, won);
          for (const b of [60, 75, 85]) { if (c >= b) put(T.bar[b].claude, c, won); if (fin >= b) put(T.bar[b].shown, fin, won); if (n >= b) put(T.bar[b].three, n, won); } }
        if (pre && isTot) { const o = tot.get(base) || {}; o[alt ? 'a' : 'm'] = { c, f, n, won }; tot.set(base, o); } }
      const o = by.get(base); if (o && (o.sh || !(shown || o.alt))) return;
      by.set(base, { k: (r.x && r.x[i] && r.x[i][0]) || `${base}|${r.k}`, c: Math.min(99, c), w: won, g: s ? 's' : pre && !who ? 'p' : 'c', cat: cat0, sh: shown, alt, ...(n != null ? { x: [f, n] } : {}) });
    });
    const named = [0, 0, 0]; for (const o of tot.values()) for (const [k, z] of [['c', 'claude'], ['f', 'shown'], ['n', 'three']]) { const e = o.m && o.m[k] >= 85 ? o.m : o.a && o.a[k] >= 85 ? o.a : null; if (!e) continue; put(T.totals[z], e[k], e.won); if (k === 'n') { named[0]++; named[1] += e.won; named[2] += 85; } }
    if (by.size) kept.set(r, { at: +r.at || 0, t: +r.st || +r.at || 0, md, rows: [...by.values()], gen: null, ...(named[0] ? { tots: named } : {}) });
  }
  while (q < done.length) review(done[q++][1]);
  T.end = S.mpFit(M); T.say = pre => [60, 70, 80, 90].map(c => `${c} → ${S.mpCard(T.end, c, { pre })}`).join(' · '); T.games = order.length; T.sw = M.sw; T.x = S.mpSums(M).x; return T;
}

/** (1.84.18) The fields a newer pack adds (rows with `x`): one entry a pick — [key, the script's own price, distance in spreads, marked] — and
 *  `prev`: [key, slot, said, the tracker's price, the number shown] of each earlier line as this reading landed. null when no row has them. */
const SLOT_OF = ['', ':live', ':half', ':live2'];
const DISTS = [['the other side of it', -Infinity, 0], ['0 – 0.5', 0, 0.5], ['0.5 – 1', 0.5, 1], ['1 – 1.5', 1, 1.5], ['1.5+', 1.5, Infinity]];
function fieldsOf(rows) {
  const has = rows.filter(r => Array.isArray(r.x)); if (!has.length) return null;
  const F = { readings: has.length, priced: { said: tally(), own: tally() }, marked: { said: tally(), own: tally() }, dist: {}, distPre: {}, saver: {}, model: {}, picksModel: {}, kept: tally(), prev: { tracker: tally(), shown: tally(), said: tally() } };
  const won = new Map(); for (const r of has) r.p.forEach((p, i) => { const e = r.x[i]; if (e && e[0]) won.set(`${r.k}|${e[0]}`, p[5]); });
  for (const r of has) {
    r.p.forEach((p, i) => {
      const [, cat, fin, , , w, shown, flag] = p, e = r.x[i] || [null, null, null, null];
      if (flag === 'c' && !shown && /^props/.test(String(cat)) && fin >= 50) add(F.kept, fin, w);
      if (flag || !(fin >= 50)) return; // (Claude's own picks)
      if (Number.isFinite(e[1])) { add(F.priced.said, fin, w); add(F.priced.own, e[1], w); if (e[3] === 1) { add(F.marked.said, fin, w); add(F.marked.own, e[1], w); } }
      if (!shown) return;
      const d = Number.isFinite(e[2]) ? DISTS.find(([, a, b]) => e[2] >= a && e[2] < b) : null; if (d) add((F.dist[d[0]] ||= tally()), fin, w);
      if (d && r.kd === 'pre' && !r.lv && /^props over/.test(String(cat))) add((F.distPre[d[0]] ||= tally()), fin, w);
      if (r.sv != null) add((F.saver[r.sv ? 'with the cost saver' : 'without it'] ||= tally()), fin, w);
      add((F.model[r.md || '?'] ||= tally()), fin, w); add((F.picksModel[r.pm || r.md || '?'] ||= tally()), fin, w);
    });
    const game = r.k.split(':').slice(0, 2).join(':');
    for (const q of Array.isArray(r.prev) ? r.prev : []) { const w = q[1] >= 0 ? won.get(`${game}${SLOT_OF[q[1]]}|${q[0]}`) : undefined; if (w == null || !(q[3] > 0 && q[3] < 100)) continue; add(F.prev.tracker, q[3], w); add(F.prev.shown, q[4], w); add(F.prev.said, q[2], w); } // (a line settled by then, or whose reading was not reviewed, says nothing)
  }
  return F;
}

const rows = readPacks(files);
if (!rows.length) { console.log('No reviewed readings in the pack for that choice.'); process.exit(0); }
// (--set tries a rule of the confidence check replayed below — a number that check never reads would print "no change" as if it had been tried)
const reads = sets.length ? { 5: replayReads(5), 6: replayReads(6), 8: replayReads(8) } : { 5: [], 6: [], 8: [] }, triedIn = sec => sets.filter(([n]) => reads[sec].includes(n));
const unread = sets.filter(([n]) => ![5, 6, 8].some(sec => reads[sec].includes(n))), tried = triedIn(5), tried6 = triedIn(6), tried8 = triedIn(8);
for (const [n] of unread) console.error(`--set ${n}: what is replayed here never reads ${n} — not tried. Section 5 reads: ${reads[5].join(', ')}. Section 6: ${reads[6].join(', ')}. Section 8: ${reads[8].join(', ')}.`);
const R = analyse(rows), base = replay(rows, []), alt = tried.length ? replay(rows, tried) : null, ps = psReplay(rows, []), psAlt = tried6.length ? psReplay(rows, tried6) : null, bu = bunch(rows), os = osReplay(rows, []), osAlt = tried8.length ? osReplay(rows, tried8) : null, FX = fieldsOf(rows);
if (opt.json) { console.log(JSON.stringify({ ...R, replay: { base, alt }, preShrink: { base: ps, alt: psAlt }, bunching: bu, offScript: { base: os, alt: osAlt }, ...(FX ? { fields: FX } : {}), threeNumbers: mpReplay(rows) }, null, 1)); process.exit(0); }

const day = t => (t ? new Date(t).toISOString().slice(0, 10) : '?');
const out = [];
out.push(`BACKTEST · ${R.readings} reviewed readings · ${R.picks} graded picks · ${day(R.from)} → ${day(R.to)} · ${Object.entries(R.sports).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`, '');
out.push('1. THE STEPS AFTER CLAUDE (Claude\'s own picks, 50%+; a lower Brier score is a truer number)',
  `   Claude's own number            ${line(R.steps.claude)}`,
  `   after its projection's check   ${line(R.steps.checked)}`,
  `   what the panel showed          ${line(R.steps.fin)}`,
  R.moved.check.n ? `   · the ${R.moved.check.n} picks the projection check moved: Brier ${(R.moved.checkWas.brier / R.moved.checkWas.n).toFixed(4)} → ${(R.moved.check.brier / R.moved.check.n).toFixed(4)} (said ${(R.moved.checkWas.said / R.moved.checkWas.n).toFixed(1)}% → ${(R.moved.check.said / R.moved.check.n).toFixed(1)}%, hit ${pc(R.moved.check.w, R.moved.check.n)})` : '   · the projection check moved no pick',
  R.moved.cal.n ? `   · the ${R.moved.cal.n} picks the later steps moved (track record, price check, caps): Brier ${(R.moved.calWas.brier / R.moved.calWas.n).toFixed(4)} → ${(R.moved.cal.brier / R.moved.cal.n).toFixed(4)} (said ${(R.moved.calWas.said / R.moved.calWas.n).toFixed(1)}% → ${(R.moved.cal.said / R.moved.cal.n).toFixed(1)}%, hit ${pc(R.moved.cal.w, R.moved.cal.n)})` : '   · the later steps moved no pick',
  `   by who made the line: Claude ${line(R.own.claude).trim()}`, `                         the script's safer lines ${line(R.own.script).trim()}`, `                         the panel's own lines ${line(R.own.panel).trim()}`, '');
out.push('2. SAID AGAINST HIT (what the panel showed as the confidence)', ...BANDS.filter(b => R.bands[b]).map(b => `   ${pad(b, 7)} ${line(R.bands[b])}`), '   by kind of market (20+ picks):',
  ...Object.entries(R.cats).filter(([, t]) => t.n >= 20).sort((a, b) => b[1].n - a[1].n).map(([k, t]) => `   ${pad(k, 22)} ${line(t)}`), '');
out.push('3. WHAT EACH BAR WOULD HAVE SHOWN (every graded pick at or above it — before one-row-a-bet folding)', ...[60, 65, 70, 75, 80, 85].filter(b => R.bars[b]).map(b => `   ${b}%+   ${line(R.bars[b])}`), `   shown at the bar each reading was made with: ${line(R.shown).trim()}`, '');
const block = (title, obj, order) => { const ks = (order || Object.keys(obj)).filter(k => obj[k] && obj[k].n); return ks.length ? [title, ...ks.map(k => `   ${pad(k, 24)} ${line(obj[k])}`), ''] : []; };
out.push(...block('4. THE PICKS SHOWN, BY VERSION', R.ver, Object.keys(R.ver).sort((a, b) => a.split('.').reduce((x, y) => x * 1000 + +y, 0) - b.split('.').reduce((x, y) => x * 1000 + +y, 0))),
  ...block('   BY SLOT', R.slot), ...block('   BY EVIDENCE (readings made since 1.58)', R.ev, ['all its usual material', 'most of it', 'under 80%']), ...block('   PRE-GAME: DEEP AGAINST STANDARD', { 'deep readings': R.deep.deep, 'standard readings': R.deep.std }));
const rp = (name, t) => `   ${pad(name, 34)} Brier ${(t.brier / Math.max(1, t.n)).toFixed(4)} · said ${(t.said / Math.max(1, t.n)).toFixed(1)}% · hit ${pc(t.w, t.n)}`;
out.push(`5. THE LEARNER'S CONFIDENCE CHECK, REPLAYED IN REVIEW ORDER (${base.raw.n} picks; each corrected from the record as it stood before its reading)`,
  rp('no correction at all', base.raw), rp(`the script's rules as they are (${base.moved} moved)`, base.replay), ...(alt ? [rp(`with ${alt.sets.join(', ')} (${alt.moved} moved)`, alt.replay)] : []), rp('what was shown at the time', base.shipped),
  '   (the replay starts from an empty record and leaves out what it cannot redo from numbers: the cap at a pick\'s own projection, the price check, the fade by days.',
  '    Compare its lines with each other — a rule that lowers the replay\'s Brier on your own readings is worth shipping; one that raises it is not.)', '');
if (ps.raw.n) out.push(`6. THE PRE-GAME SHRINK, REPLAYED IN REVIEW ORDER (1.58.4: ${ps.raw.n} pre-game picks of Claude's; each reading's factor from the ones reviewed before it — ${ps.end < 1 ? `${ps.end} now` : 'none yet'})`,
  rp('as they were', ps.raw), rp('shrunk', ps.shrunk), ...(psAlt && psAlt.sets.length ? [rp(`shrunk with ${psAlt.sets.join(', ')}`, psAlt.shrunk)] : []),
  rp('the ones shown, as they were', ps.shownRaw), rp('the ones shown, shrunk', ps.shown), '');
if (bu) out.push(`7. LOSSES BY READING (1.60: ${bu.games} pre-game readings with 5+ picks shown — do the misses come in bunches?)`,
  `   ${bu.picks} picks shown · ${bu.losses} lost — the worst ${bu.top} reading${bu.top > 1 ? 's' : ''} (15%) hold${bu.top > 1 ? '' : 's'} ${bu.held} of them (${pc(bu.held, bu.losses)})`,
  bu.disp != null ? `   the losses are spread ${bu.disp.toFixed(1)}× as wide from reading to reading as picks missing each on its own would be (1.0×: no bunching)` : '   (no spread to measure)', '');
if (os && os.n) { const wl = t => `${t.w}-${t.l}${t.w + t.l ? ` (${pc(t.w, t.w + t.l)})` : ''}`, of = t => (t.n ? `won ${t.w} of ${t.n} (${pc(t.w, t.n)})` : 'none yet');
  const sh = (o, name) => [rp(name, o.leanShift), `   ${pad('the rows shown, with the cap', 34)} ${wl(o.capped)}`];
  out.push(`8. THE OFF-SCRIPT CHECK, REPLAYED IN REVIEW ORDER (1.60: ${os.n} pre-game readings made since it; each read with the rule the ones reviewed before it give)`,
    rp('lines leaning on one game script', os.lean), rp('the other lines', os.rest), `   leaning lines whose script came: ${of(os.came)} · whose script did not: ${of(os.not)}`,
    ...sh(os, 'the leaning lines, with the shift'), `   ${pad('the rows shown, as they were', 34)} ${wl(os.shown)}`,
    ...(os.open.w + os.open.l !== os.shown.w + os.shown.l ? [`   ${pad('…with no cap at all', 34)} ${wl(os.open)}`] : []),
    ...(osAlt && osAlt.sets.length ? sh(osAlt, `with ${osAlt.sets.join(', ')}: the shift`) : []),
    `   what each sport's record switches on at the end: ${os.end.map(([sp, x]) => `${sp} ${!x ? '—' : !x.ready ? 'recording' : x.shift < 0 || x.cap ? [x.shift < 0 ? `shift ${x.shift}` : '', x.cap ? 'cap' : ''].filter(Boolean).join(' + ') : 'nothing'}`).join(' · ')}`,
    '   (the cap here keeps the strongest rows of a script among the rows shown or left out by the panel\'s own cap — the panel folds rows first, which numbers alone cannot redo)'); }
else if (bu) out.push('8. THE OFF-SCRIPT CHECK: no reading in the pack carries its marks yet (pre-game readings made on 1.60 or later, once reviewed).');
if (FX) {
  const ord = DISTS.map(d => d[0]);
  out.push('', `9. WHAT A PACK OF 1.84.18 ADDS (${FX.readings} readings)`,
    `   Claude's own picks, as said    ${line(FX.priced.said)}`, `   the script's own price of them ${line(FX.priced.own)}`,
    `   the projection's check marked  ${line(FX.marked.said)}`, ...(FX.marked.own.n ? [`   · the script's price of those  ${line(FX.marked.own)}`] : []),
    `   earlier props kept grey        ${line(FX.kept)}`,
    `   an earlier reading's lines, open as a new reading landed: the tracker ${line(FX.prev.tracker).trim()}`, `                         the number its card showed ${line(FX.prev.shown).trim()}`, `                         as the earlier reading said ${line(FX.prev.said).trim()}`, '',
    ...block('   THE PICKS SHOWN, BY HOW FAR THE PROJECTION IS PAST THE LINE (in spreads)', FX.dist, ord), ...block('   …player Overs before the game', FX.distPre, ord), ...block('   …BY THE COST SAVER', FX.saver), ...block('   …BY THE READING\'S MODEL', FX.model), ...block('   …BY THE MODEL OF THE PICKS', FX.picksModel));
}
const MP = mpReplay(rows);
if (MP && MP.all.claude.n) {
  const l3 = (name, t) => `   ${pad(name, 34)} ${line(t)} · log-loss ${(t.ll / t.n).toFixed(4)}`, set = (name, t) => (t.claude.n ? [`   ${name}`, l3('Claude\'s number as it came', t.claude), l3('what was shown at the time', t.shown), l3('the three numbers', t.three)] : []);
  out.push('', `10. THE THREE NUMBERS, REPLAYED (1.84.33: each reading by the numbers the other games reviewed before it give, 95 at most; ${MP.moved} picks moved; a lower log-loss is truer)`,
    ...set('every reading', MP.all), ...set('the newest third of the games', MP.late), ...set('before the game', MP.pre), ...set('in play', MP.live),
    ...[60, 75, 85].flatMap(b => set(`every line at ${b}% or more`, MP.bar[b])), ...set('totals before the game named at 85 (the main line, else its safer one)', MP.totals), ...set('the script\'s safer lines', MP.script),
    `   the numbers now (${MP.end.n} games): level ${MP.end.a}, slope ${MP.end.b}, before the game ${MP.end.d}${MP.end.s ? `; the script's safer lines ${MP.end.s[0]} (${MP.end.s[1]} games)` : ''}`, `   in play ${MP.say(false)}`, `   before the game ${MP.say(true)}`,
    `   the panel's own switch on these games (each bet once a game, one a row; ${MP.x[9]} games): log-loss shown ${(MP.x[1] / Math.max(1, MP.x[0])).toFixed(4)}, three ${(MP.x[2] / Math.max(1, MP.x[0])).toFixed(4)}; totals named ${MP.x[3]}, came in ${pc(MP.x[4], MP.x[3])} for a bar of ${(MP.x[5] / Math.max(1, MP.x[3])).toFixed(0)}: ${MP.sw && MP.sw.on ? `taken over after ${MP.sw.at}` : `beside after ${(MP.sw && MP.sw.no) || 0} looks`}`);
}
console.log(out.join('\n'));
