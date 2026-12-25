// breaks.js — the script asked at the tip and at every break of finished college games (public period scores; no feed, no box): the pre-game margin from each side's own as-of list, the tracker's margin,
// total and winner's chance, the scoring model's figure, the one-sided-game chance. One arm a run (--file), constants beside the margin tried in place (--gt= m, --gtt= t, --ks= the split's learning).
//   node breaks.js <ncaam|ncaaw> <2026|2027> <out.json> --file=… [--gt=…] [--gtt=…] [--ks=…]
// Never a men's game of 2026-01-01 … 2026-04-12 (shut): men's 2025-26 is refused. Never a game from 2026-12-24.
'use strict';
const fs = require('fs'), T0 = Date.now(), S0 = '/tmp/claude-0/s/146292039528/scratchpad', TREE = S0 + '/r5/wt32-tier', W = S0 + '/r6/pair/work';
const [sp, season, outF] = process.argv.slice(2).filter(a => !a.startsWith('--')), A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; }));
if (sp === 'ncaam' && season !== '2027') throw new Error('shut');
const lg = sp === 'ncaam' ? 'm' : 'w', { load } = require(TREE + '/tests/_script.js'), src = fs.readFileSync(A.file, 'utf8'), VER = /@version\s+(\S+)/.exec(src)[1];
const S = load(['cur', 'trackPick', 'flSlim', 'flModel', 'mdlKeep', 'mdlNow', 'saMem', 'blowChance', 'GT_HOOPS', 'ANCH'], { settings: { minConf: 60, learn: true, totalsHigh: true, saver: true } }, { src, saver: true });
if (A.gt != null) S.GT_HOOPS[sp].m = +A.gt; if (A.gtt != null) S.GT_HOOPS[sp].t = +A.gtt; if (A.ks != null) S.ANCH.tot[sp].rest.s = +A.ks || Infinity;
const COV = new Set(['SEC', 'ACC', 'Big 12', 'Big 10', 'Big East', 'Pac-12']), NP = lg === 'm' ? 2 : 4, MIN = lg === 'm' ? 20 : 10;
const rows = JSON.parse(fs.readFileSync(`${W}/f2_${lg}${season}.json`, 'utf8')).filter(r => r.d1 && r.real && r.day < '2026-12-24' && (lg === 'w' || r.day < '2026-01-01' || r.day > '2026-10-01'));
const days = new Map(), ls = r => { const near = [r.day]; const t = Date.parse(r.day + 'T12:00:00Z'); for (const o of [-1, 1]) near.push(new Date(t + o * 864e5).toISOString().slice(0, 10)); for (const d of near) { if (lg === 'm' && d >= '2026-01-01' && d < '2026-10-01') continue; if (d >= '2026-12-24') continue; if (!days.has(d)) { let j = []; try { j = JSON.parse(fs.readFileSync(`${W}/espn/${lg}_ls/${d}.json`, 'utf8')); } catch { /* none */ } days.set(d, new Map(j.map(e => [String(e.id), e]))); } const e = days.get(d).get(String(r.id)); if (e) return e; } return null; };
const out = [], why = {}, inc = k => { why[k] = (why[k] || 0) + 1; }, f3 = v => (Number.isFinite(v) ? +v.toFixed(3) : null);
for (const r of rows) {
  const e = ls(r), hh = e && e.t.find(t => t.ha === 'home'), aa = e && e.t.find(t => t.ha === 'away'); if (!hh || !aa || !hh.ls || !aa.ls || hh.ls.length < NP || aa.ls.length !== hh.ls.length) { inc('no period scores'); continue; }
  const fh = hh.ls.reduce((a, b) => a + b, 0), fa = aa.ls.reduce((a, b) => a + b, 0); if (fh - fa !== r.y || fh + fa !== r.yt) { inc('period scores do not add up'); continue; }
  const at = Date.parse(r.day + 'T23:59:00Z') + 5 * 36e5 - 6 * 36e5, sea = +season, A1 = +r.A, H1 = +r.H; // (the evening of its own Eastern day)
  const st = { id: +r.id, sport: sp, season: sea, dateTime: new Date(at).toISOString(), awayTeamId: A1, homeTeamId: H1, awayTeam: { id: A1, key: 'AWY', ...(r.a.own ? { conference: r.a.own } : {}) }, homeTeam: { id: H1, key: 'HOM', ...(r.h.own ? { conference: r.h.own } : {}) }, seasonType: 'regularseason' };
  const mk = (s, i) => (lg === 'm' || s.cov ? s.l : s.l.filter(x => COV.has(x[1]))).map(([m, oc, home, , tot], k) => { const u = (tot + m) / 2, t = (tot - m) / 2; return { g: i * 1000 + k + 1, s: sea, sc: `${Math.max(u, t)}-${Math.min(u, t)}`, o: m > 0 ? 'W' : 'L', opp: i * 1000 + k + 1, v: home ? 'vs' : '@', d: '', oc: oc || null }; }).reverse();
  const G0 = { ...st, status: 'scheduled', awayTeamScore: 0, homeTeamScore: 0, period: 1 }, fd = s => ({ statsInfo: { games: s.n, season: sea, stats: [{ label: 'ppg', value: s.f }, { label: 'oppg', value: s.ag }] } });
  const d = { game: G0, teamIds: [A1, H1], flow: { sched: { [A1]: mk(r.a, 1), [H1]: mk(r.h, 2) } }, teamFeeds: [fd(r.a), fd(r.h)], extra: {} };
  let m = null; try { const x = S.flSlim(d, sp); m = x ? S.flModel(sp, { x, ok: 1 }, G0) : null; } catch (er) { inc('throws ' + String(er.message).slice(0, 60)); }
  if (!m || !m.pre || !Number.isFinite(m.pre.final)) { inc('no model'); continue; }
  const P = m.pre, ot = P.final - (P.a + P.h), prior = { a: P.a + ot / 2, h: P.h + ot / 2 }, names = { a: ['AWY', 'Away'], h: ['HOM', 'Home'] };
  const rec = { sport: sp, label: 'AWY @ HOM', kind: 'pre', at: at - 36e5, ver: VER, om: { v: 1 }, names, tb: 85, frac: 1, fracRaw: 1, pred: { projected_points: { away: +prior.a.toFixed(2), home: +prior.h.toFixed(2) }, winner: { team: prior.h >= prior.a ? 'HOM' : 'AWY', win_probability: 60 }, team_picks: [], player_props: [] } };
  const kp = S.mdlKeep(m, sp); if (kp) rec.mk = kp;
  const real = Date.now, g = { id: r.id, day: r.day, neu: r.neu, y: r.y, yt: r.yt, ls: [aa.ls, hh.ls], pre: { M: f3(P.h - P.a), Mm: f3(P.margin), T: f3(P.final), Tr: f3(P.a + P.h) }, st: [] };
  try { const b = S.blowChance({ ...d, flow: { ...d.flow, sums: {} } }, sp, m); if (b) g.blow = f3(b.blow.model); } catch (er) { inc('blow ' + String(er.message).slice(0, 50)); }
  for (let b = 0; b < NP; b++) {
    const sa = aa.ls.slice(0, b).reduce((x, y) => x + y, 0), sh = hh.ls.slice(0, b).reduce((x, y) => x + y, 0), when = at + b * (lg === 'm' ? 55 : 28) * 6e4;
    const G = { ...st, status: 'inprogress', isClosed: false, period: b + 1, awayTeamScore: sa, homeTeamScore: sh, timeRemainingMinutes: MIN, timeRemainingSeconds: 0, fracKnown: 1, ...(b ? {} : { kickoff: true }) }, per = aa.ls.slice(0, b).map((v, i) => ({ label: `${i + 1}`, sequence: i + 1, awayTeamScore: v, homeTeamScore: hh.ls[i] }));
    Object.assign(S.cur, { sport: sp, key: `${sp}:${r.id}`, gameId: +r.id, game: G, gameAt: when, watch: { id: +r.id, sport: sp }, preds: { pre: rec }, data: rec, phase: 'done', liveBox: [], liveTeamBox: [], liveInjuries: [], livePeriods: per, boxAt: when, boxMom: { at: when, key: `${sp}:${r.id}`, where: null, rows: { per, where: null } } }); if (S.saMem) S.saMem.clear();
    Date.now = () => when; try {
      const q = (market, pick, team) => S.trackPick({ market, pick, team, counts: 'score', confidence: 50, reason: '' }, false, rec, G, [], {}), n = x => (x && x.nums && Number.isFinite(+x.nums.have + +x.nums.more) ? +x.nums.have + +x.nums.more : null);
      const s = q('Spread', 'HOM -0.5', 'HOM'), t = q('Total Points', 'Over 140.5', 'game'), w = q('Moneyline', 'HOM', 'HOM'), mn = S.mdlNow(rec); g.st.push({ b, sc: [sa, sh], M: f3(n(s)), T: f3(n(t)), pH: w && Number.isFinite(w.p) ? +w.p.toFixed(4) : null, mM: mn ? f3(mn.h - mn.a) : null, mT: mn ? f3(mn.h + mn.a) : null });
    } catch (er) { inc('state ' + String(er.message).slice(0, 60)); } finally { Date.now = real; }
  }
  out.push(g);
}
fs.writeFileSync(outF, JSON.stringify({ sp, season, file: A.file, ver: VER, args: A, games: out })); console.log(sp, season, VER, JSON.stringify(A).slice(0, 160), out.length, 'games', JSON.stringify(why), ((Date.now() - T0) / 1000).toFixed(1), 's');
