// tests/v167i_rev_unit.js — the review of 1.67.0 (i) (tennis in the panel): one check (or a few) a finding, each failing on the build
// before the fix (RP_FILE=<that copy> node tests/v167i_rev_unit.js). Every fixture is made up in Real's tennis shapes, as v167i_unit.js's.
//   i1  an in-game reading that kept no rates: its own chance carried from its own moment (live.tn), never from 0-0 — the score counted once
//   i2  a Grand Slam's deciding-set tiebreak is first to 10: set / match points from 9, its chance by a walk to 10; its length not told: none
//   i3  the set records' set chance (tnr.ps) carried through the set in play's games, not by sets won alone
//   i4  …and no "a deciding set" while the deciding set is played
//   i5  a match begun and suspended: the set maths now, "play suspended" — never the call before the match passed off as now
//   i6  the tiles before the match and at the final don't solve the reading's own chance they throw away (tnImMemo stays empty)
//   i7  the fresher by the 12-hour rule on the hours MATCH SET-UP used, not on hours rounded first
//   i8  a summary from Real's sample of notable games gives no holds, breaks, aces or double faults at the final
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const txt = h => String(h || '').replace(/<br>/g, ' | ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

// ── the fixtures (v167i_unit.js's): J. Away (away) v C. Home (home), in Real's /light shape ─────────────────────────────────────────
const TA = 9300001, TH = 9300002, FA = 71, FH = 72, GID = 7801;
const NM = { a: ['J. Away', 'Joe Away'], h: ['C. Home', 'Carl Home'] };
const ai = (sets, x = {}) => ({ bestOf: x.bo || 3, tournamentLevel: 'level' in x ? x.level : 'atp_1000', tournamentName: 'tname' in x ? x.tname : 'Made-up Masters', groupSubLabel: 'Hard', winnerQualifier: x.w || null,
  awayScoreInfo: { setScores: sets.map(s => ({ games: s[0], isWinner: false, tiebreak: s[2] ?? null })), gameScore: x.pa ?? null, isServing: x.srv === 'a' },
  homeScoreInfo: { setScores: sets.map(s => ({ games: s[1], isWinner: false, tiebreak: s[3] ?? null })), gameScore: x.ph ?? null, isServing: x.srv === 'h' } });
const game = (sets, x = {}) => ({ id: x.id || GID, sport: 'tennis', status: x.status || 'inprogress', isClosed: x.status === 'final', period: sets.length, periodName: `Set ${sets.length}`,
  awayTeamId: FA, homeTeamId: FH, awayPlayerId: TA, homePlayerId: TH, awayTeam: { id: FA, key: 'ITA', name: 'Italy' }, homeTeam: { id: FH, key: 'ESP', name: 'Spain' },
  awayTeamScore: x.sa ?? 0, homeTeamScore: x.sh ?? 0, dateTime: new Date(Date.now() - 5400e3).toISOString(), conference: 'conf' in x ? x.conf : 'ATP', additionalInfo: ai(sets, x) });
const TNR = { h: [0.84, 0.8], s: [0.66, 0.63] };
const mkRec = (o = {}) => ({ at: Date.now() - 7200e3, ver: 'test', kind: 'pre', sport: 'tennis', label: 'J. Away vs C. Home', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null, ...o,
  pred: { summary: 's', winner: { team: 'J. Away', win_probability: 64, projected_score: 'J. Away 2-1' }, projected_points: null, team_picks: [], player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'], ...(o.pred || {}) } });
const NAMES = ['cur', 'view', 'settings', 'tnState', 'tnAtOf', 'tnSitOf', 'tnSitTxt', 'tnmModel', 'tnmNow', 'tnHeadHtml', 'tnxMake', 'tnxFresh', 'tnPreHtml', 'tnmTileHtml', 'tnResHtml', 'tnTileHtml', 'tnImMemo', 'tnPStar', 'tnGameWin'];
const who = s => (s === 'A' ? 'J. Away' : 'C. Home');
/** a tiebreak first to `to` from (a, b) at point chance p — the test's own walk */
const tbTo = (p, a, b, to) => { const q = 1 - p, go = (x, y) => (x >= to && x - y >= 2 ? 1 : y >= to && y - x >= 2 ? 0 : x === y && x >= to - 1 ? (p * p) / (p * p + q * q) : p * go(x + 1, y) + q * go(x, y + 1)); return go(a, b); };
const PP = (TNR.s[0] + 1 - TNR.s[1]) / 2;
const S = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } });
const setCur = (g, preds, data) => Object.assign(S.cur, { sport: 'tennis', key: `tennis:${g.id}`, gameId: g.id, game: g, gameAt: Date.now(), data, preds: { pre: null, live: null, half: null, live2: null, ...preds } });

// ── i1: an in-game reading that kept no rates ──────────────────────────────────────────────────────────────────────────────────────────
{
  const at = game([[6, 4], [0, 0]], { sa: 1 }); // (the midgame look's moment: a set up, 0-0 in the 2nd)
  const lr = mkRec({ kind: 'live', at: Date.now() - 600e3, live: { away: 1, home: 0, period: 'Set 2', pnum: 2, clock: null, tn: S.tnAtOf(at) }, pred: { winner: { team: 'J. Away', win_probability: 80, projected_score: 'J. Away 2-0' } } });
  T('i1: an in-game reading (no rates) made at 1-0 in sets, 0-0 in set 2, saying J. Away 80%: at that same score the set maths says 80% — its chance carried from its own moment, not from 0-0 (before: 92%)', () => {
    const n = S.tnmNow(lr, at); return [n && n.how === 'read' && Math.abs(n.win - 0.8) < 0.01, n && [n.how, n.win]];
  });
  T('…and from there the score moves it: 3-0 up in the 2nd is more than 80%; 0-3 down less', () => {
    const up = S.tnmNow(lr, game([[6, 4], [3, 0]], { sa: 1 })), dn = S.tnmNow(lr, game([[6, 4], [0, 3]], { sa: 1 })); return [up && dn && up.win > 0.85 && dn.win < 0.75, [up && up.win, dn && dn.win]];
  });
  T('…the tile names the reading\'s moment: "the reading\'s 80% for J. Away (made at 1-0 in sets, 0-0 in set 2) carried through the score"', () => {
    setCur(at, { live: lr }, lr); const t = txt(S.tnmTileHtml(lr, at, who)); return [/^Set maths: J\. Away 80% now to win the match — the reading's 80% for J\. Away \(made at 1-0 in sets, 0-0 in set 2\) carried through the score/.test(t), t];
  });
  T('…an in-game reading that kept no moment (live without tn) carries nothing — no number made from 0-0', () => {
    const m = S.tnmModel(mkRec({ kind: 'live', live: { away: 1, home: 0, period: 'Set 2' }, pred: { winner: { team: 'J. Away', win_probability: 80 } } }), at); return [m === null, m && m.how];
  });
  T('(guard) a reading before the match still carries its own 64% from 0-0', () => { const n = S.tnmNow(mkRec(), game([[0, 0]], {})); return [n && n.how === 'read' && Math.abs(n.win - 0.64) < 0.01, n && n.win]; });
}

// ── i2: a Grand Slam's deciding-set tiebreak is first to 10 ────────────────────────────────────────────────────────────────────────────
{
  const rec = mkRec({ tnr: TNR });
  const slam5 = (pa, ph, o = {}) => game([[6, 4], [4, 6], [6, 3], [3, 6], [6, 6]], { bo: 5, sa: 2, sh: 2, srv: 'a', pa, ph, tname: 'Australian Open', level: 'grand_slam', ...o });
  T('i2: the Australian Open, 2-2 in sets, the 5th-set tiebreak at 6-4 to J. Away: a tiebreak to 10 — no match point at 6-4 (before: "two match points")', () => {
    const t = S.tnSitTxt(S.tnSitOf(slam5('6', '4')), who); return [t === 'tiebreak to 10 in set 5 · 6-4 J. Away · J. Away serving', t];
  });
  T('(guard) …at 9-4: "five match points for J. Away"', () => { const t = S.tnSitTxt(S.tnSitOf(slam5('9', '4')), who); return [/ · five match points for J\. Away · /.test(t), t]; });
  T('…its chance by a walk to 10 (~78% at 6-4, not the first-to-7 89%), in the set maths and on the LIVE note', () => {
    const g = slam5('6', '4'), n = S.tnmNow(rec, g); setCur(g, { pre: rec }, rec);
    const h = txt(S.tnHeadHtml(g, rec)), want = tbTo(PP, 6, 4, 10);
    return [n && Math.abs(n.tbA - want) < 1e-9 && Math.abs(n.win - want) < 1e-9 && h.includes(`J. Away wins the tiebreak ~${Math.round(want * 100)}%`) && want < tbTo(PP, 6, 4, 7) - 0.05, [n && n.tbA, want, h]];
  });
  T('…a best of five with no event named is a Slam\'s too (only the Slams play one outside the Next Gen)', () => {
    const t = S.tnSitTxt(S.tnSitOf(slam5('6', '4', { tname: '', level: '' })), who); return [/^tiebreak to 10 in set 5 · 6-4 J\. Away · J\. Away serving$/.test(t), t];
  });
  T('…a women\'s Slam (best of three, "Wimbledon"), 1-1 in sets, 6-6 in the 3rd, 6-4: no match point yet', () => {
    const t = S.tnSitTxt(S.tnSitOf(game([[6, 4], [4, 6], [6, 6]], { sa: 1, sh: 1, srv: 'h', pa: '6', ph: '4', tname: 'Wimbledon', level: 'wta_grand_slam', conf: 'WTA' })), who); return [t === 'tiebreak to 10 in set 3 · 6-4 J. Away · C. Home serving', t];
  });
  T('…a deciding-set tiebreak whose event Real names neither way (no level, no name): no set or match point named, no tiebreak chance said, the tile says what it took', () => {
    const g = game([[6, 4], [4, 6], [6, 6]], { sa: 1, sh: 1, srv: 'h', pa: '6', ph: '4', tname: '', level: '' }), t = S.tnSitTxt(S.tnSitOf(g), who);
    setCur(g, { pre: rec }, rec); const h = txt(S.tnHeadHtml(g, rec)), tile = txt(S.tnmTileHtml(rec, g, who));
    return [t === 'tiebreak in set 3 · 6-4 J. Away · C. Home serving' && !/wins the tiebreak/.test(h) && /the tiebreak taken as first to 7 \(Real names no event/.test(tile), [t, h, tile]];
  });
  T('(guard) a Masters\' deciding-set tiebreak is to 7: "two match points" at 6-4; a Slam\'s 1st-set tiebreak too: "two set points"', () => {
    const a = S.tnSitTxt(S.tnSitOf(game([[6, 4], [4, 6], [6, 6]], { sa: 1, sh: 1, srv: 'h', pa: '6', ph: '4' })), who), b = S.tnSitTxt(S.tnSitOf(game([[6, 6]], { bo: 5, srv: 'h', pa: '6', ph: '4', tname: 'Australian Open' })), who);
    return [/two match points for J\. Away/.test(a) && /^tiebreak in set 1 · 6-4 J\. Away · two set points for J\. Away/.test(b), [a, b]];
  });
}

// ── i3 / i4: the set records' set chance (tnr.ps) ─────────────────────────────────────────────────────────────────────────────────────
{
  const rs = mkRec({ tnr: { ps: 0.55 } });
  T('i3: by the set records alone (55% a set), 1-1 in sets, J. Away 5-0 up in the 3rd: well over 90% — 0-5 down well under 10% (before: 55% both)', () => {
    const up = S.tnmNow(rs, game([[6, 4], [4, 6], [5, 0]], { sa: 1, sh: 1 })), dn = S.tnmNow(rs, game([[6, 4], [4, 6], [0, 5]], { sa: 1, sh: 1 }));
    return [up && dn && up.how === 'sets' && up.win > 0.9 && dn.win < 0.1, [up && up.win, dn && dn.win]];
  });
  T('(guard) …at 1-1, 0-0 in the 3rd still the set records\' 55%; before the match the same as before (matchOf by sets); no holds or games said from them', () => {
    const n = S.tnmNow(rs, game([[6, 4], [4, 6], [0, 0]], { sa: 1, sh: 1 })), p = 0.55, pre = p * p * (3 - 2 * p);
    return [n && Math.abs(n.win - 0.55) < 0.005 && Math.abs(n.pre - pre) < 1e-9 && n.hold == null && n.mean == null && n.tbSet == null, n && [n.win, n.pre, n.hold, n.mean]];
  });
  T('i4: …and while the deciding set is played the tile says no "a deciding set 99%" (2-2 in the 3rd)', () => {
    const g = game([[6, 4], [4, 6], [2, 2]], { sa: 1, sh: 1 }); setCur(g, { pre: rs }, rs); const t = txt(S.tnmTileHtml(rs, g, who));
    return [/^Set maths: J\. Away \d+% now to win the match — from the set records \(this set from its games, on an even level\)/.test(t) && !/deciding set/.test(t), t];
  });
}

// ── i5: a match begun and suspended ───────────────────────────────────────────────────────────────────────────────────────────────────
{
  const rec = mkRec({ tnr: TNR });
  T('i5: rain at 6-3 2-1, Real\'s status "suspended": the tile is the set maths now, "play suspended" — the same number as in play a moment before', () => {
    const g = game([[6, 3], [2, 1]], { sa: 1, status: 'suspended' }), live = game([[6, 3], [2, 1]], { sa: 1 });
    setCur(g, { pre: rec }, rec); const t = txt(S.tnTileHtml(rec)), n = S.tnmNow(rec, live);
    return [n && /^Match Set maths: J\. Away (\d+)% now · play suspended/.test(t) && t.includes(`J. Away ${Math.round(n.win * 100)}% now`), [t, n && n.win]];
  });
  T('…a match begun and called off (cancelled at 6-3 2-1): the call before the match, said so', () => {
    const g = game([[6, 3], [2, 1]], { sa: 1, status: 'cancelled' }); setCur(g, { pre: rec }, rec); const t = txt(S.tnTileHtml(rec));
    return [/^Match Set maths: J\. Away \d+% before the match /.test(t), t];
  });
  T('(guard) before the start no label: "Set maths: J. Away 6x% ~… games"', () => {
    const g = game([], { status: 'scheduled' }); setCur(g, { pre: rec }, rec); const t = txt(S.tnTileHtml(rec)); return [/^Match Set maths: J\. Away \d+% ~[\d.]+ games/.test(t), t];
  });
}

// ── i6: the tiles before the match and at the final solve nothing they throw away ─────────────────────────────────────────────────────
{
  const r0 = mkRec(); // (no rates kept: a reading before 1.67)
  T('i6: the tile before the match, for a reading that kept no rates, solves nothing (tnImMemo stays empty) and says nothing of the set maths', () => {
    S.tnImMemo.clear(); const g = game([], { status: 'scheduled' }); setCur(g, { pre: r0 }, r0); const h = S.tnPreHtml(r0, g, who); return [S.tnImMemo.size === 0 && h === '', [S.tnImMemo.size, h]];
  });
  T('…nor the tile at the final', () => {
    S.tnImMemo.clear(); const g = game([[6, 4], [6, 4]], { status: 'final', sa: 2, w: 'away' }); setCur(g, { pre: r0 }, r0); const t = txt(S.tnResHtml(r0, g, who));
    return [S.tnImMemo.size === 0 && /^J\. Away 6-4 6-4 20 games$/.test(t), [S.tnImMemo.size, t]];
  });
  T('(guard) in play the same reading is still carried (solved once, where it is used)', () => {
    S.tnImMemo.clear(); const g = game([[2, 1]], {}); setCur(g, { pre: r0 }, r0); const n = S.tnmNow(r0, g); return [n && n.how === 'read' && S.tnImMemo.size === 1, [n && n.how, S.tnImMemo.size]];
  });
}

// ── i7: the fresher on MATCH SET-UP's own hours ───────────────────────────────────────────────────────────────────────────────────────
{
  const ld = (ha, hh) => [{ tid: TA, hrs: ha, w4: { m: 1, s: 2, min: 0, timed: 0 }, w7: { m: 1, s: 2 } }, { tid: TH, hrs: hh, w4: { m: 1, s: 2, min: 0, timed: 0 }, w7: { m: 1, s: 2 } }];
  T('i7: last matches 10.4 h and 22.3 h before, the same sets, untimed — 11.9 h apart: no fresher, as MATCH SET-UP names none (before: "12 h more rest")', () => {
    const x = S.tnxMake(ld(10.4, 22.3), [], [TA, TH], { awayTeamId: TA }), f = S.tnxFresh(x.ld), t = txt(S.tnPreHtml(mkRec({ tnx: x }), game([], { status: 'scheduled' }), who));
    return [f === null && !/fresher/i.test(t) && /last match 10 h before this one · C\. Home: .*last match 22 h before this one/.test(t), [x.ld, f, t]];
  });
  T('(guard) 10 h and 24 h: C. Home the fresher, "14 h more rest"', () => {
    const f = S.tnxFresh(S.tnxMake(ld(10, 24), [], [TA, TH], { awayTeamId: TA }).ld); return [f && f.s === 1 && f.why === '14 h more rest', f];
  });
}

// ── i8: a summary from Real's sample of notable games gives no counts at the final ─────────────────────────────────────────────────────
{
  const sample = { a: TA, h: TH, ended: true, games: 4, pv: 1, sf: 1, sets: [[1, 4, 6, 0, ''], [2, 6, 3, 0, ''], [3, 3, 6, 0, '']], // (28 games in the sets, 4 listed — Real's main feed: a break, a long hold…; no pg)
    S: { away: { sg: 2, held: 1, sp: 14, spw: 8, f1: 9, f1w: 6, s2: 5, s2w: 2, ace: 2, df: 1, bpf: 1, bps: 0, su: 0 }, home: { sg: 2, held: 2, sp: 12, spw: 9, f1: 8, f1w: 6, s2: 4, s2w: 3, ace: 1, df: 0, bpf: 1, bps: 1, su: 0 } },
    P: { away: { sg: 2, held: 1, sp: 14, spw: 8, bpf: 1, bps: 0, tbp: 0, tbw: 0 }, home: { sg: 2, held: 2, sp: 12, spw: 9, bpf: 1, bps: 1, tbp: 0, tbw: 0 } } };
  const R = load(['cur', 'tnResHtml'], { settings: { minConf: 60, open: true }, 'tn2:7803': JSON.stringify(sample) });
  T('i8 (the script was right — the check is the test\'s: it fails with tnResHtml\'s tnPWhole / tnWhole guards taken out): the final tile from a summary of 4 of 28 games (Real\'s sample): no "held", "breaks", "aces" or "double faults" — the counts aren\'t counts', () => {
    const rec = mkRec({ tnr: TNR }), g = game([[4, 6], [6, 3], [3, 6]], { status: 'final', sa: 1, sh: 2, w: 'home', id: 7803 });
    Object.assign(R.cur, { sport: 'tennis', preds: { pre: rec, live: null, half: null, live2: null }, data: rec, game: g });
    const t = txt(R.tnResHtml(rec, g, who)); return [/^C\. Home 6-4 3-6 6-3 28 games · the set maths before the match/.test(t) && !/held|breaks|aces|double faults/.test(t), t];
  });
}
done();
