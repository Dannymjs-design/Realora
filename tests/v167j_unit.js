// tests/v167j_unit.js — 1.67.0 (j): UFC and golf on the panel (the user, Dec 17 2026: "have agents go through each sport and add features
// that benefit the user"). UFC — the fight's lines on Team picks (the script's distance line kept on the reading: the distance, each
// fighter inside it, a finish a round, the round lines, the expected time), the reading's own reads beside the script's, each fighter's
// finishes by round, the fight now (round r of R, a finish before the round ends, the distance from here) and how it ended against the
// reading's lines (✓ / ✗ by Real's result). Golf — where each golfer stands on his cards from Real's leaderboard (the place a top-N needs,
// the strokes a to-par line needs, the leader, his round against the field's), the cut line, the leaderboard's shape on Team picks, and two
// briefing sections 1.26 left: ROUND CONDITIONS and COURSE HISTORY. Every fixture is made up in Real's shapes (REAL-DATA.md, "UFC and
// golf"): neither sport was on Real tonight.
//   node tests/v167j_unit.js   (RP_FILE=<another copy> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const near = (a, b, e = 1e-6) => Number.isFinite(a) && Math.abs(a - b) < e;
const P0 = v => `${Math.round(100 * v)}%`;

const S = load(['cur', 'view', 'settings', 'ufcDistance', 'ufKeep', 'ufOver', 'ufReads', 'ufNow', 'ufEnd', 'ufJudge', 'ufCardHtml', 'ufStripHtml', 'ufByTxt',
  'gfRowsOf', 'gfRounds', 'gfParOf', 'gfCut', 'gfAt', 'gfStand', 'gfFind', 'gfCardHtml', 'gfHeadHtml', 'golfConditions', 'golfHistory', 'brief', 'READING_SYSTEM', 'predHtml', 'propRow', 'teamRow', 'tagBets'],
  { settings: { minConf: 60, learn: false, open: true } });

// ===================================================================== UFC fixtures (v126_ufcgolf_unit's fighters and fights)
const A = 4146, H = 4208, NOW = new Date('2026-12-05T15:00:00Z');
let fid = 12000;
const fight = (me, opp, mine, theirs, context, daysAgo, home = false) => ({ id: ++fid, sport: 'ufc', season: 2023, status: 'final', isClosed: true, day: new Date(+NOW - daysAgo * 864e5).toISOString().slice(0, 10), dateTime: new Date(+NOW - daysAgo * 864e5).toISOString(),
  awayTeamId: home ? opp : me, homeTeamId: home ? me : opp, awayResult: home ? theirs : mine, homeResult: home ? mine : theirs, awayTeamScore: 0, homeTeamScore: 0, context, period: 1 });
const fa = [fight(A, 9001, 'L', 'UD', 'Prelims · R3\n27-30, 27-30, 27-30', 70), fight(A, 9002, 'L', 'UD', 'Prelims · R3\n27-30, 28-29, 27-30', 220), fight(A, 9003, 'KO/TKO', 'L', 'Prelims · R3, 3:17\nPunches', 455),
  fight(A, 9004, 'UD', 'L', 'Main · R3\n30-27, 30-27, 29-28', 660, true), fight(A, 9005, 'UD', 'L', 'Main · R3\n30-27, 29-28, 29-28', 800), fight(A, 9006, 'KO/TKO', 'L', 'Main · R1, 1:10\nKnee', 900), fight(A, 9007, 'L', 'Sub', 'Prelims · R2, :30\nGuillotine', 1000), fight(A, 9008, 'SD', 'L', 'Prelims · R3\n29-28, 28-29, 29-28', 1100)];
const fh = [fight(H, 9101, 'UD', 'L', 'Prelims · R3\n30-27, 30-27, 30-27', 120), fight(H, 9102, 'KO/TKO', 'L', 'Prelims · R1, 4:00\nPunches', 300), fight(H, 9103, 'KO/TKO', 'L', 'Prelims · R1, 2:00\nPunch', 400), fight(H, 9104, 'KO/TKO', 'L', 'Prelims · R2, 2:30\nElbows', 500, true),
  fight(H, 9105, 'Sub', 'L', 'Prelims · R1, 1:00\nArm Triangle', 600), fight(H, 9106, 'L', 'KO/TKO', 'Prelims · R3, 4:00\nPunches', 700), fight(H, 9107, 'UD', 'L', 'Prelims · R3\n29-28, 29-28, 29-28', 800)];
const game0 = { id: 13304, sport: 'ufc', season: 2023, status: 'scheduled', isClosed: false, dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, context: 'Prelims · MW\n3 Rnd (5-5-5)', awayTeam: { id: A, key: 'RB', name: 'Robert Bryczek' }, homeTeam: { id: H, key: 'AD', name: 'Anvarbek Daniyalbekov' } };
const mkD = (o = {}) => ({ game: o.game || game0, live: !!o.live, stats: null, players: { players: [] }, teamIds: [A, H], deep: {}, key: [], feeds: [], plays: null, extra: {},
  teamData: [null, { games: fa.slice(0, 4) }, { team: { id: A, name: 'Robert Bryczek' } }, null, { games: fh.slice(0, 3) }, { team: { id: H, name: 'Anvarbek Daniyalbekov' } }], teamFeeds: [{ games: fa.slice(4) }, { games: fh.slice(3) }] });
const U0 = S.ufcDistance ? S.ufcDistance(mkD(), game0, t => String(t)) : null;
const U = (S.ufKeep ? S.ufKeep(mkD()) : null) || { v: 0, R: 3, rf: 0, pD: NaN, inA: NaN, inB: NaN, h: NaN, T: NaN, f: [{}, {}] }; // (a build without it: every check below says WRONG, none crashes)
const recU = { at: Date.now() - 3600e3, ver: 'test', kind: 'pre', sport: 'ufc', label: 'Robert Bryczek vs Anvarbek Daniyalbekov', names: null, frac: 1, fracRaw: 1, bar: 60, live: null, uf: U,
  pred: { summary: 's', winner: { team: 'Anvarbek Daniyalbekov', win_probability: 66, projected_score: '' }, projected_points: { away: 0, home: 0 },
    team_picks: [{ market: 'Fight winner', pick: 'Anvarbek Daniyalbekov', confidence: 66, reason: 'r' }, { market: 'Total Rounds', pick: 'Over 1.5', confidence: 70, reason: 'r' }, { market: 'Method of victory', pick: 'Daniyalbekov by KO/TKO', confidence: 61, reason: 'r' }, { market: 'Fight goes the distance', pick: 'Yes', confidence: 62, reason: 'r' }],
    player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], key_factors: [], risks: [],
    market_reads: [{ market: 'The fight goes the distance', probability: 62 }, { market: 'Anvarbek Daniyalbekov to win inside the distance', probability: 30 }] } };
const setUfc = game => Object.assign(S.cur, { sport: 'ufc', key: 'ufc:13304', gameId: 13304, watch: { sport: 'ufc', id: 13304 }, game, data: recU, preds: { pre: recU, live: null, half: null, live2: null }, liveBox: null, livePeriods: null, liveTeamBox: null, liveInjuries: null, boxAt: 0, phase: 'done' });

// --------------------------------------------------- (1) the fight's lines, kept on the reading
T('UFC (1): the reading keeps the script\'s distance line — its chance, each fighter inside it (together the rest), a finish a round, the expected time, Real\'s card\'s 3 rounds', () => [U && U0 && near(U.pD, +U0.pDist.toFixed(3)) && Math.abs(U.inA + U.inB + U.pD - 1) < 0.003 && near(U.h, +(1 - Math.pow(U0.pDist, 1 / 3)).toFixed(3)) && near(U.T, +U0.T.toFixed(2)) && U.R === 3 && U.rf === 1, U]);
T('UFC (1): the round lines from the same finish chance a round — over 1.5 rounds (1 − h)^1.5, none past the distance', () => [S.ufOver && near(S.ufOver(U, 1.5), Math.pow(1 - U.h, 1.5)) && near(S.ufOver(U, 2.5), Math.pow(1 - U.h, 2.5)) && S.ufOver(U, 3.5) === null, S.ufOver && S.ufOver(U, 1.5)]);
setUfc({ ...game0 });
const strip0 = () => txt(S.ufStripHtml ? S.ufStripHtml(recU) : '');
T('UFC (1): Team picks carries the fight\'s lines before it begins — the distance, each fighter inside it, a finish a round, over 1.5 / 2.5 rounds, the expected time', () => { const t = strip0();
  return [t.includes(`goes the distance ~${P0(U.pD)}`) && t.includes(`Bryczek inside it ~${P0(U.inA)}`) && t.includes(`Daniyalbekov inside it ~${P0(U.inB)}`) && t.includes(`a finish in any one round ~${P0(U.h)}`) && t.includes(`over 1.5 rounds ~${P0(Math.pow(1 - U.h, 1.5))}`) && t.includes(`over 2.5 rounds ~${P0(Math.pow(1 - U.h, 2.5))}`) && t.includes(`expected ~${U.T.toFixed(1)} of 15 min`) && /no price/.test(t), t]; });
T('UFC (1): …and the panel draws it — predHtml\'s Team picks has the strip', () => { S.view.tab = 'team'; S.view.open = true; const h = txt(S.predHtml()); return [/Fight lines · 3 rounds/.test(h) && h.includes(`goes the distance ~${P0(U.pD)}`), h.slice(0, 300)]; });

// --------------------------------------------------- (2) the reading's reads beside the script's
T('UFC (2): the reading\'s own reads beside the script\'s — the distance (62% against the script), Daniyalbekov inside it (30%), over 1.5 rounds (its Over pick at 70%)', () => { const R = S.ufReads(recU, U), by = k => R.find(x => x.what === k);
  return [by('goes the distance') && by('goes the distance').rd === 62 && near(by('goes the distance').sc, 100 * U.pD) && by('Daniyalbekov inside the distance') && by('Daniyalbekov inside the distance').rd === 30 && near(by('Daniyalbekov inside the distance').sc, 100 * U.inB) && by('over 1.5 rounds') && by('over 1.5 rounds').rd === 70, R]; });
T('UFC (2): …said on the strip, with "N points higher / lower" once they are 15+ apart', () => { const t = strip0(), gap = Math.round(62 - 100 * U.pD); return [t.includes(`The reading: goes the distance 62% (the script ${Math.round(100 * U.pD)}%${Math.abs(gap) >= 15 ? ` — ${Math.abs(gap)} points ${gap > 0 ? 'higher' : 'lower'}` : ''})`), t]; });
T('UFC (2): a "No" on the distance is read as its other side (a 64% No is a 36% yes)', () => { const r2 = { ...recU, pred: { ...recU.pred, market_reads: [], team_picks: [{ market: 'Fight goes the distance', pick: 'No', confidence: 64 }] } }; const R = S.ufReads(r2, U); return [R.length === 1 && R[0].rd === 36, R]; });

// --------------------------------------------------- (3) each fighter's finishes by round
T('UFC (3): each fighter\'s finishes by round — Bryczek: 2 KO/TKO wins (R1, R3), 3 decisions won; a submission loss (R2), 2 decisions lost', () => { const t = S.ufByTxt(U.f[0]); return [t === 'won 2 inside the distance (KO/TKO R1, R3) · 3 decisions — lost 1 inside the distance (submission R2) · 2 decisions (last 8)', t]; });
T('UFC (3): …Daniyalbekov too, on the strip under the lines', () => { const t = strip0(); return [/Daniyalbekov won 4 inside the distance \(KO\/TKO R1, R1, R2; submission R1\) · 2 decisions — lost 1 inside the distance \(KO\/TKO R3\) \(last 7\)/.test(t), t]; });

// --------------------------------------------------- (4) the fight now
{
  const g = { ...game0, status: 'inprogress', period: 2, periodName: 'Round 2', timeRemainingMinutes: 2, timeRemainingSeconds: 41 }, q = 1 - U.h, left = 2 + 41 / 60;
  T('UFC (4): round 2 of 3 with 2:41 left — at the script\'s finish rate a round, a finish before it ends 1 − q^(2.68/5), the distance from here q^(2.68/5 + 1)', () => { const N = S.ufNow(g, U); return [N && N.r === 2 && N.R === 3 && near(N.left, left) && near(N.fin, 1 - Math.pow(q, left / 5)) && near(N.dist, Math.pow(q, left / 5 + 1)), N]; });
  setUfc(g);
  T('UFC (4): …on the strip in play, the pre-fight line kept below it as "Before it began"', () => { const t = strip0(); return [t.includes(`Round 2 of 3 · 2:41 left in it — at the script's finish rate a round: a finish before this round ends ~${P0(1 - Math.pow(q, left / 5))}, the fight goes the distance from here ~${P0(Math.pow(q, left / 5 + 1))}`) && /Before it began: goes the distance/.test(t), t]; });
  const brk = { ...g, period: 1, periodName: 'End of Round 1', timeRemainingMinutes: 0, timeRemainingSeconds: 0 };
  T('UFC (4): between rounds 1 and 2 — the distance from here q² (two whole rounds to fight)', () => { const N = S.ufNow(brk, U); setUfc(brk); const t = strip0(); return [N && N.brk && N.next === 2 && near(N.dist, q * q) && t.includes(`Between rounds 1 and 2 — at the script's finish rate a round, the fight goes the distance from here ~${P0(q * q)}`), t]; });
  T('UFC (4): a round Real doesn\'t name — no round said (guard: never a made-up round)', () => [S.ufNow && S.ufNow({ ...g, period: null, periodName: '', context: '' }, U) === null, 'none']);
}

// --------------------------------------------------- (5) how it ended, against the reading's lines
{
  const fin = { ...game0, status: 'final', isClosed: true, awayResult: 'L', homeResult: 'KO/TKO', context: 'Prelims · R2, :02\nPunch', period: 1 };
  T('UFC (5): Real\'s result read — Daniyalbekov by KO/TKO (Punch), round 2, 4:58 in', () => { const E = S.ufEnd(fin); return [E && E.side === 'h' && E.method === 'KO' && E.fin && E.round === 2 && E.at === '4:58' && E.detail === 'Punch', E]; });
  const E = S.ufEnd ? S.ufEnd(fin) : null, nm = { a: ['Robert Bryczek'], h: ['Anvarbek Daniyalbekov'] }, J = (market, pick) => S.ufJudge({ market, pick }, E, nm);
  T('UFC (5): the reading\'s lines by it — the winner ✓, Over 1.5 rounds ✓ (9:58 > 7:30), Under 1.5 ✗, Daniyalbekov by KO/TKO ✓, Bryczek by submission ✗, ends in round 2 ✓, goes the distance ✗ (its No ✓), to a decision ✗, inside the distance ✓',
    () => { const got = [J('Fight winner', 'Anvarbek Daniyalbekov'), J('Total Rounds', 'Over 1.5'), J('Total Rounds', 'Under 1.5'), J('Method of victory', 'Daniyalbekov by KO/TKO'), J('Method of victory', 'Bryczek by submission'), J('Fight to end in round 2', 'Yes'), J('Fight goes the distance', 'Yes'), J('Fight goes the distance', 'No'), J('Fight goes to a decision', 'Yes'), J('Fight ends inside the distance', 'Yes')];
      return [JSON.stringify(got) === JSON.stringify(['won', 'won', 'lost', 'won', 'lost', 'won', 'lost', 'won', 'lost', 'won']), got]; });
  T('UFC (5): a question the result doesn\'t settle (a fighter\'s strikes or takedowns) is left alone — never graded as his win (guard)', () => { const got = [J('Bryczek significant strikes', 'Over 45.5'), J('Daniyalbekov takedowns', 'Over 1.5'), J('Daniyalbekov significant strikes landed', 'Yes')]; return [JSON.stringify(got) === '[null,null,null]', got]; });
  T('UFC (5): who wins in other words — a last name alone, "X to win" Yes / No', () => { const got = [J('Moneyline', 'Daniyalbekov'), J('Robert Bryczek to win', 'No'), J('Anvarbek Daniyalbekov to win', 'Yes')]; return [JSON.stringify(got) === '["won","won","won"]', got]; });
  setUfc(fin);
  T('UFC (5): each card says it — ✓ and "Real\'s result: Daniyalbekov won by KO/TKO (Punch) — round 2, 4:58 in — this line won"', () => { const h = S.ufCardHtml(recU.pred.team_picks[0]); return [/class="res win"/.test(h) && txt(h).includes("Real's result: Daniyalbekov won by KO/TKO (Punch) — round 2, 4:58 in — this line won"), txt(h)]; });
  T('UFC (5): …drawn by the card itself (teamRow), and the strip opens with how it ended', () => { const h = txt(S.teamRow(recU.pred.team_picks[3])), t = strip0(); return [h.includes("Real's result: Daniyalbekov won by KO/TKO (Punch) — round 2, 4:58 in — this line lost") && /^Fight lines · 3 rounds[^·]*· How it ended|How it ended — Daniyalbekov won by KO\/TKO/.test(t), [h.slice(0, 200), t.slice(0, 160)]]; });
  const dec = { ...fin, awayResult: 'UD', homeResult: 'L', context: 'Main · R3\n30-27, 30-27, 29-28' }, Ed = S.ufEnd ? S.ufEnd(dec) : null;
  T('UFC (5): a decision — Bryczek by UD, the full 15 minutes: Over 2.5 rounds ✓, goes the distance ✓, the winner pick on Daniyalbekov ✗', () => [Ed && Ed.side === 'a' && !Ed.fin && Ed.min === 15 && S.ufJudge({ market: 'Total Rounds', pick: 'Over 2.5' }, Ed, nm) === 'won' && S.ufJudge({ market: 'Fight goes the distance', pick: 'Yes' }, Ed, nm) === 'won' && S.ufJudge({ market: 'Fight winner', pick: 'Anvarbek Daniyalbekov' }, Ed, nm) === 'lost', Ed]);
  T('UFC (5): a no contest settles nothing (guard)', () => { const Enc = S.ufEnd({ ...fin, awayResult: 'NC', homeResult: 'NC', context: 'Main · R1, 2:10\nAccidental Eye Poke' }); return [Enc && Enc.nc && S.ufJudge({ market: 'Fight winner', pick: 'Robert Bryczek' }, Enc, nm) === null, Enc]; });
}
T('(source) run() keeps the fight lines on a UFC reading, outside pred; the Team picks tab draws the strip; teamRow the result', () => [/if \(sport === 'ufc'\) \{ try \{ const uf = ufKeep\(data\); if \(uf\) out\.uf = uf;/.test(SRC) && /body = ufStripHtml\(r\) \+ gfHeadHtml\(r\) \+ body/.test(SRC) && /\$\{ufCardHtml\(t\)\}\$\{gfCardHtml\(t, false\)\}/.test(SRC), 'source']);

// ===================================================================== golf fixtures: Real's leaderboard, round 2 under way, par 71
const pl = (id, first, last) => ({ id, sport: 'golf', firstName: first, lastName: last, displayName: `${first} ${last}`, teamId: 312911 });
const row = (p, o) => ({ id: 9e9 + p.id, sport: 'golf', playerId: p.id, teamId: 312911, player: p, position: o.pos, positionDisplay: o.pos, currentRound: o.rnd ?? 2, thru: o.thru, roundScores: o.rs,
  statValues: [{ label: '+/-', value: o.par === 0 ? 'E' : o.par > 0 ? `+${o.par}` : String(o.par) }, { label: 'thru', value: o.thru }, ...(o.bird != null ? [{ label: 'birdies', value: String(o.bird) }] : [])] });
// 80 golfers: 40 have finished round 2 (r1 + r2), 30 are on the course in round 2 (thru 1–17, a stroke under for the round), 10 haven't begun it
const field = [];
for (let i = 0; i < 80; i++) {
  const p = i === 0 ? pl(100, 'Scottie', 'Scheffler') : i === 7 ? pl(107, 'Xander', 'Schauffele') : i === 64 ? pl(164, 'Cut', 'Liner') : pl(100 + i, 'G' + i, 'Golfer' + i);
  const r1 = 64 + (i % 13), kind = i < 40 ? 'F' : i < 70 ? 'on' : 'pre';
  if (kind === 'F') { const r2 = 65 + ((i * 7) % 11); field.push({ p, r1, r2, par: r1 + r2 - 142, thru: 'F', rs: [r1, r2] }); }
  else if (kind === 'on') field.push({ p, r1, par: r1 - 71 - 1, thru: String(1 + (i % 17)), rs: [r1] });
  else field.push({ p, r1, par: r1 - 71, thru: '1:45 PM', rs: [r1] });
}
// tonight's places as Real writes them: sorted by score to par, ties "T"
field.sort((a, b) => a.par - b.par);
field.forEach((f, k) => { const same = field.filter(g => g.par === f.par).length, first = field.findIndex(g => g.par === f.par) + 1; f.pos = `${same > 1 ? 'T' : ''}${first}`; });
const board = field.map(f => row(f.p, { pos: f.pos, thru: f.thru, rs: f.rs, par: f.par, bird: f.p.id === 107 ? 6 : null }));
const parsSorted = field.map(f => f.par).sort((a, b) => a - b), at = n => parsSorted[n - 1];
const X = field.find(f => f.p.id === 107), SCH = field.find(f => f.p.id === 100);
const gameG = { id: 12026491, sport: 'golf', status: 'inprogress', period: 2, dateTime: NOW.toISOString(), homeTeamId: 1, awayTeamId: 2 };
const recG = { at: Date.now() - 3600e3, ver: 'test', kind: 'live', sport: 'golf', label: 'The Made Up Open', names: null, frac: 0.6, fracRaw: 0.6, bar: 60, live: { away: 0, home: 0 },
  pred: { summary: 's', winner: { team: 'Scottie Scheffler', win_probability: 22, projected_score: '' }, projected_points: { away: 0, home: 0 },
    team_picks: [{ market: 'Tournament Winner', pick: 'Scottie Scheffler', confidence: 61, reason: 'r' }],
    player_props: [{ player: 'Xander Schauffele', market: 'Top 10 Finish', pick: 'over', line: '0.5', projection: 1, confidence: 66, reason: 'r' }, { player: 'Xander Schauffele', market: 'Score to Par', pick: 'under', line: '-11.5', projection: -12, confidence: 62, reason: 'r' }, { player: 'Xander Schauffele', market: 'Round 2 Score', pick: 'under', line: '69.5', projection: 68, confidence: 64, reason: 'r' }, { player: 'Cut Liner', market: 'To Make the Cut', pick: 'over', line: '0.5', projection: 1, confidence: 63, reason: 'r' }],
    player_projections: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: [], risks: [] } };
const setGolf = (game, box = board) => Object.assign(S.cur, { sport: 'golf', key: 'golf:12026491', gameId: 12026491, watch: { sport: 'golf', id: 12026491 }, game, data: recG, preds: { pre: null, live: recG, half: null, live2: null }, liveBox: box, livePeriods: null, liveTeamBox: null, liveInjuries: null, boxAt: Date.now() - 120e3, phase: 'done' });
setGolf(gameG);
const rows = S.gfRowsOf ? S.gfRowsOf(board) : [];
const xRow = rows.find(r => r.b.playerId === 107), left = 18 * 2 + (18 - +X.thru || 0);

// --------------------------------------------------- (6) where he stands on his cards
T('golf (6): his row read off Real\'s leaderboard — the place, the score to par, the holes he has left (two rounds after this one)', () => { const s = S.gfStand(xRow, 'Top 10 Finish over 0.5', rows, 2), thru = +X.thru || 18, lft = (4 - 2) * 18 + (X.thru === 'F' ? 0 : 18 - thru);
  return [s.startsWith(`${X.pos} at ${X.par === 0 ? 'E' : X.par > 0 ? `+${X.par}` : `−${-X.par}`}, ${X.thru === 'F' ? 'round 2 done' : `thru ${thru} of round 2`} — ${lft} holes left`), s]; });
T('golf (6): a top-10 line says the score at 10th place now and how far inside or behind it he is', () => { const s = S.gfStand(xRow, 'Top 10 Finish over 0.5', rows, 2), d = X.par - at(10), f = v => (v === 0 ? 'E' : v > 0 ? `+${v}` : `−${-v}`);
  return [s.includes(`10th place is ${f(at(10))} now: ${d < 0 ? `inside it by ${-d}` : d > 0 ? `${d} behind it` : 'level with it (a tie at the line)'}`), s]; });
T('golf (6): a to-par line says what it still needs — Under −11.5 needs −12 or better', () => { const s = S.gfStand(xRow, 'Score to Par under -11.5', rows, 2), d = X.par + 12; return [s.includes(`Under −11.5 needs −12 or better: ${d > 0 ? `${d} more under par to find` : d === 0 ? 'right on it' : `${-d} to spare`}`), s]; });
T('golf (6): the winner\'s line from a team card names its golfer by his words and says the leader\'s score', () => { const h = txt(S.gfCardHtml(recG.pred.team_picks[0], false)), lead = at(1), n1 = parsSorted.filter(v => v === lead).length;
  return [h.startsWith("Real's leaderboard: ") && (n1 > 1 ? /tied for the lead/.test(h) : new RegExp(`leads by ${at(2) - lead}`).test(h)) && h.includes(`${SCH.pos} at`), h]; });
T('golf (6): his birdies when the line counts them and Real\'s row has them', () => [S.gfStand(xRow, 'Birdies over 4.5', rows, 2).includes('6 birdies so far'), S.gfStand(xRow, 'Birdies over 4.5', rows, 2)]);
T('golf (6): …drawn on the prop card by propRow', () => { S.tagBets && S.tagBets(recG.pred, null, 'golf'); const h = txt(S.propRow(recG.pred.player_props[0])); return [h.includes(`Real's leaderboard: ${X.pos} at`) && /10th place is/.test(h), h.slice(0, 260)]; });
T('golf (6): no leaderboard before the start — no line (guard)', () => { setGolf({ ...gameG, status: 'scheduled' }, null); const h = S.gfCardHtml(recG.pred.player_props[0], true); setGolf(gameG); return [h === '', h]; });

// --------------------------------------------------- (7) the cut line
const Cl = field.find(f => f.p.id === 164), cutLine = at(65), cutIn = parsSorted.filter(v => v <= cutLine).length;
T('golf (7): the projected cut while round 2 is played — the 65th score, top 65 and ties, said as the PGA Tour\'s rule', () => { const C = S.gfCut(rows, 2); return [C && !C.done && C.line === cutLine && C.n === cutIn && C.N === 65, C]; });
T('golf (7): …on a cut line\'s card: the projected cut and how far inside or outside he is', () => { const s = S.gfStand(rows.find(r => r.b.playerId === 164), 'To Make the Cut over 0.5', rows, 2), d = Cl.par - cutLine, f = v => (v === 0 ? 'E' : v > 0 ? `+${v}` : `−${-v}`);
  return [s.includes(`projected cut ${f(cutLine)} (top 65 and ties — the PGA Tour's rule; Real names no event's): ${d < 0 ? `inside by ${-d}` : d > 0 ? `${d} outside` : 'right on it'}`), s]; });
// (review of 1.67.0 (j), j2: the made golfers wait for round 3 — not begun, so their scores are still their 36-hole scores; with round 3
// under way the line is their first two rounds against par: tests/v167j_rev_unit.js)
T('golf (7): once Real marks the missed cuts, where it fell (the worst score that made it)', () => { const b2 = board.map((b, k) => (k >= 70 ? { ...b, position: 'CUT', positionDisplay: 'CUT', currentRound: 2, thru: 'F' } : { ...b, currentRound: 3, thru: '-' })), r2 = S.gfRowsOf(b2), C = S.gfCut(r2, 3), worst = Math.max(...field.slice(0, 70).map(f => f.par));
  return [C && C.done && C.line === worst && C.n === 70 && S.gfStand(r2.find(r => r.b === b2[75]), 'To Make the Cut', r2, 3).startsWith('missed the cut'), C]; });
T('golf (7): no cut said in round 3 with none marked, nor with a short field (guard)', () => [S.gfCut(rows, 3) === null && S.gfCut(rows.slice(0, 50), 2) === null, 'null']);

// --------------------------------------------------- (8) the field's scoring by round (and the par read from Real's own numbers)
const r1s = field.map(f => f.r1), r2s = field.filter(f => f.thru === 'F').map(f => f.r2), avg = a => a.reduce((x, y) => x + y, 0) / a.length;
T('golf (8): par 71 read from Real\'s rounds and scores to par (those with whole rounds on the board)', () => [S.gfParOf(rows) === 71, S.gfParOf(rows)]);
T('golf (8): round 1 over all 80, round 2 so far over the 40 who finished it, each against par 71 with its low, high and share under par', () => { const R = S.gfRounds(rows), a = R.list.find(x => x.k === 1), b = R.list.find(x => x.k === 2);
  return [R.par === 71 && a && a.n === 80 && near(a.avg, avg(r1s)) && a.lo === Math.min(...r1s) && near(a.under, r1s.filter(v => v < 71).length / 80) && !a.live && b && b.n === 40 && near(b.avg, avg(r2s)) && b.live, R]; });
T('golf (8): a round\'s score line says his round and the field\'s', () => { const s = S.gfStand(xRow, 'Round 2 Score under 69.5', rows, 2);
  return [(X.thru === 'F' ? s.includes(`his round 2: ${X.r2}`) : s.includes(`thru ${X.thru} of round 2`)) && s.includes(`the field's round 2 so far: ${avg(r2s).toFixed(2)} a round over 40 finished`), s]; });

// --------------------------------------------------- (9) the leaderboard's shape on Team picks
T('golf (9): Team picks opens with the leaderboard now — the round, the leader, 5th / 10th / 20th, the projected cut, the field\'s round so far, and how old the read is', () => { const t = txt(S.gfHeadHtml(recG)), f = v => (v === 0 ? 'E' : v > 0 ? `+${v}` : `−${-v}`);
  return [/^Real's leaderboard · read 2 min ago Round 2 — /.test(t) && t.includes(`5th ${f(at(5))} · 10th ${f(at(10))} · 20th ${f(at(20))}`) && t.includes(`Projected cut ${f(cutLine)} — top 65 and ties`) && t.includes(`The field's round 2 so far: ${avg(r2s).toFixed(2)}`), t]; });
T('golf (9): …in the panel\'s own draw', () => { S.view.tab = 'team'; const h = txt(S.predHtml()); return [/Real's leaderboard · read/.test(h) && /Projected cut/.test(h), h.slice(0, 300)]; });

// --------------------------------------------------- (10) ROUND CONDITIONS and (11) COURSE HISTORY — the briefing
const ly = [pl(100, 'Scottie', 'Scheffler'), pl(107, 'Xander', 'Schauffele'), pl(150, 'G50', 'Golfer50')].map((p, k) => row(p, { pos: ['T3', '1', 'CUT'][k], rnd: 4, thru: 'F', rs: [[66, 68, 70, 69], [65, 67, 66, 68], [74, 73]][k], par: [-15, -22, 5][k] }));
const feedOf = rs => ({ playerBoxScores: [0, 1, 2].map(k => ({ gameId: 500 + k, gameStatus: 'final', dateTime: new Date(+NOW - (k + 1) * 7 * 864e5).toISOString(), position: 'T20', roundScores: rs })) });
const dG = { game: gameG, live: true, stats: { playerBoxScores: board, metadata: { tournamentName: 'The Made Up Open' }, previousYearGame: { id: 777 } }, players: { players: [] }, teamIds: [2, 1], deep: { 777: { playerBoxScores: ly } }, key: [pl(100, 'Scottie', 'Scheffler'), pl(107, 'Xander', 'Schauffele'), pl(150, 'G50', 'Golfer50'), pl(199, 'Not', 'There')],
  feeds: [feedOf([69, 70, 68, 70]), feedOf([70, 71, 70, 70]), feedOf([72, 71, 73, 72]), feedOf([70, 70, 70, 70])], teamData: [], extra: {}, teamFeeds: [] };
T('golf (10): ROUND CONDITIONS — each whole round against par, the round under way so far, the projected cut, the places now', () => { const t = S.golfConditions(dG, gameG) || '';
  return [t.includes(`Round 1: ${avg(r1s).toFixed(2)} a round over 80 rounds (${avg(r1s) - 71 >= 0 ? '+' : '−'}${Math.abs(avg(r1s) - 71).toFixed(2)} to par 71)`) && t.includes(`Round 2 so far: ${avg(r2s).toFixed(2)} a round over 40 finished`) && /Round 2 so far played \d+\.\d\d strokes (easier|harder) than round 1/.test(t) && /Projected cut [^\n]*top 65 and ties/.test(t) && /Now: the leader /.test(t), t]; });
T('golf (11): COURSE HISTORY — each contender at this event last year, his rounds there against his last events, the winner first; one not in last year\'s field left out', () => { const t = S.golfHistory(dG, gameG, p => p.displayName) || '', L = t.split('\n');
  return [L[0] === 'Xander Schauffele: 1 here last year (−22; 65, 67, 66, 68) — 66.50 a round here against 70.25 in his last events (3.75 better)' && L[1] === 'Scottie Scheffler: T3 here last year (−15; 66, 68, 70, 69) — 68.25 a round here against 69.25 in his last events (1.00 better)' && /^G50 Golfer50: missed the cut here last year \(\+5; 74, 73\) — 73\.50 a round here against 72\.00/.test(L[2]) && !/Not There/.test(t), t]; });
T('golf (10–11): both reach the briefing as sections, and READING_SYSTEM says what each is for', () => { let b = ''; try { b = S.brief(dG); } catch (e) { b = 'THREW ' + e.message; }
  return [/\n# ROUND CONDITIONS \(golf: /.test(b) && /\n# COURSE HISTORY \(golf: /.test(b) && /Also \(1\.67\.0 j\): ROUND CONDITIONS the field's scoring by round/.test(S.READING_SYSTEM || '') && /COURSE HISTORY each contender at this event last year/.test(S.READING_SYSTEM || '') && !/undefined|NaN/.test(b.slice(b.indexOf('# ROUND CONDITIONS'), b.indexOf('# ROUND CONDITIONS') + 1500)), b.slice(b.indexOf('# ROUND'), b.indexOf('# ROUND') + 400) || b.slice(0, 200)]; });
T('golf (10–11): no leaderboard and no last year — no section, no crash (guard)', () => [S.golfConditions({ stats: null }, gameG) === null && S.golfHistory({ stats: null, key: [] }, gameG, p => p.displayName) === null, 'null']);
done();
