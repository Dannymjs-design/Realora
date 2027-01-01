// 1.39 review, in a browser: the cards slide to their new places on the Live board (flipBefore / flipAfter, 1.34). A line folded shut under
// another (the same call, closed) has no box: when it comes out as a head it must fade in like a new card — never slide in from the window's
// corner (its old rect was all zeros). A card inside an open fold moves with its head: only its own move within the fold is animated — before
// the review it got its head's move as well, twice over. The script's own two functions are taken from its text and run on a real layout.
const puppeteer = require('puppeteer');
const fs = require('fs');
const src = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;');
const grab = name => { const i = src.indexOf(`  function ${name}(`); if (i < 0) throw new Error(`no ${name}`); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };
const flipPrd = (src.match(/\n  const flipPrd = [^\n]*/) || [''])[0]; // (1.83.3: the Periods box's own growth, taken out of the cards under it — both read it)
const code = `let rdLast = 0; ${flipPrd}\n${grab('flipBefore')}\n${grab('flipAfter')}`; // (rdLast, 1.84.4: when he last tapped — long ago here: for two seconds after a tap nothing slides)
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 900 });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.setContent(`<style>.body{position:fixed;right:10px;top:50px;width:400px;height:700px;overflow:auto}.row{border:1px solid #888;margin:0 0 6px;padding:8px}.sfd>.sfb{display:none}.sfd.open>.sfb{display:block}</style><div class="body" id="b"></div>`);
  const out = await p.evaluate(code => {
    const body = document.getElementById('b'), ui = { body }, flipOk = () => true; let flipRects = null; // (the script's own names, as flipBefore / flipAfter read them)
    const fns = new Function('ui', 'flipOk', 'getRects', 'setRects', `let flipRects = null; ${code}; return { flipBefore, flipAfter };`)(ui, flipOk);
    const seen = [];
    const realAnimate = Element.prototype.animate;
    Element.prototype.animate = function (kf, o) { seen.push({ q: this.dataset.fl, kf: JSON.stringify(kf) }); return realAnimate.call(this, kf, o); };
    const row = (q, inner = '') => `<div class="row" data-fl="${q}">${q}${inner}</div>`;
    const fold = (open, rows) => `<div class="sfd${open ? ' open' : ''}"><button>Same call</button><div class="sfb">${rows}</div></div>`;
    // 1. a closed fold: its head leaves (under the bar), its folded line becomes the head
    body.innerHTML = row('A') + row('U55', fold(false, row('PIT25') + row('P1U15')));
    fns.flipBefore(); body.innerHTML = row('A') + row('PIT25', fold(false, row('P1U15'))); seen.length = 0; fns.flipAfter();
    const c1 = seen.map(x => ({ ...x }));
    // 2. an open fold: a new line on top moves the head down a row
    body.innerHTML = row('A') + row('U55', fold(true, row('PIT25') + row('P1U15')));
    fns.flipBefore(); body.innerHTML = row('NEW') + row('A') + row('U55', fold(true, row('PIT25') + row('P1U15'))); seen.length = 0; fns.flipAfter();
    const c2 = seen.map(x => ({ ...x }));
    // 3. an open fold whose order changes inside it: the folded line moving within the fold still slides, by its own move only
    body.innerHTML = row('A') + row('U55', fold(true, row('PIT25') + row('P1U15')));
    fns.flipBefore(); body.innerHTML = row('A') + row('U55', fold(true, row('P1U15') + row('PIT25'))); seen.length = 0; fns.flipAfter();
    const c3 = seen.map(x => ({ ...x }));
    return { c1, c2, c3 };
  }, code);
  const pit = out.c1.find(x => x.q === 'PIT25');
  check('a line out of a closed fold fades in as a new card — no slide from the window\'s corner (its folded rect had no box)', !!pit && /opacity/.test(pit.kf) && !/translate/.test(pit.kf), out.c1);
  check('…and the line still folded shut under it is not animated at all', !out.c1.some(x => x.q === 'P1U15'), out.c1);
  const u = out.c2.find(x => x.q === 'U55'), nested = out.c2.filter(x => x.q === 'PIT25' || x.q === 'P1U15');
  check('an open fold whose head moves down a row: the head slides, the cards in its fold move with it and are not animated twice over', !!u && /translate\(0px, -\d+(\.\d+)?px\)/.test(u.kf) && nested.length === 0, out.c2);
  const own = out.c3.filter(x => x.q === 'PIT25' || x.q === 'P1U15');
  check('…a card moving within its open fold still slides, by its own move', own.length === 2 && own.every(x => /translate/.test(x.kf)) && !out.c3.some(x => x.q === 'U55' || x.q === 'A'), out.c3);
  check('no page errors', errs.length === 0, errs);
  await b.close();
  console.log('errors', JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  process.exit(wrong ? 1 : 0);
})();
