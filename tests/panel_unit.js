// Panel wording checks without a browser (the panel is built as text first):
//  • issue 3 from ATA @ LEC — "4 picks have slipped" listed only 3. 1.22 took the slipped box away on purpose (with the meter and the
//    "~X% now"): every pick the game went against stays on the panel as its own card — its chance as read, coloured by its grade
//    (the number only — the grade letter is never shown), an edge in that grade's colour, a line in words saying how it's going,
//    ✓ / ✗ once settled — so none can go missing from a list. slippedOf (the old rule, still in the script) is checked to find
//    every one of them. 1.23 put the live line in numbers where the tracker counts (a total, a team's total, a margin): what the pick
//    has, what it needs, the time left of its own stretch on a clock the panel runs down between reads, and where it's projected to
//    end — still never a % to hit; a pick it doesn't count (both teams to score, the draw) keeps its words;
//  • the Total / Spread tiles show the whole game's line in goals / points — not corners, a half, or one team's total — with its
//    chance in its grade's colour;
//  • while a fresh read is made, the reading on screen stays up (with a line saying what's happening) instead of going blank.
const { load: load17, check, done } = require('./_script'), { nrLoad } = require('./_n17013'), load = nrLoad(load17); // (1.70.13 (R): the live line's "Needs N in 17m · 1.15× normal" read back in 1.70.12's words — tests/_n17013.js)
const { n135 } = require('./_n135'); // (1.35's colours left out — see tests/_n135.js)
const S = load(['predHtml', 'andMore', 'cur', 'view', 'settings', 'trackPick', 'liveOf', 'slippedOf', 'gradeOf', 'confClass'], { settings: { totalsHigh: false, minConf: 60, auto: true } });
const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
const T = (market, pick, confidence, team = 'game', counts = 'score', more = {}) => ({ market, pick, confidence, team, counts, reason: 'r', ...more });
const reading = team_picks => ({ at: Date.now() - 20 * 60000, ver: 'test', kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names, frac: 1, fracRaw: 1, bar: 60, live: null, model: 'claude-sonnet-5-5', cost: 0.1,
  pred: { summary: 'Tight, low-scoring game expected.', winner: { team: 'ATA', win_probability: 52, projected_score: 'ATA 1 - LEC 1' }, projected_points: { away: 1.4, home: 1.1 }, team_picks, player_props: [], player_projections: [], poll_picks: [], key_factors: [], risks: [] } });
const live = (a, h, min) => ({ id: 61698, sport: 'soccer', status: 'inprogress', period: 1, timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, periodName: 'H1' });
const final = (a, h) => ({ id: 61698, sport: 'soccer', status: 'final', period: 2, timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, periodName: 'FT' });
const show = (rec, game) => { S.cur.data = rec; S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.game = game; S.cur.sport = 'soccer'; S.cur.phase = 'done'; S.view.lmode = 'pre'; S.view.tab = 'team'; return S.predHtml(); };
const text = html => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
// the pick cards (not the Top picks rows, whose rank comes before the pick), and what each says
const cards = html => html.split('<div class="row').slice(1).filter(r => !/class="rk"/.test(r.split('<div class="pick">')[0]));
const cardOf = (html, market, pick) => cards(html).find(r => r.includes(`<span class="dim">${market}</span><b>${pick}</b>`)) || '';
const edge = r => (r.match(/^ ([es]-\w+)"/) || [])[1];
const trkOf = r => (n135(r).match(/<div class="trk">[\s\S]*?<\/div>/) || [''])[0];
const graded = (r, c) => edge(r) === `e-${S.confClass(c).slice(2)}` && r.includes(`<span class="conf ${S.confClass(c)}">${c}%</span>`); // its number in its grade's colour, its edge in that colour
const noLetters = html => !/class="gr"|\b[A-DF][+-]? \d+%/.test(html) && !/\b[A-DF][+-]? \d+%/.test(text(html)); // the colour only: no grade letter anywhere (1.22: "not literally the letters")
const confOf = r => (r.match(/<span class="conf ([\w-]+)">(\d+)%<\/span>/) || []).slice(1).join(' ');
const wordsOnly = r => /^<div class="trk"><span class="tl">Live: [^<%]+<\/span><\/div>$/.test(trkOf(r)); // a line in words: no % in it, no "→ ~X% now (Y% when made)"
// 1.23 — a line in numbers: "Live: {what it has}, {what it needs} · {m:ss.t} left · on track for {what it has + what's still expected}", the clock and
// the projection in the span the panel ticks (data-s seconds left, data-h has, data-m still expected, data-k count / margin, data-w the side) — no % anywhere;
// 1.29: then " · likely {low–high}" (where it is likely to end — the calm band) and its small gauge at the foot of the line
const numsRe = /^<div class="trk"><span class="tl">Live: ([^<%]+?), ([^<%]+) · <span class="lt" data-s="(\d+)" data-h="([^"%]+)" data-m="([^"%]+)" data-k="(count|margin)" data-w="([^"%]*)" data-t="([01])"><span class="lc">([^<%]+)<\/span> left · on track for <b class="lp">([^<%]+)<\/b><\/span><span class="lb"> · likely <span class="lbv">([^<%]+)<\/span><\/span><\/span><span class="lg" [^%]*?<\/span><\/span><\/div>$/;
// (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — the old tenths on every card clock were the defect; every clock is now Real's form: whole seconds, tenths in the last minute)
const mss = s => { const x = Math.max(0, s); return x < 60 ? `0:${(Math.floor(x * 10) / 10).toFixed(1).padStart(4, '0')}` : `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`; }; // the clock as the panel writes it ("84:00")
const numsOf = r => { const m = numsRe.exec(trkOf(r)); if (!m) return null;
  const n = { have: m[1], need: m[2], s: +m[3], h: +m[4], m: +m[5], k: m[6], w: m[7], t: m[8], clock: m[9], proj: m[10], band: m[11] }, v = n.h + n.m;
  n.ok = [n.s, n.h, n.m].every(Number.isFinite) && n.clock === mss(n.s) // the clock says the seconds it runs from, the projection is what it has + what's still expected
    // (1.69.0 (k): a side's margin in words as Results writes it — "ATA by 2.1", "level", a range "ATA by 4 to level" — the user's "Yes go with the recommendation"; it was "LEC −2.1", "LEC −4 to 0")
    && n.proj === (n.k === 'margin' ? (n.w ? (+Math.abs(v).toFixed(1) === 0 ? 'level' : `${v > 0 ? n.w : { LEC: 'ATA', ATA: 'LEC' }[n.w]} by ${Math.abs(v).toFixed(1)}`) : `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`) : v.toFixed(1)) // (1.63.5: one decimal)
    && (n.k === 'margin' ? /^(level|(ATA|LEC) by \d+)( to (level|((ATA|LEC) by )?\d+))?$/.test(n.band) : /^\d+(–\d+)?$/.test(n.band)); // (a range of whole numbers — a margin's in words)
  return n; };
const numbers = r => !!numsOf(r)?.ok;
const liveLine = r => wordsOnly(r) || numbers(r); // how it's going: in numbers where the tracker counts, in words where it doesn't — never a %
const noLivePct = html => !/class="meter"|slipped|data-act="slipAll"|more likely to lose|% when made|\d+% now|now ~\d|→ ~\d+%|by the [^<]{0,30} reading/i.test(html);

// ---- the picks the game went against: ATA went 1-0 at 5' and 2-0 at 6'
const four = reading([T('Total Goals', 'Under 3.5', 80), T('LEC Team Total', 'Under 1.5', 78, 'LEC'), T('ATA Team Total', 'Under 2.5', 76, 'ATA'), T('Both Teams To Score', 'No', 76), T('1st Half Total Goals', 'Under 1.5', 74), T('Moneyline (3-way)', 'Draw', 62),
  T('Total Corners', 'Over 8.5', 66, 'game', 'corners', { projection: 10 })]);
const h4 = show(four, live(2, 0, 6));
const slip4 = S.slippedOf(four.pred, four).map(x => `${x.t.market} ${x.t.pick}`);
check('2-0 after 6\': four picks have slipped (Under 3.5, ATA Under 2.5, BTTS No, the draw) — the rule slippedOf still finds them', slip4.join() === 'Total Goals Under 3.5,ATA Team Total Under 2.5,Both Teams To Score No,Moneyline (3-way) Draw', slip4.join(' · '));
check('…and the panel shows no slipped box, no meter and no "% now" for them: it says the picks and grades are as read then (0-0) and each line says how it\'s going',
  noLivePct(h4) && /The score has moved since this reading was made \(0-0 then\) — its picks and grades are as read then; the line under each says how it's going\./.test(text(h4)), (text(h4).match(/The score has moved[^.]*\./) || [''])[0]);
const four4 = [['Total Goals', 'Under 3.5', 80], ['ATA Team Total', 'Under 2.5', 76], ['Both Teams To Score', 'No', 76], ['Moneyline (3-way)', 'Draw', 62]].map(([m, p, c]) => ({ m, p, c, r: cardOf(h4, m, p) }));
const tracked4 = cards(h4).filter(r => /class="trk"/.test(r)).length, trackable4 = four.pred.team_picks.filter(t => S.liveOf(t, false, four)).length;
const exp4 = Object.fromEntries(four.pred.team_picks.map(t => [`${t.market} ${t.pick}`, ((S.liveOf(t, false, four)?.txt || '').match(/expected ~(\d+\.\d) more/) || [])[1]])); // the tracker's own words: what it still expects to come
check('…every one of them is on the panel as its own card — its chance as read in its grade\'s colour (80% g-b, 76% g-c, 76% g-c, 62% g-d — no letter), its edge in that colour, a "Live:" line (in numbers or in words, never a %) — and every pick the tracker follows has its line (the count matches the list)',
  four4.every(x => x.r && graded(x.r, x.c) && liveLine(x.r)) && four4.map(x => S.confClass(x.c)).join() === 'g-b,g-c,g-c,g-d' && noLetters(h4) && tracked4 === trackable4 && trackable4 === 6 && !/and \d+ more/.test(text(h4)), `${four4.map(x => `${x.m} ${x.p}: ${edge(x.r)} ${confOf(x.r)} · ${text(trkOf(x.r)).trim()}`).join(' | ')} · ${tracked4} lines, ${trackable4} tracked`);
const [u35, ata25, btts, draw] = four4.map(x => x.r), n35 = numsOf(u35), n25 = numsOf(ata25);
check('…the two unders\' lines are in numbers (1.23): what they have and what they need, the time left on a clock that runs (84:00 — 84 of 90 minutes, set to tick), and where they\'re projected to end — what they have plus what the tracker still expects to come (its own "expected ~X more"), to 3 decimals, past their line (why they slipped, with no %); BTTS No and the draw, which it doesn\'t count, keep their words',
  numbers(u35) && n35.have === '2 so far' && n35.need === 'room for 1 more' && n35.k === 'count' && n35.h === 2 && n35.s === 84 * 60 && n35.clock === '84:00' && n35.t === '1' && n35.m > 0 && n35.m.toFixed(1) === exp4['Total Goals Under 3.5'] && +n35.proj > 3.5
  && numbers(ata25) && n25.have === '2 so far' && n25.need === 'room for 0 more' && n25.k === 'count' && n25.h === 2 && n25.s === 84 * 60 && n25.t === '1' && n25.m > 0 && n25.m.toFixed(1) === exp4['ATA Team Total Under 2.5'] && +n25.proj > 2.5
  && wordsOnly(btts) && text(trkOf(btts)).trim() === 'Live: LEC still to score, with ~84 min left' && wordsOnly(draw) && text(trkOf(draw)).trim() === 'Live: 2 apart with ~84 min left',
  `${[u35, ata25, btts, draw].map(r => text(trkOf(r)).trim()).join(' | ')} · still expected ${n35 && n35.m.toFixed(3)} / ${n25 && n25.m.toFixed(3)} (the tracker: ~${exp4['Total Goals Under 3.5']} / ~${exp4['ATA Team Total Under 2.5']})`);
{ // a margin: the picked side's, and where it's projected to finish
  const hm = show(reading([T('Asian Handicap', 'LEC +1.5', 70, 'LEC')]), live(2, 0, 6)), rm = cardOf(hm, 'Asian Handicap', 'LEC +1.5'), nm = numsOf(rm), stm = S.liveOf({ ...T('Asian Handicap', 'LEC +1.5', 70, 'LEC') }, false, S.cur.data);
  check('a handicap\'s line in numbers: the picked side\'s margin and what it may lose by, 84:00 left, its projected margin (what it has + what\'s expected, signed, by that side) — no %',
    numbers(rm) && nm.k === 'margin' && nm.w === 'LEC' && nm.h === -2 && nm.have === 'LEC down 2' && nm.need === 'can lose by up to 1' && nm.clock === '84:00' && /^ATA by \d+\.\d$/.test(nm.proj) /* (1.69.0 (k): a side's margin in words as Results writes it — LEC −2.1 is "ATA by 2.1"; the user's "Yes go with the recommendation") */ && !!stm?.nums && Math.abs(nm.m - stm.nums.more) < 1e-9 && graded(rm, 70) && noLivePct(hm),
    text(trkOf(rm)).trim()); }
const nine = reading([...Array(9)].map((_, i) => T(`Goals market ${'ABCDEFGHI'[i]}`, `Under ${2.5 + (i % 2)}`, 80 - i)));
const h9 = show(nine, live(2, 0, 6)), c9 = cards(h9), slip9 = S.slippedOf(nine.pred, nine).length;
check('nine slipped: all nine are on the panel, each with its chance in its grade\'s colour and its live line (in numbers: 2 so far, room for 0 / 1 more, the time left, the projection — no %) — none cut to a list of five, no "and N more"',
  slip9 === 9 && c9.length === 9 && c9.every((r, i) => graded(r, 80 - i) && numbers(r) && numsOf(r).have === '2 so far' && numsOf(r).need === `room for ${i % 2} more`) && noLetters(h9) && !/and \d+ more/.test(text(h9)) && noLivePct(h9), `${slip9} by the old rule, ${c9.length} cards: ${c9.map(r => `${edge(r)} ${confOf(r)}`).join(', ')}`);
check('andMore: short lists whole, long lists add up', S.andMore(['a', 'b', 'c', 'd']).length === 4 && S.andMore(['a', 'b', 'c', 'd', 'e', 'f']).length === 6 && S.andMore([1, 2, 3, 4, 5, 6, 7]).join() === '1,2,3,4,5,and 2 more');
check('the score line shows the live score', /LIVE · ATA 2-0 LEC/.test(text(h4)));
// ---- settled marks, instead of a live tone: the game decides, the card says so
const half4 = cardOf(h4, '1st Half Total Goals', 'Under 1.5'), open4 = cards(h4).filter(r => /^ e-/.test(r));
check('2-0 after 6\': the 1st-half Under 1.5 is lost — ✗, a "lost" edge and "→ lost"; open picks carry no live tone (no s-ok / s-bad), only their grade\'s edge',
  edge(half4) === 's-lost' && /<span class="res loss"[^>]*>✗<\/span><span class="dim">1st Half Total Goals/.test(half4) && /<span class="tl">Live: 1st half: 2 so far, past 1\.5<\/span> → <span class="now t-bad">lost<\/span>/.test(half4)
  && open4.length === 6 && !/ s-(ok|bad|mid)"/.test(h4) && open4.every(r => !/\bt-(ok|mid|bad)\b/.test(r)), cards(h4).map(edge).join(' '));
const hf = show(four, final(2, 0)), wonF = ['Total Goals|Under 3.5', 'LEC Team Total|Under 1.5', 'ATA Team Total|Under 2.5', 'Both Teams To Score|No'].map(k => cardOf(hf, ...k.split('|'))), drawF = cardOf(hf, 'Moneyline (3-way)', 'Draw');
check('final 2-0: the four that "slipped" early show how they finished — the unders and BTTS No won (✓, "Final: …" → won), the draw lost (✗) — each still with its chance as read in its grade\'s colour',
  wonF.every(r => edge(r) === 's-won' && /<span class="res win"[^>]*>✓<\/span>/.test(r) && /<span class="tl">Final: [^<%]+<\/span> → <span class="now t-ok">won<\/span>/.test(r)) && edge(drawF) === 's-lost' && /<span class="tl">Final: finished 2-0<\/span> → <span class="now t-bad">lost<\/span>/.test(drawF)
  && graded(wonF[0].replace(/^ s-won"/, ' e-b"'), 80) && drawF.includes('<span class="conf g-d">62%</span>') && noLetters(hf) && noLivePct(hf) && !/class="l[tcp]"/.test(hf) /* over: no clock running, no projection */, [...wonF, drawF].map(r => `${edge(r)} ${confOf(r)} ${text(trkOf(r)).trim()}`).join(' | '));

// ---- the tiles
const tileRe = /<div class="k">([^<]+)<\/div><div class="v">(.*?)<\/div>(?:<div class="bar ([\w-]+)">)?/g;
const tiles = html => Object.fromEntries([...html.matchAll(tileRe)].map(m => [m[1], text(m[2]).trim()]));
const bars = html => Object.fromEntries([...html.matchAll(tileRe)].map(m => [m[1], m[3]]));
const tones = html => Object.fromEntries([...html.matchAll(tileRe)].map(m => [m[1], (m[2].match(/<span class="([\w-]*)">\d+%<\/span>/) || [])[1]])); // the colour of the tile's number
const h1 = show(reading([T('Total Corners', 'Over 7.5', 90, 'game', 'corners', { projection: 10 }), T('1st Half Total Goals', 'Under 1.5', 85), T('LEC Total Goals', 'Under 1.5', 83, 'LEC'), T('Total Goals', 'Under 3.5', 80),
  T('1st Half Spread', 'ATA +0.5', 88, 'ATA'), T('Asian Handicap', 'ATA +1.5', 81, 'ATA')]), null), t1 = tiles(h1), b1 = bars(h1), o1 = tones(h1);
check('Total tile is the game total in goals — not corners, a half, or one team\'s (80% in the B colour, a B bar, no letter)', /^Under 3\.5 80%$/.test(t1.Total) && o1.Total === 'g-b' && b1.Total === 'g-b' && noLetters(h1), `${t1.Total} · ${o1.Total} · ${b1.Total}`);
// (1.28 final) the reading's winner here is ATA at 52% (in the red): the Winner tile shows the whole-game handicap ATA +1.5 81% — and no
// Spread tile repeats that row; with the winner at 65% the Winner tile is the winner and the Spread tile is that handicap
// (1.70.7 F5: the tile leads with who wins — "coin flip · leans ATA", no red number — and the handicap is its second row, "The line at your bar:
//  ATA +1.5 81%"; it was the tile's big number)
check('the winner in the red: the Winner tile leads with who wins (a coin flip leaning ATA) and the whole game\'s handicap ATA +1.5 81% is its second row (never the 1st-half spread), and no Spread tile repeats it', /^coin flip leans ATA$/.test(t1.Winner) && /<div class="k">Winner<\/div><div class="v">(?:(?!<div class="k">).)*?<div class="ts wrow2"><span class="dim">The line at your bar:<\/span> <b>ATA \+1\.5<\/b> <span class="g-b">81%<\/span>/.test(h1) && t1.Spread === undefined, JSON.stringify(t1));
const r1g = reading([T('Total Corners', 'Over 7.5', 90, 'game', 'corners', { projection: 10 }), T('1st Half Total Goals', 'Under 1.5', 85), T('LEC Total Goals', 'Under 1.5', 83, 'LEC'), T('Total Goals', 'Under 3.5', 80),
  T('1st Half Spread', 'ATA +0.5', 88, 'ATA'), T('Asian Handicap', 'ATA +1.5', 81, 'ATA')]);
r1g.pred.winner = { ...r1g.pred.winner, win_probability: 65 };
const h1g = show(r1g, null), t1g = tiles(h1g), b1g = bars(h1g), o1g = tones(h1g);
check('Spread tile is the whole game\'s — not the 1st-half spread (81% in the B colour, a B bar)', /^ATA \+1\.5 81%$/.test(t1g.Spread) && o1g.Spread === 'g-b' && b1g.Spread === 'g-b' && /^ATA 65%/.test(t1g.Winner), `${t1g.Spread} · ${o1g.Spread} · ${b1g.Spread} · ${t1g.Winner}`);
const t2 = tiles(show(reading([T('Total Corners', 'Over 7.5', 90, 'game', 'corners', { projection: 10 })]), null));
check('no game total among the picks: the Total tile holds only the game\'s own total (1.63 — always there), never a corners line', /^Game goals: /.test(t2.Total || ''), JSON.stringify(t2));
const h3 = show(reading([{ market: 'Total', pick: 'Over 2.5', confidence: 71, reason: 'r' }, { market: 'Spread', pick: 'ATA -0.5', confidence: 64, reason: 'r' }]), null), t3 = tiles(h3), b3 = bars(h3), o3 = tones(h3); // an older reading: no team / counts fields
// (1.69.0 (r), R4: the Spread tile writes a line's minus as the card does — one minus on one screen, "ATA −0.5")
check('older readings without team / counts still fill both tiles (Over 2.5 71% in the C colour, ATA −0.5 64% in the D colour)', /^Over 2\.5 71%$/.test(t3.Total) && /^ATA −0\.5 64%$/.test(t3.Spread) && o3.Total === 'g-c' && o3.Spread === 'g-d' && b3.Total === 'g-c' && b3.Spread === 'g-d' && noLetters(h3), `${JSON.stringify(t3)} · ${JSON.stringify(o3)} · ${JSON.stringify(b3)}`);

// ---- a fresh read on its way: the current reading stays up
show(four, live(2, 0, 6)); S.cur.phase = 'busy'; S.cur.step = 'Score changed (0-0 → 2-0): reading the game so far';
const busy = S.predHtml();
check('during a fresh read the picks and the live score stay on screen', /class="working"/.test(busy) && /Score changed \(0-0 → 2-0\)/.test(busy) && /LIVE · ATA 2-0 LEC/.test(text(busy)) && /Under 3\.5/.test(busy));
check('…and there\'s no Refresh button to press twice', !/data-act="refresh"/.test(busy));
S.cur.phase = 'done';
check('nothing odd printed anywhere', !/undefined|NaN|\[object Object\]|null%/.test(text(show(four, live(2, 0, 6))) + text(show(nine, live(2, 1, 16))) + text(show(four, final(2, 0)))));
done();
