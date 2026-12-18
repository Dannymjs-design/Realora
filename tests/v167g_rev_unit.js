// 1.67.0 (g) — soccer: the review's findings, one check each that fails on the build before the fix (checks marked "(guard)" pass there too):
//   g1 xokNews / lnDiff (lnStarter) — a substitute the reading gave 22 minutes and a prop line is no projected starter: never "11 of the
//      reading's 13 projected starters", never "not in the starting eleven"; at most 11 counted a side; a prop line only where no minutes
//   g2 tests/v167g_unit.js check 3b — "the outcome the tile names keeps its own number" read the tile's own words ("Winner A draw 79% now …"):
//      its anchored regex never matched, so the agreement it was written for was never checked
// Made-up fixtures in Real's own shapes (a team box's lineup slots 1–11 and its bench, the players list); the players' names are invented.
//   node tests/v167g_rev_unit.js     (RP_FILE=<another copy of the script>, RP_V167G=<another copy of tests/v167g_unit.js> run it against those)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, fn) => { let ok = false, got; try { const r = fn(); ok = !!r[0]; got = r[1]; } catch (e) { got = `threw: ${String(e && e.message).slice(0, 160)}`; } check(what, ok, got); };
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// ── g1. the elevens' good news counts the reading's projected starters by their minutes ──────────────────────────────────────────
{
  const S = load(['lnSnap', 'lnDiff', 'xokNews', 'lnNote', 'cur'], { settings: { minConf: 60 } });
  const game = { id: 501, sport: 'soccer', status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'LEE', name: 'Leeds' }, homeTeam: { key: 'LIV', name: 'Liverpool' } };
  const pl = (id, tid, first, last) => ({ id, teamId: tid, displayName: `${first} ${last}`, firstName: first, lastName: last });
  const box = p => ({ id: p.id, displayName: p.displayName, firstName: p.firstName, lastName: p.lastName });
  const SUR = ['Abbot', 'Baker', 'Carter', 'Dawson', 'Ellis', 'Fowler', 'Grant', 'Harper', 'Irwin', 'Jarvis', 'Keller'];
  const lee = SUR.map((x, k) => pl(100 + k, 1, 'Lee', x)), subs = [pl(150, 1, 'Sam', 'Super'), pl(151, 1, 'Tom', 'Twelve')], extra = pl(152, 1, 'Ugo', 'Umber');
  const lineup = side => Object.fromEntries(side.map((p, k) => [String(k + 1), box(p)]));
  const min = v => [{ stat: 'MIN', value: String(v) }];
  const props = [{ player: 'Sam Super', market: 'Anytime Goalscorer', pick: 'Yes', confidence: 62 }, { player: 'Tom Twelve', market: 'Shots', line: '0.5', pick: 'over', confidence: 66 }];
  // xi: who Real lists in the eleven; bench: on its bench; projs: the reading's projections
  const run = (xi, bench, projs, pprops = props) => {
    const players = { players: [...lee, ...subs, extra] };
    const stats = { gameBoxScore: { teamBoxScores: [{ teamId: 1, lineup: lineup(xi), bench: bench.map(box) }] } };
    const rec = { at: Date.now() - 3600e3, kind: 'pre', sport: 'soccer', live: null, pred: { player_projections: projs, player_props: pprops, team_picks: [] } };
    const n0 = S.lnSnap({ game, players, stats: null }, 'soccer'), n1 = S.lnSnap({ game, players, stats }, 'soccer');
    const items = S.lnDiff(n0, n1, rec), xo = S.xokNews(n0, n1, rec);
    S.cur.game = game;
    return { xi: xo.xi || null, items: items.map(x => `${x.kind}:${x.name}`), t: strip(S.lnNote({ ...rec, news: { at: Date.now(), items, ...xo } })) };
  };
  const P = (p, m) => ({ player: p.displayName, team: 'LEE', stats: min(m) });
  T('g1a: two substitutes the reading gave 22 minutes, each with a prop line, on the bench: "LEE — all 11 of the reading\'s projected starters are in" ([11,11]) and neither "not in the starting eleven" — the build before said "11 of the reading\'s 13"', () => {
    const r = run(lee, subs, [...lee.map(p => P(p, 85)), ...subs.map(p => P(p, 22))]);
    return [JSON.stringify(r.xi) === '{"LEE":[11,11]}' && !r.items.length && /Elevens posted \(checked [^)]+\) ?: LEE — all 11 of the reading's projected starters are in\.$/.test(r.t) && !/not in the starting eleven|of the reading's 13/.test(r.t) /* (1.70.0: never a bare 13 — the note's own time, "checked 10:13 AM", has one: GitHub's run at 10:13 failed on it) */, r];
  });
  T('g1b: an eleven holds 11 — the reading had 12 at 85 minutes, one of them on the bench: at most 11 counted, the one left out a miss ("10 of the reading\'s 11", as lnDiff names him) — the build before counted [11,12]', () => {
    const r = run(lee, [extra], [...lee.map(p => P(p, 85)), P(extra, 85)]);
    return [JSON.stringify(r.xi) === '{"LEE":[10,11]}' && JSON.stringify(r.items) === '["bench:Ugo Umber"]' && /LEE — 10 of the reading's 11 projected starters are in/.test(r.t), r];
  });
  T('g1c: (guard) a projection with no minutes: a prop line still makes him a projected starter — on the bench, he is "not in the starting eleven" and a miss', () => {
    const r = run([...lee.slice(0, 10), extra], [lee[10], ...subs], [...lee.slice(0, 10).map(p => P(p, 85)), { player: lee[10].displayName, team: 'LEE', stats: [] }], [{ player: lee[10].displayName, market: 'Shots', line: '0.5', pick: 'over', confidence: 66 }]);
    return [JSON.stringify(r.xi) === '{"LEE":[10,11]}' && JSON.stringify(r.items) === '["bench:Lee Keller"]', r];
  });
  T('g1d: (guard) a starter projected at 45+ minutes on the bench is named and counted as before; a 30-minute one with no prop is neither', () => {
    const r = run([...lee.slice(0, 10), extra], [lee[10], ...subs], [...lee.slice(0, 10).map(p => P(p, 85)), P(lee[10], 80), P(subs[0], 30)], []);
    return [JSON.stringify(r.xi) === '{"LEE":[10,11]}' && JSON.stringify(r.items) === '["bench:Lee Keller"]', r];
  });
}

// ── g2. check 3b of tests/v167g_unit.js reads the tile's own words, and the row agrees with the number the tile names ────────────────
{
  const WANT = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'frSee', 'wn3Html'];
  const X = load(WANT, { settings: { totalsHigh: false, minConf: 60, learn: true } });
  const { FX, moment, build } = require('./_sgp_fx')(X, 60);
  let tile = null, err = null;
  try { // (as check 3's own: a reading made at 58:30, 1-1, the tile at 86', 1-1, the halves 1-0 · 0-1)
    const f = FX.soccer(), m = moment(f, 0.35), b = build(X, m);
    const rec = { ...b.saved, kind: 'live', at: Date.now() - 600000, bar: 60, live: m.rec.live };
    const g = { ...m.game, id: 7, dateTime: new Date(Date.now() - 5400e3).toISOString() };
    Object.assign(X.cur, { sport: 'soccer', key: 'soccer:7', gameId: 7, game: g, gameAt: Date.now(), watch: { id: 7, sport: 'soccer' }, data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done', liveBox: m.box, liveTeamBox: m.tb, livePeriods: m.per, boxAt: Date.now() });
    X.view.tab = 'team'; X.view.lmode = null;
    const g2 = { ...g, period: 2, periodName: '2nd Half', timeRemainingMinutes: 86, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1 };
    Object.assign(X.cur, { game: g2, livePeriods: [[1, 0], [0, 1]].map((x, i) => ({ label: ['1st', '2nd'][i], sequence: i + 1, awayTeamScore: x[0], homeTeamScore: x[1] })) });
    const h = String(X.predHtml()), w = (/<div class="tile"><div class="k">Winner<\/div>[\s\S]*?<\/div><\/div>(?=<div class="tile)/.exec(h) || [])[0] || '';
    tile = { t: strip(w), row: strip((/<div class="ts wn3">[\s\S]*?<\/div>/.exec(w) || [])[0] || '') };
  } catch (e) { err = String(e && e.message).slice(0, 200); }
  const pcts = s => (s.match(/(<1|\d+)%/g) || []).map(x => (x.startsWith('<') ? 0 : parseInt(x, 10)));
  T('g2a: (guard) the Winner tile names its outcome and the "90 min now" row carries that same number', () => {
    const m = tile && /(?:^|Winner )(?:A draw|FUL|TOT) (\d+)% now/.exec(tile.t);
    return [!err && !!m && !!tile.row && pcts(tile.row).slice(0, 3).includes(+m[1]), err || tile];
  });
  T('g2b: check 3b of tests/v167g_unit.js finds the number the tile names in the tile\'s own words, and never passes when it finds none — the build before\'s anchored /^(?:A draw|FUL|TOT) …/ never matched "Winner A draw 79% now …"', () => {
    const TF = fs.readFileSync(process.env.RP_V167G || path.join(__dirname, 'v167g_unit.js'), 'utf8');
    const ln = (TF.split('\n').find(x => /check\('3b:/.test(x)) || ''), lit = (/const m = (\/.+?\/[a-z]*)\.exec\(r\.late\.t\)/.exec(ln) || [])[1] || '';
    let re = null; try { re = lit ? new Function(`return ${lit};`)() : null; } catch { re = null; }
    const m = re && tile ? re.exec(tile.t) : null;
    return [!err && !!m && /^\d+$/.test(m[1] || '') && !/return !m \|\|/.test(ln), { lit, matched: m && m[0], passThrough: /return !m \|\|/.test(ln), tile: tile && tile.t.slice(0, 60) }];
  });
}

done();
