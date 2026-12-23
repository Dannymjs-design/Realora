// 1.69.0 (k), agent k2 — three of the five display choices the user made after the watches of EIU @ DEP and DSU @ WIS (Dec 17 2026: "Yes go
// with the recommendation"):
//   3  the head live: "WIS 99% now · read at 29-67: WIS 97%" — the Winner tile's own chance now (winNowCore, the one answer winLive draws the
//      tile from), then the reading's call as when it was read (h1's "read at" rule); before the game and at a final, as before
//   4  each bet once a game in the Games bar's "today": "13-1", not "35-5" — a bet's newest grading reading's grade (glrOnceOf, e.one); the
//      per-reading records stay, the learner is never asked
//   5  one blowout note on the LIVE line in place of a badge on every prop card: "WIS up 54 · WIS's starters on the bench since … · DSU's
//      starters still on" (blowHeadHtml); the cards keep the player's own state, the fouls badges stay, the prices are as before
// Display only: no request, no Claude call, nothing new to Claude, the review or the learners. Made-up games in Real's shapes.
//   node tests/v169k2_unit.js   (RP_FILE=<another copy of the script> runs it on that copy: on 1.69.0 before (k) every check but the
//   "(guard)" ones fails; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const H1 = 3600e3;

// ── 3. the head live ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const NM = { a: ['SAC', 'Kings', 'Sacramento Kings'], h: ['OKC', 'Thunder', 'Oklahoma City Thunder'] };
  const game = (x = {}) => ({ id: 5, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, homeTeamId: 18, awayTeamId: 30, period: 3, periodName: '3', timeRemainingMinutes: 6, timeRemainingSeconds: 12, awayTeamScore: 70, homeTeamScore: 82,
    awayTeam: { id: 30, sport: 'nba', key: 'SAC', name: 'Kings' }, homeTeam: { id: 18, sport: 'nba', key: 'OKC', name: 'Thunder' }, ...x });
  const rec = (x = {}) => ({ at: Date.now() - 3 * H1, ver: 'test', kind: 'pre', sport: 'nba', label: 'SAC @ OKC', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
    pred: { summary: 's', winner: { team: 'OKC', win_probability: 64, projected_score: 'SAC 108 - OKC 114' }, projected_points: { away: 108, home: 114 }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [], key_factors: [], risks: [] }, ...x });
  const S = load(['cur', 'view', 'settings', 'headHtml', 'predHtml', 'winNowCore'], { settings: { minConf: 60, open: true } });
  const on = (r, g) => { Object.assign(S.cur, { sport: 'nba', key: 'nba:5', gameId: 5, watch: { sport: 'nba', id: 5 }, game: g, gameAt: Date.now(), data: r, preds: { pre: r.kind === 'pre' ? r : null, live: r.kind === 'live' ? r : null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, finalBox: null, phase: 'done' }); if (S.view) { S.view.tab = 'team'; S.view.lmode = null; } };
  const headB = () => { let h = ''; try { h = String(S.headHtml()); } catch (e) { h = `ERR ${e && e.message}`; } const m = /<b(?: title="([^"]*)")?(?: class="hpk")?>([^]*?)<\/b>/.exec(h); /* (1.70.7 F1: a phone's strip under the head is the same <b>, b.hpk) */ return { t: m ? txt(m[2]) : '', hov: m && m[1] ? m[1] : '', raw: h }; };
  const tileNow = html => { const m = /<div class="k">Winner<\/div><div class="v">([^<]*?) <span class="g-[a-f]">(\d+)%<\/span> <span class="dim small">now/.exec(String(html)); return m ? { k: txt(m[1]), pc: +m[2] } : null; };
  const panel = () => { try { return String(S.predHtml()); } catch (e) { return `ERR ${e && e.message}`; } };

  const r = rec(), g1 = game(); on(r, g1);
  // (1.70.7 F1: on a desktop in play the head's pick is short beside the score — "OKC 97%", no "now ·", no "as read" —, its whole in the
  //  hover; a phone's strip under the head says it whole: headF reads that)
  const headF = () => { const was = S.settings && S.settings.phone; if (S.settings) S.settings.phone = 'on'; try { return headB(); } finally { if (S.settings) S.settings.phone = was; } };
  const t1 = tileNow(panel()), h1 = headB(), h1f = headF();
  T('3. in play the head leads with the Winner tile\'s own chance now ("OKC N% now"), the same number as the tile', () => [!!t1 && (h1.t.startsWith(`${t1.k} ${t1.pc}% now`) || h1.t === `${t1.k} ${t1.pc}%`) && h1f.t.startsWith(`${t1.k} ${t1.pc}% now`), { tile: t1, head: h1.t, whole: h1f.t }]);
  T('…then the reading\'s call as when it was read — a pre-game one "pre-game: OKC 64%" once the score has moved', () => [/ now · pre-game: OKC 64%$/.test(h1f.t) && /\(before the game\): OKC 64%/.test(h1.hov), [h1f.t, h1.hov]]);
  T('…and the projected score in the head\'s hover, not in its words', () => [/projected SAC 108 - OKC 114|proj\. SAC 108–114 OKC/.test(h1.hov) && !/108/.test(h1.t), [h1.t, h1.hov]] /* (1.70.7 F4: "proj.", whole points) */);
  T('…one answer for the tile and the head: winNowCore asked again at once hands back the same object', () => [!!S.winNowCore && S.winNowCore(r, g1, S.cur.liveBox) === S.winNowCore(r, g1, S.cur.liveBox), typeof S.winNowCore]);
  // the score moves: a new game object (Real's store) — the head follows it as the tile does
  const g2 = game({ awayTeamScore: 70, homeTeamScore: 96, timeRemainingMinutes: 2, timeRemainingSeconds: 0, period: 4, periodName: '4' }); S.cur.game = g2;
  const h2 = headB(), t2 = tileNow(panel());
  T('…the score moves (OKC up 26 in the 4th): the head says the new chance, the tile\'s', () => [!!t2 && (h2.t.startsWith(`${t2.k} ${t2.pc}% now`) || h2.t === `${t2.k} ${t2.pc}%`) && t2.pc > t1.pc, { before: h1.t, after: h2.t, tile: t2 }]);
  // an in-game reading: "read at 50-52:" once the score has moved, "as read:" while it hasn't (h1's rule)
  const rl = rec({ kind: 'live', live: { away: 50, home: 52, period: '3rd', pnum: 3 }, frac: 0.4, fracRaw: 0.4, pred: { ...rec().pred, winner: { team: 'OKC', win_probability: 58, projected_score: 'SAC 104 - OKC 109' } } });
  on(rl, game()); const h3 = headB();
  on(rl, game({ awayTeamScore: 50, homeTeamScore: 52 })); const h4 = headB(), h4f = headF();
  T('…an in-game reading: "· read at 50-52: …" once the score has moved, "· as read: …" while it hasn\'t', () => [(/ now · read at 50-52: (?:OKC 58%|a coin flip)/.test(h3.t) || /\(read at 50-52\): (?:OKC 58%|a coin flip)/.test(h3.hov)) && / now · as read: /.test(h4.t.includes(' now · ') ? h4.t : h4f.t) && !/read at/.test(h4.t) && !/read at/.test(h4f.t), [h3.t, h3.hov, h4.t, h4f.t]] /* (1.70.7 F1: on a desktop the call's moment in the hover; the phone's strip says "as read") */);
  // under the bar: the tile is a coin flip, and so is the head — in the tile's own words
  on(rec(), game({ awayTeamScore: 80, homeTeamScore: 80, period: 4, timeRemainingMinutes: 1, timeRemainingSeconds: 0 })); const p5 = panel(), h5 = headB(), h5f = headF();
  T('…under your bar the head says what the tile says: "Coin flip · leans … now"', () => [/coin flip/.test(txt(p5.match(/<div class="k">Winner<\/div>[^]{0,400}/)?.[0] || '')) && /^Coin flip · leans (?:OKC|SAC) now · pre-game: OKC 64%$/.test(h5f.t) && /^Coin flip · leans (?:OKC|SAC)(?: now · pre-game: OKC 64%)?$/.test(h5.t) /* (1.70.7 F1) */, [h5.t, h5f.t, txt(p5.match(/<div class="k">Winner<\/div>[^]{0,300}/)?.[0] || '')]]);
  // a phone keeps it short: the score it was read at left out
  if (S.settings) S.settings.phone = 'on'; on(rl, game()); const h6 = headB(); if (S.settings) S.settings.phone = 'off';
  T('…on a phone, shorter: "· as read: …" — no score it was read at', () => [/ now · as read: /.test(h6.t) && !/read at/.test(h6.t), h6.t]);
  // before the game and at the final: as before
  on(rec(), game({ status: 'scheduled', period: 0, periodName: '', timeRemainingMinutes: null, timeRemainingSeconds: null, awayTeamScore: 0, homeTeamScore: 0 })); const h7 = headB();
  on(rec(), game({ status: 'closed', isClosed: true, period: 4, timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 101, homeTeamScore: 112, gameEndDateTime: new Date().toISOString() })); const h8 = headB();
  T('(guard) before the game the head is as before: "OKC 64% · SAC 108 - OKC 114", no hover', () => [(h7.t === 'OKC 64% · SAC 108 - OKC 114' || h7.t === 'OKC 64% · proj. SAC 108–114 OKC') && !h7.hov, h7.t] /* (1.70.7 F4: a projected score reads "proj.") */);
  T('(guard) at the final, before the review, as before: "OKC 64% · SAC 108 - OKC 114"', () => [(h8.t === 'OKC 64% · SAC 108 - OKC 114' || h8.t === 'OKC 64%') && !/now/.test(h8.t), h8.t] /* (1.70.7 F4: at a final the head shows the final beside the call, never the projection) */);
}

// ── 4. each bet once a game ───────────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const NM = { a: ['SAC', 'Kings'], h: ['OKC', 'Thunder'] };
  const store = { settings: { minConf: 60, open: true } }, timers = [];
  const S = load(['cur', 'view', 'settings', 'glEntry', 'glrToday', 'glHeadHtml', 'glRowHtml', 'glrOnceOf', 'tagBets'], store, { setTimeout: f => { timers.push(f); return timers.length; } });
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const today = d0.getTime() + 60000;
  const TP = (market, pick, team, c) => ({ market, pick, team, counts: 'score', confidence: c, reason: 'r', against: 'a' });
  const PP = (player, team, market, pick, line, c) => ({ player, team, market, pick, line: String(line), projection: +line + (pick === 'over' ? 3 : -3), range_low: +line - 6, range_high: +line + 6, confidence: c, reason: 'r' });
  const gp = (ref, type, market, pick, c, result) => ({ ref, type, market, pick, confidence: c, result, actual: '' });
  const rd = (x, picks, w, l) => { const r = { kind: 'pre', sport: 'nba', label: 'SAC @ OKC', names: NM, bar: 60, start: new Date(today).toISOString(), ...x }; try { S.tagBets(r.pred, NM, 'nba'); } catch { /* the copy's own */ } r.graded = { at: today + 4 * H1, picks, shown: { bar: 60, wins: w, losses: l }, wins: w, losses: l, final: { away: 101, home: 112 } }; return r; };
  const pre = rd({ at: today + H1, pred: { winner: { team: 'OKC', win_probability: 64 }, team_picks: [TP('Moneyline', 'OKC', 'OKC', 70), TP('Spread', 'OKC -4.5', 'OKC', 68)], player_props: [PP('Sami Gale', 'OKC', 'Points', 'over', 25.5, 72), PP('Jay Willis', 'OKC', 'Points', 'over', 8.5, 66)] } },
    [gp('T1', 'team', 'Moneyline', 'OKC', 70, 'win'), gp('T2', 'team', 'Spread', 'OKC -4.5', 68, 'win'), gp('P1', 'prop', 'Sami Gale Points', 'Over 25.5', 72, 'win'), gp('P2', 'prop', 'Jay Willis Points', 'Over 8.5', 66, 'loss')], 3, 1);
  const late = rd({ at: today + 3 * H1, kind: 'live2', live: { away: 80, home: 90 }, frac: 0.2, fracRaw: 0.2, pred: { winner: { team: 'OKC', win_probability: 88 }, team_picks: [TP('Moneyline', 'OKC', 'OKC', 86), TP('Spread', 'OKC -6.5', 'OKC', 70)], player_props: [PP('Sami Gale', 'OKC', 'Points', 'over', 25.5, 80)] } },
    [gp('T1', 'team', 'Moneyline', 'OKC', 86, 'win'), gp('T2', 'team', 'Spread', 'OKC -6.5', 70, 'loss'), gp('P1', 'prop', 'Sami Gale Points', 'Over 25.5', 80, 'win')], 2, 1);
  const P = { pre, live: null, half: null, live2: late }, e = S.glEntry('nba', 5, P), row = { k: 'nba:5', e, sec: 'done', gm: null, st: today };
  const Tt = (() => { try { return S.glrToday([row]); } catch (x) { return { err: x.message }; } })();
  T('4. a game read twice, a moneyline and a prop in both: "today 3-2" — each bet once, the newest reading\'s grade (each reading\'s own record adds to 5-2)', () => [Tt.w === 3 && Tt.l === 2, Tt]);
  T('…its split by the newest grading reading\'s kind: before the game 1-1 (the −4.5 spread, Willis), in-game 2-1 (the moneyline, Gale, the −6.5 spread)', () => [Tt.pre && Tt.pre[0] === 1 && Tt.pre[1] === 1 && Tt.ing[0] === 2 && Tt.ing[1] === 1 && Tt.by?.nba?.[0] === 3 && Tt.by?.nba?.[1] === 2, Tt]);
  const tip = (/class="gc gc-today" title="([^"]*)"/.exec((() => { try { return S.glHeadHtml([row]); } catch { return ''; } })()) || [])[1] || '';
  T('…the bar says it: "today 3-2", its hover "each bet once a game, as its newest reading graded it" and the readings\' own 5-2', () => [/each bet once a game, as its newest reading graded it/.test(tip) && /5-2 by each reading's own record/.test(tip) && /before the game 1-1 · in-game 2-1/.test(tip), tip]);
  T('(guard) the row keeps each reading\'s own record, labelled by reading ("… 3-1 · … 2-1")', () => { const h = txt((() => { try { return S.glRowHtml(row); } catch { return ''; } })()); return [/final 101-112 · Pre-game 3-1 · [A-Za-z0-9 ]+ 2-1/.test(h), h]; });
  T('(guard) nothing of the learner is read or written for it', () => [!Object.keys(store).some(k => /^learn/.test(k)), Object.keys(store)]);
  // a reading's record the panel can't recount (a review with its picks gone): the readings' sums, as before — never a guess
  const thin = { pre: { ...pre, graded: { ...pre.graded, picks: [] } }, live: null, half: null, live2: late }, e2 = S.glEntry('nba', 6, thin), T2 = (() => { try { return S.glrToday([{ k: 'nba:6', e: e2, sec: 'done', st: today }]); } catch (x) { return { err: x.message }; } })();
  T('(guard) a reading whose own shown record can\'t be recounted from its picks: the readings\' sum, 5-2, as before', () => [T2.w === 5 && T2.l === 2 && !(e2 && e2.one), { T2, one: e2 && e2.one }]);
  T('(guard) a game read once: its reading\'s own record', () => { const e3 = S.glEntry('nba', 7, { pre, live: null, half: null, live2: null }), T3 = S.glrToday([{ k: 'nba:7', e: e3, sec: 'done', st: today }]); return [T3.w === 3 && T3.l === 1 && T3.pre[0] === 3, T3]; });
  // an index entry written before (k): made again once, off the draw
  const old = { ...e }; delete old.one; store.gamesIdx = { v: 1, seeded: 1, g: { 'nba:5': old } };
  for (const [sl, x] of Object.entries(P)) if (x) store[`pred:nba:5${{ pre: '', live: ':live', half: ':half', live2: ':live2' }[sl]}`] = x;
  try { S.glHeadHtml([{ k: 'nba:5', e: old, sec: 'done', st: today }]); } catch { /* the bar's own */ }
  for (const f of timers.splice(0)) { try { f(); } catch { /* a timer of the panel's own */ } }
  T('…an entry written before: the bar has it made again once, off the draw — the index then holds each bet once', () => { const g = store.gamesIdx && store.gamesIdx.g && store.gamesIdx.g['nba:5']; return [!!g && Array.isArray(g.one) && g.one[0] === 3 && g.one[1] === 2, g && g.one]; });
}

// ── 5. one blowout note on the LIVE line ──────────────────────────────────────────────────────────────────────────────────────────────
{
  // DSU (away, 61) @ WIS (home, 62), women's college — four 10-minute quarters; college boxes mark no starters (the five with the most minutes)
  const A = 61, H = 62, NM = { a: ['DSU', 'Delaware State'], h: ['WIS', 'Wisconsin'] }, KEY = { [A]: 'DSU', [H]: 'WIS' }, GID = 9055;
  const PL = { 1: ['Ana', 'Ross', H], 2: ['Bea', 'Holt', H], 3: ['Cleo', 'Marsh', H], 4: ['Dina', 'Pope', H], 5: ['Ella', 'Vance', H], 6: ['Fay', 'Cole', H], 7: ['Gia', 'Rowe', H], 8: ['Hana', 'Lark', H], 9: ['Iris', 'Moon', H], 10: ['Jo', 'Nash', H],
    21: ['Kim', 'Ortiz', A], 22: ['Lia', 'Park', A], 23: ['Mae', 'Quinn', A], 24: ['Nia', 'Reed', A], 25: ['Ola', 'Shaw', A], 26: ['Pia', 'Tate', A], 27: ['Rae', 'Udo', A], 28: ['Sky', 'Vale', A] };
  const T0 = Date.parse('2026-12-17T03:00:00.000Z');
  const mkBox = ({ secs, on, off = {}, at, pf = {}, sport = 'ncaaw' }) => Object.keys(PL).map(Number).map(id => { const [fn, ln, tid] = PL[id], s = secs[id] || 0, st = on.includes(id) ? at : off[id] != null ? off[id] : null;
    return { id: id * 7, sport, playerId: id, teamId: tid, team: { key: KEY[tid], name: KEY[tid] }, player: { id, displayName: `${fn[0]}. ${ln}`, firstName: fn, lastName: ln }, position: 'G', started: 0, minutes: Math.floor(s / 60), seconds: s % 60,
      onCourtAt: st == null ? null : new Date(st).toISOString(), dateTime: '2026-12-17T02:00:00.000Z', gameStatus: 'inprogress', didNotPlay: false, statValues: sv({ min: Math.floor(s / 60), pts: 10, reb: 3, ast: 2, to: 1, pf: pf[id] ?? 1 }) }; });
  const gm = (per, m, s, a, h, sport = 'ncaaw') => ({ id: GID, sport, season: 2027, status: 'inprogress', period: per, periodName: String(per), timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: A, homeTeamId: H, awayTeam: { key: 'DSU', name: 'Delaware State' }, homeTeam: { key: 'WIS', name: 'Wisconsin' } });
  const prop = (id, market, line, pick, projection) => ({ player: `${PL[id][0]} ${PL[id][1]}`, team: KEY[PL[id][2]], market, line: String(line), pick, projection, confidence: 64, range_low: projection - 6, range_high: projection + 6, reason: 'r', against: 'a' });
  const t1 = prop(1, 'Points', 18.5, 'over', 20), t21 = prop(21, 'Points', 12.5, 'over', 14);
  const pre = { at: T0 - 3 * H1, ver: 'test', kind: 'pre', sport: 'ncaaw', label: 'DSU @ WIS', names: NM, frac: 1, fracRaw: 1, bar: 60, tb: 85, live: null,
    pred: { summary: 's', winner: { team: 'WIS', win_probability: 97, projected_score: 'DSU 45 - WIS 93' }, projected_points: { away: 45, home: 93 }, team_picks: [], player_props: [t1, t21], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [], key_factors: [], risks: [] } };
  const S = load(['cur', 'view', 'settings', 'trackHtml', 'trackPick', 'tagBets', 'predHtml', 'blowHeadHtml', 'floorHeadHtml', 'foulTroubleTxt'], { settings: { minConf: 60, open: true } });
  try { S.tagBets(pre.pred, NM, 'ncaaw'); } catch { /* the copy's own */ }
  const on = (g, box, r = pre) => { Object.assign(S.cur, { sport: g.sport, key: `${g.sport}:${GID}`, gameId: GID, watch: { sport: g.sport, id: GID }, game: g, gameAt: Date.now(), data: r, preds: { pre: r, live: null, half: null, live2: null }, liveBox: box, livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, finalBox: null, phase: 'done' }); if (S.view) { S.view.tab = 'props'; S.view.lmode = null; } };
  const live = () => { try { const h = String(S.predHtml()), m = /<div class="live"[^]*?<\/div>((?:<div class="warn note"[^>]*>[^]*?<\/div>)*)/.exec(h); return { h, notes: m ? m[1] : '' }; } catch (e) { return { h: `ERR ${e && e.message}`, notes: '' }; } };
  const badgeOf = h => (String(h).match(/<span class="badge2 newsb(?: hard)? pfb">([^<]*)<\/span>/) || [])[1] || '';
  // the 3rd's last minutes: 33:00 played, WIS 85-31 — WIS's five starters went to the bench at 2:10 of the 3rd (one box this tab read
  // with the last of them still on), DSU's five starters still on the floor
  const atA = T0 + 3600e3, atB = atA + 40e3;
  const s1 = { 1: 1500, 2: 1480, 3: 1460, 4: 1440, 5: 1420, 6: 400, 7: 380, 8: 360, 9: 340, 10: 320, 21: 1500, 22: 1480, 23: 1460, 24: 1440, 25: 1420, 26: 300, 27: 280, 28: 260 };
  const bA = mkBox({ secs: s1, on: [5, 6, 7, 8, 9, 21, 22, 23, 24, 25], off: { 1: atA - 60e3, 2: atA - 60e3, 3: atA - 60e3, 4: atA - 60e3, 10: atA - 600e3, 26: atA - 600e3, 27: atA - 600e3, 28: atA - 600e3 }, at: atA });
  const s2 = { ...s1, 6: 430, 7: 410, 8: 390, 9: 370, 10: 350, 21: 1530, 22: 1510, 23: 1490, 24: 1470, 25: 1450 };
  const bB = mkBox({ secs: s2, on: [6, 7, 8, 9, 10, 21, 22, 23, 24, 25], off: { 1: atA - 60e3, 2: atA - 60e3, 3: atA - 60e3, 4: atA - 60e3, 5: atA, 26: atA - 600e3, 27: atA - 600e3, 28: atA - 600e3 }, at: atB });
  on(gm(3, 2, 10, 31, 85), bA); live(); // (this tab's first box: the moment the last of WIS's starters sat is one it saw)
  on(gm(3, 1, 40, 31, 85), bB); const L1 = live(), n1 = txt(L1.notes);
  // (moved by 1.75.0, C2-4: the note says too whose minutes are trimmed — the cards leave the blowout's words to it, and nothing said why a man's
  //  minutes were short; both sides' players are cut at 54 up, as they were in 1.71.2. C3-5: both sides' are said once for the two, by the lead)
  T('5. a rout: one note on the LIVE line — "WIS up 54, minutes trimmed · WIS\'s starters on the bench since … · DSU\'s starters still on"', () => [/^WIS up 54, minutes trimmed · WIS's starters on the bench(?: since [^·,]+)? · DSU's starters still on$/.test(n1), n1 || L1.h.slice(0, 300)]);
  T('…and floorHeadHtml\'s own line isn\'t said beside it ("all five starters on the bench" once, in the note\'s words)', () => [!/all five starters/.test(n1) && (n1.match(/WIS up 54/g) || []).length === 1, n1]);
  const c1 = (() => { try { return String(S.trackHtml(t1, true, pre)); } catch (e) { return `ERR ${e && e.message}`; } })(), tr1 = (() => { try { return S.trackPick(t1, true, pre, S.cur.game, S.cur.liveBox); } catch { return null; } })();
  T('…her card draws no blowout badge and says no blowout words — her own state: on the bench', () => [!badgeOf(c1) && !/up 54|a blowout|starters sit/i.test(txt(c1)) && /on the bench/.test(txt(c1)), [badgeOf(c1), txt(c1).slice(0, 220)]]);
  T('(guard) the price is the tracker\'s as before: its own line still takes the blowout in', () => [!!tr1 && /a blowout|garbage time|likely done/.test(String(tr1.txt || '')), tr1 && tr1.txt]);
  // both sides trimmed, whatever the floor: said once, and short enough for two lines on a phone (C3-5: "…, minutes trimmed · …, minutes trimmed" took three)
  {
    const all = { 1: atA - 60e3, 2: atA - 60e3, 3: atA - 60e3, 4: atA - 60e3, 5: atA, 26: atA - 600e3, 27: atA - 600e3, 28: atA - 600e3 }, some = (onIds, off) => { on(gm(3, 1, 40, 31, 85), mkBox({ secs: s2, on: onIds, off, at: atB })); return txt(live().notes); };
    const N = [some([1, 2, 3, 4, 5, 21, 22, 23, 24, 25], { 6: atA - 60e3, 7: atA - 60e3, 8: atA - 60e3, 9: atA - 60e3, 10: atA - 60e3, 26: atA - 600e3, 27: atA - 600e3, 28: atA - 600e3 }), some([6, 7, 8, 9, 10, 24, 25, 26, 27, 28], { ...all, 21: atA - 60e3, 22: atA - 60e3, 23: atA - 60e3 }), some([4, 5, 8, 9, 10, 21, 22, 26, 27, 28], { 1: atA - 60e3, 2: atA - 60e3, 3: atA - 60e3, 6: atA - 600e3, 7: atA - 600e3, 23: atA - 60e3, 24: atA - 60e3, 25: atA - 60e3 })];
    T('5b. C3-5: both sides trimmed is said once — both fives on: "WIS up 54 · both sides\' starters still on, minutes trimmed"; else "WIS up 54, minutes trimmed · …", at most 116 characters (two lines at 390 px)', () => [N[0] === "WIS up 54 · both sides' starters still on, minutes trimmed" && /^WIS up 54, minutes trimmed · WIS's starters on the bench(?: since [^·,]+)? · DSU: 3 of 5 on the bench$/.test(N[1]) && N[2] === 'WIS up 54, minutes trimmed · WIS: 3 of 5 starters on the bench · DSU: 3 of 5 on the bench' && N.every(x => (x.match(/minutes trimmed/g) || []).length === 1 && x.length <= 116), N]);
  }
  // at the break between the 3rd and the 4th: the lead and the blowout's own words — no floor read at a break
  on(gm(3, 0, 0, 31, 85), bB); const n2 = txt(live().notes);
  T('…at the break: "WIS up 54 · a blowout: WIS\'s starters likely sit" (blowRest\'s own rule), and DSU\'s "minutes trimmed" (1.75.0, C2-4)', () => [n2 === 'WIS up 54 · a blowout: WIS\'s starters likely sit · DSU\'s starters\' minutes trimmed', n2]);
  // a box with no floor stamps: the same words
  on(gm(4, 6, 0, 31, 85), bB.map(b => ({ ...b, onCourtAt: null }))); const n3 = txt(live().notes);
  T('…Real\'s floor not read (no stamps): "WIS up 54 · a blowout: WIS\'s starters likely sit", the same', () => [n3 === 'WIS up 54 · a blowout: WIS\'s starters likely sit · DSU\'s starters\' minutes trimmed', n3]);
  // a lead short of a rout's cut: no note
  on(gm(3, 6, 0, 50, 64), bB); const n4 = txt(live().notes);
  T('(guard) up 14 with 16 minutes left: no blowout note', () => [!/up 14/.test(n4), n4]);
  // the fouls badges stay on the cards in a rout: one from out (the fouled-out badge is the same path, first), and foul trouble — which
  // the blowout's badge used to hide: an NBA rout in the 3rd (6:00 left, up 35), a starter with 4 fouls
  const fouled = (pf, sport = 'ncaaw') => { const b = mkBox({ secs: s2, on: [6, 7, 8, 9, 10, 21, 22, 23, 24, 25], off: { 1: atA - 60e3, 2: atA - 60e3, 3: atA - 60e3, 4: atA - 60e3, 5: atA, 26: atA - 600e3, 27: atA - 600e3, 28: atA - 600e3 }, at: atB, pf: { 1: pf }, sport }); const r = sport === 'ncaaw' ? pre : { ...pre, sport }; on(sport === 'ncaaw' ? gm(3, 1, 40, 31, 85) : gm(3, 6, 0, 40, 75, sport), b, r); try { return badgeOf(String(S.trackHtml(t1, true, r))); } catch { return 'ERR'; } };
  const b4 = fouled(4), bN = fouled(4, 'nba'), ftN = (() => { try { return S.foulTroubleTxt('nba', 3, 4, 18); } catch { return ''; } })();
  T('(guard) in the rout the one-from-out badge stays: "4 fouls — one from out"', () => [b4 === '4 fouls — one from out', b4]);
  T('…and foul trouble\'s badge too — "foul trouble: 4 fouls in the 3rd quarter" in an NBA rout, where the blowout\'s badge hid it', () => [!!ftN && bN === ftN, [bN, ftN]]);
}

done();
