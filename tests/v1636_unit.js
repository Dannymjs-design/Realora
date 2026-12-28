// 1.63.6 — the user's own 🔧 report of Dec 12 (v1.63.4): each defect in it, with a check that fails on the build before the fix.
// Plain Node: node tests/v1636_unit.js (V1636_FILE=<an older script> to run the checks against it).
// The games and numbers below are made up, shaped like Real's feed and the games in the report.
'use strict';
const path = require('path');
const { load } = require('./_script');
const FILE = process.env.V1636_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const L0 = (names, store = {}, opts = {}) => { try { return load(names, store, { file: FILE, ...opts }); } catch (e) { return { err: String(e).slice(0, 200) }; } };
// (1.70.0: the games list's late news runs every script timer within 3 ms but Real's give-up — READ_LIMIT, 25 s —, kept at its own time as
//  v158_review_unit keeps it: at 3 ms it raced the stand-in Real's 1 ms answer and, on a busy machine — the unit tests side by side —,
//  sometimes won: L2-07's second ask "given up", the elevens never read.)
const RL = (L0(['READ_LIMIT']).READ_LIMIT) || 25000, quickRL = (fn, ms) => { if (ms === RL) { const t = setTimeout(fn, ms); if (t.unref) t.unref(); return t; } return setTimeout(fn, Math.min(+ms || 0, 3)); };
const tryV = f => { try { return f(); } catch (e) { return { err: String(e).slice(0, 200) }; } };
const tx = r => (r && !r.err ? `${r.done || Math.round(r.p * 1000) / 10 + '%'} ${r.txt}` : r && r.err);

// ===================================================================== 1 — "FCA to score again" · No: goals after the reading only
{
  const S = L0(['trackPick', 'settleOf', 'cur', 'settings'], { settings: { minConf: 60, totalsHigh: false } });
  const NM = { a: ['FCA', 'Augsburg', 'FC Augsburg'], h: ['BVB', 'Dortmund', 'Borussia Dortmund'] };
  const g = (st, a, h, per, m) => ({ id: 777, sport: 'soccer', status: st, isClosed: st === 'final', period: per, periodName: per >= 2 ? '2nd Half' : '1st Half', timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 8, homeTeamId: 10, awayTeam: { key: 'FCA', name: 'Augsburg' }, homeTeam: { key: 'BVB', name: 'Dortmund' } });
  const pick = (market, pk) => ({ market, pick: pk, team: 'FCA', confidence: 70, reason: 'r', against: 'a' });
  const rec = picks => ({ sport: 'soccer', label: 'FCA @ BVB', kind: 'live', at: Date.now() - 3600e3, frac: 0.45, fracRaw: 0.45, names: NM, live: { away: 1, home: 1, pnum: 2, period: '2nd Half', clock: '50:00' }, pred: { projected_points: { away: 1.4, home: 2.1 }, team_picks: picks, player_props: [] } });
  const settle = (picks, gm) => (S.err ? S.err : tryV(() => Object.fromEntries((S.settleOf(rec(picks), 'soccer', gm, null, true)?.picks || []).map(x => [x.ref, x.done]))));
  const tp = (t, gm) => { if (S.err) return { err: S.err }; Object.assign(S.cur, { game: gm, sport: 'soccer', liveBox: [], liveTeamBox: [], liveInjuries: [], livePeriods: null }); return tryV(() => S.trackPick(t, false, rec([t]), gm, [])); };
  const a = settle([pick('FCA to score again', 'No')], g('final', 1, 2, 2, 90));
  check('1: "FCA to score again" · No, read at 1-1, final 1-2 (FCA never scored after it) — Real\'s final box settles it won (it said lost: "FCA have scored")', a && a.T1 === 'won', a);
  const b = tp(pick('FCA to score again', 'No'), g('inprogress', 1, 1, 2, 60));
  check('…and live, at the reading\'s own 1-1, it is open and priced — never "lost" the moment it was made', !!b && !b.err && !b.done && b.p > 0.4 && b.p < 1, tx(b));
  const c = settle([pick('FCA to score again', 'No')], g('final', 2, 2, 2, 90));
  check('…FCA scoring after the reading (2-2) loses it (a guard)', c && c.T1 === 'lost', c);
  const d = settle([pick('FCA to score', 'No')], g('final', 1, 2, 2, 90));
  check('…a plain "FCA to score" · No still counts the goal before the reading (a guard)', d && d.T1 === 'lost', d);
  const e = settle([pick('FCA to score next', 'Yes')], g('final', 1, 2, 2, 90));
  check('1b: "FCA to score next" · Yes, read at 1-1, final 1-2 — BVB scored next: lost (it said won: "FCA have scored")', e && e.T1 === 'lost', e);
  const f = settle([pick('FCA to score next', 'Yes')], g('final', 2, 2, 2, 90));
  check('…both sides scored after the reading — the order is the review\'s, not the box\'s (left open)', f && !f.err && f.T1 === undefined, f);
  const W = L0(['gameWindow']), w = W.err ? W.err : tryV(() => ['fca to score again no', 'fca to score again in the 2nd half yes', 'another goal yes'].map(x => (W.gameWindow(x, 'soccer', rec([]), 0.45) || {}).what || null));
  check('…the window of "to score again" / "another goal" is the rest of the game from the reading; a part of the game in its words keeps that part\'s (2nd half)', Array.isArray(w) && w[0] === 'rest of the game' && w[1] === '2nd half' && w[2] === 'rest of the game', w);
}

// ===================================================================== 2 — a both-sides shots-on-target total in the combos
{
  const S = L0(['sgpBuild', 'supportOf', 'tagBets', 'fracLeftRaw', 'goalCurve', 'cur', 'settings', 'trackPick', 'diag'], { settings: { minConf: 60, learn: true, totalsHigh: false } });
  const run = (picks, saves) => {
    if (S.err) return { err: S.err };
    return tryV(() => {
      const fx = require('./_sgp_fx')(S, 60), F = fx.FX.soccer();
      F.team_picks = picks;
      for (const p of F.proj) if (/Leno|Vicario/.test(p.player)) p.stats[0].value = String(saves); // (the keepers' saves well under the sides' shots on target, less their goals)
      const m = fx.moment(F, 0.6); fx.lend(S, m); S.tagBets(m.pred, m.rec.names, 'soccer');
      for (const k of Object.keys(S.diag.items || {})) delete S.diag.items[k];
      const support = (t, p, al) => S.supportOf(t, p, al, m.rec, m.game, m.box);
      const out = S.sgpBuild(m.pred, null, { sport: 'soccer', names: m.rec.names, T: 60, recNow: m.rec, gameNow: m.game, data: { label: m.rec.label }, support, liveG: true, label: m.rec.label, at: 1, box: m.box });
      return { ok: out.ok, guard: out.drop.guard, notes: Object.values(S.diag.items || {}).filter(x => /disagreed/.test(x.kind)).map(x => x.detail) };
    });
  };
  const ts = (market, pk, team, proj, conf) => ({ market, pick: pk, team, counts: 'shots on target', projection: proj, confidence: conf, reason: 'r', against: 'a' });
  const r = run([ts('Total Shots On Target (both sides)', 'Over 6.5', 'game', 9.6, 80)], 2.2);
  check('2: "Total Shots On Target (both sides): Over 6.5" — the simulation holds the total to the sides\' own numbers, so it agrees with the tracker (it was set aside: "simulated 62%, the tracker 83%")', !!r && !r.err && r.ok.includes('T1') && r.guard === 0, r);
  const r2 = run([ts('FUL Shots on Target', 'Over 2.5', 'FUL', 5.6, 70)], 2.2);
  check('…a side\'s own line a leg too (a guard)', !!r2 && !r2.err && r2.ok.includes('T1') && r2.guard === 0, r2);
  const r3 = run([ts('Total Shots On Target (both sides)', 'Over 6.5', 'game', 9.6, 80)], 3.6);
  check('…keepers whose saves agree with the shots: a leg as before (a guard)', !!r3 && !r3.err && r3.ok.includes('T1') && r3.guard === 0, r3);
}

// ===================================================================== 3 — a note during a game's first reading names the game
{
  const S = L0(['note', 'diag', 'cur', 'emptyPreds']);
  const s = S.err ? S.err : tryV(() => {
    Object.assign(S.cur, { sport: 'soccer', data: null, preds: S.emptyPreds(), game: { id: 5, sport: 'soccer', status: 'inprogress', isClosed: false, period: 1, periodName: '1st Half', timeRemainingMinutes: 37, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'PAR', name: 'Paris FC' }, homeTeam: { key: 'PSG', name: 'Paris SG' } } });
    S.note('A test kind', 'detail');
    return Object.values(S.diag.items).find(x => x.kind === 'A test kind')?.samples?.[0] || '';
  });
  check('3: a note made while the game on screen has no reading yet names it from Real\'s game ("soccer PAR @ PSG (live 0-1 …)" — it was "soccer  (live 0-1 …)")', typeof s === 'string' && /soccer PAR @ PSG \(live 0-1/.test(s), s);
}

// ===================================================================== 4 — "asleep" spans that touch are one
{
  const now = Date.UTC(2026, 11, 12, 19, 30), M = 60000, st = { awake: { at: now - 2 * M, since: now - 864e5, gaps: [[now - 7 * 60 * M, now - 7 * 60 * M + 18 * M], [now - 6 * 60 * M, now - 6 * 60 * M + 17 * M], [now - 6 * 60 * M + 17 * M, now - 5 * 60 * M]] } };
  const S = L0(['awakeOf', 'awakeTxt'], st);
  const w = S.err ? S.err : tryV(() => S.awakeOf(now));
  check('4: two sleeps with one beat between (12:37–12:54, 12:54–1:34) are one stretch (12:37–1:34) — two left, not three', !!w && Array.isArray(w.gaps) && w.gaps.length === 2 && w.gaps[1][0] === now - 6 * 60 * M && w.gaps[1][1] === now - 5 * 60 * M, w && w.gaps);
  const st2 = { awake: { at: now - 2 * M, since: now - 864e5, gaps: [9, 7, 5, 3, 1].map(h => [now - h * 60 * M, now - h * 60 * M + 10 * M]) } };
  const S2 = L0(['awakeTxt'], st2), t = S2.err ? S2.err : tryV(() => S2.awakeTxt(now));
  check('…with more than three, the "…" stands for the earlier ones — before the last three, never after them', typeof t === 'string' && /\(…, /.test(t) && !/, …\)/.test(t), t);
}

// ===================================================================== 5 — "to lead at half-time": a level half is no lead
{
  const S = L0(['readPrice', 'cur', 'settings', 'fracLeftRaw'], { settings: { minConf: 60 } });
  const NM = { a: ['UCF', 'Central Florida', 'Knights'], h: ['IU', 'Indiana', 'Hoosiers'] };
  const g = { id: 9, sport: 'ncaam', status: 'inprogress', isClosed: false, period: 1, periodName: '1st Half', timeRemainingMinutes: 0, timeRemainingSeconds: 44, awayTeamScore: 36, homeTeamScore: 38, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'UCF' }, homeTeam: { key: 'IU' } };
  const r = S.err ? S.err : tryV(() => {
    const fr = S.fracLeftRaw(g, 'ncaam'), rec = { sport: 'ncaam', names: NM, frac: fr, fracRaw: fr, live: { away: 36, home: 38, pnum: 1, period: '1st Half', clock: '0:44' }, pred: { projected_points: { away: 75.9, home: 80.9 }, team_picks: [], player_props: [] } };
    Object.assign(S.cur, { game: g, sport: 'ncaam', liveBox: [], liveTeamBox: [], livePeriods: null });
    return ['IU', 'UCF'].map(k => S.readPrice({ market: `${k} to lead at half-time`, probability: 50, team: k }, rec, g));
  });
  check('5: "IU to lead at half-time" and "UCF to lead at half-time" at 36-38 with 0:44 left leave room for a level half (they added to 100%: priced as the 1st half\'s moneyline, a level half a push)', Array.isArray(r) && r.every(Number.isFinite) && r[0] + r[1] < 0.97 && r[0] > 0.75 && r[1] < (/const PRD_LG = /.test(require('fs').readFileSync(process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) ? 0.15 : 0.1), r); // (1.70.12 (p) moved this pin: the 1st half's margin priced with men's college's measured half spread — ×1.52 of the time-scaled one, PRD; measured flat to the half's last 2:00 — so the side 2 down with 0:44 left leads 12.5%, not under 10%)
}


// ===================================================================== part 2 — the games list (🎯) watched: three readers' reports
const plain = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const NOW = Date.now(), HR = 3600e3, P3 = []; // (P3: part 3's checks that wait on a promise)

// L1-01 — a combo's chance now keeps a same-game pair's joint chance (its lift); never its legs multiplied as if apart
{
  const S = L0(['multiComboLive', 'cur']);
  const recA = { sport: 'soccer', pred: {}, settled: { picks: [{ ref: 'T1', done: 'won' }] } }, recB = { sport: 'soccer', pred: {} };
  const games = [{ key: 'soccer:1', sport: 'soccer', rec: recA }, { key: 'soccer:2', sport: 'soccer', rec: recB }];
  const legs = [{ gi: 0, ref: 'T1', c: 96, t: {} }, { gi: 1, ref: 'T2', c: 95, t: {} }, { gi: 1, ref: 'T3', c: 95, t: {} }];
  const x = { size: 3, c: 89, p: 0.96 * 0.927, games: 2, pairs: 1, legs, parts: [{ n: 1, p: 0.96 }, { n: 2, p: 0.927 }] };
  const r = S.err ? S.err : tryV(() => S.multiComboLive(x, games));
  check('L1-01: "3 legs · together 89%", its one leg won and the other game\'s pair not started — now is the pair\'s own 93% (it said 90%: .95 × .95)', !!r && r.pct === 93, r);
  const recB2 = { sport: 'soccer', pred: {}, settled: { picks: [{ ref: 'T2', done: 'won' }] } }, g2 = [games[0], { ...games[1], rec: recB2 }];
  const r2 = S.err ? S.err : tryV(() => S.multiComboLive(x, g2));
  check('…a leg of the pair in too: the other leg\'s own chance (the pair\'s lift was the two together — a guard)', !!r2 && r2.pct === 95, r2);
  check('…multiBuild keeps each part\'s own chance on the combo (a pair\'s joint)', /parts: best\.parts\.map\(x => \(\{ n: x\.legs\.length, p: x\.p \}\)\)/.test(require('fs').readFileSync(FILE, 'utf8')));
}

// L1-02 / L1-05 — tennis: a total the score has settled is never "wait for the drop"; after the final its tile says how it ended
{
  const S = L0(['tnDecided', 'cur', 'view', 'settings', 'predHtml', 'scalpHtml', 'tagBets'], { settings: { minConf: 60, learn: true } });
  const set = (g, tb = null) => ({ games: g, tiebreak: tb, isWinner: false });
  const mk = (s4a, s4h, st = 'inprogress', sa = 1, sh = 2) => ({ id: 1, sport: 'tennis', status: st, isClosed: st === 'final', period: 4, periodName: 'Set 4', awayTeamScore: sa, homeTeamScore: sh, awayTeamId: 11, homeTeamId: 22, awayTeam: { key: 'USA', name: 'USA' }, homeTeam: { key: 'ESP', name: 'Spain' }, dateTime: new Date(NOW - 3 * HR).toISOString(),
    additionalInfo: { bestOf: 5, tournamentLevel: 'atp_next_generation', tournamentName: 'Next Gen ATP Finals', awayScoreInfo: { setScores: [set(0), set(4, 7), set(2), set(s4a)], isServing: true }, homeScoreInfo: { setScores: [set(4), set(3, 4), set(4), set(s4h)] } } });
  const names = { a: ['R. Sakamoto', 'Rei Sakamoto'], h: ['M. Landaluce', 'Martin Landaluce'] };
  const tg = (pk, gm) => (S.err ? S.err : tryV(() => S.tnDecided({ market: 'Total Games' }, pk, gm, names)));
  check('L1-02: Next Gen, sets 1-2, 17 games, a 4th set to play (sets to 4) — Over 17.5 games is won already (it stayed open: the least it ended on was the games played)', tg('Over 17.5', mk(0, 0)) === 'won', tg('Over 17.5', mk(0, 0)));
  check('…and Under 20.5 lost (at least 21 games)', tg('Under 20.5', mk(0, 0)) === 'lost', tg('Under 20.5', mk(0, 0)));
  check('…Over 21.5 still open (21 is the least — a guard)', tg('Over 21.5', mk(0, 0)) === null, tg('Over 21.5', mk(0, 0)));
  const rec = { sport: 'tennis', label: 'R. Sakamoto vs M. Landaluce', kind: 'pre', at: NOW - 4 * HR, ver: '1.63.5', bar: 60, tb: 85, names,
    pred: { summary: 's', winner: { team: 'R. Sakamoto', win_probability: 54 }, projected_points: { away: 2.1, home: 2.0 }, team_picks: [{ market: 'Total Games', pick: 'Over 17.5', confidence: 83, team: 'game', reason: 'r', against: 'a' }, { market: 'Moneyline', pick: 'M. Landaluce', confidence: 64, team: 'M. Landaluce', reason: 'r', against: 'a' }], player_props: [], key_factors: [], risks: [] } };
  const look = gm => (S.err ? { h: S.err, s: S.err } : tryV(() => { S.tagBets(rec.pred, names, 'tennis'); Object.assign(S.cur, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: gm, sport: 'tennis', phase: 'done', key: 'tennis:1', liveBox: [] }); S.view.tab = 'team'; S.view.lmode = null; return { h: plain(S.predHtml()), s: plain(S.scalpHtml(rec)) }; }));
  const a = look(mk(1, 0)), tile = x => ((x && x.h && x.h.match(/Total [^]{0,90}?a total needs 85%/)) || [''])[0];
  check('L1-02: in play at 18 games the Total tile marks Over 17.5 won — never "wait for the drop" for a line the score has won', /^Total ✓ won — not a pick/.test(tile(a)), tile(a) || a);
  check('…and "Wait for the drop" no longer lists it', !!a && !/Over 17\.5/.test(a.s || ''), a && a.s);
  const b = look(mk(1, 4, 'final', 1, 3));
  check('L1-05: after the final (24 games) the tile says how it ended: "✓ won — not a pick" (it said only "not a pick")', /^Total ✓ won — not a pick/.test(tile(b)), tile(b) || b);
  check('…and "Totals that were not picks" marks it ✓', !!b && /Totals that were not picks .* ✓ Total Games Over 17\.5/.test(b.s || ''), b && b.s);
}

// L1-04, L1 / L3 nits — the record's words
{
  const S = L0(['genRecLine', 'psLine', 'osDiag', 'recordHtml', 'settings'], { settings: { minConf: 60, learn: true }, 'learn:soccer': { games: 3, mix: { pre: { n: 3, c: 4.5, m: 0.3 } } },
    preshrink: { at: NOW, r: 1, b: { '65-69': { n: 8, sum: 533, hit: 6 } } }, offscript: { at: NOW, s: { soccer: { r: 1, f: { n: 1, sum: 70, hit: 1 }, t: { n: 0, sum: 0, hit: 0 }, c: { n: 0, hit: 0 }, o: { n: 0, hit: 0 } } } } });
  const g = S.err ? S.err : tryV(() => S.genRecLine({ gen: { pre: { w: 2, l: 0, p: 0, bands: { '50-54': { n: 5, won: 2, sum: 260 } } } } }));
  check('L1-04: 📈 "before the game 2-0 (100%) · said 50-54% → hit 40% (5)" — the record is the lines shown, the bands every line worked out: it says so', typeof g === 'string' && /2-0 \(100%\) on the lines it showed · every line it worked out, shown or not: said 50-54% → hit 40% \(5\)/.test(g), g);
  const ps = S.err ? S.err : tryV(() => plain(S.psLine()));
  check('nit: "1 reviewed readings" → "1 reviewed reading"; "nothing changed until" → "nothing changes until"', typeof ps === 'string' && /: 1 reviewed reading, 8 picks/.test(ps) && /nothing changes until 12 readings/.test(ps), ps);
  const od = S.err ? S.err : tryV(() => S.osDiag());
  check('nit: 🔧 "1 readings, 1 leaning lines" → "1 reading, 1 leaning line"', typeof od === 'string' && /· 1 reading, 1 leaning line said/.test(od), od);
  const rh = S.err ? S.err : tryV(() => plain(S.recordHtml()));
  check('L3-03: soccer\'s record says "Totals before the game" (it said "before tip")', typeof rh === 'string' && /Totals before the game \(3\)/.test(rh) && !/before tip/.test(rh), typeof rh === 'string' ? (rh.match(/Totals before.{0,40}/) || [rh.slice(0, 80)])[0] : rh);
}

// L3-02 — the 95% cap is said as the cap, never as the track record
{
  const S = L0(['calTxt']);
  const a = S.err ? S.err : tryV(() => plain(S.calTxt({ market: 'Total Goals', pick: 'Over 2.5', confidence: 95, raw_confidence: 97, cap0: 97 })));
  check('L3-02: Claude said 97%, nothing graded, cut to 95% by the cap — "held to 95%", never "track record → 95%"', typeof a === 'string' && /Claude said 97% · held to 95%/.test(a) && !/track record/.test(a), a);
  const b = S.err ? S.err : tryV(() => plain(S.calTxt({ market: 'Total Goals', pick: 'Over 2.5', confidence: 95, raw_confidence: 93, cap0: 97 })));
  check('…the track record raising 93 to 97 and the cap holding it at 95: both said', typeof b === 'string' && /Claude said 93% · track record → 97% · held to 95%/.test(b), b);
  const c = S.err ? S.err : tryV(() => plain(S.calTxt({ market: 'Total Goals', pick: 'Over 2.5', confidence: 70, raw_confidence: 76 })));
  check('…the track record alone as before (a guard)', typeof c === 'string' && /Claude said 76% · track record → 70%/.test(c) && !/held to/.test(c), c);
}

// L1-03 / L3-01, L2-03, L2-04, the rows by start — the list's rows say where each game is
{
  const pre = (sport, label, names, winner, wp, pp, picks = [], extra = {}) => ({ sport, label, kind: 'pre', at: NOW - 5 * HR, ver: '1.63.5', bar: 60, tb: 85, names, pred: { summary: 's', winner: { team: winner, win_probability: wp }, projected_points: pp, team_picks: picks, player_props: [], key_factors: [], risks: [] }, ...extra });
  const tp = (market, pick, team, c) => ({ market, pick, team, counts: 'score', confidence: c, reason: 'r', against: 'a' });
  const store = { settings: { minConf: 60, learn: true },
    multi: { v: 1, sets: [{ id: 'm1', made: NOW - 6 * HR, kind: 'props', games: [
      { key: 'ncaam:3', sport: 'ncaam', id: 3, label: 'UCF @ IU', start: NOW + 2 * HR }, { key: 'tennis:5', sport: 'tennis', id: 5, label: 'A. Blanch vs D. Kumstat', start: NOW - 10 * 60000 },
      { key: 'soccer:2', sport: 'soccer', id: 2, label: 'SAS @ LEC', start: NOW - 3 * HR }, { key: 'ncaam:1', sport: 'ncaam', id: 1, label: 'GT @ FLA', start: NOW - 1.8 * HR }] }] },
    'pred:ncaam:1': pre('ncaam', 'GT @ FLA', { a: ['GT', 'Georgia Tech'], h: ['FLA', 'Florida'] }, 'FLA', 92, { away: 67, home: 90 }),
    'pred:soccer:2': pre('soccer', 'SAS @ LEC', { a: ['SAS', 'Sassuolo'], h: ['LEC', 'Lecce'] }, 'LEC', 55, { away: 1.3, home: 1.7 }, [tp('Double Chance', 'LEC or Draw', 'LEC', 72)], { settled: { at: NOW, final: { away: 1, home: 0 }, picks: [] } }),
    'pred:ncaam:3': pre('ncaam', 'UCF @ IU', { a: ['UCF', 'Central Florida'], h: ['IU', 'Indiana'] }, 'IU', 77, { away: 72, home: 85 }, [], { news: { at: NOW - 20 * 60000, items: [{ kind: 'bench', name: 'Sebastian Nanasi', team: 'IU', now: 'not in the starting eleven', lines: 0 }, { kind: 'out', name: 'Kirill Kaprizov', team: 'IU', now: 'Out', lines: 2 }] } }),
    bgLive: { 'ncaam:1': { at: NOW - 60000, st: 'live', sc: [71, 92], pn: '2nd Half', start: NOW - 1.8 * HR } } };
  const S = L0(['cur', 'view', 'settings', 'multiHtml'], store);
  const h = S.err ? S.err : tryV(() => { S.view.multi = 'm1'; return plain(S.multiHtml()); });
  const row = (lab, x = h) => (typeof x === 'string' ? (x.match(new RegExp(`${lab}[^]*?(?= SAS @ LEC | GT @ FLA | A\\. Blanch | UCF @ IU | Best player props)`)) || [''])[0] : '');
  // (1.65.0 f: a finished game is folded under "N results" while the others are on or to come — opened here, as a tap opens it)
  const hR = S.err ? S.err : tryV(() => { S.view.multiRes = { id: 'm1', open: true }; try { return plain(S.multiHtml()); } finally { delete S.view.multiRes; } });
  check('L1-03 / L3-01: a list game in play says so — "LIVE · GT 71-92 FLA · 2nd Half" from the background\'s read (it said "12:00 PM" as before the start)', /^GT @ FLA NCAAM · LIVE · GT 71-92 FLA · 2nd Half/.test(row('GT @ FLA')), row('GT @ FLA') || h);
  check('…a final one its score and its winner row\'s result: "Final · SAS 1-0 LEC ✗ LEC or Draw 72%"', /^SAS @ LEC Soccer · Final · SAS 1-0 LEC ✗ LEC or Draw 72%/.test(row('SAS @ LEC', hR)), row('SAS @ LEC', hR) || hR);
  check('L3-05: a match past its start that nothing read says is on is a "late start" (feedback batch, Dec 27 2026: "due" before), never live', /^A\. Blanch vs D\. Kumstat Tennis · (?:starting|late start) · /.test(row('A\\. Blanch')), row('A\\. Blanch') || h);
  // (1.65.0 f: the night's order — in play, then due and to come by their start, then the finished under "N results"; 1.63.6 had them by start)
  check('nit: the rows in order (they kept the order the games were picked in) — 1.65.0: in play, due, to come, then the results', typeof h === 'string' && typeof hR === 'string' && h.indexOf('GT @ FLA NCAAM') >= 0 && h.indexOf('GT @ FLA NCAAM') < h.indexOf('A. Blanch vs D. Kumstat Tennis') && h.indexOf('A. Blanch vs D. Kumstat Tennis') < h.indexOf('UCF @ IU NCAAM') && hR.indexOf('UCF @ IU NCAAM') < hR.indexOf('1 result') && hR.indexOf('1 result') < hR.indexOf('SAS @ LEC Soccer'), typeof h === 'string' ? h.slice(0, 400) : h);
  check('L2-04: late news as the news has each player — "not in the starting eleven", "now Out" — and "props are no legs here" only for the one with lines', /Sebastian Nanasi not in the starting eleven, Kirill Kaprizov now Out since the reading — Kirill Kaprizov's props are no legs here/.test(row('UCF @ IU')) && !/out of it/.test(row('UCF @ IU')), row('UCF @ IU') || h);
  check('L2-03: a props list says when a read game has no player props — it adds nothing to the list', /No player props in its reading — it adds nothing to this list/.test(row('GT @ FLA')), row('GT @ FLA') || h);
}

// L2-01 / L2-02 — the alt lines' combos under their own heading and "Under your bar"; "two legs each from one game" for several games
{
  const T = 60, store = { settings: { totalsHigh: false, minConf: T, learn: true } };
  const S = L0(['sgpBuild', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'settings', 'fracLeftRaw', 'goalCurve', 'multiHtml', 'multiBuilt', 'multiGames', 'multiGet'], store);
  const out = S.err ? { err: S.err } : tryV(() => {
    const FXM = require('./_sgp_fx')(S, T), R = {}, ids = { nba: 7, nhl: 101, soccer: 102 };
    for (const sport of ['nba', 'nhl', 'soccer']) { const m = FXM.moment(FXM.FX[sport]()), b = FXM.build(S, m, { at: 1700000000000 + Object.keys(R).length }); R[sport] = { ...JSON.parse(JSON.stringify(b.saved)), sport, kind: 'pre', bar: T }; }
    store.multi = { v: 1, sets: [{ id: 'mA', made: NOW, games: ['nba', 'nhl', 'soccer'].map(sp => ({ key: `${sp}:${ids[sp]}`, sport: sp, id: ids[sp], label: R[sp].label, start: NOW + 3 * HR })) }] };
    for (const sp of Object.keys(R)) store[`pred:${sp}:${ids[sp]}`] = R[sp];
    Object.assign(S.view, { multi: 'mA', multiAlt: true });
    const h = plain(S.multiHtml()), alt = h.slice(h.indexOf('▾ Alt lines')), s = S.multiGet('mA'), AB = S.multiBuilt(s, S.multiGames(s), T, 'alt');
    return { alt, under: AB.combos.filter(x => x.under).length, at: AB.combos.filter(x => !x.under).length, parts: AB.combos.every(x => Array.isArray(x.parts) && x.parts.reduce((t, y) => t + y.n, 0) === x.legs.length) };
  });
  const a = out && out.alt;
  check('L2-01: the alt lines\' combos have their heading, and the ones under your bar come under "Under your bar" (they ran on with the rest)', !!a && out.under > 0 && out.at > 0 && /Combos of alt lines across the games/.test(a) && /Under your bar · from \d+%/.test(a) && a.indexOf('Under your bar') > a.indexOf('Combos of alt lines'), out && (out.err || { under: out.under, at: out.at, alt: String(a).slice(0, 300) }));
  check('L2-02: a combo with pairs from two games says "two legs each from one game — each pair counted together" (it said "two legs of one game" of them all)', !!a && /, [^:]+: two legs each from one game — each pair counted together/.test(a), a && (a.match(/[^.]{0,80}two legs[^.]*/g) || []));
  check('…one pair: "two legs of one game" as before (a guard)', !!a && /[A-Z]+ @ [A-Z]+: two legs of one game/.test(a), a && (a.match(/[^.]{0,40}two legs[^.]*/g) || []));
  check('L1-01: each combo multiBuild makes keeps its parts (a pair\'s joint) for its chance now', !!out && out.parts === true, out && out.parts);
}

// nit — the picker on a props list
{
  const S = L0(['cur', 'view', 'settings', 'pickHtml'], { settings: { minConf: 60, dailyBudget: 50 } });
  const h = S.err ? S.err : tryV(() => { S.view.pick = { day: 0, sport: null, busy: new Set(), sel: [{ key: 'nba:2', sport: 'nba', id: 2, label: 'WIN @ USU', start: NOW + 8 * HR }, { key: 'ncaam:1', sport: 'ncaam', id: 1, label: 'ULM @ MISS', start: NOW + 2 * HR }], set: null }; return plain(S.pickHtml()); });
  check('nit: the picker says the list shows team picks, props or both (it said "the best team picks" on a props list)', typeof h === 'string' && /the best picks across them — team picks, player props or both, your choice on the list/.test(h), typeof h === 'string' ? (h.match(/then the list[^.]*/) || [h.slice(0, 200)])[0] : h);
  check('nit: "Picked" by start (ULM @ MISS 2 h away before WIN @ USU 8 h away — it kept the tap order)', typeof h === 'string' && h.indexOf('ULM @ MISS') >= 0 && h.indexOf('ULM @ MISS') < h.indexOf('WIN @ USU'), typeof h === 'string' ? h.slice(h.indexOf('Picked'), h.indexOf('Picked') + 200) : h);
}

// L3-05 / nit — the games bar: a match no read says is on is "due", not live; "1 result"
{
  const S = L0(['glRows', 'glHeadHtml', 'cur', 'view'], { bgLive: { 'soccer:9': { at: NOW - 30000, st: 'pre', sc: [0, 0], pn: 'Pre-Match', start: NOW - 60000 } } });
  const ix = { v: 1, g: { 'tennis:5': { l: 'A. Blanch vs D. Kumstat', st: NOW - 10 * 60000 }, 'soccer:9': { l: 'TRO @ BRE', st: NOW - 60000 }, 'nba:3': { l: 'BOS @ DAL', st: NOW - 26 * HR, f: [100, 98] } } };
  const r = S.err ? S.err : tryV(() => { const rows = S.glRows('', ix); return { secs: rows.map(x => `${x.k}:${x.sec}`).join(' '), head: plain(S.glHeadHtml(rows)) }; });
  check('L3-05: a tennis match past its start with no read saying it is on, and a soccer game the background\'s last read has at Pre-Match, are up next — never "live"', !!r && /tennis:5:next/.test(r.secs) && /soccer:9:next/.test(r.secs), r);
  const one = S.err ? null : tryV(() => plain(S.glHeadHtml(S.glRows('', { v: 1, g: { 'nba:3': ix.g['nba:3'] } }))));
  check('nit: one is "1 game", three "3 games" (the bar said "1 results"; 1.83.8: the menu\'s foot counts the games alone)', !!r && /‹ 3 games ›/.test(r.head) && /‹ 1 game ›/.test(one || '') && !/\b1 (?:games|results)\b/.test(`${r.head} ${one}`), r && [r.head, one]);
}

// L2-05 — the Live board never forgets a line it showed: every key a question has shown, and nothing of a part written before the box
{
  const NAMES = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'settings', 'tagBets', 'lbBuild', 'lbHtml', 'lbSeenOf', 'clearMemo: () => { lbMemo = null; }'];
  const g = (min, a, h, per) => ({ id: 7, sport: 'soccer', status: 'inprogress', isClosed: false, period: per || (min < 45 ? 1 : 2), periodName: (per || (min < 45 ? 1 : 2)) === 1 ? '1st Half' : '2nd Half', timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'FUL' }, homeTeam: { key: 'TOT' }, awayTeamScore: a, homeTeamScore: h, dateTime: new Date(NOW - HR).toISOString() });
  const scene = (store, picks, ppts) => { const X = L0(NAMES, store); if (X.err) return { err: X.err }; const F = require('./_sgp_fx')(X, 60), f = F.FX.soccer(); f.team_picks = picks(F.tp); f.props = []; if (ppts) f.ppts = ppts; const m = F.moment(f, null); X.tagBets(m.pred, m.rec.names, 'soccer'); return { X, rec: { ...m.rec, at: NOW - 2 * HR, kind: 'pre', bar: 60, pred: { ...m.pred, summary: 's' } } }; };
  const look = (sc, gm, boxAt = NOW, periods = null) => tryV(() => { const { X, rec } = sc; Object.assign(X.cur, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: gm, sport: 'soccer', phase: 'done', key: 'soccer:7', liveBox: [], livePeriods: periods, boxAt }); X.view.lmode = ''; X.view.tab = 'team'; X.clearMemo(); X.lbHtml(false); const B = X.lbBuild(false); return { show: B.show.map(x => `${x.t.promoted ? x.t.alt_pick : x.t.pick}`), hit: B.hit.map(x => (x.t.promoted ? x.t.alt_pick : x.t.pick)) }; });
  const st1 = { settings: { minConf: 60, learn: true, totalsHigh: false } }, A = scene(st1, tp => [tp('FUL Total Goals', 'Over 0.5', 'FUL', 74), tp('FUL Total Goals', 'Over 1.5', 'FUL', 58), tp('FUL Total Goals', 'Over 2.5', 'FUL', 52)], { away: 2.6, home: 1.0 });
  const s1 = A.err ? A : look(A, g(5, 0, 0)), s2 = A.err ? A : look(A, g(20, 1, 0)), s3 = A.err ? A : look(A, g(25, 2, 0));
  check('L2-05: one question, its line moving up (Over 0.5 → 1.5 → 2.5 on the board): Over 1.5 — read under your bar, shown at 1-0 — stays in WON once won (it left WON when the board moved on to Over 2.5)', !!s3 && Array.isArray(s3.hit) && s2.show?.includes('Over 1.5') && s3.show?.includes('Over 2.5') && s3.hit.includes('Over 1.5') && s3.hit.includes('Over 0.5'), { s1, s2, s3 });
  const q = 'T|total|score|game|1st half', st2 = { settings: { minConf: 60, learn: true, totalsHigh: false }, lbseen: { 'soccer:7': { at: NOW, q: { [q]: `${q}|under|1.5` } } } };
  const B = scene(st2, tp => [tp('1st Half Total Goals', 'Under 1.5', 'game', 58, { alt_pick: 'Under 2.5', alt_confidence: 80 })]);
  const r1 = B.err ? B : look(B, g(50, 0, 1, 2), 0, null), seen1 = B.err ? null : B.X.lbSeenOf('soccer:7').get(q);
  const PER = [{ label: '1st', sequence: 1, awayTeamScore: 0, homeTeamScore: 0 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 1 }];
  const r2 = B.err ? B : look(B, g(51, 0, 1, 2), NOW, PER);
  check('L2-05: a reload in the 2nd half, the box not read yet — the board\'s 1st-half line kept (Under 1.5, shown before the reload) is not written over by a line drawn as open', typeof seen1 === 'string' && seen1.split('\n').includes(`${q}|under|1.5`) && !seen1.split('\n').includes(`${q}|under|2.5`), { seen1, r1 });
  check('…and once the box is read, WON lists the 1st half\'s Under 1.5 (0-0 at half-time) — it was lost from WON', !!r2 && Array.isArray(r2.hit) && r2.hit.includes('Under 1.5'), r2);
  const st3 = { lbseen: {} }, P = L0(['lbSeenOf', 'lsPersist', '~lsDirty'], st3), Q = L0(['lbSeenOf', 'lsPersist', '~lsDirty'], st3);
  const u = P.err || Q.err || tryV(() => { const mq = Q.lbSeenOf('nhl:6'), mp = P.lbSeenOf('nhl:6'); mp.set('T|a', 'k1'); P.lsDirty.add('nhl:6'); P.lsPersist(); mq.set('T|a', 'k2'); Q.lsDirty.add('nhl:6'); Q.lsPersist(); return st3.lbseen['nhl:6'].q['T|a']; });
  check('…two tabs, one question, each its own line: storage keeps both lines (the later tab\'s wrote over the other\'s)', u === 'k1\nk2', u);
}

// ===================================================================== part 3 — the games list (🎯) watched: the readers' second batch
// L1-06 — 📈's second learner: a feature held back for want of games says so; "on the mark" only when it is
{
  const near = { n: 41, s: 3467, w: 30, b: { 7: { n: 11, s: 863, w: 10, g: 1 }, 8: { n: 19, s: 1593, w: 10, g: 2 }, 9: { n: 11, s: 1011, w: 10, g: 2 } }, g: 2 };
  const S = L0(['l2Html'], { 'learn2:ncaam': { v: 1, f: { near }, chat: { n: 0, bp: 0, bn: 0 } },
    'learn2:nhl': { v: 1, f: { near: { ...near, g: 6, b: { 8: { n: 30, s: 2550, w: 25, g: 2 } } }, watch: { n: 40, s: 3200, w: 32, b: { 8: { n: 40, s: 3200, w: 32 } } } }, chat: { n: 0, bp: 0, bn: 0 } } });
  const a = S.err ? S.err : tryV(() => plain(S.l2Html('ncaam', null)));
  check('L1-06: "Lines read at 90%+: 41 settled · said 85% · came in 73%" from 2 games — "from 2 games — corrects from 5" (it said "on the mark"; 1.69.0 names it "Lines read at 90%+" — there is no "Rarely miss" section now)', typeof a === 'string' && /Lines read at 90%\+: 41 settled · said 85% · came in 73% · from 2 games — corrects from 5/.test(a) && !/on the mark/.test(a), a);
  const b = S.err ? S.err : tryV(() => plain(S.l2Html('nhl', null)));
  check('…6 games, but the band it corrects by from 2: "not corrected yet — its 80–89% lines are from 2 games" (never "on the mark" 12 points off)', typeof b === 'string' && /came in 73% · not corrected yet — its 80–89% lines are from 2 games, it corrects from 5/.test(b), b);
  check('…a feature within 3 points of what it said is on the mark (a guard: 80% said, 80% came in)', typeof b === 'string' && /said 80% · came in 80% · on the mark/.test(b), b);
}

// L1-07 — 🔧: a review's own notes name the game reviewed, never the game on screen
{
  const st = { settings: { totalsHigh: false, minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true } };
  const fin = { id: 41, sport: 'ncaam', status: 'closed', isClosed: true, isPostProcessed: true, period: 2, periodName: 'Final', awayTeamScore: 110, homeTeamScore: 123, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'TNTC', name: 'Tennessee Tech' }, homeTeam: { key: 'ARIZ', name: 'Arizona' }, gameEndDateTime: new Date(NOW - 3 * HR).toISOString() };
  const stats = { playerBoxScores: [], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 55, homeTeamScore: 60 }, { label: '2nd', awayTeamScore: 55, homeTeamScore: 63 }], teamBoxScores: [] } };
  const fetch = async url => { const pth = new URL(typeof url === 'string' ? url : url.url).pathname; const body = /\/light$/.test(pth) ? { game: fin } : /\/stats$/.test(pth) ? stats : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
  class X { open() {} setRequestHeader() {} send() {} }
  const key = 'pred:ncaam:41';
  st[key] = { sport: 'ncaam', label: 'TNTC @ ARIZ', kind: 'pre', at: NOW - 6 * HR, start: new Date(NOW - 5 * HR).toISOString(), ver: '1.63.5', bar: 60, frac: 1, fracRaw: 1, names: { a: ['TNTC', 'Tennessee Tech'], h: ['ARIZ', 'Arizona'] },
    pred: { summary: 's', winner: { team: 'ARIZ', win_probability: 80 }, projected_points: { away: 78, home: 91.3 }, team_picks: [], player_props: [], key_factors: [], risks: [] } };
  const S = L0(['gradeOne', 'diag', 'cur'], st, { fetch, win: { XMLHttpRequest: X }, claude: () => ({ picks: [], projections: [], misses: [], reads: [], summary: 's', playbook: [] }), setTimeout: (fn, ms) => (ms <= 1000 ? setTimeout(fn, ms) : 0) });
  const done = S.err ? Promise.resolve(S.err) : (async () => {
    const x = new X(); x.open('GET', 'https://web.realapp.com/livefeed/all/feed'); x.setRequestHeader('real-request-token', 'dummy'); x.send();
    Object.assign(S.cur, { sport: 'tennis', key: 'tennis:5', game: { id: 5, sport: 'tennis', status: 'inprogress', period: 4, periodName: 'Set 4', awayTeamScore: 1, homeTeamScore: 2, awayTeam: { key: 'JPN', name: 'Japan' }, homeTeam: { key: 'ESP', name: 'Spain' } }, data: { sport: 'tennis', label: 'Rei Sakamoto vs Martin Landaluce' } });
    try { await S.gradeOne(key, st[key]); } catch (e) { return String(e); }
    const it = Object.values(S.diag.items).find(v => v.kind === 'Big miss on the total');
    return it ? it.samples : 'no "Big miss on the total" note';
  })();
  P3.push(done.then(r => check('L1-07: "Big miss on the total" of the TNTC @ ARIZ review names it — "ncaam TNTC @ ARIZ (its review)" — never the tennis match on screen', Array.isArray(r) && r.length > 0 && r.every(x => /ncaam TNTC @ ARIZ \(its review\)/.test(x)) && !r.some(x => /tennis|Sakamoto/.test(x)), r)));
}

// L3-09 — 🔧: the tennis review's reading of its feed names the match reviewed, never the game on screen
{
  const st = { settings: { totalsHigh: false, minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true } };
  const side = g => ({ setScores: g.map(x => ({ games: x })) });
  const fin = { id: 135113, sport: 'tennis', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', awayTeamScore: 3, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2, awayPlayerId: 11, homePlayerId: 12,
    awayTeam: { key: 'ESP', name: 'Spain' }, homeTeam: { key: 'CZE', name: 'Czechia' }, awayPlayer: { id: 11, firstName: 'Darwin', lastName: 'Blanch' }, homePlayer: { id: 12, firstName: 'Dominik', lastName: 'Kumstat' },
    gameEndDateTime: new Date(NOW - 3 * HR).toISOString(), additionalInfo: { bestOf: 5, tournamentLevel: 'atp_next_generation', awayScoreInfo: side([4, 2, 4, 4]), homeScoreInfo: side([2, 4, 1, 2]) } };
  const feed = { game: fin, plays: [{ id: 1, type: 'Game', additionalInfo: { server: 'away', winnerQualifier: 'away', points: [] } }] };
  const fetch = async url => { const pth = new URL(typeof url === 'string' ? url : url.url).pathname; const body = /\/light$/.test(pth) ? { game: fin } : /\/stats$/.test(pth) ? { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] } } : /\/feed$/.test(pth) ? feed : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
  class X { open() {} setRequestHeader() {} send() {} }
  const key = 'pred:tennis:135113';
  st[key] = { sport: 'tennis', label: 'D. Blanch vs D. Kumstat', kind: 'pre', at: NOW - 6 * HR, start: new Date(NOW - 5 * HR).toISOString(), ver: '1.63.5', bar: 60, frac: 1, fracRaw: 1, names: { a: ['D. Blanch', 'Darwin Blanch'], h: ['D. Kumstat', 'Dominik Kumstat'] },
    pred: { summary: 's', winner: { team: 'D. Blanch', win_probability: 80 }, projected_points: { away: 3, home: 1 }, team_picks: [], player_props: [], team_stats: [{ team: 'D. Blanch', stat: 'aces', projection: 5 }], key_factors: [], risks: [] } };
  const S = L0(['gradeOne', 'diag', 'cur'], st, { fetch, win: { XMLHttpRequest: X }, claude: () => ({ picks: [], projections: [], misses: [], reads: [], summary: 's', playbook: [] }), setTimeout: (fn, ms) => (ms <= 1000 ? setTimeout(fn, ms) : 0) });
  const done = S.err ? Promise.resolve(S.err) : (async () => {
    const x = new X(); x.open('GET', 'https://web.realapp.com/livefeed/all/feed'); x.setRequestHeader('real-request-token', 'dummy'); x.send();
    Object.assign(S.cur, { sport: 'nhl', key: 'nhl:9', game: { id: 9, sport: 'nhl', status: 'scheduled', awayTeam: { key: 'VAN' }, homeTeam: { key: 'LAK' } }, data: { sport: 'nhl', label: 'VAN @ LAK' } });
    try { await S.gradeOne(key, st[key]); } catch (e) { return String(e); }
    const it = Object.values(S.diag.items).find(v => v.kind === 'A tennis feed had no Set plays');
    return it ? it.samples : 'no "A tennis feed had no Set plays" note';
  })();
  P3.push(done.then(r => check('L3-09: the review\'s "A tennis feed had no Set plays" names "tennis D. Blanch vs D. Kumstat (its review)" — never the NHL game on screen', Array.isArray(r) && r.length > 0 && r.every(x => /tennis D\. Blanch vs D\. Kumstat \(its review\)/.test(x)) && !r.some(x => /VAN @ LAK|nhl/.test(x)), r)));
}

// L3-10 — 📈: a sport whose graded reading graded no pick says so — never "0-0 (0%)"
{
  const S = L0(['recordHtml', 'settings'], { settings: { minConf: 60, learn: true }, 'learn:tennis': { games: 1, gamesBy: { pre: 1, live: 0 } }, 'learn:nhl': { games: 2, gamesBy: { pre: 2, live: 0 }, rec: { 'Who wins': { w: 1, l: 1, p: 0 } } } });
  const h = S.err ? S.err : tryV(() => plain(S.recordHtml()));
  check('L3-10: "TENNIS 1 graded reading (1 pre-game · 0 in-game)" and no pick graded — "no pick graded yet", never "0-0 (0%)"', typeof h === 'string' && /TENNIS 1 graded reading \(1 pre-game · 0 in-game\) no pick graded yet/.test(h) && !/0-0 \(0%\)/.test(h), typeof h === 'string' ? (h.match(/TENNIS.{0,80}/) || [h.slice(0, 200)])[0] : h);
  check('…a sport with graded picks keeps its record: "NHL … 1-1 (50%)" (a guard)', typeof h === 'string' && /NHL 2 graded readings \(2 pre-game · 0 in-game\) 1-1 \(50%\)/.test(h), typeof h === 'string' ? (h.match(/NHL.{0,80}/) || [h.slice(0, 200)])[0] : h);
}

// L3-06 / L3-07 — a list's tennis legs in play: settled by the score where it can, else "not followed live"; a combo all in says so
{
  const set = g => ({ games: g, tiebreak: null, isWinner: false });
  const ten = { id: 5, sport: 'tennis', status: 'inprogress', isClosed: false, period: 2, periodName: 'Set 2', awayTeamScore: 1, homeTeamScore: 0, awayTeamId: 11, homeTeamId: 22, awayTeam: { key: 'USA', name: 'USA' }, homeTeam: { key: 'CZE', name: 'Czechia' }, dateTime: new Date(NOW - HR).toISOString(),
    additionalInfo: { bestOf: 3, awayScoreInfo: { setScores: [set(6), set(5)], isServing: true }, homeScoreInfo: { setScores: [set(4), set(3)] } } };
  const tnames = { a: ['A. Blanch', 'Darwin Blanch'], h: ['D. Kumstat', 'Dominik Kumstat'] };
  const tpk = (market, pick, team, c) => ({ market, pick, team, counts: 'score', confidence: c, reason: 'r', against: 'a' });
  const recT = { sport: 'tennis', label: 'A. Blanch vs D. Kumstat', kind: 'pre', at: NOW - 3 * HR, ver: '1.63.5', bar: 60, names: tnames, pred: { summary: 's', winner: { team: 'A. Blanch', win_probability: 84 }, projected_points: { away: 2, home: 0.8 }, team_picks: [tpk('Total Games', 'Over 15.5', 'game', 88), tpk('Match Winner', 'A. Blanch', 'A. Blanch', 84)], player_props: [], key_factors: [], risks: [] } };
  const recN = { sport: 'ncaam', label: 'GT @ FLA', kind: 'pre', at: NOW - 4 * HR, ver: '1.63.5', bar: 60, names: { a: ['GT', 'Georgia Tech'], h: ['FLA', 'Florida'] }, pred: { summary: 's', winner: { team: 'FLA', win_probability: 92 }, projected_points: { away: 67, home: 90 }, team_picks: [tpk('Moneyline', 'FLA', 'FLA', 92)], player_props: [], key_factors: [], risks: [] }, settled: { at: NOW, picks: [{ ref: 'T1', done: 'won' }] } };
  const S = L0(['multiLegLive', 'multiComboLive', 'multiCardHtml', 'multiLegHtml', 'tagBets', 'cur', 'view', 'settings'], { settings: { minConf: 60 } });
  const games = [{ key: 'tennis:5', sport: 'tennis', id: 5, label: 'A. Blanch vs D. Kumstat', start: NOW - HR, rec: recT }, { key: 'ncaam:1', sport: 'ncaam', id: 1, label: 'GT @ FLA', start: NOW - 2 * HR, rec: recN }];
  const L = (gi, ref, t, c) => ({ gi, ref, t, alt: false, isProp: false, c });
  const tot = L(0, 'T1', recT.pred.team_picks[0], 88), win = L(0, 'T2', recT.pred.team_picks[1], 84), fla = L(1, 'T1', recN.pred.team_picks[0], 92);
  const r = S.err ? { err: S.err } : tryV(() => {
    S.tagBets(recT.pred, tnames, 'tennis');
    Object.assign(S.cur, { key: 'tennis:5', sport: 'tennis', game: ten, data: recT, preds: { pre: recT, live: null, half: null, live2: null } });
    const lt = S.multiLegLive(tot, games), lw = S.multiLegLive(win, games);
    const c1 = { size: 2, c: 77, p: 0.77, legs: [tot, fla], parts: [{ n: 1, p: 0.88 }, { n: 1, p: 0.92 }], games: 2, pairs: 0 }, c2 = { size: 2, c: 81, p: 0.81, legs: [win, fla], parts: [{ n: 1, p: 0.84 }, { n: 1, p: 0.92 }], games: 2, pairs: 0 };
    return { lt, lw, legW: plain(S.multiLegHtml(win, games, 0)), legT: plain(S.multiLegHtml(tot, games, 0)), card1: plain(S.multiCardHtml(c1, games, 0, 'm1')), card2: plain(S.multiCardHtml(c2, games, 1, 'm1')),
      card3: (() => { const g3 = [games[0], { ...games[1], rec: { ...recN, settled: { at: NOW, picks: [{ ref: 'T1', done: 'push' }] } } }]; return plain(S.multiCardHtml(c1, g3, 2, 'm1')); })() };
  });
  check('L3-06: a tennis leg the score has settled (Over 15.5 games at 6-4, 5-3 — 18 played) is marked in now (it had no word at all)', !!r && r.lt && r.lt.done === 'won' && /✓ in now/.test(r.legT || ''), r && (r.err || { lt: r.lt, legT: r.legT }));
  check('L3-06: a tennis leg the score has not settled (Match Winner A. Blanch, 1 set up) says it is not followed live — never silent', !!r && r.lw && r.lw.nf === true && /not followed live — marked once the score settles it/.test(r.legW || ''), r && (r.err || { lw: r.lw, legW: r.legW }));
  check('…and a combo holding it says the match is not followed live — its leg counts at its chance as read in the now', !!r && /A\. Blanch vs D\. Kumstat: not followed live \(one-on-one\) — its legs count at the chance as read in the now/.test(r.card2 || '') && /now 84%/.test(r.card2 || ''), r && (r.err || r.card2));
  check('L3-07: a combo whose legs are all in (one settled, one the score settled) says "✓ every leg in now" — never "now 100%"', !!r && /✓ every leg in now/.test(r.card1 || '') && !/now 100%/.test(r.card1 || ''), r && (r.err || r.card1));
  check('…every leg decided with a push among them: said so — never "now 100%" nor "every leg in"', !!r && /every leg decided now — a push or void among them/.test(r.card3 || '') && !/now 100%|✓ every leg in/.test(r.card3 || ''), r && (r.err || r.card3));
}

// L3-08, the picker: games at one start keep their places; a game's state from the panel's own fresher word
{
  const ed = new Date(NOW).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }), d0 = new Date(NOW), sod = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate()).getTime(), t0 = Math.min(Math.ceil((NOW + 30 * 60000) / 60000) * 60000, sod + 864e5 - 60000), early = t => Math.max(sod + 60000, t); // (all on your own day)
  const sg = (id, a, h, st, extra = {}) => ({ id, sport: 'nhl', start: st, status: 'scheduled', isClosed: false, a: { key: a }, h: { key: h }, ...extra });
  const look = order => { const st = { settings: { minConf: 60, dailyBudget: 50 }, 'pred:nhl:12': { sport: 'nhl', label: 'ULM @ MISS', kind: 'pre', at: NOW - 5 * HR, ver: '1.63.5', bar: 60, pred: { summary: 's', winner: { team: 'MISS', win_probability: 90 }, team_picks: [], player_props: [] } }, 'pred:nhl:13': { sport: 'nhl', label: 'LOU @ UK', kind: 'pre', at: NOW - 5 * HR, ver: '1.63.5', bar: 60, pred: { summary: 's', winner: { team: 'UK', win_probability: 55 }, team_picks: [], player_props: [] } },
      bgLive: { 'nhl:12': { at: NOW - 60000, st: 'final', fin: true, sc: [2, 5] }, 'nhl:13': { at: NOW - 60000, st: 'live', sc: [1, 1], pn: '2nd' } } };
    const games = [sg(10, 'FLA', 'DET', t0), sg(11, 'EDM', 'OTT', t0), sg(12, 'ULM', 'MISS', early(NOW - 3 * HR), { status: 'inprogress' }), sg(13, 'LOU', 'UK', early(NOW - HR))];
    for (const d of new Set([ed, new Date(NOW + 864e5).toLocaleDateString('en-CA', { timeZone: 'America/New_York' }), new Date(NOW - 864e5).toLocaleDateString('en-CA', { timeZone: 'America/New_York' })])) st[`slate:nhl:${d}`] = { at: NOW, games: order(games) };
    const S = L0(['cur', 'view', 'settings', 'pickHtml'], st); if (S.err) return S.err;
    return tryV(() => { S.view.pick = { day: 0, sport: 'nhl', busy: new Set(), sel: [], set: null }; return plain(S.pickHtml()); }); };
  const a = look(g => g), b = look(g => g.slice().reverse()), ord = h => (typeof h === 'string' ? [h.indexOf('EDM @ OTT'), h.indexOf('FLA @ DET')] : [-1, -1]);
  check('L3-08: two games at one start in the order Real sent, then the other way round — the same order both times (by name: EDM @ OTT, FLA @ DET)', ord(a)[0] >= 0 && ord(a)[0] < ord(a)[1] && ord(b)[0] >= 0 && ord(b)[0] < ord(b)[1], [ord(a), ord(b)]);
  check('nit (list 2): the picker\'s state from the panel\'s own fresher read — ULM @ MISS "final" (Real\'s 20-minute list said "live · read"), LOU @ UK "live · read" (it said "read")', typeof a === 'string' && /ULM @ MISS final/.test(a) && /LOU @ UK live · read/.test(a), typeof a === 'string' ? (a.match(/(ULM @ MISS|LOU @ UK)[^A-Z]{0,30}/g) || a.slice(0, 300)) : a);
}

// nit (list 2) — the alt lines' combos have their own tally once any is settled
{
  const T = 60, store = { settings: { totalsHigh: false, minConf: T, learn: true } };
  const S = L0(['sgpBuild', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'settings', 'fracLeftRaw', 'goalCurve', 'multiHtml', 'multiBuilt', 'multiGames', 'multiGet'], store);
  const out = S.err ? { err: S.err } : tryV(() => {
    const FXM = require('./_sgp_fx')(S, T), R = {}, ids = { nba: 7, nhl: 101, soccer: 102 };
    for (const sport of ['nba', 'nhl', 'soccer']) { const m = FXM.moment(FXM.FX[sport]()), b = FXM.build(S, m, { at: 1700000000000 + Object.keys(R).length }); R[sport] = { ...JSON.parse(JSON.stringify(b.saved)), sport, kind: 'pre', bar: T }; }
    store.multi = { v: 1, sets: [{ id: 'mB', made: NOW, games: ['nba', 'nhl', 'soccer'].map(sp => ({ key: `${sp}:${ids[sp]}`, sport: sp, id: ids[sp], label: R[sp].label, start: NOW + 3 * HR })) }] };
    for (const sp of Object.keys(R)) store[`pred:${sp}:${ids[sp]}`] = R[sp];
    const s = S.multiGet('mB'), AB = S.multiBuilt(s, S.multiGames(s), T, 'alt'), l0 = AB.combos[0] && AB.combos[0].legs[0]; if (!l0) return { err: 'no alt combo' };
    const sp = s.games[l0.gi].sport, k = `pred:${sp}:${ids[sp]}`; store[k] = { ...store[k], settled: { at: NOW, final: { away: 0, home: 0 }, picks: [{ ref: l0.ref, done: 'lost' }], lines: { [l0.ref]: 'lost' } } };
    Object.assign(S.view, { multi: 'mB', multiAlt: true });
    const h = plain(S.multiHtml()); return { alt: h.slice(h.indexOf('▾ Alt lines')), lost: /✗ Lost\./.test(h.slice(h.indexOf('▾ Alt lines'))) };
  });
  check('nit (list 2): alt combos settled — the alt fold says "These combos so far: … lost" (it counted the main combos only)', !!out && out.lost && /Combos of alt lines across the games[^]*These combos so far: \d+ won · [1-9]\d* lost/.test(out.alt || ''), out && (out.err || String(out.alt).slice(0, 300)));
}

// ===================================================================== part 4 — the games list (🎯) watched: the last defects
// L1-08 — 📈: why the confidence correction hasn't started names both conditions (15 graded picks AND 6 readings — bandOk)
{
  const B = { '90+': { n: 36.2, hit: 30.3, sum: 3369.7, g: 4.9 }, '85-89': { n: 17.8, hit: 10.9, sum: 1543.3, g: 3.9 }, '65-69': { n: 16.8, hit: 9.9, sum: 1132.6, g: 4.9 }, '70-74': { n: 6, hit: 4, sum: 430, g: 3 } };
  const S = L0(['kindCalTxt', 'recordHtml', 'settings'], { settings: { minConf: 60, learn: true }, 'learn:ncaam': { games: 5, gamesBy: { pre: 5, live: 0 }, calib: B, calibKind: { pre: B }, calibV: 99, rec: { 'Who wins': { w: 3, l: 2, p: 0 } } } });
  const k = S.err ? S.err : tryV(() => S.kindCalTxt({ calib: B, calibKind: { pre: B } }));
  check('L1-08: "Confidence check by kind of reading" says a band needs 15 picks from 6 readings, and how far the bands with 15+ picks are ("90+%: 36 picks from 5 readings") — it said "no band has 15 of them yet" beside a band of 36', typeof k === 'string' && /no band has 15 of them from 6 readings yet \(90\+%: 36 picks from 5 readings, 85-89%: 18 picks from 4 readings, 65-69%: 17 picks from 5 readings so far\)/.test(k) && /Once a band has 15 picks of a kind from 6 readings/.test(k) && !/70-74%: /.test(k), k);
  const h = S.err ? S.err : tryV(() => plain(S.recordHtml()));
  check('L1-08: the record\'s line says the correction starts at 15 graded picks from 6 readings, with the bands short of the readings — never "15 graded picks" alone beside three bands past 15', typeof h === 'string' && /Confidence correction starts once a 5-point confidence band has 15 graded picks from 6 readings — 90\+%: 36 picks from 5 readings, 85-89%: 18 picks from 4 readings, 65-69%: 17 picks from 5 readings so far\./.test(h), typeof h === 'string' ? (h.match(/Confidence correction[^.]*\./) || [h.slice(0, 200)])[0] : h);
  const S2 = L0(['calWaitTxt']), w = S2.err ? S2.err : tryV(() => S2.calWaitTxt({ '80-84': { n: 15, hit: 12, sum: 1230, g: 5.97 } }));
  check('…readings short of 6 never round up to "6 readings" (5.97 → 5) — a guard', typeof w === 'string' && /80-84%: 15 picks from 5 readings so far/.test(w), w);
}

// L2-07 — the list's late news: a soccer game checked before Real posts the elevens is asked again (after 10 minutes) until they come
{
  const P = (id, teamId, first, last) => ({ id, teamId, firstName: first, lastName: last, name: `${first} ${last}`, injuryStatus: '', position: 'F' });
  const start = NOW + 88 * 60000, game = { id: 9, sport: 'soccer', status: 'Scheduled', dateTime: new Date(start).toISOString(), awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'CLT', name: 'Charlotte' }, homeTeam: { key: 'NE', name: 'Revolution' }, awayTeamScore: 0, homeTeamScore: 0, period: 0 };
  const players = [P(11, 1, 'Ann', 'Ay'), P(21, 2, 'Bob', 'Bee')]; for (let i = 0; i < 11; i++) players.push(P(100 + i, 1, 'A', `Start${i}`), P(200 + i, 2, 'H', `Start${i}`));
  const xi = t => Object.fromEntries(players.filter(p => p.teamId === t && /^Start/.test(p.lastName)).map((p, i) => [i + 1, { id: p.id, firstName: p.firstName, lastName: p.lastName, name: p.name }]));
  const noXi = { gameBoxScore: { teamBoxScores: [] } }, withXi = { gameBoxScore: { teamBoxScores: [{ teamId: 1, lineup: xi(1), bench: [{ id: 11, firstName: 'Ann', lastName: 'Ay', name: 'Ann Ay' }] }, { teamId: 2, lineup: xi(2), bench: [] }] } };
  let stats = noXi; const reads = [];
  const f = async url => { const p = new URL(url).pathname; reads.push(p); await new Promise(r => setTimeout(r, 1)); return { status: 200, ok: true, headers: { get: () => null }, json: async () => (/\/players$/.test(p) ? { players } : /\/light$/.test(p) ? { game } : /\/stats$/.test(p) ? stats : {}) }; };
  const A = L0(['lnSnap']), n0 = A.err ? null : tryV(() => A.lnSnap({ game, players: { players }, stats: noXi }, 'soccer'));
  const prop = (player, line) => ({ player, market: 'Shots', pick: 'over', line, confidence: 75, reason: 'r', against: 'a', projection: line + 1, range_low: 0, range_high: line + 3 });
  const rec = { at: NOW - 5 * HR, ver: '1.63.5', kind: 'pre', sport: 'soccer', label: 'CLT @ NE', names: { a: ['CLT', 'Charlotte'], h: ['NE', 'Revolution'] }, frac: 1, fracRaw: 1, bar: 60, live: null, start: game.dateTime, news0: { ...(n0 || {}), at: NOW - 5 * HR },
    pred: { winner: { team: 'NE', win_probability: 60 }, projected_points: { away: 1.2, home: 1.6 }, team_picks: [], player_props: [prop('Ann Ay', 1.5), prop('Bob Bee', 1.5)], player_projections: [{ player: 'Ann Ay', team: 'CLT', stats: [{ stat: 'MIN', value: '85' }] }, { player: 'Bob Bee', team: 'NE', stats: [{ stat: 'MIN', value: '85' }] }] } };
  const store = { settings: { minConf: 60, open: true, apiKey: 'sk-ant-test' }, 'pred:soccer:9': JSON.parse(JSON.stringify(rec)), multi: { v: 1, sets: [{ id: 'm1', made: NOW - 6 * HR, games: [{ key: 'soccer:9', sport: 'soccer', id: 9, label: 'CLT @ NE', start }], kind: 'props' }] } };
  const M = L0(['mlTick', 'cur', 'wrappedFetch'], store, { fetch: f, doc: { hidden: false, title: '' }, setTimeout: quickRL, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
  const back = () => { const o = store.lnSt && store.lnSt['soccer:9']; if (o) o.ask = (+o.ask || 0) - 11 * 60000; }; // (ten minutes and more since it was asked)
  P3.push((M.err ? Promise.resolve({ err: M.err }) : (async () => {
    await M.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); reads.length = 0;
    Object.assign(M.cur, { key: 'nhl:999', sport: 'nhl', phase: 'idle' });
    await M.mlTick(); const first = reads.slice(), ml1 = store.lnSt?.['soccer:9']?.ml; reads.length = 0;
    await M.mlTick(); const soon = reads.slice(); // (inside the ten minutes: nothing)
    stats = withXi; back(); await M.mlTick(); const again = reads.slice(), items = ((store['pred:soccer:9'].news || {}).items || []).map(x => `${x.kind}:${x.name}`), ml2 = store.lnSt?.['soccer:9']?.ml; reads.length = 0;
    back(); await M.mlTick(); const after = reads.slice();
    return { first: first.length, ml1: ml1 || null, soon: soon.length, again: again.length, items, ml2: !!ml2, after: after.length };
  })().catch(e => ({ err: String(e).slice(0, 200) }))).then(r => {
    check('L2-07: a soccer list game checked at T-88 with no eleven posted is not marked done — and asked again 10+ minutes later, when the elevens are up: "Ann Ay" on the bench reaches the list (it was never asked again)', !!r && !r.err && r.first === 3 && r.ml1 === null && r.again === 1 && r.items.includes('bench:Ann Ay'), r);
    check('…gently: never inside the 10 minutes, and once an answer has the elevens it is done (no more asks)', !!r && !r.err && r.soon === 0 && r.ml2 && r.after === 0, r);
  }));
}

// list 2 (low) — an alt line the same as the main line is one bet: dropped before any ref, grade or count is made of it
{
  const S = L0(['tidyProps']);
  const pred = { player_props: [{ player: 'Kyle Connor', market: 'Points', pick: 'over', line: '0.5', confidence: 95, alt_line: 'Over 0.5', alt_confidence: 95, alt_hit_rate: '9/10' }, { player: 'Mark Scheifele', market: 'Points', pick: 'over', line: '1.5', confidence: 70, alt_line: 'Over 0.5', alt_confidence: 92 }, { player: 'Kirill Kaprizov', market: 'Shots on Goal', pick: 'under', line: '3.5', confidence: 80, alt_line: 'Over 3.5', alt_confidence: 20 }, { player: 'Matt Boldy', market: 'Points', pick: 'over', line: '1+', confidence: 88, alt_line: 'Over 0.5', alt_confidence: 88 }],
    team_picks: [{ market: 'Total Goals', pick: 'Over 2.5', team: 'game', confidence: 90, alt_pick: 'over 2.5', alt_confidence: 90 }, { market: 'Spread', pick: 'WPG -1.5', team: 'WPG', confidence: 62, alt_pick: 'WPG -1.5', alt_confidence: 62 }, { market: 'Spread', pick: 'WPG -1.5', team: 'WPG', confidence: 62, alt_pick: 'WPG +1.5', alt_confidence: 85 }] };
  const r = S.err ? S.err : tryV(() => { S.tidyProps(pred); return { props: pred.player_props.map(t => `${t.alt_line || '-'}|${t.alt_confidence ?? '-'}|${t.alt_hit_rate ?? '-'}`), team: pred.team_picks.map(t => `${t.alt_pick || '-'}|${t.alt_confidence ?? '-'}`) }; });
  check('list 2: "Points Over 0.5 95%" with alt line "Over 0.5" 95% — the alt is dropped with its numbers (it was graded and counted twice, P2 and P2A); a rung "1+" is the same line', !!r && !r.err && r.props[0] === '-|-|-' && r.props[3] === '-|-|-', r);
  check('…a team pick\'s alt_pick the same as its pick ("Over 2.5" / "over 2.5", "WPG -1.5" twice) — dropped too', !!r && !r.err && r.team[0] === '-|-' && r.team[1] === '-|-', r);
  check('…a safer alt (Over 0.5 under Over 1.5, WPG +1.5) and an alt on the other side are kept (a guard)', !!r && !r.err && r.props[1] === 'Over 0.5|92|-' && r.props[2] === 'Over 3.5|20|-' && r.team[2] === 'WPG +1.5|85', r);
}

// list 2 (low) — the tray: a team game past its start with nothing read saying it is on is "due", never "live"
{
  const S = L0(['glRows', 'glRowHtml', 'glHeadHtml', 'cur', 'view']);
  const ix = { v: 1, g: { 'nhl:7': { l: 'ANA @ BUF', st: NOW - 9 * 60000 }, 'ncaam:8': { l: 'MIZ @ NEB', st: NOW - 4 * 60000 }, 'nhl:6': { l: 'WPG @ MIN', st: NOW + HR } } };
  const r = S.err ? S.err : tryV(() => { const rows = S.glRows('', ix); return { secs: rows.map(x => `${x.k}:${x.sec}${x.due ? '+due' : ''}`).join(' '), head: plain(S.glHeadHtml(rows)), row: plain(S.glRowHtml(rows.find(x => x.k === 'nhl:7'))) }; });
  const r2 = S.err ? S.err : tryV(() => S.glRows('', { v: 1, g: { 'nba:5': { l: 'BOS @ DAL', st: NOW - 45 * 60000 } } }).map(x => `${x.k}:${x.sec}${x.due ? '+due' : ''}`).join(' '));
  check('list 2: two team games 4 and 9 minutes past their listed start, nothing read saying they are on — "due" under up next, never counted live (the tray said "3 live" while Real still had them scheduled)', !!r && !r.err && /nhl:7:next\+due/.test(r.secs) && /ncaam:8:next\+due/.test(r.secs) && !/ live/.test(r.head) && /starting ·/.test(r.row) /* (feedback batch, Dec 27 2026: "due" is "starting") */, r);
  check('…a team game 45 minutes past its start with nothing read is on by the clock (past GL_DUE, 30 min: "live" — a guard)', r2 === 'nba:5:live', r2);
}

// L3-11 — a finished tennis match never opened: its list legs settled by the final the panel holds, or "settled by the review" — never "not followed live" for good
{
  const t1 = { market: 'Match Winner', pick: 'D. Blanch', team: 'D. Blanch', counts: 'score', confidence: 84, reason: 'r', against: 'a' }, t2 = { market: 'Total Games', pick: 'Over 15.5', team: 'game', counts: 'score', confidence: 88, reason: 'r', against: 'a' };
  const names = { a: ['D. Blanch', 'Darwin Blanch'], h: ['J. Kumstat', 'Jakub Kumstat'] };
  const mk = final => ({ sport: 'tennis', kind: 'pre', at: NOW - 8 * HR, ver: '1.63.5', bar: 60, label: 'Blanch vs Kumstat', names, pred: { summary: 's', team_picks: [t1, t2], player_props: [], winner: { team: 'D. Blanch', win_probability: 84 } }, settled: { at: NOW - 3 * HR, firm: true, final, picks: [], open: 0 } });
  const S = L0(['multiLegLive', 'multiCardHtml', 'settleOf', 'tagBets', 'cur', 'view', 'settings'], { settings: { minConf: 60 } });
  const set = (g, w) => ({ games: g, tiebreak: null, isWinner: w });
  const fin = { id: 135113, sport: 'tennis', status: 'Final', isClosed: true, awayTeamScore: 3, homeTeamScore: 1, awayTeamId: 31, homeTeamId: 32, awayTeam: { key: 'D. Blanch', name: 'Darwin Blanch' }, homeTeam: { key: 'J. Kumstat', name: 'Jakub Kumstat' },
    additionalInfo: { bestOf: 5, awayScoreInfo: { setScores: [set(6, true), set(3, false), set(6, true), set(6, true)] }, homeScoreInfo: { setScores: [set(4, false), set(6, true), set(3, false), set(2, false)] } } };
  const r = S.err ? { err: S.err } : tryV(() => {
    const L = (rec, ref, t) => ({ gi: 0, ref, t, alt: false, isProp: false, c: t.confidence }), G = rec => [{ key: 'tennis:135113', sport: 'tennis', id: 135113, label: 'Blanch vs Kumstat', start: NOW - 5 * HR, rec }];
    const old = mk({ away: 3, home: 1 }); S.tagBets(old.pred, names, 'tennis');
    const lo = [S.multiLegLive(L(old, 'T1', t1), G(old)), S.multiLegLive(L(old, 'T2', t2), G(old))];
    const card = plain(S.multiCardHtml({ size: 2, c: 74, p: 0.74, legs: [L(old, 'T1', t1), L(old, 'T2', t2)], parts: [{ n: 2, p: 0.74 }], games: 1, pairs: 1 }, G(old), 0, 'm1'));
    const se = S.settleOf(mk(null), 'tennis', fin, null, true), now = mk(se && se.final);
    const ln = [S.multiLegLive(L(now, 'T1', t1), G(now)), S.multiLegLive(L(now, 'T2', t2), G(now))];
    return { lo, card, final: se && se.final, ln };
  });
  check('L3-11: a finished match never opened ("Final · Blanch 3-1") — its Match Winner leg is marked in by the sets (it said "not followed live" for three hours)', !!r && !r.err && r.lo[0] && r.lo[0].done === 'won', r && (r.err || r.lo));
  check('…its Total Games leg, with no set scores kept, says it is settled by the review — and the combo waits for the review, never a "now" on its chance as read', !!r && !r.err && r.lo[1] && r.lo[1].rv === true && /settled by the review/.test(r.card) && /now: waits for the review of Blanch vs Kumstat/.test(r.card) && !/not followed live|now \d+%/.test(r.card), r && (r.err || { leg: r.lo[1], card: r.card }));
  check('…a tennis settlement keeps the sets with the final, and from them Total Games Over 15.5 (6-4 3-6 6-3 6-2: 36 games) is marked in', !!r && !r.err && r.final && r.final.ai && r.final.ai.awayScoreInfo.setScores.length === 4 && r.ln[1] && r.ln[1].done === 'won' && r.ln[0] && r.ln[0].done === 'won', r && (r.err || { final: r.final, ln: r.ln }));
}

// ===================================================================== review, round 1
// R1-1 — "Next Goal · BVB" is no who-wins side: never a flip of "Rest of the Match Result · FCA" (both were keyed result|rest of the game)
{
  const S = L0(['flipCheck', 'whoSide', 'betOf', 'tagBets', 'cur', 'settings'], { settings: { minConf: 60 } });
  const NM = { a: ['FCA', 'Augsburg', 'FC Augsburg'], h: ['BVB', 'Dortmund', 'Borussia Dortmund'] };
  const r = S.err ? { err: S.err } : tryV(() => {
    const old = { at: NOW - 1200e3, sport: 'soccer', names: NM, live: { away: 1, home: 1 }, pred: { team_picks: [{ market: 'Rest of the Match Result', pick: 'FCA', team: 'FCA', confidence: 72, reason: 'r', against: 'a' }], player_props: [] } };
    S.tagBets(old.pred, NM, 'soccer');
    const pred = { team_picks: [{ market: 'Next Goal', pick: 'BVB', team: 'BVB', confidence: 70, reason: 'r', against: 'a' }], player_props: [] };
    S.flipCheck(pred, [{ slot: 'live', rec: old }], () => 55, NM, 'soccer');
    const ws = q => S.whoSide({ market: q[0], pick: q[1], confidence: 70 }, false, NM, 'soccer');
    return { flip: pred.team_picks[0].flip || null, next: [['Next Goal', 'BVB'], ['Who scores next?', 'FCA'], ['Next Goal (2nd half)', 'FCA'], ['Team to score next', 'FCA']].map(q => ws(q)), rest: ws(['Rest of the Match Result', 'FCA']), bet: S.betOf({ market: 'Next Goal', pick: 'BVB', team: 'BVB' }, false, false, NM, 'soccer') };
  });
  check('R1-1: "Next Goal · BVB" read after "Rest of the Match Result · FCA" is no flip of it (it was: "vs Rest of the Match Result: FCA") — who scores next has no who-wins side, its part of the game or not', !!r && !r.err && r.flip === null && r.next.every(x => x === null) && r.bet === null, r);
  check('…"Rest of the Match Result · FCA" keeps its side (a guard)', !!r && !r.err && r.rest && r.rest.key === 'result|rest of the game' && r.rest.dir === 'a', r && (r.err || r.rest));
}

// R1-2 — the list's winner row from a final: a tennis spread with no unit may count games; a regulation-only question never from a final with overtime in it
{
  const S = L0(['multiWinDone', 'multiLegLive', 'cur', 'settings'], { settings: { minConf: 60 } });
  const NM = { a: ['D. Blanch', 'Darwin Blanch', 'Blanch'], h: ['D. Kumstat', 'Dino Kumstat', 'Kumstat'] };
  const wd = (sp, nm, m, p, sc) => (S.err ? S.err : tryV(() => { const t = { market: m, pick: p, confidence: 75 }; return S.multiWinDone({ sport: sp, names: nm, pred: { team_picks: [t] } }, { kind: 'row', t }, { st: 'final', sc }); }));
  const ss = arr => arr.map(g => ({ games: g, tiebreak: null, isWinner: false }));
  const leg = (m, p, A, H) => (S.err ? S.err : tryV(() => { const t = { market: m, pick: p, confidence: 80 }, rec = { sport: 'tennis', label: 'Blanch vs Kumstat', names: NM, settled: { final: { away: A.filter((x, i) => x > H[i]).length, home: H.filter((x, i) => x > A[i]).length, ai: { bestOf: 3, awayScoreInfo: { setScores: ss(A) }, homeScoreInfo: { setScores: ss(H) } } } }, pred: { team_picks: [t], player_props: [] } };
    return S.multiLegLive({ gi: 0, t, alt: false, ref: 'T1', c: 80, isProp: false }, [{ key: 'tennis:5', id: 5, sport: 'tennis', rec, label: 'Blanch vs Kumstat', start: NOW - 5 * HR }]); }));
  const t1 = [wd('tennis', NM, 'Spread', 'D. Blanch -3.5', [2, 0]), wd('tennis', NM, 'Handicap', 'D. Blanch -2.5', [2, 1]), leg('Spread', 'D. Blanch -3.5', [6, 6], [1, 0]), leg('Spread', 'D. Blanch +2.5', [4, 6, 2], [6, 3, 6])];
  check('R1-2: a tennis "Spread · D. Blanch -3.5" won 6-1 6-0 is never marked lost by the sets (it was) — no unit in its words and a line past the sets to win: the review\'s, on the row and as a leg', t1[0] === null && t1[1] === null && t1[2] && t1[2].rv === true && !t1[2].done && t1[3] && t1[3].rv === true && !t1[3].done, t1);
  const t2 = [wd('tennis', NM, 'Set Handicap', 'D. Blanch -1.5', [2, 1]), wd('tennis', NM, 'Handicap', 'D. Blanch +1.5', [1, 2]), wd('tennis', NM, 'Match Winner', 'D. Blanch', [2, 1])];
  check('…a set handicap by its words, a line under the sets to win (+1.5) and the match winner still settled by the sets (a guard)', t2[0] === 'lost' && t2[1] === 'won' && t2[2] === 'won', t2);
  const NH = { a: ['BOS', 'Boston', 'Bruins'], h: ['TOR', 'Toronto', 'Maple Leafs'] };
  const t3 = [wd('nhl', NH, '3-Way Result (Regulation)', 'BOS', [3, 2]), wd('nhl', NH, '60 Minute Line', 'BOS', [3, 2]), wd('nhl', NH, 'Regulation Winner', 'BOS', [3, 2])];
  check('R1-2: NHL "3-Way Result (Regulation)", "60 Minute Line", "Regulation Winner" · BOS on a 3-2 final (overtime or a shoot-out may be in it) — left to the review (it said won)', t3.every(x => x === null), t3);
  const t4 = [wd('nhl', NH, '3-Way Result (Regulation)', 'BOS', [5, 2]), wd('nhl', NH, 'Moneyline', 'BOS', [3, 2]), wd('nhl', NH, 'Puck Line', 'BOS +1.5', [2, 3]), wd('soccer', NH, '3-Way Result', 'BOS', [2, 1])];
  check('…won by two or more (no overtime ends so), a moneyline, a puck line and soccer\'s 3-way still settled from the final (a guard)', t4[0] === 'won' && t4[1] === 'won' && t4[2] === 'won' && t4[3] === 'won', t4);
}

// R1-3 — the combos: a both-sides shots-on-target total is its two sides added, draw by draw
{
  const S = L0(['sgpPrep', 'sgpSim', 'sgpVar', 'tagBets', 'fracLeftRaw', 'goalCurve', 'cur', 'settings', 'supportOf'], { settings: { minConf: 60, learn: true, totalsHigh: false } });
  const run = saves => (S.err ? { err: S.err } : tryV(() => {
    const fx = require('./_sgp_fx')(S, 60), F = fx.FX.soccer();
    F.team_picks = [{ market: 'Total Shots On Target (both sides)', pick: 'Over 6.5', team: 'game', counts: 'shots on target', projection: 9.6, confidence: 80, reason: 'r', against: 'a' }];
    for (const p of F.proj) if (/Leno|Vicario/.test(p.player)) p.stats[0].value = String(saves);
    const m = fx.moment(F, 0.6); fx.lend(S, m); S.tagBets(m.pred, m.rec.names, 'soccer');
    const rec = { ...m.rec, sport: 'soccer', pred: m.pred, names: m.rec.names, at: 1, label: m.rec.label };
    const prep = S.sgpPrep(rec, { recNow: rec, gameNow: m.game, data: { label: rec.label }, liveG: true }); prep.seed = 12345;
    const sim = S.sgpSim(rec, prep), a = S.sgpVar(sim, 'ts:a:sot'), h = S.sgpVar(sim, 'ts:h:sot'), t = S.sgpVar(sim, 'ts:tot:sot');
    if (!a || !h || !t) return { err: 'missing' };
    let apart = 0, under = 0, ma = 0; const N = t.v.length;
    for (let i = 0; i < N; i++) { if (Math.abs(t.v[i] - a.v[i] - h.v[i]) > 1e-6) apart++; if (t.v[i] < a.v[i] || t.v[i] < h.v[i]) under++; ma += a.v[i] - (a.at0 || 0); }
    return { apart: apart / N, under: under / N, restA: Math.round((ma / N) * 100) / 100, muA: a.mu, smA: a.sm != null ? Math.round(a.sm * 100) / 100 : null, smH: h.sm != null ? Math.round(h.sm * 100) / 100 : null, muH: h.mu };
  }));
  const r = [run(4.5), run(2.2)];
  check('R1-3: "Total Shots On Target (both sides)" in the combos is the two sides\' own counts added in every draw — keepers\' saves over the sides\' numbers (4.5) and under them (2.2) (the total was thinned or topped up alone: draws with it under a side\'s own count, "a side\'s Over with the total\'s Under" inflated)', r.every(x => x && !x.err && x.apart === 0 && x.under === 0), r);
  check('…a side whose goals and the other keeper\'s saves come within a shot of its own number (FUL: 2.2 or 4.5 saves against 3) keeps that structure — topped up to its own number when short (2.2), as it is when over (4.5: a side never has fewer on target than its goals and the saves made against it); the side that agrees (TOT) as it is', r.every(x => x && !x.err && x.smA != null && Math.abs(x.restA - Math.max(x.muA, x.smA)) < 0.1 && x.smH != null && Math.abs(x.smH - x.muH) <= 0.5), r);
}

// R1-4 — the list's late news asked again gently: Real's box alone, at most 3 times, never re-opening the whole check after the game page's own
{
  const P = (id, teamId, first, last) => ({ id, teamId, firstName: first, lastName: last, name: `${first} ${last}`, injuryStatus: '', position: 'F' });
  const start = NOW + 70 * 60000, game = { id: 19, sport: 'soccer', status: 'Scheduled', dateTime: new Date(start).toISOString(), awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'CLT', name: 'Charlotte' }, homeTeam: { key: 'NE', name: 'Revolution' }, awayTeamScore: 0, homeTeamScore: 0, period: 0 };
  const players = [P(11, 1, 'Ann', 'Ay'), P(21, 2, 'Bob', 'Bee')]; for (let i = 0; i < 11; i++) players.push(P(100 + i, 1, 'A', `Start${i}`), P(200 + i, 2, 'H', `Start${i}`));
  const xi = t => Object.fromEntries(players.filter(p => p.teamId === t && /^Start/.test(p.lastName)).map((p, i) => [i + 1, { id: p.id, firstName: p.firstName, lastName: p.lastName, name: p.name }]));
  const noXi = { gameBoxScore: { teamBoxScores: [] } }, withXi = { gameBoxScore: { teamBoxScores: [{ teamId: 1, lineup: xi(1), bench: [{ id: 11, firstName: 'Ann', lastName: 'Ay', name: 'Ann Ay' }] }, { teamId: 2, lineup: xi(2), bench: [] }] } };
  let stats = noXi; const reads = [];
  const f = async url => { const p = new URL(url).pathname; reads.push(p); await new Promise(r => setTimeout(r, 1)); return { status: 200, ok: true, headers: { get: () => null }, json: async () => (/\/players$/.test(p) ? { players } : /\/light$/.test(p) ? { game } : /\/stats$/.test(p) ? stats : {}) }; };
  const A = L0(['lnSnap']), n0 = A.err ? null : tryV(() => A.lnSnap({ game, players: { players }, stats: noXi }, 'soccer'));
  const prop = (player, line) => ({ player, market: 'Shots', pick: 'over', line, confidence: 75, reason: 'r', against: 'a', projection: line + 1, range_low: 0, range_high: line + 3 });
  // (the game's own page checked it 15 minutes ago, in its last 75 minutes: no eleven posted — `noXi`, with which side is which)
  const rec = { at: NOW - 5 * HR, ver: '1.63.5', kind: 'pre', sport: 'soccer', label: 'CLT @ NE', names: { a: ['CLT', 'Charlotte'], h: ['NE', 'Revolution'] }, frac: 1, fracRaw: 1, bar: 60, live: null, start: game.dateTime, news0: { ...(n0 || {}), at: NOW - 5 * HR },
    news: { at: NOW - 15 * 60000, items: [], noXi: true, tm: [[1, 'CLT', 'Charlotte'], [2, 'NE', 'Revolution']] },
    pred: { winner: { team: 'NE', win_probability: 60 }, projected_points: { away: 1.2, home: 1.6 }, team_picks: [], player_props: [prop('Ann Ay', 1.5), prop('Bob Bee', 1.5)], player_projections: [{ player: 'Ann Ay', team: 'CLT', stats: [{ stat: 'MIN', value: '85' }] }, { player: 'Bob Bee', team: 'NE', stats: [{ stat: 'MIN', value: '85' }] }] } };
  const store = { settings: { minConf: 60, open: true, apiKey: 'sk-ant-test' }, 'pred:soccer:19': JSON.parse(JSON.stringify(rec)), multi: { v: 1, sets: [{ id: 'm2', made: NOW - 6 * HR, games: [{ key: 'soccer:19', sport: 'soccer', id: 19, label: 'CLT @ NE', start }], kind: 'props' }] } };
  const M = L0(['mlTick', 'cur', 'wrappedFetch'], store, { fetch: f, doc: { hidden: false, title: '' }, setTimeout: quickRL, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
  const back = () => { const o = store.lnSt && store.lnSt['soccer:19']; if (o) o.ask = (+o.ask || 0) - 11 * 60000; };
  P3.push((M.err ? Promise.resolve({ err: M.err }) : (async () => {
    await M.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); reads.length = 0;
    Object.assign(M.cur, { key: 'nhl:999', sport: 'nhl', phase: 'idle' });
    const rounds = [];
    for (let i = 0; i < 5; i++) { await M.mlTick(); rounds.push(reads.slice()); reads.length = 0; back(); }
    stats = withXi; await M.mlTick(); const late = reads.slice();
    return { rounds: rounds.map(x => x.join(' ')), xr: store.lnSt?.['soccer:19']?.xr, late: late.length, noXi: !!store['pred:soccer:19'].news?.noXi };
  })().catch(e => ({ err: String(e).slice(0, 200) }))).then(r => {
    check('R1-4: a soccer list game whose own page found no eleven yet is asked again for Real\'s box alone — one GET (/stats), never /light and /players again (it re-opened the whole check: 3 GETs a round)', !!r && !r.err && r.rounds[0] === '/games/19/sport/soccer/stats', r);
    check('…at most 3 times a game (held in lnSt): rounds 4 and 5 read nothing, nor does a later one when the elevens are up', !!r && !r.err && r.rounds.slice(0, 3).every(x => x === '/games/19/sport/soccer/stats') && r.rounds[3] === '' && r.rounds[4] === '' && r.xr === 3 && r.late === 0, r);
  }));
}

// R1-5 — "again" questions: the score as it stands settles none of them; "90 mins" is the whole game, not a part
{
  const S = L0(['scoreDecided', 'gameWindow', 'cur', 'settings'], { settings: { minConf: 60 } });
  const NM = { a: ['FCA', 'Augsburg', 'FC Augsburg'], h: ['BVB', 'Dortmund', 'Borussia Dortmund'] };
  const gm = { id: 777, sport: 'soccer', status: 'inprogress', period: 2, periodName: '2nd Half', timeRemainingMinutes: 60, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1, awayTeamId: 8, homeTeamId: 10, awayTeam: { key: 'FCA' }, homeTeam: { key: 'BVB' } };
  const r = S.err ? { err: S.err } : tryV(() => ({ btts: S.scoreDecided({ market: 'Both teams to score again', pick: 'Yes' }, 'Yes', gm, NM, 'soccer'), any: S.scoreDecided({ market: 'Any more goals', pick: 'Over 0.5', team: 'game' }, 'Over 0.5', gm, NM, 'soccer'), btts0: S.scoreDecided({ market: 'Both teams to score', pick: 'Yes' }, 'Yes', gm, NM, 'soccer'),
    w: ['fca to score again (90 mins) no', 'fca to score again (90 minutes) yes', 'fca to score again in the first 10 minutes yes'].map(x => (S.gameWindow(x, 'soccer', { live: { away: 1, home: 1 } }, 0.45) || {}).what || null) }));
  check('R1-5: "Both teams to score again · Yes" read at 1-1 is not won by the score already there (it was) — nor "Any more goals · Over 0.5"', !!r && !r.err && r.btts === null && r.any === null, r);
  check('…a plain "Both teams to score · Yes" at 1-1 still won (a guard)', !!r && !r.err && r.btts0 === 'won', r);
  check('R1-5: "to score again (90 mins)" / "(90 minutes)" count from the reading — the whole of the game in its words is no part of it (it fell back to the whole game\'s count); a first-10-minutes part keeps its own window (a guard)', !!r && !r.err && r.w[0] === 'rest of the game' && r.w[1] === 'rest of the game' && r.w[2] !== 'rest of the game', r && (r.err || r.w));
}

// R1-7 — a fight's or golf's leg, not followed live, says the review settles it (only tennis's score can)
{
  const S = L0(['multiLegLive', 'multiLegHtml', 'cur', 'view', 'settings'], { settings: { minConf: 60 } });
  const r = S.err ? { err: S.err } : tryV(() => {
    const NM = { a: ['J. Jones', 'Jon Jones'], h: ['S. Miocic', 'Stipe Miocic'] }, t = { market: 'Fight Winner', pick: 'J. Jones', team: 'J. Jones', confidence: 80, reason: 'r', against: 'a' };
    const rec = { sport: 'ufc', kind: 'pre', at: NOW - 3 * HR, label: 'Jones vs Miocic', names: NM, pred: { team_picks: [t], player_props: [], winner: { team: 'J. Jones', win_probability: 80 } } };
    const games = [{ key: 'ufc:4', id: 4, sport: 'ufc', rec, label: 'Jones vs Miocic', start: NOW - 20 * 60000 }], l = { gi: 0, t, alt: false, ref: 'T1', c: 80, isProp: false };
    return { lv: S.multiLegLive(l, games), h: plain(S.multiLegHtml(l, games, 0)) };
  });
  check('R1-7: a UFC leg past its start says "not followed live — settled by the review" (it said "marked once the score settles it": no score settles a fight here)', !!r && !r.err && r.lv && r.lv.nf === true && /not followed live — settled by the review/.test(r.h) && !/score settles/.test(r.h), r);
}

// R1-8 — the board's memory in storage: at most LS_PER (400) keys a game in all, however many lines each question has shown
{
  const st = { lbseen: {} }, S = L0(['lbSeenOf', 'lsPersist', '~lsDirty'], st);
  const r = S.err ? { err: S.err } : tryV(() => {
    const m = S.lbSeenOf('nba:1');
    for (let q = 0; q < 400; q++) m.set(`T|q${q}`, Array.from({ length: 8 }, (_, j) => `T|q${q}|over|${j}.5`).join('\n'));
    S.lsDirty.add('nba:1'); S.lsPersist();
    const Q = st.lbseen['nba:1'].q, vals = Object.values(Q);
    return { qs: vals.length, keys: vals.reduce((t, v) => t + String(v).split('\n').length, 0), newest: vals.every((v, i) => String(v).split('\n').pop() === `T|q${i}|over|7.5`) };
  });
  check('R1-8: 400 questions of 8 lines each — the game\'s stored memory holds 400 keys in all, each question its newest (it held 3,200)', !!r && !r.err && r.qs === 400 && r.keys <= 400 && r.newest, r);
}

// R1-9 — the games list: an old background "live" read is no word on the game — never LIVE past its likely end
{
  const S = L0(['multiNow', 'cur'], { bgLive: { 'nhl:31': { at: NOW - 4 * HR, st: 'live', sc: [2, 1], pn: '2nd' }, 'nhl:32': { at: NOW - 5 * 60000, st: 'live', sc: [1, 0], pn: '1st' }, 'nhl:33': { at: NOW - 40 * 60000, st: 'live', sc: [3, 3], pn: '3rd' } } });
  const r = S.err ? { err: S.err } : tryV(() => [S.multiNow({ key: 'nhl:31', id: 31, sport: 'nhl', start: NOW - 5 * HR }, {}), S.multiNow({ key: 'nhl:32', id: 32, sport: 'nhl', start: NOW - 30 * 60000 }, {}), S.multiNow({ key: 'nhl:33', id: 33, sport: 'nhl', start: NOW - 90 * 60000 }, {})].map(x => x && x.st));
  check('R1-9: a background "live" read 4 hours old, the game 5 hours past its start — not LIVE (it was, with no age limit)', Array.isArray(r) && r[0] !== 'live', r);
  check('…a fresh one is live, and one 40 minutes old while the game may still be on stays live (saying when it was read — a guard)', Array.isArray(r) && r[1] === 'live' && r[2] === 'live', r);
}

// ===================================================================== review, round 2
// R2-1 — the combos' shots on target keep their goals and the keeper's saves: a side short of its own number is topped up, never cut loose
{
  const S = L0(['sgpPrep', 'sgpSim', 'sgpVar', 'tagBets', 'fracLeftRaw', 'goalCurve', 'cur', 'settings', 'supportOf'], { settings: { minConf: 60, learn: true, totalsHigh: false } });
  const r = S.err ? { err: S.err } : tryV(() => {
    const fx = require('./_sgp_fx')(S, 60), F = fx.FX.soccer(); // (FUL's shots on target 5.0, its goals about 1.4, Vicario's saves 3.0: the structure about 4.4)
    for (const p of F.proj) if (/Vicario/.test(p.player)) p.stats[0].value = '3';
    const m = fx.moment(F); fx.lend(S, m); S.tagBets(m.pred, m.rec.names, 'soccer');
    const rec = { ...m.rec, sport: 'soccer', pred: m.pred, names: m.rec.names, at: 1, label: m.rec.label };
    const prep = S.sgpPrep(rec, { recNow: rec, gameNow: m.game, data: { label: rec.label }, liveG: !!m.liveG }); prep.seed = 12345;
    const sim = S.sgpSim(rec, prep), a = S.sgpVar(sim, 'ts:a:sot'), sv = S.sgpVar(sim, `pl:${sim.goalie.h.canon}:${sim.goalie.h.lab}`), G = sim.L.reg[0], N = a.v.length;
    let lowHi = 0, under = 0, mean = 0, s5 = 0, g2 = 0, both = 0;
    for (let i = 0; i < N; i++) { const A = a.v[i], V = sv.v[i]; mean += A; if (A <= 3 && V >= 4) lowHi++; if (A - (a.at0 || 0) < (G[i] - (+sim.prep.base.a || 0)) + (V - (sv.at0 || 0)) - 1e-6) under++; if (A >= 5) s5++; if (G[i] >= 2) g2++; if (A >= 5 && G[i] >= 2) both++; }
    return { lowHi: lowHi / N, under: under / N, mean: Math.round((mean / N) * 100) / 100, mu: a.mu, sm: a.sm != null ? Math.round(a.sm * 100) / 100 : null, joint: Math.round((both / N) * 1000) / 1000, ind: Math.round((s5 / N) * (g2 / N) * 1000) / 1000 };
  });
  check('R2-1: FUL\'s shots on target in the combos (its own 5.0, its goals and Vicario\'s saves about 4.4) stay its goals and the saves made against it, topped up to 5 — "FUL 3 or fewer on target with Vicario 4+ saves" never happens (it was 9.3% once the side was drawn on its own number alone)', !!r && !r.err && r.sm != null && r.lowHi === 0 && r.under === 0 && Math.abs(r.mean - 5) < 0.1, r);
  check('…and FUL\'s shots on target go with its goals (5+ on target and 2+ goals together more often than apart — it was drawn independent of them)', !!r && !r.err && r.joint > r.ind + 0.02, r);
}

// R2-2 — the list's ask again (Real's box alone) names a projected starter who is out of the matchday squad, as the whole check does
{
  const P = (id, teamId, first, last) => ({ id, teamId, firstName: first, lastName: last, name: `${first} ${last}`, injuryStatus: '', position: 'F' });
  const start = NOW + 80 * 60000, game = { id: 29, sport: 'soccer', status: 'Scheduled', dateTime: new Date(start).toISOString(), awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'CLT', name: 'Charlotte' }, homeTeam: { key: 'NE', name: 'Revolution' }, awayTeamScore: 0, homeTeamScore: 0, period: 0 };
  const players = [P(11, 1, 'Ann', 'Ay'), P(21, 2, 'Bob', 'Bee')]; for (let i = 0; i < 11; i++) players.push(P(100 + i, 1, 'A', `Start${i}`), P(200 + i, 2, 'H', `Start${i}`));
  const xi = t => Object.fromEntries(players.filter(p => p.teamId === t && /^Start/.test(p.lastName)).map((p, i) => [i + 1, { id: p.id, firstName: p.firstName, lastName: p.lastName, name: p.name }]));
  const noXi = { gameBoxScore: { teamBoxScores: [] } }, withXi = { gameBoxScore: { teamBoxScores: [{ teamId: 1, lineup: xi(1), bench: [] }, { teamId: 2, lineup: xi(2), bench: [{ id: 21, firstName: 'Bob', lastName: 'Bee', name: 'Bob Bee' }] }] } }; // (Ann Ay: in neither CLT's eleven nor its bench)
  let stats = noXi; const reads = [];
  const f = async url => { const p = new URL(url).pathname; reads.push(p); await new Promise(r => setTimeout(r, 1)); return { status: 200, ok: true, headers: { get: () => null }, json: async () => (/\/players$/.test(p) ? { players } : /\/light$/.test(p) ? { game } : /\/stats$/.test(p) ? stats : {}) }; };
  const A = L0(['lnSnap']), n0 = A.err ? null : tryV(() => A.lnSnap({ game, players: { players }, stats: noXi }, 'soccer'));
  const prop = (player, line) => ({ player, market: 'Shots', pick: 'over', line, confidence: 75, reason: 'r', against: 'a', projection: line + 1, range_low: 0, range_high: line + 3 });
  const rec = { at: NOW - 5 * HR, ver: '1.63.5', kind: 'pre', sport: 'soccer', label: 'CLT @ NE', names: { a: ['CLT', 'Charlotte'], h: ['NE', 'Revolution'] }, frac: 1, fracRaw: 1, bar: 60, live: null, start: game.dateTime, news0: { ...(n0 || {}), at: NOW - 5 * HR },
    pred: { winner: { team: 'NE', win_probability: 60 }, projected_points: { away: 1.2, home: 1.6 }, team_picks: [], player_props: [prop('Ann Ay', 1.5), prop('Bob Bee', 1.5)], player_projections: [{ player: 'Ann Ay', team: 'CLT', stats: [{ stat: 'MIN', value: '85' }] }, { player: 'Bob Bee', team: 'NE', stats: [{ stat: 'MIN', value: '85' }] }] } };
  const store = { settings: { minConf: 60, open: true, apiKey: 'sk-ant-test' }, 'pred:soccer:29': JSON.parse(JSON.stringify(rec)), multi: { v: 1, sets: [{ id: 'm3', made: NOW - 6 * HR, games: [{ key: 'soccer:29', sport: 'soccer', id: 29, label: 'CLT @ NE', start }], kind: 'props' }] } };
  const M = L0(['mlTick', 'cur', 'wrappedFetch'], store, { fetch: f, doc: { hidden: false, title: '' }, setTimeout: quickRL, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
  const back = () => { const o = store.lnSt && store.lnSt['soccer:29']; if (o) o.ask = (+o.ask || 0) - 11 * 60000; };
  P3.push((M.err ? Promise.resolve({ err: M.err }) : (async () => {
    await M.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); reads.length = 0;
    Object.assign(M.cur, { key: 'nhl:999', sport: 'nhl', phase: 'idle' });
    await M.mlTick(); const first = reads.length; reads.length = 0;
    stats = withXi; back(); await M.mlTick(); const again = reads.slice();
    const nw = store['pred:soccer:29'].news || {};
    return { first, again: again.join(' '), items: (nw.items || []).map(x => `${x.kind}:${x.name}`), kept: Array.isArray(nw.pl) };
  })().catch(e => ({ err: String(e).slice(0, 200) }))).then(r => {
    check('R2-2: a projected starter out of the matchday squad (Ann Ay: in Real\'s players list, in neither the eleven nor the bench) is named by the list\'s ask again — still Real\'s box alone, one GET (it was never named: the ask again had no players list)', !!r && !r.err && r.first === 3 && r.again === '/games/29/sport/soccer/stats' && r.items.includes('bench:Ann Ay'), r);
    check('…the names kept for it go once the elevens are in (a guard)', !!r && !r.err && r.kept === false, r);
  }));
}

// R2-3 — "Next Scoring Play" has no who-wins side (it was result|game: a flip of "Moneyline · KC"); who-wins keys unchanged
{
  const S = L0(['flipCheck', 'tagBets', 'pickSide', 'cur', 'settings'], { settings: { minConf: 60 } });
  const NM = { a: ['KC', 'Kansas City', 'Chiefs'], h: ['BUF', 'Buffalo', 'Bills'] }, NS = { a: ['FCA', 'Augsburg', 'FC Augsburg'], h: ['BVB', 'Dortmund', 'Borussia Dortmund'] };
  const r = S.err ? { err: S.err } : tryV(() => {
    const old = { at: NOW - 1200e3, sport: 'nfl', names: NM, live: { away: 7, home: 3 }, pred: { team_picks: [{ market: 'Moneyline', pick: 'KC', team: 'KC', confidence: 72, reason: 'r', against: 'a' }], player_props: [] } };
    S.tagBets(old.pred, NM, 'nfl');
    const pred = { team_picks: [{ market: 'Next Scoring Play', pick: 'BUF', team: 'BUF', confidence: 70, reason: 'r', against: 'a' }], player_props: [] };
    S.flipCheck(pred, [{ slot: 'live', rec: old }], () => 55, NM, 'nfl');
    const ps = (sp, nm, m, p) => { const x = S.pickSide({ market: m, pick: p, confidence: 70 }, false, false, nm, sp); return x ? `${x.key}:${x.dir}` : null; };
    return { flip: pred.team_picks[0].flip || null, team: ps('soccer', NS, 'Next Scoring Team', 'BVB'),
      keep: [ps('nfl', NM, 'Moneyline', 'KC'), ps('nfl', NM, 'Spread', 'BUF -3.5'), ps('soccer', NS, 'Draw No Bet', 'BVB'), ps('soccer', NS, 'Asian Handicap', 'BVB +0.25'), ps('nfl', NM, '1st Quarter Winner', 'KC'), ps('soccer', NS, '3-Way Result', 'BVB'), ps('soccer', NS, '1X2', 'FCA'), ps('nfl', NM, '60 Minute Line', 'KC'), ps('soccer', NS, 'Double Chance', 'BVB or Draw'), ps('soccer', NS, 'Rest of the Match Result', 'FCA'), ps('soccer', NS, 'Total goals', 'Over 2.5')] };
  });
  check('R2-3: "Next Scoring Play · BUF" read after "Moneyline · KC" is no flip of it (it was: "vs Moneyline: KC") — nor is "Next Scoring Team" a who-wins side', !!r && !r.err && r.flip === null && r.team === null, r);
  check('…the who-wins sides of a moneyline, spread, draw no bet, Asian handicap, quarter winner, 3-way, 1X2, 60-minute line, double chance, rest of the match and a total\'s key unchanged (a guard)', !!r && !r.err && JSON.stringify(r.keep) === JSON.stringify(['result|game:a', 'result|game:h', 'result|game:h', 'result|game:h', 'result|1st quarter:a', 'result|game:h', 'result|game:a', 'result|game:a', 'result|game:h', 'result|rest of the game:a', 'total|game|game:over']), r && (r.err || r.keep));
}

// ===================================================================== review, round 3
// R3-1 — round 2's rule took the side off every who-wins market worded beyond betOf's words ("In-Play Moneyline", "Full Game Winner",
// "Who will win?"): no chasing and the Winner tile lost them. Only a market naming another question has no side.
{
  const S = L0(['flipCheck', 'tagBets', 'pickSide', 'cur', 'settings'], { settings: { minConf: 60 } });
  const NB = { a: ['LAL', 'Lakers', 'Los Angeles Lakers'], h: ['BOS', 'Celtics', 'Boston Celtics'] }, NS = { a: ['FCA', 'Augsburg', 'FC Augsburg'], h: ['BVB', 'Dortmund', 'Borussia Dortmund'] };
  const r = S.err ? { err: S.err } : tryV(() => {
    const ps = (sp, nm, m, p) => { const x = S.pickSide({ market: m, pick: p, confidence: 70 }, false, false, nm, sp); return x ? x.key : null; };
    const flipOf = m => {
      const old = { at: NOW - 1200e3, sport: 'nba', names: NB, live: { away: 50, home: 52 }, pred: { team_picks: [{ market: 'Moneyline', pick: 'BOS', team: 'BOS', confidence: 72, reason: 'r', against: 'a' }], player_props: [] } };
      S.tagBets(old.pred, NB, 'nba');
      const pred = { team_picks: [{ market: m, pick: 'LAL', team: 'LAL', confidence: 70, reason: 'r', against: 'a' }], player_props: [] };
      S.flipCheck(pred, [{ slot: 'live', rec: old }], () => 55, NB, 'nba');
      return pred.team_picks[0].flip ? 'flip' : null;
    };
    return {
      keep: ['Full Game Winner', 'Full Game Moneyline', 'In-Play Moneyline', 'Overall Winner', 'Straight Up', 'Who will win?', 'Winning team', 'Lakers vs Celtics'].map(m => ps('nba', NB, m, 'LAL')),
      flips: ['In-Play Moneyline', 'Full Game Winner'].map(flipOf),
      none: [ps('soccer', NS, 'Half Time Result', 'BVB'), ps('nba', NB, 'Series Winner', 'LAL'), ps('soccer', NS, 'To Qualify', 'BVB'), ps('soccer', NS, 'Next Scoring Team', 'BVB')],
    };
  });
  check('R3-1: "In-Play Moneyline", "Full Game Winner", "Who will win?", "Winning team", "Lakers vs Celtics" … · LAL keep the who-wins side (round 2 took it off)', !!r && !r.err && r.keep.every(k => k === 'result|game'), r);
  check('…and "In-Play Moneyline · LAL" / "Full Game Winner · LAL" after "Moneyline · BOS" are flips of it again — no chasing holds', !!r && !r.err && r.flips.every(f => f === 'flip'), r);
  check('…a half-time result, a series winner, to qualify, the next scoring team: no who-wins side (a guard)', !!r && !r.err && r.none.every(k => k === null), r);
}

Promise.all(P3).then(() => {
  console.log(`${n} checks, ${bad} wrong`);
  if (bad) process.exitCode = 1;
});
