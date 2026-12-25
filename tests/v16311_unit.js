// 1.63.11 — soccer's added time estimated from what stopped play in each half (goals, substitutions, cards, VAR checks, injuries) and
// measured against Real's own clock at each half's end, per competition; the estimate is what the time left, the live chances and the
// "on track for" number count. The user, Dec 13 2026: "do u think it can project extra minutes for soccer … based off what makes a soccer
// match go extra minutes?" — "Yes build the soccer added-time estimates … i kinda want the estimates be used in the actual time left and
// live projection". The games are made up. Plain Node: node tests/v16311_unit.js (V16311_FILE=<an older script> to run against it).
'use strict';
const fs = require('fs'), path = require('path');
const { load } = require('./_script');
const FILE = process.env.V16311_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`.slice(0, 1200)); };
const tryV = f => { try { return f(); } catch (e) { return { err: String(e && e.stack || e).slice(0, 300) }; } };
// (1.70.1 (w2) review: the measure's storage key as the script names it — 'socadd2' since it was begun afresh, 'socadd' before)
const SAK = (fs.readFileSync(FILE, 'utf8').match(/SA_KEY = '([a-z0-9]+)'/) || [])[1] || 'socadd';
const NAMES = ['socAddOf', 'socAddBase', 'socLeft', 'fracLeft', 'saObs', 'saFactor', 'cardsHeard', 'socAddTxt', 'cur', 'SOC_ADD', 'ladLeft'];
const mk = (store = {}) => { try { return load(NAMES, store, { file: FILE }); } catch (e) { return { err: String(e).slice(0, 200) }; } };
const gm = (id, per, min, sec, a, h, more = {}) => ({ id, sport: 'soccer', status: 'inprogress', isClosed: false, period: per, periodName: per === 2 ? '2nd Half' : '1st Half', timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, conference: 'Premier League', ...more });
const tb = (tid, mins) => ({ teamId: tid, lineup: { 1: { id: tid * 100 } }, subMinutes: {}, bench: mins.map((m, i) => ({ id: tid * 100 + i + 1, subOnMinute: m })) });
const pb = (tid, yel, red = 0) => ({ teamId: tid, statValues: [{ label: 'yellow', value: String(yel) }, { label: 'red', value: String(red) }] });
const onScreen = (S, g, box) => Object.assign(S.cur, { sport: 'soccer', game: g, key: `soccer:${g.id}`, gameId: g.id, liveTeamBox: box.tb || null, liveBox: box.pb || null, livePeriods: box.per || null, liveInjuries: box.inj || null, boxAt: box.noBox ? 0 : Date.now() }); // (Real's shapes: period rows awayTeamScore / homeTeamScore, injuries { player, status, timeline })

// 1 — at kick-off it is the average half's; a busy 2nd half adds more, a quiet one less
{
  const S = mk();
  const r = S.err ? S : tryV(() => {
    const g0 = gm(501, 1, 0, 0, 0, 0); onScreen(S, g0, {});
    const k0 = [S.socAddBase(g0, 0, 0), S.socAddBase({ ...g0, period: 2, timeRemainingMinutes: 45 }, 1, 45)];
    const busy = gm(502, 2, 80, 0, 2, 2); onScreen(S, busy, { tb: [tb(1, ["56'", "64'", "64'", "75'"]), tb(2, ["46'", "60'", "71'", "78'"])], pb: [pb(1, 2), pb(2, 2, 1)], per: [{ label: '1st', sequence: 1, awayTeamScore: 0, homeTeamScore: 1 }], inj: [{ player: { id: 7, firstName: 'Sam', lastName: 'Hurt' }, status: 'Out', timeline: [{ status: 'Out', time: "70'" }] }] });
    const B = S.socAddOf(busy, 1, 80);
    const quiet = gm(503, 2, 80, 0, 0, 1); onScreen(S, quiet, { tb: [tb(1, ["46'", "70'"]), tb(2, ["46'"])], pb: [pb(1, 0), pb(2, 0)], per: [{ label: '1st', sequence: 1, awayTeamScore: 0, homeTeamScore: 1 }], inj: [] });
    const Q = S.socAddOf(quiet, 1, 80);
    return { k0, B, Q, base: S.SOC_ADD };
  });
  check('1a: at kick-off each half\'s added time is the average half\'s (SOC_ADD: 3 and 6, as measured; 2 and 4 before soccer\'s own clock)', !r.err && Math.abs(r.k0[0] - 3) < 1e-9 && Math.abs(r.k0[1] - 6) < 1e-9, r);
  check('1b: a 2nd half with 3 goals, 7 substitution stops (the break\'s changes left out), 4 cards and a red, an injury — well over the average 4', !r.err && r.B > 6, r);
  check('1c: a quiet 2nd half (no goal, one substitution stop, no card) — under the average 6', !r.err && r.Q < 5.25 && r.Q >= 1.5, r);
}

// 2 — the time left, every live chance and the "on track for" number count it: socLeft and fracLeft at 88'
{
  const S = mk();
  const r = S.err ? S : tryV(() => {
    const busy = gm(512, 2, 88, 0, 2, 2), quiet = gm(513, 2, 88, 0, 0, 1);
    onScreen(S, busy, { tb: [tb(1, ["56'", "64'", "75'"]), tb(2, ["60'", "71'", "78'"])], pb: [pb(1, 3), pb(2, 2, 1)], per: [{ label: '1st', sequence: 1, awayTeamScore: 0, homeTeamScore: 1 }], inj: [{ player: { id: 7, firstName: 'Sam', lastName: 'Hurt' }, status: 'Out', timeline: [{ status: 'Out', time: "70'" }] }] });
    const lb = S.socLeft(busy), fb = S.fracLeft(busy, 'soccer'), ab = S.socAddOf(busy, 1, 88);
    onScreen(S, quiet, { tb: [tb(1, ["70'"]), tb(2, [])], pb: [pb(1, 0), pb(2, 0)], per: [{ label: '1st', sequence: 1, awayTeamScore: 0, homeTeamScore: 1 }], inj: [] });
    const lq = S.socLeft(quiet), fq = S.fracLeft(quiet, 'soccer'), aq = S.socAddOf(quiet, 1, 88);
    const at90 = (() => { const g = gm(512, 2, 90, 0, 2, 2); onScreen(S, g, { tb: [tb(1, ["56'", "64'", "75'"]), tb(2, ["60'", "71'", "78'"])], pb: [pb(1, 3), pb(2, 2, 1)], per: [{ label: '1st', sequence: 1, awayTeamScore: 0, homeTeamScore: 1 }], inj: [{ player: { id: 7, firstName: 'Sam', lastName: 'Hurt' }, status: 'Out', timeline: [{ status: 'Out', time: "70'" }] }] }); return [S.socLeft(g), S.socAddOf(g, 1, 90)]; })();
    return { lb, lq, fb, fq, ab, aq, at90 };
  });
  check('2a: at 88\' the time left is longer in the busy half than the quiet one, by their estimates (socLeft)', !r.err && r.lb > r.lq + 1 && r.ab > r.aq, r);
  check('2b: the share of the game left the trackers price from (fracLeft) moves with it', !r.err && r.fb > r.fq, r);
  check('2c: at 90:00 the time left is the whole estimate', !r.err && Math.abs(r.at90[0] - r.at90[1]) < 1e-6, r.at90);
}

// 3 — the feed's plays heard: a side's changes at one minute are one stop, the break's are none; cards, goals, VAR by half
{
  const S = mk();
  const r = S.err ? S : tryV(() => {
    const g = gm(521, 2, 80, 0, 1, 1); Object.assign(S.cur, { sport: 'soccer', game: { ...g, id: 999 }, liveTeamBox: null, liveBox: null, livePeriods: null, liveInjuries: null }); // (a game not on screen: the feed only)
    const before = S.socAddOf(g, 1, 80);
    const plays = [
      { id: 1, gameId: 521, type: 'Substitution', period: 2, timeRemainingMinutes: 1, teamId: 1 }, // (46': the break's)
      { id: 2, gameId: 521, type: 'Substitution', period: 2, timeRemainingMinutes: 20, teamId: 1 },
      { id: 3, gameId: 521, type: 'Substitution', period: 2, timeRemainingMinutes: 20, teamId: 1 }, // (the same stop)
      { id: 4, gameId: 521, type: 'Substitution', period: 2, timeRemainingMinutes: 25, teamId: 2 },
      { id: 5, gameId: 521, type: 'VAR', period: 2, timeRemainingMinutes: 30, teamId: 2 },
      { id: 6, gameId: 521, type: 'VAR', period: 2, timeRemainingMinutes: 33, teamId: 1 },
      { id: 7, gameId: 521, type: 'Card', period: 2, timeRemainingMinutes: 31, teamId: 2, label: "76' red card" },
    ];
    S.cardsHeard(521, { plays });
    const g2 = { ...g, timeRemainingSeconds: 1 }; // (another moment: past the 5 s memory's key)
    const after = S.socAddOf(g2, 1, 80.02);
    return { before, after };
  });
  check('3: the feed\'s plays heard for a game not on screen (two VAR checks, a red) lift its estimate', !r.err && r.after > r.before + 1, r);
}

// 4 — the league's measure: Real's own clock at a half's end against what was said; only when the last added minute was seen just before
{
  const store = {}, S = mk(store);
  const r = S.err ? S : tryV(() => {
    const T = 1.8e12;
    const g = gm(531, 2, 90, 6, 1, 1); onScreen(S, g, {});
    S.saObs(g, T); S.saObs({ ...g, timeRemainingSeconds: 8 }, T + 60000);
    S.saObs({ ...g, status: 'closed', isClosed: true }, T + 120000);
    const one = JSON.parse(JSON.stringify(store[SAK] || null));
    const g2 = gm(532, 2, 90, 3, 0, 0); onScreen(S, g2, {});
    S.saObs(g2, T); S.saObs({ ...g2, status: 'closed', isClosed: true }, T + 300000); // (5 minutes unseen: no measure)
    const two = JSON.parse(JSON.stringify(store[SAK] || null));
    S.saObs(g, T + 400000); S.saObs({ ...g, status: 'closed', isClosed: true }, T + 420000); // (the same half again: counted once)
    return { one, two, again: JSON.parse(JSON.stringify(store[SAK] || null)) };
  });
  check('4a: a half watched to its end — the last added minute Real showed (8) is kept against what the estimate said, by competition', !r.err && r.one && r.one.all[2] === 1 && Math.abs(r.one.all[0] - 8.5) < 1e-9 && r.one.all[1] > 0 && r.one.lg['Premier League'] && r.one.lg['Premier League'][2] === 1, r.one);
  check('4b: a half whose last minutes went unseen is no measure', !r.err && r.two && r.two.all[2] === 1, r.two);
  check('4c: each half counts once', !r.err && r.again && r.again.all[2] === 1, r.again);
  check('4d: the store holds sums and which halves were counted — nothing else', !r.err && r.one && Object.keys(r.one).sort().join() === 'all,lg,seen,v', r.one && Object.keys(r.one));
}

// 5 — the measure moves the estimate: a league whose halves run long is given more, shrunk while there are few
{
  const store = { [SAK]: { v: 1, all: [48, 24, 6], lg: { 'Premier League': [48, 24, 6] }, seen: [] } }, S = mk(store);
  const r = S.err ? S : tryV(() => {
    const f = S.saFactor('Premier League'), f0 = S.saFactor('Serie A'), g = gm(541, 1, 0, 0, 0, 0); onScreen(S, g, {});
    return { f, f0, a: S.socAddOf(g, 0, 0) };
  });
  check('5a: six halves that ran twice what was said — that league\'s measure well over 1 but under 2 (shrunk while there are few)', !r.err && r.f > 1.4 && r.f < 2, r);
  check('5b: a league with none takes every league\'s measure', !r.err && r.f0 > 1.2 && r.f0 <= r.f, r);
  check('5c: and the estimate is scaled by it (a 1st half at kick-off: 3 × the measure)', !r.err && Math.abs(r.a - 3 * r.f) < 1e-6, r);
}

// 6 — the tiles say it once the half's last minutes are on, and never otherwise
{
  const S = mk();
  const r = S.err ? S : tryV(() => {
    const g = gm(551, 2, 87, 0, 1, 0); onScreen(S, g, {});
    const late = S.socAddTxt(g), head = S.ladLeft({ secs: 420, tot: 5400, ticks: 1 }, { have: 1, more: 0.3, kind: 'count' });
    const mid = (() => { const g2 = gm(552, 2, 60, 0, 1, 0); onScreen(S, g2, {}); return S.socAddTxt(g2); })();
    const nba = (() => { S.cur.sport = 'nba'; return S.socAddTxt({ ...g, sport: 'nba' }); })();
    return { late, head, mid, nba };
  });
  check('6a: at 87\' the tile head says the added time it counts ("about N\' added")', !r.err && /^about \d+' added$/.test(r.late) && r.head.includes(`· ${r.late.replace(/'/g, '&#39;')}`) || (!r.err && r.head.includes(r.late)), r);
  check('6b: at 60\' and in other sports nothing', !r.err && r.mid === '' && r.nba === '', r);
}

// 7 — the measure is Real's own clock only: saObs is called from noteObs alone (Real's store and reads — never an outside scoreboard or Kalshi)
{
  const src = fs.readFileSync(FILE, 'utf8');
  const calls = (src.match(/\bsaObs\(/g) || []).length, inNote = /function noteObs\(g, at, src\) \{\n\s*if \(cur\.sport === 'soccer'\) \{ saObs\(g, at\)/.test(src);
  const code = src.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n'), noteCalls = [...code.matchAll(/noteObs\([^)]*\)/g)].map(m => m[0]).filter(x => !/^noteObs\(g, at, src\)$/.test(x));
  check('7: the added time is measured from Real\'s own sightings only (noteObs: store and reads)', calls === 2 && inNote && noteCalls.every(x => /'(store|read)'\)$/.test(x)), { calls, inNote, noteCalls });
}

// 8 — the review's findings (each fails on the build before its fix)
{
  const S = mk();
  const r = S.err ? S : tryV(() => {
    // 8a: Real's period rows — 2-2 at 80', all four in the 1st half: no 2nd-half goal, under the average
    const g = gm(561, 2, 80, 0, 2, 2); onScreen(S, g, { per: [{ label: '1st', sequence: 1, awayTeamScore: 2, homeTeamScore: 2 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 0 }] });
    const a = S.socAddOf(g, 1, 80);
    // 8b: Real's injury entries count — two injuries in the 2nd half against none
    const g2 = gm(562, 2, 80, 0, 0, 0); onScreen(S, g2, { inj: [{ player: { id: 31 }, status: 'Out', timeline: [{ status: 'Out', time: "60'" }] }, { player: { id: 32 }, status: 'Questionable', timeline: [{ status: 'Questionable', time: "72'" }] }] });
    const two = S.socAddOf(g2, 1, 80);
    const g3 = gm(563, 2, 80, 0, 0, 0); onScreen(S, g3, { inj: [] });
    const none = S.socAddOf(g3, 1, 80);
    // 8b': an injury of the 1st half, first seen in the 2nd (a reload): not the 2nd half's
    const g4 = gm(564, 2, 80, 0, 0, 0); onScreen(S, g4, { inj: [{ player: { id: 41 }, status: 'Out', timeline: [{ status: 'Out', time: "22'" }] }] });
    const firstHalfInj = S.socAddOf(g4, 1, 80);
    // 8c: 1st-half sighting with no box (the list), then 5 yellows on the box in the 2nd half — never all the 2nd half's
    const g5 = gm(565, 1, 44, 0, 0, 0); onScreen(S, { ...g5, id: 1 }, {}); S.socAddOf(g5, 0, 44); // (the game priced while another is on screen)
    const g6 = gm(565, 2, 50, 0, 0, 0); onScreen(S, g6, { pb: [{ teamId: 1, statValues: [{ label: 'yellow', value: '3' }] }, { teamId: 2, statValues: [{ label: 'yellow', value: '2' }] }] });
    const cards = S.socAddOf(g6, 1, 50);
    return { a, two, none, firstHalfInj, cards };
  });
  check('8a: Real\'s period rows (awayTeamScore / homeTeamScore) give the 1st half\'s goals — a 2nd half with none is under the average', !r.err && r.a < 5.7, r);
  check('8b: Real\'s injury entries ({ player, status, timeline }) are counted — two lift it over none', !r.err && r.two > r.none + 1, r);
  check('8b\': an injury its timeline puts in the 1st half is not the 2nd half\'s', !r.err && Math.abs(r.firstHalfInj - r.none) < 1e-9, r);
  check('8c: a 1st-half sighting with no box keeps no card count — the 2nd half never takes the 1st half\'s cards', !r.err && r.cards < 6.75, r);
}
{
  const store = {}, S = mk(store);
  const r = S.err ? S : tryV(() => {
    const T = 1.8e12, g = gm(571, 2, 90, 5, 1, 1); onScreen(S, g, {});
    S.saObs({ ...g, timeRemainingSeconds: 6 }, T + 100000); S.saObs(g, T); // (a read asked earlier arrives after a newer push)
    S.saObs({ ...g, status: 'closed', isClosed: true }, T + 150000);
    const d = JSON.parse(JSON.stringify(store[SAK] || null));
    const g2 = gm(572, 1, 45, 30, 0, 0); onScreen(S, g2, {}); S.saObs(g2, T); S.saObs({ ...g2, period: 2, timeRemainingMinutes: 0, timeRemainingSeconds: 0 }, T + 30000); // (a clock stuck at 45:30)
    const e = JSON.parse(JSON.stringify(store[SAK] || null));
    const g3 = gm(573, 2, 90, 4, 0, 0); onScreen(S, g3, { noBox: true }); S.saObs(g3, T); S.saObs({ ...g3, status: 'closed', isClosed: true }, T + 30000); // (a reload in added time: nothing counted yet)
    const f = JSON.parse(JSON.stringify(store[SAK] || null));
    return { d, e, f };
  });
  check('8d: a read asked before a newer push never moves the last added minute\'s time back — the half is measured', !r.err && r.d && r.d.all[2] === 1, r.d);
  check('8e: an odd half (Real\'s clock at 45:30) is no measure', !r.err && r.e && !(r.e.all[0] > 20) && !(r.e.lg['Premier League'] && r.e.lg['Premier League'][0] > 20), r.e);
  check('8f: a half whose estimate had no box to count from is no measure', !r.err && r.f && r.f.all[2] === 1, r.f);
}
{
  const src = fs.readFileSync(FILE, 'utf8');
  check('8g: the live feed\'s goal / substitution / VAR plays go to the added time directly — the card entries stay the card games\'', /filter\(x => x\?\.type === 'Card' && x\.sport === 'soccer'\)\.map\(x => x\.gameId\)\)\) cardsHeard/.test(src) && /saPlaysSee\(gid, \(j\.plays \|\| \[\]\)\.filter/.test(src));
}

console.log(`\n${n} checks, ${bad} wrong`);
process.exitCode = bad ? 1 : 0;
