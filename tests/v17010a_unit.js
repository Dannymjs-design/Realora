// 1.70.10 (a) — the design phase's main panel: the head, the chrome, the states, ⚙ 📈 🔧 and the shared primitives. Display only.
// a1 ⚙'s ▸ a 7 × 20 px tap inside the setting's label; a2 no score or clock in play with no reading; a3 the head's step sentence cut and said
// twice; a4 the free look led by its pre-game line in play; a5 no start time before the start; a6 "Coin flip" at a final; a8 the desktop's
// chrome before the tiles in play; a9 ⚙'s paragraphs; a10 📈's explainer before its one fact; a11 🔧's counts inside a paragraph (the copied
// report byte for byte as it was); a12 the head's ⧉ / 🎯; a13 dimmed words in a selected switch segment; a14 the phone's chrome numbers at
// 11 px; a15 lone words; b's NEEDS the head's projected score cut 26 px on a phone. Each check fails on the base (RP_FILE=<a copy of 1.70.9>),
// but the guards.
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + e.message]; } check(what, !!r[0], r[1]); };
const a0 = SRC.indexOf('const CSS = `'), CSS = a0 > 0 ? SRC.slice(a0, SRC.indexOf('\n  `;', a0)) : '';
const rules = []; { const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(CSS))) rules.push([m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' '), m[2]]); }
const ruleOf = sel => rules.filter(([s]) => s.split(/\s*,\s*/).includes(sel)).map(([, b]) => b).join(';');
const txt = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const fnSrc = name => { const i = SRC.indexOf(`  function ${name}(`); return i < 0 ? '' : SRC.slice(i, SRC.indexOf('\n  }\n', i)); };

T('0. (guard) the stylesheet is read', () => [CSS.length > 20000 && rules.length > 500, `${CSS.length} chars`]);

const NAMES = ['headHtml', 'cur', 'view', 'settings', 'footTop', 'settingsHtml', 'onClick', 'recordHtml', 'diagHtml', 'diagReport', 'note', 'diag', 'VER'];
const L = (store = {}, file = FILE) => { const src = fs.readFileSync(file, 'utf8'); const N = NAMES.filter(n => new RegExp(`(function|const|let) ${n}\\b`).test(src)); try { return load(N, { settings: { minConf: 60, open: true, apiKey: 'sk-ant-test', ...(store.settings || {}) } }, { file }); } catch (e) { return { err: e.message }; } };
const rec = (sport = 'nba', pp = { away: 111.4, home: 115.2 }, lab = 'RIV @ LKP', wp = 62) => ({ sport, label: lab, at: Date.now() - 3600e3, names: null, pred: { summary: 's', projected_points: pp, winner: { team: 'LKP', win_probability: wp, projected_score: `RIV ${pp.away} - LKP ${pp.home}` }, team_picks: [], player_props: [], player_projections: [] } });
const G = (o = {}) => ({ id: 1, status: 'Scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0, awayTeam: { key: 'RIV' }, homeTeam: { key: 'LKP' }, ...o });
const LIVE = { status: 'In progress', period: 3, periodName: '3rd Quarter', timeRemainingMinutes: 5, timeRemainingSeconds: 10, awayTeamScore: 81, homeTeamScore: 77 };
const FINAL = { ...LIVE, status: 'Final', periodName: 'Final', awayTeamScore: 112, homeTeamScore: 118 };
const set = (S, r, g, phase = 'done', sport = 'nba') => { S.cur.phase = phase; S.cur.data = r; S.cur.game = g; S.cur.sport = r ? r.sport : sport; S.cur.key = `${S.cur.sport}:1`; S.view.open = true; };
const bOf = h => { const m = /<b(?: title="([^"]*)")?(?: class="([^"]*)")?>([\s\S]*?)<\/b>/.exec(String(h)); return m ? { title: m[1] || '', cls: m[2] || '', html: m[3] } : null; };

// a2 — in play with no reading: the score and the clock in the head
{
  const S = L({ settings: { apiKey: '' } });
  T('a2a. no key, a game in play: the head says Real\'s score and clock ("RIV 81-77 LKP · Q3 5:10") beside "Add your Claude API key"', () => { set(S, null, G(LIVE), 'nokey'); const h = S.headHtml(); return [/class="hsc"/.test(h) && /RIV 81-77 LKP · Q3/.test(txt(h)) && /Add your Claude API key/.test(txt(h)), txt(h)]; });
  T('a2b. one dot, the live score\'s own red one: none beside the row Game · Stats · Lists, which has its own (1.87.2: that row stands with no key too)', () => { set(S, null, G(LIVE), 'nokey'); const h = S.headHtml(); return [!/class="dot/.test(h) && /class="hsc"[^>]*><i><\/i>/.test(h), h.slice(0, 160)]; });
  const P = L({ settings: { phone: 'on' } });
  T('a2c. the first reading of a game in play being made, on a phone: the score in the head, the step in the strip', () => { set(P, null, G(LIVE), 'busy'); P.cur.step = 'Reading both teams'; const h = P.headHtml(); return [/class="hsc"/.test(h) && /class="hpk"/.test(h), txt(h)]; });
  T('a2d. (guard) before the start and with no reading: no score', () => { set(S, null, G(), 'nokey'); return [!/RIV 0-0 LKP/.test(txt(S.headHtml())), txt(S.headHtml())]; });
}

// a3 — the head while a reading is made: the state, the game, the step's number — the sentence in its hover
{
  const S = L();
  T('a3a. "Reading · RIV @ LKP · step 3 of 3" — not the step\'s whole sentence, which is the working line\'s and the hover\'s', () => { set(S, rec(), G(), 'busy'); S.cur.step = 'Picking against the lines — the reading itself is done'; const b = bOf(S.headHtml()); return [b && txt(b.html) === 'Reading · RIV @ LKP · step 3 of 3' && /Picking against the lines/.test(b.title), b]; });
  T('a3a2. …beside a5\'s start time the game is left to the working line: "Reading · step 3 of 3" (one line on a desktop)', () => { const at = new Date(); at.setHours(19, 30, 0, 0); set(S, rec(), G({ dateTime: at.toISOString() }), 'busy'); S.cur.step = 'Picking against the lines — the reading itself is done'; const b = bOf(S.headHtml()); return [b && txt(b.html) === 'Reading · step 3 of 3', b]; });
  T('a3b. …"Paused" when the run is paused (the same branch, its own word)', () => [/\$\{pausedCls\(\) \? 'Paused' : 'Reading'\}\$\{nm \? ` · \$\{esc\(nm\)\}` : ''\} · step \$\{sn\[0\]\} of \$\{sn\[1\]\}/.test(SRC), '']);
  T('a3c. (guard) in play beside the score it stays 1.70.7\'s "Updating · step 1 of 3"', () => { set(S, rec(), G(LIVE), 'busy'); S.cur.step = 'Reading both teams'; const b = bOf(S.headHtml()); return [b && txt(b.html) === 'Updating · step 1 of 3', b]; });
  T('a3d. the working line\'s first line never leaves a word alone (text-wrap: pretty)', () => [/text-wrap:\s*pretty/.test(ruleOf('.wait > div > div:first-child')), ruleOf('.wait > div > div:first-child')]);
}

// a4 — the free look in play: the model from here first, its ± with its total
{
  const f = fnSrc('flHtml');
  T('a4a. "Model from here" drawn before the "Before tip:" line', () => { const i = f.indexOf('<b>Model from here:</b>'), j = f.indexOf('Before ${flStartWord'); return [i > 0 && j > 0 && i < j, [i, j]]; });
  T('a4b. …"total 241 (±13)" kept on one line (.nwr), the words flWords\' own', () => [/replace\(\/total \[\^·\]\*\?\\\(±\[\^\)\]\*\\\)\/, m => `<span class="nwr">\$\{m\}<\/span>`\)/.test(f), '']);
  T('a4c. (guard) the heading\'s words as 1.65.0 (h) wrote them', () => [/<b>Free look<\/b> · the script's own \$\{soc \? 'goals' : 'scoring'\} model, no Claude call/.test(f), '']);
}

// a5 — before the start: the start time, static, as a list row says it
{
  const S = L(), at = new Date(); at.setHours(19, 30, 0, 0);
  T('a5a. before the start the head leads with the start time ("7:30 PM", a .hsc.pre chip), the head\'s words beside it', () => { set(S, rec(), G({ dateTime: at.toISOString() })); const h = S.headHtml(), b = bOf(h); return [/<span class="hsc pre"[^>]*>7:30\s?PM<\/span>/.test(h) && b && /proj\. RIV 111–115 LKP/.test(b.html) && !/class="hpk"/.test(h), h.slice(0, 260)]; });
  T('a5b. (guard) …no timer: the chip has no clock class tickLiveNow reads', () => { set(S, rec(), G({ dateTime: at.toISOString() })); const h = S.headHtml(); return [!/hsc pre[^>]*>[^<]*<span class="hgclk/.test(h) && !/data-(go|cw|h)=/.test((/<span class="hsc pre"[^>]*>/.exec(h) || [''])[0]), '']; });
  const P = L({ settings: { phone: 'on' } });
  T('a5c. on a phone the pick stays in the head\'s row (no strip) — the head\'s words may wrap to two lines, never cut sideways', () => { set(P, rec('soccer', { away: 1.24, home: 1.36 }, 'NBR @ CSU'), G({ dateTime: at.toISOString() })); const h = P.headHtml(); return [/hsc pre/.test(h) && !/class="hpk"/.test(h) && /-webkit-line-clamp:\s*2/.test(ruleOf('.head b:not(.hpk)')) && /white-space:\s*normal/.test(ruleOf('.head b:not(.hpk)')), txt(h)]; });
  T('a5d. (guard) none without a start from Real, in play or at the final', () => { set(S, rec(), G()); const a = S.headHtml(); set(S, rec(), G({ ...LIVE, dateTime: at.toISOString() })); const b = S.headHtml(); set(S, rec(), G({ ...FINAL, dateTime: at.toISOString() })); const c = S.headHtml(); return [![a, b, c].some(x => /hsc pre/.test(x)), '']; });
}

// b's NEEDS — the head's projected score never cut sideways
T('b1. the head\'s projected score whole on one line (.psc nowrap inside a head that wraps to two lines at most; folded: one)', () => [/white-space:\s*nowrap/.test(ruleOf('.head b .psc')) && /-webkit-line-clamp:\s*1/.test(ruleOf('.wrap.ph.shut .head b:not(.hpk)')), '']);

// a6 — a coin-flip call at a final: the Winner tile's own words
{
  const S = L();
  T('a6a. at a final a flip call says "leaned LKP" (1.70.7 F39\'s words), "Coin flip" in its hover', () => { set(S, rec('nba', undefined, 'RIV @ LKP', 52), G(FINAL)); const h = S.headHtml(), b = bOf(h); return [b && /^leaned LKP$/.test(txt(b.html)) && /coin flip/i.test(b.title), txt(h)]; });
  T('a6b. (guard) a final with no winner the panel can read (level, not soccer) keeps "Coin flip" (1.70.7 review R2)', () => { set(S, rec('nba', undefined, 'RIV @ LKP', 52), G({ ...FINAL, awayTeamScore: 112, homeTeamScore: 112 })); const b = bOf(S.headHtml()); return [b && /Coin flip/.test(txt(b.html)), b]; });
  T('a6c. (guard) a winner at the bar at a final as before ("LKP 62%")', () => { set(S, rec(), G(FINAL)); const b = bOf(S.headHtml()); return [b && /LKP 62%/.test(txt(b.html)), b]; });
}

// a8 — on a desktop in play: the foot under the tiles, the find box's chips folded until used
{
  const S = L();
  const mkBox = () => { const box = { children: [] }; box.insertBefore = (n, ref) => { box.children = box.children.filter(c => c !== n); const i = ref ? box.children.indexOf(ref) : -1; if (i < 0) box.children.push(n); else box.children.splice(i, 0, n); n.box = box; };
    Object.defineProperty(box, 'firstElementChild', { get: () => box.children[0] || null }); Object.defineProperty(box, 'firstChild', { get: () => box.children[0] || null }); return box; };
  const el = cls => { const e = { className: cls, innerHTML: '', remove() { if (e.box) e.box.children = e.box.children.filter(c => c !== e); } };
    e.classList = { contains: c => e.className.split(' ').includes(c), add: c => { if (!e.classList.contains(c)) e.className += ' ' + c; } };
    Object.defineProperty(e, 'nextSibling', { get: () => { const b = e.box; const i = b ? b.children.indexOf(e) : -1; return i >= 0 ? b.children[i + 1] || null : null; } }); return e; };
  const lay = g => { const box = mkBox(), hl = el('headline'), tabs = el('tabs'), foot = el('foot'); for (const x of [hl, tabs, foot]) box.insertBefore(x, null); S.cur.game = g; S.footTop(box); return box.children.map(x => x.className.split(' ')[0]).join(','); };
  T('a8a. a desktop in play: the foot under the tiles, still above the tabs', () => { const o = lay(G(LIVE)); return [o === 'headline,foot,tabs', o]; });
  // (1.82.0, the look: the three cells come first everywhere — a desktop before the start and at a final too)
  T('a8b. (guard) a desktop before the start and at a final: under the tiles too', () => { const a = lay(G()), f = lay(G(FINAL)); return [a === 'headline,foot,tabs' && f === 'headline,foot,tabs', `${a} | ${f}`]; });
  T('a8c. the find box and its chips folded in play until they are asked for — on either device (1.82.0, the look: behind the "Find" chip, the box too)', () => [/const lkFindOn = \(\) => \(view\.lkFind != null \? !!view\.lkFind : !phoneIs && !\(cur\.game && \(isLive\(cur\.game\) \|\| playedOut\(cur\.game\)\)\)\) \|\| !!String\(view\.find \|\| ''\)\.trim\(\);/.test(SRC), '']);
}

// a1 / a9 — ⚙: the ▸ a 44 px tap on a phone without growing; the keys' lines lead with their names
{
  T('a1a. ⚙\'s ▸ takes a bigger tap through ::after (the row and the button\'s box unchanged)', () => [/position:\s*relative/.test(ruleOf('.chk .exb')) && /inset:\s*-7px -8px/.test(ruleOf('.chk .exb::after')) /* (1.70.10, the reviews' U11: -7 px up and down on a desktop — at -10 one line's ▸ took the bottom of the one above) */, ruleOf('.chk .exb::after')]);
  T('a1b. …44 px tall on a phone, 39 wide (the ▸ 7 × 20 and 4 px a side: 20 + 2 × 12 tall, 15 + 2 × 12 wide — no more, or a ▸ at the right edge passes the body\'s 12 px padding)', () => { const m = /inset:\s*-(\d+)px(?:\s+-(\d+)px)?/.exec(ruleOf('.wrap.ph .chk .exb::after')); const v = m && +m[1], h = m && +(m[2] || m[1]); return [m && 20 + 2 * v >= 42 /* (1.70.10, the reviews' U11: -11 px up and down — at -13 one line's ▸ took the next line's; 42 px tall) */ && 15 + 2 * h >= 34 && h <= 12 && /padding:\s*0 4px/.test(ruleOf('.chk .exb')), ruleOf('.wrap.ph .chk .exb::after')]; });
  const S = L(); let h = ''; try { S.view.settings = true; h = S.settingsHtml(); } catch (e) { h = 'threw ' + e.message; }
  T('a9a. the backup key\'s line leads with its name; the rest one tap away (a z: fold, never stored), every word still in the page', () => [/<div class="small dim kxf">Backup API key \(optional\)<span class="cxd" hidden> — used only when Anthropic turns the first one down[^]*?must come from another account\.<\/span> <button class="lnk exb" data-act="exFold" data-k="z:set:apiKey2"/.test(h), '']);
  T('a9b. …the key\'s own line the same: "Claude API key (from console.anthropic.com)." then its fold', () => [/<div class="small dim kxf">Claude API key \(from console\.anthropic\.com\)\.<span class="cxd" hidden> It's kept in Tampermonkey's storage and only sent to Anthropic — realapp\.com can't see it\.<\/span>/.test(h.replace(/&#39;/g, "'")), '']);
  T('a9c. …its ▸ opens it in place (onClick finds the .kxf line)', () => {
    const cxd = { hidden: true }, line = { querySelector: q => (q === '.cxd' ? cxd : null) }, attrs = { 'aria-expanded': 'false' };
    const t = { dataset: { act: 'exFold', k: 'z:set:apiKey2' }, getAttribute: k => attrs[k] ?? null, setAttribute: (k, v) => { attrs[k] = v; }, textContent: '▸', closest: q => (q === '.kxf' ? line : q === 'label.chk' ? null : /data-act/.test(q) ? t : null) };
    try { S.onClick({ target: t }); } catch { /* checked below */ }
    return [cxd.hidden === false && attrs['aria-expanded'] === 'true' && t.textContent === '▾', JSON.stringify(attrs)];
  });
  T('a9d. ⚙\'s words 12.5 px on a phone, no word alone on a line (a15)', () => [/font-size:\s*12\.5px/.test(ruleOf('.wrap.ph [data-view="settings"] .small')) && /text-wrap:\s*pretty/.test(ruleOf('[data-view="settings"] .small')) && /text-wrap:\s*pretty/.test(ruleOf('.wibox .small')) && /text-wrap:\s*pretty/.test(ruleOf('.msg')), '']);
}

// a10 — 📈: the record (or its empty line) before "How games are graded"
{
  const S = L({ settings: { learn: true } }); let h = ''; try { h = S.recordHtml(); } catch (e) { h = 'threw ' + e.message; }
  T('a10. with nothing graded, "Nothing graded yet" comes before the explainer', () => { const i = h.indexOf('Nothing graded yet'), j = h.indexOf('How games are graded'); return [i > 0 && j > 0 && i < j, [i, j]]; });
}

// a11 — 🔧: the verdict and counts first, how they are counted in the report's fold; the copied report byte for byte
{
  const S = L(); let h = ''; try { S.note('A test kind', 'a detail'); h = S.diagHtml(); } catch (e) { h = 'threw ' + e.message; }
  T('a11a. the requests line leads with its counts, "how they are counted" in "What this report is"', () => { const why = (/<div class="why">(?:(?!<div class="why">)[\s\S])*?Requests the script itself made[\s\S]*?<\/div>/.exec(h) || [''])[0]; const fold = (/What this report is[\s\S]*?<div class="exw"[^>]*>([\s\S]*?)<\/div>/.exec(h) || [])[1] || ''; return [/Requests the script itself made/.test(why) && !/OPTIONS line/.test(why) && /OPTIONS line in the browser's network log is the browser asking permission ahead of a read, not a write/.test(fold), why.slice(0, 200)]; });
  T('a11b. (guard) 🔧 keeps every button (look_unit\'s and 1.70.6\'s list)', () => { const acts = [...h.matchAll(/data-act="([^"]+)"/g)].map(m => m[1]).sort().join(','); return [acts === 'btFile,closeDiag,diagClear,diagCopy,exFold', acts]; });
  const base = process.env.RP_BASE || '';
  T('a11c. (guard) the report the owner copies — diagReport — is byte for byte what it was (compared with the copy in RP_BASE when given)', () => {
    const r = String(S.diagReport()); if (!base) return [/^REALORA PROBLEM REPORT · v/.test(r) && /^Requests the script itself made since /m.test(r) && /OPTIONS line/.test(r) === /OPTIONS line/.test(SRC.slice(SRC.indexOf('function diagReport('), SRC.indexOf('function diagReport(') + 8000)), 'no RP_BASE: its shape']; // (1.81.0: the owner: "change panel name to Realora")
    const B = L({}, base); B.note('A test kind', 'a detail'); const rb = String(B.diagReport()).replace(/ · v[\d.]+ · /, ' · v · '), rm = r.replace(/ · v[\d.]+ · /, ' · v · ');
    const norm = x => x.replace(/\d{1,2}\/\d{1,2}\/\d{4}/g, 'D').replace(/\d{1,2}:\d{2}(?::\d{2})?(?:\s?[AP]M)?/g, 'T'); // (the clock of each load's own moment)
    return [norm(rb) === norm(rm), norm(rm).split('\n').find((l, i) => l !== norm(rb).split('\n')[i]) || 'same'];
  });
}

// a12 / a13 / a14 — the shared primitives
{
  const lum = hx => { const c = [1, 3, 5].map(i => parseInt(hx.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const mix = (fg, bg, a) => '#' + [1, 3, 5].map(i => Math.round(a * parseInt(fg.slice(i, i + 2), 16) + (1 - a) * parseInt(bg.slice(i, i + 2), 16)).toString(16).padStart(2, '0')).join('');
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const pin = rules.filter(([s]) => s === '.pin').map(([, b]) => b).join(';'), op = +((/opacity:\s*([\d.]+)/.exec(pin) || [])[1] || 0);
  T('a12a. the head\'s ⧉ / 🎯 at 4.5:1 or more on the head (--dim at the pin\'s opacity on --head)', () => { const r = ratio(mix('#9ba2ae', '#111318', op), '#111318'); return [r >= 4.5, r.toFixed(2)]; });
  T('a12b. …24 px wide at least, the head no taller (its padding taken back by a margin)', () => [/min-width:\s*24px/.test(pin) && /padding:\s*3px 5px/.test(pin) && /margin:\s*-3px 0/.test(pin), pin]);
  T('a13a. words inside the selected segment of a switch white on its blue (4.6:1), not dimmed (3.1–3.6:1)', () => { const r1 = ruleOf('.sw button.on .dim'), r2 = ruleOf('.sw button.on .lmn'); return [/opacity:\s*1\b/.test(r1) && /opacity:\s*1\b/.test(r2) && ratio('#ffffff', '#2f6fe0') >= 4.5, `${r1} | ${r2}`]; });
  T('a13b. the Props switch\'s count on its own ground at 4.5:1 or more (c\'s NEEDS)', () => { const o = +((/opacity:\s*([\d.]+)/.exec(ruleOf('.lmsw .lmn')) || [])[1] || 0), r = ratio(mix('#9ba2ae', '#15171c', o), '#15171c'); return [r >= 4.5, r.toFixed(2)]; });
  T('a14. the games\' menu\'s last row (its record, "All games") 13 px and the foot\'s words 12 px', () => [/font-size:\s*13px/.test(ruleOf('.glt')) /* (1.83.8: the counts went with the bar; what is left of its words is in the menu under Game) */ && /font-size:\s*12px/.test(ruleOf('.wrap.ph .ftop > .small')), '']);
}

done();
