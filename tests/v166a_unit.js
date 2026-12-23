// 1.66.0 (a) — the LR @ TEX watch of Dec 16 2026 (women's college, TEX by 50 at the final): what it found and its five ideas, all made
// up here — a spread poll's line in the briefing, the blowout badge beside "likely done", a ladder's rung once on the Live board, the
// minutes said once, "These 5 minutes"; the cover watch, Real's spread poll priced live, the bench's minutes, when garbage time began,
// and the crowd's split moving on the Polls tab.
//   node tests/v166a_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 1.65.2; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
/** A check whose body may throw (a name the copy lacks): a throw is WRONG, with its message. f → [ok, got]. */
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 44, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener() {}, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const stubDoc = () => { const root = mkEl(); return { createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} } }; };

// ── the made-up game: AWY @ HOM, women's college (four 10-minute quarters) ──
const GID = 7101, A = 11, H = 22, NM = { a: ['AWY', 'Away U', 'Away University'], h: ['HOM', 'Home U', 'Home University'] };
const DT = '2026-12-20T18:00:00.000Z';
const game = (per, mm, ss, a, h, x = {}) => ({ id: GID, sport: 'ncaaw', season: 2027, status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: A, homeTeamId: H, awayTeam: { id: A, key: 'AWY', name: 'Away U' }, homeTeam: { id: H, key: 'HOM', name: 'Home U' }, period: per, periodName: ['', '1st', '2nd', '3rd', '4th'][per], timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h, ...x });
// a box row: [id, team, first, last, seconds played, on the floor?, fouls]
const STAMP0 = Date.parse('2026-12-20T19:40:00.000Z');
const row = (id, tid, first, last, secs, on, pf = 1, N = STAMP0) => ({ id: 9000 + id, sport: 'ncaaw', playerId: id, teamId: tid, gameStatus: 'inprogress', dateTime: DT, minutes: Math.floor(secs / 60), seconds: secs % 60,
  onCourtAt: new Date(on ? N : N - 400000).toISOString(), started: null, statValues: [{ label: 'min', value: Math.floor(secs / 60) }, { label: 'pts', value: 6 }, { label: 'reb', value: 3 }, { label: 'ast', value: 1 }, { label: 'pf', value: pf }],
  player: { id, firstName: first, lastName: last }, team: { key: tid === H ? 'HOM' : 'AWY' } });
// HOM: five starters (the most minutes) on the bench, five of the bench on; AWY: three starters and two of its bench on. m: each side's
// minutes in the order below (the starters first) — each side adds up to five at a time
const HOM_P = [[21, 'Kay', 'Starr'], [22, 'Lia', 'Moss'], [23, 'Ana', 'Reyes'], [24, 'Bo', 'Lund'], [25, 'Cy', 'Hart'], [26, 'Di', 'Vale'], [27, 'Em', 'Cole'], [28, 'Fay', 'Ross'], [29, 'Gia', 'Penn'], [30, 'Hal', 'Ives']];
const AWY_P = [[41, 'Ida', 'Knox'], [42, 'Jo', 'Webb'], [43, 'Kit', 'Lam'], [44, 'Liv', 'Ng'], [45, 'Mo', 'Ott'], [46, 'Nia', 'Pratt'], [47, 'Oda', 'Quin'], [48, 'Pia', 'Rudd'], [49, 'Rae', 'Sims'], [50, 'Sol', 'Tate']];
const box = (homMin, awyMin, homOn, awyOn, N = STAMP0) => [...HOM_P.map((p, i) => row(p[0], H, p[1], p[2], homMin[i], homOn.includes(i), 1, N)), ...AWY_P.map((p, i) => row(p[0], A, p[1], p[2], awyMin[i], awyOn.includes(i), 1, N))];
const mins = a => a.map(m => Math.round(m * 60));
// the break before the 4th (30:00 played: 150 minutes a side) and 4:00 into the 4th (34:00: 170 a side)
const BOX_Q4 = box(mins([27, 26, 25, 24, 23, 7, 6, 6, 6, 0]), mins([25, 25, 25, 25, 25, 7, 6, 6, 6, 0]), [], []);
const BOX_NOW = box(mins([29, 28, 27, 26, 25, 10, 9, 8, 8, 0]), mins([27, 27, 27, 26, 26, 9, 8, 0, 10, 10]), [5, 6, 7, 8, 9], [0, 1, 2, 8, 9], STAMP0 + 600000);
const rec0 = (x = {}) => ({ at: Date.now() - 2 * 3600e3, ver: 'test', kind: 'pre', sport: 'ncaaw', label: 'AWY @ HOM', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  bk: { 21: [0.5, 36], 22: [0.5, 34] },
  pred: { summary: 's', winner: { team: 'HOM', win_probability: 97, projected_score: 'AWY 40 - HOM 90' }, projected_points: { away: 40, home: 90 }, team_picks: [], player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] }, ...x });
const TP = (m, p, c, x = {}) => ({ market: m, pick: p, confidence: c, team: 'game', counts: 'score', reason: 'r', against: 'a', ...x });
const PP = (player, market, pick, line, c = 80, x = {}) => ({ player, market, pick, line, confidence: c, projection: pick === 'under' ? line - 3 : line + 3, range_low: 0, range_high: line + 8, reason: 'r', ...x });

// ── 1. a spread poll reaches the reading with its spread (REAL POLLS) ──
const opt = (id, label, count, pri, ai) => ({ id, odds: null, count, label, pollId: 1, priority: pri, imageKey: 'x', imageCategory: 'emoji', additionalInfo: { odds: null, ...ai }, isLocked: false });
const poll = (id, type, ai, options, x = {}) => ({ poll: { id, type: 'singleselect', size: options.length, locksAt: DT, additionalInfo: { type, ...ai }, gameId: GID, sport: 'ncaaw', deletedAt: null, canWager: true, maxWager: 100, pointSpread: null, homeTeamKey: 'HOM', awayTeamKey: 'AWY', homeTeamId: H, awayTeamId: A, homeMoneyline: null, awayMoneyline: null, options, ...x } });
const post = (id, pollId, text, header) => ({ id, gameId: GID, sport: 'ncaaw', content: { nodes: [{ type: 'Paragraph', children: [{ text, type: 'Text' }] }, { size: 2, type: 'Poll', pollId }] }, additionalInfo: { type: 'x', pollId }, header, commentCount: 0 });
const SPREAD = poll(5501, 'gamewinner', { isMidgame: false, isMoneyline: false }, [opt(1, 'HOM', 1163, 1, { teamId: H }), opt(2, 'AWY', 69, 0, { teamId: A })], { pointSpread: -40.5, spreadTeamId: H, showSpread: true, spreadDisplay: 'HOM by 40.5', secondarySpreadDisplay: 'HOM -40.5' });
const TOTAL = poll(5502, 'totaloverunder', { overUnderAmount: '131.5', isOverUnder: true }, [opt(3, 'Over', 298, 0, { over: true }), opt(4, 'Under', 254, 1, { over: false })]);
const MID = poll(5503, 'midgame', { isMidgame: true, period: 3 }, [opt(5, 'HOM', 300, 1, { teamId: H }), opt(6, 'AWY', 100, 0, { teamId: A })], { pointSpread: -44.5, spreadTeamId: H, showSpread: true, spreadDisplay: 'HOM by 44.5' });
const POSTS = { posts: [post(1, 5501, 'Pick the team to cover the spread', 'Spread'), post(2, 5502, 'Total points', 'Over/under'), post(3, 5503, 'Live spread', 'Spread')] };
{
  const S = load(['brief']);
  const g = { ...game(1, 10, 0, 0, 0), status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString() };
  const d = { game: g, teamIds: [A, H], teamData: [], polls: [SPREAD, TOTAL, MID], posts: POSTS, players: { players: [] }, stats: {}, feeds: [], history: [], teamFeeds: [], teamSplits: {}, splits: {}, extra: {}, key: [], comments: [] };
  let b = ''; try { const x = S.brief(d); b = typeof x === 'string' ? x : (x && x.text) || JSON.stringify(x); } catch (e) { b = `threw ${e.message}`; }
  const sec = (() => { const i = b.indexOf('# REAL POLLS'); return i < 0 ? '' : b.slice(i, b.indexOf('\n#', i + 5) > 0 ? b.indexOf('\n#', i + 5) : undefined); })();
  T('1. REAL POLLS: "Pick the team to cover the spread (HOM by 40.5): HOM 94% | AWY 6%" — Real\'s own spread in its words (it read with no spread)', () => [/Pick the team to cover the spread \(HOM by 40\.5\): HOM 94% \| AWY 6% \(1232 votes\)/.test(sec), sec]);
  T('…a poll posted in play: its spread never added — Real\'s line in play stays a number on "Wait for the drop" (guard)', () => [/Live spread: HOM/.test(sec) && !/44\.5/.test(sec), sec]);
  T('…the total as before: "Total points 131.5" (guard)', () => [/Total points 131\.5: Over 54% \| Under 46%/.test(sec), sec]);
  T('…never a price: no odds, moneyline or "-40.5" of Real\'s (guard)', () => [!!sec && !/odds|moneyline|multiplier|wager|-40\.5/i.test(sec), sec]);
  const S2 = load(['rpSpreadOf', 'rpollsOf']);
  T('…the same guard as the Polls tab\'s: rpSpreadOf names the pre-game spread only', () => [S2.rpSpreadOf(SPREAD.poll) === 'HOM by 40.5' && S2.rpSpreadOf(MID.poll) === '' && S2.rpSpreadOf(TOTAL.poll) === '', [S2.rpSpreadOf(SPREAD.poll), S2.rpSpreadOf(MID.poll)]]);
}

// ── shared: the game on screen in the 4th, HOM up 51 ──
const live = (names = [], store = {}) => load(['cur', 'view', 'settings', 'floorOf', 'frSee', 'mount', ...names], { settings: { totalsHigh: true, minConf: 60, open: true, learn: true }, ...store }, { doc: stubDoc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });
const onScreen = (S, g, bx, data, preds) => { Object.assign(S.cur, { game: g, sport: 'ncaaw', key: `ncaaw:${GID}`, gameId: GID, data, preds: preds || { pre: data, live: null, half: null, live2: null }, phase: 'done', liveBox: bx, liveTeamBox: [], livePeriods: [], liveInjuries: [], boxAt: Date.now() }); };
// Real's minute-by-minute score (a frame a minute: x the share of 40 minutes played)
const frames = list => ({ stats: { differential: { scrubFrames: list.map(([m, a, h]) => ({ x: (m / 40).toFixed(3), awayScore: a, homeScore: h })) } } });

// ── 2. the blowout badge's minutes agree with "likely done" ──
{
  const S = live(['propMinsOf', 'floorRest', 'blowRest']);
  const g = game(4, 6, 0, 31, 82); // (34:00 played, 6:00 left — the last FLOOR_DONE minutes)
  const bx = BOX_NOW.map(r => (r.playerId === 21 ? { ...r, minutes: 29, seconds: 0, statValues: r.statValues.map(v => (v.label === 'min' ? { ...v, value: 29 } : v)) } : r));
  // (1.75.0, C2-4: the card's words come off only where the LIVE line's note has them — a card of the side cut in the newest reading —, so the
  //  reading on screen holds the line the card is of, as it always does on the panel; it had none)
  const recP = () => { const r = rec0(); r.pred.player_props = [PP('Kay Starr', 'Points', 'under', 14.5)]; return r; };
  onScreen(S, g, bx, recP());
  let pm = null; try { pm = S.propMinsOf(PP('Kay Starr', 'Points', 'under', 14.5), rec0(), null); } catch (e) { pm = { err: e.message }; }
  const fr = (() => { try { const b = bx.find(r => r.playerId === 21); return S.floorRest(rec0(), g, bx, b, 'ncaaw', S.blowRest(rec0(), g, bx, b, 'ncaaw', {})); } catch { return null; } })();
  T('(guard) the card calls her likely done: "on the bench in garbage time: HOM up 51, likely done"', () => [!!fr && fr.sat === true && /likely done/.test(fr.txt), fr && fr.txt]);
  const m = /about (\d+) min/.exec(pm?.b?.txt || '');
  // (1.69.0 (k), item 5 — this expectation changed as the user asked, Dec 17 2026: "Yes go with the recommendation", one blowout note on the
  //  LIVE line in place of the badge — blowHeadHtml, tests/v169k2_unit.js: the card's badge, and its "about N min", are gone; the card keeps
  //  "likely done" (the guard above) and the blowout's kind, which takes the blowout's words off its line.)
  T('2. no blowout badge on her card ("HOM up 51 · Starr about 32 min" is gone) — the blowout kind kept, its words empty', () => [!m && !!pm?.b && pm.b.k === 'blow' && !pm.b.txt, pm]);
  const g2 = game(4, 9, 0, 40, 70), bx2 = BOX_NOW.map(r => ({ ...r, onCourtAt: new Date(STAMP0 + 600000).toISOString() })); // (up 30 with 9:00 left, every starter on: no "likely done")
  onScreen(S, g2, bx2.slice(0, 5).concat(bx2.slice(10, 15)).concat(bx2.slice(5, 10).map(r => ({ ...r, onCourtAt: new Date(STAMP0).toISOString() }))).concat(bx2.slice(15)), recP());
  let pm2 = null; try { pm2 = S.propMinsOf(PP('Kay Starr', 'Points', 'under', 14.5), rec0(), null); } catch (e) { pm2 = { err: e.message }; }
  T('…a starter on the floor in a rout: no blowout badge either (1.69.0 (k): it kept the badge\'s "about N min")', () => [!pm2?.b || pm2.b.k !== 'blow' || !pm2.b.txt || !!pm2.b.ft, pm2]);
}

// ── 3. a ladder's rung once on the Live board ──
{
  const NMH = { a: ['NYR', 'Rangers'], h: ['NJD', 'Devils'] };
  const S = load(['tagBets', 'predHtml', 'mount', 'cur', 'view', 'lbBuild', 'lbHtml', 'liveOf'], { settings: { totalsHigh: false, minConf: 60, open: true, learn: true } }, { doc: stubDoc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });
  const pred = { summary: 's', winner: { team: 'NJD', win_probability: 80, projected_score: 'NYR 2 - NJD 4' }, projected_points: { away: 2.0, home: 4.0 }, poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'], player_props: [], player_projections: [],
    team_picks: [TP('NJD to Win & Over 2.5 Goals', 'Yes', 93), TP('NJD to Win & Over 3.5 Goals', 'Yes', 82), TP('NJD to Win & Over 4.5 Goals', 'Yes', 70), TP('NJD to Win & Over 5.5 Goals', 'Yes', 61)] };
  S.tagBets(pred, NMH, 'nhl');
  const pre = { at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport: 'nhl', label: 'NYR @ NJD', names: NMH, frac: 1, fracRaw: 1, bar: 60, live: null, pred };
  const g = { id: 539, sport: 'nhl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamId: 3, homeTeamId: 1, awayTeam: { key: 'NYR', name: 'Rangers' }, homeTeam: { key: 'NJD', name: 'Devils' }, awayTeamScore: 0, homeTeamScore: 3 };
  S.mount();
  Object.assign(S.cur, { data: pre, preds: { pre, live: null, half: null, live2: null }, game: g, sport: 'nhl', phase: 'done', key: 'nhl:539', liveBox: [], liveTeamBox: [], livePeriods: [], boxAt: Date.now() });
  S.view.tab = 'team'; S.view.userTab = true; S.view.lmode = null;
  let h = ''; try { h = txt(S.lbHtml(false)); } catch (e) { h = `threw ${e.message}`; }
  const lifted = /NJD to Win & Over 3\.5 Goals Yes \d+%/.test(h), sureCard = (h.match(/NJD to Win & Over 2\.5 Goals Yes[^%]*/) || [''])[0];
  // 1.66.0 (a) lifted the next rung onto the list when the 93% rung went to "Rarely miss", and the card it came from stopped naming it.
  //   The user, Dec 17 2026: "i think rarely miss section needs to be removed" — asked, "In the lists, not legs": in 1.69.0 the 93% rung
  //   stays on the list as the ladder's one card (1.65.0 (g)), so nothing is lifted and the card names every other rung.
  T('(guard) NJD 3-0 in the 2nd: no "Rarely miss" section — the ladder is one card, its 2.5 rung, nothing lifted (1.69.0)', () => [!lifted && !/RARELY MISS|rarely miss/i.test(h) && !!sureCard, h.slice(0, 600)]);
  T('3. …the ladder\'s card names the other rungs: "NJD to Win & Over 2.5 Goals Yes · also Over 3.5 · Over 4.5" (1.65.0 (g)\'s words, nothing taken out)', () => [!!sureCard && /· also Over 3\.5 · Over 4\.5/.test(sureCard), sureCard]);
}

// ── 4. the minutes said once; "These 5 minutes" ──
{
  const S = live(['trackHtml', 'propMinsOf', 'liveNumsHtml']);
  const g = game(2, 4, 0, 30, 40), bx = BOX_NOW.map(r => (r.playerId === 26 ? { ...r, minutes: 2, seconds: 13, statValues: r.statValues.map(v => (v.label === 'min' ? { ...v, value: 2 } : v.label === 'pf' ? { ...v, value: 0 } : v)) } : r));
  onScreen(S, g, bx, rec0());
  const t = PP('Di Vale', 'Points', 'over', 8.5);
  let h = ''; try { h = txt(S.trackHtml(t, true, rec0(), { p: 0.4, txt: 'has 2, needs 7 more with ~24 min left (expected ~5.1 more) · on the floor (2:13 played)', done: null })); } catch (e) { h = `threw ${e.message}`; }
  T('4. "has 2 (2 min · no fouls), needs 7 more … · on the floor" — the floor\'s "(2:13 played)" left out beside the chip (it said both)', () => [/has 2 \(2 min · no fouls\)/.test(h) && /on the floor/.test(h) && !/2:13 played/.test(h), h]);
  let n = ''; try { n = txt(S.liveNumsHtml({ kind: 'count', have: 2, more: 5.1, haveTxt: 'has 2', needTxt: 'needs 7 more', note: 'on the floor (2:13 played)', secs: 1440, tot: 2400, ticks: false, line: 8.5, dir: 'over' }, { chip: '2 min · no fouls', b: null })); } catch (e) { n = `threw ${e.message}`; }
  T('…the same on the line with its numbers', () => [/has 2 \(2 min · no fouls\) ?, needs 7 more · on the floor ·/.test(n) && !/played/.test(n), n]);
  let n2 = ''; try { n2 = txt(S.trackHtml(t, true, rec0(), { p: 0.4, txt: 'has 2, needs 7 more · on the floor (2:13 played)', done: null })); } catch (e) { n2 = ''; }
  onScreen(S, g, null, rec0()); let n3 = ''; try { n3 = txt(S.trackHtml(t, true, rec0(), { p: 0.4, txt: 'has 2, needs 7 more · on the floor (2:13 played)', done: null })); } catch (e) { n3 = `threw ${e.message}`; }
  T('…with no chip (no box), the floor keeps its "(2:13 played)" (guard)', () => [/2:13 played/.test(n3) && !!n2, n3]);
}
{
  const store = { settings: { minConf: 60 } }, X = load(['winHtml', 'cur'], store);
  const names = { a: ['FUL'], h: ['TOT'] };
  const pred = { projected_points: { away: 1.4, home: 1.1 }, period_points: [{ period: 'H1', away: 0.6, home: 0.5 }, { period: 'H2', away: 0.8, home: 0.6 }], team_stats: [{ team: 'FUL', stat: 'cards', value: 2.2 }, { team: 'TOT', stat: 'cards', value: 2.0 }], team_picks: [], player_props: [], player_projections: [] };
  const rec = { sport: 'soccer', at: 5, pred, names, frac: 1, fracRaw: 1, live: null, label: 'FUL @ TOT' };
  const g0 = { id: 31, sport: 'soccer', status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeamScore: 0, homeTeamScore: 0 };
  Object.assign(X.cur, { sport: 'soccer', key: 'soccer:31', game: g0, data: rec, liveBox: [], liveTeamBox: [], livePeriods: [] });
  const tb = [{ teamId: 1, statValues: [{ label: 'yellow', value: '1' }, { label: 'red', value: '0' }] }, { teamId: 2, statValues: [{ label: 'yellow', value: '1' }, { label: 'red', value: '0' }] }];
  const at = min => { Object.assign(X.cur, { game: { ...g0, status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 }, liveTeamBox: tb }); return txt(X.winHtml(rec)); };
  const l1 = at(60), l2 = at(63);
  T('(guard) a window just opened: "Next 10 minutes · 60\'–70\'"', () => [/Next 10 minutes · 60'–70' · A goal/.test(l1), l1]);
  T('4b. …under way: "These 10 minutes · 60\'–70\'" (it said "Next 10 minutes" for a window begun)', () => [/These 10 minutes · 60'–70' · A goal/.test(l2) && !/Next 10 minutes · 60'–70'/.test(l2), l2]);
}

// ── 5. the cover watch on the Spread tile; when garbage time began on the Total tile ──
const FR_NOW = [[0, 0, 0], [10, 8, 25], [20, 18, 40], [30, 25, 70], [31, 25, 73], [32, 26, 75], [33, 28, 77], [34, 29, 80], [35, 30, 81], [36, 31, 82], [37, 34, 84], [38, 38, 85], [39, 40, 91]];
{
  const S = live(['coverWatchHtml', 'gtTotHtml', 'ladSpread', 'ladTot', 'mbLoad']);
  const r = rec0({ pred: { ...rec0().pred, team_picks: [TP('Spread', 'HOM -50.5', 70, { team: 'HOM' })] } });
  const g = game(4, 1, 0, 40, 91); // (39:00 played: HOM up 51 with 1:00 left)
  const bx = BOX_NOW; // (HOM's five starters on the bench)
  onScreen(S, g, bx, r); S.frSee(GID, frames(FR_NOW)); S.floorOf(bx);
  let cw = ''; try { cw = txt(S.coverWatchHtml(r, g, 'ncaaw', NM, 'spread||game')); } catch (e) { cw = `threw ${e.message}`; }
  T('5. the Spread tile late in a rout: "HOM −50.5: up 51 with 1:00 left — the bench is on, AWY scored 9 to HOM\'s 9 in the last 3 min"', () => [cw === "HOM −50.5: up 51 with 1:00 left — the bench is on, AWY scored 9 to HOM's 9 in the last 3 min", cw]);
  let sp = ''; try { sp = txt(S.ladSpread(r)?.html); } catch (e) { sp = `threw ${e.message}`; }
  T('…on the tile itself, under its head', () => [/HOM −50\.5: up 51 with 1:00 left/.test(sp), sp.slice(0, 300)]);
  const far = game(4, 1, 0, 30, 91); // (up 61: ten past the line)
  T('…not when the lead is far from every line shown (guard)', () => [txt(S.coverWatchHtml(r, far, 'ncaaw', NM, 'spread||game')) === '', null]);
  const early = game(4, 9, 0, 29, 80);
  T('…nor before the last 8 minutes (guard)', () => [txt(S.coverWatchHtml(r, early, 'ncaaw', NM, 'spread||game')) === '', null]);
  const r2 = rec0({ rpolls: { at: Date.now() - 3 * 3600e3, l: [{ id: 5501, h: 'Spread', q: 'Pick the team to cover the spread', sd: 'HOM by 49.5', o: [{ l: 'AWY', n: 69, s: 'a' }, { l: 'HOM', n: 1163, s: 'h' }] }] } });
  onScreen(S, g, bx, r2);
  T('…Real\'s own spread poll is a line too: "HOM −49.5: up 51 …"', () => { const x = txt(S.coverWatchHtml(r2, g, 'ncaaw', NM, 'spread||game')); return [/^HOM −49\.5: up 51 with 1:00 left/.test(x), x]; });
  { // a line only your ★ mark holds is yours: drawn .nolog (never in the watch log); a line shown is not
    const S3 = live(['coverWatchHtml'], { [`mine:ncaaw:${GID}`]: { l: [{ r: 1, ref: 'T1', b: ['spread||game', 'h', -51] }], rs: {} } });
    onScreen(S3, g, bx, r);
    let h3 = '', h4 = ''; try { h3 = String(S3.coverWatchHtml(r, g, 'ncaaw', NM, 'spread||game')); } catch (e) { h3 = `threw ${e.message}`; }
    const S4 = live(['coverWatchHtml']); onScreen(S4, g, bx, r); try { h4 = String(S4.coverWatchHtml(r, g, 'ncaaw', NM, 'spread||game')); } catch (e) { h4 = `threw ${e.message}`; }
    T('…a nearer line only your ★ holds: "HOM −51 …" drawn .nolog; the line shown is not (guard on the second)', () => [/^<div class="lw nolog"/.test(h3) && /HOM −51: up 51/.test(txt(h3)) && /^<div class="lw"/.test(h4), [h3.slice(0, 40), h4.slice(0, 40)]]);
  }
  // when garbage time began: HOM up 22 at the half, 45 at 30:00 (the 2nd half, 25+) — Real's frames say so from the start of the 4th
  let gt = ''; onScreen(S, g, bx, r); try { gt = txt(S.gtTotHtml(g, 'ncaaw')); } catch (e) { gt = `threw ${e.message}`; }
  T('5b. the Total tile: "garbage time since Q4 10:00 — 36 points in it" (Real\'s frames: 25-70 at the start of the 4th)', () => [gt === 'garbage time since Q4 10:00 — 36 points in it', gt]);
  let tt = ''; try { tt = txt(S.ladTot(r)?.html); } catch (e) { tt = `threw ${e.message}`; }
  T('…on the tile itself', () => [/garbage time since Q4 10:00 — 36 points in it/.test(tt), tt.slice(0, 300)]);
  const S2 = live(['gtTotHtml']); const g1 = game(4, 7, 40, 30, 80), g3 = game(4, 5, 0, 34, 90);
  T('…with no frames: from this tab\'s first sighting — "since Q4 7:40", the points since', () => { onScreen(S2, g1, null, r); const a1 = txt(S2.gtTotHtml(g1, 'ncaaw')); onScreen(S2, g3, null, r); const a3 = txt(S2.gtTotHtml(g3, 'ncaaw')); return [a1 === 'garbage time since Q4 7:40 — 0 points in it' && a3 === 'garbage time since Q4 7:40 — 14 points in it', [a1, a3]]; });
  const close = game(4, 7, 0, 60, 75); onScreen(S2, close, null, r);
  T('…none when the game is not in garbage time (guard)', () => [txt(S2.gtTotHtml(close, 'ncaaw')) === '', null]);
}

// ── 6. the bench's minutes on a starter's prop card ──
{
  const S = live(['benchNoteHtml', 'trackHtml']);
  const g = game(4, 6, 0, 31, 82);
  onScreen(S, g, BOX_Q4, rec0()); S.floorOf(BOX_Q4); // (the box at the break before the 4th — none on the floor, its minutes kept)
  onScreen(S, g, BOX_NOW, rec0()); S.floorOf(BOX_NOW);
  let b = ''; try { b = txt(S.benchNoteHtml(PP('Kay Starr', 'Points', 'under', 14.5), rec0())); } catch (e) { b = `threw ${e.message}`; }
  T('6. a starter\'s card in a rout: "HOM\'s bench: 10 of 20 player-minutes in the 4th"', () => [b === "HOM's bench: 10 of 20 player-minutes in the 4th", b]);
  let h = ''; try { h = txt(S.trackHtml(PP('Kay Starr', 'Points', 'under', 14.5), true, rec0(), { p: 0.9, txt: 'has 6, must stay under 14.5', done: null })); } catch (e) { h = `threw ${e.message}`; }
  T('…on the card\'s live line', () => [/HOM's bench: 10 of 20 player-minutes in the 4th/.test(h), h]);
  T('…not on a bench player\'s card (guard)', () => [txt(S.benchNoteHtml(PP('Di Vale', 'Points', 'over', 4.5), rec0())) === '', null]);
  const S2 = live(['benchNoteHtml']); onScreen(S2, g, BOX_NOW, rec0()); S2.floorOf(BOX_NOW);
  T('…none when this tab saw too little of the 4th (no box from its start) (guard)', () => [txt(S2.benchNoteHtml(PP('Kay Starr', 'Points', 'under', 14.5), rec0())) === '', null]);
  const calm = game(4, 6, 0, 70, 80); onScreen(S, calm, BOX_NOW, rec0());
  T('…none outside garbage time (guard)', () => [txt(S.benchNoteHtml(PP('Kay Starr', 'Points', 'under', 14.5), rec0())) === '', null]);
}

// ── 7. the Polls tab: Real's spread priced now; the crowd's split read again ──
const RP = { at: Date.now() - 2 * 3600e3, l: [{ id: 5501, h: 'Spread', q: 'Pick the team to cover the spread', sd: 'HOM by 40.5', o: [{ l: 'AWY', n: 69, s: 'a' }, { l: 'HOM', n: 1163, s: 'h' }] }, { id: 5502, h: 'Over/under', q: 'Total points 131.5', o: [{ l: 'Over', n: 298 }, { l: 'Under', n: 254 }] }] };
{
  const S = live(['rpSpreadNowHtml', 'rpollsHtml', 'predHtml']);
  const r = rec0({ rpolls: RP });
  const pre = { ...game(1, 10, 0, 0, 0), status: 'scheduled' };
  onScreen(S, pre, null, r);
  T('before the game: the poll\'s spread priced by the reading\'s numbers as at the start (1.66.1 — the 1.66.0 guard said none)', () => { const t = txt(S.rpSpreadNowHtml(RP.l[0], r)); return [/^Real's poll: HOM by 40\.5 — \d+% by the reading's numbers$/.test(t), t]; });
  const g = game(4, 3, 0, 40, 82); onScreen(S, g, null, r);
  let x = ''; try { x = txt(S.rpSpreadNowHtml(RP.l[0], r)); } catch (e) { x = `threw ${e.message}`; }
  T('7. in play: "Real\'s poll: HOM by 40.5 — N% now", priced as a spread card is', () => [/^Real's poll: HOM by 40\.5 — \d+% now$/.test(x) && +/(\d+)%/.exec(x)[1] >= 70, x]);
  let tab = ''; try { tab = txt(S.rpollsHtml(r, [], () => '')); } catch (e) { tab = `threw ${e.message}`; }
  T('…on the Polls tab, under the poll', () => [/Pick the team to cover the spread · HOM by 40\.5 .*Real's poll: HOM by 40\.5 — \d+% now/.test(tab), tab.slice(0, 300)]);
  const fin = { ...game(4, 0, 0, 40, 80), status: 'closed', isClosed: true }; onScreen(S, fin, null, r);
  T('…at the final: "HOM didn\'t cover" (40 by 40)', () => { const y = txt(S.rpSpreadNowHtml(RP.l[0], r)); return [/HOM didn't cover/.test(y), y]; });
}
(async () => {
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  const reads = [], methods = [];
  let votes = { 5501: [69, 1163], 5502: [330, 270] }, lock = { 5501: '2099-01-01T00:00:00.000Z', 5502: '2099-01-01T00:00:00.000Z' };
  const f = async (url, init) => { const p = new URL(url).pathname; reads.push(p); methods.push(String((init && init.method) || 'GET').toUpperCase());
    let body = {};
    const id = /^\/polls\/(\d+)$/.exec(p)?.[1];
    if (id === '5501') body = poll(5501, 'gamewinner', { isMidgame: false }, [opt(1, 'HOM', votes[5501][1], 1, { teamId: H, odds: -5000 }), opt(2, 'AWY', votes[5501][0], 0, { teamId: A, odds: '+2000' })], { showSpread: true, spreadDisplay: 'HOM by 40.5', locksAt: lock[5501], homeMoneyline: -5000 });
    else if (id === '5502') body = poll(5502, 'totaloverunder', { overUnderAmount: '131.5' }, [opt(3, 'Over', votes[5502][0], 0, { over: true }), opt(4, 'Under', votes[5502][1], 1, { over: false })], { locksAt: lock[5502] });
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
  let S = null;
  try {
    S = load(['rpPoll', 'rpNowHtml', 'rpollsHtml', 'cur', 'view', 'settings', 'wrappedFetch', 'mount'], { settings: { totalsHigh: true, minConf: 60, open: true, learn: true } },
      { fetch: f, doc: stubDoc(), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)) });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); reads.length = 0; methods.length = 0;
    const r = rec0({ rpolls: RP }), pre = { ...game(1, 10, 0, 0, 0), status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString() };
    onScreen(S, pre, null, r); S.view.open = true; S.view.tab = 'team';
    await S.rpPoll();
    T('(guard) the Team picks tab: no read of Real\'s polls', () => [reads.length === 0, reads]);
    S.view.tab = 'polls';
    await S.rpPoll();
    T('8. the Polls tab shows the game on screen: one poll read again — GET /polls/5501', () => [reads.length === 1 && reads[0] === '/polls/5501' && methods.every(m => m === 'GET'), reads]);
    await S.rpPoll();
    T('…one poll a turn: the next is the other poll', () => [reads.length === 2 && reads[1] === '/polls/5502', reads]);
    await S.rpPoll();
    T('…each at most once a minute (the chat\'s cadence): nothing more now', () => [reads.length === 2, reads]);
    let tab = ''; try { tab = txt(S.rpollsHtml(r, [{ poll: 'Total points 131.5', pick: 'Over', confidence: 58 }], (t, i, real) => `<div>PICK ${real}</div>`)); } catch (e) { tab = `threw ${e.message}`; }
    T('…the crowd\'s move under the pick: "Real\'s crowd now: Over 54% → 55% since the reading · 600 votes (+48)"', () => [/Real's crowd now: Over 54% → 55% since the reading · 600 votes \(\+48\)/.test(tab), tab.slice(0, 400)]);
    T('…and under a poll with no pick, its most-voted option: "HOM 94% → 94% … · no new votes"', () => [/Real's crowd now: HOM 94% → 94% since the reading · 1,232 votes · no new votes/.test(tab), tab.slice(0, 600)]);
    T('…kept in this tab only: nothing stored, never a price on the tab (guard)', () => [!JSON.stringify(S.store || {}).includes('5501') && !/odds|moneyline|-5000|\+2000/i.test(tab), Object.keys(S.store || {})]);
    S.view.open = false; reads.length = 0;
    const SS = S; // (another minute on: the panel folded — nothing)
    const at0 = Date.now; Date.now = () => at0() + 61000;
    try {
      await SS.rpPoll();
      T('…the panel folded: no read (guard)', () => [reads.length === 0, reads]);
      SS.view.open = true; onScreen(SS, { ...game(1, 9, 0, 2, 0) }, null, r);
      await SS.rpPoll();
      T('…the game under way: a poll posted before it is never read again', () => [reads.length === 0, reads]);
    } finally { Date.now = at0; }
  } catch (e) { check('the Polls tab read again (the run)', false, `threw: ${e && e.stack}`); }
  done();
  process.exit(process.exitCode || 0);
})();
