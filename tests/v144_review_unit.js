// 1.44 — the review's findings on the readings of the report after 1.42, each failing on the build before them (6cd146a): soccer's CARDS
// BY SCORE & POSSESSION, LATE CHASE & COLLAPSE and SHOTS ON TARGET & SAVES, hockey's ONE-GOAL GAMES LATE and Real's all-zero box, basketball's
// ROTATION LATELY, HOT & COLD STARTS, FOULS & FREE THROWS, TURNOVER BATTLE & SLOW FOES and FIRST QUARTERS. Plain Node.
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = txt => !/NaN|Infinity|undefined|\[object/.test(txt);
const ODDS = /spread|overunder|moneyline|odds|line$|price/i, oddsRead = new Set();
const watch = o => new Proxy(o, { get(t, k) { if (typeof k === 'string' && ODDS.test(k)) oddsRead.add(k); return t[k]; } });

const S = load(['askedReadings', 'stateReadings', 'pbpSummary', 'diag', 'playMinute'], {});
const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const NOW = new Date('2026-12-02T23:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
const metaRow = (id, t, home, us, them, ago, sport, opp = 900 + id) => watch({ id, sport, season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t,
  homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? T[t] : { id: opp, key: 'O' + opp }, awayTeam: home ? { id: opp, key: 'O' + opp } : T[t], pointSpread: -6.5, overUnder: 221.5, awayMoneyline: 150, homeMoneyline: -170 });
const mkD = (sport, o = {}) => { const metas = o.metas || [], of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport, season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: o.period ?? 0, periodName: o.periodName ?? '',
    timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: o.trs ?? 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: o.deep || {}, key: o.key || [], feeds: o.feeds || [], players: { players: o.players || [] }, extra: { pastTalk: {}, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] }; };
const asked = (d, pools = {}) => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools }); return L.join('\n'); };
const crashed = () => Object.values(S.diag.items || {}).filter(it => /crashed/i.test(it.kind)).map(it => it.detail);

// a basketball timeline in flowSummary's shape from each side's points in the 16 steps of regulation (`mine` / `theirs` for side `tid`)
const tlOf = (id, tid, home, mine, theirs, ago, o = {}) => { const cm = [[0, 0]]; for (let k = 0; k < 16; k++) cm.push([cm[k][0] + mine[k], cm[k][1] + theirs[k]]);
  const tl = cm.map(x => (home ? [x[1], x[0]] : [x[0], x[1]])), fin = o.ot ? [tl[16][0] + o.ot[0], tl[16][1] + o.ot[1]] : tl[16];
  return { a: home ? o.opp ?? 900 + id : tid, h: home ? tid : o.opp ?? 900 + id, t: days(ago), lab: o.ot ? ['1st', '2nd', '3rd', '4th', 'OT'] : ['1st', '2nd', '3rd', '4th'], cum: [0, 4, 8, 12, 16].map(k => tl[k]).concat(o.ot ? [fin] : []), fin, tl, ...(o.ot ? { fv: 1 } : {}) }; }; // (fv: a summary made since 1.25's regulation fix — an older one with an overtime stays out of the league pool)
const q4 = parts => { const s = parts.flatMap(([f, a]) => [0, 1, 2, 3].map(() => [f / 4, a / 4])); return [s.map(x => x[0]), s.map(x => x[1])]; }; // quarters → 16 steps
const state = (d, pools = {}) => { const L = []; S.stateReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools }); return L.join('\n'); };

(async () => {
  // ===================================================================== soccer: CARDS BY SCORE & POSSESSION
  {
    let seq = 0;
    const play = (team, type, per, min, add = 0, o = {}) => ({ id: ++seq, sequence: seq, teamId: team, type, period: per, timeRemainingMinutes: min, timeRemainingSeconds: add, points: type === 'Goal' ? 1 : 0, distance: 16, label: o.label || (type === 'Card' ? 'Yellow Card' : 'shot'), tags: [], primaryPlayerId: o.by || 5001, awayTeamScore: o.sc?.[0], homeTeamScore: o.sc?.[1] });
    // four matches level to the 90th: ATA scores at 90'+1, an ATA player booked at 90'+3 (ATA ahead then); two with ATA ahead from the 10th, no card
    const pbp = {};
    for (let i = 0; i < 4; i++) pbp[100 + i] = S.pbpSummary({ game: { id: 100 + i, awayTeamId: A, homeTeamId: 900 + i, status: 'final', isClosed: true }, plays: [
      play(A, 'ShotOffTarget', 1, 20, 0, { sc: [0, 0] }), play(A, 'Goal', 2, 90, 1, { sc: [1, 0] }), play(A, 'Card', 2, 90, 3, { sc: [1, 0], by: 5002 })] }, 'soccer');
    for (let i = 4; i < 6; i++) pbp[100 + i] = S.pbpSummary({ game: { id: 100 + i, awayTeamId: A, homeTeamId: 900 + i, status: 'final', isClosed: true }, plays: [
      play(A, 'Goal', 1, 10, 0, { sc: [1, 0] }), play(A, 'ShotOffTarget', 2, 60, 0, { sc: [1, 0] })] }, 'soccer');
    const cs = sec(asked(mkD('soccer', { extra: { pbp } })), 'CARDS BY SCORE & POSSESSION'), line = cs.split('\n').find(l => /^ATA/.test(l)) || '';
    check('review: CARDS BY SCORE — a card in added time after an added-time goal is the lead\'s (4 cards ahead, none level)', /ahead [1-9]/.test(line) && !/level [1-9]/.test(line), line);
    // ATA scores at 30:10, an ATA player booked at 30:50 — ahead 1-0 to the end: every card ahead
    const pb2 = {};
    for (let i = 0; i < 4; i++) pb2[200 + i] = S.pbpSummary({ game: { id: 200 + i, awayTeamId: A, homeTeamId: 950 + i, status: 'final', isClosed: true }, plays: [
      play(A, 'Goal', 1, 30, 10, { sc: [1, 0] }), play(A, 'Card', 1, 30, 50, { sc: [1, 0], by: 5002 }), play(A, 'ShotOffTarget', 2, 80, 0, { sc: [1, 0] })] }, 'soccer');
    const l2 = sec(asked(mkD('soccer', { extra: { pbp: pb2 } })), 'CARDS BY SCORE & POSSESSION').split('\n').find(l => /^ATA/.test(l)) || '';
    check('review: …a card in the same minute as an earlier goal is counted after it (ahead, never level)', /ahead [1-9]/.test(l2) && !/level [1-9]/.test(l2), l2);
    // a match that went to extra time is left out of the count as it is of the numbers: "(last 4 play by play)", never 5
    const pb3 = { ...pb2, 299: { ...pb2[200], P: 3 } };
    const l3 = sec(asked(mkD('soccer', { extra: { pbp: pb3 } })), 'CARDS BY SCORE & POSSESSION').split('\n').find(l => /^ATA/.test(l)) || '';
    check('review: …a match past 90 minutes is no part of "(last N play by play)"', /ATA \(last 4 play by play\)/.test(l3), l3);
  }

  // ===================================================================== soccer: LATE CHASE & COLLAPSE
  {
    const sums = {}, per = { [A]: [], [H]: [] }, metas = [], deep = {};
    const ev = (side, min) => [min, side, min <= 45 ? 1 : 2, 'G', null];
    for (let i = 0; i < 6; i++) { const id = 300 + i; sums[id] = { a: A, h: 900 + id, t: days(i + 1), lab: ['H1', 'H2'], cum: [], fin: [0, 1], ev: [ev('h', 20)] }; per[A].push(String(id)); metas.push(metaRow(id, A, false, 0, 1, i + 1, 'soccer'));
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ sot: 4, yellow: 2, pos: 45 }) }, { teamId: 900 + id, statValues: sv({ sot: 5, yellow: 1, pos: 55 }) }] }, playerBoxScores: [], metadata: {} }; }
    const pl = (id, nm, o) => ({ teamId: A, playerId: id, player: { id, firstName: 'P', lastName: nm }, position: 'M', statValues: sv({ min: 70, yellow: o.y, red: o.r }) });
    const stats = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ sot: 3, pos: 60, red: 1 }), subMinutes: {} }, { teamId: H, statValues: sv({ sot: 5, pos: 40 }) }] }, playerBoxScores: [pl(1, 'Red', { y: 2, r: 1 }), pl(2, 'Ok', { y: 1, r: 0 })] };
    const flow = { sched: {}, perTeam: per, sums };
    const tn = t => (t.split('\n').find(l => /^TONIGHT/.test(l)) || '');
    const lv = tn(sec(asked(mkD('soccer', { live: true, period: 2, trm: 70, score: [0, 1], flow, metas, stats })), 'LATE CHASE & COLLAPSE'));
    check('review: LATE CHASE live — a player sent off is never "booked and still on"', /booked and still on: P Ok \(/.test(lv) && !/P Red/.test(lv), lv);
    const lv2 = tn(sec(asked(mkD('soccer', { live: true, period: 2, trm: 70, score: [0, 1], flow, metas, stats: { gameBoxScore: { teamBoxScores: [] }, playerBoxScores: [] } })), 'LATE CHASE & COLLAPSE'));
    check('review: …with no player rows in Real\'s live box it says nothing of bookings (never "nobody on it booked yet")', /^TONIGHT: ATA behind 0-1/.test(lv2) && !/booked/.test(lv2), lv2);
    // the 2nd half's added time (90'+3 reads 90.05): the three soccer TONIGHT lines stay; extra time (period 3) has none
    for (const [trm, trs, w] of [[88, 0, "88'"], [90, 3, "90'+3"]]) {
      const t = asked(mkD('soccer', { live: true, period: 2, trm, trs, score: [0, 1], flow, metas, deep, stats }));
      const have = ['LATE CHASE & COLLAPSE', 'CARDS BY SCORE & POSSESSION', 'SHOTS ON TARGET & SAVES'].filter(n => sec(t, n).split('\n').some(l => /^TONIGHT/.test(l)));
      check(`review: soccer's TONIGHT lines at ${w} — LATE CHASE, CARDS BY SCORE and SHOTS ON TARGET all there`, have.length === 3, have);
    }
    const tE = asked(mkD('soccer', { live: true, period: 3, trm: 100, trs: 0, score: [1, 1], flow, metas, deep, stats }));
    check('review: …in extra time none of them', !['LATE CHASE & COLLAPSE', 'CARDS BY SCORE & POSSESSION', 'SHOTS ON TARGET & SAVES'].some(n => sec(tE, n).split('\n').some(l => /^TONIGHT/.test(l))));
    // the league line: a side behind at 75' with no shot all match is a side with fewer than 5 late shots
    const z = () => [0, 0, 0, 0, 0], st = () => ({ m: [0, 0, 90, 0, 0], s: z(), o: z(), x: z(), g: z() }), pool = [];
    for (let i = 0; i < 40; i++) { const kind = i < 10 ? 'hi' : i < 20 ? 'lo' : 'none', scored = kind === 'hi' && i < 5;
      pool.push({ a: 5000 + i, h: 6000 + i, P: 2, rf: [scored ? 1 : 0, 1], cf: [0, 0], sn: [[15, 0, 1, 0, 0], [30, 0, 1, 0, 0], [45, 0, 1, 0, 0], [60, 0, 1, 0, 0], [75, 0, 1, 0, 0]], gl: [], st: { a: st(), h: st() },
        x: { a: kind === 'none' ? {} : { q: [0, 0, 0, 0, 0, kind === 'hi' ? 6 : 2] }, h: { q: [1, 1, 1, 1, 1, 1] } } }); }
    const lg = sec(asked(mkD('soccer'), { pbp: pool }), 'LATE CHASE & COLLAPSE').split('\n').find(l => /^All soccer/.test(l)) || '';
    check('review: LATE CHASE league — sides with no shot count among "with fewer" (30), never left out', /with 5\+ shots in the last 15 minutes it scored in 50% \(10\), with fewer in 0% \(30\)/.test(lg), lg);
  }

  // ===================================================================== soccer: SHOTS ON TARGET & SAVES — two keepers in a match
  {
    const metas = [], deep = {};
    for (let i = 0; i < 6; i++) { const id = 400 + i, two = i < 2; metas.push(metaRow(id, A, false, 1, 1, i + 1, 'soccer'));
      const kp = (pid, nm, save, min) => ({ teamId: A, playerId: pid, player: { id: pid, firstName: 'K', lastName: nm }, position: 'G', statValues: sv({ save, min, ga: 1 }) });
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ sot: 4, yellow: 1, pos: 50 }) }, { teamId: 900 + id, statValues: sv({ sot: 7, yellow: 1, pos: 50 }) }] },
        playerBoxScores: two ? [kp(801, 'Starter', 0, 20), kp(802, 'Backup', 6, 70)] : [kp(801, 'Starter', 6, 90)], metadata: {} }; }
    const kl = sec(asked(mkD('soccer', { metas, deep })), 'SHOTS ON TARGET & SAVES').split('\n').find(l => /^\s+its keeper/.test(l)) || '';
    check('review: SHOTS ON TARGET & SAVES — a match with two keepers counts both keepers\' saves (6 of 7 every match: 6.0 at 6+, 0.86 a shot on target)', /6\+ on target against \(6\) 6\.0 saves — saves run about 0\.86 a shot on target/.test(kl) && /K Backup|K Starter/.test(kl), kl);
  }

  // ===================================================================== hockey: ONE-GOAL GAMES LATE — level at the end of regulation is level, never a regulation win
  {
    const ev = (side, min) => [null, side, Math.min(3, Math.floor(min / 20) + 1), 'G', (min % 20) / 20];
    const sums = {}, per = { [A]: [], [H]: [] };
    for (let i = 0; i < 6; i++) { const id = 500 + i; sums[id] = { a: 900 + id, h: H, t: days(i + 1), lab: ['P1', 'P2', 'P3'], cum: [], fin: [1, 2], ev: [ev('a', 30), ev('h', 45), ev('h', 50)] }; per[H].push(String(id)); }
    const og = sec(asked(mkD('nhl', { flow: { sched: {}, perTeam: per, sums } })), 'ONE-GOAL GAMES LATE');
    check('review: ONE-GOAL GAMES LATE — six comebacks won 2-1 in regulation are none level at the end of regulation (none to overtime), all ahead by then',
      /down one with 25 minutes left in 6: level at the end of regulation \(overtime\) in 0, ahead by then in 6, won 6/.test(og), og);
  }

  // ===================================================================== hockey: Real's all-zero box is no game (SHOT VOLUME, PENALTIES, HITS, BIG NIGHTS)
  {
    const metas = [], deep = {};
    for (let i = 0; i < 6; i++) { const id = 700 + i, zero = i === 0; metas.push(metaRow(id, H, true, 4, 2, i + 1, 'nhl'));
      const sk = (pid, nm, p) => ({ teamId: H, playerId: pid, player: { id: pid, firstName: 'S', lastName: nm }, position: 'C', statValues: sv({ goal: zero ? 0 : p, ast: 0, pts: zero ? 0 : p, sog: zero ? 0 : 3, hits: zero ? 0 : 2, 'pp toi': '0:00', toi: zero ? '0:00' : '18:00' }) });
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: H, statValues: sv(zero ? { sog: 0, pim: 0, ppo: 0, hits: 0, blks: 0 } : { sog: 32, pim: 10, ppo: 3, hits: 22, blks: 14 }) }, { teamId: 900 + id, statValues: sv(zero ? { sog: 0, pim: 0, ppo: 0, hits: 0, blks: 0 } : { sog: 30, pim: 8, ppo: 4, hits: 22, blks: 12 }) }] },
        playerBoxScores: [sk(1, 'One', 2), sk(2, 'Two', 1), sk(3, 'Three', 1), sk(4, 'D4', 0), sk(5, 'D5', 0), sk(6, 'D6', 0)], metadata: {} }; }
    const txt = asked(mkD('nhl', { metas, deep })), sv2 = sec(state(mkD('nhl', { metas, deep })), 'SHOT VOLUME & SCORE STATE');
    const pp = sec(txt, 'PENALTIES & POWER PLAYS'), hi = sec(txt, 'HITS, PACE & SCORE STATE'), bn = sec(txt, 'BIG NIGHTS & TOP-LINE POINTS');
    check('review: SHOT VOLUME & SCORE STATE — an all-zero box is no game (last 5, never a 0 among the shots allowed)', /last 5: shots allowed newest first 30, 30, 30, 30, 30 — held the other side under 25 in 0/.test(sv2) && !/last 6/.test(sv2), sv2.split('\n').filter(l => /last \d/.test(l)).join(' | '));
    check('review: PENALTIES & POWER PLAYS — …no game of 0 penalty minutes (the game\'s total 18.0, newest first 18 ×5)', /LEC \(last 5 read in full\)/.test(pp) && /the game's total 18\.0/.test(pp) && !/newest first 0/.test(pp), pp.split('\n').filter(l => /LEC/.test(l)).join(' | '));
    check('review: HITS — …no game of 0 hits ("0 under 30")', /the game's total hits newest first 44, 44, 44, 44, 44 \(5 of 5 at 40\+, 0 under 30\)/.test(hi), hi.split('\n').filter(l => /newest first/.test(l)).join(' | '));
    check('review: BIG NIGHTS — …no game of 0 points (the last 5 read in full)', /its skaters' points in the last 5 read in full/.test(bn), bn.split('\n').filter(l => /points in the last/.test(l)).join(' | '));
  }

  // ===================================================================== basketball (the third part of the review)
  {
    // ROTATION LATELY: a game Real has no stats for is still a game played — no false break, no false "days since"
    const rot = (ago, zeroAt) => { const deep = {}, metas = [];
      const pl = (id, nm, o) => ({ teamId: A, playerId: id, player: { id, firstName: 'P', lastName: nm }, position: 'G', started: o.st ? 1 : 0, statValues: sv({ min: o.min, fg: o.fg, '3fg': '0/0', fts: '0/0', pts: o.pts, reb: 4 }) });
      ago.forEach((a, i) => { const id = 200 + i, zero = a === zeroAt;
        const rows = [1, 2, 3, 4, 5].map(k => pl(500 + k, String(k), zero ? { st: 1, min: 0, fg: '0/0', pts: 0 } : { st: 1, min: 32, fg: '5/10', pts: 12 }));
        rows.push(pl(506, '6', zero ? { min: 0, fg: '0/0', pts: 0 } : { min: 15, fg: '2/5', pts: 4 }));
        deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ fg: zero ? '0/0' : '27/55', to: zero ? 0 : 12, reb: zero ? 0 : 40 }) }, { teamId: 900 + id, statValues: sv({ fg: zero ? '0/0' : '30/60', to: zero ? 0 : 12, reb: zero ? 0 : 40 }) }] }, playerBoxScores: rows, metadata: {} };
        metas.push(metaRow(id, A, false, 100, 95, a, 'nba')); });
      return sec(asked(mkD('nba', { deep, metas })), 'ROTATION LATELY'); };
    const r1 = rot([1, 8, 9, 10, 11, 12, 13, 14], 1);
    check('review: ROTATION LATELY — its newest game an all-zero box (played a day ago): no "8 days since its last game", no false break', /# ROTATION LATELY/.test(r1) && !/TONIGHT: \d+ days since/.test(r1), r1.split('\n').slice(2).join(' | '));
    const r2 = rot([1, 3, 5, 9, 13, 15, 17, 19], 9);
    check('review: …an all-zero box mid-season: its 4-day gaps never read as "a break of 7+ days"', /# ROTATION LATELY/.test(r2) && !/after a break of 7\+ days/.test(r2), r2.split('\n').slice(2).join(' | '));
    const r3 = rot([1, 2, 3, 12, 13, 14, 15, 16], -1);
    check('review: …a real 9-day break is still found', /after a break of 7\+ days \(1\): 9 days off/.test(r3), r3.split('\n').slice(2).join(' | '));

    // HOT & COLD STARTS: the share of the gap kept is measured against the 2nd halves after an ordinary 1st half — no carry is 0%, at 6 and 12 games
    const arr = (h1, h2) => [h1 / 2, h1 / 2, h2 / 2, h2 / 2];
    const summ = (id, hot) => ({ a: A, h: 900 + id, P: 4, ended: true, S: { a: { pts: arr(50, 50), fgm: arr(hot ? 22 : 18, 18), fga: arr(40, 40), tpm: arr(hot ? 9 : 5, 5), tpa: arr(14, 14) }, h: { pts: arr(50, 50), fgm: arr(18, 18), fga: arr(40, 40), tpm: arr(5, 5), tpa: arr(14, 14) } } });
    for (const n of [6, 12]) { const pbp = {}; for (let i = 0; i < n; i++) pbp[300 + i] = summ(300 + i, i < 2);
      const hc = sec(asked(mkD('nba', { extra: { pbp } })), 'HOT & COLD STARTS');
      check(`review: HOT & COLD STARTS (${n} games) — a side whose 2nd halves never move keeps 0% of a hot 1st half's gap, from three and from the field`, /64% → 36% after the break \(0% of the gap kept/.test(hc) && /55% → 45% after the break \(0% of the gap kept/.test(hc), hc.split('\n').slice(2, 4).join(' | ')); }

    // HOT & COLD and TURNOVER BATTLE live, nothing on file: no TONIGHT line on its own
    const now = { a: A, h: H, P: 4, ended: false, S: { a: { pts: arr(60, 10), fgm: arr(24, 4), fga: arr(40, 8), tpm: arr(8, 1), tpa: arr(14, 3) }, h: { pts: arr(40, 10), fgm: arr(16, 4), fga: arr(40, 8), tpm: arr(3, 1), tpa: arr(14, 3) } } };
    const st7 = { gameBoxScore: { periods: [], teamBoxScores: [{ teamId: A, statValues: sv({ to: 7 }) }, { teamId: H, statValues: sv({ to: 9 }) }] }, playerBoxScores: [{ teamId: A, playerId: 1, player: { id: 1, firstName: 'Ray', lastName: 'Allen' }, statValues: sv({ min: '20:00', pts: 18, fg: '7/9' }) }] };
    const lt = asked(mkD('nba', { live: true, period: 3, periodName: '3rd', trm: 8, score: [80, 60], stats: st7, extra: { pbpNow: now } }));
    check('review: HOT & COLD STARTS and TURNOVER BATTLE live with nothing on file — no section (never a TONIGHT line pointing at rows that aren\'t there)', !/# HOT & COLD STARTS/.test(lt) && !/# TURNOVER BATTLE/.test(lt));

    // FOULS & FREE THROWS: its 10+ wins (26 of 32 from the line) and 10+ losses (12 of 16) each named — never filed under "otherwise"
    { const deep = {}, metas = [];
      for (let i = 0; i < 6; i++) { const id = 250 + i, won = i < 3, pr = (t, pid) => ({ teamId: t, playerId: pid, player: { id: pid, firstName: 'Q', lastName: String(pid) }, position: 'G', statValues: sv({ min: 30, fg: '5/10', pts: 12, pf: 4 }) });
        deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: H, statValues: sv({ fg: '33/70', fts: won ? '26/32' : '12/16' }) }, { teamId: 900 + id, statValues: sv({ fg: '35/72', fts: '12/16' }) }] }, playerBoxScores: [pr(H, 650), pr(900 + id, 660)], metadata: {} };
        metas.push(metaRow(id, H, true, won ? 110 : 90, won ? 98 : 102, i + 1, 'nba')); }
      const fo = sec(asked(mkD('nba', { deep, metas })), 'FOULS & FREE THROWS FOR AND AGAINST');
      check('review: FOULS & FREE THROWS — its wins by 10+ and its losses by 10+ each with their own free throws (26.0 of 32.0, 12.0 of 16.0)', /in its losses by 10\+ \(3\) 12\.0 made of 16\.0 tried, in its wins by 10\+ \(3\) 26\.0 made of 32\.0 tried/.test(fo), fo.split('\n').slice(2).join(' | '));
      const R = String(load(['READING_SYSTEM'], {}).READING_SYSTEM);
      check('review: …READING_SYSTEM never says the other side fouls late in this side\'s losses', !/losses by 10\+ \(the other side fouling late\)/.test(R) && /one-sided losses and wins \(10\+\)/.test(R)); }

    // TURNOVER BATTLE: a box with no steals column says nothing of live-ball turnovers (never "0% were the other side's steals")
    { const deep = {}, metas = [];
      for (let i = 0; i < 8; i++) { const id = 200 + i, pr = (t, pid) => ({ teamId: t, playerId: pid, player: { id: pid, firstName: 'P', lastName: String(pid) }, position: 'G', statValues: sv({ min: 30, fg: '5/10', pts: 12 }) });
        deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ fg: '33/70', to: 14 }) }, { teamId: 900 + id, statValues: sv({ fg: '35/72', to: 12 }) }] }, playerBoxScores: [pr(A, 501), pr(900 + id, 601)], metadata: {} };
        metas.push(metaRow(id, A, false, 100, 95, i + 1, 'nba')); }
      const t = sec(asked(mkD('nba', { deep, metas })), 'TURNOVER BATTLE & SLOW FOES');
      check('review: TURNOVER BATTLE — no steals column: the turnover line, but no "% were the other side\'s steals" and no MATCHUP', /ATA \(last 8 read in full\): turnovers 14\.0 a game/.test(t) && !/were the other side's steals/.test(t) && !/^MATCHUP/m.test(t), t.split('\n').slice(2).join(' | ')); }

    // TURNOVER BATTLE's slow foes: tonight's opponent measured as the rows measure each opponent (its games without this side)
    { const metas = [], sums = {}; let sid = 7000;
      for (let i = 0; i < 6; i++) { const opp = 901 + i; metas.push(metaRow(100 + i, A, false, 100, 95, i + 1, 'nba', opp));
        for (let k = 0; k < 3; k++) { sums[sid] = { a: opp, h: 5000 + sid, t: days(20 + k), fin: [i < 3 ? 90 : 110, i < 3 ? 90 : 110], tl: [[0, 0]] }; sid++; } }
      for (let k = 0; k < 4; k++) { sums[sid] = { a: H, h: 6000 + k, t: days(30 + k), fin: [90, 90], tl: [[0, 0]] }; sid++; }
      for (let k = 0; k < 3; k++) { sums[sid] = { a: H, h: A, t: days(40 + k), fin: [125, 125], tl: [[0, 0]] }; sid++; }
      const t = sec(asked(mkD('nba', { metas, flow: { sched: {}, perTeam: {}, sums } })), 'TURNOVER BATTLE & SLOW FOES');
      check('review: …TONIGHT\'s opponent LEC\'s games without ATA total 180.0 — as slow as that third', /TONIGHT's opponent LEC's games total 180\.0 — as slow as that third/.test(t), t.split('\n').slice(2).join(' | ')); }

    // FIRST QUARTERS: never behind after the 1st quarter — the wins when ahead still say "won"
    { const sums = {}, per = { [A]: [], [H]: [] }, add = (id, parts, ago) => { const [m, t] = q4(parts); sums[id] = tlOf(id, A, false, m, t, ago); per[A].push(String(id)); };
      for (let i = 1; i <= 4; i++) add(i + 40, [[30, 22], [25, 25], [25, 25], [25, 25]], i);
      for (let i = 5; i <= 7; i++) add(i + 40, [[25, 25], [25, 30], [25, 25], [25, 25]], i);
      const fq = sec(asked(mkD('nba', { flow: { sched: {}, perTeam: per, sums }, metas: Object.keys(sums).map((id, i) => metaRow(+id, A, false, 100, 100, i + 1, 'nba')) })), 'FIRST QUARTERS');
      check('review: FIRST QUARTERS — never behind: "ahead after the 1st quarter it won 4 of 4", never a bare "ahead 4 of 4"', /on average · ahead after the 1st quarter it won 4 of 4/.test(fq) && !/, ahead 4 of 4/.test(fq), (fq.split('\n')[2] || '')); }
  }

  check('no reading section crashed anywhere in this test', !crashed().length, crashed());
  done();
})();
