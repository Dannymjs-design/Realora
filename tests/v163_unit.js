// 1.63 — the user's list after 1.62.2:
//   [1] "there should always be a total points, goals whatever sport there is in a tile with the regular on track for and time left":
//       the Total tile carries the game's whole total always — projected before the game, on track for and the time left in play, the final
//   [2] "it was telling me to wait for drop then if the game got worse than expected the supposed edge line drops further which is good if i
//       didn't take it but bad if i did take the first wait for it drop line": ☆ I took … on a waiting total in play; while you hold a line
//       of that total its row names no other line to wait for and says how yours stands
//   [4] "can we get a high low avg on the live projection?": every live number keeps the highest, the lowest and the average it has been
//       on track for (pjhist), shown beside its "on track for"
// The fixtures are made up.   Run: node tests/v163_unit.js   (V163_FILE = an older copy runs it on one)
'use strict';
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load: load17 } = require('./_script'), { nrLoad } = require('./_n1790'), load0 = nrLoad(load17); // (1.79.0 (R): the live line's "Needs N in 17m · 1.15× normal" read back in 1.70.12's words — tests/_n1790.js)
const FILE = process.env.V163_FILE || undefined;
const L = (names, store = {}, o = {}) => load0(names, store, { file: FILE, ...o });
const SRC = require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
// (1.70.3 (C): soccer's corners and cards rows under the goals' carry their own "on track for" — a corners or cards card's number, not the
//  tile's — so the tile's own number is counted without them: noCnt)
const noCnt = h => String(h || '').replace(/<div class="lw skct"[^>]*>.*?<\/div>/g, '');
const OT1 = s => (String(s).match(/on track for/g) || []).length === 1 && / left(?: in the game)? · on track for (?:[A-Z]{2,4} )?[+−]?\d+(?:\.\d)?\b/.test(String(s)); // (1.63.10, the user: "can the live projection be inputed next to the time left?" — once, right after the time left; never a high / low / avg) // (1.70.7 F10: the tiles say "left in the game", not the head clock's)
const rowsOf = h => String(h).split('<div class="wrow">').slice(1).map(x => strip(x.replace(/<\/div>\s*<\/div>.*$/, '')));
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`.slice(0, 1200)); };
const part = (name, fn) => { console.log(`\n── ${name}`); try { return fn(); } catch (e) { check(`${name}: ran`, false, String(e && e.stack || e).slice(0, 600)); return null; } };
const opt = name => { try { return L([name], {})[name]; } catch { return undefined; } };

const NAMES = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'scalpHtml', 'liveOf', 'isLive', 'playedOut', 'mbLoad', 'mbHtml', 'dropTake', 'dropHeld', 'gameTotHtml', 'pjSee', 'pjOf', 'pjTxt', 'liveNumsHtml', 'mbBox', 'pjPersist', 'pjLoad'];
const mk = (store = { settings: { minConf: 60, learn: true } }) => {
  let X; try { X = L(NAMES, store); } catch (e) { X = null; }
  if (!X) return null;
  const F = require('./_sgp_fx')(X, 60);
  // (1.84.16: the owner, Dec 25 2026, "Yes to all eight" — the likely range is no gate and a total at 75–84% waits for nothing: the waiting total of these checks is an Under 2.5, a goal under 1.61's Under 3.5, and every line of its row with it)
  // (1.84.27: in hockey and soccer a row waits on the clock — v214_wait_unit —, so "I took …" is checked on a basketball game's total)
  const FX2 = () => { const f = F.FX.nba(); f.team_picks = [F.tp('Total Points', 'Under 232.5', 'game', 62)]; f.props = []; return f; };
  const show = (fl, opts = {}) => { const pre = F.moment(FX2(), null), m = F.moment(FX2(), fl); X.tagBets(pre.pred, pre.rec.names, pre.sport);
    const rec = { ...pre.rec, at: 1700000000000, kind: 'pre' }; F.lend(X, m);
    if (opts.score) Object.assign(m.game, opts.score);
    Object.assign(X.cur, { data: rec, preds: { pre: rec }, game: m.game, sport: m.sport, key: `${m.sport}:7` });
    const h = X.scalpHtml(rec); return { rows: rowsOf(h), html: h, rec, game: m.game, m }; };
  return { X, F, show, store };
};
const row = (rows, re) => rows.find(r => re.test(r)) || '';
const btns = h => [...String(h).matchAll(/data-act="dropTake" data-id="([^"]*)" data-l="([^"]*)"/g)].map(m => ({ id: m[1].replace(/&#39;/g, "'").replace(/&amp;/g, '&'), l: m[2] }));

part('[2] ☆ I took … on a waiting total: held, no other line named while you hold it, taken off again', () => {
  const T = mk(); check('[2] the script has dropTake / dropHeld', !!(T && T.X.dropTake && T.X.dropHeld)); if (!T || !T.X.dropTake) return;
  const { X, show, store } = T;
  const at = (a, h) => ({ score: { awayTeamScore: a, homeTeamScore: h } }), S0 = at(34, 34), S1 = at(66, 70);
  const a = show(0.7, S0), ua = row(a.rows, /Total Points Under 232\.5/), bs = btns(a.html).filter(b => /^Under 245\.5$/.test(b.l));
  check('[2] at 34-34 the row names Under 245.5 — and offers "☆ I took Under 245.5"', /Under 245\.5 is 89% now/.test(ua) && /I took Under 245\.5/.test(ua) && bs.length === 1, ua);
  check('[2] the tap keeps it as one of your bets', X.dropTake(bs[0].id, 'Under 245.5', '') === true);
  const M = store['mine:nba:7'], e = M && M.l && M.l[0];
  check('[2] …stored with the game\'s bets: the line, its chance then, the score then — no stake, no price', !!e && /^W:/.test(e.ref) && /Under 245\.5/.test(e.x) && Number.isFinite(e.c) && e.sc === '34-34' && !/odds|price|stake/i.test(JSON.stringify(M)), M);
  const b = show(0.4, S1), ub = row(b.rows, /Total Points Under 232\.5/);
  check('[2] later at 66-70 the 85% line has moved — but the row names no other line: it says yours, its chance then and now', /Yours: [^—]*Under 245\.5/.test(ub) && /% when you took it at 34-34/.test(ub) && /% now/.test(ub) && !/Under [\d.]+ is \d+% now/.test(ub) && !/First named here/.test(ub) && !/I took/.test(ub), ub);
  check('[2] …and "Your bets on this game" lists it with how it stands', /Under 245\.5/.test(strip(X.mbHtml())), strip(X.mbHtml()));
  const wref = (String(b.html).match(/data-act="dropTake" data-w="([^"]*)"/) || [])[1];
  check('[2] "take it off" undoes it — the row names the line at the bar again', !!wref && X.dropTake('', '', wref.replace(/&amp;/g, '&')) === true && /Under 24\d\.5 is [89]\d% now/ /* (1.84.24: the line the tile names, kept: Under 245.5) */.test(row(show(0.4, S1).rows, /Total Points Under 232\.5/)), wref);
  check('[2] …and nothing is left in your bets', !store['mine:nba:7'] || !(store['mine:nba:7'].l || []).length, store['mine:nba:7']);
  const c = show(0.4, S1), bc = btns(c.html).filter(x => /^Under 24\d\.5$/.test(x.l));
  X.dropTake(bc[0] && bc[0].id, bc[0] && bc[0].l, ''); X.dropTake(bc[0] && bc[0].id, bc[0] && bc[0].l, '');
  check('[2] one line held a total: a second tap keeps one', (store['mine:nba:7'].l || []).length === 1, store['mine:nba:7']);
  check('[2] a line not offered is never kept', X.dropTake('nope', 'Under 9.5', '') === false && X.dropTake(bc[0].id, 'Over lots', '') === false);
  const pre = mk(); const p0 = pre.F.moment(pre.F.FX.soccer(), null); pre.X.tagBets(p0.pred, p0.rec.names, 'soccer'); const r0 = { ...p0.rec, at: 1700000000000, kind: 'pre' };
  Object.assign(pre.X.cur, { data: r0, preds: { pre: r0 }, game: null, sport: 'soccer', key: 'soccer:7' });
  check('[2] before the game there is nothing to take (the drop is an in-play thing)', !btns(pre.X.scalpHtml(r0)).length);
});

part('[4] the live projection\'s high, low and average', () => {
  const store = {}, X = (() => { try { return L(['pjSee', 'pjOf', 'pjTxt', 'cur', 'liveNumsHtml'], store); } catch { return null; } })();
  check('[4] the script has pjSee / pjOf', !!(X && X.pjSee)); if (!X || !X.pjSee) return;
  Object.assign(X.cur, { key: 'nba:9', game: { status: 'inprogress', period: 2, timeRemainingMinutes: 5, awayTeamScore: 50, homeTeamScore: 48 } });
  const N = (have, more, extra = {}) => ({ wk: 'nba:9|w|T|total|score|game', pj: 1, have, more, kind: 'count', secs: 1500, tot: 2880, ticks: true, haveTxt: 'h', needTxt: 'n', ...extra });
  const t0 = 1.8e12;
  // (1.63.4: a look only once Real's clock has moved — each look here a moment later on the clock)
  X.pjSee(N(98, 122, { secs: 1500 }), t0); X.pjSee(N(98, 140, { secs: 1495 }), t0 + 5000); X.pjSee(N(100, 130, { secs: 1475 }), t0 + 25000);
  check('[4] two looks (the one 5 s after the first is skipped — every 20 s at most): nothing shown yet', X.pjOf(N(0, 0)) === null && X.pjTxt(N(0, 0)) === '', X.pjOf(N(0, 0)));
  X.pjSee(N(104, 106, { secs: 1450 }), t0 + 50000);
  const h = X.pjOf(N(0, 0));
  check('[4] three looks: high 230, low 210, average 220', !!h && h.hi === 230 && h.lo === 210 && Math.abs(h.avg - 220) < 1e-9 && h.n === 3, h);
  check('[4] …said as "high 230.0 · low 210.0 · avg 220.0"', X.pjTxt(N(100, 120)) === 'high 230.0 · low 210.0 · avg 220.0', X.pjTxt(N(100, 120)));
  const raw = String(X.liveNumsHtml(N(104, 106, { line: 215.5, dir: 'over' }))), html = strip(raw);
  // (1.69.0 (k): the high / low / avg leave the card's text for the hover of its "on track for" number, in the same words — the user's "Yes go with the recommendation"; it was " · high 230.0 · low 210.0 · avg 220.0" after the number)
  check('[4] in the hover of the card\'s "on track for" (never in its text)', /on track for 210\.0/.test(html) && !/high 230/.test(html) && /<b class="lp[^"]*" title="[^"]*high 230\.0 · low 210\.0 · avg 220\.0/.test(raw), raw);
  // (1.65.0 (a): liveNumsHtml takes a second argument, a prop's minutes and fouls — tests/v165a_unit.js)
  check('[4] …and never on a tile (1.63.5: the Spread / Total tiles list their lines and chances now — the high / low / avg stay on the cards)', /function liveNumsHtml\(n0(?:, pm = null)?(?:, warn = '')?(?:, nv = null)?\) \{/.test(SRC) && !/if \(tile\) return/.test((/\n  function liveNumsHtml\([^]*?\n  }\n/.exec(SRC) || [""])[0]) /* (1.98.0: in its own body; the apps' strip has a tile of its own) */); // (1.79.0 (R): a fourth argument, the readout — nvOf)
  check('[4] kept in storage so a reload keeps it (the game\'s numbers only — no team, no price)', !!(store.pjhist && store.pjhist['nba:9']) && !/odds|price/i.test(JSON.stringify(store.pjhist)), store.pjhist);
  const M = (have, more, who, secs = 1500) => ({ wk: 'nba:9|w|T|spread|score|game', pj: 1, have, more, kind: 'margin', who, oth: who === 'BOS' ? 'NYK' : 'BOS', secs });
  X.pjSee(M(2, 4, 'BOS'), t0); X.pjSee(M(1, 1, 'BOS', 1479), t0 + 21000); X.pjSee(M(5, 3, 'BOS', 1458), t0 + 42000); X.pjSee(M(-2, -4, 'NYK', 1437), t0 + 63000);
  // (1.63.1, the real game watched: a margin is one number seen from either side — NYK's −6 is BOS's +6, and NYK's record is BOS's the other way round)
  // (1.69.0 (k): a margin in words as Results writes it — the user's "Yes go with the recommendation"; it was "BOS high +8.0 · low +2.0 · avg +5.5" / "NYK high −2.0 · low −8.0 · avg −5.5")
  check('[4] a margin by whose it is: "high BOS by 8.0 · low BOS by 2.0 · avg BOS by 5.5", NYK\'s the same the other way round', X.pjTxt(M(5, 0, 'BOS')) === 'high BOS by 8.0 · low BOS by 2.0 · avg BOS by 5.5' && X.pjTxt(M(-5, 0, 'NYK')) === 'high BOS by 2.0 · low BOS by 8.0 · avg BOS by 5.5', [X.pjTxt(M(5, 0, 'BOS')), X.pjTxt(M(-5, 0, 'NYK'))]);
  Object.assign(X.cur, { game: { status: 'closed', period: 4, awayTeamScore: 110, homeTeamScore: 100 } });
  const before = JSON.stringify(X.pjOf(N(0, 0))); X.pjSee(N(110, 300), t0 + 90000);
  check('[4] nothing is added once the game is over', JSON.stringify(X.pjOf(N(0, 0))) === before);
});

part('[1] the game\'s whole total on the Total tile, always', () => {
  const T = mk(); check('[1] the script has gameTotHtml', !!(T && T.X.gameTotHtml)); if (!T || !T.X.gameTotHtml) return;
  const { X, F } = T;
  const pre = F.moment(F.FX.soccer(), null); const rec = { ...pre.rec, at: 1700000000000, kind: 'pre' };
  Object.assign(X.cur, { data: rec, preds: { pre: rec }, game: null, sport: 'soccer', key: 'soccer:7' });
  const P = +rec.pred.projected_points.away + +rec.pred.projected_points.home, a = strip(X.gameTotHtml(rec));
  check('[1] before the game: "Game goals: projected …" (the reading\'s total)', /^Game goals: projected \d+\.\d$/.test(a) && Math.abs(parseFloat(a.split('projected ')[1]) - P) < 0.051, a);
  const m = F.moment(F.FX.soccer(), 0.4); F.lend(X, m); Object.assign(X.cur, { game: m.game });
  const b = strip(noCnt(X.gameTotHtml(rec)));
  // (1.63.5: in play the Total tile lists the total's open lines with their chance now — the user: "i could've picked a over 0.5 early on and
  //  now its slowly going down" —; "on track for" and the high / low / avg stay on the cards. Without the lines (a reading's own cards
  //  view): what it has and the time left.)
  const b0 = strip(X.gameTotHtml(rec, false, false));
  check('[1] in play: the total so far and the time left (ticking as the cards\', whole seconds), with where it is on track for beside it (1.63.10), then its lines with their chance now', /^\d+ so far · \d+:\d{2} left(?: in the game)? · on track for \d+\.\d (Over|Under) \d+\.5 \d+%/.test(b) && OT1(b) && !/high|avg/.test(b) && /class="lt"/.test(X.gameTotHtml(rec)) && /^Game goals: \d+ so far · \d+:\d{2} left(?: in the game)? · on track for \d+\.\d$/.test(b0), [b, b0]); // (1.70.7 F10: the tiles say "left in the game", not the head clock's)
  const g = { ...m.game, status: 'closed', period: 2, awayTeamScore: 2, homeTeamScore: 1 }; Object.assign(X.cur, { game: g });
  const c = strip(X.gameTotHtml(rec));
  check('[1] after the final: the final and what was projected', /^Game goals: 3 final · projected \d+\.\d$/.test(c), c);
  const nba = { ...rec, sport: 'nba', pred: { ...rec.pred, projected_points: { away: 112.4, home: 108.1 } } };
  Object.assign(X.cur, { game: null, sport: 'nba' });
  check('[1] the word is the sport\'s: points', /^Game points: projected 220\.5$/.test(strip(X.gameTotHtml(nba))), strip(X.gameTotHtml(nba)));
  Object.assign(X.cur, { sport: 'tennis' });
  check('[1] not for one-on-one sports or golf', X.gameTotHtml({ ...rec, sport: 'tennis' }) === '' && X.gameTotHtml({ ...rec, sport: 'golf' }) === '');
});

part('[3] the games list: what its test found', () => {
  const now = Date.now(), H = 3600e3, g = (sport, id, st) => ({ key: `${sport}:${id}`, sport, id, label: `${sport} ${id}`, start: now + st });
  const mkL = (auto, more = {}) => L(['multiNext', 'multiGames', 'multiAll', 'cur', 'view'], { settings: { minConf: 60, apiKey: 'sk-ant-x', dailyBudget: 50, auto }, ...more,
    multi: { v: 1, sets: [{ id: 'm1', made: now, games: [g('nba', 1, 2 * H), g('nba', 2, 3 * H)] }, { id: 'old', made: now - 20 * 864e5, games: [g('nhl', 5, -15 * 864e5)] }] }, 'pred:nba:2': { pred: { team_picks: [] }, at: now, kind: 'pre' } });
  const X = mkL(false); Object.assign(X.cur, { key: 'nba:1', offPage: false, phase: 'ready', data: null }); Object.assign(X.view, { multi: null, pick: null, open: false });
  const nx = X.multiNext();
  check('[3] on a listed game\'s own page with automatic readings off (nothing read for it): the list reads it — it used to wait until the game had started', !!nx && `${nx.sport}:${nx.id}` === 'nba:1', nx);
  const Y = mkL(true); Object.assign(Y.cur, { key: 'nba:1', offPage: false, phase: 'ready', data: null }); Object.assign(Y.view, { multi: null, pick: null, open: true });
  check('[3] …with automatic readings on, the game on screen is still the panel\'s to read (never paid twice)', !Y.multiNext(), Y.multiNext());
  check('[3] a list whose games started more than 14 days ago (1.67.0 (a): 3 before) is gone when read, not only when another is written', X.multiAll().map(s => s.id).join() === 'm1', X.multiAll().map(s => s.id));
  try {
    const NM = ['sgpPlayerOf','sgpBuild','sgpRow','sgpLeg','sgpSim','sgpCombo','sgpLines','tagBets','genLines','genPred','supportOf','trackPick','cur','fracLeftRaw','goalCurve','betRelation','againstRel','multiBuild','multiLegs','multiSim','settleOf','sorted','lineBar','totRow','settings','betOf','multiBuilt'];
    const Z = L(NM, { settings: { minConf: 60, learn: true, totalsHigh: true } }), fx = require('./_sgp_fx')(Z, 60), deep = x => JSON.parse(JSON.stringify(x));
    const rd = (sp, at) => { const f = fx.FX[sp](), m = fx.moment(f), b = fx.build(Z, m, { at, T: 60 }); return { ...deep(b.saved), sport: sp, kind: 'pre', bar: 60 }; };
    const games = ['nba', 'soccer'].map((sp, i) => ({ key: `${sp}:${i}`, sport: sp, id: i, label: sp, rec: rd(sp, 1700000000000 + i) }));
    const a = Z.multiBuilt({ id: 'm1' }, games, 60); Z.settings.totalsHigh = false;
    const b = Z.multiBuilt({ id: 'm1' }, games, 60), fresh = Z.multiBuild(games, 60);
    check('[3] ⚙ "Totals need 85%" switched: the list\'s lines follow at once (it kept the old ones until a reading changed)', a !== b && b.singles.length === fresh.singles.length, [a.singles.length, b.singles.length, fresh.singles.length]);
  } catch (e) { check('[3] the combos memo: ran', false, String(e && e.stack || e).slice(0, 400)); }
});

part('[5] the review\'s findings', () => {
  const T = mk(); if (!T || !T.X.dropTake) { check('[5] the script has dropTake', false); return; }
  const { X, show, store } = T;
  // a line taken off "Wait for the drop" settles once the game is over, though its reading is still saved
  const a = show(0.7, { score: { awayTeamScore: 34, homeTeamScore: 34 } }), bs = btns(a.html).filter(b => /^Under 245\.5$/.test(b.l)); X.dropTake(bs[0] && bs[0].id, 'Under 245.5', '');
  store['pred:nba:7'] = a.rec; X.cur.preds = { pre: a.rec };
  const fin = { ...a.game, status: 'closed', isClosed: true, period: 4, timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 110, homeTeamScore: 108 };
  let moved = null; try { moved = X.mbBox('nba', 7, fin, null); } catch (e) { moved = String(e); }
  const e0 = (store['mine:nba:7'] || {}).l?.[0];
  check('[5] a line you took settles from the final box though its reading is still saved (it waited 5 days and was let go uncounted)', moved === true && e0 && e0.res === 'won', { moved, e0 });
  // Real's line is never offered to keep (it is never stored)
  const T2 = mk(); const c = T2.show(0.7);
  check('[5] "I took" offers the panel\'s own lines only — never Real\'s line, which is never stored', !/dl\.book|book/.test(String(T2.X.dropTake)) && btns(c.html).every(b => /^(Over|Under) \d/.test(b.l)), btns(c.html));
  // high / low / avg: the newest reading's projections only
  const T3 = mk(); const d = T3.show(0.5), X3 = T3.X, old = { ...d.rec, at: 1690000000000 }, t = (d.rec.pred.team_picks || []).find(q => /total/i.test(q.market) && !/half|team/i.test(q.market));
  const t7 = t && { ...t, pick: 'Under 241.5', bet: null, live0: null }, ks = () => Object.keys((X3.pjLoad()['nba:7'] || {}).k || {}).length;
  const k0 = ks(); if (t7) X3.liveOf(t7, false, old); const k1 = ks(); if (t7) X3.liveOf(t7, false, d.rec); const k2 = ks();
  check('[5] an earlier reading\'s projection is not put in the high / low (it is another number); the newest reading\'s is', !!t7 && k1 === k0 && k2 === k0 + 1, [k0, k1, k2]);
  // the tile: the game total's high / low is not shown twice when the tile has its own total pick
  const gt = X3.gameTotHtml(d.rec, true), gt2 = X3.gameTotHtml(d.rec, false);
  check('[5] the tile shows no high / low at all in play (1.63.5: its lines and their chances instead), with or without its own total pick — its number once beside the time left (1.63.10)', !/class="pjr"/.test(gt + gt2) && OT1(strip(noCnt(gt))) && OT1(strip(noCnt(gt2))) && /\d+% /.test(strip(gt)) && /\d+% /.test(strip(gt2)), [strip(gt), strip(gt2)]);
  // two tabs: another tab's game is kept when this one saves
  const st4 = {}, X4 = L(['pjSee', 'pjOf', 'pjPersist', 'cur', 'isLive'], st4);
  Object.assign(X4.cur, { key: 'nba:1', game: { id: 1, sport: 'nba', status: 'inprogress', isClosed: false, period: 2, timeRemainingMinutes: 5, timeRemainingSeconds: 0 } });
  X4.pjSee({ wk: 'nba:1|w|T|x', have: 100, more: 120 }, 1e12);
  st4.pjhist = { ...(st4.pjhist || {}), 'nba:2': { at: 1e12, k: { 'nba:2|w|T|x': [1, 1, 1, 1, 1e12] } } };
  X4.pjPersist(1e12 + 1);
  check('[5] two tabs on two games: saving keeps the other tab\'s game', !!(st4.pjhist && st4.pjhist['nba:2'] && st4.pjhist['nba:1']), Object.keys(st4.pjhist || {}));
});

part('[6] the games list in the browser: a reload, one game failing, Try again', () => {
  const now = Date.now(), mkM = bg => { const X = L(['multiMay', 'cur', 'view', 'TAB_ID'], { settings: { auto: true }, bgRead: bg }); Object.assign(X.cur, { key: null, phase: 'idle' }); return X; };
  const A = mkM({ 'nba:1': { st: 'reading', by: 'gone1234', at: now - 4 * 60000, src: 'pick' } });
  check('[6] a page reloaded mid-reading: its mark, no longer renewed, is over after the lease (3 minutes) — it held the list 10', A.multiMay('nba', 1) === true);
  const A2 = mkM({ 'nba:1': { st: 'reading', by: 'other123', at: now - 60000, src: 'pick' } });
  check('[6] …a mark renewed a minute ago is another tab still reading it — left alone', A2.multiMay('nba', 1) === false);
  const B = mkM({ 'nba:2': { st: 'failed', why: 'real', n: 1, by: 'x', at: now - 30000 } }), B2 = mkM({ 'nba:2': { st: 'failed', why: 'real', n: 1, by: 'x', at: now - 4 * 60000 } });
  check('[6] a list game Real failed waits 3 minutes on its own (it was taken first again, the soonest, behind a pause that held every game)', B.multiMay('nba', 2) === false && B2.multiMay('nba', 2) === true);
  const src = require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
  check('[6] one list game Real failed sets no pause for the whole list', /if \(st === 'failed' && !\(src === 'pick' && why === 'real'\)\) bgBackOff\(why\)|if \(st === 'failed' (?:&& !refused )?&& !\(src === 'pick' && \(why === 'real' \|\| /.test(src) /* (1.63.2: a Claude failure of one list game too, once) */);
  check('[6] Try again clears the pause a failure set (it did nothing while it ran)', /a === 'multiRetry'[^\n]*gs\('bgBackoff', null\)/.test(src));
  check('[6] a page going away takes its reading marks and its lease with it', /addEventListener\('pagehide', \(\) => \{ try \{ const B = bgReadAll\(\)[^\n]*bgLeaseFree\(\)/.test(src));
});

console.log(`\n${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
