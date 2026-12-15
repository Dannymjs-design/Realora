// 1.64.3 — what the watches of Dec 14 2026 found (STET @ CIN, NOP @ LAL, PIT @ JAX, VAN @ SJ, NYK @ HOU; every fixture here is made up):
//   §1 the panel's own lines: a line near even keeps the side the earlier reading's own line took (genLines' sideKeep — "2nd Half CIN
//      Team Total" Under → Over → Under on a 0.2-point move); a half's or a quarter's safer total past its own likely range (ouLine's clr)
//   §2 the Live board: a kept total that is the same reading's other side (both can win) stays in sight — "Wait for the drop" — while the
//      question's card is on the lead side, with or without a middle on the cards (lbBuild; it went into `held`, which nothing draws)
//   §3 football's yes / no: a safety, a touchdown in a quarter or a half (ynAnyGoal); an anytime touchdown with "0.5" as its line has no
//      invented safer line (scorerAny); the usual starting quarterback missing from Real's list is said out (QUARTERBACK STARTS)
//   §4 "Wait for the drop": a row with nothing to wait for and no plan is not listed in the strip; the pace sentence only from a
//      quarter of the count's time and a count above zero; hockey's coin flips are not "settled by the half"
//   §5 the live check: no score / drift update spent just before the halftime look is due (lookSoon)
//   node tests/v1643_unit.js   (FILE=path to run the checks against another build)
'use strict';
process.env.TZ = 'UTC';
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const L0 = (names, store = {}, o = {}) => { try { return load(names, store, { file: FILE, ...o }); } catch (e) { return { err: String(e).slice(0, 300) }; } };
const tryV = f => { try { return f(); } catch (e) { return 'threw: ' + String(e && e.message || e).slice(0, 200); } };
const phi = z => 0.5 * (1 + Math.tanh(0.7978845608 * (z + 0.044715 * z ** 3)));

// ============ §1 the panel's own lines ============
{
  const S = L0(['genLines', 'genSideWas'], { settings: { minConf: 60 } });
  const G = S.err ? L0(['genLines'], { settings: { minConf: 60 } }) : S;
  check('§1 loads', !G.err, G.err);
  const names = { a: ['STET', 'Stetson'], h: ['CIN', 'Cincinnati'] };
  const side = (hp, was) => {
    const pred = { projected_points: { away: 47.6, home: hp }, team_picks: [], player_props: [], period_points: [] };
    const support = t => { const m = /^(Over|Under) ([\d.]+)$/.exec(t.pick || ''); if (!m) return null; const mu = /CIN Team Total/.test(t.market) ? hp : /STET Team Total/.test(t.market) ? 47.6 : 47.6 + hp; const p = phi((mu - +m[2]) / 9); return 100 * (m[1] === 'Over' ? p : 1 - p); };
    const out = tryV(() => G.genLines(pred, { sport: 'ncaam', names, T: 60, support, sideWas: was ? (m => (m === 'CIN Team Total' ? was : null)) : undefined })) || {};
    const t = ((out && out.team) || []).find(x => x.market === 'CIN Team Total');
    return t ? `${t.pick} → safer ${t.alt_pick}` : JSON.stringify(out).slice(0, 120);
  };
  const a = side(81.4), b = side(81.6, a.split(' ')[0]), b0 = side(81.6);
  check('§1 a 0.2-point move of the projection keeps the side the earlier reading\'s own line took (sideKeep)', a.split(' ')[0] === b.split(' ')[0], `${a} vs ${b}`);
  check('…with no earlier line, the side its own chance gives (as before)', /^Over/.test(b0), b0);
  // genSideWas: the newest earlier reading's own line of the market — a prop's by its player
  const P = { pre: { at: 1, gen: { team: [{ market: 'CIN Team Total', pick: 'Over 80.5' }], props: [] } }, live: { at: 2, gen: { team: [{ market: 'CIN Team Total', pick: 'Under 81.5' }], props: [{ player: 'Jizzle James', market: 'Points', pick: 'over' }] } } };
  const sw = tryV(() => S.genSideWas(P));
  check('…genSideWas: the newest reading\'s side of the market', typeof sw === 'function' && sw('cin team total') === 'Under' && sw('Points', 'Jizzle James') === 'Over' && sw('Points', 'Someone Else') === null && sw('STET Team Total') === null, typeof sw === 'function' ? [sw('cin team total'), sw('Points', 'Jizzle James'), sw('Points', 'Someone Else')] : sw);
  check('…run() hands it to the panel\'s own lines', /genLinesGen\(res\.pred, \{ sport, names, live: liveAt, T, fracRaw, book: bookLineOf\(data\), sideWas: genSideWas\(predsThen\),/.test(SRC));

  // a half's / a quarter's price: its safer line clears its own likely range (NOP @ LAL: "2nd Half Total Under 134.5 89% → Under 135.5 ·
  // inside its likely range"). The tracker here is a stand-in whose range is the projection ± 12; every price the half's own.
  const R = L0(['genLines', 'rangeRule'], { settings: { minConf: 60 } });
  const nn = { a: ['NOP', 'New Orleans Pelicans'], h: ['LAL', 'Los Angeles Lakers'] };
  const pred = { projected_points: { away: 112.3, home: 120.3 }, team_picks: [], player_props: [], period_points: [{ period: 'Q1', away: 28.1, home: 30.1 }, { period: 'Q2', away: 28.1, home: 30.1 }, { period: 'Q3', away: 28.1, home: 30.1 }, { period: 'Q4', away: 28.1, home: 30.1 }] };
  const mu = t => { const m = String(t.market || ''); const part = /1st Quarter|Q1/i.test(m) ? 0.25 : /Half/i.test(m) ? 0.5 : 1; const tot = /NOP Team/.test(m) ? 112.3 : /LAL Team/.test(m) ? 120.3 : 232.6; return tot * part; };
  const sdOf = t => (/1st Quarter/i.test(t.market) ? 6 : /Half/i.test(t.market) ? 9 : 13);
  const pr = t => { const m = /^(Over|Under) ([\d.]+)$/.exec(t.pick || ''); if (!m) return null; const p = phi((mu(t) - +m[2]) / sdOf(t)); return m[1] === 'Over' ? p : 1 - p; };
  const band = t => { const w = 1.2816 * sdOf(t); return { lo: mu(t) - w, hi: mu(t) + w }; };
  const ctx = { sport: 'nba', names: nn, T: 60, support: t => { const p = pr(t); return p == null ? null : 100 * p; },
    track: t => { const p = pr(t), b = band(t), m = /^(Over|Under) ([\d.]+)$/.exec(t.pick || ''); return p == null ? null : { p: 100 * p, pct: 100 * p, nums: { kind: 'total', have: 0, more: mu(t), secs: 2880, spread: { d: 'n', s: sdOf(t), f: sdOf(t) } } }; },
    at: pts => ({ support: t => { const p = pr(t); return p == null ? null : 100 * p; }, track: t => null }) };
  const out = tryV(() => R.genLines(pred, ctx));
  const parts = ((out && out.team) || []).filter(t => /Half|Quarter/.test(t.market) && /Total/.test(t.market) && t.alt_pick);
  const inside = parts.filter(t => { const m = /^(Over|Under) ([\d.]+)$/.exec(t.alt_pick), b = band(t); return m && (m[1] === 'Under' ? +m[2] <= b.hi : +m[2] >= b.lo); });
  check('§1 a half\'s or a quarter\'s safer total is past its own likely range (ouLine checks the range for every price)', parts.length > 0 && inside.length === 0, inside.map(t => `${t.market} ${t.pick} → ${t.alt_pick} (range ${band(t).lo.toFixed(1)}–${band(t).hi.toFixed(1)})`).join('; ') || (parts.length ? 'all past' : `no part lines: ${JSON.stringify(out).slice(0, 200)}`));
}

// ============ §2 the Live board: a kept total stays in sight ============
{
  // lbBuild's question loop, read from the script: with the question's card on the lead side and the same reading's other side kept (a
  // middle), that line waits in "Wait for the drop" — and with a middle on the cards the lead side's line still waits
  check('§2 a kept total that is the lead reading\'s other side (both can win) waits in "Wait for the drop" while the card is on the lead side', /const mw = lead && side && !mid && Tq > T \? xs\.find\(x => !x\.st\.done && !x\.gen && rdOk\(x\) && x\.d && x\.d !== side && x\.rec === lead\.rec && both\(x\)\) : null; if \(mw\) wait\.push\(mw\);/.test(SRC));
  check('…and with a middle on the cards the question\'s other line still waits (no `!mid` gate)', /if \(Tq > T\) \{ const wq = x => !x\.st\.done && x !== mid && \(!mid \|\| same\(x\)\) && x\.c >= T, wl = xs\.find\(x => wq\(x\) && !x\.gen\) \|\| xs\.find\(wq\); if \(wl\) wait\.push\(wl\); \}/.test(SRC) && !/if \(Tq > T && !mid\) \{/.test(SRC));
  // and in the drop strip, a line at the bar now says so ("85%+ now on its own line — nothing to wait for")
  check('…"Wait for the drop" says when such a line is at the bar now', /aim = atBar \? `<b>\$\{TB\}%\+ now on its own line<\/b> — nothing to wait for`/.test(SRC));
}

// ============ §3 football's yes / no, the anytime touchdown, the starting quarterback ============
{
  const S = L0(['tidyProps', 'fillAlts'], { settings: { minConf: 60 } });
  const pred = { player_props: [{ player: 'Pat Freiermuth', market: 'Anytime Touchdown', line: '0.5', pick: 'under', projection: 0.6, confidence: 55, alt_line: '', alt_confidence: 0, range_low: 0, range_high: 1 },
    { player: 'Bhayshul Tuten', market: 'Anytime TD Scorer', line: '0.5', pick: 'over', projection: 0.8, confidence: 55, alt_line: '', alt_confidence: 0, range_low: 0, range_high: 1 }], team_picks: [] };
  tryV(() => { S.tidyProps(pred); S.fillAlts(pred, 'nfl', 'PIT @ JAX', 60, 1); });
  check('§3 an anytime touchdown written with line "0.5" is the plain scorer question (scorerAny): no invented "Under 1.5"', !pred.player_props[0].alt_line && pred.player_props[0].any_scorer === true, [pred.player_props[0].alt_line, pred.player_props[0].any_scorer]);
  check('…its Over 0.5 has no other line either', !pred.player_props[1].alt_line || /Over 0\.5/.test(pred.player_props[1].alt_line), pred.player_props[1].alt_line);

  const NF = { a: ['PIT', 'Pittsburgh Steelers', 'Steelers'], h: ['JAX', 'Jacksonville Jaguars', 'Jaguars'] };
  const gF = (st, a, h, per, m, s = 0) => ({ id: 19662, sport: 'nfl', season: 2026, seasonType: 'regularseason', status: st, isClosed: st === 'final', period: per, periodName: String(per), timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 28, homeTeamId: 15, awayTeam: { key: 'PIT', name: 'Steelers' }, homeTeam: { key: 'JAX', name: 'Jaguars' }, dateTime: new Date(Date.now() - 3600e3).toISOString() });
  const rF = { sport: 'nfl', label: 'PIT @ JAX', kind: 'pre', at: Date.now() - 2 * 3600e3, frac: 1, fracRaw: 1, names: NF, pred: { projected_points: { away: 19, home: 25 }, team_picks: [], player_props: [] } };
  const tbF = (sfA, sfH) => [{ teamId: 28, statValues: [{ label: 'sack', value: 1, category: 'Defense' }, { label: 'td', value: 0, category: 'Defense' }, { label: 'int', value: 0 }, { label: 'sfty', value: sfA, category: 'Defense' }] }, { teamId: 15, statValues: [{ label: 'sack', value: 2, category: 'Defense' }, { label: 'td', value: 0, category: 'Defense' }, { label: 'int', value: 1 }, { label: 'sfty', value: sfH, category: 'Defense' }] }];
  const T = L0(['trackPick', 'cur'], { settings: { minConf: 60 } });
  const tpF = (t, g, tb, box = [], periods = null) => { Object.assign(T.cur, { game: g, sport: 'nfl', key: 'nfl:19662', livePeriods: periods, liveBox: box, liveTeamBox: tb, liveInjuries: [], liveStats: null }); try { return T.trackPick({ confidence: 93, reason: '', team: 'game', counts: 'score', ...t }, false, rF, g, box); } catch (e) { return { err: String(e).slice(0, 200) }; } };
  const no = tpF({ market: 'Safety Scored', pick: 'No' }, gF('inprogress', 0, 0, 1, 14, 17), tbF(0, 0));
  check('§3 "Safety Scored" · No is priced in play (the box\'s safeties, Over / Under 0.5)', no && !no.err && Number.isFinite(no.p) && no.p > 0.8, no && (no.err || [no.p, no.txt]));
  const yes = tpF({ market: 'Safety Scored', pick: 'No' }, gF('inprogress', 2, 7, 2, 5, 0), tbF(0, 1));
  check('…and lost once Real\'s box shows a safety', yes && yes.done === 'lost', yes && (yes.err || [yes.done, yes.txt]));
  const pl = (id, tm, lab) => ({ playerId: id, teamId: tm, player: { id, teamId: tm, fullName: 'P' + id, position: 'RB' }, statValues: Object.entries(lab).map(([label, value]) => ({ label, value })) });
  const q1 = tpF({ market: 'Touchdown Scored in 1st Quarter', pick: 'No', confidence: 77, counts: 'touchdowns' }, gF('inprogress', 3, 0, 1, 7, 0), tbF(0, 0), [pl(1, 28, { car: 3, ruyds: 10, rutd: 0, retd: 0, td: 0 }), pl(2, 15, { car: 4, ruyds: 12, rutd: 0, retd: 0, td: 0 })]);
  check('§3 "Touchdown Scored in 1st Quarter" · No is priced in the 1st quarter', q1 && !q1.err && Number.isFinite(q1.p) && q1.p > 0.8 && !q1.done, q1 && (q1.err || [q1.p, q1.txt]));
  const td = tpF({ market: 'Touchdown Scored in 1st Quarter', pick: 'No', confidence: 77, counts: 'touchdowns' }, gF('inprogress', 3, 7, 1, 2, 0), tbF(0, 0), [pl(1, 28, { car: 3, ruyds: 10, rutd: 0, retd: 0, td: 0 }), pl(2, 15, { car: 6, ruyds: 30, rutd: 1, retd: 0, td: 1 })]);
  check('…lost once a player\'s line shows a touchdown in the 1st', td && td.done === 'lost', td && (td.err || [td.done, td.txt]));
  const per = [{ label: '1st', sequence: 1, awayTeamScore: 3, homeTeamScore: 0 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 7 }];
  const after = tpF({ market: 'Touchdown Scored in 1st Quarter', pick: 'No', confidence: 77, counts: 'touchdowns' }, gF('inprogress', 3, 7, 2, 9, 0), tbF(0, 0), [], per);
  check('…won once the quarter is over with under 6 points in it (Real\'s period rows — tdPartOver)', after && after.done === 'won' && /no touchdown/.test(after.txt || ''), after && (after.err || [after.done, after.txt]));
  const per2 = [{ label: '1st', sequence: 1, awayTeamScore: 6, homeTeamScore: 0 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 7 }];
  const six = tpF({ market: 'Touchdown Scored in 1st Quarter', pick: 'No', confidence: 77, counts: 'touchdowns' }, gF('inprogress', 6, 7, 2, 9, 0), tbF(0, 0), [], per2);
  check('…six points in it (two field goals?) are left to the review', !six || !six.done, six && [six.done, six.txt]);

  // the usual starting quarterback missing from Real's list for the game (A. Rodgers): said out
  check('§3 QUARTERBACK STARTS: the usual starter not on Real\'s list while another of his side\'s quarterbacks is, is said out', /unlisted = !card\(reg\.id\) && \(d\.players\?\.players \|\| \[\]\)\.some\(p => String\(p\.teamId\) === String\(tid\) && \/\^QB\$\/i\.test\(String\(p\.position \|\| ''\)\)\), regSt = stOf\(reg\.id\) \|\| \(unlisted \? 'Out \(not on Real\\'s list for this game\)' : ''\)/.test(SRC));
  // football's part props by the part's time (a quarter of his game in a quarter), never the points share
  const G = L0(['genLines'], { settings: { minConf: 60 } });
  const predP = { projected_points: { away: 20, home: 24 }, team_picks: [], player_props: [], period_points: [{ period: 'Q1', away: 3, home: 7 }, { period: 'Q2', away: 7, home: 7 }, { period: 'Q3', away: 3, home: 3 }, { period: 'Q4', away: 7, home: 7 }],
    player_projections: [{ player: 'George Pickens', team: 'PIT', stats: { REC: 6, YDS: 80 } }] };
  const outP = tryV(() => G.genLines(predP, { sport: 'nfl', names: NF, T: 60, support: () => null }));
  const q1r = ((outP && outP.props) || []).find(t => /1st Quarter Receptions/.test(t.market) && /Pickens/.test(t.player));
  check('§3 football\'s part props by the part\'s time: his 1st quarter receptions are a quarter of his game (not 3 / 20 of it)', !!q1r && Math.abs(+q1r.projection - 1.5) < 0.11, q1r ? [q1r.market, q1r.projection] : 'none made');
  check('…in the script: the time share for football', /shU = fam === 'football' \? \(kind === 'q' \? 1 \/ Math\.max\(1, REG\) : 0\.5\) : sh, vp = o\.v \* shU;/.test(SRC) && /o\.sd \* Math\.sqrt\(shU\)/.test(SRC));
}

// ============ §4 "Wait for the drop" and the coin flips ============
{
  const S = L0(['scalpTarget', 'scalpHtml', 'scalpCallHtml', '~scalpSum', 'cur'], { settings: { minConf: 60, totalsHigh: true } });
  const names = { a: ['VAN', 'Canucks'], h: ['SJS', 'Sharks'] };
  const rec = { sport: 'nhl', at: Date.now(), names, label: 'VAN @ SJS', pred: { projected_points: { away: 2.6, home: 3.4 }, period_points: [{ period: 'P1', away: 0.87, home: 1.13 }, { period: 'P2', away: 0.87, home: 1.13 }, { period: 'P3', away: 0.87, home: 1.13 }], team_picks: [], player_props: [] },
    gen: { team: ['1st', '2nd', '3rd'].map(p => ({ market: `${p} Period SJS Team Total`, pick: 'Over 0.5', team: 'SJS', counts: 'score', confidence: 68, gen: 1 })) } };
  const tg = tryV(() => S.scalpTarget(rec.gen.team[0], rec, 68, false));
  check('§4 an Over 0.5 has no lower line: nothing to wait for (scalpTarget none, K 0)', !!tg && tg.none && !tg.K, tg);
  Object.assign(S.cur, { sport: 'nhl', key: 'nhl:9', data: rec, game: { id: 9, sport: 'nhl', status: 'scheduled', awayTeamId: 23, homeTeamId: 28 } });
  const html = tryV(() => S.scalpHtml(rec));
  check('…the list below still names them', /1st Period SJS Team Total/.test(String(html)), String(html).slice(0, 160));
  const strip = tryV(() => S.scalpCallHtml(S.scalpSum));
  check('…the strip on top leaves them out (VAN @ SJ: three period team totals at Over 0.5 took the strip)', !/Over 0\.5/.test(String(strip)), String(strip).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 200));
  check('§4 "the pace so far" only from a quarter of the count\'s time and a count above zero (PIT @ JAX: "points to 0.0" / "-60.0")', /pace = tot > 0 && el > 0 && \+n\.have > 0 && el \/ tot >= PACE_FROM \?/.test(SRC) && /const PACE_FROM = 0\.25;/.test(SRC));
  check('§4 a yes / no total waits in its own words ("WEB to Score 80+ Points No → 82+ · No", never a bare "Under 81.5")', /lnTo = L => \(ynR && Number\.isFinite\(\+L\) \? `\$\{Math\.floor\(\+L\) \+ 1\}\+ · \$\{tg\.over \? 'Yes' : 'No'\}` : `\$\{side\} \$\{L\}`\)/.test(SRC) && /to: atBar \? `\$\{TB\}%\+ now` : ok \? lnTo\(tg\.L\) : null,/.test(SRC));
  check('§4 hockey\'s coin flips are settled "before the midgame look", not "by the half"', /settled \$\{\[2, 4\]\.includes\(REG_PERIODS\[sp0\]\) \? 'by the half' : 'before the midgame look'\} or a race/.test(SRC) && !/· settled by the half or a race —/.test(SRC));
}

// ============ §5 the live check before the halftime look; §6 the Total tile's lines; the briefing's example players ============
{
  const names = ['pastHalfway', 'halfCovered', 'realHalf', 'fracLeftRaw', 'halfFracOf', 'NEAR_BAND'];
  const S = L0([...names, 'lookSoon']), B = S.err ? L0(names) : S;
  const g = { id: 1, sport: 'ncaam', status: 'inprogress', period: 1, periodName: '1', timeRemainingMinutes: 1, timeRemainingSeconds: 16, awayTeamScore: 19, homeTeamScore: 39 };
  const P = { pre: null, live: { at: 1, sport: 'ncaam', kind: 'live', trigger: null, atHalf: false, fracRaw: 0.637, live: { away: 17, home: 31 } }, half: null, live2: null };
  check('§5 1:16 left in the 1st half, the look still to come: inside the band before halfway', !B.pastHalfway(g) && !B.halfCovered(P) && B.fracLeftRaw(g, 'ncaam') <= B.halfFracOf('ncaam') + B.NEAR_BAND);
  check('…lookSoon says the look is due — the live check spends no update just before it', typeof S.lookSoon === 'function' && S.lookSoon(g, P, 'ncaam') === true, typeof S.lookSoon);
  const g2 = { ...g, timeRemainingMinutes: 12 };
  check('…12 minutes before the half it is not', typeof S.lookSoon === 'function' && S.lookSoon(g2, P, 'ncaam') === false);
  check('…and the gate reads it', /extra < \(saverOn\(\) \? 0 : 2\) && !lookSoon\(game, cur\.preds, cur\.watch\.sport\) && Date\.now\(\)/.test(SRC));

  const L = L0(['ladShift', 'ladHeld']);
  const st = p => ({ p, nums: {}, done: null });
  const held = [{ L: 184.5, dz: -0.6, dp: 0.06 }];
  const xs = [180.5, 184.5, 189.5, 194.5].map((x, i) => tryV(() => L.ladShift(st([0.97, 0.95, 0.92, 0.85][i]), 'Over', x, held)));
  check('§6 the Total tile: a line no reading holds takes the nearest held line\'s shift (NYK @ HOU: "Over 189.5 91%" beside a card\'s "Over 184.5 91%")', xs.every(x => x && x.shifted && x.p < x.raw), xs.map(x => x && [x.p && x.p.toFixed(3), x.raw]));
  check('…in order, never moved further than the held line moved', xs.every((x, i) => !i || x.p < xs[i - 1].p) && xs.every(x => x.raw - x.p <= 0.06 + 1e-9), xs.map(x => x && x.p && x.p.toFixed(3)));
  const u = tryV(() => L.ladShift(st(0.1), 'Under', 180.5, held));
  check('…an Under the other way (the Over\'s shift, in its terms)', u && u.p > 0.1, u && u.p);
  const kept = tryV(() => L.ladShift({ p: 0.91, raw: 0.96, nums: {} }, 'Over', 184.5, held));
  check('…the held line itself is as its card', kept && kept.p === 0.91 && !kept.shifted, kept);
  check('…the tile prices every line through it', /const held = ladHeld\(rl, sp\), one = \(side, k\) => \{ const st = ladShift\(ladSt\(rl, row\(`\$\{side\} \$\{k \+ 0\.5\}`\)\), side, k \+ 0\.5, held\);/.test(SRC));

  // the briefing's REAL'S STAT LINES names no example player Real lists out tonight (NYK @ HOU: Sengün, out late)
  const R = L0(['realLines']);
  const box = (id, last, pos) => ({ playerId: id, position: pos, player: { id, lastName: last }, statValues: [{ label: 'PTS', value: 1 }, { label: 'REB', value: 1 }, { label: 'AST', value: 1 }] });
  const d = { players: { players: [{ id: 1, injuryStatus: 'Out' }, { id: 2, injuryStatus: 'Active' }] }, stats: { playerBoxScores: [box(1, 'Sengun', 'C'), box(2, 'Thompson', 'F')] } };
  const lines = tryV(() => R.realLines(d));
  check('§6 REAL\'S STAT LINES: an example player Real lists out tonight is not named', Array.isArray(lines) && lines.some(x => x.who.includes('Thompson')) && !lines.some(x => x.who.includes('Sengun')), Array.isArray(lines) ? lines.map(x => x.who) : lines);

  // the twins of 1.64.1 on the Projections tab: two tagged names are two players (plKey, nProps)
  const N = L0(['normName', 'samePl']);
  check('§6 the Projections tab keeps the two Elias Petterssons apart (plKey by normName, nProps by samePl)', N.normName('Elias Pettersson (C)') !== N.normName('Elias Pettersson (D)') && N.samePl('Elias Pettersson (C)', 'Elias Pettersson (D)') === false);

  // the clock from Real's reads alone (sparse): at the real second for Real's usual quiet, not 1.5 times it
  check('§6 the clock from Real\'s reads alone runs at the real second for Real\'s usual quiet (NYK @ HOU: 15 s straight through a stoppage)', /const T1 = Math\.max\(3, Math\.min\(25, \(dense \? 1\.5 : 1\) \* quiet\)\), K = 10,/.test(SRC));
  const C = L0(['clockEst']);
  const obs = []; for (let i = 0; i <= 4; i++) obs.push({ at: 1000 + i * 10000, left: 500 - i * 10, period: 2, src: 'read', min: 8 });
  const e10 = tryV(() => C.clockEst(obs, 41000 + 10000, 'nba')), e14 = tryV(() => C.clockEst(obs, 41000 + 14000, 'nba'));
  check('…10 s after a read it is at the real second; past Real\'s usual quiet it slows to the sport\'s share', e10 && Math.abs(e10.left - 450) < 0.6 && e14 && e14.left > 446 + 0.1, [e10 && e10.left, e14 && e14.left]);
}

done();
