/* 1.93.0 — a number for every stat, what its tests share: college sides in Real's shapes with the conferences Real names, and lists cut to a few games (made up, on tools/preview/fixtures.js). */
const X = require('./_sx179'), { G, world, SRC } = X;
const CONF = ['Big 10', 'NEC', 'A 10', 'SWAC', 'ACC', 'OVC'], cf = id => CONF[Number(id) % CONF.length];
/** o: { keep: how many finals each side's list has (this season; last season's then empty), men: { player id: how many games }, usual: { side id: { label: value, games } } Real's page of the season, next: false (no game to come) } */
const answers = (sp, o = {}) => (p, ask) => {
  const a = ask(); let m; if (!a) return a; const last = /season=2025\b/.test(p);
  if ((m = new RegExp(`^/teams/(\\d+)/sport/${sp}/schedule`).exec(p)) && a.schedule) {
    let left = o.keep == null ? 1e9 : last ? 0 : typeof o.keep === 'object' ? o.keep[m[1]] ?? 1e9 : o.keep; const S = a.schedule.sections.map(s => ({ ...s, items: s.items.map(i => ({ ...i })) })), F = S.flatMap(s => s.items).filter(i => i.outcome).reverse(), out = new Set(F.slice(left));
    for (const s of S) s.items = s.items.filter(i => !out.has(i) && (i.outcome || o.next !== false)).map(i => (i.opponent && !i.opponent.conference ? { ...i, opponent: { ...i.opponent, conference: cf(i.opponent.id) } } : i)); return { schedule: { ...a.schedule, sections: S } };
  }
  if ((m = new RegExp(`^/teamstretch/(\\d+)/feed`).exec(p)) && o.keep != null && Array.isArray(a.teamBoxScores)) { const n = last ? 0 : typeof o.keep === 'object' ? o.keep[m[1]] ?? 1e9 : o.keep; return { ...a, teamBoxScores: a.teamBoxScores.slice().sort((x, y) => Date.parse(y.dateTime) - Date.parse(x.dateTime)).slice(0, n) }; }
  if ((m = new RegExp(`^/teams/(\\d+)/sport/${sp}/seasonfeed`).exec(p))) { const n = o.keep == null ? 1e9 : last ? 0 : typeof o.keep === 'object' ? o.keep[m[1]] ?? 1e9 : o.keep, U = (o.usual || {})[m[1]]; return { ...a, games: (a.games || []).slice(0, n).map(g => ({ ...g, homeTeam: { ...g.homeTeam, conference: cf(g.homeTeamId) }, awayTeam: { ...g.awayTeam, conference: cf(g.awayTeamId) } })), statsInfo: { ...(a.statsInfo || {}), season: last ? 2025 : 2026, games: U ? U.games : Math.min(n, 1e6) === 1e6 ? undefined : n, stats: U ? { Offense: Object.entries(U).filter(([k]) => k !== 'games').map(([k, v]) => ({ label: k, displayLabel: k, value: String(v), rank: 9 })) } : {} } }; }
  if ((m = new RegExp(`^/players/(\\d+)/sport/${sp}/(?:seasonfeed|plays/recent)`).exec(p)) && o.men && o.men[m[1]] != null) { const n = last ? 0 : o.men[m[1]], k = Array.isArray(a.playerBoxScores) ? 'playerBoxScores' : Array.isArray(a.plays) ? 'plays' : null; if (k === 'playerBoxScores') return { ...a, playerBoxScores: a.playerBoxScores.slice().sort((x, y) => Date.parse(y.dateTime) - Date.parse(x.dateTime)).slice(0, n) }; return k ? { ...a, plays: [] } : a; }
  return a;
};
/** Every stat and part of a page → [[lens, stat, part], …]; the shoot-outs are a page of their own, by minutes a stretch. */
const every = (S, sel) => { const t = sel.k === 't', L = []; for (const l of t && sel.sp !== 'ufc' ? ['for', 'against', 'game'] : [null]) for (const s of S.sxStats(sel.sp, t ? 't' : 'p', l, sel.pos || '')) for (const p of ['full', ...(s.parts || [])]) if (p !== 'g' && p !== 'so') L.push([l, s, p]); return L; };
module.exports = { ...X, answers, every, cf, CONF, strip: r => (/<div class="sxpj[\s\S]*?(?=<div data-sxp=|$)/.exec(r.h) || [''])[0] };
