// 1.29.1 — the gauge read as alt lines (the user, on 1.29: "a moving through the bar type of hover" — "when scrolling through the bar with
// the cursor it should show like alt line for that pick then the rest of the info on that card can stay"). The card a pointer opens on a
// live line's gauge (popHtml) through the alt line under it (popAlt), for every kind of line the gauge draws: an Over and an Under count,
// a rung ("13+"), a spread (the picked side's margin), a moneyline, a gauge that doesn't tick (baseball: no clock, no pace) — what each alt
// line needs from now, the projection and the range against it, safer or harder than the pick's own line, the pick's own line on its tick,
// whole numbers the way the tracker counts them; the line as a whole for the "likely …" words; never a %, NaN or undefined; display only
// (nothing saved). gaugeOf takes only the panel's own gauges.
// (1.70.7 F36: the line under the pointer is "This line" — "Alt line" before, jargon; the checks read either)
// (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — the old tenths on every card clock were the defect; every clock is now Real's form: whole seconds, tenths in the last minute)
const { load, check, done } = require('./_script');
const S = load(['popHtml', 'popAlt', 'popSig', 'gaugeHtml', 'gaugeOf', 'bandOf', 'cur', 'pop'], { settings: { minConf: 60 } });
const unesc = s => String(s).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#39;/g, "'");
const dataOf = h => { const m = String(h).match(/<span class="lg"([^>]*)>/); if (!m) return null; const d = {}; for (const [, k, v] of m[1].matchAll(/data-([a-z]+)="([^"]*)"/g)) d[k] = unesc(v); return d; };
const W = 240; // the gauge's width on screen (px)
const gaugeFor = n => { const h = S.gaugeHtml(n), d = dataOf(h); if (!d) return null; return { h, d, g: { dataset: d, closest: () => null, getBoundingClientRect: () => ({ left: 0, width: W }) } }; };
const text = h => unesc(String(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')).trim();
const at = (G, v, k = null) => { const alt = S.popAlt(G.g, v); return { alt, t: text(S.popHtml(G.g, k, alt)) }; };
const xOf = (G, v) => ((v - +G.d.a) / (+G.d.z - +G.d.a)) * W;
const clean = t => !/%/.test(t) && !/undefined|NaN|null|\[object|Infinity/.test(t);
S.cur.game = null; // (no live game on screen: no clock row — the card's words alone)

// ── an Over count: CLE threes, 5 so far, ~8.1 more expected, Over 10.5, 34:30 left ──
const over = gaugeFor({ kind: 'count', have: 5, more: 8.1, secs: 2070, leftTxt: '34:30 left', ticks: true, haveTxt: 'has 5', spread: { d: 'p', l: 8.1 }, line: 10.5, dir: 'over' });
check('an Over count draws a gauge whose data the card reads (its line, direction and scale)', !!over && over.d.l === '10.5' && over.d.dr === 'over' && +over.d.z > +over.d.a, over && over.d);
const k0 = { x: { proj: 13.1, left: 2070 }, band: [10, 17] }; over.d.t = '1';
{ const { alt, t } = at(over, 6.6, k0);
  // (1.73.0's review, C-8: "going at" was what is still expected from here, read as tonight's own pace — it says "expected")
  check('a point left of the line reads the half-point alt line nearest it ("Alt line Over 6.5"): needs 2 more with the time left, a pace beside the pace on track (two decimals — review: 0.33 and 0.27 printed alike), the projection past it, the whole range clearing it, 4 lower than the pick — safer', alt.v === 6.5 && !alt.own && /(?:Alt|This) line Over 6\.5/.test(t) && /From now needs 2 more · 34:30 left/.test(t) && /Pace needs 0\.58 per 10 min · expected 2\.35/.test(t) && /On track for 13\.1 — 6\.6 past it/.test(t) && /Likely 10–17 — the whole range clears this line \(8 times in 10\)/.test(t) && /Your pick Over 10\.5 — this line is 4 lower: safer/.test(t) && clean(t), t); }
{ const { t } = at(over, 16.9, k0);
  check('a point right of it: a harder line — needs 12 more, the projection short of it, inside the range, 6 higher', /(?:Alt|This) line Over 16\.5/.test(t) && /needs 12 more/.test(t) && /On track for 13\.1 — 3\.4 short of it/.test(t) && /this line is inside it/.test(t) && /this line is 6 higher: harder/.test(t) && clean(t), t); }
{ const { t } = at(over, 19.2, k0);
  check('…past the range: none of the range reaches it', /none of the range reaches this line/.test(t) && clean(t), t); }
{ const { alt, t } = at(over, 4.4, k0);
  check('a line below what it already has is already past ("already past it (has 5)"), no pace', alt.v === 4.5 && /already past it \(has 5\)/.test(t) && !/Pace/.test(t) && clean(t), t); }
{ const near = 10.5 + 5 / (W / (+over.d.z - +over.d.a)); const { alt, t } = at(over, near, k0);
  check('within a few pixels of the pick\'s own tick it reads the pick\'s own line — "Your pick\'s line Over 10.5", no comparison with itself', alt.own && alt.v === 10.5 && /Your pick's line Over 10\.5/.test(t) && !/Your pick Over/.test(t) && /needs 6 more/.test(t), { near, px: xOf(over, near) - xOf(over, 10.5), t }); }
{ const far = 10.5 + 14 / (W / (+over.d.z - +over.d.a)); const { alt } = at(over, far, k0);
  check('…a little further it is an alt line again (whole half-points only)', !alt.own && Number.isInteger(alt.v - 0.5), alt); }
// every point of the bar: a half-point line or the pick's own, never a % or NaN; lines rise with the pointer
{ let prev = -Infinity, ok = true, bad = null;
  for (let px = 0; px <= W; px += 3) { const v = +over.d.a + (px / W) * (+over.d.z - +over.d.a), { alt, t } = at(over, v, k0); if (!(alt.v >= prev - 1e-9) || !clean(t) || !(alt.own || Number.isInteger(alt.v - 0.5))) { ok = false; bad = { px, alt, t }; break; } prev = alt.v; }
  check('across the whole bar, 3 px at a time: every alt line is a half-point line (or the pick\'s own), they only rise left to right, and no card holds a %, NaN or undefined', ok, bad); }

// ── an Under count: room for more ──
const under = gaugeFor({ kind: 'count', have: 30, more: 54, secs: 1440, leftTxt: '24:00 left', ticks: true, haveTxt: 'has 30', spread: { d: 'p', l: 54 }, line: 87.5, dir: 'under' });
under.d.t = '1'; const ku = { x: { proj: 84, left: 1440 }, band: [76, 92] };
{ const { t } = at(under, 90.6, ku);
  check('an Under: a higher alt line ("Alt line Under 90.5") has room for 60 more, the projection under it, 3 higher — safer', /(?:Alt|This) line Under 90\.5/.test(t) && /From now room for 60 more · 24:00 left/.test(t) && /On track for 84 — 6\.5 under it/.test(t) && /this line is 3 higher: safer/.test(t) && !/Pace/.test(t) && clean(t), t); }
{ const { t } = at(under, 79.6, ku);
  check('…a lower one is harder, the projection over it', /(?:Alt|This) line Under 79\.5/.test(t) && /On track for 84 — 4\.5 over it/.test(t) && /8 lower: harder/.test(t) && clean(t), t); }
{ const { t } = at(under, 29.6, ku);
  check('…a line below what it already has is already over it', /already over it \(has 30\)/.test(t), t); }

// ── a rung: "13+" (an Over 12.5 written as a ladder rung) — the alt lines are rungs too ──
const rung = gaugeFor({ kind: 'count', have: 9, more: 5, secs: 1500, leftTxt: '25:00 left', ticks: true, haveTxt: 'has 9', spread: { d: 'p', l: 5 }, line: 12.5, dir: 'over', tick: '13+' });
{ const { t } = at(rung, 14.6, null);
  check('a rung pick ("13+") reads its alt lines as rungs ("Alt line 15+") and itself as written — "13+", never "Over 13+" (which reads as 14+)', /(?:Alt|This) line 15\+/.test(t) && /Your pick 13\+ — this line is 2 higher: harder/.test(t) && !/Over 13\+/.test(t) && clean(t), t); }
{ const { alt, t } = at(rung, 12.52, null);
  check('…on its own tick: "Your pick\'s line 13+"', alt.own && /Your pick's line 13\+/.test(t) && !/Over 13\+/.test(t), t); }

// ── a spread: CLE −7.5 (the picked side's margin; the line the margin must beat: 7.5) ──
const spr = gaugeFor({ kind: 'margin', who: 'CLE', have: 5, more: 1.2, secs: 1800, leftTxt: '30:00 left', ticks: true, haveTxt: 'CLE up 5', spread: { d: 'n', s: 9 }, line: 7.5, dir: 'over', tick: 'win by 8+', tickWhat: 'CLE −7.5 — must win by 8+' });
spr.d.t = '1'; const ks = { x: { proj: 6.2, left: 1800 }, band: [-5, 18] };
{ const { t } = at(spr, 3.8, ks);
  check('a spread\'s alt lines are spreads for the same side ("Alt line CLE −3.5"): must win by 4+, by -1 from here (already up 5: "can be outscored by up to 1"), the projection clear of it, 4 higher than "CLE −7.5" as written (review: it said lower) — safer', /(?:Alt|This) line CLE −3\.5/.test(t) && /From now CLE must win by 4\+ — can be outscored by up to 1 from here · 30:00 left/.test(t) && /On track for CLE by 6\.2 — 2\.7 clear of it/.test(t) /* (1.69.0 (k): a margin in words as Results writes it — the user's "Yes go with the recommendation"; it was "CLE +6.2") */ && /Your pick CLE −7\.5 — this line is 4 higher: safer/.test(t) && clean(t), t); }
{ const { t } = at(spr, -2.4, ks);
  check('…below level the alt line is a + line ("CLE +2.5": can lose by up to 2)', /(?:Alt|This) line CLE \+2\.5/.test(t) && /CLE can lose by up to 2/.test(t) && clean(t), t); }
{ const { t } = at(spr, 12.6, ks);
  check('…above the pick a harder spread ("CLE −12.5": must win by 13+, must outscore by 8+ from here), the projection short of it', /(?:Alt|This) line CLE −12\.5/.test(t) && /must win by 13\+ — must outscore the other side by 8\+ from here/.test(t) && /On track for CLE by 6\.2 — 6\.3 short of it/.test(t) /* (1.69.0 (k): a margin in words as Results writes it — the user's "Yes go with the recommendation"; it was "CLE +6.2") */ && /harder/.test(t) && clean(t), t); }
{ const { alt, t } = at(spr, 7.55, ks);
  check('…on the pick\'s own tick: "Your pick\'s line CLE −7.5"', alt.own && /Your pick's line CLE −7\.5/.test(t), t); }

// ── a moneyline: trackPick0 draws it as a margin with its tick at 0 (line −x for x = 0), tick 'win' ──
const ml = gaugeFor({ kind: 'margin', who: 'IND', have: -4, more: 1, secs: 1200, leftTxt: '20:00 left', ticks: true, haveTxt: 'IND down 4', spread: { d: 'n', s: 8 }, line: -0, dir: 'over', tick: 'win', tickWhat: 'IND to win' });
check('a moneyline\'s gauge has its tick at 0', !!ml && +ml.d.l === 0 && ml.d.tw === 'IND to win', ml && ml.d);
{ const { t } = at(ml, 2.6, null);
  check('a moneyline\'s alt lines are spreads ("Alt line IND −2.5": must win by 3+, must outscore by 7+ from here), 2 lower (as a handicap) than the pick — a win is −0.5 (review: it read 3) — harder', /(?:Alt|This) line IND −2\.5/.test(t) && /IND must win by 3\+ — must outscore the other side by 7\+ from here/.test(t) && /Your pick IND to win — this line is 2 lower: harder/.test(t) && clean(t), t); }
{ const { t } = at(ml, -2.4, null);
  check('…"IND +2.5" is 3 higher — safer (review: a + line read as harder than the win)', /(?:Alt|This) line IND \+2\.5/.test(t) && /this line is 3 higher: safer/.test(t) && clean(t), t); }
{ const { alt, t } = at(ml, 0.4, null);
  check('…"IND −0.5" (just right of the tick) IS the moneyline: "Your pick\'s line IND to win", no comparison', alt.own && /Your pick's line IND to win/.test(t) && !/Your pick IND/.test(t) && /must win by 1\+/.test(t), t); }
{ const { alt, t } = at(ml, 0.02, null);
  check('…on the tick itself: the pick\'s own line too, the marker on the tick (at 0)', alt.own && alt.at === 0 && /Your pick's line IND to win/.test(t), { alt, t }); }

// ── a moneyline on part of the game (MLB first 5, a 1st half): a level end gives the stake back — its own line stays at 0 ──
const f5 = gaugeFor({ kind: 'margin', who: 'NYY', have: 0, more: 0.2, secs: null, leftTxt: '~1.5 innings left', ticks: false, haveTxt: 'NYY level', spread: { d: 'n', s: 1.3 }, line: -0, dir: 'over', tick: 'win', tickWhat: 'NYY to win', tp: 1 });
check('a part-of-game moneyline carries data-tp (a level end pushes)', !!f5 && f5.d.tp === '1', f5 && f5.d);
{ const { alt, t } = at(f5, 0.02, null);
  check('…on its tick it is its own line at 0, never "−0.5" (review: "must win by 1+" when a tie pushes)', alt.own && alt.v === 0 && /Your pick's line NYY to win/.test(t), { alt, t }); }
{ const { t } = at(f5, 1.6, null);
  check('…an alt NYY −1.5 is 1.5 lower (as written) — harder (review: it read 2)', /(?:Alt|This) line NYY −1\.5/.test(t) && /this line is 1\.5 lower: harder/.test(t) && clean(t), t); }
{ const { t } = at(f5, -0.4, null);
  check('…an alt NYY +0.5 is 0.5 higher — safer (review: it read 1)', /(?:Alt|This) line NYY \+0\.5/.test(t) && /this line is 0\.5 higher: safer/.test(t), t); }
// ── the line as a whole for a moneyline: compared as −0.5, never 0 (review: "+0.3 — clear of what it needs" beside "must gain 1") ──
{ const ml3 = gaugeFor({ kind: 'margin', who: 'LIV', have: 0, more: 0.3, secs: 1800, leftTxt: '30:00 left', ticks: true, haveTxt: 'LIV level', spread: { d: 'n', s: 1.1 }, line: -0, dir: 'over', tick: 'win', tickWhat: 'LIV to win' });
  const t = text(S.popHtml(ml3.g, null, null));
  check('a moneyline\'s whole-line card: the projection +0.3 is short of a win (0.2), the To come row agrees (must gain 1)', /On track for LIV by 0\.3 — 0\.2 short of what it needs/.test(t) /* (1.69.0 (k): a margin in words as Results writes it — the user's "Yes go with the recommendation"; it was "LIV +0.3") */ && /must gain 1/.test(t) && clean(t), t); }
// ── the line as a whole for an Under: its pace is room, never "needs" (review) ──
{ const uu = gaugeFor({ kind: 'count', have: 14, more: 6, secs: 600, leftTxt: '10:00 left', ticks: true, haveTxt: 'has 14', spread: { d: 'p', l: 6 }, line: 22.5, dir: 'under' });
  uu.d.t = '1'; const t = text(S.popHtml(uu.g, { x: { proj: 20, left: 600 }, band: [17, 24] }, null));
  check('an Under\'s whole-line card: To come room for 8 more, Pace "room for 0.80 a minute · expected 0.60" — never "needs"', /To come room for 8 more · on track for 6 more/.test(t) && /Pace room for 0\.80 a minute · expected 0\.60/.test(t) && !/Pace needs/.test(t) && clean(t), t); }
// ── a gauge in an earlier reading's row (.wrow): named by that row's fold key and its own words (review: no name, lost at every re-draw) ──
{ const G = gaugeFor({ kind: 'count', have: 14, more: 9, secs: 1500, leftTxt: '25:00 left', ticks: true, haveTxt: 'has 14', spread: { d: 'p', l: 9 }, line: 22.5, dir: 'over' });
  const wrow = { querySelector: q => (q === '.rkh' ? { dataset: { k: 'e|1733350000000|P|pascal siakam|points|over|22.5' } } : q === ':scope > .dim' ? { textContent: 'Pascal Siakam Points' } : q === ':scope > b' ? { textContent: 'Over 22.5' } : null) };
  G.g.closest = q => (q === '.row, .wrow' || q === '.wrow' ? wrow : null);
  const sig = S.popSig(G.g), t = text(S.popHtml(G.g, null, null));
  check('…its signature starts with the row\'s fold key (found again after a re-draw), and the card\'s head names the pick', sig.startsWith('e|1733350000000|P|pascal siakam') && /^Pascal Siakam Points Over 22\.5/.test(t), { sig, t: t.slice(0, 80) }); }
// ── a moneyline: anywhere it amounts to its own line, the marker sits on its tick ──
{ const { alt } = at(ml, 0.3, null);
  check('a moneyline read at +0.3 (between its tick and +1) is its own line, the marker on the tick (at 0)', alt.own && alt.at === 0, alt); }

// ── a double chance (soccer): a margin above −0.5, written "RBL — a win or a draw" ──
const dc = gaugeFor({ kind: 'margin', who: 'RBL', have: 0, more: 0.3, secs: 1800, leftTxt: '30:00 left', ticks: true, haveTxt: 'RBL level', spread: { d: 'n', s: 1.2 }, line: -0.5, dir: 'over', tick: 'win or draw', tickWhat: 'RBL — a win or a draw' });
{ const { alt, t } = at(dc, -0.48, null);
  check('a double chance on its own tick reads its own words whole — "Your pick\'s line RBL — a win or a draw" (review: "RBL" alone)', alt.own && /Your pick's line RBL — a win or a draw/.test(t), t); }
{ const { t } = at(dc, 1.6, null);
  check('…its alt lines are spreads, compared with the pick in its own words', /(?:Alt|This) line RBL −1\.5/.test(t) && /Your pick RBL — a win or a draw — this line is 2 lower: harder/.test(t) && clean(t), t); }

// ── a quarter line: the gap as written, never rounded to a tenth ──
const qtr = gaugeFor({ kind: 'count', have: 1, more: 1.6, secs: 2400, leftTxt: '40:00 left', ticks: true, haveTxt: 'has 1', spread: { d: 'p', l: 1.6 }, line: 2.25, dir: 'over' });
{ const { t } = at(qtr, 4.6, null);
  check('an alt line 2.25 from a quarter line says "2.25 higher" (review: "2.3")', /(?:Alt|This) line Over 4\.5/.test(t) && /this line is 2\.25 higher: harder/.test(t) && clean(t), t); }

// ── a whole-number Under: the line itself is a push ──
const u3 = gaugeFor({ kind: 'count', have: 2, more: 0.4, secs: 1200, leftTxt: '20:00 left', ticks: true, haveTxt: 'has 2', spread: { d: 'p', l: 0.4 }, line: 3, dir: 'under' });
{ const { alt, t } = at(u3, 3.01, null);
  check('an Under 3 at 2: room for none, one more is a push (review: one more read as room)', alt.own && /room for 0 more · 1 more is a push/.test(t) && clean(t), t); }
const u3b = gaugeFor({ kind: 'count', have: 3, more: 0.4, secs: 1200, leftTxt: '20:00 left', ticks: true, haveTxt: 'has 3', spread: { d: 'p', l: 0.4 }, line: 3, dir: 'under' });
{ const { t } = at(u3b, 3.01, null), s = text(S.popHtml(u3b.g, null, null));
  check('…at 3 it is on the line — a push if no more, never "already over it" (on the bar and in the line as a whole)', /on the line — a push if no more/.test(t) && !/already over/.test(t) && /on the line — a push if no more/.test(s) && !/already over/.test(s), { t, s }); }

// ── a count has no alt line under half a point ──
const zero = gaugeFor({ kind: 'count', have: 0, more: 0.8, secs: 2400, leftTxt: '40:00 left', ticks: true, haveTxt: 'has 0', spread: { d: 'p', l: 0.8 }, line: 1.5, dir: 'over' });
{ const { alt, t } = at(zero, -3.2, null);
  check('a point left of 0 on a count reads "Over 0.5", never a negative line (review: "Over -3.5")', alt.v === 0.5 && /(?:Alt|This) line Over 0\.5/.test(t) && !/-\d|−\d/.test(t.replace(/\d+:\d+/g, '')), { alt, t }); }

// ── baseball: a gauge that doesn't tick (no clock) — no pace, the innings left in words ──
const mlb = gaugeFor({ kind: 'count', have: 4, more: 3.4, secs: null, leftTxt: '~3.5 innings left', ticks: false, haveTxt: 'has 4', spread: { d: 'p', l: 3.4 }, line: 8.5, dir: 'over' });
{ const { t } = at(mlb, 9.6, null);
  check('baseball (no clock): the alt line with the innings left in words, no pace', /(?:Alt|This) line Over 9\.5/.test(t) && /From now needs 6 more · ~3\.5 innings left/.test(t) && !/Pace/.test(t) && /On track for 7\.4 — 2\.1 short of it/.test(t) && clean(t), t); }

// ── the line as a whole (the "likely …" words): as before, and it invites moving along the bar ──
{ const t = text(S.popHtml(over.g, k0, null));
  check('the line as a whole: now, the projection against the line, the range, the line inside it, what it needs, the pace — and "move along the bar"', /Now has 5 · 34:30 left/.test(t) && /On track for 13\.1 — 2\.6 past the line/.test(t) && /Likely 10–17 \(8 times in 10\)/.test(t) && /Line 10\.5 — inside the likely range/.test(t) && /To come needs 6 more · on track for 8\.1 more/.test(t) && /Pace needs 1\.74 per 10 min · expected 2\.35/.test(t) && /move along the bar to read any point/.test(t) && clean(t), t); }

// ── gaugeOf: only the panel's own gauges (data-act="gz") and the band's words (class lb) ──
{ const fake = { closest: () => ({ dataset: { act: 'risk' }, classList: null }) }, real = { dataset: { act: 'gz' } }, inGauge = { closest: s => (s === '.lg' ? real : null) };
  const lbParent = { querySelector: s => (s === '.lg' ? real : null) }, lb = { classList: { contains: c => c === 'lb' }, parentElement: lbParent }, onWords = { closest: s => (s === '.lb' ? lb : null) };
  check('gaugeOf takes the gauge itself and the one beside a line\'s "likely …" words — never another element a click lands on', S.gaugeOf(inGauge) === real && S.gaugeOf(onWords) === real && S.gaugeOf(fake) === null && S.gaugeOf(null) === null, null); }

// ── review round 3: on a wide bar the pick's own line takes no more than the half-point lines beside it (6 px was 3 points on an NBA
//    total — the lines next to the pick could not be read) ──
{ const tot = gaugeFor({ kind: 'count', have: 110, more: 112, secs: 1440, leftTxt: '24:00 left', ticks: true, haveTxt: 'has 110', spread: { d: 'p', l: 112 }, line: 220.5, dir: 'over' });
  tot.d.a = '150'; tot.d.z = '290'; // (140 points across 240 px: 6 px ≈ 3.5 points)
  const a1 = S.popAlt(tot.g, 219.2), a2 = S.popAlt(tot.g, 221.8), a3 = S.popAlt(tot.g, 220.2), a4 = S.popAlt(tot.g, 220.9);
  check('a wide NBA total: the half-point lines beside the pick are readable (219.5, 221.5), its own line only within half a point of its tick', a1.v === 219.5 && !a1.own && a2.v === 221.5 && !a2.own && a3.own && a3.v === 220.5 && a4.own && a4.v === 220.5, { a1, a2, a3, a4 }); }
{ const sp = gaugeFor({ kind: 'margin', who: 'KC', have: 3, more: 4, secs: 1800, leftTxt: '30:00 left', ticks: true, haveTxt: 'KC up 3', spread: { d: 'n', s: 13 }, line: 7, dir: 'over', tick: 'win by 7+', tickWhat: 'KC −7 — must win by 7+' });
  sp.d.a = '-30'; sp.d.z = '40';
  const L = +sp.d.l, b1 = S.popAlt(sp.g, L - 0.4), b2 = S.popAlt(sp.g, L + 0.4), b3 = S.popAlt(sp.g, L + 0.1);
  check('a wide NFL whole-number spread: the lines half a point either side are readable, its own line only within a quarter point', !b1.own && b1.v === L - 0.5 && !b2.own && b2.v === L + 0.5 && b3.own && b3.v === L, { L, b1, b2, b3 }); }
{ const narrow = S.popAlt(over.g, 10.5 + 0.2); check('…a narrow bar still snaps within its 6 px (a fifth of a point here)', narrow.own && narrow.v === 10.5, narrow); }

// ── display only: nothing saved ──
check('reading the bar saves nothing (no stored value written)', Object.keys(S.store).every(k => k === 'settings'), Object.keys(S.store));

// review 7: a quarter line's tick sits inside a half-point cell — the line read stays on the pointer's side of the tick and the ladder only rises
{ const sweep = (G, L) => { let prev = -Infinity, ok = true, bad = null, wrongSide = 0;
    for (let px = 0; px <= W; px += 0.5) { const v = +G.d.a + (px / W) * (+G.d.z - +G.d.a), alt = S.popAlt(G.g, v), lv = alt.own ? L : alt.v;
      if (!(lv >= prev - 1e-9)) { ok = false; bad = bad || { px, v, alt, prev }; }
      if (!alt.own && (alt.v - L) * (v - L) < 0) { wrongSide++; bad = bad || { px, v, alt }; }
      prev = lv; }
    return { ok: ok && !wrongSide, bad, wrongSide }; };
  const q1 = gaugeFor({ kind: 'count', have: 1, more: 1.6, secs: 2400, leftTxt: '40:00 left', ticks: true, haveTxt: 'has 1', spread: { d: 'p', l: 1.6 }, line: 2.25, dir: 'over' });
  const q2 = gaugeFor({ kind: 'count', have: 1, more: 1.6, secs: 2400, leftTxt: '40:00 left', ticks: true, haveTxt: 'has 1', spread: { d: 'p', l: 1.6 }, line: 2.75, dir: 'over' });
  const q3 = gaugeFor({ kind: 'margin', who: 'LEC', have: 0, more: 0.3, secs: 2400, leftTxt: '40:00 left', ticks: true, haveTxt: 'LEC level', spread: { d: 'n', s: 1.2 }, line: 0.25, dir: 'over', tick: 'win', tickWhat: 'LEC −0.25' });
  const r1 = q1 && sweep(q1, 2.25), r2 = q2 && sweep(q2, 2.75), r3 = q3 && sweep(q3, 0.25);
  check('a quarter line (Over 2.25, Over 2.75, a −0.25 handicap): across the bar half a pixel at a time the line read only rises and is never on the other side of the pick\'s tick from the pointer (review 7: 6–15 px left of a 2.25 tick read "Over 2.5 … harder", its marker right of the tick)', !!r1 && r1.ok && !!r2 && r2.ok && !!r3 && r3.ok, { r1, r2, r3 });
  const pxPer = W / (+q1.d.z - +q1.d.a), left = S.popAlt(q1.g, 2.25 - 10 / pxPer);
  check('…10 px left of a 2.25 tick it reads Over 1.5 (safer), not 2.5', left.v === 1.5 && !left.own, left); }

done();
