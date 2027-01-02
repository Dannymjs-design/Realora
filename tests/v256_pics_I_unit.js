// 1.86.1 — the main screen's lines as testers saw them in pictures (part I): one count, whole words, margins in words, saved lines on their own day, the table's tags.
// Made-up nights in Real's shapes (tests/_hm_world.js). Every check but (guard) is wrong on 1.85.0: RP_FILE=<that script> node tests/v256_pics_I_unit.js
'use strict'; process.env.TZ = 'America/New_York';
const { check, done } = require('./_script'), { World, run, clock } = require('./_hm_world'), fs = require('fs'), path = require('path');
const J = JSON.stringify, T0 = Date.parse('2026-12-23T21:00:00Z'), C = clock(T0), SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const T = async (name, f) => { let ok = false, d; try { [ok, d] = await f(); } catch (e) { d = String((e && e.stack) || e).slice(0, 500); } check(name, !!ok, d); };
const txt = h => String(h || '').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<i class="sxav[\s\S]*?<\/i>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/[\s\u00a0]+/g, ' ').trim();
const NM = ['hmRegions', 'hmV', 'hmAct', 'hmBoard', 'hmGames', 'hmReset', 'hmOpen', 'hmPump', 'hmNight', 'hmRowM', 'hmPj', 'hmPjHtml', 'hmHtml', 'hmPickRows', 'hmFOn', 'hmOptSet', 'hmDayGo', 'hmStat', 'hmMdl', 'sxBlank', 'sxSvPut', 'CSS', 'setPhone(v, w) { phoneIs = v; window.innerWidth = w; }', 'setBoard(f) { hmBoard = f; }', '~hmCntOf', '~hmMw'];
const rowsOf = h => [...String(h || '').matchAll(/<button class="hmr[^"]*"[\s\S]*?<\/button>/g)].map(m => m[0]), G0 = (S, sp, o = 0) => S.hmGames(sp, o);
const NIGHT = (o = {}, x = {}) => World({ sports: { nba: { games: 4, sides: 16, per: 6, days: 40, lined: 6, ...o }, nhl: { games: 3, sides: 12, per: 4, days: 36, start: 1 }, ...x } });
async function tab(W, o = {}) { const S = await run(W, NM, { clock: C, ...o }); S.W = W; S.show(); S.view.sx = { ...S.sxBlank(), back: { tab: 'team' } }; S.hmReset(S.view.sx.back); S.hmOpen(); S.hmPump(); await S.rest(30000); S.hmNight(Date.now(), true); return S; }

(async () => {
  const W = NIGHT(), store = {}, S = await tab(W, { store }), tap = (a, v) => S.hmAct(a, { dataset: { v } });
  /* ---- 1. one count */
  const head = () => txt((/<div class="hmh[^"]*">[\s\S]*?<\/h3>([\s\S]*?)<\/div>/.exec(S.hmRegions().ln) || [])[1]), mine = () => S.hmGames('nba').concat(S.hmGames('nhl')).reduce((n, g) => { const P = S.hmPickRows(g, S.hmBoard(g)); return n + P.rows.length + P.long.length + P.T.length + P.TL.length; }, 0), num = t => +(/(\d+) (?:line|player)/.exec(t) || [])[1];
  await T('1a the heading says the number of lines there are, whatever is shown', () => { const out = []; for (const show of ['both', 'p', 't']) { S.hmV.f.show = show; out.push([show, num(head()), mine()]); } S.hmV.f.show = 'both'; return [out.every(x => x[2] > 0 && x[1] === x[2]), out]; }); // (1.93.0, the owner, Dec 30 2026: "Remove the table visual and the long runs filter": the table's heading and the filter's button said it too)
  await T('1b Teams alone never says players', () => { S.hmV.f.show = 't'; const t = head(); S.hmV.f.show = 'both'; return [/^\d+ lines/.test(t) && !/player/.test(t), t]; });
  await T('1c "By game" is an order, not a filter counted on the button', () => [/hmFOn\(\)\.filter\(x => x\[0\] !== 'ord'\)\.length/.test(SRC), '']);
  /* ---- 2. margins in words, on the line */
  await T('2a both sides of one game have the same margin in words, one wins it and one loses it', () => { const out = []; for (const sp of ['nba', 'nhl']) for (const g of G0(S, sp)) { const v = [g.a, g.h].map(s => { const r = { k: 't', key: 'mar', sp, pid: s.id, tid: s.id, gid: g.id, lv: 1.5, line: -1.5, S: { kind: 'n' }, V: [] }; return txt(S.hmPjHtml(r, g, null, '', {})); }); out.push(v); } const w = v => /(win by|lose by) ([\d.]+)|(level)/.exec(v) || []; return [out.length > 3 && out.every(([a, h]) => (w(a)[3] && w(h)[3]) || (w(a)[2] && w(a)[2] === w(h)[2] && w(a)[1] !== w(h)[1])), out.slice(0, 4)]; });
  await T('2b a margin of 8.75 is the same tenth from either side', () => { const g = G0(S, 'nba')[0], M = S.hmMdl(g), was = M.mar; M.mar = 8.75; const p = [g.a, g.h].map(s => S.hmPj({ k: 't', key: 'mar', sp: 'nba', pid: s.id, lv: null, S: { kind: 'n' } }, g).v); M.mar = was; return [p[0] === -p[1], p]; });
  await T('2c a final margin: "won by 9", "lost by 9", never a sign', () => { const g = { ...G0(S, 'nba')[0], st: 2, a: { ...G0(S, 'nba')[0].a, sc: 100 }, h: { ...G0(S, 'nba')[0].h, sc: 109 } }, t = [[g.h, 9], [g.a, -9]].map(([s, v]) => txt(S.hmPjHtml({ k: 't', key: 'mar', sp: 'nba', pid: s.id, tid: s.id, gid: g.id, lv: 2.5, rl: 2.5, line: -2.5, S: { kind: 'n' }, V: [] }, g, { v }, '', {}))); return [/won by 9/.test(t[0]) && /lost by 9/.test(t[1]), t]; });
  await T('2d no arrow where the number shown is the line, and never "about even" (1.111.0: where most such nights end; "mostly" where it leans to neither side)', () => { const L = rowsOf(S.hmRegions().ln), j = L.map(x => txt((/<span class="j[\s\S]*$/.exec(x) || [])[0])), t = txt(Object.values(S.hmRegions()).join(' ')); return [j.length > 5 && j.every(x => /^◇ |\d–\d|\d\+: |line to come/.test(x)) && !/about even/.test(t) && /, n = mar \? hmMw/.test(SRC) && /eq \? '' : P\.lean === 'o'/.test(SRC), j.slice(0, 5)]; });
  /* ---- 3. saved lines */
  const g0 = G0(S, 'nba')[0], r0 = S.hmBoard(g0).rows.find(r => r.line != null), next = [1, 2].map(o => [o, G0(S, 'nba', o).find(g => [g.a.id, g.h.id].includes(r0.tid))]).find(x => x[1]);
  S.sxSvPut({ k: 'p', sp: 'nba', id: r0.pid, n: r0.nm, key: r0.tk, tid: r0.tid, w: '', at: Date.now(), sd: 'o', ln: r0.line + 3, gm: { id: g0.id, t: g0.t }, q: { stat: r0.key, line: r0.line + 3, side: 'o', part: 'full' } });
  await T('3a his number is another than Real\'s now: marked "yours", with the line now', () => { const t = txt(S.hmRegions().sv); return [t.includes('yours') && t.includes(`line now ${r0.line}`), t.slice(0, 260)]; });
  await T('3b with a sport picked that he saved nothing of, no Saved part', () => { tap('hmSp', 'nhl'); const a = S.hmRegions().sv; tap('hmSp', 'nba'); const b = S.hmRegions().sv; tap('hmSp', ''); return [!a && !!b, [txt(a).slice(0, 80), txt(b).slice(0, 80)]]; });
  await T('3c a line kept for tonight\'s game is not on the page of his side\'s next one', async () => { if (!next) return [false, 'no next game']; S.hmDayGo(next[0]); S.hmPump(); await S.rest(30000); S.hmNight(Date.now(), true); const h = S.hmRegions().sv; S.hmDayGo(0); return [!h, txt(h).slice(0, 200)]; });
  /* ---- 4. the table */
  S.hmOptSet({ wide: false });
  /* ---- 5. narrow phones */
  await T('5a at 320: the count in short form beside its bars, a class of its own, and names and small lines may go on in a second line', () => { S.setPhone(true, 320); const R = S.hmRegions(), h = S.hmHtml(R), t = rowsOf(R.ln).map(txt); S.setPhone(false, 1400); return [/class="hm nr xn"/.test(h) && t.some(x => /\d\/10 over/.test(x)) && !t.some(x => /\d of 10 over/.test(x)) && /\.hmr \.w>b,(?:\.xn )?\.hmr \.w>small\{white-space:normal/.test(S.CSS), t.slice(0, 3)]; });
  /* ---- 6. words */
  await T('6b before a game no note about a blue bar; in play one only where a bar is drawn', () => { const a = txt(S.hmRegions().ln); return [!/blue/.test(a) && /<rect class="tn"\/\.test\(body\)/.test(SRC) && !/The blue outline is/.test(SRC), '']; });
  /* ---- 7. nobody to show */
  await T('7a game heads with nobody under them say so', () => { const was = S.hmBoard; S.setBoard(() => ({ rows: [], more: new Map(), long: [], teams: [], tlong: 0, lined: false, tot: null, spr: null, outs: [] })); const t = txt(S.hmRegions().ln); S.hmV.f.show = 'p'; const t2 = txt(S.hmRegions().ln); S.hmV.f.show = 'both'; S.setBoard(was); return [[t, t2].every(x => /No players to show for these games yet\./.test(x)), [t.slice(0, 200), t2.slice(0, 200)]]; });
  done();
})();
