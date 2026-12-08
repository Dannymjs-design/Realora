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
const REPLAYED = ['calShift', 'calibNote', 'calibFade', 'kindFade', 'kindTable', 'bandOk', 'bandReads', 'fadeTable', 'calibBucket', 'psK', 'psPut'];
/** The numbers of the script the replayed check reads (so --set can say when a name is not one of them). */
function replayReads() {
  const src = fs.readFileSync(SCRIPT, 'utf8'), S = load(REPLAYED, { settings: { minConf: 60, learn: true } }, { src });
  const text = REPLAYED.map(n => { try { return String(S[n]); } catch { return ''; } }).join('\n');
  return [...new Set(text.match(/\b[A-Z][A-Z0-9_]{2,}\b/g) || [])].filter(n => new RegExp(`\\b${n} = -?\\d+(?:\\.\\d+)?\\b`).test(src)).sort();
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
    const list = r.p.filter(p => !p[7] && !/^[WQ]/i.test(String(p[0])) && p[1] !== 'winner' && p[1] !== 'polls' && !who.has(String(p[0]).toUpperCase().replace(/A$/, ''))) /* (a team pick or a prop, its line or its safer line — a ref the pack could not keep is one too) */.map(p => ({ c: Number.isFinite(p[8]) ? p[8] : p[2], won: p[5], shown: p[6] })).filter(x => x.c >= 50 && x.c <= 100);
    const k = S.psK(pool);
    for (const x of list) { const c2 = Math.round(50 + k * (x.c - 50)); add(T.raw, x.c, x.won); add(T.shrunk, c2, x.won); if (x.shown) { add(T.shownRaw, x.c, x.won); add(T.shown, c2, x.won); } }
    S.psPut(pool, list.map(x => [x.c, x.won]));
  }
  T.end = S.psK(pool); return { sets: done, ...T };
}

const rows = readPacks(files);
if (!rows.length) { console.log('No reviewed readings in the pack for that choice.'); process.exit(0); }
// (--set tries a rule of the confidence check replayed below — a number that check never reads would print "no change" as if it had been tried)
const reads = sets.length ? replayReads() : [], unread = sets.filter(([n]) => !reads.includes(n)), tried = sets.filter(([n]) => reads.includes(n));
for (const [n] of unread) console.error(`--set ${n}: the confidence check replayed here never reads ${n} — not tried. It reads: ${reads.join(', ')}.`);
const R = analyse(rows), base = replay(rows, []), alt = tried.length ? replay(rows, tried) : null, ps = psReplay(rows, []), psAlt = tried.length ? psReplay(rows, tried) : null;
if (opt.json) { console.log(JSON.stringify({ ...R, replay: { base, alt }, preShrink: { base: ps, alt: psAlt } }, null, 1)); process.exit(0); }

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
  rp('the ones shown, as they were', ps.shownRaw), rp('the ones shown, shrunk', ps.shown));
console.log(out.join('\n'));
