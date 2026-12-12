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
  
  // ---- the game now (NHL: three 20-minute periods, 5-minute OT, shoot-out)
  const live = G.status === 'inprogress' || (G.status !== 'scheduled' && !G.isClosed && G.awayTeamScore != null);
  const fin = !!G.isClosed || /final|closed|complete/i.test(G.status || '');
  const per = +G.period || 1, mins = +G.timeRemainingMinutes || 0, secs = +G.timeRemainingSeconds || 0;
  const pmin = per <= 3 ? 20 : 5;
  const el0 = per <= 3 ? (per - 1) * 20 + (20 - mins - secs / 60) : per === 4 ? 60 + (5 - mins - secs / 60) : 65;
  const elapsed = !live && !fin ? 0 : fin ? 60 : Math.max(0, Math.min(65, el0));
  const f = Math.min(1, elapsed / 60), a0 = +G.awayTeamScore || 0, h0 = +G.homeTeamScore || 0;
  const PRE = String(E.PRE || '2.9,3.0').split(',').map(Number);
  const rate = [PRE[0] / 60, PRE[1] / 60];
  const restRate = (s, i) => { const p = elapsed > 8 ? s / elapsed : null; const w = Math.min(0.3, elapsed / 80); return p == null ? rate[i] : (1 - w) * rate[i] + w * p; };
  const leftReg = Math.max(0, 60 - Math.min(60, elapsed));
  const lA = restRate(a0, 0) * leftReg, lH = restRate(h0, 1) * leftReg;
  const pa = Math.round((a0 + lA) * 100) / 100, ph = Math.round((h0 + lH) * 100) / 100;
  const tot = Math.round((pa + ph) * 100) / 100, mar = pa - ph;
  const fact = n => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
  const pois = (k, l) => Math.exp(-l) * Math.pow(l, k) / fact(k);
  let pAw = 0, pT = 0, pHw = 0; const tdist = {}; const mdist = {};
  for (let x = 0; x < 14; x++) for (let y = 0; y < 14; y++) { const pr = pois(x, lA) * pois(y, lH); const A2 = a0 + x, H2 = h0 + y; if (A2 > H2) pAw += pr; else if (A2 < H2) pHw += pr; else pT += pr; tdist[A2 + H2] = (tdist[A2 + H2] || 0) + pr; mdist[A2 - H2] = (mdist[A2 - H2] || 0) + pr; }
  const inOT = live && per >= 4;
  const winA = inOT ? 0.5 : pAw + 0.5 * pT;
  const pct = p => Math.max(3, Math.min(97, Math.round(p * 100)));
  const half5 = v => Math.round(v - 0.5) + 0.5;
  const pOver = L => Object.entries(tdist).reduce((s, [k, v]) => s + (+k > L ? v : 0), 0) + (inOT ? 0 : 0);
  const pMar = (fn) => Object.entries(mdist).reduce((s, [k, v]) => s + (fn(+k) ? v : 0), 0);
  const periods = (stats?.gameBoxScore?.periods || []);
  const perPts = periods.map(p => ({ label: p.label, a: p.awayTeamScore, h: p.homeTeamScore }));
  const q = i => perPts[i] && perPts[i].a != null ? perPts[i] : null;
  const partProj = i => { const done = q(i); const pre = [PRE[0] / 3, PRE[1] / 3]; if (done && (per > i + 1 || fin)) return [done.a, done.h];
    if (per === i + 1 && live) { const fr = (20 - mins - secs / 60) / 20; return [(done?.a || 0) + pre[0] * (1 - fr), (done?.h || 0) + pre[1] * (1 - fr)]; } return pre; };
  const qp = [0, 1, 2].map(partProj);
  const box = stats?.playerBoxScores || [];
  const statOf = (pid, labs) => { const b = box.find(x => x.playerId === pid); if (!b) return 0; for (const lab of labs) { const v = (b.statValues || []).find(s => String(s.label).toLowerCase() === lab); if (v) { const m = /^(\d+)/.exec(String(v.value)); return m ? +m[1] : (+v.value || 0); } } return 0; };
  const teamStat = (tid, lab) => { const t = (stats?.gameBoxScore?.teamBoxScores || []).find(x => x.teamId === tid); const v = t && (t.statValues || []).find(s => String(s.label).toLowerCase() === lab); if (!v) return 0; const m = /^(\d+)/.exec(String(v.value)); return m ? +m[1] : (+v.value || 0); };
  // ---- props
  const PL = (feed.players || []).filter(p => p.injuryStatus !== 'Out' && p.details && p.details[0]);
  const want = ['Miller', 'Zibanejad', 'Lafrenière', 'Fox', 'Raymond', 'Finnie', 'DeBrincat', 'Seider'];
  const skaters = want.map(n => PL.find(p => p.lastName === n)).filter(Boolean);
  const goalies = PL.filter(p => p.position === 'G' && /Confirmed/.test(JSON.stringify(p.details)));
  const props = [], projRows = [];
  const sogAvg = { Miller: 2.4, Zibanejad: 2.6, 'Lafrenière': 2.3, Fox: 1.9, Raymond: 2.5, Finnie: 2.0, DeBrincat: 3.0, Seider: 1.8 };
  let ix = 0;
  const propPick = (nm, market, now, avRest, line, stdK) => { const proj = Math.round((now + avRest) * 100) / 100; const L = live ? Math.max(now + 0.5, line) : line;
    const lam = Math.max(0.01, avRest); let pO = 0; for (let k = 0; k < 40; k++) if (now + k > L) pO += pois(k, lam); const over = pO >= 0.5;
    const altL = over ? Math.max(0.5, L - 1) : L + 1; let pA = 0; for (let k = 0; k < 40; k++) if (over ? now + k > altL : now + k < altL) pA += pois(k, lam);
    props.push({ player: nm, market, line: String(L), pick: over ? 'over' : 'under', projection: proj, confidence: Math.max(52, pct(over ? pO : 1 - pO)), hit_rate: '6/10', alt_line: `${over ? 'Over' : 'Under'} ${altL}`, alt_confidence: pct(pA), alt_hit_rate: '8/10', range_low: now, range_high: Math.ceil(proj + 2 * Math.sqrt(lam) + 0.5), reason: 'r', against: 'a', still_open: true, rechecked: false }); return proj; };
  for (const p of skaters) {
    const nm = `${p.firstName} ${p.lastName}`, gp = 30, row = { player: nm, team: p.teamId === A ? KA : KH, stats: [{ stat: 'TOI', value: 19 }] };
    const m = /(\d+) pts, (\d+) goal, (\d+) ast/.exec(p.details[0].text); const pts = m ? +m[1] / gp : 0.6, gl = m ? +m[2] / gp : 0.25, as = m ? +m[3] / gp : 0.4;
    const sog = sogAvg[p.lastName] || 2;
    const nowS = statOf(p.id, ['sog', 's']), nowG = statOf(p.id, ['g', 'goal', 'goals']), nowA = statOf(p.id, ['a', 'ast']), nowP = statOf(p.id, ['pts', 'p']);
    ix++;
    const pS = propPick(nm, 'Shots on Goal', nowS, sog * (1 - f), ix % 2 ? 2.5 : 1.5);
    const pP = propPick(nm, 'Points', nowP, pts * (1 - f), 0.5);
    if (ix <= 4) propPick(nm, 'Goals', nowG, gl * (1 - f), 0.5);
    row.stats.push({ stat: 'SOG', value: pS }, { stat: 'G', value: Math.round((nowG + gl * (1 - f)) * 100) / 100 }, { stat: 'A', value: Math.round((nowA + as * (1 - f)) * 100) / 100 }, { stat: 'PTS', value: pP });
    projRows.push(row);
  }
  for (const p of goalies) { const nm = `${p.firstName} ${p.lastName}`; const opp = p.teamId === A ? H : A; const now = statOf(p.id, ['sv', 'saves', 'save']);
    const proj = Math.round((now + 26 * (1 - f)) * 10) / 10; const L = live ? half5(proj) + 1 : 25.5; const sd = 5.5 * Math.sqrt(Math.max(0.03, 1 - f));
    const Phi = z => 1 / (1 + Math.exp(-1.702 * z)); const pO = Phi((proj - L) / sd), over = pO >= 0.5;
    props.push({ player: nm, market: 'Saves', line: String(L), pick: over ? 'over' : 'under', projection: proj, confidence: Math.max(52, pct(over ? pO : 1 - pO)), hit_rate: '6/10', alt_line: over ? `Over ${L - 4}` : `Under ${L + 4}`, alt_confidence: pct(Phi((over ? proj - (L - 4) : L + 4 - proj) / sd)), alt_hit_rate: '8/10', range_low: Math.max(now, Math.floor(proj - 1.6 * sd)), range_high: Math.ceil(proj + 1.6 * sd), reason: 'r', against: 'a', still_open: true, rechecked: false });
    projRows.push({ player: nm, team: p.teamId === A ? KA : KH, stats: [{ stat: 'SV', value: proj }, { stat: 'GA', value: p.teamId === A ? ph : pa }] }); }
  // ---- team picks
  const fav = winA >= 0.5 ? KA : KH, dog = fav === KA ? KH : KA, favSign = fav === KA ? 1 : -1;
  const pFav = Math.max(winA, 1 - winA);
  const pPL = inOT ? 0 : pMar(k => favSign * k >= 2);
  const pPLp = inOT ? 1 : pMar(k => favSign * k >= -1);
  const totLine = live ? half5(tot) + (Math.round(tot * 2) % 2 ? 1 : -1) : 5.5;
  const pOv = pOver(totLine), ovT = pOv >= 0.5;
  const altTot = ovT ? totLine - 1 : totLine + 1, pAltT = ovT ? pOver(altTot) : 1 - pOver(altTot);
  const TP = (market, pick, confidence, team, counts = 'score', more = {}) => ({ market, pick, team, counts, confidence, projection: tot, alt_pick: '', alt_confidence: 0, reason: 'r', against: 'a', still_open: true, rechecked: false, ...more });
  const team_picks = [
    TP('Moneyline', fav, pct(pFav), fav, 'score', { projection: Math.abs(mar) }),
    TP('Puck Line', `${fav} -1.5`, pct(pPL), fav, 'score', { projection: Math.abs(mar), alt_pick: `${fav} +1.5`, alt_confidence: pct(pPLp) }),
    TP('Total Goals', `${ovT ? 'Over' : 'Under'} ${totLine}`, pct(ovT ? pOv : 1 - pOv), 'game', 'score', { alt_pick: `${ovT ? 'Over' : 'Under'} ${altTot}`, alt_confidence: pct(pAltT) }),
    TP(`${KA} Total Goals`, `Over ${half5(pa - 1)}`, pct(1 - Object.entries({}).length * 0 - (() => { let s = 0; for (let k = 0; k < 14; k++) if (a0 + k <= half5(pa - 1)) s += pois(k, lA); return s; })()), KA, 'score', { projection: pa }),
    TP(`${KH} Total Goals`, `Under ${half5(ph + 1)}`, pct((() => { let s = 0; for (let k = 0; k < 14; k++) if (h0 + k < half5(ph + 1)) s += pois(k, lH); return s; })()), KH, 'score', { projection: ph }),
  ];
  const ordP = ['1st', '2nd', '3rd'];
  for (const i of [0, 1, 2]) { if (per > i + 1 || fin || per >= 4) continue; const t = qp[i][0] + qp[i][1], L = 1.5; const done = q(i); const now = done ? (done.a || 0) + (done.h || 0) : 0; const lam = Math.max(0.01, t - now);
    let pU = 0; for (let k = 0; k < 10; k++) if (now + k < L) pU += pois(k, lam);
    team_picks.push(TP(`${ordP[i]} Period Total Goals`, `${pU >= 0.5 ? 'Under' : 'Over'} ${L}`, pct(Math.max(pU, 1 - pU)), 'game', 'score', { projection: t }));
    const m3 = qp[i][0] - qp[i][1]; const draw = Math.abs(m3) < 0.25 && now === 0;
    team_picks.push(TP(`${ordP[i]} Period 3-Way Result`, draw ? 'Draw' : (m3 >= 0 ? KA : KH), draw ? 38 : 45, draw ? 'game' : (m3 >= 0 ? KA : KH), 'score', { projection: Math.abs(m3) })); }
  if (!inOT && !fin) { const pick3 = pT > Math.max(pAw, pHw) ? 'Draw' : pAw > pHw ? KA : KH; team_picks.push(TP('Regulation Time Result (3-Way)', pick3, pct(Math.max(pAw, pHw, pT)), pick3 === 'Draw' ? 'game' : pick3, 'score', { projection: Math.abs(mar) })); }
  { let pB = (a0 > 0 ? 1 : 1 - Math.exp(-lA)) * (h0 > 0 ? 1 : 1 - Math.exp(-lH)); team_picks.push(TP('Both Teams to Score', 'Yes', pct(pB), 'game', 'score')); }
  if (!fin) team_picks.push(TP('Game Goes to Overtime', inOT ? 'Yes' : 'No', inOT ? 97 : pct(1 - pT), 'game', 'score'));
  if (elapsed < 10) team_picks.push(TP('Goal in the First 10 Minutes', 'Yes', pct(1 - Math.exp(-(rate[0] + rate[1]) * (10 - elapsed))), 'game', 'score'));
  team_picks.push(TP(`${KH} Power Play Goals`, 'Over 0.5', 58, KH, 'other', { projection: 0.7 }));
  const sogNow = teamStat(A, 'sog') + teamStat(H, 'sog'); const sogProj = Math.round((sogNow + 57 * (1 - f)) * 10) / 10, sogL = half5(sogProj - 3);
  team_picks.push(TP('Total Shots on Goal', `Over ${sogL}`, pct(1 / (1 + Math.exp(-1.702 * (sogProj - sogL) / (7 * Math.sqrt(Math.max(0.05, 1 - f)))))), 'game', 'shots on goal', { projection: sogProj }));
  const hitNow = teamStat(A, 'hits') + teamStat(H, 'hits'); const hitProj = Math.round((hitNow + 44 * (1 - f)) * 10) / 10, hitL = half5(hitProj + 4);
  team_picks.push(TP('Total Hits', `Under ${hitL}`, pct(1 / (1 + Math.exp(-1.702 * (hitL - hitProj) / (8 * Math.sqrt(Math.max(0.05, 1 - f)))))), 'game', 'hits', { projection: hitProj }));
  if (!fin) { team_picks.push(TP(`${fav} Winning Margin Exactly 1 Goal`, 'No', pct(1 - pMar(k => favSign * k === 1) - (favSign > 0 ? 0 : 0)), fav, 'score', { projection: Math.abs(mar) }));
    team_picks.push(TP(`${fav} to Win & ${ovT ? 'Over' : 'Under'} ${totLine} Goals`, 'Yes', pct(pFav * (ovT ? pOv : 1 - pOv)), fav, 'score', { projection: tot })); }
  if (live && !fin) team_picks.push(TP(`${dog} to Win`, 'No', pct(pFav), dog, 'score', { projection: Math.abs(mar) }));
  const period_points = [0, 1, 2].map(i => ({ period: 'P' + (i + 1), away: Math.round(qp[i][0] * 100) / 100, home: Math.round(qp[i][1] * 100) / 100 }));
  const reading = { summary: `${fav} ${live ? 'should hold on' : 'are the pick'} (${KA} ${pa} - ${KH} ${ph}).`, winner: { team: fav, win_probability: pct(pFav), projected_score: `${KA} ${Math.round(pa)} - ${KH} ${Math.round(ph)}` }, projected_points: { away: pa, home: ph }, player_projections: projRows,
    poll_picks: [], period_points, team_stats: [{ team: KA, stat: 'shots on goal', value: Math.round(sogProj / 2 * 10) / 10, low: 20, high: 36 }, { team: KH, stat: 'shots on goal', value: Math.round(sogProj / 2 * 10) / 10, low: 20, high: 36 }, { team: KA, stat: 'hits', value: hitProj / 2, low: 14, high: 32 }, { team: KH, stat: 'hits', value: hitProj / 2, low: 14, high: 32 }],
    market_reads: [{ market: 'overtime', team: 'game', probability: Math.round(100 * (inOT ? 1 : pT)), basis: 'b' }, { market: 'both teams to score', team: 'game', probability: 80, basis: 'b' }, { market: `${KH} power-play goal`, team: KH, probability: 55, basis: 'b' }], key_factors: ['k'], risks: ['r'] };
  const picks = { team_picks, player_props: props };
  const markets = { groups: [], markets: [
    { id: 1, displayName: 'Puck Line', marketType: 'SPREAD', outcomes: [{ label: 'Rangers', formattedLine: (fav === KA ? '-' : '+') + 1.5 }, { label: 'Red Wings', formattedLine: (fav === KH ? '-' : '+') + 1.5 }] },
    { id: 2, displayName: 'Total Goals', marketType: 'TOTAL', outcomes: [{ label: 'Over', formattedLine: String(totLine) }, { label: 'Under', formattedLine: String(totLine) }] },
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
    window.GM_deleteValue=(k)=>{delete window.__store[k]}; window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.GM_setClipboard=()=>{}; window.GM_notification=()=>{}; window.GM_info={script:{version:'1.63.1'}};
    window.GM_xmlhttpRequest=(o)=>{ if(!/^https:\\/\\/api\\.anthropic\\.com\\//.test(o.url||'')){ setTimeout(()=>o.onerror&&o.onerror({status:0,error:'offline in harness'}),50); return {abort(){}}; }
      let body={}; try{ body=JSON.parse(o.data);}catch(e){}
      const sys=String(Array.isArray(body.system)?body.system.map(x=>x.text||'').join(' '):body.system||'');
      let ab=false; window.__claudeAns(sys).then(txt=>setTimeout(()=>{ if(!ab) o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:90000,output_tokens:6000},content:[{type:'text',text:txt}]})}); },400)); return {abort(){ab=true; o.onabort&&o.onabort();}}; };`);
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
