// 1.45 — the user's report after 1.44 and the asks with it ("demon picks shouldnt change after it is first created", "animation doesnt
// show cause i have reduce animations on fix it where it works even with that enabled, when on live mode") and the TOR @ GEN screenshots
// ("i feel like something is wrong about this").
//   §1 the score at the end of a part read by the rows' place (partsScore): the report's "2nd Half Total Goals: Under 3.5 — simulated 93.7%,
//      the tracker 64.9%" (TOR @ GEN at 1-1 as the 2nd half began — Real's rows newest first); a window starting now; the simulation agrees
//   §2 a team number's pick fitted to the reading's own team numbers (fitTeamPicks): "TOR Cards (live line): Over 2.5 — simulated 54.7%,
//      the tracker 75.3%" (live 1-0, P1 35:00); what is left as written
//   §3 the Live view's tiles follow the game (TOR 1-2 GEN in the 75th still showed the 1-1 reading's "coin flip · leans TOR", "GEN +1.5 89%")
//   §4 the demon combo pinned once made: a Refresh, a later reading, the grading, ⚙'s filter, Copy legs, a game pinned when first shown
//   §5 motion under "reduce motion": the cards' slide, the flame, the spinners and the results notice run with it on
//   node tests/v145_unit.js          (V145_FILE=<an older copy of the script> runs the same checks on it)
const fs = require('fs');
const { load: load17, check, done } = require('./_script'), { nrLoad } = require('./_n1790'), load = nrLoad(load17); // (1.79.0 (R): the live line's "Needs N in 17m · 1.15× normal" read back in 1.70.12's words — tests/_n1790.js)

const T = 60;
const SRC = fs.readFileSync(process.env.V145_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function|const|let)\\s+${n}\\b`).test(SRC);
const WANT = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'sgpLoad', 'sgpDemon', 'sgpReplaced',
  'gradeSgp', 'onClick', 'sgpPinDemon', 'sgpDemonPinned', 'partsScore', 'scoreAt', 'fitTeamPicks', 'checkTeamStats', 'diagReport', 'CSS', 'NOTE_CSS', 'flipOk', 'sgpLegTxt', 'sgpTeaser', 'sgpComboRec', 'sgpCopyTxt', 'sgpSave'];
const NAMES = WANT.filter(has);
const mk = (store = { settings: { totalsHigh: false, minConf: T, learn: true } }, o = {}) => load(NAMES, store, { ...(process.env.V145_FILE ? { file: process.env.V145_FILE } : {}), ...o });
const S0 = mk();
const { FX, moment, build, lend, tp, ts } = require('./_sgp_fx')(S0, T);
const deep = x => JSON.parse(JSON.stringify(x));
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const tap = (X, act, data = {}) => X.onClick({ target: { closest: () => ({ dataset: { act, ...data }, closest: () => null, getAttribute: k => data[k] ?? null }) } });
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const fn = (X, n) => (typeof X[n] === 'function' ? X[n] : null);
const tilesOf = h => String(h).replace(/<div class="gtot">[\s\S]*?<\/div>/g, '').split('class="tile').slice(1).map(x => strip('<' + x.split('</div></div>')[0]));
// (1.63.5: the Live view's Spread and Total tiles in play list their lines — nested — read whole)
const tileOf = (h, k) => { const s = String(h), i = s.indexOf(`<div class="k">${k}</div>`); if (i < 0) return ''; const st = s.lastIndexOf('<div class="tile', i); let d = 0, j = st; const re = /<\/?div\b/g; re.lastIndex = st; let m; while ((m = re.exec(s))) { d += m[0] === '<div' ? 1 : -1; if (!d) { j = m.index + 6; break; } } return s.slice(st, j); };
const ladRows = h => [...String(h).matchAll(/<div class="lr( sf)?"><span class="ll">([^<]*)<\/span> <span class="g-[a-f]">(\d+)%<\/span>(?:<div class="lw">([^<]*)<\/div>)?<\/div>/g)].map(m => ({ line: m[2], p: +m[3], safe: !!m[1] }));

(async () => {
  // ── 1. the score at the end of a part, by the rows' place ──────────────────────────────────────────────────────────────────────
  {
    const X = mk(), ps = fn(X, 'partsScore');
    const newest = [{ label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 0 }, { label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }];
    check('partsScore: Real\'s rows newest first are read in their order (sequence) — the 1st half of TOR @ GEN is 1-1, not the 2nd half\'s 0-0', !!ps && JSON.stringify(ps(newest, 1, 'soccer')) === '[1,1]', ps && ps(newest, 1, 'soccer'));
    check('…a part Real hasn\'t filled in (null) is unknown — never the next row taken for it', !!ps && ps([{ label: '1st', sequence: 1, awayTeamScore: null, homeTeamScore: null }, { label: '2nd', sequence: 2, awayTeamScore: 1, homeTeamScore: 1 }], 1, 'soccer') === null);
    check('…baseball: "H" / "E" are no innings, a half not played is 0; NBA: the first three quarters added', !!ps && JSON.stringify(ps([{ label: '1', sequence: 1, awayTeamScore: 0, homeTeamScore: 1 }, { label: '2', sequence: 2, awayTeamScore: 2, homeTeamScore: 0 }, { label: '3', sequence: 3, awayTeamScore: 1, homeTeamScore: null }, { label: 'H', awayTeamScore: 7, homeTeamScore: 5 }, { label: 'E', awayTeamScore: 0, homeTeamScore: 1 }], 3, 'mlb')) === '[3,1]'
      && JSON.stringify(ps([1, 2, 3, 4].map(q => ({ label: `${q}`, sequence: q, awayTeamScore: 25 + q, homeTeamScore: 20 + q })), 3, 'nba')) === '[81,66]');
    // scoreAt with no reading's half score: the rows
    Object.assign(X.cur, { livePeriods: newest, preds: {} });
    check('scoreAt(½) with no half score kept on the reading: from the rows by their place → 1-1', JSON.stringify(X.scoreAt(0.5, 'soccer', { sport: 'soccer' })) === '[1,1]', X.scoreAt(0.5, 'soccer', { sport: 'soccer' }));
    X.cur.livePeriods = [{ label: '1st', sequence: 1, awayTeamScore: null, homeTeamScore: null }, { label: '2nd', sequence: 2, awayTeamScore: 1, homeTeamScore: 1 }];
    check('…with the 1st half\'s row empty: none (it used to take the 2nd half\'s row for it)', X.scoreAt(0.5, 'soccer', { sport: 'soccer' }) === null, X.scoreAt(0.5, 'soccer', { sport: 'soccer' }));

    // the report's pick: TOR @ GEN at 1-1, 45:00 of the 2nd half, "2nd Half Total Goals: Under 3.5"
    const cases = [['Real\'s rows newest first (1st 1-1, 2nd 0-0)', newest], ['no rows yet', []], ['the 1st half\'s row empty', [{ label: '1st', sequence: 1, awayTeamScore: null, homeTeamScore: null }, { label: '2nd', sequence: 2, awayTeamScore: null, homeTeamScore: null }]]];
    for (const [what, per] of cases) {
      const Y = mk(), f = FX.soccer(); f.team_picks.push(tp('2nd Half Total Goals', 'Under 3.5', 'game', 80));
      const m = moment(f, 0.5); m.game.awayTeamScore = 1; m.game.homeTeamScore = 1; m.rec.live.away = 1; m.rec.live.home = 1; m.per = per;
      const t = m.pred.team_picks.find(x => x.market === '2nd Half Total Goals'), ref = `T${m.pred.team_picks.indexOf(t) + 1}`;
      lend(Y, m); let st = null; try { st = Y.trackPick(t, false, m.rec, m.game, m.box); } catch (e) { st = { txt: String(e) }; }
      check(`the tracker at the 2nd half's first minute, ${what}: "0 so far, room for 3 more" (both goals came in the 1st half)`, !!st && /0 so far, room for 3 more/.test(st.txt || '') && st.p > 0.88, st && [st.p, st.txt]);
      const b = build(Y, m), leg = b.out.leg[ref];
      check(`…the combos' simulation agrees: the leg is kept (no "disagreed" — the report's 93.7% vs 64.9%), ${what}`, !!leg && b.out.ok.includes(ref) && !b.out.drop.guard, { leg, drop: b.out.drop });
    }
    // a start above the score now is no start: the score now is the window's start at its first minute
    { const Y = mk(), f = FX.soccer(); f.team_picks.push(tp('2nd Half Total Goals', 'Under 3.5', 'game', 80));
      const m = moment(f, 0.5); m.game.awayTeamScore = 1; m.game.homeTeamScore = 1; m.per = [{ label: '1st', sequence: 1, awayTeamScore: 2, homeTeamScore: 1 }];
      const t = m.pred.team_picks.find(x => x.market === '2nd Half Total Goals'); lend(Y, m); let st = null; try { st = Y.trackPick(t, false, m.rec, m.game, m.box); } catch { st = null; }
      check('…a 1st-half row above the score now (2-1 at 1-1) is set aside: the window starts at the score now', !!st && /0 so far/.test(st.txt || ''), st && st.txt); }
    // later in the 2nd half the rows still count: 1-1 at the half, 2-2 at 70' → 2 so far
    { const Y = mk(), f = FX.soccer(); f.team_picks.push(tp('2nd Half Total Goals', 'Under 3.5', 'game', 80));
      const m = moment(f, 0.25); m.game.awayTeamScore = 2; m.game.homeTeamScore = 2; m.per = [{ label: '2nd', sequence: 2, awayTeamScore: 1, homeTeamScore: 1 }, { label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }];
      const t = m.pred.team_picks.find(x => x.market === '2nd Half Total Goals'); lend(Y, m); let st = null; try { st = Y.trackPick(t, false, m.rec, m.game, m.box); } catch { st = null; }
      check('…in the 2nd half\'s middle (2-2, 1-1 at the break, rows newest first): "2 so far"', !!st && /2 so far/.test(st.txt || ''), st && st.txt); }
  }

  // ── 2. a team number's pick fitted to the reading's own team numbers ────────────────────────────────────────────────────────────
  {
    const mkF = () => { const f = FX.soccer(); f.team_stats.push({ stat: 'Cards', team: 'FUL', value: 2.8 }, { stat: 'Cards', team: 'TOT', value: 2.3 }); return f; };
    // pre-game: the pick said 3.4 cards for FUL, the reading's own team numbers 2.8
    { const X = mk(), f = mkF(); f.team_picks.push(ts('FUL Cards', 'Over 2.5', 'FUL', 'cards', 3.4, 75)); const m = moment(f); lend(X, m);
      const t = m.pred.team_picks.find(x => x.market === 'FUL Cards'), ch = fn(X, 'fitTeamPicks') ? X.fitTeamPicks(m.pred, m.rec.names, 'soccer') : null;
      check('pre-game: FUL Cards Over 2.5 projected 3.4 takes the reading\'s own 2.8 (proj_own keeps 3.4)', !!ch && ch.includes(t) && t.projection === 2.8 && t.proj_own === 3.4, { p: t.projection, own: t.proj_own });
      X.checkTeamStats(m.pred, T);
      // (1.84.18, R-011 of the remaster, his "Yes to all eight": the script no longer cuts Claude's number by the pick's own projection — it marks it)
      check('…and checkTeamStats leaves its 75% as Claude said it (2.8 cards support ~53%: marked beside the reading, never cut since 1.84.18)', t.confidence === 75 && t.against_own == null, { c: t.confidence, was: t.against_own }); }
    // in-game, the report's moment: 1-0, the 1st half's 36th minute, FUL with 2 cards already
    { const X = mk(), f = mkF(); f.team_picks.push(ts('FUL Cards', 'Over 2.5', 'FUL', 'cards', 3.4, 75)); const m = moment(f, 0.6);
      const t = m.pred.team_picks.find(x => x.market === 'FUL Cards'), ref = `T${m.pred.team_picks.indexOf(t) + 1}`;
      m.tb[0].statValues.push({ label: 'yellow', value: '2' }, { label: 'red', value: '0' }); m.tb[1].statValues.push({ label: 'yellow', value: '0' }, { label: 'red', value: '0' });
      t.at0 = 2; t.projection = 3.4; m.pred.team_stats.find(r => r.stat === 'Cards' && r.team === 'FUL').value = 2.8; lend(X, m);
      if (fn(X, 'fitTeamPicks')) X.fitTeamPicks(m.pred, m.rec.names, 'soccer'); X.checkTeamStats(m.pred, T);
      const b = build(X, m), rep = String(X.diagReport());
      check('in-game (1-0, 36\', 2 cards in): the pick takes 2.8 — the combos\' leg kept, no "A combo leg\'s numbers disagreed" (the report: simulated 54.7%, the tracker 75.3%)', t.projection === 2.8 && b.out.ok.includes(ref) && !b.out.drop.guard && !/disagreed with the tracker/.test(rep), { p: t.projection, drop: b.out.drop, note: (rep.match(/disagreed[^\n]*/) || [])[0] }); }
    // the game's total: both sides' rows added; what is left as written
    { const X = mk(), f = mkF();
      f.team_picks.push(ts('Total Cards', 'Over 4.5', 'game', 'cards', 6.0, 70), ts('1st Half FUL Cards', 'Over 1.5', 'FUL', 'cards', 2.0, 70), ts('Corner Handicap', 'FUL -1.5', 'FUL', 'corners', 1.2, 70),
        ts('FUL Cards', 'Yes', 'FUL', 'cards', 3.4, 70, { market: 'FUL 3+ Cards?' }), ts('Total Corners', 'Over 8.5', 'game', 'corners', 9.8, 70), ts('TOT Shots on Target', 'Over 3.5', 'TOT', 'shots on target', 4.2, 70));
      const m = moment(f); lend(X, m); if (fn(X, 'fitTeamPicks')) X.fitTeamPicks(m.pred, m.rec.names, 'soccer');
      const by = mkt => m.pred.team_picks.find(x => x.market === mkt);
      check('the game\'s total takes both sides\' rows added (2.8 + 2.3 = 5.1); corners 5.1 + 4.7 = 9.8 already agree — untouched', by('Total Cards').projection === 5.1 && by('Total Cards').proj_own === 6 && by('Total Corners').projection === 9.8 && by('Total Corners').proj_own === undefined, [by('Total Cards').projection, by('Total Corners').proj_own]);
      check('…left as written: a part of the game, a handicap, a yes / no, a number that already agrees (TOT shots on target 4.2)', by('1st Half FUL Cards').projection === 2 && by('Corner Handicap').projection === 1.2 && by('FUL 3+ Cards?').projection === 3.4 && by('TOT Shots on Target').proj_own === undefined,
        [by('1st Half FUL Cards').projection, by('Corner Handicap').projection, by('FUL 3+ Cards?').projection]); }
    { const X = mk(), f = mkF(); f.team_picks.push(ts('FUL Cards', 'Over 2.5', 'FUL', 'cards', 3.4, 75)); const m = moment(f, 0.6); const t = m.pred.team_picks.find(x => x.market === 'FUL Cards'); t.at0 = 3; t.projection = 3.4; m.pred.team_stats.find(r => r.stat === 'Cards' && r.team === 'FUL').value = 2.8; lend(X, m);
      if (fn(X, 'fitTeamPicks')) X.fitTeamPicks(m.pred, m.rec.names, 'soccer');
      check('…a row at or under what was already there (a rest-of-game number) leaves the pick as written', t.projection === 3.4 && t.proj_own === undefined, t.projection); }
  }

  // ── 3. the Live view's tiles follow the game ──────────────────────────────────────────────────────────────────────────────────
  {
    const X = mk(), f = FX.soccer(), m = moment(f, 0.5); m.game.awayTeamScore = 1; m.game.homeTeamScore = 1; m.rec.live.away = 1; m.rec.live.home = 1;
    const b = build(X, m), rec = { ...b.saved, kind: 'live', at: Date.now() - 400000, bar: T };
    const g = { ...m.game, id: 7, period: 2, periodName: '2nd Half', timeRemainingMinutes: 75, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 2, dateTime: new Date(Date.now() - 4800e3).toISOString() };
    const per = [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 1 }];
    Object.assign(X.cur, { sport: 'soccer', key: 'soccer:7', gameId: 7, game: g, gameAt: Date.now(), data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done', liveBox: m.box, liveTeamBox: m.tb, livePeriods: per, boxAt: Date.now() });
    X.view.tab = 'team'; X.view.lmode = null;
    const h = String(X.predHtml()), tl = tilesOf(h);
    const W = tl.find(x => /^Winner/.test(x)) || '', Sp = tl.find(x => /^Spread/.test(x)) || '', To = tl.find(x => /^Total/.test(x)) || '';
    check('Live view, TOT 1-2 in the 75th (the reading made at 1-1): the Winner tile is the outcome likeliest now — TOT, its chance "now" — and what the reading said under it', /^Winner TOT (\d+)% now read at 1-1: /.test(W) && +W.match(/TOT (\d+)%/)[1] >= 70 && !/coin flip/.test(W.split('read at')[0]), W);
    // (1.63.5 — the user: "i could've picked a over 0.5 early on and now its slowly going down": in play the Spread and Total tiles list their
    //  lines next to the score at their chance now, the line at the bar marked — ladSpread / ladTot — in place of their pick's chance now)
    const SpH = tileOf(h, 'Spread'), ToH = tileOf(h, 'Total');
    check('…the Spread and Total tiles list their lines at their chance now — TOT\'s side (the reading\'s TOT +1.5), the total from 3 so far', /^Spread TOT up 1 · /.test(strip(SpH)) && ladRows(SpH).length >= 1 && ladRows(SpH).every(r => /^TOT [+−]\d\.5$/.test(r.line)) && /^Total 3 so far · /.test(strip(ToH)) && ladRows(ToH).length >= 1, [strip(SpH), strip(ToH), Sp, To]);
    check('…no NaN / undefined', !odd(h));
    // a goal settles the Total: ✗ on its tile, no chance
    X.cur.game = { ...g, timeRemainingMinutes: 80, awayTeamScore: 2, homeTeamScore: 2 }; X.cur.livePeriods = [per[0], { ...per[1], awayTeamScore: 1, homeTeamScore: 1 }];
    const To2H = tileOf(String(X.predHtml()), 'Total'), To2 = strip(To2H);
    // (1.47: a pick that lost leaves its tile in the Live view, as it leaves the cards — the next line at the bar, else "nothing at your bar now")
    check('…a goal that settles it (2-2: Under 3.5 lost): no chance for it — never offered again (1.63.5: the lines from 4 so far)', /^Total 4 so far · /.test(To2) && !/Under 3\.5 \d+%/.test(To2) && ladRows(To2H).length >= 1 && !ladRows(To2H).some(r => /\b[0-3]\.5$/.test(r.line)), To2);
    // the reading's own cards: as read
    X.cur.game = g; X.cur.livePeriods = per; X.view.lmode = 'slot'; X.view.which = 'live';
    const tl2 = tilesOf(String(X.predHtml()));
    // (1.70.7 F5: the Winner tile under the bar leads with who wins and names the line at your bar as its second row — it was "Winner FUL or
//  Draw 66%" as the tile's big number)
    check('the reading\'s own cards (≡ → its button): the tiles as read — "FUL or Draw 66%" (the Winner tile\'s line at your bar), "TOT +1.5 84%", "Under 3.5 75%", no "now"', /^Winner coin flip leans FUL The line at your bar: FUL or Draw 66%$/.test(tl2.find(x => /^Winner/.test(x)) || '') && /^Spread TOT \+1\.5 84%$/.test(tl2.find(x => /^Spread/.test(x)) || '') && /^Total Under 3\.5 75%$/.test(tl2.find(x => /^Total/.test(x)) || ''), tl2);
    // before the game: as read
    const Y = mk(), mp = moment(FX.soccer()), bp = build(Y, mp), pre = { ...bp.saved, kind: 'pre', at: Date.now() - 400000, bar: T };
    Object.assign(Y.cur, { sport: 'soccer', key: 'soccer:7', gameId: 7, game: { id: 7, sport: 'soccer', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'FUL' }, homeTeam: { key: 'TOT' }, dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamScore: 0, homeTeamScore: 0 }, gameAt: Date.now(), data: pre, preds: { pre, live: null, half: null, live2: null }, phase: 'done' });
    Y.view.tab = 'team'; Y.view.lmode = null;
    const tl3 = tilesOf(String(Y.predHtml()));
    check('before the game: the tiles as read (no "now")', tl3.length >= 2 && tl3.every(x => !/ now /.test(` ${x} `)), tl3);
    // at the reading's own moment the Winner tile is what the reading said (anchored as the cards are — liveOf)
    { const Q = mk(), mq = moment(FX.nba(), 0.5), bq = build(Q, mq), rq = { ...bq.saved, kind: 'live', at: Date.now() - 300000, bar: T };
      rq.pred = { ...rq.pred, winner: { ...rq.pred.winner, win_probability: 66 } }; // (1.47: the plain winner shows at the winner's bar, 60%+ — under it the tile switches)
      Object.assign(Q.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game: mq.game, gameAt: Date.now(), data: rq, preds: { pre: null, live: rq, half: null, live2: null }, phase: 'done', liveBox: mq.box, liveTeamBox: mq.tb, livePeriods: mq.per, boxAt: Date.now() });
      Q.view.tab = 'team'; Q.view.lmode = null;
      const Wq = tilesOf(String(Q.predHtml())).find(x => /^Winner/.test(x)) || '';
      check('at the reading\'s own moment the Winner tile is the reading\'s own chance (BOS 55%), never the tracker\'s raw price', new RegExp(`^Winner BOS ${Math.round(rq.pred.winner.win_probability)}% now`).test(Wq), Wq); }
    // basketball: no draw — the side likeliest now
    const Z = mk(), mn = moment(FX.nba(), 0.5), bn = build(Z, mn), rn = { ...bn.saved, kind: 'live', at: Date.now() - 300000, bar: T };
    const gn = { ...mn.game, awayTeamScore: mn.game.awayTeamScore + 20, homeTeamScore: mn.game.homeTeamScore, period: 4, periodName: '4th', timeRemainingMinutes: 2, timeRemainingSeconds: 0 };
    Object.assign(Z.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game: gn, gameAt: Date.now(), data: rn, preds: { pre: null, live: rn, half: null, live2: null }, phase: 'done', liveBox: mn.box, liveTeamBox: mn.tb, livePeriods: mn.per, boxAt: Date.now() });
    Z.view.tab = 'team'; Z.view.lmode = null;
    const Wn = tilesOf(String(Z.predHtml())).find(x => /^Winner/.test(x)) || '';
    check('NBA, BOS up 20+ with 2 minutes left: the Winner tile "BOS 9x% now"', /^Winner BOS (9\d|100)% now read at /.test(Wn), Wn);
  }

  // ── 4. the demon combo pinned once made ─────────────────────────────────────────────────────────────────────────────────────────
  {
    const store = { settings: { totalsHigh: false, minConf: T, learn: true } }, clip = [], X = mk(store, { clipboard: t => clip.push(t) });
    const b1 = build(X, moment(FX.nba()), { at: 1700000000000 }), b2 = build(X, moment(FX.nba()), { at: 1700000600000, T: 70 });
    const P1 = { ...deep(b1.saved), kind: 'pre', bar: T, sport: 'nba' }, P2 = { ...deep(b2.saved), kind: 'pre', bar: T, sport: 'nba' };
    const D1 = P1.sgp.demon.find(x => x.y) || P1.sgp.demon[0], D2 = P2.sgp.demon.find(x => x.y) || P2.sgp.demon[0];
    check('(the two readings make different demons — the test\'s premise)', !!D1 && !!D2 && D1.id !== D2.id, [D1 && D1.id, D2 && D2.id]);
    const GAME = { id: 7, sport: 'nba', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'BOS' }, homeTeam: { id: 2, key: 'DAL', name: 'DAL' }, dateTime: new Date(Date.now() + 3 * 3600e3).toISOString(), awayTeamScore: 0, homeTeamScore: 0 };
    Object.assign(X.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game: GAME, gameAt: Date.now(), data: P1, preds: { pre: P1, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null, livePeriods: null, boxAt: Date.now() });
    // readingSteps after the save: sgpReplaced (none to replace) then sgpPinDemon
    if (fn(X, 'sgpPinDemon')) X.sgpPinDemon('nba:7', P1);
    const K = 'sgp:nba:7';
    check('the first demon a game\'s readings make is pinned in the game\'s store (dm: its reading\'s time and its demons)', !!store[K]?.dm && store[K].dm.at === P1.at && store[K].dm.list.map(x => x.id).join() === P1.sgp.demon.map(x => x.id).join(), store[K]?.dm);
    // a Refresh before the game: P2 saved over P1 in the pre slot
    X.sgpReplaced('nba:7', P1, P2); if (fn(X, 'sgpPinDemon')) X.sgpPinDemon('nba:7', P2);
    check('…a Refresh saved over it keeps the pin: a copy of the reading it was made with (fz) and the reading it goes on with (movedTo)', store[K]?.dm?.at === P1.at && store[K].dm.fz === P1.at && store[K].dm.movedTo === P2.at && !!store[K].fz?.[P1.at]?.pred, store[K]?.dm && { fz: store[K].dm.fz, movedTo: store[K].dm.movedTo });
    X.cur.data = P2; X.cur.preds.pre = P2; X.view.tab = 'sgp'; X.view.lmode = 'pre'; X.view.userTab = true;
    const h = String(X.predHtml()), card = h.split('<div class="best sgp').slice(1).find(x => x.includes('class="fire"')) || '';
    check('…the Combos tab still shows the first demon — its legs, its chance — never the Refresh\'s', card.includes(`data-id="${D1.id}"`) && !card.includes(D2.id) && new RegExp(`together <b class="g-[a-f]">${D1.c}%</b>`).test(card), (card.match(/data-id="([^"]+)"/) || [])[1]);
    check('…its legs named in the words of the reading it was made with', D1.legs.every(r0 => strip(card).includes(X.sgpLegTxt(P1, r0))), D1.legs.map(r0 => X.sgpLegTxt(P1, r0)));
    check('…marked as the pinned one (data-pin); Build from this offered only while its own reading is the game\'s (here a copy: none)', /data-pin="1"/.test(card) && !/data-act="sgpFrom"/.test(card) && !odd(card));
    const tz = strip(X.sgpTeaser(P2));
    check('…the teaser under Top picks is the same demon (its own "about 1 in N")', /Demon combo/.test(tz) && tz.includes(`${D1.size} legs · about 1 in ${Math.round(100 / D1.c)}`) && Math.round(100 / D1.c) !== Math.round(100 / D2.c), tz);
    tap(X, 'sgpCopy', { id: D1.id, pin: '1', w: 'sug' });
    check('Copy legs on the pinned demon copies its own legs (from the copy of its reading)', clip.length === 1 && clip[0] === X.sgpCopyTxt(D1, P1) && clip[0] !== X.sgpCopyTxt(D2, P2), clip[0] && clip[0].slice(0, 200));
    X.settings.sgpYes = false; const hAll = String(X.predHtml()); X.settings.sgpYes = true;
    const all = P1.sgp.demon[0];
    check('⚙ "as Kalshi\'s combos list them" off: the pinned reading\'s all-legs demon', hAll.includes(`data-id="${all.id}"`) && !hAll.includes(`data-id="${D2.id}"`), (hAll.match(/class="fire"[\s\S]*?data-id="([^"]+)"/) || [])[1]);
    // a later in-game reading's save changes nothing
    const L1 = { ...deep(b2.saved), kind: 'live', at: 1700005000000, sport: 'nba', sgp: { ...deep(b2.saved.sgp), demon: P2.sgp.demon.map(x => ({ ...x, id: 'd:other' })) } };
    const before = JSON.stringify(store[K]?.dm); if (fn(X, 'sgpPinDemon')) X.sgpPinDemon('nba:7', L1);
    check('a later reading\'s save leaves the pin as it was', !!store[K]?.dm && JSON.stringify(store[K].dm) === before);
    // the review: only the pinned demon is graded — with the reading it went on with, on its own legs
    const FIN = { ...GAME, status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 131, homeTeamScore: 104 };
    const STATS = { playerBoxScores: [], gameBoxScore: { periods: [['1st', 33, 26], ['2nd', 33, 27], ['3rd', 33, 25], ['4th', 32, 26]].map(([label, a, hh], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: hh })), teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': '18/40' }) }, { teamId: 2, statValues: sv({ '3fg': '11/35' }) }] } };
    const G = X.gradeSgp(P2, 'nba', FIN, STATS, false, [], 'nba:7'), dRows = (G?.rows || []).filter(z => z.w === 'demon');
    check('graded with the reading it went on with: the pinned demons (all legs and Yes-side), on their own legs in their own words — never the Refresh\'s own demon',
      dRows.length === P1.sgp.demon.length && dRows.every(z => P1.sgp.demon.some(x => x.id === z.id) && Array.isArray(z.txt) && z.txt.length === z.n) && !dRows.some(z => P2.sgp.demon.some(x => x.id === z.id)), dRows.map(z => [z.id, z.done, z.txt && z.txt[0]]));
    const G1 = X.gradeSgp(L1, 'nba', FIN, STATS, true, [], 'nba:7');
    check('…a later reading of the game grades no demon of its own', !(G1?.rows || []).some(z => z.w === 'demon'), (G1?.rows || []).filter(z => z.w === 'demon').map(z => z.id));
    // the fz copy stays while the pin needs it — through a save of something else in the store (the builder's ＋ on another reading)
    { const Xs = mk(store); Xs.cur.key = 'nba:7'; if (fn(Xs, 'sgpSave')) Xs.sgpSave(o => { o.open = null; }, K); }
    check('the copy the pin reads (fz) is kept through another save of the store', !!store[K]?.fz?.[P1.at]);
    // a game with no pin yet (readings made before 1.45): the kept reading's demon is pinned the first time it is shown
    const st2 = { settings: { totalsHigh: false, minConf: T, learn: true } }, Y = mk(st2);
    Object.assign(Y.cur, { sport: 'nba', key: 'nba:8', gameId: 8, game: { ...GAME, id: 8 }, gameAt: Date.now(), data: P1, preds: { pre: P1, live: null, half: null, live2: null }, phase: 'done' });
    Y.view.tab = 'sgp'; Y.view.lmode = 'pre'; Y.view.userTab = true; String(Y.predHtml());
    check('a game with no pin yet: the kept reading\'s demon is pinned the first time it is shown', st2['sgp:nba:8']?.dm?.at === P1.at, st2['sgp:nba:8']);
    // an in-game reading whose demon is failing never replaces the pinned one
    const LV = { ...deep(b1.saved), kind: 'live', at: 1700005000000, sport: 'nba', live: { away: 50, home: 60, period: '3rd', pnum: 3 }, sgp: { ...deep(b1.saved.sgp), demon: P2.sgp.demon.map(x => ({ ...x, id: 'd:newer' })) } };
    Object.assign(X.cur, { data: LV, preds: { pre: P2, live: LV, half: null, live2: null } });
    const hl = String(X.predHtml());
    check('…an in-game reading saved later: the Combos tab still shows the pinned demon, never "replaced by" for it', hl.includes(`data-id="${D1.id}"`) && !hl.includes('d:newer') && !/Demon combo[^<]*— [^<]*replaced by/.test(strip(hl)), (hl.match(/class="fire"[\s\S]*?data-id="([^"]+)"/) || [])[1]);
  }

  // ── 5. motion under "reduce motion" ─────────────────────────────────────────────────────────────────────────────────────────────
  {
    const X = mk();
    check('the panel\'s stylesheet stops nothing under "reduce motion" (the flame, the busy dot, the spinners run)', !/prefers-reduced-motion/.test(X.CSS) && /@keyframes flame/.test(X.CSS) && /animation: spin/.test(X.CSS));
    check('…nor the results notice\'s', !/prefers-reduced-motion/.test(X.NOTE_CSS) && /transition:opacity/.test(X.NOTE_CSS));
    check('…the cards\' slide (flipOk) asks only whether the browser can animate — never the system\'s "reduce motion"', !!X.flipOk && !/matchMedia|reduced/.test(String(X.flipOk)), String(X.flipOk).slice(0, 200));
    check('…and no "reduce motion" left anywhere in the script', !/prefers-reduced-motion/.test(SRC));
  }
  done();
})();
