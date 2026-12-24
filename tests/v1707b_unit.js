// 1.70.7 (B) — the second design critique's tiles (Dec 20 2026; the user: "Lets do it all"). Display only: no request, nothing new to Claude,
// Edge, the review, the learners or the problem log, never a price. The findings checked here:
//   F5  the Winner tile led with a spread ("RIV +10.5 97% now" big, "RIV to win: a coin flip now" small under it): it leads with who wins —
//       the chance at the winner's bar, the coin flip and its lean under it (1.28: never a red number) — and the line at your bar is a second
//       row (wrow2); spread / handicap / run line / puck line cards have their own group, "Spread", never "Who wins" (cardCat)
//   F11 the path chart's caption said again what the chart draws: "high · low" alone, its full words its hover title
//   F12 desktop tiles two-up only when each is 300 px wide or more, so the chart's labels draw at 10 px or more
//   F31 the NHL's pairs ("28–30") never break across lines (nwr)
//   F32 Real's momentum line carries the team keys at its ends (moSpkOf's keyed)
//   F34 the disagreement banner names this reading's line and the earlier pick it takes the other side of
//   F39 a coin flip's final says who won and how it leaned — "✓ CHI won — leaned CHI", never "✓ coin flip"
//   F41 the Total tile's "Wait for the drop" row at 4.5:1 or more
// Each check fails on 1.70.6 (RP_FILE=<its copy>, e.g. `git show 63c0bf6:real-predictor.user.js`), but the guards. The games are made up.
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, `threw: ${String(e && e.message).slice(0, 200)}`]; } check(what, !!r[0], r[1]); };
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const a0 = SRC.indexOf('const CSS = `'), CSS = a0 > 0 ? SRC.slice(a0, SRC.indexOf('\n  `;', a0)) : '';
const rules = []; { const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(CSS))) rules.push([m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' '), m[2]]); }
const rule = sel => rules.filter(([s]) => s === sel).map(([, b]) => b).join(';');
const vars = Object.fromEntries([...CSS.matchAll(/--([a-z0-9]+):\s*(#[0-9a-f]{6})/g)].map(m => [m[1], m[2]]));
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lumC = c => { const x = c.map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * x[0] + 0.7152 * x[1] + 0.0722 * x[2]; };
const ratioC = (a, b) => { const x = lumC(a), y = lumC(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const varOf = v => (/var\(--([a-z0-9]+)\)/.exec(v) || [])[1];

T('0. (guard) the stylesheet and its colours are read', () => [CSS.length > 20000 && rules.length > 500 && vars.dim && vars.card && vars.mid, `${CSS.length} chars, ${rules.length} rules`]);

// ── F5 / F39: the Winner tile before the game and at the final ──
const NB = { a: ['MIL', 'Milwaukee', 'Bucks'], h: ['CHI', 'Chicago', 'Bulls'] };
const nbaGame = (x = {}) => ({ id: 9, sport: 'nba', status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'MIL', name: 'Bucks' }, homeTeam: { key: 'CHI', name: 'Bulls' }, period: 0, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 3600e3).toISOString(), ...x });
const finalG = (a, h) => nbaGame({ status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, dateTime: new Date(Date.now() - 4 * 3600e3).toISOString(), gameEndDateTime: new Date(Date.now() - 1800e3).toISOString() });
const TP = (market, pick, confidence, team) => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a' });
const recOf = picks => ({ at: Date.now() - 5 * 3600e3, ver: 'test', kind: 'pre', sport: 'nba', label: 'MIL @ CHI', names: NB, bar: 60, frac: 1, fracRaw: 1, live: null,
  pred: { summary: 's', projected_points: { away: 113, home: 118 }, winner: { team: 'CHI', win_probability: 55, projected_score: 'MIL 113 - CHI 118' }, team_picks: picks, player_props: [], player_projections: [] } });
const vOf = h => { const t = (h.split('<div class="tile">')[1] || '').split(/<div class="tile/)[0]; return (t.split('<div class="v">')[1] || '').split('<div class="bar')[0]; }; // (the Winner tile's value, to its bar)
{
  const S = load(['cur', 'view', 'predHtml', 'winnerShown', 'tagBets', 'cardCat'], { settings: { totalsHigh: false, minConf: 60, learn: true } });
  const show = (rec, game) => { Object.assign(S.cur, { sport: 'nba', key: 'nba:9', gameId: 9, game, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null }); S.view.lmode = 'pre'; S.view.tab = 'team'; return String(S.predHtml()); };
  const row = recOf([TP('Moneyline', 'CHI', 55, 'CHI'), TP('Spread', 'CHI +4.5', 74, 'CHI')]); S.tagBets(row.pred, NB, 'nba');
  const flip = recOf([TP('Spread', 'MIL +7.5', 70, 'MIL')]); S.tagBets(flip.pred, NB, 'nba');
  T('F5 (guard) the fixtures: a 55% winner with a + handicap at your bar is winnerShown\'s "row", with none its "flip"', () => { const a = S.winnerShown(row), b = S.winnerShown(flip); return [a?.kind === 'row' && a.txt === 'CHI +4.5' && b?.kind === 'flip', [a?.kind, a?.txt, b?.kind]]; });
  T('F5a. the Winner tile leads with who wins — the coin flip and its lean, no red number — never the handicap (1.70.6: "CHI +4.5 74%" was its big number)', () => { const v = vOf(show(row, nbaGame())); return [/^<span class="dim">coin flip<\/span><div class="ts">leans CHI<\/div>/.test(v) && !/55%/.test(v) && !/^CHI \+4\.5/.test(txt(v)), txt(v)]; });
  T('F5b. …the line at your bar is its second, smaller row, in its own colour: "The line at your bar: CHI +4.5 74%"', () => { const v = vOf(show(row, nbaGame())); return [/<div class="ts wrow2"><span class="dim">The line at your bar:<\/span> <b>CHI \+4\.5<\/b> <span class="g-c">74%<\/span><\/div>/.test(v) && txt(v) === 'coin flip leans CHI The line at your bar: CHI +4.5 74%' && /\.tile \.wrow2\{[^}]*font-size:12\.5px/.test(CSS), txt(v)]; });
  T('F5c. (guard) with no line at your bar the tile is 1.28\'s coin flip — no number, no bar, no second row', () => { const h = show(flip, nbaGame()), v = vOf(h); return [txt(v) === 'coin flip leans CHI' && !/wrow2|\d+%/.test(v) && !/<div class="bar/.test((h.split('<div class="tile">')[1] || '').split('<div class="tile">')[0].split('</div></div>')[0]), txt(v)]; });
  T('F5d. spread, handicap, run line and puck line cards are grouped under "Spread", never "Who wins"; a moneyline and a double chance stay in "Who wins"', () => {
    const c = (market, pick, sp) => S.cardCat({ market, pick }, false, sp);
    const sp = [c('Spread', 'BOS -2.5', 'nba'), c('Asian Handicap', 'ATA +1.5', 'soccer'), c('Run Line', 'NYY -1.5', 'mlb'), c('Puck Line', 'TOR +1.5', 'nhl')], w = [c('Moneyline', 'BOS', 'nba'), c('Double Chance', 'ATA or Draw', 'soccer'), c('Draw No Bet', 'ATA', 'soccer')];
    return [sp.every(x => x.k === 'spread' && x.name === 'Spread') && w.every(x => x.k === 'win') && c('Total Points', 'Over 214.5', 'nba').k === 'total' && c('1st Quarter Spread', 'BOS -1.5', 'nba').k === 'part', [...sp, ...w].map(x => `${x.k}:${x.name}`).join(' ')];
  });
  T('F5e. …"Spread" comes right after "Who wins" in the cards (CAT_ORDER)', () => [/const CAT_ORDER = \['win', 'spread', 'total'/.test(SRC), (/const CAT_ORDER = [^;]*;/.exec(SRC) || [''])[0]]);
  T('F39a. a coin flip\'s final, its lean won: "✓ CHI won — leaned CHI" (1.70.6: "✓ coin flip leans CHI")', () => { const v = vOf(show(flip, finalG(108, 118))); return [txt(v) === '✓ CHI won — leaned CHI' && /<span class="res win"/.test(v), txt(v)]; });
  T('F39b. …its lean lost: "✗ MIL won — leaned CHI"', () => { const v = vOf(show(flip, finalG(120, 108))); return [txt(v) === '✗ MIL won — leaned CHI' && /<span class="res loss"/.test(v), txt(v)]; });
  T('F39c. …with a line at your bar, that line\'s own mark stays on its second row: "✗ MIL won — leaned CHI · ✓ The line at your bar: CHI +4.5" (CHI lost by 2)', () => { const v = vOf(show(row, finalG(110, 108))); return [/^✗ MIL won — leaned CHI ✓ The line at your bar: CHI \+4\.5 74%$/.test(txt(v)), txt(v)]; });
}

// ── F11 / F12: the path chart ──
{
  const NM = { a: ['SAC', 'Kings'], h: ['OKC', 'Thunder'] };
  const g = { id: 5, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, homeTeamId: 18, awayTeamId: 30, period: 4, periodName: '4', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 90, homeTeamScore: 92, awayTeam: { id: 30, key: 'SAC' }, homeTeam: { id: 18, key: 'OKC' } };
  const S = load(['cur', 'ppPath', 'ppHtml'], { settings: { minConf: 60 }, pjpath: { 'nba:5': { at: Date.now(), t: [[250, 137.5], [600, 141], [1500, 145], [2400, 141.8]] } } });
  Object.assign(S.cur, { sport: 'nba', key: 'nba:5', gameId: 5, game: g, data: { names: NM } });
  const P = S.ppPath('t', { have: 0, more: 141.8, secs: 2880 - 2400 }, 'a', g, 'nba', 'nba:5'), h = S.ppHtml(P, { sp: 'nba', what: 'total', refs: [{ v: 144.5, lab: 'U 144.5', cls: 'pb' }] });
  const cap = (/<\/svg><div class="dim"[^>]*>([^<]*)<\/div>/.exec(h) || [])[1], tip = (/<\/svg><div class="dim" title="([^"]*)">/.exec(h) || [])[1];
  T('F11a. the caption under the chart says the high and the low alone: "high 145.0 · low 137.5" (1.70.6: "Since Q1 7:50: high 145.0 (Q3 11:00) · low 137.5 (Q1 7:50) · now 141.8")', () => [cap === 'high 145.0 · low 137.5', cap]);
  T('F11b. …its full words — since when, the moments, the number now — are its hover title', () => [tip === 'Since Q1 7:50: high 145.0 (Q3 11:00) · low 137.5 (Q1 7:50) · now 141.8', tip]);
  T('F11c. (guard) a ★ line still puts the whole chart inside .nolog', () => { const h2 = S.ppHtml(P, { sp: 'nba', refs: [{ v: 144, lab: '★ U 144', cls: 'ps', star: 1 }] }); return [/^<div class="lw ppw nolog"/.test(h2) && !/nolog/.test(h), h2.slice(0, 60)]; });
  T('F12a. a tile in play has the panel\'s whole width (1.82.0, the look: one open at a time — two-up from 300 px a tile before)', () => { const b = rules.find(([s]) => s === '.headline.lkh'); return [!!b && b[1] === 'display:block' && !rules.some(([s, x]) => /\.headline:has\(>\.lad\)/.test(s)), b && b[1]]; });
  T('F12b. …so the chart\'s labels draw at 12 px or more: their units of its 200-wide box on the open tile of a 420 px panel, less the panel\'s and the tile\'s padding (1.82.0; 10 px on a 300 px tile before)', () => {
    const pad = (/padding:\s*(\d+)px/.exec(rule('.lkh>.tile')) || [])[1], mw = /max-width/.test(rule('.ppc')) ? 0 : 1e3, fz = +(/font-size:\s*([\d.]+)px/.exec(rule('.ppc text')) || [])[1], W = +(/viewBox="0 0 \$\{W\} \$\{H\}"/.test(SRC) && 200);
    const at = w => { const drawn = Math.min(mw, w - 2 - 24 - 2 * +pad - 2); return (fz * drawn) / W; }; // (and never under 1.70.7's 10 px on the narrowest phone)
    return [at(420) >= 12 && at(360) >= 10, `${fz} units: ${at(420).toFixed(1)} px at 420, ${at(360).toFixed(1)} px at 360`];
  });
}

// ── F31: the NHL's pairs ──
{
  const NM = { a: ['NYR', 'Rangers'], h: ['PHI', 'Flyers'] }, TEAMS = [{ id: 3, key: 'NYR', name: 'Rangers' }, { id: 4, key: 'PHI', name: 'Flyers' }];
  const g = { id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 2, awayTeamId: 3, homeTeamId: 4, awayTeam: TEAMS[0], homeTeam: TEAMS[1], season: 2026, seasonType: 'regularseason' };
  const TS = [{ team: 'NYR', stat: 'Shots on goal', value: 29 }, { team: 'PHI', stat: 'Shots on goal', value: 27 }, { team: 'NYR', stat: 'Penalty minutes', value: 8 }, { team: 'PHI', stat: 'Penalty minutes', value: 9 }];
  const rec = { sport: 'nhl', kind: 'pre', at: Date.now() - 3600e3, label: 'NYR @ PHI', names: NM, frac: 1, fracRaw: 1, pred: { projected_points: { away: 2.8, home: 3.2 }, winner: { team: 'PHI', win_probability: 55 }, team_picks: [], player_props: [], team_stats: TS } };
  const TB = [{ teamId: 3, statValues: sv({ sog: 16, pim: 4, 'pp%': 50, ppo: 2 }) }, { teamId: 4, statValues: sv({ sog: 16, pim: 4, 'pp%': 50, ppo: 2 }) }];
  const S = load(['cur', 'hkSpecHtml', 'hkShotHtml'], { settings: { minConf: 60 } });
  Object.assign(S.cur, { sport: 'nhl', watch: { sport: 'nhl', id: 77 }, key: 'nhl:77', game: g, liveBox: [], liveTeamBox: TB, boxAt: Date.now(), preds: { pre: rec } });
  T('F31a. the penalty minutes and the reading\'s, each pair one piece that never breaks: "4–4", "8–9"', () => { const h = S.hkSpecHtml(rec, g, TB, NM); return [/penalty minutes <span class="nwr">4–4<\/span> \(the reading <span class="nwr">8–9<\/span>\)/.test(h), txt(h)]; });
  T('F31b. the shots\' finishing and the reading\'s shots — "19% – 13%", "29–27" — each one piece; .nwr never wraps', () => { const h = S.hkShotHtml(rec, g, TB, NM); return [/scored on <span class="nwr">19% – 13%<\/span>/.test(h) && /the reading <span class="nwr">29–27<\/span>/.test(h) && /white-space:\s*nowrap/.test(rule('.nwr')), txt(h)]; });
}

// ── F32: Real's momentum line with its team keys ──
{
  const gh = { id: 7, sport: 'nhl', status: 'inprogress', period: 3, periodName: '3', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'NJD' }, homeTeam: { key: 'NYR' } };
  const r = { at: Date.now() - 3600e3, ver: 'test', kind: 'pre', sport: 'nhl', label: 'NJD @ NYR', names: { a: ['NJD'], h: ['NYR'] }, frac: 1, fracRaw: 1, bar: 60, live: null, pred: { summary: 's', winner: { team: 'NYR', win_probability: 60 }, projected_points: { away: 2.8, home: 3.1 }, team_picks: [], player_props: [], player_projections: [] } };
  const S = load(['cur', 'pushMem', 'pushTile', 'moSpkOf'], { settings: { minConf: 60 } });
  Object.assign(S.cur, { sport: 'nhl', key: 'nhl:7', gameId: 7, watch: { sport: 'nhl', id: 7 }, game: gh, data: r, preds: { pre: r, live: null, half: null, live2: null }, liveBox: [], liveTeamBox: [], boxAt: Date.now(), phase: 'done' });
  const pts = []; for (let m = 18; m <= 50; m++) pts.push([m / 60, m >= 40 ? 0.6 : -0.1]); // (NYR, at home, on top the last 10 minutes)
  S.pushMem.set('nhl:7', { run: null, mo: { pts, at: Date.now() - 20e3 }, s: [], h1: 45 });
  T('F32a. on the Winner tile, under "Real\'s momentum: NYR on top", the line carries the team keys at its ends — the home side\'s at its top, the away side\'s at its bottom', () => { const h = S.pushTile('<div class="tile wtile"><b>Winner</b></div>', r, r.names); return [/Real's momentum/.test(txt(h)) && /<svg class="spk2"[^]*?<\/svg><span class="mok"><span>NYR<\/span><span>NJD<\/span><\/span>/.test(h) && /\.mok\{[^}]*flex-direction:column/.test(CSS), txt(h)]; });
}

// ── F34: the disagreement banner ──
{
  const NM = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
  const g = { id: 4, sport: 'soccer', status: 'inprogress', isClosed: false, period: 1, periodName: '1st', timeRemainingMinutes: 30, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'ATA', name: 'Atalanta' }, homeTeam: { key: 'LEC', name: 'Lecce' } };
  const T1 = (market, pick, confidence, team = 'game') => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a' });
  const pre = { at: Date.now() - 4 * 3600e3, ver: 'test', kind: 'pre', what: 'pre-game', sport: 'soccer', label: 'ATA @ LEC', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null, pred: { summary: 's', projected_points: { away: 1.5, home: 1.0 }, winner: { team: 'ATA', win_probability: 50 }, team_picks: [T1('Total Goals', 'Under 3.5', 80)], player_props: [], player_projections: [] } };
  const live = { at: Date.now() - 60e3, ver: 'test', kind: 'live', sport: 'soccer', label: 'ATA @ LEC', names: NM, frac: 0.7, fracRaw: 0.7, bar: 60, live: { away: 2, home: 1 }, pred: { summary: 's', projected_points: { away: 2.6, home: 1.6 }, winner: { team: 'ATA', win_probability: 62 }, team_picks: [T1('Total Goals', 'Over 3.5', 78)], player_props: [], player_projections: [] },
    against: [{ ...pre, what: 'pre-game' }] };
  const S = load(['cur', 'view', 'predHtml', 'tagBets'], { settings: { totalsHigh: false, minConf: 60, learn: true } });
  S.tagBets(pre.pred, NM, 'soccer'); S.tagBets(live.pred, NM, 'soccer');
  Object.assign(S.cur, { sport: 'soccer', key: 'soccer:4', gameId: 4, game: g, data: live, preds: { pre, live, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null }); S.view.lmode = 'slot'; S.view.which = 'live'; S.view.tab = 'team';
  const h = (() => { try { return String(S.predHtml()); } catch (e) { return `threw ${e.message}`; } })(), ban = txt((/<div class="warn agr exf">[^]*?<\/div><\/div>|<div class="warn"><b>This reading disagrees[^]*?<\/div>/.exec(h) || [''])[0]).replace(/^Disagrees with your pre-game pick: .*?[▸▾] Why it doesn't switch /, '');
  // (1.70.10, the reviews' U6: the banner leads with the two calls — "Disagrees with your pre-game pick: Over 3.5 78% now · you had Under 3.5 80%
  //  — tracked below ↓" — and its sentences, word for word as F34 left them, sit behind exFold's "Why it doesn't switch": the lead is taken off
  //  here and F34's words read as before; v17010r_unit pins the lead)
  T('F34a. the banner names both: "It has Over 3.5 (78%) — your pre-game pick was Under 3.5 (80%), still tracked under the picks ↓" (1.70.6 named neither)', () => [/^This reading disagrees with a pick from the pre-game reading\. It has Over 3\.5 \(\d+%\) — your pre-game pick was Under 3\.5 \(80%\), still tracked under the picks ↓\./.test(ban), ban]);
  T('F34b. (guard) …and says where that pick is followed once only (no second "the earlier pick stays tracked under the picks")', () => [(ban.match(/tracked under the picks/g) || []).length === 1 && /isn't a reason to switch sides/.test(ban), ban]);
}

// ── F41: the "Wait for the drop" row on the Total tile ──
T('F41. the Total tile\'s "Wait for the drop" row (.ldr .lw.ldrop) at 4.5:1 or more on its own tinted ground (1.70.6: --mute, 4.49:1)', () => {
  const c = varOf(rule('.ldr .lw.ldrop')); if (!c) return [false, 'no colour of its own'];
  const card = rgb(vars.card), mid = rgb(vars.mid), ground = card.map((x, i) => x * 0.92 + mid[i] * 0.08), r = ratioC(rgb(vars[c]), ground);
  return [r >= 4.5, `--${c} ${r.toFixed(2)}:1`];
});
done();
