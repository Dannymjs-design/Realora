// 1.40 — demon LINES and the in-game readings switch (the user, after 1.39: "Demon combo actually it should be lines that is higher from
// the regular picks, you know how prize picks have demon lines meaning they are above the regular line … can be over or under, its really
// known for overs though, and demon slips missing shouldnt be counted towards any result numbers. also what is the ai read for? im
// starting to think we dont need it for multiple reads and just the first read").
//   §1 each demon leg is a harder line of a line at your bar (an Over higher, an Under lower, a side by more), a whole point at a time,
//      nearest DEMON_AIM%, priced from the reading's own numbers; the demon combo of them: 2–6 legs, 10%+ and under 50%, Overs first, one
//      line a player, two team lines at most — every fixture, pre-game and at half time, bars 55 to 83; checked every way on five lines
//   §2 a demon slip — the panel's, or a combo of yours holding a demon line — is in no record: its hits counted, never its misses
//   §3 the demon lines' rows: sgpRow, the simulation, Build from this, the settle round's lines, the games list, a frozen copy
//   §4 the card: "Demon line · the regular line … is N%", the intro, a combo of yours holding one; no NaN, no odds
//   §6 the next line after a win, toned down (the user: "over 3.5 which passed then over 4.5 which passed then it said over 5.5 which is now
//      slowly moving to a coinflip from original being 88% … lets tone that down for all sports")
//   §7 the review: in-game a demon line priced from the numbers alone (never the pick's own confidence); the 1.36 shape kept for an
//      older tab (its Results line and learner); a combo of yours with the panel's demon's very legs counted once (dm 2); one built from a
//      1.36–1.39 demon a demon slip (dm); the live check starts a live game's first reading with the switch off
//   §5 ⚙ "Claude reads again during the game" off: no automatic in-game reading — opening a game past halfway, a score update; the
//      halftime look no longer promised; Refresh still reads; on (the default): as before
//   node tests/v140_unit.js
const { load, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git'); // (1.70.0: a commit this checkout lacks fails in a shallow clone — tests/_git.js)

const T = 60;
const NAMES = ['sgpBuild', 'sgpRow', 'sgpLeg', 'sgpLines', 'sgpDemonLines', 'sgpDemonSearch', 'sgpDemonRow', 'sgpSimFor', 'sgpCombo', 'sgpVar', 'sgpPrice', 'sgpTally', 'sgpLearn', 'sgpRecLine',
  'sgpResHtml', 'sgpCardHtml', 'learnInputs', 'learnInputsBack', 'sgpDemon', 'sgpLegTxt', 'sgpLoad', 'sgpPriceMine', 'sgpFreezeRec', 'settleOf', 'multiLegDone', 'gradeSgp', 'lendFinal', 'tagBets', 'genLines', 'genPred', 'supportOf',
  'trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'onClick', 'settings', 'betRelation', 'againstRel', 'zOf', 'phi', 'isDemonRef', 'SGP_PAD', 'SGP_N', 'SGP_SURE',
  'carryEarlier', 'cutTxt', 'PICKS_SYSTEM', 'NEXT_CUT', 'DEMON_MIN', 'DEMON_MAX', 'DEMON_FLOOR', 'DEMON_TOP', 'DEMON_AIM', 'DEMON_LEG_LO', 'DEMON_LEG_HI', 'DEMON_GAP', 'DEMON_TEAM', 'DEMON_CUT', 'CSS'];
const nets = [];
const fetch = (u, o) => { nets.push([(o && o.method) || 'GET', String(u)]); return new Promise(() => {}); };
const S0 = load(NAMES, { settings: { totalsHigh: false, minConf: T, learn: true } }, { fetch });
const { FX, moment, build, lend } = require('./_sgp_fx')(S0, T);
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const deep = x => JSON.parse(JSON.stringify(x));
const tap = (X, act, data = {}) => X.onClick({ target: { closest: () => ({ dataset: { act, ...data }, closest: () => null, getAttribute: k => data[k] ?? null }) } });
const cl = p => Math.min(0.995, Math.max(0.005, p));

(async () => {
  // ── 1. the demon lines and their combo ─────────────────────────────────────────────────────────────────────────────────────────────
  {
    const bad = [], seen = { n: 0, legs: 0, over: 0, under: 0, props: 0 };
    for (const sp of Object.keys(FX)) for (const fl of [null, 0.5]) for (const T2 of [55, 60, 65, 75, 83]) {
      const b = build(S0, fl == null ? moment(FX[sp]()) : moment(FX[sp](), fl), { T: T2 }), out = b.out, sim = S0.sgpSimFor(b.saved), tag = `${sp} ${fl ?? 'pre'} bar ${T2}`;
      const sugs = new Set((out.list || []).flatMap(x => x.legs));
      for (const d of out.demon || []) {
        seen.n++;
        if (d.w !== 'demon' || !/^d:/.test(d.id) || d.size !== d.legs.length || d.size < S0.DEMON_MIN || d.size > S0.DEMON_MAX || d.c < S0.DEMON_FLOOR || d.c >= S0.DEMON_TOP || d.lift < 1) bad.push(`${tag}: ${d.id} ${d.size} ${d.c}% ×${d.lift}`);
        if (d.legs.some(r => !S0.isDemonRef(r) || sugs.has(r))) bad.push(`${tag}: a leg that is no demon line — ${d.legs}`);
        const f = S0.sgpCombo(sim, d.legs); if (!f || f.c !== d.c) bad.push(`${tag}: its chance isn't the simulation's — ${d.c} vs ${f && f.c}`);
        const players = d.legs.map(r => (/^pl:([^:]+):/.exec(sim.legs.get(r)?.v || '') || [])[1]).filter(Boolean), team = d.legs.filter(r => !/^d(?:g)?P/.test(r)).length;
        if (new Set(players).size !== players.length) bad.push(`${tag}: one player twice — ${players}`);
        if (team > S0.DEMON_TEAM) bad.push(`${tag}: ${team} team lines`);
        for (const r of d.legs) {
          seen.legs++;
          const x = S0.sgpRow(b.saved, r), row = x && x[0], L = sim.legs.get(r), base = row && row.demon && sim.legs.get(row.demon.of);
          if (!row || !L || !base) { bad.push(`${tag}: ${r} unread`); continue; }
          if (x[1]) seen.props++;
          if (!L.mar && L.dir > 0) seen.over++; else if (!L.mar) seen.under++;
          const steps = (L.L - base.L) * L.dir;
          if (L.v !== base.v || L.dir !== base.dir || !(steps >= 1) || Math.abs(steps - Math.round(steps)) > 1e-9) bad.push(`${tag}: ${r} isn't a harder line of ${row.demon.of} (${base.L} → ${L.L}, dir ${L.dir})`);
          if (!(+out.leg[row.demon.of].c >= T2) || +row.demon.c !== Math.round(+out.leg[row.demon.of].c)) bad.push(`${tag}: ${r}'s regular line isn't at the bar`);
          if (L.c < S0.DEMON_LEG_LO || L.c > S0.DEMON_LEG_HI || L.c > +row.demon.c - S0.DEMON_GAP || L.c !== out.leg[r].c) bad.push(`${tag}: ${r} at ${L.c}% (its regular ${row.demon.c}%)`);
          const fam = String(L.b?.k || '').split('|')[0];
          if (!x[1] && !(fam === 'total' || (fam === 'spread' && L.mar))) bad.push(`${tag}: ${r} is a ${fam}`);
          if (L.q !== base.q) bad.push(`${tag}: ${r} isn't its regular line's bet`);
          if (/confidence|risk|reason|alt_/.test(Object.keys(row).join(' '))) bad.push(`${tag}: ${r} carries the pick's own fields — ${Object.keys(row)}`);
        }
      }
    }
    check(`every fixture, pre-game and at half time, bars 55 to 83: each demon combo 2–6 demon lines, ${S0.DEMON_FLOOR}%+ and under ${S0.DEMON_TOP}% together (the simulation's own chance), lift ≥ 1, one line a player, ${S0.DEMON_TEAM} team lines at most; each leg a harder line (whole points) of a line at the bar on the same bet, ${S0.DEMON_LEG_LO}–${S0.DEMON_LEG_HI}% and ${S0.DEMON_GAP}+ under it — never a moneyline, both teams to score or double chance, never a suggestion's leg (${seen.n} demons, ${seen.legs} legs)`,
      !bad.length && seen.n >= 20, bad.slice(0, 12));
    check(`…Overs first: ${seen.over} Over legs, ${seen.under} Unders — and players' lines among them (${seen.props})`, seen.over > 3 * seen.under && seen.props >= 10, seen);

    // its chance: the line at the bar moved by the probit step the reading's own price takes between the two lines
    const b = build(S0, moment(FX.nba())), sim = S0.sgpSimFor(b.saved), dl = Object.entries(b.out.dl || {});
    const priced = dl.map(([ref, { t: row, p }]) => {
      const [, , t0, alt] = S0.sgpRow(b.saved, row.demon.of), isProp = !!p;
      const pr = (r, a) => (isProp ? S0.supportOf(r, true, a, null, null, null, true) : b.support(r, false, a));
      const c = Math.round(100 * S0.phi(S0.zOf(cl(row.demon.c / 100)) - S0.zOf(cl(pr(t0, alt) / 100)) + S0.zOf(cl(pr(row, false) / 100))));
      return [ref, c, b.out.leg[ref].c];
    });
    check('a demon line\'s chance is its regular line\'s, moved by the probit step the reading\'s own price (a prop\'s plain count) takes between the two lines', priced.length >= 2 && priced.every(([, a, c]) => Math.abs(a - c) <= 1), priced);
    check('…the reading\'s own words of the regular line beside it, and of the demon line itself ("Over 27.5", "BOS Team Total: Over 119.5")', dl.every(([ref, { t }]) => t.demon.line && /\d/.test(t.demon.line) && /\d/.test(S0.sgpLegTxt(b.saved, ref))), dl.map(([r, { t }]) => `${S0.sgpLegTxt(b.saved, r)} ← ${t.demon.line}`));

    // checked every way on five demon lines (every pair, 3 and 4 fit the beam of 16)
    const lines = S0.sgpLines(b.saved, T), all = S0.sgpDemonLines(lines, b.out, sim, b.saved, { sport: 'nba', support: b.support, liveG: false, parts: b.saved.sgp.prep.parts });
    const isOver = r => { const l = sim.legs.get(r); return !l.mar && l.dir > 0; }, isTeam = r => !/^d(?:g)?P/.test(r);
    const pickFive = (want) => { const o = []; for (const d of all) if (o.length < 5 && want(d.ref)) o.push(d.ref); return o; };
    const L = r => sim.legs.get(r), compat = (x, y) => { const a = L(x), c = L(y), pa = /^pl:([^:]+):/.exec(a.v), pb = /^pl:([^:]+):/.exec(c.v); if (a.q === c.q || (a.v === c.v && a.dir === c.dir) || (pa && pb && pa[1] === pb[1])) return false; let rr = null; try { rr = S0.betRelation(a.b, c.b); } catch { rr = null; } return !S0.againstRel(rr); };
    const subsets = (arr, k) => (k === 0 ? [[]] : arr.length < k ? [] : [...subsets(arr.slice(1), k - 1).map(s => [arr[0], ...s]), ...subsets(arr.slice(1), k)]);
    const brute = C => {
      const valid = new Map(), cut = S0.DEMON_CUT; let best = null;
      for (let n = 2; n <= Math.min(C.length, S0.DEMON_MAX); n++) for (const s of subsets(C, n)) {
        if (!s.every((r, i) => s.slice(i + 1).every(q => compat(r, q))) || s.filter(isTeam).length > S0.DEMON_TEAM) continue;
        if (n >= 3 && !s.some(r => valid.has(s.filter(q => q !== r).slice().sort().join('+')))) continue;
        const x = S0.sgpCombo(sim, s); if (!(x && x.p > 0 && x.lift >= 1 && x.cond < S0.SGP_PAD && x.p * S0.SGP_N >= cut)) continue;
        valid.set(s.slice().sort().join('+'), x);
        const ov = s.filter(isOver).length;
        if (x.c >= S0.DEMON_FLOOR && x.c < S0.DEMON_TOP && (!best || n > best.n || (n === best.n && (ov > best.ov || (ov === best.ov && (x.c > best.x.c || (x.c === best.x.c && x.lift > best.x.lift))))))) best = { n, s, x, ov };
      }
      return best;
    };
    const five = pickFive(() => true), fOver = five.filter(isOver);
    const got = S0.sgpDemonSearch(five, sim), exp = brute(fOver) || brute(five);
    check('…on five demon lines, checked every way: the most legs still 10%+ and under 50%, the most Overs, the likeliest — the Overs\' own demon whenever they make one',
      five.length === 5 && (exp ? !!got.all && got.all.legs.length === exp.n && got.all.c === exp.x.c && got.all.legs.filter(isOver).length === exp.ov : !got.all), [five, got.all && [got.all.legs, got.all.c], exp && [exp.s, exp.x.c]]);
    check('…a single line makes no demon combo', all.length >= 1 && !S0.sgpDemonSearch([all[0].ref], sim).all);
    // a team line that holds no number to move (a rung, a yes / no question) gets no demon line; a spread's side at its new handicap
    const sp = { market: 'Spread', pick: 'CLE -3.5', team: 'CLE', counts: 'score' }, spRow = S0.sgpDemonRow(sp, false, false, { mar: 1, dir: -1, L: -3.5 }, -5.5);
    const aw = S0.sgpDemonRow({ market: 'Spread', pick: 'IND +6.5' }, false, false, { mar: 1, dir: 1, L: -6.5 }, -3.5);
    check('sgpDemonRow: a spread\'s side by more ("CLE -3.5" → "CLE -5.5", "IND +6.5" → "IND +3.5"), a total\'s number moved ("PIT Over 2.5" → "PIT Over 3.5"), none for a rung or a yes / no; nothing of the pick\'s own confidence or reasons',
      spRow.pick === 'CLE -5.5' && aw.pick === 'IND +3.5' && S0.sgpDemonRow({ market: 'PIT Team Total', pick: 'PIT Over 2.5', confidence: 70, reason: 'r', alt_pick: 'Over 1.5' }, false, false, { dir: 1, L: 2.5 }, 3.5).pick === 'PIT Over 3.5'
      && S0.sgpDemonRow({ market: 'Total Goals', pick: '7+' }, false, false, { dir: 1, L: 6.5 }, 7.5) === null && S0.sgpDemonRow({ market: 'Total Goals Over 5.5?', pick: 'Yes' }, false, false, { dir: 1, L: 5.5 }, 6.5) === null
      && !('confidence' in spRow) && !('reason' in spRow), [spRow, aw]);
  }

  // ── 2. a demon slip is in no record: its hits counted, never its misses ───────────────────────────────────────────────────────────
  {
    const rows = [{ id: 'd:a+b+c', w: 'demon', n: 3, refs: ['dT1', 'dT2', 'dP1'], c: 14, ind: 6, kg: null, done: 'won', legs: ['won', 'won', 'won'] },
      { id: 'd:x+y', w: 'demon', n: 2, refs: ['dT3', 'dP2'], c: 22, ind: 20, kg: null, done: 'lost', legs: ['won', 'lost'] },
      { id: 'u1', w: 'mine', n: 2, refs: ['dT1', 'T2'], c: 30, ind: 25, kg: null, done: 'lost', legs: ['lost', 'won'], dm: 1 },
      { id: 'u2', w: 'mine', n: 2, refs: ['T1', 'T2'], c: 55, ind: 50, kg: null, done: 'won', legs: ['won', 'won'] },
      { id: 'a+b', w: 'best', n: 2, refs: ['T1', 'T2'], c: 64, ind: 60, kg: [64, 64, 64, 64, 64, 64, 64], done: 'lost', legs: ['won', 'lost'] }];
    const t = S0.sgpTally({ rows });
    check('the tally: demon slips — the panel\'s and a combo of yours holding a demon line — in no record: 1 hit, no miss anywhere (1.36\'s w / l kept at 0 for an older tab); yours 1-0 (the plain one), the panel\'s 0-1',
      t.demon.hit === 1 && t.demon.l === 0 && t.demon.w === 0 && t.mine.w === 1 && t.mine.l === 0 && t.sug.w === 0 && t.sug.l === 1, t);
    const h = strip(S0.sgpResHtml(t, { sgp: {}, sport: 'nba' }));
    check('…Results: "demon slips: 1 hit (misses not counted)", each demon row "not in the record" — never a demon W-L', /· demon slips: 1 hit \(misses not counted\)/.test(h) && /Demon · 3 legs · not in the record/.test(h) && /Yours · demon · 2 legs · not in the record/.test(h) && !/demon \d+-\d+/.test(h), h);
    check('…a demon slip that only missed shows no number (its row still says how it ended)', (() => { const o = S0.sgpTally({ rows: [rows[1]] }), hh = strip(S0.sgpResHtml(o, { sgp: {}, sport: 'nba' })); return o.demon.hit === 0 && !/demon slips/.test(hh) && /✗ Demon · 2 legs · not in the record/.test(hh); })());
    check('…a 1.36–1.39 tally (demon w-l) shows its wins as hits, never its losses', (() => { const o = deep(t); o.demon = { w: 2, l: 5, r: 0, o: 0 }; const hh = strip(S0.sgpResHtml(o, { sgp: {}, sport: 'nba' })); return /demon slips: 2 hit/.test(hh) && !/2-5|5/.test(hh.match(/demon slips[^·]*/)[0]); })());
    const Ld = {}; S0.sgpLearn(Ld, { rows, live: false }, 'pre', null);
    check('the learner: a demon slip never in the panel\'s record, yours or κ — a hit counted (demon.hit 1), a miss nowhere', Ld.sgp.demon.hit === 1 && Ld.sgp.pre.w === 0 && Ld.sgp.pre.l === 1 && Ld.sgp.mine.w === 1 && Ld.sgp.mine.l === 0 && (Ld.sgp.kll?.pre?.n || 0) === 1, Ld.sgp);
    check('…📈: "demon slips: 1 hit (their misses aren\'t counted — long shots by design)", no demon W-L', /demon slips: 1 hit \(their misses aren't counted — long shots by design\)/.test(S0.sgpRecLine(Ld)) && !/demon combos \d/.test(S0.sgpRecLine(Ld)), S0.sgpRecLine(Ld));
    const back = S0.learnInputsBack(JSON.parse(JSON.stringify(S0.learnInputs({ sgp: { live: false, rows } }, 'pre')))), Lw = {}; S0.sgpLearn(Lw, back.sgp, 'pre', null);
    check('…the daily walk (a review put back from its learner inputs) keeps a combo of yours holding a demon line out of yours: the same record', JSON.stringify(Lw.sgp) === JSON.stringify(Ld.sgp) && back.sgp.rows[2].dm === 1, [Lw.sgp && Lw.sgp.mine, back.sgp && back.sgp.rows[2]]);
    const old = { sgp: { v: 1, demon: { w: 1, l: 4, r: 0, o: 0, sumC: 60 } } };
    check('…a 1.36–1.39 learner record: its wins as hits, its losses never shown', /demon slips: 1 hit/.test(S0.sgpRecLine(old)) && !/1-4|0-4/.test(S0.sgpRecLine(old)), S0.sgpRecLine(old));
  }

  // ── 3. the demon lines' rows everywhere a leg is read ──────────────────────────────────────────────────────────────────────────────
  {
    const b = build(S0, moment(FX.nba())), saved = { ...deep(b.saved), kind: 'pre', bar: T, sport: 'nba' }, dm = saved.sgp.demon[0], ref = dm.legs[0];
    check('sgpRow reads a demon line from the reading\'s combos (sgp.dl) — none for one it doesn\'t hold', !!S0.sgpRow(saved, ref) && S0.sgpRow(saved, ref)[3] === false && S0.sgpRow(saved, 'dT99') === null);
    check('…only the demon lines a demon combo holds are kept, with their chances', Object.keys(saved.sgp.dl).every(r => saved.sgp.demon.some(x => x.legs.includes(r)) && Number.isFinite(saved.sgp.leg[r].c)));
    const fz = S0.sgpFreezeRec(saved);
    check('…a frozen copy (a reading replaced in its slot) keeps them for a combo of yours', !!S0.sgpRow(fz, ref) && S0.sgpRow(fz, ref)[0].demon.of === saved.sgp.dl[ref].t.demon.of);
    const px = S0.sgpPriceMine(saved, dm.legs);
    check('…your combo of them is priced from the reading (sgpSimFor holds the demon lines): Build from this keeps the demon\'s chance', !!px && px.c === dm.c, px);
    const FIN = { id: 7, sport: 'nba', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 131, homeTeamScore: 104, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'DAL', name: 'Mavericks' } };
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
    const STATS = { playerBoxScores: [], gameBoxScore: { periods: [['1st', 33, 26], ['2nd', 33, 27], ['3rd', 33, 25], ['4th', 32, 26]].map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h })), teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': '18/40', reb: 47 /* (since R-065 a demon here holds a side's rebounds) */ }) }, { teamId: 2, statValues: sv({ '3fg': '11/35', reb: 41 }) }] } };
    const se = S0.settleOf(saved, 'nba', FIN, STATS, true), dTeam = Object.keys(saved.sgp.dl).filter(r => !/^d(?:g)?P/.test(r));
    check('the settle round settles the demon lines a reading holds (settled.lines by ref) — a slip holding one ends with its game', dTeam.length >= 1 && dTeam.every(r => /^(won|lost|push)$/.test(se.lines[r])), [dTeam, se && se.lines]);
    check('…and the games list / my slip read them from there (multiLegDone)', dTeam.every(r => S0.multiLegDone({ ...saved, settled: se }, r) === se.lines[r]));
    const G = S0.gradeSgp(saved, 'nba', FIN, STATS, false, [{ ref: 'D' + ref.slice(1).toUpperCase(), result: 'win' }], null);
    const dRow = G && G.rows.find(x => x.w === 'demon');
    check('the review grades the demon on the box alone (a review result never stands in for a demon line), and its row stays out of every count', !!dRow && S0.sgpTally(G).demon.hit === (dRow.done === 'won' ? 1 : 0) && S0.sgpTally(G).sug.w + S0.sgpTally(G).sug.l <= G.rows.filter(x => x.w !== 'demon').length, dRow);
  }

  // ── 4. on the panel ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const b = build(S0, moment(FX.nba())), PRE = { ...deep(b.saved), kind: 'pre', bar: T, sport: 'nba', at: Date.now() - 600000 };
    const X = load(NAMES, { settings: { totalsHigh: false, minConf: T, learn: true } }, { fetch });
    Object.assign(X.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game: { id: 7, sport: 'nba', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'BOS' }, homeTeam: { id: 2, key: 'DAL', name: 'DAL' }, dateTime: new Date(Date.now() + 3 * 3600e3).toISOString() }, gameAt: Date.now(), data: PRE, preds: { pre: PRE, live: null, half: null, live2: null }, phase: 'done' });
    X.view.lmode = 'pre'; X.view.tab = 'sgp'; X.view.userTab = true;
    const dm = X.sgpDemon(PRE), hs = String(X.predHtml()), card = hs.split('<div class="best sgp').slice(1).find(x => x.includes('class="fire"')) || '', txt = strip(card);
    check('the Combos tab\'s demon card: "Demon lines — each a harder line than a pick at your bar …", each leg "Demon line · the regular line … is N%", never in the record — no NaN, no odds or price',
      !!dm && /Demon lines — each a harder line than a pick at your bar/.test(txt) && /never in the record/.test(txt) && (txt.match(/Demon line · the regular line [^·]+? is \d+%/g) || []).length === dm.size && !odd(card) && !/odds|payout|price|value/i.test(txt.replace(/no odds|never a price/gi, '')), txt.slice(0, 600));
    tap(X, 'sgpFrom', { id: dm.id });
    const st = X.sgpLoad(), mine = st.combos.find(c => c.id === st.open);
    check('"Build from this": your combo holds the demon lines at the demon\'s chance', !!mine && mine.legs.map(l => l.ref).join() === dm.legs.join() && mine.c === dm.c, mine);
    const hm = strip(X.sgpCardHtml(mine, PRE, { mine: true, open: true, head: 'Your combo' }));
    check('…its card says it is a demon slip, never in the record', /It holds a demon line — a demon slip: never in the record/.test(hm), hm.slice(0, 300));
  }

  // ── 5. ⚙ "Claude reads again during the game" ───────────────────────────────────────────────────────────────────────────────────
  {
    const IND = { id: 1, key: 'IND', name: 'Pacers' }, CLE = { id: 2, key: 'CLE', name: 'Cavaliers' };
    const game = { id: 702, sport: 'nba', season: 2026, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: IND, homeTeam: CLE, dateTime: new Date(Date.now() - 80 * 60000).toISOString(),
      period: 3, periodName: '3rd', timeRemainingMinutes: 11, timeRemainingSeconds: 40, awayTeamScore: 52, homeTeamScore: 60 };
    const pre = { at: Date.now() - 3 * 3600e3, ver: '1.39.0', kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, bar: 60, start: game.dateTime, frac: 1, fracRaw: 1,
      pred: { projected_points: { away: 108, home: 116 }, winner: { team: 'CLE', win_probability: 70 }, player_projections: [], team_picks: [{ market: 'Total Points', pick: 'Over 210.5', confidence: 88, team: 'game', counts: 'score', reason: 'r', against: 'a' }], player_props: [] } };
    const READ = { summary: 's', winner: { team: 'CLE', win_probability: 80 }, projected_points: { away: 104, home: 118 }, period_points: [], team_stats: [], market_reads: [], player_projections: [], key_factors: ['LIVE NOW: x'], risks: ['LIVE NOW: y'], poll_picks: [] };
    const PICKS = { team_picks: [{ market: 'Moneyline', pick: 'CLE', confidence: 80, team: 'CLE', counts: 'score', reason: 'r', against: 'a', still_open: true }], player_props: [] };
    const mk = (liveAi) => {
      const st = { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true, ...(liveAi === undefined ? {} : { liveAi }) }, 'pred:nba:702': JSON.parse(JSON.stringify(pre)) };
      const C = { claude: 0, methods: [], grace: 0 };
      const f = async (url, init) => { const p = new URL(url).pathname; C.methods.push(String((init && init.method) || 'GET').toUpperCase()); let body = {};
        if (p === '/games/702/sport/nba/light') body = { game: { ...game } }; else if (/^\/teams\/\d+\/sport\/nba$/.test(p)) body = { team: +p.split('/')[2] === 1 ? IND : CLE };
        return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
      const S = load(['run', 'cur', 'view', 'wrappedFetch', 'predHtml', 'settings', 'settingsHtml', 'watchMode', 'DEFAULTS', 'SET_NEW', 'liveCheck'], st, { fetch: f, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } },
        setTimeout: (fn, ms) => (ms === 6000 ? (C.grace++, setTimeout(fn, 3)) : ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
        claude: body => { C.claude++; (C.bodies ||= []).push(body); return C.claude % 2 ? READ : PICKS; } });
      return { S, st, C, open: async () => { await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); Object.assign(S.cur, { key: 'nba:702', gameId: 702, sport: 'nba', watch: { id: 702, sport: 'nba' }, preds: { pre: st['pred:nba:702'], live: null, half: null, live2: null } }); } };
    };
    {
      const Z = mk();
      const sh = String(Z.S.settingsHtml());
      check('⚙: "Claude reads again during the game by itself" — on by default, kept from an older tab\'s write (SET_NEW)', Z.S.DEFAULTS.liveAi === true && Z.S.SET_NEW.includes('liveAi') && /data-set="liveAi" checked> Claude reads again during the game by itself/.test(sh), sh.match(/[^>]*liveAi[^<]*/));
    }
    {
      const Z = mk(false);
      await Z.open(); await Z.S.run(false);
      check('off: opening a game past halfway that has its pre-game reading starts no halftime look — no wait, no Claude call, the pre-game reading on screen', Z.C.claude === 0 && Z.C.grace === 0 && !Z.st['pred:nba:702:half'] && Z.S.cur.phase === 'done', { claude: Z.C.claude, grace: Z.C.grace, phase: Z.S.cur.phase });
      await Z.S.run(false, { kind: 'half', rerun: true, reason: 'score', from: '50-60' });
      check('…nor a score update the live check would start', Z.C.claude === 0 && !Z.st['pred:nba:702:live2']);
      Z.S.cur.game = { ...game }; Z.S.cur.data = Z.S.cur.preds.pre;
      check('…the watch list no longer promises the halftime look', Z.S.watchMode(Z.S.cur.preds.pre) === '');
      await Z.S.run(true);
      check('…Refresh still reads it (two Claude calls, a halftime reading saved)', Z.C.claude === 2 && !!Z.st['pred:nba:702:half'], Z.C.claude);
      check('…GET only to Real', Z.C.methods.every(m => m === 'GET'), [...new Set(Z.C.methods)]);
    }
    {
      const Z = mk(false); delete Z.st['pred:nba:702']; Z.S.cur.preds = { pre: null, live: null, half: null, live2: null };
      await Z.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); Object.assign(Z.S.cur, { key: 'nba:702', gameId: 702, sport: 'nba', watch: { id: 702, sport: 'nba' }, preds: { pre: null, live: null, half: null, live2: null } });
      await Z.S.run(false);
      check('off: a live game with no reading still gets its first one (the only one it gets by itself)', Z.C.claude === 2 && !!(Z.st['pred:nba:702:half'] || Z.st['pred:nba:702:live']), Z.C.claude);
    }
    {
      // (the review: the live check's own gate let nothing by with the switch off — a live game opened with no reading got none from it)
      const Z = mk(false); delete Z.st['pred:nba:702'];
      await Z.S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); Object.assign(Z.S.cur, { key: 'nba:702', gameId: 702, sport: 'nba', watch: { id: 702, sport: 'nba' }, preds: { pre: null, live: null, half: null, live2: null }, phase: 'ready' });
      await Z.S.liveCheck(); for (let i = 0; i < 200 && Z.C.claude < 2; i++) await new Promise(r => setTimeout(r, 10)); for (let i = 0; i < 300 && !(Z.st['pred:nba:702:half'] || Z.st['pred:nba:702:live']); i++) await new Promise(r => setTimeout(r, 10)); // (1.63.16: the steps after Claude give the page its turns — waited for the save itself, not a fixed 30 ms)
      check('off: the live check still starts a live game\'s first reading when it has none (its own gate asks for a reading as run() does)', Z.C.claude === 2 && !!(Z.st['pred:nba:702:half'] || Z.st['pred:nba:702:live']), Z.C.claude);
      const Y = mk(false); await Y.open(); Y.S.cur.phase = 'done'; Y.S.cur.data = Y.S.cur.preds.pre;
      await Y.S.liveCheck(); await new Promise(r => setTimeout(r, 120));
      check('…and none for a game that has its pre-game reading (no halftime look from the live check)', Y.C.claude === 0 && !Y.st['pred:nba:702:half'], Y.C.claude);
    }
    {
      const Z = mk(); await Z.open(); await Z.S.run(false);
      check('on (the default): the halftime look starts as before', Z.C.claude === 2 && !!Z.st['pred:nba:702:half'], Z.C.claude);
    }
    {
      // §6 through a reading: the pre-game Over 90.5 won, then the live reading's Over 100.5 (its next line) won too — the picks step is told the
      // second is itself a next line: no further line
      const Z = mk(); const live = { ...JSON.parse(JSON.stringify(pre)), at: Date.now() - 1200e3, kind: 'live', frac: 0.55, fracRaw: 0.55, live: { away: 48, home: 50, period: '2nd', clock: '3:00' },
        pred: { ...JSON.parse(JSON.stringify(pre.pred)), team_picks: [{ market: 'Total Points', pick: 'Over 100.5', confidence: 80, team: 'game', counts: 'score', reason: 'r', against: 'a' }] } };
      Z.st['pred:nba:702'].pred.team_picks[0] = { market: 'Total Points', pick: 'Over 90.5', confidence: 88, team: 'game', counts: 'score', reason: 'r', against: 'a' };
      Z.st['pred:nba:702:live'] = live;
      const bodies = []; const S1 = Z.S; await Z.open(); Z.S.cur.preds.live = Z.st['pred:nba:702:live'];
      await S1.run(true);
      const users = (Z.C.bodies || []).map(b => String(b?.messages?.[0]?.content || '')), keep = users.map(u => (u.match(/# KEEP THE EARLIER LINES[^]*?(?=\n\n|$)/) || [''])[0]).find(Boolean) || '';
      check('a reading after two lines of one market won: the picks step reads "WON: … Over 90.5" and "WON (itself a next line — no further line): … Over 100.5"', /- WON: Total Points: Over 90\.5/.test(keep) && /- WON \(itself a next line — no further line\): Total Points: Over 100\.5/.test(keep) && /a market steps up once a game/.test(keep), keep.slice(0, 600));
    }
  }
  // ── 6. the next line after a win, toned down ─────────────────────────────────────────────────────────────────────────────────────
  {
    const names = { a: ['NYR', 'Rangers', 'New York Rangers'], h: ['COL', 'Avalanche', 'Colorado Avalanche'] };
    const pre = { at: Date.now() - 3 * 3600e3, kind: 'pre', sport: 'nhl', names }, live = { at: Date.now() - 1800e3, kind: 'live', sport: 'nhl', names, live: { away: 2, home: 2 } };
    const tp = (pick, c, o = {}) => ({ market: 'Total Goals', pick, confidence: c, team: 'game', counts: 'score', reason: 'r', against: 'a', ...o });
    const PRICE = { 4.5: 93, 5.5: 67, 6.5: 31, 7.5: 11 }, priced = t => { const L = +String((t.promoted ? t.alt_pick : t.pick) || '').replace(/[^\d.]/g, ''); return PRICE[L] ?? null; };
    const ctx = (sport = 'nhl') => ({ T: 60, sport, names, cap: 95, proj: () => ({ projection: 6.1 }), at0: () => null, state: () => ({ done: null }), anchored: () => null,
      price: row => priced(row), priceOf: (t, isProp, alt) => priced(alt ? { ...t, promoted: true } : t) });
    const won35 = { t: tp('Over 3.5', 82), isProp: false, r: pre, done: 'won' }, won45 = { t: tp('Over 4.5', 85), isProp: false, r: live, done: 'won' };
    // the NHL game: Over 3.5 and 4.5 won; this reading's Over 5.5 at 89%
    const P2 = { team_picks: [tp('Over 5.5', 89, { market: 'Total Goals (live line)' }), { market: 'Moneyline', pick: 'COL', confidence: 70, team: 'COL', counts: 'score', reason: 'r', against: 'a' }], player_props: [] };
    const o2 = S0.carryEarlier(P2, [won35, won45], ctx()), t2 = P2.team_picks[0];
    check('Over 3.5 and Over 4.5 won, Claude\'s Over 5.5 at 89%: priced from what is still to come — the projection\'s 67%, less 5 for each of the two lines won: 57%, under the bar', t2.confidence === 57 && t2.cut && t2.cut.why === 'next' && t2.cut.from === 89 && t2.cut.sup === 67 && t2.cut.d === 2 && o2.toned === 1, { c: t2.confidence, cut: t2.cut });
    check('…marked a next line after the latest line that won (Over 4.5), and the card says why it was lowered — no %-to-hit-now, no NaN', t2.carry && t2.carry.next && t2.carry.lw === 4.5 && /Lowered from 89%<\/b> — a next line: 2 lines of it have won, so it is priced from what is still to come — 10 under the 67% the projection supports/.test(S0.cutTxt(t2)) && !odd(S0.cutTxt(t2)), [t2.carry, S0.cutTxt(t2)]);
    check('…a pick of another question (COL to win) is left as it was', P2.team_picks[1].confidence === 70 && !P2.team_picks[1].cut);
    // one line won: 5 under
    const P1 = { team_picks: [tp('Over 5.5', 89)], player_props: [] }; S0.carryEarlier(P1, [won45], ctx());
    check('one line won (Over 4.5): its next line at most the projection\'s 67% less 5 — 62%', P1.team_picks[0].confidence === 62 && P1.team_picks[0].cut.d === 1, P1.team_picks[0]);
    const P0 = { team_picks: [tp('Over 5.5', 55)], player_props: [] }; S0.carryEarlier(P0, [won45], ctx());
    check('…a next line Claude already put under that keeps its own number', P0.team_picks[0].confidence === 55 && !P0.team_picks[0].cut);
    // the safer line of a next line too
    const PA = { team_picks: [tp('Over 6.5', 70, { alt_pick: 'Over 5.5', alt_confidence: 90 })], player_props: [] }; S0.carryEarlier(PA, [won45], ctx());
    check('…the main line and its safer line alike (Over 6.5 → 26, Over 5.5 → 62)', PA.team_picks[0].confidence === 26 && PA.team_picks[0].alt_confidence === 62 && PA.team_picks[0].alt_cut.why === 'next', PA.team_picks[0]);
    // the panel's own next line: after the first win only
    const Q1 = { team_picks: [], player_props: [] }; S0.carryEarlier(Q1, [won35], ctx());
    const own = Q1.team_picks.find(t => t.own === 'carry-next');
    check('Claude gave no next line after Over 3.5 won: the panel\'s own one at the aim after the cut — Over 4.5 at 88 (93 less 5; Over 5.5\'s 67 less 5 is under the aim), marked lowered from 93', !!own && own.pick === 'Over 4.5' && own.confidence === 88 && own.cut && own.cut.why === 'next' && own.cut.from === 93 && own.carry.next && own.carry.d === 1, own && { pick: own.pick, c: own.confidence, cut: own.cut });
    const Q2 = { team_picks: [], player_props: [] }; S0.carryEarlier(Q2, [won35, won45], ctx());
    check('…after Over 4.5 (itself a next line) won too: no panel line — a market steps up once a game', !Q2.team_picks.some(t => t.own === 'carry-next'), Q2.team_picks);
    // the props: a player's next line after his Over won, for any sport
    const pp = (line, c, o = {}) => ({ player: 'Pascal Siakam', market: 'Points', line: String(line), pick: 'over', projection: 30, range_low: 25, range_high: 35, confidence: c, reason: 'r', against: 'a', ...o });
    const PP = { team_picks: [], player_props: [pp(26.5, 70)] }, ctxP = { ...ctx('nba'), names: { a: ['IND'], h: ['CLE'] }, price: () => 64, priceOf: () => 64 };
    S0.carryEarlier(PP, [{ t: pp(15.5, 90), isProp: true, r: { ...pre, sport: 'nba', names: ctxP.names }, done: 'won' }], ctxP);
    check('a player\'s next line after his Over won (NBA): the same rule — 70% → 59 (64 less 5)', PP.player_props[0].confidence === 59 && PP.player_props[0].cut.why === 'next', PP.player_props[0]);
    check('the picks step is told: a next line about 80–85% from what is still to come, never reaching further, none after a next line that won (a market steps up once a game), the panel lowering it', /One already WON: at most one next line — the next safest line of the same market and side/.test(S0.PICKS_SYSTEM) && /a market steps up once a game/.test(S0.PICKS_SYSTEM) && /less 5 points for each line of that market already won/.test(S0.PICKS_SYSTEM) && S0.NEXT_CUT === 5);
  }

  // ── 7. the review's fixes ────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    // (a) in-game the tracker prices a count prop's base line from the pick's own confidence (its share of what's to come) and the demon
    //     row — which carries none — from its projection: one footing now, the numbers alone
    // (1.79.0 (M1): the tracker leans on the confidence only for a reading made before it — a new one's count goes by its projection, so the
    //  two footings are one there by themselves: the older reading is the case that needs the rule)
    const m = moment(FX.soccer(), 0.5); m.rec.ver = '1.70.12'; const b = build(S0, m), rows = [];
    for (const [ref, { t: row, p }] of Object.entries(b.out.dl || {})) {
      if (!p) continue;
      const [, , t0] = S0.sgpRow(b.saved, row.demon.of); lend(S0, m);
      // (1.69.0 (a): the regular line of a safer line's demon (a ref ending in A) is the safer line itself — its alt_line, not the main line.
      //  Before 1.69.0 the fixture's box rows (a display name only) were never read, every player "not in the box", and the two lines' prices
      //  agreed by that alone; now the box is read, the step is from the safer line's own price.)
      const isAlt = /A$/.test(String(row.demon.of)) && t0.alt_line != null;
      const bare = isAlt ? { ...t0, line: String(parseFloat(String(t0.alt_line).replace(/^[^\d.]+/, ''))), pick: /^under/i.test(String(t0.alt_line)) ? 'under' : 'over' } : { ...t0 };
      const own0 = isAlt ? { ...bare, confidence: t0.alt_confidence } : t0;
      delete bare.confidence; delete bare.alt_confidence; if (isAlt) { delete bare.alt_line; delete bare.alt_pick; delete own0.alt_line; delete own0.alt_pick; delete own0.alt_confidence; }
      const pr = r => S0.trackPick(r, true, m.rec, m.game, m.box).p * 100, step = q0 => Math.round(100 * S0.phi(S0.zOf(cl(row.demon.c / 100)) - S0.zOf(cl(q0 / 100)) + S0.zOf(cl(pr(row) / 100))));
      rows.push({ ref, got: b.out.leg[ref].c, bare: step(pr(bare)), own: step(pr(own0)) });
    }
    check('in-game (soccer at half time) a player\'s demon line is priced by the step between the two lines from the numbers alone — never the pick\'s own confidence, which the tracker leans on for the regular line and the demon row doesn\'t carry',
      rows.length >= 1 && rows.every(x => x.got === x.bare) && rows.some(x => x.own !== x.bare), rows);
  }
  {
    // (b) a 1.36–1.39 tab reading 1.40's records
    const old = gitShow('61a711e');
    if (!old) noHistory(check, '61a711e', 'a 1.36–1.39 tab reading 1.40\'s records');
    else {
      const O = load(['sgpLearn', 'sgpRecLine', 'sgpResHtml'], {}, { src: old, fetch });
      const rows = [{ id: 'd:a+b+c', w: 'demon', n: 3, refs: ['dT1', 'dT2', 'dP1'], c: 14, ind: 6, kg: null, done: 'won', legs: ['won', 'won', 'won'] },
        { id: 'u1', w: 'mine', n: 2, refs: ['dT1', 'T2'], c: 30, ind: 25, kg: null, done: 'lost', legs: ['lost', 'won'], dm: 1 },
        { id: 'u2', w: 'mine', n: 2, refs: ['T1', 'T2'], c: 55, ind: 50, kg: null, done: 'won', legs: ['won', 'won'] },
        { id: 'a+b', w: 'best', n: 2, refs: ['T1', 'T2'], c: 64, ind: 60, kg: [64, 64, 64, 64, 64, 64, 64], done: 'lost', legs: ['won', 'lost'] }];
      const h = strip(O.sgpResHtml(S0.sgpTally({ rows }), { sgp: {}, sport: 'nba' }));
      check('a 1.36–1.39 tab reading a 1.40 tally: its Results line still there (the panel\'s 0-1, yours 1-0), no NaN — a demon of { hit } alone made its sum NaN and hid the whole line', /the panel's 0-1/.test(h) && /yours 1-0/.test(h) && !odd(h), h);
      const L = {}; S0.sgpLearn(L, { rows, live: false }, 'pre', null);
      let err = null; try { O.sgpLearn(L, { rows: [{ id: 'd:q', w: 'demon', n: 3, refs: ['T1', 'T2', 'T3'], c: 18, ind: 9, kg: null, done: 'won', legs: ['won', 'won', 'won'] }, { id: 'd:r', w: 'demon', n: 3, refs: ['T1', 'T3', 'T4'], c: 16, ind: 8, kg: null, done: 'lost', legs: ['won', 'lost', 'won'] }], live: false }, 'pre', null); } catch (e) { err = String(e); }
      const D = L.sgp.demon;
      check('…a 1.36–1.39 tab adding its demon combos to a 1.40 learner record: no throw, its sums whole numbers (1.36\'s shape kept beside hit)', !err && ['w', 'l', 'r', 'o', 'sumC', 'sumInd', 'bm', 'bi'].every(k => Number.isFinite(D[k])) && D.w === 1 && D.l === 1 && D.hit === 1 && typeof D.bands === 'object', err || D);
      check('…and 1.40 reads that record as hits — its own and the older tab\'s win — never the older tab\'s loss; neither version writes NaN', /demon slips: 2 hit/.test(S0.sgpRecLine(L)) && !odd(S0.sgpRecLine(L)) && !odd(O.sgpRecLine(L)), [S0.sgpRecLine(L), O.sgpRecLine(L)]);
    }
  }
  {
    // (c) a combo of yours with the panel's demon's very legs (Build from this) is one demon slip: its hit counted once
    const rows = [{ id: 'd:a+b', w: 'demon', n: 2, refs: ['dT1', 'dP1'], c: 20, ind: 12, kg: null, done: 'won', legs: ['won', 'won'] },
      { id: 'u1', w: 'mine', n: 2, refs: ['dP1', 'dT1'], c: 20, ind: 12, kg: null, done: 'won', legs: ['won', 'won'], dm: 2 },
      { id: 'u2', w: 'mine', n: 2, refs: ['dT1', 'T3'], c: 25, ind: 20, kg: null, done: 'won', legs: ['won', 'won'], dm: 1 }];
    const t = S0.sgpTally({ rows }), Lc = {}; S0.sgpLearn(Lc, { rows, live: false }, 'pre', null);
    const back = S0.learnInputsBack(JSON.parse(JSON.stringify(S0.learnInputs({ sgp: { live: false, rows } }, 'pre')))), Lw = {}; S0.sgpLearn(Lw, back.sgp, 'pre', null);
    check('the panel\'s demon and your combo of its very legs both won: 2 hits, not 3 (dm 2 counted on the demon\'s own row) — the tally, the learner and the daily walk alike', t.demon.hit === 2 && Lc.sgp.demon.hit === 2 && Lw.sgp.demon.hit === 2 && back.sgp.rows[1].dm === 2 && back.sgp.rows[2].dm === 1 && t.rows.find(x => x.id === 'u1').dm === 2 && t.mine.w === 0, [t.demon, Lc.sgp.demon.hit, back.sgp.rows.map(x => x.dm)]);
    // through the review itself: Build from this on the panel's demon, then gradeSgp on the final box
    const b = build(S0, moment(FX.nba())), PRE = { ...deep(b.saved), kind: 'pre', bar: T, sport: 'nba', at: Date.now() - 600000 };
    const FIN = { id: 7, sport: 'nba', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 131, homeTeamScore: 104, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'Celtics' }, homeTeam: { id: 2, key: 'DAL', name: 'Mavericks' } };
    const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
    const STATS = { playerBoxScores: [], gameBoxScore: { periods: [['1st', 33, 26], ['2nd', 33, 27], ['3rd', 33, 25], ['4th', 32, 26]].map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h })), teamBoxScores: [{ teamId: 1, statValues: sv({ '3fg': '18/40', reb: 47 /* (since R-065 a demon here holds a side's rebounds) */ }) }, { teamId: 2, statValues: sv({ '3fg': '11/35', reb: 41 }) }] } };
    const mkX = rec => { const X = load(NAMES, { settings: { totalsHigh: false, minConf: T, learn: true } }, { fetch });
      Object.assign(X.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game: { id: 7, sport: 'nba', status: 'scheduled', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'BOS', name: 'BOS' }, homeTeam: { id: 2, key: 'DAL', name: 'DAL' }, dateTime: new Date(Date.now() + 3 * 3600e3).toISOString() }, gameAt: Date.now(), data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done' });
      X.view.lmode = 'pre'; X.view.tab = 'sgp'; X.view.userTab = true; return X; };
    const X = mkX(PRE), dm = X.sgpDemon(PRE); tap(X, 'sgpFrom', { id: dm.id });
    const G = X.gradeSgp(PRE, 'nba', FIN, STATS, false, [], 'nba:7'), mineRow = G && G.rows.find(x => x.w === 'mine'), dRow = G && G.rows.find(x => x.id === dm.id);
    check('…through the review: your combo built from the panel\'s demon is graded dm 2 beside the demon\'s own row, and counted once', !!mineRow && mineRow.dm === 2 && !!dRow && X.sgpTally(G).demon.hit === (dRow.done === 'won' ? 1 : 0) && X.sgpTally(G).mine.w + X.sgpTally(G).mine.l === 0, [mineRow, dRow && dRow.done]);
    // (d) a 1.36–1.39 demon (the most legs at your bar, no demon line) built from: a demon slip all the same
    const OLD = deep(PRE); delete OLD.sgp.dl; const legs = (OLD.sgp.list.find(x => x.legs.length >= 3) || OLD.sgp.list[0]).legs.slice();
    OLD.sgp.demon = [{ id: 'd:' + legs.join('+'), w: 'demon', size: legs.length, legs, c: 21, ind: 15, lift: 1.3, y: 0, weak: legs[0], weakP: 60, tie: null, kg: null }];
    const Y = mkX(OLD); tap(Y, 'sgpFrom', { id: OLD.sgp.demon[0].id });
    const st = Y.sgpLoad(), mine = st.combos.find(c => c.id === st.open), hm = strip(Y.sgpCardHtml(mine, OLD, { mine: true, open: true, head: 'Your combo' }));
    const G2 = Y.gradeSgp(OLD, 'nba', FIN, STATS, false, [], 'nba:7'), r2 = G2 && G2.rows.find(x => x.w === 'mine');
    check('Build from this on a 1.36–1.39 demon (regular legs, no demon line): your combo is marked a demon slip (dm), says so, and is graded dm 2 — never in your record', !!mine && mine.dm === 1 && /Built from a demon combo — a demon slip: never in the record/.test(hm) && !!r2 && r2.dm === 2 && Y.sgpTally(G2).mine.w + Y.sgpTally(G2).mine.l === 0, [mine && mine.dm, r2 && r2.dm, hm.slice(0, 200)]);
    const raw = Y.store['sgp:nba:7']; raw.combos.forEach(c => { delete c.dm; });
    const G3 = Y.gradeSgp(OLD, 'nba', FIN, STATS, false, [], 'nba:7'), r3 = G3 && G3.rows.find(x => x.w === 'mine');
    check('…the same legs put together with ＋ (not built from the demon) are a combo of yours like any other — no dm', !!r3 && !('dm' in r3), r3);
  }
  check('nothing asked of anyone by the combos: no request', nets.length === 0, nets.slice(0, 3));
  done();
})();
