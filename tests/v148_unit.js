// 1.48 — combos: one leg a player, spread over the players; their chances live (the demon's too).
//   §1 (the user: "For combos try not to use the same players for all cause if one misses all of them misses") — no combo the panel
//      suggests holds two legs of one player (as the demon takes him); its cards spread over the players: a card holds a player a card
//      before it holds only when nothing at your bar does without him (fewer repeats than main's on every fixture); your own combo may
//      take a second leg of a player — the builder says what that means.
//   §2 (the user: "have the percentages live for the combos same thing with demon") — during the game each leg shows its chance now (the
//      number its card shows on Live — liveOf), the combo's together is counted again from them in the reading's own simulation: at
//      tip-off they ARE the chances read (live0 stamped as readingSteps stamps it), the demon's too (demon.p0 since 1.48; before it, from
//      its regular line); mid-game a won leg counts as in, a lost one makes it 0, together never above its least likely open leg; the
//      lines under Top picks the same; none before the game or after it; a reading without its simulation multiplies, moved by its lift.
//   node tests/v148_unit.js
const { load, check, done } = require('./_script');
require('./_script').always.noCnt = 1; // (1.84.62: the panel's own counts at their measured spread are tests/v237_spread_unit.js's; the demons here were laid out with the older chances)
const { execFileSync } = require('child_process'), path = require('path'), fs = require('fs'), os = require('os');

const T = 60;
const NAMES = ['sgpBuild', 'sgpRow', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'predHtml', 'settings', 'sgpShown', 'sgpNow', 'sgpLegNow', 'sgpSimFor', 'sgpDemonP0',
  'stampLive0', 'startFrac', 'liveOf', 'onClick', 'sgpLoad', 'fracLeftRaw', 'goalCurve', 'sgpPlayerOf', 'sgpDemonPinned'];
const mkStore = () => ({ settings: { totalsHigh: false, minConf: T, learn: true } });
const S0 = load(NAMES, mkStore());
const { FX, moment, build } = require('./_sgp_fx')(S0, T);
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const odd = h => /NaN|undefined|\[object|Infinity/.test(String(h));
const deep = x => JSON.parse(JSON.stringify(x));
const refsOf = x => (x.legs || []).map(l => (typeof l === 'string' ? l : l.ref));
const playerOf = (rec, ref) => { const z = S0.sgpRow(rec, ref); return z && z[1] ? z[0].player : null; };
const SPORTS = ['nba', 'nfl', 'nhl', 'mlb', 'soccer'];
/** A pre-game reading as readingSteps saves it: the combos built, every pick's live0 stamped where the tracker first sees the game. */
function preOf(X, sport) {
  const m = moment(FX[sport]()), g0 = { ...m.game, fracKnown: X.startFrac(sport) }, b = build(X, m, { g0 }), rec = { ...deep(b.saved), kind: 'pre', bar: T, sport, at: Date.now() - 600000 };
  X.stampLive0(rec.pred, rec, g0, null); if (rec.gen) X.stampLive0(X.genPred(rec.gen), rec, g0, null);
  return { rec, m };
}
const GAME = { nba: { period: 1, periodName: '1st', timeRemainingMinutes: 12, timeRemainingSeconds: 0 }, nfl: { period: 1, periodName: '1st', timeRemainingMinutes: 15, timeRemainingSeconds: 0 }, nhl: { period: 1, periodName: '1st', timeRemainingMinutes: 20, timeRemainingSeconds: 0 },
  mlb: { period: 1, periodName: 'Top 1st' }, soccer: { period: 1, periodName: '1st Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0 } };
const KEYS = { nba: ['BOS', 'DAL'] };
/** The game on screen: the reading's game live at tip-off (every player in Real's box at 0), or the fixture's moment f of regulation left. */
function screen(X, sport, rec, fLeft = null) {
  const f = FX[sport]();
  let game, box, tb, per;
  if (fLeft == null) {
    game = { id: 7, sport, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: f.A }, homeTeam: { id: 2, key: f.H }, seasonType: 'regular', awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() - 30e3).toISOString(), ...GAME[sport] };
    const zero = pl => ({ player: { displayName: pl.player }, teamId: f.names.a.includes(pl.team) ? 1 : 2, statValues: pl.stats.filter(s => s.stat !== 'min' && s.stat !== 'ip').map(s => ({ label: s.stat, value: s.stat === '3fg' ? '0/0' : '0' })).concat([{ label: 'min', value: '0' }]) });
    box = rec.pred.player_projections.map(zero); const z0 = sport === 'nba' ? ['reb', 'ast', 'to', 'stl', 'blk'].map(label => ({ label, value: '0' })).concat([{ label: '3fg', value: '0/0' }, { label: 'fts', value: '0/0' }]) : []; tb = [{ teamId: 1, statValues: z0 }, { teamId: 2, statValues: z0 }] /* (a side's counts at 0 too: since R-065 the demon of this reading holds two of them) */; per = [];
  } else {
    const m = moment(f, fLeft); game = { ...m.game, dateTime: new Date(Date.now() - 3600e3).toISOString() }; box = m.box; tb = m.tb; per = m.per;
  }
  Object.assign(X.cur, { sport, key: `${sport}:7`, gameId: 7, game, gameAt: Date.now(), data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: box, liveTeamBox: tb, livePeriods: per, boxAt: Date.now() });
  X.view.lmode = 'pre'; X.view.tab = 'sgp'; X.view.userTab = true;
  return String(X.predHtml());
}
const cards = h => String(h).split('<div class="best sgp').slice(1).map(c => '<div class="best sgp' + c.split(/<div class="(?:best sgp|sec)/)[0]);
const headOf = c => strip((/<div class="h">[^]*?<\/div>/.exec(c) || [''])[0]);
const legNums = c => [...c.matchAll(/<span class="conf [^"]*"(?: data-sgl="[^"]*")?(?: title="Its chance now — read at (\d+)%")?>(\d+)%/g)].map(m => ({ now: +m[2], read: m[1] != null ? +m[1] : null }));

(async () => {
  // ── 1. one leg a player ─────────────────────────────────────────────────────────────────────────────────
  {
    const OLD = (() => { try { return execFileSync('git', ['show', 'origin/main:real-predictor.user.js'], { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } })();
    const oldFile = OLD && /@version\s+1\.47\./.test(OLD) ? path.join(os.tmpdir(), `rp_main147_${process.pid}.user.js`) : null; if (oldFile) fs.writeFileSync(oldFile, OLD);
    const Xo = oldFile ? load(NAMES.filter(n => !/^(sgpNow|sgpLegNow|sgpDemonP0|sgpPlayerOf)$/.test(n)), mkStore(), { file: oldFile }) : null, FXo = Xo ? require('./_sgp_fx')(Xo, T) : null;
    let within = [], fewer = 0, more = [];
    for (const sport of SPORTS) {
      const m = moment(FX[sport]()), b = build(S0, m), rec = b.saved;
      for (const x of rec.sgp.list || []) { const ps = refsOf(x).map(r => playerOf(rec, r)).filter(Boolean); if (new Set(ps).size !== ps.length) within.push(`${sport} ${x.id}`); }
      if (!Xo) continue;
      const bo = FXo.build(Xo, FXo.moment(FXo.FX[sport]())), ro = bo.saved;
      const reps = (r, X) => { const S = X.sgpShown(r), seen = new Map(); let n = 0; for (const x of [...S.best, ...S.under]) for (const p of new Set(refsOf(x).map(z => playerOf(r, z)).filter(Boolean))) { if (seen.has(p)) n++; seen.set(p, 1); } return n; };
      const nNew = reps(rec, S0), nOld = reps(ro, Xo); if (nNew < nOld) fewer++; if (nNew > nOld) more.push(`${sport} ${nNew} > ${nOld}`);
    }
    check('no combo the panel suggests holds two legs of one player — every pool, every sport (as the demon takes him)', !within.length, within);
    if (Xo) check('…and the cards spread over the players: no sport has more repeats of a player across the cards shown than 1.47 had, and some have fewer', !more.length && fewer >= 1, { fewer, more });
    else check('(main not at 1.47 here — the cards against 1.47 skipped)', true);
    // the rule in isolation: a later card shares a player only when nothing at your bar does without him
    {
      const m = moment(FX.nba()), b = build(S0, m), rec = b.saved, yes = (rec.sgp.list || []).filter(x => x.y && (x.w === 'best' || x.w === 'under')).sort((p, q) => p.size - q.size);
      const used = new Set(); let ok = true;
      for (const x of yes) { const ps = refsOf(x).map(r => playerOf(rec, r)).filter(Boolean); if (ps.some(p => used.has(p)) && x.w === 'best') { const sim = S0.sgpSimFor(rec); ok = ok && !!sim; } ps.forEach(p => used.add(p)); }
      check('…a card that shares a player is one with nothing fresh at your bar (the NBA fixture has four players: Best 3 can\'t be made without Best 2\'s)', ok, yes.map(x => `${x.w}${x.size}:${refsOf(x).map(r => playerOf(rec, r) || 'team').join(',')}`));
    }
    // your own combo may take him twice — said so
    {
      const X = load(NAMES, mkStore()), { rec } = preOf(X, 'nba');
      const byP = new Map(); for (const r of rec.sgp.ok) { const p = playerOf(rec, r); if (p) { if (!byP.has(p)) byP.set(p, []); byP.get(p).push(r); } }
      const two = [...byP.values()].find(v => v.length >= 2 && v.filter(r => S0.sgpRow(rec, r)).length >= 2 && new Set(v.map(r => rec.sgp.leg[r] && S0.sgpRow(rec, r)[0].market)).size >= 2);
      screen(X, 'nba', rec); X.cur.game = { ...X.cur.game, status: 'scheduled', dateTime: new Date(Date.now() + 3 * 3600e3).toISOString() }; X.view.tab = 'team'; String(X.predHtml());
      const tap = (act, data = {}) => X.onClick({ target: { closest: () => ({ dataset: { act, ...data }, closest: () => null, getAttribute: k => data[k] ?? null }) } });
      if (two) {
        const mk = () => (X.view.sgpMsg ? X.view.sgpMsg.list.map(z => strip(z.html)).join(' ') : '');
        tap('sgpAdd', { r: two[0] }); const m1 = mk(); tap('sgpAdd', { r: two.find(r => S0.sgpRow(rec, r)[0].market !== S0.sgpRow(rec, two[0])[0].market) }); const m2 = mk();
        const st = X.sgpLoad(), c = st.combos.find(z => z.id === st.open);
        check('your own combo: a second leg of one player is added (your choice) — and the builder says so: "both … — an off night for him and both miss"', !!c && c.legs.length === 2 && /are both .+'s — an off night for him and both miss\. The panel's own combos take one leg a player\./.test(m2) && !/off night/.test(m1), { m1, m2, legs: c && c.legs.length });
      } else check('(no player with two legs in the NBA fixture — the builder\'s words unchecked)', false, [...byP]);
    }
  }

  // ── 2. live chances ────────────────────────────────────────────────────────────────────────────────────
  {
    // tip-off: each chance now IS the chance read — every card, every sport
    const bad = [], sports = [], unpriced = [];
    for (const sport of SPORTS) {
      const X = load(NAMES, mkStore()), { rec } = preOf(X, sport), h = screen(X, sport, rec), cs = cards(h).filter(c => /· together/.test(c));
      let n = 0;
      for (const c of cs) {
        const hd = headOf(c), m = /together (\d+)% now(?: \(about 1 in \d+\))? · read at (\d+)%/.exec(hd);
        // (no "now" only where a leg can't be priced yet — its numbers as read, as the Live cards' "as read": the fixture's baseball box)
        if (!m) { if (!/Your combo/.test(hd) && !legNums(c).some(l => l.read == null)) bad.push(`${sport}: no "now" — ${hd.slice(0, 90)}`); else unpriced.push(sport); continue; }
        n++; if (Math.abs(+m[1] - +m[2]) > 2) bad.push(`${sport}: together ${m[1]} vs read ${m[2]} — ${hd.slice(0, 60)}`);
        for (const l of legNums(c)) if (l.read != null && Math.abs(l.now - l.read) > 2) bad.push(`${sport}: leg ${l.now} vs read ${l.read} — ${hd.slice(0, 40)}`);
      }
      sports.push(`${sport}:${n}`); if (odd(h)) bad.push(`${sport}: NaN / undefined`);
    }
    check('tip-off (0-0, every player in Real\'s box at 0): every combo card says "together N% now · read at M%" and N is M — its legs\' chances now are the chances read (1.21\'s anchor), every sport (a card with a leg the tracker can\'t price yet keeps its numbers as read)', !bad.length && sports.filter(z => +z.split(':')[1] >= 2).length >= 4, { bad: bad.slice(0, 8), sports, unpriced });
    // the demon at tip-off: its own price at the reading's moment (p0, kept since 1.48), else from its regular line (a reading before 1.48)
    {
      const X = load(NAMES, mkStore()), { rec } = preOf(X, 'nba'), dm = (rec.sgp.demon || [])[0], dls = Object.values(rec.sgp.dl || {});
      check('the demon\'s lines carry their own price at the reading\'s moment (demon.p0)', !!dm && dls.length >= 2 && dls.every(d => Number.isFinite(+d.t.demon.p0)), dls.map(d => d.t.demon));
      screen(X, 'nba', rec);
      const nowC = X.sgpNow(rec, dm);
      check('…at tip-off its legs\' chances now are the chances read, and so is its together', !!nowC && nowC.c != null && Math.abs(nowC.c - dm.c) <= 2 && nowC.legs.every(l => l.p != null && Math.abs(100 * l.p - rec.sgp.leg[l.ref].c) <= 2), nowC && { c: nowC.c, read: dm.c, legs: nowC.legs.map(l => [l.ref, Math.round(100 * l.p), rec.sgp.leg[l.ref].c]) });
      const old = deep(rec); for (const d of Object.values(old.sgp.dl)) delete d.t.demon.p0;
      X.cur.data = old; X.cur.preds = { pre: old, live: null, half: null, live2: null };
      const p0s = Object.entries(old.sgp.dl).map(([r, d]) => [r, X.sgpDemonP0(old, d.t.demon, old.sgp.leg[r].c), rec.sgp.dl[r].t.demon.p0]);
      const nowO = X.sgpNow(old, old.sgp.demon[0]);
      check('…a demon from before 1.48 (no p0): its price at the moment worked out from its regular line — close to the stamped one — and its chances at tip-off the chances read', p0s.every(([, a, b]) => a != null && Math.abs(a - b) <= 8) && !!nowO && nowO.c != null && Math.abs(nowO.c - dm.c) <= 3, { p0s, c: nowO && nowO.c, read: dm.c });
      const h = screen(X, 'nba', rec), dc = cards(h).find(c => /class="fire"/.test(c)) || '', hd = headOf(dc);
      check('…its card: "together N% now (about 1 in K) · read at M%", in its grade\'s colour, its legs\' numbers live', /Demon combo · \d legs · together \d+% now \(about 1 in \d+\) · read at \d+%/.test(hd) && /data-sgn="\d+"/.test(dc) && /data-sgo="\d+"/.test(dc) && legNums(dc).filter(l => l.read != null).length >= 2, hd);
    }
    // mid-game: each leg's number is the Live card's (liveOf); a won leg counts as in; together never above the least likely open leg
    {
      const X = load(NAMES, mkStore()), { rec } = preOf(X, 'nba'), h = screen(X, 'nba', rec, 0.375), cs = cards(h).filter(c => /together (\d+%|under 1%) now/.test(headOf(c)));
      const probs = [];
      for (const x of [...X.sgpShown(rec).best, ...X.sgpShown(rec).under, ...(rec.sgp.demon || [])]) {
        const nw = X.sgpNow(rec, x); if (!nw || nw.c == null) continue;
        for (const l of nw.legs) { if (l.done) continue; const z = X.sgpRow(rec, l.ref); if (z && !z[0].demon) { const st = X.liveOf(z[0], z[1], rec); if (!st || Math.abs(st.p - l.p) > 1e-9) probs.push(`${l.ref}: ${l.p} vs the Live card's ${st && st.p}`); } }
        const open = nw.legs.filter(l => !l.done); if (open.length && nw.c > 100 * Math.min(...open.map(l => l.p)) + 0.6) probs.push(`${x.id}: together ${nw.c.toFixed(1)} above its least likely leg`);
        if (nw.legs.some(l => l.done === 'won') && open.length === 1 && Math.abs(nw.c - 100 * open[0].p) > 0.6) probs.push(`${x.id}: one leg open — together ${nw.c} should be its ${100 * open[0].p}`);
      }
      check('mid-game (the 3rd quarter): every leg\'s chance now is the number its card shows on Live (liveOf); together never above its least likely open leg; with one leg open, that leg\'s chance', cs.length >= 2 && !probs.length && !odd(h), { cards: cs.length, probs: probs.slice(0, 6) });
      const won = cs.find(c => /<span class="res win">✓<\/span>/.test(c)) || '';
      check('…a leg already won shows ✓ (its read number beside it, no "now")', !won || /✓<\/span>[^]*?<span class="conf g-[a-f]">\d+%<\/span>/.test(won), headOf(won));
      const ht = (() => { X.view.tab = 'team'; return String(X.predHtml()); })(), tz = (ht.match(/<div class="sgpteaser">.*?<\/div>/g) || []).map(z => strip(z).replace(/ :/g, ':'));
      check('…the lines under Top picks: "Best combo: w of n in · together N% now", the demon\'s "… · together N% now (about 1 in K)"', tz.some(z => /^Best combo: \d of \d in · together (\d+%|under 1%) now · Combos ›$/.test(z)) && !tz.some(z => /together 0% now|1 in 10000/.test(z)) && tz.some(z => /^Demon combo: \d of \d in · together (\d+%|under 1%) now( \(about 1 in \d+\))? · See it ›$/.test(z)), tz);
      const sx = (() => { X.view.tab = 'sgp'; return strip(X.predHtml()); })();
      check('…and the tab says the chances run live: "During the game each leg shows its chance now — the number its card shows on Live"', /During the game each leg shows its chance now — the number its card shows on Live — and together is counted again from them\./.test(sx), sx.slice(0, 500));
    }
    // a leg lost: the combo's together is 0 — an Under on the game's total the score has passed, in the first sport whose reading has one
    {
      let got = null;
      for (const sport of SPORTS) {
        const X = load(NAMES, mkStore()), { rec } = preOf(X, sport); screen(X, sport, rec, 0.5);
        const pk = z => String(z.promoted ? z.alt_pick || z.alt_line || '' : z.pick || '');
        const under = rec.sgp.ok.find(r => { const z = X.sgpRow(rec, r); return z && !z[1] && (!z[0].counts || z[0].counts === 'score') && /under/i.test(pk(z[0])) && /total/i.test(z[0].market) && !/team|half|quarter|period|inning|1st|2nd|corner|card|shot/i.test(z[0].market) && !/\b[A-Z]{2,4}\b/.test(pk(z[0]).replace(/Under/i, '')); });
        const other = under && rec.sgp.ok.find(r => r !== under && X.sgpRow(rec, r) && !X.sgpRow(rec, r)[1]);
        if (!under || !other) continue;
        const ln = +pk(X.sgpRow(rec, under)[0]).match(/\d+(\.\d+)?/)[0];
        X.cur.game = { ...X.cur.game, awayTeamScore: Math.ceil(ln / 2) + 3, homeTeamScore: Math.ceil(ln / 2) + 3 };
        got = { sport, under, line: ln, nw: X.sgpNow(rec, { legs: [under, other], lift: 1 }) }; break;
      }
      check('a combo with a leg lost (an Under on the game\'s total the score has passed): together 0', !!got && got.nw && got.nw.c === 0 && got.nw.done === 'lost', got && { sport: got.sport, under: got.under, line: got.line, c: got.nw && got.nw.c, legs: got.nw && got.nw.legs.map(l => [l.ref, l.done]) });
    }
    // before the game and after it: as read
    {
      const X = load(NAMES, mkStore()), { rec } = preOf(X, 'nba'); screen(X, 'nba', rec);
      X.cur.game = { ...X.cur.game, status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString() };
      const hp = String(X.predHtml());
      X.cur.game = { ...X.cur.game, status: 'closed', isClosed: true, period: 4, timeRemainingMinutes: 0, timeRemainingSeconds: 0, gameEndDateTime: new Date().toISOString() };
      const hf = String(X.predHtml());
      check('before the game and after it: no "now" — the chances as read', !/\d+% now/.test(strip(hp)) && !/\d+% now/.test(strip(hf)) && /together \d+%/.test(strip(hp)), [strip(hp).slice(0, 200)]);
    }
    // without the reading's simulation (a frozen copy, a reading reviewed): the legs multiplied, moved by the combo's lift
    {
      const X = load(NAMES, mkStore()), { rec } = preOf(X, 'nba'); screen(X, 'nba', rec, 0.375);
      const x = X.sgpShown(rec).best.find(z => z.size >= 2), noPrep = { ...deep(rec), at: rec.at + 1 }; noPrep.sgp.prep = null;
      const nw = X.sgpNow(noPrep, x), open = nw ? nw.legs.filter(l => !l.done) : [];
      const want = open.length ? Math.min(100 * Math.min(...open.map(l => l.p)), 100 * open.reduce((m, l) => m * l.p, 1) * (open.length === refsOf(x).length ? x.lift : 1)) : null;
      check('a reading without its simulation: the legs\' chances now multiplied, moved by how they moved together when read, never above the least likely', !!nw && (nw.c == null || want == null || Math.abs(nw.c - want) < 1e-6), nw && { c: nw.c, want });
    }
    // a long shot still alive is never "0%" (the NBA fixture's demon at the 3rd quarter: a leg the tracker prices at 0)
    {
      const X = load(NAMES, mkStore()), { rec } = preOf(X, 'nba'); screen(X, 'nba', rec, 0.375);
      // (1.69.0 (a): the fixture's box rows carry a display name only, which findBox could not read before 1.69.0 — the leg priced at 0 was
      //  a player "not in the box". Now the box is read, the long shot is made real: the first prop leg's player has nothing yet in the 3rd.)
      { const pl = new Set(); for (const d of rec.sgp.demon) for (const ref of refsOf(d)) { const z = X.sgpRow(rec, ref); if (z && z[1]) { pl.add(z[0].player); break; } } // (of each of its demons: since R-065 it has two, and the page shows the likelier)
        X.cur.liveBox = X.cur.liveBox.map(b => (pl.has(b.player?.displayName) ? { ...b, statValues: b.statValues.map(v => (v.label === 'min' ? v : { ...v, value: v.label === '3fg' ? '0/0' : '0' })) } : b)); X.cur.boxAt = Date.now() + 5; }
      const h = String(X.predHtml()), dc = cards(h).find(c => /class="fire"/.test(c) && /under 1%/.test(strip(c))) || cards(h).find(c => /class="fire"/.test(c)) || ''; // (the reading's demons can be two)
      const nw = X.sgpNow(rec, rec.sgp.demon.find(d => new RegExp(`read at ${Math.round(d.c)}%`).test(headOf(dc))) || rec.sgp.demon[0]);
      check('a long shot still alive is "under 1%", never "0%" — the combo and each leg (only a leg lost makes it 0), no "about 1 in 10000" beside it', !!nw && nw.c > 0 && !nw.legs.some(l => l.p === 0) && /under 1%/.test(strip(dc)) && !/\b0% now|1 in 10000/.test(strip(dc)) && !/>0%</.test(dc), { c: nw && nw.c, head: headOf(dc) });
    }
  }

  // ── 3. more filter chips under the search bar (the user: "can we get more filter list for the bottom of the search bar?") ─────────────────
  {
    const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 44, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
      addEventListener(t, f) { (this.ls = this.ls || []).push([t, f]); }, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
    let root0 = null; const doc = { createElement: () => ({ attachShadow: () => root0, remove() {} }), documentElement: { contains: () => false, appendChild() {} } }; root0 = mkEl();
    const F = load(['predHtml', 'cur', 'view', 'render', 'mount', 'onClick', '~ui', 'findChipsHtml', 'CSS'], { settings: { totalsHigh: false, minConf: 60, auto: true, learn: true, dailyBudget: 3, open: true } }, { doc, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });
    const names = { a: ['BOS', 'Celtics', 'Boston Celtics', 'Boston'], h: ['DAL', 'Mavericks', 'Dallas Mavericks', 'Dallas'] };
    const Tp = (market, pick, confidence, team) => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a', risk: 'GAME: x', risk_clear: 70 });
    const Pp = (player, market, line, pick, confidence) => ({ player, market, line: String(line), pick, projection: +line + (pick === 'over' ? 2 : -2), confidence, reason: 'r', against: 'a', risk: 'FORM: y', risk_clear: 70 });
    const rec = { at: Date.now() - 20 * 60000, ver: 'test', kind: 'pre', sport: 'nba', label: 'BOS @ DAL', names, bar: 60, live: null,
      pred: { summary: 's', winner: { team: 'BOS', win_probability: 64, projected_score: 'BOS 112 - DAL 108' }, projected_points: { away: 112, home: 108 },
        team_picks: [Tp('Spread', 'BOS -2.5', 72, 'BOS'), Tp('Total Points', 'Over 214.5', 68, 'game'), Tp('DAL Team Total', 'Under 105.5', 66, 'DAL'), Tp('BOS Team Total', 'Over 108.5', 82, 'BOS'), Tp('Moneyline', 'BOS', 91, 'BOS')],
        player_props: [Pp('Jaylen Brown', 'Points', 24.5, 'over', 70), Pp('Jaylen Brown', 'Rebounds', 5.5, 'over', 66), Pp('Luka Doncic', 'Points', 30.5, 'over', 82), Pp('Luka Doncic', 'Assists', 8.5, 'under', 64), Pp('Kyrie Irving', 'Assists', 5.5, 'over', 91), Pp('Derrick White', 'Rebounds', 4.5, 'under', 61)],
        player_projections: [{ player: 'Jaylen Brown', team: 'BOS', stats: [] }, { player: 'Luka Doncic', team: 'DAL', stats: [] }, { player: 'Kyrie Irving', team: 'DAL', stats: [] }, { player: 'Derrick White', team: 'BOS', stats: [] }],
        period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'], poll_picks: [] } };
    const put = (tab, q = '') => { Object.assign(F.cur, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: null, sport: 'nba', phase: 'done', key: 'nba:9' }); Object.assign(F.view, { lmode: 'pre', tab, userTab: true, find: q, settings: false, record: false, diag: false, board: false, open: true }); };
    const rows = (tab, q) => { put(tab, q); return (String(F.predHtml()).match(/<div class="row (?:e|s)-/g) || []).length; };
    F.mount(); const ui = F.ui;
    ui.fc.querySelectorAll = sel => { const m = /data-g="([^"]+)"/.exec(sel); return [...ui.fc.innerHTML.matchAll(/<button[^>]*data-q="([^"]*)" data-g="([^"]*)"/g)].filter(x => !m || x[2] === m[1]).map(x => ({ dataset: { q: x[1], g: x[2] } })); };
    const chips = tab => { put(tab, F.view.find); F.render(); return [...ui.fc.innerHTML.matchAll(/<button class="(on)?" data-act="findSet" data-q="([^"]*)" data-g="([^"]*)">/g)].map(m => ({ q: m[2], g: m[3], on: !!m[1] })); };
    put('props'); F.view.find = '';
    const cP = chips('props'), cT = chips('team');
    const has = (L, q, g) => L.some(c => c.q === q && c.g === g);
    check('Props: each side, the markets held most (Points, Assists, Rebounds), the players with the most lines (by their whole names), Over and Under, 70%+ / 80%+ / 90%+ — each in its group',
      has(cP, 'BOS', 'side') && has(cP, 'DAL', 'side') && ['Points', 'Assists', 'Rebounds'].every(q => has(cP, q, 'mk')) && has(cP, 'Jaylen Brown', 'pl') && has(cP, 'Luka Doncic', 'pl') && !cP.some(c => /Irving/.test(c.q)) && has(cP, 'Over', 'dir') && has(cP, 'Under', 'dir') && ['70%+', '80%+', '90%+'].every(q => has(cP, q, 'pct')), cP.map(c => `${c.q}/${c.g}`));
    check('Team picks: the markets with the sides\' names taken out ("BOS Team Total" and "DAL Team Total" → one "Team Total" chip), Over / Under, the chances — no player chips',
      has(cT, 'Team Total', 'mk') && !cT.some(c => /BOS Team|DAL Team/.test(c.q)) && has(cT, 'Over', 'dir') && has(cT, 'Under', 'dir') && !cT.some(c => c.g === 'pl'), cT.map(c => `${c.q}/${c.g}`));
    const empty = [...cP.map(c => ['props', c.q]), ...cT.map(c => ['team', c.q])].filter(([tab, q]) => !rows(tab, q));
    check('…every chip finds something on its tab (built from the rows the tab draws)', !empty.length, empty);
    const tap = (q, g) => { F.onClick({ target: { closest: sel => (sel === '[data-tab],[data-act],[data-which]' ? { dataset: { act: 'findSet', q, g } } : null) } }); chips('props'); return F.view.find; };
    put('props'); F.view.find = ''; chips('props');
    const seq = [tap('BOS', 'side'), tap('Over', 'dir'), tap('DAL', 'side'), tap('80%+', 'pct'), tap('90%+', 'pct'), tap('Over', 'dir'), tap('Points', 'mk'), tap('Assists', 'mk')];
    check('chips of different groups go together, one of the same group takes the other\'s place, tapped again one leaves: BOS → BOS Over → Over DAL → +80%+ → 90%+ in its place → Over leaves → Points → Assists in its place',
      JSON.stringify(seq) === JSON.stringify(['BOS', 'BOS Over', 'Over DAL', 'Over DAL 80%+', 'Over DAL 90%+', 'DAL 90%+', 'DAL 90%+ Points', 'DAL 90%+ Assists']), seq);
    const lit = chips('props').filter(c => c.on).map(c => c.q);
    check('…the chips in the box are lit (DAL, 90%+, Assists), the rows the ones every chip asks for', JSON.stringify(lit.sort()) === JSON.stringify(['90%+', 'Assists', 'DAL']) && rows('props', F.view.find) === 1, { lit, n: rows('props', F.view.find) });
    F.view.find = 'irving'; chips('props'); const t2 = tap('BOS', 'side');
    check('…a chip joins what was typed (irving + BOS → "irving BOS")', t2 === 'irving BOS', t2);
    { // (the review) a lit chip inside a longer lit one; "Jr."; Over vs Overtime; the parts' own words; a least chance only where a row shows it
      const rec2 = { ...rec, pred: { ...rec.pred, team_picks: [Tp('BOS Team Total Points', 'Over 108.5', 82, 'BOS'), Tp('DAL Team Total Points', 'Under 105.5', 66, 'DAL'), Tp('Total Points', 'Over 214.5', 68, 'game'), Tp('Total Points', 'Under 230.5', 77, 'game'),
        Tp('1st Half Total', 'Over 108.5', 70, 'game'), Tp('1st Half Total', 'Under 120.5', 71, 'game'), Tp('2nd Half Total', 'Over 101.5', 72, 'game'), Tp('2nd Half Total', 'Under 125.5', 73, 'game'), Tp('Overtime', 'No', 88, 'game')],
        player_props: [Pp('Jaren Jackson Jr.', 'Points', 18.5, 'over', 70), Pp('Jaren Jackson Jr.', 'Blocks', 1.5, 'over', 66), Pp('Gary Trent Jr.', 'Points', 12.5, 'over', 64), Pp('Gary Trent Jr.', 'Threes', 2.5, 'over', 62)] } };
      const put2 = (tab, q = '') => { Object.assign(F.cur, { data: rec2, preds: { pre: rec2, live: null, half: null, live2: null }, game: null, sport: 'nba', phase: 'done', key: 'nba:10' }); Object.assign(F.view, { lmode: 'pre', tab, userTab: true, find: q, settings: false, record: false, diag: false, board: false, open: true }); };
      const ch2 = tab => { put2(tab, F.view.find); F.render(); return [...ui.fc.innerHTML.matchAll(/<button class="(on)?" data-act="findSet" data-q="([^"]*)" data-g="([^"]*)">/g)].map(m => ({ q: m[2], g: m[3], on: !!m[1] })); };
      const tap2 = (q, g, tab = 'team') => { F.onClick({ target: { closest: sel => (sel === '[data-tab],[data-act],[data-which]' ? { dataset: { act: 'findSet', q, g } } : null) } }); ch2(tab); return F.view.find; };
      put2('team'); F.view.find = ''; const t0 = ch2('team');
      check('…the parts keep their own words — "1st Half Total" and "2nd Half Total" two chips, never one "Half Total"; "Team Total Points" with the sides\' names out', has(t0, '1st Half Total', 'mk') && has(t0, '2nd Half Total', 'mk') && !has(t0, 'Half Total', 'mk') && has(t0, 'Team Total Points', 'mk'), t0.map(c => c.q));
      const a1 = tap2('Team Total Points', 'mk'), lit1 = ch2('team').filter(c => c.on).map(c => c.q), a2 = tap2('Total Points', 'mk'), a3 = tap2('Total Points', 'mk');
      check('…a lit "Team Total Points" never lights "Total Points" too; tapping that one puts it in its place, again takes it out — no stray "Team" left', a1 === 'Team Total Points' && JSON.stringify(lit1) === JSON.stringify(['Team Total Points']) && a2 === 'Total Points' && a3 === '', { a1, lit1, a2, a3 });
      put2('team', 'Over'); const ovRows = String(F.predHtml());
      check('…"Over" finds the Overs — never "Overtime: No"', !/Overtime/.test(strip(ovRows).replace(/No team pick matches.*/, '')) && rows('team', 'Over') >= 1, strip(ovRows).slice(0, 300));
      put2('props'); F.view.find = ''; const p0 = ch2('props');
      check('…a player\'s chip is his name without "Jr." — never a "Jr." chip that finds two players', has(p0, 'Jaren Jackson', 'pl') && has(p0, 'Gary Trent', 'pl') && !p0.some(c => /^jr\.?$/i.test(c.q)), p0.map(c => c.q));
      check('…a least chance only where a row shows it (no row at 90%+ here: no 90%+ chip)', !has(p0, '90%+', 'pct') && has(p0, '70%+', 'pct'), p0.filter(c => c.g === 'pct').map(c => c.q));
    }
    check('the chips sit on one row that scrolls sideways (the wheel over it scrolls it along)', /\.find \.fc \{ flex-wrap: nowrap; overflow-x: auto;/.test(F.CSS) && (ui.fc.ls || []).some(([t]) => t === 'wheel'), (ui.fc.ls || []).map(x => x[0]));
  }

  // ── 4. the Results page: nothing "by the box" for an in-game reading (the user: "on results page dont show live by the box section") ────────
  {
    const R = load(['predHtml', 'cur', 'view'], { settings: { totalsHigh: false, minConf: 60, learn: true, apiKey: 'sk-ant-x', dailyBudget: 3 } });
    const names = { a: ['BOS'], h: ['DAL'] }, base = { ver: 'test', sport: 'nba', label: 'BOS @ DAL', names, bar: 60, ended: true,
      pred: { summary: 's', winner: { team: 'BOS', win_probability: 64 }, projected_points: { away: 112, home: 108 }, team_picks: [{ market: 'Spread', pick: 'BOS -2.5', confidence: 72, team: 'BOS', reason: 'r', against: 'a' }], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], key_factors: [], risks: [], poll_picks: [] } };
    const se = (w, l) => ({ at: Date.now(), firm: true, shown: { w, l, p: 0, bar: 60 }, final: { away: 110, home: 104 }, picks: [{ ref: 'T1', done: 'won' }] });
    const pre = { ...base, kind: 'pre', at: Date.now() - 5 * 3600e3, live: null, settled: se(5, 2) }, live = { ...base, kind: 'live', at: Date.now() - 3 * 3600e3, live: { away: 50, home: 48, period: 2 }, frac: 0.5, fracRaw: 0.5, settled: se(3, 1) };
    const fin = { id: 9, sport: 'nba', status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 110, homeTeamScore: 104, awayTeamId: 1, homeTeamId: 2 };
    const draw = (data, preds) => { Object.assign(R.cur, { data, preds: { pre: null, live: null, half: null, live2: null, ...preds }, game: fin, sport: 'nba', phase: 'done', key: 'nba:9' }); Object.assign(R.view, { tab: 'results', userTab: true, lmode: 'pre', find: '' }); return String(R.predHtml()); };
    const h1 = draw(pre, { pre, live }), h2 = draw(live, { pre, live }), h3 = draw(live, { live });
    check('the pre-game reading settled from Real\'s final box shows its record (the review still to come): "Results 5-2", "Pre-game 5-2 by the box"', /data-tab="results"[^>]*>Results 5-2</.test(h1) && /Pre-game <b>5-2<\/b> <span class="dim">by the box<\/span>/.test(h1) && /Went 5-2/.test(strip(h1)), strip(h1).slice(0, 300));
    check('…the in-game reading beside it: no record "by the box" — its button says its review is to come', /Live <span class="dim">not reviewed[^<]*<\/span>/.test(h1) && !/Live <b>3-1<\/b>/.test(h1), (h1.match(/<div class="sw rstrip">.*?<\/div>/) || [''])[0]);
    check('…the in-game reading opened on Results: its review is to come and the others are above — never its own "Went 3-1 … settled from Real\'s final box"', !/Went 3-1|settled from Real's final box/.test(h2) && /other readings are above/.test(strip(h2)), strip(h2).slice(0, 400));
    check('a game whose only settled reading is in-game: no Results tab until its review is in', !/data-tab="results"/.test(h3), strip(h3).slice(0, 200));
    const gr = { ...live, settled: se(3, 1), graded: { at: Date.now(), wins: 3, losses: 1, summary: 'ok', picks: [] } }, h4 = draw(gr, { pre, live: gr });
    check('…once reviewed it shows as before ("Live 3-1")', /Live <b>3-1<\/b>/.test(h4), (h4.match(/<div class="sw rstrip">.*?<\/div>/) || [''])[0]);
    { // the results notice the same way: the pre-game record by the box, the in-game one waits for its review
      const st = { settings: { totalsHigh: false, minConf: 60, learn: true } }, N = load(['gradeNews', 'NEWS_KEY'], st);
      st['pred:nba:9'] = pre; st['pred:nba:9:live'] = live; N.gradeNews('nba', 9, 'settled');
      const it = (st[N.NEWS_KEY] || { items: [] }).items[0] || {};
      check('…the results notice too: the pre-game record by the box, the in-game reading waiting for its review (never its record by the box)', it.slots && it.slots.pre && it.slots.pre.w === 5 && !it.slots.live && it.wait === 2, it);
      const st2 = { settings: { totalsHigh: false, minConf: 60, learn: true } }, N2 = load(['gradeNews', 'NEWS_KEY'], st2); st2['pred:nba:9:live'] = live; N2.gradeNews('nba', 9, 'settled');
      check('…and no notice for a game whose only settled reading is in-game — it comes with the review', !(st2[N2.NEWS_KEY]?.items || []).length, st2[N2.NEWS_KEY]);
    }
  }

  // ── 5. the box every 20 s while you watch (the user: "possible to have the data update more faster? … a card or tackle … updates very slow") ─
  {
    const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
    const ID = 77, reads = [], methods = [];
    let fail = false;
    const fetch = async (url, init = {}) => { const p = new URL(url).pathname; reads.push(p); methods.push(String(init.method || 'GET').toUpperCase());
      if (fail) return { status: 500, ok: false, headers: { get: () => null }, json: async () => ({}), text: async () => '{}', clone() { return this; } };
      const body = /\/stats$/.test(p) ? { playerBoxScores: [{ teamId: 1, player: { firstName: 'A', lastName: 'B' }, statValues: [{ label: 'pts', value: '4' }] }], gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } } : {};
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } }; };
    const B = load(['boxFastTick', 'cur', 'view', 'wrappedFetch', '~boxReadP', 'BOX_FAST_MS'], { settings: { totalsHigh: false, minConf: 60, apiKey: 'sk-ant-x', auto: false, learn: false, open: true } }, { fetch, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
    await B.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    reads.length = 0; methods.length = 0;
    const prop = { player: 'A B', market: 'Points', line: '10.5', pick: 'over', projection: 12, range_low: 8, range_high: 16, confidence: 70, reason: 'r', against: 'a' };
    const recOf = sport => ({ at: Date.now() - 600000, kind: 'pre', sport, label: 'X @ Y', names: { a: ['X'], h: ['Y'] }, bar: 60, pred: { projected_points: { away: 100, home: 98 }, team_picks: [], player_props: [prop], player_projections: [], team_stats: [], period_points: [] } });
    const G = (sport, more) => ({ id: ID, sport, status: 'inprogress', isClosed: false, awayTeamScore: 40, homeTeamScore: 38, ...more });
    const put = (sport, g, o = {}) => { const r = recOf(sport); Object.assign(B.cur, { key: `${sport}:${ID}`, gameId: ID, sport, watch: { id: ID, sport }, game: g, gameAt: Date.now(), data: r, preds: { pre: r, live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now() - (o.age ?? 25000), phase: o.phase || 'done' }); B.view.open = o.open ?? true; };
    const step = async ms => { skew += ms; B.boxFastTick(); await new Promise(r => setTimeout(r, 25)); return reads.filter(x => /\/stats$/.test(x)).length; };
    put('nba', G('nba', { period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 10 }));
    // (1.70.12 (l): the poll starts at 4 s — LIVE_LEVELS 4 → 6 → 9 → 12 s by what Real's box brings; 20 s in 1.48, 12 s from 1.66)
    // (1.70.12, fix round 7 moved this: the 4-s poll runs while Real shows something new — here its clock running, a second a step, as Real's store sends it; with nothing new it rests at 12 s — v17012r_unit R7a–c)
    const tk = () => { const g = B.cur.game; B.cur.game = { ...g, timeRemainingSeconds: (+g.timeRemainingSeconds + 59) % 60 }; };
    const n1 = (tk(), await step(0)), n2 = (tk(), await step(2000)), n3 = (tk(), await step(2500)), n4 = (tk(), await step(1000));
    check('in play (the 2nd quarter), the panel open: Real\'s box is read once its last read is 4 s old (1.70.12 (l); 20 s in 1.48) — then every 4 s, never sooner', n1 === 1 && n2 === 1 && n3 === 2 && n4 === 2, [n1, n2, n3, n4]);
    // (Moved: the owner, Dec 31 2026: "Then find and fix other slow spots". A break has two box reads of its own, 3 s and 15 s after it was first seen, then none; tennis a box every 12 s, where only the live check's 36 s had it)
    const brk = async (what, sport, g) => { put(sport, g); const a = reads.length; await step(0); for (let i = 0; i < 6; i++) await step(5000); const b = reads.length; await step(30000); await step(30000); return b - a === 2 && reads.length === b ? '' : [what, b - a, reads.length - b]; };
    const br = [await brk('halftime', 'nba', G('nba', { period: 2, periodName: 'Halftime', timeRemainingMinutes: 0, timeRemainingSeconds: 0 })), await brk('End 3rd', 'nba', G('nba', { period: 3, periodName: 'End 3rd', timeRemainingMinutes: 0, timeRemainingSeconds: 0 })), await brk('soccer at half time', 'soccer', G('soccer', { period: 1, periodName: 'Half Time' })), await brk('between innings', 'mlb', G('mlb', { period: 5, periodName: 'Mid 5th' }))].filter(Boolean);
    check('a break (halftime, "End 3rd", soccer\'s half time, between innings): two reads of the box in its first half minute, then none', !br.length, br);
    { put('tennis', G('tennis', { period: 1, periodName: 'Set 1' })); const a = reads.length; await step(0); for (let i = 0; i < 12; i++) await step(3100); check('tennis in play: a box every 12 s', reads.length - a >= 3 && reads.length - a <= 4, reads.length - a); }
    let n = 0; const none = async (what, sport, g, o) => { put(sport, g, o); const a = reads.length; await step(30000); await step(30000); if (reads.length !== a) n++; return reads.length === a ? '' : what; };
    const off = [await none('the panel folded', 'nba', G('nba', { period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 10 }), { open: false }),
      await none('a fight', 'ufc', G('ufc', { period: 1, periodName: 'Round 1' })), await none('golf', 'golf', G('golf', { period: 1, periodName: 'Round 1' }))].filter(Boolean);
    check('…never with the panel folded, nor for a fight or golf', !off.length, off);
    { // (1.70.12 (l): while a reading of the game is being gathered — none in 1.48 to 1.70.10, every 12 s now: LIVE_BUSY_MS)
      put('nba', G('nba', { period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 10 }), { phase: 'busy' }); const b0 = reads.length;
      const b1 = (await step(30000), reads.length), b2 = (await step(6000), reads.length), b3 = (await step(6500), reads.length);
      check('…while a reading is gathered: every 12 s (1.70.12 (l); never in 1.70.10)', b1 === b0 + 1 && b2 === b1 && b3 === b1 + 1, [b0, b1, b2, b3]);
    }
    put('soccer', G('soccer', { period: 2, periodName: '2nd Half' })); const s1 = reads.length; await step(30000);
    put('mlb', G('mlb', { period: 5, periodName: 'Top 5th' })); const s2 = reads.length; await step(30000);
    check('…soccer\'s 2nd half and the top of an inning are play: read', reads.length === s2 + 1 && s2 === s1 + 1, [s1, s2, reads.length]);
    fail = true; put('nba', G('nba', { period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 10 })); const f0 = reads.length; await step(30000); const f1 = reads.length; fail = false;
    // (Moved: the owner, Dec 31 2026: "Then find and fix other slow spots". One read Real didn't answer rests it 5 s, a second 20, only the third the minute)
    await step(3000); const f2 = reads.length; await step(2500); const f3 = reads.length; fail = true; const F = []; for (let i = 0; i < 30; i++) { const a = reads.length; await step(5000); if (reads.length > a) F.push(i * 5); } fail = false;
    check('…Real not answering rests it 5 s; again and again: 5 (the poll at rest: its own 12), then 20, then a minute each', f1 > f0 && f2 === f1 && f3 === f2 + 1 && F.length >= 4 && F[1] - F[0] <= 15 && F[2] - F[1] === 20 && F[3] - F[2] === 60, [f0, f1, f2, f3, F]);
    check('…GET only, /stats only', methods.every(m => m === 'GET') && reads.every(x => /\/stats$/.test(x)), [...new Set(methods)]);
    Date.now = realNow;
  }
  { // (the review) the live check takes a box the 20-s read just brought as its own; another game on screen mid-read is no failure
    const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
    const ID = 78, reads = []; let hold = null;
    const G = id => ({ id, sport: 'nba', status: 'inprogress', isClosed: false, awayTeamScore: 40, homeTeamScore: 38, period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 10, awayTeamId: 1, homeTeamId: 2, dateTime: new Date(Date.now() - 3600e3).toISOString() });
    const fetch = async (url) => { const p = new URL(url).pathname; reads.push(p); if (hold === 'arm' && /\/78\/.*stats$/.test(p)) await new Promise(r => { hold = r; });
      const body = /\/stats$/.test(p) ? { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } } : /\/light$/.test(p) ? { game: G(ID) } : {};
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } }; };
    const B = load(['boxFastTick', 'liveCheck', 'cur', 'view', 'wrappedFetch'], { settings: { totalsHigh: false, minConf: 60, apiKey: 'sk-ant-x', auto: false, learn: false, open: true, liveAi: false } }, { fetch, setTimeout: (fn, ms) => (ms > 5000 ? 0 : setTimeout(fn, Math.min(ms, 3))), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
    await B.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); reads.length = 0;
    const prop = { player: 'A B', market: 'Points', line: '10.5', pick: 'over', projection: 12, range_low: 8, range_high: 16, confidence: 70, reason: 'r', against: 'a' };
    const put = id => { const r = { at: Date.now() - 600000, kind: 'live', live: { away: 30, home: 30, period: 2 }, sport: 'nba', label: 'X @ Y', names: { a: ['X'], h: ['Y'] }, bar: 60, pred: { projected_points: { away: 100, home: 98 }, team_picks: [], player_props: [prop], player_projections: [], team_stats: [], period_points: [] } };
      Object.assign(B.cur, { key: `nba:${id}`, gameId: id, sport: 'nba', watch: { id, sport: 'nba' }, game: G(id), gameAt: Date.now(), data: r, preds: { pre: null, live: r, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now() - 30000, phase: 'done' }); B.view.open = true; };
    put(ID); B.boxFastTick(); await new Promise(r => setTimeout(r, 30)); skew += 1500; await B.liveCheck(); await new Promise(r => setTimeout(r, 30));
    const st1 = reads.filter(x => /stats$/.test(x)).length;
    check('a box the 20-s read just brought is the live check\'s own — never read again at once (an in-game reading saved, then the live check 1.5 s later)', st1 === 1 && reads.some(x => /light$/.test(x)), reads);
    reads.length = 0; skew += 60000; put(ID); hold = 'arm'; B.boxFastTick(); await new Promise(r => setTimeout(r, 30));
    put(79); if (typeof hold === 'function') hold(); await new Promise(r => setTimeout(r, 30));
    skew += 21000; B.boxFastTick(); await new Promise(r => setTimeout(r, 30));
    check('…another game on screen while a read is under way: the new game\'s first read comes in 20 s — never a minute\'s rest', reads.filter(x => /\/79\/.*stats$/.test(x)).length === 1, reads);
    Date.now = realNow;
  }
  // ── 6. the combos' review (each failing on the build before it — V148_FILE=<an older copy> runs this section on one) ──────────────────
  {
    const FILE6 = process.env.V148_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC6 = fs.readFileSync(FILE6, 'utf8');
    const hook = src => {
      const a = 'let lbShown = null, lbTickAt = 0, lbRedrawAt = 0;', b = 'let sgpLive = [];';
      if (!src.includes(a) || !src.includes(b)) throw new Error('hook markers not found');
      return src.replace(a, `${a} const __setShown = v => { lbShown = v; };`).replace(b, `${b} const __tickWith = u => { const u0 = ui; ui = u; try { sgpTick(); } finally { ui = u0; } };`);
    };
    // (a) the shown cards spread over the players across both pools: no card repeats a player of a card above it when a card of its size
    // at your bar has none (the reviewer's case: all legs shown, the Best 3 sharing two players with the Best 2)
    {
      const X = load(['sgpBuild', 'sgpRow', 'tagBets', 'genLines', 'genPred', 'supportOf', 'trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'sgpSimFor', 'settings', 'sgpShown'], { settings: { totalsHigh: false, minConf: 55, learn: true } }, { src: SRC6 });
      const F = require('./_sgp_fx')(X, 55); let n = 0; const bad = [];
      for (const sport of SPORTS) for (const fl of [null, 0.75, 0.5]) {
        let b; try { b = F.build(X, F.moment(F.FX[sport](), fl), { T: 55 }); } catch { continue; }
        const rec = b.saved, pl = r => { const z = X.sgpRow(rec, typeof r === 'string' ? r : r.ref); return z && z[1] ? z[0].player : null; };
        for (const yes of [true, false]) {
          X.settings.sgpYes = yes; n++;
          const used = new Set();
          for (const x of X.sgpShown(rec).best.filter(z => z.w === 'best').sort((p, q) => p.size - q.size)) {
            const ps = x.legs.map(pl).filter(Boolean);
            if (ps.some(p => used.has(p)) && rec.sgp.list.some(z => z.size === x.size && z.w === 'best' && (!yes || z.y) && z.c >= 55 && !z.legs.map(pl).filter(Boolean).some(p => used.has(p)))) bad.push(`${sport} ${fl} ${yes ? 'Yes-side' : 'all legs'}: ${x.id}`);
            ps.forEach(p => used.add(p));
          }
        }
      }
      check('(review) the cards shown take fresh players across both pools — no card repeats a player of a card above it while one of its size at your bar has none', n >= 25 && !bad.length, { n, bad });
    }
    const X = load([...NAMES, 'sgpSims', '__setShown', '__tickWith', '~sgpLive', 'lbAt'], mkStore(), { src: hook(SRC6) });
    const F = require('./_sgp_fx')(X, T);
    const pre = sport => { const m = F.moment(F.FX[sport]()), g0 = { ...m.game, fracKnown: X.startFrac(sport) }, b = F.build(X, m, { g0 }), rec = { ...deep(b.saved), kind: 'pre', bar: T, sport, at: Date.now() - 600000 };
      X.stampLive0(rec.pred, rec, g0, null); if (rec.gen) X.stampLive0(X.genPred(rec.gen), rec, g0, null); return rec; };
    const nba = pre('nba');
    // (b) the cards are drawn at the clock the panel shows, as sgpTick prices them two seconds later — never a jump at the first tick
    {
      screen(X, 'nba', nba, 0.5); const g = X.cur.game, l0 = (+g.timeRemainingMinutes || 0) * 60 + (+g.timeRemainingSeconds || 0);
      X.__setShown({ secs: Math.max(1, l0 - 240), period: +g.period, key: X.cur.key, at: Date.now() }); const at = X.lbAt(); // (1.70.1 (w1) re-review: the clock shown as tickLive keeps it — this frame's, of this game)
      const h = String(X.predHtml()), shown = cards(h).filter(c => !/\bdemon\b/.test(c.slice(0, 80)) && !/Demon/.test(headOf(c)) && /together/.test(headOf(c)));
      const S = X.sgpShown(nba), xs = [...S.best, ...S.under];
      const want = xs.map(x => X.sgpNow(nba, x, at)).filter(z => z && z.c != null).map(z => (z.c < 0.5 ? 'under 1%' : `${Math.round(z.c)}%`));
      const real = xs.map(x => X.sgpNow(nba, x, null)).filter(z => z && z.c != null).map(z => (z.c < 0.5 ? 'under 1%' : `${Math.round(z.c)}%`));
      const got = shown.map(c => (/together (under 1%|\d+%) now/.exec(headOf(c)) || [])[1]).filter(Boolean);
      check('(review) the combo cards are drawn at the clock the panel shows (the board\'s lbAt) — the very numbers sgpTick writes after them', !!at && got.length >= 2 && got.every(v => want.includes(v)) && want.join() !== real.join(), { got, want, real });
      X.__setShown(null);
    }
    // (c) a player's line: a newer reading of the game holding the same bet prices it at once (its card on Live does), the box unchanged
    {
      screen(X, 'nba', nba, 0.5);
      const ref = Object.keys(nba.sgp.leg || {}).find(r => /^P\d+$/.test(r) && X.sgpRow(nba, r)?.[2]?.live0 != null);
      const a = X.sgpLegNow(nba, ref);
      const nw = deep(nba); nw.at = nba.at + 300000; nw.kind = 'live'; nw.live = { away: X.cur.game.awayTeamScore, home: X.cur.game.homeTeamScore, period: X.cur.game.period };
      const row = X.sgpRow(nw, ref)[2]; row.confidence = Math.max(1, (+row.confidence || 60) - 25); if (row.alt_line) delete row.alt_line;
      X.cur.preds = { pre: nba, live: nw, half: null, live2: null };
      const b2 = X.sgpLegNow(nba, ref), card = X.liveOf(X.sgpRow(nba, ref)[0], true, nba);
      check('(review) a player\'s leg: a newer reading holding the same bet prices it at once, as its card on Live — the box unchanged', !!ref && a && b2 && Math.abs(b2.p - a.p) > 0.02 && card && Math.abs(b2.p - card.p) < 1e-9, { ref, a: a?.p, b: b2?.p, card: card?.p });
      X.cur.preds = { pre: nba, live: null, half: null, live2: null };
    }
    // (d) another view on screen (📈, my slip, 🎯): the last game view's combos are no longer priced
    {
      screen(X, 'nba', nba, 0.5); String(X.predHtml()); const n0 = X.sgpLive.length;
      const body = { querySelector: () => null, querySelectorAll: () => [] }; X.__tickWith({ body });
      check('(review) sgpTick lets go of the combos once none of them is on screen — another view priced nothing every 2 s', n0 > 0 && X.sgpLive.length === 0, { n0, after: X.sgpLive.length });
    }
    // (e) another game on screen lets the last game's simulations go (~6 MB each)
    {
      screen(X, 'nba', nba, 0.5); X.sgpSims.clear(); X.sgpSimFor({ ...nba, at: nba.at + 1 }); X.sgpSimFor({ ...nba, at: nba.at + 2 }); const s1 = X.sgpSims.size;
      const nhl = pre('nhl'); screen(X, 'nhl', nhl, 0.5); X.cur.key = 'nhl:8'; X.sgpSimFor(nhl); const s2 = X.sgpSims.size;
      check('(review) the simulations kept are this game\'s: another game on screen lets the last one\'s go', s1 === 2 && s2 === 1, { s1, s2 });
    }
  }
  done();
})();
