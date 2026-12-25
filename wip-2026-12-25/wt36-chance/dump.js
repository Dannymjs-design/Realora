// the explorer's own spread tables, out of the script, for the Python measuring
const { load } = require('/tmp/claude-0/s/146292039528/scratchpad/r5/wt36-chance/tests/_script.js'), fs = require('fs');
const S = load(['SX_VR', 'SX_EK', 'SX_ET', 'SX_VRAS', 'SX_EAS', 'sxVrS', 'sxEk', 'TEAM_STATS', 'PROP_STATS', 'COUNT_STAT', 'COUNTS', 'OWN_MARKETS', 'teamStatAlts']);
const out = { p: {}, t: {} };
for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw', 'nhl', 'soccer', 'nfl', 'ncaaf', 'mlb', 'ncaabb']) { const V = S.sxVrS(sp), o = {}; for (const [k, e] of S.sxEk(sp, 0)) o[k] = [e.a, 0, 'ek']; if (V) { for (const [k, x] of Object.entries(V.s)) o[k] = [x[4], x[5], 'vr']; for (const [k, x] of Object.entries(V.c)) o[k] = [x[2], x[3], 'vr']; } out.p[sp] = o; out.t[sp] = Object.fromEntries([...S.sxEk(sp, 1)].map(([k, e]) => [k, [e.a, 0]])); }
fs.writeFileSync(__dirname + '/spreads.json', JSON.stringify(out)); console.log(Object.entries(out.p).map(([s, o]) => `${s}: ${Object.keys(o).length}`).join(' '));
console.log('TEAM', S.TEAM_STATS.map(([, a]) => a.map(x => x.join('+')).join(' or ')).join(' | '));
console.log('PROP', [...new Set(S.PROP_STATS.map(([, a]) => a.map(x => x.join('+')).join(' or ')))].join(' | '));
console.log('COUNTS', S.COUNTS.map(w => `${w}:${(S.teamStatAlts(w) || [['-']]).map(x => x.join('+')).join(' or ')}`).join(' | '));
for (const [f, L] of Object.entries(S.OWN_MARKETS)) console.log(f, L.map(([m, , c]) => `${m}${c ? '#' : ''}=${(S.PROP_STATS.find(([re]) => re.test(m)) || [0, [['?']]])[1].map(x => x.join('+')).join(' or ')}${S.COUNT_STAT.test(m) ? '' : ' (no count)'}`).join(' | '));
