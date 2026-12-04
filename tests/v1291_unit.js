// 1.29.1 — the gauge read as alt lines (the user, on 1.29: "a moving through the bar type of hover" — "when scrolling through the bar with
// the cursor it should show like alt line for that pick then the rest of the info on that card can stay"). The card a pointer opens on a
// live line's gauge (popHtml) through the alt line under it (popAlt), for every kind of line the gauge draws: an Over and an Under count,
// a rung ("13+"), a spread (the picked side's margin), a moneyline, a gauge that doesn't tick (baseball: no clock, no pace) — what each alt
// line needs from now, the projection and the range against it, safer or harder than the pick's own line, the pick's own line on its tick,
// whole numbers the way the tracker counts them; the line as a whole for the "likely …" words; never a %, NaN or undefined; display only
// (nothing saved). gaugeOf takes only the panel's own gauges.
const { load, check, done } = require('./_script');
const S = load(['popHtml', 'popAlt', 'gaugeHtml', 'gaugeOf', 'bandOf', 'cur', 'pop'], { settings: { minConf: 60 } });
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
const over = gaugeFor({ kind: 'count', have: 5, more: 8.1, secs: 2070, leftTxt: '34:30.0 left', ticks: true, haveTxt: 'has 5', spread: { d: 'p', l: 8.1 }, line: 10.5, dir: 'over' });
check('an Over count draws a gauge whose data the card reads (its line, direction and scale)', !!over && over.d.l === '10.5' && over.d.dr === 'over' && +over.d.z > +over.d.a, over && over.d);
const k0 = { x: { proj: 13.1, left: 2070 }, band: [10, 17] }; over.d.t = '1';
{ const { alt, t } = at(over, 6.6, k0);
  check('a point left of the line reads the half-point alt line nearest it ("Alt line Over 6.5"): needs 2 more with the time left, a pace beside the pace projected, the projection past it, the whole range clearing it, 4 lower than the pick — safer', alt.v === 6.5 && !alt.own && /Alt line Over 6\.5/.test(t) && /From now needs 2 more · 34:30\.0 left/.test(t) && /Pace needs 0\.6 per 10 min · projected 2\.3/.test(t) && /Projected 13\.1 — 6\.6 past it/.test(t) && /Likely 10–17 — the whole range clears this line \(8 times in 10\)/.test(t) && /Your pick Over 10\.5 — this line is 4 lower: safer/.test(t) && clean(t), t); }
{ const { t } = at(over, 16.9, k0);
  check('a point right of it: a harder line — needs 12 more, the projection short of it, inside the range, 6 higher', /Alt line Over 16\.5/.test(t) && /needs 12 more/.test(t) && /Projected 13\.1 — 3\.4 short of it/.test(t) && /this line is inside it/.test(t) && /this line is 6 higher: harder/.test(t) && clean(t), t); }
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
const under = gaugeFor({ kind: 'count', have: 30, more: 54, secs: 1440, leftTxt: '24:00.0 left', ticks: true, haveTxt: 'has 30', spread: { d: 'p', l: 54 }, line: 87.5, dir: 'under' });
under.d.t = '1'; const ku = { x: { proj: 84, left: 1440 }, band: [76, 92] };
{ const { t } = at(under, 90.6, ku);
  check('an Under: a higher alt line ("Alt line Under 90.5") has room for 60 more, the projection under it, 3 higher — safer', /Alt line Under 90\.5/.test(t) && /From now room for 60 more · 24:00\.0 left/.test(t) && /Projected 84 — 6\.5 under it/.test(t) && /this line is 3 higher: safer/.test(t) && !/Pace/.test(t) && clean(t), t); }
{ const { t } = at(under, 79.6, ku);
  check('…a lower one is harder, the projection over it', /Alt line Under 79\.5/.test(t) && /Projected 84 — 4\.5 over it/.test(t) && /8 lower: harder/.test(t) && clean(t), t); }
{ const { t } = at(under, 29.6, ku);
  check('…a line below what it already has is already over it', /already over it \(has 30\)/.test(t), t); }

// ── a rung: "13+" (an Over 12.5 written as a ladder rung) — the alt lines are rungs too ──
const rung = gaugeFor({ kind: 'count', have: 9, more: 5, secs: 1500, leftTxt: '25:00.0 left', ticks: true, haveTxt: 'has 9', spread: { d: 'p', l: 5 }, line: 12.5, dir: 'over', tick: '13+' });
{ const { t } = at(rung, 14.6, null);
  check('a rung pick ("13+") reads its alt lines as rungs ("Alt line 15+") and itself as "Over 13+"', /Alt line 15\+/.test(t) && /Your pick Over 13\+ — this line is 2 higher: harder/.test(t) && clean(t), t); }

// ── a spread: CLE −7.5 (the picked side's margin; the line the margin must beat: 7.5) ──
const spr = gaugeFor({ kind: 'margin', who: 'CLE', have: 5, more: 1.2, secs: 1800, leftTxt: '30:00.0 left', ticks: true, haveTxt: 'CLE up 5', spread: { d: 'n', s: 9 }, line: 7.5, dir: 'over', tick: 'win by 8+', tickWhat: 'CLE −7.5 — must win by 8+' });
spr.d.t = '1'; const ks = { x: { proj: 6.2, left: 1800 }, band: [-5, 18] };
{ const { t } = at(spr, 3.8, ks);
  check('a spread\'s alt lines are spreads for the same side ("Alt line CLE −3.5"): must win by 4+, by -1 from here (already up 5: "can be outscored by up to 1"), the projection clear of it, 4 lower — safer', /Alt line CLE −3\.5/.test(t) && /From now CLE must win by 4\+ — can be outscored by up to 1 from here · 30:00\.0 left/.test(t) && /Projected CLE \+6\.2 — 2\.7 clear of it/.test(t) && /Your pick CLE −7\.5 — must win by 8\+ — this line is 4 lower: safer/.test(t) && clean(t), t); }
{ const { t } = at(spr, -2.4, ks);
  check('…below level the alt line is a + line ("CLE +2.5": can lose by up to 2)', /Alt line CLE \+2\.5/.test(t) && /CLE can lose by up to 2/.test(t) && clean(t), t); }
{ const { t } = at(spr, 12.6, ks);
  check('…above the pick a harder spread ("CLE −12.5": must win by 13+, must outscore by 8+ from here), the projection short of it', /Alt line CLE −12\.5/.test(t) && /must win by 13\+ — must outscore the other side by 8\+ from here/.test(t) && /Projected CLE \+6\.2 — 6\.3 short of it/.test(t) && /harder/.test(t) && clean(t), t); }
{ const { alt, t } = at(spr, 7.55, ks);
  check('…on the pick\'s own tick: "Your pick\'s line CLE −7.5"', alt.own && /Your pick's line CLE −7\.5/.test(t), t); }

// ── a moneyline (a margin that must beat −0.5: win) ──
const ml = gaugeFor({ kind: 'margin', who: 'IND', have: -4, more: 1, secs: 1200, leftTxt: '20:00.0 left', ticks: true, haveTxt: 'IND down 4', spread: { d: 'n', s: 8 }, line: -0.5, dir: 'over', tick: 'win', tickWhat: 'IND to win' });
{ const { t } = at(ml, 2.6, null);
  check('a moneyline\'s alt lines are spreads ("Alt line IND −2.5": must win by 3+, must outscore by 7+ from here), harder than the pick — to win', /Alt line IND −2\.5/.test(t) && /IND must win by 3\+ — must outscore the other side by 7\+ from here/.test(t) && /Your pick IND to win — this line is 3 higher: harder/.test(t) && clean(t), t); }

// ── baseball: a gauge that doesn't tick (no clock) — no pace, the innings left in words ──
const mlb = gaugeFor({ kind: 'count', have: 4, more: 3.4, secs: null, leftTxt: '~3.5 innings left', ticks: false, haveTxt: 'has 4', spread: { d: 'p', l: 3.4 }, line: 8.5, dir: 'over' });
{ const { t } = at(mlb, 9.6, null);
  check('baseball (no clock): the alt line with the innings left in words, no pace', /Alt line Over 9\.5/.test(t) && /From now needs 6 more · ~3\.5 innings left/.test(t) && !/Pace/.test(t) && /Projected 7\.4 — 2\.1 short of it/.test(t) && clean(t), t); }

// ── the line as a whole (the "likely …" words): as before, and it invites moving along the bar ──
{ const t = text(S.popHtml(over.g, k0, null));
  check('the line as a whole: now, the projection against the line, the range, the line inside it, what it needs, the pace — and "move along the bar"', /Now has 5 · 34:30\.0 left/.test(t) && /Projected 13\.1 — 2\.6 past the line/.test(t) && /Likely 10–17 \(8 times in 10\)/.test(t) && /Line 10\.5 — inside the likely range/.test(t) && /To come needs 6 more · 8\.1 more projected/.test(t) && /move along the bar to read any point/.test(t) && clean(t), t); }

// ── gaugeOf: only the panel's own gauges (data-act="gz") and the band's words (class lb) ──
{ const fake = { closest: () => ({ dataset: { act: 'risk' }, classList: null }) }, real = { dataset: { act: 'gz' } }, inGauge = { closest: s => (s === '.lg' ? real : null) };
  const lbParent = { querySelector: s => (s === '.lg' ? real : null) }, lb = { classList: { contains: c => c === 'lb' }, parentElement: lbParent }, onWords = { closest: s => (s === '.lb' ? lb : null) };
  check('gaugeOf takes the gauge itself and the one beside a line\'s "likely …" words — never another element a click lands on', S.gaugeOf(inGauge) === real && S.gaugeOf(onWords) === real && S.gaugeOf(fake) === null && S.gaugeOf(null) === null, null); }

// ── display only: nothing saved ──
check('reading the bar saves nothing (no stored value written)', Object.keys(S.store).every(k => k === 'settings'), Object.keys(S.store));
done();
