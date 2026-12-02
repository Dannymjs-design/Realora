// The look (part 2): a status edge and a meter for every live pick, ranked top picks, a live score bar — with nothing taken
// away: every button and tab is still there, the wording the other tests read is unchanged, and the stylesheet stays light
// (plain CSS, no images or fonts to fetch).
const { load, check, done } = require('./_script');
const S = load(['predHtml', 'recordHtml', 'diagHtml', 'settingsHtml', 'headHtml', 'CSS', 'cur', 'view', 'liveTone'], { settings: { minConf: 60, auto: true, learn: true, dailyBudget: 3 } });
const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
const T = (market, pick, confidence, team = 'game', counts = 'score', more = {}) => ({ market, pick, confidence, team, counts, reason: 'r', against: 'a', ...more });
const rec = { at: Date.now() - 20 * 60000, ver: 'test', kind: 'pre', sport: 'soccer', label: 'ATA @ LEC', names, frac: 1, fracRaw: 1, bar: 60, live: null, model: 'claude-sonnet-5-5', cost: 0.1,
  pred: { summary: 'Tight game.', winner: { team: 'ATA', win_probability: 52, projected_score: 'ATA 1 - LEC 1' }, projected_points: { away: 1.5, home: 1.0 },
    team_picks: [T('Total Goals', 'Under 3.5', 80), T('LEC Team Total', 'Under 1.5', 78, 'LEC'), T('Total Goals (alt)', 'Over 1.5', 70), T('1st Half Total Goals', 'Under 1.5', 74), T('Asian Handicap', 'LEC +1.5', 72, 'LEC')],
    player_props: [{ player: 'Charles De Ketelaere', market: 'Goals', line: '0.5', pick: 'over', projection: 0.5, confidence: 61, hit_rate: '4/10', hit_src: 'logs', reason: 'r' }],
    player_projections: [], poll_picks: [], key_factors: ['k'], risks: ['r'] } };
const live = { id: 1, sport: 'soccer', status: 'inprogress', period: 1, timeRemainingMinutes: 9, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 0, periodName: 'H1', awayTeamId: 1, homeTeamId: 2 };
const show = (game, tab = 'team') => { S.cur.data = rec; S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.game = game; S.cur.sport = 'soccer'; S.cur.phase = 'done'; S.view.tab = tab; S.cur.liveBox = [{ player: { firstName: 'Charles', lastName: 'De Ketelaere' }, statValues: [{ label: 'goal', value: 1 }] }, {}, {}, {}]; return S.predHtml(); };
const text = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const count = (h, re) => (h.match(re) || []).length;

const pre = show(null), now = show(live);
// ---- every live pick has a coloured status and a meter
const rows = now.split('<div class="row').slice(1).filter(r => !/class="rk"/.test(r.slice(0, 60)));
check('live: every shown team pick is a card with a status edge', rows.length === 5 && rows.every(r => /^ s-(ok|mid|bad|won|lost)"/.test(r)), rows.map(r => (r.match(/^ s-(\w+)/) || [])[1]).join(' '));
check('…and a meter: the bar is the chance now, the tick is where it stood when made', count(now, /<div class="meter"/g) >= 5 && /<div class="meter"[^>]*><i style="width:\d+%"><\/i><u style="left:80%"><\/u>/.test(now));
check('the colours follow the chance now: 65%+ green, 50–64% amber, under 50% red (1.21: red = more likely to lose than to win, as the slipped box counts it); won and lost have their own', ['ok', 'ok', 'mid', 'mid', 'bad', 'bad', 'won', 'lost'].join() === [{ p: 0.9 }, { p: 0.65 }, { p: 0.64 }, { p: 0.5 }, { p: 0.49 }, { p: 0 }, { p: 1, done: 'won' }, { p: 0, done: 'lost' }].map(S.liveTone).join());
check('a pick the game has decided is marked: 1st-half Under 1.5 at 2-0 is "lost", Over 1.5 is "won"', / s-lost"[\s\S]*?1st Half Total Goals/.test(now) && / s-won"[\s\S]*?Over 1\.5/.test(now) && /→ <span class="now">lost<\/span>/.test(now) && /→ <span class="now">won<\/span>/.test(now));
check('the live line still reads the way it always did', /Live: 2 so far, room for 1 more with ~81 min left \(expected ~\d\.\d more\) → ~\d\d% now \(80% when made\)/.test(text(now)), (text(now).match(/Live: 2 so far, room for 1[^)]*\)[^)]*\)/) || [''])[0]);
check('before the game there are no meters and no status colours', count(pre, /class="meter"/g) === 0 && !/ s-(ok|mid|bad|won|lost)"/.test(pre));
// ---- the live score bar
check('live score: a LIVE mark, the score, the period — and the same text as before', /<div class="live"[^>]*><i><\/i><span class="lv">LIVE<\/span>/.test(now) && /LIVE · ATA 2-0 LEC · H1/.test(text(now).replace(/ +/g, ' ').replace(/LIVE  · /, 'LIVE · ')) , (text(now).match(/LIVE[^T]*?H1/) || [''])[0]);
// ---- top picks
const best = (now.match(/<div class="best">[\s\S]*?(?=<div class="row s-)/) || [''])[0], bestPre = (pre.match(/<div class="best">[\s\S]*?<\/div><\/div><\/div>/) || [''])[0];
check('top picks are ranked 1…n with a bar each', count(best, /class="rk">\d</g) >= 4 && count(best, /class="cbar /g) === count(best, /class="rk"/g));
check('live: each top pick says where it stands now', count(best, /class="chip t-(ok|mid|bad)"/g) === count(best, /class="rk"/g), text(best).slice(0, 200));
check('before the game: the bar is the confidence, no "now" chips', count(pre, /class="chip /g) === 0 && /class="cbar c-hi"><i style="width:80%">/.test(pre));
// ---- tiles and tabs
check('tiles carry a confidence bar', count(pre, /<div class="tile">[\s\S]*?<div class="bar c-(hi|mid|lo)"><i style="width:\d+%">/g) >= 2);
check('all five tabs are there (six with Results once graded)', ['team', 'props', 'players', 'polls', 'why'].every(t => pre.includes(`data-tab="${t}"`)));
for (const tab of ['props', 'players', 'polls', 'why']) { const h = show(live, tab); if (/undefined|NaN|\[object Object\]/.test(text(h))) check(`tab ${tab} draws cleanly`, false, text(h).slice(0, 120)); }
check('every tab draws cleanly', true);
// ---- nothing taken away
const acts = h => [...new Set([...h.matchAll(/data-act="(\w+)"/g)].map(m => m[1]))].sort().join(',');
check('reading view: Refresh, track record, problem log and settings are all still there', acts(pre) === 'diag,record,refresh,settings', acts(pre));
check('track record, problem log and settings keep their buttons', acts(S.recordHtml()) === 'closeRecord' && acts(S.diagHtml()) === 'closeDiag,diagClear,diagCopy' && acts(S.settingsHtml()) === 'closeSettings' && ['apiKey', 'model', 'auto', 'learn', 'minConf', 'dailyBudget'].every(k => S.settingsHtml().includes(`data-set="${k}"`)));
check('the header keeps its pin', /data-act="pin"/.test(S.headHtml()));
check('no keyboard shortcuts anywhere', !/accesskey|keydown|keyup|keypress/i.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')));
// ---- light
check('the stylesheet is plain CSS: nothing to download, nothing that runs', !/url\(|@import|@font-face|https?:|expression\(/i.test(S.CSS));
check('…and small', S.CSS.length < 16000, `${S.CSS.length} characters`);
check('animation is limited to three small pulses / a spinner, and respects "reduce motion"', count(S.CSS, /@keyframes/g) <= 2 && /prefers-reduced-motion/.test(S.CSS));
done();
