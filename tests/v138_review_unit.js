// 1.38 — the review's findings (four lenses, every finding checked by a skeptic), one check each; each fails on the build before them.
// (the tray's three — a hover flag stuck after the tray left under the pointer, a paused reading's row taken away, a middle-click — and a
//  dismissed reading listed again once its game is seen again: tests/tray.js)
//  1. ynTile: only a plain single total becomes Over / Under — a combination, a margin, a side's win keep the question in words
//  2. the Spread tile never goes through ynTile (a yes/no puck line kept its side)
//  3. genLines in-game: a player the tracker prices at 98 / 2 for every line (fouled out, listed out) gets no lines
//  4. projNumHtml at regulation's end: a held cell stays at its held number until Real's next box
//  5. the Projections tab's keys carry the side: two same-named players keep their own hold and glide
//  6. the hover card on a held line: Now + To come = Projected
// The second round (the fixes' own review):
//  7. ynTile: the ways a total is written — "(incl. OT & Shootout)", "(with OT)", "(w/ OT)", "OT included", "both teams combine",
//     "Total Runs 8.5 Over", "more than 5.5", "at least 6", "6 goals or more", "Fewer than 6" — read as the total they are
//  8. the hover card's Pace row on a held line: what is still needed per 10 minutes is counted from the held projection's footing
//     (the clock run since the box isn't time the line fell behind)
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));

(async () => {
  const S = load(['ynTile', 'predHtml', 'cur', 'view', 'genLines', 'trackPick', 'projNumHtml', 'holdMem', 'glideMem', 'endState', 'popHtml', 'heldAt', 'tickAt', 'bandOf'],
    { settings: { minConf: 60, auto: true, liveBoard: false } });

  // ── 1. ynTile ──
  {
    const words = [['Both teams to score & Over 5.5 goals', 'No'], ['Over 2.5 Goals & BTTS', 'No'], ['Total goals Over 2.5 & Under 4.5', 'Yes'], ['Either team 3+ goals (incl. overtime)?', 'Yes'], ['Final margin: 3 or fewer (including overtime)', 'Yes'], ['PIT puck line -1.5 (win by 2+)?', 'Yes'], ['Will BOS cover the spread (win by 7+)?', 'No']];
    const got = words.map(([m, p]) => S.ynTile(m, p));
    check('ynTile: a combination, a margin, a spread keep the question in words — never a bare Over / Under that is another bet', got.every(x => /: (Yes|No)$/.test(x)), got);
    const plain = [['Total Goals Over 5.5 (incl. OT)?', 'No'], ['Will there be 6 or more goals?', 'Yes'], ['Total Goals Over 5.5?', 'No'], ['Game Total 7+ Goals', 'Yes'], ['Total Goals 5 or fewer', 'No']].map(([m, p]) => S.ynTile(m, p));
    check('…a plain game total still does: "incl. OT" is the game total ("Under 5.5"), "6 or more" is Over 5.5', JSON.stringify(plain) === JSON.stringify(['Under 5.5', 'Over 5.5', 'Under 5.5', 'Over 6.5', 'Over 5.5']), plain);
  }

  // ── 2. the Spread tile ──
  {
    const T = (market, pick, confidence, team) => ({ market, pick, confidence, team, counts: 'score', reason: 'r' });
    const rec = { at: Date.now() - 20 * 60000, ver: 'test', kind: 'pre', sport: 'nhl', label: 'NJD @ PIT', names: { a: ['NJD', 'Devils'], h: ['PIT', 'Penguins'] }, frac: 1, fracRaw: 1, bar: 60, live: null, model: 'm', cost: 0.1,
      pred: { summary: 's', winner: { team: 'PIT', win_probability: 62, projected_score: 'x' }, projected_points: { away: 2.6, home: 3.4 }, team_picks: [T('PIT puck line -1.5 (win by 2+)?', 'Yes', 66, 'PIT'), T('Total Goals Over 5.5?', 'No', 70, 'game')], player_props: [], player_projections: [], poll_picks: [], key_factors: [], risks: [] } };
    Object.assign(S.cur, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: { id: 1, sport: 'nhl', status: 'scheduled', startTime: new Date(Date.now() + 3 * 3600e3).toISOString() }, sport: 'nhl', phase: 'done' });
    S.view.lmode = 'pre'; S.view.tab = 'team';
    const h = String(S.predHtml()), tile = k => { const i = h.indexOf(`>${k}<`); return i < 0 ? '' : h.slice(i, i + 400).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
    check('the Spread tile keeps a yes/no puck line\'s side (never "Over 1.5"); the Total tile still says "Under 5.5"', !/Over 1\.5/.test(tile('Spread')) && /PIT/.test(tile('Spread')) && /Under 5\.5/.test(tile('Total')), { spread: tile('Spread').slice(0, 80), total: tile('Total').slice(0, 60) });
  }

  // ── 3. genLines in-game: a player who can add nothing ──
  {
    const st = o => Object.entries(o).map(([stat, v]) => ({ stat, value: String(v[0]), low: String(v[1]), high: String(v[2]) }));
    const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
    const game = { id: 9, sport: 'nba', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 72, awayTeamId: 1, homeTeamId: 2 };
    const box = [pl(1, 'Daniel', 'Gafford', { min: 22, pts: 10, pf: 6, reb: 7, ast: 1 }), pl(1, 'Pascal', 'Siakam', { min: 26, pts: 15, pf: 2, reb: 5, ast: 3 }), pl(2, 'Jarrett', 'Allen', { min: 20, pts: 8, pf: 2, reb: 7, ast: 1 }), pl(2, 'Donovan', 'Mitchell', { min: 24, pts: 18, pf: 1, reb: 3, ast: 4 })];
    const names = { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] };
    const recNow = { sport: 'nba', names, live: { away: 70, home: 72, period: '3rd', pnum: 3, clock: '6:00' }, frac: 0.375, fracRaw: 0.375, pred: { projected_points: { away: 110, home: 114 } } };
    const proj = [
      { player: 'Daniel Gafford', team: 'IND', stats: st({ pts: [11, 8, 14], reb: [8, 6, 10], ast: [1.5, 0.5, 3], min: [24, 22, 26] }), at: { pts: '10', reb: '7', ast: '1', min: '22' } },
      { player: 'Pascal Siakam', team: 'IND', stats: st({ pts: [24, 18, 30], reb: [8, 5, 11], ast: [5, 3, 7], min: [34, 30, 38] }), at: { pts: '15', reb: '5', ast: '3', min: '26' } }];
    Object.assign(S.cur, { liveBox: box, livePeriods: [], liveTeamBox: [], liveInjuries: [], preds: {} });
    const g = S.genLines({ projected_points: { away: 110, home: 114 }, player_projections: proj, team_picks: [], player_props: [], team_stats: [] }, { sport: 'nba', names, live: recNow.live, T: 60, fracRaw: 0.375, track: (t, isProp) => S.trackPick(t, isProp, recNow, game, box) });
    const gaf = g.props.filter(p => /Gafford/.test(p.player)), sia = g.props.filter(p => /Siakam/.test(p.player));
    check('genLines in-game: Gafford fouled out (6 fouls) gets no lines — never seven 98% Unders at the head of the lines the board and the combos take; Siakam keeps his', gaf.length === 0 && sia.length >= 3 && g.props.every(p => p.confidence < 90 || p.alt_confidence), { gaf: gaf.map(p => `${p.market} ${p.pick} ${p.line} ${p.confidence}`), sia: sia.length });
  }

  // ── 4. projNumHtml at regulation's end ──
  {
    S.holdMem.clear(); S.glideMem.clear();
    const G = (pn, m, s) => ({ id: 77, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, period: 4, periodName: pn, timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: 100, homeTeamScore: 98 });
    const K = 'pj|nba:77|1|pl|IND|Pascal Siakam|PTS', num = h => +(/>([\d.]+)<\/span>/.exec(String(h)) || [])[1];
    Object.assign(S.cur, { sport: 'nba', game: G('4th', 0, 50), boxAt: 1000 });
    const a = num(S.projNumHtml(22, 0.9, 50, true, 1, true, null, K, true));
    Object.assign(S.cur, { game: G('End 4th', 0, 0) });
    const b = num(S.projNumHtml(22, 0, 0, true, 1, true, null, K, true));
    S.cur.boxAt = 2000; const c = num(S.projNumHtml(24, 0, 0, true, 1, true, null, K, true));
    check('projNumHtml: held at 22.9 with 0:50 left, still 22.9 at "End 4th" (never down to the old box\'s 22.0 first), then Real\'s next box\'s 24.0', S.endState(G('End 4th', 0, 0), 'nba') === 'regulation' && a === 22.9 && b === 22.9 && c === 24, { a, b, c });
  }

  // ── 5. the Projections tab's keys carry the side ──
  {
    const pred = { summary: 's', winner: { team: 'CLE', win_probability: 58 }, projected_points: { away: 110, home: 112 }, period_points: [], team_stats: [], market_reads: [], team_picks: [], player_props: [],
      player_projections: [{ player: 'Jordan Brown', team: 'IND', stats: [{ stat: 'PTS', value: 18, low: 12, high: 24 }] }, { player: 'Jordan Brown', team: 'CLE', stats: [{ stat: 'PTS', value: 7, low: 3, high: 11 }] }], statOrder: ['PTS'], statLines: [] };
    const rec = { at: 5, kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, bar: 60, fracRaw: 1, pred };
    const game = { id: 77, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'IND', name: 'Pacers' }, homeTeam: { key: 'CLE', name: 'Cavaliers' }, period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 48, dateTime: new Date(Date.now() - 3600e3).toISOString() };
    const box = [{ teamId: 1, player: { firstName: 'Jordan', lastName: 'Brown' }, statValues: sv({ pts: 10 }) }, { teamId: 2, player: { firstName: 'Jordan', lastName: 'Brown' }, statValues: sv({ pts: 4 }) }];
    Object.assign(S.cur, { sport: 'nba', key: 'nba:77', gameId: 77, watch: { id: 77, sport: 'nba' }, game, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveTeamBox: [{ teamId: 1, statValues: sv({ pts: 50 }) }, { teamId: 2, statValues: sv({ pts: 48 }) }], liveBox: box, livePeriods: [], liveInjuries: [], finalBox: undefined, boxAt: Date.now() });
    S.view.tab = 'players';
    const h = String(S.predHtml()), keys = [...h.matchAll(/data-g="(pj\|[^"]*\|pl\|[^"]*)"/g)].map(m => m[1]).filter(k => /Jordan Brown\|PTS$/.test(k));
    check('the Projections tab: two players named Jordan Brown, one a side — two keys (the side in each), so neither takes the other\'s hold or glide', keys.length === 2 && new Set(keys).size === 2 && keys.some(k => /\|IND\|/.test(k)) && keys.some(k => /\|CLE\|/.test(k)), keys);
  }

  // ── 6. the hover card on a held line ──
  {
    const ds = { h: '10', m: '7.8', k: 'count', w: '', q: JSON.stringify({ d: 'p', l: 8 }), t: '1', s: '1200', bk: 'kk', l: '17.5', dr: 'over', ln: '17.5', tw: '', ht: 'has 10', lf: '', hd: '1', hs: '1200' };
    const x = S.heldAt({ hd: 1, h: 10, m: 7.8, hs: 1200, s: 1200 }, S.tickAt(1200, 10, 7.8, 300));
    const txt = String(S.popHtml({ dataset: ds }, { x, band: S.bandOf({ have: 10, more: 7.8, kind: 'count', spread: { d: 'p', l: 8 } }, 1) }, null)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    check('the hover card on a held Over 17.5 (has 10, projected 17.8, 5 minutes of clock since the box): To come is "7.8 more projected" — Now + To come = Projected, never 10 + 5.9 short of a line it says it is past', /on track for 7\.8 more/.test(txt) && /17\.8/.test(txt) && !/on track for 5\.9 more/.test(txt), txt.slice(0, 400));
  }

  // ── 7. ynTile: the other ways a total is written ──
  {
    const cases = [['Total Goals Over 5.5 (incl. OT & Shootout)?', 'No', 'Under 5.5'], ['Total Goals (incl. OT & Shootout) Over 5.5', 'Yes', 'Over 5.5'], ['Over 5.5 Goals (Incl. OT and Shootout)', 'No', 'Under 5.5'],
      ['Total Goals Over 5.5 (with OT)?', 'Yes', 'Over 5.5'], ['Total Goals Over 5.5 (w/ OT)', 'No', 'Under 5.5'], ['Over 5.5 goals, OT included', 'No', 'Under 5.5'], ['Total goals with OT over 5.5', 'No', 'Under 5.5'],
      ['Will both teams combine for over 220.5 points?', 'Yes', 'Over 220.5'], ['Combined total of both teams over 47.5?', 'No', 'Under 47.5'], ['Total Runs 8.5 Over?', 'Yes', 'Over 8.5'],
      ['Will there be more than 5.5 goals?', 'Yes', 'Over 5.5'], ['Will there be at least 6 goals?', 'Yes', 'Over 5.5'], ['Will the game have 6 goals or more?', 'Yes', 'Over 5.5'], ['Fewer than 6 goals?', 'Yes', 'Under 5.5']];
    const bad = cases.map(([m, p, want]) => [m, p, want, S.ynTile(m, p)]).filter(x => x[2] !== x[3]);
    check('ynTile: a total with its overtime in words, "both teams combine", the line before "Over", "more than", "at least", "or more", "fewer than" — each the Over / Under it is', bad.length === 0, bad);
    const still = [['Both teams over 1.5 goals', 'Yes'], ['Both teams to score & Over 5.5 goals', 'No']].map(([m, p]) => S.ynTile(m, p));
    check('…while "both teams over 1.5" (each side, not the total) and a combination keep their words', still.every(x => /: (Yes|No)$/.test(x)), still);
  }

  // ── 8. the Pace row on a held line ──
  {
    const ds = { h: '10', m: '7.8', k: 'count', w: '', q: JSON.stringify({ d: 'p', l: 8 }), t: '1', s: '1200', bk: 'kk', l: '17.5', dr: 'over', ln: '17.5', tw: '', ht: 'has 10', lf: '', hd: '1', hs: '1200' };
    const x = S.heldAt({ hd: 1, h: 10, m: 7.8, hs: 1200, s: 1200 }, S.tickAt(1200, 10, 7.8, 300));
    const txt = String(S.popHtml({ dataset: ds }, { x, band: S.bandOf({ have: 10, more: 7.8, kind: 'count', spread: { d: 'p', l: 8 } }, 1) }, null)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    // (1.72.0's review, C-8: "going at" is "expected" — what the price expects from here)
    const m = /Pace needs ([\d.]+) (per 10 min|a minute) · expected ([\d.]+)/.exec(txt), need = m && (m[2] === 'a minute' ? +m[1] * 10 : +m[1]), proj = m && +m[3];
    check('the Pace row on the held Over 17.5 (projected 17.8, 5 minutes since the box): needs about the projected pace (4.0x per 10 min against 3.90) — never 5.33, as if the line had fallen 1.7 short', !!m && Math.abs(need - proj) < 0.3 && need < 4.5, m && m[0]);
  }
  done();
})();
