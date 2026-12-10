// 1.62.2 — the v1.62.1 report's picks the live tracker couldn't read:
//   [1] soccer "Goals In Both Halves" / "No" (COM @ BET at 0-0, 38'): a goal in each half — the game's or one side's — yes / no, priced
//       from what is still to come and settled as soon as the halves say so; never "Over 1.5 in both halves", "to win both halves" or
//       both teams to score in both halves (which the plain both-teams-to-score check used to take for itself)
//   [2] nhl "Hits (own line)" / "Over 0.5" at 20:00 of the 1st: his row there, its counts blank — nothing played yet, so 0
//   [3] nhl "Anytime Goal Scorer" / "Under Anytime Goal Scorer": a to-score prop with no number is 0.5 (tracker, tidyProps, the log's why)
//   [4] the review's findings: a side from the pick's team or "Home / Away Team"; the 1st half's stoppage time; "(90 mins)"; only the plain
//       scorer's question is 0.5; no safer line for it
// V1622_FILE: another copy of the script (e.g. 1.62.1's) — these checks fail there.
const { load, check, done } = require('./_script');
const S = load(['trackPick', 'tidyProps', 'whyNoTrack', 'fillAlts', 'cur'], { settings: { minConf: 60, apiKey: 'test' } }, { file: process.env.V1622_FILE || undefined });
const T = (market, pick, team = 'game', more = {}) => ({ market, pick, confidence: 70, team, counts: 'score', reason: 'r', against: 'a', ...more });
const tp = (...a) => { try { return S.trackPick(...a); } catch (e) { return { err: String(e && e.message || e) }; } };

// ---- [1] soccer: goals in both halves
const names = { a: ['COM', 'Como'], h: ['BET', 'Real Betis'] };
const sg = (min, a, h, more = {}) => ({ status: 'inprogress', period: min > 45 ? 2 : 1, timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, ...more });
const srec = (more = {}) => ({ sport: 'soccer', label: 'COM @ BET', frac: 1, fracRaw: 1, names, live: null, pred: { projected_points: { away: 1.3, home: 1.4 } }, ...more });
const gbh = (pick, min, a, h, rec = srec(), market = 'Goals In Both Halves', team = 'game') => tp(T(market, pick, team), false, rec, sg(min, a, h), null);

const no38 = gbh('No', 38, 0, 0), yes38 = gbh('Yes', 38, 0, 0);
check('[1] at 0-0, 38\': "Goals In Both Halves" / "No" is tracked (the report: "can\'t read — none of the usual checks")', !!no38 && !no38.err && !no38.done && no38.p > 0.5 && no38.p < 1, no38);
check('[1] …"Yes" is its other side (the two add to 1), and says what is still needed', !!yes38 && Math.abs(yes38.p + no38.p - 1) < 1e-9 && /no goal yet/.test(yes38.txt), yes38 && `${yes38.p.toFixed(3)} · ${yes38.txt}`);
const yes38b = gbh('Yes', 38, 1, 0);
check('[1] a goal in the 1st half already: "Yes" now needs only one in the 2nd', !!yes38b && yes38b.p > yes38.p && /scored/.test(yes38b.txt), yes38b && `${yes38b.p.toFixed(3)} vs ${yes38.p.toFixed(3)}`);
const yes60none = gbh('Yes', 60, 1, 0, srec({ halfScore: [0, 0] })), no60none = gbh('No', 60, 1, 0, srec({ halfScore: [0, 0] }));
check('[1] no goal by the break: "Yes" lost, "No" won — settled at once', yes60none?.done === 'lost' && no60none?.done === 'won' && /no goal in the 1st half/.test(yes60none.txt), [yes60none, no60none]);
const yes60both = gbh('Yes', 60, 2, 0, srec({ halfScore: [1, 0] }));
check('[1] a goal in each half: "Yes" won', yes60both?.done === 'won' && yes60both.p === 1, yes60both);
const yes60open = gbh('Yes', 60, 1, 0, srec({ halfScore: [1, 0] }));
check('[1] a goal in the 1st, none yet in the 2nd: still open, priced from the rest of the match', !!yes60open && !yes60open.done && yes60open.p > 0.3 && yes60open.p < 1 && /none yet in the 2nd/.test(yes60open.txt), yes60open);
const yes85open = gbh('Yes', 85, 1, 0, srec({ halfScore: [1, 0] }));
check('[1] …and less likely the later it gets', !!yes85open && yes85open.p < yes60open.p, yes85open && `${yes85open.p.toFixed(3)} at 85' vs ${yes60open.p.toFixed(3)} at 60'`);
const side60 = gbh('Yes', 60, 1, 1, srec({ halfScore: [1, 0] }), 'Como to score in both halves', 'COM');
check('[1] one side\'s: "Como to score in both halves" at 1-1 (1-0 at the break) — Como still needs its 2nd-half goal', !!side60 && !side60.done && /^COM /.test(side60.txt), side60);
const side60w = gbh('Yes', 60, 2, 0, srec({ halfScore: [1, 0] }), 'Como to score in both halves', 'COM');
check('[1] …won once Como scores again', side60w?.done === 'won', side60w);
const overBH = gbh('Yes', 60, 2, 1, srec({ halfScore: [1, 1] }), 'Over 1.5 Goals In Both Halves');
check('[1] "Over 1.5 Goals In Both Halves" is another question — not settled as a goal in each half', !overBH || (!/both halves/.test(overBH.txt || '') && overBH.done !== 'won'), overBH);
const winBH = gbh('Yes', 60, 2, 0, srec({ halfScore: [1, 0] }), 'Como to win both halves', 'COM');
check('[1] "to win both halves" is another question too', !winBH || !/both halves/.test(winBH.txt || ''), winBH);
const bttsBH = gbh('Yes', 60, 1, 1, srec({ halfScore: [1, 1] }), 'Both Teams To Score In Both Halves');
check('[1] "Both Teams To Score In Both Halves" is no longer settled as plain both-teams-to-score ("both have scored" at 1-1 from the 1st half)', !bttsBH || bttsBH.done !== 'won', bttsBH);
const et = tp(T('Goals In Both Halves', 'Yes'), false, srec({ halfScore: [1, 0] }), { ...sg(100, 2, 1), period: 3 }, null);
check('[1] extra time: left to the review', !et || !/both halves/.test(et.txt || ''), et);

// ---- [2] nhl: a count blank at the opening seconds
const hn = { a: ['VGK', 'Golden Knights'], h: ['MTL', 'Canadiens'] };
const hrec = { sport: 'nhl', label: 'VGK @ MTL', frac: 1, fracRaw: 1, names: hn, live: null, pred: { projected_points: { away: 3.1, home: 2.8 } } };
const hg = (min, sec = 0) => ({ status: 'inprogress', period: 1, timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 1, homeTeamId: 2 });
const LABS = ['pts', 'goal', 'ast', '+/-', 'pim', 'sog', 'hits', 'blks', 'gva', 'tka', 'fo%', 'toi', 'pp toi', 'sh toi'];
const row = (name, vals = {}) => ({ player: { firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' ') }, statValues: LABS.map(label => ({ label, value: label in vals ? vals[label] : label === 'toi' || /toi/.test(label) ? '0:00' : '' })) });
const box = [row('Keegan Kolesar'), row('Mark Stone'), row('Nick Suzuki'), row('Cole Caufield')];
const hits = { player: 'Keegan Kolesar', market: 'Hits (own line)', line: '0.5', pick: 'over', projection: 2.1, range_low: 0, range_high: 4, confidence: 80, reason: 'r' };
const h20 = tp(hits, true, hrec, hg(20), box);
check('[2] "Hits (own line)" / "Over 0.5" at 20:00 of the 1st, his counts blank: tracked from 0 (the report: "no box column for the market")', !!h20 && !h20.err && !h20.done && h20.p > 0.5 && /has 0/.test(h20.txt), h20);
const h12 = tp(hits, true, hrec, hg(12), box);
check('[2] …but once the game has run, a row with nothing readable stays unread (1.39\'s rule: never a 0 for a player who has not been on)', !h12, h12);
const fo = tp({ ...hits, market: 'Faceoffs Won (own line)' }, true, hrec, hg(20), box);
check('[2] a market whose column his row doesn\'t have is never a 0, even at the opening seconds', !fo || fo.err, fo);

// ---- [3] the anytime scorer with no number
const any0 = { player: 'Mark Stone', market: 'Anytime Goal Scorer', line: 'Anytime Goal Scorer', pick: 'under', projection: 0.35, confidence: 70, reason: 'r' };
const box2 = [row('Keegan Kolesar', { toi: '4:10', goal: '0', sog: '1', hits: '2' }), row('Mark Stone', { toi: '5:02', goal: '0', sog: '1' }), row('Nick Suzuki', { toi: '5:30', goal: '0' }), row('Cole Caufield', { toi: '5:00', goal: '0' })];
const u = tp(any0, true, hrec, hg(14), box2);
check('[3] "Anytime Goal Scorer" / "Under Anytime Goal Scorer": tracked as Under 0.5 (the report: "no line")', !!u && !u.err && !u.done && u.p > 0.5 && /under 0\.5/.test(u.txt), u);
const box3 = box2.map(r => (r.player.lastName === 'Stone' ? row('Mark Stone', { toi: '9:02', goal: '1', sog: '3' }) : r));
const o = tp({ ...any0, pick: 'over' }, true, hrec, hg(8), box3), u2 = tp(any0, true, hrec, hg(8), box3);
check('[3] he scores: the over won, the under lost', o?.done === 'won' && u2?.done === 'lost', [o, u2]);
const pred = { player_props: [{ ...any0 }, { ...any0, market: 'First Goal Scorer', line: 'First Goal Scorer' }, { ...any0, market: 'Anytime Goal Scorer', line: '1.5' }, { ...any0, market: 'To score 2+ goals', line: 'To score 2+ goals' }] };
S.tidyProps(pred);
check('[3] tidyProps: an anytime scorer with no number gets 0.5 — never the first scorer, a number of its own, or 2+', pred.player_props[0].line === '0.5' && pred.player_props[1].line === 'First Goal Scorer' && pred.player_props[2].line === '1.5' && pred.player_props[3].line === 'To score 2+ goals', pred.player_props.map(p => p.line));
const why = S.whyNoTrack(any0, true, hrec, hg(14), box2);
check('[3] the problem log\'s why never says "no line" for it', !/no line/.test(why), why);
// ---- [4] the review's findings
const teamBH = gbh('Yes', 60, 2, 0, srec({ halfScore: [1, 0] }), 'Team To Score In Both Halves', 'BET');
check('[4] a side given only by the pick\'s team ("Team To Score In Both Halves", team BET) counts BET\'s goals, never the game\'s', !!teamBH && teamBH.done !== 'won' && /^BET /.test(teamBH.txt), teamBH);
const homeBH = gbh('Yes', 60, 2, 0, srec({ halfScore: [1, 0] }), 'Home Team To Score In Both Halves');
check('[4] "Home Team To Score In Both Halves" is the home side\'s', !!homeBH && homeBH.done !== 'won' && /^BET /.test(homeBH.txt), homeBH);
const anyTeam = gbh('Yes', 60, 2, 0, srec({ halfScore: [1, 0] }), 'Team To Score In Both Halves');
check('[4] …and a "team" with no side to read is left alone', !anyTeam || !/both halves/.test(anyTeam.txt || ''), anyTeam);
const stop = tp(T('Goals In Both Halves', 'Yes'), false, srec({ halfScore: [0, 0], atHalf: true }), sg(47, 1, 0, { period: 1 }), null);
check('[4] a goal in the 1st half\'s stoppage time (47\', period 1) after a half score of 0-0 was saved at 45\': "Yes" not lost', !!stop && stop.done !== 'lost' && /scored/.test(stop.txt), stop);
const stop0 = tp(T('Goals In Both Halves', 'Yes'), false, srec(), sg(46, 0, 0, { period: 1 }), null);
check('[4] at 46\' of the 1st half, 0-0: still open (a goal can still come before the break)', !!stop0 && !stop0.done && stop0.p > 0, stop0);
const min90 = gbh('No', 38, 0, 0, srec(), 'Goals in both halves (90 mins)');
check('[4] "(90 mins)" is the same question', !!min90 && Math.abs(min90.p - no38.p) < 1e-9, min90);
const pz = { player_props: [
  { market: 'Anytime Goal Scorer', line: 'Anytime Goal Scorer', pick: 'under' }, { market: 'Anytime Touchdown Scorer', line: '', pick: 'over' }, { market: 'Anytime Goalscorer (own line)', line: 'Yes', pick: 'over' },
  { market: 'To score 20 or more points', line: '' }, { market: 'To Score Over 20.5 Points', line: '' }, { market: 'To score twice', line: '' }, { market: 'To score a header', line: '' },
  { market: 'Player to score or assist', line: '' }, { market: 'To score and team to win', line: '' }, { market: 'To score in both halves', line: '' }, { market: 'Anytime Power Play Goal', line: '' }, { market: 'Not to score', line: '' }] };
S.tidyProps(pz);
check('[4] only the plain question is an anytime scorer: 0.5 for the first three, none for "20 or more points", "twice", "a header", "or assist", "and team to win", "both halves", "power play", "not to score"', pz.player_props.slice(0, 3).every(x => x.line === '0.5' && x.any_scorer) && pz.player_props.slice(3).every(x => x.line !== '0.5' && !x.any_scorer), pz.player_props.map(x => x.line));
const fa = { player_props: [{ player: 'Mark Stone', market: 'Anytime Goal Scorer', line: 'Anytime Goal Scorer', pick: 'under', projection: 0.4, range_low: 0, range_high: 1.5, confidence: 55, reason: 'r' }], team_picks: [] };
S.tidyProps(fa); S.fillAlts(fa, 'nhl', 'VGK @ MTL', 60);
check('[4] an anytime scorer gets no safer line ("Under 1.5" is two goals — another bet)', !fa.player_props[0].alt_line, fa.player_props[0]);
done();
