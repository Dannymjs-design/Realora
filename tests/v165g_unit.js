// 1.65.0 (g) — a combo's rungs folded into one card; Real's polls and the crowd's split on the Polls tab. Made-up fixtures.
//   node tests/v165g_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 1.64.5; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
/** A check whose body may throw (a name the copy lacks): a throw is WRONG, with its message. f → [ok, got]. */
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 44, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener() {}, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const stubDoc = () => { const root = mkEl(); return { createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} } }; };

// ── 1. a winner joined to the total: its rungs are one question ──
const NM = { a: ['NYR', 'Rangers', 'New York Rangers'], h: ['NJD', 'Devils', 'New Jersey Devils'] };
const TP = (m, p, c, x = {}) => ({ market: m, pick: p, confidence: c, team: 'game', counts: 'score', reason: 'r', against: 'a', ...x });
const cards = () => load(['tagBets', 'sorted', 'teamRow', 'foldedHtml', 'lbQuestion', 'cur', 'view', 'settings', 'comboRung'], { settings: { totalsHigh: false, minConf: 60 } });
const sortedOf = (S, picks) => { const pred = { team_picks: picks, player_props: [] }; S.tagBets(pred, NM, 'nhl'); S.cur.data = { sport: 'nhl', names: NM, pred, label: 'NYR @ NJD' }; S.cur.sport = 'nhl'; return { pred, R: S.sorted(pred.team_picks) }; };
const winRows = R => R.show.filter(t => /to Win|Moneyline/.test(t.market));

{ // NYR @ NJD: "NJD to Win & Under 6.5" and "… Under 5.5", both at 83% — one card, the safer rung, naming the other
  const S = cards();
  const { pred, R } = sortedOf(S, [TP('NJD to Win & Under 6.5 Goals', 'Yes', 83), TP('NJD to Win & Under 5.5 Goals', 'Yes', 83), TP('Total Goals', 'Under 6.5', 80)]);
  T('the two rungs (6.5 and 5.5, both Yes at 83%) show as one row — the 6.5, the safer rung on a tie', () => { const w = winRows(R); return [w.length === 1 && /6\.5/.test(w[0].market), w.map(t => t.market)]; });
  T('…the 5.5 folded into it as another line of the same bet ("rung")', () => { const f = R.folded.find(x => /5\.5/.test(x.t.market)); return [!!f && f.why === 'rung' && /6\.5/.test(f.into?.market || ''), R.folded.map(x => [x.t.market, x.why])]; });
  T('…the game\'s own Total Goals row is left alone (guard)', () => [R.show.some(t => t.market === 'Total Goals'), R.show.map(t => t.market)]);
  T('…both keep their own line in their key — one bet a line for the no-chasing check, ★ and the grading (guard)', () => [pred.team_picks[0].yn_bet?.k === 'combo|h|under|6.5' && pred.team_picks[1].yn_bet?.k === 'combo|h|under|5.5', pred.team_picks.map(t => t.yn_bet?.k)]);
  T('…the saved list keeps all three, the folded one too (guard)', () => [pred.team_picks.length === 3, pred.team_picks.length]);
  const row = txt(S.teamRow(winRows(R)[0] || pred.team_picks[0]));
  T('its card names the other rung: "· also Under 5.5 83%"', () => [/NJD to Win & Under 6\.5 Goals Yes · also Under 5\.5 83%/.test(row), row.slice(0, 160)]);
  const fh = txt(S.foldedHtml(R, false));
  T('the folded list says what it folded into, question and answer: "another line of the same bet as NJD to Win & Under 6.5 Goals · Yes"', () => [/another line of the same bet as NJD to Win & Under 6\.5 Goals · Yes/.test(fh), fh.slice(0, 220)]);
}

{ // a fold into a Yes / No row (two rows of one line) says its question, never a bare "Yes"
  const S = cards();
  const { R } = sortedOf(S, [TP('NJD to Win & Under 6.5 Goals', 'Yes', 83), TP('NJD to Win & Under 6.5 Goals', 'Yes', 74)]);
  const fh = txt(S.foldedHtml(R, false));
  T('the same combo twice: "the same bet as NJD to Win & Under 6.5 Goals · Yes", never "as Yes"', () => [/same bet as NJD to Win & Under 6\.5 Goals · Yes/.test(fh) && !/ as Yes\b/.test(fh), fh.slice(0, 200)]);
}

{ // the strongest rung is the card; a No ladder folds the same way; the same question worded two ways folds
  const S = cards();
  const { R } = sortedOf(S, [TP('NJD to Win & Under 6.5 Goals', 'Yes', 80), TP('NJD to Win & Under 5.5 Goals', 'Yes', 86)]);
  T('5.5 at 86% and 6.5 at 80%: the 5.5 is the card (the strongest)', () => { const w = winRows(R); return [w.length === 1 && /5\.5/.test(w[0].market), w.map(t => t.market)]; });
  T('…and names "· also Under 6.5 80%"', () => { const w = winRows(R)[0]; const t = w ? txt(S.teamRow(w)) : ''; return [/· also Under 6\.5 80%/.test(t), t.slice(0, 160)]; });
  const N = sortedOf(cards(), [TP('NJD to Win & Over 4.5 Goals', 'No', 75), TP('NJD to Win & Over 5.5 Goals', 'No', 75)]).R;
  T('a No on "NJD to Win & Over 4.5" and on "… Over 5.5", both 75%: one card, the 5.5 (its No is the safer)', () => { const w = winRows(N); return [w.length === 1 && /5\.5/.test(w[0].market) && N.folded.some(f => /4\.5/.test(f.t.market) && f.why === 'rung'), w.map(t => t.market)]; });
  const S2 = cards(), W = sortedOf(S2, [TP('Moneyline & Total', 'NJD & Under 6.5', 82), TP('NJD to Win & Under 5.5 Goals', 'Yes', 84)]);
  T('"Moneyline & Total: NJD & Under 6.5" and "NJD to Win & Under 5.5 Goals: Yes" — one question, one card', () => { const w = winRows(W.R); return [w.length === 1 && W.R.folded.some(f => f.why === 'rung'), { show: w.map(t => `${t.market}: ${t.pick}`), keys: W.pred.team_picks.map(t => t.yn_bet?.k) }]; });
}

{ // what the card names is its own bar's: a pass at another bar between (the learner's, a saved reading's own) changes nothing on it
  const S = cards();
  const { pred, R } = sortedOf(S, [TP('NJD to Win & Under 6.5 Goals', 'Yes', 83), TP('NJD to Win & Under 5.5 Goals', 'Yes', 72)]);
  S.sorted(pred.team_picks, 80); // (the 5.5 under this bar: nothing folds at it)
  const w = winRows(R)[0], t = w ? txt(S.teamRow(w)) : '';
  T('a pass at 80% in between: the card at your bar (60%) still names "· also Under 5.5 72%"', () => [/NJD to Win & Under 6\.5 Goals Yes · also Under 5\.5 72%/.test(t), t.slice(0, 160)]);
  S.settings.minConf = 80;
  const t80 = w ? txt(S.teamRow(w)) : '';
  T('…and at a bar of 80% the card names no other rung, nothing folded at it (guard)', () => [!/· also/.test(t80), t80.slice(0, 120)]);
}
{ // an earlier pick kept on its own line wins its ladder, as sorted() keeps it (1.30) — you may hold it
  const S = cards();
  const { R } = sortedOf(S, [TP('NJD to Win & Under 6.5 Goals', 'Yes', 80, { carry: { at: 1 } }), TP('NJD to Win & Under 5.5 Goals', 'Yes', 86)]);
  T('the kept 6.5 (80%) is the card, the stronger 5.5 (86%) folded into it', () => { const w = winRows(R); return [w.length === 1 && /6\.5/.test(w[0].market) && R.folded.some(f => /5\.5/.test(f.t.market) && f.why === 'rung'), w.map(t => t.market)]; });
}
{ // never folded: two sides, an over and an under, a Yes and a No on two lines
  const two = picks => winRows(sortedOf(cards(), picks).R).length;
  T('NYR to Win & Under 6.5 and NJD to Win & Under 5.5: two cards (guard)', () => { const n = two([TP('NYR to Win & Under 6.5 Goals', 'Yes', 83), TP('NJD to Win & Under 5.5 Goals', 'Yes', 83)]); return [n === 2, n]; });
  T('NJD to Win & Over 4.5 and NJD to Win & Under 6.5: two cards (guard)', () => { const n = two([TP('NJD to Win & Over 4.5 Goals', 'Yes', 83), TP('NJD to Win & Under 6.5 Goals', 'Yes', 83)]); return [n === 2, n]; });
  T('a Yes on Under 6.5 and a No on Under 5.5: two cards (guard)', () => { const n = two([TP('NJD to Win & Under 6.5 Goals', 'Yes', 83), TP('NJD to Win & Under 5.5 Goals', 'No', 83)]); return [n === 2, n]; });
}

{ // the Live board: each line its own question first (its own side, its own bar — review of 1.65.0 g), the cards folded after
  const S = cards();
  const { pred } = sortedOf(S, [TP('NJD to Win & Under 6.5 Goals', 'Yes', 83), TP('NJD to Win & Under 5.5 Goals', 'Yes', 83), TP('NYR to Win & Under 5.5 Goals', 'Yes', 70)]);
  const rec = { sport: 'nhl', names: NM, at: 1 };
  T('lbQuestion: the 6.5 and the 5.5 are two questions, each keeping its line, as in 1.64.5 (guard)', () => { const a = S.lbQuestion(pred.team_picks[0], false, false, rec), b = S.lbQuestion(pred.team_picks[1], false, false, rec); return [a === 'T|combo|h|under|6.5' && b === 'T|combo|h|under|5.5', [a, b]]; });
  T('…the other side\'s combo another (guard)', () => { const a = S.lbQuestion(pred.team_picks[1], false, false, rec), b = S.lbQuestion(pred.team_picks[2], false, false, rec); return [a !== b, [a, b]]; });
}
{ // the board drawn: the pre-game reading's 6.5 and the in-game reading's 5.5, both at the bar (NJD 2-0 in the 3rd)
  const S = load(['tagBets', 'predHtml', 'mount', 'cur', 'view', 'lbBuild'], { settings: { totalsHigh: false, minConf: 60, open: true, learn: true } }, { doc: stubDoc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });
  const base = (at, picks, live) => { const pred = { summary: 's', winner: { team: 'NJD', win_probability: 64, projected_score: 'NYR 2 - NJD 3' }, projected_points: { away: 2.2, home: 3.1 }, team_picks: picks, player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] }; S.tagBets(pred, NM, 'nhl'); return { at, ver: 'test', kind: live ? 'live' : 'pre', sport: 'nhl', label: 'NYR @ NJD', names: NM, frac: live ? 0.4 : 1, fracRaw: live ? 0.4 : 1, bar: 60, live: live || null, pred }; };
  const pre = base(Date.now() - 3 * 3600e3, [TP('NJD to Win & Under 6.5 Goals', 'Yes', 83), TP('NJD to Win & Under 5.5 Goals', 'Yes', 80)]);
  const live = base(Date.now() - 20 * 60000, [TP('NJD to Win & Under 5.5 Goals', 'Yes', 83)], { away: 0, home: 2, period: '2nd' });
  const g = { id: 539, sport: 'nhl', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: 11, timeRemainingSeconds: 16, awayTeamScore: 0, homeTeamScore: 2, awayTeamId: 3, homeTeamId: 1, awayTeam: { key: 'NYR', name: 'Rangers' }, homeTeam: { key: 'NJD', name: 'Devils' } };
  S.mount();
  Object.assign(S.cur, { data: live, preds: { pre, live, half: null, live2: null }, game: g, sport: 'nhl', phase: 'done', key: 'nhl:539', liveBox: [], liveTeamBox: [], livePeriods: [], boxAt: Date.now() });
  S.view.tab = 'team'; S.view.userTab = true; S.view.lmode = null;
  let B = null; try { B = S.lbBuild(false); } catch { B = null; }
  const combos = (B?.show || []).filter(x => /to Win/.test(x.t?.market || ''));
  T('the Live board: one card for the two rungs', () => [combos.length === 1, (B?.show || []).map(x => [x.t?.market, x.pct])]);
  const h = txt(S.predHtml());
  T('…naming the other: "NJD to Win & Under 5.5 Goals Yes · also Under 6.5"', () => [/NJD to Win & Under 5\.5 Goals Yes · also Under 6\.5/.test(h), (h.match(/NJD to Win[^%]{0,80}%/g) || []).slice(0, 4)]);
  T('…never its own line again (the pre-game reading\'s Under 5.5 too): "· also Under 6.5" alone', () => [/· also Under 6\.5 /.test(h) && !/· also[^%]{0,40}Under 5\.5/.test(h), (h.match(/· also[^%]{0,60}/g) || [])]);
}

// (review of 1.65.0 g) the game on screen in play — boards and cards from two readings
const boardOf = (picksPre, picksLive, gx, set = {}, lv = { away: 0, home: 2, period: '2nd' }) => {
  const S = load(['tagBets', 'predHtml', 'mount', 'cur', 'view', 'lbBuild', 'liveOf'], { settings: { totalsHigh: false, minConf: 60, open: true, learn: true, ...set } }, { doc: stubDoc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });
  const base = (at, picks, live) => { const pred = { summary: 's', winner: { team: 'NJD', win_probability: 64, projected_score: 'NYR 2 - NJD 3' }, projected_points: { away: 2.2, home: 3.1 }, team_picks: picks, player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] }; S.tagBets(pred, NM, 'nhl'); return { at, ver: 'test', kind: live ? 'live' : 'pre', sport: 'nhl', label: 'NYR @ NJD', names: NM, frac: live ? 0.4 : 1, fracRaw: live ? 0.4 : 1, bar: 60, live: live || null, pred }; };
  const pre = base(Date.now() - 3 * 3600e3, picksPre), live = picksLive ? base(Date.now() - 20 * 60000, picksLive, lv) : null;
  const g = { id: 539, sport: 'nhl', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', awayTeamId: 3, homeTeamId: 1, awayTeam: { key: 'NYR', name: 'Rangers' }, homeTeam: { key: 'NJD', name: 'Devils' }, ...gx };
  S.mount();
  Object.assign(S.cur, { data: live || pre, preds: { pre, live, half: null, live2: null }, game: g, sport: 'nhl', phase: 'done', key: 'nhl:539', liveBox: [], liveTeamBox: [], livePeriods: [], boxAt: Date.now() });
  S.view.tab = 'team'; S.view.userTab = true; S.view.lmode = null;
  return S;
};
{ // a folded rung the score has settled: said so on the card, never its % as read (NYR 2-4 NJD with 4:16 left: six goals, the 5.5 lost)
  const S = boardOf([TP('NJD to Win & Under 6.5 Goals', 'Yes', 83), TP('NJD to Win & Under 5.5 Goals', 'Yes', 80)], null, { timeRemainingMinutes: 4, timeRemainingSeconds: 16, awayTeamScore: 2, homeTeamScore: 4 }, { liveBoard: false });
  S.view.board = false; S.view.lmode = null;
  let h = ''; try { h = txt(S.predHtml()); } catch (e) { h = `threw ${e.message}`; }
  T('in play, the 5.5 lost: the card says "· also ✗ Under 5.5 lost"', () => [/NJD to Win & Under 6\.5 Goals Yes · also ✗ Under 5\.5 lost/.test(h), (h.match(/.{0,40}NJD to Win & Under [56]\.5 Goals Yes.{0,60}/g) || []).slice(0, 3)]);
  T('…never "· also Under 5.5 80%" beside six goals', () => [/· also/.test(h) && !/also Under 5\.5 80%/.test(h), (h.match(/· also.{0,40}/g) || [])]);
  const S2 = boardOf([TP('NJD to Win & Under 6.5 Goals', 'Yes', 83), TP('NJD to Win & Under 5.5 Goals', 'Yes', 80)], null, { status: 'closed', isClosed: true, period: 3, timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 4 }, { liveBoard: false });
  S2.view.board = false;
  let h2 = ''; try { h2 = txt(S2.predHtml()); } catch (e) { h2 = `threw ${e.message}`; }
  T('…at the final (NJD 4-2): "✓ NJD to Win & Under 6.5 Goals Yes · also ✗ Under 5.5 lost"', () => [/✓ NJD to Win & Under 6\.5 Goals Yes · also ✗ Under 5\.5 lost/.test(h2), (h2.match(/.{0,20}NJD to Win & Under 6\.5 Goals Yes.{0,50}/g) || []).slice(0, 2)]);
}
{ // the board: a Yes on one line and a No on another can both win (NJD by exactly 6 goals) — each line keeps its own side
  const S = boardOf([TP('NJD to Win & Under 6.5 Goals', 'Yes', 83)], [TP('NJD to Win & Under 5.5 Goals', 'No', 64)], { timeRemainingMinutes: 12, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 4 }, {}, { away: 1, home: 4, period: '3rd' });
  let B = null; try { B = S.lbBuild(false); } catch { B = null; }
  T('NJD 4-1, 12:00 left: the pre-game reading\'s "Under 6.5 · Yes" stays a card at 71%, not put out of sight by the No on 5.5 (guard)', () => { const c = (B?.show || []).find(x => /Under 6\.5/.test(x.t?.market || '') && x.t?.pick === 'Yes'); return [!!c && c.pct >= 60, { show: (B?.show || []).map(x => [x.t?.market, x.t?.pick, x.pct]), held: (B?.held || []).map(x => [x.t?.market, x.t?.pick]) }]; });
  const S2 = boardOf([TP('NJD to Win & Under 6.5 Goals', 'Yes', 83)], [TP('NJD to Win & Under 5.5 Goals', 'No', 64)], { timeRemainingMinutes: 13, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 4 }, {}, { away: 1, home: 4, period: '3rd' });
  let B2 = null; try { B2 = S2.lbBuild(false); } catch { B2 = null; }
  T('…with 13:00 left both at the bar: two cards, the Yes and the No, never folded (guard)', () => { const w = (B2?.show || []).filter(x => /to Win/.test(x.t?.market || '')); return [w.length === 2 && w.some(x => x.t.pick === 'No') && w.some(x => x.t.pick === 'Yes'), w.map(x => [x.t.market, x.t.pick, x.pct])]; });
}
{ // the board: one ladder worded two ways — "Moneyline & Total" (a total: the 85% bar) and "NJD to Win & … · Yes" (your bar); each line keeps its own bar
  const S = boardOf([TP('Moneyline & Total', 'NJD & Under 6.5', 88)], [TP('NJD to Win & Under 5.5 Goals', 'Yes', 83)], { timeRemainingMinutes: 11, timeRemainingSeconds: 16, awayTeamScore: 0, homeTeamScore: 2 }, { totalsHigh: true });
  let B = null; try { B = S.lbBuild(false); } catch { B = null; }
  const w = (B?.show || []).filter(x => /to Win|Moneyline/.test(x.t?.market || ''));
  T('⚙ Totals need 85% on, NJD 2-0: one card, the newest reading\'s "NJD to Win & Under 5.5 Goals · Yes" at 83% (1.70.1 (n)\'s first build R1: 77% — the pull walk lifts the 3rd from its start at two apart, NYR\'s extra attacker and NJD\'s empty-netter —; R2: the reading\'s rest leaves out the league\'s share of goals into an empty net the walk adds itself, 83% again; 1.70.1 (n): the 3rd by the game\'s state, 84% — a side 2-0 up with 11:16 left won with 5 goals or fewer in 93% / 89% of two seasons\' games, 43 / 26 of them)', () => [w.length === 1 && /Under 5\.5/.test(w[0].t.market) && w[0].pct === 84, (B?.show || []).map(x => [x.t?.market, x.t?.pick, x.pct])]);
  let h = ''; try { h = S.predHtml(); } catch (e) { h = `threw ${e.message}`; }
  T('…naming the other line: "· also Under 6.5", and its badge\'s title "also Under 6.5 97%", never a bare "Yes"', () => [/NJD to Win &amp; Under 5\.5 Goals<\/span><b>Yes<\/b> <span class="cmb-also dim"[^>]*>· also Under 6\.5</.test(h) && (/title="from the [^"]*· also Under 6\.5 \d+%"/.test(h) || !/class="badge2" title="from the/.test(h)) /* (1.70.7 F9: the reading's badge — and its title — only when its score isn't the game's now; the card's own "· also Under 6.5" stays) */, (h.match(/title="from the [^"]*"/g) || []).slice(0, 2)]);
}

// ── 2. Real's polls, with the crowd's split, on the Polls tab ──
const opt = (id, label, count, pri, ai, x = {}) => ({ id, odds: null, count, label, pollId: 1, priority: pri, imageKey: 'x', imageCategory: 'emoji', additionalInfo: { odds: null, ...ai }, isLocked: false, ...x });
const poll = (id, type, ai, options, x = {}) => ({ poll: { id, type: 'singleselect', size: options.length || 1, locksAt: '2026-12-16T01:00:00.000Z', additionalInfo: { type, ...ai }, gameId: 9, sport: 'nba', winningPollOptionId: null, deletedAt: null,
  canWager: true, maxWager: 100, minWager: 0, isPush: false, pointSpread: '5.5', homeTeamKey: 'CLE', awayTeamKey: 'SAS', homeTeamId: 12, awayTeamId: 24, homeMoneyline: 168, awayMoneyline: -205, drawMoneyline: null, spreadTeamId: null, options,
  showSpread: false, spreadDisplay: null, secondarySpreadDisplay: null, canViewResults: false, ...x }, response: null });
const post = (id, pollId, text, header, commentCount = 0) => ({ id, gameId: 9, sport: 'nba', content: { nodes: [{ type: 'Paragraph', children: [{ text, type: 'Text' }] }, { size: 2, type: 'Poll', pollId }] }, additionalInfo: { type: 'x', pollId }, header, commentCount });
const POSTS = { posts: [post(1, 415600, 'Total points 227.5', 'Over/under'), post(2, 414641, 'Pick the team to cover the spread', 'Spread'), post(3, 414640, 'Player to get 2+ threes', 'Stat'), post(4, 500, 'More points in the game', 'Head-to-head'), post(5, 501, 'Total rebounds', 'Over/under')] };
const POLLS = [poll(415600, 'totaloverunder', { overUnderAmount: '227.5', isOverUnder: true }, [opt(1, 'Under', 625, 1, { over: false }), opt(2, 'Over', 2375, 0, { over: true })]),
  poll(414641, 'gamewinner', { isMoneyline: false }, [opt(3, 'SAS', 7656, 0, { teamId: 24 }), opt(4, 'CLE', 1144, 1, { teamId: 12, odds: '+170' }, { odds: '+170', multiplier: 1.7 })], { showSpread: true, spreadDisplay: 'SAS by 5.5', secondarySpreadDisplay: 'SAS -5.5' }),
  poll(414640, 'player', { stat: 'threePointersMade', threshold: 2 }, []),
  poll(500, 'player', { isHeadToHead: true }, [opt(5, 'J. Champagnie', 1430, 0, { playerId: 1 }), opt(6, 'E. Mobley', 1383, 1, { playerId: 2 })]),
  poll(501, 'totaloverunder', { overUnderAmount: '88.5' }, [opt(7, 'Over', 10, 0, { over: true }), opt(8, 'Under', 30, 1, { over: false })], { showSpread: true, spreadDisplay: '<b>CLE</b> -110' }),
  poll(77, 'player', {}, [opt(9, 'Gone', 5, 0, {})], { deletedAt: '2026-12-15T00:00:00Z' })];
const NS = { a: ['SAS', 'Spurs', 'San Antonio Spurs'], h: ['CLE', 'Cavaliers', 'Cleveland Cavaliers'] };

{ // rpollsOf: what the reading keeps of Real's polls — the question, the options in Real's order, the votes; never a price
  const S = load(['rpollsOf']);
  const at = Date.now() - 12 * 60000;
  let rp = null; try { rp = S.rpollsOf({ pollsAt: at, posts: POSTS, polls: POLLS }); } catch { rp = null; }
  const P = id => (rp?.l || []).find(p => p.id === id);
  T('five polls kept (the deleted one left out), with the time Real was read', () => [rp && rp.l.length === 5 && !P(77) && rp.at === at, rp && rp.l.map(p => p.id)]);
  T('no price of Real\'s kept: no moneyline, no odds, no multiplier, no wager', () => { const j = JSON.stringify(rp || {}).replace(/"at":\d+/g, '') /* (the moment it was read: its digits held "168" for a quarter of an hour on Dec 25 2026) */; return [!!rp && !/moneyline|odds|multiplier|wager|\+170|-205|168/i.test(j), j.slice(0, 200)]; });
  T('the over / under: the post\'s question, options in Real\'s order (priority), votes', () => { const p = P(415600); return [p && p.q === 'Total points 227.5' && p.h === 'Over/under' && p.o.map(o => `${o.l}:${o.n}`).join(',') === 'Over:2375,Under:625', p]; });
  T('a line Real\'s post leaves out is added, as the briefing does ("Total rebounds 88.5")', () => { const p = P(501); return [p && p.q === 'Total rebounds 88.5', p && p.q]; });
  T('the spread poll: its options\' sides and Real\'s own line ("SAS by 5.5")', () => { const p = P(414641); return [p && p.sd === 'SAS by 5.5' && p.o[0].s === 'a' && p.o[1].s === 'h' && p.o[1].n === 1144, p]; });
  T('a "spread" that is not a side and a line is never kept — no price from that field', () => { const p = P(501); return [!!p && !('sd' in p), p]; });
  T('a pick-any-player poll: kept with no options', () => { const p = P(414640); return [p && p.any === 1 && p.o.length === 0 && p.q === 'Player to get 2+ threes', p]; });
  const many = poll(600, 'player', { isHeadToHead: true }, Array.from({ length: 10 }, (_, k) => opt(20 + k, `P. Player${k}`, 10, k, { playerId: k })));
  let rm = null; try { rm = S.rpollsOf({ pollsAt: at, posts: { posts: [post(9, 600, 'Most points in the game', 'Head-to-head')] }, polls: [many] }); } catch { rm = null; }
  T('ten options: eight kept, the votes of all ten kept for the shares (tn 100, 2 more)', () => { const p = rm?.l?.[0]; return [p && p.o.length === 8 && p.tn === 100 && p.more === 2, p && { n: p.o.length, tn: p.tn, more: p.more }]; });
  T('…no polls read: nothing kept', () => [S.rpollsOf({ polls: [], posts: POSTS }) === null && S.rpollsOf({}) === null, null]);
}

{ // a poll Real posts in play holds Real's line in play ("Live spread LSU by 41.5"): kept and shown without its number (review of 1.65.0 g)
  const S = load(['rpollsOf', 'rpollsHtml']);
  const NL = { a: ['STO', 'Skyhawks'], h: ['LSU', 'Tigers'] };
  const mid = (id, text, sp) => poll(id, 'midgame', { period: 3, pointSpread: sp, spreadTeamId: 99 }, [opt(31, 'STO', 34, 0, { teamId: 284 }), opt(32, 'LSU', 55, 1, { teamId: 99 })], { awayTeamId: 284, homeTeamId: 99, homeTeamKey: 'LSU', awayTeamKey: 'STO' });
  const winIn = poll(41, 'gamewinner', { isMidgame: true, isMoneyline: false, isPickWinner: true }, [opt(33, 'STO', 20, 0, { teamId: 284, odds: '+900' }, { odds: '+900' }), opt(34, 'LSU', 80, 1, { teamId: 99, odds: -2000 }, { odds: -2000 })], { awayTeamId: 284, homeTeamId: 99 });
  const P1 = { posts: [post(11, 415641, 'Live spread LSU by 41.5', 'Spread'), post(12, 41, 'Pick the winner', 'Winner')] };
  let rp = null; try { rp = S.rpollsOf({ pollsAt: Date.now() - 60000, posts: P1, polls: [mid(415641, 'x', -41.5), winIn] }); } catch { rp = null; }
  const j = JSON.stringify(rp || {});
  T('kept as "Live spread", its number never stored (no 41.5 anywhere in what the reading keeps)', () => [!!rp && rp.l[0]?.q === 'Live spread' && rp.l[0]?.lv === 1 && !/41\.5/.test(j), j.slice(0, 220)]);
  T('…a poll in play with no line in its words ("Pick the winner") kept as it is, no price of it', () => { const p = (rp?.l || []).find(x => x.id === 41); return [!!p && p.q === 'Pick the winner' && !p.lv && !/900|2000|odds/.test(JSON.stringify(p)), p]; });
  let h = ''; try { h = txt(S.rpollsHtml({ rpolls: rp, names: NL }, [], () => '')); } catch (e) { h = `threw ${e.message}`; }
  T('the Polls tab (and with it the watch log) never shows the number: "Live spread STO 38% 34 LSU 62% 55 … posted in play — its line is on Real\'s poll"', () => [/Spread Live spread STO 38% 34 LSU 62% 55 Real's crowd · 89 votes · posted in play — its line is on Real's poll/.test(h) && !/41\.5/.test(h), h.slice(0, 260)]);
  let hp = ''; try { hp = txt(S.rpollsHtml({ rpolls: rp, names: NL }, [{ poll: 'Live spread LSU by 41.5', pick: 'LSU', confidence: 61 }], (t, i, real) => `<div>PICK ${real}</div>`)); } catch (e) { hp = `threw ${e.message}`; }
  T('…a poll pick on it still found: LSU marked "◂ pick"', () => [/PICK STO 38% 34 LSU 62% 55 ◂ pick/.test(hp), hp.slice(0, 200)]);
  let r2 = null; try { r2 = S.rpollsOf({ pollsAt: Date.now(), posts: { posts: [post(11, 415641, 'Live spread LSU by 41.5', 'Spread'), post(13, 415700, 'Live spread LSU by 45.5', 'Spread')] }, polls: [mid(415641, 'x', -41.5), mid(415700, 'x', -45.5)] }); } catch { r2 = null; }
  let h2 = ''; try { h2 = txt(S.rpollsHtml({ rpolls: r2, names: NL }, [{ poll: 'Live spread LSU by 45.5', pick: 'LSU', confidence: 61, crowd: '80% LSU' }], (t, i, real) => `<div>PICK ${real || `Crowd: ${t.crowd}`}</div>`)); } catch (e) { h2 = `threw ${e.message}`; }
  T('…two live spreads, alike without their lines: a pick is matched to neither — its row keeps the reading\'s words', () => [!!r2 && r2.l.length === 2 && /PICK Crowd: 80% LSU/.test(h2) && !/◂ pick/.test(h2), h2.slice(0, 200)]);
}
{ // the Polls tab: the pick on Real's poll, the crowd's votes, and the polls with no pick
  const S = load(['predHtml', 'mount', 'cur', 'view', 'rpollsOf'], { settings: { totalsHigh: false, minConf: 60, open: true, learn: true } }, { doc: stubDoc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });
  let rp = null; try { rp = S.rpollsOf({ pollsAt: Date.now() - 12 * 60000, posts: POSTS, polls: POLLS }); } catch { rp = null; }
  const mkRec = (picks, keep = true) => ({ at: Date.now() - 10 * 60000, ver: 'test', kind: 'pre', sport: 'nba', label: 'SAS @ CLE', names: NS, frac: 1, fracRaw: 1, bar: 60, live: null, ...(keep && rp ? { rpolls: rp } : {}),
    pred: { summary: 's', winner: { team: 'SAS', win_probability: 64 }, projected_points: { away: 117, home: 113 }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'], poll_picks: picks } });
  const PICKS = [{ poll: 'Total points 227.5', pick: 'Under', confidence: 58, crowd: '79% Over / 21% Under' }, { poll: 'More points in the game', pick: 'Julian Champagnie', confidence: 55, crowd: '51% Champagnie' }];
  S.mount();
  const g = { id: 9, sport: 'nba', status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamId: 24, homeTeamId: 12, awayTeam: { key: 'SAS', name: 'Spurs' }, homeTeam: { key: 'CLE', name: 'Cavaliers' } };
  const tab = rec => { Object.assign(S.cur, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: g, sport: 'nba', phase: 'done', key: 'nba:9' }); S.view.tab = 'polls'; S.view.userTab = true; return S.predHtml(); };
  const h = tab(mkRec(PICKS)), t = txt(h);
  T('the over / under pick shows Real\'s poll under it: Over 79% 2,375 · Under 21% 625', () => [/Total points 227\.5 Under 58%.*Over 79% 2,375 Under 21% 625/.test(t), t.slice(0, 400)]);
  T('…the reading\'s option marked on it ("◂ pick" on Under)', () => [/<div class="rpo me"><span>Under<\/span>/.test(h) && /Under 21% 625 ◂ pick/.test(t), (t.match(/[^.]{0,40}◂ pick/g) || [])]);
  T('…the crowd\'s total under it: "Real\'s crowd · 3,000 votes"', () => [/Under 21% 625 ◂ pick Real's crowd · 3,000 votes (?:Real's poll: Under 227\.5 — \d+% by the reading's numbers )?More points/.test(t), (t.match(/Real's crowd[^R]{0,60}/g) || [])]);
  T('…when Real was read, once on top: "The crowd\'s votes on Real\'s polls as read 12m ago"', () => [/(?:chat is talking about|chat — it shows here in a minute\.) .{0,120}The crowd's votes on Real's polls as read 12m ago Total points 227\.5/.test(t) && (t.match(/as read 12m ago/g) || []).length === 1 /* (1.70.7 F35: an empty chat is one dim line) */, (t.match(/.{0,60}as read 12m ago.{0,30}/g) || [])]);
  T('a player\'s poll found by surname and initial: "Julian Champagnie" marks "J. Champagnie"', () => [/J\. Champagnie 51% 1,430 ◂ pick/.test(t), (t.match(/J\. Champagnie[^E]{0,40}/g) || [])]);
  T('the polls with no pick under "Real\'s other polls" — the spread with its line, the sides\' split', () => [/Real's other polls/.test(t) && /Spread Pick the team to cover the spread · SAS by 5\.5 SAS 87% 7,656 CLE 13% 1,144 Real's crowd · 8,800 votes/.test(t), (t.match(/Real's other polls.{0,240}/) || [''])[0]]);
  T('…a pick-any-player poll said so: "Real\'s crowd picks any player — no fixed options"', () => [/Player to get 2\+ threes Real's crowd picks any player — no fixed options/.test(t), null]);
  T('…never a price, never a vote button (guard)', () => [!/\+170|-205|moneyline|multiplier/i.test(h) && !/data-act="[^"]*vote/i.test(h), null]);
  const h0 = txt(tab(mkRec([])));
  T('no poll pick: Real\'s polls still listed — "No poll picks in this reading — Real\'s polls are below, the crowd\'s votes as read 12m ago."', () => [/No poll picks in this reading — Real's polls are below, the crowd's votes as read 12m ago\. Real's polls Over\/under Total points 227\.5/.test(h0), h0.slice(0, 260)]);
  const hOld = txt(tab(mkRec([], false)));
  T('a reading saved without Real\'s polls: the tab as before (guard)', () => [/No poll picks in this reading — Real had no polls on this game when it was read/.test(hOld), hOld.slice(0, 200)]);
  const hOld2 = txt(tab(mkRec(PICKS.slice(0, 1), false)));
  T('…its poll picks with the reading\'s words for the crowd, as before (guard)', () => [/Total points 227\.5 Under 58%/.test(hOld2) && /79% Over \/ 21% Under/.test(hOld2) && !/◂ pick/.test(hOld2), hOld2.slice(0, 260)]);
  const hNo = txt(tab(mkRec([{ poll: 'Total points 231.5', pick: 'Under', confidence: 58, crowd: '60% Over' }])));
  T('a pick on another line is not that poll\'s: "Total points 231.5" keeps the reading\'s words, the 227.5 poll is listed apart', () => [/Total points 231\.5 Under 58%.*60% Over/.test(hNo) && /Real's other polls.*Total points 227\.5/.test(hNo), hNo.slice(0, 300)]);
  let rpl = null; try { rpl = S.rpollsOf({ pollsAt: Date.now() - 60000, posts: { posts: [post(21, 415865, 'Live spread SAS by 1.0', 'Spread')] }, polls: [poll(415865, 'midgame', { period: 4, pointSpread: 1, spreadTeamId: 24 }, [opt(41, 'SAS', 2402, 0, { teamId: 24 }), opt(42, 'CLE', 934, 1, { teamId: 12 })])] }); } catch { rpl = null; }
  const hl = rpl ? tab({ ...mkRec([{ poll: 'Live spread SAS by 1.0', pick: 'SAS', confidence: 60 }]), rpolls: rpl }) : '', hlOut = txt(hl.replace(/<span class="[^"]*\bnolog\b[^"]*">[^<]*<\/span>/g, '')); // (the watch log leaves .nolog out — WL_OUT)
  T('a pick on a poll posted in play (review of 1.65.0 g): SAS marked on it, its own words — Real\'s live line — in .nolog, so never in the watch log', () => [/<span class="dim nolog">Live spread SAS by 1\.0<\/span>/.test(hl) && /SAS 72% 2,402 ◂ pick/.test(hlOut) && !/SAS by 1\.0/.test(hlOut), (hlOut.match(/.{0,80}◂ pick.{0,80}/) || [hlOut.slice(0, 200)])[0]]);
}

// ── 3. a reading made: Real's polls kept on it, nothing new to Claude ──
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const until = async (fn, ms = 6000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await sleep(3); } return true; };
  const SAS = { id: 24, key: 'SAS', name: 'Spurs' }, CLE = { id: 12, key: 'CLE', name: 'Cavaliers' };
  const game = { id: 9, sport: 'nba', season: 2026, status: 'inprogress', isClosed: false, awayTeamId: 24, homeTeamId: 12, awayTeam: SAS, homeTeam: CLE, dateTime: new Date(Date.now() - 40 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 10, awayTeamScore: 50, homeTeamScore: 44 };
  const READ = { summary: 's', winner: { team: 'SAS', win_probability: 66, projected_score: 'SAS 117 - CLE 110' }, projected_points: { away: 117, home: 110 }, period_points: [], team_stats: [], market_reads: [], player_projections: [], key_factors: ['GAME: x'], risks: ['GAME: y'], poll_picks: [{ poll: 'Total points 227.5', pick: 'Over', confidence: 61, crowd: '79% Over' }] };
  const PICKS = { team_picks: [{ market: 'Spread', pick: 'SAS -4.5', confidence: 66, team: 'SAS', counts: 'score', reason: 'r', against: 'a', risk: 'GAME: x', risk_clear: 70 }], player_props: [] };
  const SAVED = { at: Date.now() - 3600e3, ver: '1.64.5', kind: 'pre', sport: 'nba', label: 'SAS @ CLE', names: { a: ['SAS', 'Spurs'], h: ['CLE', 'Cavaliers'] }, bar: 60, start: game.dateTime, pred: { ...JSON.parse(JSON.stringify(READ)), ...JSON.parse(JSON.stringify(PICKS)) } };
  const st = { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, pinned: true }, 'pred:nba:9': SAVED };
  const reads = [], methods = [], bodies = [];
  const f = async (url, init) => { const p = new URL(url).pathname; reads.push(p); methods.push(String((init && init.method) || 'GET').toUpperCase());
    let body = {};
    if (p === '/games/9/sport/nba/light') body = { game: { ...game } };
    else if (p === '/games/9/sport/nba/posts') body = JSON.parse(JSON.stringify(POSTS));
    else if (/^\/polls\/\d+$/.test(p)) body = JSON.parse(JSON.stringify(POLLS.find(x => String(x.poll.id) === p.split('/')[2]) || {}));
    else if (/^\/teams\/\d+\/sport\/nba$/.test(p)) body = { team: +p.split('/')[2] === 24 ? SAS : CLE };
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
  let S = null;
  try {
    S = load(['run', 'cur', 'wrappedFetch'], st, { fetch: f, doc: stubDoc(), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } },
      setTimeout: (fn, ms) => (ms >= 8000 && !/\bthrottle\b/.test(new Error().stack || '') ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: body => { const step1 = /^You are a sharp/.test(body.system); bodies.push(JSON.stringify(body)); return step1 ? READ : PICKS; } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(S.cur, { key: 'nba:9', gameId: 9, sport: 'nba', path: '/g9abcdefgh', watch: { id: 9, sport: 'nba' }, game: null, preds: { pre: SAVED, live: null, half: null, live2: null }, data: null, phase: 'idle' });
    const t0 = Date.now();
    await Promise.race([S.run(true), sleep(20000)]);
    await until(() => st['pred:nba:9:live']);
    const L = st['pred:nba:9:live'];
    T('an in-game reading made: Real\'s polls kept on it (rpolls), as read', () => [!!L && L.rpolls && L.rpolls.l.length === 5 && L.rpolls.at >= t0 && L.rpolls.at <= Date.now(), L ? { rpolls: L.rpolls && L.rpolls.l.map(p => p.id), at: L.rpolls && L.rpolls.at } : 'no reading saved']);
    T('…its polls read from Real once each, GET only, no request of their own (guard)', () => { const pr = reads.filter(p => /^\/polls\//.test(p)); return [pr.length === 5 && new Set(pr).size === 5 && methods.every(m => m === 'GET'), pr]; });
    const b1 = bodies.find(b => /You are a sharp/.test(b)) || '';
    T('…the briefing\'s REAL POLLS as before: "Total points 227.5: Under 21% | Over 79% (3000 votes)" (guard)', () => [/# REAL POLLS \(crowd votes\)/.test(b1) && /Total points 227\.5: Under 21% \| Over 79% \(3000 votes\)/.test(b1), (b1.match(/REAL POLLS[^#]{0,200}/) || [''])[0]]);
    // (1.66.0 a: the spread poll's own words now carry Real's spread, as the total's carry its line — "(SAS by 5.5)" in REAL POLLS, the
    //  briefing only; the rest of what the reading keeps of the polls still never goes)
    T('…nothing new sent to Claude: the spread only in REAL POLLS\' words (1.66.0 a), no rpolls (guard)', () => [bodies.length >= 2 && !bodies.some(b => /rpolls/.test(b)) && bodies.every(b => (b.match(/SAS by 5\.5/g) || []).length === (b === b1 ? 1 : 0)) && /Pick the team to cover the spread \(SAS by 5\.5\):/.test(b1), bodies.length]);
  } catch (e) { check('a reading made with Real\'s polls (the run)', false, `threw: ${e && e.stack}`); }
  done();
  process.exit(process.exitCode || 0);
})();
