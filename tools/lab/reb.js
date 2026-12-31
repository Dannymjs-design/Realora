#!/usr/bin/env node
// reb (the projection lab, Dec 2026) — which rebound was offensive and which defensive: Real's plays don't say, ESPN's public play-by-play names them. So the live bench (sxl.js) can grade oreb and dreb in play.
//   WORK=<folder> node tools/lab/reb.js fetch <nba|ncaam|ncaaw> [--max=N]   → WORK/reb/<sport>/<Real's game id>.json (the games with a file in WORK/mins; resumable; one read at a time, 0.7 s apart; stops for good at a 403 or 429)
//   WORK=<folder> node tools/lab/reb.js check <sport>                       → each player's counted offensive and defensive rebounds against the final box
//   require('./reb').rebOf(sport, id, box) → Map of playerId → ['o', 'd', …] in the order they happened, only of players whose counts end on the box | null
// A file holds [period, seconds left, 'o'|'d', athlete name, ESPN team] and nothing else. ESPN's answers hold betting lines: no such field is named, read or kept. GET only, no cookies, a generic client name. Shut games are left out (held.js).
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { work, bf } = require('../replay/work'), HELD = require('../replay/held').here();
const LG = { nba: 'nba', ncaam: 'mens-college-basketball', ncaaw: 'womens-college-basketball' };
const dirOf = sp => path.join(work(), 'reb', sp), rd = f => { try { const b = fs.readFileSync(f); return JSON.parse(f.endsWith('.gz') ? zlib.gunzipSync(b) : b); } catch { return null; } }, sleep = ms => new Promise(r => setTimeout(r, ms));
const secs = t => { const m = /^(\d+):(\d+)/.exec(String(t || '')); return m ? 60 * +m[1] + +m[2] : /^[\d.]+$/.test(String(t || '')) ? Math.floor(+t) : null; };
const nameKey = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(jr|sr|ii|iii|iv|v)\b\.?/g, '').replace(/[^a-z]/g, '');

/** ESPN's summary → the players' rebounds alone (a team's rebound names nobody). */
function slim(j) {
  const A = {}, out = []; for (const t of (j.boxscore && j.boxscore.players) || []) for (const a of ((t.statistics || [])[0] || {}).athletes || []) A[a.athlete.id] = { n: a.athlete.displayName, t: String(t.team.id) };
  for (const p of j.plays || []) { const k = /^(Offensive|Defensive) Rebound$/i.exec(String((p.type || {}).text || '')); if (!k) continue; const per = +((p.period || {}).number), left = secs((p.clock || {}).displayValue), who = String((((p.participants || [])[0] || {}).athlete || {}).id || ''); if (!per || left == null || !who) continue; const a = A[who]; out.push([per, left, k[1][0].toLowerCase(), a ? a.n : '', a ? a.t : '']); }
  return out;
}
async function fetchAll(sp) {
  const max = +((process.argv.find(a => a.startsWith('--max=')) || '').slice(6)) || 1e9, dir = dirOf(sp); fs.mkdirSync(dir, { recursive: true });
  const C = JSON.parse(fs.readFileSync(path.join(bf(), 'games', sp, '_chosen.json'), 'utf8')).filter(g => !HELD.no(sp, { id: g.id, at: g.at }) && fs.existsSync(path.join(work(), 'mins', sp, `${g.id}.json`)));
  const get = async u => { for (let t = 0; t < 3; t++) { await sleep(700); let r; try { r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, redirect: 'error', signal: AbortSignal.timeout(25000) }); } catch { await sleep(3000); continue; } if (r.status === 403 || r.status === 429) { console.log(`asked to stop (${r.status}): stopped`); process.exit(1); } if (r.ok) return r.json(); if (r.status === 404) return null; await sleep(3000); } return null; };
  const need = C.filter(g => !fs.existsSync(path.join(dir, `${g.id}.json`))).slice(0, max); console.log(`${sp}: ${need.length} to read, ${C.filter(g => fs.existsSync(path.join(dir, `${g.id}.json`))).length} kept`); const days = new Map(), api = `https://site.api.espn.com/apis/site/v2/sports/basketball/${LG[sp]}`; let ok = 0, no = 0;
  for (const g of need) {
    let id = /^40\d{7}$/.test(String(g.id)) ? String(g.id) : null;
    if (!id) { const d = new Date(Date.parse(g.at) - 5 * 36e5).toISOString().slice(0, 10).replace(/-/g, ''); if (!days.has(d)) { const j = await get(`${api}/scoreboard?dates=${d}`); if (j) days.set(d, (j.events || []).map(e => ({ id: e.id, c: e.competitions[0].competitors.map(x => [x.homeAway, +x.score]) }))); }
      const m = (days.get(d) || []).filter(e => e.c.every(([h, s]) => s === (h === 'home' ? g.sh : g.sa))); id = m.length === 1 ? m[0].id : null; } // (as mins.js: the day and both final scores)
    const j = id && (await get(`${api}/summary?event=${id}`)), r = j ? slim(j) : [];
    if (r.length) { const f = path.join(dir, `${g.id}.json`); fs.writeFileSync(`${f}.tmp`, JSON.stringify(r)); fs.renameSync(`${f}.tmp`, f); ok++; } else no++; // (a game that didn't come is left without a file: asked again next run)
    if ((ok + no) % 50 === 0) console.log(`${sp}: ${ok} kept, ${no} without`);
  }
  console.log(`${sp}: done, ${ok} kept, ${no} without`);
}
const full = r => nameKey(`${(r.player || {}).firstName || ''}${(r.player || {}).lastName || ''}`);
const boxOf = (r, l) => { const v = (r.statValues || []).find(x => x.label === l); return v == null || v.value == null ? null : +v.value; };
/** ESPN's names → the box's players, as mins.js matches them. → { by: playerId → [{ per, left, k }], lost: names with no player }. */
function match(K, box) {
  const names = new Map(); for (const r of box || []) { const n = full(r); if (n) names.set(n, String(r.playerId)); }
  const E = new Map(); for (const [per, left, k, n] of K) { const x = nameKey(n); (E.get(x) || E.set(x, []).get(x)).push({ per, left, k }); }
  const by = new Map(), miss = [], lost = []; for (const [n, L] of E) { const pid = names.get(n); if (pid) by.set(pid, L); else miss.push([n, L]); }
  for (const [n, L] of miss) { const C = (box || []).filter(r => { const p = r.player || {}, l = nameKey(` ${p.lastName || ''}`); return !by.has(String(r.playerId)) && l.length > 2 && n.endsWith(l) && n[0] === nameKey(p.firstName)[0] && ((+r.minutes || 0) > 0 || (+r.seconds || 0) > 0); }); if (C.length === 1) by.set(String(C[0].playerId), L); else lost.push([n, L.length]); }
  for (const L of by.values()) L.sort((a, b) => a.per - b.per || b.left - a.left); // (the same clock: ESPN's own order, which the sort keeps)
  return { by, lost };
}
/** Every player of the box: his counted o and d against the box's. */
function compare(K, box) {
  const M = match(K, box); return { lost: M.lost, L: (box || []).filter(r => !r.didNotPlay).map(r => { const id = String(r.playerId), e = M.by.get(id) || [], o = boxOf(r, 'oreb'), d = boxOf(r, 'dreb'), co = e.filter(x => x.k === 'o').length; return { id, name: full(r), e, o, d, co, cd: e.length - co, ok: o === co && d === e.length - co }; }) };
}
function rebOf(sp, id, box) {
  const K = rd(path.join(dirOf(sp), `${id}.json`)); if (!K) return null; return new Map(compare(K, box).L.filter(x => x.ok).map(x => [x.id, x.e.map(y => y.k)]));
}
function check(sp) {
  let g = 0, n = 0, ok = 0, some = 0, someOk = 0, lostN = 0; const why = {}, no = w => { why[w] = (why[w] || 0) + 1; };
  for (const f of fs.existsSync(dirOf(sp)) ? fs.readdirSync(dirOf(sp)).filter(f => f.endsWith('.json')) : []) {
    const id = f.replace('.json', ''), K = rd(path.join(dirOf(sp), f)), B = rd(path.join(bf(), 'games', sp, `${id}.stats.json.gz`)); if (!K || !B || HELD.no(sp, { id: +id, at: (B.playerBoxScores || [{}])[0].dateTime })) continue; g++;
    const C = compare(K, B.playerBoxScores); lostN += C.lost.reduce((a, x) => a + x[1], 0);
    for (const x of C.L) { n++; const any = (x.o || 0) + (x.d || 0) + x.e.length > 0; if (any) some++; if (x.ok) { ok++; if (any) someOk++; continue; }
      if (x.o == null || x.d == null) no('the box has no oreb / dreb'); else if (!x.e.length) no(C.lost.length ? 'none counted; an ESPN name of the game matched nobody' : 'none counted; no ESPN name left over (ESPN gives the board to another, or to the team)'); else { const t = x.co + x.cd - x.o - x.d; if (!t) no('same total, offensive and defensive split otherwise'); else no(t < 0 ? (t === -1 ? 'one short of the box' : 'two or more short') : t === 1 ? 'one over the box' : 'two or more over'); } }
  }
  const pc = (a, b) => (b ? `${(100 * a / b).toFixed(2)}%` : '-');
  console.log(`${sp}: ${g} games; players exact ${ok} of ${n} (${pc(ok, n)}); of those with a rebound in either ${someOk} of ${some} (${pc(someOk, some)}); ${lostN} ESPN rebounds under names that matched nobody`); for (const [w, c] of Object.entries(why).sort((a, b) => b[1] - a[1])) console.log(`  ${w}: ${c}`);
}
module.exports = { rebOf, slim, compare };
if (require.main === module) { const [, , cmd, sp] = process.argv; if (!LG[sp] || !['fetch', 'check'].includes(cmd)) { console.error('reb.js fetch|check <nba|ncaam|ncaaw>'); process.exit(2); } if (cmd === 'check') check(sp); else fetchAll(sp).catch(e => { console.error(e.message); process.exit(1); }); }
