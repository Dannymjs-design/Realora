#!/usr/bin/env node
// mins (the projection lab, Dec 2026) — who was on the floor (or the ice) when, of finished games: a finished feed of Real's has no minutes, and until now they were worked out from each player's FINAL minutes, which a panel in
// play never has. Here they come from what was written down as it happened: basketball's substitutions (ESPN's public play-by-play), hockey's shifts (the NHL's public charts). The final minutes are only used to CHECK them.
//   WORK=<folder> node tools/replay/mins.js fetch <nba|ncaam|ncaaw|nhl> [--max=N]   → WORK/mins/<sport>/<Real's game id>.json (resumable; one read at a time, 0.7 s apart; stops for good at a 403 or 429)
//   WORK=<folder> node tools/replay/mins.js check <sport>                           → our minutes at the end against the box's
//   require('./mins').minsOf(sport, id, box) → { at(playerId, elapsedSeconds) → { sec, on } , ok, miss } | null
// ESPN's answers hold betting lines. No such field is named, read or kept: a game's file has names, who started, the substitutions and who did something when. GET only, no cookies, a generic client name. Shut games are left out (held.js).
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { work, bf } = require('./work'), HELD = require('./held').here();
const LEN = { nba: 720, ncaam: 1200, ncaaw: 600, nhl: 1200 }, REG = { nba: 4, ncaam: 2, ncaaw: 4, nhl: 3 }, OT = { nba: 300, ncaam: 300, ncaaw: 300, nhl: 300 }, LG = { nba: 'nba', ncaam: 'mens-college-basketball', ncaaw: 'womens-college-basketball' };
const dirOf = sp => path.join(work(), 'mins', sp), rd = f => { try { const b = fs.readFileSync(f); return JSON.parse(f.endsWith('.gz') ? zlib.gunzipSync(b) : b); } catch { return null; } }, sleep = ms => new Promise(r => setTimeout(r, ms));
const secs = t => { const m = /^(\d+):(\d+)/.exec(String(t || '')); return m ? 60 * +m[1] + +m[2] : /^[\d.]+$/.test(String(t || '')) ? Math.floor(+t) : null; };
const t0Of = (sp, p) => (p <= REG[sp] ? (p - 1) * LEN[sp] : REG[sp] * LEN[sp] + (p - REG[sp] - 1) * OT[sp]), lenOf = (sp, p) => (p <= REG[sp] ? LEN[sp] : OT[sp]);
const nameKey = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\b(jr|sr|ii|iii|iv|v)\b\.?/g, '').replace(/[^a-z]/g, '');

/** ESPN's summary → only what is needed: [athletes], [events]. */
function slimEspn(j) {
  const A = {}, ev = []; for (const t of (j.boxscore && j.boxscore.players) || []) for (const a of ((t.statistics || [])[0] || {}).athletes || []) { const i = ((t.statistics[0].names || t.statistics[0].labels || []).indexOf('MIN')); A[a.athlete.id] = { n: a.athlete.displayName, t: String(t.team.id), s: a.starter ? 1 : 0, min: a.didNotPlay ? null : (a.stats || [])[i] ?? null }; }
  for (const p of j.plays || []) { const per = +((p.period || {}).number), left = secs((p.clock || {}).displayValue); if (!per || left == null) continue; const ids = (p.participants || []).map(x => String((x.athlete || {}).id || '')).filter(Boolean), tx = String(p.text || ''), sub = String((p.type || {}).text) === 'Substitution'; if (sub) ev.push([per, left, /subbing out/i.test(tx) ? 'o' : /subbing in/i.test(tx) ? 'i' : 'x', ...ids]); else if (ids.length && !/technical|ejected|timeout|coach/i.test(tx)) ev.push([per, left, 'a', ...ids]); }
  return { src: 'espn', A, ev };
}
async function fetchAll(sp) {
  const max = +((process.argv.find(a => a.startsWith('--max=')) || '').slice(6)) || 1e9, dir = dirOf(sp); fs.mkdirSync(dir, { recursive: true }); const C = JSON.parse(fs.readFileSync(path.join(bf(), 'games', sp, '_chosen.json'), 'utf8')).filter(g => !HELD.no(sp, { id: g.id, at: g.at }));
  const get = async u => { await sleep(700); for (let t = 0; t < 3; t++) { let r; try { r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, redirect: 'error', signal: AbortSignal.timeout(25000) }); } catch { await sleep(3000); continue; } if (r.status === 403 || r.status === 429) { console.log(`asked to stop (${r.status}): stopped`); process.exit(1); } if (r.ok) return r.json(); if (r.status === 404) return null; await sleep(3000); } return null; };
  const need = C.filter(g => !fs.existsSync(path.join(dir, `${g.id}.json`))).slice(0, max); console.log(`${sp}: ${need.length} to read, ${C.filter(g => fs.existsSync(path.join(dir, `${g.id}.json`))).length} kept`); const days = new Map(); let ok = 0, no = 0;
  for (const g of need) {
    let out = null; if (sp === 'nhl') { const j = await get(`https://api.nhle.com/stats/rest/en/shiftcharts?cayenneExp=gameId=${g.id}`); if (j && (j.data || []).length) out = { src: 'nhl', A: {}, sh: j.data.filter(x => x.duration && x.startTime && x.endTime).map(x => { return [String(x.playerId), x.period, secs(x.startTime), secs(x.endTime), `${x.firstName} ${x.lastName}`]; }) }; }
    else { let id = /^40\d{7}$/.test(String(g.id)) ? String(g.id) : null; if (!id) { const d = new Date(Date.parse(g.at) - 5 * 36e5).toISOString().slice(0, 10).replace(/-/g, ''); if (!days.has(d)) { const j = await get(`https://site.api.espn.com/apis/site/v2/sports/basketball/${LG[sp]}/scoreboard?dates=${d}`); days.set(d, ((j && j.events) || []).map(e => ({ id: e.id, c: e.competitions[0].competitors.map(x => [x.homeAway, +x.score]) }))); }
        const m = days.get(d).filter(e => e.c.every(([h, s]) => s === (h === 'home' ? g.sh : g.sa))); id = m.length === 1 ? m[0].id : null; } // (matched by the day and both final scores: two games of a day with the same score are left out)
      const j = id && (await get(`https://site.api.espn.com/apis/site/v2/sports/basketball/${LG[sp]}/summary?event=${id}`)); if (j) { out = slimEspn(j); if (!out.ev.some(e => e[2] !== 'a')) out = null; } }
    fs.writeFileSync(path.join(dir, `${g.id}.json`), JSON.stringify(out || { none: 1 })); out ? ok++ : no++; if ((ok + no) % 50 === 0) console.log(`${sp}: ${ok} kept, ${no} without`);
  } console.log(`${sp}: done, ${ok} kept, ${no} without`);
}
/** Basketball's stints from the substitutions: who began each period is who did something in it, or went out, before coming in; a place still open goes to who ended the last period. → Map of athlete → [[on, off], …] in seconds of the game. */
function stints(sp, K) {
  const S = new Map(), put = (id, a, b) => { if (b > a) (S.get(id) || S.set(id, []).get(id)).push([a, b]); }, team = id => (K.A[id] || {}).t, T = [...new Set(Object.values(K.A).map(a => a.t))], last = new Map(), P = Math.max(...K.ev.map(e => e[0])); let odd = 0;
  for (const t of T) last.set(t, Object.keys(K.A).filter(i => K.A[i].t === t && K.A[i].s));
  for (let p = 1; p <= P; p++) { const L = lenOf(sp, p), z = t0Of(sp, p), E = K.ev.filter(e => e[0] === p).map((e, i) => [Math.min(L, Math.max(0, L - e[1])), e[2], e.slice(3), i]).sort((a, b) => a[0] - b[0] || a[3] - b[3]);
    for (const t of T) { const first = new Map(); for (const [, k, ids] of E) { if (k === 'x') { if (team(ids[1]) === t && !first.has(ids[1])) first.set(ids[1], 1); if (team(ids[0]) === t && !first.has(ids[0])) first.set(ids[0], 0); } else for (const i of ids) if (team(i) === t && !first.has(i)) first.set(i, k === 'i' ? 0 : 1); }
      let five = p === 1 && last.get(t).length === 5 ? last.get(t).slice() : [...first].filter(x => x[1]).map(x => x[0]).slice(0, 5); for (const i of last.get(t)) if (five.length < 5 && !five.includes(i) && first.get(i) !== 0) five.push(i); if (five.length !== 5) odd++;
      const on = new Map(five.map(i => [i, 0])); for (const [s, k, ids] of E) { const out = i => { if (on.has(i)) { put(i, z + on.get(i), z + s); on.delete(i); } }, inn = i => { if (team(i) === t && !on.has(i)) on.set(i, s); }; if (k === 'x') { if (team(ids[0]) !== t && team(ids[1]) !== t) continue; out(ids[1]); inn(ids[0]); } else if (k === 'o') ids.filter(i => team(i) === t).forEach(out); else if (k === 'i') ids.forEach(inn); }
      for (const [i, a] of on) put(i, z + a, z + L); if (on.size !== 5) odd++; last.set(t, [...on.keys()]); } }
  return { S, odd };
}
const memo = new Map();
function minsOf(sp, id, box) {
  const k = `${sp}|${id}`; if (memo.has(k)) return memo.get(k); const K = rd(path.join(dirOf(sp), `${id}.json`)); memo.clear(); if (!K || K.none) { memo.set(k, null); return null; } const S = new Map(), miss = []; let odd = 0, N = null;
  if (K.src === 'nhl') { for (const [pid, p, a, b] of K.sh) (S.get(pid) || S.set(pid, []).get(pid)).push([t0Of(sp, p) + a, t0Of(sp, p) + b]); N = i => i; } else { const z = stints(sp, K); odd = z.odd; for (const [i, L] of z.S) S.set(i, L); }
  const by = new Map(); for (const r of box || []) { const nm = nameKey(`${(r.player || {}).firstName || ''}${(r.player || {}).lastName || ''}`); if (nm) by.set(nm, String(r.playerId)); } const M = new Map(), nms = K.src === 'nhl' ? new Map(K.sh.map(x => [x[0], x[4]])) : null;
  for (const [i, L] of S) { const n = nameKey(K.src === 'nhl' ? nms.get(i) : K.A[i].n); const pid = by.get(n) || (N && (box || []).some(r => String(r.playerId) === i) ? i : null); if (pid) M.set(pid, L.sort((a, b) => a[0] - b[0])); else miss.push([n, L]); }
  /* a name written two ways (Alex, Alexandre): the one left over with that surname and first letter, when there is only one */
  for (const x of miss.splice(0)) { const [n, L] = x, C = (box || []).filter(r => { const p = r.player || {}, l = nameKey(` ${p.lastName || ''}`), q = String(r.playerId); return !M.has(q) && l.length > 2 && n.endsWith(l) && n[0] === nameKey(p.firstName)[0] && ((+r.minutes || 0) > 0 || (+r.seconds || 0) > 0); }); if (C.length === 1) M.set(String(C[0].playerId), L.sort((a, b) => a[0] - b[0])); else miss.push(n); }
  const r = { ok: odd <= 2 && miss.length <= 1, odd, miss, ids: M, at(pid, el) { let t = 0, on = 0, since = null; for (const [a, b] of M.get(String(pid)) || []) { if (a >= el) break; t += Math.min(b, el) - a; if (b > el) { on = 1; since = a; } } return { sec: t, on, since }; } }; memo.set(k, r); return r;
}
module.exports = { minsOf, stints, slimEspn };
if (require.main === module) { const [, , cmd, sp] = process.argv; if (!LEN[sp]) { console.error('mins.js fetch|check <nba|ncaam|ncaaw|nhl>'); process.exit(2); }
  if (cmd === 'fetch') fetchAll(sp).catch(e => { console.error(e.message); process.exit(1); });
  else { const D = []; let g = 0, bad = 0, none = 0, wh = 0; for (const f of fs.readdirSync(dirOf(sp))) { const id = f.replace('.json', ''), B = rd(path.join(bf(), 'games', sp, `${id}.stats.json.gz`)); if (!B) continue; const m = minsOf(sp, id, B.playerBoxScores); if (!m) { none++; continue; } g++; if (!m.ok) { bad++; continue; } let w = 0; for (const r of B.playerBoxScores || []) { const x = 60 * (+r.minutes || 0) + (+r.seconds || 0); if (r.didNotPlay || !(x > 0)) continue; const d = Math.abs(m.at(r.playerId, 1e9).sec - x) / 60; D.push(d); w = Math.max(w, d); } if (w > 2) wh++; } D.sort((a, b) => a - b); const q = p => D.length ? D[Math.floor(p * (D.length - 1))].toFixed(2) : '-'; console.log(`${sp}: ${g} games with it, ${none} without, ${bad} that don't hold together, ${wh} with somebody over 2 minutes off; ${D.length} players, off by: middle ${q(0.5)}, 90 in 100 within ${q(0.9)}, 99 within ${q(0.99)} minutes`); }
}
