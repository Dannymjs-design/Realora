// 1.65.0 (c) — a player back from "out" gets his lines back on Props (biKeep / biList / biHtml), and the stop point under your ★ lines
// (spGen / spTxt / spHtml). Made-up fixtures: no answer of Real's is kept here.
//   node tests/v165c_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs');
const path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const load = (names, store = {}, opts = {}) => load0(names, store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
// a name the build may not have: read through a getter ('~name'), so the copy before 1.65.0 loads and its checks fail rather than throw
const fnOf = (X, n) => { try { const f = X[n]; return typeof f === 'function' ? f : null; } catch { return null; } };
const call = (X, n, ...a) => { const f = fnOf(X, n); if (!f) return undefined; try { return f(...a); } catch (e) { return `THREW ${e && e.message}`; } };
const NOW = Date.now();

// ———————————————————————————— 1. a player back from "out" ————————————————————————————
const BI = ['predHtml', 'cur', 'view', 'tagBets', 'mbToggle', 'mbHtml', 'mbLite', 'shownOf', 'settings', 'diag', '~biKeep', '~biHtml', '~biList'];
const names = { a: ['CAMP', 'Campbell', 'Fighting Camels'], h: ['DUKE', 'Duke', 'Blue Devils'] };
const pp = (player, team, market, line, pick, proj, conf) => ({ player, team, market, line: String(line), pick, projection: proj, range_low: proj - 6, range_high: proj + 6, confidence: conf, reason: 'r', against: 'a' });
const NG = 'Pat Ngoma II', BW = 'Jon Blackwood';
const proj = who => ({ player: who, team: 'DUKE', stats: [{ stat: 'pts', value: '14.9' }, { stat: 'min', value: '30' }] });
const mkPred = (props, projs) => ({ summary: 'DUKE.', projected_points: { away: 58, home: 90 }, winner: { team: 'DUKE', win_probability: 97, projected_score: 'CAMP 58 - DUKE 90' }, team_picks: [], player_props: props, player_projections: projs, poll_picks: [], key_factors: ['k'], risks: ['r'] });
const START = new Date(NOW + 3600e3).toISOString();
const mkA = () => { const A = { at: NOW - 3 * 3600e3, ver: 'test', kind: 'pre', sport: 'ncaam', names, frac: 1, fracRaw: 1, live: null, bar: 60, label: 'CAMP @ DUKE', start: START,
  pred: mkPred([pp(NG, 'DUKE', 'Points', 13.5, 'over', 16.9, 66), pp(NG, 'DUKE', 'Assists', 4.5, 'under', 3.4, 67), pp(BW, 'DUKE', 'Points', 10.5, 'over', 13, 64)], [proj(NG), proj(BW)]),
  news0: { at: NOW - 3 * 3600e3, n: 31, st: {}, xi: {}, tn: {} } }; return A; };
const mkB = () => ({ at: NOW - 2 * 3600e3, ver: 'test', kind: 'pre', sport: 'ncaam', names, frac: 1, fracRaw: 1, live: null, bar: 60, label: 'CAMP @ DUKE', start: START, lnRead: [`${NG} out`],
  pred: mkPred([pp(BW, 'DUKE', 'Points', 10.5, 'over', 13.5, 66)], [proj(BW)]),
  news0: { at: NOW - 2 * 3600e3, n: 31, st: { 77: [NG, 'DUKE', 'Out'] }, xi: {}, tn: {} } });
const preG = { id: 1, sport: 'ncaam', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'CAMP', name: 'Fighting Camels' }, homeTeam: { key: 'DUKE', name: 'Blue Devils' }, dateTime: START, awayTeamScore: 0, homeTeamScore: 0 };
const liveG = { ...preG, status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: 12, timeRemainingSeconds: 0, awayTeamScore: 10, homeTeamScore: 18, dateTime: new Date(NOW - 600e3).toISOString() };
const bxRow = (id, first, last, tid, o, x = {}) => ({ playerId: id, teamId: tid, player: { id, firstName: first, lastName: last, teamId: tid }, didNotPlay: false, minutes: o.min, seconds: 0, statValues: sv(o), ...x });
const boxIn = () => [bxRow(77, 'Pat', 'Ngoma II', 2, { min: 6, pts: 4, reb: 2, ast: 1 }), bxRow(78, 'Jon', 'Blackwood', 2, { min: 8, pts: 5, reb: 1, ast: 0 })];
const setUp = (X, B, game, box) => { Object.assign(X.cur, { key: 'ncaam:1', sport: 'ncaam', game, data: B, preds: { pre: B, live: null, half: null, live2: null }, liveBox: box || null, livePeriods: box ? [{ label: '1st', sequence: 1, awayTeamScore: 10, homeTeamScore: 18 }] : null, liveTeamBox: box ? [] : null, boxAt: box ? NOW : 0, phase: 'done' }); X.view.tab = 'props'; };
const propsTxt = X => { try { return strip(X.predHtml()); } catch (e) { return `THREW ${e.message}`; } };
const HEAD = 'Back in — his lines from the reading before he was listed out';

{ // biKeep: at the save of the reading made after the late news, his lines in the reading it replaces are kept with it
  const X = load(BI, { settings: { minConf: 60, learn: true } });
  const A = mkA(), B = mkB(); X.tagBets(A.pred, names, 'ncaam'); X.tagBets(B.pred, names, 'ncaam');
  const bw = call(X, 'biKeep', A, B), k = bw && bw.l && bw.l[0] && bw.l[0].at, R = bw && bw.rs && bw.rs[k];
  check('the reading made after he was listed out keeps his two lines of the one it replaces (and his projection), no one else\'s',
    !!R && bw.l.length === 1 && bw.l[0].name === NG && bw.l[0].was === 'Out' && R.pred.player_props.map(t => `${t.market} ${t.line}`).join(',') === 'Points 13.5,Assists 4.5' && R.pred.player_projections.length === 1 && R.pred.player_projections[0].player === NG,
    bw && { l: bw.l, props: R && R.pred.player_props.map(t => `${t.player} ${t.market}`) });
  check('…kept small: what the tracker needs of that reading, not its picks for others, its briefing or its record', !!R && JSON.stringify(bw).length < 4000 && !R.graded && !R.news0 && R.pred.team_picks.length === 0, bw && JSON.stringify(bw).length);
  const C = { ...mkB(), at: NOW - 3600e3, news0: { at: NOW - 3600e3, n: 31, st: { 77: [NG, 'DUKE', 'Out'] }, xi: {}, tn: {} } }; X.tagBets(C.pred, names, 'ncaam');
  B.biWas = bw; const bw2 = call(X, 'biKeep', B, C);
  check('…a third reading with him still out carries the lines on (the newest reading that had them — the first one\'s)', !!bw2 && bw2.l.length === 1 && bw2.l[0].at === k && !!bw2.rs[k] && bw2.rs[k].at0 === A.at && bw2.rs[k].pred.player_props.length === 2, bw2 && bw2.l);
  const D = { ...mkB(), at: NOW - 1800e3, pred: mkPred([pp(NG, 'DUKE', 'Rebounds', 6.5, 'over', 8, 64)], []) }; X.tagBets(D.pred, names, 'ncaam');
  check('(guard) a reading that has lines of his keeps nothing for him', !call(X, 'biKeep', A, D), call(X, 'biKeep', A, D));
  const T = { ...mkB(), sport: 'tennis' }, TA = { ...mkA(), sport: 'tennis' };
  check('(guard) tennis (one on one): nothing kept', !call(X, 'biKeep', TA, T));
}

{ // the Props tab: pre-game, Real's late news finds him no longer listed out
  const X = load(BI, { settings: { minConf: 60, learn: true } });
  const A = mkA(), B = mkB(); X.tagBets(A.pred, names, 'ncaam'); X.tagBets(B.pred, names, 'ncaam');
  B.biWas = call(X, 'biKeep', A, B) || undefined;
  setUp(X, B, preG, null);
  const t0 = propsTxt(X);
  check('(guard) before Real says he is back: no "Back in" on Props', !/Back in/.test(t0), (t0.match(/.{0,60}Back in.{0,80}/) || [''])[0]);
  B.news = { at: NOW - 60000, items: [{ kind: 'back', name: NG, team: 'DUKE', was: 'Out', now: 'no longer listed', lines: 0 }] };
  const t1 = propsTxt(X);
  check('Props, pre-game, after "no longer listed as out": "Back in — his lines from the reading before he was listed out" with his two lines as read',
    t1.includes(HEAD) && new RegExp(`${NG} \\(DUKE\\) is no longer listed out \\(was Out\\)`).test(t1) && /Assists Under 4\.5 67% then/.test(t1) && /Points Over 13\.5 66% then/.test(t1) && /Read again for a reading with him in it/.test(t1),
    (t1.match(/Back in.{0,320}/) || [t1.slice(0, 200)])[0]);
  check('…placed above the reading\'s own cards (Jon Blackwood\'s line after it)', t1.indexOf(HEAD) >= 0 && t1.indexOf(HEAD) < t1.indexOf('Jon Blackwood'), [t1.indexOf(HEAD), t1.indexOf('Jon Blackwood')]);
  check('(guard) never the reading\'s own picks: its props and its shown rows are Blackwood\'s alone', B.pred.player_props.length === 1 && X.shownOf(B.pred).every(([t]) => t.player === BW));
  check('(guard) the reading as saved holds no pick of his (kept apart, outside pred)', !JSON.stringify(B.pred).includes(NG));
  check('mbLite (what a ★ keeps of a reading) leaves the kept lines out', !!B.biWas && !('biWas' in X.mbLite(B)), Object.keys(X.mbLite(B)));
}

{ // in play: he is in Real's box — on the Live board his lines are priced now; a ★ on one is a note as any
  const X = load(BI, { settings: { minConf: 60, learn: true } });
  const A = mkA(), B = mkB(); X.tagBets(A.pred, names, 'ncaam'); X.tagBets(B.pred, names, 'ncaam');
  B.biWas = call(X, 'biKeep', A, B) || undefined;
  setUp(X, B, liveG, boxIn());
  const t = propsTxt(X);
  check('in play, he is in Real\'s box: "is playing (in Real\'s box)", each line "N% then → M% now"',
    t.includes(HEAD) && /is playing \(in Real's box\)/.test(t) && /Assists Under 4\.5 67% then → \d+% now/.test(t) && /Points Over 13\.5 66% then → \d+% now/.test(t) && /each priced now as its card would be/.test(t),
    (t.match(/Back in.{0,360}/) || [t.slice(0, 200)])[0]);
  const h = call(X, 'biHtml', B) || '', m = /data-r="([^"]+)" data-at="([^"]+)"/.exec(h);
  check('…each line has its ☆', !!m, h.slice(0, 200));
  const ok = m ? X.mbToggle(+m[2], m[1]) : false, mb = strip(X.mbHtml());
  check('…a ★ on one is kept as your bet (Your bets on this game lists it)', ok === true && new RegExp(`${NG} Assists Under 4\\.5`).test(mb), mb.slice(0, 160));
  const X2 = load(BI, { settings: { minConf: 60, learn: true } });
  const A2 = mkA(), B2 = mkB(); X2.tagBets(A2.pred, names, 'ncaam'); X2.tagBets(B2.pred, names, 'ncaam'); B2.biWas = call(X2, 'biKeep', A2, B2) || undefined;
  setUp(X2, B2, liveG, [bxRow(77, 'Pat', 'Ngoma II', 2, { min: 0 }, { didNotPlay: true, statValues: [] }), boxIn()[1]]);
  check('(guard) in Real\'s box as did not play, and no late news: no "Back in"', !/Back in/.test(propsTxt(X2)));
  const L = { at: NOW - 300e3, ver: 'test', kind: 'live', sport: 'ncaam', names, frac: 0.8, fracRaw: 0.8, live: { away: 10, home: 18, period: '1st', pnum: 1 }, bar: 60, label: 'CAMP @ DUKE',
    pred: mkPred([pp(NG, 'DUKE', 'Points', 12.5, 'over', 14, 63)], []) };
  X2.tagBets(L.pred, names, 'ncaam');
  setUp(X2, B2, liveG, boxIn()); X2.cur.preds.live = L; X2.cur.data = L;
  check('(guard) an in-game reading with lines of his: the Live board has them — no "Back in"', !/Back in/.test(propsTxt(X2)));
  check('(guard) nothing of it in the problem log', Object.keys(X.diag.items || {}).every(k => !/Back in|biKeep|biList/i.test(k)), Object.keys(X.diag.items || {}));
}

check('the reading\'s save keeps, with a pre-game reading made after the late news, the lines of the one it replaces (biKeep at the save)', /out\.news0 && predsThen\.pre && !predsThen\.pre\.live\) \{ try \{ const bw = biKeep\(predsThen\.pre, out\)/.test(SRC));

// ———————————————————————————— 2. the stop point on your ★ lines ————————————————————————————
const SPN = ['trackPick', 'cur', 'liveOf', 'tagBets', 'settings', 'mbToggle', 'mbHtml', 'ladMine', 'diag', '~spWhole', '~spTxt', '~spRun', '~spHtml'];
const wN = { a: ['STO', 'Stonehill', 'Skyhawks'], h: ['LSU', 'LSU', 'Tigers'] };
const tp = (market, pick, team, conf) => ({ market, pick, team, counts: 'score', confidence: conf, reason: 'r' });
const wGame = (per, pn, mm, ss, a, h, x = {}) => ({ id: 5, sport: 'ncaaw', status: 'inprogress', isClosed: false, period: per, periodName: pn, timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'STO' }, homeTeam: { key: 'LSU' }, awayTeamScore: a, homeTeamScore: h, seasonType: 'regular', ...x });
const wRows = [{ label: '1st', sequence: 1, awayTeamScore: 9, homeTeamScore: 20 }, { label: '2nd', sequence: 2, awayTeamScore: 9, homeTeamScore: 22 }];
const wRec = () => ({ sport: 'ncaaw', at: NOW - 60000, kind: 'half', names: wN, frac: 0.5, fracRaw: 0.5, atHalf: true, live: { away: 18, home: 42, period: 'Halftime', pnum: 2 }, halfScore: [18, 42], label: 'STO @ LSU', bar: 60,
  pred: { projected_points: { away: 38, home: 86 }, winner: { team: 'LSU', win_probability: 99 }, team_picks: [tp('Spread', 'STO +48.5', 'STO', 62), tp('Total Points', 'Under 130.5', 'game', 66), tp('STO Team Total', 'Over 34.5', 'STO', 70)], player_props: [] } });
const wSet = (X, g, rec, rows = wRows) => { Object.assign(X.cur, { sport: 'ncaaw', data: rec, preds: { pre: null, live: null, half: rec, live2: null }, key: 'ncaaw:5', game: g, liveBox: [], livePeriods: rows, liveTeamBox: [], boxAt: NOW }); };
const sp = (X, t, isProp, rec) => strip(call(X, 'spWhole', t, isProp, rec) || '');

{ // STO @ LSU at halftime, 18-42 (the line the agent saw turn: STO +48.5)
  const X = load(SPN, { settings: { minConf: 60, learn: true } });
  const rec = wRec(); X.tagBets(rec.pred, wN, 'ncaaw'); wSet(X, wGame(2, 'Halftime', 0, 0, 18, 42), rec);
  const [spr, tot, tt] = rec.pred.team_picks;
  const s1 = sp(X, spr, false, rec), s2 = sp(X, tot, false, rec), s3 = sp(X, tt, false, rec);
  check('STO +48.5 at halftime: "Stop point (by this reading\'s numbers): under an even chance if LSU leads by N+ with 10:00 left · …+ with 7:00 · …+ with 5:00"',
    /^Stop point \(by this reading's numbers\) ?: under an even chance if LSU leads by (\d+)\+ with 10:00 left · (\d+)\+ with 7:00 · (\d+)\+ with 5:00\.$/.test(s1), s1);
  const ns = (s1.match(/(\d+)\+/g) || []).map(x => parseInt(x, 10));
  check('…the lead that turns it grows toward the line as the time runs out, and stays under 48.5', ns.length === 3 && ns[0] < ns[1] && ns[1] < ns[2] && ns[2] <= 48, ns);
  check('the game\'s Under 130.5: the points it may have by each checkpoint, and your 60% sooner', /under an even chance if the game has \d+\+ points with 10:00 left · \d+\+ with 7:00 · \d+\+ with 5:00\. Under your 60% sooner: \d+\+ with 10:00\.$/.test(s2), s2);
  check('STO\'s team total Over 34.5: "STO has N or fewer points with 10:00 left …"', /under an even chance if STO has \d+ or fewer points with 10:00 left · \d+ or fewer with 7:00/.test(s3), s3);
  check('(guard) no price, odds or "value" in the words', ![s1, s2, s3].some(s => /\$|odds|price|value|edge/i.test(s)));
  // a ★ on the spread: drawn under it in "Your bets on this game", inside the ★ box (.nolog — never in the watch log)
  const ok = X.mbToggle(rec.at, 'T1'), h0 = X.mbHtml();
  check('★ STO +48.5 in play: its row carries the stop point\'s place, inside the ★ box (.nolog)', ok === true && /<div class="mbbox nolog">[\s\S]*<div class="mbsp nolog" data-sp="[^"]+">/.test(h0), h0.slice(0, 300));
  for (let i = 0; i < 400 && fnOf(X, 'spRun'); i++) X.spRun();
  const h1 = X.mbHtml(), t1 = strip(h1);
  check('…worked out after the draw (a slice at a time) and shown at the next: "Stop point … LSU leads by …"', /<div class="mbsp nolog" data-sp="[^"]+">Stop point/.test(h1) && /Stop point \(by this reading's numbers\) ?: under an even chance if LSU leads by \d+\+ with 10:00 left/.test(t1), t1.slice(0, 300));
  check('(guard) nothing of it in the problem log', Object.keys(X.diag.items || {}).length === 0, Object.keys(X.diag.items || {}));
}

{ // the Spread tile's "★ you took STO +48.5 …" carries it too (ladMine), as a .nolog line
  const store = { settings: { minConf: 60, learn: true } };
  const X = load([...SPN, 'mbLoad'], store);
  const rec = wRec(); X.tagBets(rec.pred, wN, 'ncaaw'); wSet(X, wGame(2, 'Halftime', 0, 0, 18, 42), rec);
  X.mbToggle(rec.at, 'T1');
  const M = X.mbLoad(), e = M.l[0], k = e && e.b ? e.b[0] : null;
  const l0 = X.ladMine(k, () => 'STO +48.5');
  for (let i = 0; i < 400 && fnOf(X, 'spRun'); i++) X.spRun();
  const l1 = X.ladMine(k, () => 'STO +48.5');
  check('the tile\'s "★ you took STO +48.5" line: its stop point under it, in the line\'s own .nolog element', !!k && /<div class="lmine nolog">★ you took/.test(l0) && /<div class="mbsp nolog" data-sp="[^"]+">Stop point/.test(l1) && /LSU leads by \d+\+/.test(strip(l1)), strip(l1).slice(0, 240));
}

{ // what says nothing
  const X = load(SPN, { settings: { minConf: 60, learn: true } });
  const rec = wRec(); X.tagBets(rec.pred, wN, 'ncaaw');
  const [spr, tot] = rec.pred.team_picks;
  wSet(X, wGame(4, '4th', 6, 51, 24, 67), rec, [...wRows, { label: '3rd', sequence: 3, awayTeamScore: 5, homeTeamScore: 15 }, { label: '4th', sequence: 4, awayTeamScore: 1, homeTeamScore: 10 }]); // (1.70.5 hoops: 24-67, not 26-67 — garbage time now has the side behind closing part of a 41-point lead, gtHoops: STO +48.5 at 26-67 is 51%, at 24-67 33%)
  check('(guard) STO +48.5 at 24-67 with 6:51 left (under an even chance already — the alert\'s moment): nothing', sp(X, spr, false, rec) === '', sp(X, spr, false, rec));
  check('…its Under 130.5 then (99%) still has one: "the game has N+ points with 5:00 left …"', /under an even chance if the game has \d+\+ points with 5:00 left/.test(sp(X, tot, false, rec)), sp(X, tot, false, rec));
  wSet(X, { ...wGame(0, '', 0, 0, 0, 0), status: 'scheduled' }, rec);
  check('(guard) a game not started: nothing', sp(X, tot, false, rec) === '');
  wSet(X, { ...wGame(4, 'Final', 0, 0, 60, 90), status: 'closed', isClosed: true }, rec);
  check('(guard) a final: nothing', sp(X, tot, false, rec) === '');
  wSet(X, wGame(5, 'OT', 3, 0, 70, 70), rec);
  check('(guard) overtime (no regulation left to check): nothing', sp(X, tot, false, rec) === '');
  wSet(X, wGame(3, '3rd', 4, 0, 30, 60), rec);
  check('(guard) spHtml under an even chance shown: nothing drawn', !call(X, 'spHtml', { r: rec.at, ref: 'T1' }, { l: [] }, 44));
}

{ // a player's line: his count from Real's box, "he has …" with what is counted
  const X = load(SPN, { settings: { minConf: 60, learn: true } });
  const N = { a: ['BOS', 'Boston', 'Celtics'], h: ['DAL', 'Dallas', 'Mavericks'] };
  const p2 = (player, team, market, line, pick, proj, conf) => ({ player, team, market, line: String(line), pick, projection: proj, range_low: proj * 0.7, range_high: proj * 1.3, confidence: conf, reason: 'r' });
  const g = { id: 9, sport: 'nba', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS' }, homeTeam: { key: 'DAL' }, awayTeamScore: 70, homeTeamScore: 66, seasonType: 'regular' };
  const row = (id, first, last, tid, o) => ({ playerId: id, teamId: tid, player: { id, firstName: first, lastName: last }, didNotPlay: false, minutes: o.min, seconds: 0, started: 1, statValues: sv(o) });
  const box = [row(1, 'Jay', 'Tatem', 1, { min: 26, pts: 18, reb: 6, ast: 3, '3fg': '2/6', pf: 2 }), row(2, 'Lukas', 'Donck', 2, { min: 27, pts: 22, reb: 5, ast: 6, '3fg': '3/8', pf: 3 })];
  const rec = { sport: 'nba', at: NOW - 3 * 3600e3, kind: 'pre', names: N, frac: 1, fracRaw: 1, live: null, label: 'BOS @ DAL', bar: 60,
    pred: { projected_points: { away: 114, home: 110 }, winner: { team: 'BOS', win_probability: 60 }, team_picks: [],
      player_props: [p2('Jay Tatem', 'BOS', 'Points', 24.5, 'over', 27.4, 66), p2('Lukas Donck', 'DAL', 'Assists', 9.5, 'under', 8.4, 64), p2('Jay Tatem', 'BOS', '1st Half Points', 12.5, 'over', 13.4, 66)] } };
  X.tagBets(rec.pred, N, 'nba');
  Object.assign(X.cur, { sport: 'nba', data: rec, preds: { pre: rec, live: null, half: null, live2: null }, key: 'nba:9', game: g, liveBox: box, livePeriods: [{ label: '1st', sequence: 1, awayTeamScore: 30, homeTeamScore: 28 }, { label: '2nd', sequence: 2, awayTeamScore: 26, homeTeamScore: 25 }, { label: '3rd', sequence: 3, awayTeamScore: 14, homeTeamScore: 13 }], liveTeamBox: [], boxAt: NOW });
  const [pts, ast, h1] = rec.pred.player_props;
  const a = sp(X, pts, true, rec), b = sp(X, ast, true, rec);
  check('his Points Over 24.5 (18 now): "he has N or fewer points with 10:00 left · …"', /under an even chance if he has (\d+) or fewer points with 10:00 left · (\d+) or fewer with 7:00/.test(a) && +a.match(/has (\d+) or fewer/)[1] >= 18 && +a.match(/has (\d+) or fewer/)[1] < 24, a);
  check('an Under (Assists Under 9.5, 6 now): "he has N+ assists with 10:00 left …", N up to the line', /under an even chance if he has (\d+)\+ assists with 10:00 left/.test(b) && +b.match(/has (\d+)\+/)[1] >= 7 && +b.match(/has (\d+)\+/)[1] <= 9, b);
  check('(guard) a part prop (1st Half Points — its count kept by its part): nothing', sp(X, h1, true, rec) === '');
}

{ // other sports: goals in hockey, minutes in soccer, a half's line by its own half
  const X = load([...SPN, 'fracLeftRaw', 'genLines', 'genPred', 'sgpBuild', 'goalCurve', 'supportOf'], { settings: { minConf: 60, learn: true } });
  const F = require('./_sgp_fx')(X, 60);
  const at = (sport, fl, picks) => { const f = F.FX[sport](); if (picks) f.team_picks = picks; const m = F.moment(f, fl); F.lend(X, m); X.tagBets(m.pred, m.rec.names, sport); const rec = { ...m.rec, at: NOW - 600000, kind: 'live' }; Object.assign(X.cur, { sport, data: rec, preds: { pre: null, live: rec, half: null, live2: null }, key: `${sport}:7` }); return rec; };
  // (1.70.1 (n)'s first build R2: the overtime a level end brings priced at every point of regulation — at 2-2 with 24:00 left the Under 6.5 already
  //  sits under an even chance, a 3-3 end going on to a 7th goal: nothing ahead of it to say; the Under 7.5 has its stop point)
  let rec = at('nhl', 0.4, [tp('Total Goals', 'Under 7.5', 'game', 72)]);
  const nh = sp(X, rec.pred.team_picks[0], false, rec);
  check('NHL Under 7.5: "the game has N+ goals with 15:00 left …" (1.70.1 (n)\'s first build: the pull walk lifts the 3rd from its start, so 15:00 and 10:00 left can share a count — "with 15:00 and 10:00 left")', /under an even chance if the game has \d+\+ goals with 15:00( and 10:00)? left/.test(nh), nh);
  rec = at('soccer', 0.4, [tp('Total Goals', 'Under 3.5', 'game', 74)]);
  const so = sp(X, rec.pred.team_picks[0], false, rec);
  check('soccer Under 3.5: by the minute — "the game has N+ goals at 60\'"', /under an even chance if the game has \d+\+ goals (at|from) 60'/.test(so), so);
  rec = at('nba', 0.6, [tp('1st Half Total', 'Over 110.5', 'game', 62)]);
  const hf = sp(X, rec.pred.team_picks[0], false, rec);
  check('a 1st-half line in the 1st half: its checkpoints are the half\'s own ("… with 3:00 left in the 1st half")', /with \d+:00 left in the 1st half/.test(hf), hf);
}

{ // the words: a number that holds over several checkpoints said once
  const X = load(SPN, { settings: { minConf: 60, learn: true } });
  const R = { rows: [{ x: 15, v: 4 }, { x: 10, v: 4 }, { x: 5, v: 5 }], bar: null, kind: 'count', up: false, sub: 'the game', label: 'goals', part: '', endE: 60, sp: 'nhl', soc: false };
  const s = strip(call(X, 'spTxt', R) || '');
  check('spTxt: "4+ goals with 15:00 and 10:00 left · 5+ with 5:00" (never "4 or less" then "5")', /the game has 4\+ goals with 15:00 and 10:00 left · 5\+ with 5:00\./.test(s), s);
  const s2 = strip(call(X, 'spTxt', { ...R, rows: [{ x: 10, v: -2 }, { x: 7, v: -1 }, { x: 5, v: -1 }], kind: 'margin', S: 'BOS', O: 'DAL', sub: null, label: '' }) || '');
  check('…a margin whose last number holds to the end: "DAL leads by 2+ with 10:00 left · 1+ with 7:00 or less"', /DAL leads by 2\+ with 10:00 left · 1\+ with 7:00 or less\./.test(s2), s2);
}

// ———————————————————————————— the review of 1.65.0 (c) ————————————————————————————
{ // C1: the kept copy has its own time — a ★ on the reading it was taken from never finds his rows (the copy's P1 is not that reading's P1)
  const X = load([...BI, 'mbLoad', 'mbRow'], { settings: { minConf: 60, learn: true } });
  const A = { ...mkA(), pred: mkPred([pp(BW, 'DUKE', 'Points', 10.5, 'over', 13, 64), pp(NG, 'DUKE', 'Points', 13.5, 'over', 16.9, 66), pp(NG, 'DUKE', 'Assists', 4.5, 'under', 3.4, 67)], [proj(NG), proj(BW)]) };
  X.tagBets(A.pred, names, 'ncaam'); setUp(X, A, preG, null);
  X.mbToggle(A.at, 'P1'); // (Blackwood's Points, before the late news)
  const B = mkB(); X.tagBets(B.pred, names, 'ncaam'); B.biWas = call(X, 'biKeep', A, B) || undefined;
  B.news = { at: NOW - 60000, items: [{ kind: 'back', name: NG, team: 'DUKE', was: 'Out', now: 'no longer listed', lines: 0 }] };
  setUp(X, B, preG, null);
  const M = X.mbLoad(), e = M.l[0], r = e ? X.mbRow(M, e) : null;
  check('(guard, review C1) a ★ on Blackwood\'s line taken before the late news still prices Blackwood\'s line once the reading that replaced it keeps Ngoma\'s', !!r && r[0].player === BW && r[0].line === '10.5', r && `${r[0].player} ${r[0].market} ${r[0].line}`);
  const h = call(X, 'biHtml', B) || '', chips = [...h.matchAll(/<b>([^<]+)<\/b> <span class="dim">\d+% then<\/span>[^]*?<button class="mbc( on)?" data-act="mbTog" data-r="([^"]+)" data-at="([^"]+)"/g)].map(m => ({ line: m[1], on: !!m[2], r: m[3], at: +m[4] }));
  check('(review C1) the "Back in" rows show ☆ — Blackwood\'s ★ is not theirs — and carry their own time, never that reading\'s', chips.length === 2 && chips.every(c => !c.on && c.at !== A.at), chips);
  const pts = chips.find(c => c.line === 'Over 13.5'), ok = pts ? X.mbToggle(pts.at, pts.r) : false, l = X.mbLoad().l.map(q => q.x);
  check('(review C1) …a tap on his Points Over 13.5 adds that line beside Blackwood\'s (two bets), never takes his off', ok === true && l.length === 2 && l.some(x => /Blackwood/.test(x)) && l.some(x => new RegExp(`${NG} Points Over 13\\.5`).test(x)), l);
}
{ // C1: the same line ★'d on that reading before he was listed out is that mark on the "Back in" row
  const X = load([...BI, 'mbLoad'], { settings: { minConf: 60, learn: true } });
  const A = { ...mkA(), pred: mkPred([pp(BW, 'DUKE', 'Points', 10.5, 'over', 13, 64), pp(NG, 'DUKE', 'Points', 13.5, 'over', 16.9, 66), pp(NG, 'DUKE', 'Assists', 4.5, 'under', 3.4, 67)], [proj(NG), proj(BW)]) };
  X.tagBets(A.pred, names, 'ncaam'); setUp(X, A, preG, null);
  X.mbToggle(A.at, 'P2'); // (Ngoma's Points)
  const B = mkB(); X.tagBets(B.pred, names, 'ncaam'); B.biWas = call(X, 'biKeep', A, B) || undefined;
  B.news = { at: NOW - 60000, items: [{ kind: 'back', name: NG, team: 'DUKE', was: 'Out', now: 'no longer listed', lines: 0 }] };
  setUp(X, B, preG, null);
  const h = call(X, 'biHtml', B) || '', rows = [...h.matchAll(/<b>([^<]+)<\/b> <span class="dim">\d+% then<\/span>[^]*?<button class="mbc( on)?" data-act="mbTog" data-r="([^"]+)" data-at="([^"]+)"/g)].map(m => ({ line: m[1], on: !!m[2], r: m[3], at: +m[4] }));
  const on = rows.filter(x => x.on);
  check('(review C1) his Points Over 13.5 ★\'d on that reading shows ★ on its "Back in" row (that mark: its reading\'s time, P2), Assists ☆', on.length === 1 && on[0].line === 'Over 13.5' && on[0].r === 'P2' && on[0].at === A.at, rows);
  if (on[0]) X.mbToggle(on[0].at, on[0].r);
  check('(review C1) …one tap on that row takes that mark off', on.length === 1 && on[0].line === 'Over 13.5' && X.mbLoad().l.length === 0, X.mbLoad().l.map(q => q.x));
}
{ // C3: a player gone for good (fouled out) or still hurt is not "back"; one hurt in the game whom Real's injury list says returned is
  const X = load([...BI, 'boardOn'], { settings: { minConf: 60, learn: true } });
  const N = { a: ['DEN', 'Denver', 'Nuggets'], h: ['POR', 'Portland', 'Trail Blazers'] }, CL = 'Donovan Clingan', AV = 'Deni Avdija';
  const pq = (player, market, line, pick, proj, conf, x = {}) => ({ ...pp(player, 'POR', market, line, pick, proj, conf), ...x });
  const mk = props => ({ ...mkPred(props, []), projected_points: { away: 112, home: 108 }, winner: { team: 'DEN', win_probability: 60 } });
  const P0 = { at: NOW - 4 * 3600e3, ver: 'test', kind: 'pre', sport: 'nba', names: N, frac: 1, fracRaw: 1, live: null, bar: 60, label: 'DEN @ POR', pred: mk([pq(CL, 'Rebounds', 11.5, 'over', 13, 66), pq(AV, 'Points', 18.5, 'over', 21, 64)]) };
  const L = why => ({ at: NOW - 3600e3, ver: 'test', kind: 'live', sport: 'nba', names: N, frac: 0.1, fracRaw: 0.1, live: { away: 100, home: 96, period: '4th', pnum: 4 }, bar: 60, label: 'DEN @ POR', pred: mk([pq(CL, 'Rebounds', 12.5, 'under', 8, 70, { out_now: why }), pq(AV, 'Points', 22.5, 'over', 24, 66)]) });
  const row = (id, first, last, o) => ({ playerId: id, teamId: 2, player: { id, firstName: first, lastName: last, teamId: 2 }, didNotPlay: false, minutes: o.min, seconds: 0, statValues: sv(o) });
  const box = pf => [row(1, 'Donovan', 'Clingan', { min: 28, pts: 10, reb: 8, ast: 3, pf }), row(2, 'Deni', 'Avdija', { min: 34, pts: 25, reb: 6, ast: 5, pf: 2 })];
  const fin = { id: 9, sport: 'nba', status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'DEN' }, homeTeam: { key: 'POR' }, awayTeamScore: 118, homeTeamScore: 110 };
  const liv = { ...fin, status: 'inprogress', isClosed: false, periodName: '4th', timeRemainingMinutes: 6 };
  const put = (g, Lr, bx, inj) => { X.tagBets(P0.pred, N, 'nba'); X.tagBets(Lr.pred, N, 'nba'); Object.assign(X.cur, { key: 'nba:9', sport: 'nba', game: g, data: Lr, preds: { pre: P0, live: Lr, half: null, live2: null }, liveBox: bx, livePeriods: [], liveTeamBox: [], liveInjuries: inj || [], boxAt: NOW, phase: 'done' }); X.view.tab = 'props'; return propsTxt(X); };
  check('(guard, review C3) fouled out (6 fouls) at the reading that voided him: no "Back in" at the final', !/Back in/.test(put(fin, L('fouled out'), box(6))), (put(fin, L('fouled out'), box(6)).match(/Back in.{0,160}/) || [''])[0]);
  const P1 = { ...P0, news0: { at: P0.at, n: 30, st: { 1: [CL, 'POR', 'Out'] }, xi: {}, tn: {} } }; P0.news0 = P1.news0;
  check('(guard, review C3) …listed out before the game too, then back and fouled out: still none (gone for good is never back)', !/Back in/.test(put(fin, L('fouled out'), box(6))));
  delete P0.news0;
  const inj = st => [{ player: { firstName: 'Donovan', lastName: 'Clingan' }, status: st, boxScoreLabel: 'Ankle' }];
  X.view.lmode = 'slot'; const tOut = put(liv, L('Ankle'), box(2), inj('Out')); X.view.lmode = null;
  check('(guard, review C3) hurt in the game and still out on Real\'s injury list: none on the cards — though he is in Real\'s box from before', !/Back in/.test(tOut), (tOut.match(/Back in.{0,160}/) || [''])[0]);
  X.view.lmode = 'slot'; const tr = put(liv, L('Ankle'), box(2), inj('Returned')); X.view.lmode = null; // (the newest reading's own cards — the Live board lists the pre-game reading's line itself)
  check('(review C3) hurt in the game, and Real\'s injury list says he returned: on the newest reading\'s cards "Back in … is back (Real\'s injury list)" with the pre-game reading\'s line', /Back in — his lines from the reading before he was listed out/.test(tr) && new RegExp(`${CL} \\(POR\\) is back \\(Real's injury list\\)`).test(tr) && /Rebounds Over 11\.5 66% then/.test(tr), (tr.match(/Back in.{0,240}/) || [tr.slice(0, 160)])[0]);
}
{ // C2: a level score at a checkpoint is priced with overtime — the stop point never makes one up (NFL KC 10-9 BUF, 6:00 left in the 2nd)
  const X = load([...SPN, 'fracLeftRaw', 'goalCurve', 'anchorLive', 'lcAdj', '~spGameAt'], { settings: { minConf: 60, learn: true } });
  const F = require('./_sgp_fx')(X, 60);
  const at = (sport, fl) => { const f = F.FX[sport](); const m = F.moment(f, fl); F.lend(X, m); X.tagBets(m.pred, m.rec.names, sport); const rec = { ...m.rec, at: NOW - 600000, kind: 'live' }; Object.assign(X.cur, { sport, data: rec, preds: { pre: null, live: rec, half: null, live2: null }, key: `${sport}:7` }); return rec; };
  const groups = s => String(s).replace(/^.*?under an even chance if /, '').replace(/\. Under your.*$/, '').replace(/\.$/, '').split(' · ').map(p => { const v = +(/(\d+)(?: or fewer|\+)/.exec(p) || [])[1], xs = [...p.replace(/^.*?with /, '').matchAll(/(\d+):00/g)].map(m => +m[1]); return { v, xs, less: / or less/.test(p) }; });
  const valAt = (G, x) => { const g = G.find(q => q.xs.includes(x)) || G.find(q => q.less && q.xs[q.xs.length - 1] >= x); return g ? g.v : null; };
  let rec = at('nfl', 0.6); const g = X.cur.game, t = rec.pred.team_picks.find(x => x.pick === 'Over 44.5');
  const pct = (x, a, h) => { const f = fnOf(X, 'spGameAt'); if (!f) return null; const gx = f(g, 'nfl', 60 - x, a, h), st = X.trackPick(t, false, rec, gx, X.cur.liveBox, { boxNow: true }); return !st ? null : st.done ? (st.done === 'won' ? 100 : 0) : X.lcAdj(Math.round(X.anchorLive(st, t).p * 100), 'nfl', gx); };
  const s = sp(X, t, false, rec), G = groups(s), v5 = valAt(G, 5);
  // (since football's own clock — tests/football_clock_unit.js —: the last 5:00 hold about six points of a game like this one, not four, so the line stands to 3 points lower than it did: 41 with 5:00 left was under an even chance, 38 is now)
  const hiA = v => Math.floor(v / 2) + 1; check('(review C2) NFL Over 44.5 at 10-9: the stop with 5:00 left is 38 or more — the tracker\'s own price of that score then (a side ahead) is under an even chance', g.awayTeamScore === 10 && g.homeTeamScore === 9 && v5 >= 38 && pct(5, hiA(v5), v5 - hiA(v5)) < 50, { s, v5, p: pct(5, hiA(v5), v5 - hiA(v5)), p41: pct(5, 21, 20) });
  check('(review C2) …and above it the line keeps an even chance at the scores that make it (never a level one): 3 points over, either side ahead', v5 != null && [[hiA(v5 + 3), v5 + 3 - hiA(v5 + 3)], [v5 + 3 - hiA(v5 + 3), hiA(v5 + 3)]].every(([a, h]) => a !== h && pct(5, a, h) >= 50), v5 != null && [pct(5, hiA(v5 + 3), v5 + 3 - hiA(v5 + 3)), pct(5, v5 + 3 - hiA(v5 + 3), hiA(v5 + 3))]);
  rec = at('nhl', 0.5); const tt = rec.pred.team_picks.find(x => x.market === 'TOR Team Total');
  const st = sp(X, tt, false, rec);
  const g2 = X.cur.game, pTT = x => { const f = fnOf(X, 'spGameAt'); if (!f) return null; const gx = f(g2, 'nhl', 60 - x, 1, 2), s2 = X.trackPick(tt, false, rec, gx, X.cur.liveBox, { boxNow: true }); return !s2 ? null : s2.done ? (s2.done === 'won' ? 100 : 0) : X.lcAdj(Math.round(X.anchorLive(s2, tt).p * 100), 'nhl', gx); };
  // (1.65.1: with 1.65.0 (e)'s goalie pull walked in, TOR up 1 late keeps an even chance of one more — the empty net — so the stop point may have nothing to say; what it says must still be the tracker's own)
  check('(review C2) NHL BOS 1-2 TOR, TOR Team Total Over 2.5: a stop point (BOS\'s expected 2 never made a 2-2 tie): "TOR has 2 or fewer goals with 5:00 left" — or, with the goalie pull priced (1.65.0 e), none while TOR at 2 still holds an even chance with 5:00 left', X.cur.game.awayTeamScore === 1 && X.cur.game.homeTeamScore === 2 && (/under an even chance if TOR has 2 or fewer goals with 5:00 left/.test(st) || (st === '' && pTT(5) >= 50)), { st, p5: pTT(5) });
}
{ // C6: what a team box counts said in the plural ("2 or fewer sacks"), though the card has "1 sack so far"
  const X = load([...SPN, 'fracLeftRaw', 'goalCurve'], { settings: { minConf: 60, learn: true } });
  const F = require('./_sgp_fx')(X, 60);
  const f = F.FX.nfl(), m = F.moment(f, 0.6); F.lend(X, m); X.tagBets(m.pred, m.rec.names, 'nfl');
  const rec = { ...m.rec, at: NOW - 600000, kind: 'live' }; Object.assign(X.cur, { sport: 'nfl', data: rec, preds: { pre: null, live: rec, half: null, live2: null }, key: 'nfl:7' });
  const t = rec.pred.team_picks.find(x => /Sacks/.test(x.market)), card = String(X.liveOf(t, false, rec)?.txt || ''), s = sp(X, t, false, rec);
  check('(review C6) Total Sacks Over 3.5 at "1 sack so far": "the game has N or fewer sacks …", never "sack"', /^1 sack so far/.test(card) && /the game has \d+ or fewer sacks with/.test(s) && !/ sack with/.test(s), { card, s });
}
{ // C4: Real's halftime as period 2 'Half' 20:00 (CAMP @ DUKE) — the 2nd half's clock still to play
  const X = load(SPN, { settings: { minConf: 60, learn: true } });
  const N = { a: ['CAMP', 'Campbell', 'Fighting Camels'], h: ['DUKE', 'Duke', 'Blue Devils'] };
  const rec = { sport: 'ncaam', at: NOW - 60000, kind: 'half', names: N, frac: 0.5, fracRaw: 0.5, atHalf: true, live: { away: 30, home: 44, period: 'Half', pnum: 1 }, halfScore: [30, 44], label: 'CAMP @ DUKE', bar: 60,
    pred: { projected_points: { away: 62, home: 88 }, winner: { team: 'DUKE', win_probability: 97 }, team_picks: [tp('Spread', 'CAMP +29.5', 'CAMP', 62), tp('Total Points', 'Under 158.5', 'game', 64)], player_props: [] } };
  X.tagBets(rec.pred, N, 'ncaam');
  const out = {};
  for (const [per, mm] of [[1, 0], [2, 20]]) {
    const g = { id: 1, sport: 'ncaam', status: 'inprogress', isClosed: false, period: per, periodName: 'Half', timeRemainingMinutes: mm, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'CAMP' }, homeTeam: { key: 'DUKE' }, awayTeamScore: 30, homeTeamScore: 44, seasonType: 'regular' };
    Object.assign(X.cur, { sport: 'ncaam', data: rec, preds: { pre: null, live: null, half: rec, live2: null }, key: 'ncaam:1', game: g, liveBox: [], livePeriods: [{ label: '1st', sequence: 1, awayTeamScore: 30, homeTeamScore: 44 }], liveTeamBox: [], boxAt: NOW });
    out[per] = rec.pred.team_picks.map(t => sp(X, t, false, rec));
  }
  check('(review C4) halftime sent as period 2 \'Half\' 20:00: the same stop points as period 1 \'Half\' 0:00 ("DUKE leads by N+ with 10:00 left …")', /DUKE leads by \d+\+ with 10:00 left/.test(out[2][0]) && out[2][0] === out[1][0] && out[2][1] === out[1][1] && !!out[2][1], out);
}
{ // C5: a part that begins later — the halftime look's own markets (STO @ LSU at the half, 18-42)
  const X = load(SPN, { settings: { minConf: 60, learn: true } });
  const rec = wRec(); rec.pred.team_picks = [tp('2nd Half Total', 'Over 60.5', 'game', 62), tp('2nd Half Spread', 'STO +24.5', 'STO', 62), tp('4th Quarter Total', 'Over 30.5', 'game', 60), tp('STO 2nd Half Team Total', 'Over 18.5', 'STO', 62)];
  X.tagBets(rec.pred, wN, 'ncaaw'); wSet(X, wGame(2, 'Half', 0, 0, 18, 42), rec);
  const [tot2, spr2, q4, tt2] = rec.pred.team_picks.map(t => sp(X, t, false, rec));
  const n = +(/the 2nd half has (\d+) or fewer points/.exec(tot2) || [])[1];
  check('(review C5) 2nd Half Total Over 60.5 at the half: "the 2nd half has N or fewer points with 10:00 left in it · …" (N its own count, under the line)', /under an even chance if the 2nd half has \d+ or fewer points with 10:00 left in it · \d+ or fewer with 7:00/.test(tot2) && n > 0 && n < 60, tot2);
  check('(review C5) 2nd Half Spread STO +24.5: "LSU leads the 2nd half by N+ with 10:00 left in it"', /under an even chance if LSU leads the 2nd half by \d+\+ with 10:00 left in it/.test(spr2), spr2);
  check('(review C5) STO\'s 2nd-half team total: "STO has N or fewer 2nd half points with 10:00 left in the 2nd half"', /under an even chance if STO has \d+ or fewer 2nd half points with 10:00 left in the 2nd half/.test(tt2), tt2);
  check('(guard, review C5) the 4th quarter at the half (not begun: where it starts from is not known yet): nothing', q4 === '', q4);
  const z = strip(call(X, 'spTxt', { rows: [{ x: 20, v: 0 }], bar: { x: 30, v: 0, T: 60 }, kind: 'count', up: true, sub: 'the 2nd half', label: 'goals', part: '2nd half', pin: true, endE: 90, sp: 'soccer', soc: true }) || '');
  check('(review C5) soccer\'s 2nd half Over 0.5 in words: "the 2nd half has no goals at 70\'. Under your 60% sooner: no goals at 60\'." (never "0 or fewer")', /if the 2nd half has no goals at 70'\. Under your 60% sooner: no goals at 60'\.$/.test(z), z);
  wSet(X, wGame(3, '3rd', 6, 0, 24, 50), rec, [...wRows, { label: '3rd', sequence: 3, awayTeamScore: 6, homeTeamScore: 8 }]);
  const tot3 = sp(X, rec.pred.team_picks[0], false, rec);
  check('(review C5) …in the 3rd (24-50, 14 in the 2nd half so far): still by its own count', /the 2nd half has \d+ or fewer points with 10:00 left in it/.test(tot3), tot3);
}

done();
