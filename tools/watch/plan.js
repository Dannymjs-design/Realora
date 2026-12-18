// tools/watch/plan.js — the watch's plan.json from Real's day lists: every game of the days asked, and the games lists gameslist.js
// builds from them (at most 8 games a list, each list one sport's games starting within a few hours of each other, so a list's games
// overlap; one or two left over join another sport's of the same hours).
//
// It reads nothing from the network. Its input is what the collector already has:
//   WORK/daylists/index.jsonl + <sport>_<day>.<round>.json.gz   (collect.js probe or run — the newest of each sport and day is used)
// or the text `node collect.js probe` prints (PROBE=<file>: lines "id dateTime status AWAY @ HOME … awayTeamId homeTeamId season").
//
// Run:  WORK=<folder> [DAYS=2026-12-18,2026-12-19] [SPORTS=nba,ncaam,…] [MAX=8] [WINDOW=3] [OUT=<WORK/plan.json>] node plan.js
//   DAYS     Eastern days (default: every day the day lists hold) · SPORTS (default: every sport the stand-in Claude can answer)
//   MAX      games a list (8) · WINDOW hours between a list's first and last start (3) · KINDS the lists' kinds in turn (both,team,props)
// plan.json: { made, days, games: [{ id, sport, start, label, a, h, day, comp }], lists: [{ n, kind, day, games: [...] }] }
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const WORK = path.resolve(process.env.WORK || process.cwd()), OUTF = process.env.OUT || path.join(WORK, 'plan.json');
const MAX = Math.max(2, +(process.env.MAX || 8)), WINDOW = +(process.env.WINDOW || 3) * 3600000;
const KINDS = String(process.env.KINDS || 'both,team,props').split(',');
const ANSWERED = ['nba', 'ncaam', 'ncaaw', 'nhl', 'soccer', 'tennis', 'nfl', 'ncaaf']; // (the sports standin.js answers)
const SPORTS = process.env.SPORTS ? String(process.env.SPORTS).split(',') : ANSWERED;
const DAYS = process.env.DAYS ? String(process.env.DAYS).split(',') : null;
const OFF = /postpon|cancel|abandon|forfeit/i;
/* the games, from the day lists the collector kept (or a probe's text) */
function fromDayLists() {
  const ix = path.join(WORK, 'daylists', 'index.jsonl'); if (!fs.existsSync(ix)) return null;
  const newest = new Map(); // "<sport>_<day>" → file
  for (const l of fs.readFileSync(ix, 'utf8').trim().split('\n').filter(Boolean)) { try { const e = JSON.parse(l); if (/^[a-z]+_\d{4}-\d\d-\d\d$/.test(e.n)) newest.set(e.n, e.f); } catch { /* skip */ } }
  const out = [];
  for (const [n, f] of newest) {
    const [sport, day] = n.split('_'); if (!SPORTS.includes(sport) || (DAYS && !DAYS.includes(day))) continue;
    let j = null; try { j = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(WORK, 'daylists', f)))); } catch { continue; }
    for (const x of (j && j.content && j.content.games) || []) {
      if (!x || x.id == null || OFF.test(String(x.status || ''))) continue;
      const tn = sport === 'tennis', nm = p => (p ? `${String(p.firstName || '').slice(0, 1)}. ${p.lastName || ''}`.trim() : '?');
      const label = tn ? `${nm(x.awayPlayer)} v ${nm(x.homePlayer)}` : `${(x.awayTeam && x.awayTeam.key) || '?'} @ ${(x.homeTeam && x.homeTeam.key) || '?'}`;
      out.push({ id: +x.id, sport, start: new Date(Date.parse(x.dateTime)).toISOString(), label, a: x.awayTeamId, h: x.homeTeamId, day, ...(x.season ? { season: x.season } : {}), ...(typeof x.conference === 'string' && x.conference ? { comp: x.conference } : x.competition && (x.competition.key || x.competition.name) ? { comp: x.competition.key || x.competition.name } : {}) });
    }
  }
  return out;
}
function fromProbe(file) {
  const out = []; let sport = null, day = null;
  for (const l of fs.readFileSync(file, 'utf8').split('\n')) {
    const h = /^== ([a-z]+)_(\d{4}-\d\d-\d\d):/.exec(l); if (h) { sport = h[1]; day = h[2]; continue; }
    const m = /^(\d+) (\S+Z) (\S+) (\S+) @ (\S+) .*?(\d+) (\d+) (\d+)\s*$/.exec(l.trim()); if (!m || !sport) continue;
    if (!SPORTS.includes(sport) || (DAYS && !DAYS.includes(day)) || OFF.test(m[3])) continue;
    out.push({ id: +m[1], sport, start: new Date(Date.parse(m[2])).toISOString(), label: `${m[4]} @ ${m[5]}`, a: +m[6], h: +m[7], day, season: +m[8] });
  }
  return out;
}
const games = (process.env.PROBE ? fromProbe(process.env.PROBE) : fromDayLists() || []).filter((g, i, a) => a.findIndex(x => x.sport === g.sport && x.id === g.id) === i)
  .sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.sport.localeCompare(b.sport) || a.id - b.id);
if (!games.length) { console.error('plan.js: no games — WORK/daylists has none for these days and sports (run `node collect.js probe` first)'); process.exit(1); }
/* the lists: per day, per sport, by start — a new list when MAX is reached or a start is WINDOW past the list's first */
const chunks = [];
for (const day of [...new Set(games.map(g => g.day))].sort()) for (const sport of [...new Set(games.filter(g => g.day === day).map(g => g.sport))]) {
  let cur = null;
  for (const g of games.filter(x => x.day === day && x.sport === sport)) {
    if (!cur || cur.games.length >= MAX || Date.parse(g.start) - Date.parse(cur.games[0].start) > WINDOW) { cur = { day, games: [] }; chunks.push(cur); }
    cur.games.push(g);
  }
}
// a list of one or two games joins another of the same day when every start of the two is within WINDOW (mixed sports), room allowing
for (const c of chunks.filter(x => x.games.length <= 2).sort((a, b) => a.games.length - b.games.length)) {
  if (!chunks.includes(c)) continue;
  const t0 = Date.parse(c.games[0].start), span = gs => Math.max(...gs.map(g => Date.parse(g.start))) - Math.min(...gs.map(g => Date.parse(g.start)));
  const into = chunks.filter(x => x !== c && x.day === c.day && x.games.length + c.games.length <= MAX && span([...x.games, ...c.games]) <= WINDOW)
    .sort((a, b) => Math.abs(Date.parse(a.games[0].start) - t0) - Math.abs(Date.parse(b.games[0].start) - t0))[0];
  if (into) { into.games.push(...c.games); into.games.sort((a, b) => Date.parse(a.start) - Date.parse(b.start)); chunks.splice(chunks.indexOf(c), 1); }
}
chunks.sort((a, b) => Date.parse(a.games[0].start) - Date.parse(b.games[0].start));
const lists = chunks.map((c, i) => ({ n: i + 1, kind: KINDS[i % KINDS.length], day: c.day, games: c.games }));
const plan = { made: new Date().toISOString(), days: [...new Set(games.map(g => g.day))].sort(), games, lists };
fs.writeFileSync(OUTF, JSON.stringify(plan, null, 1) + '\n');
console.log(`plan.js: ${games.length} games on ${plan.days.join(', ')} → ${lists.length} lists · ${OUTF}`);
for (const sp of [...new Set(games.map(g => g.sport))]) console.log(`  ${sp.padEnd(7)} ${games.filter(g => g.sport === sp).length}`);
for (const L of lists) console.log(`  list ${String(L.n).padStart(2)} ${L.kind.padEnd(5)} ${L.day} ${L.games[0].start.slice(11, 16)}–${L.games[L.games.length - 1].start.slice(11, 16)}Z  ${L.games.map(g => `${g.sport}:${g.label}`).join(', ')}`);
