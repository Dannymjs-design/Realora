// 1.34 — the review's findings (four lenses, every finding checked by a skeptic), one check each:
//  one animation-frame loop; the board priced at the clock it is re-priced with; an earlier reading's copies and the other side you may
//  hold kept on the board; hits and losses only for lines shown; lines a reading settled while it was made, and closing ones, left off;
//  the last price kept for a moment the tracker can't price; the find box by the chance shown; the switcher; after the final; the counts;
//  the risk "rising" only when it has.
const { load, check, done } = require('./_script');

const NAMES = ['tickLive', 'lbPool', 'lbAt', 'lbLast', 'lbRowHtml', 'sgpChip', 'shownConf', 'predHtml', 'cur', 'view', 'liveOf', 'lbBuild', 'lbHtml', 'boardOn', 'cardCat', 'skim', 'confClass', 'riskUp', 'riskUpHtml', 'gameAtLeft', 'footTop', 'groupHtml', 'lbTick',
  'mount', 'render', '~ui', '~lbLive', '~settings', 'GEN_BADGE', 'propGroup', 'cardsHtml', 'sorted'];
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 44, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener(t, f) { (this.ls = this.ls || []).push([t, f]); }, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
let root0 = null;
const stubDoc = () => { root0 = mkEl(); return { createElement: () => ({ attachShadow: () => root0, remove() {} }), documentElement: { contains: () => false, appendChild() {} } }; };
const S = load(NAMES, { settings: { totalsHigh: false, minConf: 60, auto: true, learn: true, dailyBudget: 3, open: true } }, { doc: stubDoc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });

const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
const WHY = 'PACE & EFFICIENCY: ATA score 1.6 a game. LEC concede 2.1 at home.';
const T = (market, pick, confidence, team = 'game', counts = 'score', more = {}) => ({ market, pick, confidence, team, counts, reason: WHY, against: 'GOALS: they come late.', ...more });
const rec = { at: Date.now() - 20 * 60000, ver: 'test', kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 'Tight game.', winner: { team: 'ATA', win_probability: 52, projected_score: 'ATA 1 - LEC 1' }, projected_points: { away: 1.5, home: 1.0 },
    team_picks: [T('Total Goals', 'Under 3.5', 80, 'game', 'score', { alt_pick: 'Under 4.5', alt_confidence: 90 }), T('LEC Team Total', 'Under 1.5', 78, 'LEC', 'score', { risk: 'XG & COMEBACKS: LEC push late when behind', risk_clear: 70 }),
      T('Total Goals (alt)', 'Over 1.5', 70), T('1st Half Total Goals', 'Under 1.5', 74), T('Asian Handicap', 'LEC +1.5', 72, 'LEC'), T('Total Corners', 'Over 8.5', 66, 'game', 'corners')],
    player_props: [{ player: 'Charles De Ketelaere', market: 'Shots', line: '1.5', pick: 'over', projection: 2.2, confidence: 66, reason: 'r', against: 'a' }, { player: 'Ademola Lookman', market: 'Goals', line: '0.5', pick: 'over', projection: 0.6, confidence: 61, reason: 'r', against: 'a' }],
    player_projections: [], poll_picks: [], key_factors: ['k'], risks: ['r'] },
  gen: { team: [{ gen: 1, market: 'ATA Team Total', team: 'ATA', counts: 'score', pick: 'ATA Over 1.5', projection: 1.5, confidence: 64, alt_pick: 'ATA Over 0.5', alt_confidence: 88, reason: 'From the reading\'s projected score', against: "The panel's own line from the projection: 1.5" },
    { gen: 1, market: 'Total Goals', team: 'game', counts: 'score', pick: 'Under 5.5', projection: 2.5, confidence: 96, reason: 'From the reading\'s projected score', against: 'From the projection: 2.5' },
    { gen: 1, market: 'ATA Team Total', team: 'ATA', counts: 'score', pick: 'ATA Over 2.5', projection: 1.5, confidence: 61, reason: 'From the reading\'s projected score', against: 'From the projection: 1.5' }], props: [] } };
const live = { id: 1, sport: 'soccer', status: 'inprogress', period: 1, timeRemainingMinutes: 9, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 0, periodName: 'H1', awayTeamId: 1, homeTeamId: 2 };
const show = (game, tab = 'team', lm = null, preds = { pre: rec, live: null, half: null, live2: null }, data = rec) => { S.cur.data = data; S.cur.preds = preds; S.cur.game = game; S.cur.sport = 'soccer'; S.cur.phase = 'done'; S.cur.key = 'soccer:1'; S.view.tab = tab; S.view.userTab = true; S.view.lmode = lm; S.view.lbDrop = false; S.view.lbAll.clear(); S.cur.liveBox = []; return S.predHtml(); };
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const saved0 = JSON.stringify(rec);

const half = { ...rec, at: Date.now() - 5 * 60000, kind: 'half', live: { away: 2, home: 0, period: 'H1', clock: '20:00' }, pred: { ...rec.pred, team_picks: [T('LEC Team Total', 'Under 1.5', 83, 'LEC'), T('Total Goals', 'Over 2.5', 77)] }, gen: null };
const P2 = { pre: rec, live: null, half, live2: null };

// ---- one animation-frame loop: a re-draw lbTick starts inside tickLive's frame schedules its own (startTick) — tickLive never adds a second
{
  S.mount(); show(live, 'team', null, P2, half); S.render();
  const pending = []; global.requestAnimationFrame = fn => { pending.push(fn); return pending.length; };
  const lt = { dataset: { s: '600', h: '0', m: '1', t: '1' }, querySelector: () => null };
  const rows = [...S.ui.body.innerHTML.matchAll(/data-li="(\d+)"/g)].filter(m => S.lbLive[+m[1]]).map(m => { const c = { textContent: '', className: '' }; return { dataset: { li: m[1] }, className: 'row lbr e-c', querySelector: () => c }; });
  const qsa0 = S.ui.body.querySelectorAll;
  S.ui.body.querySelectorAll = sel => (sel === '.lbr[data-li]' ? rows : sel === '.lt[data-t="1"]' ? [lt] : []);
  S.lbLive.forEach(x => { if (x) x.pct = 5; }); // (every row read under the bar at the last draw: re-priced now, each crosses it — lbTick re-draws)
  const before = S.ui.body.innerHTML.length; pending.length = 0;
  S.tickLive();
  check('one animation-frame loop: a re-draw lbTick starts inside the frame leaves exactly one frame scheduled, never two (the review: one more loop every re-draw, the panel slower and slower)', pending.length === 1, pending.length);
  S.ui.body.querySelectorAll = qsa0; delete global.requestAnimationFrame; void before;
}

// ---- the board priced at the clock it is re-priced with (lbTick's): its % and the bar from there, the row's live line from Real's numbers
{
  S.cur.data = half; S.cur.preds = P2; S.cur.game = live; S.cur.sport = 'soccer'; S.cur.key = 'soccer:1'; S.cur.liveBox = [];
  const at = S.gameAtLeft(live, 'soccer', 5 * 60), real = S.lbPool(false, null), shown = S.lbPool(false, at);
  const o = x => x.find(y => /Total Goals/.test(y.t.market) && y.t.pick === 'Over 2.5');
  const g0 = S.cur.game; S.cur.game = at; const want = Math.round(S.liveOf(o(shown).t, false, half).p * 100); S.cur.game = g0;
  check('the board\'s % at the clock the panel shows (lbTick\'s) — at 5 minutes more played, Over 2.5\'s chance is that clock\'s, not Real\'s last read\'s', o(shown).pct === want && o(real).pct !== want, { real: o(real).pct, shown: o(shown).pct, want });
  check('…the row keeps Real\'s own numbers for its live line and settling (the shown clock only prices)', o(shown).st.nums && o(shown).st.nums.secs === o(real).st.nums.secs, o(shown).st.nums && o(shown).st.nums.secs);
  check('…lbTick no longer counts a line settled or unpriced only at the shown clock as a crossing (Real\'s next numbers decide)', /if \(!st \|\| st\.done\) continue;/.test(S.lbTick.toString() + (/lbTickNow/.test(S.lbTick.toString()) ? (require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').split('\n  function lbTickNow() {')[1] || '').split('\n  }\n')[0] : ''))); // (1.63.16: lbTick timed — its body is lbTickNow's)
}

// ---- an earlier reading's copy (a score update replaced its slot) stays on the board
{
  const snap = { what: 'live', at: Date.now() - 15 * 60000, live: { away: 0, home: 0, period: 'H1' }, sport: 'soccer', label: 'ATA @ LEC', names, pred: { projected_points: { away: 1.4, home: 1 }, team_picks: [T('Total Cards', 'Over 3.5', 72, 'game', 'cards')], player_props: [] } };
  const upd = { ...half, earlier: [snap] }, h = show(live, 'team', null, { pre: rec, live: null, half: upd, live2: null }, upd);
  check('a pick of a reading replaced in its slot (kept as its "earlier" copy — you may hold it) is on the board', /Total Cards<\/span><b>Over 3\.5<\/b>/.test(h), (text(h).match(/Total Cards.{0,60}/) || ['(none)'])[0]);
}

// ---- the other side, picked earlier — never gone from sight
{
  const h = show(live, 'team', null, P2, half);
  // (1.42 — the user: no "other side" section on Live; the pre-game reading's own cards stay a tap on Pre-game away)
  // (1.84.24, the owner's decision of Dec 25 2026 — "One line everywhere": a total has one line a side, the tile's, and the list has a card of
  //  each; an Under stands beside the reading's Over only as that line, never as the earlier reading's pick)
  const und = S.lbBuild(false).show.filter(x => /^Total Goals$/.test(x.t.market) && /^Under/.test(String(x.t.promoted ? x.t.alt_pick : x.t.pick)));
  check('a pick a newer reading went against (the pre-game Under 4.5 / Under 3.5, the 2-0 reading took Over 2.5) is not on the Live list as one (1.42: no "other side" section): an Under there is the total\'s own line, the one the tile names', !/The other side, picked earlier/.test(h) && und.length <= 1 && und.every(x => x.nl), (text(h).match(/The other side.{0,160}/) || ['(none)'])[0]);
}

// ---- hits and losses: only lines someone was shown
{
  S.lbSeen && S.lbSeen.clear && S.lbSeen.clear();
  const B = (show(live), S.lbBuild(false));
  check('the Hit strip lists lines that were shown — a reading\'s pick at the bar, or the board\'s line — never a line of the question no one was shown (ATA Over 0.5, the reading\'s own safer line, 88%, behind its main line on no card)', B.hit.some(x => /Over 1\.5/.test(x.t.pick)) && !B.hit.some(x => x.gen && x.alt && /Over 0\.5/.test(x.t.alt_pick || '')), B.hit.map(x => `${x.gen ? 'gen ' : ''}${x.t.promoted ? x.t.alt_pick : x.t.pick}`));
}

// ---- lines the score settled while their reading was made, and closing ones, are left off the board
{
  const rs = { ...half, at: Date.now() - 60000, pred: { ...half.pred, team_picks: [T('Total Goals', 'Over 1.5', 81, 'game', 'score', { read_settled: 'won' }), T('2nd Half Total Goals', 'Over 0.5', 82, 'game', 'score', { closing: true }), T('LEC Team Total', 'Under 1.5', 83, 'LEC')] } };
  const h = show(live, 'team', null, { pre: null, live: null, half: rs, live2: null }, rs);
  check('a line the score settled while its reading was made (read_settled) is no hit and doesn\'t set the question\'s side; a closing pick (a part nearly over when read) is no row — as sorted() keeps both off', !/Over 1\.5/.test(h.split('Dropped')[0]) && !/2nd Half Total Goals/.test(h), (text(h).match(/Hit · .{0,80}/) || ['(no hits)'])[0]);
}

// ---- a moment the tracker can't price: the last price, not "as read"
{
  const hL = { ...half, frac: 0.75, fracRaw: 0.75 }, P3 = { pre: rec, live: null, half: hL, live2: null }; // (a reading made in the 23rd minute)
  const lec = g => { show(g, 'team', null, P3, hL); return S.lbPool(false, null).find(x => /LEC Team Total/.test(x.t.market)); };
  S.lbLast.clear(); const fresh = lec(live); // (never priced in this tab, the game at 9' — before the reading's moment: as read)
  const before = lec({ ...live, timeRemainingMinutes: 30 }), after = lec(live); // (priced at 30'; then a read showing 9' again)
  check('a line never priced shows as read; one priced before that the tracker can\'t price for a moment (the game showing an earlier moment than its reading) keeps its last price — never back to its as-read %', fresh.asRead && fresh.pct === 83 && !!before && !before.asRead && !!after && !after.asRead && after.pct === before.pct && before.pct !== 83, { fresh: fresh.pct, before: before && before.pct, after: after && after.pct, asRead: after && after.asRead });
}

// ---- the find box on the board by the chance shown
{
  S.view.find = '70%'; const h = show(live, 'team', null, P2, half); S.view.find = '';
  const pcts = [...h.matchAll(/lpct g-\w+[^>]*>(\d+)%/g)].map(m => +m[1]);
  check('the find box\'s 70%+ on the board keeps the lines whose chance NOW is 70%+ (the % the row shows), not their as-read %', pcts.length > 0 && pcts.every(p => p >= 70), pcts);
}

// ---- the switcher
{
  const swOf = h => (h.match(/<span class="sw">[\s\S]*?<\/span>(?:<button class="rdi[^"]*"[^>]*>[^<]*<\/button>)?(?:<span class="sw rds">[\s\S]*?<\/span>)?/) || [''])[0].replace(/ title="[^"]*"/g, '');
  const pre = swOf(show(live, 'team', 'pre', P2, rec));
  check('Pre-game lit over the pre-game reading\'s cards only (Pre-game · Live)', /data-lm="pre" class="on">Pre-game/.test(pre) && /data-lm="live" class="">Live</.test(pre), pre);
  const inG = swOf(show(live, 'team', 'pre', P2, half));
  check('…an in-game reading\'s cards on screen (from Results, after the final): Pre-game and Live, the readings behind ≡ opened with that one lit — never "Pre-game" lit over them (1.42)', /class="sw rds">[\s\S]*data-which="half" data-lm="slot" class="on">/.test(inG) && /data-which="pre" data-lm="pre" class="">Pre-game/.test(inG) && /data-lm="live" class="">Live</.test(inG) && /class="rdi on" data-act="slotsTog"/.test(inG), inG);
  S.settings.liveBoard = false; const off = swOf(show(live, 'team', null, P2, half)); S.settings.liveBoard = true;
  check('…⚙\'s board off: the newest reading\'s cards, the readings behind ≡ opened with it lit, Live a tap away (1.42)', /data-which="pre" data-lm="pre" class="">Pre-game/.test(off) && /data-which="half" data-lm="slot" class="on">/.test(off) && /data-lm="live"[^>]*>Live</.test(off), off);
  check('…an update saved while you look at the Pre-game cards leaves them on screen (run() keeps view.which while you chose Pre-game)', /if \(view\.lmode !== 'pre'\) view\.which = kind;/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')));
}

// ---- after the final
{
  const fin = { ...live, status: 'final', period: 2, timeRemainingMinutes: 0, timeRemainingSeconds: 0, periodName: 'FT' };
  const cards = show(fin, 'team', null, P2, half), board = show(fin, 'team', 'live', P2, half);
  check('after the final an in-game reading opens as its cards with their Final lines (no empty "re-priced as the game runs" board)', !/lbhead/.test(cards) && /Final:/.test(cards) && !/re-priced as the game runs/.test(cards));
  check('…the board a tap on Live away says it is the final, never "No line is at your bar right now"', /Final · every reading's picks, as they ended/.test(board) && !/right now/.test(board) && !/re-priced as the game runs/.test(board), (text(board).match(/Final · .{0,80}/) || [''])[0]);
}

// ---- the counts: what each view draws
{
  const b = show(live, 'team', null, P2, half), nb = S.lbBuild(true).show.length;
  check('the Props tab\'s count on the board is the board\'s prop lines at your bar', new RegExp(`>Props \\(${nb}\\)<`).test(b), (b.match(/>Props \([^)]*\)</) || [''])[0]);
  const c = show(null, 'team', null, { pre: rec, live: null, half: null, live2: null }, rec);
  check('…on the cards, Claude\'s props and the lines from the reading\'s numbers together (merged since 1.34)', />Props \(2\)</.test(c), (c.match(/>Props \([^)]*\)</) || [''])[0]);
}

// ---- the risk "rising" only when it has
{
  const t = { ...rec.pred.team_picks[1], risk: 'XG & COMEBACKS: LEC push late', risk_clear: 40, confidence: 78 };
  const st = { done: null, p: 0.78 }; S.cur.game = live;
  check('a risk read at 40% that hasn\'t moved is no "Risk rising" (the review: it said so all game)', !S.riskUp(t, st));
  check('…one that has fallen 8+ points since is', !!S.riskUp(t, { done: null, p: 0.55 }));
}
done();
