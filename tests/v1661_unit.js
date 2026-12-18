// 1.66.1: what tonight's watches on 1.66.0 found — Real's break sent as a period's start (DUKE @ UCLA), a poll pick at another line
// than Real's spread poll (DUKE @ UCLA), "% when you took it" on your bets strip (CLE @ ORL). Made-up data shaped as Real sends it.
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

// ── 1. the break between periods sent as the period's start ───────────────────────────────────────────────────────────────────
{
  const S = load(['brkFix', 'fracLeftRaw', 'cur']);
  const G = o => ({ id: 77, status: 'inprogress', period: 1, periodName: '1', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 20, homeTeamScore: 13, ...o });
  T('the 1st quarter\'s points on the board at "period 1, 10:00" is the end of the 1st: a quarter of the game played, not none', () => {
    const g = S.brkFix(G(), 'ncaaw', null, null), f = S.fracLeftRaw(g, 'ncaaw');
    return [Math.abs(f - 0.75) < 1e-9 && g.periodName === 'End 1st' && +g.period === 1 && +g.timeRemainingMinutes === 0, JSON.stringify({ f, pn: g.periodName, p: g.period, m: g.timeRemainingMinutes })];
  });
  T('…Real\'s answer itself is never changed (a copy)', () => { const g0 = G(), g = S.brkFix(g0, 'ncaaw', null, null); return [g !== g0 && g0.periodName === '1' && g0.timeRemainingMinutes === 10, g0.periodName]; });
  T('the tip at 0-0 is the start of the game', () => { const g0 = G({ awayTeamScore: 0, homeTeamScore: 0 }); return [S.brkFix(g0, 'ncaaw', null, null) === g0, '']; });
  T('the start of the 2nd quarter (its box row empty) is its start', () => { const g0 = G({ period: 2, periodName: '2' }); return [S.brkFix(g0, 'ncaaw', null, [{ awayTeamScore: 20, homeTeamScore: 13 }, { awayTeamScore: null, homeTeamScore: null }]) === g0, '']; });
  T('…but with points in its box row, the 3rd at 10:00 is the end of the 3rd', () => { const g = S.brkFix(G({ period: 3, periodName: '3', awayTeamScore: 50, homeTeamScore: 44 }), 'ncaaw', null, [{ awayTeamScore: 20, homeTeamScore: 13 }, { awayTeamScore: 15, homeTeamScore: 16 }, { awayTeamScore: 15, homeTeamScore: 15 }]); return [g.periodName === 'End 3rd' && Math.abs(S.fracLeftRaw(g, 'ncaaw') - 0.25) < 1e-9, g.periodName]; });
  T('…or when this tab last saw that period with time run off it', () => { const g = S.brkFix(G({ period: 2, periodName: '2', awayTeamScore: 34, homeTeamScore: 30 }), 'ncaaw', G({ period: 2, periodName: '2', timeRemainingMinutes: 0, timeRemainingSeconds: 3.2, awayTeamScore: 34, homeTeamScore: 30 }), null); return [g.periodName === 'End 2nd', g.periodName]; });
  T('the NHL\'s 1st period at 20:00 with a goal scored is its end', () => { const g = S.brkFix(G({ timeRemainingMinutes: 20, awayTeamScore: 1, homeTeamScore: 0 }), 'nhl', null, null); return [g.periodName === 'End 1st', g.periodName]; });
  T('soccer and baseball are left alone', () => { const a = G({ timeRemainingMinutes: 45 }), b = G({ period: 1, timeRemainingMinutes: null }); return [S.brkFix(a, 'soccer', null, null) === a && S.brkFix(b, 'mlb', null, null) === b, '']; });
  T('a clock under the full length is left alone', () => { const g0 = G({ timeRemainingMinutes: 9, timeRemainingSeconds: 58 }); return [S.brkFix(g0, 'ncaaw', null, null) === g0, '']; });
  T('the four places the game comes in from Real normalise it (the store, the clock read, run(), the live check)', () => [(SRC.match(/brkFix\(/g) || []).length >= 5 && /g = brkFix\(g, cur\.sport, was\)/.test(SRC) && /const game = brkFix\(light\?\.game, target\.sport/.test(SRC) && /const game = brkFix\(light\?\.game, watch\.sport\)/.test(SRC) && /cur\.game = brkFix\(\{ \.\.\.was, \.\.\.pk/.test(SRC), '']);
}

// ── 2. a poll pick at another line than Real's spread poll ───────────────────────────────────────────────────────────────────
{
  const S = load(['rpMatch', 'rpollsHtml']);
  const rp = { at: Date.now() - 60000, l: [{ q: 'Pick the team to cover the spread', sd: 'HOME by 2.5', o: [{ l: 'AWAY', s: 'a', n: 480 }, { l: 'HOME', s: 'h', n: 520 }] }] };
  const names = { a: ['AWAY', 'Away Team'], h: ['HOME', 'Home Team'] };
  T('a pick at the poll\'s own line is its poll, its option marked, no "off"', () => { const m = S.rpMatch(rp, [{ poll: 'Pick the team to cover the spread', pick: 'HOME -2.5' }], names), x = m.get(0); return [!!x && x.o === 1 && !x.off, JSON.stringify(x)]; });
  T('a pick at another line is still its poll, marked off', () => { const m = S.rpMatch(rp, [{ poll: 'Pick the team to cover the spread', pick: 'HOME -6.5' }], names), x = m.get(0); return [!!x && x.off === true, JSON.stringify(x)]; });
  T('…the Polls tab says the two lines and leaves the ◂ off', () => {
    const r = { rpolls: rp, names, label: 'AWAY @ HOME' }, h = S.rpollsHtml(r, [{ poll: 'Pick the team to cover the spread', pick: 'HOME -6.5' }], (t, i, sp) => `<div class="row">${sp}</div>`), t = txt(h);
    return [/Real's poll is at HOME by 2\.5 — the reading's pick is another line/.test(t) && !/◂ pick/.test(t), t.slice(0, 260)];
  });
  T('…and at the poll\'s own line the ◂ stays', () => { const r = { rpolls: rp, names, label: 'AWAY @ HOME' }, t = txt(S.rpollsHtml(r, [{ poll: 'Pick the team to cover the spread', pick: 'HOME -2.5' }], (tt, i, sp) => `<div class="row">${sp}</div>`)); return [/◂ pick/.test(t) && !/another line/.test(t), t.slice(0, 200)]; });
}

// ── 3. your bets strip: the chance as you took it ────────────────────────────────────────────────────────────────────────────
{
  const at = Date.now() - 600000, store = { 'mine:nba:77': { l: [{ r: 1, ref: 'T2A', p: 0, a: 0, x: 'Spread: AWAY +6.5', c: 74, cn: 66, gm: '6:49 1st quarter', at, lv: 0, sc: '12-10' }, { r: 1, ref: 'T3', p: 0, a: 0, x: 'Total: Over 210.5', c: 71, at, lv: 0 }], rs: {} } };
  const S = load(['mbHtml', 'cur'], store);
  Object.assign(S.cur, { key: 'nba:77', sport: 'nba', id: 77, preds: {}, game: null });
  const t = txt(S.mbHtml());
  T('a line marked in play says its chance as you took it and when, as the tile does (not the reading\'s 74%)', () => [/AWAY \+6\.5 (?:66% when you took it \(6:49 1st quarter\)|took at 66% · 12-10 · 6:49 1st quarter)/.test(t) /* (1.67.0 (k): the moment you took it — mbmTook's words, its own chance first) */ && !/74% when you took it/.test(t), t.slice(0, 240)]);
  T('a line marked before the game says the reading\'s', () => [/Over 210\.5 71% when you took it/.test(t), t.slice(0, 240)]);
  T('the alerts say the same chance', () => [(SRC.match(/\(\$\{e\.cn \?\? e\.c\}% when you took it\)/g) || []).length === 2, '']);
}

// ── 3b. a ★ line priced by the newest reading (the user's answer: "Price by newest reading") ────────────────────────────────────
{
  const S = load(['mbNewest', 'mbRow', 'cur']);
  const names = { a: ['CLE', 'Cleveland'], h: ['ORL', 'Orlando'] };
  const pre = { at: 1000, sport: 'nba', names, label: 'CLE @ ORL', pred: { projected_points: { away: 110, home: 112 }, team_picks: [{ market: 'Spread', pick: 'ORL +6.5', team: 'ORL', counts: 'score', confidence: 74, reason: '' }, { market: 'Total Corners', pick: 'Over 9.5', team: 'game', counts: 'corners', confidence: 70, reason: '' }], player_props: [] } };
  const live = { at: 2000, sport: 'nba', names, label: 'CLE @ ORL', live: { away: 32, home: 20 }, pred: { projected_points: { away: 120, home: 102 }, team_picks: [{ market: 'Spread', pick: 'CLE -15.5', team: 'CLE', counts: 'score', confidence: 60, reason: '' }], player_props: [] } };
  Object.assign(S.cur, { key: 'nba:77', sport: 'nba', id: 77, preds: { pre, live }, game: { id: 77, status: 'inprogress', period: 2, periodName: '2', timeRemainingMinutes: 11, timeRemainingSeconds: 0, awayTeamScore: 32, homeTeamScore: 20 } });
  const sp = pre.pred.team_picks[0];
  T('a ★ spread from the pre-game reading, which the in-game reading doesn\'t hold, is priced as its line against the in-game reading', () => { const x = S.mbNewest([sp, false, pre]); return [!!x && x[2] === live && x[0].gen === 1 && x[0].pick === 'ORL +6.5' && x[0].team === 'ORL' && x[1] === false, JSON.stringify(x && [x[0], x[2] && x[2].at])]; });
  T('…its safer line, by the safer line', () => { const x = S.mbNewest([{ ...sp, alt_pick: 'ORL +10.5', promoted: true }, false, pre]); return [!!x && x[2] === live && x[0].pick === 'ORL +10.5', JSON.stringify(x && x[0])]; });
  T('a mark on the newest reading itself is as it was', () => { const t = live.pred.team_picks[0], x0 = [t, false, live], x = S.mbNewest(x0); return [x === x0, '']; });
  T('a newer reading\'s own row of the same bet prices it as before (liveOf\'s newerBet)', () => { const l2 = { ...live, at: 2001, pred: { ...live.pred, team_picks: [...live.pred.team_picks, { market: 'Spread', pick: 'ORL +6.5', team: 'ORL', counts: 'score', confidence: 20, reason: '' }] } }; S.cur.preds = { pre, live: l2 }; const x0 = [sp, false, pre], x = S.mbNewest(x0); S.cur.preds = { pre, live }; return [x === x0, '']; });
  T('a player\'s prop, a team\'s count and a line about the rest of the game keep their reading', () => {
    const a = [{ player: 'J. Suggs', market: 'Points', pick: 'over', line: 9.5 }, true, pre], b = [pre.pred.team_picks[1], false, pre], c = [{ market: 'Rest of Game Spread', pick: 'ORL +2.5', team: 'ORL', counts: 'score' }, false, pre];
    return [S.mbNewest(a) === a && S.mbNewest(b) === b && S.mbNewest(c) === c, ''];
  });
  T('every place a mark is priced goes through it (mbRow)', () => [(SRC.match(/return mbNewest\(\[/g) || []).length === 1 && /\? mbNewest\(\[e\.a \?/.test(SRC), '']);
}

// ── 5. Real's reads by kind in 🔧 (the CLE @ ORL watch's idea) ──────────────────────────────────────────────────────────────────
{
  const S = load(['netKind', 'netKindLine']);
  T('a read\'s kind is its path\'s words alone — no id, no sport, no query', () => {
    const k = ['/games/24249/sport/nba/light', '/games/24249/sport/nba/stats', '/games/24249/sport/nba/comments?limit=50', '/polls/9981', '/home/ncaaw/day/next?cohort=0&day=2026-12-16', '/teams/12/sport/nba', '/odds/markets?sport=nba&gameId=24249'].map(S.netKind);
    return [JSON.stringify(k) === JSON.stringify(['light', 'stats', 'comments', 'polls', 'day/next', 'teams', 'odds/markets']), JSON.stringify(k)];
  });
  T('the line: most read first', () => { const t = S.netKindLine({ stats: 310, light: 402, comments: 95 }); return [t === 'light ×402 · stats ×310 · comments ×95', t]; });
  T('both Real read paths count by kind, the report and the 🔧 view say it, a Clear empties it', () => [(SRC.match(/netTallyP\(path\)/g) || []).length === 2 && /Real's reads by kind since/.test(SRC) && /Real's reads by kind: \$\{esc\(kl\)\}/.test(SRC) && /gs\(NETP_KEY, \{ since: t0, by: \{\} \}\)/.test(SRC), '']);
}

// ── 6. Real's spread poll priced before the game (the DUKE @ UCLA watch's idea) ─────────────────────────────────────────────────
{
  const S = load(['rpSpreadNowHtml', 'cur']);
  const names = { a: ['DUKE', 'Duke'], h: ['UCLA'] };
  const r = { at: 1000, sport: 'ncaaw', names, label: 'DUKE @ UCLA', pred: { projected_points: { away: 61, home: 67 }, team_picks: [], player_props: [] } };
  Object.assign(S.cur, { key: 'ncaaw:77', sport: 'ncaaw', id: 77, preds: { pre: r }, game: { id: 77, status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0 } });
  T('before the game, Real\'s "UCLA by 2.5" is priced by the reading\'s own numbers (UCLA by 6 projected: more likely than not)', () => { const t = txt(S.rpSpreadNowHtml({ q: 'Pick the team to cover the spread', sd: 'UCLA by 2.5', o: [] }, r)); const m = /Real's poll: UCLA by 2\.5 — (\d+)% by the reading's numbers/.exec(t); return [!!m && +m[1] > 50 && +m[1] < 90, t]; });
  T('…and its other side the other way', () => { const t = txt(S.rpSpreadNowHtml({ q: 'Pick the team to cover the spread', sd: 'DUKE by 9.5', o: [] }, r)); const m = /DUKE by 9\.5 — (\d+)%/.exec(t); return [!!m && +m[1] < 50, t]; });
}

// ── 7. Real's answers kept: what waits goes to storage when the tab leaves or freezes (the helper's file of Dec 16) ──────────────
{
  const store = { settings: { keepAnswers: true } }, S = load(['raFlushAll', '~raQ'], store);
  T('answers still waiting to be zipped are stored, as they are, when the tab leaves or freezes', () => {
    S.raQ.push([Date.now(), '/games/77/sport/nba/schedule', '{"a":1}'], [Date.now(), '/games/77/sport/nba/plays', '{"b":2}']);
    const ok = S.raFlushAll(), ks = Object.keys(store).filter(k => /^ra:c:/.test(k)), rows = ks.length ? store[ks[0]] : [];
    return [!!ok && ks.length === 1 && rows.length === 2 && rows.every(r => r[3] === 1) && S.raQ.length === 0, JSON.stringify({ ks, n: rows.length })];
  });
  T('…on pagehide, on leaving the tab and on the browser\'s freeze', () => [/addEventListener\('pagehide', \(\) => \{ try \{ raFlushAll\(\)/.test(SRC) && /if \(document\.hidden\) try \{ raFlushAll\(\)/.test(SRC) && /addEventListener\('freeze', \(\) => \{ try \{ raFlushAll\(\)/.test(SRC), '']);
}

// ── 8. where this game's gathering stands, and the short view clear of Real's feed (the replay's ideas, taken) ─────────────────
{
  const now = Date.now(), mk = (st, game) => { const store = { settings: { keepAnswers: true, noKeyShort: true, apiKey: '' }, 'ra:st': { 'nba:77': st } }, S = load(['raStageTxt', 'nkLow', 'cur', 'settings'], store); Object.assign(S.cur, { key: 'nba:77', sport: 'nba', id: 77, phase: 'nokey', game: { id: 77, status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0, ...game } }); return S; };
  T('a gathering that stopped part-way says so, and when it is tried again', () => { const t = mk({ t: { a: now - 6 * 60000 }, n: { a: 1 }, at: now - 6 * 60000 }).raStageTxt(now); return [/at first sight: stopped part-way \(the tab left the front, or another tab has it\) — try 2 of 3 in 9 min/.test(t), t]; });
  T('done: ✓, and what it waits for next', () => { const t = mk({ a: now - 3600000, t: { a: now - 3600000 }, n: { a: 1 } }).raStageTxt(now); return [t === "This game's gathering: at first sight ✓ · then its first look in play", t]; });
  T('never begun: "next, while this tab is in front"', () => { const t = mk({}).raStageTxt(now); return [/at first sight: next, while this tab is in front/.test(t), t]; });
  T('three tries spent: given up', () => { const t = mk({ t: { a: now - 20 * 60000 }, n: { a: 3 } }).raStageTxt(now); return [/given up after 3 tries/.test(t), t]; });
  T('in play, past halfway: each stage reached', () => { const t = mk({ a: now - 9e6, l: now - 3e6 }, { status: 'inprogress', period: 3, periodName: '3', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 66 }).raStageTxt(now); return [/at first sight ✓ · first look in play ✓ · past halfway: next/.test(t), t]; });
  T('with a key it says nothing', () => { const store = { settings: { keepAnswers: true, apiKey: 'x' } }, S = load(['raStageTxt', 'cur'], store); Object.assign(S.cur, { key: 'nba:77', game: { id: 77, status: 'scheduled' } }); return [S.raStageTxt(now) === '', '']; });
  T('the short no-key view sits low on the right unless you placed the panel', () => { const S = mk({}); const a = S.nkLow(); S.settings.panelPos = { x: 10, y: 10 }; const b = S.nkLow(); return [a === true && b === false && /\.wrap\.nkb \{ top: auto; bottom: 14px; \}/.test(SRC) && /classList\.toggle\('nkb', nkLow\(\)\)/.test(SRC), JSON.stringify([a, b])]; });
}

// ── 4. the games-list harness reads women's college games ─────────────────────────────────────────────────────────────────────
{
  const H = ['gameslist.js', 'standin.js', 'serve.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'tools', 'watch', f), 'utf8')).join('\n'); // (the stand-in's sports and the basketball test live in the modules gameslist.js shares with games.js)
  T('tools/watch/gameslist.js has women\'s college basketball (list 3 made no readings: "reading \'parts\'")', () => [/ncaaw: \{ parts: 4, len: 10/.test(H) && /s === 'ncaaw'/.test(H), '']);
}
done();
