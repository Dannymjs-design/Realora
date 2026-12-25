// 1.69.0 h1 — what the watching agents found on the tiles, the head, the projections and the tallies (the watches of EIU @ DEP and
//   DSU @ WIS, women's college basketball, Dec 17 2026), each fixed with a check that fails on the build before:
//    1. the Total tile's line near even priced against its own "on track for" ("on track for 127.4" beside "Over 126.5 42%"): ladShift's
//       shift fades with the distance to the held card's line and never crosses an even chance against the side the number is on
//    2. one line at two prices (the tile "Under 141.5 94%", Wait for the drop "alt Under 141.5 90%"): a line a card holds — kept and
//       carried cards too — is the card's number on the tile (ladSt's lh), never shifted
//    3. "the reading, learnt from the game" at the reading's own moment (glLearn at k 0.99994): nothing learnt before the game has moved
//    4. the Live board's "✓ 5 won" counted three rungs of one question: the tally counts questions; a won line stays in the lists when the
//       reading that held it gives up its slot
//    5. basketball's head said "DEP 97% · EIU 59 - DEP 70" at End 4th 51-65: "read at 25-43:" in every sport with a score
//    6. at End 4th the tabs said (0) beside the Live list's Final lines: the counts follow the list's own rule (lbFinNow)
//    7. the Projections tab's MIN in play past the time left (33.0 with 13:47 played and 12:26 to go): capped at the time left
//    8. a time window under way said the start's "about 16.9 expected" with nothing scored in it: the expectation now and "0 so far"
//    9. "clutch time" in a 64-point game: Real's flag only within 10 points
//   10. Wait for the drop's strip "· 2" over a list of 3, and a line at the bar listed as waiting: the heading counts what waits; a line
//       at the bar now is listed apart
//   11. the thin-schedule note in the briefing's words, the time windows' heading a sentence in capitals, "19:25.0 left" on the cards
//       beside "19:25 left" on the tiles
//   12. "running cold" on both an Over and an Under of one total: on a line only where the move runs against its side
//   The games are made up in Real's shapes.
// Run: node tests/v169h1_unit.js   (RP_FILE=<another copy of the script> runs it on that one: on the base the checks fail)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const realNow = Date.now, now = realNow();

// ── the game: DSU @ WIS, women's college basketball (four 10-minute quarters) ──
const NM = { a: ['DSU', 'Delaware St', 'Delaware State Hornets'], h: ['WIS', 'Wisconsin', 'Wisconsin Badgers'] };
const game = (x = {}) => ({ id: 77, sport: 'ncaaw', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, awayTeamId: 2169, homeTeamId: 275, period: 3, periodName: '3', timeRemainingMinutes: 6, timeRemainingSeconds: 31, awayTeamScore: 32, homeTeamScore: 40,
  awayTeam: { id: 2169, sport: 'ncaaw', key: 'DSU', name: 'Delaware St' }, homeTeam: { id: 275, sport: 'ncaaw', key: 'WIS', name: 'Wisconsin' }, dateTime: new Date(now - 90 * 60000).toISOString(), ...x });
const pred = (o = {}) => ({ summary: 's', winner: { team: 'WIS', win_probability: 70, projected_score: 'DSU 60 - WIS 68' }, projected_points: { away: 60, home: 68 }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [], ...o });
const rec = (o = {}) => ({ at: now - 3 * 3600e3, ver: 'test', kind: 'pre', sport: 'ncaaw', label: 'DSU @ WIS', names: NM, frac: 1, fracRaw: 1, bar: 60, tb: 85, live: null, pred: pred(), ...o });
const onScreen = (S, r, g, preds = { pre: r, live: null, half: null, live2: null }, x = {}) => Object.assign(S.cur, { sport: 'ncaaw', key: 'ncaaw:77', gameId: 77, watch: { sport: 'ncaaw', id: 77 }, game: g, gameAt: realNow(), data: r, preds, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: realNow(), boxMom: null, phase: 'done', finalBox: undefined, finalBoxFor: undefined, finalBoxWait: undefined, ...x });
const tp = (market, pick, c, o = {}) => ({ market, pick, team: 'game', counts: 'score', confidence: c, projection: 128, reason: 'r', alt_pick: '', alt_confidence: 0, ...o });
const ST = { settings: { minConf: 60, learn: true, totalsHigh: true } };

// ════ 1. ladShift: the shift fades with the distance, and never crosses an even chance against the number's own side ════
{
  const S = load(['ladShift', 'bandOf'], {});
  // s00 of EIU @ DEP: the game on track for 127.4 (72 so far, 55.4 to come), its likely range 115–140; the half reading's Under 125.5 card
  // anchored to its own view (its shift in the Over's terms dz −0.298, dp 0.118); Over 126.5 by the game's numbers 53.7%
  const nums = { kind: 'count', have: 72, more: 55.4, spread: { d: 'n', s: 9.77, f: 0 } }, held = [{ L: 125.5, dz: -0.298, dp: 0.118 }];
  const o = S.ladShift({ p: 0.537, nums }, 'Over', 126.5, held);
  T('1a. "on track for 127.4" beside Over 126.5: the tile never prices it under an even chance (it said 42%)', () => [o && o.p >= 0.5 - 1e-9 && o.p <= 0.537 + 1e-9, o && o.p]);
  const u = S.ladShift({ p: 0.463, nums }, 'Under', 126.5, held);
  T('…nor its Under over an even chance against the number (the same line from the Under\'s side)', () => [u && u.p <= 0.5 + 1e-9, u && u.p]);
  const far = S.ladShift({ p: 0.872, nums }, 'Under', 148.5, held);
  T('1b. a line 2+ spreads of the total from the held card\'s (Under 148.5 against Under 125.5\'s view) keeps its own price', () => [far && Math.abs(far.p - 0.872) < 1e-6, far && far.p]);
  const near = S.ladShift({ p: 0.2, nums }, 'Over', 133.5, held);
  T('(guard) a line the shift doesn\'t carry across even, near the held card (Over 133.5, the number under it) is still shifted', () => [near && near.p < 0.2 && near.shifted, near && near.p]);
}

// ════ 2. one line, one number: a line a card holds is the card's number on the tile ════
{
  const S = load(['cur', 'settings', 'ladSt', 'ladShift', 'ladPct', 'liveOf', 'ladTot'], ST);
  const g = game({ timeRemainingMinutes: 3, timeRemainingSeconds: 5, awayTeamScore: 40, homeTeamScore: 46 });
  const pre = rec({ pred: pred({ projected_points: { away: 60, home: 70 } }) });
  // the half reading kept the pre-game's Under 141.5 (a kept card: anchorLive leaves it the tracker's own price — no raw)
  const half = rec({ at: now - 30 * 60000, kind: 'half', frac: 0.5, fracRaw: 0.5, live: { away: 25, home: 30, period: '2', pnum: 2, clock: '0:00' },
    pred: pred({ projected_points: { away: 58, home: 72 }, team_picks: [tp('Total Points', 'Under 141.5', 90, { own: 'carry', carry: { from: 'pre-game', conf: 92, at: now - 3 * 3600e3 } })] }) });
  onScreen(S, half, g, { pre, live: null, half, live2: null });
  const row = { market: 'Total', pick: 'Under 141.5', team: 'game', counts: 'score', confidence: 50, reason: '' };
  const card = S.liveOf(half.pred.team_picks[0], false, half), st = S.ladSt(half, row), sh = S.ladShift(st, 'Under', 141.5, [{ L: 140.5, dz: -0.3, dp: 0.1 }]);
  T('2. the tile prices Under 141.5 — a kept card\'s line — as the card does, and the held cards\' shift leaves it (it said 94% beside the card\'s 90%)', () => [!!card && !!sh && Math.abs(sh.p - card.p) < 1e-9 && S.ladPct(sh) === S.ladPct(card), { card: card && card.p, tile: sh && sh.p }]);
}

// ════ 3. glLearn: nothing learnt at the reading's own moment ════
{
  const S = load(['glLearn'], {});
  const at = S.glLearn('ncaaw', 20.5, 23.9, 0.99994, 0, 0);
  T('3a. k 0.99994, nothing scored since (s02 of EIU @ DEP: its rest 44.397 for 44.4): nothing learnt — no "learnt from the game"', () => [at === null, at]);
  const mv = S.glLearn('ncaaw', 20.5, 23.9, 0.8, 0, 0), sc = S.glLearn('ncaaw', 20.5, 23.9, 0.9999, 3, 0);
  T('(guard) once the game has moved — five minutes run with nothing scored, or a three scored at once — it learns as before', () => [!!mv && !!sc && mv.m < 1 && sc.m > 1, [mv, sc]]);
}

// ════ 4. the Live board's tally by question, and a won line kept in the lists ════
{
  const S = load(['lbTallyHtml'], {});
  const B = { hit: [{ q: 'T|q3tot', k: '1' }, { q: 'T|q3tot', k: '2' }, { q: 'T|q3tot', k: '3' }, { q: 'P|eiu-ast', k: '4' }, { q: 'P|eiu-ast', k: '5' }], drop: [{ q: 'T|tot', k: '6', why: 'lost' }, { q: 'T|tot', k: '7', why: 'lost' }, { q: 'T|x', k: '8', why: 'below' }] };
  const h = txt(S.lbTallyHtml(B, 9, false, []));
  T('4a. three rungs of 3rd Quarter Total Over and two of EIU Assists are 2 won (5 lines), two rungs of one total 1 lost (it said "✓ 5 won · ✗ 2 lost")', () => [h === 'So far: ✓ 2 won (5 lines) · ✗ 1 lost (2 lines) · 9 at your bar now', h]);
  T('(guard) one line a question: as before', () => { const h2 = txt(S.lbTallyHtml({ hit: [{ q: 'a', k: 1 }, { q: 'b', k: 2 }], drop: [] }, 3, false, [])); return [h2 === 'So far: ✓ 2 won · ✗ 0 lost · 3 at your bar now', h2]; });
}
{
  const S = load(['cur', 'settings', 'view', 'lbBuild', 'lbSeenOf'], ST);
  // Q4 8:00 left: the 3rd quarter played (DSU 14, WIS 16 in it — 30 points); the half reading's own 3rd Quarter Total Over 24.5 at 90%
  const g = game({ period: 4, periodName: '4', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 45, homeTeamScore: 55 });
  const rows = [{ label: '1st', sequence: 1, awayTeamScore: 15, homeTeamScore: 20 }, { label: '2nd', sequence: 2, awayTeamScore: 10, homeTeamScore: 10 }, { label: '3rd', sequence: 3, awayTeamScore: 14, homeTeamScore: 16 }, { label: '4th', sequence: 4, awayTeamScore: 6, homeTeamScore: 9 }];
  const pre = rec();
  const half = rec({ at: now - 40 * 60000, kind: 'half', frac: 0.5, fracRaw: 0.5, live: { away: 25, home: 30, period: '2', pnum: 2, clock: '0:00' }, pred: pred({ team_picks: [tp('3rd Quarter Total Points', 'Over 24.5', 90, { projection: 31 })] }) });
  onScreen(S, half, g, { pre, live: null, half, live2: null }, { livePeriods: rows });
  const b1 = S.lbBuild(false), won1 = (b1.hit || []).some(x => /3rd Quarter/.test(x.t.market));
  // a newer halftime-slot reading took the slot (its earlier copy keeps only the rows it showed — none of this line)
  const half2 = rec({ at: now - 5 * 60000, kind: 'half', frac: 0.2, fracRaw: 0.2, live: { away: 45, home: 55, period: '4', pnum: 4, clock: '8:00' }, pred: pred({ team_picks: [tp('Total Points', 'Under 120.5', 80)] }) });
  half2.earlier = [{ ...half, pred: { ...half.pred, team_picks: [] } }]; // (snapEarlier: the replaced reading kept, with the rows it showed)
  Object.assign(S.cur, { data: half2, preds: { pre, live: null, half: half2, live2: null } });
  const b2 = S.lbBuild(false), won2 = (b2.hit || []).some(x => /3rd Quarter/.test(x.t.market));
  // (the review of h1 — v134_review_unit: a reading gone with no copy kept takes its won lines with it; the memory never brings back a line
  //  of a reading the game no longer holds)
  const half3 = rec({ at: now - 2 * 60000, kind: 'half', frac: 0.15, fracRaw: 0.15, live: { away: 46, home: 57, period: '4', pnum: 4, clock: '6:30' }, pred: pred({ team_picks: [tp('Total Points', 'Under 121.5', 80)] }) });
  Object.assign(S.cur, { data: half3, preds: { pre, live: null, half: half3, live2: null } });
  const b3 = S.lbBuild(false), won3 = (b3.hit || []).some(x => /3rd Quarter/.test(x.t.market));
  T('4b. "✓ 3rd Quarter Total Over 24.5" stays in the Won list when a newer reading takes its reading\'s slot (it left at s04)', () => [won1 && won2, { before: won1, after: won2, hits: (b2.hit || []).map(x => `${x.t.market} ${x.t.pick}`) }]);
  T('(guard) a reading no longer kept (no earlier copy of it) takes its won line with it', () => [won1 && !won3, { before: won1, after: won3 }]);
}

// ════ 5. the head: "read at" in basketball ════
{
  const S = load(['cur', 'settings', 'view', 'headHtml'], ST);
  const g = game({ period: 4, periodName: '4', timeRemainingMinutes: 2, timeRemainingSeconds: 0, awayTeamScore: 51, homeTeamScore: 65 });
  const live = rec({ at: now - 20 * 60000, kind: 'live', frac: 0.5, fracRaw: 0.5, live: { away: 25, home: 43, period: '2', pnum: 2, clock: '0:00' }, pred: pred({ winner: { team: 'WIS', win_probability: 97, projected_score: 'DSU 59 - WIS 70' } }) });
  onScreen(S, live, g, { pre: rec(), live, half: null, live2: null });
  const raw = String(S.headHtml()), h = txt(raw), hov = (/<b title="([^"]*)"/.exec(raw) || [])[1] || '';
  // (1.69.0 (k2), item 3 — the user, Dec 17 2026: "Yes go with the recommendation": in play the head leads with the Winner tile's chance now,
  //  then the reading's call "read at 29-67: WIS 97%"; the projected score went to the head's hover, said with when it was read. h1's rule —
  //  "read at X-Y:" in basketball once the score has moved — is still what this checks; only the words after it are what the user changed.)
  T('5. basketball\'s head says when its reading was made once the score has moved: "read at 25-43: WIS 97%", the projected score "DSU 59 - WIS 70" with it in the hover (it said "DSU 59 - WIS 70", read as a live score)', () => [(/read at 25-43: WIS 97%/.test(h) || /^DSU 51-65 WIS · Q4 2:00 WIS \d+%/.test(h)) && !/DSU 59 - WIS 70|59–70/.test(h) && /read at 25-43\): WIS 97% · (?:projected DSU 59 - WIS 70|proj\. DSU \d+–\d+ WIS)/.test(hov), { head: h.slice(0, 200), hover: hov }] /* (1.70.7 F1 / F4: on a desktop in play the head's pick is short beside the score, the reading's call and when it was read in the hover; its projected score "proj.", from the projected points by one rounding rule) */);
}

// ════ 6. at End 4th the tabs count what the Live list draws ════
{
  const S = load(['cur', 'settings', 'view', 'predHtml', 'lbHtml'], ST);
  const g = game({ period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 51, homeTeamScore: 65 });
  const rows = [{ label: '1st', sequence: 1, awayTeamScore: 15, homeTeamScore: 20 }, { label: '2nd', sequence: 2, awayTeamScore: 10, homeTeamScore: 10 }, { label: '3rd', sequence: 3, awayTeamScore: 14, homeTeamScore: 16 }, { label: '4th', sequence: 4, awayTeamScore: 12, homeTeamScore: 19 }];
  const half = rec({ at: now - 60 * 60000, kind: 'half', frac: 0.5, fracRaw: 0.5, live: { away: 25, home: 30, period: '2', pnum: 2, clock: '0:00' }, pred: pred({ team_picks: [tp('Total Points', 'Under 140.5', 80, { projection: 118 }), tp('Spread', 'WIS -5.5', 75, { team: 'WIS', counts: 'score' })] }) });
  onScreen(S, half, g, { pre: rec(), live: null, half, live2: null }, { livePeriods: rows });
  S.view.tab = 'team'; S.view.userTab = true;
  const h = String(S.predHtml()), lb = txt(S.lbHtml(false)), n = +(/Team picks \((\d+)\)/.exec(txt(h)) || [])[1];
  T('6. End 4th, 51-65: the Live list draws its Final lines and the Team picks tab counts them (it said "Team picks (0)")', () => [/Final · every reading's picks/.test(lb) && n > 0, { tab: (/Team picks \(\d+\)/.exec(txt(h)) || [])[0], list: lb.slice(0, 120) }]);
}

// ════ 7. the Projections tab's minutes never more than the time left ════
{
  const S = load(['cur', 'settings', 'projLive'], ST);
  // Q3 2:26 left (12:26 of the game): Toure has played 13:47 — 8:00 of it by the half, when the reading said 33 minutes for her
  const g = game({ period: 3, periodName: '3', timeRemainingMinutes: 2, timeRemainingSeconds: 26, awayTeamScore: 38, homeTeamScore: 66 });
  const half = rec({ at: now - 30 * 60000, kind: 'half', frac: 0.5, fracRaw: 0.5, live: { away: 25, home: 43, period: '2', pnum: 2, clock: '0:00' },
    pred: pred({ player_projections: [{ player: 'Aminata Toure', team: 'DSU', stats: [{ stat: 'MIN', value: 33 }, { stat: 'PTS', value: 12 }], at: { min: '8:00', MIN: '8:00' } }] }) });
  const box = [{ teamId: 2169, playerId: 501, player: { firstName: 'Aminata', lastName: 'Toure' }, statValues: [{ label: 'MIN', value: '13:47' }, { label: 'PTS', value: '6' }] },
    ...[1, 2, 3, 4].map(i => ({ teamId: 2169, playerId: 510 + i, player: { firstName: `A${i}`, lastName: `Mate${i}` }, statValues: [{ label: 'MIN', value: '15:00' }, { label: 'PTS', value: '4' }] }))];
  onScreen(S, half, g, { pre: rec(), live: null, half, live2: null }, { liveBox: box });
  const lv = S.projLive(half), pp = half.pred.player_projections[0], v = lv && lv.pl(pp, 'MIN', pp.stats[0]), left = (2 * 60 + 26 + 600) / 60;
  T('7. Toure, 13:47 played with 12:26 left: her MIN on track for 26.2 at most (it said 33.0)', () => [!!v && Math.abs(v.have - (13 + 47 / 60)) < 1e-6 && v.more <= left + 1e-6, v && { have: v.have, more: v.more, cap: left }]);
  const pts = lv && lv.pl(pp, 'PTS', pp.stats[1]);
  T('(guard) her points are not capped by the clock', () => [!!pts && pts.more > 0, pts]);
}

// ════ 8. a time window under way: what is expected now ════
{
  const store = { ...ST };
  const S = load(['cur', 'settings', 'view', 'winHtml', 'winLoad', 'winSave'], store);
  const r = rec({ pred: pred({ projected_points: { away: 50, home: 80 } }) });
  const g0 = game({ period: 4, periodName: '4', timeRemainingMinutes: 6, timeRemainingSeconds: 10, awayTeamScore: 30, homeTeamScore: 74 });
  onScreen(S, r, g0);
  let h0 = ''; try { h0 = txt(S.winHtml(r, 'ncaaw')); } catch (e) { h0 = `threw ${e.message}`; }
  const m0 = /Next 5 minutes[^·]*· [^·]*· (\d+)\+ points in all \(about ([\d.]+) expected\)/.exec(h0);
  const g1 = game({ period: 4, periodName: '4', timeRemainingMinutes: 3, timeRemainingSeconds: 40, awayTeamScore: 30, homeTeamScore: 74 });
  S.cur.game = g1; S.cur.gameAt = realNow();
  let h1 = ''; try { h1 = txt(S.winHtml(r, 'ncaaw')); } catch (e) { h1 = `threw ${e.message}`; }
  const m1 = /These 5 minutes[^·]*· [^·]*· (\d+)\+ points in all \(about ([\d.]+) expected · 0 so far\)/.exec(h1);
  T('8. a points window 2:30 into its 5 minutes with nothing scored in it: "about N expected · 0 so far", N what is still to come (it said the start\'s mean, and no "0 so far")', () => [!!m0 && !!m1 && +m1[2] < +m0[2] - 0.5, { start: h0.slice(0, 160), now: h1.slice(0, 200) }]);
  T('11b. the time windows\' heading is short ("Time windows"), what they are in plain case under it', () => { const raw = (() => { try { return String(S.winHtml(r, 'ncaaw')); } catch { return ''; } })(); return [/<div class="h">Time windows<\/div><div class="dim small wnote">From this reading's own rate, not a pick/.test(raw), raw.slice(0, 260)]; });
}

// ════ 9. clutch time: Real's flag within 10 points ════
{
  const S = load(['lgsOf'], {});
  const late = (a, h) => game({ period: 4, periodName: '4', timeRemainingMinutes: 1, timeRemainingSeconds: 10, awayTeamScore: a, homeTeamScore: h, display: { isClutchTime: true } });
  const blow = S.lgsOf(late(30, 94), 'ncaaw'), close = S.lgsOf(late(60, 66), 'ncaaw');
  T('9. Real flags clutch time in a 64-point game: not said (it said "clutch time" at 30-94)', () => [!!blow && !blow.clutch && !blow.real, blow]);
  T('(guard) …within 10 points Real\'s flag stands (60-66: clutch time, Real\'s)', () => [!!close && close.clutch && close.real, close]);
}

// ════ 10. Wait for the drop: the heading counts what waits; a line at the bar now is listed apart ════
{
  const S = load(['cur', 'settings', 'view', 'scalpHtml', 'scalpCallHtml', '~scalpSum', 'lbBuild', 'tagBets'], ST);
  const g = game({ period: 3, periodName: '3', timeRemainingMinutes: 3, timeRemainingSeconds: 5, awayTeamScore: 40, homeTeamScore: 46 });
  const pre = rec({ pred: pred({ projected_points: { away: 60, home: 70 } }) });
  // the half reading: Over 117.5 at the bar (the card), and the same reading's Under 150.5 — both can win — at the bar now and past its range
  const half = rec({ at: now - 30 * 60000, kind: 'half', frac: 0.5, fracRaw: 0.5, live: { away: 25, home: 30, period: '2', pnum: 2, clock: '0:00' },
    pred: pred({ projected_points: { away: 58, home: 70 }, team_picks: [tp('WIS Team Total', 'Over 62.5', 88, { team: 'WIS', projection: 70 }), tp('WIS Team Total', 'Under 84.5', 90, { team: 'WIS', projection: 70 })] }) }); // (1.84.24: a side's total — the game's own is the call, both its sides cards of their own, nothing of it waits)
  try { S.tagBets(half.pred, NM, 'ncaaw'); } catch { /* the bets as betOf finds them */ }
  onScreen(S, half, g, { pre, live: null, half, live2: null });
  let html = '', strip = '', sum = null; try { const B = S.lbBuild(false); html = String(S.scalpHtml(half, B)); sum = S.scalpSum; strip = txt(S.scalpCallHtml(sum)); } catch (e) { html = `threw ${e.message}`; }
  const head = (/⏳ Wait for the drop · ([^·<]+) ·/.exec(html) || [])[1], sN = (/⏳ Wait for the drop · (\d+)/.exec(strip) || [])[1];
  const waitPart = html.split('class="scnot"')[0];
  T('10a. the list\'s heading counts what the strip on top counts (it said "· 3" under a strip of "· 2")', () => [Array.isArray(sum) && String(head).trim() === String(sum.length || 'none now') && (!sum.length || sN === String(sum.length)), { head, strip: strip.slice(0, 120), sum: (sum || []).map(x => x.pk) }]);
  T('10b. a line at the bar now ("a pick now too", a side\'s Under 84.5) is never listed as waiting — it is listed apart, under "Not waiting"', () => [/a pick now too/.test(html) && !/a pick now too|now on its own line/.test(waitPart) && /Not waiting: at the 85% bar now/ /* (1.84.27: no long dash) */.test(txt(html)), txt(html).slice(0, 500)]);
}

// ════ 11. the words: the thin schedule for the user; one clock form ════
{
  const S = load(['cbHtml', 'cur'], {});
  const r = rec({ cb: { v: 1, s: [{ th: [3, 12, 55.1, 80.2] }, {}], cf: null } });
  onScreen(S, r, game({ status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0 }));
  const h = txt((() => { try { return S.cbHtml(r); } catch { return ''; } })());
  T('11a. "Real lists only 3 of DSU\'s 12 games" said for the user — its numbers are thin — never the briefing\'s "keep its lines\' ranges wide"', () => [/Real lists only 3 of DSU's 12 games this season, so the reading's numbers for DSU are thin/.test(h) && !/ranges wide/.test(h), h.slice(0, 300)]);
}
{
  const S = load(['clockTxt', 'ladClock'], {});
  T('11c. a card\'s clock as the tiles\' and Real\'s: "19:25 left", never "19:25.0" — tenths only in the last minute ("0:09.3")', () => [S.clockTxt(1165.4) === '19:25' && S.clockTxt(9.37) === '0:09.3' && S.clockTxt(60) === '1:00' && S.clockTxt(59.95) === '0:59.9', [S.clockTxt(1165.4), S.clockTxt(9.37), S.clockTxt(60), S.clockTxt(59.95)]]);
  T('…and a tile\'s head the same: "19:25 left", in the last minute "0:42.3 left" as the cards (it said "0:42")', () => { const a = txt(S.ladClock({ secs: 1165.4, ticks: 1 })), b = txt(S.ladClock({ secs: 42.37, ticks: 1 })); return [/^19:25 left(?: in the game)?$/.test(a) && /^0:42\.3 left(?: in the game)?$/.test(b), [a, b]]; }); // (1.70.7 F10: the tiles say "left in the game"
}

// ════ 12. the trend tag only on the side the move runs against ════
{
  const S = load(['cur', 'settings', 'pjSee', 'trdOf', 'liveNumsHtml', 'ladTot'], ST);
  const g = game({ period: 4, periodName: '4', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 50 });
  onScreen(S, rec(), g);
  const wk = 'ncaaw:77|w|T|game', tot = (have, more, secs, o = {}) => ({ kind: 'count', have, more, secs, ticks: false, pj: true, wk, haveTxt: `${have} so far`, needTxt: 'needs more', ...o });
  // the total running cold: 136 → 128 over the last 10 minutes of game time
  const was = Date.now; try { for (let i = 0; i <= 10; i++) { Date.now = () => realNow() + i * 60000; S.pjSee(tot(0, 136 - 0.8 * i, 1200 - 60 * i), realNow() + i * 60000); } } finally { Date.now = was; }
  const n = tot(100, 28, 600), tr = S.trdOf(n);
  const ov = String(S.liveNumsHtml({ ...n, line: 120.5, dir: 'over' })), un = String(S.liveNumsHtml({ ...n, line: 135.5, dir: 'under' }));
  T('12. running cold: the Under\'s card says nothing of it, the Over\'s does (it sat on both)', () => [!!tr && !tr.up && /running cold/.test(ov) && !/running cold/.test(un), { tr, over: txt(ov).slice(0, 160), under: txt(un).slice(0, 160) }]);
}
{
  // the Total tile: from the 3rd quarter's start (30-38) the game scores a point a minute against the reading's 3.2 — running cold
  delete ST.linecalls; // (1.84.24: the lines named above are another game's)
  const S = load(['cur', 'settings', 'trdGameNums', 'ladTot'], ST), r = rec({ pred: pred({ projected_points: { away: 60, home: 68 } }) });
  const was = Date.now; let tile = null;
  try { for (let i = 0; i <= 10; i++) { Date.now = () => realNow() + i * 60000; onScreen(S, r, game({ period: 3, periodName: '3', timeRemainingMinutes: 10 - i, timeRemainingSeconds: 0, awayTeamScore: 30 + (i >> 1), homeTeamScore: 38 + (i - (i >> 1)) })); try { S.trdGameNums(); } catch { /* none */ } }
    tile = S.ladTot(r); } finally { Date.now = was; }
  const rows = txt(tile && tile.html).split(/(?=(?:Over|Under) \d+\.5 \d+%)/).filter(x => /Named /.test(x)) /* (1.84.24: a named line says when it was named) */.map(x => x.split(/ [↗↘] /)[0]); // (1.70.10 (b): the tile's trend row now follows its lines — each row's words are cut at it)
  const oR = rows.find(x => /^Over/.test(x)) || '', uR = rows.find(x => /^Under/.test(x)) || '';
  T('12b. the Total tile names "the total running cold" on its Over past the bar only, never on its Under (both said it)', () => [!!oR && !!uR && /running cold/.test(oR) && !/running cold/.test(uR), rows]);
}

done();
