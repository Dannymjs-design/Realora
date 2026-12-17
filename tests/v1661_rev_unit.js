// 1.66.1 — the review's findings (each check fails on the build before the fix: RP_FILE=<that copy> node tests/v1661_rev_unit.js).
'use strict';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

// R1 / R2 — brkFix: a clock gone back to full mid-period is an old sighting, never an end; the 1st by its score only past a frozen clock's
{
  const S = load(['brkFix', 'cur']);
  const G = o => ({ id: 9, status: 'inprogress', period: 4, periodName: '4', timeRemainingMinutes: 12, timeRemainingSeconds: 0, awayTeamScore: 90, homeTeamScore: 80, ...o });
  T('R1: NBA 4th at 90-80 — 11:52 seen, then 12:00: left alone (no "End 4th", no lines settled)', () => { const g0 = G(), g = S.brkFix(g0, 'nba', G({ timeRemainingMinutes: 11, timeRemainingSeconds: 52 }), null); return [g === g0, g && g.periodName]; });
  T('R1: …the 2nd at 5:00, then 12:00: left alone (no false break)', () => { const g0 = G({ period: 2, periodName: '2', awayTeamScore: 40, homeTeamScore: 38 }), g = S.brkFix(g0, 'nba', G({ period: 2, periodName: '2', timeRemainingMinutes: 5, awayTeamScore: 40, homeTeamScore: 38 }), null); return [g === g0, g && g.periodName]; });
  T('R1: …the period\'s last seconds seen, then the full clock: its end', () => { const g = S.brkFix(G({ period: 2, periodName: '2', awayTeamScore: 50, homeTeamScore: 48 }), 'nba', G({ period: 2, periodName: '2', timeRemainingMinutes: 0, timeRemainingSeconds: 2.1, awayTeamScore: 50, homeTeamScore: 48 }), null); return [g.periodName === 'End 2nd' && g.timeRemainingMinutes === 0, g.periodName]; });
  T('R2: men\'s college 1st half at 20:00 with 2-0 (a lagging clock, a technical before the tip): not halftime', () => { const g0 = G({ period: 1, periodName: '1', timeRemainingMinutes: 20, awayTeamScore: 2, homeTeamScore: 0 }); return [S.brkFix(g0, 'ncaam', null, null) === g0, '']; });
  T('R2: …with 33-31 on the board: the half\'s end', () => { const g = S.brkFix(G({ period: 1, periodName: '1', timeRemainingMinutes: 20, awayTeamScore: 33, homeTeamScore: 31 }), 'ncaam', null, null); return [g.periodName === 'End 1st', g.periodName]; });
}

// R3 — the low no-key panel dragged: the low placement goes with the first move (no window-tall box over Real's page)
T('R3: panelDrag drops .nkb as the panel moves', () => [/if \(p\) \{ (?:if \(d\.wrap\.classList\) )?d\.wrap\.classList\.remove\('nkb'\);/.test(SRC), '']);

// R4 — raTick redraws the stage line once the marks are kept
T('R4: raTick calls raLineShow after keeping the stage marks', () => [/gsOk\(RA_ST, all2\);\s*\n\s*try \{ raLineShow\(\); \}/.test(SRC), '']);

// R5 — a game first seen at its end: no "next" for the in-play stages
{
  const now = Date.now(), store = { settings: { keepAnswers: true, apiKey: '' }, 'ra:st': { 'nba:77': { a: now - 60000, t: { a: now - 60000 }, n: { a: 1 } } } }, S = load(['raStageTxt', 'cur', 'settings'], store);
  Object.assign(S.cur, { key: 'nba:77', sport: 'nba', id: 77, game: { id: 77, status: 'closed', isClosed: true, gameEndDateTime: new Date(now - 600000).toISOString(), period: 4, awayTeamScore: 101, homeTeamScore: 99 } });
  T('R5: a final first seen at its end never says "first look in play: next" or "past halfway: next"', () => { const t = S.raStageTxt(now); return [!/first look in play: next|past halfway: next/.test(t) && /at first sight ✓/.test(t), t]; });
}

// R6 — rpMatch: a spread pick's line read with its sign
{
  const S = load(['rpMatch']);
  const rp = { at: Date.now() - 60000, l: [{ q: 'Pick the team to cover the spread', sd: 'HOME by 2.5', o: [{ l: 'AWAY', s: 'a', n: 480 }, { l: 'HOME', s: 'h', n: 520 }] }] };
  const names = { a: ['AWAY', 'Away Team'], h: ['HOME', 'Home Team'] };
  T('R6: "HOME +2.5" against Real\'s "HOME by 2.5" (HOME −2.5) is another line: off', () => { const x = S.rpMatch(rp, [{ poll: 'Pick the team to cover the spread', pick: 'HOME +2.5' }], names).get(0); return [!!x && x.off === true, JSON.stringify(x)]; });
  T('R6: "AWAY +2.5" is the same line seen from the other side: not off', () => { const x = S.rpMatch(rp, [{ poll: 'Pick the team to cover the spread', pick: 'AWAY +2.5' }], names).get(0); return [!!x && !x.off, JSON.stringify(x)]; });
  T('R6: "HOME -2.5": not off', () => { const x = S.rpMatch(rp, [{ poll: 'Pick the team to cover the spread', pick: 'HOME -2.5' }], names).get(0); return [!!x && !x.off, JSON.stringify(x)]; });
}

// R7 — the reads-by-kind labels
{
  const S = load(['netKind']);
  T('R7: the chat\'s read is "comments", a games list\'s day keeps no sport, the standings are "standings"', () => { const k = ['/comments/type/game/entity/123?limit=50', '/games/nba/day/next?cohort=0', '/standings/division/atlantic/sport/nba'].map(S.netKind); return [k[0] === 'comments' && k[1] === 'day/next' && k[2] === 'standings', k.join(' | ')]; });
}
done();
