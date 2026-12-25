// tests/v168g_unit.js — 1.68.0 (g): football, baseball, tennis and UFC, the lines and rows the readings already held for them.
// Football: each side's touchdowns among the panel's own lines from the projected score (#60), tonight's efficiency on the Total tile —
// third downs, the red zone, big plays (#77), an anytime-touchdown card's red-zone share (#111), the plays and pass rate before the game
// (#128). Baseball: "A run this half-inning" — the windows' own half-inning (#48) — and a pitcher's outs and strikeout ladders on the
// Projections expand (#57). Tennis: the Total and Spread tiles in games and sets (#61), the serve so far on the Match tile (#137). UFC: the
// fight from here, round by round, and each team card's line from here (#80). Every fixture is made up in Real's shapes (REAL-DATA.md).
// Its review (r1–r5, each failing on the build before it): r1 an in-game touchdowns row Claude wrote at what the side had stops the line
// from the score; r2 a pitcher's own Strikeouts / Outs Recorded lines left to his ladders, each rung said once; r3 the half-inning's run
// at the side's own share of its rest, ESPN's third out the half over, the final closed by Real's line score; r4 slimOld lets uf.sr go;
// r5 the tennis Total tile says its line only (the LIVE line says the games).
//   node tests/v168g_unit.js   (RP_FILE=<another copy> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const drawn = []; let TNS = null;
const near = (a, b, e = 1e-6) => Number.isFinite(a) && Math.abs(a - b) < e;
const P0 = v => `${Math.round(100 * v)}%`;

const store = { settings: { minConf: 60, learn: false, totalsHigh: false, open: true } };
const S0 = load(['cur', 'view', 'settings', 'trackPick', 'supportOf', 'tagBets', 'genLines', 'fgTdRows', 'fgEffKeep', 'fgEffTxt', 'fgEffBox', 'fdTotHtml', 'fgRzKeep', 'fgRzHtml', 'fpKeep', 'fpPlaysHtml', 'fgKeep', 'gameTotHtml',
  'propRow', 'lbRowHtml', 'winHtml', 'bbWinHtml', 'bbHalfNow', 'winLoad', 'extBase', 'bbLadHtml', 'playerPropsHtml', 'ownProj', 'propChance', 'tnTileAdd', 'tnUnitsTxt', 'tnHeadHtml', 'tnsKeep', 'tnServeHtml', 'tnTileHtml', 'tnAtOf', 'tileHtml',
  'ufNow', 'ufFrom', 'ufLive', 'ufFromHtml', 'ufStripHtml', 'ufCardHtml', 'ufSrOf', 'slimOld'], store);
// (a name another copy of the script doesn't have reads as a function drawing nothing, so the copy reports rather than stops)
const S = new Proxy(S0, { get: (o, k) => (k in o || typeof k !== 'string' ? o[k] : () => '') });

// ===================================================================== football
const fN = { a: ['KC', 'Kansas City', 'Chiefs'], h: ['DEN', 'Denver', 'Broncos'] };
const kick = (sport, pred, names) => { const game = { id: 1, sport, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true };
  const rec = { sport, pred, frac: 1, fracRaw: 1, names, live: null }; return { support: (t, p, a) => S.supportOf(t, p, a, rec, game, null), track: (t, p) => S.trackPick(t, p, rec, game, null) }; };
const fPred = (o = {}) => ({ projected_points: { away: 27.5, home: 20.3 }, winner: { team: 'KC', win_probability: 70 }, team_picks: o.picks || [], player_props: [], period_points: [], team_stats: o.ts || [{ team: 'KC', stat: 'sacks', value: 2.8, low: 1, high: 5 }], player_projections: [] });
const genF = (pred, o = {}) => { S.tagBets(pred, fN, 'nfl'); Object.assign(S.cur, { sport: 'nfl', liveBox: null, liveTeamBox: null, preds: {} }); const k = kick('nfl', pred, fN); return S.genLines(pred, { sport: 'nfl', names: fN, live: o.live || null, T: 60, fracRaw: 1, support: o.live ? null : k.support, track: o.track || k.track }); };
const tdOf = (G, m) => (G?.team || []).find(t => t.market === m);
const PER = (0.5125 + 0.0525 + 0.0265) / (7 * 0.5125 + 3 * 0.4015 + 6 * 0.0525 + 8 * 0.0265 + 2 * 0.007); // (a touchdown's share of the scoring plays over the points a play — EVENT_PTS.nfl)

// --------------------------------------------------- #60 the touchdowns lines
{ const G = genF(fPred()), kc = tdOf(G, 'KC Touchdowns (scored)'), dn = tdOf(G, 'DEN Touchdowns (scored)'), tt = tdOf(G, 'Total Touchdowns (both sides)');
  T('#60: no touchdowns row in team_stats — each side\'s "Touchdowns (scored)" line from the projected score (KC 27.5 × the scoring plays\' mix ≈ 3.1, DEN 2.3) and the game\'s (5.3)' /* (5.4 on the mix before football's own clock) */, () => [kc && dn && tt && kc.projection === Math.round(27.5 * PER * 10) / 10 && dn.projection === Math.round(20.3 * PER * 10) / 10 && tt.projection === Math.round(47.8 * PER * 10) / 10 && kc.counts === 'touchdowns' && kc.team === 'KC' && kc.gen === 1, (G?.team || []).map(t => `${t.market} ${t.pick} ${t.projection}`)]);
  T('#60: …priced as the tracker counts touchdowns (a Poisson on the projection): KC Over 2.5, its chance the teamStatChance of it, a safer line past the aim; the reason names the projected score', () => [kc && /^(Over|Under) \d+\.5$/.test(kc.pick) && kc.confidence >= 50 && /projected score \(KC 27\.5\): about 3\.1 touchdowns by its scoring plays' mix/.test(kc.reason) && /From the projection: 3\.1 touchdowns/.test(kc.against) && (!kc.alt_pick || kc.alt_confidence >= 75), kc && `${kc.pick} ${kc.confidence} · ${kc.alt_pick} ${kc.alt_confidence} · ${kc.reason}`]); }
{ const G = genF(fPred({ ts: [{ team: 'KC', stat: 'touchdowns', value: 3.4, low: 1, high: 6 }, { team: 'DEN', stat: 'touchdowns', value: 2.0, low: 0, high: 4 }] })), kc = tdOf(G, 'KC Touchdowns (scored)');
  T('#60: a touchdowns row for both sides — the row\'s own lines stand (3.4, "the reading\'s team numbers"), none made from the score', () => [kc && kc.projection === 3.4 && /team numbers/.test(kc.reason) && (G.team || []).filter(t => /Touchdowns/.test(t.market)).length === 3, (G?.team || []).filter(t => /Touchdowns/.test(t.market)).map(t => `${t.market} ${t.projection} ${t.reason}`)]); }
{ const G = genF(fPred({ ts: [{ team: 'KC', stat: 'touchdowns', value: 3.4, low: 1, high: 6 }] })), dn = tdOf(G, 'DEN Touchdowns (scored)'), tt = tdOf(G, 'Total Touchdowns (both sides)');
  T('#60: …a row for one side only: the other side\'s line from its score, no game line mixing the two', () => [dn && /projected score \(DEN 20\.3\)/.test(dn.reason) && !tt && tdOf(G, 'KC Touchdowns (scored)')?.projection === 3.4, (G?.team || []).map(t => t.market)]); }
{ const p = fPred({ picks: [{ market: 'KC Team Touchdowns', pick: 'Over 2.5', confidence: 64, team: 'KC', counts: 'touchdowns', reason: 'r', against: 'a' }] }), G = genF(p);
  T('#60: Claude\'s own pick on KC\'s touchdowns leaves KC\'s line out; DEN\'s still made', () => [G && !tdOf(G, 'KC Touchdowns (scored)') && !!tdOf(G, 'DEN Touchdowns (scored)'), (G?.team || []).map(t => t.market)]); }
{ const live = { away: 14, home: 7, period: '2nd Quarter', clock: '8:14' }, track = (t, ip) => (/Touchdowns/.test(t.market) && t.pick === 'Over 99.5' ? { p: 0.01, nums: { have: t.team === 'KC' ? 2 : 1 } } : { p: 0.6, done: null, nums: {} });
  const G = genF(fPred(), { live, track }), kc = tdOf(G, 'KC Touchdowns (scored)'), want = Math.round((2 + (27.5 - 14) * PER) * 10) / 10;
  T('#60: in-game — from where each side stood at the reading (KC 2 touchdowns at 14) plus its points still to come (13.5 × the mix): projection 3.5, at0 2, never a line at or under what it had', () => [kc && kc.projection === want && kc.at0 === 2 && /14 when read\): about 3\.5 touchdowns by its scoring plays' mix · 2 when read/.test(kc.reason) && +kc.pick.split(' ')[1] > 2, kc && `${kc.pick} ${kc.projection} at0 ${kc.at0} · ${kc.reason}`]); }
{ // (r1) the reading's own touchdowns rows decide, as Claude wrote them — never the ones genLines kept a line of
  const live = { away: 14, home: 7, period: '2nd Quarter', clock: '8:14' }, track = (t, ip) => (/Touchdowns/.test(t.market) && t.pick === 'Over 99.5' ? { p: 0.01, nums: { have: t.team === 'KC' ? 2 : 1 } } : { p: 0.6, done: null, nums: {} });
  const G = genF(fPred({ ts: [{ team: 'KC', stat: 'touchdowns', value: 2, low: 2, high: 3, at0: 2 }, { team: 'DEN', stat: 'touchdowns', value: 2.2, low: 1, high: 4, at0: 1 }] }), { live, track }), td = (G?.team || []).filter(t => /Touchdowns/.test(t.market));
  T('#60 (r1): in-game, the reading\'s KC touchdowns row at what KC had (2, at0 2: no more to come) — no KC line from the projected score beside it; DEN\'s from its own row', () => [!td.some(t => t.market === 'KC Touchdowns (scored)') && !td.some(t => /projected score/.test(t.reason || '')) && td.some(t => t.market === 'DEN Touchdowns (scored)' && /team numbers/.test(t.reason)), td.map(t => `${t.market} ${t.pick} ${t.reason}`)]);
  const G2 = genF(fPred({ ts: [{ team: 'game', stat: 'touchdowns', value: 5, low: 3, high: 7 }] })), td2 = (G2?.team || []).filter(t => /Touchdowns/.test(t.market));
  T('#60 (r1): a game\'s touchdowns row (no side) — no side\'s line from the score beside the total it says', () => [!td2.length, td2.map(t => `${t.market} ${t.projection}`)]); }
T('#60: a team touchdowns leg in the combos is the score layer\'s own touchdown draws (sgpTeamVar — correlated with the score legs), so a line from the score is one of the score\'s', () => [/if \(alts === TD_ALTS && L\.td\) \{[^\n]*v\[i\] = at0 \+ L\.td\[si\]\[i\]/.test(SRC), 'source']);
T('#60: soccer and basketball make no touchdowns line (football only)', () => [S.fgTdRows && S.fgTdRows('nba', 110, 104, null, null, null, s => s).length === 0 && S.fgTdRows('nfl', 27.5, 20.3, null, null, null, s => (s === 'a' ? 'KC' : 'DEN')).length === 3, 'fgTdRows']);

// --------------------------------------------------- #77 the efficiency row
const t3 = (s, m, l) => ({ s, m, l });
const sm = (a, h, xa, xh, o = {}) => ({ a, h, x: { a: xa, h: xh }, ended: true, pv: 1, ...o });
const effX = (n, conv, trips, tds, r10, p20) => ({ t3: t3([Math.ceil(n / 3), Math.ceil(conv / 3)], [Math.ceil(n / 3), Math.floor(conv / 3)], [n - 2 * Math.ceil(n / 3), conv - Math.ceil(conv / 3) - Math.floor(conv / 3)]), dr: [11, 60, 24, 4, 3, 3, trips, tds, 600, 11], ex: [r10, p20, 25, 35] });
const KC = 11, DEN = 22;
const gameF = { id: 9100, sport: 'nfl', status: 'inprogress', isClosed: false, awayTeamId: KC, homeTeamId: DEN, awayTeam: { key: 'KC', name: 'Chiefs' }, homeTeam: { key: 'DEN', name: 'Broncos' }, period: 2, periodName: '2nd Quarter', timeRemainingMinutes: 6, timeRemainingSeconds: 2, awayTeamScore: 10, homeTeamScore: 7, additionalInfo: {} };
const pbpPast = { 1: sm(KC, 31, effX(12, 5, 3, 2, 4, 3), effX(12, 4, 2, 1, 2, 2)), 2: sm(41, KC, effX(13, 6, 2, 1, 3, 2), effX(13, 5, 4, 3, 5, 3)), 3: sm(DEN, 51, effX(14, 5, 3, 1, 3, 2), effX(12, 3, 2, 1, 2, 1)), 4: sm(61, DEN, effX(12, 4, 2, 1, 2, 1), effX(12, 5, 3, 2, 3, 2)) };
const pbpNow = sm(KC, DEN, { t3: t3([2, 2], [2, 1], [3, 1]), dr: [4, 20, 10, 2, 1, 1, 2, 1, 200, 4], ex: [2, 1, 9, 12] }, { t3: t3([1, 1], [2, 0], [3, 1]), dr: [4, 18, 7, 1, 2, 1, 1, 0, 220, 4], ex: [1, 0, 8, 11] }, { ended: false });
const dF = { game: gameF, live: true, extra: { pbp: pbpPast, pbpNow }, players: { players: [] }, deep: {}, stats: null };
const fe = S.fgEffKeep ? S.fgEffKeep(dF, true) : null;
T('#77: the reading keeps tonight\'s third downs by distance, red-zone trips and touchdowns, big plays (pbpNow) and the usual over the last games read', () => [fe && fe.n.a.t3[0][0] === 2 && fe.n.a.t3[2][1] === 1 && fe.n.a.rz[0] === 2 && fe.n.a.rz[1] === 1 && fe.n.a.ex[0] === 2 && fe.n.h.rz[0] === 1 && fe.u.a.g === 2 && fe.u.h.g === 2 && fe.u.a.rz[0] === 3 + 4, fe]);
T('#77: …a pre-game reading keeps the usual only (no play-by-play of tonight yet)', () => { const f2 = S.fgEffKeep({ ...dF, live: false }, false); return [f2 && f2.u && !f2.n, f2]; });
const recFlive = { at: Date.now() - 600e3, sport: 'nfl', kind: 'live', names: fN, live: { away: 10, home: 7, period: '2nd Quarter', clock: '8:14' }, fe, pred: fPred() };
const setF = (o = {}) => Object.assign(S.cur, { sport: 'nfl', key: 'nfl:9100', gameId: 9100, game: { ...gameF, ...(o.g || {}) }, data: o.rec || recFlive, preds: { pre: null, live: o.rec || recFlive, half: null, live2: null }, liveBox: null, livePeriods: null, liveTeamBox: o.tb || null, liveInjuries: null });
setF();
{ const t = txt(S.fgEffTxt ? S.fgEffTxt(S.cur.game, 'nfl') : ''); drawn.push(t);
  T('#77: the Total tile in play: "Efficiency at the reading (2nd Quarter 8:14, 10-7): KC 3rd down 4/7 (short 2/2, medium 1/2, long 1/3), red zone 1 TD in 2 trips, big plays 3 …" and the usual beside it', () => [/^Efficiency at the reading \(2nd Quarter 8:14, 10-7\): KC 3rd down 4\/7 \(short 2\/2, medium 1\/2, long 1\/3\), red zone 1 TD in 2 trips, big plays 3 \(2 runs of 10\+, 1 passes of 20\+\) — DEN 3rd down 2\/6/.test(t) && /usual: 3rd down KC \d+% · DEN \d+%, red-zone TDs KC 71% · DEN 50%/.test(t), t]);
  const tot = txt(S.fdTotHtml ? S.fdTotHtml(S.cur.game, 'nfl') : '');
  T('#77: …drawn among the Total tile\'s football rows (fdTotHtml)', () => [/Efficiency at the reading/.test(tot), tot]); }
setF({ tb: [{ teamId: KC, statValues: [{ label: 'yds', value: '210' }, { label: '3rd', value: '5-11' }, { label: 'rz', value: '2/3' }] }, { teamId: DEN, statValues: [{ label: '3rd', value: '3-10' }, { label: 'rz', value: '1-2' }] }] });
T('#77: Real\'s team box first where it carries third downs and the red zone as made / tried: "Tonight (Real\'s box): 3rd downs KC 5/11 · DEN 3/10 · red zone KC 2/3 · DEN 1/2"', () => { const t = txt(S.fgEffTxt(S.cur.game, 'nfl')); return [/^Tonight \(Real's box\): 3rd downs KC 5\/11 · DEN 3\/10 · red zone KC 2\/3 · DEN 1\/2/.test(t), t]; });
T('#77: …a percentage or a single number in the box is never read as made / tried', () => [S.fgEffBox && S.fgEffBox([{ teamId: 1, statValues: [{ label: '3rd', value: '45%' }, { label: 'rz', value: '3' }] }], 1) === null, 'fgEffBox']);
setF({ rec: { ...recFlive, fe: { v: 1, u: fe ? fe.u : null } } });
T('#77: no in-game reading with tonight\'s counts and nothing in the box: nothing said', () => [S.fgEffTxt && S.fgEffTxt(S.cur.game, 'nfl') === '', 'empty']);
setF({ g: { status: 'final', isClosed: true } });
T('#77: …nor at the final', () => [S.fgEffTxt && S.fgEffTxt(S.cur.game, 'nfl') === '', 'final']);

// --------------------------------------------------- #111 the red-zone share
const ply = (t20, c20, td20, t10, c10) => [t20 + 2, t20, 30, c20 + 3, 15, t20, c20, td20, t10, c10, 0, td20];
const rzPast = { 1: sm(KC, 31, { ply: { 501: ply(2, 0, 1, 1, 0), 502: ply(0, 3, 1, 0, 2), 503: ply(1, 0, 0, 0, 0) } }, {}), 2: sm(41, KC, {}, { ply: { 501: ply(2, 0, 0, 1, 0), 502: ply(0, 2, 1, 0, 1), 503: ply(2, 1, 0, 1, 0) } }), 3: sm(KC, 51, { ply: { 501: ply(1, 0, 1, 1, 0), 502: ply(0, 4, 0, 0, 1) } }, {}) };
const dRz = { game: gameF, live: false, extra: { pbp: rzPast }, players: { players: [{ id: 501, firstName: 'Travis', lastName: 'Kelce', position: 'TE' }, { id: 502, firstName: 'Isiah', lastName: 'Pacheco', position: 'RB' }, { id: 503, firstName: 'Xavier', lastName: 'Worthy', position: 'WR' }] }, deep: {}, stats: null };
const rz = S.fgRzKeep ? S.fgRzKeep(dRz) : null, kel = rz && rz.p.find(z => z[1] === 'Travis Kelce');
T('#111: the reading keeps who gets the targets and carries inside the 20 and the 10 (3 games of KC\'s play by play): Kelce 5 targets inside the 20 of KC\'s 8, 2 TDs; names and numbers only', () => [rz && kel && kel[2] === 'a' && kel[3] === 5 && kel[4] === 0 && kel[7] === 2 && rz.T.a[0] === 8 && rz.T.a[1] === 10 && rz.T.a[4] === 3 && !rz.T.h, rz]);
const recRz = { at: Date.now() - 3600e3, sport: 'nfl', kind: 'pre', names: fN, live: null, rz, pred: fPred() };
setF({ g: { status: 'scheduled', period: 0 }, rec: recRz });
{ const card = txt(S.fgRzHtml ? S.fgRzHtml({ player: 'Travis Kelce', team: 'KC', market: 'Anytime Touchdown Scorer', line: '0.5', pick: 'over', confidence: 52 }, recRz) : ''); drawn.push(card);
  T('#111: an anytime-touchdown card: "Red zone, last 3 games: targets inside the 20: 5 of KC\'s 8 (63%) · touches inside the 10: 3 of 6 · 2 TDs inside the 20"', () => [/^Red zone, last 3 games: targets inside the 20: 5 of KC's 8 \(63%\) · touches inside the 10: 3 of \d+ · 2 TDs inside the 20$/.test(card), card]);
  const pc = txt(S.fgRzHtml({ player: 'Isiah Pacheco', team: 'KC', market: 'Rushing Touchdowns', line: '0.5', pick: 'over', confidence: 52 }, recRz));
  T('#111: …a back\'s: "carries inside the 20: 9 of 10"', () => [/carries inside the 20: 9 of 10/.test(pc), pc]);
  T('#111: …never on a passing-touchdowns or yards card, nor for a player it has no count of', () => [S.fgRzHtml({ player: 'Patrick Mahomes', market: 'Passing Touchdowns', line: '1.5', pick: 'over' }, recRz) === '' && S.fgRzHtml({ player: 'Travis Kelce', market: 'Receiving Yards', line: '55.5', pick: 'over' }, recRz) === '' && S.fgRzHtml({ player: 'Nobody Here', market: 'Anytime TD', line: '0.5', pick: 'over' }, recRz) === '', 'none']);
  const row = txt(S.propRow ? S.propRow({ player: 'Travis Kelce', team: 'KC', market: 'Anytime Touchdown Scorer', line: '0.5', pick: 'over', confidence: 52, projection: 0.6, reason: 'r', against: 'a' }) : '');
  T('#111: …drawn on his prop card (propRow)', () => [/Red zone, last 3 games: targets inside the 20: 5 of KC's 8/.test(row), row.slice(0, 300)]);
  const lb = txt(S.lbRowHtml ? S.lbRowHtml({ t: { player: 'Travis Kelce', team: 'KC', market: 'Anytime Touchdown Scorer', line: '0.5', pick: 'over', confidence: 52 }, rec: recRz, isProp: true, asRead: true, c: 52, pct: 52, q: 'q' }, 0, fN) : '');
  T('#111: …and on the Live board\'s card (lbRowHtml)', () => [/Red zone, last 3 games/.test(lb), lb.slice(0, 300)]); }

// --------------------------------------------------- #128 the plays and pass rate before the game
{ const d = { game: gameF }; if (S.fpKeep) { S.fpKeep(d, gameF, KC, 64.2, 0.58, 5.61, 6, false); S.fpKeep(d, gameF, DEN, 60.4, 0.523, 5.1, 6, false); }
  const out = {}; if (S.fgKeep) S.fgKeep(out, { ...dRz, fbPlays: d.fbPlays }, 'nfl', false, gameF);
  T('#128: PER-PLAY EFFICIENCY\'s plays tonight kept with the reading (fp: plays, pass rate, yards a play, games — numbers only), with the red-zone counts', () => [out.fp && near(out.fp.a[0], 64.2) && near(out.fp.a[1], 0.58) && near(out.fp.h[0], 60.4) && out.rz && !out.fe === false || (out.fp && out.rz), out]);
  const r = { ...recRz, fp: out.fp };
  setF({ g: { status: 'scheduled', period: 0, awayTeamScore: 0, homeTeamScore: 0 }, rec: r });
  const tot = txt(S.gameTotHtml ? S.gameTotHtml(r) : ''); drawn.push(tot);
  T('#128: the pre-game Total tile: "Plays tonight: KC ~64 (58% passes: ~37 throws, ~27 runs) · DEN ~60 (52% passes: ~32 throws, ~29 runs) — ~125 in all, from both sides\' tempo"', () => [/projected 47\.8 Plays tonight: KC ~64 \(58% passes: ~37 throws, ~27 runs\) · DEN ~60 \(52% passes: ~32 throws, ~29 runs\) — ~125 in all, from both sides' tempo \(before the game script\)/.test(tot), tot]);
  setF({ rec: r });
  T('#128: …in play the tile is the lines\' (never the pre-game plays)', () => [!/Plays tonight/.test(txt(S.gameTotHtml(r))), txt(S.gameTotHtml(r)).slice(0, 120)]); }
T('#128: the briefing\'s PER-PLAY EFFICIENCY keeps its plays tonight for the reading (fpKeep, one line in its loop)', () => [/EL\.push\(`\$\{tk\(me\)\} plays tonight[^\n]*\n\s*fpKeep\(d, game, me, x, pr, P\.ypp, P\.n, tg\.length < 10\);/.test(SRC), 'fpKeep']);
T('#77 #111 #128 #137: the save keeps them outside pred (fgKeep in run()), and slimOld lets them go', () => [/fgKeep\(out, data, sport, liveG, now\)/.test(SRC) && /delete v\.fe; delete v\.rz; delete v\.fp; delete v\.tns;/.test(SRC), 'source']);

// ===================================================================== baseball
const bN = { a: ['NYY', 'New York', 'Yankees'], h: ['BOS', 'Boston', 'Red Sox'] };
const bPred = { projected_points: { away: 4.6, home: 4.3 }, winner: { team: 'NYY', win_probability: 55 }, team_picks: [], player_props: [], period_points: [], team_stats: [],
  player_projections: [{ player: 'Gerrit Cole', team: 'NYY', stats: [{ stat: 'IP', value: 6, low: 4.1, high: 7.2 }, { stat: 'K', value: 7.2, low: 4, high: 10 }, { stat: 'H', value: 5.1, low: 3, high: 8 }] }, { player: 'Aaron Judge', team: 'NYY', stats: [{ stat: 'H/AB', value: 1.1, low: 0, high: 3 }] }] };
const recB = { at: Date.now() - 3600e3, sport: 'mlb', kind: 'pre', pred: bPred, names: bN, frac: 1, fracRaw: 1, live: null, bbk: { v: 1, lk: [{ id: 801, s: 'a', nm: 'Gerrit Cole', fn: 'Gerrit', ln: 'Cole', n: 8, ex: 94, lo: 86, hi: 102, ppi: 16, six: 5, xo: 18 }] } };
const gB = { id: 5501, sport: 'mlb', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'NYY' }, homeTeam: { key: 'BOS' }, period: 6, periodName: 'Top 6th', awayTeamScore: 3, homeTeamScore: 2, dateTime: new Date(Date.now() - 2 * 3600e3).toISOString() };
Object.assign(S.cur, { sport: 'mlb', key: 'mlb:5501', gameId: 5501, game: gB, data: recB, preds: { pre: recB, live: null, half: null, live2: null }, liveBox: null, liveTeamBox: null, livePeriods: null });
// (r3: a pre-game reading's rest for a side is its projected runs — liveBase undone of the game's time left — shared over its own 9 halves;
//  the half in play × what is left of it; ÷ a run-scoring play's mean runs, EVENT_PTS.mlb's 1.73)
const pHalf = (s, f) => Math.round(100 * (1 - Math.exp(-((bPred.projected_points[s === 'a' ? 'away' : 'home'] / 9) * f) / 1.73)));
{ const w = txt(S.winHtml(recB)); drawn.push(w); const want = pHalf('a', 1);
  T('#48: baseball has a time window: "This half-inning · Top 6th, NYY batting (outs not read: from its start) · A run N%" — NYY\'s runs to come by the tracker, its share of its 4 halves left, a scoring play\'s mean runs', () => [w.includes(`This half-inning · Top 6th, NYY batting (outs not read: from its start) · A run ${want}%`) && /never graded/.test(w) && !/second learner/.test(w), w]);
  gB.awayTeamScore = 4; const w2 = txt(S.winHtml(recB));
  T('#48: …NYY scores in it: "A run ✓ — NYY 3 → 4" (no "Earlier" row for the half still in play)', () => [w2.includes('Top 6th, NYY batting (outs not read: from its start) · A run ✓ — NYY 3 → 4') && !/Earlier half-innings/.test(w2), w2]);
  gB.periodName = 'Mid 6th'; const w3 = txt(S.winHtml(recB)), w3p = pHalf('h', 1);
  T('#48 (r3): at the break the next half — the home side\'s own share, a ninth of its rest (4 halves of its 9 to bat, not the game\'s 3½ ninths):  "Next half-inning · Bottom 6th, BOS batting · A run N%", and the half just played under "Earlier half-innings: ✓ Top 6th: a run came"', () => [w3.includes(`Next half-inning · Bottom 6th, BOS batting · A run ${w3p}%`) && w3.includes('Earlier half-innings ✓ Top 6th: a run came'), w3]);
  gB.periodName = 'Bot 6th'; S.extBase && S.extBase.set('mlb:5501', { at: Date.now(), inning: 6, half: 'bot', outs: 2, a: 4, h: 2 });
  const w4 = txt(S.winHtml(recB)), w4p = pHalf('h', 1 / 3);
  T('#48: with ESPN\'s outs (baseSit): "Bottom 6th, BOS batting, 2 outs · A run N%" — a third of the half left', () => [w4.includes(`This half-inning · Bottom 6th, BOS batting, 2 outs · A run ${w4p}%`), w4]);
  S.extBase && S.extBase.set('mlb:5501', { at: Date.now(), inning: 6, half: 'bot', outs: 3, a: 4, h: 2 }); const w4b = txt(S.winHtml(recB));
  T('#48 (r3): ESPN\'s third out is the half over — "Next half-inning · Top 7th", never "A run 1%" on the half that has ended', () => [w4b.includes('Next half-inning · Top 7th, NYY batting') && !/A run 1%/.test(w4b) && w4b.includes('✗ Bottom 6th: no run'), w4b]);
  S.extBase && S.extBase.delete('mlb:5501');
  gB.periodName = 'Top 7th'; gB.period = 7; const w5 = txt(S.winHtml(recB));
  T('#48: the half over with BOS still on 2: "✗ Bottom 6th: no run", the next window open', () => [w5.includes('Earlier half-innings ✗ Bottom 6th: no run ✓ Top 6th: a run came') && w5.includes('Top 7th, NYY batting'), w5]);
  gB.periodName = 'Bot 7th'; txt(S.winHtml(recB)); gB.periodName = 'Top 8th'; gB.period = 8; const w6 = txt(S.winHtml(recB));
  T('#48: …and the game\'s record once 3 are settled: "This game\'s windows — 1 of 4 came in · they said N% on average at their start"', () => [/This game's windows — 1 of 4 came in · they said \d+% on average at their start/.test(w6), w6]);
  const kept = S.winLoad ? S.winLoad('mlb', 5501) : { w: [] };
  T('#48: kept with the other windows (winl, k "run": the half, the side, the score at its start, its chance then) — never a 1.54 second-learner mark', () => [kept.w.length >= 5 && kept.w.every(x => x.k === 'run' && Number.isFinite(x.hx) && /^[ah]$/.test(x.s)) && !kept.w.some(x => x.l2) && !Object.keys(store).some(k => /^l2/.test(k) && JSON.stringify(store[k]).includes('win:run')), kept.w.map(x => `${x.hx}${x.s}${x.done || ''}`)]);
  gB.periodName = 'Mid 9th'; gB.period = 9; gB.homeTeamScore = 6; const w7 = txt(S.winHtml(recB));
  T('#48: the home side ahead after the 9th\'s top — no half to follow, no window opened', () => [!/Next half-inning · Bottom 9th/.test(w7), w7]);
  Object.assign(gB, { status: 'final', isClosed: true, periodName: 'Final' }); const w8 = txt(S.winHtml(recB));
  T('#48: at the final the open windows close and the list stays ("Earlier half-innings")', () => [/Earlier half-innings/.test(w8) && S.winLoad('mlb', 5501).w.every(x => x.done), w8]); }
{ // (r3) a game ended after the 9th's top, the home side ahead: its Bottom 8th window closed by Real's line score, never "unseen"
  const gF = { ...gB, id: 5502, status: 'inprogress', isClosed: false, period: 8, periodName: 'Bot 8th', awayTeamScore: 2, homeTeamScore: 3 };
  Object.assign(S.cur, { key: 'mlb:5502', gameId: 5502, game: gF, livePeriods: null }); txt(S.winHtml(recB));
  const open8 = (S.winLoad('mlb', 5502).w || []).find(x => x.hx === 15);
  Object.assign(gF, { status: 'final', isClosed: true, period: 9, periodName: 'Final', homeTeamScore: 4 });
  const inn = (k, a, h) => ({ label: String(k), awayTeamScore: a, homeTeamScore: h });
  S.cur.livePeriods = [inn(1, 0, 1), inn(2, 1, 0), inn(3, 0, 0), inn(4, 0, 1), inn(5, 1, 0), inn(6, 0, 0), inn(7, 0, 1), inn(8, 0, 1), inn(9, 0, null), { label: 'H', awayTeamScore: 6, homeTeamScore: 9 }, { label: 'E', awayTeamScore: 0, homeTeamScore: 1 }];
  const w9 = txt(S.winHtml(recB)), shut = (S.winLoad('mlb', 5502).w || []).find(x => x.hx === 15);
  T('#48 (r3): a home Bottom 8th window open at the final — the 9th\'s bottom never played — is ✓ by the line score (its 8th: 1 run), not "unseen"', () => [open8 && shut && shut.done === 'yes' && w9.includes('✓ Bottom 8th: a run came'), [open8 && open8.v0, shut && shut.done, w9]]);
  // the same line score, the window opened after the 8th's run (home 4): the half's own row has a run, but not after the window opened
  const gG = { ...gF, id: 5503, status: 'inprogress', isClosed: false, period: 8, periodName: 'Bot 8th', homeTeamScore: 4 };
  const lp = S.cur.livePeriods; Object.assign(S.cur, { key: 'mlb:5503', gameId: 5503, game: gG, livePeriods: null }); txt(S.winHtml(recB));
  const openG = (S.winLoad('mlb', 5503).w || []).find(x => x.hx === 15);
  Object.assign(gG, { status: 'final', isClosed: true, period: 9, periodName: 'Final' }); S.cur.livePeriods = lp;
  const wG = txt(S.winHtml(recB)), shutG = (S.winLoad('mlb', 5503).w || []).find(x => x.hx === 15);
  T('#48 (r3): a window opened after the half\'s run (home 4, the 8th\'s row 1) closes ✗ — the side\'s runs to the half\'s end, not the half\'s row alone', () => [openG && openG.v0 === 4 && shutG && shutG.done === 'no', [openG && openG.v0, shutG && shutG.done, wG]]);
  S.cur.livePeriods = null; }

// --------------------------------------------------- #57 the pitcher's ladders
Object.assign(gB, { status: 'scheduled', isClosed: false, period: 0, periodName: '', awayTeamScore: 0, homeTeamScore: 0 });
{ const pl = bPred.player_projections[0], h = S.bbLadHtml ? S.bbLadHtml(pl, recB) : '', t = txt(h); drawn.push(t); const own = S.ownProj ? S.ownProj(pl, 'mlb', recB) : [];
  const ou = own.find(x => x.market === 'Outs Recorded'), so = own.find(x => x.market === 'Strikeouts'), c = (x, k) => Math.round(100 * Math.min(0.99, Math.max(0.01, S.propChance(x.t, `${k}+`, true, x.count))));
  const topO = ou ? [9, 12, 15, 18, 21, 24].filter(k => c(ou, k) >= 60).pop() : null, topK = so ? [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(k => c(so, k) >= 60).pop() : null;
  T('#57: a pitcher\'s Outs ladder by the inning (12+ (4 IP), 15+ (5 IP)…) and Strikeouts ladder, each rung priced as the tab prices his lines (ownProj → propChance)', () => [ou && so && t.includes(`Outs ladder · projects 18 `) && t.includes(`15+ (5 IP) ${c(ou, 15)}%`) && t.includes(`Strikeouts ladder · projects 7.2`) && t.includes(`6+ ${c(so, 6)}%`), t]);
  T('#57: …the highest rung still at your bar marked ("◂ your bar") and said below: "at your 60% bar: 6+ strikeouts and 15+ outs"', () => [topO && topK && t.includes(`${topO}+ (${topO / 3} IP) ${c(ou, topO)}% ◂ your bar`) && t.includes(`${topK}+ ${c(so, topK)}% ◂ your bar`) && t.includes(`at your 60% bar: ${topK}+ strikeouts and ${topO}+ outs`), [topO, topK, t]]);
  T('#57: …with his leash as the reading kept it (bbk): "his leash (last 8 starts): out at ~94 pitches (86–102), 6+ IP in 5 of 8"', () => [t.includes('his leash (last 8 starts): out at ~94 pitches (86–102), 6+ IP in 5 of 8') && /not Real's lines, no odds/.test(t), t]);
  const ex = txt(S.playerPropsHtml ? S.playerPropsHtml(pl, bPred, recB) : ''), rungs = x => x.match(/\b\d+\+ (?:\(\d+ IP\) )?\d+%/g) || [], twice = rungs(ex).filter(z => rungs(t).includes(z));
  T('#57 (r2): his own lines on the expand leave Strikeouts and Outs Recorded to the ladders — each rung said once; the ladder\'s head carries the main line ("Strikeouts ladder · projects 7.2 Under 7.5 57%")', () => [ex.includes('No props in this reading for him') && /Hits Allowed/.test(ex) && !/Strikeouts|Outs Recorded/.test(ex) && !twice.length && /Strikeouts ladder · projects 7\.2 Under 7\.5 \d+% ·/.test(t) && /Outs ladder · projects 18 (Over|Under) 1[78]\.5 \d+% ·/.test(t), [twice, ex, t.slice(0, 120)]]);
  T('#57: a batter gets no ladder; another sport none', () => [S.bbLadHtml && S.bbLadHtml(bPred.player_projections[1], recB) === '' && S.bbLadHtml(pl, { ...recB, sport: 'nba' }) === '', 'none']);
  Object.assign(gB, { status: 'inprogress', period: 5, periodName: 'Top 5th', awayTeamScore: 2, homeTeamScore: 1 }); S.cur.liveBox = [{ playerId: 801, teamId: 1, player: { id: 801, firstName: 'Gerrit', lastName: 'Cole' }, statValues: [{ label: 'ip', value: '4.0' }, { label: 'k', value: '6' }, { label: 'p-st', value: '66-44' }] }];
  const tl = txt(S.bbLadHtml(pl, recB));
  T('#57: in play the rungs his box has reached are ✓ (12+ outs at 4.0 IP, 6+ strikeouts at 6 K)', () => [/✓ 12\+ \(4 IP\)/.test(tl) && /✓ 6\+ /.test(tl) && !/✓ 15\+/.test(tl), tl]);
  S.cur.liveBox = null; }
T('#57: drawn on the Projections tab\'s expand, beside his props (one call)', () => [/\$\{playerPropsHtml\(x, p, r\)\}(?:\$\{[^{}]*\})*\$\{bbLadHtml\(x, r\)\}\$\{plWords\(x, cols, st\)\}/.test(SRC), 'source']);

// ===================================================================== tennis
const tN = { a: ['J. Sinner', 'Jannik Sinner'], h: ['C. Alcaraz', 'Carlos Alcaraz'] };
const gT = { id: 7701, sport: 'tennis', status: 'inprogress', isClosed: false, awayTeamId: 3, homeTeamId: 4, period: 2, awayTeamScore: 1, homeTeamScore: 0, additionalInfo: { bestOf: 3, awayScoreInfo: { setScores: [{ games: 6, isWinner: true }, { games: 4 }], isServing: true, gameScore: '30' }, homeScoreInfo: { setScores: [{ games: 3 }, { games: 3 }], gameScore: '15' } } };
const recT = { at: Date.now() - 1200e3, sport: 'tennis', kind: 'live', names: tN, pred: { winner: { team: 'J. Sinner', win_probability: 64 }, projected_points: { away: 2, home: 0.8 }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [] },
  live: { away: 1, home: 0, tn: { g: [3, 2], pt: null, sets: [[6, 3, 'A', 0], [3, 2, null, 0]], bo: 3, tbAt: 6 } } };
Object.assign(S.cur, { sport: 'tennis', key: 'tennis:7701', gameId: 7701, game: gT, data: recT, preds: { pre: null, live: recT, half: null, live2: null }, liveBox: null });
{ const tile = k => (S.tileHtml ? S.tileHtml(k, k === 'Total' ? 'Over 21.5 games <span class="g-c">71%</span>' : 'J. Sinner -3.5 <span class="g-c">66%</span>', 70) : '');
  const tot = txt(S.tnTileAdd ? S.tnTileAdd('Total', recT, tile('Total')) : ''), sp = txt(S.tnTileAdd ? S.tnTileAdd('Spread', recT, tile('Spread')) : ''); drawn.push(tot, sp);
  T('#61: the Total tile in play in games: "Over 21.5: needs 6 more" (16 played, at least 2 still to come) — never minutes', () => [/Over 21\.5 games 71% Over 21\.5: needs 6 more$/.test(tot) && !/min|minute|\d:\d\d/.test(tot.replace('Over 21.5 games 71%', '')), tot]);
  const head = txt(S.tnHeadHtml ? S.tnHeadHtml(gT, recT) : '');
  T('#61 (r5): the games played and the fewest still to come said once — on the LIVE line ("Games: 16 played, at least 2 more"), not again on the tile', () => [/Games: 16 played, at least 2 more/.test(head) && !/games played|at least \d+ more to end it/.test(tot), [head, tot]]);
  T('#61: the Spread tile in games and sets: "Games J. Sinner 10 – C. Alcaraz 6 (J. Sinner +4) · sets 1-0 · first to 2: J. Sinner needs 1 more, C. Alcaraz 2"', () => [sp.includes('Games J. Sinner 10 – C. Alcaraz 6 (J. Sinner +4) · sets 1-0 · first to 2: J. Sinner needs 1 more, C. Alcaraz 2'), sp]);
  const un = txt(S.tnTileAdd('Total', recT, S.tileHtml('Total', 'Under 19.5 games <span>70%</span>', 70))), ps = txt(S.tnTileAdd('Total', recT, S.tileHtml('Total', 'Over 15.5 games <span>70%</span>', 70)));
  T('#61: …an Under: "room for 3 more" — the fewest still to come fits; a line already passed: "✓ Over 15.5: already passed"', () => [un.includes('Under 19.5: room for 3 more') && !un.includes('the fewest still to come is more') && ps.includes('✓ Over 15.5: already passed'), [un, ps]]);
  const tight = txt(S.tnTileAdd('Total', recT, S.tileHtml('Total', 'Under 17.5 games <span>70%</span>', 70)));
  T('#61: …an Under the fewest games still to come already passes: "Under 17.5: room for 1 more — the fewest still to come is more"', () => [tight.includes('Under 17.5: room for 1 more — the fewest still to come is more'), tight]);
  const sets = txt(S.tnTileAdd('Total', recT, S.tileHtml('Total', 'Over 2.5 sets <span>55%</span>', 55)));
  T('#61: …a sets total by the sets: "Over 2.5 sets: sets 1-0, set 2 in play"', () => [sets.includes('Over 2.5 sets: sets 1-0, set 2 in play'), sets]);
  const none = S.tnTileAdd ? S.tnTileAdd('Total', recT, '') : 'x';
  T('#61 (r5): no Total pick: no tile of its own (the LIVE line says the games)', () => [none === '', none]);
  T('#61: before the match, at the final and in another sport the tiles are as they were', () => { const x = tile('Total'); const pre = S.tnTileAdd('Total', recT, x); S.cur.game = { ...gT, status: 'scheduled' }; const a = S.tnTileAdd('Total', recT, x); S.cur.game = gT; return [pre !== x && a === x && S.tnTileAdd('Total', { ...recT, sport: 'nba' }, x) === x, 'unchanged']; });
  T('#61: drawn by predHtml0\'s tiles (ladTile — one call)', () => [/const ladTile = \(k, x, L\) => \(!L \? tnTileAdd\(k, r, x\)/.test(SRC), 'source']); }
// --------------------------------------------------- #137 the serve so far
{ const gAt = { ...gT, additionalInfo: { bestOf: 3, awayScoreInfo: { setScores: [{ games: 6, isWinner: true }, { games: 3 }] }, homeScoreInfo: { setScores: [{ games: 3 }, { games: 2 }] } } };
  const dT = { live: true, game: gAt, extra: { tennisNow: { S: { away: { sg: 4, held: 4, ace: 5, df: 1, bpf: 1, bps: 1 }, home: { sg: 4, held: 2, ace: 2, df: 3, bpf: 4, bps: 2 } }, games: 6, sets: [[1, 6, 3, 0, '']], last: [2, 3, 2] } } };
  const tns = S.tnsKeep ? S.tnsKeep(dT, gAt) : null;
  T('#137: an in-game tennis reading keeps the serve so far (tns: service games, held, aces, double faults, break points faced and saved a side, the games listed and played) — numbers only', () => [tns && tns.a.join() === '4,4,5,1,1,1' && tns.h.join() === '4,2,2,3,4,2' && tns.n === 6 && tns.of === 14, tns]);
  const out = {}; if (S.fgKeep) S.fgKeep(out, dT, 'tennis', true, gAt);
  T('#137: …through the save\'s keep (fgKeep), an in-game reading only', () => { const o2 = {}; S.fgKeep && S.fgKeep(o2, { ...dT, live: false }, 'tennis', false, gAt); return [out.tns && out.tns.n === 6 && !o2.tns, out]; });
  recT.tns = tns; TNS = tns;
  const h = txt(S.tnServeHtml ? S.tnServeHtml(recT, gT, s => (s === 'A' ? 'J. Sinner' : 'C. Alcaraz')) : ''); drawn.push(h);
  T('#137: on the Match tile in play: "Serve at the reading (6-3, games 3-2): aces J. Sinner 5 – C. Alcaraz 2 · double faults 1 – 3 · breaks J. Sinner 2 – C. Alcaraz 0 · break points J. Sinner saved 1 of 1, C. Alcaraz saved 2 of 4 — from a sample: Real\'s feed listed 6 of 14 games"', () => [h === 'Serve at the reading (6-3, games 3-2): aces J. Sinner 5 – C. Alcaraz 2 · double faults 1 – 3 · breaks J. Sinner 2 – C. Alcaraz 0 · break points J. Sinner saved 1 of 1, C. Alcaraz saved 2 of 4 — from a sample: Real\'s feed listed 6 of 14 games', h]);
  const tile = txt(S.tnTileHtml ? S.tnTileHtml(recT) : '');
  T('#137: …drawn in the Match tile (tnTileHtml)', () => [/Match .*Serve at the reading/.test(tile), tile]);
  recT.tns = { ...tns, n: 14 };
  T('#137: every game listed: no "from a sample"', () => [!/sample/.test(txt(S.tnServeHtml(recT, gT, s => s))), 'whole']);
  delete recT.tns; }

// ===================================================================== UFC
const h0 = 1 - Math.pow(0.45, 1 / 3), Uf = { v: 1, R: 3, rf: 1, pD: 0.45, inA: 0.32, inB: 0.23, h: +h0.toFixed(3), T: 11.2, f: [{ n: 0 }, { n: 0 }], sr: [4.1, 3.2] };
const uN = { a: ['Robert Bryczek'], h: ['Anvarbek Daniyalbekov'] };
const gU = { id: 13304, sport: 'ufc', status: 'inprogress', isClosed: false, awayTeamId: 4146, homeTeamId: 4208, periodName: 'Round 2', period: 1, timeRemainingMinutes: 2, timeRemainingSeconds: 30, awayTeam: { key: 'RB' }, homeTeam: { key: 'AD' } };
const recUf = { at: Date.now() - 3600e3, sport: 'ufc', kind: 'pre', names: uN, uf: Uf, live: null, pred: { winner: { team: 'Anvarbek Daniyalbekov', win_probability: 60 }, projected_points: { away: 0, home: 0 }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [] } };
Object.assign(S.cur, { sport: 'ufc', key: 'ufc:13304', gameId: 13304, game: gU, data: recUf, preds: { pre: recUf, live: null, half: null, live2: null }, liveBox: null });
{ const N = S.ufNow ? S.ufNow(gU, Uf) : null, F = S.ufFrom ? S.ufFrom(Uf, N) : null, lam = -Math.log(1 - Uf.h) / 5, e = 7.5;
  T('#80: the fight from Real\'s moment (round 2, 2:30 left → 7.5 minutes fought): at one finish chance a round, the distance from here e^(−λ·7.5), over 2.5 rounds e^(−λ·5), over 1.5 passed', () => [F && near(F.e, e) && near(F.live, Math.exp(-lam * 7.5)) && near(F.ov(2.5), Math.exp(-lam * 5)) && F.ov(1.5) === 1 && near(F.inA + F.inB, 1 - F.live) && near(F.inA / (F.inA + F.inB), 0.32 / 0.55) && near(F.more, (1 - Math.exp(-lam * 7.5)) / lam), F]);
  const st = txt(S.ufStripHtml ? S.ufStripHtml(recUf) : '').replace(/ :/g, ':'); drawn.push(st);
  T('#80: the strip\'s row: "From here (at Real\'s read): over 1.5 rounds ✓ · over 2.5 rounds ~N% · Bryczek inside the distance ~N% · Daniyalbekov ~N% · ~N more minutes of fighting expected (7:30 of the scheduled time left) · significant strikes from here at their rates ~a – ~b"', () => [F && st.includes(`From here (at Real's read): over 1.5 rounds ✓ · over 2.5 rounds ~${P0(F.ov(2.5))} · Bryczek inside the distance ~${P0(F.inA)} · Daniyalbekov ~${P0(F.inB)} · ~${F.more.toFixed(1)} more minutes of fighting expected (7:30 of the scheduled time left) · significant strikes from here at their rates ~${Math.round(4.1 * F.more)} – ${Math.round(3.2 * F.more)} (Bryczek first)`) && st.includes('Round 2 of 3 · 2:30 left in it'), st]);
  const card = (market, pick) => { const c = txt(S.ufCardHtml ? S.ufCardHtml({ market, pick, confidence: 60, team: 'game' }) : ''); drawn.push(c); return c; };
  T('#80: a team card in play — its own line from here: "Total Rounds Over 2.5" ~N% · round 2, 2:30 left (at Real\'s read)', () => { const c = card('Total Rounds', 'Over 2.5'); return [F && c.includes(`From here: this line ~${P0(F.ov(2.5))} · round 2, 2:30 left`) && /at Real's read/.test(c), c]; });
  T('#80: …the distance ("Fight goes the distance · Yes" ~e^(−λ·7.5)), a fighter inside it (his share of the finishes from here)', () => { const a = card('Fight goes the distance', 'Yes'), b = card('Method', 'Daniyalbekov inside the distance'); return [F && a.includes(`this line ~${P0(F.live)}`) && b.includes(`this line ~${P0(F.inB)}`), [a, b]]; });
  T('#80: …a line the fight so far settles: "Under 1.5 rounds" ✗, "a finish in round 1" ✗ (round 1 fought through); a round still to come priced', () => { const u = card('Total Rounds', 'Under 1.5'), r1 = card('Round betting', 'Fight ends in Round 1'), r3 = card('Round betting', 'Fight ends in Round 3'), p3 = Math.exp(-lam * (10 - e)) - Math.exp(-lam * (15 - e));
    return [/✗ the fight so far settles it/.test(u) && /✗ the fight so far settles it/.test(r1) && r3.includes(`this line ~${P0(p3)}`), [u, r1, r3]]; });
  T('#80: …a method or who wins: no line from here (the script has no split by how)', () => [card('Method of victory', 'Daniyalbekov by KO/TKO') === '' && card('Fight winner', 'Anvarbek Daniyalbekov') === '', 'none']);
  gU.periodName = 'End of Round 2'; gU.timeRemainingMinutes = 0; gU.timeRemainingSeconds = 0;
  const F2 = S.ufFrom(Uf, S.ufNow(gU, Uf));
  T('#80: between rounds: from 10 minutes fought, over 2.5 rounds ~e^(−λ·2.5)', () => [F2 && near(F2.e, 10) && near(F2.ov(2.5), Math.exp(-lam * 2.5)), F2]);
  gU.periodName = 'Round 2'; gU.timeRemainingMinutes = null; gU.timeRemainingSeconds = null;
  T('#80: no round clock read: nothing from here (never guessed)', () => [S.ufFrom(Uf, S.ufNow(gU, Uf)) === null && !/From here/.test(txt(S.ufStripHtml(recUf))), 'none']); }
{ const feed = (sl, sa) => ({ statsInfo: { games: 8, stats: [{ label: 'SLpM', display: String(sl) }, { label: 'SApM', display: String(sa) }] } });
  const sr = S.ufSrOf ? S.ufSrOf({ teamFeeds: [feed(4.2, 3.1), feed(3.6, 2.8)] }) : null;
  T('#80: the reading keeps each fighter\'s strike rate tonight (sr: his landing met with the other\'s absorbing, as STRIKES & TAKEDOWNS PER MINUTE) — numbers only', () => [sr && near(sr[0], (4.2 + 2.8) / 2) && near(sr[1], (3.6 + 3.1) / 2), sr]);
  T('#80: …kept by ufKeep beside the distance line', () => [/const sr = ufSrOf\(d\);[^\n]*\n\s*return \{ v: 1, R: u\.R,[^\n]*\.\.\.\(sr \? \{ sr \} : \{\}\) \};/.test(SRC), 'source']); }

{ // (r4) slimOld: the strike rates go with the rest 30 days after the review — the fight lines' own line stays
  const DAY = 864e5, now = Date.now(), k = 'pred:ufc:13304';
  const rd = { at: now - 50 * DAY, ver: '1.68.0', kind: 'pre', sport: 'ufc', pred: { team_picks: [], player_props: [], player_projections: [] }, uf: { ...Uf }, graded: { at: now - 40 * DAY, picks: [], learned: 1, learn: { sv: 1 } } };
  store[k] = JSON.parse(JSON.stringify(rd));
  let ok; try { ok = S.slimOld(k, store[k], now); } catch (e) { ok = `threw ${e.message}`; }
  const v = store[k];
  T('#80 (r4): slimOld lets a fight\'s strike rates (uf.sr — the fight from here\'s, in play only) go; its distance line stays', () => [ok === true && v && v.uf && !('sr' in v.uf) && v.uf.pD === Uf.pD && !!v.slim, { ok, uf: v && v.uf }]);
  delete store[k];
  const T0 = { at: now - 50 * DAY, ver: '1.68.0', kind: 'live', sport: 'tennis', pred: { team_picks: [], player_props: [], player_projections: [] }, tns: { v: 1, a: [1, 1, 0, 0, 0, 0], h: [1, 1, 0, 0, 0, 0], n: 2, of: 2 }, graded: { at: now - 40 * DAY, picks: [], learned: 1, learn: { sv: 1 } } }, kt = 'pred:tennis:7701';
  store[kt] = JSON.parse(JSON.stringify(T0)); let ok2; try { ok2 = S.slimOld(kt, store[kt], now); } catch (e) { ok2 = `threw ${e.message}`; }
  T('#137 (r4): …and a tennis reading\'s serve (tns) — tennis has no panel\'s own lines, so it was never slimmed', () => [ok2 === true && store[kt] && !('tns' in store[kt]), { ok2, tns: store[kt] && 'tns' in store[kt] }]);
  delete store[kt]; }

// ===================================================================== hard rules
T('display only: the rows 1.68.0 (g) draws carry no price, odds or "value" (only "no odds" / "no price" said of themselves)', () => {
  const bad = drawn.filter(x => /\b(odds|moneyline|prices?|priced at|value|edge|payout|multiplier)\b/i.test(x.replace(/no odds|no price|not Real's lines/gi, '')));
  return [drawn.length >= 12 && !bad.length, bad.length ? bad : drawn.length]; });
const NEW = ['fgTdRows', 'fgEffKeep', 'fgEffTxt', 'fgEffBox', 'fgRzKeep', 'fgRzHtml', 'fpKeep', 'fpPlaysHtml', 'fgKeep', 'bbWinHtml', 'bbHalfNow', 'bbLadHtml', 'tnTileAdd', 'tnUnitsTxt', 'tnsKeep', 'tnServeHtml', 'ufSrOf', 'ufFrom', 'ufLive', 'ufFromHtml'];
T('no request and no Claude call: none of 1.68.0 (g)\'s functions reads Real, asks Claude or sends anything (realGet, GM_xmlhttpRequest, fetch, askClaude, claudeJson, edge)', () => {
  const miss = NEW.filter(n => typeof S[n] !== 'function'), bad = NEW.filter(n => typeof S[n] === 'function' && /\b(realGet\w*|GM_xmlhttpRequest|fetch|askClaude|claudeJson|addSpend|edgeSend\w*|alertSend|note|noteOnce)\s*\(/.test(S[n].toString()));
  return [!miss.length && !bad.length, { miss, bad }]; });
T('kept outside pred, numbers and names only, small: fe / rz / fp / tns / uf.sr under 2 KB each', () => {
  const sz = [fe, rz, TNS, { a: [64.2, 0.58, 5.61, 6] }, Uf].map(x => JSON.stringify(x || '').length);
  return [fe && rz && TNS && sz.every(n => n < 2048) && !/[<>]/.test(JSON.stringify([fe, rz])), sz]; });

done();
