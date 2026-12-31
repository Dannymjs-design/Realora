// (the visual review of 1.95.0, its 10: no long dash in the panel's own words: "Live: now", "Final: actual", a comma or a full stop elsewhere)
// 1.68.0 (h) — the live panel, for every sport: the projected total's last 10 minutes as a small line on the Total tile, Real's NHL
// momentum line on the Winner tile, the period's last notices on the LIVE line, a desktop alert when a line you watch crosses your bar
// or its main risk jumps, the scorer's credit Real's box hasn't given yet on the scoring side's prop cards, the trend warning on the Live
// board's prop lines and on a ★ kept on an older reading, the pre-game reading's game scripts priced in play, a part's total asked as yes /
// no named as its line on the Total tile and in "Wait for the drop", and the Winner tile's overtime / extra innings chance in football and
// baseball. Every game below is made up in Real's shapes (the feed's game, /stats' player rows, Real's notice words).
//   node tests/v168h_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 1.67.0; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').replace(/ ([:,)])/g, '$1').trim();
/** A check whose body may throw (a name the copy lacks): a throw is WRONG, with its message. f → [ok, got]. */
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
/** A function's body in the source, from its head to the next top-level line of the closure. */
const body = head => { const i = SRC.indexOf(head); if (i < 0) return ''; const j = SRC.indexOf('\n  }\n', i); return SRC.slice(i, j < 0 ? i + 4000 : j); };
const H1 = 3600e3;
const safe = f => { try { return f(); } catch { return undefined; } }; // (a set-up step a copy without the name can't take: its checks say so)
const NBA_NM = { a: ['SAC', 'Kings', 'Sacramento Kings'], h: ['OKC', 'Thunder', 'Oklahoma City Thunder'] };
const nbaGame = (x = {}) => ({ id: 5, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, homeTeamId: 18, awayTeamId: 30, period: 4, periodName: '4', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 90, homeTeamScore: 88,
  awayTeam: { id: 30, sport: 'nba', key: 'SAC', name: 'Kings' }, homeTeam: { id: 18, sport: 'nba', key: 'OKC', name: 'Thunder' }, ...x });
const nbaRec = (x = {}) => ({ at: Date.now() - 3 * H1, ver: 'test', kind: 'pre', sport: 'nba', label: 'SAC @ OKC', names: NBA_NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 's', winner: { team: 'OKC', win_probability: 60 }, projected_points: { away: 110, home: 112 }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] }, ...x });
const onScreen = (S, r, g, x = {}) => Object.assign(S.cur, { sport: g.sport, key: `${g.sport}:${g.id}`, gameId: g.id, watch: { sport: g.sport, id: g.id }, game: g, data: r, preds: { pre: r, live: null, half: null, live2: null },
  liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done', ...x });

// ── 1. the Total tile: the projected total's last 10 minutes as a small line ──
{
  const S = load(['cur', 'settings', 'trdMem', 'trdSpkJoin', 'ladTot', 'ladSt'], { settings: { minConf: 60, totalsHigh: true } });
  const r = nbaRec(); onScreen(S, r, nbaGame());
  const now = Date.now(), K = 'nba:5|w|tot', n = { pj: 1, wk: K, have: 178, more: 46, secs: 360, kind: 'count', line: 220.5, dir: 'under' };
  S.trdMem.set(K, [[-960, 214, now], [-900, 215, now], [-840, 216.2, now], [-780, 217, now], [-720, 218, now], [-660, 219, now], [-600, 220, now], [-540, 221.5, now], [-480, 222, now], [-420, 223, now]]);
  T('1. the total has climbed for 10 game minutes: a row of its own with the small line — "in the last 10 min: 214.0 → 224.0" and an inline SVG', () => { const h = S.trdSpkJoin('', n); return [/<svg class="spk2"[^>]*>.*<polyline/.test(h) && txt(h) === 'in the last 10 min: 214.0 → 224.0', txt(h) + ' ' + h.slice(0, 80)]; });
  T('1. …beside "↗ running hot" when the trend\'s row is drawn: the line inside that row', () => { const h = S.trdSpkJoin('<div class="lw ltrd"><span class="trd">↗ running hot</span></div>', n); return [/^<div class="lw ltrd"><span class="trd">↗ running hot<\/span> <span class="tspk"[^>]*><svg/.test(h) && /<\/svg><\/span><\/div>$/.test(h), h.slice(0, 160)]; });
  T('1. (guard) under a third of the window seen, or under 4 looks: the row as it was (nothing drawn)', () => { S.trdMem.set('k2', [[-480, 222, now], [-420, 223, now]]); S.trdMem.set('k3', [[-500, 221, now], [-460, 221.5, now], [-420, 222, now], [-390, 223, now]]); const a = S.trdSpkJoin('X', { ...n, wk: 'k2' }); return [a === 'X' && S.trdSpkJoin('', { ...n, wk: 'k2' }) === '' && S.trdSpkJoin('X', { ...n, wk: 'k3' }) === 'X', a]; });
  T('1. (guard) an older reading\'s number (no pj) or a margin: none', () => [S.trdSpkJoin('', { ...n, pj: undefined }) === '' && S.trdSpkJoin('', { ...n, kind: 'margin' }) === '', 'none']);
  T('1. the Total tile in play draws it under its head (ladTot)', () => {
    const base = S.ladSt(r, { market: 'Total', pick: `Under ${Math.floor(2 * Math.max(222, 178) + 20) + 0.5}`, team: 'game', counts: 'score', confidence: 50, reason: '' }), wk = base && base.nums && base.nums.wk; if (!wk) return [false, 'no key'];
    const v = +base.nums.have + +base.nums.more, t1 = -(+base.nums.secs);
    S.trdMem.set(wk, [-600, -540, -480, -420, -360, -300, -240, -180].map((dt, i) => [t1 + dt, v - 8 + i, now]));
    const L = S.ladTot(r), h = L && L.html; return [!!h && /<div class="tpj lhd">[^]*?<\/div>(?:<div class="lw ltrd">[^]*?)?<span class="tspk"[^>]*><svg class="spk2"/.test(h), String(h).slice(0, 300)];
  });
}

// ── 2. the Winner tile: Real's NHL momentum line ──
{
  const S = load(['cur', 'settings', 'pushMem', 'moSpkHtml', 'pushTile'], { settings: { minConf: 60 } });
  const gh = { id: 7, sport: 'nhl', status: 'inprogress', period: 3, periodName: '3', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'NJD' }, homeTeam: { key: 'NYR' } };
  const r = { ...nbaRec(), sport: 'nhl', names: { a: ['NJD'], h: ['NYR'] }, label: 'NJD @ NYR' }; onScreen(S, r, gh);
  const pts = []; for (let m = 18; m <= 50; m++) pts.push([m / 60, Math.round(Math.sin(m / 4) * 60) / 100]);
  S.pushMem.set('nhl:7', { run: null, mo: { pts, at: Date.now() - 20e3 }, s: [], h1: 45 }); // (pushOf's shape)
  T('2. 50 minutes played, Real\'s momentum fresh: "Real\'s momentum, the last 20 min ▲ NYR · ▼ NJD" with the line and a dashed even line', () => { const h = S.moSpkHtml('nhl', gh, 'NJD', 'NYR'); return [txt(h) === "Real's momentum, the last 20 min ▲ NYR · ▼ NJD" && /<svg class="spk2"[^>]*><line [^>]*stroke-dasharray/.test(h) && (h.match(/,/g) || []).length >= 20, txt(h)]; });
  T('2. …on the Winner tile (pushTile), in the "who\'s pushing now" row — one heading (its review)', () => { const h = S.pushTile('<div class="tile wtile"><b>Winner</b></div>', r, r.names), row = (/<div class="ts tpush"[^>]*>([^]*?)<\/div><\/div>$/.exec(h) || [])[1] || ''; return [/^<div class="tile wtile"><b>Winner<\/b>/.test(h) && /<svg class="spk2"/.test(row) && (txt(h).match(/Real's momentum/g) || []).length === 1 && !/class="ts tmo"/.test(h), txt(h)]; });
  T('2. (guard) Real\'s line not read in the last 90 s, or not reaching the clock now: none', () => { S.pushMem.set('nhl:7', { mo: { pts, at: Date.now() - 200e3 } }); const a = S.moSpkHtml('nhl', gh, 'NJD', 'NYR'); S.pushMem.set('nhl:7', { mo: { pts: pts.filter(p => p[0] < 40 / 60), at: Date.now() } }); const b = S.moSpkHtml('nhl', gh, 'NJD', 'NYR'); return [a === '' && b === '', [a, b]]; });
  T('2. (guard) another sport: none', () => [S.moSpkHtml('soccer', { ...gh, sport: 'soccer' }, 'A', 'B') === '', 'none']);
}

// ── 3. the LIVE line: the period's last notices ──
{
  const store = { settings: { minConf: 60 } };
  const S = load(['cur', 'settings', 'stopSee', 'stlHtml', 'stopHtml'], store);
  const g = nbaGame(), r = nbaRec(); onScreen(S, r, g);
  const at0 = Date.now() - 100e3, L = (m, s, note, x = {}) => ({ ...g, timeRemainingMinutes: m, timeRemainingSeconds: s, liveNote: note, ...x });
  const k0 = JSON.stringify(Object.keys(store).sort());
  S.stopSee(null, L(6, 0, ''), at0, 'store');
  S.stopSee(L(6, 0, ''), L(5, 40, 'Full timeout SAC'), at0 + 30e3, 'store');
  T('3. (guard) one notice: no log — the sign itself is the LIVE line\'s (stopHtml)', () => { S.cur.game = L(5, 40, ''); return [S.stlHtml(S.cur.game, 'nba') === '', S.stlHtml(S.cur.game, 'nba')]; });
  S.stopSee(L(5, 40, ''), L(4, 12, 'Under review'), at0 + 60e3, 'store');
  S.stopSee(L(4, 12, ''), L(3, 30, 'Shooting foul on D. Acorn'), at0 + 90e3, 'store');
  S.stopSee(L(3, 30, ''), L(3, 2, 'Timeout'), at0 + 95e3, 'store');
  T('3. four of Real\'s notices this quarter, the 3:02 timeout the sign on the LIVE line now: the three before it with Real\'s clock at each — "Q4 5:40 Timeout SAC · 4:12 Review · 3:30 Foul on D. Acorn"', () => { S.cur.game = L(3, 2, ''); const h = S.stlHtml(S.cur.game, 'nba'); return [txt(h) === 'Q4 5:40 Timeout SAC · 4:12 Review · 3:30 Foul on D. Acorn' && /class="stlg"/.test(h) /* (1.70.10 c: its own line by its class's rule, not an inline flex-basis) */ && /Timeout/.test(txt(S.stopHtml())), [txt(h), txt(S.stopHtml())]]; });
  T('3. …once the sign has gone (play on, the notices minutes old), the last three — "Q4 4:12 Review · 3:30 Foul on D. Acorn · 3:02 Timeout"', () => { const S5 = load(['cur', 'settings', 'stopSee', 'stlHtml', 'stopHtml'], { settings: { minConf: 60 } }); onScreen(S5, r, g); const b = Date.now() - 600e3; S5.stopSee(null, L(6, 0, ''), b, 'store'); S5.stopSee(L(6, 0, ''), L(5, 40, 'Full timeout SAC'), b + 30e3, 'store'); S5.stopSee(L(5, 40, ''), L(4, 12, 'Under review'), b + 60e3, 'store'); S5.stopSee(L(4, 12, ''), L(3, 30, 'Shooting foul on D. Acorn'), b + 90e3, 'store'); S5.stopSee(L(3, 30, ''), L(3, 2, 'Timeout'), b + 95e3, 'store'); S5.cur.game = L(3, 2, ''); const h = txt(S5.stlHtml(S5.cur.game, 'nba')); return [h === 'Q4 4:12 Review · 3:30 Foul on D. Acorn · 3:02 Timeout' && txt(S5.stopHtml()) === '', [h, txt(S5.stopHtml())]]; });
  T('3. …a timeout Real names the side of says it: "5:40 Timeout SAC" while it is one of the last three', () => { S.cur.game = L(4, 12, ''); const S2 = load(['cur', 'settings', 'stopSee', 'stlHtml'], { settings: { minConf: 60 } }); onScreen(S2, r, g); S2.stopSee(null, L(6, 0, ''), at0, 'store'); S2.stopSee(L(6, 0, ''), L(5, 40, 'Full timeout SAC'), at0 + 30e3, 'store'); S2.stopSee(L(5, 40, ''), L(4, 12, 'Under review'), at0 + 60e3, 'store'); const h = txt(S2.stlHtml(L(4, 12, ''), 'nba')); return [h === 'Q4 5:40 Timeout SAC', h]; }); // (the 4:12 review is the sign shown now: the LIVE line's alone)
  T('3. (guard) the next quarter starts its own log', () => { const g5 = L(11, 0, '', { period: 5 }); return [S.stlHtml({ ...g5, period: 4, periodName: '4' }, 'nba') !== '' && S.stlHtml({ ...g, period: 3, periodName: '3' }, 'nba') === '', 'per period']; });
  T('3. (guard) nothing of it is stored', () => [JSON.stringify(Object.keys(store).sort()) === k0, Object.keys(store)]);
  T('3. (source) the log is heard from stopSee alone — Real\'s store and its /light, never Kalshi\'s or an outside scoreboard\'s — and writes no storage, no problem log', () => { const blk = (SRC.match(/const STL_N = [^]*?function stlHtml[^]*?\n  }\n/) || [''])[0], calls = (SRC.match(/\bstlSee\(/g) || []).length, sb = body('  function stopSee(was, g, at, src, own = g) {');
    return [!!blk && !/\bgs\(|GM_setValue|\bnote\(|noteOnce|kalshi|extSee/i.test(blk) && calls === 3 && (sb.match(/stlSee\(stopSign\)/g) || []).length === 2 && /\$\{stlHtml\(g0, sp0\)[^}]*\}\$\{brkHeadHtml\(g0, sp0, awayName, homeName\)/.test(SRC), calls]; });
}

// ── 4. a line you watch: a desktop alert when it crosses your bar, or its main risk jumps ──
{
  const notes = []; global.GM_notification = o => notes.push(o);
  const store = { settings: { minConf: 70, alerts: true } }, doc = { hidden: true, hasFocus: () => false };
  const S = load(['cur', 'settings', 'wxTick', 'watchKey'], store, { doc });
  const g0 = nbaGame(), r = nbaRec(); onScreen(S, r, g0);
  const w = { id: 'w1', at: r.at, isProp: false, row: { market: 'Total Points', pick: 'Over 200.5', team: 'game', counts: 'score' }, made: Date.now(), hist: [], rk: { risk: 'PACE: a slow 4th quarter', clear: 75, c: 64, dir: 'over' } };
  store['watchl:nba:5'] = { at: Date.now(), list: [w], gone: [] };
  // (1.84.21, R-085 — his "Fewer false alarms", Dec 24 2026: a crossing is told once the line has been 5 points past the bar for 90 s, five of
  //  the 18 s turns, either way; before it was told at the first turn 2 points under, or at the bar itself on the way back)
  let clk = Date.now(); const ON = 6, turns = (X, sc, n) => { X.cur.game = { ...g0, awayTeamScore: sc[0], homeTeamScore: sc[1] }; for (let i = 0; i < n; i++) safe(() => X.wxTick(clk += 18000)); };
  const tick = (sc, n = 1) => turns(S, sc, n);
  tick([90, 88]);
  T('4. (guard) the first look only learns which side of your bar it is on', () => [notes.length === 0, notes.length]);
  tick([86, 84]); tick([90, 88]);
  T('4. (1.84.21) one turn under it and back: no notice — a basket each way is no crossing', () => [notes.length === 0, notes.map(x => x.title)]);
  tick([86, 84], ON);
  T('4. two baskets short of the pace: one alert — "a line you watch fell under your bar · Total Points Over 200.5 — 42% now (your bar 70%) · SAC @ OKC"', () => [notes.length === 1 && notes[0].title === '⚠️ Realora · A line you watch fell under your bar' && /^Total Points Over 200\.5 — \d+% now \(your bar 70%\) · SAC @ OKC$/.test(notes[0].text), notes.map(x => `${x.title} | ${x.text}`)]); // (1.93.0: the owner: "Add emojis to the notifications." The emoji of its kind, then Realora, then the news)
  tick([94, 92], ON);
  T('4. …and back over it: "a line you watch is back at your bar" (each crossing once — its risk measured afresh from it, never a second alert the same turn)', () => [notes.length === 2 && notes[1].title === '⬆️ Realora · A line you watch is back at your bar' /* (1.93.0) */ && /— \d+% now \(your bar 70%\)/.test(notes[1].text), notes.map(x => x.title)]);
  T('4. (guard) a line just under your bar — within 5 points (2 before 1.84.21) — is not a crossing', () => { store.settings = { ...store.settings, minConf: 79 }; tick([90, 88], ON); store.settings = { ...store.settings, minConf: 70 }; return [notes.length === 2, notes.length]; });
  const S2 = load(['cur', 'settings', 'wxTick'], store, { doc }); onScreen(S2, r, g0); const n0 = notes.length;
  const tick2 = sc => turns(S2, sc, 1);
  tick2([86, 84]); tick2([84, 82]); T('4. (1.84.21) an eighth of the game left: 20 points on the risk is a basket or two — no notice', () => [notes.length === n0, notes.slice(n0).map(x => x.text)]); tick2([78, 76]);
  T('4. the line stays under your bar while its main risk jumps 15+ points (more, the less time is left — 1.84.21): "the main risk on a line you watch jumped — PACE: N% it happens now, was M%"', () => { const a = notes.slice(n0); return [a.length === 1 && /main risk on a line you watch jumped/.test(a[0].title) && /^Total Points Over 200\.5 — PACE: \d+% it happens now, was \d+% · the line \d+% · SAC @ OKC$/.test(a[0].text), a.map(x => `${x.title} | ${x.text}`)]; });
  T('4. (guard) Real\'s tab in front: no notice (alertSend marks it — never sent later)', () => { const S3 = load(['cur', 'settings', 'wxTick'], { ...store, alerted: {}, 'watchl:nba:5': { at: Date.now(), list: [{ ...w, id: 'w3' }], gone: [] } }, { doc: { hidden: false, hasFocus: () => true } }); onScreen(S3, r, g0); const k = notes.length; turns(S3, [90, 88], 1); turns(S3, [86, 84], ON); return [notes.length === k && Object.keys(S3.store.alerted || {}).some(x => /^wx\|nba:5\|w3\|dn\|1$/.test(x)), Object.keys(S3.store.alerted || {})]; });
  T('4. (guard) ⚙ "Desktop alerts" off: nothing', () => { const S4 = load(['cur', 'settings', 'wxTick'], { settings: { minConf: 70 }, 'watchl:nba:5': { at: Date.now(), list: [{ ...w, id: 'w4' }], gone: [] } }, { doc }); onScreen(S4, r, g0); const k = notes.length; turns(S4, [90, 88], 1); turns(S4, [86, 84], ON); return [notes.length === k, notes.length - k]; });
  T('4. (source) the 18 s turn runs it, and ⚙ says so', () => [/setInterval\(\(\) => \{ wxTick\(\); \}, 18000 \+ 13\);/.test(SRC) && /falls under an even chance, and when late news rules out a player a reading counted on — and when a line you watch \(◎\) crosses your bar either way, or its main risk jumps/.test(SRC), 'source']);
  delete global.GM_notification;
}

// ── 5. after a score: the scorer's credit Real's box hasn't given yet ──
{
  const S = load(['cur', 'settings', 'sawAppRequest', 'scdSee', 'scdChipHtml', 'propRow'], { settings: { minConf: 60 } });
  S.sawAppRequest('https://web.realapp.com/games', { 'real-device-uuid': 'u' }, 'omit', 'GET'); // (Real's page signed in: the box can be read)
  const gh = { id: 7, sport: 'nhl', status: 'inprogress', period: 2, periodName: '2', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'NJD' }, homeTeam: { key: 'NYR' } };
  const brow = (id, tid, f, l) => ({ id, playerId: id, teamId: tid, statValues: [{ label: 'g', value: 0 }], player: { id, firstName: f, lastName: l, teamId: tid } });
  const props = [{ player: 'Mika Zibanejad', team: 'NYR', market: 'Points', pick: 'over', line: '0.5', projection: 0.9, confidence: 66, reason: 'r' }, { player: 'Jack Hughes', team: 'NJD', market: 'Shots on Goal', pick: 'over', line: '3.5', projection: 4, confidence: 66, reason: 'r' },
    { player: 'Igor Shesterkin', team: 'NYR', market: 'Saves', pick: 'over', line: '26.5', projection: 28, confidence: 66, reason: 'r' }];
  const r = { ...nbaRec(), sport: 'nhl', label: 'NJD @ NYR', names: { a: ['NJD'], h: ['NYR'] }, pred: { ...nbaRec().pred, projected_points: { away: 2.8, home: 3.1 }, player_props: props } };
  onScreen(S, r, gh, { liveBox: [brow(1, 2, 'Mika', 'Zibanejad'), brow(2, 1, 'Jack', 'Hughes'), brow(3, 2, 'Igor', 'Shesterkin')], boxAt: Date.now() - 20e3 });
  safe(() => S.scdSee('nhl:7', Date.now() - 30e3)); S.cur.game = { ...gh, homeTeamScore: 3 }; safe(() => S.scdSee('nhl:7', Date.now() - 2000));
  T('5. NYR score: its scorer\'s card says "⏳ NYR\'s goal 2 s ago — Real\'s box credits the scorer a moment later: read again in about 3 s"', () => { const h = txt(S.scdChipHtml(props[0], r)); return [/^⏳ NYR's goal [23] s ago — Real's box credits the scorer a moment later: read again in about [2-4] s$/.test(h), h]; });
  T('5. …on its prop card (propRow)', () => { const h = txt(S.propRow(props[0], 0, null)); return [/Mika Zibanejad Points Over 0\.5 .*⏳ NYR's goal/.test(h), h.slice(0, 200)]; });
  T('5. (guard) not on the other side\'s cards, nor on a goalie\'s saves', () => [S.scdChipHtml(props[1], r) === '' && S.scdChipHtml(props[2], r) === '', 'none']);
  T('5. (guard) once the box read that credits the scorer has begun, none', () => { const b = S.cur.boxAt; S.cur.boxAt = Date.now() + 4000; const h = S.scdChipHtml(props[0], r); S.cur.boxAt = b; return [h === '', h]; });
  T('5. (guard) basketball (a score is no event Real credits later): none', () => { const S2 = load(['cur', 'settings', 'sawAppRequest', 'scdSee', 'scdChipHtml'], { settings: { minConf: 60 } }); S2.sawAppRequest('https://web.realapp.com/games', { 'real-device-uuid': 'u' }, 'omit', 'GET'); const g = nbaGame(), rb = nbaRec({ pred: { ...nbaRec().pred, player_props: [{ player: 'Dario Acorn', team: 'SAC', market: 'Points', pick: 'over', line: '17.5', confidence: 66 }] } }); onScreen(S2, rb, g); S2.scdSee('nba:5', Date.now() - 3000); S2.cur.game = { ...g, awayTeamScore: 92 }; S2.scdSee('nba:5', Date.now() - 1000); return [S2.scdChipHtml(rb.pred.player_props[0], rb) === '', 'none']; });
  T('5. (source) heard where a score asks for the box (boxSoon), drawn on the prop cards and the Live board\'s', () => [/scdSee\(key, at\);[^\n]*\n\s*boxScoreFire\(key, at\); \/\/ \(at once\)/.test(SRC) && /\$\{gfCardHtml\(t, true\)\}(?:\$\{[^{}]*\})*\$\{st\?\.done \? '' : scdChipHtml\(t, cur\.data\)/.test(SRC) && /bbPaHtml\(t, rec\) : ''\}(?:\$\{[^{}]*\})*\$\{isProp && !st\?\.done \? scdChipHtml\(t, rec\) : ''/.test(SRC), 'source']);
}

// ── 6. the trend warning on the Live board's prop lines and on a ★ kept on an older reading ──
{
  const S = load(['cur', 'settings', 'view', 'liveOf', 'trdMem', 'trdPMem', 'lbTrdWarn', 'mbHtml'], { settings: { minConf: 60, open: true } });
  const A = 30, H = 18, g = nbaGame({ period: 2, periodName: '2', timeRemainingMinutes: 1, timeRemainingSeconds: 15, awayTeamScore: 47, homeTeamScore: 51 });
  const row = (id, tid, first, last, mm, pts) => ({ id, playerId: id, teamId: tid, started: 1, minutes: mm, seconds: 0, statValues: [{ type: 8, value: mm, label: 'min' }, { type: 1, value: pts, label: 'pts' }], player: { id, teamId: tid, firstName: first, lastName: last } });
  const P = (player, team, pts) => ({ player, team, stats: [{ stat: 'min', value: 30 }, { stat: 'pts', value: pts, low: pts * 0.6, high: pts * 1.4 }] });
  // (1.70.0 (b): the newest reading projects no Dario Acorn — else his older card is priced by the newest's projection of him, pnFor)
  const mk = (at, kind, props, pls = [P('Dario Acorn', 'SAC', 18), P('Sami Gale', 'OKC', 32)]) => nbaRec({ at, kind, frac: kind === 'pre' ? 1 : 0.6, fracRaw: kind === 'pre' ? 1 : 0.6, pred: { ...nbaRec().pred, winner: { team: 'OKC', win_probability: 70 }, projected_points: { away: 108, home: 116 }, player_props: props, player_projections: pls } });
  const pre = mk(Date.now() - 3 * H1, 'pre', [{ player: 'Dario Acorn', team: 'SAC', market: 'Points', pick: 'under', line: '22.5', projection: 18, range_low: 12, range_high: 24, confidence: 72, reason: 'r' }]);
  const live = mk(Date.now() - 0.5 * H1, 'live', [{ player: 'Sami Gale', team: 'OKC', market: 'Points', pick: 'under', line: '29.5', projection: 28, range_low: 22, range_high: 34, confidence: 70, reason: 'r' }], [P('Sami Gale', 'OKC', 32)]);
  onScreen(S, pre, g, { data: live, preds: { pre, live, half: null, live2: null }, liveBox: [row(12, A, 'Dario', 'Acorn', 17, 8), row(2, H, 'Sami', 'Gale', 16, 12)] });
  const t0 = pre.pred.player_props[0], t1 = live.pred.player_props[0], now = Date.now();
  const st0 = S.liveOf(t0, true, pre), sx = `@r${pre.at}`;
  T('6. (guard) the older reading\'s prop is priced by its own reading — no newest-reading number to read a trend from', () => [!!st0 && !!st0.nums && !st0.nums.pj && st0.nums.kind === 'count', st0 && st0.nums && st0.nums.wk]);
  S.trdMem.set(`${st0.nums.wk}${sx}`, [[-2115, 12, now], [-2000, 12.8, now], [-1900, 13.6, now], [-1800, 14.5, now], [-1700, 15.4, now], [-1600, 16.3, now]]);
  S.trdPMem.set(`${st0.nums.ek}${sx}`, [[-2115, 99, now], [-2000, 98, now], [-1900, 98, now], [-1800, 97, now], [-1700, 96, now]]);
  S.store['mine:nba:5'] = { l: [{ r: pre.at, ref: 'P1', p: 1, a: 0, t: t0, x: 'Dario Acorn Points Under 22.5', c: 72, at: now - 900e3, lv: 0 }], rs: {} };
  T('6. your ★ on the pre-game reading\'s prop, the number climbing against it: "⚠ trending toward your Dario Acorn Points Under 22.5 — 93% now, was 99%" inside the ★ box', () => { const h = S.mbHtml(), box = (/^<div class="mbbox nolog">([^]*)<\/div>$/.exec(h) || [])[1] || ''; return [/⚠ trending toward your Dario Acorn Points Under 22\.5 — 9\d% now, was 99%/.test(txt(box)), txt(h).slice(0, 300)]; });
  T('6. …and its chance since, from its own record ("since this tab began following it: 99% → … now")', () => [/since this tab began following it: 99% → (\d+% → )*\d+% now/.test(txt(S.mbHtml())), txt(S.mbHtml()).slice(-140)]);
  T('6. (guard) the older reading\'s looks are kept under its own key — the newest reading\'s record of the number untouched', () => [!S.trdMem.has(st0.nums.wk) && (S.trdMem.get(`${st0.nums.wk}${sx}`) || []).length > 6, [...S.trdMem.keys()]]);
  T('6. the Live board\'s line of that older reading: the warning in words, no % (1.22\'s rule) — "⚠ trending toward this Under 22.5 — 12.0 → 17.5 in the last 10 min"', () => { const h = txt(S.lbTrdWarn(t0, true, S.liveOf(t0, true, pre), pre)); return [/^⚠ trending toward this Under 22\.5 — 12\.0 → 1\d\.\d in the last 10 min$/.test(h), h]; });
  const st1 = S.liveOf(t1, true, live);
  S.trdMem.set(st1.nums.wk, [[-2115, 21, now], [-2000, 22.4, now], [-1900, 23.6, now], [-1800, 24.5, now], [-1700, 25.4, now], [-1600, 26.3, now]]);
  S.trdPMem.set(st1.nums.ek, [[-2115, 96, now], [-2000, 94, now], [-1900, 92, now], [-1800, 90, now], [-1700, 88, now]]);
  T('6. the board\'s prop line of the newest reading, its number climbing toward the Under: the warning (it had none — trackHtml warns a total only)', () => { const s = S.liveOf(t1, true, live), h = txt(S.lbTrdWarn(t1, true, s, live)); return [/^⚠ (?:trending toward|running past) this Under 29\.5 — 21\.0 → 2\d\.\d in the last 10 min$/.test(h) && trdNo(s), [h, Math.round(s.p * 100)]]; });
  function trdNo(s) { return !!s && s.nums && s.nums.pj === 1; }
  T('6. (guard) a total of the newest reading: the card\'s own warning (lbTrdWarn leaves it to trackHtml)', () => [S.lbTrdWarn({ market: 'Total Points', pick: 'Under 220.5', team: 'game' }, false, { p: 0.6, nums: { pj: 1, kind: 'count' } }, live) === undefined, 'undefined']);
  T('6. (source) every card\'s live line takes it (trackHtml — the Live board\'s, the Props tab\'s); the ★ strip and the tiles\' ★ read an older reading by its own record', () => [/const w5 = st\.done \|\| over \? undefined : lbTrdWarn\(t, isProp, st, rec \|\| cur\.data\);/.test(SRC) && /if \(st && !st\.done && isLive\(cur\.game\)\) st = trdOwnSt\(st, x\[2\]\);/.test(SRC) && /if \(st && !st\.done\) st = trdOwnSt\(st, x\[2\]\);/.test(SRC), 'source']);
}

// ── 7. the pre-game reading's game scripts, priced in play ──
{
  const S = load(['cur', 'settings', 'view', 'osStripHtml', 'tagBets'], { settings: { minConf: 60, open: true } });
  const pre = nbaRec({ os: { q: { a: 8.5, h: -9.5, hi: 236.5, lo: 205.5 }, p: { a: 25, h: 25, hi: 25, lo: 25 } } });
  pre.pred.team_picks = [{ market: 'Total Points', pick: 'Over 210.5', team: 'game', counts: 'score', confidence: 88, reason: 'r', os: ['lo', 22, 205.5] }, { market: 'Spread', pick: 'OKC -1.5', team: 'OKC', counts: 'score', confidence: 70, reason: 'r', os: ['a', 10, 8.5] }];
  try { S.tagBets(pre.pred, NBA_NM, 'nba'); } catch { /* the checks say so */ }
  onScreen(S, pre, nbaGame());
  // (1.82.0, the look: each script also on one line of its own — .lkos —, the whole sentence of 1.68.0 under it at a tap: the sentences are read here without those lines, the lines in the check after)
  const full = h => h.replace(/<button class="lkos"[^]*?<\/button>/g, ''), brief = h => [...h.matchAll(/<button class="lkos"[^]*?<\/button>/g)].map(m => txt(m[0]));
  T('7. (1.82.0) the script on one line: the same chance now, and which way the picks lean — "1 pick likely loses if SAC win by 9+ (12% now)" —; the sentence under it, with the chance before the game, shut until tapped' /* (1.83.3, the critique's finding 12: "If SAC win by 9+ · 12% now (25% before) · 1 pick needs it not to" took translating) */, () => { const h = S.osStripHtml(pre), a = brief(h), n = [...txt(full(h)).matchAll(/: (\d+)% now/g)].map(m => m[1]); return [a.length === 2 && a.every((x, k) => /^1 pick likely loses if .+ \( ?\d+% now\) ▸$/.test(x) && x.replace('( ', '(').includes(`(${n[k]}% now)`)) && /^1 pick likely loses if SAC win by 9\+ /.test(a[0]) && (txt(full(h)).match(/25% before the game/g) || []).length === 2 && (h.match(/<span class="lkoff">/g) || []).length === 2, a]; });
  T('7. in play the strip prices each script the picks lean on now: "If SAC win by 9+: N% now (25% before the game) — 1 pre-game pick leans on it not coming (OKC -1.5)" (it said nothing in play)', () => { const h = txt(full(S.osStripHtml(pre))); return [/^Game scripts now If SAC win by 9\+: \d+% now \(25% before the game\), 1 pre-game pick leans on it not coming \(OKC -1\.5\) If 205 points or fewer: \d+% now \(25% before the game\), 1 pre-game pick leans on it not coming \(Over 210\.5\)$/.test(h), h]; });
  T('7. …a script the game is heading for is flagged: 80-78 with 6:00 left — "⚠ If 205 points or fewer: 8x% now"', () => { S.cur.game = nbaGame({ awayTeamScore: 80, homeTeamScore: 78 }); const h = txt(S.osStripHtml(pre)); return [/⚠ If 205 points or fewer: (?:[5-9]\d)% now/.test(h), h]; });
  T('7. …one already come that no pick leans on: "Heading for 237+ points: already here — none of the pre-game picks lean on it"; one gone: "off the table"', () => { S.cur.game = nbaGame({ awayTeamScore: 125, homeTeamScore: 115 }); const h = txt(full(S.osStripHtml(pre))); return [/If 205 points or fewer: off the table, 1 pre-game pick leans on it not coming \(Over 210\.5\) Heading for 237\+ points: already here, none of the pre-game picks lean on it$/.test(h), h]; });
  T('7. (guard) none when the pre-game reading has no scripts, nor once the game is over', () => { const S2 = load(['cur', 'settings', 'osStripHtml'], { settings: { minConf: 60 } }), r0 = nbaRec(); onScreen(S2, r0, nbaGame()); const a = S2.osStripHtml(r0); onScreen(S2, pre, nbaGame({ status: 'final', isClosed: true })); const b = S2.osStripHtml(pre); return [a === '' && !/Game scripts now/.test(b), [a, b.slice(0, 80)]]; });
  T('7. (source) the scripts now are the panel\'s words alone: nothing to Claude, the review, the learners, Edge or the problem log', () => { const blk = (SRC.match(/function osLiveHtml[^]*?\n  }\n/) || [''])[0]; return [!!blk && !/askClaude|claudeJson|edgeSend|learnBlock|\bnote\(|noteOnce|\bgs\(|GM_setValue/.test(blk) && /if \(osStale\(\)\) return osLiveHtml\(r\);/.test(SRC), blk.length]; });
}

// ── 8. a part's total asked as yes / no, named as its line ──
{
  const S = load(['cur', 'settings', 'view', 'scalpTarget', 'scalpHtml', 'ynSaid', 'ynPartTotHtml', 'ladTot', 'tagBets'], { settings: { minConf: 60, open: true, totalsHigh: true } });
  const gh = { id: 7, sport: 'nhl', status: 'inprogress', period: 1, periodName: '1', timeRemainingMinutes: 12, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'NJD' }, homeTeam: { key: 'NYR' } };
  const yn = { market: 'Over 1.5 goals in the 1st period?', pick: 'No', team: 'game', confidence: 74, reason: 'r' };
  const r = { ...nbaRec(), sport: 'nhl', label: 'NJD @ NYR', names: { a: ['NJD'], h: ['NYR'] }, pred: { ...nbaRec().pred, winner: { team: 'NYR', win_probability: 55 }, projected_points: { away: 2.7, home: 3.1 }, team_picks: [yn], period_points: [{ period: 'P1', away: 0.8, home: 0.9 }] } };
  try { S.tagBets(r.pred, r.names, 'nhl'); } catch { /* the checks say so */ }
  onScreen(S, r, gh);
  T('8. "Wait for the drop" finds the line it waits for — the 1st period\'s Under (it found none: the yes / no was never read as its part\'s line)', () => { const tg = S.scalpTarget(yn, r, 68, true); return [!!tg && tg.over === false && tg.L >= 2.5 && tg.L <= 4.5 && tg.c >= 85, tg]; });
  T('8. …and names the answer with its line: "No (Under 1.5)"', () => [S.ynSaid(yn, 'No', r.names, r) === 'No (Under 1.5)', S.ynSaid(yn, 'No', r.names, r)]);
  // (1.84.27, R-042: a period's total no longer waits — it is said on the tile and under the picks —; the same row on the whole game's yes / no)
  T('8. the list\'s row on a whole game\'s yes / no: "Over 5.5 goals? No N% now", and a period\'s is not in it', () => { const h0 = txt(S.scalpHtml(r)), y2 = { market: 'Over 5.5 goals?', pick: 'No', team: 'game', confidence: 66, reason: 'r' }, r2 = { ...r, pred: { ...r.pred, team_picks: [yn, y2] } }; try { S.tagBets(r2.pred, r2.names, 'nhl'); } catch { /* below */ } onScreen(S, r2, gh); const h = txt(S.scalpHtml(r2)); return [!/1st period/.test(h0 + h) && /Over 5\.5 goals\? No( \(Under 5\.5\))? \d+% now/.test(h), [h0.slice(0, 160), h.slice(0, 300)]]; });
  T('8. the Total tile in play: "1st Period: Under 1.5 — No to “Over 1.5 goals in the 1st period” · N% now · waits for the drop"', () => { const h = txt(S.ynPartTotHtml()); return [/^1st Period: Under 1\.5 — No to “Over 1\.5 goals in the 1st period” · \d+% now · waits for the drop$/.test(h), h]; });
  T('8. …drawn in the tile (ladTot)', () => { const L = S.ladTot(r); return [!!L && /1st Period: <b>Under 1\.5<\/b>/.test(L.html), L && L.html.slice(0, 200)]; });
  T('8. (guard) a yes / no on the whole game keeps 1.58.2\'s words (its line is in "85%+ at …"), and a pick that is no total its words alone', () => { const w = { market: 'Over 5.5 goals?', pick: 'No', team: 'game', confidence: 74 }, m = { market: 'Moneyline', pick: 'NYR', team: 'NYR', confidence: 70 }; return [S.ynSaid(w, 'No', r.names, r) === 'No' && S.ynSaid(m, 'NYR', r.names, r) === 'NYR', [S.ynSaid(w, 'No', r.names, r), S.ynSaid(m, 'NYR', r.names, r)]]; });
}

// ── 9. the Live board in the pinned view ──
{
  const S = load(['cur', 'settings', 'view', 'boardOn'], { settings: { minConf: 60 } });
  const r = nbaRec(); onScreen(S, r, nbaGame(), { offPage: true, gameId: null });
  T('9. (guard) the last game you opened shown while you are on another page of Real: its Live board is on while it is in play (1.43 — nothing to build)', () => [S.boardOn(r) === true, S.boardOn(r)]);
}

// ── 10. the Winner tile: overtime / extra innings chance now ──
{
  const S = load(['cur', 'settings', 'xtWinHtml', 'pushTile'], { settings: { minConf: 60 } });
  const gf = { id: 1, sport: 'nfl', status: 'inprogress', period: 4, periodName: '4', timeRemainingMinutes: 4, timeRemainingSeconds: 0, awayTeamScore: 20, homeTeamScore: 17, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'KC' }, homeTeam: { key: 'DEN' } };
  const rf = { ...nbaRec(), sport: 'nfl', label: 'KC @ DEN', names: { a: ['KC'], h: ['DEN'] }, pred: { ...nbaRec().pred, projected_points: { away: 23, home: 22 } } };
  onScreen(S, rf, gf);
  T('10. football, 3 apart with 4:00 left: the Winner tile says "Overtime chance now: 6% (about 1 in 16½)"', () => { const h = txt(S.pushTile('<div class="tile"><b>Winner</b></div>', rf, rf.names)); return [/Winner Overtime chance now: \d+% \(about 1 in [\d½]+\)$/.test(h), h]; });
  T('10. …level at Real\'s "End 4th": "level at the end of regulation — overtime next" (a bare 0:00 — a play may still run — nothing); in it: "in overtime"', () => { const at = x => { S.cur.game = { ...gf, ...x }; return txt(S.xtWinHtml(rf, S.cur.game, 'nfl')); }, a = at({ periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, homeTeamScore: 20 }), z = at({ timeRemainingMinutes: 0, timeRemainingSeconds: 0, homeTeamScore: 20 }), b = at({ period: 5, periodName: 'OT', homeTeamScore: 20 }); S.cur.game = gf; return [a === 'level at the end of regulation — overtime next' && b === 'in overtime' && z === '', [a, b, z]]; });
  const gm = { id: 8, sport: 'mlb', status: 'inprogress', period: 8, periodName: 'Top 8th', awayTeamScore: 3, homeTeamScore: 3, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'NYY' }, homeTeam: { key: 'BOS' } };
  const rm = { ...nbaRec(), sport: 'mlb', label: 'NYY @ BOS', names: { a: ['NYY'], h: ['BOS'] }, pred: { ...nbaRec().pred, projected_points: { away: 4.5, home: 4.3 } } };
  T('10. baseball, level in the top of the 8th: "Extra innings chance now: N%"; in the 10th: "extra innings — the 10th"', () => { onScreen(S, rm, gm); const a = txt(S.xtWinHtml(rm, gm, 'mlb')), b = txt(S.xtWinHtml(rm, { ...gm, period: 10, periodName: 'Top 10th' }, 'mlb')); return [/^Extra innings chance now: (?:[3-5]\d)%$/.test(a) && b === 'extra innings — the 10th', [a, b]]; });
  T('10. (guard) before the 4th quarter or the 7th inning, or a lead nothing can close: none', () => { const on = (r, g) => { onScreen(S, r, g); return S.xtWinHtml(r, g, g.sport); }, a = on(rf, { ...gf, period: 3, periodName: '3' }), b = on(rm, { ...gm, period: 5, periodName: 'Top 5th' }), c = on(rm, { ...gm, period: 9, periodName: 'Bot 9th', awayTeamScore: 9, homeTeamScore: 1 }); return [a === '' && b === '' && c === '', [a, b, c]]; });
  T('10. (guard) basketball and the NHL: none here — the Spread tile\'s (otcHtml) and the Winner tile\'s own (hkOtHtml) say it', () => { const g = nbaGame({ awayTeamScore: 100, homeTeamScore: 101 }), r = nbaRec(); onScreen(S, r, g); return [S.xtWinHtml(r, g, 'nba') === '' && S.xtWinHtml(r, { ...g, sport: 'nhl' }, 'nhl') === '', 'none']; });
}

// ── its review (R1–R7): each fails on the first build of (h) — 4ef2105 — and passes now ──
{ // R1. baseball's 9th: the overtime question by its halves (Real's words — xiLeft — and the walk-off's rule), never one price for all four
  const S = load(['cur', 'settings', 'xtWinHtml', 'trackPick'], { settings: { minConf: 60 } });
  const rm = { ...nbaRec(), sport: 'mlb', label: 'NYY @ BOS', names: { a: ['NYY'], h: ['BOS'] }, pred: { ...nbaRec().pred, winner: { team: 'BOS', win_probability: 55 }, projected_points: { away: 4.5, home: 4.3 } } };
  const gm = x => ({ id: 8, sport: 'mlb', status: 'inprogress', period: 9, periodName: 'Top 9th', awayTeamScore: 3, homeTeamScore: 3, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'NYY' }, homeTeam: { key: 'BOS' }, ...x });
  const on = x => { const g = gm(x); onScreen(S, rm, g); return txt(safe(() => S.xtWinHtml(rm, g, 'mlb'))); }, pc = h => +((/(\d+)%/.exec(h) || [])[1]);
  const top = on({}), mid = on({ periodName: 'Mid 9th' }), bot = on({ periodName: 'Bot 9th' }), end = on({ periodName: 'End 9th' });
  T('R1. level in the 9th: the top (both halves to play) under the middle and the bottom (the home side\'s half alone — a run ends it)', () => [pc(top) > 30 && pc(top) < pc(mid) && pc(mid) === pc(bot), [top, mid, bot]]);
  T('R1. …level at Real\'s "End 9th": "level after the 9th — extra innings next" (it said "76%")', () => [end === 'level after the 9th — extra innings next', end]);
  T('R1. …the home side ahead with the 9th\'s top over: no extra innings (none); the away side up 1 in the bottom: the home side must score exactly 1 — a small chance', () => { const a = on({ periodName: 'Mid 9th', homeTeamScore: 4 }), b = on({ periodName: 'Bot 9th', awayTeamScore: 4 }); return [a === '' && pc(b) >= 5 && pc(b) <= 30, [a, b]]; });
  T('R1. …the tracker\'s own card on the question says the same: "Extra innings" · Yes at "End 9th" level is won, at "Bot 9th" its half\'s words', () => { const t = { market: 'Extra innings', pick: 'Yes', team: 'game', counts: 'score', confidence: 50, reason: '' }, at = x => { const g = gm(x); onScreen(S, rm, g); return S.trackPick(t, false, rm, g, []); }, e = at({ periodName: 'End 9th' }), b = at({ periodName: 'Bot 9th' }); return [e && e.done === 'won' && b && !b.done && /bottom of the 9th/.test(b.txt), [e && e.txt, b && b.txt]]; });
}
{ // R2. an older reading's line priced by a newer reading's row of the same bet (liveOf's `by`): its looks under THAT reading's key — the jump is never a trend
  const S = load(['cur', 'settings', 'view', 'liveOf', 'trdMem', 'lbTrdWarn'], { settings: { minConf: 60, open: true } });
  const A = 30, now = Date.now();
  const row = (mm, pts) => ({ id: 12, playerId: 12, teamId: A, started: 1, minutes: mm, seconds: 0, statValues: [{ type: 8, value: mm, label: 'min' }, { type: 1, value: pts, label: 'pts' }], player: { id: 12, teamId: A, firstName: 'Dario', lastName: 'Acorn' } });
  const P = pts => ({ player: 'Dario Acorn', team: 'SAC', stats: [{ stat: 'min', value: 34 }, { stat: 'pts', value: pts, low: pts * 0.6, high: pts * 1.4 }] });
  const X = proj => ({ player: 'Dario Acorn', team: 'SAC', market: 'Points', pick: 'under', line: '22.5', projection: proj, range_low: 12, range_high: 30, confidence: 80, reason: 'r' });
  const mk = (at, kind, props, proj) => nbaRec({ at, kind, frac: kind === 'pre' ? 1 : 0.6, fracRaw: kind === 'pre' ? 1 : 0.6, pred: { ...nbaRec().pred, projected_points: { away: 108, home: 116 }, player_props: props, player_projections: proj == null ? [] : [P(proj)] } });
  // (1.70.0 (b): the readings with no row of the bet project no Dario Acorn — else the newest's projection of him prices the card, pnFor)
  const pre = mk(now - 3 * H1, 'pre', [X(16)], 16), l1 = mk(now - 1.5 * H1, 'live', [], null), half = mk(now - H1, 'half', [X(40)], 40), l2 = mk(now - 0.5 * H1, 'live2', [], null), t0 = pre.pred.player_props[0];
  const at = (m, s) => nbaGame({ period: 3, periodName: '3', timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: 60, homeTeamScore: 62 });
  Object.assign(S.cur, { sport: 'nba', key: 'nba:5', gameId: 5, watch: { sport: 'nba', id: 5 }, data: pre, liveBox: [row(20, 9)], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: now, phase: 'done', preds: { pre, live: l1, half: null, live2: null } });
  for (const m of [11, 10, 9, 8, 7]) { S.cur.game = at(m, 0); safe(() => S.lbTrdWarn(t0, true, S.liveOf(t0, true, pre), pre)); }
  S.cur.preds = { pre, live: l1, half, live2: l2 };
  const ws = []; let pts = 9; for (const [m, sx] of [[4, 0], [3, 0], [2, 0], [1, 0], [0, 30]]) { pts += 1.5; S.cur.liveBox = [row(20 + (4 - m), Math.floor(pts))]; S.cur.game = at(m, sx); ws.push(txt(safe(() => S.lbTrdWarn(t0, true, S.liveOf(t0, true, pre), pre)))); }
  T('R2. the half reading\'s row takes over the card (16.7 → 23.3 at once): no warning calls that jump a climb ("16.7 → 24.7 since this Under 22.5 was shown")', () => [!ws.some(w => /16\.\d|15\.\d/.test(w)), ws]);
  T('R2. …its looks kept under the half reading\'s own key, the pre-game reading\'s left as they were', () => { const kh = [...S.trdMem.keys()].find(k => k.endsWith(`@r${half.at}`)), kp = [...S.trdMem.keys()].find(k => k.endsWith(`@r${pre.at}`)); return [!!kh && !!kp && (S.trdMem.get(kh) || []).every(x => x[1] > 20) && (S.trdMem.get(kp) || []).every(x => x[1] < 20), [...S.trdMem.keys()]]; });
}
{ // R3. a watched line's crossings: their way and count in the id, the ones told read from `alerted` — a reload never drops a new one
  const notes = []; global.GM_notification = o => notes.push(o);
  const store = { settings: { minConf: 70, alerts: true } }, doc = { hidden: true, hasFocus: () => false }, g0 = nbaGame(), r = nbaRec();
  store['watchl:nba:5'] = { at: Date.now(), list: [{ id: 'w1', at: r.at, isProp: false, row: { market: 'Total Points', pick: 'Over 200.5', team: 'game', counts: 'score' }, made: Date.now(), hist: [] }], gone: [] };
  const tab = () => { const S = load(['cur', 'settings', 'wxTick'], store, { doc }); onScreen(S, r, g0); return (sc, n = 6) => { S.cur.game = { ...g0, awayTeamScore: sc[0], homeTeamScore: sc[1] }; for (let i = 0; i < n; i++) safe(() => S.wxTick(clk += 18000)); }; }; let clk = Date.now(); // (1.84.21, R-085: a crossing stands 90 s before it is told — six turns)
  const t1 = tab(); t1([90, 88]); t1([86, 84]);
  const t2 = tab(); t2([86, 84]); t2([94, 92]); // (the tab reloads: its memory empty, `alerted` in storage)
  T('R3. after a reload the line back over your bar is told ("back at your bar" — it was dropped as already sent)', () => [notes.length === 2 && /back at your bar/.test(notes[1].title) && store.alerted && !!store.alerted['wx|nba:5|w1|dn|1'] && !!store.alerted['wx|nba:5|w1|up|2'], [notes.map(x => x.title), Object.keys(store.alerted || {})]]);
  const n3 = notes.length, t3 = tab(); t3([86, 84]); t3([94, 92]);
  T('R3. (guard) another tab of the game seeing the same crossing back over: nothing told twice', () => [notes.length === n3, notes.length - n3]);
  delete global.GM_notification;
}
{ // R4, R5, R7b. the scorer's chip: a goal Real takes back, the one-word scorer markets, no read promised that won't come
  const mkS = (src) => { const S = load(['cur', 'settings', 'sawAppRequest', 'scdSee', 'scdChipHtml'], { settings: { minConf: 60 } }, src ? { src } : {}); S.sawAppRequest('https://web.realapp.com/games', { 'real-device-uuid': 'u' }, 'omit', 'GET'); return S; };
  const gh = { id: 7, sport: 'nhl', status: 'inprogress', period: 2, periodName: '2', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'NJD' }, homeTeam: { key: 'NYR' } };
  const brow = (id, tid, f, l) => ({ id, playerId: id, teamId: tid, statValues: [{ label: 'g', value: 0 }], player: { id, firstName: f, lastName: l, teamId: tid } });
  const pz = { player: 'Mika Zibanejad', team: 'NYR', market: 'Points', pick: 'over', line: '0.5', projection: 0.9, confidence: 66, reason: 'r' };
  const rh = { ...nbaRec(), sport: 'nhl', label: 'NJD @ NYR', names: { a: ['NJD'], h: ['NYR'] }, pred: { ...nbaRec().pred, projected_points: { away: 2.8, home: 3.1 }, player_props: [pz] } };
  const goal = (S, ago = 3000) => { onScreen(S, rh, gh, { liveBox: [brow(1, 2, 'Mika', 'Zibanejad')], boxAt: Date.now() - 40e3 }); safe(() => S.scdSee('nhl:7', Date.now() - 35e3)); S.cur.game = { ...gh, homeTeamScore: 3 }; safe(() => S.scdSee('nhl:7', Date.now() - ago)); };
  const S = mkS(); goal(S); const was = txt(safe(() => S.scdChipHtml(pz, rh)));
  S.cur.game = { ...gh, homeTeamScore: 2 }; safe(() => S.scdSee('nhl:7', Date.now()));
  T('R4. Real takes the goal back (NYR 3 → 2): its chip goes — never "NYR\'s goal just now"', () => [/^⏳ NYR's goal/.test(was) && txt(S.scdChipHtml(pz, rh)) === '', [was, txt(S.scdChipHtml(pz, rh))]]);
  const S7 = mkS(); goal(S7, 10000);
  T('R7b. no box read under way and its time past: the chip promises none — "…credits the scorer a moment later", never "being read again"', () => { const h = txt(S7.scdChipHtml(pz, rh)); return [/^⏳ NYR's goal 1\d s ago — Real's box credits the scorer a moment later$/.test(h), h]; });
  const S8 = mkS(SRC.replace('boxFastRest = 0,', 'boxFastRest = Date.now() + 60000,')); goal(S8);
  T('R7b. …Real didn\'t answer the last read (a minute\'s rest — boxFastRest): no chip, no read to promise', () => [txt(S8.scdChipHtml(pz, rh)) === '', txt(S8.scdChipHtml(pz, rh))]);
  const S5 = mkS(), gs = { ...gh, id: 9, sport: 'soccer', awayTeam: { key: 'CHE' }, homeTeam: { key: 'ARS' }, awayTeamScore: 0, homeTeamScore: 0 };
  const ps = [{ player: 'Bukayo Saka', team: 'ARS', market: 'Anytime Goalscorer', pick: 'yes', line: '0.5', confidence: 60, reason: 'r' }, { player: 'Bukayo Saka', team: 'ARS', market: 'Goalscorer', pick: 'yes', line: '0.5', confidence: 60, reason: 'r' }];
  const rs = { ...nbaRec(), sport: 'soccer', label: 'CHE @ ARS', names: { a: ['CHE'], h: ['ARS'] }, pred: { ...nbaRec().pred, projected_points: { away: 1.1, home: 1.6 }, player_props: ps } };
  onScreen(S5, rs, gs, { liveBox: [brow(7, 2, 'Bukayo', 'Saka')], boxAt: Date.now() - 40e3 }); safe(() => S5.scdSee('soccer:9', Date.now() - 35e3)); S5.cur.game = { ...gs, homeTeamScore: 1 }; safe(() => S5.scdSee('soccer:9', Date.now() - 2000));
  T('R5. soccer\'s one-word scorer markets ("Anytime Goalscorer", "Goalscorer") take the chip', () => { const a = txt(S5.scdChipHtml(ps[0], rs)), b = txt(S5.scdChipHtml(ps[1], rs)); return [/^⏳ ARS's goal/.test(a) && /^⏳ ARS's goal/.test(b), [a, b]]; });
}
{ // R6. the notices' log leaves out the sign the LIVE line shows now
  const S = load(['cur', 'settings', 'stopSee', 'stlHtml', 'stopHtml'], { settings: { minConf: 60 } }), g = nbaGame(); onScreen(S, nbaRec(), g);
  const a0 = Date.now() - 60e3, L = (m, s, note) => ({ ...g, timeRemainingMinutes: m, timeRemainingSeconds: s, liveNote: note });
  S.stopSee(null, L(6, 0, ''), a0, 'store'); S.stopSee(L(6, 0, ''), L(5, 40, 'Under review'), a0 + 20e3, 'store'); S.stopSee(L(5, 40, ''), L(5, 10, 'Full timeout SAC'), a0 + 50e3, 'store'); S.cur.game = L(5, 10, 'Full timeout SAC');
  T('R6. the sign "Timeout · SAC" on the LIVE line, its log "Q4 5:40 Review" — never "… 5:10 Timeout SAC" under it again', () => { const sg = txt(S.stopHtml()), h = txt(S.stlHtml(S.cur.game, 'nba')); return [sg === 'Timeout · SAC' && h === 'Q4 5:40 Review', [sg, h]]; });
}

done();
