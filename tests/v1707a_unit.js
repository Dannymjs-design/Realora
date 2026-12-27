// 1.70.7 (A) — the second design critique of 1.70.6 (Dec 20 2026; the user: "Lets do it all"): the head, the status, the tabs and the chrome.
// F1 the head's pick cut to "RIV …" beside 1.70.6's score; F2 a paused first reading still turning; F3 / F24 / F25 the tabs cut to "P…", not
// pinned on a desktop, the find box's chips with no cue; F4 a projected score in the live score's form; F8 two dots in the head; F9 the score
// three times; F10 two yellow clocks; F16 the working line's sub-line naming another step; F26 🎯 three times; F27 "‹ 1/3 ›"; F37 the phone's
// chrome in play; F38 the phone's foot before the tiles before the start. Display only. Each check fails on 1.70.6 (RP_FILE=<its copy>, e.g.
// `git show 63c0bf6:real-predictor.user.js`), but the guards.
const fs = require('fs'), path = require('path');
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + e.message]; } check(what, !!r[0], r[1]); };
const a0 = SRC.indexOf('const CSS = `'), CSS = a0 > 0 ? SRC.slice(a0, SRC.indexOf('\n  `;', a0)) : '';
const rules = []; { const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(CSS))) rules.push([m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' '), m[2]]); }
const rule = sel => rules.filter(([s]) => s === sel).map(([, b]) => b).join(';');
const has = sel => rules.some(([s]) => s.split(/\s*,\s*/).includes(sel));
const ruleOf = sel => rules.filter(([s]) => s.split(/\s*,\s*/).includes(sel)).map(([, b]) => b).join(';');
const txt = h => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

T('0. (guard) the stylesheet is read', () => [CSS.length > 20000 && rules.length > 500, `${CSS.length} chars`]);

const NAMES = ['headHtml', 'nvMark', 'cur', 'view', 'settings', 'workStepN', 'workSubTxt', 'ladClock', 'glHeadHtml', 'footTop', 'projScoreTxt'];
const NAMES_IN = NAMES.filter(n => new RegExp(`(function|const|let) ${n}\\b`).test(SRC)); // (a copy without one of them — 1.70.6 — loads the rest: its checks wrong, never the file stopped)
const L = (store = {}) => { try { return load(NAMES_IN, { settings: { minConf: 60, open: true, apiKey: 'sk-ant-test', ...(store.settings || {}) } }, { file: FILE }); } catch (e) { return { err: e.message }; } };
const rec = (sport = 'nba', pp = { away: 111.4, home: 115.2 }, lab = 'RIV @ LKP') => ({ sport, label: lab, at: Date.now() - 3600e3, names: null, pred: { summary: 's', projected_points: pp, winner: { team: 'LKP', win_probability: 62, projected_score: `RIV ${pp.away} - LKP ${pp.home}` }, team_picks: [], player_props: [], player_projections: [] } });
const G = (o = {}) => ({ id: 1, status: 'Scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0, awayTeam: { key: 'RIV' }, homeTeam: { key: 'LKP' }, ...o });
const LIVE = { status: 'In progress', period: 3, periodName: '3rd Quarter', timeRemainingMinutes: 5, timeRemainingSeconds: 10, awayTeamScore: 81, homeTeamScore: 77 };
const set = (S, r, g, phase = 'done') => { S.cur.phase = phase; S.cur.data = r; S.cur.game = g; S.cur.sport = r ? r.sport : 'nba'; S.cur.key = `${S.cur.sport}:1`; S.view.open = true; };
const bOf = h => { const m = /<b(?: title="([^"]*)")?(?: class="([^"]*)")?>([\s\S]*?)<\/b>/.exec(String(h)); return m ? { title: m[1] || '', cls: m[2] || '', html: m[3] } : null; };

// F4 — a projected score marked as one, by one rounding rule
{
  const S = L();
  T('4a. before the start the head says "Coin flip / LKP 62% · proj. RIV 111–115 LKP", dimmed (.psc) — never "RIV 111 - LKP 115"', () => { set(S, rec(), G()); const h = S.headHtml(), b = bOf(h); return [b && /<span class="psc">proj\. RIV 111–115 LKP<\/span>/.test(b.html) && !/RIV 111 - LKP 115|111\.4/.test(h), h]; });
  T('4b. soccer\'s by the tenth (goals): "proj. RIV 1.2–1.5 LKP"', () => { set(S, rec('soccer', { away: 1.24, home: 1.46 }), G()); const h = S.headHtml(); return [/proj\. RIV 1\.2–1\.5 LKP/.test(h), txt(h)]; });
  T('4c. at a final the head says the final — no projection', () => { set(S, rec(), G({ ...LIVE, status: 'Final', periodName: 'Final', awayTeamScore: 112, homeTeamScore: 118 })); const h = S.headHtml(); return [/FINAL/.test(h) && /112-118/.test(h) && !/proj\.|111/.test(txt(h).replace(/FINAL RIV 112-118 LKP/, '')), txt(h)]; });
  T('4d. a games list row and the board: "proj.", the en dash, dimmed (no "read RIV 111-115 LKP")', () => [/<span class="mxsc"><span class="psc">proj\. \$\{(?:esc\(A \|\| ''\)|tkH\(A\))\} \$\{ppTxt\(pp\.away, g\.sport\)\}–/.test(SRC) /* (1.74.0, #71, moved: the list row's two sides are taps — tkH(A), the same words) */ && /<span class="psc">proj\. \$\{esc\(A \|\| ''\)\} \$\{ppTxt\(pp\.away, g\.sport \|\| g\.rec\?\.sport\)\}–/.test(SRC) && !/'read ' : ''\}\$\{esc\(A/.test(SRC) && /color:\s*var\(--dim\)/.test(rule('.psc')), rule('.psc')]);
  T('4e. Results\' projected score against the final by the same rule (whole points in the NBA)', () => [/The projected score against the final: \$\{esc\(A\)\} \$\{ppTxt\(pa, sp\)\}–\$\{ppTxt\(ph, sp\)\}/.test(SRC), '']);
}

// F1 / F8 — the head in play: one dot; the short pick beside the score on a desktop, the words in a strip under it on a phone
{
  const S = L();
  T('1a. in play on a desktop: the short pick beside the score — no " · " after it, no "now ·", no "as read" — the whole in its hover', () => { set(S, rec(), G(LIVE)); const h = S.headHtml(), b = bOf(h); return [/class="hsc"/.test(h) && b && !/ · |as read|now/.test(txt(b.html)) && /proj\. RIV 111–115 LKP/.test(b.title), h]; });
  T('1b. the in-play head\'s Winner-tile lead loses its " now" beside the score (short = lead.replace)', () => [/short = lead\.replace\(\/ now\$\/, ''\)/.test(SRC), '']);
  T('8a. in play one dot: the score\'s red one, no green status dot beside it', () => { set(S, rec(), G(LIVE)); const h = S.headHtml(); return [!/class="dot /.test(h) && /class="hsc"[^>]*><i><\/i>/.test(h), h.slice(0, 200)]; });
  T('8b. …a status worth saying (a reading being made) keeps its mark: a ring before the word Game, over every page (1.83.8; the head\'s own dot until then), and the score keeps its red one', () => { set(S, rec(), G(LIVE), 'busy'); S.cur.step = 'Reading both teams'; const h = S.headHtml(), m = S.nvMark(); return [!/class="dot /.test(h) && /class="hsc"[^>]*><i><\/i>/.test(h) && m[0] === 'lkrg' && m[1] === 'being read, step 1 of 3', [m, h.slice(0, 200)]]; });
  T('1c. …and while it is made the head beside the score says its step\'s number: "Updating · step 1 of 3"', () => { set(S, rec(), G(LIVE), 'busy'); S.cur.step = 'Reading both teams'; const b = bOf(S.headHtml()); return [b && txt(b.html) === 'Updating · step 1 of 3' && /Reading both teams/.test(b.title), b]; });
  T('8c. before the start the status is said before the word Game too (1.83.8), and by the head\'s dot where there is no such row: folded', () => { set(S, rec(), G()); const m = S.nvMark(), o = S.view.open; S.view.open = false; const h = S.headHtml(); S.view.open = o; return [m[0] === 'ok' && /class="dot done"/.test(h) && !/class="dot/.test(S.headHtml()), [m, h.slice(0, 120)]]; });
}
{
  const S = L({ settings: { phone: 'on' } });
  T('1d. on a phone in play: the score alone in the head\'s row, the pick in a one-line strip under it (b.hpk, last)', () => { set(S, rec(), G(LIVE)); const h = S.headHtml(), i = h.indexOf('class="hpk"'); return [i > 0 && i > h.indexOf('<span class="sp">') /* (1.83.8: 🎯 stood there; it is a word of the top row) */ && i > h.indexOf('class="hsc"') && /LKP 62%|Coin flip/.test(h.slice(i)), h]; });
  T('1e. the stylesheet: in play the open head is one row — its pick stays in the page and is not shown there (1.82.0, the look: the band right under it says who wins, 28 px of head less) —, shown on a desktop\'s folded head, hidden on a folded phone', () => [/flex-wrap:nowrap/.test(rule('.head:is(.lks,.lkp,.lkti)')) && /display:none/.test(rule('.head.lks:not(.lkfd)>b')) && !rules.some(([s, b]) => /\.lkfd\b(?!\))[^,]*>b\b/.test(s) && /display:\s*none/.test(b)) && /display:\s*none/.test(rule('.wrap.ph.shut .hpk')), rule('.head.lks:not(.lkfd)>b')]);
  T('1f. (guard) on a phone before the start the words stay in the head\'s row', () => { set(S, rec(), G()); return [!/hpk/.test(S.headHtml()), '']; });
}

// F2 — a paused first reading holds still
T('2a. the first reading\'s wait (deepWaitHtml and the render\'s) takes the paused class and says "Paused"', () => [/const deepWaitHtml = st => `<div class="wait\$\{pausedCls\(\)\}"><i><\/i><div><div>\$\{pausedTag\(\)\}/.test(SRC) && /`<div class="wait\$\{pausedCls\(\)\}"><i><\/i><div><div>\$\{pausedTag\(\)\}\$\{esc\(stepTxt\(\)\)\}/.test(SRC), '']);
// (1.82.0, the look: one rule for both pages a reading is said on)
T('2b. …its spinner stops and shows ❚❚', () => [/animation:\s*none/.test(rule(':is(.working,.wait).paused i')) && /border:\s*0/.test(rule(':is(.working,.wait).paused i')) && /content:\s*'❚❚'/.test(rule(':is(.working,.wait).paused i::before')), rule(':is(.working,.wait).paused i')]);
T('2c. the head\'s dot stops pulsing while paused (dotCls "paused", no animation)', () => [/cur\.phase === 'busy' \? \(pausedCls\(\) \? 'paused' : 'busy'\)/.test(SRC) && !/animation/.test(rule('.dot.paused')), '']);

// F3 / F24 / F25 — the tabs scroll in one row with a fade on a desktop too, pinned; the find chips fade
T('3a. desktop tabs: one row that scrolls, never cut with an ellipsis', () => { const t = rule('.tabs'); return [/overflow-x:\s*auto/.test(t) && !/flex-wrap:\s*wrap/.test(t) && !rules.some(([s, b]) => /\.tabs/.test(s) && /ellipsis/.test(b)), t]; });
// (1.82.0, the look: the row fades at its left end too once it is scrolled — the same rule)
T('3b. …with the fade while more lie past the edge (.tabs.cr::after, not only the phone\'s)', () => [/position:\s*sticky/.test(rule('.tabs.cr::after,.tabs.cl::before')) && /content:/.test(rule('.tabs.cr::after,.tabs.cl::before')), rule('.tabs.cr::after,.tabs.cl::before')]);
T('24. desktop tabs pinned (sticky) as on a phone', () => [/position:\s*sticky/.test(rule('.tabs')) && /top:\s*0/.test(rule('.tabs')), rule('.tabs')]);
T('25a. the find box\'s chips fade at the edge while more lie past it', () => [/mask-image/.test(rule('.find .fc.cr')), rule('.find .fc.cr')]);
{
  const a = SRC.indexOf('const tabsSeen = new WeakSet();'), b = SRC.indexOf('\n  }\n', SRC.indexOf('function tabsCue()', a));
  const mk = () => { const cls = new Set(); let cue = null; const t = { scrollWidth: 620, clientWidth: 366, scrollLeft: 0, offsetLeft: 12, classList: { toggle: (c, v) => (v ? cls.add(c) : cls.delete(c)) }, closest: () => null, querySelector: () => null, addEventListener: (k, f) => { if (k === 'scroll') cue = f; } }; return { t, cls, scroll: x => { t.scrollLeft = x; cue && cue(); } }; };
  const run = (tabs, fc) => new Function('ui', `${SRC.slice(a, b + 4)}; return tabsCue;`)({ body: { querySelector: q => (q === '.tabs' ? tabs : null) }, fc })();
  T('3c. off the phone the tab row fades too (it was the phone\'s alone)', () => { const x = mk(); run(x.t, null); return [x.cls.has('cr'), [...x.cls]]; });
  T('25b. …and the find box\'s chip row is cued the same way, its fade gone at its end', () => { const x = mk(), f = mk(); run(x.t, f.t); const on = f.cls.has('cr'); f.scroll(620 - 366); return [on && !f.cls.has('cr'), [on, ...f.cls]]; });
}

// F9 — the LIVE line keeps only its extras now the head has the score
T('9a. the LIVE line marked when the head shows the score (data-hs), its score and period hidden, the line itself with nothing else', () => [/\$\{hsOn \? ' data-hs' : ''\}>/.test(SRC) && /display:\s*none/.test(ruleOf('.live[data-hs] > .sc')) && CSS.includes('.live[data-hs] > .per') && CSS.includes('.live[data-hs]:not(:has(> :not(i, .lv, .sep, .sc, .per)))'), ruleOf('.live[data-hs] > .sc')]);

// F10 — the tiles' time left is the game's, in the tile's own colour
{
  const S = L();
  T('10a. the tile head says "17:10 left in the game · on track for …"', () => { const h = S.ladClock({ secs: 1030, tot: 2880, ticks: 1 }, { have: 158, more: 80, kind: 'count' }); return [/17:10<\/span> left in the game(?: · |<span class=\"lon\"><span class=\"lsep\"> · <\/span>)on track for/.test(h) /* (1.70.10 (b): \" · on track for X\" in its own span, the tile head's big number on its own line — the words as they were) */, txt(h)]; });
  T('10b. …not in the clock\'s yellow: the tiles\' time left in the head\'s own grey', () => [/color:\s*var\(--dim\)/.test(ruleOf('.lhd .lc:not(.stp)')), ruleOf('.lhd .lc:not(.stp)')]); // (1.70.12, fix rounds 4–5 moved this pin: a stopped clock left out of the rule (U-N1), and the running head clock one step lighter than the stopped one's --mute — --dim, U-N3; 1.70.7 had it inherit the tile's colour)
}

// F16 — the working line's sub-line: the game and the step's number
{
  const S = L();
  T('16a. under "Picking against the lines…": "RIV @ LKP · step 3 of 3" — not "Reading Real\'s data, then asking Claude"', () => { set(S, rec(), G(), 'busy'); S.cur.step = 'Picking against the lines — the reading itself is done'; return [S.workSubTxt() === 'RIV @ LKP · step 3 of 3', S.workSubTxt()]; });
  T('16b. the steps: Real\'s data 1, Claude\'s reading and its check 2, the picks 3', () => { const n = t => (S.workStepN(t) || [0])[0]; return [n('Reading both teams') === 1 && n('Claude is reading the game (no odds)') === 2 && n('Checking the reading\'s numbers against each other') === 2 && n('Picking against the lines again, with your model') === 3, '']; });
  T('16c. the render\'s wait says it (workSubTxt), and the in-place line its step\'s number', () => [/\$\{esc\(workSubTxt\(\)\)/.test(SRC) && /step \$\{sn\[0\]\} of \$\{sn\[1\]\} · /.test(SRC), '']);
}

// F26 / F27 — the list's head, the Games bar's pager
T('26. a list\'s head names it without a 🎯 of its own', () => [/return `\$\{esc\(multiName\(s\)\)\} · \$\{d\}\/\$\{s\.games\.length\} read`;/.test(SRC) && !/return `🎯 \$\{esc\(multiName/.test(SRC), '']);
{
  const S = L();
  T('27. the Games bar\'s pager: "game 1 of 3", with a title — not "1/3"', () => { S.cur.key = 'nba:1'; const rows = [{ k: 'nba:1', sec: 'live' }, { k: 'nba:2', sec: 'next' }, { k: 'nba:3', sec: 'done' }]; const h = S.glHeadHtml(rows); return [/<span class="gpos" title="[^"]+">game 1 of 3<\/span>/.test(h), (/<span class="gpos"[^]*?<\/span>/.exec(h) || [h])[0]]; });
}

// F37 / F38 — the phone's chrome
T('37. in play the games take no line of the page and the find box none (1.82.0: chips of one row; 1.83.8: the games are Game\'s own menu, over the page, and the box is opened by ⌕ in the game\'s row: lkFindOn)', () => { const g = rules.find(([s]) => s === '.gl'); return [!!g && /position:absolute/.test(g[1]) && /const lkFindOn = \(\) => \(view\.lkFind != null \? !!view\.lkFind : !phoneIs && !\(cur\.game && \(isLive\(cur\.game\)/.test(SRC), g && g[1]]; });
{
  const S = L({ settings: { phone: 'on' } });
  const mkBox = () => { const box = { children: [] }; box.insertBefore = (n, ref) => { box.children = box.children.filter(c => c !== n); const i = ref ? box.children.indexOf(ref) : -1; if (i < 0) box.children.push(n); else box.children.splice(i, 0, n); n.box = box; };
    Object.defineProperty(box, 'firstElementChild', { get: () => box.children[0] || null }); Object.defineProperty(box, 'firstChild', { get: () => box.children[0] || null }); return box; };
  const el = cls => { const e = { className: cls, innerHTML: '', remove() { if (e.box) e.box.children = e.box.children.filter(c => c !== e); } };
    e.classList = { contains: c => e.className.split(' ').includes(c), add: c => { if (!e.classList.contains(c)) e.className += ' ' + c; } };
    Object.defineProperty(e, 'nextSibling', { get: () => { const b = e.box; const i = b ? b.children.indexOf(e) : -1; return i >= 0 ? b.children[i + 1] || null : null; } }); return e; };
  const lay = g => { const box = mkBox(), hl = el('headline'), tabs = el('tabs'), foot = el('foot'); for (const x of [hl, tabs, foot]) box.insertBefore(x, null); S.cur.game = g; S.footTop(box); return box.children.map(x => x.className.split(' ')[0]).join(','); };
  T('38. on a phone before the start the foot goes under the tiles, as in play', () => { const o = lay(G()); return [o === 'headline,foot,tabs', o]; });
  // (1.82.0, the look: the three cells come first everywhere — the buttons under them at a final too)
  T('38b. (guard) in play the same; at a final too', () => { const a1 = lay(G(LIVE)), f = lay(G({ ...LIVE, status: 'Final', periodName: 'Final' })); return [a1 === 'headline,foot,tabs' && f === 'headline,foot,tabs', `${a1} | ${f}`]; });
}
done();
