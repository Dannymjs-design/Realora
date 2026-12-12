// 1.27.1 — from the report the user sent after 1.27 (CHA @ BOS, an NHL game, MINN @ MSU):
//  - "Game decided by 5 or fewer (own line)" / "No" wasn't tracked: a final margin either way, Yes / No, now is (overtime included);
//  - a prop with no projection gave "NaN%": it now takes the middle of its range, else it isn't priced;
//  - the tracker's "can't read" notes say why (no projected score, the game earlier than the reading, the player not in the box, no column,
//    no line, no projection) — the NHL props in the report couldn't be told apart from the report alone.
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const ng0 = () => ({ id: 1, sport: 'nhl', status: 'inprogress', awayTeamId: 5, homeTeamId: 6, awayTeam: { key: 'TBL', name: 'Lightning' }, homeTeam: { key: 'NYR', name: 'Rangers' }, awayTeamScore: 0, homeTeamScore: 0, period: 1, periodName: '1st', timeRemainingMinutes: 17, timeRemainingSeconds: 34 });
const nrec0 = () => ({ sport: 'nhl', label: 'TBL @ NYR', names: { a: ['TBL', 'Lightning'], h: ['NYR', 'Rangers'] }, frac: 0.95, fracRaw: 0.95, live: { away: 0, home: 0 }, pred: { projected_points: { away: 3, home: 3 } } });

(async () => {
  const S = load(['trackPick', 'trackHtml', 'cur', 'auditPred', 'diag'], { settings: { minConf: 60 } });
  const bg = { id: 2, sport: 'nba', status: 'inprogress', awayTeamId: 2, homeTeamId: 9, awayTeam: { key: 'CHA', name: 'Hornets' }, homeTeam: { key: 'BOS', name: 'Celtics' }, awayTeamScore: 3, homeTeamScore: 0, period: 1, periodName: '1st', timeRemainingMinutes: 10, timeRemainingSeconds: 45 };
  const brec = { sport: 'nba', label: 'CHA @ BOS', names: { a: ['CHA', 'Charlotte Hornets', 'Charlotte', 'Hornets'], h: ['BOS', 'Boston Celtics', 'Boston', 'Celtics'] }, frac: 0.97, fracRaw: 0.97, live: { away: 3, home: 0 }, pred: { projected_points: { away: 108, home: 117 } } };
  const no = S.trackPick({ market: 'Game decided by 5 or fewer (own line)', pick: 'No', confidence: 70 }, false, brec, bg, []), yes = S.trackPick({ market: 'Game decided by 5 or fewer', pick: 'Yes', confidence: 30 }, false, brec, bg, []);
  check('"Game decided by 5 or fewer" is tracked: Yes and No add up to 100%, and a projected 9-point game makes 5 or fewer the less likely (about a quarter)', !!no && !!yes && Math.abs(no.p + yes.p - 1) < 1e-9 && yes.p > 0.15 && yes.p < 0.4, [no && no.txt, yes && yes.txt]);
  check('…in words only, never a % (1.22: no live % on the panel), each side naming what it needs ("No" on 5 or fewer needs 6+)', !!no && !/%/.test(no.txt) && !/%/.test(yes.txt) && /needs 6\+ at the end/.test(no.txt) && /needs 5 or fewer at the end/.test(yes.txt), [no && no.txt, yes && yes.txt]);
  { S.cur.game = bg; const html = S.trackHtml({ market: 'Game decided by 5 or fewer (own line)', pick: 'No', confidence: 70 }, false, brec, no);
    check('…and the card\'s live line carries no %', !!html && /Live:/.test(html) && !/%/.test(html.replace(/<[^>]*>/g, '')), html); }
  const six = S.trackPick({ market: 'Winning margin 6 or more', pick: 'Yes', confidence: 70 }, false, brec, bg, []);
  check('…and "6 or more" is its other side (the two add up to 100%)', !!six && Math.abs(six.p + yes.p - 1) < 1e-6, six && six.txt);
  const side1 = S.trackPick({ market: 'CHA to win by 6 or more', pick: 'Yes', confidence: 40 }, false, brec, bg, []), side2 = S.trackPick({ market: 'BOS margin 6 or more', pick: 'Yes', confidence: 60 }, false, brec, bg, []);
  check('…a one-side margin ("CHA to win by 6 or more", "BOS margin 6 or more") is never read as either side\'s: each is its own side\'s (1.63.4 prices it — the two add up to the game\'s "6 or more" either way)', !!side1 && !!side2 && /CHA by 6\+/.test(side1.txt) && /BOS by 6\+/.test(side2.txt) && Math.abs(six.p - side1.p - side2.p) < 0.02, [side1 && side1.txt, side2 && side2.txt]);
  const fin = { ...bg, status: 'final', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 104, homeTeamScore: 108 };
  const fNo = S.trackPick({ market: 'Game decided by 5 or fewer', pick: 'No', confidence: 70 }, false, brec, fin, []);
  check('…settled at the final on the margin (104-108, 4 apart: "5 or fewer" happened, so the No lost)', fNo?.done === 'lost', fNo);
  const q1 = S.trackPick({ market: '1st Quarter decided by 3 or fewer', pick: 'Yes', confidence: 60 }, false, brec, bg, []);
  check('…a part of the game ("1st Quarter decided by 3 or fewer") is not read as the whole game\'s margin', !q1 || !/at the end\b/.test(q1.txt), q1 && q1.txt);
  { // review of 1.27.1: every way a part of the game is written, a side by name or role, overtime words, a half-point floor, count props without a projection
    const parts = ['Second-half margin 6 or more', '1H winning margin 6+', '3rd Qtr margin 3 or fewer', 'Halftime margin 5 or fewer', 'Regulation margin 3 or fewer', 'Largest lead margin 10 or more', 'Rest of game margin 4 or fewer'];
    const bad = parts.map(m => [m, S.trackPick({ market: m, pick: 'Yes', confidence: 55 }, false, brec, bg, [])]).filter(([, r]) => r && /at the end\b/.test(r.txt));
    check('…no part of the game is read as the whole game\'s margin (halves, 1H, Qtr, halftime, regulation, the largest lead, the rest of the game)', !bad.length, bad.map(([m, r]) => `${m}: ${r.txt}`));
    const named = S.trackPick({ market: 'Winning margin 6 or more', pick: 'Yes (BOS)', confidence: 55 }, false, brec, bg, []), role = S.trackPick({ market: 'Home team winning margin 6 or more', pick: 'Yes', confidence: 55 }, false, brec, bg, []);
    check('…a side named in the pick ("Yes (BOS)") or by its role ("Home team …") is no either-side margin', !(named && /at the end\b/.test(named.txt)) && !(role && /at the end\b/.test(role.txt)), [named && named.txt, role && role.txt]);
    const ot = S.trackPick({ market: 'Winning margin 6 or more (incl. OT)', pick: 'Yes', confidence: 70 }, false, brec, bg, []);
    check('…"(incl. OT)" is the margin, not the overtime yes / no (the same as without it)', !!ot && !!six && Math.abs(ot.p - six.p) < 1e-9 && /6\+ at the end\b/.test(ot.txt), ot && ot.txt);
    const half = S.trackPick({ market: 'Winning margin 5.5+', pick: 'Yes', confidence: 70 }, false, brec, bg, []);
    check('…"5.5+" is 6 or more, never 5 or more', !!half && !!six && Math.abs(half.p - six.p) < 1e-9 && /6\+ at the end/.test(half.txt), half && half.txt);
  }
  { // the second review of 1.27.1
    const nb = { names: { a: ['NO', 'New Orleans Saints', 'New Orleans', 'Saints'], h: ['ATL', 'Atlanta Falcons', 'Atlanta', 'Falcons'] } };
    const fg = { id: 4, sport: 'nfl', status: 'inprogress', awayTeamId: 31, homeTeamId: 32, awayTeam: { key: 'NO', name: 'Saints' }, homeTeam: { key: 'ATL', name: 'Falcons' }, awayTeamScore: 14, homeTeamScore: 3, period: 3, periodName: '3rd', timeRemainingMinutes: 10, timeRemainingSeconds: 0 };
    const frec = { sport: 'nfl', label: 'NO @ ATL', ...nb, frac: 0.6, fracRaw: 0.6, live: { away: 7, home: 3 }, pred: { projected_points: { away: 27, home: 17 } } };
    const k13 = S.trackPick({ market: 'Winning Margin', pick: 'NO 13+', confidence: 55 }, false, frec, fg, []), kNo = S.trackPick({ market: 'Game decided by 7 or fewer', pick: 'No', confidence: 55 }, false, frec, fg, []);
    check('…"NO 13+" in a New Orleans game is the Saints\' key, never the answer No; a plain "No" there is still the answer', !(k13 && /at the end\b/.test(k13.txt)) && !!kNo && /needs 8\+ at the end/.test(kNo.txt), [k13 && k13.txt, kNo && kNo.txt]);
    const fin2 = { ...bg, status: 'final', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 112, homeTeamScore: 104 };
    const br = S.trackPick({ market: 'Winning margin 6 or more (BOS)', pick: 'Yes', confidence: 55 }, false, brec, fin2, []), tm = S.trackPick({ market: 'Winning margin 6 or more', pick: 'Yes', confidence: 55, team: 'BOS' }, false, brec, fin2, []), dg = S.trackPick({ market: 'Game decided by 5 or fewer', pick: 'No', confidence: 55, team: 'BOS' }, false, brec, fin2, []);
    check('…a side in brackets in the market, or in the pick\'s team, is no either-side margin (CHA won by 8: never "won" for BOS); "decided by" is either side whatever team is set', !(br && (/apart/.test(br.txt) || br.done === 'won')) && !(tm && (/apart/.test(tm.txt) || tm.done === 'won')) && dg?.done === 'won', [br, tm, dg]);
    const reb = S.trackPick({ market: 'Rebound margin 8 or more', pick: 'Yes', confidence: 55, counts: 'rebounds', team: 'game' }, false, brec, fin2, []), cor = S.trackPick({ market: 'Corner margin 3 or more', pick: 'Yes', confidence: 55 }, false, brec, fin2, []), pnt = S.trackPick({ market: 'Points in the paint margin 10 or more', pick: 'Yes', confidence: 55 }, false, brec, fin2, []);
    check('…a team-number margin (rebounds, corners, points in the paint) is never settled on the score', ![reb, cor, pnt].some(r => r && (/apart/.test(r.txt) || r.done)), [reb, cor, pnt]);
    const alt = S.trackPick({ market: 'Game decided by 5 or fewer', pick: 'Yes', confidence: 35, alt_pick: 'Yes — 12 or fewer', promoted: true }, false, brec, bg, []), twelve = S.trackPick({ market: 'Game decided by 12 or fewer', pick: 'Yes', confidence: 60 }, false, brec, bg, []);
    const altF = S.trackPick({ market: 'Game decided by 5 or fewer', pick: 'Yes', confidence: 35, alt_pick: 'Yes — 12 or fewer', promoted: true }, false, brec, { ...fin2, awayTeamScore: 104, homeTeamScore: 115 }, []);
    check('…a safer line is priced and settled on its own number (12 or fewer), not the market\'s 5', !!alt && !!twelve && Math.abs(alt.p - twelve.p) < 1e-9 && altF?.done === 'won', [alt && alt.txt, twelve && twelve.txt, altF]);
    const tie = { ...bg, awayTeamScore: 100, homeTeamScore: 100, period: 4, periodName: '4th', timeRemainingMinutes: 1, timeRemainingSeconds: 0 };
    const trec = { ...brec, frac: 0.03, fracRaw: 0.03, live: { away: 100, home: 100 }, pred: { projected_points: { away: 102.5, home: 102.5 } } };
    const t6 = S.trackPick({ market: 'Winning margin 6 or more', pick: 'Yes', confidence: 30 }, false, trec, tie, []), t3 = S.trackPick({ market: 'Game decided by 3 or fewer', pick: 'Yes', confidence: 70 }, false, trec, tie, []);
    check('…level with a minute left in the NBA: a level end goes to overtime, decided there — never a margin of 0 ("6 or more" a real chance, "3 or fewer" under 95%)', !!t6 && t6.p > 0.025 && !!t3 && t3.p < 0.95 && t3.p > 0.4, [t6 && t6.p, t3 && t3.p]);
    const mg = { id: 9, sport: 'mlb', status: 'inprogress', awayTeamId: 7, homeTeamId: 8, awayTeam: { key: 'BOS', name: 'Red Sox' }, homeTeam: { key: 'NYY', name: 'Yankees' }, awayTeamScore: 3, homeTeamScore: 3, period: 10, periodName: 'Top 10th' };
    const mrec = { sport: 'mlb', label: 'BOS @ NYY', names: { a: ['BOS', 'Red Sox'], h: ['NYY', 'Yankees'] }, frac: 0.2, fracRaw: 0.2, live: { away: 2, home: 2 }, pred: { projected_points: { away: 4.4, home: 4.6 } } };
    const m2 = S.trackPick({ market: 'Winning margin 2 or more', pick: 'Yes', confidence: 50 }, false, mrec, mg, []);
    check('…MLB level in the 10th: "2 or more" is a real chance (about a third to a half), not the ~7% a level end at 0 gave', !!m2 && m2.p > 0.25 && m2.p < 0.7, m2 && [m2.p, m2.txt]);
    const hg = { id: 3, sport: 'nhl', status: 'inprogress', awayTeamId: 5, homeTeamId: 6, awayTeam: { key: 'NYR', name: 'Rangers' }, homeTeam: { key: 'BOS', name: 'Bruins' }, awayTeamScore: 2, homeTeamScore: 2, period: 4, periodName: 'OT', timeRemainingMinutes: 3, timeRemainingSeconds: 0 };
    const hrec = { sport: 'nhl', label: 'NYR @ BOS', names: { a: ['NYR', 'Rangers'], h: ['BOS', 'Bruins'] }, frac: 0.2, fracRaw: 0.2, live: { away: 1, home: 1 }, pred: { projected_points: { away: 3, home: 3 } } };
    const h1 = S.trackPick({ market: 'Game decided by 1 goal or fewer', pick: 'Yes', confidence: 50 }, false, hrec, hg, []), h2 = S.trackPick({ market: 'Winning margin 2 or more', pick: 'Yes', confidence: 50 }, false, hrec, hg, []);
    check('…NHL level in overtime: decided by exactly one goal — "1 or fewer" won, "2 or more" lost, at once', h1?.done === 'won' && h2?.done === 'lost', [h1, h2]);
    { // the third review
      const plainNo = S.trackPick({ market: 'Game decided by 5 or fewer', pick: 'No', confidence: 70 }, false, brec, bg, []);
      const sayNo = ['No (6+)', 'No — margin 6 or more', 'No - 6 or more'].map(pk => S.trackPick({ market: 'Game decided by 5 or fewer', pick: pk, confidence: 70 }, false, brec, bg, []));
      const sayNoF = S.trackPick({ market: 'Game decided by 5 or fewer', pick: 'No (6+)', confidence: 70 }, false, brec, fin2, []);
      check('…a No that says what it needs ("No (6+)" on "5 or fewer") is the plain No: priced the same, "needs 6+", won at 8 apart', !!plainNo && sayNo.every(r => r && Math.abs(r.p - plainNo.p) < 1e-9 && /needs 6\+/.test(r.txt)) && sayNoF?.done === 'won', [plainNo && plainNo.txt, sayNo.map(r => r && r.txt), sayNoF]);
      const no5 = S.trackPick({ market: 'Winning margin 6 or more', pick: 'No (5 or fewer)', confidence: 30 }, false, brec, fin2, []);
      const alt4 = S.trackPick({ market: 'Game decided by 5 or fewer', pick: 'No', confidence: 70, alt_pick: 'No (4+)', promoted: true }, false, brec, bg, []), yes4 = S.trackPick({ market: 'Winning margin 4 or more', pick: 'Yes', confidence: 70 }, false, brec, bg, []);
      check('…"No (5 or fewer)" on "6 or more" lost at 8 apart; a safer "No (4+)" is priced as 4 or more', no5?.done === 'lost' && !!alt4 && !!yes4 && Math.abs(alt4.p - yes4.p) < 1e-9 && /needs 4\+/.test(alt4.txt), [no5, alt4 && alt4.txt, yes4 && yes4.txt]);
      const stat = [['Faceoff margin 5 or more', 'other'], ['Shot margin 5 or more', ''], ['Three-point margin 3 or more', 'score'], ['3-point margin 3 or more', ''], ['Block margin 3+', ''], ['Hit margin 5 or more', 'other'], ['Possession margin 2 or more', 'other'], ['Field goal margin 5 or more', 'other']]
        .map(([m, c]) => [m, S.trackPick({ market: m, pick: 'Yes', confidence: 64, ...(c ? { counts: c } : {}) }, false, brec, fin2, [])]).filter(([, r]) => r && (/apart/.test(r.txt) || r.done));
      const other = S.trackPick({ market: 'Game decided by 5 or fewer', pick: 'No', confidence: 64, counts: 'other' }, false, brec, fin2, []), will = S.trackPick({ market: 'Will the winning margin be 6 or more?', pick: 'Yes', confidence: 60 }, false, brec, fin2, []);
      check('…a team-number margin under any name (faceoffs, shots, threes, blocks, hits, possession, field goals) is never settled on the score; the score\'s own margin still is, whatever counts says', !stat.length && other?.done === 'won' && will?.done === 'won', [stat.map(([m, r]) => `${m}: ${r.txt}`), other, will]);
      const nf = { id: 5, sport: 'nfl', seasonType: 'regularseason', status: 'inprogress', awayTeamId: 31, homeTeamId: 32, awayTeam: { key: 'NO', name: 'Saints' }, homeTeam: { key: 'ATL', name: 'Falcons' }, awayTeamScore: 20, homeTeamScore: 20, period: 5, periodName: 'OT', timeRemainingMinutes: 0, timeRemainingSeconds: 30 };
      const nfr = { sport: 'nfl', label: 'NO @ ATL', names: nb.names, frac: 0.01, fracRaw: 0.01, live: { away: 20, home: 20 }, pred: { projected_points: { away: 21, home: 21 } } };
      const reg = S.trackPick({ market: 'Game decided by 3 or fewer', pick: 'Yes', confidence: 60 }, false, nfr, nf, []), post = S.trackPick({ market: 'Game decided by 3 or fewer', pick: 'Yes', confidence: 60 }, false, nfr, { ...nf, seasonType: 'postseason' }, []);
      check('…NFL level with 30 s of a regular-season overtime left: a tie is likeliest, so "3 or fewer" is near certain (a play-off overtime goes on: not so)', !!reg && reg.p > 0.85 && !!post && post.p < reg.p, [reg && reg.p, post && post.p]);
    }
    { // the final review
      const plain6 = S.trackPick({ market: 'Winning margin 6 or more', pick: 'Yes', confidence: 70 }, false, brec, bg, []);
      const forms = [['Win margin 6 or more', 'Yes'], ['Game - Margin 6 or more', 'Yes'], ['Full Game - Margin 6+', 'Yes'], ['Game decided by 5 or fewer', 'No - margin 6 or more'], ['Total margin 6 or more', 'Yes']]
        .map(([m, pk]) => [m, pk, S.trackPick({ market: m, pick: pk, confidence: 70 }, false, brec, bg, [])]);
      check('…plain score-margin wordings stay tracked ("Win margin", a "-" before "margin", "Total margin"), priced as "Winning margin 6 or more"', !!plain6 && forms.every(([, , r]) => r && Math.abs(r.p - plain6.p) < 1e-9), forms.map(([m, pk, r]) => `${m} / ${pk}: ${r && r.txt}`));
      const nf8 = { id: 6, sport: 'nfl', seasonType: 'regularseason', status: 'inprogress', awayTeamId: 31, homeTeamId: 32, awayTeam: { key: 'NO', name: 'Saints' }, homeTeam: { key: 'ATL', name: 'Falcons' }, awayTeamScore: 14, homeTeamScore: 10, period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0 };
      const nr8 = { sport: 'nfl', label: 'NO @ ATL', names: nb.names, frac: 0.6, fracRaw: 0.6, live: { away: 7, home: 3 }, pred: { projected_points: { away: 24, home: 20 } } };
      const pNo = S.trackPick({ market: 'Game decided by 8 or fewer', pick: 'No', confidence: 50 }, false, nr8, nf8, []), units = ['No (2+ scores)', 'No (2+ TDs)', 'No (2+ possessions)'].map(pk => S.trackPick({ market: 'Game decided by 8 or fewer', pick: pk, confidence: 50 }, false, nr8, nf8, []));
      const uF = S.trackPick({ market: 'Game decided by 8 or fewer', pick: 'No (2+ scores)', confidence: 50 }, false, nr8, { ...nf8, status: 'final', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 24, homeTeamScore: 21 }, []);
      check('…a number in another unit after a No ("No (2+ scores)") is no margin: read as the plain No (needs 9+), lost in a 3-point game', !!pNo && units.every(r => r && Math.abs(r.p - pNo.p) < 1e-9 && /needs 9\+/.test(r.txt)) && uF?.done === 'lost', [pNo && pNo.txt, units.map(r => r && r.txt), uF]);
      const lv = (period, periodName, m, s2) => ({ id: 7, sport: 'nfl', seasonType: 'regularseason', status: 'inprogress', awayTeamId: 31, homeTeamId: 32, awayTeam: { key: 'NO', name: 'Saints' }, homeTeam: { key: 'ATL', name: 'Falcons' }, awayTeamScore: 20, homeTeamScore: 20, period, periodName, timeRemainingMinutes: m, timeRemainingSeconds: s2 });
      const lr = { sport: 'nfl', label: 'NO @ ATL', names: nb.names, frac: 0.05, fracRaw: 0.05, live: { away: 17, home: 17 }, pred: { projected_points: { away: 21, home: 21 } } };
      const P3 = g => S.trackPick({ market: 'Game decided by 3 or fewer', pick: 'Yes', confidence: 60 }, false, lr, g, []);
      const e4 = P3(lv(4, 'End 4th', 0, 0)), o10 = P3(lv(5, 'OT', 10, 0)), eOT = P3(lv(5, 'End OT', 0, 0));
      check('…NFL regular season level at "End 4th" is priced as at "OT 10:00" (one overtime, a level end of it a tie); level at "End OT" is settled — a tie, decided by 0', !!e4 && !!o10 && Math.abs(e4.p - o10.p) < 0.01 && eOT?.done === 'won', [e4 && e4.p, o10 && o10.p, eOT]);
    }
    { // the last check
      const nf9 = { id: 8, sport: 'nfl', seasonType: 'regularseason', status: 'inprogress', awayTeamId: 31, homeTeamId: 32, awayTeam: { key: 'NO', name: 'Saints' }, homeTeam: { key: 'ATL', name: 'Falcons' }, awayTeamScore: 14, homeTeamScore: 3, period: 3, periodName: '3rd', timeRemainingMinutes: 10, timeRemainingSeconds: 0 };
      const nr9 = { sport: 'nfl', label: 'NO @ ATL', names: nb.names, frac: 0.6, fracRaw: 0.6, live: { away: 7, home: 3 }, pred: { projected_points: { away: 27, home: 17 } } };
      const f9 = { ...nf9, status: 'final', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 31, homeTeamScore: 13 };
      const odd = ['Winning margin 2+ scores (incl. OT)', 'Game decided by 2+ possessions (incl. OT)', 'NO margin 6 or more (incl. OT)'].flatMap(m => [S.trackPick({ market: m, pick: 'Yes', confidence: 62 }, false, nr9, nf9, []), S.trackPick({ market: m, pick: 'Yes', confidence: 62 }, false, nr9, f9, [])]);
      const otq = S.trackPick({ market: 'Will the game go to overtime?', pick: 'Yes', confidence: 20 }, false, nr9, f9, []);
      check('…a margin question is never taken for "goes to overtime" ("2+ scores (incl. OT)", a side\'s margin incl. OT); the overtime question itself still is', !odd.some(r => r && /overtime/.test(r.txt)) && otq?.txt === 'no overtime', [odd.map(r => r && r.txt), otq]);
      const yes8 = S.trackPick({ market: 'Game decided by 8 or fewer', pick: 'Yes', confidence: 30 }, false, nr9, nf9, []), no8 = S.trackPick({ market: 'Game decided by 8 or fewer', pick: 'No', confidence: 70 }, false, nr9, nf9, []);
      const poss = [['Game decided by 8 or fewer (one-possession game)', 'Yes', yes8], ['Game decided by 8 or fewer', 'Yes (one-possession game)', yes8], ['Game decided by 8 or fewer (one-possession game, incl. OT)', 'Yes', yes8], ['Game decided by 8 or fewer', 'No (2+ possession game)', no8], ['Game decided by 8 or fewer', 'No (two-possession game)', no8]]
        .map(([m, pk, ref]) => [m, pk, ref, S.trackPick({ market: m, pick: pk, confidence: 60 }, false, nr9, nf9, [])]);
      const ball = S.trackPick({ market: 'Possession margin 2 or more', pick: 'Yes', confidence: 60, counts: 'other' }, false, nr9, f9, []), top = S.trackPick({ market: 'Time of possession margin 5 or more', pick: 'Yes', confidence: 60 }, false, nr9, f9, []);
      check('…"one-possession game" / "2+ possession game" is about the score (priced as the plain Yes / No); ball possession and time of possession margins stay out', !!yes8 && !!no8 && poss.every(([, , ref, r]) => r && Math.abs(r.p - ref.p) < 1e-9) && !(ball && ball.done) && !(top && top.done), [poss.map(([m, pk, , r]) => `${m} / ${pk}: ${r && r.txt}`), ball, top]);
    }
    const W = load(['whyNoTrack', 'trackPick'], { settings: { minConf: 60 } });
    const ot = { ...bg, awayTeamScore: 110, homeTeamScore: 110, period: 5, periodName: 'OT', timeRemainingMinutes: 4, timeRemainingSeconds: 0 }, lrec = { ...brec, frac: 0.03, fracRaw: 0.03 };
    const wOt = W.whyNoTrack({ market: 'Hits', pick: 'Over 0.5', confidence: 60 }, false, lrec, ot, []), wReg = W.whyNoTrack({ market: 'Hits', pick: 'Over 0.5', confidence: 60 }, false, lrec, { ...bg, period: 4, periodName: '4th', timeRemainingMinutes: 6, timeRemainingSeconds: 0 }, []);
    check('…a "can\'t read" note in overtime never blames an earlier moment (the tracker never checks it there); in regulation it still does', !/earlier moment/.test(wOt) && /earlier moment/.test(wReg), [wOt, wReg]);
    const wNull = W.whyNoTrack({ player: 'Brayden Point', market: 'Hits', line: '0.5', pick: 'under', confidence: 60, projection: null }, true, nrec0(), ng0(), []);
    check('…a projection of null or \'\' is "no projection" in the note', /no projection/.test(wNull), wNull);
    const wNullR = W.whyNoTrack({ player: 'Brayden Point', market: 'Hits', line: '0.5', pick: 'under', confidence: 60, projection: null, range_low: null, range_high: null }, true, nrec0(), ng0(), []), wEmptyR = W.whyNoTrack({ player: 'Brayden Point', market: 'Hits', line: '0.5', pick: 'under', confidence: 60, projection: '', range_low: '', range_high: '' }, true, nrec0(), ng0(), []);
    const wPromo = W.whyNoTrack({ player: 'Brayden Point', market: 'Hits', line: '0.5', pick: 'under', confidence: 60, projection: 1, alt_line: 'safer', promoted: true }, true, nrec0(), ng0(), []);
    check('…a null or \'\' range is no range in the note too; a promoted prop\'s note checks its safer line', /no projection/.test(wNullR) && /no projection/.test(wEmptyR) && /no line/.test(wPromo), [wNullR, wEmptyR, wPromo]);
  }
  // a prop with no projection
  const ng = { id: 1, sport: 'nhl', status: 'inprogress', awayTeamId: 5, homeTeamId: 6, awayTeam: { key: 'TBL', name: 'Lightning' }, homeTeam: { key: 'NYR', name: 'Rangers' }, awayTeamScore: 0, homeTeamScore: 0, period: 1, periodName: '1st', timeRemainingMinutes: 17, timeRemainingSeconds: 34 };
  const box = [{ playerId: 11, teamId: 5, player: { firstName: 'Brayden', lastName: 'Point', id: 11 }, statValues: sv({ pts: 0, goal: 0, sog: 0, hits: 0, blks: 0, toi: '2:26' }) }];
  const nrec = { sport: 'nhl', label: 'TBL @ NYR', names: { a: ['TBL', 'Lightning'], h: ['NYR', 'Rangers'] }, frac: 0.95, fracRaw: 0.95, live: { away: 0, home: 0 }, pred: { projected_points: { away: 3, home: 3 } } };
  const np = S.trackPick({ player: 'Brayden Point', market: 'Hits (own line)', line: '0.5', pick: 'under', confidence: 60 }, true, nrec, ng, box);
  const rg = S.trackPick({ player: 'Brayden Point', market: 'Hits (own line)', line: '0.5', pick: 'under', confidence: 60, range_low: 0, range_high: 2 }, true, nrec, ng, box);
  check('a prop with no projection: never "NaN%" — the middle of its range when it has one, else not priced', np === null && !!rg && Number.isFinite(rg.p) && !/NaN/.test(rg.txt), [np, rg && rg.txt]);
  const nr = S.trackPick({ player: 'Brayden Point', market: 'Hits (own line)', line: '0.5', pick: 'under', confidence: 60, projection: null, range_low: null, range_high: null }, true, nrec, ng, box);
  check('…a range of null is no range: not priced (never a projection of 0 and a sure Under)', nr === null, nr && [nr.p, nr.txt]);
  const sog = S.trackPick({ player: 'Brayden Point', market: 'Shots on Goal', line: '2.5', pick: 'over', confidence: 62 }, true, { ...nrec, frac: 0, fracRaw: 0 }, { ...ng, timeRemainingMinutes: 20, timeRemainingSeconds: 0 }, box);
  check('…a count prop with no projection is still priced from its confidence (as before 1.27.1), never "NaN%"', !!sog && Number.isFinite(sog.p) && !/NaN/.test(sog.txt), [sog && sog.p, sog && sog.txt]);
  // the notes say why
  const T = (market, pick, c) => ({ market, pick, confidence: c, reason: 'r', against: 'a' });
  const rec2 = { at: Date.now(), sport: 'nhl', kind: 'live', label: 'TBL @ NYR', names: nrec.names, bar: 60, frac: 0.8, fracRaw: 0.8, live: { away: 0, home: 0, period: '1st' },
    pred: { projected_points: { away: 3, home: 3 }, winner: { team: 'Rangers', win_probability: 55 }, period_points: [{ period: 'P1', away: 1, home: 1 }], team_stats: [], market_reads: [], team_picks: [], player_props: [{ player: 'Brayden Point', market: 'Hits (own line)', line: '0.5', pick: 'under', confidence: 62, projection: 0.4, reason: 'r', against: 'a' }] } };
  S.auditPred(rec2, { stats: { gameBoxScore: { periods: [], teamBoxScores: [] }, playerBoxScores: box }, extra: { pbp: { 1: {} } }, flow: {} }, ng);
  const it = Object.values(S.diag.items || {}).find(x => /Prop the live tracker can't read/.test(x.kind));
  check('a prop the tracker can\'t read says why — here the game shows an earlier moment than the reading was made at (Real\'s answers lagging each other)', !!it && /why: the game shows an earlier moment than the reading \(4% played, the reading at 20%\)/.test(JSON.stringify(it)), it && JSON.stringify(it).slice(0, 300));
  done();
})();
