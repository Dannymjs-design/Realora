// The look's guard. 1.99.0: the panel is Stats alone, so what was here of a game's page (its cards, tiles, live lines and tabs) went with it; docs/HISTORY.md tells it version by version.
// It holds: the pages behind ⚙ keep their buttons, no keyboard shortcut, and the stylesheet stays plain, dark and small (no image or font to fetch), with the motion it is allowed.
const { load, check, done } = require('./_script');
const S = load(['recordHtml', 'diagHtml', 'settingsHtml', 'headHtml', 'CSS', 'cur', 'view'], { settings: { totalsHigh: false, minConf: 60, auto: true, learn: true, dailyBudget: 3 } });
const acts = h => [...new Set([...h.matchAll(/data-act="(\w+)"/g)].map(m => m[1]))].filter(a => a !== 'exFold' /* (1.70.5: an explainer's own fold, not a button of the view) */).sort().join(',');
const count = (h, re) => (h.match(re) || []).length, SET = ['apiKey', 'model', 'svRead', 'insights', 'dailyBudget', 'autoModel', 'alerts', 'edgeUrl', 'edgeKey'];
check('the track record, the problem log and ⚙ keep their buttons', acts(S.recordHtml()) === 'closeRecord,learnBack' && acts(S.diagHtml()) === 'closeDiag,diagClear,diagCopy' && acts(S.settingsHtml()) === 'closeSettings,diag,record', [acts(S.recordHtml()), acts(S.diagHtml()), acts(S.settingsHtml())].join(' | '));
check('…⚙ has the switches that matter: the keys, the model, the reader of saved lines, the insights, the budget, the alerts, Edge', SET.every(k => S.settingsHtml().includes(`data-set="${k}"`) || S.settingsHtml().includes(`data-edge="${k.replace(/^edge/, '').toLowerCase()}"`)), SET.filter(k => !S.settingsHtml().includes(`data-set="${k}"`) && !S.settingsHtml().includes(`data-edge="${k.replace(/^edge/, '').toLowerCase()}"`)));
check('…and once there is a learner record, 📈 adds "Save the older record as a file" (1.58)', acts(load(['recordHtml'], { settings: { totalsHigh: false, minConf: 60, learn: true }, 'learn:nba': { games: 3, rec: { spread: { w: 2, l: 1 } }, calib: {}, shown: { w: 2, l: 1 } } }).recordHtml()).split(',').filter(a => /^(?:closeRecord|learn\w+)$/.test(a)).join() === 'closeRecord,learnBack,learnFile');
check('the header has no pin (1.51: the panel always stays on screen)', !/data-act="pin"/.test(S.headHtml()) && !/📌/.test(S.headHtml()));
{ const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').split('\n'), kept = src.filter(l => l.includes('/* field keys'));
  check('no keyboard shortcuts anywhere — 1.30: one marked line keeps the panel\'s own fields\' keys from Real\'s page, and only stops them going further (no key read, nothing prevented)',
    !/accesskey|keydown|keyup|keypress/i.test(src.filter(l => !l.includes('/* field keys')).join('\n')) && kept.length === 1 && /stopPropagation\(\)/.test(kept[0]) && !/preventDefault|\.key\b|\.code\b|keyCode|\.which\b|accesskey|keypress/i.test(kept[0]), kept); }
// ---- light
check('the stylesheet is plain CSS: nothing to download, nothing that runs', !/url\(|@import|@font-face|https?:|expression\(/i.test(S.CSS));
check('the browser\'s own controls are dark ones, as the panel is (1.84.18: in WebKit ⚙\'s list of models stood white on white, its number fields had white arrows)', /:host \{[^}]*color-scheme: ?dark/.test(S.CSS));
// The budget: a new page raises it with a word on what for. 1.99.0: 213 000 → 166 000 (163 457 measured), the game view's rules gone with it.
check('…and small: 166 000 letters at most', S.CSS.length < 166000, S.CSS.length);
check('animation is limited to three small pulses / a spinner and — 1.36 — the demon combo\'s flame, and — 1.45 — runs under "reduce motion" too (the user has it on and asked for the animations); 1.83.1 and 1.84.1: and a holiday theme\'s three, th…, once a night — two on a node that is then removed, one that lets the ornament settle (v185_theme_unit, v185_theme_more_unit)', count(S.CSS, /@keyframes/g) <= 6 && count(S.CSS, /@keyframes (?!th[A-Z])/g) <= 3 && !/prefers-reduced-motion/.test(S.CSS));
done();
