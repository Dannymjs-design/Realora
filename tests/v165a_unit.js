// 1.65.0 (a) — the live prop cards: his minutes and fouls beside "has N", the foul-trouble and one-from-out badges, the blowout badge,
// and the Questionable tag before the game (the watches of Dec 15 night asked for each: SAS @ CLE, CAMP @ DUKE, DEN @ POR). Display only:
// no request, no Claude call. Made-up fixtures. Every check of new behaviour fails on 1.64.5; "(guard)" checks pass on both.
//   node tests/v165a_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs');
const { load: load17, check, done } = require('./_script'), { nrLoad } = require('./_n1790'), load0 = nrLoad(load17); // (1.79.0 (R): the live line's "Needs N in 17m · 1.15× normal" read back in 1.70.12's words — tests/_n1790.js)
const FILE = process.env.RP_FILE || undefined;
const load = (names, store = {}, opts = {}) => load0(names, store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const SRC = fs.readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const badgeOf = h => (String(h).match(/<span class="badge2 newsb(?: hard)? pfb">([^<]*)<\/span>/) || [])[1] || '';
const chipOf = h => (String(h).match(/<span class="dim pfm">\(([^<]*)\)<\/span>/) || [])[1] || '';
const qsOf = h => (String(h).match(/<span class="badge2 newsb hard qsb"[^>]*>([^<]*)<\/span>/) || [])[1] || '';

(async () => {
  const S = load(['trackPick', 'trackHtml', 'tagBets', 'cur', 'lbRowHtml', 'propRow', 'liveOf', 'minutesFromHere', 'predHtml', 'view', 'watchHtml', 'topHtml', 'twinsSee'], { settings: { minConf: 60 } });
  const names = { a: ['AAA', 'Aston', 'Aces'], h: ['HHH', 'Harbor', 'Hawks'] };
  const P = (pid, teamId, first, last, min, st, more = {}) => ({ teamId, playerId: pid, player: { id: pid, firstName: first, lastName: last }, started: st ? 1 : 0, minutes: min, seconds: 0, didNotPlay: false, statValues: sv({ min, pts: 12, reb: 3, ...more }) });
  const G = (per, mm, ss, a, h, sport = 'nba', more = {}) => ({ id: 77, sport, status: 'inprogress', period: per, periodName: ['', '1st', '2nd', '3rd', '4th'][per] || `${per}th`, timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'AAA', name: 'Aces' }, homeTeam: { key: 'HHH', name: 'Hawks' }, ...more });
  const prop = (player, market = 'Points', pick = 'under', line = '30.5', more = {}) => ({ player, market, line, pick, projection: 24, confidence: 64, range_low: 16, range_high: 32, reason: 'r', against: 'a', ...more });
  /** A pre-game reading of the game on screen, its props, and Real's live game and box. */
  function set(sport, game, box, props, more = {}) {
    const rec = { at: Date.now() - 3 * 3600e3, kind: 'pre', sport, names, label: 'AAA @ HHH', frac: 1, fracRaw: 1, live: null, bar: 60, pred: { projected_points: { away: 104, home: 118 }, team_picks: [], player_props: props }, ...more };
    S.tagBets(rec.pred, names, sport);
    Object.assign(S.cur, { sport, key: `${sport}:77`, game, gameAt: Date.now(), liveBox: box, livePeriods: [], liveTeamBox: null, liveInjuries: [], boxAt: Date.now(), boxMom: null, data: rec, preds: { pre: rec, live: null, half: null, live2: null } });
    return rec;
  }
  const card = (sport, game, row, t = prop(`${row.player.firstName} ${row.player.lastName}`), more = {}) => { const box = [row, P(901, row.teamId === 1 ? 2 : 1, 'Other', 'Guy', 10, true, { pf: 1 })]; const rec = set(sport, game, box, [t], more); return { h: String(S.trackHtml(t, true, rec)), t, rec }; };

  // ── 1. his minutes and fouls beside "has N" ──────────────────────────────────────────────────────────────────────────────────────
  { const { h, t, rec } = card('nba', G(3, 10, 15, 70, 72), P(101, 1, 'Ann', 'Stone', 14, true, { pf: 3 }));
    check('a basketball prop card in play says his minutes and fouls beside what he has: "has 12 (14 min · 3 fouls), must stay under 30.5"', /has 12 <span class="dim pfm">\(14 min · 3 fouls\)<\/span>, must stay under 30\.5/.test(h) && !badgeOf(h) && !odd(strip(h)), strip(h).slice(0, 120));
    const lb = String(S.lbRowHtml({ t, rec, isProp: true, c: 64, pct: 70, q: 'q' }, 0, names));
    check('…the same on the Live board\'s card and on the Props tab\'s', chipOf(lb) === '14 min · 3 fouls' && chipOf(S.propRow(t)) === '14 min · 3 fouls', [chipOf(lb), chipOf(S.propRow(t))]);
    const st = S.trackPick(t, true, rec, S.cur.game, S.cur.liveBox);
    check('(guard) the tracker\'s own words and price are as they were: nothing of it in its line (the chip is the card\'s)', !!st && /^has 12, must stay under 30\.5 with/.test(st.txt) && !/foul|min ·/.test(st.txt) && st.p > 0 && st.p < 1, st && st.txt);
  }
  { const h = card('nba', G(3, 10, 0, 70, 72), P(102, 1, 'Cal', 'Reed', 9, false, { pf: 0 })).h;
    check('no fouls yet: "(9 min · no fouls)"', chipOf(h) === '9 min · no fouls', chipOf(h)); }
  { const { h } = card('nhl', G(2, 10, 0, 1, 2, 'nhl'), { teamId: 1, playerId: 301, player: { id: 301, firstName: 'Ike', lastName: 'Frost' }, started: 0, minutes: 14, seconds: 22, didNotPlay: false, statValues: sv({ toi: '14:22', g: 0, a: 1, sog: 2 }) }, prop('Ike Frost', 'Shots on Goal', 'over', '2.5', { projection: 3, range_low: 1, range_high: 5 }));
    const h2 = card('nhl', G(2, 10, 0, 1, 2, 'nhl'), { teamId: 1, playerId: 302, player: { id: 302, firstName: 'Jo', lastName: 'Ice' }, started: 0, minutes: 8, seconds: 5, didNotPlay: false, statValues: sv({ toi: '08:05', g: 0, a: 0, sog: 1 }) }, prop('Jo Ice', 'Shots on Goal', 'over', '1.5', { projection: 2, range_low: 0, range_high: 4 })).h;
    const h3 = card('nhl', G(1, 19, 40, 0, 0, 'nhl'), { teamId: 1, playerId: 303, player: { id: 303, firstName: 'Lu', lastName: 'Puck' }, started: 0, minutes: 1, seconds: 0, didNotPlay: false, statValues: sv({ toi: '-', g: 0, a: 0, sog: 0 }) }, prop('Lu Puck', 'Shots on Goal', 'over', '1.5', { projection: 2, range_low: 0, range_high: 4 })).h; // (Real's "-" before his first shift: no time to say)
    check('the NHL: his time on ice as Real\'s box gives it (TOI) — "(14:22 on ice)", "(8:05 on ice)" — no fouls', chipOf(h) === '14:22 on ice' && chipOf(h2) === '8:05 on ice' && !badgeOf(h) && !chipOf(h3), [chipOf(h), chipOf(h2), chipOf(h3)]); }

  // ── 2. one from out, and foul trouble ────────────────────────────────────────────────────────────────────────────────────────────
  { const h = card('nba', G(3, 6, 0, 70, 72), P(103, 1, 'Dee', 'Lane', 20, true, { pf: 5 })).h;
    check('NBA, 5 fouls: a badge before the line — "5 fouls — one from out" (amber) — and the chip says only his minutes', /<div class="trk"><span class="badge2 newsb hard pfb">5 fouls — one from out<\/span> <span class="tl">Live: /.test(h) && chipOf(h) === '20 min', [badgeOf(h), chipOf(h)]);
    const w = card('ncaaw', G(4, 6, 0, 50, 52, 'ncaaw'), P(104, 1, 'Eve', 'Moss', 24, true, { pf: 4 })).h, m = card('ncaam', G(2, 6, 0, 50, 52, 'ncaam'), P(105, 1, 'Fin', 'Oak', 24, true, { pf: 4 })).h, wn = card('wnba', G(4, 6, 0, 70, 72, 'wnba'), P(106, 1, 'Gia', 'Pell', 24, true, { pf: 5 })).h;
    check('…college fouls out on 5: 4 fouls is one from out (women\'s and men\'s); the WNBA on 6, as the NBA', badgeOf(w) === '4 fouls — one from out' && badgeOf(m) === '4 fouls — one from out' && badgeOf(wn) === '5 fouls — one from out', [badgeOf(w), badgeOf(m), badgeOf(wn)]); }
  { const q1 = card('nba', G(1, 6, 0, 20, 18), P(107, 1, 'Hal', 'Rye', 6, true, { pf: 2 })).h, q2 = card('nba', G(2, 5, 0, 40, 38), P(108, 1, 'Ivy', 'Sage', 15, true, { pf: 3 })).h, q3 = card('nba', G(3, 8, 0, 60, 58), P(109, 1, 'Jem', 'Tor', 22, true, { pf: 4 })).h;
    check('foul trouble by the coaches\' rules MINUTES FROM HERE sits him by: 2 in the 1st quarter, 3 in the 1st half, 4 in the 3rd quarter', badgeOf(q1) === 'foul trouble: 2 fouls in the 1st quarter' && badgeOf(q2) === 'foul trouble: 3 fouls in the 1st half' && badgeOf(q3) === 'foul trouble: 4 fouls in the 3rd quarter' && !/class="badge2 newsb hard pfb/.test(q1), [badgeOf(q1), badgeOf(q2), badgeOf(q3)]);
    const c1 = card('ncaam', G(1, 8, 0, 20, 18, 'ncaam'), P(110, 1, 'Kit', 'Vale', 10, true, { pf: 2 })).h, c2 = card('ncaam', G(2, 11, 0, 50, 48, 'ncaam'), P(111, 1, 'Lou', 'Wren', 24, true, { pf: 3 })).h;
    check('…men\'s college: 2 in the 1st half; 3 with 10+ minutes left ("3 fouls with 10+ minutes left"; the badge says his fouls, so the chip only "(24 min)")', badgeOf(c1) === 'foul trouble: 2 fouls in the 1st half' && badgeOf(c2) === 'foul trouble: 3 fouls with 10+ minutes left' && chipOf(c2) === '24 min', [badgeOf(c1), badgeOf(c2), chipOf(c2)]);
    const brk = card('nba', G(2, 0, 0, 50, 48), P(112, 1, 'Max', 'Yew', 18, true, { pf: 3 })).h, late = card('ncaam', G(2, 9, 0, 50, 48, 'ncaam'), P(113, 1, 'Ned', 'Zed', 26, true, { pf: 3 })).h, q4 = card('nba', G(4, 8, 0, 80, 78), P(114, 1, 'Oz', 'Ash', 28, true, { pf: 4 })).h;
    check('(guard) none at the break that ends the stretch (the half at 0:00), none with under 10 left in college, none for 4 in the 4th', !badgeOf(brk) && !badgeOf(late) && !badgeOf(q4), [badgeOf(brk), badgeOf(late), badgeOf(q4)]);
  }
  { // the two agree everywhere: the badge is up exactly when MINUTES FROM HERE sits him for his fouls (the one-from-out rule apart)
    const MF = load(['minutesFromHere']), PM = { nba: [4, 12, 6], wnba: [4, 10, 6], ncaam: [2, 20, 5], ncaaw: [4, 10, 5] }, bad = []; let on = 0, n = 0;
    const logOf = m => ({ playerBoxScores: Array.from({ length: 10 }, () => ({ played: true, minutes: m, started: 1, gameResultLabel: 'W 70-64', statValues: sv({ min: m }) })) });
    for (const [sport, [Pn, pm, lim]] of Object.entries(PM)) for (let per = 1; per <= Pn; per++) for (const clk of [pm, pm - 1, Math.ceil(pm / 2) + 0.5, 10.5, 9.5, 1, 0]) for (let pf = 0; pf <= lim - 2; pf++) {
      if (clk > pm) continue; const mm = Math.floor(clk), ss = Math.round((clk - mm) * 60), so = Math.max(1, Math.round((per - 1 + (pm - clk) / pm) * pm * 0.6));
      const g = G(per, mm, ss, 40, 41, sport), row = P(120, 1, 'Pat', 'Quill', so, true, { pf });
      const St = { id: 120, teamId: 1, firstName: 'Pat', lastName: 'Quill', position: 'G' };
      const d = { live: true, game: g, teamIds: [1, 2], key: [St], feeds: [logOf(30)], stats: { playerBoxScores: [row], stats: { injuries: [] } } };
      const mf = MF.minutesFromHere(d, { tk: t => (t === 1 ? 'AAA' : 'HHH'), sport, game: g }).join(' | '), says = /sits the rest of the half|4 fouls: sits much of the 3rd|3 fouls: eased in/.test(mf);
      const b = badgeOf(card(sport, g, row, prop('Pat Quill', 'Points', 'under', '40.5', { projection: 20, range_low: 12, range_high: 28 })).h), has = /^foul trouble: /.test(b);
      n++; if (has) on++; if (has !== says) bad.push(`${sport} p${per} ${mm}:${ss} pf${pf}: badge "${b}" · MINUTES FROM HERE "${mf.split(' | ')[1] || ''}"`);
    }
    check(`the foul-trouble badge and MINUTES FROM HERE's foul rules agree in all ${n} cases (four leagues, every period, the clock and the fouls)`, !bad.length && on >= 20, bad.slice(0, 6));
  }

  // ── 3. the blowout ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
  // (1.69.0 (k), item 5 — these expectations changed as the user asked, Dec 17 2026: "Yes go with the recommendation", one blowout note on
  //  the LIVE line in place of a badge on every card — blowHeadHtml, tests/v169k2_unit.js. Where a check here said "AAA up 30 · the starters
  //  sit" / "· Stone about 30 min" on the card, it now says the card has no blowout badge and its line no blowout words; the cut, the chip,
  //  the fouls badges and the tracker's own words are as before.)
  { const g = G(4, 8, 0, 100, 70), star = P(130, 1, 'Ann', 'Stone', 28, true, { pf: 2 });
    const a = card('nba', g, star, prop('Ann Stone', 'Points', 'over', '22.5', { projection: 24, range_low: 16, range_high: 32 }), { bk: { 130: [0.35, 34] } }).h;
    check('a starter\'s card in a blowout: no blowout badge (the LIVE line\'s note says it) — the chip as before', badgeOf(a) === '' && chipOf(a) === '28 min · 2 fouls', [badgeOf(a), chipOf(a)]);
    check('…the line doesn\'t say "a blowout: the starters sit" (the LIVE line\'s note says it)', !/a blowout: the starters sit/.test(strip(a)) && /needs \d+ more/.test(strip(a)), strip(a).slice(0, 160));
    const b = card('nba', g, star, prop('Ann Stone', 'Points', 'over', '22.5', { projection: 24, range_low: 16, range_high: 32 })).h;
    check('…a reading that kept none of his blowouts: no badge either, and no blowout words on the card', badgeOf(b) === '' && !/a blowout/.test(strip(b)), [badgeOf(b), strip(b).slice(0, 160)]);
    const hm = card('nba', G(4, 8, 0, 70, 100), P(131, 2, 'Bo', 'Hill', 28, true, { pf: 1 }), prop('Bo Hill', 'Points', 'over', '22.5')).h;
    check('…the home side ahead: no badge on its starter either', badgeOf(hm) === '' && !/a blowout/.test(strip(hm)), [badgeOf(hm), strip(hm).slice(0, 160)]);
    const bench = card('nba', g, P(132, 1, 'Cy', 'Lane', 6, false, { pf: 1 }), prop('Cy Lane', 'Points', 'over', '4.5', { projection: 5, range_low: 1, range_high: 9 })).h, five = card('nba', g, P(133, 1, 'Dot', 'Kerr', 26, true, { pf: 5 }), prop('Dot Kerr', 'Points', 'over', '12.5'), { bk: { 133: [0.35, 34] } }).h;
    check('…a bench player gets none (the bench plays on); 5 fouls in the same rout: "one from out" comes first', badgeOf(card('nba', g, star, prop('Ann Stone')).h) === '' && !badgeOf(bench) && badgeOf(five) === '5 fouls — one from out', [badgeOf(bench), badgeOf(five)]);
    // exactly when the tracker's own line says a blowout cuts him (a pre-game reading: its cut is the whole of blowRest's)
    const mism = []; let seen = 0;
    for (const per of [3, 4]) for (const clk of [12, 9, 6, 3, 1]) for (const M of [10, 14, 18, 22, 26, 30, 36]) {
      const gg = G(per, clk, 0, 60 + M, 60), row = P(134, 1, 'Eli', 'Fox', 20 + per * 3, true, { pf: 1 }), t = prop('Eli Fox', 'Points', 'over', '22.5', { projection: 24, range_low: 16, range_high: 32 });
      const { h, rec } = card('nba', gg, row, t), tr = S.trackPick(t, true, rec, S.cur.game, S.cur.liveBox), says = !!tr && /a blowout: (?:the starters sit|his minutes trimmed)/.test(tr.txt), has = !/a blowout: (?:the starters sit|his minutes trimmed)/.test(strip(h)) && says;
      if (has) seen++; if (has !== says || /^AAA up \d+ · /.test(badgeOf(h))) mism.push(`Q${per} ${clk}:00 up ${M}: badge "${badgeOf(h)}" · card "${strip(h).slice(0, 120)}" · tracker "${tr && tr.txt}"`);
    }
    check('…the card\'s line drops the blowout\'s words exactly when the tracker\'s own line says a blowout cuts his rest — never a badge (70 leads and clocks)', !mism.length && seen >= 8, mism.slice(0, 4));
    // (review of 1.65.0 (a)) an in-game reading made in the rout took it in: the tracker cuts only what the rout adds since its moment
    const half = { kind: 'half', live: { away: 55, home: 25, period: '2nd', pnum: 2 }, frac: 0.5, fracRaw: 0.5, bk: { 130: [0.35, 34] } }, tS = prop('Ann Stone', 'Points', 'over', '22.5', { projection: 24, range_low: 16, range_high: 32 });
    const same = card('nba', g, star, tS, half), trS = S.trackPick(tS, true, same.rec, S.cur.game, S.cur.liveBox);
    const more = card('nba', g, star, tS, { ...half, live: { away: 55, home: 35, period: '2nd', pnum: 2 } }), trM = S.trackPick(tS, true, more.rec, S.cur.game, S.cur.liveBox);
    check('a halftime reading made 30 up: 30 up in the 4th is no badge (the tracker cuts nothing more — its line says no blowout); one made 20 up, the lead grown to 30: the cut is on, the card says no blowout words and draws no badge', !badgeOf(same.h) && !!trS && !/blowout/.test(trS.txt) && badgeOf(more.h) === '' && !/a blowout/.test(strip(more.h)) && !!trM && /a blowout: (?:the starters sit|his minutes trimmed)/.test(trM.txt), [badgeOf(same.h), trS && trS.txt, badgeOf(more.h), trM && trM.txt]);
    const mism2 = []; let seen2 = 0;
    for (const at of [[55, 25], [52, 40], [70, 64]]) for (const per of [3, 4]) for (const clk of [12, 9, 6, 3, 1]) for (const M of [10, 18, 26, 30, 36, 44, 52]) {
      const gg = G(per, clk, 0, 60 + M, 60), row = P(134, 1, 'Eli', 'Fox', 20 + per * 3, true, { pf: 1 }), t = prop('Eli Fox', 'Points', 'over', '22.5', { projection: 24, range_low: 16, range_high: 32 });
      const { h, rec } = card('nba', gg, row, t, { kind: 'half', live: { away: at[0], home: at[1], period: '2nd', pnum: 2 }, frac: 0.5, fracRaw: 0.5 }), tr = S.trackPick(t, true, rec, S.cur.game, S.cur.liveBox), says = !!tr && /a blowout: (?:the starters sit|his minutes trimmed)/.test(tr.txt), has = !/a blowout: (?:the starters sit|his minutes trimmed)/.test(strip(h)) && says;
      if (has) seen2++; if (has !== says || /^AAA up \d+ · /.test(badgeOf(h))) mism2.push(`read at ${at.join('-')}, Q${per} ${clk}:00 up ${M}: badge "${badgeOf(h)}" · card "${strip(h).slice(0, 120)}" · tracker "${tr && tr.txt}"`);
    }
    check('…and for halftime readings at three margins, the card drops the blowout\'s words exactly when the tracker\'s own line says a blowout cuts his rest — never a badge (210 leads and clocks)', !mism2.length && seen2 >= 8, mism2.slice(0, 4));
  }

  { // the blowout badge's minutes are MINUTES FROM HERE's "about N total" for the same player (his share of what is left, its foul stretches
    // out, × the cut) — one model: the reading keeps his usual and his keep (bk), the badge reads them
    const MF = load(['minutesFromHere', 'blowKeeps']), bad = []; let seen = 0;
    const logOf = m => ({ playerBoxScores: Array.from({ length: 10 }, () => ({ played: true, minutes: m, started: 1, gameResultLabel: 'W 70-64', statValues: sv({ min: m }) })) });
    for (const [sport, Pn, pm] of [['nba', 4, 12], ['ncaam', 2, 20], ['ncaaw', 4, 10]]) for (let per = Pn / 2 + (Pn === 2 ? 0 : 1); per <= Pn; per++) for (const clk of [pm, pm - 3, Math.ceil(pm / 2), 4, 1]) for (const M of [18, 24, 30, 40]) for (const pf of [0, 1, 2, 3]) {
      const REG = Pn * pm, r = (Pn - per) * pm + clk, so = Math.max(1, Math.round(Math.min(0.95, 34 / REG) * (REG - r))), g = G(per, clk, 0, 60 + M, 60, sport);
      const row = P(160, 1, 'Ray', 'Dunn', so, true, { pf }), St = { id: 160, teamId: 1, firstName: 'Ray', lastName: 'Dunn', position: 'G' };
      const d = { live: true, game: g, teamIds: [1, 2], key: [St], feeds: [logOf(34)], stats: { playerBoxScores: [row], stats: { injuries: [] } } };
      const mf = MF.minutesFromHere(d, { tk: t => (t === 1 ? 'AAA' : 'HHH'), sport, game: g }).join(' | '), m0 = /about ([\d.]+) total/.exec(mf), bk = MF.blowKeeps(d, sport);
      const b = badgeOf(card(sport, g, row, prop('Ray Dunn', 'Points', 'over', '20.5', { projection: 22, range_low: 14, range_high: 30 }), { bk }).h);
      if (!m0 || !/garbage|blowout/.test(mf)) continue; seen++;
      if (/up \d+ · |about \d+ min/.test(b)) bad.push(`${sport} p${per} ${clk}:00 up ${M} pf${pf}: badge "${b}" · MINUTES FROM HERE "${(mf.split(' | ')[1] || '').slice(0, 90)}"`);
    }
    // (1.69.0 (k): it checked the badge's "about N min" against MINUTES FROM HERE's — the badge is gone at the user's word; what stays is that no card draws one)
    check(`no blowout badge on a card where MINUTES FROM HERE has the blowout (${seen} blowouts, three leagues, fouls 0–3) — the LIVE line's note says it`, !bad.length && seen >= 40, bad.slice(0, 4));
  }
  { // Real lists him hurt tonight: the tracker's line says that, the blowout badge stays off
    const g = G(4, 6, 0, 100, 70), star = P(135, 1, 'Ann', 'Stone', 28, true, { pf: 2 }), t = prop('Ann Stone', 'Points', 'over', '22.5', { projection: 24, range_low: 16, range_high: 32 });
    const rec = set('nba', g, [star, P(935, 2, 'Other', 'Guy', 10, true, { pf: 1 })], [t], { bk: { 135: [0.35, 34] } });
    S.cur.liveInjuries = [{ player: { id: 135, firstName: 'Ann', lastName: 'Stone' }, status: 'Out', boxScoreLabel: 'Ankle — out' }];
    const h = String(S.trackHtml(t, true, rec)); S.cur.liveInjuries = [];
    check('(guard) hurt tonight in a blowout: no blowout badge over the tracker\'s own words for it', !/up 30/.test(badgeOf(h)) && /Ankle — out/.test(strip(h)), [badgeOf(h), strip(h).slice(0, 120)]);
  }
  { // an old box in a blowout: the badge says the blowout, the line keeps "as Real's box had it 5 min ago"
    const g = G(4, 3, 0, 102, 70), star = P(136, 1, 'Ann', 'Stone', 28, true, { pf: 2 }), t = prop('Ann Stone', 'Points', 'over', '22.5', { projection: 24, range_low: 16, range_high: 32 });
    const rec = set('nba', g, [star, P(936, 2, 'Other', 'Guy', 10, true, { pf: 1 })], [t]), at = Date.now() - 5 * 60000;
    Object.assign(S.cur, { boxAt: at, boxMom: { key: 'nba:77', at, where: JSON.stringify([4, '4th', 8, 0, null, null, null, 'inprogress', '100-70']) } });
    const h = String(S.trackHtml(t, true, rec)), s = strip(h); Object.assign(S.cur, { boxAt: Date.now(), boxMom: null });
    check('an old box in a rout: no badge, and the line keeps "as Real\'s box had it 5 min ago" — only the blowout\'s words leave it (the LIVE line\'s note says them)', badgeOf(h) === '' && /as Real's box had it 5 min ago/.test(s) && !/a blowout: the starters sit/.test(s), [badgeOf(h), s.slice(0, 200)]);
  }
  { // a double-double of a player fouled out short of it: he adds nothing more — settled, as a count's "fouled out — ends with N" (review of 1.65.0 (a))
    const g = G(3, 6, 0, 70, 72), row = P(137, 1, 'Dee', 'Lane', 26, true, { pf: 6, pts: 12, reb: 7, ast: 3 }), t = prop('Dee Lane', 'Double Double', 'over', '0.5', { projection: null, range_low: null, range_high: null, confidence: 60 });
    const rec = set('nba', g, [row, P(937, 2, 'Other', 'Guy', 10, true, { pf: 1 })], [t]), st = S.liveOf(t, true, rec), h = String(S.trackHtml(t, true, rec)), s = strip(h);
    const tu = prop('Dee Lane', 'Double Double', 'under', '0.5', { projection: null, range_low: null, range_high: null, confidence: 60 }), su = S.liveOf(tu, true, set('nba', g, [row, P(937, 2, 'Other', 'Guy', 10, true, { pf: 1 })], [tu]));
    check('a double-double Over of a player fouled out short of it is settled as a count\'s: "fouled out — ends with 1 of 2 at 10+ → lost" (its Under won); no badge on a card that is done', st && st.done === 'lost' && st.p === 0 && st.gone === true && /Live: fouled out — ends with 1 of 2 at 10\+ → lost/.test(s) && !badgeOf(h) && !chipOf(h) && su && su.done === 'won' && su.p === 1, [st && st.done, st && st.p, su && su.done, s.slice(0, 160)]);
    const h2 = card('nba', g, P(138, 1, 'Eda', 'Pine', 26, true, { pf: 6, pts: 9 }), prop('Eda Pine', 'Points', 'over', '20.5', { projection: 18, range_low: 10, range_high: 26 })).h;
    check('(guard) the count path as 1.64.5 had it: "fouled out — ends with 9 → lost"', /fouled out — ends with 9 → lost/.test(strip(h2)) && !badgeOf(h2), strip(h2).slice(0, 120));
  }

  // ── 4. an old box: the box's own moment, as the card's price ─────────────────────────────────────────────────────────────────────
  { const g = G(2, 10, 0, 30, 28), row = P(140, 1, 'Gus', 'Hart', 8, true, { pf: 2 }), t = prop('Gus Hart', 'Points', 'over', '14.5', { projection: 16, range_low: 9, range_high: 23 });
    const box = [row, P(941, 2, 'Other', 'Guy', 10, true, { pf: 1 })], rec = set('nba', g, box, [t]), at = Date.now() - 5 * 60000;
    Object.assign(S.cur, { boxAt: at, boxMom: { key: 'nba:77', at, where: JSON.stringify([1, '1st', 6, 0, null, null, null, 'inprogress', '20-18']) } });
    const h = String(S.trackHtml(t, true, rec));
    check('a box five minutes old (the tab away): his fouls are read at the box\'s own moment — 2 fouls in the 1st quarter, as the line says "as Real\'s box had it"', /as Real's box had it 5 min ago/.test(strip(h)) && badgeOf(h) === 'foul trouble: 2 fouls in the 1st quarter', [badgeOf(h), strip(h).slice(0, 140)]);
    Object.assign(S.cur, { boxAt: Date.now(), boxMom: null });
    check('(guard) the same box read just now (the 2nd quarter): 2 fouls are no trouble', !/ pfb"/.test(String(S.trackHtml(t, true, rec))));
  }

  // ── guards: where none of it belongs ────────────────────────────────────────────────────────────────────────────────────────────
  { const row = P(150, 1, 'Hy', 'Jett', 14, true, { pf: 3 });
    const pre = card('nba', G(0, 12, 0, 0, 0, 'nba', { status: 'scheduled' }), row).h;
    const fin = card('nba', G(4, 0, 0, 100, 98, 'nba', { status: 'closed', isClosed: true, periodName: 'Final' }), row).h;
    const dnp = card('nba', G(3, 5, 0, 70, 72), { ...row, didNotPlay: true, statValues: [] }).h;
    const none = (() => { const t = prop('Nobody There'); const rec = set('nba', G(3, 5, 0, 70, 72), [row], [t]); return String(S.trackHtml(t, true, rec)); })();
    const tip = card('nba', G(1, 12, 0, 0, 0), P(151, 1, 'Iz', 'Kay', 0, true, { pf: 0, pts: 0, reb: 0 })).h;
    check('(guard) none before the game, at the final, for a player Real lists as not playing, with no box row, or at the tip (0 min, no fouls)', [pre, fin, dnp, none, tip].every(h => !chipOf(h) && !badgeOf(h)), [pre, fin, dnp, none, tip].map(h => strip(h).slice(0, 50)));
    const soc = card('soccer', G(1, 20, 0, 0, 1, 'soccer', { periodName: 'H1' }), { teamId: 1, playerId: 160, player: { id: 160, firstName: 'Lia', lastName: 'Mar' }, minutes: 25, seconds: 0, statValues: sv({ min: '-', shots: 1, fouls: 2 }) }, prop('Lia Mar', 'Shots', 'over', '1.5', { projection: 2, range_low: 0, range_high: 4 })).h;
    const nfl = card('nfl', G(2, 7, 0, 10, 14, 'nfl'), { teamId: 1, playerId: 161, player: { id: 161, firstName: 'Mo', lastName: 'Nash' }, statValues: sv({ car: 8, ryds: 40 }) }, prop('Mo Nash', 'Rushing Yards', 'over', '60.5', { projection: 70, range_low: 40, range_high: 100 })).h;
    check('(guard) none in soccer (Real\'s minutes in play aren\'t his) or football', !chipOf(soc) && !badgeOf(soc) && !chipOf(nfl) && !badgeOf(nfl), [strip(soc).slice(0, 60), strip(nfl).slice(0, 60)]);
  }

  // ── 5. Questionable before the game ─────────────────────────────────────────────────────────────────────────────────────────────
  { const sched = G(0, 12, 0, 0, 0, 'nba', { status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString() });
    const n0 = { at: Date.now() - 3600e3, n: 30, st: { 170: ['Evan Moss', 'HHH', 'Questionable'], 171: ['Kai Eye', 'AAA', 'Out'], 172: ['Dee White', 'AAA', 'Doubtful'], 173: ['Rae Gold', 'HHH', 'Game Time Decision'] } };
    const tE = prop('Evan Moss', 'Points', 'over', '15.5'), tK = prop('Kai Eye', 'Points', 'over', '10.5'), tD = prop('Dee White', 'Rebounds', 'over', '6.5'), tR = prop('Rae Gold', 'Assists', 'over', '4.5'), tN = prop('Ned Clear', 'Points', 'over', '8.5');
    const rec = set('nba', sched, null, [tE, tK, tD, tR, tN], { at: Date.now() - 3600e3, news0: n0, pred: { projected_points: { away: 104, home: 118 }, team_picks: [], player_props: [tE, tK, tD, tR, tN], player_projections: [] } });
    const row = t => String(S.propRow(t));
    check('a prop card before the game: "Evan Moss questionable" beside his name, from the players list the reading was made with', /<b>Evan Moss<\/b> <span class="badge2 newsb hard qsb" title="Real lists him Questionable [^"]*">questionable<\/span>/.test(row(tE)), row(tE).slice(0, 260));
    check('…Real\'s other words too ("doubtful", "game time decision"); never for a player listed out (the panel says that elsewhere) or one not listed', qsOf(row(tD)) === 'doubtful' && qsOf(row(tR)) === 'game time decision' && !qsOf(row(tK)) && !qsOf(row(tN)), [qsOf(row(tD)), qsOf(row(tR)), qsOf(row(tK)), qsOf(row(tN))]);
    S.view.tab = 'players'; S.view.lmode = 'pre';
    rec.pred.player_projections = [{ player: 'Evan Moss', team: 'HHH', stats: [{ stat: 'MIN', value: 30 }, { stat: 'PTS', value: 16, low: 9, high: 23 }] }, { player: 'Ned Clear', team: 'HHH', stats: [{ stat: 'MIN', value: 28 }, { stat: 'PTS', value: 9, low: 4, high: 15 }] }]; rec.pred.statOrder = ['MIN', 'PTS'];
    const ph = String(S.predHtml());
    check('…and on his Projections row', /Evan Moss<\/button> <span class="badge2 newsb hard qsb"[^>]*>questionable<\/span>/.test(ph) && !/Ned Clear<\/button> <span class="badge2 newsb hard qsb"/.test(ph), (ph.match(/Evan Moss<\/button>.{0,120}/) || [''])[0]);
    S.view.tab = 'team';
    // a late-news check since: every listed status at the check (news.qs) is the newer list
    rec.news = { at: Date.now() - 600e3, items: [{ kind: 'q', name: 'Ned Clear', team: 'HHH', was: '', now: 'Questionable', lines: 1 }], qs: { at: Date.now() - 600e3, st: { 174: ['Ned Clear', 'HHH', 'Questionable'], 172: ['Dee White', 'AAA', 'Doubtful'] } } };
    check('a late-news check since: its list is the newer one — Ned Clear newly questionable is tagged, Evan Moss no longer listed isn\'t', qsOf(row(tN)) === 'questionable' && !qsOf(row(tE)) && qsOf(row(tD)) === 'doubtful', [qsOf(row(tN)), qsOf(row(tE)), qsOf(row(tD))]);
    rec.news = { at: Date.now() - 600e3, items: [{ kind: 'q', name: 'Ned Clear', team: 'HHH', was: '', now: 'Questionable', lines: 1 }] };
    check('…a check saved before 1.65.0 (what changed only): laid over the reading\'s own list', qsOf(row(tN)) === 'questionable' && qsOf(row(tE)) === 'questionable', [qsOf(row(tN)), qsOf(row(tE))]);
    rec.news = { at: Date.now() - 600e3, items: [{ kind: 'bench', name: 'Evan Moss', team: 'HHH', was: '', now: 'not in the starting eleven', lines: 1 }] };
    check('…a pre-1.65.0 check that named him for something other than his status (not starting) leaves his status as the reading had it', qsOf(row(tE)) === 'questionable', qsOf(row(tE)));
    rec.news = { at: Date.now() - 600e3, items: [{ kind: 'back', name: 'Kai Eye', team: 'AAA', was: 'Out', now: 'Questionable', lines: 1 }], qs: { at: Date.now() - 600e3, st: { 171: ['Kai Eye', 'AAA', 'Questionable'] } } };
    check('(guard) a card the late news marks ("late news: now Questionable") isn\'t tagged twice', !qsOf(row(tK)) && /late news: now Questionable/.test(strip(row(tK))), strip(row(tK)).slice(0, 80));
    delete rec.news;
    // in play: until Real's box has him playing
    const live = { at: Date.now() - 60e3, kind: 'live', sport: 'nba', names, label: 'AAA @ HHH', frac: 0.9, fracRaw: 0.9, live: { away: 2, home: 4, period: '1st', pnum: 1 }, bar: 60, pred: { projected_points: { away: 104, home: 118 }, team_picks: [], player_props: [tE] } };
    S.tagBets(live.pred, names, 'nba');
    const lbOf = box => { Object.assign(S.cur, { game: G(1, 10, 0, 2, 4), liveBox: box, preds: { pre: rec, live, half: null, live2: null }, data: live }); return String(S.lbRowHtml({ t: tE, rec: live, isProp: true, c: 64, pct: 66, q: 'q' }, 0, names)); };
    const before = lbOf([P(175, 2, 'Other', 'Guy', 2, true, { pf: 0 })]), dnp = lbOf([{ ...P(170, 2, 'Evan', 'Moss', 0, false), didNotPlay: true, statValues: [] }]), on = lbOf([P(170, 2, 'Evan', 'Moss', 2, true, { pf: 0 })]), out = lbOf([{ ...P(170, 2, 'Evan', 'Moss', 0, false), didNotPlay: true, injuryStatus: 'Out', statValues: [] }]);
    check('in play, before he plays: the Live board\'s card still says "questionable" (an in-game reading\'s card too: the game\'s newest list)', qsOf(before) === 'questionable' && qsOf(dnp) === 'questionable', [qsOf(before), qsOf(dnp)]);
    check('(guard) …gone once Real\'s box has him playing, or Real rules him out', !qsOf(on) && !qsOf(out), [qsOf(on), qsOf(out)]);
    const wn = (() => { const t = prop('Sia Bell', 'Points', 'over', '12.5'); set('wnba', { ...sched, sport: 'wnba' }, null, [t], { news0: { at: Date.now() - 3600e3, n: 24, st: { 180: ['Sia Bell', 'HHH', 'Questionable'] } } }); return String(S.propRow(t)); })();
    check('…in a women\'s league its title says "her"', /title="Real lists her Questionable/.test(wn), (wn.match(/title="[^"]*"/) || [''])[0]);
    { // where the reading stood on it, in the tag's title; the coin flips list (where the SAS @ CLE watch saw Mobley's line) and Top picks
      const r2 = set('nba', sched, null, [tE, tN], { at: Date.now() - 3600e3, news0: n0, news: { at: Date.now() - 600e3, items: [{ kind: 'q', name: 'Ned Clear', team: 'HHH', was: '', now: 'Questionable', lines: 1 }], qs: { at: Date.now() - 600e3, st: { 170: ['Evan Moss', 'HHH', 'Questionable'], 174: ['Ned Clear', 'HHH', 'Questionable'] } } } });
      const ti = t => (String(S.propRow(t)).match(/class="badge2 newsb hard qsb" title="([^"]*)"/) || [])[1] || '';
      check('the tag\'s title says whether the reading was made knowing it ("this reading knew it") or it came since ("since this reading")', /this reading knew it/.test(ti(tE)) && /since this reading: it was read before this/.test(ti(tN)), [ti(tE), ti(tN)]);
      const flip = { ...prop('Evan Moss', 'Points', 'over', '15.5', { confidence: 56, alt_line: 'Over 10.5', alt_confidence: 82 }) }, wh = String(S.watchHtml([flip], true));
      check('…the coin flips list too ("Evan Moss questionable Points Over 15.5 56%")', /<b>Evan Moss<\/b> <span class="badge2 newsb hard qsb"[^>]*>questionable<\/span>/.test(wh), strip(wh).slice(0, 160));
      const tp = { ...prop('Evan Moss', 'Points', 'over', '15.5', { confidence: 88 }) }; r2.pred.player_props = [tp]; S.tagBets(r2.pred, names, 'nba');
      const top = String(S.topHtml(r2.pred, r2));
      check('…and Top picks', /<b>Evan Moss<\/b> <span class="badge2 newsb hard qsb"[^>]*>questionable<\/span>/.test(top), strip(top).slice(0, 160));
      S.cur.game = G(4, 0, 0, 100, 98, 'nba', { status: 'closed', isClosed: true, periodName: 'Final' }); S.cur.liveBox = [];
      const fin = qsOf(S.propRow(tE)); S.cur.game = sched; r2.graded = { at: Date.now() };
      const gr = qsOf(S.propRow(tE)); delete r2.graded;
      check('(guard) gone at the final (Real\'s box says whether he played) and on a graded reading', !fin && !gr, [fin, gr]);
    }
    check('(guard) a one-on-one sport: none', (() => { const t = prop('Ana Ruiz', 'Aces', 'over', '4.5'); set('tennis', { ...sched, sport: 'tennis' }, null, [t], { news0: { at: Date.now() - 3600e3, n: 2, st: { 190: ['Ana Ruiz', 'ESP', 'Questionable'] } } }); return !qsOf(S.propRow(t)); })());
    { // (review of 1.65.0 (a)) the late news's own mark is drawn on the Props tab's cards alone: everywhere else the tag says his status
      const tK = prop('Kai Eye', 'Points', 'over', '10.5', { confidence: 88 }), tD = prop('Dee White', 'Points', 'over', '12.5', { confidence: 56, alt_line: 'Over 8.5', alt_confidence: 82 });
      const r3 = set('nba', sched, null, [tK, tD], { at: Date.now() - 3600e3, news0: { at: Date.now() - 3600e3, n: 30, st: { 171: ['Kai Eye', 'AAA', 'Out'] } } });
      r3.pred.player_projections = [{ player: 'Kai Eye', team: 'AAA', stats: [{ stat: 'MIN', value: 30 }, { stat: 'PTS', value: 14, low: 8, high: 20 }] }, { player: 'Dee White', team: 'AAA', stats: [{ stat: 'MIN', value: 30 }, { stat: 'PTS', value: 13, low: 8, high: 20 }] }]; r3.pred.statOrder = ['MIN', 'PTS'];
      r3.news = { at: Date.now() - 600e3, items: [{ kind: 'out', name: 'Dee White', team: 'AAA', was: '', now: 'Doubtful', lines: 1 }, { kind: 'back', name: 'Kai Eye', team: 'AAA', was: 'Out', now: 'Questionable', lines: 1 }], qs: { at: Date.now() - 600e3, st: { 171: ['Kai Eye', 'AAA', 'Questionable'], 172: ['Dee White', 'AAA', 'Doubtful'] } } };
      const pK = String(S.propRow(tK)), pD = String(S.propRow(tD)), top = String(S.topHtml(r3.pred, r3)), wh = String(S.watchHtml([tD], true));
      S.view.tab = 'players'; S.view.lmode = 'pre'; const ph = String(S.predHtml()); S.view.tab = 'team';
      const rowTag = nm => qsOf((ph.match(new RegExp(`${nm}</button>.{0,260}`)) || [''])[0]);
      check('a player back from Out (now Questionable) or newly Doubtful since the reading: the Props tab keeps one mark (the late news\'s), and Top picks, the coin flips and his Projections row — which draw no late-news mark — say "questionable" / "doubtful"',
        !qsOf(pK) && /late news: now Questionable/.test(strip(pK)) && !qsOf(pD) && /late news: Doubtful/.test(strip(pD)) && qsOf(top) === 'questionable' && qsOf(wh) === 'doubtful' && rowTag('Kai Eye') === 'questionable' && rowTag('Dee White') === 'doubtful',
        [qsOf(pK), qsOf(top), qsOf(wh), rowTag('Kai Eye'), rowTag('Dee White')]);
      const rL = set('nba', G(1, 10, 0, 2, 4), [P(175, 2, 'Other', 'Guy', 2, true, { pf: 0 })], [tK], { at: Date.now() - 3600e3, news0: r3.news0, news: r3.news });
      const lb = String(S.lbRowHtml({ t: tK, rec: rL, isProp: true, c: 70, pct: 66, q: 'q' }, 0, names));
      check('…and the Live board\'s card in play, before he enters', qsOf(lb) === 'questionable' && !/late news/.test(lb), strip(lb).slice(0, 80));
    }
    { // (review of 1.65.0 (a)) a final the panel saw, off the game's page (the panel reopened on Real's home: no game), the review not in yet
      const tE = prop('Evan Moss', 'Points', 'over', '15.5', { confidence: 70 });
      const rE = set('nba', null, null, [tE], { at: Date.now() - 20 * 3600e3, start: new Date(Date.now() - 18 * 3600e3).toISOString(), news0: { at: Date.now() - 20 * 3600e3, n: 30, st: { 170: ['Evan Moss', 'HHH', 'Questionable'] } }, endSeen: Date.now() - 15 * 3600e3, settled: { at: Date.now() - 15 * 3600e3, final: { away: 101, home: 99 } } });
      const before = qsOf(S.propRow(tE)); rE.ended = true; const ended = qsOf(S.propRow(tE));
      const live = { at: Date.now() - 16 * 3600e3, kind: 'live', sport: 'nba', names, ended: true, pred: { player_props: [] } }; delete rE.ended; S.cur.preds.live = live; const other = qsOf(S.propRow(tE)); S.cur.preds.live = null;
      check('a final the panel saw (the reading "ended", not graded yet), with no game on screen: no tag — on its own reading or another slot\'s', before === 'questionable' && !ended && !other, [before, ended, other]);
    }
    { // (review of 1.65.0 (a)) VAN's two Elias Petterssons: a late-news check in a tab that briefed neither keeps the Day-To-Day one untagged
      const nsched = G(0, 20, 0, 0, 0, 'nhl', { status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString() });
      const tC = prop('Elias Pettersson (C)', 'Shots on Goal', 'over', '2.5', { projection: 3, range_low: 1, range_high: 5 }), tDf = prop('Elias Pettersson (D)', 'Shots on Goal', 'over', '1.5', { projection: 2, range_low: 0, range_high: 4 });
      const Pl = (id, first, last, injuryStatus, position) => ({ id, teamId: 1, firstName: first, lastName: last, injuryStatus, position });
      const fresh = load(['lnSnap']), n1 = fresh.lnSnap({ game: { ...nsched, awayTeamId: 1, homeTeamId: 2 }, players: { players: [Pl(8, 'Elias', 'Pettersson', 'Day-To-Day', 'D'), Pl(40, 'Elias', 'Pettersson', '', 'C')] } }, 'nhl');
      const rT = set('nhl', nsched, null, [tC, tDf], { at: Date.now() - 3 * 3600e3, news0: { at: Date.now() - 3 * 3600e3, n: 40, st: { 8: ['Elias Pettersson (D)', 'AAA', 'Day-To-Day'] } } });
      rT.news = { at: Date.now() - 600e3, items: [], qs: { at: n1.at, st: n1.st } };
      const c1 = qsOf(S.propRow(tC)), d1 = qsOf(S.propRow(tDf));
      check('two players of one name: a later check\'s untagged entry ("Elias Pettersson", a reloaded tab) is named as the reading named him — only "Elias Pettersson (D)" is day-to-day, never the (C)', n1.st[8][0] === 'Elias Pettersson' && !c1 && d1 === 'day-to-day', [n1.st, c1, d1]);
      rT.news0 = { at: +rT.news0.at - 1000, n: 40, st: {} }; /* (its own moment — one in the same millisecond as the list before would be the same list to qsStatuses' memo) */ const c2 = qsOf(S.propRow(tC)), d2 = qsOf(S.propRow(tDf));
      S.twinsSee([Pl(8, 'Elias', 'Pettersson', 'Day-To-Day', 'D'), Pl(40, 'Elias', 'Pettersson', '', 'C')]); const c3 = qsOf(S.propRow(tC)), d3 = qsOf(S.propRow(tDf));
      check('…the reading had no status for him: an untagged name is neither twin\'s (no tag on either); this tab knowing the twins by id names it', !c2 && !d2 && !c3 && d3 === 'day-to-day', [c2, d2, c3, d3]);
    }
  }

  // ── 6. the late-news check keeps the whole list it read (news.qs) — names, side keys, Real's words; nothing of a sign-in ───────────
  { const sleep = ms => new Promise(r => setTimeout(r, ms)), quick = (fn, ms) => { if (ms === 25000) { const t = setTimeout(fn, 25000); if (t.unref) t.unref(); return t; } return setTimeout(fn, Math.min(+ms || 0, 3)); }, now = Date.now();
    const game = { id: 7, sport: 'nba', status: 'Scheduled', dateTime: new Date(now + 50 * 60000).toISOString(), awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS', name: 'Celtics' }, homeTeam: { key: 'DAL', name: 'Mavericks' }, awayTeamScore: 0, homeTeamScore: 0, period: 0 };
    const Pl = (id, teamId, first, last, injuryStatus = '') => ({ id, teamId, firstName: first, lastName: last, name: `${first} ${last}`, injuryStatus, position: 'G' });
    const list = [Pl(11, 1, 'Jay', 'Ess', 'Questionable'), Pl(12, 1, 'Dee', 'White', ''), Pl(21, 2, 'Luke', 'Dee', 'Out')];
    const S0 = load(['lnSnap']), n0 = S0.lnSnap({ game, players: { players: [Pl(11, 1, 'Jay', 'Ess', ''), Pl(12, 1, 'Dee', 'White', ''), Pl(21, 2, 'Luke', 'Dee', 'Out')] } }, 'nba');
    const t = { player: 'Jay Ess', market: 'Points', pick: 'over', line: 20.5, confidence: 70, reason: 'r', against: 'a' };
    const rec = { at: now - 30 * 60000, ver: 'test', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names: { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] }, frac: 1, fracRaw: 1, bar: 60, live: null, start: game.dateTime, news0: { ...n0, at: now - 30 * 60000 },
      pred: { winner: { team: 'BOS', win_probability: 58 }, projected_points: { away: 112, home: 108 }, team_picks: [], player_props: [t], player_projections: [{ player: 'Jay Ess', team: 'BOS', stats: [{ stat: 'MIN', value: '34' }] }] } };
    const f = async (url) => { const p = new URL(url).pathname; await sleep(1); return { status: 200, ok: true, headers: { get: () => null }, json: async () => (/\/games\/7\/sport\/nba\/players$/.test(p) ? { players: list } : {}) }; };
    const doc = { hidden: false, title: '' }, store = { settings: { minConf: 60, open: true, apiKey: 'sk-ant-test', newsAuto: false }, 'pred:nba:7': rec };
    const L = load(['lnTick', 'propRow', 'cur', 'view', 'settings', 'wrappedFetch'], store, { fetch: f, doc, setTimeout: quick, claude: () => ({}), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
    await L.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(L.cur, { key: 'nba:7', sport: 'nba', game, phase: 'done', preds: { pre: JSON.parse(JSON.stringify(rec)), live: null, half: null, live2: null } }); L.cur.data = L.cur.preds.pre;
    await L.lnTick();
    const nw = store['pred:nba:7'].news || {};
    check('the late-news check keeps every status it read (news.qs: names, side keys and Real\'s words) beside what changed', nw.qs && JSON.stringify(nw.qs.st) === JSON.stringify({ 11: ['Jay Ess', 'BOS', 'Questionable'], 21: ['Luke Dee', 'DAL', 'Out'] }) && Array.isArray(nw.items), nw);
    L.cur.preds.pre.news = nw;
    check('…and the card is tagged by it', qsOf(L.propRow(t)) === 'questionable', strip(L.propRow(t)).slice(0, 80));
    check('(guard) nothing of Real\'s sign-in is kept', !/token|dummy|real-/.test(JSON.stringify(nw)));
  }

  // ── 6b. the games list's late news (mlTick) keeps the list it read too ─────────────────────────────────────────────────────────────
  { const sleep = ms => new Promise(r => setTimeout(r, ms)), quick = (fn, ms) => { if (ms === 25000) { const t = setTimeout(fn, 25000); if (t.unref) t.unref(); return t; } return setTimeout(fn, Math.min(+ms || 0, 3)); }, now = Date.now(), start = now + 60 * 60000;
    const game = { id: 8, sport: 'nba', status: 'Scheduled', dateTime: new Date(start).toISOString(), awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS', name: 'Celtics' }, homeTeam: { key: 'DAL', name: 'Mavericks' }, awayTeamScore: 0, homeTeamScore: 0, period: 0 };
    const Pl = (id, teamId, first, last, injuryStatus = '') => ({ id, teamId, firstName: first, lastName: last, name: `${first} ${last}`, injuryStatus, position: 'G' });
    const S0 = load(['lnSnap']), n0 = S0.lnSnap({ game, players: { players: [Pl(11, 1, 'Jay', 'Ess', ''), Pl(21, 2, 'Luke', 'Dee', '')] } }, 'nba');
    const rec = { at: now - 5 * 3600e3, ver: 'test', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names: { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] }, frac: 1, fracRaw: 1, bar: 60, live: null, start: game.dateTime, news0: { ...n0, at: now - 5 * 3600e3 },
      pred: { winner: { team: 'BOS', win_probability: 58 }, projected_points: { away: 112, home: 108 }, team_picks: [], player_props: [{ player: 'Jay Ess', market: 'Points', pick: 'over', line: 20.5, confidence: 72, reason: 'r', against: 'a', projection: 23, range_low: 16, range_high: 29 }], player_projections: [{ player: 'Jay Ess', team: 'BOS', stats: [{ stat: 'MIN', value: '34' }] }] } };
    const f = async (url) => { const p = new URL(url).pathname; await sleep(1); return { status: 200, ok: true, headers: { get: () => null }, json: async () => (/\/players$/.test(p) ? { players: [Pl(11, 1, 'Jay', 'Ess', 'Day-To-Day'), Pl(21, 2, 'Luke', 'Dee', '')] } : /\/light$/.test(p) ? { game } : {}) }; };
    const store = { settings: { minConf: 60, open: true, apiKey: 'sk-ant-test' }, 'pred:nba:8': JSON.parse(JSON.stringify(rec)), multi: { v: 1, sets: [{ id: 'm1', made: now - 6 * 3600e3, games: [{ key: 'nba:8', sport: 'nba', id: 8, label: 'BOS @ DAL', start }] }] } };
    const M = load(['mlTick', 'cur', 'wrappedFetch'], store, { fetch: f, doc: { hidden: false, title: '' }, setTimeout: quick, claude: () => ({}), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
    await M.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(M.cur, { key: 'nba:999', sport: 'nba', phase: 'idle' }); await M.mlTick();
    const nw = store['pred:nba:8'].news || {};
    check('the games list\'s late-news check keeps the list it read as well ("Day-To-Day" for Jay Ess) — his cards are tagged when you open the game', nw.qs && JSON.stringify(nw.qs.st) === JSON.stringify({ 11: ['Jay Ess', 'BOS', 'Day-To-Day'] }) && !/token|dummy/.test(JSON.stringify(nw)), nw);
  }

  check('(guard) no rule of their own in the stylesheet: the chip is dim text, the badges and the tag the late news\'s own (grey; amber for fouled out, one from out and a status)', /\.badge2\.newsb \{/.test(SRC) && /\.badge2\.newsb\.hard \{/.test(SRC) && /\.dim \{ color: var\(--dim\); \}/.test(SRC) && !/\.(?:pfm|pfb|qsb)\b[^{}]*\{/.test(SRC.slice(SRC.indexOf('  const CSS = `'), SRC.indexOf('`;', SRC.indexOf('  const CSS = `')))) /* (1.82.0: read where it says — the stylesheet; the look's own code names the chip to place it) */);
  done();
})().catch(e => { console.error(e); process.exitCode = 1; });
