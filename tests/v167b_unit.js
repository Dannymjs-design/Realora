// 1.67.0 (b) — the games list, much better (the user, Dec 17 2026: "Overall, significantly improve the multi-game tool with better
// functionality and more features—aiming for 10+"). One section a feature, then the fixes from the list watched (G3, G5, G6, G8–G11):
//   §1 the picker's start window and "＋ Add all"          §8  desktop alerts: the list read, one leg from winning, a leg lost
//   §2 a picked game's note; one being read counted apart  §9  the late news across the list in one strip
//   §3 a row's own actions (⋯): Open on Real, Leave out, Remove   §10 what's on and what's next
//   §4 best picks by chance / start, one sport, the list's bar    §11 "Your lists": the lists' record, 14 days
//   §5 combos: a size's likeliest three, one leg a game, longest / safest   §12 what the list spent, how long a game, when it is done
//   §6 a combo's legs of one game that lean on one outcome  §13 ★ on a leg you marked (.nolog)
//   §7 Copy the list (no odds)                              §14 Duplicate / Teams again
//   §15 the fixes: the head names the list (G3), the row's age (G6), "its score not read yet" (G8), combos filed by now (G9), Undo (G10),
//       the winner row's chance now (G12)
// The readings are the 1.32 fixtures, built as readingSteps builds them; Real is never asked (no fetch in these checks).
//   node tests/v167b_unit.js      (RP_FILE=<another copy of the script> runs it against that copy — the base fails its checks)
'use strict';
process.env.TZ = 'America/New_York';
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const deep = x => JSON.parse(JSON.stringify(x));
const T = 60, HR = 3600e3, MIN = 60000;
const has = (S, n) => { try { return S && !S.err && S[n] !== undefined; } catch { return false; } };
const tryV = (f, d = null) => { try { return f(); } catch (e) { return d === 'err' ? String(e && e.stack || e) : d; } };
const NEW = ['multiBar', 'multiCutOf', 'mxTopOf', 'mxBest', 'mxNowC', 'mxLeanTxt', 'mxMine', 'mxNewsHtml', 'mxNextHtml', 'mxSpendHtml', 'mxCopyTxt', 'mxAlerts', 'mxReadDone', 'mxHeadTitle',
  'mxRecord', 'mxRecHtml', 'pickWinOk', 'pickShownOf', 'mxPickNote', 'mxBeingRead', 'mxDupOpen', 'mxToCome', 'MX_UNDO', 'MB_MORE'];
const NAMES = ['cur', 'view', 'settings', 'BGQ', 'multiHtml', 'multiBuild', 'multiBuilt', 'multiGames', 'multiPut', 'multiGet', 'multiAll', 'multiLegs', 'multiTop', 'multiCardHtml', 'multiLegHtml',
  'multiHomeHtml', 'headHtml', 'pickHtml', 'pickOpen', 'pickCost', 'pickSrc', 'onClick', 'multiTally', 'multiSumKeep', 'multiLegLive', 'multiComboLive', 'fracLeftRaw', 'goalCurve', 'bglSnap',
  'sgpBuild', 'sgpLines', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'totRow', 'liveOf', 'lcAdj', 'realGamePath', 'MULTI_HOME', ...NEW.map(n => `~${n}`)];
const L0 = (store = {}, opts = {}) => { // (a name the copy doesn't have is left out — the base loads, and fails the checks that need it)
  let names = NAMES.slice();
  for (let i = 0; i < 40; i++) { try { return load(names, store, { file: FILE, ...opts }); } catch (e) { const m = /ReferenceError: (\w+) is not defined/.exec(String(e && e.stack || e)); if (!m) return { err: String(e) }; names = names.filter(n => n.replace(/^~/, '') !== m[1]); } }
  return { err: 'too many names missing' };
};
const click = (S, act, data = {}) => tryV(() => S.onClick({ target: { closest: () => ({ dataset: { act, ...data }, getAttribute: () => null }) } }));
const settingsOf = (x = {}) => ({ minConf: T, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: false, together: false, deep: false, model: 'claude-sonnet-5-5', open: true, pinned: true, totalsHigh: false, ...x });

// ── the readings: nba (BOS @ DAL), nhl, soccer — the 1.32 fixtures, built as readingSteps builds them ─────────────────────────────────
const S0 = L0({ settings: settingsOf({ learn: true }) });
const FXM = S0.err ? null : require('./_sgp_fx')(S0, T);
const READ = {};
if (FXM) for (const sport of ['nba', 'nhl', 'soccer']) { const m = FXM.moment(FXM.FX[sport]()), b = FXM.build(S0, m, { at: 1700000000000 + Object.keys(READ).length }); READ[sport] = { ...deep(b.saved), sport, kind: 'pre', bar: T, auto: 'pick', cost: 0.42 }; }
const IDS = { nba: 7, nhl: 101, soccer: 102 };
const NOW = Date.now(), START = NOW + 3 * HR;
const gOf = (sp, start = START) => ({ key: `${sp}:${IDS[sp]}`, sport: sp, id: IDS[sp], label: READ[sp] ? READ[sp].label : `${sp} game`, start });
const storeOf = (x = {}) => { const st = { settings: settingsOf(x.settings), ...(x.st || {}) }; for (const sp of x.read || ['nba', 'nhl', 'soccer']) if (READ[sp]) st[`pred:${sp}:${IDS[sp]}`] = { ...deep(READ[sp]), ...((x.recs || {})[sp] || {}) }; return st; };
const listOf = (id, games, extra = {}) => ({ id, made: NOW - 1000, games, ...extra });

(async () => {
  check('loads the script and builds the three readings', !S0.err && Object.keys(READ).length === 3, S0.err);

  // ── §1 the picker's start window and "＋ Add all" ─────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf({ read: [] }), S = L0(st);
    const day = tryV(() => S.pickSrc(0)[0], ''), mk = (id, start, a, h) => ({ id, start, a: { key: a }, h: { key: h }, status: 'scheduled' });
    const t0 = Date.now(), at = h => t0 + h * HR; // (Eastern time: today's one day list holds them all, whatever the hour)
    st[`slate:nba:${day}`] = { at: t0, games: [mk(901, at(0.5), 'BOS', 'DAL'), mk(902, at(1.5), 'LAL', 'NOP'), mk(903, at(2.5), 'MIA', 'ORL'), mk(904, at(6), 'DEN', 'PHX')] };
    tryV(() => S.pickOpen());
    if (S.view && S.view.pick) { S.view.pick.sport = 'nba'; S.view.pick.day = 0; }
    const h0 = tryV(() => S.pickHtml(), '');
    check('§1 the picker offers a start window — All day, Next 3 h — and "＋ Add all N" of the games it shows', /data-act="pickWin" data-k="all"/.test(h0) && /data-act="pickWin" data-k="soon"/.test(h0) && /data-act="pickAll"[^>]*>＋ Add all \d+/.test(h0), strip(h0).slice(0, 400));
    click(S, 'pickWin', { k: 'soon' });
    const sl = { games: st[`slate:nba:${day}`].games }, shown = has(S, 'pickShownOf') ? S.pickShownOf(S.view.pick, sl).map(x => x.id) : [];
    const want = sl.games.filter(x => x.start > Date.now() && x.start - Date.now() <= 3 * HR).map(x => x.id);
    check('…"Next 3 h": only the games starting in the next three hours, by their start', S.view.pick.win === 'soon' && shown.length > 0 && JSON.stringify(shown) === JSON.stringify(want), { shown, want });
    click(S, 'pickAll');
    check('…"＋ Add all": every game shown that can still be read goes in (the draft kept)', S.view.pick.sel.length === shown.length && S.view.pick.sel.every(g => shown.includes(g.id)) && !!st.multiDraft, S.view.pick.sel.map(g => g.id));
    // "With …": the game on screen's start
    Object.assign(S.cur, { key: 'nba:902', sport: 'nba', game: { id: 902, dateTime: new Date(sl.games[1].start).toISOString(), awayTeam: { key: 'LAL' }, homeTeam: { key: 'NOP' } } });
    const okWith = has(S, 'pickWinOk') ? [sl.games[0], sl.games[1], sl.games[3]].map(x => S.pickWinOk(x, { win: 'with', sport: 'nba' })) : [];
    check('…"With LAL @ NOP": the games within 30 minutes of the game on screen\'s start', JSON.stringify(okWith) === JSON.stringify([Math.abs(sl.games[0].start - sl.games[1].start) <= 30 * MIN, true, false]), okWith);
  }

  // ── §2 a picked game's note; one being read counted apart (G5, G11) ───────────────────────────────────────────────────────────────
  {
    const st = storeOf({ read: ['nba', 'nhl'] }), S = L0(st);
    const note = has(S, 'mxPickNote') ? S.mxPickNote(gOf('nhl')) : '', nf = has(S, 'mxPickNote') ? S.mxPickNote(gOf('nba')) : '';
    check('§2 a picked game read already says so with its winner row — "read · BOS +1.5 72%", "read · coin flip" (G5: it showed the free look\'s other number)', note === 'read · BOS +1.5 72%' && nf === 'read · coin flip', [note, nf]);
    if (!S.BGQ.lr) S.BGQ.lr = new Map(); /* (1.66.0 has no runs side by side) */ S.BGQ.lr.set('soccer:102', { key: 'soccer:102', src: 'pick', group: 'multi:m1', ctl: new AbortController(), step: 'Claude is reading the game (no odds)' });
    const c = tryV(() => S.pickCost([gOf('nba'), gOf('nhl'), gOf('soccer')]), {});
    check('…a game being read now is no "to read": paid for already, counted apart (G11)', c.n === 0 && c.rd === 1 && c.usd === 0, c);
    const note2 = has(S, 'mxPickNote') ? S.mxPickNote(gOf('soccer')) : '';
    check('…its note: "being read now"', note2 === 'being read now', note2);
    tryV(() => S.pickOpen()); if (S.view.pick) S.view.pick.sel = [gOf('nba'), gOf('nhl'), gOf('soccer')];
    const h = strip(tryV(() => S.pickHtml(), ''));
    check('…the picker says it: "0 to read · 1 being read now", nothing more to pay for', /Picked · 3 · 0 to read · 1 being read now/.test(h) && /1 being read now — already paid for\. Nothing more to pay for\./.test(h), h.slice(-700));
    if (S.view.pick) S.view.pick.sel = [gOf('nba'), gOf('soccer'), { key: 'nba:55', sport: 'nba', id: 55, label: 'MIA @ ORL', start: START }];
    const h2 = strip(tryV(() => S.pickHtml(), ''));
    check('…and with one more not read: "1 being read now — already paid for. About $… to read the 1 not read yet"', /1 being read now — already paid for\. About \$\d+\.\d\d to read the 1 not read yet/.test(h2), h2.slice(-500));
    S.BGQ.lr.delete('soccer:102');
  }

  // ── §3 a row's own actions ──────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf({ recs: { nba: { autoList: 'm3' } } }), S = L0(st); // (the review: its reading the list's own — read for it, as bgReadOne names it; the fixtures' own time is 2023)
    tryV(() => S.multiPut(listOf('m3', [gOf('nba'), gOf('nhl'), gOf('soccer')])));
    Object.assign(S.view, { open: true, multi: 'm3' });
    const h0 = tryV(() => S.multiHtml(), '');
    check('§3 each row has ⋯ for its own actions', (h0.match(/data-act="multiRow"/g) || []).length === 3, (h0.match(/data-act="multiRow"/g) || []).length);
    click(S, 'multiRow', { k: 'nba:7' });
    const h1 = tryV(() => S.multiHtml(), '');
    check('…tapped: Open on Real, Leave out of the combos, Remove from this list — with what its reading cost', /data-act="multiGo" data-k="nba:7">↗ Open on Real/.test(h1) && /data-act="multiCut" data-k="nba:7">⊘ Leave out of the combos/.test(h1) && /data-act="multiRm" data-k="nba:7">✕ Remove from this list/.test(h1) && /its reading \$0\.42/.test(h1), strip(h1).slice(0, 600));
    const gi = 0, inCombos = () => { const s = S.multiGet('m3'), games = S.multiGames(s), B = S.multiBuilt(s, games, T); return { c: B.combos.some(x => x.legs.some(l => games[l.gi].key === 'nba:7')), s: B.singles.some(l => games[l.gi].key === 'nba:7') }; };
    const before = tryV(inCombos, {});
    click(S, 'multiCut', { k: 'nba:7' });
    const after = tryV(inCombos, {}), h2 = strip(tryV(() => S.multiHtml(), ''));
    check('…Leave out of the combos: none of its legs in a combo — still among the best picks; the row and the combos say so', before.c === true && after.c === false && after.s === true && /left out of the combos/.test(h2) && /Left out of the combos: BOS @ DAL/.test(h2), { before, after });
    click(S, 'multiCut', { k: 'nba:7' });
    check('…Back in the combos', tryV(inCombos, {}).c === true && !S.multiGet('m3').cut);
    click(S, 'multiRm', { k: 'nhl:101' });
    check('…Remove from this list: the game goes, its reading stays saved', S.multiGet('m3').games.length === 2 && !S.multiGet('m3').games.some(g => g.key === 'nhl:101') && !!st['pred:nhl:101']);
    const p = tryV(() => S.realGamePath('nba:7'));
    click(S, 'multiGo', { k: 'nba:7' });
    check('…Open on Real: the list shuts, Real\'s page goes to the game (its own address), and the list is kept for the way back (1.83.8: the word Lists, "‹ 🎯" until then)', !!p && S.view.multi === null && S.view.mlBack === 'm3' && !/🎯/.test(tryV(() => S.headHtml(), '🎯')), { p, multi: S.view.multi, back: S.view.mlBack });
    click(S, 'pickHead');
    check('…tapped: the list again', S.view.multi === 'm3');
  }

  // ── §4 best picks: by chance / start, one sport, the list's own bar ────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st);
    tryV(() => S.multiPut(listOf('m4', [gOf('nba', START + 2 * HR), gOf('nhl', START), gOf('soccer', START + HR)])));
    Object.assign(S.view, { open: true, multi: 'm4' });
    const s = S.multiGet('m4'), games = tryV(() => S.multiGames(s), []), B = tryV(() => S.multiBuilt(s, games, T), { singles: [] });
    const h0 = tryV(() => S.multiHtml(), '');
    check('§4 chips over the best picks: By chance / By start, your bar and 70 / 75 / 80%, All and each sport', /data-act="multiSort" data-k="start"/.test(h0) && /data-act="multiMin" data-k="75"/.test(h0) && /data-act="multiSp" data-k="nhl"/.test(h0), strip(h0).slice(0, 300));
    const one = has(S, 'mxTopOf') ? S.mxTopOf(B.singles, games, { sp: 'nhl' }) : [];
    check('…one sport: its legs only', one.length > 0 && one.every(l => games[l.gi].sport === 'nhl'), one.map(l => l.ref));
    const bs = has(S, 'mxTopOf') ? S.mxTopOf(B.singles, games, { by: 'start' }) : [], starts = bs.map(l => games[l.gi].start);
    check('…by start: the soonest game\'s legs first', bs.length > 1 && starts.every((t, i) => !i || t >= starts[i - 1]) && starts[0] === START, starts);
    click(S, 'multiMin', { k: '75' });
    const s2 = S.multiGet('m4'), B2 = tryV(() => S.multiBuilt(s2, S.multiGames(s2), has(S, 'multiBar') ? S.multiBar(s2) : T), { singles: [] }), h1 = strip(tryV(() => S.multiHtml(), ''));
    check('…"75%+": kept on the list, its best picks and its combos\' legs all at 75%+ (your bar elsewhere as ⚙ has it)', s2.min === 75 && has(S, 'multiBar') && S.multiBar(s2) === 75 && B2.singles.length > 0 && B2.singles.every(l => l.c >= 75) && /at this list's bar \(75%\+\)/.test(h1) && S.settings.minConf === T, { min: s2.min, n: B2.singles.length });
    click(S, 'multiMin', { k: '0' });
    check('…"Your bar": back to yours', !('min' in S.multiGet('m4')));
  }

  // ── §5 combos ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st);
    tryV(() => S.multiPut(listOf('m5', [gOf('nba'), gOf('nhl'), gOf('soccer')])));
    Object.assign(S.view, { open: true, multi: 'm5' });
    const s = S.multiGet('m5'), games = tryV(() => S.multiGames(s), []), B = tryV(() => S.multiBuilt(s, games, T), {});
    const sizes = Object.keys(B.more || {}).map(Number);
    check('§5 each size\'s next likeliest are kept too (up to 3 a size, every one a different set of legs)', sizes.length > 0 && sizes.every(n => B.more[n].length <= 2 && B.more[n].every(x => x.size === n && x.c <= B.combos.find(c => c.size === n).c)), sizes.map(n => [n, (B.more[n] || []).length]));
    const n = sizes[0];
    click(S, 'multiLegs', { k: String(n) });
    const h1 = tryV(() => S.multiHtml(), ''), cards = (h1.match(/<div class="best sgp[^"]*"><div class="h">(\d) legs/g) || []).map(x => +/(\d) legs/.exec(x)[1]);
    check(`…the "${n} legs" chip: only ${n}-leg combos, the likeliest three`, cards.length >= 2 && cards.length <= 3 && cards.every(k => k === n) && /the likeliest \d-leg ones/.test(h1), cards);
    click(S, 'multiLegs', { k: '0' });
    const pairs = (B.combos || []).some(x => x.pairs > 0);
    click(S, 'multiOne');
    const s1 = S.multiGet('m5'), B1 = tryV(() => S.multiBuilt(s1, S.multiGames(s1), T), {}), oneEach = (B1.combos || []).every(x => new Set(x.legs.map(l => l.gi)).size === x.legs.length);
    check('…"One leg a game": no two legs of one game in any combo (kept on the list)', s1.one === 1 && (B1.combos || []).length > 0 && oneEach && (pairs ? (B.combos || []).some(x => new Set(x.legs.map(l => l.gi)).size < x.legs.length) : true), { pairs, n: (B1.combos || []).length });
    click(S, 'multiOne');
    const bc = has(S, 'mxBest') ? S.mxBest(B, games, T) : null, h2 = strip(tryV(() => S.multiHtml(), ''));
    const longest = Math.max(...(B.combos || []).filter(x => x.c >= T).map(x => x.size));
    check('…the longest combo at your bar and the safest of 3+ legs named above the cards', !!bc && !!bc.long && bc.long.x.size === longest && /Longest at your bar — \d legs · \d+%/.test(h2) && (!bc.safe || /Safest of 3\+ legs — \d legs · \d+%/.test(h2)), h2.slice(h2.indexOf('Combos across'), h2.indexOf('Combos across') + 300));
  }

  // ── §6 a combo's legs of one game that lean on one outcome ─────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st), s = listOf('m6', [gOf('nba'), gOf('nhl')]);
    tryV(() => S.multiPut(s));
    const games = tryV(() => S.multiGames(S.multiGet('m6')), []), legs = tryV(() => S.multiLegs(games[0].rec, 0, T), []);
    const bos = legs.filter(l => /BOS/.test(String(l.t.pick)) && /Moneyline|Spread/.test(l.t.market)).slice(0, 2), other = tryV(() => S.multiLegs(games[1].rec, 1, T)[0]);
    const x = bos.length === 2 && other ? { size: 3, c: 40, p: 0.4, legs: [...bos, other], parts: [{ n: 2, p: 0.5 }, { n: 1, p: 0.8 }], games: 2, pairs: 1, under: true } : null;
    const lt = x && has(S, 'mxLeanTxt') ? S.mxLeanTxt(x, games) : '', card = x ? strip(tryV(() => S.multiCardHtml(x, games, 0, 'm6'), '')) : '';
    check('§6 a combo with BOS to win and BOS −4.5 says both need one outcome — on its card, priced together all the same', /BOS @ DAL: its 2 legs all need BOS having a good game/.test(lt) && /⚠ Leans on one outcome: BOS @ DAL: its 2 legs all need BOS having a good game/.test(card), { lt, card: card.slice(-300) });
    const x2 = x ? { ...x, legs: [bos[0], other], size: 2, parts: [{ n: 1, p: 0.6 }, { n: 1, p: 0.8 }], pairs: 0 } : null;
    check('…one leg a game: nothing to say', !!x2 && has(S, 'mxLeanTxt') && S.mxLeanTxt(x2, games) === '');
  }

  // ── §7 Copy the list ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    let copied = ''; const st = storeOf(), S = L0(st, { clipboard: t => { copied = t; } });
    tryV(() => S.multiPut(listOf('m7', [gOf('nba'), gOf('nhl'), gOf('soccer')], { name: 'Friday' })));
    Object.assign(S.view, { open: true, multi: 'm7' });
    check('§7 "Copy the list" in the list\'s foot', /data-act="multiCopyAll"[^>]*>Copy the list/.test(tryV(() => S.multiHtml(), '')));
    click(S, 'multiCopyAll');
    check('…copied: its name, each game\'s read and projected score, the best picks, the combos — no odds, no price', /^Friday — 3 games, your bar 60%/.test(copied) && /- BOS @ DAL · NBA · [^\n]+ — a coin flip · BOS 116-110 DAL\n- BOS @ TOR · NHL · [^\n]+ — BOS \+1\.5 72% · BOS 2\.9-3\.2 TOR/.test(copied) && /\. BOS @ DAL — Moneyline BOS · 68%/.test(copied) && /\nBest picks:\n1\. /.test(copied) && /\d legs across \d games — together \d+%/.test(copied) && !/odds:|moneyline \+|\$|price|value|(?<![\d.])[+-][1-9]\d\d\b/i.test(copied.replace(/no odds/g, '')), copied.slice(0, 1600));
  }

  // ── §8 desktop alerts ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const sent = []; global.GM_notification = o => { sent.push(o); };
    try {
      const doc = { hidden: true, title: '' }, st = storeOf({ settings: { alerts: true } }), S = L0(st, { doc });
      tryV(() => S.multiPut(listOf('m8', [gOf('nba'), gOf('nhl')], { name: 'Late' })));
      const ok = has(S, 'mxReadDone') ? S.mxReadDone('multi:m8') : false;
      check('§8 the list read (⚙ Desktop alerts on, Real\'s tab behind): "Late: 2 of 2 games read — best pick …", once', ok === true && sent.length === 1 && sent[0].title === '📋 Realora · Games list read' && /^Late: 2 of 2 games read — best pick [^\n]+\(\d+%\)/.test(sent[0].text) && S.mxReadDone('multi:m8') === false && sent.length === 1, sent.map(x => x.text)); // (1.93.0: the owner: "Add emojis to the notifications." The emoji of its kind, then Realora, then the news)
      // one leg from winning / a leg lost: the nba game final (settled), the nhl one not
      const s = S.multiGet('m8'), games = S.multiGames(s), legs0 = S.multiLegs(games[0].rec, 0, T), legs1 = S.multiLegs(games[1].rec, 1, T);
      const won = legs0[0], lost = legs0[1], open = legs1[0];
      st['pred:nba:7'].settled = { at: Date.now(), picks: [{ ref: won.ref, done: 'won' }, { ref: lost.ref, done: 'lost' }] };
      const games2 = S.multiGames(S.multiGet('m8')), x = { size: 2, c: 50, p: 0.5, legs: [won, open], parts: [{ n: 1, p: 0.7 }, { n: 1, p: 0.7 }], games: 2, pairs: 0 };
      const n = has(S, 'mxAlerts') ? S.mxAlerts(S.multiGet('m8'), games2, [won, lost, open], [x]) : 0;
      const texts = sent.slice(1).map(o => `${o.title} | ${o.text}`);
      check('…a leg lost, and a combo one leg from winning — each once, the panel\'s own words, no price', n === 2 && texts.some(t => /^❌ Realora · A leg lost \| BOS @ DAL: .+ — lost \(Late\)/.test(t)) && texts.some(t => /^🔥 Realora · One leg from winning \| Late: 2-leg combo — 1 in, .+ left/.test(t)) && S.mxAlerts(S.multiGet('m8'), games2, [won, lost, open], [x]) === 0, texts);
      const st2 = storeOf(), S2 = L0(st2, { doc: { hidden: true, title: '' } }); tryV(() => S2.multiPut(listOf('m8', [gOf('nba'), gOf('nhl')])));
      check('…⚙ "Desktop alerts" off (the default): nothing', has(S2, 'mxReadDone') && S2.mxReadDone('multi:m8') === false && sent.length === 3);
    } finally { delete global.GM_notification; }
  }

  // ── §9 late news across the list ──────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf({ recs: { nba: { news: { at: Date.now() - 20 * MIN, items: [{ kind: 'out', name: 'Jayson Tatum', now: 'Out', lines: 2 }] } }, soccer: { news: { at: Date.now(), items: [{ kind: 'bench', name: 'Raul Jimenez', lines: 1 }] } } } }), S = L0(st);
    tryV(() => S.multiPut(listOf('m9', [gOf('nba'), gOf('nhl'), gOf('soccer')], { kind: 'both' })));
    Object.assign(S.view, { open: true, multi: 'm9' });
    const h = strip(tryV(() => S.multiHtml(), ''));
    check('§9 one strip on top: "Late news across the list — 2 players: Jayson Tatum now Out (BOS @ DAL — 2 lines of the reading out of the legs) · Raul Jimenez not in the starting eleven …"', /Late news across the list — 2 players: Jayson Tatum now Out \(BOS @ DAL — 2 lines of the reading out of the legs\) · Raul Jimenez not in the starting eleven \(/.test(h) && h.indexOf('Late news across the list') < h.indexOf('Best '), h.slice(0, 500));
  }

  // ── §10 what's on and what's next ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st), now = Date.now();
    tryV(() => S.multiPut(listOf('m10', [gOf('nba', now - 30 * MIN), gOf('nhl', now + 95 * MIN)])));
    const s = S.multiGet('m10'), games = S.multiGames(s), legs = [...S.multiLegs(games[0].rec, 0, T), ...S.multiLegs(games[1].rec, 1, T)];
    const ord = { on: [{ g: games[0], gi: 0, nw: { st: 'live', sc: [50, 48] } }, { g: games[1], gi: 1, nw: { st: 'pre' } }], done: [] };
    const h = has(S, 'mxNextHtml') ? strip(S.mxNextHtml(ord, games, legs, now)) : '';
    check('§10 "On now — 1 game: BOS @ DAL · their legs … open · Next — <nhl game> at … (in 1 h 35 min) · N legs on it"', /^On now — 1 game: BOS @ DAL · their legs \d+ in · \d+ out · \d+ open · Next — .+ at .+ \(in 1 h 35 min\) · \d+ legs? on it$/.test(h), h);
  }

  // ── §11 "Your lists": the lists' record over 14 days ──────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf({ read: [] }), S = L0(st), now = Date.now();
    const sum = (l, c, m) => ({ at: now, k: 'team', T, r: 2, n: 2, t: { l, c, n: 0, nc: 0 }, m });
    tryV(() => S.multiPut(listOf('a', [gOf('nba', now - 2 * 864e5), { key: 'nhl:5', sport: 'nhl', id: 5, label: 'C @ D', start: now - 2 * 864e5 }], { sum: sum([3, 1, 0, 0, 0, 0], [1, 1, 0, 0], [[0, 'T1', 0, 'w'], [0, 'P2', 0, 'w'], [1, 'T1', 0, 'l'], [1, 'T3', 0, 'w']]) })));
    tryV(() => S.multiPut(listOf('b', [gOf('nba', now - 864e5)], { sum: sum([2, 2, 0, 0, 0, 0], [0, 2, 0, 0], [[0, 'T1', 0, 'w'], [0, 'T2', 0, 'l']]) })));
    tryV(() => S.multiPut(listOf('old', [gOf('nba', now - 20 * 864e5)], { pin: now, sum: sum([9, 0, 0, 0, 0, 0], [5, 0, 0, 0], []) })));
    S.view.open = true; S.view.multi = has(S, 'MULTI_HOME') ? S.MULTI_HOME : '#lists';
    const h = strip(tryV(() => S.multiHomeHtml(), ''));
    check('§11 "Your lists, the last 14 days — 2 lists settled · legs 5 in · 3 out (63%) (team picks … · props …) · NBA … · NHL … · combos 1 won · 3 lost" — a list older than 14 days left out', /Your lists, the last 14 days — 2 lists settled · legs 5 in · 3 out \(63%\) \(team picks 3 in · 2 out \(60%\) · props 1 in · 0 out \(100%\)\) · NBA 3 in · 1 out · NHL 1 in · 1 out · combos 1 won · 3 lost/.test(h), (h.match(/Your lists, the last[^]*?lost/) || [h.slice(0, 300)])[0]);
  }

  // ── §12 what the list spent, how long a game took, when the rest is read ───────────────────────────────────────────────────────────
  {
    const st = storeOf({ read: ['nba', 'nhl'] }), S = L0(st), now = Date.now();
    st.bgRead = { 'nba:7': { st: 'saved', src: 'pick', at: now, ms: 150000 }, 'nhl:101': { st: 'saved', src: 'pick', at: now, ms: 90000 } };
    tryV(() => S.multiPut(listOf('m12', [gOf('nba'), gOf('nhl'), gOf('soccer')])));
    const s = S.multiGet('m12'), games = S.multiGames(s).map(g => (g.rec ? g : { ...g, state: 'waiting…' }));
    const h = has(S, 'mxSpendHtml') ? strip(S.mxSpendHtml(games, { txt: 'Reading 2 of 3' }, now)) : '';
    check('§12 "This list\'s readings: $0.84 for 2 · 2:30 a game · about 3 min for the 1 still to read · done ~…" — each reading\'s own cost, the read time kept on its mark', /^This list's readings: \$0\.84 for 2 · 2:30 a game · about \d+ min for the 1 still to read · done ~/.test(h), h);
    check('…the time a game took is kept on its background mark when it is saved (bgReadOne: ms)', /bgMark\(key, \{ st, why, src, n: [^\n]*\.\.\.\(st === 'saved' \? \{ ms: Math\.max\(0, Date\.now\(\) - r\.startedAt\) \} : \{\}\) \}\)/.test(SRC));
  }

  // ── §13 ★ on a leg you marked ───────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st);
    tryV(() => S.multiPut(listOf('m13', [gOf('nba'), gOf('nhl')])));
    const games = S.multiGames(S.multiGet('m13')), legs = S.multiLegs(games[0].rec, 0, T), l = legs[0];
    st['mine:nba:7'] = { l: [{ r: games[0].rec.at, ref: l.ref, at: Date.now() }] };
    const h1 = tryV(() => S.multiLegHtml(l, games, 0), ''), h2 = tryV(() => S.multiLegHtml(legs[1], games, 1), '');
    check('§13 a leg you marked ★ wears it — inside .nolog (never in the problem log); the others none', /<span class="mbs nolog"[^>]*>★<\/span>/.test(h1) && !/★/.test(h2), h1.slice(0, 300));
  }

  // ── §14 Duplicate / Teams again ──────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st), now = Date.now();
    tryV(() => S.multiPut(listOf('m14', [gOf('nba', now + 5 * HR), gOf('nhl', now - 2 * HR)], { name: 'Sat' })));
    Object.assign(S.view, { open: true, multi: 'm14' });
    check('§14 a list with games still to come: "Duplicate"', /data-act="multiDup"/.test(tryV(() => S.multiHtml(), '')));
    click(S, 'multiDup');
    const P = S.view.pick || {};
    check('…tapped: the picker, a new list with its games still to come in it (not the one started)', !!S.view.pick && !P.set && (P.sel || []).map(g => g.key).join() === 'nba:7' && P.back === 'm14', P.sel);
    click(S, 'pickClose');
    check('…Cancel: back to the list it came from', S.view.multi === 'm14' && !S.view.pick);
    tryV(() => S.multiPut(listOf('m14b', [{ ...gOf('nba', now - 26 * HR), label: 'BOS @ DAL' }, { key: 'nba:88', sport: 'nba', id: 88, label: 'LAL @ NOP', start: now - 26 * HR }])));
    S.view.multi = 'm14b';
    check('…a list over: "Teams again"', /data-act="multiAgain"/.test(tryV(() => S.multiHtml(), '')));
    click(S, 'multiAgain');
    const P2 = S.view.pick || {}, okA = has(S, 'pickWinOk') ? [{ id: 1, a: { key: 'BOS' }, h: { key: 'MIA' } }, { id: 2, a: { key: 'NYK' }, h: { key: 'NOP' } }, { id: 3, a: { key: 'PHI' }, h: { key: 'ATL' } }].map(x => S.pickWinOk(x, P2)) : [];
    check('…tapped: the picker on today, its window "Teams of …" — today\'s games of BOS, DAL, LAL or NOP', P2.win === 'again' && P2.day === 0 && P2.sport === 'nba' && JSON.stringify(okA) === '[true,true,false]', { win: P2.win, okA });
  }

  // ── §15 the fixes ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const st = storeOf(), S = L0(st), now = Date.now();
    tryV(() => S.multiPut(listOf('m15', [gOf('nba', now - 40 * MIN), gOf('nhl', now - 50 * MIN), gOf('soccer')], { name: 'Tonight' })));
    Object.assign(S.view, { open: true, multi: 'm15' }); S.cur.phase = 'ready';
    const hd = strip(tryV(() => S.headHtml(), ''));
    check('§15 G3: over a list the head names it — "🎯 Tonight · 3/3 read" (its three readings saved; the review: counted as the shelf counts), never "Prediction ready to run"', /(?:🎯 )?Tonight · 3\/3 read/.test(hd) /* (1.70.7 F26: the list's head title carries no 🎯 of its own) */ && !/Prediction ready to run/.test(hd), hd.slice(0, 120));
    tryV(() => S.pickOpen()); const hp = strip(tryV(() => S.headHtml(), ''));
    check('…over the picker: "Pick games to read"', /^Pick games to read/.test(hp), hp.slice(0, 60));
    S.view.pick = null; S.view.multi = 'm15';
    st.bgLive = { 'nba:7': { st: 'live', at: now - 4 * MIN, sc: [50, 48], pn: '3rd' } };
    const h = strip(tryV(() => S.multiHtml(), ''));
    check('…G6: a live row read past 90 s says how old its score is — "(read 4 min ago)"', /LIVE · BOS 50-48 DAL[^·]*(· [^·]+)?\(read 4 min ago\)/.test(h), (h.match(/BOS @ DAL NBA[^]{0,140}/) || [''])[0]);
    check('…G8: a game started whose score isn\'t read: "its score not read yet" (its reading is right there)', /started [^·]+ · its score not read yet/.test(h), (h.match(/NHL · LIVE[^]{0,120}/) || [''])[0]);
    // G9: a combo whose game is on is filed by its chance now
    if (FXM) {
      const S9 = L0(storeOf()); tryV(() => S9.multiPut(listOf('m9b', [gOf('nba', now - HR), gOf('nhl')])));
      const games = S9.multiGames(S9.multiGet('m9b')), legs = S9.multiLegs(games[0].rec, 0, T), m = FXM.moment(FXM.FX.nba(), 0.5); FXM.lend(S9, m);
      Object.assign(S9.cur, { key: 'nba:7', sport: 'nba', preds: { pre: games[0].rec }, data: games[0].rec });
      const x = { size: 2, c: 80, p: 0.8, legs: [legs[0], S9.multiLegs(games[1].rec, 1, T)[0]], parts: [{ n: 1, p: 0.9 }, { n: 1, p: 0.9 }], games: 2, pairs: 0, under: false };
      const lv = tryV(() => S9.multiComboLive(x, games)), nc = has(S9, 'mxNowC') ? S9.mxNowC(x, games) : null;
      check('…G9: a combo with a game on is filed by its chance now (the card\'s "now"), never its pre-game number', !!lv && Number.isFinite(lv.pct) && nc === lv.pct && /atBar = x => \(multiComboSt\(x, games\) \? !x\.under : mxNowC\(x, games\) >= T\)/.test(SRC), { lv: lv && lv.pct, nc });
      // G12: the winner row's chance now — a coin flip says which side the game favours now (the tracker's own chance on its moneyline)
      Object.assign(S9.view, { open: true, multi: 'm9b' });
      const hw = strip(tryV(() => S9.multiHtml(), '')), ml = { gi: 0, ref: 'W:flip', t: { market: 'Moneyline', pick: 'BOS', team: 'BOS', counts: 'score', confidence: 50 }, alt: false, isProp: false };
      const bos = tryV(() => S9.multiLegLive(ml, games)), want = bos && Number.isFinite(bos.pct) ? (bos.pct >= 50 ? `BOS ${bos.pct}%` : `DAL ${100 - bos.pct}%`) : '?';
      check(`…G12: a live row's coin flip says which side the game favours now — "coin flip · leans BOS · now ${want}" (BOS to win priced as a leg is)`, /coin flip · leans BOS · now (BOS|DAL) \d+% · (?:read BOS 116-110|proj\. BOS 116–110) DAL/.test(hw) /* (1.70.7 F4: a projected score reads "proj.") */ && hw.includes(`now ${want}`), (hw.match(/BOS @ DAL NBA[^]{0,200}/) || [''])[0]);
    }
    // G10: Delete — Undo for 10 s
    S.view.multi = 'm15'; click(S, 'multiDel');
    const hh = strip(tryV(() => S.headHtml(), '')), hm = strip(tryV(() => S.multiHomeHtml(), ''));
    check('…G10: Delete keeps the list for Undo — "↶ Undo delete" in the head, "Tonight deleted. ↶ Undo" on the shelf when it shows', !S.multiGet('m15') && /↶ Undo delete/.test(hh) && (S.view.multi !== (has(S, 'MULTI_HOME') ? S.MULTI_HOME : '#lists') || /Tonight deleted\. ↶ Undo/.test(hm)), { hh: hh.slice(0, 160), multi: S.view.multi });
    click(S, 'multiUndo');
    check('…Undo: the list back as it was, open', !!S.multiGet('m15') && S.multiGet('m15').name === 'Tonight' && S.multiGet('m15').games.length === 3 && S.view.multi === 'm15');
    click(S, 'multiDel'); if (S.view.mlUndo) S.view.mlUndo.at = Date.now() - (has(S, 'MX_UNDO') ? S.MX_UNDO : 10000) - 5000;
    check('…after 10 seconds: gone for good — no Undo', !/Undo delete/.test(strip(tryV(() => S.headHtml(), 'x Undo delete'))) && (click(S, 'multiUndo'), !S.multiGet('m15')));
  }
  done();
})().catch(e => { console.log('WRONG the test crashed: ' + (e && e.stack || e)); done(); });
