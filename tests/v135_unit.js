// (the visual review of 1.95.0, its 10: no long dash in the panel's own words: "Live: now", "Final: actual", a comma or a full stop elsewhere)
// 1.35 — the live numbers (the user's list after 1.33: "for projections page make sure the live projection actually ends on the number when the
// game ends … i saw live projections still showing wrong projections even after the game had 2 seconds left or was finished" (13); "for live
// projections and time left , have that color coded" (15); "for the likely numbers have that live but dont make the range get wide all of a
// sudden it should already be well ranged just shrinking" (16); "when it is reading can it give a live estimated finishing time instead of
// saying usually 20-60 seconds" (8)). One section per ask. Fixtures are made up but shaped like Real's (NBA IND @ CLE as tests/v129_calm_unit.js).
// (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — the old tenths on every card clock were the defect; every clock is now Real's form: whole seconds, tenths in the last minute)
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const clsOf = (h, c) => (String(h).match(new RegExp(`class="${c}(?: (g-[abcdf]))?"`)) || [])[1] || '';
const attr = (h, a) => (String(h).match(new RegExp(` data-${a}="([^"]*)"`)) || [])[1];
const bandOfHtml = h => (String(h).match(/<span class="lbv">([^<]*)<\/span>/) || [])[1];

(async () => {
  const timers = [];
  const S = load(['tlCls', 'pjCls', 'refCls', 'lineScale', 'liveNumsHtml', 'bandHold', 'bandMem', 'bandOf', 'bandHtml', 'calmOf', 'bandKey', 'BAND_BACK',
    'trackPick', 'trackHtml', 'liveOf', 'tagBets', 'stampLive0', 'fracLeftRaw', 'projNumHtml', 'predHtml', 'endAct', 'endWatch', 'END_SOON_MS', 'END_BOX_MS',
    'rtEst', 'rtSave', 'rtLoad', 'rtUsual', 'rtModeOf', 'etaTxt', 'etaHtml', 'tmGo', 'RT_DEF', 'RT_KEEP', 'CSS', 'cur', 'view'],
  { settings: { minConf: 60 } }, { setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; } });

  // ── ask 15: the colours ──
  check('the time left by the share of its stretch still to play: half or more green, a quarter yellow, a tenth orange, the last tenth red',
    S.tlCls(1440, 2880) === 'g-a' && S.tlCls(1439, 2880) === 'g-c' && S.tlCls(720, 2880) === 'g-c' && S.tlCls(719, 2880) === 'g-d' && S.tlCls(288, 2880) === 'g-d' && S.tlCls(287, 2880) === 'g-f' && S.tlCls(0, 2880) === 'g-f',
    [1440, 1439, 720, 719, 288, 287, 0].map(x => S.tlCls(x, 2880)));
  check('…no colour without the stretch\'s length (baseball, a line with no clock)', S.tlCls(600, null) === '' && S.tlCls(600, 0) === '');
  check('the projection against its line, in the pick\'s direction, over the room normal from here: well past green, past lime / yellow, short orange, well short red',
    S.pjCls(25, 22.5, 'over', 2) === 'g-a' && S.pjCls(23.5, 22.5, 'over', 2) === 'g-b' && S.pjCls(22.8, 22.5, 'over', 2) === 'g-c' && S.pjCls(22, 22.5, 'over', 2) === 'g-d' && S.pjCls(20, 22.5, 'over', 2) === 'g-f',
    [25, 23.5, 22.8, 22, 20].map(x => S.pjCls(x, 22.5, 'over', 2)));
  check('…an Under the other way round (under its line is good)', S.pjCls(20, 22.5, 'under', 2) === 'g-a' && S.pjCls(25, 22.5, 'under', 2) === 'g-f' && S.pjCls(22.8, 22.5, 'under', 2) === 'g-d');
  check('…the room tightens it: the same 0.5 past the line is yellow with room 2, green with room 0.4 (the last seconds)', S.pjCls(23, 22.5, 'over', 2) === 'g-c' && S.pjCls(23, 22.5, 'over', 0.4) === 'g-a');
  check('…a number that isn\'t one: no colour, never "NaN"', S.pjCls(NaN, 22.5, 'over', 2) === '' && S.refCls(NaN, 4) === '' && S.refCls(4, null) === '');
  check('the Projections tab (no line): against the reading\'s own number — 8%+ ahead green, 2% lime, about the same none, behind orange / red',
    S.refCls(16.3, 15) === 'g-a' && S.refCls(15.4, 15) === 'g-b' && S.refCls(15.1, 15) === '' && S.refCls(14.6, 15) === 'g-d' && S.refCls(13, 15) === 'g-f',
    [16.3, 15.4, 15.1, 14.6, 13].map(x => S.refCls(x, 15)));
  check('…a small number is held to 2 units, so 0.1 against the reading\'s 0.2 steals is orange, not red; 1.6 → 2.0 threes green', S.refCls(0.1, 0.2) === 'g-d' && S.refCls(0.3, 0.2) === 'g-b' && S.refCls(2.0, 1.6) === 'g-a', [S.refCls(0.1, 0.2), S.refCls(0.3, 0.2), S.refCls(2.0, 1.6)]);
  check('the colours are the grade colours, and they fade between states', /\.lc\.g-a, \.lp\.g-a(, [^{,]+)* \{ ?color: ?var\(--ga\)/.test(S.CSS.replace(/\s+/g, ' ')) && /\.lc, \.lp \{ ?transition: ?color \.6s/.test(S.CSS.replace(/\s+/g, ' ')), (S.CSS.match(/\.lc[^}]*\}/g) || []).slice(0, 4));

  // the line as drawn: liveNumsHtml
  const nCount = { kind: 'count', have: 14, more: 9.5, secs: 1200, tot: 2880, leftTxt: '20 min', ticks: true, haveTxt: 'has 14', needTxt: 'needs 9 more', line: 22.5, dir: 'over', spread: { d: 'n', s: 3, f: 0.3 } };
  const h1 = String(S.liveNumsHtml(nCount));
  check('a live line carries its colours: the time left (1200 of 2880 s — yellow) and the projection (23.5 against 22.5 over)', clsOf(h1, 'lc') === 'g-c' && /^g-[abc]$/.test(clsOf(h1, 'lp')), { lc: clsOf(h1, 'lc'), lp: clsOf(h1, 'lp') });
  check('…and what the ticker colours from as the clock runs: the stretch\'s length, the line, its direction, its scale', attr(h1, 'o') === '2880' && attr(h1, 'l') === '22.5' && attr(h1, 'dr') === 'over' && +attr(h1, 'u') > 0, { o: attr(h1, 'o'), l: attr(h1, 'l'), dr: attr(h1, 'dr'), u: attr(h1, 'u') });
  check('…its words are 1.34\'s: no %, the colour is the only thing added', !/%/.test(txtOf(h1)) && /has 14, needs 9 more · 20:00 left · on track for 23\.5 · likely/.test(txtOf(h1)), txtOf(h1));
  const hNoLine = String(S.liveNumsHtml({ ...nCount, line: null, dir: null }));
  check('a line with nothing to hold the projection against: the time left coloured, the projection not', clsOf(hNoLine, 'lc') === 'g-c' && clsOf(hNoLine, 'lp') === '' && attr(hNoLine, 'l') === undefined);
  const hBase = String(S.liveNumsHtml({ ...nCount, secs: NaN, leftTxt: '~3.5 innings left' }));
  check('baseball (no clock): no time-left colour, the projection still coloured against its line', !/class="lc/.test(hBase) && /^g-/.test(clsOf(hBase, 'lp')) && /~3\.5 innings left/.test(txtOf(hBase)));
  const hMg = String(S.liveNumsHtml({ kind: 'margin', who: 'CLE', have: 5, more: 0.5, secs: 2022, tot: 2880, leftTxt: '~34 min', ticks: true, haveTxt: 'CLE up 5', needTxt: 'must win by 8+', line: 7.5, dir: 'over', spread: { d: 'n', s: 9, f: 0.3 } }));
  check('a margin: CLE +5.5 projected against "win by 8+" is short of it — orange or red; 2022 of 2880 s left — green', /^g-[df]$/.test(clsOf(hMg, 'lp')) && clsOf(hMg, 'lc') === 'g-a', { lp: clsOf(hMg, 'lp'), lc: clsOf(hMg, 'lc') });

  // the tracker's own lines (the calm unit's NBA game): every open line with a clock has its colours
  const T = (market, pick, confidence, team = 'game', counts = 'score', more = {}) => ({ market, pick, confidence, team, counts, reason: 'r', against: 'a', ...more });
  const nbaNames = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
  const Gm = (a, h, per, min, sec, more = {}) => ({ id: 77, sport: 'nba', status: 'inprogress', period: per, periodName: ['', '1st', '2nd', '3rd', '4th'][per] || 'OT', timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, ...more });
  const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
  const nbaBox = pts => [pl(1, 'Pascal', 'Siakam', { min: 20, pts, reb: 3, '3fg': '2/4' }), pl(2, 'Jarrett', 'Allen', { min: 18, pts: 10, reb: 7 })];
  const picks = [T('Spread', 'CLE -7.5', 66, 'CLE'), T('Total Points', 'Over 220.5', 62), T('CLE Rebounds', 'Over 45.5', 62, 'CLE', 'rebounds', { projection: 47 }), T('1st Half Total Points', 'Over 110.5', 62)];
  const props = [{ player: 'Pascal Siakam', market: 'Points', line: '22.5', pick: 'over', projection: 24, confidence: 64, range_low: 16, range_high: 32, reason: 'r', at0: 11 }];
  function setNba(game = Gm(28, 33, 2, 9, 42), box = nbaBox(14), at = Date.now()) {
    const S0 = Gm(22, 33, 2, 10, 32);
    const rec = { at, kind: 'live', sport: 'nba', names: nbaNames, label: 'IND @ CLE', frac: +S.fracLeftRaw(S0, 'nba').toFixed(3), fracRaw: +S.fracLeftRaw(S0, 'nba').toFixed(4), live: { away: 22, home: 33, period: '2nd', pnum: 2 },
      pred: { projected_points: { away: 104, home: 118 }, period_points: [{ part: 'H1', away: 50, home: 58 }], team_picks: picks.map(x => ({ ...x })), player_props: props.map(x => ({ ...x })) } };
    Object.assign(S.cur, { sport: 'nba', key: 'nba:77', liveBox: nbaBox(11), livePeriods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }], liveTeamBox: null, data: rec, preds: { pre: null, live: rec, half: null, live2: null } });
    S.tagBets(rec.pred, nbaNames, 'nba'); S.stampLive0(rec.pred, rec, S0, nbaBox(11));
    Object.assign(S.cur, { game, gameAt: Date.now(), liveBox: box, liveTeamBox: [{ teamId: 1, statValues: sv({ reb: 15 }) }, { teamId: 2, statValues: sv({ reb: 20 }) }] });
    return rec;
  }
  { const rec = setNba(), lines = [...rec.pred.team_picks.map(t => [t, false]), ...rec.pred.player_props.map(t => [t, true])].map(([t, isProp]) => String(S.trackHtml(t, isProp, rec)));
    const open = lines.filter(h => /class="lt"/.test(h));
    check('every open line of the tracker\'s with a clock: the time left and the projection coloured, with what the ticker needs', open.length >= 4 && open.every(h => /^g-/.test(clsOf(h, 'lc')) && attr(h, 'o') && /^g-/.test(clsOf(h, 'lp')) && attr(h, 'l') && attr(h, 'u')), open.map(h => [clsOf(h, 'lc'), clsOf(h, 'lp'), attr(h, 'o'), attr(h, 'l')]));
    const half = open.find(h => /data-l="110\.5"/.test(h)), whole = open.find(h => /data-l="220\.5"/.test(h));
    check('…the time left is coloured by the pick\'s own stretch: the 1st-half total\'s 9:42 of its 24 minutes, the game total\'s 33:42 of its 48', !!half && !!whole && +attr(half, 'o') === 1440 && +attr(whole, 'o') === 2880 && clsOf(half, 'lc') === S.tlCls(582, 1440) && clsOf(whole, 'lc') === S.tlCls(2022, 2880), { half: half && [attr(half, 'o'), clsOf(half, 'lc')], whole: whole && [attr(whole, 'o'), clsOf(whole, 'lc')] });
    check('…no % anywhere in them, no NaN', open.every(h => !/%|NaN|undefined/.test(txtOf(h)) && !/data-[a-z]+="(NaN|undefined)"/.test(h))); }

  // the Projections tab's cells: against the reading's own number
  { const a = String(S.projNumHtml(8, 8.6, 600, true, 1, false, 15)), b = String(S.projNumHtml(8, 5, 600, true, 1, false, 15)), c = String(S.projNumHtml(8, 7, 600, true, 1, false, 15)), d = String(S.projNumHtml(8, 7, 600, true, 1, false));
    check('the Projections tab: "8 › 16.6" against the reading\'s 15 is green, 13.0 red, 15.0 plain — and the ticker keeps the reading\'s number (data-r)', clsOf(a, 'lp') === 'g-a' && clsOf(b, 'lp') === 'g-f' && clsOf(c, 'lp') === '' && attr(a, 'r') === '15' && attr(c, 'r') === '15', [clsOf(a, 'lp'), clsOf(b, 'lp'), clsOf(c, 'lp'), attr(a, 'r')]);
    check('…a cell with no number of the reading\'s to hold it to: as 1.34', clsOf(d, 'lp') === '' && attr(d, 'r') === undefined && d === '<span class="lt" data-s="600" data-h="8" data-m="7" data-t="1" data-d="1"><b class="lp">15.0</b></span>', d); }

  // ── ask 16: the likely range never widens all of a sudden ──
  S.bandMem.clear();
  const nb = (s, more = {}) => ({ kind: 'count', have: 14, more: 9.5, secs: 1500, spread: { d: 'n', s, f: 0.3 }, ...more });
  { const b1 = S.bandHold('k1', nb(3), S.bandOf(nb(3), 1), 23.5, 1500), b2 = S.bandHold('k1', nb(6), S.bandOf(nb(6), 1), 23.5, 1490), w = b => b[1] - b[0];
    check('a range worked out wider than the one shown a moment ago (a new box, a new reading\'s spread) is drawn at the width shown, around the projection', w(b2) <= w(b1) + 1e-9 && b2[0] <= 23.5 && b2[1] >= 23.5 && w(S.bandOf(nb(6), 1)) > w(b1) + 1, { b1, b2, raw: S.bandOf(nb(6), 1) });
    const b3 = S.bandHold('k1', nb(2), S.bandOf(nb(2), 1), 23.5, 1480);
    check('…a narrower one is drawn as it is (the range only shrinks)', JSON.stringify(b3) === JSON.stringify(S.bandOf(nb(2), 1)), { b3, raw: S.bandOf(nb(2), 1) });
    const b4 = S.bandHold('k1', nb(6), S.bandOf(nb(6), 1), 23.5, 1480 + S.BAND_BACK + 60);
    check(`…but a clock put back by more than ${S.BAND_BACK} s (an earlier moment drawn again, time put back) draws its own range`, JSON.stringify(b4) === JSON.stringify(S.bandOf(nb(6), 1)), { b4 });
    const b5 = S.bandHold('k2', nb(6), S.bandOf(nb(6), 1), 23.5, 1500);
    check('…each line has its own memory (another pick, another reading)', JSON.stringify(b5) === JSON.stringify(S.bandOf(nb(6), 1))); }
  { // a count counted a lump at a time (hockey's minors of 2): the held range stays on what it has + whole lumps
    const pim = (lam, have = 6) => ({ kind: 'count', have, more: lam * 2, secs: 1200, spread: { d: 'p', l: lam, q: 2 } });
    S.bandHold('pim', pim(1.5), S.bandOf(pim(1.5), 1), 9, 1200);
    const wide = S.bandOf(pim(3), 1), held = S.bandHold('pim', pim(3), wide, 12, 1190);
    check('penalty minutes held to their width stay on their grid (6 + 2s) and never under what they have', held[1] - held[0] <= (S.bandOf(pim(1.5), 1)[1] - S.bandOf(pim(1.5), 1)[0]) && (held[0] - 6) % 2 === 0 && (held[1] - 6) % 2 === 0 && held[0] >= 6, { before: S.bandOf(pim(1.5), 1), wide, held }); }
  { const c = { kind: 'count', have: 20, more: 1, secs: 300, spread: { d: 'n', s: 3, f: 0.3 } };
    S.bandHold('floor', c, [20, 22], 21, 300); const h = S.bandHold('floor', c, [17, 25], 21, 290);
    check('a count\'s held range never goes under what it has', h[0] >= 20 && h[1] - h[0] <= 2 + 1e-9, h); }
  { const rec = setNba(), t = rec.pred.team_picks[1], st = S.liveOf(t, false, rec);
    check('liveOf hands each line its memory key — the game, the reading, the pick as shown', !!st?.nums?.bk && st.nums.bk === S.bandKey(t, false, rec) && st.nums.bk.includes('nba:77') && st.nums.bk.includes(String(rec.at)), st?.nums?.bk);
    const h = String(S.trackHtml(t, false, rec, st));
    check('…and the gauge carries it, so the band between redraws is held by the same memory (data-bk)', attr(h, 'bk') === st.nums.bk.replace(/&/g, '&amp;').replace(/"/g, '&quot;') || attr(h, 'bk') === st.nums.bk, attr(h, 'bk')); }
  { // a whole live line, drawn again a few seconds later with a wider spread (a box that came back with more): the words keep the width
    S.bandMem.clear();
    const rec = setNba(Gm(28, 33, 2, 9, 42)), t = rec.pred.team_picks[1];
    const h1 = String(S.trackHtml(t, false, rec, S.liveOf(t, false, rec))), w1 = bandOfHtml(h1);
    S.cur.game = Gm(28, 33, 2, 9, 40); const st2 = S.liveOf(t, false, rec);
    st2.nums.spread = { ...st2.nums.spread, s: st2.nums.spread.s * 1.6 };
    const h2 = String(S.trackHtml(t, false, rec, st2)), w2 = bandOfHtml(h2);
    const width = s => { const m = /(-?\d+)–(-?\d+)/.exec(s || ''); return m ? +m[2] - +m[1] : NaN; };
    check('a live line drawn again two seconds later with a 60% wider spread: "likely …" keeps its width (never wider all of a sudden)', !!w1 && !!w2 && width(w2) <= width(w1), { w1, w2 }); }

  // ── ask 13: the end of the game, at once ──
  check('the end\'s actions: regulation run out with a winner after play → one box read; the final after anything but the final → the wrap-up; nothing else',
    S.endAct('', 'reg') === 'box' && S.endAct('', 'final') === 'wrap' && S.endAct('reg', 'final') === 'wrap' && S.endAct('other', 'final') === 'wrap' && S.endAct('final', 'final') === null && S.endAct(null, 'final') === null && S.endAct('reg', 'reg') === null && S.endAct('other', 'reg') === null && S.endAct('', '') === null);
  { timers.length = 0;
    const set = g => { S.cur.game = g; S.endWatch(); };
    Object.assign(S.cur, { key: 'nba:77', watch: { id: 77, sport: 'nba' } });
    set(Gm(100, 104, 4, 0, 30));
    check('a game first seen in play: nothing scheduled (run() reads it as it is)', timers.length === 0);
    set(Gm(100, 104, 4, 0, 2)); check('…two seconds left: still nothing', timers.length === 0);
    set(Gm(100, 104, 4, 0, 0, { periodName: 'End 4th' }));
    check('regulation\'s clock out with a winner ("End 4th" — Real keeps it in progress for a minute): one box read brought forward, ~3 s later', timers.length === 1 && timers[0].ms === S.END_BOX_MS && S.END_BOX_MS <= 5000, timers.map(x => x.ms));
    set(Gm(100, 104, 4, 0, 0, { periodName: 'End 4th' })); check('…seen again: no second one', timers.length === 1);
    set(Gm(100, 104, 4, 0, 0, { status: 'closed', isClosed: true, periodName: 'Final' }));
    check('the final: the live check\'s wrap-up (Real\'s final box) ~2 s later', timers.length === 2 && timers[1].ms === S.END_SOON_MS && S.END_SOON_MS <= 3000, timers.map(x => x.ms));
    set(Gm(100, 104, 4, 0, 0, { status: 'closed', isClosed: true, periodName: 'Final' })); check('…once', timers.length === 2);
    timers.length = 0; Object.assign(S.cur, { key: 'nba:78', watch: { id: 78, sport: 'nba' } });
    set(Gm(100, 104, 4, 0, 0, { id: 78, status: 'closed', isClosed: true, periodName: 'Final' }));
    check('a game opened after its final: nothing (run()\'s ended branch reads its final box)', timers.length === 0);
    timers.length = 0; Object.assign(S.cur, { key: 'nba:79', watch: { id: 79, sport: 'nba' } });
    set(Gm(100, 100, 4, 0, 5, { id: 79 })); set(Gm(100, 100, 4, 0, 0, { id: 79, periodName: 'End 4th' }));
    check('level at "End 4th" (overtime next): no box read for an end that isn\'t one', timers.length === 0);
    timers.length = 0; Object.assign(S.cur, { key: 'tennis:5', watch: { id: 5, sport: 'tennis' } });
    set({ id: 5, sport: 'tennis', status: 'inprogress' }); set({ id: 5, sport: 'tennis', status: 'closed', isClosed: true });
    check('one-on-one sports: nothing (no live projections there)', timers.length === 0); }
  { // the Projections tab after the final, before Real's final box: the last live box's numbers as the final, said so
    const pred = { summary: 's', winner: { team: 'CLE', win_probability: 58 }, projected_points: { away: 110, home: 112 }, period_points: [{ period: 'Q1', away: 27, home: 28 }, { period: 'Q2', away: 28, home: 28 }, { period: 'Q3', away: 27, home: 28 }, { period: 'Q4', away: 28, home: 28 }],
      team_stats: [{ team: 'IND', stat: 'Rebounds', value: 42 }, { team: 'CLE', stat: 'Rebounds', value: 46 }], market_reads: [], team_picks: [], player_props: [],
      player_projections: [{ player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'PTS', value: 24, low: 16, high: 32 }] }], statOrder: ['PTS'], statLines: [] };
    const rec = { at: Date.now() - 9000e3, kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: nbaNames, bar: 60, fracRaw: 1, pred };
    const fin = Gm(108, 113, 4, 0, 0, { status: 'closed', isClosed: true, periodName: 'Final' });
    const per = [{ label: '1st', awayTeamScore: 25, homeTeamScore: 30 }, { label: '2nd', awayTeamScore: 30, homeTeamScore: 24 }, { label: '3rd', awayTeamScore: 25, homeTeamScore: 24 }, { label: '4th', awayTeamScore: 28, homeTeamScore: 35 }];
    Object.assign(S.cur, { sport: 'nba', key: 'nba:77', gameId: 77, watch: { id: 77, sport: 'nba' }, game: fin, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', livePeriods: per,
      liveTeamBox: [{ teamId: 1, statValues: sv({ reb: 41, pts: 108 }) }, { teamId: 2, statValues: sv({ reb: 47, pts: 113 }) }], liveBox: [pl(1, 'Pascal', 'Siakam', { pts: 27, reb: 6 })], liveInjuries: null, finalBox: null, boxAt: Date.now() - 20e3 });
    S.view.tab = 'players';
    const h = String(S.predHtml());
    check('after the final, before Real\'s final box is read: the tab shows the last live box as the final numbers (the score 108 beside the reading\'s 110, Siakam\'s 27 with his 24 in its title), said so — not the reading\'s numbers again', /Final: actual \(projected\), from Real's last live box · its final box is read in a moment/.test(h) && /<b>108<\/b> <span class="dim">\(110\)<\/span>/.test(h) && /<td title="projected 24[^"]*"><b>27<\/b><\/td>/.test(h), txtOf(h).slice(0, 400));
    check('…nothing ticks after the final', !/class="lt"/.test(h));
    S.cur.finalBox = 'nba:77'; const h2 = String(S.predHtml());
    check('…once Real\'s final box is in: "Final: actual (projected)"', /Final: actual \(projected\)<\/div>/.test(h2) && !/from Real's last live box/.test(h2));
    // the last seconds: the projection of the part being played runs down to what the box has
    Object.assign(S.cur, { game: Gm(105, 110, 4, 0, 2), finalBox: null, livePeriods: per.map((x, i) => (i === 3 ? { ...x, awayTeamScore: 25, homeTeamScore: 32 } : x)), boxAt: Date.now() });
    const h3 = String(S.predHtml()), lt = [...h3.matchAll(/<span class="lt" data-s="([^"]+)" data-h="([^"]+)" data-m="([^"]+)"/g)].map(m => ({ s: +m[1], h: +m[2], m: +m[3] }));
    check('two seconds left: every running number ends on what Real has when its clock does (what\'s still to come scales to 0 with the time left)', lt.length > 0 && lt.every(x => x.s <= 2 && Number.isFinite(x.h) && x.m >= 0 && x.m < 1), lt.slice(0, 6)); }

  // ── ask 8: the estimated finishing time ──
  { const store = {}; const now = 1.7e12;
    const tm = { start: now, cur: null, at: {}, skip: {}, pausedMs: 0 };
    S.tmGo(tm, 'real'); tm.at.real[0] = now;
    const e0 = S.rtEst(tm, 'std', now, { v: 1, s: {} });
    check('a standard pre-game reading with nothing timed yet: the defaults — Real\'s data, Claude\'s reading, the picks (no check step)', !!e0 && e0.left === S.RT_DEF.std.real + S.RT_DEF.std.read + S.RT_DEF.std.picks && !e0.over, e0);
    const e1 = S.rtEst(tm, 'std', now + 5000, { v: 1, s: {} });
    check('…5 s into Real\'s data, 5 s less', e1.left === e0.left - 5000 && e1.at === now + 5000 + e1.left);
    const R = { v: 1, s: { 'std:real': [8000, 9000, 10000], 'std:read': [40000, 50000, 60000, 70000], 'std:picks': [20000, 25000] } };
    const e2 = S.rtEst(tm, 'std', now, R);
    check('…with times kept: the median of the last ones (three at least, else the default): 9 s + 60 s + the picks\' default', e2.left === 9000 + 60000 + S.RT_DEF.std.picks, e2);
    const e3 = S.rtEst(tm, 'std', now + 20000, R);
    check('…a stage running past its usual time counts a little more of itself (15%, 3 s at least) and the stages still to come', e3.left === Math.max(3000, 9000 * 0.15) + 60000 + S.RT_DEF.std.picks && !e3.over, e3);
    const tmD = { start: now, cur: null, at: {}, skip: {}, pausedMs: 0 }; S.tmGo(tmD, 'read'); tmD.at.read[0] = now;
    const eD = S.rtEst(tmD, 'deep', now, { v: 1, s: {} }); S.tmGo(tmD, 'check', { skip: true }); const eD2 = S.rtEst(tmD, 'deep', now, { v: 1, s: {} });
    check('a deep reading counts its check step — and not once it is skipped (the numbers already agree)', eD.left === S.RT_DEF.deep.read + S.RT_DEF.deep.check + S.RT_DEF.deep.picks && eD2.left === eD.left - S.RT_DEF.deep.check, [eD.left, eD2.left]);
    const tmP = { start: now, cur: null, at: {}, skip: {}, pausedMs: 0 }; S.tmGo(tmP, 'picks'); tmP.at.picks[0] = now;
    const eP = S.rtEst(tmP, 'std', now + 60000, { v: 1, s: {} });
    check('the last stage past its usual time: "finishing — a little longer than usual"', eP.over && S.etaTxt(eP) === 'finishing — a little longer than usual', eP);
    check('the words: "about 1:09 left · ready ~3:41 PM" — minutes and seconds, a clock time; "paused" while paused; never a %', /^about 1:09 left · ready ~\d{1,2}:\d\d/.test(S.etaTxt({ left: 68500, at: now + 68500 })) && S.etaTxt({ left: 5000, at: now }, true) === 'paused' && !/%/.test(S.etaTxt(e2)), S.etaTxt({ left: 68500, at: now + 68500 }));
    check('the reading\'s kind: deep, in-game, else a standard pre-game one', S.rtModeOf({ deep: true }, 'pre') === 'deep' && S.rtModeOf({}, 'live') === 'live' && S.rtModeOf({}, 'half') === 'live' && S.rtModeOf(null, 'pre') === 'std');
    // rtSave: a reading done keeps each stage's time (the last RT_KEEP), never one paused
    const tmS = { start: now, cur: null, at: { real: [now - 70000, now - 60000], read: [now - 60000, now - 20000] }, skip: {}, pausedMs: 0 }; tmS.cur = 'picks'; tmS.at.picks = [now - 20000, 0];
    S.rtSave(tmS, 'std');
    const L1 = S.rtLoad();
    check('a reading done keeps how long each stage took, for its kind (durations only)', JSON.stringify(L1.s['std:real']) === '[10000]' && JSON.stringify(L1.s['std:read']) === '[40000]' && L1.s['std:picks'].length === 1 && L1.s['std:picks'][0] > 0 && Object.keys(L1.s).every(k => /^(std|live|deep):(real|read|check|picks)$/.test(k)), L1);
    for (let i = 0; i < S.RT_KEEP + 5; i++) S.rtSave({ start: now, cur: 'real', at: { real: [now - 1000 - i, now] }, skip: {} }, 'live');
    S.rtSave({ start: now, cur: 'real', at: { real: [now - 999999, now] }, skip: {}, paused: true }, 'live');
    const L2 = S.rtLoad();
    check(`…the last ${S.RT_KEEP} of each, and nothing from a reading that was paused (or that ran into a retry)`, L2.s['live:real'].length === S.RT_KEEP && !L2.s['live:real'].includes(999999), L2.s['live:real'].length);
    // etaHtml: the countdown of a run, as a span the once-a-second tick rewrites
    const run = { key: 'nba:77', plan: {}, kind: 'pre', tm: { ...tm, at: { real: [Date.now(), 0] }, cur: 'real' } };
    const eh = String(S.etaHtml(run));
    check('the working line\'s countdown: a span the once-a-second tick rewrites ([data-eta]), "about M:SS left · ready ~…"', /^<span data-eta="nba:77">about \d+:\d\d left · ready ~[^<]+<\/span>$/.test(eh) && S.etaHtml({ key: 'x' }) === '', eh); }
  done();
})();
