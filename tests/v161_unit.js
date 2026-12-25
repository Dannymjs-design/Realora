// 1.61 — "Wait for the drop", made plain. The user, on 1.60.1: "I'm seeing numbers lower and lower … whatever it told me to wait for has
// an even better line because of the game path, which makes me confused what's actually a good edge" — asked which of two fixes, "both":
//   [1] the line first named in play is kept (dropmem) and shown beside today's line, with its chance now and which way the game has run
//   [2] Real's line now (bookTick → bookLinesOf → bookLive, tab memory only): its chance by the reading's numbers, and "the drop is here"
//       once it is at or past the line at the totals bar — the lines only, never a price
//   [3] bookTick's gate: the game on screen in play, a total waiting on screen, the panel open, the tab in front; 3 minutes apart
// The fixtures are made up.   Run: node tests/v161_unit.js   (V161_FILE = an older copy runs it on one)
'use strict';
const { load: load0 } = require('./_script');
const FILE = process.env.V161_FILE || undefined;
const L = (names, store = {}, o = {}) => load0(names, store, { file: FILE, ...o });
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const rowsOf = h => String(h).split('<div class="wrow">').slice(1).map(x => strip(x.replace(/<\/div>\s*<\/div>.*$/, '')));
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`.slice(0, 1200)); };
const part = (name, fn) => { console.log(`\n── ${name}`); try { return fn(); } catch (e) { check(`${name}: ran`, false, String(e && e.stack || e).slice(0, 600)); return null; } };

const NAMES = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'supportOf', 'scalpOf', 'scalpTarget', 'scalpHtml', 'scalpCallHtml', 'liveOf', 'isLive', 'playedOut', 'bookLive', 'bookLinesOf', 'bookKeyOf', 'bookWanted', 'bookTick', '~scalpSeen', 'BOOK_EVERY'];
const mk = (store = { settings: { minConf: 60, learn: true } }) => {
  const X = L(NAMES, store), F = require('./_sgp_fx')(X, 60);
  // (1.84.16: the owner, Dec 25 2026, "Yes to all eight" — the likely range is no gate and a total at 75–84% waits for nothing: the waiting total of these checks is an Under 2.5, a goal under 1.61's Under 3.5, and every line of its row with it)
  const FX2 = () => { const f = F.FX.soccer(); f.team_picks = f.team_picks.map(t => (t.pick === 'Under 3.5' ? { ...t, pick: 'Under 2.5', confidence: 60 } : t)); return f; };
  const show = (fl, opts = {}) => { const pre = F.moment(FX2(), null), m = F.moment(FX2(), fl); X.tagBets(pre.pred, pre.rec.names, pre.sport);
    const rec = { ...pre.rec, at: Date.now() - 3 * 3600e3, kind: 'pre' }; F.lend(X, m);
    if (opts.score) Object.assign(m.game, opts.score);
    Object.assign(X.cur, { data: rec, preds: { pre: rec }, game: m.game, sport: m.sport, key: `${m.sport}:7` });
    const h = X.scalpHtml(rec); return { rows: rowsOf(h), html: h, rec, game: m.game }; };
  return { X, F, show, store };
};
const row = (rows, re) => rows.find(r => re.test(r)) || '';

// ── [1] the line first named ──────────────────────────────────────────────────────────────────────────────────────────────────────────
part('[1] the line first named in play is kept and shown with its chance now', () => {
  const { X, show, store } = mk();
  const a = show(0.7), ua = row(a.rows, /Total Goals Under 2\.5/);
  check('[1] at 0-0 with 63 minutes left: Total Goals Under 2.5 waits for Under 3.5 — nothing earlier to show yet', /85%\+ at Under 3\.5 or higher/.test(ua) && !/First named/.test(ua), ua);
  const mem = store.dropmem && store.dropmem['soccer:7'];
  check('[1] …kept in storage by game and question: Under 3.5, its chance then and the score then (no name, no price)', !!(mem && mem.q && mem.q['total|score|game|game|under'] && mem.q['total|score|game|game|under'].L === 3.5 && mem.q['total|score|game|game|under'].sc === '0-0' && Number.isFinite(mem.q['total|score|game|game|under'].c)), mem);
  check('[1] …nothing of a team, a player or a price in what is kept', !/odds|price|MCI|BAR|FUL|TOT|[A-Z][a-z]+ [A-Z][a-z]+/.test(JSON.stringify(store.dropmem)), store.dropmem);
  const b = show(0.4), ub = row(b.rows, /Total Goals Under 2\.5/);
  check('[1] at 1-1 later: the line to wait for is now Under 4.5 — and the row says the line it first named (Under 3.5), its chance then and now, the score then', /85%\+ at Under 4\.5 or higher/.test(ub) && /First named here: Under 3\.5 \(\d+% then, at 0-0, [^)]*\) — \d+% now/.test(ub), ub);
  check('[1] …and which way the game has run: against it (goals came) — the 85% line is further out', /The 85% line is now Under 4\.5 : the game has run against it since/.test(ub), ub);
  // (1.84.19, soccer's own clock: with 63 minutes left the 85% line is Over 6.5 now, it was Over 5.5 — the corners are first looked at a few minutes later in play, where it is Over 5.5)
  const cw = mk(), c0 = row(cw.show(0.65).rows, /Total Corners Over 8\.5/), co = row(cw.show(0.4).rows, /Total Corners Over 8\.5/);
  check('[1] …the corners\' first line is Over 5.5', /85%\+ at Over 5\.5 or lower/.test(c0) && !/First named/.test(c0), c0);
  check('[1] an Over whose 85% line has moved toward it (corners came faster): "the game has run this bet\'s way since — Over 5.5 is still at 85%+"', /First named here: Over 5\.5[^.]*\. The 85% line is now Over 6\.5 : the game has run this bet's way since — Over 5\.5 is still at 85%\+/.test(co), co);
  const c = show(0.4), uc = row(c.rows, /Total Goals Under 2\.5/);
  check('[1] kept once: a second look names the same first line', /First named here: Under 3\.5/.test(uc) && store.dropmem['soccer:7'].q['total|score|game|game|under'].L === 3.5, uc);
  // the same line now as first named: no extra line
  const { show: show2, store: st2 } = mk();
  show2(0.4); const d = show2(0.4), ud = row(d.rows, /Total Goals Under 2\.5/);
  check('[1] while the line to wait for is still the one first named, no extra line', !/First named/.test(ud) && st2.dropmem['soccer:7'].q['total|score|game|game|under'].L === 4.5, ud);
  // before the game: nothing is kept
  const { X: X3, F: F3, store: st3 } = mk(); const pre = F3.moment(F3.FX.soccer(), null); X3.tagBets(pre.pred, pre.rec.names, 'soccer');
  const rec3 = { ...pre.rec, at: Date.now() - 3600e3, kind: 'pre' }; Object.assign(X3.cur, { data: rec3, preds: { pre: rec3 }, game: null, sport: 'soccer', key: 'soccer:7' });
  X3.scalpHtml(rec3);
  check('[1] before the game nothing is kept (the line first named is the first one named in play)', !st3.dropmem, st3.dropmem);
});

// ── [2] Real's line now ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('[2] Real\'s lines: read as numbers only, matched to the waiting total, "the drop is here"', () => {
  const { X, show } = mk();
  const names = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] };
  const read = new Set();
  const spy = o => new Proxy(o, { get(t, k) { if (typeof k === 'string') read.add(k); const v = t[k]; return v && typeof v === 'object' ? spy(v) : v; } });
  const out = (label, line, extra = {}) => ({ label, line, formattedLine: `${label[0]} ${line}`, odds: -115, americanOdds: '-115', decimalOdds: 1.87, price: 1.87, ...extra });
  const J = { groups: [{ id: 1, title: 'Total Goals' }, { id: 2, title: 'Alternate Total Goals' }, { id: 3, title: 'Fulham Total Goals' }, { id: 4, title: 'Total Corners' }, { id: 5, title: 'Match Result' }],
    markets: [
      { id: 10, oddsGroupId: 1, displayName: 'Total Goals', outcomes: [out('Over', 4.5), out('Under', 4.5)] },
      { id: 11, oddsGroupId: 2, displayName: 'Alternate Total Goals', outcomes: [out('Over', 2.5), out('Under', 2.5), out('Over', 5.5), out('Under', 5.5)] },
      { id: 12, oddsGroupId: 3, displayName: 'Fulham Total Goals', outcomes: [out('Over', 1.5), out('Under', 1.5)] },
      { id: 13, oddsGroupId: 4, displayName: 'Total Corners', outcomes: [out('Over', 9.5), out('Under', 9.5, { status: 'removed' }), out('Over', 9.5)] },
      { id: 14, oddsGroupId: 5, displayName: 'Match Result', outcomes: [out('Fulham', null), out('Draw', null), out('Tottenham', null)] }] };
  const M = X.bookLinesOf(spy(J), names, 'soccer');
  const got = Object.fromEntries([...M].map(([k, v]) => [k, v.L]));
  check('[2] the main total (4.5), a side\'s total (Fulham 1.5) and corners (9.5) — an "Alternate" list and a who-wins market name no line', got['total|score|game|game'] === 4.5 && got['total|score|a|game'] === 1.5 && got['total|stat cor|game|game'] === 9.5 && Object.keys(got).length === 3, got);
  check('[2] …and not one price-like field is read (odds, americanOdds, decimalOdds, price)', ![...read].some(k => /odd(?!sGroupId)|price/i.test(k)), [...read].filter(k => /odd(?!sGroupId)|price/i.test(k)));
  // the waiting Under 2.5 at 1-1 later (its 85% line Under 4.5): Real at Under 3.5 — not yet; at Under 4.5 — the drop
  show(0.7); // (the first line named)
  X.bookLive.set('soccer:7', { at: Date.now() - 60000, linesAt: Date.now() - 60000, lines: new Map([['total|score|game|game', { L: 3.5 }]]) });
  const a = show(0.4), ua = row(a.rows, /Total Goals Under 2\.5/);
  check('[2] Real at Under 3.5 with the 85% line at Under 4.5: "Real\'s line now: Under 3.5 (read 1 min ago) — N% by the reading\'s numbers: not yet — the drop is Under 4.5 or higher"', /Real's line now: Under 3\.5 \(read 1 min ago\) — \d+% by the reading's numbers: not yet — the drop is Under 4\.5 or higher/.test(ua), ua);
  X.bookLive.set('soccer:7', { at: Date.now() - 30000, linesAt: Date.now() - 30000, lines: new Map([['total|score|game|game', { L: 4.5 }]]) });
  const b = show(0.4), ub = row(b.rows, /Total Goals Under 2\.5/);
  check('[2] Real moves to Under 4.5: "the drop is here — at or past the 85% line (Under 4.5)"', /Real's line now: Under 4\.5 \(read just now\) — \d+% by the reading's numbers: the drop is here — at or past the 85% line \(Under 4\.5\)/.test(ub), ub);
  const pc = +((/Real's line now: Under 4\.5 \(read just now\) — (\d+)%/.exec(ub) || [])[1]);
  check('[2] …its chance is the reading\'s own number for that line (85%+)', pc >= 85, ub);
  const strip1 = strip(X.scalpCallHtml());
  check('[2] the strip on top of Team picks says it too: "Real Under 4.5 — the drop is here"', /Real Under 4\.5 — the drop is here/.test(strip1), strip1);
  X.bookLive.set('soccer:7', { at: Date.now(), linesAt: Date.now(), lines: new Map() });
  const c = show(0.4), uc = row(c.rows, /Total Goals Under 2\.5/);
  // (1.70.10 c: the sentence the same on every row is said once under the rows — "is any of these totals" —, a row's own otherwise)
  check('[2] Real read but none of its lines is this total: said plainly', /None of Real's lines is this total as one line now \(read just now\)/.test(uc) || (/None of Real's lines is any of these totals as one line now \(read just now\)/.test(c.html) && !/is this total as one line/.test(c.html)), uc);
  X.bookLive.set('soccer:7', { at: Date.now(), linesAt: null, lines: new Map(), failed: 1 });
  const cf = show(0.4), ucf = row(cf.rows, /Total Goals Under 2\.5/);
  check('(review) [2] the first read failed: "Real\'s line couldn\'t be read just now" — never "none of its lines"', /Real's line couldn't be read just now/.test(ucf) && !/None of Real's lines/.test(ucf), ucf);
  X.bookLive.clear();
  const d = show(0.4), ud = row(d.rows, /Total Goals Under 2\.5/);
  check('[2] not read yet: no line about Real at all', !/Real/.test(ud), ud);
  check('[2] the list\'s note says how it works (in play)', /each also keeps the line it first named and its chance now; and Real's own line is read again every 108 s \(the line only\)/.test(strip(d.html)), strip(d.html).slice(-500));
});

// ── (review) [4] matching a market of Real's to the right question ───────────────────────────────────────────────────────────────────
part('(review) [4] only a market that asks the same total, as one line, of no player, names Real\'s line', () => {
  let X; try { X = L(['bookLinesOf', 'bookKeyOf', 'bookGap', 'BOOK_EVERY', 'tagBets'], { settings: { minConf: 60 } }); } catch { X = L(['bookLinesOf', 'bookKeyOf', 'BOOK_EVERY', 'tagBets'], { settings: { minConf: 60 } }); X.bookGap = () => NaN; } // (the build before the review has no bookGap)
  const o = (label, line, x = {}) => ({ label, line, ...x });
  const nfl = { a: ['PIT', 'Steelers', 'Pittsburgh Steelers'], h: ['BAL', 'Ravens', 'Baltimore Ravens'] };
  const keys = (J, names, sp) => Object.fromEntries([...X.bookLinesOf(J, names, sp)].map(([k, v]) => [k, v.L]));
  // NFL: player sack props only — no game line
  const J1 = { groups: [{ id: 1, title: 'T.J. Watt Sacks', playerId: 9 }, { id: 2, title: 'Roquan Smith Sacks', playerId: 8 }],
    markets: [{ id: 1, oddsGroupId: 1, category: 'player', displayName: 'Sacks', outcomes: [o('Over', 0.5), o('Under', 0.5)] }, { id: 2, oddsGroupId: 2, displayName: 'Sacks', outcomes: [o('Over', 0.5), o('Under', 0.5)] }] };
  check('(review) [4] players\' sack props (a player\'s group, a player market) are never the game\'s sacks', !Object.keys(keys(J1, nfl, 'nfl')).length, keys(J1, nfl, 'nfl'));
  // a "Totals" group holding a half's total and a team's total
  const J2 = { groups: [{ id: 1, title: 'Totals' }], markets: [{ id: 1, oddsGroupId: 1, displayName: '1st Half Total', outcomes: [o('Over', 20.5), o('Under', 20.5)] }] };
  const J2b = { groups: [{ id: 1, title: 'Totals' }], markets: [{ id: 2, oddsGroupId: 1, displayName: 'Steelers Team Total', outcomes: [o('Over', 21.5), o('Under', 21.5)] }] };
  check('(review) [4] a "Totals" group holding only "1st Half Total", or only "Steelers Team Total": never the game\'s total', !('total|score|game|game' in keys(J2, nfl, 'nfl')) && !('total|score|game|game' in keys(J2b, nfl, 'nfl')), [keys(J2, nfl, 'nfl'), keys(J2b, nfl, 'nfl')]);
  // team-labelled outcomes
  const soc = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] };
  const J3 = { groups: [{ id: 1, title: 'Team Totals' }], markets: [{ id: 1, oddsGroupId: 1, displayName: 'Team Totals', outcomes: [o('Fulham Over', 1.5), o('Tottenham Under', 1.5)] }] };
  check('(review) [4] outcomes that name a team ("Fulham Over 1.5"): no game total', !Object.keys(keys(J3, soc, 'soccer')).length, keys(J3, soc, 'soccer'));
  const J4 = { groups: [{ id: 1, title: 'Total Goals (Regulation)' }], markets: [{ id: 1, oddsGroupId: 1, displayName: 'Total Goals (Regulation)', outcomes: [o('Over', 5.5), o('Under', 5.5)] }] };
  check('(review) [4] a regulation-time total is no full-game total', !Object.keys(keys(J4, { a: ['NJD', 'Devils'], h: ['PIT', 'Penguins'] }, 'nhl')).length);
  const J5 = { groups: [{ id: 1, title: 'Total Goals' }], markets: [{ id: 1, oddsGroupId: 1, displayName: 'Total Goals', outcomes: [o('Over', null, { formattedLine: '-110' }), o('Under', null, { formattedLine: '-110' })] }] };
  check('(review) [4] no line given and a stray number ("-110") in its text: no line read', !Object.keys(keys(J5, soc, 'soccer')).length, keys(J5, soc, 'soccer'));
  // counted numbers: the waiting row and Real's market keyed alike, whatever Claude's counts word
  const cases = [['Total Cards', 'cards'], ['Total Shots on Target', 'shots on target'], ['Total Shots', 'shots'], ['Total Corners', 'corners']];
  const got = cases.map(([mk, cw]) => { const J = { groups: [{ id: 1, title: mk }], markets: [{ id: 1, oddsGroupId: 1, displayName: mk, outcomes: [o('Over', 4.5), o('Under', 4.5)] }] };
    const bk = X.bookKeyOf({ market: mk, pick: 'Over 6.5', team: 'game', counts: cw }, { sport: 'soccer', names: soc }), M = X.bookLinesOf(J, soc, 'soccer');
    return { mk, q: bk && bk.q, L: bk && M.get(bk.q) ? M.get(bk.q).L : null }; });
  check('(review) [4] a waiting "Total Cards" / "Shots on Target" / "Shots" / "Corners" (Claude\'s own counts word) meets Real\'s market of it', got.every(x => x.L === 4.5), got);
  const nflTd = X.bookKeyOf({ market: 'Total Touchdowns', pick: 'Over 4.5', team: 'game', counts: 'touchdowns' }, { sport: 'nfl', names: nfl }), Jtd = { groups: [{ id: 1, title: 'Total Touchdowns' }], markets: [{ id: 1, oddsGroupId: 1, displayName: 'Total Touchdowns', outcomes: [o('Over', 5.5), o('Under', 5.5)] }] };
  check('(review) [4] …and football\'s touchdowns', nflTd && X.bookLinesOf(Jtd, nfl, 'nfl').get(nflTd.q)?.L === 5.5, nflTd);
  // failed reads back off
  check('(review) [4] a failed read waits the gap, doubled for each failure in a row (×4 at most) — never sooner', X.bookGap({ failed: 0 }) === X.BOOK_EVERY && X.bookGap({ failed: 1 }) === X.BOOK_EVERY && X.bookGap({ failed: 2 }) === 2 * 180000 && X.bookGap({ failed: 3 }) === 4 * 180000 && X.bookGap({ failed: 9 }) === 4 * 180000); // (1.66 (c): the cadence 108 s, the back-off kept at 1.61's 3-minute steps)
});

// ── [3] the gate ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('[3] bookTick asks Real only while a total waits in play on screen, the panel open and the tab in front', () => {
  const { X, show } = mk();
  show(0.4);
  X.view.open = true;
  check('[3] a total waiting in play on screen, the panel open, the tab in front: wanted', X.bookWanted() === true, { seen: X.scalpSeen, key: X.cur.key });
  X.view.open = false; const closed = X.bookWanted(); X.view.open = true;
  check('[3] the panel shut: not wanted', closed === false);
  const g0 = X.cur.game; X.cur.game = { ...g0, status: 'closed', isClosed: true, gameEndDateTime: new Date().toISOString() }; const over = X.bookWanted(); X.cur.game = g0;
  check('[3] the game over: not wanted', over === false);
  X.cur.key = 'soccer:8'; const other = X.bookWanted(); X.cur.key = 'soccer:7';
  check('[3] another game on screen than the one whose totals wait: not wanted', other === false);
  const { X: Y, F: FY } = mk(); const pre = FY.moment(FY.FX.soccer(), null); Y.tagBets(pre.pred, pre.rec.names, 'soccer');
  const rec = { ...pre.rec, at: Date.now() - 3600e3, kind: 'pre' }; Object.assign(Y.cur, { data: rec, preds: { pre: rec }, game: null, sport: 'soccer', key: 'soccer:7' }); Y.view.open = true; Y.scalpHtml(rec);
  check('[3] before the game (nothing waits in play): not wanted', Y.bookWanted() === false);
  check('[3] 108 s apart (3 minutes before 1.66\'s 40% cut)', X.BOOK_EVERY === 108000);
  const src = require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
  const body = src.slice(src.indexOf('async function bookTick()'), src.indexOf('/** The line first named for a question'));
  check('[3] one GET of /odds/markets through the read pool (realGetRaw), never another verb, no reading under way, signed in, not paused', /realGetRaw\(`\/odds\/markets\?sport=\$\{sp\}&gameId=\$\{g\.id\}`(?:, \{ noKeep: true \})?\)/.test(body) /* (1.64.2: never kept with Real's answers — noKeep) */ && /fgBusy\(\) \|\| cur\.phase === 'busy'/.test(body) && /!canRead\(\)/.test(body) && /pausedFor\(\) > 0/.test(body) && !/method|POST|PUT|DELETE/.test(body), body.slice(0, 300));
  check('[3] what is read stays in tab memory: bookTick stores nothing (no gs / GM_setValue)', !/\bgs\(|GM_setValue/.test(body));
  check('[3] …and it is never handed to Claude, the review or Edge: bookLive is read only by "Wait for the drop"', (src.match(/bookLive\b/g) || []).length === (src.slice(src.indexOf('/* 1.61 — "Wait for the drop", made plain'), src.indexOf('const RES_WORD')).match(/bookLive\b/g) || []).length);
  check('[3] the timer: every 12 s it looks (20 s before 1.66), never more than once in 108 s a game', /setInterval\(\(\) => \{ bookTick\(\); \}, 12000\)/.test(src));
});

part('(second look) a first line named, and no line at 85% now', () => {
  const X = L(['dropLines']);
  const fm = { L: 4.5, over: false, c: 86, at: Date.now() - 600000, sc: '0-0' };
  for (const [tg, re, what] of [[{ none: true, over: false, K: 2 }, /No line reaches 85% by the reading's numbers now/, 'none reaches the bar'], [{ won: true, over: false, L: 3.5 }, /The nearest line at 85% is already won/, 'the nearest is won'], [null, /The reading's numbers can't price another line of it now/, 'cannot be priced']]) {
    let h = ''; try { h = strip(X.dropLines({ market: 'Total Goals', pick: 'Under 3.5' }, null, tg, fm, null, 85).html); } catch (e) { h = 'threw: ' + e.message; }
    check(`(second look) ${what}: the row still says the line first named and why no line is at 85% (it threw before its reason was declared)`, /First named here: Under 4\.5/.test(h) && re.test(h), h);
  }
});

console.log(`\n${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
