// 1.66.1 (a): the break on the LIVE head — "Between quarters — the 2nd starts at 10:00", "Halftime — …", "1st intermission — …",
// "End of regulation — overtime next" — and, under it, the period just played from Real's period rows and team box ("Q1: CLE 32–14 ORL ·
// FG 13/22 vs 5/20 · ORL 6 turnovers, CLE 2"). Made-up data shaped as Real sends it.
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const rowsOf = (list, labels) => list.map((x, i) => ({ label: labels[i], sequence: i + 1, awayTeamScore: x ? x[0] : null, homeTeamScore: x ? x[1] : null }));

const store = {};
const S = load(['brkOf', 'brkWords', 'brkRow', 'brkHeadHtml', 'brkFix', 'boardSig', 'cur'], store);
const words = (g, sport) => S.brkWords(S.brkOf(g, sport));
const G = o => ({ id: 77, status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 30, homeTeamScore: 28, awayTeamId: 1, homeTeamId: 2, ...o });

// ── 1. the banner: a break in plain words and what comes next ────────────────────────────────────────────────────────────────────
T('Real\'s break sent as the period\'s start (brkFix\'s "End 1st") in women\'s college: "Between quarters — the 2nd starts at 10:00"', () => {
  const g = S.brkFix(G({ period: 1, periodName: '1', timeRemainingMinutes: 10, awayTeamScore: 20, homeTeamScore: 13 }), 'ncaaw', null, null), w = words(g, 'ncaaw');
  return [w === 'Between quarters — the 2nd starts at 10:00', w];
});
T('the NBA\'s "End 3rd": the 4th starts at 12:00', () => { const w = words(G({ period: 3, periodName: 'End 3rd', timeRemainingMinutes: 0 }), 'nba'); return [w === 'Between quarters — the 4th starts at 12:00', w]; });
T('men\'s college "Halftime": "Halftime — the 2nd half starts at 20:00"', () => { const w = words(G({ period: 1, periodName: 'Halftime', timeRemainingMinutes: 0 }), 'ncaam'); return [w === 'Halftime — the 2nd half starts at 20:00', w]; });
T('the NBA\'s "Half": the 3rd quarter starts at 12:00', () => { const w = words(G({ period: 2, periodName: 'Half', timeRemainingMinutes: 0 }), 'nba'); return [w === 'Halftime — the 3rd quarter starts at 12:00', w]; });
T('the NFL\'s halftime: the 3rd quarter starts at 15:00', () => { const w = words(G({ period: 2, periodName: 'Halftime', timeRemainingMinutes: 0 }), 'nfl'); return [w === 'Halftime — the 3rd quarter starts at 15:00', w]; });
T('the NHL\'s "1st Int": "1st intermission — the 2nd period starts at 20:00"', () => { const w = words(G({ period: 1, periodName: '1st Int', timeRemainingMinutes: 0, awayTeamScore: 1, homeTeamScore: 0 }), 'nhl'); return [w === '1st intermission — the 2nd period starts at 20:00', w]; });
T('…and its "End 2nd": the 2nd intermission', () => { const w = words(G({ period: 2, periodName: 'End 2nd', timeRemainingMinutes: 0 }), 'nhl'); return [w === '2nd intermission — the 3rd period starts at 20:00', w]; });
T('a period\'s clock at 0:00 with the next not begun is a break', () => { const w = words(G({ period: 1, periodName: '1st', timeRemainingMinutes: 0, timeRemainingSeconds: 0 }), 'nba'); return [w === 'Between quarters — the 2nd starts at 12:00', w]; });
T('…but not with tenths still on the clock, nor a 0:00 at 0-0 in the 1st (the tip)', () => [!S.brkOf(G({ timeRemainingMinutes: 0, timeRemainingSeconds: 0, clockDecimal: '0.4' }), 'nba') && !S.brkOf(G({ timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 }), 'nba'), '']);
T('college football\'s own display clock first (as periodLeft): 0:03 left on it is no break, 0:00 is', () => { const g = o => G({ period: 1, periodName: '1st', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 7, homeTeamScore: 3, additionalInfo: o }); const a = S.brkOf(g({ displayMinutes: 0, displaySeconds: 3 }), 'ncaaf'), b = words(g({ displayMinutes: 0, displaySeconds: 0 }), 'ncaaf'); return [!a && b === 'Between quarters — the 2nd starts at 15:00', b]; });
T('a running clock, a timeout or an injury stoppage is no break', () => [!S.brkOf(G(), 'nba') && !S.brkOf(G({ periodName: 'Timeout' }), 'nba') && !S.brkOf(G({ periodName: 'Injury break', timeRemainingMinutes: 0 }), 'nba'), '']);
T('the end of regulation, level: "End of regulation — overtime next" with overtime\'s own clock (OT_MIN)', () => {
  const lv = { awayTeamScore: 100, homeTeamScore: 100 }, a = words(G({ period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, ...lv }), 'nba'), b = words(G({ period: 4, periodName: '4th', timeRemainingMinutes: 0, ...lv }), 'nba'), c = words(G({ period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, ...lv }), 'nfl');
  return [a === 'End of regulation — overtime next (5:00)' && b === a && c === 'End of regulation — overtime next (10:00)', [a, b, c].join(' | ')];
});
T('…the play-offs\' own overtime (the NHL 20:00, the NFL 15:00); college football\'s has no clock', () => {
  const lv = { awayTeamScore: 2, homeTeamScore: 2, timeRemainingMinutes: 0 }, a = words(G({ period: 3, periodName: 'End 3rd', seasonType: 'postseason', ...lv }), 'nhl'), b = words(G({ period: 3, periodName: 'End 3rd', seasonType: 'regularseason', ...lv }), 'nhl'), c = words(G({ period: 4, periodName: 'End 4th', seasonType: 'postseason', ...lv }), 'nfl'), d = words(G({ period: 4, periodName: 'End 4th', ...lv }), 'ncaaf');
  return [a === 'End of regulation — overtime next (20:00)' && b === 'End of regulation — overtime next (5:00)' && c === 'End of regulation — overtime next (15:00)' && d === 'End of regulation — overtime next', [a, b, c, d].join(' | ')];
});
T('regulation\'s end with a winner says nothing (the final comes)', () => [!S.brkOf(G({ period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, awayTeamScore: 101, homeTeamScore: 99 }), 'nba'), '']);
T('after an overtime, level: another overtime (the NBA), a shoot-out (the NHL\'s regular season), none (the NFL\'s: a tie)', () => {
  const lv = { awayTeamScore: 110, homeTeamScore: 110, timeRemainingMinutes: 0 }, a = words(G({ period: 5, periodName: 'End OT', ...lv }), 'nba'), b = words(G({ period: 6, periodName: 'End 2OT', ...lv }), 'nba'), c = words(G({ period: 4, periodName: 'End OT', ...lv, seasonType: 'regularseason' }), 'nhl'), d = S.brkOf(G({ period: 5, periodName: 'End OT', ...lv, seasonType: 'regularseason' }), 'nfl');
  return [a === 'End of overtime — another overtime next (5:00)' && b === 'End of the 2nd overtime — another overtime next (5:00)' && c === 'End of overtime — a shoot-out next' && !d, [a, b, c, JSON.stringify(d)].join(' | ')];
});
T('nothing for soccer (its own half time), baseball or a one-on-one sport', () => [!S.brkOf(G({ periodName: 'HT', timeRemainingMinutes: 45 }), 'soccer') && !S.brkOf(G({ periodName: 'End 3rd', timeRemainingMinutes: null }), 'mlb') && !S.brkOf(G({ periodName: 'End 1st', timeRemainingMinutes: 0 }), 'tennis') && !S.brkOf(G({ periodName: 'End 1st', timeRemainingMinutes: 0 }), 'golf'), '']);
T('a game not live has no banner', () => [!S.brkOf(G({ status: 'scheduled', periodName: 'End 1st' }), 'nba') && !S.brkOf(G({ status: 'final', periodName: 'End 4th', timeRemainingMinutes: 0, awayTeamScore: 100, homeTeamScore: 100 }), 'nba'), '']);

// ── 2. the period just played: its score from the rows ───────────────────────────────────────────────────────────────────────────
T('period n\'s score from Real\'s rows when they add up to the score', () => { const r = S.brkRow(rowsOf([[32, 14], null, null, null], ['1st', '2nd', '3rd', '4th']), 1, G({ awayTeamScore: 32, homeTeamScore: 14 })); return [JSON.stringify(r) === '[32,14]', JSON.stringify(r)]; });
T('…none when they don\'t (a free throw since), or a row after n has points', () => [S.brkRow(rowsOf([[32, 14], null], ['1st', '2nd']), 1, G({ awayTeamScore: 33, homeTeamScore: 14 })) === null && S.brkRow(rowsOf([[32, 14], [2, 0]], ['1st', '2nd']), 1, G({ awayTeamScore: 34, homeTeamScore: 14 })) === null, '']);

// ── 3. the LIVE head: the banner and the line, with the team box's widest gaps ───────────────────────────────────────────────────
const cur = S.cur;
let at = 1000;
const put = (key, sport, g, rows, tb, mom) => { at += 1000; Object.assign(cur, { key, sport, game: g, livePeriods: rows, liveTeamBox: tb, boxAt: at, boxMom: { at, key, where: S.boardSig(mom || g) } }); return txt(S.brkHeadHtml(g, sport, ...key === 'nhl:88' ? ['NYR', 'NJD'] : key === 'nfl:99' ? ['KC', 'BUF'] : ['CLE', 'ORL'])); };
const Q = ['1st', '2nd', '3rd', '4th'];
const hb = (a, h) => [{ teamId: 1, statValues: sv(a) }, { teamId: 2, statValues: sv(h) }];
const g1 = G({ period: 1, periodName: 'End 1st', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 32, homeTeamScore: 14 });
const box1 = hb({ fg: '13/22', '3fg': '4/8', fts: '2/2', to: 2, reb: 12, pts: 32 }, { fg: '5/20', '3fg': '1/7', fts: '3/4', to: 6, reb: 10, pts: 14 });
T('the first break: "Q1: CLE 32–14 ORL · FG 13/22 vs 5/20 · ORL 6 turnovers, CLE 2 · threes 4/8 vs 1/7", the box being the 1st alone', () => {
  const t = put('nba:77', 'nba', g1, rowsOf([[32, 14], null, null, null], Q), box1);
  return [t === 'Between quarters — the 2nd starts at 12:00 Q1: CLE 32–14 ORL · FG 13/22 vs 5/20 · ORL 6 turnovers, CLE 2 · threes 4/8 vs 1/7', t];
});
T('a box read before the buzzer (its moment in the 1st at another score) gives the score alone — no gap told from it', () => {
  const t = put('nba:770', 'nba', { ...g1, id: 770 }, rowsOf([[32, 14], null, null, null], Q), box1, G({ id: 770, period: 1, periodName: '1st', timeRemainingMinutes: 0, timeRemainingSeconds: 24, awayTeamScore: 30, homeTeamScore: 14 }));
  return [t === 'Between quarters — the 2nd starts at 12:00 Q1: CLE 32–14 ORL', t];
});
T('a team box whose own points aren\'t the score is not this break\'s', () => {
  const t = put('nba:771', 'nba', { ...g1, id: 771 }, rowsOf([[32, 14], null, null, null], Q), hb({ fg: '13/22', to: 2, pts: 30 }, { fg: '5/20', to: 6, pts: 14 }));
  return [t === 'Between quarters — the 2nd starts at 12:00 Q1: CLE 32–14 ORL', t];
});
T('rows that don\'t add up to the score: the banner alone', () => {
  const t = put('nba:772', 'nba', { ...g1, id: 772, awayTeamScore: 34 }, rowsOf([[32, 14], null, null, null], Q), box1);
  return [t === 'Between quarters — the 2nd starts at 12:00', t];
});
const g2 = G({ period: 2, periodName: 'Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 58, homeTeamScore: 44 });
const rows2 = rowsOf([[32, 14], [26, 30], null, null], Q);
const box2 = hb({ fg: '24/45', '3fg': '7/16', fts: '3/4', to: 5, reb: 22, pts: 58 }, { fg: '18/42', '3fg': '4/15', fts: '4/6', to: 9, reb: 25, pts: 44 });
T('the next break with this tab\'s box of the break before: the 2nd\'s own numbers (now less then) — "rebounds 10 vs 15"', () => {
  const t = put('nba:77', 'nba', g2, rows2, box2);
  return [t === 'Halftime — the 3rd quarter starts at 12:00 Q2: CLE 26–30 ORL · rebounds 10 vs 15', t];
});
T('…with none (another tab, a reload): the game so far, said as such — "1st half: …"', () => {
  const t = put('nba:773', 'nba', { ...g2, id: 773 }, rows2, box2);
  return [t === 'Halftime — the 3rd quarter starts at 12:00 Q2: CLE 26–30 ORL · 1st half: ORL 9 turnovers, CLE 5 · FG 24/45 vs 18/42 · threes 7/16 vs 4/15', t];
});
const g3 = G({ period: 3, periodName: 'End 3rd', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 86, homeTeamScore: 74 });
const rows3 = rowsOf([[32, 14], [26, 30], [28, 30], null], Q);
const box3 = hb({ fg: '34/66', '3fg': '11/25', fts: '7/9', to: 7, reb: 33, pts: 86 }, { fg: '29/63', '3fg': '6/22', fts: '10/14', to: 16, reb: 36, pts: 74 });
T('the end of the 3rd, its own: "Q3: CLE 28–30 ORL · ORL 7 turnovers, CLE 2 · …"', () => {
  const t = put('nba:77', 'nba', g3, rows3, box3);
  return [/^Between quarters — the 4th starts at 12:00 Q3: CLE 28–30 ORL · ORL 7 turnovers, CLE 2/.test(t) && !/through/.test(t), t];
});
T('…without the box of the break before: "through the 3rd quarter: …"', () => {
  const t = put('nba:774', 'nba', { ...g3, id: 774 }, rows3, box3);
  return [/Q3: CLE 28–30 ORL · through the 3rd quarter: ORL 16 turnovers, CLE 7 · /.test(t), t];
});
T('a box of the break before is never taken from a box read in play (the snapshot only from a box whose moment was that break)', () => {
  put('nba:775', 'nba', { ...g2, id: 775 }, rows2, box2, G({ id: 775, period: 2, periodName: '2nd', timeRemainingMinutes: 0, timeRemainingSeconds: 30, awayTeamScore: 58, homeTeamScore: 44 }));
  const t = put('nba:775', 'nba', { ...g3, id: 775 }, rows3, box3);
  return [/through the 3rd quarter:/.test(t), t];
});
T('the line goes with the break: the 2nd quarter under way has neither', () => {
  const t = put('nba:77', 'nba', G({ period: 2, periodName: '2nd', timeRemainingMinutes: 11, timeRemainingSeconds: 20, awayTeamScore: 34, homeTeamScore: 14 }), rowsOf([[32, 14], [2, 0], null, null], Q), box1);
  return [t === '', t];
});
T('the NHL: "P1: NYR 1–0 NJD · shots 14 vs 6 · power plays NYR 1 for 2, NJD 0 for 1 · faceoffs won 62% vs 38%"', () => {
  const g = G({ id: 88, period: 1, periodName: '1st Int', timeRemainingMinutes: 0, awayTeamScore: 1, homeTeamScore: 0 });
  const t = put('nhl:88', 'nhl', g, rowsOf([[1, 0], null, null], Q.slice(0, 3)), hb({ sog: 14, 'pp%': 50, ppo: 2, 'fo%': 62, hits: 9 }, { sog: 6, 'pp%': 0, ppo: 1, 'fo%': 38, hits: 12 }));
  return [t === '1st intermission — the 2nd period starts at 20:00 P1: NYR 1–0 NJD · shots 14 vs 6 · power plays NYR 1 for 2, NJD 0 for 1 · faceoffs won 62% vs 38%', t];
});
T('…its 2nd intermission, the 2nd\'s own: power plays and shots (a goal on one counts double), never a period\'s faceoff share told from two shares', () => {
  const g = G({ id: 88, period: 2, periodName: 'End 2nd', timeRemainingMinutes: 0, awayTeamScore: 1, homeTeamScore: 2 });
  const t = put('nhl:88', 'nhl', g, rowsOf([[1, 0], [0, 2], null], Q.slice(0, 3)), hb({ sog: 20, 'pp%': 33.3, ppo: 3, 'fo%': 55 }, { sog: 18, 'pp%': 33.3, ppo: 3, 'fo%': 45 }));
  return [t === '2nd intermission — the 3rd period starts at 20:00 P2: NYR 0–2 NJD · power plays NYR 0 for 1, NJD 1 for 2 · shots 6 vs 12', t];
});
T('football: yards, turnovers, sacks by the defence — never the team box\'s "td" (the defence\'s touchdowns)', () => {
  const g = G({ id: 99, period: 2, periodName: 'Halftime', timeRemainingMinutes: 0, awayTeamScore: 17, homeTeamScore: 3 });
  const t = put('nfl:99', 'nfl', g, rowsOf([[7, 3], [10, 0], null, null], Q), hb({ yds: 240, to: 0, sack: 3, td: 1 }, { yds: 95, to: 2, sack: 0, td: 0 }));
  return [t === 'Halftime — the 3rd quarter starts at 15:00 Q2: KC 10–0 BUF · 1st half: yards 240 vs 95 · sacks by KC 3, by BUF 0 · BUF 2 turnovers, KC 0' && !/touchdown|\btd\b/i.test(t), t];
});
T('a gap not read is left out (no free-throw column; threes with their tries missing)', () => {
  const t = put('nba:776', 'nba', { ...g1, id: 776 }, rowsOf([[32, 14], null, null, null], Q), hb({ fg: '13/22', '3fg': '4', to: 2 }, { fg: '5/20', '3fg': '1', to: 6 }));
  return [t === 'Between quarters — the 2nd starts at 12:00 Q1: CLE 32–14 ORL · FG 13/22 vs 5/20 · ORL 6 turnovers, CLE 2', t];
});
T('memoised on the game state: a second draw of the same moment reads nothing again', () => {
  const g = { ...g1, id: 777 }, b = hb({ fg: '13/22', to: 2 }, { fg: '5/20', to: 6 }); put('nba:777', 'nba', g, rowsOf([[32, 14], null, null, null], Q), b);
  b[0].statValues = sv({ fg: '1/2', to: 9 }); const t = txt(S.brkHeadHtml(g, 'nba', 'CLE', 'ORL'));
  cur.boxAt += 1; cur.boxMom = { ...cur.boxMom, at: cur.boxAt }; const t2 = txt(S.brkHeadHtml(g, 'nba', 'CLE', 'ORL'));
  return [/FG 13\/22 vs 5\/20/.test(t) && !/FG 13\/22/.test(t2), `${t} || ${t2}`];
});
T('display only: Real\'s answer untouched, nothing stored, no word of odds', () => {
  const g = { ...g3, id: 778 }, rows = rowsOf([[32, 14], [26, 30], [28, 30], null], Q), j = JSON.stringify([g, rows, box3]), keys = JSON.stringify(Object.keys(store).sort());
  const t = put('nba:778', 'nba', g, rows, box3);
  return [!!t && JSON.stringify([g, rows, box3]) === j && JSON.stringify(Object.keys(store).sort()) === keys && !/odds|chance|price|value|\bbet\b|edge|payout|favou?rite/i.test(t), t];
});
T('the LIVE line draws it, after the period and before the chat\'s and the power play\'s rows', () => [/\$\{brkHeadHtml\(g0, sp0, awayName, homeName\)[^}]*\}(?:\$\{(?:lgsHtml|fdLiveHtml)\([^}]*\})*\$\{csLiveHtml\(/.test(SRC) /* (1.67.0: basketball's late game — lgsHtml — and football's ball — fdLiveHtml — between them) */, '']);

done();
