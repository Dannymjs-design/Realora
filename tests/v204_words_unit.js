// 1.84.37 — one question, one row, one number, and a line that changes says so. The owner, Dec 25 2026, "Yes to all eight", to a page that said
//   "one number for one thing on every tab, one row for one bet, whole points" and "The line you were shown stays". Before it: a pick that wins
//   beside this reading's was drawn as a disagreement ("you had RRK 60%" beside BAY +9.5), a safer line CSU +1.5 stood under the heading of the
//   moneyline, "Moneyline RIV" and "RIV −0.5" were two cards and two counts, a card changed its line with no word, two cards of one game's score
//   were priced from two readings, and a number whose middle miss is 11 points moved in tenths.
//   §1 no false disagreement (R-026) · §2 a line's own market (R-025) · §3 one row for two lines that win together (R-024) · §4 what a card was
//   before, and what a new reading moved (R-023, R-031) · §5 the newest reading prices every card of the score (R-032) · §6 the lead's score, a
//   list row's "before the game" (R-033) · §7 whole points (R-030). Made-up games in Real's shapes; nothing leaves the machine.
// Run: node tests/v204_words_unit.js   (RP_FILE=<another copy of the script>)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const has = n => new RegExp(`(?:(?:async )?function\\*?\\s+${n}\\b|(?:const|let|var)\\s+${n}\\b|[,{]\\s*${n}\\s*=)`).test(SRC);
const load = (names, st = {}, o = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), st, { ...o, file: FILE });
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/−/g, '-').replace(/\s+/g, ' ').replace(/ (?=[.,:](?:\s|$))/g, '').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e}`); } check(what, !!r[0], r[0] ? undefined : r[1]); };
const NM = { a: ['RIV', 'Rivers', 'Rivers'], h: ['LKP', 'Lakeport', 'Lakeport'] };
const recOf = (sp, picks = [], more = {}, P = {}) => ({ at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport: sp, label: 'RIV @ LKP', names: NM, frac: 1, fracRaw: 1, bar: 60, tb: 85, nr: 2, live: null,
  pred: { summary: 's', winner: { team: 'LKP', win_probability: 64 }, projected_points: { away: 109, home: 115 }, team_picks: picks, player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [], ...P }, ...more });
const pick = (market, pk, c, more = {}) => ({ market, pick: pk, team: /^(Over|Under)/.test(pk) ? 'game' : pk.split(' ')[0], counts: 'score', confidence: c, alt_pick: '', alt_confidence: 0, reason: 'r', against: 'a', ...more });
const LEN = { nba: [4, 12], ncaam: [2, 20], nfl: [4, 15], ncaaf: [4, 15], nhl: [3, 20], soccer: [2, 45] };
const at = (sp, t, a, h) => { const [P, M] = LEN[sp], len = M * 60, p = Math.min(P, Math.floor(t / len) + 1), left = Math.max(0, p * len - t), s = sp === 'soccer' ? t : left; return { id: 77, sport: sp, season: 2027, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: p, periodName: P === 2 ? ['1st Half', '2nd Half'][p - 1] : ['1st', '2nd', '3rd', '4th'][p - 1], timeRemainingMinutes: Math.floor(s / 60), timeRemainingSeconds: Math.floor(s % 60), awayTeamScore: a, homeTeamScore: h, awayTeam: { id: 1, sport: sp, key: 'RIV', name: 'Rivers' }, homeTeam: { id: 2, sport: sp, key: 'LKP', name: 'Lakeport' }, dateTime: new Date(Date.now() - 3600e3).toISOString() }; };
const put = (S, sp, preds, g, id = 77) => { const P = { pre: null, live: null, half: null, live2: null, ...preds }; Object.assign(S.cur, { sport: sp, key: `${sp}:${id}`, gameId: id, watch: { sport: sp, id }, game: { ...g, id }, data: P.live2 || P.half || P.live || P.pre, preds: P, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' }); };
const SET = { minConf: 60, totalsHigh: true, learn: false };
const mk = (S, sp, picks, more, P) => { const r = recOf(sp, picks, more, P); if (S.tagBets) S.tagBets(r.pred, NM, sp); return r; };

// ── §1 a pick that can win beside this reading's is no disagreement (R-026) ──
{
  const S = load(['cur', 'settings', 'tagBets', 'earlierPlan', 'againstHtml', 'earlierHtml', 'sorted'], { settings: SET });
  const old = (pk, m = 'Moneyline', c = 60) => { const r = mk(S, 'nba', [pick(m, pk, c)]); return { at: r.at, what: 'pre-game', ver: 'test', names: NM, sport: 'nba', live: null, pred: r.pred }; };
  const now = (e, pk = 'LKP +9.5', m = 'Spread') => { const r = mk(S, 'nba', [pick(m, pk, 88)], { at: Date.now() - 60e3, against: [e], earlier: [] }); put(S, 'nba', { pre: r }, at('nba', 900, 30, 30)); return r; };
  T('1a. RIV to win beside LKP +9.5: RIV by 1 to 9 wins both, so it is an earlier pick, not one this reading goes against — and its row says when both win', () => { const r = now(old('RIV')), sh = S.sorted(r.pred.team_picks).show, p = S.earlierPlan(r, false, sh), A = txt(S.againstHtml(r, false, p, sh)), E = txt(S.earlierHtml(r, false, p, sh)); return [!/RIV/.test(A) && /RIV/.test(E) && /both win/.test(E), [A, E]]; });
  T('1b. …one that can\'t win with it still says so: RIV −10.5 against LKP +9.5', () => { const r = now(old('RIV -10.5', 'Spread', 62)), sh = S.sorted(r.pred.team_picks).show, p = S.earlierPlan(r, false, sh), A = txt(S.againstHtml(r, false, p, sh)); return [/RIV -10\.5/.test(A), A]; });
  T('1c. …and the plain other side: RIV to win against LKP to win', () => { const r = now(old('RIV'), 'LKP', 'Moneyline'), sh = S.sorted(r.pred.team_picks).show, p = S.earlierPlan(r, false, sh), A = txt(S.againstHtml(r, false, p, sh)); return [/RIV/.test(A), A]; });
}

// ── §2 the market a shown line really is (R-025) ──
{
  const S = load(['~mkOf', 'cardCat', 'tagBets', 'cur', 'settings', 'teamRow'], { settings: SET });
  const one = (mkt, pk, alt, sp) => { const r = mk(S, sp, [pick(mkt, pk, 56, { alt_pick: alt, alt_confidence: 85 })]); put(S, sp, { pre: r }, at(sp === 'mlb' ? 'nba' : sp, 0, 0, 0)); const t = { ...r.pred.team_picks[0], promoted: true }; return [S.mkOf ? S.mkOf(t, true, sp) : t.market, S.cardCat(t, false, sp).name]; };
  for (const [m, p, a, sp, w, c] of [['Moneyline (3-way)', 'RIV', 'RIV +1.5', 'soccer', 'Handicap', 'Spread'], ['Moneyline', 'RIV', 'RIV +10.5', 'ncaaf', 'Spread', 'Spread'], ['Moneyline', 'RIV', 'RIV +1.5', 'nhl', 'Puck Line', 'Spread']])
    T(`2. ${sp}: "${m}" with the safer line ${a} is a ${w}, under "${c}"`, () => { const r = one(m, p, a, sp); return [r[0] === w && r[1] === c, r]; });
  T('2d. a win-or-draw is a double chance; a line of its own market keeps the market as written', () => { const r = [one('Match Result', 'RIV', 'RIV or Draw', 'soccer')[0], one('Alternate Spread', 'RIV +2.5', 'RIV +6.5', 'nba')[0]]; return [r[0] === 'Double Chance' && r[1] === 'Alternate Spread', r]; });
  T('2e. the card says it: "Spread", never "Moneyline · RIV +10.5"', () => { const r = mk(S, 'ncaaf', [pick('Moneyline', 'RIV', 56, { alt_pick: 'RIV +10.5', alt_confidence: 85 })]); put(S, 'ncaaf', { pre: r }, at('ncaaf', 0, 0, 0)); const h = txt(S.teamRow({ ...r.pred.team_picks[0], promoted: true }, 0, r)); return [/RIV \+10\.5/.test(h) && /\bSpread\b/.test(h) && !/^\D*Moneyline/.test(h.slice(0, h.indexOf('RIV +10.5') + 40)), h.slice(0, 200)]; });
}

// ── §3 two lines that win on the same margins are one row (R-024) ──
{
  const S = load(['cur', 'settings', 'tagBets', 'sorted', '~sameTruth', 'betOf', 'asShown', 'lbBuild', 'lbHtml', 'shownOf', 'view', '~oneAs', '~twoRows'], { settings: SET });
  const b = (m, p, sp = 'nba') => S.betOf(pick(m, p, 60), false, false, NM, sp);
  T('3a. RIV to win and RIV −0.5 are one bet; RIV or draw and RIV +0.5 are; RIV −1.5, RIV +0.5 and draw no bet are not RIV to win', () => { const f = (x, y) => S.sameTruth && S.sameTruth(x, y); const r = [f(b('Moneyline', 'RIV'), b('Spread', 'RIV -0.5')), f(b('Double Chance', 'RIV or Draw', 'soccer'), b('Handicap', 'RIV +0.5', 'soccer')), f(b('Moneyline', 'RIV'), b('Spread', 'RIV -1.5')), f(b('Moneyline', 'RIV'), b('Spread', 'LKP -0.5')), f(b('Draw No Bet', 'RIV', 'soccer'), b('Handicap', 'RIV -0.5', 'soccer'))]; return [r[0] === true && r[1] === true && r[2] === false && r[3] === false && r[4] === false, r]; });
  const P2 = [pick('Moneyline', 'RIV', 66), pick('Spread', 'RIV -0.5', 64)];
  T('3b. a reading of this version shows one row, the stronger; one made before is counted as it was shown: two', () => { const r = mk(S, 'nba', P2), o = mk(S, 'nba', P2, { nr: 1 }); put(S, 'nba', { pre: r }, at('nba', 0, 0, 0)); const n = [S.asShown(r, () => S.sorted(r.pred.team_picks).show.length), S.asShown(o, () => S.sorted(o.pred.team_picks).show.length)]; return [n[0] === 1 && n[1] === 2, n]; });
  T('3c. in play the Live list has one card of it, and the card says which other market it is', () => { const r = mk(S, 'nba', [pick('1st Half Moneyline', 'RIV', 66), pick('1st Half Spread', 'RIV -0.5', 64)], {}, { period_points: [{ period: 'H1', away: 58, home: 55 }, { period: 'H2', away: 51, home: 60 }] }); put(S, 'nba', { pre: r }, at('nba', 700, 30, 22)); const B = S.lbBuild(false), xs = B.show.filter(x => /1st Half/.test(x.t.market)), h = txt(S.lbHtml(false)); return [xs.length === 1 && /also 1st Half (?:Moneyline|Spread)/.test(h), [xs.map(x => [x.t.market, x.pct]), h.slice(300, 900)]]; });
}

// ── §4 a swap leaves its trace; a new reading's jump is said (R-023, R-031) ──
{
  const S = load(['cur', 'settings', 'tagBets', 'lbBuild', 'lbHtml', 'scalpHtml', 'view', '~lbRan', '~lbWasHtml', '~lbGoneHtml', '~lbJumpHtml', '~lbJumpMem'], { settings: SET });
  const prop = (pl, line, side, c, alt, ac) => ({ player: pl, market: 'Points', line, pick: side, projection: side === 'over' ? line + 5 : line - 5, confidence: c, alt_line: alt || '', alt_confidence: ac || 0, reason: 'r', against: 'a' });
  const pre = mk(S, 'nba', [pick('Total Points', 'Under 245.5', 88), pick('Spread', 'RIV +7.5', 70), pick('RIV Team Total', 'Over 95.5', 90, { team: 'RIV' })], { at: Date.now() - 2 * 3600e3 });
  const half = mk(S, 'nba', [pick('Total Points', 'Under 229.5', 88), pick('Spread', 'RIV +3.5', 70), pick('RIV Team Total', 'Over 95.5', 88, { team: 'RIV' })], { at: Date.now() - 1000, kind: 'half', frac: 0.5, fracRaw: 0.5, atHalf: true, live: { away: 52, home: 50, period: 2 } }, { projected_points: { away: 106, home: 107 } });
  put(S, 'nba', { pre }, at('nba', 1400, 52, 50)); const h0 = txt(S.lbHtml(false));
  put(S, 'nba', { pre, half }, at('nba', 1450, 52, 50)); const h1 = txt(S.lbHtml(false)), h2 = txt(S.lbHtml(false));
  T('4a. nothing said before there is a new reading', () => [!/lines moved|lines kept/.test(h0) && h0.length > 100, h0.slice(0, 200)]);
  T('4b. …then one line on top: "Halftime reading: 2 of 3 lines moved" or "all 3 lines kept", and how the game ran against the reading before it', () => [/Halftime reading: (?:\d+ of \d+ lines? moved: [^.]*→|all \d+ lines kept)/.test(h1) && /The game ran 10 under the pre-game reading/.test(h1), h1.slice(0, 420)]);
  T('4c. …the same at the next draw, for ten minutes, then gone', () => { const now = Date.now; let h3 = ''; try { Date.now = () => now() + 11 * 60e3; h3 = txt(S.lbJumpHtml(S.lbBuild(false), 'nba')); } finally { Date.now = now; } return [/Halftime reading/.test(h2) && !/Halftime reading/.test(h3), [h2.slice(0, 160), h3]]; });
  T('4d. how far the game ran: points since the reading before against what it had for them by the clock', () => [S.lbRan && Math.round(S.lbRan(pre, half)) === -10, S.lbRan && S.lbRan(pre, half)]);
  T('4f. …the line says what a moved line is about where its words don\'t, and a line still on a card has not moved: the game\'s total has one a side (it said "Under 243.5 → Over 214.5" with both on the list)', () => { if (!S.lbJumpHtml) return [false]; const c = (q, k, m, p, fl) => ({ q, k, ...(fl ? { fl } : {}), t: { market: m, pick: p }, rec: half }), G = 'T|total|score|game|game', A = 'T|total|score|a|game', at0 = { ...half, at: Date.now() + 5e3 };
    const was = [c(G, `${G}|under|243.5`, 'Total Points', 'Under 243.5'), c(A, `${A}|under|121.5`, 'RIV Team Total', 'Under 121.5')], now1 = [c(G, `${G}|over|214.5`, 'Total Points', 'Over 214.5'), c(A, `${A}|over|102.5`, 'RIV Team Total', 'Over 102.5'), c(G, `${G}|under|243.5`, 'Total Points', 'Under 243.5', `${G}|under`)];
    S.lbJumpMem.delete(S.cur.key); put(S, 'nba', { pre, half }, at('nba', 1450, 52, 50)); S.lbJumpHtml({ show: was }, 'nba'); S.cur.preds.half = at0; const h = txt(S.lbJumpHtml({ show: now1 }, 'nba')); return [/1 of 2 lines moved: RIV Team Total Under 121\.5 → Over 102\.5/.test(h) && !/243\.5/.test(h), h]; });
  T('4g. a line named after one that broke says which it comes after, on its row and its card', () => { const L = load(['cur', 'settings', 'tagBets', 'ladTot', 'lbHtml', 'lbBuild', '~nlNow', 'view'], { settings: { ...SET } }); const r = mk(L, 'nba', [pick('Total Points', 'Under 234.5', 88)], { at: Date.now() - 2 * 3600e3 }); const w = []; for (const [t, a, h] of [[300, 12, 13], [900, 45, 42], [1230, 60, 58], [1450, 66, 66]]) { put(L, 'nba', { pre: r }, at('nba', t, a, h)); L.ladTot(r); w.push(txt(L.ladTot(r)?.html).match(/Under [\d.]+ (?:broken at [^.]*\.|\d+% (?:(?!Under|Over).)*Named [^·]*(?:· after Under [\d.]+ broke)?)/)?.[0] || null); } const c = txt(L.lbHtml(false)); const z = w[w.length - 1]; return [w.some(x => /broken/.test(x || '')) && /after Under 234\.5 broke/.test(z || '') && /after Under 234\.5 broke/.test(c), [w, (c.match(/Named[^☆]{0,80}/g) || [])]]; });
  T('4h. …and one named after a line that is as good as in says so, on the tile and on its card: "Under 250.5 is as good as in: 99%"', () => { const L = load(['cur', 'settings', 'tagBets', 'ladTot', 'lbHtml', 'view'], { settings: { ...SET } }); const r = mk(L, 'nba', [pick('Total Points', 'Under 250.5', 90)], { at: Date.now() - 2 * 3600e3 }); let w = ''; for (const [t, a, h] of [[300, 11, 11], [900, 32, 30], [1230, 46, 45], [1500, 56, 55]]) { put(L, 'nba', { pre: r }, at('nba', t, a, h)); L.ladTot(r); w = txt(L.ladTot(r)?.html); } const c = txt(L.lbHtml(false)), re = /Named (?:at|in) [^·]*· Under 250\.5 is as good as in: 9\d%/; return [re.test(w) && re.test(c), [w.slice(0, 500), (c.match(/Named[^☆]{0,90}/g) || [])]]; });
  T('4e. a question whose line fell away with none at his bar stays as one grey row under the list, with its chance now and when read; a total that waits is not said there too: "Wait for the drop" has it', () => { const r = mk(S, 'nba', [pick('Moneyline', 'RIV', 70, { team: 'RIV' }), pick('RIV Team Total', 'Over 118.5', 87, { team: 'RIV' })]); put(S, 'nba', { pre: r }, at('nba', 0, 0, 0), 78); S.lbHtml(false); put(S, 'nba', { pre: r }, at('nba', 1500, 34, 55), 78); const w = txt(S.scalpHtml(r, S.lbBuild(false))), h = txt(S.lbHtml(false)), g = (h.match(/No line of these at your bar now.*/) || [''])[0]; /* (as the page draws them: what waits first) */ return [/^No line of these at your bar now Moneyline RIV \d+% now, 70% when read/.test(g) && !/118\.5/.test(g) && /RIV Team Total/.test(w), [g, w.slice(0, 200)]]; });
}

// ── §5 every card of the score is priced by the newest reading (R-032) ──
{
  const S = load(['cur', 'settings', 'tagBets', 'liveOf', 'liveSrc', 'trackPick', '~tnFor'], { settings: SET });
  const pre = mk(S, 'nba', [pick('Total Points', 'Under 245.5', 88), pick('Spread', 'RIV +7.5', 70), pick('LKP Team Total', 'Over 100.5', 86, { team: 'LKP' }), pick('1st Half Total Points', 'Over 105.5', 86), pick('Total Rebounds', 'Over 80.5', 86, { counts: 'rebounds' })], { at: Date.now() - 2 * 3600e3 }, { team_stats: [{ team: 'RIV', stat: 'Rebounds', value: 44 }, { team: 'LKP', stat: 'Rebounds', value: 45 }] });
  const half = mk(S, 'nba', [], { at: Date.now() - 60e3, kind: 'half', frac: 0.5, fracRaw: 0.5, atHalf: true, live: { away: 60, home: 58, period: 2 } }, { projected_points: { away: 121, home: 117 } });
  put(S, 'nba', { pre, half }, at('nba', 1500, 61, 60)); const src = i => S.liveSrc(pre.pred.team_picks[i], false, pre), st = i => S.liveOf(pre.pred.team_picks[i], false, pre), own = i => S.trackPick(pre.pred.team_picks[i], false, pre, S.cur.game, []);
  T('5a. the pre-game card of the total, the spread and a side\'s total, after the halftime reading: that reading\'s number, the card\'s own line and side', () => { const r = [0, 1, 2].map(i => [src(i).rec === half, src(i).t.pick, Math.round(100 * st(i).p), Math.round(100 * own(i).p)]); return [r.every((x, i) => x[0] && x[1] === pre.pred.team_picks[i].pick) && r[0][2] !== r[0][3], r]; });
  T('5b. …so two cards of one number say one "on track for"', () => { const x = st(0), z = S.trackPick({ market: 'Total Points', pick: 'Over 200.5', team: 'game', counts: 'score', confidence: 50 }, false, half, S.cur.game, []); return [Math.abs((x.nums.have + x.nums.more) - (z.nums.have + z.nums.more)) < 1e-6, [x.nums, z.nums]]; });
  T('5c. …a part of the game and a number the newest reading does not project keep their own reading', () => [[3, 4].every(i => src(i).rec === pre), [3, 4].map(i => src(i).rec === pre)]);
  T('5d. …before the game, or with one reading, nothing changes', () => { put(S, 'nba', { pre }, at('nba', 1500, 61, 60)); return [src(0).rec === pre && !src(0).pn, null]; });
}

// ── §6 the lead's own score, a list row's words (R-033) ──
{
  const S = load(['~leadSay', '~projScoreTxt'], { settings: SET }), r = s => ({ sport: 'nba', label: 'RIV @ LKP', names: NM, pred: { summary: s, projected_points: { away: 110.6, home: 114.9 } } });
  T('6a. "RIV 112.1-115.8" in the lead is the head\'s "111-115"; the other order stays the other order', () => { const f = s => S.leadSay && S.leadSay(r(s), 'nba'); const x = [f('LKP by a little, RIV 112.1-115.8.'), f('LKP 115.8 to 112.1 at home.')]; return [x[0] === 'LKP by a little, RIV 111-115.' && x[1] === 'LKP 115 to 111 at home.', x]; });
  T('6b. every other number is Claude\'s: a record, a rate, one far from the projection', () => { const s = 'RIV are 12-7, shoot 47.5-45.1 and lost 98.2-131.4 last week.'; return [S.leadSay && S.leadSay(r(s), 'nba') === s, S.leadSay && S.leadSay(r(s), 'nba')]; });
  T('6c. a list row in play says its pick was read before the game, beside the chance now', () => [/wnow \? `<span class="dim small">\$\{g\.rec\.live \? 'as read' : 'before the game'\}:<\/span> `/.test(SRC), null]);
}

// ── §7 whole points (R-030) ──
{
  const S = load(['~lkWh', '~lkPut', '~lkRd', 'cur'], { settings: SET }), w = (t, sp) => S.lkWh && S.lkWh(t, sp);
  T('7a. basketball and football in whole points, goals and runs in halves, a margin with its side, level at none; tennis and the rest as given', () => { const r = [w('239.6', 'nba'), w('LKP by 5.7', 'ncaaf'), w('RIV by 0.3', 'nba'), w('5.8', 'nhl'), w('2.2', 'soccer'), w('LKP by 1.4', 'soccer'), w('22.4', 'tennis'), w('level', 'nba')]; return [JSON.stringify(r) === JSON.stringify(['240', 'LKP by 6', 'level', '6', '2', 'LKP by 1.5', '22.4', 'level']), r]; });
  T('7b. the ticker writes it as the look marked it, and keeps the tenth; an element the look left alone is written as given', () => { const E = (t, D = {}) => ({ textContent: t, title: '', dataset: D }); if (!S.lkRd) return [false, 'no lkRd']; S.cur.sport = 'nba'; const a = E('239.6'), b = E('239.6'); S.lkRd(a); const t0 = a.textContent; S.lkPut(a, '241.7'); S.lkPut(b, '241.7'); return [t0 === '240' && a.textContent === '242' && a.dataset.x === '241.7' && /^239\.6/.test(a.title) && b.textContent === '241.7', [t0, a, b]]; });
}

// ── §8 1.84.37: the same on Top picks, in the second panel and on the folded button; whole points in "Wait for the drop" ──
{
  const st8 = { settings: { ...SET, minConf: 60 } }, S = load(['cur', 'settings', 'view', 'tagBets', 'ladTot', 'ladSpread', 'nlNow', 'topHtml', 'topPicks', 'd2Set', 'd2Html', 'icTopOf', '~icTop', '~shownOwn', 'sgpLegTxt', '~nlLines', 'lbBuild', 'lbHtml', 'scalpHtml', 'tierHtml', '~dropGone', 'bookLive', '~icLine'], st8);
  const mkOfRow = h => [...String(h).matchAll(/<span class="dim">([^<]*)<\/span><b>([^<]*)<\/b>/g)].map(m => [m[1], m[2].replace(/−/g, '-')]), d2t = h => [...String(h.body).matchAll(/<span class="d2t">([^]*?)<\/span><span class="conf/g)].map(m => txt(m[1]));
  // the call is RIV -0.5; the reading has it, and the moneyline beside it
  const r = mk(S, 'nba', [pick('Moneyline', 'RIV', 72), pick('Spread', 'RIV -0.5', 73), pick('Total Threes', 'Over 20.5', 70, { counts: 'threes' })], { nr: 1 }, { winner: { team: 'RIV', win_probability: 72 }, projected_points: { away: 117, home: 109 } });
  put(S, 'nba', { pre: r }, at('nba', 0, 0, 0)); S.cur.game.status = 'scheduled'; S.cur.game.dateTime = new Date(Date.now() + 3600e3).toISOString();
  T('8a. before the game Top picks has the moneyline and its side\'s -0.5 once, the surer; a reading made before 1.84.37 too', () => { const m = mkOfRow(S.topHtml(r.pred, r)).filter(x => /^RIV/.test(x[1])); return [m.length === 1 && m[0][1] === 'RIV -0.5', m]; });
  T('8b. in play: where the call is that very line, what stands for the moneyline is nothing, in the panel\'s lists as in its count; where the call is another line the moneyline stays a line of its own', () => {
    if (!S.nlLines) return [false, 'no nlLines']; const out = {}, r0 = r; let id = 900;
    const y = mk(S, 'soccer', [pick('Moneyline (3-way)', 'RIV', 62), pick('Spread', 'RIV -0.5', 62)], {}, { winner: { team: 'RIV', win_probability: 62 }, projected_points: { away: 1.9, home: 1 } });
    for (const [sp, r, t, a, h] of [['nba', r0, 900, 31, 30], ['nba', r0, 900, 40, 30], ['soccer', y, 600, 0, 0], ['soccer', y, 1800, 1, 0], ['soccer', y, 3000, 1, 0]]) { put(S, sp, { pre: r }, at(sp, t, a, h), ++id); if (t === 3000) st8.linecalls = { ...(st8.linecalls || {}), [`soccer:${id}`]: { S: { k: -0.5, c: 66, x: 2400, p: 1, a: 1, h: 0, r: r.at, n: 1, B: 60, d: 0, s: Date.now() } } }; /* (the call of a while ago: RIV -0.5) */ S.ladSpread(r); const N = S.nlNow(), C = N && N.S; if (!C || C.e) continue; const Z = S.nlLines(N, [0, 1].map(i => ({ t: r.pred.team_picks[i], isProp: false, rec: r, alt: false }))), one = C.k === -0.5 && N.M.S(C.d) === 'RIV'; (out[one ? 'one' : 'two'] ||= []).push([`${N.M.S(C.d)} ${C.k}`, Z[0] === undefined ? 'its own' : Z[0], Z[1] && Z[1].nl ? 'the call' : Z[1]]); }
    return [out.one && out.one.every(x => x[1] === null && x[2] === 'the call') && out.two && out.two.every(x => x[1] === 'its own' && x[2] === 'the call'), out]; });
  // a handicap that is the safer line of a moneyline
  const q = mk(S, 'soccer', [pick('Moneyline (3-way)', 'RIV', 55, { alt_pick: 'RIV +1.5', alt_confidence: 88 })], {}, { projected_points: { away: 1.5, home: 1.3 } }); q.pred.team_picks[0].promoted = undefined;
  put(S, 'soccer', { pre: q }, at('soccer', 600, 0, 0));
  T('8c. a handicap goes by its own name on Top picks, in the second panel, in a combo\'s leg; on the folded button by its line alone', () => { S.cur.game.status = 'scheduled'; S.cur.game.dateTime = new Date(Date.now() + 3600e3).toISOString(); const t = mkOfRow(S.topHtml(q.pred, q)), l = S.sgpLegTxt(q, 'T1A'), p = (S.d2Set({ key: 'soccer:77', tab: 'team' }), d2t(S.d2Html())), b = S.icLine && S.icLine({ ...q.pred.team_picks[0], promoted: true }, false, q); return [t.some(x => /^Handicap/.test(x[0]) && x[1] === 'RIV +1.5') && /^Handicap: RIV [+]1\.5/.test(l) && p.some(x => /^Handicap: RIV [+]1\.5/.test(x)) && b === 'RIV +1.5', [t, l, p, b]]; });
  // what waits, in whole points; a quarter's total that fell away is not lost
  const z = mk(S, 'nba', [pick('Total Points', 'Under 226.5', 79), pick('2nd Quarter Total', 'Under 57.5', 86)]);
  T('8d. "Wait for the drop" and "About 4 in 5" say a score in whole points', () => { const out = []; for (const [t, a, h] of [[600, 22, 24], [900, 36, 37], [1200, 47, 49]]) { put(S, 'nba', { pre: z }, at('nba', t, a, h), 88); const B = S.lbBuild(false), w = txt(S.scalpHtml(z, B)) + ' ' + txt(S.tierHtml()); out.push(...[...w.matchAll(/[Oo]n track for (\S+)/g)].map(m => m[1])); } return [out.length > 0 && out.every(x => /^\d+$/.test(x)), out]; });
  T('8e. a quarter\'s total under your bar waits for nothing: it stands in grey under the list, never nowhere; the game\'s own total that waits is not said there too', () => { const g = {}; for (const [t, a, h, P] of [[600, 22, 24, [[22, 24]]], [900, 36, 37, [[28, 29], [8, 8]]], [1200, 47, 49, [[28, 29], [19, 20]]]]) { put(S, 'nba', { pre: z }, at('nba', t, a, h), 89); S.cur.livePeriods = P.map((x, i) => ({ label: ['1st', '2nd'][i], sequence: i + 1, awayTeamScore: x[0], homeTeamScore: x[1] })); const w = txt(S.scalpHtml(z, S.lbBuild(false))), T1 = txt(S.tierHtml()); g[t] = [(txt(S.lbHtml(false)).match(/No line of these at your bar now.*/) || [''])[0], w + T1]; } const x = g[1200]; return [/2nd Quarter Total Under 57\.5 \d+% now, 86% when read/.test(x[0]) && !/2nd Quarter/.test(x[1]) && /Under 226\.5/.test(x[1]) && !/Under 226\.5/.test(x[0]), g]; });
}
done();
