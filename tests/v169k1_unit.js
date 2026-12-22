// 1.69.0 (k1) — the user, Dec 17 2026, of the watch of DSU @ WIS, on the recommendation for the cards and tiles: "Yes go with the
//   recommendation". Two things, display only:
//   1. a projected or likely margin is written as Results writes it — "WIS by 31.5", "level" at zero, a range "WIS by 21 to 42" (one
//      side's) or "DSU by 2 to WIS by 14" (across) — on track for, the likely range, the trend line, a card's own projection, the Spread
//      tile's head, the scoring model's line, the path chart's labels, the band and the gauge's card; a betting line keeps its sign, with one
//      minus, "−", wherever a line is shown ("Against the main line (WIS −30.5)").
//   2. the "high X · low Y · avg Z" leaves every card's text for the hover of its "on track for" number, in the same words; the record itself
//      is as it was. "scoring model now" shows only while it is 3+ points from the tile's on-track figure — said against it, "scoring model
//      now: WIS by 29.8 — 4.5 under on track", no bracket —, held to 2.5 once shown (tab memory), and it rides the clock.
//   Made-up games in Real's shapes.
// Run: node tests/v169k1_unit.js   (RP_FILE=<another copy of the script> runs it on that one: on 1.69.0 before (k) every check but the guards fails)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
// (1.70.7 F11: the caption under the path chart says "high · low" alone — it said again what the chart draws; its full words, the moments,
//  the number now and what was worked out, are its hover title: ppWords puts them back where the caption was, so the checks read them)
const ppWords = h => String(h || '').replace(/(<\/svg>)<div class="dim" title="([^"]*)">[^<]*<\/div>/g, (m, s, t) => `${s}<div class="dim">${t.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')}</div>`);
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const fn = (S, n) => (S && typeof S[n] === 'function' ? S[n] : () => { throw new Error(`no ${n} in this copy`); });
const realNow = Date.now;

// ════ 1. margins in words ════
{
  const S = load(['cur', 'marWords', 'marRange', 'marPair', 'lnMinus', 'bandTxt', 'ladOnTrack'], {});
  T('1a. a side\'s margin as Results writes it: "WIS by 31.5", the other side\'s "DEP by 3.5", "level" at zero (to the tenth shown), with no other side known "DSU down 2.0"; no side: signed as before', () => {
    const w = fn(S, 'marWords'), a = [w(31.5, 'WIS', 'DSU'), w(-3.5, 'EIU', 'DEP'), w(0.04, 'WIS', 'DSU'), w(-2, 'DSU'), w(3, '')];
    return [JSON.stringify(a) === JSON.stringify(['WIS by 31.5', 'DEP by 3.5', 'level', 'DSU down 2.0', '+3.0']), a];
  });
  T('1b. a range: one side\'s "WIS by 21 to 42", "DSU by 2 to 14"; across "DSU by 2 to WIS by 14"; through level "level to WIS by 6", "DSU by 3 to level"; one number "WIS by 5"', () => {
    const r = fn(S, 'marRange'), a = [r(21, 42, 'WIS', 'DSU'), r(-14, -2, 'WIS', 'DSU'), r(-2, 14, 'WIS', 'DSU'), r(0, 6, 'WIS', 'DSU'), r(-3, 0, 'WIS', 'DSU'), r(5, 5, 'WIS', 'DSU')];
    return [JSON.stringify(a) === JSON.stringify(['WIS by 21 to 42', 'DSU by 2 to 14', 'DSU by 2 to WIS by 14', 'level to WIS by 6', 'DSU by 3 to level', 'WIS by 5']), a];
  });
  T('…with no other side known (no names on screen), across level still in words: "CLE down 5 to up 18", "CLE down 2.0 → up 5.0" — never "CLE down 5 to CLE by 18"', () => {
    const a = [fn(S, 'marRange')(-5, 18, 'CLE'), fn(S, 'marPair')(-2, 5, 'CLE'), fn(S, 'marWords')(-2, 'CLE')];
    return [JSON.stringify(a) === JSON.stringify(['CLE down 5 to up 18', 'CLE down 2.0 → up 5.0', 'CLE down 2.0']), a];
  });
  T('1c. the likely range a card and the gauge draw (bandTxt): a margin\'s in words — "likely DSU by 2 to WIS by 14", never "WIS −2 to +14"; a count\'s as before ("7–12")', () => {
    const b = fn(S, 'bandTxt'), m = b({ kind: 'margin', who: 'WIS', oth: 'DSU' }, [-2, 14]), c = b({ kind: 'count' }, [7, 12]);
    return [m === 'DSU by 2 to WIS by 14' && c === '7–12', [m, c]];
  });
  T('1d. the trend line\'s two numbers (marPair): "WIS by 48.8 → 63.8", across level "DSU by 2.0 → WIS by 5.0"', () => {
    const p = fn(S, 'marPair'), a = [p(48.8, 63.8, 'WIS', 'DSU'), p(-2, 5, 'WIS', 'DSU'), p(0, 3, 'WIS', 'DSU')];
    return [JSON.stringify(a) === JSON.stringify(['WIS by 48.8 → 63.8', 'DSU by 2.0 → WIS by 5.0', 'level → WIS by 3.0']), a];
  });
  T('1e. the Spread tile\'s head and the scoring model\'s figure (ladOnTrack): "WIS by 31.5", "DSU by 2.0", "level"', () => {
    const o = fn(S, 'ladOnTrack'), a = [o({ have: 30, more: 1.5, kind: 'margin', who: 'WIS', oth: 'DSU' }), o({ have: 1, more: -3, kind: 'margin', who: 'WIS', oth: 'DSU' }), o({ have: 2, more: -2, kind: 'margin', who: 'WIS', oth: 'DSU' }), o({ have: 96, more: 42, kind: 'count' })];
    return [JSON.stringify(a) === JSON.stringify(['WIS by 31.5', 'DSU by 2.0', 'level', '138.0']), a];
  });
  T('1f. one minus wherever a line is shown (lnMinus): "WIS -30.5" → "WIS −30.5", "(-3.5)" → "(−3.5)"; a score "29-67", "Margin 1-5" and a date untouched', () => {
    const m = fn(S, 'lnMinus'), a = [m('WIS -30.5'), m('29-67 (-3.5)'), m('Margin 1-5'), m('2026-12-17'), m('Over 140.5')];
    return [JSON.stringify(a) === JSON.stringify(['WIS −30.5', '29-67 (−3.5)', 'Margin 1-5', '2026-12-17', 'Over 140.5']), a];
  });
}

// ── the live cards: a spread pick's line, and the case against a safer line ──
const NM = { a: ['DSU', 'Delaware State', 'Delaware State Hornets'], h: ['WIS', 'Wisconsin', 'Wisconsin Badgers'] };
const game = (x = {}) => ({ id: 41, sport: 'ncaam', season: 2027, seasonType: 'regular', status: 'inprogress', isClosed: false, awayTeamId: 7, homeTeamId: 8, period: 2, periodName: '2nd Half', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 30, homeTeamScore: 60,
  awayTeam: { id: 7, key: 'DSU', name: 'Hornets' }, homeTeam: { id: 8, key: 'WIS', name: 'Badgers' }, ...x });
const rec = () => ({ at: realNow() - 2 * 3600e3, ver: 'test', kind: 'pre', sport: 'ncaam', label: 'DSU @ WIS', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 's', winner: { team: 'WIS', win_probability: 99 }, projected_points: { away: 52, home: 86 }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] } });
const onScreen = (S, r, g) => Object.assign(S.cur, { sport: g.sport, key: `${g.sport}:${g.id}`, gameId: g.id, watch: { sport: g.sport, id: g.id }, game: g, data: r, preds: { pre: r, live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: realNow(), phase: 'done' });
{
  const S = load(['cur', 'settings', 'liveNumsHtml', 'againstTxt', 'ladSpread'], { settings: { minConf: 60, totalsHigh: true } });
  const r = rec(); onScreen(S, r, game());
  T('1g. a card\'s own projection (liveNumsHtml): "on track for WIS by 31.5 · likely WIS by …" — never "WIS +31.5"', () => {
    const h = String(fn(S, 'liveNumsHtml')({ kind: 'margin', who: 'WIS', oth: 'DSU', have: 30, more: 1.5, secs: 600, tot: 2400, ticks: true, haveTxt: 'WIS up 30', needTxt: 'must win by 31+', line: -30.5, spread: { s: 6 } })), t = txt(h);
    return [/on track for WIS by 31\.5\b/.test(t) && !/WIS \+31/.test(t) && !/ [+−]\d+ to [+−]\d+/.test(t), t];
  });
  T('1h. the case against a safer line names its main line with one minus: "Against the main line (WIS −30.5)", never "-30.5"', () => {
    const h = String(fn(S, 'againstTxt')({ market: 'Spread', pick: 'WIS -30.5', team: 'WIS', counts: 'score', promoted: true, alt_pick: 'WIS -24.5', alt_confidence: 80, confidence: 55, against: 'DSU\'s bench has scored late' }, false)), t = txt(h);
    return [/Against the main line \(WIS −30\.5\)/.test(t) && !/-30\.5/.test(t), t];
  });
  // the Spread tile's path: the margin's high and low in words (the labels in the chart too)
  const st2 = { settings: { minConf: 60, totalsHigh: true }, pjpath: { 'ncaam:41': { at: realNow(), t: [[600, 120], [900, 124], [1200, 128], [1500, 126]], m: [[600, 2], [900, -4], [1200, -12], [1500, -9]] } } }; // (the margin kept the away side's way: DSU up 2 at first, then WIS)
  const S2 = load(['cur', 'settings', 'ladSpread'], st2); const r2 = rec(); onScreen(S2, r2, game({ period: 2, timeRemainingMinutes: 14, timeRemainingSeconds: 0 }));
  T('1i. the Spread tile\'s path of the margin, across level: "high WIS by 39.9 … · low DSU by 2.0 … · now WIS by 39.9" (40.8 before 1.70.13: women\'s college learns each side\'s share by its points a possession, so a 30-point lead says less of the rest — glLearn; 43.6 before 1.70.5 (hoops): WIS up 30 with 14:00 left is garbage time — gtHoops slows the rest and gives the side behind part of it), the chart\'s own labels in the same words', () => {
    const P = fn(S2, 'ladSpread')(r2), h = P ? String(P.html) : '';
    return [/<svg class="ppc"/.test(h) && /high WIS by 39\.9 \([^)]*\) · low DSU by 2\.0 \([^)]*\) · now WIS by 39\.9/.test(txt(ppWords(h))) && />DSU by 2\.0<\/text>/.test(h) && !/(high|low) [+−]\d/.test(txt(ppWords(h))), txt(ppWords(h)).slice(0, 300)];
  });
}

// ════ 2. high / low / avg into the hover; the scoring model's line only when it says something ════
{
  const store = { settings: { minConf: 60 } };
  const S = load(['cur', 'pjSee', 'pjOf', 'pjTxt', 'liveNumsHtml'], store);
  Object.assign(S.cur, { key: 'nba:9', game: { status: 'inprogress', period: 2, timeRemainingMinutes: 5, awayTeamScore: 50, homeTeamScore: 48, awayTeam: { key: 'NYK' }, homeTeam: { key: 'BOS' } } });
  const N = (have, more, extra = {}) => ({ wk: 'nba:9|w|T|total|score|game', pj: 1, have, more, kind: 'count', secs: 1500, tot: 2880, ticks: true, haveTxt: 'h', needTxt: 'n', ...extra });
  const t0 = 1.8e12, see = fn(S, 'pjSee');
  T('2a. (the record) four looks of the total, as before: high 230, low 210, avg 220', () => { see(N(98, 122, { secs: 1500 }), t0); see(N(98, 140, { secs: 1495 }), t0 + 5000); see(N(100, 130, { secs: 1475 }), t0 + 25000); see(N(104, 106, { secs: 1450 }), t0 + 50000); const h = fn(S, 'pjOf')(N(0, 0)); return [!!h && h.hi === 230 && h.lo === 210 && h.n === 3, h]; });
  const raw = (() => { try { return String(fn(S, 'liveNumsHtml')(N(104, 106, { line: 215.5, dir: 'over' }))); } catch (e) { return `threw: ${e.message}`; } })();
  T('2b. a card\'s text: "on track for 210.0" and no "high · low · avg" beside it', () => [/on track for 210\.0/.test(txt(raw)) && !/\b(high|low|avg) \d/.test(txt(raw)), txt(raw)]);
  T('…they are in the number\'s own hover, in the same words: title "… high 230.0 · low 210.0 · avg 220.0 …", with the ticker\'s data-hi / -lo / -av on it', () => [/<b class="lp[^"]*" title="[^"]*high 230\.0 · low 210\.0 · avg 220\.0[^"]*" data-hi="230" data-lo="210" data-av="220">210\.0<\/b>/.test(raw) && !/class="pjr"/.test(raw), raw]);
  const M = (have, more, who, secs = 1500) => ({ wk: 'nba:9|w|T|spread|score|game', pj: 1, have, more, kind: 'margin', who, oth: who === 'BOS' ? 'NYK' : 'BOS', secs, tot: 2880, ticks: true, haveTxt: 'h', needTxt: 'n' });
  see(M(2, 4, 'BOS'), t0); see(M(1, 1, 'BOS', 1479), t0 + 21000); see(M(5, 3, 'BOS', 1458), t0 + 42000); see(M(-2, -4, 'NYK', 1437), t0 + 63000);
  T('2c. a margin\'s record in its hover in words, by whose it is: "high BOS by 8.0 · low BOS by 2.0 · avg BOS by 5.5"; the card says "on track for BOS by 8.0"', () => {
    const h = (() => { try { return String(fn(S, 'liveNumsHtml')(M(5, 3, 'BOS'))); } catch (e) { return `threw: ${e.message}`; } })(), p = fn(S, 'pjTxt')(M(5, 0, 'BOS'));
    return [p === 'high BOS by 8.0 · low BOS by 2.0 · avg BOS by 5.5' && /title="[^"]*high BOS by 8\.0 · low BOS by 2\.0 · avg BOS by 5\.5/.test(h) && /on track for BOS by 8\.0/.test(txt(h)) && !/\bhigh\b/.test(txt(h)), [p, txt(h)]];
  });
}
{
  const S = load(['cur', 'mdlLineHtml'], {});
  S.cur.key = 'ncaam:41';
  const on = { have: 38, more: 10.8, kind: 'margin', who: 'WIS', oth: 'DSU' }, n = { ticks: true, secs: 1100 }, ml = v => { try { return String(fn(S, 'mdlLineHtml')(n, on, v) || ''); } catch (e) { return `threw: ${e.message}`; } };
  const a = ml(51.3); // 2.5 from on track (48.8): not shown
  const b = ml(44.3); // 4.5 under: shown
  T('2d. "scoring model now" shows only 3+ points from the head\'s figure: 2.5 off (51.3 against WIS by 48.8) nothing; 4.5 under "scoring model now: WIS by 44.3 — 4.5 under on track", no bracket', () => [a === '' && txt(b) === 'scoring model now: WIS by 44.3 — 4.5 under on track' && !/\(the reading/.test(b), [txt(a), txt(b)]]);
  const c = ml(46.0), d = ml(46.5), e = ml(46.0), f = ml(45.7);
  T('2e. …and once shown, held while it is 2.5+ off (2.8 under: still there), gone under 2.5 (2.3), back only at 3 again (2.8: not yet; 3.1: back)', () => [txt(c) === 'scoring model now: WIS by 46.0 — 2.8 under on track' && d === '' && e === '' && txt(f) === 'scoring model now: WIS by 45.7 — 3.1 under on track', [txt(c), txt(d), txt(e), txt(f)]]);
  T('2f. both figures ride the clock: the model\'s margin a .lt of the head\'s seconds, the distance a .lt of kind "gap" that the ticker takes away under 2.5 (data-gh), keyed to this game\'s tile', () => [/scoring model now: <span class="lt" data-s="1100" data-h="38" data-m="7\.7\d*" data-k="margin" data-w="WIS" data-t="1"><b class="lp">WIS by 45\.7<\/b><\/span> — <span class="lt" data-s="1100" data-h="0" data-m="3\.1" data-k="gap" data-t="1" data-gh="2\.5" data-mk="ncaam:41\|m"><b class="lp pv">3\.1<\/b><\/span> under on track/.test(f), f]);
  const tot = (() => { try { S.cur.key = 'ncaam:42'; return String(fn(S, 'mdlLineHtml')(n, { have: 96, more: 42, kind: 'count' }, 141.5, 0.2) || ''); } catch (e2) { return `threw: ${e2.message}`; } })();
  T('2g. the Total tile\'s the same: 3.5 over "scoring model now: 141.5 — 3.5 over on track" (the part the clock doesn\'t run down — overtime\'s — held in the gap\'s base)', () => [txt(tot) === 'scoring model now: 141.5 — 3.5 over on track' && /data-h="0\.2" data-m="3\.3" data-k="gap"/.test(tot), [txt(tot), tot.slice(-400)]]);
}

// ════ the ticker: a margin's words, the hover's record, the model line taken away ════
{
  const log = [];
  const cls = tag => { const s = new Set(); return { contains: z => s.has(z), add: z => { s.add(z); }, remove: z => { s.delete(z); }, toggle: (z, f) => { const on = f === undefined ? !s.has(z) : !!f; if (on) s.add(z); else s.delete(z); return on; } }; };
  const node = (tag, ds) => { let ti = ''; return { classList: cls(tag), ...(ds ? { dataset: ds } : {}), set textContent(v) { log.push([tag, 't', v]); }, get title() { return ti; }, set title(v) { ti = v; log.push([tag, 'title', v]); }, hasAttribute: n => n === 'title' && ti !== '', removeAttribute: n => { if (n === 'title') ti = ''; } }; };
  const boxes = {};
  const line = (tag, ds0, { pj = null, md = false } = {}) => { const c = node(tag + '.lc'), p = node(tag + '.lp', pj), box = (boxes[tag] = { style: {} }); return { dataset: { t: '1', ...ds0 }, nextElementSibling: null, querySelector: q => (q === '.lc' ? c : q === '.lp' ? p : null), closest: q => (md && q === '.lmdl' ? box : null) }; };
  const els = [
    line('M', { s: '1080', h: '5', m: '3', k: 'margin', w: 'CLE' }), // CLE up 5, on track for CLE by 7.9 as the clock runs
    line('N', { s: '1080', h: '-5', m: '-3', k: 'margin', w: 'CLE' }), // the other way: BOS by 7.9
    line('P', { s: '1080', h: '18', m: '9' }, { pj: { hi: '28.5', lo: '25.5', av: '27' } }), // a count with its record on the number
    line('Q', { s: '1080', h: '0', m: '3.21', k: 'gap', gh: '2.5', mk: 'nba:77|m' }, { md: true }), // the model's distance: 3.21 → 3.20 in the 3 s, still shown
    line('R', { s: '1080', h: '0', m: '2.505', k: 'gap', gh: '2.5', mk: 'nba:77|t' }, { md: true }), // 2.505 → under 2.5 within the 3 s
  ];
  const body = { style: {}, scrollTop: 0, innerHTML: '', querySelector: () => null, querySelectorAll: q => (q === '.lt[data-t="1"]' ? els : []) };
  const root = { set innerHTML(v) {}, querySelector: q => (q === '.body' ? body : { innerHTML: '', addEventListener() {} }), addEventListener() {} };
  let X = null;
  try { X = load(['mount', 'tickLive', 'startTick', 'noteObs', 'cur', 'view', 'mdlLineHtml'], { settings: { minConf: 60 } }, { doc: { hidden: false, createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} }, body: { appendChild() {} }, addEventListener() {} } }); } catch (e) { X = null; }
  const g = { id: 77, sport: 'nba', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 18, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 48, awayTeam: { key: 'BOS' }, homeTeam: { key: 'CLE' } };
  const t0 = 1797400000000;
  let pre = '', post = '';
  try {
    X.mount(); X.view.open = true;
    Object.assign(X.cur, { sport: 'nba', key: 'nba:77', watch: { id: 77, sport: 'nba' }, game: { ...g }, gameAt: 0 });
    pre = has('mdlLineHtml') ? String(X.mdlLineHtml({ ticks: true, secs: 1080 }, { have: 96, more: 42, kind: 'count' }, 141.5) || '') : ''; // (the Total's line shown at 3.5 over: mdlShown on)
    X.noteObs({ ...g, timeRemainingSeconds: 10 }, t0, 'read'); X.noteObs(g, t0 + 10000, 'read');
    Date.now = () => t0 + 10000; X.startTick(); X.tickLive(); for (let t = 10050; t <= 13000; t += 50) { Date.now = () => t0 + t; X.tickLive(); }
    post = has('mdlLineHtml') ? String(X.mdlLineHtml({ ticks: true, secs: 1077 }, { have: 96, more: 42.7, kind: 'count' }, 141.5) || '') : ''; // 2.8 over: held only had the ticker not taken it away
  } catch (e) { log.push(['err', String(e && e.message)]); } finally { Date.now = realNow; }
  const last = tag => { const w = log.filter(x => x[0] === tag && x[1] === 't'); return w.length ? w[w.length - 1][2] : null; };
  T('3a. the ticker writes a margin in words as the clock runs: "CLE by 8.0" (CLE up 5), "BOS by 8.0" the other way — never "CLE +7.9" / "CLE −7.9"', () => [/^CLE by (7\.9|8\.0)$/.test(String(last('M.lp'))) && /^BOS by (7\.9|8\.0)$/.test(String(last('N.lp'))) && !log.some(x => /^(M|N)\.lp$/.test(x[0]) && /[+−]/.test(String(x[2]))), [last('M.lp'), last('N.lp'), log.filter(x => x[0] === 'err')]]);
  T('3b. …and a number\'s record widened as it runs into its hover (title), in the same words — "high 28.5 · low 25.5 · avg 27.0"', () => { const w = log.filter(x => x[0] === 'P.lp' && x[1] === 'title'); return [w.length >= 1 && /high 28\.5 · low 25\.5 · avg 27\.0/.test(w[w.length - 1][2]), w.slice(-1)]; });
  T('3c. the model\'s distance ticks down with the clock and the ticker takes the line away once it is under 2.5 (2.505 → 2.50 in 3 s: gone); one still 2.5+ off (3.21 → 3.20) stays', () => [boxes.R.style.display === 'none' && boxes.Q.style.display !== 'none' && /^2\.\d$/.test(String(last('R.lp'))) && /^3\.2$/.test(String(last('Q.lp'))), [boxes.R.style.display, boxes.Q.style.display, last('R.lp'), last('Q.lp')]]);
  T('…and the tile it took the line from says it again only past 3 (2.8 over just after: nothing; the hold reset with it)', () => [/scoring model now/.test(pre) && post === '', [txt(pre), txt(post)]]);
}

done();
