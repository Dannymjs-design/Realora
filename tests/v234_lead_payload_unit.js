// The NBA's lead that gives some of itself back, and its 4th quarter under a flat one: what of it reaches Claude. The owner said yes, Dec 25 2026, to the
// better live numbers going to Claude in play. So: every request a stand-in Claude is sent for a reading made BEFORE a game, and for any other league, is
// the old one's byte for byte; in an NBA game in play only numbers move, and only these: where SCORING MODEL has the two sides end (never the
// total beside them, nor the one-sided game's chance), what is blended from it, and the held lines' chances. Never a word, never another line.
// (The games and the harness are tests/v1790_payload_unit.js's, read as written up to its own comparison; the older numbers: tests/_lead.js.)
//   node tests/v234_lead_payload_unit.js      RP_FILE=<an older copy>: nothing moves there, so the first checks fail.
'use strict';
const fs = require('fs'), path = require('path'), Module = require('module');
const { MASK, sameText } = require('./_v1790'), { noLead, backLead } = require('./_lead');
const file = path.join(__dirname, 'v1790_payload_unit.js'), full = fs.readFileSync(file, 'utf8'), end = full.indexOf("// ---------- one request against 1.70.12's");
const m = new Module(file, module); m.filename = file; m.paths = module.paths;
m._compile(full.slice(0, end).replace('body: M56(body)', 'body: body') + '\nmodule.exports = { requests, stepsRun, heldOf, HELD, SRC, check, done, T };', file); // (the bodies as sent)
const { requests, stepsRun, heldOf, SRC: SRC0, check, done, T } = m.exports, SRC = backLead(SRC0), OLD = noLead(SRC0);
const userOf = b => { const c = b.messages && b.messages[0] && b.messages[0].content; return typeof c === 'string' ? c : JSON.stringify(b.messages); }, restOf = b => JSON.stringify({ ...b, messages: (b.messages || []).map((x, i) => (i ? x : { ...x, content: '' })) });
const MAY = new Set(['SCORING MODEL now (basketball)', "picks: the blend sentence's model", "the reading's JSON: projected_points", "the reading's JSON: projected_score", "the reading's JSON: the parts to come", "the review's JSON: model_points", "the review's JSON: a pick's confidence", 'held: the chance now', 'held: the rest expected', 'check: the score as fixed', 'check: the parts against the score']);
const SM = /^Right now \([^)]*\): projected final [^ ]+ ([\d.]+) – [^ ]+ ([\d.]+), (total [\d.]+.*)$/m, BLOW = /^ {2}from here: .*$/m, moved = {}, nums = [];
const pair = async (sp, nm, mk, live) => {
  let X, Y; try { X = await mk(SRC); Y = await mk(OLD); } catch (e) { check(`${nm}: the requests could be made`, false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); return; }
  T(`${nm}: ${X.sink.map(x => x.k).join(', ')} — ${live ? 'the same words, and only the numbers named above' : 'the old ones byte for byte'}`, () => {
    if (!X.sink.length || X.sink.map(x => x.k).join() !== Y.sink.map(x => x.k).join()) return [false, [X.sink.map(x => x.k), Y.sink.map(x => x.k)]];
    for (let i = 0; i < X.sink.length; i++) { const x = X.sink[i].body, y = Y.sink[i].body; if (JSON.stringify(x) === JSON.stringify(y)) continue; if (!live) return [false, { kind: X.sink[i].k, why: 'it moved' }]; if (restOf(x) !== restOf(y)) return [false, { kind: X.sink[i].k, why: 'model, room, schema, system prompt or settings' }];
      const u = userOf(x), v = userOf(y), r = sameText(u, v, MASK); if (!r.ok) return [false, { kind: X.sink[i].k, ...r }];
      for (const k of Object.keys(r.differed)) { moved[k] = (moved[k] || 0) + r.differed[k]; if (!MAY.has(k)) return [false, { kind: X.sink[i].k, why: 'a number that is not named', k }]; }
      const a = SM.exec(u), b = SM.exec(v); if (a && b) { nums.push([a[1], a[2], b[1], b[2]].map(Number)); if (a[3] !== b[3]) return [false, { why: 'the total, its overtime or its spread', here: a[3], there: b[3] }]; if ((BLOW.exec(u) || [])[0] !== (BLOW.exec(v) || [])[0]) return [false, { why: 'the one-sided game', here: BLOW.exec(u), there: BLOW.exec(v) }]; } }
    return [true, ''];
  });
};
(async () => {
  for (const deep of [false, true]) await pair('nba', `nba in play ${deep ? 'deep' : 'standard'}`, src => requests(src, 'nba', { live: true, deep, review: !deep }), true);
  await pair('nba', 'an nba in-game update with a total and a player\'s line held, and its review', src => stepsRun(src, 'nba', { ...heldOf('nba'), review: true }), true);
  T('SCORING MODEL\'s two sides did move in play, by the same points one up and one down', () => [nums.some(([a, h, x, y]) => Math.abs(a - x) >= 0.1 && Math.abs(a - x + h - y) < 0.11), nums]);
  T('…and it reached the numbers blended from it', () => [!!moved['SCORING MODEL now (basketball)'] && Object.keys(moved).length >= 2, moved]);
  await pair('nba', 'nba pre-game standard, with its review', src => requests(src, 'nba', { live: false, deep: false, review: true }), false);
  for (const sp of ['wnba', 'ncaam', 'ncaaw']) await pair(sp, `${sp} in play`, src => requests(src, sp, { live: true, deep: false }), false);
  done();
})();
