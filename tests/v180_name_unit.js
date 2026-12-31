// 1.81.0 — the owner: "One small request is to change panel name to Realora". What he sees says Realora; what the browser and Tampermonkey know it by stays, or his record would be left behind.
//  1. no place he sees says the old name; 2. each of them, drawn, says the new one; 3. the script's own identity, ids, addresses and the marks inside saved files as they were; 4. a learner's copy the old build saved goes back.
const { load, check, done } = require('./_script'), { gitShow, noHistory } = require('./_git');
const fs = require('fs'), path = require('path'), SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const T = (name, f) => { let ok = false, d; try { [ok, d] = f(); } catch (e) { d = String(e && e.stack || e).slice(0, 400); } check(name, !!ok, d); };
const [HEAD, BODY] = [SRC.slice(0, SRC.indexOf('// ==/UserScript==')), SRC.slice(SRC.indexOf('// ==/UserScript=='))], tag = k => (HEAD.match(new RegExp(`^// @${k}\\s+(.*)$`, 'm')) || [])[1];
const code = BODY.split('\n').filter(l => !/^\s*(?:\/\/|\/?\*)/.test(l)).map(l => l.replace(/\/\*[\s\S]*?\*\//g, ' ')).join('\n'); // (its comments aside)

/* ---- 1, 3: the source */
const KEPT = [/\.id = 'real-predictor(?:-2|-tray|-note|-button)?'/g, /'realPredictorG?' \+ Date\.now\(\)/g, /realPredictor(?:Learner|Backtest|Answers): 1/g, /j\.realPredictorLearner !== 1/g, /placeholder='\{"realPredictorLearner":1,…'/g];
T('1. outside its comments the old name is only where nobody reads it: our elements\' ids, the marks inside saved files, two calls into Real\'s bundle', () => { let s = code; for (const r of KEPT) s = s.replace(r, ' '); const left = s.split('\n').filter(l => /real[ _-]?predictor/i.test(l)).map(l => (/.{0,60}real[ _-]?predictor.{0,40}/i.exec(l) || [])[0]); return [!left.length, left.slice(0, 5)]; });
T('3a. @name, @namespace, the file and both addresses as they were, and no second name', () => [tag('name') === 'Real Predictor — AI picks for Real Sports games' && tag('namespace') === 'https://github.com/vvloset' && tag('updateURL') === 'https://raw.githubusercontent.com/Dannymjs-design/Realora/main/real-predictor.user.js' && tag('downloadURL') === tag('updateURL') && !/@name:/.test(HEAD), [tag('name'), tag('namespace')]]);
T('3b. the five elements\' ids and the three marks inside saved files are there still', () => { const ids = [...new Set([...code.matchAll(/\.id = '(real-predictor[^']*)'/g)].map(m => m[1]))].sort(), m = ['Learner', 'Backtest', 'Answers'].map(k => code.includes(`realPredictor${k}: 1`)); return [ids.join() === 'real-predictor,real-predictor-2,real-predictor-button,real-predictor-note,real-predictor-tray' && m.every(Boolean), [ids, m]]; });
T('3c. the downloaded files are named realora-…, all four', () => { const L = [...code.matchAll(/a\.download = `([a-z-]+)-\$\{today\(\)\}/g)].map(m => m[1]).sort(); return [L.join() === 'realora-answers,realora-backtest,realora-learner,realora-watch', L]; });

/* ---- 2: drawn */
{ const S = load(['headHtml', 'settingsHtml', 'diagReport', 'wlText', 'alertSend', 'icState', 'icRoundHtml', 'cur', 'view', 'settings', 'homeOn(v) { phoneHomeOn = v; }'], { settings: { minConf: 60, alerts: true, noKeyShort: true } }, { file: process.env.RP_FILE || undefined, doc: { hidden: true, title: '' } }), txt = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), old = x => /real predictor/i.test(x);
  T('2a. the head on a page with no game', () => { S.homeOn(true); S.view.open = true; const a = txt(S.headHtml()); S.homeOn(false); return [/^Realora\b/.test(a) && !old(a), a]; });
  T('2b. …with no game yet read, and with no API key', () => { S.cur.phase = 'idle'; const a = txt(S.headHtml()); S.cur.phase = 'nokey'; const b = txt(S.headHtml()); return [/Realora/.test(a) && /Realora · no API key/.test(b) && !old(a + b), [a, b]]; });
  T('2c. ⚙ says "Realora v…"', () => { const h = txt(S.settingsHtml()); return [/ Realora v\S/.test(h) /* (1.84.18: on a line of its own: on a phone the second line began with the dot) */ && !old(h), (/.{0,30}Realora v\S*/.exec(h) || [''])[0]]; });
  T('2d. the folded button: its words and its label', () => { S.cur.phase = 'idle'; const w = S.icState().words, h = S.icRoundHtml(); return [w === 'Realora' && /aria-label="Realora"/.test(h) && !old(h), [w, h.slice(0, 90)]]; });
  T('2e. a desktop alert: "✅ Realora · Your bet won" (1.93.0: the owner: "Add emojis to the notifications."; "Realora — your bet won" before)', () => { const sent = []; global.GM_notification = x => sent.push(x); try { S.alertSend('t|1', 'your bet won', 'Under 3.5 · RIV @ LKP'); } finally { delete global.GM_notification; } return [sent.length === 1 && sent[0].title === '✅ Realora · Your bet won', sent[0] && sent[0].title]; });
  T('2f. the 🔧 report and the watch log', () => { const a = S.diagReport().split('\n')[0], b = S.wlText().txt.split('\n')[0]; return [/^REALORA PROBLEM REPORT · v/.test(a) && /^REALORA WATCH LOG · v/.test(b), [a, b]]; });
}
/* ---- 4: older copies */
{ const src = gitShow('ca64c8d'), L = n => ({ games: n, gamesBy: { pre: n, live: 0 }, rec: { total: { w: n, l: 1, p: 0 } }, calib: { '70-74': { n: 20, hit: 14, sum: 1440, g: 8 } }, shown: { w: n, l: 2 } });
  if (!src) noHistory(check, 'ca64c8d', 'the learner\'s copy of 1.78.0'); else T('4. a learner\'s copy the old build made is put back whole', () => { const A = load(['learnerCopyTxt'], { settings: { minConf: 60 }, 'learn:nba': L(412), 'learn:nhl': L(30) }, { src }), copy = A.learnerCopyTxt(), st = { settings: { minConf: 60 } }, B = load(['learnerRestore'], st), r = B.learnerRestore(copy); return [/"realPredictorLearner":1/.test(copy) && r.ok && st['learn:nba'].games === 412 && st['learn:nhl'].games === 30, r.msg]; });
}
done();
