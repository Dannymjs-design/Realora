// 1.38 — from the NJD @ PIT screenshot, the v1.35.0 report and the user's asks after it. Each section fails on 1.37.0:
//  1. a total asked as a yes/no question shows on its tile as the Over / Under it is ("Over 5.5"), never "No 84%" (ynTile)
//  2. "Game decided by 1 goal or less (incl. OT)" is a close-game question, not an overtime one (readKind: "incl. OT" left out)
//  3. UFC: Real's number read from whichever field holds it; labels it doesn't know name the fields Real sent, never a value
//  4. combos: a whole-number Over is priced as a plain count where the guard compares it (propChance's plain) — no false "disagreed";
//     the panel's own combined lines (Reb + Ast…) are no legs
//  5. the first seconds of a game: no "not in the live box" note while Real's box has no players yet (boxFresh)
//  6. the panel's own lines: hundreds of props from the projections (12 a player), the board and the combos take the first 40; in-game
//     a line is priced by the tracker at the reading's moment
//  7. the live numbers without skips: a count from Real's box held between box reads, every change gliding (heldN, glideStart, heldAt)
//  (the tray's fold and its link: tests/tray.js, in a browser)
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([stat, v]) => (Array.isArray(v) ? { stat, value: String(v[0]), low: String(v[1]), high: String(v[2]) } : { stat, value: String(v) }));
const phi = z => 0.5 * (1 + Math.sign(z) * Math.sqrt(1 - Math.exp(-2 * z * z / Math.PI))); // (close enough for a stand-in tracker)

(async () => {
  const S = load(['ynTile', 'readKind', 'ufcRates', 'propChance', 'boxFresh', 'genLines', 'GEN_LEAD', 'genLead', 'GEN_PER_PLAYER', 'OWN_MARKETS', 'OWN_FAMILY', 'auditPred', 'diag', 'cur',
    'heldN', 'glideStart', 'glideOff', 'glideSeen', 'glideFrame', 'glideMem', 'holdMem', 'heldAt', 'liveNumsHtml', 'gaugeHtml', 'tickAt', 'GLIDE_TAU', 'sgpLines'], { settings: { minConf: 60 } });

  // ── 1. the Total tile ──
  {
    const got = [['Total Goals Over 5.5?', 'No'], ['Total Goals Over 5.5', 'Yes'], ['Total Goals Under 6.5', 'No'], ['Game Total 7+ Goals', 'Yes'], ['Total Goals 5 or fewer', 'No'], ['Both teams to score', 'Yes'], ['Total Goals', 'Over 5.5']].map(([m, p]) => S.ynTile(m, p));
    check('the NJD @ PIT tile: "Total Goals Over 5.5?" answered No reads "Under 5.5" — never "No 84%"', got[0] === 'Under 5.5', got[0]);
    check('…Yes on an Over is the Over, No on an Under the Over, a rung "7+" Yes is Over 6.5, "5 or fewer" No is Over 5.5', got[1] === 'Over 5.5' && got[2] === 'Over 6.5' && got[3] === 'Over 6.5' && got[4] === 'Over 5.5', got.slice(1, 5));
    check('…a yes/no that is no line keeps its words ("Both teams to score: Yes"); a pick that is no yes/no is left to the card\'s own words (null)', got[5] === 'Both teams to score: Yes' && got[6] === null, got.slice(5));
  }

  // ── 2. "incl. OT" ──
  {
    const k = ['Game decided by 1 goal or less (incl. OT)', 'Game decided by 1 goal or less', 'Will the game go to overtime?', 'Winning margin 3+ (including overtime)'].map(m => S.readKind(m, 'nhl'));
    check('readKind: "decided by 1 goal or less (incl. OT)" is the same question as without the brackets — never "overtime"', k[0] === k[1] && k[0] !== 'overtime' && k[2] === 'overtime' && k[3] !== 'overtime', k);
  }

  // ── 3. UFC ──
  {
    const feed = (rows, games = 6) => ({ statsInfo: { games, stats: rows } });
    const r = S.ufcRates(feed([{ label: 'SLpM', display: '', value: '4.12' }, { label: 'SApM', displayValue: '3.05' }, { label: 'Str. Acc', value: { value: '48%' } }]));
    check('ufcRates: an empty display beside a value reads the value (4.12), displayValue and a nested value too — not "not recognised"', r && !r.unknown && Math.abs(r.slpm - 4.12) < 1e-9 && Math.abs(r.sapm - 3.05) < 1e-9 && Math.abs(r.acc - 0.48) < 1e-9, r);
    const u = S.ufcRates(feed([{ label: 'Wins', value: '12', secret: 'x' }, { label: 'Losses', value: '2' }]));
    check('…labels it doesn\'t know: the labels and the fields Real sent (names only — never a value)', u && Array.isArray(u.unknown) && u.unknown.includes('Wins') && u.fields.includes('secret') && !JSON.stringify(u.fields).includes('12'), u);
  }

  // ── 4. a plain count for the combos' guard ──
  {
    const t = { market: 'Shots on Goal', projection: 3, range_low: 1, range_high: 6 };
    const whole = [S.propChance(t, 'Over 2.5', true), S.propChance(t, 'Over 2.5', true, undefined, true)], half = [S.propChance({ ...t, projection: 3.4 }, 'Over 2.5', true), S.propChance({ ...t, projection: 3.4 }, 'Over 2.5', true, undefined, true)];
    check('propChance: a whole-number projection (3 shots) read generously for the card\'s Over (+0.69), plainly for the combos\' guard — what the simulation counts; a projection of 3.4 the same either way', whole[1] < whole[0] - 0.05 && Math.abs(half[0] - half[1]) < 1e-12, { whole, half });
  }

  { // the panel's own combined lines are no combo legs (their parts and their sum are priced apart); Claude's own are
    const P = (player, market, line, pick, c, gen) => ({ player, team: 'BOS', market, line: String(line), pick, projection: +line + (pick === 'over' ? 2 : -2), range_low: 0, range_high: 40, confidence: c, reason: 'r', against: 'a', ...(gen ? { gen: 1, own: 1 } : {}) });
    const rec = { sport: 'nba', names: { a: ['BOS', 'Boston'], h: ['DAL', 'Dallas'] }, at: 1, pred: { team_picks: [], player_props: [P('Jayson Tatum', 'Pts + Reb + Ast', 38.5, 'over', 66)] },
      gen: { team: [], props: [P('Jaylen Brown', 'Reb + Ast', 8.5, 'under', 70, true), P('Jaylen Brown', 'Points', 24.5, 'under', 68, true)] } };
    const refs = S.sgpLines(rec, 60).map(x => `${x.ref} ${x.t.market}`);
    check('combos: the panel\'s own "Reb + Ast" is no leg (gP1), its "Points" is (gP2); Claude\'s own "Pts + Reb + Ast" stays a leg (P1)', refs.some(r => /^P1 /.test(r)) && refs.some(r => /^gP2 Points/.test(r)) && !refs.some(r => /^gP1 /.test(r)), refs);
  }

  // ── 5. the first seconds of a game ──
  {
    const G = (period, m, s = 0) => ({ id: 9, sport: 'nhl', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'NJD', name: 'Devils' }, homeTeam: { key: 'PIT', name: 'Penguins' }, period, periodName: '1st', timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: 0, homeTeamScore: 0 });
    check('boxFresh: 20:00 of the 1st — Real\'s box may have nobody yet; 10:00 of the 1st — it should', S.boxFresh(G(1, 20), 'nhl') && !S.boxFresh(G(1, 10), 'nhl'), [S.boxFresh(G(1, 20), 'nhl'), S.boxFresh(G(1, 10), 'nhl')]);
    const rec = { at: Date.now(), sport: 'nhl', kind: 'live', names: { a: ['NJD', 'Devils'], h: ['PIT', 'Penguins'] }, bar: 60, frac: 1, fracRaw: 1, live: { away: 0, home: 0, period: '1st' },
      pred: { projected_points: { away: 3.1, home: 2.9 }, winner: { team: 'NJD', win_probability: 54 }, team_picks: [], market_reads: [], team_stats: [], player_props: [{ player: 'Jack Hughes', team: 'NJD', market: 'Shots on Goal', line: '3.5', pick: 'over', projection: 4.1, range_low: 2, range_high: 6, confidence: 66, reason: 'r', against: 'a' }] } };
    const run = (g, pb = []) => { S.diag.items = {}; Object.assign(S.cur, { liveBox: null, livePeriods: null, liveTeamBox: null, liveInjuries: null }); S.auditPred(rec, { stats: { gameBoxScore: { periods: [], teamBoxScores: [] }, playerBoxScores: pb }, extra: {}, flow: {} }, g); return Object.values(S.diag.items || {}).map(x => x.kind); };
    // (1.64.5: an empty box is Real's box not read yet, at any minute — the games list's background reads; a box with players and not his is the case)
    const other = [{ playerId: 77, teamId: 1, player: { id: 77, firstName: 'Nico', lastName: 'Hischier', displayName: 'Nico Hischier' }, statValues: [{ label: 'sog', value: 2 }] }];
    const at20 = run(G(1, 20)), at10 = run(G(1, 10), other);
    check('auditPred at 20:00 of the 1st with no players in Real\'s box yet: no "Prop the live tracker can\'t read"', !at20.some(k => /can't read/.test(k)), at20);
    check('…at 10:00 of the 1st, a player still missing from the box is noted as before', at10.some(k => /Prop the live tracker can't read/.test(k)), at10);
  }

  // ── 6. the panel's own lines: hundreds of props ──
  {
    const proj = [];
    for (let i = 0; i < 20; i++) { const tm = i < 10 ? 'BOS' : 'DAL', k = 1 - (i % 10) / 12; proj.push({ player: `Player${String.fromCharCode(65 + i)} Smith${i}`, team: tm, stats: sv({ pts: [24 * k, 16 * k, 32 * k], reb: [7 * k, 4 * k, 10 * k], ast: [5 * k, 2 * k, 8 * k], '3fg': [2.5 * k, 1, 4], stl: [1.2, 0, 3], blk: [0.9, 0, 3], to: [2, 0, 4], min: [32 * k, 26 * k, 38 * k] }) }); }
    const pred = { projected_points: { away: 112, home: 108 }, player_projections: proj, team_picks: [], player_props: [], team_stats: [] };
    let g = null; const ms = Math.round(require('./_cpu').cpuMs(() => { g = S.genLines(pred, { sport: 'nba', names: { a: ['BOS', 'Boston'], h: ['DAL', 'Dallas'] }, T: 60 }); }, 1)); // (1.86.0: by processor time, tests/_cpu.js)
    const per = {}; for (const p of g.props) per[p.player] = (per[p.player] || 0) + 1;
    const mk = new Set(g.props.map(p => p.market)), own = new Set(S.OWN_MARKETS[S.OWN_FAMILY.nba].map(m => m[0]));
    check('genLines: a full NBA reading (20 players) makes well over a hundred props from its projections', g.props.length >= 120, { props: g.props.length, ms });
    check('…up to 12 a player (GEN_PER_PLAYER), each a market Real\'s box counts (OWN_MARKETS) — points, rebounds, assists, threes, steals, blocks and the combinations', S.GEN_PER_PLAYER >= 12 && Math.max(...Object.values(per)) <= S.GEN_PER_PLAYER && [...mk].every(m => own.has(m)) && ['Points', 'Rebounds', 'Assists'].every(m => mk.has(m)) && mk.size >= 7, { per: Math.max(...Object.values(per)), markets: [...mk] });
    check('…the board and the combos take the first 40 (genLead) — the find box and the Props tab have them all', S.GEN_LEAD === 40 && S.genLead(g.props).length === 40 && S.genLead(null).length === 0, S.genLead(g.props).length);
    check('…made quickly (under 400 ms for all of them)', ms < 400, ms);
    // in-game: priced by the tracker at the reading's moment
    const pl = { player: 'Ngoy Ibe', team: 'BOS', stats: sv({ pts: [24, 16, 32], min: [34, 28, 38] }), at: { pts: 19 } };
    const track = (t, isProp) => { const L = +t.line, mean = 30, sd = 3.5, over = t.pick === 'over'; const q = phi((mean - L) / sd); return { p: over ? q : 1 - q }; };
    const gi = S.genLines({ projected_points: { away: 112, home: 108 }, player_projections: [pl], team_picks: [], player_props: [], team_stats: [] }, { sport: 'nba', names: { a: ['BOS', 'Boston'], h: ['DAL', 'Dallas'] }, T: 60, live: { away: 70, home: 66, period: '3rd' }, track });
    const pts = (gi?.props || []).find(p => p.market === 'Points');
    check('genLines in-game: a player\'s line is priced by the tracker at the moment (it expects ~30 for him) — the main line near 30, never the whole game\'s 24', !!pts && Math.abs(+pts.line - 30) <= 1.5 && pts.confidence >= 45 && pts.confidence <= 62, pts && { line: pts.line, pick: pts.pick, conf: pts.confidence });
  }

  // ── 7. the live numbers without skips ──
  {
    S.holdMem.clear(); S.glideMem.clear(); S.cur.boxAt = 1000;
    const N = (o = {}) => ({ kind: 'count', src: 'box', bk: 'k1', have: 10, more: 8, secs: 1200, ticks: true, haveTxt: 'has 10', needTxt: 'needs 9 more', leftTxt: '~20 min left', spread: { d: 'p', l: 8 }, line: 18.5, dir: 'under', ...o });
    const a = S.heldN(N()), b = S.heldN(N({ more: 8 * 1100 / 1200, secs: 1100 }));
    check('heldN: a count from Real\'s box, drawn again 100 s later with the same box — what is still to come is credited at its pace: the projection holds at 18 (not 17.33)', a.hold === 1 && b.hold === 1 && Math.abs(b.have + b.more - 18) < 1e-9 && b.hs === 1200, { a: a.have + a.more, b: b.have + b.more });
    S.cur.boxAt = 2000; const c = S.heldN(N({ have: 12, more: 6.6, secs: 1040 }));
    check('…the next box (he scored 2 meanwhile) — drawn from it afresh: 18.6, a move of 0.6 rather than a jump of 1.27', c.hold === 1 && Math.abs(c.have + c.more - 18.6) < 1e-9 && c.hs === 1040, c.have + c.more);
    const d = S.heldN(N({ have: 12, more: 0, secs: 1000 }));
    check('…a player hurt or gone (nothing more to come, the box the same): drawn afresh, never held at the old pace', Math.abs(d.have + d.more - 12) < 1e-9, d.have + d.more);
    const e = S.heldN({ ...N(), src: undefined, bk: 'k2' }), f = S.heldN(N({ bk: '', more: 7 }));
    check('…the score (no src) and a line with no key are never held', !e.hold && !f.hold, { e: e.hold, f: f.hold });
    S.cur.boxAt = 3000; S.holdMem.clear(); S.glideMem.clear();
    const h1 = String(S.liveNumsHtml(N({ bk: 'k3' })));
    check('liveNumsHtml: the held line carries its key and its hold (data-g, data-hd, data-hs) for the ticker', /data-g="k3"/.test(h1) && /data-hd="1" data-hs="1200"/.test(h1) && /on track for <b class="lp[^"]*">18\.0<\/b>/.test(h1), h1.slice(0, 400));
    const x = S.heldAt({ hd: '1', h: '10', m: '8', hs: '1200', s: '1200' }, S.tickAt(1200, 10, 8, 300));
    check('heldAt: 300 s of clock later the held projection is still 18, what is still to come at its pace 6 (the hover card\'s pace)', Math.abs(x.proj - 18) < 1e-9 && Math.abs(x.rest - 6) < 1e-9 && x.left === 900, x);
    // the glide
    const now = Date.now();
    check('glideStart: a line never shown on screen starts where it is (no glide from a value nobody saw)', S.glideStart('g1', 20, now) === 20 && S.glideOff('g1', now) === 0);
    S.glideSeen('g1', 20, now); const st = S.glideStart('g1', 23, now + 50);
    const f0 = S.glideFrame('g1', 23, now + 66);
    check('…shown at 20 by the ticker, then drawn at 23 (a box with a three in it): it starts at 20 and glides from the ticker\'s next frame — 1.2 s later within 0.3 of 23, 3 s later within 0.01, 5 s later there', st === 20 && Math.abs(f0 - 20) < 1e-9 && Math.abs(S.glideOff('g1', now + 66 + 1200)) < 0.3 && Math.abs(S.glideOff('g1', now + 66 + 3000)) < 0.01 && S.glideOff('g1', now + 66 + 5000) === 0 && S.GLIDE_TAU === 0.5, [st, f0, S.glideOff('g1', now + 1266), S.glideOff('g1', now + 3066)]);
    // (the full suite's during.js: a re-draw while the ticker's clock stood 4 s from the number the line is drawn from — the score's total
    //  shown at 219.40 by the ticker at its clock, drawn at 219.66 at Real's —: no jump to 219.14 and back; the number stays where it is)
    S.glideStart('g2', 219.40, now - 100); S.glideSeen('g2', 219.40, now); const st2 = S.glideStart('g2', 219.66, now + 20), f2 = S.glideFrame('g2', 219.40, now + 36), f3 = S.glideFrame('g2', 219.40, now + 800);
    check('glideFrame: the glide is taken against what the ticker projects at its own clock — a re-draw drawn from a number 4 s off the clock shown neither jumps nor glides (219.40 stays 219.40)', Math.abs(st2 - 219.40) < 1e-9 && Math.abs(f2 - 219.40) < 1e-9 && Math.abs(f3 - 219.40) < 1e-9, { st2, f2, f3 });
    S.glideSeen('g1', 23, now + 4000);
    check('…a line not on screen for over 3 s starts where it is again', S.glideStart('g1', 30, now + 9000) === 30);
    const g2 = String(S.gaugeHtml(N({ bk: 'k3', more: 8 * 1150 / 1200, secs: 1150 })));
    check('gaugeHtml: the gauge of a held line holds with it (data-hd) and its dot sits at the held projection', /data-hd="1"/.test(g2) && /data-m="8"/.test(g2), g2.slice(0, 300));
    // a glide never shows a count under what it has (shown at 11.2 — has 10 —, then a box: he made three at once, has 13, projected 17)
    S.holdMem.clear(); S.glideMem.clear(); S.cur.boxAt = 4000;
    S.liveNumsHtml(N({ bk: 'k4', have: 10, more: 1.2 })); S.glideSeen('k4', 11.2, Date.now());
    S.cur.boxAt = 5000; const h4 = String(S.liveNumsHtml(N({ bk: 'k4', have: 13, more: 4 })));
    const shown4 = +(/on track for <b class="lp[^"]*">([\d.]+)<\/b>/.exec(h4) || [])[1], go4 = +(/data-go="([-\d.]+)"/.exec(h4) || [])[1];
    check('liveNumsHtml: a count gliding up from 11.2 to 17 after he made three at once never shows under the 13 he has — and the element says what is left of the glide (data-go, shown − projected)', shown4 >= 13 && shown4 < 17 && Math.abs(go4 - (shown4 - 17)) < 1e-3, { shown4, go4 });
    const m5 = String(S.liveNumsHtml({ kind: 'margin', bk: 'k5', have: -2, more: 1, secs: 600, ticks: true, who: 'CLE', haveTxt: 'CLE down 2', needTxt: 'must win', spread: { d: 'n', s: 4, f: 1 } }));
    check('…a margin is never held to what it has (it can go either way): no floor, no hold', !/data-hd/.test(m5) && /on track for <b class="lp[^"]*">(CLE down 1\.0|[A-Z]+ by 1\.0)<\/b>/.test(m5) /* (1.69.0 (k): a margin in words — "CLE down 1.0" with no other side on screen, else the other side's "… by 1.0"; the user's "Yes go with the recommendation") */, m5.slice(0, 300));
  }
  done();
})();
