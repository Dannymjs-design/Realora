// 1.84.21 — "stop what harms", the second of two hand-overs (the owner, Dec 24 2026, of his record read through: "Yes to all eight"):
//   1 R-083  every record has beside it the wins its own numbers add up to ("18-0, expected 14"); 📈 opens on Claude's picks before the game, each
//            bet once, the safer, in-game and 90 %+ ones apart; nothing left out unsaid
//   2 R-014  a player's Over before the game: its number grey, in order by how far the projection is past the line; the bar filters as before
//   3 R-015  the NFL before the game: a note while under 20 games are on record, and out of the lists' best picks until then
//   4 R-085  "slipping" and "in danger" only after a minute of play under an even chance, or his player out; a watched line's crossing with room
// Made-up games in Real's shapes; no request.
//   node tests/v201_harm_unit.js   (RP_FILE=<another copy> runs it on that copy: on 1.84.11 every check but the "(guard)" ones is wrong)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=`).test(SRC);
const L = (names, store = {}, o = {}) => load(names.filter(n => has(n.replace(/^~/, ''))), store, { src: SRC, ...o });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) })), NM = { a: ['AWY', 'Away'], h: ['HOM', 'Home'] }, deep = x => JSON.parse(JSON.stringify(x));
const NOW = Date.now(), DAY = 864e5;

// ---------- 1. R-083: the record
/** A reviewed reading: rows [market, pick, %, result, { alt: [pick, %, result] }]. */
const TP = (market, pick, c, o = {}) => ({ market, pick, team: 'game', counts: 'score', projection: 220, confidence: c, reason: 'r', against: 'a', ...o });
const REC = (sport, id, slot, at, rows, o = {}) => {
  const live = slot !== 'pre', picks = [], team_picks = rows.map(([m, p, c, res, x], i) => { const alt = x && x.alt; picks.push({ ref: `T${i + 1}`, type: 'team', market: m, pick: p, confidence: c, result: res }); if (alt) picks.push({ ref: `T${i + 1}A`, type: 'alt', market: m, pick: alt[0], confidence: alt[1], result: alt[2] }); return TP(m, p, c, alt ? { alt_pick: alt[0], alt_confidence: alt[1] } : {}); });
  const r = { ver: '1.84.11', sport, kind: live ? slot : 'pre', label: 'AWY @ HOM', names: NM, at, bar: 60, tb: 60, start: new Date(NOW - 3 * DAY).toISOString(), live: live ? { away: 50, home: 52, period: '3rd', pnum: 3 } : null, pred: { winner: { team: 'HOM', win_probability: 60 }, projected_points: { away: 108, home: 112 }, team_picks, player_props: [], player_projections: [], team_stats: [] } };
  return [`pred:${sport}:${id}${live ? `:${slot}` : ''}`, r, picks, o];
};
/** Its review, its shown record worked out by the script's own rule. */
const review = (S, x) => { const [k, r, picks, o] = x, shown = { bar: 60, wins: 0, losses: 0, said: 0, sn: 0 };
  const P = r.pred.team_picks, on = S.asShown(r, () => S.sorted(P, 60)).show; for (const row of on) { const i = P.findIndex(t => t.market === row.market && t.pick === row.pick), q = picks.find(p => p.ref === `T${i + 1}${row.promoted ? 'A' : ''}`); if (!q || q.result === 'push') continue; shown[q.result === 'win' ? 'wins' : 'losses']++; shown.said += q.confidence; shown.sn++; }
  Object.assign(shown, o.shown || {}); r.graded = { at: r.at + 1, picks, shown, wins: shown.wins, losses: shown.losses, final: { away: 100, home: 111 }, summary: 'fine', misses: [], projections: [] }; return [k, r]; };
{
  const B = L(['asShown', 'sorted'], { settings: { minConf: 60, totalsHigh: false } });
  const store = { settings: { minConf: 60, learn: true, slim: false, totalsHigh: false } }, put = x => { const [k, r] = review(B, x); store[k] = r; return r; };
  // one NBA game: four bets before it (three of Claude's own lines, one only as its safer line), and an in-game reading: one bet again (now lost), one new, one at 92
  put(REC('nba', 1, 'pre', NOW - 3 * DAY - 3e6, [['Moneyline', 'HOM', 72, 'win'], ['Spread', 'HOM -3.5', 64, 'win'], ['1st Half Total', 'Under 110.5', 66, 'loss'], ['Home Team Total', 'Over 112.5', 55, 'loss', { alt: ['Over 106.5', 78, 'win'] }]]));
  put(REC('nba', 1, 'live', NOW - 3 * DAY + 3e6, [['Moneyline', 'HOM', 83, 'loss'], ['4th Quarter Total', 'Under 58.5', 70, 'win'], ['Away Team Total', 'Under 125.5', 92, 'win']]));
  // a second game, a push in it; an NFL game; and one whose own record isn't what this version counts
  put(REC('nba', 2, 'pre', NOW - 2 * DAY, [['Moneyline', 'HOM', 80, 'win'], ['Spread', 'HOM -4', 62, 'push']]));
  put(REC('nfl', 3, 'pre', NOW - 2 * DAY, [['Moneyline', 'AWY', 74, 'loss'], ['1st Half Total', 'Under 24.5', 66, 'win']]));
  put([...REC('nba', 4, 'pre', NOW - 2 * DAY, [['Moneyline', 'HOM', 75, 'win']]).slice(0, 3), { shown: { wins: 3, losses: 1, said: 280, sn: 4 } }]);
  const X = L(['learnWalkStep', 'rxSum', 'rxHtml', 'rxNote', 'xpTxt', 'recordHtml', 'getLearn', 'gs', 'view'], store);
  T('1a the wins a record\'s own numbers add up to: 18 picks said at 80 on average — "expected 14"; one decimal under ten; nothing where fewer than 4 in 5 have their number on record', () => { const f = X.xpTxt, o = [f(18, 18 * 80), f(9, 9 * 72), f(10, 700, 8), f(10, 420, 6), f(0, 0)]; return [o[0] === 'expected 14' && o[1] === 'expected 6.5' && o[2] === 'expected 8.8' && o[3] === '' && o[4] === '', o]; });
  let n = 0; while (X.learnWalkStep(5) && n++ < 50);
  T('1b each bet once a game, at the number and in the group it was first shown in, as its newest reading graded it: Claude\'s own lines before the game 3-2 of 5 (72 → lost in the in-game reading), the safer one, the in-game one at 70, the one at 92, the push apart, the reading an older version counted otherwise apart', () => { const z = X.rxSum(), b = z.b; return [z.games === 4 && z.pre === 4 && z.p === 1 && JSON.stringify(b) === JSON.stringify([[3, 3, 72 + 64 + 66 + 80 + 74 + 66], [1, 0, 78], [1, 0, 70], [1, 0, 92], [3, 1, 280]]) && JSON.stringify(z.r) === JSON.stringify([4, 3, 72 + 64 + 66 + 78 + 80 + 74 + 66]), z]; });
  T('1c by sport: the NFL\'s own', () => { const z = X.rxSum('nfl'); return [z.games === 1 && z.pre === 1 && z.b[0].join() === '1,1,140', z]; });
  T('1d 📈 opens on it: Claude\'s picks before the game, what was expected of them, and everything else under it by name — nothing left out unsaid', () => { const t = txt(X.rxHtml()); return [/^Claude's picks before the game 3–3 50% Expected 4\.2 — they said 70% on average Everything else the panel showed Safer lines before the game 1–0 100% expected 0\.8 In-game picks 1–0 100% expected 0\.7 Safer and in-game lines at 90%\+ 1–0 100% expected 0\.9 Not told apart \(older versions\) 3–1 75% expected 2\.8 4 games · each bet counted once, at the number it was first shown at · 1 push in neither column/.test(t), t]; });
  T('1e a reading let go of for room keeps its place; a review just saved is in at once', () => {
    const was = JSON.stringify(X.rxSum('nba')); delete store['pred:nba:1:live']; delete store['pred:nba:2']; const Y = L(['learnWalkStep', 'rxSum', 'rxNote'], store); let m = 0; while (Y.learnWalkStep(5) && m++ < 50); const kept = JSON.stringify(Y.rxSum('nba')) === was;
    const [k, r] = review(B, REC('nba', 5, 'pre', NOW - DAY, [['Moneyline', 'HOM', 70, 'win']])); store[k] = r; Y.rxNote(k); const z = Y.rxSum('nba'); return [kept && z.b[0].join() === '3,2,352' && z.games === 4, [kept, was, z]]; });
  T('1e2 no record kept yet — this version\'s first hour: made at once from the saved readings, off the draw, and said meanwhile', () => { const st = { ...store }; delete st.recx; const q = [], Y = L(['rxHtml', 'rxSum'], st, { setTimeout: f => { q.push(f); return 1; } }), h = txt(Y.rxHtml()); let g = 0; while (q.length && g++ < 400) q.shift()(); const z = Y.rxSum(); return [/^Adding up what your picks were expected to win/.test(h) && !!z && z.games >= 3 && /^Claude's picks before the game/.test(txt(Y.rxHtml())), [h, z]]; });
  T('1f (guard) numbers only in what is kept, and nothing of it goes to Claude, the review or Edge', () => { const v = store.recx, flat = JSON.stringify(v && v.g); const src = /function learnBlock\([^]*?\n  }\n/.exec(SRC)[0]; return [(v === undefined) || (!/[A-Za-z]/.test(flat.replace(/"[a-z]+:\d+"/g, '')) && !/recx|rxSum|rxGet|rxHtml/.test(src)), flat && flat.slice(0, 200)]; });
}
{ // the other places a record is said
  const store = { settings: { minConf: 60 } }, S = L(['settledHtml', 'resultsStrip', 'newsText', 'glrTodayHtml', 'multiTally', 'multiTallyHtml', 'multiTc', 'multiTcTxt', 'mbRecHtml', 'genTally', 'genResHtml', 'sgpRecLine', 'cur', 'view', 'glRead', 'gs'], store);
  const se = { final: { away: 100, home: 111 }, picks: [], shown: { w: 4, l: 1, p: 0, said: 380, sn: 5 } };
  T('1g a game settled from Real\'s box: "Went 4-1, expected 3.8"', () => { const t = txt(S.settledHtml({ sport: 'nba', names: NM, label: 'AWY @ HOM', pred: { team_picks: [], player_props: [] }, settled: se, bar: 60 }, se, { show: [] }, { show: [] })); return [/Went 4-1, expected 3\.8 on picks/.test(t), t.slice(0, 160)]; });
  T('1h the results notice: "Pre-game 4-1, expected 3.8 · Live 2-0"', () => { const t = S.newsText([{ label: 'AWY @ HOM', final: { away: 100, home: 111 }, slots: { pre: { w: 4, l: 1, s: 380, sn: 5 }, live: { w: 2, l: 0, live: 1 } } }]); const u = t[0].recs; return [/4-1, expected 3\.8/.test(u) && /2-0(?!, expected)/.test(u), u]; });
  T('1i your bets, 7-3: "Expected 7.4 — they said 74% on average when you took them"', () => { store.mybets = undefined; const K = /MB_REC = '([^']+)'/.exec(SRC)[1]; store[K] = { v: 1, w: 7, l: 3, p: 0, s: 740, sn: 10, by: {}, last: [] }; const t = txt(S.mbRecHtml()); return [/7-3 \(70%\) Expected 7\.4 — they said 74% on average when you took them/.test(t), t]; });
  T('1j the panel\'s own lines: what they said is kept with their record and said beside it', () => { const t = S.genTally({ rows: [{ shown: 1, done: 'won', c: 80, k: 't' }, { shown: 1, done: 'lost', c: 70, k: 'p' }, { shown: 1, done: 'won', c: 90, k: 't' }, { shown: 0, done: 'won', c: 60, k: 't' }] }); return [t.w === 2 && t.l === 1 && t.s === 240 && t.sn === 3, t]; });
}

// ---------- 2. R-014: a player's Over before the game
const PP = (player, market, pick, line, projection, confidence, o = {}) => ({ player, team: 'HOM', market, pick, line: String(line), projection, range_low: projection - 6, range_high: projection + 6, confidence, reason: 'his minutes hold', against: 'a quiet half', ...o });
const PRE = (o = {}) => ({ ver: '1.84.21', sport: 'nba', kind: 'pre', label: 'AWY @ HOM', names: NM, at: NOW - 3e6, bar: 60, tb: 60, start: new Date(NOW + 3e6).toISOString(), live: null, own: { v: 1, T: [], P: [] },
  pred: { winner: { team: 'HOM', win_probability: 60 }, projected_points: { away: 108, home: 113 }, team_picks: [TP('Spread', 'HOM -2.5', 71)], player_projections: [], team_stats: [],
    player_props: [PP('Al Near', 'Points', 'over', 24.5, 25.2, 78), PP('Bo Far', 'Points', 'over', 15.5, 22, 62), PP('Cy Under', 'Points', 'under', 19.5, 15, 70), PP('Di Low', 'Points', 'over', 30.5, 33, 57, { alt_line: 'Over 24.5', alt_confidence: 76 })] }, ...o });
{
  const S = L(['cur', 'view', 'sorted', 'propRow', 'cardsHtml', 'topPicks', 'topHtml', 'multiLegs', 'multiTop', 'multiLegHtml', 'boardPool', 'flatOver', 'flatRank'], { settings: { minConf: 60 } });
  const on = r => { Object.assign(S.cur, { sport: 'nba', key: 'nba:1', game: { id: 1, sport: 'nba', status: 'scheduled', awayTeam: { key: 'AWY' }, homeTeam: { key: 'HOM' }, dateTime: r.start }, data: r, preds: { pre: r }, liveBox: null }); return r; };
  const conf = (h, name) => { const row = String(h).split('<div class="row').find(x => x.includes(name)) || '', m = /<span class="conf ([^"]*)"(?: title="([^"]*)")?>(\d+)%/.exec(row); return m ? { cls: m[1], tip: m[2] || '', n: +m[3] } : null; }, order = h => (txt(h).match(/Al Near|Bo Far|Cy Under|Di Low/g) || []).filter((x, i, a) => a.indexOf(x) === i);
  const cards = r => { const Z = S.sorted(r.pred.player_props, 60); return S.cardsHtml(r, true, Z.show, null, Z.from); };
  T('2a the card keeps its line and its number; the number is grey and says why in its title', () => { const h = cards(on(PRE())), a = conf(h, 'Al Near'), b = conf(h, 'Bo Far'); return [a.cls === 'gy' && a.n === 78 && b.cls === 'gy' && b.n === 62 && /^In 460 Overs for players before the game, a 62 and a 78 came in alike/.test(a.tip), [a, b]]; });
  T('2b in order by how far the projection is past the line: 22 on a 15.5 before 25.2 on a 24.5, whatever their numbers (78 and 62)', () => { const o = order(cards(on(PRE()))); return [o.indexOf('Bo Far') < o.indexOf('Al Near') && o[0] === 'Bo Far' && o.length === 4, o]; });
  T('2c (guard) an Under, a safer line and the reading\'s team pick keep their colour; his bar still leaves out a line under it', () => { const r = on(PRE()), h = cards(r), u = conf(h, 'Cy Under'), d = conf(h, 'Di Low'), z = on(PRE()); z.bar = 65; S.cur.data = z; const k = S.sorted(z.pred.player_props, 65).show.map(t => t.player); return [/^g-/.test(u.cls) && u.n === 70 && /^g-/.test(d.cls) && d.n === 76 && !k.includes('Bo Far') && k.includes('Al Near'), [u, d, k]]; });
  T('2d Top picks: the same, one line a question as before, and the reason said once under them', () => { const r = on(PRE()), t = S.topPicks(r.pred, 5, r).map(x => `${x.t.player || x.t.market}${x.alt ? ' A' : ''} ${x.c}`), h = S.topHtml(r.pred, r); return [t.indexOf('Bo Far 62') === 0 && t.includes('Di Low A 76') && !t.includes('Di Low 57') && t.indexOf('Al Near 78') > t.indexOf('Di Low A 76') && conf(h, 'Bo Far').cls === 'gy' && /Grey number: a player's Over before the game\. In 460 of them a 62 and a 78 came in alike/.test(txt(h)), [t, txt(h).slice(-170)]]; });
  T('2e a games list\'s best picks: the same order, the chance as read unchanged', () => { const r = on(PRE()), G0 = [{ key: 'nba:1', sport: 'nba', id: 1, rec: r, label: 'AWY @ HOM' }], Lg = S.multiLegs(r, 0, 60, 'main', 'both'), t = S.multiTop(Lg).map(l => `${l.t.player || l.t.market} ${l.c}`), h = S.multiLegHtml(Lg.find(l => l.t.player === 'Bo Far'), G0, 0); return [t[0] === 'Bo Far 62' && t.includes('Cy Under 70') && conf(h, 'Bo Far').cls === 'gy', t]; });
  T('2f (guard) a reading saved before (no `own` on it) and an in-game reading are drawn and ordered as they were', () => { const old = PRE(); delete old.own; const live = PRE({ kind: 'live', live: { away: 50, home: 52, period: '3rd', pnum: 3 } }); const a = cards(on(old)), b = cards(on(live)); return [conf(a, 'Al Near').cls === 'g-c' && order(a)[0] === 'Al Near' && conf(b, 'Al Near').cls === 'g-c' && order(b)[0] === 'Al Near', [order(a), order(b), conf(a, 'Al Near')]]; });
}

// ---------- 3. R-015: few NFL games on record
{
  const recx = (n, w, l, said) => ({ v: 1, at: NOW, ot: 0, o: {}, g: Object.fromEntries(Array.from({ length: n }, (_, i) => [`nfl:${100 + i}`, [NOW - i * DAY, 1, 1, 0, w, l, said * (w + l), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, w, l, said * (w + l)]])) });
  const mk = n => L(['thinPre', 'thinHtml', 'multiLegs', 'multiTop', 'thinOut', 'boardPool'], { settings: { minConf: 60 }, recx: recx(n, 3, 2, 70) });
  T('3a nine games on record: the count, what their lines said and how many came in; twenty: no note, and none for another sport', () => { const a = mk(9).thinPre('nfl'), b = mk(20).thinPre('nfl'), c = mk(9).thinPre('nba'), d = mk(0).thinPre('nfl'); return [JSON.stringify(a) === '[9,70,60]' && b === null && c === null && JSON.stringify(d) === '[0,null,null]', [a, b, c, d]]; });
  const S = mk(9), r = PRE({ sport: 'nfl', thin: [9, 70, 60] });
  T('3b the note on the reading\'s cards', () => { const t = txt(S.thinHtml(r)); return [t === 'NFL before the game — 9 games on record: they said 70%, 60% came in. Too few to lean on — out of your lists\' best picks until 20.' && S.thinHtml({ ...r, live: { away: 1 } }) === '' && S.thinHtml({ ...r, thin: undefined }) === '', t]; });
  T('3c its lines stay out of a list\'s best picks and the board across games, the other games\' fill their places; the list says how many and why', () => { const n = PRE(), G = [{ sport: 'nfl', rec: r }, { sport: 'nba', rec: n }], Lg = [...S.multiLegs(r, 0, 60, 'main', 'both'), ...S.multiLegs(n, 1, 60, 'main', 'both')], top = S.multiTop(Lg), t = txt(S.thinOut(Lg, G)); return [Lg.some(l => l.gi === 0) && top.length > 0 && top.every(l => l.gi === 1) && S.boardPool(G.map(g => ({ ...g, key: 'k', label: 'x' }))).every(x => x.g.sport === 'nba') && /^\d+ NFL lines left out here: 9 games on record: they said 70%, 60% came in — back at 20 games\./.test(t), [top.map(l => l.gi), t]]; });
  T('3d (guard) a reading saved without the note — before this version, or with 20 on record — is in them as before', () => { const o = PRE({ sport: 'nfl' }), top = S.multiTop(S.multiLegs(o, 0, 60, 'main', 'both')); return [top.length > 0, top.length]; });
  T('3e (source) written on a pre-game reading as it is saved', () => [/if \(kind === 'pre' && !liveG && THIN_PRE\[sport\]\) \{ try \{ const z = thinPre\(sport\); if \(z\) out\.thin = z; \}/.test(SRC), 'source']);
}

// ---------- 4. R-085: fewer false alarms
const GM = (o = {}) => ({ id: 1, sport: 'nba', season: 2027, status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 9, timeRemainingSeconds: 0, awayTeamScore: 60, homeTeamScore: 62, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'AWY', name: 'Away' }, homeTeam: { key: 'HOM', name: 'Home' }, ...o });
const man = (id, tid, first, last, min, st, on = true) => ({ id: id * 7, sport: 'nba', playerId: id, teamId: tid, player: { id, firstName: first, lastName: last, displayName: `${first[0]}. ${last}` }, position: 'F', started: true, statValues: sv({ min, pf: 2, ...st }) });
{
  const S = L(['playSecs', 'loseHeld', 'loseMem']);
  T('4a play counted by Real\'s clock; a break and soccer\'s added time have none', () => { const f = S.playSecs, o = [f(GM(), 'nba'), f(GM({ timeRemainingMinutes: 8 }), 'nba'), f(GM({ period: 5, timeRemainingMinutes: 4 }), 'nba'), f(GM({ periodName: 'Halftime', period: 2, timeRemainingMinutes: 0 }), 'nba'), f(GM({ sport: 'soccer', period: 1, periodName: '1', timeRemainingMinutes: 30 }), 'soccer'), f(GM({ sport: 'mlb', period: 4 }), 'mlb')]; return [o[0] === 1620 && o[1] === 1680 && o[2] === 2940 && o[3] === null && o[4] === 1800 && o[5] === null, o]; });
  T('4b under an even chance for a minute of play — not a timeout\'s minutes; back at 50 it starts afresh; where nothing counts down, by the wall', () => {
    const h = S.loseHeld, at = (m, s) => GM({ timeRemainingMinutes: m, timeRemainingSeconds: s }), t = NOW, o = [h('x', 44, at(9, 0), 'nba', t), h('x', 44, at(9, 0), 'nba', t + 200e3), h('x', 47, at(8, 20), 'nba', t + 240e3), h('x', 45, at(8, 0), 'nba', t + 260e3), h('x', 51, at(7, 40), 'nba', t + 280e3), h('x', 40, at(7, 20), 'nba', t + 300e3), h('x', 40, at(6, 40), 'nba', t + 340e3), h('x', 40, at(6, 20), 'nba', t + 360e3), h('b', 40, GM({ sport: 'mlb', period: 4 }), 'mlb', t), h('b', 40, GM({ sport: 'mlb', period: 4 }), 'mlb', t + 59e3), h('b', 40, GM({ sport: 'mlb', period: 4 }), 'mlb', t + 60e3)];
    return [o.map(Number).join('') === '00010001001', o.map(Number).join('')]; });
}
/** The alerts told on a page behind another tab. */
const away = f => { const notes = []; global.GM_notification = o => notes.push(o); try { return f(notes); } finally { delete global.GM_notification; } };
{
  const pre = PRE({ start: new Date(NOW - 5e6).toISOString(), at: NOW - 6e6 }), over = pre.pred.player_props[1], under = pre.pred.player_props[2];
  const run = (steps, o = {}) => away(notes => {
    const store = { settings: { minConf: 60, alerts: true } }, S = L(['cur', 'view', 'mbTick', 'mbLoad', 'mbToggle', 'tagBets', 'liveOf'], store, { doc: { hidden: true, hasFocus: () => false } });
    const r = deep(pre); S.tagBets(r.pred, NM, 'nba'); const put = (g, box, inj) => Object.assign(S.cur, { sport: 'nba', key: 'nba:1', gameId: 1, watch: { sport: 'nba', id: 1 }, game: g, gameAt: Date.now(), data: r, preds: { pre: r }, liveBox: box, boxAt: Date.now(), boxMom: null, liveTeamBox: [], livePeriods: [], liveInjuries: inj || [], phase: 'done' });
    put(GM({ status: 'scheduled' }), null); S.mbToggle(r.at, o.ref || 'P2'); const out = [];
    for (const [g, box, inj] of steps) { put(g, box, inj); S.mbTick(); out.push(notes.length); }
    return [out, notes.map(n => `${n.title} — ${n.text}`), S.mbLoad('nba:1').l.length]; });
  const B = (pts, min = 20, x = {}) => [man(1, 2, 'Bo', 'Far', min, { pts, reb: 3, ast: 2, ...x }), ...[2, 3, 4, 5, 6].map(i => man(i, 2, 'H', 'H' + i, 22, { pts: 9, reb: 3, ast: 2 })), ...[21, 22, 23, 24, 25].map(i => man(i, 1, 'A', 'A' + i, 24, { pts: 10, reb: 4, ast: 2 }))];
  T('4c one of your bets under an even chance: nothing at the first look, nor through a timeout; the alert once it has lasted a minute of play, once a line', () => { const q = (m, s) => GM({ timeRemainingMinutes: m, timeRemainingSeconds: s }), [o, w, n] = run([[q(9, 0), B(5)], [q(9, 0), B(5)], [q(8, 30), B(5)], [q(7, 58), B(5)], [q(7, 0), B(5)]]); return [n === 1 && o.join() === '0,0,0,1,1' /* (1.93.0: its emoji: the owner: "Add emojis to the notifications.") */ && /^⚠️ Realora · One of your bets is slipping — .*Bo Far.* — \d+% now \(62% when you took it\)/.test(w[0]), [o, w, n]]; });
  T('4d back over an even chance between: no alert', () => { const q = (m, s) => GM({ timeRemainingMinutes: m, timeRemainingSeconds: s }), [o] = run([[q(9, 0), B(5)], [q(8, 20), B(13)], [q(7, 50), B(13)]]); return [o.join() === '0,0,0', o]; });
  T('4e his player out of the game, hurt: told at once — an Under isn\'t hurt by it', () => { const inj = [{ playerId: 1, teamId: 2, player: { id: 1, firstName: 'Bo', lastName: 'Far' }, status: 'Out', injuryStatus: 'Out', timeline: [{ status: 'Out' }] }], a = run([[GM(), B(5), inj]]), b = run([[GM(), [...B(5), man(9, 2, 'Cy', 'Under', 20, { pts: 17 })], []]], { ref: 'P3' }); return [a[0][0] === 1 && b[0][0] === 0, [a, b]]; });
}
{
  const pre = PRE({ start: new Date(NOW - 5e6).toISOString(), at: NOW - 6e6 });
  const world = () => { const store = { settings: { minConf: 60, alerts: true } }, S = L(['cur', 'view', 'mxDzOf', 'mxInDz', 'mxDangerHtml', 'mxDangerAlerts', 'multiLegs', 'multiLegHtml', 'bglSnap', 'cacheKey'], store, { doc: { hidden: true, hasFocus: () => false } }); store['pred:nba:1'] = pre; return S; };
  const snap = (S, m, s, pts) => { const g = GM({ timeRemainingMinutes: m, timeRemainingSeconds: s }), box = [man(1, 2, 'Bo', 'Far', 20, { pts, reb: 3, ast: 2 }), ...[2, 3, 4, 5, 6].map(i => man(i, 2, 'H', 'H' + i, 22, { pts: 9, reb: 3, ast: 2 })), ...[21, 22, 23, 24, 25].map(i => man(i, 1, 'A', 'A' + i, 24, { pts: 10, reb: 4, ast: 2 }))]; S.bglSnap.set('nba:1', { game: g, at: Date.now(), statsAt: Date.now(), stats: { playerBoxScores: box, gameBoxScore: { teamBoxScores: [], gameScorePeriods: [] }, stats: {} } }); };
  const LI = S => ({ G: [{ key: 'nba:1', sport: 'nba', id: 1, rec: pre, label: 'AWY @ HOM', start: NOW - 5e6 }, { key: 'nba:2', sport: 'nba', id: 2, rec: null, label: 'X @ Y' }], leg: S.multiLegs(pre, 0, 60, 'main', 'both').find(l => l.t.player === 'Bo Far'), ord: { on: [{ gi: 0, nw: { st: 'live', clk: 'Q3 9:00' } }] }, li: { id: 'm1', games: [{ sport: 'nba', id: 1 }], name: 'Night' } });
  const look = (S, x) => [txt(S.mxDangerHtml(x.G, [x.leg], x.ord, 60)), S.mxDangerAlerts(x.li, x.G, [x.leg]), S.multiLegHtml(x.leg, x.G, 0).includes('⚠')];
  T('4f a games list\'s leg: "in danger" — the strip, the ⚠ and the alert — after a minute of play under an even chance; until then it is one of the folded ones', () => away(notes => {
    const S = world(), x = LI(S); snap(S, 10, 0, 13); look(S, x); snap(S, 9, 0, 5); const a = look(S, x); snap(S, 7, 50, 5); const b = look(S, x);
    return [!/Legs in danger/.test(a[0]) && /^▸ 1 open leg under 60% now or 15\+ points down/.test(a[0]) && a[1] === 0 && !a[2] && /^Legs in danger · 1 open leg more likely lost than won ⚠ AWY @ HOM/.test(b[0]) && b[1] === 1 && notes.length === 1 && b[2], [a, b, notes.map(n => n.text)]]; }));
  T('4f2 …a list opened with the leg already under an even chance says so at once, but its alert waits the minute', () => away(notes => { const S = world(), x = LI(S); snap(S, 9, 0, 5); const a = look(S, x); snap(S, 7, 50, 5); const b = look(S, x); return [/^Legs in danger · 1 open leg/.test(a[0]) && a[1] === 0 && a[2] && b[1] === 1 && notes.length === 1, [a, b]]; }));
}
{
  const g0 = GM({ period: 4, periodName: '4th', timeRemainingMinutes: 5, awayTeamScore: 90, homeTeamScore: 88 }), r = PRE({ at: NOW - 6e6, start: new Date(NOW - 7e6).toISOString(), pred: { ...PRE().pred, projected_points: { away: 104, home: 104 }, team_picks: [TP('Total Points', 'Over 200.5', 80, { projection: 208 })], player_props: [] } });
  const go = steps => away(notes => { const store = { settings: { minConf: 70, alerts: true }, 'watchl:nba:1': { at: NOW, list: [{ id: 'w1', at: r.at, isProp: false, row: { market: 'Total Points', pick: 'Over 200.5', team: 'game', counts: 'score' }, made: NOW, hist: [] }], gone: [] } }, S = L(['cur', 'wxTick', 'watchNow', 'watchRec'], store, { doc: { hidden: true, hasFocus: () => false } }); const out = [];
    for (const [t, a, h] of steps) { const g = { ...g0, awayTeamScore: a, homeTeamScore: h }; Object.assign(S.cur, { sport: 'nba', key: 'nba:1', gameId: 1, watch: { sport: 'nba', id: 1 }, game: g, gameAt: Date.now(), data: r, preds: { pre: r }, liveBox: null, boxAt: Date.now(), boxMom: null, liveTeamBox: [], livePeriods: [], liveInjuries: [], phase: 'done' }); S.wxTick(NOW + t * 1e3); out.push(notes.filter(n => /your bar$/.test(n.title)).length); } return [out, notes.filter(n => /your bar$/.test(n.title)).map(n => `${n.title} — ${n.text}`)]; }); // (its main risk's own alert left out: 4h)
  T('4g a line you watch: a crossing is 5 points past your bar for 90 seconds, either way — a dip that comes back is none, nor the bar itself touched again', () => { const a = go([[0, 94, 92], [18, 88, 86], [54, 88, 86], [90, 88, 86], [108, 88, 86], [126, 94, 92], [200, 94, 92], [220, 94, 92]]), b = go([[0, 94, 92], [18, 88, 86], [90, 94, 92], [108, 88, 86], [180, 88, 86], [190, 92, 90], [300, 92, 90]]); return [a[0].join() === '0,0,0,0,1,1,1,2' && /fell under your bar/.test(a[1][0]) && /back at your bar/.test(a[1][1]) && b[0].join() === '0,0,0,0,0,0,0', [a, b]]; });
  T('4h (source) a main risk\'s jump is measured against the time left: 15 points at the start, 21 with half the game left, 40 at most near the end', () => [/need = Math\.min\(40, WX_RISK \/ Math\.sqrt\(Math\.max\(0\.05, fracLeftRaw\(at, cur\.sport\)\)\)\)/.test(SRC), 'source']);
}

done();
