// 1.36 — the slips (asks 4 and 9): the demon combo (the most legs of a reading, 4 to 10, still DEMON_FLOOR%+ together — the suggestions'
// own rules, found a leg at a time from the likeliest 4s; saved beside the suggestions, never in them; graded apart; never in κ; a fire
// card, no emoji, still under "reduce motion") and my slip (the combo you built last in each game, gathered across games from their own
// stores, each game counted together, the games multiplied; × and Remove saved in that game's store; nothing asked of Real).
//   node tests/v136_unit.js
const { load, check, done } = require('./_script');

const T = 60;
const NAMES = ['sgpBuild', 'sgpRow', 'sgpLeg', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'onClick', 'settings', 'sgpLoad',
  'sgpShown', 'sgpLegTxt', 'SGP_MINE_MAX', 'gradeSgp', 'sgpTally', 'sgpSuggest', 'sgpSimFor', 'sgpCombo', 'sgpDemon', 'sgpDemonOut', 'DEMON_FLOOR', 'DEMON_MAX', 'DEMON_MIN', 'betRelation',
  'againstRel', 'sgpCardHtml', 'sgpTeaser', 'sgpLearn', 'sgpRecLine', 'sgpResHtml', 'CSS', 'slipItems', 'slipTogether', 'slipCopyTxt', 'slipHtml', 'headHtml', 'sgpPriceMine', 'oneIn',
  'SGP_KGRID', 'SGP_PAD', 'SGP_SURE', 'sgpPropsLine', 'pctTxt', 'settleOf', 'DEMON_TOP', 'sgpStoreKey'];
const nets = [];
const fetch = (u, o) => { nets.push([(o && o.method) || 'GET', String(u)]); return new Promise(() => {}); };
const clip = [];
const mkStore = (extra = {}) => ({ settings: { minConf: T, learn: true }, ...extra });
const S0 = load(NAMES, mkStore(), { fetch });
const { FX, moment, build } = require('./_sgp_fx')(S0, T);
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const EMOJI = /\p{Extended_Pictographic}/u;
const deep = x => JSON.parse(JSON.stringify(x));
const tap = (X, act, data = {}) => X.onClick({ target: { closest: () => ({ dataset: { act, ...data }, closest: () => null, getAttribute: k => data[k] ?? null }) } });
const GAME = (id, A, H, hrs) => ({ id, sport: 'nba', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: A, name: A }, homeTeam: { id: 2, key: H, name: H }, dateTime: new Date(Date.now() + hrs * 3600e3).toISOString(), awayTeamScore: 0, homeTeamScore: 0 });

const built = {}; for (const sp of Object.keys(FX)) built[sp] = build(S0, moment(FX[sp]()));
const PRE = { ...deep(built.nba.saved), kind: 'pre', bar: T, sport: 'nba', at: Date.now() - 600000 };
function screen(store = mkStore(), o = {}) {
  const X = load(NAMES, store, { clipboard: t => clip.push(t), fetch });
  const rec = o.rec || PRE, key = o.key || `${rec.sport}:7`;
  Object.assign(X.cur, { sport: rec.sport, key, gameId: +key.split(':')[1], game: o.game || GAME(7, 'BOS', 'DAL', 3), gameAt: Date.now(), data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null, livePeriods: null, boxAt: Date.now() });
  X.view.lmode = 'pre'; X.view.tab = 'team';
  X.show = tab => { X.view.lmode = 'pre'; X.view.tab = tab; X.view.userTab = true; return String(X.predHtml()); };
  return X;
}

(async () => {
  // ── 1. the demon combo: made with every reading, beside the suggestions, never in them ───────────────────────────────────────────
  {
    for (const [sp, b] of Object.entries(built)) {
      const D = b.out.demon || [], leg = r => b.out.leg[r];
      check(`${sp}: the demon combo is made (w 'demon', id "d:…", ${S0.DEMON_MIN}–${S0.DEMON_MAX} legs, together ${S0.DEMON_FLOOR}%+, lift ≥ 1, every leg at the bar and under ${S0.SGP_SURE}%)`,
        D.length >= 1 && D.every(x => x.w === 'demon' && /^d:/.test(x.id) && x.size === x.legs.length && x.size >= S0.DEMON_MIN && x.size <= S0.DEMON_MAX && x.c >= S0.DEMON_FLOOR && x.lift >= 1 && x.legs.every(r => leg(r) && leg(r).c >= T && leg(r).c < S0.SGP_SURE)),
        D.map(x => `${x.id} ${x.size} ${x.c}% ×${x.lift}`));
      check(`${sp}: …its chance is the reading's own simulation of those legs; the all-legs one first, the Yes-side one (y 1) after it when it differs; no κ grid (never fitted)`,
        D.every(x => { const sim = S0.sgpSimFor(b.saved), f = S0.sgpCombo(sim, x.legs); return f && f.c === x.c && x.kg === null; }) && (D.length < 2 || (D[1].y === 1 && D[0].id !== D[1].id)), D.map(x => [x.c, x.y]));
      check(`${sp}: …never among the suggestions (≤ 8, at most 4 legs — 1.32's list as it was)`, !(b.out.list || []).some(x => x.w === 'demon' || /^d:/.test(x.id)) && b.out.list.length <= 8 && b.out.list.every(x => x.size <= 4));
    }
    const b = built.nba, sim = S0.sgpSimFor(b.saved), out = b.out;
    const cands = out.ok.filter(r => out.leg[r].c < S0.SGP_SURE && out.leg[r].c >= T).sort((x, y) => out.leg[y].c - out.leg[x].c).slice(0, 40);
    check('the suggestions with the demon searched are exactly the suggestions without it', JSON.stringify(S0.sgpSuggest(cands, sim, T)) === JSON.stringify(S0.sgpSuggest(cands, sim, T, {})));
    // an exhaustive check on six legs (every 4 fits the beam): the most legs grown a leg at a time under the rules, 10%+, the likeliest of them
    const six = cands.slice(0, 6), dem = {}; S0.sgpSuggest(six, sim, T, dem);
    const L = r => sim.legs.get(r), compat = (x, y) => { const a = L(x), c = L(y); if (a.q === c.q || (a.v === c.v && a.dir === c.dir)) return false; let rr = null; try { rr = S0.betRelation(a.b, c.b); } catch { rr = null; } return !S0.againstRel(rr); };
    const ok = refs => { const x = S0.sgpCombo(sim, refs); return x && x.p > 0 && x.lift >= 1 && x.cond < S0.SGP_PAD ? x : null; };
    const subsets = (arr, k) => (k === 0 ? [[]] : arr.length < k ? [] : [...subsets(arr.slice(1), k - 1).map(s => [arr[0], ...s]), ...subsets(arr.slice(1), k)]);
    const valid = new Map(); let best = null;
    for (let n = 2; n <= 6; n++) for (const s of subsets(six, n)) {
      if (!s.every((r, i) => s.slice(i + 1).every(q => compat(r, q)))) continue;
      const x = ok(s); if (!x) continue;
      if (n >= 3 && !s.some(r => valid.has(s.filter(q => q !== r).slice().sort().join('+')))) continue; // (grown from a combo that kept the rules)
      if (n >= 5 && x.c < S0.DEMON_FLOOR) continue;
      valid.set(s.slice().sort().join('+'), x);
      if (n >= S0.DEMON_MIN && x.c >= S0.DEMON_FLOOR && (!best || n > best.n || (n === best.n && (x.c > best.x.c || (x.c === best.x.c && x.lift > best.x.lift))))) best = { n, s, x };
    }
    // (1.36 review: and a long shot — under DEMON_TOP% — the likeliest of the most legs that is; none when the most legs come in more often)
    const atMost = best ? [...valid.entries()].filter(([k, x]) => k.split('+').length === best.n && x.c >= S0.DEMON_FLOOR).map(([, x]) => x).sort((a, b) => b.c - a.c || b.lift - a.lift) : [], exp = atMost.find(x => x.c < S0.DEMON_TOP) || null;
    check('…on six legs, checked every way: the demon is the most legs grown under the rules and still 10%+, the likeliest of them under 50%', exp ? !!dem.all && dem.all.legs.length === best.n && dem.all.c === exp.c : !dem.all, [dem.all && dem.all.legs, best && best.s, exp && exp.c]);
    const few = cands.slice(0, 4), d3 = {}; S0.sgpSuggest(few, sim, T, d3);
    check('…four lines at the bar: no demon (it needs five — more legs than any suggestion)', !d3.all && !d3.yes);
  }

  // ── 2. on the panel: the Combos tab's fire card, the teaser's line, Build from this, Copy legs ─────────────────────────────────────
  {
    const X = screen(), dm = X.sgpDemon(PRE), hs = X.show('sgp'), txt = strip(hs);
    check('the Combos tab shows the demon first — "Demon combo · N legs", together in its grade\'s colour, "about 1 in N", its legs — before Your combo',
      !!dm && txt.indexOf(`Demon combo · ${dm.size} legs`) >= 0 && txt.indexOf(`Demon combo · ${dm.size} legs`) < txt.indexOf('Your combo') && new RegExp(`together <b class="g-[a-f]">${dm.c}%</b> — about 1 in ${Math.round(100 / dm.c)}`).test(hs), txt.slice(0, 300));
    const card = hs.split('<div class="best sgp').slice(1).find(x => x.includes('class="fire"')) || '';
    check('…its card: class demon with its flame, the fire-coloured words, "a long shot by design", the reading\'s own numbers — no emoji, no odds, no price', /^[^"]* demon"/.test(card) && /<span class="fire">Demon combo · \d+ legs<\/span>/.test(card) && /a long shot by design, from the reading's own numbers/.test(strip(card)) && !EMOJI.test(card) && !/odds|value|fair|payout|price/i.test(strip(card)) && !odd(card), strip(card).slice(0, 300));
    check('…with ⚙\'s "as Kalshi\'s combos list them" on: the Yes-side demon; off: the all-legs one', (() => { const L = PRE.sgp.demon; const on = X.sgpDemon(PRE); X.settings.sgpYes = false; const off = X.sgpDemon(PRE); X.settings.sgpYes = true; return on === L.find(x => x.y) && off === L[0]; })());
    const ts = String(X.sgpTeaser(PRE));
    check('the teaser under Top picks has the demon\'s line: "Demon combo: N legs · about 1 in N · See it ›" (to the Combos tab), no emoji', new RegExp(`<span class="fire">Demon combo</span>: ${dm.size} legs · about 1 in ${Math.round(100 / dm.c)} · <button class="lnk" data-tab="sgp">See it ›</button>`).test(ts) && !EMOJI.test(ts), ts);
    tap(X, 'sgpFrom', { id: dm.id });
    const st = X.sgpLoad(), mine = st.combos.find(c => c.id === st.open);
    check('"Build from this" on the demon: your combo holds its legs, all of them, at the same chance', !!mine && mine.legs.length === dm.size && mine.legs.every((l, i) => l.ref === dm.legs[i]) && mine.c === dm.c, mine && [mine.legs.length, mine.c, dm.c]);
    clip.length = 0; tap(X, 'sgpCopy', { id: dm.id, w: 'sug' }); await new Promise(r => setTimeout(r, 30));
    check('"Copy legs" on the demon: its legs as an exchange lists them', clip.length === 1 && clip[0].split('\n').length === dm.size + 2 && /same-game combo, \d+ legs/.test(clip[0]), clip[0]);
  }

  // ── 3. graded apart, never in κ; Results and 📈 ────────────────────────────────────────────────────────────────────────────────────
  {
    const t = S0.sgpTally({ rows: [{ id: 'd:a+b+c+d', w: 'demon', n: 4, refs: ['T1', 'T2', 'T3', 'T4'], c: 14, ind: 6, kg: null, done: 'won', legs: ['won', 'won', 'won', 'won'] }, { id: 'a+b', w: 'best', n: 2, refs: ['T1', 'T2'], c: 64, ind: 60, kg: [64, 64, 64, 64, 64, 64, 64], done: 'lost', legs: ['won', 'lost'] }] });
    check('the tally keeps the demon apart: demon 1-0, the panel\'s at your bar 0-1', t.demon.w === 1 && t.demon.l === 0 && t.sug.w === 0 && t.sug.l === 1, t);
    const h = strip(S0.sgpResHtml(t, PRE));
    check('…Results: "demon 1-0" beside the panel\'s record, its row headed Demon', /the panel's 0-1 at your bar .*· demon 1-0/.test(h) && /✓ Demon · 4 legs/.test(h), h);
    check('…a tally made before 1.36 (no demon) still draws', (() => { try { const o = deep(t); delete o.demon; return typeof S0.sgpResHtml(o, PRE) === 'string'; } catch { return false; } })());
    const Ld = {}; S0.sgpLearn(Ld, { rows: [{ id: 'd:x', w: 'demon', n: 6, refs: [], c: 12, ind: 3, kg: [12, 12, 12, 12, 12, 12, 12], done: 'lost', legs: [] }], live: false }, 'pre', null);
    check('the learner: the demon its own record (demon 0-1), never the panel\'s pre-game record and never the κ fit', Ld.sgp.demon && Ld.sgp.demon.l === 1 && !Ld.sgp.pre && !(Ld.sgp.kll && Ld.sgp.kll.pre), Ld.sgp);
    check('…📈 says it: "demon combos 0-1 (said 12% on average — long shots by design)"', /demon combos 0-1 \(said 12% on average — long shots by design\)/.test(S0.sgpRecLine(Ld)), S0.sgpRecLine(Ld));
  }

  // ── 4. the fire: one keyframes, stopped under "reduce motion", only while the combo is open ─────────────────────────────────────────
  {
    const css = S0.CSS;
    check('the flame is CSS only: @keyframes flame, layered gradients behind the card\'s words, only while the combo is open', /@keyframes flame \{/.test(css) && /\.best\.sgp\.demon:not\(\.s-won\):not\(\.s-lost\):not\(\.s-mid\)::before/.test(css) && /\.best\.sgp\.demon > \* \{ position: relative; z-index: 1; \}/.test(css));
    check('…stopped with "reduce motion"', /@media \(prefers-reduced-motion: reduce\) \{ \.best\.sgp\.demon::before, \.best\.sgp\.demon::after \{ animation: none !important; \} \}/.test(css));
    check('"1 in N" from the reading\'s own chance', S0.oneIn(12) === 'about 1 in 8' && S0.oneIn(49) === 'about 1 in 2' && S0.oneIn(0) === '');
  }

  // ── 5. my slip: the combo you built last in each game, across games ─────────────────────────────────────────────────────────────────
  {
    const now = Date.now(), bN = built.nba, bS = built.soccer;
    const recN = { ...deep(bN.saved), kind: 'pre', bar: T, sport: 'nba', at: now - 600000, start: now + 2 * 3600e3, label: 'BOS @ DAL' };
    const recS = { ...deep(bS.saved), kind: 'pre', bar: T, sport: 'soccer', at: now - 500000, start: now + 3600e3, label: 'ARS @ CHE' };
    const pickC = (b, n) => b.out.list.find(x => x.size === n) || b.out.list[0];
    const cN = pickC(bN, 2), cS = pickC(bS, 3);
    const combo = (id, rec, x) => ({ id, slot: 'pre', at: rec.at, legs: x.legs.map(r => ({ ref: r, c: rec.sgp.leg[r].c })), c: x.c, ind: x.ind, lift: x.lift, weak: null, weakP: null, tie: null, made: now, ed: now });
    const store = mkStore({ 'pred:nba:11': recN, 'pred:soccer:12': recS, 'sgp:nba:11': { v: 1, open: 'u1', combos: [combo('u1', recN, cN)], fz: {} }, 'sgp:soccer:12': { v: 1, open: 'u2', combos: [combo('u2', recS, cS)], fz: {} } });
    const X = screen(store, { rec: recN, key: 'nba:11', game: GAME(11, 'BOS', 'DAL', 2) });
    nets.length = 0;
    const items = X.slipItems();
    check('the slip lists each game\'s open combo, the soonest start first (the soccer game, then the one on screen)', items.length === 2 && items[0].key === 'soccer:12' && items[1].key === 'nba:11' && items[0].c.legs.length === cS.legs.length && items[1].c.legs.length === cN.legs.length, items.map(x => x.key));
    const P = X.slipTogether(items);
    check('…together: each game\'s legs counted together by its own reading, the games multiplied', Math.abs(P - (cN.c * cS.c) / 100) < 1e-9, [P, cN.c, cS.c]);
    const hd = String(X.headHtml()), nLegs = cN.legs.length + cS.legs.length;
    check(`the head has "Slip ${nLegs}" (its open legs across games) beside 🎯`, new RegExp(`data-act="slipHead"[^>]*>Slip ${nLegs}</button><button class="pin[^"]*" data-act="pickHead"`).test(hd), hd.slice(-500));
    const sh = String(X.slipHtml()), st = strip(sh);
    check('the slip\'s view: "My slip · N legs across 2 games", the whole slip together with its chance, each game a card with its legs, × and "Remove from my slip"',
      st.includes(`My slip · ${nLegs} legs across 2 games`) && /The whole slip · together \d+(\.\d)?%/.test(st) && st.includes('ARS @ CHE') && st.includes('BOS @ DAL') && (sh.match(/data-act="slipDel"/g) || []).length === nLegs && (sh.match(/data-act="slipClr"/g) || []).length === 2 && !odd(sh) && !/odds|value|fair price/i.test(st.replace('No odds, no prices.', '')), st.slice(0, 400));
    check('…"Its combos ›" only on the game on screen; Copy all and Done on top', (sh.match(/Its combos ›/g) || []).length === 1 && /data-act="slipCopy"/.test(sh) && /data-act="slipClose"/.test(sh));
    clip.length = 0; tap(X, 'slipCopy'); await new Promise(r => setTimeout(r, 30));
    check('Copy all: the whole slip, then each game\'s legs as an exchange lists them', clip.length === 1 && new RegExp(`^My slip — ${nLegs} legs across 2 games, together `).test(clip[0]) && clip[0].includes('ARS @ CHE — same-game combo') && clip[0].includes('BOS @ DAL — same-game combo'), clip[0]);
    // × on the game NOT on screen: its own store changes, repriced from its own reading; the other game's store doesn't
    const beforeN = JSON.stringify(X.sgpLoad('sgp:nba:11'));
    const gone = cS.legs[cS.legs.length - 1];
    tap(X, 'slipDel', { k: 'sgp:soccer:12', id: 'u2', r: gone });
    const after = X.sgpLoad('sgp:soccer:12').combos.find(c => c.id === 'u2'), left = cS.legs.filter(r => r !== gone);
    const px = left.length >= 2 ? X.sgpPriceMine(recS, left) : null;
    check('× on another game\'s leg: taken out in that game\'s store and its combo priced again from its own reading', !!after && after.legs.length === left.length && after.legs.every((l, i) => l.ref === left[i]) && (left.length < 2 ? after.c === null : after.c === px.c), after && [after.legs.map(l => l.ref), after.c, px && px.c]);
    check('…the game on screen\'s combo untouched', JSON.stringify(X.sgpLoad('sgp:nba:11')) === beforeN);
    tap(X, 'slipClr', { k: 'sgp:nba:11', id: 'u1' });
    const n2 = X.sgpLoad('sgp:nba:11');
    check('Remove from my slip: that game\'s combo set aside (a tombstone, so another tab can\'t bring it back), the slip one game', !!n2.combos.find(c => c.id === 'u1').rm && n2.open === null && X.slipItems().length === 1);
    check('…nothing asked of Real or anyone else through all of it', nets.length === 0, nets);
    // settled and kept a day; a day on, gone
    const st2 = X.sgpLoad('sgp:soccer:12'); st2.combos[0].res = { done: 'won', legs: st2.combos[0].legs.map(() => 'won'), at: Date.now() };
    const X2 = screen(mkStore({ 'pred:soccer:12': recS, 'sgp:soccer:12': st2 }), { rec: recN, key: 'nba:11' });
    const h2 = String(X2.slipHtml());
    check('a game\'s combo once graded: its legs ✓, no ×, the whole slip "✓ Won", and the head counts no open leg', /<span class="res win">✓<\/span>/.test(h2) && !/data-act="slipDel"/.test(h2) && strip(h2).includes('✓ Won — every game\'s legs came in.') && !/data-act="slipHead"/.test(String(X2.headHtml())), strip(h2).slice(0, 300));
    st2.combos[0].res.at = Date.now() - 25 * 3600e3;
    const X3 = screen(mkStore({ 'pred:soccer:12': recS, 'sgp:soccer:12': st2 }), { rec: recN, key: 'nba:11' });
    check('…a day after it was settled, out of the slip', X3.slipItems().length === 0 && strip(X3.slipHtml()).includes('Nothing in your slip yet'));
    // the head's chip opens and closes it; 🎯 over it closes it
    const X4 = screen(store, { rec: recN, key: 'nba:11' });
    tap(X4, 'slipHead'); const on = X4.view.slip === true; tap(X4, 'slipHead'); const off = X4.view.slip === false;
    tap(X4, 'slipHead'); try { tap(X4, 'pickHead'); } catch { /* the picker's own set-up */ }
    check('the head\'s Slip chip opens and closes the slip; 🎯 over it closes it', on && off && X4.view.slip === false);
  }

  // ── 6. the review's findings ───────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    // the demon: more legs than any suggestion and a long shot — never one of the 4-leg suggestions shown and graded twice (soccer at half
    // time at the default bar, NBA / soccer at 83, MLB at 65 made one), never "about 1 in 2" for a 69% chance
    const bad = [], seen = { n: 0 };
    for (const sp of Object.keys(FX)) for (const fl of [null, 0.5]) for (const T2 of [55, 60, 65, 75, 83]) {
      const b = build(S0, fl == null ? moment(FX[sp]()) : moment(FX[sp](), fl), { T: T2 }), sugs = new Set((b.out.list || []).map(x => x.legs.slice().sort().join('+')));
      for (const d of b.out.demon || []) { seen.n++; if (d.size <= 4 || d.legs.length <= 4 || d.c >= S0.DEMON_TOP || d.c < S0.DEMON_FLOOR || sugs.has(d.legs.slice().sort().join('+'))) bad.push(`${sp} ${fl ?? 'pre'} bar ${T2}: ${d.size} legs ${d.c}%`); }
    }
    check(`the demon is 5+ legs, under ${S0.DEMON_TOP}% and never a suggestion's legs — every fixture, pre-game and at half time, bars 55 to 83 (${seen.n} demons)`, !bad.length && seen.n > 0, bad);
    check('…"about 1 in N" only for a long shot (none at 50%+)', S0.oneIn(69) === '' && S0.oneIn(50) === '' && S0.oneIn(25) === 'about 1 in 4');
    // the demon's edge: orange only while open — settled, the won / lost edge every combo card shows
    const css = S0.CSS;
    check('the demon\'s orange edge only while it is open (a settled one shows how it ended)', /\.best\.sgp\.demon:not\(\.s-won\):not\(\.s-lost\):not\(\.s-mid\) \{ border-color: [^}]*border-left-color: #ff6a1a; \}/.test(css) && !/\.best\.sgp\.demon \{[^}]*border-left-color/.test(css));
    // the Props tab: your combo and the builder's words — never the demon's line
    const X = screen(); X.view.sgpMsg = { key: X.cur.key, at: Date.now(), list: [{ html: 'x' }] };
    const pl = String(X.sgpPropsLine(PRE));
    check('the Props tab\'s line never carries the demon\'s ("Props has no Top picks")', !!X.sgpDemon(PRE) && !/Demon combo/.test(pl) && /sgpmsg/.test(pl), pl);
    // Build from this on a 6+-leg demon: a leg taken out can be put back
    const dm = X.sgpDemon(PRE); tap(X, 'sgpFrom', { id: dm.id });
    const c0 = X.sgpLoad().combos.find(c => c.id === X.sgpLoad().open), out1 = dm.legs[0];
    tap(X, 'sgpAdd', { r: out1, on: '1', id: c0.id });
    const c1 = X.sgpLoad().combos.find(c => c.id === c0.id);
    tap(X, 'sgpAdd', { r: out1, on: '0', id: c0.id });
    const c2 = X.sgpLoad().combos.find(c => c.id === c0.id);
    check(`…Build from this on a ${dm.size}-leg demon, a leg taken out and put back: ${dm.size} legs again (never "holds up to 6")`, dm.size > 6 ? c1.legs.length === dm.size - 1 && c2.legs.length === dm.size : c2.legs.length === dm.size, [dm.size, c1 && c1.legs.length, c2 && c2.legs.length, JSON.stringify(X.view.sgpMsg && X.view.sgpMsg.list)]);
    // the Results tab's rows: the suggestions, yours, then the demons — none of yours cut for a demon; a lone leg of yours ends too
    const bF = built.nfl, sav = { ...deep(bF.saved), kind: 'pre', bar: T, sport: 'nfl', at: 1700000000000 };
    const sug = sav.sgp.list, legsOf = x => x.legs.map(r => ({ ref: r, c: sav.sgp.leg[r].c }));
    const mineC = [0, 1, 2, 3].map(i => ({ id: 'm' + i, slot: 'pre', at: sav.at, legs: legsOf(sug[i % sug.length]), c: sug[i % sug.length].c, made: Date.now(), ed: Date.now() }));
    const lone = { id: 'one', slot: 'pre', at: sav.at, legs: [{ ref: sug[0].legs[0], c: sav.sgp.leg[sug[0].legs[0]].c }], c: null, made: Date.now(), ed: Date.now() };
    const XG = screen(mkStore({ 'sgp:nfl:7': { v: 1, open: 'one', combos: [...mineC, lone], fz: {} } }), { rec: sav, key: 'nfl:7' });
    const fin = { id: 7, sport: 'nfl', status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 24, homeTeamScore: 20, awayTeamId: 1, homeTeamId: 2 };
    const gsg = XG.gradeSgp(sav, 'nfl', fin, { playerBoxScores: [], gameBoxScore: { teamBoxScores: [], periods: [] } }, false, [], 'nfl:7');
    const ws = (gsg?.rows || []).map(x => x.w), lastMine = ws.lastIndexOf('mine'), firstDem = ws.indexOf('demon'), tal = XG.sgpTally(gsg);
    check(`gradeSgp's rows: the suggestions, yours, then the demons (${sug.length} + 4 + ${(sav.sgp.demon || []).length}) — the Results tab's 12 keep all four of yours`, firstDem > lastMine && tal.rows.filter(x => x.w === 'mine').length === 4, ws);
    const nDem = (sav.sgp.demon || []).length;
    check(`…and the demons stay in the tally's rows past the 12 (${nDem} of them, with ${sug.length} suggestions and 4 of yours) — their card, teaser and Results row read them there`, nDem >= 1 && tal.rows.filter(x => x.w === 'demon').length === nDem && (sav.sgp.demon || []).every(d => tal.rows.some(x => x.id === d.id)), tal.rows.map(x => x.w));
    const loneAfter = XG.sgpLoad('sgp:nfl:7').combos.find(c => c.id === 'one');
    check('…a lone leg of yours (a game\'s one ＋ in my slip) gets its end in the store — never a row, never counted', !!loneAfter.res && Array.isArray(loneAfter.res.legs) && loneAfter.res.legs.length === 1 && !ws.some((w, i) => gsg.rows[i].id === 'one'), loneAfter.res);
    // the panel's own prop lines settle off screen (settleOf's lines), so a slip leg on one ends
    const sv0 = o => Object.entries(o).map(([label, value]) => ({ label, value }));
    const sRec = { sport: 'nba', at: 1, names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, pred: { projected_points: { away: 110, home: 112 }, team_picks: [], player_props: [] },
      gen: { team: [], props: [{ player: 'Pascal Siakam', team: 'IND', market: 'Points', line: '20.5', pick: 'over', confidence: 70, projection: 23, alt_line: 'Over 16.5', alt_confidence: 85 }] } };
    const sFin = { ...fin, sport: 'nba', awayTeamScore: 108, homeTeamScore: 112 };
    const se = S0.settleOf(sRec, 'nba', sFin, { playerBoxScores: [{ teamId: 1, playerId: 'PS', player: { firstName: 'Pascal', lastName: 'Siakam' }, statValues: sv0({ min: 36, pts: 25 }) }], gameBoxScore: { teamBoxScores: [], periods: [] } }, true);
    check('settleOf settles the panel\'s own prop lines too (gP1, gP1A) — a slip leg on one ends off screen', se && se.lines && se.lines.gP1 === 'won' && se.lines.gP1A === 'won', se && se.lines);
    check('…pctTxt never "0.0%": 0.0113 → 0.011%, 0.5 → 0.5%, tiny → under 0.001%', S0.pctTxt(0.0113) === '0.011%' && S0.pctTxt(0.5) === '0.5%' && S0.pctTxt(0.00001) === 'under 0.001%' && S0.pctTxt(42.4) === '42%');
  }
  // ── 7. my slip after the review: Real's ISO start, Remove, a stale ×, a game not played, the right reading, the picker kept ───────────
  {
    const now = Date.now(), bN = built.nba, bS = built.soccer;
    const recN = { ...deep(bN.saved), kind: 'pre', bar: T, sport: 'nba', at: now - 600000, start: new Date(now + 2 * 3600e3).toISOString(), label: 'BOS @ DAL' };
    const recS = { ...deep(bS.saved), kind: 'pre', bar: T, sport: 'soccer', at: now - 500000, start: new Date(now + 3600e3).toISOString(), label: 'ARS @ CHE' };
    const pickC = (b, n) => b.out.list.find(x => x.size === n) || b.out.list[0];
    const cN = pickC(bN, 2), cS = pickC(bS, 3);
    const combo = (id, rec, x, ed = now) => ({ id, slot: 'pre', at: rec.at, legs: x.legs.map(r => ({ ref: r, c: rec.sgp.leg[r].c })), c: x.c, ind: x.ind, lift: x.lift, weak: null, weakP: null, tie: null, made: ed, ed });
    const mk = () => mkStore({ 'pred:nba:11': deep(recN), 'pred:soccer:12': deep(recS), 'sgp:nba:11': { v: 1, open: 'u1', combos: [combo('old', recN, pickC(bN, 3), now - 60000), combo('u1', recN, cN)], fz: {} }, 'sgp:soccer:12': { v: 1, open: 'u2', combos: [combo('u2', recS, cS)], fz: {} } });
    const X = screen(mk(), { rec: recN, key: 'nba:11', game: GAME(11, 'BOS', 'DAL', 2) });
    const items = X.slipItems(), sh = strip(X.slipHtml());
    check('a reading\'s start as Real\'s ISO string (as run() saves it): the soonest first, each card with its start time', items.length === 2 && items[0].key === 'soccer:12' && items[0].start > 0 && /ARS @ CHE · Soccer · \S/.test(sh) && !/NaN/.test(sh), [items.map(x => [x.key, x.start]), sh.slice(0, 300)]);
    const Xo = screen(mkStore({ 'pred:soccer:12': { ...deep(recS), start: new Date(now - 4 * 864e5).toISOString() }, 'sgp:soccer:12': { v: 1, open: 'u2', combos: [combo('u2', recS, cS)], fz: {} } }), { rec: recN, key: 'nba:11' });
    check('…a game started four days ago and never settled is out (the 3-day cut reads the ISO start)', Xo.slipItems().length === 0);
    // Remove takes the game out — the older combo kept of it doesn't take the place; touching a combo of it again brings it back
    tap(X, 'slipClr', { k: 'sgp:nba:11', id: 'u1' });
    const after = X.slipItems();
    check('Remove from my slip: the game is out — its older kept combo doesn\'t take the place, and isn\'t deleted', after.length === 1 && after[0].key === 'soccer:12' && !X.sgpLoad('sgp:nba:11').combos.find(c => c.id === 'old').rm, after.map(x => [x.key, x.c.id]));
    const stN = X.sgpLoad('sgp:nba:11'); stN.combos.find(c => c.id === 'old').ed = Date.now() + 5;
    check('…a combo of that game touched again brings it back', (() => { const st0 = mk(); st0['sgp:nba:11'] = stN; const X3 = screen(st0, { rec: recN, key: 'nba:11' }); return X3.slipItems().some(x => x.key === 'nba:11' && x.c.id === 'old'); })());
    // × from a view drawn before the game was reviewed changes nothing
    const stG = mk(); stG['pred:soccer:12'] = { ...deep(recS), graded: { at: now, picks: [] } };
    const XS = screen(stG, { rec: recN, key: 'nba:11' }), b4 = JSON.stringify(XS.sgpLoad('sgp:soccer:12'));
    tap(XS, 'slipDel', { k: 'sgp:soccer:12', id: 'u2', r: cS.legs[0] });
    check('× on a game already reviewed (a view drawn before it was) changes nothing', JSON.stringify(XS.sgpLoad('sgp:soccer:12')) === b4);
    // a game not played: void, out of the whole, never "the rest won"
    const stV = mkStore({ 'pred:soccer:12': { ...deep(recS), graded: { at: now, void: true } }, 'sgp:soccer:12': { v: 1, open: 'u2', combos: [combo('u2', recS, cS)], fz: {} } });
    const XV = screen(stV, { rec: recN, key: 'nba:11' }), hv = strip(XV.slipHtml());
    check('a game not played: "= Void — none of it counted", never "the rest won", no chance for the whole', /= Void — none of it counted/.test(hv) && !/the rest won/.test(hv) && !/together \d/.test(hv.split('The whole slip')[1].split('·')[1] || ''), hv.slice(0, 400));
    const stW = mk(); stW['pred:soccer:12'] = { ...deep(recS), graded: { at: now, void: true } }; const sN = stW['sgp:nba:11']; sN.combos.find(c => c.id === 'u1').res = { done: 'won', legs: cN.legs.map(() => 'won'), at: now };
    const XW = screen(stW, { rec: recN, key: 'nba:11' }), hw = strip(XW.slipHtml());
    check('…beside a game won: "Not a whole slip — a game didn\'t count …; the rest won.", the whole slip\'s chance that game\'s alone', /Not a whole slip — a game didn't count \(not played, or every leg pushed\); the rest won\./.test(hw) && new RegExp(`The whole slip · together ${Math.round(cN.c)}%`).test(hw), hw.slice(0, 400));
    // "Its combos ›": the Combos tab of the reading the combo is on
    const LIVE = { ...deep(recN), kind: 'live', at: now - 60000 };
    const XL = screen(mk(), { rec: recN, key: 'nba:11', game: GAME(11, 'BOS', 'DAL', 2) }); XL.cur.preds.live = LIVE; XL.cur.data = LIVE; XL.view.lmode = null;
    const hl = String(XL.slipHtml());
    check('"Its combos ›" names the reading the combo is on (data-slot="pre")', /data-act="slipClose" data-to="sgp" data-slot="pre"/.test(hl));
    tap(XL, 'slipClose', { to: 'sgp', slot: 'pre' });
    check('…and opens that reading\'s Combos tab (the pre-game one, not the live reading on screen)', XL.view.tab === 'sgp' && XL.view.which === 'pre' && XL.cur.data === recN && XL.view.slip === false);
    check('…before the game, nothing pinned: no Pre-game mode left to keep the Live board away once it starts', XL.view.lmode === null || XL.view.lmode === undefined, XL.view.lmode);
    const XO = screen(mk(), { rec: recN, key: 'nba:11', game: { ...GAME(11, 'BOS', 'DAL', -1), status: 'inprogress', period: 2, timeRemainingMinutes: 5, timeRemainingSeconds: 0 } }); XO.cur.preds.live = LIVE; XO.cur.data = LIVE; XO.view.lmode = null;
    tap(XO, 'slipClose', { to: 'sgp', slot: 'pre' });
    check('…with the game on, the Pre-game view is what it opens', XO.view.lmode === 'pre' && XO.view.which === 'pre' && XO.view.tab === 'sgp', XO.view.lmode);
    // the slip over 🎯's picker: Done goes back to it, its choice kept
    const XP = screen(mk(), { rec: recN, key: 'nba:11' }); XP.view.pick = { day: 'today', sport: 'nba', sel: ['nba:1', 'nba:2'] };
    tap(XP, 'slipHead'); const onP = XP.view.slip === true && !!XP.view.pick; tap(XP, 'slipClose');
    check('the slip opened over 🎯\'s picker keeps its choice — Done goes back to it', onP && XP.view.slip === false && XP.view.pick && XP.view.pick.sel.length === 2);
    for (const [w, v] of [['pick', { day: 'today', sport: 'nba', sel: ['nba:1'] }], ['multi', 'someid']]) {
      const XQ = screen(mk(), { rec: recN, key: 'nba:11' }); XQ.view[w] = v; tap(XQ, 'slipHead'); tap(XQ, 'slipClose', { to: 'sgp', slot: 'pre' });
      check(`…but "Its combos ›" over ${w === 'pick' ? '🎯\'s picker' : 'a games list'} goes to the game's Combos tab, the ${w === 'pick' ? 'picker' : 'list'} closed`, XQ.view.slip === false && !XQ.view.pick && !XQ.view.multi && XQ.view.tab === 'sgp', { pick: XQ.view.pick, multi: XQ.view.multi, tab: XQ.view.tab });
    }
  }
  done();
})();
