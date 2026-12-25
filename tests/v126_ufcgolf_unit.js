// 1.26 — Grok's UFC and golf readings (Batch 7), built only on what a signed-out crawl of Real confirmed (Dec 2026), each with its
// numbers worked out by hand:
//  UFC — GAME FLOW's distance line (how each fighter's fights ended, read from Real's results — 'UD' / 'SD' / 'KO/TKO' / 'Sub' / 'L' —
//  and contexts: "Main · R2, :02\nPunch" is a finish on Real's round clock, which counts DOWN (a walkout reads R1 5:00, a finished round
//  :00), "Prelims · R3\n30-27, 30-27, 29-28" a decision, "Main · MW\n3 Rnd (5-5-5)" tonight's scheduled rounds; finish rates pulled
//  toward 25% by 4 fights; the chance it goes the distance, each fighter inside it, a finish a round, the expected fight time; live,
//  the round from Real's Round plays), STRIKES & TAKEDOWNS PER MINUTE (each fighter's career rates from his page on Real — statsInfo:
//  SLpM, SApM, Str. Acc, Str. Def, KD Avg, TD Avg, TD Acc, TD Def, Sub Avg, Fight Time — met tonight × the expected time), FIGHTERS'
//  layoff; collect() reads the two fighters' pages (2 GETs).
//  Golf — the key players are the field's top 20 by ranking plus anyone with a prop (a golfer's "team" is his flag), their season logs
//  kept 12 h (gfeed:), and RECENT FORM from each log's finishes ("T10", "1", "CUT", "WD"): cuts, top-10s, a weighted average finish.
// Left to 1.27 (not captured signed out): golf's leaderboard rows and past editions (ROUND CONDITIONS, COURSE HISTORY), UFC per-fight boxes.
const { load, check, done } = require('./_script');
const S = load(['ufcFight', 'ufcFights', 'ufcRounds', 'ufcDistance', 'ufcRates', 'ufcStrikes', 'golfFinish', 'golfForm', 'golfSlim', 'brief', 'READING_SYSTEM', 'fixCover', 'diag', 'GOLF_KEY']);
const A = 4146, H = 4208, NOW = new Date('2026-12-05T15:00:00Z');
const T = { [A]: { id: A, sport: 'ufc', key: 'RB', name: 'Robert Bryczek', conference: 'MW', city: 'Poland', wins: 18, losses: 8, additionalInfo: { details: ['DOB: 1990-07-04', 'Stance: Orthodox'] } }, [H]: { id: H, sport: 'ufc', key: 'AD', name: 'Anvarbek Daniyalbekov', conference: 'MW', wins: 14, losses: 1 } };
const tk = t => T[t]?.name || 'F' + t;
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = t => !/undefined|NaN|Infinity|\[object/.test(t);
let fid = 12000;
/** A finished fight row as Real's fighter page lists it: me / him, my result ('KO/TKO', 'UD', 'Sub', 'L'…), his, the context. */
const fight = (me, opp, mine, theirs, context, daysAgo, home = false) => ({ id: ++fid, sport: 'ufc', season: 2023, status: 'final', isClosed: true, day: new Date(+NOW - daysAgo * 864e5).toISOString().slice(0, 10), dateTime: new Date(+NOW - daysAgo * 864e5).toISOString(),
  awayTeamId: home ? opp : me, homeTeamId: home ? me : opp, awayResult: home ? theirs : mine, homeResult: home ? mine : theirs, awayTeamScore: 0, homeTeamScore: 0, context, period: 1 });

// ===================================================================== one fight at a time
{
  const ko = S.ufcFight(fight(A, 1, 'KO/TKO', 'L', 'Main · R2, :02\nPunch', 10), A);
  check('"R2, :02" with a KO/TKO: a win inside the distance, round 2, ended at 9.97 min (Real\'s clock counts down: 5 + 5 − 0:02)', ko.won === true && ko.method === 'KO' && ko.fin && ko.round === 2 && Math.abs(ko.min - (5 + 5 - 2 / 60)) < 1e-9, ko);
  const k2 = S.ufcFight(fight(A, 1, 'L', 'KO/TKO', 'Prelims · R2, 3:15\nKick', 10, true), A), dec = S.ufcFight(fight(A, 2, 'UD', 'L', 'Main · R3\n30-27, 30-27, 29-28', 20), A);
  check('a fight ended "R2 3:15" plus a decision → 6.75 + 15 minutes (3:15 left in round 2; a 3-round decision is 15)', k2.won === false && k2.method === 'KO' && Math.abs(k2.min - 6.75) < 1e-9 && dec.method === 'DEC' && dec.won === true && dec.rounds === 3 && dec.min === 15 && !dec.fin, { k2: k2.min, dec: dec.min });
  const sub = S.ufcFight(fight(A, 3, 'L', 'Sub', 'Prelims · R3, :26\nRear Naked Choke', 30), A), five = S.ufcFight(fight(A, 4, 'SD', 'L', 'Main · R5\n48-47, 47-48, 49-46', 40), A), lost = S.ufcFight(fight(A, 5, 'L', 'UD', 'Prelims · R3\n27-30, 27-30, 27-30', 50), A);
  check('a submission loss at "R3, :26" (14.57 min); a 5-round split decision (25 min); a decision lost', sub.method === 'SUB' && sub.won === false && Math.abs(sub.min - (10 + 5 - 26 / 60)) < 1e-9 && five.method === 'DEC' && five.rounds === 5 && five.min === 25 && lost.won === false && lost.method === 'DEC', [sub.min, five.min]);
  check('a no contest is a no contest', S.ufcFight(fight(A, 6, 'NC', 'NC', 'Main · R1, 2:10\nAccidental Eye Poke', 60), A).method === 'NC');
  check('tonight\'s rounds from Real\'s card: "3 Rnd (5-5-5)" → 3, "5 Rnd (5-5-5-5-5)" → 5; nothing said → null', S.ufcRounds({ context: 'Prelims · MW\n3 Rnd (5-5-5)' }).R === 3 && S.ufcRounds({ context: 'Main · MW\n5 Rnd (5-5-5-5-5)' }).R === 5 && S.ufcRounds({ context: '' }, {}) === null);
}

// ===================================================================== the distance line
// Bryczek: 8 fights — 5 decisions (3 won, 2 lost), 2 KO wins (R3 3:17 left, R1 1:10 left), 1 submission loss (R2 :30 left)
// Daniyalbekov: 7 fights — 2 decisions won, 3 KO wins (R1 4:00, R1 2:00, R2 2:30 left), 1 submission win (R1 1:00 left), 1 KO loss (R3 4:00 left)
const fa = [fight(A, 9001, 'L', 'UD', 'Prelims · R3\n27-30, 27-30, 27-30', 70), fight(A, 9002, 'L', 'UD', 'Prelims · R3\n27-30, 28-29, 27-30', 220), fight(A, 9003, 'KO/TKO', 'L', 'Prelims · R3, 3:17\nPunches', 455),
  fight(A, 9004, 'UD', 'L', 'Main · R3\n30-27, 30-27, 29-28', 660, true), fight(A, 9005, 'UD', 'L', 'Main · R3\n30-27, 29-28, 29-28', 800), fight(A, 9006, 'KO/TKO', 'L', 'Main · R1, 1:10\nKnee', 900), fight(A, 9007, 'L', 'Sub', 'Prelims · R2, :30\nGuillotine', 1000), fight(A, 9008, 'SD', 'L', 'Prelims · R3\n29-28, 28-29, 29-28', 1100)];
const fh = [fight(H, 9101, 'UD', 'L', 'Prelims · R3\n30-27, 30-27, 30-27', 120), fight(H, 9102, 'KO/TKO', 'L', 'Prelims · R1, 4:00\nPunches', 300), fight(H, 9103, 'KO/TKO', 'L', 'Prelims · R1, 2:00\nPunch', 400), fight(H, 9104, 'KO/TKO', 'L', 'Prelims · R2, 2:30\nElbows', 500, true),
  fight(H, 9105, 'Sub', 'L', 'Prelims · R1, 1:00\nArm Triangle', 600), fight(H, 9106, 'L', 'KO/TKO', 'Prelims · R3, 4:00\nPunches', 700), fight(H, 9107, 'UD', 'L', 'Prelims · R3\n29-28, 29-28, 29-28', 800)];
const game0 = { id: 13304, sport: 'ufc', season: 2023, status: 'scheduled', isClosed: false, dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, context: 'Prelims · MW\n3 Rnd (5-5-5)' };
const rates = (games, list) => ({ statsInfo: { teamId: null, games, categories: ['Striking', 'Grappling'], stats: { Striking: list.slice(0, 5), Grappling: list.slice(5) } } });
const sv = (label, displayLabel, value) => ({ statType: 0, rank: null, label, displayLabel, display: null, value });
const real = (slpm, sapm, acc, def, kd, tda, tdacc, tddef, sub, ft) => [sv('SLpM', 'Sig. Str. Landed / Min', slpm), sv('SApM', 'Sig. Str. Absorbed / Min', sapm), sv('Str. Acc', 'Striking Accuracy', acc), sv('Str. Def', 'Sig. Str. Defense', def), sv('KD Avg', 'Knockdown Avg', kd),
  sv('TD Avg', 'Takedown Avg / 15 Min', tda), sv('TD Acc', 'Takedown Accuracy', tdacc), sv('TD Def', 'Takedown Defense', tddef), sv('Sub Avg', 'Submission Avg / 15 Min', sub), sv('Fight Time', 'Avg. Fight Time', ft)];
const mkD = (o = {}) => ({ game: o.game || game0, live: !!o.live, stats: null, players: { players: [] }, teamIds: [A, H], deep: {}, key: [], feeds: [], plays: o.plays || null, extra: {},
  teamData: [null, { games: o.fa || fa.slice(0, 4) }, { team: T[A] }, null, { games: o.fh || fh.slice(0, 3) }, { team: T[H] }],
  teamFeeds: o.feeds || [{ games: fa.slice(4), ...rates(8, real('2.72', '3.74', '40%', '54%', '0.26', '0.26', '0%', '79%', '0.26', '14:11')) }, { games: fh.slice(3), ...rates(7, real('4.10', '2.60', '52%', '61%', '0.80', '2.40', '48%', '70%', '0.90', '9:30')) }] });
{
  const dd = mkD(), u = S.ufcDistance(dd, game0, tk);
  const fA = 3 / 12, xA = 2 / 12, fB = 5 / 11, xB = 2 / 11, pA = (fA + xB) / 2, pB = (fB + xA) / 2, pD = 1 - Math.min(0.92, pA + pB);
  const finMins = [10 + 5 - (3 + 17 / 60), 5 - (1 + 10 / 60), 5 + 5 - 0.5, 1, 3, 5 + 2.5, 4, 10 + 1], M = finMins.reduce((a, v) => a + v, 0) / finMins.length;
  check('his recent fights and his page\'s together, once each, newest first (8 and 7)', S.ufcFights(dd, 0, game0).length === 8 && S.ufcFights(dd, 1, game0).length === 7 && S.ufcFights(dd, 0, game0)[0].id === fa[0].id);
  check(`P(distance) = 1 − (pA + pB) with finish rates pulled toward 25% by 4 fights: ${(100 * pD).toFixed(1)}%`, Math.abs(u.pDist - pD) < 1e-9 && u.R === 3, u.pDist);
  check(`expected fight time = ${(100 * pD).toFixed(0)}% × 15 + the rest × the mean finish minute (${M.toFixed(2)}) = ${(pD * 15 + (1 - pD) * M).toFixed(2)}`, Math.abs(u.T - (pD * 15 + (1 - pD) * M)) < 1e-9, u.T);
  const h = 1 - Math.pow(pD, 1 / 3);
  check('the line says it all: distance shares, the estimate, each fighter inside it, a finish a round, the expected time and where the rounds come from', clean(u.text) && u.text.includes('Robert Bryczek went the distance 5 of 8 (won inside it: KO/TKO 2; finished 1× — submission 1)') && u.text.includes('Anvarbek Daniyalbekov went the distance 2 of 7 (won inside it: KO/TKO 3, submission 1; finished 1× — KO/TKO 1)')
    && u.text.includes(`the fight goes the distance ~${Math.round(100 * pD)}%`) && u.text.includes(`Robert Bryczek wins inside it ~${Math.round(100 * (1 - pD) * pA / (pA + pB))}%`) && u.text.includes(`a finish in any one round ~${Math.round(100 * h)}%`) && u.text.includes(`expected fight time ~${u.T.toFixed(1)} min of 15 (3 rounds — Real's card: "3 Rnd (5-5-5)")`), u.text);
  const none = S.ufcDistance(mkD({ game: { ...game0, context: 'Prelims · MW' } }), { ...game0, context: 'Prelims · MW' }, tk);
  check('no rounds on the card: 3 assumed, and said so', /3 rounds — 3 assumed: Real doesn't say/.test(none.text));
  const lv = S.ufcDistance(mkD({ live: true, plays: { plays: [{ type: 'Round', period: 1 }, { type: 'Walkout', period: 1 }] } }), game0, tk);
  check('live: Real lists a Round play when a round ends — one done means round 2, and the fight still goes the distance (1 − h)²', lv.text.includes(`RIGHT NOW: round 2 of 3 (1 done) — at the same finish chance a round, a finish in this round ~${Math.round(100 * h)}%, the fight still goes the distance ~${Math.round(100 * Math.pow(1 - h, 2))}%`), lv.text.split('\n').pop());
  check('…and without a Round play there is no RIGHT NOW (the round isn\'t known)', !/RIGHT NOW/.test(S.ufcDistance(mkD({ live: true }), game0, tk).text));
}

// ===================================================================== strikes and takedowns, the layoff, the briefing
{
  const r = S.ufcRates(mkD().teamFeeds[0]);
  check('Real\'s labels read: 2.72 landed and 3.74 absorbed a minute, 40% accuracy, 54% defence, takedowns 0.26 a 15 at 0%, defended 79%, fights 14:11', r.n === 8 && r.slpm === 2.72 && r.sapm === 3.74 && r.acc === 0.4 && r.def === 0.54 && r.tda === 0.26 && r.tdacc === 0 && r.tddef === 0.79 && Math.abs(r.ft - (14 + 11 / 60)) < 1e-9, r);
  check('a debutant\'s page (no numbers) reads as none', S.ufcRates({ statsInfo: { games: 0, stats: [] } }) === null);
  const dd = mkD(), u = S.ufcDistance(dd, game0, tk), t = S.ufcStrikes(dd, game0, tk, u);
  const ra = (2.72 + 2.60) / 2, rb = (4.10 + 3.74) / 2, tdB = 2.40, tdA = 0.26; // (1.84.45, told C: "TD Avg" is what he LANDED a 15 minutes — five fighters' 64 fights counted on Real, exact to the digit —, no tries to be met with a defence)
  check(`tonight: Bryczek (2.72 + 2.60)/2 = ${ra.toFixed(2)} a minute × ${u.T.toFixed(1)} ≈ ${Math.round(ra * u.T)}, Daniyalbekov ${rb.toFixed(2)} ≈ ${Math.round(rb * u.T)}; over 15: ${Math.round(ra * 15)} and ${Math.round(rb * 15)}`,
    t.includes(`Robert Bryczek ~${ra.toFixed(2)} a minute → ~${Math.round(ra * u.T)} significant strikes in ~${u.T.toFixed(1)} expected minutes (~${Math.round(ra * 15)} if it goes the 15 minutes)`) && t.includes(`Anvarbek Daniyalbekov ~${rb.toFixed(2)} a minute → ~${Math.round(rb * u.T)} significant strikes`), t.split('\n').pop());
  check(`takedowns — Real's TD Avg, landed a 15 minutes: Daniyalbekov 2.40 × ${u.T.toFixed(1)}/15 ≈ ${((tdB * u.T) / 15).toFixed(1)}; Bryczek 0.26 → ${((tdA * u.T) / 15).toFixed(1)}`, t.includes(`takedowns ~${((tdB * u.T) / 15).toFixed(1)} (~${((tdB * 15) / 15).toFixed(1)} over 15)`) && t.includes(`takedowns ~${((tdA * u.T) / 15).toFixed(1)} (~${((tdA * 15) / 15).toFixed(1)} over 15)`), t.split('\n').pop());
  const deb = S.ufcStrikes(mkD({ feeds: [mkD().teamFeeds[0], { games: [], statsInfo: { games: 0, stats: [] } }] }), game0, tk, u);
  check('a debutant: his own line says so, and Bryczek\'s rate stands alone', /Anvarbek Daniyalbekov — no UFC numbers on Real/.test(deb) && /Robert Bryczek ~2\.72 a minute \(the other's absorbing unknown: his own rate\)/.test(deb), deb);
  const n0 = Object.keys(S.diag.items || {}).length;
  const odd = S.ufcStrikes(mkD({ feeds: [{ statsInfo: { games: 5, stats: { Striking: [sv('Strikes', 'Strikes', '30')] } } }, { statsInfo: { games: 5, stats: { Striking: [sv('Hits', 'Hits', '12')] } } }] }), game0, tk, u);
  check('labels this doesn\'t know: noted in the problem log once, and no section', odd === null && Object.values(S.diag.items || {}).some(it => /UFC fighter numbers not recognised/.test(it.kind) && /Strikes/.test(it.detail)) && Object.keys(S.diag.items).length === n0 + 1);
  const txt = S.brief({ ...mkD(), feeds: [] });
  check('the briefing: no undefined / NaN', clean(txt), (txt.match(/.{0,50}(undefined|NaN).{0,30}/) || [''])[0]);
  check('GAME FLOW carries the distance line; STRIKES & TAKEDOWNS PER MINUTE follows it', /\nDistance: Robert Bryczek went the distance 5 of 8/.test(sec(txt, 'GAME FLOW')) && /Robert Bryczek — 8 fights: lands 2\.72 significant strikes a minute, absorbs 3\.74, accuracy 40%, defence 54%, knockdown avg 0\.26 · takedowns 0\.26 a 15 min, defends 79% · submission tries 0\.26 a 15 min · his fights last 14:11 on average/.test(sec(txt, 'STRIKES & TAKEDOWNS PER MINUTE')), sec(txt, 'STRIKES & TAKEDOWNS PER MINUTE').slice(0, 300));
  check('FIGHTERS: when each last fought and how it ended', /Robert Bryczek: record 18-8[^\n]*· last fought 2 months ago \([^)]*, lost by UD\)/.test(sec(txt, 'FIGHTERS')) && /Anvarbek Daniyalbekov: record 14-1[^\n]*· last fought 4 months ago \([^)]*, won by UD\)/.test(sec(txt, 'FIGHTERS')), sec(txt, 'FIGHTERS'));
  const lay = S.brief({ ...mkD({ fa: [fight(A, 9009, 'L', 'KO/TKO', 'Main · R2, 1:00\nPunches', 430)], feeds: [{ games: [] }, { games: [] }] }), feeds: [] });
  check('a year or more out: LONG LAYOFF, with the result and round', /last fought 14 months ago \([^)]*, lost by KO\/TKO R2\) — LONG LAYOFF/.test(sec(lay, 'FIGHTERS')), (sec(lay, 'FIGHTERS').match(/Robert Bryczek[^\n]*/) || [''])[0]);
  check('the reading prompt has a UFC bullet naming both, and market_reads ask the UFC questions from the distance line', /· UFC — GAME FLOW's distance line/.test(S.READING_SYSTEM) && /STRIKES & TAKEDOWNS PER MINUTE \(each fighter's career rates on Real/.test(S.READING_SYSTEM) && /UFC: the fight going the distance, each fighter to win inside the distance, a finish in round 1/.test(S.READING_SYSTEM) && /UFC's from GAME FLOW's distance line/.test(S.READING_SYSTEM));
}

// ===================================================================== golf: finishes, RECENT FORM
{
  const f = S.golfFinish;
  check('finishes as Real writes them: "T10" → 10 (made), "1" → 1, "CUT" a missed cut (70), "WD" (70), "MDF" made the cut (70); nothing readable → null',
    f({ position: 'T10' }).pos === 10 && f({ position: 'T10' }).made && f({ position: '1' }).pos === 1 && f({ position: 'CUT' }).pos === 70 && !f({ position: 'CUT' }).made && f({ position: 'WD' }).pos === 70 && f({ position: 'MDF' }).made && f({ position: '' }) === null && f({ positionDisplay: 'T3' }).pos === 3);
  const row = (gameId, position, daysAgo, name) => ({ id: 2e9 + gameId, sport: 'golf', teamId: 312911, playerId: 36689, gameId, position, positionDisplay: position, label: position, rankOrder: 9, gameStatus: 'final', day: new Date(+NOW - daysAgo * 864e5).toISOString().slice(0, 10), dateTime: new Date(+NOW - daysAgo * 864e5).toISOString(), tournamentName: name, roundScores: [67, 70, 67, 67], currentRound: 4, thru: 'F', gameResultLabel: 'D', didNotPlay: false, played: true, homeTeamId: 1, awayTeamId: 2, statValues: [{ type: 2, value: '-11', label: '+/-' }] });
  // a real log's finishes, newest first (Brooks Koepka's 2026 on Real): T10, T67, T28, CUT, CUT, WD, T14, T55 — and tonight's event, still going
  const koepka = ['T10', 'T67', 'T28', 'CUT', 'CUT', 'WD', 'T14', 'T55', 'T11', 'T12'].map((p, k) => row(100 + k, p, 14 + 7 * k, 'Event ' + k));
  const fin = [10, 67, 28, 70, 70, 70, 14, 55], w = fin.map((_, k) => Math.pow(0.8, k)), wavg = fin.reduce((a, v, k) => a + v * w[k], 0) / w.reduce((a, v) => a + v, 0);
  const pl = (id, first, last, rk) => ({ id, sport: 'golf', firstName: first, lastName: last, displayName: `${first} ${last}`, primaryRanking: rk });
  const game = { id: 12026490, sport: 'golf', status: 'inprogress', dateTime: NOW.toISOString(), homeTeamId: 1, awayTeamId: 2 };
  const d = { game, key: [pl(36689, 'Brooks', 'Koepka', 148), pl(1, 'Top', 'Golfer', 3), pl(2, 'New', 'Pro', 60)], feeds: [{ playerBoxScores: [{ ...row(12026490, 'T4', 0, 'Tonight'), gameStatus: 'inprogress' }, ...koepka] }, { playerBoxScores: ['1', 'T3', 'T8', '2', 'CUT', 'T5', '1', 'T20'].map((p, k) => row(200 + k, p, 14 + 7 * k, 'E' + k)) }, { playerBoxScores: ['T30', 'CUT'].map((p, k) => row(300 + k, p, 14 + 7 * k, 'E' + k)) }] };
  const t = S.golfForm(d, game, p => p.displayName);
  check(`Koepka's last 8 (tonight's left out): cuts 5/8, top-10s 1, weighted average finish ${wavg.toFixed(1)} (a missed cut or a withdrawal counts 70; weights 0.8^i)`, t.includes(`Brooks Koepka (#148): T10, T67, T28, MC, MC, WD, T14, T55 — cuts 5/8, top-10s 1, weighted average finish ${wavg.toFixed(1)} (2nd best of the 3 read)`), t);
  check('contenders sorted by it, the leader first; two events only → thin', t.split('\n')[0].startsWith('Top Golfer (#3): 1, T3, T8, 2, MC, T5, 1, T20 — cuts 7/8, top-10s 6') && /New Pro \(#60\): T30, MC — cuts 1\/2, top-10s 0, weighted average finish \d+\.\d \(3rd best of the 3 read\) \(thin\)/.test(t), t.split('\n')[0]);
  const n0 = Object.keys(S.diag.items || {}).length;
  check('a log whose rows carry no finish this can read: noted once, no section', S.golfForm({ game, key: [d.key[0]], feeds: [{ playerBoxScores: [{ ...row(1, '', 3, 'X'), position: null, positionDisplay: null, label: 'Final', gameResultLabel: 'D' }] }] }, game, p => p.displayName) === null && Object.values(S.diag.items || {}).some(it => /Golf finishes not recognised/.test(it.kind)) && Object.keys(S.diag.items).length === n0 + 1);
  const slim = S.golfSlim({ playerBoxScores: [{ ...row(1, 'T3', 3, 'X'), scoreCard: { score: 1 }, emojis: [1], topStats: [1] }], statsInfo: { games: 1 }, perfData: { data: [] } });
  check('the 12-hour copy of a log keeps what the readings use and drops the scorecards, emojis and tags', slim.playerBoxScores[0].position === 'T3' && slim.playerBoxScores[0].roundScores.length === 4 && !('scoreCard' in slim.playerBoxScores[0]) && !('emojis' in slim.playerBoxScores[0]) && slim.statsInfo.games === 1 && slim.perfData === undefined);
  check('the reading prompt has a golf bullet for RECENT FORM', /· Golf — RECENT FORM \(each contender's last events/.test(S.READING_SYSTEM));
}

// ===================================================================== (1.26 review) UFC's "goes the distance" reads: their own kind, graded by the review
{
  const G = load(['gradeReads', 'finalFacts', 'readKind', 'readSettledAt']);
  const names = { a: ['RB', 'Robert Bryczek'], h: ['AD', 'Anvarbek Daniyalbekov'] }, game = { id: 1, sport: 'ufc', status: 'final', awayTeamId: A, homeTeamId: H, awayTeamScore: 0, homeTeamScore: 1 };
  const F = G.finalFacts('ufc', game, null, names, null), W = ['The fight goes the distance', 'Fight to go the distance', 'Going the distance', 'Fight goes to the judges'];
  const pred = { market_reads: [...W.map(m => ({ market: m, probability: 56 })), { market: 'Robert Bryczek to win inside the distance', probability: 25 }] };
  const reviewed = [1, 2, 3, 4, 5].map(i => ({ ref: 'M' + i, result: i <= 4 ? 'yes' : 'no', actual: 'went to the judges' }));
  const pre = G.gradeReads(pred, 'ufc', F, reviewed, null), live = G.gradeReads(pred, 'ufc', F, reviewed, { sc: [0, 0], pnum: 2, REG: 0, names });
  check('UFC: "goes / go / going the distance", "to the judges" are one kind — "goes the distance", never tennis\'s "deciding set" — and the review\'s yes stands, pre-game', pre.slice(0, 4).every(x => x.kind === 'goes the distance' && x.result === 'yes' && x.by === 'review') && pre[4].kind === 'other', pre.map(x => [x.market, x.kind, x.result]));
  check('…in-game (round 2) too: a fight still going hasn\'t settled the distance question — graded by the review, not thrown away as "unknown"', live.slice(0, 4).every(x => x.kind === 'goes the distance' && x.result === 'yes') && !G.readSettledAt('The fight goes the distance', 'ufc', { sc: [0, 0], pnum: 2, REG: 0, names }), live.map(x => [x.market, x.kind, x.result]));
  check('…tennis keeps its rows: "the match goes the distance" is still the deciding set there, and a kind with no sport given reads as before', G.readKind('The match goes the distance', 'tennis') === 'deciding set' && G.readKind('The fight goes the distance') === 'deciding set' && G.readKind('Going the distance', 'nba') === 'other');
}

// ===================================================================== FIX_BUILT
check('the misses\' asks map to the new UFC and golf sections (since 2), not in other sports',
  S.fixCover('DISTANCE PROBABILITY', 'ufc') === 'GAME FLOW' && S.fixCover('METHOD OF VICTORY', 'ufc') === 'GAME FLOW' && S.fixCover('SIGNIFICANT STRIKES PER MINUTE', 'ufc') === 'STRIKES & TAKEDOWNS PER MINUTE' && S.fixCover('TAKEDOWN DEFENSE', 'ufc') === 'STRIKES & TAKEDOWNS PER MINUTE'
  && S.fixCover('LAYOFF', 'ufc') === 'FIGHTERS' && S.fixCover('RECENT FORM', 'golf') === 'RECENT FORM' && S.fixCover('WEIGHTED AVERAGE FINISH', 'golf') === 'RECENT FORM' && S.fixCover('LAYOFF', 'nba') === null && S.fixCover('RECENT FORM', 'nba') === null);

// ===================================================================== collect(): UFC reads each fighter's page; golf reads the field's top 20 (+ props) once in 12 hours
const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
(async () => {
  for (const sport of ['ufc', 'golf']) {
    const store = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test' } }, asked = [], methods = new Set();
    const field = Array.from({ length: 40 }, (_, k) => ({ id: 50000 + k, sport: 'golf', teamId: k % 3 ? 312911 : 999, firstName: 'G', lastName: 'Player' + k, primaryRanking: 40 - k, injuryStatus: null }));
    const fetch = async (url, init = {}) => {
      skew += 250; methods.add(String(init.method || 'GET').toUpperCase());
      const u = new URL(url), p = u.pathname; asked.push(p + u.search); let body = {};
      if (p === `/games/1/sport/${sport}/light`) body = { game: sport === 'ufc' ? { ...game0, id: 1, dateTime: new Date(realNow() + 3600e3).toISOString() } : { id: 1, sport: 'golf', season: 2026, status: 'scheduled', isTournament: true, dateTime: new Date(realNow() + 3600e3).toISOString(), homeTeamId: 1, awayTeamId: 2 } };
      else if (p === '/games/1/sport/golf/players') body = { players: field };
      else if (p === '/odds/markets' && sport === 'golf') body = { groups: [{ playerId: 50005 }] }; // (which golfers have a prop — the existing read for the picks step)
      else if (/\/teams\/\d+\/sport\/ufc\/seasonfeed$/.test(p)) body = { games: [], statsInfo: { games: 4, stats: { Striking: real('2.72', '3.74', '40%', '54%', '0.26', '0.26', '0%', '79%', '0.26', '14:11').slice(0, 5) } } };
      else if (/\/players\/\d+\/sport\/golf\/seasonfeed$/.test(p)) body = { playerBoxScores: [{ gameId: 7, position: 'T3', gameStatus: 'final', dateTime: new Date(realNow() - 9 * 864e5).toISOString(), scoreCard: { big: 'x'.repeat(100) } }], statsInfo: { games: 1, stats: [] } };
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) };
    };
    const R = load(['collect', 'wrappedFetch'], store, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    const d1 = await R.collect(1, sport, () => {});
    if (sport === 'ufc') {
      const sf = asked.filter(x => /\/teams\/\d+\/sport\/ufc\/seasonfeed$/.test(x));
      check('UFC: each fighter\'s page is read once (2 GETs, no season in the address — Real\'s own fighter page reads it so), and its rates reach the briefing\'s data', sf.length === 2 && sf.includes(`/teams/${A}/sport/ufc/seasonfeed`) && sf.includes(`/teams/${H}/sport/ufc/seasonfeed`) && d1.teamFeeds[0].statsInfo.games === 4, sf);
    } else {
      const logs = () => asked.filter(x => /\/players\/\d+\/sport\/golf\/seasonfeed$/.test(x)).map(x => +x.split('/')[2]);
      const l1 = logs(), top = field.slice().sort((p, q) => p.primaryRanking - q.primaryRanking).slice(0, S.GOLF_KEY).map(p => p.id);
      check(`golf: the field's top ${S.GOLF_KEY} by ranking (not nine a flag) plus the golfer with a prop — 21 logs`, l1.length === 21 && top.every(id => l1.includes(id)) && l1.includes(50005) && d1.key.length === 21, { n: l1.length });
      check('…each kept for 12 hours without its scorecards', (() => { const c = JSON.parse(store[`gfeed:${top[0]}`]); return c && c.at > 0 && c.v.playerBoxScores[0].position === 'T3' && !('scoreCard' in c.v.playerBoxScores[0]); })());
      asked.length = 0; const d2 = await R.collect(1, sport, () => {});
      check('golf: the next reading within 12 hours reads none of them again, and still has every log', !logs().length && d2.feeds.filter(f => f && f.playerBoxScores).length === 21, logs().length);
      skew += 13 * 3600e3; asked.length = 0; await R.collect(1, sport, () => {});
      check('…and after 12 hours they are read again', logs().length === 21, logs().length);
    }
    check(`${sport}: GET only`, methods.size === 1 && methods.has('GET'), [...methods]);
  }
  done();
})();
