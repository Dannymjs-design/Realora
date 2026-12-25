// 1.69.0 (h2) — the props, the cards and the combos, from the watches of EIU @ DEP and DSU @ WIS (women's college) through the panel:
//   1 (D1)  the blowout's words said twice on a women's prop card: the badge, and "a blowout: her minutes trimmed" in the line beside it
//   2 (D2)  the badge "WIS up 31 · the starters sit" on a player Real has on the floor
//   3 (D4)  a demon card in play: "the regular line Over 16.5 is 88%" — the chance as read, said as now
//   4 (D7)  "Pts + Reb + Ast" and "Points + Rebounds + Assists" under two group headings; the find chips "Pts Reb Ast" without the "+"
//   5 (D8)  "Props (11)" beside the switch's "Main lines 2 · Alt lines only 38": two populations
//   6       Combos: "No combo of this reading's legs reaches your bar" with combos at your bar under Alt lines, and no count on the switch
//   7 (W 4) the Combos tab kept on an earlier reading with demon lines only, while a later one had a list
//   8 (W 8) a panel line the user was shown gone after a score update replaced its reading
// Display and settling only: no request, no Claude call, nothing new to Claude, the review or the learners. Made-up games in Real's shapes.
//   node tests/v169h2_unit.js   (RP_FILE=<another copy of the script> runs it on that copy: on 1.69.0 before (h2) every check but the
//   "(guard)" ones fails; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const badgeOf = h => (String(h).match(/<span class="badge2 newsb(?: hard)? pfb">([^<]*)<\/span>/) || [])[1] || '';
const deep = x => JSON.parse(JSON.stringify(x));

// ── 1. the blowout's words, his or hers, wherever they stand in the note ──
{
  const S = load(['pmTxtHtml', 'liveNumsHtml', 'cur']);
  const pm = { chip: '31 min · 2 fouls', b: { k: 'blow', txt: 'WIS up 31 · the starters sit' } };
  const notes = ['on the floor (5:00 played) · a blowout: her minutes trimmed', 'a blowout: her minutes trimmed', 'a blowout: his minutes trimmed · as Real\'s box had it 2 min ago', 'on the floor (5:00 played) · a blowout: the starters sit'];
  T('1. a women\'s prop card\'s line (liveNumsHtml) never says the blowout again beside the badge — "her minutes trimmed", and after "on the floor (…) · "', () => {
    const outs = notes.map(note => txt(S.liveNumsHtml({ have: 12, more: 4, haveTxt: 'has 12', needTxt: 'needs 4 more', note, kind: 'count', line: '15.5', dir: 'over' }, pm)));
    return [outs.every(o => !/a blowout:/.test(o)) && /on the floor/.test(outs[0]) && /as Real's box had it 2 min ago/.test(outs[2]), outs];
  });
  T('…nor its words for a line the tracker has no numbers for (pmTxtHtml), "her" or after the floor\'s words', () => {
    const o = ['has 12 · on the floor (5:00 played) · a blowout: her minutes trimmed', 'has 12 · a blowout: her minutes trimmed · as read'].map(s => txt(S.pmTxtHtml(s, pm)));
    return [o.every(x => !/a blowout:/.test(x)) && /on the floor/.test(o[0]) && /as read$/.test(o[1]), o];
  });
  T('(guard) with no blowout badge the note keeps its words', () => { const o = txt(S.liveNumsHtml({ have: 12, more: 4, haveTxt: 'has 12', needTxt: 'needs 4 more', note: 'a blowout: her minutes trimmed', kind: 'count', line: '15.5', dir: 'over' }, { chip: '20 min', b: null })); return [/a blowout: her minutes trimmed/.test(o), o]; });
}

// ── 2. the badge for a player on the floor ──
{
  const S = load(['trackHtml', 'tagBets', 'cur'], { settings: { minConf: 60 } });
  const names = { a: ['AAA', 'Aston', 'Aces'], h: ['HHH', 'Harbor', 'Hawks'] }, N = Date.parse('2026-12-17T02:00:00Z');
  const G = (per, mm, ss, a, h) => ({ id: 77, sport: 'nba', status: 'inprogress', period: per, periodName: ['', '1st', '2nd', '3rd', '4th'][per], timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'AAA', name: 'Aces' }, homeTeam: { key: 'HHH', name: 'Hawks' } });
  const row = (pid, tid, first, last, min, st, on) => ({ sport: 'nba', gameStatus: 'inprogress', teamId: tid, team: { key: tid === 1 ? 'AAA' : 'HHH' }, playerId: pid, player: { id: pid, firstName: first, lastName: last }, started: st ? 1 : 0, minutes: min, seconds: 0, didNotPlay: false, onCourtAt: new Date(on ? N : N - 300000).toISOString(), statValues: sv({ min, pts: 12, reb: 3, pf: 2 }) });
  const box = onStar => [row(130, 1, 'Ann', 'Stone', 28, true, onStar), ...[131, 132, 133, 134].map((p, i) => row(p, 1, 'A' + i, 'Side' + i, 24, i < 4, true)), row(135, 1, 'Bn', 'Ch', 8, false, !onStar),
    ...[231, 232, 233, 234, 235].map((p, i) => row(p, 2, 'H' + i, 'Home' + i, 24, true, true)), row(236, 2, 'Hb', 'Hc', 8, false, false)];
  const card = onStar => {
    const t = { player: 'Ann Stone', market: 'Points', line: '22.5', pick: 'over', projection: 24, confidence: 64, range_low: 16, range_high: 32, reason: 'r', against: 'a' };
    const rec = { at: Date.now() - 3 * 3600e3, kind: 'pre', sport: 'nba', names, label: 'AAA @ HHH', frac: 1, fracRaw: 1, live: null, bar: 60, pred: { projected_points: { away: 104, home: 118 }, team_picks: [], player_props: [t] } };
    S.tagBets(rec.pred, names, 'nba');
    Object.assign(S.cur, { sport: 'nba', key: 'nba:77', game: G(4, 8, 0, 100, 70), gameAt: Date.now(), liveBox: box(onStar), livePeriods: [], liveTeamBox: null, liveInjuries: [], boxAt: Date.now(), boxMom: null, data: rec, preds: { pre: rec, live: null, half: null, live2: null } });
    return String(S.trackHtml(t, true, rec));
  };
  const on = card(true), off = card(false);
  // (1.69.0 (k), item 5 — this expectation changed as the user asked, Dec 17 2026: "Yes go with the recommendation", one blowout note on the
  //  LIVE line in place of the badge — blowHeadHtml, tests/v169k2_unit.js. D2's point stands: the card never says "the starters sit" for a
  //  player Real has on the floor; it now draws no blowout badge at all and keeps his own state.)
  T('2. a starter Real has on the floor in a blowout: the card never says "the starters sit" — no blowout badge, "on the floor"', () => [badgeOf(on) === '' && /on the floor/.test(txt(on)) && !/the starters sit/.test(txt(on)), [badgeOf(on), txt(on).slice(0, 200)]]);
  T('(guard) the same starter on the bench: no blowout badge either, and no blowout words on the card', () => [badgeOf(off) === '' && !/a blowout/.test(txt(off)), [badgeOf(off), txt(off).slice(0, 200)]]);
}

// ── 3. a demon card's regular line in play ──
{
  const TB = 60, NAMES = ['sgpBuild', 'sgpRow', 'sgpCardHtml', 'sgpLegNow', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'isLive'];
  const S = load(NAMES, { settings: { totalsHigh: false, minConf: TB, learn: true } }, { fetch: () => new Promise(() => {}) });
  const { FX, moment, build, lend } = require('./_sgp_fx')(S, TB);
  let pre = '', live = '', dm = null, saved = null;
  try {
    const b = build(S, moment(FX.nba())); saved = { ...deep(b.saved), kind: 'pre', bar: TB, sport: 'nba', at: Date.now() - 600000 };
    dm = (saved.sgp.demon || []).find(Boolean) || null;
    Object.assign(S.cur, { sport: 'nba', key: 'nba:7', data: saved, preds: { pre: saved, live: null, half: null, live2: null }, phase: 'done', game: { id: 7, sport: 'nba', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, dateTime: new Date(Date.now() + 3600e3).toISOString() } });
    if (dm) pre = txt(S.sgpCardHtml(dm, saved, { demon: true, head: 'Demon combo' }));
    lend(S, moment(FX.nba(), 0.6)); Object.assign(S.cur, { data: saved, preds: { pre: saved, live: null, half: null, live2: null }, sport: 'nba', phase: 'done' });
    if (dm) live = txt(S.sgpCardHtml(dm, saved, { demon: true, head: 'Demon combo' }));
  } catch (e) { live = `threw ${e.message}`; }
  T('(guard) 3. before the game a demon leg says its regular line\'s chance as read: "Demon line · the regular line … is N%"', () => [!!dm && /Demon line · the regular line [^·]+? is \d+%/.test(pre), pre.slice(0, 300)]);
  T('3. in play (40% gone) it says the regular line\'s chance now beside what it was read at — "is N% now (read at M%)" — never the read chance as now', () => {
    const said = [...live.matchAll(/Demon line · the regular line (.+?) (is (\S+) now \(read at (\d+)%\)|has come in|has lost|was (\d+)% as read)/g)];
    const bare = /Demon line · the regular line [^·]+? is \d+%(?! now)/.test(live);
    // each "now" is the regular line's own price now (sgpLegNow — the number its card shows)
    const want = (dm.legs || []).map(l => S.sgpRow(saved, typeof l === 'string' ? l : l.ref)).filter(z => z && z[0].demon).map(z => { const st = S.sgpLegNow(saved, z[0].demon.of, null); return st && !st.done && Number.isFinite(+st.p) ? `${Math.round(st.p * 100)}%` : null; }).filter(Boolean);
    return [!!dm && said.length >= 1 && !bare && want.length >= 1 && want.every(w => said.some(m => m[3] === w)), [live.slice(0, 500), want]];
  });
}

// ── 4. a prop's group by what it counts; the "+" kept in the find chips ──
{
  const S = load(['propGroup', 'cardCat', 'findChipsHtml', 'cur', 'view', 'tagBets'], { settings: { minConf: 60 } });
  T('4. "Pts + Reb + Ast", "Points + Rebounds + Assists", "PRA" and "Player Pts+Reb+Ast" are one group', () => { const g = ['Pts + Reb + Ast', 'Points + Rebounds + Assists', 'PRA', 'Player Pts+Reb+Ast'].map(m => S.cardCat({ market: m }, true, 'ncaaw').k); return [new Set(g).size === 1, g]; });
  T('…"Pts + Reb" / "Points + Rebounds", "3-Pointers Made" / "Threes", "Reb + Ast" / "Rebounds + Assists": one group each', () => { const p = [['Pts + Reb', 'Points + Rebounds'], ['3-Pointers Made', 'Threes'], ['Reb + Ast', 'Rebounds + Assists']].map(([a, b]) => [S.propGroup(a), S.propGroup(b)]); return [p.every(([a, b]) => a === b), p]; });
  T('(guard) a part of the game and another stat keep their own groups ("1st Half Points" ≠ "Points", "3-Point Field Goals Made" ≠ "Field Goals Made"); "Total Shots" is "Shots"; "Points" stays "Points"', () => [S.propGroup('1st Half Points') !== S.propGroup('Points') && S.propGroup('3-Point Field Goals Made') !== S.propGroup('Field Goals Made') && S.propGroup('Total Shots') === 'Shots' && S.cardCat({ market: 'Player Points (own line)' }, true, 'nba').k === 'p:points' && S.cardCat({ market: 'Rebounds' }, true, 'nba').k === 'p:rebounds', [S.propGroup('1st Half Points'), S.propGroup('3-Point Field Goals Made'), S.propGroup('Field Goals Made')]]);
  T('…the find box\'s chips keep the "+" between the stats ("Pts + Reb + Ast", never "Pts Reb Ast")', () => {
    const names = { a: ['DSU', 'Delaware St.', 'Hornets'], h: ['WIS', 'Wisconsin', 'Badgers'] };
    const pp = (player, line) => ({ player, team: 'WIS', market: 'Pts + Reb + Ast', line, pick: 'over', projection: 30, range_low: 20, range_high: 40, confidence: 80, reason: 'r', against: 'a' });
    const rec = { at: Date.now(), kind: 'pre', sport: 'ncaaw', names, label: 'DSU @ WIS', bar: 60, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 50, home: 80 }, team_picks: [], player_props: [pp('Ann Volker', '20.5'), pp('Bea Stone', '18.5')] } };
    S.tagBets(rec.pred, names, 'ncaaw');
    Object.assign(S.cur, { sport: 'ncaaw', key: 'ncaaw:5', data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: { id: 5, sport: 'ncaaw', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, dateTime: new Date(Date.now() + 3600e3).toISOString() } });
    S.view.tab = 'props';
    const h = txt(S.findChipsHtml());
    return [/Pts \+ Reb \+ Ast/.test(h) && !/Pts Reb Ast/.test(h), h.slice(0, 300)];
  });
}

// ── 5 – 7. the counts: the switch, the Props tab, the Combos tab ──
{
  const names = { a: ['DSU', 'Delaware St.', 'Hornets'], h: ['WIS', 'Wisconsin', 'Badgers'] };
  const S = load(['lmCount', 'lmSwHtml', 'lbBuild', 'sgpHtml', 'sgpShown', 'sgpComboRec', 'tagBets', 'cur', 'view', 'settings', 'boardOn'], { settings: { minConf: 60 } });
  const G = (a, h) => ({ id: 5, sport: 'ncaaw', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'DSU', name: 'Hornets' }, homeTeam: { key: 'WIS', name: 'Badgers' } });
  const brow = (pid, tid, first, last, o) => ({ teamId: tid, playerId: pid, player: { id: pid, firstName: first, lastName: last }, minutes: 20, seconds: 0, didNotPlay: false, statValues: sv({ min: 20, ...o }) });
  const pp = (player, line, pick, proj, conf) => ({ player, team: 'WIS', market: 'Points', line: String(line), pick, projection: proj, range_low: proj - 6, range_high: proj + 6, confidence: conf, reason: 'r', against: 'a' });
  // read at 40-46: three props at the bar; by now one is lost (12 already over Under 10.5), one won (Over 5.5 at 12), one open
  const rec = { at: Date.now() - 1800e3, kind: 'live', sport: 'ncaaw', names, label: 'DSU @ WIS', bar: 60, frac: 0.6, fracRaw: 0.6, live: { away: 40, home: 46, period: '2nd', pnum: 2, clock: '5:00' },
    pred: { projected_points: { away: 52, home: 80 }, team_picks: [], player_props: [pp('Ann Volker', 10.5, 'under', 8, 80), pp('Bea Stone', 5.5, 'over', 9, 80), pp('Cat Moss', 14.5, 'over', 19, 80)] } };
  S.tagBets(rec.pred, names, 'ncaaw');
  Object.assign(S.cur, { sport: 'ncaaw', key: 'ncaaw:5', gameId: 5, game: G(44, 70), gameAt: Date.now(), liveBox: [brow(11, 2, 'Ann', 'Volker', { pts: 12 }), brow(12, 2, 'Bea', 'Stone', { pts: 12 }), brow(13, 2, 'Cat', 'Moss', { pts: 12 }), brow(14, 1, 'Dee', 'Lane', { pts: 4 })], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, data: rec, preds: { pre: null, live: rec, half: null, live2: null } });
  T('5. in play with the board on, the switch\'s Main lines count is the Props tab\'s (the board now), not the reading\'s rows as read', () => {
    const on = S.boardOn(rec), B = S.lbBuild(true), n = S.lmCount(rec, 'main'), sw = S.lmSwHtml('props', rec), m = /Main lines <span class="lmn">(\d+)<\/span>/.exec(sw);
    return [on && n === B.show.length && m && +m[1] === B.show.length && B.show.length < 3, { board: B.show.length, lmCount: n, sw: m && m[1] }];
  });
  T('(guard) …the board drawn is the mode you are on, the same object before and after the other mode is counted', () => { const B1 = S.lbBuild(true); S.lmCount(rec, 'alt'); const B2 = S.lbBuild(true); return [B1 === B2 || B1.show.length === B2.show.length, [B1.show.length, B2.show.length]]; });

  // 6. Combos: none at your bar under Main lines, three under Alt lines
  const legs = { P1: { c: 82, y: 1 }, P2: { c: 85, y: 1 }, P3: { c: 81, y: 1 } };
  const comboRec = { ...deep(rec), at: Date.now() - 600e3, kind: 'live2', sgp: { v: 1, bar: 60, ok: ['P1', 'P2', 'P3'], leg: legs, prep: null, demon: [], list: [{ id: 'a2', w: 'best', size: 2, c: 81, ind: 70, lift: 1.1, legs: ['P2', 'P3'], lm: 'alt', y: 1 }, { id: 'a3', w: 'best', size: 3, c: 71, ind: 60, lift: 1.1, legs: ['P1', 'P2', 'P3'], lm: 'alt', y: 1 }, { id: 'm2', w: 'under', size: 2, c: 41, ind: 40, lift: 1.0, legs: ['P1', 'P2'], lm: 'main', y: 1 }] } };
  S.tagBets(comboRec.pred, names, 'ncaaw');
  Object.assign(S.cur, { data: comboRec, preds: { pre: null, live: rec, half: null, live2: comboRec } });
  S.settings.lines = 'main';
  T('6. Combos with none at your bar under Main lines and 2 under Alt lines: the message says so — "(2 at your bar in Alt lines)" — and the switch counts each side', () => {
    let h = ''; try { h = String(S.sgpHtml(comboRec, comboRec)); } catch (e) { h = `threw ${e.message}`; }
    const t = txt(h), m = /Main lines <span class="lmn">(\d+)<\/span>[^]*?Safer lines only <span class="lmn">(\d+)<\/span>/.exec(h);
    return [/No combo of this reading's legs reaches your bar of 60%/.test(t) && /\(2 at your bar in Safer lines only\)/.test(t) /* (1.70.7 F36: one word on screen for the safer line) */ && m && m[1] === '0' && m[2] === '2', [t.slice(0, 300), m && [m[1], m[2]]]];
  });
  S.settings.lines = 'main';

  // 7. the Combos tab's reading: a list over demon lines alone
  const dOnly = { ...deep(rec), at: Date.now() - 2400e3, kind: 'half', sgp: { v: 1, bar: 60, ok: [], leg: {}, prep: null, list: [], demon: [{ id: 'd1', w: 'demon', size: 2, c: 30, legs: ['dP1', 'dP2'], y: 1 }] } };
  const withList = { ...deep(rec), at: Date.now() - 600e3, kind: 'live2', sgp: { v: 1, bar: 60, ok: ['P1', 'P2'], leg: legs, prep: null, demon: [{ id: 'd2', w: 'demon', size: 2, c: 35, legs: ['dP1', 'dP2'], y: 1 }], list: [{ id: 'b2', w: 'best', size: 2, c: 75, legs: ['P2', 'P3'], lm: 'main', y: 1 }] } };
  Object.assign(S.cur, { data: withList, preds: { pre: null, live: null, half: dOnly, live2: withList } });
  T('7. the Combos tab keeps the earliest reading with combos — never one with demon lines only while a later one has a list', () => [S.sgpComboRec(withList) === withList, S.sgpComboRec(withList)?.kind]);
  T('(guard) …demon lines alone when no reading has a list', () => { const d2 = { ...deep(dOnly), at: Date.now() - 300e3, kind: 'live2' }; Object.assign(S.cur, { data: d2, preds: { pre: null, live: null, half: dOnly, live2: d2 } }); return [S.sgpComboRec(d2) === dOnly, S.sgpComboRec(d2)?.kind]; });
  T('(guard) …and the earliest of two with lists (the pre-game\'s combos stay, 1.42)', () => { const a = { ...deep(withList), at: Date.now() - 3000e3, kind: 'half' }; Object.assign(S.cur, { data: withList, preds: { pre: null, live: null, half: a, live2: withList } }); return [S.sgpComboRec(withList) === a, S.sgpComboRec(withList)?.kind]; });
}

// ── 8. the panel's own lines shown on a reading a score update replaced ──
{
  const TB = 60, NAMES = ['genCarry', 'genLead', 'gradeGen', 'lbPool', 'sgpLines', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'isLive', 'sgpBuild', 'propGroup', 'samePl', 'lineIn'];
  const S = load(NAMES, { settings: { totalsHigh: false, minConf: TB, learn: true } }, { fetch: () => new Promise(() => {}) });
  const { FX, moment, lend } = require('./_sgp_fx')(S, TB);
  const genAt = m => { lend(S, m); const g = S.genLines(m.pred, { sport: 'nba', names: m.rec.names, live: m.rec.live, T: TB, fracRaw: m.rec.fracRaw, support: (t, p, a) => S.supportOf(t, p, a, m.rec, m.game, m.box), track: (t, p) => S.trackPick(t, p, m.rec, m.game, m.box) }); if (g) S.tagBets(S.genPred(g), m.rec.names, 'nba'); return g; };
  const m0 = moment(FX.nba(), 0.7), m1 = moment(FX.nba(), 0.55);
  let prev = null, gen1 = null, kept = null, again = null, gen1b = null;
  const ctxOf = (m, pred) => ({ T: TB, sport: 'nba', cap: 95, pred, proj: () => ({ projection: null }), at0: () => null, anchored: () => null, out: () => null,
    price: (row, alt) => S.supportOf(row, true, alt, m.rec, m.game, m.box), state: (row, alt) => S.trackPick(alt ? { ...row, promoted: true } : row, true, m.rec, m.game, m.box) });
  try {
    const g0 = genAt(m0); prev = { ...m0.rec, at: Date.now() - 900e3, kind: 'live', bar: TB, gen: g0, pred: m0.pred };
    gen1 = genAt(m1); gen1b = deep(gen1);
    lend(S, m1);
    kept = S.genCarry ? S.genCarry(gen1, prev, ctxOf(m1, m1.pred)) : null;
    const same = deep(prev.gen); again = S.genCarry ? S.genCarry(same, prev, ctxOf(m1, m1.pred)) : null;
  } catch (e) { kept = `threw ${e.message}`; }
  const shownPrev = !prev ? [] : (prev.gen.props || []).filter(t => +t.confidence >= TB || (t.alt_line && +t.alt_confidence >= TB));
  const L = (t, alt) => `${S.propGroup ? S.propGroup(t.market) : t.market}|${t.player}|${alt ? t.alt_line : `${t.pick === 'under' ? 'Under' : 'Over'} ${t.line}`}`.toLowerCase();
  T('8. a score update\'s new panel lines move to new numbers: an earlier panel prop shown at your bar with no line of the new reading\'s comes across — priced by the new reading, own "carry", "Kept from the … reading"', () => {
    if (!Array.isArray(kept)) return [false, kept];
    const newL = new Set((gen1b?.props || []).flatMap(t => [L(t, false), ...(t.alt_line ? [L(t, true)] : [])])), prevL = new Set(shownPrev.flatMap(t => [L(t, false), ...(t.alt_line ? [L(t, true)] : [])]));
    const ok = kept.length >= 1 && kept.every(t => t.own === 'carry' && t.gen && t.carry && /^Kept from the \d+-\d+ reading \(\d+% then\)/.test(t.reason) && Math.max(+t.confidence || 0, +t.alt_confidence || 0) >= TB && Math.max(+t.confidence || 0, +t.alt_confidence || 0) <= 95
      && [L(t, false), ...(t.alt_line ? [L(t, true)] : [])].some(x => prevL.has(x) && !newL.has(x)) && gen1.props.includes(t));
    return [ok, kept.slice(0, 3).map(t => [t.player, t.market, t.pick, t.line, t.alt_line, t.confidence, t.alt_confidence, t.reason])];
  });
  T('…priced at the new reading\'s numbers: its own line of the market\'s projection, never the earlier reading\'s', () => {
    if (!Array.isArray(kept) || !kept.length) return [false, kept];
    const bad = kept.filter(t => { const own = gen1b.props.find(x => x.player === t.player && x.market === t.market); return own && +t.projection !== +own.projection; });
    return [!bad.length, bad.slice(0, 2).map(t => [t.player, t.market, t.projection])];
  });
  T('…never a line the new reading has: the same lines again carry nothing', () => [Array.isArray(again) && again.length === 0, again]);
  T('…the board prices them (lbPool) though they take none of the 40 strongest (genLead): never a combo\'s leg (sgpLines), never graded (gradeGen)', () => {
    if (!Array.isArray(kept) || !kept.length) return [false, kept];
    const rec1 = { ...m1.rec, at: Date.now() - 60e3, kind: 'live', bar: TB, gen: gen1, pred: m1.pred };
    const lead = S.genLead(gen1.props, 'main');
    Object.assign(S.cur, { sport: 'nba', key: 'nba:7', data: rec1, preds: { pre: null, live: rec1, half: null, live2: null } }); lend(S, m1);
    const pool = S.lbPool(true), inPool = kept.filter(t => pool.some(x => x.t === t || x.t?.own === 'carry' && x.t.player === t.player && x.t.market === t.market)).length;
    const legs = S.sgpLines(rec1, TB).filter(x => x.t && x.t.own === 'carry');
    const fin = { ...m1.game, status: 'closed', isClosed: true, period: 4, timeRemainingMinutes: 0, timeRemainingSeconds: 0 };
    const gA = S.gradeGen({ ...rec1, gen: { ...gen1 } }, 'nba', fin, { playerBoxScores: m1.box, gameBoxScore: { periods: m1.per, teamBoxScores: m1.tb } }, true), gB = S.gradeGen({ ...rec1, gen: { ...gen1, props: gen1.props.filter(t => t.own !== 'carry') } }, 'nba', fin, { playerBoxScores: m1.box, gameBoxScore: { periods: m1.per, teamBoxScores: m1.tb } }, true);
    return [!lead.some(t => t.own === 'carry') && inPool >= 1 && !legs.length && JSON.stringify(gA) === JSON.stringify(gB), { lead: lead.filter(t => t.own === 'carry').length, inPool, legs: legs.length, gA: gA && gA.rows.length, gB: gB && gB.rows.length }];
  });
  T('…nothing carried with no reading replaced', () => { if (!S.genCarry) return [false, 'no genCarry']; const g = deep(gen1b); return [S.genCarry(g, null, ctxOf(m1, m1.pred)).length === 0 && g.props.length === gen1b.props.length, g.props.length]; });
}

// ── the run() wiring: the carry is in the reading's own steps, never in what Claude is sent ──
{
  const run = SRC.slice(SRC.indexOf('// 5b) 1.28: the panel\'s own lines'), SRC.indexOf('// 6) the live % starts where each pick was made'));
  T('8b. run()\'s step 5b carries the replaced reading\'s shown panel lines (genCarry) after the new lines are made and before they are tagged and stamped', () => [/genCarry\(gen, predsThen\[kind\]/.test(run) && run.indexOf('genCarry(') < run.indexOf('stampLive0(gp'), run.slice(0, 200)]);
  const keep = SRC.slice(SRC.indexOf('const carryIn = [], keepTxt = [];'), SRC.indexOf('return { briefing, now, liveNow, T, recheck, held'));
  T('(guard) …and # KEEP THE EARLIER LINES (what Claude is sent) is still Claude\'s shown picks only — no panel line', () => [/heldOf\(r\.pred\)/.test(keep) /* (1.84.18: heldOf — the shown ones and the carried props standing grey) */ && !/\bgen\b/.test((/\n  const heldOf = pred => [^\n]*/.exec(SRC) || ['gen'])[0]) && !/gen\?\.props|\.gen\.props|genCarry/.test(keep), keep.slice(0, 200)]);
}

done();
