// The projection lab, Dec 30 2026 (H18) — a basketball player's minutes tonight, to the second. Real's live row has { minutes, seconds }; its "min" is a whole number (the NBA's rounded, college's
// cut down), and Stat Explorer's live number was made with that: at 1:58 on the floor a player counted 1 minute, two seconds later 2, and the number went down and up again with nothing happening.
//   node tests/lab_minutes_exact_unit.js        RP_FILE=<another copy of the script> shows it failing on an older one
const { load, check, done } = require('./_script'), S = load(['hmLiveLand', 'sxEnOf', 'hmLiveBox', 'HM'], {}, process.env.RP_FILE ? { file: process.env.RP_FILE } : {});
// College's live number takes them less the half minute its cut-down label lacks on average (less half of them under a minute): what its way of counting was made with (H18b; the owner's yes, Dec 30).
// The NBA and the WNBA stay on Real's label (H18 took 17% of the needless moves away there, a fifth was asked).
let n = 0; const want = (sp, t) => (/^w?nba$/.test(sp) ? Math.round(t) : Math.max(t - 0.5, t / 2)), near = (a, b) => a != null && Math.abs(a - b) < 1e-6;
/** A box Real would send, el seconds into the 1st: ten starters all on since the start (label: how "min" is written) and one more row → what the live number is told of the player. */
function told(sp, el, label, one = {}, st = 1) {
  const len = sp === 'nba' ? 720 : sp !== 'ncaam' ? 600 : 1200, left = len - el, id = `g${++n}`, g = { id, sp, st, pn: 1, per: '1', mi: Math.floor(left / 60), se: left % 60, a: { id: '1', sc: 4 }, h: { id: '2', sc: 2 } };
  const row = (pid, tid, s) => ({ playerId: pid, teamId: tid, started: 1, minutes: Math.floor(s / 60), seconds: s % 60, statValues: [{ label: 'min', value: label(s / 60) }, { label: 'pts', value: 0 }, { label: 'reb', value: 0 }, { label: 'pf', value: 0 }] });
  const R = []; for (const t of [1, 2]) for (let i = 1; i <= 5; i++) R.push(row(t * 10 + i, t, el)); Object.assign(R[0], one); S.hmLiveLand(g, { playerBoxScores: R }); const X = S.HM.X.get(id); return { X, x: X && X.m.get('11'), o: S.sxEnOf({ sp, id: '11', tid: '1', pos: 'G' }, g, X, 0) };
}
for (const [sp, label] of [['nba', Math.round], ['wnba', Math.round], ['ncaam', Math.floor], ['ncaaw', Math.floor]]) {
  if (!/nba$/.test(sp)) { const { o, X } = told(sp, 40, label); check(`${sp}, 40 s in: Real's label is 0 and nothing is counted, so nobody is on yet, as before`, (!o || o.m == null) && (!X || X.m.size === 0), o && o.m); }
  for (const el of [...(/nba$/.test(sp) ? [40] : []), 95, 118, 120, 212, 239, 241, 455]) { const { o } = told(sp, el, label); check(`${sp}, ${el} s in, on since the start: ${o && o.m} minutes`, !!o && (/nba$/.test(sp) && Math.abs(want(sp, el / 60) / (el / 60) - 1) >= 0.25 ? o.m == null /* (a label a quarter off the clock: not believed, as before) */ : near(o.m, want(sp, el / 60))), true); }
  if (!/nba$/.test(sp)) { let last = 0, up = 1, big = 0; for (let el = 60; el <= 600; el += 5) { const { o } = told(sp, el, label), v = o && o.m; if (!(v >= last)) up = 0; big = Math.max(big, v - last); if (el === 60) big = 0; last = v; } check(`${sp}: from the first minute to the tenth it only grows, and never by more than the clock did (${(60 * big).toFixed(1)} s in 5 s)`, up && big < 5.01 / 60, big); }
  { const { x } = told(sp, 118, label); check(`${sp}: the minutes a page shows stay Real's own`, !!x && x.mins === label(118 / 60), x && x.mins); if (/nba$/.test(sp)) check(`${sp}: left on the label`, !!x && x.mx === undefined, x && x.mx); }
  { const { o } = told(sp, 300, label, { minutes: 5, seconds: null }); check(`${sp}: no seconds in the row, the label as before`, !!o && near(o.m, 5), o && o.m); }
  { const { o } = told(sp, 300, label, { minutes: 1, seconds: 0 }); check(`${sp}: a row that doesn't fit its label, the label as before`, !!o && near(o.m, 5), o && o.m); }
  { const { x } = told(sp, 300, label, {}, 2); check(`${sp}: a game that is over is left alone`, !!x && x.mx === undefined, x && x.mx); }
}
{ const g = { id: 'h1', sp: 'nhl', st: 1, pn: 1, per: '1', mi: 10, se: 0, a: { id: '1', sc: 0 }, h: { id: '2', sc: 0 } }; S.hmLiveLand(g, { playerBoxScores: [{ playerId: 11, teamId: 1, minutes: 3, seconds: 20, statValues: [{ label: 'toi', value: '3:20' }, { label: 's', value: 1 }] }] }); const x = S.HM.X.get('h1').m.get('11'); check('hockey left alone (its ice time has its seconds already)', !!x && x.mx === undefined && near(x.mins, 3 + 1 / 3), x && x.mins); }
done();
