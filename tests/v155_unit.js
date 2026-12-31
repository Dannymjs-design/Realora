// 1.55 — the chat on the Polls tab, the chat's heat on players and lines, a filter by where it leans (the user's batch, items 17, 20, 23).
//   §1 chatTalk: the players the chat names (whole name, or a last name that isn't a plain word), by people, talked up / down; bets,
//      predictions and hype left out; only the last 15 minutes
//   §2 chatLean on a prop's line (for / against / mixed) by its side; heatHtml (2+ people, its title the key points; a side's heat on its
//      team lines)
//   §3 the Polls tab: "What the chat is talking about", "Doing well for their lines", "Need more — and nobody's talking about them"
//   §4 the find box: "chat+" / "chat-" / "chat~" and their chips on Props; nothing else filtered by it
//   §5 the rules: the chat read only while wanted (the Polls tab, Team picks / Props in play), moves no number, nothing to Claude or Edge
// Run: node tests/v155_unit.js   (V155_FILE=<an older copy> runs it on one)
'use strict';
const { load } = require('./_script');
const SRC = require('fs').readFileSync(process.env.V155_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const done = () => { console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const has = names => names.filter(x => new RegExp(`(?:function |const |let )${x.replace('~', '')}\\b`).test(SRC));
const T = 60;

(async () => {
  if (!/function chatTalk\b/.test(SRC)) { check('1.55 present (chatTalk)', false, 'none'); return done(); }
  const NM = ['chatTalk', 'chatTalkNow', 'chatLean', 'heatHtml', 'chatTalkHtml', 'chatAbout', 'chatLive', 'chatWanted', 'findQuery', 'findChipsHtml', 'cur', 'view', 'settings', 'predHtml', 'sorted', 'lmSorted', 'liveOf',
    'sgpBuild', 'sgpRow', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'fracLeftRaw', 'goalCurve'];
  const store = { settings: { minConf: T, learn: true, open: true } };
  const X = load(has(NM), store, { file: process.env.V155_FILE });
  const { FX, moment, build } = require('./_sgp_fx')(X, T);
  const m = moment(FX.nba()), b = build(X, m);
  const REC = { ...JSON.parse(JSON.stringify(b.saved)), kind: 'pre', bar: T, sport: 'nba', at: Date.now() - 600000 };
  REC.names = { a: ['BOS', 'Celtics', 'Boston Celtics'], h: ['DAL', 'Mavericks', 'Dallas Mavericks'] };
  const GAME = { id: 7, sport: 'nba', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'DAL', name: 'Mavericks' }, dateTime: new Date(Date.now() + 30 * 60e3).toISOString() };
  Object.assign(X.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game: GAME, gameAt: Date.now(), data: REC, preds: { pre: REC, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null, livePeriods: null, liveInjuries: [], boxAt: Date.now() });
  const now = Date.now(); let seq = 0; const put = list => X.chatLive.set('nba:7', { at: now + (++seq), list: list.map(([t, who, ago]) => ({ t, who, at: now - ago * 1000 })) });
  const tatum = REC.pred.player_props.find(t => t.player === 'Jayson Tatum'), luka = REC.pred.player_props.find(t => t.player === 'Luka Doncic');
  // ============ 1. chatTalk ============
  {
    put([['Tatum is cooking tonight', 'u1', 60], ['tatum on fire', 'u2', 90], ['Luka went down, grabbing his ankle', 'u3', 120], ['luka limping to the locker room', 'u4', 150], ['Tatum over 24.5 lock', 'u5', 30], ['gonna be a blowout, celtics by 20', 'u6', 40], ['Celtics defense is lights out', 'u7', 50], ['celtics look tired', 'u8', 55], ['Tatum was hot in the 1st', 'u9', 20 * 60]]);
    const talk = X.chatTalk(REC, 'nba', GAME, now), tt = talk.get('Jayson Tatum'), lk = talk.get('Luka Doncic');
    check('1. the chat\'s talk by player: Tatum talked up by 2 people (a bet and a comment 20 minutes old left out), Luka talked down by 2 (hurt)', !!tt && tt.people === 2 && tt.up === 2 && !tt.down && !!lk && lk.people === 2 && lk.down === 2 && lk.signs.includes('hurt'), [tt, lk]);
    put([['Kevin Love with the board', 'u1', 30], ['I love this game', 'u2', 40], ['love the energy', 'u3', 50]]);
    const t2 = X.chatTalk({ ...REC, pred: { ...REC.pred, player_projections: [{ player: 'Kevin Love', team: 'BOS', stats: [] }] } }, 'nba', GAME, now);
    check('…a last name that is a plain word ("Love") counts only by his whole name: 1 comment, never "I love this game"', !!t2.get('Kevin Love') && t2.get('Kevin Love').n === 1, t2.get('Kevin Love'));
  }
  // ============ 2. lean and heat ============
  {
    put([['Tatum is cooking tonight', 'u1', 60], ['tatum on fire', 'u2', 90], ['Luka went down, grabbing his ankle', 'u3', 120], ['luka limping to the locker room', 'u4', 150], ['Celtics defense is lights out', 'u7', 50], ['celtics look tired', 'u8', 55], ['Boston is rolling', 'u9', 70]]);
    X.cur.game = { ...GAME, status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 46 };
    const under = { ...tatum, pick: 'under' };
    check('2. the chat\'s lean on a line: Tatum Over talked up → "for", his Under → "against"; Luka\'s Over with him hurt → "against"', X.chatLean(tatum, REC) === 'for' && X.chatLean(under, REC) === 'against' && X.chatLean(luka, REC) === 'against', [X.chatLean(tatum, REC), X.chatLean(under, REC), X.chatLean(luka, REC)]);
    put([['Tatum is cooking tonight', 'u1', 60], ['tatum hurt? limping', 'u2', 90]]);
    check('…talked up and down by different people → "mixed"; one person → none', X.chatLean(tatum, REC) === 'mixed' && (put([['Tatum is cooking', 'u1', 60]]), X.chatLean(tatum, REC) == null));
    put([['Tatum is cooking tonight', 'u1', 60], ['tatum on fire', 'u2', 90], ['Celtics defense is lights out', 'u7', 50], ['celtics look tired', 'u8', 55], ['Boston is rolling', 'u9', 70]]);
    const h = X.heatHtml(tatum, true, REC), hm = /title="([^"]+)"/.exec(h);
    check('…the heat mark: a dot on Tatum\'s card, its title the key points — 2 people, talked up, the quotes, "it moves no number"', /class="heat h-for"/.test(h) && !!hm && /2 people on Jayson Tatum/.test(hm[1]) && /cooking/.test(hm[1]) && /moves no number/.test(hm[1]), h);
    check('…none on a player nobody named', X.heatHtml(luka, true, REC) === '');
    const ml = REC.pred.team_picks.find(t => t.market === 'Moneyline' && t.team === 'BOS');
    const hs = X.heatHtml(ml, false, REC);
    check('…a side the chat is on (3 people on the Celtics / Boston): the heat on its team lines', /class="heat"/.test(hs) && /3 people on BOS/.test(hs), hs);
  }
  // ============ 3. the Polls tab ============
  {
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
    X.cur.liveBox = [{ playerId: 9, teamId: 1, player: { firstName: 'Jayson', lastName: 'Tatum' }, statValues: sv({ pts: 22, min: 20 }) }, { playerId: 8, teamId: 2, player: { firstName: 'Luka', lastName: 'Doncic' }, statValues: sv({ ast: 1, pts: 8, min: 18 }) }, ...[2, 3, 4].map(i => ({ playerId: i, teamId: 1, player: { firstName: 'P' + i, lastName: 'Q' + i }, statValues: sv({ pts: 4, min: 15 }) }))];
    put([['Tatum is cooking tonight', 'u1', 60], ['tatum on fire', 'u2', 90]]);
    X.view.tab = 'polls'; X.view.userTab = true; X.view.lmode = 'pre';
    const ph = X.predHtml(), pt = strip(ph);
    check('3. the Polls tab opens on "What the chat is talking about": Tatum, 2 people, talked up, one of his lines and how it is going, a quote', /What the chat is talking about/.test(pt) && /Jayson Tatum · 2 people · [^—]*talked up — [A-Z][^“]* (Over|Under) [\d.]+/.test(pt) && /“Tatum is cooking tonight”/.test(pt) && !odd(ph), pt.slice(0, 600));
    const wellTxt = (pt.match(/Doing well for their lines([^]*?)(Need more|No polls|$)/) || ['', ''])[1];
    check('…"Doing well for their lines": Tatum by his Points Over 24.5 (22 by the half) — one row a player', /Jayson Tatum Points Over 24\.5/.test(wellTxt) && (wellTxt.match(/Jayson Tatum/g) || []).length === 1, wellTxt);
    check('…"Need more — and nobody\'s talking about them": Luka\'s assists (1 so far), nobody in the chat on him', /Need more — and nobody's talking about them[^]*Luka Doncic Assists Over 6\.5/.test(pt), pt.slice(-600));
    X.chatLive.delete('nba:7');
    check('…before the chat is read: it says it is reading it', /Reading the game's chat/.test(strip(X.predHtml())));
  }
  // ============ 4. the filter ============
  {
    put([['Tatum is cooking tonight', 'u1', 60], ['tatum on fire', 'u2', 90], ['Luka went down, grabbing his ankle', 'u3', 120], ['luka limping to the locker room', 'u4', 150]]);
    const Q = X.findQuery('chat+'), Q2 = X.findQuery('tatum chat-');
    check('4. "chat+" / "chat-" / "chat~" in the find box: the chat\'s lean, the other words as before', Q.chat === 'for' && !Q.words.length && Q2.chat === 'against' && Q2.words.includes('tatum') && X.findQuery('chat~').chat === 'mixed', [Q, Q2]);
    X.view.tab = 'props'; X.view.find = 'chat+'; X.settings.lines = 'main';
    const hp = strip(X.predHtml());
    check('…on Props, "chat+": Tatum\'s Over (talked up) only — never Luka\'s (talked down)', /Jayson Tatum/.test(hp) && !/Luka Doncic Assists/.test(hp.replace(/What the chat[^]*$/, '')), hp.slice(0, 500));
    X.view.find = 'chat-';
    const hn = strip(X.predHtml());
    check('…"chat-": Luka\'s Over (talked down) and Tatum\'s Unders (talked up) — never Tatum\'s Overs', /Luka Doncic (?:in the game )?Assists Over/.test(hn) /* (1.96.0: where he is, beside his name) */ && !/Jayson Tatum [^%]*Over \d/.test(hn.replace(/Main risk[^]*?(?=Jayson|Luka|$)/g, '')), hn.slice(0, 700));
    X.view.find = '';
    const chips = X.findChipsHtml();
    check('…its chips on Props: "Chat for" and "Chat against" (only those the rows have), data-q "chat+" / "chat-"', /data-q="chat\+" data-g="chat"[^>]*>Chat for</.test(chips) && /data-q="chat-" data-g="chat"[^>]*>Chat against</.test(chips) && !/Chat mixed/.test(chips), chips.match(/<button[^>]*data-g="chat"[^>]*>[^<]*/g));
    X.chatLive.delete('nba:7');
    check('…no chat: no chat chips', !/data-g="chat"/.test(X.findChipsHtml()));
  }
  // ============ 5. the rules ============
  {
    X.view.open = true; X.view.tab = 'polls'; X.cur.game = { ...GAME, status: 'scheduled', dateTime: new Date(Date.now() + 30 * 60e3).toISOString() };
    check('5. the chat is read while the Polls tab is on screen (within the hour of the start)', X.chatWanted() === true);
    X.view.tab = 'team';
    check('…not for Team picks before the game', X.chatWanted() === false);
    X.cur.game = { ...GAME, status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 46 };
    check('…Team picks / Props of a game in play: read (the heat and the filter need it)', X.chatWanted() === true);
    X.view.tab = 'proj';
    check('…the Projections tab: not read', X.chatWanted() === false);
    const mod = (SRC.match(/\/\* 1\.55 — what the chat is talking about[^]*?\/\* --- the Live board --- \*\//) || [''])[0];
    check('…it moves no number: no confidence, projection or line written in the 1.55 module; nothing to Claude or Edge', !!mod && !/\.confidence\s*=|\.projection\s*=|\.line\s*=|edgeSend|callClaude|askClaude|gs\(/.test(mod));
  }
  done();
})();
