// 1.51 — the quick items of the user's batch (the first 25 of 100) and the v1.49.0 report:
//   §1 (item 5: "live projection numbers are really current pace/path and can swing ±15 in 20 minutes … don't label them projections")
//      a live line's number says "on track for" — the cards, the tiles, the gauge's card, the Projections tab's live cells
//   §2 (item 4: "the likely range updates live, continuously reducing / adjusting, and stays accurate") — a line drawn again with
//      another band slides from the band it showed to the new one (the words step, the shading glides); the band itself is unchanged
//   §3 (item 12: "remove the show fewer / more at the bottom; show everything") — every card, every line on the Live board
//   §4 (item 3: "recently used filter chips move to the front")
//   §5 (item 19: "high hit rate / very rare to miss lines … get their own section — don't remove them; exclude them from combos and the
//      tiles") — lines read at 90%+ (not a plain who-wins pick) in "Rarely miss", out of the Spread / Total tiles and the combos' legs
//   §6 (item 13: the games list folds once another game is chosen; item 15: no pin — the panel always stays on screen)
//   §7 the v1.49.0 report: the review told each side's clean sheet; the NBA's own feed off for the version once it never answered in a
//      session; a draw-no-bet market never a combo leg; the asks of that report the 1.50 rows didn't read
//   node tests/v151_unit.js
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(process.env.V151_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const has = n => new RegExp(`\\b${n}\\b`).test(SRC);
const opt = (names, extra) => names.filter(n => has(n.replace(/^~/, ''))).concat(extra || []);

const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 44, value: '', get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); el.writes = (el.writes || 0) + 1; },
  addEventListener(t, f) { (this.ls = this.ls || []).push([t, f]); }, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const doc = () => { const r = mkEl(); return { title: '', createElement: () => ({ attachShadow: () => r, remove() {} }), documentElement: { contains: () => true, appendChild() {} } }; };

(async () => {
  // ============ 1. "on track for" ============
  {
    const S = load(['liveNumsHtml', 'cur'], { settings: { totalsHigh: false, minConf: 60 } }, { file: process.env.V151_FILE });
    S.cur.key = 'nba:1';
    const h = String(S.liveNumsHtml({ kind: 'count', have: 14, more: 9, secs: 1200, ticks: true, haveTxt: 'has 14', needTxt: 'needs 9 more', line: 22.5, dir: 'over', spread: { d: 'p', l: 9 }, tot: 2880 }));
    check('1. a live line\'s number says "on track for" — never "projected" (item 5: it is where the line is on track to end, not the reading\'s projection)', /on track for <b class="lp/.test(h) && !/projected/.test(h), strip(h));
    // (1.63.5: the Spread / Total tiles no longer carry a small "on track for" line — they list their lines and each one's chance now: tests/v1635_tile_unit.js)
    // (1.65.0 (a): liveNumsHtml takes a second argument, a prop's minutes and fouls — tests/v165a_unit.js)
    // (1.79.0 (R): and a fourth, the card's "Needs vs. Normal" — tests/v1790r_unit.js)
    check('…the Spread / Total tiles\' small line is gone (1.63.5): liveNumsHtml draws the cards\' line only', /function liveNumsHtml\(n0(?:, pm = null)?(?:, warn = '')?(?:, nv = null)?\) \{/.test(SRC) && !/if \(tile\) return/.test((i => SRC.slice(i, SRC.indexOf('\n  }\n', i)))(SRC.indexOf('  function liveNumsHtml('))) /* (1.98.0: read in liveNumsHtml's own body — since 1.97.0 the prices' strip (bk*) has a variable named tile of its own, and this check had failed on it ever since) */);
    check('…the gauge\'s card (Pace, the line as a whole, the dot) and the Projections tab\'s live legend and cells say it the same way', /\['On track for', `<b>\$\{esc\(vTxt\(proj\)\)\}<\/b>/.test(SRC) && /the dot: where it is on track to end/.test(SRC) && /Live — now › on track for/.test(SRC) && !/Live — now › projected/.test(SRC));
  }

  // ============ 2. the likely range glides ============
  {
    const S = load(opt(['bandGlide', 'GLIDE_GAP']), {}, { file: process.env.V151_FILE });
    if (typeof S.bandGlide !== 'function') check('2. bandGlide exists (the band slides between draws)', false, 'no bandGlide');
    else {
      const t0 = 1e12, k1 = { bk: 'b1', n: { kind: 'count', have: 10 } };
      const a = S.bandGlide(k1, [12, 20], t0);
      const k2 = { bk: 'b1', n: { kind: 'count', have: 10 } }, b0 = S.bandGlide(k2, [14, 19], t0 + 50), bMid = S.bandGlide(k2, [14, 19], t0 + 50 + 600), bEnd = S.bandGlide(k2, [14, 19], t0 + 50 + 6000);
      check('2. a band drawn again with another range starts from the one it showed (12–20) and slides to the new one (14–19) — never a jump', JSON.stringify(a.t) === '[12,20]' && Math.abs(b0.g[0] - 12) < 0.2 && Math.abs(b0.g[1] - 20) < 0.2 && bMid.g[0] > 12.3 && bMid.g[0] < 14 && bMid.g[1] < 19.9 && bMid.g[1] > 19 && JSON.stringify(bEnd.t) === '[14,19]', { b0: b0.g, mid: bMid.g, end: bEnd.t });
      check('…its words step through whole numbers (a count\'s band), never "12.3–19.9"', bMid.t.every(Number.isInteger), bMid.t);
      const k3 = { bk: 'b2', n: { kind: 'count', have: 10 } }; S.bandGlide(k3, [3, 9], t0);
      const k4 = { bk: 'b2', n: { kind: 'count', have: 10 } }, c0 = S.bandGlide(k4, [12, 18], t0 + 10);
      check('…a count\'s band never shows under what it has while it slides (has 10: a slide from 3–9 starts at 10)', c0.g[0] >= 10 && c0.t[0] >= 10, c0);
      const k5 = { bk: 'b3', n: { kind: 'count', have: 0 } }; S.bandGlide(k5, [2, 6], t0);
      const k6 = { bk: 'b3', n: { kind: 'count', have: 0 } }, d0 = S.bandGlide(k6, [4, 8], t0 + S.GLIDE_GAP + 1000);
      check('…a band last shown long ago (past GLIDE_GAP) starts where it is: no slide from an old one', JSON.stringify(d0.g) === '[4,8]', d0);
      check('…display only: tickCalm draws the slide (bandGlide) — bandOf / bandHold are untouched', /const bg = bandGlide\(k, k\.band\)/.test(SRC));
    }
  }

  // ============ 3–5. the cards: every line; recent chips first; the lines that rarely miss ============
  const NAMES = opt(['onClick', 'predHtml', 'cur', 'view', 'lbBuild', 'lbHtml', 'cardsHtml', 'sorted', 'mount', 'render', '~ui', 'findChipsHtml', 'chipUsed', 'chipRecent', 'nearSure', 'NEAR_SURE', 'headHtml', 'findSetQ']);
  const store = { settings: { totalsHigh: false, minConf: 60, auto: true, learn: true, dailyBudget: 3, open: true } };
  const S = load(NAMES, store, { doc: doc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)), file: process.env.V151_FILE });
  const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
  const T = (market, pick, confidence, team = 'game', counts = 'score', more = {}) => ({ market, pick, confidence, team, counts, reason: 'GOALS: r.', against: 'a', ...more });
  const GP = (i, mk, c) => ({ gen: 1, player: `Player${String.fromCharCode(65 + (i % 20))} Test${i}`, team: i % 2 ? 'LEC' : 'ATA', market: mk, line: `${(i % 3) + 0.5}`, pick: i % 2 ? 'under' : 'over', projection: (i % 3) + 1, range_low: 0, range_high: 4, confidence: c, reason: 'From the reading\'s projections', against: 'From the projection: 1' });
  const genProps = [...Array.from({ length: 16 }, (_, i) => GP(i, 'Shots', 66 + (i % 12))), ...Array.from({ length: 14 }, (_, i) => GP(i + 20, 'Assists', 64 + (i % 10)))];
  const rec = { at: Date.now() - 20 * 60000, ver: 'test', kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names, frac: 1, fracRaw: 1, bar: 60, live: null,
    pred: { summary: 'Tight game.', winner: { team: 'ATA', win_probability: 64, projected_score: 'ATA 2 - LEC 1' }, projected_points: { away: 1.6, home: 1.0 },
      team_picks: [T('Total Goals', 'Under 6.5', 95), T('Total Goals (alt)', 'Under 3.5', 80), T('Moneyline', 'ATA', 92, 'ATA'), T('Asian Handicap', 'LEC +2.5', 93, 'LEC'), T('Overtime', 'No', 97), T('LEC Team Total', 'Under 1.5', 74, 'LEC')],
      player_props: [{ player: 'Charles De Ketelaere', team: 'ATA', market: 'Shots', line: '1.5', pick: 'over', projection: 2.2, confidence: 66, reason: 'r', against: 'a' }, { player: 'Ademola Lookman', team: 'ATA', market: 'Goals', line: '0.5', pick: 'under', projection: 0.3, confidence: 91, reason: 'r', against: 'a' }],
      player_projections: [], poll_picks: [], key_factors: ['k'], risks: ['r'] },
    gen: { team: [{ gen: 1, market: 'Total Goals', team: 'game', counts: 'score', pick: 'Under 5.5', projection: 2.6, confidence: 96, reason: 'From the reading\'s projected score', against: 'From the projection: 2.6' }], props: genProps } };
  const show = (tab = 'team', game = null) => { S.cur.data = rec; S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.game = game; S.cur.sport = 'soccer'; S.cur.phase = 'done'; S.cur.key = 'soccer:1'; S.view.tab = tab; S.view.userTab = true; S.view.lmode = 'pre'; if (S.view.lbAll) S.view.lbAll.clear(); if (S.view.genAll) S.view.genAll.clear(); S.cur.liveBox = []; return String(S.predHtml()); };
  {
    const hp = show('props'), genN = (hp.match(/data-gen="1"/g) || []).length, shownN = S.sorted(genProps).show.length;
    check('3. Props: every line from the reading\'s numbers is a card (30 here) — no "and N more lines from this reading\'s numbers", no "Show fewer" (item 12)', genN === shownN && shownN > 20 && !/data-act="genall"|Show fewer|more lines from this reading/.test(hp) && !odd(hp), { genN, shownN });
    { const L26 = n => { let w = ''; n += 26; while (n > 0) { w = String.fromCharCode(97 + (n % 26)) + w; n = Math.floor(n / 26); } return w[0].toUpperCase() + w.slice(1); }; // (names in letters: digits are stripped when players are matched)
      const big = Array.from({ length: 400 }, (_, i) => ({ ...GP(i, ['Shots', 'Assists', 'Tackles', 'Passes'][i % 4], 61 + (i % 30)), player: `${L26(i)}son ${L26(i + 7)}berg` })), keep = rec.gen.props; rec.gen.props = big;
      show('props'); let hb = ''; const ms = Math.round(require('./_cpu').cpuMs(() => { hb = show('props'); }, 1)); /* (1.83.5: by processor time, tests/_cpu.js) */ rec.gen.props = keep;
      check('…400 of the panel\'s own prop lines (a full slate of markets) are all drawn, in well under a second', (hb.match(/data-gen="1"/g) || []).length === S.sorted(big).show.length && S.sorted(big).show.length >= 300 && ms < 900 && !odd(hb), { n: (hb.match(/data-gen="1"/g) || []).length, shown: S.sorted(big).show.length, ms }); }
    check('…nor on the Live board: no "and N more at your bar"', !/data-act="lball"/.test(SRC.slice(SRC.indexOf('function lbHtml('), SRC.indexOf('function lbHtml(') + 4000)) && !/more at your bar<\/button>/.test(SRC));
  }
  // §4 recent chips
  if (typeof S.chipUsed !== 'function') check('4. chipUsed exists (recent chips first)', false, 'no chipUsed');
  else {
    S.mount(); S.view.open = true; show('props');
    const chips0 = [...String(S.findChipsHtml()).matchAll(/data-q="([^"]*)"/g)].map(m => m[1]);
    S.chipUsed('Assists'); S.chipUsed('ATA');
    const chips1 = [...String(S.findChipsHtml()).matchAll(/data-q="([^"]*)"/g)].map(m => m[1]);
    check('4. the chips you used last come first, the newest first ("ATA", then "Assists") — the rest in their own order after them (item 3)', chips0.includes('Assists') && chips1[0] === 'ATA' && chips1[1] === 'Assists' && JSON.stringify(chips1.slice(2)) === JSON.stringify(chips0.filter(x => x !== 'ATA' && x !== 'Assists')), { chips0, chips1 });
    check('…kept in storage (findRecent: the chips\' own words, lower case, newest first) — across games and reloads', JSON.stringify(store.findRecent) === '["ata","assists"]', store.findRecent);
    S.onClick({ target: { closest: () => ({ dataset: { act: 'findSet', q: 'Shots', g: 'mk' }, closest: () => null }) } });
    check('…a chip tapped on is remembered (a tap that takes one off is not)', (store.findRecent || [])[0] === 'shots', store.findRecent);
    S.findSetQ('');
  }
  // §5 the lines that rarely miss
  if (typeof S.nearSure !== 'function') check('5. nearSure exists (the lines that rarely miss)', false, 'no nearSure');
  else {
    const ns = (t, p = false) => S.nearSure(t, p, names, 'soccer');
    check('5. a line read at 90%+ rarely misses — an Under far out (95), overtime No (97), a + handicap far out (LEC +2.5, 93), a player\'s Under 0.5 (91) — but never a plain who-wins pick (ATA moneyline 92: the reading\'s call) nor one under 90',
      S.NEAR_SURE === 90 && ns(rec.pred.team_picks[0]) && ns(rec.pred.team_picks[4]) && ns(rec.pred.team_picks[3]) && ns(rec.pred.player_props[1], true) && !ns(rec.pred.team_picks[2]) && !ns(rec.pred.team_picks[1]) && !ns(rec.pred.team_picks[5]),
      rec.pred.team_picks.map(t => [t.pick, t.confidence, ns(t)]));
    const ht = show('team'), parts = ht.split('Rarely miss · ');
    const sure = parts[1] || '';
    // 1.51 listed them in their own section, "Rarely miss" (item 19). The user, Dec 17 2026: "i think rarely miss section needs to be removed" —
    //   asked, "In the lists, not legs": 1.69.0 lists them in their own groups, still out of Top picks, the tiles and the legs (below).
    const cardsT = (ht.split('<div class="tabs')[1] || ht).split('Who wins')[1] || '';
    check('…the Team picks tab lists them among the cards in their own groups — Under 6.5, overtime No, LEC +2.5 and the reading\'s own Under 5.5 — never removed (item 19), with no "Rarely miss" section (1.69.0)', parts.length === 1 && !/Rarely miss/.test(ht) && /Under 6\.5/.test(cardsT) && /LEC \+2\.5/.test(cardsT) && /Under 5\.5/.test(cardsT) && /Overtime/.test(cardsT), strip(ht).slice(0, 300));
    const topS = (ht.split('Top picks')[1] || '').split('Who wins')[0];
    check('…and out of Top picks (a highlight, as the tiles): Under 3.5 leads there, never Under 6.5', /Under 3\.5/.test(topS) && !/Under 6\.5|LEC \+2\.5|Lookman/.test(topS), strip(topS).slice(0, 300));
    check('…the moneyline (92) stays among the cards', /ATA/.test(parts[0].split('<div class="tabs')[1] || '') && !/Moneyline/.test(sure), '');
    const tiles = [...ht.matchAll(/<div class="k">([^<]*)<\/div><div class="v">([\s\S]*?)<\/div><\/div>/g)].map(m => [m[1], strip(m[2])]);
    const tot = (tiles.find(x => x[0] === 'Total') || [])[1] || '';
    check('…the Total tile never takes a line that rarely misses: Under 3.5 (80), never Under 6.5 (95, the strongest total)', /Under 3\.5/.test(tot) && !/6\.5/.test(tot), tiles);
    const hp = show('props'), sp = hp.split('Rarely miss · ');
    check('…Props: the same — Lookman Under 0.5 goals at 91 among the cards, no "Rarely miss" section (1.69.0)', sp.length === 1 && /Lookman/.test(hp.split('<div class="tabs')[1] || ''), strip(hp).slice(0, 200));
  }

  // ---- the combos: no suggested leg rarely misses
  {
    const T0 = 60, NM = opt(['sgpBuild', 'sgpRow', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'settings', 'nearSure', 'multiLegs', 'fracLeftRaw', 'goalCurve', 'startFrac']);
    const X = load(NM, { settings: { totalsHigh: false, minConf: T0, learn: true } }, { file: process.env.V151_FILE });
    const { FX, moment, build } = require('./_sgp_fx')(X, T0);
    let legs = 0, sureIn = 0, flagged = 0, seen = 0;
    for (const sport of ['nba', 'nfl', 'nhl', 'mlb', 'soccer']) {
      const b = build(X, moment(FX[sport]()), { T: 55 }), out = b.out, rec2 = b.saved;
      for (const ref of out.ok) { const row = X.sgpRow(rec2, ref); if (!row) continue; const [t, isProp] = row, c = out.leg[ref].c, s2 = typeof X.nearSure === 'function' && X.nearSure(t, isProp, rec2.names, sport, c); if (c >= 90) seen++; if (s2) flagged += out.leg[ref].ns ? 1 : 0; }
      for (const x of out.list || []) for (const l of x.legs || []) { const ref = typeof l === 'string' ? l : l.ref; legs++; const row = X.sgpRow(rec2, ref); if (!row) continue; const [t, isProp] = row; if (out.leg[ref].c >= 90 && typeof X.nearSure === 'function' && X.nearSure(t, isProp, rec2.names, sport, out.leg[ref].c)) sureIn++; else if (out.leg[ref].c >= 90 && typeof X.nearSure !== 'function' && !(t.market === 'Moneyline')) sureIn++; }
    }
    check('5. the combos the panel suggests hold no line that rarely misses (every fixture, bar 55) — such a line is priced, flagged (ns), never a suggested leg', legs > 0 && sureIn === 0 && (seen === 0 || flagged > 0), { legs, sureIn, seen, flagged });
    check('…and the games list\'s team legs leave them out too (multiLegs)', /l\.c < SGP_SURE && (?:\(l\.isProp \|\| )?!sgpDnb\([^)]*\)\)? && !nearSure\(|return l\.c < SGP_SURE && !nearSure\(row/.test(SRC) /* (1.63.2: totals are legs at 90%+ — every other line as before) */);
  }

  // ============ 6. the games list folds; no pin ============
  {
    check('6. no pin in the panel\'s head (item 15: the panel always stays on screen)', !/📌/.test(String(S.headHtml())) && !/data-act="pin"/.test(String(S.headHtml())));
    const loopSrc = SRC.slice(SRC.indexOf("if (shortCode && Date.now() - pathAt > 6000 && titleTeams())"), SRC.indexOf("if (shortCode && Date.now() - pathAt > 6000 && titleTeams())") + 3000);
    check('…off a game page the panel keeps the last game whatever the stored "pinned" says (a pin turned off in an older version never hides it)', /showPinned\(\);/.test(loopSrc) && !/settings\.pinned/.test(loopSrc) && !/settings\.pinned/.test(SRC.replace(/pinned: true,/, '')));
    // the list folds once another game is chosen
    const now = Date.now(), H = 3600e3, loc = { pathname: '/AbCdEfGh12' };
    const rec3 = (sport, id, a, h, start) => ({ at: start - 2 * H, ver: 'test', kind: 'pre', sport, label: `${a} @ ${h}`, names: { a: [a], h: [h] }, start: new Date(start).toISOString(), bar: 60, live: null, pred: { winner: { team: a, win_probability: 64 }, projected_points: { away: 112, home: 108 }, team_picks: [], player_props: [] } });
    const st = { settings: { totalsHigh: false, minConf: 60, auto: true, learn: true, open: true, pinned: false }, paths: { '/AbCdEfGh12': { id: 501, sport: 'nba' } }, 'pred:nba:501': rec3('nba', 501, 'BOS', 'DAL', now - H), 'pred:nba:502': rec3('nba', 502, 'LAL', 'DEN', now + 3 * H) };
    let loop = null;
    const G = load(['glSeed', 'glDraw', 'glAct', 'browseTo', 'cur', 'view', 'mount', 'render', 'onClick', '~ui', '~browse', 'activate'], st, { doc: doc(), location: loc, fetch: async () => { throw new Error('no-headers'); }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))), setInterval: (fn, ms) => { if (ms === 240) loop = fn; return 0; }, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, file: process.env.V151_FILE });
    G.glSeed(); await new Promise(r => setTimeout(r, 120));
    loop(); G.mount(); G.view.open = true; G.render();
    const menu = 'gm' in G.view || /view\.gm\b/.test(String(G.glDraw)); if (menu) { G.view.gm = true; G.glDraw(); } // (1.83.8: the games are Game's own menu)
    G.onClick({ target: { closest: () => ({ dataset: { act: 'glTog' } }) } });
    const open0 = !!G.view.glOpen && (!menu || G.ui.gl.style.display === '');
    G.glAct('glGo', { dataset: { k: 'nba:502' } }); loop();
    check('6. the games list open, a game tapped in it (LAL @ DEN): shown, and the list folds by itself (item 13)', open0 && G.cur.key === 'nba:502' && !G.view.glOpen && (menu ? G.ui.gl : G.ui.glb).style.display === 'none', [open0, G.cur.key, G.view.glOpen, G.ui.gl.style.display]);
    loc.pathname = '/'; loop(); loop();
    check('…Real\'s page moving to a page that is no game, with "pinned: false" stored by an older version: the panel stays, on the last game', !!G.cur.key, G.cur.key);
  }

  // ============ 7. the v1.49.0 report ============
  {
    const S7 = load(opt(['finalBrief', 'sgpLeg', 'sgpDnb', 'fixCover', 'readingKey', 'FIX_BUILT_V']), {}, { file: process.env.V151_FILE });
    const game = { id: 9, sport: 'soccer', status: 'closed', awayTeamId: 1, homeTeamId: 2, awayTeamScore: 1, homeTeamScore: 0 };
    const stats = { gameBoxScore: { teamBoxScores: [{ teamId: 1, team: { id: 1, key: 'STL' }, statValues: [{ label: 'red', value: 0 }] }, { teamId: 2, team: { id: 2, key: 'DAL' }, statValues: [{ label: 'red', value: 0 }] }], periods: [] }, playerBoxScores: [] };
    const fb = String(S7.finalBrief(game, stats, 'soccer', { a: ['STL'], h: ['DAL'] }));
    check('7. the review is told each side\'s clean sheet outright (the report\'s "STL clean sheet": the box said yes, the review no): STL YES (conceded 0) · DAL no (conceded 1)', /Clean sheets in the 90 minutes \(from the 90 minutes' score[^)]*\): STL YES \(conceded 0\) · DAL no \(conceded 1\)/.test(fb), fb.split('\n').find(l => /Clean/.test(l)) || fb.slice(0, 200));
    const fbN = String(S7.finalBrief({ ...game, sport: 'nhl', awayTeamScore: 3, homeTeamScore: 0 }, stats, 'nhl', null));
    check('…the NHL\'s shutouts the same', /Shutouts \(from the final score[^)]*\): STL YES \(conceded 0\) · DAL no \(conceded 3\)/.test(fbN), fbN.split('\n').find(l => /Shutouts/.test(l)));
    // (review) soccer's are the 90 minutes': a final 1-0 after extra time, 0-0 at 90 — both kept a clean sheet in the 90 minutes, as the box grades it
    const etRows = [{ sequence: 1, name: '1st', label: '1st', awayTeamScore: 0, homeTeamScore: 0 }, { sequence: 2, name: '2nd', label: '2nd', awayTeamScore: 0, homeTeamScore: 0 }, { sequence: 3, name: 'ET1', label: 'ET1', awayTeamScore: 1, homeTeamScore: 0 }];
    const fbE = String(S7.finalBrief({ ...game, period: 3, periodName: 'AET' }, { ...stats, gameBoxScore: { ...stats.gameBoxScore, periods: etRows } }, 'soccer', { a: ['STL'], h: ['DAL'] }));
    const fbX = String(S7.finalBrief({ ...game, period: 3, periodName: 'AET' }, stats, 'soccer', { a: ['STL'], h: ['DAL'] }));
    check('…soccer\'s from the 90 minutes (review: Real\'s final holds extra time): 0-0 at 90, 1-0 after extra time → both YES; past 90 with no rows to read the 90 minutes from, no line', /Clean sheets in the 90 minutes[^:]*: STL YES \(conceded 0\) · DAL YES \(conceded 0\)/.test(fbE) && !/Clean sheets/.test(fbX), [fbE.split('\n').find(l => /Clean/.test(l)), fbX.split('\n').find(l => /Clean/.test(l))]);
    // draw no bet: never a combo leg
    const row = { market: 'Moneyline (draw no bet)', pick: 'DAL or draw', team: 'DAL', counts: 'score', confidence: 72, bet: { k: 'double chance|game', d: 'h', l: null } };
    const rec7 = { sport: 'soccer', names: { a: ['STL'], h: ['DAL'] }, pred: {} };
    check('…a market that says "draw no bet" is never a combo leg of a new reading (the report\'s "Moneyline (draw no bet): DAL or draw" — read as a double chance by the simulation, as draw no bet by the tracker): set aside in sgpBuild and the games list\'s legs, not in sgpLeg — a reading made before keeps its ＋ and prices (review)', S7.sgpDnb(row) === true && S7.sgpDnb({ market: 'Moneyline', pick: 'DAL (DNB)' }) === true && S7.sgpDnb({ ...row, market: 'Double Chance' }) === false && /if \(!isProp && sgpDnb\(row\)\) \{ out\.drop\.unread\+\+; continue; \}/.test(SRC) && /!sgpDnb\(l\.alt \?|\(!l\.isProp && sgpDnb\(row\)\)\) return false/.test(SRC));
    const dc = { market: 'Double Chance', pick: 'DAL or draw', team: 'DAL', counts: 'score', confidence: 72, bet: { k: 'double chance|game', d: 'h', l: null } };
    let leg2 = null; try { leg2 = S7.sgpLeg(dc, false, rec7, { P: new Map(), parts: null }); } catch { leg2 = null; }
    check('…a double chance still is', !!leg2 && leg2.mar === 1, leg2);
    // the asks the 1.50 rows didn't read
    const k = n => S7.readingKey(`# ${n}: from the report`, []);
    const asks = [['soccer', 'MAN-ADVANTAGE SHOT LIFT', 'RED CARDS & TEN MEN'], ['soccer', 'DOWN-A-MAN COLLAPSE', 'RED CARDS & TEN MEN'], ['soccer', 'DEFENDER RED RISK', 'BOOKED STARTERS & EARLY EXITS'], ['soccer', 'RED-CARD EXPOSURE', 'RED CARDS & TEN MEN'], ['nba', 'BLOWOUT GARBAGE-TIME MINUTES', 'MINUTES BY GAME SCRIPT'],
      ['nba', 'BLOWOUT GARBAGE-TIME PACE', 'BLOWOUTS & DROUGHTS'], ['nfl', 'BACKFIELD ROLE SPLIT', 'TARGET & CARRY SHARE'], ['nfl', 'BACKFIELD SNAP SHARE', 'TARGET & CARRY SHARE'], ['nfl', 'RED-ZONE CONVERSION VS DEFENSE', 'RED-ZONE TOUCHES'], ['nfl', 'BACKUP QB DEEP-SHOT RATE', 'QUARTERBACK STARTS'], ['nfl', 'BACKUP QB EXPLOSIVENESS', 'QUARTERBACK STARTS']];
    const got = asks.map(([sp, a, to]) => [a, S7.fixCover(k(a), sp, 6), to]);
    check('…the report\'s asks the 1.50 rows didn\'t read now map to the sections that hold them (a record at mark 6 moved again: FIX_BUILT_V 7)', S7.FIX_BUILT_V >= 7 && got.every(([, g, to]) => g === to), got.filter(([, g, to]) => g !== to));
    // (STAR USAGE VS DEFENSE, DEPTH-CHART-ADJUSTED DEFENSE and PUTTING VOLATILITY were built in 1.59 — v159_unit.js; names nothing reads stand in)
    check('…an ask nothing builds stays an ask (CROWD NOISE, KICKER WIND, TEE TIME WAVE)', S7.fixCover(k('CROWD NOISE'), 'nba', 6) === null && S7.fixCover(k('KICKER WIND'), 'nfl', 6) === null && S7.fixCover(k('TEE TIME WAVE'), 'golf', 6) === null);
  }
  // ---- an outside clock that never answered: off for the version — after two such sessions (review: one outage in one tab must not silence it)
  {
    const A = load(opt(['extDead']), { extNever: { nba: { v: 'test', n: 2 } } }, { file: process.env.V151_FILE }); // (the stand-in GM_info's version is 'test')
    const B = load(opt(['extDead']), { extNever: { nba: { v: '1.50.0', n: 5 } } }, { file: process.env.V151_FILE });
    const C = load(opt(['extDead']), { extNever: { nba: { v: 'test', n: 1 }, espn: 'test' } }, { file: process.env.V151_FILE });
    check('7. an outside clock that never answered in two whole sessions of this version stays off for it (storage extNever: the source, the version and a count only) — a new version asks it again; one session (or a 1.51 build\'s plain version string) is not enough', A.extDead && A.extDead.nba === 'version' && B.extDead && !B.extDead.nba && C.extDead && !C.extDead.nba && !C.extDead.espn, [A.extDead, B.extDead, C.extDead]);
    check('…only a source that never answered: one that answered is off for the session only, and its answer clears its count (extHeard, extNeverClear); never Kalshi', /if \(!extHeard\[st\.name\] && st\.name !== 'kalshi'\)/.test(SRC) && /extHeard\[st\.name\] = true; extNeverClear\(st\.name\)/.test(SRC));
  }
  // ============ 8. the review's findings ============
  {
    const S8 = load(opt(['predHtml', 'cur', 'view', 'lbBuild', 'nearSure', 'mount', 'findChipsHtml', 'chipUsed']), { settings: { totalsHigh: false, minConf: 60, auto: true, learn: true, dailyBudget: 3, open: true } }, { doc: doc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)), file: process.env.V151_FILE });
    const ns8 = (market, pick, c, team = 'ATA') => S8.nearSure({ market, pick, confidence: c, team, counts: 'score' }, false, names, 'soccer');
    check('8. a who-wins pick the plain-win reader can\'t read is still the reading\'s call, never "rarely miss": "Moneyline (incl. OT)" ATA 93, "1st Half Moneyline" ATA 92, "1st Half Asian Handicap" ATA −0.5 92 — a + handicap far out (LEC +1.5 in the 1st half, 92) and a win-or-draw still are',
      !ns8('Moneyline (incl. OT)', 'ATA', 93) && !ns8('1st Half Moneyline', 'ATA', 92) && !ns8('1st Half Asian Handicap', 'ATA -0.5', 92) && ns8('1st Half Asian Handicap', 'LEC +1.5', 92, 'LEC') && ns8('1st Half Result', 'ATA or Draw', 92) && ns8('Total Goals', 'Over 0.5', 93, 'game'),
      [ns8('Moneyline (incl. OT)', 'ATA', 93), ns8('1st Half Moneyline', 'ATA', 92), ns8('1st Half Asian Handicap', 'ATA -0.5', 92), ns8('1st Half Asian Handicap', 'LEC +1.5', 92, 'LEC'), ns8('1st Half Result', 'ATA or Draw', 92)]);
    // the Live board: the find box counts the lines drawn in "Rarely miss"; a question whose line rarely misses keeps its next line at the bar on the list
    const T8 = (market, pick, confidence, team = 'game', counts = 'score') => ({ market, pick, confidence, team, counts, reason: 'GOALS: r.', against: 'a' });
    const rec8 = { at: Date.now() - 200 * 60000, ver: 'test', kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names, frac: 1, fracRaw: 1, bar: 60, live: null,
      pred: { summary: 'Tight game.', winner: { team: 'ATA', win_probability: 64, projected_score: 'ATA 2 - LEC 1' }, projected_points: { away: 1.6, home: 1.0 }, period_points: [],
        team_picks: [T8('Total Goals', 'Under 6.5', 95), T8('Total Goals (alt)', 'Under 3.5', 80), T8('Moneyline', 'ATA', 72, 'ATA'), T8('Asian Handicap', 'LEC +2.5', 93, 'LEC'), T8('LEC Team Total', 'Under 1.5', 74, 'LEC'), T8('ATA Team Total', 'Under 3.5', 92, 'ATA')],
        player_props: [], player_projections: [], poll_picks: [], key_factors: ['k'], risks: ['r'] }, gen: null };
    const game8 = { id: 1, sport: 'soccer', status: 'inprogress', period: 1, timeRemainingMinutes: 20, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 11, homeTeamId: 22, awayTeam: { key: 'ATA' }, homeTeam: { key: 'LEC' } };
    S8.mount(); S8.view.open = true;
    const live = q => { S8.cur.data = rec8; S8.cur.preds = { pre: rec8, live: null, half: null, live2: null }; S8.cur.game = game8; S8.cur.sport = 'soccer'; S8.cur.phase = 'done'; S8.cur.key = 'soccer:1'; S8.view.tab = 'team'; S8.view.userTab = true; S8.view.lmode = 'live'; S8.view.find = q || ''; S8.cur.liveBox = []; return String(S8.predHtml()); };
    const h0 = live(''), main = (h0.split('Rarely miss · ')[0] || '');
    // (1.66.0 (a) kept the next line at the bar on the list above "Rarely miss"; with no such section in 1.69.0 the question's card is its own line.)
    // (1.84.24, the owner, Dec 25 2026: one line everywhere — the total's card is the line the tile names, the first one with 3 points of room, not the reading's own at 95%)
    check('…the Live board: the total question has one card on the list, the line the tile names (Under 3.5, named before the game) — no "Rarely miss" section (1.69.0)', !/Rarely miss/.test(h0) && (strip(h0).match(/Total Goals(?: \(alt\))? Under \d\.5 \d+% ☆/g) || []).length === 1 && /Total Goals \(alt\) Under 3\.5 \d+% ☆ ◎ Named before the game, \d+%/.test(strip(h0)) && /Under 3\.5 \d+% Room for 3 in 70m · 1\.\d\d× normal Named before the game/.test(strip(h0)), strip(main).slice(0, 300));
    const counts = ['under', 'ATA under'].map(q => { const h = live(q); return [(h.match(/data-li=/g) || []).length, (/(\d+) of (\d+) lines? match/.exec(strip(h)) || [])[1]]; });
    check('…with the find box in use, "N of M lines match" counts the rows drawn — "Rarely miss" ones too (review: "1 of 4" over 3 rows, "No line matches" over one)', counts.every(([drawn, said]) => +said === drawn && drawn > 0), counts);
    // chips: the row keeps its order while the box is in use
    S8.view.find = ''; S8.view.tab = 'team'; S8.view.lmode = 'pre'; S8.cur.game = null;
    const order = () => [...String(S8.findChipsHtml()).matchAll(/data-q="([^"]*)"/g)].map(m => m[1]);
    const o0 = order(); S8.view.find = 'ATA'; const o1 = order(); const last = o1[o1.length - 1]; S8.chipUsed(last); const o2 = order(); S8.view.find = ''; const o3 = order();
    check('…the chips keep their order while the box is in use (review: a tapped chip jumped to the front from under the finger); emptied, the one used last comes first', o0.length > 2 && JSON.stringify(o1) === JSON.stringify(o2) && o3[0] === last, { o1, o2, o3 });
    // a tile whose only lines rarely miss is empty — never "coin flip" beside a 93% line below
    const rec9 = { ...rec8, pred: { ...rec8.pred, team_picks: [T8('Total Goals', 'Under 6.5', 95), T8('Total Goals (alt)', 'Over 4.5', 55), T8('Moneyline', 'ATA', 72, 'ATA')] } };
    S8.cur.data = rec9; S8.cur.preds = { pre: rec9, live: null, half: null, live2: null }; S8.view.lmode = 'pre'; S8.view.find = '';
    const ht9 = String(S8.predHtml()), tiles9 = [...ht9.matchAll(/<div class="k">([^<]*)<\/div><div class="v">([\s\S]*?)<\/div><\/div>/g)].map(m => [m[1], strip(m[2])]);
    const tot9 = tiles9.find(x => x[0] === 'Total');
    check('…a tile whose only line at the bar rarely misses is empty — never "coin flip" beside the 95% Under below (review)', !tot9 || !/coin flip/.test(tot9[1]), tiles9);
  }
  done();
})();
