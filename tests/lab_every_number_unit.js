// lab — every number there is: every sport the Stat Explorer knows (read off the script), every stat of every position and of sides, every part, before and in play, and thin histories.
// Made-up games only (tools/preview, tests/_es_world.js, tests/_live_sum_world.js): no captured data, no network. Fails on a blank that is not in ALLOWED, on a number that isn't finite, is under
// what has happened, doesn't add up, or is a last resort that doesn't say it is one.
//   node tests/lab_every_number_unit.js            SP=nba,golf some sports · FULL=1 every selection at every moment (slow) · VERBOSE=1 every blank · RP_FILE another copy of the script
'use strict';
/* ---- the blanks that are allowed, each with why no number can exist; the page must say why there too */
const ALLOWED = [
  { why: 'a fight\'s decision comes after the last round, never in one', test: b => b.sp === 'ufc' && b.stat === 'dec' && /^r\d$/.test(b.part) },
  { why: 'what is settled before overtime starts (to overtime, first to score or to 20, a run in the 1st) can\'t happen in overtime alone', test: b => b.part === 'ot' && /^(?:gto|gso|yrfi|fst|r20|fsc)$/.test(b.stat) },
  { why: 'ruled out of the game that is on', test: b => b.why === 'out' },
  { why: 'the game never went to overtime and overtime is past', test: b => b.why === 'nox' },
  { why: 'the match ended before that set', test: b => b.why === 'nos' },
  { why: 'a percentage of a part that is over with nothing tried', test: b => b.why === 'nt' },
];
const path = require('path'), cp = require('child_process');
const NEED = ['sxStats', 'sxEst', 'sxLd', 'sxLdTwo', 'sxLdOn', 'sxPjNoW', 'sxTonight', 'sxCwin', 'SX_SPN', 'SX_PARTS', 'SX_RT', 'SX_LGP', 'sxFam'];
const FULL = !!process.env.FULL;

/* ---- what adds up to what, by this file */
const SUM = {
  hoops: [['pts', ['2pm', 2], ['3pm', 3], ['ftm', 1]], ['pra', ['pts', 1], ['reb', 1], ['ast', 1]], ['prasb', ['pts', 1], ['reb', 1], ['ast', 1], ['stl', 1], ['blk', 1]], ['pr', ['pts', 1], ['reb', 1]], ['pa', ['pts', 1], ['ast', 1]], ['ra', ['reb', 1], ['ast', 1]], ['sb', ['stl', 1], ['blk', 1]], ['fgm', ['2pm', 1], ['3pm', 1]], ['reb', ['oreb', 1], ['dreb', 1]]],
  grid: [['pry', ['pyds', 1], ['ruyds', 1]], ['rry', ['ruyds', 1], ['reyds', 1]], ['prtd', ['ptd', 1], ['rutd', 1]], ['rrtd', ['rutd', 1], ['retd', 1]], ['tds', ['rutd', 1], ['retd', 1]], ['tkl', ['solo', 1], ['tast', 1]], ['kpts', ['fgm', 3], ['xpm', 1]]],
  nhl: [['pts', ['g', 1], ['a', 1]], ['sa', ['sv', 1], ['ga', 1]]], soccer: [['gpa', ['g', 1], ['a', 1]]],
  bb: [['hrr', ['h', 1], ['r', 1], ['rbi', 1]], ['tb', ['1b', 1], ['2b', 2], ['3b', 3], ['hr', 4]], ['xbh', ['2b', 1], ['3b', 1], ['hr', 1]]],
};
/** whole → the parts that make it, where the sport has them all (not golf's rounds: a man who misses the cut plays two, so a tournament's usual is not the four rounds' usuals added) */
const SPLITS = [['full', ['h1', 'h2']], ['full', ['q1', 'q2', 'q3', 'q4']], ['full', ['p1', 'p2', 'p3']], ['h1', ['q1', 'q2']], ['full', ['f5', 'l4']], ['m12', ['m1', 'm2']], ['m13', ['m12', 'm3']]];

/* ================================================================ one sport, in a process of its own ================================================================ */
async function job(sp) {
  const out = { sp, walked: 0, real: 0, last: 0, blank: 0, allowed: 0, page: 0, blanks: new Map(), bad: new Map(), skip: new Set(), sels: new Set(), states: new Set() };
  const note = (M, k, st, more) => { let x = M.get(k); if (!x) M.set(k, (x = { n: 0, st: new Set(), more })); x.n++; x.st.add(st); };
  const H = await harness(sp, out);

  /** every [lens, stat, part, cw] of a selection */
  const every = (S, sel) => {
    const t = sel.k === 't', L = [];
    for (const lens of t && sp !== 'ufc' ? ['for', 'against', 'game'] : [null]) for (const s of S.sxStats(sp, t ? 't' : 'p', lens, sel.pos || '')) {
      const parts = ['full', ...(s.parts || [])];
      for (const p of parts) if (p !== 'g') L.push([lens, s, p, 'full']);
      if (parts.includes('g')) for (const c of S.sxCwin(sp, 'g', s.src === 'box' ? 'b' : 't')) if (c.k !== 'full') L.push([lens, s, 'g', c.k]);
    }
    return L;
  };

  async function walk(st, sels, idx) {
    out.states.add(st.name);
    for (let n = 0; n < sels.length; n++) {
      const sel = sels[n], label = `${sel.k === 't' ? 'side' : sel.pos || 'player'}`;
      out.sels.add(label);
      const S = st.S, first = S.sxStats(sp, sel.k, sel.k === 't' && sp !== 'ufc' ? 'for' : null, sel.pos || '')[0];
      if (!first) { note(out.bad, `${label}: the script offers no stat at all`, st.name); continue; }
      let card = null;
      try { const r = await st.open(sel, { stat: first.key }); card = r.m.card; } catch (e) { note(out.bad, `${label}: page threw ${e.message}`, st.name); continue; }
      const L = every(S, sel), got = new Map(), seen = new Map(), two = sel.k === 't' && sp !== 'ufc' ? S.sxLdTwo(sel, card) : null;
      if (!L.length) note(out.bad, `${label}: no stat to walk`, st.name);
      // the page itself: every stat once, its parts in turn
      const onPage = new Set(), by = new Map();
      for (const x of L) { const k = `${x[0]}|${x[1].key}`; if (!by.has(k)) by.set(k, []); by.get(k).push(x); }
      if (n === idx % sels.length || (st.name === 'before' && sel.k === 't')) { let i = 0; for (const v of by.values()) onPage.add(v[i++ % v.length]); }
      for (const x of L) {
        const [lens, s, part, cw] = x, q = { stat: s.key, part, cw, line: null, ...(lens ? { lens } : {}) }, id = `${lens || ''}|${s.key}|${part}|${cw}`;
        out.walked++;
        let e = null, z = null, v = null, ld = false, why = '', T = null;
        try {
          e = S.sxEst(sel, q);
          if (e && e.v != null) { v = e.v; ld = !!e.ld; }
          else {
            why = (e && e.why) || '';
            if (!why || /^(?:few|none|mn|score|opp|fin|ot|lead|cut)$/.test(why)) { // (the page's own door to the last resort: sxLdA)
              z = S.sxLd(sel, q, card, two);
              if (z && z.v != null && st.live) { T = S.sxTonight(sel, q); if (T) z = S.sxLdOn({ kind: s.kind, st: s, part, lens, sp }, sel, q, z, T); }
              if (z && z.v != null) { v = z.v; ld = true; if (!z.ld || !/^(?:est|model)$/.test(z.by)) note(out.bad, `${label} ${id}: a last resort not marked as one`, st.name); }
            }
          }
          if (st.live && !T) T = S.sxTonight(sel, q);
        } catch (err) { note(out.bad, `${label} ${id}: threw ${err.message}`, st.name); }
        // the page is the judge of a blank (it may still have to read something), and of a sample of the rest
        const g = `${label}|${lens}|${s.key}|${part[0]}|${why}`;
        if (v == null || onPage.has(x)) {
          let P = v == null ? seen.get(g) : null; // (only a blank is taken over from its like: a number is its own)
          if (!P || onPage.has(x)) {
            out.page++;
            try {
              const r = await st.open(sel, q), a = r.m.A || {}, has = a.v != null && a.k !== 'no' && a.k !== 'wait';
              P = { has, a, offered: r.m.st && r.m.st.key === s.key && r.m.part === part, why: a.why || a.k || '', say: has ? '' : a.k === 'no' ? S.sxPjNoW(r.m, a) : a.k === 'wait' ? 'working it out… (it never stops)' : a.k === 'bet' ? 'no number' : String(a.k || 'nothing'), text: r.strip };
              if (!P.offered) P = null; // (the page doesn't offer this one as asked: the engine's answer stands)
              if (P && has && a.ld && !/expected|for yes|About \d|Under 1 in|rough/i.test(P.text)) note(out.bad, `${label} ${id}: the page's last-resort number doesn't say it is expected`, st.name, P.text.slice(0, 120));
              if (P && !has && v != null) { note(out.bad, `${label} ${id}: a number in the engine, none on the page (${P.why}: ${P.say})`, st.name); v = null; }
            } catch (err) { note(out.bad, `${label} ${id}: page threw ${err.message}`, st.name); P = null; }
            if (P && v == null && !P.has) seen.set(g, P);
          }
          if (v == null && P) { if (P.has) { v = P.a.v; ld = !!P.a.ld; } else why = P.why || why; x.say = P.say; }
          else if (v == null) x.say = '';
        }
        if (v == null) {
          const b = { sp, stat: s.key, part, why }, ok = ALLOWED.find(a => a.test(b)), say = x.say || '';
          if (ok) { out.allowed++; if (seen.get(g) && !say) note(out.bad, `${label} ${id}: an allowed blank and the page says nothing`, st.name); }
          else { out.blank++; note(out.blanks, `${sel.k === 't' ? 'side' : label}${lens ? `.${lens}` : ''} ${s.key} / ${part}${cw !== 'full' ? `:${cw}` : ''} [${why || 'nothing'}]`, st.name, say); }
          continue;
        }
        if (ld) out.last++; else out.real++;
        if (!Number.isFinite(+v)) { note(out.bad, `${label} ${id}: not a finite number (${v})`, st.name); continue; }
        const count = s.kind === 'n' && !s.sgn && !S.SX_RT[s.key] && !S.SX_LGP[s.key] && !/^(?:svp|pm|lead|fin|st|tp|mar)$/.test(s.key);
        if (st.live && count && T && (T.s === 'on' || T.s === 'done') && T.v != null && +v < +T.v - 0.006) note(out.bad, `${label} ${id}: ${(+v).toFixed(2)} under the ${T.v} already there`, st.name);
        got.set(id, { v: +v, ld, count: count || s.key === 'mar', s, lens, part, cw });
      }
      // parts add up to their whole; a sum is its parts
      // a sum that doesn't add is asked of the page again, each of its numbers opened: the engine asked alone may not have had the page's own reads yet
      const fresh = new Set(), again = async L => { for (const p of L) { if (fresh.has(p)) continue; fresh.add(p); try { out.page++; const M = (await st.open(sel, { stat: p.s.key, part: p.part, cw: p.cw, ...(p.lens ? { lens: p.lens } : {}) })).m, A = M.st && M.st.key === p.s.key && M.part === p.part ? M.A : null; if (A && A.v != null && A.k !== 'no' && A.k !== 'wait') { p.v = +A.v; p.ld = !!A.ld; } } catch { /* (the engine's number stands) */ } } };
      const at = (lens, k, p) => got.get(`${lens || ''}|${k}|${p}|full`);
      for (const w of got.values()) {
        if (w.cw !== 'full' || !w.count) continue;
        for (const [whole, parts] of SPLITS) {
          if (w.part !== whole) continue;
          const P = parts.map(p => at(w.lens, w.s.key, p)); if (P.some(p => !p)) continue;
          const ot = at(w.lens, w.s.key, 'ot'), add = () => P.reduce((a, p) => a + p.v, 0) + (whole === 'full' && st.over && ot && (/^(?:q1|p1|f5)$/.test(parts[0]) /* (innings 6 to 9 are just those: extra innings stand by themselves) */ || (parts[0] === 'h1' && !/^(?:hoops|grid)$/.test(S.sxFam(sp)))) ? ot.v : 0);
          let sum = add();
          const tol = Math.max(0.06, 0.002 * Math.abs(w.v)) + (/^(?:h1|f5)$/.test(parts[0]) && whole === 'full' && S.sxFam(sp) === 'bb' ? 0.15 * Math.abs(w.v) : 0) + (st.live && w.s.key === 'min' ? 1 : 0) /* (Real's box has a whole game's minutes in whole ones, and a quarter's are counted to the second: up to one apart) */;
          if (Math.abs(sum - w.v) > tol) { await again([w, ...P, ...(ot ? [ot] : [])]); sum = add(); }
          if (Math.abs(sum - w.v) > tol) note(out.bad, `${sel.k === 't' ? 'side' : label}${w.lens ? `.${w.lens}` : ''} ${w.s.key}: ${parts.join(' + ')} is ${sum.toFixed(2)}, ${whole} is ${w.v.toFixed(2)}${[w, ...P].some(p => p.ld) ? ' (last resort among them)' : ''}`, st.name);
        }
        if (sel.k === 't') continue;
        for (const [whole, ...parts] of SUM[S.sxFam(sp)] || []) {
          if (w.s.key !== whole) continue;
          const P = parts.map(([k, m]) => [at(w.lens, k, w.part), m]); if (P.some(p => !p[0])) continue;
          let sum = P.reduce((a, [p, m]) => a + m * p.v, 0);
          if (Math.abs(sum - w.v) > Math.max(0.06, 0.002 * Math.abs(w.v))) { await again([w, ...P.map(p => p[0])]); sum = P.reduce((a, [p, m]) => a + m * p.v, 0); }
          if (Math.abs(sum - w.v) > Math.max(0.06, 0.002 * Math.abs(w.v))) note(out.bad, `${label} ${whole} / ${w.part}: its parts come to ${sum.toFixed(2)}, it says ${w.v.toFixed(2)}${[w, ...P.map(p => p[0])].some(p => p.ld) ? ' (last resort among them)' : ''}`, st.name);
        }
      }
    }
  }

  let i = 0;
  for (const make of H.states) {
    let st; try { st = await make.up(); } catch (e) { note(out.bad, `the made-up moment could not be set up: ${e.stack.split('\n').slice(0, 3).join(' | ')}`, make.name); continue; }
    // every selection before the game and at one moment in play; else one player and one side in turn
    const sels = st.sels, P = sels.filter(s => s.k !== 't'), T = sels.filter(s => s.k === 't');
    const pick = FULL || make.all ? sels : [P[i % (P.length || 1)], T[i % (T.length || 1)]].filter(Boolean);
    await walk({ ...st, name: make.name }, pick, i++);
  }
  if (!FULL) out.skip.add('not every selection at every moment: all of them before the game and at mid-game, else one player and one side in turn (FULL=1 walks all)');
  const flat = M => [...M].map(([k, x]) => ({ k, n: x.n, st: [...x.st].join(' '), say: x.more || '' }));
  return { ...out, blanks: flat(out.blanks), bad: flat(out.bad), skip: [...out.skip], sels: [...out.sels], states: [...out.states] };
}

/* ================================================================ the made-up worlds ================================================================ */
const POS = { hoops: ['G', 'F', 'C'], grid: ['QB', 'RB', 'WR', 'TE', 'K', 'P', 'LB', 'CB'], nhl: ['C', 'LW', 'D', 'G'], soccer: ['F', 'M', 'D', 'G'] };
/** one player of every position (a position the made-up squad lacks: another man's games under it, and said so) */
function reps(sp, fam, men, out) {
  const L = [];
  for (const pos of POS[fam] || []) { let m = men.find(x => x.pos === pos); if (!m) { m = { ...men[0], pos }; out.skip.add(`position ${pos}: no such made-up player, walked on another's games under that position`); } L.push(m); }
  return L;
}
/** what a page is read from, cut to the newest n games of this season (and none of the last) */
function thin(p, a, n) {
  if (!a) return a;
  const old = /season=2025\b/.test(p), k = old ? 0 : n, newest = L => L.slice().sort((x, y) => Date.parse(y.dateTime || y.day || 0) - Date.parse(x.dateTime || x.day || 0)).slice(0, k);
  const o = { ...a };
  if (Array.isArray(o.playerBoxScores) && !/^\/games\//.test(p)) o.playerBoxScores = newest(o.playerBoxScores);
  if (Array.isArray(o.teamBoxScores)) o.teamBoxScores = newest(o.teamBoxScores);
  if (Array.isArray(o.games)) o.games = newest(o.games);
  if (Array.isArray(o.plays) && !/^\/games\//.test(p)) o.plays = [];
  if (o.schedule && Array.isArray(o.schedule.sections)) {
    const F = o.schedule.sections.flatMap(s => s.items).filter(x => x.outcome).reverse(), gone = new Set(F.slice(k));
    o.schedule = { ...o.schedule, sections: o.schedule.sections.map(s => ({ ...s, items: s.items.filter(x => !gone.has(x)) })) };
  }
  return o;
}
const THIN = [0, 1, 2, 5];
const stripOf = h => ((/<div class="sxpj[\s\S]*?(?=<div data-sxp=|$)/.exec(h) || [''])[0]).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const harness = (sp, out) => (/^(?:nba|wnba|ncaam|ncaaw|nfl|ncaaf|nhl|soccer)$/.test(sp) ? liveH(sp, out) : /^(?:mlb|ncaabb)$/.test(sp) ? ballH(sp, out) : /^(?:tennis|golf|ufc)$/.test(sp) ? soloH(sp, out) : /^(?:cs2|lol|dota2|val)$/.test(sp) ? esH(sp, out) : (() => { throw new Error(`the script knows a sport this test has no made-up games for: ${sp}`); })());

/* ---- the eight with a clock: every play of a made-up game */
async function liveH(sp, out) {
  const L = require('./_live_sum_world'), G = L.LG[sp], fam = G.f;
  L.G[G.as || sp].phase = 'pre'; // (the made-up season's own game is not on: a moment in play brings its own, cut from the play-by-play)
  const s = L.sim(sp), sOt = G.ot ? L.sim(sp, { ot: true }) : null;
  const up = async (o = {}) => {
    L.clock.now = o.live ? L.clock.T00 : L.clock.T0 - 2 * 36e5;
    const W = await L.world(o.n == null ? {} : { ans: p => thin(p, L.fxA(p), o.n) }), S = W.S;
    const sels = () => [...reps(sp, fam, L.squad(sp).map(p => L.selP(sp, p)), out), L.selT(sp), L.selT(sp, true)];
    return { W, S, sels: sels(), open: async (sel, q) => { let r = await W.open(sel, q, 3); for (let i = 0; i < 12 && r.m.A && (r.m.A.k === 'wait' || r.m.A.hold); i++) r = await W.secs(5); return { m: r.m, strip: stripOf(r.h) }; } };
  };
  const at = (m, sim, extra = {}) => async () => { const u = await up({ live: true }); u.W.at[sp] = L.cut(sim, m); u.W.list(sp); u.W.row(sp); u.W.screen(sp); return { ...u, live: true, ...extra }; };
  const half = Math.ceil(G.n / 2), states = [
    { name: 'before', all: true, up: () => up() },
    { name: 'early', up: at({ per: 1, left: G.len * 0.85 }, s) },
    { name: 'mid', all: true, up: at({ per: half, left: G.len * 0.5 }, s) },
    { name: 'break', up: at({ per: half, left: 0, pn: G.n === 3 ? 'End 2nd' : 'Half' }, s) },
    { name: 'late', up: at({ per: G.n, left: G.len * 0.06 }, s) },
    ...(sOt ? [{ name: 'overtime', up: at({ per: G.n + 1, left: G.ot * 0.6 }, sOt, { over: true }) }] : []),
    ...THIN.map(n => ({ name: `${n} earlier games`, up: () => up({ n }) })),
  ];
  if (!sOt) out.skip.add('overtime in play: the made-up game of this sport has none');
  return { states };
}

/** (a part whose plays are being read says "working it out…" for six seconds: here for none, on a clock that is the real one) */
const NOWAIT = src => src.replace('SX_RD_MS = 6000', 'SX_RD_MS = 0').replace('SX_HOLD_MS = 10000', 'SX_HOLD_MS = 300'), calm = async f => { let r = await f(); for (let i = 0; i < 15 && r.m.A && (r.m.A.k === 'wait' || r.m.A.hold); i++) { await new Promise(x => setTimeout(x, 100)); r = await f(); } return { m: r.m, strip: stripOf(r.h) }; };
/* ---- baseball: a season in which box and plays tell one game, and one of them on */
async function ballH(sp, out) {
  const X = require('./_sx179'), IB = require('../tools/preview/iceball'), T0 = Date.now() - 5 * 864e5, C = IB.CLUB[sp];
  const all = IB.season(sp, T0, { n: 25 }), extra = all.games.find(g => g.np > 9);
  const man = p => ({ k: 'p', sp, id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: C.key, tid: String(C.id), pos: p.position });
  const men = () => { const seen = new Map(); for (const p of all.men) if (!seen.has(p.position) && /^(?:RF|SP|RP|C)$/.test(p.position)) seen.set(p.position, man(p)); return [...seen.values(), { k: 't', sp, id: String(C.id), n: C.name, key: C.key }]; };
  const up = async (o = {}) => {
    const g = o.game, W = g ? { ...all, games: all.games.filter(x => x !== g) } : all, lv = g ? IB.live(g, o.c, Date.now() - 36e5) : null, E = IB.espn(W);
    const w = await X.world({ names: NEED, src: NOWAIT(X.SRC), gm: q => { const t = E.get(q.url); setTimeout(() => (t ? q.onload({ status: 200, responseText: t, responseHeaders: '', finalUrl: q.url }) : q.onerror({})), 1); return { abort() {} }; },
      f: (p, ask) => {
        if (lv && p.startsWith(`/games/${g.gid}/sport/${sp}/`)) return /\/stats/.test(p) ? lv.stats : /\/feed/.test(p) ? lv.feed : { game: lv.game };
        let a = IB.answer(W, p) ?? ask();
        if (lv && a && Array.isArray(a.plays) && /\/plays\/recent/.test(p)) { const id = +/^\/players\/(\d+)/.exec(p)[1]; a = { ...a, plays: [...lv.feed.plays.filter(x => x.primaryPlayerId === id), ...a.plays] }; }
        return o.n == null ? a : thin(p, a, o.n);
      } }), S = w.S;
    if (lv) Object.assign(S.cur, { sport: sp, key: `${sp}:${g.gid}`, gameId: String(g.gid), watch: { id: g.gid, sport: sp }, phase: 'done', preds: {}, data: null, boxAt: Date.now(), game: { ...lv.game, sport: sp }, liveInjuries: [], livePeriods: lv.stats.gameBoxScore.periods, liveTeamBox: lv.stats.gameBoxScore.teamBoxScores, liveBox: JSON.parse(JSON.stringify(lv.stats.playerBoxScores)), finalBox: '' });
    return { S, sels: men(), live: !!lv, over: !!(lv && o.c >= 1e5), open: (sel, q) => calm(() => w.open(sel, q)) };
  };
  out.skip.add('batting positions other than RF and C: the script gives every batter the same stats');
  const g = all.games[0], states = [
    { name: 'before', all: true, up: () => up() },
    { name: 'early', up: () => up({ game: g, c: 2 * 1e4 }) },
    { name: 'mid', all: true, up: () => up({ game: g, c: 5 * 1e4 }) },
    { name: 'break', up: () => up({ game: g, c: 5 * 1e4 + 5000 }) },
    { name: 'late', up: () => up({ game: g, c: 9 * 1e4 }) },
    ...(extra ? [{ name: 'overtime', up: () => up({ game: extra, c: 10 * 1e4 }) }] : []),
    ...THIN.map(n => ({ name: `${n} earlier games`, up: () => up({ n }) })),
  ];
  if (!extra) out.skip.add('extra innings in play: no made-up game of the season went past nine');
  return { states };
}

/* ---- those who play alone */
async function soloH(sp, out) {
  const X = require('./_sx179'), SO = require('../tools/preview/solo'), T0 = Date.now() - 5 * 864e5;
  const up = async (o = {}) => {
    const W = SO.world(T0, o.live ? { live: o.live, now: Date.now() } : {});
    const w = await X.world({ names: NEED, src: NOWAIT(X.SRC), gm: q => { setTimeout(() => { const t = W.get(q.url); if (t == null) q.onerror({}); else q.onload({ status: 200, responseText: t, responseHeaders: '', finalUrl: q.url }); }, 1); return { abort() {} }; },
      f: (p, ask) => { const a = W.answer(p) || ask(); return o.n == null ? a : thin(p, a, o.n); } }), S = w.S;
    if (o.live) { const g = SO.tennisGame(W.live); Object.assign(S.cur, { sport: sp, key: `${sp}:${g.id}`, gameId: String(g.id), watch: { id: g.id, sport: sp }, phase: 'done', preds: {}, data: null, boxAt: Date.now(), game: { ...g, sport: sp }, liveBox: (W.answer(`/games/${g.id}/sport/tennis/stats`) || {}).playerBoxScores || [], finalBox: '' }); }
    return { S, sels: [X.solo(sp, sp === 'ufc' ? 't' : 'p')], live: !!o.live, open: (sel, q) => calm(() => w.open(sel, q)) };
  };
  const states = [
    { name: 'before', all: true, up: () => up() },
    ...(sp === 'tennis' ? [{ name: 'early', up: () => up({ live: 9 }) }, { name: 'mid', all: true, up: () => up({ live: 70 }) }, { name: 'late', up: () => up({ live: 100 }) } /* (the second set's last games: at 115 points this made-up match is over) */] : []),
    ...THIN.map(n => ({ name: `${n} earlier games`, up: () => up({ n }) })),
  ];
  if (sp === 'tennis') out.skip.add('a break between sets and a deciding tie-break: not set up by themselves');
  else out.skip.add(sp === 'golf' ? 'a tournament in play: no made-up leaderboard of one here' : 'a fight in play: no made-up fight in progress here');
  return { states };
}

/* ---- the four esports: a made-up year behind a stand-in Edge */
async function esH(sp, out) {
  const X = require('./_sx179'), { feed, KEY } = require('./_feed'), { make } = require('./_es_world');
  const FAST = X.SRC.replace(/BD_GAP = \d+/, 'BD_GAP = 2').replace(/BD_MIN = \d+/, 'BD_MIN = 400').replace('SX_HOLD_MS = 10000', 'SX_HOLD_MS = 100');
  const up = async (o = {}) => {
    const W = make({ sp, now: Date.now(), ...(o.live ? { extra: [{ at: -1, a: 0, h: 1, more: { live: true } }] } : {}) });
    if (o.n != null) { // (the newest n finished matches of every side, and no more)
      const has = new Map(), keep = []; for (const m of W.all) { if (m.up || m.live) { keep.push(m); continue; } const t = [m.a, m.h].filter(Boolean); if (t.every(x => (has.get(x.id) || 0) < o.n)) { keep.push(m); for (const x of t) has.set(x.id, (has.get(x.id) || 0) + 1); } }
      W.all.splice(0, W.all.length, ...keep);
    }
    const F = feed(W.ans, { lim: 1000 }), w = await X.world({ names: [...NEED, 'BDL'], src: FAST, store: { settings: { insights: false, preload: false }, edge: { key: KEY } }, gm: q => { const h = F.gm(q); return h === undefined ? { abort() {} } : h; } }), S = w.S;
    const T = W.T[0], men = [0, 1, 2, 3, 4].map(i => ({ k: 'p', sp, id: W.epid(T.id, W.P.get(T.id)[i].id), n: W.P.get(T.id)[i].n, key: T.key, tid: W.eid(T.id) }));
    const open = async (sel, q) => { await w.open(sel, q); const r = await w.till(r => r.m && !r.m.busy && !r.m.fill && !(r.m.A && r.m.A.hold) && !S.BDL.q.size); return { m: r.m, strip: stripOf(r.h) }; };
    return { S, sels: [...(FULL || o.n == null ? men : men.slice(0, 1)), { k: 't', sp, id: W.eid(T.id), n: T.name, key: T.key, tid: W.eid(T.id) }], live: !!o.live, open };
  };
  out.skip.add('esports players have no positions: all five of one side before the game');
  out.skip.add('early / late / a break / overtime of a map: the panel is told nothing of how a map stands, so one match in play stands for them');
  return { states: [{ name: 'before', all: true, up: () => up() }, { name: 'mid', up: () => up({ live: true }) }, ...THIN.map(n => ({ name: `${n} earlier games`, up: () => up({ n }) }))] };
}

/* ================================================================ run ================================================================ */
if (require.main !== module) module.exports = { harness, NEED, SUM, SPLITS }; // (tests/lab_sums_unit.js stands on these made-up moments)
else if (process.argv[2] === '--sport') {
  const sp = process.argv[3];
  if (/^(?:nba|wnba|ncaam|ncaaw|nfl|ncaaf|nhl|soccer)$/.test(sp)) { // (the live world asks the script for a fixed list of names: this test's are added to it)
    const script = require('./_script'), load0 = script.load;
    script.load = (names, store, opts) => load0([...new Set([...names, ...NEED])], store, opts);
  }
  job(sp).then(r => { process.stdout.write(`\n@@${JSON.stringify(r)}\n`, () => process.exit(0)); }, e => { process.stdout.write(`\n@@${JSON.stringify({ sp, crash: String(e && e.stack || e) })}\n`, () => process.exit(0)); });
} else {
  const { load, check, done } = require('./_script'), t0 = Date.now(), FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
  const SPORTS = Object.keys(load(['SX_SPN'], {}, { file: FILE }).SX_SPN), only = (process.env.SP || '').split(',').filter(Boolean), todo = SPORTS.filter(s => !only.length || only.includes(s));
  const heavy = ['nfl', 'nba', 'nhl', 'mlb', 'ncaaf', 'wnba', 'ncaaw', 'ncaam', 'soccer', 'ncaabb'], queue = todo.slice().sort((a, b) => (heavy.indexOf(a) + 1 || 99) - (heavy.indexOf(b) + 1 || 99)), R = [];
  const one = sp => new Promise(res => {
    const t = Date.now(); let buf = '';
    const c = cp.spawn(process.execPath, [__filename, '--sport', sp], { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
    c.stdout.on('data', d => { buf += d; }); c.stderr.on('data', d => { buf += d; });
    c.on('close', () => { const i = buf.lastIndexOf('\n@@'); let r; try { r = JSON.parse(buf.slice(i + 3)); } catch { r = { sp, crash: buf.slice(-600) }; } r.secs = Math.round((Date.now() - t) / 1000); process.stderr.write(`  ${sp}: ${r.secs} s\n`); res(r); });
  });
  const lane = async () => { while (queue.length) R.push(await one(queue.shift())); };
  Promise.all([lane(), lane()]).then(() => {
    R.sort((a, b) => todo.indexOf(a.sp) - todo.indexOf(b.sp));
    const pad = (x, n) => String(x).padStart(n);
    console.log(`\n${'sport'.padEnd(8)}${pad('walked', 8)}${pad('real', 8)}${pad('last', 8)}${pad('blank', 8)}${pad('allowed', 8)}${pad('page', 7)}${pad('wrong', 7)}`);
    for (const r of R) console.log(r.crash ? `${r.sp.padEnd(8)} DID NOT RUN` : `${r.sp.padEnd(8)}${pad(r.walked, 8)}${pad(r.real, 8)}${pad(r.last, 8)}${pad(r.blank, 8)}${pad(r.allowed, 8)}${pad(r.page, 7)}${pad(r.bad.reduce((a, b) => a + b.n, 0), 7)}`);
    console.log('\nallowed blanks:'); for (const a of ALLOWED) console.log(`  - ${a.why}`);
    console.log('\nwhat was walked, and what was not:');
    for (const r of R) if (!r.crash) console.log(`  ${r.sp}: ${r.sels.join(', ')} — ${r.states.join(', ')}${r.skip.length ? `\n      not walked: ${r.skip.join('; ')}` : ''}`);
    console.log('  everywhere: first / middle / last minutes are walked of the whole game (part g) alone, not of a quarter, half or period; no filters (opponent, home, without a player), no posted lines, no reading held');
    if (todo.length < SPORTS.length) console.log(`  SP given: ${SPORTS.filter(s => !todo.includes(s)).join(', ')} not walked`);
    const cap = process.env.VERBOSE ? 1e9 : 8;
    for (const r of R) for (const [what, L] of [['blank', r.blanks || []], ['wrong', r.bad || []]]) if (L.length) {
      console.log(`\n${r.sp} ${what} (${L.length} kinds):`); for (const x of L.slice(0, cap)) console.log(`  ${x.k}  ×${x.n} [${x.st}]${x.say ? `  "${x.say}"` : ''}`); if (L.length > cap) console.log(`  … ${L.length - cap} more (VERBOSE=1)`);
    }
    if (process.env.OUT) require('fs').writeFileSync(process.env.OUT, JSON.stringify(R));
    for (const r of R) {
      if (r.crash) { check(`${r.sp}: walked`, false, r.crash); continue; }
      check(`${r.sp}: no blank that isn't allowed`, !r.blank, `${r.blank} of ${r.walked}`);
      check(`${r.sp}: every number finite, never under what is there, parts and sums adding, last resorts saying so`, !r.bad.length, `${r.bad.length} kinds`);
    }
    console.log(`${Math.round((Date.now() - t0) / 1000)} s`);
    done();
  });
}
