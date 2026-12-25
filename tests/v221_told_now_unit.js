// 1.84.39 — two outdated numbers and an old rule Claude was still told. The owner, asked "Can I fix the outdated numbers and the old rule Claude is still told?" (named to
// him: how much totals usually miss by before a game, the likely-range rule for totals he dropped, the spread chance on deep readings), Dec 25 2026: "Fix them".
//   1 SCORING MODEL's "Before tip" typical miss and its middle half (basketball): the width the cards have — NBA ±18.9, WNBA ±17.9, women's college ±16.3, men's ±17.0 as it was;
//   2 PICKS_SYSTEM's TOTALS line: the sentence about the range a total "clears" is out, the rest of the line word for word;
//   3 the check of the winner's chance before a basketball game (tableCheck): the card's own margin width, by the game's own day and how far apart the reading has the two sides;
//   4 and nothing else to Claude moves by a letter: every request of this build against the same build with the three put back (tests/_v1790.js's V18435).
// The widths are written out here on their own (the remaster's figures: tests/hoops_width_unit.js holds where they come from).
//   node tests/v221_told_now_unit.js   (RP_FILE=<another copy>)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path'), Module = require('module');
const NEW = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8'), J = JSON.stringify;
const { V18435T: V18435, V18435S, T_RULE } = require('./_v1790'), OLD = V18435(NEW); // (V18435T: these three alone — the door V18435 puts later parts back too)
// the games and the harness are tests/v1790_payload_unit.js's, read as written up to its own comparison (its clock stands still at 2026-12-02)
const file = path.join(__dirname, 'v1790_payload_unit.js'), full = fs.readFileSync(file, 'utf8'), end = full.indexOf("// ---------- one request against 1.70.12's"), m = new Module(file, module);
m.filename = file; m.paths = module.paths; const put = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`the harness moved: ${a}`); return s.replace(a, () => b); };
m._compile(put(put(full.slice(0, end), 'body: M56(body)', 'body: body'), "winner: { team: 'Homes', win_probability: 64,", "winner: { team: 'Homes', win_probability: ASK.win,").replace("'use strict';", "'use strict'; const ASK = { win: 64 };")
  + '\nmodule.exports = { ASK, requests, stepsRun, heldOf, HELD, mkD, LIVE_G, mkS, settings, load0, check, done };', file);
const { ASK, requests, stepsRun, heldOf, HELD, mkD, LIVE_G, mkS, settings, load0, check, done } = m.exports;
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const HOOPS4 = ['nba', 'wnba', 'ncaaw', 'ncaam'], ALL = [...HOOPS4, 'soccer', 'nhl', 'nfl', 'ncaaf', 'mlb', 'ncaabb'];
const SD = { nba: 21, wnba: 17, ncaaw: 15, ncaam: 17 }, R = { nba: 0.9, wnba: 1.05, ncaaw: 1.085, ncaam: 1 }, SAID = { nba: '18.9', wnba: '17.9', ncaaw: '16.3', ncaam: '17.0' };
const Phi = z => { const f = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI), n = 4000, a = -9; let s = f(a) + f(z); const h = (z - a) / n; for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; };
const names = { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] };
const N3 = ['brief', 'hoopsModel', 'tableCheck', 'marginChance', 'cur', 'PICKS_SYSTEM', 'READING_SYSTEM', 'GRADE_SYSTEM', 'PICKS_SCHEMA', 'READING_SCHEMA', 'GRADE_SCHEMA', 'PICKS_HINT', 'READING_HINT', 'picksSys', 'nckHtml', 'settings', 'learnBlock'];
const worldOf = (src, store = {}) => load0(N3, { settings: { ...settings }, ...store }, { src });
const TIP = /^Before tip: (.*) · typical miss ±(\d+\.\d), so the middle half of outcomes is (\d+)–(\d+)\. (.*)$/m;

// ---- 1 the typical miss before the tip
{ const S = worldOf(NEW), O = worldOf(OLD);
  for (const sp of HOOPS4) T(`1 ${sp}: "Before tip … typical miss ±${SAID[sp]}", its middle half at that width round the same projected final; the line's other words and numbers, the model's own figures and the line in play ("Right now …") as they were`, () => {
    const d = mkD(sp), t = TIP.exec(S.brief(d)), o = TIP.exec(O.brief(mkD(sp))), P = S.hoopsModel(mkD(sp), sp).pre, w = 0.674 * SD[sp] * R[sp], live = s => /^Right now \(.*$/m.exec(s.brief(mkD(sp, { live: true, game: LIVE_G[sp] })))[0];
    return [!!t && !!o && t[2] === SAID[sp] && +t[3] === Math.round(P.final - w) && +t[4] === Math.round(P.final + w) && t[1] === o[1] && t[5] === o[5] && o[2] === SD[sp].toFixed(1) && P.sd === SD[sp] && live(S) === live(O) && live(S).includes('typical miss'), [t && t.slice(2, 5), o && o.slice(2, 5), P.sd, live(S).slice(0, 200)]]; });
  T('1 …with his own record of pre-game readings the two widths blend, its share by its games (12 of the league\'s own beside them): 20 games missing by 24 in the NBA say ±22.2 where the old width said ±22.9; men\'s college is that record\'s own figure either way', () => {
    const got = {}; for (const sp of ['nba', 'ncaam']) { const rec = { games: 20, score: { pre: { n: 20, tot: 20 * 24 * 24, mar: 20 * 169, nt: 0, team: 0 } } }, x = [NEW, OLD].map(src => TIP.exec(worldOf(src, { [`learn:${sp}`]: rec }).brief(mkD(sp)))[2]), by = r => Math.sqrt((20 * 576 + 12 * (SD[sp] * r) ** 2) / 32).toFixed(1); got[sp] = [x, by(R[sp]), by(1)]; }
    return [got.nba[0][0] === got.nba[1] && got.nba[0][1] === got.nba[2] && got.nba[1] === '22.2' && got.nba[2] === '22.9' && got.ncaam[0][0] === got.ncaam[1] && got.ncaam[0][0] === got.ncaam[0][1], got]; }); }

// ---- 2 the rule about the range
{ const S = worldOf(NEW), O = worldOf(OLD), line = t => /^- TOTALS:[^\n]*$/m.exec(t)[0];
  const WANT = "- TOTALS: an over / under on a total — the game's, a side's, a part's, a team number's — is shown only at 85% or more (one in the 70s tends to keep falling). Give every total pick a safer alt_pick at an honest 85–92% on the same side; never raise a total's own confidence to reach it. An earlier total (# KEEP THE EARLIER LINES) is held to the same 85%: under it on its own line now, return it with its same-side alt_pick at an honest 85–92% — the panel shows that safer line in its place.";
  T('2 the picks step\'s TOTALS line: 85%, a safer line at 85–92%, an earlier total to the same 85% — and no range a total must clear', () => [line(S.PICKS_SYSTEM) === WANT, line(S.PICKS_SYSTEM)]);
  T('2 …that one sentence is all that left the prompt: put back at its place, the old prompt, byte for byte', () => [S.PICKS_SYSTEM !== O.PICKS_SYSTEM && V18435S(S.PICKS_SYSTEM) === O.PICKS_SYSTEM && O.PICKS_SYSTEM.split(T_RULE).length === 2 && S.PICKS_SYSTEM.length === O.PICKS_SYSTEM.length - T_RULE.length, [S.PICKS_SYSTEM.length, O.PICKS_SYSTEM.length]]);
  T('2 …no prompt, schema or hint names it elsewhere; the other two prompts, the three schemas and the hints are as they were', () => { const K = N3.filter(k => /_(SYSTEM|SCHEMA|HINT)$/.test(k)), txt = x => (typeof x === 'string' ? x : J(x)), named = K.filter(k => /likely range|9 games in 10|clears? (?:the|its) range/i.test(txt(S[k]))); return [!named.length && K.filter(k => txt(S[k]) !== txt(O[k])).join() === 'PICKS_SYSTEM', named]; });
  T('2 …with ⚙ "Totals need 85%" off the line is the one it was then: a total like any other pick', () => { const f = src => load0(['picksSys'], { settings: { ...settings, totalsHigh: false } }, { src }).picksSys(); return [f(NEW) === f(OLD) && /no bar of its own/.test(f(NEW)), line(f(NEW))]; }); }

// ---- 3 the check of the winner's chance before the game
{ const S = worldOf(NEW), O = worldOf(OLD), rd = (pa, ph, w, team = 'Homes') => ({ projected_points: { away: pa, home: ph }, winner: { team, win_probability: w }, period_points: [], player_projections: [], market_reads: [], team_stats: [] });
  const game = (sp, day) => ({ id: 1, sport: sp, status: 'scheduled', dateTime: day, awayTeamId: 11, homeTeamId: 22 }), says = (X, sp, r, day, o = {}) => { const i = X.tableCheck(r, { sport: sp, names, game: game(sp, day), live: false, ...o }).find(x => x.k === 'winner %'); return i ? +/gives about (\d+)%$/.exec(i.txt)[1] : null; };
  const W = { nba: { w: 14.4 }, wnba: { w: 12.8 }, ncaam: { w: 10.6, c: 115, q: 1.075, d: 12.5 }, ncaaw: { w: 11.4, c: 185, q: 1.175, d: 13 } }, sdOf = (sp, mu, day) => { const x = W[sp], n = (Date.parse(day) - Date.UTC(2026, 10, 3)) / 864e5; return x.c ? Math.sqrt(x.w * x.w + (x.c + x.q * Math.min(20, mu) ** 2) / (1 + n / x.d)) : x.w; };
  const DAYS = ['2026-11-05T00:00:00Z', '2026-12-10T00:00:00Z', '2027-02-20T00:00:00Z'];
  for (const sp of HOOPS4) T(`3 ${sp}: "… gives about N%" is the projected margin over the card's width${W[sp].c ? ', wider early in the season and the further apart the two sides are' : ` (${W[sp].w} points)`}, for any margin, either side ahead`, () => {
    const bad = [], ev = []; let n = 0; for (const day of DAYS) for (const mar of [3, 8, 14, 24]) for (const home of [true, false]) { const r = rd(home ? 70 : 70 + mar, home ? 70 + mar : 70, 50, home ? 'Homes' : 'Aways'), want = Math.round(100 * Phi(mar / sdOf(sp, mar, day))), got = says(S, sp, r, day); if (want - 50 < 13) continue; n++; ev.push(got); if (got !== want) bad.push([day.slice(0, 10), mar, got, want]); }
    return [n >= 12 && !bad.length, bad.length ? bad : ev.join(' ')]; });
  T('3 …8 points in the NBA: about 71%, where it said 75; 14 points in men\'s college on Nov 5: about 76%, where it said 90, and 88 in February', () => { const g = (sp, m1, day, X) => says(X, sp, rd(70, 70 + m1, 50), day), v = [g('nba', 8, DAYS[1], S), g('nba', 8, DAYS[1], O), g('ncaam', 14, DAYS[0], S), g('ncaam', 14, DAYS[0], O), g('ncaam', 14, DAYS[2], S)]; return [J(v) === J([71, 75, 76, 90, 88]), v]; });
  T('3 …the day is the read game\'s own, never the one on screen\'s (a games list)', () => { const r = rd(70, 84, 50); S.cur.game = game('ncaam', DAYS[2]); const a = says(S, 'ncaam', r, DAYS[0]); S.cur.game = null; return [a === 76, a]; });
  T('3 …with his own record its share goes by its games, as the card\'s does before a game: 20 of them missing by 15 make the NBA\'s 14.8 (13.96 with the old width)', () => { const rec = { 'learn:nba': { games: 20, score: { pre: { n: 20, tot: 20 * 441, mar: 20 * 225, nt: 0, team: 0 } } } }, r = rd(100, 112, 50), v = [NEW, OLD].map(src => says(worldOf(src, rec), 'nba', r, DAYS[1])), by = w => Math.round(100 * Phi(12 / Math.sqrt((4500 + 12 * w * w) / 32))); return [v[0] === by(14.4) && v[1] === by(12) && v[0] !== v[1], [v, by(14.4), by(12)]]; });
  T('3 …through this check alone: the same chance asked by the blend and by the raise of a chance below the score is as it was; so is the check in play, past regulation, for a reading without its moment, and in the six other sports', () => {
    const bad = []; let n = 0, met = 0;
    for (const sp of ALL) for (const mar of [0.4, 1.2, 3, 8, 16]) { const base = { nba: 110, wnba: 82, ncaam: 70, ncaaw: 64, soccer: 1, nhl: 2.6, nfl: 20, ncaaf: 24, mlb: 4, ncaabb: 6 }[sp]; n++;
      if (S.marginChance('h', base, base + mar, sp, null) !== O.marginChance('h', base, base + mar, sp, null)) bad.push([sp, mar, 'the blend\'s']);
      const lg = { ...game(sp, DAYS[1]), status: 'inprogress', ...LIVE_G[sp] }, f = (X, r, o) => J(X.tableCheck(r, { sport: sp, names, ...o })), r2 = rd(base, base + mar, 50);
      for (const o of [{ game: lg, live: true }, { game: { ...lg, period: sp === 'ncaam' ? 3 : 5, periodName: 'OT', timeRemainingMinutes: 3, awayTeamScore: base, homeTeamScore: base }, live: true }, { live: true }, ...(HOOPS4.includes(sp) ? [] : [{ game: game(sp, DAYS[1]), live: false }])]) { n++; const a = f(S, r2, o), b = f(O, r2, o); if (a !== b) bad.push([sp, mar, a, b]); if (/gives about/.test(a)) met++; } }
    return [!bad.length && n > 100 && met > 15, bad.length ? bad.slice(0, 3) : `${n} asked, ${met} of them found something`]; }); }

// ---- 4 the requests: this build against the same build with the three put back
(async () => {
  const userOf = b => { const c = b.messages && b.messages[0] && b.messages[0].content; return typeof c === 'string' ? c : J(b.messages); }, sysOf = b => (Array.isArray(b.system) ? b.system.map(x => x.text).join('') : String(b.system || ''));
  const restOf = b => J({ ...b, system: Array.isArray(b.system) ? b.system.map(x => ({ ...x, text: '' })) : '', messages: (b.messages || []).map((x, i) => (i ? x : { ...x, content: '' })) });
  const tot = { n: 0, tip: 0, rule: 0 };
  const same = (sp, X, Y) => { tot.n++; const a = sysOf(X.body), b = sysOf(Y.body), u = userOf(X.body).split('\n'), v = userOf(Y.body).split('\n');
    if (X.k !== Y.k || restOf(X.body) !== restOf(Y.body)) return [X.k, 'its kind, model, room, schema or settings'];
    if (X.k === 'picks' ? a === b || V18435S(a) !== b : a !== b) return [X.k, 'the system prompt']; if (X.k === 'picks') tot.rule++;
    if (u.length !== v.length) return [X.k, 'a line more or less'];
    for (let i = 0; i < u.length; i++) if (u[i] !== v[i]) { const p = TIP.exec(u[i]), q = TIP.exec(v[i]); if (!p || !q || p[1] !== q[1] || p[5] !== q[5] || p[2] !== SAID[sp] || q[2] !== SD[sp].toFixed(1) || sp === 'ncaam') return [X.k, 'a line of the user text', u[i].slice(0, 200), v[i].slice(0, 200)]; tot.tip++; }
    return null; };
  for (const sp of ALL) { const bad = [], n0 = tot.n, t0 = tot.tip; let kinds = [];
    for (const live of [false, true]) for (const deep of [false, true]) { const f = src => requests(src, sp, { live, deep, review: !live && !deep }), X = (await f(NEW)).sink, Y = (await f(OLD)).sink; kinds.push(...X.map(x => x.k)); if (X.length !== Y.length || !X.length) { bad.push([live, deep, X.map(x => x.k), Y.map(x => x.k)]); continue; } X.forEach((x, i) => { const w = same(sp, x, Y[i]); if (w) bad.push([live ? 'in play' : 'before', deep ? 'deep' : 'standard', ...w]); }); }
    if (HELD[sp]) { const f = src => stepsRun(src, sp, { ...heldOf(sp), review: true }), X = (await f(NEW)).sink, Y = (await f(OLD)).sink; if (X.length !== Y.length) bad.push(['held', X.length, Y.length]); else X.forEach((x, i) => { const w = same(sp, x, Y[i]); if (w) bad.push(['held', ...w]); }); }
    const tips = tot.tip - t0; check(`4 ${sp}: ${tot.n - n0} requests (the reading, the check, the picks, the review; before the start and in play, standard and deep${HELD[sp] ? ', an update with its held lines' : ''}): only the picks' sentence${['nba', 'wnba', 'ncaaw'].includes(sp) ? ' and the "Before tip" line\'s own three figures' : ''} differ`, !bad.length && ['reading', 'check', 'picks', 'review'].every(k => kinds.includes(k)) && (['nba', 'wnba', 'ncaaw'].includes(sp) ? tips >= 4 : !tips), bad.length ? bad.slice(0, 3) : `${tips} such lines`); }
  check('4 …and both were met', tot.rule >= 40 && tot.tip >= 12, tot);
  // what follows from 3: whether a deep reading's check step is sent, and the chip under a reading
  const ask = async (src, win, deep) => { ASK.win = win; const sink = [], S = mkS('nba', sink, src, { settings: { ...settings } }, false); await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); const d = mkD('nba'); let r = null; try { r = await S.askClaude(S.brief(d), 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, { ...(deep ? { deep: true } : {}), where: () => null, game: d.game, names }); } finally { ASK.win = 64; } return { k: sink.map(x => x.k).join(), said: (/gives about (\d+)%/.exec(sink.filter(x => x.k === 'check').map(x => userOf(x.body)).join('\n')) || [])[1], found: r.checks.found, pp: r.pred.projected_points }; };
  // (110-114, no blend: phi(4 / 12) = 63%, phi(4 / 14.4) = 61%)
  const a = await ask(NEW, 51, true), b = await ask(OLD, 51, true), c = await ask(NEW, 72, true), e = await ask(OLD, 72, true), g = await ask(NEW, 72, false), h = await ask(OLD, 72, false);
  check('4 a deep NBA reading with its winner 4 ahead: at 51% the old width sent a check ("gives about 63%"), the card\'s sends none (61%)', b.k === 'reading,check,picks' && b.said === '63' && a.k === 'reading,picks' && !a.found.length, [a, b]);
  check('4 …at 72% the card\'s width sends one ("gives about 61%"), the old one didn\'t', c.k === 'reading,check,picks' && c.said === '61' && e.k === 'reading,picks' && !e.found.length, [c, e]);
  const chip = (src, r) => worldOf(src).nckHtml({ sport: 'nba', checks: { found: r.found, left: [], kinds: r.found } });
  check('4 …and a standard reading\'s chip goes by the same: "✓ numbers agree" then, the winner\'s chance named now — no request more either way', /numbers agree/.test(chip(OLD, h)) && /the winner's chance didn't fit the margin/.test(chip(NEW, g)) && g.k === 'reading,picks' && h.k === g.k, [g, h]);
  done();
})().catch(e => { check('the file ran to its end', false, String(e && e.stack || e).slice(0, 600)); done(); });
