// 1.70.7 (C) — the second critique's findings on the cards and live boxes (Dec 20 2026; the user: "Lets do it all"). Display only:
// no request, nothing new to Claude, Edge, the review, the learners or the problem log; the ★ elements stay .nolog. Each check below
// fails on 1.70.6 (RP_FILE=<its copy>, e.g. `git show 63c0bf6:real-predictor.user.js`), but the guards.
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + e.message]; } check(what, !!r[0], r[1]); };
const a0 = SRC.indexOf('const CSS = `'), CSS = a0 > 0 ? SRC.slice(a0, SRC.indexOf('\n  `;', a0)) : '';
const rules = []; { const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(CSS))) rules.push([m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' '), m[2]]); }
const rule = sel => rules.filter(([s]) => s === sel).map(([, b]) => b).join(';');
const fnSrc = (head) => { const i = SRC.indexOf(head); if (i < 0) return ''; const j = SRC.indexOf('\n  }\n', i); return SRC.slice(i, j < 0 ? i + 4000 : j); };
// a loader that leaves out a name the copy doesn't have, so a base build reports rather than crashes
const has = n => new RegExp(`(?:const|let|function)\\s+${n.replace(/^~/, '')}\\b`).test(SRC);
const L = (names, store = {}) => load(names.filter(has), store, { file: FILE });

T('0. (guard) the stylesheet is read', () => [CSS.length > 20000 && rules.length > 500, `${CSS.length} chars`]);

// F6 — a row's line name and its % never in two colours: the card's Over / Under words in the text colour (the % alone carries the grade),
// the tile's at-bar line name in its own %'s grade
T('F6a. a card\'s Over / Under words take the text colour, not green / orange beside a graded %', () => [/color:\s*var\(--txt\)/.test(rule('.lbl :is(.over,.under)')), rule('.lbl :is(.over,.under)')]);
T('F6b. the tile\'s line at your bar has no fixed green beside an orange % — its name is white, the grade is its %\'s and its ring\'s alone (1.82.0, the look: a colour of the scale is only ever on a chance; its name took the %\'s grade before)', () => [!/\.ldr \.sf[^{}]*\.ll\{/.test(CSS) && /color:var\(--txt\)/.test(rule('.ldr :is(b,.ll)')) && ['a', 'b', 'c', 'd', 'f'].every(k => new RegExp(`color:\\s*var\\(--g${k}\\)`).test(rule(`.g-${k}`))) && /conic-gradient\(currentColor/.test(rule('.lkc::before')) /* (its % by its grade, the ring by the %'s own colour) */, rule('.ldr :is(b,.ll)')]);

// F7 — "lost" red, never the orange of "below your bar"
T('F7a. no "lost" drawn in .under (the orange) anywhere', () => [!/'lost' \? 'under'/.test(SRC) && !/=== 'won' \? 'over' : 'under'/.test(SRC), '']);
T('F7b. ★ rows and the drop strip mark a lost line .loss (red), inside the ★ elements as before', () => { const n = (SRC.match(/'lost' \? 'loss'/g) || []).length; return [n >= 3 && /\.loss\s*\{[^}]*var\(--bad\)/.test(CSS), `${n} places`]; });

// F9 — the score chip on a live card only when its reading's score isn't the game's now
{
  const S = L(['lbSameNow', 'cur']);
  const g = { id: 7, status: 'In Progress', awayTeamScore: 81, homeTeamScore: 77 };
  T('F9a. an in-game reading made at the score now: no chip (lbSameNow true)', () => { if (!S.lbSameNow) return [false, 'no lbSameNow']; S.cur.game = g; S.cur.preds = { pre: { at: 1 } }; return [S.lbSameNow({ live: { away: 81, home: 77 } }) === true, '']; });
  T('F9b. …the score has moved since: the chip stays (lbSameNow false); a pre-game reading is never "the same"', () => { if (!S.lbSameNow) return [false, 'no lbSameNow']; S.cur.game = { ...g, homeTeamScore: 79 }; const pre = { at: 1 }; S.cur.preds = { pre }; return [S.lbSameNow({ live: { away: 81, home: 77 } }) === false && S.lbSameNow(pre) === false, '']; });
  T('F9c. the Live board\'s card asks it before drawing the reading\'s chip', () => [/lbSameNow\(rec\) \? '' : `<span class="badge2"/.test(fnSrc('function lbRowHtml(')), '']);
}

// F13 — the chips' key, open where first seen, folded once read, kept in storage
{
  const st = {};
  const S = L(['chipKeyHtml', 'view'], st);
  T('F13a. first sight: the key in words, with "Got it"', () => { if (!S.chipKeyHtml) return [false, 'no chipKeyHtml']; const h = S.chipKeyHtml(); return [/＋ add to your combo · ☆ I took it · ◎ watch your line/.test(h) && /Got it/.test(h) && /data-act="exFold" data-k="chips"/.test(h), h]; });
  // (1.70.7's review: the fold is written by its tap alone — onClick —, never while drawing, so two tabs never rewrite it on every draw)
  T('F13b. "Got it" folds it to one line and keeps that in storage (exKeep) by its tap, not for the tab alone — never written while drawing', () => { if (!S.chipKeyHtml) return [false, 'no chipKeyHtml']; const oc = fnSrc('  function onClick('), ex = fnSrc('  function exOn('); const tap = /EX_PIN\.has\(k\)\) \{ try \{ gs\(EX_KEEP/.test(oc) && !/gs\(EX_KEEP/.test(ex); S.view.exOpen = { chips: false }; const h0 = S.chipKeyHtml(), drawWrote = !!(st.exKeep && 'chips' in st.exKeep); st.exKeep = { chips: 0 }; S.view.exOpen = {}; const h = S.chipKeyHtml(); return [tap && !drawWrote && !/add to your combo/.test(h0) && !/add to your combo/.test(h) && /▸ ＋ ☆ ◎/.test(h), JSON.stringify({ tap, drawWrote })]; });
  T('F13c. a new tab (a reload) opens it folded, though its 3 minutes are not over', () => { const S2 = L(['chipKeyHtml'], { exKeep: { chips: 0 }, exSeen: { chips: Date.now() } }); if (!S2.chipKeyHtml) return [false, 'no chipKeyHtml']; const h = S2.chipKeyHtml(); return [/▸ ＋ ☆ ◎/.test(h) && !/add to your combo/.test(h), h]; });
  T('F13d. drawn on the Live board, Team picks and Props', () => { const n = (SRC.match(/chipKeyHtml\(\)/g) || []).length; return [n >= 3 && /if \(!FQ && TP\.show\.length\) body = chipKeyHtml\(\) \+ body;/.test(SRC), `${n} places`]; });
}

// F14 — "≡ 2" in words
T('F14. the readings fold says "≡ 2 readings", not "≡ 2"', () => [/≡ \$\{have\.length\} \$\{have\.length === 1 \? 'reading' : 'readings'\}/.test(SRC), '']);

// F15 — "Main risk · GAME SCRIPT" in sentence case
{
  const S = L(['rkName']);
  T('F15a. a risk\'s name in sentence case: "the game script"', () => [S.rkName && S.rkName('GAME SCRIPT', null) === 'the game script', S.rkName && S.rkName('GAME SCRIPT', null)]);
  T('F15b. …a team\'s key and xG kept as written', () => [S.rkName && S.rkName('OKC SHOOTING', { names: { a: ['OKC'], h: ['DEN'] } }) === 'the OKC shooting' && S.rkName('XG LUCK', null) === 'the xG luck', S.rkName && S.rkName('OKC SHOOTING', { names: { a: ['OKC'], h: ['DEN'] } })]);
  T('F15c. the card\'s fold and the watched line say "Main risk: the …", the colon a span of its own (no " · ")', () => [/'Main risk' : [^]*<\/b>\$\{name \? `<span class="rkc">:<\/span>/.test(fnSrc('function riskHtml(')) && /rkName\(ky\(name, rec\), rec\)/.test(SRC) && /<b>Main risk<\/b>\$\{R\.name \? `<span class="rkc">:<\/span>[^`]*rkName\(ky\(R\.name, rec\), rec\)/.test(SRC) && !/Main risk<\/b>\$\{R\.name \? ` · /.test(SRC), '']);
}

// F20 — "Same call"'s ▸ clear of its words on a phone
T('F20. on a phone the "Same call" row leaves room on its right for ▸', () => { const m = /padding-right:\s*(\d+)px/.exec(rule('.wrap.ph .sfd>.rkh')); return [m && +m[1] >= 20, rule('.wrap.ph .sfd>.rkh')]; });

// F21 — Wait for the drop: "→" said once; a line at the totals bar never pointed on; names whole
{
  const S = L(['scalpCallHtml']);
  const long = 'Shai Gilgeous-Alexander Points + Rebounds + Assists';
  const h = S.scalpCallHtml ? S.scalpCallHtml([{ mk: long, pk: 'Over 41.5', pct: 72, to: 'Over 38.5' }, { mk: 'Total Points', pk: 'Under 230.5', pct: 88, rng: true }]) : '';
  T('F21a. a market\'s name whole, never cut to 30 letters with …', () => [h.includes(long) && !h.includes('…'), h.slice(0, 300)]);
  T('F21b. what "→" means, said once on the strip', () => [/→ the line at \d+%/.test(h) /* (1.84.27: shorter) */, h.slice(0, 300)]);
  T('F21c. a line already at the totals bar says it is inside its range — no → to another line', () => [/Under 230\.5<\/b> <span class="g-[a-f]">88%<\/span> <span class="dim">· inside its likely range<\/span>/.test(h), h]);
  T('F21d. scalpHtml names no line to go to for one at the totals bar', () => [/okT && !\(x\.pct >= TB\)/.test(fnSrc('function scalpHtml(')), '']);
}

// F22 — "Game scripts now" neutral unless a script rose against a pick
T('F22. osLiveHtml\'s frame is calm unless one of its lines warns', () => [/osnow\$\{warn \? '' : ' calm'\}/.test(fnSrc('function osLiveHtml(')) && /border-color:\s*var\(--line\)/.test(rule('.oscall.calm')), rule('.oscall.calm')]);

// F33 — an empty Props tab: no "Main lines 0 / Alt lines only 0" toggle
{
  const S = L(['lmSwHtml', 'cur']);
  T('F33. no props either way: the toggle isn\'t drawn', () => { S.cur.sport = 'soccer'; const r = { sport: 'soccer', at: Date.now(), pred: { player_props: [], team_picks: [] } }; const h = S.lmSwHtml('props', r); return [h === '', h]; });
  T('F33b. (guard) with no reading to count it still draws', () => [/Main lines/.test(S.lmSwHtml('props', null)), '']);
}

// F35 — an empty chat: one dim line, not a dashed box
{
  const S = L(['chatTalkHtml', 'cur']);
  T('F35. no chat read yet: one dim line, no dashed .watch box', () => { S.cur.sport = 'nba'; S.cur.game = { id: 9, status: 'Scheduled', dateTime: new Date(Date.now() + 5 * 3600e3).toISOString() }; const h = S.chatTalkHtml({ sport: 'nba', pred: { player_props: [] } }); return [/chatv0/.test(h) && !/class="watch/.test(h) && /read from an hour before the start/.test(h), h]; });
}

// F36 — one word on screen: "safer line"
T('F36a. the line toggle says "Safer lines only", not "Alt lines only"', () => { const S = L(['lmSwHtml']); const h = S.lmSwHtml('props', null); return [/Safer lines only/.test(h) && !/Alt lines only/.test(h), h]; });
T('F36b. no card tag " · alt" left (the games list\'s legs are the lists\' own)', () => { const out = SRC.replace(fnSrc('function multiLegHtml('), ''); const n = (out.match(/' · alt'/g) || []).length; return [n === 0 && (SRC.match(/' · safer line'/g) || []).length >= 10, `${n} left`]; });

// F40 — ☆ the same tap area on a phone as ◎ and ＋
T('F40. on a phone ☆ (.mbc) has a 44 px tap area (11 px above and below its 22)', () => [/top:\s*-11px/.test(rule('.wrap.ph .mbc::after')) && /bottom:\s*-11px/.test(rule('.wrap.ph .mbc::after')) && /position:\s*relative/.test(rule('.wrap.ph .mbc')), rule('.wrap.ph .mbc::after')]);
T('F40b. (guard) the ★ button itself as it was: 22 px wide and high', () => [/width:\s*22px/.test(rule('.mbc')) && /height:\s*22px/.test(rule('.mbc')), rule('.mbc')]);

done();
