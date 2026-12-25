// 1.67.0 (m1) — what the watch of the games list (🎯) found on Dec 16 2026, still standing on 1.67.0, one check (or more) a finding, each
// failing on 1.67.0 before its fix:
//   G13 a list game's final read by the background reader (bglRead) settles its readings at once from the box that read just had — no
//       other request — and a leg its final decided says "✓ won" / "✗ lost", never "✓ in now" / "✗ out now" (tonight's SAC @ OKC: Real's
//       own final /light and /stats from the watch's snapshots; its reading made up)
//   G7  the first opening of a big list (12 games) draws its rows and best picks at once, "Working out the combos…" in the combos' place,
//       and makes the simulations off the draw a slice at a time — then the same combos as a whole draw; one simulation to make, or no
//       timer, whole as before; Lists, back from a game, keeps the list's simulations
//   G14 the NHL level in overtime: the row says "sudden death: the next goal wins", never "on track for 3.2-3.2"
//   the tally names its kind ("So far (props) —") and says "Final —" once the list is over with nothing open
//   the review of (m1): a regular-season overtime run out level ("OT · 0:00", the shoot-out next — Real's own NHL 2026020550 answer) says
//       "a shoot-out decides it", never "sudden death", as do Real's "End OT" and "SO"; a list whose combos multiBuilt still holds ("‹ Your
//       lists" and back) draws whole at once; two simulations that can't be made end the warm-up (no endless redraw); the docs name m1
//   node tests/v167m1_unit.js      (RP_FILE=<another copy of the script> runs it against that copy — 1.67.0 fails every check not marked "(guard)"
//                                   but G7 (review)'s memo hit, which 1.67.0 drew whole too; (m1) before its review fails the five the review
//                                   added — G7 (review) ×2, G14 (review), "End OT" and "SO", the docs (with RP_DOCS naming its docs);
//                                   RP_SNAPS=<the watch's snapshots folder> reads Real's own answers, else the same shapes cut down;
//                                   RP_DOCS=<a folder with CLAUDE.md, docs/HISTORY.md and tests/v167m1_unit.js> reads those instead of this checkout's)
'use strict';
process.env.TZ = 'America/New_York';
const { load, check, done } = require('./_script');
const zlib = require('zlib'), fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || undefined;
const SNAPS = process.env.RP_SNAPS || ''; // (review of m1: the watch's snapshots of Real's answers only where RP_SNAPS names them — none by default: the same shapes cut down below)
const SN = SNAPS ? path.join(SNAPS, 'nba_24255') : '', SN2 = SNAPS ? path.join(SNAPS, 'nhl_2026020550') : '';
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const tryV = (f, d = null) => { try { return f(); } catch (e) { return d === 'err' ? String(e && e.stack || e) : d; } };
const H = 3600e3, NOW = Date.now(), T = 60;
const XHR = class { open() {} setRequestHeader() {} send() {} };
const quick = (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)));

// ── Real's own answers for SAC @ OKC (Dec 16 2026, NBA 24255): late in the 4th (2:33 left, 94-113) and the final (102-113, "End Q4") ──
// (the watch's snapshots; where they aren't on this machine, the same shapes cut down — the game's own fields the panel reads)
const gz = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(SN, f))));
const have = !!SN && fs.existsSync(path.join(SN, 'feed.032.json.gz'));
const mkGame = (o) => ({ id: 24255, sport: 'nba', season: 2027, seasonType: 'regular', status: 'final', period: 4, periodName: 'End Q4', timeRemainingMinutes: 0, timeRemainingSeconds: 0, isClosed: false, isPostProcessed: false,
  awayTeamId: 30, homeTeamId: 18, awayTeam: { id: 30, key: 'SAC', name: 'Kings' }, homeTeam: { id: 18, key: 'OKC', name: 'Thunder' }, awayTeamScore: 102, homeTeamScore: 113, ...o });
const mkStats = (a, h) => ({ playerBoxScores: [], gameBoxScore: { periods: [1, 2, 3, 4].map(n => ({ sequence: n, label: `${n}${['st', 'nd', 'rd', 'th'][n - 1]}`, awayScore: Math.round(a / 4), homeScore: Math.round(h / 4) })), teamBoxScores: [] }, stats: { injuries: [] } });
const START = NOW - 2.6 * H;
const finGame = { ...(have ? gz('feed.032.json.gz').game : mkGame({})), dateTime: new Date(START).toISOString() };
const finStats = have ? gz('stats.032.json.gz') : mkStats(102, 113);
const liveGame = { ...(have ? gz('feed.030.json.gz').game : mkGame({ status: 'inprogress', periodName: '4', timeRemainingMinutes: 2, timeRemainingSeconds: 33, awayTeamScore: 94, homeTeamScore: 113 })), dateTime: new Date(START).toISOString() };
const liveStats = have ? gz('stats.030.json.gz') : mkStats(94, 113);
const recSO = () => ({ at: START - 2 * H, ver: 'test', kind: 'pre', sport: 'nba', label: 'SAC @ OKC', names: { a: ['SAC', 'Kings'], h: ['OKC', 'Thunder'] }, start: new Date(START).toISOString(), bar: T, live: null, gameId: 24255,
  pred: { winner: { team: 'OKC', win_probability: 73 }, projected_points: { away: 104, home: 115 }, player_props: [],
    team_picks: [{ market: 'Total Points', pick: 'Over 197.5', team: 'game', counts: 'score', confidence: 80, reason: 'r' }, { market: 'Total Points', pick: 'Under 230.5', team: 'game', counts: 'score', confidence: 70, reason: 'r' }] } });
const settingsOf = (x = {}) => ({ minConf: T, open: true, apiKey: 'sk-ant-test', totalsHigh: false, learn: false, auto: false, ...x });
const listSO = { v: 1, sets: [{ id: 'mG', made: NOW - 5 * H, games: [{ key: 'nba:24255', sport: 'nba', id: 24255, label: 'SAC @ OKC', start: START }] }] };

(async () => {
  check(`(guard) Real's own answers of SAC @ OKC: ${have ? 'the watch\'s snapshots' : 'not on this machine — the same shapes cut down'} (final ${finGame.awayTeamScore}-${finGame.homeTeamScore}, ${finGame.status})`, finGame.status === 'final' && +finGame.awayTeamScore === 102 && +finGame.homeTeamScore === 113);

  // ── G13: the final read by the background reader settles the list game's readings at once ──────────────────────────────────────────
  {
    const reads = [], st = { settings: settingsOf(), 'pred:nba:24255': recSO(), multi: JSON.parse(JSON.stringify(listSO)) };
    const real = async (url, init = {}) => { const p = new URL(url).pathname; reads.push(`${init.method || 'GET'} ${p}`); const b = /\/light$/.test(p) ? { game: finGame } : /\/stats$/.test(p) ? finStats : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => JSON.parse(JSON.stringify(b)) }; };
    const S = load(['bglRead', 'bglSnap', 'wrappedFetch', 'multiHtml', 'view'], st, { file: FILE, fetch: real, setTimeout: quick, win: { XMLHttpRequest: XHR } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(S.view, { multi: 'mG', open: true });
    reads.length = 0;
    const snap = await tryV(() => S.bglRead('nba:24255'));
    const r = st['pred:nba:24255'], sp = (r.settled && r.settled.picks) || [];
    check('G13. the background\'s read of a list game at its final settles its reading at once from that read\'s box: Over 197.5 won, OKC won (it waited for the settle round, 8+ minutes on, with its own two GETs again)', !!(snap && snap.fin) && sp.some(p => p.ref === 'T1' && p.done === 'won') && sp.some(p => p.ref === 'W' && p.done === 'won'), sp);
    check('(guard) …no other request: the read\'s own /light and /stats, GET only', reads.length === 2 && reads.every(x => /^GET /.test(x)) && /\/light$/.test(reads[0]) && /\/stats$/.test(reads[1]), reads);
    check('…provisional (Real hasn\'t post-processed it): the review comes 20 minutes on, the settle round makes it firm', r.settled && r.settled.firm === false && +r.gradeAfter > Date.now(), { firm: r.settled && r.settled.firm, gradeAfter: r.gradeAfter });
    const h = strip(tryV(() => S.multiHtml(), ''));
    check('…the list says it as settled: its best pick "✓ SAC @ OKC · Total Points Over 197.5 80%", no "in now" / "out now" beside "Final · SAC 102-113 OKC"', /Final · SAC 102-113 OKC/.test(h) && /✓ SAC @ OKC · Total Points Over 197\.5 80%/.test(h) && !/ (in|out) now/.test(h), (h.match(/Best team picks.{0,160}/) || [h.slice(0, 200)])[0]);
    // (1.84.21, R-083 — his "The record says what was expected", Dec 24 2026: the wins those legs' own numbers add up to stand beside them)
    check('the tally: "Final — legs: 1 in · 0 out (expected 0.8 in) · 0 open" once no game is left and nothing is open (it said "So far")', /Final — legs: 1 in · 0 out \(expected 0\.8 in\) · 0 open/.test(h) && !/So far/.test(h), (h.match(/(So far|Final)[^·]*·[^·]*·[^·]*/) || [''])[0]);
  }
  // ── G13: a leg its final decided, before any settlement (the game on screen's final box not read yet; a reading another tab is reviewing) ─
  {
    const st = { settings: settingsOf(), 'pred:nba:24255': recSO(), multi: JSON.parse(JSON.stringify(listSO)) };
    const S = load(['bglSnap', 'multiGames', 'multiGet', 'multiBuilt', 'multiLegHtml', 'multiHtml', 'view', 'cur'], st, { file: FILE });
    const legOf = () => { const s = S.multiGet('mG'), games = S.multiGames(s), B = S.multiBuilt(s, games, T), l = B.singles.find(x => x.ref === 'T1'); return { games, l }; };
    S.bglSnap.set('nba:24255', { at: Date.now(), game: JSON.parse(JSON.stringify(liveGame)), stats: liveStats, statsAt: Date.now(), statsWhere: '', fail: 0 });
    const a = tryV(() => { const { games, l } = legOf(); return strip(S.multiLegHtml(l, games, 0)); }, 'err');
    check('(guard) a game in play: a leg the score has settled still says "✓ in now" (94-113 with 2:33 left, Over 197.5)', /Over 197\.5 80% ✓ in now/.test(a), a);
    S.bglSnap.set('nba:24255', { at: Date.now(), game: JSON.parse(JSON.stringify(finGame)), stats: finStats, statsAt: Date.now(), statsWhere: '', fail: 0, fin: true });
    const b = tryV(() => { const { games, l } = legOf(); return strip(S.multiLegHtml(l, games, 0)); }, 'err');
    check('G13. the game over, no settlement yet: its leg says "✓ won" — never "✓ in now", as if it could come back', /Over 197\.5 80% ✓ won/.test(b) && !/in now/.test(b), b);
    Object.assign(S.cur, { key: 'nba:24255', game: JSON.parse(JSON.stringify(finGame)), finalBox: null, liveBox: liveStats.playerBoxScores, livePeriods: null, liveTeamBox: null, preds: { pre: st['pred:nba:24255'] }, data: st['pred:nba:24255'], sport: 'nba' });
    const c = tryV(() => { const { games, l } = legOf(); return strip(S.multiLegHtml(l, games, 0)); }, 'err');
    check('(guard) …the game on screen at its final, its final box not read yet: "✓ in now" until it is (the box it is priced from is the last live one)', /✓ in now/.test(c) && !/✓ won/.test(c), c);
    S.cur.finalBox = 'nba:24255'; S.cur.liveBox = finStats.playerBoxScores;
    const d = tryV(() => { const { games, l } = legOf(); return strip(S.multiLegHtml(l, games, 0)); }, 'err');
    check('…and "✓ won" once its final box is read (cur.finalBox)', /✓ won/.test(d) && !/in now/.test(d), d);
  }

  // ── G7: a 12-game list opened by a tap — drawn at once, its combos' simulations made off the draw ───────────────────────────────────
  const NM = ['sgpBuild', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'fracLeftRaw', 'goalCurve', 'multiHtml', 'multiGames', 'multiGet', 'view', 'cur', 'multiSims', 'multiSim', 'onClick'];
  // (review of m1: `lists` — more than one list, and `broken` readings whose saved prep has no base, so their simulation can't be made)
  const mk12 = (o = {}, lists = [{ id: 'm12', n: 12, broken: 0 }]) => {
    const st = { settings: settingsOf({ learn: true }) };
    const S = load(NM, st, { file: FILE, ...o });
    const FXM = require('./_sgp_fx')(S, T), sets = []; let i = 0;
    for (const L of lists) {
      const games = [];
      for (let j = 0; j < L.n; j++, i++) { const sp = ['nba', 'nhl', 'soccer'][i % 3], m = FXM.moment(FXM.FX[sp]()), b = FXM.build(S, m, { at: 1700000000000 + i }); const rec = { ...JSON.parse(JSON.stringify(b.saved)), sport: sp, kind: 'pre', bar: T, label: `${b.saved.label} ${i}` }; if (j < (L.broken || 0)) rec.sgp.prep = { ...rec.sgp.prep, base: null }; st[`pred:${sp}:${900 + i}`] = rec; games.push({ key: `${sp}:${900 + i}`, sport: sp, id: 900 + i, label: rec.label, start: NOW + 3 * H + i * 60000 }); }
      sets.push({ id: L.id, made: NOW - 1000, games });
    }
    st.multi = { v: 1, sets };
    S.multiSims.clear(); Object.assign(S.view, { open: true });
    return { S, st, games: sets[0].games };
  };
  const warmAt = timers => timers.findIndex(x => x && x.fn && x.fn.name === 'mlWarmRun');
  const pumpWarm = (S, timers, max = 200) => { let n = 0, h = ''; for (;;) { const i = warmAt(timers); if (i < 0 || ++n > max) break; const { fn } = timers[i]; timers[i] = null; fn(); h = tryV(() => S.multiHtml(), ''); } return { n, h }; }; // (each turn as the panel takes it: mlWarmRun, then the draw its render() asks for)
  const click = (S, act, data = {}) => tryV(() => S.onClick({ target: { closest: () => ({ dataset: { act, ...data }, getAttribute: () => null }) } }), 'err');
  const combosOf = h => (strip(h).match(/Combos across the games.*?▸ Alt lines/) || [''])[0];
  const W = (() => { const { S } = mk12(); Object.assign(S.view, { multi: 'm12' }); const t0 = Date.now(), h = tryV(() => S.multiHtml(), ''); return { h, ms: Date.now() - t0, sims: S.multiSims.size }; })(); // (whole, as 1.67.0 drew it: no timer)
  check(`(guard) the 12-game list drawn whole (no timer to come back on): its combos at once, every simulation made inside the draw (${W.ms} ms here)`, /\d legs .{0,40}together \d+%/.test(strip(W.h)) && !/Working out the combos/.test(W.h) && W.sims === 12, W.sims);
  {
    const timers = [], { S } = mk12({ setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; } });
    click(S, 'multiOpen', { id: 'm12' });
    const t0 = Date.now(), h1 = tryV(() => S.multiHtml(), ''), ms1 = Date.now() - t0, made1 = S.multiSims.size;
    check(`G7. opened by a tap: the first draw makes none of the 12 simulations (${ms1} ms here, against ${W.ms} ms whole) — the rows and the best picks now, "Working out the combos across the 12 games read…" in the combos' place`, made1 === 0 && /Working out the combos across the 12 games read/.test(h1) && /Best team picks across the games · at your bar \(60%\+\).{0,40}1 /.test(strip(h1)) && !/together \d+%/.test(strip(h1)), { made1, w: /Working out/.test(h1) });
    let turns = 0, guard = 0;
    for (;;) { const i = timers.findIndex(x => x && x.fn && x.fn.name === 'mlWarmRun'); if (i < 0 || ++guard > 5000) break; const { fn } = timers[i]; timers[i] = null; fn(); turns++; }
    check(`…the simulations made off the draw, a slice at a time: ${turns} turns for 12 games (more than one a game — each simulation in pieces), all 12 made`, turns > 12 && S.multiSims.size === 12, { turns, sims: S.multiSims.size });
    const h2 = tryV(() => S.multiHtml(), '');
    check('(guard) …then drawn whole: the same combos, word for word, as the whole draw', !/Working out/.test(h2) && combosOf(h2) && combosOf(h2) === combosOf(W.h), [combosOf(h2).slice(0, 120), combosOf(W.h).slice(0, 120)]);
    // back from a game (1.83.8: by the word Lists; "‹ 🎯" until then) of the list (multiGo, then activate(): the list closed, mlBack kept) — its simulations kept
    const one = S.multiSims.values().next().value;
    Object.assign(S.view, { multi: null, mlBack: 'm12' });
    click(S, 'pickHead');
    const kept = S.multiSims.size, h3 = tryV(() => S.multiHtml(), '');
    check('G7. back to the list from one of its games keeps its 12 simulations (it let them go and made them all again in the draw)', kept === 12 && S.multiSims.values().next().value === one && !/Working out/.test(h3) && combosOf(h3) === combosOf(W.h), { kept, same: S.multiSims.values().next().value === one });
  }
  {
    const timers = [], { S, st, games } = mk12({ setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; } });
    for (const g of games.slice(0, 11)) S.multiSim(st[`pred:${g.key}`]); // (opened from "Your lists", whose results made all but one of them — mhFill)
    S.view.multi = '#lists'; click(S, 'multiOpen', { id: 'm12' });
    const h = tryV(() => S.multiHtml(), '');
    check('(guard) …one simulation to make (opened from "Your lists", which made the others): drawn whole, as before', !/Working out/.test(h) && S.multiSims.size === 12 && combosOf(h) === combosOf(W.h), S.multiSims.size);
    const k = games[5].key; st[`pred:${k}`] = { ...st[`pred:${k}`], at: st[`pred:${k}`].at + 1 }; // (the list showing, a game read again lands: a new reading, one simulation to make)
    const h2 = tryV(() => S.multiHtml(), '');
    check('(guard) …a reading landing while the list shows (one simulation to make): drawn whole — the combos never go away while a list reads', !/Working out/.test(h2) && S.multiSims.size === 13 && /together \d+%/.test(strip(h2)), S.multiSims.size);
  }
  {
    const { S } = mk12(); // (no timer: setTimeout gives nothing to come back on)
    click(S, 'multiOpen', { id: 'm12' });
    const h = tryV(() => S.multiHtml(), '');
    check('(guard) …no timer to come back on: whole, as before', !/Working out/.test(h) && S.multiSims.size === 12 && combosOf(h) === combosOf(W.h), S.multiSims.size);
  }
  // the review of the merge (m1 on 1.66.1): the warm first draw left "On now / Next" in — its legs are counted with the combos', so its
  // "N legs on it" / "their legs …" could change a turn later, when the list is drawn whole (the tally was already left out)
  {
    const timers = [], { S, st, games } = mk12({ setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; } });
    st.bgLive = { [games[0].key]: { st: 'pre', at: Date.now() } }; // (the background's last word on the list's first game: not started)
    const nx = h => (strip(h).match(/Next — .{0,120}?(?:legs? on it|\))/) || [''])[0];
    click(S, 'multiOpen', { id: 'm12' });
    const h1 = tryV(() => S.multiHtml(), ''); pumpWarm(S, timers); const h2 = tryV(() => S.multiHtml(), '');
    check('G7 (review of the merge). the first draw, its combos not made yet, leaves out "On now / Next" as it leaves out the tally — both count the combos\' legs, so its "N legs on it" / "their legs …" could change a turn later — and the whole draw says it', /Working out the combos/.test(h1) && !nx(h1) && !!nx(h2) && !/Working out/.test(h2), [nx(h1), nx(h2)]);
  }
  // review of m1 (G7-memo): "‹ Your lists" and back — a list whose combos multiBuilt still holds is drawn whole at once, nothing made again
  {
    const timers = [], { S } = mk12({ setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; } }, [{ id: 'm12', n: 12 }, { id: 'mB', n: 12 }]);
    click(S, 'multiOpen', { id: 'm12' }); tryV(() => S.multiHtml(), ''); pumpWarm(S, timers); const hA = tryV(() => S.multiHtml(), '');
    click(S, 'multiHome'); tryV(() => S.multiHtml(), '');
    click(S, 'multiOpen', { id: 'mB' }); tryV(() => S.multiHtml(), ''); pumpWarm(S, timers); tryV(() => S.multiHtml(), '');
    click(S, 'multiHome'); tryV(() => S.multiHtml(), '');
    const had = S.multiSims.size; click(S, 'multiOpen', { id: 'm12' });
    const t0 = Date.now(), h = tryV(() => S.multiHtml(), ''), ms = Date.now() - t0, queued = warmAt(timers) >= 0;
    check(`G7 (review). list A → "‹ Your lists" → list B (its 12 simulations push 8 of A's out of the 16 kept) → "‹ Your lists" → A: A drawn whole at once from multiBuilt's memo (${ms} ms here), its combos word for word, no simulation made again (it said "Working out the combos…" and remade 8 the draw never reads)`, had === 16 && !/Working out/.test(h) && !queued && !!combosOf(hA) && combosOf(h) === combosOf(hA) && combosOf(h) === combosOf(W.h) && S.multiSims.size === had, { had, working: /Working out/.test(h), queued, sims: S.multiSims.size });
  }
  // review of m1 (G7-loop): two simulations that can't be made — the warm-up ends, the list drawn whole, as 1.67.0 drew it
  {
    const B = (() => { const { S } = mk12({}, [{ id: 'm12', n: 12, broken: 2 }]); Object.assign(S.view, { multi: 'm12' }); return tryV(() => S.multiHtml(), ''); })(); // (whole, no timer: multiBuild's own catch)
    const timers = [], { S } = mk12({ setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; } }, [{ id: 'm12', n: 12, broken: 2 }]);
    click(S, 'multiOpen', { id: 'm12' });
    const h1 = tryV(() => S.multiHtml(), ''), P = pumpWarm(S, timers), h2 = tryV(() => S.multiHtml(), ''), left = warmAt(timers) >= 0;
    check(`G7 (review). two of a 12-game list's simulations can't be made (a saved prep with no base): the warm-up ends after one pass (${P.n} turns), no mlWarmRun timer left, the list drawn whole — the 10 made, the same combos as a whole draw (it started again after every pass: a 0 ms timer and a redraw for good, "Working out the combos…" never gone)`, /Working out/.test(h1) && P.n < 200 && !left && !/Working out/.test(h2) && /together \d+%/.test(strip(h2)) && combosOf(h2) === combosOf(B) && S.multiSims.size === 10, { turns: P.n, left, working: /Working out/.test(h2), sims: S.multiSims.size });
  }

  // ── the tally names its kind, and says "Final" once the list is over ───────────────────────────────────────────────────────────────
  {
    const S = load(['multiTallyHtml'], { settings: settingsOf() }, { file: FILE });
    const t = { n: 4, legs: { in: 2, out: 1, void: 0, push: 0, open: 1, soon: 0 }, combos: { won: 1, lost: 0, part: 0, open: 1 }, nc: 2 }, t0 = { ...t, legs: { ...t.legs, open: 0 }, combos: { ...t.combos, open: 0 } };
    const tx = (x, o) => strip(tryV(() => S.multiTallyHtml(x, o), ''));
    check('the tally names its kind: "So far (props) — legs: 2 in · 1 out · 1 open · combos: 1 won · 0 lost · 1 open" (Props and Both counted their own with nothing saying so)', tx(t, { kind: 'props' }) === 'So far (props) — legs: 2 in · 1 out · 1 open · combos: 1 won · 0 lost · 1 open', tx(t, { kind: 'props' }));
    check('…"So far (team picks and props) —" on Both; team picks, the default, as before: "So far — …"', /^So far \(team picks and props\) — legs/.test(tx(t, { kind: 'both' })) && /^So far — legs: 2 in/.test(tx(t, { kind: 'team' })) && /^So far — legs: 2 in/.test(tx(t)), [tx(t, { kind: 'both' }), tx(t)]);
    check('…"Final (props) —" once no game is left and nothing is open; still "So far" with a leg open, or a game still to come', /^Final \(props\) — legs: 2 in · 1 out · 0 open/.test(tx(t0, { kind: 'props', over: true })) && /^So far \(props\)/.test(tx(t, { kind: 'props', over: true })) && /^So far/.test(tx(t0, { kind: 'props', over: false })), [tx(t0, { kind: 'props', over: true }), tx(t, { kind: 'props', over: true })]);
  }
  // ── G14: the NHL level in overtime — sudden death, never "on track for 3.2-3.2" ────────────────────────────────────────────────────
  {
    const nmS = { a: ['SJS', 'Sharks'], h: ['VGK', 'Golden Knights'] };
    const recS = { at: NOW - 4 * H, ver: 'test', kind: 'pre', sport: 'nhl', label: 'SJS @ VGK', names: nmS, start: new Date(NOW - 2.8 * H).toISOString(), bar: T, live: null, gameId: 5501, frac: 1, fracRaw: 1,
      pred: { winner: { team: 'VGK', win_probability: 62 }, projected_points: { away: 2.8, home: 3.4 }, player_props: [], team_picks: [{ market: 'Moneyline', pick: 'VGK', team: 'VGK', counts: 'score', confidence: 62, reason: 'r' }] } };
    const gOf = o => ({ id: 5501, sport: 'nhl', status: 'inprogress', isClosed: false, period: 4, periodName: 'OT', timeRemainingMinutes: 3, timeRemainingSeconds: 52, awayTeamId: 41, homeTeamId: 42, awayTeamScore: 3, homeTeamScore: 3, awayTeam: { key: 'SJS', name: 'Sharks' }, homeTeam: { key: 'VGK', name: 'Golden Knights' }, seasonType: 'regular', dateTime: new Date(NOW - 2.8 * H).toISOString(), ...o });
    const store = { settings: settingsOf(), 'pred:nhl:5501': recS, multi: { v: 1, sets: [{ id: 'mS', made: NOW - 5 * H, kind: 'team', games: [{ key: 'nhl:5501', sport: 'nhl', id: 5501, label: 'SJS @ VGK', start: NOW - 2.8 * H }] }] } };
    const rowOf = game => {
      const S = load(['multiHtml', 'bglSnap', 'cur', 'view'], JSON.parse(JSON.stringify(store)), { file: FILE });
      return tryV(() => {
        Object.assign(S.cur, { key: 'nba:1', sport: 'nba', game: null, liveBox: null, data: null, preds: null });
        S.bglSnap.set('nhl:5501', { at: Date.now(), game, stats: { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } }, statsAt: Date.now() });
        S.view.multi = 'mS'; S.view.open = true;
        const h = strip(S.multiHtml()); const i = h.indexOf('SJS @ VGK'); return i < 0 ? h : h.slice(i, i + 260);
      }, 'err');
    };
    const ot = rowOf(gOf({})), po = rowOf(gOf({ seasonType: 'post', period: 5, periodName: '2OT', timeRemainingMinutes: 11, timeRemainingSeconds: 5 })), p3 = rowOf(gOf({ period: 3, periodName: '3rd', timeRemainingMinutes: 7, timeRemainingSeconds: 3, awayTeamScore: 2, homeTeamScore: 1 }));
    check('G14. the NHL level in overtime (SJS 3-3 VGK, OT, 3:52): the row says "sudden death: the next goal wins", never "on track for 3.2-3.2" — its final is the score now and one goal to the winner', /LIVE · SJS 3-3 VGK · OT · 3:52 · sudden death: the next goal wins/.test(ot) && !/on track for/.test(ot), ot);
    check('…a play-off overtime the same ("2OT", 3-3)', /LIVE · SJS 3-3 VGK · 2OT · 11:05 · sudden death: the next goal wins/.test(po) && !/on track for/.test(po), po);
    check('(guard) the 3rd period, 2-1: "on track for" as before', /LIVE · SJS 2-1 VGK · [^·]+· 7:03 · on track for [\d.]+-[\d.]+/.test(p3) && !/sudden death/.test(p3), p3);
    // review of m1 (G14-so): Real's own answer as a regular-season overtime runs out level (NHL 2026020550 feed.065: inprogress · 4 · "OT" ·
    //  0:00 · 3-3 · regularseason — its next answer is final · 5 · "SO" · 4-3): no more play, a shoot-out decides it
    const f65 = SN2 && fs.existsSync(path.join(SN2, 'feed.065.json.gz')) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(SN2, 'feed.065.json.gz')))).game : null;
    const g65 = f65 ? { ...f65, id: 5501, dateTime: new Date(NOW - 2.8 * H).toISOString() } : gOf({ timeRemainingMinutes: 0, timeRemainingSeconds: 0, seasonType: 'regularseason' });
    const z = rowOf(g65), eo = rowOf(gOf({ periodName: 'End OT', timeRemainingMinutes: 0, timeRemainingSeconds: 0 })), so = rowOf(gOf({ period: 5, periodName: 'SO', timeRemainingMinutes: 0, timeRemainingSeconds: 0 }));
    const pz = rowOf(gOf({ seasonType: 'post', timeRemainingMinutes: 0, timeRemainingSeconds: 0 }));
    check(`G14 (review). a regular-season overtime run out level — ${f65 ? 'Real\'s own answer, ' : ''}"OT · 0:00", 3-3, the shoot-out next: "a shoot-out decides it" (lvlTxt's words), never "sudden death: the next goal wins" (there is no more play)`, +g65.period === 4 && g65.periodName === 'OT' && /LIVE · SJS 3-3 VGK · OT · 0:00 · a shoot-out decides it/.test(z) && !/sudden death|on track for/.test(z), z);
    check('…Real\'s "End OT" and the shoot-out itself the same (they said nothing)', /LIVE · SJS 3-3 VGK · End OT · a shoot-out decides it/.test(eo) && /LIVE · SJS 3-3 VGK · SO · 0:00 · a shoot-out decides it/.test(so) && !/sudden death|on track for/.test(eo + so), [eo.slice(0, 90), so.slice(0, 90)]);
    check('…a play-off overtime at 0:00 is another overtime: sudden death still (1.67.0: "on track for")', /LIVE · SJS 3-3 VGK · OT · 0:00 · sudden death: the next goal wins/.test(pz) && !/shoot-out/.test(pz), pz);
  }
  // ── review of m1 (docs-m1): the docs name what (m1) built, and this test reads no session's folder unless asked ──────────────────
  {
    const R = process.env.RP_DOCS || path.join(__dirname, '..'), rd = f => tryV(() => fs.readFileSync(path.join(R, f), 'utf8'), '');
    const hist = rd('docs/HISTORY.md'), cl = rd('CLAUDE.md'), me = rd('tests/v167m1_unit.js');
    const NAMES = ['mlWarmOpen', 'mlWarmNeed', 'mlWarmGen', 'mlWarmKick', 'mlWarmRun', 'multiSimGen', 'multiLegsOnly', 'multiBuiltSig', 'multiBuiltHas', 'MT_KIND'];
    const miss = NAMES.filter(n => !hist.includes(n) || !cl.includes(n));
    check('docs: HISTORY.md\'s 1.67.0 block has the (m1) part and its tests line, both it and CLAUDE.md\'s layout name mlWarm*, multiSimGen, multiLegsOnly, multiBuiltSig / multiBuiltHas, MT_KIND, `fin` and `sd` / `so`, bglRead\'s settle; this test\'s snapshots only where RP_SNAPS names them (it named this session\'s scratchpad)', /\*\*1\.67\.0 \(m1\)/.test(hist) && /\(m1\) `tests\/v167m1_unit\.js`/.test(hist) && !miss.length && /1\.67\.0 \(m1\)/.test(cl) && /bglRead/.test(cl.slice(cl.indexOf('1.67.0 (m1)'))) && !!me && !/\/tmp\/claude-/.test(me), { miss, hist: /\*\*1\.67\.0 \(m1\)/.test(hist), cl: /1\.67\.0 \(m1\)/.test(cl), snaps: /\/tmp\/claude-/.test(me) });
  }
  done();
})();
