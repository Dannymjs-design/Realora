// 1.63.5 — the Saturday morning watch: Leeds 0-0 Liverpool followed through the panel by an agent. Each defect it found, with a check that
// fails on the build before the fix. Plain Node: node tests/v1635_unit.js (V1635_FILE=<an older script> to run the checks against it).
// The games and numbers below are made up, shaped like Real's feed and the watched game.
'use strict';
const { load } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.V1635_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const L0 = (names, store = {}, opts = {}) => { try { return load(names, store, { file: FILE, ...opts }); } catch (e) { return { err: String(e).slice(0, 200) }; } };
const tx = r => (r && !r.err ? `${r.done || Math.round(r.p * 1000) / 10 + '%'} ${r.txt}` : r && r.err);
const tryV = f => { try { return f(); } catch (e) { return { err: String(e).slice(0, 200) }; } };

const NM = { a: ['LEE', 'Leeds', 'Leeds United'], h: ['LIV', 'Liverpool'] };
const gS = (st, a, h, per, m, s = 0, pn) => ({ id: 60609, sport: 'soccer', season: 2027, status: st, isClosed: st === 'final', period: per, periodName: pn || (per >= 2 ? '2nd Half' : '1st Half'), timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 8, homeTeamId: 10, awayTeam: { key: 'LEE', name: 'Leeds' }, homeTeam: { key: 'LIV', name: 'Liverpool' }, dateTime: new Date(Date.now() - 2 * 3600e3).toISOString() });
const recS = (pp = { away: 1.06, home: 1.66 }, extra = {}) => ({ sport: 'soccer', label: 'LEE @ LIV', kind: 'pre', at: Date.now() - 3 * 3600e3, frac: 1, fracRaw: 1, names: NM, pred: { projected_points: pp, period_points: [{ period: 'H1', away: 0.53, home: 0.83 }, { period: 'H2', away: 0.53, home: 0.83 }], team_picks: [], player_props: [], player_projections: [], ...extra } });
const T = L0(['trackPick', 'cur', 'betOf', 'scoreDecided', 'settings'], { settings: { minConf: 60, totalsHigh: false } });
const tp = (t, rec, g, box = [], prop = false, tb = []) => { if (T.err) return { err: T.err }; Object.assign(T.cur, { game: g, sport: 'soccer', key: `soccer:${g.id}`, livePeriods: g.periods || null, liveBox: box, liveTeamBox: tb, liveInjuries: [], liveStats: null }); try { return T.trackPick({ confidence: 70, reason: '', ...t }, prop, rec, g, box); } catch (e) { return { err: String(e).slice(0, 200) }; } };

// ===================================================================== 1 — a rung prop beside its own line; a count's safer line by Poisson
{
  const S = L0(['betOf']);
  const a = { player: 'Florian Wirtz', market: '2+ Shots on Target', line: '1.5', pick: 'under', confidence: 88 };
  const b = { player: 'Florian Wirtz', market: 'Shots on Target', line: '0.5', pick: 'under', confidence: 55, alt_line: 'Under 1.5', alt_confidence: 79 };
  const k = S.err ? S.err : [S.betOf(a, true, false, null, 'soccer'), S.betOf(b, true, true, null, 'soccer')];
  check('1: "Wirtz 2+ Shots on Target Under 1.5" and "Shots on Target · Under 1.5" (its safer line) are one bet — the rung that IS the line is no part of the question', Array.isArray(k) && !!k[0] && !!k[1] && k[0].k === k[1].k && k[0].d === k[1].d && k[0].l === k[1].l, k);
  const c = S.err ? null : S.betOf({ ...a, market: '3+ Shots on Target' }, true, false, null, 'soccer');
  check('…a rung that is another number than the line keeps its own key (a guard)', Array.isArray(k) && !!c && c.k !== k[1].k, [c, k[1]]);
  const F = L0(['fillAlts', 'propChance', '~altAs'], { settings: { minConf: 60 } }), as = t => (F.altAs ? F.altAs(t) : t); // (feedback batch, Dec 27 2026: the safer line at the count's measured spread, altAs)
  const p = { player_props: [
    { player: 'Florian Wirtz', market: 'Shots on Target', line: '0.5', pick: 'under', confidence: 55, projection: 0.6, range_low: 0, range_high: 2 },
    { player: 'Florian Wirtz', market: 'Shots', line: '1.5', pick: 'over', confidence: 50, projection: 1.68, range_low: 0, range_high: 4 } ], team_picks: [] };
  const r = F.err ? F.err : tryV(() => { F.fillAlts(p, 'soccer', 'x', 60); return p.player_props.map(t => [t.alt_line, t.alt_confidence, Math.round(100 * F.propChance(as(t), t.alt_line, /over/i.test(t.alt_line || '')))]); });
  check('1: a counted prop\'s safer line is priced as the tracker prices it (a count: SoT Under 1.5 at a 0.6 projection ≈ 86 to 88%, not a normal\'s number)', Array.isArray(r) && r.every(x => x[0] && Math.abs(x[1] - x[2]) <= 2) && r[0][0] === 'Under 1.5', r);
}

// ===================================================================== 2 — a yes / no total folded with the same over / under
{
  const S = L0(['sorted', 'tagBets', 'settings'], { settings: { minConf: 60, totalsHigh: false } });
  const P = { team_picks: [{ market: 'Over 2.5 Total Goals', pick: 'No', team: 'game', counts: 'score', confidence: 68, reason: 'r', against: 'a' }, { market: 'Total Goals', pick: 'Under 2.5', team: 'game', counts: 'score', confidence: 70, reason: 'r', against: 'a' }], player_props: [] };
  const o = S.err ? S.err : tryV(() => { S.tagBets(P, NM, 'soccer'); const z = S.sorted(P.team_picks, 60); return { show: z.show.map(t => `${t.market} · ${t.pick}`), folded: z.folded.map(f => `${f.t.market} · ${f.t.pick} (${f.why})`) }; });
  check('2: "Over 2.5 Total Goals · No" and "Total Goals · Under 2.5" — one bet, one row (the other folded under it)', !!o && Array.isArray(o.show) && o.show.length === 1 && o.folded.length === 1, o);
  const P2 = { team_picks: [{ market: 'Over 2.5 Total Goals', pick: 'No', team: 'game', counts: 'score', confidence: 68, reason: 'r', against: 'a' }, { market: 'Total Goals', pick: 'Over 2.5', team: 'game', counts: 'score', confidence: 62, reason: 'r', against: 'a' }], player_props: [] };
  const o2 = S.err ? S.err : tryV(() => { S.tagBets(P2, NM, 'soccer'); const z = S.sorted(P2.team_picks, 60); return { show: z.show.map(t => `${t.market} · ${t.pick}`), why: z.folded.map(f => f.why) }; });
  check('…and its Over the other side of it, folded as the other side', !!o2 && Array.isArray(o2.show) && o2.show.length === 1 && o2.why.join() === 'side', o2);
  const P3 = { team_picks: [{ market: 'Lionel Messi 2+ Shots', pick: 'No', team: 'game', confidence: 68, reason: 'r', against: 'a' }], player_props: [{ player: 'Lionel Messi', market: 'Shots', line: '1.5', pick: 'under', confidence: 66 }] };
  const o3 = S.err ? S.err : tryV(() => { S.tagBets(P3, NM, 'soccer'); return P3.team_picks[0].yn_bet || null; });
  check('…a player\'s yes / no "N+" gets no total\'s bet (a guard)', o3 === null || o3 === undefined, o3);
}

// ===================================================================== 3 — a yes / no total inside its likely range
{
  const S = L0(['rangeCheck', 'totSide', 'settings'], { settings: { minConf: 60, totalsHigh: true } });
  const t = { market: 'Over 2.5 Total Goals', pick: 'No', team: 'game', counts: 'score', confidence: 88, reason: 'r', against: 'a' };
  const sd = S.err ? S.err : tryV(() => S.totSide(t, false));
  check('3: a yes / no total has its side and line (Over 2.5 · No → Under 2.5)', !!sd && sd.over === false && sd.L === 2.5, sd);
  const P = { team_picks: [t] };
  const r = S.err ? S.err : tryV(() => { S.rangeCheck(P, 60, () => [0, 3], () => 95, null); return { in_range: t.in_range || null, alt: t.alt_pick || '' }; });
  check('…inside its range (0–3) it is marked in_range — and gets no safer line of its own (its question has none)', !!r && Array.isArray(r.in_range) && r.in_range[1] === 3 && !r.alt, r);
}

// ===================================================================== 4 — a kept prop priced from the earlier reading's whole-game projection
{
  const S = L0(['carryEarlier', 'settings'], { settings: { minConf: 60, totalsHigh: false } });
  const rec = recS();
  const old = { player: 'Alexis Mac Allister', team: 'LIV', market: 'Shots', line: '0.5', pick: 'over', confidence: 81, projection: 1.4, range_low: 0, range_high: 3, reason: 'r', against: 'a' };
  const run = anch => { const pred2 = { projected_points: { away: 0.4, home: 0.8 }, team_picks: [], player_props: [], player_projections: [] };
    const o = S.carryEarlier(pred2, [{ t: old, isProp: true, r: rec, done: null }], { T: 60, sport: 'soccer', names: NM, cap: 95, price: () => 81, state: () => null, proj: () => ({ projection: null }), at0: () => null, anchored: () => anch });
    return { kept: pred2.player_props.map(x => x.confidence), slip: o.slipping.length }; };
  const a = S.err ? S.err : tryV(() => run(48)), b = S.err ? S.err : tryV(() => run(70));
  check('4: a kept prop the newer reading has no number for is priced by the tracker now (48%: slipping), never at the earlier reading\'s whole-game 81%', !!a && Array.isArray(a.kept) && a.kept.length === 0 && a.slip === 1, a);
  check('…at the tracker\'s 70% it is kept at 70%', !!b && Array.isArray(b.kept) && b.kept.join() === '70', b);
  const run2 = () => { const pred2 = { projected_points: { away: 0.4, home: 0.8 }, team_picks: [], player_props: [] }; S.carryEarlier(pred2, [{ t: old, isProp: true, r: rec, done: null }], { T: 60, sport: 'soccer', names: NM, cap: 95, price: () => 77, state: () => null, proj: () => ({ projection: 1.1 }), at0: () => null, anchored: () => 40 }); return pred2.player_props.map(x => x.confidence); };
  const c = S.err ? S.err : tryV(run2);
  check('…one the newer reading has its own number for is still priced from it (77%, a guard)', Array.isArray(c) && c.join() === '77', c);
}

// ===================================================================== 5 — soccer players outside the matchday squad, or on the bench
{
  const pl = (id, f, l) => ({ id, firstName: f, lastName: l, displayName: `${f} ${l}` });
  const XI_L = ['Alisson Becker', 'Virgil van Dijk', 'Ibrahima Konate', 'Andrew Robertson', 'Trent Arnold', 'Alexis Mac Allister', 'Ryan Gravenberch', 'Dominik Szoboszlai', 'Mohamed Salah', 'Florian Wirtz', 'Hugo Ekitike'];
  const XI_E = ['Illan Meslier', 'Pascal Struijk', 'Joe Rodon', 'Jayden Bogle', 'Junior Firpo', 'Ethan Ampadu', 'Anton Stach', 'Brenden Aaronson', 'Daniel James', 'Wilfried Gnonto', 'Joel Piroe'];
  const mkTeam = (tid, xi, bench) => ({ teamId: tid, lineup: Object.fromEntries(xi.map((nm, i) => [String(i + 1), pl(tid * 100 + i, ...nm.split(/ (.+)/))])), bench: bench.map((nm, i) => pl(tid * 100 + 50 + i, ...nm.split(/ (.+)/))), subMinutes: {} });
  const tb = [mkTeam(8, XI_E, ['Lukas Nmecha', 'Sean Longstaff']), mkTeam(10, XI_L, ['Federico Chiesa', 'Cody Gakpo'])];
  const box = [...XI_E, ...XI_L].map((nm, i) => ({ playerId: i + 1, player: { firstName: nm.split(' ')[0], lastName: nm.split(/ (.+)/)[1] }, minutes: 60, statValues: [{ stat: 'shots', value: '1' }, { stat: 'sot', value: '0' }] }));
  const S = L0(['squadOf', 'playerOut']);
  const so = S.err ? S.err : tryV(() => [S.squadOf('Federico Chiesa', 'soccer', tb, box), S.squadOf('Darwin Nunez', 'soccer', tb, box), S.squadOf('Mohamed Salah', 'soccer', tb, box), S.squadOf('Darwin Nunez', 'soccer', tb.map(t => ({ ...t, lineup: {} })), box), S.squadOf('Federico Chiesa', 'nba', tb, box)]);
  check('5: from Real\'s team boxes — Chiesa on the bench, Nunez not in the matchday squad, Salah in the eleven; a line-up not yet published (or another sport) changes nothing', Array.isArray(so) && so.join() === 'bench,out,,,', so);
  const po = S.err ? S.err : tryV(() => S.playerOut('Darwin Nunez', 'soccer', { playerBoxScores: box, gameBoxScore: { teamBoxScores: tb } }));
  check('…a player not in the squad is out ("not in the matchday squad")', po === 'not in the matchday squad', po);
  const rec = recS({ away: 1.06, home: 1.66 }, { player_projections: [{ player: 'Federico Chiesa', team: 'LIV', stats: [{ stat: 'min', value: '75' }] }] }), g = gS('inprogress', 0, 0, 2, 60);
  const prop = { player: 'Federico Chiesa', team: 'LIV', market: 'Shots', line: '0.5', pick: 'over', confidence: 70, projection: 1.5, range_low: 0, range_high: 4 };
  const a = tp(prop, rec, g, box, true, tb), z = tp(prop, rec, g, box, true, []), u = tp({ ...prop, player: 'Darwin Nunez' }, rec, g, box, true, tb);
  check('5: a bench player\'s Shots Over 0.5 at 60\' is priced as a substitute who may come on ("on the bench"), far under the starter\'s number', !!a && !!z && !a.err && !z.err && a.p < z.p - 0.15 && /on the bench/.test(a.txt || ''), [tx(a), tx(z)]);
  check('…one not in the squad is void (as a book voids him)', !!u && u.done === 'void', tx(u));
  const tbUn = tb.map(t => ({ ...t, lineup: {}, bench: [] })), y = tp(prop, rec, g, box, true, tbUn);
  check('…with no line-up published yet the price is the same as with no team box at all (a guard)', !!y && !!z && Math.abs(y.p - z.p) < 1e-9 && y.txt === z.txt, [tx(y), tx(z)]);
}

// ===================================================================== 6 — the ticking clock in soccer's added time
{
  const S = L0(['socTickRun']);
  const late = S.err ? S.err : tryV(() => S.socTickRun(gS('inprogress', 0, 0, 2, 88, 0), 120, 0)), mid = S.err ? S.err : tryV(() => S.socTickRun(gS('inprogress', 0, 0, 2, 60, 0), 1800, 1680));
  check('6 (a new helper — fails on the build without it): Real\'s last 2 minutes of the half move the tracker\'s time left by less than 2 minutes (it expects added time, as socLeft fades) — one clock with the lines beside it', typeof late === 'number' && late > 0 && late < 110, late);
  check('…mid-half 2 of Real\'s minutes are 2 of the tracker\'s (a guard)', typeof mid === 'number' && Math.abs(mid - 120) < 1e-6, mid);
  check('…and tickLive runs the soccer clock through it', /cur\.sport === 'soccer' \? socTickRun\(cur\.game, tickBase\.left, shown\)/.test(SRC));
}

// ===================================================================== 7 — a No pick's tracker text
{
  const rec = recS();
  const a = tp({ market: 'LIV to Win & Over 2.5 Goals', pick: 'No', team: 'game', counts: 'score' }, rec, gS('inprogress', 0, 1, 2, 60));
  check('7: "LIV to Win & Over 2.5 Goals" · No says what the No needs (one of them to miss), never what the Yes needs', !!a && !a.err && /^No — needs/.test(a.txt || '') && /to miss/.test(a.txt || ''), tx(a));
  const b = tp({ market: 'Both Teams 2+ Goals', pick: 'No', team: 'game', counts: 'score' }, rec, gS('inprogress', 1, 1, 2, 60));
  check('…"Both Teams 2+ Goals" · No: "needs one of them under 2"', !!b && !b.err && /needs one of them under 2/.test(b.txt || '') && !/both need/.test(b.txt || ''), tx(b));
  const y = tp({ market: 'Both Teams 2+ Goals', pick: 'Yes', team: 'game', counts: 'score' }, rec, gS('inprogress', 1, 1, 2, 60));
  check('…its Yes still "both need 2" (a guard)', !!y && /both need 2/.test(y.txt || ''), tx(y));
}

// ===================================================================== 8 — "A goal in each half" settled from the box
{
  const R = L0(['readTruth']), F = { names: NM, ft: [0, 0], final: [0, 0], halves: [[0, 0], [0, 0]], REG: 2, played: [[0, 0], [0, 0]], first: null, reds: [0, 0] };
  const F2 = { ...F, ft: [1, 1], final: [1, 1], halves: [[1, 0], [0, 1]], played: [[1, 0], [0, 1]] };
  const r = R.err ? R.err : tryV(() => ['A goal in each half', 'Goal in each half', 'A goal in both halves'].map(m => [R.readTruth(m, 'soccer', F, 'game'), R.readTruth(m, 'soccer', F2, 'game')]));
  check('8: "A goal in each half" on 0-0 (halves 0-0, 0-0) is settled no by the box, on 1-0 / 0-1 halves yes — as "both halves" was', Array.isArray(r) && r.every(x => x[0] === false && x[1] === true), r);
  const t = tp({ market: 'A Goal in Each Half', pick: 'Yes', team: 'game', counts: 'score' }, recS(), { ...gS('final', 0, 0, 2, 90), periods: [{ label: '1st', sequence: 1, awayTeamScore: 0, homeTeamScore: 0 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 0 }] });
  check('…the tracker settles it at the final as before (0-0: lost — a guard)', !!t && t.done === 'lost', tx(t));
}

// ===================================================================== 9 — soccer's time windows: Real's minute, and the feed's cards
{
  const W = ['winHtml', 'cur', 'settings'], S = L0([...W, 'cardsHeard']), X = S.err ? L0(W) : S, hasFeed = !S.err;
  const rec = recS({ away: 1, home: 1.6 }, { team_stats: [{ stat: 'Cards', team: 'LEE', value: 2 }, { stat: 'Cards', team: 'LIV', value: 1.8 }] });
  const tbC = y => [{ teamId: 8, statValues: [{ label: 'yellow', value: y }, { label: 'red', value: 0 }, { label: 'goal', value: 0 }] }, { teamId: 10, statValues: [{ label: 'yellow', value: 0 }, { label: 'red', value: 0 }, { label: 'goal', value: 0 }] }];
  const card = (id, m) => ({ id, type: 'Card', gameId: 60609, sport: 'soccer', period: 2, timeRemainingMinutes: m, timeRemainingSeconds: 0, teamId: 8 });
  const at = (m, s, y, feed) => { if (feed && hasFeed) S.cardsHeard(60609, { plays: feed }); Object.assign(X.cur, { game: gS('inprogress', 0, 0, 2, m, s), sport: 'soccer', key: 'soccer:60609', livePeriods: null, liveBox: [], liveTeamBox: tbC(y), boxAt: Date.now() }); return String(X.winHtml(rec)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
  const h1 = X.err ? X.err : tryV(() => at(87, 0, 0, null));
  check('9: a window opened at 87\' is labelled from Real\'s minute — "87\'–90\'+N" (it read "84\'–90\'": the tracker\'s seconds carry the added time it expects)', typeof h1 === 'string' && /Next 10 minutes · 87'–90'\+\d · A goal/.test(h1), h1);
  const X2 = S.err ? L0(W) : L0([...W, 'cardsHeard']), at2 = (m, s, y, feed) => { if (feed && X2.cardsHeard) X2.cardsHeard(60609, { plays: feed }); Object.assign(X2.cur, { game: gS('inprogress', 0, 0, 1, m, s, '1st Half'), sport: 'soccer', key: 'soccer:60609', livePeriods: null, liveBox: [], liveTeamBox: tbC(y), boxAt: Date.now() }); return String(X2.winHtml(rec)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
  const h0 = X2.err ? X2.err : tryV(() => at2(44, 0, 0, null));
  check('…one opened at 44\' starts at 44\' (it read 42\') and runs past the break by the 1st half\'s time it still has, added time too ("44\'–52\'" with 2 added; 1.63.11: the half\'s own estimate — a goalless half less)', typeof h0 === 'string' && /Next 10 minutes · 44'–5[0-4]' · A goal/.test(h0), h0);
  const X3 = S.err ? L0(W) : L0([...W, 'cardsHeard']), at3 = (m, s, y, feed) => { if (feed && X3.cardsHeard) X3.cardsHeard(60609, { plays: feed }); Object.assign(X3.cur, { game: gS('inprogress', 0, 0, 2, m, s), sport: 'soccer', key: 'soccer:60609', livePeriods: null, liveBox: [], liveTeamBox: tbC(y), boxAt: Date.now() }); return String(X3.winHtml(rec)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
  const a = X3.err ? X3.err : tryV(() => at3(78, 20, 0, [card(1, 78)])), b = X3.err ? X3.err : tryV(() => at3(83, 0, 1, null)), c = X3.err ? X3.err : tryV(() => at3(86, 0, 1, [card(1, 78), card(2, 85)]));
  check('9: a card window opened at 78\' with the feed\'s 78\' yellow already in, Real\'s box catching up at 83\': no "a card came" (that card was before it)', typeof b === 'string' && /These 10 minutes · 78'–88' · A card/.test(b) && !/✓ 78'–88': a card came/.test(b), [a, b]); // (1.66.0 a: a window under way is "These 10 minutes")
  check('…the feed\'s 85\' yellow settles it: "✓ 78\'–88\': a card came"', typeof c === 'string' && /✓ 78'–88': a card came/.test(c), c);
  { // (review: the check above passes on 1.63.4 too — Real's box has caught up by then. Here Real's box never moves: only the feed's card can settle it)
    const X4 = S.err ? L0(W) : L0([...W, 'cardsHeard']), at4 = (m, feed) => { if (feed && X4.cardsHeard) X4.cardsHeard(60609, { plays: feed }); Object.assign(X4.cur, { game: gS('inprogress', 0, 0, 2, m, 0), sport: 'soccer', key: 'soccer:60609', livePeriods: null, liveBox: [], liveTeamBox: tbC(0), boxAt: Date.now() }); return String(X4.winHtml(rec)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
    const d0 = X4.err ? X4.err : tryV(() => at4(78, [card(1, 78)])), d1 = X4.err ? X4.err : tryV(() => at4(86, [card(1, 78), card(2, 85)]));
    check('9 (review): Real\'s box still at 0, the feed\'s 85\' card settles the 78\' window: "✓ 78\'–88\': a card came"', typeof d1 === 'string' && /✓ 78'–88': a card came/.test(d1), [d0, d1]);
  }
  check('…the feed\'s cards come from what Real\'s page reads itself (the game\'s feed and the live feed, heard in the json wrapper) and from the reading\'s own fresh read — no request of their own', /\/livefeed\\\/all\\\/feed\\b\/\.exec\(u\)/.test(SRC) && /cardsHeard\(target\.id, p2\); cardsHeard\(target\.id, f2\)/.test(SRC));
}

// ===================================================================== 10 — a half's own lines priced, followed and ranged one way
{
  const X = L0(['genLines', 'supportOf', 'trackPick', 'tagBets', 'cur', 'settings', 'numsBand'], { settings: { minConf: 60, totalsHigh: false } });
  const pred = { projected_points: { away: 1.06, home: 1.66 }, period_points: [{ period: 'H1', away: 0.53, home: 0.83 }, { period: 'H2', away: 0.53, home: 0.83 }], team_stats: [], team_picks: [], player_props: [], player_projections: [], winner: { team: 'LIV', win_probability: 55 } };
  const game = { id: 1, sport: 'soccer', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true }, rec = { sport: 'soccer', pred, frac: 1, fracRaw: 1, names: NM, live: null };
  const r = X.err ? X.err : tryV(() => {
    Object.assign(X.cur, { sport: 'soccer', liveBox: null, liveTeamBox: null, preds: {} });
    const G = X.genLines(pred, { sport: 'soccer', names: NM, live: null, T: 60, fracRaw: 1, support: (t, p, a) => X.supportOf(t, p, a, rec, game, null), track: (t, p) => X.trackPick(t, p, rec, game, null), at: pts => { const r2 = { ...rec, pred: { ...pred, projected_points: pts } }; return { support: t => X.supportOf(t, false, false, r2, game, null), track: t => X.trackPick(t, false, r2, game, null) }; } });
    return G.team.filter(t => t.rowp).map(t => { const st = X.trackPick(t, false, rec, game, null), sa = t.alt_pick ? X.trackPick({ ...t, promoted: true }, false, rec, game, null) : null; return { l: `${t.market} ${t.pick}`, c: t.confidence, now: Math.round(st.p * 100), ac: t.alt_confidence, anow: sa ? Math.round(sa.p * 100) : null, band: X.numsBand(st) }; });
  });
  check('10: every line of a half the panel makes from the half\'s own row is followed at the price it was made at (the tracker read the whole game\'s projected score)', Array.isArray(r) && r.length >= 4 && r.every(x => Math.abs(x.c - x.now) <= 1 && (x.anow == null || Math.abs(x.ac - x.anow) <= 1)), r);
  const h = Array.isArray(r) ? ['1st', '2nd'].map(k => r.find(x => x.l === `${k} Half LEE Team Total Under 0.5`)) : [];
  check('…so the two halves, projected the same, have the same likely range (it was [0,1] for the 1st half and [0,2] for the 2nd: Under 1.5 a pick in one, inside the range in the other)', h.length === 2 && !!h[0] && !!h[1] && JSON.stringify(h[0].band) === JSON.stringify(h[1].band), h);
}

// ===================================================================== 11 — lines that can both win, shown together
{
  const S = L0(['betOf', 'betRelation', 'mbAgainst', 'sorted', 'tagBets', 'settings'], { settings: { minConf: 60, totalsHigh: false } });
  const ah = { market: 'Double Chance', pick: 'LEE or LIV', team: 'game', counts: 'score', confidence: 70, reason: 'r', against: 'a' }, ld = { market: 'Double Chance', pick: 'LIV or Draw', team: 'LIV', counts: 'score', confidence: 75, reason: 'r', against: 'a' };
  const b = S.err ? S.err : tryV(() => [S.betOf(ah, false, false, NM, 'soccer'), S.betOf(ld, false, false, NM, 'soccer')]);
  const rel = Array.isArray(b) && b[0] && b[1] ? tryV(() => S.betRelation(b[0], b[1])) : null;
  check('11: "Double Chance LEE or LIV" is the double chance\'s third side — the same question as "LIV or Draw", two lines that both win when LIV wins (no other side for no chasing)', Array.isArray(b) && !!b[0] && b[0].k === b[1].k && b[0].d !== b[1].d && !!rel && Array.isArray(rel.mid) && !rel.side, [b, rel]);
  const ma = Array.isArray(b) && b[0] && b[1] ? tryV(() => S.mbAgainst(b[0], b[1])) : null;
  check('…a ★ on one is never "against your bet" on the other', ma === false, ma);
  const P = { team_picks: [{ ...ah }, { ...ld }], player_props: [] };
  const o = S.err ? S.err : tryV(() => { S.tagBets(P, NM, 'soccer'); const z = S.sorted(P.team_picks, 60); return { show: z.show.map(t => t.pick), why: z.folded.map(f => f.why) }; });
  check('…one row a market: LIV or Draw shown, LEE or LIV folded under it as a line that can win with it', !!o && Array.isArray(o.show) && o.show.join() === 'LIV or Draw' && o.why.join() === 'mid', o);
  const ld2 = S.err ? null : tryV(() => S.betOf({ market: 'Double Chance', pick: 'LEE or Draw', team: 'LEE', counts: 'score' }, false, false, NM, 'soccer'));
  check('…"LEE or Draw" stays the away side\'s double chance (a guard)', !!ld2 && ld2.d === 'a', ld2);
  // the Live board: one card a question — a middle on its own card only while the question's own side is not on the cards
  const Tb = 60, WANT = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'winBar', 'lbSeen', 'lbBuild'];
  const mk = () => L0(WANT, { settings: { totalsHigh: false, minConf: Tb, learn: true } }), S0 = mk();
  const board = (aw, hm, left, fx) => { const X = mk(); if (X.err) return X.err; return tryV(() => { const { FX, moment, build } = require('./_sgp_fx')(S0, Tb);
    const f = FX.soccer(); fx(f); const m = moment(f, 0.5); m.game.awayTeamScore = 1; m.game.homeTeamScore = 1; m.rec.live.away = 1; m.rec.live.home = 1;
    const bb = build(X, m), rc = { ...bb.saved, kind: 'live', at: Date.now() - 400000, bar: Tb };
    const g = { ...m.game, id: 7, period: 2, periodName: '2nd Half', timeRemainingMinutes: 90 - left, timeRemainingSeconds: 0, awayTeamScore: aw, homeTeamScore: hm, dateTime: new Date(Date.now() - 4800e3).toISOString() };
    Object.assign(X.cur, { sport: 'soccer', key: 'soccer:7', gameId: 7, game: g, gameAt: Date.now(), data: rc, preds: { pre: null, live: rc, half: null, live2: null }, phase: 'done', liveBox: m.box, liveTeamBox: m.tb, livePeriods: [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', sequence: 2, awayTeamScore: aw - 1, homeTeamScore: hm - 1 }], boxAt: Date.now() });
    X.view.tab = 'team'; X.view.lmode = null; X.predHtml(); return X.lbBuild(false).show.map(x => `${x.t.market} · ${x.t.promoted ? x.t.alt_pick : x.t.pick}`); }); };
  const d1 = board(2, 1, 60, f => f.team_picks.push({ market: 'Double Chance', pick: 'FUL or TOT', team: 'game', counts: 'score', confidence: 72, reason: 'r', against: 'a' }));
  check('11: on the Live board "Double Chance FUL or TOT" is no card beside "FUL or Draw" at the bar (two cards that both win when FUL wins)', Array.isArray(d1) && d1.includes('Double Chance · FUL or Draw') && !d1.includes('Double Chance · FUL or TOT'), d1);
  const d2 = board(1, 1, 44, f => { const o = f.team_picks.find(t => t.market === 'Total Goals' && t.pick === 'Over 1.5'); o.pick = 'Over 2.5'; o.confidence = 72; f.team_picks.find(t => t.market === 'Total Goals' && t.pick === 'Under 3.5').pick = 'Under 4.5'; });
  // (1.84.24, the owner, Dec 25 2026, one line everywhere: the whole game's total has a call a side, both on the tile, so with a pick of the reading on
  //  both sides both are cards; every other question — a side's total here — keeps one card)
  check('…Total Goals: the reading\'s two sides are the tile\'s two calls, a card each, never a third; a side\'s total has one card', Array.isArray(d2) && d2.filter(x => /^Total Goals · Over /.test(x)).length === 1 && d2.filter(x => /^Total Goals · Under /.test(x)).length === 1 && d2.filter(x => /^TOT Team Total · /.test(x)).length <= 1, d2);
}

// ===================================================================== the review's findings (each fails on the build before its fix)
{
  // R1 — the copy sent for grading carries no yes / no total's bookkeeping
  const S = L0(['tagBets', 'withRefs']);
  const p = { team_picks: [{ market: 'Over 2.5 Total Goals', pick: 'No', team: 'game', counts: 'score', confidence: 80 }], player_props: [] };
  const w = S.err ? S.err : tryV(() => { S.tagBets(p, NM, 'soccer'); return [!!p.team_picks[0].yn_bet, S.withRefs(p).team_picks[0]]; });
  check('R1: a yes / no total\'s yn_bet (tagged) never goes to the review (withRefs takes it off, as yn_np)', Array.isArray(w) && w[0] === true && !('yn_bet' in w[1]), w);
}
{
  // R2 — both teams in each half is no goal in each half
  const R = L0(['readTruth', 'readKind']), F = { names: NM, ft: [0, 2], final: [0, 2], halves: [[0, 1], [0, 1]], REG: 2, played: [[0, 1], [0, 1]], first: null, reds: [0, 0] };
  const r = R.err ? R.err : tryV(() => ['Both Teams to Score in Each Half', 'Both Teams to Score in Both Halves', 'BTTS in each half'].map(m => [R.readKind(m, 'soccer'), R.readTruth(m, 'soccer', F, 'game')]));
  check('R2: "Both Teams to Score in Each Half" (LIV 1-0 in each half, LEE none) is never graded won as a goal in each half — left to the review', Array.isArray(r) && r.every(x => x[0] === 'other' && x[1] !== true), r);
  const g = R.err ? null : tryV(() => R.readTruth('A goal in each half', 'soccer', F, 'game'));
  check('…"A goal in each half" on the same halves is still yes (a guard)', g === true, g);
}
{
  // R3 — a count's safer line in play (at0 stamped) priced as the tracker prices it
  const F = L0(['fillAlts', 'propChance'], { settings: { minConf: 60 } });
  const p = { player_props: [{ player: 'Florian Wirtz', market: 'Shots on Target', line: '1.5', pick: 'under', confidence: 55, projection: 1.6, range_low: 1, range_high: 3, at0: 1 }], team_picks: [] };
  const r = F.err ? F.err : tryV(() => { F.fillAlts(p, 'soccer', 'x', 60); const t = p.player_props[0]; return [t.alt_line, t.alt_confidence, t.alt_line ? Math.round(100 * F.propChance(t, t.alt_line, false)) : null]; });
  check('R3: in play (has 1, 0.6 more to come) the safer Under is priced on the Poisson of what is still to come, as propChance prices it', Array.isArray(r) && r[0] === 'Under 2.5' && Math.abs(r[1] - r[2]) <= 2, r);
}
{
  // R4 — the double chance on both sides beside a who-wins pick: worded as a result, never "1–Infinity"
  const B = L0(['betRelation', 'betOf']);
  const dc = { k: 'double chance|game', d: 'ah', l: null }, ml = { k: 'moneyline|game', d: 'h', l: null }, sp = { k: 'spread||game', d: 'h', l: 1.5 }; // (betOf's own keys)
  const r = B.err ? B.err : tryV(() => [B.betRelation(ml, dc), B.betRelation(dc, sp)]);
  check('R4: "LEE or LIV" beside the LIV moneyline — both win when LIV wins (dc: the home side, from 1); beside LIV +1.5 from −1 (LIV losing by 1 wins both too)', Array.isArray(r) && r[0]?.dc === 'h' && r[0].mid[0] === 1 && r[1]?.dc === 'h' && r[1].mid[0] === -1, r);
  const N = L0(['nowTxt', 'cur', 'settings'], { settings: { minConf: 60 } });
  const rec = recS(), e = { ...rec, at: rec.at - 3600e3 };
  const t = { market: 'Moneyline', pick: 'LIV', team: 'LIV', counts: 'score', confidence: 70 }, c = { market: 'Double Chance', pick: 'LEE or LIV', team: 'game', counts: 'score', confidence: 75 };
  const w = N.err ? N.err : tryV(() => String(N.nowTxt(t, false, e, [c], rec)).replace(/<[^>]+>/g, ''));
  check('…and the earlier row says so: "both win if LIV wins", never "it ends on 1–Infinity"', typeof w === 'string' && /both win if LIV wins/.test(w) && !/Infinity/.test(w), w);
}
{
  // R7 — the game on screen's feed cards never pushed out by other games'
  const C = L0(['cardsHeard', 'feedCards', 'cur']);
  const card = (gid, id) => ({ id, type: 'Card', gameId: gid, sport: 'soccer', period: 2, timeRemainingMinutes: 60, timeRemainingSeconds: 0, teamId: 8 });
  const r = C.err ? C.err : tryV(() => { C.cur.gameId = 60609; C.cardsHeard(60609, { plays: [card(60609, 1)] }); C.cardsHeard('*', { plays: [] }); for (let g = 1; g <= 9; g++) C.cardsHeard(70000 + g, { plays: [card(70000 + g, 1)] }); return [...C.feedCards.keys()]; });
  check('R7: nine other games\' cards heard after the game on screen\'s — its cards are still kept (the cap drops the others first)', Array.isArray(r) && r.includes('60609') && r.length <= 6, r);
}
{
  // R8 / R10 — your bets: a yes / no total by its over / under; an older ★ on a rung prop still meets today's card
  const M = L0(['mbSide', 'mbAgainst', 'cur'], { 'mine:soccer:60609': { l: [{ r: 1, ref: 'T1', b: ['total|score|game|game', 'over', 2.5] }, { r: 1, ref: 'P1', b: ['prop|wirtz|2 shots on target', 'under', 1.5] }], rs: {} } });
  const r = M.err ? M.err : tryV(() => { M.cur.key = 'soccer:60609'; return [M.mbSide({ market: 'Over 2.5 Total Goals', pick: 'No', yn_bet: { k: 'total|score|game|game', d: 'under', l: 2.5 } }, false), M.mbSide({ market: 'Shots on Target', pick: 'over', bet: { k: 'prop|wirtz|shots on target', d: 'over', l: 1.5 } }, true)]; });
  check('R8: a ★ on Over 2.5 goals — the "Over 2.5 Total Goals · No" card says "against your bet"', Array.isArray(r) && /against your bet/.test(r[0]), r);
  check('R10: a ★ saved before 1.63.5 on "2+ Shots on Target" Under 1.5 still meets today\'s "Shots on Target" Over 1.5 as its other side', Array.isArray(r) && /against your bet/.test(r[1]), r);
}
{
  // second review — "3 Pointers Made" is a name, not a rung: a ★ on it meets its own other side, never another number's
  const M = L0(['mbSide', 'cur'], { 'mine:nba:5': { l: [{ r: 1, ref: 'P1', b: ['prop|jokic|3 pointers made', 'over', 2.5] }], rs: {} } });
  const r = M.err ? M.err : tryV(() => { M.cur.key = 'nba:5'; return [M.mbSide({ bet: { k: 'prop|jokic|3 pointers made', d: 'under', l: 1.5 } }, true), M.mbSide({ bet: { k: 'prop|jokic|2 pointers made', d: 'under', l: 1.5 } }, true), M.mbSide({ bet: { k: 'prop|jokic|pointers made', d: 'under', l: 1.5 } }, true)]; });
  check('R10b (second review): a ★ on "3 Pointers Made" Over 2.5 — its Under 1.5 says "against your bet"; "2 Pointers Made" Under 1.5 does not', Array.isArray(r) && /against your bet/.test(r[0]) && !/against/.test(r[1]), r);
}
{
  // second review — mbToggle keeps a yes / no total's over / under on the ★
  const rec = { ...recS(), at: 5000, pred: { team_picks: [{ market: 'Over 2.5 Total Goals', pick: 'No', team: 'game', counts: 'score', confidence: 80, yn_bet: { k: 'total|score|game|game', d: 'under', l: 2.5 } }], player_props: [] } };
  const store = {}, M = L0(['mbToggle', 'mbLoad', 'cur'], store);
  const r = M.err ? M.err : tryV(() => { Object.assign(M.cur, { key: 'soccer:60609', sport: 'soccer', preds: { pre: rec }, data: rec, game: gS('scheduled', 0, 0, 0, 0) }); M.mbToggle(5000, 'T1'); const l = M.mbLoad('soccer:60609').l; return l.map(e => e.b || null); });
  check('R8b (second review): a ★ tapped on "Over 2.5 Total Goals · No" is kept as Under 2.5 (the tile\'s "you took", "against your bet")', Array.isArray(r) && r.length === 1 && Array.isArray(r[0]) && r[0][0] === 'total|score|game|game' && r[0][1] === 'under' && r[0][2] === 2.5, r);
}
{
  // second review — the double chance on both sides beside a line whose range starts at 0
  const N = L0(['nowTxt', 'cur', 'settings'], { settings: { minConf: 60 } });
  const rec = recS(), e = { ...rec, at: rec.at - 3600e3 }, c = { market: 'Double Chance', pick: 'LEE or LIV', team: 'game', counts: 'score', confidence: 75 };
  const w = N.err ? N.err : tryV(() => [{ market: 'Double Chance', pick: 'LIV or Draw', team: 'LIV', counts: 'score', confidence: 70 }, { market: 'Asian Handicap', pick: 'LIV +0.5', team: 'LIV', counts: 'score', confidence: 70 }, { market: 'Asian Handicap', pick: 'LIV +1.5', team: 'LIV', counts: 'score', confidence: 70 }].map(t => String(N.nowTxt(t, false, e, [c], rec)).replace(/<[^>]+>/g, '')));
  check('R4b (second review): "LIV or Draw" / LIV +0.5 beside "LEE or LIV" — "both win if LIV wins" (never "loses by 1–0"); LIV +1.5 "LIV wins, or loses by 1"', Array.isArray(w) && /both win if LIV wins$/.test(w[0].trim()) && /both win if LIV wins$/.test(w[1].trim()) && /LIV wins, or loses by 1\b/.test(w[2]) && !w.some(x => /1–0|Infinity/.test(x)), w);
}
{
  // second review — each team / either half: never a goal in each half, never the whole match's both to score
  const R = L0(['readTruth', 'readKind']), F = { names: NM, ft: [1, 1], final: [1, 1], halves: [[1, 0], [0, 1]], REG: 2, played: [[1, 0], [0, 1]], first: null, reds: [0, 0] };
  const r = R.err ? R.err : tryV(() => ['Each team to score in each half', 'Each team to score in both halves', 'Both Teams to Score in Either Half'].map(m => [R.readKind(m, 'soccer'), R.readTruth(m, 'soccer', F, 'game')]));
  check('R2b (second review): "Each team to score in each half" / "… in both halves" / "Both Teams to Score in Either Half" (LEE 1-0, then LIV 0-1) are left to the review — never graded won', Array.isArray(r) && r.every(x => x[0] === 'other' && x[1] !== true), r);
}
{
  // second review — a pinned game's feed cards are kept too (cur.watch, off its page)
  const C = L0(['cardsHeard', 'feedCards', 'cur']);
  const card = (gid, id) => ({ id, type: 'Card', gameId: gid, sport: 'soccer', period: 2, timeRemainingMinutes: 60, timeRemainingSeconds: 0, teamId: 8 });
  const r = C.err ? C.err : tryV(() => { C.cur.gameId = null; C.cur.watch = { id: 60609, sport: 'soccer' }; C.cardsHeard(60609, { plays: [card(60609, 1)] }); for (let g = 1; g <= 9; g++) C.cardsHeard(70000 + g, { plays: [card(70000 + g, 1)] }); return [...C.feedCards.keys()]; });
  check('R7b (second review): a game pinned while you are on another page keeps its feed cards', Array.isArray(r) && r.includes('60609'), r);
}

console.log(`${n} checks, ${bad} wrong`);
if (bad) process.exitCode = 1;
