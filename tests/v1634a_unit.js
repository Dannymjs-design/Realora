// (the visual review of 1.95.0, its 10: no long dash in the panel's own words: "Live: now", "Final: actual", a comma or a full stop elsewhere)
// 1.63.4 (a) — the Friday night watch, four US games followed through the panel by agents (NCAAW Michigan @ Maryland, NHL Rangers @
// Red Wings, NBA Spurs @ Celtics, NCAAM Tennessee @ Purdue): each defect they found in the tracker, the settling and the reading of
// markets, with a check that fails on 1.63.3. Plain Node: node tests/v1634a_unit.js (V1634A_FILE=<an older script> to run the checks
// against it). The games below are made up, shaped like Real's feed.
'use strict';
const { load } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.V1634A_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const L0 = (names, store = {}, opts = {}) => { try { return load(names, store, { file: FILE, ...opts }); } catch (e) { return { err: String(e) }; } };
const tx = r => (r && !r.err ? `${r.done || Math.round(r.p * 1000) / 10 + '%'} ${r.txt}` : r && r.err);

// the games
const NW = { a: ['MICH', 'Michigan', 'Wolverines'], h: ['MD', 'Maryland', 'Terrapins'] };
const NH = { a: ['NYR', 'New York Rangers', 'Rangers'], h: ['DET', 'Detroit Red Wings', 'Red Wings'] };
const NB = { a: ['SAS', 'San Antonio Spurs', 'Spurs'], h: ['BOS', 'Boston Celtics', 'Celtics'] };
const gmOf = (sport, names, id) => (st, a, h, per, m, s = 0, pn) => ({ id, sport, season: 2027, status: st, isClosed: st === 'final', period: per, periodName: pn || String(per), timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: names.a[0], name: names.a[2] }, homeTeam: { key: names.h[0], name: names.h[2] }, dateTime: new Date(Date.now() - 2 * 3600e3).toISOString() });
const gW = gmOf('ncaaw', NW, 401921855), gH = gmOf('nhl', NH, 2026020510), gB = gmOf('nba', NB, 25123);
const recOf = (sport, names, pp) => ({ sport, label: `${names.a[0]} @ ${names.h[0]}`, kind: 'pre', at: Date.now() - 3 * 3600e3, frac: 1, fracRaw: 1, names, pred: { projected_points: pp, team_picks: [], player_props: [] } });
const rW = recOf('ncaaw', NW, { away: 74, home: 68 }), rH = recOf('nhl', NH, { away: 2.9, home: 3.1 }), rB = recOf('nba', NB, { away: 110, home: 116 });
const T = L0(['trackPick', 'cur', 'betOf', 'scoreDecided', 'settings'], { settings: { minConf: 60 } });
const tp = (t, rec, g, box = [], prop = false) => { if (T.err) return { err: T.err }; Object.assign(T.cur, { game: g, sport: rec.sport, key: `${rec.sport}:${g.id}`, livePeriods: g.periods || null, liveBox: box, liveTeamBox: [], liveInjuries: [], liveStats: g.stats || null }); try { return T.trackPick({ confidence: 70, reason: '', ...t }, prop, rec, g, box); } catch (e) { return { err: String(e) }; } };

// ===================================================================== NCAAW 1 — a sum with her points in it priced as a one-at-a-time count
{
  const S = L0(['propChance', 'COUNT_STAT']);
  const pra = { player: 'Dallas Loughridge', market: 'Points + Rebounds + Assists', line: '22.5', pick: 'under', projection: 21, range_low: 9, range_high: 33 }, pts = { ...pra, market: 'Points' };
  const a = S.err ? S.err : [S.propChance(pra, '22.5', false), S.propChance(pts, '22.5', false), S.propChance(pra, '28.5', false), S.propChance(pts, '28.5', false)];
  check('NCAAW 1: "Points + Rebounds + Assists" is priced as the points it mostly is (Under 22.5 read 64% beside Points\' 56% on the same numbers)', Array.isArray(a) && Math.abs(a[0] - a[1]) < 1e-9 && Math.abs(a[2] - a[3]) < 1e-9, a);
  const c = S.err ? null : ['Pts + Reb', 'Points & Assists', 'PRA', 'Rebounds + Assists', '3-Point Field Goals Made', 'Threes'].map(m => S.COUNT_STAT.test(m));
  check('…as are "Pts + Reb", "Points & Assists", "PRA"; "Rebounds + Assists" and threes stay counts', !!c && c.join() === 'false,false,false,true,true,true', c);
}

// ===================================================================== "Winning" read as an inning
{
  const S = L0(['cardCat']), c = S.err ? S.err : ['nhl', 'ncaam', 'nba'].map(sp => S.cardCat({ market: `${sp === 'nhl' ? 'DET' : 'TENN'} Winning Margin 1-5`, pick: 'No' }, false, sp).k);
  check('NHL 1 / NCAAM 2: "Winning Margin" is no part of the game ("winning" holds "inning": filed under PERIODS / Halves)', Array.isArray(c) && c.every(k => k !== 'part'), c);
  const i = S.err ? null : S.cardCat({ market: '1st Inning Total Runs', pick: 'Over 0.5' }, false, 'mlb').k;
  check('…an inning is still one (a guard)', i === 'part', i);
  check('…and the part tests that settle and stretch lines read it as a word too (PART_MARKET, PART_TOKENS)', /const PART_MARKET = \/half\|period\|quarter\|\\binnings\?\\b\|/.test(SRC) && /const PART_TOKENS = \/half\|quarter\|period\|\\binnings\?\\b\|/.test(SRC));
}

// ===================================================================== NCAAW 2 / NCAAM 1 — a yes / no total never followed
{
  const yes = { market: 'MICH to Score 80+ Points', pick: 'Yes', team: 'MICH', counts: 'score' }, no = { ...yes, pick: 'No' };
  const a = tp(yes, rW, gW('inprogress', 85, 48, 4, 6)), b = tp(yes, rW, gW('final', 93, 51, 4, 0)), c = tp(no, rW, gW('inprogress', 60, 40, 3, 5));
  check('NCAAW 2: "MICH to Score 80+ Points" · Yes is MICH’s Over 79.5 — won at 85 (it stayed "95% as read — not priced live yet" to the final)', a && a.done === 'won' && b && b.done === 'won', [tx(a), tx(b)]);
  check('…its No is priced live as the Under (60 with a quarter and a half to play: under half)', c && !c.done && c.p > 0.02 && c.p < 0.5, tx(c));
  const NM = { a: ['TENN', 'Tennessee', 'Volunteers'], h: ['PUR', 'Purdue', 'Boilermakers'] }, gN = gmOf('ncaam', NM, 401906856), rN = recOf('ncaam', NM, { away: 72, home: 76 });
  const d = tp({ market: 'TENN to Score 80+ Points', pick: 'No', team: 'TENN', counts: 'score' }, rN, gN('final', 63, 90, 2, 0));
  check('NCAAM 1: "TENN to Score 80+ Points" · No won when TENN finished on 63 (no ✓ / ✗ at the final)', d && d.done === 'won', tx(d));
  const e = tp({ market: 'Total Points 150+', pick: 'Yes', team: 'game', counts: 'score' }, rW, gW('inprogress', 60, 40, 3, 5)), f = tp({ market: '1st Half MICH 40+ Points', pick: 'Yes', team: 'MICH', counts: 'score' }, rW, gW('inprogress', 30, 20, 2, 5));
  check('…the game\'s ("Total Points 150+") and a half\'s ("1st Half MICH 40+ Points") the same way', e && !e.done && e.p > 0 && f && /1st half/.test(f.txt), [tx(e), tx(f)]);
  const R = L0(['readTruth']), F = { names: NM, REG: 2, final: [63, 90], played: [[30, 40], [33, 50]] };
  const rt = R.err ? R.err : [R.readTruth('TENN to score 80+ points', 'ncaam', F, ''), R.readTruth('PUR to score 80 or more points', 'ncaam', F, ''), R.readTruth('Both teams 60+ points', 'ncaam', F, ''), R.readTruth('Total points 150+', 'ncaam', F, '')];
  check('NCAAM 1: the final box settles a yes / no read of a side reaching a number ("TENN to score 80+ points": no; "PUR … 80 or more": yes; both 60+: yes; the game 150+: yes)', Array.isArray(rt) && rt.join() === 'false,true,true,true', rt);
}
// ===================================================================== NCAAW 3 / NBA 11 — "Race to 20 Points" never settled
{
  const race = { market: 'Race to 20 Points', pick: 'MICH', team: 'MICH', counts: 'score' };
  const a = tp(race, rW, gW('inprogress', 23, 10, 2, 9)), b = tp({ ...race, pick: 'MD', team: 'MD' }, rW, gW('final', 93, 51, 4, 0)), c = tp(race, rW, gW('inprogress', 10, 8, 1, 4));
  const gW2 = gmOf('ncaaw', NW, 401921999), b2 = tp({ ...race, pick: 'MD', team: 'MD' }, rW, gW2('final', 93, 51, 4, 0)); // (another game: nothing seen of it before its final)
  check('NCAAW 3: "Race to 20 Points" · MICH won once MICH had 20 and MD 10 (it stayed "73% as read" to the final); MD’s side lost at the final, MD on 51 and MICH on 93? — not without a frame (both past 20) or a sighting', a && a.done === 'won' && (!b2 || !b2.done), [tx(a), tx(b2)]);
  check('…(1.64.5, SAS @ CLE) but the same game, seen at 23-10 before both passed 20: MD\'s side is lost, said as seen', b && b.done === 'lost' && /seen at 23-10/.test(b.txt || ''), tx(b));
  check('…priced live from each side’s rate while neither has it (10-8 in the 1st: MICH ahead, over half)', c && !c.done && c.p > 0.5 && c.p < 0.95, tx(c));
  const F = L0(['trackPick', 'cur', 'frSee']);
  const fr = F.err ? null : (() => { F.frSee(401921855, { stats: { differential: { scrubFrames: [{ x: '0.000', awayScore: 0, homeScore: 0 }, { x: '0.150', awayScore: 18, homeScore: 10 }, { x: '0.175', awayScore: 23, homeScore: 12 }, { x: '0.400', awayScore: 46, homeScore: 28 }] } } });
    const g = gW('inprogress', 46, 28, 2, 0, 0, 'Half'); Object.assign(F.cur, { game: g, sport: 'ncaaw', key: 'ncaaw:401921855', livePeriods: null }); return [F.trackPick({ ...race, confidence: 73, reason: '' }, false, rW, g, []), F.trackPick({ ...race, pick: 'MD', team: 'MD', confidence: 60, reason: '' }, false, rW, g, [])]; })();
  check('…both past 20 when first seen: Real’s minute-by-minute frames (the /stats the live check reads) say who got there first — MICH 23-12 — won for MICH, lost for MD', !!fr && fr[0] && fr[0].done === 'won' && fr[1] && fr[1].done === 'lost', fr ? fr.map(tx) : F.err);
  const v = tp(race, rW, gW('final', 18, 15, 4, 0));
  check('…and neither by the end is void, never lost', v && v.done === 'void', tx(v));
}

// ===================================================================== NCAAW 4 / NCAAM 3 / NBA 11 — a side's winning margin, never priced
{
  const mb = (mk, pk, tm) => ({ market: mk, pick: pk, team: tm, counts: 'score' });
  const a = tp(mb('MICH Winning Margin 6-10', 'No', 'MICH'), rW, gW('final', 93, 51, 4, 0)), b = tp(mb('MICH Winning Margin 6-10', 'No', 'MICH'), rW, gW('inprogress', 60, 40, 3, 5)), c = tp(mb('MICH Winning Margin 1-5', 'Yes', 'MICH'), rW, gW('final', 70, 66, 4, 0));
  check('NCAAW 4: "MICH Winning Margin 6-10" · No won at +42 and is priced live at +20 (high); "1-5" · Yes won at +4 ("78% as read" to the final)', a && a.done === 'won' && b && !b.done && b.p > 0.8 && c && c.done === 'won', [tx(a), tx(b), tx(c)]);
  const d = tp(mb('BOS Winning Margin 11+', 'No', 'BOS'), rB, gB('final', 84, 94, 4, 0)), e = tp(mb('BOS Winning Margin 11+', 'No', 'BOS'), rB, gB('inprogress', 70, 76, 4, 6));
  check('NBA 11: "BOS Winning Margin 11+" · No won when BOS won by 10, and is priced live (BOS up 6, 6 minutes left: No likely)', d && d.done === 'won' && e && !e.done && e.p > 0.6 && e.p < 0.99, [tx(d), tx(e)]);
  const NM = { a: ['TENN', 'Tennessee'], h: ['PUR', 'Purdue'] }, gN = gmOf('ncaam', NM, 401906856), rN = recOf('ncaam', NM, { away: 72, home: 76 });
  const f = tp(mb('TENN Winning Margin 1-5', 'No', 'TENN'), rN, gN('inprogress', 20, 25, 1, 8));
  check('NCAAM 3: "TENN Winning Margin 1-5" · No is priced (TENN down 5 in the 1st half: No likely)', f && !f.done && f.p > 0.5 && f.p < 0.99, tx(f));
}

// ===================================================================== NHL 5 / NBA 4 — an exact margin, and the sides no-chasing reads
{
  const ex = { market: 'DET Winning Margin Exactly 1 Goal', pick: 'No', team: 'DET', counts: 'score' };
  const a = tp(ex, rH, gH('inprogress', 4, 3, 3, 8)), b = tp(ex, rH, gH('final', 5, 4, 4, 0, 0, 'OT')), c = tp(ex, rH, gH('final', 2, 3, 3, 0));
  check('NHL 5: "DET Winning Margin Exactly 1 Goal" · No is priced at 4-3 (it stayed "as read") and settled at the final — won when NYR won in OT, lost when DET won by 1', a && !a.done && a.p > 0.5 && b && b.done === 'won' && c && c.done === 'lost', [tx(a), tx(b), tx(c)]);
  const g = tp({ market: 'Winning Margin Exactly 1 Goal', pick: 'Yes', team: 'game', counts: 'score' }, rH, gH('final', 5, 4, 4, 0, 0, 'OT')), sd = T.err ? null : T.scoreDecided({ market: 'Winning Margin Exactly 1 Goal', pick: 'Yes', team: 'game' }, 'Yes', gH('inprogress', 4, 4, 4, 3, 0, 'OT'), NH, 'nhl');
  check('…the game’s own exact margin too, and the score settles it level in overtime (one goal decides it: exactly 1)', g && g.done === 'won' && sd === 'won', [tx(g), sd]);
  const S = L0(['whoSide', 'betOf', 'flipCheck', 'tagBets']);
  const ws = S.err ? S.err : [['SAS Winning Margin 11+', 'No', 'SAS'], ['SAS Winning Margin 1-5', 'No', 'SAS'], ['DET Winning Margin Exactly 1 Goal', 'No', 'DET']].map(([m, p, tm]) => S.whoSide({ market: m, pick: p, team: tm, counts: 'score' }, false, m.startsWith('DET') ? NH : NB, m.startsWith('DET') ? 'nhl' : 'nba'));
  check('NBA 4 / NHL 5: a margin answered No is no who-wins side (it was SAS’s / DET’s, and called a flip of the pre-game "BOS Winning Margin 11+" · No)', Array.isArray(ws) && ws.every(x => x === null), ws);
  const no = S.err ? null : S.whoSide({ market: 'SAS to Win', pick: 'No', team: 'SAS', counts: 'score' }, false, NB, 'nba');
  check('…"SAS to Win" · No is BOS’s side, as betOf has it (it came out SAS)', !!no && no.dir === 'h', no);
  const pre = { at: Date.now() - 7200e3, kind: 'pre', sport: 'nba', names: NB, pred: S.err ? {} : S.tagBets({ team_picks: [{ market: 'BOS Winning Margin 11+', pick: 'No', team: 'BOS', counts: 'score', confidence: 80 }], player_props: [] }, NB, 'nba') };
  const lv = { team_picks: [{ market: 'SAS Winning Margin 11+', pick: 'No', team: 'SAS', counts: 'score', confidence: 92 }, { market: 'SAS Winning Margin 1-5', pick: 'No', team: 'SAS', counts: 'score', confidence: 78 }], player_props: [] };
  let fc = null; try { fc = S.flipCheck(lv, [{ slot: 'pre', rec: pre }], () => 90, NB, 'nba'); } catch (e) { fc = String(e); }
  check('…so flipCheck calls neither in-game margin No a flip of it', Array.isArray(fc) && fc.length === 0 && !lv.team_picks.some(t => t.flip), [fc, lv.team_picks.map(t => t.flip)]);
}

// ===================================================================== NCAAW 5 / NHL 2 — a winner joined to a total, read as the moneyline
{
  const cb = { market: 'DET to Win & Over 5.5 Goals', pick: 'Yes', team: 'DET', counts: 'score' };
  const b = T.err ? T.err : T.betOf(cb, false, false, NH, 'nhl'), ml = tp({ market: 'Moneyline', pick: 'DET', team: 'DET', counts: 'score' }, rH, gH('inprogress', 1, 2, 2, 10)), c = tp(cb, rH, gH('inprogress', 1, 2, 2, 10));
  check('NHL 2: "DET to Win & Over 5.5 Goals" · Yes has no bet (it was DET’s moneyline: folded, priced and graded as one)', b === null, b);
  check('…and is priced as its two legs, below the moneyline alone (it read the moneyline’s own 55%)', c && !c.done && ml && c.p < ml.p - 0.05 && c.p > 0.05, [tx(c), tx(ml)]);
  const l = tp(cb, rH, gH('final', 5, 4, 4, 0, 0, 'OT')), w = tp(cb, rH, gH('final', 2, 4, 3, 0)), nw = tp({ ...cb, pick: 'No' }, rH, gH('final', 2, 4, 3, 0));
  check('…settled from the box: lost when NYR won 5-4, won at DET 4-2 (6 goals), its No the other way', l && l.done === 'lost' && w && w.done === 'won' && nw && nw.done === 'lost', [tx(l), tx(w), tx(nw)]);
  const p1 = tp({ market: 'Moneyline & Total', pick: 'BOS & Over 217.5', team: 'game', counts: 'score' }, rB, gB('final', 84, 94, 4, 0)), p2 = tp({ market: 'MICH & Over 147.5', pick: 'Yes', team: 'MICH', counts: 'score' }, rW, gW('inprogress', 60, 40, 3, 5));
  check('NCAAW 5: "Moneyline & Total" · "BOS & Over 217.5" lost on 178; "MICH & Over 147.5" · Yes priced live (it stayed "as read" all game)', p1 && p1.done === 'lost' && p2 && !p2.done && p2.p > 0.05 && p2.p < 0.95, [tx(p1), tx(p2)]);
  const bt = T.err ? null : T.betOf({ market: 'DET to Win and BTTS', pick: 'Yes', team: 'DET' }, false, false, NH, 'nhl'), mb = tp({ market: 'DET to Win and BTTS', pick: 'Yes', team: 'DET', counts: 'score' }, rH, gH('final', 1, 2, 3, 0));
  check('…"X to Win and BTTS" is no moneyline either (bet, and never settled as DET’s win)', bt === null && !(mb && mb.done), [bt, tx(mb)]);
}

// ===================================================================== NHL 3 — "Goal in the First 10 Minutes" never tracked or settled
{
  const gq = { market: 'Goal in the First 10 Minutes', pick: 'Yes', team: 'game', counts: 'score' };
  const a = tp(gq, rH, gH('inprogress', 1, 0, 1, 16, 41)), b = tp(gq, rH, gH('inprogress', 0, 0, 1, 15)), c = tp(gq, rH, gH('inprogress', 0, 0, 1, 5));
  check('NHL 3: "Goal in the First 10 Minutes" · Yes won at 1-0 with 3:19 played (it was "63% as read" through OT)', a && a.done === 'won', tx(a));
  check('…priced while the ten minutes run (0-0 after 5), lost once they are over at 0-0', b && !b.done && b.p > 0.1 && b.p < 0.9 && c && c.done === 'lost', [tx(b), tx(c)]);
  const F = L0(['trackPick', 'cur', 'frSee', 'scoreDecided']);
  const fr = F.err ? null : (() => { F.frSee(2026020510, { stats: { momentum: { scrubFrames: [{ x: '0.000', awayScore: 0, homeScore: 0 }, { x: '0.067', awayScore: 1, homeScore: 0 }, { x: '0.300', awayScore: 3, homeScore: 0 }] } } });
    const g = gH('final', 5, 4, 4, 0, 0, 'OT'); Object.assign(F.cur, { game: g, sport: 'nhl', key: 'nhl:2026020510', livePeriods: null }); return F.trackPick({ ...gq, confidence: 63, reason: '' }, false, rH, g, []); })();
  check('…and at the final, Real’s frames say the goal came at 4:00 — won (it said "Real’s box doesn’t settle this one")', fr && fr.done === 'won', tx(fr) || F.err);
  const sd = F.err ? null : [F.scoreDecided(gq, 'Yes', gH('inprogress', 1, 0, 1, 16, 41), NH, 'nhl'), F.scoreDecided(gq, 'Yes', gH('inprogress', 0, 0, 1, 5), NH, 'nhl'), F.scoreDecided(gq, 'No', gH('inprogress', 0, 0, 1, 15), NH, 'nhl')];
  check('…the score settles it on the card too (won at 1-0 inside them, lost at 0-0 after, open before)', !!sd && sd.join() === 'won,lost,', sd);
}

// ===================================================================== NBA 1 — "Both Teams 100+ Points" read as both teams to score
{
  const bq = { market: 'Both Teams 100+ Points', pick: 'Yes', team: 'game', counts: 'score' };
  const sd = T.err ? T.err : [T.scoreDecided(bq, 'Yes', gB('inprogress', 6, 3, 1, 10), NB, 'nba'), T.scoreDecided({ market: 'Both Teams to Score 2+ Goals', pick: 'Yes' }, 'Yes', { ...gB('inprogress', 1, 1, 1, 30), sport: 'soccer' }, NB, 'soccer'), T.scoreDecided(bq, 'Yes', gB('inprogress', 101, 100, 4, 3), NB, 'nba')];
  check('NBA 1: "Both Teams 100+ Points" · Yes is not won at 6-3, nor "Both Teams to Score 2+ Goals" at 1-1 — won once both have 100', Array.isArray(sd) && sd[0] === null && sd[1] === null && sd[2] === 'won', sd);
  const f = tp(bq, rB, gB('final', 84, 94, 4, 0)), l = tp(bq, rB, gB('inprogress', 6, 3, 1, 10)), k = T.err ? null : T.betOf(bq, false, false, NB, 'nba');
  check('…lost at the final 84-94 ("Real’s box doesn’t settle this one"), priced live, with a bet of its own (never btts|game)', f && f.done === 'lost' && l && !l.done && l.p > 0.2 && l.p < 0.95 && k && k.k !== 'btts|game' && /100/.test(k.k), [tx(f), tx(l), k]);
}

// ===================================================================== NBA 11 — "Highest Scoring Half" never settled
{
  const per = [{ label: '1st', awayTeamScore: 21, homeTeamScore: 28, sequence: 1 }, { label: '2nd', awayTeamScore: 19, homeTeamScore: 25, sequence: 2 }, { label: '3rd', awayTeamScore: 19, homeTeamScore: 18, sequence: 3 }, { label: '4th', awayTeamScore: 25, homeTeamScore: 23, sequence: 4 }];
  const hs = { market: 'Highest Scoring Half', pick: '2nd Half', team: 'game', counts: 'score' };
  const f = tp(hs, rB, { ...gB('final', 84, 94, 4, 0), periods: per }), l = tp(hs, rB, { ...gB('inprogress', 59, 71, 3, 0, 0, 'End 3rd'), periods: per.slice(0, 3) }), h1 = tp({ ...hs, pick: '1st Half' }, rB, { ...gB('final', 84, 94, 4, 0), periods: per });
  check('NBA 11: "Highest Scoring Half" · 2nd Half lost at the final (halves 93 and 85), the 1st Half won', f && f.done === 'lost' && h1 && h1.done === 'won', [tx(f), tx(h1)]);
  check('…priced in the 2nd half from the 1st half’s score', l && !l.done && l.p > 0.05 && l.p < 0.95, tx(l));
}

// ===================================================================== NHL 4 — a goalie's "Goals Against" never read
{
  const S = L0(['propValue']), gl = { player: { name: 'Cam Talbot' }, statValues: [{ label: 'toi', value: '58:12' }, { label: 'sv/s', value: '21/24' }, { label: 'sv%', value: '.875' }] };
  const v = S.err ? S.err : [S.propValue(gl, 'Goals Against'), S.propValue(gl, 'Saves'), S.propValue({ statValues: [{ label: 'ga', value: '2' }, { label: 'sv/s', value: '21/24' }] }, 'Goals Conceded')];
  check('NHL 4: a goalie’s "Goals Against" is shots − saves from his SV/S (21/24 → 3; it was "no box column for the market"); his own GA column first where there is one', Array.isArray(v) && v.join() === '3,21,2', v);
  const box = [{ playerId: 7, player: { firstName: 'Cam', lastName: 'Talbot', id: 7 }, teamId: 2, statValues: [{ label: 'toi', value: '40:00' }, { label: 'sv/s', value: '18/20' }] }];
  const r = tp({ player: 'Cam Talbot', market: 'Goals Against', line: '2.5', pick: 'under', projection: 2.6, range_low: 1, range_high: 4, confidence: 62 }, rH, gH('inprogress', 2, 3, 3, 20), box, true);
  check('…and the tracker follows it (2 against with a period to play, Under 2.5)', r && !r.done && r.p > 0.2 && r.p < 0.95 && /has 2/.test(r.txt), tx(r));
}

// ===================================================================== NBA 2 — Double-Double props never followed or settled
{
  const S = L0(['propValue']), bx = (p, r, a) => ({ player: { name: 'Victor Wembanyama' }, statValues: [{ label: 'min', value: '30:00' }, { label: 'pts', value: String(p) }, { label: 'reb', value: String(r) }, { label: 'ast', value: String(a) }, { label: 'stl', value: '1' }, { label: 'blk', value: '4' }] });
  const v = S.err ? S.err : [S.propValue(bx(22, 11, 3), 'Double-Double'), S.propValue(bx(22, 9, 3), 'Double Double'), S.propValue(bx(22, 11, 10), 'Triple-Double'), S.propValue(bx(22, 11, 3), 'Triple-Double')];
  check('NBA 2: "Double-Double" is a 0 / 1 from his box (22 / 11 → 1, 22 / 9 → 0; a triple-double three of them)', Array.isArray(v) && v.join() === '1,0,1,0', v);
  const proj = { player: 'Victor Wembanyama', team: 'SAS', stats: [{ stat: 'PTS', value: 26 }, { stat: 'REB', value: 12 }, { stat: 'AST', value: 3 }, { stat: 'STL', value: 1 }, { stat: 'BLK', value: 3 }] };
  const rP = { ...rB, pred: { ...rB.pred, player_projections: [proj] } }, dd = { player: 'Victor Wembanyama', market: 'Double-Double', line: '0.5', pick: 'over', projection: 0.78, range_low: 0, range_high: 1, confidence: 78 };
  const b1 = [{ playerId: 9, player: { firstName: 'Victor', lastName: 'Wembanyama', id: 9 }, teamId: 1, statValues: bx(14, 7, 1).statValues }];
  const a = tp(dd, rP, gB('inprogress', 50, 55, 2, 6), b1, true), w = tp(dd, rP, gB('inprogress', 70, 76, 3, 6), [{ ...b1[0], statValues: bx(20, 10, 2).statValues }], true);
  const u = tp({ ...dd, player: 'Victor Wembanyama', pick: 'under', confidence: 60 }, rP, gB('final', 84, 94, 4, 0), [{ ...b1[0], statValues: bx(30, 14, 2).statValues }], true);
  check('…priced live from his own projections (14 / 7 at half-time-ish: likely, not sure — it was "78% as read — not priced live yet")', a && !a.done && a.p > 0.4 && a.p < 0.99, tx(a));
  check('…won once he has it (20 / 10), and an Under lost at the final on 30 / 14 (it was "box doesn’t settle")', w && w.done === 'won' && u && u.done === 'lost', [tx(w), tx(u)]);
}

// ===================================================================== NBA 3 — a rung prop's safer line
{
  const S = L0(['fillAlts']);
  const mk = (market, line) => ({ player: 'Paul George', market, line, pick: 'over', projection: 3.2, range_low: 1, range_high: 5, confidence: 52 });
  const p = { player_props: [mk('3+ Threes', '3+'), mk('Threes', '3+')], team_picks: [] };
  let e = null; try { S.fillAlts(p, 'nba', 'SAS @ BOS', 60, 1, { n: 0 }); } catch (x) { e = String(x); }
  const [a, b] = p.player_props;
  check('NBA 3: "3+ Threes" · Over 3+ gets no safer line (it got "Over 0.5": shown "3+ Threes Over 0.5", one three graded under a 3+ name)', !S.err && !e && !a.alt_line, S.err || e || a.alt_line);
  check('…a rung in the line alone (market "Threes") still gets a safer line below the rung (a guard)', !!b.alt_line && (parseFloat(String(b.alt_line).replace(/^\D+/, '')) < 2.5), b.alt_line);
}

// ===================================================================== NBA 5 — a kept count prop on the cap's number
{
  const rL = { ...rB, kind: 'live', live: true, frac: 0.5, fracRaw: 0.5, at: Date.now() - 60e3 };
  const box = [{ playerId: 0, player: { firstName: 'Jayson', lastName: 'Tatum', id: 0 }, teamId: 2, statValues: [{ label: 'min', value: '24:00' }, { label: 'pts', value: '12' }, { label: 'reb', value: '3' }, { label: 'ast', value: '2' }] }];
  const kept = { player: 'Jayson Tatum', market: 'Rebounds', line: '4.5', pick: 'over', projection: 8.6, range_low: 5, range_high: 12, confidence: 95, at0: 3, own: 'carry', carry: { from: 'pre-game', conf: 72 } };
  const r = tp(kept, rL, gB('inprogress', 60, 66, 3, 12), box, true), ex = r && r.nums ? r.nums.have + r.nums.more : null;
  check('NBA 5: a kept "Rebounds Over 4.5" (95%, the cap) is on track for his projection 8.6 (it read ~7.7: a rate backed out of the capped 95%)', ex != null && Math.abs(ex - 8.6) < 0.3, [ex, tx(r)]);
  // (1.79.0 (M1), the ruling "one 'on track for' per stat": a reading's own counted row goes by its projection too, its confidence kept in the
  //  chance alone — anchorLive; only a reading made before 1.79.0 keeps the rate its confidence gave it)
  const neu = tp({ ...kept, own: undefined, carry: undefined, confidence: 80 }, rL, gB('inprogress', 60, 66, 3, 12), box, true), ex3 = neu && neu.nums ? neu.nums.have + neu.nums.more : null;
  check('…a row of the reading’s own under the cap goes by its projection since 1.79.0 (8.6, as the Projections tab)', ex3 != null && Math.abs(ex3 - 8.6) < 0.05, [ex3, tx(neu)]);
  const own = tp({ ...kept, own: undefined, carry: undefined, confidence: 80 }, { ...rL, ver: '1.70.12' }, gB('inprogress', 60, 66, 3, 12), box, true), ex2 = own && own.nums ? own.nums.have + own.nums.more : null;
  check('…a row of an older reading’s own under the cap still goes by its confidence (a guard)', ex2 != null && Math.abs(ex2 - 8.6) > 0.3, [ex2, tx(own)]);
}

// ===================================================================== NHL 10 — compatible lines folded as "the other side"
{
  const S = L0(['tagBets', 'sorted', 'foldedHtml', 'cur', 'settings'], { settings: { minConf: 60 } });
  const T0 = (market, pick, confidence, team) => ({ market, pick, confidence, team, counts: 'score', reason: '' });
  let r = null, h = '';
  try { const p = S.tagBets({ team_picks: [T0('Puck Line', 'DET +1.5', 90, 'DET'), T0('Puck Line', 'NYR +1.5', 84, 'NYR'), T0('Total Goals', 'Over 2.5', 95, 'game'), T0('Total Goals', 'Under 9.5', 93, 'game'), T0('Moneyline', 'DET', 70, 'DET'), T0('Moneyline', 'NYR', 62, 'NYR')], player_props: [] }, NH, 'nhl'); r = S.sorted(p.team_picks); h = S.foldedHtml(r, false).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); } catch (e) { r = { err: String(e) }; }
  const w = r && r.folded ? Object.fromEntries(r.folded.map(f => [f.t.pick, f.why])) : r;
  check('NHL 10: "Puck Line NYR +1.5" and "Under 9.5" fold into DET +1.5 / Over 2.5 as lines that can both win, never "the other side" (the moneyline’s NYR still is)', w && w['NYR +1.5'] === 'mid' && w['Under 9.5'] === 'mid' && w.NYR === 'side', w);
  check('…and the panel says so', /NYR \+1\.5 84%, another line of the same market as DET \+1\.5 \(90%\)\. The two can both win/.test(h) && !/NYR \+1\.5 84%(?: —|,) the other side/.test(h), h.slice(0, 300));
}

// ===================================================================== NHL 11 — a review that grades nothing throws away the box's results
const nhl11 = (async () => {
  const XHR = { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, quick = (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)));
  const st = { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
  const start = Date.now() - 4 * 3600e3, end = start + 2.6 * 3600e3;
  const fin = { id: 2026020510, sport: 'nhl', status: 'closed', isClosed: true, isPostProcessed: true, period: 3, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 4,
    awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'NYR', name: 'Rangers' }, homeTeam: { id: 2, key: 'DET', name: 'Red Wings' }, dateTime: new Date(start).toISOString(), gameEndDateTime: new Date(end).toISOString() };
  const periods = [['1st', 1, 1], ['2nd', 0, 2], ['3rd', 1, 1]].map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h }));
  const f = async url => { const p = new URL(url).pathname, body = /\/light$/.test(p) ? { game: fin } : /\/stats$/.test(p) ? { playerBoxScores: [], gameBoxScore: { periods, teamBoxScores: [] } } : /^\/comments\//.test(p) ? { comments: [] } : {};
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
  const R = L0(['gradeOne', 'wrappedFetch', 'diag'], st, { fetch: f, win: XHR, setTimeout: quick, claude: () => ({ picks: [], projections: [], misses: [], reads: [], summary: 's', playbook: [] }) });
  if (R.err) return check('NHL 11: the box’s results kept for picks the review leaves out', false, R.err);
  const T0 = (market, pick, team, confidence) => ({ market, pick, team, counts: 'score', confidence, reason: 'r' });
  const key = 'pred:nhl:2026020510';
  st[key] = { at: start - 3600e3, kind: 'pre', sport: 'nhl', label: 'NYR @ DET', names: NH, bar: 60, start: new Date(start).toISOString(), sections: ['GAME'],
    pred: { projected_points: { away: 2.6, home: 3.2 }, winner: { team: 'DET', win_probability: 58 }, team_picks: [T0('Moneyline', 'DET', 'DET', 64), T0('Total Goals', 'Under 5.5', 'game', 70)], player_props: [] } };
  try { await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); const ok = await R.gradeOne(key, st[key]);
    const g2 = st[key].graded, P = ref => g2?.picks?.find(p => p.ref === ref);
    check('NHL 11: a review that grades nothing keeps the box’s own results ("Moneyline DET" won, "Under 5.5" lost on 6 — Results went from the box’s 28-9 to "0-0")', ok && P('T1')?.result === 'win' && P('T1')?.byBox === 'only' && P('T2')?.result === 'loss' && P('W')?.result === 'win' && g2.wins === 2 && g2.losses === 1, g2 && { picks: g2.picks, w: g2.wins, l: g2.losses });
  } catch (e) { check('NHL 11: the box’s results kept for picks the review leaves out', false, String(e)); }
})();

// ===================================================================== the review of 1.63.4 — each finding a check that fails on de8eff4
{
  const NS = { a: ['ARS', 'Arsenal', 'Arsenal'], h: ['CHE', 'Chelsea', 'Chelsea'] }, gS = gmOf('soccer', NS, 777), rS = recOf('soccer', NS, { away: 1.3, home: 1.5 });
  const sdc = (t, g, names) => { if (T.err) return T.err; try { return T.scoreDecided(t, t.pick, g, names, g.sport); } catch (e) { return String(e); } };
  // #1 a player's yes / no "N+" read as the score's total
  const a1 = tp({ market: 'Wembanyama to Score 30+ Points', pick: 'Yes', team: 'game', counts: 'score' }, rB, gB('inprogress', 40, 30, 2, 5)), b1 = tp({ market: 'Will a player score 40+ points', pick: 'Yes', team: 'game', counts: 'score' }, rB, gB('inprogress', 100, 90, 4, 5)), c1 = tp({ market: 'Haaland 2+ Goals', pick: 'No', team: 'game', counts: 'score' }, rS, gS('inprogress', 1, 1, 2, 60));
  check('review #1: a player\'s yes / no is never the score\'s total ("Wembanyama to Score 30+ Points" · Yes won at 40-30, "Will a player score 40+ points" won at 190, "Haaland 2+ Goals" · No lost at 1-1)', !(a1 && a1.done) && !(b1 && b1.done) && !(c1 && c1.done), [tx(a1), tx(b1), tx(c1)]);
  const d1 = tp({ market: 'MICH to Score 80+ Points', pick: 'Yes', team: 'MICH', counts: 'score' }, rW, gW('inprogress', 85, 48, 4, 6));
  check('…a side\'s still is (a guard: "MICH to Score 80+ Points" · Yes won at 85)', d1 && d1.done === 'won', tx(d1));
  // #2 a team total in an "Over/Under" market read as a winner joined to a total
  const a2 = tp({ market: 'MICH Team Points Over/Under', pick: 'MICH Under 80.5', team: 'MICH', counts: 'score' }, rW, gW('inprogress', 60, 40, 3, 5)), b2 = tp({ market: 'Team Total Over/Under', pick: 'DET Over 3.5', team: 'DET', counts: 'score' }, rH, gH('inprogress', 5, 4, 3, 5));
  check('review #2: "Team Total Over/Under" · "MICH Under 80.5" is MICH\'s total (it was lost at 60-40 as MICH to win and the game Under 80.5); "DET Over 3.5" won on DET\'s 4', a2 && !a2.done && a2.p < 0.5 && !/to win/.test(a2.txt) && b2 && b2.done === 'won', [tx(a2), tx(b2)]);
  const c2 = tp({ market: 'Moneyline & Total', pick: 'MICH & Over 147.5', team: 'MICH', counts: 'score' }, rW, gW('inprogress', 60, 40, 3, 5));
  check('…"Moneyline & Total" · "MICH & Over 147.5" still prices the two legs (a guard)', c2 && /to win/.test(c2.txt || ''), tx(c2));
  // #3 first N minutes with a line of its own
  const a3 = tp({ market: 'Under 0.5 Goals in the First 10 Minutes', pick: 'Yes', team: 'game', counts: 'score' }, rH, gH('inprogress', 0, 0, 1, 8)), b3 = tp({ market: 'Over 1.5 Goals in the First 10 Minutes', pick: 'Yes', team: 'game', counts: 'score' }, rS, gS('inprogress', 1, 0, 1, 5)), c3 = tp({ market: 'MICH 10+ Points in the First 5 Minutes', pick: 'Yes', team: 'MICH', counts: 'score' }, rW, gW('inprogress', 2, 0, 1, 8));
  const d3 = sdc({ market: 'Under 0.5 Goals in the First 10 Minutes', pick: 'Yes' }, gH('inprogress', 0, 0, 1, 8), NH), e3 = sdc({ market: 'Over 1.5 Goals in the First 10 Minutes', pick: 'Yes' }, gH('inprogress', 1, 0, 1, 15), NH);
  check('review #3: a first-N-minutes question with a line of its own is not "a goal in them" ("Under 0.5 …" · Yes was lost at 0-0, "Over 1.5 …" won on one goal, "MICH 10+ Points in the First 5 Minutes" won on a basket) — the tracker and scoreDecided', !(a3 && a3.done) && !(b3 && b3.done) && !(c3 && c3.done) && !d3 && !e3, [tx(a3), tx(b3), tx(c3), d3, e3]);
  const f3 = tp({ market: 'Goal in the First 10 Minutes', pick: 'Yes', team: 'game', counts: 'score' }, rH, gH('inprogress', 1, 0, 1, 15));
  check('…a plain "Goal in the First 10 Minutes" still settles (a guard)', f3 && f3.done === 'won', tx(f3));
  // #4 scoreDecided's race read a stat's race from the score
  const a4 = sdc({ market: 'Race to 10 Rebounds', pick: 'MICH' }, gW('inprogress', 12, 4, 1, 4), NW), b4 = sdc({ market: 'Race to 3 Corners', pick: 'ARS', counts: 'corners' }, gS('inprogress', 3, 0, 2, 60), NS), c4 = sdc({ market: 'Race to 20 Points', pick: 'MICH' }, gW('inprogress', 23, 10, 2, 9), NW);
  check('review #4: scoreDecided never settles a race to N rebounds / corners from the score ("Race to 10 Rebounds" was won at 12-4 in points); the score\'s race still is', !a4 && !b4 && c4 === 'won', [a4, b4, c4]);
  // #5 readTruth's 'score n or more' on a part, a race, a player
  const R = L0(['readTruth']), F = { names: NW, REG: 4, final: [93, 51], played: [[26, 16], [20, 12], [21, 11], [26, 12]] };
  const rt = R.err ? R.err : ['MD to score 20+ points in every quarter', 'MICH to score 30+ points in a quarter', 'MD first to score 20 points', 'Haaland to score 2+ goals in the match'].map(m => R.readTruth(m, 'ncaaw', F, ''));
  check('review #5: the final box never answers a "score N or more" about a part, a race or a player (every quarter: true at 16/12/11/12; a quarter: true at 26 best; first to 20: true) — the review\'s', Array.isArray(rt) && rt.every(v => v == null), rt);
  const rt2 = R.err ? null : R.readTruth('TENN to score 80+ points', 'ncaam', { names: { a: ['TENN', 'Tennessee'], h: ['PUR', 'Purdue'] }, REG: 2, final: [63, 90], played: [[30, 40], [33, 50]] }, '');
  check('…a side\'s still is (a guard)', rt2 === false, rt2);
  // #6 the NHL's level overtime settled a 60-minute margin
  const a6 = sdc({ market: 'Winning Margin Exactly 1 Goal (60 Minutes)', pick: 'Yes' }, gH('inprogress', 3, 3, 4, 3), NH), b6 = sdc({ market: 'Winning Margin Exactly 1 Goal', pick: 'Yes' }, gH('inprogress', 3, 3, 4, 3), NH);
  check('review #6: level in overtime, a 60-minute margin is not settled by the overtime (it was won; regulation ended level); the whole game\'s still is', !a6 && b6 === 'won', [a6, b6]);
  // #8 WIN_COMBO took any digit for another question
  const a8 = tp({ market: 'Moneyline 2-Way (incl. OT and Shootout)', pick: 'DET', team: 'DET', counts: 'score' }, rH, gH('inprogress', 1, 2, 3, 5));
  check('review #8: "Moneyline 2-Way (incl. OT and Shootout)" · DET is the moneyline (it was null: the "2" taken for a joined question)', a8 && !a8.done && a8.p > 0.7, tx(a8));
  // lower: a race in goals priced on a normal
  const a9 = tp({ market: 'Race to 3 Goals', pick: 'ARS', team: 'ARS', counts: 'score' }, rS, gS('inprogress', 2, 1, 2, 60));
  const lam = (() => { const z = tp({ market: 'ARS Team Total', pick: 'Over 2.5', team: 'ARS', counts: 'score' }, rS, gS('inprogress', 2, 1, 2, 60)); return z && !z.done ? -Math.log(1 - z.p) : null; })();
  const lamO = (() => { const z = tp({ market: 'CHE Team Total', pick: 'Over 1.5', team: 'CHE', counts: 'score' }, rS, gS('inprogress', 2, 1, 2, 60)); return z && !z.done ? -Math.log(1 - z.p) : null; })();
  const exact = lam && lamO ? (() => { const L = lam + lamO, q = lam / L; return q * (1 - Math.exp(-L)) + q * (1 - q) * (1 - Math.exp(-L) * (1 + L)); })() : null;
  check('review (lower): "Race to 3 Goals" · ARS at 2-1 is priced exactly on the goals still needed (Poisson) — it was 17.9% on a normal', a9 && !a9.done && exact != null && Math.abs(a9.p - exact) < 0.03, [tx(a9), exact]);
}

// ===================================================================== the second review of 1.63.4 — each finding a check that fails on 600357a
{
  const sdc = (t, g, names) => { if (T.err) return T.err; try { return T.scoreDecided(t, t.pick, g, names, g.sport); } catch (e) { return String(e); } };
  // #1 WIN_COMBO: a whole number joined to the win is another question ("2-Way" only is not)
  const a1 = ['DET to Win & 6 Goals or More', 'DET to Win and 6 or More Goals', 'DET to Win & Exactly 5 Goals'].map(m => [tp({ market: m, pick: 'Yes', team: 'DET', counts: 'score' }, rH, gH('final', 1, 3, 3, 0)), tp({ market: m, pick: 'Yes', team: 'DET', counts: 'score' }, rH, gH('inprogress', 1, 3, 3, 8))]);
  check('review 2 #1: "DET to Win & 6 Goals or More" · Yes is no moneyline (it was won at DET 3-1, 4 goals, and priced 97.7% live as DET\'s win)', a1.every(([f, l]) => !(f && f.done) && !(l && !l.err && l.p > 0.9)), a1.map(x => x.map(tx)));
  const b1 = T.err ? T.err : ['DET to Win 1st Half & Match', '1st Period Winner and Match Winner', '1st Half Winner & 2nd Half Winner'].map(m => T.betOf({ market: m, pick: /Winner$/.test(m) ? 'DET' : 'Yes', team: 'DET', counts: 'score' }, false, false, NH, 'nhl'));
  const c1 = T.err ? null : T.betOf({ market: '1st Half Moneyline', pick: 'DET', team: 'DET', counts: 'score' }, false, false, NH, 'nhl'), d1 = tp({ market: 'Moneyline 2-Way (incl. OT and Shootout)', pick: 'DET', team: 'DET', counts: 'score' }, rH, gH('inprogress', 1, 2, 3, 5));
  check('…a part\'s win joined to the match\'s has no bet (it was the 1st half\'s / 1st period\'s moneyline); the 1st half\'s own and "Moneyline 2-Way" stay (guards)', Array.isArray(b1) && b1.every(b => b === null) && !!c1 && d1 && !d1.done && d1.p > 0.7, [b1, c1, tx(d1)]);
  // #3 a race the score answers: points, goals, runs, or no unit
  const NF = { a: ['KC', 'Kansas City Chiefs', 'Chiefs'], h: ['BUF', 'Buffalo Bills', 'Bills'] }, gF = gmOf('nfl', NF, 99), rF = recOf('nfl', NF, { away: 24, home: 21 });
  const NM = { a: ['NYY', 'New York Yankees', 'Yankees'], h: ['BOS', 'Boston Red Sox', 'Red Sox'] }, gM = gmOf('mlb', NM, 98);
  const a3 = sdc({ market: 'Race to 2 Touchdowns', pick: 'KC', team: 'KC', counts: 'score' }, gF('inprogress', 7, 0, 1, 5), NF), b3 = tp({ market: 'Race to 2 Touchdowns', pick: 'KC', team: 'KC', counts: 'score' }, rF, gF('inprogress', 7, 0, 1, 5)), c3 = sdc({ market: 'Race to 5 Hits', pick: 'NYY', team: 'NYY', counts: 'score' }, gM('inprogress', 5, 1, 6, 0), NM);
  const d3 = sdc({ market: 'Race to 20 Points', pick: 'MICH', team: 'MICH', counts: 'score' }, gW('inprogress', 23, 10, 2, 9), NW), e3 = sdc({ market: 'Race to 10', pick: 'KC', team: 'KC', counts: 'score' }, gF('inprogress', 10, 3, 1, 5), NF);
  check('review 2 #3: a race to N touchdowns / hits is not the score\'s ("Race to 2 Touchdowns" · KC was won at 7-0 on one touchdown, "Race to 5 Hits" at 5-1 in runs); points and no unit still are', !a3 && !(b3 && b3.done) && !c3 && d3 === 'won' && e3 === 'won', [a3, tx(b3), c3, d3, e3]);
  // #4 regulation in other words
  const a4 = ['Winning Margin Exactly 1 Goal (Regular Time)', 'Winning Margin Exactly 1 Goal (Reg. Time)', 'Winning Margin Exactly 1 Goal - 3 Way'].map(m => [sdc({ market: m, pick: 'Yes' }, gH('inprogress', 3, 3, 4, 3, 0, 'OT'), NH), tp({ market: m, pick: 'Yes', team: 'game', counts: 'score' }, rH, gH('inprogress', 3, 3, 4, 3, 0, 'OT'))]);
  check('review 2 #4: "(Regular Time)", "(Reg. Time)", "- 3 Way" are regulation\'s — never settled by the NHL\'s overtime (it was won at 3-3 in OT: regulation ended level)', a4.every(([s1, t1]) => !s1 && !(t1 && t1.done === 'won')), a4.map(([s1, t1]) => [s1, tx(t1)]));
  // #5 a player's yes / no "N+" is no total anywhere: the tile, the totals bar, the bet; and the wordings the subject check lost
  const S5 = L0(['totRow', 'ynTile', 'tagBets', 'kNames']); let r5 = S5.err;
  if (!r5) {
    const pred = { team_picks: [{ market: 'Wembanyama to Score 30+ Points', pick: 'Yes', team: 'game', counts: 'score', confidence: 70 }, { market: 'Will a player score 40+ points', pick: 'Yes', team: 'game', counts: 'score', confidence: 70 }, { market: 'SAS to Score 120+ Points', pick: 'Yes', team: 'SAS', counts: 'score', confidence: 70 }], player_props: [{ player: 'Victor Wembanyama', market: 'Points', line: '29.5', pick: 'over', confidence: 70 }] };
    try { S5.tagBets(pred, NB, 'nba'); const kn = S5.kNames({ sport: 'nba', names: NB, pred }); r5 = pred.team_picks.map(t => [S5.totRow(t), S5.ynTile(t.market, t.pick, kn)]); } catch (e) { r5 = String(e); }
  }
  check('review 2 #5: "Wembanyama to Score 30+ Points" · Yes and "Will a player score 40+ points" · Yes are no total (the Total tile read Over 29.5 / 39.5, held to the totals bar, in "Wait for the drop"); "SAS to Score 120+ Points" still is', Array.isArray(r5) && r5[0][0] === false && !/^Over/.test(r5[0][1]) && r5[1][0] === false && !/^Over/.test(r5[1][1]) && r5[2][0] === true && r5[2][1] === 'Over 119.5', r5);
  const a5 = tp({ market: 'Will there be 6+ goals', pick: 'Yes', team: 'game', counts: 'score' }, rH, gH('inprogress', 3, 4, 3, 5)), b5 = tp({ market: 'Home Team 120+ Points', pick: 'Yes', team: 'BOS', counts: 'score' }, rB, gB('inprogress', 90, 121, 4, 5));
  check('…"Will there be 6+ goals" and "Home Team 120+ Points" are the score\'s again (both untracked on 600357a)', a5 && a5.done === 'won' && b5 && b5.done === 'won', [tx(a5), tx(b5)]);
  // review 3 #1: "home" / "away" are filler only when the pick's team is that side
  const c5 = tp({ market: 'Home Team 120+ Points', pick: 'Yes', team: 'game', counts: 'score' }, rB, gB('final', 95, 100, 4, 0)), d5 = tp({ market: 'Away Team to Score 2+ Goals', pick: 'Yes', team: 'game', counts: 'score' }, rH, gH('final', 0, 3, 3, 0));
  check('review 3 #1: "Home Team 120+ Points" · Yes with team \'game\' is not the game\'s total (it was won on 195 when BOS had 100), nor "Away Team to Score 2+ Goals" on DET\'s 3', !(c5 && c5.done === 'won') && !(d5 && d5.done === 'won'), [tx(c5), tx(d5)]);
  // review 3 #2: a player whose surname is a side's city
  const NDW = { a: ['DAL', 'Dallas Mavericks', 'Mavericks', 'Dallas'], h: ['WAS', 'Washington Wizards', 'Wizards', 'Washington'] };
  const S6 = L0(['totRow', 'ynTile', 'tagBets', 'kNames']); let r6 = S6.err;
  if (!r6) {
    const pred = { team_picks: [{ market: 'P.J. Washington 15+ Points', pick: 'Yes', team: 'game', counts: 'score', confidence: 70 }, { market: 'Washington to Score 110+ Points', pick: 'Yes', team: 'WAS', counts: 'score', confidence: 70 }], player_props: [{ player: 'P.J. Washington', market: 'Points', line: '14.5', pick: 'over', confidence: 70 }] };
    try { S6.tagBets(pred, NDW, 'nba'); const kn = S6.kNames({ sport: 'nba', names: NDW, pred }); r6 = pred.team_picks.map(t => [S6.totRow(t), S6.ynTile(t.market, t.pick, kn)]); } catch (e) { r6 = String(e); }
  }
  check('review 3 #2: "P.J. Washington 15+ Points" · Yes at DAL @ WAS is his, no total (his surname went out with the city: the Total tile read Over 14.5); "Washington to Score 110+ Points" still is the side\'s', Array.isArray(r6) && r6[0][0] === false && !/^Over/.test(r6[0][1] || '') && r6[1][0] === true && r6[1][1] === 'Over 109.5', r6);
  // review 3 #3: readings saved before yn_np are tagged again
  { const m = /const BETS_V = (\d+)/.exec(SRC); check('review 3 #3: BETS_V is raised, so a reading saved before this build is tagged again and its player "N+" gets yn_np', !!m && +m[1] >= 4, m && m[1]); }
  // review 3 #4: punctuation before the unit
  const a7 = ['Race to 2 - Touchdowns', 'Race To 2: Touchdowns', 'Race to 5 \u2013 Hits'].map(mk => sdc({ market: mk, pick: 'KC', team: 'KC', counts: 'score' }, gF('inprogress', 7, 0, 1, 5), NF));
  const b7 = sdc({ market: 'Race to 20 - Points', pick: 'MICH', team: 'MICH', counts: 'score' }, gW('inprogress', 23, 10, 2, 9), NW);
  check('review 3 #4: "Race to 2 - Touchdowns", "Race To 2: Touchdowns", "Race to 5 – Hits" are not the score\'s (won at 7-0); "Race to 20 - Points" still is', a7.every(x => !x) && b7 === 'won', [a7, b7]);
}

nhl11.then(() => {
  console.log(`${n} checks, ${bad} wrong`);
  if (bad) process.exitCode = 1;
});
