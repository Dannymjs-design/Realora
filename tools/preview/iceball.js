// (1.88.0) A season of made-up hockey and baseball in which Real's box, Real's plays and — college baseball — the second play-by-play tell ONE played-out game: every man, play and number here is made up, nothing is anybody's.
// season(sport, T0, n) plays it; answer(W, path) is Real for its club, its men and its games; espn(W) the college games' other telling; tell(game, who, what, from, to) counts it again (moments: the inning or period × 10000 + 0 | 5000, or the seconds gone).
'use strict';
const ODDS = 'NEVER-READ-THIS-LINE';
const rng = s => { let x = (s * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const sv = L => L.map(([label, value]) => ({ label, displayLabel: label, value })), day = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const FN = ['Cole', 'Mason', 'Tyler', 'Drew', 'Nico', 'Evan', 'Luis', 'Owen', 'Jalen', 'Kurt', 'Rafe', 'Seth', 'Theo', 'Ivan', 'Beau', 'Gage', 'Hugo', 'Milo'], LN = ['Barrett', 'Quill', 'Sandoz', 'Farrow', 'Ibarra', 'Tolman', 'Wexley', 'Norcott', 'Dunleavy', 'Castell', 'Marsden', 'Oakes', 'Penrose', 'Rusk', 'Stroud', 'Vail', 'Yarrow', 'Zeller'];
const CLUB = {
  mlb: { id: 9694, key: 'HBR', name: 'Harbor Gulls', man: 9604, arm: 9605, gid: 961000, opp: [['CBY', 'Cape Bay Terns'], ['MRL', 'Marlow Kings'], ['DNP', 'Denport Rail']].map(([key, name], i) => ({ id: 9670 + i, key, name })) },
  ncaabb: { id: 9794, key: 'TARN', name: 'Tarn State', man: 9704, arm: 9705, gid: 401961000, opp: [['LYM', 'Lymore'], ['OSK', 'Oskar Valley'], ['PEL', 'Pelton']].map(([key, name], i) => ({ id: 9770 + i, key, name })) },
  nhl: { id: 9894, key: 'ICE', name: 'Icehaven Foxes', man: 9804, arm: 9805, gid: 962000, opp: [['FRB', 'Fairbank'], ['GLA', 'Glacier'], ['KNR', 'Kenora']].map(([key, name], i) => ({ id: 9870 + i, key, name })) },
};
/** A side's men: the club's own first two are the ones the pages open. Two of its batters share a last name and an initial (Juan and Jorge Reyes): a steal told by name alone is neither's for sure. */
function squad(sp, t, mine) {
  const C = CLUB[sp], b = mine ? 0 : (t.id % 10) + 1, id = i => (mine ? (i === 0 ? C.man : i === 1 ? C.arm : C.man * 10 + i) : t.id * 100 + i), nm = i => [FN[(i * 5 + b * 3) % 18], LN[(i * 7 + b * 5) % 18]], P = i => ({ id: id(i), firstName: nm(i)[0], lastName: nm(i)[1], teamId: t.id });
  if (sp === 'nhl') { const S = Array.from({ length: 11 }, (_, i) => ({ ...P(i), position: i === 1 ? 'G' : i % 3 === 0 ? 'C' : i % 3 === 1 ? 'D' : 'LW' })); if (mine) { S[0].firstName = 'Anton'; S[0].lastName = 'Varga'; S[1].firstName = 'Pavel'; S[1].lastName = 'Lindh'; } return { all: S, sk: S.filter(p => p.position !== 'G'), g: S[1] }; }
  const pos = ['RF', '', 'CF', 'SS', '1B', 'DH', '3B', 'LF', 'C', '2B'], S = Array.from({ length: 13 }, (_, i) => ({ ...P(i), position: i === 1 || i > 9 ? (i === 1 ? 'SP' : 'RP') : pos[i] })); if (mine) { Object.assign(S[0], { firstName: 'Cole', lastName: 'Barrett' }); Object.assign(S[1], { firstName: 'Reid', lastName: 'Ansley' }); Object.assign(S[3], { firstName: 'Juan', lastName: 'Reyes' }); Object.assign(S[6], { firstName: 'Jorge', lastName: 'Reyes' }); }
  return { all: S, bat: S.filter((p, i) => i !== 1 && i < 10), arms: [S[1], S[10], S[11], S[12]] };
}
const tally = () => { const M = new Map(); return { M, add(who, l, c, n = 1) { if (!n) return; const k = String(who), o = M.get(k) || {}; (o[l] ||= []).push([c, n]); M.set(k, o); } }; };
/** How much of it from one moment to another (both in). */
const tell = (g, who, l, a = 0, b = 1e9) => ((g.T.M.get(String(who)) || {})[l] || []).reduce((s, [c, n]) => s + (c >= a && c <= b ? n : 0), 0);

/* ---- baseball: a plate appearance at a time */
function nine({ sp, seed, gid, home, me, opp, inn = 9, d }) {
  const r = rng(seed), T = tally(), col = sp === 'ncaabb', A = squad(sp, me, true), B = squad(sp, opp, false), side = home ? [B, A] : [A, B], tm = home ? [opp, me] : [me, opp], P = [], W = [], score = [0, 0], line = [], at = [0, 0], arm = [0, 0], thrown = {}, run = {}, nm = p => `${p.firstName[0]}. ${p.lastName}`;
  const G = { sp, gid, d, home, tm, side, T, P, W, line, score, inn }; let seq = 0, eid = 0, over = false;
  const lv = (id, k, n = 1) => { const o = (run[id] ||= {}); o[k] = (o[k] || 0) + n; };
  for (let i = 1; !over && (i <= inn || score[0] === score[1]); i++) for (const h of [0, 1]) {
    if (over) break; if (h === 1 && i >= inn && score[1] > score[0]) { line[i - 1][1] = null; over = true; break; } (line[i - 1] ||= [0, null])[h] = 0;
    const c = i * 10000 + (h ? 5000 : 0), bat = side[h], fld = 1 - h, S = (l, n = 1, x = h) => T.add(tm[x].id, l, c, n), who = (p, l, n = 1) => T.add(p.id, l, c, n), base = [null, null, null], from = x => x == null ? null : ['1B', '2B', '3B'][x]; let outs = 0;
    if (i > inn && !col) base[1] = { p: bat.bat[(at[h] + 8) % 9], arm: side[fld].arms[arm[fld]], free: 1 }; // (the big leagues put a man on second in extra innings)
    while (outs < 3 && !over) {
      let a = side[fld].arms[arm[fld]]; if (arm[fld] < 3 && (thrown[a.id] || 0) > [82, 28, 30][arm[fld]] + r() * 14) { arm[fld]++; a = side[fld].arms[arm[fld]]; }
      const b = bat.bat[at[h] % 9], runners = [], ev = [], er = [], txt = [], was = base.slice(), bx = j => base[j]; let pit = 0, points = 0, no = 0, type, label = '', words = '', late = null;
      const move = (j, k) => { const m = base[j]; runners.push({ rbi: false, startBase: from(j), endBase: k === 3 ? 'score' : from(k), playerId: m.p.id }); base[j] = null; if (k < 3) base[k] = m; return m; }, gone = j => { const m = base[j]; runners.push(col ? { rbi: false, outBase: from(j + 1) || 'home', playerId: m.p.id, startBase: from(j) } : { rbi: false, startBase: from(j), endBase: null, playerId: m.p.id }); base[j] = null; return m; };
      const home1 = (m, how) => { score[h]++; line[i - 1][h]++; points++; who(m.p, 'r'); S('r'); T.add(m.arm.id, 'ra', c); if (!m.free && how !== 'error') { T.add(m.arm.id, 'er', c); T.add(tm[fld].id, 'er', c); er.push({ playerId: m.p.id, pitcherId: m.arm.id }); } lv(m.p.id, 5); txt.push(`${nm(m.p)} scored`); };
      const out1 = n => { no += n; outs += n; T.add(a.id, 'outs', c, n); lv(a.id, 106, n); }, throwN = (p, n) => { T.add(p.id, 'pc', c, n); lv(p.id, 95, n); thrown[p.id] = (thrown[p.id] || 0) + n; };
      /* on the bases, before he is done at the plate */
      if (base[0] && !base[1] && r() < 0.15) { const m = base[0], ok = r() < 0.74; throwN(a, 1); pit++; if (ok) { move(0, 1); who(m.p, 'sb'); S('sb'); ev.push({ type: 'steal', label: `${nm(m.p)} stole ${col ? 'second' : '2nd'}`, ...(col ? {} : { playerId: m.p.id }) }); W.push({ i, h, a, text: `${nm(m.p)} stole second.`, on: base.slice() }); }
        else { base[0] = null; runners.push({ rbi: false, startBase: '1B', endBase: null, playerId: m.p.id }); ev.push({ type: 'caught', label: `${nm(m.p)} caught stealing 2nd`, playerId: m.p.id }); outs++; T.add(a.id, 'outs', c); W.push({ i, h, a, text: `${nm(m.p)} caught stealing second, c to 2b.`, on: base.slice() });
          if (outs < 3 && !col && arm[fld] < 3 && r() < 0.5) { late = a; arm[fld]++; a = side[fld].arms[arm[fld]]; } else lv(a.id, 106); /* (late: he is taken out in the middle of this turn, and the play is the next man's) */ } }
      const put = (o) => { const id = ++eid; P.push({ id: gid * 1000 % 2e9 + id, gameId: gid, sport: sp, seasonType: 'regularseason', day: d, sequence: ++seq * 10, period: i, periodName: String(i), timeRemainingMinutes: 0, timeRemainingSeconds: 0, isScoringPlay: points > 0, awayTeamScore: score[0], homeTeamScore: score[1], homeTeamId: tm[1].id, awayTeamId: tm[0].id, teamId: tm[h].id, primaryPlayerId: b.id, primaryPlayer: { id: b.id, firstName: b.firstName, lastName: b.lastName }, secondaryPlayerId: a.id, secondaryPlayer: { id: a.id, firstName: a.firstName, lastName: a.lastName }, tertiaryPlayerId: null, points, distance: null, ...o,
        metadata: col ? {} : { [b.id]: Object.fromEntries([2, 3, 9, 10, 11, 14, 16, 21, 35].map(k => [k, (run[b.id] || {})[k] || 0])), [a.id]: Object.fromEntries([70, 80, 95, 106].map(k => [k, (run[a.id] || {})[k] || 0])) }, additionalInfo: { isTopInning: !h, isComplete: true, batSide: 'R', numOuts: no, count: { outs: Math.min(3, outs), balls: 1, strikes: 1 }, events: ev, runners, ...(col ? {} : { earnedRuns: er }), pitches: Array.from({ length: pit }, (_, k) => ({ number: k + 1, x: 0, y: 2, call: 'X', type: 'Slider', speed: 85 })), ...(o.type === 'Single' || o.type === 'Double' || o.type === 'Triple' || o.type === 'HomeRun' ? { isHit: true } : {}) } }); };
      if (outs >= 3) { put({ type: 'CaughtStealing', subType: 'Caught Stealing', label: 'Caught stealing' }); break; }
      at[h]++; const x = r(), more = k => { const n = k + Math.floor(r() * 4); throwN(a, n); pit += n; }, first = base[0], third = base[2], batter = { p: b, arm: a };
      who(b, 'pa'); T.add(a.id, 'bf', c);
      const hit = (n, l, w) => { type = ['Single', 'Double', 'Triple', 'HomeRun'][n - 1]; more(1); for (const [k, m] of [['h', 1], ['tb', n]]) { who(b, k, m); S(k, m); } who(b, 'ab'); S('ab'); T.add(a.id, 'ha', c); lv(a.id, 80); lv(b.id, 9); lv(b.id, 21, n); lv(b.id, 16); if (n > 1) { who(b, 'xbh'); S('xbh'); lv(b.id, 35); who(b, l); S(l); lv(b.id, { d2: 10, d3: 11, hr: 2 }[l]); } else who(b, 's1'); words = `${nm(b)} ${w}`; }, rbi = () => { if (points) { who(b, 'rbi', points); S('rbi', points); lv(b.id, 3, points); for (const q of runners) if (q.endBase === 'score') q.rbi = !col; } };
      const adv = to => { for (const j of [2, 1, 0]) if (base[j]) { const k = to(j); if (k !== j) { const m = move(j, Math.min(3, k)); if (k >= 3) home1(m); } } };
      if (x < 0.21) { type = 'Strikeout'; more(3); out1(1); who(b, 'so'); who(b, 'ab'); S('ab'); T.add(tm[fld].id, 'k', c); T.add(a.id, 'k', c); lv(a.id, 70); lv(b.id, 14); lv(b.id, 16); words = `${nm(b)} struck out swinging`; label = 'Strikeout swinging'; }
      else if (x < 0.31) { const hb = x > 0.295; type = hb ? 'HitByPitch' : 'Walk'; more(hb ? 1 : 4); who(b, hb ? 'hbp' : 'bb'); if (!hb) { S('bb'); T.add(a.id, 'pbb', c); } if (base[0]) { if (base[1]) { if (base[2]) home1(move(2, 3)); move(1, 2); } move(0, 1); } rbi(); words = `${nm(b)} ${hb ? 'hit by pitch' : 'walked'}`; label = hb ? 'Hit by pitch' : 'Walk'; base[0] = batter; }
      else if (x < 0.46) { hit(1, '', 'singled to left field'); adv(j => (j === 2 ? 3 : j === 1 ? (r() < 0.6 ? 3 : 2) : 1)); base[0] = batter; rbi(); label = 'Single to left'; }
      else if (x < 0.505) { hit(2, 'd2', 'doubled to right center'); adv(j => (j ? 3 : 2)); base[1] = batter; rbi(); label = 'Double to right'; }
      else if (x < 0.515) { hit(3, 'd3', 'tripled down the lf line'); adv(() => 3); base[2] = batter; rbi(); label = 'Triple to left'; }
      else if (x < 0.55) { hit(4, 'hr', 'homered to center field'); T.add(a.id, 'hra', c); adv(() => 3); home1(batter); rbi(); label = "Solo 401' homer"; txt.pop(); }
      else if (x < 0.57) { type = 'Error'; more(1); who(b, 'ab'); S('ab'); lv(b.id, 16); T.add(tm[fld].id, 'e', c); for (const j of [2, 1, 0]) if (base[j]) { const m = move(j, j + 1); if (j === 2) home1(m, 'error'); } base[0] = { ...batter, free: 1 }; words = `${nm(b)} reached on an error by ss`; label = 'Reached on error to short'; ev.push({ type: 'error', label: `1B reached on fielding error by ${nm(side[fld].bat[2])}` }); }
      else if (first && !base[1] && !third && x < 0.62) { type = 'ForceOut'; more(1); who(b, 'ab'); S('ab'); lv(b.id, 16); who(b, 'lob', 1); const m = gone(0); out1(1); base[0] = { ...batter, arm: m.arm, free: m.free }; words = `${nm(b)} reached on a fielder's choice, ${nm(m.p)} out at second ss to 2b`; label = 'Grounded forceout to short'; }
      else if (first && outs < 2 && !third && x < 0.7) { type = 'DoublePlay'; more(1); who(b, 'ab'); S('ab'); lv(b.id, 16); who(b, 'lob', base.filter(Boolean).length); const m = gone(0); if (base[1]) move(1, 2); out1(2); words = `${nm(b)} grounded into double play ss to 2b to 1b, ${nm(m.p)} out at second`; label = 'Grounded into double play'; }
      else if (third && outs < 2 && x < 0.72) { type = 'SacrificeFly'; more(1); out1(1); home1(move(2, 3)); rbi(); words = `${nm(b)} hit a sacrifice fly to center field`; label = 'RBI sac fly to center'; }
      else { type = 'FieldOut'; more(1); who(b, 'ab'); S('ab'); lv(b.id, 16); who(b, 'lob', base.filter(Boolean).length); out1(1); words = `${nm(b)} grounded out to 2b`; label = 'Grounded out to second'; }
      put({ type, subType: type, label }); W.push({ i, h, a, b, pit, text: `${words}${txt.length ? `, ${txt.join(', ')}` : ''}.`, on: base.slice(), pts: points, late });
      if (h === 1 && i >= inn && score[1] > score[0]) over = true;
    }
    S('lob', base.filter(Boolean).length);
  }
  G.np = line.length; G.xt = G.np !== 9 ? `F/${G.np}` : ''; return G;
}
/** Real's box of it. */
function nineBox(g, c = 1e9) {
  const col = g.sp === 'ncaabb', n = (id, l) => tell(g, id, l, 0, c), rows = [], ip = o => `${Math.floor(o / 3)}.${o % 3}`;
  for (const h of [0, 1]) { const t = g.tm[h], S = g.side[h]; for (const p of S.bat) rows.push({ p, t, v: [['h/ab', `${n(p.id, 'h')}/${n(p.id, 'ab')}`], ['rbi', n(p.id, 'rbi')], ['r', n(p.id, 'r')], ['so', n(p.id, 'so')], ['bb', n(p.id, 'bb')], ['hr', n(p.id, 'hr')], ['xbh', col ? 0 : n(p.id, 'xbh')], ['lob', col ? 0 : n(p.id, 'lob')], ['tb', col ? 0 : n(p.id, 'tb')], ['sb', col ? 0 : n(p.id, 'sb')]] });
    for (const p of S.arms) if (n(p.id, 'bf') || n(p.id, 'outs')) rows.push({ p, t, v: [['ip', ip(n(p.id, 'outs'))], ['h', n(p.id, 'ha')], ['r', n(p.id, 'ra')], ['er', n(p.id, 'er')], ['k', n(p.id, 'k')], ['bb', n(p.id, 'pbb')], ['hr', n(p.id, 'hra')], ['era', '3.20'], ['p-st', `${n(p.id, 'pc')}-${Math.round(n(p.id, 'pc') * 0.64)}`]] }); }
  return { rows, tb: [0, 1].map(h => { const t = g.tm[h].id; return [['h/ab', `${n(t, 'h')}/${n(t, 'ab')}`], ['avg', '.250'], ['ops', '.700'], ['so', n(g.tm[1 - h].id, 'k')], ['bb', n(t, 'bb')], ['lob', col ? 0 : n(t, 'lob')], ['hr', n(t, 'hr')], ['sb', n(t, 'sb')], ['er', n(t, 'er')], ['k', n(t, 'k')]]; }),
    per: [...g.line.map((x, i) => ({ label: i + 1, sequence: i + 1, awayTeamScore: (i + 1) * 1e4 > c ? null : x[0], homeTeamScore: (i + 1) * 1e4 + 5000 > c ? null : x[1] })), ...(col ? [] : [['H', 'h', 0], ['E', 'e', 0]].map(([label, k]) => ({ label, awayTeamScore: n(g.tm[0].id, k), homeTeamScore: n(g.tm[1].id, k) })))] };
}
/** The other telling, college's: words, in the feed's own shape. */
function nineWords(g) {
  const who = h => ['away', 'home'][h], ath = p => ({ id: String(p.id), displayName: `${p.firstName} ${p.lastName}` }), n = (p, l) => String(tell(g, p.id, l)), plays = []; let id = 0;
  for (const w of g.W) { const period = { type: w.h ? 'Bottom' : 'Top', number: w.i }, part = [{ athlete: { id: String(w.a.id) }, type: 'pitcher' }, ...(w.b ? [{ athlete: { id: String(w.b.id) }, type: 'batter' }] : [])], on = w.on.map((m, i) => m && { athlete: { id: String(m.p.id) }, type: ['onFirst', 'onSecond', 'onThird'][i] }).filter(Boolean);
    for (let k = 1; k <= (w.b ? w.pit : 0); k++) plays.push({ id: `${g.gid}${++id}`, type: { id: '1', text: 'Ball' }, text: `Pitch ${k} : Ball`, period, participants: [part[0]], atBatPitchNumber: k, winProbability: ODDS });
    plays.push({ id: `${g.gid}${++id}`, type: { id: '57', text: 'Play Result' }, text: w.text, period, scoreValue: w.pts || 0, team: { id: String(g.tm[w.h].id) }, participants: [...part, ...on], outs: 0 }); }
  return { header: { id: String(g.gid), competitions: [{ competitors: [1, 0].map(h => ({ id: String(g.tm[h].id), homeAway: who(h), score: String(g.score[h]), team: { id: String(g.tm[h].id), abbreviation: g.tm[h].key } })), odds: [{ details: ODDS }], status: { type: { completed: true, state: 'post' } } }] }, pickcenter: [{ details: ODDS, overUnder: ODDS }], odds: [{ spread: ODDS }], predictor: { header: ODDS }, winprobability: [{ homeWinPercentage: ODDS }], againstTheSpread: [{ note: ODDS }],
    boxscore: { players: [0, 1].map(h => ({ team: { id: String(g.tm[h].id) }, statistics: [{ type: 'batting', labels: ['H-AB', 'AB', 'R', 'H'], athletes: g.side[h].bat.map(p => ({ athlete: ath(p), stats: [`${n(p, 'h')}-${n(p, 'ab')}`, n(p, 'ab'), n(p, 'r'), n(p, 'h')] })) }, { type: 'pitching', labels: ['IP', 'H', 'R', 'ER'], athletes: g.side[h].arms.filter(p => +n(p, 'outs') || +n(p, 'bf')).map(p => ({ athlete: ath(p), stats: ['1.0', n(p, 'ha'), n(p, 'ra'), n(p, 'er')] })) }] })) }, plays };
}

/* ---- hockey: a second at a time */
function ice({ seed, gid, home, me, opp, d }) {
  const r = rng(seed), T = tally(), A = squad('nhl', me, true), B = squad('nhl', opp, false), side = home ? [B, A] : [A, B], tm = home ? [opp, me] : [me, opp], P = [], score = [0, 0], line = [], act = [[], []], on = {}, G = { sp: 'nhl', gid, d, home, tm, side, T, P, line, score }; let seq = 0, eid = 0, done = false;
  const pick = (h, not = []) => { let p; do p = side[h].sk[Math.floor(r() * side[h].sk.length)]; while (not.includes(p)); return p; };
  for (let q = 1; q <= 4 && !done; q++) { if (q === 4 && score[0] !== score[1]) break; const len = q > 3 ? 300 : 1200; line.push([0, 0]);
    for (let s = 1; s < len && !done; s++) {
      const t = (q - 1) * 1200 + s, c = q * 10000 + (q > 3 ? 1200 - len + s : s); for (const h of [0, 1]) act[h] = act[h].filter(x => x.end >= t); if (r() > 0.075) continue; const down = h => act[h].filter(y => y.from < t).length;
      const h = r() < 0.5 ? 0 : 1, o = 1 - h, up = down(o) - down(h), x = r(), add = (p, l, n = 1) => T.add(p.id, l, c, n), S = (l, n = 1, z = h) => T.add(tm[z].id, l, c, n);
      const put = (type, a, b, e = {}, z = h) => P.push({ id: gid * 1000 + ++eid, gameId: gid, sport: 'nhl', seasonType: 'regularseason', day: d, sequence: ++seq * 10, period: q, timeRemainingMinutes: Math.floor((len - s) / 60), timeRemainingSeconds: (len - s) % 60, display: { clock: { period: q > 3 ? 'OT' : `P${q}`, time: `${Math.floor((len - s) / 60)}:${String((len - s) % 60).padStart(2, '0')}` } }, awayTeamScore: score[0], homeTeamScore: score[1], awayTeamId: tm[0].id, homeTeamId: tm[1].id, teamId: tm[z].id, type, subType: null, primaryPlayerId: a.id, primaryPlayer: { id: a.id, firstName: a.firstName, lastName: a.lastName }, secondaryPlayerId: b ? b.id : null, tertiaryPlayerId: null, quaternaryPlayerId: null, distance: null, tags: [], label: '', ...e, metadata: { ...(type === 'ShotOnGoal' || type === 'Goal' ? { [a.id]: { 11: (on[a.id] = (on[a.id] || 0) + 1) } } : {}) }, additionalInfo: { nhlEventId: eid, ...(e.ai || {}) } });
      const gk = side[o].g, shot = p => { add(p, 'sog'); S('sog'); };
      if (x < 0.27) { const p = pick(h); shot(p); if (r() < 0.1 + (up > 0 ? 0.08 : 0)) {
          const a = pick(h, [p]), b = r() < 0.7 ? pick(h, [p, a]) : null; score[h]++; line[q - 1][h]++; S('g'); add(p, 'goal'); add(gk, 'ga'); for (const z of [p, a, b]) if (z) { add(z, 'pts'); if (z !== p) add(z, 'ast'); if (up > 0) add(z, 'ppp'); if (up < 0) add(z, 'shp'); } if (up > 0) { S('ppg'); add(gk, 'ppga'); } if (up < 0) { add(p, 'shg'); add(gk, 'shga'); }
          put('Goal', p, a, { tertiaryPlayerId: b ? b.id : null, quaternaryPlayerId: gk.id, label: up > 0 ? 'power-play wrist shot' : up < 0 ? 'short-handed snap shot' : 'wrist shot', tags: up > 0 ? [3060] : [] }); if (up > 0) { const m = act[o].filter(y => y.from < t).sort((y, z) => y.end - z.end)[0]; act[o].splice(act[o].indexOf(m), 1); for (const y of act[o]) if (y.from === m.end) { y.from = t; y.end = t + 120; } } if (q > 3) done = true;
        } else { add(gk, 'sv'); S('sv', 1, o); if (up > 0) add(gk, 'ppsv'); if (up < 0) add(gk, 'shsv'); put('ShotOnGoal', p, gk, { label: 'snap shot' }); } }
      else if (x < 0.47) { const p = pick(h); add(p, 'hits'); S('hits'); put('Hit', p, pick(o), { label: 'hit' }); } else if (x < 0.6) { const p = pick(h); add(p, 'blks'); S('blks'); put('BlockedShot', p, pick(o), { label: 'blocked shot' }); }
      else if (x < 0.68) { const p = pick(h); add(p, 'gva'); S('gva'); put('Giveaway', p, null, { label: 'giveaway' }); } else if (x < 0.74) { const p = pick(h); add(p, 'tka'); S('tka'); put('Takeaway', p, null, { label: 'takeaway' }); }
      else if (x < 0.935) { const C = z => side[z].sk.filter(p => p.position === 'C'), p = C(h)[Math.floor(r() * C(h).length)], y = C(o)[Math.floor(r() * C(o).length)]; add(p, 'fow'); add(p, 'fot'); add(y, 'fot'); S('fow'); put('Faceoff', p, y, { label: 'faceoff' }); }
      else { // a penalty: a minor, two at once (one a side: nobody is up), a double minor, a misconduct
        const k = r(), p = pick(h), pim = (z, w, n, l) => { add(z, 'pim', n); S('pim', n, w); put('Penalty', z, null, { label: l, ai: { penaltyMinutes: n } }, w); };
        if (k < 0.14) { pim(p, h, 2, 'Roughing'); pim(pick(o), o, 2, 'Roughing'); } else if (k < 0.24) pim(p, h, 10, 'Misconduct'); else if (act[h].length < 1 && k < 0.34) { pim(p, h, 4, 'High-sticking double minor'); act[h].push({ from: t, end: t + 120 }, { from: t + 120, end: t + 240 }); S('ppo', 2, o); }
        else if (act[h].length < 2) { pim(p, h, 2, 'Tripping'); act[h].push({ from: t, end: t + 120 }); S('ppo', 1, o); }
      }
    } }
  if (score[0] === score[1]) { const h = r() < 0.5 ? 0 : 1; score[h]++; G.so = h; } G.np = line.length; G.xt = G.so != null ? 'SO' : G.np > 3 ? 'OT' : ''; return G;
}
function iceBox(g, c = 1e9) {
  const n = (id, l) => tell(g, id, l, 0, c), rowOf = (i, h) => ((i + 1) * 1e4 > c ? null : tell(g, g.tm[h].id, 'g', (i + 1) * 1e4, Math.min(c, (i + 1) * 1e4 + 9999))), rows = []; for (const h of [0, 1]) { const t = g.tm[h], S = g.side[h]; for (const p of S.sk) rows.push({ p, t, v: [['pts', n(p.id, 'pts')], ['goal', n(p.id, 'goal')], ['ast', n(p.id, 'ast')], ['+/-', 0], ['pim', n(p.id, 'pim')], ['sog', n(p.id, 'sog')], ['hits', n(p.id, 'hits')], ['blks', n(p.id, 'blks')], ['gva', n(p.id, 'gva')], ['tka', n(p.id, 'tka')], ...(p.position === 'C' ? [['fo', `${n(p.id, 'fow')}/${n(p.id, 'fot')}`]] : []), ['toi', '18:20'], ['pp toi', '2:10'], ['sh toi', '1:05']] });
    const k = S.g.id, sh = (a, b) => `${n(k, a)}/${n(k, a) + n(k, b)}`; rows.push({ p: S.g, t, v: [['sv/s', sh('sv', 'ga')], ['sv%', '.910'], ['pp/s', sh('ppsv', 'ppga')], ['sh/s', sh('shsv', 'shga')], ['pim', 0], ['ast', 0], ['toi', '60:00']] }); }
  return { rows, tb: [0, 1].map(h => { const t = g.tm[h].id, o = g.tm[1 - h].id, a = n(t, 'fow'), po = n(t, 'ppo'); return [['sog', n(t, 'sog')], ['hits', n(t, 'hits')], ['fo%', (100 * a / Math.max(1, a + n(o, 'fow'))).toFixed(1)], ['pim', n(t, 'pim')], ['pp%', po ? (100 * n(t, 'ppg') / po).toFixed(1) : '0.0'], ['ppo', po], ['blks', n(t, 'blks')], ['tka', n(t, 'tka')], ['gva', n(t, 'gva')]]; }),
    per: [...g.line.map((x, i) => ({ label: i > 2 ? 'OT' : ['1st', '2nd', '3rd'][i], sequence: i + 1, awayTeamScore: rowOf(i, 0), homeTeamScore: rowOf(i, 1) })), ...(g.so != null && c === 1e9 ? [{ label: 'SO', sequence: 5, awayTeamScore: g.so ? 1 : 2, homeTeamScore: g.so ? 2 : 1 }] : [])] };
}

/** A game of it as it stood at a moment, on now: { game, stats, feed }. */
function live(g, c, at) {
  const ice = g.sp === 'nhl', box = ice ? iceBox(g, c) : nineBox(g, c), q = Math.floor(c / 1e4), P = g.P.filter(p => (ice ? p.period * 1e4 + (p.period > 3 ? 300 : 1200) - 60 * p.timeRemainingMinutes - p.timeRemainingSeconds : p.period * 1e4 + (p.additionalInfo.isTopInning ? 0 : 5000)) <= c), sc = h => tell(g, g.tm[h].id, ice ? 'g' : 'r', 0, c), left = 1200 - c % 1e4, dt = new Date(at).toISOString();
  const game = { id: g.gid, sport: g.sp, season: 2026, seasonType: 'regularseason', status: 'inprogress', isLive: true, period: q, periodName: ice ? `P${q}` : `${c % 1e4 ? 'Bot' : 'Top'} ${q}`, timeRemainingMinutes: ice ? Math.floor(left / 60) : 0, timeRemainingSeconds: ice ? left % 60 : 0, dateTime: dt, day: day(at), awayTeamId: g.tm[0].id, homeTeamId: g.tm[1].id, awayTeam: names(g.tm[0]), homeTeam: names(g.tm[1]), awayTeamScore: sc(0), homeTeamScore: sc(1), awayMoneyline: ODDS };
  return { game, stats: statsOf(g, box), feed: { game, plays: P.slice().reverse() } };
}
const statsOf = (g, box) => ({ gameBoxScore: { periods: box.per, teamBoxScores: [0, 1].map(h => ({ teamId: g.tm[h].id, statValues: sv(box.tb[h]) })) }, playerBoxScores: box.rows.map(x => ({ playerId: x.p.id, teamId: x.t.id, position: x.p.position, player: { id: x.p.id, firstName: x.p.firstName, lastName: x.p.lastName, position: x.p.position }, statValues: sv(x.v) })), stats: { odds: ODDS } });

/** A club's season: the newest game first. o: { n, short: [the games cut to seven innings] }. */
const KEPT = new Map();
function season(sp, T0, o = {}) {
  const n = o.n || 24, key = `${sp}|${T0}|${n}`; if (KEPT.has(key)) return KEPT.get(key); const C = CLUB[sp], me = { id: C.id, key: C.key, name: C.name }, games = Array.from({ length: n }, (_, i) => { const t = T0 - (sp === 'nhl' ? 2 : 80) * 864e5 - i * 2.2 * 864e5, x = { sp, seed: (o.seed || 7) * 1009 + i * 97 + (sp === 'nhl' ? 5 : sp === 'mlb' ? 3 : 1), gid: C.gid + n - i, home: Math.floor(i / 2) % 2 === 0, me, opp: C.opp[Math.floor(i / 2) % 3], d: day(t) }; const g = sp === 'nhl' ? ice(x) : nine({ ...x, inn: sp === 'ncaabb' && i % 6 === 4 ? 7 : 9 }); g.t = t; g.box = sp === 'nhl' ? iceBox(g) : nineBox(g); return g; });
  const W = { sp, C, me, games, men: squad(sp, me, true).all }; KEPT.set(key, W); return W;
}
const names = t => ({ id: t.id, key: t.key, name: t.name }), final = (g, y) => ({ homeTeamId: g.tm[1].id, awayTeamId: g.tm[0].id, homeTeam: names(g.tm[1]), awayTeam: names(g.tm[0]), homeTeamScore: g.score[1], awayTeamScore: g.score[0], day: g.d, dateTime: `${g.d}T23:00:00Z`, season: y, seasonType: 'regularseason', homeMoneyline: ODDS, awayMoneyline: ODDS });
/** Real, for that club: undefined where the path is somebody else's. */
function answer(W, full) {
  const pth = full.split('?')[0], q = new URLSearchParams(full.split('?')[1] || ''), sp = W.sp, y = 2026, sea = +(q.get('season') || y), L = sea === y ? W.games : []; let m;
  if ((m = new RegExp(`^/games/(\\d+)/sport/${sp}/(stats|feed|light)$`).exec(pth))) {
    const g = W.games.find(x => x.gid === +m[1]); if (!g) return undefined; const game = { id: g.gid, sport: sp, status: 'final', isClosed: true, period: g.np, periodName: 'Final', ...final(g, y), overUnder: ODDS, pointSpread: ODDS }; if (m[2] === 'light') return { game };
    if (m[2] === 'feed') return { game, plays: (q.get('view') === 'scoring' ? g.P.filter(p => p.type === 'Goal' || p.points > 0) : g.P).slice().reverse() };
    return statsOf(g, g.box);
  }
  if ((m = new RegExp(`^/players/(\\d+)/sport/${sp}(/seasonfeed|/plays/recent)?$`).exec(pth))) {
    const p = W.men.find(x => x.id === +m[1]); if (!p) return undefined; if (!m[2]) return { player: { id: p.id, firstName: p.firstName, lastName: p.lastName, position: p.position, teamId: W.C.id }, team: W.me, seasonInfo: [{ id: y }, { id: y - 1 }], currentSeason: y };
    if (m[2] === '/plays/recent') return { plays: L.flatMap(g => g.P.filter(x => x.primaryPlayerId === p.id && (sp === 'nhl' || /^(?:Single|Double|Triple|HomeRun|Walk)$/.test(x.type)) /* (Real lists a batter's hits and walks there) */).slice().reverse()).slice(0, +(q.get('limit') || 1000)) };
    return { statsInfo: { season: sea }, playerBoxScores: L.flatMap(g => { const x = g.box.rows.find(r => r.p.id === p.id), h = +g.home; return x ? [{ gameId: g.gid, playerId: p.id, teamId: W.C.id, position: p.position, gameStatus: 'final', gameResultLabel: g.score[h] > g.score[1 - h] ? 'W' : 'L', opponentTeamId: g.tm[1 - h].id, ...final(g, y), statValues: sv(x.v) }] : []; }) };
  }
  if (pth === `/teamstretch/${W.C.id}/feed` && (!q.get('sport') || q.get('sport') === sp)) return { teamBoxScores: L.map(g => ({ gameId: g.gid, seasonType: 'regular', teamId: W.C.id, statValues: sv(g.box.tb[+g.home]) })) };
  if (!(m = new RegExp(`^/teams/${W.C.id}/sport/${sp}(/schedule|/seasonfeed|/players)?$`).exec(pth))) return undefined;
  if (!m[1]) return { team: { ...W.me, city: '' } }; if (m[1] === '/players') return { players: W.men.map(p => ({ ...p })) };
  if (m[1] === '/seasonfeed') return { games: L.slice(0, 20).map(g => ({ id: g.gid, sport: sp, status: 'final', isClosed: true, ...final(g, y) })), statsInfo: { season: sea, stats: {} } };
  const by = new Map(); for (const g of L.slice().reverse()) { const k = g.d.slice(0, 7), h = +g.home; if (!by.has(k)) by.set(k, []); by.get(k).push({ type: 'game', gameId: g.gid, status: 'final', outcome: g.score[h] > g.score[1 - h] ? 'W' : 'L', scoreLabel: `${g.score[h]}-${g.score[1 - h]}`, opponent: names(g.tm[1 - h]), venueLabel: g.home ? 'vs' : '@', dateLabel: new Date(`${g.d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }), ...(g.xt ? { qualifierLabel: g.xt } : {}) }); }
  return { schedule: { season: sea, summary: { stats: [] }, sections: [...by].map(([k, items]) => ({ id: k, title: new Date(`${k}-15T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }), items })) } };
}
/** The college games' other telling, by address → text | ''. */
const espn = W => ({ get(u) { const m = /\/baseball\/college-baseball\/summary\?event=(\d+)$/.exec(u), g = m && W.sp === 'ncaabb' && W.games.find(x => x.gid === +m[1]); return g ? JSON.stringify(nineWords(g)) : ''; } });
module.exports = { ODDS, CLUB, season, answer, espn, tell, live, nineWords };
