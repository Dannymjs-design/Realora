// The visual review of 1.95.0 (its 23 findings): each fix in its own block, "1", "2" … by the finding's number. Every fixture is made up.
//   node tests/lab_visual_unit.js     (on another copy of the script: LV_FILE=C:/…/old.user.js — each block's own checks fail on the script before it)
require('./_script').always.noLead = 1; // (an NBA lead's own give-back is tests/v234_lead_back_unit.js's)
const { load, check, done } = require('./_script'), fs = require('fs'), path = require('path');
const FILE = process.env.LV_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const L = (names, store, opts) => load(names, store, { ...opts, file: FILE });
const T = async (name, f) => { let ok = false, d; try { [ok, d] = await f(); } catch (e) { d = String((e && e.stack) || e).slice(0, 400); } check(name, !!ok, d); };
const J = JSON.stringify, txt = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
/* an NBA game in the 3rd, as tests/v128_live_unit.js has it */
const fixture = () => {
  const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
  const game = { id: 77, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'IND', name: 'Pacers' }, homeTeam: { key: 'CLE', name: 'Cavaliers' }, period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 80, homeTeamScore: 78, dateTime: new Date(Date.now() - 5400e3).toISOString() };
  const pred = { summary: 's', winner: { team: 'Cavaliers', win_probability: 58 }, projected_points: { away: 110, home: 112 },
    period_points: [{ period: 'Q1', away: 27, home: 28 }, { period: 'Q2', away: 28, home: 28 }, { period: 'Q3', away: 27, home: 28 }, { period: 'Q4', away: 28, home: 28 }],
    team_stats: [{ team: 'IND', stat: 'Threes', value: 12.4, low: 8, high: 17 }, { team: 'CLE', stat: 'Threes', value: 13, low: 9, high: 18 },
      { team: 'IND', stat: 'Possession', value: 51 }, { team: 'CLE', stat: 'Possession', value: 49 }],
    market_reads: [{ market: 'Overtime', probability: 6, basis: 'close games' }, { market: 'A 10-0 run', probability: 50, basis: 'runs' }, { market: 'Both teams 100+', probability: 81 }],
    team_picks: [], player_props: [],
    player_projections: [
      { player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'PTS', value: 24, low: 16, high: 32 }, { stat: 'REB', value: 7, low: 4, high: 11 }, { stat: '3FG', value: 2.1, att: 5.5 }, { stat: 'FG%', value: 51 }] },
      { player: 'Jarrett Allen', team: 'CLE', stats: [{ stat: 'PTS', value: 13.6, low: 8, high: 20 }, { stat: 'REB', value: 10.2, low: 6, high: 15 }] }],
    statOrder: ['PTS', 'REB', '3FG', 'FG%'], statLines: [] };
  const rec = { at: Date.now() - 6000e3, kind: 'pre', sport: 'nba', label: 'IND @ CLE', names, bar: 60, fracRaw: 1, pred };
  const teamBox = [{ teamId: 1, statValues: sv({ '3fg': '8/20', reb: 30, pts: 80 }) }, { teamId: 2, statValues: sv({ '3fg': '9/24', reb: 28, pts: 78 }) }];
  const box = [{ teamId: 1, player: { firstName: 'Pascal', lastName: 'Siakam' }, statValues: sv({ pts: 18, reb: 5, '3fg': '2/4', 'fg%': 55 }) },
    { teamId: 2, player: { firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ pts: 9, reb: 8 }) },
    { teamId: 1, player: { firstName: 'Tyrese', lastName: 'Haliburton' }, statValues: sv({ pts: 12 }) },
    { teamId: 2, player: { firstName: 'Donovan', lastName: 'Mitchell' }, statValues: sv({ pts: 21 }) }];
  const periods = [{ label: '1st', awayTeamScore: 25, homeTeamScore: 30 }, { label: '2nd', awayTeamScore: 30, homeTeamScore: 24 }, { label: '3rd', awayTeamScore: 25, homeTeamScore: 24 }, { label: '4th', awayTeamScore: null, homeTeamScore: null }];
  return { names, game, pred, rec, teamBox, box, periods };
};

(async () => {
  /* ---- 1: the number from before the game beside the live one, on the Projections tab and under a card's meter */
  {
    const S = L(['predHtml', 'sxTblTap', 'trackHtml', 'cur', 'view'], { settings: { minConf: 60 } }), F = fixture(), copy = x => JSON.parse(J(x));
    const show = (game, rec = F.rec, pre = F.rec) => { Object.assign(S.cur, { sport: 'nba', key: 'nba:77', gameId: 77, watch: { id: 77, sport: 'nba' }, game, data: rec, preds: { pre, live: rec === pre ? null : rec, half: null, live2: null }, phase: 'done', liveTeamBox: F.teamBox, liveBox: F.box, livePeriods: F.periods, liveInjuries: [], finalBox: undefined, boxAt: Date.now() }); S.view.tab = 'players'; return String(S.predHtml()); };
    const rows = h => [...h.matchAll(/<tr class="b4r">([^]*?)<\/tr>/g)].map(m => [...m[1].matchAll(/<td>([^<]*)<\/td>/g)].map(x => x[1]).join('|')), live = show(F.game), R = rows(live);
    await T('1a in play, under each side\'s score by part: what each part and the Final were before the game', () => [R.includes('before|27|28|27|28|110') && R.includes('before|28|28|28|28|112'), R]);
    await T('1b …under a team number, both sides and their sum; none under one Real\'s box doesn\'t count, which stands as read', () => [R.includes('before|12.4|13|25.4') && !R.some(x => /^before\|51\|49/.test(x)), R]);
    await T('1c …under a player: what he has so far and what was read before, each in its own column (a made / tried as such, a percentage as read)', () => [R.includes('so far|18|5|2/4|') && R.includes('before|24|7|2.1/5.5|51'), R]);
    await T('1d …and the live cells above are as they were', () => [/<td title="has 18 now · the reading: 24, likely 16–32"><span class="lt"/.test(live), '']);
    await T('1e before the game no such line', () => { const h = show({ ...F.game, status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 36e5).toISOString() }); return [!/b4r/.test(h) && /Score by part/.test(h), '']; });
    await T('1f a reading made in play: the numbers are still those from before the game; with none held, its own, and it says "as read"', () => { const pred = copy(F.pred); pred.projected_points = { away: 118, home: 109 }; pred.player_projections[0].stats[0].value = 31; const rec = { ...F.rec, at: F.rec.at + 1e6, kind: 'live', fracRaw: 0.5, live: { away: 55, home: 54, period: 2 }, pred }, a = rows(show(F.game, rec)), b = rows(show(F.game, rec, null)); return [a.includes('before|27|28|27|28|110') && a.some(x => /^before\|24\|/.test(x)) && !a.some(x => /^as read/.test(x)) && b.includes('as read|27|28|27|28|118') && b.some(x => /^as read\|31\|/.test(x)), [a, b]]; });
    await T('1g a tap on the small line is a tap on the row above it', () => { show(F.game); const cl = (...c) => ({ contains: x => c.includes(x) }), mk = (c, t) => { const tr = { classList: cl(...c), children: null, previousElementSibling: null, querySelector: () => null }; tr.children = t.map(x => ({ textContent: x, parentElement: tr })); for (const d of tr.children) d.closest = s => (s === 'td' ? d : null); return tr; }, A = mk([], ['IND', '25', '80 › 121']), B = mk(['b4r'], ['before', '27', '110']); B.previousElementSibling = A; const tb = { contains: () => true, querySelectorAll: () => ['Score by part', 'Q1', 'Final'].map(textContent => ({ textContent })) }, a = S.sxTblTap(tb, A.children[1]), b = S.sxTblTap(tb, B.children[1]); return [a && b && a.t.team === 'IND' && J([a.t, a.st, a.part]) === J([b.t, b.st, b.part]), [a && a.t, b && b.t]]; });
    await T('1h a card\'s live line says it too, beside the likely range', () => { show(F.game); const t = { player: 'Pascal Siakam', team: 'IND', market: 'Points', pick: 'over', line: 20.5, projection: 24, confidence: 70 }, h = S.trackHtml(t, true, F.rec); return [/<span class="dim"> · before 24<\/span>/.test(h), txt(h)]; });
  }

  /* ---- 2, 3, 4: the main screen's biggest card, the order inside a game, and the side a row opens on (a made-up NBA night) */
  {
    const { World, run, clock } = require('./_hm_world'), C = clock(Date.parse('2026-12-23T21:00:00Z')), NM = ['hmBoard', 'hmTook', 'hmHero', 'hmPickRows', 'hmPj', 'hmRowGo', 'view'];
    const W = World({ sports: { nba: { games: 8, sides: 16, per: 6, days: 40, lined: 7, tweak: ({ g, s, p, W: w }) => {
      const i = w.sp.nba.L.indexOf(s), k = g.k; if (g.st !== 'final') return null;
      if (i === 0 && p.j === 0 && k <= 11) return { out: true }; if (i === 0 && p.j === 1) return { m: k <= 11 ? 36 : 28, set: { reb: k <= 11 ? 12 + (k % 3) : 6 + (k % 3) } };
      if (i === 6 && p.j === 0 && k <= 11) return { out: true }; if (i === 6 && p.j === 9) return k <= 11 ? { m: 18, set: { pts: 9, reb: 0, ast: 0 } } : { m: 4, set: { pts: 0, reb: 0, ast: 0 } }; // (the end of the bench: nothing in 4 minutes, then nine a night)
      if (i === 8 && p.j === 1) return k <= 6 ? { m: 47 } : { out: true };
      return null; }, notes: [{ pid: 1000001, st: 'Out', body: 'Knee' }, { pid: 1000601, st: 'Out', body: 'Knee' }] } } });
    const S = await run(W, NM, { clock: C, settings: {}, opts: { file: FILE }, file: FILE }); S.show(); await S.rest(); const N = S.hmNight(Date.now(), true), h = N.hero, sid = i => String(W.sp.nba.L[i].id);
    await T('2a the biggest card never tells of somebody whose usual number is 0.0, nor of the end of the bench: the next side\'s own story takes it', () => [h.kind === 'out' && +h.t.usual.toFixed(1) > 0 && h.s.id === sid(0), [h.kind, h.s && h.s.id, h.t && [h.t.pid, h.t.k, h.t.usual, h.t.now]]]);
    await T('2b …while the combo still leaves alone the side it always left alone: no leg moves with the card', () => [h.cs && h.cs.s.id === sid(6), h.cs && h.cs.s && h.cs.s.id]);
    await T('3 inside a game, before it starts, who has fewer than five games behind the number stands after the rest, however big his minutes', () => { const g = N.up.find(x => [x.a.id, x.h.id].includes(sid(8))), R = S.hmPickRows(g, S.hmBoard(g)).rows.filter(r => r.own == null) /* (Real's lines first, ours after them, each by itself) */, few = R.map(r => r.V.length < 5), i = few.indexOf(true); return [i >= 0 && few.slice(i).every(Boolean) && R.slice(0, i).every((r, k) => !k || R[k - 1].m >= r.m - Math.max(1.5, 0.15 * R[k - 1].m)), R.map(r => [r.nm, r.V.length, r.m && Math.round(r.m)])]; });
    await T('4 a row that leans under opens a page set to under, one that leans over or neither way to over', () => { const seen = { u: [], o: [] }; for (const g of N.up) for (const r of S.hmBoard(g).rows) { if (r.long) continue; const P = S.hmPj(r, g); if (!P || P.yn) continue; S.hmRowGo(r); seen[P.lean === 'u' ? 'u' : 'o'].push(S.view.sx.side); } return [seen.u.length > 2 && seen.o.length > 2 && seen.u.every(x => x === 'u') && seen.o.every(x => x === 'o'), seen]; });
  }

  done();
})();
