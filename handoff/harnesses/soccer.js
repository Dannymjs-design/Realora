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
const script = fs.readFileSync(process.env.SCRIPT || '/home/user/Realora/real-predictor.user.js', 'utf8')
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
  const teamGet = (t, re) => { const d = teamDir[t]; if (!d) return null; const i = JSON.parse(fs.readFileSync(path.join(d, 'index.json'), 'utf8')); const e = i.idx.filter(x => re.test(x.u) && x.f).pop(); return e ? rd(d, e.f) : null; };
  const pastDir = path.join(HERE, 'past');
  const pastBox = id => { const f = path.join(pastDir, `${id}_stats.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
  const pastFeed = id => { const f = path.join(pastDir, `${id}_feed.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
  const playerLog = id => { const f = path.join(pastDir, `pl_${id}.json`); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null; };
  
  // ---- the game now (soccer: 90 minutes plus added time; Real's clock counts up — minutes played, 'seconds' in added time is the added minute)
  const st = String(G.status || '').toLowerCase(), pn = String(G.periodName || '');
  const fin = !!G.isClosed || /final|closed|complete/.test(st) || /^FT$/i.test(pn);
  const live = !fin && (/progress|half|live/.test(st) || (st && st !== 'scheduled' && G.awayTeamScore != null));
  const per = +G.period || 1, mm = +G.timeRemainingMinutes || 0;
  const ht = live && (/^(HT|half)/i.test(pn) || /half/.test(st));
  let el = 0; if (live) { el = per >= 2 && mm < 45 ? mm + 45 : mm; if (ht) el = 45; el = Math.min(per >= 2 ? 90 : 45, el); } if (fin) el = 90;
  const f = el / 90, fl = Math.max(0.02, 1 - f), a0 = live || fin ? +G.awayTeamScore || 0 : 0, h0 = live || fin ? +G.homeTeamScore || 0 : 0;
  const PRE = String(E.PRE || '1.15,1.75').split(',').map(Number); const lam = { a: PRE[0], h: PRE[1] };
  const tbs = stats?.gameBoxScore?.teamBoxScores || [];
  const num = v => { const m = /^(\d+(?:\.\d+)?)/.exec(String(v)); return m ? +m[1] : (+v || 0); };
  const tval = (tid, re) => { const t = tbs.find(x => x.teamId === tid); const v = t && (t.statValues || t.stats || []).find(s => re.test(String(s.label || s.key || ''))); return v ? num(v.value) : 0; };
  const TT = tid => ({ cor: tval(tid, /^cor/i), yellow: tval(tid, /^yellow/i), red: tval(tid, /^red/i), sot: tval(tid, /^sot$/i), sh: tval(tid, /^chance$/i), tkl: tval(tid, /^tkl$/i) });
  const T = { a: TT(A), h: TT(H) };
  const periods = stats?.gameBoxScore?.periods || [];
  const h1r = periods.find(p => /^H1$|1st/i.test(p.label || ''));
  const inH2 = live && per >= 2 && !ht, past1 = inH2 || ht || fin;
  const ph1 = past1 && h1r && h1r.awayTeamScore != null ? { a: +h1r.awayTeamScore, h: +h1r.homeTeamScore } : (live ? { a: a0, h: h0 } : { a: 0, h: 0 });
  const box = stats?.playerBoxScores || [];
  const statOf = (pid, re) => { const b = box.find(x => x.playerId === pid); if (!b) return 0; const v = (b.statValues || b.stats || []).find(s => re.test(String(s.label || s.key || ''))); return v ? num(v.value) : 0; };
  const minsOf = pid => { const b = box.find(x => x.playerId === pid); return b ? +b.minutes || 0 : 0; };
  const fact = [1]; for (let i = 1; i < 60; i++) fact[i] = fact[i - 1] * i;
  const pois = (l, k) => k < 0 ? 0 : Math.exp(-l) * Math.pow(l, k) / fact[Math.min(59, k)];
  const cdf = (l, k) => { let s = 0; for (let i = 0; i <= k; i++) s += pois(l, i); return s; };
  const pOverL = (have, r, L) => 1 - cdf(r, Math.floor(L - have)); // P(have + X > L)
  const redA = Math.pow(0.68, T.a.red) * Math.pow(1.25, T.h.red), redH = Math.pow(0.68, T.h.red) * Math.pow(1.25, T.a.red);
  const ra = lam.a * fl * redA, rh = lam.h * fl * redH;
  // the rest of the first half and the second half, apart (so half markets agree with the whole)
  const left1 = past1 ? 0 : (45 - el) / 90, left2 = inH2 ? fl : 0.5;
  const r1a = lam.a * left1 * redA, r1h = lam.h * left1 * redH, r2a = lam.a * left2 * redA, r2h = lam.h * left2 * redH;
  const N = 10, J = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) for (let l = 0; l < N; l++) { const p = pois(r1a, i) * pois(r1h, j) * pois(r2a, k) * pois(r2h, l); if (p < 1e-9) continue;
    const h1a = ph1.a + i, h1h = ph1.h + j, A_ = a0 + i + k, H_ = h0 + j + l; J.push({ p, A: A_, H: H_, h1a, h1h, h2a: A_ - h1a, h2h: H_ - h1h }); }
  const P = fn => J.reduce((s, o) => s + (fn(o) ? o.p : 0), 0);
  const pa = P(o => o.A > o.H), ph = P(o => o.H > o.A), pd = P(o => o.A === o.H);
  const pc = x => Math.max(1, Math.min(99, Math.round(x * 100)));
  const K = { a: KA, h: KH };
  const tp = (market, pick, conf, team, counts, projection, extra = {}) => ({ market, pick, confidence: pc(conf), team, counts, projection: +(+projection).toFixed(2), alt_pick: '', alt_confidence: 0, reason: 'model', against: 'a goal', still_open: true, rechecked: false, ...extra });
  const yn = (market, p, team, counts = 'score', proj = 0) => tp(market, p >= 0.5 ? 'Yes' : 'No', Math.max(p, 1 - p), team, counts, proj);
  const team_picks = [];
  const totNow = a0 + h0, totProj = a0 + h0 + ra + rh;
  if (!fin) {
    const best3 = [[K.a, pa], [K.h, ph], ['Draw', pd]].sort((x, y) => y[1] - x[1])[0];
    team_picks.push(tp('Moneyline (3-way)', best3[0], best3[1], best3[0] === 'Draw' ? 'game' : best3[0], 'score', a0 + ra - h0 - rh));
    const dc = [[`${K.a} or Draw`, pa + pd, K.a], [`${K.h} or Draw`, ph + pd, K.h], [`${K.a} or ${K.h}`, pa + ph, 'game']].sort((x, y) => y[1] - x[1]);
    team_picks.push(tp('Double Chance', dc[0][0], dc[0][1], dc[0][2], 'score', 0));
    const dnbA = pa / Math.max(1e-9, pa + ph); team_picks.push(tp('Draw No Bet', dnbA >= 0.5 ? K.a : K.h, Math.max(dnbA, 1 - dnbA), dnbA >= 0.5 ? K.a : K.h, 'score', 0));
    team_picks.push(yn('Game to Draw', pd, 'game'));
    team_picks.push(yn('Both Teams To Score', P(o => o.A > 0 && o.H > 0), 'game', 'score', totProj));
    const L = Math.floor(totProj) + 0.5;
    { const po = P(o => o.A + o.H > L), over = po >= 0.5, alt = over ? L - 1 : L + 1, pa2 = over ? P(o => o.A + o.H > alt) : P(o => o.A + o.H < alt);
      team_picks.push(tp('Total Goals', `${over ? 'Over' : 'Under'} ${L}`, over ? po : 1 - po, 'game', 'score', totProj, alt > totNow ? { alt_pick: `${over ? 'Over' : 'Under'} ${alt}`, alt_confidence: pc(pa2) } : {})); }
    { const L2 = Math.max(totNow + 0.5, 2.5); team_picks.push(yn(`Over ${L2} Total Goals`, P(o => o.A + o.H > L2), 'game', 'score', totProj)); }
    for (const s of ['a', 'h']) { const have = s === 'a' ? a0 : h0, r = s === 'a' ? ra : rh, l = Math.floor(have + r) + 0.5; const po = pOverL(have, r, l); const over = po >= 0.5;
      team_picks.push(tp(`${K[s]} Total Goals`, `${over ? 'Over' : 'Under'} ${l}`, over ? po : 1 - po, K[s], 'score', have + r)); }
    if (!past1) {
      const g1 = ph1.a + ph1.h, r1 = r1a + r1h, l1 = g1 + 0.5 + (r1 > 1.2 ? 1 : 0), po = P(o => o.h1a + o.h1h > l1), over = po >= 0.5;
      team_picks.push(tp('1st Half Total Goals', `${over ? 'Over' : 'Under'} ${l1}`, over ? po : 1 - po, 'game', 'score', g1 + r1));
      const qa = P(o => o.h1a > o.h1h), qh = P(o => o.h1h > o.h1a), qd = 1 - qa - qh;
      const b = [[K.a, qa], [K.h, qh], ['Draw', qd]].sort((x, y) => y[1] - x[1])[0];
      team_picks.push(tp('1st Half Result', b[0], b[1], b[0] === 'Draw' ? 'game' : b[0], 'score', 0));
      team_picks.push(yn('1st Half Both Teams To Score', P(o => o.h1a > 0 && o.h1h > 0), 'game'));
    }
    { const g2 = inH2 ? (a0 + h0 - ph1.a - ph1.h) : 0, r2 = r2a + r2h, l2 = g2 + 0.5 + (r2 > 1.4 ? 1 : 0), po = P(o => o.h2a + o.h2h > l2), over = po >= 0.5;
      team_picks.push(tp('2nd Half Total Goals', `${over ? 'Over' : 'Under'} ${l2}`, over ? po : 1 - po, 'game', 'score', g2 + r2));
      const qa = P(o => o.h2a > o.h2h), qh = P(o => o.h2h > o.h2a), qd = 1 - qa - qh;
      const b = [[K.a, qa], [K.h, qh], ['Draw', qd]].sort((x, y) => y[1] - x[1])[0];
      team_picks.push(tp('2nd Half Result', b[0], b[1], b[0] === 'Draw' ? 'game' : b[0], 'score', 0)); }
    team_picks.push(yn('Goal in Both Halves', P(o => o.h1a + o.h1h > 0 && o.h2a + o.h2h > 0), 'game'));
    { const p2 = P(o => o.h2a + o.h2h > o.h1a + o.h1h), p1 = P(o => o.h1a + o.h1h > o.h2a + o.h2h), b = p2 >= p1 ? ['2nd Half', p2] : ['1st Half', p1];
      team_picks.push(tp('Highest Scoring Half', b[0], b[1], 'game', 'score', 0)); }
    { const opts = []; for (const s of ['a', 'h']) for (const l of [-1.5, -0.5, 0.5, 1.5, 2.5]) { const p = P(o => (s === 'a' ? o.A - o.H : o.H - o.A) + l > 0); opts.push([s, l, p]); }
      const ok = opts.filter(x => x[2] >= 0.6 && x[2] <= 0.85).sort((x, y) => y[2] - x[2]); const c = ok[0] || opts.sort((x, y) => Math.abs(x[2] - 0.72) - Math.abs(y[2] - 0.72))[0];
      team_picks.push(tp('Asian Handicap', `${K[c[0]]} ${c[1] > 0 ? '+' : ''}${c[1]}`, c[2], K[c[0]], 'score', c[0] === 'a' ? a0 + ra - h0 - rh : h0 + rh - a0 - ra)); }
    // first to score, a goal early, winner + total, both teams 2+, margin band, clean sheet
    if (totNow === 0) { const pn = Math.exp(-(ra + rh)), sa = (1 - pn) * ra / (ra + rh), sh = (1 - pn) * rh / (ra + rh); const b = sa >= sh ? [K.a, sa] : [K.h, sh];
      team_picks.push(tp('First Team to Score', b[0], b[1], b[0], 'score', 0)); }
    if (el < 15 && totNow === 0) { const r = (lam.a + lam.h) * (15 - el) / 90; team_picks.push(yn('Goal in First 15 Minutes', 1 - Math.exp(-r), 'game')); }
    { const fav = ph >= pa ? 'h' : 'a', L3 = Math.max(1.5, totNow + 0.5), p = P(o => (fav === 'h' ? o.H > o.A : o.A > o.H) && o.A + o.H > L3);
      team_picks.push(tp('Result & Total Goals', `${K[fav]} & Over ${L3}`, p, K[fav], 'score', totProj));
      team_picks.push(yn('Both Teams to Score 2+ Goals', P(o => o.A >= 2 && o.H >= 2), 'game'));
      team_picks.push(yn(`${K[fav]} Winning Margin 1-2 Goals`, P(o => { const m = fav === 'h' ? o.H - o.A : o.A - o.H; return m >= 1 && m <= 2; }), K[fav]));
      const dog = fav === 'h' ? 'a' : 'h'; team_picks.push(yn(`${K[fav]} Clean Sheet`, P(o => (dog === 'a' ? o.A : o.H) === 0), K[fav]));
      team_picks.push(yn(`${K[fav]} Win to Nil`, P(o => (fav === 'h' ? o.H > 0 && o.A === 0 : o.A > 0 && o.H === 0)), K[fav])); }
    const corNow = T.a.cor + T.h.cor, corR = 9.8 * fl, corL = Math.floor(corNow + corR) + 0.5, cPo = pOverL(corNow, corR, corL);
    team_picks.push(tp('Total Corners', `${cPo >= 0.5 ? 'Over' : 'Under'} ${corL}`, Math.max(cPo, 1 - cPo), 'game', 'corners', corNow + corR, { alt_pick: `${cPo >= 0.5 ? 'Over' : 'Under'} ${cPo >= 0.5 ? corL - 2 : corL + 2}`, alt_confidence: pc(cPo >= 0.5 ? pOverL(corNow, corR, corL - 2) : 1 - pOverL(corNow, corR, corL + 2)) }));
    { const hc = T.h.cor, r = 5.9 * fl, l = Math.floor(hc + r) + 0.5, po = pOverL(hc, r, l); team_picks.push(tp(`${K.h} Total Corners`, `${po >= 0.5 ? 'Over' : 'Under'} ${l}`, Math.max(po, 1 - po), K.h, 'corners', hc + r)); }
    const cdNow = T.a.yellow + T.h.yellow + T.a.red + T.h.red, cdR = 4.2 * fl, cdL = Math.floor(cdNow + cdR) + 0.5, cdPo = pOverL(cdNow, cdR, cdL);
    team_picks.push(tp('Total Cards', `${cdPo >= 0.5 ? 'Over' : 'Under'} ${cdL}`, Math.max(cdPo, 1 - cdPo), 'game', 'cards', cdNow + cdR));
    { const c = T.a.yellow + T.a.red, r = 2.3 * fl, l = Math.floor(c + r) + 0.5, po = pOverL(c, r, l); team_picks.push(tp(`${K.a} Total Cards`, `${po >= 0.5 ? 'Over' : 'Under'} ${l}`, Math.max(po, 1 - po), K.a, 'cards', c + r)); }
    for (const [s, rate] of [['a', 3.6], ['h', 5.6]]) { const n0 = T[s].sot, r = rate * fl, l = Math.floor(n0 + r) + 0.5, po = pOverL(n0, r, l);
      team_picks.push(tp(`${K[s]} Shots on Target`, `${po >= 0.5 ? 'Over' : 'Under'} ${l}`, Math.max(po, 1 - po), K[s], 'shots on target', n0 + r)); }
    { const n0 = T.a.sot + T.h.sot, r = 9.2 * fl, l = Math.floor(n0 + r) + 0.5 + 1, po = pOverL(n0, r, l); team_picks.push(tp('Total Shots on Target', `${po >= 0.5 ? 'Over' : 'Under'} ${l}`, Math.max(po, 1 - po), 'game', 'shots on target', n0 + r)); }
  }
  // props: attackers (shots, SOT, scorer), a defender (tackles, passes), the keeper (saves)
  const PLs = (feed.players || []).filter(p => p.injuryStatus !== 'Out');
  const inBox = id => box.some(x => x.playerId === id);
  const rk = p => (inBox(p.id) ? 0 : 1e6) + (p.primaryRanking || 9999);
  const pickPos = (tid, re, n) => PLs.filter(p => p.teamId === tid && re.test(p.position || '')).sort((x, y) => rk(x) - rk(y)).slice(0, n);
  const player_props = [], projRows = [];
  const prop = (nm, market, have, r, extra = {}) => { const l = Math.floor(have + r) + 0.5, po = pOverL(have, r, l), over = po >= 0.5;
    player_props.push({ player: nm, market, line: String(l), pick: over ? 'over' : 'under', projection: +(have + r).toFixed(2), confidence: pc(over ? po : 1 - po), hit_rate: '6/10', alt_line: '', alt_confidence: 0, alt_hit_rate: '', range_low: have, range_high: +(have + r * 2 + 1).toFixed(0), reason: 'model', against: 'a', still_open: true, rechecked: false, ...extra }); };
  for (const [s, tid] of [['a', A], ['h', H]]) {
    const fwd = pickPos(tid, /^[FM]/, 3).sort((x, y) => (/^F/.test(y.position) - /^F/.test(x.position))), def = pickPos(tid, /^D/, 1), gk = pickPos(tid, /^G/, 1);
    let first = true;
    for (const p of fwd) { const fw = /^F/.test(p.position), nm = `${p.firstName} ${p.lastName}`, sc = s === 'h' ? 1.2 : 0.85, rate = fw ? { sh: 2.6 * sc, sot: 1.0 * sc, goal: 0.38 * sc, pass: 22, tkl: 0.6 } : { sh: 1.4 * sc, sot: 0.5 * sc, goal: 0.14 * sc, pass: 48, tkl: 1.8 };
      const out = minsOf(p.id) > 0 && box.find(x => x.playerId === p.id && x.onCourtAt == null && false);
      const have = { sh: statOf(p.id, /^chance$/i), sot: statOf(p.id, /^sot$/i), goal: statOf(p.id, /^goal$/i), pass: statOf(p.id, /^pass$/i), tkl: statOf(p.id, /^tkl$/i) };
      if (!fin) { prop(nm, 'Shots', have.sh, rate.sh * fl); prop(nm, 'Shots on Target', have.sot, rate.sot * fl);
        if (fw) { const p1 = have.goal > 0 ? 1 : 1 - Math.exp(-rate.goal * fl); player_props.push({ player: nm, market: 'Anytime Goalscorer', line: '0.5', pick: p1 >= 0.5 ? 'over' : 'under', projection: +(have.goal + rate.goal * fl).toFixed(2), confidence: pc(Math.max(p1, 1 - p1)), hit_rate: '3/10', alt_line: '', alt_confidence: 0, alt_hit_rate: '', range_low: have.goal, range_high: have.goal + 1, reason: 'model', against: 'a', still_open: true, rechecked: false }); }
        if (first) { first = false; const need = 2, pp = pOverL(have.sot, rate.sot * fl, need - 0.5); player_props.push({ player: nm, market: '2+ Shots on Target', line: '1.5', pick: pp >= 0.5 ? 'over' : 'under', projection: +(have.sot + rate.sot * fl).toFixed(2), confidence: pc(Math.max(pp, 1 - pp)), hit_rate: '4/10', alt_line: '', alt_confidence: 0, alt_hit_rate: '', range_low: have.sot, range_high: have.sot + 3, reason: 'model', against: 'a', still_open: true, rechecked: false }); } }
      projRows.push({ player: nm, team: K[s], stats: [{ stat: 'MIN', value: 82 }, { stat: 'GOAL', value: +(have.goal + rate.goal * fl).toFixed(2), low: have.goal, high: have.goal + 1 }, { stat: 'CHANCE', value: +(have.sh + rate.sh * fl).toFixed(2), low: have.sh, high: +(have.sh + rate.sh * fl * 2 + 1).toFixed(0) }, { stat: 'SOT', value: +(have.sot + rate.sot * fl).toFixed(2), low: have.sot, high: +(have.sot + rate.sot * fl * 2 + 1).toFixed(0) }, { stat: 'PASS', value: +(have.pass + rate.pass * fl).toFixed(1), low: have.pass, high: +(have.pass + rate.pass * fl * 1.4 + 3).toFixed(0) }, { stat: 'TKL', value: +(have.tkl + rate.tkl * fl).toFixed(2), low: have.tkl, high: have.tkl + 4 }] });
    }
    for (const p of def) { const nm = `${p.firstName} ${p.lastName}`, have = { tkl: statOf(p.id, /^tkl$/i), pass: statOf(p.id, /^pass$/i) };
      if (!fin) { prop(nm, 'Tackles', have.tkl, 2.1 * fl); prop(nm, 'Passes', have.pass, 58 * fl); }
      projRows.push({ player: nm, team: K[s], stats: [{ stat: 'MIN', value: 90 }, { stat: 'TKL', value: +(have.tkl + 2.1 * fl).toFixed(2), low: have.tkl, high: have.tkl + 5 }, { stat: 'PASS', value: +(have.pass + 58 * fl).toFixed(1), low: have.pass, high: +(have.pass + 58 * fl * 1.3 + 4).toFixed(0) }] }); }
    for (const p of gk) { const nm = `${p.firstName} ${p.lastName}`, have = statOf(p.id, /^save$/i), oppSot = s === 'a' ? 5.6 : 3.6, r = oppSot * 0.7 * fl;
      if (!fin) prop(nm, 'Saves', have, r);
      projRows.push({ player: nm, team: K[s], stats: [{ stat: 'MIN', value: 90 }, { stat: 'SAVE', value: +(have + r).toFixed(2), low: have, high: +(have + r * 2 + 1).toFixed(0) }] }); }
  }
  const winner = pa >= ph ? K.a : K.h;
  const h1p = { a: +(ph1.a + r1a).toFixed(2), h: +(ph1.h + r1h).toFixed(2) };
  const reading = { summary: `Model reading at ${el}' ${a0}-${h0}.`, winner: { team: winner, win_probability: pc(Math.max(pa, ph)), projected_score: `${K.a} ${Math.round(a0 + ra)} - ${K.h} ${Math.round(h0 + rh)}` },
    projected_points: { away: +(a0 + ra).toFixed(2), home: +(h0 + rh).toFixed(2) },
    period_points: [{ period: 'H1', away: h1p.a, home: h1p.h }, { period: 'H2', away: +(a0 + ra - h1p.a).toFixed(2), home: +(h0 + rh - h1p.h).toFixed(2) }],
    team_stats: [{ team: K.a, stat: 'corners', value: +(T.a.cor + 3.9 * fl).toFixed(2), low: T.a.cor, high: T.a.cor + 7 }, { team: K.h, stat: 'corners', value: +(T.h.cor + 5.9 * fl).toFixed(2), low: T.h.cor, high: T.h.cor + 9 },
      { team: K.a, stat: 'shots on target', value: +(T.a.sot + 3.6 * fl).toFixed(2), low: T.a.sot, high: T.a.sot + 7 }, { team: K.h, stat: 'shots on target', value: +(T.h.sot + 5.6 * fl).toFixed(2), low: T.h.sot, high: T.h.sot + 9 },
      { team: K.a, stat: 'cards', value: +(T.a.yellow + T.a.red + 2.3 * fl).toFixed(2), low: T.a.yellow + T.a.red, high: T.a.yellow + T.a.red + 4 }, { team: K.h, stat: 'cards', value: +(T.h.yellow + T.h.red + 1.9 * fl).toFixed(2), low: T.h.yellow + T.h.red, high: T.h.yellow + T.h.red + 4 },
      { team: K.a, stat: 'shots', value: +(T.a.sh + 10 * fl).toFixed(1), low: T.a.sh, high: T.a.sh + 16 }, { team: K.h, stat: 'shots', value: +(T.h.sh + 16 * fl).toFixed(1), low: T.h.sh, high: T.h.sh + 24 }],
    market_reads: [{ market: 'Both teams to score', team: 'game', probability: pc(P(o => o.A > 0 && o.H > 0)), basis: 'model' }, { market: 'A red card shown', team: 'game', probability: T.a.red + T.h.red > 0 ? 99 : 9, basis: 'base rate' },
      { market: 'Draw at full time', team: 'game', probability: pc(pd), basis: 'model' }, { market: 'A goal in each half', team: 'game', probability: pc(P(o => o.h1a + o.h1h > 0 && o.h2a + o.h2h > 0)), basis: 'model' },
      { market: `${K.h} to score first`, team: K.h, probability: totNow ? 50 : pc((1 - Math.exp(-(ra + rh))) * rh / (ra + rh)), basis: 'model' }, { market: 'A penalty awarded', team: 'game', probability: 22, basis: 'base rate' },
      { market: `${K.h} clean sheet`, team: K.h, probability: pc(P(o => o.A === 0)), basis: 'model' }],
    player_projections: projRows, key_factors: ['model'], risks: ['a goal'], poll_picks: [] };
  const picks = { team_picks, player_props };
  const tot = +(totProj).toFixed(2), paF = +(a0 + ra).toFixed(2), phF = +(h0 + rh).toFixed(2);
  const tl = team_picks.find(t => t.market === 'Total Goals'), tlL = tl ? /[\d.]+/.exec(tl.pick)[0] : '2.5';
  const corP = team_picks.find(t => t.market === 'Total Corners'), corLn = corP ? /[\d.]+/.exec(corP.pick)[0] : '9.5';
  const markets = { groups: [], markets: [
    { id: 1, displayName: 'Total Goals', marketType: 'TOTAL', outcomes: [{ label: 'Over', formattedLine: tlL }, { label: 'Under', formattedLine: tlL }] },
    { id: 2, displayName: 'Total Corners', marketType: 'TOTAL', outcomes: [{ label: 'Over', formattedLine: corLn }, { label: 'Under', formattedLine: corLn }] },
    ...player_props.filter(p => !/Goalscorer|2\+/.test(p.market)).map((p, i) => ({ id: 100 + i, displayName: `${p.player} ${p.market}`, marketType: 'PLAYER', outcomes: [{ label: 'Over', formattedLine: p.line }, { label: 'Under', formattedLine: p.line }] })),
  ] };
  const grade = { picks: [], projections: [], misses: [], reads: [], summary: 'Stand-in review.', playbook: [] };
  return { idx, feed, stats, polls, G, markets, reading, picks, grade, teamGet, pastBox, pastFeed, playerLog, live, fin, pa: paF, ph: phF, tot, f };

}
if (E.BUILDONLY) { const o = build(path.join(HERE, E.BUILDONLY)); console.log(JSON.stringify({ tp: o.picks.team_picks.map(t => `${t.market} | ${t.pick} ${t.confidence} ${t.alt_pick} ${t.alt_confidence}`), pp: o.picks.player_props.map(t => `${t.player} ${t.market} ${t.pick} ${t.line} ${t.confidence}`), w: o.reading.winner, pp2: o.reading.period_points }, null, 1)); process.exit(0); }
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
  await p.exposeFunction('__claudeBrief', (sys, msg) => { try { fs.writeFileSync(path.join(HERE, 'briefs', 'brief_' + String(claude.length).padStart(3, '0') + '_' + cur + '_' + sys.slice(0, 12).replace(/\W/g, '') + '.txt'), sys + '\n\n=====USER=====\n' + msg); } catch {} });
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
    else if (/^\/teamstandings\/sport\/\w+/.test(pth)) { body = teamGet(H, /^\/teamstandings\/sport\/soccer\/conference\/EPL/) || teamGet(H, /^\/teamstandings\/sport\/soccer$/) || {}; }
    else if (/^\/comments\//.test(pth)) body = { comments: [] };
    else unknown[pth.replace(/\d+/g, '#')] = (unknown[pth.replace(/\d+/g, '#')] || 0) + 1;
    return r.respond({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(body) });
  });
  await p.evaluateOnNewDocument(`window.__store=(function(){ try { const x = sessionStorage.getItem('__st'); if (x) return JSON.parse(x); } catch(e){} return ${JSON.stringify(store)}; })();
    window.GM_getValue=(k,d)=>(k in window.__store?window.__store[k]:d); window.GM_setValue=(k,v)=>{window.__store[k]=v;};
    window.GM_deleteValue=(k)=>{delete window.__store[k]}; window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_notification=()=>{}; window.GM_info={script:{version:'1.63.4'}};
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
    if (fs.existsSync(path.join(HERE, 'reload2'))) { fs.unlinkSync(path.join(HERE, 'reload2')); await dumpAll(path.join(HERE, cur), 'before-reload'); fs.copyFileSync(path.join(HERE, cur, 'panel2.txt'), path.join(HERE, cur, 'panel_before_reload.txt')); await p.evaluate(() => sessionStorage.setItem('__st', JSON.stringify(window.__store))); await p.reload(); log('reloaded'); await sleep(20000); }
    if (fs.existsSync(path.join(HERE, 'read2'))) { fs.unlinkSync(path.join(HERE, 'read2')); await sleep(5000); await clickSel('[data-lm="live"]'); await sleep(500); const ok = await clickSel('[data-act="refresh"]'); log(`refresh pressed: ${ok}`); await sleep(5000); }
    await sleep(15000); const t1 = Date.now(); while (Date.now() - t1 < 300000 && await busy()) await sleep(2000);
    await sleep(70000); // a live check or two on the new state
    await dumpAll(path.join(HERE, cur), '');
    if (S.fin) { done++; if (done >= 2) { await sleep(120000); await dumpAll(path.join(HERE, cur), 'final+2min'); break; } }
  }
  await b.close();
})().catch(e => { log('HARNESS2 CRASH ' + (e && e.stack || e)); process.exit(1); });
