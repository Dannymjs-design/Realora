// 1.98.0 — Claude's reading of a saved tennis line, where a number has its own making (no clock to share out): it moves the number and his chance by the same step (svrSolo), on tools/preview/solo.js's made-up matches. Run: node tests/v311_solo_read_unit.js
'use strict'; process.env.RP_STATS = '1';
const X = require('./_sx179.js'), { T, world, done, wait, solo } = X, SO = require('../tools/preview/solo.js'), T0 = Date.now() - 5 * 864e5, TEN = solo('tennis');
(async () => {
  const W = SO.world(T0, {}), gid = '990001', now = Date.now(), e = { k: 'p', sp: 'tennis', id: String(TEN.id), n: TEN.n, key: '', at: now - 9e5, fs: now - 9e5, sd: 'o', ln: 4.5, kd: 'n', sw: 'Over 4.5', w: 'Over 4.5', gm: { id: gid, t: now - 6e5, me: 0, K: ['A', 'B'], N: ['A', 'B'], I: ['1', '2'] }, q: { stat: 'ace', line: 4.5, part: 'full', side: 'o', win: 'l10' } };
  const w = await world({ names: ['sxEst', 'sxBlank', 'svrNo', 'svrSolo', 'svRows', 'sxSaved', 'svrGet', 'svrM', 'sxFly', 'hmG'], store: { sxSaved: [e] }, gm: q => { setTimeout(() => q.onerror({}), 1); return { abort() {} }; }, f: (p, ask) => W.answer(p) || ask() }), S = w.S;
  await w.open(TEN, { stat: 'ace', part: 'full', win: 'szn' }); for (let i = 0; i < 400 && S.sxFly.size; i++) await wait(5); const q = L => ({ ...S.sxBlank(), stat: 'ace', line: L }), own = S.sxEst(TEN, q(4.5));
  await T('1a with no reading the number is ours', () => [own && own.by === 'est' && own.v > 0, own && [own.v, own.by, own.p]]);
  const put = (r, o) => { w.S.store ? 0 : 0; const R = { v: 1, t: e.gm.t, at: now + Math.random(), lv: '', L: [], p: { [`p:${TEN.id}`]: { n: TEN.n, k: 'p', tid: '', s: { ace: { m: r, r, o } }, q: {}, why: '', risk: '' } } }; S.svrM.set(`tennis:${gid}`, { at: Date.now(), v: R }); };
  await T('1b the line is known and its match counts as begun', () => { const L = S.svRows(); return [L.length === 1 && L[0].g.st === 3, L.map(x => x.g)]; });
  put(own.v * 1.5, own.v); const up = S.sxEst(TEN, q(4.5)), at = S.svrNo(() => S.sxEst(TEN, q(4.5 / 1.5)));
  await T('2a Claude says half as many again: the number is that, and says whose it is', () => [up && up.by === 'reading' && Math.abs(up.v - own.v * 1.5) < 0.01, up && [up.v, up.by]]);
  await T('2b …his chance over 4.5 is ours over 3', () => [up.p === at.p && up.lean === at.lean, [up.p, at.p, own.p]]);
  put(own.v * 9, own.v); await T('2c an answer far off is held to two and a half times', () => { const z = S.sxEst(TEN, q(null)); return [Math.abs(z.v - own.v * 2.5) < 0.01, z.v]; });
  await T('2d another number of theirs stays ours', () => { const z = S.sxEst(TEN, { ...S.sxBlank(), stat: 'df', line: null }); return [!z || z.by !== 'reading', z && [z.v, z.by]]; });
  done();
})();
