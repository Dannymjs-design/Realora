// 1.57 — the user's four asks after 1.56 and the v1.56.0 report.
//   §1 (item 1: "For best combos, allow them to use picks that are near the threshold so there is a better chance a combo appears instead
//      of none … make the Team picks selection box show the number of picks available") — sgpSuggest's near legs (SGP_NEAR under your
//      bar) only for a size the legs at your bar can't make, each named on its card; the Team picks tab counts its picks as Props does.
//   §2 (item 2: totals "in the yellow … often keep falling … require a high yellow-green before recommending, or … wait for the total to
//      drop") — totBar / totRow / lineBar, sorted() showing a total only at 85%+ (its safer line there), scalpOf / scalpTarget / scalpHtml
//      ("Wait for the drop"), PICKS_SYSTEM's TOTALS line.
//   §3 (item 3: "real-time wording feedback such as "timeout," "TV break," "personal foul on," … mainly to help with accurate time-keeping
//      and detecting when the game is paused") — stopOf by sport (the rule books' words), stopSide, stopSee: a new notice or a team's
//      timeouts going down holds Real's clock (clockNow stopped at Real's number) until a sighting shows it moving; the words on the LIVE
//      line, gone once play is on; soccer and baseball words only; the first look counts nothing; the 🔧 line kinds only.
//   §4 (item 4: "do not let it go past the edges of the screen") — panelClamp keeps the whole panel on screen, panelFit cuts its list.
//   §5 the v1.56.0 report — CHST @ ILL's combo legs no longer set aside (the rout factor's mean kept), "WCU to lead at half-time" tracked as
//      the 1st half's -0.5, the misses' asks filed under the sections that hold them.
// Run: node tests/v157_unit.js   (V157_FILE=<an older copy> runs it on one)
'use strict';
const path = require('path'), fs = require('fs');
const { load } = require('./_script');
const FILE = process.env.V157_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const done = () => { console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0); };
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const has = x => new RegExp(`(?:function |const |let )${x}\\b`).test(SRC);
const L = (names, store = {}, o = {}) => load(names, store, { file: FILE, ...o });

(async () => {
  // ---------------------------------------------------------------- §1 combos with lines near the bar; the Team picks count
  if (!has('SGP_NEAR')) check('1.57: SGP_NEAR exists (combos may use lines near your bar)', false, 'none');
  else {
    const T = 66;
    const X = L(['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'diag', 'SGP_NEAR', 'SGP_FLOOR', 'sgpCardHtml', 'sgpDemon'], { settings: { minConf: T, learn: true } });
    const F = require('./_sgp_fx')(X, T);
    let nearSeen = 0, nearCard = '', badNear = [], badBar = [], twin = [];
    for (const key of Object.keys(F.FX)) for (const TT of [64, 68, 72, 76, 80, 84]) {
      const m = F.moment(F.FX[key]()), b = F.build(X, m, { T: TT }), out = b.out; if (!out || !out.list) continue;
      const legC = ref => (out.leg && out.leg[ref] ? out.leg[ref].c : null);
      for (const c of out.list) {
        const nr = c.nr || [];
        for (const ref of c.legs || []) {
          const cc = legC(ref); if (cc == null) continue;
          if (nr.includes(ref)) { if (!(cc < TT && cc >= TT - X.SGP_NEAR)) badNear.push(`${key}@${TT} ${ref} ${cc}`); }
          else if (cc < TT) badBar.push(`${key}@${TT} ${ref} ${cc}`);
        }
        if (nr.length) {
          nearSeen++;
          if (out.list.some(o => o !== c && !(o.nr && o.nr.length) && o.w === c.w && o.lm === c.lm && !!o.y === !!c.y && (o.legs || []).length === (c.legs || []).length)) twin.push(`${key}@${TT} ${c.w} ${c.legs.length}`);
          if (!nearCard) { X.settings.minConf = TT; nearCard = X.sgpCardHtml(c, b.saved, { saved: b.saved }); X.settings.minConf = T; }
        }
      }
    }
    check('…a combo with a line near the bar appears where the lines at your bar make none of its size (across the fixtures and bars)', nearSeen > 0, nearSeen);
    check('…each near leg is within SGP_NEAR under your bar, every other leg at it', !badNear.length && !badBar.length, { badNear: badNear.slice(0, 4), badBar: badBar.slice(0, 4) });
    check('…never beside a combo of the same size and kind made of lines at your bar alone', !twin.length, twin.slice(0, 4));
    check('…its card names the line just under the bar', !nearCard || /Just under your bar/.test(strip(nearCard)), strip(nearCard).slice(0, 300));
  }
  {
    const S = L(['predHtml', 'cur', 'view', 'settings'], { settings: { minConf: 60 } });
    const rec = { at: Date.now() - 3600e3, ver: 'test', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names: { a: ['BOS'], h: ['DAL'] }, start: new Date(Date.now() + 7200e3).toISOString(), bar: 60, live: null,
      pred: { winner: { team: 'BOS', win_probability: 64 }, projected_points: { away: 112, home: 108 }, team_picks: [{ market: 'Spread', pick: 'BOS -2.5', confidence: 66, team: 'BOS', counts: 'score', reason: 'r' }, { market: 'Moneyline', pick: 'BOS', confidence: 64, team: 'BOS', counts: 'score', reason: 'r' }], player_props: [{ player: 'Jay Ess', team: 'BOS', market: 'Points', line: '24.5', pick: 'over', projection: 27, confidence: 70 }] } };
    Object.assign(S.cur, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: null, sport: 'nba', phase: 'done', key: 'nba:9' });
    S.view.tab = 'team'; S.view.userTab = true; S.view.lmode = 'pre';
    const h = S.predHtml();
    check('…the Team picks tab says how many it holds, as Props does ("Team picks (N)")', /data-tab="team"[^>]*>Team picks \(\d+\)</.test(h), (h.match(/Team picks[^<]*/) || [''])[0]);
  }

  // ---------------------------------------------------------------- §2 totals at 85%+, and "Wait for the drop"
  if (!has('totBar')) check('1.57: totBar exists (totals need 85%+)', false, 'none');
  else {
    const S = L(['totBar', 'totRow', 'lineBar', 'TOT_BAR', 'sorted', 'scalpOf', 'scalpTarget', 'scalpHtml', 'tagBets', 'cur', 'view', 'settings', 'PICKS_SYSTEM'], { settings: { minConf: 60 } });
    check('…the totals bar is 85 — or your bar when it is higher', S.TOT_BAR === 85 && S.totBar(60) === 85 && S.totBar(90) === 90, [S.totBar(60), S.totBar(90)]);
    const names = { a: ['BOS'], h: ['DAL'] };
    const tp = (market, pick, conf, x = {}) => ({ market, pick, confidence: conf, team: 'game', counts: 'score', reason: 'r', ...x });
    const tot = tp('Total Points', 'Over 215.5', 78), totAlt = tp('Total Points', 'Over 215.5', 78, { alt_pick: 'Over 205.5', alt_confidence: 88 }), sp = tp('Spread', 'BOS -2.5', 66, { team: 'BOS' }), tt = tp('BOS Team Total', 'Under 112.5', 80, { team: 'BOS' });
    const pred = { team_picks: [tot, totAlt, sp, tt] }; S.tagBets(pred, names, 'nba');
    check('…totRow: a game total, a team total — never a spread', S.totRow(tot) && S.totRow(tt) && !S.totRow(sp), [S.totRow(tot), S.totRow(tt), S.totRow(sp)]);
    check('…lineBar: 85 for a total, your bar for anything else', S.lineBar(tot, false, 60) === 85 && S.lineBar(sp, false, 60) === 60, [S.lineBar(tot, false, 60), S.lineBar(sp, false, 60)]);
    const R = S.sorted(pred.team_picks, 60), shown = R.show.map(t => `${t.market}|${t.promoted ? t.alt_pick : t.pick}`);
    check('…a total at 78% with no line at 85 is no pick; the spread at 66 is', !shown.includes('Total Points|Over 215.5') && shown.includes('Spread|BOS -2.5'), shown);
    check('…a total whose safer line is 85%+ shows at that line', shown.includes('Total Points|Over 205.5'), shown);
    check('…a team total at 80 waits too', !shown.some(x => /^BOS Team Total/.test(x)), shown);
    check('…scalpOf: a total at your bar under 85 waits; one with an 85%+ line, or a spread, never', S.scalpOf(tot, false) && S.scalpOf(tt, false) && !S.scalpOf(totAlt, false) && !S.scalpOf(sp, false), [S.scalpOf(tot, false), S.scalpOf(totAlt, false), S.scalpOf(sp, false)]);
    const rec = { at: Date.now() - 3600e3, sport: 'nba', label: 'BOS @ DAL', names, live: null, frac: 1, fracRaw: 1, kind: 'pre',
      pred: { projected_points: { away: 112, home: 108 }, period_points: [], team_stats: [], winner: { team: 'BOS', win_probability: 64 }, team_picks: [tp('Total Points', 'Over 215.5', 78)], player_props: [] } };
    S.tagBets(rec.pred, names, 'nba');
    Object.assign(S.cur, { data: rec, game: null, sport: 'nba', key: 'nba:9' });
    const tg = S.scalpTarget(rec.pred.team_picks[0], rec, 78, false);
    check('…scalpTarget: an Over reaches 85% at a lower line, by the reading\'s own projection', tg && !tg.none && tg.over && tg.L < 215.5 && tg.c >= 85, tg);
    rec.pred.team_picks[0].confidence = 72; const tw = S.scalpTarget(rec.pred.team_picks[0], rec, 72, false), h = S.scalpHtml(rec); // (1.84.16: a total at 75–84% is said as "about 4 in 5" and waits for nothing — v202_line_unit; the list is for one under 75%)
    check('…"Wait for the drop" lists it with the line that is at 85% (1.84.27: a number, no order to wait)', /Wait for the drop/.test(h) && new RegExp(`Over ${tw && tw.L} is 8\\d%`).test(strip(h)) && !/wait for the/.test(strip(h).replace(/no order to wait/g, '')) && !odd(h), strip(h).slice(0, 400));
    check('…never a price or odds in its words', !/\bodds\b|\bprice[ds]?\b(?! or odds)|\$/.test(strip(h).replace(/Never a price or odds/i, '').replace(/no price, no odds/i, '')), strip(h).slice(0, 400));
    const ux = { ...rec, pred: { ...rec.pred, team_picks: [tp('Total Points', 'Under 230.5', 79)] } }; S.tagBets(ux.pred, names, 'nba');
    const tu = S.scalpTarget(ux.pred.team_picks[0], ux, 79, false);
    check('…an Under reaches it at a higher line', tu && !tu.none && !tu.over && tu.L > 230.5, tu);
    check('…PICKS_SYSTEM tells the picks step a total shows only at 85%+, with an honest safer line', /- TOTALS: .*85% or more/.test(S.PICKS_SYSTEM) && /never raise a total's own confidence/.test(S.PICKS_SYSTEM), (S.PICKS_SYSTEM.match(/- TOTALS:[^\n]*/) || [''])[0]);
  }

  // ---------------------------------------------------------------- §3 what stopped play, and the clock held
  if (!has('stopOf')) check('1.57: stopOf exists (Real\'s stoppage words)', false, 'none');
  else {
    const S = L(['stopOf', 'stopSide', 'stopSee', 'stopShow', 'stopHtml', 'stopReport', 'stopTxt', 'clockNow', 'clockObs', 'cur', 'view', 'settings', '~stopSign'], { settings: { minConf: 60 } });
    const want = [
      ['nba', 'Timeout: Celtics', 'timeout', true, 'Timeout'], ['nba', 'TV Timeout', 'media', true, 'TV timeout'], ['nba', 'Personal foul on Jayson Tatum (P3)', 'foul', true, 'Foul on Jayson Tatum'],
      ['nba', 'Shooting Foul: J. Brown — 2 free throws', 'foul', true, 'Foul on J. Brown'], ['nba', 'Jump Ball', 'dead', true, 'Jump ball'], ['nba', "Coach's Challenge: CLE", 'review', true, 'Review'],
      ['ncaaw', 'Media timeout', 'media', true, 'TV timeout'], ['nba', 'End of 3rd Quarter', 'end', false, 'End of 3rd quarter'],
      ['nfl', 'Two-Minute Warning', 'warn', true, 'Two-minute warning'], ['nfl', 'Flag on the play — holding', 'flag', true, 'Flag on the play'], ['ncaaf', 'Incomplete pass', 'dead', true, 'Incomplete'],
      ['nhl', 'Icing', 'whistle', true, 'Icing'], ['nhl', 'Tripping minor on Matthews — TOR on the power play', 'pen', true, 'Penalty'], ['nhl', 'Power play TOR', 'pp', false, 'Power play'], ['nhl', 'Delayed penalty', 'delayed', false, 'Delayed penalty'],
      ['soccer', 'VAR check — possible penalty', 'review', false, 'VAR check'], ['soccer', 'Injury — play stopped', 'injury', false, null], ['mlb', 'Pitching change', 'play', false, 'Pitching change'], ['mlb', 'Rain delay', 'delay', false, 'Rain delay'],
    ];
    const wrongs = want.filter(([sp, t, k, clk, lab]) => { const r = S.stopOf(t, sp); return !r || r.kind !== k || r.clk !== clk || (lab && r.label !== lab); }).map(([sp, t]) => `${sp} "${t}" → ${JSON.stringify(S.stopOf(t, sp))}`);
    check('…the rule books\' words read by sport: what stopped play, whether it stops the clock there, its label', !wrongs.length, wrongs);
    const none = [['nba', '3 timeouts left'], ['nba', 'Steal by Holiday'], ['nba', 'Overtime'], ['nfl', 'Sacked for -7'], ['nfl', 'First down'], ['nhl', 'Empty net'], ['nba', 'Halftime show']].filter(([sp, t]) => { const r = S.stopOf(t, sp); return r && r.clk; });
    check('…what doesn\'t stop the clock never holds it (timeouts left, a steal, a sack, a first down, an empty net)', !none.length, none);
    const g0 = { awayTeam: { key: 'BOS', name: 'Celtics' }, homeTeam: { key: 'NO', name: 'Pelicans' } };
    check('…the side: a key as written, a name from 4 letters, never both', S.stopSide('Timeout: Celtics', g0) === 'a' && S.stopSide('Timeout NO', g0) === 'h' && S.stopSide('no timeout', g0) === '' && S.stopSide('Celtics vs Pelicans', g0) === '', [S.stopSide('Timeout NO', g0), S.stopSide('no timeout', g0)]);

    // the clock: Real's store pushes, a timeout notice, play on again
    const now = Date.now(), at = s => now - 60000 + s * 1000;
    const G = (left, x = {}) => ({ id: 9, sport: 'nba', status: 'InProgress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: left % 60, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS', name: 'Celtics' }, homeTeam: { key: 'DAL', name: 'Mavericks' }, awayTeamScore: 60, homeTeamScore: 55, awayTimeoutsLeft: 4, homeTimeoutsLeft: 5, additionalInfo: {}, ...x });
    Object.assign(S.cur, { key: 'nba:9', sport: 'nba', data: { names: { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] } } });
    const see = (was, g, s) => { S.clockObs.push({ key: 'nba:9', period: 3, left: (+g.timeRemainingMinutes) * 60 + (+g.timeRemainingSeconds), at: at(s), src: 'store', min: null }); S.cur.game = g; return S.stopSee(was, g, at(s), 'store'); };
    let was = G(400); S.cur.game = was;
    const firstLook = see(null, G(400, { additionalInfo: { ephemeralInfo: { display: 'Timeout: Celtics' } } }), 0);
    check('…the first look counts nothing (what Real held then may be old)', firstLook === false && !S.stopSign, S.stopSign);
    was = G(400, { additionalInfo: { ephemeralInfo: { display: 'Timeout: Celtics' } } });
    see(was, G(398), 2); see(G(398), G(396), 4); see(G(396), G(392), 8); // (the notice cleared, the clock running — 2 s a sighting, so the store reads as dense)
    const signed = see(G(392), G(390, { additionalInfo: { ephemeralInfo: { display: 'Personal foul on Luka Doncic' } } }), 10);
    const s1 = S.stopShow(at(11));
    check('…a new notice is a stop sign: shown, its words and side', signed === true && s1 && s1.kind === 'foul' && s1.label === 'Foul on Luka Doncic' && s1.held, s1);
    const c1 = S.clockNow(at(40));
    check('…the clock held at Real\'s number, known stopped, 30 s on (no sighting since)', c1 && Math.abs(c1.left - 390) < 0.6 && c1.stopped, c1 && { left: c1.left, stopped: c1.stopped, state: c1.state });
    const h1 = S.stopHtml();
    check('…the LIVE line\'s words: "Foul on Luka Doncic"', /class="stpw clk"/.test(h1) && /Foul on Luka Doncic/.test(h1), h1);
    see(G(390), G(388), 42); // (play on: Real's clock moving down again)
    check('…play on again: the words go, the clock runs', !S.stopShow(at(43)) && (S.clockNow(at(44)) || {}).left < 389, S.clockNow(at(44)));
    // a timeout by the count — no words
    const signed2 = see(G(388), G(386, { homeTimeoutsLeft: 4 }), 44);
    const s2 = S.stopShow(at(45));
    check('…a team\'s timeouts going down is a timeout (that team)', signed2 && s2 && s2.kind === 'timeout' && s2.side === 'h' && /Timeout · DAL/.test(S.stopTxt(s2)), s2 && S.stopTxt(s2));
    check('…and after 3 minutes the words go whatever happened', !S.stopShow(at(44) + 181000), S.stopShow(at(44) + 181000));
    // soccer: words only, no hold
    const SS = L(['stopSee', 'stopShow', 'clockObs', 'cur', '~stopSign'], { settings: {} });
    Object.assign(SS.cur, { key: 'soccer:3', sport: 'soccer', data: null });
    const sg = (x = {}) => ({ id: 3, sport: 'soccer', status: 'InProgress', isClosed: false, period: 2, periodName: '2nd Half', timeRemainingMinutes: 70, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'ARS' }, homeTeam: { key: 'CHE' }, awayTeamScore: 1, homeTeamScore: 0, additionalInfo: {}, ...x });
    SS.cur.game = sg(); SS.stopSee(null, sg(), now - 5000, 'store');
    SS.stopSee(sg(), sg({ additionalInfo: { ephemeralInfo: { display: 'VAR check — possible penalty' } } }), now - 4000, 'store');
    check('…soccer: the words shown, its clock never held (it never stops)', SS.stopSign && SS.stopSign.label === 'VAR check' && !SS.stopSign.held && !SS.clockObs.some(x => x.stop), SS.stopSign);
    const rep = S.stopReport();
    check('…the 🔧 line counts kinds only — never the notice\'s words or a player', /Real's stoppage notices — nba:9: 2 seen/.test(rep) && !/Doncic|Celtics|Personal/.test(rep), rep);
    check('…nothing of Kalshi\'s text and no outside scoreboard\'s text is read for it', !/\.last_play\b|\['last_play'\]|\.lastPlay\b|\.situation\b/.test(SRC.slice(SRC.indexOf('1.57 — what stopped play'), SRC.indexOf('function stopReport'))), 'reads another source');
  }

  // ---------------------------------------------------------------- §4 the panel never past the screen's edges
  if (!has('panelFit')) check('1.57: panelFit exists (the panel kept whole on screen)', false, 'none');
  else {
    const S = L(['panelClamp', 'panelBox', 'panelFit', 'panelPlace'], {}, { win: { innerWidth: 1280, innerHeight: 800 } });
    const box = { w: 420, fixed: 44, minB: 140 };
    const far = S.panelClamp({ x: 5000, y: 5000 }, box), neg = S.panelClamp({ x: -300, y: -90 }, box), mid = S.panelClamp({ x: 300.4, y: 200.6 }, box);
    check('…dragged past the right and the bottom: its whole width and its head and some list stay on screen', far.x === 1280 - 420 && far.y === 800 - 44 - 140, far);
    check('…past the left and the top: at 0, 0', neg.x === 0 && neg.y === 0, neg);
    check('…inside: where it was put (rounded)', mid.x === 300 && mid.y === 201, mid);
    const el = (w, h, bh) => ({ style: {}, getBoundingClientRect: () => ({ width: w, height: h }), querySelector: sel => (sel === '.body' ? { style: {}, scrollHeight: 900, getBoundingClientRect: () => ({ height: bh }) } : null) });
    const b = S.panelBox(el(400, 600, 520));
    check('…its size read from the panel: width, head and bars, a little of its list', b.w === 400 && b.fixed === 80 && b.minB === 140, b);
    const w = el(400, 600, 520), p = S.panelPlace(w, { x: 2000, y: 700 });
    check('…placed whole on screen', p.x === 880 && p.y === 800 - 80 - 140 && w.style.left === '880px', p);
    check('…its list cut to what fits under it (never past the foot)', S.panelFit(w, 580) === `${800 - 580 - 80 - 8}px` && S.panelFit(w, null) === '', S.panelFit(w, 580));
  }

  // ---------------------------------------------------------------- §5 the v1.56.0 report
  {
    const T = 60, X = L(['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'diag', 'sgpLeg', 'sgpVar', 'sgpPrice', '~sgpMemo'], { settings: { minConf: T, learn: true } });
    const F = require('./_sgp_fx')(X, T);
    const sv = o => Object.entries(o).map(([stat, v]) => (Array.isArray(v) ? { stat, value: String(v[0]), low: String(v[1]), high: String(v[2]) } : { stat, value: String(v) }));
    const pp = (player, team, market, line, pick, proj, lo, hi, conf, at0) => ({ player, team, market, line: String(line), pick, projection: proj, range_low: lo, range_high: hi, confidence: conf, reason: 'r', against: 'a', at0 });
    const sport = 'ncaaw', names = { a: ['CHST', 'Chicago St'], h: ['ILL', 'Illinois'] };
    const game = { id: 7, sport, status: 'inprogress', isClosed: false, period: 1, periodName: '1st', timeRemainingMinutes: 4, timeRemainingSeconds: 35, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'CHST' }, homeTeam: { key: 'ILL' }, seasonType: 'regular', awayTeamScore: 2, homeTeamScore: 13 };
    const per = [{ label: '1st', sequence: 1, awayTeamScore: 2, homeTeamScore: 13 }], fr = X.fracLeftRaw(game, sport);
    const bench = ['Ann Alpha', 'Bea Bravo', 'Cid Charlie', 'Dee Delta', 'Eve Echo'].map(p => ({ player: p, team: 'CHST', stats: sv({ pts: [9, 3, 14], min: ['32', '26', '36'] }), at: { pts: '0' } })).concat(['Fay Foxtrot', 'Gus Golf', 'Hal Hotel', 'Ivy India', 'Jo Juliet'].map(p => ({ player: p, team: 'ILL', stats: sv({ pts: [9, 3, 14], min: ['32', '26', '36'] }), at: { pts: '0' } })));
    const pred = { projected_points: { away: 50, home: 85 }, period_points: [['Q1', 10, 20], ['Q2', 13, 22], ['Q3', 13, 21], ['Q4', 14, 22]].map(([p, a, h]) => ({ period: p, away: a, home: h })), team_stats: [], winner: { team: 'ILL', win_probability: 95 }, team_picks: [],
      player_projections: [{ player: 'Keona McGee', team: 'CHST', stats: sv({ pts: [11, 5, 18], fts: ['2.4/3.4', '0/0', '5/7'], reb: [4, 1, 7], min: ['20', '14', '26'] }), at: { pts: '0', fts: '0/0', reb: '1' } },
        { player: 'Jade Hamilton-Gill', team: 'ILL', stats: sv({ pts: [12, 6, 20], reb: [6.5, 3, 10], min: ['16', '10', '22'] }), at: { pts: '4', reb: '2' } },
        { player: 'Marisa Gant', team: 'CHST', stats: sv({ pts: [8, 3, 14], min: ['18', '12', '24'] }), at: { pts: '2' } }, ...bench],
      player_props: [pp('Keona McGee', 'CHST', 'Points', 8.5, 'under', 7.5, 2, 14, 66, 0), pp('Jade Hamilton-Gill', 'ILL', 'Rebounds', 5.5, 'under', 4.6, 2, 8, 64, 2), pp('Marisa Gant', 'CHST', 'Points', 10.5, 'under', 7.2, 3, 13, 68, 2), pp('Keona McGee', 'CHST', 'Free Throws Made', 2.5, 'over', 3.4, 1, 6, 66, 0)] };
    const rec = { sport, pred, frac: fr, fracRaw: fr, names, live: { away: 2, home: 13, period: '1st', pnum: 1, clock: '4:35' }, label: 'CHST @ ILL' };
    const box = [{ player: { displayName: 'Keona McGee' }, teamId: 1, statValues: [{ label: 'pts', value: '0' }, { label: 'fts', value: '0/0' }, { label: 'reb', value: '1' }, { label: 'min', value: '5' }] },
      { player: { displayName: 'Jade Hamilton-Gill' }, teamId: 2, statValues: [{ label: 'pts', value: '4' }, { label: 'reb', value: '2' }, { label: 'min', value: '5' }] },
      { player: { displayName: 'Marisa Gant' }, teamId: 1, statValues: [{ label: 'pts', value: '2' }, { label: 'min', value: '5' }] }];
    const m = { sport, pred, rec, game, box, tb: [{ teamId: 1, statValues: [] }, { teamId: 2, statValues: [] }], per, liveG: true, f: { names } };
    const b = F.build(X, m, { gen: false });
    const dis = Object.values(X.diag.items || {}).filter(x => /disagreed/.test(x.kind)).map(x => JSON.stringify(x.samples || x.detail).slice(0, 160));
    check('CHST @ ILL (ncaaw, 2-13 with 4:35 of the 1st left): no leg set aside as disagreeing with the tracker — a bench player\'s rout factor keeps his mean', !dis.length && b.out && Object.keys(b.out.leg || {}).filter(r => /^P/.test(r)).length === 4, { dis, legs: Object.keys(b.out?.leg || {}) });
    const sim = X.sgpMemo && X.sgpMemo.sim, gaps = [];
    if (sim) for (const t of pred.player_props) { const leg = X.sgpLeg(t, true, rec, { P: sim.P, parts: sim.prep.parts }), x = leg && X.sgpVar(sim, leg.v), sp = x ? X.sgpPrice(x, leg, sport) * 100 : null, su = X.supportOf(t, true, false, rec, game, box); gaps.push([`${t.player} ${t.market}`, sp == null ? null : +sp.toFixed(1), +(+su).toFixed(1)]); }
    check('…each of its props priced by the simulation within 5 points of what its projection supports (1.56: 9 off — the rout factor moved every player\'s mean)', gaps.length === 4 && gaps.every(([, a, b2]) => a != null && Math.abs(a - b2) <= 5), gaps);
  }
  if (!has('leadAt')) check('1.57: leadAt exists ("WCU to lead at half-time" tracked)', false, 'none');
  else {
    const S = L(['trackPick', 'leadAt', 'cur'], { settings: { minConf: 60 } });
    const names = { a: ['SVA', 'Savannah St'], h: ['WCU', 'Western Carolina'] };
    const rec = { sport: 'ncaam', names, pred: { projected_points: { away: 60, home: 80 }, period_points: [{ period: 'H1', away: 28, home: 38 }, { period: 'H2', away: 32, home: 42 }] }, live: null, frac: 1, fracRaw: 1 };
    const g = (p, m, a, h, x = {}) => ({ id: 1, sport: 'ncaam', status: 'inprogress', isClosed: false, period: p, periodName: p === 1 ? '1st Half' : '2nd Half', timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'SVA' }, homeTeam: { key: 'WCU' }, awayTeamScore: a, homeTeamScore: h, seasonType: 'regular', ...x });
    const t = { market: 'WCU to lead at half-time', pick: 'WCU', team: 'WCU', confidence: 70 };
    S.cur.livePeriods = [{ label: '1st', sequence: 1, awayTeamScore: 10, homeTeamScore: 20 }];
    const live = S.trackPick(t, false, rec, g(1, 10, 10, 20), []);
    S.cur.livePeriods = [{ label: '1st', sequence: 1, awayTeamScore: 24, homeTeamScore: 51 }];
    const half = S.trackPick(t, false, rec, g(2, 20, 24, 51, { periodName: 'Half' }), []);
    check('"WCU to lead at half-time": the 1st half\'s WCU -0.5 — tracked live, won at the half', S.leadAt(t, names)?.pick === 'WCU -0.5' && live && Number.isFinite(live.p) && half && half.done === 'won', { live: live && live.txt, half: half && half.done });
    const no = S.leadAt({ market: 'WCU to lead at half-time?', pick: 'No', team: 'WCU' }, names);
    check('…"No" is the other side at +0.5; a largest lead or a lead by 10+ is no such bet', no?.pick === 'SVA +0.5' && !S.leadAt({ market: 'Largest Lead', pick: 'WCU' }, names) && !S.leadAt({ market: 'WCU to lead by 10+ at the half', pick: 'Yes' }, names), no);
  }
  {
    const S = L(['fixCover', 'FIX_BUILT_V'], {});
    const covered = [['nba', 'HOT-HAND SCORING', 'HOT & COLD STARTS'], ['nba', 'HOT-HAND CONTINUATION', 'HOT & COLD STARTS'], ['nba', 'SECOND-HALF OFFENSE', 'SECOND HALF AFTER THE FIRST'], ['nba', 'SECOND-HALF SPLITS', 'HALVES & LEAD SWINGS'],
      ['soccer', 'MAN-DOWN EFFECT', 'RED CARDS & TEN MEN'], ['soccer', 'RED-CARD SWING', 'RED CARDS & TEN MEN'], ['soccer', 'CORNER TREND', 'CORNERS & SHOTS'], ['soccer', 'KEEPER FORM LAST N', 'KEEPERS VS EXPECTED']];
    const miss = covered.filter(([sp, a, to]) => S.fixCover(a, sp, 7) !== to).map(([sp, a]) => `${sp} ${a} → ${S.fixCover(a, sp, 7)}`);
    check('the report\'s asks filed under the sections that hold them (FIX_BUILT_V 8)', S.FIX_BUILT_V >= 8 && !miss.length, miss);
    // (the seven asks this report left were built in 1.59 — v159_unit.js; names nothing reads stand in)
    const still = [['nba', 'CROWD NOISE'], ['nfl', 'KICKER WIND'], ['golf', 'TEE TIME WAVE'], ['soccer', 'PITCH SIZE'], ['nfl', 'SNAP COUNT TREND'], ['nba', 'ALTITUDE EFFECT'], ['golf', 'GREEN SPEED']].filter(([sp, a]) => S.fixCover(a, sp, 7));
    check('…and the ones nothing reads yet stay asks', !still.length, still);
  }
  done();
})().catch(e => { console.log('WRONG the test threw', e && e.stack); process.exit(1); });
