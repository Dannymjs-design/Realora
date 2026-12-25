// 1.58.2 — the rest of the review of 1.57 (the lens on the combos' near legs and the totals bar): the ten findings 1.58.1 left open, a
// check each. Every finding was confirmed by a probe on 1.58.0 / 1.58.1 before it was fixed; `V1582_FILE=<an older copy>` runs this there
// (1.58.1 fails one or more checks of every finding).
//   [1] checkTeamStats aims a team number's safer line at the totals bar      [2] a total asked as a yes / no is a total
//   [3] "Wait for the drop" in play: a target already won, a total at the bar on its own line, after the final
//   [5] what a reading "showed" is recounted with the totals bar it was shown with
//   [6] a near-leg combo never takes the place of a same-size combo of the bar's lines        [7] the Combos tab's "No combo can be made"
//   [8] the combos' lines: the bar's lines read at the bar, the near ones added               [10] left out as chasing, by each line's bar
//   [10b] a closing part's total at your bar is listed with its reason        [11] the picks step is told of the totals bar only when there is one
//   [12] "Wait for the drop": "no line within 0 of it", the strongest row of a question
const { load: load0 } = require('./_script');
const FILE = process.env.V1582_FILE || undefined;
const L = (names, store = {}) => load0(names, store, { file: FILE });
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const tp = (market, pick, conf, x = {}) => ({ market, pick, confidence: conf, team: 'game', counts: 'score', reason: 'r', ...x });
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`.slice(0, 900)); };
const part = (name, fn) => { console.log(`\n── ${name}`); try { fn(); } catch (e) { check(`${name}: ran`, false, String(e && e.stack || e).slice(0, 500)); } };
const rowsOf = h => String(h).split('<div class="wrow">').slice(1).map(x => strip(x.replace(/<\/div>\s*<\/div>.*$/, '')));

part('[1] a team number\'s safer line is aimed at the bar a total needs', () => {
  const S = L(['totBar', 'totRow', 'sorted', 'scalpOf', 'tagBets', 'checkTeamStats', 'cur', 'settings'], { settings: { minConf: 60 } });
  const names = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] };
  const mk = () => ({ projected_points: { away: 1.4, home: 1.1 }, team_stats: [], player_props: [], team_picks: [
    { market: 'Total Corners', pick: 'Over 8.5', team: 'game', counts: 'corners', projection: 9.8, confidence: 64, reason: 'r' },
    { market: 'Total Corners', pick: 'Over 9.5', team: 'game', counts: 'corners', projection: 9.8, confidence: 52, reason: 'r' }] });
  const pred = mk(); S.tagBets(pred, names, 'soccer'); S.checkTeamStats(pred, 60); S.tagBets(pred, names, 'soccer');
  const says = pred.team_picks.map(t => `${t.pick} ${t.confidence}% → ${t.alt_pick ? `${t.alt_pick} ${t.alt_confidence}%` : 'no safer line'}`);
  check('[1] corners at 64% and at 52% (bar 60): each safer line the script makes is at 85% or more — a line a total can be shown at', pred.team_picks.every(t => t.alt_pick && +t.alt_confidence >= S.totBar(60)), says);
  check('[1] …so the panel shows the total (its safer line) instead of holding it back with no line to show', S.sorted(pred.team_picks, 60).show.length >= 1, S.sorted(pred.team_picks, 60).show.map(t => `${t.promoted ? t.alt_pick : t.pick}`));
  const S2 = L(['totBar', 'sorted', 'tagBets', 'checkTeamStats', 'settings'], { settings: { minConf: 60, totalsHigh: false } });
  const p2 = mk(); S2.tagBets(p2, names, 'soccer'); S2.checkTeamStats(p2, 60);
  check('[1] ⚙ "Totals need 85%" off: as before 1.57 — the 64% line is at the bar and gets no safer line of the script\'s', !p2.team_picks[0].alt_pick && !!p2.team_picks[1].alt_pick && +p2.team_picks[1].alt_confidence < 85, p2.team_picks.map(t => `${t.pick} → ${t.alt_pick || '—'} ${t.alt_confidence || ''}`));
});

part('[2] a total asked as a yes / no question is held to the totals bar', () => {
  const S = L(['totBar', 'totRow', 'sorted', 'scalpOf', 'tagBets', 'ynTile', 'cur', 'settings'], { settings: { minConf: 60 } });
  const names = { a: ['NJD', 'Devils'], h: ['PIT', 'Penguins'] };
  const picks = [tp('Over 5.5 goals?', 'No', 78), tp('Total Goals', 'Under 5.5', 78), tp('Both Teams to Score', 'Yes', 78), tp('NJD to win?', 'No', 78, { team: 'NJD' })];
  const pred = { projected_points: { away: 2.4, home: 2.7 }, period_points: [], team_stats: [], winner: { team: 'PIT', win_probability: 55 }, team_picks: picks, player_props: [] };
  S.tagBets(pred, names, 'nhl');
  check('[2] "Over 5.5 goals?" · No — the tile reads it "Under 5.5" — is a total, as "Total Goals" · "Under 5.5" is', S.totRow(picks[0]) === true && S.totRow(picks[1]) === true, picks.map(t => `${t.market} · ${t.pick}: ${S.totRow(t)}`));
  const R = S.sorted([picks[0]], 60);
  check('[2] …at 78% it is no card, and it waits', R.show.length === 0 && S.scalpOf(picks[0], false) === true, { shown: R.show.length, waits: S.scalpOf(picks[0], false) });
  check('[2] a yes / no that is no plain total is left alone (both teams to score, who wins)', S.totRow(picks[2]) === false && S.totRow(picks[3]) === false && S.sorted([picks[2]], 60).show.length === 1);
});

part('[3] [12] "Wait for the drop" in play and after the final', () => {
  const T = 60, X = L(['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'supportOf', 'scalpOf', 'scalpTarget', 'scalpHtml', 'liveOf', 'isLive', 'playedOut', '~tierMem'], { settings: { minConf: T, learn: true } });
  const F = require('./_sgp_fx')(X, T);
  const show = (key, fl, edit, gameEdit, recEdit) => { if (X.tierMem) X.tierMem.clear(); /* (1.84.23: each of these is a game of its own, whatever its made-up id: a total stays in "about 4 in 5" a little under 75% once it stood there, and this one never did) */ const f = F.FX[key](); if (edit) edit(f);
    const pre = F.moment(f, null), m = fl == null ? pre : F.moment(F.FX[key](), fl); X.tagBets(pre.pred, pre.rec.names, pre.sport);
    const rec = { ...pre.rec, at: Date.now() - 3 * 3600e3, kind: 'pre', ...(recEdit || {}) }; F.lend(X, m); const game = fl == null ? null : gameEdit ? gameEdit(m.game) : m.game; // (fl null: before the game — no game on screen)
    Object.assign(X.cur, { data: rec, preds: { pre: rec }, game, sport: m.sport, key: `${m.sport}:7` }); return rowsOf(X.scalpHtml(rec)); };
  const won = [];
  for (const key of ['soccer', 'nhl', 'mlb']) for (const r of show(key, 0.55)) { const m = /(\d+)%\+ at (Over|Under) (\d+(?:\.\d+)?) or (?:lower|higher)/.exec(r), g = X.cur.game, tot = +g.awayTeamScore + +g.homeTeamScore;
    if (m && m[2] === 'Over' && /^Total (Goals|Runs) /.test(r) && +m[3] < tot) won.push(`${key} ${g.awayTeamScore}-${g.homeTeamScore}: ${r.slice(0, 40)} … at Over ${m[3]}`); }
  const all = ['soccer', 'nhl', 'mlb'].flatMap(k => show(k, 0.55));
  check('[3] in play no row tells you to wait for a line the score has already won (soccer 1-0, hockey 1-1, baseball 2-2)', won.length === 0 && !all.some(r => /\(100%\) — wait/.test(r)), won.length ? won : all.filter(r => /already won/.test(r)).map(r => r.slice(0, 60) + ' … ' + (r.match(/no line still open[^—]*— [^.]*/) || [''])[0]));
  check('[3] …it says so instead: "no line still open reaches 85% … the nearest that does (Over 0.5) is already won"', all.some(r => /no line still open reaches 85% by the reading's numbers now — the nearest that does \(Over \d+(\.\d+)?\) is already won/.test(r)));
  const b = show('soccer', 0.3, f => { f.team_picks.push(F.ts('Total Corners', 'Under 12.5', 'game', 'corners', 9.8, 80)); }).find(r => /Total Corners Under 12\.5/.test(r)) || '';
  check('[3] a total that is at 85%+ now on its own line is not told to wait for another line', /(\d+)% now/.test(b) && +/(\d+)% now/.exec(b)[1] >= 85 && /85%\+ now on its own line — nothing to wait for/.test(b) && !/wait for the live line/.test(b), b);
  const fin = g => ({ ...g, status: 'Final', isClosed: true, period: 4, periodName: '4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 121, homeTeamScore: 109 });
  const after = show('nba', 0.5, null, fin), afterTxt = strip(X.scalpHtml(X.cur.data));
  check('[3] after the final nothing is told to wait: the totals that waited are listed plainly ("Totals that were not picks"), as read, with how each ended', after.length > 0 && /Totals that were not picks/.test(afterTxt) && !/Wait for the drop|wait for the|85%\+ at|On track/.test(afterTxt) && after.every(r => /^[✓✗=–]? ?.+ \d+%( inside its range)?$/.test(r)) && after.some(r => /^[✓✗]/.test(r)), after);
  const set1 = show('nba', null, null, null, { settled: { at: 1 } }), set1Txt = strip(X.scalpHtml(X.cur.data)), set2 = show('nba', null, null, null, { graded: { picks: [] } }), set2Txt = strip(X.scalpHtml(X.cur.data));
  check('[3] …the same on a reading already settled, and on one reviewed', set1.length > 0 && set2.length > 0 && [set1Txt, set2Txt].every(t => /not picks/.test(t) && !/wait for the/.test(t)), [set1.length, set2.length]);
  check('[3] before the game the list is as it was (each row names its line: "85%+ at … — wait for the line to …")', show('nba', null).length > 0 && show('nba', null).every(r => /85%\+ at (Over|Under) [\d.]+ or (lower|higher)|no line within \d+ of it|has no (lower|higher) line|can't price/.test(r)), show('nba', null).map(r => r.slice(0, 70)));
  // [12] the wording and the row chosen
  const low = show('soccer', null, f => { f.team_picks = [F.tp('Total Goals', 'Over 0.5', 'game', 74)]; }); // (1.84.16: the totals at 75–84% wait for nothing — "about 4 in 5", v202_line_unit; those under 75% do)
  check('[12] a total with no lower line ("Over 0.5" at 74%) never says "no line within 0 of it"', low.length === 1 && !/within 0 of it/.test(low[0]) && /it has no lower line to wait for/.test(low[0]), low);
  const two = show('nba', null, f => { f.team_picks = [F.tp('Total Points', 'Over 222.5', 'game', 66), F.tp('Game Total', 'Over 222.5', 'game', 73)]; });
  check('[12] the same question listed twice (66% and 73%): one row — the strongest, not the first', two.length === 1 && / 73%/.test(two[0]), two.map(r => r.slice(0, 50)));
});

part('[5] what a reading showed is recounted with the totals bar it was shown with', () => {
  const names = { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] };
  const mk = (ver, x = {}) => ({ at: Date.now() - 4 * 3600e3, ver, kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names, bar: 60, live: null, frac: 1, fracRaw: 1, ...x,
    pred: { winner: { team: 'BOS', win_probability: 64 }, projected_points: { away: 116, home: 110 }, period_points: [], team_stats: [], player_props: [],
      team_picks: [tp('Total Points', 'Over 215.5', 78), tp('BOS Team Total', 'Over 108.5', 80, { team: 'BOS' }), tp('Spread', 'BOS -2.5', 66, { team: 'BOS' })] } });
  const final = { id: 9, sport: 'nba', status: 'Final', isClosed: true, period: 4, periodName: '4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS' }, homeTeam: { key: 'DAL' }, awayTeamScore: 120, homeTeamScore: 110 };
  const shownBy = (store, saved) => { const S = L(['settleOf', 'sorted', 'tagBets', 'cur', 'settings'], store); S.tagBets(saved.pred, names, 'nba');
    const se = S.settleOf(saved, 'nba', final, { gameBoxScore: { periods: [], teamBoxScores: [] }, playerBoxScores: [] }, true); return se && se.shown ? se.shown.w + se.shown.l + se.shown.p : null; };
  check('[5] a 1.56 reading (no totals bar then) settled today: its two totals at 78% / 80% are counted as shown — three lines', shownBy({ settings: { minConf: 60 } }, mk('1.56.0')) === 3, shownBy({ settings: { minConf: 60 } }, mk('1.56.0')));
  check('[5] a reading made with ⚙ "Totals need 85%" off (it keeps tb = its bar), settled with the switch on: three lines', shownBy({ settings: { minConf: 60, totalsHigh: true } }, mk('1.58.2', { tb: 60 })) === 3, shownBy({ settings: { minConf: 60, totalsHigh: true } }, mk('1.58.2', { tb: 60 })));
  check('[5] a reading made with the totals bar (tb 85), settled after the switch was turned off: one line — the totals were not shown', shownBy({ settings: { minConf: 60, totalsHigh: false } }, mk('1.58.2', { tb: 85 })) === 1, shownBy({ settings: { minConf: 60, totalsHigh: false } }, mk('1.58.2', { tb: 85 })));
  check('[5] a 1.57.0–1.58.1 reading kept no bar: counted with today\'s switch, as it was', shownBy({ settings: { minConf: 60 } }, mk('1.58.0')) === 1 && shownBy({ settings: { minConf: 60, totalsHigh: false } }, mk('1.58.0')) === 3);
  const S = L(['totBar', 'asShown', 'settings'], { settings: { minConf: 60 } });
  check('[5] outside a recount the totals bar is today\'s again (asShown puts it back, also after an error)', (() => { try { S.asShown({ ver: '1.56.0' }, () => { throw new Error('x'); }); } catch { /* */ } return S.totBar(60) === 85 && S.asShown({ tb: 70, ver: '1.58.2' }, () => S.totBar(60)) === 70 && S.asShown({ ver: '1.50.0' }, () => S.totBar(60)) === 60 && S.totBar(60) === 85; })());
  const src = require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
  check('[5] a reading is saved with the totals bar it was made with (tb, beside bar)', /fracRaw, bar: T, tb: totBar\(T\),/.test(src));
});

part('[6] [7] [8] the combos', () => {
  const T = 66, mkX = st => L(['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'SGP_NEAR', 'sgpCardHtml', 'sgpShown', 'sgpLegTxt', 'sgpHtml', 'sgpLines', 'sorted', 'lineMode'], { settings: { minConf: T, learn: true, ...st } });
  { const X = mkX({ sgpYes: false, totalsHigh: false }), F = require('./_sgp_fx')(X, T); let twins = 0, cards = 0; const ex = [];
    for (const key of Object.keys(F.FX)) for (const fl of [null, 0.8, 0.6, 0.4]) for (const TT of [60, 64, 66, 68, 72, 76, 80]) { let m, b; try { m = F.moment(F.FX[key](), fl); b = F.build(X, m, { T: TT }); } catch { continue; }
      const out = b.out; if (!out || !out.list || !out.list.length) continue; X.settings.minConf = TT;
      for (const lm of ['main', 'alt']) { X.settings.lines = lm; const sh = X.sgpShown(b.saved);
        for (const c of [...sh.best, ...sh.under]) { if (!(c.nr && c.nr.length)) continue; cards++;
          const twin = out.list.filter(o => o !== c && !(o.nr && o.nr.length) && (o.lm || 'main') === (c.lm || 'main') && o.size === c.size && o.w === c.w);
          if (twin.length) { twins++; if (ex.length < 2) ex.push(`${key} bar ${TT}: ${c.w} ${c.size} legs ${Math.round(c.c)}% with a near leg, beside ${Math.round(twin[0].c)}% of the bar's lines`); } } }
      X.settings.minConf = T; }
    check('[6] ⚙ "Yes-side legs only" off: no card with a line just under the bar is shown where the list holds a same-size combo of the bar\'s lines alone', twins === 0, { nearCardsShown: cards, besideATwin: twins, ex }); }
  { const X = mkX({}), F = require('./_sgp_fx')(X, T); let wrong = 0, all = 0, ex = '';
    for (const key of Object.keys(F.FX)) for (const fl of [null, 0.8, 0.6, 0.4]) for (const TT of [60, 66, 72, 78, 84, 88]) for (const lm of ['main', 'alt']) { let m, b; try { m = F.moment(F.FX[key](), fl); b = F.build(X, m, { T: TT }); } catch { continue; }
      if (!b.out || !b.out.list) continue; all++; X.settings.minConf = TT; X.settings.lines = lm;
      const rec = { ...b.saved, kind: fl == null ? 'pre' : 'live', bar: TT }; Object.assign(X.cur, { data: rec, preds: { pre: rec }, game: null, sport: m.sport, key: `${m.sport}:7` });
      const sh = X.sgpShown(rec), h = strip(X.sgpHtml(rec));
      if (/No combo can be made from this reading/.test(h) && (sh.best.length || sh.under.length)) { wrong++; if (!ex) ex = `${key} bar ${TT} ${lm}`; }
      X.settings.minConf = T; }
    check(`[7] the Combos tab never says "No combo can be made from this reading" above combos it lists (${all} builds)`, all > 20 && wrong === 0, { wrong, ex }); }
  { const S = mkX({}), names = { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] };
    const pred = { projected_points: { away: 116, home: 110 }, player_props: [], team_picks: [
      tp('Spread', 'BOS -2.5', 62, { team: 'BOS', rechecked: true, carry: { from: 'pre-game', conf: 70, at: 1, kb: 1 } }), // the earlier pick kept on its own line — 62% now, under the bar of 66
      tp('Alt Spread', 'BOS +3.5', 80, { team: 'BOS' }), tp('Moneyline', 'BOS', 70, { team: 'BOS' })] };
    S.tagBets(pred, names, 'nba'); const rec = { sport: 'nba', pred, names, gen: null };
    const at = S.sgpLines(rec, T).map(x => (x.alt ? x.t.alt_pick : x.t.pick)), near = S.sgpLines(rec, T - S.SGP_NEAR).map(x => (x.alt ? x.t.alt_pick : x.t.pick));
    check('[8] (the case) read at the bar the spread line at the bar is a combo line; read 6 under it, the earlier 62% line of the same bet takes its row', at.includes('BOS +3.5') && !near.includes('BOS +3.5'), { at, near });
    const src = require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
    check('[8] sgpBuild reads the bar\'s lines at the bar and only adds the near ones (never reads the lower bar in their place)', /const lines = sgpLines\(rec, T\);/.test(src) && !/const lines = sgpLines\(rec, Math\.max\(0, T - SGP_NEAR\)\);/.test(src)); }
});

part('[10] [10b] nothing is on no list', () => {
  const S = L(['sorted', 'scalpOf', 'scalpHtml', 'leftOutHtml', 'foldedHtml', 'tagBets', 'cur', 'view', 'settings'], { settings: { minConf: 60 } });
  const names = { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] }, weakFlip = { vs: 'Under 228.5', conf: 86, slot: 'pre', made: 'pre-game', sup: 61, clear: false };
  const picks = [tp('Total Points', 'Over 215.5', 78, { alt_pick: 'Over 205.5', alt_confidence: 88, alt_flip: weakFlip }), tp('3rd Quarter Total', 'Over 52.5', 78, { closing: { what: '3rd quarter' } }), tp('Spread', 'BOS -2.5', 78, { team: 'BOS', closing: { what: '3rd quarter' } })];
  const pred = { projected_points: { away: 116, home: 110 }, period_points: [], team_stats: [], winner: { team: 'BOS', win_probability: 64 }, team_picks: picks, player_props: [] };
  S.tagBets(pred, names, 'nba');
  const rec = { at: Date.now() - 600e3, sport: 'nba', label: 'BOS @ DAL', names, live: { away: 60, home: 55, period: '3rd', pnum: 3, clock: '1:00' }, frac: 0.3, fracRaw: 0.3, kind: 'live', pred };
  Object.assign(S.cur, { data: rec, preds: { pre: null, live: rec }, game: null, sport: 'nba', key: 'nba:9' });
  const TP = S.sorted(pred.team_picks), left = strip(S.leftOutHtml(pred.team_picks, false)), fold = strip(S.foldedHtml(TP, false));
  check('[10] a total at 78% whose 88% safer line is held back as chasing is said under "No chasing · left out"', /Over 205\.5/.test(left) && /88%/.test(left), left.slice(0, 200) || '(nothing)');
  check('[10b] a total of a part nearly over when read, at your bar (78%), is listed with that reason — as the spread beside it is', /3rd Quarter Total\s+Over 52\.5\s+78% — the 3rd quarter was nearly over when this was read/.test(fold) && /BOS -2\.5/.test(fold), fold.slice(0, 260) || '(nothing)');
  check('[10b] …and is still no card', TP.show.length === 0, TP.show.map(t => t.pick));
});

part('[11] the picks step is told of the totals bar only when there is one', () => {
  const line = st => { const S = L(['PICKS_SYSTEM', 'picksSys', 'totBar', 'settings'], { settings: st }); return { sys: S.picksSys(), same: S.picksSys() === S.PICKS_SYSTEM, tot: (S.picksSys().match(/^- TOTALS:[^\n]*/m) || [''])[0] }; };
  const on = line({ minConf: 60 }), off = line({ minConf: 60, totalsHigh: false }), high = line({ minConf: 92 });
  check('[11] bar 60, the totals bar on: the picks step\'s text is PICKS_SYSTEM itself (85% or more)', on.same && /shown only at 85% or more/.test(on.tot));
  check('[11] ⚙ "Totals need 85%" off: the TOTALS line no longer says 85% — a total is shown at the user\'s bar like any other pick', !/85%/.test(off.tot) && /shown at the user's bar like any other pick/.test(off.tot) && off.sys.split('\n').length === on.sys.split('\n').length, off.tot);
  check('[11] a bar of 92 (above 85): the same', !/85%/.test(high.tot) && /like any other pick/.test(high.tot), high.tot);
  const src = require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
  check('[11] both picks requests send it (never the constant as it is)', (src.match(/claudeJson\(picksSys\(\)/g) || []).length === 2 && !/claudeJson\(PICKS_SYSTEM/.test(src));
});

// ── the review of this change (a reviewer working apart; every finding confirmed by a probe, and each fix that a check did not hold) ────────
part('review A — the panel\'s own lines are recounted with the reading\'s totals bar too (gradeGen)', () => {
  const X = L(['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'gradeGen', 'totBar'], { settings: { minConf: 60, learn: true, totalsHigh: false } });
  const F = require('./_sgp_fx')(X, 60), out = [];
  for (const key of ['nba', 'nhl', 'soccer']) { X.settings.totalsHigh = false; const m = F.moment(F.FX[key](), null), b = F.build(X, m, { T: 60 });
    const saved = { ...b.saved, ver: '1.58.2', kind: 'pre', bar: 60, tb: X.totBar(60), at: Date.now() - 4 * 3600e3 };
    const fin = { id: 7, sport: key, status: 'Final', isClosed: true, period: key === 'soccer' ? 2 : key === 'nhl' ? 3 : 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: m.f.A }, homeTeam: { key: m.f.H }, awayTeamScore: Math.round(m.f.ppts.away) + 1, homeTeamScore: Math.round(m.f.ppts.home) };
    const count = () => { const g = X.gradeGen(saved, key, fin, { gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: [] }, false); return (g?.rows || []).filter(r => r.k !== 'p' && r.shown).length; };
    const off = count(); X.settings.totalsHigh = true; out.push({ key, made: off, today: count() }); }
  check('review A: a reading made with ⚙ "Totals need 85%" off, graded with it on: its own lines are counted shown as they were', out.every(o => o.made > 0 && o.made === o.today), out);
});

part('review B / C — a finished reading is drawn whole as it was shown', () => {
  const run = (settingsNow, recEdit) => { const X = L(['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'supportOf', 'predHtml', 'settleOf', 'sorted'], { settings: { minConf: 60, learn: true, ...settingsNow } });
    const F = require('./_sgp_fx')(X, 60), f = F.FX.nba(); f.team_picks = [F.tp('Moneyline', 'BOS', 'BOS', 68), F.tp('Total Points', 'Over 218.5', 'game', 78), F.tp('BOS Team Total', 'Over 108.5', 'BOS', 55, { alt_pick: 'Over 101.5', alt_confidence: 79 }), F.tp('Spread', 'BOS -2.5', 'BOS', 66)]; f.props = [];
    const pre = F.moment(f, null); X.tagBets(pre.pred, pre.rec.names, 'nba');
    const fin = { id: 7, sport: 'nba', status: 'Final', isClosed: true, period: 4, periodName: '4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS' }, homeTeam: { key: 'DAL' }, awayTeamScore: 121, homeTeamScore: 109 };
    const rec = { ...pre.rec, at: Date.now() - 4 * 3600e3, kind: 'pre', ver: '1.58.2', bar: 60, tb: 85, start: new Date(Date.now() - 3.5 * 3600e3).toISOString(), pred: { ...pre.pred, summary: 's', key_factors: [], risks: [] }, ...recEdit };
    for (const k of Object.keys(rec)) if (rec[k] === undefined) delete rec[k];
    Object.assign(X.cur, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: fin, sport: 'nba', phase: 'done', key: 'nba:7', liveBox: null, livePeriods: null, liveTeamBox: null });
    rec.settled = X.settleOf(rec, 'nba', fin, { gameBoxScore: { periods: [], teamBoxScores: [] }, playerBoxScores: [] }, true);
    X.view.tab = 'team'; X.view.userTab = true; X.view.lmode = 'pre'; const s = strip(X.predHtml());
    return { counted: rec.settled.shown.w + rec.settled.shown.l + rec.settled.shown.p, tab: +((s.match(/Team picks \((\d+)\)/) || [])[1]), top: (s.match(/Top picks.{0,330}/) || [''])[0], s }; };
  const a = run({ totalsHigh: false }, {}), b = run({}, { ver: '1.56.0', tb: undefined }), c = run({}, {});
  check('review C: made with the totals bar, the switch turned off since — the record, the tab\'s count and Top picks agree: two lines, no total among the top picks', a.counted === 2 && a.tab === 2 && !/Over 218\.5|Over 101\.5/.test(a.top), { counted: a.counted, tab: a.tab, top: a.top.slice(0, 120) });
  check('review C: a 1.56 reading, the switch on today — four lines counted, four on the tab, its totals among the top picks', b.counted === 4 && b.tab === 4 && /Over 218\.5|Over 101\.5/.test(b.top), { counted: b.counted, tab: b.tab, top: b.top.slice(0, 120) });
  check('review B: made with the totals bar and finished — its two totals are still on the tab ("Totals that were not picks"), and no tile or list says to wait', /Totals that were not picks/.test(c.s) && /Over 218\.5/.test(c.s) && /Over 101\.5/.test(c.s) && !/wait for the drop/i.test(c.s), (c.s.match(/.{0,60}not picks.{0,200}/) || ['(no list)'])[0]);
});

part('review D / E — a yes / no total: its wait row names a line; a side\'s and a part\'s are totals, never a who-wins bet', () => {
  const X = L(['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'supportOf', 'scalpOf', 'scalpTarget', 'scalpHtml', 'liveOf', 'isLive', 'playedOut', 'sorted', 'totRow'], { settings: { minConf: 60, learn: true } });
  const F = require('./_sgp_fx')(X, 60), f = F.FX.nhl();
  f.team_picks = [F.tp('Over 5.5 goals?', 'No', 'game', 74) /* (1.84.16: 78 is "about 4 in 5" and waits for nothing) */, F.tp('6+ goals', 'Yes', 'game', 62), F.tp('TOR over 2.5 goals?', 'No', 'TOR', 77), F.tp('Over 1.5 goals in the 1st period?', 'No', 'game', 76), F.tp('Moneyline', 'TOR', 'TOR', 70), F.tp('Game total over 5.5 and TOR win', 'No', 'game', 70)]; f.props = [];
  const pre = F.moment(f, null); X.tagBets(pre.pred, pre.rec.names, 'nhl');
  const rec = { ...pre.rec, at: Date.now() - 3 * 3600e3, kind: 'pre', ver: '1.58.2', bar: 60, pred: { ...pre.pred, summary: 's' } }, P = rec.pred.team_picks;
  Object.assign(X.cur, { data: rec, preds: { pre: rec }, game: null, sport: 'nhl', phase: 'done', key: 'nhl:7' });
  const rows = rowsOf(X.scalpHtml(rec));
  check('review D: "Over 5.5 goals?" · No waits for "Under 6.5 or higher"-like line, "6+ goals" · Yes for a lower Over — each row names its line', /Over 5\.5 goals\? No 74% 85%\+ at Under \d+\.5 or higher/.test(rows.join(' | ')) && /6\+ goals Yes 62% 85%\+ at Over \d+\.5 or lower/.test(rows.join(' | ')), rows.map(r => r.slice(0, 80)));
  check('review E: a side\'s total ("TOR over 2.5 goals?" · No) and a part\'s ("Over 1.5 goals in the 1st period?" · No) are totals: no card at 77% / 76%', X.totRow(P[2]) && X.totRow(P[3]) && !X.sorted(P, 60).show.some(t => t === P[2] || t === P[3]), X.sorted(P, 60).show.map(t => t.market));
  check('review E: …and the side\'s total is no who-wins bet (it was read as the moneyline\'s — one row a bet could fold it into the winner)', !(P[2].bet && /^moneyline/.test(String(P[2].bet.k))) && !!P[4].bet && /^moneyline/.test(String(P[4].bet.k)), [P[2].bet || null, P[4].bet && P[4].bet.k]);
  check('review E: a combination ("Game total over 5.5 and TOR win" · No) is still no total', X.totRow(P[5]) === false);
});

part('review F — a closing total is listed once', () => {
  const X = L(['sorted', 'watchHtml', 'foldedHtml', 'tagBets', 'cur', 'view', 'settings'], { settings: { minConf: 60 } });
  const names = { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] }, cl = { what: '3rd quarter' };
  const picks = [tp('3rd Quarter BOS Total', 'Over 26.5', 55, { team: 'BOS', alt_pick: 'Over 22.5', alt_confidence: 79, closing: cl }), tp('3rd Quarter Spread', 'BOS -0.5', 55, { team: 'BOS', alt_pick: 'BOS +3.5', alt_confidence: 79, closing: cl })];
  const pred = { projected_points: { away: 116, home: 110 }, period_points: [], team_stats: [], winner: { team: 'BOS', win_probability: 64 }, team_picks: picks, player_props: [] }; X.tagBets(pred, names, 'nba');
  const rec = { at: Date.now() - 600e3, sport: 'nba', label: 'BOS @ DAL', names, live: { away: 60, home: 55, period: '3rd', pnum: 3, clock: '1:00' }, frac: 0.3, fracRaw: 0.3, kind: 'live', pred };
  Object.assign(X.cur, { data: rec, preds: { pre: null, live: rec }, game: null, sport: 'nba', key: 'nba:9' });
  const S = X.sorted(picks, 60), fold = strip(X.foldedHtml(S, false)), watch = strip(X.watchHtml(picks, false, ''));
  check('review F: its safer line at your bar (79%) is listed as nearly over when read — as the spread\'s beside it', /Over 22\.5\s+79% — the 3rd quarter was nearly over/.test(fold) && /BOS \+3\.5\s+79% — the 3rd quarter was nearly over/.test(fold), fold.slice(0, 300));
  check('review F: …and not a second time among the coin flips ("no confident version yet")', !/Over 26\.5/.test(watch) && !/BOS -0\.5/.test(watch), watch.slice(0, 200) || '(no watch list)');
});

part('review G — the fixes a check did not hold', () => {
  const names = { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] };
  { // the learner's shown tally (updateLearn)
    const S = L(['updateLearn', 'getLearn', 'tagBets', 'settings'], { settings: { minConf: 60, learn: true } });
    const mk = x => ({ at: Date.now() - 5 * 3600e3, kind: 'pre', sport: 'nba', bar: 60, live: null, names, ...x, pred: S.tagBets({ winner: { team: 'BOS', win_probability: 64 }, team_picks: [tp('Total Points', 'Over 215.5', 78), tp('Spread', 'BOS -2.5', 66, { team: 'BOS' })], player_props: [] }, names, 'nba') });
    const g = { picks: [{ ref: 'T1', type: 'team', result: 'win', confidence: 78 }, { ref: 'T2', type: 'team', result: 'win', confidence: 66 }], projections: [], misses: [] };
    const w = () => (S.getLearn('nba').shown || {}).w || 0, w0 = w();
    S.updateLearn('nba', 'pre', g, mk({ ver: '1.56.0' })); const d156 = w() - w0;
    S.updateLearn('nba', 'pre', g, mk({ ver: '1.58.2', tb: 85 })); const d85 = w() - w0 - d156;
    check('review G: the learner counts a 1.56 reading\'s 78% total as shown (2 lines), a reading made with the totals bar as not (1 line)', d156 === 2 && d85 === 1, { d156, d85 }); }
  { // the backtest pack's row
    const S = L(['btRow', 'tagBets', 'settings'], { settings: { minConf: 60, learn: true } });
    const r = x => ({ at: Date.now() - 5 * 3600e3, kind: 'pre', sport: 'nba', bar: 60, live: null, names, ...x, pred: S.tagBets({ winner: { team: 'BOS', win_probability: 64 }, team_picks: [tp('Total Points', 'Over 215.5', 78)], player_props: [] }, names, 'nba'), graded: { at: 1, picks: [{ ref: 'T1', type: 'team', result: 'win', confidence: 78 }] } });
    const shownIn = row => JSON.stringify(row), a = S.btRow('pred:nba:11', r({ ver: '1.58.2', tb: 60 })), b = S.btRow('pred:nba:12', r({ ver: '1.58.2', tb: 85 }));
    check('review G: the backtest row of a reading made with the switch off (tb 60) marks its total shown; one made with the totals bar does not', !!a && !!b && shownIn(a) !== shownIn(b) && (() => { const pa = (a.picks || a.p || [])[0], pb = (b.picks || b.p || [])[0]; const sh = p => (Array.isArray(p) ? p[6] : p && (p.shown ?? p.sh)); /* (a pick's row: ref, market kind, the numbers, result, shown) */ return sh(pa) === 1 && sh(pb) === 0; })(), { a: (a && (a.picks || a.p || [])[0]) || a, b: (b && (b.picks || b.p || [])[0]) || b }); }
  { // left out as chasing: the safer line by the bar it needs
    const S = L(['leftOutHtml', 'tagBets', 'cur', 'settings'], { settings: { minConf: 60 } }), weak = { vs: 'Under 228.5', conf: 86, slot: 'pre', made: 'pre-game', sup: 61, clear: false };
    const picks = [tp('Total Points', 'Over 215.5', 70, { alt_pick: 'Over 209.5', alt_confidence: 80, alt_flip: weak })]; S.tagBets({ team_picks: picks, player_props: [] }, names, 'nba');
    Object.assign(S.cur, { data: { sport: 'nba', names, pred: { team_picks: picks } }, sport: 'nba' });
    check('review G: a total\'s 80% safer line (under the 85% it needs) is not said to be "left out as chasing" — it was no pick either way', !/Over 209\.5/.test(strip(S.leftOutHtml(picks, false))), strip(S.leftOutHtml(picks, false)).slice(0, 160) || '(nothing)'); }
  { // the combos' Best cards: the bar's lines alone first
    const S = L(['sgpShown', 'tagBets', 'settings', 'cur'], { settings: { minConf: 60, sgpYes: false } });
    const pred = S.tagBets({ team_picks: [tp('Moneyline', 'BOS', 70, { team: 'BOS' }), tp('Spread', 'BOS +3.5', 80, { team: 'BOS' }), tp('1st Half Moneyline', 'BOS', 58, { team: 'BOS' })], player_props: [] }, names, 'nba');
    const r = { sport: 'nba', names, pred, sgp: { list: [{ id: 'near', w: 'best', size: 2, c: 60, y: 1, legs: ['T1', 'T3'], nr: ['T3'] }, { id: 'pure', w: 'best', size: 2, c: 52, y: 1, legs: ['T1', 'T2'] }] } };
    const sh = S.sgpShown(r);
    check('review G: of two Best cards of one size the one of the bar\'s lines alone is shown, though the one with a near line is likelier', sh.best.length === 1 && sh.best[0].id === 'pure', sh.best.map(x => x.id)); }
});

console.log(`\n${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
