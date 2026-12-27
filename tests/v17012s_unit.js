// 1.70.12 (s) — the Settled headline and the edge stability badge (the user, Dec 21 2026: "Stop the displayed live projection from
// whipsawing on single-possession noise without touching the underlying model math … Keep a Settled headline projection (total and
// margin) alongside the raw tick underneath … Break the deadband immediately on real game-state events … Track recent reads against the
// live line and render a compact, 390 px-safe decision badge … HOLDING UNDER · 4 reads (−3.2 avg) … VOLATILE · flipping").
//   1  the rule (sldStep): first sighting, the deadband, the window with its floor, a within-floor read, the late rules by sport
//   2  the same headline whatever the read cadence (reads every 1, 5 and 12 s; decided once a second on the ticker's value)
//   3  the event breaks by sport (sldSig): basketball's basket none, a period, overtime, football's score, the NHL's goal, soccer's red
//      card, a new reading; a hidden tab; a stale hold
//   4  the tiles: the Settled figure big (b.sldv), "raw N" beside it (today's .lp in the same .lt), data-sld / -sg; a render never resets
//      the hold; the badge's line (the reading's own main line, else the line at the bar); a game lent to the sums never touches the layer
//   5  the badge (sldBadgeOf / sldBadgeTxt): nothing before 3 reads, HOLDING at 3, VOLATILE at 2 crossings, the line as it stood at each
//      read, a change of line restarts, gated within 5 deadbands, a spread's words; the ★ row's badge inside .nolog; the drop row's badge
//      inside its .nolog element, no number of Real's, nothing of it stored
//   6  the 1-s turn (sldTick): writes the big figure only when it changes, at most once a second
//   7  mdlLineHtml's gap named against "raw"
//   8  guards: prices and every data-* the ticker reads on the head as 1.70.10 (dce1821) has them; nothing stored; no request in the block
// Each non-guard check fails on 1.70.10 (RP_FILE=<its copy>, `git show dce1821:real-predictor.user.js`). The games are made up.
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, `threw: ${String(e && e.message).slice(0, 200)}`]; } check(what, !!r[0], r[1]); };
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

const NM = { a: ['SAC', 'Kings', 'Sacramento Kings'], h: ['OKC', 'Thunder', 'Oklahoma City Thunder'] };
const game = (x = {}) => ({ id: 5, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, homeTeamId: 18, awayTeamId: 30, period: 3, periodName: '3', timeRemainingMinutes: 6, timeRemainingSeconds: 12, awayTeamScore: 70, homeTeamScore: 72,
  awayTeam: { id: 30, sport: 'nba', key: 'SAC', name: 'Kings' }, homeTeam: { id: 18, sport: 'nba', key: 'OKC', name: 'Thunder' }, ...x });
const rec = (at = Date.now() - 3 * 3600e3) => ({ at, ver: 'test', kind: 'pre', sport: 'nba', label: 'SAC @ OKC', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 's', winner: { team: 'OKC', win_probability: 60 }, projected_points: { away: 110, home: 112 }, team_picks: [{ market: 'Total Points', pick: 'Under 226.5', team: 'game', counts: 'score', confidence: 70, reason: 'r', against: 'a' }, { market: 'Spread', pick: 'OKC -2.5', team: 'OKC', counts: 'score', confidence: 66, reason: 'r', against: 'a' }], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] } });
const onScreen = (S, r, g) => Object.assign(S.cur, { sport: g.sport, key: `${g.sport}:${g.id}`, gameId: g.id, watch: { sport: g.sport, id: g.id }, game: g, data: r, preds: { pre: r, live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' });
const NAMES = ['cur', 'settings', 'view', 'ladTot', 'ladSpread', 'ladClock', 'ladSt', 'mbToggle', 'betOf', 'namesOf', 'mdlLineHtml', 'dropLines', 'bookLive', 'trackPick', 'liveBase',
  'sldStep', 'sldSig', 'sldOt', 'sldRule', 'sldMem', 'sldOf', 'sldBadgeOf', 'sldBadgeTxt', 'sldTick', 'sldAtDraw', 'sldDropBadge', 'SLD_RULE', 'sldHere', '~lastHiddenAt'];
const store = { settings: { minConf: 60, totalsHigh: true } };
const S = load(NAMES, store);
const ok = typeof S.sldStep === 'function';
T('0. the layer is there (sldStep, sldSig, SLD_RULE)', () => [ok && typeof S.sldSig === 'function' && !!S.SLD_RULE, ok]);

// a decision run: vals[i] the raw number at second i; o(i) the context → the Settled number each second
const run = (sp, k, vals, o = () => ({}), m = { s: NaN, sd: 0, pt: 0, at: 0, sig: null }) => (!ok ? vals.map(() => NaN) : vals).map((v, i) => (!ok ? NaN : S.sldStep(m, v, 1e9 + i * 1000, { sp, k, sig: "x", left: 2000, ot: false, hid: false, ...o(i) })));

// ── 1. the rule ──
T('1a. the first sighting is the raw number', () => { const s = run('nba', 'T', [221.4]); return [s[0] === 221.4, s]; });
T('1b. a move under the deadband (2.0 in basketball\'s total) holds; at 2.0 it takes the raw number at once', () => { const s = run('nba', 'T', [220, 221.2, 220.6, 222.0]); return [s[1] === 220 && s[2] === 220 && s[3] === 222.0, s]; });
T('1c. on one side by half the deadband or more for 30 real s → the raw number (not at 29 s)', () => { const v = [220, ...Array(31).fill(221.2)]; const s = run('nba', 'T', v); return [s[29] === 220 && s[30] === 220 && s[31] === 221.2, [s[29], s[30], s[31]]]; });
T('1d. …a read on the other side restarts the window; a read within the floor does not', () => { const v = [220, ...Array(15).fill(221.2), 218.8, ...Array(20).fill(221.2)]; const s = run('nba', 'T', v); const w = [220, ...Array(15).fill(221.2), 220.5, ...Array(15).fill(221.2)]; const t = run('nba', 'T', w); return [s[36] === 220 && t[31] === 221.2, [s[36], t[31]]]; });
T('1e. under the floor (half the deadband) no window runs at all', () => { const s = run('nba', 'T', [220, ...Array(80).fill(220.9)]); return [s.every(x => x === 220), s[80]]; });
T('1f. the margin in basketball at 2.5 (a 2-point basket alone holds; a 3 moves it)', () => { const a = run('nba', 'M', [3, 5]), b = run('nba', 'M', [3, 6]); return [a[1] === 3 && b[1] === 6 && S.SLD_RULE.hoops.M.db === 2.5, [a, b]]; });
T('1g. late: basketball\'s total from 5:00 at 1.5 / 20 s, from 2:00 and in overtime at 1.0 / 10 s; its margin and football from 2:00 only', () => {
  const at = (sp, k, left, d, ot = false) => run(sp, k, [100, 100 + d], () => ({ left, ot }))[1];
  return [at('nba', 'T', 250, 1.5) === 101.5 && at('nba', 'T', 400, 1.9) === 100 && at('nba', 'T', 100, 1.0) === 101 && at('nba', 'T', 900, 1.0, true) === 101 && at('nba', 'M', 250, 1.6) === 100 && at('nba', 'M', 100, 1.0) === 101 && at('nfl', 'T', 100, 1.0) === 101 && at('nfl', 'T', 250, 1.5) === 100,
    [at('nba', 'T', 250, 1.5), at('nba', 'T', 400, 1.9), at('nba', 'T', 100, 1.0), at('nba', 'M', 250, 1.6), at('nfl', 'T', 250, 1.5)]];
});
T('1h. the NHL and soccer at 0.25 goals / 30 s; the WNBA takes basketball\'s rows; baseball and tennis have none', () => [S.sldRule('nhl', 'T').db === 0.25 && S.sldRule('soccer', 'M').w === 30 && S.sldRule('wnba', 'T').db === 2 && !S.sldRule('mlb', 'T') && !S.sldRule('tennis', 'T'), [S.sldRule('nhl', 'T'), S.sldRule('wnba', 'T')]]);

// ── 2. the same headline whatever the read cadence ──
{
  // a made-up basketball total: a slide of 0.03 a second between baskets (2 or 3) every ~25 s, and a 9-point run at 600–700 s
  const n = 1500, priced = []; let v = 220; for (let i = 0; i < n; i++) { if (i % 25 === 0 && i) priced.push([i, (i % 50 === 0 ? 2 : 3)]); }
  const rawAt = reads => { const out = new Float64Array(n); let base = 220, at = 0, last = 220; const bask = new Map(priced); let cur0 = 220;
    for (let i = 0; i < n; i++) { cur0 = cur0 - 0.03 + (bask.get(i) || 0) * 0.85 + (i >= 600 && i < 700 && i % 10 === 0 ? 0.9 : 0); if (reads(i) || bask.has(i)) { base = cur0; at = i; } out[i] = base - 0.03 * (i - at); } return out; }; // (a render at a read or a pushed score; the ticker slides between)
  const seq = c => run('nba', 'T', [...rawAt(i => i % c === 0)]);
  const s1 = seq(1), s5 = seq(5), s12 = seq(12), within = (a, b) => a.filter((x, i) => Math.abs(x - b[i]) < 1).length / a.length;
  T('2a. reads every 1, 5 and 12 s: the Settled headline is within half a deadband of the 1-s one 95%+ of the time, and ends the same', () => [within(s1, s5) >= 0.95 && within(s1, s12) >= 0.95 && Math.abs(s1[n - 1] - s12[n - 1]) < 1, [within(s1, s5), within(s1, s12), s1[n - 1], s12[n - 1]]]);
  const raw1 = rawAt(i => true), chg = a => a.filter((x, i) => i && x !== a[i - 1]).length;
  T('2b. …and it changes far less often than the raw tick (the sawtooth held)', () => [chg(s1) * 5 < chg([...raw1]), [chg(s1), chg([...raw1])]]);
  T('2c. …the 9-point run reaches the headline within the 30-s window', () => { const i = s1.findIndex((x, j) => j > 600 && x >= raw1[650] - 1); return [i > 0 && i <= 690, i]; });
}

// ── 3. the event breaks ──
const sig = (g, sp, r = 1) => S.sldSig(g, sp, r);
T('3a. basketball: a basket is no event (the word stays); a period\'s end, a new period and overtime are', () => { const g = game(); return [sig(g, 'nba') === sig({ ...g, homeTeamScore: 75 }, 'nba') && sig(g, 'nba') !== sig({ ...g, periodName: 'End 3rd' }, 'nba') && sig(g, 'nba') !== sig({ ...g, period: 4 }, 'nba') && S.sldOt({ ...g, period: 5 }, 'nba') && !S.sldOt(g, 'nba'), sig(g, 'nba')]; });
T('3b. football and the NHL: any score is an event; soccer: a goal and a red card', () => { const g = game(); const rc = n => ({ ...g, scorers: { redCards: { away: Array(n).fill({}), home: [] } } }); return [sig(g, 'nfl') !== sig({ ...g, homeTeamScore: 79 }, 'nfl') && sig(g, 'nhl') !== sig({ ...g, awayTeamScore: 71 }, 'nhl') && sig(rc(0), 'soccer') !== sig(rc(1), 'soccer'), [sig(rc(0), 'soccer'), sig(rc(1), 'soccer')]]; });
T('3c. a new reading is an event (its time in the word)', () => [sig(game(), 'nba', 1) !== sig(game(), 'nba', 2), 1]);
T('3d. an event takes the raw number at once, inside the deadband; so does the first decision after a hidden tab and a hold older than 2 minutes', () => {
  const m = { s: NaN, sd: 0, pt: 0, at: 0, sig: null }, o = x => ({ sp: 'nba', k: 'T', sig: 'a', left: 2000, ot: false, hid: false, ...x });
  S.sldStep(m, 220, 1e9, o()); const e = S.sldStep(m, 221, 1e9 + 1000, o({ sig: 'b' })); const h = S.sldStep(m, 220.2, 1e9 + 2000, o({ sig: 'b', hid: true })); const st = S.sldStep(m, 221, 1e9 + 2000 + 121000, o({ sig: 'b' }));
  return [e === 221 && h === 220.2 && st === 221, [e, h, st]];
});

// ── 4. the tiles ──
{
  const r = rec(); const g = game(); onScreen(S, r, g); S.view.open = true;
  const t1 = (() => { try { return S.ladTot(r).html; } catch (e) { return `ERR ${e.message}`; } })(), sp1 = (() => { try { return S.ladSpread(r).html; } catch (e) { return `ERR ${e.message}`; } })();
  const hd = h => (h.match(/<div class="tpj lhd">[^]*?<\/span><\/span><\/div>/) || [''])[0];
  T('4a. the Total tile\'s head: the Settled figure big (b.sldv), "raw N" beside it — today\'s .lp inside the same ticking .lt, marked data-sld', () => [/<span class="lt"[^>]*data-sld="nba:5\|T"[^>]*>[^]*on track for <b class="sldv"[^>]*>\d+\.\d<\/b> <span class="sldr">raw <b class="lp">\d+\.\d<\/b><\/span>/.test(hd(t1)), txt(hd(t1))]);
  // (1.70.12, fix round 1 (U-S3) moved this pin: the raw margin on the Settled figure's own side is its number alone — "raw 2.8"; in full only on the other side or level)
  T('4b. the Spread tile the same, in words from its side, its sign kept (data-sg)', () => [/data-sld="nba:5\|M" data-sg="-?1"[^]*<b class="sldv" data-o="(?:SAC|OKC)"[^>]*>(?:OKC|SAC) by \d+\.\d<\/b> <span class="sldr">raw <b class="lp">(?:(?:OKC|SAC) by )?\d+\.\d<\/b>/.test(hd(sp1)), txt(hd(sp1))]);
  const num = h => +((/<b class="sldv"[^>]*>([\d.]+)<\/b>/.exec(h) || [])[1]), rawN = h => +((/raw <b class="lp">([\d.]+)<\/b>/.exec(h) || [])[1]);
  const S0 = num(t1);
  const t2 = (() => { try { onScreen(S, r, game({ timeRemainingSeconds: 0 })); return S.ladTot(r).html; } catch { return ''; } })(); // (12 s of clock later, no score: the raw number sank a little)
  T('4c. a render never resets the hold: the raw number moved under the deadband, the big figure stays', () => [num(t2) === S0 && rawN(t2) !== S0 && Math.abs(rawN(t2) - S0) < 2, [S0, num(t2), rawN(t2)]]);
  const t3 = (() => { try { onScreen(S, r, game({ timeRemainingSeconds: 0, periodName: 'End 3rd', timeRemainingMinutes: 0 })); return S.ladTot(r).html; } catch { return ''; } })();
  T('4d. the badge\'s div is under the head with its key (empty until 3 reads) — the reading\'s own main line (Under 226.5), not its safer line', () => { const m = S.sldMem.get('nba:5|T'); return [/<div class="lw sldb[^"]*" data-sldb="nba:5\|T"/.test(t1) && m && m.bl && m.bl.L === 226.5, m && m.bl]; });
  // a game lent to the panel's sums: cur.watch is another game — the layer does nothing, the head is as 1.70.10 drew it
  const lent = (() => { try { onScreen(S, r, game()); S.cur.watch = { sport: 'nba', id: 999 }; const sz = S.sldMem.size, h = S.ladTot(r).html; return { h, same: S.sldMem.size === sz }; } catch (e) { return { h: '', same: false }; } })();
  T('4e. a game lent to the sums (cur.watch not this game) never touches the layer: no Settled figure, no new state', () => [ok && lent.same && !/sldv|data-sld/.test(lent.h) && /on track for <b class="lp">/.test(lent.h), txt(hd(lent.h))]);
}

// ── 5. the badge ──
{
  const B = (ds, db = 2) => S.sldBadgeOf(ds.map(d => ({ d })), db);
  T('5a. nothing before 3 reads; HOLDING from 3 in a row on one side by half a deadband; VOLATILE at 2 crossings in the last 6', () => { const a = B([-3, -3]), b = B([-3, -2.5, -4]), c = B([2, -2, 2, -0.5]), d = B([-3, -0.5, -3]); return [a.st === '' && b.st === 'hold' && b.n === 3 && c.st === 'vol' && d.st === '', [a, b, c, d]]; });
  T('5b. the words: "HOLDING UNDER 224.5 · 3 reads (−3.2 avg)", "VOLATILE · flipping"; a spread\'s side by how much it holds (+); none past 5 deadbands', () => {
    const w = s => `${s > 0 ? 'OVER' : 'UNDER'} 224.5`, x = S.sldBadgeTxt(B([-3, -3.4, -3.2]), 2, w), v = S.sldBadgeTxt(B([2, -2, 2]), 2, w), sp = S.sldBadgeTxt(B([-1.5, -2.1, -1.8], 2.5), 2.5, s => (s > 0 ? 'OKC −2.5' : 'SAC +2.5'), true, true), far = S.sldBadgeTxt(B([-11, -12, -12]), 2, w);
    return [x === 'HOLDING UNDER 224.5 · 3 reads (−3.2 avg)' && v === 'VOLATILE · flipping' && sp === 'HOLDING SAC +2.5 · 3 reads (clears it by 1.8 avg)' /* (1.70.12, fix round 1 (U-P3) moved this pin: a spread's badge says by how much it clears its line, never a bare signed number) */ && far === '', [x, v, sp, far]];
  });
}
{
  const S2 = load([...NAMES, 'sldLineSet'], { settings: { minConf: 60, totalsHigh: true } }); onScreen(S2, rec(), game());
  const m = S2.sldOf ? S2.sldOf('nba:5|T') : null;
  T('5c. each read keeps the line as it stood: the same line moving keeps the count; a change of which line is tracked (a new reading\'s line) restarts the reads; the same line moving does not', () => { if (!m) return [false, 'no sldOf']; m.reads = [{ v: 220, d: -3 }, { v: 221, d: -2.5 }, { v: 219, d: -4 }]; m.bl = { id: 'bar', L: 222 }; S2.sldLineSet('T', { id: 'bar', L: 223 }); S2.sldLineSet('T', { id: 'bar', L: 224 }); const a = S2.sldBadgeOf(m.reads, 2).st; S2.sldLineSet('T', { id: 'r9|226.5', L: 226.5 }); const b = S2.sldBadgeOf(m.reads, 2).st; return [a === 'hold' && b === '', [a, b]]; });
  // the ★ row's badge: inside .lmine.nolog
  const r = rec(); onScreen(S2, r, game()); try { S2.mbToggle(r.at, 'T1'); } catch { /* none */ }
  const mm = S2.sldOf ? S2.sldOf('nba:5|T') : null; if (mm) { mm.reads = [{ v: 223.0 }, { v: 223.4 }, { v: 222.9 }]; }
  const tot = (() => { try { return S2.ladTot(r).html; } catch (e) { return `ERR ${e.message}`; } })();
  const row = (tot.match(/<div class="lmine nolog">[^]*?<\/div><\/div>|<div class="lmine nolog">[^]*?<\/div>/) || [''])[0];
  T('5e. a ★ line\'s own badge, inside its .lmine.nolog row ("HOLDING UNDER 226.5 · 3 reads")', () => [/class="lmine nolog"[^]*HOLDING UNDER 226\.5 · 3 reads \(−3\.4 avg\)/.test(tot) && /sldb/.test(row), txt(row)]);
}
{
  // the drop row: its badge inside the .nolog element that holds Real's line now — no number of Real's in it, nothing of it stored
  const st = { settings: { minConf: 60, totalsHigh: true } }; const S3 = load(NAMES, st); const r = rec(); onScreen(S3, r, game());
  const m = S3.sldOf ? S3.sldOf('nba:5|T') : null; if (m) m.reads = [{ v: 220, rd: -3 }, { v: 220.5, rd: -2.6 }, { v: 219.8, rd: -3.9 }];
  const t = { market: 'Total Points', pick: 'Under 230.5', team: 'game', counts: 'score', confidence: 70 };
  const out = (() => { try { return S3.dropLines(t, r, { over: false, L: 230.5, px: {}, pd: {} }, null, { L: 228.5, at: Date.now() }, 85).html; } catch (e) { return `ERR ${e.message}`; } })();
  const el = (out.match(/<div class="why small nolog">Real's line now:[^]*?<\/div>/) || [''])[0];
  T('5f. "Wait for the drop": the badge sits inside Real\'s line row (.nolog — out of the watch log and the problem log) in the user\'s form without a number', () => [/HOLDING UNDER · 3 reads \(−3\.2 avg\)/.test(el), txt(el)]);
  T('5g. …WL_OUT (what the watch log and the odd-text check drop) holds .nolog; the badge\'s block never writes storage, logs or reads Real', () => {
    const a = SRC.indexOf('/* 1.70.12 (s) — the Settled headline'), b = SRC.indexOf('/* 1.63.10 — the live number beside the time left'); const blk = a > 0 && b > a ? SRC.slice(a, b).replace(/\/\*[^]*?\*\//g, '').replace(/\/\/[^\n]*/g, '') : '';
    return [blk.length > 1000 && /const WL_OUT = '\.nolog/.test(SRC) && !/\bgs\(|GM_setValue|\bnote\(|noteOnce\(|realGet|bgGet|askClaude|edgeSend|fetch\(|GM_xmlhttpRequest|bookLive/.test(blk) && !/sld|HOLDING|VOLATILE/.test(JSON.stringify(st)), [blk.length, Object.keys(st)]];
  });
}

// ── 5h. (stage 2b) the gate's hysteresis: on within 5 deadbands, off only beyond 6 ──
{
  const S5 = load([...NAMES, 'sldTileBadge'], { settings: { minConf: 60 } }); onScreen(S5, rec(), game());
  const m = S5.sldOf ? S5.sldOf('nba:5|T') : null, w = s => `${s > 0 ? 'OVER' : 'UNDER'} 226.5`;
  const seq = []; if (m && S5.sldTileBadge) { m.bl = { id: 'bar', L: 226.5 }; m.reads = []; for (const k of [4.8, 5.6, 5.2, 5.6, 4.9, 5.5, 5.8, 6.3, 5.6]) { m.reads.push({ v: 226.5 - 2 * k, d: -2 * k }); seq.push(txt(S5.sldTileBadge('T', w)).replace(/ ·.*/, '') || '—'); } }
  T('5h. the badge comes on within 5 deadbands (4.9), stays while the raw number wanders to 5.5 and 5.8, goes beyond 6 (6.3) and does not come back at 5.6', () => [seq.join('|') === '—|—|—|—|HOLDING UNDER 226.5|HOLDING UNDER 226.5|HOLDING UNDER 226.5|—|—', seq]);
}
// ── 5i. (stage 2b, the 390 px look) VOLATILE in the amber on the tile (a .lw row's own grey had won), the drop row's badge kept whole ──
{
  const a0 = SRC.indexOf('const CSS = `'), css = a0 > 0 ? SRC.slice(a0, SRC.indexOf('\n  `;', a0)) : '';
  T('5i. VOLATILE is drawn in the amber (.ldr .lw.sldb.t-mid → var(--mid): 10.65:1 on the tile), and the drop row\'s badge is one block (inline-block)', () => [/\.ldr \.lw\.sldb\.t-mid[^{]*\{color:var\(--mid\)\}/.test(SRC) && /\.sldbi\{display:inline-block\}/.test(SRC), 1]);
}
// ── 6. the 1-s turn ──
{
  const S4 = load(NAMES, { settings: { minConf: 60 } }); onScreen(S4, rec(), game());
  let writes = 0; const sv = { dataset: {}, set textContent(v) { writes++; this._t = v; }, get textContent() { return this._t; } };
  const el = { querySelector: q => (q === '.sldv' ? sv : null), closest: () => null }, kid = { d: { sld: 'nba:5|T', sg: '1', w: '' } };
  const t0 = Date.now(); let vals = []; if (S4.sldTick) { for (let f = 0; f < 600; f++) { S4.sldTick(el, kid, 221 - f * 0.002, t0 + f * 16.7, 2000); } vals = [sv._t, writes]; }
  T('6a. sldTick decides at most once a second and writes the big figure only when its text changes (10 s of 60 fps, a sinking raw number: 0 or 1 writes)', () => [!!S4.sldTick && writes <= 1, vals]);
}

// ── 7. the model line's gap named against "raw" ──
{
  onScreen(S, rec(), game()); const l = txt((() => { try { return S.mdlLineHtml({ ticks: false, secs: 1500 }, { have: 73, more: 70, kind: 'count' }, 148); } catch { return ''; } })());
  T('7. "scoring model now: 148.0 — 5.0 over raw" (it rides the raw number, and says so)', () => [l === 'scoring model now: 148.0 — 5.0 over raw', l]);
}

// ── 5j–5l. (1.70.12, fix round 1 — review M's m-5: mutants that had survived) the memory's bounds and the drop path's storage ──
{
  const S5 = load([...NAMES, 'SLD_K', 'SLD_GAMES'], { settings: { minConf: 60 } }); onScreen(S5, rec(), game());
  let len = null; if (S5.sldTick && S5.sldOf) { const m = S5.sldOf('nba:5|T'); m.bl = { id: 'x', L: 224.5 }; const el = { querySelector: () => null, closest: () => null }, kid = { d: { sld: 'nba:5|T', sg: '1', w: '' } }; const t0 = Date.now() + 9e6; for (let i = 0; i < 40; i++) S5.sldTick(el, kid, 220 + (i % 3), t0 + i * 31000, 2000); len = m.reads.length; }
  T('5j. the badge\'s reads are capped: 40 reads 31 s apart keep 2 × SLD_K (12) at most — the badge reads the last SLD_K (6)', () => [len != null && len <= 2 * (S5.SLD_K || 6) && len >= (S5.SLD_K || 6), len]);
  let sz = null; if (S5.sldOf && S5.sldMem) { for (let g = 0; g < 20; g++) { S5.sldOf(`nba:${100 + g}|T`); S5.sldOf(`nba:${100 + g}|M`); } sz = S5.sldMem.size; }
  T('5k. sldMem is bounded: 20 games\' totals and margins keep 8 games\' (16 entries) at most — tab memory that never grows', () => [sz != null && sz <= 2 * (S5.SLD_GAMES || 8) && sz > 0, sz]);
  const fnSrc = name => { const i = SRC.indexOf(`function ${name}(`); if (i < 0) { const c = SRC.indexOf(`const ${name} = `); return c < 0 ? '' : SRC.slice(c, SRC.indexOf('\n', c)); } const j = SRC.indexOf('\n  }\n', i); return SRC.slice(i, j < 0 ? i + 4000 : j).replace(/\/\*[^]*?\*\//g, '').replace(/\/\/[^\n]*/g, ''); };
  const path = ['bookLineNow', 'sldDropBadge', 'sldRead', 'sldBadgeOf', 'sldBadgeTxt'].map(n => [n, fnSrc(n)]);
  T('5l. the drop row\'s badge path writes nothing to storage, logs nothing and reads nothing of Real: bookLineNow (beside bookWanted, outside the sld block), sldDropBadge, sldRead, sldBadgeOf, sldBadgeTxt', () => [path.every(([, b]) => b.length > 40 && !/\bgs\(|gsOk\(|GM_setValue|localStorage|sessionStorage|indexedDB|document\.cookie|\bnote\(|noteOnce\(|realGet|bgGet|fetch\(|GM_xmlhttpRequest/.test(b)), path.map(([n, b]) => `${n}:${b.length}`)]);
}

// ── 8. guards against 1.70.10 ──
{
  const OLDSRC = gitShow('dce1821');
  if (!OLDSRC) noHistory(check, 'dce1821', '8. prices and the head\'s data-* compared with 1.70.10');
  else {
    const O = load0(['cur', 'settings', 'view', 'ladTot', 'ladSpread', 'trackPick', 'liveBase'], { settings: { minConf: 60, totalsHigh: true } }, { src: OLDSRC });
    const N = load0(['cur', 'settings', 'view', 'ladTot', 'ladSpread', 'trackPick', 'liveBase', ...(has('sldMem') ? ['sldMem'] : [])], { settings: { minConf: 60, totalsHigh: true } }, { src: require('./_xs').noOtRamp(require('./_xs').noMarK(SRC)) /* (the review's fix round, B-3 and B-7: the overtime's way in and the range near level off too — tests/v1790m2_unit.js 7d, 7h) */ }); // (1.79.0 XS: the whole game's margin is priced at its measured spread in play — that one factor off here: the Settled layer still moves no digit)
    const rows = [{ market: 'Total', pick: 'Under 226.5', team: 'game', counts: 'score', confidence: 50, reason: '' }, { market: 'Spread', pick: 'OKC -2.5', team: 'OKC', counts: 'score', confidence: 50, reason: '' }, { market: 'Moneyline', pick: 'SAC', team: 'SAC', counts: 'score', confidence: 50, reason: '' }];
    const grid = []; for (const per of [1, 2, 3, 4, 5]) for (const m of [11, 6, 1, 0]) for (const sc of [[20, 24], [70, 72], [101, 99], [108, 108]]) grid.push(game({ period: per, periodName: String(per), timeRemainingMinutes: per === 5 ? Math.min(m, 4) : m, timeRemainingSeconds: 30, awayTeamScore: sc[0], homeTeamScore: sc[1] }));
    let diff = 0, n = 0; const ds = [];
    for (const g of grid) { const r = rec(); onScreen(O, r, g); onScreen(N, r, g); for (const t of rows) { let a, b; try { a = JSON.stringify(O.trackPick(t, false, r, g, [], {})); } catch (e) { a = `E${e.message}`; } try { b = JSON.stringify(N.trackPick(t, false, r, g, [], {})); } catch (e) { b = `E${e.message}`; } n++; if (a !== b) { diff++; if (ds.length < 2) ds.push([a.slice(0, 120), b.slice(0, 120)]); } }
      let la, lb; try { la = JSON.stringify(O.liveBase(r, g, {})); } catch { la = 'E'; } try { lb = JSON.stringify(N.liveBase(r, g, {})); } catch { lb = 'E'; } n++; if (la !== lb) diff++; }
    T(`8a. (guard) trackPick and liveBase on ${grid.length} states (total, spread, winner) are 1.70.10's to the digit`, () => [diff === 0 && n > 300, [diff, n, ds]]);
    // (1.70.12, fix round 1 — review M's m-5: the same grid with sldMem filled — every state's tiles drawn first, and each Settled value then held
    //  far off the raw number — so a Settled value fed into a price fails here too, not only in v17012m_unit)
    let diff2 = 0, n2 = 0; const ds2 = [];
    for (const g of grid) { const r = rec(); onScreen(O, r, g); onScreen(N, r, g); try { N.ladTot(r); N.ladSpread(r); } catch { /* drawn or not */ } if (N.sldMem) for (const m of N.sldMem.values()) { m.s = 999; m.at = Date.now(); m.sig = m.sig || 'x'; }
      for (const t of rows) { let a2, b2; try { a2 = JSON.stringify(O.trackPick(t, false, r, g, [], {})); } catch (e) { a2 = `E${e.message}`; } try { b2 = JSON.stringify(N.trackPick(t, false, r, g, [], {})); } catch (e) { b2 = `E${e.message}`; } n2++; if (a2 !== b2) { diff2++; if (ds2.length < 2) ds2.push([a2.slice(0, 120), b2.slice(0, 120)]); } } }
    T(`8c. (guard) the same with sldMem filled and every Settled value held far off: trackPick 1.70.10's to the digit (${grid.length} states)`, () => [diff2 === 0 && n2 > 150 && !!N.sldMem && N.sldMem.size > 0, [diff2, n2, N.sldMem && N.sldMem.size, ds2]]);
    const r = rec(); const g = game(); onScreen(O, r, g); onScreen(N, r, g);
    const lt = h => [...String(h).matchAll(/<span class="lt"([^>]*)>/g)].map(x => x[1].replace(/ data-sld="[^"]*" data-sg="[^"]*"/, '')).join('|');
    const a = (() => { try { return lt(O.ladTot(r).html) + lt(O.ladSpread(r).html); } catch { return 'E'; } })(), b = (() => { try { return lt(N.ladTot(r).html) + lt(N.ladSpread(r).html); } catch { return 'E'; } })();
    T('8b. (guard) every data-* the ticker reads on the tiles\' heads (and their model lines) is what 1.70.10 writes for the raw number', () => [a === b && a.length > 50, [a.slice(0, 300), b.slice(0, 300)]]);
  }
}
done();
