// 1.69.0 (L1) — the path chart from the start of the game. The user, Dec 17 2026, of 1.69.0 (i)'s path chart on the Total and Spread
//   tiles: "For the path chart id also like to see projections starting from the game and would go based off how the game has been going
//   so i can see a semi full high low if i was late to the game". The stretches this browser has no point of are worked out from Real's
//   minute-by-minute score (liveFr's frames; soccer's scorers' minutes), each moment priced as the tile's head would have said it then by
//   the newest reading made before it — off the draw, in tab memory only, drawn dashed and said so. The games below are made up in Real's
//   shapes.
// Run: node tests/v169l1_unit.js   (RP_FILE=<another copy of the script> runs it on that one: on the branch head before it, every check
//   but the guards fails)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
// (1.70.7 F11: the caption under the path chart says "high · low" alone — it said again what the chart draws; its full words, the moments,
//  the number now and what was worked out, are its hover title: ppWords puts them back where the caption was, so the checks read them)
const ppWords = h => String(h || '').replace(/(<\/svg>)<div class="dim" title="([^"]*)">[^<]*<\/div>/g, (m, s, t) => `${s}<div class="dim">${t.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')}</div>`);
const chart = h => (ppWords(h).match(/<div class="lw ppw[^]*?<\/svg><div class="dim">[^<]*<\/div><\/div>/) || [''])[0];
const NM = { a: ['SAC', 'Kings', 'Sacramento Kings'], h: ['OKC', 'Thunder', 'Oklahoma City Thunder'] };
const now = Date.now();
const game = (x = {}) => ({ id: 5, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, homeTeamId: 18, awayTeamId: 30, period: 3, periodName: '3', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 71, homeTeamScore: 71,
  awayTeam: { id: 30, sport: 'nba', key: 'SAC', name: 'Kings' }, homeTeam: { id: 18, sport: 'nba', key: 'OKC', name: 'Thunder' }, ...x });
const rec = (x = {}) => ({ at: now - 3 * 3600e3, ver: 'test', kind: 'pre', sport: 'nba', label: 'SAC @ OKC', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 's', winner: { team: 'OKC', win_probability: 60 }, projected_points: { away: 110, home: 112 }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] }, ...x });
// (made at halftime, 55-55, on track for 150-150: its numbers far from the pre-game reading's, so which one priced a moment shows)
const halfRec = () => rec({ at: now - 3600e3, kind: 'half', atHalf: true, frac: 0.5, fracRaw: 0.5, live: { away: 55, home: 55, period: 'Half', pnum: 3, clock: '12:00' }, pred: { ...rec().pred, projected_points: { away: 150, home: 150 } } });
const onScreen = (S, g, preds) => Object.assign(S.cur, { sport: g.sport, key: `${g.sport}:${g.id}`, gameId: g.id, watch: { sport: g.sport, id: g.id }, game: g, data: preds.half || preds.pre, preds: { pre: null, live: null, half: null, live2: null, ...preds }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' });
// Real's minute-by-minute score from the tip to 30:00 played (Q3 6:00): 8 points a minute in the first 6, slower to 55-55 at the half, 71-71 now
const totAt = m => Math.round(m <= 6 ? 8 * m : m <= 24 ? 48 + ((m - 6) * 62) / 18 : 110 + ((m - 24) * 32) / 6);
const frames = (to = 30) => Array.from({ length: to + 1 }, (_, m) => { const t = totAt(m), a = Math.floor(t / 2); return { x: m / 48, awayScore: a, homeScore: t - a }; });
const feed = (S, id = 5, to = 30) => { if (S.frSee) S.frSee(id, { stats: { differential: { scrubFrames: frames(to) } } }); };
// this browser's own points: the total and the away side's margin, a point every 20 s of game time over [from, to]
const seen = (from, to, v0 = 218, m0 = -1) => { const t = [], m = []; for (let x = from; x <= to; x += 20) { t.push([x, Math.round((v0 + ((x - from) / 360) * 5) * 10) / 10]); m.push([x, m0]); } return { at: now, t, m }; };
const NAMES = ['cur', 'settings', 'ladTot', 'ladSpread', 'ppPath', 'ppHtml', 'ppLoad', 'frSee', 'ppFillWhole', 'mbToggle'];
const tot = (S, r) => { try { return S.ladTot(r)?.html || ''; } catch { return ''; } };
const NOW_N = { have: 142, more: 83.2, secs: 1080 }; // (the number now as the tile has it: 142 so far, 18:00 of the game left)

// ── 1. a game joined at the half ──
{
  const st = { settings: { minConf: 60, totalsHigh: true }, pjpath: { 'nba:5': seen(1440, 1780) } };
  const S = load(NAMES, st), r = rec(), g = game(); onScreen(S, g, { pre: r }); feed(S);
  const h0 = tot(S, r), c0 = chart(h0);
  T('1. the first draw is as before — the worked-out stretch is priced off the draw, never inside it ("Since Q3 12:00", nothing dashed yet)', () => [/^Since Q3 12:00: /.test(txt(c0)) && !/class="ppf"/.test(c0) && typeof S.ppFillWhole === 'function', txt(c0)]);
  const st0 = JSON.stringify(st);
  if (S.ppFillWhole) S.ppFillWhole();
  const stored = JSON.stringify(st);
  const h1 = tot(S, r), c1 = chart(h1), w1 = txt(c1);
  T('…then a game joined at the half, with Real\'s frames from the tip, draws its path from the tip: "Since the tip (worked out from Real\'s score until Q3 12:00): …"', () => [/^Since the tip \(worked out from Real's score until Q3 12:00\): high /.test(w1), w1]);
  const P = S.ppPath ? S.ppPath('t', NOW_N, 'a', g, 'nba', 'nba:5') : null, F = (P || []).filter(p => p[2]), O = (P || []).filter(p => !p[2]);
  const obsMax = Math.max(...st.pjpath['nba:5'].t.map(p => p[1]), 142 + 83.2), fMax = F.length ? Math.max(...F.map(p => p[1])) : -Infinity, fMin = F.length ? Math.min(...F.map(p => p[1])) : Infinity;
  T('2. its high counts the worked-out part — the early pace (24-24 at Q1 6:00) on track for ~242, past anything this browser saw — and says so: "high 242.3 (Q1 6:00, worked out)"', () => [fMax > obsMax + 10 && new RegExp(`high ${fMax.toFixed(1)} \\(Q1 6:00, worked out\\)`).test(w1), [fMax, obsMax, w1]]);
  T('…its low is this browser\'s own 218.0 at Q3 12:00 (no "worked out" on it), the worked-out part counted: lowest of them ' + (Number.isFinite(fMin) ? fMin : '?'), () => [/low 218\.0 \(Q3 12:00\) · now 225\.\d$/.test(w1) && F.length > 0 && fMin > 218, w1]);
  T('…a worked-out point a minute of Real\'s frames from the tip (0:00 to 23:00 played), each priced by the pre-game reading: 0-0 at the tip is its own 222.0', () => [F.length === 24 && F[0][0] === 0 && F[0][1] === 222 && F[F.length - 1][0] === 1380, F.map(p => p.join(':')).join(' ')]);
  T('3. this browser\'s own points win: every one kept as stored, none worked out within 60 s of one', () => { const S0 = st.pjpath['nba:5'].t; return [F.length > 0 && O.length === S0.length + 1 && S0.every(p => O.some(q => q[0] === p[0] && q[1] === p[1])) && F.every(f => O.every(o => Math.abs(o[0] - f[0]) >= 60)), O.length]; });
  T('4. drawn distinctly: the worked-out stretch a dashed polyline of its own (.ppf, the chart\'s colours — CSS), this browser\'s path solid, the worked-out high hollow (.pdf); the title says what the dashes are', () => [/<polyline class="ppf" points=/.test(c1) && /<polyline points=/.test(c1) && /<circle class="pd pdf"/.test(c1) && /the dashed stretch is worked out from Real's own score/.test(c1) && /\.ppc \.ppf \{[^}]*stroke-dasharray/.test(SRC), c1.slice(0, 260)]);
  T('5. nothing new is stored: pricing the worked-out moments writes nothing (pjpath stays this browser\'s own path, no key of its own)', () => [st0 === stored && JSON.stringify(st.pjpath['nba:5']) === JSON.stringify(seen(1440, 1780)) && F.length > 0 && !Object.keys(st).some(k => /fill/i.test(k)), Object.keys(st)]);
  const sp = (() => { try { return S.ladSpread(r)?.html || ''; } catch { return ''; } })(), cs = txt(chart(sp));
  T('…the Spread tile\'s margin too, from its side, from the tip', () => [/^Since the tip \(worked out from Real's score until Q3 12:00\): high /.test(cs) && /<polyline class="ppf"/.test(chart(sp)), cs]);
  T('…a ★ line still puts the whole chart inside .nolog', () => { r.pred.team_picks.push({ market: 'Total Points', pick: 'Under 240.5', team: 'game', counts: 'score', confidence: 70, reason: 'r', against: 'a' }); try { S.mbToggle(r.at, 'T1'); } catch { /* a copy without it */ } const c = chart(tot(S, r)); return [/^<div class="lw ppw nolog"/.test(c) && /★ U 240\.5/.test(c) && /class="ppf"/.test(c), c.slice(0, 120)]; });
}

// ── 3b. a gap this browser missed (the tab away) ──
{
  const pj = seen(1440, 1560), pj2 = seen(1700, 1780, 221); pj.t.push(...pj2.t); pj.m.push(...pj2.m);
  const st = { settings: { minConf: 60, totalsHigh: true }, pjpath: { 'nba:5': pj } };
  const S = load(NAMES, st), r = rec(), g = game(); onScreen(S, g, { pre: r }); feed(S);
  tot(S, r); if (S.ppFillWhole) S.ppFillWhole();
  const w = txt(chart(tot(S, r))), P = S.ppPath ? S.ppPath('t', NOW_N, 'a', g, 'nba', 'nba:5') : null, F = (P || []).filter(p => p[2] && p[0] > 1440);
  T('3b. the tab away from Q3 10:00 to Q3 7:40: the one minute of Real\'s frames 60 s clear of this browser\'s points (27:00 played) worked out there, and said', () => [F.length === 1 && F[0][0] === 1620 && /\(worked out from Real's score until Q3 12:00, and from Q3 10:00 to Q3 7:40\)/.test(w), [F, w]]);
}

// ── 6. which reading prices a moment ──
{
  const st = { settings: { minConf: 60, totalsHigh: true }, pjpath: { 'nba:5': seen(1700, 1780, 300, 0) } };
  const S = load(NAMES, st), r = rec(), hr = halfRec(), g = game(); onScreen(S, g, { pre: r, half: hr }); feed(S);
  tot(S, hr); if (S.ppFillWhole) S.ppFillWhole();
  const P = S.ppPath ? S.ppPath('t', { have: 142, more: 160, secs: 1080 }, 'a', g, 'nba', 'nba:5') : null, F = (P || []).filter(p => p[2]);
  const pre = F.filter(p => p[0] < 1440), half = F.filter(p => p[0] >= 1440);
  T('6. a reading made at the half prices only the moments after its own: the 1st half by the pre-game reading (~222–242), 24:00–27:00 played by the halftime one (~300)', () => [pre.length === 24 && pre.every(p => p[1] < 260) && half.length === 4 && half.every(p => p[1] > 280), F.map(p => p.join(':')).join(' ')]);
  const S2 = load(NAMES, { settings: { minConf: 60, totalsHigh: true }, pjpath: { 'nba:5': seen(1700, 1780, 300, 0) } }); onScreen(S2, g, { half: halfRec() }); feed(S2);
  tot(S2, halfRec()); if (S2.ppFillWhole) S2.ppFillWhole();
  const P2 = S2.ppPath ? S2.ppPath('t', { have: 142, more: 160, secs: 1080 }, 'a', g, 'nba', 'nba:5') : null, F2 = (P2 || []).filter(p => p[2]), w2 = txt(chart(tot(S2, halfRec())));
  T('…with no reading before the half, nothing is worked out before it — the script\'s own model never stands in for one: "Since Q3 12:00 (worked out from Real\'s score until Q3 7:40)"', () => [F2.length === 4 && F2.every(p => p[0] >= 1440) && /^Since Q3 12:00 \(worked out from Real's score until Q3 7:40\): /.test(w2), [F2, w2]]);
}

// ── 7. no frames ──
{
  const mk = fr => { const st = { settings: { minConf: 60, totalsHigh: true }, pjpath: { 'nba:5': seen(1440, 1780) } }; const S = load(NAMES, st), r = rec(); onScreen(S, game(), { pre: r }); if (fr) fr(S); tot(S, r); if (S.ppFillWhole) S.ppFillWhole(); return chart(tot(S, r)); };
  const none = mk(null), other = mk(S => feed(S, 99));
  T('7. (guard) no frames: the chart is as 1.69.0 (i) drew it — "Since Q3 12:00: high 225.3 (Q3 6:00) · low 218.0 (Q3 12:00) · now 225.3", nothing dashed', () => [txt(none) === 'Since Q3 12:00: high 225.3 (Q3 6:00) · low 218.0 (Q3 12:00) · now 225.3' && !/ppf|worked out/.test(none), txt(none)]);
  T('…(guard) another game\'s frames change nothing on this one', () => [other === none, txt(other)]);
}

// ── 8. the other clocked sports ──
{
  const hg = { id: 7, sport: 'nhl', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, homeTeamId: 2, awayTeamId: 1, period: 3, periodName: '3', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 2, awayTeam: { id: 1, key: 'NYR', name: 'Rangers' }, homeTeam: { id: 2, key: 'NJD', name: 'Devils' } };
  const hr = rec({ sport: 'nhl', label: 'NYR @ NJD', names: { a: ['NYR', 'Rangers'], h: ['NJD', 'Devils'] }, pred: { ...rec().pred, winner: { team: 'NJD', win_probability: 55 }, projected_points: { away: 2.8, home: 3.1 } } });
  const st = { settings: { minConf: 60, totalsHigh: true }, pjpath: { 'nhl:7': { at: now, t: [[2400, 6.1], [2440, 6.0], [2480, 6.0], [2520, 5.9], [2580, 5.9], [2600, 5.9]], m: [[2400, 0.9], [2600, 0.9]] } } };
  const S = load(NAMES, st); onScreen(S, hg, { pre: hr });
  const fr = Array.from({ length: 51 }, (_, m) => ({ x: m / 60, awayScore: m >= 8 ? (m >= 25 ? (m >= 44 ? 3 : 2) : 1) : 0, homeScore: m >= 15 ? (m >= 38 ? 2 : 1) : 0 }));
  if (S.frSee) S.frSee(7, { stats: { momentum: { scrubFrames: fr } } });
  tot(S, hr); if (S.ppFillWhole) S.ppFillWhole();
  const w = txt(chart(tot(S, hr)));
  T('8. the NHL from Real\'s momentum frames, the tab away since P3 16:40 too: "Since the puck drop (worked out from Real\'s score until P3 20:00, and from P3 16:40 to now)"', () => [/^Since the puck drop \(worked out from Real's score until P3 20:00, and from P3 16:40 to now\): /.test(w), w]);
  const sg = { id: 9, sport: 'soccer', season: 2027, status: 'inprogress', isClosed: false, homeTeamId: 4, awayTeamId: 3, period: 2, periodName: '2', timeRemainingMinutes: 70, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 2, awayTeam: { id: 3, key: 'LEE', name: 'Leeds' }, homeTeam: { id: 4, key: 'LIV', name: 'Liverpool' } };
  const sr = rec({ sport: 'soccer', label: 'LEE @ LIV', names: { a: ['LEE', 'Leeds'], h: ['LIV', 'Liverpool'] }, pred: { ...rec().pred, winner: { team: 'LIV', win_probability: 60 }, projected_points: { away: 1.0, home: 1.9 } } });
  const S2 = load(NAMES, { settings: { minConf: 60, totalsHigh: true }, pjpath: { 'soccer:9': { at: now, t: [[3900, 3.6], [3960, 3.6], [4020, 3.6], [4080, 3.6], [4140, 3.6]], m: [[3900, -1.1], [4140, -1.1]] } } }); onScreen(S2, sg, { pre: sr });
  if (S2.frSee) S2.frSee(9, { metadata: { scorers: { goals: { away: [{ minutes: ["45'+2"] }], home: [{ minutes: ["12'"] }, { minutes: ["58'"] }] } } } });
  tot(S2, sr); if (S2.ppFillWhole) S2.ppFillWhole();
  const w2 = txt(chart(tot(S2, sr)));
  T('…soccer from Real\'s scorers\' minutes (every goal of the score listed): "Since kick-off (worked out from Real\'s score until …)"', () => [/^Since kick-off \(worked out from Real's score until \d+'\): /.test(w2), w2]);
}
T('9. nothing of it is sent or kept: the worked-out points live in tab memory (ppFillMem) and are priced with the reading\'s own numbers only (noNote / noCs, nhlQuiet, no box — the NHL\'s own pull walk kept, as the head prices it: the review of L1)', () => { const b = (SRC.match(/function ppFillPrice\([^]*?\n  }\n/) || [''])[0]; return [/noNote: true, noCs: true/.test(b) && !/noEn: true/.test(b) && /nhlQuiet\(/.test(b) && /boxNow: true/.test(b) && !/\b(?:gs|GM_setValue|askClaude|edgeSend|realGet|note)\(/.test((SRC.match(/\/\* 1\.69\.0 \(L1\)[^]*?const ppFillTip/) || [''])[0]), b.length]; });
done();
