// 1.67.0 (k) — the review's findings, one check (or more) each, every one failing on the build before the fix (the guards, marked, pass
// on both): k1 the Games bar names each reading as the panel does and files a First look as in-game; k2 a ★ line's path says "since you
// took it" only when this tab followed it from the mark; k3 the second opinion's margin against the first as the tiles show it; k4 the
// Live board's "waiting for the drop" counts the strip's lines; k5 a game's windows record counts every window settled, at the chance
// shown; k6 "why the props missed" leaves a carried prop out and says how many were at your bar; k7 a mark with no chance of its own keeps
// "in-game" and its moment; k8 the Projections tab's movers leave out a player Real lists as not playing. (k9 — v167k_unit's own checks
// 1 and 8 — is shown against two altered copies: the strip's path call taken out, pmvRows made to throw; see docs/HISTORY.md, 1.67.0 (k).)
//   node tests/v167k_rev_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — e.g. the build before the
//   fixes; a name the copy lacks makes its checks fail, never the file stop)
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

// ── the game: SAC @ OKC in the 2nd quarter, 1:15 left, 47-51 (v167k_unit's own: the shape of Real's /stats, the names made up) ──
const GID = 24255, A = 30, H = 18, NM = { a: ['SAC', 'Kings', 'Sacramento Kings'], h: ['OKC', 'Thunder', 'Oklahoma City Thunder'] };
const game = (x = {}) => ({ id: GID, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: new Date(Date.now() - 0.75 * H1).toISOString(),
  homeTeamId: H, awayTeamId: A, period: 2, periodName: '2', timeRemainingMinutes: 1, timeRemainingSeconds: 15, awayTeamScore: 47, homeTeamScore: 51,
  awayTeam: { id: A, sport: 'nba', key: 'SAC', name: 'Kings' }, homeTeam: { id: H, sport: 'nba', key: 'OKC', name: 'Thunder' }, ...x });
const row = (id, tid, first, last, st, mm, ss, pts, reb, ast, pf) => ({ id: 2056026900 + id, sport: 'nba', season: 2027, playerId: 20003700 + id, teamId: tid, position: 'G', started: st, minutes: mm, seconds: ss,
  onCourtAt: new Date().toISOString(), gameStatus: 'inprogress', didNotPlay: false, injuryStatus: null,
  statValues: [{ type: 8, value: mm, label: 'min' }, { type: 1, value: pts, label: 'pts' }, { type: 3, value: reb, label: 'reb' }, { type: 2, value: ast, label: 'ast' }, { type: 25, value: pf, label: 'pf', size: 'sm' }],
  player: { id: 20003700 + id, sport: 'nba', teamId: tid, firstName: first, lastName: last, displayName: `${first[0]}. ${last}`, jersey: id }, team: { id: tid, key: tid === H ? 'OKC' : 'SAC' } });
/** A row Real lists with no line: didNotPlay, statValues [] — out (injuryStatus "Out"), inactive with its reason (didNotPlayDisplay), or a
 *  bench player not on yet (neither: Real's nba_24255 /stats had 13 of those at the start). */
const dnp = (id, tid, first, last, o = {}) => ({ ...row(id, tid, first, last, 0, 0, 0, 0, 0, 0, 0), didNotPlay: true, statValues: [], didNotPlayDisplay: null, ...o });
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

// ── k1. the Games bar: each reading named as the panel names it; a First look filed as in-game ──
{
  const S = load(['cur', 'view', 'settings', 'glEntry', 'glRowHtml', 'glHeadHtml', 'glrToday'], { settings: { minConf: 60, open: true } });
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const today = d0.getTime() + 60000;
  const graded = (w, l) => ({ at: today + 3 * H1, picks: [], shown: { bar: 60, wins: w, losses: l }, wins: w, losses: l, final: { away: 81, home: 130 } });
  const rd = (sport, label, x) => ({ at: today + H1, kind: 'pre', sport, label, names: { a: [label.split(' @ ')[0]], h: [label.split(' @ ')[1]] }, start: new Date(today).toISOString(), pred: { winner: { team: label.split(' @ ')[1], win_probability: 80 } }, ...x });
  const rowOf = (sport, id, P) => { const e = S.glEntry(sport, id, P); return { k: `${sport}:${id}`, e, sec: 'done', gm: null, st: today, lab: e && e.l }; };
  // LR @ TEX opened at Q2 and read there (the pre slot, `live` set — slotName's "First look"), graded 4-2; a reading late in the game too
  const fl = rowOf('ncaaw', 901, { pre: rd('ncaaw', 'LR @ TEX', { live: { away: 20, home: 41 }, frac: 0.6, graded: graded(4, 2) }), live2: rd('ncaaw', 'LR @ TEX', { kind: 'live2', live: { away: 50, home: 99 }, frac: 0.2, graded: graded(1, 1) }) });
  T('k1. a game first read in play: "First look 4-2 · 2nd half 1-1" — as the Results notice and the panel name them (it said "Pre-game 4-2 · Late 1-1")', () => { const h = txt(S.glRowHtml(fl)); return [/final 81-130 · First look 4-2 · 2nd half 1-1/.test(h), h]; });
  T('k1. …and the bar\'s "today" files the First look in-game: "in-game 5-3", no "before the game" (it said "before the game 4-2")', () => { const t = (/class="gc gc-today" title="([^"]*)"/.exec(S.glHeadHtml([fl])) || [])[1] || ''; return [/in-game 5-3/.test(t) && !/before the game/.test(t), t]; });
  // a soccer game: pre-game, halftime, 2nd half — and an NHL game's reading in the half slot made by a trigger before the 2nd intermission
  const sc = rowOf('soccer', 902, { pre: rd('soccer', 'LEE @ LIV', { graded: graded(3, 1) }), half: rd('soccer', 'LEE @ LIV', { kind: 'half', live: { away: 0, home: 1 }, atHalf: true, frac: 0.5, fracRaw: 0.5, graded: graded(2, 0) }), live2: rd('soccer', 'LEE @ LIV', { kind: 'live2', live: { away: 1, home: 1 }, frac: 0.25, graded: graded(1, 1) }) });
  T('k1. soccer: "Pre-game 3-1 · Halftime 2-0 · 2nd half 1-1" (it said "Pre-game 3-1 · Half 2-0 · Late 1-1")', () => { const h = txt(S.glRowHtml(sc)); return [/Pre-game 3-1 · Halftime 2-0 · 2nd half 1-1/.test(h), h]; });
  const hk = rowOf('nhl', 903, { pre: rd('nhl', 'NYR @ NJD', { graded: graded(5, 1) }), half: rd('nhl', 'NYR @ NJD', { kind: 'half', live: { away: 1, home: 1 }, trigger: 'drift', frac: 0.7, fracRaw: 0.7, graded: graded(1, 2) }), live2: rd('nhl', 'NYR @ NJD', { kind: 'live2', live: { away: 2, home: 1 }, frac: 0.2, graded: graded(2, 0) }) });
  T('k1. the NHL: a trigger\'s reading in the half slot is "Live", the late one "Late game" — "Pre-game 5-1 · Live 1-2 · Late game 2-0"', () => { const h = txt(S.glRowHtml(hk)); return [/Pre-game 5-1 · Live 1-2 · Late game 2-0/.test(h), h]; });
  T('k1. (guard) an entry kept before the fix (its slots 1) is named by its slot the panel\'s way, the pre slot "Pre-game" — and filed before the game', () => {
    const old = { k: 'nba:904', e: { s: 'nba', id: '904', l: 'SAC @ OKC', rec: { pre: [5, 2, 'g'], half: [2, 1, 'g'] }, sl: { pre: 1, half: 1 }, f: [108, 109], st: today }, sec: 'done', gm: null, st: today };
    const h = txt(S.glRowHtml(old)), T0 = S.glrToday([old]); return [/Pre-game 5-2 · (Half|Halftime) 2-1/.test(h) && T0.pre[0] === 5 && T0.ing[0] === 2, { h, pre: T0.pre, ing: T0.ing }];
  });
}

// ── k2 / k7. ★ your line: the path "since you took it" only from the mark; a mark with no chance of its own ──
{
  const S = load(['cur', 'view', 'settings', 'tagBets', 'mbHtml', 'mbmTook', 'mbmPath', 'trdPMem', 'liveOf'], { settings: { minConf: 60, totalsHigh: false, learn: true, open: true } });
  const r = rec(); try { S.tagBets(r.pred, r.names, 'nba'); } catch { /* the checks say so */ }
  onScreen(S, r);
  // taken at 74% 40 minutes ago; this tab reloaded since — its looks of the line begin 13 minutes ago, at 55%
  const took = { r: r.at, ref: 'P1', p: 1, a: 0, t: r.pred.player_props[0], x: 'Dario Acorn Points Over 17.5', c: 66, at: Date.now() - 2400e3, lv: 0, cn: 74, sc: '41-44', gm: '6:12 2nd Quarter' };
  const w0 = Date.now() - 780e3, gap = [[-2400, 55, w0], [-2100, 58, w0 + 120e3], [-1800, 61, w0 + 300e3], [-1600, 63, w0 + 500e3]];
  T('k2. a tab that began following the line after the mark: "since this tab began following it: 55% → …" — never "since you took it" under "took at 74%"', () => { S.trdPMem.set('ek|gap', gap.map(x => x.slice())); const h = txt(S.mbmPath(took, { nums: { ek: 'ek|gap', secs: 1515 } }, 67)); return [/^since this tab began following it: 55% → .* 67% now, in the last \d+ min$/.test(h) && !/since you took it/.test(h), h]; });
  T('k2. …the strip itself, under the strip row\'s own key, inside the ★ box (.nolog)', () => {
    S.store[`mine:nba:${GID}`] = { l: [took], rs: {} };
    const st0 = S.liveOf(r.pred.player_props[0], true, r), ek = st0 && st0.nums && st0.nums.ek; if (!ek) return [false, 'no key from liveOf'];
    S.trdPMem.set(ek, gap.map(x => x.slice()));
    const h = S.mbHtml(), box = (/^<div class="mbbox nolog">([^]*)<\/div>$/.exec(h) || [])[1] || '';
    return [/took at 74% · 41-44 · 6:12 2nd Quarter/.test(txt(box)) && /since this tab began following it: 55% → /.test(txt(box)) && !/since you took it/.test(txt(h)), txt(h)];
  });
  T('k2. (guard) followed from the mark — a look before it, the next within a step: "since you took it: 74% → 81% → …"', () => {
    const at1 = took.at + 1000; S.trdPMem.set('ek|near', [[-2500, 70, took.at - 60e3], [-2400, 74, at1], [-2100, 81, at1 + 200e3], [-1800, 75, at1 + 400e3], [-1600, 67, at1 + 600e3]]);
    const h = txt(S.mbmPath(took, { nums: { ek: 'ek|near', secs: 1515 } }, 66)); return [/^since you took it: 74% → 81% → /.test(h), h];
  });
  T('k7. an "I took …" tap whose line couldn\'t be priced: "taken · 1-0 · 67\'" — its moment kept (it said "taken")', () => { const h = txt(S.mbmTook({ c: null, lv: 1, sc: '1-0', gm: "67'" })); return [h === "taken · 1-0 · 67'", h]; });
  T('k7. …a mark with no moment kept says "taken in-game", as 1.66 did (it said "taken")', () => { const h = txt(S.mbmTook({ c: null, lv: 1 })); return [h === 'taken in-game', h]; });
  T('k7. (guard) the reading\'s number with no moment: "66% when you took it in-game", as before', () => { const h = txt(S.mbmTook({ c: 66, lv: 1 })); return [h === '66% when you took it in-game', h]; });
}

// ── k3. the second opinion's margin against the first as the panel shows it ──
{
  const S = load(['cur', 'view', 'settings', 'op2Note', 'op2Mar', 'tagBets'], { settings: { minConf: 60, totalsHigh: false } });
  // the first: Claude 109 - 118.5, after the scoring model's blend 108.4 - 116.2 (the tiles: OKC by 7.8); the second: Claude 106 - 112.5
  const r = rec({ deep: true, op2: { at: Date.now(), w: { team: 'OKC', p: 66 }, agree: true, pts: { away: 106, home: 112.5 }, dTot: -9, dMar: 3, rows: {}, n: 0, weak: 0 } });
  r.pred.claude_points = { away: 109, home: 118.5 };
  T('k3. the first said as the tiles show it, the second moved by the same blend: "Its margin: OKC +5 (the first: OKC +8)." (it said "OKC +7 (the first: OKC +10)")', () => { const h = txt(S.op2Note(r)); return [/Its margin: OKC \+5 \(the first: OKC \+8\)\./.test(h), h]; });
  T('k3. (guard) no blend (no claude_points): both as read — "OKC +7 (the first: OKC +10)" from 108.5 - 118.5', () => { const r2 = rec({ deep: true, op2: { ...r.op2 } }); r2.pred.projected_points = { away: 108.5, home: 118.5 }; const h = txt(S.op2Note(r2)); return [/Its margin: OKC \+7 \(the first: OKC \+10\)\./.test(h), h]; });
}

// ── k4. the Live board's "waiting for the drop": the strip's count ──
{
  const S = load(['lbTallyHtml']);
  // lbBuild's wait: a middle's other side at the bar now (a pick — "a pick now too"), a line with nothing to wait for, one question twice
  const B = { hit: [{}, {}], drop: [], wait: [{ midOf: { t: {} } }, { t: { market: 'Total Goals' } }, { t: { market: 'Total Goals' } }] };
  T('k4. counted as the strip on top counts it — one line on "⏳ Wait for the drop · 1": "· 1 waiting for the drop" (it said 3, from lbBuild\'s raw list)', () => { const h = txt(S.lbTallyHtml(B, 6, false, [{ pk: 'Under 6.5', pct: 78 }])); return [h === 'So far: ✓ 2 won · ✗ 0 lost · 6 at your bar now · 1 waiting for the drop', h]; });
  T('k4. …nothing on the strip (scalpHtml left none): no "waiting" (it said "3 waiting")', () => { const h = txt(S.lbTallyHtml(B, 6, false)); return [h === 'So far: ✓ 2 won · ✗ 0 lost · 6 at your bar now', h]; });
  T('k4. (guard, source) the Team tab works the strip out from lbBuild(false) before it draws the board', () => [/const scH = scalpHtml\(r, lbBuild\(false\)\), scC = FQ \? '' : scalpCallHtml\(\);[^\n]*\n\s*body = [^\n]*\+ scC \+[^\n]*lbHtml\(false,/.test(SRC), 'source']);
}

// ── k5. a game's windows record: every window settled, at the chance it was shown ──
{
  const S = load(['winSave', 'winLoad', 'winRecTxt', 'winPastRows'], {});
  const st = { at: 0, w: [] };
  for (let i = 0; i < 12; i++) { st.w.push({ k: 'pts', s0: 2880 - 300 * i, w: 300, v0: 0, at: Date.now() - (12 - i) * 60e3, th: 10, m: 11, done: i % 2 ? 'yes' : 'no', p0: 55 }); S.winSave('nba', 501, st); } // (one settles, the panel writes them — as winHtml does a window at a time)
  T('k5. twelve 5-minute windows settled in an NBA game: "6 of 12 came in" — the game\'s, not the last 8 kept (it said "6 of 8")', () => { const h = txt(S.winRecTxt(S.winLoad('nba', 501))); return [/This game's windows — 6 of 12 came in · they said 55% on average/.test(h), h]; });
  T('k5. (guard) the windows kept are still the last 8', () => [S.winLoad('nba', 501).w.length === 8, S.winLoad('nba', 501).w.length]);
  // the second learner moved each goal window +6 at its start (kf: 58% shown 64%)
  const kf = +(Math.log(1 - 0.64) / Math.log(1 - 0.58)).toFixed(4), sk = { at: 0, w: [] };
  for (let i = 0; i < 4; i++) sk.w.push({ k: 'score', s0: 3600 - 600 * i, w: 600, v0: 0, at: Date.now() - (4 - i) * 60e3, done: i < 2 ? 'yes' : 'no', p0: 58, kf });
  T('k5. windows shown at 64% (the second learner\'s +6 at their start): "they said 64% on average" (it said 58%, the raw p0)', () => { const h = txt(S.winRecTxt(sk)); return [/2 of 4 came in · they said 64% on average at their start/.test(h), h]; });
  T('k5. …and the points windows by their probit step (dz): shown 62%, not the raw 55%', () => { const dz = 0.1891, w = Array.from({ length: 3 }, (_, i) => ({ k: 'pts', s0: 2880 - 300 * i, w: 300, v0: 0, at: i, th: 10, m: 11, done: 'yes', p0: 55, dz })); const h = txt(S.winRecTxt({ w })); return [/3 of 3 came in · they said 62% on average/.test(h), h]; });
}

// ── k6. why the props missed: a carried prop left out; how many were at your bar ──
{
  const S = load(['cur', 'view', 'settings', 'rfMissHtml', 'AUTOPSY_TXT', 'tagBets'], { settings: { minConf: 60, totalsHigh: false } });
  const r = rec({ kind: 'live', live: { away: 50, home: 60 } });
  r.pred.player_props[0].own = 'carry'; r.pred.player_props[1].own = 'carry'; // (two open props of the pre-game reading, carried onto this one)
  Object.assign(r.pred.player_props[2], { confidence: 52 }); delete r.pred.player_props[2].alt_line; delete r.pred.player_props[2].alt_confidence; // (a hidden coin flip)
  const gr = { shown: { bar: 60, wins: 5, losses: 1 }, autopsy: { P1: ['MINUTES'], P2: ['MINUTES'], P3: ['MINUTES'], P4: ['MINUTES'] } };
  T('k6. the carried props are the earlier reading\'s, and one of the two left is a hidden coin flip: "2 props missed (1 at your bar of 60%): … ×2 (Sami Gale, Jay Willis)" (it said "4 props missed: … ×4 (Dario Acorn, Dom Sable, …)")', () => {
    const h = txt(S.rfMissHtml(r, gr)), A0 = S.AUTOPSY_TXT || {};
    return [new RegExp(`2 props missed \\(1 at your bar of 60%\\): ${A0.MINUTES} ×2 \\(Sami Gale, Jay Willis\\)$`).test(h) && !/Acorn|Sable/.test(h), h];
  });
}

// ── k8. the Projections tab's movers: a player Real lists as not playing is left out ──
{
  const S = load(['cur', 'view', 'settings', 'projLive', 'pmvRows', 'pmvHtml', 'tagBets'], { settings: { minConf: 60, totalsHigh: false, open: true } });
  const r = rec(); r.pred.player_projections.push(PROJ('Rex Doe', 'SAC', 20), PROJ('Max Pell', 'OKC', 15), PROJ('Ned Rook', 'SAC', 22));
  const box = [...BOX, dnp(20, A, 'Rex', 'Doe', { injuryStatus: 'Out', player: { ...row(20, A, 'Rex', 'Doe').player, injuryStatus: 'Out' } }), dnp(22, H, 'Max', 'Pell', { didNotPlayDisplay: 'Inactive · G League - Two-Way' }), dnp(24, A, 'Ned', 'Rook')];
  onScreen(S, r, game(), box);
  let M = null; try { M = S.pmvRows(r.pred.player_projections, S.projLive(r), r); } catch (e) { M = { err: e.message }; }
  const named = M && !M.err ? [...M.up, ...M.dn].map(x => x.pl.player) : [];
  T('k8. Rex Doe, "Out" in Real\'s box, and Max Pell, "Inactive · G League - Two-Way", are not "running behind" (Rex led it: "0 pts › on track for 11 (read 20)")', () => [!!M && !M.err && named.length > 0 && !named.includes('Rex Doe') && !named.includes('Max Pell'), { named, err: M && M.err }]);
  T('k8. (guard) a bench player not on yet — didNotPlay with no reason — can still be named: he can come on', () => [named.includes('Ned Rook'), named]);
}

done();
