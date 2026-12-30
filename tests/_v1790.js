// tests/_v1790.js — 1.79.0's put-backs for the payload tests: the four wording items the owner approved for 1.79.0 ("Approved—use your
// proposed replacements"), mapped back to 1.70.12's words, so a test that compares a request with an older build compares everything else
// byte for byte. Each works on plain text and on a request's JSON text alike (none of these words holds a quote, a backslash or a newline).
//   item 1 — SCORING MODEL's one-sided-game line: " — this margin holds the league's home edge, HOM +1.5, which the Before tip points leave
//            out" (the NBA, the WNBA, women's college) — taken out;
//   item 2 — HOME & ROAD SCORING's heading with no SCORING MODEL for the game — put back to 1.70.12's clause (by the league: HR_OLD(sport));
//   item 3 — SCORING MODEL's first line's last sentence ". These team totals already hold / do not hold the league's home edge." — taken out;
//   item 4 — GRADE_SYSTEM's overtime sentences (every sport's review) — put back.
// And (the merge) THE NUMBER MASK: the lines of a request made in play whose NUMBERS 1.79.0's maths move — one list for every payload test.
'use strict';
const G_NEW = "In basketball and football a 2nd-half or rest-of-the-game market counts it too. Only a market that says regulation, 60 minutes, 3-way or 1X2 — a 4th-quarter market in basketball and football (a player's too), and in hockey and baseball a market on one period or on some innings — is graded without it.";
const G_OLD = 'In basketball and football a 2nd-half, 4th-quarter or rest-of-the-game market counts it too. Only a market that says regulation, 60 minutes, 3-way or 1X2 — and in hockey and baseball a market on one period or on some innings — is graded without it.';
const HR2_NEW = "there is no SCORING MODEL for this game, so the league's home edge is still to be counted: beyond it, a side's own home / road gap, over 8+ games each way, is worth a nudge toward tonight's side of it";
const HR_PTS = "the SCORING MODEL's totals already hold the league's home edge: a side's own home / road gap well beyond it, over 8+ games each way, is worth a nudge toward tonight's side of it";
const HR_NOPTS = "the SCORING MODEL's team totals do not hold the league's home edge in this league, so that edge is still to be counted: beyond it, a side's own home / road gap, over 8+ games each way, is worth a nudge toward tonight's side of it";
const HR_OLD = sport => (sport === 'ncaam' ? HR_PTS : HR_NOPTS); // (1.70.12's clause by the league: HOOPS_PRE[sport].pts — men's college)
// item 1: the number is the league's home edge as the code holds it — under a test's number mask, "#"
const I1_RE = / — this margin holds the league's home edge, [^,()]+? (?:[+−-]?\d+(?:\.\d+)?|#), which the Before tip points leave out/g;
const I3_RE = /\. These team totals (?:already hold|do not hold) the league's home edge\./g;
const I3_PTS = ". These team totals already hold the league's home edge.", I3_NOPTS = ". These team totals do not hold the league's home edge.";
/* 1.84.39 — three more, each the owner's. Asked "Can I fix the outdated numbers and the old rule Claude is still told?" (named to him: how much totals
 *  usually miss by before a game, the likely-range rule for totals he dropped, the spread chance on deep readings), he said, Dec 25 2026: "Fix them".
 *   1 the width — SCORING MODEL's "Before tip" typical miss and its middle half at the width the cards have (the NBA, the WNBA, women's college);
 *   2 the rule  — PICKS_SYSTEM's TOTALS sentence about the range a total "clears", out;
 *   3 the check — tableCheck's winner's chance before a basketball game at the card's margin width.
 *  1 and 3 are figures the script works out: a rounded miss and its rounded middle half, a chance and, with it, whether a check step is sent at all. A
 *  request's text can't give the old ones back exactly, and a mask would let any figure through. So the three are put back in the SCRIPT, here alone:
 *  V18435(src) (V18435T: these three alone) is this build with the old three in it, each at its one place (it throws where a place isn't there once; an older copy, without any of
 *  them, comes back as it is), and THAT is held byte for byte against the older builds. What the three change, this build against V18435's, every word
 *  and every figure of it, is tests/v221_told_now_unit.js. V18435S: the rule alone, in a prompt's text. */
const T_A = "never raise a total's own confidence to reach it.", T_Z = ' An earlier total (# KEEP THE EARLIER LINES) is held to the same 85%';
const T_RULE = " A total's line also clears the range you expect the number to finish in 9 games in 10: an under above its top, an over below its bottom — a line inside it is no pick (the panel checks every total against its own likely range and moves it past).";
const V18435S = t => { const s = String(t), n = s.split(T_A + T_Z).length - 1; if (n > 1) throw new Error(`_v1790.js: the TOTALS rule ${n} times`); return s.replace(T_A + T_Z, () => T_A + T_RULE + T_Z); };
const NOW18435 = [["const sdPre = P.sd * totSpreadK(sport, 'tot', 1, false, null, true);", 'const sdPre = P.sd;'], // 1
  [': pre ? marSpreadK(sport, 1, false, who, true) : 1);', ': 1);']]; // 3
const V18435T = src => {
  const has = [...NOW18435.map(([a]) => a), T_A + T_Z].map(a => src.split(a).length - 1); if (!has.some(n => n)) return src;
  if (has.some(n => n !== 1)) throw new Error(`_v1790.js: 1.84.39's three are not each there once: ${has.join(', ')}`);
  return V18435S(NOW18435.reduce((s, [a, b]) => s.replace(a, () => b), src));
};
/* 1.84.45 — wrong facts in what Claude is told. Asked "can I fix these, and any others the check finds?" (named to him: meetings without play-offs, minutes of missed
 *  games, a 3rd game in 4 nights, 15 games of 32), the owner said, Dec 25 2026: "Fix them all". Counts worked out from Real's rows, so again no request's text can give
 *  the old ones back: each part's old counting is put back in the SCRIPT, here alone, one function a part, each place found exactly once. What each changes, this build
 *  against the same build put back, is its own test (part A: tests/v224_told_games_unit.js). V18435, the door every comparison with an older build goes through,
 *  puts the parts back first; V18435T is 1.84.39's three alone. */
const putBack = (src, list, what) => { const n = list.map(([a]) => src.split(a).length - 1); if (!n.some(k => k)) return src; if (n.some(k => k !== 1)) throw new Error(`_v1790.js: ${what}: not each there once: ${n.join(', ')}`); return list.reduce((s, [a, b]) => s.replace(a, () => b), src); };
const NOW18442A = [['every = both(x => schedAll(x, sport))', 'every = list'], [' last.splice(k, 0, x.id);', ' last.push(x.id);'], // the games of the schedule, a game Real's recent list adds at its own day
  ['±${f1(sdSaid)}${hEdge}', '±${f1(sd)}${hEdge}'], // the margin's width after three quarters
  ['const splitOf = (list, n) => { const [x, y] =', 'const splitOf = (list, n) => { return propsFirst(list).slice(0, solo ? 0 : n); const [x, y] ='], // players' splits, a turn each side
  ['${nth(nights(4))} game in 4 nights and ${nth(nights(7))} in 7', '${nth(within(4) + 1)} game in 4 nights and ${nth(within(7) + 1)} in 7'], ['!S[i].last && nAll[i] > S[i].n ?', 'false ?'], // nights by the day; the last 15 of how many
  ['mPl = (ms, id) => (inG(ms, id).length ? avg(inG(ms, id)) : 0);', 'mPl = (ms, id) => mAvg(ms, id);'], // a missed game is no game of 0 minutes: the rotation, the trend, the log
  ["(the games he played): ${mv.map(x => `${nm.get(x.id)} ${x.a ? f1(x.a) : 'in none'} (${x.b ? f1(x.b) : 'in none'})`)", '(a game he missed counts 0): ${mv.map(x => `${nm.get(x.id)} ${f1(x.a)} (${f1(x.b)})`)'],
  ['if (m >= 18 && u < 10) spk.push({ i, id, m, u, n: inG(ot, id).length });', 'if (!(m >= 18 && u < 10)) continue; const ap = ot.map(x => x.get(id)).filter(v => v != null); if (ap.length >= 3 && avg(ap) >= 20) continue; spk.push({ i, id, m, u, n: 1 });'],
  [' && !b.didNotPlay && !(HOOPS.has(sport) && !(minOf(b) > 0)))', ')'], ['b.started === 0 && !b.didNotPlay && startKnown', 'b.started === 0 && startKnown'], ["(b.didNotPlay ? 'did not play' : `min ${b.minutes ?? '?'}`)", "`min ${b.minutes ?? '?'}`"],
  ['.sort(([p], [q]) => playedAt(q) - playedAt(p))', ''], [' games, newest first: ${vals', ' games: ${vals'], // the ratings by the day
  ['away = new Set(awayNow.map(p => p.id));', 'away = new Set();'], ['for (const p of [...hurt, ...awayNow])', 'for (const p of hurt)'], // with / without: who is out tonight first
  ['kP = known.reduce((q, r) => q + r.P, 0), raw = (100 * known.reduce((q, r) => q + r.pts - r.opts, 0)) / kP,', 'raw = (100 * (s.pts - s.opts)) / s.P,'], ['${known.length < n ? `the', '${false ? `the'], ['${known.filter(r => r.home).length} home games', '${rows.filter(r => r.home).length} home games']]; // the net before and after the schedule over the same games
const V18442A = src => putBack(src, NOW18442A, 'part A');
/** (…and item 18, a commit of its own) a player's G League, pre-season and All-Star games back in his log: the block that takes them out, from its first line to its last. */
const GL_A = '    const noSea = b => {', GL_Z = '    if (whoIs) feeds.forEach(f => playerLog(f, whoIs));\n';
const V18442G = src => { const i = src.indexOf(GL_A); if (i < 0) return src; const j = src.indexOf(GL_Z, i); if (j < 0 || src.indexOf(GL_A, i + 1) >= 0) throw new Error("_v1790.js: item 18's block is not there once"); return src.slice(0, i) + src.slice(j); };
/* 1.84.45 (C) — what is read from boxes, season lines and splits. The owner, Dec 25 2026, asked "can I fix these, and any others the check finds?": "Fix them all".
 *  Figures the script counts again from Real's rows can't be taken back out of a request's text, so the old counts are put back in the SCRIPT, here alone, as
 *  V18435 does: each at its one place (it throws where a place isn't there once; an older copy, without any of them, comes back as it is). On eleven real
 *  games in ten leagues the briefing then came out byte for byte the older build's. What each changes: tests/v226_told_boxes_unit.js. V18435, the door every
 *  comparison with an older build goes through, puts the parts back first; V18435T is 1.84.39's three alone. */
const NOW18442C = [
  ["const drw = t => (+t > 0 ? `-${t}` : ''); // (1.84.45, told C: football's \"last ten\" is Real's last five; and soccer's draws, as its record has them)\n        if (!solo) parts.push(`home ${s.homeWins}-${s.homeLosses}${drw(s.homeTies)}`, `away ${s.awayWins}-${s.awayLosses}${drw(s.awayTies)}`, `last${lastOf(s.lastTenWins, s.lastTenLosses, s.lastTenTies, (+s.wins || 0) + (+s.losses || 0) + (+s.ties || 0))} ${s.lastTenWins}-${s.lastTenLosses}${drw(s.lastTenTies)", 'if (!solo) parts.push(`home ${s.homeWins}-${s.homeLosses}`, `away ${s.awayWins}-${s.awayLosses}`, `last10 ${s.lastTenWins}-${s.lastTenLosses'],
  ['${Array.isArray(r.l10) ? lastOf(...r.l10, r.w + r.l + r.t) : 10}', '10'], // 3 football's last ten is its last five; draws
  ['splitVals(j, sport, sides).map(([l, v]) => `${l} ${v', "j.averageStats.filter(q => q.value !== '-' && q.value != null).map(q => `${q.label} ${q.value"], // 8 faceoffs and power plays over the games; the shoot-out's goal
  ["const l = q.label === 'lng' && lg++ ? 'lng 2' : q.label; // (a back's second long is his longest catch)\n              if (Number.isFinite(v)) bucket[l] = (bucket[", 'if (Number.isFinite(v)) bucket[q.label] = (bucket[q.labe'],
  ["sport === 'mlb' || sport === 'ncaabb' ? pos.replace(/^B$/, '1B/2B/3B') : pos}: ` + Object.entries(st2).filter(([l]) => !nilB.has(l)).slice(0, sport === 'nfl' || sport === 'ncaaf' ? ('lng 2' in st2 ? 15 : 14) : 9).map(([l, v]) => `${l} ${posVal(by[pos], l, v, n", "pos}: ` + Object.entries(st2).slice(0, sport === 'nfl' || sport === 'ncaaf' ? 14 : 9).map(([l, v]) => `${l} ${(v / n).toFixed(1"], // 4 defense vs position: a rate from what it is a rate of
  ["(r => (r == null ? fmtV(l, a, n, clock.has(l)) : r.toFixed(2)))(rateOver(sport, l, sides[k]))}`) /* (1.84.45, told C: a percentage counted over the games, never the games' own averaged) */", 'fmtV(l, a, n, clock.has(l))}`)'], // 5 percentages, yards and shares over the games
  ["sport === 'ncaabb' && !Object.values(d.deep || {}).some(f => (f?.gameBoxScore?.teamBoxScores || []).some(t => firstNum(statMap(t.statValues).lob) > 0)) ? ['lob'] : []);", '[]);'], // 9 a column left out at 0 is a 0; a back's two longs, a pitcher's season ERA
  ["rt(map, lab, l3), rt = (map, lab, list = gs) => rateOver(sport, lab, list.map(g => [g.full, map === 'sm' ? tid : g.opp.teamId])) ?? avg(list.map(g => v1(g[map], lab) || 0));", 'avg(l3.map(g => v1(g[map], lab) || 0));'],
  ["rt('sm', '3d%'))}% (allows ${f1(rt('so', '3d%'))}%; last 3: ${f1(a3('sm', '3d%'))}%) · red zone ${f1(rt('sm', 'rz%'))}% (allows ${f1(rt", "a('sm', '3d%'))}% (allows ${f1(a('so', '3d%'))}%; last 3: ${f1(a3('sm', '3d%'))}%) · red zone ${f1(a('sm', 'rz%'))}% (allows ${f1(a"],
  ["rt('sm', 'ruavg'))} (allows ${f1(rt('so', 'ruavg'))}), per pass ${f1(rt('sm', 'pavg'))} (allows ${f1(rt", "a('sm', 'ruavg'))} (allows ${f1(a('so', 'ruavg'))}), per pass ${f1(a('sm', 'pavg'))} (allows ${f1(a"],
  [', on: appeared(b) && (firstNum(a.osnp) > 0 || !snaps) }; }).filter(r => r.tgt || r.rec || r.car || r.on);', ' }; }).filter(r => r.tgt || r.rec || r.car);'],
  ["snaps = all.some(b => firstNum(statMap(b.advancedStatValues).osnp) > 0);\n            const ", ''],
  ["              for (const b of plyBox.get(o) || []) { const id = String(pidOf(b)); if (+o[id]?.[0] > 0 || !plyG.some(z => +z[id]?.[0] > 0)) continue; const e = Q.get(id) || { id: +id || id, name: nmOf[id] || `player ${id}`, pos: psOf[id] || '', gp: 0, tgt: 0, rec: 0, yds: 0, T: 0 }; e.gp++; e.T += tg; Q.set(id, e); } // (1.84.45, told C: a game he played without a target)\n", ''],
  ["Box = new Map(useT ? [] : Object.entries(d.extra?.pbp || {}).filter(([, sm]) => sm?.x && (sm.a === tid || sm.h === tid)).map(([id, sm]) => [sm.x[sm.a === tid ? 'a' : 'h']?.ply, (d.deep?.[id]?.playerBoxScores || []).filter(b => b.teamId === tid && appeared(b))]));\n          const ply", ''],
  ['(!c && snaps && !(firstNum(statMap(b.advancedStatValues).osnp) > 0))', '!c'],
  ["snaps = rows.some(b => firstNum(statMap(b.advancedStatValues).osnp) > 0), car = new Map(); let tot = 0; for (const b of rows) { // (1.84.45, told C: a game he played with no carry is one of his)\n           ", 'car = new Map(); let tot = 0; for (const b of rows) {'], // 5 percentages, yards and shares over the games
  ["`\\n# KEY PLAYERS — LAST GAMES (newest first; date opp result | stats) + season ${HOOPS.has(sport) ? 'averages' : perG ? 'totals (/g: a game)' : 'totals and rates'} with league rank`);", "'\\n# KEY PLAYERS — LAST GAMES (newest first; date opp result | stats) + season averages with league rank');"],
  ["filter(s => HOOPS.has(sport) || !(/^(NaN|-|undefined)$/.test(String(s.value)) || (sport === 'ncaabb' && NO_BB.test(String(s.displayLabel || ''))))).map(s => `${gLab(s)", 'map(s => `${s.label'],
  ["// (1.84.45, told C) a position whose own line was left out as a shorter copy (a tackler's, beside the one back who also caught a ball) is named with the line that holds it\n    const top = list.slice(0, 8), named = new Set(top.flatMap(e => [...e.pos])), more = new Map();\n    for (const e of [...sigs.values()].sort((a, b) => b.n - a.n)) for (const p of e.pos) if (!named.has(p)) { const f = top.find(f => f !== e && f.labs.length >= e.labs.length && within(e.labs, f.labs)); if (f) { named.add(p); more.set(f, [...(more.get(f) || []), p]); } }\n    return top.map(e => ({ labs: e.labs.map(l => l.toUpperCase()), pos: [...[...e.pos].slice(0, 6), ...(more.get(e) || [])]", 'return list.slice(0, 8).map(e => ({ labs: e.labs.map(l => l.toUpperCase()), pos: [...e.pos].slice(0, 6)'], // 6 season totals under their name; LB and DL
  ["(toMin(q('toi')) || NaN) * (firstNum(q('g')) || NaN)); // (1.84.45, told C: Real's season line gives his shots in all, his games and his ice time A GAME — divided by one game's minutes every rate came out past the sane bound and was thrown away", "toMin(q('toi')) || NaN); // (Real's season line, unconfirmed for hockey: used only when it reads as a sane rate"], // 7 the season's shot rate
  ["rt('sm', 'fo%'))}% · power plays ${f1(a('sm', 'ppo'))} a game at ${f1(rt('sm', 'pp%'))}%, short-handed ${f1(a('so', 'ppo'))} times a game, killing ${f1(100 - rt", "a('sm', 'fo%'))}% · power plays ${f1(a('sm', 'ppo'))} a game at ${f1(a('sm', 'pp%'))}%, short-handed ${f1(a('so', 'ppo'))} times a game, killing ${f1(100 - a"],
  [' - soGoal(g.full, g.us, g.them))), sf)} for, ${pct(avg(gs.map(g => g.them - soGoal(g.full, g.them, g.us)', ')), sf)} for, ${pct(avg(gs.map(g => g.them'],
  [' - soGoal(full, r.us, r.them); s.ga += r.them - soGoal(full, r.them, r.us); n++;', '; s.ga += r.them; n++;'], // 8 faceoffs and power plays over the games; the shoot-out's goal
  ["mins = minsOf(b, m), role = pRole(b), cc = firstNum(m.cc) ?? (role === 'G' ? null : 0); if (cc == null || !(mins > 0)) continue;", 'cc = firstNum(m.cc), mins = minsOf(b, m), role = pRole(b); if (cc == null || !(mins > 0)) continue;'],
  [" ?? (l === 'cc' && ccOn ? 0 : null)", ''],
  ["const maps = games.map(b => statMap(b.statValues)), TRY = { reavg: 'rec', ruavg: 'car', pavg: 'c/att', rtg: 'c/att', eff: 'c/att', avg: 'punt' };\n        for (const b of games) { let lg = 0; for (const q of b.statValues || []) {\n          if (/%|rating|value|\\+\\/-/i.test(q.label) || /:/.test(String(q.value))) continue;\n          const v = parseStat(q.value); if (!v || q.label === 'era' || q.label === 'pip') continue; // (1.84.45, told C: a pitcher's ERA on a game's row is his season's as it stood)\n          if (q.label === 'lng' && lg++) continue; // (a back's second long is his longest catch, another number)\n          if (q.label === 'p-st') { (att[q.label] ||= []).push(v[0]); continue; } // (pitches and strikes: the pitches)\n          if (!val[q.label]) order.push(q.label);\n          (val[q.label] ||= []).push(v[0]); if (v.length === 2) (att[q.label] ||= []).push(v[1]);\n        } }\n        // (1.84.45, told C) a rate: its low and high over the games he had a try in, its average from what it is a rate of; a column Real leaves out at 0: 0\n        const rate = {}; for (const [l, t] of Object.entries(TRY)) if (val[l]) { const on = maps.filter(m => l in m && (t === 'c/att' ? (parseStat(m[t]) || [])[1] : firstNum(m[t])) > 0).map(m => firstNum(m[l])).filter(v => v != null); if (on.length && (rate[l] = rowsRate(l, maps)) != null) val[l] = on; }\n        if (val.ip) rate.ip = maps.reduce((a, m) => a + (outsOf(m.ip) || 0), 0) / 3 / val.ip.length; // (5.2 is five and two thirds)\n        for (const l of NIL_COLS[sport] || []) if (val[l]) while (val[l].length < games.length) val[l].push(0);", "for (const b of games) for (const q of b.statValues || []) {\n          if (/%|rating|value|\\+\\/-/i.test(q.label) || /:/.test(String(q.value))) continue;\n          const v = parseStat(q.value); if (!v) continue;\n          if (!val[q.label]) order.push(q.label);\n          (val[q.label] ||= []).push(v[0]); if (v.length === 2) (att[q.label] ||= []).push(v[1]);\n        }"],
  ['(rate[l] ?? avgOf(val[l])', 'avgOf(val[l]'], // 9 a column left out at 0 is a 0; a back's two longs, a pitcher's season ERA
  ["(nil0.size ? t.statValues.filter(q => !nil0.has(q.label)) : t.statValues).map(q => (/%$/.test(q.label) && q.displayValue === '0/0' ? { ...q, value: '0/0' } : q)))}`);", 'nil0.size ? t.statValues.filter(q => !nil0.has(q.label)) : t.statValues)}`);'],
  [".filter(q => !((sport === 'ncaaf' && q.label === 'orz%' && !(+q.value > 0)) || (sport === 'ncaam' && q.label === 'pf' && +q.value < 5))).map(q => (sport === 'ncaaf' && /^o[34]d%$/.test(q.label) && +q.value > 100 ? { ...q, value: (+q.value / 100).toFixed(1) } : q))));", '));'], // 5 percentages, yards and shares over the games
  [" && !(sport === 'tennis' && x.homeTeamScore == null && x.awayTeamScore == null)).sort((a, b) => new Date(b.dateTime) - new Date(a.dateTime)).slice(0, solo ? 10 : 12);", ').sort((a, b) => new Date(b.dateTime) - new Date(a.dateTime)).slice(0, solo ? 10 : 12);'],
  [" && !(sport === 'tennis' && b.homeTeamScore == null && b.awayTeamScore == null)).slice(0, 10).map(b => (sport === 'golf' ? { ...b, gameResultLabel: '' } : b));", ').slice(0, 10);'], // tennis: a match never played
  [" && !(sport === 'ufc' && q.label === 'TD Acc')", ''],
  ['ns ${f2(x.r.tda)} a 15 min', "n tries ${f2(x.r.tda)} a 15 min${x.r.tdacc != null ? `, ${P0(x.r.tdacc)} landed` : ''}"],
  ['x => x.r.tda;', '(x, y) => { if (x.r.tda == null) return null; const a = x.r.tdacc, b = ok(y) && y.r.tddef != null ? 1 - y.r.tddef : null, m = a != null && b != null ? (a + b) / 2 : a ?? b; return m == null ? null : x.r.tda * m; };'],
  ['ns at his own', "n tries met with the other's defence"], // UFC: takedowns are landed
  ["noShots = list => sport === 'golf' && (list || []).some(q => q && q.label === 'gir%' && String(q.value) === 'NaN'), sv = list => { const no = noShots(list); return (list || []).filter(s => s && s.value !== null && s.value !== undefined && s.value !== '' && !(no && /%$|^(davg|fopm|maxd|sg)/.test(s.label))).map(s => `${s.label} ${s.value}`).join(', '); };", "sv = list => (list || []).filter(s => s && s.value !== null && s.value !== undefined && s.value !== '').map(s => `${s.label} ${s.value}`).join(', ');"]]; // golf: no shots kept
const V18442C = src => putBack(src, NOW18442C, 'part C');
/* 1.84.55 — college basketball's margin before a game that knows who each side has played (HOOPS_TIER). The owner's yes, Dec 25 2026: its numbers in what Claude reads and,
 *  women's points now holding the home edge, the words men's college has for it. Numbers of the model's own again: the levels are taken out of the SCRIPT, here alone, and
 *  THAT is held against the older builds (an older copy, without them, comes back as it is). What they change, every request of ten sports: tests/v231_tier_unit.js. */
const noTier = src => { const n = src.split('\n  const HOOPS_TIER = {').length - 1; if (n > 1) throw new Error(`_v1790.js: HOOPS_TIER ${n} times`); return src.replace(/\n  const HOOPS_TIER = \{.*\};\n/, '\n  const HOOPS_TIER = {};\n'); };
/* The words approved on Dec 28 2026 ("Should I ship wording changes 1 to 6?": yes): what has run high or low only past chance, one place to start the score, the averages and
 *  widths of one game the same, three sentences that said it wrong, the model's praise of itself, "better on neutral terms". VWORDS(src) is this build with the old six in
 *  it: VWORDSS the three sentences of READING_SYSTEM (in a prompt's text or in the script), NOWVW the briefing's and the stat page's, and the track record's three functions
 *  as main had them (1.84.63, e5f88f3). An older copy, without any of them, comes back as it is. What the six change: tests/v250_told_words_unit.js. */
const WS = [["in basketball and soccer it's a cross-check on the SCORING MODEL (how each side scores against opponents like tonight's); in every other sport, or with no SCORING MODEL in the briefing, start", "in basketball it's a cross-check on the SCORING MODEL (how each side scores against opponents like tonight's); in every other sport start"], // 2
  ['For the total in basketball and soccer, the SCORING MODEL comes first', 'For the total in basketball, the SCORING MODEL comes first'],
  ["checked on Real's games (before the tip its total is about as good as the season's plain averages; in-game it beats", "backtested on Real's games (before tip it's as accurate as the best pre-game numbers; in-game it beats"]]; // 5
const NOWVW = [["(${d.model && !d.model.quiet ? 'a cross-check: projected_points start from SCORING MODEL' : 'start projected_points here, then adjust'})", '(start projected_points here, then adjust)'], // 2
  ['const TYPICAL = TYPICAL_TOTAL[sport];', 'const TYPICAL = { nba: 228, wnba: 165, ncaam: 145, ncaaw: 135, nfl: 44, ncaaf: 53, nhl: 6, mlb: 8.8, ncaabb: 11, soccer: 2.7 }[sport];'], // 3
  ["const SPREAD = HOOPS.has(sport) ? f1(learnedSd(sport, 'tot', 1) * totSpreadK(sport, 'tot', 1, false, null, true)) : {", 'const SPREAD = { nba: 18, wnba: 16, ncaam: 18, ncaaw: 18,'],
  ['${moreW(avg(bw.map(r => r.st)) - avg(cl.map(r => r.st)))} each in a blowout; the bench plays ${moreW(avg(bw.map(r => r.bench)) - avg(cl.map(r => r.bench)))} minutes`', '${f1(avg(cl.map(r => r.st)) - avg(bw.map(r => r.st)))} fewer each in a blowout; the bench plays ${f1(avg(bw.map(r => r.bench)) - avg(cl.map(r => r.bench)))} more minutes`'], // 4
  ['L.push(`${((a, b) => (a === b ? a : `between ${a} and ${b}`))(sxInV(F, F.band.lo), sxInV(F, F.band.hi))} in ${F.band.h}', 'L.push(`between ${sxInV(F, F.band.lo)} and ${sxInV(F, F.band.hi)} in ${F.band.h}'],
  ["${F.opp.tot ? `have ${F.opp.allow ? 'allowed ' : ''}${F.opp.v} this season` : `${F.opp.allow ? 'allow' : 'make'} ${F.opp.v}`}: ${F.opp.w} on Real`", "${F.opp.allow ? 'allow' : 'make'} ${F.opp.v}: ${F.opp.w} on Real`"],
  ["Never project the rest of a game from tonight's pace alone.`);", 'Never project the rest of a game from tonight\'s pace alone. (Backtested on ~120 recent NBA and college games from Real: before tip it missed by 11–18 points on average, as good as the best pre-game numbers; at halftime it missed by 8–13 where "on pace for" missed by 12–18.)`);'], // 5
  ['if (a.length >= 5 && b.length >= 5) { const ma', 'if (a.length >= 2 && b.length >= 2) { const ma'], // 6
  [' (${b.length}g)`); break; }', ' (${b.length}g) → ${tk(ma >= mb ? A : H)} about ${f1(Math.abs(ma - mb))} better on neutral terms`); break; }']];
const fnAt = (src, name) => { const a = `\n  function ${name}(`, i = src.indexOf(a), j = src.indexOf('\n  }\n', i); if (i < 0 || j < 0 || src.indexOf(a, i + 1) >= 0) throw new Error(`_v1790.js: ${name} is not there once`); return [i, j + 5]; };
const VWORDSS = t => WS.reduce((s, [a, b]) => (String(s).split(a).length === 2 ? s.replace(a, () => b) : s), String(t));
let was463 = null;
/** (1.86.2) The insight's line about an opponent names the side its number is of (the owner, Dec 29 2026, asked "Can I make the five extra reads of Real and the insight fix?": "Do all six"). */
const OPK = ["L.push(`${F.opp.k || F.oppK || 'the opponent'} ${F.opp.tot", "L.push(`${F.oppK || 'the opponent'} ${F.opp.tot"];
const VWORDS = src => {
  src = src.split(OPK[0]).join(OPK[1]);
  const has = [...WS, ...NOWVW].map(([a]) => src.split(a).length - 1).concat(src.split('\n  function biasLines(').length - 1); if (!has.some(n => n)) return src;
  if (has.some(n => n !== 1)) throw new Error(`_v1790.js: the six wordings are not each there once: ${has.join(', ')}`);
  was463 ||= require('./_git').gitShow('e5f88f3'); if (!was463) throw new Error('_v1790.js: e5f88f3 (1.84.63 on main) is not in this checkout: git fetch --unshallow');
  let s = VWORDSS(putBack(src, NOWVW, 'the six wordings'));
  for (const f of ['projLines', 'tableLines', 'learnBlock']) { const [i, j] = fnAt(s, f), [p, q] = fnAt(was463, f); s = s.slice(0, i) + was463.slice(p, q) + s.slice(j); }
  return s;
};
const V18435 = src => V18435T([VWORDS, require('./_lead').noLead /* (1.84.59: an NBA game in play, tests/v234_lead_payload_unit.js) */, require('./_oti').noOti /* (the NBA's overtime counted once: tests/lab_ot_once_unit.js) */, noTier, V18442A, V18442G, V18442B, V18442C].reduce((s, f) => f(s), src)); // (each part below or above: a const read when it is called)
/** The system prompt's put-back (item 4). */
const V1790S = t => String(t).split(G_NEW).join(G_OLD);
/** (the review's fix round, B-2) The review is handed the reading's JSON whole, the picks' own stamp in it: BETS_V, 9 since "4th Qtr" is the
 *  quarter's own bet. The digit put back, that stamp alone and only from 9 to 8 (escaped or not: a request's text, or a user content). */
const BETS_RE = /(\\*"betsV\\*":)(?:9|10)(?=[,}])/g; // (1.84.0: 10 — "1P Total", "2nd Half Total (excl. OT)" are their part's own bet)
/** The user content's put-back (items 1–3); sport: the request's league, for item 2's clause (null: 1.70.12's NBA / WNBA / women's college
 *  clause — say the league wherever a men's college request can lack its model). */
const V1790U = (t, sport = null) => String(t).replace(BETS_RE, '$18').replace(I1_RE, '').replace(I3_RE, '').split(HR2_NEW).join(HR_OLD(sport));
/** Both, for a whole request's JSON text. */
const V1790 = (t, sport = null) => V1790U(V1790S(t), sport);
/** How many times each item stands in a text: { i1, i2, i3pts, i3no, i4 }. */
const items13 = t => { const s = String(t); return { i1: (s.match(I1_RE) || []).length, i2: s.split(HR2_NEW).length - 1, i3pts: s.split(I3_PTS).length - 1, i3no: s.split(I3_NOPTS).length - 1, i4: s.split(G_NEW).length - 1 }; };
/* ---------- THE NUMBER MASK ----------------------------------------------------------------------------------------------------------------
 * [name, regex]. A regex is tried on each LINE of the user
 * content (never the system prompt, the schema or a setting); ONLY the digits inside its capture groups may differ — every other character
 * of the line, the signs, the words and the numbers outside the groups included, stays byte for byte. A line no regex matches is compared
 * whole. To list a line another part of 1.79.0 moves: add an entry, its groups around the moved numbers alone, with the part and the reason. */
const NUM = String.raw`\d+(?:\.\d+)?`;
const IN_REVIEW = /"ref":"[A-Z]/; // (the review alone hands the picks with their refs: withRefs)
const SOC_J = /(?=.*"projected_points":\{"away":\d(?:\.\d+)?,"home":\d(?:\.\d+)?\})(?=.*"period":"H1")/; // (a soccer reading's JSON: goals, in two halves)
const FB_J = /"projected_points":\{"away":[1-5]\d(?:\.\d+)?,"home":[1-5]\d(?:\.\d+)?\}/, FB_R = new RegExp(`(?=.*"ref":"[A-Z])(?=.*${FB_J.source})`); // (a football reading's JSON by its score; the review's of it)
const MASK = [
  // the earlier picks' chance now — run()'s `held` ("… — 70% pre-game → ~63% now (74 so far, needs 82 more with ~21 min left (expected
  // ~88.7 more))"), `moved` / `recheck` ("… — 70% when made → ~63% now (…)"): the chance and the rest the tracker expects (parts M1–M3, XS).
  // The pick's line, what it was read at and what the side or player has so far are not in a group.
  ['held: the chance now', new RegExp(`% (?:pre-game|when made|when it was \\d+-\\d+) → ~(\\d+)% now `, 'g')],
  ['held: the rest expected', new RegExp(`% (?:pre-game|when made|when it was \\d+-\\d+) → .*?\\(expected ~(${NUM})( more to ~${NUM})?`, 'g')],
  // SCORING MODEL in play, basketball — brief(), "Right now (55% of regulation played, AWY 70-66 HOM): projected final …": the projected
  // final from here, its total, its overtime points, its typical miss and middle half (part M2); never the share played or the score
  ['SCORING MODEL now (basketball)', new RegExp(`^Right now \\([^)]*\\): projected final [^ ]+ (${NUM}) – [^ ]+ (${NUM}), total (${NUM})(?: \\(\\+(${NUM}) for the chance of overtime → (${NUM})\\))? · typical miss ±(${NUM}) → middle half (${NUM}–${NUM})$`, 'g')],
  // …its "how:" line: "tonight's pace gets 38% weight" (part M2); the share still to come, the games on file and the points a minute are not
  ['SCORING MODEL how: the pace\'s weight', /^ {2}how: the score so far, plus the rest of the game mostly at the pre-game rate — tonight's pace gets (\d+)% weight, /g],
  // the one-sided-game line's "from here" (blowChance, in play): its chances and the margin it is heading for (parts M2, XS); never the
  // margin now
  ['one-sided game from here', new RegExp(`^ {2}from here: (${NUM})% \\([^ ]+ (${NUM})%, [^ ]+ (${NUM})%\\) — the margin now [^,]+, heading for [^ ]+ [+](${NUM}) .*\\(±(${NUM})\\)$`, 'g')],
  // (1.84.0 (b): the same line with a lead of 15 counted, its spread run down to nothing at the mark and, in the NBA and the WNBA, 1.4 times as wide — its
  // chances and its ± move, blowFrom —, and the one other
  // line that quotes that chance: MINUTES BY GAME SCRIPT's "→ about 32.9 tonight at the SCORING MODEL's from-here 21% one-sided-game chance" —
  // the chance, and the minutes worked out with it, in a reading made in play; its split by margin never moves)
  ['minutes at the from-here chance', new RegExp(`→ about (${NUM}) tonight at the SCORING MODEL's from-here (${NUM})% one-sided-game chance`, 'g')],
  // SCORING MODEL in play, soccer — "Right now (60' played, AWY 1-0 HOM): expected from here AWY +0.52, HOM +0.61 (1.13 more goals) →
  // projected final …": everything after the score (part M2)
  ['SCORING MODEL now (soccer)', new RegExp(`^Right now \\(\\d+' played, [^)]*\\): expected from here (.*)$`, 'g')],
  // (soccer's own clock — SOC_RT, GOAL_STATE by the minutes left, the spread in play: the same model's "how:" line — the share of a match's
  // goals still to come, the two sides' factors for the score, the factors for the chances so far — and, in a reading made in play, the
  // winner's chance as blended with that model)
  ['SCORING MODEL how (soccer): the share left and the score', new RegExp(`^ {2}how: the pre-match rates for what's left \\((\\d+)% of a match's goals are still to come at this point — later minutes carry more\\) × game state \\((?:[^ ]+ ×(${NUM})(?:, [^ ]+ ×(${NUM}))?)?`, 'g')],
  ['SCORING MODEL how (soccer): the chances so far', new RegExp(`(?:→ | by now \\(no xG in the box: )×(${NUM}) / ×(${NUM})`, 'g')],
  ['the reading\'s JSON: the winner\'s chance (soccer in play)', /"win_probability":(\d+),"projected_score"/g, SOC_J],
  ['the panel\'s own who-wins pick: its margin and chances (soccer in play)', /"projection":-?(\d+(?:\.\d+)?),"alt_pick":"[^"]*","alt_confidence":(\d+),"reason":"The reading's winner/g, /"market":"Match Result"/],
  ['the panel\'s own who-wins pick: the reading\'s chance in its reason (soccer in play)', /The reading's winner(?:: [^"]{1,40} to win|, a draw,) is (?:unlikely|a coin flip) \((\d+)%\) — the panel gives it room/g, /"market":"Match Result"/],
  ['the reading\'s JSON: a yes / no read\'s chance (blended with the same model)', new RegExp(`"ref":"M\\d+","market":"[^"]*","team":"[^"]*","probability":(${NUM})(?:,"basis":"[^"]*","held_from":(${NUM}))?`, 'g'), SOC_J],
  // (the merge: AP's MASK_NEXT, applied — parts M2 and XS move these, in a reading made in play only: a pre-game request's numbers may not
  // move at all, see `one`)
  // the picks step's "projected_points blend the reading (110-114) with the script's own scoring model (111.9-106.5, total 219.4) — …"
  ['picks: the blend sentence\'s model', new RegExp(`^projected_points blend the reading \\([^)]*\\) with the script's own scoring model \\((${NUM})-(${NUM}), total (${NUM})\\)`, 'g')],
  // the reading as the picks step, the check step and the review are handed it (its JSON): the blended score, the model's half, and the parts
  // of the game not over when it was read, fitted to that score (the parts already played are not in a group)
  ['the reading\'s JSON: projected_points', new RegExp(`"projected_points":\\{"away":(${NUM}),"home":(${NUM})\\}`, 'g')],
  ['the reading\'s JSON: projected_score', /"projected_score":"[^"]*? (\d+) - [^"]*? (\d+)"/g],
  ['the reading\'s JSON: the parts to come', new RegExp(`\\{"period":"(?:Q3|Q4|H2)","away":(${NUM}),"home":(${NUM})\\}`, 'g')],
  ['the review\'s JSON: model_points', new RegExp(`"model_points":\\{"away":(${NUM}),"home":(${NUM}),"total":(${NUM})`, 'g')],
  // …and, in the review of a reading made in play, what the script's own checks put on its picks by that score: a confidence held or cut to the
  // price now (carryEarlier, priceCheck; only a line whose picks carry a ref — the review's own JSON), the line a safer total is aimed at (fillAlts, rangeCheck), the likely range it is judged against
  ['the review\'s JSON: a pick\'s confidence', /"confidence":(\d+)[,}]/g, IN_REVIEW],
  ['the review\'s JSON: a safer total\'s line', new RegExp(`"alt_pick":"(?:Over|Under) (${NUM})"`, 'g'), IN_REVIEW],
  // (1.84.24, the owner, Dec 25 2026, "Yes to all eight", the first: "Drop 'past its likely range', keep 85 %": the safer line the script gives a total is
  // the first at 85%, inside its range or not, so it stands nearer and its chance is that line's)
  ['the review\'s JSON: a safer total\'s chance', new RegExp(`"alt_pick":"(?:Over|Under) ${NUM}","alt_confidence":(\\d+)`, 'g'), IN_REVIEW],
  ['the review\'s JSON: a total\'s likely range', new RegExp(`"(?:in|alt)_range":\\[(${NUM}),(${NUM})\\]`, 'g'), IN_REVIEW],
  // (football's own clock — GRID_CLK, GRID_ST, the drives' spread —: in play the same numbers of a football reading's review, and the chance of
  // an overtime the reading gave, held to the panel's own as every yes / no read is)
  ['the reading\'s JSON: a yes / no read\'s chance (football in play)', new RegExp(`"ref":"M\\d+","market":"[^"]*","team":"[^"]*","probability":(${NUM})(?:,"basis":"[^"]*","held_from":(${NUM}))?`, 'g'), FB_J],
  ['the review\'s JSON: a safer line and its chance (football in play)', new RegExp(`"alt_pick":"[^"]*?(${NUM})","alt_confidence":(\\d+)`, 'g'), FB_R],
  ['check: the score as fixed (football in play)', new RegExp(`^projected_points are fixed at [^ ]+ (${NUM}) - [^ ]+ (${NUM})\\. `, 'g')],
  // the check step's own lines about the blended score
  ['check: the score as fixed', new RegExp(`^projected_points are fixed at [^ ]+ (${NUM}) - [^ ]+ (${NUM}) `, 'g')],
  ['check: the parts against the score', new RegExp(`^- period_points \\([^)]*\\) add up to [^ ]+ (${NUM}) - [^ ]+ (${NUM}), projected_points say [^ ]+ (${NUM}) - [^ ]+ (${NUM})`, 'g')],
];
const digits = t => t.replace(/\d+(?:\.\d+)?/g, '#');
/** One line with the digits of the listed places masked → { t, by: [the entries that matched] }. */
const maskLine = (l, list = MASK) => {
  if (FB_R.test(l)) l = l.replace(/,"alt_range":\[[\d.]+,[\d.]+\]/g, ''); // (football in play: a safer total past its range has no range beside it to say so)
  const cut = [], by = [];
  for (const [nm, re, when] of list) { if (when && !when.test(l)) continue; let hit = false; for (const m of l.matchAll(new RegExp(re.source, 'dg'))) { hit = true; for (const p of m.indices.slice(1)) if (p) cut.push(p); } if (hit) by.push(nm); }
  if (!cut.length) return { t: l, by };
  let out = '', i = 0;
  for (const [a, b] of cut.sort((p, q) => p[0] - q[0] || q[1] - p[1])) { if (a < i) continue; out += l.slice(i, a) + digits(l.slice(a, b)); i = b; }
  return { t: out + l.slice(i), by };
};
/** (1.84.24) A total's own safer line at 85%+ is kept where 1.58.3 put one past the likely range in its place, stamped with the range it was made past:
 *  the safer line's stamps (alt_range, alt_in_range) go from the review's picks — left out of both before they are compared, and never one more here than there. */
const AR_RE = /,"alt_(?:in_)?range":\[[^\]]*\]/g, SA_RE = /("in_range":\[[^\]]*\]),"alt_pick":"(?:Over|Under) [\d.]+","alt_confidence":(?:8[5-9]|9\d)(?:\.\d+)?/g; // (…and a total at 85% inside its range is its own line now: the one past the range beside it is no longer made)
const noAR = l => (IN_REVIEW.test(l) ? l.replace(AR_RE, '').replace(SA_RE, '$1') : l), nAR = t => (String(t).match(AR_RE) || []).length + (String(t).match(SA_RE) || []).length;
/** Two user contents: byte for byte but for the listed numbers → { ok, masked: {name: n}, differed: {name: n}, … }. */
const sameText = (u, v, list = MASK) => {
  const R = { ok: true, masked: {}, differed: {}, lines: 0, moved: 0 };
  if (u === v && !u.split('\n').some(l => maskLine(l, list).by.length)) return R;
  const a = u.split('\n'), b = v.split('\n');
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] != null && b[i] != null && nAR(a[i]) > nAR(b[i])) return { ...R, ok: false, why: 'a stamp more', here: a[i].slice(0, 200), there: b[i].slice(0, 200) };
    if (a[i] != null) a[i] = noAR(a[i]); if (b[i] != null) b[i] = noAR(b[i]);
    if (a[i] == null || b[i] == null) return { ...R, ok: false, why: 'a line more or less', here: String(a[i]).slice(0, 200), there: String(b[i]).slice(0, 200) };
    const p = maskLine(a[i], list), q = maskLine(b[i], list);
    if (p.t !== q.t || p.by.join('|') !== q.by.join('|')) { let j = 0; while (j < p.t.length && p.t[j] === q.t[j]) j++; return { ...R, ok: false, why: p.by.length ? `the words, or a number not listed, of a masked line (${p.by.join(', ')})` : 'a line not listed', here: a[i].slice(Math.max(0, j - 80), j + 160), there: b[i].slice(Math.max(0, j - 80), j + 160) }; }
    if (!p.by.length) continue;
    R.lines++; if (a[i] !== b[i]) R.moved++;
    for (const nm of p.by) { R.masked[nm] = (R.masked[nm] || 0) + 1; if (a[i] !== b[i]) R.differed[nm] = (R.differed[nm] || 0) + 1; }
  }
  return R;
};

const LIVE_RE = /^# LIVE NOW — /m; // (a reading made in play, by its briefing)
/** Two requests' JSON texts, every wording put back: the same byte for byte — or, for a request that belongs to a reading made in play (live),
 *  the same but for the mask's numbers in its user content; the system prompt, the schema and every setting byte for byte either way. */
const eq13 = (x, y, live) => {
  if (x === y) return true; if (!live) return false;
  let X, Y; try { X = JSON.parse(x); Y = JSON.parse(y); } catch { return false; }
  const u = b => { const m = b.messages && b.messages[0]; return typeof m?.content === 'string' ? m.content : JSON.stringify(b.messages); }, rest = b => JSON.stringify({ ...b, messages: (b.messages || []).map((m, i) => (i === 0 ? { ...m, content: '<user>' } : m)) });
  return rest(X) === rest(Y) && sameText(u(X), u(Y)).ok;
};
/** Is this request (its kind, 1.70.12-or-older's JSON text) of a reading made in play? Asked in the order they were sent: from the first in-play
 *  reading on, its check, its picks and its review with it. → a function to call once a request. */
const liveGate = () => { let live = false; return (k, y) => { if (k === 'reading' && /(?:^|\\n|")# LIVE NOW — /.test(y)) live = true; return live; }; };
/* 1.84.45 (B) — what is counted from the play-by-play, each count put right. The owner, Dec 25 2026, asked "You already told me to fix wrong stats. I'm still
 *  asking because this changes what Claude reads for your picks: can I fix these, and any others the check finds?": "Fix them all". Figures the script
 *  counts again from Real's rows can't be taken back out of a request's text, so the old counts are put back in the SCRIPT, here alone, as V18435 does:
 *  each at its one place (it throws where a place isn't there once; an older copy, without any of them, comes back as it is).
 *   1 a two with its free throw is a two, a long two is a two (threeOf) · points from the line with the and-1's free throw;
 *   2 every yard gained (gridYd: a touchdown's, a lost fumble's, a college sack's), no run among the catches · 3 a fight's five minutes to each side;
 *   4 soccer: a goal VAR took off, "Penalty awarded", the 1st half's added time, extra time's shots, a 0-0, a record from the whole season;
 *   5 a kept summary of the old count (PBP_V) in no reading. What they change, word by word: tests/v225_told_plays_unit.js. */
const NOW18442B = [["P = sport === 'soccer' ? socStood((j && j.plays) || [], g) : (j && j.plays) || [];", 'P = (j && j.plays) || [];'], // 4
  ['if (tri) { x.tpm[k]++; x.tpa[k]++; }', 'if (pts === 3) { x.tpm[k]++; x.tpa[k]++; }'], ['if (tri) x.tpa[k]++;', 'if (+p.distance >= 22) x.tpa[k]++;'], // 1
  ['if (tri) { c[2]++;', 'if (pts === 3 || (!made && +p.distance >= 22)) { c[2]++;'], ['? 0 : tri ? 4 : 2;', '? 0 : pts === 3 || +p.distance >= 22 ? 4 : 2;'],
  ['(Array.isArray(x.pts) ? Math.max(0, (+x.pts[k] || 0) - 2 * (+x.fgm?.[k] || 0) - (+x.tpm?.[k] || 0)) : +x.ftp?.[k] || 0)', '(+x.ftp?.[k] || 0)'],
  ['if (foot) { const y = gridYd(p, sport), o = y && sideOf({ teamId: y[0] }); if (o) S[o][y[1]][k] += y[2]; }', // 2
    "if (foot && Number.isFinite(+p.distance)) { if (t === 'Rush') S[s].ryd[k] += +p.distance; else if (t === 'PassCompleted') S[s].pyd[k] += +p.distance; }"],
  ["Number.isFinite(+ai.yac) && isPass && (t === 'PassCompleted'", "Number.isFinite(+ai.yac) && (t === 'PassCompleted'"],
  ["if (t === 'Fight') for (const Y of [x.a, x.h])", 'if (false) for (const Y of [x.a, x.h])'], ["(sport === 'nhl' ? fightMend : x => x)(cacheGet(`pbp2:${sport}:${id}`))", 'cacheGet(`pbp2:${sport}:${id}`)'], // 3
  ['per = +p.period || 1, mi = Math.max(0, Math.min(per === 1 ? 44.99 : 89,', 'per = 1, mi = Math.max(0, Math.min(89,'], // 4
  ['(/penalt/i.test(type) && !/award/i.test(type))', '/penalt/i.test(type)'],
  ["filter(g => sg0(g) || (g.us + g.them === 0 && boxReal(g.full?.gameBoxScore?.teamBoxScores)))", 'filter(g => sg0(g))'],
  ['whole = sch.length >= gs.length;', 'whole = false;'],
  ['const PBP_V = { soccer: 2, nhl: 1, nfl: 2, ncaaf: 2, nba: 1, wnba: 1, ncaam: 1, ncaaw: 1 };', 'const PBP_V = { soccer: 1, nhl: 1, nfl: 1, ncaaf: 1 };'], // 5
  ["if (c && (!old || thinHold(c))) { if (!old || sport === 'nhl') pbp[id] = c; }", 'if (c && (!old || thinHold(c))) { pbp[id] = c; }'],
  ["{ if (stale[id]) { if (sport === 'nhl') pbp[id] = stale[id]; if (gotP[i]) { cachePut(", '{ if (stale[id]) { pbp[id] = stale[id]; if (gotP[i]) { cachePut('],
  ["if (v && v.st && (sport !== 'soccer' || pbpV(v) >= PBP_V.soccer))", 'if (v && v.st)'], ['if (test(v) && pbpV(v) >= pv)', 'if (test(v))']];
const V18442B = src => {
  const has = NOW18442B.map(([a]) => src.split(a).length - 1); if (!has.some(n => n)) return src;
  if (has.some(n => n !== 1)) throw new Error(`_v1790.js: the play-by-play's counts are not each there once: ${has.join(', ')}`);
  return NOW18442B.reduce((s, [a, b]) => s.replace(a, () => b), src);
};
module.exports = { VWORDS, VWORDSS, noTier, V18435, V18435T, V18442A, V18442G, V18442B, V18442C, V18435S, T_RULE, BETS_RE, NUM, MASK, digits, maskLine, sameText, LIVE_RE, eq13, liveGate, V1790, V1790S, V1790U, items13, G_NEW, G_OLD, HR2_NEW, HR_PTS, HR_NOPTS, I1_RE, I3_PTS, I3_NOPTS };
