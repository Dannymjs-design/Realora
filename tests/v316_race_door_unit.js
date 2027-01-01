// 1.98.0 — the race through the engine's door (tools/engine/door.js race(), tools/engine/feed_bdl.js playsOf): "Saved lines show their race by themselves when live, and phone alerts
// can quote it ("ahead of 12 of 15")". Every count is the script's own lap*; the door works nothing out. Checked here on the made-up NBA of tests/_engine_world.js:
//  1. the names, and a script without them;  2. the shared fixture (tests/_engine.json's `race`, the same file in Edge);  3. each count against one made here from the plays themselves;
//  4. a game whose plays don't come to his box is left out, for him alone;  5. plays that aren't here yet: answered from what is held, asked again, each address once;
//  6. under 8 games, before the game, after it, a number with no race;  7. their plays in Real's shapes, kind by kind;  8. the addresses asked.
// `node tests/v316_race_door_unit.js --write` writes the fixture's `race` again (Edge's copy with it).
const fs = require('fs'), os = require('os'), path = require('path'), { check, done } = require('./_script'), EW = require('./_engine_world');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8'), FIX = path.join(__dirname, '_engine.json');
const D = require('../tools/engine/door'), F = require('../tools/engine/feed_bdl'), J = JSON.stringify;
const AT = Date.parse('2027-01-15T01:40:00Z'), TZ = 'America/Chicago', RACE = ['lapOf', 'lapQuote', 'lapFrom', 'sxFeedParse', 'sxPathFeed', 'sxAgain'];
const T = async (name, f) => { let ok = false, d; try { [ok, d] = await f(); } catch (e) { d = String((e && e.stack) || e).slice(0, 600); } check(name, !!ok, d); };
const mk = (feed, o = {}) => D.engine({ file: FILE, leagues: ['nba'], tz: TZ, at: AT, feed, ...o });
const has = RACE.every(n => new RegExp(`(?:function\\*? |const |let )${n}\\b`).test(SRC));

(async () => {
  F.feed.opt = { starters: true, floor: true, boxes: true };
  await T('1a the race\'s names are in the script (a script from before them: every check below is passed over, and says so)', () => [has || !!process.env.RP_FILE, RACE]);
  if (!has) { await T('1b a script without the race: race() answers null', async () => { const W = EW.world({ at: AT }), B = EW.bdl(W), E = await mk(p => F.feed(p, async q => B(q))); await E.look('nba'); const g = E.night('nba').find(x => x.state === 1); return [(await E.race({ league: 'nba', player: g.players[0].id, stat: 'pts', gameId: g.gameId })) === null]; }); done(); return; }

  // ---- the made-up league; what was asked of "them" is written down
  const W = EW.world({ at: AT }), B = EW.bdl(W), asked = [], kept = new Map(), bdl = async p => { asked.push(p); const j = B(p); if (j) kept.set(p, j); return j; };
  const E = await mk(p => F.feed(p, bdl)); await E.look('nba'); const N = E.night('nba'), lg = N.find(x => x.state === 1), pre = N.find(x => x.state === 0), side = W.live.g.a, men = side.players.slice(0, 3);
  const asks = []; for (const p of men) for (const [stat, line, sd] of [['pts', 14.5, 'o'], ['pts', 21.5, 'u'], ['reb', 5.5, 'o'], ['pra', 24.5, 'o'], ['3pm', 1.5, 'o']]) asks.push({ league: 'nba', player: String(p.id), stat, line, side: sd, gameId: lg.gameId });
  for (const k of [...kept.keys()]) kept.delete(k); /* (from here on: what the race itself asks for) */ const ans = []; for (const a of asks) ans.push(await E.race(a)); const mine = new Map(kept);

  await T('1b with one of the names gone from the script, race() answers null and every other answer of the door is as it was', async () => {
    const f = path.join(os.tmpdir(), `rp-v316-${process.pid}.js`); fs.writeFileSync(f, SRC.replace('  function lapQuote(L) {', '  function lapQuote0(L) {')); let r, n0, n1; try { const E0 = await D.engine({ file: f, leagues: ['nba'], tz: TZ, at: AT, feed: p => F.feed(p, async q => B(q)) }); await E0.look('nba'); r = await E0.race(asks[0]); const q = [{ league: 'nba', gameId: lg.gameId, who: { kind: 'player', id: String(men[0].id) }, stat: 'pts', part: 'full', line: 14.5 }]; n0 = E0.ask(q)[0].v; n1 = E.ask(q)[0].v; } finally { fs.unlinkSync(f); }
    return [r === null && typeof n0 === 'number' && n0 === n1, { r, n0, n1 }]; });

  // ---- 2 the fixture
  if (process.argv.includes('--write')) { const fx = JSON.parse(fs.readFileSync(FIX, 'utf8')); fx.race = { about: 'The race (1.98.0): these asks of door.race(), on the same clock and zone, with these addresses beside fx.bdl → these answers.', asks, answers: ans, bdl: Object.fromEntries([...mine].filter(([k]) => !(k in fx.bdl))) }; fs.writeFileSync(FIX, JSON.stringify(fx)); console.log(`written: ${asks.length} asks, ${mine.size} addresses, ${fs.statSync(FIX).size} bytes`); }
  const fx = JSON.parse(fs.readFileSync(FIX, 'utf8'));
  await T('2a the fixture: its addresses alone, its clock, its zone → every answer of the race as written down', async () => { if (!fx.race) return [false, 'no race in tests/_engine.json: run with --write']; const all = { ...fx.bdl, ...fx.race.bdl }, E2 = await mk(p => F.feed(p, async q => all[q] ?? null), { at: fx.at, tz: fx.tz }); await E2.look('nba'); const got = []; for (const a of fx.race.asks) got.push(await E2.race(a)); const bad = got.map((g, i) => (J(g) === J(fx.race.answers[i]) ? null : [fx.race.asks[i], g, fx.race.answers[i]])).filter(Boolean); return [!bad.length && got.length >= 10, bad.slice(0, 2)]; });
  await T('2b …and it was made on this script (its sha), or the script has changed since: then the answers above still hold, or the fixture is made again with Edge\'s', () => [fx.version === E.version || J(ans) === J(fx.race && fx.race.answers), [fx.version, E.version]]);

  // ---- 3 each count, made here from the plays
  const X = (W.clock[0] - 1) * 720 + 720 - (W.clock[1] * 60 + W.clock[2]), ptsOf = t => (/free throw/.test(t) ? 1 : /three point/.test(t) ? 3 : 2);
  const curve = (g, p, stat) => { const L = B(`/v1/plays?game_id=${g.id}`).data, nm = `${p.first} ${p.last}`, at = e => { const [m, s] = e.clock.split(':').map(Number); return (e.period - 1) * 720 + 720 - (m * 60 + s); }; let v = 0, end = 0; for (const e of L) { let d = 0; const mine = e.participants[0] === p.id; if (/pts|pra/.test(stat) && mine && /\bmakes\b/.test(e.text)) d += ptsOf(e.text); if (/reb|pra/.test(stat) && mine && /rebound/.test(e.text)) d++; if (/pra/.test(stat) && e.participants[1] === p.id && new RegExp(`\\(${nm} assists\\)`).test(e.text)) d++; if (stat === '3pm' && mine && /makes .*three point/.test(e.text)) d++; end += d; if (at(e) <= X) v += d; } return [v, end]; };
  const boxV = (l, stat) => (stat === 'pts' ? l.pts : stat === 'reb' ? l.reb : stat === '3pm' ? l.f3 : l.pts + l.reb + l.ast);
  const hand = (p, stat, line, sd) => { const past = W.G.filter(g => g.st === 'final' && (g.a === side || g.h === side)).sort((a, b) => b.t - a.t).filter(g => W.line(g, side, p)).slice(0, 20).map(g => curve(g, p, stat)), v = boxV(W.line(W.live.g, side, p, W.PART), stat); let a = 0, b = 0, k = 0, push = 0; for (const [w, end] of past) { if (v > w) a++; else if (v < w) b++; const e = v + end - w; if (e === line) push++; else if (sd === 'u' ? e < line : e > line) k++; } return { quote: a >= b ? { k: a, n: past.length, w: `ahead of ${a} of ${past.length}` } : { k: b, n: past.length, w: `behind ${b} of ${past.length}` }, from: { k, n: past.length - push, push }, v }; };
  await T('3a where he stands ("ahead of 10 of 13") and from here ("13 of 13"), for points, rebounds, threes and a sum, an Over and an Under: each as counted here from the plays, play by play', () => { const bad = []; asks.forEach((a, i) => { const p = men.find(x => String(x.id) === a.player), h = hand(p, a.stat, a.line, a.side), r = ans[i]; if (!r || !r.can || J(r.quote) !== J(h.quote) || J(r.from) !== J(h.from) || r.at.v !== h.v || r.at.x !== X) bad.push([a.stat, a.line, a.side, r, h]); }); return [!bad.length && ans.some(r => /^ahead/.test(r.quote.w)) && ans.some(r => r.from.k > 0 && r.from.k < r.from.n), bad.slice(0, 2)]; });
  await T('3b an Under is counted the other way round, over the same games (over and under of one half line come to every game)', async () => { const o = await E.race({ ...asks[0], line: 21.5, side: 'o' }), u = await E.race({ ...asks[0], line: 21.5, side: 'u' }); return [o.from.k + u.from.k === o.from.n && J(o.quote) === J(u.quote) && o.from.n >= 8, [o, u]]; });
  await T('3c every one of his games stands (their plays come to his box: games = of, nothing missed, nothing waited for), and the answer says where the game is', () => [ans.every(r => r.games === r.of && r.games >= 8 && !r.pend && !r.out && !r.miss.length && /6:40/.test(r.at.clock)), ans[0]]);

  // ---- 4 a game whose plays lack a basket
  await T('4 a game whose plays lack one of his baskets is left out of his points, and counted as left out; his rebounds and a teammate\'s points keep it', async () => {
    const W2 = EW.world({ at: AT }), g0 = W2.G.filter(g => g.st === 'final' && (g.a === W2.live.g.a || g.h === W2.live.g.a)).sort((a, b) => b.t - a.t)[1]; const B0 = EW.bdl(W2), whole = B0(`/v1/plays?game_id=${g0.id}`).data; W2.cut = new Set([g0.id]); const B2 = EW.bdl(W2), less = B2(`/v1/plays?game_id=${g0.id}`).data, gone = whole.find(e => !less.some(x => x.text === e.text && x.clock === e.clock && x.period === e.period)), s2 = [g0.a, g0.h].find(s => s.players.some(p => p.id === gone.participants[0])), mine = s2 === W2.live.g.a;
    const who = mine ? gone.participants[0] : null; if (!who) return [false, 'the basket taken out is the other side\'s: pick another game in this check'];
    const E2 = await mk(p => F.feed(p, async q => B2(q))); await E2.look('nba'); const a = { league: 'nba', player: String(who), stat: 'pts', line: 9.5, gameId: lg.gameId }, r = await E2.race(a), r0 = await E.race(a), rb = await E2.race({ ...a, stat: 'reb' }), mate = W2.live.g.a.players.find(p => p.id !== who && p.j < 5 && W2.line(g0, W2.live.g.a, p)), rm = await E2.race({ ...a, player: String(mate.id) }), rm0 = await E.race({ ...a, player: String(mate.id) });
    return [r.games === r0.games - 1 && r.of === r0.of && r.pend === 0 && r.out === 1 && r0.out === 0 && rb.games === rb.of && J(rm) === J(rm0), { r, r0, rb }]; });

  // ---- 5 plays that aren't here yet
  await T('5 plays not here yet: the answer comes at once from the games held (the rest counted as waited for), the next call asks for what is missing, and no address is ever asked twice', async () => {
    let open = 4; const seen = [], E2 = await mk(p => F.feed(p, async q => { if (/\/plays\?/.test(q) && !/game_id=990141$/.test(q)) { seen.push(q); if (!mine.has(q)) return B(q); if (open <= 0) return null; open--; } return B(q); })); await E2.look('nba');
    const a = asks[0], r1 = await E2.race(a), n1 = seen.length; open = 99; const r2 = await E2.race(a), n2 = seen.length, r3 = await E2.race(a), n3 = seen.length, dup = seen.filter((q, i) => seen.indexOf(q) !== i && i < 4);
    return [r1.can === 1 && r1.games === 4 && r1.pend === r1.of - 4 && r1.quote === null && J(r2) === J(ans[0]) && J(r3) === J(r2) && n3 === n2 && n2 === n1 + (r1.of - 4) && !dup.length, { r1, n1, n2, n3 }]; });

  // ---- 6 where nothing is said
  await T('6a before his game is on: the games are there, nothing is counted; a number no play times says why', async () => { const p = pre.players[0], r = await E.race({ league: 'nba', player: p.id, stat: 'pts', line: 12.5, gameId: pre.gameId }), m = await E.race({ ...asks[0], stat: 'min' }), un = await E.race({ ...asks[0], player: '1' }); return [r.can === 1 && r.quote === null && r.from === null && r.at === null && r.games >= 8 && m.can === 0 && /don't time minutes/.test(m.no) && un === null, { r, m, un }]; });
  await T('6b under 8 games nothing is counted (the study\'s rule, the script\'s own), though the games stand', async () => { const W3 = EW.world({ at: AT, days: 9 }), B3 = EW.bdl(W3), E3 = await mk(p => F.feed(p, async q => B3(q))); await E3.look('nba'); const g = E3.night('nba').find(x => x.state === 1), p = W3.live.g.a.players[0], r = await E3.race({ league: 'nba', player: String(p.id), stat: 'pts', line: 14.5, gameId: g.gameId }); return [r && r.can === 1 && r.games > 0 && r.games < 8 && r.quote === null && r.from === null && r.at && r.at.x === X, r]; });
  await T('6c another league than the door\'s, no stat, nobody: null, and nothing asked', async () => { const n = asked.length, r = [await E.race({ league: 'nhl', player: '1', stat: 'sog' }), await E.race({ league: 'nba', player: String(men[0].id) }), await E.race(null)]; return [r.every(x => x === null) && asked.length === n, r]; });

  // ---- 7 their plays in Real's shapes
  await T('7 their plays as Real\'s: a basket with who passed, a three by its points, a miss, a blocked shot as the miss and the block, a free throw as a trip of one, a rebound with his count so far, a steal with whose ball it was, a turnover; fouls, changes, stoppages and a team\'s rebound are nobody\'s; no score on any; another league: none', () => {
    const t = { id: 41 }, P = [
      { order: 1, type: 'Jumpball', text: 'A vs. B', period: 1, clock: '12:00', participants: [1, 2], team: t },
      { order: 2, type: 'Jump Shot', text: 'Al One makes 24-foot three point jumper (Bo Two assists)', period: 1, clock: '11:40', shooting_play: true, scoring_play: true, score_value: 3, home_score: 3, away_score: 0, participants: [1, 2], team: t },
      { order: 3, type: 'Driving Layup Shot', text: 'Cy Three blocks Al One \'s 3-foot driving layup', period: 1, clock: '11:20', shooting_play: true, participants: [1, 3], team: t },
      { order: 4, type: 'Defensive Rebound', text: 'Cy Three defensive rebound', period: 1, clock: '11:18', participants: [3], team: t },
      { order: 5, type: 'Offensive Rebound', text: 'Rivers offensive team rebound', period: 1, clock: '11:00', participants: [], team: t },
      { order: 6, type: 'Shooting Foul', text: 'Al One shooting foul', period: 1, clock: '10:50', home_score: 0, away_score: 0, participants: [1], team: t },
      { order: 7, type: 'Free Throw - 1 of 2', text: 'Cy Three misses free throw 1 of 2', period: 1, clock: '10:50', shooting_play: true, participants: [3], team: t },
      { order: 8, type: 'Free Throw - 2 of 2', text: 'Cy Three makes free throw 2 of 2', period: 1, clock: '10:50', shooting_play: true, scoring_play: true, score_value: 1, participants: [3], team: t },
      { order: 9, type: 'Lost Ball Turnover', text: 'Al One lost ball turnover (Cy Three steals)', period: 1, clock: '10:30', participants: [1, 3], team: t },
      { order: 10, type: 'Traveling', text: 'Bo Two traveling turnover', period: 1, clock: '10:10', participants: [2], team: t },
      { order: 11, type: 'Substitution', text: 'Di Four enters the game for Al One', period: 1, clock: '10:10', participants: [4, 1], team: t },
      { order: 12, type: 'Defensive Rebound', text: 'Cy Three defensive rebound', period: 5, clock: '31.9', participants: [3], team: t },
      { order: 13, type: 'Jump Shot', text: 'Bo Two misses 27-foot running jump shot', period: 1, clock: '9:00', shooting_play: true, participants: [2], team: t },
    ], R = F.playsOf('nba', 77, P).plays, k = R.map(p => [p.type, p.primaryPlayerId, p.secondaryPlayerId ?? null, p.period, p.display.clock.time]);
    const want = [['FieldGoalMade', 1, 2, 1, '11:40'], ['FieldGoalMissed', 1, null, 1, '11:20'], ['Block', 3, null, 1, '11:20'], ['Rebound', 3, null, 1, '11:18'], ['FreeThrows', 3, null, 1, '10:50'], ['FreeThrows', 3, null, 1, '10:50'], ['Steal', 3, 1, 1, '10:30'], ['Turnover', 2, null, 1, '10:10'], ['Rebound', 3, null, 5, '31.9'], ['FieldGoalMissed', 2, null, 1, '9:00']];
    return [J(k) === J(want) && R[0].points === 3 && R[0].distance === 24 && R[3].metadata['3']['3'] === 1 && R[8].metadata['3']['3'] === 2 && R[4].metadata.fts === '0/1' && R[5].metadata.fts === '1/1' && R[9].distance === 27 && R.every(p => !('homeTeamScore' in p) && !('awayTeamScore' in p) && p.gameId === 77) && F.playsOf('nhl', 1, P) === null, k]; });

  // ---- 8 the addresses
  await T('8 the race asks them for a game\'s plays alone, one address a game (Edge\'s server/bdlPaths.ts allows it), each once however many players and numbers are asked; nothing with odds, a line or a price', () => { const pl = asked.filter(p => /\/plays/.test(p)), fin = pl.filter(p => !p.endsWith(`=${lg.gameId}`)); return [fin.length === new Set(fin).size && fin.length >= 8 && fin.length <= 40 && pl.every(p => /^\/v1\/plays\?game_id=\d+$/.test(p)) && !asked.some(p => /odds|props?\b|price|predict|betting/i.test(p)), [fin.length, new Set(fin).size]]; });
  await T('8b the door\'s race and the feeder\'s plays hold no maths of the race and read no score or price: the door names the script\'s lap* for every count', () => { const d = fs.readFileSync(path.join(__dirname, '..', 'tools', 'engine', 'door.js'), 'utf8'), a = d.indexOf('  async function race(a) {'), b = d.indexOf('\n  }\n', a), body = d.slice(a, b), f = fs.readFileSync(path.join(__dirname, '..', 'tools', 'engine', 'feed_bdl.js'), 'utf8'), pa = f.indexOf('function playsOf('), pb = f.indexOf('\n}\n', pa), pbody = f.slice(pa, pb).replace(/\/\*[\s\S]*?\*\//g, ''); return [a > 0 && /S\.lapOf\(/.test(body) && /S\.lapQuote\(L\)/.test(body) && /S\.lapFrom\(L, now\.x, now\.v\)/.test(body) && !/ahead of|behind/.test(body) && !/home_score|away_score|odds|price/.test(pbody), '']; });
  done();
})();
