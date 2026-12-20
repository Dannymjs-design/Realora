// 1.52 — the card text and the risks (the user's batch, items 6, 9, 10, 24):
//   §1 (item 6: "make it so the description of the cards is color coded depending if the info is good or bad for that card, red to
//      green") — each clause of a reason by what it does for the pick (green for, amber a hedge, red against); "Against" red throughout;
//      the picks step told to put a point against its pick in a clause of its own
//   §2 (item 9: "remove 'where it comes from'", "always show a main risk", "a main risk per alt line, showing how it changes") — every
//      card's fold is a main risk (the panel's own lines and a prop with no risk of Claude's: from its own numbers), each line on the
//      card its own chance
//   §3 (item 10: "the main risk's 'doesn't happen' % live, its wording coloured by that %") — the chance now beside the one read, the
//      words in its grade's colour, re-priced every second (rkTick)
//   §4 (item 9: "explain why a prop failed"; item 24: "failed-prop autopsy tags") — autopsyOf on Real's box: minutes, fouls, a blowout,
//      the pace, shooting, overtime, a substitution, missed by one, outside the range; the lost card says so with the review's word
//   §5 the learner: the tags of the misses counted per sport (L.autopsy), told to the next reading and 📈, kept for the daily walk
//   node tests/v152_unit.js
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(process.env.V152_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const has = n => new RegExp(`\\b${n}\\b`).test(SRC);
const opt = (names, extra) => names.filter(n => has(n.replace(/^~/, ''))).concat(extra || []);

(async () => {
  // ============ 1. the words coloured ============
  {
    const S = load(opt(['skim', 'toneParts', 'PICKS_SYSTEM', 'cur']), {}, { file: process.env.V152_FILE });
    if (typeof S.toneParts !== 'function') check('1. toneParts exists (a reason\'s clauses by what they do for the pick)', false, 'none');
    else {
      const tn = x => S.toneParts(x).map(c => c.t).join('');
      check('1. a reason\'s clauses: for the pick green, "but …" red — "He averages 22 at home, but CLE holds guards to 18."', tn('He averages 22 at home, but CLE holds guards to 18.') === 'gr', S.toneParts('He averages 22 at home, but CLE holds guards to 18.'));
      check('…"Although / Despite / While X, Y": X against, Y for', tn('Although CLE is fast, IND slows games to 96 possessions.') === 'rg' && tn('Despite the injury, he played 34 minutes.') === 'rg');
      check('…a hedge (might, could, if) amber; a plain supporting sentence green; three sentences, three clauses', tn('Could sit late if the game is a blowout.') === 'a' && tn('PACE: CLE allows 118. IND projects 238. The model agrees.') === 'ggg');
      check('…"the risk is …", "unless …", "though …" red', tn('He shoots 40% from three. The risk is a cold night.') === 'gr' && tn('Over 6.5 corners, unless they sit back.') === 'gr' && tn('Strong at home though thin on the bench.') === 'gr');
      S.cur.data = { names: { a: ['IND'], h: ['CLE'] }, sport: 'nba' };
      const h = String(S.skim('PACE & EFFICIENCY: IND scores 118, but CLE holds teams to 105.', S.cur.data));
      check('…skim draws them: the reading\'s name in its colour, each clause in its tone (tg / tr), numbers and keys inside them', /<span class="tn tg"><span class="sr">PACE &amp; EFFICIENCY<\/span>/.test(h) && /<span class="tn tr"> but <b class="sk">CLE<\/b>/.test(h) && /<b class="sn">105<\/b>/.test(h) && !odd(h), h);
      const r = String(S.skim('He averages 22.', S.cur.data, 'r')), n0 = String(S.skim('He averages 22.', S.cur.data, null));
      check('…the case "Against" a pick is red throughout; skim with no tone draws as 1.51 did', /class="tn tr"/.test(r) && !/class="tn/.test(n0) && /<b class="sn">22<\/b>/.test(n0), { r, n0 });
      check('…the cards\' Against line uses it red (againstTxt), the reason by its clauses', /skim\(t\.against, cur\.data, 'r'\)/.test(SRC) && /\.why \.tn\.tg \{ color:/.test(SRC) && /\.why \.tn\.tr \{ color:/.test(SRC));
      check('…the picks step is told to put a point against its pick in a clause of its own ("but" / "though") — the panel colours it', /A point in a reason that cuts against the pick goes in a clause of its own starting "but" or "though"/.test(S.PICKS_SYSTEM));
    }
  }

  // ============ 2–3. the main risk on every card, each line's own chance, live ============
  {
    const NAMES = opt(['riskHtml', 'riskOf', 'riskLines', 'dataRisk', 'rkNow', 'cur', 'view', 'confClass', 'liveOf', 'propRow', 'teamRow', '~rkLive', 'missHtml', 'autopsyOf']);
    const S = load(NAMES, { settings: { minConf: 60 } }, { file: process.env.V152_FILE });
    const names = { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] };
    S.cur.data = { at: 1, sport: 'nba', names, pred: { player_projections: [], projected_points: { away: 112, home: 118 } } }; S.cur.sport = 'nba'; S.cur.game = null;
    const gen = { gen: 1, player: 'Pascal Siakam', team: 'IND', market: 'Points', line: '19.5', pick: 'over', projection: 22.4, range_low: 15, range_high: 30, confidence: 66, alt_line: 'Over 15.5', alt_confidence: 84, reason: 'From the reading\'s projection of him', against: 'From the projection: 22.4 (range 15–30)' };
    const hg = String(S.riskHtml(gen, null, '', 'k1'));
    check('2. the panel\'s own prop line: its fold is a "Main risk" from its own numbers — PLAYER PROJECTION: what beats it, its range — never "Where it comes from"', /<b>Main risk<\/b>/.test(hg) && /PLAYER PROJECTION/.test(hg) && /PLAYER PROJECTION: he finishes 19\.5 or under — the reading has him at 22\.4 \(range 15–30\); its low end, 15, is under the line/.test(strip(hg)) && !/Where it comes from/.test(hg) && !odd(hg), strip(hg));
    check('…its chance it doesn\'t beat it is the line\'s own: Over 19.5 66%, the safer Over 15.5 84% (each line its own)', / 66% that it doesn't happen/.test(strip(hg)) && /At the safer Over 15\.5: 84% — more is needed to beat it/.test(strip(hg)), strip(hg));
    const cl = { player: 'Pascal Siakam', team: 'IND', market: 'Points', line: '22.5', pick: 'over', projection: 24.1, range_low: 16, range_high: 32, confidence: 60, alt_line: 'Over 17.5', alt_confidence: 80, reason: 'r', against: 'a', risk: 'FOUL TROUBLE RIGHT NOW: he sits with his 4th foul', risk_clear: 70 };
    const hc = String(S.riskHtml(cl, null, '', 'k2')), lines = S.riskLines(cl, true, 70);
    const zOf = p => { const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239], b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572], c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783], d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416], pl = 0.02425; if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); } if (p > 1 - pl) return -zOf(1 - p); const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); };
    const phi = z => 0.5 * (1 + Math.tanh(0.7978845608 * (z + 0.044715 * z ** 3)));
    const want = Math.round(phi(zOf(0.7) + zOf(0.8) - zOf(0.6)) * 100);
    check('…Claude\'s risk (risk_clear 70 at Over 22.5): at the safer Over 17.5 more is needed to beat it — the risk moved by the probit step between the lines (60 → 80) — "showing how it changes"', lines.length === 2 && lines[0].made === 70 && Math.abs(lines[1].made - want) <= 1 && lines[1].made > 70 && / 70% that it doesn't happen/.test(strip(hc)) && /At the safer Over 17\.5: 8\d% — more is needed to beat it/.test(strip(hc)), { lines: lines.map(l => [l.txt, l.made]), want });
    const hcA = String(S.riskHtml({ ...cl, promoted: true }, null, '', 'k3')), sa = strip(hcA);
    check('…a card showing its safer line puts that line first (its own chance, "that it doesn\'t happen"), the main line under it', /8\d% that it doesn't happen At the main line Over 22\.5: 70% — less is needed to beat it/.test(sa), sa);
    check('…the head\'s reading name and the risk\'s words take the colour of the shown line\'s chance (70%: C), the chance beside it (item 10)', /<span class="g-c" data-rkp>(?:· FOUL TROUBLE RIGHT NOW|the foul trouble right now)<\/span>/.test(hc) /* (1.70.7 F15: "Main risk: the foul trouble right now" — "· FOUL TROUBLE RIGHT NOW" before) */ && /<span class="rkt g-c">FOUL TROUBLE RIGHT NOW: he sits with his 4th foul<\/span>/.test(hc) && /<span class="g-c">70%<\/span> that it doesn't happen/.test(hc), hc.slice(0, 400));
    const hgA = strip(String(S.riskHtml({ ...gen, promoted: true }, null, '', 'k1a')));
    check('…a card of the panel\'s own showing its safer line: the risk names the line it shows (he finishes 15.5 or under), its chance first, the main line under it with less needed to beat it', /he finishes 15\.5 or under/.test(hgA) && / 84% that it doesn't happen At the main line Over 19\.5: 66% — less is needed to beat it/.test(hgA), hgA);
    const tm = { gen: 1, market: 'Total Points', team: 'game', counts: 'score', pick: 'Over 222.5', projection: 222.6, confidence: 50, alt_pick: 'Over 207.5', alt_confidence: 76, promoted: true };
    const htA = strip(String(S.riskHtml(tm, null, '', 'k1b')));
    check('…a team line of the panel\'s own showing its safer line: "it ends 207.5 or under", never the main line\'s 222.5', /SCORING PROJECTION: it ends 207\.5 or under/.test(htA) && !/it ends 222\.5/.test(htA), htA);
    const noRisk = String(S.riskHtml({ ...cl, risk: '', risk_clear: null }, null, '', 'k4'));
    check('…a prop with no risk of Claude\'s (a next line, a reading before 1.22) shows a main risk from its own numbers', /<b>Main risk<\/b>/.test(noRisk) && /PLAYER PROJECTION/.test(noRisk) && / 60% that it doesn't happen/.test(strip(noRisk)), strip(noRisk));
    const old = String(S.riskHtml({ market: 'Spread', pick: 'IND +4.5', confidence: 64, against: 'CLE wins at home by 7 on average.' }, null, '', 'k5'));
    check('…a team pick of a reading before 1.22 keeps its own case against ("Against it")', /<b>Against it<\/b>/.test(old) && /CLE wins at home/.test(old), strip(old));
    const gt = String(S.riskHtml({ gen: 1, market: 'Total Points', team: 'game', counts: 'score', pick: 'Over 222.5', projection: 230, confidence: 64, against: 'From the projection: 230' }, null, '', 'k6'));
    check('…the panel\'s own team line: SCORING PROJECTION — it ends 222.5 or under, a slow game', /SCORING PROJECTION/.test(gt) && /it ends 222\.5 or under — a slow, low-scoring game \(the reading has 230\)/.test(strip(gt)) && / 64% that it doesn't happen/.test(strip(gt)), strip(gt));
    // live: the chance now beside the one read, registered for the tick
    const st = { done: null, p: 0.45 };
    S.cur.game = { status: 'inprogress', period: 2, awayTeamScore: 40, homeTeamScore: 44 };
    const hl = String(S.riskHtml(cl, st, '', 'k7')), now = Math.round(phi(zOf(0.7) + zOf(0.45) - zOf(0.6)) * 100);
    check('3. live: the risk\'s chance now — its chance read moved by the step the pick\'s own live price took (60% → 45%) — "70% that it doesn\'t happen · now N%", the head\'s colour by it', new RegExp(`70% that it doesn't happen · now ${now}%`).test(strip(hl)) && new RegExp(`<span class="${S.confClass(now)}" data-rkp>`).test(hl) && now < 70, { now, h: strip(hl) });
    check('…a team pick registered for the tick, a prop not (review: props move with Real\'s box, as the Live props) — rkTick re-prices it every second at the clock the panel shows, an open fold\'s every line; the click that opens one prices it at once', !S.rkLive.has('k7') && (() => { const tp = { market: 'Spread', pick: 'CLE -5.5', confidence: 70, risk: 'PACE & EFFICIENCY: CLE wins by less', risk_clear: 70 }; S.riskHtml(tp, { done: null, p: 0.6 }, '', 'k7t'); return S.rkLive.has('k7t'); })() && /lbTick\(\); sgpTick\(\); rkTick\(\);/.test(SRC) && /if \(on\) try \{ rkTick\(true\); \}/.test(SRC) && /const at = lbAt\(\) \|\| cur\.game, g0 = cur\.game;\s*cur\.game = at;/.test(SRC.slice(SRC.indexOf('function rkTick'))), hl.slice(0, 200));
    check('…settled: how it ended, no chance', !/that it doesn't beat it/.test(String(S.riskHtml(cl, { done: 'won', p: 1 }, '', 'k8'))) && /The pick won/.test(String(S.riskHtml(cl, { done: 'won', p: 1 }, '', 'k8'))));
    // rkTick on a small stand-in of the panel's body
    if (has('rkTick')) {
      const R = load(opt(['rkTick', 'riskHtml', 'cur', 'view', '~rkLive', '~ui', 'liveOf']), { settings: { minConf: 60 } }, { file: process.env.V152_FILE });
      check('…rkTick is guarded: no panel, no game live → nothing (no throw)', (() => { try { R.rkTick(true); return true; } catch { return false; } })());
    }
  }

  // ============ 4. why a prop missed ============
  {
    const S = load(opt(['autopsyOf', 'autopsyKeys', 'missHtml', 'AUTOPSY_TXT', 'cur', 'view', 'propRow', 'liveOf']), { settings: { minConf: 60 } }, { file: process.env.V152_FILE });
    if (typeof S.autopsyOf !== 'function') check('4. autopsyOf exists', false, 'none');
    else {
      const row = (first, last, vals, id = 7) => ({ playerId: id, player: { id, firstName: first, lastName: last }, statValues: Object.entries(vals).map(([label, value]) => ({ label, value })) });
      const recN = { sport: 'nba', names: { a: ['IND'], h: ['CLE'] }, pred: { projected_points: { away: 115, home: 117 }, player_projections: [{ player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'MIN', value: 34 }, { stat: 'PTS', value: 22.4 }] }] } };
      const over = { player: 'Pascal Siakam', team: 'IND', market: 'Points', line: '19.5', pick: 'over', projection: 22.4, range_low: 15, range_high: 30, confidence: 66 };
      const st1 = { playerBoxScores: [row('Pascal', 'Siakam', { min: '21:10', pts: '11', fg: '4/14', pf: '5' })], gameBoxScore: { teamBoxScores: [], periods: [] }, stats: { injuries: [] } };
      const a1 = S.autopsyOf(over, recN, st1, { awayTeamScore: 88, homeTeamScore: 112, period: 4 }, 'nba'), k1 = S.autopsyKeys(a1);
      check('4. an Over that missed: Real\'s box says why — 21 minutes against 34 projected, 5 fouls, a blowout (decided by 24), a slow game (200 in all, 232 projected), 4/14 shooting, outside his range (11 under 15)', a1 && a1.have === 11 && ['MINUTES', 'FOULS', 'BLOWOUT', 'PACE', 'COLD', 'RANGE'].every(k => k1.includes(k)) && !k1.includes('OFF'), { k1, tags: a1 && a1.tags });
      const under = { ...over, line: '24.5', pick: 'under', range_high: 28 };
      const st2 = { playerBoxScores: [row('Pascal', 'Siakam', { min: '44:00', pts: '31', fg: '12/18', pf: '2' })], gameBoxScore: { teamBoxScores: [], periods: [{ label: '1st', awayTeamScore: 30, homeTeamScore: 30 }, { label: 'OT', awayTeamScore: 12, homeTeamScore: 10 }] }, stats: { injuries: [] } };
      const k2 = S.autopsyKeys(S.autopsyOf(under, recN, st2, { awayTeamScore: 135, homeTeamScore: 133, period: 5 }, 'nba'));
      check('…an Under that missed: overtime, 44 minutes against 34, a close game kept him on, a high-scoring game, hot shooting (12/18), outside his range', ['OVERTIME', 'EXTRA', 'CLOSE', 'FAST', 'HOT', 'RANGE'].every(k => k2.includes(k)), k2);
      const k3 = S.autopsyKeys(S.autopsyOf({ ...over, market: 'Rebounds', line: '7.5', projection: 9, range_low: 5, range_high: 13 }, recN, { playerBoxScores: [row('Pascal', 'Siakam', { min: '34:00', reb: '7', pts: '20' })], gameBoxScore: {}, stats: {} }, { awayTeamScore: 115, homeTeamScore: 117, period: 4 }, 'nba'));
      check('…missed by one: "missed by one" (a count one short)', k3.length === 1 && k3[0] === 'ONE', k3);
      const k4 = S.autopsyKeys(S.autopsyOf({ ...over, market: 'Points', line: '19.5', projection: 22, range_low: 14, range_high: 30 }, recN, { playerBoxScores: [row('Pascal', 'Siakam', { min: '33:00', pts: '17', fg: '7/15' })], gameBoxScore: {}, stats: {} }, { awayTeamScore: 115, homeTeamScore: 117, period: 4 }, 'nba'));
      check('…nothing in the box to blame: "the projection was off"', k4.length === 1 && k4[0] === 'OFF', k4);
      const won = S.autopsyOf(over, recN, { playerBoxScores: [row('Pascal', 'Siakam', { min: '34:00', pts: '25' })] }, { awayTeamScore: 115, homeTeamScore: 117 }, 'nba');
      check('…a line that won has no autopsy; a player not in the box none either', won === null && S.autopsyOf(over, recN, { playerBoxScores: [] }, {}, 'nba') === null);
      const sRow = (first, last, vals, id) => row(first, last, vals, id), recS = { sport: 'soccer', names: { a: ['ATA'], h: ['LEC'] }, pred: { projected_points: { away: 1.6, home: 1 }, player_projections: [{ player: 'Ademola Lookman', team: 'ATA', stats: [{ stat: 'MIN', value: 80 }] }] } };
      const k5 = S.autopsyKeys(S.autopsyOf({ player: 'Ademola Lookman', team: 'ATA', market: 'Shots', line: '1.5', pick: 'over', projection: 2.4, range_low: 1, range_high: 4, confidence: 64 }, recS, { playerBoxScores: [sRow('Ademola', 'Lookman', { min: '52', chance: '1', red: '0' }, 9)], gameBoxScore: { teamBoxScores: [{ subMinutes: { 9: { subOffMinute: "52'" } } }] }, stats: {} }, { awayTeamScore: 1, homeTeamScore: 0 }, 'soccer'));
      check('…soccer: subbed off at 52\', 52 minutes against 80', k5.includes('SUB') && k5.includes('MINUTES'), k5);
      // the lost card says it, with the review's word
      S.cur.data = { at: 5, sport: 'nba', names: recN.names, pred: { ...recN.pred, player_props: [over], team_picks: [] }, graded: { misses: [{ ref: 'P1', pick: 'Siakam Over 19.5', underestimated: 'IND\'s bench took his minutes in a blowout.' }] } };
      S.cur.sport = 'nba'; S.cur.game = { status: 'final', awayTeamScore: 88, homeTeamScore: 112, period: 4 }; S.cur.liveBox = st1.playerBoxScores; S.cur.liveTeamBox = []; S.cur.livePeriods = [];
      const mh = String(S.missHtml(over, true, S.cur.data, { done: 'lost' }));
      check('…the lost card: "Missed — projected 22.4 · Over 19.5 at 66% · finished 11 — 21 minutes (projected 34) · 5 fouls · …", then the review\'s word', /Missed projected 22\.4 · Over 19\.5 at 66% · finished 11 — 21 minutes \(projected 34\)/.test(strip(mh)) && /5 fouls/.test(mh) && /The review: IND's bench took his minutes in a blowout\./.test(strip(mh)) && !odd(mh), strip(mh));
      check('…only on a lost prop card', S.missHtml(over, true, S.cur.data, { done: 'won' }) === '' && S.missHtml(over, false, S.cur.data, { done: 'lost' }) === '');
      check('…drawn on the prop card under its live line', /\$\{trackHtml\(t, true, null, st\)\}\$\{missHtml\(t, true, cur\.data, st\)\}/.test(SRC));
    }
  }

  // ============ 5. the learner ============
  {
    const S = load(opt(['noteAutopsy', 'autopsyLine', 'autopsyAll', 'learnInputs', 'learnInputsBack', 'AUTOPSY_TXT']), {}, { file: process.env.V152_FILE });
    if (typeof S.noteAutopsy !== 'function') check('5. noteAutopsy exists', false, 'none');
    else {
      const L = {};
      for (let i = 0; i < 4; i++) S.noteAutopsy(L, ['MINUTES', 'BLOWOUT']);
      check('5. the learner counts the tags of the props that missed, per sport — nothing said under 5 misses', L.autopsy.n === 4 && L.autopsy.tags.MINUTES.n === 4 && S.autopsyLine(L) === null);
      S.noteAutopsy(L, ['FOULS']); S.noteAutopsy(L, ['OFF']); S.noteAutopsy(L, ['BOGUS']);
      const line = S.autopsyLine(L);
      check('…from 5: "of 7 props that missed (Real\'s final box), minutes drop 4, a blowout 4, foul trouble 1; 1 with none of these — the projection itself was off"', /of 7 props that missed \(Real's final box\), minutes drop 4, a blowout 4, foul trouble 1; 1 with none of these/.test(line || '') && !/BOGUS|undefined/.test(line || ''), line);
      check('…told to the next reading (learnBlock) and on 📈', /out\.push\(`Why props missed: \$\{au\}/.test(SRC) && /<b>Why props missed<\/b>/.test(SRC));
      const gi = S.learnInputs({ autopsy: { refs: { P2: ['MINUTES'] }, gen: [['ONE']] }, picks: [] }, 'pre');
      check('…kept with the review\'s learner inputs, so the daily walk puts it back (learnInputs → learnInputsBack)', JSON.stringify(S.learnInputsBack(gi).autopsy) === JSON.stringify({ refs: { P2: ['MINUTES'] }, gen: [['ONE']] }));
      check('…the review counts a shown prop miss once (its ref, main or safer line) and the panel\'s own shown props that missed; the graded reading keeps the tags (Results shows them)', /noteAutopsy\(L, g\.autopsy\?\.refs\?\.\[rf\]/.test(SRC) && /for \(const au of g\.autopsy\?\.gen \|\| \[\]\)/.test(SRC) && /autopsy: g\.autopsy\.refs/.test(SRC) && /Real's box: \$\{au\.map/.test(SRC));
    }
  }
  // ============ 6. the review's findings ============
  {
    const S = load(opt(['toneParts', 'riskUp', 'riskLines', 'dataRisk', 'autopsyOf', 'autopsyKeys', 'autopsyLine', 'missHtml', 'cur', 'view', 'liveOf']), { settings: { minConf: 60 } }, { file: process.env.V152_FILE });
    if (typeof S.toneParts !== 'function' || typeof S.autopsyOf !== 'function') check('6. the review\'s functions exist', false, 'none');
    else {
      const tn = x => S.toneParts(x).map(c => c.t).join(''), back = x => S.toneParts(x).map(c => c.x).join('');
      check('6. review: the clauses put back together are the reason word for word (the space after each sentence kept)', back('He scores 22. But CLE holds guards to 18. He is hot.') === 'He scores 22. But CLE holds guards to 18. He is hot.', S.toneParts('He scores 22. But CLE holds guards to 18. He is hot.'));
      check('…"Although …, …" cut at its comma, never a thousands comma (1,200)', (() => { const p = S.toneParts('Although he has 1,200 yards, he is fast.'); return p.length === 2 && p[0].t === 'r' && p[0].x === 'Although he has 1,200 yards,' && p[1].t === 'g'; })(), S.toneParts('Although he has 1,200 yards, he is fast.'));
      check('…"yet" cuts nothing ("hasn\'t missed a game yet this season" is for the pick); "even though" is one word', tn('He has not missed a game yet this season.') === 'g' && tn('He scores even though he is tired.') === 'gr', [tn('He has not missed a game yet this season.'), tn('He scores even though he is tired.')]);
      check('…"may" hedges, "May" (the month) doesn\'t', tn('He may sit the 4th.') === 'a' && tn('He has scored 20+ since May.') === 'g');
      // the rising risk measures the line the card shows
      S.cur.game = { status: 'inprogress', period: 2, awayTeamScore: 40, homeTeamScore: 44 };
      const pr = { player: 'Pascal Siakam', team: 'IND', market: 'Points', line: '19.5', pick: 'over', confidence: 50, alt_line: 'Over 15.5', alt_confidence: 80, promoted: true, risk: 'FOUL TROUBLE RIGHT NOW: he sits with his 4th foul', risk_clear: 70 };
      const sh = S.riskLines(pr, true, 70)[0], u = S.riskUp(pr, { done: null, p: 0.6, c0: 80 });
      check('…"Risk rising" on a card showing its safer line measures that line (91% when read there, not the main line\'s 70%)', !!u && sh && u.made === sh.made && u.made > 85, { u, sh: sh && sh.made });
      // the underdog's + handicap
      const dg = S.dataRisk({ gen: 1, market: 'Spread', team: 'IND', counts: 'score', pick: 'IND +6.5', projection: -3.2, confidence: 72 }, { sport: 'nba' });
      check('…the panel\'s own + handicap: beaten by the other side winning by 7 or more — a more one-sided game; a null projection is no "0"', /the other side wins by 7 or more — a more one-sided game than projected \(the reading has the margin at -3\.2\)/.test(dg) && !/\(the reading has 0\)/.test(S.dataRisk({ gen: 1, market: 'Total Points', team: 'game', counts: 'score', pick: 'Over 222.5', projection: null, confidence: 55 }, { sport: 'nba' })), dg);
      // the autopsy
      const row = (first, last, vals, id = 7, extra = {}) => ({ playerId: id, player: { id, firstName: first, lastName: last }, statValues: Object.entries(vals).map(([label, value]) => ({ label, value })), ...extra });
      const recN = { sport: 'nba', names: { a: ['IND'], h: ['CLE'] }, pred: { projected_points: { away: 115, home: 117 }, player_projections: [{ player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'MIN', value: 34 }, { stat: 'PTS', value: 22.4 }] }] } };
      const g = { awayTeamScore: 115, homeTeamScore: 117, period: 4 };
      const rest = S.autopsyOf({ player: 'Pascal Siakam', team: 'IND', market: 'Points (rest of game)', line: '9.5', pick: 'over', at0: 10, projection: 12, range_low: 8, range_high: 16, confidence: 64 }, recN, { playerBoxScores: [row('Pascal', 'Siakam', { min: '34:00', pts: '18' })], gameBoxScore: {}, stats: {} }, g, 'nba');
      check('…a rest-of-the-game prop counts from its reading\'s moment (18 at the end, 10 then: 8 against 9.5)', !!rest && rest.have === 8, rest);
      const one = (line, pick, pts) => S.autopsyKeys(S.autopsyOf({ player: 'Pascal Siakam', team: 'IND', market: 'Rebounds', line, pick, projection: 8, range_low: 4, range_high: 12, confidence: 60 }, recN, { playerBoxScores: [row('Pascal', 'Siakam', { min: '34:00', reb: String(pts) })], gameBoxScore: {}, stats: {} }, g, 'nba') || []);
      check('…"missed by one" by the number that would have won: Over 7 with 7 (needed 8) yes, Over 7 with 6 no, Over 7.5 with 7 yes, Under 7 with 8 no', one('7', 'over', 7).includes('ONE') && !one('7', 'over', 6).includes('ONE') && one('7.5', 'over', 7).includes('ONE') && !one('7', 'under', 8).includes('ONE'), [one('7', 'over', 7), one('7', 'over', 6), one('7.5', 'over', 7), one('7', 'under', 8)]);
      const recS = { sport: 'soccer', names: { a: ['ATA'], h: ['LEC'] }, pred: { projected_points: { away: 1.6, home: 1 }, player_projections: [{ player: 'Ademola Lookman', team: 'ATA', stats: [{ stat: 'MIN', value: 80 }] }] } };
      const soc = (a, h) => S.autopsyKeys(S.autopsyOf({ player: 'Ademola Lookman', team: 'ATA', market: 'Shots', line: '2.5', pick: 'over', projection: 3, range_low: 1, range_high: 5, confidence: 60 }, recS, { playerBoxScores: [row('Ademola', 'Lookman', { min: '90', chance: '1' }, 9)], gameBoxScore: {}, stats: {} }, { awayTeamScore: a, homeTeamScore: h }, 'soccer') || []);
      check('…a slow game in soccer needs two goals under (1 against 2.6 projected is no "slow game"; 0 against 2.6 is)', !soc(1, 0).includes('PACE') && soc(0, 0).includes('PACE'), [soc(1, 0), soc(0, 0)]);
      const inj = S.autopsyKeys(S.autopsyOf({ player: 'Pascal Siakam', team: 'IND', market: 'Points', line: '19.5', pick: 'over', projection: 22, range_low: 15, range_high: 30, confidence: 64 }, recN, { playerBoxScores: [row('Pascal', 'Siakam', { min: '30:00', pts: '15' }), row('Tyrese', 'Haliburton', { min: '30:00', pts: '20' }, 8)], gameBoxScore: {}, stats: { injuries: [{ player: { firstName: 'Tyrese', lastName: 'Haliburton' }, status: 'Out' }] } }, g, 'nba') || []);
      const inj2 = S.autopsyKeys(S.autopsyOf({ player: 'Pascal Siakam', team: 'IND', market: 'Points', line: '19.5', pick: 'over', projection: 22, range_low: 15, range_high: 30, confidence: 64 }, recN, { playerBoxScores: [row('Pascal', 'Siakam', { min: '30:00', pts: '15' })], gameBoxScore: {}, stats: { injuries: [{ player: { firstName: 'Pascal', lastName: 'Siakam' }, status: 'Out' }] } }, g, 'nba') || []);
      check('…an injury Real listed is his by name (an entry without an id is no injury of everyone\'s)', !inj.includes('INJURY') && inj2.includes('INJURY'), [inj, inj2]);
      const mf = S.autopsyKeys(S.autopsyOf({ player: 'Pascal Siakam', team: 'IND', market: 'Points', line: '19.5', pick: 'over', projection: 22, range_low: 15, range_high: 30, confidence: 64 }, recN, { playerBoxScores: [row('Pascal', 'Siakam', { pts: '9' }, 7, { minutes: 19 })], gameBoxScore: {}, stats: {} }, g, 'nba') || []);
      check('…minutes from the row\'s own minutes when its line has no MIN column (19 against 34: a minutes drop)', mf.includes('MINUTES'), mf);
      const L = {}; L.autopsy = { n: 6, tags: { OFF: { n: 6, at: 1 } } };
      check('…the learner\'s line when every miss was "the projection was off" says so (it was nothing)', /6 with none of the usual reasons — the projection itself was off/.test(S.autopsyLine(L) || ''), S.autopsyLine(L));
      S.cur.data = { at: 5, sport: 'nba', names: recN.names, pred: { ...recN.pred, player_props: [], team_picks: [] } }; S.cur.sport = 'nba';
      S.cur.liveBox = [row('Pascal', 'Siakam', { min: '21:10', pts: '11' })]; S.cur.liveTeamBox = []; S.cur.livePeriods = [];
      S.cur.game = { status: 'inprogress', period: 3, awayTeamScore: 70, homeTeamScore: 72 };
      const midH = String(S.missHtml({ player: 'Pascal Siakam', team: 'IND', market: 'Points', line: '9.5', pick: 'under', projection: 8, range_low: 4, range_high: 12, confidence: 66 }, true, S.cur.data, { done: 'lost' }));
      check('…no "Missed" while the game is on (an Under passed mid-game has no margin, pace or minutes to read yet)', midH === '', midH.slice(0, 120));
      check('…a carried earlier pick\'s safer line ("P1A") belongs to the reading it was picked in, as its main line', SRC.includes("if (/^[TP]\\d+A?$/.test(rf) && items[rf.replace(/A$/, '')]?.it?.own === 'carry') continue;"));
    }
  }
  done();
})();
