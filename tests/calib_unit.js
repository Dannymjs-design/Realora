// Track-record calibration (issue 1 from ATA @ LEC): one "70+" band gave every confident pick the same +12
// (80→92, 78→90, 76→88, 74→86), and pushed Under 3.5 to 92% when its own 2.5-goal projection supports ~76%.
// Checks: 5-point bands, per-market bands, the projection cap, and the one-time rebuild from saved graded readings.
const { load, check, done } = require('./_script');

// 20 graded soccer readings as an older version saved them. Each had four "total" picks (74, 76, 78, 80) and one prop over (76).
// The 74s won 15/20, the 76s and 78s 37/40, the 80s 20/20 — but the 76% prop overs only 5/20.
const store = { settings: { minConf: 60, learn: true } };
for (let i = 0; i < 20; i++) {
  const win = (ok) => (ok ? 'win' : 'loss');
  store[`pred:soccer:${1000 + i}`] = {
    at: 1e12 + i * 864e5, sport: 'soccer', kind: 'pre', bar: 60,
    pred: { winner: { team: 'X', win_probability: 55 }, team_picks: [
      { market: 'Total Goals', pick: 'Under 4.5', confidence: 86, raw_confidence: 74 }, // shown at 86 after the old +12: the learner checks Claude's own 74
      { market: 'Total Goals', pick: 'Under 3.5', confidence: 76 },
      { market: 'Total Goals', pick: 'Over 0.5', confidence: 78 },
      { market: 'Total Goals', pick: 'Over 1.5', confidence: 80 }],
      player_props: [{ player: 'P', market: 'Shots', line: '1.5', pick: 'over', confidence: 76 }] },
    graded: { at: 1e12 + i * 864e5 + 1, picks: [
      { ref: 'T1', type: 'team', result: win(i % 4 !== 0) },          // 15/20
      { ref: 'T2', type: 'team', result: win(i !== 3) },              // 19/20
      { ref: 'T3', type: 'team', result: win(i !== 7 && i !== 11) },  // 18/20
      { ref: 'T4', type: 'team', result: 'win' },                     // 20/20
      { ref: 'P1', type: 'prop', result: win(i % 4 === 0) },          // 5/20
      { ref: 'W', type: 'winner', result: 'push' }] },
  };
}
// the record as the old version left it: everything from 70 up in one band
store['learn:soccer'] = { games: 20, rec: {}, calib: { '70+': { n: 90, hit: 85, sum: 90 * 76.8 } }, calibScript: {}, statErr: {}, playbook: [] };

const S = load(['getLearn', 'calibrate', 'calShift', 'calibBucket', 'supportOf', 'updateLearn', 'CAL_BANDS', 'recordHtml', 'learnBlock'], store, { mpOff: 1 }); // (1.91.0: the old steps' own tests — in a reading the three numbers stand in their place)

// ---- the rebuild
const L = S.getLearn('soccer');
check('old "70+" band is gone after the rebuild', !L.calib['70+'] && L.calibV === 2, Object.keys(L.calib).sort().join(' '));
check('74s landed in 70-74, 76/78 in 75-79, 80s in 80-84', Math.round(L.calib['70-74'].n) >= 15 && L.calib['75-79'].n > L.calib['70-74'].n * 2.5 && Math.round(L.calib['80-84'].n) >= 15, Object.fromEntries(Object.entries(L.calib).map(([k, b]) => [k, `${b.hit.toFixed(1)}/${b.n.toFixed(1)}`])));
check('each kind of market has its own bands', !!L.calibBy.total?.['75-79'] && !!L.calibBy['props over']?.['75-79'], Object.keys(L.calibBy).join(', '));
check('the rebuilt record was saved (rebuilt once, not on every read)', store['learn:soccer'].calibV === 2 && !store['learn:soccer'].calib['70+']);
check('bands: 74→70-74, 75→75-79, 89.9→85-89, 90→90+, 97→90+, 50→50-54', ['70-74', '75-79', '85-89', '90+', '90+', '50-54'].join() === [74, 75, 89.9, 90, 97, 50].map(S.calibBucket).join(), [74, 75, 89.9, 90, 97, 50].map(S.calibBucket).join(' '));

// ---- the four main picks no longer all move by the same amount
const four = () => ({ projected_points: { away: 1.5, home: 1.0 }, team_picks: [80, 78, 76, 74].map(c => ({ market: 'Total Goals', pick: 'Over 0.5', team: 'game', counts: 'score', confidence: c, projection: 2.5 })), player_props: [] });
const p1 = S.calibrate(four(), 'soccer');
const moves = p1.team_picks.map(t => Math.round(t.confidence - (t.raw_confidence ?? t.confidence)));
check('80 / 78 / 76 / 74 no longer all get the same shift', new Set(moves).size > 1, p1.team_picks.map(t => `${t.raw_confidence ?? t.confidence}→${t.confidence}`).join(', '));
check('no shift reaches the old +12', Math.max(...moves) < 12, moves.join(' '));
check('the 74 (its band hit 75%) barely moves', Math.abs(moves[3]) <= 3, moves[3]);
check('no cliff between bands: 74.9 and 75.1 differ by under a point', Math.abs(S.calShift(L.calib, 74.9, L.calibBy.total) - S.calShift(L.calib, 75.1, L.calibBy.total)) < 1, [S.calShift(L.calib, 74.9, L.calibBy.total).toFixed(2), S.calShift(L.calib, 75.1, L.calibBy.total).toFixed(2)].join(' vs '));

// ---- per kind of market: totals at 76 hit 92%, prop overs at 76 hit 25%
const mixed = { team_picks: [{ market: 'Total Goals', pick: 'Under 3.5', confidence: 76 }, { market: 'Moneyline', pick: 'ATA', confidence: 76 }], player_props: [{ player: 'P', market: 'Shots', line: '1.5', pick: 'over', confidence: 76 }] };
S.calibrate(mixed, 'soccer');
check('a 76% total goes up (totals in that band hit 92%)', mixed.team_picks[0].confidence > 76, mixed.team_picks[0].confidence);
check('a 76% prop over comes down (prop overs there hit 25%)', mixed.player_props[0].confidence < 70, mixed.player_props[0].confidence);
check('a 76% moneyline (no record of its own) uses the band for all picks', mixed.team_picks[1].confidence !== mixed.team_picks[0].confidence && mixed.team_picks[1].confidence !== mixed.player_props[0].confidence, mixed.team_picks[1].confidence);

// ---- never past what the pick's own projection supports
const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
const kick = { status: 'inprogress', period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1 };
const capped = { projected_points: { away: 1.5, home: 1.0 }, team_picks: [
  { market: 'Total Goals', pick: 'Under 3.5', team: 'game', counts: 'score', confidence: 80, projection: 2.5 },   // its projection supports ~76%
  { market: 'Total Goals', pick: 'Under 4.5', team: 'game', counts: 'score', confidence: 78, projection: 2.5 },   // supports ~89%: room to go up
  { market: 'LEC Team Total', pick: 'Under 1.5', team: 'LEC', counts: 'score', confidence: 70, projection: 1.0 }, // supports ~74%
  { market: 'Total Corners', pick: 'Over 7.5', team: 'game', counts: 'corners', confidence: 78, projection: 10.2 }], // corners: counted from its own projection (~78%)
  player_props: [{ player: 'Charles De Ketelaere', market: 'Shots on Target', line: '2.5', pick: 'under', projection: 1.9, confidence: 79, range_low: 0, range_high: 4 }] }; // Poisson(1.9) ≤ 2 → ~70%
const rec = { sport: 'soccer', pred: capped, frac: 1, fracRaw: 1, names, live: null };
const support = (t, isProp, alt) => S.supportOf(t, isProp, alt, rec, kick, null);
const sup = capped.team_picks.map(t => Math.round(support(t, false, false)));
S.calibrate(capped, 'soccer', undefined, support);
const [u35, u45, lec, cor] = capped.team_picks, dk = capped.player_props[0];
check('Under 3.5 on a 2.5-goal projection: supported ~75% (a plain Poisson says 76; the rate itself is a little unsure)', sup[0] >= 74 && sup[0] <= 76, sup[0]);
check('Under 3.5 stays at Claude\'s 80% — not 92%', u35.confidence === 80 && u35.raw_confidence == null && u35.cal_held >= 74 && u35.cal_held <= 76, { confidence: u35.confidence, cal_held: u35.cal_held });
check('Under 4.5 (supported ~89%) may go up, but not past 89', u45.confidence > 78 && u45.confidence <= sup[1], `${u45.raw_confidence}→${u45.confidence} (supports ${sup[1]})`);
check('LEC Under 1.5 at 70 (supports ~74): never above 74', lec.confidence <= Math.max(70, sup[2]), `${lec.confidence} (supports ${sup[2]})`);
check('corners pick: never above what its own projection supports', cor.confidence <= Math.max(78, sup[3]), `${cor.confidence} (supports ${sup[3]})`);
check('prop under whose projection supports ~70%: not lifted', dk.confidence <= 79, dk.confidence);
// lowering is never capped
const low = { team_picks: [], player_props: [{ player: 'P', market: 'Shots', line: '0.5', pick: 'over', projection: 4, confidence: 76 }] };
S.calibrate(low, 'soccer', undefined, () => 98);
check('a correction downward is never held back', low.player_props[0].confidence < 76 && low.player_props[0].cal_held == null, low.player_props[0].confidence);

// ---- a newly graded game lands in the fine bands and the per-market bands
const before = S.getLearn('soccer').calib['85-89']?.n || 0;
S.updateLearn('soccer', 'pre', { picks: [{ ref: 'T1', type: 'team', result: 'win' }] }, { bar: 60, pred: { team_picks: [{ market: 'Spread', pick: 'ATA -0.5', confidence: 87 }] } });
const L2 = S.getLearn('soccer');
check('a graded 87% spread pick is counted in 85-89 and in the spread table', L2.calib['85-89'].n === before + 1 && L2.calibBy.spread['85-89'].n === 1, { all: L2.calib['85-89'].n, spread: L2.calibBy.spread['85-89'] });

// ---- a record with nothing saved to rebuild from: the old band can't be split, so it's set aside and no longer used
const S2 = load(['getLearn', 'calibrate', 'recordHtml'], { settings: { minConf: 60, learn: true }, 'learn:nba': { games: 30, rec: { total: { w: 20, l: 10, p: 0 } }, calib: { '70+': { n: 40, hit: 39, sum: 40 * 78 }, '60-64': { n: 20, hit: 8, sum: 20 * 62 } }, calibScript: {}, statErr: {}, playbook: [] } });
const Ln = S2.getLearn('nba');
check('nothing to rebuild from: "70+" set aside, the unchanged bands kept', !Ln.calib['70+'] && Ln.calibOld['70+'].n === 40 && Ln.calib['60-64'].n === 20);
const q = { team_picks: [{ market: 'Total', pick: 'Over 220.5', confidence: 80 }, { market: 'Total', pick: 'Over 228.5', confidence: 62 }], player_props: [] };
S2.calibrate(q, 'nba');
check('…so an 80% pick is left alone, while 60-64 still corrects', q.team_picks[0].confidence === 80 && q.team_picks[1].confidence < 62, q.team_picks.map(t => t.confidence).join(', '));
check('the record view lists the new bands and says the old band is no longer used', /60-64%/.test(S2.recordHtml()) && /no longer used/.test(S2.recordHtml()) && !/undefined|NaN/.test(S2.recordHtml()));
check('the record view for soccer shows per-market corrections', /props over 75-79% -\d+/.test(S.recordHtml()) && !/undefined|NaN/.test(S.recordHtml()), (S.recordHtml().match(/Confidence correction in use:[^<]*/) || [''])[0].slice(0, 160));
check('the track record sent to Claude names the corrected bands', /Confidence bands [0-9, +-]*75-79/.test(S.learnBlock('soccer')), (S.learnBlock('soccer').match(/Confidence bands[^:]*/) || [''])[0]);
done();
