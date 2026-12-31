// 1.65.0 (f) — the games list (🎯), from the agent that watched it on 41 games: each leg's count now, a leg heading for void, where each
// game is heading, the night's tally, the rows in the order the night unfolds. Made-up fixtures in the shape of Real's answers (college
// basketball, the NBA, the NHL); every check of new behaviour fails on 1.64.5, the ones marked (guard) pass on both.
//   node tests/v165f_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const load = (names, store = {}, opts = {}) => { try { return load0(names, store, { ...opts, ...(FILE ? { file: FILE } : {}) }); } catch (e) { return { err: String(e) }; } };
const H = 3600e3, NOW = Date.now();
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const tryV = f => { try { return f(); } catch (e) { return { err: String(e && e.stack || e).split('\n').slice(0, 3).join(' | ') }; } };

// ── fixtures ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const AW = 277, HM = 2523, NM = { a: ['RMX', 'Robert Morris X', 'Colonials X'], h: ['WVX', 'West Virginia X', 'Mountaineers X'] };
const pp = (player, team, market, line, pick, projection, lo, hi, confidence) => ({ player, team, market, line: String(line), pick, projection, range_low: lo, range_high: hi, confidence, reason: 'r', against: 'a' });
const tp = (market, pick, team, confidence, extra = {}) => ({ market, pick, team, counts: 'score', confidence, reason: 'r', against: 'a', ...extra });
const recOf = (sport, label, names, pts, picks, props, extra = {}) => ({ sport, label, kind: 'pre', at: NOW - 5 * H, ver: '1.64.5', bar: 60, names, frac: 1, fracRaw: 1, live: null,
  pred: { summary: 's', winner: { team: names.h[0], win_probability: 80 }, projected_points: pts, team_picks: picks, player_props: props, player_projections: [], key_factors: [], risks: [] }, ...extra });
const row = (first, last, teamId, sv, extra = {}) => ({ playerId: `${teamId}-${last}`, teamId, player: { firstName: first, lastName: last, displayName: `${first[0]}. ${last}`, teamId }, didNotPlay: false, statValues: Object.entries(sv).map(([label, value]) => ({ label, value })), ...extra });
const side = (teamId, n, pre) => Array.from({ length: n }, (_, i) => row(`${pre}${i}`, `Player${pre}${i}`, teamId, { min: 12, pts: 6, reb: 2, ast: 1 }));
const bball = (per, min, a, h, o = {}) => ({ id: 77, sport: 'ncaaw', status: 'inprogress', isClosed: false, period: per, periodName: `${['1st', '2nd', '3rd', '4th'][per - 1]} Quarter`, timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamId: AW, homeTeamId: HM, awayTeamScore: a, homeTeamScore: h, awayTeam: { key: 'RMX', name: 'Colonials X' }, homeTeam: { key: 'WVX', name: 'Mountaineers X' }, seasonType: 'regular', ...o });
const recW = recOf('ncaaw', 'RMX @ WVX', NM, { away: 52, home: 80 }, [tp('Moneyline', 'WVX', 'WVX', 90)],
  [pp('Jo Obiro', 'WVX', 'Rebounds', 4.5, 'over', 6.2, 3, 9, 79), pp('Mya Traorex', 'RMX', 'Rebounds', 3.5, 'over', 4.6, 2, 7, 75)]);
const gamesW = (rec = recW) => [{ key: 'ncaaw:77', sport: 'ncaaw', id: 77, label: 'RMX @ WVX', start: NOW - 1.5 * H, rec }];
const legO = { gi: 0, ref: 'P1', t: recW.pred.player_props[0], alt: false, isProp: true, c: 79 }, legT = { gi: 0, ref: 'P2', t: recW.pred.player_props[1], alt: false, isProp: true, c: 75 };
const boxW = (o = {}) => [...side(HM, 6, 'H').map((r, i) => (i === 0 ? row('Jo', 'Obiro', HM, { min: 18, pts: 9, reb: 3, ast: 1 }) : r)), ...side(AW, o.away ?? 6, 'A'), ...(o.extra || [])];
const NAMES = ['multiLegLive', 'multiLegHtml', 'multiComboLive', 'multiCardHtml', 'multiHtml', 'multiGames', 'multiGet', 'liveBase', 'bglSnap', 'cur', 'view', 'settings'];
const onScreen = (S, game, box, rec = recW, key = 'ncaaw:77') => Object.assign(S.cur, { key, sport: game.sport, game, liveBox: box, liveTeamBox: [], livePeriods: [], liveInjuries: [], data: rec, preds: { pre: rec, live: null, half: null, live2: null }, boxAt: Date.now() });

// ── 1) a leg's count now ────────────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const S = load(NAMES, { settings: { minConf: 60 } });
  const r = S.err ? { err: S.err } : tryV(() => {
    onScreen(S, bball(2, 6, 24, 30), boxW());
    const lv = S.multiLegLive(legO, gamesW()), h = plain(S.multiLegHtml(legO, gamesW(), 0));
    // the same game read by the background while another is on screen
    S.bglSnap.set('ncaaw:77', { at: Date.now(), game: bball(2, 6, 24, 30), stats: { playerBoxScores: boxW(), gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } }, statsAt: Date.now() });
    Object.assign(S.cur, { key: 'nhl:1', sport: 'nhl', game: null, liveBox: null, data: null, preds: null });
    const bg = S.multiLegLive(legO, gamesW());
    return { lv, h, bg };
  });
  check('a prop leg in play says where it stands: "3 so far, needs 2 more" beside its chance now', !r.err && r.lv && r.lv.cnt === '3 so far, needs 2 more' && Number.isFinite(r.lv.pct), r.err || r.lv);
  check('…on its row: "Rebounds Over 4.5 · 3 so far, needs 2 more · … % now"', !r.err && /Jo Obiro (?:in the game )?· Rebounds Over 4\.5 · 3 so far, needs 2 more .*\d+% now/.test(r.h) /* (1.96.0: where she is, beside her name) */, r.err || r.h);
  check('…a game the background keeps up to date (another game on screen): the same words from its box', !r.err && r.bg && r.bg.cnt === '3 so far, needs 2 more', r.err || r.bg);
}
{ // a team number and a score leg, the NHL's — the tracker's own words
  const S = load(NAMES, { settings: { minConf: 60 } });
  const nm = { a: ['BOX', 'Boston X'], h: ['TOX', 'Toronto X'] };
  const rec = recOf('nhl', 'BOX @ TOX', nm, { away: 2.8, home: 3.3 }, [tp('Moneyline', 'TOX', 'TOX', 62), { market: 'Total Shots on Goal', pick: 'Over 59.5', team: 'game', counts: 'shots on goal', projection: 62, confidence: 66, reason: 'r', against: 'a' }], []);
  const g = [{ key: 'nhl:5', sport: 'nhl', id: 5, label: 'BOX @ TOX', start: NOW - 1.2 * H, rec }];
  const game = { id: 5, sport: 'nhl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeamScore: 1, homeTeamScore: 3, awayTeam: { key: 'BOX' }, homeTeam: { key: 'TOX' }, seasonType: 'regular' };
  const r = S.err ? { err: S.err } : tryV(() => {
    onScreen(S, game, [], rec, 'nhl:5'); S.cur.liveTeamBox = [{ teamId: 1, statValues: [{ label: 'sog', value: '14' }] }, { teamId: 2, statValues: [{ label: 'sog', value: '17' }] }];
    return { ml: S.multiLegLive({ gi: 0, ref: 'T1', t: rec.pred.team_picks[0], alt: false, isProp: false, c: 62 }, g), sog: S.multiLegLive({ gi: 0, ref: 'T2', t: rec.pred.team_picks[1], alt: false, isProp: false, c: 66 }, g) };
  });
  check('a score leg says the score part as the tracker words it: "TOX up 2 with ~30 min left"', !r.err && r.ml && /^TOX up 2 with ~?\d+(?::\d\d)? ?(min )?left$/.test(r.ml.cnt || ''), r.err || r.ml);
  check('a team-number leg says its count: "31 shots on goal so far, needs 29 more"', !r.err && r.sog && /^31 shots on goal so far, needs 29 more$/.test(r.sog.cnt || ''), r.err || r.sog);
}

// ── 2) a leg heading for void ───────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const S = load(NAMES, { settings: { minConf: 60 } });
  const look = (game, box, sport = 'ncaaw') => { const rec = { ...recW, sport }, g = [{ ...gamesW(rec)[0], sport, key: `${sport}:77` }]; onScreen(S, { ...game, sport }, box, rec, `${sport}:77`); return { lv: S.multiLegLive({ ...legT, t: rec.pred.player_props[1] }, g), h: plain(S.multiLegHtml({ ...legT, t: rec.pred.player_props[1] }, g, 0)) }; };
  const r = S.err ? { err: S.err } : tryV(() => ({
    past: look(bball(3, 5, 40, 60), boxW()),
    early: look(bball(2, 8, 20, 26), boxW()),
    empty: look(bball(3, 5, 40, 60), []),
    few: look(bball(3, 5, 40, 60), boxW({ away: 3 })),
    sameLast: look(bball(3, 5, 40, 60), boxW({ extra: [row('Kay', 'Traorex', AW, { min: 9, pts: 2, reb: 1 })] })),
    soccer: look({ ...bball(2, 70, 1, 2), periodName: '2nd Half' }, boxW(), 'soccer'),
    fin: look({ ...bball(4, 0, 52, 84), status: 'Final', isClosed: true }, boxW()),
    dnp: look({ ...bball(3, 5, 40, 60), sport: 'nba' }, boxW({ extra: [row('Mya', 'Traorex', AW, {}, { didNotPlay: true })] }), 'nba'),
    stale: (() => { const o = look(bball(3, 5, 40, 60), boxW()); S.cur.boxAt = Date.now() - 10 * 60000; return { lv: S.multiLegLive({ ...legT }, gamesW()), h: plain(S.multiLegHtml({ ...legT }, gamesW(), 0)), was: o }; })(),
    bgStale: (() => { Object.assign(S.cur, { key: 'nhl:1', sport: 'nhl', game: null, liveBox: null, data: null, preds: null });
      const at = Date.now(), mk = statsAt => { S.bglSnap.set('ncaaw:77', { at, game: bball(3, 5, 40, 60), stats: { playerBoxScores: boxW(), gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } }, statsAt }); return plain(S.multiLegHtml({ ...legT }, gamesW(), 0)); };
      return { fresh: mk(at), old: mk(at - 12 * 60000) }; })(),
  }));
  check('past halfway, not in Real\'s box while her side has 6 with a line: "hasn\'t played yet — likely void" (it read "6% now", "1% now")', !r.err && r.past.lv && r.past.lv.lv === true && /Mya Traorex · Rebounds Over 3\.5 .*hasn't played yet — likely void/.test(r.past.h) && !/% now/.test(r.past.h), r.err || r.past);
  check('…the NBA, which lists her with no line (didNotPlay, no stats): the same', !r.err && r.dnp.lv && r.dnp.lv.lv === true, r.err || r.dnp);
  check('(guard) before halfway: her chance now as before', !r.err && !(r.early.lv && r.early.lv.lv) && /% now/.test(r.early.h), r.err || r.early);
  check('(guard) an empty box (not read yet): never "likely void"', !r.err && !/likely void/.test(r.empty.h), r.err || r.empty);
  check('(guard) her side with only 3 players with a line: not yet', !r.err && !/likely void/.test(r.few.h), r.err || r.few);
  check('(guard) a row with her last name (a name Real writes another way): never void on a name', !r.err && !/likely void/.test(r.sameLast.h), r.err || r.sameLast);
  check('(guard) soccer (substitutes come on late): never', !r.err && !/likely void/.test(r.soccer.h), r.err || r.soccer);
  check('…a list game the background keeps up to date: the same from its last read of the box', !r.err && /hasn't played yet — likely void/.test(r.bgStale.fresh), r.err || r.bgStale);
  check('…but never from a box older than the game\'s state (Real\'s /stats didn\'t come; the tab away): her chance now, as before', !r.err && !/likely void/.test(r.stale.h) && !/likely void/.test(r.bgStale.old) && /likely void/.test(r.stale.was.h), r.err || { stale: r.stale, bg: r.bgStale });
  check('(guard) at the final the tracker settles it: void — she didn\'t play', !r.err && r.fin.lv && r.fin.lv.done === 'void' && !/likely void/.test(r.fin.h), r.err || r.fin);
}
{ // a combo holding her: its now without her leg, said so; every other leg in — never "now 100%"
  const S = load(NAMES, { settings: { minConf: 60 } });
  const nm2 = { a: ['AAX', 'Aces X'], h: ['BBX', 'Bears X'] }, rec2 = recOf('ncaam', 'AAX @ BBX', nm2, { away: 70, home: 80 }, [tp('Moneyline', 'BBX', 'BBX', 76)], []);
  const games = [...gamesW(), { key: 'ncaam:9', sport: 'ncaam', id: 9, label: 'AAX @ BBX', start: NOW + 3 * H, rec: rec2 }];
  const won = [gamesW()[0], { ...games[1], rec: { ...rec2, settled: { at: NOW, picks: [{ ref: 'T1', done: 'won' }] } } }];
  const l9 = { gi: 1, ref: 'T1', t: rec2.pred.team_picks[0], alt: false, isProp: false, c: 76 };
  const x = { size: 2, c: 57, p: 0.57, legs: [legT, l9], parts: [{ n: 1, p: 0.75 }, { n: 1, p: 0.76 }], games: 2, pairs: 0 };
  const r = S.err ? { err: S.err } : tryV(() => { onScreen(S, bball(3, 5, 40, 60), boxW()); return { cl: S.multiComboLive(x, games), card: plain(S.multiCardHtml(x, games, 0, 'm1')), card2: plain(S.multiCardHtml(x, won, 1, 'm1')) }; });
  check('a combo with a leg heading for void: its now without that leg (76%), "if Mya Traorex is void"', !r.err && r.cl && r.cl.pct === 76 && /now 76% if Mya Traorex is void/.test(r.card), r.err || { cl: r.cl, card: r.card });
  check('…every other leg in: "every other leg in now — Mya Traorex hasn\'t played yet", never "now 100%"', !r.err && /every other leg in now — Mya Traorex hasn't played yet/.test(r.card2) && !/now 100%/.test(r.card2), r.err || r.card2);
}
{ // (review F2) every leg heading for void: no now, and never "every other leg in" — there is no other leg
  const S = load(NAMES, { settings: { minConf: 60 } });
  const nm2 = { a: ['CCX', 'Cats X'], h: ['DDX', 'Dogs X'] }, rec2 = recOf('ncaam', 'CCX @ DDX', nm2, { away: 60, home: 70 }, [], [pp('Jon Benchx', 'CCX', 'Points', 5.5, 'over', 7, 2, 11, 72)]);
  const games = [...gamesW(), { key: 'ncaam:2', sport: 'ncaam', id: 2, label: 'CCX @ DDX', start: NOW - 1.5 * H, rec: rec2 }];
  const x = { size: 2, c: 54, p: 0.54, legs: [legT, { gi: 1, ref: 'P1', t: rec2.pred.player_props[0], alt: false, isProp: true, c: 72 }], parts: [{ n: 1, p: 0.75 }, { n: 1, p: 0.72 }], games: 2, pairs: 0 };
  const r = S.err ? { err: S.err } : tryV(() => {
    Object.assign(S.cur, { key: 'nhl:999', sport: 'nhl', game: null, liveBox: null, data: null, preds: null });
    const box = () => ({ playerBoxScores: [...side(AW, 7, 'A'), ...side(HM, 7, 'H')], gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } });
    S.bglSnap.set('ncaaw:77', { at: Date.now(), game: bball(3, 5, 40, 50), stats: box(), statsAt: Date.now() });
    S.bglSnap.set('ncaam:2', { at: Date.now(), game: { ...bball(2, 12, 40, 50, { id: 2, sport: 'ncaam' }), periodName: '2nd Half' }, stats: box(), statsAt: Date.now() });
    return { cl: S.multiComboLive(x, games), card: plain(S.multiCardHtml(x, games, 0, 'm1')) };
  });
  check('(review) every leg heading for void: no now ("no leg\'s player has played yet — likely void"), never "every other leg in now", never "now 100%"', !r.err && r.cl && r.cl.pct == null && r.cl.allVoid === true && /2 legs · together 54% · no leg's player has played yet — likely void/.test(r.card) && !/every other leg/.test(r.card) && !/now 100%/.test(r.card), r.err || { cl: r.cl && { ...r.cl, lvd: r.cl.lvd && r.cl.lvd.length }, card: r.card });
}

// ── 3) where each game is heading, on its row ───────────────────────────────────────────────────────────────────────────────────────
{
  const nmH = { a: ['TOX', 'Toronto X'], h: ['MIX', 'Minnesota X'] };
  const recH = recOf('nhl', 'TOX @ MIX', nmH, { away: 3.2, home: 3.4 }, [tp('Moneyline', 'MIX', 'MIX', 55)], []);
  const gH = { id: 6, sport: 'nhl', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: 7, timeRemainingSeconds: 3, awayTeamId: 1, homeTeamId: 2, awayTeamScore: 2, homeTeamScore: 1, awayTeam: { key: 'TOX' }, homeTeam: { key: 'MIX' }, seasonType: 'regular' };
  const tn = recOf('tennis', 'A. Ace vs B. Base', { a: ['A. Ace'], h: ['B. Base'] }, { away: 2, home: 1 }, [tp('Match Winner', 'A. Ace', 'A. Ace', 70)], []);
  const store = { settings: { minConf: 60 }, 'pred:ncaaw:77': recW, 'pred:nhl:6': recH, 'pred:tennis:8': tn,
    multi: { v: 1, sets: [{ id: 'm1', made: NOW - 6 * H, kind: 'team', games: [{ key: 'ncaaw:77', sport: 'ncaaw', id: 77, label: 'RMX @ WVX', start: NOW - 1.5 * H }, { key: 'nhl:6', sport: 'nhl', id: 6, label: 'TOX @ MIX', start: NOW - 2 * H }, { key: 'tennis:8', sport: 'tennis', id: 8, label: 'A. Ace vs B. Base', start: NOW - H }] }] },
    bgLive: { 'tennis:8': { at: NOW - 60000, st: 'live', sc: [1, 0], pn: 'Set 2' } } };
  const S = load(NAMES, store);
  const r = S.err ? { err: S.err } : tryV(() => {
    const gW = bball(3, 5, 40, 60); onScreen(S, gW, boxW());
    S.bglSnap.set('nhl:6', { at: Date.now(), game: gH, stats: { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } }, statsAt: Date.now() });
    S.view.multi = 'm1'; S.view.open = true;
    const h = plain(S.multiHtml());
    const BW = S.liveBase(recW, gW, {}), BH = (() => { const k = { ...S.cur }; Object.assign(S.cur, { key: 'nhl:6', game: gH, liveTeamBox: [], liveBox: [] }); try { return S.liveBase(recH, gH, {}); } finally { Object.assign(S.cur, k); } })();
    return { h, w: `${Math.round(BW.a + BW.ra)}-${Math.round(BW.h + BW.rh)}`, n: `${(BH.a + BH.ra).toFixed(1)}-${(BH.h + BH.rh).toFixed(1)}` };
  });
  const rowOf = lab => (r.h || '').slice((r.h || '').indexOf(`${lab} `)).split(/ (?:RMX @ WVX|TOX @ MIX|A\. Ace vs B\. Base|Best team picks) /)[0];
  check(`an NHL row in play says where the game is heading: "LIVE · TOX 2-1 MIX · 3rd period · 7:03 · on track for ${r.n}"`, !r.err && new RegExp(`LIVE · TOX 2-1 MIX · [^·]+· 7:03 · on track for ${String(r.n).replace(/\./g, '\\.')}`).test(rowOf('TOX @ MIX')), r.err || rowOf('TOX @ MIX'));
  check(`…the game on screen too (college basketball, whole points): "on track for ${r.w}"`, !r.err && new RegExp(`LIVE · RMX 40-60 WVX · .*on track for ${r.w}`).test(rowOf('RMX @ WVX')), r.err || rowOf('RMX @ WVX'));
  check('…the pre-game read stays beside it ("read TOX 3.2-3.4 MIX")', !r.err && /on track for [\d.]+-[\d.]+ .*(?:read TOX 3\.2-3\.4|proj\. TOX 3\.2–3\.4) MIX/.test(rowOf('TOX @ MIX')) /* (1.70.7 F4: a projected score reads "proj." — never in the live score's form) */, r.err || rowOf('TOX @ MIX'));
  check('(guard) a one-on-one match in play: no "on track for"', !r.err && /A\. Ace vs B\. Base Tennis · LIVE/.test(r.h) && !/on track for/.test(rowOf('A. Ace vs B. Base')), r.err || rowOf('A. Ace vs B. Base'));
}

// ── 4) the night's tally, and 5) the rows in the order the night unfolds ───────────────────────────────────────────────────────────
{
  const T = 60, st = { settings: { totalsHigh: false, minConf: T, learn: true } };
  const S = load(['sgpBuild', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'fracLeftRaw', 'goalCurve', 'multiHtml', 'multiBuilt', 'multiGames', 'multiGet', 'multiTally', 'cur', 'view', 'settings', 'bglSnap'], st);
  const r = S.err ? { err: S.err } : tryV(() => {
    const FXM = require('./_sgp_fx')(S, T), R = {}, ids = { nba: 7, nhl: 101 };
    for (const sport of ['nba', 'nhl']) { const m = FXM.moment(FXM.FX[sport]()), b = FXM.build(S, m, { at: 1700000000000 + Object.keys(R).length }); R[sport] = { ...JSON.parse(JSON.stringify(b.saved)), sport, kind: 'pre', bar: T }; }
    st.multi = { v: 1, sets: [{ id: 'mA', made: NOW - 5 * H, games: [{ key: 'nba:7', sport: 'nba', id: 7, label: R.nba.label, start: NOW - 3 * H }, { key: 'nhl:101', sport: 'nhl', id: 101, label: R.nhl.label, start: NOW - 4 * H }] }] };
    st['pred:nba:7'] = R.nba; st['pred:nhl:101'] = R.nhl;
    const s = S.multiGet('mA'), B = S.multiBuilt(s, S.multiGames(s), T), legs = B.singles;
    const nbaL = legs.filter(l => l.gi === 0), nhlL = legs.filter(l => l.gi === 1);
    st['pred:nba:7'] = { ...R.nba, settled: { at: NOW, final: { away: 110, home: 104 }, picks: [{ ref: nbaL[0].ref, done: 'won' }, ...(nbaL[1] ? [{ ref: nbaL[1].ref, done: 'lost' }] : [])] } };
    st['pred:nhl:101'] = { ...R.nhl, settled: { at: NOW, final: { away: 3, home: 2 }, picks: nhlL[0] ? [{ ref: nhlL[0].ref, done: 'void' }] : [] } };
    Object.assign(S.view, { multi: 'mA', open: true });
    const h = plain(S.multiHtml());
    const games = S.multiGames(S.multiGet('mA')), t = S.multiTally(B.singles.slice(0, 12), B.combos, games);
    return { h, t, nb: nbaL.length, nh: nhlL.length };
  });
  const tl = !r.err ? (/So far — legs: [^]*?(?= Each game is read in full)/.exec(r.h) || [''])[0] : '';
  // (1.84.21, R-083 — his "The record says what was expected", Dec 24 2026: the wins those legs' own numbers add up to stand beside them)
  check('the night\'s tally at the top of the list: "So far — legs: N in · N out · N void · N open · combos: …"', !r.err && /^So far — legs: [1-9]\d* in · [1-9]\d* out(?: \(expected [\d.]+ in\))? · [1-9]\d* void · \d+ open · combos: \d+ won · \d+ lost/.test(tl) && r.h.indexOf('So far — legs') < r.h.indexOf('Each game is read in full'), r.err || tl || r.h.slice(0, 300));
  check('…its numbers are the legs\' own marks (one in, one out, one void here) and every leg once', !r.err && r.t && r.t.legs.in === 1 && r.t.legs.out === 1 && r.t.legs.void === 1 && r.t.legs.in + r.t.legs.out + r.t.legs.void + r.t.legs.push + r.t.legs.open === r.t.n, r.err || r.t);
}
{ // (review F1) the tally at the top and "These combos so far" under the combos: one rule — a combo with a leg out now (the NHL's Under 6.5 at
  // 4-3) is lost in both, and its card says so ("✗ a leg out now", not "now 0%")
  const T = 60, st = { settings: { totalsHigh: false, minConf: T, learn: true } };
  const S = load(['sgpBuild', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'fracLeftRaw', 'goalCurve', 'multiHtml', 'multiBuilt', 'multiGames', 'multiGet', 'multiTally', 'multiComboLive', 'multiDone', 'multiCardHtml', 'cur', 'view', 'settings', 'bglSnap'], st);
  const r = S.err ? { err: S.err } : tryV(() => {
    const FXM = require('./_sgp_fx')(S, T), R = {}; let n = 0;
    const mk = (sport, tweak) => { const f = FXM.FX[sport](); if (tweak) tweak(f); const m = FXM.moment(f), b = FXM.build(S, m, { at: 1700000000000 + n++ }); return { ...JSON.parse(JSON.stringify(b.saved)), sport, kind: 'pre', bar: T }; };
    R.a = mk('nba'); R.c = mk('nba');
    R.b = mk('nhl', f => { f.team_picks = f.team_picks.filter(t => !/^Total Goals$/.test(t.market)); f.team_picks.push({ market: 'Total Goals', pick: 'Under 6.5', team: 'game', counts: 'score', confidence: 78, reason: 'r', against: 'a' }); });
    st.multi = { v: 1, sets: [{ id: 'mT', made: NOW - 6 * H, games: [{ key: 'nba:7', sport: 'nba', id: 7, label: R.a.label, start: NOW - 4 * H }, { key: 'nba:8', sport: 'nba', id: 8, label: R.c.label, start: NOW - 4 * H }, { key: 'nhl:101', sport: 'nhl', id: 101, label: R.b.label, start: NOW - 2 * H }] }] };
    st['pred:nba:7'] = R.a; st['pred:nba:8'] = R.c; st['pred:nhl:101'] = R.b;
    const s = S.multiGet('mT'), B = S.multiBuilt(s, S.multiGames(s), T);
    const legsOf = gi => [...new Set([...B.singles, ...B.combos.flatMap(x => x.legs)].filter(l => l.gi === gi).map(l => l.ref))];
    const fin = (R0, gi) => ({ ...R0, settled: { at: NOW, final: { away: 120, home: 100 }, picks: legsOf(gi).map(ref => ({ ref, done: 'won' })), lines: Object.fromEntries(legsOf(gi).filter(x => /^[gd]/.test(x)).map(x => [x, 'won'])) } });
    st['pred:nba:7'] = fin(R.a, 0); st['pred:nba:8'] = fin(R.c, 1);
    S.bglSnap.set('nhl:101', { at: Date.now(), game: { id: 101, sport: 'nhl', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeamScore: 4, homeTeamScore: 3, seasonType: 'regular' }, stats: null, statsAt: 0 });
    Object.assign(S.cur, { key: 'nfl:1', game: null });
    Object.assign(S.view, { multi: 'mT', open: true });
    const h = plain(S.multiHtml()), games = S.multiGames(S.multiGet('mT'));
    const lostNow = B.combos.filter(x => !S.multiDone(x, games) && (S.multiComboLive(x, games) || {}).lost);
    return { h, nLost: lostNow.length, card: lostNow.length ? plain(S.multiCardHtml(lostNow[0], games, 0, 'mT')) : '' };
  });
  const tl = !r.err ? (/So far — [^]*?(?= Each game is read in full)/.exec(r.h) || [''])[0] : '', ol = !r.err ? (/These combos so far: [^]*? open/.exec(r.h) || [''])[0] : '';
  const tn = /combos: (\d+) won · (\d+) lost(?: \(expected [\d.]+\))?(?: · (\d+) not whole)? · (\d+) open/.exec(tl), on = /These combos so far: (\d+) won · (\d+) lost(?: \(expected [\d.]+\))?(?: · (\d+) not whole)? · (\d+) open/.exec(ol); // (1.84.21, R-083: what they were expected to win, beside)
  check('(review) the tally at the top and "These combos so far" agree: a combo with a leg out now is lost in both (here: one won, ' + (r.nLost || 'N') + ' lost now)', !r.err && r.nLost > 0 && tn && on && tn[1] === on[1] && tn[2] === on[2] && (tn[3] || '0') === (on[3] || '0') && tn[4] === on[4] && +on[2] >= r.nLost, r.err || { tl, ol, nLost: r.nLost });
  check('…its card says "✗ a leg out now", not "now 0%"', !r.err && /✗ a leg out now/.test(r.card) && !/now 0%/.test(r.card), r.err || r.card);
}
{ // nothing decided yet: no tally line
  const S = load(['multiTally', 'multiTallyHtml'], { settings: { minConf: 60 } });
  const r = S.err ? { err: S.err } : tryV(() => { const games = gamesW(), t = S.multiTally([legO, legT], [], games); return { t, h: S.multiTallyHtml(t) }; });
  check('no tally line before anything is decided: a list with every leg open says nothing yet', !r.err && r.h === '' && r.t.legs.open === 2, r.err || r);
}
{ // the order: in play first, the least time left on top; then due and to come by their start; the finished folded under "N results"
  const nmX = (a, h) => ({ a: [a], h: [h] }), mk = (sp, lab, a, h) => recOf(sp, lab, nmX(a, h), { away: 3, home: 3 }, [tp('Moneyline', h, h, 60)], []);
  const nhlG = (id, per, min, a, h) => ({ id, sport: 'nhl', status: 'inprogress', isClosed: false, period: per, periodName: `${['1st', '2nd', '3rd'][per - 1]}`, timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeamScore: a, homeTeamScore: h, seasonType: 'regular' });
  const store = { settings: { minConf: 60 },
    'pred:nhl:1': mk('nhl', 'AAA @ BBB', 'AAA', 'BBB'), 'pred:nba:2': mk('nba', 'CCC @ DDD', 'CCC', 'DDD'), 'pred:nhl:3': mk('nhl', 'EEE @ FFF', 'EEE', 'FFF'),
    'pred:nhl:4': { ...mk('nhl', 'GGG @ HHH', 'GGG', 'HHH'), settled: { at: NOW, final: { away: 1, home: 4 }, picks: [] } }, 'pred:nhl:5': mk('nhl', 'III @ JJJ', 'III', 'JJJ'), 'pred:nhl:6': mk('nhl', 'KKK @ LLL', 'KKK', 'LLL'),
    multi: { v: 1, sets: [{ id: 'mO', made: NOW - 6 * H, games: [
      { key: 'nhl:4', sport: 'nhl', id: 4, label: 'GGG @ HHH', start: NOW - 4 * H }, { key: 'nhl:1', sport: 'nhl', id: 1, label: 'AAA @ BBB', start: NOW - 2.5 * H }, { key: 'nhl:3', sport: 'nhl', id: 3, label: 'EEE @ FFF', start: NOW - 50 * 60000 },
      { key: 'nba:2', sport: 'nba', id: 2, label: 'CCC @ DDD', start: NOW - 30 * 60000 }, { key: 'nhl:6', sport: 'nhl', id: 6, label: 'KKK @ LLL', start: NOW + 2 * H }, { key: 'nhl:5', sport: 'nhl', id: 5, label: 'III @ JJJ', start: NOW - 10 * 60000 }] }] },
    bgLive: { 'nba:2': { at: NOW - 60000, st: 'live', sc: [20, 18], pn: '1st Quarter' } } };
  const S = load(['multiHtml', 'bglSnap', 'cur', 'view', 'settings'], store);
  const r = S.err ? { err: S.err } : tryV(() => {
    S.bglSnap.set('nhl:1', { at: Date.now(), game: nhlG(1, 3, 2, 2, 2), stats: null, statsAt: 0 });
    S.bglSnap.set('nhl:3', { at: Date.now(), game: nhlG(3, 1, 15, 0, 0), stats: null, statsAt: 0 });
    Object.assign(S.view, { multi: 'mO', open: true });
    const h0 = plain(S.multiHtml()); S.view.multiRes = { id: 'mO', open: true }; const h1 = plain(S.multiHtml()); S.view.multiRes = undefined;
    return { h0, h1 };
  });
  const at = (h, lab) => (h || '').indexOf(`${lab} N`);
  check('the rows in the night\'s order: in play, the least time left first (3rd period 2:00, then the NBA game 30 minutes in, then a late-starting 1st period), then due, then to come',
    !r.err && at(r.h0, 'AAA @ BBB') >= 0 && at(r.h0, 'AAA @ BBB') < at(r.h0, 'CCC @ DDD') && at(r.h0, 'CCC @ DDD') < at(r.h0, 'EEE @ FFF') && at(r.h0, 'EEE @ FFF') < at(r.h0, 'III @ JJJ') && at(r.h0, 'III @ JJJ') < at(r.h0, 'KKK @ LLL'), r.err || r.h0.slice(0, 700));
  check('…the finished game folded under "▸ 1 result" (it was the first row, by its start)', !r.err && /▸ 1 result /.test(r.h0) && at(r.h0, 'GGG @ HHH') < 0, r.err || r.h0.slice(0, 700));
  check('…a tap opens it, under its heading, after the rest', !r.err && /▾ 1 result /.test(r.h1) && at(r.h1, 'GGG @ HHH') > r.h1.indexOf('▾ 1 result') && at(r.h1, 'GGG @ HHH') > at(r.h1, 'KKK @ LLL') && /GGG @ HHH NHL · Final · GGG 1-4 HHH/.test(r.h1), r.err || r.h1.slice(0, 900));
}
{ // every game over: the results show without a tap (nothing else to show) (guard on the old order's look: a list all final still lists them)
  const store = { settings: { minConf: 60 }, 'pred:nhl:4': { ...recOf('nhl', 'GGG @ HHH', { a: ['GGG'], h: ['HHH'] }, { away: 3, home: 3 }, [], []), settled: { at: NOW, final: { away: 1, home: 4 }, picks: [] } },
    multi: { v: 1, sets: [{ id: 'mF', made: NOW - 6 * H, games: [{ key: 'nhl:4', sport: 'nhl', id: 4, label: 'GGG @ HHH', start: NOW - 4 * H }] }] } };
  const S = load(['multiHtml', 'view', 'settings'], store);
  const h = S.err ? S.err : tryV(() => { Object.assign(S.view, { multi: 'mF', open: true }); return plain(S.multiHtml()); });
  check('(guard) a list whose every game is over still shows them without a tap', typeof h === 'string' && /GGG @ HHH NHL · Final · GGG 1-4 HHH/.test(h), h);
}
{ // a game with no reading yet, and an older reading with no projected score, both in play: their rows as before, nothing thrown (guard)
  const old = recOf('nhl', 'MMM @ NNN', { a: ['MMM'], h: ['NNN'] }, null, [tp('Moneyline', 'NNN', 'NNN', 61)], [], { ver: '1.40.0' }); delete old.pred.projected_points;
  const store = { settings: { minConf: 60 }, 'pred:nhl:21': old,
    multi: { v: 1, sets: [{ id: 'mN', made: NOW - 6 * H, games: [{ key: 'nhl:20', sport: 'nhl', id: 20, label: 'OOO @ PPP', start: NOW - 40 * 60000 }, { key: 'nhl:21', sport: 'nhl', id: 21, label: 'MMM @ NNN', start: NOW - 60 * 60000 }] }] } };
  const S = load(['multiHtml', 'bglSnap', 'view', 'settings'], store);
  const h = S.err ? S.err : tryV(() => {
    S.bglSnap.set('nhl:21', { at: Date.now(), game: { id: 21, sport: 'nhl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 4, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeamScore: 0, homeTeamScore: 1, seasonType: 'regular' }, stats: null, statsAt: 0 });
    Object.assign(S.view, { multi: 'mN', open: true }); return plain(S.multiHtml());
  });
  check('(guard) a game not read yet and an older reading with no projected score, in play: their rows, no "on track for"', typeof h === 'string' && /MMM @ NNN NHL · LIVE · MMM 0-1 NNN/.test(h) && /OOO @ PPP NHL/.test(h) && !/on track for/.test(h), h);
}
{ // the fold's tap: as drawn, the other way; another list opened starts folded as its own state says. The phone's 44 px buttons (source)
  const S = load(['pickAct', 'view'], { settings: { minConf: 60 } });
  const el = (v, id = 'm2') => ({ getAttribute: k => (k === 'aria-expanded' ? v : null), dataset: { id } });
  const r = S.err ? { err: S.err } : tryV(() => { const o = {}, op = () => (S.view.multiRes && S.view.multiRes.id === S.view.multi ? S.view.multiRes.open : undefined); S.view.multi = 'm1';
    S.pickAct('multiRes', el('false')); o.open = op(); S.pickAct('multiRes', el('true')); o.shut = op();
    S.view.multiRes = { id: 'm1', open: true }; S.pickAct('multiOpen', el('x', 'm1')); o.same = op(); S.pickAct('multiOpen', el('x', 'm2')); o.other = op(); return o; });
  check('the results fold opens and shuts on a tap; the same list kept as you left it, another list opened as its own state says', !r.err && r.open === true && r.shut === false && r.same === true && r.other === undefined, r.err || r);
  const SRC = require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
  check('the results fold is a list button (the phone\'s 44 px rule — .lnk[data-act^=multi])', /data-act="multiRes" aria-expanded=/.test(SRC) && /\.wrap\.ph \.gnv, \.wrap\.ph \.lnk\[data-act\^=multi\]/.test(SRC));
}
{ // (review F3) a list made in the picker (pickRead) opens as its own state says — not with the last list's fold shut
  const rec = (label, a, h) => ({ ...recOf('nhl', label, { a: [a], h: [h] }, { away: 3, home: 3 }, [], []), settled: { at: NOW, final: { away: 1, home: 4 }, picks: [] } });
  const gs = [{ key: 'nhl:4', sport: 'nhl', id: 4, label: 'GGG @ HHH', start: NOW - 4 * H }, { key: 'nhl:5', sport: 'nhl', id: 5, label: 'III @ JJJ', start: NOW - 4 * H }];
  const store = { settings: { minConf: 60 }, 'pred:nhl:4': rec('GGG @ HHH', 'GGG', 'HHH'), 'pred:nhl:5': rec('III @ JJJ', 'III', 'JJJ'), multi: { v: 1, sets: [{ id: 'mA', made: NOW - 6 * H, games: gs }] } };
  const S = load(['multiHtml', 'pickAct', 'view', 'settings'], store);
  const r = S.err ? { err: S.err } : tryV(() => {
    Object.assign(S.view, { multi: 'mA', open: true });
    const a0 = plain(S.multiHtml());
    S.pickAct('multiRes', { getAttribute: k => (k === 'aria-expanded' ? 'true' : null), dataset: {} }); // you shut list A's results
    const a1 = plain(S.multiHtml());
    S.view.pick = { day: 0, sport: 'nhl', sel: gs.map(g => ({ ...g })), set: null, busy: new Set() }; S.view.multi = null;
    try { S.pickAct('pickRead', { dataset: {} }); } catch { /* timers stubbed */ }
    return { a0, a1, id: S.view.multi, b: plain(S.multiHtml()) };
  });
  check('(review) list A\'s results shut by a tap; a new list made in the picker, every game over, opens with its results shown ("▾ 2 results")', !r.err && /▾ 2 results/.test(r.a0) && /▸ 2 results/.test(r.a1) && r.id && r.id !== 'mA' && /▾ 2 results/.test(r.b) && /GGG @ HHH NHL · Final/.test(r.b), r.err || { id: r.id, b: String(r.b).slice(0, 300) });
}
done();
