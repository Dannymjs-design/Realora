// screens.js — one made-up college game with a kept free look: the margin and the total every screen says (point 3 of S2)
'use strict';
const T = process.env.TREE || '/tmp/claude-0/s/146292039528/scratchpad/r5/wt32-tier', path = require('path');
const { World, run, clock, hash } = require(T + '/tests/_hm_world.js');
const T0 = Date.parse('2026-12-23T21:00:00Z'), C = clock(T0);
const NM = ['hmBoard', 'hmGames', 'hmMdl', 'hmMdlNow', 'hmPj', 'hmRegions', 'hmV', 'hmRowM', 'hmReset', 'sxBlank', 'flModel', 'flSlim', 'flLine', 'flWords', 'sxMdRec', 'sxProjOf', 'sxEst', 'sxPjStrip', 'sxModel', 'mdlKeep', 'mdlNow', 'mdlHoops', 'hoopsModel', 'flEntry', 'MARGIN_SD', 'TOTAL_SD', 'setCur(g, sp) { cur.game = g; cur.sport = sp; cur.key = g ? `${sp}:${g.id}` : null; cur.watch = g && { id: g.id, sport: sp }; cur.offPage = false; }', 'stale() { flAll = null; flMem.clear(); }', 'setUi(v) { ui = v; }', 'sxMdMem', 'glRead'];
function mkUi() { const st = () => ({ display: 'none' }), b = { _h: '', scrollTop: 0, style: {}, clientHeight: 800 }; Object.defineProperty(b, 'innerHTML', { get() { return this._h; }, set(v) { this._h = String(v); } }); b.querySelector = () => null; b.querySelectorAll = () => []; return { head: { innerHTML: '', querySelector: () => null }, body: b, gl: { style: st() }, wbar: { style: st() }, sxBar: { style: st() }, sxIn: { value: '', blur() {} }, find: null }; }
const txt = h => String(h || '').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<i class="sxav[\s\S]*?<\/i>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const CONF = { ncaam: ['SWAC', 'SEC'], ncaaw: ['MEAC', 'Big 10'] };
(async () => {
  for (const sp of ['ncaam', 'ncaaw']) {
    const W = World({ sports: { [sp]: { games: 3, sides: 12, per: 4, days: 40 } } }); W.tot = () => '141.5';
    const S = await run(W, NM, { clock: C, file: process.env.RP_FILE }); S.setUi(mkUi()); S.view.sx = { ...S.sxBlank(), back: { tab: 'team' } }; S.hmReset(S.view.sx.back); S.hmOpen(); S.hmPump(); await S.rest(30000);
    const G = S.hmGames(sp, 0), g = G[0]; console.log('==', sp, G.length, 'games', g && [g.a.k, g.h.k, g.sn, g.tot, g.spr, g.a.cf, g.h.cf, Object.keys(g)]);
    for (const [what, ca, ch, oc, drop] of [['both named', CONF[sp][0], CONF[sp][1], 1], ['the away side has none', '', CONF[sp][1], 1], ['nothing named', '', '', 0], ['kept by an older version (rows four long)', CONF[sp][0], CONF[sp][1], 0, 1]]) {
      // the free look as flSlim keeps it, from two schedules in Real's shapes
      const rows = (id, us, them, L) => Array.from({ length: 11 }, (_, i) => ({ g: 7000 + i, s: 2027, sc: `${us + (i % 5) * 3}-${them + (i % 3) * 4}`, o: us + (i % 5) * 3 > them + (i % 3) * 4 ? 'W' : 'L', opp: 900 + i, v: i % 2 ? '@' : 'vs', d: 'Nov 1', oc: oc ? L[i % L.length] : null }));
      const conf = { [g.a.id]: ca, [g.h.id]: ch }, tm = s => ({ id: +s.id, key: s.k, name: s.n, conference: conf[s.id] || null });
      const game = { id: +g.id, sport: sp, season: 2027, seasonType: 'regularseason', status: 'scheduled', dateTime: new Date(g.t).toISOString(), awayTeamId: +g.a.id, homeTeamId: +g.h.id, awayTeam: tm(g.a), homeTeam: tm(g.h) };
      const d = { game, teamIds: [+g.a.id, +g.h.id], flow: { sched: { [g.a.id]: rows(g.a.id, 62, 74, ['SEC', 'Big 12', 'SWAC', null, 'SWAC']), [g.h.id]: rows(g.h.id, 78, 64, ['SWAC', 'MEAC', 'ACC', 'Big South', 'Big 12']) } }, teamFeeds: [], extra: {} };
      const x = S.flSlim(d, sp); if (drop) { for (const t of x.t) x.sch[t] = x.sch[t].map(r => r.slice(0, 4)); delete x.c; }
      S.store.flSt = { [`${sp}:${g.id}`]: { ask: Date.now(), n: 1, ok: Date.now(), x } }; S.stale();
      const m = S.flModel(sp, { x, ok: -1 }, game), P = m.pre, r2 = v => (v == null ? null : +(+v).toFixed(2)), M = S.hmMdl(g), line = S.flLine({ sport: sp, id: g.id, start: g.t });
      const mk = S.mdlKeep(m, sp), tip = S.mdlHoops(mk, { ...game, status: 'inprogress', period: 1, timeRemainingMinutes: sp === 'ncaam' ? 20 : 10, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 }, sp);
      const b = S.hmBoard(g), pj = b.teams.map(r => { const p = S.hmPj(r, g); return `${r.key} ${r.tk || r.pid}: ${p ? p.v : 'none'}${p && p.lean ? p.lean : ''}`; });
      const sel = { k: 't', sp, id: g.h.id, n: g.h.n, key: g.h.k, tid: g.h.id }, strip = q => { S.view.sx = { ...S.sxBlank(), mode: 't', sel, ...q }; const t = txt(S.sxPjStrip(S.sxModel())).replace(/\u00a0/g, ' '); return t; };
      const away = [strip({ stat: 'mar', lens: 'game', line: -10.5 }), strip({ stat: 'tot', lens: 'game', line: 141.5 }), strip({ stat: 'win', lens: 'game' })];
      if (what === 'both named') { S.view.sx = { ...S.sxBlank(), back: { tab: 'team' } }; S.hmV.all = true; const R = S.hmRegions(); console.log('   the main screen, drawn:', Object.entries(R).map(([k, h]) => `${k}: ${txt(h).slice(0, 420)}`).join('\n      ')); }
      S.setCur(game, sp); const rl = S.sxMdRec(sp), on = ['mar', 'tot'].map(stat => S.sxProjOf(sel, { stat, lens: 'game', part: 'full' })), Mon = S.hmMdl(g), here = [strip({ stat: 'mar', lens: 'game', line: -10.5 }), strip({ stat: 'win', lens: 'game' })]; S.setCur(null, '');
      console.log(`-- ${what}: the model ${r2(P.margin)} (points ${r2(P.h - P.a)}, total ${r2(P.T)}, final ${r2(P.final)}, tier ${!!P.tier})`);
      console.log('   list row / picker:', line); console.log('   free look on the game page:', S.flWords(sp, m, [g.a.k, g.h.k]).pre);
      console.log('   main screen:', M && [r2(M.mar), r2(M.tot), M.by], '· its rows:', pj.join(' | ')); console.log('   the game open:', rl && [r2(rl.pred.projected_points.home - rl.pred.projected_points.away), r2(rl.pred.projected_points.home + rl.pred.projected_points.away)], on.map(o => o && r2(o.v)), Mon && [r2(Mon.mar), r2(Mon.tot)]);
      console.log('   a side\'s page, away from the game:', away.join(' ‖ ')); console.log('   …with the game open:', here.join(' ‖ ')); console.log('   the tile\'s model at the tip:', [r2(tip.h - tip.a), r2(tip.final)]);
    }
    delete S.store.flSt; S.stale(); console.log('-- no free look kept, no reading:', S.hmMdl(g), S.hmBoard(g).teams.map(r => [r.key, r.line, r.own, (S.hmPj(r, g) || {}).v]));
  }
  process.exit(0);
})().catch(e => { console.log(e.stack); process.exit(1); });
