// 1.54 — the review's findings, one check each (each fails on the build before the fixes: V154_FILE=<that copy> runs them on it).
//   §1 the chat: whose name a comment says (a namesake, a plain word, a first name), the clause a sign is in, the signs and bets, authors
//   §2 the watcher: the card's own pick at your number, "+0", the risk's base and its way, the bar's visibility, the chat read only where drawn
//   §3 the second learner: once across tabs, filed before its correction, a take-back, the final box, the walk, a failed read, the chat's
//      weight coming back, the rarely-miss population and its stamp, the time windows
// Run: node tests/v154_review_unit.js
'use strict';
const { load } = require('./_script');
const SRC = require('fs').readFileSync(process.env.V154_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const done = () => { console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const has = names => names.filter(x => new RegExp(`(?:function |const |let )${x.replace('~', '')}\\b`).test(SRC));
const T = 60;
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 40, value: '', className: '', get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener(t, f) { (this.ls = this.ls || []).push([t, f]); }, appendChild() {}, remove() {}, contains: () => true, focus() {}, select() {}, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));

(async () => {
  if (!/function watchNow\b/.test(SRC)) { check('1.54 present (watchNow)', false, 'none'); return done(); }
  const NM = ['watchKind', 'watchDefault', 'watchRow', 'watchNow', 'watchRisk', 'chatNudge', 'chatLive', 'chatWanted', 'watchLoad', 'watchSave', 'watchAdd', 'watchLearn', 'watchesHtml', 'watchBarOpen',
    'l2Note', 'l2Shift', 'l2Get', 'l2ChatW', 'nearSure', 'winHtml', 'updateLearn', 'getLearn', 'cur', 'view', 'settings', 'mount', 'render', 'sgpBuild', 'sgpRow', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick',
    'momentGame', 'fracLeftRaw', 'goalCurve'];
  const mkDoc = () => ({ title: '', createElement: () => ({ attachShadow: () => mkEl(), remove() {} }), documentElement: { contains: () => true, appendChild() {} } });
  const store = { settings: { minConf: T, learn: true, open: true } };
  const X = load([...has(NM), '~ui'], store, { file: process.env.V154_FILE, doc: mkDoc(), fetch: async () => { throw new Error('no-headers'); } });
  const { FX, moment, build } = require('./_sgp_fx')(X, T);
  const b = build(X, moment(FX.nba()));
  const REC = { ...JSON.parse(JSON.stringify(b.saved)), kind: 'pre', bar: T, sport: 'nba', at: Date.now() - 600000 };
  for (const p of ['Jalen Green', 'Draymond Green', 'LaMelo Ball', 'Mikal Bridges', 'Luka Doncic', 'Son Heung-min', 'James Maddison']) REC.pred.player_projections.push({ player: p, team: 'BOS', stats: [] });
  const tatum = REC.pred.player_props.find(t => t.player === 'Jayson Tatum'), spread = REC.pred.team_picks.find(t => /Spread/.test(t.market));
  const GAME = { id: 7, sport: 'nba', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'DAL', name: 'Mavericks' }, dateTime: new Date(Date.now() - 3600e3).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 46 };
  Object.assign(X.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game: GAME, gameAt: Date.now(), data: REC, preds: { pre: REC, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null, livePeriods: null, liveInjuries: [], boxAt: Date.now() });
  const now = Date.now(); let seq = 0;
  const put = list => X.chatLive.set('nba:7', { at: now + (++seq), list: list.map(([t, who, ago]) => ({ t, who, at: now - ago * 1000 })) });
  const wOf = (player, pick = 'over', line = '20.5') => ({ id: 'w' + (++seq), at: REC.at, isProp: true, row: { player, team: 'BOS', market: 'Points', line, pick, projection: 20, range_low: 12, range_high: 28 }, hist: [] });
  const z = (w, list) => { put(list); const r = X.chatNudge(w, 'nba', GAME); return r ? r.z : null; };
  // ============ 1. the chat ============
  check('1. Jalen Green watched: two people on DRAYMOND Green ejected — no move (a namesake)', z(wOf('Jalen Green'), [['Draymond Green ejected AGAIN', 'u1', 20], ['draymond green tossed', 'u2', 30]]) === 0);
  check('…Son Heung-min watched: "3 min of stoppage", "6 min added" about others — no move ("min" is no name of his)', z(wOf('Son Heung-min'), [['Maddison went down injured, 3 min of stoppage already', 'u1', 20], ['stretcher out for Romero now, gonna be 6 min added', 'u2', 30]]) === 0);
  check('…LaMelo Ball watched: "Bridges lost the ball and went down" ×2 — no move (a plain word)', z(wOf('LaMelo Ball'), [['Bridges lost the ball and went down', 'u1', 20], ['bridges lost the ball and went down hard', 'u2', 30]]) === 0);
  const fl = [['Luka picked up his 4th foul guarding Tatum', 'u1', 20], ['Luka with his 4th foul on Tatum', 'u2', 30]];
  const zt = z(wOf('Jayson Tatum'), fl), zl = z(wOf('Luka Doncic'), fl);
  check('…"Luka picked up his 4th foul guarding Tatum" ×2: Luka\'s foul trouble (his Over down) — never Tatum\'s', zt === 0 && zl < 0, [zt, zl]);
  check('…a first name his alone counts: "Luka went down, grabbing his ankle" ×2 lowers Luka\'s Over', z(wOf('Luka Doncic'), [['Luka went down, grabbing his ankle', 'u1', 20], ['luka holding his knee', 'u2', 30]]) < 0);
  for (const [t1, t2, why] of [['Tatum with the ankle breaker', 'tatum ankle breaker lol', 'an ankle breaker'], ['Tatum went down the lane', 'tatum went down hill on him', 'went down the lane'], ['Tatum tossed a lob', 'tatum tossed it up', 'tossed a lob'], ['Tatum has drawn 5 fouls', 'tatum drew 5 fouls already', 'fouls he drew'], ['Tatum hurt them on that switch', 'tatum hurt them again', 'hurt them']])
    check(`…basketball talk is no report: "${why}" ×2 — no move`, z(wOf('Jayson Tatum'), [[t1, 'u1', 20], [t2, 'u2', 30]]) === 0);
  check('…"the second unit" is no bet: "Tatum on the bench with the second unit" ×2 counts as sitting', z(wOf('Jayson Tatum'), [['Tatum on the bench with the second unit', 'u1', 20], ['tatum on the bench with the second unit again', 'u2', 30]]) < 0);
  check('…"will get his ankle looked at, limping" ×2 is a report, not a bet', z(wOf('Jayson Tatum'), [['Tatum will get his ankle looked at, limping', 'u1', 20], ['tatum limping, will get it checked', 'u2', 30]]) < 0);
  check('…two comments with no author Real names are one unknown person — never "2 people"', z(wOf('Jayson Tatum'), [['Tatum rolled his ankle', '', 20], ['tatum limping to the locker room', '', 30]]) === 0);
  // ============ 2. the watcher ============
  {
    const t1h = { market: 'Team Total', team: 'BOS', pick: 'BOS 1H Over 55.5', confidence: 60 };
    const r = X.watchRow(t1h, false, 60.5, 'over');
    check('2. a part of the game in the pick stays: "BOS 1H Over 55.5" at 60.5 → "BOS 1H Over 60.5"', r && r.pick === 'BOS 1H Over 60.5', r);
    check('…"BOS U 116.5" opens the bar on Under', X.watchDefault({ market: 'Team Total', team: 'BOS', pick: 'BOS U 116.5' }, false).dir === 'under');
    const r0 = X.watchRow({ market: 'Handicap', team: 'TOT', pick: 'TOT +1.5' }, false, 0, 'side');
    check('…a handicap at 0 is written "+0" (it is priced)', r0 && /\+0$/.test(r0.pick), r0);
    const card = { ...spread, risk: 'GAME SCRIPT: DAL keeps it close and BOS wins by fewer', risk_clear: 62 };
    const wSame = { id: 'rs', at: REC.at, isProp: false, row: X.watchRow({ ...card, promoted: false }, false, -6.5, 'side'), rk: { risk: card.risk, clear: 62, c: +card.confidence, dir: '-' }, hist: [] };
    const wOther = { ...wSame, id: 'ro', row: X.watchRow(card, false, 3.5, 'side') };
    const Rs = X.watchRisk(wSame, REC, +card.confidence), Ro = X.watchRisk(wOther, REC, 80);
    check('…the risk to BOS −4.5 ("DAL keeps it close") is no risk to BOS +3.5: a line of the other side of 0 takes its own numbers\' risk', !!Rs && /keeps it close/.test(Rs.txt) && Rs.happen === 38 && !!Ro && !/keeps it close/.test(Ro.txt), [Rs, Ro]);
    // watchAdd on a card showing its safer line: the risk's base is the main line's confidence
    X.view.open = true; X.view.tab = 'team'; X.mount(); const ui = X.ui;
    const promo = { ...spread, promoted: true, risk: 'X: y', risk_clear: 62 };
    X.view.wPend = { key: 'k', t: promo, isProp: false, at: REC.at, kind: 'hcp', dir: 'side' }; ui.wl.value = '2.5'; X.watchAdd();
    const st = store['watchl:nba:7'], added = st && st.list[st.list.length - 1];
    check('…watching the safer line of a card: the risk\'s base is the MAIN line\'s confidence (risk_clear goes with it)', !!added && added.rk.c === +spread.confidence && added.rk.dir === '-', added && added.rk);
    // the bar: hidden under ⚙, back after
    X.view.wPend = { key: 'k', t: tatum, isProp: true, at: REC.at, kind: 'ou', dir: 'over' }; ui.wbar.style.display = '';
    X.view.settings = true; X.render();
    const hid = ui.wbar.style.display; X.view.settings = false; X.render();
    check('…the watcher\'s bar hides under ⚙ (what is typed kept) and comes back', hid === 'none' && ui.wbar.style.display === '', [hid, ui.wbar.style.display]);
    X.view.wPend = null; X.render();
    // the chat read only where the watched lines are drawn
    store['watchl:nba:7'] = { at: Date.now(), list: [{ id: 'tw', at: REC.at, isProp: false, row: { market: 'Total Points', team: 'game', pick: 'Over 220.5' }, hist: [] }], gone: [] };
    X.cur.game = { ...GAME, status: 'scheduled', period: 0, dateTime: new Date(Date.now() + 30 * 60e3).toISOString() }; await new Promise(r => setTimeout(r, 5200)); // (before the start, within the hour: only the watcher reads it — 1.55's views read it in play too)
    X.view.tab = 'team'; const a1 = X.chatWanted();
    store['watchl:nba:7'].list.push({ id: 'pw', at: REC.at, isProp: true, row: { player: 'Jayson Tatum', market: 'Points', line: '24.5', pick: 'over' }, hist: [] });
    await new Promise(r => setTimeout(r, 5200));
    X.view.tab = 'props'; const a2 = X.chatWanted(); X.view.tab = 'proj'; const a3 = X.chatWanted(); X.view.tab = 'props'; X.view.find = 'tatum'; const a4 = X.chatWanted(); X.view.find = '';
    check('…the chat is read for a watched PROP on the Props tab — not for a watched team line, on Projections or under a search', a1 === false && a2 === true && a3 === false && a4 === false, [a1, a2, a3, a4]);
    check('…another tab\'s watched line comes in within seconds (storage read again)', X.watchLoad('nba', 7).list.some(w => w.id === 'pw'));
  }
  // ============ 3. the second learner ============
  {
    const st2 = { settings: { minConf: T } }, A = load(has(['watchLearn', 'l2Get', 'cur']), st2, { file: process.env.V154_FILE }), B = load(has(['watchLearn', 'l2Get', 'cur']), st2, { file: process.env.V154_FILE });
    const line = { id: 'L1', isProp: true, row: { player: 'Jayson Tatum', market: 'Points', line: '24.5', pick: 'over' }, done: 'won', c0: 63, c0r: 70, hist: [] };
    st2['watchl:nba:7'] = { at: Date.now(), list: [JSON.parse(JSON.stringify(line))], gone: [] };
    A.watchLearn(JSON.parse(JSON.stringify(line)), 'nba', 7); B.watchLearn(JSON.parse(JSON.stringify(line)), 'nba', 7);
    const F = st2['learn2:nba'] && st2['learn2:nba'].f.watch;
    check('3. a watched line settled in two tabs is counted once', !!F && F.n === 1, F);
    check('…filed under its chance BEFORE the second learner\'s correction (70 → band 7, not 63)', !!F && F.b[7] && F.b[7].n === 1 && !F.b[6], F && F.b);
  }
  {
    // take-back and the final box
    const sw = load([...has(NM), '~ui'], { settings: { minConf: T, open: true } }, { file: process.env.V154_FILE, doc: mkDoc(), fetch: async () => { throw new Error('no-headers'); } });
    const S2 = sw.cur, st3 = {}; void st3;
    const box = pts => [{ playerId: 9, teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum' }, statValues: sv({ pts, min: 30 }) }, ...[2, 3, 4, 5].map(i => ({ playerId: i, teamId: 1, player: { firstName: 'P' + i, lastName: 'Q' + i }, statValues: sv({ pts: 6, min: 25 }) }))];
    Object.assign(S2, { sport: 'nba', key: 'nba:7', gameId: 7, game: { ...GAME }, data: REC, preds: { pre: REC }, phase: 'done', liveBox: box(25), liveTeamBox: null, livePeriods: null, liveInjuries: [], boxAt: Date.now() });
    const W = { id: 'TB', at: REC.at, isProp: true, row: { ...sw.watchRow(tatum, true, 24.5, 'over') }, hist: [], c0: 55, c0r: 55 };
    const ST = sw.watchLoad('nba', 7); ST.list = [W]; sw.watchSave('nba', 7, ST);
    sw.watchesHtml(true); const d1 = sw.watchLoad('nba', 7).list[0].done;
    S2.liveBox = box(22); sw.watchesHtml(true); const d2 = sw.watchLoad('nba', 7).list[0].done;
    check('…in play the line follows the tracker: settled at 25, reopened when Real takes the basket back (22)', d1 === 'won' && !d2, [d1, d2]);
    check('…nothing learnt in play', !sw.l2Get('nba').f.watch);
    S2.game = { ...GAME, status: 'closed', isClosed: true, timeRemainingMinutes: 0, timeRemainingSeconds: 0, period: 4, periodName: 'Final' }; S2.liveBox = box(25); S2.finalBox = null;
    const h1 = strip(sw.watchesHtml(true));
    check('…at the final, before Real\'s final box: provisional, nothing learnt', /provisional/.test(h1) && !sw.l2Get('nba').f.watch, h1.slice(0, 300));
    S2.finalBox = box(25); S2.game = { ...S2.game, isPostProcessed: true }; sw.watchesHtml(true);
    const F2 = sw.l2Get('nba').f.watch;
    check('…Real\'s final box in and its numbers settled: learnt once', !!F2 && F2.n === 1 && F2.w === 1, F2);
  }
  {
    // the walk: a review put back never counts its rarely-miss lines twice
    const st4 = { settings: { minConf: T } }, U = load(has(['updateLearn', 'l2Get', 'getLearn', 'cur']), st4, { file: process.env.V154_FILE });
    const saved = { at: 5, bar: T, sport: 'nba', pred: { team_picks: [{ market: 'Total Points', team: 'game', counts: 'score', pick: 'Under 250.5', confidence: 92 }], player_props: [] } };
    const g = { picks: [{ ref: 'T1', result: 'win', confidence: 92, type: 'team' }] };
    U.updateLearn('nba', 'pre', g, saved, 'pred:nba:9', 1000);
    delete st4['learn:nba']; delete st4['learnbak:nba'];
    const U2 = load(has(['updateLearn', 'l2Get']), st4, { file: process.env.V154_FILE });
    U2.updateLearn('nba', 'pre', g, saved, 'pred:nba:9', 1000);
    const N = st4['learn2:nba'] && st4['learn2:nba'].f.near;
    check('…the daily walk putting a review back never counts its rarely-miss lines in the second learner twice', !!N && N.n === 1, N);
  }
  {
    // a failed read is never written over
    const st5 = { settings: { minConf: T } }; let fail = true, writes = 0, val = { v: 1, f: { watch: { n: 50, s: 3500, w: 35, b: { 7: { n: 50, s: 3500, w: 35 } } } }, chat: { n: 0, bp: 0, bn: 0 } };
    const F5 = load(has(['l2Note', 'l2Get']), st5, { file: process.env.V154_FILE });
    Object.defineProperty(st5, 'learn2:mlb', { get() { if (fail) throw new Error('read refused'); return val; }, set(v) { writes++; val = v; }, enumerable: true, configurable: true });
    F5.l2Note('mlb', 'watch', 70, true);
    fail = false;
    check('…a read Tampermonkey refused: nothing written — the 50 lines kept', writes === 0 && val.f.watch.n === 50, [writes, val.f.watch.n]);
  }
  {
    // the chat's weight at 0 keeps learning
    const st6 = { settings: { minConf: T, open: true }, 'learn2:nba': { v: 1, f: {}, chat: { n: 12, bp: 0, bn: 3 } } };
    const C = load([...has(NM), '~ui'], st6, { file: process.env.V154_FILE, doc: mkDoc(), fetch: async () => { throw new Error('no-headers'); } });
    Object.assign(C.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game: { ...GAME }, data: REC, preds: { pre: REC }, phase: 'done', liveBox: [{ playerId: 9, teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum' }, statValues: sv({ pts: 14, min: 20 }) }, ...[2, 3, 4, 5].map(i => ({ playerId: i, teamId: 1, player: { firstName: 'P' + i, lastName: 'Q' + i }, statValues: sv({ pts: 6, min: 15 }) }))], liveInjuries: [], boxAt: Date.now() });
    C.chatLive.set('nba:7', { at: Date.now(), list: [{ t: 'Tatum rolled his ankle, locker room', who: 'u1', at: Date.now() - 20000 }, { t: 'tatum limping bad', who: 'u2', at: Date.now() - 30000 }] });
    const ST = C.watchLoad('nba', 7); ST.list = [{ id: 'CW', at: REC.at, isProp: true, row: C.watchRow(tatum, true, 24.5, 'over'), hist: [] }]; C.watchSave('nba', 7, ST);
    C.view.tab = 'props'; C.watchesHtml(true);
    const w = C.watchLoad('nba', 7).list[0];
    check('…the chat\'s weight at 0: its move (at weight 1) is still recorded, so the weight can come back', C.l2ChatW('nba') === 0 && Array.isArray(w.nz) && w.nz[1] < w.nz[0], [C.l2ChatW('nba'), w.nz]);
  }
  {
    // the rarely-miss population and its stamp
    const st7 = { settings: { minConf: T } }, R = load(has(['nearSure', 'l2Note', 'updateLearn', 'l2Get']), st7, { file: process.env.V154_FILE });
    for (let i = 0; i < 40; i++) R.l2Note('nfl', 'near', 91, true);
    const p86 = { player: 'Josh Allen', team: 'BUF', market: 'Passing Yards', line: '200.5', pick: 'over', confidence: 86 };
    check('…a line read at 86 is never lifted into "rarely miss" by the record of lines read at 91 (its own band has none)', R.nearSure(p86, true, null, 'nfl') === false);
    check('…a reading keeps its own stamp: the section the same for the life of the reading', R.nearSure(p86, true, null, 'nfl', null, { l2near: { 7: 0, 8: 5, 9: 0 } }) === true && R.nearSure({ ...p86, confidence: 91 }, true, null, 'nfl', null, { l2near: { 7: 0, 8: 0, 9: -3 } }) === false);
    const saved = { at: 6, bar: T, sport: 'nfl', pred: { team_picks: [{ market: 'Moneyline', team: 'BUF', pick: 'BUF', confidence: 92 }, { market: 'Total Points', team: 'game', counts: 'score', pick: 'Under 60.5', confidence: 85 }], player_props: [] } };
    R.updateLearn('nfl', 'pre', { picks: [{ ref: 'T1', result: 'win', confidence: 92, type: 'team' }, { ref: 'T2', result: 'win', confidence: 85, type: 'team' }] }, saved, 'pred:nfl:3', 2000);
    const NB = st7['learn2:nfl'].f.near;
    check('…the record is of the lines the section may take: the 85% total noted, the 92% moneyline (the reading\'s call) not', NB.n === 41 && NB.b[8] && NB.b[8].n === 1 && NB.b[9].n === 40, NB);
  }
  {
    // the time windows
    const st8 = { settings: { minConf: T } }, W = load(has(['winHtml', 'cur', 'l2Get', 'l2Note']), st8, { file: process.env.V154_FILE });
    const recS = { sport: 'soccer', at: 6, pred: { projected_points: { away: 1.4, home: 1.6 }, team_stats: [{ stat: 'Cards', away: 2, home: 2 }], team_picks: [], player_props: [], player_projections: [] }, names: { a: ['AAA'], h: ['HHH'] }, frac: 1, fracRaw: 1, live: null, label: 'AAA @ HHH' };
    const gS = { id: 79, sport: 'soccer', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, period: 2, periodName: '2nd', awayTeamScore: 0, homeTeamScore: 0 };
    const tb = c => [{ teamId: 1, statValues: sv({ yc: c, rc: 0 }) }, { teamId: 2, statValues: sv({ yc: 0, rc: 0 }) }];
    const at = (min, a, h, c = 0) => { Object.assign(W.cur, { sport: 'soccer', key: 'soccer:79', game: { ...gS, timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h }, data: recS, liveBox: [], liveTeamBox: tb(c), livePeriods: [], boxAt: Date.now() }); return W.winHtml(recS); };
    for (let mm = 60; mm <= 72; mm++) at(mm, 0, 0);
    const L8 = st8['learn2:soccer'];
    check('…card windows are never checked (a card shows only in a box read after it came)', !(L8 && L8.f['win:cards']), L8 && L8.f);
    at(73, 0, 0); at(75, 0, 0); at(90, 1, 0);
    const L9 = st8['learn2:soccer'], c9 = L9 && L9.f['win:score'] ? L9.f['win:score'].n : 0;
    // the 73' window: a goal first seen at 90' — its end was never seen: no note either way
    check('…a window whose end the panel didn\'t see is never noted — its goal first seen long after', c9 === 1, L9 && L9.f);
    // the rate factor: a record saying windows at ~25 came in 60%; at a minute left the chance is small
    const st9 = { settings: { minConf: T } }, V = load(has(['winHtml', 'cur', 'l2Note']), st9, { file: process.env.V154_FILE });
    for (let i = 0; i < 60; i++) V.l2Note('soccer', 'win:score', 25, i % 10 < 6);
    const at2 = min => { Object.assign(V.cur, { sport: 'soccer', key: 'soccer:79', game: { ...gS, timeRemainingMinutes: min, timeRemainingSeconds: 0 }, data: recS, liveBox: [], liveTeamBox: tb(0), livePeriods: [], boxAt: Date.now() }); return V.winHtml(recS); };
    const h0 = strip(at2(60)); for (let mm = 61; mm <= 68; mm++) at2(mm); const h9 = strip(at2(69));
    const pc = h => { const m = /a goal (\d+)%/i.exec(h) || /goal[^%]*?(\d+)%/i.exec(h); return m ? +m[1] : null; };
    check('…the correction is a rate fixed at the window\'s start: moved up at its start, and with a minute left near the reading\'s own (never +N points on a chance that has shrunk)', pc(h0) > 25 && pc(h9) != null && pc(h9) <= 6, [pc(h0), pc(h9), h9.slice(0, 200)]);
  }
  done();
})();
