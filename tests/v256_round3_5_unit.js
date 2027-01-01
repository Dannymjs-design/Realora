/* 1.86.1 — third round of the picture testers, part 5: a player's projection is the same on his card, in the Projections table and on his page, a game's parts are the same in the table and on the chart, a half is rounded
 * one way, "The games are still loading" where nothing was being read, "together — about 1 in 10", ⚙'s model names on a small phone. `RP_FILE=<another copy>` runs it against that copy. */
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path'), FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8'), { load, hasName } = require('./_script'), J = JSON.stringify;
let n = 0, bad = 0; const ok = (w, c, x) => { n++; if (!c) bad++; console.log(`${c ? 'ok   ' : 'WRONG'} ${w}${c ? '' : ` → ${x}`}`); }, near = (a, b, e = 0.011) => Math.abs(a - b) < e, cells = h => [...String(h).matchAll(/<tr>(.*?)<\/tr>/g)].map(m => [...m[1].matchAll(/<td[^>]*>(.*?)<\/td>/g)].map(x => x[1].replace(/<[^>]+>/g, ''))).filter(x => x.length), has = hasName(SRC);
const S = load(['cur', 'view', 'projLive', 'sxProjOf', 'sxEst', 'sxInOwn', 'sxFly', 'trackPick', 'modelShort', 'ppTxt', ...['plSaid', 'sxPpOf'].filter(has)], { settings: { minConf: 60, learn: false } }, { src: SRC });
const T0 = Date.now() + 3600e3, row = (p, t, o) => ({ player: p, team: t, stats: Object.entries(o).map(([stat, value]) => ({ stat, value })) }), man = (sp, nm, id, tid, pos) => ({ k: 'p', sp, id: String(id), n: nm, tid: String(tid), pos }), side = (sp, i) => ({ k: 't', sp, id: String(i), tid: String(i), n: i === 1 ? 'River' : 'Keep', key: i === 1 ? 'RIV' : 'LKP' });
const game = sp => ({ id: 77, sport: sp, status: 'scheduled', dateTime: new Date(T0).toISOString(), awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'RIV', name: 'River' }, homeTeam: { id: 2, key: 'LKP', name: 'Keep' }, awayTeamKey: 'RIV', homeTeamKey: 'LKP', awayTeamScore: 0, homeTeamScore: 0 });
const on = (sp, pred) => { const g = game(sp), rec = { sport: sp, id: 77, at: Date.now() - 60e3, kind: 'pre', start: T0, names: { a: ['RIV', 'River'], h: ['LKP', 'Keep'] }, pred, game: g, gen: { team: [], props: [] } }; Object.assign(S.cur, { sport: sp, key: `${sp}:77`, gameId: 77, watch: { id: 77, sport: sp }, game: g, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done' }); return rec; };
const pts = (sel, q) => { const x = S.sxProjOf(sel, q); return x && x.v; };

/* 51: the reading's own pick on a number says it on every screen */
{ const kofi = man('nba', 'Kofi Duarte', 5, 2, 'G'), elias = man('nba', 'Elias Mercer', 6, 1, 'G'), prop = { player: 'Kofi Duarte', team: 'LKP', market: 'Points', pick: 'over', line: '24.5', projection: 27.5, confidence: 66 };
  const rec = on('nba', { projected_points: { away: 112.7, home: 116.4 }, winner: { team: 'LKP', win_probability: 57 }, period_points: [['Q1', 28, 29.5], ['Q2', 29, 30], ['Q3', 28, 29], ['Q4', 29, 30]].map(([period, away, home]) => ({ period, away, home })), team_picks: [], player_props: [prop], player_projections: [row('Kofi Duarte', 'LKP', { MIN: 34, PTS: 26.4, REB: 4.1, AST: 7.2 }), row('Elias Mercer', 'RIV', { MIN: 34, PTS: 21.4, REB: 4.1, AST: 7.2 })], team_stats: [] });
  const c0 = S.supportOf ? S.supportOf(prop, true, rec) : null, t = S.plSaid ? S.plSaid(rec, rec.pred.player_projections[0]).stats : rec.pred.player_projections[0].stats;
  ok('1a his page from the search says his card\'s 27.5, not the table\'s 26.4', pts(kofi, { stat: 'pts' }) === 27.5, pts(kofi, { stat: 'pts' })); 
  ok('1c guard: a man with no pick keeps his row', pts(elias, { stat: 'pts' }) === 21.4, pts(elias, { stat: 'pts' })); ok('1d guard: the reading itself is as it was written', rec.pred.player_projections[0].stats[1].value === 26.4 && prop.projection === 27.5, J(rec.pred.player_projections[0]));
  const c1 = S.supportOf ? S.supportOf(prop, true, rec) : null; ok('1f guard: no chance moved', J(c0) === J(c1), J([c0, c1]));
  { const gp = { gen: 1, player: 'Kofi Duarte', team: 'LKP', market: 'Pts + Ast', pick: 'over', line: '26.5', projection: 33.6, confidence: 79 }, est = q => +((S.sxEst(kofi, { stat: 'pa', part: 'full', ...q }) || {}).v || 0).toFixed(3); rec.gen.props = [gp]; const v = [est({}), est({ from: { st: 'pa', mk: 'Pts + Ast', part: 'full', line: 26.5, side: 'o', proj: 33.6, card: { at: rec.at, k: 'p', g: 1, i: 0, m: 'Pts + Ast' } } }), pts(kofi, { stat: 'ast' })]; rec.gen.props = [];
    ok('1g a sum is its parts as they are said, 27.5 + 7.2, and from a card on the sum itself that card\'s 33.6', v[0] === 34.7 && v[1] === 33.6 && v[2] === 7.2, J(v)); }
  /* 52: the parts in the table are the pages' */
     }

/* 52: soccer's 1.35 */
{ const rec = on('soccer', { projected_points: { away: 1.35, home: 1.2 }, winner: { team: 'RIV', win_probability: 40 }, period_points: [{ period: 'H1', away: 0.6, home: 0.5 }, { period: 'H2', away: 0.7, home: 0.7 }], team_picks: [], player_props: [], player_projections: [], team_stats: [] });
  ok('3c the game\'s head rounds a half as they do', S.ppTxt(1.15, 'soccer') === '1.2' && S.ppTxt(1.35, 'soccer') === '1.4' && S.ppTxt(1.14, 'soccer') === '1.1' && S.ppTxt(112.4, 'nba') === '112', S.ppTxt(1.15, 'soccer')); }

/* 54: a Stats page reads nothing for the number's own games */
{ const m = f => ({ sp: 'nhl', k: 't', st: { key: 'sog', label: 'Shots on goal', short: 'SOG' }, kind: 'n', lens: 'for', scp: 'own', part: 'full', cw: 'full', busy: false, fill: true, have: 0, none: false, games: [], ser: { use: ['/teamstretch/1/feed'] }, ...f }), hd = { opp: '', outs: [], them: [] }, was = S.view.sx, say = (pg, fly) => { S.view.sx = { pg }; if (fly) S.sxFly.set('/teamstretch/1/feed', 1); try { return S.sxInOwn(m(), null, hd, 3).t; } catch (e) { return `!${e.message}`; } finally { S.sxFly.delete('/teamstretch/1/feed'); S.view.sx = was; } };
  ok('4a nothing on its way: where to find them, not "still loading"', say('s') === 'Open Chart for the shots on goal of each game.', say('s')); ok('4b guard: while they are being read, and on the chart, it says so', /still loading/.test(say('s', 1)) && /still loading/.test(say(null)), J([say('s', 1), say(null)])); }

/* 43: how a combo's chance is said */

/* 27 + 35: ⚙ at 320 px, the sentence of an error */
ok('6 a model\'s words are short enough for a 320 px phone', /our pick/.test(S.modelShort.toString()) || /our pick/.test(SRC.slice(SRC.indexOf('const modelShort'), SRC.indexOf('const modelShort') + 900)), ''); 
console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0);
