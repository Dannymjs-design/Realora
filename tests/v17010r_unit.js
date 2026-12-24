// 1.70.10 — the reviews' fixes (U: the panel at 390 px and on a desktop; Z: zero regression), drawing only. Every check not marked
// "(guard)" fails on the merge as reviewed (d4b6860): RP_FILE=<that copy> runs it there.
'use strict';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const CSS = (() => { const a = SRC.indexOf('const CSS = `'); return a < 0 ? '' : SRC.slice(a, SRC.indexOf('`;', a)); })();
const MIN = 60000, H1 = 3600e3;

// ── U1, U3, U4, U7, U9, U11, U12, U15, U8: the stylesheet ──
T('U1. the head\'s chips never shrink or wrap ("🎯 / 4/13"), its words balanced (no lone "read")', () => [/\.head \.pin \{ flex: none; white-space: nowrap; \}/.test(CSS) && /\.head b:not\(\.hpk\) \{ text-wrap: balance; \}/.test(CSS), '']);
T('U3. "▸ How this list reads" keeps its 44 px tap (−14 px up and down) and its row is 7 px taller above and 4 below, so the tap no longer takes "‹ Your lists" (7 px above) or the chips (10 px below)', () => [/\.ph \.mxl~\.msg:has\(>\[data-act=multiIntro\]\) \{ padding: 9px 0 12px; \}/.test(CSS) && /\.ph :is\(\.mxl,\.mxh\)~:is\(\.row,\.msg\) \.lnk\[data-act\^=multi\]::after,\.ph \.mxp \[data-act=pickTog\]::after\{content:"";position:absolute;inset:-14px -17px\}/.test(CSS), '']);
T('U6c. the banner\'s words 12.5 px on every device (1.82.0, the look: a note inside the open tile; 12, 12.5 on a phone before) — its figures were 11.5 px — and its fold a 44 px tap on a phone', () => [/\.warn\.agr\{[^}]*font-size:12\.5px[^}]*\}\.agr b\{color:var\(--txt\)\} \.wrap\.ph \.warn\.agr \.exb \{ position: relative; \} \.wrap\.ph \.warn\.agr \.exb::after \{ content: ""; position: absolute; inset: -6px -4px; \}/.test(CSS), '']);
T('U4. the budget banner on Your lists keeps the warning\'s own padding (.msg\'s came after it)', () => [/\.warn\.msg \{ padding: 7px 9px; \}/.test(CSS), '']);
T('U7. the sticky name column covers the card\'s 12 px padding to its left — a ::after strip on the card\'s ground (the re-review: a collapsed table paints no cell\'s box-shadow, so round 1\'s did nothing)', () => [/\.tbl td:first-child::after,\.tbl th:first-child::after\{content:"";position:absolute;top:0;bottom:0;left:-12px;width:12px;background:var\(--card\)\}/.test(CSS) /* (1.82.0, the look: a card's padding is 12 px, 7 before — the strip as wide as it) */ && !/box-shadow:-7px 0 0 var\(--card\)/.test(CSS), '']);
T('U9. the night board: a game in play has its dots on the row\'s own line, at the right, beside where the game stands (1.82.0, the look: every row of a list is one grid — the sides, their scores, the clock, what the list has on it, ⋯ — so the dots and the live line stand side by side in their own columns; one under the other before)', () => [/\.lkg>\.pick\{display:grid;grid:auto\/auto auto minmax\(0,1fr\) auto 24px;/.test(CSS) && /\.lkgi\{grid-area:1\/3;min-width:0/.test(CSS) && /\.lkgg\{grid-area:1\/4;/.test(CSS) && /return `<div class="row mxb"><div class="pick">/.test(SRC), '']);
T('U11. ⚙\'s ▸ taps reach 12 px up and down on a phone (44 tall — the re-review\'s R2-3; 13 overlapped), 7 on a desktop — neighbouring lines\' taps no longer overlap', () => [/\.wrap\.ph \.chk \.exb::after, \.wrap\.ph \.kxf \.exb::after \{ inset: -12px -12px; \}/.test(CSS) && /\.chk \.exb::after, \.kxf \.exb::after \{ content: ""; position: absolute; inset: -7px -8px; \}/.test(CSS), '']);
T('U12. the free look\'s first figure line a step up (600, 15 px on a phone) — in play "Model from here", before the start the pre-game line; "Before tip:" as before (the re-review\'s R2-4); no markup in the words', () => [/\.wibox\.fl > div\.small:first-child \+ div:not\(\[class\]\) \{ font-weight: 600; \}/.test(CSS) && /\.wrap\.ph \.wibox\.fl > div\.small:first-child \+ div:not\(\[class\]\) \{ font-size: 15px; \}/.test(CSS) && !/\.wibox\.fl > div:not\(\[class\]\) \{ font-weight: 600/.test(CSS) && /Free look: \$\{esc\(flNoModelTxt\(/.test(SRC), '']);
T('U15. lone words: the list\'s live line, its notes, the foot\'s meta and the tile\'s second line wrap "pretty"', () => [/\.mxlv, \.mxl~\.msg, \.ftop > \.small, \.tile \.v \.ts \{ text-wrap: pretty; \}/.test(CSS), '']);
T('U8b. a separator before "Try again", drawn (the row\'s text as it was)', () => [/\.mxst\+\.lnk\[data-act=multiRetry\]::before \{ content: "· "; color: var\(--mute\); \}/.test(CSS), '']);


// ── U8, U14: the rows' words ──
{
  const now = Date.now(), start = now + 3 * H1;
  const games = [501, 502].map(id => ({ sport: 'nba', id, label: `A${id} @ H${id}`, start }));
  const S = load(['multiGames', 'mxStateHtml', 'gs', 'gv'], { settings: { apiKey: 'sk-ant-standin-000', dailyBudget: 500 }, multi: { v: 1, sets: [{ id: 'L1', made: now - 600e3, games }] } }, { setTimeout });
  S.gs('bgRead', { 'nba:501': { st: 'failed', why: 'real', rf: 1, n: 3, at: now - MIN, by: 'other' } });
  T('U8. "try 4 of 12" never broken (one nowrap span), the words as before', () => { const g = S.multiGames({ id: 'L1', games }).find(x => x.id === 501); const h = S.mxStateHtml(g); return [/<span class="nwr">try 4 of 12<\/span>/.test(h) && /trying again at [^<]+ · <span class="nwr">try 4 of 12/.test(h), txt(h)]; });
}
T('U14. a game\'s legs say each chance with its % — "2 open 92% · 89%", never "92 · 89%"', () => [/nums\.slice\(0, 3\)\.map\(v => `\$\{v\}%`\)/.test(SRC), '']);

// ── U2, U5, Z F7: the progress block ──
const drawList = (reads, n = 3) => {
  const now = Date.now();
  const games = Array.from({ length: n }, (_, i) => ({ sport: 'nba', id: 601 + i, label: `A${601 + i} @ H${601 + i}`, start: now + (3 + i) * H1 }));
  const list = { id: 'L3', made: now - 10 * MIN, iv: now - 10 * MIN, games };
  const S = load(['multiHtml', 'multiProgress', 'multiGames', 'view', 'gs', 'gv'], { settings: { apiKey: 'sk-ant-standin-000', dailyBudget: 500, minConf: 60 }, multi: { v: 1, sets: [list] } }, { setTimeout });
  S.gs('bgRead', reads(now));
  S.view.multi = 'L3';
  const h = S.multiHtml(), m = h.match(/<div class="working mxpg">[^]*?<\/div>/);
  return { S, list, h, blk: m ? m[0] : '' };
};
{
  const { blk } = drawList(now => ({ 'nba:601': { st: 'failed', why: 'real', rf: 1, n: 1, at: now - MIN, by: 'other' } }));
  T('U2. the progress block keeps each part of its second line whole, and the time ("done ~7:31 PM")', () => [/<span class="mxpw"><span class="nwr">2 waiting<\/span> · <span class="nwr">1 waiting on Real<\/span> · <span class="nwr">done ~[^<]+<\/span>/.test(blk), txt(blk)]);
  T('Z F7. with a game waiting on Real, the time says it doesn\'t count the retries — the estimate as before', () => [/<span class="nwr">done ~[^<]+<\/span> \(not counting Real's retries\)<\/span>/.test(blk), txt(blk)]);
  T('U5b. (guard) nothing failed for good: the count as multiProgress says it, "0 of 3 read", no "not read"', () => [/<b>0 of 3 read<\/b>/.test(blk) && !/not read/.test(txt(blk)), txt(blk)]);
  T('U2c. each game\'s name in the block\'s sentence kept whole (nowrap — the names the rows hold, longest first; a time too)', () => [SRC.includes("t1 = t1.split(L).join(`<span class=\"nwr\">${L}</span>`);") && SRC.includes(".replace(/(\\d{1,2}:\\d\\d [AP]M)(?![^<]*<\\/span>)/g, '<span class=\"nwr\">$1</span>')"), '']);
}
{
  const { S, list, blk } = drawList(now => ({ 'nba:601': { st: 'failed', why: 'real', rf: 1, n: 12, at: now - H1, by: 'other' }, 'nba:602': { st: 'failed', why: 'real', rf: 1, n: 1, at: now - MIN, by: 'other' } }));
  T('U5. a game Real failed for good is not counted read: "0 of 3 read" — as the head\'s chip counts — and "1 not read" first on the second line with the other counts (the re-review\'s R2-6: beside "Real didn\'t answer for …" it read as that game)', () => [/<b>0 of 3 read<\/b>/.test(blk) && !/read<\/b> · 1 not read/.test(blk) && /<span class="mxpw"><span class="nwr">1 not read<\/span> · /.test(blk), txt(blk)]);
  T('U5c. (guard) multiProgress\'s own sentence — the alert reads it — is as before: the failed game counted done, "1 of 3 read"', () => { const p = S.multiProgress(list, S.multiGames(list)); return [!!p && /^1 of 3 read — /.test(p.txt), p && p.txt]; });
}

T('R2-5. the spend line\'s done time says "(not counting Real\'s retries)" too while a game waits on Real — the two say the same words', () => [SRC.includes("· done ~${E.done}${pr && pr.rt ? \" (not counting Real's retries)\" : ''}`"), '']);
T('R2-2. on a phone the head\'s chips at 1.70.9\'s 2 px padding (a12\'s 5 px took the title\'s room: "Sun Dec 20 · / NBA · 4/13 read"); their 44 px from min size', () => [/\.head \.pin \{ flex: none; white-space: nowrap; \} \.wrap\.ph \.head \.pin \{ padding: 0 2px; \}/.test(CSS), '']);

T('R2-8. the phone\'s Games bar 5 px between its counts (7 let "2 up next" go 3 px under the fade on a list in play), and the progress\'s second line wrapping pretty ("retries)" alone)', () => [/\.mxpg \.mxpw \{ text-wrap: pretty; \}/.test(CSS) && /\.lkbar \.gc~\.gc:not\(\.gc-today\)\{display:none\}/.test(CSS) /* (1.82.0, the look: the bar is a chip with one count, so no count can go under a fade) */, '']);

// ── Z F3: the "Reading now" card keeps the slow-down notice ──
T('Z F3. the card\'s "Now: …" keeps "(Claude asked to slow down — 2 at a time until …)" from multiProgress\'s own sentence', () => [SRC.includes("if (pr) pr += (String(p0.txt).match(/ \\(Claude asked to slow down — [^)]*\\)$/) || [''])[0];"), '']);

// ── U13: the find box on a phone ──
T('U13. the find box\'s placeholder shorter on a phone, the whole one its title, set with the layout (never in a draw)', () => [
  SRC.includes("const FIND_PH = 'Find a pick or player — name, team, market, line', FIND_PH_SHORT = 'Find a pick, player or team';") && SRC.includes("f.setAttribute('placeholder', phoneIs ? FIND_PH_SHORT : FIND_PH); f.setAttribute('title', FIND_PH);") && /data-find placeholder="Find a pick or player — name, team, market, line"/.test(SRC), '']);

// ── U6: the disagreement banner ──
{
  const NM = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
  const g = { id: 4, sport: 'soccer', status: 'inprogress', isClosed: false, period: 1, periodName: '1st', timeRemainingMinutes: 30, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'ATA', name: 'Atalanta' }, homeTeam: { key: 'LEC', name: 'Lecce' } };
  const T1 = (market, pick, confidence, team = 'game') => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a' });
  const pre = { at: Date.now() - 4 * 3600e3, ver: 'test', kind: 'pre', what: 'pre-game', sport: 'soccer', label: 'ATA @ LEC', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null, pred: { summary: 's', projected_points: { away: 1.5, home: 1.0 }, winner: { team: 'ATA', win_probability: 50 }, team_picks: [T1('Total Goals', 'Under 3.5', 80)], player_props: [], player_projections: [] } };
  const live = { at: Date.now() - 60e3, ver: 'test', kind: 'live', sport: 'soccer', label: 'ATA @ LEC', names: NM, frac: 0.7, fracRaw: 0.7, bar: 60, live: { away: 2, home: 1 }, pred: { summary: 's', projected_points: { away: 2.6, home: 1.6 }, winner: { team: 'ATA', win_probability: 62 }, team_picks: [T1('Total Goals', 'Over 3.5', 78)], player_props: [], player_projections: [] },
    against: [{ ...pre, what: 'pre-game' }] };
  const S = load(['cur', 'view', 'predHtml', 'tagBets'], { settings: { totalsHigh: false, minConf: 60, learn: true }, exSeen: { agree: Date.now() - H1 } });
  S.tagBets(pre.pred, NM, 'soccer'); S.tagBets(live.pred, NM, 'soccer');
  Object.assign(S.cur, { sport: 'soccer', key: 'soccer:4', gameId: 4, game: g, data: live, preds: { pre, live, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null }); S.view.lmode = 'slot'; S.view.which = 'live'; S.view.tab = 'team';
  const h = (() => { try { return String(S.predHtml()); } catch (e) { return `threw ${e.message}`; } })(), m = /<div class="warn agr exf">[^]*?<\/div><\/div>/.exec(h), b = m ? m[0] : '';
  const lead = b.replace(/<button[^]*$/, '');
  T('U6. the banner leads with the two calls and their figures as each reading had them: "Disagrees with your pre-game pick: this reading has Over 3.5 78% · you had Under 3.5 80% — tracked below ↓"', () => [/^Disagrees with your pre-game pick: this reading has Over 3\.5 \d+% · you had Under 3\.5 80% — tracked below ↓$/.test(txt(lead)), txt(lead) || txt(h).slice(0, 200)]);
  T('U6d. …and never says "now": the figure is the newer reading\'s own, as read — the panel doesn\'t price it now there (the suite\'s v130_unit: "never a live % now")', () => [!!lead && !/\bnow\b/.test(txt(lead)), txt(lead)]);
  T('U6b. …the explanation one tap away ("▸ Why it doesn\'t switch", folded once seen — exFold), every word of it as 1.70.7 F34 had it', () => [/data-act="exFold" data-k="agree" aria-expanded="false">▸ Why it doesn't switch<\/button><div class="exw" hidden>This reading disagrees with a pick from the pre-game reading\. It has <b>Over 3\.5<\/b> \(\d+%\) — your pre-game pick was <b>Under 3\.5<\/b> \(80%\), still tracked under the picks ↓\. <span class="after">The score moving isn't a reason to switch sides: a pick on the other side is only shown when the numbers clear it by a margin\.<\/span>/.test(b), txt(b).slice(0, 300)]);
}

// ── the last look (round 3): the head before the start and with no key, the name cell ──
{
  const S = load(['headHtml', 'cur', 'view', 'settings'], { settings: { minConf: 60, open: true, apiKey: 'sk-ant-test' } });
  const set = (r, g, phase = 'done') => { S.cur.phase = phase; S.cur.data = r; S.cur.game = g; S.cur.sport = 'nba'; S.cur.key = 'nba:1'; S.view.open = true; };
  const rec = { sport: 'nba', label: 'RIV @ LKP', at: Date.now() - 3600e3, names: null, pred: { summary: 's', projected_points: { away: 111.4, home: 115.2 }, winner: { team: 'LKP', win_probability: 52, projected_score: 'RIV 111.4 - LKP 115.2' }, team_picks: [], player_props: [], player_projections: [] } };
  const G = o => ({ id: 1, status: 'Scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0, awayTeam: { key: 'RIV' }, homeTeam: { key: 'LKP' }, ...o });
  const day2 = new Date(Date.now() + 2 * 864e5); day2.setHours(23, 51, 0, 0);
  T('R3-1a. before the start with a long pick, another day\'s start keeps its time on the chip ("11:51 PM") and its day name in the chip\'s title', () => { set(rec, G({ dateTime: day2.toISOString() })); const h = S.headHtml(), m = /<span class="hsc pre" title="When the game starts \(your time\): ([A-Z][a-z]{2} 11:51 PM)">11:51 PM<\/span>/.exec(h); return [!!m, h.slice(0, 260)]; });
  T('R3-1b. …and no status dot beside it when it says only "done" (the chip is the state — 1.70.7 F8\'s one dot)', () => { set(rec, G({ dateTime: day2.toISOString() })); const h = S.headHtml(); return [/class="hsc pre"/.test(h) && !/class="dot done"/.test(h), h.slice(0, 120)]; });
  T('R3-1c. (guard) a short head keeps the day on the chip ("Prediction ready to run")', () => { set(rec, G({ dateTime: day2.toISOString() }), 'ready'); const h = S.headHtml(); return [/class="hsc pre"[^>]*>[A-Z][a-z]{2} 11:51 PM</.test(h), h.slice(0, 200)]; });
  T('R3-2. in play with no API key on a desktop the head\'s words go to the strip under the score (b.hpk, last), whole', () => { set(null, G({ status: 'In progress', period: 3, periodName: '3rd Quarter', timeRemainingMinutes: 5, timeRemainingSeconds: 10, awayTeamScore: 81, homeTeamScore: 77 }), 'nokey'); const h = S.headHtml(); return [/<b class="hpk">Add your Claude API key<\/b>$/.test(h) && /class="hsc"/.test(h), h.slice(-160)]; });
  T('R3-2b. (guard) with no key before the start the head is as before: no strip', () => { set(null, G(), 'nokey'); const h = S.headHtml(); return [!/class="hpk"/.test(h) && /Add your Claude API key/.test(h), '']; });
}
T('R3-1d. the head\'s room on a desktop: its gap 4 px (the head\'s buttons still 8 px apart), the start chip without its rule, the projected score 12 px or more', () => [/\.wrap:not\(\.ph\) \.head \{ gap: 4px; padding-left: 12px; padding-right: 10px; \} \.wrap:not\(\.ph\) \.head \.pin \+ \.pin \{ margin-left: 4px; \} \.wrap:not\(\.ph\) \.head \.pin \{ padding: 3px 4px; \} \.hsc\.pre \{ margin-right: 2px; padding-right: 0; border-right: 0; \}/.test(CSS) && /\.lkl2>\.psc\{font-size:12\.5px/.test(CSS) /* (1.82.0, the look: the projected score stands on the head's second line, 12.5 px there; its old rule had nothing left to dress) */ && /const HS_DAY_LEN = 30;/.test(SRC), '']);
T('R3-2c. who is ahead by the reading is on the first screen in play on every device: no strip in the head but the first of the three cells right under it, in a row that never wraps, and in a desktop\'s folded head the pick itself (1.82.0; 1.70.10\'s strip under the head before)', () => [/\.lkbd\{[^}]*display:grid[^}]*grid-template-columns:repeat\(3,/.test(CSS) && !/\.lkbd>\[data-k="?win[^{}]*\{[^}]*display:none/.test(CSS) && /\.head\.lks:not\(\.lkfd\)>b\{display:none\}/.test(CSS) && /\.head\.lkfd>b\{/.test(CSS) /* (1.82.0, the look: no strip — the open head in play is one row on every device, and the pick stands in a desktop's folded head) */, '']);
T('R3-3. a player\'s name cell keeps "· 2 props" together on both devices (no "▸ · / 2 props")', () => [/\.tbl td:first-child > \.dim\.small \{ white-space: nowrap; \}/.test(CSS), '']);

done();
