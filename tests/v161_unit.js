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
  const show = (fl, opts = {}) => { const pre = F.moment(F.FX.soccer(), null), m = F.moment(F.FX.soccer(), fl); X.tagBets(pre.pred, pre.rec.names, pre.sport);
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
  const a = show(0.7), ua = row(a.rows, /Total Goals Under 3\.5/);
  check('[1] at 0-0 with 63 minutes left: Total Goals Under 3.5 waits for Under 4.5 — nothing earlier to show yet', /85%\+ at Under 4\.5 or higher/.test(ua) && !/First named/.test(ua), ua);
  const mem = store.dropmem && store.dropmem['soccer:7'];
  check('[1] …kept in storage by game and question: Under 4.5, its chance then and the score then (no name, no price)', !!(mem && mem.q && mem.q['total|score|game|game|under'] && mem.q['total|score|game|game|under'].L === 4.5 && mem.q['total|score|game|game|under'].sc === '0-0' && Number.isFinite(mem.q['total|score|game|game|under'].c)), mem);
  check('[1] …nothing of a team, a player or a price in what is kept', !/odds|price|MCI|BAR|FUL|TOT|[A-Z][a-z]+ [A-Z][a-z]+/.test(JSON.stringify(store.dropmem)), store.dropmem);
  const b = show(0.4), ub = row(b.rows, /Total Goals Under 3\.5/);
  check('[1] at 1-1 later: the line to wait for is now Under 5.5 — and the row says the line it first named (Under 4.5), its chance then and now, the score then', /85%\+ at Under 5\.5 or higher/.test(ub) && /First named here: Under 4\.5 \(\d+% then, at 0-0, [^)]*\) — \d+% now/.test(ub), ub);
  check('[1] …and which way the game has run: against it (goals came) — the 85% line is further out', /The 85% line is now Under 5\.5 : the game has run against it since/.test(ub), ub);
  const co = row(b.rows, /Total Corners Over 8\.5/);
  check('[1] an Over whose 85% line has moved toward it (corners came faster): "the game has run this bet\'s way since — Over 5.5 is still at 85%+"', /First named here: Over 5\.5[^.]*\. The 85% line is now Over 6\.5 : the game has run this bet's way since — Over 5\.5 is still at 85%\+/.test(co), co);
  const c = show(0.4), uc = row(c.rows, /Total Goals Under 3\.5/);
  check('[1] kept once: a second look names the same first line', /First named here: Under 4\.5/.test(uc) && store.dropmem['soccer:7'].q['total|score|game|game|under'].L === 4.5, uc);
  // the same line now as first named: no extra line
  const { show: show2, store: st2 } = mk();
  show2(0.4); const d = show2(0.4), ud = row(d.rows, /Total Goals Under 3\.5/);
  check('[1] while the line to wait for is still the one first named, no extra line', !/First named/.test(ud) && st2.dropmem['soccer:7'].q['total|score|game|game|under'].L === 5.5, ud);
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
  // the waiting Under 3.5 at 1-1 later (its 85% line Under 5.5): Real at Under 4.5 — not yet; at Under 5.5 — the drop
  show(0.7); // (the first line named)
  X.bookLive.set('soccer:7', { at: Date.now() - 60000, lines: new Map([['total|score|game|game', { L: 4.5 }]]) });
  const a = show(0.4), ua = row(a.rows, /Total Goals Under 3\.5/);
  check('[2] Real at Under 4.5 with the 85% line at Under 5.5: "Real\'s line now: Under 4.5 (read 1 min ago) — N% by the reading\'s numbers: not yet — the drop is Under 5.5 or higher"', /Real's line now: Under 4\.5 \(read 1 min ago\) — \d+% by the reading's numbers: not yet — the drop is Under 5\.5 or higher/.test(ua), ua);
  X.bookLive.set('soccer:7', { at: Date.now() - 30000, lines: new Map([['total|score|game|game', { L: 5.5 }]]) });
  const b = show(0.4), ub = row(b.rows, /Total Goals Under 3\.5/);
  check('[2] Real moves to Under 5.5: "the drop is here — at or past the 85% line (Under 5.5)"', /Real's line now: Under 5\.5 \(read just now\) — \d+% by the reading's numbers: the drop is here — at or past the 85% line \(Under 5\.5\)/.test(ub), ub);
  const pc = +((/Real's line now: Under 5\.5 \(read just now\) — (\d+)%/.exec(ub) || [])[1]);
  check('[2] …its chance is the reading\'s own number for that line (85%+)', pc >= 85, ub);
  const strip1 = strip(X.scalpCallHtml());
  check('[2] the strip on top of Team picks says it too: "Real Under 5.5 — the drop is here"', /Real Under 5\.5 — the drop is here/.test(strip1), strip1);
  X.bookLive.set('soccer:7', { at: Date.now(), lines: new Map() });
  const c = show(0.4), uc = row(c.rows, /Total Goals Under 3\.5/);
  check('[2] Real read but listing no one line of it: said plainly', /Real lists no one line of this total now/.test(uc), uc);
  X.bookLive.clear();
  const d = show(0.4), ud = row(d.rows, /Total Goals Under 3\.5/);
  check('[2] not read yet: no line about Real at all', !/Real/.test(ud), ud);
  check('[2] the list\'s note says how it works (in play)', /each also keeps the line it first named and its chance now; and Real's own line is read again every 3 minutes \(the line only\)/.test(strip(d.html)), strip(d.html).slice(-500));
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
  check('[3] 3 minutes apart', X.BOOK_EVERY === 180000);
  const src = require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
  const body = src.slice(src.indexOf('async function bookTick()'), src.indexOf('/** The line first named for a question'));
  check('[3] one GET of /odds/markets through the read pool (realGetRaw), never another verb, no reading under way, signed in, not paused', /realGetRaw\(`\/odds\/markets\?sport=\$\{sp\}&gameId=\$\{g\.id\}`\)/.test(body) && /fgBusy\(\) \|\| cur\.phase === 'busy'/.test(body) && /!canRead\(\)/.test(body) && /pausedFor\(\) > 0/.test(body) && !/method|POST|PUT|DELETE/.test(body), body.slice(0, 300));
  check('[3] what is read stays in tab memory: bookTick stores nothing (no gs / GM_setValue)', !/\bgs\(|GM_setValue/.test(body));
  check('[3] …and it is never handed to Claude, the review or Edge: bookLive is read only by "Wait for the drop"', (src.match(/bookLive\b/g) || []).length === (src.slice(src.indexOf('/* 1.61 — "Wait for the drop", made plain'), src.indexOf('const RES_WORD')).match(/bookLive\b/g) || []).length);
  check('[3] the timer: every 20 s it looks, never more than once in 3 minutes a game', /setInterval\(\(\) => \{ bookTick\(\); \}, 20000\)/.test(src));
});

console.log(`\n${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
