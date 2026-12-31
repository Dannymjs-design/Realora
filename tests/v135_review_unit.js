// (the visual review of 1.95.0, its 10: no long dash in the panel's own words: "Live: now", "Final: actual", a comma or a full stop elsewhere)
// 1.35 — the review's findings (four lenses — the end, the colours, the band, the estimate —, every finding checked by a skeptic). One
// check (or a few) per finding; each fails on the build before the fixes. Fixtures are made up but shaped like Real's (NBA IND @ CLE).
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const FILE = path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const clsOf = (h, c) => (String(h).match(new RegExp(`class="${c}(?: (g-[abcdf]))?"`)) || [])[1] || '';
const attr = (h, a) => (String(h).match(new RegExp(` data-${a}="([^"]*)"`)) || [])[1];
const tick = (ms = 30) => new Promise(r => setTimeout(r, ms));
const IND = { id: 1, key: 'IND', name: 'Pacers' }, CLE = { id: 2, key: 'CLE', name: 'Cavaliers' };
const NAMES = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
const Gm = (a, h, per, min, sec, more = {}) => ({ id: 77, sport: 'nba', season: 2026, status: 'inprogress', period: per, periodName: ['', '1st', '2nd', '3rd', '4th'][per] || 'OT', timeRemainingMinutes: min, timeRemainingSeconds: sec,
  awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: IND, homeTeam: CLE, dateTime: new Date(Date.now() - 150 * 60000).toISOString(), ...more });
const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
// a script with a few handles a test needs to reach inside: who runs (curRun), and whether the live check was called
const withHooks = src => {
  const a = 'let curRun = null;\n', b = 'async function liveCheck() {\n';
  if (!src.includes(a) || !src.includes(b)) throw new Error('hook markers not found');
  return src.replace(a, `${a}  const __setRun = r => { curRun = r; if (r && r.mine) r.my = runToken; }; const __lc = [];\n`).replace(b, `${b}    __lc.push(1); return;\n`);
};

(async () => {
  // ── the end, 1: the final's wrap-up never starts a second run (and a second /light) while a run of the game is in flight ──
  { const timers = [];
    const S = load(['endWatch', 'cur', '__setRun', '__lc', 'END_SOON_MS'], { settings: { minConf: 60 } }, { src: withHooks(SRC), setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; } });
    const final = Gm(100, 104, 4, 0, 0, { status: 'closed', isClosed: true, periodName: 'Final' });
    const toFinal = key => { Object.assign(S.cur, { key, watch: { id: +key.split(':')[1], sport: 'nba' }, finalBoxFor: null }); S.cur.game = Gm(100, 104, 4, 0, 30); S.endWatch(); S.cur.game = final; S.endWatch(); };
    timers.length = 0; toFinal('nba:77'); S.__setRun({ key: 'nba:77' });
    const go = timers.find(t => t.ms === S.END_SOON_MS);
    go.fn(); for (let i = 0; i < 4; i++) { const t = timers[timers.length - 1]; if (t.ms === 2400) { timers.pop(); t.fn(); } }
    check('the final seen while a run of this game is in flight (the live check\'s own run(false) still waiting for its /light): the wrap-up waits, then leaves it to that run — no live check, no second run', !!go && S.__lc.length === 0, { lc: S.__lc.length, timers: timers.map(t => t.ms) });
    timers.length = 0; toFinal('nba:78'); S.__setRun({ key: 'nba:99' }); timers.find(t => t.ms === S.END_SOON_MS).fn();
    check('…a run of another game in flight changes nothing: the wrap-up runs the live check', S.__lc.length === 1, S.__lc.length);
    timers.length = 0; toFinal('nba:79'); S.__setRun(null); timers.find(t => t.ms === S.END_SOON_MS).fn();
    check('…nor does no run at all (as 1.35 built it)', S.__lc.length === 2, S.__lc.length); }

  // ── the end, 2: the provisional final only while Real's final box is to come; a failed read tried again, twice more; a suspended game ──
  { const pred = { summary: 's', winner: { team: 'CLE', win_probability: 58 }, projected_points: { away: 110, home: 112 }, period_points: [{ period: 'Q1', away: 27, home: 28 }, { period: 'Q2', away: 28, home: 28 }, { period: 'Q3', away: 27, home: 28 }, { period: 'Q4', away: 28, home: 28 }],
      team_stats: [{ team: 'IND', stat: 'Steals', value: 7 }, { team: 'CLE', stat: 'Steals', value: 8 }, { team: 'IND', stat: 'Rebounds', value: 42 }, { team: 'CLE', stat: 'Rebounds', value: 46 }], market_reads: [], team_picks: [], player_props: [],
      player_projections: [{ player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'PTS', value: 24, low: 16, high: 32 }] }], statOrder: ['PTS'], statLines: [] };
    const fin = Gm(108, 113, 4, 0, 0, { status: 'closed', isClosed: true, periodName: 'Final' });
    const per = [{ label: '1st', awayTeamScore: 25, homeTeamScore: 30 }, { label: '2nd', awayTeamScore: 30, homeTeamScore: 24 }, { label: '3rd', awayTeamScore: 25, homeTeamScore: 24 }, { label: '4th', awayTeamScore: 28, homeTeamScore: 35 }];
    const box = { playerBoxScores: [pl(1, 'Pascal', 'Siakam', { pts: 27, reb: 6 })], gameBoxScore: { periods: per, teamBoxScores: [{ teamId: 1, statValues: sv({ reb: 41, pts: 108 }) }, { teamId: 2, statValues: sv({ reb: 47, pts: 113 }) }] }, stats: { injuries: [] } };
    const R = { light: fin, statsOk: false, gets: [], methods: new Set() };
    const f = async (url, init) => { const p = new URL(url).pathname; R.methods.add(String((init && init.method) || 'GET').toUpperCase()); R.gets.push(p);
      if (p === '/games/77/sport/nba/stats' && !R.statsOk) return { status: 500, ok: false, headers: { get: () => null }, json: async () => ({}) };
      const body = p === '/games/77/sport/nba/light' ? { game: { ...R.light } } : p === '/games/77/sport/nba/stats' ? JSON.parse(JSON.stringify(box)) : /^\/teams\/\d+\/sport\/nba$/.test(p) ? { team: +p.split('/')[2] === 1 ? IND : CLE } : {};
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    const rec = { at: Date.now() - 9000e3, kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: NAMES, bar: 60, fracRaw: 1, start: fin.dateTime, pred };
    const st = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: false, model: 'claude-sonnet-5-5', open: true }, 'pred:nba:77': JSON.parse(JSON.stringify(rec)) };
    const S = load(['run', 'cur', 'view', 'wrappedFetch', 'predHtml', 'projLive', 'normName'], st, { fetch: f, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))), claude: () => ({}) });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    const lastLive = () => Object.assign(S.cur, { livePeriods: per, liveTeamBox: box.gameBoxScore.teamBoxScores.map(x => ({ ...x })), liveBox: box.playerBoxScores.map(x => ({ ...x })), liveInjuries: null, boxAt: Date.now() - 20e3 });
    Object.assign(S.cur, { key: 'nba:77', gameId: 77, sport: 'nba', watch: { id: 77, sport: 'nba' }, game: fin, data: st['pred:nba:77'], phase: 'done', preds: { pre: st['pred:nba:77'], live: null, half: null, live2: null }, finalBox: null, finalBoxFor: null }); lastLive();
    S.view.tab = 'players'; S.view.plOpen.add(`${S.normName('IND')}|${S.normName('Pascal Siakam')}`);
    const h0 = String(S.predHtml());
    check('the final seen, its box still to be read: Real\'s last live box as the final, said so — the player opened says "from Real\'s last live box", the team number Real doesn\'t count "Real\'s last live box"', /from Real's last live box · its final box is read in a moment/.test(h0) && /From Real's last live box \(its final box is read in a moment\):/.test(h0) && /Real&#39;s last live box doesn&#39;t count this/.test(h0) && !/From Real's final box:/.test(h0), txtOf(h0).slice(0, 300));
    const nStats = () => R.gets.filter(p => /\/stats$/.test(p)).length;
    await S.run(false); await tick();
    check('Real\'s final box not read (a 5xx): its read is tried again — at the next live check or wrap-up (cur.finalBoxFor let go), nothing in flight any more', nStats() === 1 && S.cur.finalBoxFor == null && !S.cur.finalBoxWait, { stats: nStats(), for: S.cur.finalBoxFor, wait: S.cur.finalBoxWait });
    check('…meanwhile the tab still shows the last live box as the final (its read is to come)', /its final box is read in a moment/.test(String(S.predHtml())));
    lastLive(); await S.run(false); await tick();
    check('…a second failure: once more', nStats() === 2 && S.cur.finalBoxFor == null, { stats: nStats(), for: S.cur.finalBoxFor });
    lastLive(); await S.run(false); await tick();
    const h3 = String(S.predHtml());
    check('…a third: given up — the read is no longer promised: the tab goes back to the reading\'s own numbers (as 1.34), never "its final box is read in a moment" for good', nStats() === 3 && S.cur.finalBoxFor === 77 && !/Final: actual/.test(h3) && !/read in a moment/.test(h3) && S.projLive(S.cur.data || st['pred:nba:77']) === null, { stats: nStats(), for: S.cur.finalBoxFor });
    lastLive(); await S.run(false); await tick();
    check('…and no more reads of it (twice more a game)', nStats() === 3, nStats());
    S.cur.finalBoxWait = 'nba:77';
    check('the read under way (cur.finalBoxWait): the provisional final again', /its final box is read in a moment/.test(String(S.predHtml())));
    S.cur.finalBoxWait = null; S.cur.finalBox = 'nba:77';
    const h4 = String(S.predHtml());
    check('Real\'s final box in: "From Real\'s final box", "Real\'s final box doesn\'t count this"', /From Real's final box:/.test(h4) && /Real&#39;s final box doesn&#39;t count this/.test(h4) && !/last live box/.test(h4));
    // a suspension, then the game on again: its later end is wrapped up and its final box read
    S.cur.finalBox = null; S.cur.finalBoxFor = null; R.light = Gm(80, 84, 3, 4, 0, { status: 'suspended' });
    await S.run(false); await tick();
    const forSusp = S.cur.finalBoxFor;
    R.light = Gm(80, 84, 3, 4, 0); await S.run(false); await tick();
    check('a game suspended (finalBoxFor taken) and then on again: let go, so its real end is wrapped up and its final box read', forSusp === 77 && S.cur.finalBoxFor == null, { susp: forSusp, after: S.cur.finalBoxFor });
    R.light = fin; R.statsOk = true; const before = nStats(); lastLive(); await S.run(false); await tick();
    S.view.tab = 'players'; S.view.userTab = true; // (settled: the panel opens its Results tab unless you chose one)
        check('…its final then: the final box read, the tab "Final: actual (projected)"', nStats() === before + 1 && S.cur.finalBox === 'nba:77' && /Final: actual \(projected\)<\/div>/.test(String(S.predHtml())), { stats: nStats() - before, fb: S.cur.finalBox });
    check('GET only to Real', [...R.methods].every(m => m === 'GET'), [...R.methods]); }

  // ── the colours ──
  { const S = load(['CSS', 'pjCls', 'trackPick', 'liveNumsHtml', 'fracLeftRaw', 'tlCls', 'cur'], { settings: { minConf: 60 } });
    const css = S.CSS.replace(/\s+/g, ' ');
    const spec = sel => { const s = sel.replace(/::?[a-z-]+(\([^)]*\))?/g, m => (m.startsWith('::') ? ' x' : '')); return [(s.match(/#/g) || []).length, (s.match(/\.[a-z0-9_-]+|\[[^\]]+\]/gi) || []).length, (s.match(/(^|[\s>+~])[a-z]+/gi) || []).length]; };
    const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
    const best = re => Math.max(...[...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter(m => /color:/.test(m[2])).flatMap(m => m[1].split(',').map(x => x.trim())).filter(x => re.test(x)).map(x => spec(x)).map(s => s[0] * 1e4 + s[1] * 100 + s[2]));
    const topRule = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].find(m => /\.risk \.rk2 b\s*$/.test(m[1].trim()) && /color:/.test(m[2]));
    // (1.82.0, the look: green to red is a chance's alone — plan's section 10 —, so the number he is on track for is blue in Top picks and on every card, as its mark on the bar is; still never plain)
    check('Top picks: the projection\'s own colour outranks the bold rule of its box (.risk .rk2 b) — it used to be always plain', !!topRule && /\.best \.rk2\) \.lp \{ ?color:var\(--acc\)|\.best \.rk2\) \.lp\{color:var\(--acc\)/.test(css) && best(/\.best \.rk2\) \.lp$/) > (([a, b, c]) => a * 1e4 + b * 100 + c)(spec('.risk .rk2 b')) && ['a', 'b', 'c', 'd', 'f'].every(g => { const x = best(new RegExp(`(?:^|\\s)\\.lp\\.g-${g}$`)); return x > 0 && x < best(/\.best \.rk2\) \.lp$/); }) /* (each grade's own rule still there — the table reads it — and none of them stronger on a card: one colour, never two) */, best(/\.best \.rk2\) \.lp$/));
    check('pjCls at the buzzer: a room of 0 is the floor (0.25), never 1 — 23 for an Over 23.5 stays red, it doesn\'t flip to orange', S.pjCls(23, 23.5, 'over', 0) === 'g-f' && S.pjCls(23, 23.5, 'over', 0.1) === 'g-f', [S.pjCls(23, 23.5, 'over', 0), S.pjCls(23, 23.5, 'over', 0.1)]);
    check('…a missing room is still 1 (as before)', S.pjCls(23, 23.5, 'over', null) === 'g-d' && S.pjCls(23, 23.5, 'over', undefined) === 'g-d' && S.pjCls(23, 23.5, 'over', '') === 'g-d');
    // a 'remaining' prop read at the start of the 3rd: its time left coloured by its own 24 minutes, as a team's 'remaining' line is
    const S0 = Gm(50, 52, 3, 12, 0), G = Gm(60, 62, 3, 6, 0);
    const rec = { at: Date.now() - 600e3, kind: 'live', sport: 'nba', names: NAMES, label: 'IND @ CLE', frac: +S.fracLeftRaw(S0, 'nba').toFixed(3), fracRaw: +S.fracLeftRaw(S0, 'nba').toFixed(4), live: { away: 50, home: 52, period: '3rd', pnum: 3 },
      pred: { projected_points: { away: 104, home: 110 }, team_picks: [{ market: 'IND Remaining Points', pick: 'Over 50.5', confidence: 64, team: 'IND', counts: 'score' }],
        player_props: [{ player: 'Pascal Siakam', market: 'Remaining Points', line: '9.5', pick: 'over', projection: 12, range_low: 6, range_high: 18, confidence: 64, at0: 14 }] } };
    const box = [pl(1, 'Pascal', 'Siakam', { min: 28, pts: 19 }), pl(2, 'Jarrett', 'Allen', { min: 26, pts: 12 })];
    Object.assign(S.cur, { sport: 'nba', key: 'nba:77', game: G, gameAt: Date.now(), liveBox: box, livePeriods: [{ label: '1st', awayTeamScore: 25, homeTeamScore: 26 }, { label: '2nd', awayTeamScore: 25, homeTeamScore: 26 }, { label: '3rd', awayTeamScore: 10, homeTeamScore: 10 }], liveTeamBox: null, data: rec });
    const sp = S.trackPick(rec.pred.player_props[0], true, rec, G, box), stT = S.trackPick(rec.pred.team_picks[0], false, rec, G, box);
    const hp = String(S.liveNumsHtml(sp.nums));
    check('a "remaining" prop read at the start of the 3rd: its stretch is the 24 minutes left then (1440 s), as the team\'s "remaining" line — its 18 minutes left green, not the whole game\'s yellow', sp.nums && +sp.nums.tot === 1440 && (!stT?.nums || +stT.nums.tot === 1440) && attr(hp, 'o') === '1440' && clsOf(hp, 'lc') === S.tlCls(1080, 1440) && clsOf(hp, 'lc') === 'g-a', { tot: sp.nums && sp.nums.tot, team: stT?.nums?.tot, lc: clsOf(hp, 'lc') });
    const whole = S.trackPick({ ...rec.pred.player_props[0], market: 'Points', line: '22.5', projection: 26, at0: 14 }, true, rec, G, box);
    check('…a whole-game prop keeps the whole game (2880 s)', whole.nums && +whole.nums.tot === 2880, whole.nums && whole.nums.tot); }

  // ── the band ──
  { const S = load(['bandHold', 'bandMem', 'bandOf', 'calmOf', 'tickCalm', 'popHtml', 'bandTxt', 'BAND_BACK', 'sgpTrack', 'bandKey', 'cur'], { settings: { minConf: 60 } });
    const nb = s => ({ kind: 'count', have: 14, more: 9.5, secs: 1500, ticks: true, who: '', spread: { d: 'n', s, f: 0.3 } });
    // tickCalm: the time left it keeps for the band (it was NaN — the release after a clock put back never came)
    S.bandMem.clear();
    const n0 = nb(3); S.bandHold('tk', n0, S.bandOf(n0, 1), 23.5, 1500);
    const ds = { h: '14', m: '9.5', k: 'count', w: '', q: JSON.stringify(n0.spread), s: '1500', t: '1', bk: 'tk', a: '0', z: '40' };
    const el = { dataset: ds, parentElement: { querySelector: () => null }, querySelector: () => null, style: { setProperty() {}, getPropertyValue: () => '' } };
    S.tickCalm(60, { querySelectorAll: () => [el] });
    const m1 = S.bandMem.get('tk');
    check('the ticker keeps a time left for the band, never NaN (since 1.58.1 its READ\'s — 1500 —, not the ticked one: a re-draw at soccer\'s same whole minute must not look like the clock put back)', !!m1 && Number.isFinite(m1.s) && m1.s > 1300 && m1.s <= 1500, m1);
    const wide = nb(6), back = S.bandHold('tk', wide, S.bandOf(wide, 1), 23.5, m1.s + S.BAND_BACK + 60), natural = S.bandOf(wide, 1);
    check('…so a clock put back (more time left than when it was held, past BAND_BACK) lets the band go — a redraw after the ticker ran', back[0] === natural[0] && back[1] === natural[1], { back, natural });
    // the hover card of a gauge that doesn't tick (baseball, no clock): the held band, as the gauge drew it
    S.bandMem.clear();
    const nB = { kind: 'count', have: 3, more: 2.1, secs: null, ticks: false, who: '', line: 4.5, dir: 'over', spread: { d: 'p', l: 2.1, q: 1 } };
    S.bandHold('bb', nB, [4, 6], 5.1, 0); // (held earlier at 4–6)
    const wider = { ...nB, more: 2.4, spread: { d: 'p', l: 2.4, q: 1 } }, drawn = S.bandHold('bb', wider, S.bandOf(wider, 1), 5.4, 0, false), nat2 = S.bandOf(wider, 1);
    const g = { dataset: { h: '3', m: '2.4', k: 'count', w: '', q: JSON.stringify(wider.spread), s: 'null', t: '0', bk: 'bb', l: '4.5', dr: 'over', ln: '4.5', tw: '', ht: 'has 3', lf: '~3.5 innings left' } };
    const memBefore = S.bandMem.get('bb'), card = String(S.popHtml(g, null));
    check('the hover card of a gauge that doesn\'t tick (every baseball line): its Likely is the held band the gauge drew, not the natural one', nat2[1] - nat2[0] > drawn[1] - drawn[0] && card.includes(`${S.bandTxt(wider, drawn)} `) && !card.includes(`${S.bandTxt(wider, nat2)} `), { drawn, nat2, card: txtOf(card).slice(0, 300) });
    check('…a look only: the band memory isn\'t written by the card', S.bandMem.get('bb') === memBefore);
    // the Combos tab's leg to watch: a band key of its own
    const G = Gm(60, 62, 3, 6, 0), rec = { at: Date.now() - 600e3, kind: 'pre', sport: 'nba', names: NAMES, label: 'IND @ CLE', frac: 1, fracRaw: 1,
      pred: { projected_points: { away: 108, home: 114 }, team_picks: [{ market: 'Total Points', pick: 'Over 216.5', confidence: 66, team: 'game', counts: 'score' }, { market: 'CLE Team Total', pick: 'CLE Over 108.5', confidence: 64, team: 'CLE', counts: 'score' }], player_props: [] } };
    Object.assign(S.cur, { sport: 'nba', key: 'nba:77', game: G, gameAt: Date.now(), liveBox: [pl(1, 'Pascal', 'Siakam', { min: 28, pts: 19 })], livePeriods: [{ label: '1st', awayTeamScore: 25, homeTeamScore: 26 }, { label: '2nd', awayTeamScore: 25, homeTeamScore: 26 }, { label: '3rd', awayTeamScore: 10, homeTeamScore: 10 }], data: rec });
    const tr = S.sgpTrack(rec, ['T1', 'T2']), legs = (tr && tr.legs) || [];
    check('the Combos tab: each leg\'s live numbers carry a band key of their own (sgp|…) — the leg to watch\'s likely range only shrinks, as every other live line\'s', legs.length === 2 && legs.every(l => l.st && l.st.nums && /^sgp\|nba:77\|/.test(l.st.nums.bk)) && legs[0].st.nums.bk !== legs[1].st.nums.bk, legs.map(l => l.st && l.st.nums && l.st.nums.bk)); }

  // ── the estimate ──
  { const S = load(['resumeRead', 'pauseRead', 'rtEst', 'tmGo', 'predHtml', 'cur', 'view', '__setRun', 'fgRuns'], { settings: { minConf: 60 } }, { src: withHooks(SRC), setTimeout: () => 0 });
    // Resume: only the part of the pause inside the stage now comes off its time
    const now = Date.now(), r = { key: 'nba:77', paused: true, pausedAt: now - 120000, pausedMs: 0, waiters: [], tm: { start: now - 300000, cur: 'picks', at: { real: [now - 300000, now - 250000], read: [now - 250000, now - 60000], picks: [now - 60000, 0] }, skip: {}, pausedIn: 0 } };
    S.resumeRead(r);
    check('a stage begun during a pause (the Claude call in flight finished; the next one waited): Resume takes off only the 60 s of the pause inside it, not the whole 120 s', Math.abs(r.tm.pausedIn - 60000) < 2000, r.tm.pausedIn);
    const e = S.rtEst(r.tm, 'std', Date.now() + 5000, { v: 1, s: {} });
    check('…so its countdown moves on at once after Resume (picks 18 s usual: 13 s left 5 s later), rather than standing still for a minute', e && e.left < 18000 && e.left > 8000, e);
    const r2 = { key: 'nba:78', paused: true, pausedAt: now - 30000, pausedMs: 0, waiters: [], tm: { start: now - 200000, cur: 'read', at: { read: [now - 100000, 0] }, skip: {}, pausedIn: 0 } };
    S.resumeRead(r2);
    check('…a pause wholly inside the stage comes off whole (as before)', Math.abs(r2.tm.pausedIn - 30000) < 2000, r2.tm.pausedIn);
    // a Refresh waiting for Real's sign-in: no estimate, nothing is being read
    const rec = { at: Date.now() - 600e3, kind: 'pre', sport: 'nba', names: NAMES, label: 'IND @ CLE', frac: 1, fracRaw: 1, pred: { projected_points: { away: 108, home: 114 }, team_picks: [], player_props: [] } };
    const run = { key: 'nba:77', mine: true, tm: { start: now - 3000, cur: 'real', at: { real: [now - 3000, 0] }, skip: {}, pausedIn: 0 }, plan: null, kind: 'pre' };
    Object.assign(S.cur, { sport: 'nba', key: 'nba:77', watch: { id: 77, sport: 'nba' }, game: Gm(0, 0, 1, 12, 0, { status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString() }), data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'busy', step: 'Reading Real', waitSign: true });
    S.view.open = true; S.view.tab = 'team'; S.__setRun(run); S.fgRuns.set('nba:77', { run });
    const hw = String(S.predHtml());
    S.cur.waitSign = false; const hr = String(S.predHtml());
    check('a Refresh waiting for Real\'s sign-in: no "about M:SS left · ready ~…" (nothing is being read); reading again, the countdown is back', !/data-eta/.test(hw) && /data-eta="nba:77"/.test(hr), { wait: /data-eta/.test(hw), read: /data-eta/.test(hr) }); }

  // a standard pre-game reading's retry is said to its stages (so its time isn't kept as a usual one); the request is unchanged
  { const READ = { summary: 's', winner: { team: 'CLE', win_probability: 60, projected_score: 'IND 108 - CLE 114' }, projected_points: { away: 108, home: 114 }, period_points: [], team_stats: [], market_reads: [], player_projections: [], key_factors: [], risks: [], poll_picks: [] };
    const PICKS = { team_picks: [], player_props: [], poll_picks: [] };
    const calls = [];
    const S = load(['askClaude'], { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } },
      { setTimeout: (fn, ms) => setTimeout(fn, ms === 5000 || ms === 20000 ? 2 : Math.min(ms, 3)),
        claude: (body, req) => { calls.push(req.data); return calls.length === 1 ? { __status: 529 } : String(body.system).startsWith('You are a sharp') ? READ : PICKS; } });
    const stages = [], pre = Gm(0, 0, 1, 12, 0, { status: 'scheduled', dateTime: new Date(Date.now() + 60 * 60000).toISOString() });
    const res = await S.askClaude('B', 'L', 'G', false, 'nba', () => {}, [], null, [], null, { deep: false, game: pre, names: NAMES, onStage: (k, x) => stages.push([k, x || null]) });
    check('a standard pre-game reading asked again after a 529: its stage is told (retry 1) — the reading\'s time with the wait in it is never kept as a usual one; the request sent again is the same bytes', !!res && !!res.pred && calls.length === 3 && calls[0] === calls[1] && stages.some(([k, x]) => k === 'read' && x && x.retry === 1), { calls: calls.length, stages: stages.map(([k, x]) => k + (x && x.retry ? `:retry${x.retry}` : '')) }); }

  done();
})().catch(e => { check('the review checks ran to their end', false, String(e && e.stack || e)); done(); });
