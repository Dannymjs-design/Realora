// 1.69.0 (i) — the live number's path on the Total and Spread tiles. The user, Dec 17 2026, of the Total tile's small line in DSU @ WIS:
//   "i kinda like the blue graph bar thing we can implement something thats in that direction high of 145 and low of 137 i was in a close
//   predicament at under 144 which i took when live was at 137 and it slowly climbed up". The game's total and margin as the tiles' heads
//   say they are on track for, kept a point a 20 s of game time in storage (pjpath), drawn under the head since this browser began
//   following the game: its high and low with their numbers and moments, the line the tile names at your bar and your ★ lines across.
//   Display only. The games below are made up in Real's shapes.
// Run: node tests/v169i_unit.js   (RP_FILE=<another copy of the script> runs it on that one: on 1.68.0 every check but the guards fails)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
// (1.70.7 F11: the caption under the path chart says "high · low" alone — it said again what the chart draws; its full words, the moments,
//  the number now and what was worked out, are its hover title: ppWords puts them back where the caption was, so the checks read them)
const ppWords = h => String(h || '').replace(/(<\/svg>)<div class="dim" title="([^"]*)">[^<]*<\/div>/g, (m, s, t) => `${s}<div class="dim">${t.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')}</div>`);
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const NM = { a: ['SAC', 'Kings', 'Sacramento Kings'], h: ['OKC', 'Thunder', 'Oklahoma City Thunder'] };
const game = (x = {}) => ({ id: 5, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, homeTeamId: 18, awayTeamId: 30, period: 3, periodName: '3', timeRemainingMinutes: 6, timeRemainingSeconds: 12, awayTeamScore: 70, homeTeamScore: 72,
  awayTeam: { id: 30, sport: 'nba', key: 'SAC', name: 'Kings' }, homeTeam: { id: 18, sport: 'nba', key: 'OKC', name: 'Thunder' }, ...x });
const rec = () => ({ at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport: 'nba', label: 'SAC @ OKC', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 's', winner: { team: 'OKC', win_probability: 60 }, projected_points: { away: 110, home: 112 }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] } });
const onScreen = (S, r, g) => Object.assign(S.cur, { sport: g.sport, key: `${g.sport}:${g.id}`, gameId: g.id, watch: { sport: g.sport, id: g.id }, game: g, data: r, preds: { pre: r, live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' });
const NAMES = ['cur', 'settings', 'ladTot', 'ladSpread', 'ladSt', 'ppX', 'ppWhen', 'ppSee', 'ppPath', 'ppHtml', 'ppPersist', 'ppLoad', 'mbToggle', 'mbLoad', 'betOf', 'namesOf'];
const now = Date.now();

// ── 1. the game's moment ──
{
  const S = load(['ppX', 'ppWhen'], {});
  T('1. a moment by the seconds played: NBA Q3 6:12 left (18:12 of the game left) is 1788 s in, said "Q3 6:12"', () => [S.ppX(game(), 'nba', 1092) === 1788 && S.ppWhen(1788, 'nba') === 'Q3 6:12', [S.ppX(game(), 'nba', 1092), S.ppWhen(1788, 'nba')]]);
  T('…men\'s college by halves ("2nd half 14:10"), the NHL by periods ("P2 8:00"), overtime after regulation ("OT 2:30")', () => [S.ppWhen(1200 + 350, 'ncaam') === '2nd half 14:10' && S.ppWhen(1200 + 720, 'nhl') === 'P2 8:00' && S.ppX(game({ period: 5 }), 'nba', 150) === 2880 + 150 && S.ppWhen(2880 + 150, 'nba') === 'OT 2:30', [S.ppWhen(1550, 'ncaam'), S.ppWhen(1920, 'nhl'), S.ppWhen(3030, 'nba')]]);
}

// ── 2. the path kept ──
{
  const store = { settings: { minConf: 60 } };
  const S = load(NAMES, store); const r = rec();
  const g1 = game({ period: 1, timeRemainingMinutes: 8, timeRemainingSeconds: 0 }); onScreen(S, r, g1);
  const look = (g, left, v, at) => { S.cur.game = g; if (S.ppSee) S.ppSee('t', { have: 0, more: v, secs: left }, at, g, 'nba', 'nba:5'); };
  look(g1, 2880 - 240, 137, now); look(g1, 2880 - 250, 137.5, now + 1000); look(g1, 2880 - 600, 141, now + 2000);
  look(g1, 2880 - 1500, 145, now + 3000); look(g1, 2880 - 2400, 141.8, now + 4000);
  T('2. each look kept a point a 20 s of game time, in game-time order — a second look in the same 20 s takes the first one\'s place', () => { const a = S.ppLoad()['nba:5']?.t; return [Array.isArray(a) && a.length === 4 && JSON.stringify(a.map(p => p[0])) === '[250,600,1500,2400]' && a[0][1] === 137.5, a]; });
  try { S.ppPersist(now + 5000); } catch { /* a copy without it */ }
  T('…kept in storage (pjpath), so a reload keeps the path', () => [!!store.pjpath && Array.isArray(store.pjpath['nba:5']?.t) && store.pjpath['nba:5'].t.length === 4, store.pjpath]);
  const P = !S.ppPath ? null : S.ppPath('t', { have: 0, more: 141.8, secs: 2880 - 2400 }, 'a', game({ period: 4, timeRemainingMinutes: 8, timeRemainingSeconds: 0 }), 'nba', 'nba:5');
  const h = !S.ppHtml ? '' : S.ppHtml(P, { sp: 'nba', what: 'total', refs: [{ v: 144.5, lab: 'U 144.5', cls: 'pb' }] });
  T('3. drawn: the path, its high and its low with their numbers and moments — "Since Q1 7:50: high 145.0 (Q3 11:00) · low 137.5 (Q1 7:50) · now 141.8"', () => [/<svg class="ppc"/.test(h) && /<polyline/.test(h) && />145\.0<\/text>/.test(h) && />137\.5<\/text>/.test(h) && txt(ppWords(h)) === 'Since Q1 7:50: high 145.0 (Q3 11:00) · low 137.5 (Q1 7:50) · now 141.8' && txt(h) === 'high 145.0 · low 137.5' /* (1.70.7 F11: the caption itself "high · low" alone) */, txt(ppWords(h))]);
  T('…the line the tile names at the bar drawn across, with its words', () => [/<line class="pr pb"/.test(h) && />U 144\.5<\/text>/.test(h), h.slice(0, 400)]);
  T('…a ★ line puts the whole chart inside .nolog (★ content never leaves it); none without one', () => { const h2 = S.ppHtml(P, { sp: 'nba', refs: [{ v: 144, lab: '★ U 144', cls: 'ps', star: 1 }] }); return [/^<div class="lw ppw nolog"/.test(h2) && /★ U 144/.test(h2) && !/nolog/.test(h), h2.slice(0, 80)]; });
  T('(guard) under 4 points, or under 3 minutes of game time: no chart', () => [S.ppPath('t', { have: 0, more: 140, secs: 2880 - 300 }, 'a', g1, 'nba', 'nba:9') === null, 'none']);
}

// ── 4. the tiles ──
{
  const st = { settings: { minConf: 60, totalsHigh: true }, pjpath: { 'nba:5': { at: now, t: [[600, 214], [900, 218.5], [1200, 225], [1500, 221], [1700, 219]], m: [[600, 2], [900, -3], [1200, -6], [1500, -1]] } } };
  const S = load(NAMES, st); const r = rec(); onScreen(S, r, game());
  const L = (() => { try { return S.ladTot(r); } catch { return null; } })(), h = L ? L.html : '';
  T('4. the Total tile in play draws the path under its head — not 1.68.0\'s small line — with the lines past the bar across', () => [/<div class="tpj lhd">[^]*?<\/div><div class="lw ppw"[^>]*><svg class="ppc"/.test(h) && !/class="spk2"/.test(h) && /class="pt pb"[^>]*>U \d+\.5</.test(h) && /Since Q1 2:00: high \d+\.\d \(Q3 6:12\) · low 214\.0 \(Q1 2:00\) · now \d+\.\d/.test(txt(ppWords(h))), txt(h).slice(0, 300)]);
  const P = (() => { try { return S.ladSpread(r); } catch { return null; } })(), hp = P ? P.html : '';
  T('…the Spread tile draws the margin\'s path from its side (OKC: the away side\'s stored margin turned round — high +6.0 at Q2 4:00, low −2.0)', () => [/<svg class="ppc"/.test(hp) && /Since Q1 2:00: high OKC by 6\.0 \(Q2 4:00\) · low SAC by 2\.0 \(Q1 2:00\)/.test(txt(ppWords(hp))) /* (1.69.0 (k): the path's margin labels in words as Results writes them — the user's "Yes go with the recommendation"; it was "high +6.0 · low −2.0") */, txt(hp).slice(0, 300)]);
  r.pred.team_picks.push({ market: 'Total Points', pick: 'Under 226.5', team: 'game', counts: 'score', confidence: 70, reason: 'r', against: 'a' });
  try { S.mbToggle(r.at, 'T1'); } catch { /* a copy without it */ }
  const h3 = (() => { try { return S.ladTot(r).html; } catch { return ''; } })();
  T('…your ★ Under 226.5 on the chart, the chart then inside .nolog', () => [/<div class="lw ppw nolog"/.test(h3) && /★ U 226\.5/.test(h3), (h3.match(/<div class="lw ppw[^]*?<\/svg>/) || [''])[0].slice(0, 200)]);
}
T('5. the path is fed where the tiles\' numbers are priced (trdGameNums), and nothing of it is sent: no request, no Claude, no Edge', () => [/if \(v\.tot\) ppSee\('t', v\.tot\); if \(v\.mar\) ppSee\('m', v\.mar\);/.test(SRC) && !/ppLoad\(\)[^\n]*(?:askClaude|edgeSend|realGet)/.test(SRC), 'source']);
done();
