// Continuous harness: one page for the whole game; each new snapshot replaces what "Real" answers; dumps the panel after each.
// Nothing leaves this machine: every request is answered here or aborted. No Anthropic, no Kalshi, no Edge, no outside clocks.
// Written for a basketball game (Nuggets @ Warriors, Dec 2026): the stand-in Claude below projects a 48-minute game and writes NBA-shaped
// picks — adapt it (minutes, scoring rate, markets) for another sport. See tools/watch/README.md.
// Env: GID, SPORT, A / H (team ids), KA / KH (team keys), PAGE (the game's www.realapp.com address), WORK (the folder of snapshots s00, s01…,
// team_<away>, team_<home>, past/), PRE ("away,home" pre-game points).
const puppeteer = require('/home/user/Realora/node_modules/puppeteer');
const fs = require('fs'), path = require('path');
const HERE = process.env.WORK || process.cwd();
const E = process.env, GID = +E.GID, SPORT = E.SPORT || 'nba', A = +E.A, H = +E.H, KA = E.KA, KH = E.KH, PAGE = E.PAGE;
if (!GID || !A || !H || !KA || !KH || !PAGE) { console.error('set GID SPORT A H KA KH PAGE (and WORK) — see README.md'); process.exit(2); }
const script = fs.readFileSync(path.join(HERE, 'rp.user.js'), 'utf8')
  .replace("attachShadow({ mode: 'closed' })", "attachShadow({ mode: 'open' })");
function build(SNAP) {
  const idx = JSON.parse(fs.readFileSync(path.join(SNAP, 'index.json'), 'utf8'));
  const rd = (dir, f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const last = re => { const e = idx.idx.filter(x => re.test(x.u) && x.f).pop(); return e ? rd(SNAP, e.f) : null; };
  const feed = last(new RegExp(`/games/${GID}/sport/${SPORT}/feed`)), stats = last(new RegExp(`/games/${GID}/sport/${SPORT}/stats`));
  const polls = idx.idx.filter(x => /^\/polls\/\d+$/.test(x.u) && x.f).map(x => rd(SNAP, x.f));
  const G = feed.game;
  if (!(feed.players || []).length) { const i0 = JSON.parse(fs.readFileSync(path.join(HERE, 's00', 'index.json'), 'utf8')); const e0 = i0.idx.filter(x => new RegExp(`/games/${GID}/sport/${SPORT}/feed`).test(x.u) && x.f).pop(); feed.players = JSON.parse(fs.readFileSync(path.join(HERE, 's00', e0.f), 'utf8')).players; }
  // team pages, captured once
  const teamDir = { [A]: path.join(HERE, `team_${KA}`), [H]: path.join(HERE, `team_${KH}`) };
  const teamGet = (t, re) => { const d = teamDir[t]; if (!d) return null; const i = JSON.parse(fs.readFileSync(path.join(d, 'index.json'), 'utf8')); const e = i.idx.filter(x => re.test(x.u.split('?')[0]) && x.f && !/before=/.test(x.u)).pop(); return e ? rd(d, e.f) : null; };
  const pastDir = path.join(HERE, 'past');
  const pastBox = id => { const f = path.join(pastDir, `${id}_stats.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
  const pastFeed = id => { const f = path.join(pastDir, `${id}_feed.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
  const playerLog = id => { const f = path.join(pastDir, `pl_${id}.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
  
  // ---- the game now
  const live = G.status === 'inprogress' || (G.status !== 'scheduled' && !G.isClosed && G.awayTeamScore != null);
  const fin = !!G.isClosed || /final|closed|complete/i.test(G.status || '');
  const per = +G.period || 1, mins = +G.timeRemainingMinutes || 0, secs = +G.timeRemainingSeconds || 0;
  const elapsed = !live && !fin ? 0 : fin ? 48 : Math.min(48, (per <= 4 ? (per - 1) * 12 + (12 - mins - secs / 60) : 48));
  const f = elapsed / 48, a0 = +G.awayTeamScore || 0, h0 = +G.homeTeamScore || 0;
  const PRE = String(E.PRE || '115,115').split(',').map(Number); // away, home pre-game
  const rate = [PRE[0] / 48, PRE[1] / 48];
  // the projection: what's on the board plus the rest at a blend of pre-game rate and tonight's pace
  const pace = t => (elapsed > 3 ? t / elapsed : null);
  const restRate = (s, i) => { const p = pace(s); const w = Math.min(0.35, elapsed / 60); return p == null ? rate[i] : (1 - w) * rate[i] + w * p; };
  const left = 48 - elapsed;
  const pa = Math.round((a0 + restRate(a0, 0) * left) * 10) / 10, ph = Math.round((h0 + restRate(h0, 1) * left) * 10) / 10;
  const tot = Math.round((pa + ph) * 10) / 10, mar = pa - ph;
  const sdT = Math.max(3, 17 * Math.sqrt(Math.max(0.02, 1 - f))), sdM = Math.max(2.5, 13 * Math.sqrt(Math.max(0.02, 1 - f)));
  const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  const pct = p => Math.max(3, Math.min(97, Math.round(p * 100)));
  const half5 = v => Math.round(v - 0.5) + 0.5;
  const winA = Phi(mar / sdM);
  // period rows so far
  const periods = (stats?.gameBoxScore?.periods || []);
  const perPts = periods.map((p, i) => ({ label: p.label, a: p.awayTeamScore, h: p.homeTeamScore }));
  const q = i => perPts[i] && perPts[i].a != null ? perPts[i] : null;
  // part projections
  const partProj = (i) => { const done = q(i); const pre = [PRE[0] / 4, PRE[1] / 4]; if (done && (per > i + 1 || fin)) return [done.a, done.h];
    if (per === i + 1 && live) { const el = 12 - mins - secs / 60; const fr = el / 12; return [(done?.a || 0) + pre[0] * (1 - fr), (done?.h || 0) + pre[1] * (1 - fr)]; } return pre; };
  const qp = [0, 1, 2, 3].map(partProj);
  const h1 = [qp[0][0] + qp[1][0], qp[0][1] + qp[1][1]];
  const sdPart = (i, n = 1) => 6 * Math.sqrt(n);
  // box now
  const box = stats?.playerBoxScores || [];
  const statOf = (pid, lab) => { const b = box.find(x => x.playerId === pid); if (!b) return 0; const v = (b.statValues || []).find(s => String(s.label).toLowerCase() === lab); if (!v) return 0; const m = /^(\d+)/.exec(String(v.value)); return m ? +m[1] : (+v.value || 0); };
  const teamStat = (tid, lab) => { const t = (stats?.gameBoxScore?.teamBoxScores || []).find(x => x.teamId === tid); const v = t && (t.statValues || []).find(s => String(s.label).toLowerCase() === lab); if (!v) return 0; const m = /^(\d+)/.exec(String(v.value)); return m ? +m[1] : (+v.value || 0); };
  // ---- props: real players, lines from Real's own season details
  const PL = (feed.players || []).filter(p => p.injuryStatus !== 'Out' && p.details && p.details[0]);
  const avg = (p, k) => { const m = new RegExp(`([\\d.]+) ${k}`).exec(p.details[0].text); return m ? +m[1] : null; };
  const want = ['Wembanyama', 'Tatum', 'Castle', 'George', 'White', 'Harper', 'Pritchard', 'Fox'];
  const stars = want.map(n => PL.find(p => p.lastName === n)).filter(Boolean);
  const props = [], projRows = [];
  const mk = { pts: 'Points', reb: 'Rebounds', ast: 'Assists' };
  let ix = 0;
  for (const p of stars) {
    const nm = `${p.firstName} ${p.lastName}`, row = { player: nm, team: p.teamId === A ? KA : KH, stats: [{ stat: 'MIN', value: 33 }] };
    for (const k of ['pts', 'reb', 'ast']) {
      const av = avg(p, k); if (av == null) continue;
      const now = statOf(p.id, k), proj = Math.round((now + av * (1 - f)) * 10) / 10;
      row.stats.push({ stat: k.toUpperCase(), value: proj, low: Math.max(now, Math.round(proj - 6 * Math.sqrt(1 - f + 0.02))), high: Math.round(proj + 6 * Math.sqrt(1 - f + 0.02)) });
      if (k === 'pts' || (k === 'reb' && av > 5) || (k === 'ast' && av > 5)) {
        ix++; const line = half5(av * (fin ? 1 : 1) * (live ? 1 : 1) + (ix % 3 === 0 ? 1.5 : -0.5) * (k === 'pts' ? 2 : 1)); // a pre-game line, kept as Real's line
        const L = live ? Math.max(now + 0.5, half5(now + av * (1 - f))) : line;
        const sd = (k === 'pts' ? 6.5 : 3) * Math.sqrt(Math.max(0.03, 1 - f)), over = proj >= L;
        const pOver = Phi((proj - L) / sd), conf = pct(over ? pOver : 1 - pOver);
        const altL = over ? Math.max(0.5, L - (k === 'pts' ? 5 : 2)) : L + (k === 'pts' ? 5 : 2), pAlt = Phi(((over ? proj - altL : altL - proj)) / sd);
        props.push({ player: nm, market: mk[k], line: String(L), pick: over ? 'over' : 'under', projection: proj, confidence: Math.max(52, conf), hit_rate: '6/10', alt_line: `${over ? 'Over' : 'Under'} ${altL}`, alt_confidence: pct(pAlt), alt_hit_rate: '8/10', range_low: Math.max(now, Math.floor(proj - 1.6 * sd)), range_high: Math.ceil(proj + 1.6 * sd), reason: 'r', against: 'a', still_open: true, rechecked: false });
      }
    }
    // threes for the guards
    if (/Tatum|George|White|Pritchard/.test(nm)) { const av3 = /Tatum/.test(nm) ? 3.2 : 2.5, now = statOf(p.id, '3fg') || statOf(p.id, '3pm'); const proj = Math.round((now + av3 * (1 - f)) * 10) / 10; const L = live ? Math.max(now + 0.5, half5(proj)) : half5(av3);
      const sd = 1.6 * Math.sqrt(Math.max(0.03, 1 - f)), over = proj >= L, pOver = Phi((proj - L) / sd);
      props.push({ player: nm, market: 'Threes', line: String(L), pick: over ? 'over' : 'under', projection: proj, confidence: Math.max(52, pct(over ? pOver : 1 - pOver)), hit_rate: '5/10', alt_line: over ? `Over ${Math.max(0.5, L - 2)}` : `Under ${L + 2}`, alt_confidence: pct(Phi(((over ? proj - Math.max(0.5, L - 2) : L + 2 - proj)) / sd)), alt_hit_rate: '8/10', range_low: now, range_high: Math.ceil(proj + 3), reason: 'r', against: 'a', still_open: true, rechecked: false });
      row.stats.push({ stat: '3FG', value: proj, att: proj * 2.6 }); }
    { const ap = avg(p, 'pts'), ar = avg(p, 'reb'), aa = avg(p, 'ast');
      if (ap != null && ar != null && aa != null && /Tatum|Castle|Wembanyama/.test(nm)) {
        const now = statOf(p.id, 'pts') + statOf(p.id, 'reb') + statOf(p.id, 'ast'), proj = Math.round((now + (ap + ar + aa) * (1 - f)) * 10) / 10;
        const L = live ? Math.max(now + 0.5, half5(proj)) : half5(ap + ar + aa - 1), sd = 8 * Math.sqrt(Math.max(0.03, 1 - f)), over = proj >= L, pO = Phi((proj - L) / sd);
        props.push({ player: nm, market: 'Pts + Reb + Ast', line: String(L), pick: over ? 'over' : 'under', projection: proj, confidence: Math.max(52, pct(over ? pO : 1 - pO)), hit_rate: '6/10', alt_line: over ? `Over ${L - 7}` : `Under ${L + 7}`, alt_confidence: pct(Phi(((over ? proj - (L - 7) : L + 7 - proj)) / sd)), alt_hit_rate: '8/10', range_low: Math.max(now, Math.floor(proj - 1.6 * sd)), range_high: Math.ceil(proj + 1.6 * sd), reason: 'r', against: 'a', still_open: true, rechecked: false });
      }
      if (/Wembanyama|Tatum/.test(nm)) { const dd = /Wembanyama/.test(nm) ? 0.78 : 0.4; const has = (statOf(p.id, 'pts') >= 10) + (statOf(p.id, 'reb') >= 10) + (statOf(p.id, 'ast') >= 10) >= 2;
        props.push({ player: nm, market: 'Double-Double', line: '0.5', pick: dd >= 0.5 ? 'over' : 'under', projection: has ? 1 : dd, confidence: pct(has ? 0.99 : dd >= 0.5 ? dd : 1 - dd), hit_rate: '7/10', alt_line: '', alt_confidence: 0, alt_hit_rate: '', range_low: 0, range_high: 1, reason: 'r', against: 'a', still_open: true, rechecked: false }); }
      if (/George/.test(nm)) { const now = statOf(p.id, '3fg'), proj = Math.round((now + 2.6 * (1 - f)) * 10) / 10, sd = 1.6 * Math.sqrt(Math.max(0.03, 1 - f)), pO = Phi((proj - 2.5) / sd);
        props.push({ player: nm, market: '3+ Threes', line: '3+', pick: 'over', projection: proj, confidence: Math.max(52, pct(pO)), hit_rate: '5/10', alt_line: '', alt_confidence: 0, alt_hit_rate: '', range_low: now, range_high: Math.ceil(proj + 3), reason: 'r', against: 'a', still_open: true, rechecked: false }); }
    }
    projRows.push(row);
  }
  // ---- team picks: a wide spread
  const fav = mar >= 0 ? KA : KH, dog = fav === KA ? KH : KA, absM = Math.abs(mar);
  const spLine = live ? half5(Math.max(0.5, absM - 1)) : 1.5;
  const pSp = Phi((absM - spLine) / sdM);
  const totLine = live ? half5(tot) + (Math.round(tot) % 2 ? 1 : -1) : 231.5;
  const pOv = Phi((tot - totLine) / sdT), ovT = pOv >= 0.5;
  const TP = (market, pick, confidence, team, counts = 'score', more = {}) => ({ market, pick, team, counts, confidence, projection: tot, alt_pick: '', alt_confidence: 0, reason: 'r', against: 'a', still_open: true, rechecked: false, ...more });
  const altTot = ovT ? totLine - 10 : totLine + 10, pAltT = Phi(((ovT ? tot - altTot : altTot - tot)) / sdT);
  const team_picks = [
    TP('Moneyline', fav, pct(Math.max(winA, 1 - winA)), fav, 'score', { projection: absM }),
    TP('Spread', `${fav} -${spLine}`, pct(pSp), fav, 'score', { projection: absM, alt_pick: `${fav} +${spLine + 5}`, alt_confidence: pct(Phi((absM + spLine + 5) / sdM)) }),
    TP('Total Points', `${ovT ? 'Over' : 'Under'} ${totLine}`, pct(ovT ? pOv : 1 - pOv), 'game', 'score', { alt_pick: `${ovT ? 'Over' : 'Under'} ${altTot}`, alt_confidence: pct(pAltT) }),
    TP(`${KA} Team Total`, `Over ${half5(pa - 5)}`, pct(Phi(5 / (sdT * 0.7))), KA, 'score', { projection: pa }),
    TP(`${KH} Team Total`, `Under ${half5(ph + 4)}`, pct(Phi(4 / (sdT * 0.7))), KH, 'score', { projection: ph }),
  ];
  // halves / quarters (only those not finished)
  if (!(per >= 3 || fin)) { const t1 = h1[0] + h1[1], L = half5(t1 + 3); team_picks.push(TP('1st Half Total', `Under ${L}`, pct(Phi((L - t1) / (8 * Math.sqrt(Math.max(0.05, 1 - elapsed / 24))))), 'game', 'score', { projection: t1 }));
    const m1 = h1[0] - h1[1]; team_picks.push(TP('1st Half Spread', `${m1 >= 0 ? KA : KH} +2.5`, pct(Phi((Math.abs(m1) + 2.5) / (7 * Math.sqrt(Math.max(0.05, 1 - elapsed / 24))))), m1 >= 0 ? KA : KH, 'score', { projection: Math.abs(m1) })); }
  for (const i of [1, 2, 3]) { if (per > i + 1 || fin) continue; const t = qp[i][0] + qp[i][1], L = half5(t - 3); const frLeft = per === i + 1 ? Math.max(0.05, (mins + secs / 60) / 12) : 1;
    team_picks.push(TP(`${['1st', '2nd', '3rd', '4th'][i]} Quarter Total`, `Over ${L}`, pct(Phi((t - L) / (6 * Math.sqrt(frLeft)))), 'game', 'score', { projection: t })); }
  // part lead yes/no
  if (!(per >= 4 || fin)) { const m3 = (qp[0][0] + qp[1][0] + qp[2][0]) - (qp[0][1] + qp[1][1] + qp[2][1]); const side = m3 >= 0 ? KA : KH; team_picks.push(TP(`${side} to Lead After 3rd Quarter`, 'Yes', pct(Phi(Math.abs(m3) / 9)), side, 'score', { projection: Math.abs(m3) })); }
  if (live && !fin) { const dog0 = fav === KA ? KH : KA; team_picks.push(TP(`${dog0} to Win`, 'No', pct(Math.max(winA, 1 - winA)), dog0, 'score', { projection: absM }));
    if (per < 4) { const m3 = (qp[0][0] + qp[1][0] + qp[2][0]) - (qp[0][1] + qp[1][1] + qp[2][1]); team_picks.push(TP('Winner After 3 Quarters', m3 >= 0 ? KA : KH, Math.max(60, pct(Phi(Math.abs(m3) / 8))), m3 >= 0 ? KA : KH, 'score', { projection: Math.abs(m3) })); }
    team_picks.push(TP(`${KA} Winning Margin 1-5`, 'No', 78, KA, 'score', { projection: mar })); }
  if (Math.max(a0, h0) < 20) { const sd20 = Math.max(0.3, 1); const sideR = qp[0][0] >= qp[0][1] ? KA : KH; team_picks.push(TP('Race to 20 Points', sideR, pct(Phi(Math.abs(qp[0][0] - qp[0][1]) / 3 + (a0 - h0) * (sideR === KA ? 1 : -1) / 6)), sideR, 'score', { projection: 20 })); }
  if (per <= 2 && !fin) { const m1 = h1[0] - h1[1]; team_picks.push(TP('1st Half Moneyline', m1 >= 0 ? KA : KH, pct(Phi(Math.abs(m1) / (7 * Math.sqrt(Math.max(0.05, 1 - elapsed / 24))))), m1 >= 0 ? KA : KH, 'score', { projection: Math.abs(m1) })); }
  if (per <= 1 && !fin) { const m1 = qp[0][0] - qp[0][1]; team_picks.push(TP('1st Quarter Spread', `${m1 >= 0 ? KA : KH} +3.5`, pct(Phi((Math.abs(m1) + 3.5) / (5 * Math.sqrt(Math.max(0.05, 1 - elapsed / 12))))), m1 >= 0 ? KA : KH, 'score', { projection: Math.abs(m1) })); }
  team_picks.push(TP('Winning Team and Total', `${fav} and ${ovT ? 'Over' : 'Under'} ${totLine}`, pct(Math.max(winA, 1 - winA) * (ovT ? pOv : 1 - pOv)), fav, 'score', { projection: absM }));
  team_picks.push(TP(`${dog} Winning Margin 11+`, 'No', pct(1 - (1 - Math.max(winA, 1 - winA)) * 0.35), dog, 'score', { projection: absM }));
  team_picks.push(TP('Both Teams 100+ Points', 'Yes', pct(Phi((Math.min(pa, ph) - 99.5) / (10 * Math.sqrt(Math.max(0.03, 1 - f))))), 'game', 'score', { projection: Math.min(pa, ph) }));
  team_picks.push(TP('Highest Scoring Half', '2nd Half', 62, 'game', 'score', { projection: tot / 2 }));
  team_picks.push(TP('Game Goes to Overtime', 'No', pct(1 - Math.max(0.02, 0.06 * (1 - f) + (absM < 3 && f > 0.9 ? 0.15 : 0))), 'game', 'score'));
  // team-stat markets
  const threesNow = teamStat(A, '3pm') + teamStat(H, '3pm') || teamStat(A, '3fg') + teamStat(H, '3fg');
  const thrProj = Math.round((threesNow + 26 * (1 - f)) * 10) / 10, thrL = half5(thrProj - 2);
  team_picks.push(TP('Total Threes', `Over ${thrL}`, pct(Phi((thrProj - thrL) / (4 * Math.sqrt(Math.max(0.05, 1 - f))))), 'game', 'threes', { projection: thrProj }));
  const rebNow = teamStat(A, 'reb') + teamStat(H, 'reb'), rebProj = Math.round((rebNow + 88 * (1 - f)) * 10) / 10, rebL = half5(rebProj + 3);
  team_picks.push(TP('Total Rebounds', `Under ${rebL}`, pct(Phi((rebL - rebProj) / (6 * Math.sqrt(Math.max(0.05, 1 - f))))), 'game', 'rebounds', { projection: rebProj }));
  const astNow = teamStat(A, 'ast'), astProj = Math.round((astNow + 29 * (1 - f)) * 10) / 10, astL = half5(astProj - 2);
  team_picks.push(TP(`${KA} Assists`, `Over ${astL}`, pct(Phi((astProj - astL) / (3.5 * Math.sqrt(Math.max(0.05, 1 - f))))), KA, 'assists', { projection: astProj }));
  
  const period_points = [0, 1, 2, 3].map(i => ({ period: 'Q' + (i + 1), away: Math.round(qp[i][0] * 10) / 10, home: Math.round(qp[i][1] * 10) / 10 }));
  const reading = { summary: `${fav} ${live ? 'should hold on' : 'are the pick'} (${KA} ${pa} - ${KH} ${ph}).`, winner: { team: winA >= 0.5 ? KA : KH, win_probability: pct(Math.max(winA, 1 - winA)), projected_score: `${KA} ${Math.round(pa)} - ${KH} ${Math.round(ph)}` }, projected_points: { away: pa, home: ph }, player_projections: projRows,
    poll_picks: [], period_points, team_stats: [{ team: KA, stat: 'threes', value: Math.round(thrProj / 2 * 10) / 10, low: 8, high: 18 }, { team: KH, stat: 'threes', value: Math.round(thrProj / 2 * 10) / 10, low: 8, high: 19 }, { team: KA, stat: 'rebounds', value: rebProj / 2, low: 36, high: 52 }, { team: KH, stat: 'rebounds', value: rebProj / 2, low: 36, high: 52 }],
    market_reads: [{ market: 'overtime', team: 'game', probability: Math.round(100 * Math.max(0.02, 0.06 * (1 - f))), basis: 'b' }, { market: `${KA} to lead after the 3rd quarter`, team: KA, probability: Math.round(100 * winA), basis: 'b' }], key_factors: ['k'], risks: ['r'] };
  const picks = { team_picks, player_props: props };
  // Real's lines (numbers only) — the lines the stand-in picks use
  const markets = { groups: [], markets: [
    { id: 1, displayName: 'Spread', marketType: 'SPREAD', outcomes: [{ label: 'San Antonio Spurs', formattedLine: (fav === KA ? '-' : '+') + spLine }, { label: 'Boston Celtics', formattedLine: (fav === KH ? '-' : '+') + spLine }] },
    { id: 2, displayName: 'Total Points', marketType: 'TOTAL', outcomes: [{ label: 'Over', formattedLine: String(totLine) }, { label: 'Under', formattedLine: String(totLine) }] },
    ...props.map((p, i) => ({ id: 100 + i, displayName: `${p.player} ${p.market}`, marketType: 'PLAYER', outcomes: [{ label: 'Over', formattedLine: p.line }, { label: 'Under', formattedLine: p.line }] })),
  ] };
  const grade = { picks: [], projections: [], misses: [], reads: [], summary: 'Stand-in review.', playbook: [] };
  return { idx, feed, stats, polls, G, markets, reading, picks, grade, teamGet, pastBox, pastFeed, playerLog, live, fin, pa, ph, tot, f };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
let S = null, cur = null;
const START = process.argv[2] || 's07';
const snaps = () => fs.readdirSync(HERE).filter(d => /^s\d\d$/.test(d) && fs.existsSync(path.join(HERE, d, 'index.json'))).sort();
let store = {}; const SF = path.join(HERE, 'store2.json'); if (fs.existsSync(SF)) store = JSON.parse(fs.readFileSync(SF, 'utf8'));
if (!store.settings) { const s0 = path.join(HERE, 'store_pre.json'); if (fs.existsSync(s0)) store = JSON.parse(fs.readFileSync(s0, 'utf8')); }
const log = s => fs.appendFileSync(path.join(HERE, 'h2.log'), `${new Date().toISOString().slice(11, 19)} ${s}\n`);
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'], executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 1000 });
  let errs = [], real = [], unknown = {}, aborted = [], claude = [];
  p.on('pageerror', e => errs.push(String(e.stack || e).split('\n').slice(0, 3).join(' | ')));
  await p.exposeFunction('__claudeBrief', (sys, msg) => { try { fs.writeFileSync(path.join(HERE, 'brief_' + String(claude.length).padStart(3, '0') + '_' + sys.slice(0, 12).replace(/\W/g, '') + '.txt'), sys + '\n\n=====USER=====\n' + msg); } catch {} });
  await p.exposeFunction('__claudeAns', sys => { claude.push(sys.slice(0, 30)); const o = /^You are a sharp/.test(sys) ? S.reading : /^You turn a finished/.test(sys) ? S.picks : /^You review your own/.test(sys) ? S.grade : { picks: [] }; return JSON.stringify(o); });
  await p.setRequestInterception(true);
  p.on('request', r => {
    const u = r.url();
    if (u.startsWith('https://www.realapp.com/')) return r.respond({ contentType: 'text/html', body: `<!doctype html><html><head><title>${S.idx.title}</title></head><body style="background:#000;color:#ddd"><h1>game</h1><script>const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/${GID}/sport/${SPORT}/feed?x=1',{headers:{'Content-Type':'application/json','real-request-token':'tok','real-auth-info':'auth'}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'Content-Type':'application/json','real-request-token':'tok','real-auth-info':'auth'}}),45000);</script></body></html>` });
    if (!u.startsWith('https://web.realapp.com/')) { if (!u.startsWith('data:') && !u.startsWith('blob:')) aborted.push(u.slice(0, 80)); return r.abort(); }
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS' };
    if (r.method() === 'OPTIONS') return r.respond({ status: 204, headers: cors, body: '' });
    const full = u.replace('https://web.realapp.com', ''), pth = full.split('?')[0]; real.push(r.method() + ' ' + full);
    let body = {}, m; const { G, stats, feed, polls, markets, teamGet, pastBox, pastFeed, playerLog } = S;
    if ((m = /^\/games\/(\d+)\/sport\/\w+\/(light|stats|players|posts|feed|momentum|plays|gamelineup|teamselect|shotchart|scorebook|situational-insight)$/.exec(pth))) {
      const id = +m[1], what = m[2], mine = id === GID;
      if (mine) { if (what === 'light') body = { game: G }; else if (what === 'stats') body = stats || {}; else if (what === 'players') body = { players: feed.players || [] }; else if (what === 'posts') body = { posts: feed.posts || [] }; else if (what === 'feed') body = /x=1/.test(full) ? { game: G } : feed; else if (what === 'plays') body = { plays: (feed.plays || []).slice(0, 15) }; else body = {}; }
      else { if (what === 'stats') body = pastBox(id) || {}; else if (what === 'feed') body = pastFeed(id) || {}; else body = {}; }
    } else if ((m = /^\/teams\/(\d+)\/sport\/\w+\/recentgames$/.exec(pth))) { const sf = teamGet(+m[1], /seasonfeed$/); body = { games: (sf?.games || []).filter(g => g.isClosed || g.status === 'final' || g.status === 'closed').slice(0, 12) }; }
    else if ((m = /^\/teams\/(\d+)\/sport\/\w+\/seasonfeed$/.exec(pth))) body = teamGet(+m[1], /seasonfeed$/) || {};
    else if ((m = /^\/teams\/(\d+)\/sport\/\w+\/schedule/.exec(pth))) body = teamGet(+m[1], /schedule$/) || {};
    else if ((m = /^\/teams\/(\d+)\/sport\/\w+$/.exec(pth))) body = teamGet(+m[1], new RegExp(`^/teams/\\d+/sport/${SPORT}$`)) || {};
    else if ((m = /^\/players\/(\d+)\/sport\/\w+\/seasonfeed$/.exec(pth))) body = playerLog(+m[1]) || { playerBoxScores: [] };
    else if ((m = /^\/polls\/(\d+)$/.exec(pth))) body = polls.find(x => x.poll && x.poll.id === +m[1]) || polls[0] || {};
    else if ((m = /^\/tags\/(\d+)\/sport\/\w+\/info$/.exec(pth))) body = { tag: { id: +m[1], label: 'Tag ' + m[1], hashTag: 'tag' + m[1] }, count: 100 };
    else if (/^\/odds\/markets$/.test(pth)) body = markets;
    else if (/^\/comments\//.test(pth)) body = { comments: [] };
    else unknown[pth.replace(/\d+/g, '#')] = (unknown[pth.replace(/\d+/g, '#')] || 0) + 1;
    return r.respond({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
  });
  await p.evaluateOnNewDocument(`window.__store=${JSON.stringify(store)};
    window.GM_getValue=(k,d)=>(k in window.__store?window.__store[k]:d); window.GM_setValue=(k,v)=>{window.__store[k]=v;};
    window.GM_deleteValue=(k)=>{delete window.__store[k]}; window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_notification=()=>{}; window.GM_info={script:{version:'1.63.3'}};
    window.GM_xmlhttpRequest=(o)=>{ if(!/^https:\\/\\/api\\.anthropic\\.com\\//.test(o.url||'')){ setTimeout(()=>o.onerror&&o.onerror({status:0,error:'offline in harness'}),50); return {abort(){}}; }
      let body={}; try{ body=JSON.parse(o.data);}catch(e){}
      const sys=String(Array.isArray(body.system)?body.system.map(x=>x.text||'').join(' '):body.system||'');
      try{ window.__claudeBrief(sys, JSON.stringify(body.messages||[]).slice(0,900000)); }catch(e){} let ab=false; window.__claudeAns(sys).then(txt=>setTimeout(()=>{ if(!ab) o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:90000,output_tokens:6000},content:[{type:'text',text:txt}]})}); },400)); return {abort(){ab=true; o.onabort&&o.onabort();}}; };`);
  await p.evaluateOnNewDocument(script);
  const panel = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return ''; return [...r.children].filter(e => e.tagName !== 'STYLE').map(e => e.innerText || '').join('\n'); });
  const busy = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return !!(r && (r.querySelector('.working') || /Working|Reading the game|Asking Claude|Reading both|Reading odds|left · ready|Reading \d+ games|Waiting for/.test(r.textContent || ''))); });
  const clickSel = sel => p.evaluate(sel => { const r = document.getElementById('real-predictor')?.shadowRoot; const b = r && r.querySelector(sel); if (b) { b.click(); return true; } return false; }, sel);
  const tabList = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.querySelectorAll('.tabs [data-tab]')].map(x => x.dataset.tab) : []; });
  const overflow = () => p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; if (!r) return []; const out = []; const wrap = r.querySelector('.wrap') || r.firstElementChild; const W = wrap && wrap.getBoundingClientRect();
    for (const el of r.querySelectorAll('*')) { const bb = el.getBoundingClientRect(); if (!bb.width || !W) continue; if (el.scrollWidth > el.clientWidth + 2 && /hidden|clip/.test(getComputedStyle(el).overflowX) && (el.innerText || '').trim() && !/\b(sw|tabs|chips|fl)\b/.test(el.className)) out.push(`clipped ${el.tagName}.${el.className}: ${(el.innerText || '').trim().slice(0, 80)}`); }
    return [...new Set(out)].slice(0, 30); });
  const toMain = async () => { for (let k = 0; k < 6; k++) { const n = (await tabList()).length; if (n) return true; await p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; const bs = r ? [...r.querySelectorAll('button')].filter(x => /^(Done|Back|Close)\b/.test((x.innerText || '').trim()) && x.offsetParent) : []; if (bs[0]) bs[0].click(); }); await sleep(1500); } log('could not get back to the tabs'); return false; };
  const dumpAll = async (dir, note) => {
    const views = {}; await toMain();
    const dump = async label => { for (const t of await tabList()) { await clickSel(`.tabs [data-tab="${t}"]`); await sleep(700); views[`${label}/${t}`] = await panel(); const o = await overflow(); if (o.length) views[`${label}/${t}#overflow`] = o.join('\n'); } };
    const hasLm = await p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...r.querySelectorAll('[data-lm]')].map(x => x.dataset.lm) : []; });
    if (hasLm.includes('pre')) { await clickSel('[data-lm="pre"]'); await sleep(800); await dump('PRE'); }
    const slots = await p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; return r ? [...new Set([...r.querySelectorAll('[data-which]')].map(x => x.dataset.which))] : []; });
    if (hasLm.length && slots.length > 1) { await clickSel('[data-act="slotsTog"]'); await sleep(500); for (const s of slots) { if (s === 'pre') continue; if (await clickSel(`[data-lm="slot"][data-which="${s}"]`)) { await sleep(700); for (const t of ['team', 'props', 'players']) { await clickSel(`.tabs [data-tab="${t}"]`); await sleep(600); views[`SLOT-${s}/${t}`] = await panel(); } } } }
    if (hasLm.includes('live')) { await clickSel('[data-lm="live"]'); await sleep(800); await dump('LIVE'); }
    if (!hasLm.length) await dump('MAIN');
    await clickSel('.tabs [data-tab="team"]'); await sleep(500);
    await clickSel('[data-act="record"]'); await sleep(1200); views.RECORD = await panel();
    await p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; const bt = r && [...r.querySelectorAll('button')].find(x => /^(Done|Back)/.test((x.innerText || '').trim())); if (bt) bt.click(); }); await sleep(800);
    await toMain(); await clickSel('[data-act="diag"]'); await sleep(1200); views.DIAG = await panel();
    await p.evaluate(() => { const r = document.getElementById('real-predictor')?.shadowRoot; const bt = r && [...r.querySelectorAll('button')].find(x => /^(Done|Back)/.test((x.innerText || '').trim())); if (bt) bt.click(); }); await sleep(500);
    await toMain(); if (hasLm.includes('live')) { await clickSel('[data-lm="live"]'); await sleep(500); }
    await clickSel('.tabs [data-tab="team"]');
    await p.screenshot({ path: path.join(dir, 'shot2.png') });
    const out = await p.evaluate(() => window.__store); fs.writeFileSync(SF, JSON.stringify(out));
    fs.writeFileSync(path.join(dir, 'preds2.json'), JSON.stringify(Object.fromEntries(Object.entries(out).filter(([k]) => /^pred:/.test(k))), null, 1));
    fs.writeFileSync(path.join(dir, 'diag2.json'), JSON.stringify(out.diag || {}, null, 1));
    const G = S.G, txt = Object.entries(views).map(([k, v]) => `\n==================== ${k} ====================\n${v}`).join('\n');
    fs.writeFileSync(path.join(dir, 'panel2.txt'), `GAME ${G.status} P${G.period} ${G.periodName} ${G.timeRemainingMinutes}:${G.timeRemainingSeconds} ${KA} ${G.awayTeamScore}-${G.homeTeamScore} ${KH} · captured ${S.idx.idx.slice(-1)[0]?.at} · dumped ${new Date().toISOString()} ${note}\nstand-in proj ${KA} ${S.pa} ${KH} ${S.ph} tot ${S.tot} f ${S.f.toFixed(3)}\nclaude calls so far: ${claude.join(' | ')}\nerrors: ${errs.join(' || ')}\nnonGET: ${real.filter(x => !/^GET /.test(x)).join(', ')}\naborted: ${[...new Set(aborted)].join(', ')}\nunknown: ${JSON.stringify(unknown)}\n` + txt);
    const odd = txt.match(/.{0,60}(undefined|NaN|\[object Object\]|Infinity|\bnull\b).{0,40}/g) || [];
    log(`${dir}: ${G.status} ${G.periodName} ${G.timeRemainingMinutes}:${G.timeRemainingSeconds} ${G.awayTeamScore}-${G.homeTeamScore} · views ${Object.keys(views).length} · claude ${claude.length} · errors ${errs.length} · odd ${odd.length} ${odd.slice(0, 3).join(' ;; ')}`);
  };
  const all0 = snaps(); let i0 = all0.indexOf(START); if (i0 < 0) i0 = 0;
  S = build(path.join(HERE, all0[i0])); cur = all0[i0];
  await p.goto(PAGE);
  await sleep(20000); const t0 = Date.now(); while (Date.now() - t0 < 300000 && await busy()) await sleep(2000);
  await sleep(40000); await dumpAll(path.join(HERE, cur), 'first');
  let done = 0;
  for (;;) {
    const list = snaps(), nx = list.find(d => d > cur);
    if (!nx) { if (fs.existsSync(path.join(HERE, 'stop2'))) break; await sleep(10000); continue; }
    cur = nx; S = build(path.join(HERE, cur)); log(`now serving ${cur}`);
    if (fs.existsSync(path.join(HERE, 'read2'))) { fs.unlinkSync(path.join(HERE, 'read2')); await sleep(5000); await clickSel('[data-lm="live"]'); await sleep(500); const ok = await clickSel('[data-act="refresh"]'); log(`refresh pressed: ${ok}`); await sleep(5000); }
    await sleep(15000); const t1 = Date.now(); while (Date.now() - t1 < 300000 && await busy()) await sleep(2000);
    await sleep(70000); // a live check or two on the new state
    await dumpAll(path.join(HERE, cur), '');
    if (S.fin) { done++; if (done >= 2) { await sleep(120000); await dumpAll(path.join(HERE, cur), 'final+2min'); break; } }
  }
  await b.close();
})().catch(e => { log('HARNESS2 CRASH ' + (e && e.stack || e)); process.exit(1); });
