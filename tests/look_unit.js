// The look (part 2): every pick a card with an edge — its grade's colour (1.22: the reading's own number, coloured by its American
// grade band — A 90+, B 80s, C 70s, D 60s, F under 60 — the letter itself never shown; never a live %), ✓ / ✗ once settled — and a
// line in words saying how it's going; ranked top picks, a live score bar —
// with nothing taken away: every button and tab is still there, the wording the other tests read is unchanged, and the stylesheet
// stays light (plain CSS, no images or fonts to fetch). 1.22 took away the meter, the "~X% now" and the slipped box on purpose.
const { load, check, done } = require('./_script');
const S = load(['predHtml', 'recordHtml', 'diagHtml', 'settingsHtml', 'headHtml', 'CSS', 'cur', 'view', 'liveTone', 'confClass', 'gradeOf', 'slippedOf'], { settings: { minConf: 60, auto: true, learn: true, dailyBudget: 3 } });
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
// ---- every pick is a card with an edge: its grade while open, ✓ / ✗ once settled — and a line in words, never a live %
const isTop = r => /class="rk"/.test(r.split('<div class="pick">')[0]); // (a top pick's row: its rank comes before the pick)
const cards = h => h.split('<div class="row').slice(1).filter(r => !isTop(r));
const rows = cards(now), edge = r => (r.match(/^ ([es]-\w+)"/) || [])[1], confOf = r => +((r.match(/<span class="conf [^"]*">(\d+)%<\/span>/) || [])[1]);
// (open: the edge and the number both in the colour of the number's grade band — the number alone, no letter in front of it)
const gradeEdge = r => edge(r) === 'e-' + S.confClass(confOf(r)).slice(2) && r.includes(`<span class="conf ${S.confClass(confOf(r))}">${confOf(r)}%</span>`);
check('the colour is the American grade band, the letter never shown: 90+ g-a, 80s g-b, 70s g-c, 60s g-d, under 60 g-f (gradeOf still names the band: 80 → B-, 78 → C+, 72 → C-)', [97, 90, 89, 80, 79, 70, 69, 60, 59, 0].map(S.confClass).join() === 'g-a,g-a,g-b,g-b,g-c,g-c,g-d,g-d,g-f,g-f' && [80, 78, 72, 52].map(S.gradeOf).join() === 'B-,C+,C-,F', [97, 90, 89, 80, 79, 70, 69, 60, 59, 0].map(c => `${c} ${S.confClass(c)}`).join(' · '));
const panels = [pre, now, ...['props', 'players', 'polls', 'why'].map(t => show(live, t))];
check('…and no grade letter anywhere: no letter element, no "B- 80%" in the text, nothing for the letters in the stylesheet', panels.every(h => !/class="gr"/.test(h) && !/(^|[\s>(])[A-DF][+-]?\s+\d+%/.test(text(h))) && !/\.gr\b/.test(S.CSS), panels.map(h => (text(h).match(/(^|[\s>(])[A-DF][+-]?\s+\d+%/) || [''])[0]).filter(Boolean).join(' | '));
check('live: every shown team pick is a card with an edge — open: its grade band\'s colour (80% → e-b, 78% / 72% → e-c); settled: won / lost', rows.length === 5 && rows.map(edge).join() === 'e-b,e-c,s-lost,e-c,s-won' && rows.filter(r => /^ e-/.test(r)).every(gradeEdge), rows.map(r => `${edge(r)} ${confOf(r)}`).join(' · '));
const trks = rows.map(r => (r.match(/<div class="trk">[\s\S]*?<\/div>/) || [''])[0]);
check('…and no meter: no bar, no "when made" tick — each live pick has a line in words, with no % in it', count(now, /class="meter"/g) === 0 && trks.every(x => /^<div class="trk"><span class="tl">Live: [^<%]+<\/span>/.test(x) && !/%/.test(x)), trks.map(x => text(x).trim()).join(' | '));
check('the colours follow the chance now: 65%+ green, 50–64% amber, under 50% red (kept for the settled marks; 1.22 shows no open pick\'s live tone); won and lost have their own', ['ok', 'ok', 'mid', 'mid', 'bad', 'bad', 'won', 'lost'].join() === [{ p: 0.9 }, { p: 0.65 }, { p: 0.64 }, { p: 0.5 }, { p: 0.49 }, { p: 0 }, { p: 1, done: 'won' }, { p: 0, done: 'lost' }].map(S.liveTone).join());
check('…on the panel a live tone belongs only to a settled pick (its "→ won / lost"), never to an open one', rows.filter(r => /^ e-/.test(r)).every(r => !/\bt-(ok|mid|bad)\b/.test(r)) && count(now, /class="now t-(ok|mid|bad)"/g) === 2, rows.map(r => (r.match(/\bt-(ok|mid|bad)\b/) || ['-'])[0]).join(' '));
const slipOld = S.slippedOf(rec.pred, rec).map(x => `${x.t.market} ${x.t.pick} ${Math.round(x.st.p * 100)}%`);
check('a pick the game went against keeps its own number and colour: 2-0 at 9\' leaves Under 3.5 ~45% to the tracker, still shown as 80% in the B band\'s colour with a B edge — no slipped box (the old rule would have listed ' + slipOld.length + ')', slipOld.length >= 1 && /^ e-b"[\s\S]*?<b>Under 3\.5<\/b><\/span><span class="conf g-b">80%<\/span>/.test(rows[0]) && !/slipped|data-act="slipAll"|more likely to lose/i.test(now) && !/\d+% now|now ~\d|% when made/.test(text(now)), slipOld.join(' · '));
check('a pick the game has decided is marked: 1st-half Under 1.5 at 2-0 is "lost" (✗), Over 1.5 is "won" (✓)', / s-lost"[\s\S]*?1st Half Total Goals/.test(now) && / s-won"[\s\S]*?Over 1\.5/.test(now) && /→ <span class="now t-bad">lost<\/span>/.test(now) && /→ <span class="now t-ok">won<\/span>/.test(now) && /<span class="res loss"[^>]*>✗<\/span><span class="dim">1st Half Total Goals/.test(rows[2]) && /<span class="res win"[^>]*>✓<\/span><span class="dim">Total Goals \(alt\)/.test(rows[4]));
check('the live line still reads the way it always did — and stops there: no "→ ~X% now (Y% when made)"', /<div class="trk"><span class="tl">Live: 2 so far, room for 1 more with ~81 min left \(expected ~\d\.\d more\)<\/span><\/div>/.test(now), text(trks[0]).trim());
check('…and the panel says the picks and grades are as read then (the score has moved since: 0-0 then)', /The score has moved since this reading was made \(0-0 then\) — its picks and grades are as read then; the line under each says how it's going\./.test(text(now)), (text(now).match(/The score has moved[^.]*\./) || [''])[0]);
check('before the game there are no meters, no status colours and no live lines — each card\'s edge is its grade', count(pre, /class="meter"/g) === 0 && !/ s-(ok|mid|bad|won|lost)"/.test(pre) && !/class="trk"/.test(pre) && cards(pre).length === 5 && cards(pre).every(gradeEdge), cards(pre).map(edge).join(' '));
check('a pick from before 1.22 (no main risk from the reading) still has a hover box: its own case against it ("Against it …"), with no chance attached; every card can take focus, so the box opens for the keyboard too', cards(pre).every(r => /<div class="risk"><b>Against it<\/b> /.test(r)) && cards(now).every(r => /<div class="risk"><b>Against it<\/b> /.test(r)) && !/Main risk|that it doesn't happen/.test(now + pre) && rows.every(r => /^ [es]-\w+" tabindex="0">/.test(r)), (cards(pre)[0].match(/<div class="risk">.{0,60}/) || [''])[0]);
// ---- the live score bar
check('live score: a LIVE mark, the score, the period — and the same text as before', /<div class="live"[^>]*><i><\/i><span class="lv">LIVE<\/span>/.test(now) && /LIVE · ATA 2-0 LEC · H1/.test(text(now).replace(/ +/g, ' ').replace(/LIVE  · /, 'LIVE · ')) , (text(now).match(/LIVE[^T]*?H1/) || [''])[0]);
// ---- top picks
const best = (now.match(/<div class="best">[\s\S]*?(?=<div class="row [es]-)/) || [''])[0], bestPre = (pre.match(/<div class="best">[\s\S]*?(?=<div class="row [es]-)/) || [''])[0];
check('top picks are ranked 1…n with a bar each', count(best, /class="rk">\d</g) >= 4 && count(best, /class="cbar /g) === count(best, /class="rk"/g));
const tops = best.split('<div class="row').slice(1), chipOf = r => (r.match(/<span class="chip (t-\w+)"[^>]*>([^<]*)<\/span>/) || []).slice(1);
// (open: how it's going is a line of the row's hover box — the same words as its card's live line — and the row carries no title; settled: a chip, no box)
const liveLines = trks.map(x => (x.match(/<span class="tl">([^<]*)<\/span>/) || [])[1]).filter(Boolean), rk2Of = r => (r.match(/^" tabindex="0"><div class="risk">(?:<b>Against it<\/b> [^<]*)?<div class="rk2">(Live: [^<%]+)<\/div><\/div><span class="rk">/) || [])[1];
const topOk = r => { const [tone, word] = chipOf(r), bar = (r.match(/class="cbar ([\w-]+)"/) || [])[1], c = +((r.match(/<span class="conf ([\w-]+)">(\d+)%<\/span>/) || [])[2]);
  return word ? bar === tone && /^" tabindex="0">(<div class="risk"><b>Against it<\/b> [^<]*(<div class="rk2">The pick (won|lost)[^<]*<\/div>)?<\/div>)?<span class="rk">/.test(r) : !!rk2Of(r) && liveLines.includes(rk2Of(r)) && bar === S.confClass(c) && r.includes(`<span class="conf ${S.confClass(c)}">${c}%</span>`); };
check('live: each top pick says where it stands — open ones in words ("Live: …", a line in its hover box, no title on the row) with their number in its grade band\'s colour, settled ones with a won / lost chip; never "now ~X%"', tops.length === 5 && tops.every(topOk) && tops.map(r => chipOf(r).join(' ')).join() === ',,t-bad lost,,t-ok won' && !/now ~|% now/.test(best) && !/title="Live:/.test(now), tops.map(r => chipOf(r)[1] || rk2Of(r)).join(' | '));
check('before the game: the bar is the confidence, in its grade band\'s colour, no chips', count(pre, /class="chip /g) === 0 && /<span class="conf g-b">80%<\/span><\/div><div class="cbar g-b"><i style="width:80%">/.test(bestPre));
// ---- tiles and tabs
const tiles = pre.split('<div class="tile">').slice(1).map(x => { const m = x.match(/<span class="(g-\w)">(\d+)%<\/span><\/div><div class="bar (g-\w)"><i style="width:(\d+)%">/) || []; return { cls: m[1], c: +m[2], bar: m[3], w: +m[4] }; });
check('tiles carry a confidence bar, in the colour of the grade band of the number they show (Winner 52% g-f, Spread 72% g-c, Total 80% g-b)', count(pre, /<div class="tile">[\s\S]*?<div class="bar g-[abcdf]"><i style="width:\d+%">/g) >= 2 && tiles.every(t => t.cls === S.confClass(t.c) && t.bar === t.cls && t.w === t.c) && tiles.map(t => `${t.c}% ${t.cls}`).join() === '52% g-f,72% g-c,80% g-b', tiles.map(t => `${t.c}% ${t.cls} ${t.bar}`).join(' · '));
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
const meterCss = (S.CSS.match(/[^{}]*\.meter\b[^{}]*\{[^}]*\}|\/\*[^*]*\bmeter\b[^*]*\*\//g) || []);
check('…and small', S.CSS.length < 16000, `${S.CSS.length} characters${meterCss.length ? ` (${meterCss.join('').length} of them style the meter 1.22 took away)` : ''}`);
check('…and nothing in it for the meter 1.22 took away', !meterCss.length, meterCss.map(x => x.trim().slice(0, 60)).join(' | '));
check('animation is limited to three small pulses / a spinner, and respects "reduce motion"', count(S.CSS, /@keyframes/g) <= 2 && /prefers-reduced-motion/.test(S.CSS));
done();
