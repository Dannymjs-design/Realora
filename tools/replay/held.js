#!/usr/bin/env node
// held (the model remaster) — the games kept shut, and the one way to open them. held.json beside this file lists them by id, sport and Eastern day, with
// what each may still judge; there is no score, no line and no team in it. Shut is:
//   · a game on the list;
//   · any other game of the sport that starts inside one of its shut stretches (the list is not every game: men's college names 207 of its 360-odd sides);
//   · any game of any sport from Dec 24 2026 on.
// fetch.js, split.js, recon.js, run2.js, run3.js and asof.js ask here before they read, keep, rebuild or price a game. A shut game asked for by name
// stops the tool (exit 2); in a list of games it is left out, and how many were is said. What was known BEFORE a later game is no opening: asof.js
// hands a shut game's result out as a row of a later, open game's past — never a shut game as the one judged.
// THE WAY IN: --rule=<file>, a rule written before the run. It covers the games asked for, by sport and day, and where a script is priced it names that
// script by its md5 (the candidate's, or the base's). A frozen rule of pending/ is known by its own md5 (held.json's `rules`: its days, its two
// scripts), so its text needs nothing added. Any other says it itself, each on a line of its own:
//     Candidate: <a name> md5 <32 hex digits>
//     Base: <a name> md5 <32 hex digits>
//     Games: nba 2026-01-01..2026-04-12, nhl 2026-01-01..2026-04-16
//     Question: team numbers in play                              (one of held.json's: what those games may judge on it is printed)
// A frozen rule whose scripts are only known on the day (4a_RULE.md) is run by a short paper with "Rule: 4a_RULE.md" in place of Games.
// Each game answers a question once: the line of a scoring goes into docs/HISTORY.md, and from then on that question is spent for that sport.
// CLI: node tools/replay/held.js                                   what is shut, a line a sport
//      node tools/replay/held.js <sport> <game id | YYYY-MM-DD>    whether that game, or that day, is shut
//      node tools/replay/held.js --rule=<file> [--file=<script>]   what the rule opens, and whether it names the script
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const H = JSON.parse(fs.readFileSync(path.join(__dirname, 'held.json'), 'utf8')), DAY = /^\d{4}-\d{2}-\d{2}$/;
const ET = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
/** The Eastern day a game starts on (summer and winter time), or null. at: ms or a date Real writes. */
const etDay = at => { const t = typeof at === 'number' ? at : Date.parse(at); return Number.isFinite(t) ? ET.format(new Date(t)) : null; };
const md5of = b => crypto.createHash('md5').update(b).digest('hex');
const LIST = new Map(); for (const [sp, S] of Object.entries(H.sports)) for (const [day, ids] of Object.entries(S.games)) for (const id of ids.split(' ')) LIST.set(`${sp}_${id}`, day);
const inside = (R, day) => (R || []).some(([a, z]) => day >= a && day <= z), dayOf = (sport, g) => (g.id != null && LIST.get(`${sport}_${g.id}`)) || g.day || etDay(g.at);
/** Why a game is shut, in words, or null. g: { id, at } or { id, day }; without a start only the list can tell. */
function shut(sport, g) {
  const day = dayOf(sport, g); if (!day) return null;
  if (g.id != null && LIST.has(`${sport}_${g.id}`)) return `it is on the list of shut games (${day})`;
  if (day >= H.from) return `it starts ${day}, and every game from ${H.from} on is shut`;
  const w = ((H.sports[sport] || {}).shut || []).find(([a, z]) => day >= a && day <= z); return w ? `it starts ${day}, inside ${sport}'s shut stretch ${w[0]}..${w[1]}` : null;
}
/** A written rule → { name, md5, scripts: Set of md5s, days: { sport or '*': [[from, to]] }, ask }. Throws, in words, where it says too little. */
function readRule(file) {
  let b; try { b = fs.readFileSync(path.resolve(file)); } catch { throw new Error(`no rule at ${path.resolve(file)}`); }
  const md5 = md5of(b), t = b.toString('utf8'), name = path.basename(file), after = k => [...t.matchAll(new RegExp(`^[\\s>*#-]*(?:${k})\\b\\**\\s*:?\\**\\s*(.*)$`, 'gmi'))].map(m => m[1]);
  let K = H.rules.find(r => r.md5 === md5); const of = after('Rule').map(x => H.rules.find(r => x.includes(r.file))).find(Boolean);
  const scripts = new Set([...Object.keys((K || of || {}).scripts || {}), ...after('Candidate|Base').flatMap(x => x.match(/\b[0-9a-f]{32}\b/g) || [])]), days = {}; K = K || of;
  if (K) Object.assign(days, K.days);
  else for (const x of after('Games')) for (const m of x.matchAll(/\b([a-z]+)\s+(\d{4}-\d{2}-\d{2})\s*(?:\.\.|to|–|-)\s*(\d{4}-\d{2}-\d{2})/g)) { if (!H.sports[m[1]]) throw new Error(`${name}: no such sport "${m[1]}" (${Object.keys(H.sports).join(', ')})`); (days[m[1]] = days[m[1]] || []).push([m[2], m[3]]); }
  if (!scripts.size && !H.rules.some(r => r.md5 === md5)) throw new Error(`${name} names no script: a line "Candidate: <name> md5 <32 hex digits>" — the change is frozen first`);
  if (!Object.keys(days).length) throw new Error(`${name} names no games: a line "Games: nba 2026-01-01..2026-04-12", or "Rule: <a frozen rule of pending/>"`);
  return { name, md5, scripts, days, ask: (after('Question')[0] || '').trim() || null };
}
/** One tool's way through: rule — its --rule=, read when it is first needed (check() reads it at once) —, script() the file it prices. */
function gate({ rule = null, tool = 'held.js', say = m => console.error(m) } = {}) {
  let R = null, md5 = null, left = 0, kept = 0; const read = () => (rule && !R ? (R = readRule(rule)) : R);
  const G = {
    /** The script that is priced: from here on a rule must name its md5. */
    script(file) { md5 = md5of(fs.readFileSync(path.resolve(file))); return G; },
    /** The --rule given, read now: a bad one stops the tool before anything is opened. */
    check() { try { read(); } catch (e) { say(`${tool}: ${e.message}`); process.exit(2); } if (R && md5 && !R.scripts.has(md5)) { say(`${tool}: ${R.name} doesn't name the script that is priced (md5 ${md5}): a line "Candidate: <name> md5 …" or "Base: …", written before the run`); process.exit(2); } return G; },
    /** Why a game may not be opened, in words, or null: it isn't shut, or the rule opens it. */
    no(sport, g) {
      const why = shut(sport, g); if (!why) return null; const r = read(), day = dayOf(sport, g); if (!r) return `${why}: no rule opens it (--rule=<file>, tools/replay/held.js)`;
      if (!inside(r.days[sport], day) && !inside(r.days['*'], day)) return `${why}: ${r.name} covers no ${sport} game of that day`; return md5 && !r.scripts.has(md5) ? `${why}: ${r.name} doesn't name this script (md5 ${md5})` : null;
    },
    /** The last day a rule asks about in a sport: up to it a day list or a box may be read as what was known before a later game. */
    upTo(sport) { const r = read(), D = r ? [...(r.days[sport] || []), ...(r.days['*'] || [])] : []; return D.length ? D.map(x => x[1]).sort().pop() : null; },
    /** The games of a list that may be opened. get(row) → { id, at }; named: they were asked for one by one, so a shut one stops the tool; many: other
     *  sports follow, so a list that is shut whole doesn't (nothing() says it at the end). */
    open(sport, L, { get = x => x, named = false, quiet = false, many = false } = {}) {
      const out = []; let n = 0, first = ''; for (const x of L) { const g = get(x), w = G.no(sport, g); if (!w) { out.push(x); continue; } n++; if (!first) first = `${sport} ${g.id}: ${w}`; }
      if (n && named) { say(`${tool}: ${first}`); process.exit(2); } if (n && !quiet) say(`${tool}: ${n} of ${L.length} ${sport} games are shut and left out (${first})`);
      left += n; kept += out.length; if (n && !out.length && !many) { say(`${tool}: every ${sport} game asked for is shut`); process.exit(2); } return out;
    },
    /** Games were asked for and every one of them is shut. */
    nothing: () => left > 0 && !kept,
    /** What a result says of it: { left, rule, md5 } where a game was left out or a rule was given, else null. */
    note() { const r = read(); return left || r ? { left, ...(r ? { rule: r.name, md5: r.md5 } : {}) } : null; },
  }; return G;
}
let mine = null;
/** This process's own way through, from its command line. */
const here = () => mine || (mine = gate({ rule: (process.argv.find(a => a.startsWith('--rule=')) || '').slice(7) || null, tool: path.basename(process.argv[1] || 'held.js') }));
module.exports = { H, etDay, shut, readRule, gate, here, md5of };
if (require.main === module) {
  const A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; })), [sport, what] = process.argv.slice(2).filter(a => !a.startsWith('--'));
  if (A.rule) {
    const g = here(); if (A.file) g.script(A.file); g.check(); const r = readRule(A.rule), S = Object.keys(r.days);
    console.log(`${r.name} (md5 ${r.md5}) opens: ${S.map(s => `${s === '*' ? 'every sport' : s} ${r.days[s].map(d => d.join('..')).join(', ')}`).join(' · ')}\nscripts it names: ${[...r.scripts].join(', ') || 'none yet: a paper of the day names them (Candidate:, Base:)'}${A.file ? '\nit names this script' : ''}`);
    for (const s of S.filter(s => s !== '*')) if (r.ask) { const j = (H.sports[s].judge || {})[r.ask]; console.log(`${s}, "${r.ask}": ${j ? `${j[0]}. ${H.states[j[0]]}${j[1] ? ` (${j[1]})` : ''}` : `no such question; it has ${Object.keys(H.sports[s].judge).join(', ')}`}`); }
  } else if (sport) {
    if (!H.sports[sport]) { console.error(`held.js: no such sport: ${sport} (${Object.keys(H.sports).join(', ')})`); process.exit(2); }
    const w = shut(sport, DAY.test(what || '') ? { day: what } : { id: what }); console.log(w ? `shut: ${w}` : `not shut${DAY.test(what || '') ? '' : ' by the list (its day may still be: ask for the day too)'}`); process.exitCode = w ? 1 : 0;
  } else for (const [s, S] of Object.entries(H.sports)) console.log(`${s.padEnd(7)} ${String([...LIST.keys()].filter(k => k.startsWith(`${s}_`)).length).padStart(5)} games · ${S.shut.map(d => d.join('..')).join(', ') || 'none'} and from ${H.from} on\n${Object.entries(S.judge).map(([q, [st, x]]) => `        ${q}: ${st}${x ? ` — ${x}` : ''}`).join('\n')}`);
}
