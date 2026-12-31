// 1.29 — the calm band (the user: "live projections can jump up and down during games, scaring pre-game/live-game projected numbers (like a
// green percentage being crossed for the current percentage rate), so if there's another feature in mind for that alone that would be an
// extra add-on if it doesn't clash with anything else"). Each live line also says where its number is likely to end — " · likely 19–29",
// the 10th to the 90th of the final number, from the very distribution the tracker prices the pick with — and a small neutral gauge under
// the line (the band shaded, the line a tick with its number, the projection a dot). Between reads the band narrows with the time left and
// the dot moves with the projection. A range, never a chance: no % anywhere. Display only — the tracker prices every pick exactly as 1.28
// did (checked against efdf6b7). Fixtures are shaped like Real's responses (NBA IND @ CLE as tests/v123_unit.js, NHL COL @ BOS as
// tests/v122_unit.js, MLB NYY @ BOS, soccer ATA @ LEC as tests/look_unit.js).
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load: load17, check, done } = require('./_script'), { nrLoad } = require('./_n1790'), load = nrLoad(load17); // (1.79.0 (R): the live line's "Needs N in 17m · 1.15× normal" read back in 1.70.12's words — tests/_n1790.js)
const { gitShow, noHistory } = require('./_git'); // (1.70.0: a commit this checkout lacks fails in a shallow clone — tests/_git.js)
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const unesc = s => String(s).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const Z = 1.2815516; // the 10th and the 90th of a normal
/** The 10th / 90th of a Poisson count, worked out here on its own (the smallest k whose cumulative chance reaches p). */
const poisK = (lam, p) => { if (!(lam > 0)) return 0; let k = 0, t = Math.exp(-lam), s = t; while (s < p - 1e-12) { k++; t *= lam / k; s += t; } return k; };
const BAND_RE = /<span class="lb"> · likely <span class="lbv">[^<]*<\/span><\/span>/, GAUGE_RE = /<span class="lg" [^>]*><span class="lgr">(?:<span class="lg[btd]"[^>]*><\/span>)*<\/span><\/span>/;
const { n135 } = require('./_n135'); // (1.35's colours left out — see tests/_n135.js)
const { clk169, mar169 } = require('./_n169'); // (1.69.0's clock in Real's form and a margin in words, mapped onto 1.28's line — see tests/_n169.js)
const d1 = h => String(h).replace(/(<b class="lp">[^<\d]*)(\d+\.\d+)(<\/b>)/g, (m, a, v, c) => `${a}${(+v).toFixed(1)}${c}`); // (1.63.5: 1.28's projection to one decimal, as the panel writes it now)
const strip = h => n135(String(h).replace(/<span class="dim"> · (?:before|as read) [\d.]+<\/span>/g, '') /* (1.96.0: a card's live line ends with its number from before the game) */.replace(BAND_RE, '').replace(GAUGE_RE, '').replace(/ <span class="dim pfm">\([^<]*\)<\/span>/g, '').replace(/<span class="badge2 newsb(?: hard)? pfb">[^<]*<\/span> /g, '')).replace(/on track for /g, 'projected ').replace(/(<b class="lp">[^<\d]*)(\d+\.\d+)(<\/b>)/g, (m, a, v, c) => `${a}${(+v).toFixed(1)}${c}`); // (1.51: the live number says "on track for"; 1.63.5: to one decimal) // (the line as 1.28 drew it; 1.35's colours and their data left out; 1.65.0 (a): a prop's minutes / fouls chip and its badge too — tests/v165a_unit.js)
const bandOfHtml = h => (String(h).match(/<span class="lbv">([^<]*)<\/span>/) || [])[1];
const styleOf = (h, cls) => { const m = String(h).match(new RegExp(`<span class="${cls}" style="([^"]*)"`)); if (!m) return null; const o = {}; for (const [, k, v] of m[1].matchAll(/--(\w+):([^;]+)/g)) o[k] = +v; return o; };
// (1.29.1: the card the pointer opens on a gauge — popHtml — read from the gauge the line drew; cv: the value under the pointer)
const cardOf = (S, h, cv = null) => { const d = gaugeData(h); if (!d) return ''; const g = { dataset: d, closest: () => null, getBoundingClientRect: () => ({ left: 0, width: 240 }) }; return unesc(String(S.popHtml(g, null, cv)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')).trim(); };
const gaugeData = h => { const m = String(h).match(/<span class="lg"([^>]*)>/); if (!m) return null; const d = {}; for (const [, k, v] of m[1].matchAll(/data-([a-z]+)="([^"]*)"/g)) d[k] = unesc(v); return d; };

(async () => {
  const BASE = ['trackPick', 'trackHtml', 'tagBets', 'stampLive0', 'fracLeftRaw', 'cur'];
  // (1.63.13: soccer's rest learns from what the game shows after the reading — gameOpen, checked in v16313_unit.js; this comparison with an older version is made with it switched off, so it still shows nothing ELSE changed)
  const SRC_NO_OPEN = (() => { const s0 = require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8'), k = 'function gameOpen(expSince, goals, xgSince) {'; if (!s0.includes(k)) throw new Error('gameOpen not found'); const kp = '  function prdRatio(sport, what, which, wl, toEnd) {'; return require('./_xs').noOtRamp(require('./_xs').noMarK(s0)) /* (the review's fix round, B-3: the overtime's way in off, tests/v1790m2_unit.js 7d checks it) */.replace(k, `${k} return 1;`).replace(kp, `${kp} return 1;`); /* (1.79.0 XS: the margin's measured spread in play off too — tests/v1790xs_unit.js checks it) */ })(); // (1.70.12 (p): a basketball part's measured spread — prdRatio — taken out here as gameOpen is: tested in tests/v17012p_unit.js; everything else compared with 1.28 as before)
  const S = load([...BASE, 'tickAt', 'bandOf', 'bandTxt', 'bandHtml', 'gaugeHtml', 'gaugeScale', 'gaugeAt', 'tickCalm', 'poisQ', 'liveNumsHtml', 'topHtml', 'projNumHtml', 'CSS', 'popHtml'], { settings: { minConf: 60 } }, { src: require('./_fbc').noFb(require('./_soc').noSoc(SRC_NO_OPEN)) } /* (soccer's and football's own clocks taken out as well — tests/_soc.js, _fbc.js) */);
  const OLD = gitShow('efdf6b7');
  const O = OLD ? load(BASE, { settings: { minConf: 60 } }, { src: OLD }) : null;

  // ── the fixtures (each sets a copy of the script up the same way, so 1.28 and 1.29 can be held side by side) ──
  const T = (market, pick, confidence, team = 'game', counts = 'score', more = {}) => ({ market, pick, confidence, team, counts, reason: 'r', against: 'a', ...more });
  const nbaNames = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
  const Gm = (a, h, per, min, sec, more = {}) => ({ id: 77, sport: 'nba', status: 'inprogress', period: per, periodName: ['', '1st', '2nd', '3rd', '4th'][per], timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, ...more });
  const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
  const nbaBox = (pts, more = {}) => [pl(1, 'Pascal', 'Siakam', { min: 20, pts, reb: 3, '3fg': '2/4', ...more }), pl(2, 'Jarrett', 'Allen', { min: 18, pts: 10, reb: 7 })];
  const NBA = () => [
    [T('Spread', 'CLE -7.5', 66, 'CLE'), false, 'nba spread (a margin, the normal)'], [T('Total Points', 'Over 220.5', 62), false, 'nba total (basketball points, the normal)'],
    [T('CLE Rebounds', 'Over 45.5', 62, 'CLE', 'rebounds', { projection: 47 }), false, 'nba team rebounds over (a count, Poisson)'], [T('CLE Rebounds', 'Under 50.5', 62, 'CLE', 'rebounds', { projection: 47 }), false, 'nba team rebounds under (a count, Poisson)'],
    [T('1st Half Total Points', 'Over 110.5', 62), false, 'nba 1st-half total'], [T('2nd Quarter Total Points', 'Over 50.5', 62), false, 'nba 2nd-quarter total (ends with the period being played)'],
    [T('Overtime', 'No', 90), false, 'nba overtime no (no numbers)'],
    [{ player: 'Pascal Siakam', market: 'Points', line: '22.5', pick: 'over', projection: 24, confidence: 64, range_low: 16, range_high: 32, reason: 'r', at0: 11 }, true, 'nba prop points'],
    [{ player: 'Pascal Siakam', market: 'Made Threes', line: '2.5', pick: 'over', projection: 3, confidence: 60, range_low: 1, range_high: 5, reason: 'r', at0: 1 }, true, 'nba prop threes (a count, Poisson)'],
    [{ player: 'Pascal Siakam', market: 'Rebounds', line: '6.5', pick: 'under', projection: 6, confidence: 60, range_low: 3, range_high: 9, reason: 'r', at0: 2 }, true, 'nba prop rebounds under']];
  function setNba(X, { box = nbaBox(14), game = Gm(28, 33, 2, 9, 42) } = {}) {
    const S0 = Gm(22, 33, 2, 10, 32), list = NBA();
    const rec = { at: Date.now(), kind: 'live', sport: 'nba', names: nbaNames, label: 'IND @ CLE', frac: +X.fracLeftRaw(S0, 'nba').toFixed(3), fracRaw: +X.fracLeftRaw(S0, 'nba').toFixed(4), live: { away: 22, home: 33, period: '2nd', pnum: 2 },
      pred: { projected_points: { away: 104, home: 118 }, period_points: [{ part: 'H1', away: 50, home: 58 }], team_picks: list.filter(x => !x[1]).map(x => x[0]), player_props: list.filter(x => x[1]).map(x => x[0]) } };
    Object.assign(X.cur, { sport: 'nba', key: 'nba:77', liveBox: nbaBox(11), livePeriods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }], liveTeamBox: null, data: rec, preds: { pre: null, live: rec, half: null, live2: null } });
    X.tagBets(rec.pred, nbaNames, 'nba'); X.stampLive0(rec.pred, rec, S0, nbaBox(11));
    Object.assign(X.cur, { game, gameAt: Date.now(), liveBox: box, liveTeamBox: [{ teamId: 1, statValues: sv({ reb: 15 }) }, { teamId: 2, statValues: sv({ reb: 20 }) }] });
    return { rec, picks: [...rec.pred.team_picks.map((t, i) => [t, false, list.filter(x => !x[1])[i][2]]), ...rec.pred.player_props.map((t, i) => [t, true, list.filter(x => x[1])[i][2]])] };
  }
  const nhlNames = { a: ['COL', 'Colorado', 'Avalanche'], h: ['BOS', 'Boston', 'Bruins'] };
  function setNhl(X) {
    const rec = { at: Date.now(), kind: 'live', sport: 'nhl', label: 'COL @ BOS', names: nhlNames, frac: 0.667, fracRaw: 0.667, live: { away: 1, home: 1, period: '1st', pnum: 1 }, pred: { projected_points: { away: 3, home: 3 }, team_picks: [
      T('COL Penalty Minutes', 'Over 8.5', 62, 'COL', 'penalty minutes', { projection: 11, at0: 6 }), T('Total Goals', 'Over 5.5', 62), T('Puck Line', 'COL +1.5', 62, 'COL'), T('COL Team Total', 'Over 2.5', 62, 'COL'), T('Overtime', 'No', 70)], player_props: [] } };
    const game = { id: 5, sport: 'nhl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 20, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2 };
    Object.assign(X.cur, { sport: 'nhl', key: 'nhl:5', game, gameAt: Date.now(), liveBox: null, livePeriods: [{ label: '1st', awayTeamScore: 1, homeTeamScore: 1 }], liveTeamBox: [{ teamId: 1, statValues: [{ label: 'pim', value: 6 }] }, { teamId: 2, statValues: [{ label: 'pim', value: 4 }] }], data: rec, preds: { pre: null, live: rec, half: null, live2: null } });
    return { rec, picks: rec.pred.team_picks.map((t, i) => [t, false, ['nhl penalty minutes (minors of 2)', 'nhl total goals (goals, Poisson)', 'nhl puck line (a margin of goals)', 'nhl team total', 'nhl overtime no (no numbers)'][i]]) };
  }
  function setMlb(X) {
    const rec = { at: Date.now(), kind: 'pre', sport: 'mlb', label: 'NYY @ BOS', names: { a: ['NYY', 'New York', 'Yankees'], h: ['BOS', 'Boston', 'Red Sox'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 4.2, home: 4.8 }, team_picks: [T('Total Runs', 'Over 8.5', 60)], player_props: [] } };
    const game = { id: 9, sport: 'mlb', status: 'inprogress', period: 6, periodName: 'Top 6th', awayTeamScore: 2, homeTeamScore: 3, awayTeamId: 1, homeTeamId: 2 };
    Object.assign(X.cur, { sport: 'mlb', key: 'mlb:9', game, gameAt: Date.now(), liveBox: null, livePeriods: null, liveTeamBox: null, data: rec, preds: { pre: rec, live: null, half: null, live2: null } });
    return { rec, picks: [[rec.pred.team_picks[0], false, 'mlb total runs (no clock)']] };
  }
  const socNames = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
  function setSoccer(X) {
    const rec = { at: Date.now() - 20 * 60000, kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names: socNames, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 1.5, home: 1.0 },
      team_picks: [T('Total Goals', 'Under 3.5', 80), T('LEC Team Total', 'Under 1.5', 78, 'LEC'), T('Asian Handicap', 'LEC +1.5', 72, 'LEC'), T('Both Teams To Score', 'No', 66)], player_props: [] } };
    const game = { id: 1, sport: 'soccer', status: 'inprogress', period: 1, timeRemainingMinutes: 9, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 0, periodName: 'H1', awayTeamId: 1, homeTeamId: 2 };
    Object.assign(X.cur, { sport: 'soccer', key: 'soccer:1', game, gameAt: Date.now(), liveBox: [{ player: { firstName: 'Charles', lastName: 'De Ketelaere' }, statValues: [{ label: 'goal', value: 1 }] }, {}, {}, {}], livePeriods: null, liveTeamBox: null, data: rec, preds: { pre: rec, live: null, half: null, live2: null } });
    return { rec, picks: rec.pred.team_picks.map((t, i) => [t, false, ['soccer total goals under', 'soccer team total under', 'soccer handicap (a margin of goals)', 'soccer both teams to score (no numbers)'][i]]) };
  }
  function setNfl(X) {
    const nm = { a: ['KC', 'Kansas City', 'Chiefs'], h: ['BUF', 'Buffalo', 'Bills'] };
    const rec = { at: Date.now(), kind: 'pre', sport: 'nfl', label: 'KC @ BUF', names: nm, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 24, home: 27 }, team_picks: [
      T('Total Points', 'Over 50.5', 62), T('Spread', 'BUF -3.5', 62, 'BUF'), T('BUF Total Yards', 'Over 360.5', 62, 'BUF', 'yards', { projection: 380 }), T('KC Sacks', 'Over 2.5', 62, 'KC', 'sacks', { projection: 3 })],
      player_props: [{ player: 'Patrick Mahomes', market: 'Passing Yards', line: '265.5', pick: 'over', projection: 280, confidence: 60, range_low: 220, range_high: 340, reason: 'r' }] } };
    const game = { id: 3, sport: 'nfl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 7, timeRemainingSeconds: 30, awayTeamScore: 10, homeTeamScore: 14, awayTeamId: 1, homeTeamId: 2 };
    Object.assign(X.cur, { sport: 'nfl', key: 'nfl:3', game, gameAt: Date.now(), liveBox: [{ teamId: 1, playerId: 5, player: { firstName: 'Patrick', lastName: 'Mahomes' }, statValues: sv({ pass: '12/18', pyds: 140, ptd: 1, int: 0 }) }], livePeriods: [{ label: '1st', awayTeamScore: 7, homeTeamScore: 7 }],
      liveTeamBox: [{ teamId: 1, statValues: sv({ yds: 180, pyds: 140, sack: 1 }) }, { teamId: 2, statValues: sv({ yds: 200, pyds: 150, sack: 2 }) }], data: rec, preds: { pre: rec, live: null, half: null, live2: null } });
    return { rec, picks: [...rec.pred.team_picks.map((t, i) => [t, false, ['nfl total points (scoring plays)', 'nfl spread (a margin of scoring plays)', 'nfl team yards (their wide spread)', 'nfl sacks (a count)'][i]]), [rec.pred.player_props[0], true, 'nfl passing yards prop']] };
  }
  const SETS = [['nba', setNba], ['nhl', setNhl], ['mlb', setMlb], ['soccer', setSoccer], ['nfl', setNfl]];
  const lines = {}; // label → { t, isProp, rec, st, h }
  for (const [, set] of SETS) { const { rec, picks } = set(S); for (const [t, isProp, label] of picks) { const st = S.trackPick(t, isProp, rec, S.cur.game, S.cur.liveBox); lines[label] = { t, isProp, rec, st, n: st && st.nums, h: String(S.trackHtml(t, isProp, rec)) }; } }
  const L = k => lines[k] || {};

  // ── 1. the tracker hands back how what is still to come is spread, the line and the direction ──
  { const n = L('nba team rebounds over (a count, Poisson)').n;
    check('a team count: Poisson, its mean what is still expected (λ = what the tracker prices with), with the line and the direction', !!n && n.spread?.d === 'p' && Math.abs(n.spread.l - n.more) < 1e-9 && !(n.spread.q > 1) && n.line === 45.5 && n.dir === 'over', n && { spread: n.spread, more: n.more, line: n.line, dir: n.dir });
    const u = L('nba team rebounds under (a count, Poisson)').n;
    check('…an under says so', !!u && u.spread?.d === 'p' && u.line === 50.5 && u.dir === 'under', u && { line: u.line, dir: u.dir }); }
  { const n = L('nhl penalty minutes (minors of 2)').n;
    check('hockey\'s penalty minutes: Poisson in minors of 2 (λ = the expected minutes ÷ 2, lumps of 2 — as the tracker prices them, lumpOf)', !!n && n.spread?.d === 'p' && n.spread.q === 2 && Math.abs(n.spread.l * 2 - n.more) < 1e-9 && n.line === 8.5 && n.dir === 'over', n && n.spread); }
  { const n = L('nba total (basketball points, the normal)').n, m = L('nba spread (a margin, the normal)').n;
    check('basketball points: the normal, with its sd', !!n && n.spread?.d === 'n' && n.spread.s > 3 && n.line === 220.5 && n.dir === 'over', n && n.spread);
    check('…a basketball margin: the normal by the picked side, the line as the margin it must beat (−7.5 → over 7.5)', !!m && m.kind === 'margin' && m.who === 'CLE' && m.spread?.d === 'n' && m.spread.s > 3 && m.line === 7.5 && m.dir === 'over', m && { spread: m.spread, line: m.line, dir: m.dir, who: m.who }); }
  { const g = L('nhl total goals (goals, Poisson)').n, pk = L('nhl puck line (a margin of goals)').n, sc = L('soccer handicap (a margin of goals)').n;
    check('goals: each side\'s goals still to come, as the tracker prices them (sideDist / convDist)', !!g && g.spread?.d === 'e' && g.spread.sp === 'nhl' && g.spread.a?.length === 2 && g.spread.b?.length === 2 && g.spread.g === 1, g && g.spread);
    check('…a margin of goals: the picked side less the other (convDist −1), a + line as a margin it must stay above', !!pk && pk.spread?.d === 'e' && pk.spread.g === -1 && pk.line === -1.5 && pk.dir === 'over' && !!sc && sc.spread?.d === 'e' && sc.spread.sp === 'soccer' && sc.who === 'LEC', [pk && pk.spread, sc && sc.spread]); }
  { const n = L('nba prop threes (a count, Poisson)').n, p = L('nba prop points').n;
    check('a prop counted one at a time: Poisson', !!n && n.spread?.d === 'p' && Math.abs(n.spread.l - n.more) < 1e-9 && n.line === 2.5 && n.dir === 'over', n && n.spread);
    check('…a prop the tracker prices with the normal: its sd (from his range, as the tracker has it) and the floor it keeps', !!p && (p.spread?.d === 'n' ? p.spread.s > 0 && p.spread.f === 0.3 : p.spread?.d === 'p') && p.line === 22.5, p && p.spread); }
  { const y = { kind: 'count', have: 120, more: 140, secs: 1800, spread: { d: 'y' } }, b = S.bandOf(y), sd = Math.max(1.2 * Math.sqrt(140), 0.3 * 140), ty = L('nfl team yards (their wide spread)'), tb = ty.n && S.bandOf(ty.n);
    check('yards: their own wide spread (the larger of 1.2·√rest and 0.3·rest — the tracker\'s), a football team\'s yards through the tracker too', !!b && b[0] === Math.round(260 - Z * sd) && b[1] === Math.round(260 + Z * sd) && ty.n?.spread?.d === 'y' && !!tb && tb[0] >= ty.n.have && tb[0] < ty.n.have + ty.n.more && tb[1] > ty.n.have + ty.n.more, { synthetic: b, team: tb, line: txtOf(ty.h) }); }
  { const f = L('nfl total points (scoring plays)').n, m = L('nfl spread (a margin of scoring plays)').n;
    // (1.69.0 (k): a margin's band in words as Results writes it — "KC by 12 to BUF by 24" — the user's "Yes go with the recommendation"; it was "BUF −12 to +24")
    check('football\'s score: each side\'s scoring still to come as the tracker prices it (sideDist), a total and a margin', f?.spread?.d === 'e' && f.spread.sp === 'nfl' && f.spread.g === 1 && m?.spread?.d === 'e' && m.spread.g === -1 && m.who === 'BUF' && /^KC by \d+ to BUF by \d+$/.test(bandOfHtml(L('nfl spread (a margin of scoring plays)').h)), [bandOfHtml(L('nfl total points (scoring plays)').h), bandOfHtml(L('nfl spread (a margin of scoring plays)').h)]); }

  // ── 2. the band: the 10th to the 90th of the final number ──
  { const x = L('nba team rebounds over (a count, Poisson)'), n = x.n, b = S.bandOf(n), want = [n.have + poisK(n.spread.l, 0.1), n.have + poisK(n.spread.l, 0.9)];
    check('a count\'s band: what it has + the 10th and 90th of Poisson(what is still expected) — " · likely 46–60"', !!b && b[0] === want[0] && b[1] === want[1] && bandOfHtml(x.h) === `${want[0]}–${want[1]}` && /· on track for \d+\.\d · likely \d+–\d+(?: · (?:before|as read) [\d.]+)?$/.test(txtOf(x.h)), { band: b, want, line: txtOf(x.h) }); }
  { const x = L('nhl penalty minutes (minors of 2)'), n = x.n, b = S.bandOf(n);
    check('penalty minutes: the band moves in minors — both ends are what it has + an even number of minutes', !!b && (b[0] - n.have) % 2 === 0 && (b[1] - n.have) % 2 === 0 && b[0] === n.have + 2 * poisK(n.spread.l, 0.1) && b[1] === n.have + 2 * poisK(n.spread.l, 0.9), { have: n.have, band: b, line: txtOf(x.h) }); }
  { const x = L('nba total (basketball points, the normal)'), n = x.n, b = S.bandOf(n), mean = n.have + n.more;
    check('basketball points: the projection ± 1.28 sd, whole points', !!b && b[0] === Math.round(mean - Z * n.spread.s) && b[1] === Math.round(mean + Z * n.spread.s) && b[0] < mean && b[1] > mean, { band: b, mean: +mean.toFixed(2), sd: +n.spread.s.toFixed(2) }); }
  { const x = L('nba spread (a margin, the normal)'), n = x.n, b = S.bandOf(n), mean = n.have + n.more;
    // (1.69.0 (k): in words — "likely IND by 5 to CLE by 21" — the user's "Yes go with the recommendation"; it was "likely CLE −5 to +21")
    check('a margin\'s band is the picked side\'s margin, in words — "likely IND by 5 to CLE by 21" (never clipped at what it has: a lead can shrink)', !!b && b[0] === Math.round(mean - Z * n.spread.s) && b[1] === Math.round(mean + Z * n.spread.s) && b[0] < n.have && /^(IND by \d+ to CLE by \d+|level to CLE by \d+|CLE by \d+ to \d+)$/.test(bandOfHtml(x.h)) && /· on track for CLE by \d+\.\d · likely (IND by \d+ to CLE by \d+|level to CLE by \d+|CLE by \d+ to \d+)$/.test(txtOf(x.h)), { band: b, text: bandOfHtml(x.h) }); }
  { const g = L('nhl total goals (goals, Poisson)'), pk = L('nhl puck line (a margin of goals)'), sc = L('soccer handicap (a margin of goals)');
    const bg = S.bandOf(g.n), bp = S.bandOf(pk.n), bs = S.bandOf(sc.n);
    // (1.69.0 (k): in words — "BOS by 3 to COL by 3" — the user's "Yes go with the recommendation"; it was "COL −3 to +3")
    check('goals: whole goals, never below what is on the board; a margin of goals either way of level ("BOS by 3 to COL by 3")', !!bg && Number.isInteger(bg[0]) && bg[0] >= g.n.have && bg[1] > bg[0] && !!bp && bp[0] < 0 && bp[1] > 0 && /^BOS by \d to COL by \d$/.test(bandOfHtml(pk.h)) && !!bs && /^(LEC by|ATA by|level)/.test(bandOfHtml(sc.h)), [bandOfHtml(g.h), bandOfHtml(pk.h), bandOfHtml(sc.h)]); }
  { const a = { kind: 'count', have: 3, more: 0, spread: { d: 'p', l: 0 } }, m0 = { kind: 'margin', who: 'CLE', have: 0, more: 0, spread: { d: 'n', s: 0 } };
    // (1.69.0 (k): a level margin is "level", as Results writes it — the user's "Yes go with the recommendation"; it was "CLE 0")
    check('nothing left to come: the band is what it has ("3"; a margin level: "level")', S.bandTxt(a, S.bandOf(a)) === '3' && S.bandTxt(m0, S.bandOf(m0)) === 'level', [S.bandTxt(a, S.bandOf(a)), S.bandTxt(m0, S.bandOf(m0))]); }
  { const h = L('nba prop points').h, c = cardOf(S, h);
    check('the band\'s words carry no native title (1.29.1: the card the pointer opens says it) — and the card reads the band as a range, never a chance: "Likely … (8 times in 10)", "where it is likely to end, 8 times in 10"', !/<span class="lb" [^>]*title=/.test(h) && !/<span class="lg" [^>]*title=/.test(h) && /Likely \d+–\d+ \(8 times in 10\)/.test(c) && /where it is likely to end, 8 times in 10/.test(c) && !/%/.test(c), c); }

  // ── 3. no % anywhere; no band where there are no numbers or the line is settled; nothing on the Projections tab ──
  { const live = Object.entries(lines).filter(([, x]) => x.n && x.n.spread);
    check('every live line with numbers shows its band and its gauge — and nothing in it (title, data, style) holds a %', live.length >= 14 && live.every(([, x]) => BAND_RE.test(x.h) && GAUGE_RE.test(x.h) && !/%/.test(x.h)), live.filter(([, x]) => !(BAND_RE.test(x.h) && GAUGE_RE.test(x.h)) || /%/.test(x.h)).map(([k, x]) => [k, x.h.slice(0, 300)])); }
  { const none = ['nba overtime no (no numbers)', 'nhl overtime no (no numbers)', 'soccer both teams to score (no numbers)'].map(k => L(k));
    check('picks without numbers (overtime, both teams to score): no band, no gauge — the tracker\'s words as before', none.every(x => !!x.st && !x.n && !/class="l[bg]"/.test(x.h) && /^<div class="trk"><span class="tl">Live: /.test(x.h)), none.map(x => txtOf(x.h))); }
  { setNba(S, { box: nbaBox(14, { pf: 6 }) }); const sia = L('nba prop points').t, h = String(S.trackHtml(sia, true, L('nba prop points').rec)), st = S.trackPick(sia, true, L('nba prop points').rec, S.cur.game, S.cur.liveBox);
    check('a player who can\'t add more (fouled out): no band, no gauge — his number is what it is', /fouled out/.test(txtOf(h)) && !/class="l[bg]"/.test(h) && (st?.done || (st?.nums && st.nums.spread === null)), txtOf(h)); }
  { // (review: a player Real's in-game injuries list as out — hurtF 0 — projects nothing more, yet kept a band "likely 14–22" that ticked down the clock)
    const out = [];
    for (const status of ['Out', 'Day-To-Day', 'Questionable']) {
      setNba(S); S.cur.liveInjuries = [{ player: { firstName: 'Pascal', lastName: 'Siakam' }, status, boxScoreLabel: `${status} (ankle)` }];
      for (const k of ['nba prop points', 'nba prop threes (a count, Poisson)']) { const x = L(k), st = S.trackPick(x.t, true, x.rec, S.cur.game, S.cur.liveBox), h = String(S.trackHtml(x.t, true, x.rec)); out.push({ status, k, spread: st?.nums?.spread ?? null, band: /class="l[bg]"/.test(h), txt: txtOf(h) }); }
    }
    S.cur.liveInjuries = null;
    const gone = out.filter(o => o.status !== 'Questionable'), q = out.filter(o => o.status === 'Questionable');
    check('a player out hurt (Real\'s in-game injuries: "Out", "Day-To-Day" — he can add nothing more, as his projection says): no band, no gauge — as for a player who is gone; one questionable keeps his (half the rest still to come)', gone.every(o => o.spread === null && !o.band && /on track for (14|2)\.0 /.test(o.txt) && !/likely/.test(o.txt)) && q.every(o => o.spread && o.band && /likely/.test(o.txt)), out.map(o => `${o.status} · ${o.k}: ${o.txt}`)); }
  const mlbTied = X => { // (review: a baseball game level in the 9th or later — the projection counts the run that must come, the price adds it on top: "projected 9.000 · likely 9–11")
    const rec = { at: Date.now(), kind: 'pre', sport: 'mlb', label: 'NYY @ BOS', names: { a: ['NYY', 'New York', 'Yankees'], h: ['BOS', 'Boston', 'Red Sox'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 4.2, home: 4.8 }, team_picks: [T('Total Runs', 'Under 9.5', 60), T('Total Runs', 'Over 9.5', 60), T('NYY Team Total', 'Over 4.5', 60, 'NYY')], player_props: [] } };
    return [9, 10, 7].map(per => { const game = { id: 9, sport: 'mlb', status: 'inprogress', period: per, periodName: `Top ${per}th`, awayTeamScore: 4, homeTeamScore: 4, awayTeamId: 1, homeTeamId: 2 };
      Object.assign(X.cur, { sport: 'mlb', key: 'mlb:9', game, gameAt: Date.now(), liveBox: null, livePeriods: null, liveTeamBox: null, data: rec, preds: { pre: rec, live: null, half: null, live2: null } });
      return rec.pred.team_picks.map(t => ({ per, pick: `${t.market} ${t.pick}`, st: X.trackPick(t, false, rec, game, null), h: String(X.trackHtml(t, false, rec)) })); }).flat(); };
  { const r = mlbTied(S), tied = r.filter(x => x.per >= 9 && /^Total/.test(x.pick)), other = r.filter(x => !tied.includes(x));
    // (1.29 track: the game's total level from the 9th on is the board's 8 and what is still to come played on until someone leads —
    //  its band from the very distribution its price reads (d "b"), never below the run that must come; tests/v129_track_unit.js)
    check('baseball level in the 9th or later: the game\'s total is the board\'s 8, its band from the distribution its price reads (at least one more run) — the 7th, and a team\'s own total, keep theirs', tied.every(x => x.st?.nums && x.st.nums.spread?.d === 'b' && x.st.nums.have === 8 && x.st.nums.more >= 1 && /likely (9|1\d)–/.test(txtOf(x.h))) && other.every(x => x.st?.nums?.spread && /likely/.test(txtOf(x.h))), r.map(x => `${x.per} ${x.pick}: ${txtOf(x.h)}`)); }
  { setNba(S, { box: [pl(1, 'Pascal', 'Siakam', { min: 20, pts: 14, reb: 3, '3fg': '3/5' }), pl(2, 'Jarrett', 'Allen', { min: 18, pts: 10, reb: 7 })] });
    const x = L('nba prop threes (a count, Poisson)'), h = String(S.trackHtml(x.t, true, x.rec));
    check('a line already settled (he has his 3rd three on an Over 2.5): won — no band, no gauge', /→ <span class="now [^"]*">won<\/span>/.test(h) && !/class="l[bg]"/.test(h), txtOf(h)); }
  { setNba(S, { game: { ...Gm(104, 118, 4, 0, 0), status: 'closed', isClosed: true, periodName: 'Final' } }); const x = L('nba total (basketball points, the normal)'), h = String(S.trackHtml(x.t, false, x.rec));
    check('at the final: "Final: …" and how it finished — no band, no gauge', /^Final: /.test(txtOf(h)) && !/class="l[bg]"/.test(h), txtOf(h)); }
  setNba(S);
  { const src = String(S.projNumHtml);
    check('not on the Projections tab: its live numbers (projNumHtml) carry no band or gauge', !/band|gauge|class="l[bg]/.test(src) && !/likely|class="l[bg]"/.test(String(S.projNumHtml(14, 10, 2022, true, 1))), src.slice(0, 90).replace(/\s+/g, ' ')); }

  // ── 4. the gauge: a neutral bar, the band shaded, the line a tick with its number, the projection a dot — every position inside the bar ──
  { const bad = [];
    for (const [k, x] of Object.entries(lines)) {
      if (!x.n || !x.n.spread) continue;
      const d = gaugeData(x.h), a = +d.a, z = +d.z, lgb = styleOf(x.h, 'lgb'), lgt = styleOf(x.h, 'lgt'), lgd = styleOf(x.h, 'lgd'), b = S.bandOf(x.n), proj = x.n.have + x.n.more, P = v => (v - a) / (z - a);
      const ok = a < z && lgb && lgd && [lgb.x, lgb.x + lgb.w, lgd.x, lgt ? lgt.x : 0.5].every(v => v >= 0 && v <= 1 + 1e-9) && lgb.w >= 0
        && Math.abs(lgb.x - P(b[0])) < 2e-4 && Math.abs(lgb.x + lgb.w - P(b[1])) < 3e-4 && Math.abs(lgd.x - P(proj)) < 2e-4 && (!lgt || Math.abs(lgt.x - P(x.n.line)) < 2e-4)
        && lgd.x >= lgb.x - 1e-4 && lgd.x <= lgb.x + lgb.w + 1e-4 // (the projection sits inside its band)
        && [0, 0.1, 0.25, 0.5, 0.75, 1].every(r => { const br = S.bandOf(x.n, r); return !br || (br[0] >= a && br[1] <= z); }); // (the scale holds the band all the way to the end: fixed at the render)
      if (!ok) bad.push([k, { a, z, lgb, lgt, lgd, band: b, proj, line: x.n.line }]);
    }
    check('the gauge\'s band, tick and dot are where the band, the line and the projection are on its scale — all inside the bar, the dot inside the band, and the scale holds the band to the end of its stretch', !bad.length, bad.length ? bad : `${Object.values(lines).filter(x => x.n && x.n.spread).length} gauges`); }
  { const x = L('nba total (basketball points, the normal)');
    check('…the tick carries the line\'s number (shown under it by the stylesheet, so the line\'s words stay as they are)', /<span class="lgt" style="--x:[\d.]+" data-n="220\.5"><\/span>/.test(x.h) && /Line 220\.5 — (below|inside|above) the likely range/.test(cardOf(S, x.h)), [(x.h.match(/<span class="lgt"[^>]*>/) || [''])[0], cardOf(S, x.h)]); }
  { // (review: a margin's tick said "+1.5" under "BOS −1.5", "−0.3" for a +0.25 handicap, "−0.5" for a double chance, "4.5" for a "5+" rung — the
    //  gauge reads the picked side's margin, so its tick says what that margin must be, its title the pick's line as written; a count's tick its line as written)
    const tickOf = h => (String(h).match(/<span class="lgt"[^>]*data-n="([^"]*)"/) || [])[1], tipOf = h => cardOf(S, h); // (1.29.1: the card names the pick's line as written — no native title)
    const sp = L('nba spread (a margin, the normal)').h, pk = L('nhl puck line (a margin of goals)').h, nf = L('nfl spread (a margin of scoring plays)').h;
    check('a margin\'s tick says what the picked side\'s margin must be ("win by 8+" for CLE −7.5, "lose by up to 1" for COL +1.5, "win by 4+" for BUF −3.5) and its title names the pick\'s line as written', tickOf(sp) === 'win by 8+' && /Needs CLE −7\.5 — must win by 8\+ — /.test(tipOf(sp)) && tickOf(pk) === 'lose by up to 1' && /Needs COL \+1\.5 — can lose by up to 1 — /.test(tipOf(pk)) && tickOf(nf) === 'win by 4+', [tickOf(sp), tipOf(sp), tickOf(pk), tipOf(pk), tickOf(nf)]);
    const rec = { at: Date.now(), kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names: socNames, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 1.5, home: 1.0 }, period_points: [], team_picks: [
      T('Asian Handicap', 'LEC +0.25', 60, 'LEC'), T('Asian Handicap', 'ATA -0.75', 60, 'ATA'), T('Double Chance', 'LEC or Draw', 60, 'LEC'), T('Moneyline', 'ATA', 60, 'ATA'), T('ATA Corners', '5+', 60, 'ATA', 'corners', { projection: 6 }), T('Total Goals', 'Over 2.25', 60)], player_props: [] } };
    Object.assign(S.cur, { sport: 'soccer', key: 'soccer:2', game: { id: 2, sport: 'soccer', status: 'inprogress', period: 1, periodName: 'H1', timeRemainingMinutes: 20, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 1, homeTeamId: 2 }, gameAt: Date.now(), liveBox: [], livePeriods: null,
      liveTeamBox: [{ teamId: 1, statValues: sv({ cor: 2 }) }, { teamId: 2, statValues: sv({ cor: 1 }) }], data: rec, preds: { pre: rec, live: null, half: null, live2: null } });
    const hs = rec.pred.team_picks.map(t => String(S.trackHtml(t, false, rec))), ticks = hs.map(tickOf), tips = hs.map(tipOf);
    check('…a quarter handicap\'s sign and its number as written ("LEC +0.25 — must not lose", "ATA −0.75"), a double chance "win or draw", a moneyline "win", a rung "5+", a quarter total "2.25" — never rounded, never turned', JSON.stringify(ticks) === JSON.stringify(['not lose', 'win', 'win or draw', 'win', '5+', '2.25']) && /Needs LEC \+0\.25 — must not lose — /.test(tips[0]) && /Needs ATA −0\.75 — must win by 1\+ — /.test(tips[1]) && /Needs LEC — a win or a draw — /.test(tips[2]) && /Needs ATA to win — /.test(tips[3]) && /Line 5\+ — /.test(tips[4]) && /Line 2\.25 — /.test(tips[5]) && hs.every(h => !/%/.test(h)) && tips.every(c => !/%/.test(c)), { ticks, tips }); }
  { const css = String(S.CSS), rules = [...css.matchAll(/(\.(?:lb|lbv|lg|lgr|lgb|lgt|lgd)\b[^{]*)\{([^}]*)\}/g)].map(m => m[0]);
    check('neutral colours only: the band\'s and gauge\'s rules use no grade colour (--ga…--gf) and no tone (ok / mid / bad / red / accent)', rules.length >= 7 && rules.every(r => !/--g[a-f]\b|--ok|--mid|--bad|--red|--cal|t-ok|t-bad/.test(r) && (!/--acc/.test(r) || /^\.lgd\s*\{[^}]*background:\s*var\(--acc\)[^}]*\}$/.test(r))) && rules.filter(r => /--acc/.test(r)).length <= 1 /* (1.82.0, the look: the owner's drawing has the "on track" dot in the panel's blue, as its words above it — a place on the bar, no grade: that one rule, its fill alone; everything else on it stays neutral) */, rules.map(r => r.slice(0, 60))); }

  // ── 5. between reads: the band narrows with the time left and the dot moves with the projection (tickCalm, as tickLive calls it) ──
  /** A gauge as the panel holds it: its data, its line's band text (found through its parent, as in the panel), the band's and the dot's styles. */
  function fakeGauge(h) {
    const st = sty0 => ({ p: { ...sty0 }, sets: 0, setProperty(k, v) { this.p[k] = String(v); this.sets++; }, getPropertyValue(k) { return this.p[k] ?? ''; } });
    const lb = styleOf(h, 'lgb'), ld = styleOf(h, 'lgd');
    const lbv = { t: bandOfHtml(h), writes: 0, get textContent() { return this.t; }, set textContent(v) { this.t = v; this.writes++; } };
    const lgb = { style: st({ '--x': String(lb.x), '--w': String(lb.w) }) }, lgd = { style: st({ '--x': String(ld.x) }) };
    const el = { dataset: gaugeData(h), parentElement: { querySelector: s => (s === '.lbv' ? lbv : null) }, querySelector: s => (s === '.lgb' ? lgb : s === '.lgd' ? lgd : null) };
    return { el, lbv, lgb, lgd, writes: () => lbv.writes + lgb.style.sets + lgd.style.sets };
  }
  const asked = [];
  const rootOf = (...gs) => ({ querySelectorAll: sel => { asked.push(sel); return sel === '.lg[data-t="1"]' ? gs.map(g => g.el).filter(e => e.dataset.t === '1') : []; } });
  { const x = L('nba total (basketball points, the normal)'), g = fakeGauge(x.h), root = rootOf(g), secs = x.n.secs, n0 = { ...x.n };
    S.tickCalm(0, root);
    check('at the render\'s own moment nothing is written — what the render drew is what is there', g.writes() === 0 && g.lbv.t === bandOfHtml(x.h), { writes: g.writes(), band: g.lbv.t });
    const widths = [], texts = [];
    for (const run of [0, secs * 0.25, secs * 0.5, secs * 0.75, secs * 0.95]) { S.tickCalm(run, root); widths.push(+g.lgb.style.p['--w']); texts.push(g.lbv.t); }
    const [lo, hi] = g.lbv.t.split('–').map(Number), want = S.bandOf(n0, (secs - secs * 0.95) / secs);
    check('as the shown clock runs the band narrows — the sd by √(time left ÷ time left at the read) — and its words with it', widths.every((w, i) => i === 0 || w < widths[i - 1]) && texts[0] !== texts[4] && Math.abs(lo - want[0]) <= 1 && Math.abs(hi - want[1]) <= 1, { widths, texts });
    const dot = +g.lgd.style.p['--x'], proj = S.tickAt(secs, x.n.have, x.n.more, secs * 0.95).proj, a = +g.el.dataset.a, z = +g.el.dataset.z;
    check('…the dot moves with the projection as tickAt slides it (where the projection is shown is where the dot is)', Math.abs(dot - (proj - a) / (z - a)) < 2e-4, { dot, at: +((proj - a) / (z - a)).toFixed(4) });
    const w0 = g.writes(); S.tickCalm(secs * 0.95, root); S.tickCalm(secs * 0.95 + 0.001, root);
    check('…written only when something changes (the same moment again: no write)', g.writes() === w0, { before: w0, after: g.writes() });
    S.tickCalm(secs + 60, root);
    check('a pick at the end of its stretch: the band closes on what it has, the dot on it too — the clock never runs past the end (tickAt)', g.lbv.t === String(x.n.have) && +g.lgb.style.p['--w'] === 0 && Math.abs(+g.lgd.style.p['--x'] - (x.n.have - a) / (z - a)) < 2e-4, { band: g.lbv.t, w: g.lgb.style.p['--w'] }); }
  { const x = L('nba 2nd-quarter total (ends with the period being played)'), g = fakeGauge(x.h), root = rootOf(g);
    check('a 2nd-quarter pick in the 2nd quarter counts down only that quarter\'s 9:42 (582 s)', x.n && x.n.secs === 582, x.n && x.n.secs);
    S.tickCalm(582, root);
    check('…at the end of the quarter its band is what the quarter came to, its dot on it — nothing more to come', g.lbv.t === String(x.n.have) && +g.lgb.style.p['--w'] === 0, { band: g.lbv.t, have: x.n.have }); }
  { const x = L('nhl penalty minutes (minors of 2)'), g = fakeGauge(x.h), root = rootOf(g), secs = x.n.secs; const seen = new Set();
    for (let k = 0; k <= 20; k++) { S.tickCalm(secs * k / 20, root); seen.add(g.lbv.t); }
    check('penalty minutes narrowing: every band on the way is what it has + whole minors', [...seen].every(t => t.split('–').every(v => (+v - x.n.have) % 2 === 0)) && seen.size > 2, [...seen]); }
  { const x = L('nba spread (a margin, the normal)'), g = fakeGauge(x.h), root = rootOf(g), secs = x.n.secs; S.tickCalm(secs * 0.9, root);
    // (1.69.0 (k): in words — "CLE by 1 to 9" — the user's "Yes go with the recommendation"; it was "CLE +1 to +9")
    check('a margin\'s band narrows by its side too ("CLE by … to …")', /^(CLE by \d+|IND by \d+|level)( to ((CLE|IND) by )?(\d+|level))?$/.test(g.lbv.t) && g.lbv.t !== bandOfHtml(x.h), [bandOfHtml(x.h), g.lbv.t]); }
  { const x = L('mlb total runs (no clock)'), g = fakeGauge(x.h);
    check('baseball (no clock): the band at the read ("~3.5 innings left · on track for 8.500 · likely 5–12"), and its gauge never ticks (data-t 0)', /innings left · on track for \d+\.\d · likely \d+–\d+(?: · (?:before|as read) [\d.]+)?$/.test(txtOf(x.h)) && !/class="lt"/.test(x.h) && g.el.dataset.t === '0', txtOf(x.h));
    asked.length = 0; const w0 = g.writes(); S.tickCalm(900, rootOf(g));
    check('…tickCalm moves only gauges that tick (it asks for .lg[data-t="1"]), so baseball\'s stays where it was read', asked.every(s => s === '.lg[data-t="1"]') && g.writes() === w0 && g.lbv.t === bandOfHtml(x.h), { asked, band: g.lbv.t }); }

  // ── 6. Top picks: the risk fold's live line carries the same band, the gauge under it ──
  { const { rec } = setNba(S), top = String(S.topHtml(rec.pred, rec));
    const rk2 = [...top.matchAll(/<div class="rk2">(Live: [\s\S]*?)<\/div><\/div><\/div>/g)].map(m => m[1]);
    check('Top picks: each live line\'s band and its gauge under it, the same as the card\'s — no %', rk2.length > 0 && rk2.every(l => !/%/.test(l) && (!/class="lt"/.test(l) || (BAND_RE.test(l) && GAUGE_RE.test(l)))), rk2.map(l => txtOf(l))); }

  // ── 7. display only: every pick is priced as 1.28 priced it, and its line reads as before but for the band ──
  if (!O) noHistory(check, 'efdf6b7', 'the tracker prices every pick exactly as 1.28 did');
  else {
    const diff = [];
    // (1.69.0: 1.28's line with the clock in Real's form — h1 — and a margin in words — k1; the other side named from the reading's own names)
    const othOf = rec => who => { const A = rec?.names?.a?.[0], H = rec?.names?.h?.[0]; return who === A ? H : who === H ? A : ''; };
    const old169 = (h, rec) => mar169(clk169(d1(String(h))), othOf(rec));
    // (1.79.0 (M1): a counted prop goes by its projection since — one "on track for" on the card and the Projections tab —, and a prop's nums
    //  carry his minutes for the readout: tests/v1790m1_unit.js. A reading made before keeps the rate its confidence gave it, so the set is
    //  priced here as such a reading's — ver —, and the new names are left out)
    const as128 = a => { a.rec.ver = '1.28.0'; return a; };
    for (const [sport, set] of SETS) {
      const a = as128(set(S)), b = set(O);
      for (let i = 0; i < a.picks.length; i++) {
        const [ta, isProp, label] = a.picks[i], tb = b.picks[i][0];
        // (1.70.1 (n)'s first build: an NHL margin's price from the walk's own end, at every point — by design (tests/v170n_unit.js): compared as the drift
        //  trigger prices it, without the walk; its card's words as before)
        const sa = S.trackPick(ta, isProp, a.rec, S.cur.game, S.cur.liveBox, sport === 'nhl' ? { noEn: true } : undefined), sb = O.trackPick(tb, isProp, b.rec, O.cur.game, O.cur.liveBox);
        const nA = sa && sa.nums ? (({ spread, line, dir, tick, tickWhat, tot, bk, src, oth, ml, mlBy, nr, np, rc, aw, mw, ...r }) => r)(sa.nums) : null, nB = sb && sb.nums ? sb.nums : null; // (1.69.0 (k1): oth — a margin's other side, for its words; no price)
        // (1.70.1 (n): the NHL's noEn leaves out only the pull's walk and Real's notice — the 3rd by the game's state, the season's shape and
        //  the overtime a level end brings are the card's own and the drift trigger's both (by design: tests/v170n_unit.js) —, so an NHL line
        //  is compared by its kind of words and its numbers' names (nums.lvlCut, a function, left out as JSON leaves it), never its price: "(expected ~N more)" and " · overtime if it ends level"
        //  read as the same)
        const nhlW = t => String(t ?? '').replace(/ \(expected ~[\d.]+ more\)/g, ' (expected ~N more)').replace(/ · overtime if it ends level/g, '');
        const same = (!sa && !sb) || (!!sa && !!sb && (sport === 'nhl' ? nhlW(sa.txt) === nhlW(sb.txt) && sa.done === sb.done && JSON.stringify(Object.keys(nA || {}).filter(k => typeof nA[k] !== 'function').sort()) === JSON.stringify(Object.keys(nB || {}).sort()) : Math.abs((sa.p ?? 0) - (sb.p ?? 0)) < 1e-12 && sa.txt === sb.txt && sa.done === sb.done && JSON.stringify(nA) === JSON.stringify(nB)));
        // (1.70.1 (n)'s first build R2: an NHL rest by the season's shape until 10:00 left — the gauge's expected more, data-m, by design; its words as before)
        const dm = h => (sport === 'nhl' ? String(h).replace(/ data-m="[^"]*"/g, ' data-m') : h);
        // (1.84.0: the NFL's total yards say in a title that they are net of the sacks — tests/v1840a_unit.js 19e; the line's words and numbers as they were)
        const netT = h => String(h).replace(' title="net of sack yards, as a total-yards line is settled"', '');
        const ha = dm(netT(strip(S.trackHtml(ta, isProp, a.rec)))), hb = dm(old169(O.trackHtml(tb, isProp, b.rec), b.rec));
        if (!same || ha !== hb) diff.push([sport, label, { p: [sa?.p, sb?.p], txt: [sa?.txt, sb?.txt], html: ha === hb ? 'same' : [ha.slice(0, 200), hb.slice(0, 200)] }]);
      }
    }
    // (the two variants of the NBA set as well: a player fouled out, a settled line, the final)
    for (const o of [{ box: nbaBox(14, { pf: 6 }), gone: true }, { box: [pl(1, 'Pascal', 'Siakam', { min: 20, pts: 30, reb: 3, '3fg': '3/5' }), pl(2, 'Jarrett', 'Allen', { min: 18, pts: 10, reb: 7 })] }, { game: Gm(60, 70, 3, 2, 0) }]) {
      const a = as128(setNba(S, o)), b = setNba(O, o);
      for (let i = 0; i < a.picks.length; i++) { const [ta, isProp, label] = a.picks[i]; if (o.gone && isProp) continue; /* (1.64.5: a player fouled out is settled in play on purpose — tests/v1645_den_unit.js) */ const sa = S.trackPick(ta, isProp, a.rec, S.cur.game, S.cur.liveBox), sb = O.trackPick(b.picks[i][0], isProp, b.rec, O.cur.game, O.cur.liveBox);
        if (Math.abs((sa?.p ?? 0) - (sb?.p ?? 0)) > 1e-12 || sa?.txt !== sb?.txt || strip(S.trackHtml(ta, isProp, a.rec)) !== old169(O.trackHtml(b.picks[i][0], isProp, b.rec), b.rec)) diff.push(['nba variant', label]); }
    }
    { // (the review's cases too: a player out hurt, baseball level in the 9th and the 10th)
      for (const status of ['Out', 'Questionable']) { const a = as128(setNba(S)), b = setNba(O); const inj = [{ player: { firstName: 'Pascal', lastName: 'Siakam' }, status }]; S.cur.liveInjuries = inj; O.cur.liveInjuries = inj;
        for (let i = 0; i < a.picks.length; i++) { const [ta, isProp, label] = a.picks[i], sa = S.trackPick(ta, isProp, a.rec, S.cur.game, S.cur.liveBox), sb = O.trackPick(b.picks[i][0], isProp, b.rec, O.cur.game, O.cur.liveBox);
          if (Math.abs((sa?.p ?? 0) - (sb?.p ?? 0)) > 1e-12 || sa?.txt !== sb?.txt || strip(S.trackHtml(ta, isProp, a.rec)) !== old169(O.trackHtml(b.picks[i][0], isProp, b.rec), b.rec)) diff.push([`nba ${status}`, label]); }
        S.cur.liveInjuries = null; O.cur.liveInjuries = null; }
      const ra = mlbTied(S), rb = mlbTied(O);
      ra.forEach((x, i) => { if (x.per < 9 && (Math.abs((x.st?.p ?? 0) - (rb[i].st?.p ?? 0)) > 1e-12 || x.st?.txt !== rb[i].st?.txt || strip(x.h) !== old169(rb[i].h, { names: { a: ['NYY'], h: ['BOS'] } }))) diff.push(['mlb level', x.per, x.pick]); }); } // (1.29 track: level from the 9th on and extra innings are priced anew on purpose — tests/v129_track_unit.js's grid holds the rest to 1.28)
    check('the tracker prices every pick exactly as 1.28 did (its chance, its words, its numbers) — and each line reads as 1.28\'s once the band and gauge are taken out', !diff.length, diff.length ? diff : `${Object.keys(lines).length} picks in ${SETS.length} sports, 3 more NBA states, a player out hurt or questionable, baseball level in the 7th`);
  }
  done();
})();
