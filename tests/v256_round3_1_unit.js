/* 1.86.1, the last round, part 1: the bar chart, its caption and legend, a period or stretch picked, tonight's bar. A check for each fix that matters; the pages are made-up games in Real's shapes.
 * `RP_FILE=<another copy>` runs it against that copy: on the build before this round everything but the guards is wrong. */
const fs = require('fs'), path = require('path'), { world, man, side, T, words, done } = require('./_sx179'), J = JSON.stringify;
const LIVE = () => new Function('require', '__dirname', 'process', `${fs.readFileSync(path.join(__dirname, 'v186_sx_now_unit.js'), 'utf8').split('\nconst ME = man(')[0]}\nreturn { G, man, side, cut, F, world };`)(require, __dirname, process);
const cap = r => words(r.part('cp')).trim(), tabs = r => Object.fromEntries([...r.part('st').matchAll(/data-act="sxStat" data-v="([^"]*)"([\s\S]*?)<\/button>/g)].map(x => [x[1], words((/<small[^>]*>([\s\S]*?)<\/small>/.exec(x[2]) || [])[1]).trim()]));
const NAMES = ['~sxDotN', '~sxWhAts', '~sxPjNoW', 'sxTw'];
(async () => {
  const v = await world({ names: NAMES }), S = v.S, calm = async () => { let r = v.look(); for (let i = 0; i < 6; i++) { await new Promise(z => setTimeout(z, 40)); r = v.look(); } return r; }, page = async (s, q) => { await v.open(s, { win: 'l10', ...q }); return calm(); };

  /* ---- 1. a period Real's plays say nothing of */
  { const K = man('nfl', 'K'), r = await page(K, { stat: 'fgm', part: 'q1' }), t = words(r.h); await T('1a a kicker\'s 1st quarter, known only of the games with no kick in it: no record of noughts, it says that Real gives none', () => [r.m.st.key === 'fgm' && r.m.games.length > 5 && r.m.games.every(g => g.v == null) && /Real gives no 1Q field goals/.test(t) && !/\b0 of (?:last )?\d/.test(t), [r.m.st.key, r.m.games.map(g => g.v), t.slice(300, 600)]]);
    await T('1b ...and says it without a count of games nothing else on the page has', () => [!/for (?:these|the) \d+ games/.test(t), t.match(/Real gives no[^.]*\./)]);
    const w = await page(K, { stat: 'fgm' }); await T('1c (a guard) the whole game as it was', () => [w.m.ser.games.filter(g => g.v != null).length > 10, w.m.ser.games.map(g => g.v)]); }

  /* ---- 2. a tab's number is of what is on screen */
  { await page(side('soccer'), { stat: 'cor' }); let r = await page(side('soccer'), { stat: 'g', part: 'h1' }); for (let i = 0; i < 20 && !/\d/.test(tabs(r).g); i++) r = await calm(); const a = tabs(r), k = Object.keys(a).find(x => /^cor/.test(x)); await T('2a with the 1st half picked, corners, which Real gives for the match alone, have no number on their tab', () => [k && a[k] === '' && Object.values(a).some(x => /\d/.test(x)), a]);
    const f = await page(side('soccer'), { stat: 'g' }), b = tabs(f); await T('2b (a guard) the full match has it', () => [/\d/.test(b[k] || ''), b]); }

  /* ---- 3. the caption */
  { const F = man('nba', 'F'), a = await page(F, { stat: 'pts' }), pj = a.m.proj, near = Math.floor(pj) + 0.5, far = Math.floor(pj) + 8.5, n = await page(F, { stat: 'pts', line: near }), d = await page(F, { stat: 'pts', line: far }), nw = cap(n), dw = cap(d), dot = r => /class="pj"/.test(r.part('ch'));
    await T('3a the projection as good as on the line: nothing calls the dashed line the estimate; and, since 1.88.0, no word of a line that isn\'t drawn beside the outlined bar that stands there with that number', () => [pj > 0 && !dot(n) && !/at the dashed line/.test(nw) && !/dotted|too close to the line|right on the line/.test(nw) && /our estimate, \d+(?:\.\d+)? /.test(nw) && /<path class="po"/.test(n.part('ch')) && new RegExp(`>${Math.round(pj)}(?:\\.\\d)?<`).test(n.part('ch')), [pj, near, nw]]);
    await T('3b (a guard) away from it the dotted line is there, and said', () => [dot(d) && /dotted: /.test(dw), dw]);
    await T('3c the words name their chart, as the supporting one stands between the two', () => [/^Points chart: /i.test(nw) && /class="sxsup|Supporting/.test(n.h), nw.slice(0, 60)]); }

  /* ---- 4. plain words */
  { const W = S.sxWhAts; await T('4a no "twice by ... and by ...": how many of them each moment has', () => { const src = String(W || ''); return [/one', 'two/.test(src) && !/twice \$\{t\}`; \} const x[\s\S]*N\.size > 1/.test(src), src.slice(0, 200)]; });
    const w = k => (S.sxPjNoW ? S.sxPjNoW({ sp: 'nba', part: 'q3', cw: 'full', st: { key: 'pts', src: 'pl' } }, { why: k }) : ''); await T('4b what isn\'t known or is still being read is a plain sentence', () => [w('un') === "Tonight's number so far isn't known" && w('rd') === "Waiting for tonight's number", [w('un'), w('rd')]]); }

  /* ---- 5. in play, on a narrow phone */
  { const L = LIVE(), A = L.side('nba'); L.F.now = L.cut(3, 312); const w = await L.world({ w: 320 }); w.list('nba'); const p = async (s, q) => w.open(s, { win: 'l10', ...q }, 14), strip = r => words(r.part('pj'));
    const m = await p(A, { stat: 'mar', lens: 'game' }), t = strip(m); await T('5a the margin\'s card in play: now, by how much past the line, and what it was before', () => [/(?:win|lose) by \d/.test(t) && /(?:covers|short of) [+-]?\d+(?:\.\d+)? by \d/.test(t) && (/before: /.test(t) || (m.m.A.by === 'model' && Math.abs(m.m.A.was - m.m.A.v0) < 0.01 && !/before/.test(t))) /* (1.93.0: a side with no model of the night's goes by the two sides' own results, "Panel's model": two letters more, and no room for it at 390 px) */, [m.m.A && m.m.A.k, t]]);
    const g = await p(L.man('nba', 'G'), { stat: 'pts' }), row = (g.part('ch').match(/<text class="sg pn[\s\S]*?<\/text>/g) || []).map(x => words(x).trim()); await T('5b the rows under tonight\'s bar: what stands and where it is heading, never the second alone under "now"', () => [row.length === 3 && row.every(x => /^\d+ [›→] \d/.test(x)), row]);
    const c = L.cut(4, 0, { fin: true }); L.F.now = { ...c, feed: { ...c.feed, plays: [] }, own: () => ({ plays: [] }) }; const W2 = await L.world({ w: 320 }); W2.list('nba'); W2.screen('nba', L.F.now.game, L.F.now.stats); await W2.open(L.man('nba', 'G'), { stat: 'pts', win: 'l10' }, 14); await W2.secs(60); const O = []; for (const part of ['q1', 'h2']) { const r = await W2.open(L.man('nba', 'G'), { stat: 'pts', part, win: 'l10' }, 14); O.push([r.m.tonight && r.m.tonight.v, (r.part('ch').match(/<text class="on"[^>]*>[^<]*/g) || []).map(x => x.replace(/.*>/, ''))]); }
    await T('5c the game over and the period\'s number not known: "final" under its bar, never "now"', () => [O.every(([v, x]) => v == null && x.includes('final') && !x.includes('now')), O]);
  }

  /* ---- 6. a period's number over its bar, and the two lines */
  { const L = LIVE(), w = await L.world({ w: 430 }); w.list('ncaam'); const bad = [], seen = []; for (const [sp, q] of [['ncaam', { stat: 'pts', part: 'h1' }], ['ncaam', { stat: 'pts', part: 'h2' }], ['nba', { stat: 'pts', part: 'q3' }], ['nba', { stat: 'pts', part: 'h1' }]]) for (const line of [null, 5.5, 6.5, 7.5, 8.5]) { const r = await w.open(L.man(sp, 'G'), { ...q, win: 'l10', ...(line ? { line } : {}) }, 8), c = r.part('ch').split('<div data-sxp')[0], ys = [...c.matchAll(/<line class="(?:th|pj)"[^>]*y1="([\d.]+)"/g)].map(x => +x[1]), pj = [...c.matchAll(/<(?:line|path) class="pj"[^>]*(?:y1="|d="M[\d.]+[ ,])([\d.]+)/g)].map(x => +x[1]), Y = [...new Set([...ys, ...pj])]; for (const m of c.matchAll(/<text class="v [^"]*" x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)</g)) { seen.push(1); for (const y of Y) if (y < +m[2] + 0.5 && y > +m[2] - 9.5) bad.push([sp, q.part, line, m[3], +m[2], y]); } }
    await T('6 no number of a bar has a dashed or a dotted line through it', () => [seen.length > 100 && !bad.length, [seen.length, bad.slice(0, 8)]]); }
  done();
})();
