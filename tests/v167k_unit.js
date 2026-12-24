// 1.67.0 (k) — across every sport, the panel itself: the moment you took a ★ line and its chance since, each reading's own record and
// today's on the Games bar, the second opinion's margin, the Results tab's projected score against the final and the box's reasons over
// every lost prop, the Live board's night so far, the Projections tab's movers, a game's time windows record, and the 🔧 report at a
// glance. The NBA box below is a trimmed copy of a real one's shape (Real's /stats of an NBA game in its 2nd quarter, Dec 16 2026) with
// the players' names made up; the rest is made up in Real's shapes.
//   node tests/v167k_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 1.66.0; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
/** A check whose body may throw (a name the copy lacks): a throw is WRONG, with its message. f → [ok, got]. */
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const H1 = 3600e3;

// ── the game: SAC @ OKC in the 2nd quarter, 1:15 left, 47-51 (the shape of Real's /stats and its feed's game; names made up) ──
const GID = 24255, A = 30, H = 18, NM = { a: ['SAC', 'Kings', 'Sacramento Kings'], h: ['OKC', 'Thunder', 'Oklahoma City Thunder'] };
const game = (x = {}) => ({ id: GID, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: new Date(Date.now() - 0.75 * H1).toISOString(),
  homeTeamId: H, awayTeamId: A, period: 2, periodName: '2', timeRemainingMinutes: 1, timeRemainingSeconds: 15, awayTeamScore: 47, homeTeamScore: 51,
  awayTeam: { id: A, sport: 'nba', key: 'SAC', name: 'Kings' }, homeTeam: { id: H, sport: 'nba', key: 'OKC', name: 'Thunder' }, ...x });
// a box row as Real's /stats has it: [id, team, first, last, started, minutes, seconds, pts, reb, ast, pf]
const row = (id, tid, first, last, st, mm, ss, pts, reb, ast, pf) => ({ id: 2056026900 + id, sport: 'nba', season: 2027, playerId: 20003700 + id, teamId: tid, position: 'G', started: st, minutes: mm, seconds: ss,
  onCourtAt: new Date().toISOString(), gameStatus: 'inprogress', didNotPlay: false, injuryStatus: null,
  statValues: [{ type: 8, value: mm, label: 'min' }, { type: 1, value: pts, label: 'pts' }, { type: 3, value: reb, label: 'reb' }, { type: 2, value: ast, label: 'ast' }, { type: 25, value: pf, label: 'pf', size: 'sm' }],
  player: { id: 20003700 + id, sport: 'nba', teamId: tid, firstName: first, lastName: last, displayName: `${first[0]}. ${last}`, jersey: id }, team: { id: tid, key: tid === H ? 'OKC' : 'SAC' } });
const BOX = [
  row(12, A, 'Dario', 'Acorn', 1, 17, 19, 8, 2, 5, 2), row(16, A, 'Dom', 'Sable', 1, 14, 58, 12, 9, 2, 3), row(18, A, 'Zeke', 'Lavell', 1, 12, 41, 3, 1, 1, 1), row(14, A, 'Dev', 'Hunt', 1, 16, 52, 6, 4, 0, 1),
  row(2, H, 'Sami', 'Gale', 1, 16, 46, 12, 3, 1, 1), row(4, H, 'Aday', 'Marr', 1, 13, 57, 10, 3, 1, 0), row(6, H, 'Jay', 'Willis', 0, 10, 44, 0, 6, 2, 1), row(8, H, 'Jared', 'Kane', 1, 14, 34, 9, 0, 1, 2)];
const PROJ = (player, team, pts, reb = 4) => ({ player, team, stats: [{ stat: 'min', value: 30 }, { stat: 'pts', value: pts, low: pts * 0.6, high: pts * 1.4 }, { stat: 'reb', value: reb }] });
const rec = (x = {}) => ({ at: Date.now() - 3 * H1, ver: 'test', kind: 'pre', sport: 'nba', label: 'SAC @ OKC', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null, start: new Date(Date.now() - 0.75 * H1).toISOString(),
  pred: { summary: 's', winner: { team: 'OKC', win_probability: 70, projected_score: 'SAC 108 - OKC 116' }, projected_points: { away: 108.4, home: 116.2 },
    team_picks: [{ market: 'Total Points', pick: 'Over 220.5', team: 'game', counts: 'score', confidence: 64, reason: 'r', against: 'a' }],
    player_props: [{ player: 'Dario Acorn', team: 'SAC', market: 'Points', pick: 'over', line: '17.5', projection: 19, range_low: 12, range_high: 26, confidence: 66, reason: 'r' },
      { player: 'Dom Sable', team: 'SAC', market: 'Rebounds', pick: 'over', line: '11.5', projection: 13, range_low: 8, range_high: 18, confidence: 68, reason: 'r' },
      { player: 'Sami Gale', team: 'OKC', market: 'Points', pick: 'over', line: '30.5', projection: 32, range_low: 24, range_high: 40, confidence: 64, reason: 'r', alt_line: 'Over 26.5', alt_confidence: 82 },
      { player: 'Jay Willis', team: 'OKC', market: 'Points', pick: 'over', line: '8.5', projection: 9.5, range_low: 4, range_high: 15, confidence: 62, reason: 'r' }],
    player_projections: [PROJ('Dario Acorn', 'SAC', 18), PROJ('Dom Sable', 'SAC', 14, 13), PROJ('Zeke Lavell', 'SAC', 20), PROJ('Dev Hunt', 'SAC', 11),
      PROJ('Sami Gale', 'OKC', 32), PROJ('Aday Marr', 'OKC', 6), PROJ('Jay Willis', 'OKC', 9), PROJ('Jared Kane', 'OKC', 14)],
    poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] }, ...x });
const onScreen = (S, r, g = game(), box = BOX) => Object.assign(S.cur, { sport: 'nba', key: `nba:${GID}`, gameId: GID, watch: { sport: 'nba', id: GID }, game: g, data: r, preds: { pre: r, live: null, half: null, live2: null },
  liveBox: box, livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' });

// ── 1. ★ the moment you took a line, and its chance since ──
{
  const S = load(['cur', 'view', 'settings', 'tagBets', 'mbHtml', 'mbmTook', 'mbmPath', 'trdPMem', 'liveOf', 'mbToggle', 'mbLoad'], { settings: { minConf: 60, totalsHigh: false, learn: true, open: true } });
  const r = rec(); try { S.tagBets(r.pred, r.names, 'nba'); } catch { /* the checks say so */ }
  onScreen(S, r);
  const took = { r: r.at, ref: 'P1', p: 1, a: 0, t: r.pred.player_props[0], x: 'Dario Acorn Points Over 17.5', c: 66, at: Date.now() - 600e3, lv: 0, cn: 74, sc: '41-44', gm: '6:12 2nd Quarter' };
  T('1. ★ taken in play: the strip says the moment — "took at 74% · 41-44 · 6:12 2nd Quarter" (it said the reading\'s "66% when you took it")', () => { const h = txt(S.mbmTook(took)); return [h === 'took at 74% · 41-44 · 6:12 2nd Quarter', h]; });
  T('1. …a line taken before the game keeps the reading\'s number: "66% when you took it"', () => { const h = txt(S.mbmTook({ ...took, cn: undefined, sc: undefined, gm: undefined })); return [h === '66% when you took it', h]; });
  // its chance as its card said it, since the mark (game time: seconds left, as trdPMem keeps it)
  const at1 = took.at + 1000;
  S.trdPMem.set('ek|acorn', [[-1200, 70, took.at - 60e3], [-900, 74, at1], [-700, 81, at1], [-500, 75, at1], [-300, 67, at1]]);
  const st = { nums: { ek: 'ek|acorn', secs: 300 } };
  T('1. …and its chance since you took it: "since you took it: 74% → 81% → 75% → 67% now, in the last 10 min" (looks before the mark left out)', () => { const h = txt(S.mbmPath(took, st, 67)); return [h === 'since you took it: 74% → 81% → 75% → 67% now, in the last 10 min', h]; });
  T('1. …nothing under 2 minutes of play since the mark, nor for a chance that stood still', () => { S.trdPMem.set('ek|b', [[-400, 70, at1], [-330, 72, at1]]); S.trdPMem.set('ek|c', [[-900, 70, at1], [-600, 71, at1], [-300, 70, at1]]); return [S.mbmPath(took, { nums: { ek: 'ek|b', secs: 320 } }, 72) === '' && S.mbmPath(took, { nums: { ek: 'ek|c', secs: 300 } }, 71) === '', 'none']; });
  // the strip itself: the mark in storage, the game in play — the moment drawn, all inside the ★ box (.nolog)
  T('1. the strip draws it inside the ★ box (.nolog) — the moment, and the path from the looks under the strip row\'s own key (review: the strip\'s path was never drawn by this check)', () => {
    S.store[`mine:nba:${GID}`] = { l: [took], rs: {} };
    const st0 = S.liveOf(r.pred.player_props[0], true, r), ek = st0 && st0.nums && st0.nums.ek; if (!ek) return [false, 'no key from liveOf'];
    S.trdPMem.set(ek, [[-2400, 70, took.at - 60e3], [-2100, 74, at1], [-1900, 81, at1], [-1700, 75, at1], [-1600, 67, at1]]);
    const h = S.mbHtml(), box = (/^<div class="mbbox nolog">([^]*)<\/div>$/.exec(h) || [])[1] || '';
    return [/took at .*74%.* · 41-44 · 6:12 2nd Quarter/.test(txt(box)) && !/66% when you took it/.test(txt(h)) && /since you took it: 74% → 81% → (\d+% → )*\d+% now, in the last \d+ min/.test(txt(box)), txt(h).slice(0, 300)];
  });
}

// ── 2–3. the Games bar: each reading's own record, and today's ──
{
  const S = load(['cur', 'view', 'settings', 'glRowHtml', 'glHeadHtml', 'glrRecTxt', 'glrToday', 'glrTodayHtml'], { settings: { minConf: 60, open: true } });
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const today = d0.getTime() + 60000, yday = d0.getTime() - 6 * H1; // (by this browser's day: two minutes past midnight and six hours before it)
  const done = (k, recs, st, f = [108, 109]) => ({ k, e: { s: k.split(':')[0], id: k.split(':')[1], l: 'SAC @ OKC', rec: recs, sl: Object.fromEntries(Object.keys(recs).map(s => [s, 1])), f, st }, sec: 'done', gm: null, st, lab: 'SAC @ OKC' });
  const r3 = done('nba:24255', { pre: [5, 2, 'g'], live: [3, 1, 'g'], live2: [1, 0, 's'] }, today);
  T('2. a finished game with three readings graded: "final 108-109 · Pre-game 5-2 · Live 3-1 · 2nd half 1-0 by the box" (it said "· 5-2"; review: the panel\'s own names)', () => { const h = txt(S.glRowHtml(r3)); return [/final 108-109 · Pre-game 5-2 · Live 3-1 · 2nd half 1-0 by the box/.test(h), h]; });
  T('2. (guard) one reading: "final 3-2 · 5-1", as before', () => { const h = txt(S.glRowHtml(done('nhl:2026020547', { pre: [5, 1, 'g'] }, yday, [3, 2]))); return [/final 3-2 · 5-1(?! ·)/.test(h) && !/Pre-game/.test(h), h]; });
  const rows = [r3, done('nhl:2026020547', { pre: [2, 2, 's'] }, today + 60000, [0, 3]), done('nhl:2026020548', { pre: [4, 0, 'g'] }, yday, [2, 1])];
  T('3. the bar\'s line: "today 11-5" — every reading of the games that started today (yesterday\'s 4-0 left out)', () => { const h = txt(S.glHeadHtml(rows)); return [/\btoday 11-5\b/.test(h), h]; });
  T('3. …its title splits it: before the game 7-4, in-game 4-1, by sport (NBA 9-3, NHL 2-2)', () => { const h = S.glHeadHtml(rows), t = (/class="gc gc-today" title="([^"]*)"/.exec(h) || [])[1] || ''; return [/before the game 7-4/.test(t) && /in-game 4-1/.test(t) && /NBA 9-3/.test(t) && /NHL 2-2/.test(t) && /2 games/.test(t), t]; });
  T('3. (guard) nothing finished today: no "today" on the bar', () => { const h = txt(S.glHeadHtml([rows[2]])); return [!/today/.test(h), h]; });
}

// ── 4. the second opinion's margin ──
{
  const S = load(['cur', 'view', 'settings', 'op2Note', 'op2Mar', 'tagBets'], { settings: { minConf: 60, totalsHigh: false } });
  const r = rec({ deep: true, op2: { at: Date.now(), w: { team: 'OKC', p: 66 }, agree: true, pts: { away: 106, home: 112.5 }, dTot: -6.1, dMar: 3, rows: {}, n: 0, weak: 0 } });
  r.pred.claude_points = { away: 109, home: 118.5 };
  T('4. the notice says the margin as well: "Its margin: OKC +5 (the first: OKC +8)." — the first as the tiles show it (OKC by 7.8), the second moved by the same blend (it said the total alone)', () => { const h = txt(S.op2Note(r)); return [/Second opinion agrees/.test(h) && /Its margin: OKC \+5 \(the first: OKC \+8\)\./.test(h), h]; });
  T('4. …different sides ahead: both said so — "SAC +4 (the first: OKC +8)"', () => { const h = txt(S.op2Note({ ...r, op2: { ...r.op2, agree: false, w: { team: 'SAC', p: 52 }, pts: { away: 110, home: 108 }, dMar: 6 } })); return [/Its margin: SAC \+4 \(the first: OKC \+8\)\./.test(h) && /differs on who wins/.test(h), h]; });
}

// ── 5–6. the Results tab: the projected score against the final; why the props missed, by Real's box ──
{
  const S = load(['cur', 'view', 'settings', 'rfTilesHtml', 'rfMissHtml', 'AUTOPSY_TXT'], { settings: { minConf: 60 } });
  const r = rec();
  T('5. "The projected score against the final: SAC 108.4-116.2 OKC → 108-109 · the total 224.6 → 217 (7.6 under the projection) · the margin OKC by 7.8 → OKC by 1 (6.8 off)"', () => { const h = txt(S.rfTilesHtml(r, { away: 108, home: 109 })); return [(h === 'The projected score against the final: SAC 108.4-116.2 OKC → 108-109 · the total 224.6 → 217 (7.6 under the projection) · the margin OKC by 7.8 → OKC by 1 (6.8 off)' || h === 'The projected score against the final: SAC 108–116 OKC → 108-109 · the total 224.6 → 217 (7.6 under the projection) · the margin OKC by 7.8 → OKC by 1 (6.8 off)') /* (1.70.7 F4: the projected score by ppTxt's one rounding rule — whole points in basketball) */, h]; });
  T('5. …the other side won: "the margin OKC by 7.8 → SAC by 4 (11.8 off)"; a one-on-one match: none', () => { const h = txt(S.rfTilesHtml(r, { away: 120, home: 116 })); const tn = S.rfTilesHtml({ ...r, sport: 'tennis' }, { away: 2, home: 1 }); return [/the margin OKC by 7\.8 → SAC by 4 \(11\.8 off\)/.test(h) && /the total 224\.6 → 236 \(11\.4 over the projection\)/.test(h) && tn === '', h]; });
  const gr = { autopsy: { P1: ['MINUTES', 'BLOWOUT'], P3: ['MINUTES'], P3A: ['MINUTES', 'FOULS'], P4: ['MINUTES'] } };
  T('6. why the props missed, every lost prop: "3 props missed: minutes drop ×3 (Dario Acorn, Sami Gale, Jay Willis) · a blowout ×1 (Dario Acorn) · foul trouble ×1 (Sami Gale)" — a safer line with its prop: one prop', () => {
    const h = txt(S.rfMissHtml(r, gr)), A0 = S.AUTOPSY_TXT || {};
    return [new RegExp(`^Why the props missed, by Real's box 3 props missed \\(all at your bar of 60%\\): ${A0.MINUTES} ×3 \\(Dario Acorn, Sami Gale, Jay Willis\\) · ${A0.BLOWOUT} ×1 \\(Dario Acorn\\) · ${A0.FOULS} ×1 \\(Sami Gale\\)$`).test(h), h]; });
  T('6. …a single lost prop: nothing (its own card says it)', () => [S.rfMissHtml(r, { autopsy: { P1: ['MINUTES'] } }) === '', 'none']);
  T('5–6. (source) both on the Results tab: under the record of a reviewed reading and of one settled by the box; the tally above the review\'s misses', () => [/\+ rfTilesHtml\(r, gr\.final\)/.test(SRC) && /\$\{rfTilesHtml\(r, se\.final\)/.test(SRC) && /\+ rfMissHtml\(r, gr\)[^\n]*\n\s*\+ \(\(gr\.misses \|\| \[\]\)\.length \? `<div class="sec">Why the misses missed/.test(SRC), 'source']);
}

// ── 7. the Live board: the night so far ──
{
  const S = load(['lbTallyHtml']);
  const B = { hit: [{ k: 1 }, { k: 2 }, { k: 3 }, { k: 4 }], drop: [{ why: 'lost' }, { why: 'below' }], wait: [{ k: 9 }, { k: 8 }, { k: 7 }] };
  T('7. "So far: ✓ 4 won · ✗ 1 lost · 9 at your bar now · 3 waiting for the drop" (a line dropped under your bar is no loss; review: the strip\'s own count)', () => { const h = txt(S.lbTallyHtml(B, 9, false, [{}, {}, {}])); return [h === 'So far: ✓ 4 won · ✗ 1 lost · 9 at your bar now · 3 waiting for the drop', h]; });
  T('7. …the Props tab has nothing waiting; nothing won or lost yet: nothing said', () => { const h = txt(S.lbTallyHtml(B, 5, true)); return [h === 'So far: ✓ 4 won · ✗ 1 lost · 5 at your bar now' && S.lbTallyHtml({ hit: [], drop: [{ why: 'below' }], wait: [{}] }, 3, false) === '', h]; });
  T('7. (source) under the board\'s heading in play — never while the find box searches, nor at the final', () => [/won picks shrink to the top\$\{isProp \?[^\n]*\.(?:<\/div>|`, 'How this list works', [^\n]*\)\})\$\{lbTallyHtml\(B, list\.length, isProp\)/.test(SRC) /* (1.70.5: the heading's how is exFold's, folded after first sight) */, 'source']);
}

// ── 8. the Projections tab: who is running furthest from the reading ──
{
  const S = load(['cur', 'view', 'settings', 'projLive', 'pmvRows', 'pmvHtml', 'tagBets'], { settings: { minConf: 60, totalsHigh: false, open: true } });
  const r = rec(); onScreen(S, r);
  let M = null; try { M = S.pmvRows(r.pred.player_projections, S.projLive(r), r); } catch (e) { M = { err: e.message }; }
  const nm = xs => (xs || []).map(x => x.pl.player);
  T('8. running ahead: Aday Marr (10 PTS read 6) first, Dom Sable (12 read 14) — running behind: Zeke Lavell (3 read 20), Jay Willis (0 read 9)', () => [!!M && nm(M.up)[0] === 'Aday Marr' && nm(M.up).includes('Dom Sable') && nm(M.dn).includes('Zeke Lavell') && nm(M.dn).includes('Jay Willis'), M && { up: nm(M.up), dn: nm(M.dn), err: M.err }]);
  T('8. (guard) the players on track for their projection are not named (Dario Acorn, Sami Gale) — among players it did name (review: a throw left both lists empty and passed)', () => [!!M && !M.err && nm(M.up).length + nm(M.dn).length > 0 && ![...nm(M.up), ...nm(M.dn)].some(n => /Acorn|Gale/.test(n)), M && { named: [...nm(M.up), ...nm(M.dn)], err: M.err }]);
  // (1.70.10 c: a player a line, "now › on track for (read)" said by each heading — the sentence before: "Running ahead: Aday Marr 10 pts › on track for N (read 6) · …")
  T('8. the lines: "Running ahead · now › on track for (read)" / "Aday Marr 10 pts › N (read 6)" … "Running behind …" / "Zeke Lavell 3 pts › N (read 20)"', () => { const h = txt(S.pmvHtml(r.pred.player_projections, S.projLive(r), r)); return [/^Running ahead · now › on track for \(read\) Aday Marr 10 pts › \d+(\.\d)? \(read 6\)/.test(h) && /Running behind · now › on track for \(read\) [^]*Zeke Lavell 3 pts › \d+(\.\d)? \(read 20\)/.test(h), h]; });
  T('8. …nothing before a fifth of the game, nor once it is over, nor while the find box searches', () => { onScreen(S, r, game({ period: 1, timeRemainingMinutes: 9, timeRemainingSeconds: 0, awayTeamScore: 8, homeTeamScore: 9 })); const early = S.pmvHtml(r.pred.player_projections, S.projLive(r), r); onScreen(S, r); return [early === '' && S.pmvHtml(r.pred.player_projections, S.projLive(r), r, true) === '' && S.pmvHtml(r.pred.player_projections, { final: true, pl: () => null }, r) === '', early]; });
  T('8. (source) drawn above the player tables', () => [/gp \+ pmvHtml\(plList, lv, r, FW\)[^\n]*\+ groups\.map\(tableFor\)/.test(SRC), 'source']);
}

// ── 9. a game's time windows record ──
{
  const S = load(['winPastRows', 'winRecTxt']);
  const w = (s0, done, p0, k = 'goal') => ({ k, s0, w: 600, done, p0 });
  const st = { w: [w(3600, 'yes', 62), w(3000, 'no', 55), w(2400, 'yes', 60), w(1800, 'no', 50), w(1200, 'unseen', 58)] };
  T('9. under the earlier windows: "This game\'s windows — 2 of 4 came in · they said 57% on average at their start" (an unseen one left out)', () => { const h = txt(S.winPastRows(st, 'nhl')); return [/Earlier windows/.test(h) && /This game's windows — 2 of 4 came in · they said 57% on average at their start/.test(h), h]; });
  T('9. …each kind its own: a goal\'s and a card\'s (soccer)', () => { const h = txt(S.winRecTxt({ w: [...st.w, w(5000, 'yes', 40, 'cards'), w(4400, 'no', 35, 'cards'), w(3800, 'no', 30, 'cards')] })); return [/scores: 2 of 4 came in · they said 57%/.test(h) && /cards: 1 of 3 came in · they said 35%/.test(h), h]; });
  T('9. …under 3 settled: nothing', () => [S.winRecTxt({ w: st.w.slice(0, 2) }) === '', 'none']);
}

// ── 10. the 🔧 report at a glance ──
{
  const S = load(['note', 'diag', 'diagReport', 'VER'], { settings: { minConf: 60 } });
  for (let i = 0; i < 6; i++) S.note('Live tracker crashed', `TypeError at x ${i}`);
  for (let i = 0; i < 3; i++) S.note('A reading section crashed', 'GOALIE REST');
  S.note('Slow box', 'one');
  S.diag.items['old|1'] = { kind: 'An old kind', detail: 'from a tab not reloaded', n: 9, first: Date.now() - H1, last: Date.now() - 1000, ver: '1.65.2', samples: [] };
  const rep = String(S.diagReport()), L = rep.split('\n');
  const gi = L.findIndex(l => /^AT A GLANCE/.test(l)), k0 = L.findIndex(l => /^\[/.test(l));
  T('10. the kinds open with "AT A GLANCE: 4 kinds · 3 from vtest, 1 from older versions · the most often: [Live tracker crashed] ×6 · [A reading section crashed] ×3 · [Slow box] ×1"', () => [gi > 0 && k0 === gi + 1 && L[gi] === 'AT A GLANCE: 4 kinds · 3 from vtest, 1 from older versions · the most often: [Live tracker crashed] ×6 · [A reading section crashed] ×3 · [Slow box] ×1', { gi, k0, line: L[gi] }]);
  T('10. …this version\'s kinds first; an older version\'s under "FROM OLDER VERSIONS" (each line as before: [kind] ×n (version) — detail)', () => { const i = L.findIndex(l => /^FROM OLDER VERSIONS \(1 kind\)/.test(l)), j = L.findIndex(l => /^\[An old kind\] ×9 \(v1\.65\.2\) — from a tab not reloaded/.test(l)), k = L.findIndex(l => /^\[Slow box\] ×1 \(vtest\)/.test(l)); return [i > 0 && j === i + 1 && k > 0 && k < i, { i, j, k }]; });
  T('10. (guard) the report\'s first line and its requests line are where they were', () => [/^REALORA PROBLEM REPORT · vtest/.test(L[0]) && L.some(l => /^Requests the script itself made since /.test(l)), L[0]]); // (1.81.0: the owner: "change panel name to Realora")
}

done();
