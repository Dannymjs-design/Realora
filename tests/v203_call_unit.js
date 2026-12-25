// 1.84.24 — the call: one line a question, named once, kept until it breaks, said in one place. The owner, Dec 25 2026, "Yes to all eight", to a
//   page that said "'Named at 7:10: Under 254.5, 93%. Now 88%.' Then one clear ending: 'Broken at 8:02: 48% after a 14–2 run. No new line until
//   the 4th.'", "Only the game changes a line", "The tile and the list name the same line". Before it the Total tile, the Live list and the strip
//   each named the first line at the bar at that second (157 renamings a recorded NBA game before any hold, 4 after 1.84.16), the list put a nearer
//   91% line in the place of one at 98% (13.6 times an NBA game), the Spread tile changed sides, and a reload named everything afresh.
//   §1 the rule (nlStep) · §2 its words · §3 a game walked in five sports: the tile's line is the list's, and changes only at an event ·
//   §4 kept by game in this browser · §5 the spread's side · §6 the reading's own line stands still · §7 the list's other questions · §8 a new reading.
//   Games made up in Real's shapes; nothing leaves the machine.
// Run: node tests/v203_call_unit.js   (RP_FILE=<another copy of the script>: on 1.84.11 and 1.84.16 the checks fail)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const has = n => (n === 'NL' ? /\n  const NL = \{\n/.test(SRC) : new RegExp(`(?:(?:async )?function\\*?\\s+${n}\\b|(?:const|let|var)\\s+${n}\\b|[,{]\\s*${n}\\s*=)`).test(SRC));
const load = (names, st = {}, o = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), st, { ...o, file: FILE });
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').replace(/ (?=[.,:](?:\s|$))/g, '').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e}`); } check(what, !!r[0], r[0] ? undefined : r[1]); };

// ── §1 the rule ──
{
  const S = load(['nlStep', 'nlOver', 'nlNextPer', 'NL', '~NL_BROKE', '~NL_IN', '~NL_WON']);
  const E = (now, pcs, first, more = {}) => ({ R: (S.NL || {}).T, B: 85, now: { x: 1000, p: 2, a: 40, h: 42, r: 7, ...now }, next: 1440, pc: C => pcs[C.k] ?? null, done: () => null, first: () => first, from: () => null, ...more });
  const c0 = () => S.nlStep(null, E({}, {}, { k: 232.5, c: 89 }));
  T('1a. the settings are one table: totals 3 past the bar, floor 50, as good as in at 97; spreads 5 past, floor 45, no ceiling; 5 minutes of play between; a new reading\'s line only for one 5 under the bar', () => [JSON.stringify(S.NL) === JSON.stringify({ T: { room: 3, floor: 50, top: 97 }, S: { room: 5, floor: 45, top: null }, pause: 300, give: 5 }), S.NL]);
  T('1b. named: the line, its chance, the game\'s second, period, score and the reading\'s time', () => { const C = c0(); return [C.k === 232.5 && C.c === 89 && C.x === 1000 && C.p === 2 && C.a === 40 && C.h === 42 && C.r === 7 && C.n === 1 && !C.e, C]; });
  T('1c. kept at 84, 70 and 50%, whatever nearer line is at the bar — the very same object, nothing to store', () => { const C = c0(); return [[84, 70, 50].every(p => S.nlStep(C, E({ x: 1100 }, { 232.5: p }, { k: 240.5, c: 88 })) === C), C]; });
  T('1d. at 49% it is broken — why, when and until when — and no line is named with it', () => { const D = S.nlStep(c0(), E({ x: 1100, a: 60, h: 44 }, { 232.5: 49 }, { k: 240.5, c: 88 })); return [D.k === 232.5 && D.e && D.e.w === S.NL_BROKE && D.e.c === 49 && D.e.x === 1100 && D.e.u === 1400, D]; });
  T('1e. …none for five minutes of play, then the next one', () => { let D = S.nlStep(c0(), E({ x: 1100 }, { 232.5: 49 }, { k: 240.5, c: 88 })); const mid = S.nlStep(D, E({ x: 1390 }, { 232.5: 30 }, { k: 240.5, c: 88 })), N = S.nlStep(D, E({ x: 1400 }, { 232.5: 30 }, { k: 240.5, c: 88 })); return [mid === D && N.k === 240.5 && N.n === 2 && !N.e, [mid, N]]; });
  T('1f. …or at the next period, whichever comes first', () => { const D = S.nlStep(c0(), E({ x: 1300 }, { 232.5: 49 }, null)); return [D.e.u === 1440, D]; });
  T('1g. at 97% a total is as good as in: closed, the next after the pause, the old one kept on it while it is open', () => { const D = S.nlStep(c0(), E({ x: 1100 }, { 232.5: 97 }, null)), N = S.nlStep(D, E({ x: 1440 }, { 232.5: 98 }, { k: 221.5, c: 89 })); return [D.e.w === S.NL_IN && N.k === 221.5 && N.i === 232.5, [D, N]]; });
  T('1h. …as good as in, and then it wasn\'t: under the floor it is broken after all', () => { const D = S.nlStep(c0(), E({ x: 1100 }, { 232.5: 97 }, null)), Z = S.nlStep(D, E({ x: 1200 }, { 232.5: 44 }, null)); return [Z.e.w === S.NL_BROKE && Z.e.x === 1200 && Z.e.u === 1440, Z]; });
  T('1h2. …and under the bar only, it is the line it was again — never a looser one named in its place', () => { const C = c0(), D = S.nlStep(C, E({ x: 1100 }, { 232.5: 97 }, null)), Z = S.nlStep(D, E({ x: 1200 }, { 232.5: 81 }, { k: 236.5, c: 88 })), Y = S.nlStep(D, E({ x: 1200 }, { 232.5: 90 }, { k: 226.5, c: 88 })); return [Z.k === 232.5 && !Z.e && Z.n === 1 && Z.x === C.x && Y === D, [Z, Y]]; });
  T('1i. a spread has no ceiling: 99% is still the line; it breaks under 45', () => { const o = { R: S.NL.S, B: 60 }, C = S.nlStep(null, E({}, {}, { k: 7.5, c: 66, d: 1 }, o)); return [S.nlStep(C, E({}, { 7.5: 99 }, null, o)) === C && S.nlStep(C, E({}, { 7.5: 45 }, null, o)) === C && S.nlStep(C, E({}, { 7.5: 44 }, null, o)).e.w === S.NL_BROKE && C.d === 1, C]; });
  T('1j. settled by the score: won, the next one later', () => { const D = S.nlStep(c0(), E({ x: 1100 }, {}, null, { done: () => 'won' })); return [D.e.w === S.NL_WON, D]; });
  T('1k. nothing to price it with for a moment: it stands', () => { const C = c0(); return [S.nlStep(C, E({}, {}, { k: 1.5, c: 90 })) === C, C]; });
  T('1l. his bar moved in ⚙: named afresh, nothing said', () => { const N = S.nlStep(c0(), E({}, { 232.5: 60 }, { k: 228.5, c: 74 }, { B: 70 })); return [N.k === 228.5 && N.B === 70 && N.n === 1 && !N.e, N]; });
  const RE = f => ({ re: (C, p) => (C.e || p < 85 ? f : null) });
  T('1l2. a new reading: a line at the bar stays whatever the reading names; under it the reading\'s own line takes its place at once, and says which it was', () => { const C = c0(), K = S.nlStep(C, E({ x: 1100, r: 9 }, { 232.5: 86 }, null, RE({ k: 240.5, c: 91 }))), Z = S.nlStep(C, E({ x: 1100, r: 9 }, { 232.5: 76 }, null, RE({ k: 240.5, c: 91 }))); return [K.k === 232.5 && !K.e && K.s === 9 && Z.k === 240.5 && !Z.e && Z.n === 2 && JSON.stringify(Z.w) === '[232.5,76]', [K, Z]]; });
  T('1l3. …met once: when the line falls under the bar later, it is still the line', () => { const C = S.nlStep(c0(), E({ x: 1100, r: 9 }, { 232.5: 86 }, null, RE({ k: 240.5, c: 91 }))); return [S.nlStep(C, E({ x: 1200, r: 9 }, { 232.5: 70 }, null, RE({ k: 240.5, c: 91 }))) === C, C]; });
  T('1l4. …and it ends the silence after a line that broke, where it names one itself', () => { const D = S.nlStep(c0(), E({ x: 1100 }, { 232.5: 40 }, null)), Z = S.nlStep(D, E({ x: 1130, r: 9 }, { 232.5: 40 }, { k: 1, c: 88 }, RE({ k: 244.5, c: 87 }))), Y = S.nlStep(D, E({ x: 1130, r: 9 }, { 232.5: 40 }, { k: 1, c: 88 }, RE(null))); return [Z.k === 244.5 && !Z.e && !Z.w && Y.k === 232.5 && !!Y.e, [Z, Y]]; });
  T('1m. baseball has no clock: the next inning ends the silence', () => { const D = S.nlStep(S.nlStep(null, E({ x: null, p: 4 }, {}, { k: 9.5, c: 88 })), E({ x: null, p: 4 }, { 9.5: 40 }, null)); return [D.e.u === null && !S.nlOver(D.e, { x: null, p: 4 }) && S.nlOver(D.e, { x: null, p: 5 }), D]; });
  T('1n. the next period\'s second: quarters, halves, overtime', () => { const f = (x, sp) => S.nlNextPer(x, sp, { sport: sp, period: 1 }); return [f(0, 'nba') === 720 && f(720, 'nba') === 1440 && f(2100, 'nba') === 2160 && f(2880, 'nba') === 3180 && f(100, 'ncaam') === 1200 && f(2000, 'soccer') === 2700, [f(0, 'nba'), f(720, 'nba'), f(2880, 'nba'), f(100, 'ncaam'), f(2000, 'soccer')]]; });
}

// ── §2 its words ──
{
  const S = load(['nlNamed', 'nlClosed', 'nlUntil', 'cur']), N = { x: 1010, p: 2, a: 60, h: 44, r: 7 }; if (S.cur) S.cur.sport = 'nba';
  T('2a. "Named at 7:10, 93%"; in another period its quarter; before the game "Named before the game, 88%"', () => { const r = [S.nlNamed({ x: 1010, p: 2, c: 93 }, { x: 1300, p: 2 }, 'nba'), S.nlNamed({ x: 1010, p: 2, c: 93 }, { x: 1500, p: 3 }, 'nba'), S.nlNamed({ x: -1, p: 1, c: 88 }, N, 'nba')]; return [r[0] === 'Named at 7:10, 93%' && r[1] === 'Named at Q2 7:10, 93%' && r[2] === 'Named before the game, 88%', r]; });
  const C = { k: 254.5, c: 93, x: 900, p: 3, a: 62, h: 62, r: 7, n: 1, B: 85, e: { w: 1, c: 48, x: 1678, p: 3, u: 1978, a: 76, h: 64, r: 7, f: [62, 62, 1500, 7] } };
  T('2a2. …one a new reading put in another\'s place: "Named at 0:00, 91% · was Under 3.5, 76% then"', () => { const r = S.nlNamed({ x: 1010, p: 2, c: 91, w: [3.5, 76] }, { x: 1010, p: 2 }, 'nba', w => `Under ${w[0]}`); return [r === 'Named at 7:10, 91% · was Under 3.5, 76% then', r]; });
  T('2b. "Under 254.5 broken at 8:02, no longer likely: 48% after a 14-2 run. No new line until 3:02."', () => { const r = txt(S.nlClosed(C, 'Under 254.5', { x: 1700, p: 3 }, 'nba', { over: false })); return [r === 'Under 254.5 broken at 8:02, no longer likely: 48% after a 14-2 run. No new line until 3:02.', r]; });
  T('2c. …"until the 4th", "until the half" where the period comes first', () => { const u = (u, x) => S.nlUntil({ e: { ...C.e, u } }, { x, p: 3 }, 'nba'); const r = [u(2160, 2000), u(1440, 1300)]; return [r[0] === 'No new line until the 4th.' && r[1] === 'No new line until the half.', r]; });
  T('2d. never "lost" for a line that broke, and nothing red', () => { const h = S.nlClosed(C, 'Under 254.5', { x: 1700, p: 3 }, 'nba', {}); return [!/lost|class="(?:loss|g-[a-f]|miss)/.test(h), h]; });
  T('2e. as good as in; and, if it falls again, what it is now', () => { const D = { ...C, e: { ...C.e, w: 2, c: 97 } }, r = [98, 90].map(p => txt(S.nlClosed(D, 'Under 254.5', { x: 1700, p: 3 }, 'nba', {}, p))); return [r[0] === 'Under 254.5 is as good as in: 98%. No new line until 3:02.' && r[1] === 'Under 254.5 was as good as in, now 90%. No new line until 3:02.', r]; });
}

// ── §3 a game walked, five sports: the tile's line is the list's, and changes only at an event ──
const SP = { nba: { P: 4, M: 12, T: [109, 115], pts: [2, 2, 3, 1], gap: 28, step: 15, mk: 'Total Points', PN: ['1st', '2nd', '3rd', '4th'] }, ncaam: { P: 2, M: 20, T: [68, 74], pts: [2, 2, 3, 1], gap: 34, step: 15, mk: 'Total Points', PN: ['1st Half', '2nd Half'] }, nfl: { P: 4, M: 15, T: [21, 24], pts: [7, 3, 7], gap: 430, step: 25, mk: 'Total Points', PN: ['1st', '2nd', '3rd', '4th'] }, nhl: { P: 3, M: 20, T: [2.8, 3.2], pts: [1], gap: 600, step: 20, mk: 'Total Goals', PN: ['1st', '2nd', '3rd'] }, soccer: { P: 2, M: 45, T: [1.2, 1.6], pts: [1], gap: 1900, step: 30, mk: 'Total Goals', PN: ['1st Half', '2nd Half'] } };
const NM = { a: ['RIV', 'Rivers', 'Rivers'], h: ['LKP', 'Lakeport', 'Lakeport'] };
const recOf = (sp, picks = [], more = {}) => ({ at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport: sp, label: 'RIV @ LKP', names: NM, frac: 1, fracRaw: 1, bar: 60, tb: 85, nr: 1, live: null,
  pred: { summary: 's', winner: { team: 'LKP', win_probability: 64 }, projected_points: { away: SP[sp].T[0], home: SP[sp].T[1] }, team_picks: picks, player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] }, ...more });
const pick = (market, pk, c, more = {}) => ({ market, pick: pk, team: /^(Over|Under)/.test(pk) ? 'game' : pk.split(' ')[0], counts: 'score', confidence: c, alt_pick: '', alt_confidence: 0, reason: 'r', against: 'a', ...more });
const at = (sp, t, a, h) => { const D = SP[sp], len = D.M * 60, p = Math.min(D.P, Math.floor(t / len) + 1), left = Math.max(0, p * len - t), up = sp === 'soccer', s = up ? t : left; return { id: 77, sport: sp, season: 2027, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: p, periodName: D.PN[p - 1], timeRemainingMinutes: Math.floor(s / 60), timeRemainingSeconds: Math.floor(s % 60), awayTeamScore: a, homeTeamScore: h, awayTeam: { id: 1, sport: sp, key: 'RIV', name: 'Rivers' }, homeTeam: { id: 2, sport: sp, key: 'LKP', name: 'Lakeport' }, dateTime: new Date(Date.now() - 3600e3).toISOString() }; };
const put = (S, sp, preds, g, id = 77) => { const P = { pre: null, live: null, half: null, live2: null, ...preds }; Object.assign(S.cur, { sport: sp, key: `${sp}:${id}`, gameId: id, watch: { sport: sp, id }, game: { ...g, id }, data: P.half || P.pre, preds: P, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' }); };
const rng = seed => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const NAMES = ['cur', 'settings', 'view', 'ladTot', 'ladSpread', 'lbBuild', 'tagBets', 'nlNow', '~nlMemo', 'NL_KEY', 'lbHtml', 'predHtml', 'ladMine', 'trackPick', 'nlSave', '~nlFrom', 'lbRowHtml'];
const starred = h => [...String(h).matchAll(/<div class="lr sf[^"]*"><span class="ll">([^<]*)<\/span> <span class="g-[a-f]">(\d+)%<\/span>/g)].map(m => [m[1].replace(/&minus;|−/g, '-'), +m[2]]);
const lineOf = x => String(x.t.promoted ? x.t.alt_pick : x.t.pick);
for (const sp of Object.keys(SP)) {
  const D = SP[sp], st = { settings: { minConf: 60, totalsHigh: true, learn: false } }, S = load(NAMES, st), ts = D.T[0] + D.T[1], low = ts < 12, r = rng(sp.length * 7919 + sp.charCodeAt(0));
  const pre = recOf(sp, [pick(D.mk, `Under ${Math.round(ts + (low ? 4 : 0.14 * ts)) + 0.5}`, 88), pick('Spread', low ? 'RIV +1.5' : `RIV +${Math.round(D.T[1] - D.T[0]) + 3.5}`, 66)]); if (S.tagBets) S.tagBets(pre.pred, NM, sp);
  let half = null, a = 0, h = 0, t = D.step, bad = [], moved = [], was = {}, looks = 0, both = 0, ch = 0, ref = null; const reg = D.P * D.M * 60;
  for (; t < reg - 5; t += D.step) {
    let ev = Math.floor(t / (D.M * 60)) !== Math.floor((t - D.step) / (D.M * 60)); // (a period's end)
    if (r() < D.step / D.gap) { const k = D.pts[Math.floor(r() * D.pts.length)]; if (r() < D.T[0] / ts) a += k; else h += k; ev = true; }
    if (!half && t >= reg / 2 + 60) { const fl = 1 - t / reg; half = recOf(sp, [pick(D.mk, `Under ${Math.round(a + h + ts * fl + (low ? 3 : 14)) + 0.5}`, 87)], { at: Date.now() - 60e3, kind: 'half', frac: fl, fracRaw: fl, live: { away: a, home: h, period: Math.floor(t / (D.M * 60)) + 1 } }); half.pred.projected_points = { away: a + D.T[0] * fl, home: h + D.T[1] * fl }; if (S.tagBets) S.tagBets(half.pred, NM, sp); ev = true; }
    put(S, sp, { pre, half }, at(sp, t, a, h)); let tot = null, spr = null, B = null; try { tot = S.ladTot(half || pre); spr = S.ladSpread(half || pre); B = S.lbBuild(false); } catch (e) { bad.push(`threw ${e.stack.split('\n').slice(0, 2).join(' ')}`); break; }
    looks++; const TS = starred(tot && tot.html), SS = starred(spr && spr.html), NC = S.nlNow ? S.nlNow() : null;
    const LT = B.show.filter(x => x.nl && x.nl.d == null && !x.nl.e).map(x => [lineOf(x), x.pct]), LS = B.show.filter(x => x.nl && x.nl.d != null).map(x => [lineOf(x), x.pct]), q = NC ? [NC.tk, NC.sk] : [];
    for (const x of LT) { both++; if (!TS.some(y => y[0] === x[0] && y[1] === x[1])) bad.push(`t${t} list ${x} tile ${JSON.stringify(TS)}`); }
    for (const x of LS) { both++; if (!SS.some(y => y[0] === x[0] && y[1] === x[1])) bad.push(`t${t} list ${x} spread tile ${JSON.stringify(SS)}`); }
    if (TS.length && !B.show.some(x => x.nl && x.nl.d == null)) bad.push(`t${t} the tile names ${JSON.stringify(TS)}, the list no total`);
    if (B.show.some(x => q.includes(String(x.q).slice(2)) && !x.nl)) bad.push(`t${t} a card of the game's total or spread that is no call: ${B.show.filter(x => q.includes(String(x.q).slice(2)) && !x.nl).map(lineOf)}`);
    const nowL = { U: TS.find(x => /^Under/.test(x[0]))?.[0], O: TS.find(x => /^Over/.test(x[0]))?.[0], S: SS[0]?.[0] };
    for (const k of Object.keys(nowL)) if (nowL[k] && was[k] && nowL[k] !== was[k]) { ch++; const C = NC && NC[k]; if (!C || !C.n || C.n < 2) moved.push(`t${t} ${k} ${was[k]} → ${nowL[k]}`); }
    for (const k of Object.keys(nowL)) if (nowL[k]) was[k] = nowL[k];
    const m = /([A-Z]{3} [−+-][\d.]+|(?:Over|Under) [\d.]+)<\/span> <span class="g-[a-f]">\d+%<\/span>[^]*?the reading's line(?!,)/.exec(String(tot && tot.html).split('<div class="lr').find(z => /the reading's line(?!,)/.test(z)) || ''), key = half ? 'half' : 'pre'; if (m) { ref = ref || {}; (ref[key] ||= new Set()).add(m[1]); }
  }
  T(`3a. ${sp}: ${looks} looks at a made-up game — the total and the spread on the list are the tiles' own lines, at the tiles' own chances`, () => [!bad.length && looks > 100 && both > looks, [bad.length, bad.slice(0, 3), looks, both]]);
  T(`3b. ${sp}: the lines changed ${ch} times all game, each a new call after the old one closed, none by the clock`, () => [!!S.nlNow && !moved.length && ch <= 12, [ch, moved.slice(0, 4)]]);
  T(`3c. ${sp}: the reading's own line on the Total tile never moved while the reading stood`, () => [ref && Object.values(ref).every(x => x.size === 1), ref && Object.fromEntries(Object.entries(ref).map(([k, v]) => [k, [...v]]))]);
}

// ── §4 kept by game in this browser ──
{
  const st = { settings: { minConf: 60, totalsHigh: true, learn: false } }, S = load(NAMES, st), pre = recOf('nba', [pick('Total Points', 'Under 256.5', 88)]); S.tagBets(pre.pred, NM, 'nba');
  put(S, 'nba', { pre }, at('nba', 900, 34, 36)); const h1 = txt(S.ladTot(pre)?.html), u1 = starred(S.ladTot(pre)?.html);
  const R = load(NAMES, st), S2 = JSON.parse(JSON.stringify(st.linecalls || null)); put(R, 'nba', { pre: JSON.parse(JSON.stringify(pre)) }, at('nba', 960, 40, 38)); const u2 = starred(R.ladTot(R.cur.preds.pre)?.html), h2 = txt(R.ladTot(R.cur.preds.pre)?.html);
  T('4a. after a reload the same lines stand, named when they were', () => [u1.length === 2 && JSON.stringify(u1.map(x => x[0])) === JSON.stringify(u2.map(x => x[0])) && (/Named [^,]*, \d+%/.exec(h1) || [1])[0] === (/Named [^,]*, \d+%/.exec(h2) || [2])[0], [u1, u2, h1.slice(0, 260), h2.slice(0, 260)]]);
  T('4b. what is stored is numbers only: no name, no market, no word but the game\'s key', () => { const q = S2 && S2['nba:77'], leaves = o => (o && typeof o === 'object' ? Object.values(o).flatMap(leaves) : [o]); return [q && leaves(q).every(v => typeof v === 'number') && JSON.stringify(q).length < 600, q]; });
  T('4c. twelve games at most, two days at most', () => { if (!S.nlSave) return [false, 'no nlSave']; const now = Date.now(); for (let i = 0; i < 20; i++) S.nlSave(`nba:${i}`, { U: { k: 1 } }, now - i * 1000); const n = Object.keys(st.linecalls).length; S.nlSave('nba:99', { U: { k: 1 } }, now + 3 * 864e5); return [n <= 12 && Object.keys(st.linecalls).length === 1, [n, Object.keys(st.linecalls)]]; });
  T('4d. nothing of it goes anywhere: the block reads and writes this browser alone', () => { const i = SRC.indexOf('/* 1.84.24 — the call:'), j = SRC.indexOf("/** What a price of the tiles' lines depends on", i), B = SRC.slice(i, j).replace(/\/\*[^]*?\*\//g, ''); return [i > 0 && j > i && !/realGet|bgGet|askClaude|claudeJson|edgeSend|GM_xmlhttpRequest|fetch\(|\bnote\(|alertSend|updateLearn/.test(B), [i, j]]; });
  T('4e. the clock moving a tile\'s chance between two draws draws its ring again (a row lost its ring and stood as bare "76%")', () => { const m = /for \(const z of ui\.body\.querySelectorAll\('\.lad \.lr\.sf'\)\) \{([^\n]*)/.exec(SRC); return [!!m && /v\.className = confClass\(pct\); lkCh\(v\);/.test(m[1]), m && m[1].slice(0, 300)]; });
  T('4e. another game lent to the panel\'s sums (the games list, the games you left) makes no call', () => { put(S, 'nba', { pre }, at('nba', 900, 34, 36)); S.cur.watch = { sport: 'nba', id: 5 }; return [S.nlNow && S.nlNow() === null, null]; });
}

// ── §5 the spread's side ──
{
  const S = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: false } }), mk = (picks, more) => { const r = recOf('nba', picks, more); S.tagBets(r.pred, NM, 'nba'); return r; };
  const pre = mk([pick('Spread', 'RIV +9.5', 66)]); put(S, 'nba', { pre }, at('nba', 300, 12, 10)); const s1 = starred(S.ladSpread(pre)?.html);
  put(S, 'nba', { pre }, at('nba', 1500, 40, 70)); const h2 = txt(S.ladSpread(pre)?.html); put(S, 'nba', { pre }, at('nba', 2200, 70, 100)); const s3 = starred(S.ladSpread(pre)?.html);
  T('5a. the reading\'s side is the tile\'s: RIV; 30 down its line is broken, and the next one, later, is RIV\'s again', () => [s1[0] && /^RIV \+/.test(s1[0][0]) && /RIV \+[\d.]+ broken at/.test(h2) && s3[0] && /^RIV \+/.test(s3[0][0]) && s3[0][0] !== s1[0][0], [s1, h2.slice(0, 260), s3]]);
  const half = mk([pick('Spread', 'LKP -14.5', 71)], { at: Date.now() - 1000, kind: 'half', frac: 0.45, fracRaw: 0.45, live: { away: 44, home: 74, period: 3 } }); half.pred.projected_points = { away: 98, home: 124 };
  const S2 = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: false } }); put(S2, 'nba', { pre }, at('nba', 300, 12, 10)); S2.ladSpread(pre); put(S2, 'nba', { pre, half }, at('nba', 1590, 44, 74)); const f = starred(S2.ladSpread(half)?.html), ft = txt(S2.ladSpread(half)?.html);
  T('5b. a newer reading\'s own pick on the other side, 65%+ and not flagged as chasing, takes it over', () => [f[0] && f[0][0] === 'LKP -14.5' && f[0][1] >= 65, [f, ft.slice(0, 300)]]);
  const S3 = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: false } }), h3 = JSON.parse(JSON.stringify(half)); h3.pred.team_picks[0].flip = { vs: 'RIV +9.5', conf: 66, slot: 'pre', made: 'Pre-game', sup: 58, clear: false };
  put(S3, 'nba', { pre }, at('nba', 300, 12, 10)); S3.ladSpread(pre); put(S3, 'nba', { pre, half: h3 }, at('nba', 1590, 44, 74)); const g = txt(S3.ladSpread(h3)?.html);
  T('5c. …one flagged as going against his earlier pick doesn\'t', () => [!/LKP [−-]14\.5 \d+% (?:←|Named)/.test(g) && /^RIV /.test(g), g.slice(0, 300)]);
}

// ── his ★ on the call's own line ──
{
  const st = { settings: { minConf: 60, totalsHigh: true, learn: false } }, S = load([...NAMES, 'dropTake', 'mbLoad', 'nlTook', 'betOf'], st), pre = recOf('nba'); S.tagBets(pre.pred, NM, 'nba');
  put(S, 'nba', { pre }, at('nba', 900, 34, 36)); const X = S.lbBuild(false).show.filter(x => x.nl), h = X.map(x => S.nlTook(x)), tap = z => { const g = k => (new RegExp(`data-${k}="([^"]*)"`).exec(z) || [])[1] || ''; return S.dropTake(g('id'), g('l'), g('w')); };
  T('5d. a line the panel named itself, on no reading\'s card, has the ☆ every card has: tapped, that very line is one of his bets — the total\'s and the spread\'s', () => { const ok = h.map(tap), l = S.mbLoad('nba:77').l; return [X.length === 3 /* (1.84.37: both of the total's calls, the spread's) */ && h.every(z => /class="mbc nolog" data-act="dropTake"/.test(z)) && ok.every(Boolean) && l.length === 3 && X.every(x => l.some(e => +e.b[2] === x.nl.k && /^W:/.test(e.ref))) && !/"nlz?":/.test(JSON.stringify(l)), [h, l]]; });
  T('5e. …then the card says so, and a second tap takes it off', () => { const h2 = S.lbBuild(false).show.filter(x => x.nl).map(x => S.nlTook(x)); const w = h2.every(z => /★ Took it/.test(z)); h2.forEach(tap); return [w && S.mbLoad('nba:77').l.length === 0, h2]; });
  T('5f. a line he holds is never renamed: the call moves on, his line stays his', () => { const x = S.lbBuild(false).show.find(z => z.nl && z.nl.d == null); tap(S.nlTook(x)); put(S, 'nba', { pre }, at('nba', 1500, 90, 30)); const L = S.mbLoad('nba:77').l, C = S.nlNow(), K = x.t.pick; put(S, 'nba', { pre }, at('nba', 1900, 110, 80)); S.nlNow(); return [L.length === 1 && L[0].x.includes(K) && S.mbLoad('nba:77').l[0].x === L[0].x, [K, L, C && [C.U, C.O]]]; });
}

// ── §6, §7 the list's other questions ──
{
  const S = load([...NAMES, 'lsAdd', 'lbSeenOf'], { settings: { minConf: 60, totalsHigh: true, learn: false } });
  const T1 = '1st Half Total Points', p = pick(T1, 'Under 124.5', 90), pre = recOf('nba', [p]); pre.gen = { team: [pick(T1, 'Under 120.5', 86, { gen: 1 })], props: [] }; if (S.tagBets) { S.tagBets(pre.pred, NM, 'nba'); S.tagBets({ team_picks: pre.gen.team }, NM, 'nba'); }
  put(S, 'nba', { pre }, at('nba', 60, 2, 2)); const c = () => S.lbBuild(false).show.filter(x => /1st Half Total/.test(x.t.market)).map(x => [lineOf(x), x.pct, !!x.kept]);
  const a1 = c(); S.lbHtml(false); // (shown once: the list remembers its line)
  put(S, 'nba', { pre }, at('nba', 700, 22, 22)); const a2 = c(); S.lbHtml(false); put(S, 'nba', { pre }, at('nba', 760, 34, 32)); const a3 = c(), html = txt(S.lbHtml(false));
  T('7a. a half\'s total: the line shown stays the card while it is open and at the bar, a nearer one never takes its place', () => [a1.length === 1 && a2.length === 1 && a2[0][0] === a1[0][0], [a1, a2, a3]]);
  T('7b. …and under the bar it is still the card until 50%, with what it was named at', () => [a3.length === 1 && a3[0][0] === a1[0][0] && (a3[0][1] >= 85 || (a3[0][2] && /Still the line, \d+% when named/.test(html))), [a3, html.slice(0, 300)]]);
}
// ── §8 a new reading, and a line as good as in before the panel looked ──
{
  // the game of his 1.58.3: Under 3.5 at 88% before the game, a goal, the 15' reading's Under 5.5
  const st = { settings: { minConf: 60, totalsHigh: true, learn: false } }, S = load(NAMES, st), pre = recOf('soccer', [pick('Total Goals', 'Under 3.5', 88)]); pre.pred.projected_points = { away: 1.05, home: 0.9 }; S.tagBets(pre.pred, NM, 'soccer');
  const G = (t, a, h, o = {}) => put(S, 'soccer', { pre, ...o }, at('soccer', t, a, h)), look = r => ({ tile: starred(S.ladTot(r)?.html), txt: txt(S.ladTot(r)?.html), list: S.lbBuild(false).show.filter(x => x.nl && x.nl.d == null).map(x => [lineOf(x), x.pct]) });
  G(300, 0, 0); const L0 = look(pre); G(840, 1, 0); const L1 = look(pre);
  const mk = (pk, c, t, o) => { const fl = 1 - t / 5400, r = recOf('soccer', [pick('Total Goals', pk, c)], { at: Date.now() - 30e3, kind: 'live', frac: fl, fracRaw: fl, live: { away: 1, home: 0, period: '1st Half', pnum: 1, clock: `${t / 60}:00` } }); r.pred.projected_points = { away: 1.95, home: 0.85 }; S.tagBets(r.pred, NM, 'soccer'); return r; };
  const live = mk('Under 5.5', 91, 900); G(900, 1, 0, { live }); const L2 = look(live); G(1200, 1, 0, { live }); const L3 = look(live);
  T('8a. soccer, Under 3.5 named before the game: a goal, 70s now, and it is still the line, on the tile and on the list', () => [[L0, L1].every(L => L.tile[0] && L.tile[0][0] === 'Under 3.5' && JSON.stringify(L.tile[0]) === JSON.stringify(L.list[0])) && L1.tile[0][1] < 85 && /Named before the game, 88%/.test(L1.txt), [L0.tile, L1.tile, L1.list]]);
  T('8b. …the reading after the goal names Under 5.5: the switch comes with it, once, and says which line it was (his 1.58.3: "it did the switching part right")', () => [[L2, L3].every(L => L.tile.some(x => x[0] === 'Under 5.5') && !L.tile.some(x => x[0] === 'Under 3.5') && L.list.some(x => x[0] === 'Under 5.5') && /Named at 16', \d+% · was Under 3\.5, 7\d% then/.test(L.txt)), [L2.tile, L2.list, L2.txt.slice(0, 400)]]);
  const M = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: false } }), p2 = recOf('soccer', [pick('Total Goals', 'Under 5.5', 90)]), l2 = mk('Under 4.5', 88, 900); M.tagBets(p2.pred, NM, 'soccer');
  put(M, 'soccer', { pre: p2 }, at('soccer', 840, 1, 0)); const m1 = starred(M.ladTot(p2)?.html); put(M, 'soccer', { pre: p2, live: l2 }, at('soccer', 900, 1, 0)); const m2 = starred(M.ladTot(l2)?.html);
  // (a line the panel named itself, then halftime readings that see more and more points: at 80 to 84% it stays, further down the reading's own takes over)
  const qs = { settings: { minConf: 60, totalsHigh: true, learn: false } }, Q = load(NAMES, qs), q0 = recOf('nba', []); put(Q, 'nba', { pre: q0 }, at('nba', 60, 2, 2)); const q1 = (starred(Q.ladTot(q0)?.html).find(x => /^Under/.test(x[0])) || [''])[0], qw = JSON.stringify(qs.linecalls || {}), seenQ = [];
  for (let more = 54; more < 74; more++) { const qh = recOf('nba', [pick('Total Points', `Under ${+q1.split(' ')[1] + 9}`, 88)], { at: Date.now() - 60e3 + more, kind: 'half', frac: 0.5, fracRaw: 0.5, live: { away: 57, home: 60, period: 'Half', pnum: 2, clock: '0:00' } }); qh.pred.projected_points = { away: 57 + more, home: 60 + more }; Q.tagBets(qh.pred, NM, 'nba'); qs.linecalls = JSON.parse(qw); put(Q, 'nba', { pre: q0, half: qh }, at('nba', 1441, 57, 60)); const N = Q.nlNow && Q.nlNow(), p = N && N.T.one('Under', +q1.split(' ')[1] - 0.5).pc; if (N && N.U) seenQ.push([p, N.U.k === +q1.split(' ')[1] && !N.U.e, N.T.one('Under', +q1.split(' ')[1] + 8.5).pc >= 85]); }
  T('8c1. …and one less than 5 under it stays too; further under, the reading\'s own takes its place where that is at the bar', () => [seenQ.some(x => x[0] >= 80 && x[0] < 85) && seenQ.some(x => x[0] < 80 && x[0] >= 50 && !x[1]) && seenQ.every(x => x[0] >= 97 || x[1] === (x[0] >= 80 || (x[0] >= 50 && !x[2]))), [q1, seenQ]]);
  T('8c. …a line still at the bar stays, whatever the new reading names', () => [m1.some(x => x[0] === 'Under 5.5' && x[1] >= 85) && m2.some(x => x[0] === 'Under 5.5') && !m2.some(x => x[0] === 'Under 4.5'), [m1, m2]]);
  const Y = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: false } }), y0 = recOf('nba', [pick('Total Points', 'Over 219.5', 88)]); Y.tagBets(y0.pred, NM, 'nba'); const yl = () => [Y.nlNow() && Y.nlNow().O, starred(Y.ladTot(y0)?.html), Y.lbBuild(false).show.filter(x => x.nl && x.nl.d == null).map(x => [lineOf(x), x.pct])];
  put(Y, 'nba', { pre: y0 }, at('nba', 60, 2, 2)); const y1 = yl(); put(Y, 'nba', { pre: y0 }, at('nba', 480, 14, 15)); const y2 = yl();
  T('8c2. the reading\'s Over broken, an Under still named: the list has the Under, as the tile does', () => [y1[2].some(x => /^Over 219\.5/.test(x[0])) && y2[0] && !!y2[0].e && y2[1].length === 1 && /^Under/.test(y2[1][0][0]) && JSON.stringify(y2[2]) === JSON.stringify(y2[1]), [y1, y2]]);
  const Z = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: false } }), z0 = recOf('soccer', [pick('Total Goals', 'Under 3.5', 88)]); Z.tagBets(z0.pred, NM, 'soccer'); put(Z, 'soccer', { pre: z0 }, at('soccer', 5370, 1, 0)); const zt = txt(Z.ladTot(z0)?.html), zc = Z.nlNow && Z.nlNow();
  T('8d. the panel opened with everything as good as in: no line is named, the reading\'s own is said to be as good as in', () => [zc && zc.U && zc.U.k === 3.5 && zc.U.e && zc.U.e.w === 2 && /Under 3\.5 is as good as in: 9[789]%/.test(zt), [zc && zc.U, zt.slice(0, 300)]]);
}
done();
