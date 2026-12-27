// Reconstruction of live moments from Real's own feed of a finished game (bf/games/<sport>/<id>.feed.json.gz + .stats.json.gz).
//   const { statesOf } = require('./recon'); const R = statesOf('nhl', id, { step: 60 });
//   R = { ok, reason, sport, id, meta, static (Real's game object, static fields only), states: [state…], final: { a, h, reg: {a,h}, so },
//         verify: { … }, labels: { label → { got, want } at the end } }
//   state = { e (game seconds elapsed), f (share of regulation played, 0–1; overtime 1), at (ms, real time), atSrc, sc: [a,h],
//             g (Real's live game object then), tb (the two team rows, Real's shape), per (period rows), x (sport extras), kind ('grid'|'score'|'start') }
// Every state is what the panel would have seen at that moment from Real's own answers, rebuilt from the plays: see RECON.md for each field.
// Cached as bf/states/<sport>/<id>.json.gz (RECON_V in it; a stale cache is rebuilt). usage: node recon.js <sport> [id|all] [--step=60] [--force]
// A shut game (held.js) is not rebuilt: { ok: false, shut: true, reason }, never cached — unless --rule=<file> names a written rule that covers it.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { bf, outside } = require('./work'); // (WORK/bf — the data stays outside the repository)
const HELD = require('./held').here();
const { plineOf } = require('./pline'); // (1.79.0 TA: players' running lines — read only with { pb: true })
const RECON_V = 11;
const rdGz = f => { try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8')); } catch { return null; } };
// periods: P regulation periods of `min` minutes; ot: an overtime's minutes (0: untimed — college football); up: the clock counts up
const SP = { nba: { P: 4, min: 12, ot: 5 }, wnba: { P: 4, min: 10, ot: 5 } /* (1.79.0 TA) */, ncaaw: { P: 4, min: 10, ot: 5 }, ncaam: { P: 2, min: 20, ot: 5 }, nhl: { P: 3, min: 20, ot: 5 }, nfl: { P: 4, min: 15, ot: 10 }, ncaaf: { P: 4, min: 15, ot: 0 }, soccer: { P: 2, min: 45, ot: 15, up: true } };
const HOOPS = new Set(['nba', 'wnba', 'ncaam', 'ncaaw']), FOOT = new Set(['nfl', 'ncaaf']);
const ORD = ['', '1st', '2nd', '3rd', '4th'];
const periodName = (sport, p) => (sport === 'soccer' ? (p <= 2 ? `H${p}` : p <= 4 ? `ET${p - 2}` : 'PEN') : p <= SP[sport].P ? ORD[p] : sport === 'nhl' && p === SP.nhl.P + 2 ? 'SO' : p === SP[sport].P + 1 ? 'OT' : `${p - SP[sport].P}OT`);
const STATIC_G = ['id', 'sport', 'season', 'seasonType', 'dateTime', 'day', 'homeTeamId', 'awayTeamId', 'conference', 'homeTeamKey', 'awayTeamKey', 'isMatchSport', 'onFieldAmount', 'channel', 'week'];
const slimTeam = t => t && { id: t.id, sport: t.sport, key: t.key, name: t.name, displayName: t.displayName, avatar: t.avatar, conference: t.conference };
// ---------- the clock
/** A play's game seconds elapsed from the start (regulation, then each overtime in turn), or null. Soccer: Real's minute ("18'" — the
 *  play's timeRemainingMinutes 18, the live clock then reads 18) as (minute) × 60, added time ("45+3'": minutes 45, seconds 3) as
 *  45 × 60 + 3 × 60 (the added minutes run on past the half's end on this ruler; the 2nd half starts at 45 × 60 however long the 1st ran). */
function elapsedOf(sport, p, add1 = 0) {
  const S = SP[sport], per = +p.period, m = +p.timeRemainingMinutes, s = +p.timeRemainingSeconds;
  if (!(per >= 1) || !Number.isFinite(m)) return null;
  if (S.up) { // soccer
    const base = per === 1 ? 0 : per === 2 ? 45 : per === 3 ? 90 : 105, endM = per === 1 ? 45 : per === 2 ? 90 : per === 3 ? 105 : 120;
    if (m >= endM) return (endM + (Number.isFinite(s) ? s : 0)) * 60 + (per >= 2 ? 0 : 0);
    return Math.max(base, m) * 60;
  }
  let rem = m * 60 + (Number.isFinite(s) ? s : 0);
  // (college football's plays carry their clock only in display.clock.time — "12:34" — with minutes and seconds 0: the words win then)
  const dt = p.display && p.display.clock && p.display.clock.time, dm = /^(\d{1,2}):(\d{2})(?:\.(\d))?$/.exec(String(dt || ''));
  if (rem === 0 && dm) rem = +dm[1] * 60 + +dm[2] + (dm[3] ? +dm[3] / 10 : 0); const cd = p.clockDecimal != null ? parseFloat(p.clockDecimal) : NaN; if (m === 0 && Number.isFinite(cd)) rem = cd;
  const L = per <= S.P ? S.min * 60 : S.ot * 60;
  const start = per <= S.P ? (per - 1) * S.min * 60 : S.P * S.min * 60 + (per - S.P - 1) * S.ot * 60;
  if (!(L > 0)) return start; // (untimed overtime: its start)
  return start + Math.max(0, Math.min(L, L - rem));
}
/** The live clock at an elapsed moment of period `per` → { m, s } as Real writes it. */
function clockAt(sport, per, e) {
  const S = SP[sport];
  if (S.up) { const base = per === 1 ? 0 : 45, endM = per === 1 ? 45 : 90, mm = e / 60; if (mm >= endM) return { m: endM, s: Math.min(30, Math.floor(mm - endM)) }; return { m: Math.max(base, Math.floor(mm)), s: 0 }; }
  const L = per <= S.P ? S.min * 60 : S.ot * 60, start = per <= S.P ? (per - 1) * S.min * 60 : S.P * S.min * 60 + (per - S.P - 1) * S.ot * 60;
  const rem = Math.max(0, Math.round(L - (e - start))); return { m: Math.floor(rem / 60), s: rem % 60 };
}
const shareOf = (sport, per, e) => { const S = SP[sport]; if (per > S.P) return 1; if (S.up) { const mm = e / 60, f = per === 1 ? Math.min(45, mm) / 90 : (45 + Math.max(0, Math.min(45, mm - 45))) / 90; return Math.max(0, Math.min(1, f)); } return Math.max(0, Math.min(1, e / (S.P * S.min * 60))); };
// ---------- the team box, as of a moment
const SV = (type, label, displayLabel, value, displayValue = value) => ({ type, value, category: null, displayValue, secondaryValue: null, headToHeadValue: typeof value === 'number' ? value : parseFloat(value) || 0, displayLabel, label });
const BOXDEF = { // label → [type, displayLabel] in Real's final box order (types as Real's)
  hoops: [['fg', 'Field goals'], ['3fg', '3-point field goals'], ['fts', 'Free throws'], ['to', 'Turnovers'], ['reb', 'Rebounds'], ['ast', 'Assists'], ['blk', 'Blocks'], ['dreb', 'Defensive rebounds'], ['oreb', 'Offensive rebounds'], ['pot', 'Points off turnovers'], ['pip', 'Points in the paint'], ['fbp', 'Fast break points'], ['scp', 'Second chance points'], ['stl', 'Steals'], ['pf', 'Fouls']],
  nhl: [['sog', 'Shots on goal'], ['hits', 'Hits'], ['fo%', 'Faceoff %'], ['pim', 'Penalty minutes'], ['pp%', 'Power play %'], ['ppo', 'Power play opportunities'], ['blks', 'Blocked shots'], ['tka', 'Takeaways'], ['gva', 'Giveaways']],
  soccer: [['pos', 'Possession'], ['goal', 'Goals'], ['xG', 'Expected goals'], ['xA', 'Expected assists'], ['sot', 'Shots on target'], ['chance', 'Chances'], ['ast', 'Assists'], ['pass', 'Passes'], ['yellow', 'Yellow cards'], ['red', 'Red cards'], ['tkl', 'Tackles'], ['cor', 'Corners']],
  foot: [['yds', 'Total yards'], ['top', 'Time of possession'], ['fd', 'First downs'], ['3d%', '3rd down %'], ['rz%', 'Red zone %'], ['to', 'Turnovers'], ['ruyds', 'Rushing yards'], ['pyds', 'Passing yards'], ['ruavg', 'Yards per rush'], ['pavg', 'Yards per pass'], ['pty', 'Penalties'], ['ptyyds', 'Penalty yards'], ['sack', 'Sacks'], ['td', 'Defensive TDs'], ['int', 'Interceptions'], ['tfl', 'Tackles for loss'], ['pd', 'Passes defended'], ['qbh', 'QB hits'], ['ff', 'Forced fumbles'], ['fr', 'Fumble recoveries'], ['sfty', 'Safeties']],
};
const famOf = sport => (HOOPS.has(sport) ? 'hoops' : FOOT.has(sport) ? 'foot' : sport);
const finalVal = (tb, tid, lab) => { const t = (tb || []).find(x => String(x.teamId) === String(tid)); const v = t && (t.statValues || []).find(s => s.label === lab); return v ? v.value : null; };
const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };
const isThree = p => { const l = String(p.label || p.metricLabel || ''); if (/\btwo\b|layup|dunk|tip|hook|floater|alley|putback/i.test(l)) return false; if (/\bthree\b|\bbomb\b|3-?pt|3-point|heave/i.test(l)) return true; const d = +p.distance; return Number.isFinite(d) && d >= 22; };
const ftOf = p => { const m = /(\d+)\s*\/\s*(\d+)/.exec(String(p.label || p.metricLabel || '')); if (m) return [+m[1], +m[2]]; const t = +(p.additionalInfo && p.additionalInfo.totalFreeThrows); return [+p.points || 0, Number.isFinite(t) && t > 0 ? t : Math.max(1, +p.points || 0)]; };
const xgOf = p => { const ai = p.additionalInfo || {}; const ev = (ai.expectedValues || []).find(x => +x.statType === 23); if (ev && Number.isFinite(+ev.value)) return +ev.value; const es = (ai.expectedStats || []).find(x => x.label === 'xG'); return es && es.value != null && Number.isFinite(+es.value) ? +es.value : null; };
/** A simple shot-quality proxy (only for a shot Real gave no xG of its own): by distance in yards. */
const XG_PROXY_K = 0.01; // (fitted on 346 TUNE sides with proxy shots: least squares of final-box xG − Real's per-shot xG on the proxy's sum)
// fitted by `node tools/replay/recon.js fit` on TUNE games only (median of final box ÷ plays at the end, n = sides); one global factor per sport and label
const FACT_FITTED = {"wnba":{"to":{"k":1,"n":466},"stl":{"k":1,"n":466},"blk":{"k":1,"n":460},"oreb":{"k":1.083,"n":465}},"nba":{"to":{"k":0.933,"n":558},"stl":{"k":1,"n":558},"blk":{"k":1,"n":555},"oreb":{"k":1.091,"n":558}},"ncaaw":{"to":{"k":1,"n":386},"stl":{"k":1,"n":386},"blk":{"k":1,"n":349},"oreb":{"k":1.333,"n":385}},"ncaam":{"to":{"k":1,"n":370},"stl":{"k":1,"n":370},"blk":{"k":1,"n":356},"oreb":{"k":1.364,"n":369}},"nhl":{"sog":{"k":1,"n":734},"hits":{"k":1,"n":734},"blks":{"k":0.929,"n":734},"tka":{"k":1,"n":729},"gva":{"k":1,"n":734},"pim":{"k":1,"n":725}},"nfl":{"yds":{"k":1.068,"n":294},"ruyds":{"k":1.043,"n":294},"pyds":{"k":1.005,"n":293},"pty":{"k":1.333,"n":291},"ptyyds":{"k":1.429,"n":291},"sack":{"k":1,"n":249},"int":{"k":1,"n":148},"to":{"k":1,"n":205}},"ncaaf":{"yds":{"k":1,"n":351},"ruyds":{"k":0.93,"n":350},"pyds":{"k":1.039,"n":351},"pty":{"k":1.333,"n":360},"ptyyds":{"k":1.437,"n":360},"sack":{"k":1,"n":274},"int":{"k":1,"n":157},"to":{"k":1,"n":234}},"soccer":{"sot":{"k":0.727,"n":803},"chance":{"k":1,"n":816},"ast":{"k":1,"n":534}}};
const xgProxy = p => { const d = +p.distance; if (!Number.isFinite(d) || d <= 0) return 0.08; return Math.max(0.02, Math.min(0.6, 0.75 * Math.exp(-d / 7.5))); };
const NHL_SHOT = new Set(['ShotOnGoal', 'Goal']), NHL_SO = /^Shootout|^PenaltyShot/;
// ---------- one game
function statesOf(sport, id, opts = {}) {
  const step = +opts.step || 60, cf = path.join(bf(), 'states', sport, `${id}.json.gz`);
  if (!opts.force && !opts.noCache && fs.existsSync(cf)) { const c = rdGz(cf); if (c && c.v === RECON_V && c.step === step) return c; }
  const R = build(sport, id, step);
  if (!opts.noCache) { fs.mkdirSync(path.dirname(cf), { recursive: true }); fs.writeFileSync(cf, zlib.gzipSync(JSON.stringify(R))); }
  return R;
}
function fail(sport, id, reason, extra = {}) { return { v: RECON_V, ok: false, reason, sport, id, ...extra }; }
/** A shut game's answer, or null: by its id alone, or by its start too. */
const shutOf = (sport, id, at) => { const w = HELD.no(sport, { id, at }); return w ? fail(sport, id, `shut: ${w}`, { shut: true }) : null; };
function build(sport, id, step, given, pbOn = false) {
  const S = SP[sport]; if (!S) return fail(sport, id, 'sport not handled'); const no = shutOf(sport, id); if (no) return no;
  const F = given ? given.feed : rdGz(path.join(bf(), 'games', sport, `${id}.feed.json.gz`)), ST = given ? given.stats : rdGz(path.join(bf(), 'games', sport, `${id}.stats.json.gz`));
  if (!F) return fail(sport, id, 'missing: no feed file');
  if (!ST) return fail(sport, id, 'missing: no stats file');
  const G0 = F.game; if (!G0) return fail(sport, id, 'Real: feed has no game'); const no2 = shutOf(sport, id, G0.dateTime); if (no2) return no2;
  const A = G0.awayTeamId, H = G0.homeTeamId, fa = +G0.awayTeamScore, fh = +G0.homeTeamScore;
  const fam = famOf(sport), finTb = ST.gameBoxScore && ST.gameBoxScore.teamBoxScores, finPer = (ST.gameBoxScore && ST.gameBoxScore.periods) || [];
  const stat = {}; for (const k of STATIC_G) if (G0[k] !== undefined) stat[k] = G0[k]; stat.awayTeam = slimTeam(G0.awayTeam); stat.homeTeam = slimTeam(G0.homeTeam);
  let plays = (F.plays || []).filter(p => p && !p.deletedAt && p.period != null);
  if (!plays.length) return fail(sport, id, (fa + fh === 0 ? 'Real: no plays (0-0)' : 'Real: no plays in the feed'));
  // ---- order: period, game clock, Real's sequence, its creation time
  for (const p of plays) { p._e = elapsedOf(sport, p); p._t = Date.parse(p.realCreatedAt) || null; }
  plays = plays.filter(p => p._e != null);
  // Plays Real sent with NO clock (display.clock.time null — 124 of 262 college football feeds have none at all): their minutes read 0, i.e.
  // the period's end. Placed instead within their period: by Real's creation times when the period's plays carry them (start = the
  // period's first play, end = its last play; real time stands in for game time — a proxy: stoppages stretch it), else
  // evenly by Real's sequence; a few unclocked plays among clocked ones: between their clocked neighbours (by sequence). R.clock says which.
  let clockSrc = 'real';
  if (!SP[sport].up) {
    const nocl = p => p.type !== 'Period' && p.display && p.display.clock && p.display.clock.time == null;
    const n0 = plays.filter(nocl).length, all = plays.filter(p => p.type !== 'Period').length;
    if (n0) {
      const pers = [...new Set(plays.map(p => +p.period))].sort((a, b) => a - b), firstT = {};
      for (const k of pers) { const ts = plays.filter(p => +p.period === k && p._t).map(p => p._t); firstT[k] = ts.length ? Math.min(...ts) : null; }
      for (const k of pers) {
        const P = plays.filter(p => +p.period === k).sort((x, y) => (+x.sequence || 0) - (+y.sequence || 0)), L = k <= SP[sport].P ? SP[sport].min * 60 : SP[sport].ot * 60;
        const st = k <= SP[sport].P ? (k - 1) * SP[sport].min * 60 : SP[sport].P * SP[sport].min * 60 + (k - SP[sport].P - 1) * SP[sport].ot * 60;
        if (!(L > 0)) continue;
        if (n0 > 0.5 * all) {
          const t0 = firstT[k], t1 = P.length ? Math.max(...P.map(p => p._t || 0)) : null; // (the period's last play: its end — the next period's first would take the break in)
          const byT = t0 != null && t1 != null && t1 - t0 > 60000 && P.filter(p => p._t).length >= 0.9 * P.length;
          P.forEach((p, i) => { if (!nocl(p)) return; const r = byT ? Math.max(0, Math.min(1, ((p._t || t0) - t0) / (t1 - t0))) : (i + 0.5) / P.length; p._e = st + Math.min(L - 1, r * L); });
          clockSrc = byT ? 'timestamps' : 'order';
        } else {
          P.forEach((p, i) => { if (!nocl(p)) return; let a = i - 1, b = i + 1; while (a >= 0 && nocl(P[a])) a--; while (b < P.length && nocl(P[b])) b++; const ea = a >= 0 ? P[a]._e : st, eb = b < P.length ? P[b]._e : st + L; p._e = ea + (eb - ea) * (i - a) / (b - a); });
          clockSrc = 'some interpolated';
        }
      }
    }
  }
  // Real's feed can list one event twice (the same nhlEventId / nbaGameEventId / dedupeKey / eventId): the newest copy is kept
  { const by = new Map(), out = []; let dup = 0; for (const p of plays) { const ai = p.additionalInfo || {}, k = ai.nhlEventId ?? ai.nbaGameEventId ?? ai.dedupeKey ?? ai.eventId ?? null; if (k == null || p.type === 'Period') { out.push(p); continue; } const K = `${p.type}|${k}`, o = by.get(K); if (!o) { by.set(K, p); out.push(p); } else { dup++; if ((+p.id || 0) > (+o.id || 0)) { out[out.indexOf(o)] = p; by.set(K, p); } } } plays = out; plays._dup = dup; }
  const byClock = (x, y) => (+x.period - +y.period) || (x._e - y._e) || ((+x.sequence || 0) - (+y.sequence || 0)) || ((x._t || 0) - (y._t || 0));
  const bySeq = (x, y) => (+x.period - +y.period) || ((+x.sequence || 0) - (+y.sequence || 0)) || (x._e - y._e) || ((x._t || 0) - (y._t || 0));
  const isScoring = p => +p.points > 0 || /^(Goal|Touchdown|FieldGoal|Safety|TwoPointConversion|FieldGoalMade|FreeThrows)$/.test(p.type || '');
  const inversions = L => { let a = 0, h = 0, n = 0; for (const p of L) { const pa = +p.awayTeamScore, ph = +p.homeTeamScore; if (!Number.isFinite(pa) || !Number.isFinite(ph)) continue; if (pa < a || ph < h) { if (isScoring(p)) n++; continue; } a = pa; h = ph; } return n; };
  const dupN = plays._dup || 0;
  const oc = [...plays].sort(byClock), os = [...plays].sort(bySeq), ic = inversions(oc), is = sport === 'soccer' ? Infinity : inversions(os);
  let orderBy = 'clock'; plays = oc; if (is < ic) { orderBy = 'sequence'; plays = os; }
  if (orderBy === 'sequence') { // (a play's clock behind an earlier one's in Real's order is lifted to it: its clock was written wrong)
    let pe = -1, pp = 0; for (const p of plays) { if (+p.period !== pp) { pp = +p.period; pe = -1; } if (p._e < pe) p._e = pe; pe = p._e; } }
  const so = sport === 'nhl' ? plays.filter(p => +p.period === S.P + 2 || NHL_SO.test(p.type || '')) : [];
  const live = plays.filter(p => !(sport === 'nhl' && (+p.period >= S.P + 2 || /^Shootout/.test(p.type || ''))));
  // ---- the score through the plays: a play carries the score after it. A play behind the score seen (Real's notes written later) is
  // stale; a SCORING play behind it is an ordering failure.
  const scoring = p => +p.points > 0 || p.type === 'Goal' || p.type === 'Touchdown' || p.type === 'FieldGoal' || p.type === 'Safety' || p.type === 'TwoPointConversion';
  // A scoring play behind the score is stale (not an ordering failure) when it is at the same moment as the play that set the score
  // (a try after a touchdown, a free-throw trip written with the score before it) — within 2 s of game clock.
  // The score path: the longest run of plays whose scores never go down (both sides at once), over the scoring plays first (a block or
  // a miss Real stamped later with a later score is then stale), else over every play with a score. A play off that path is stale —
  // Real wrote its score at another moment (a try written with the score before it, an early play stamped with a later score). Every
  // play then carries the score of the last play on the path at or before it. More than max(3, 5%) scoring plays off the path, or a
  // path that doesn't end on Real's final, is a failure: the order can't be trusted.
  const walk = strict => { const idx = []; live.forEach((p, i) => { const pa = +p.awayTeamScore, ph = +p.homeTeamScore; if (Number.isFinite(pa) && Number.isFinite(ph) && (!strict || isScoring(p) || pa + ph === 0)) idx.push(i); });
    const n = idx.length, L = new Array(n).fill(1), P = new Array(n).fill(-1), sa = i => +live[idx[i]].awayTeamScore, sh = i => +live[idx[i]].homeTeamScore;
    for (let i = 0; i < n; i++) for (let j = i - 1; j >= 0 && j >= i - 400; j--) if (sa(j) <= sa(i) && sh(j) <= sh(i) && L[j] + 1 > L[i]) { L[i] = L[j] + 1; P[i] = j; }
    let best = -1; for (let i = 0; i < n; i++) if (best < 0 || L[i] >= L[best]) best = i; // (the latest of the longest: the path ends as late as it can)
    const on = new Set(); for (let i = best; i >= 0; i = P[i]) on.add(idx[i]);
    let ca = 0, ch = 0, stale = 0; const down = [], sc = [];
    live.forEach((p, i) => { if (on.has(i)) { ca = +p.awayTeamScore; ch = +p.homeTeamScore; } else if (idx.includes(i) || Number.isFinite(+p.awayTeamScore)) { const pa = +p.awayTeamScore, ph = +p.homeTeamScore; if (pa !== ca || ph !== ch) { stale++; if (scoring(p)) down.push(`${p.type}@${p.period}/${p._e} ${pa}-${ph} at ${ca}-${ch}`); } } sc.push([ca, ch]); });
    const nSc = live.filter(scoring).length;
    return { ca, ch, stale, down, sc, bad: down.length > Math.max(3, 0.05 * nSc) }; };
  const endOk = w => (w.ca === fa && w.ch === fh) || (sport === 'nhl' && w.ca === w.ch && Math.abs(fa - fh) === 1 && Math.min(fa, fh) === w.ca);
  let W = walk(true); const strict = !W.bad && endOk(W); if (!strict) W = walk(false);
  live.forEach((p, i) => { p._sc = W.sc[i]; });
  const { ca, ch, stale } = W, down = W.bad ? W.down : [];
  const ver = { plays: live.length, stale, offPath: W.down.length, dup: dupN, orderBy, strict, clock: clockSrc };
  if (down.length) return fail(sport, id, 'order: scores off a rising path (Real\'s plays out of order)', { detail: down.slice(0, 3) });
  // ---- the final: soccer the 90 minutes (regulation), others Real's final (overtime; an NHL shoot-out's +1)
  const reg = [0, 0]; for (const p of live) if (+p.period <= S.P) { reg[0] = p._sc[0]; reg[1] = p._sc[1]; }
  let soNote = null;
  if (!(ca === fa && ch === fh)) {
    if (sport === 'nhl' && ca === ch && Math.abs(fa - fh) === 1 && Math.min(fa, fh) === ca) soNote = 'shootout';
    else return fail(sport, id, `Real: plays end ${ca}-${ch}, final ${fa}-${fh} (feed truncated)`, { ver });
  }
  // ---- period rows add up to the box's
  const perEnd = []; { let last = [0, 0]; for (const p of live) { const k = +p.period; perEnd[k] = p._sc; last = p._sc; } }
  const lastPer = live.reduce((m, p) => Math.max(m, +p.period), 0);
  const rows = []; { let prev = [0, 0]; for (let k = 1; k <= Math.max(lastPer, S.P); k++) { const e = perEnd[k] || prev; rows.push([e[0] - prev[0], e[1] - prev[1]]); prev = e; } }
  const perBad = [];
  finPer.forEach((r, i) => { if (/^SO$/i.test(String(r.label || '')) || r.awayTeamScore == null) return; const mine = rows[i]; if (!mine) { if (+r.awayTeamScore || +r.homeTeamScore) perBad.push(`${r.label}: box ${r.awayTeamScore}-${r.homeTeamScore}, none`); return; } if (+r.awayTeamScore !== mine[0] || +r.homeTeamScore !== mine[1]) perBad.push(`${r.label}: box ${r.awayTeamScore}-${r.homeTeamScore}, plays ${mine[0]}-${mine[1]}`); });
  ver.periods = perBad.length ? perBad : 'ok';
  if (perBad.length) return fail(sport, id, 'periods: Real\'s period rows disagree with its plays\' periods', { detail: perBad.slice(0, 3), ver });
  // ---- the moments: a grid of `step` game seconds inside each period, the start of each period, and right after every score change
  const perLen = k => (S.up ? null : k <= S.P ? S.min * 60 : S.ot * 60), perStart = k => (S.up ? (k === 1 ? 0 : 45 * 60) : k <= S.P ? (k - 1) * S.min * 60 : S.P * S.min * 60 + (k - S.P - 1) * S.ot * 60);
  const lastOf = k => live.filter(p => +p.period === k).reduce((m, p) => Math.max(m, p._e), perStart(k)); // (soccer: the half's last play — its "End of H1" — marks its length)
  const moments = [];
  for (let k = 1; k <= lastPer; k++) {
    const a0 = perStart(k), L = perLen(k);
    moments.push({ per: k, e: a0 + (S.up ? 0 : 0), kind: 'start' });
    if (S.up) { const end = lastOf(k); for (let e = a0 + step; e < end; e += step) moments.push({ per: k, e, kind: 'grid' }); }
    else if (L > 0) for (let e = a0 + step; e < a0 + L; e += step) moments.push({ per: k, e, kind: 'grid' });
  }
  live.forEach((p, i) => { const nx = live[i + 1], pv = i ? live[i - 1]._sc : [0, 0]; if ((p._sc[0] !== pv[0] || p._sc[1] !== pv[1]) && !(nx && +nx.period === +p.period && nx._e === p._e && (nx._sc[0] !== p._sc[0] || nx._sc[1] !== p._sc[1]))) moments.push({ per: +p.period, e: p._e, kind: 'score', upto: i }); });
  // order: by period, elapsed; a grid / start moment before a score at the same clock (the score comes during that second)
  moments.sort((x, y) => x.per - y.per || x.e - y.e || ((x.kind === 'score') - (y.kind === 'score')));
  // ---- real time: each play's realCreatedAt, monotone; a feed imported in bulk (all within minutes) is no clock → a stand-in
  const ts = live.map(p => p._t).filter(Boolean), span = ts.length ? Math.max(...ts) - Math.min(...ts) : 0, start = Date.parse(G0.dateTime);
  const realOk = ts.length > 10 && span > 0.5 * (S.P * (S.min || 45) * 60000);
  // ---- walk the plays forward, keeping every running count
  const C = { a: newCounts(), h: newCounts() }, side = tid => (String(tid) === String(A) ? 'a' : String(tid) === String(H) ? 'h' : null);
  const nhl = sport === 'nhl' ? { pens: [], ppo: { a: 0, h: 0 }, ppg: { a: 0, h: 0 } } : null;
  const soc = sport === 'soccer' ? { scorers: { home: [], away: [] }, reds: { home: [], away: [] }, subs: {} } : null;
  const foot = FOOT.has(sport) ? { ball: null } : null;
  const hoop = HOOPS.has(sport) ? { run: { s: null, a: 0, h: 0 } } : null;
  const states = []; let pi = 0, lastAt = null;
  // the side a soccer goal counted for, from the score it moved (an own goal is the other side's; Real's teamId is the scorer's)
  let scPrev = [0, 0]; const scSide = p => { const v = p._sc; if (!v) return null; const r = v[0] > scPrev[0] ? 'a' : v[1] > scPrev[1] ? 'h' : null; return r; };
  const PL = pbOn ? plineOf(sport, ST, { id }) : null; // (1.79.0 TA: the players' running lines — only with { pb: true }, RECON_V_PB)
  const apply = p => {
    if (PL) PL.see(p);
    const s = side(p.teamId), o = s === 'a' ? 'h' : s === 'h' ? 'a' : null, c = s ? C[s] : null, t = p.type;
    if (HOOPS.has(sport) && c) {
      if ((t === 'FieldGoalMissed' || t === 'FreeThrows') && p.additionalInfo && p.additionalInfo.isOffensiveBoard === true) c.oreb++; // (Real flags the miss its own side rebounded)
      if (t === 'FieldGoalMade' || t === 'FieldGoalMissed') { c.fga++; const th = isThree(p); if (th) c.tpa++; if (t === 'FieldGoalMade') { c.fgm++; if (th) c.tpm++; c.poss++; const x = (+p.points || 0) - (th ? 3 : 2); if (x > 0) { c.ftm += x; c.fta += 1; } } }
      else if (t === 'FreeThrows') { const [m, a] = ftOf(p); c.ftm += m; c.fta += a; }
      else if (t === 'Turnover') { c.to++; c.poss++; }
      else if (t === 'Steal' && o) { c.stl++; }
      else if (t === 'Block' && c) c.blk++;
      if (+p.points > 0) { const r = hoop.run; if (r.s === s) r[s] += +p.points; else { r.s = s; r.a = 0; r.h = 0; r[s] = +p.points; } }
    }
    if (sport === 'nhl') {
      if (c && NHL_SHOT.has(t)) c.sog++;
      if (c && t === 'Goal') { c.g++; const pp = nhlMan(nhl, p._e), adv = pp.n[s] > pp.n[o]; if (adv) { nhl.ppg[s]++; const L = nhl.pens.filter(x => x.s === o && x.pp && x.end > p._e && x.minor).sort((x, y) => x.end - y.end)[0]; if (L) L.end = L.dbl && L.end - p._e > 120 ? p._e + 120 : p._e; } }
      if (c && t === 'Hit') c.hits++;
      if (c && t === 'BlockedShot') c.blks++;
      if (c && t === 'Takeaway') c.tka++;
      if (c && t === 'Giveaway') c.gva++;
      if (c && t === 'Faceoff') c.fow++;
      if (t === 'Faceoff') { C.a.fo++; C.h.fo++; }
      if (c && t === 'Penalty') { const pim = +(p.additionalInfo && p.additionalInfo.penaltyMinutes) || 0; c.pim += pim; nhlPen(nhl, p, s, pim); }
    }
    if (sport === 'soccer' && c) {
      if (t === 'ShotOnGoal' || t === 'ShotOffTarget' || t === 'Goal') { c.sh++; if (t !== 'ShotOffTarget') c.sot++; const x = xgOf(p); if (x != null) c.xg += x; else { c.xgp += xgProxy(p); c.nox++; } }
      if (t === 'Goal' && scSide(p)) { const gs = scSide(p), gc = C[gs]; gc.g++; if (p.secondaryPlayerId && gs === s) c.ast++; const k = gs === 'a' ? 'away' : 'home'; const nm = p.primaryPlayer ? (p.primaryPlayer.lastName || p.primaryPlayer.displayName) : null; const ex = soc.scorers[k].find(q => q.playerId === p.primaryPlayerId); if (ex) ex.minutes.push(p.detail); else soc.scorers[k].push({ playerId: p.primaryPlayerId, name: nm, minutes: [p.detail] }); }
      if (t === 'Card') { const tg = p.tags || []; if (tg.includes(9220)) { c.red++; soc.reds[s === 'a' ? 'away' : 'home'].push({ playerId: p.primaryPlayerId, minutes: [p.detail] }); } else c.yel++; }
      if (t === 'Substitution') { if (p.primaryPlayerId) soc.subs[p.primaryPlayerId] = { subOffMinute: p.detail }; if (p.secondaryPlayerId) soc.subs[p.secondaryPlayerId] = { subOnMinute: p.detail }; }
    }
    if (FOOT.has(sport)) {
      const ai = p.additionalInfo || {}; const pt = ai.possessionTeamId != null ? ai.possessionTeamId : null;
      if (pt != null && !ai.noPlay) { const ps = side(pt); if (ps) { const pc = C[ps], y = +p.distance || 0, gained = +ai.totalYardsGained; const yg = Number.isFinite(gained) ? gained : y;
        if (t === 'Rush') { pc.ruyds += yg; pc.rush++; } else if (t === 'PassCompleted') { pc.pyds += yg; pc.patt++; } else if (t === 'PassIncomplete' || t === 'PassIntercepted') pc.patt++; else if (t === 'Sack') { pc.pyds += yg < 0 ? yg : -Math.abs(+ai.totalYardsGained || 0); C[ps === 'a' ? 'h' : 'a'].sack++; }
        if (t === 'Touchdown' && (p.subType === 'Rush' || p.subType === 'PassCompleted')) { if (p.subType === 'Rush') { pc.ruyds += yg; pc.rush++; } else { pc.pyds += yg; pc.patt++; } }
        if (t === 'PassIntercepted') { pc.to++; C[ps === 'a' ? 'h' : 'a'].int++; }
        if (t === 'Fumble') { pc.to++; }
      } }
      if (c && t === 'Penalty') { c.pty++; c.ptyyds += Math.abs(+p.distance || 0); }
      if (t === 'Safety' && c) c.sfty++;
      if (!ai.noPlay && ai.down != null && pt != null && ai.yardsToEndzone != null) foot.ball = { poss: pt, down: +ai.down, togo: ai.distanceToGo, yte: +ai.yardsToEndzone, yl: ai.yardline, terr: ai.yardlineTerritory, drive: ai.driveSequence, e: p._e };
      if (t === 'Kickoff' || t === 'Touchdown' || t === 'FieldGoal' || t === 'Punt' || t === 'Safety') foot.ball = null; // (a dead ball / change: the next snap's sighting brings it)
    }
  };
  for (const mo of moments) {
    // the plays up to this moment: all with an earlier clock in this or earlier periods; at the same clock only a score moment's own (and the plays before it)
    while (pi < live.length) { const p = live[pi]; const before = +p.period < mo.per || (+p.period === mo.per && (p._e < mo.e || (mo.kind === 'score' && pi <= mo.upto))); if (!before) break; apply(p); if (p._sc) scPrev = p._sc; lastAt = p._t || lastAt; pi++; }
    const sc = pi ? live[pi - 1]._sc : [0, 0], clk = clockAt(sport, mo.per, mo.e), f = shareOf(sport, mo.per, mo.e);
    const g = { status: 'inprogress', isClosed: false, period: mo.per, periodName: periodName(sport, mo.per), timeRemainingMinutes: clk.m, timeRemainingSeconds: clk.s, clockDecimal: null, awayTeamScore: sc[0], homeTeamScore: sc[1], context: null, possessionTeamId: null, additionalInfo: null };
    const x = {};
    if (soc) { g.scorers = { goals: JSON.parse(JSON.stringify(soc.scorers)), redCards: JSON.parse(JSON.stringify(soc.reds)), shootoutDisplay: null }; x.reds = [C.a.red, C.h.red]; x.redMin = [...soc.reds.away.map(r => ['a', r.minutes[0]]), ...soc.reds.home.map(r => ['h', r.minutes[0]])]; }
    if (nhl) { const m = nhlMan(nhl, mo.e), adv = m.n.a !== m.n.h ? (m.n.a > m.n.h ? 'a' : 'h') : null; x.sk = [m.n.a, m.n.h]; x.pp = adv && mo.per <= S.P ? { side: adv, n: `${Math.max(m.n.a, m.n.h)}${Math.min(m.n.a, m.n.h)}`, secs: Math.round(m.left) } : null; x.pens = nhl.pens.filter(q => q.end > mo.e && q.start <= mo.e).length; }
    if (foot && foot.ball && foot.ball.e >= mo.e - 600 && +live[pi - 1]?.period === mo.per) { const b = foot.ball; g.possessionTeamId = b.poss; g.additionalInfo = { down: b.down, distanceToGo: b.togo, yardsToEndzone: b.yte, yardline: b.yl, yardlineTerritory: b.terr, possessionTeamId: b.poss }; x.ball = { poss: side(b.poss), down: b.down, togo: b.togo, yte: b.yte, drive: b.drive, since: mo.e - b.e }; }
    if (hoop) { x.poss = [C.a.poss + 0.44 * C.a.fta, C.h.poss + 0.44 * C.h.fta].map(v => Math.round(v * 10) / 10); x.run = hoop.run.s ? { side: hoop.run.s, pts: [hoop.run.a, hoop.run.h] } : null; }
    const tb = teamBox(sport, fam, A, H, C, finTb, f, nhl, soc && PL ? { ...soc, subs: PL.subs() } : soc); // (1.79.0, the merge: a Substitution play names the player coming on first in ~91 % of TUNE's plays, and its `detail` can say "End of H2": with { pb: true } who came on is read off who was on the pitch, the minute off the play's clock — pline's subs(). The version-11 states keep 1.70.5's reading of it, byte for byte)
    const per = []; { let prev = [0, 0]; const nP = Math.max(S.P, mo.per); for (let k = 1; k <= nP; k++) { const lab = (finPer[k - 1] && finPer[k - 1].label) || (sport === 'soccer' ? `H${k}` : k <= S.P ? ORD[k] : 'OT'); if (k > mo.per) { per.push({ sequence: k, homeTeamScore: null, awayTeamScore: null, label: lab }); continue; } const e = k === mo.per ? sc : (perEnd[k] || prev); per.push({ sequence: k, homeTeamScore: e[1] - prev[1], awayTeamScore: e[0] - prev[0], label: lab }); prev = e; } }
    // real time
    let at, atSrc; if (realOk) { const nx = live.slice(pi).find(p => p._t); const lt = lastAt || start; at = mo.kind === 'score' ? lt : nx && nx._t >= lt ? lt + (nx._t - lt) * 0.5 : lt; atSrc = 'plays'; } else { const pause = S.up ? (mo.per >= 2 ? 15 * 60000 : 0) : (mo.per - 1) * 3 * 60000; at = start + mo.e * 1000 * (S.up ? 1 : 2.2) + pause; atSrc = 'scaled'; }
    if (states.length && at < states[states.length - 1].at) at = states[states.length - 1].at;
    states.push({ e: mo.e, f: +f.toFixed(5), at, atSrc, sc: [sc[0], sc[1]], kind: mo.kind, g, tb, per, x, ...(PL ? { pb: PL.rows({ min: S.up ? clk.m + ((mo.per === 1 && clk.m >= 45) || (mo.per >= 2 && clk.m >= 90) ? clk.s : 0) : null }) } : {}) });
  }
  // ---- the rebuilt box at the end against Real's final box, label by label
  const endTb = teamBox(sport, fam, A, H, C, finTb, 1, nhl, soc), labels = {}, xgParts = soc ? [[C.a.xg, C.a.xgp], [C.h.xg, C.h.xgp]] : undefined;
  for (const [lab] of BOXDEF[fam]) for (const [s, tid] of [['a', A], ['h', H]]) { const got = finalVal(endTb, tid, lab), want = finalVal(finTb, tid, lab); (labels[lab] = labels[lab] || []).push([got, want]); }
  // (1.79.0 TA) soccer's matchday squads — known before kick-off: each side's starting line-up and its bench as Real's team box carries them,
  // without the bench's `subOnMinute` (the game's own, the subs of a state are its team rows' subMinutes). In no team row: a runner that
  // wants the panel's squadOf to read them hangs them on (`{ ...row, ...R.squad[row.teamId] }`).
  const squad = PL && soc ? Object.fromEntries((finTb || []).map(t => [String(t.teamId), { lineup: Object.fromEntries(Object.entries(t.lineup || {}).map(([k, v]) => [k, v && { id: v.id, firstName: v.firstName, lastName: v.lastName, displayName: v.displayName }])), bench: (t.bench || []).filter(Boolean).map(v => ({ id: v.id, firstName: v.firstName, lastName: v.lastName, displayName: v.displayName })), formationUsed: t.formationUsed ?? null }])) : null;
  let pbEnd; if (PL) { for (let i = pi; i < live.length; i++) PL.see(live[i]); pbEnd = PL.rows({ min: S.up ? 90 : null }); } // (the plays after the last moment too: the end-of-game check's own — in no state)
  return { v: RECON_V, step, ok: true, sport, id, clock: clockSrc, static: stat, final: { a: fa, h: fh, reg: { a: reg[0], h: reg[1] }, so: soNote }, ver, realOk, states, labels, nso: so.length, xgParts, conf: G0.conference || null, ...(PL ? { pbEnd } : {}), ...(squad ? { squad } : {}) };
}
function newCounts() { return { oreb: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, to: 0, stl: 0, blk: 0, poss: 0, sog: 0, g: 0, hits: 0, blks: 0, tka: 0, gva: 0, fow: 0, fo: 0, pim: 0, sh: 0, sot: 0, xg: 0, xgp: 0, nox: 0, ast: 0, red: 0, yel: 0, ruyds: 0, pyds: 0, rush: 0, patt: 0, sack: 0, int: 0, pty: 0, ptyyds: 0, sfty: 0 }; }
// ---- NHL manpower from the penalty plays: a minor 2:00 (a double minor 4:00 as two minors back to back), a major 5:00; a misconduct (10)
// / game misconduct puts no one short; penalties of both sides at the same second with the same minutes offset (no power play). A minor
// ends on a power-play goal against its side (the first to end of those that make the advantage); a major never does.
function nhlPen(N, p, s, pim) {
  const d = String(p.detail || p.label || '');
  const misc = /misconduct/i.test(d) && !/\+/.test(d) && pim >= 10, minor = pim === 2 || pim === 4, major = pim === 5 || (/\+/.test(d) && /major|fighting|boarding|charging|checking|spearing|slashing|interference|kneeing|elbowing|cross|hooking|roughing/i.test(d) && pim >= 15);
  if (misc || !(minor || major || pim === 15 || pim === 17 || pim === 25)) { if (pim > 0) N.pens.push({ s, start: p._e, end: p._e, minor: false, pp: false, misc: true }); return; }
  const len = minor ? pim * 60 : 300;
  // offsetting: the other side penalised at this same second for the same length
  const off = N.pens.find(x => x.s !== s && x.start === p._e && x.len === len && x.pp && !x.offset);
  if (off) { off.offset = true; off.pp = false; N.ppo[off.s === 'a' ? 'h' : 'a'] = Math.max(0, N.ppo[off.s === 'a' ? 'h' : 'a'] - 1); N.pens.push({ s, start: p._e, end: p._e + len, len, minor, dbl: pim === 4, pp: false, offset: true }); return; }
  // a penalty while one of the same side is still serving: it starts when that one ends (the box queues) — kept simple: concurrent (5-on-3) up to two
  const serving = N.pens.filter(x => x.s === s && x.pp && x.end > p._e);
  const st = serving.length >= 2 ? Math.min(...serving.map(x => x.end)) : p._e;
  N.pens.push({ s, start: st, end: st + len, len, minor, dbl: pim === 4, pp: true });
  N.ppo[s === 'a' ? 'h' : 'a']++;
}
function nhlMan(N, e) {
  const on = N.pens.filter(x => x.pp && x.start <= e && x.end > e), na = on.filter(x => x.s === 'a').length, nh = on.filter(x => x.s === 'h').length;
  const n = { a: 5 - Math.min(2, na), h: 5 - Math.min(2, nh) }; let left = 0;
  if (n.a !== n.h) { const short = n.a < n.h ? 'a' : 'h'; left = Math.min(...on.filter(x => x.s === short).map(x => x.end - e)); }
  return { n, left };
}
function teamBox(sport, fam, A, H, C, finTb, f, nhl, soc) {
  const out = [];
  for (const [s, tid] of [['a', A], ['h', H]]) {
    const c = C[s], o = C[s === 'a' ? 'h' : 'a'], fv = lab => finalVal(finTb, tid, lab), sv = [];
    const pr = lab => { const v = num(fv(lab)); return Math.round(v * f); }; // (a count the plays don't carry: its final pro-rated by the share played — a proxy)
    if (fam === 'hoops') {
      sv.push(SV(1, 'fg', 'Field goals', `${c.fgm}/${c.fga}`), SV(2, '3fg', '3-point field goals', `${c.tpm}/${c.tpa}`), SV(3, 'fts', 'Free throws', `${c.ftm}/${c.fta}`), SV(4, 'to', 'Turnovers', c.to),
        SV(5, 'reb', 'Rebounds', pr('reb')), SV(6, 'ast', 'Assists', pr('ast')), SV(7, 'blk', 'Blocks', c.blk), SV(8, 'dreb', 'Defensive rebounds', pr('dreb')), SV(9, 'oreb', 'Offensive rebounds', c.oreb),
        SV(10, 'pot', 'Points off turnovers', pr('pot')), SV(11, 'pip', 'Points in the paint', pr('pip')), SV(12, 'fbp', 'Fast break points', pr('fbp')), SV(13, 'scp', 'Second chance points', pr('scp')), SV(14, 'stl', 'Steals', c.stl), SV(15, 'pf', 'Fouls', pr('pf')));
    } else if (fam === 'nhl') {
      const fo = c.fo ? +(100 * c.fow / c.fo).toFixed(1) : 0, ppo = nhl.ppo[s], ppg = nhl.ppg[s];
      sv.push(SV(1, 'sog', 'Shots on goal', c.sog), SV(2, 'hits', 'Hits', c.hits), SV(3, 'fo%', 'Faceoff %', fo), SV(4, 'pim', 'Penalty minutes', c.pim), SV(5, 'pp%', 'Power play %', ppo ? +(100 * ppg / ppo).toFixed(1) : 0), SV(6, 'ppo', 'Power play opportunities', ppo), SV(7, 'blks', 'Blocked shots', c.blks), SV(8, 'tka', 'Takeaways', c.tka), SV(9, 'gva', 'Giveaways', c.gva));
    } else if (fam === 'soccer') {
      // xG: Real's own per-shot xG summed; shots Real gave none of by the proxy, the side's sum then scaled so the whole game's sum is Real's final-box xG
      const fx = num(fv('xG')), endSum = c._xEnd != null ? c._xEnd : null; let xg = c.xg + XG_PROXY_K * c.xgp;
      if (c._k != null) xg *= c._k;
      sv.push(SV(16, 'pos', 'Possession', num(fv('pos')), `${num(fv('pos'))}%`), SV(1, 'goal', 'Goals', String(c.g)), SV(23, 'xG', 'Expected goals', xg.toFixed(2)), SV(22, 'xA', 'Expected assists', '0'), SV(11, 'sot', 'Shots on target', String(c.sot)), SV(10, 'chance', 'Chances', String(c.sh)), SV(2, 'ast', 'Assists', c.ast),
        SV(6, 'pass', 'Passes', (() => { const m = /^(\d+)\/(\d+)$/.exec(String(fv('pass') || '')); return m ? `${Math.round(+m[1] * f)}/${Math.round(+m[2] * f)}` : '0/0'; })()), SV(12, 'yellow', 'Yellow cards', String(c.yel)), SV(13, 'red', 'Red cards', String(c.red)), SV(18, 'tkl', 'Tackles', pr('tkl')), SV(49, 'cor', 'Corners', pr('cor')));
      void fx; void endSum;
    } else if (fam === 'foot') {
      const yds = c.ruyds + c.pyds;
      sv.push(SV(1, 'yds', 'Total yards', Math.round(yds)), SV(2, 'top', 'Time of possession', +(num(fv('top')) * f).toFixed(2)), SV(3, 'fd', 'First downs', pr('fd')), SV(4, '3d%', '3rd down %', num(fv('3d%'))), SV(5, 'rz%', 'Red zone %', num(fv('rz%'))), SV(6, 'to', 'Turnovers', c.to),
        SV(7, 'ruyds', 'Rushing yards', Math.round(c.ruyds)), SV(8, 'pyds', 'Passing yards', Math.round(c.pyds)), SV(9, 'ruavg', 'Yards per rush', c.rush ? +(c.ruyds / c.rush).toFixed(1) : 0), SV(10, 'pavg', 'Yards per pass', c.patt ? +(c.pyds / c.patt).toFixed(1) : 0), SV(11, 'pty', 'Penalties', c.pty), SV(12, 'ptyyds', 'Penalty yards', c.ptyyds),
        SV(13, 'sack', 'Sacks', c.sack), SV(14, 'td', 'Defensive TDs', pr('td')), SV(15, 'int', 'Interceptions', c.int), SV(16, 'tfl', 'Tackles for loss', pr('tfl')), SV(17, 'pd', 'Passes defended', pr('pd')), SV(18, 'qbh', 'QB hits', pr('qbh')), SV(19, 'ff', 'Forced fumbles', pr('ff')), SV(20, 'fr', 'Fumble recoveries', pr('fr')), SV(21, 'sfty', 'Safeties', c.sfty));
    }
    const row = { id: null, teamId: tid, sport, statValues: sv };
    if (soc) row.subMinutes = JSON.parse(JSON.stringify(soc.subs));
    out.push(row);
  }
  return out;
}
// The soccer xG scale: Real's per-shot xG summed over the whole game, against Real's final-box xG — the factor k a side's running sum is
// multiplied by so it ends on Real's number (1 when they agree; the proxy's shots are what it mostly corrects). Applied in a second pass.
function socScale(R, sport) {
  if (sport !== 'soccer' || !R.ok) return R;
  const st = R.states, last = st[st.length - 1]; if (!last) return R;
  const fin = R.labels.xG || [];
  const k = [0, 1].map(i => { const want = parseFloat(fin[i] && fin[i][1]), got = parseFloat(fin[i] && fin[i][0]); return Number.isFinite(want) && got > 0 ? want / got : 1; });
  for (const s of st) for (const i of [0, 1]) { const v = (s.tb[i].statValues || []).find(x => x.label === 'xG'); if (v) { const nv = (parseFloat(v.value) * k[i]).toFixed(2); v.value = nv; v.displayValue = nv; v.headToHeadValue = +nv; } }
  R.xgScale = k.map(x => +x.toFixed(3)); R.labels.xG = fin.map(([got, want], i) => [(parseFloat(got) * k[i]).toFixed(2), want]); R.labels.xG_raw = fin;
  return R;
}
// Counts the plays carry but Real's final box counts its own way (a blocked shot listed on target, a takeaway Real's box doesn't count…):
// the running count kept as the plays shape it and scaled, per side, so it ends on Real's final number — rounded to a whole count.
// A side whose plays carry none of it while Real's box has some: the final pro-rated by the share played (a proxy). Before: labels_raw.
const SCALED = { soccer: ['sot', 'chance', 'ast'], nhl: ['sog', 'hits', 'blks', 'tka', 'gva', 'pim'], hoops: ['to', 'stl', 'blk'], foot: ['yds', 'ruyds', 'pyds', 'pty', 'ptyyds', 'sack', 'int', 'to'] };
function endScale(R, sport) {
  if (!R.ok) return R;
  const fam = HOOPS.has(sport) ? 'hoops' : FOOT.has(sport) ? 'foot' : sport;
  const labs = SCALED[fam] || []; R.labels_raw = {}; R.scaled = labs;
  for (const lab of labs) {
    const fin = R.labels[lab]; if (!fin) continue;
    const k = [0, 1].map(i => { const want = parseFloat(fin[i][1]), got = parseFloat(fin[i][0]); return !Number.isFinite(want) ? 1 : got > 0 ? want / got : want > 0 ? { pr: want } : 1; });
    for (const s of R.states) for (const i of [0, 1]) { const v = (s.tb[i].statValues || []).find(x => x.label === lab); if (!v) continue; const n = typeof k[i] === 'object' ? Math.round(k[i].pr * s.f) : Math.round(parseFloat(v.value) * k[i]); const nv = typeof v.value === 'string' ? String(n) : n; v.value = nv; v.displayValue = nv; v.headToHeadValue = n; }
    R.labels_raw[lab] = fin; R.labels[lab] = fin.map(([, want]) => [want, want]);
  }
  return R;
}
// ---------- STRICT (the default since v11): a live state holds nothing derived from the game's own final box.
// A count comes only from the plays at or before the moment. Where Real's box counts a label its own way, ONE global factor per sport and
// label (FACT, fitted once on TUNE games only: the median over sides of final box ÷ plays at the end — `node tools/replay/recon.js fit`) multiplies
// the running count, rounded — never a per-game factor. A field the plays can't give (PROXY) is ABSENT from tb. Soccer xG: Real's own
// per-shot xG as it comes, a shot with none by the distance proxy × XG_PROXY_K (fitted once on TUNE). The old behaviour (per-game factors
// so the end equals Real's final; proxies = final × share played): statesOf(…, { scaled: true }) / --scaled, for diagnostics only.
const PROXY = { hoops: ['reb', 'dreb', 'ast', 'pot', 'pip', 'fbp', 'scp', 'pf'], nhl: [], soccer: ['pos', 'xA', 'pass', 'tkl', 'cor'], foot: ['top', 'fd', '3d%', 'rz%', 'td', 'tfl', 'pd', 'qbh', 'ff', 'fr'] };
// Soccer's shots on target: Real's LIVE team box counts them as the plays do (TUNE's two recorded finals, 100000607 / 100000609: the raw
// play count equals Real's live box at 95 of 102 snapshot moments; × the final-box factor 0.727 at 2 of 102) — the final box is
// post-processed (blocked shots taken off). A live state mirrors the live box, so the factor is 1 there. The other sports' factors are
// the final box's (no recorded live box of a TUNE game of theirs at the end yet to check them against).
const FACT = { ...FACT_FITTED, soccer: { ...FACT_FITTED.soccer, sot: { k: 1, n: 102, why: 'live box = plays (final box post-processed)', finalK: FACT_FITTED.soccer.sot.k } } };
const fKey = sport => JSON.stringify([FACT[sport] || {}, PROXY[famOf(sport)] || [], XG_PROXY_K]); // (a strict cache is rebuilt when its factors change)
function strict(R, sport) {
  if (!R.ok) return R;
  const fam = famOf(sport), drop = new Set(PROXY[fam] || []), K = FACT[sport] || {};
  const adj = v => { if (drop.has(v.label)) return null; const k = K[v.label]; if (k && k.k !== 1) { const n = Math.round(parseFloat(v.value) * k.k); const nv = typeof v.value === 'string' ? String(n) : n; return { ...v, value: nv, displayValue: nv, headToHeadValue: n }; } return v; };
  for (const st of R.states) for (const row of st.tb) row.statValues = row.statValues.map(adj).filter(Boolean);
  R.labels_raw = {};
  for (const lab of Object.keys(R.labels)) { if (drop.has(lab)) { delete R.labels[lab]; continue; } const k = K[lab]; if (k && k.k !== 1) { R.labels_raw[lab] = R.labels[lab]; R.labels[lab] = R.labels[lab].map(([g, w]) => [String(Math.round(parseFloat(g) * k.k)), w]); } }
  R.mode = 'strict'; R.absent = [...drop]; R.fact = K; R.fk = fKey(sport);
  return R;
}
const _build = build;
// eslint-disable-next-line no-func-assign
function buildScaled(sport, id, step, given) { const R = endScale(socScale(_build(sport, id, step, given), sport), sport); if (R.ok) R.mode = 'scaled'; return R; }
function buildMode(sport, id, step, given, mode) { return mode === 'scaled' ? buildScaled(sport, id, step, given) : mode === 'raw' ? _build(sport, id, step, given) : strict(_build(sport, id, step, given), sport); }
// ---------- 1.79.0 (TA): the players' lines in every state, and basketball's team columns summed from them — RECON_V_PB (12), its own
// cache (WORK/bf/states12/…), so the version-11 states and every result priced on them stay byte for byte as they were. statesOf(…, { pb: true }):
// each state also has `pb` (the player rows, Real's /stats → playerBoxScores shape — pline.js), and in basketball the team rows carry reb,
// ast and pf as the sum of the side's players' lines (each such value marked `src: 'sum'`; R.bySum names them; R.absent no longer lists
// them). Every other strict column is as it was.
// College rebounds: Real's college team box also counts team rebounds, which are no player's (3.9 a side in men's college, 4.5 in women's;
// the NBA's team box is its players' sum). The plays don't name them, but they leave a trace: the misses so far
// (field goals and free throws, both sides) less every rebound a player's line has so far are the rebounds nobody has — team rebounds, and
// balls that were nobody's. Half of that remainder × REB_TEAM is added to each side: one coefficient a league, fitted once on TUNE
// (`node tools/replay/recon.js fitpb`: least squares of Real's final team reb − the players' sum on half the remainder at the end).
const RECON_V_PB = 12;
const BY_SUM = { hoops: ['reb', 'ast', 'pf'] };
const REB_TEAM = { ncaam: 0.584, ncaaw: 0.656 }; // (fitpb, TUNE sides — |error| a side at the end without the term → with it: ncaam 370, 3.88 → 1.52; ncaaw 386, 4.45 → 1.64. None in the NBA, nor the WNBA: its team box counted team rebounds until Aug 9 2026 — 8.7 a side — and is its players' sum alone since)
const pairOf = v => { const m = /^(\d+)\/(\d+)$/.exec(String(v)); return m ? [+m[1], +m[2]] : null; };
const missedIn = get => ['fg', 'fts'].reduce((a, lab) => { const m = pairOf(get(lab)); return a + (m ? m[1] - m[0] : 0); }, 0); // (a side's missed field goals and free throws)
/** The rebounds no player's line has, half a side: (both sides' misses − both sides' players' rebounds) / 2, never under 0. */
const rebLeft = (misses, rebs) => Math.max(0, (misses - rebs) / 2);
const sumOf = (rows, tid, lab) => rows.filter(r => String(r.teamId) === String(tid)).reduce((a, r) => { const v = (r.statValues || []).find(x => x.label === lab); return a + (v ? +v.value || 0 : 0); }, 0);
const teamReb = (sport, sum, misses, rebs) => sum + (REB_TEAM[sport] ? Math.round(REB_TEAM[sport] * rebLeft(misses, rebs)) : 0);
function addSums(R, sport) {
  if (!R.ok) return R;
  const fam = famOf(sport), labs = BY_SUM[fam] || [], order = (BOXDEF[fam] || []).map(x => x[0]), ids = [R.static.awayTeamId, R.static.homeTeamId];
  if (labs.length) for (const st of R.states) {
    const miss = st.tb.reduce((a, row) => a + missedIn(lab => (row.statValues.find(x => x.label === lab) || {}).value), 0), rebs = ids.reduce((a, t) => a + sumOf(st.pb, t, 'reb'), 0);
    for (const row of st.tb) {
      for (const lab of labs) {
        const def = BOXDEF[fam].find(x => x[0] === lab), n = sumOf(st.pb, row.teamId, lab);
        row.statValues = row.statValues.filter(v => v.label !== lab); row.statValues.push({ ...SV(order.indexOf(lab) + 1, lab, def[1], lab === 'reb' ? teamReb(sport, n, miss, rebs) : n), src: 'sum' });
      }
      row.statValues.sort((x, y) => order.indexOf(x.label) - order.indexOf(y.label));
    }
  }
  if (labs.length && R._want) { // (the end of the game, label by label, against Real's final: the summed lines of every play — R.pbEnd)
    const miss = [0, 1].reduce((a, i) => a + missedIn(lab => R.labels[lab] && R.labels[lab][i] && R.labels[lab][i][0]), 0), rebs = ids.reduce((a, t) => a + sumOf(R.pbEnd, t, 'reb'), 0);
    for (const lab of labs) R.labels[lab] = ids.map((tid, i) => { const n = sumOf(R.pbEnd, tid, lab); return [lab === 'reb' ? teamReb(sport, n, miss, rebs) : n, (R._want[lab] || [])[i] ?? null]; });
  }
  delete R._want;
  R.bySum = labs; R.absent = (R.absent || []).filter(l => !labs.includes(l)); R.rebTeam = REB_TEAM[sport] || 0;
  return R;
}
const PB_V = 3; // (bumped with any change of what is put on a pb state here)
const pbKey = sport => JSON.stringify([PB_V, fKey(sport), BY_SUM[famOf(sport)] || [], REB_TEAM[sport] || 0, require('./pline').MAP[famOf(sport)] || {}, require('./pline').PLINE_V]); // (the pb cache is rebuilt when any of it changes)
function buildPb(sport, id, step, given) { const R0 = _build(sport, id, step, given, true), want = R0.ok ? Object.fromEntries((BY_SUM[famOf(sport)] || []).map(l => [l, (R0.labels[l] || []).map(x => x[1])])) : null; const R = strict(R0, sport); if (want) R._want = want; if (!R.ok) { R.v = RECON_V_PB; return R; } addSums(R, sport); R.v = RECON_V_PB; R.pbk = pbKey(sport); R.mode = 'strict+pb'; return R; }
const statesV11 = (sport, id, opts = {}) => { const step = +opts.step || 60, mode = opts.scaled ? 'scaled' : opts.raw ? 'raw' : 'strict', cf = path.join(bf(), 'states', sport, `${id}${mode === 'strict' ? '' : `.${mode}`}.json.gz`); if (!opts.force && !opts.noCache && fs.existsSync(cf)) { const c = rdGz(cf); if (c && c.v === RECON_V && (c.step === step || !c.ok) && (mode !== 'strict' || !c.ok || c.fk === fKey(sport))) return shutOf(sport, id, c.ok ? c.static.dateTime : null) || c; } const R = buildMode(sport, id, step, null, mode); if (!opts.noCache && !R.shut) { fs.mkdirSync(path.dirname(cf), { recursive: true }); fs.writeFileSync(cf, zlib.gzipSync(JSON.stringify(R))); } return R; };
// (1.79.0 TA) { pb: true } — strict only; its own cache folder (WORK/bf/states12/<sport>/<id>.json.gz), never the version-11 files
const statesPb = (sport, id, opts = {}) => { if (opts.scaled || opts.raw) throw new Error('recon: { pb: true } is strict only'); const step = +opts.step || 60, cf = path.join(process.env.RECON_CACHE ? outside('RECON_CACHE', process.env.RECON_CACHE) : bf(), 'states12', sport, `${id}.json.gz`); /* (RECON_CACHE: the pb states cached somewhere else than the backfill) */ if (!opts.force && !opts.noCache && fs.existsSync(cf)) { const c = rdGz(cf); if (c && c.v === RECON_V_PB && (c.step === step || !c.ok) && (!c.ok || c.pbk === pbKey(sport))) return shutOf(sport, id, c.ok ? c.static.dateTime : null) || c; } const R = buildPb(sport, id, step, null); if (!opts.noCache && !R.shut) { fs.mkdirSync(path.dirname(cf), { recursive: true }); const tmp = `${cf}.${process.pid}.tmp`; fs.writeFileSync(tmp, zlib.gzipSync(JSON.stringify(R))); fs.renameSync(tmp, cf); /* (whole or not at all: another process may read the cache now) */ } return R; };
module.exports = { RECON_V, RECON_V_PB, REB_TEAM, BY_SUM, teamReb, fromFiles: (sport, id, feed, stats, step = 60, opts = {}) => (opts.pb ? buildPb(sport, id, step, { feed, stats }) : buildMode(sport, id, step, { feed, stats }, opts.scaled ? 'scaled' : opts.raw ? 'raw' : 'strict')), statesOf: (sport, id, opts = {}) => (opts.pb ? statesPb(sport, id, opts) : statesV11(sport, id, opts)), PROXY, FACT, XG_PROXY_K, SP, elapsedOf, clockAt, periodName, BOXDEF };
const FIT_LABELS = { hoops: ['to', 'stl', 'blk', 'oreb'], nhl: ['sog', 'hits', 'blks', 'tka', 'gva', 'pim'], soccer: ['sot', 'chance', 'ast'], foot: ['yds', 'ruyds', 'pyds', 'pty', 'ptyyds', 'sack', 'int', 'to'] };
/** The ids a fit may use: a sport's TUNE; a sport with no split on disk (the WNBA's 2026 season: wholly tuning data) all it has. */
const fitIds = sp => { const rd = (...p) => JSON.parse(fs.readFileSync(path.join(bf(), ...p), 'utf8')); try { return rd('split', `${sp}.json`).tune; } catch { if (sp !== 'wnba') return []; try { return rd('games', sp, '_chosen.json').map(g => g.id); } catch { return []; } } };
const fitSports = () => { const o = process.argv.slice(3).filter(a => !a.startsWith('--')); return o.length ? o[0].split(',') : Object.keys(SP); };
/** `node tools/replay/recon.js fit [sport,…]`: FACT and XG_PROXY_K from TUNE games only (bf/split/<sport>.json's tune ids), printed to paste in. */
function fit() {
  const med = a => { const b = [...a].sort((x, y) => x - y); return b.length ? (b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2) : NaN; };
  const out = {}; let xs = { num: 0, den: 0, n: 0 };
  for (const sp of fitSports()) {
    const ids = fitIds(sp); if (!ids.length) continue;
    const labs = FIT_LABELS[famOf(sp)] || [], r = {}; let games = 0;
    for (const id of ids) {
      let R; try { R = _build(sp, id, 60); } catch { continue; } if (!R.ok) continue; games++;
      for (const lab of labs) for (const [g, w] of R.labels[lab] || []) { const gg = parseFloat(g), ww = parseFloat(w); if (gg > 0 && Number.isFinite(ww)) (r[lab] = r[lab] || []).push(ww / gg); }
      if (sp === 'soccer' && R.xgParts) for (const [i, [x, xp]] of R.xgParts.entries()) { const F = parseFloat(R.labels.xG && R.labels.xG[i] && R.labels.xG[i][1]); if (!Number.isFinite(F) || !(xp > 0)) continue; xs.num += xp * (F - x); xs.den += xp * xp; xs.n++; }
    }
    out[sp] = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { k: +med(v).toFixed(3), n: v.length }]));
    console.error(`${sp}: ${games} tune games`);
  }
  console.log(`const XG_PROXY_K = ${xs.den ? +(Math.max(0, xs.num / xs.den)).toFixed(3) : 1}; // (fitted on ${xs.n} TUNE sides with proxy shots: least squares of final-box xG − Real's per-shot xG on the proxy's sum)`);
  console.log(`const FACT_FITTED = ${JSON.stringify(out)};`);
}
/** `node tools/replay/recon.js fitpb [sport,…]`: REB_TEAM from TUNE games only — least squares (through 0) of Real's final team rebounds less the
 *  side's players' summed lines at the end, on half the rebounds no player's line has at the end (rebLeft). */
function fitpb() {
  for (const sp of fitSports().filter(s => HOOPS.has(s))) {
    let num = 0, den = 0, e0 = 0; const pts = [];
    for (const id of fitIds(sp)) {
      let R; try { R = buildPb(sp, id, 60, null); } catch { continue; } if (!R.ok) continue;
      const ids = [R.static.awayTeamId, R.static.homeTeamId], sums = ids.map(t => sumOf(R.pbEnd, t, 'reb')), x = rebLeft([0, 1].reduce((a, i) => a + missedIn(lab => R.labels[lab][i][0]), 0), sums[0] + sums[1]);
      for (const i of [0, 1]) { const w = R.labels.reb[i][1]; if (w == null) continue; const d = +w - sums[i]; num += d * x; den += x * x; e0 += Math.abs(d); pts.push([d, x]); }
    }
    const k = den ? num / den : 0, n = pts.length || 1, e1 = pts.reduce((a, [d, x]) => a + Math.abs(d - Math.round(k * x)), 0);
    console.log(`${sp}: REB_TEAM ${k.toFixed(4)} on ${pts.length} TUNE sides — |final − players' sum| ${(e0 / n).toFixed(2)} → ${(e1 / n).toFixed(2)} a side · mean team rebounds ${(pts.reduce((a, [d]) => a + d, 0) / n).toFixed(2)}`);
  }
}
if (require.main === module && process.argv[2] === 'fit') fit();
else if (require.main === module && process.argv[2] === 'fitpb') fitpb();
else if (require.main === module && /--jobs=\d+/.test(process.argv.join(' ')) && !process.argv.some(a => a.startsWith('--part='))) { // (--jobs=N: the same command in N processes, each its --part; at most 3 heavy processes on a shared machine)
  const { spawn } = require('child_process'), N = Math.max(1, +(/--jobs=(\d+)/.exec(process.argv.join(' '))[1])), args = process.argv.slice(2).filter(a => !a.startsWith('--jobs='));
  let left = N; for (let i = 0; i < N; i++) { const c = spawn(process.execPath, [__filename, ...args, `--part=${i}/${N}`], { stdio: 'inherit' }); c.on('exit', () => { if (--left === 0) process.exit(0); }); }
}
else if (require.main === module) {
  const A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; }));
  const [sport, which = 'all'] = process.argv.slice(2).filter(a => !a.startsWith('--'));
  const sports = sport === 'all' ? Object.keys(SP) : [sport];
  const tot = {};
  for (const sp of sports) {
    let C = []; try { C = JSON.parse(fs.readFileSync(path.join(bf(), 'games', sp, '_chosen.json'), 'utf8')); } catch { continue; }
    HELD.check(); let ids = (which === 'all' ? HELD.open(sp, C.filter(g => g.st !== 'offseason'), { quiet: !!A.part && !/^0\//.test(A.part), many: true }) : HELD.open(sp, [{ at: (C.find(g => String(g.id) === which) || {}).at, id: which }], { named: true })).map(g => g.id);
    if (A.part) { const [i, n] = A.part.split('/').map(Number); ids = ids.filter((_, k) => k % n === i); } // (--part=i/n: every n-th game from the i-th — --jobs runs n of these side by side)
    const T = { games: ids.length, ok: 0, reasons: {}, states: 0, lab: {} }, t0 = Date.now();
    for (const id of ids) {
      let R; try { R = module.exports.statesOf(sp, id, { step: +A.step || 60, force: 'force' in A, scaled: 'scaled' in A, ...('pb' in A ? { pb: true } : {}) }); } catch (e) { R = { ok: false, reason: `CRASH ${String(e && e.message || e).slice(0, 80)}` }; }
      if (R.ok) { T.ok++; T.states += R.states.length; T.clk = T.clk || {}; T.clk[R.clock] = (T.clk[R.clock] || 0) + 1; for (const [lab, L] of Object.entries(R.labels || {})) { const t = T.lab[lab] = T.lab[lab] || [0, 0]; for (const [g, w] of L) { if (w == null) continue; t[1]++; if (String(g) === String(w) || Math.abs(parseFloat(g) - parseFloat(w)) < 0.011) t[0]++; } } }
      else { const k = String(R.reason).replace(/\d+-\d+/g, 'N-N'); T.reasons[k] = (T.reasons[k] || 0) + 1; }
      if (which !== 'all') console.log(JSON.stringify({ ...R, states: R.states ? `${R.states.length} states` : undefined }, null, 1).slice(0, 3000));
    }
    tot[sp] = T;
    console.log(`${sp.padEnd(7)} chosen ${T.games} · ok ${T.ok} · states ${T.states} · ${((Date.now() - t0) / 1000).toFixed(1)} s · clock ${JSON.stringify(T.clk || {})} · failed ${JSON.stringify(T.reasons)}`);
    console.log(`        end-of-game box vs Real's final (exact / rows): ${Object.entries(T.lab).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(' · ')}`);
  }
}
