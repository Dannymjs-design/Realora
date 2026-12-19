// 1.70.1 (w3) — CHI @ OTT (the NHL, Dec 18 2026, Real's game 2026020560, final 5-1) watched on 1.70.0 through the panel and a games list
// (UMBC @ MD and CHI @ OTT), and what the watch found on screen:
//   1  the panel's own "Both Teams to Score · Yes" said its main risk was "a closer game than projected — a late run, a cold spell (the
//      reading has the margin at 5.6)": 5.6 is the game's total (genLines' projection for it), and what beats it is a shutout (dataRisk)
//   2  the Projections tab's "The reading's own chances" said "overtime · No 100%" in its Now column at 4-1 with 1:42 left — an open
//      question, said at 100% (the column's cell: LIVE_P_MAX, as every live chance)
//   3  the Winner tile's "who's pushing now": "The last 10 min: [Real's momentum line] shots CHI 4 – OTT 4" — the line covers the last 20
//      minutes, and with no side named on top nothing said which side is which (pushHtml)
//   4  the games list: "⚠ Leans on one outcome: CHI @ OTT: its 2 legs all need goals — … they tend to win or lose as one" under a combo
//      whose "Both Teams to Score · Yes" was already "✓ in now" (mxLeanTxt)
//   5  the 🔧 report's AT A GLANCE: "the most often: … [An outside clock was turned off for this session] ×1 · [An outside clock was turned
//      off for this session] ×1" — one kind with two details listed twice (dgGlance)
// Made-up readings and games in Real's shapes. Display only: no request, no Claude call, nothing new to Claude, the review, the learners
// or Edge.
//   node tests/v1701w3_unit.js   (RP_FILE=<another copy of the script> runs it on that copy: on 0105315 the five findings' checks fail
//   and "(guard)" ones but the plain question's hold; on 2b09dae — the first build of these fixes — the four "(review)" checks of 1 fail,
//   the "(review)" checks of 4 pass (a coverage check of the "✓ in now" path, which 2b09dae already had); a name the copy lacks makes its
//   checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

// ── the made-up game: CHI @ OTT, the NHL ──
const GID = 2026020560, A = 4, H = 9, NM = { a: ['CHI', 'Chicago Blackhawks'], h: ['OTT', 'Ottawa Senators'] }, START = Date.now() - 2.8 * 3600e3;
const game = (per, mm, ss, a, h, x = {}) => ({ id: GID, sport: 'nhl', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: new Date(START).toISOString(), awayTeamId: A, homeTeamId: H,
  awayTeam: { id: A, key: 'CHI', name: 'Blackhawks' }, homeTeam: { id: H, key: 'OTT', name: 'Senators' }, period: per, periodName: String(per), timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h, ...x });
const pred = () => ({ summary: 's', winner: { team: 'OTT', win_probability: 52, projected_score: 'CHI 2.7 - OTT 2.9' }, projected_points: { away: 2.7, home: 2.9 },
  team_picks: [{ market: 'Both Teams to Score', pick: 'Yes', team: 'game', counts: 'score', confidence: 88, projection: 5.6, reason: 'r', against: 'a' }],
  player_props: [{ player: 'Drake Batherson', team: 'OTT', market: 'Points', pick: 'over', line: 0.5, confidence: 85, projection: 0.9, reason: 'r', against: 'a' }],
  player_projections: [{ player: 'Drake Batherson', team: 'OTT', stats: [{ stat: 'PTS', value: 0.9 }] }], poll_picks: [], period_points: [], team_stats: [],
  market_reads: [{ market: 'overtime', team: 'game', probability: 6, basis: 'b' }], key_factors: ['k'], risks: ['r'] });
const rec = { at: START - 75 * 60000, ver: 'test', kind: 'pre', sport: 'nhl', label: 'CHI @ OTT', names: NM, frac: 1, fracRaw: 1, bar: 60, tb: 85, live: null, pred: pred() };
const NAMES = ['cur', 'view', 'settings', 'tagBets', 'dataRisk', 'gameProjHtml', 'projLive', 'pushSee', 'pushHtml', 'mxLeanTxt', 'multiCardHtml', 'multiLegLive', 'dgGlance', 'VER', 'LIVE_P_MAX'];
const S = load(NAMES, { settings: { minConf: 60, totalsHigh: true, open: true } });
const setGame = (g, box = []) => Object.assign(S.cur, { sport: 'nhl', key: `nhl:${GID}`, gameId: GID, watch: { sport: 'nhl', id: GID }, game: g, gameAt: Date.now(), liveBox: box, boxAt: Date.now(), livePeriods: [], liveTeamBox: [], liveInjuries: [], data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done' });
if (S.tagBets) S.tagBets(rec.pred, NM, 'nhl');

// ── 1. the main risk of the panel's own "Both Teams to Score" ──
{
  const bt = pk => ({ gen: 1, market: 'Both Teams to Score', team: 'game', counts: 'score', pick: pk, projection: 5.6, confidence: 88, alt_pick: '', alt_confidence: 0, reason: 'From the reading\'s projected score', still_open: true });
  T('1. "Both Teams to Score · Yes": a side kept off the board — never "a closer game … the margin at 5.6" (5.6 is the total)', () => { const t = S.dataRisk(bt('Yes'), rec); return [t === 'SCORING PROJECTION: one side is kept off the board — a shutout (the reading has 5.6 goals in all)', t]; });
  T('1. …and its No: both sides score', () => { const t = S.dataRisk(bt('No'), rec); return [/^SCORING PROJECTION: both sides score — a more open game than projected \(the reading has 5\.6 goals in all\)$/.test(t) && !/margin/.test(t), t]; });
  T('1. (guard) "Both Teams to Score 100+" is another question — no shutout said', () => { const t = S.dataRisk({ ...bt('Yes'), market: 'Both Teams to Score 100+ Points' }, { ...rec, sport: 'nba' }); return [!/shutout|goals in all/.test(t), t]; });
  // (the review of 2b09dae: the branch only for genLines' own plain question — soccer and the NHL; every other wording keeps the general words)
  const gw = (mk, sport, proj = 2.8) => S.dataRisk({ ...bt('Yes'), market: mk, projection: proj }, { ...rec, sport });
  T('1. (review) NFL "Both Teams to Score a Touchdown" keeps the general words — a field goal still scores: no "shutout", no "points in all"', () => { const t = gw('Both Teams to Score a Touchdown', 'nfl'); return [!/shutout|in all/.test(t) && /closer game than projected/.test(t), t]; });
  T('1. (review) MLB "Both Teams to Score" keeps the general words — never "points" for runs', () => { const t = gw('Both Teams to Score', 'mlb', 8.6); return [!/shutout|points in all|goals in all/.test(t) && /closer game than projected/.test(t), t]; });
  T('1. (review) soccer\'s "Both Teams to Score in the First Half" is a part — never "in all"', () => { const t = gw('Both Teams to Score in the First Half', 'soccer', 1.2); return [!/shutout|in all/.test(t), t]; });
  T('1. (review) soccer\'s "Both Teams to Score and Win" is another question — not only the shutout named', () => { const t = gw('Both Teams to Score and Win', 'soccer'); return [!/shutout|in all/.test(t), t]; });
  T('1. (guard) the plain question in its other wordings: "BTTS - Yes", "Both Teams To Score?" — the shutout', () => { const a = gw('BTTS - Yes', 'soccer'), b = gw('Both Teams To Score?', 'nhl'); return [/a shutout \(the reading has 2\.8 goals in all\)$/.test(a) && /a shutout \(the reading has 2\.8 goals in all\)$/.test(b), [a, b]]; });
  T('1. (guard) the panel\'s own moneyline keeps its words — a closer game, the margin', () => { const t = S.dataRisk({ gen: 1, market: 'Moneyline', team: 'OTT', counts: 'score', pick: 'OTT', projection: 0.2, confidence: 52 }, rec); return [/a closer game than projected .* \(the reading has the margin at 0\.2\)$/.test(t), t]; });
}

// ── 2. the Projections tab's "Now" for an open question ──
{
  setGame(game(3, 1, 42, 4, 1));
  T('2. "overtime" at 4-1 with 1:42 left: open, and never said at 100% — "No 99%"', () => {
    const h = S.gameProjHtml(rec.pred, rec), row = (/<tr><td[^>]*>overtime<\/td>([^]*?)<\/tr>/.exec(h) || [])[1] || '', now = txt(row).split(/\s+(?=(?:Yes|No) )/).pop();
    return [/^No 99%$/.test(now) && !/100%/.test(row), txt(row) || txt(h).slice(0, 300)];
  });
}

// ── 3. Real's momentum line beside the shots, with no side named on top ──
{
  const box = (sa, sh, flat) => ({ stats: { injuries: [], momentum: { momentum: flat } }, gameBoxScore: { teamBoxScores: [{ teamId: H, statValues: [{ label: 'sog', value: String(sh) }] }, { teamId: A, statValues: [{ label: 'sog', value: String(sa) }] }], periods: [] }, playerBoxScores: [] });
  const flat = Array.from({ length: 46 }, (_, k) => ({ x: (k / 60).toFixed(3), y: k % 2 ? 0.2 : -0.2 })); // (even over the span: no side on top)
  setGame(game(2, 6, 0, 2, 0)); S.pushSee({ id: GID, sport: 'nhl' }, box(15, 14, flat), Date.now() - 60000);
  S.cur.game = game(3, 15, 35, 2, 0); S.pushSee({ id: GID, sport: 'nhl' }, box(19, 18, flat), Date.now());
  const h = S.pushHtml('nhl', S.cur.game, 'CHI', 'OTT'), t = txt(h);
  T('3. "The last 10 min: shots CHI 4 – OTT 4 · Real\'s momentum, the last 20 min ▲ OTT · ▼ CHI" — the line\'s own span and sides beside it', () => [t === "The last 10 min: shots CHI 4 – OTT 4 · Real's momentum, the last 20 min ▲ OTT · ▼ CHI" && /<svg class="spk2"/.test(h), t]);
  T('3. (guard) one row, one "Real\'s momentum"', () => [(h.match(/class="ts tpush"/g) || []).length === 1 && (t.match(/Real's momentum/g) || []).length === 1, h.slice(0, 200)]);
}

// ── 4. the games list: a combo's lean read on the legs still open ──
{
  const r4 = { ...rec, pred: pred() }; if (S.tagBets) S.tagBets(r4.pred, NM, 'nhl');
  const g4 = { key: `nhl:${GID}`, sport: 'nhl', id: GID, label: 'CHI @ OTT', start: START, rec: r4 };
  const legs = [{ gi: 0, ref: 'T1', t: r4.pred.team_picks[0], isProp: false, alt: false, c: 88 }, { gi: 0, ref: 'P1', t: r4.pred.player_props[0], isProp: true, alt: false, c: 85 }];
  const x = { size: 2, c: 75, p: 0.75, legs, parts: [{ n: 2, p: 0.75 }], games: 1, pairs: 1 };
  Object.assign(S.cur, { key: 'nba:1', game: null }); // (another game on screen: the legs are priced from what the readings hold)
  const before = S.mxLeanTxt(x, [g4]);
  T('4. (guard) both legs open: "its 2 legs all need goals"', () => [/CHI @ OTT: its 2 legs all need goals/.test(before), before]);
  r4.settled = { picks: [{ ref: 'T1', done: 'won' }] };
  const after = S.mxLeanTxt(x, [g4]), card = txt(S.multiCardHtml(x, [g4], 0, 'w3'));
  T('4. "Both Teams to Score · Yes" in: no lean said — one open leg leans on nothing', () => [after === '' && !/Leans on one outcome/.test(card), { after, card: card.slice(0, 300) }]);
  // (the review of 2b09dae: the "✓ in now" path — a leg the game on screen has already won, multiLegLive's done — with nothing settled yet;
  //  a coverage check: it passes on 2b09dae and fails on 0105315)
  const r5 = { ...rec, pred: pred() }; r5.pred.team_picks.push({ market: 'Total Goals', pick: 'Over 4.5', team: 'game', counts: 'score', confidence: 70, projection: 5.6, reason: 'r', against: 'a' });
  if (S.tagBets) S.tagBets(r5.pred, NM, 'nhl');
  const g5 = { key: `nhl:${GID}`, sport: 'nhl', id: GID, label: 'CHI @ OTT', start: START, rec: r5 };
  const L5 = (ref, t, isProp, c) => ({ gi: 0, ref, t, isProp, alt: false, c });
  const l2 = [L5('T1', r5.pred.team_picks[0], false, 88), L5('P1', r5.pred.player_props[0], true, 85)], l3 = [L5('T1', r5.pred.team_picks[0], false, 88), L5('T2', r5.pred.team_picks[1], false, 70), l2[1]];
  const X5 = lg => ({ size: lg.length, c: 60, p: 0.6, legs: lg, parts: [{ n: lg.length, p: 0.6 }], games: 1, pairs: 1 });
  setGame(game(2, 10, 0, 1, 1)); Object.assign(S.cur, { data: r5, preds: { pre: r5, live: null, half: null, live2: null } });
  const inNow = (() => { try { const v = S.multiLegLive(l2[0], [g5]); return v && v.done; } catch { return null; } })();
  const n2 = S.mxLeanTxt(X5(l2), [g5]), n3 = S.mxLeanTxt(X5(l3), [g5]);
  T('4. (review) P2 1-1, "Both Teams to Score · Yes" ✓ in now, nothing settled: the 2-leg combo says no lean', () => [inNow === 'won' && n2 === '', { inNow, n2 }]);
  T('4. (review) …and with "Over 4.5" still open beside it, the 3-leg combo leans on its 2 open legs: "its 2 legs all need goals"', () => [/CHI @ OTT: its 2 legs all need goals/.test(n3), n3]);
}

// ── 5. the 🔧 report's glance: one kind, its details folded ──
{
  const V = S.VER || 'test';
  const items = [{ kind: 'The review left out picks the box settles', n: 1, ver: V }, { kind: 'An outside clock was turned off for this session', n: 1, ver: V }, { kind: 'An outside clock was turned off for this session', n: 1, ver: V }, { kind: 'No play-by-play read', n: 1, ver: V }];
  T('5. "the most often: [An outside clock was turned off for this session] ×2 · …" — named once', () => { const g = S.dgGlance(items); return [/the most often: \[An outside clock was turned off for this session\] ×2 · \[The review left out picks the box settles\] ×1 · \[No play-by-play read\] ×1$/.test(g), g]; });
  T('5. (guard) the count of kinds stays the report\'s own: "4 kinds"', () => { const g = S.dgGlance(items); return [/^AT A GLANCE: 4 kinds · /.test(g), g]; });
}

done();
