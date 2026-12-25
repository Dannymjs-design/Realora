// 1.84.0, part 1 — what Claude is told of football's counts: a made-up NFL and a college game in Real's shapes, each side's last three games read in
// full — whole boxes: every column Real's team row has, passer, runner, receivers, kicker, defenders —, tonight's box in play and the final's. Every
// request a stand-in Claude is sent (the reading, the picks, the review; before the start, in play, run()'s in-game path with a held
// "Total Yards" and a held "Touchdowns" line) by this build and by 1.81.0 on main (881a065): the same request, line for line, but that DIGITS move — and
// only in the lines that say a side's total yards (the NFL's: net of the sacks) or its touchdowns (a kick run back among them). Never a word, never
// another line; the 13 sentences of parts 2–3 are put back first (tests/_v1840.js), as tests/v1840b_payload_unit.js does.
// The harness is tests/v1790_payload_unit.js's, read as written up to its own comparison (its games have empty team boxes, so none of this shows there).
//   node tests/v1840a_payload_unit.js   (RP_FILE=<another copy> compares that copy with 1.81.0)
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const { gitShow, noHistory } = require('./_git'), { FROM1840 } = require('./_v1840');
const A = 11, H = 22, J = JSON.stringify, cp = x => JSON.parse(J(x));
// ---------- a box in Real's shape
const num = v => (typeof v === 'number' ? { value: v, displayValue: v, secondaryValue: null, headToHeadValue: v } : { value: v });
const sv = o => Object.entries(o).map(([label, v]) => ({ label, ...num(v) }));
/** A side's row: `yds` as Real sends it (the NFL's before the sacks' yards, college's net), rushing and passing yards. */
const team = (id, sp, o) => ({ id: id * 100, teamId: id, sport: sp, statValues: sv({ yds: o.ru + o.py + (sp === 'nfl' ? o.sk : 0), fd: 21, '3d%': '6/14', 'rz%': '3/4', ruyds: o.ru, ypc: 4.6, pyds: o.py, ypa: 7.1, 'c/att': '21/33', to: 1, int: 0, sack: 3, tfl: 5, qbh: 6, pd: 4, ff: 1, fr: 1, td: 0, sfty: 0, pty: 6, ptyyds: 45, top: '31:20' }) });
const pl = (id, t, pos, first, last, o) => ({ id, playerId: id, teamId: t, position: pos, didNotPlay: false, player: { id, firstName: first, lastName: last, position: pos }, statValues: sv(o) });
const men = (t, o) => [pl(t * 100 + 1, t, 'QB', 'Pat', `Passer${t}`, { 'c/att': '21/33', pyds: o.py + o.sk, ptd: 1, int: 0, sack: 3, car: 3, ruyds: 12, rutd: 0 }), pl(t * 100 + 2, t, 'RB', 'Ron', `Runner${t}`, { car: 19, ruyds: o.ru - 12, rutd: o.td - 1, lng: 22, rec: 3, reyds: 20, retd: 0, tgt: 4 }),
  pl(t * 100 + 3, t, 'WR', 'Wes', `Wide${t}`, { rec: 7, reyds: 98, retd: 1, lng: 34, tgt: 10 }), pl(t * 100 + 4, t, 'WR', 'Will', `Wing${t}`, { rec: 6, reyds: 71, retd: 0, lng: 19, tgt: 8 }), pl(t * 100 + 5, t, 'TE', 'Ted', `Tight${t}`, { rec: 5, reyds: 50, retd: 0, lng: 17, tgt: 6 }),
  pl(t * 100 + 6, t, 'K', 'Kit', `Kicker${t}`, { 'fg%': o.fg, 'xp%': o.xp, lng: 44, fgyds: 44 }), pl(t * 100 + 7, t, 'LB', 'Lee', `Backer${t}`, { solo: 6, ast: 3, tfl: 1, sack: 1.5, qbh: 2, pd: 0, int: 0, ff: 1 }), pl(t * 100 + 8, t, 'CB', 'Cal', `Corner${t}`, { solo: 4, ast: 1, tfl: 0, sack: 0, qbh: 0, pd: 2, int: 0, ff: 0 })];
const Q = ['1st', '2nd', '3rd', '4th'], pers = r => r.map((x, i) => ({ sequence: i + 1, label: Q[i], awayTeamScore: x[0], homeTeamScore: x[1] }));
// 24 points: a pass, a run and a kick run back (in nobody's line), three kicks after and a field goal; the other side's 10 come out of its lines
const BIG = { ru: 118, py: 251, sk: 19, td: 2, fg: '1/1', xp: '3/3' }, SMALL = { ru: 90, py: 180, sk: 14, td: 1, fg: '1/2', xp: '1/1' }, ROWS = [[7, 3], [10, 0], [0, 7], [7, 0]];
const box = (sp, a, h, rows) => ({ playerBoxScores: [...men(a, BIG), ...men(h, SMALL)], gameBoxScore: { periods: pers(rows), teamBoxScores: [team(h, sp, SMALL), team(a, sp, BIG)] }, stats: { runs: [], injuries: [] } });
const pastOf = sp => Object.fromEntries([A, H].flatMap(t => [0, 1, 2].map(i => [60000 + t * 100 + 2 * i + 1, box(sp, t, 700 + t * 20 + 2 * i + 1, ROWS)]))); // (the harness's games of a side played away: finalsOf)
/** …and a season's split of its (/teamstretch/{id}/stats): seven games of 118 rushing and 251 passing yards. */
const splitOf = sp => { const y = 7 * (369 + (sp === 'nfl' ? 19 : 0)), q = (type, label, value) => ({ type: String(type), label, size: 'lg', isPercentage: false, value }); return { totalStats: [q(1, 'yds', y), q(3, 'td', 15), q(60, 'ruyds', 826), q(31, 'pyds', 1757), q(129, 'sack', 12)], averageStats: [q(1, 'yds', (y / 7).toFixed(1)), q(3, 'td', '2.1'), q(5, 'top', '29.4'), q(129, 'sack', '1.7')], firstSectionTitle: 'Averages · 7 games (4-3)', secondSectionTitle: 'Totals', disclaimer: null, statEducationText: '' }; };
const LIVE3 = { period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 24, homeTeamScore: 10 }, L3 = [[7, 3], [10, 0], [7, 7]];
// ---------- the harness, its boxes these: read of Real by each build's own reader, as a gathering reads them
const file = path.join(__dirname, 'v1790_payload_unit.js'), full = fs.readFileSync(file, 'utf8'), end = full.indexOf("// ---------- one request against 1.70.12's");
const put = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`the harness moved: ${a}`); return s.replace(a, () => b); };
let head = put(full.slice(0, end), 'body: M56(body)', 'body: body');
head = put(head, "/\\/stats$/.test(p) ? { playerBoxScores: [], gameBoxScore: { periods: FIN_ROWS(sport), teamBoxScores: [] } }", 'FB.of(sport, p) ? FB.of(sport, p)');
head = put(head, "const NAMES = ['askClaude',", "const NAMES = ['realGetRaw', 'askClaude',");
head = put(head, 'const FIN = sport => ({ id: 1,', 'const FIN = sport => ({ ...FIN0(sport), awayTeamScore: 24, homeTeamScore: 10 }), FIN0 = sport => ({ id: 1,');
head = head.split('br = S.brief(d);').join('br = S.brief(await FB.fill(S, sport, d));').split('S.askClaude(S.brief(d),').join('S.askClaude(S.brief(await FB.fill(S, sport, d)),').split("stats: o.stats });\n  if (o.stats)").join("stats: o.stats }); await FB.fill(S, sport, d);\n  if (o.stats)");
const m = new Module(file, module); m.filename = file; m.paths = module.paths;
const FB = global.FB1840A = {
  of: (sp, p) => { const x = /^\/games\/(\d+)\/sport\/\w+\/stats$/.exec(p); return /^\/teamstretch\/\d+\/stats$/.test(p) ? splitOf(sp) : !x ? null : +x[1] === 2 ? box(sp, A, H, L3) : pastOf(sp)[x[1]] || box(sp, A, H, ROWS); },
  fill: async (S, sp, d) => { const P = pastOf(sp); for (const x of d.teamData.flatMap(t => t.games || [])) if (P[x.id]) Object.assign(x, { awayTeamScore: 24, homeTeamScore: 10 }); for (const id of Object.keys(P)) d.deep[id] = await S.realGetRaw(`/games/${id}/sport/${sp}/stats`); const T = (id, w) => S.realGetRaw(`/teamstretch/${id}/stats?sport=${sp}&numGames=1000&location=${w}&season=2026`); d.teamSplits = { awayRoad: await T(A, 'away'), homeHome: await T(H, 'home') }; if (d.live) d.stats = await S.realGetRaw(`/games/2/sport/${sp}/stats`); return d; },
};
m._compile(`const FB = global.FB1840A;\n${head}\nmodule.exports = { requests, stepsRun, SRC, check, done, T, LIVE_G };`, file);
const { requests, stepsRun, SRC, check, done, T, LIVE_G } = m.exports; for (const sp of ['nfl', 'ncaaf']) LIVE_G[sp] = LIVE3;
const BASE = '881a065', OLD = gitShow(BASE);
const sysTxt = b => (Array.isArray(b.system) ? b.system.map(x => x.text).join('') : String(b.system || '')), userOf = b => { const c = b.messages && b.messages[0] && b.messages[0].content; return typeof c === 'string' ? c : J(b.messages); };
const restOf = b => J({ ...b, system: Array.isArray(b.system) ? b.system.map(x => ({ ...x, text: '' })) : '', messages: (b.messages || []).map((x, i) => (i ? x : { ...x, content: '' })) });
const dig = t => t.replace(/\d+(?:\.\d+)?/g, '#').replace(/([^\w])-#/g, '$1#'), moved = new Map(), kinds = {};
const secOf = (L, i) => { for (let k = i; k >= 0; k--) { const x = /^# ([^\n(]+)/.exec(L[k]); if (x) return x[1].trim(); } return ''; };
const one = (sp, X, Y) => {
  if (FROM1840(sysTxt(X.body)) !== sysTxt(Y.body) || restOf(X.body) !== restOf(Y.body)) return [false, { kind: X.k, why: 'the system prompt, the schema or a setting' }];
  const a = userOf(X.body).split('\n'), b = userOf(Y.body).split('\n'); if (a.length !== b.length) return [false, { kind: X.k, why: 'lines of the user text', n: [a.length, b.length] }]; kinds[X.k] = (kinds[X.k] || 0) + 1;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { if (dig(a[i]) !== dig(b[i])) return [false, { kind: X.k, why: 'a word', section: secOf(a, i), here: a[i].slice(0, 400), there: b[i].slice(0, 400) }]; const k = `${sp} ${X.k}: ${secOf(a, i) || 'the reading\'s JSON'}`; moved.set(k, [...(moved.get(k) || []), [a[i], b[i]]]); }
  return [true, X.k];
};
(async () => {
  if (!OLD) { noHistory(check, BASE, 'football\'s requests against 1.81.0'); done(); return; }
  const P = { reason: 'r', against: 'a', risk: 'x', risk_clear: 70, team: 'AWY' }, held = { picks: { team_picks: [{ ...P, market: 'AWY Total Yards', pick: 'Under 520.5', confidence: 84, counts: 'total yards' }, { ...P, market: 'AWY Total Touchdowns', pick: 'Under 7.5', confidence: 82, counts: 'touchdowns' }], player_props: [] } };
  for (const sp of ['nfl', 'ncaaf']) for (const [nm, mk] of [['before the start, and its review', s => requests(s, sp, { review: true })], ['before the start, deep', s => requests(s, sp, { deep: true })], ['in play', s => requests(s, sp, { live: true })], ['in play, deep', s => requests(s, sp, { live: true, deep: true })], ['an in-game update with its total yards and its touchdowns held, and its review', s => stepsRun(s, sp, { ...held, review: true })]]) {
    let X, Y; try { X = await mk(require('./_fbc').noFb(SRC)); /* (football's own clock aside: tests/v1790_payload_unit.js lists what it moves) */ Y = await mk(OLD); } catch (e) { check(`${sp} ${nm}: the requests could be made`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); continue; }
    T(`${sp} ${nm}: ${X.sink.length} requests (${X.sink.map(x => x.k).join(', ')}) — 1.81.0's line for line, digits alone apart`, () => { if (!X.sink.length || X.sink.map(x => x.k).join() !== Y.sink.map(x => x.k).join()) return [false, [X.sink.map(x => x.k), Y.sink.map(x => x.k)]]; for (let i = 0; i < X.sink.length; i++) { const r = one(sp, X.sink[i], Y.sink[i]); if (!r[0]) return r; } return [true, X.sink.length]; });
  }
  for (const [k, L] of moved) console.log(`  moved, ${k}: ${L.length} lines${process.env.SHOW ? `\n      ${L.slice(0, 3).map(x => x.map(y => y.slice(0, 700)).join('\n   was ')).join('\n      ')}` : ''}`);
  const all = [...moved.values()].flat();
  T('the lines that move are those that say a side\'s total yards or its touchdowns, and no other', () => { const bad = all.filter(([a]) => !/\byds\b|yards|touchdowns?|\bTDs?\b/i.test(a)); return [all.length > 0 && !bad.length, bad.slice(0, 3)]; });
  T('TEAM BOX AVERAGES: the NFL side\'s 388 yards a game are 369 (118 rushing, 251 passing), its touchdowns 2 a game are 3 — in college the yards, net already, stand', () => { const L = k => (moved.get(`${k} reading: TEAM BOX AVERAGES`) || []).find(([a]) => /^AWY — /.test(a)) || ['', ''], [n, n0] = L('nfl'), [c, c0] = L('ncaaf'); return [/yds 369\.0/.test(n) && /yds 388\.0/.test(n0) && /touchdowns 3\.0/.test(n) && /touchdowns 2\.0/.test(n0) && /yds 369\.0/.test(c) && /yds 369\.0/.test(c0) && /touchdowns 3\.0/.test(c) && /touchdowns 2\.0/.test(c0), [n, n0, c, c0].map(x => x.slice(0, 200))]; });
  T('TEAM SPLITS too: the NFL side\'s 388.0 yards a game on the road are 369.0; college\'s line doesn\'t move', () => { const n = moved.get('nfl reading: TEAM SPLITS') || [], a = n[0] || ['', '']; return [/yds 369\.0/.test(a[0]) && /yds 388\.0/.test(a[1]) && !moved.has('ncaaf reading: TEAM SPLITS'), [a, [...moved.keys()].filter(k => /SPLITS/.test(k))]]; });
  T('the review reads the same numbers off the final box', () => { const r = ['nfl', 'ncaaf'].map(sp => [...moved].filter(([k]) => k.startsWith(`${sp} review`)).flatMap(x => x[1])); return [r.every(L => L.some(([a, b]) => /Touchdowns scored/i.test(a) && a !== b)) && r[0].some(([a, b]) => /369/.test(a) && /388/.test(b)), r.map(L => L.slice(0, 2).map(x => x.map(y => y.slice(0, 260))))]; });
  T('all three kinds were compared (these readings have nothing for the check step to put right)', () => [['reading', 'picks', 'review'].every(k => kinds[k] >= 2), kinds]);
  done();
})();
