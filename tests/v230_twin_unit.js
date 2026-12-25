// The model remaster, step 0 — the panel's two engines side by side (tools/replay/twin.js): the live card, its tile, the main screen's row and the stat page
// asked the same question in 63 made-up moments of seven leagues. NOW holds how far each place is from the card today, written down as it is: nobody's gap
// may grow. A step that brings two places together moves its rows here nearer to 0 (the check says so, and prints the rows to paste); none may be widened.
// No game of Real's, no request. RP_FILE=<another copy of the script>: the same questions asked of it. RP_REPLAY=<another copy of tools/replay>.
'use strict';
const path = require('path'), { check, done } = require('./_script');
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const RP = process.env.RP_REPLAY ? path.resolve(process.env.RP_REPLAY) : path.join(__dirname, '..', 'tools', 'replay'), FILE = process.env.RP_FILE ? path.resolve(process.env.RP_FILE) : null;
let W = null; try { W = require(path.join(RP, 'twin.js')); } catch { /* a kit without it: every check below is wrong */ }

// [the question, the tile less the card, the main screen's row less the card, the stat page less the card, the page's chance less the card's (in points of a
// hundred), how far each may stray before it is another gap (the chance: 0.6)] — node tools/replay/twin.js --table prints it
const NOW = [
  ["NBA Q1 6:00, 14–16: total", 0, 0.68, 0.72, 1.4, 0.06],
  ["NBA Q1 6:00, 14–16: margin", 0, -0.03, 0, 0, 0.06],
  ["NBA half, 50–55: total", 0, 0.8, 0.77, 2.1, 0.06],
  ["NBA half, 50–55: margin", 0, 0, 0, 0, 0.06],
  ["NBA half, a rout, 40–68: total", 0, 0, 0, 0, 0.06],
  ["NBA half, a rout, 40–68: margin", 0, 0, 0, 0, 0.06],
  ["NBA end of the 3rd, a rout, 75–100: total", 0, 0.05, 0, 0.1, 0.06],
  ["NBA end of the 3rd, a rout, 75–100: margin", 0, 0.05, 0, 0.3, 0.06],
  ["NBA Q4 6:00, 95–93: total", 0, 1.93, 1.92, 4.9, 0.06],
  ["NBA Q4 6:00, 95–93: margin", 0, 0.02, 0, 2.4, 0.06],
  ["NBA Q4 2:00, 104–110: total", 0, -3, -2.98, -26.8, 0.06],
  ["NBA Q4 2:00, 104–110: margin", 0, -0.44, -0.42, -6.4, 0.06],
  ["Men's 1st 8:00, 18–25: total", 0, -2.88, -2.84, -8, 0.06],
  ["Men's 1st 8:00, 18–25: margin", 0, -1.26, -1.26, -5.3, 0.06],
  ["Men's half, 30–33: total", 0, -2, -2.04, -6.8, 0.06],
  ["Men's half, 30–33: margin", 0, -0.17, -0.17, -1, 0.06],
  ["Men's 2nd 10:00, a rout, 40–64: total", 0, -0.76, -0.76, -3.5, 0.06],
  ["Men's 2nd 10:00, a rout, 40–64: margin", 0, 0.17, 0.17, 1.5, 0.06],
  ["Men's 2nd 6:00, 60–58: total", 0, -2, -2, -14.4, 0.06],
  ["Men's 2nd 6:00, 60–58: margin", 0, 0.21, 0.21, 4.8, 0.06],
  ["Men's 2nd 2:00, 66–71: total", 0, -3.95, -3.94, -36.8, 0.06],
  ["Men's 2nd 2:00, 66–71: margin", 0, -0.61, -0.61, -8.5, 0.06],
  ["Women's Q1 3:00, 10–14: total", 0, -1.12, -1.16, -3.3, 0.06],
  ["Women's Q1 3:00, 10–14: margin", 0, -0.55, -0.6, -2, 0.06],
  ["Women's half, 27–33: total", 0, -1.58, -1.55, -5.7, 0.06],
  ["Women's half, 27–33: margin", 0, -0.18, -0.18, -1, 0.06],
  ["Women's end of the 3rd, a rout, 38–66: total", 0, 0.13, 0.13, 0.7, 0.06],
  ["Women's end of the 3rd, a rout, 38–66: margin", 0, -0.37, -0.37, -2.2, 0.06],
  ["Women's Q4 5:00, 50–54: total", 0, -2.61, -2.56, -20.2, 0.06],
  ["Women's Q4 5:00, 50–54: margin", 0, 0.2, 0.15, 0.1, 0.06],
  ["Women's Q4 1:00, 58–61: total", 0, -2.33, -2.38, -40, 0.06],
  ["Women's Q4 1:00, 58–61: margin", 0, -0.9, -0.95, -20.6, 0.06],
  ["NFL Q1 5:00, 0–7: total", 0, 0.16, 0.2, 1.8, 0.06],
  ["NFL Q1 5:00, 0–7: margin", 0, 0, 0, -0.7, 0.06],
  ["NFL half, 10–13: total", 0, 0.35, 0.32, 2.2, 0.06],
  ["NFL half, 10–13: margin", 0, 0.04, 0, 2.1, 0.06],
  ["NFL Q3 5:00, a rout, 10–31: total", 0, 0.05, 0.01, 1.5, 0.06],
  ["NFL Q3 5:00, a rout, 10–31: margin", 0, -0.01, 0, -4.1, 0.06],
  ["NFL Q4 5:00, 17–20: total", 0, 0.71, 0.71, -1.3, 0.06],
  ["NFL Q4 5:00, 17–20: margin", 0, -0.04, 0, -17.5, 0.06],
  ["NFL Q4 2:00, 20–20: total", 0, 1.37, 1.35, 20.9, 0.06],
  ["NFL Q4 2:00, 20–20: margin", 0, 0.04, 0, -0.8, 0.06],
  ["College football Q1 5:00, 7–7: total", 0, 0.58, 0.55, 2.4, 0.06],
  ["College football Q1 5:00, 7–7: margin", 0, -0.01, 0, -0.5, 0.06],
  ["College football half, 10–24: total", 0, 0.28, 0.25, 2.7, 0.06],
  ["College football half, 10–24: margin", 0, 0, 0, 0.6, 0.06],
  ["College football end of the 3rd, a rout, 10–45: total", 0, -0.01, 0, -2.7, 0.06],
  ["College football end of the 3rd, a rout, 10–45: margin", 0, -0.04, 0, -7.8, 0.06],
  ["College football Q4 1:30, 27–28: total", 0, 3.37, 3.42, 42.1, 0.06],
  ["College football Q4 1:30, 27–28: margin", 0, -0.02, 0, -21.2, 0.06],
  ["NHL after one, 0–0: total", 0, 0.13, 0.16, -4.3, 0.06],
  ["NHL after one, 0–0: margin", 0, -0.01, 0, -9.5, 0.06],
  ["NHL 2nd 10:00, 1–3: total", 0, 0.03, 0.04, 4.8, 0.06],
  ["NHL 2nd 10:00, 1–3: margin", 0, 0.06, 0.01, -7.8, 0.06],
  ["NHL 3rd 10:00, a rout, 1–5: total", 0, -0.05, -0.04, 9.1, 0.06],
  ["NHL 3rd 10:00, a rout, 1–5: margin", 0, 0.02, 0, 7.1, 0.06],
  ["NHL 3rd 5:00, 2–2: total", 0, 0.3, 0.27, 19.9, 0.06],
  ["NHL 3rd 5:00, 2–2: margin", 0, -0.02, 0, -26.2, 0.06],
  ["NHL 3rd 1:30, 2–3: total", 0, 0.23, 0.21, 28.8, 0.06],
  ["NHL 3rd 1:30, 2–3: margin", 0, -0.02, 0.02, -7.7, 0.06],
  ["Soccer 20', 0–1: total", 0, -0.05, 0, 4.2, 0.06],
  ["Soccer 20', 0–1: margin", 0, 0, 0, 1.9, 0.06],
  ["Soccer half, 0–0: total", 0, 0.02, 0, 6.9, 0.06],
  ["Soccer half, 0–0: margin", 0, -0.02, 0, 2.9, 0.06],
  ["Soccer 60', a rout, 0–3: total", 0, 0.02, 0.01, 3.5, 0.06],
  ["Soccer 60', a rout, 0–3: margin", 0, 0.03, 0, 4.2, 0.06],
  ["Soccer 75', 1–1: total", 0, 0.01, 0.01, 13.1, 0.06],
  ["Soccer 75', 1–1: margin", 0, 0, 0, 3.9, 0.06],
  ["NBA half, a starter with 12 in 17 minutes: pts", 0, -0.5, -0.48, -8.9, 0.06],
  ["NBA Q2 6:00, three fouls, 8 in 12 minutes: pts", 0, -2.43, -2.45, -20.6, 0.06],
  ["NBA end of the 3rd, his side up 25, 20 in 27 minutes: pts", 0, 0.51, 0.46, -2.3, 0.06],
  ["NBA Q4 6:00, close, 20 in 30 minutes: pts", 0, -0.15, -0.15, -9.4, 0.06],
  ["NBA half, a substitute with 4 in 9 minutes: pts", 0, -0.1, -0.13, -8.2, 0.06],
  ["Men's half, a starter with 9 in 17 minutes: pts", 0, 1.1, 1.08, 5.2, 0.06],
  ["Men's 2nd 10:00, his side up 24, 13 in 26 minutes: pts", 0, 2.1, 2.06, 24, 0.06],
  ["Men's 2nd 6:00, close, 11 in 27 minutes: pts", 0, 0, -0.01, -0.6, 0.06],
  ["Women's half, a starter with 9 in 17 minutes: pts", 0, 0.7, 0.71, 2, 0.06],
  ["Women's end of the 3rd, her side up 28, 13 in 26 minutes: pts", 0, 0.38, 0.43, -5.3, 0.06],
  ["NFL half, a passer, 120 on 16 throws, level: pyds", 0, -7.7, -7.65, -11.1, 0.6],
  ["NFL end of the 3rd, a passer, 180 on 24 throws, up 21: pyds", 0, -36.25, -36.26, -38.7, 0.6],
  ["NFL end of the 3rd, a passer, 180 on 24 throws, down 21: pyds", 0, 12.05, 12.04, 5.9, 0.6],
  ["NFL Q4 7:30, a passer, 200 on 27 throws, up 10: pyds", 0, -17.82, -17.78, -19.9, 0.6],
  ["NFL half, a runner, 30 on 7 carries, level: ruyds", 0, 0.7, 0.67, -7.6, 0.6],
  ["NFL end of the 3rd, a runner, 48 on 11 carries, up 17: ruyds", 0, 5.1, 5.11, 0.4, 0.6],
  ["NFL end of the 3rd, a runner, 48 on 11 carries, down 17: ruyds", 0, -2.8, -2.77, -22.1, 0.6],
  ["NFL end of the 3rd, a receiver, 45 on 4 of 6, down 17: reyds", 0, 6.7, 6.74, 4.8, 0.6],
  ["College football half, a passer, 130 on 17 throws, up 14: pyds", 0, -49, -48.98, -40.9, 0.6],
  ["College football end of the 3rd, a passer, 190 on 25 throws, down 21: pyds", 0, -6.75, -6.79, -16.7, 0.6],
  ["College football end of the 3rd, a runner, 60 on 13 carries, up 35: ruyds", 0, 7.6, 7.61, 10, 0.6],
  ["College football half, a receiver, 30 on 3 of 4, close: reyds", 0, -4.9, -4.94, -15.9, 0.6],
  ["NHL after one, a centre with no shot: sog", -0.79, -0.76, -0.79, -19.4, 0.06],
  ["NHL after two, a centre with 1 shot, down 2: sog", -0.39, -0.33, -0.37, -11.9, 0.06],
  ["NHL after one, a goalie, 14 of 15: sv", -0.5, 2.74, 2.73, 0, 0.06],
  ["NHL after two, a goalie, 18 of 19, up 2: sv", -0.25, 1.82, 1.79, 7.6, 0.06],
  ["Soccer half, a forward with 1 shot: sh", -0.27, -0.25, -0.27, -3.1, 0.06],
  ["Soccer 70', a forward with 2 shots, down 1: sh", -0.13, -0.05, -0.1, 6.1, 0.06],
  ["Soccer 70', a forward with 1 shot, up 2: sh", -0.13, -0.05, -0.1, -5.2, 0.06],
];
const PLACE = ['the tile', 'the main screen\'s row', 'the stat page', 'the page\'s chance'], CH = 0.6;
/** What moved between a table and today's answers → { wider, closer, gone, fresh }: the rows' ids with what is what. */
function moved(table, now) {
  const by = new Map(now.map(r => [r[0], r])), o = { wider: [], closer: [], gone: table.filter(r => !by.has(r[0])).map(r => r[0]), fresh: now.filter(r => !table.some(t => t[0] === r[0])).map(r => r[0]) };
  for (const t of table) { const r = by.get(t[0]); if (!r) continue; for (let i = 1; i <= 4; i++) { const tol = i === 4 ? CH : t[5], a = t[i], b = r[i]; if (a == null && b == null) continue; if (b == null || a == null) { o.wider.push(`${t[0]}: ${PLACE[i - 1]} ${b == null ? 'says nothing any more' : 'speaks now'}`); continue; } const d = Math.abs(b) - Math.abs(a); if (d > tol + 1e-9) o.wider.push(`${t[0]}: ${PLACE[i - 1]} ${a} → ${b}`); else if (d < -tol - 1e-9) o.closer.push(r); } }
  o.closer = [...new Set(o.closer)]; return o;
}
const R = W ? W.run(FILE) : [], ROWS = W ? W.tableOf(R) : [];

T('63 made-up moments of seven leagues: each league early, in the middle and late, close and in a rout; a side\'s total, a margin and a player\'s own stat', () => {
  const S = W.STATES, by = {}; for (const s of S) { const f = W.goneOf(s), m = Math.abs(s.sc[1] - s.sc[0]), big = { nba: 20, ncaam: 20, ncaaw: 20, nfl: 17, ncaaf: 17, nhl: 3, soccer: 3 }[s.sp], near = { nba: 6, ncaam: 6, ncaaw: 6, nfl: 7, ncaaf: 7, nhl: 1, soccer: 1 }[s.sp], b = by[s.sp] = by[s.sp] || { early: 0, mid: 0, late: 0, close: 0, rout: 0, side: 0, player: 0 }; b[f <= 1 / 3 ? 'early' : f <= 2 / 3 ? 'mid' : 'late']++; if (m <= near) b.close++; if (m >= big) b.rout++; b[s.who ? 'player' : 'side']++; }
  const q = {}; for (const o of R) (q[o.sp] = q[o.sp] || new Set()).add(o.q); return [S.length === 63 && Object.keys(by).length === 7 && Object.values(by).every(b => Object.values(b).every(n => n > 0)) && Object.values(q).every(x => x.has('total') && x.has('margin') && x.size >= 3) && new Set(R.map(o => o.id)).size === R.length && R.length === 97, by];
});
T('every place answers every question: the card and the page with a number and a chance, the tile and the row with a number, the row and the page at this moment of the game', () => { const bad = R.filter(o => [o.card.v, o.card.p, o.tile.v, o.row.v, o.page.v, o.page.p].some(v => !Number.isFinite(v)) || !o.row.now || !o.page.live).map(o => o.id); return [R.length === 97 && !bad.length, bad.slice(0, 6)]; });
T('the same script asked twice says the same, to the last digit, whatever the clock of the machine says', () => { const N = Date.now, was = JSON.stringify(R); let b; try { Date.now = () => N() + 40 * 864e5; b = JSON.stringify(W.run(FILE)); } finally { Date.now = N; } return [R.length > 0 && b === was, [was.length, b.length]]; });
const M = moved(NOW, ROWS);
T('no place is further from the card than it is written down: a gap may close, none may grow', () => [ROWS.length === NOW.length && !M.wider.length && !M.gone.length && !M.fresh.length, { wider: M.wider.slice(0, 12), n: M.wider.length, gone: M.gone, fresh: M.fresh }]);
T('none is nearer than written down either — a step that closed one writes it here, so that it stays closed', () => { if (M.closer.length) console.log(`  rows to paste into NOW:\n${M.closer.map(([n, ...z]) => `  [${JSON.stringify(n)}, ${z.map(v => JSON.stringify(v)).join(', ')}],`).join('\n')}`); return [ROWS.length > 0 && !M.closer.length, M.closer.map(r => r[0]).slice(0, 12)]; });
T('the table catches what it is for: one row pushed 0.3 further out is a wider gap, one brought 0.3 nearer a closer one, a place gone quiet is told', () => { const i = ROWS.findIndex(r => Math.abs(r[2]) > 1 && r[5] < 0.1), push = d => ROWS.map((r, j) => (j === i ? r.map((v, k) => (k === 2 ? v + Math.sign(v) * d : v)) : r)), a = moved(ROWS, push(0.3)), b = moved(ROWS, push(-0.3)), c = moved(ROWS, ROWS.map((r, j) => (j === i ? r.map((v, k) => (k === 2 ? null : v)) : r))), z = moved(ROWS, ROWS); return [i >= 0 && a.wider.length === 1 && !a.closer.length && b.closer.length === 1 && !b.wider.length && c.wider.length === 1 && !z.wider.length && !z.closer.length, [a.wider, b.closer.map(r => r[0]), c.wider]]; });
{ const S = R.filter(o => Number.isFinite(o.card.v)), far = k => S.filter(o => o[k].v != null && Math.abs(o[k].v - o.card.v) >= 0.5).length; if (S.length) console.log(`  today: of ${S.length} questions the main screen's row is 0.5 or more from the card in ${far('row')}, the stat page in ${far('page')}, the tile in ${far('tile')}; the card and the page are on different sides of an even chance in ${S.filter(o => (o.page.p - 0.5) * (o.card.p - 0.5) < 0).length}`); }
done();
