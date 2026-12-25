// 1.69.0 (b) — no "Rarely miss" section. The user, Dec 17 2026: "i think rarely miss section needs to be removed" — asked where its lines go,
//   "In the lists, not legs": a line read at 90%+ (not a plain who-wins pick) is a card in its own group on Team picks and Props, and its
//   question's card on the Live board; still out of Top picks, the Spread / Total tiles, the combos' legs and the games list's legs, as 1.51 had it.
//   The fixtures are made up.
// Run: node tests/v169b_unit.js   (RP_FILE=<another copy of the script> runs it on that one: on 1.68.0 the section checks fail)
'use strict';
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const strip = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
const has = n => new RegExp(`\\b${n}\\b`).test(SRC);
const opt = names => names.filter(n => has(n.replace(/^~/, '')));
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 44, value: '', get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener() {}, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const doc = () => { const r = mkEl(); return { title: '', createElement: () => ({ attachShadow: () => r, remove() {} }), documentElement: { contains: () => true, appendChild() {} } }; };

(async () => {
  const NAMES = opt(['predHtml', 'cur', 'view', 'lbBuild', 'lbHtml', 'cardsHtml', 'sorted', 'mount', 'nearSure', 'NEAR_SURE', 'topPicks', 'l2Html', 'L2_NAMES']);
  const S = load(NAMES, { settings: { totalsHigh: false, minConf: 60, auto: true, learn: true, dailyBudget: 3, open: true } }, { doc: doc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)), file: FILE });
  const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
  const T = (market, pick, confidence, team = 'game', counts = 'score') => ({ market, pick, confidence, team, counts, reason: 'GOALS: r.', against: 'a' });
  const rec = { at: Date.now() - 20 * 60000, ver: 'test', kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names, frac: 1, fracRaw: 1, bar: 60, live: null,
    pred: { summary: 'Tight game.', winner: { team: 'ATA', win_probability: 64, projected_score: 'ATA 2 - LEC 1' }, projected_points: { away: 1.6, home: 1.0 }, period_points: [], team_stats: [], market_reads: [],
      team_picks: [T('Total Goals', 'Under 6.5', 95), T('Total Goals (alt)', 'Under 3.5', 80), T('Moneyline', 'ATA', 72, 'ATA'), T('Asian Handicap', 'LEC +2.5', 93, 'LEC'), T('Overtime', 'No', 97), T('LEC Team Total', 'Under 1.5', 74, 'LEC')],
      player_props: [{ player: 'Charles De Ketelaere', team: 'ATA', market: 'Shots', line: '1.5', pick: 'over', projection: 2.2, confidence: 66, reason: 'r', against: 'a' },
        { player: 'Ademola Lookman', team: 'ATA', market: 'Goals', line: '0.5', pick: 'under', projection: 0.3, confidence: 91, reason: 'r', against: 'a' }],
      player_projections: [], poll_picks: [], key_factors: ['k'], risks: ['r'] }, gen: null };
  const show = (tab, game = null, lm = 'pre') => { S.cur.data = rec; S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.game = game; S.cur.sport = 'soccer'; S.cur.phase = 'done'; S.cur.key = 'soccer:1'; S.view.tab = tab; S.view.userTab = true; S.view.lmode = lm; if (S.view.lbAll) S.view.lbAll.clear(); S.cur.liveBox = []; return String(S.predHtml()); };
  S.mount(); S.view.open = true;

  // ── Team picks ──
  const ht = show('team'), cards = (ht.split('<div class="tabs')[1] || ht).split('Who wins')[1] || '';
  check('1. Team picks: no "Rarely miss" section — no heading, no fold key p|sure / t|sure', !/Rarely miss/i.test(ht) && !/data-k="[tp]\|sure"/.test(ht), strip(ht).slice(0, 400));
  check('…the lines read at 90%+ are cards in their own groups: Under 6.5 (95) in Goals, LEC +2.5 (93), overtime No (97)', /<span class="cv"><\/span>Goals<\/span>/.test(ht) && /Under 6\.5/.test(cards) && /LEC \+2\.5/.test(cards) && /Overtime/.test(cards), strip(cards).slice(0, 500));
  const goals = (ht.split('<span class="cv"></span>Goals</span>')[1] || '').split('<div class="catg')[0];
  check('…in the Goals group, among the other total lines, strongest first (Under 6.5 95% before Under 3.5 80%)', /Under 6\.5/.test(goals) && goals.indexOf('Under 6.5') < goals.indexOf('Under 3.5'), strip(goals).slice(0, 300));
  const topS = (ht.split('Top picks')[1] || '').split('Who wins')[0];
  check('2. still out of Top picks (a highlight): Under 3.5 is there, never Under 6.5, LEC +2.5, overtime No or Lookman', /Under 3\.5/.test(topS) && !/Under 6\.5|LEC \+2\.5|Overtime|Lookman/.test(topS), strip(topS).slice(0, 300));
  const tiles = [...ht.matchAll(/<div class="k">([^<]*)<\/div><div class="v">([\s\S]*?)<\/div><\/div>/g)].map(m => [m[1], strip(m[2])]);
  const tot = (tiles.find(x => x[0] === 'Total') || [])[1] || '';
  check('…and out of the Total tile: Under 3.5 (80), never Under 6.5 (95, the strongest total)', /Under 3\.5/.test(tot) && !/6\.5/.test(tot), tiles);
  check('…nearSure still names them (the legs and tiles leave them out by it): Under 6.5, LEC +2.5, Lookman — not the moneyline', typeof S.nearSure === 'function' && S.nearSure(rec.pred.team_picks[0], false, names, 'soccer') && S.nearSure(rec.pred.team_picks[3], false, names, 'soccer') && S.nearSure(rec.pred.player_props[1], true, names, 'soccer') && !S.nearSure(rec.pred.team_picks[2], false, names, 'soccer'));

  // ── Props ──
  const hp = show('props');
  check('3. Props: no "Rarely miss" section — Lookman Under 0.5 goals (91) is a card in its own group', !/Rarely miss/i.test(hp) && /Lookman/.test(hp.split('<div class="tabs')[1] || ''), strip(hp).slice(0, 300));

  // ── the Live board ──
  const game = { id: 1, sport: 'soccer', status: 'inprogress', period: 1, timeRemainingMinutes: 20, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 11, homeTeamId: 22, awayTeam: { key: 'ATA' }, homeTeam: { key: 'LEC' } };
  const hl = show('team', game, 'live'), hs = strip(hl);
  // (1.84.24, the owner, Dec 25 2026, one line everywhere: the question's card is the line the tile names, with room of 3 points, not the reading's own at 95%)
  check('4. the Live board: no "Rarely miss" section — the total question has one card, the line the tile names (Under 3.5)', !/Rarely miss/i.test(hl) && /Total Goals(?: \(alt\))? Under 3\.5 \d+%/.test(hs) && !/Total Goals Under 6\.5 \d+% ☆/.test(hs), hs.slice(0, 600));

  // ── the source ──
  check('5. sureHtml is gone, and nothing draws "Rarely miss ·"', !/(?:function |const )sureHtml\b/.test(SRC) && !/Rarely miss ·/.test(SRC));
  check('…the multi-game list\'s legs and the combos\' legs still leave out a line read at 90%+ (nearSure in multiLegs; ns on a combo leg)', /return l\.c < SGP_SURE && !nearSure\(row, l\.isProp/.test(SRC) && /nearSure\(row, isProp, names, sport, c, ctx\.l2near/.test(SRC));
  check('…📈\'s second learner names them "Lines read at 90%+"', S.L2_NAMES && S.L2_NAMES.near === 'Lines read at 90%+', S.L2_NAMES && S.L2_NAMES.near);
  done();
})();
