  // ---- the game now (men's college: two 20-minute halves, overtime 5 minutes)
  const live = G.status === 'inprogress' || G.status === 'halftime' || (G.status !== 'scheduled' && !G.isClosed && G.awayTeamScore != null);
  const fin = !!G.isClosed || /final|closed|complete/i.test(G.status || '');
  const per = +G.period || 1, mins = +G.timeRemainingMinutes || 0, secs = +G.timeRemainingSeconds || 0;
  const GL = 40 + 5 * Math.max(0, per - 2);
  const elapsed = !live && !fin ? 0 : fin ? GL : (per <= 2 ? (per - 1) * 20 + (20 - mins - secs / 60) : 40 + (per - 3) * 5 + (5 - mins - secs / 60));
  const f = elapsed / GL, a0 = +G.awayTeamScore || 0, h0 = +G.homeTeamScore || 0;
  const PRE = String(E.PRE || '70,67').split(',').map(Number);
  const rate = [PRE[0] / 40, PRE[1] / 40];
  const pace = t => (elapsed > 3 ? t / elapsed : null);
  const restRate = (s, i) => { const p = pace(s); const w = Math.min(0.35, elapsed / 50); return p == null ? rate[i] : (1 - w) * rate[i] + w * p; };
  const left = GL - elapsed;
  const pa = Math.round((a0 + restRate(a0, 0) * left) * 10) / 10, ph = Math.round((h0 + restRate(h0, 1) * left) * 10) / 10;
  const tot = Math.round((pa + ph) * 10) / 10, mar = pa - ph;
  const sdT = Math.max(3, 14 * Math.sqrt(Math.max(0.02, 1 - f))), sdM = Math.max(2.5, 11 * Math.sqrt(Math.max(0.02, 1 - f)));
  const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  const pct = p => Math.max(3, Math.min(97, Math.round(p * 100)));
  const half5 = v => Math.round(v - 0.5) + 0.5;
  const winA = Phi(mar / sdM);
  const periods = (stats?.gameBoxScore?.periods || []);
  const perPts = periods.map((p, i) => ({ label: p.label, a: p.awayTeamScore, h: p.homeTeamScore }));
  const q = i => perPts[i] && perPts[i].a != null ? perPts[i] : null;
  const partProj = (i) => { const done = q(i); const pre = [PRE[0] / 2, PRE[1] / 2]; if (done && (per > i + 1 || fin)) return [done.a, done.h];
    if (per === i + 1 && live) { const el = 20 - mins - secs / 60; const fr = Math.min(1, el / 20); return [(done?.a || 0) + pre[0] * (1 - fr), (done?.h || 0) + pre[1] * (1 - fr)]; } return pre; };
  const hp = [0, 1].map(partProj);
  const box = stats?.playerBoxScores || [];
  const statOf = (pid, lab) => { const b = box.find(x => x.playerId === pid); if (!b) return 0; const v = (b.statValues || []).find(s => String(s.label).toLowerCase() === lab); if (!v) return 0; const m = /^(\d+)/.exec(String(v.value)); return m ? +m[1] : (+v.value || 0); };
  const teamStat = (tid, lab) => { const t = (stats?.gameBoxScore?.teamBoxScores || []).find(x => x.teamId === tid); const v = t && (t.statValues || []).find(s => String(s.label).toLowerCase() === lab); if (!v) return 0; const m = /^(\d+)/.exec(String(v.value)); return m ? +m[1] : (+v.value || 0); };
  const PL = (feed.players || []).filter(p => p.injuryStatus !== 'Out' && p.details && p.details[0]);
  const avg = (p, k) => { const m = new RegExp(`([\\d.]+) ${k}`).exec(p.details[0].text); return m ? +m[1] : null; };
  const want = ['Jacobsen', 'Brown II', 'Hill Jr.', 'West Jr', 'Ertel', 'Haralson', 'Ames', 'Cox'];
  const stars = want.map(n => PL.find(p => p.lastName === n)).filter(Boolean);
  const props = [], projRows = [];
  const mk = { pts: 'Points', reb: 'Rebounds', ast: 'Assists' };
  let ix = 0;
  for (const p of stars) {
    const nm = `${p.firstName} ${p.lastName}`, row = { player: nm, team: p.teamId === A ? KA : KH, stats: [{ stat: 'MIN', value: 30 }] };
    const pra = { now: 0, av: 0 };
    for (const k of ['pts', 'reb', 'ast']) {
      const av = avg(p, k); if (av == null) continue;
      const now = statOf(p.id, k), proj = Math.round((now + av * (1 - f)) * 10) / 10; pra.now += now; pra.av += av;
      row.stats.push({ stat: k.toUpperCase(), value: proj, low: Math.max(now, Math.round(proj - 5 * Math.sqrt(1 - f + 0.02))), high: Math.round(proj + 5 * Math.sqrt(1 - f + 0.02)) });
      if (k === 'pts' || (k === 'reb' && av > 4) || (k === 'ast' && av > 3)) {
        ix++; const line = half5(av + (ix % 3 === 0 ? 1.5 : -0.5) * (k === 'pts' ? 2 : 1));
        const L = live ? Math.max(now + 0.5, half5(now + av * (1 - f))) : line;
        const sd = (k === 'pts' ? 5 : 2.5) * Math.sqrt(Math.max(0.03, 1 - f)), over = proj >= L;
        const pOver = Phi((proj - L) / sd), conf = pct(over ? pOver : 1 - pOver);
        const altL = over ? Math.max(0.5, L - (k === 'pts' ? 4 : 2)) : L + (k === 'pts' ? 4 : 2), pAlt = Phi(((over ? proj - altL : altL - proj)) / sd);
        props.push({ player: nm, market: mk[k], line: String(L), pick: over ? 'over' : 'under', projection: proj, confidence: Math.max(52, conf), hit_rate: '6/10', alt_line: `${over ? 'Over' : 'Under'} ${altL}`, alt_confidence: pct(pAlt), alt_hit_rate: '8/10', range_low: Math.max(now, Math.floor(proj - 1.6 * sd)), range_high: Math.ceil(proj + 1.6 * sd), reason: 'r', against: 'a', still_open: true, rechecked: false });
      }
    }
    if (/Jacobsen|Brown/.test(nm)) { const proj = Math.round((pra.now + pra.av * (1 - f)) * 10) / 10, L = live ? Math.max(pra.now + 0.5, half5(proj - 1)) : half5(pra.av - 1); const sd = 6 * Math.sqrt(Math.max(0.03, 1 - f)), over = proj >= L, pO = Phi((proj - L) / sd);
      props.push({ player: nm, market: 'Pts + Reb + Ast', line: String(L), pick: over ? 'over' : 'under', projection: proj, confidence: Math.max(52, pct(over ? pO : 1 - pO)), hit_rate: '6/10', alt_line: over ? `Over ${L - 5}` : `Under ${L + 5}`, alt_confidence: pct(Phi(((over ? proj - (L - 5) : L + 5 - proj)) / sd)), alt_hit_rate: '8/10', range_low: pra.now, range_high: Math.ceil(proj + 10), reason: 'r', against: 'a', still_open: true, rechecked: false }); }
    if (/Hill|West|Ames/.test(nm)) { const av3 = /Ames/.test(nm) ? 2.2 : 1.6, now = statOf(p.id, '3fg') || statOf(p.id, '3pm'); const proj = Math.round((now + av3 * (1 - f)) * 10) / 10; const L = live ? Math.max(now + 0.5, half5(proj)) : half5(av3);
      const sd = 1.3 * Math.sqrt(Math.max(0.03, 1 - f)), over = proj >= L, pOver = Phi((proj - L) / sd);
      props.push({ player: nm, market: 'Threes', line: String(L), pick: over ? 'over' : 'under', projection: proj, confidence: Math.max(52, pct(over ? pOver : 1 - pOver)), hit_rate: '5/10', alt_line: over ? `Over ${Math.max(0.5, L - 1)}` : `Under ${L + 1}`, alt_confidence: pct(Phi(((over ? proj - Math.max(0.5, L - 1) : L + 1 - proj)) / sd)), alt_hit_rate: '8/10', range_low: now, range_high: Math.ceil(proj + 3), reason: 'r', against: 'a', still_open: true, rechecked: false });
      row.stats.push({ stat: '3FG', value: proj, att: proj * 2.8 }); }
    projRows.push(row);
  }
  const fav = mar >= 0 ? KA : KH, dog = fav === KA ? KH : KA, absM = Math.abs(mar);
  const spLine = live ? half5(Math.max(0.5, absM - 1)) : 2.5;
  const pSp = Phi((absM - spLine) / sdM);
  const totLine = live ? half5(tot) + (Math.round(tot) % 2 ? 1 : -1) : 135.5;
  const pOv = Phi((tot - totLine) / sdT), ovT = pOv >= 0.5;
  const TP = (market, pick, confidence, team, counts = 'score', more = {}) => ({ market, pick, team, counts, confidence, projection: tot, alt_pick: '', alt_confidence: 0, reason: 'r', against: 'a', still_open: true, rechecked: false, ...more });
  const altTot = ovT ? totLine - 9 : totLine + 9, pAltT = Phi(((ovT ? tot - altTot : altTot - tot)) / sdT);
  const team_picks = [
    TP('Moneyline', fav, pct(Math.max(winA, 1 - winA)), fav, 'score', { projection: absM }),
    TP('Spread', `${fav} -${spLine}`, pct(pSp), fav, 'score', { projection: absM, alt_pick: `${fav} +${spLine + 5}`, alt_confidence: pct(Phi((absM + spLine + 5) / sdM)) }),
    TP('Total Points', `${ovT ? 'Over' : 'Under'} ${totLine}`, pct(ovT ? pOv : 1 - pOv), 'game', 'score', { alt_pick: `${ovT ? 'Over' : 'Under'} ${altTot}`, alt_confidence: pct(pAltT) }),
    TP(`${KA} Team Total`, `Over ${half5(pa - 5)}`, pct(Phi(5 / (sdT * 0.7))), KA, 'score', { projection: pa }),
    TP(`${KH} Team Total`, `Under ${half5(ph + 4)}`, pct(Phi(4 / (sdT * 0.7))), KH, 'score', { projection: ph }),
  ];
  const sdH = (i) => { const fl = per === i + 1 && live ? Math.max(0.05, (mins + secs / 60) / 20) : 1; return Math.sqrt(fl); };
  if (!(per >= 2 || fin)) { const t1 = hp[0][0] + hp[0][1], L = half5(t1 + 3); team_picks.push(TP('1st Half Total', `Under ${L}`, pct(Phi((L - t1) / (9 * sdH(0)))), 'game', 'score', { projection: t1 }));
    const m1 = hp[0][0] - hp[0][1]; const s1 = m1 >= 0 ? KA : KH; team_picks.push(TP('1st Half Spread', `${s1} +2.5`, pct(Phi((Math.abs(m1) + 2.5) / (7 * sdH(0)))), s1, 'score', { projection: Math.abs(m1) }));
    team_picks.push(TP('1st Half Winner', s1, pct(Phi(Math.abs(m1) / (7 * sdH(0)))), s1, 'score', { projection: Math.abs(m1) }));
    team_picks.push(TP(`${s1} to Lead at Halftime`, 'Yes', pct(Phi(Math.abs(m1) / (7 * sdH(0)))), s1, 'score', { projection: Math.abs(m1) })); }
  if (!(per >= 3 || fin)) { const t2 = hp[1][0] + hp[1][1], L = half5(t2 - 3); team_picks.push(TP('2nd Half Total', `Over ${L}`, pct(Phi((t2 - L) / (9 * sdH(1)))), 'game', 'score', { projection: t2 }));
    const m2 = hp[1][0] - hp[1][1]; const s2 = m2 >= 0 ? KA : KH; team_picks.push(TP('2nd Half Winner', s2, Math.max(55, pct(Phi(Math.abs(m2) / (7 * sdH(1))))), s2, 'score', { projection: Math.abs(m2) })); }
  if (!live && !fin) team_picks.push(TP(`Race to 20 Points`, fav, 58, fav, 'score', { projection: absM }));
  team_picks.push(TP(`${KA} to Score 80+ Points`, pa >= 80 ? 'Yes' : 'No', pct(pa >= 80 ? Phi((pa - 79.5) / (sdT * 0.7)) : Phi((79.5 - pa) / (sdT * 0.7))), KA, 'score', { projection: pa }));
  team_picks.push(TP('Moneyline & Total', `${fav} & ${ovT ? 'Over' : 'Under'} ${totLine}`, Math.max(30, pct(Math.max(winA, 1 - winA) * (ovT ? pOv : 1 - pOv))), fav, 'score', { projection: tot }));
  if (live && !fin) { team_picks.push(TP(`${dog} to Win`, 'No', pct(Math.max(winA, 1 - winA)), dog, 'score', { projection: absM }));
    team_picks.push(TP(`${KA} Winning Margin 1-5`, 'No', 78, KA, 'score', { projection: mar })); }
  team_picks.push(TP('Game Goes to Overtime', 'No', pct(1 - Math.max(0.02, 0.06 * (1 - f) + (absM < 3 && f > 0.9 ? 0.15 : 0))), 'game', 'score'));
  const threesNow = teamStat(A, '3pm') + teamStat(H, '3pm') || teamStat(A, '3fg') + teamStat(H, '3fg');
  const thrProj = Math.round((threesNow + 15 * (1 - f)) * 10) / 10, thrL = half5(thrProj - 2);
  team_picks.push(TP('Total Threes', `Over ${thrL}`, pct(Phi((thrProj - thrL) / (3.5 * Math.sqrt(Math.max(0.05, 1 - f))))), 'game', 'threes', { projection: thrProj }));
  const rebNow = teamStat(A, 'reb') + teamStat(H, 'reb'), rebProj = Math.round((rebNow + 70 * (1 - f)) * 10) / 10, rebL = half5(rebProj + 3);
  team_picks.push(TP('Total Rebounds', `Under ${rebL}`, pct(Phi((rebL - rebProj) / (5.5 * Math.sqrt(Math.max(0.05, 1 - f))))), 'game', 'rebounds', { projection: rebProj }));
  const astNow = teamStat(A, 'ast'), astProj = Math.round((astNow + 14 * (1 - f)) * 10) / 10, astL = half5(astProj - 2);
  team_picks.push(TP(`${KA} Assists`, `Over ${astL}`, pct(Phi((astProj - astL) / (3 * Math.sqrt(Math.max(0.05, 1 - f))))), KA, 'assists', { projection: astProj }));
  const period_points = [0, 1].map(i => ({ period: 'H' + (i + 1), away: Math.round(hp[i][0] * 10) / 10, home: Math.round(hp[i][1] * 10) / 10 }));
  const reading = { summary: `${fav} ${live ? 'should hold on' : 'are the pick'} (${KA} ${pa} - ${KH} ${ph}).`, winner: { team: winA >= 0.5 ? KA : KH, win_probability: pct(Math.max(winA, 1 - winA)), projected_score: `${KA} ${Math.round(pa)} - ${KH} ${Math.round(ph)}` }, projected_points: { away: pa, home: ph }, player_projections: projRows,
    poll_picks: [], period_points, team_stats: [{ team: KA, stat: 'threes', value: Math.round(thrProj / 2 * 10) / 10, low: 4, high: 12 }, { team: KH, stat: 'threes', value: Math.round(thrProj / 2 * 10) / 10, low: 4, high: 12 }, { team: KA, stat: 'rebounds', value: rebProj / 2, low: 28, high: 42 }, { team: KH, stat: 'rebounds', value: rebProj / 2, low: 28, high: 42 }],
    market_reads: [{ market: 'overtime', team: 'game', probability: Math.round(100 * Math.max(0.02, 0.06 * (1 - f))), basis: 'b' }, { market: `${KA} to lead at halftime`, team: KA, probability: Math.round(100 * Phi((hp[0][0] - hp[0][1]) / 7)), basis: 'b' }, { market: `${KA} to score 80+ points`, team: KA, probability: Math.round(100 * Phi((pa - 79.5) / (sdT * 0.7))), basis: 'b' }], key_factors: ['k'], risks: ['r'] };
  const picks = { team_picks, player_props: props };
  const markets = { groups: [], markets: [
    { id: 1, displayName: 'Spread', marketType: 'SPREAD', outcomes: [{ label: 'Tennessee', formattedLine: (fav === KA ? '-' : '+') + spLine }, { label: 'Purdue', formattedLine: (fav === KH ? '-' : '+') + spLine }] },
    { id: 2, displayName: 'Total Points', marketType: 'TOTAL', outcomes: [{ label: 'Over', formattedLine: String(totLine) }, { label: 'Under', formattedLine: String(totLine) }] },
    ...props.map((p, i) => ({ id: 100 + i, displayName: `${p.player} ${p.market}`, marketType: 'PLAYER', outcomes: [{ label: 'Over', formattedLine: p.line }, { label: 'Under', formattedLine: p.line }] })),
  ] };
