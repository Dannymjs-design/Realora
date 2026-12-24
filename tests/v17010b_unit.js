// 1.70.10 (b) — the game tiles, the design pass (Dec 20 2026; the user: "Run the Impeccable design upgrades across … game tiles …
// zero horizontal overflow, cramped pills, or buried primary numbers … key projection figures (live total, margin, win/O-U chances …)
// scannable at a glance"). Display only: no number's value, no request, nothing to Claude, Edge, the review or the learners.
//   b1  the Spread and Total tiles in play: the lines right under the head (your ★ rows with them), then this moment's rows, the path chart
//       after them — the over / under chances were under the chart and the extras, below a phone's first screen (875 px, NBA)
//   b2  "on track for X" its own line under the head, the number at 20 px — the words and the number as they were (.lon, .lsep)
//   b3  the Winner tile's chance in play at 20 px
//   b4  the context rows (by quarter, shooting, Games like this, the typical miss, So far, the NHL's shots / goalies / special teams,
//       soccer's rest explained and corners / cards, football's make-up and efficiency) behind one "▸ N more" at the tile's foot (exShut,
//       tab memory, shut); the warnings and plans first among the rest; football's drive figures in bold, its words as they were
//   b5  the Total tile's game total before the game and at the final on a line of its own at 14 px
//   b6  a line's name and chance at 14 px (they were 12 px beside 12.5 px words)
//   b7  a path chart's high / low label never on a line drawn across; the chart the tile's whole width on a phone
//   b8  "so far" in the quarters grid kept whole (no lone "far")
//   b10 the tiles' rows at 12 px on a desktop (11 px)
// Each check fails on 1.70.9 + the preview tooling (RP_FILE=<its copy>, `git show c169747:real-predictor.user.js`), but the guards.
// The games are made up.
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, `threw: ${String(e && e.message).slice(0, 200)}`]; } check(what, !!r[0], r[1]); };
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const a0 = SRC.indexOf('const CSS = `'), CSS = a0 > 0 ? SRC.slice(a0, SRC.indexOf('\n  `;', a0)) : '';
const rules = []; { const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(CSS))) rules.push([m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' '), m[2]]); }
const rule = sel => rules.filter(([s]) => s === sel).map(([, b]) => b).join(';');

const NM = { a: ['SAC', 'Kings', 'Sacramento Kings'], h: ['OKC', 'Thunder', 'Oklahoma City Thunder'] };
const game = (x = {}) => ({ id: 5, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, homeTeamId: 18, awayTeamId: 30, period: 3, periodName: '3', timeRemainingMinutes: 6, timeRemainingSeconds: 12, awayTeamScore: 70, homeTeamScore: 72,
  awayTeam: { id: 30, sport: 'nba', key: 'SAC', name: 'Kings' }, homeTeam: { id: 18, sport: 'nba', key: 'OKC', name: 'Thunder' }, ...x });
const rec = () => ({ at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport: 'nba', label: 'SAC @ OKC', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 's', winner: { team: 'OKC', win_probability: 60 }, projected_points: { away: 110, home: 112 }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] } });
const onScreen = (S, r, g) => Object.assign(S.cur, { sport: g.sport, key: `${g.sport}:${g.id}`, gameId: g.id, watch: { sport: g.sport, id: g.id }, game: g, data: r, preds: { pre: r, live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' });
const now = Date.now();

T('0. (guard) the stylesheet is read', () => [CSS.length > 20000 && rules.length > 500, `${CSS.length} chars, ${rules.length} rules`]);

// ── b1 / b2: the tiles in play ──
{
  const st = { settings: { minConf: 60, totalsHigh: true }, pjpath: { 'nba:5': { at: now, t: [[600, 214], [900, 218.5], [1200, 225], [1500, 221], [1700, 219]], m: [[600, 2], [900, -3], [1200, -6], [1500, -1]] } } };
  const S = load(['cur', 'settings', 'view', 'ladTot', 'ladSpread', 'ladSt', 'ppPath', 'ppHtml', 'ppLoad', 'mbToggle', 'betOf', 'namesOf'], st); const r = rec(); onScreen(S, r, game());
  const tot = (() => { try { return S.ladTot(r).html; } catch { return ''; } })(), spr = (() => { try { return S.ladSpread(r).html; } catch { return ''; } })();
  const at = (h, s) => h.indexOf(s);
  T('(guard) both tiles drawn with a head, lines and the path chart', () => [[tot, spr].every(h => at(h, 'tpj lhd') >= 0 && at(h, 'class="lr') > 0 && at(h, 'class="lw ppw') > 0), [txt(tot).slice(0, 120), txt(spr).slice(0, 120)]]);
  T('b1a. the Total tile: its lines right under its head, the path chart after them (it was between the head and the lines)', () => [at(tot, 'tpj lhd') < at(tot, 'class="lr') && at(tot, 'class="lr') < at(tot, 'class="lw ppw') && !/<div class="tpj lhd">(?:(?!<\/div>).)*<\/div><div class="lw ppw/.test(tot), [at(tot, 'tpj lhd'), at(tot, 'class="lr'), at(tot, 'class="lw ppw')]]);
  T('b1b. the Spread tile the same', () => [at(spr, 'tpj lhd') < at(spr, 'class="lr') && at(spr, 'class="lr') < at(spr, 'class="lw ppw'), [at(spr, 'tpj lhd'), at(spr, 'class="lr'), at(spr, 'class="lw ppw')]]);
  r.pred.team_picks.push({ market: 'Total Points', pick: 'Under 226.5', team: 'game', counts: 'score', confidence: 70, reason: 'r', against: 'a' });
  try { S.mbToggle(r.at, 'T1'); } catch { /* a copy without it */ }
  const t3 = (() => { try { return S.ladTot(r).html; } catch { return ''; } })();
  T('b1c. your ★ row (.lmine.nolog, its words as they were) comes with the lines — before the chart', () => { const i = at(t3, 'class="lmine nolog"'); return [i > at(t3, 'class="lr') && i < at(t3, 'class="lw ppw') && /★ you took Under 226\.5/.test(txt(t3)), [i, at(t3, 'class="lr'), at(t3, 'class="lw ppw')]]; });
  // b2 — the head: the words and the number as they were, "on track for X" a span of its own inside the ticking .lt
  const hd = (tot.match(/<div class="tpj lhd">[^]*?<\/span><\/span><\/div>/) || [''])[0];
  // (1.70.12 (s) moved b2a / b2b: the big figure is the Settled value (b.sldv) and the raw number — today's .lp, ticking in the same .lt —
  //  stands beside it as "raw N"; on 1.70.10 the .lp itself was the big figure. Either form passes; the words, the .lt and .lon are as before)
  const SLDF = '(?:<b class="lp">X<\\/b>|<b class="sldv"[^>]*>X<\\/b> <span class="sldr">raw <b class="lp">X<\\/b><\\/span>)';
  T('b2a. the Total tile\'s head: "70+72 so far · 18:12 left in the game · on track for X" in its words, the number its .lp inside the ticking .lt, in .lon', () => [/^142 so far · 18:12 left in the game · on track for \d+\.\d(?: raw \d+\.\d)?$/.test(txt(hd)) && new RegExp(`<span class="lt"[^>]*data-t="[01]"[^>]*><span class="lc[^"]*">18:12<\\/span> left in the game<span class="lon"><span class="lsep"> · <\\/span>on track for ${SLDF.split('X').join('\\d+\\.\\d')}<\\/span><\\/span>`).test(hd), txt(hd)]);
  // (1.70.12, the merge's fix round 1 (U-S3) moved b2b: the raw margin on the Settled figure's own side is its number alone — "raw 2.8")
  T('b2b. the Spread tile\'s the same, its margin in words ("OKC by …")', () => [new RegExp(`<span class="lon"><span class="lsep"> · <\\/span>on track for ${SLDF.split('X').join('(?:OKC|SAC) by \\d+\\.\\d').replace('<b class="lp">(?:OKC|SAC) by \\d+\\.\\d<\\/b><\\/span>', '<b class="lp">(?:(?:OKC|SAC) by )?\\d+\\.\\d<\\/b><\\/span>')}<\\/span>`).test(spr), (spr.match(/<span class="lon">[^]*?<\/span><\/span>/) || [''])[0]]);
  T('b2c. on a tile\'s head the number is a line of its own at 28 px (1.82.0, the look: the open tile\'s answer; 20 before), its words beside it, the " · " hidden; anywhere else inline as before', () => { const n = rules.find(([s]) => /^\.lhd \.lon \.sldv,/.test(s)); return [/clear:both/.test(rule('.lhd .lon')) && /display:\s*none/.test(rule('.lhd .lsep')) && !!n && /font-size:28px/.test(n[1]) && !rules.some(([s]) => /^\.lon(?::[\w-]+(?:\([^)]*\))?)?$|^\.lsep\b/.test(s)), [rule('.lhd .lon'), rule('.lhd .lsep'), n && n[1]]]; });
}
{
  const S = load(['ladLeft', 'cur'], {});
  T('b2d. a head with no clock ("top 7th") says it the same way', () => { const h = S.ladLeft({ leftTxt: 'top 7th' }, { have: 5, more: 3.2, kind: 'count' }); return [txt(h) === '· top 7th · on track for 8.2' && /<span class="lon"><span class="lsep"> · <\/span>on track for <b>8\.2<\/b><\/span>/.test(h), h]; });
}

// ── b3 / b5 / b6 / b10: the sizes ──
T('b3. the Winner tile\'s chance in play at 28 px, in its cell at 22 (1.82.0, the look; 20 before)', () => [/font-size:28px/.test(rule('.lkh>:not(.lad)>.v')) && /font-size:22px/.test(rule('.lkbc>.lkbv')), [rule('.lkh>:not(.lad)>.v'), rule('.lkbc>.lkbv')]]);
T('b5. the game\'s total on the Total tile ("Game points: projected 226.2", "230 final") in white among its dim words (1.82.0, the look: the line and its chance lead the cell, the number under them; a line of its own at 14 px before)', () => [/color:var\(--txt\)/.test(rule('.gtot b')) && /color:var\(--dim\)/.test(rule('.tile :is(.ts,.gtot,.tpj),.pjr')), rule('.gtot b')]);
T('b6. a line\'s name at 15 px and its chance at 17 beside its ring (1.82.0, the look; 14 both before)', () => [/font-size:15px/.test(rule('.lr>.ll')) && /font-size:17px/.test(rule('.lkc')), [rule('.lr>.ll'), rule('.lkc')]]);
// (1.70.11 moved b10: the ★ line's shared rule is 12 px now, 1.70.10 (b)'s separate .ldr .lw override folded into it)
T('b10. the tiles\' rows at 12 px on a desktop (the phone\'s 12.5 px as before); the ★ line at 12 px too since 1.70.11 (10.5 px before)', () => [/font-size:\s*12px/.test(rule('.ldr .lw,.ldr .lmine')) && !/font-size:\s*(?!12px)[\d.]+px/.test(rule('.ldr .lw')) && /font-size:\s*12\.5px/.test(rule('.wrap.ph .ldr .lw, .wrap.ph .trk .tl')) /* (1.82.0: a tile's other small lines 12 px on every device) */, rule('.ldr .lw')]);
T('b1d. a row after the lines stands apart from the last line\'s note (1.82.0, the look: by the lines\' own rule and 9 px)', () => [/padding-top:9px/.test(rule('.ldr>.lr+.lw:not(.sldb)')) && /border-top:1px/.test(rule('.ldr>.lr+.lw:not(.sldb)')), rule('.ldr>.lr+.lw:not(.sldb)')]);

// ── b4: the fold ──
{
  const S = load(['ladPart', 'ladFoldHtml', 'view'], {});
  const R = (cl, t, x = '') => `<div class="${cl}"${x}>${t}<div class="inner">n</div></div>`;
  const rows = R('lw lrun', 'RUN') + R('lw lbq', 'QUARTERS') + R('lw lglk', 'GAMES LIKE THIS') + R('lw', 'COVER', ' title="Cover watch — x"') + R('lw lmdl', 'MODEL') + R('lw ldrop', 'WAIT') + R('lw skct nolog', 'STAR') + R('lw tym', 'MISS') + R('lw fdl fdx', 'EFFICIENCY') + R('lw fdl', 'DRIVE') + R('lw hksh', 'SHOTS') + R('lw nhw', 'POWER PLAY');
  const p = (() => { try { return S.ladPart(rows); } catch { return null; } })();
  T('b4a. the rows sorted: the warnings and plans first (Wait for the drop, the cover watch), then this moment\'s rows in their order; a ★ row (.nolog) never folded', () => [!!p && txt(p.keep).replace(/ n/g, '') === 'COVER WAIT RUN MODEL STAR DRIVE POWER PLAY', p && txt(p.keep)]);
  T('b4b. the context rows folded, in their order — by quarter, Games like this, the typical miss, football\'s efficiency, the NHL\'s shots — whole, nested markup and all', () => [!!p && p.fold.length === 5 && txt(p.fold.join('')).replace(/ n/g, '') === 'QUARTERS GAMES LIKE THIS MISS EFFICIENCY SHOTS' && p.fold.every(x => /<div class="inner">n<\/div><\/div>$/.test(x)), p && p.fold]);
  const f = (() => { try { return S.ladFoldHtml('tot', p.fold); } catch { return ''; } })();
  T('b4c. one "▸ 5 more notes" (1.85.0, the critique\'s finding 21: "5 more" of what) at the tile\'s foot, shut by default, its rows in the page (hidden) — exShut\'s tap, tab memory', () => [/^<div class="lfx exf"><button class="lnk exb" data-act="exFold" data-k="z:tile:tot" aria-expanded="false">▸ 5 more notes<\/button><div class="exw" hidden>/.test(f) && /QUARTERS[^]*SHOTS/.test(f), f.slice(0, 200)]);
  T('b4d. (guard) nothing to fold, no fold row', () => [S.ladFoldHtml && S.ladFoldHtml('tot', []) === '', 'none']);
  S.view.exOpen = { 'z:tile:tot': true };
  T('b4e. opened, it stays open for the tab (view.exOpen)', () => { const g = S.ladFoldHtml('tot', p.fold); return [/aria-expanded="true">▾ 5 more notes<\/button><div class="exw">/.test(g), g.slice(0, 160)]; });
}
T('b4f. football\'s rows after the drive are context (fdx); the drive\'s figures in bold, its words as they were', () => [/fdl\$\{i >= n0 \? ' fdx' : ''\}/.test(SRC) && /a touchdown ~<b>\$\{pt\}%<\/b> · a field goal ~<b>\$\{pf\}%<\/b> · no points ~<b>/.test(SRC), 'source']);
T('b4g. both tiles end with the fold (ladFoldHtml), the rest of their rows through ladPart', () => [/\$\{rest\.keep\}\$\{pc\}\$\{ladFoldHtml\('tot', rest\.fold\)\}/.test(SRC) && /\$\{rest\.keep\}\$\{pc\}\$\{ladFoldHtml\('spr', rest\.fold\)\}/.test(SRC), 'source']);

// ── b7: the path chart ──
{
  const S = load(['ppSvg'], {});
  // a low at 226.2 with "O 222.5" drawn across just under it (the NBA preview's Total tile): the low's label, under the point, sat on that line
  const P = [[0, 226.2], [100, 228], [200, 230], [300, 235], [400, 241.6]];
  const h = (() => { try { return S.ppSvg(P, { refs: [{ v: 222.5, lab: 'O 222.5', cls: 'pb' }, { v: 258.5, lab: 'U 258.5', cls: 'pb' }] }); } catch { return ''; } })();
  const lineY = [...h.matchAll(/<line class="pr pb" [^>]*y1="([\d.]+)"/g)].map(m => +m[1]);
  const lo = /<text class="ph" x="[\d.]+" y="([\d.]+)" text-anchor="middle">226\.2<\/text>/.exec(h), pt = /<circle class="pd" cx="[\d.]+" cy="([\d.]+)" r="2"\/><text class="ph" x="[\d.]+" y="[\d.]+" text-anchor="middle">226\.2/.exec(h);
  T('b7a. the low\'s label goes above its point when under it would sit on a line drawn across ("226.2" sat on "O 222.5")', () => { const y = lo ? +lo[1] : NaN; return [!!lo && !!pt && y < +pt[1] && lineY.every(l => !(l >= y - 7 && l <= y + 2)), [y, pt && pt[1], lineY]]; });
  const h2 = (() => { try { return S.ppSvg(P, { refs: [{ v: 258.5, lab: 'U 258.5', cls: 'pb' }] }); } catch { return ''; } })();
  T('b7b. (guard) with no line near it the low\'s label is under its point, as before', () => { const m = /<circle class="pd" cx="[\d.]+" cy="([\d.]+)" r="2"\/><text class="ph" x="[\d.]+" y="([\d.]+)" text-anchor="middle">226\.2/.exec(h2); return [!!m && +m[2] > +m[1], m && [m[1], m[2]]]; });
}
T('b7c. the chart takes the tile\'s whole width, on every device (1.82.0, the look; the phone alone before)', () => [/width:100%/.test(rule('.ppc')) && !rules.some(([s, b]) => /\.ppc$/.test(s) && /max-width:\s*\d/.test(b)), rule('.ppc')]);

// ── b8: the quarters grid ──
T('b8. "so far" in the quarters grid kept whole (.bqn, nowrap) — its words as they were', () => [/\$\{on \? ' <span class="bqn">so far<\/span>' : ''\}/.test(SRC) && /white-space:\s*nowrap/.test(rule('.lbq .bqn')), rule('.lbq .bqn')]);

done();
