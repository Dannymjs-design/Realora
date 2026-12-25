// 1.30 — the find box (the user's asks 4 and 9: "Pick search bar or filter list so u can find the picks you are looking for instead of
// scrolling through", "Player name search bar"). One box above the panel's lists, drawn once and never re-drawn; with a query, the Team
// picks, Props and Projections tabs draw only the rows it matches — never what is graded, learned or shown as Top picks with it empty.
//   - the matching rules: every word typed starts a word of the row (its market, line, player, side and every name of that side);
//     accents and case off; "P.J." / "De'Aaron" joined and split; signed lines with and without the sign; pts → points; "70%" a least chance
//   - each list filtered (cards, earlier picks, the watch list, folded rows, the panel's own lines with no "and N more"), Top picks / the
//     board / the summary set aside, "N of M … match" with the other tabs' matches one tap away, "Props (k of N)"
//   - Projections: the players it matches, their side's heading, the one match opened (without opening him for later), the game's own
//     tables only when a side is named
//   - with the box empty, every tab is drawn exactly as 1.29.1's code drew it (compared with the script before the find box, from git)
//   - the box: shown with a reading's lists, hidden everywhere else; chips fill it; a new game empties it; Real's page hears none of its keys
const { load, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git'); // (1.70.0: a commit this checkout lacks fails in a shallow clone — tests/_git.js)

const NAMES = ['predHtml', 'cur', 'view', 'sorted', 'findWords', 'findQuery', 'findHit', 'findHay', 'findChipsHtml', 'findSetQ', 'findInput', 'render', 'mount', 'onClick', '~ui', '~findQ', 'FIND_TABS'];
const st = () => ({ settings: { totalsHigh: false, minConf: 60, auto: true, learn: true, dailyBudget: 3, open: true } });
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 44, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener(t, f) { (this.ls = this.ls || []).push([t, f]); }, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
let root0 = null;
const stubDoc = () => { root0 = mkEl(); return { createElement: () => ({ attachShadow: () => root0, remove() {} }), documentElement: { contains: () => false, appendChild() {} } }; };
const S = load(NAMES, st(), { doc: stubDoc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });

// ---- a pre-game NBA reading: BOS @ DAL, Real's names for each side, picks, props, projections, an earlier reading, the panel's own lines
const names = { a: ['BOS', 'Celtics', 'Boston Celtics', 'Boston'], h: ['DAL', 'Mavericks', 'Dallas Mavericks', 'Dallas'] };
const T = (market, pick, confidence, team, more = {}) => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a', risk: 'GAME: x', risk_clear: 70, ...more });
const P = (player, market, line, pick, confidence, more = {}) => ({ player, market, line: String(line), pick, projection: +line + (pick === 'over' ? 2 : -2), confidence, reason: 'r', against: 'a', risk: 'FORM: y', risk_clear: 70, ...more });
const pl = (player, team, pts, reb) => ({ player, team, stats: [{ stat: 'PTS', value: pts }, { stat: 'REB', value: reb }] });
const gen = [];
for (let i = 0; i < 24; i++) gen.push({ ...P(`Bench Guy${i}`, 'Points', 4.5 + i, 'over', 66 + (i % 20)), gen: true });
const rec = { at: Date.now() - 20 * 60000, ver: 'test', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names, bar: 60, live: null,
  pred: { summary: 'Boston by a few.', winner: { team: 'BOS', win_probability: 64, projected_score: 'BOS 112 - DAL 108' }, projected_points: { away: 112, home: 108 },
    team_picks: [T('Spread', 'BOS -2.5', 72, 'BOS'), T('Total Points', 'Over 214.5', 68, 'game'), T('DAL Team Total', 'Under 105.5', 66, 'DAL'), T('Moneyline', 'Boston Celtics', 75, 'BOS'), T('1st Half Spread', 'DAL +1.5', 55, 'DAL')],
    player_props: [P('Jaylen Brown', 'Points', 24.5, 'over', 70), P('Kyrie Irving', 'Assists', 5.5, 'over', 65), P('P.J. Washington', 'Rebounds', 7.5, 'over', 62),
      P('Luka Dončić', 'Pts + Reb + Ast', 48.5, 'over', 71), P('Jayson Tatum', 'Points', 27.5, 'over', 57), P('Derrick White', 'Threes', 2.5, 'over', 63), P('Jalen Brunson', 'Points', 26.5, 'under', 61)],
    player_projections: [pl('Jaylen Brown', 'BOS', 26, 6), pl('Jayson Tatum', 'BOS', 28, 8), pl('Derrick White', 'BOS', 14, 4), pl('Luka Dončić', 'DAL', 31, 9), pl('Kyrie Irving', 'DAL', 24, 5), pl('P.J. Washington', 'DAL', 12, 8)],
    period_points: [{ part: 'H1', away: 56, home: 54 }, { part: 'H2', away: 56, home: 54 }], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'], poll_picks: [] },
  earlier: [{ at: Date.now() - 6 * 3600e3, what: 'yesterday', names, pred: { team_picks: [T('1st Quarter Total', 'Over 55.5', 66, 'game')], player_props: [P('Jaylen Brown', 'Rebounds', 5.5, 'over', 67), P('Kyrie Irving', 'Points', 22.5, 'over', 64)] } }],
  gen: { team: [], props: gen } };
const show = (S2, tab, q = '') => { S2.cur.data = rec; S2.cur.preds = { pre: rec, live: null, half: null, live2: null }; S2.cur.game = null; S2.cur.sport = 'nba'; S2.cur.phase = 'done'; S2.cur.key = 'nba:9';
  S2.view.lmode = 'pre'; S2.view.tab = tab; S2.view.userTab = true; S2.view.find = q; S2.view.plOpen.clear(); S2.view.genAll.clear(); return S2.predHtml(); };
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const cardsOf = h => [...h.matchAll(/<div class="row (?:e|s)-[^"]*"(?: data-gen="1")?><div class="pick"><span class="lbl">([\s\S]*?)<\/span><span class="conf/g)].map(m => text(m[1]));

// ---- the matching rules
const W = s => [...S.findWords(s)];
check('a row\'s words: "P.J." both joined and split, "De\'Aaron" too, accents off, a signed line with and without its sign',
  ['pj', 'p', 'j', 'washington'].every(w => W('P.J. Washington').includes(w)) && ['deaaron', 'de', 'aaron'].every(w => W("De'Aaron Fox").includes(w)) && W('Luka Dončić').includes('doncic')
  && ['-2.5', '2.5', 'bos'].every(w => W('BOS -2.5').includes(w)) && W('Over 214.5').includes('214.5') && W('25+').includes('25+') && ['u-21', 'u', '21'].every(w => W('England U-21').includes(w)),
  [W('P.J. Washington'), W("De'Aaron Fox"), W('BOS -2.5'), W('England U-21')].map(x => x.join(' ')).join(' | '));
check('…short market words read as the long ones (pts → points, reb → rebounds, ast → assists, 3pm → threes) and "Pts + Reb + Ast" is pra',
  ['points', 'rebounds', 'assists', 'pra'].every(w => W('Pts + Reb + Ast').includes(w)) && W('3PM').includes('threes'), W('Pts + Reb + Ast').join(' '));
const hit = (q, row, c = 70) => S.findHit(S.findQuery(q), S.findWords(row), c);
const rows9 = ['Jaylen Brown Points Over 24.5 BOS Celtics', "De'Aaron Fox Assists Under 6.5 SAC Kings", 'P.J. Washington Rebounds Over 7.5 DAL', 'Luka Dončić Pts + Reb + Ast Over 48.5', 'Spread BOS -2.5 Boston Celtics', 'Jalen Brunson Points Over 26.5 NYK', 'Shai Gilgeous-Alexander Points Over 30.5'];
const who = q => rows9.filter(r => hit(q, r)).map(r => r.split(' ').slice(0, 2).join(' ')).join(', ');
const cases = [['j brown', 'Jaylen Brown'], ['J. Brown', 'Jaylen Brown'], ['jay', 'Jaylen Brown'], ['deaaron', "De'Aaron Fox"], ["de'aaron", "De'Aaron Fox"], ['de aaron', "De'Aaron Fox"], ['pj washington', 'P.J. Washington'], ['p.j.', 'P.J. Washington'],
  ['doncic', 'Luka Dončić'], ['Dončić', 'Luka Dončić'], ['-2.5', 'Spread BOS'], ['2.5', 'Spread BOS'], ['gilgeous', 'Shai Gilgeous-Alexander'], ['alexander', 'Shai Gilgeous-Alexander'], ['al', 'Shai Gilgeous-Alexander'], ['brun', 'Jalen Brunson'], ['pra', 'Luka Dončić'], ['reb', 'P.J. Washington, Luka Dončić'], ['zzz', '']];
const badCase = cases.filter(([q, w]) => who(q) !== w);
check('every word typed must start a word of the row: "j brown" / "jay" → Brown, "al" → Gilgeous-Alexander (never Jalen), "2.5" finds BOS −2.5, "reb" both rebound lines',
  !badCase.length, badCase.map(([q, w]) => `${q}: ${who(q) || '—'} (wanted ${w || '—'})`).join(' · ') || `${cases.length} queries`);
check('"70%" / "70%+" is the least chance shown — with words, both must hold', hit('70%', 'x', 72) && !hit('70%+', 'x', 69) && hit('brown 70%', rows9[0], 70) && !hit('brown 70%', rows9[0], 65) && !hit('brown 70%', rows9[4], 90));

// ---- with the box empty, every tab is drawn exactly as before the find box (the script at f007aa2, from git)
const old = gitShow('f007aa2');
if (old) {
  const O = load(['predHtml', 'cur', 'view'], st(), { src: old });
  // (1.34 redrew the Team picks and Props cards on purpose — merged, grouped, colour-coded — so those two are held to "every card drawn" below)
  const np = h => h.replace(/>Props \(\d+\)</, '>Props (N)<').replace(/>Team picks \((?:\d+ of )?\d+\)</, '>Team picks<'); // (1.57: the Team picks tab counts its picks as Props does) // (1.34 review: the Props tab counts every line it draws — Claude's and the reading's own; held to NP below)
  const same = ['players', 'polls', 'why'].filter(tab => np(show(O, tab)) !== np(show(S, tab, '')));
  check('with the box empty, Projections, Polls and Why are drawn byte for byte as the script before the find box drew them', !same.length, same.join(', ') || 'all three the same');
  const allCards = ['team', 'props'].every(tab => { const h = show(S, tab, ''), isP = tab === 'props', L = S.sorted(isP ? rec.pred.player_props : rec.pred.team_picks).show; return (h.match(/<div class="row (?:e|s)-[^"]*"><div class="pick">/g) || []).length === L.length; });
  check('…and Team picks and Props draw every card with the box empty', allCards);
  const same2 = ['polls', 'why'].filter(tab => np(show(O, tab)) !== np(show(S, tab, 'brown')).replace(/>Props \(\d+ of (\d+)\)</, '>Props (N)<'));
  check('…and a query left in the box changes nothing on a tab it doesn\'t filter (Polls, Why)', !same2.length, same2.join(', ') || 'unchanged');
} else noHistory(check, 'f007aa2', 'with the box empty, Projections, Polls and Why drawn byte for byte as the script before the find box');

// ---- Team picks
const team0 = show(S, 'team'), teamBos = show(S, 'team', 'bos');
check('Team picks with "bos": only the BOS rows (spread, moneyline by its full name), the total and DAL\'s rows left out',
  cardsOf(teamBos).join(' | ') === 'Moneyline BOS | Spread BOS −2.5', cardsOf(teamBos).join(' | ')); // (the moneyline's "Boston Celtics" is shown by its key — 1.29; 1.69.0 (k): a line shown with one minus, "−" — the user's "Yes go with the recommendation"; it was "BOS -2.5" as the pick was written)
check('…the line above them: "2 of 4 team picks match “bos”", with the other tabs\' matches one tap away and Clear',
  /2 of 4 team picks match “bos” · <button class="lnk" data-tab="props">2 props<\/button> · <button class="lnk" data-tab="players">3 players on Projections<\/button> · <button class="lnk" data-act="findClear">Clear<\/button>/.test(teamBos),
  (text(teamBos).match(/\d+ of \d+ team picks match[^·]*(·[^·]*){0,3}/) || [''])[0]);
check('…Top picks, the board and the summary set aside while you search (they come back with the box emptied)', !/class="best"/.test(teamBos) && !/class="lead"/.test(teamBos) && /class="best"/.test(team0) && /class="lead"/.test(team0));
check('…"celtics" and "boston" find the same rows as "bos"', ['celtics', 'boston', 'Boston Celtics'].every(q => cardsOf(show(S, 'team', q)).join() === cardsOf(teamBos).join()));
const t70 = show(S, 'team', '70%');
check('"70%" keeps only the picks shown at 70% or more', cardsOf(t70).length === 2 && /2 of 4 team picks match “70%”/.test(t70), cardsOf(t70).join(' | '));
const tz = show(S, 'team', 'zzz');
check('nothing matches: "No team pick matches “zzz”" and Clear — no empty sections, no "No confident team pick yet"', /No team pick matches “zzz” · <button class="lnk" data-act="findClear">Clear<\/button>/.test(tz) && !cardsOf(tz).length && !/class="watch"|class="earlier"|No confident/.test(tz), text(tz).slice(0, 200));
const tdal = show(S, 'team', 'dal');
check('the watch list keeps its matching coin flips ("dal": the 1st-half DAL +1.5 at 55%), its heading with them', /class="watch"[\s\S]*1st Half Spread[\s\S]*DAL \+1\.5/.test(tdal) && !/class="watch"/.test(teamBos), text((tdal.match(/<div class="watch">[\s\S]*?<\/div><\/div>/) || [''])[0]).slice(0, 120));
const tq = show(S, 'team', 'quarter');
check('earlier readings\' rows are searched too ("quarter": yesterday\'s 1st Quarter Total), under their own heading', /class="earlier"[\s\S]*1st Quarter Total/.test(tq) && !/class="earlier"/.test(teamBos), text((tq.match(/<div class="earlier">[\s\S]*$/) || [''])[0]).slice(0, 100));

// ---- Props
const props0 = show(S, 'props'), pBrown = show(S, 'props', 'brown');
// (1.34) the Props tab's count is every line it draws: Claude's 6 and the lines from the reading's numbers (the ones behind "and N more" too)
const NP = +((props0.match(/data-tab="props"[^>]*>Props \((\d+)\)</) || [])[1]), genP = (props0.match(/data-gen="1"/g) || []).length + +((props0.match(/and (\d+) more lines from this reading's numbers/) || [])[1] || 0);
check('the Props tab counts every line it draws — Claude\'s 6 and the lines from the reading\'s numbers', NP === 6 + genP && genP > 0, { NP, genP });
check('Props with "brown": only Jaylen Brown\'s card, and his earlier Rebounds pick below — not his teammates', cardsOf(pBrown).join() === 'Jaylen Brown Points Over 24.5' && /class="earlier"[\s\S]*Jaylen Brown Rebounds[\s\S]*Over 5\.5/.test(pBrown) && !/Kyrie Irving/.test(pBrown), cardsOf(pBrown).join(' | '));
check('…the tab says how many of its props match: "Props (1 of N)" (and "Props (N)" with the box empty)', new RegExp(`data-tab="props"[^>]*>Props \\(1 of ${NP}\\)<`).test(pBrown) && new RegExp(`data-tab="props"[^>]*>Props \\(${NP}\\)<`).test(props0) && new RegExp(`data-tab="props"[^>]*>Props \\(2 of ${NP}\\)<`).test(teamBos), (pBrown.match(/Props \([^)]*\)/) || [''])[0]);
const q = (qq, tab = 'props') => cardsOf(show(S, tab, qq)).join(' | ');
check('players by any form of their name: "p.j." / "pj washington" / "washington", "doncic" / "Dončić", "kyrie"', ['p.j.', 'pj washington', 'washington'].every(x => q(x) === 'P.J. Washington Rebounds Over 7.5') && ['doncic', 'Dončić', 'luka'].every(x => q(x) === 'Luka Dončić Pts + Reb + Ast Over 48.5') && q('kyrie') === 'Kyrie Irving Assists Over 5.5', [q('p.j.'), q('doncic'), q('kyrie')].join(' · '));
check('a side\'s name finds its players\' props ("mavericks": Dončić, Irving, Washington — Brunson isn\'t one of the two sides\' players)', q('mavericks').split(' | ').length === 3 && /Dončić/.test(q('mavericks')) && !/Brunson|Brown/.test(q('mavericks')), q('mavericks'));
check('market words, long or short: "points" and "pts" both → the Points props, "pra" → Dončić\'s Pts + Reb + Ast, "reb" → Washington\'s Rebounds', q('pts') === q('points') && /Jaylen Brown Points/.test(q('pts')) && q('pra') === 'Luka Dončić Pts + Reb + Ast Over 48.5' && /P\.J\. Washington Rebounds/.test(q('reb')), [q('pts'), q('pra'), q('reb')].join(' · '));
check('…and a line: "24.5" → Brown\'s Over 24.5 (and the line from the reading\'s numbers on 24.5 after it — 1.34: no label)', q('24.5') === 'Jaylen Brown Points Over 24.5 | Bench Guy20 Points Over 24.5', q('24.5'));
const pTat = show(S, 'props', 'tatum');
check('a coin flip is found where it sits ("tatum": "No prop matches", his 57% in the watch list)', /No prop matches “tatum”/.test(pTat) && /class="watch"[\s\S]*Jayson Tatum/.test(pTat), text(pTat).slice(0, 160));
const pGen = show(S, 'props', 'bench'), genRows = (pGen.match(/data-gen="1"/g) || []).length, genRows0 = (props0.match(/data-gen="1"/g) || []).length;
check('the lines from the reading\'s numbers: every one the box matches is drawn ("bench": all 24, no "and N more"; 1.51: with the box empty all 24 too, no "and N more")', genRows === 24 && !/data-act="genall"/.test(pGen) && genRows0 === 24 && !/more lines from this reading's numbers/.test(props0), `${genRows} / ${genRows0}`);
check('"panel line" finds the panel\'s own lines and nothing else', show(S, 'props', 'panel line').match(/class="row /g)?.length === 24 && cardsOf(show(S, 'props', 'panel line')).every(x => /Bench Guy/.test(x)));

// ---- Projections
const plN = h => [...h.matchAll(/data-act="pl" data-k="[^"]*" aria-expanded="(true|false)">([^<]*)</g)].map(m => `${m[2]}${m[1] === 'true' ? ' (open)' : ''}`);
const pr0 = show(S, 'players'), prMav = show(S, 'players', 'mavericks'), prBrown = show(S, 'players', 'brown');
check('Projections with "mavericks": DAL\'s players under DAL\'s heading only, the game\'s own tables kept (a side is named)', plN(prMav).join() === 'Luka Dončić,Kyrie Irving,P.J. Washington' && !/<tr class="team-h"><td[^>]*>BOS</.test(prMav) && /<tr class="team-h"><td[^>]*>DAL</.test(prMav) && /3 of 6 players match “mavericks”/.test(prMav), plN(prMav).join(', '));
check('…"brown": one player — opened with his props, without being opened for later — and the game\'s tables left out', plN(prBrown).join() === 'Jaylen Brown (open)' && /class="plx"/.test(prBrown) && S.view.plOpen.size === 0 && !/class="plx"/.test(show(S, 'players')) && /1 of 6 players match “brown”/.test(prBrown), plN(prBrown).join(', '));
check('…with the box empty every player is listed and none opened', plN(pr0).length === 6 && !/\(open\)/.test(plN(pr0).join()));
const prZ = show(S, 'players', 'zzz'), prPct = show(S, 'players', '70%');
check('…nothing matches: "No player matches" and nothing else; a bare "70%" filters no player (players have no chance)', /No player matches “zzz”/.test(prZ) && !plN(prZ).length && !/No projections returned/.test(prZ) && plN(prPct).length === 6, text(prZ).slice(0, 80));

// ---- the box itself
S.mount(); const ui = S.ui;
check('the box sits between the head and the lists, drawn once: a search field (no autofocus) and its chips (1.49: the games list between the head and it; 1.81.0: what was told while folded, right under the head; 1.83.8: the games are a menu over the page — what closes it, then its search and rows, then its foot)', /<div class="head"><\/div>(?:<div class="icn nolog"[^>]*><\/div>)?<button class="gmx"[^>]*><\/button><div class="gl"[^>]*><div class="glb"><input type="search" data-gl [^>]*><div class="gll"><\/div><\/div><div class="glh"><\/div><\/div><div class="find" style="display:none"><input type="search" data-find placeholder="Find a pick or player[^"]*"[^>]*><div class="fc"><\/div><\/div>(?:<div class="wbar"[^]*?<div class="wmsg dim small"><\/div><\/div>)?(?:<form class="sxbar"[^]*?<\/form>)?<div class="body">/.test(root0.innerHTML) && !/autofocus/.test(root0.innerHTML));
const drawn = (tab, o = {}) => { show(S, tab, o.q || ''); Object.assign(S.view, { settings: false, record: false, diag: false, board: false, open: true }, o.view || {}); S.cur.phase = o.phase || 'done'; S.render(); return ui.find.style.display; };
check('shown on Team picks, Props and Projections; hidden on Polls and Why, ⚙, 📈, 🔧, the board, and with the panel folded', drawn('team') === '' && drawn('props') === '' && drawn('players') === '' && drawn('polls') === 'none' && drawn('why') === 'none'
  && drawn('team', { view: { settings: true } }) === 'none' && drawn('team', { view: { record: true } }) === 'none' && drawn('team', { view: { diag: true } }) === 'none' && drawn('team', { view: { open: false } }) === 'none');
drawn('props');
check('…its chips: each side\'s key, the prop markets listed most, 70%+ / 80%+ — the one in the box lit', /data-q="BOS"[^>]*>BOS</.test(ui.fc.innerHTML) && /data-q="DAL"[^>]*>DAL</.test(ui.fc.innerHTML) && /data-q="Points"[^>]*>Points</.test(ui.fc.innerHTML) && /data-q="70%\+"[^>]*>70%\+</.test(ui.fc.innerHTML) && !/class="on"/.test(ui.fc.innerHTML), ui.fc.innerHTML.replace(/<[^>]+data-q="([^"]*)"[^>]*>[^<]*<\/button>/g, '[$1] '));
check('…the lists are shortened by the box\'s height while it shows, and given back when it goes', ui.body.style.maxHeight === 'calc(100vh - 224px)' && (drawn('polls'), ui.body.style.maxHeight === 'calc(100vh - 180px)') /* (1.83.8: Game · Stats · Lists stands over the head, so 30 px more go with every element 44 px here: 44 for the row, 44 − 58 for the head) */, ui.body.style.maxHeight);
const click = (act, q2) => S.onClick({ target: { closest: sel => (sel === '[data-tab],[data-act],[data-which]' ? { dataset: { act, q: q2 } } : null) } });
drawn('props'); click('findSet', 'Points');
check('a chip fills the box and the lists follow (no keyboard, nothing focused); tapped again it empties it', S.view.find === 'Points' && ui.findIn.value === 'Points' && /class="on" data-act="findSet" data-q="Points"/.test(ui.fc.innerHTML) && ((h, m) => !!m && +m[1] > 3 && +m[1] === (h.match(/<div class="row (?:e|s)-[^"]*"(?: data-gen="1")?><div class="pick">/g) || []).length)(ui.body.innerHTML, ui.body.innerHTML.match(new RegExp(`Props \\((\\d+) of ${NP}\\)`)))
  && (click('findSet', 'Points'), S.view.find === '' && ui.findIn.value === '' && new RegExp(`Props \\(${NP}\\)`).test(ui.body.innerHTML)), `${S.view.find} · ${(ui.body.innerHTML.match(/Props \([^)]*\)/) || [''])[0]}`);
click('findSet', 'BOS'); click('findClear');
check('…Clear empties it', S.view.find === '' && ui.findIn.value === '' && !/match “/.test(ui.body.innerHTML));
const lsn = type => (root0.ls || []).filter(([t]) => t === type).map(([, f]) => f);
const stopped = tag => { let n = 0; const ev = { target: { tagName: tag }, stopPropagation() { n++; } }; lsn('keydown').forEach(f => f(ev)); lsn('keyup').forEach(f => f(ev)); return n; };
check('Real\'s page hears none of the keys typed into the panel\'s own fields ("/" would jump to Real\'s search), and every other key reaches it as before', lsn('keydown').length === 1 && stopped('INPUT') === 2 && stopped('SELECT') === 2 && stopped('BUTTON') === 0 && stopped('DIV') === 0);

(async () => {
  ui.body.scrollTop = 300; drawn('props');
  ui.body.scrollTop = 300; lsn('input').forEach(f => f({ target: { dataset: { find: '' }, value: 'kyrie' }, isComposing: false }));
  await new Promise(r => setTimeout(r, 40));
  check('typing draws the lists a moment later, from the top of the panel', S.view.find === 'kyrie' && new RegExp(`1 of ${NP} props match “kyrie”`).test(ui.body.innerHTML) && ui.body.scrollTop === 0 && S.view.userTab === true, `${S.view.find} · scroll ${ui.body.scrollTop}`);
  lsn('input').forEach(f => f({ target: { dataset: { find: '' }, value: 'kyrie ir' }, isComposing: true }));
  await new Promise(r => setTimeout(r, 40));
  check('…a word still being composed (an IME) waits for the composition to end', S.view.find === 'kyrie' && (lsn('compositionend').forEach(f => f({ target: { dataset: { find: '' }, value: 'kyrie ir' } })), S.view.find === 'kyrie ir'));
  lsn('input').forEach(f => f({ target: { dataset: { find: '' }, value: '' }, isComposing: false }));
  await new Promise(r => setTimeout(r, 40));
  check('…emptied, the panel goes back to where you were', S.view.find === '' && ui.body.scrollTop === 300 && new RegExp(`Props \\(${NP}\\)`).test(ui.body.innerHTML), ui.body.scrollTop);
  check('a key typed into any other field does nothing here (only the find box is listened to)', (lsn('input').forEach(f => f({ target: { dataset: { set: 'model' }, value: 'x' } })), S.view.find === ''));
  done();
})();
