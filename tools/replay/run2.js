#!/usr/bin/env node
// run2 — replays games through the SCRIPT'S OWN pricing (tests/_script.js load: liveBase, trackPick, flSlim → flModel, nhlSee …), never a
// re-implementation. Two sources of games:
//   backfill (default): bf/split/<sport>.json's tune / hold ids, each game rebuilt from Real's feed by tools/replay/recon.js (statesOf), its
//     pre-game prior from as-of rows (tools/replay/asof.js — never the season feed or standings as of now).
//   --today: the recorded games of WORK/ev/games (ev/states.js's files) with their recorded states — ev/run.js's own path, for the
//     fidelity check and for today's games.
// usage:
//   node tools/replay/run2.js --sport=<s> [--set=tune|hold|all] [--file=<script copy>] [--patch=a,b] [--prior=<module.js>] [--priorFrom=<result>] [--margin]
//        [--lines=<result>] [--step=60] [--out=<file>] [--jobs=N] [--only=id,id] [--limit=N] [--noball] [--nonhl] [--rule=<file>]
//   node tools/replay/run2.js --today [--set=tune|hold|all|evtune|evvalidate] [--extra=ev/watchlog.json] [--prior=reading] [--smoke] [--file=…]
// A shut game (held.js) is left out, or stops the run where --only names it; --rule=<file>: a written rule that covers it and names this script's md5.
// Output (JSON): { file, patches, sport, set, src, prior, games: [ { key, id, sport, set, how, prior {a,h}, pre, L, final {a,h,T,M},
//   states: [ { k (kind), f (share of regulation played, recon's; 0 = the kick-off), fs (1 − fracLeftRaw, the script's), per, clk, sc [a,h],
//   T (projected total: score + liveBase's ra + rh), M (projected margin home − away), pH, pA (trackPick: Moneyline), pU (Under L),
//   pO (Over L = 1 − pU) } ], err? } ], skipped: { reason: n }, exceptions: { message: n }, ms, gps }.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const A = Object.fromEntries(process.argv.slice(2).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return m ? [m[1], m[2]] : [a, '']; }));
const WORK = require('./work').work(), BF = require('./work').bf();
const t0 = Date.now();
const SET = A.set || 'tune', TODAY = 'today' in A;
const SPORTS = ['nba', 'ncaam', 'ncaaw', 'nhl', 'nfl', 'ncaaf', 'soccer'];
const fileArg = A.file || path.join(__dirname, '..', '..', 'real-predictor.user.js'); // (the script under test: --file, else the repository's own)
const HELD = require('./held').here().script(fileArg).check(); if (A.rule && A.patch) { console.error('run2.js: --rule names a script by its md5: a patched one is no longer it — write the patched copy to a file'); process.exit(2); }
const OUTF = A.out || path.join(WORK, 'res', `${TODAY ? 'today' : A.sport}_${SET}_${path.basename(fileArg, '.js')}${A.patch ? `+${A.patch}` : ''}.json`);

// ---------------------------------------------------------------- the game list
function gameList() {
  if (TODAY) {
    const GD = path.join(WORK, 'ev', 'games'), tj = JSON.parse(fs.readFileSync(path.join(BF, 'split', 'today.json'), 'utf8'));
    let L = fs.readdirSync(GD).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, '')).sort();
    if (SET === 'tune' || SET === 'hold') L = L.filter(k => tj[SET].includes(k));
    else if (/^ev/.test(SET)) { const want = SET.slice(2); L = L.filter(k => JSON.parse(fs.readFileSync(path.join(GD, `${k}.json`), 'utf8')).meta.set === want); }
    if (A.sport) L = L.filter(k => k.startsWith(`${A.sport}_`));
    if (A.only) L = L.filter(k => A.only.split(',').includes(k));
    return L;
  }
  if (!SPORTS.includes(A.sport)) throw new Error(`--sport=<${SPORTS.join('|')}>`);
  const sp = JSON.parse(fs.readFileSync(path.join(BF, 'split', `${A.sport}.json`), 'utf8'));
  let L = SET === 'all' ? [...sp.tune, ...sp.hold] : sp[SET]; if (!L) throw new Error(`--set=tune|hold|all`);
  L = L.map(String);
  if (A.only) L = L.filter(id => A.only.split(',').includes(id));
  let at = new Map(); try { at = new Map(JSON.parse(fs.readFileSync(path.join(BF, 'games', A.sport, '_chosen.json'), 'utf8')).map(g => [String(g.id), g.at])); } catch { /* (no list: the start is known once the game is read, and asked about then) */ }
  L = HELD.open(A.sport, L, { get: id => ({ id, at: at.get(id) }), named: !!A.only, quiet: !!A.part });
  if (A.limit) L = L.slice(0, +A.limit);
  return L;
}

// ---------------------------------------------------------------- the parent: split the games over child processes
const JOBS = Math.max(1, +A.jobs || Math.min(4, os.cpus().length));
if (!A.part && JOBS > 1) {
  const L = gameList(); fs.mkdirSync(path.dirname(OUTF), { recursive: true });
  const parts = Array.from({ length: Math.min(JOBS, Math.max(1, L.length)) }, (_, i) => i);
  const tmp = parts.map(i => `${OUTF}.part${i}`);
  const argv = process.argv.slice(2).filter(a => !/^--(out|jobs|part)=/.test(a));
  Promise.all(parts.map(i => new Promise((res, rej) => { const c = spawn(process.execPath, [__filename, ...argv, `--part=${i}/${parts.length}`, `--out=${tmp[i]}`, '--jobs=1'], { stdio: ['ignore', 'ignore', 'inherit'] }); c.on('exit', code => (code === 0 ? res() : rej(new Error(`part ${i} exited ${code}`)))); }))).then(() => {
    const P = tmp.map(f => JSON.parse(fs.readFileSync(f, 'utf8'))), out = { ...P[0], games: [], skipped: {}, exceptions: {} };
    const by = new Map(); for (const p of P) for (const g of p.games) by.set(String(g.key), g);
    for (const k of L) { const key = TODAY ? k : `${A.sport}_${k}`; if (by.has(key)) out.games.push(by.get(key)); }
    for (const p of P) { for (const [k, v] of Object.entries(p.skipped)) out.skipped[k] = (out.skipped[k] || 0) + v; for (const [k, v] of Object.entries(p.exceptions)) out.exceptions[k] = (out.exceptions[k] || 0) + v; }
    out.ms = Date.now() - t0; out.jobs = parts.length; const done = out.games.filter(g => g.states && g.states.length).length; out.gps = +(done / (out.ms / 1000)).toFixed(2);
    fs.writeFileSync(OUTF, JSON.stringify(out)); for (const f of tmp) fs.unlinkSync(f);
    report(out);
  }).catch(e => { console.error(e.message); process.exit(1); });
} else main();

function report(out) {
  const done = out.games.filter(g => g.states && g.states.length), ex = Object.entries(out.exceptions).sort((a, b) => b[1] - a[1]);
  const hows = {}; for (const g of out.games) if (g.how) hows[g.how] = (hows[g.how] || 0) + 1;
  console.log(`${OUTF}: ${done.length} games priced (${done.reduce((a, g) => a + g.states.length, 0)} moments) · ${(out.ms / 1000).toFixed(1)} s · ${out.gps} games/s · jobs ${out.jobs || 1} · prior ${JSON.stringify(hows)} · skipped ${JSON.stringify(out.skipped)} · script exceptions ${ex.reduce((a, x) => a + x[1], 0)}${ex.length ? ` (top: ${ex.slice(0, 3).map(([m, n]) => `${n}× ${m}`).join(' | ')})` : ''}`);
}

// ---------------------------------------------------------------- one process: load the script once, price its share of the games
function main() {
  const { load } = require('../../tests/_script.js');
  const applyPatches = A.patch ? require(path.join(WORK, 'ev', 'variants.js')).applyPatches : s => s; // (--patch: WORK/ev/variants.js's text patches — a scratch tool of your own, never in the repository)
  let src = fs.readFileSync(fileArg, 'utf8');
  const patches = (A.patch || '').split(',').filter(Boolean); src = applyPatches(src, patches);
  const NAMES = ['cur', 'liveBase', 'trackPick', 'flSlim', 'flModel', 'schedGames', 'fracLeftRaw', 'learnedSd', 'mdlKeep', 'isLive', 'HOOPS_MODEL', 'REG_PERIODS', 'endState', 'nhlSee', 'FL_SPORTS'];
  const S = load(NAMES, { settings: { minConf: 60, learn: true, totalsHigh: true, saver: true } }, { src, saver: true });
  const out = { file: path.relative(WORK, path.resolve(fileArg)), patches, sport: A.sport || null, set: SET, src: TODAY ? 'today' : 'backfill', priorMode: A.prior || (A.priorFrom ? `from ${A.priorFrom}` : 'script/naive'), priorAs: 'margin' in A ? 'margin' : 'points', recon: TODAY ? null : `v${require('./recon').RECON_V} ${'scaled' in A ? 'scaled' : 'strict'}`, games: [], skipped: {}, exceptions: {} };
  const skip = r => { out.skipped[r] = (out.skipped[r] || 0) + 1; };
  const exc = (e, where) => { const m = `${where}: ${String(e && e.message || e).slice(0, 120)}`; out.exceptions[m] = (out.exceptions[m] || 0) + 1; };
  const fin = g => !!g && (g.isClosed === true || /final|closed|complete/i.test(String(g.status || '')));
  const priorFrom = A.priorFrom ? new Map(JSON.parse(fs.readFileSync(A.priorFrom, 'utf8')).games.filter(g => g.prior).map(g => [String(g.key), g])) : null;
  const linesFrom = A.lines ? new Map(JSON.parse(fs.readFileSync(A.lines, 'utf8')).games.filter(g => g.L != null).map(g => [String(g.key), g.L])) : null;
  const priorMod = A.prior && A.prior !== 'reading' ? require(path.resolve(A.prior)) : null;
  const { naivePrior } = require('./naive');
  let L = gameList(); if (HELD.note()) out.held = HELD.note();
  if (A.part) { const [i, n] = A.part.split('/').map(Number); L = L.filter((_, k) => k % n === i); }

  // ---- the script's own pre-game model (the free look: flSlim → flModel) from an as-of gathering
  function scriptModel(sport, G, d) {
    if (!S.FL_SPORTS.has(sport)) return null;
    const x = S.flSlim(d, sport); if (!x) return null;
    const m = S.flModel(sport, { x, ok: 1 }, G); if (!m || !m.pre) return null;
    if (sport === 'soccer') return { prior: { a: m.pre.a, h: m.pre.h }, m, pre: { T: m.pre.T, hw: m.pre.hw, dr: m.pre.dr, aw: m.pre.aw } };
    if (!Number.isFinite(m.pre.final)) return null;
    const T = m.pre.final, mg = m.pre.margin;
    // (1.70.8) the prior as the PANEL shows the model — its points pre.a / pre.h (the free look, SCORING MODEL's "Before tip", the tiles' model
    // line), the chance of overtime's points split evenly. --margin keeps 1.70.5's way: the model's own margin (pre.margin), which for
    // basketball the points never carried before 1.70.8 (men's college's do since). Every other sport is the same either way.
    if (!('margin' in A) && Number.isFinite(m.pre.a) && Number.isFinite(m.pre.h)) { const ot = T - (m.pre.a + m.pre.h); return { prior: { a: m.pre.a + ot / 2, h: m.pre.h + ot / 2 }, m, pre: { T, margin: m.pre.h - m.pre.a } }; }
    return { prior: { a: (T - mg) / 2, h: (T + mg) / 2 }, m, pre: { T, margin: mg } };
  }

  // ---- the pricing of one game's moments: ev/run.js's loop, word for word where it can be
  function priceGame(row, ctx) {
    const { sport, id, first, startMs, states, kA, kH, names, mdl } = ctx, prior = row.prior;
    const Lline = linesFrom && linesFrom.has(row.key) ? linesFrom.get(row.key) : Math.floor(prior.a + prior.h) + 0.5; row.L = Lline;
    const rec = { sport, label: row.label, kind: 'pre', at: startMs - 3600000, ver: '1.70.4', om: { v: 1 } /* (run3.js's: as this copy marks its own readings; an older one knows no such mark) */, names, tb: 85, frac: 1, fracRaw: 1, pred: { projected_points: { away: +prior.a.toFixed(2), home: +prior.h.toFixed(2) }, winner: { team: prior.h >= prior.a ? kH : kA, win_probability: 60 }, team_picks: [], player_props: [] } };
    try { const mk = mdl ? S.mdlKeep(mdl, sport) : null; if (mk) rec.mk = mk; } catch (e) { exc(e, 'mdlKeep'); }
    const winRow = k => ({ market: 'Moneyline', pick: k, team: k, counts: 'score', confidence: 50, reason: '' });
    const totRow = { market: 'Total', pick: `Under ${Lline}`, team: 'game', counts: 'score', confidence: 50, reason: '' };
    const sprRow = k => ({ market: 'Spread', pick: `${k} -0.5`, team: k, counts: 'score', confidence: 50, reason: '' });
    for (const s of states) {
      const G = { ...first, ...s.g };
      if (!(S.isLive(G) && !fin(s.g))) continue;
      const at = typeof s.at === 'number' ? s.at : Date.parse(s.at), boxAt = s.boxAt ? Date.parse(s.boxAt) : at;
      Object.assign(S.cur, { sport, key: `${sport}:${id}`, gameId: id, game: G, gameAt: at, watch: { id, sport }, preds: { pre: rec }, data: rec, phase: 'done', liveBox: s.pb || [], liveTeamBox: s.tb || [], liveInjuries: [], livePeriods: s.per || [], boxAt, boxMom: { at: boxAt, key: `${sport}:${id}`, where: null, rows: s.per ? { per: s.per, where: null } : null } });
      // NHL: Real's power-play notice as the panel hears it (its words and context, through the panel's own nhlSee), from the rebuilt manpower
      if (sport === 'nhl' && s.x && !('nonhl' in A)) {
        const pp = s.x.pp, key = pp ? (pp.side === 'a' ? kA : kH) : null, sec = pp ? Math.max(1, Math.round(pp.secs)) : 0;
        const own = { ...G, liveNote: pp ? `${pp.n[0]} on ${pp.n[1]}, ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} remaining` : '', context: pp ? `${key} PP` : null };
        try { S.nhlSee(own, G, Date.now()); } catch (e) { exc(e, 'nhlSee'); }
      }
      let lb = null; try { lb = S.liveBase(rec, G, {}); } catch (e) { exc(e, 'liveBase'); lb = { err: String(e && e.message || e) }; }
      if (!lb || !Number.isFinite(lb.ra) || !Number.isFinite(lb.rh)) { row.states.push({ k: s.kind || (s.kick ? 'kick' : 'rec'), f: s.f, err: (lb && lb.err) || 'no rest' }); continue; }
      const sa = +G.awayTeamScore || 0, sh = +G.homeTeamScore || 0;
      let pH = null, pA = null, pU = null;
      try { const t = S.trackPick(winRow(kH), false, rec, G, s.pb || [], {}); pH = t && Number.isFinite(t.p) ? t.p : null; } catch (e) { exc(e, 'trackPick'); pH = null; }
      try { const t = S.trackPick(winRow(kA), false, rec, G, s.pb || [], {}); pA = t && Number.isFinite(t.p) ? t.p : null; } catch (e) { exc(e, 'trackPick'); pA = null; }
      let Tt = null, Mt = null; // (the lead, 16:10) the numbers the tiles show — "on track for": the tracker's own have + more for the total's line and the home side's spread (ladOnTrack); equal to liveBase's in 1.70.4, and what a change inside the tracker moves
      try { const t = S.trackPick(totRow, false, rec, G, s.pb || [], {}); pU = t && Number.isFinite(t.p) ? t.p : null; if (t && t.nums && Number.isFinite(+t.nums.have) && Number.isFinite(+t.nums.more)) Tt = Math.max(+t.nums.have, +t.nums.have + +t.nums.more); } catch (e) { exc(e, 'trackPick'); pU = null; }
      try { const t = S.trackPick(sprRow(kH), false, rec, G, s.pb || [], {}); if (t && t.nums && t.nums.kind === 'margin' && Number.isFinite(+t.nums.have) && Number.isFinite(+t.nums.more)) Mt = +t.nums.have + +t.nums.more; } catch (e) { exc(e, 'trackPick spread'); }
      let fp = null; try { fp = 1 - S.fracLeftRaw(G, sport); } catch (e) { exc(e, 'fracLeftRaw'); fp = null; }
      row.states.push({ k: s.kind || (s.kick ? 'kick' : 'rec'), at: s.at, f: s.f != null ? s.f : (s.kick ? 0 : fp), fs: s.kick ? 0 : fp, per: G.period, clk: `${G.timeRemainingMinutes}:${String(G.timeRemainingSeconds).padStart(2, '0')}`, sc: [sa, sh], T: Tt != null ? Tt : sa + sh + lb.ra + lb.rh, M: Mt != null ? Mt : sh + lb.rh - (sa + lb.ra), Tl: sa + sh + lb.ra + lb.rh, Ml: sh + lb.rh - (sa + lb.ra), pH, pA, pU, pO: pU == null ? null : 1 - pU });
    }
  }

  if (TODAY) runToday(); else runBackfill();

  function runBackfill() {
    const sport = A.sport, recon = require('./recon'), { asOf } = require('./asof'), AS = asOf(sport);
    for (const id of L) {
      const key = `${sport}_${id}`;
      let R; try { R = recon.statesOf(sport, id, { step: +A.step || 60, scaled: 'scaled' in A }); } catch (e) { skip(`recon crash: ${String(e.message).slice(0, 60)}`); continue; }
      if (!R.ok) { skip(R.shut ? 'shut (held.js)' : R.reason.replace(/\d+-\d+/g, 'N-N')); continue; }
      const st = R.static, startMs = Date.parse(st.dateTime), kA = (st.awayTeam && st.awayTeam.key) || st.awayTeamKey || 'AWY', kH = (st.homeTeam && st.homeTeam.key) || st.homeTeamKey || 'HOM';
      const G0 = { ...st, status: 'scheduled', awayTeamScore: 0, homeTeamScore: 0, period: 1 };
      const gm = AS.game(id) || { id: st.id, at: startMs, a: st.awayTeamId, h: st.homeTeamId, s: st.season };
      const rows = { a: AS.rows(st.awayTeamId, gm), h: AS.rows(st.homeTeamId, gm) };
      const label = `${kA} @ ${kH}`, finA = sport === 'soccer' ? R.final.reg.a : R.final.a, finH = sport === 'soccer' ? R.final.reg.h : R.final.h;
      const row = { key, id: String(id), sport, set: SET, label, start: st.dateTime, clock: R.clock, prior: null, how: null, pre: null, final: { a: finA, h: finH, T: finA + finH, M: finH - finA, so: R.final.so || null }, asof: { a: rows.a.length, h: rows.h.length }, states: [] };
      let mdl = null;
      if (priorFrom) { const p = priorFrom.get(key); if (p) { row.prior = p.prior; row.how = p.how; row.pre = p.pre || null; } }
      else if (priorMod) { try { const p = priorMod.prior(sport, G0, rows, { asOf: AS, game: gm }); if (p && Number.isFinite(p.a) && Number.isFinite(p.h)) { row.prior = { a: p.a, h: p.h }; row.how = `module:${path.basename(A.prior)}`; row.pre = p.pre || null; } } catch (e) { exc(e, 'prior module'); } }
      else {
        const d = { game: G0, teamIds: [st.awayTeamId, st.homeTeamId], flow: { sched: { [st.awayTeamId]: AS.flRows(st.awayTeamId, gm), [st.homeTeamId]: AS.flRows(st.homeTeamId, gm) } }, teamFeeds: [], extra: {} };
        if (['nba', 'ncaam', 'ncaaw', 'wnba'].includes(sport)) d.teamFeeds = [st.awayTeamId, st.homeTeamId].map(t => { const v = AS.seasonAvg(t, gm); return v ? { statsInfo: { games: v.G, season: st.season, stats: [{ label: 'ppg', value: v.ppg }, { label: 'oppg', value: v.oppg }] } } : null; });
        if (sport === 'soccer' && st.conference) d.extra.standings = { tables: { [st.conference]: { rows: AS.tableOf(st.conference, gm) } } };
        let sm = null; try { sm = scriptModel(sport, G0, d); } catch (e) { exc(e, 'flModel'); }
        if (sm) { row.prior = sm.prior; row.how = 'script'; row.pre = sm.pre; mdl = sm.m; }
      }
      if (!row.prior) { const p = naivePrior(sport, { s: st.season }, rows); if (p) { row.prior = { a: p.a, h: p.h }; row.how = 'naive'; } }
      if (!row.prior) { row.noPrior = true; skip('no prior (no as-of results for a side)'); out.games.push(row); continue; }
      const names = { a: [kA, (st.awayTeam && st.awayTeam.name) || kA], h: [kH, (st.homeTeam && st.homeTeam.name) || kH] };
      let states = R.states;
      if ('noball' in A) states = states.map(s => ({ ...s, g: { ...s.g, additionalInfo: null, possessionTeamId: null } }));
      priceGame(row, { sport, id: st.id, first: st, startMs, states, kA, kH, names, mdl });
      out.games.push(row);
    }
    finish();
  }

  // ---- ev/run.js's own path: the recorded games (and the watch log's moments with --extra), the same prior (--prior=reading: the watch log's)
  function runToday() {
    const GD = path.join(WORK, 'ev', 'games'), extra = A.extra ? JSON.parse(fs.readFileSync(path.resolve(WORK, A.extra), 'utf8')) : {};
    function neutralPrior(J) { const side = tf => { const Lr = S.schedGames(tf.schedule && tf.schedule.v || {}).filter(it => it.gameId !== J.meta.id).map(it => ({ s: J.first.season, sc: it.scoreLabel, o: it.outcome })); return Lr; }; return naivePrior(J.meta.sport, { s: J.first.season }, { a: side(J.tf.a), h: side(J.tf.h) }); }
    function preModel(J, sport) {
      const G = { ...J.first, status: 'scheduled', awayTeamScore: 0, homeTeamScore: 0, period: 1 };
      if (!S.FL_SPORTS.has(sport)) return { prior: neutralPrior(J), how: 'naive' }; // (the lead, 17:25: any sport the script's free look has a model for — a candidate's NHL / football model too)
      // last season's rows from the backfill's schedules (the free look reads both seasons; the recording holds this season's only), then this season's as recorded before the start
      const prevRows = tid => { try { const AS = (runToday.as = runToday.as || {})[sport] || (runToday.as[sport] = require('./asof').asOf(sport)); return AS.flRows(tid, { id: J.meta.id, at: J.meta.startMs, a: J.meta.a, h: J.meta.h, s: G.season }).filter(r => r.s !== G.season); } catch (e) { return []; } };
      const sched = {}; for (const [k, tid] of [['a', J.meta.a], ['h', J.meta.h]]) { const tf = J.tf[k]; sched[tid] = [...prevRows(tid), ...S.schedGames(tf.schedule && tf.schedule.v || {}).filter(it => it.gameId !== J.meta.id && it.scoreLabel).map(it => ({ s: G.season, sc: it.scoreLabel, o: it.outcome, v: it.venueLabel, oc: (it.opponent && it.opponent.conference) || null }))]; }
      const d = { game: G, teamIds: [J.meta.a, J.meta.h], flow: { sched }, teamFeeds: ['a', 'h'].map(k => J.tf[k].seasonfeed && J.tf[k].seasonfeed.v || null), extra: {} };
      const sm = scriptModel(sport, G, d); return sm ? { ...sm, how: 'script' } : { prior: null, how: 'none' };
    }
    for (const k of L) {
      const J = JSON.parse(fs.readFileSync(path.join(GD, `${k}.json`), 'utf8')), sport = J.meta.sport, key = `${sport}_${J.meta.id}`; if (HELD.no(sport, { id: J.meta.id, at: J.meta.startMs })) { skip('shut (held.js)'); continue; }
      const fG = (J.final && J.final.g) || ('smoke' in A && J.states.length ? J.states[J.states.length - 1].g : null);
      if (!fG || (!fin(fG) && !('smoke' in A))) { out.games.push({ key, sport, set: J.meta.set, label: J.meta.label, pending: true }); skip('not final yet'); continue; }
      const pm = preModel(J, sport), X = extra[key] || {}, prior = (A.prior === 'reading' && X.prior) || (priorFrom && priorFrom.get(key) && priorFrom.get(key).prior) || pm.prior;
      const kA = (J.first.awayTeam && J.first.awayTeam.key) || 'AWY', kH = (J.first.homeTeam && J.first.homeTeam.key) || 'HOM';
      const FA = +fG.awayTeamScore, FH = +fG.homeTeamScore;
      const row = { key, id: String(J.meta.id), sport, set: J.meta.set, label: J.meta.label, prior, how: A.prior === 'reading' && X.prior ? 'reading' : pm.how, pre: pm.pre || null, final: { a: FA, h: FH, T: FA + FH, M: FH - FA }, states: [] };
      if (!prior) { row.noPrior = true; out.games.push(row); skip('no prior'); continue; }
      const names = { a: [kA, J.first.awayTeam && J.first.awayTeam.name || kA], h: [kH, J.first.homeTeam && J.first.homeTeam.name || kH] };
      const KICK = { nba: [1, '1st', 12], ncaam: [1, '1st', 20], ncaaw: [1, '1st', 10], nhl: [1, '1st', 20], nfl: [1, '1st', 15], ncaaf: [1, '1st', 15], soccer: [1, 'H1', 0] }[sport];
      const kick = { at: new Date(J.meta.startMs).toISOString(), kick: 1, g: { status: 'inprogress', isClosed: false, period: KICK[0], periodName: KICK[1], timeRemainingMinutes: KICK[2], timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, clockDecimal: null, possessionTeamId: null, additionalInfo: null, scorers: null, context: null }, tb: null, per: null, pb: [] };
      priceGame(row, { sport, id: J.meta.id, first: J.first, startMs: J.meta.startMs, states: [kick, ...(X.states || []), ...J.states], kA, kH, names, mdl: pm.m || null });
      out.games.push(row);
    }
    finish();
  }

  function finish() {
    out.ms = Date.now() - t0; out.gps = +(out.games.filter(g => g.states && g.states.length).length / (out.ms / 1000)).toFixed(2);
    fs.mkdirSync(path.dirname(OUTF), { recursive: true }); fs.writeFileSync(OUTF, JSON.stringify(out));
    if (!A.part) report(out);
  }
}
