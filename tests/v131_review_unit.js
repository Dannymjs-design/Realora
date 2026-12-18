// 1.31 — the review's findings on the readings the misses asked for, each with the case that showed it (every check here fails on the
// build before the fixes): RUNS & BIG QUARTERS' swing (bn) over every stretch, SCORING FLOOR's defences never judged by the game being
// measured, FRONTCOURT / FOULS without a box Real has no stats for, college rebounds from the team box, SHOT SHARE TONIGHT with no shots
// on file, the newest 20 timelines (PERIOD ENDS, LEADS & HOW EACH SIDE HOLDS THEM), LATE IN A LEVEL MATCH's on-target counts (a side with
// none, extra time), the eleven posted before kick-off, HITS / FOULS paces in overtime, HALF-TIME CHANGES without substitution minutes,
// RETURN FROM TIME OFF in-game, the two headings the learner keys whole, the learner's mark after an older tab's write, the NFL-only alias,
// and the prompts' wording.
//   node tests/v131_review_unit.js
const { load, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git'); // (1.70.0: a commit this checkout lacks fails in a shallow clone — tests/_git.js)

const S = load(['askedReadings', 'pbpSummary', 'pbpExtras', 'diag', 'stateExtras', 'goalsOf', 'noteFix', 'fixBuilt', 'fixCover', 'briefSections', 'FIX_BUILT_V', 'READING_SYSTEM']);
const A = 11, H = 22;
const T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } };
const tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const NOW = new Date('2026-12-02T23:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
const metaRow = (id, t, home, us, them, ago, o = {}) => ({ id, sport: o.sport || 'nba', season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : o.opp ?? 900 + id, awayTeamId: home ? o.opp ?? 900 + id : t,
  homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? T[t] : { id: o.opp ?? 900 + id, key: 'O' + (o.opp ?? 900 + id) }, awayTeam: home ? { id: o.opp ?? 900 + id, key: 'O' + (o.opp ?? 900 + id) } : T[t] });
const mkD = (sport, o = {}) => {
  const metas = o.metas || [], of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport, season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: o.period ?? 0, periodName: o.periodName ?? '',
    timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: o.trs ?? 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: o.deep || {}, key: o.key || [], feeds: o.feeds || [], players: { players: o.players || [] }, extra: { pastTalk: {}, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] };
};
const asked = (d, pools = {}) => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools }); return L.join('\n'); };
const crashed = () => Object.values(S.diag.items || {}).filter(x => /crashed/i.test(x.kind)).map(x => x.detail);

// ── 1. bn: the biggest swing over every stretch inside BURST_MIN, not only whole windows ──────────────────────────────────────────
{
  const g = { id: 9, awayTeamId: A, homeTeamId: H, status: 'final', isClosed: true };
  const at = (seq, min, team, pts) => { const per = min < 12 ? 1 : 2, left = per === 1 ? 12 - min : 24 - min, mm = Math.floor(left), ss = Math.round((left - mm) * 60); return { sequence: seq, period: per, timeRemainingMinutes: mm, timeRemainingSeconds: ss, teamId: team, type: 'FieldGoalMade', points: pts }; };
  const plays = [at(1, 2, H, 2), at(2, 10, A, 3), at(3, 11, A, 3), at(4, 12, A, 2), at(5, 13, A, 3), at(6, 14, A, 3), at(7, 14.5, H, 3), at(8, 15, H, 2), at(9, 15.5, H, 3), at(10, 15.8, H, 2), at(11, 40, H, 2)];
  const sm = S.pbpSummary({ game: g, plays }, 'nba');
  check('bn: a 14-0 run from 10\' to 14\' answered 10-0 inside the window is a +14 swing (it was +4: only the whole 6-minute window was scored)', JSON.stringify(sm.bn.a) === '[14,14,0,10]' && sm.bn.h[0] === 10, sm.bn);
}

// ── 2. SCORING FLOOR: an opponent's defence judged by its OTHER games ──────────────────────────────────────────────────────────────
{
  const floor = (allowFor, scoreOf) => {
    const metas = [], sums = {};
    for (let i = 0; i < 12; i++) {
      const id = 1000 + i, opp = 500 + i, us = scoreOf(i);
      metas.push({ id, status: 'final', isClosed: true, dateTime: days(i + 1), homeTeamId: A, awayTeamId: opp, homeTeamScore: us, awayTeamScore: 95, homeTeam: T[A], awayTeam: { id: opp, key: 'O' + opp } });
      const tl = Array.from({ length: 17 }, () => [0, 0]);
      sums['g' + id] = { a: opp, h: A, fin: [95, us], tl };
      for (let k = 0; k < 3; k++) sums[`o${opp}_${k}`] = { a: opp, h: 700 + k, fin: [90, allowFor(i)], tl };
    }
    const d = mkD('nba', { metas, flow: { sched: {}, perTeam: {}, sums } });
    return sec(asked(d), 'SCORING FLOOR');
  };
  const scores = [80, 84, 88, 92, 96, 100, 104, 108, 112, 116, 120, 124];
  const eq = floor(() => 100, i => scores[i]);
  check('SCORING FLOOR: twelve equally stingy defences (each allowed 100 in its other games) — no "stingiest" line (it printed −16.0 from ATA\'s own low scores)', /ATA \(last 12\)/.test(eq) && !/stingiest \d+ defences it faced \(/.test(eq), eq.split('\n').slice(1).join(' | '));
  const real = floor(i => (i % 2 ? 110 : 90), i => (i % 2 ? 105 : 95)); // the stingy half (allow 90) held ATA to 95, the rest to 105
  check('SCORING FLOOR: where the defences really differ, the stingiest third shows it (they allow 90.0, ATA scored 95.0 — −5.0 on its 100.0)', /stingiest 4 defences it faced \(they allow 90\.0 a game in their games on file\): 95\.0 — -5\.0 on its average/.test(real), real.split('\n').slice(1).join(' | '));
}

// ── 3. FRONTCOURT / FOULS: a box Real has no stats for left out; college rebounds from the team box ─────────────────────────────────
{
  const POS = ['G', 'G', 'F', 'F', 'C', 'G', 'F', 'C'], MIN = [34, 32, 30, 28, 32, 20, 18, 16];
  const mk = (sport, REB, tb, z0 = -1) => {
    const row = (t, k, z) => ({ playerId: t * 100 + k, teamId: t, player: { id: t * 100 + k, displayName: tk(t) + ' P' + k }, position: POS[k], started: k < 5 ? 1 : 0, minutes: z ? 0 : MIN[k], seconds: 0, didNotPlay: false,
      statValues: sv(z ? { min: 0, pts: 0, reb: 0, oreb: 0, fg: '0/0', '3fg': '0/0', fts: '0/0', pf: 0 } : { min: MIN[k], pts: 10, reb: REB[k], oreb: 1, fg: '4/9', '3fg': '1/3', fts: '2/3', pf: 2 }) });
    const deep = {}, metas = [];
    for (let i = 0; i < 6; i++) {
      const id = 100 + i, opp = 900 + i, z = i === z0, zt = sv({ fg: '0/0', fts: '0/0', reb: 0, oreb: 0, pf: 0 });
      metas.push(metaRow(id, A, true, 80, 70, i + 1, { sport }));
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: opp, statValues: z ? zt : sv({ fg: '26/60', fts: '12/18', ...tb.opp }) }, { teamId: A, statValues: z ? zt : sv({ fg: '28/62', fts: '16/24', ...tb.me }) }] },
        playerBoxScores: [0, 1, 2, 3, 4, 5, 6, 7].map(k => row(A, k, z)).concat([0, 1, 2, 3, 4].map(k => ({ ...row(opp, k, z), statValues: sv(z ? { min: 0, reb: 0, pf: 0 } : { min: 30, reb: 7, pf: 3 }) }))) };
    }
    return asked(mkD(sport, { deep, metas }));
  };
  const t = mk('nba', [4, 3, 6, 7, 10, 2, 3, 5], { me: { reb: 40, oreb: 8 }, opp: { reb: 35, oreb: 9 } }, 2);
  const fc = sec(t, 'FRONTCOURT, BOARDS & ROTATION'), fo = sec(t, 'FOULS & FREE THROWS FOR AND AGAINST');
  check('FRONTCOURT: an all-zero box (a game Real has no stats for) is no game of zeros — 40.0 rebounds, the other side\'s 35.0, the total 75.0 (it said 33.3 / 29.2 / 62.5)', /last 5 read in full\): rebounds 40\.0 a game \(offensive 8\.0\), the other side's 35\.0 · the game's total 75\.0/.test(fc), fc.split('\n')[2]);
  check('FOULS: the same box left out — 16.0 fouls, 24 tries each game, the game\'s total 31.0 (it said 13.3 and "24, 24, 0, …")', /fouls 16\.0 a game/.test(fo) && /newest first: 24, 24, 24, 24, 24\b/.test(fo) && /the game's total fouls 31\.0/.test(fo), fo.split('\n').slice(1, 3).join(' | '));
  const c = sec(mk('ncaam', [3, 3, 5, 6, 9, 2, 3, 5], { me: { reb: 40, oreb: 10 }, opp: { reb: 38, oreb: 9 } }), 'FRONTCOURT, BOARDS & ROTATION');
  check('FRONTCOURT (college): the team and game rebounds from the team box (40 / 38 / 78, team rebounds in — what team_stats is graded on), not the players\' sum 36', /rebounds 40\.0 a game \(offensive 10\.0\), the other side's 38\.0 · the game's total 78\.0/.test(c) && /ATA P4 C 32\.0 min, 9\.0 reb \(25% of the team's boards/.test(c), c.split('\n').slice(2, 4).join(' | '));
}

// ── 4. SHOT SHARE TONIGHT: no "NaN%" for a player with no shots in the games on file ───────────────────────────────────────────────
{
  const pl = k => ({ id: A * 100 + k, displayName: 'ATA P' + k, position: k === 7 ? 'C' : 'G' });
  const row = (k, fg, min = 20) => ({ playerId: A * 100 + k, teamId: A, player: pl(k), position: pl(k).position, started: k < 5 ? 1 : 0, minutes: min, seconds: 0, didNotPlay: false, statValues: sv({ min, pts: 8, reb: 3, fg, '3fg': '0/0', fts: '0/0', pf: 2 }) });
  const deep = {}, metas = [];
  for (let i = 0; i < 5; i++) { const id = 100 + i, opp = 900 + i; metas.push(metaRow(id, A, true, 100, 95, i + 1)); deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: opp, statValues: sv({ fg: '35/80' }) }, { teamId: A, statValues: sv({ fg: '38/80' }) }] }, playerBoxScores: [0, 1, 2, 3, 4, 5, 6].map(k => row(k, '5/11')).concat([row(7, '0/0', 4)]) }; }
  const now = [0, 1, 2, 3, 4].map(k => row(k, '3/6')).concat([row(7, '3/5', 12)]);
  const t = sec(asked(mkD('nba', { deep, metas, live: true, period: 2, trm: 3, stats: { playerBoxScores: now, gameBoxScore: { teamBoxScores: [], periods: [] } } })), 'SHOT SHARE TONIGHT');
  check('SHOT SHARE TONIGHT: a bench big with no shots in the games on file says so — never "NaN% from the field"', /ATA P7 3\/5 \(14% of the shots; usual 0%, no shots in those games\)/.test(t) && !/NaN/.test(t), t.split('\n')[2]);
}

// ── 5. the newest 20 timelines (perTeam is oldest first; a deep reading keeps 30) ─────────────────────────────────────────────────
{
  const ev = (side, p, q) => [null, side, p, 'G', q], sums = {}, ids = [];
  const nf = (id, evs, cum, ago) => ({ a: A, h: 900 + id, t: days(ago), lab: ['1st', '2nd', '3rd'], cum, fin: cum[3], ev: evs, tl: Array.from({ length: 17 }, () => [0, 0]) });
  for (let i = 0; i < 30; i++) { const id = 7000 + i, ago = i < 20 ? 60 - i : 30 - i; sums[id] = i < 20 ? nf(id, [ev('a', 2, 0.1)], [[0, 0], [0, 0], [1, 0], [1, 0]], ago) : nf(id, [ev('a', 1, 0.9)], [[0, 0], [1, 0], [1, 0], [1, 0]], ago); ids.push(id); }
  const pe = sec(asked(mkD('nhl', { flow: { sched: {}, perTeam: { [A]: ids, [H]: [] }, sums } })), 'PERIOD ENDS');
  check('PERIOD ENDS: the newest 20 of 30 timelines — the 10 newest\'s late 1st-period goals counted (0.50 a game, 1st 0.50; it read the oldest 20: 0.00)', /0\.50 a game for, 0\.00 against \(1st 0\.50\/0\.00/.test(pe), pe.split('\n')[2]);
  const ss = {}, sid = [];
  for (let k = 0; k < 30; k++) { const id = 1000 + k, lead = k >= 20; ss[id] = { a: A, h: 900 + k, t: new Date(Date.UTC(2026, 0, 1) + k * 7 * 864e5).toISOString(), fin: lead ? [1, 0] : [0, 0], lab: ['1st', '2nd'], cum: [[0, 0], lead ? [1, 0] : [0, 0], lead ? [1, 0] : [0, 0]], ev: lead ? [[20, 'a', 1, null, null]] : [] }; sid.push(id); }
  const ld = sec(asked(mkD('soccer', { flow: { sched: {}, perTeam: { [A]: sid, [H]: [] }, sums: ss } })), 'LEADS & HOW EACH SIDE HOLDS THEM');
  check('LEADS & HOW EACH SIDE HOLDS THEM: the newest 20 — the 10 newest 1-0 wins are in it ("1 up at half-time in 10 … won 10"; it read the oldest 20: led in 0)', /1 up at half-time in 10: .*won 10/.test(ld) && /led 1-0 or by one at some point in 10: won 10/.test(ld), ld.split('\n')[2]);
}

// ── 6. LATE IN A LEVEL MATCH: a side with no shot on target, a match that went to extra time ──────────────────────────────────────
{
  const sp = (seq, per, m, team, type, label = 'shot') => ({ sequence: seq, period: per, timeRemainingMinutes: m, timeRemainingSeconds: 0, teamId: team, type, label });
  const mk = (id, plays) => S.pbpSummary({ game: { id, awayTeamId: A, homeTeamId: H, status: 'final', isClosed: true }, plays }, 'soccer');
  const X = mk(1, [sp(1, 1, 10, A, 'ShotOffTarget'), sp(2, 1, 30, H, 'ShotOffTarget'), sp(3, 2, 60, H, 'ShotOffTarget'), sp(4, 2, 80, A, 'ShotOnGoal'), sp(5, 2, 90, A, 'Period', 'end')]);
  const Y = mk(2, [sp(1, 1, 10, A, 'ShotOnGoal'), sp(2, 1, 30, H, 'ShotOnGoal'), sp(3, 2, 78, A, 'ShotOnGoal'), sp(4, 2, 82, H, 'ShotOnGoal'), sp(5, 2, 85, A, 'ShotOnGoal'), sp(6, 2, 90, A, 'Period', 'end')]);
  check('pbpSummary: a side that shot but never on target has its on-target row, all 0 (qo was missing — the match read as one with no qo)', JSON.stringify(X.x.h.qo) === '[0,0,0,0,0,0]' && JSON.stringify(X.x.a.qo) === '[0,0,0,0,0,1]', X.x.h);
  const pool = []; for (let i = 0; i < 10; i++) pool.push(X, Y);
  const lt = sec(asked(mkD('soccer'), { pbp: pool }), 'LATE IN A LEVEL MATCH');
  check('LATE IN A LEVEL MATCH: those matches counted — 2.0 shots, 2.0 on target, under 2 in 10/20 (it said 3.0 on target, under 2 in 0/10: more on target than shots)', /every match \(20\): the last 15' — 2\.0 shots, 2\.0 on target \(under 2 in 10\/20\)/.test(lt), lt.split('\n')[2]);
  // the same where X's LEC never shot at all, in a pool of summaries with qo (a side with no shots reads 0 once the other has the row)
  const X0 = mk(3, [sp(1, 1, 10, A, 'ShotOffTarget'), sp(2, 2, 80, A, 'ShotOnGoal'), sp(3, 2, 90, A, 'Period', 'end')]), p0 = []; for (let i = 0; i < 10; i++) p0.push(X0, Y);
  const l0 = sec(asked(mkD('soccer'), { pbp: p0 }), 'LATE IN A LEVEL MATCH');
  check('LATE IN A LEVEL MATCH: a side with no shot at all reads 0 (the match still counts: under 2 in 10/20)', /under 2 in 10\/20/.test(l0), l0.split('\n')[2]);
  const ET = mk(4, [sp(1, 1, 10, A, 'ShotOnGoal'), sp(2, 1, 30, H, 'ShotOnGoal'), sp(3, 2, 80, A, 'ShotOnGoal'), sp(4, 2, 90, A, 'Period', 'end'), sp(5, 3, 95, A, 'ShotOnGoal'), sp(6, 3, 100, H, 'ShotOnGoal'), sp(7, 3, 103, H, 'ShotOffTarget'), sp(8, 4, 108, A, 'ShotOffTarget'), sp(9, 4, 110, H, 'ShotOnGoal'), sp(10, 4, 112, H, 'Goal', 'goal')]);
  const pe = []; for (let i = 0; i < 20; i++) pe.push(ET);
  const le = sec(asked(mkD('soccer'), { pbp: pe }), 'LATE IN A LEVEL MATCH');
  check('LATE IN A LEVEL MATCH: extra time\'s shots are not "the last 15\'" (it said 7.0 shots, 5.0 on target for 1 in 76\'–90\'), and the line reads cleanly without them', /every match \(20\): the last 15' — xG 0\.00, a goal in 0%/.test(le) && !/— ,/.test(le), le.split('\n')[2]);
  // the wording: from the 75th minute, and in-game the time left
  const p24 = []; for (let i = 0; i < 24; i++) p24.push({ a: 900 + i, h: 1000 + i, sn: [[75, i % 3 === 0 ? 1 : 0, i % 2 ? 1 : 0, 0.9, 0.7]], cf: [1.2, 1.1], rf: [1, 1], x: { a: { q: [2, 2, 2, 2, 2, 3], qo: [1, 1, 1, 1, 1, 1] }, h: { q: [2, 2, 2, 2, 2, 2], qo: [1, 1, 1, 1, 1, 1] } } });
  const l66 = sec(asked(mkD('soccer', { live: true, period: 2, periodName: '2nd Half', trm: 66, score: [1, 1] }), { pbp: p24 }), 'LATE IN A LEVEL MATCH');
  check('LATE IN A LEVEL MATCH: "from the 75th minute" (the rows are the last 15\' and added time), and level at 66\' says ~24\' + added time is left, the rows scaled to it', /unders and overs from the 75th minute/.test(l66) && !/70th/.test(l66) && /TONIGHT: level 1-1 at 66' — ~24' \+ added time left; the level-at-75' rows above \(the last 15' and added time\) are the base, scaled to that/.test(l66), l66.split('\n').pop());
}

// ── 7. CARDS BY PLAYER: the eleven Real posts before kick-off; HALF-TIME CHANGES without substitution minutes ─────────────────────
{
  const SX = ['GK', 'D', 'D', 'D', 'D', 'M', 'M', 'M', 'F', 'F', 'F'], pl = k => ({ id: A * 100 + k, displayName: `ATA P${k}`, position: SX[k] }), lineup = Object.fromEntries(SX.map((_, k) => [String(k + 1), pl(k)]));
  const deep = {}, metas = [];
  for (let i = 0; i < 6; i++) { const id = 600 + i; metas.push(metaRow(id, A, true, 1, 0, i + 1, { sport: 'soccer' })); deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({}) }, { teamId: 900 + id, statValues: sv({}) }] }, playerBoxScores: SX.map((_, k) => ({ playerId: A * 100 + k, teamId: A, player: pl(k), position: SX[k], minutes: 90, statValues: sv({ min: 90, yellow: k === 5 && i % 2 === 0 ? 1 : 0, red: 0 }) })), metadata: {} }; }
  const stats = n => ({ gameBoxScore: { teamBoxScores: [{ teamId: A, lineup: Object.fromEntries(Object.entries(lineup).slice(0, n)), statValues: [] }, { teamId: H, lineup: {}, statValues: [] }] }, playerBoxScores: [] });
  const pre = sec(asked(mkD('soccer', { deep, metas, stats: stats(11) })), 'CARDS BY PLAYER'), part = sec(asked(mkD('soccer', { deep, metas, stats: stats(6) })), 'CARDS BY PLAYER');
  check('CARDS BY PLAYER: before kick-off, the posted eleven marks who starts ("ATA P5 (starting)"; it did only once the game was live) — a part line-up (6) marks no one', /ATA P5 \(starting\) 3 yellow/.test(pre) && /ATA P5 3 yellow/.test(part) && !/starting/.test(part), pre.split('\n').pop());
  const deep2 = {}, metas2 = [];
  for (let i = 0; i < 6; i++) { const id = 600 + i; metas2.push(metaRow(id, A, true, 1, 0, i + 1, { sport: 'soccer' })); deep2[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, lineup, subMinutes: {}, bench: [{ id: A * 100 + 50, displayName: 'ATA Sub', subOnMinute: "46'" }], statValues: sv({}) }, { teamId: 900 + id, statValues: sv({}) }] }, playerBoxScores: SX.map((_, k) => ({ playerId: A * 100 + k, teamId: A, player: pl(k), position: SX[k], minutes: k === 9 ? 45 : 90, statValues: sv({ min: k === 9 ? 45 : 90 }) })), metadata: {} }; }
  const ht = sec(asked(mkD('soccer', { deep: deep2, metas: metas2 })), 'HALF-TIME CHANGES');
  check('HALF-TIME CHANGES: a box with no substitution minutes but a sub on at 46\' is a change at the break (6/6; it said 0/6)', /a change at half-time in 6\/6/.test(ht), ht.split('\n').pop());
}

// ── 8. the live paces stop at regulation's end (hockey's hits, basketball's fouls) ───────────────────────────────────────────────
{
  const deep = {}, metas = [];
  for (let i = 0; i < 4; i++) { const id = 500 + i; metas.push(metaRow(id, A, true, 3, 2, i + 1, { sport: 'nhl' })); deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ sog: 30, hits: 22 }) }, { teamId: 900 + id, statValues: sv({ sog: 28, hits: 20 }) }] }, playerBoxScores: [], metadata: {} }; }
  const stats = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ sog: 31, hits: 30 }) }, { teamId: H, statValues: sv({ sog: 29, hits: 26 }) }] }, playerBoxScores: [] };
  const ot = sec(asked(mkD('nhl', { deep, metas, stats, live: true, period: 4, periodName: 'OT', trm: 1, trs: 0, score: [3, 3] })), 'HITS, PACE & SCORE STATE');
  const p2 = sec(asked(mkD('nhl', { deep, metas, stats, live: true, period: 2, periodName: '2nd', trm: 10, trs: 0, score: [1, 1] })), 'HITS, PACE & SCORE STATE');
  check('HITS, PACE & SCORE STATE: no "through regulation" pace in overtime (it projected 28.1 with 30 already there); the 2nd period still has it', /HITS, PACE & SCORE STATE/.test(ot) && !/TONIGHT so far/.test(ot) && /TONIGHT so far \(30\.0 min\): 30 hits — at that rate 60\.0 through regulation/.test(p2), [ot.split('\n').pop(), p2.split('\n').pop()]);
}

// ── 9. RETURN FROM TIME OFF in-game: MINUTES FROM HERE sets MIN ──────────────────────────────────────────────────────────────────
{
  const dnp = { didNotPlay: true, minutes: 0, statValues: [] }, lg = m => ({ minutes: m, seconds: 0, statValues: sv({ min: m }) });
  const two = [null, null, 30, 30, 30, 30, 30, 30, 30, 30].map(m => (m == null ? dnp : lg(m))), one = [30, 30, 28, 20, null, null, 32, 34, 33, 31, 32, 30].map(m => (m == null ? dnp : lg(m)));
  const p1 = { id: 1100, displayName: 'ATA One', firstName: 'ATA', lastName: 'One', position: 'G', teamId: A }, p2 = { id: 1101, displayName: 'ATA Two', firstName: 'ATA', lastName: 'Two', position: 'G', teamId: A };
  const box = [{ playerId: 1100, teamId: A, player: p1, started: 1, minutes: 18, seconds: 0, statValues: sv({ min: 18, pf: 1 }) }, { playerId: 1101, teamId: A, player: p2, started: 1, minutes: 17, seconds: 0, statValues: sv({ min: 17, pf: 1 }) }];
  const base = { key: [p1, p2], feeds: [{ playerBoxScores: one }, { playerBoxScores: two }] };
  const live = sec(asked(mkD('nba', { ...base, live: true, period: 3, periodName: '3rd', trm: 12, score: [60, 58], stats: { playerBoxScores: box, stats: { injuries: [] } } })), 'RETURN FROM TIME OFF');
  const pre = sec(asked(mkD('nba', base)), 'RETURN FROM TIME OFF');
  check('RETURN FROM TIME OFF in-game: no whole-game minutes for a player in tonight\'s box (MINUTES FROM HERE has them), the heading says so; pre-game the figure stays', /IN-GAME: MINUTES FROM HERE sets MIN/.test(live) && /ATA Two \(ATA\) has missed his last 2 — he is playing tonight \(MINUTES FROM HERE has his minutes\)/.test(live) && !/about \d+ min/.test(live)
    && /ATA Two \(ATA\) has missed his last 2; if he plays, a first game back has run \d+% of the usual 30\.0 → about \d+ min/.test(pre) && !/IN-GAME/.test(pre), [live.split('\n').pop(), pre.split('\n').pop()]);
  check('READING_SYSTEM: RETURN FROM TIME OFF sets MIN pre-game only; in-game MINUTES FROM HERE does', /RETURN FROM TIME OFF \([^)]*\) — pre-game, MIN and every counting stat of a player back tonight, and the minutes his teammates give back \(in-game MINUTES FROM HERE sets MIN for the players it lists; this only checks the size of a return's cut\)/.test(S.READING_SYSTEM));
}

// ── 10. the learner: the two headings keyed whole; the NFL-only alias; the mark after an older tab's write ──────────────────────────
{
  const secs = S.briefSections('\n# HITS, PACE & SCORE STATE (hockey …)\n\n# LEADS & HOW EACH SIDE HOLDS THEM (soccer …)\n\n# PERIOD ENDS (hockey …)\n');
  check('briefSections keys the two headings whole (they were cut to "HITS" and "LEADS" at their ": ")', secs.includes('HITS, PACE & SCORE STATE') && secs.includes('LEADS & HOW EACH SIDE HOLDS THEM'), secs);
  const La = {}; S.noteFix(La, { pick: 'ATA Hits Over 22.5', reading: 'HITS, PACE & SCORE STATE' }, { sport: 'nhl', sections: ['PERIOD ENDS'], names: {} }); S.fixBuilt(La, 'nhl');
  check('a review naming HITS, PACE & SCORE STATE as the one that would have warned, with the section silent that night — "would have warned", never a reading to build', !!La.fix.warned['HITS, PACE & SCORE STATE'] && !Object.keys(La.fix.add).length, La.fix);
  const Lb = {}; S.noteFix(Lb, { pick: 'ATA Hits Over 22.5', reading: 'HITS, PACE & SCORE STATE', add: 'SCORE-STATE HITS: hits when trailing by 2+ in the 3rd' }, { sport: 'nhl', sections: secs, names: {} });
  check('a take-deeper ask in other words with the section in the briefing — filed under the section\'s own name as a take-deeper ask (it went to "would have warned")', !!Lb.fix.add['HITS, PACE & SCORE STATE'], Lb.fix);
  check('TARGET LEADER VS TOP DEFENSE: the NFL\'s (its lean-games line), never college football\'s, where nothing answers it', S.fixCover('TARGET LEADER VS TOP DEFENSE', 'nfl', 2) === 'TARGET & CARRY SHARE' && S.fixCover('TARGET LEADER VS TOP DEFENSE', 'ncaaf', 2) == null && S.fixCover('TARGET LEADER VS TOP DEFENSE', 'ncaaf', 0) == null);
  // two tabs on one store: a 1.31 take-deeper ask under a new section's own name, then a tab on 1.30.x writes the record back
  let old = null; for (const ref of ['e34dfcb', 'deae17f', '22a6f4e']) { old = gitShow(ref); if (old) break; }
  if (!old) noHistory(check, 'e34dfcb', 'two tabs on one store, one of them on 1.30.x (the learner\'s take-deeper asks)');
  else if (/askedReadings/.test(old)) check('(the copy read is not a 1.30.x one — the two-tab learner check needs one)', false);
  else {
    const store = {}, N = load(['getLearn', 'learnSave', 'noteFix'], store), O = load(['getLearn', 'learnSave'], store, { src: old });
    let L = N.getLearn('nba'); L.games = 5;
    N.noteFix(L, { pick: 'x', reading: '', add: 'RUNS & BIG QUARTERS: count runs by lineup' }, { sport: 'nba', names: { a: ['IND'], h: ['CLE'] }, sections: ['RUNS & BIG QUARTERS'] }); N.learnSave('nba', L);
    const Lo = O.getLearn('nba'); Lo.games = 6; O.learnSave('nba', Lo);
    const L2 = N.getLearn('nba');
    check('a 1.30.x tab\'s write (v and built back to 2) doesn\'t move a 1.31 take-deeper ask into "would have warned" — the mark it never writes (mk) holds', store['learn:nba'].fix.mk === S.FIX_BUILT_V && !!L2.fix.add['RUNS & BIG QUARTERS'] && !L2.fix.warned?.['RUNS & BIG QUARTERS'], { add: Object.keys(L2.fix.add), warned: L2.fix.warned, v: L2.fix.v, mk: L2.fix.mk });
    const s3 = {}, O3 = load(['getLearn', 'learnSave'], s3, { src: old }), x = O3.getLearn('nhl'); x.fix = { misses: 1, warned: {}, add: { 'SCORE-STATE HITS': { n: 2, at: Date.now() } }, v: 2, built: 2 }; x.games = 3; O3.learnSave('nhl', x);
    const L4 = load(['getLearn'], s3).getLearn('nhl');
    check('a record a 1.30.x tab wrote (v 2, built 2, no mk) still has its asks for the 1.31 sections moved once (SCORE-STATE HITS → HITS, PACE & SCORE STATE)', L4.fix.warned['HITS, PACE & SCORE STATE']?.n === 2 && !L4.fix.add['SCORE-STATE HITS'] && L4.fix.mk === S.FIX_BUILT_V, L4.fix);
  }
}

// ── 11. the prompts' wording ───────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const R = S.READING_SYSTEM;
  check('READING_SYSTEM (football): the lean-games line gives his SHARE of the targets, its targets and yards the direction only — never the starting point', /take his SHARE of the targets from that line rather than his season share/.test(R) && /so they show the direction only, never the starting point/.test(R) && !/start his targets and yards from that line/.test(R));
  check('READING_SYSTEM (soccer): LATE IN A LEVEL MATCH from the 75th minute, in-game its rows scaled to the minutes still to play', /overs and unders from the 75th minute and the draw; in-game, level late, start what's left from its level-at-75' rows scaled to the minutes still to play/.test(R) && !/from the 70th minute/.test(R));
  check('READING_SYSTEM names the two sections whole', R.includes('HITS, PACE & SCORE STATE') && R.includes('LEADS & HOW EACH SIDE HOLDS THEM') && !/HITS: PACE|LEADS: HOW/.test(R));
}

check('no section crashed', !crashed().length, crashed());
done();
