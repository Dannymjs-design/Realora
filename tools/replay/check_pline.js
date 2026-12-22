#!/usr/bin/env node
// Self-check 5 (1.70.13 TA): the players' lines rebuilt from a finished game's plays (pline.js, through recon.js's { pb: true }) against
// what Real's own boxes said.
//   end  — at the end of N games a sport (evenly spaced over the split's TUNE ids, or --set=hold|all), each rebuilt column of each player
//          against Real's final box: exact / within 1, per sport and column; and basketball's summed team columns (reb, ast, pf) against
//          the final team box. Players Real's final box shows with a number the rebuild never met are counted ("missed").
//   live — on a recorded slate (WORK/snaps, or --snaps=<dir>): for each game that reached its final, at every recorded round in play the
//          lines rebuilt from the FINAL feed restricted to the plays (by id) the round's live feed held — what a backfill holds at that
//          moment — against Real's LIVE box of the same round (its rows, its team box); "below" = the rebuild behind Real's box, "above" =
//          ahead (Real's box lags in ~30-s batches). Fouls run late (no play of their own): reported, with their own floor.
// usage: WORK=… node tools/replay/check_pline.js [end|live|both] [--sport=nba,…] [--n=30] [--set=tune|hold|all] [--snaps=<dir>] [--json]
// Exits 2 when a column falls under its floor (FLOOR_END / FLOOR_LIVE below — set from TUNE's measure, RECON.md), 1 on a crash.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; }));
const MODE = process.argv.slice(2).find(a => !a.startsWith('--')) || 'both';
const W = require('./work'), BF = W.bf(), R = require('./recon'), { plineOf } = require('./pline');
const rdGz = f => { try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8')); } catch { return null; } };
const SPORTS = (A.sport || 'nba,ncaam,ncaaw,nhl,nfl,ncaaf,soccer').split(',');
// floors: a column measured under its floor fails the check (TUNE's measure is in RECON.md; a floor sits a few points under it)
// (the WNBA's team rebounds are reported without a floor: its team box counted team rebounds until Aug 9 2026 and not since — recon.js, REB_TEAM)
// (a key "col", "family|col" or "sport|family|col" — the most precise wins; "~1": the floor is on the share within 1, not exact)
const FLOOR_END = { _: 0.95, 'wnba|sum|reb~1': 0, 'hoops|pf': 0.85, 'foot|c/att': 0.8, 'foot|pyds': 0.88, 'foot|ruyds': 0.93, 'foot|solo': 0.85, 'foot|punt': 0.9, 'soccer|save': 0.75, 'soccer|min': 0.9, 'sum|ast': 0.8, 'sum|pf~1': 0.7, 'sum|reb~1': 0.45, 'nba|sum|reb': 0.85, 'nba|sum|pf': 0.55 };
const FLOOR_LIVE = { _: 0.93, 'hoops|pf': 0.88, 'foot|c/att': 0.85, 'foot|punt': 0.8, 'foot|solo': 0.9, 'nhl|sv/s~1': 0.95, 'nhl|fo': 0.9, 'soccer|save': 0.8, 'soccer|min~1': 0.9, 'sum|ast': 0.75, 'sum|pf~1': 0.8, 'sum|reb~1': 0.45, 'nba|sum|reb': 0.8 };
const MISS_MAX = 0.02; // (a player Real's final box shows with a number of a rebuilt column whom the rebuild never met: at most this share of the players)
const famOf = s => (/^(nba|wnba|ncaam|ncaaw)$/.test(s) ? 'hoops' : /^(nfl|ncaaf)$/.test(s) ? 'foot' : s);
const cols = row => { const b = {}; for (const v of (row && row.statValues) || []) { const x = v.value; if (typeof x === 'number') b[v.label] = x; else if (typeof x === 'string' && /^-?\d+\/-?\d+$/.test(x)) { const [p, q] = x.split('/').map(Number); b[`${v.label}#1`] = p; b[`${v.label}#2`] = q; } else if (typeof x === 'string' && /^-?\d+(\.\d+)?$/.test(x)) b[v.label] = +x; } return b; };
const EMITS = { hoops: new Set(['pts', 'reb', 'ast', 'stl', 'blk', 'fg', '3fg', 'fts', 'to', 'pf']), nhl: new Set(['pts', 'goal', 'ast', 'pim', 'sog', 'hits', 'blks', 'gva', 'tka', 'fo', 'sv/s']), foot: new Set(['c/att', 'pyds', 'ptd', 'int', 'car', 'ruyds', 'sack', 'solo', 'ff', 'fr', 'fg%', 'punt', 'yds', 'td', 'rec', 'reyds', 'tgt', 'rutd', 'retd', 'fl']), soccer: new Set(['goal', 'ast', 'chance', 'sot', 'yellow', 'red', 'save']) }; // (the columns pline.js rebuilds — a player Real shows only with other numbers is no miss)
const T = {}, tally = (k, got, want) => { const t = T[k] = T[k] || { n: 0, ex: 0, w1: 0, lo: 0, hi: 0 }; t.n++; const d = got - want; if (d === 0) t.ex++; if (Math.abs(d) <= 1) t.w1++; if (d < 0) t.lo++; if (d > 0) t.hi++; };
const out = { end: {}, live: {}, games: {}, missed: {}, met: {} };
function idsOf(sp) { let s; try { s = JSON.parse(fs.readFileSync(path.join(BF, 'split', `${sp}.json`), 'utf8')); } catch { try { s = { tune: JSON.parse(fs.readFileSync(path.join(BF, 'games', sp, '_chosen.json'), 'utf8')).map(g => g.id), hold: [] }; } catch { return []; } /* (no split: the WNBA's season — all tuning data) */ } const set = A.set || 'tune'; const L = set === 'all' ? [...s.tune, ...s.hold] : s[set] || []; const n = Math.min(+A.n || 30, L.length); const o = []; for (let k = 0; k < n; k++) o.push(L[Math.floor(k * L.length / n)]); return o; }
if (MODE === 'end' || MODE === 'both') {
  for (const sp of SPORTS) {
    const fam = famOf(sp); let g = 0, fail = 0;
    for (const id of idsOf(sp)) {
      const st = rdGz(path.join(BF, 'games', sp, `${id}.stats.json.gz`)); let r; try { r = R.statesOf(sp, id, { pb: true }); } catch (e) { console.error(`CRASH ${sp} ${id}: ${e.stack}`); process.exit(1); }
      if (!r.ok || !st) { fail++; continue; } g++;
      const mine = new Map((r.pbEnd || []).map(x => [String(x.playerId), cols(x)]));
      for (const row of st.playerBoxScores || []) {
        const want = cols(row), got = mine.get(String(row.playerId));
        if (!got) { if (Object.entries(want).some(([k, v]) => v > 0 && EMITS[fam].has(k.replace(/#\d$/, '')))) out.missed[sp] = (out.missed[sp] || 0) + 1; continue; } out.met[sp] = (out.met[sp] || 0) + 1;
        for (const [k, v] of Object.entries(got)) if (k in want) tally(`end|${sp}|${fam}|${k}`, v, want[k]);
      }
      for (const [lab, L] of Object.entries(r.labels || {})) if ((r.bySum || []).includes(lab)) for (const [gv, wv] of L) if (wv != null) tally(`end|${sp}|sum|${lab}`, +gv, +wv);
    }
    out.games[`end|${sp}`] = { games: g, failed: fail };
  }
}
if (MODE === 'live' || MODE === 'both') {
  const SN = A.snaps ? path.resolve(A.snaps) : path.join(W.work(), 'snaps');
  const fin = x => !!x && (x.isClosed === true || /^(final|closed|complete)/i.test(String(x.status || '')));
  const order = (P, soc) => [...P].sort(soc ? ((a, b) => (a.period - b.period) || ((a.timeRemainingMinutes * 60 + a.timeRemainingSeconds) - (b.timeRemainingMinutes * 60 + b.timeRemainingSeconds)) || (a.sequence - b.sequence)) : ((a, b) => (a.period - b.period) || ((b.timeRemainingMinutes * 60 + b.timeRemainingSeconds) - (a.timeRemainingMinutes * 60 + a.timeRemainingSeconds)) || (a.sequence - b.sequence)));
  for (const d of (fs.existsSync(SN) ? fs.readdirSync(SN) : []).sort()) {
    const [sp, id] = d.split('_'); if (!SPORTS.includes(sp) || !id) continue; const fam = famOf(sp), gd = path.join(SN, d);
    let idx; try { idx = fs.readFileSync(path.join(gd, 'index.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l)); } catch { continue; }
    const feeds = idx.filter(x => x.n === 'feed'), stats = idx.filter(x => x.n === 'stats'); if (!feeds.length) continue;
    const F = rdGz(path.join(gd, feeds[feeds.length - 1].f)); if (!F || !fin(F.game)) { out.games[`live|${d}`] = 'not final'; continue; }
    const S = rdGz(path.join(gd, stats[stats.length - 1].f)); // (identity only — playerId, team, position, names: pline never reads a number of it)
    const FP = order((F.plays || []).filter(p => p && !p.deletedAt), sp === 'soccer'), byR = new Map(feeds.map(x => [x.r, x])); let n = 0;
    for (const s of stats) {
      const fx = byR.get(s.r); if (!fx) continue; const sb = rdGz(path.join(gd, s.f)), lf = rdGz(path.join(gd, fx.f)); if (!sb || !lf || !lf.game || lf.game.status !== 'inprogress') continue; n++;
      const ids = new Set((lf.plays || []).map(p => p.id)), P = plineOf(sp, S, { id }); for (const p of FP) if (ids.has(p.id)) P.see(p);
      const lm = +lf.game.timeRemainingMinutes, ls = +lf.game.timeRemainingSeconds || 0, rows = P.rows({ min: sp === 'soccer' ? lm + ((+lf.game.period === 1 && lm >= 45) || (+lf.game.period >= 2 && lm >= 90) ? ls : 0) : null }), mine = new Map(rows.map(x => [String(x.playerId), x]));
      for (const row of sb.playerBoxScores || []) {
        const want = cols(row); /* (soccer: only a row with its own `min` says minutes — the top leagues' live box puts 1 on everyone) */ const played = (+row.minutes || 0) + (+row.seconds || 0) > 0 || Object.values(want).some(v => v > 0); if (!played) continue;
        const gr = mine.get(String(row.playerId)), got = gr ? cols(gr) : {}; if (sp === 'soccer' && gr && gr.minutes == null) delete got.min;
        for (const k of Object.keys(gr ? got : {})) if (k in want) tally(`live|${sp}|${fam}|${k}`, got[k], want[k]);
        if (!gr) for (const k of Object.keys(want)) if (want[k] > 0 && EMITS[fam].has(k.replace(/#\d$/, ''))) tally(`live|${sp}|${fam}|${k}`, 0, want[k]);
      }
      if (fam === 'hoops') { const TB = ((sb.gameBoxScore && sb.gameBoxScore.teamBoxScores) || []).map(tb => [tb.teamId, cols(tb)]), miss = TB.reduce((a, [, w]) => a + (w['fg#2'] - w['fg#1']) + (w['fts#2'] - w['fts#1']), 0), rebs = TB.reduce((a, [t]) => a + P.sum(rows, t, 'reb'), 0); for (const [t, w] of TB) for (const lab of R.BY_SUM.hoops) if (lab in w) { const v = P.sum(rows, t, lab); tally(`live|${sp}|sum|${lab}`, lab === 'reb' ? R.teamReb(sp, v, miss, rebs) : v, w[lab]); } }
    }
    out.games[`live|${d}`] = `${n} in-play rounds`;
  }
}
// ---- the table
let bad = 0; const lines = [];
for (const k of Object.keys(T).sort()) {
  const t = T[k], [mode, sp, fam, col] = k.split('|'), FL = mode === 'end' ? FLOOR_END : FLOOR_LIVE, base = col.replace(/#\d$/, ''), ex = t.ex / t.n, w1 = t.w1 / t.n;
  let fl = FL._, on1 = false; for (const q of [`${sp}|${fam}|${col}`, `${sp}|${fam}|${base}`, `${fam}|${col}`, `${fam}|${base}`]) { if (FL[q] != null) { fl = FL[q]; break; } if (FL[`${q}~1`] != null) { fl = FL[`${q}~1`]; on1 = true; break; } }
  const low = t.n >= 30 && (on1 ? w1 : ex) < fl; if (low) bad++;
  (out[mode][sp] = out[mode][sp] || {})[`${fam === 'sum' ? 'team ' : ''}${col}`] = { n: t.n, exact: +ex.toFixed(4), within1: +w1.toFixed(4), below: t.lo, above: t.hi, floor: fl, on: on1 ? 'within1' : 'exact', low };
  lines.push(`${mode.padEnd(4)} ${sp.padEnd(7)} ${(fam === 'sum' ? `team ${col}` : col).padEnd(12)} exact ${(100 * ex).toFixed(1).padStart(5)} % · ±1 ${(100 * w1).toFixed(1).padStart(5)} % · n ${String(t.n).padStart(6)} · below ${t.lo} above ${t.hi}${low ? `  ← UNDER ITS FLOOR ${fl}${on1 ? ' (within 1)' : ''}` : ''}`);
}
for (const [sp, m] of Object.entries(out.missed)) if (m > 5 && m > MISS_MAX * (m + (out.met[sp] || 0))) { bad++; lines.push(`end  ${sp.padEnd(7)} ${m} players of ${m + (out.met[sp] || 0)} never met  ← over ${100 * MISS_MAX} %`); }
if ('json' in A) console.log(JSON.stringify(out, null, 1));
else { console.log(Object.entries(out.games).map(([k, v]) => `${k}: ${typeof v === 'string' ? v : `${v.games} games (${v.failed} not rebuilt)`}`).join('\n')); console.log(lines.join('\n')); console.log(`players Real's final box shows with a number the rebuild never met: ${JSON.stringify(out.missed)}`); }
if (bad) { console.error(`${bad} column(s) under their floor`); process.exit(2); }
