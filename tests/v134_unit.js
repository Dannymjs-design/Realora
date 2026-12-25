// 1.34 — the cards rebuilt (the user's list after 1.32: asks 3, 17, 10, 12, 18, 11, 14):
//   3  a game that has started has two views: Pre-game (the pre-game reading's cards, as read) and Live — one board for the whole game,
//      every reading's lines and the ones worked out from their numbers, one line a question, each with its chance NOW (re-priced as the
//      game runs, coloured by its grade); under the bar a line leaves and the next line of that question at the bar takes its place; hits
//      shrink to a strip; dropped lines fold away. Display only: nothing saved, graded or learned changes.
//  17  the lines worked out from a reading's numbers are cards among Claude's, with no "panel's line" label anywhere
//  10  the cards in groups: who wins, the score (goals / points / runs), parts of the game, team numbers; props by their stat
//  12  each card's text colour-coded for a skim: the reading's name, the sides' keys, numbers; a sentence a line; Why / Against labels
//  18  the main risk on top of the card when it's rising (the chance it doesn't happen fell 8+ points since the pick was made, or is under half)
//  11  the buttons on top of the panel (footTop)
//  14  no "working" line over the picks while an automatic update runs — a small chip instead (the browser test, cards.js)
const { load, check, done } = require('./_script');

const NAMES = ['onClick', 'predHtml', 'cur', 'view', 'liveOf', 'lbBuild', 'lbHtml', 'boardOn', 'cardCat', 'skim', 'confClass', 'riskUp', 'riskUpHtml', 'gameAtLeft', 'footTop', 'groupHtml', 'lbTick',
  'mount', 'render', '~ui', '~lbLive', '~settings', 'GEN_BADGE', 'propGroup', 'cardsHtml', 'sorted'];
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 44, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener(t, f) { (this.ls = this.ls || []).push([t, f]); }, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
let root0 = null;
const stubDoc = () => { root0 = mkEl(); return { createElement: () => ({ attachShadow: () => root0, remove() {} }), documentElement: { contains: () => false, appendChild() {} } }; };
const S = load(NAMES, { settings: { totalsHigh: false, minConf: 60, auto: true, learn: true, dailyBudget: 3, open: true } }, { doc: stubDoc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)), noSoc: 1 /* (the board's rules, on a soccer game made with the older numbers) */ });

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

// ---- 17 + 10: the Pre-game view — Claude's cards and the lines from the reading's numbers as one list, in groups, no label
const pre = show(null), cards = pre.split('<div class="row').slice(1).filter(r => !/class="rk"/.test(r.split('<div class="pick">')[0]));
check('17: no "panel\'s line" label, nor "the panel\'s own lines" heading, anywhere on the Team picks tab — and the label constant is empty', !/panel's line|panel's own line|panel&#39;s/i.test(pre) && S.GEN_BADGE === '', (pre.match(/.{40}panel.{40}/) || [''])[0]);
const genCards = cards.filter(r => /data-gen="1"/.test(r));
check('…the lines worked out from the reading\'s numbers are cards among Claude\'s (ATA Over 1.5 and 2.5 shown, Under 5.5 too) — a data hook only, no visible mark', genCards.length === 3 && genCards.some(r => /ATA Team Total/.test(r)) && genCards.some(r => /Under 5\.5/.test(r)), genCards.length);
if (/function dataRisk\(/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8'))) check('…and their fold is a main risk from their own numbers (1.52, item 9 — "where it comes from" is gone), never "the panel\'s own line"', genCards.every(r => /<b>Main risk<\/b>/.test(r) && /PROJECTION|TEAM NUMBERS/.test(r) && !/Where it comes from|panel's own line/.test(r)), (genCards[0] || '').slice(0, 300));
else check('…and their fold says where they come from in plain words (a reading saved before 1.34 that called it "the panel\'s own line" reads "From the projection")', genCards.every(r => /Where it comes from/.test(r) && /From the projection:/.test(r)), (genCards[0] || '').slice(0, 200));
const heads = [...pre.matchAll(/<div class="cat"[^>]*><span><span class="cv"><\/span>([^<]*)<\/span><span class="dim"><span class="ch"><\/span>(\d+)<\/span><\/div>/g /* (1.58.5: a heading that folds) */)].map(m => `${m[1]} ${m[2]}`);
check('10: the cards are grouped, each with its count (1.39: the same call under its strongest card — Under 3.5 and LEC\'s total fold under Under 5.5; the 1st half\'s Under is its own, in Halves — it never goes with LEC\'s whole-game total — and LEC +1.5, which pulls against LEC\'s own Under, folds under it, so Who wins has no card of its own here: every pick in a fold fits every other, the second review)', heads.join(' | ') === 'Goals 2 | Halves 1 | Team numbers 1', heads.join(' | '));
const goals = pre.split('<span class="cv"></span>Goals</span>')[1].split('<div class="catg')[0], confs = [...goals.matchAll(/<span class="conf [^"]*">(\d+)%<\/span>/g)].map(m => +m[1]);
const folds = [...goals.matchAll(/<b>Same call<\/b> · (\d+) more/g)].map(m => +m[1]);
check('…the strongest first within a group, Claude\'s and the reading\'s numbers\' lines mixed by their chance — each head, then the cards folded under it, strongest first (1.51 put Under 5.5 96% in "Rarely miss"; 1.69.0 has no such section — the user, Dec 17 2026: "i think rarely miss section needs to be removed", "In the lists, not legs" — so Under 5.5 96% heads Goals with Under 3.5 and LEC\'s total folded under it, as 1.39 had it; Over 1.5 70% with ATA\'s two)', confs.join() === '96,80,78,70,64,61' && folds.join() === '2,2' && !/Rarely miss/.test(pre), `${confs.join()} · folds ${folds.join()}`);
// (1.70.7 F5: a spread, run line or puck line of the whole game has its own group, "Spread" — they sat under "Who wins")
check('…cardCat sorts every sport\'s markets: a moneyline / double chance → who wins; a spread / handicap / run line / puck line → Spread; totals → the sport\'s unit; halves, quarters, periods, innings → parts; corners, shots → team numbers', [
  [{ market: 'Spread', pick: 'BOS -2.5' }, 'nba', 'spread'], [{ market: 'Moneyline', pick: 'BOS' }, 'nba', 'win'], [{ market: 'Total Points', pick: 'Over 214.5' }, 'nba', 'total'], [{ market: '1st Quarter Spread', pick: 'BOS -1.5' }, 'nba', 'part'],
  [{ market: 'Run Line', pick: 'NYY -1.5' }, 'mlb', 'spread'], [{ market: 'First 5 Innings Total', pick: 'Under 4.5' }, 'mlb', 'part'], [{ market: 'Total Runs', pick: 'Over 8.5' }, 'mlb', 'total'],
  [{ market: 'Puck Line', pick: 'TOR +1.5' }, 'nhl', 'spread'], [{ market: '2nd Period Total Goals', pick: 'Over 1.5' }, 'nhl', 'part'], [{ market: 'Total Shots on Goal', pick: 'Over 58.5', counts: 'shots on goal' }, 'nhl', 'count'],
  [{ market: 'Rest of the game — Total Goals', pick: 'Under 1.5' }, 'soccer', 'total'], [{ market: 'Double Chance', pick: 'ATA or Draw' }, 'soccer', 'win'], [{ market: 'Total Corners', pick: 'Over 8.5', counts: 'corners' }, 'soccer', 'count']]
  .every(([t, sp, k]) => S.cardCat(t, false, sp).k === k), [['Total Points', 'nba'], ['Total Goals', 'nhl'], ['Total Runs', 'mlb']].map(([m, sp]) => S.cardCat({ market: m, pick: 'Over 1.5' }, false, sp).name).join(', '));
check('…props by their stat, the stats listed most first ("Shots", "Goals")', S.cardCat({ market: 'Player Points (own line)' }, true, 'nba').name === 'Points' && S.propGroup('Total Shots') === 'Shots' && /<span class="cv"><\/span>(Shots|Goals)<\/span>/.test(show(null, 'props')), S.cardCat({ market: 'Player Points (own line)' }, true, 'nba').name);
check('…one group: no heading at all', !/class="cat"/.test(S.groupHtml([{ t: { market: 'Total Goals', pick: 'Over 1.5' } }], false, 'soccer', () => '<div class="row"></div>')));

// ---- 12: the card's words, colour-coded for a skim
const why = cards.find(r => /<span class="dim">LEC Team Total/.test(r)) || ''; // (1.39 review: by its own label — a fold's button lists the keys of the cards in it)
check('12: "Why" is labelled; the reading\'s name in its own colour, the sides\' keys bold, numbers in the numbers\' colour; each sentence its own line', /<div class="why"><span class="wl">Why<\/span> /.test(why) && /<span class="sr">PACE &amp; EFFICIENCY<\/span>/.test(why) && /<b class="sk">ATA<\/b>/.test(why) && /<b class="sk">LEC<\/b>/.test(why) && /<b class="sn">1\.6<\/b>/.test(why) && (why.match(/class="ss"/g) || []).length === 2, (why.match(/<div class="why">.{0,400}/) || [''])[0]);
check('…"Against" too, in its own label', /<div class="why against"><span class="al">Against<\/span> (<span class="tn tr">)?<span class="sr">GOALS<\/span>/.test(pre) || !/class="why against"/.test(pre), (pre.match(/<div class="why against">.{0,120}/) || ['(no Against line: these picks carry no risk)'])[0]);
const bad = S.skim('FORM: <img src=x onerror=alert(1)> ATA "scores" & 2+ a game', rec);
check('…everything escaped, piece by piece (a tag in Claude\'s words stays text)', !/<img/.test(bad) && /&lt;img/.test(bad) && /&amp;/.test(bad) && /&quot;scores&quot;|&#34;scores&#34;|"scores"/.test(bad), bad);
check('…a plain sentence stays one line, a reading\'s name only before a colon, a word in capitals inside a sentence is no reading', !/class="ss"/.test(S.skim('Both teams press high', rec)) && !/class="sr"/.test(S.skim('They play NOT at home', rec)), S.skim('They play NOT at home', rec));

// ---- 3: the Live board
const now = show(live);
check('3: a game that has started: Pre-game / Live, Live on by default while it is on', /<button data-which="pre" data-lm="pre" class="">Pre-game<\/button><button data-which="pre" data-lm="live" class="on"[^>]*>Live<\/button>/.test(now.replace(/ title="[^"]*"/g, '')), (now.match(/<span class="sw">.{0,300}/) || [''])[0]);
const lb = [...now.matchAll(/<div class="row lbr e-(\w)" data-fl="([^"]*)" data-li="(\d+)">[\s\S]*?<span class="conf lpct (g-\w)( asr)?"[^>]*>(\d+)%<\/span>/g)].map(m => ({ edge: m[1], q: m[2], li: +m[3], cls: m[4], asr: !!m[5], pct: +m[6] }));
check('…the board: one line a question, each with its chance NOW in its grade\'s colour (the edge too) — and every one at the bar (60%+)', lb.length >= 3 && lb.every(x => x.pct >= 60 && x.cls === S.confClass(x.pct) && `g-${x.edge}` === x.cls) && new Set(lb.map(x => x.q)).size === lb.length, lb.map(x => `${x.pct}${x.asr ? '(as read)' : ''}`).join(' '));
const L = S.lbLive, lec = L.find(x => x && /LEC Team Total/.test(x.t.market));
check('…the chance is the tracker\'s, anchored as 1.21\'s live % (LEC Team Total Under 1.5: read 78%, now what liveOf says)', lec && lec.pct === Math.round(S.liveOf(rec.pred.team_picks[1], false, rec).p * 100) && /title="Its chance now \(read at 78%\)/.test(now), lec && lec.pct); // (1.42: what it was read at in the chance's title — the card as Pre-game's
check('…ordered by the chance now within its group', (() => { const cut = (o, c) => { for (let i = o.indexOf(c); i >= 0; i = o.indexOf(c)) { const re = /<\/?div\b/g; re.lastIndex = i; let n = 0, m, end = o.length; while ((m = re.exec(o))) { n += m[0] === '<div' ? 1 : -1; if (!n) { end = m.index + 6; break; } } o = o.slice(0, i) + o.slice(end); } return o; }, g = cut(now, '<div class="sfd') /* (1.84.45: the lines folded under a card — "Same call" — stand with it: the total's other call is a card too, so there is one here) */.split('<div class="cat" ').slice(1).map(x => [...x.matchAll(/lpct g-\w+[^>]*>(\d+)%/g)].map(m => +m[1])); return g.every(a => a.join() === [...a].sort((x, y) => y - x).join()); })());
check('…under the bar a line leaves and the next line of the question at the bar takes its place: Under 3.5 (80% read, ~45% at 2-0) → its safer line Under 4.5 (90% read)', !/>Under 3\.5<\/b>[\s\S]{0,80}lpct/.test(now) && /Total Goals · safer line<\/span><b>Under 4\.5<\/b>/.test(now) /* (1.70.7 F36: "· alt" → "· safer line", one word on screen) */, (now.match(/Total Goals[^<]*<\/span><b>[^<]*/g) || []).join(' | '));
check('…one line a question: Under 5.5 (from the reading\'s numbers, 96% read) is the same question as Under 3.5 / 4.5, so it waits behind them', !/<b>Under 5\.5<\/b>/.test(now));
S.settings.minConf = 55; const now55 = show(live); S.settings.minConf = 62; const now62 = show(live); S.settings.minConf = 60; // (1.63.13: two goals since kick-off lift ATA's rate a little — gameOpen — 59% → 61%, so it waits at 62)
check('…the next line after a hit: ATA\'s Over 1.5 has won at 2-0, so its question shows the next line at the bar — ATA Over 2.5 (~61% now, at a bar of 55), from the reading\'s numbers, no label; at 62 it waits', /ATA Team Total<\/span><b>Over 2\.5<\/b>/.test(now55) && !/ATA Team Total<\/span><b>Over 2\.5<\/b>/.test(now62) && !/panel's/.test(now55), (now55.match(/ATA Team Total<\/span><b>[^<]*/g) || []).join(' | '));
check('…a won pick shrinks into the strip on top (Over 1.5 has won at 2-0) and is no card', /<div class="lbhit"><span class="h">Won · \d+<\/span><span class="hc" data-fl="hit\|[^"]*">✓ Total Goals Over 1\.5<\/span>/.test(now) && !/lbr[^>]*>[\s\S]{0,200}<b>Over 1\.5<\/b>/.test(now), (now.match(/<div class="lbhit">.{0,300}/) || [''])[0]);
check('…(1.42) a line that lost (1st-half Under 1.5 at 2-0) and a question with every line under the bar now (LEC +1.5) are simply gone — no "Dropped" section', !/lbDrop|Dropped/.test(now) && !/1st Half Total Goals<\/span><b>Under 1\.5/.test(now) && !/Asian Handicap LEC \+1\.5<\/b>[\s\S]{0,120}lpct/.test(now), (now.match(/<div class="lbdrop">.{0,200}/) || [''])[0]);
const dOpen = now;
check('…(1.42) nothing of the old board\'s folded sections on the Live list', !/class="lbdrop"/.test(dOpen), text((dOpen.match(/<div class="lbdrop">[\s\S]*?<\/div><\/div>/) || [''])[0]));
check('…a line the tracker can\'t price yet (corners, before Real\'s live team box) stays, as read, and says so — no live line under it', /Total Corners[\s\S]{0,200}lpct g-d asr[^>]*>66%[\s\S]{0,700}as read — not priced live yet/.test(now) && L.filter(x => x && /Corners/.test(x.t.market)).length === 0);
check('…no Top picks, watch list or "earlier" rows on the board — the board is the game\'s one list', !/class="best"/.test(now) && !/Coin flips/.test(now));
check('…display only: the saved reading is unchanged by drawing the board or the cards', JSON.stringify(rec) === saved0);

// a newer in-game reading holding the same bet: one row, its numbers
const half = { ...rec, at: Date.now() - 5 * 60000, kind: 'half', live: { away: 2, home: 0, period: 'H1', clock: '20:00' }, pred: { ...rec.pred, team_picks: [T('LEC Team Total', 'Under 1.5', 83, 'LEC'), T('Total Goals', 'Over 2.5', 77)] }, gen: null };
const nowH = show(live, 'team', null, { pre: rec, live: null, half, live2: null }, half);
check('…two readings, one board: the bet both hold is one row, by the newer reading (its read %, "2-0 reading")', (nowH.match(/<span class="dim">LEC Team Total<\/span>/g) || []).length === 1 && /<span class="dim">LEC Team Total<\/span>[\s\S]{0,200}title="Its chance now \(read at 83%\)/.test(nowH) && !/class="badge2" title="from the 2-0 reading/.test(nowH) /* (1.70.7 F9: the game is still 2-0 — the reading's score badge only once the game has moved on from it) */, (nowH.match(/badge2" title="[^"]*">[^<]*/g) || []).join(' | '));
// (1.63.5: the Total tile in play lists the open lines of the game's total with their chance now — the tile's own list, not the board's rows: taken out here)
const noLad = h => { let o = String(h); for (let i = o.indexOf('<div class="ldr">'); i >= 0; i = o.indexOf('<div class="ldr">')) { const re = /<\/?div\b/g; re.lastIndex = i; let n = 0, m, end = o.length; while ((m = re.exec(o))) { n += m[0] === '<div' ? 1 : -1; if (!n) { end = m.index + 6; break; } } o = o.slice(0, i) + o.slice(end); } return o; };
check('…a card a side the tile names, and no more: the newest reading\'s Total Goals Over 2.5 and the total\'s other call, Under 4.5; the pre-game reading\'s own Under 3.5 is neither shown nor listed as "also" (1.84.45, the owner, Dec 25 2026: "One line everywhere": the total\'s other call, named on the tile, is a card too)', /Total Goals<\/span><b>Over 2\.5<\/b>/.test(nowH) && (noLad(nowH).match(/<\/span><b>Under 4\.5<\/b><\/span><span class="conf lpct/g) || []).length === 1 && !/<b>Under [35]\.5<|also Under [35]\.5/.test(noLad(nowH).split('<div class="lbdrop">')[0].replace(/<div class="dim small msg lbjump">.*?<\/div>/, '') /* (1.84.45: what the new reading moved is said on top, "Under 4.5 → Over 2.5" — the owner, Dec 25 2026: "The line you were shown stays") */.replace(/<div class="lbhit">[\s\S]*?<\/div>/, '')), (nowH.match(/Total Goals[^<]*<\/span><b>[^<]*/g) || []).join(' | '));
check('…Pre-game shows the pre-game reading\'s cards as read (its own %, no live %, grouped)', (() => { const h = show(live, 'team', 'pre', { pre: rec, live: null, half, live2: null }, rec); return !/lpct/.test(h) && /class="cat"/.test(h) && /<button data-which="pre" data-lm="pre" class="on"/.test(h); })());
check('…the board\'s Live button takes the newest reading (the Projections tab then shows its numbers)', /data-which="half" data-lm="live" class="on"/.test(nowH));
const props = show(live, 'props');
check('…Props has its board too (one line a question, a player\'s stat)', /class="row lbr/.test(props) && /De Ketelaere/.test(props));
check('…not for one-on-one sports, nor before the game: the cards as before', !S.boardOn({ ...rec, sport: 'tennis' }) && (S.cur.game = null, !S.boardOn(rec)));
S.cur.game = { ...live, status: 'final', period: 2, timeRemainingMinutes: 0 };
check('…after the final every reading opens as its cards, with their Final lines (the review: an in-game one opened as an empty board) — the board as it ended a tap on Live away', !S.boardOn(rec) && !S.boardOn(half) && (S.view.lmode = 'live', S.boardOn(half)) && (S.view.lmode = null, true));
S.cur.game = live;

// ---- 18: the main risk on top when it's rising
const lt = rec.pred.team_picks[1], stL = S.liveOf(lt, false, rec), up0 = S.riskUp(lt, stL);
const lateDown = { ...live, timeRemainingMinutes: 52, period: 2, awayTeamScore: 2, homeTeamScore: 1, periodName: 'H2' };
S.cur.game = lateDown; const stD = S.liveOf(lt, false, rec), upD = S.riskUp(lt, stD);
check('18: the main risk shows on top of the card once it\'s rising — LEC scored, Under 1.5 on a knife\'s edge: "Risk rising", the reading\'s name, now N% it doesn\'t happen (70% when read)', !up0 && upD && upD.made === 70 && upD.now < 62 && /<div class="rku"><b>Risk rising<\/b> <span class="sr">XG &amp; COMEBACKS<\/span> LEC push late when behind <span class="rkn">· now \d+% it doesn't happen \(70% when read\)<\/span><\/div>/.test(S.riskUpHtml(lt, stD)), [up0, upD && `${upD.now}/${upD.made}`]);
check('…not before the game, nor once settled, nor without a reading\'s risk', !S.riskUp(lt, null) && !S.riskUp(lt, { ...stD, done: 'won' }) && !S.riskUp({ ...lt, risk: '' }, stD));
S.cur.game = live;

// ---- the board re-priced every second with the running clock (lbTick), the game restored after
S.mount(); show(live); S.render();
const ui = S.ui, els = [...S.ui.body.innerHTML.matchAll(/data-li="(\d+)"/g)].filter(m => S.lbLive[+m[1]]).map(m => { const c = { textContent: '', className: '' }; return { dataset: { li: m[1] }, className: 'row lbr e-c', querySelector: () => c, c }; });
ui.body.querySelectorAll = sel => (sel === '.lbr[data-li]' ? els : []);
const g0 = live; S.cur.game = { ...live, timeRemainingMinutes: 2 }; S.lbTick();
check('lbTick: every row\'s % rewritten from the tracker at the clock shown, its colour and edge with it — and cur.game is the one it was', els.length > 0 && els.every(e => /^\d+%$/.test(e.c.textContent) && /^conf lpct g-\w$/.test(e.c.className) && /\be-[a-f]\b/.test(e.className)) && S.cur.game.timeRemainingMinutes === 2, els.map(e => e.c.textContent).join(' '));
S.cur.game = g0;
check('gameAtLeft: a copy at that many seconds left (NBA m:ss and the last minute\'s tenths; soccer\'s minute counted up), the game itself untouched', (() => { const n = { period: 3, timeRemainingMinutes: 7, timeRemainingSeconds: 10 }, a = S.gameAtLeft(n, 'nba', 45.5), b = S.gameAtLeft({ period: 2, timeRemainingMinutes: 60 }, 'soccer', 600); return a.timeRemainingMinutes === 0 && a.timeRemainingSeconds === 45 && a.clockDecimal === '45.5' && n.timeRemainingMinutes === 7 && b.timeRemainingMinutes === 80; })());

// ---- 11: the buttons on top
const kid = (cls, isFoot) => ({ classList: { contains: c => isFoot && c === 'foot', add(c) { this.added = c; } }, cls });
const a1 = kid('a'), f1 = kid('foot', true), box = { children: [a1, f1], get firstElementChild() { return this.children[0]; }, insertBefore(x) { this.children = [x, ...this.children.filter(y => y !== x)]; } };
S.footTop(box);
check('11: a view\'s row of buttons (its .foot) goes to the top of the panel, marked ftop — the same buttons', box.children[0] === f1 && f1.classList.added === 'ftop');
// ---- 1.42: Pre-game and Live, the readings behind ≡; props refreshed with each box read
{
  const half2 = { ...rec, at: Date.now() - 5 * 60000, kind: 'half', live: { away: 2, home: 0, period: 'H1', clock: '20:00' } };
  const P2 = { pre: rec, live: null, half: half2, live2: null };
  S.view.slotsOpen = false; const lv = show(live, 'team', null, P2, half2), sw = (lv.match(/<span class="sw">[\s\S]*?<\/span>(?:<button class="rdi[^>]*>[^<]*<\/button>)?(?:<span class="sw rds">[\s\S]*?<\/span>)?/) || [''])[0];
  check('1.42: a started game shows Pre-game and Live, the readings folded behind "≡ 2" — no reading\'s own button until it is opened', /data-lm="pre"[^>]*>Pre-game</.test(sw) && /data-lm="live" class="on"[^>]*>Live</.test(sw) && /class="rdi" data-act="slotsTog"[^>]*aria-expanded="false"[^>]*>≡ 2 readings</.test(sw) /* (1.70.7 F14: "≡ 2" → "≡ 2 readings") */ && !/data-lm="slot"/.test(sw), sw.replace(/ title="[^"]*"/g, ''));
  S.view.slotsOpen = true; const op = show(live, 'team', null, P2, half2); S.view.slotsOpen = true;
  check('…≡ opens them: each reading its own button (Pre-game, the halftime one), none lit over Live', (op.match(/data-lm="slot"/g) || []).length === 2 && !/data-lm="slot" class="on"/.test(op));
  const one = show(live, 'team', 'slot', P2, half2);
  check('…a reading chosen there shows its own cards, lit in the row (Live and Pre-game not)', /data-which="half" data-lm="slot" class="on"/.test(one) && !/lpct/.test(one) && /data-lm="live" class=""/.test(one));
  // (the review) ≡ folds what is shown — with a reading's own cards on screen it says so, and folding goes back to Live; a game whose only
  //  reading is in-game reaches its cards there; the props' kept list is never used while the find box searches, and a kept prop row's live
  //  line is Real's numbers now
  check('1.42 review: with a reading\'s own cards on screen ≡ is open and knows it (data-open 1, data-onslot 1, Live\'s reading to go back to)', /class="rdi on" data-act="slotsTog" data-open="1" data-onslot="1" data-live="half"/.test(one));
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
  // (second review: the handler run for real — a regex on its text let an undefined name through)
  // (1.83.8: ≡ is a small list under the switch, open or shut: Live stands beside it as the way back, so shutting the list over a reading's own cards leaves them)
  const press = ds => { const el = { dataset: { act: 'slotsTog', ...ds } }; let err = null; try { S.onClick({ target: { closest: sel => (/data-act/.test(sel) ? el : null), dataset: el.dataset }, clientX: 0 }); } catch (e) { err = e; } return err; };
  S.view.slotsOpen = false; S.view.lmode = null; const e1 = press({ open: '0', onslot: '0', live: 'half' }), o1 = S.view.slotsOpen;
  const e2 = press({ open: '1', onslot: '0', live: 'half' }), o2 = S.view.slotsOpen;
  S.view.slotsOpen = false; S.view.lmode = 'slot'; S.view.which = 'pre'; const e3 = press({ open: '1', onslot: '1', live: 'half' }), o3 = S.view.slotsOpen, e4 = press({ open: '1', onslot: '1', live: 'half' });
  check('…its tap opens the list and shuts it, over a reading\'s own cards too — they stay (pressed for real, no error)', !e1 && !e2 && !e3 && !e4 && o1 === true && o2 === false && o3 === true && S.view.slotsOpen === false && S.view.lmode === 'slot' && S.view.which === 'pre', String(e1 || e2 || e3 || e4 || ''));
  S.view.lmode = null; S.view.which = null;
  const solo = show(live, 'team', null, { pre: null, live: null, half: half2, live2: null }, half2);
  check('…a game whose only reading is in-game: no Pre-game, but ≡ 1 reaches its own cards', !/data-lm="pre"/.test(solo) && /data-act="slotsTog"[^>]*>≡ 1 reading</.test(solo) /* (1.70.7 F14) */);
  check('…the props\' kept list never while the find box searches, and a kept prop row\'s live line is priced from Real\'s numbers now', /if \(isProp && !findQ && lbPropKeep && lbPropKeep\.sig === psig\)/.test(src) && /st = x\.asRead \? null : isProp \? \(liveOf\(t, true, rec\) \|\| x\.st\) : x\.st/.test(src) && !/fell under it are below/.test(src));
  S.view.slotsOpen = false;
  show(live, 'props'); const b1 = S.lbBuild(true), b2 = S.lbBuild(true); S.cur.game = { ...live, timeRemainingMinutes: (+live.timeRemainingMinutes || 30) + 5 }; const b3 = S.lbBuild(true); S.cur.boxAt = Date.now() + 1; const b4 = S.lbBuild(true); S.cur.game = live; S.cur.boxAt = undefined;
  check('…props are "semi live": priced with each read of Real\'s box — the clock running alone leaves them as priced, a new box re-prices them', b1 === b2 && b1 === b3 && b4 !== b1);
  check('…and the board\'s once-a-second re-pricing leaves the props\' rows alone', /if \(!x \|\| x\.isProp\) continue;/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')));
}
done();
