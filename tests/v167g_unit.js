// 1.67.0 (g) — soccer: a goal in each half asked with its answer last, the 1st half's score read in its own added time and after it,
// the three outcomes in 90 minutes on the Winner tile, why the added time is what it is, a booked player's badge on his prop card,
// the elevens' good news as well as the bad, and how each side comes back at home and away (COMEBACKS AWAY FROM HOME). Display and
// the tracker only: no request, no Claude call, no setting. Made-up fixtures. Every check of new behaviour fails on 1.66.0; "(guard)"
// checks pass on both.
//   node tests/v167g_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
// (a name the copy doesn't have is left out of the load — on 1.66.0 its checks then fail as WRONG, never as a crash)
const has = n => new RegExp(`(?:function\\s+|(?:const|let)\\s+(?:[\\w$]+\\s*=\\s*[^;]*?,\\s*)?)${n.replace(/\$/g, '\\$')}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = f => { try { return f(); } catch (e) { return { err: String(e && e.stack || e).slice(0, 300) }; } };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));

// ── 1. "Goals in both halves - Yes": the answer written last is still the question a goal in each half asks ─────────────────────
{
  const S = load(['trackPick', 'cur'], { settings: { minConf: 60, apiKey: 'test' } });
  const names = { a: ['COM', 'Como'], h: ['BET', 'Real Betis'] };
  const TP = (market, pick, team = 'game') => ({ market, pick, confidence: 70, team, counts: 'score', reason: 'r', against: 'a' });
  const sg = (min, a, h, more = {}) => ({ sport: 'soccer', status: 'inprogress', period: min > 45 ? 2 : 1, periodName: min > 45 ? '2nd Half' : '1st Half', timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, ...more });
  const srec = (more = {}) => ({ sport: 'soccer', label: 'COM @ BET', frac: 1, fracRaw: 1, names, live: null, pred: { projected_points: { away: 1.3, home: 1.4 } }, ...more });
  const r = T(() => {
    const g = sg(30, 0, 0); Object.assign(S.cur, { sport: 'soccer', game: g, livePeriods: [] });
    const tr = (m, p, rec = srec(), gm = g) => S.trackPick(TP(m, p), false, rec, gm, null);
    const plain = tr('Goals In Both Halves', 'Yes'), last = tr('Goals in both halves', 'Goals in both halves - Yes'), lastNo = tr('Goals in both halves', 'Both Halves - No'), paren = tr('Goals in both halves', 'Goal in both halves (Yes)');
    const g2 = sg(60, 1, 1); S.cur.game = g2;
    const won = tr('Goals in both halves', 'Goals in both halves - Yes', srec({ halfScore: [1, 0] }), g2);
    const lostNo = tr('Goals in both halves', 'Goals in both halves - No', srec({ halfScore: [1, 0] }), g2);
    return { plain: plain && { p: plain.p, txt: plain.txt }, last: last && { p: last.p, txt: last.txt }, lastNo: lastNo && { p: lastNo.p, txt: lastNo.txt }, paren: paren && { p: paren.p, txt: paren.txt }, won: won && { done: won.done, txt: won.txt }, lostNo: lostNo && { done: lostNo.done } };
  });
  check('1a: "Goals in both halves - Yes" (the answer last) is followed as the plain "Yes" is — the same chance and words ("1st half: no goal yet — the 2nd half still to come")',
    !r.err && !!r.last && !!r.plain && Math.abs(r.last.p - r.plain.p) < 1e-9 && r.last.p > 0 && r.last.p < 1 && r.last.txt === r.plain.txt && /^1st half: no goal yet/.test(r.last.txt || ''), r);
  check('1b: …"Both Halves - No" is its other side, and "(Yes)" in brackets reads the same', !r.err && !!r.lastNo && Math.abs(r.lastNo.p - (1 - r.plain.p)) < 1e-6 && !!r.paren && Math.abs(r.paren.p - r.plain.p) < 1e-9, r);
  check('1c: at 1-1 in the 2nd half (1-0 at the break) the answer-last Yes is won, its No lost', !r.err && r.won?.done === 'won' && r.lostNo?.done === 'lost', r);
}

// ── 2. the 1st half's score: a reading made in its added time, and the half's goals after the break ──────────────────────────
{
  const S = load(['trackPick', 'cur', 'frSee', 'scoreAt', 'halfOf'], { settings: { minConf: 60, apiKey: 'test' } });
  const names = { a: ['COM', 'Como'], h: ['BET', 'Real Betis'] };
  const TP = (market, pick, team = 'game') => ({ market, pick, confidence: 70, team, counts: 'score', reason: 'r', against: 'a' });
  const r = T(() => {
    // the halftime look, read at 45' of the 1st half (its added time still to play) — 0-0 then; a goal at 45'+2; now 60', 0-1, no period rows
    const g = { id: 77, sport: 'soccer', status: 'inprogress', period: 2, periodName: '2nd Half', timeRemainingMinutes: 60, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2 };
    const rec = { sport: 'soccer', label: 'COM @ BET', kind: 'half', atHalf: true, frac: 0.52, fracRaw: 0.52, names, live: { away: 0, home: 0, period: '1st Half', pnum: 1 }, halfScore: [0, 0], pred: { projected_points: { away: 1.3, home: 1.4 } } };
    Object.assign(S.cur, { sport: 'soccer', game: g, key: 'soccer:77', livePeriods: [] });
    const show = () => Object.fromEntries([['h1o', '1st Half Total Goals', 'Over 0.5'], ['h1u', '1st Half Total Goals', 'Under 0.5'], ['h2o', '2nd Half Total Goals', 'Over 0.5'], ['bh', 'Goals In Both Halves', 'Yes']].map(([k, m, p]) => { const x = S.trackPick(TP(m, p), false, rec, g, null); return [k, x ? x.done || 'open' : null]; }));
    const none = show();
    S.frSee(77, { metadata: { scorers: { goals: { away: [], home: [{ name: 'X', minutes: ["45'+2"] }] } } } });
    const sc = show(), at = S.scoreAt(0.5, 'soccer', rec, g);
    // (guard) a halftime look made at the break itself (Real's "Halftime") keeps its score
    const brk = { ...rec, live: { away: 0, home: 1, period: 'Halftime', pnum: 1 }, halfScore: [0, 1] };
    return { none, sc, at, brk: S.halfOf ? S.halfOf(brk) : 'n/a', mid: S.halfOf ? S.halfOf(rec) : 'n/a' };
  });
  check('2a: a reading made at 45\' (its added time to come) is no record of the 1st half: with no rows and no scorers its half lines are not settled — 1.66 settled "1st Half Over 0.5" lost, its Under and "2nd Half Over 0.5" won, at 0-1', !r.err && !['lost', 'won'].includes(r.none.h1o) && !['lost', 'won'].includes(r.none.h1u) && !['lost', 'won'].includes(r.none.bh) && !['lost', 'won'].includes(r.none.h2o), r);
  check('2b: …Real\'s scorers\' minutes (45\'+2, matching the score) place the goal in the 1st half: 1st Half Over 0.5 won, its Under lost, the 2nd half still to score', !r.err && r.sc.h1o === 'won' && r.sc.h1u === 'lost' && r.sc.h2o === 'open' && r.sc.bh === 'open' && JSON.stringify(r.at) === '[0,1]', r);
  check('2c: a halftime look read at the break keeps its own score as the half\'s (as before); one read at 45\' with its added time to come has none (1.66: [0,0])', !r.err && JSON.stringify(r.brk) === '[0,1]' && r.mid === null, r);
}

// ── 3. the Winner tile in play: the three outcomes in 90 minutes, and the halves so far ─────────────────────────────────────────
{
  const WANT = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'frSee', 'wn3Html'];
  const X = load(WANT, { settings: { totalsHigh: false, minConf: 60, learn: true } });
  const { FX, moment, build } = require('./_sgp_fx')(X, 60);
  const r = T(() => {
    let g = null;
    const at = left => { // (a reading made in play with `left` of the game to come — 0.35: 58:30, 1-1; 0.8: the 1st half)
      const f = FX.soccer(), m = moment(f, left), b = build(X, m);
      const rec = { ...b.saved, kind: 'live', at: Date.now() - 600000, bar: 60, live: m.rec.live };
      g = { ...m.game, id: 7, dateTime: new Date(Date.now() - 5400e3).toISOString() };
      Object.assign(X.cur, { sport: 'soccer', key: 'soccer:7', gameId: 7, game: g, gameAt: Date.now(), watch: { id: 7, sport: 'soccer' }, data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done', liveBox: m.box, liveTeamBox: m.tb, livePeriods: m.per, boxAt: Date.now() });
      X.view.tab = 'team'; X.view.lmode = null;
      return m.rec.live;
    };
    const tile = (mm, a, hh, per) => {
      const g2 = { ...g, period: mm > 45 ? 2 : 1, periodName: mm > 45 ? '2nd Half' : '1st Half', timeRemainingMinutes: mm, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: hh };
      Object.assign(X.cur, { game: g2, livePeriods: per ? per.map((x, i) => ({ label: ['1st', '2nd'][i], sequence: i + 1, awayTeamScore: x[0], homeTeamScore: x[1] })) : [] });
      const h = String(X.predHtml()), w = (/<div class="tile"><div class="k">Winner<\/div>[\s\S]*?<\/div><\/div>(?=<div class="tile)/.exec(h) || [])[0] || '';
      return { t: strip(w), row: strip((/<div class="ts wn3">[\s\S]*?<\/div>/.exec(w) || [])[0] || ''), odd: odd(w) };
    };
    at(0.35); const late = tile(86, 1, 1, [[1, 0], [0, 1]]), lead = tile(80, 2, 0, [[1, 0], [1, 0]]);
    const l1 = at(0.8), h1 = tile(30, +l1.away || 0, +l1.home || 0, null);
    const direct = X.wn3Html ? strip(X.wn3Html({ a: 0.31, h: 0.24, d: 0.45 }, X.cur.data, X.cur.data.names)) : '';
    return { late, lead, h1, l1, direct };
  });
  const pcts = s => (s.match(/(<1|\d+)%/g) || []).map(x => (x.startsWith('<') ? 0 : parseInt(x, 10)));
  check('3a: at 86\', 1-1, the Winner tile says all three in 90 minutes — "90 min now: FUL n% · draw n% · TOT n%" — and the halves so far, "halves 1-0 · 0-1 so far"',
    !r.err && /^90 min now: FUL \d+% · draw \d+% · TOT (?:<1|\d+)% · halves 1-0 · 0-1 so far$/.test(r.late.row) && !r.late.odd, r.err || r.late);
  check('3b: …the three add up to 100 (a share under a point said "<1%"), and the outcome the tile names keeps its own number', !r.err && Math.abs(pcts(r.late.row).slice(0, 3).reduce((a, b) => a + b, 0) - 100) <= 1 && (() => { const m = /(?:^|Winner )(?:A draw|FUL|TOT) (\d+)% now/.exec(r.late.t); return !!m && pcts(r.late.row).slice(0, 3).includes(+m[1]); })(), r.err || [r.late.t.slice(0, 80), r.late.row]);
  check('3c: at 80\', 2-0, the halves say 1-0 · 1-0 and the side behind\'s share under a point is "<1%"; in the 1st half no halves part (FUL 31% · draw 45% · TOT 24%)', !r.err && /^90 min now: FUL \d+% · draw (?:<1|\d+)% · TOT <1% · halves 1-0 · 1-0 so far$/.test(r.lead.row) && r.direct === '90 min now: FUL 31% · draw 45% · TOT 24%', r.err || [r.lead.row, r.direct]);
  // (1.70.7 F5: under the bar the tile leads with who wins, the card it names its second row — "The line at your bar: FUL or Draw 72% now";
//  it was the tile's big number, "Winner FUL or Draw 72% now")
check('3d: (guard) a Winner tile that names one of the reading\'s own cards ("The line at your bar: FUL or Draw 72% now") keeps that card\'s number alone — no row beside it', !r.err && /^Winner coin flip leans FUL now · .* The line at your bar: FUL or Draw \d+% now$/.test(r.h1.t) && r.h1.row === '', r.err || r.h1);
}

// ── 4. the added time: what it was counted from ────────────────────────────────────────────────────────────────────────────────
{
  const S = load(['socAddTxt', 'saWhyTxt', 'ladLeft', 'cur'], {});
  const gm = (id, per, min, sec, a, h) => ({ id, sport: 'soccer', status: 'inprogress', isClosed: false, period: per, periodName: per === 2 ? '2nd Half' : '1st Half', timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2 });
  const tb = (tid, mins) => ({ teamId: tid, lineup: { 1: { id: tid * 100 } }, subMinutes: {}, bench: mins.map((m, i) => ({ id: tid * 100 + i + 1, subOnMinute: m })) });
  const pb = (tid, yel, red = 0) => ({ teamId: tid, statValues: [{ label: 'yellow', value: String(yel) }, { label: 'red', value: String(red) }] });
  const on = (g, box) => Object.assign(S.cur, { sport: 'soccer', game: g, key: `soccer:${g.id}`, gameId: g.id, liveTeamBox: box.tb || null, liveBox: box.pb || null, livePeriods: box.per || null, liveInjuries: box.inj || [], boxAt: Date.now() });
  const r = T(() => {
    const g = gm(601, 2, 87, 0, 2, 1); on(g, { tb: [tb(1, ["56'", "64'", "75'"]), tb(2, ["60'", "71'"])], pb: [pb(1, 2), pb(2, 1)], per: [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 0 }] });
    const late = S.socAddTxt(g), why = S.saWhyTxt ? S.saWhyTxt(g) : '', head = String(S.ladLeft({ secs: 180, tot: 5400, ticks: 1 }, { have: 1, more: 0.3, kind: 'count' }));
    const g2 = gm(602, 2, 60, 0, 2, 1); on(g2, {}); const mid = String(S.ladLeft({ secs: 1800, tot: 5400, ticks: 1 }, { have: 1, more: 0.3, kind: 'count' }));
    return { late, why, head: strip(head), mid: strip(mid) };
  });
  check('4a: at 87\' the tile head says what the added time was counted from — "about N\' added (this half: 2 goals, 5 sub stops)" (the 2nd half\'s cards unknown with no 1st-half count: not said)', !r.err && /^about \d+' added$/.test(r.late) && /about \d+' added \(this half: 2 goals, 5 sub stops\)$/.test(r.head) && !odd(r.head), r);
  check('4b: (guard) at 60\' nothing of the added time on the head', !r.err && !/added/.test(r.mid), r);
}

// ── 5. a booked player's prop card: "booked 34'" ─────────────────────────────────────────────────────────────────────────────────
{
  const S = load(['trackHtml', 'tagBets', 'cur', 'cardsHeard', 'propMinsOf'], { settings: { minConf: 60 } });
  const names = { a: ['AAA', 'Aston'], h: ['HHH', 'Harbor'] };
  const prop = (player, market = 'Shots', pick = 'over', line = '1.5') => ({ player, market, line, pick, projection: 2.2, confidence: 64, range_low: 0, range_high: 4, reason: 'r', against: 'a' });
  const P = (pid, teamId, first, last, st) => ({ teamId, playerId: pid, player: { id: pid, firstName: first, lastName: last }, minutes: 50, seconds: 0, statValues: sv({ min: '-', shots: 1, ...st }) });
  const G = (mm, more = {}) => ({ id: 88, sport: 'soccer', status: 'inprogress', period: mm > 45 ? 2 : 1, periodName: mm > 45 ? '2nd Half' : '1st Half', timeRemainingMinutes: mm, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2, ...more });
  const card = (row, t, g = G(55)) => {
    const rec = { at: Date.now() - 3 * 3600e3, kind: 'pre', sport: 'soccer', names, label: 'AAA @ HHH', frac: 1, fracRaw: 1, live: null, bar: 60, pred: { projected_points: { away: 1.1, home: 1.4 }, team_picks: [], player_props: [t] } };
    S.tagBets(rec.pred, names, 'soccer');
    Object.assign(S.cur, { sport: 'soccer', key: 'soccer:88', game: g, gameAt: Date.now(), liveBox: [row, P(902, 2, 'Other', 'Guy', {})], livePeriods: [], liveTeamBox: null, liveInjuries: [], boxAt: Date.now(), boxMom: null, data: rec, preds: { pre: rec, live: null, half: null, live2: null } });
    return String(S.trackHtml(t, true, rec));
  };
  const badgeOf = h => (String(h).match(/<span class="badge2 newsb(?: hard)? pfb">([^<]*)<\/span>/) || [])[1] || '';
  const r = T(() => {
    S.cardsHeard(88, { game: { sport: 'soccer' }, plays: [{ id: 'c1', type: 'Card', gameId: 88, period: 1, timeRemainingMinutes: 33, timeRemainingSeconds: 12, teamId: 1, primaryPlayerId: 160, label: "34' Yellow Card" }, { id: 'c2', type: 'Card', gameId: 88, period: 1, timeRemainingMinutes: 45, timeRemainingSeconds: 2, teamId: 1, primaryPlayerId: 161, label: "45'+2 Yellow Card" }] });
    const a = card(P(160, 1, 'Lia', 'Mar', { yellow: 1, red: 0, fouls: 2 }), prop('Lia Mar'));
    const b = card(P(161, 1, 'Ned', 'Oak', { yellow: 1, red: 0 }), prop('Ned Oak'));
    const c = card(P(162, 1, 'Pip', 'Ray', { yellow: 1, red: 0 }), prop('Pip Ray')); // (no card play heard for him: no minute)
    const none = card(P(163, 1, 'Quin', 'Sol', { yellow: 0, red: 0 }), prop('Quin Sol'));
    const cards = card(P(164, 1, 'Rex', 'Tam', { yellow: 1, red: 0 }), prop('Rex Tam', 'Cards', 'over', '0.5'));
    const pre = card(P(165, 1, 'Sam', 'Uno', { yellow: 1, red: 0 }), prop('Sam Uno'), G(0, { status: 'scheduled', period: 0 }));
    return { a: badgeOf(a), b: badgeOf(b), c: badgeOf(c), none: badgeOf(none), cards: badgeOf(cards), pre: badgeOf(pre), odd: odd(strip(a)) };
  });
  check('5a: a soccer prop card in play says a booked player\'s card and its minute — "booked 34\'", in added time "booked 45\'+2"', !r.err && r.a === "booked 34'" && r.b === "booked 45'+2" && !r.odd, r);
  check('5b: …booked with no card play heard: "booked"', !r.err && r.c === 'booked', r);
  check('5c: (guard) none for a player with no yellow, on his own cards line, or before the game', !r.err && r.none === '' && r.cards === '' && r.pre === '', r);
}

// ── 6. the elevens' good news: "all 9 of the reading's projected starters are in" ───────────────────────────────────────────────
{
  const S = load(['lnSnap', 'lnDiff', 'xokNews', 'lnNote', 'cur'], { settings: { minConf: 60 } });
  const r = T(() => {
    const game = { id: 501, sport: 'soccer', status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'LEE', name: 'Leeds' }, homeTeam: { key: 'LIV', name: 'Liverpool' } };
    const pl = (id, tid, first, last) => ({ id, teamId: tid, displayName: `${first} ${last}`, firstName: first, lastName: last });
    const SUR = ['Abbot', 'Baker', 'Carter', 'Dawson', 'Ellis', 'Fowler', 'Grant', 'Harper', 'Irwin', 'Jarvis', 'Starter'];
    const lee = SUR.map((x, k) => pl(100 + k, 1, 'Lee', x)), liv = SUR.map((x, k) => pl(200 + k, 2, 'Liv', x));
    const bench = [pl(260, 2, 'Liv', 'Benchman')];
    const players = { players: [...lee, ...liv, ...bench] };
    const lineup = side => Object.fromEntries(side.map((p, k) => [String(k + 1), { id: p.id, displayName: p.displayName, firstName: p.firstName, lastName: p.lastName }]));
    // the reading counted on 9 of Leeds's (a prop or 45+ minutes) and 11 of Liverpool's, Starter11 of Liverpool's now on its bench
    const livXI = [...liv.slice(0, 10), bench[0]];
    const stats = { gameBoxScore: { teamBoxScores: [{ teamId: 1, lineup: lineup(lee), bench: [] }, { teamId: 2, lineup: lineup(livXI), bench: [{ id: liv[10].id, displayName: liv[10].displayName, firstName: 'Liv', lastName: 'Starter' }] }] } };
    const min = v => [{ stat: 'MIN', value: String(v) }];
    const projs = [...lee.slice(0, 9).map(p => ({ player: p.displayName, team: 'LEE', stats: min(80) })), { player: lee[9].displayName, team: 'LEE', stats: min(20) }, ...liv.map(p => ({ player: p.displayName, team: 'LIV', stats: min(85) }))];
    const rec = { at: Date.now() - 3600e3, kind: 'pre', sport: 'soccer', live: null, pred: { player_projections: projs, player_props: [], team_picks: [] } };
    const n0 = S.lnSnap({ game, players, stats: null }, 'soccer'), n1 = S.lnSnap({ game, players, stats }, 'soccer');
    const items = S.lnDiff(n0, n1, rec), xi = S.xokNews ? S.xokNews(n0, n1, rec) : {};
    S.cur.game = game;
    const html = String(S.lnNote({ ...rec, news: { at: Date.now(), items, ...xi } }));
    const quiet = String(S.lnNote({ ...rec, news: { at: Date.now(), items: [], ...(S.xokNews ? S.xokNews(n0, { ...n1, xi: { LEE: n1.xi.LEE } }, rec) : {}) } }));
    S.cur.game = { ...game, status: 'inprogress', period: 1, timeRemainingMinutes: 5 };
    const live = String(S.lnNote({ ...rec, news: { at: Date.now(), items: [], ...xi } }));
    const again = S.xokNews ? S.xokNews(n1, n1, rec) : {};
    return { xi, items: items.map(x => `${x.kind}:${x.name}`), t: strip(html), quiet: strip(quiet), live: strip(live), again };
  });
  check('6a: an eleven posted since the reading: how many of its projected starters are in it, kept as counts — LEE 9 of 9, LIV 10 of 11 (Liv Starter on the bench)', !r.err && JSON.stringify(r.xi) === '{"xi":{"LEE":[9,9],"LIV":[10,11]}}' && r.items.includes('bench:Liv Starter'), r);
  check('6b: …said under the late news: "Elevens posted (checked …): LEE — all 9 of the reading\'s projected starters are in · LIV — 10 of the reading\'s 11 projected starters are in."', !r.err && /Elevens posted \(checked [^)]+\) ?: LEE — all 9 of the reading's projected starters are in · LIV — 10 of the reading's 11 projected starters are in\./.test(r.t) && /Late news since this reading/.test(r.t), r.err || r.t);
  check('6c: …and alone, with nothing bad to say', !r.err && /^Elevens posted \(checked [^)]+\) ?: LEE — all 9 of the reading's projected starters are in\.$/.test(r.quiet), r.err || r.quiet);
  check('6d: (guard) not once the game is in play; none when the reading already had the elevens', !r.err && !/Elevens posted/.test(r.live) && JSON.stringify(r.again) === '{}', r);
}

// ── 7. COMEBACKS AWAY FROM HOME: XG & COMEBACKS by venue ────────────────────────────────────────────────────────────────────────
{
  const S = load(['stateReadings', 'flowSummary', 'fixCover']);
  const A = 11, H = 22, NOW = new Date('2026-11-30T19:45:00Z');
  const tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
  const days = n => new Date(+NOW - n * 864e5).toISOString();
  const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
  const momentum = (id, away, home, goals, ago) => { // (as state_unit's: a momentum feed shaped like Real's → the script's own flowSummary)
    let a = 0, h = 0; const frames = [{ x: 0, awayScore: 0, homeScore: 0 }], ev = [];
    for (const [m, s] of goals) { if (s === 'a') a++; else h++; const x = m / 90; frames.push({ x, awayScore: a, homeScore: h }); ev.push({ type: 'Goal', x, teamId: s === 'a' ? away : home, period: Math.min(2, Math.floor(m / 45) + 1), totalTimeSec: m * 60 }); }
    frames.push({ x: 1, awayScore: a, homeScore: h });
    return S.flowSummary({ game: { id, awayTeamId: away, homeTeamId: home, awayTeamScore: a, homeTeamScore: h, status: 'final', isClosed: true, dateTime: days(ago) }, momentumInfo: { scrubFrames: frames, momentumAxis: [{ label: 'HT', x: 50 }], momentum: [], momentumEvents: ev } });
  };
  const G10 = [[[[20, 0], [50, 1], [70, 1]], true], [[[30, 0], [65, 0]], false], [[[10, 1], [80, 1]], true], [[[55, 0], [75, 1]], false], [[], true],
    [[[5, 0], [40, 1], [62, 0], [88, 1]], false], [[[15, 1], [70, 0], [85, 0]], true], [[[30, 1]], false], [[[44, 0], [50, 0], [61, 1]], true], [[[70, 1]], false]];
  const r = T(() => {
    const sums = {}, perTeam = { [A]: [], [H]: [] };
    G10.forEach(([goals, home], k) => { const id = 100 + k, opp = 900 + k, me = home ? 'h' : 'a', them = home ? 'a' : 'h'; sums[id] = momentum(id, home ? opp : A, home ? A : opp, goals.map(([m, us]) => [m, us ? me : them]), 3 + k * 4); perTeam[A].unshift(id); });
    const run = game => { const d = { game, live: false, teamIds: [A, H], deep: {}, teamData: [null, { games: [] }, null, null, { games: [] }, null], teamFeeds: [{ games: [] }, { games: [] }], flow: { perTeam, sums }, extra: { pbp: {} }, players: { players: [] }, key: [], feeds: [] }; const L = []; S.stateReadings(d, L, { tk, sport: 'soccer', solo: false, game, pools: {} }); return sec(L.join('\n'), 'XG & COMEBACKS'); };
    const away = run({ id: 1, sport: 'soccer', season: 2026, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H });
    const home = run({ id: 1, sport: 'soccer', season: 2026, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: H, homeTeamId: A });
    return { away, home, cover: S.fixCover ? [S.fixCover('COMEBACKS AWAY FROM HOME', 'soccer'), S.fixCover('AWAY COMEBACKS', 'soccer'), S.fixCover('COMEBACKS BY VENUE', 'soccer'), S.fixCover('COMEBACKS AWAY FROM HOME', 'nhl')] : null };
  });
  const line = s => (String(s).match(/\n {2}by venue[^\n]*/) || [''])[0].trim();
  check('7a: XG & COMEBACKS by venue, tonight\'s first — ATA away tonight: "away (5): went behind in 3 — scored again in 2 of 3 (67%), levelled in 2, took a point or more in 2 · at home (5): … levelled in 1, took a point or more in 1"',
    !r.err && line(r.away) === "by venue (away tonight): away (5): went behind in 3 — scored again in 2 of 3 (67%), levelled in 2, took a point or more in 2 · at home (5): went behind in 3 — scored again in 2 of 3 (67%), levelled in 1, took a point or more in 1", r.err || line(r.away));
  check('7b: …at home tonight, the home matches first; the whole-run line as it was (behind in 6 — scored again in 4, levelled in 3, won 1, drew 2)', !r.err && /^by venue \(at home tonight\): at home \(5\): [^·]+ · away \(5\): /.test(line(r.home)) && /ATA \(last 10, minute by minute\): went behind in 6 — scored again in 4 of 6 \(67%\), 2\+ after going behind in 2 of 6 \(33%\), levelled in 3, won 1, drew 2/.test(r.away) && /at home and away/.test(r.away.split('\n')[1] || ''), r.err || [line(r.home), (r.away.split('\n')[1] || '').slice(0, 200)]);
  check('7c: the reviews\' ask COMEBACKS AWAY FROM HOME (and its other names) is XG & COMEBACKS now — soccer only', !r.err && JSON.stringify(r.cover) === JSON.stringify(['XG & COMEBACKS', 'XG & COMEBACKS', 'XG & COMEBACKS', null]), r.err || r.cover);
}

done();
