// 1.84.16 — the exit moved: a named line stays the line until it breaks. The owner, Dec 25 2026, "Yes to all eight": 1. "Drop 'past its
//   likely range', keep 85 %"; 2. "Totals at 75-84 % shown as 'about 4 in 5'". Before it, the Total tile's named line changed about 44 times
//   a recorded NBA game a side and was the same line four minutes later 14 times in 100; a total at 85% inside its likely range was no pick;
//   and a total at 79% stood under "Wait for the drop" for a line that seldom came.
//   §1 the rule (ladHold, lhFloor) · §2 why a line left (ladBecause, ladOutTxt) · §3 the tiles · §4 the range is words, no gate, and an old
//   reading is counted as it was shown · §5 the second tier · §6 what a reading saves. Games made up in Real's shapes; nothing leaves the machine.
// Run: node tests/v202_line_unit.js   (RP_FILE=<another copy of the script>: on 1.84.11 the checks fail)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const has = n => new RegExp(`(?:(?:async )?function\\*?\\s+${n}\\b|(?:const|let|var)\\s+${n}\\b|[,{]\\s*${n}\\s*=)`).test(SRC);
const load = (names, st = {}, o = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), st, { ...o, file: FILE });
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[0] ? undefined : r[1]); };

// ── §1 the rule ──
{
  const S = load(['ladHold', 'ladHoldMem', 'lhFloor']);
  let pcs = {}, ends = {}; const F = S.lhFloor ? S.lhFloor(85, 'T') : NaN;
  const o = { pc: k => pcs[k] ?? null, end: k => ends[k] || null, B: 85, F, top: 97 }, first = () => { for (let k = 200; k < 260; k++) if ((pcs[k] ?? 0) >= 85) return k; return null; };
  let t = 1e12; const at = (p, dt = 5000, more = {}) => { pcs = p; return S.ladHold('nba:1|tU', first(), { ...o, ...more }, t += dt); };
  T('1a. a named line breaks 20 points under a total\'s bar (65 at 85), 10 under a spread\'s (60 at 70, 50 at 60), never under 45', () => [F === 65 && S.lhFloor(70, 'S') === 60 && S.lhFloor(60, 'S') === 50 && S.lhFloor(52, 'S') === 45 && S.lhFloor(50, 'S') === 45, [F, S.lhFloor && S.lhFloor(70, 'S')]]);
  T('1b. named at 86%, then 84, 79, 71 and 65%: the same line every time, nothing said, its chance when named kept', () => { const L = [at({ 220: 84, 221: 86, 222: 88 }), ...[84, 79, 71, 65].map(p => at({ 221: p, 225: 86 }))]; return [L.every(x => x.k === 221 && !x.out && x.c0 === 86), L]; });
  T('1c. at 64% it is broken: the first line at the bar is named, the old one said with its chance', () => { const x = at({ 221: 64, 227: 86 }); return [x.k === 227 && x.out && x.out.k === 221 && x.out.pc === 64 && !x.out.why, x]; });
  T('1d. …for two minutes, then no more', () => { const a = at({ 227: 88, 221: 90 }, 100000), b = at({ 227: 88, 221: 90 }, 30000); return [a.k === 227 && !!a.out && b.k === 227 && !b.out, [a, b]]; });
  T('1e. at 97% a line is as good as in: the next one is named and that is said', () => { const x = at({ 222: 87, 227: 97 }); return [x.k === 222 && x.out && x.out.k === 227 && x.out.why === 'in', x]; });
  T('1f. …but never for itself: the only line at the bar stays at 99%', () => { const a = at({ 222: 99 }), b = at({ 222: 99 }); return [a.k === 222 && b.k === 222, [a, b]]; });
  T('1f2. a line with no ceiling (a spread) stays at 99%, another at the bar or not', () => { const y = { pc: k => (k === 5 ? 99 : 62), B: 60, F: 50 }; S.ladHold('nba:3|sh', 5, y, t); const x = S.ladHold('nba:3|sh', 9, y, t += 5000); return [x.k === 5 && !x.out, x]; });
  T('1g. a line the score settled: said won (or lost), the next named', () => { ends = { 222: 'won' }; const x = at({ 230: 86 }); ends = {}; return [x.k === 230 && x.out && x.out.k === 222 && x.out.why === 'won', x]; });
  T('1h. nothing at the bar any more and the line broken: no line named, the break said', () => { const x = at({ 230: 40 }); return [x.k === null && x.out && x.out.k === 230 && x.out.pc === 40, x]; });
  T('1i. a line the Winner tile holds now leaves the Spread tile and says so', () => { const y = { pc: k => 72, B: 60, F: 45 }; S.ladHold('nba:1|sh', 5, y, t); const x = S.ladHold('nba:1|sh', 4, { ...y, why: k => (k === 5 ? 'wl' : null) }, t += 5000); return [x.k === 4 && x.out && x.out.why === 'wl', x]; });
  T('1j. the bar moved in ⚙: named afresh, nothing said', () => { S.ladHold('nba:2|tU', 210, { pc: () => 82, B: 80, F: 60 }, t); const x = S.ladHold('nba:2|tU', 214, { pc: k => (k === 210 ? 40 : 86), B: 85, F: 65 }, t += 5000); return [x.k === 214 && !x.out, x]; });
}

// ── §2 why, in a few words ──
{
  const S = load(['ladBecause', 'ladOutTxt']); const sn = (a, h, s, r = 1, n = 'Pre-game') => ({ a, h, s, r, n }), B = (...x) => S.ladBecause(...x);
  T('2a. one side\'s run: "after a 14-2 run"', () => { const r = B(sn(80, 82, 1800), sn(94, 84, 1950), 'nba', { over: false }); return [r === ' after a 14-2 run', r]; });
  T('2b. …"an 11-3 run"', () => { const r = B(sn(80, 82, 1800), sn(83, 93, 1950), 'nba', {}); return [r === ' after an 11-3 run', r]; });
  T('2c. both sides scoring: "after 21 points in 3 minutes"', () => { const r = B(sn(80, 82, 1800), sn(91, 92, 1980), 'nba', {}); return [r === ' after 21 points in 3 minutes', r]; });
  T('2d. an Over: "after only 4 points in 3 minutes", "after 4 minutes with no point"', () => { const r = [B(sn(80, 82, 1800), sn(82, 84, 1980), 'nba', { over: true }), B(sn(80, 82, 1800), sn(80, 82, 2040), 'nba', { over: true })]; return [r[0] === ' after only 4 points in 3 minutes' && r[1] === ' after 4 minutes with no point', r]; });
  T('2e. goals and runs by their own names', () => { const r = [B(sn(1, 0, 600), sn(1, 1, 900), 'nhl', {}), B(sn(0, 0, 600), sn(2, 0, 1200), 'soccer', {}), B(sn(1, 2, null), sn(3, 3, null), 'mlb', {})]; return [r[0] === ' after a goal in 5 minutes' && r[1] === ' after 2 goals in 10 minutes' && r[2] === ' after 3 runs', r]; });
  T('2f. a spread says what the other side did: "after a 12-3 run", "after 4 points by OKC"', () => { const r = [B(sn(80, 82, 1800), sn(92, 85, 1950), 'nba', { sd: 'h', oth: 'OKC' }), B(sn(80, 82, 1800), sn(84, 82, 1830), 'nba', { sd: 'h', oth: 'OKC' }), B(sn(80, 82, 1800), sn(80, 86, 1830), 'nba', { sd: 'h', oth: 'OKC' })]; return [r[0] === ' after a 12-3 run' && r[1] === ' after 4 points by OKC' && r[2] === '', r]; });
  T('2g. a new reading moved it: "after the halftime reading"; a score taken back is said', () => { const r = [B(sn(80, 82, 1800), sn(80, 82, 1800, 2, 'Halftime'), 'nba', {}), B(sn(1, 1, 1800), sn(1, 0, 1810), 'nhl', {})]; return [r[0] === ' after the halftime reading' && r[1] === ' after a score was taken back', r]; });
  T('2h. the note: "Under 254.5 no longer likely: 48% after a 14-2 run"; at an even chance or better "no longer the line"', () => { const h = S.ladOutTxt('Under 254.5', { k: 254, pc: 48, why: null }, ' after a 14-2 run'), r = txt(h), q = txt(S.ladOutTxt('Under 254.5', { k: 254, pc: 63, why: null }, '')); return [r === 'Under 254.5 no longer likely: 48% after a 14-2 run' && q === 'Under 254.5 no longer the line: 63%', [r, q]]; });
  T('2i. never "lost" for a line that broke, and nothing red', () => { const h = S.ladOutTxt('Under 254.5', { k: 254, pc: 41, why: null }, ' after a 14-2 run'); return [!/lost|class="(?:loss|g-[a-f]|miss)"/.test(h), h]; });
}

// ── §3 the tiles ──
const NM = { a: ['DSU', 'Delaware St', 'Delaware State Hornets'], h: ['WIS', 'Wisconsin', 'Wisconsin Badgers'] };
const gameAt = (per, m, s, a, h, more = {}) => ({ id: 77, sport: 'ncaaw', season: 2027, status: 'inprogress', isClosed: false, awayTeamId: 2169, homeTeamId: 275, period: per, periodName: String(per), timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h,
  awayTeam: { id: 2169, sport: 'ncaaw', key: 'DSU', name: 'Delaware St' }, homeTeam: { id: 275, sport: 'ncaaw', key: 'WIS', name: 'Wisconsin' }, ...more });
const recOf = (picks = [], more = {}) => ({ at: Date.now() - 2 * 3600e3, ver: 'test', kind: 'pre', sport: 'ncaaw', label: 'DSU @ WIS', names: NM, frac: 1, fracRaw: 1, bar: 60, tb: 85, live: null,
  pred: { summary: 's', winner: { team: 'WIS', win_probability: 70 }, projected_points: { away: 62, home: 68 }, team_picks: picks, player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] }, ...more });
const put = (S, r, g) => Object.assign(S.cur, { sport: 'ncaaw', key: 'ncaaw:77', gameId: 77, watch: { sport: 'ncaaw', id: 77 }, game: g, data: r, preds: { pre: r, live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' });
{
  const S = load(['cur', 'settings', 'ladTot', 'ladSpread', 'ladHoldMem', 'glide'], { settings: { minConf: 60, totalsHigh: true } }), r = recOf();
  const see = (g, k = 'ladTot') => { put(S, r, g); const h = S[k](r)?.html || ''; return { h, t: txt(h) }; }, un = t => { const m = [...t.matchAll(/Under (\d+\.5) (\d+)% (?!after)/g)]; return m.length ? m[m.length - 1] : null; };
  const a = see(gameAt(3, 5, 0, 38, 42)), u0 = un(a.t);
  T('3a. the Total tile names an Under past the 85% bar', () => [u0 && +u0[2] >= 85, a.t.slice(0, 400)]);
  const b = see(gameAt(3, 4, 0, 40, 47)), u1 = un(b.t);
  T('3b. seven points later it is the same line, under the bar now, and says what it was named at: "still the line — 86% when named"', () => [u0 && u1 && u1[1] === u0[1] && +u1[2] < 85 && +u1[2] >= 65 && new RegExp(`still the line — ${u0[2]}% when named`).test(b.t) && !/no longer/.test(b.t), b.t.slice(0, 500)]);
  if (S.ladHoldMem) S.ladHoldMem.clear(); see(gameAt(3, 5, 0, 38, 42)); const c = see(gameAt(3, 2, 30, 52, 44)), u2 = un(c.t);
  T('3c. a 14-2 run instead and it breaks: another Under is named, and the tile says once why', () => [u0 && u2 && u2[1] !== u0[1] && +u2[2] >= 85 && new RegExp(`Under ${u0[1].replace('.', '\\.')} no longer (?:likely|the line): \\d+% after a 14-2 run`).test(c.t) && !/moved out/.test(c.t), c.t.slice(0, 600)]);
  const s0 = see(gameAt(3, 5, 0, 38, 42), 'ladSpread'), s1 = see(gameAt(3, 4, 40, 40, 42), 'ladSpread'), ln = t => /WIS ([−+][\d.]+) (\d+)% ← (?:the|the first) line at your 60% bar now/.exec(t) || /WIS ([−+][\d.]+) (\d+)% still the line/.exec(t);
  T('3d. the Spread tile keeps its line the same way: a basket later the same spread, "still the line — N% when named" under the bar', () => { const x = ln(s0.t), y = ln(s1.t); return [x && y && x[1] === y[1] && +y[2] < 60 && /still the line — \d+% when named/.test(s1.t), [s0.t.slice(0, 300), s1.t.slice(0, 300)]]; });
}

// ── §4 the likely range is words, no gate ──
{
  const N = ['cur', 'settings', 'rangeRule', 'asShown', 'lineBar', 'clearNow', 'rangeCheck', 'sorted', 'lbBuild', 'totBar', 'tagBets', 'scalpHtml', 'tierHtml', '~scalpSum', '~tierItems', 'scalpCallHtml', 'topPicks', 'predHtml', 'view', 'liveOf', 'numsBand', 'trackPick', 'multiLegs', 'scalpOf', 'picksSys'];
  const S = load(N, { settings: { minConf: 60, totalsHigh: true } });
  const tot = (pick, c, more = {}) => ({ market: 'Total Points', pick, team: 'game', counts: 'score', confidence: c, alt_pick: '', alt_confidence: 0, reason: 'r', against: 'a', ...more });
  const t = tot('Under 140.5', 87, { in_range: [118, 143] }), old = recOf([t]), now = recOf([{ ...t }], { nr: 1 });
  S.tagBets(old.pred, NM, 'ncaaw'); S.tagBets(now.pred, NM, 'ncaaw');
  T('4a. a total at 87% inside its likely range is a pick (its bar: 85)', () => [S.lineBar(now.pred.team_picks[0], false, 60) === 85 && S.sorted(now.pred.team_picks, 60).show.length === 1, S.lineBar(now.pred.team_picks[0], false, 60)]);
  T('4b. a reading made before this is counted as it was shown: inside its range it was no pick', () => [S.asShown(old, () => S.rangeRule() && S.sorted(old.pred.team_picks, 60).show.length === 0) && S.asShown(now, () => !S.rangeRule() && S.sorted(now.pred.team_picks, 60).show.length === 1), S.asShown(old, () => S.sorted(old.pred.team_picks, 60).show.length)]);
  T('4c. the reading\'s own check stands as it was (the review is handed its marks and its safer line, so not one word to Claude moves): a line at 85%+ inside its range is marked, and is the pick all the same', () => { const p = { team_picks: [tot('Under 140.5', 87)] }; S.tagBets(p, NM, 'ncaaw'); const o = S.rangeCheck(p, 60, () => [118, 143], () => 91, () => false), x = p.team_picks[0]; return [o.inside === 1 && o.made === 1 && Array.isArray(x.in_range) && x.alt_pick === 'Under 143.5' && S.lineBar(x, false, 60) === 85, x]; });
  T('4d. a safer line at 85%+ inside its range is a pick too: its mark is words', () => { const x = { ...tot('Under 135.5', 80), alt_pick: 'Under 138.5', alt_confidence: 86, in_range: [118, 143], alt_in_range: [118, 143] }; S.tagBets({ team_picks: [x] }, NM, 'ncaaw'); return [S.lineBar(x, true, 60) === 85 && S.sorted([x], 60).show.length === 1, x]; });

  // ── §5 the second tier ──
  const g = gameAt(3, 5, 0, 38, 42), pick = c => { for (let k = 100; k < 180; k++) { const row = tot(`Under ${k}.5`, 60); S.tagBets({ team_picks: [row] }, NM, 'ncaaw'); const st = S.trackPick(row, false, now, g, []); if (st && Math.round(st.p * 100) >= c) return `Under ${k}.5`; } return ''; };
  put(S, now, g); const P79 = pick(79), P68 = pick(67);
  const r5 = recOf([tot(P79, 79), { ...tot(P68, 67), market: '2nd Half Total', pick: 'Under 80.5' }, { market: 'Moneyline', pick: 'WIS', team: 'WIS', counts: 'score', confidence: 72, alt_pick: '', alt_confidence: 0, reason: 'r', against: 'a' }], { nr: 1 }); S.tagBets(r5.pred, NM, 'ncaaw');
  put(S, r5, g); S.view.tab = 'team'; S.view.userTab = true; let h = ''; try { h = S.predHtml(); } catch (e) { h = `threw ${e && e.stack}`; }
  const tier = (/<div class="watch tier">[^]*?<div class="wrow">[^]*?<\/div>(?=<\/div>)/.exec(h) || [''])[0];
  T('5a. a total at 79% stands under "About 4 in 5", with its chance now and the words that it is no pick', () => [new RegExp(`About 4 in 5 · 1 total .*Not picks: a total is a pick at 85%.*${P79.replace('.', '\\.')} (7[5-9]|8[0-4])% now`).test(txt(tier)), txt(tier) || txt(h).slice(0, 500)]);
  T('5b. …it waits for nothing: no "wait" in its box, not under "Wait for the drop", not in the strip', () => { const w = (S.scalpSum || []).map(x => x.pk); return [tier && !/wait/i.test(txt(tier)) && !w.includes(P79) && !txt(S.scalpCallHtml()).includes(P79), [txt(tier), w]]; });
  T('5c. …it is no pick: in no card, no Top pick, no games-list leg', () => { const B = S.lbBuild(false); const tp = S.topPicks ? JSON.stringify(S.topPicks(r5) || []) : ''; let ml = ''; try { ml = JSON.stringify(S.multiLegs(r5) || []); } catch { ml = ''; } return [tier && !B.show.some(x => x.t.pick === P79) && !tp.includes(P79) && !ml.includes(P79), [B.show.map(x => x.t.pick), ml.slice(0, 200)]]; });
  T('5d. it stands right under the picks: after the Live list, before "Wait for the drop" (when anything waits)', () => { const i = h.indexOf('class="watch tier"'), j = h.indexOf('class="watch scalp'), k = h.lastIndexOf('class="row', i); return [i > 0 && k > 0 && (j < 0 || j > i), [k, i, j]]; });
  T('5e. its row carries the ☆ a card has, and no line to wait for, no price', () => [/class="mbc/.test(tier) && !/85%\+ at|\$|odds/i.test(txt(tier)), tier.slice(0, 400)]);
}

// ── §6 what a new reading saves, and that another tab or a later version counts it by its own rule ──
(async () => {
  const id = 991, sp = 'nba', A = { id: 1, key: 'AWY', name: 'Aways' }, H = { id: 2, key: 'HOM', name: 'Homes' };
  const light = { id, sport: sp, season: 2027, seasonType: 'regular', awayTeamId: 1, homeTeamId: 2, awayTeam: A, homeTeam: H, dateTime: new Date(Date.now() + 20 * 60000).toISOString(), status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0 };
  const f = async url => { const p = new URL(url).pathname; let body = {}; if (/\/light$/.test(p)) body = { game: { ...light } }; else if (/\/stats$/.test(p)) body = { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } }; else if (/\/players$/.test(p)) body = { players: [] }; else if (/^\/teams\/\d+\/sport\/\w+$/.test(p)) body = { team: +p.split('/')[2] === 1 ? A : H }; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
  const st = { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, deep: false, sgp: false, alerts: false, lateNews: false, together: false, learnAuto: false } };
  const pk = (market, pick, team, c) => ({ market, pick, team, counts: 'score', confidence: c, projection: 224, alt_pick: '', alt_confidence: 0, reason: 'PACE & EFFICIENCY: x', against: 'y', risk: 'PACE & EFFICIENCY: z', risk_clear: 70, still_open: true });
  const R = load(['run', 'cur', 'view', 'wrappedFetch', 'shownRng'], st, { saver: true, fetch: f, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))),
    claude: b => (/turn a finished game reading into picks/.test(String(b.system)) ? { team_picks: [pk('Total Points', 'Under 240.5', 'game', 88), pk('Moneyline', 'HOM', 'HOM', 64)], player_props: [] }
      : { summary: 's', winner: { team: 'HOM', win_probability: 64 }, projected_points: { away: 109, home: 115 }, period_points: [], team_stats: [], market_reads: [], player_projections: [], key_factors: ['PACE & EFFICIENCY: x'], risks: ['PACE & EFFICIENCY: y'], poll_picks: [] }) });
  await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  Object.assign(R.cur, { key: `${sp}:${id}`, gameId: id, sport: sp, watch: { id, sport: sp }, preds: { pre: null, live: null, half: null, live2: null } }); R.view.open = true;
  await R.run(false); for (let i = 0; i < 400 && R.cur.phase === 'busy'; i++) await new Promise(r => setTimeout(r, 10));
  const s = st[`pred:${sp}:${id}`];
  T('6a. a reading made now carries `nr: 1` beside its totals bar (made without the range rule)', () => [s && s.nr === 1 && s.tb === 85, s && [s.nr, s.tb]]);
  T('6b. …so a recount never applies the old rule to it, and does to one without it', () => [R.shownRng(s) === false && R.shownRng({ ...s, nr: undefined }) === true && R.shownRng({ ver: '1.56.0' }) === false, null]);
  done();
})();
