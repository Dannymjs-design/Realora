// 1.84.27 — "Wait for the drop" as a condition with its chance (the owner, Dec 25 2026: "Yes to all eight"; the plan's R-040 to R-043).
//   [1] hockey and soccer: "If there is no goal by 49' (about 5 in 10), Under 2.5 is about 85%." — the row, the strip and the tile
//   [2] none before the start, under 25%, in the last 3% of regulation, in overtime, beside a line of the total he holds (★)
//   [3] held as first named; it came, a goal came first, a goal taken back; a reload and a second tab
//   [4] counted once the game is final, by sport: came or not, won or not; a goal nobody saw placed by Real's scorers and frames; 90 minutes
//   [5] basketball and football: two numbers, never an order to wait
//   [6] only what can wait: the game's and the sides' totals; Real lists none; under 50%; settled
//   [7] Real's line: one difference a total kept, never the line; the drop's words; its alert on a fresh read only, again after 5 minutes away
//   [8] nothing of it goes anywhere: no request, nothing in the problem log, nothing in Claude's words
// The games are made up.   Run: node tests/v214_wait_unit.js   (RP_FILE = another copy of the script: 1.84.21's is wrong on most)
'use strict';
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share are tests/v234_lead_back_unit.js's, and what they do to a request in play tests/v234_lead_payload_unit.js's)
const fs = require('fs'), path = require('path'), { load } = require('./_script');
const FILE = process.env.RP_FILE || undefined, SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`.slice(0, 1200)); };
const part = (name, fn) => { console.log(`\n── ${name}`); try { return fn(); } catch (e) { check(`${name}: ran`, false, String(e && e.stack || e).slice(0, 600)); return null; } };
const plain = h => String(h || '').replace(/<span class="[^"]*nolog[^"]*"[^>]*>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/ ([.,:;)])/g, '$1').trim();
const NAMES = ['cur', 'view', 'settings', 'tagBets', 'goalCurve', 'trackPick', 'liveBase', 'liveFr', 'isLive', 'lbBuild', 'scalpHtml', 'scalpCallHtml', 'tierHtml', 'ladTot', 'planTxt', 'scalpPlan', 'bookLive', 'fracLeftRaw', 'settleGame', 'diag', 'clearMemo: () => { lbMemo = null; }',
  '~waitOf', '~waitTile', '~waitEnd', '~waitCount', '~waitCntHtml', '~waitEnded', '~waitSee', '~waitGap', '~waitMemo', '~dropGone', '~dropMem2', '~WAIT_NEED', '~waitGapHtml', '~waitCall', '~nlNow', '~lkHas', 'forget: () => { try { waitMem = null; waitMemAt = 0; } catch { /* the build before */ } }', '~alerted'];
/** One tab over a storage of its own (or another tab's). */
function tab(store = { settings: { minConf: 60, learn: true, deep: false } }, opts = {}) {
  let X; try { X = load(NAMES, store, { file: FILE, ...opts }); } catch (e) { X = load(NAMES.filter(x => x !== 'diag'), store, { file: FILE, ...opts }); }
  const F = require('./_sgp_fx')(X, 60), tp = F.tp;
  const pre = (sport, ppts, picks, at = Date.now() - 2 * 3600e3) => { const f = F.FX[sport](); if (ppts) f.ppts = ppts; f.team_picks = picks; f.props = []; const m = F.moment(f, null); X.tagBets(m.pred, m.rec.names, sport); return { ...m.rec, at, ver: '1.84.21', kind: 'pre', bar: 60, tb: 85, pred: { ...m.pred, summary: 's' } }; };
  const base = (id, sport, a, h, x) => ({ id, sport, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, seasonType: 'regular', awayTeamScore: a, homeTeamScore: h, awayTeam: { key: 'FUL' }, homeTeam: { key: 'TOT' }, ...x });
  const at = {
    soccer: (min, a, h, x) => base(7, 'soccer', a, h, { period: min < 45 ? 1 : 2, periodName: min < 45 ? '1st Half' : '2nd Half', timeRemainingMinutes: min, timeRemainingSeconds: 0, ...x }),
    nhl: (min, a, h, x) => base(8, 'nhl', a, h, { period: 1 + Math.min(2, Math.floor(min / 20)), periodName: ['1st', '2nd', '3rd'][Math.min(2, Math.floor(min / 20))], timeRemainingMinutes: Math.floor(20 - (min % 20)), timeRemainingSeconds: Math.round((20 - (min % 20)) % 1 * 60), ...x }),
    nba: (min, a, h, x) => base(9, 'nba', a, h, { period: 1 + Math.min(3, Math.floor(min / 12)), periodName: '', timeRemainingMinutes: 12 - (min % 12), timeRemainingSeconds: 0, ...x }) };
  /** The game on screen, drawn: the strip, the list, the "About 4 in 5" box and the tile's drop line. */
  const draw = (game, rec, o = {}) => {
    const sport = rec.sport; Object.assign(X.cur, { game, sport, key: `${sport}:${game ? game.id : rec.id || 0}`, data: rec, preds: { pre: rec }, liveBox: null, phase: 'done', boxAt: Date.now(), watch: null }); X.view.lmode = ''; X.clearMemo();
    const B = o.nolist || !game ? null : X.lbBuild(false), list = X.scalpHtml(rec, B), strip = X.scalpCallHtml(), tier = X.tierHtml(), T = game && !o.notile ? X.ladTot(rec) : null;
    return { list: plain(list), strip: plain(strip), tier: plain(tier), tile: plain((/<div class="lw ldrop">.*?<\/div>/.exec((T && T.html) || '') || [''])[0]), html: list + strip + tier, B };
  };
  return { X, F, tp, pre, at, draw, store };
}
const W0 = (S, sp, id) => ((S.store.waits || {}).g || {})[`${sp}:${id}`]?.w || [];
const ODD = '\\((about \\d|more than 9) in 10\\)';

// ── [1] ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('[1] a wait is a condition with its chance', () => {
  const S = tab(), rec = S.pre('soccer', { away: 1.3, home: 1.2 }, [S.tp('Total Goals', 'Under 2.5', 'game', 62)]);
  const a = S.draw(S.at.soccer(20, 0, 0), rec);
  check('soccer, 20\' 0-0, Under 2.5 at 66%: the row says the minute, its chance and the line then', new RegExp(`Under 2\\.5 6\\d% now.*If there is no goal by \\d+' ${ODD}, Under 2\\.5 is about 85%\\.`).test(a.list), a.list.slice(0, 500));
  check('…the strip says it short: "Under 2.5 66% → 85% if no goal by 49\' (about 5 in 10)"', new RegExp(`Under 2\\.5 6\\d% → 85% if no goal by \\d+' ${ODD}`).test(a.strip), a.strip);
  check('…the tile the same wait, the same minute', new RegExp(`^(?:Wait for the drop|Or wait) · Under 2\\.5 is about 85% if no goal by \\d+' ${ODD}$`).test(a.tile) && (/by (\d+')/.exec(a.tile) || [])[1] === (/no goal by (\d+')/.exec(a.list) || [])[1], a.tile);
  check('…and the next goal\'s minute with its chance: "The next goal is 1 in 2 by 46\'" — no "due", no "wait for the line", no long dash in the rows', /The next goal is 1 in 2 by \d+'\./.test(a.list) && !/due|wait for the|—/.test(a.list + a.strip + a.tile), a.list.slice(0, 400));
  const w = W0(S, 'soccer', 7)[0];
  check('…kept in this browser: the line, the score, the minute and its chance when named', !!w && w.L === 2.5 && w.sc === '0-0' && w.m > 20 && w.o >= 25 && w.o <= 95 && w.s === 0, w);
  // the chance is the panel's own: no goal at the goals it expects between now and that minute. (Not the price of "no more goals" now over the same
  //  price then: that price is wider than plain chance early on and narrows as time runs, so it said 56 in 100 where 52 came, 108 finished matches.)
  if (w) { const row = L => ({ market: 'Total Goals', pick: `Under ${L}`, team: 'game', counts: 'score', confidence: 50 }), B = g => { S.X.cur.game = g; const b = S.X.liveBase(rec, g); return b.ra + b.rh; }, e = B(S.at.soccer(20, 0, 0)) - B(S.at.soccer(w.m, 0, 0)), o = Math.exp(-e),
      p = g => S.X.trackPick(row(0.5), false, rec, g, null).p, old = p(S.at.soccer(20, 0, 0)) / p(S.at.soccer(w.m, 0, 0));
    check('…its chance is no goal at the goals the reading\'s numbers expect between now and that minute, not one price over another', Math.abs(o * 100 - w.o) <= 1 && Math.abs(old * 100 - w.o) > 1.5, { o, said: w.o, old });
    const q = m => S.X.trackPick(row(2.5), false, rec, S.at.soccer(m, 0, 0), null).p; check('…and that minute is the first at which the line is at 85%: a few minutes before it is not', q(w.m) >= 0.84 && q(w.m - 4) < 0.85, [q(w.m - 4), q(w.m)]); }
  const N = tab(), rn = N.pre('nhl', { away: 3, home: 3 }, [N.tp('Total Goals', 'Under 6.5', 'game', 66)]), b = N.draw(N.at.nhl(25, 1, 1), rn);
  check('hockey, 5 minutes into the 2nd, 1-1: the minute is Real\'s own clock — "if no goal by 3:30 left in the 2nd"', new RegExp(`If there is no goal by (\\d+:\\d\\d left in the (2nd|3rd)|the end of the 2nd) ${ODD}, Under 6\\.5 is about 85%\\.`).test(b.list) && /if no goal by (\d+:\d\d left in the|the end of the)/.test(b.tile), [b.list.slice(0, 400), b.tile]);
  const wn = W0(N, 'nhl', 8)[0], J = (g, f) => { const B = S.X && N.X.liveBase(rn, g), x = B && B.J && B.J.find(z => z[0] === 0 && z[1] === 0); return x ? x[2] : null; };
  if (wn) { const g0 = N.at.nhl(25, 1, 1), f = 1 - wn.x, gM = { ...g0, madeUp: true, fracKnown: f, period: Math.min(3, 1 + Math.floor((1 - f) * 3 + 1e-9)), stw: 1 }; check('…its chance the walk\'s own cell with no goal added, now over then (never "Under 2.5 now": a level score\'s overtime would be lost)', Math.abs(100 * J(g0) / J(gM) - wn.o) <= 1.1, { now: J(g0), then: J(gM), said: wn.o }); } else check('hockey\'s wait is kept', false, N.store.waits);
  const c = N.draw(N.at.nhl(25, 1, 1), N.pre('nhl', { away: 3, home: 3 }, [N.tp('Total Goals', 'Under 7.5', 'game', 80)]));
  check('a total at 75 to 84% that can come waits here with its condition, not under "About 4 in 5"', !/Total Goals/.test(c.tier) && /⏳ Wait for the drop · 1/.test(c.list), [c.tier, c.list.slice(0, 200)]);
});

// ── [2] ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('[2] no wait where none is worth saying', () => {
  const S = tab(), rec = S.pre('soccer', { away: 1.3, home: 1.2 }, [S.tp('Total Goals', 'Under 2.5', 'game', 62)]);
  const pre = S.draw(null, rec), sched = S.draw({ ...S.at.soccer(0, 0, 0), status: 'scheduled', period: 0, periodName: '', timeRemainingMinutes: null, timeRemainingSeconds: null }, rec, { nolist: true, notile: true });
  check('before the start: no condition and no minute (there it comes 1 time in 4); the total and its line at 85% as read', /Under 2\.5 62%/.test(pre.list) && /Under \d\.5 is [89]\d%/.test(pre.list) && !/no goal by [\dt]|next goal/.test(pre.list + pre.strip + sched.list + sched.strip) && !(S.store.waits && Object.keys(S.store.waits.g || {}).length), [pre.list.slice(0, 300), sched.strip]);
  const hot = tab(), rh = hot.pre('nhl', { away: 4.6, home: 4.4 }, [hot.tp('Total Goals', 'Under 7.5', 'game', 62)]), h = hot.draw(hot.at.nhl(4, 0, 0), rh);
  check('a minute that comes less than 1 time in 4 is never named (nine goals projected, 4 minutes in)', !/no goal by (\d|the end)/.test(h.list + h.strip + h.tile), [h.list.slice(0, 300), h.tile]);
  const late = tab(), rl = late.pre('nhl', { away: 3, home: 3 }, [late.tp('Total Goals', 'Under 5.5', 'game', 62)]), l = late.draw(late.at.nhl(58.6, 3, 2), rl);
  check('with under 3% of regulation left: none', !/no goal by (\d|the end)/.test(l.list + l.strip + l.tile), [l.list.slice(0, 300), l.tile]);
  const ot = tab(), ro = ot.pre('nhl', { away: 3, home: 3 }, [ot.tp('Total Goals', 'Under 6.5', 'game', 62)]), o = ot.draw({ ...ot.at.nhl(59, 2, 2), period: 4, periodName: 'OT', timeRemainingMinutes: 4, timeRemainingSeconds: 0 }, ro);
  check('in overtime: none', !/no goal by (\d|the end)/.test(o.list + o.strip + o.tile), [o.list.slice(0, 300), o.tile]);
  const m = tab(), rm = m.pre('soccer', { away: 1.3, home: 1.2 }, [m.tp('Total Goals', 'Under 2.5', 'game', 62)], 1700000000000); m.store['mine:soccer:7'] = { at: Date.now(), l: [{ r: 1700000000000, ref: 'W:total|score|game|game|under', dq: 'total|score|game|game|under', x: 'Under 3.5', mk: 'Total Goals', c: 86, at: Date.now() }] };
  const mm = m.draw(m.at.soccer(20, 0, 0), rm);
  check('while he holds a line of the game\'s Under (★) no other is named to wait for (1.63\'s rule)', !/no goal by (\d|the end)/.test(mm.list + mm.strip + mm.tile), [mm.list.slice(0, 300), mm.tile]);
});

// ── [3] ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('[3] held as first named, and how it ends', () => {
  const S = tab(), rec = S.pre('soccer', { away: 1.3, home: 1.2 }, [S.tp('Total Goals', 'Under 2.5', 'game', 62)]), by = t => (/no goal by (\d+')/.exec(t) || [])[1];
  const a = S.draw(S.at.soccer(20, 0, 0), rec), b = S.draw(S.at.soccer(34, 0, 0), rec), o = t => +(/\(about (\d) in 10\)/.exec(t) || [])[1];
  check('his "i want it to keep that minute": at 34\' the same minute, its chance now higher', !!by(a.list) && by(a.list) === by(b.list) && o(b.list) > o(a.list) && W0(S, 'soccer', 7).length === 1, [by(a.list), by(b.list), o(a.list), o(b.list)]);
  const T2 = tab(S.store), c = T2.draw(T2.at.soccer(35, 0, 0), rec);
  check('a reload, or a second tab, keeps it', by(c.list) === by(a.list) && W0(T2, 'soccer', 7).length === 1, by(c.list));
  const m = W0(S, 'soccer', 7)[0]?.m || 49, d = S.draw(S.at.soccer(m, 0, 0), rec);
  check('the minute reached at the same score: "✓ It came: no goal by 49\', Under 2.5 is 85% now" on the strip, and no wait stays', new RegExp(`✓ It came: no goal by ${m}', Under 2\\.5 is \\d+% now`).test(d.strip) && !/if no goal by/.test(d.strip) && W0(S, 'soccer', 7)[0]?.s === 1, [d.strip, W0(S, 'soccer', 7)]);
  check('…and the tile says it too', /✓ It came: no goal by \d+', Under 2\.5 is \d+% now/.test(d.tile), d.tile);
  check('…the line stands at 85% now, never as waiting: a card, or its own row under "at the 85% bar now" with "It came" and its ☆', /none now/.test(d.list) && /Not waiting: at the 85% bar now Total Goals Under 2\.5 8[5-9]% now .*It came: no goal by \d+' ☆ I took Under 2\.5/.test(d.list) || d.B.show.some(x => x.t.pick === 'Under 2.5'), d.list.slice(0, 300));
  // a goal first
  const G = tab(), rg = G.pre('nhl', { away: 3, home: 3 }, [G.tp('Total Goals', 'Under 6.5', 'game', 66)]); G.draw(G.at.nhl(25, 1, 1), rg); const e = G.draw(G.at.nhl(28, 2, 1), rg);
  check('a goal before it: "A goal came first: the wait for Under 6.5 is over. It is N% now", and the next wait is named afresh', /A goal came first: the wait for Under 6\.5 is over\. It is \d+% now/.test(e.strip) && W0(G, 'nhl', 8).map(x => x.s).join() === '2,0' && W0(G, 'nhl', 8)[1].sc === '2-1', [e.strip, W0(G, 'nhl', 8)]);
  const f = G.draw(G.at.nhl(28.2, 1, 1), rg), w0 = W0(G, 'nhl', 8);
  check('a goal taken back: the first wait stands again, the one named at the score that never was is gone', w0.length === 1 && w0[0].s === 0 && w0[0].sc === '1-1' && !/A goal came first/.test(f.strip), w0);
  // his bar moved
  const now = Date.now; Date.now = () => now() + 4 * 60e3; try { G.X.forget && G.X.forget(); const h = (() => { const K = tab(), r = K.pre('nhl', { away: 3, home: 3 }, [K.tp('Total Goals', 'Under 6.5', 'game', 66)]); Date.now = now; K.draw(K.at.nhl(25, 1, 1), r); K.draw(K.at.nhl(28, 2, 1), r); Date.now = () => now() + 4 * 60e3; return K.draw(K.at.nhl(29, 2, 1), r); })(); check('the note of a wait a goal ended stands 3 minutes, not the whole game', !/A goal came first/.test(h.strip), h.strip); } finally { Date.now = now; }
});

// ── [4] ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('[4] every wait is counted: came or not, won or not, by sport', () => {
  const S = tab(); if (!S.X.waitEnd) { check('waits are counted', false, 'no waitEnd'); return; }
  const fin = (g, a, h) => ({ ...g, status: 'Final', isClosed: true, awayTeamScore: a, homeTeamScore: h, period: 2 }), mk = (id, w) => { S.store.waits = S.store.waits || { v: 1, g: {}, d: {}, gap: [] }; S.store.waits.g[`soccer:${id}`] = { sp: 'soccer', at: Date.now(), w: w.map((x, i) => ({ L: 2.5, sc: '0-0', B: 85, txt: "49'", h: 2, m: 49, o: 50, at: Date.now() - 1000 * (9 - i), s: 0, ...x })) }; S.X.forget(); };
  const rows = (a, h) => ({ gameBoxScore: { periodScores: [] }, metadata: { scorers: { goals: { away: a.map(m => ({ minutes: [m] })), home: h.map(m => ({ minutes: [m] })) } } } });
  mk(1, [{ s: 1 }]); S.X.waitEnd('soccer', 1, fin(S.at.soccer(90, 0, 0), 1, 1), rows([], []));
  let c = S.X.waitCount('soccer'); check('it came and Under 2.5 won at 1-1: 1 of 1 came, 1 of 1 won; the game\'s own waits are let go', c.n === 1 && c.came === 1 && c.dec === 1 && c.won === 1 && !S.store.waits.g['soccer:1'], c);
  mk(2, [{ s: 2 }, { sc: '1-0', L: 3.5, m: 60, txt: "60'", s: 1 }]); S.X.waitEnd('soccer', 2, fin(S.at.soccer(90, 0, 0), 2, 2), rows([], []));
  c = S.X.waitCount('soccer'); check('one a goal ended (never won or lost), and one that came and lost at 2-2: 2 of 3 came, 1 of 2 won', c.n === 3 && c.came === 2 && c.dec === 2 && c.won === 1, c);
  mk(3, [{}]); S.X.waitEnd('soccer', 3, fin(S.at.soccer(90, 0, 0), 1, 0), rows(["71'"], []));
  c = S.X.waitCount('soccer'); check('left open (the tab was closed), its goal at 71\' by Real\'s scorers: it came at 49\', and won 1-0', c.n === 4 && c.came === 3 && c.won === 2, c);
  mk(4, [{}]); S.X.waitEnd('soccer', 4, fin(S.at.soccer(90, 0, 0), 1, 0), rows(["30'"], []));
  c = S.X.waitCount('soccer'); check('…its goal at 30\': it passed', c.n === 5 && c.came === 3, c);
  mk(5, [{}]); S.X.waitEnd('soccer', 5, fin(S.at.soccer(90, 0, 0), 1, 0), rows([], []));
  c = S.X.waitCount('soccer'); check('…nothing here tells when: not counted, never guessed', c.n === 5, c);
  mk(6, [{}]); S.X.waitEnd('soccer', 6, fin(S.at.soccer(90, 0, 0), 0, 0), rows([], []));
  c = S.X.waitCount('soccer'); check('…no goal at all: it came, and won', c.n === 6 && c.came === 4 && c.won === 3, c);
  const h = plain(S.X.waitCntHtml('soccer'));
  check('said under the strip in a few words, by sport, waits only once there are any', h === 'Soccer waits, 30 days: 4 of 6 came, 3 of 4 won' /* (one line on the phone) */ && S.X.waitCntHtml('nhl') === '' && S.X.waitCntHtml('nba') === '', h);
  check('the counts hold no team, player, line or price: numbers by sport and day', /^\{"soccer":\{"\d+":\[6,4,4,3,300\]\}\}$/.test(JSON.stringify(S.store.waits.d)), S.store.waits.d);
  S.store.waits.d.soccer[Math.floor(Date.now() / 864e5) - 45] = [9, 9, 9, 9, 900]; S.X.forget(); c = S.X.waitCount('soccer'); check('the last 30 days only', c.n === 6, c);
  // hockey by Real's frames; settleGame's own final box brings it
  const N = tab(), r = N.pre('nhl', { away: 3, home: 3 }, [N.tp('Total Goals', 'Under 6.5', 'game', 66)]); N.draw(N.at.nhl(25, 1, 1), r); const w = W0(N, 'nhl', 8)[0];
  N.X.liveFr.set('8', { fr: [{ x: 0, a: 0, h: 0 }, { x: 0.2, a: 1, h: 1 }, { x: 0.41, a: 1, h: 1 }, { x: w.x + 0.01, a: 1, h: 1 }, { x: Math.min(0.98, w.x + 0.05), a: 2, h: 1 }] });
  N.X.waitEnd('nhl', 8, { ...N.at.nhl(59, 3, 2), status: 'Final', isClosed: true }, {}); c = N.X.waitCount('nhl');
  check('hockey: the next goal after the minute by Real\'s frames: it came, and Under 6.5 won 3-2', c.n === 1 && c.came === 1 && c.won === 1, [c, w]);
  check('settleGame calls it with its own final box', /function settleGame\([\s\S]{0,900}waitEnd\(sport, id, game, stats\)/.test(SRC));
  // soccer on 90 minutes
  mk(9, [{ s: 1 }]); S.X.waitEnd('soccer', 9, { ...fin(S.at.soccer(90, 0, 0), 2, 1), period: 4 }, { gameBoxScore: { periodScores: [{ label: '1H', awayTeamScore: 1, homeTeamScore: 0 }, { label: '2H', awayTeamScore: 0, homeTeamScore: 1 }, { label: 'ET', awayTeamScore: 1, homeTeamScore: 0 }] } });
  const c9 = S.X.waitCount('soccer'), still = !!S.store.waits.g['soccer:9']; check('soccer after extra time: by the 90 minutes (1-1), else left to be counted without a result', (c9.n === 7 && c9.won === 4) || still, [c9, still]);
});

// ── [5] ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('[5] basketball and football: two numbers, no order to wait', () => {
  const S = tab(), rec = S.pre('nba', { away: 114, home: 116 }, [S.tp('Total Points', 'Under 236.5', 'game', 66)]);
  const a = S.draw(S.at.nba(30, 74, 76), rec);
  check('under 75%: its line, and the line at 85% now', /Under 236\.5 \d+% now/.test(a.list) && /Under 2\d\d\.5 is 8\d% now/.test(a.list) && !/wait for the|or higher|due|no goal/.test(a.list), a.list.slice(0, 400));
  const S2 = tab(), b = S2.draw(S2.at.nba(30, 70, 70), S2.pre('nba', { away: 114, home: 116 }, [S2.tp('Total Points', 'Under 236.5', 'game', 66)]));
  check('at 75 to 84% it stands under "About 4 in 5" with both: "Room for 96 in 18m · Under 241.5 is 89% now" (the line the tile names), and nothing waits', /Total Points Under 236\.5 (7[5-9]|8[0-4])% now/.test(b.tier) && /Room for \d+ in \d+m/.test(b.tier) && /Under 24\d\.5 is 8\d% now/.test(b.tier) && b.strip === '' && !/wait/i.test(b.tier), [b.tier, b.strip]);
  check('no wait is kept or counted for it', !S.store.waits || !Object.keys(S.store.waits.g || {}).some(k => (S.store.waits.g[k].w || []).length), S.store.waits);
});

// ── [6] ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('[6] the strip holds only what can wait', () => {
  const S = tab(), P = [S.tp('Total Points', 'Under 236.5', 'game', 66), S.tp('BOS Team Total', 'Under 116.5', 'BOS', 64), S.tp('1st Half Total Points', 'Under 120.5', 'game', 64), S.tp('4th Quarter Total', 'Under 57.5', 'game', 64)];
  const f3 = { ...S.tp('Total Three-Pointers Made', 'Under 27.5', 'game', 64), counts: 'threes' }, rec = S.pre('nba', { away: 114, home: 116 }, [...P, f3]), a = S.draw(S.at.nba(20, 48, 49), rec, { nolist: true });
  check('the game\'s total and a side\'s; never a half\'s, a quarter\'s or a count of threes', /Total Points Under 236\.5/.test(a.list) && /BOS Team Total Under 116\.5/.test(a.list) && !/Half|Quarter|Three/.test(a.list), a.list.slice(0, 700));
  const KQ = 'total|score|game|game', put = (lines, ago = 20000) => S.X.bookLive.set('nba:9', { at: Date.now() - ago, linesAt: Date.now() - ago, lines: new Map(lines) });
  put([['total|score|a|game', { L: 115.5 }]]); const b = S.draw(S.at.nba(20, 48, 49), rec, { nolist: true });
  check('Real lists no one line of it at its last read: left out, the other stays', !/Total Points Under 236\.5/.test(b.list) && /BOS Team Total/.test(b.list), b.list.slice(0, 400));
  put([[KQ, { L: 233.5 }], ['total|score|a|game', { L: 115.5 }]]); const c = S.draw(S.at.nba(20, 48, 49), rec, { nolist: true });
  check('…back once Real lists it again', /Total Points Under 236\.5/.test(c.list), c.list.slice(0, 300)); S.X.bookLive.clear();
  const d = S.draw(S.at.nba(30, 84, 86), rec, { nolist: true });
  check('under 50% now: gone from the list, said in one line for two minutes', !/Under 236\.5 \d+% now/.test(d.list) && /Gone: .*Total Points Under 236\.5 \d+%/.test(d.list) && !/236\.5/.test(d.strip), [d.list.slice(0, 300), d.strip]);
  const now = Date.now; Date.now = () => now() + 125e3; let e; try { e = S.draw(S.at.nba(30, 84, 86), rec, { nolist: true }); } finally { Date.now = now; }
  check('…then not at all', !/236\.5/.test(e.list), e.list.slice(0, 300));
  const N = tab(), rs = N.pre('soccer', { away: 1.3, home: 1.2 }, [N.tp('Total Goals', 'Under 2.5', 'game', 62)]), z = N.draw(N.at.soccer(50, 2, 1), rs);
  check('a line the score has settled is never listed', !/Under 2\.5 \d+% now/.test(z.list + z.strip), [z.list, z.strip]);
});

// ── [7] ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('[7] Real\'s line: one difference kept, the drop\'s words, its alert', () => {
  const sent = []; global.GM_notification = o => { sent.push(o); };
  const S = tab({ settings: { minConf: 60, learn: true, alerts: true } }, { doc: { hidden: true, title: '' } }), rec = S.pre('nba', { away: 114, home: 116 }, [S.tp('Total Points', 'Under 236.5', 'game', 66)]), KQ = 'total|score|game|game';
  const put = (L, ago) => S.X.bookLive.set('nba:9', { at: Date.now() - ago, linesAt: Date.now() - ago, lines: new Map(L == null ? [['total|score|a|game', { L: 1.5 }]] : [[KQ, { L }]]) }), g = () => S.at.nba(30, 74, 76), dr = () => S.draw(g(), rec, { nolist: true });
  put(240.5, 5000); const a = dr(), G = (S.store.waits || {}).gap || [];
  check('kept: one number for the total, how far Real\'s line stood from the panel\'s own even line, its unit and the day', G.length === 1 && G[0].length === 3 && G[0][1] === 0 && Math.abs(G[0][2]) < 12 && G[0][2] !== 240.5, G);
  check('…never the line itself, never a price, in anything kept', !/240\.5/.test(JSON.stringify(S.store.waits)) && !/240\.5/.test(JSON.stringify(S.store.dropmem || {})) && !/price|odds/i.test(JSON.stringify(S.store.waits)), S.store.waits);
  put(244.5, 1000); dr(); check('…once a total: a second read adds none', ((S.store.waits || {}).gap || []).length === 1, (S.store.waits || {}).gap);
  check('under 20 totals nothing is said of it', !/stood/.test(plain(S.X.waitGapHtml ? S.X.waitGapHtml('nba') : 'stood')));
  if (S.store.waits && S.X.forget) { S.store.waits.gap = Array.from({ length: 20 }, (_, i) => [Math.floor(Date.now() / 864e5), 0, i % 2 ? 2 : -3]); S.X.forget(); }
  const h = S.X.waitGapHtml ? S.X.waitGapHtml('nba') : '', hw = dr();
  check('from 20 on, under "How this works": "Real\'s line stood 2.5 points from ours on average (20 totals)." — inside .nolog, and never under the strip', plain(h) === "Real's line stood 2.5 points from ours on average (20 totals)." && /class="nolog"/.test(h) && /How this works.*Real's line stood 2\.5 points from ours/.test(hw.list) && !/stood/.test(hw.strip), [h, hw.list.slice(-400)]);
  sent.length = 0; S.X.dropMem2 && S.X.dropMem2.clear(); if (S.store.alerted) delete S.store.alerted;
  put(258.5, 20000); const b = dr();
  check('the drop: never alone — "the drop is here, 22 points from the panel\'s own even line. One of the two is off."', /Real's line now: Under 258\.5 \([^)]*\), \d+% by the reading's numbers: the drop is here, \d+(\.\d)? points from the panel's own even line\. One of the two is off\./.test(b.list), b.list.slice(0, 700));
  check('…the strip: "Real Under 258.5: the drop is here, N points from ours"', /Real Under 258\.5: the drop is here, \d+(\.\d)? points from ours/.test(b.strip), b.strip);
  check('…one alert, on a read under 2 minutes old', sent.length === 1 && /the drop|Real's line/i.test(JSON.stringify(sent[0])), sent);
  dr(); dr(); check('…not again at each draw', sent.length === 1, sent.length);
  // away and back
  const now = Date.now; let off = 0; Date.now = () => now() + off;
  try {
    off = 2 * 60e3; put(236.5, 1000); dr(); off = 4 * 60e3; put(258.5, 1000); dr(); check('away 2 minutes and back: no second alert', sent.length === 1, sent.length);
    off = 5 * 60e3; put(236.5, 1000); dr(); off = 11 * 60e3; put(258.5, 1000); dr(); check('away 6 minutes and back: told once more', sent.length === 2, sent.length);
    off = 20 * 60e3; put(236.5, 1000); dr(); off = 30 * 60e3; put(258.5, 150000); const q = dr(); check('a read over 2 minutes old brings no alert (the row says how old it is)', sent.length === 2 && /read [23] min ago/.test(q.list), [sent.length, (/read [^)]*/.exec(q.list) || [''])[0]]);
  } finally { Date.now = now; }
  check('the alert\'s id kept in storage names no line of Real\'s', !/258\.5/.test(JSON.stringify(S.store.alerted || {})), S.store.alerted); delete global.GM_notification;
});

// ── [8] ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('[8] nothing of it goes anywhere', () => {
  const i = SRC.indexOf('/* 1.84.27 — a wait is a condition'), j = SRC.indexOf('const scalpNum = v =>', i), code = i < 0 ? '' : SRC.slice(i, j).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  check('the waits\' block asks nothing of Real and sends nothing (no read, no Claude, no Edge)', !!code && !/realGet|bgGet|fetch\(|GM_xmlhttpRequest|askClaude|claudeJson|edgeSend|alertSend/.test(code), code.slice(0, 80));
  check('…and its only word to the problem log is an error\'s own line', (code.match(/note(Once)?\(/g) || []).length === 1);
  const fn = nm => { const a = SRC.indexOf(`\n  function ${nm}(`), b = SRC.indexOf('\n  }\n', a); return a < 0 ? '' : SRC.slice(a, b); }, no = ['learnBlock', 'brief', 'updateLearn', 'calibrate', 'gradeTables', 'btRow'].filter(nm => /WAIT_KEY|waitLoad|waitCount|dropSee/.test(fn(nm)));
  check('no words to Claude, no learner and no pack read it', !no.length, no);
  check('its storage is one key, `waits`', !!code && /WAIT_KEY = 'waits'/.test(SRC) && (code.match(/\bgs\(/g) || []).length === 1);
});

// ── [9] ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// (with 1.84.24's call: the tile names one line of the game's Under and keeps it. The wait beside it is one thought with it, never a second line against it)
part('[9] the line named and the wait are one thought', () => {
  const S = tab(), rec = S.pre('soccer', { away: 1.3, home: 1.2 }, [S.tp('Total Goals', 'Under 2.5', 'game', 62)]), U = X => { const N = X.nlNow && X.nlNow(); return N && N.U; }, raw = () => S.X.ladTot(rec).html;
  const a = S.draw(S.at.soccer(12, 0, 0), rec), c = U(S.X);
  check('the line named is at the bar: the wait is for a lower one, and the tile says "Or wait"', !!c && !c.e && c.k > 2.5 && new RegExp(`Under ${c.k} (8[5-9]|9\\d)%`).test(plain(raw())) && new RegExp(`^Or wait · Under 2\\.5 is about 85% if no goal by \\d+' ${ODD}$`).test(a.tile), [c, a.tile]);
  check('…the list the two in one breath: "Under 4.5 is 91% now. If there is no goal by 50\' (about 4 in 10), Under 2.5 is about 85%."', !!c && new RegExp(`Under ${c.k} is (8[5-9]|9\\d)% now\\. If there is no goal by \\d+' ${ODD}, Under 2\\.5 is about 85%\\.`).test(a.list), a.list.slice(0, 400));
  let bad = []; for (const [m, x, y] of [[30, 0, 0], [38, 0, 0], [47, 0, 0], [60, 1, 0], [66, 1, 0]]) { const d = S.draw(S.at.soccer(m, x, y), rec), k = U(S.X), w = W0(S, 'soccer', 7).find(z => !z.s), tx = plain(raw()); if (w && k && !k.e && !(w.L < k.k)) bad.push([m, 'the wait is not lower', w.L, k.k]); if (w && new RegExp(`Under [\\d.]+ (is|was) as good as in[^.]*\\. No new line`).test(tx)) bad.push([m, '"No new line until" beside a wait', tx.slice(0, 300)]); if (!d) bad.push(m); }
  check('…at every look of a game the wait is under the line named, and a closed line never says "No new line until …" beside a wait', !bad.length, bad);
  const G = tab(), rg = G.pre('soccer', { away: 1.6, home: 1.5 }, [G.tp('Total Goals', 'Under 3.5', 'game', 66)]); G.draw(G.at.soccer(3, 0, 0), rg); G.draw(G.at.soccer(14, 1, 0), rg); const d = G.draw(G.at.soccer(30, 2, 0), rg), k = U(G.X), w = W0(G, 'soccer', 7).find(z => !z.s);
  check('the line named has fallen under the bar: it waits for itself, "about 85% again", and no other line is named', !!k && !k.e && !!w && w.L === k.k && new RegExp(`^Wait for the drop · Under ${k.k} is about 85% again if no goal by`).test(d.tile) && new RegExp(`Under ${k.k} is about 85% again\\.`).test(d.list) && (d.list.match(/Under [\d.]+ is \d+% now/g) || []).length === 0, [k, w, d.tile, d.list.slice(0, 400)]);
  // basketball: the row's second number is the tile's line, or there is none
  const B = tab(), rb = B.pre('nba', { away: 114, home: 116 }, [B.tp('Total Points', 'Under 236.5', 'game', 66)]), e = B.draw(B.at.nba(30, 74, 76), rb), q = U(B.X), KQ = 'total|score|game|game';
  check('basketball: beside the card of the line named the reading\'s own keeps its row, and the line in it is that very line', !!q && e.B.show.some(x => x.t.pick === `Under ${q.k}`) && new RegExp(`Total Points Under 236\\.5 \\d+% now .*Under ${q.k} is 8\\d% now`).test(e.list), [q, e.list.slice(0, 300)]);
  const f1 = B.draw(B.at.nba(36, 97, 96), rb), q1 = U(B.X), pc = B.X.trackPick({ market: 'Total Points', pick: `Under ${q1.k}`, team: 'game', counts: 'score', confidence: 50 }, false, rb, B.at.nba(36, 97, 96), null);
  check('…that line under the bar (73%), or closed: the row names no second one (none at all, or "Gone")', !!q1 && (q1.e || pc.p < 0.85) && !/is \d+% now/.test(f1.list + f1.tier) && !/→/.test(f1.strip), [q1, pc && pc.p, f1.list.slice(0, 300), f1.strip]);
  const R = tab(), rr = R.pre('nba', { away: 114, home: 116 }, [R.tp('Total Points', 'Under 236.5', 'game', 66)]); R.draw(R.at.nba(30, 70, 70), rr); R.X.bookLive.set('nba:9', { at: Date.now() - 5000, linesAt: Date.now() - 5000, lines: new Map([[KQ, { L: 262.5 }]]) }); const z = R.draw(R.at.nba(30.5, 76, 76), rr), qz = U(R.X);
  check('…but Real\'s own line past the bar is still told: the drop is here', /Real's line now: Under 262\.5 .*: the drop is here/.test(z.list) && !new RegExp(`Under (?!236|262)[\\d.]+ is \\d+% now`).test(qz && qz.e ? z.list : ''), [qz, z.list.slice(0, 500)]);
  check('Real lists no one line: "Real has no single line on this total right now."', /Real has no single line on this total right now\.<\/div>/.test(SRC) && !/`<div class="why dim small nolog">None of Real's lines/.test(SRC));
});

// ── [10] ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
part('[10] the bar under a card says the number, never the word before "so far"', () => {
  const { lkHas } = tab().X, has = ht => lkHas({ ht, h: 13 }, 0.4, null)[0];
  const L = [['13 shots on goal so far', 'has 13'], ['1st period: 13 shots on goal so far', 'has 13'], ['4 shots on target so far', 'has 4'], ['2nd half: 4 shots on target so far', 'has 4'], ['2 corners so far', 'has 2'], ['12 3-pointers so far', 'has 12'], ['3rd quarter: 7 so far', 'has 7'], ['152 so far', 'has 152'], ['has 19', 'has 19'], ['has 4:32', 'has 4:32']], w = L.filter(([a, b]) => has(a) !== b).map(([a, b]) => [a, has(a), b]);
  check('"13 shots on goal so far" is "has 13" (it said "has goal"), and so every count named on goal, on target or by a word', !w.length, w);
  check('…read from the tracker\'s own words, its number first', /haveTxt: `\$\{tag\}\$\{sofar\} \$\{lab1\(sofar\)\} so far`/.test(SRC));
});

console.log(`\n${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0);
