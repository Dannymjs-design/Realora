// 1.95.0: a moment Real's own plays of a man only bound ("by": a turnover, a foul) is said to the letter by the other play-by-play where its count of him comes to his box; and "When it came in" finds its games there
// at all (the chart's rows say the score as one word). Made-up games (tools/preview/espn.js).   node tests/v287_bounded_moments_unit.js   (RP_FILE: another copy of the script)
'use strict';
const X = require('./_sx179.js'), { FX, J, wait, world, done, SRC } = X, E = require('../tools/preview/espn.js');
const { load, check, hasName } = require('./_script');
const FILE = process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), has = hasName(require('fs').readFileSync(FILE, 'utf8'));
const S = load(['s3Meta', 'sxMem'].filter(has), { settings: { apiKey: 'x' } }, { file: FILE });
const T0 = Date.parse('2026-12-20T00:00:00Z');

(async () => {
  const sel = { sp: 'nba', k: 'p', id: '7', tid: '1' }, g = { gid: '9', tid: '1', oppTid: '2', own: 'AAA', opp: 'BBB', t: T0, home: false };
  { const m = S.s3Meta(sel, { ...g, sc: '104-99' }); check("a chart's row (the score as one word) is found in the other play-by-play", !!m && J(m.sc) === '[104,99]', m && m.sc); }
  { const m = S.s3Meta(sel, { ...g, us: 104, them: 99 }); check('a row with the two scores as before', !!m && J(m.sc) === '[104,99]', m && m.sc); }
  check('a game with no score is not looked for', !S.s3Meta(sel, { ...g, sc: '' }) && !S.s3Meta(sel, { ...g, sc: 'W' }));

  // the card: a player's turnovers, line 0.5, on the made-up NBA game
  const gm0 = FX.makeGame({ sport: 'nba', id: 880751, away: FX.TEAMS.nba[0], home: FX.TEAMS.nba[1], T0, deep: true, pieces: true }), L = FX.piecesAll([gm0]), W = E.world(L), G = new Map(L.map(x => [String(x.id), x]));
  const gm = q => { setTimeout(() => { const t = W.get(q.url); if (t == null) q.onerror({}); else q.onload({ status: 200, responseText: t, responseHeaders: '', finalUrl: q.url }); }, 1); return { abort() {} }; };
  const w = await world({ names: ['sxWhR', 'sxWhM', 'S3'].filter(X.has), gm, src: SRC.replace('SX_WH_MS = 1200', 'SX_WH_MS = 30'), f: (p, ask) => { const a = FX.answer([gm0], p, {}); return a && Object.keys(a).length ? a : ask(); } });
  let timedSum = 0, bySum = 0, rowsSum = 0, wrong = [];
  for (const i of [0, 1, 2, 3, 4]) {
    const p = gm0.players.filter(x => x.teamId === gm0.a.id)[i], me = { k: 'p', sp: 'nba', id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: gm0.a.key, tid: String(gm0.a.id), pos: p.position };
    await w.open(me, { stat: 'to', win: 'l10', line: 0.5 });
    let r = null; for (let k = 0; k < 120; k++) { await wait(25); r = await w.settle(); if (r.m.wha && !r.m.wha.wait && !r.m.wha.busy && /class="sxwg"/.test(r.h)) break; }
    const R = w.S.sxWhR(w.S.sxWhM(r.m)); if (!R) continue;
    for (const x of R.rows) {
      if (!x.hit || x.g.tn) continue; rowsSum++; if (x.by > 0 || x.no) { bySum++; continue; } timedSum++;
      const Z = G.get(String(x.g.gid)), k = Z && Z.G.men[me.id]; if (!k) continue;
      const per = Math.floor(x.c / 10000), first = (k.c.to || []).findIndex(v => v > 0) + 1; if (first !== per) wrong.push([x.g.gid, x.c, first]);
    }
  }
  check('most of the turnover moments are said to the letter', rowsSum > 15 && timedSum >= 0.7 * rowsSum, `${timedSum} of ${rowsSum}, ${bySum} "by"`);
  check('and each is in the period the first turnover was made in', timedSum > 0 && !wrong.length, wrong.slice(0, 4));
  done();
})();
