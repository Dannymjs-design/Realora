// 1.68.0 (c) — the games list followed through the night (the hand-over's ideas 5–11). One section a feature:
//   §1 Legs in danger: the strip on top in play (the furthest fallen first, ⚠ at 20+, its game's name opens it), the leg's own ⚠, the combo
//      card's "Pulling its now down most", the list's alert for a leg 20+ down (once a leg, ⚙ Desktop alerts only)
//   §2 a game's legs under its row — "7 legs · 7 open 97 · 68 · 66% …" —, unfolded by a tap, kept through a redraw
//   §3 Combos from here: the likeliest 2 and 3 legs of the legs still open at their chances now, a same-game pair at its joint as read moved
//      by its legs' now — the pairs worked out off the draw, from the simulations already made (never one made for it)
//   §4 the night board: a list of 8+ games once a game of it has begun — one line a game with its legs as dots, the intro folded once shown,
//      the best picks and the combos behind one fold; "Full view" holds; before the night, the full view (as 1.67.0)
//   §5 ★ a whole combo, or every open leg of the list, in one tap — the ★ marks of 1.58 (mine:{sport}:{id}), inside .nolog, a second tap
//      takes them off (never one counted in your record)
//   §6 a coin flip's lean at the final: "lean ✓" / "lean ✗"
//   §7 an NHL final the shoot-out decided: "Final · BOS 4-3 TOR (shoot-out)"
// The readings are the 1.32 fixtures, built as readingSteps builds them; Real is never asked (fetch fails loudly if called).
//   node tests/v168c_unit.js      (RP_FILE=<another copy of the script> runs it against that copy — the base fails its checks)
'use strict';
process.env.TZ = 'America/New_York';
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const deep = x => JSON.parse(JSON.stringify(x));
const T = 60, HR = 3600e3, MIN = 60000;
const has = (S, n) => { try { return S && !S.err && S[n] !== undefined; } catch { return false; } };
const tryV = (f, d = null) => { try { return f(); } catch (e) { return d === 'err' ? String(e && e.stack || e) : d; } };
const NEW = ['mxDangerHtml', 'mxDzOf', 'mxDragHtml', 'mxDangerAlerts', 'mxLgHtml', 'mxLgTxt', 'mxHereOf', 'mxHereHtml', 'mxHpMemo', 'mxBoardOn', 'mxStarSet', 'mxStarHtml', 'mxFlipEnd', 'mxSoTxt', 'MX_IV_MS', 'MX_BOARD_N'];
const NAMES = ['cur', 'view', 'settings', 'BGQ', 'multiHtml', 'multiBuilt', 'multiGames', 'multiPut', 'multiGet', 'multiLegs', 'multiTop', 'multiCardHtml', 'multiLegHtml', 'onClick', 'multiLegLive',
  'multiComboLive', 'fracLeftRaw', 'goalCurve', 'bglSnap', 'multiSims', 'multiSim', 'multiSimKey', 'sgpCombo', 'sgpBuild', 'sgpLines', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'liveOf', 'mxMine',
  'mxLegsOf', 'mbKeyOf', ...NEW.map(n => `~${n}`)];
const L0 = (store = {}, opts = {}) => { // (a name the copy doesn't have is left out — the base loads, and fails the checks that need it)
  let names = NAMES.slice();
  for (let i = 0; i < 40; i++) { try { const S = load(names, store, { file: FILE, ...opts }), bad = names.filter(n => /^~/.test(n) && (() => { try { void S[n.slice(1)]; return false; } catch { return true; } })()); if (!bad.length) return S; names = names.filter(n => !bad.includes(n)); continue; } catch (e) { const m = /ReferenceError: (\w+) is not defined/.exec(String(e && e.stack || e)); if (!m) return { err: String(e) }; names = names.filter(n => n.replace(/^~/, '') !== m[1]); } }
  return { err: 'too many names missing' };
};
const click = (S, act, data = {}, aria = null) => tryV(() => S.onClick({ target: { closest: () => ({ dataset: { act, ...data }, getAttribute: k => (k === 'aria-expanded' ? aria : null) }) } }), 'err');
const settingsOf = (x = {}) => ({ minConf: T, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: false, together: false, deep: false, open: true, pinned: true, totalsHigh: false, ...x });
let fetched = 0; const fetchNo = () => { fetched++; throw new Error('Real asked'); };

// ── the readings: nba (BOS @ DAL — a coin flip leaning BOS), nhl (BOS @ TOR), soccer (FUL @ TOT) ───────────────────────────────────
const S0 = L0({ settings: settingsOf({ learn: true }) });
const FXM = S0.err ? null : require('./_sgp_fx')(S0, T);
const READ = {};
if (FXM) for (const sport of ['nba', 'nhl', 'soccer']) { const m = FXM.moment(FXM.FX[sport]()), b = FXM.build(S0, m, { at: 1700000000000 + Object.keys(READ).length }); READ[sport] = { ...deep(b.saved), sport, kind: 'pre', bar: T, auto: 'pick' }; }
const IDS = { nba: 7, nhl: 101, soccer: 102 };
const NOW = Date.now();
const gOf = (sp, start) => ({ key: `${sp}:${IDS[sp]}`, sport: sp, id: IDS[sp], label: READ[sp] ? READ[sp].label : `${sp} game`, start });
const storeOf = (x = {}) => { const st = { settings: settingsOf(x.settings), ...(x.st || {}) }; for (const sp of x.read || ['nba', 'nhl', 'soccer']) if (READ[sp]) st[`pred:${sp}:${IDS[sp]}`] = { ...deep(READ[sp]), ...((x.recs || {})[sp] || {}) }; return st; };
// the night: BOS trails DAL 70-88 with 6:00 left in the 3rd (the game on screen); BOS trails TOR 1-3 with 8:00 left in the 3rd (the background's read); FUL @ TOT later
const nbaGame = (a = 70, h = 88, o = {}) => ({ id: 7, sport: 'nba', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS' }, homeTeam: { key: 'DAL' }, seasonType: 'regular', awayTeamScore: a, homeTeamScore: h, ...o });
const nhlGame = (o = {}) => ({ id: 101, sport: 'nhl', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeamScore: 1, homeTeamScore: 3, seasonType: 'regular', ...o });
function night(S, o = {}) {
  const m = FXM.moment(FXM.FX.nba(), null, { game: () => ({ game: nbaGame(o.a, o.h), per: [] }) });
  FXM.lend(S, m);
  Object.assign(S.cur, { key: 'nba:7', sport: 'nba', preds: { pre: S.store['pred:nba:7'] }, data: S.store['pred:nba:7'] });
  if (o.nhl !== false) S.bglSnap.set('nhl:101', { at: Date.now(), game: nhlGame(), stats: null, statsAt: 0 });
}
const mkList = (S, id, games, extra = {}) => tryV(() => S.multiPut({ id, made: NOW - 1000, games, ...extra }));
const night3 = (extra = {}) => [gOf('nba', NOW - HR), gOf('nhl', NOW - HR), gOf('soccer', NOW + 3 * HR)];

(async () => {
  check('loads the script and builds the three readings', !S0.err && Object.keys(READ).length === 3, S0.err);

  // ── §1 Legs in danger ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st, { fetch: fetchNo }); mkList(S, 'mD', night3()); night(S);
    Object.assign(S.view, { open: true, multi: 'mD' });
    const h = tryV(() => S.multiHtml(), ''), t = strip(h);
    const strp = (t.match(/Legs in danger .*?(?= Each game is read in full)/) || [''])[0];
    check('§1 on top of a list in play: "Legs in danger · 2 open legs under 60% now or 15+ points down" — before the intro, under the name', /^Legs in danger · 2 open legs under 60% now or 15\+ points down/.test(strp) && t.indexOf('Legs in danger') < t.indexOf('Each game is read in full'), strp.slice(0, 200));
    check('…each with its game, the leg, where it stands and the time left, and its chance as read → now: "⚠ BOS @ DAL · Moneyline BOS · BOS down 18 with ~18 min left · 68% → 2%"', /⚠ BOS @ DAL · Moneyline BOS · BOS down 18 with ~\d+ min left · 68% → \d+%/.test(strp) && /⚠ BOS @ TOR · Puck Line BOS \+1\.5 · BOS down 2 with ~8 min left · 72% → \d+%/.test(strp), strp);
    const falls = [...strp.matchAll(/(\d+)% → (\d+)%/g)].map(x => +x[1] - +x[2]);
    check('…the furthest fallen first', falls.length === 2 && falls[0] >= falls[1], falls);
    check('…a leg still at the bar and under 15 points down is not in it ("Total Points Over 218.5", 70% → 97%)', !/Total Points Over 218\.5/.test(strp) && /Total Points Over 218\.5/.test(t), strp.length);
    check('…its game\'s name opens the game (multiGo, its key)', /<b>Legs in danger<\/b>[^]*?data-act="multiGo" data-k="nba:7"[^>]*>BOS @ DAL<\/button>/.test(h), (h.match(/Legs in danger[^]{0,400}/) || [''])[0]);
    click(S, 'multiGo', { k: 'nba:7' });
    check('…tapped: the list is left for the game, "‹ 🎯" brings it back (view.mlBack)', S.view.multi === null && S.view.mlBack === 'mD', { multi: S.view.multi, back: S.view.mlBack });
    S.view.multi = 'mD'; S.view.mlBack = null;
    const legs = tryV(() => S.multiLegs(st['pred:nba:7'], 0, T), []), ml = legs.find(l => l.t.market === 'Moneyline');
    const row = ml ? strip(tryV(() => S.multiLegHtml(ml, S.multiGames(S.multiGet('mD')), 0), '')) : '';
    check('…the leg\'s own row carries the ⚠ once it is 20+ points under its chance as read: "68% 2% now ⚠"', /68% \d+% now ⚠/.test(row), row);
    // the combo card: its leg pulling its now down most
    const games = tryV(() => S.multiGames(S.multiGet('mD')), []), soc = tryV(() => S.multiLegs(st['pred:soccer:102'], 2, T), [])[0];
    const x = ml && soc ? { size: 2, c: Math.round(ml.c * soc.c / 100), p: ml.c * soc.c / 1e4, legs: [ml, soc], parts: [{ n: 1, p: ml.c / 100 }, { n: 1, p: soc.c / 100 }], games: 2, pairs: 0, under: false } : null;
    const card = x ? strip(tryV(() => S.multiCardHtml(x, games, 0, 'mD'), '')) : '';
    check('…a combo card names the leg that pulls its now down most: "⚠ Pulling its now down most: BOS @ DAL · Moneyline BOS — 68% → 2% · BOS down 18 …"', /⚠ Pulling its now down most: BOS @ DAL · Moneyline BOS — 68% → \d+% · BOS down 18/.test(card), card);
    // before the night: no strip
    const st2 = storeOf(), S2 = L0(st2, { fetch: fetchNo }); mkList(S2, 'mP', [gOf('nba', NOW + HR), gOf('nhl', NOW + 2 * HR)]); Object.assign(S2.view, { open: true, multi: 'mP' });
    check('…no game on: no strip', !/Legs in danger/.test(tryV(() => S2.multiHtml(), '')));
    // the list's desktop alert: a leg 20+ under its chance as read, once a leg
    const sent = []; global.GM_notification = o => { sent.push(o); };
    try {
      const st3 = storeOf({ settings: { alerts: true } }), S3 = L0(st3, { fetch: fetchNo, doc: { hidden: true, title: '' } }); mkList(S3, 'mA', night3(), { name: 'Tonight' }); night(S3);
      const s3 = S3.multiGet('mA'), g3 = S3.multiGames(s3), B = S3.multiBuilt(s3, g3, T), L = S3.mxLegsOf(S3.multiTop(B.singles), B.combos, g3);
      const n1 = has(S3, 'mxDangerAlerts') ? S3.mxDangerAlerts(s3, g3, L) : -1, n2 = has(S3, 'mxDangerAlerts') ? S3.mxDangerAlerts(s3, g3, L) : -1;
      const texts = sent.map(o => `${o.title} | ${o.text}`);
      check('…⚙ Desktop alerts on, Real\'s tab behind: a leg 20+ under its chance as read is an alert — "a leg falling | BOS @ DAL: Moneyline BOS — 68% → 2% now (BOS down 18 …) (Tonight)" —, once a leg', n1 === 2 && n2 === 0 && texts.some(t0 => /^Real Predictor — a leg falling \| BOS @ DAL: Moneyline BOS — 68% → \d+% now \(BOS down 18 with ~\d+ min left\) \(Tonight\)$/.test(t0)) && texts.every(t0 => !/odds|price|\$/.test(t0)), texts);
      const S4 = L0(storeOf(), { fetch: fetchNo, doc: { hidden: true, title: '' } }); mkList(S4, 'mA', night3()); night(S4);
      const s4 = S4.multiGet('mA'), g4 = S4.multiGames(s4), B4 = S4.multiBuilt(s4, g4, T);
      const k0 = sent.length; tryV(() => S4.mxDangerAlerts(s4, g4, S4.mxLegsOf(S4.multiTop(B4.singles), B4.combos, g4)));
      check('…⚙ Desktop alerts off (the default): none', has(S4, 'mxDangerAlerts') && sent.length === k0, sent.length - k0);
    } finally { delete global.GM_notification; }
    check('§1 nothing asked of Real for any of it', fetched === 0, fetched);
  }

  // ── §2 a game's legs under its row ─────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st, { fetch: fetchNo }); mkList(S, 'mG', night3()); night(S);
    Object.assign(S.view, { open: true, multi: 'mG' });
    const s = S.multiGet('mG'), games = tryV(() => S.multiGames(s), []), nL = tryV(() => S.multiBuilt(s, games, T).singles.filter(l => l.gi === 0).length, 0);
    const h = tryV(() => S.multiHtml(), ''), t = strip(h);
    const sm = (t.match(/BOS @ DAL NBA · LIVE[^]*?▸ (\d+ legs · [^▸]*?)(?= FUL @ TOT| BOS @ TOR)/) || [])[1] || '';
    check(`§2 under each read row its legs at the list's bar, how they stand — "▸ ${nL} legs · ${nL} open 97 · 68 · 66% … ⚠" (open: their chance now)`, nL > 0 && new RegExp(`^${nL} legs · ${nL} open \\d+ · \\d+ · \\d+% …`).test(sm) && /⚠/.test(sm), sm);
    check('…a button that unfolds them (multiLg, the game\'s key), folded at first', /data-act="multiLg" data-k="nba:7" aria-expanded="false"/.test(h));
    click(S, 'multiLg', { k: 'nba:7' });
    const h2 = tryV(() => S.multiHtml(), ''), rows = (h2.match(/<div class="mxlg">([^]*?)<\/div><\/div><\/div><\/div>/) || [''])[0];
    check(`…tapped: the game's ${nL} legs, each as a leg's row (its chance, its now)`, S.view.mlLg instanceof Set && S.view.mlLg.has('mG|nba:7') && /aria-expanded="true"/.test(h2) && (strip(rows).match(/ now/g) || []).length >= 2 && /Moneyline BOS/.test(strip(rows)), strip(rows).slice(0, 300));
    const h3 = tryV(() => S.multiHtml(), '');
    check('…kept through a redraw (view, this tab)', /data-act="multiLg" data-k="nba:7" aria-expanded="true"/.test(h3) && /class="mxlg"/.test(h3));
    click(S, 'multiLg', { k: 'nba:7' });
    check('…tapped again: folded', !/class="mxlg"/.test(tryV(() => S.multiHtml(), '')));
    // a settled game: its legs ✓ / ✗
    const legs = S.multiLegs(st['pred:nhl:101'], 1, T);
    st['pred:nhl:101'].settled = { at: Date.now(), final: { away: 1, home: 3 }, picks: legs.map((l, i) => ({ ref: l.ref, done: i === 0 ? 'won' : 'lost' })) };
    S.bglSnap.delete('nhl:101'); S.view.multiRes = { id: 'mG', open: true }; // (a finished game's row folds under "▸ 1 result" while the others are on)
    const t4 = strip(tryV(() => S.multiHtml(), '')), s4 = (t4.match(/▸ (\d+ legs · 1 ✓ · \d+ ✗)/) || [])[1] || '';
    check(`…a game over: "▸ ${legs.length} legs · 1 ✓ · ${legs.length - 1} ✗"`, s4 === `${legs.length} legs · 1 ✓ · ${legs.length - 1} ✗`, s4 || t4.slice(0, 300));
  }

  // ── §3 Combos from here ────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st, { fetch: fetchNo }); mkList(S, 'mH', night3()); night(S);
    Object.assign(S.view, { open: true, multi: 'mH' });
    const h = tryV(() => S.multiHtml(), ''), t = strip(h), sims = S.multiSims ? S.multiSims.size : -1;
    const sec = (t.match(/Combos from here — [^]*?(?= Longest at| Under your bar| No combo)/) || [''])[0];
    check('§3 beside "These combos so far": "Combos from here — the legs still open, at their chances now …", a 2-leg and a 3-leg one', /Combos from here — the legs still open, at their chances now/.test(sec) && /2 legs from here · now \d+%/.test(sec) && /3 legs from here · now \d+%/.test(sec) && t.indexOf('Combos across the games') < t.indexOf('Combos from here'), sec.slice(0, 300));
    const s = S.multiGet('mH'), games = S.multiGames(s), B = S.multiBuilt(s, games, T), C = has(S, 'mxHereOf') ? tryV(() => S.mxHereOf(s, games, B.singles, new Set(), T), []) : [];
    // the 2-leg: each game's best open leg at its chance now, the two best games
    const nowOf = l => { const v = S.multiLegLive(l, games); return v && Number.isFinite(v.pct) ? v.pct : Math.round(l.c); };
    const best = [0, 1, 2].map(gi => B.singles.filter(l => l.gi === gi).filter(l => !(S.multiLegLive(l, games) || {}).done).map(nowOf).filter(p => p >= T && p < 95).sort((a, b) => b - a)[0] || 0).sort((a, b) => b - a);
    const c2 = C.find(x => x.size === 2);
    check(`§3 …the 2-leg one: the two games' likeliest open legs at their chances now, multiplied (${best[0]}% × ${best[1]}% = ${Math.round(best[0] * best[1] / 100)}%) — no leg the score has settled, none at 95%+ now`, !!c2 && c2.games === 2 && Math.abs(c2.c - Math.round(best[0] * best[1] / 100)) <= 1 && c2.legs.every(l => !S.multiLegLive(l, games)?.done), { c2: c2 && c2.c, best });
    const c3 = C.find(x => x.size === 3), pr = c3 && c3.pairs ? c3.legs.filter((l, i, a) => a.filter(y => y.gi === l.gi).length === 2) : [];
    let joint = null; if (pr.length === 2) { const sim = S.multiSims.get(S.multiSimKey(games[pr[0].gi].rec)); joint = sim ? tryV(() => S.sgpCombo(sim, [pr[0].ref, pr[1].ref]).p) : null; }
    const want3 = joint != null ? (() => { const a = nowOf(pr[0]) / 100, b = nowOf(pr[1]) / 100, rd = (pr[0].c / 100) * (pr[1].c / 100), pq = Math.min(joint * (a * b) / rd, a, b), o = c3.legs.find(l => !pr.includes(l)); return Math.round(pq * nowOf(o)); })() : null;
    check(`§3 …the 3-leg one holds a same-game pair priced at its joint as read moved by its legs' now (multiComboLive's rule) — ${want3}%`, !!c3 && c3.pairs === 1 && want3 != null && Math.abs(c3.c - want3) <= 1 && /two legs of one game — counted together, at their joint as read moved by their chances now/.test(sec), { c3: c3 && c3.c, want3 });
    check('…from the simulations the list\'s combos were made with: none made for it', S.multiSims.size === sims, { before: sims, after: S.multiSims.size });
    // off the draw: a timer — the pairs not worked out yet are asked for, the draw goes on without them, the list drawn again once they are
    {
      const timers = [], st2 = storeOf(), S2 = L0(st2, { fetch: fetchNo, setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; } }); mkList(S2, 'mH', night3()); night(S2);
      Object.assign(S2.view, { open: true, multi: 'mH' });
      const s2 = S2.multiGet('mH'), g2 = S2.multiGames(s2); tryV(() => S2.multiBuilt(s2, g2, T)); // (the list's combos made: its simulations there)
      const before = S2.mxHpMemo ? S2.mxHpMemo.size : -1, h1 = strip(tryV(() => S2.multiHtml(), '')), q = timers.filter(x => x && x.fn && x.fn.name === 'mxHpRun').length;
      for (const x of timers) if (x && x.fn && x.fn.name === 'mxHpRun') { x.fn(); } // (a slice that runs out of time asks for another turn — run too: for…of sees it)
      const qa = timers.filter(x => x && x.fn && x.fn.name === 'mxHpRun').length, after = S2.mxHpMemo ? S2.mxHpMemo.size : -1, h2 = strip(tryV(() => S2.multiHtml(), '')), q2 = timers.filter(x => x && x.fn && x.fn.name === 'mxHpRun').length - qa;
      check(`§3 …the pairs worked out off the draw (a 0 ms turn — ${after} of them), then drawn: the 3-leg one with its pair; the next draw asks for none`, before === 0 && q === 1 && after > 0 && /3 legs from here · now \d+%[^]*?two legs of one game/.test(h2) && q2 === 0, { before, q, after, q2, h1: (h1.match(/3 legs from here[^]{0,80}/) || [''])[0] });
    }
    // before the night: none
    const st3 = storeOf(), S3 = L0(st3, { fetch: fetchNo }); mkList(S3, 'mP', [gOf('nba', NOW + HR), gOf('nhl', NOW + 2 * HR), gOf('soccer', NOW + 3 * HR)]); Object.assign(S3.view, { open: true, multi: 'mP' });
    check('…no game begun: no "Combos from here" (the combos are the same thing)', !/Combos from here/.test(strip(tryV(() => S3.multiHtml(), ''))));
  }

  // ── §4 the night board ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const build9 = (st, S, n = 9) => { const games = []; for (let i = 0; i < n; i++) { const sp = ['nba', 'nhl', 'soccer'][i % 3], m = FXM.moment(FXM.FX[sp]()), b = FXM.build(S, m, { at: 1700000100000 + i }); const rec = { ...deep(b.saved), sport: sp, kind: 'pre', bar: T, label: `${b.saved.label} ${i}` }; st[`pred:${sp}:${900 + i}`] = rec; games.push({ key: `${sp}:${900 + i}`, sport: sp, id: 900 + i, label: rec.label, start: NOW - HR + i * MIN }); } return games; };
    const st = storeOf({ read: [] }), S = L0(st, { fetch: fetchNo }), games = FXM ? build9(st, S) : [];
    mkList(S, 'mB', games); st.bgLive = { [games[0].key]: { st: 'live', at: Date.now(), sc: [50, 48], pn: '3rd' }, [games[1].key]: { st: 'final', at: Date.now(), sc: [2, 3], pn: 'Final', fin: true } };
    Object.assign(S.view, { open: true, multi: 'mB' });
    const h = tryV(() => S.multiHtml(), ''), t = strip(h);
    check('§4 a list of 9 games once one has begun is the night board: one line a game — its name, where it is, its legs as dots (a tap unfolds them)', /data-act="multiBoard" data-k="1" aria-pressed="true"/.test(h) && /BOS @ DAL 0<\/button><\/b><span class="dim">NBA · <b>LIVE<\/b> · BOS 50-48 DAL/.test(h.replace(/<button class="lnk" data-act="multiGo"[^>]*>/g, '<button>')) && (h.match(/data-act="multiLg"/g) || []).length >= 8 && !/coin flip · leans/.test(t), t.slice(0, 500));
    const dots = (h.match(/data-act="multiLg" data-k="nba:900"[^>]*>([^]*?)<\/button>/) || [])[1] || '';
    check('…its legs as dots: "68 · 66 · 64 …" — each open leg\'s chance in its grade\'s colour', /^<span class="g-[a-f]">\d+<\/span>( <span class="dim">·<\/span> <span class="g-[a-f]">\d+<\/span>)+/.test(dots), strip(dots));
    check('…the intro shown on its first view, and that view kept on the list (iv)', /Each game is read in full/.test(t) && +(S.multiGet('mB') || {}).iv > 0, (S.multiGet('mB') || {}).iv);
    check('…the best picks and the combos behind one fold, folded: "▸ Best picks and combos · N best picks, N combos" — none of them drawn', /▸ Best picks and combos · \d+ best picks?, \d+ combos?/.test(t) && !/Best team picks across the games/.test(t) && !/Combos across the games/.test(t), (t.match(/Best picks and combos[^]{0,60}/) || [''])[0]);
    click(S, 'multiFold');
    const h2 = strip(tryV(() => S.multiHtml(), ''));
    check('…tapped: unfolded — the best picks and the combos as in the full view', /▾ Best picks and combos/.test(h2) && /Best team picks across the games/.test(h2) && /Combos across the games/.test(h2));
    const s0 = S.multiGet('mB'); s0.iv = Date.now() - S.MX_IV_MS - 1000; tryV(() => S.multiPut(s0));
    const h3 = strip(tryV(() => S.multiHtml(), ''));
    check('…the intro once it has been shown (its first view past): folded — "▸ How this list reads"', /▸ How this list reads/.test(h3) && !/Each game is read in full/.test(h3), (h3.match(/How this list reads[^]{0,40}/) || [''])[0]);
    click(S, 'multiIntro', {}, 'false');
    check('…tapped: the intro again', /Each game is read in full/.test(strip(tryV(() => S.multiHtml(), ''))));
    click(S, 'multiBoard', { k: '0' });
    const h4 = tryV(() => S.multiHtml(), '');
    check('…"Full view": every row as before (its winner row, its legs\' summary), held for the list', /coin flip · leans/.test(strip(h4)) && /data-act="multiBoard" data-k="0" aria-pressed="true"/.test(h4) && /Best team picks across the games/.test(strip(h4)) && !/Best picks and combos/.test(strip(h4)), strip(h4).slice(0, 200));
    // before the night: the full view, as 1.67.0 drew it (its combos where they were)
    const stP = storeOf({ read: [] }), SP = L0(stP, { fetch: fetchNo }), gP = FXM ? build9(stP, SP).map(g => ({ ...g, start: NOW + 3 * HR })) : []; mkList(SP, 'mP', gP); Object.assign(SP.view, { open: true, multi: 'mP' });
    const hP = tryV(() => SP.multiHtml(), '');
    check('…before any of its games begins: the full view (the combos to choose from), "Night board" one tap away', /Combos across the games/.test(strip(hP)) && /data-act="multiBoard" data-k="0" aria-pressed="true"/.test(hP) && !/Best picks and combos/.test(strip(hP)));
    const st3 = storeOf(), S3 = L0(st3, { fetch: fetchNo }); mkList(S3, 'm3', night3()); night(S3); Object.assign(S3.view, { open: true, multi: 'm3' });
    check('…a list of 3: no board, no chips for it', !/data-act="multiBoard"/.test(tryV(() => S3.multiHtml(), '')));
  }

  // ── §5 ★ a whole combo, or every open leg ──────────────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st, { fetch: fetchNo }); mkList(S, 'mS', night3()); night(S);
    Object.assign(S.view, { open: true, multi: 'mS' });
    const h = tryV(() => S.multiHtml(), '');
    const btn = (h.match(/<span class="nolog"><button class="lnk" data-act="multiStar" data-k="([^"]+)"[^>]*>☆ Mark these (\d) legs<\/button><\/span>/) || []);
    check('§5 a combo card has "☆ Mark these N legs" beside "Copy legs" — inside .nolog', !!btn[1] && /Copy legs<\/button><span class="nolog"><button class="lnk" data-act="multiStar"/.test(h), btn[0] || '');
    const sig = btn[1] ? btn[1].replace(/&#39;/g, "'") : '', keys = [...new Set(sig.split(',').map(p => p.slice(0, p.lastIndexOf('/'))))];
    click(S, 'multiStar', { k: sig });
    const marks = keys.flatMap(k => ((st[`mine:${k}`] || {}).l || []).map(e => ({ k, ...e })));
    check(`…tapped: each of its ${btn[2]} legs one of your bets — the ★ mark a card's ☆ makes (its reading, its ref, its row, its words, its chance, its bet; in play its chance now, the score and the moment)`, marks.length === +btn[2] && marks.every(e => +e.r > 0 && e.ref && e.t && e.x && Number.isFinite(+e.c) && Array.isArray(e.b) && +e.at > 0) && marks.filter(e => e.k === 'nba:7').every(e => Number.isFinite(e.cn) && e.sc === '70-88' && /3rd/.test(e.gm)) && keys.every(k => st[`mine:${k}`].rs && Object.keys(st[`mine:${k}`].rs).length >= 1), marks.map(e => [e.k, e.ref, e.cn, e.sc, e.gm]));
    const h2 = tryV(() => S.multiHtml(), '');
    check('…the card says so — "★ these N legs marked" — and each leg\'s row wears its ★ (.nolog)', !!btn[1] && new RegExp(`data-act="multiStar" data-k="${String(btn[1] || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>★ these ${btn[2]} legs marked`).test(h2) && (h2.match(/<span class="mbs nolog"/g) || []).length >= +btn[2], (h2.match(/★ these \d legs marked/) || [''])[0]);
    // a mark already counted in your record stays when the marks are taken off
    const k0 = keys[0], M = st[`mine:${k0}`]; if (M && M.l && M.l[0]) M.l[0].f = 1;
    click(S, 'multiStar', { k: sig });
    const left = keys.flatMap(k => ((st[`mine:${k}`] || {}).l || []));
    check('…tapped again: the marks taken off — but one already counted in your record stays', left.length === 1 && left[0].f === 1, left.map(e => e.ref));
    // every open leg
    const fb = (h.match(/<span class="nolog"><button class="btn" data-act="multiStarAll"[^>]*>☆ Mark every open leg \((\d+)\)<\/button><\/span>/) || []);
    check('§5 the foot has "☆ Mark every open leg (N)" beside "Copy the list" — inside .nolog', !!fb[1] && /Copy the list<\/button><span class="nolog"><button class="btn" data-act="multiStarAll"/.test(h), fb[0] || '');
    click(S, 'multiStarAll');
    const s = S.multiGet('mS'), games = S.multiGames(s), B = S.multiBuilt(s, games, T), L = S.mxLegsOf(S.multiTop(B.singles), B.combos, games), open = L.filter(l => !(S.multiLegLive(l, games) || {}).done);
    check(`…tapped: every open leg the list shows one of your bets (${open.length})`, open.length > 0 && has(S, 'mxMine') && open.every(l => tryV(() => S.mxMine(l, games[l.gi]), false)) && +fb[1] === open.length, { open: open.length, said: fb[1] });
    check('…nothing asked of Real, and the marks only in this browser\'s storage (mine:{sport}:{id})', fetched === 0 && Object.keys(st).filter(k => /^mine:/.test(k)).every(k => /^mine:(nba|nhl|soccer):\d+$/.test(k)), fetched);
    // a game over: nothing new is marked
    st['pred:nhl:101'].settled = { at: Date.now(), final: { away: 1, home: 3 }, picks: [] }; S.bglSnap.delete('nhl:101');
    const nhlL = S.multiLegs(st['pred:nhl:101'], 1, T), bh = has(S, 'mxStarHtml') ? S.mxStarHtml(nhlL, S.multiGames(S.multiGet('mS')), 'multiStar', 'x', 'these') : 'x';
    check('…a game over (settled at its final): no ☆ for its legs (nothing new is taken once it is settled)', bh === '', bh);
  }

  // ── §6 a coin flip's lean at the final ─────────────────────────────────────────────────────────────────────────────────────────────
  {
    const fin = (a, h) => { const st = storeOf({ recs: { nba: { settled: { at: Date.now(), final: { away: a, home: h }, picks: [] } } } }), S = L0(st, { fetch: fetchNo }); mkList(S, 'mF', [gOf('nba', NOW - 4 * HR), gOf('nhl', NOW + HR)]); Object.assign(S.view, { open: true, multi: 'mF', multiRes: { id: 'mF', open: true } }); Object.assign(S.cur, { key: 'nfl:1', game: null }); return strip(tryV(() => S.multiHtml(), '')); };
    const w = fin(116, 110), l = fin(101, 112);
    check('§6 a coin flip\'s grey lean at the final: "coin flip · leans BOS · lean ✓" (BOS won 116-110)', /Final · BOS 116-110 DAL coin flip · leans BOS · lean ✓/.test(w), (w.match(/BOS @ DAL NBA[^]{0,120}/) || [''])[0]);
    check('…"lean ✗" when the other side won (DAL 112-101)', /Final · BOS 101-112 DAL coin flip · leans BOS · lean ✗/.test(l), (l.match(/BOS @ DAL NBA[^]{0,120}/) || [''])[0]);
    const ls = (w.match(/BOS @ DAL NBA[^]*?▸ (\d+ legs · [^▸]*?)(?= BOS @ TOR|$)/) || [])[1] || '';
    check('…and its legs the final hasn\'t settled yet: "▸ 7 legs · 7 to settle" — never a chance, as if still open', /^\d+ legs · \d+ to settle/.test(ls) && !/open|%/.test(ls), ls || w.slice(0, 300));
    const S = L0(storeOf(), { fetch: fetchNo });
    const W = { kind: 'flip', lean: 'BOS', leanC: 55, draw: false }, g = { sport: 'nba', rec: { ...deep(READ.nba) } };
    check('…in play, or with no final: nothing', has(S, 'mxFlipEnd') && S.mxFlipEnd(g, W, { st: 'live', sc: [50, 48] }) === '' && S.mxFlipEnd(g, W, null) === '' && S.mxFlipEnd(g, { kind: 'row' }, { st: 'final', sc: [1, 0] }) === '');
    check('…a draw lean: ✓ on a level final', has(S, 'mxFlipEnd') && /✓/.test(S.mxFlipEnd({ sport: 'soccer', rec: { ...deep(READ.soccer) } }, { kind: 'flip', lean: 'Draw', draw: true }, { st: 'final', sc: [1, 1] })));
  }

  // ── §7 an NHL final the shoot-out decided ──────────────────────────────────────────────────────────────────────────────────────────
  {
    const rowOf = (snap, live = null) => { const st = storeOf({ recs: { nhl: { settled: { at: Date.now(), final: { away: 4, home: 3 }, picks: [] } } }, st: live ? { bgLive: live } : {} }), S = L0(st, { fetch: fetchNo }); mkList(S, 'mO', [gOf('nhl', NOW - 4 * HR), gOf('nba', NOW + HR)]);
      if (snap) S.bglSnap.set('nhl:101', { at: Date.now(), game: nhlGame({ status: 'closed', isClosed: true, ...snap, awayTeamScore: 4, homeTeamScore: 3 }), stats: null }); Object.assign(S.cur, { key: 'nfl:1', game: null });
      Object.assign(S.view, { open: true, multi: 'mO', multiRes: { id: 'mO', open: true } }); const t = strip(tryV(() => S.multiHtml(), '')); return (t.match(/BOS @ TOR NHL · Final[^]{0,40}/) || [''])[0]; };
    const so = rowOf({ period: 5, periodName: 'SO' }), ot = rowOf({ period: 4, periodName: 'OT' }), po = rowOf({ period: 5, periodName: '2OT', seasonType: 'post' }), pn = rowOf(null, { 'nhl:101': { st: 'final', at: Date.now(), sc: [4, 3], pn: 'Final/SO', fin: true } });
    check('§7 an NHL final the shoot-out decided says so on its row: "Final · BOS 4-3 TOR (shoot-out)"', /^BOS @ TOR NHL · Final · BOS 4-3 TOR \(shoot-out\)/.test(so), so);
    check('…from the background\'s period name kept ("Final/SO") when that is all the panel holds', /BOS 4-3 TOR \(shoot-out\)/.test(pn), pn);
    check('…one decided in overtime, or a play-off\'s second overtime: no', /BOS 4-3 TOR/.test(ot) && !/shoot-out/.test(ot) && /BOS 4-3 TOR/.test(po) && !/shoot-out/.test(po), [ot, po]);
  }

  // ── what it costs: a 12-game list, every game in play, drawn again (the background's redraw) ──────────────────────────────────────
  if (FXM) {
    let pr = 0; const st = storeOf({ read: [] }), stP = new Proxy(st, { get: (o, k) => { if (typeof k === 'string' && /^pred:/.test(k)) pr++; return o[k]; } }), S = L0(stP, { fetch: fetchNo }), games = [];
    for (let i = 0; i < 12; i++) { const sp = ['nba', 'nhl', 'soccer'][i % 3], m = FXM.moment(FXM.FX[sp]()), b = FXM.build(S, m, { at: 1700000200000 + i }); const rec = { ...deep(b.saved), sport: sp, kind: 'pre', bar: T, label: `${b.saved.label} ${i}` }; st[`pred:${sp}:${950 + i}`] = rec; games.push({ key: `${sp}:${950 + i}`, sport: sp, id: 950 + i, label: rec.label, start: NOW - HR }); }
    mkList(S, 'm12', games);
    for (const g of games) { const mm = FXM.moment(FXM.FX[g.sport](), 0.4); S.bglSnap.set(g.key, { at: Date.now(), game: { ...mm.game, id: g.id }, stats: { playerBoxScores: mm.box, gameBoxScore: { periods: mm.per, teamBoxScores: mm.tb }, stats: { injuries: [] } }, statsAt: Date.now() }); }
    Object.assign(S.cur, { key: 'nfl:1', game: null }); Object.assign(S.view, { open: true, multi: 'm12' });
    const t0 = Date.now(); tryV(() => S.multiHtml(), ''); const first = Date.now() - t0;
    const ms = []; for (let i = 0; i < 3; i++) { const t1 = Date.now(); tryV(() => S.multiHtml(), ''); ms.push(Date.now() - t1); }
    { const s = S.multiGet('m12'), gm = tryV(() => S.multiGames(s), []), nS = tryV(() => S.multiBuilt(s, gm, T).singles.filter(l => gm[l.gi] && !/^(tennis|ufc|golf)$/.test(gm[l.gi].sport)).length, 0);
      pr = 0; tryV(() => S.multiHtml(), ''); const n1 = pr;
      check(`…each game's saved readings read from storage a few times a drawing, never once a leg (${nS} legs looked at, 12 games: ${n1} reads)`, nS > 24 && n1 > 0 && n1 <= 12 * 4 * 3, { reads: n1, legs: nS }); }
    click(S, 'multiBoard', { k: '0' }); const mf = []; for (let i = 0; i < 3; i++) { const t1 = Date.now(); tryV(() => S.multiHtml(), ''); mf.push(Date.now() - t1); }
    console.log(`MEASURE a 12-game list, every game in play: the first draw ${first} ms (its simulations made); drawn again ${ms.join(' / ')} ms on the night board, ${mf.join(' / ')} ms in the full view`);
  }

  done();
})();
