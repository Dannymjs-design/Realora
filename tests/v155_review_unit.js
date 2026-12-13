// 1.55 — the review's findings, one check each (each fails on the build before the fixes — `V155_FILE=<an older copy>` runs them on one).
//   a side's key that is a plain word (WAS, MIN) matched only in capitals; the chat read only while a view that shows it is drawn; one talk
//   a reading (the Live board's rows come from several); "back in the locker room" never talked up; a prediction never talked up; a player's
//   sign never his opponents' side's; one player once; nothing after the final; "need more" only for a line that needs more; the chat's
//   quotes never "odd text" in the problem log.
// Run: node tests/v155_review_unit.js
'use strict';
const { load } = require('./_script');
const SRC = require('fs').readFileSync(process.env.V155_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const done = () => { console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const has = names => names.filter(x => new RegExp(`(?:function |const |let )${x.replace('~', '')}\\b`).test(SRC));
const T = 60;

(async () => {
  if (!/function chatTalk\b/.test(SRC)) { check('1.55 present (chatTalk)', false, 'none'); return done(); }
  const NM = ['chatTalk', 'chatTalkNow', 'chatLean', 'heatHtml', 'chatTalkHtml', 'chatSideTalk', 'chatLive', 'chatWanted', 'cur', 'view', 'settings', 'sorted', 'lmSorted', 'liveOf', 'render', 'mount', 'diagAll',
    'sgpBuild', 'sgpRow', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'fracLeftRaw', 'goalCurve'];
  const store = { settings: { minConf: T, learn: true, open: true } };
  const X = load(has(NM), store, { file: process.env.V155_FILE });
  const { FX, moment, build } = require('./_sgp_fx')(X, T);
  const b = build(X, moment(FX.nba()));
  const REC = { ...JSON.parse(JSON.stringify(b.saved)), kind: 'pre', bar: T, sport: 'nba', at: Date.now() - 600000 };
  REC.names = { a: ['BOS', 'Celtics', 'Boston Celtics'], h: ['DAL', 'Mavericks', 'Dallas Mavericks'] };
  const LIVE = { id: 7, sport: 'nba', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'DAL', name: 'Mavericks' }, dateTime: new Date(Date.now() - 60 * 60e3).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 46 };
  Object.assign(X.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game: LIVE, gameAt: Date.now(), data: REC, preds: { pre: REC, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null, livePeriods: null, liveInjuries: [], boxAt: Date.now() });
  const now = Date.now(); let seq = 0; const put = (list, key = 'nba:7') => X.chatLive.set(key, { at: now + (++seq), list: list.map(([t, who, ago]) => ({ t, who, at: now - ago * 1000 })) });
  const luka = REC.pred.player_props.find(t => t.player === 'Luka Doncic');
  const ml = (side, rec) => rec.pred.team_picks.find(t => t.market === 'Moneyline' && t.team === side) || { market: 'Moneyline', pick: side, team: side, confidence: 66 };

  // 1. a side's key that is a plain word
  {
    const R2 = { ...REC, names: { a: ['MIN', 'Timberwolves', 'Minnesota Timberwolves'], h: ['WAS', 'Wizards', 'Washington Wizards'] } };
    put([['that was a terrible call', 'u1', 30], ['ref was blind', 'u2', 40], ['5 min left in the half', 'u3', 50], ['2 min to go', 'u4', 60]]);
    const sd = X.chatSideTalk(R2);
    check('1. WAS / MIN as words ("that was a terrible call", "5 min left") are no talk about the Wizards or the Timberwolves', !sd.a && !sd.h, sd);
    put([['WAS defense is asleep', 'u1', 30], ['WAS cannot guard anyone', 'u2', 40], ['THAT WAS A TERRIBLE CALL REF', 'u3', 45]]);
    const sd2 = X.chatSideTalk(R2);
    check('…the key in capitals is the side (2 people on WAS) — never in a comment shouted in capitals', sd2.h && sd2.h.people === 2, sd2);
  }
  // 2. the chat read only while what shows it is drawn
  {
    put([['Tatum is cooking', 'u1', 30]]);
    Object.assign(X.view, { open: true, tab: 'team', settings: false, record: false, diag: false, board: false, pick: null, multi: null, slip: false });
    const base = X.chatWanted();
    const over = ['settings', 'record', 'diag', 'board', 'slip'].map(k => { X.view[k] = true; const w = X.chatWanted(); X.view[k] = false; return w; });
    X.view.pick = { day: 'x' }; const wPick = X.chatWanted(); X.view.pick = null;
    const d0 = X.cur.data; X.cur.data = null; X.cur.phase = 'ready'; const wNone = X.chatWanted(); X.cur.data = d0; X.cur.phase = 'done';
    check('2. the chat is read on Team picks of a game in play — never with ⚙, 📈, 🔧, the board, the slip or 🎯 over it, nor with no reading on screen', base === true && over.every(w => !w) && !wPick && !wNone, { base, over, wPick, wNone });
  }
  // 3. one talk a reading
  {
    put([['Tatum is cooking tonight', 'u1', 60], ['tatum on fire', 'u2', 90]]);
    const R3 = { ...REC, at: REC.at + 1000, kind: 'half' };
    let calls = 0; const tatum = REC.pred.player_props.find(t => t.player === 'Jayson Tatum');
    const t0 = Date.now();
    for (let i = 0; i < 40; i++) { const r = i % 2 ? REC : R3; X.heatHtml(tatum, true, r); calls++; }
    const ms = Date.now() - t0, a = X.chatTalkNow(REC), b2 = X.chatTalkNow(R3), a2 = X.chatTalkNow(REC);
    check('3. rows from two readings, one after another: each reading\'s talk worked out once (the same Map back), 40 heat marks in well under a second', a === a2 && a !== b2 && ms < 400, { ms, same: a === a2 });
  }
  // 4. availability isn't play
  {
    put([['Luka is back in the locker room', 'u1', 30], ['luka still not back in, limping earlier', 'u2', 40]]);
    const lk = X.chatTalk(REC, 'nba', LIVE, now).get('Luka Doncic');
    check('4. "back in the locker room" / "not back in" never talk him up: Luka\'s Over reads "against", not "mixed"', lk && lk.up === 0 && X.chatLean(luka, REC) === 'against', [lk, X.chatLean(luka, REC)]);
  }
  // 5. predictions
  {
    put([['Luka gonna have a monster game tonight', 'u1', 30], ['luka about to go off watch', 'u2', 40], ['Luka will have a big game', 'u3', 50]]);
    const lk = X.chatTalk(REC, 'nba', LIVE, now).get('Luka Doncic');
    check('5. predictions ("gonna have a monster game", "will have a big game", "about to go off") are talk about him, never talked up — no lean, no "Chat for"', lk && lk.people === 3 && lk.up === 0 && X.chatLean(luka, REC) == null, lk);
  }
  // 6. a player's sign isn't his opponents' side's
  {
    put([['Celtics up big, Luka limping', 'u1', 30], ['celtics rolling, luka hurt', 'u2', 40]]);
    const sd = X.chatSideTalk(REC);
    check('6. "Celtics up big, Luka limping": 2 people on BOS, with no sign — Luka\'s hurt is his', sd.a && sd.a.people === 2 && !sd.a.signs.length, sd.a);
  }
  // 7. one player once
  {
    const R7 = { ...REC, at: REC.at + 7, pred: { ...REC.pred, player_projections: [{ player: 'Jaren Jackson Jr.', team: 'DAL', stats: [] }], player_props: [{ player: 'Jaren Jackson Jr', team: 'DAL', market: 'Points', line: '18.5', pick: 'over', confidence: 66 }] } };
    put([['Jaren Jackson Jr. is cooking', 'u1', 30], ['jaren jackson jr on fire', 'u2', 40]]);
    const tk = X.chatTalk(R7, 'nba', LIVE, now);
    check('7. "Jaren Jackson Jr." and "Jaren Jackson Jr" are one player: listed once', tk.size === 1, [...tk.keys()]);
  }
  // 8. after the final
  {
    X.chatLive.clear();
    X.cur.game = { ...LIVE, status: 'closed', isClosed: true, awayTeamScore: 110, homeTeamScore: 104 };
    check('8. a finished game\'s Polls tab: nothing about the chat (never "read from an hour before the start")', X.chatTalkHtml(REC) === '', strip(X.chatTalkHtml(REC)));
    X.cur.game = LIVE;
  }
  // 9. need more only for the side that needs more
  {
    put([['nobody', 'u1', 30]]);
    const h = X.chatTalkHtml(REC), sec = (h.split("Need more")[1] || '');
    check('9. "Need more — and nobody\'s talking about them" lists no Under (an Under behind needs fewer)', !/Under /.test(strip(sec)), strip(sec).slice(0, 300));
  }
  // 10. the chat's quotes never "odd text"
  {
    check('10. the chat\'s quotes are marked (cq) and left out of the odd-text check — a comment saying "undefined" never reaches the problem log', /class="why dim cq"/.test(SRC) && (/querySelectorAll\('\.cq'\)/.test(SRC) || (/const WL_OUT = '[^']*\.cq/.test(SRC) && /ui\.body\.querySelectorAll\(WL_OUT\)/.test(SRC)))); // (1.63.9: the scan leaves out WL_OUT — the quotes, Real's line, your ★ marks)
  }
  done();
})().catch(e => { console.log('WRONG crashed:', e && e.stack || e); bad++; done(); });
