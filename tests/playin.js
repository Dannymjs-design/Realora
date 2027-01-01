// 1.47 review, in a browser: an update plays in (playBefore / playAfter) — the script's own functions taken from its text and run on a
// real layout, as samecall.js does for the slide. A card the update took away fades out where it was: a copy of it, as wide as the card
// (its padding and border inside its width), with no data-* left in it (nothing finds it — the ticker, the board's tick, the hover card).
// A tile whose only change is its ticking live line doesn't glow; one whose pick changed does. Something new above the list (a notice)
// moves every card down by the same amount: that is the list's shift, never a card's move — unchanged cards stay still. A changed chance
// counts to its new number with a glow, and ends on it. The changes come one after another from the top, PLAY_STEP apart.
const puppeteer = require('puppeteer');
const fs = require('fs');
const src = fs.readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;');
const grab = name => { const i = src.indexOf(`  function ${name}(`); if (i < 0) throw new Error(`no ${name}`); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };
const line = name => { const i = src.indexOf(`  const ${name} = `); if (i < 0) throw new Error(`no ${name}`); return src.slice(i, src.indexOf('\n', i)); };
// (1.82.0, the look: a number counting up draws its ring again at each step — lkCh, taken with it; a tile's cell counts with it — lkCellOf)
const code = [line('lkE'), grab('lkCh'), line('lkCellOf'), line('PLAY_STEP'), line('playNum'), line('playTop'), line('tileWords'), line('GLOW'), grab('playBefore'), grab('playCount'), grab('playAfter')].join('\n');
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await puppeteer.launch({ args: ['--no-sandbox'] });
  const p = await b.newPage(); await p.setViewport({ width: 1400, height: 900 });
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.setContent(`<style>.body{position:fixed;right:10px;top:50px;width:400px;height:700px;overflow:auto}.row{border:2px solid #888;margin:0 0 6px;padding:10px 14px}.tile{display:inline-block;width:110px;padding:6px;border:1px solid #888}</style><div class="body" id="b"></div>`);
  await p.evaluate(code => {
    const body = document.getElementById('b'), ui = { body }, flipOk = () => true, counting = new WeakSet(); // (the script's own names, as the play-in reads them)
    const fns = new Function('ui', 'flipOk', 'counting', `let playWas = null; ${code}; return { playBefore, playAfter };`)(ui, flipOk, counting);
    window.__seen = []; const realAnimate = Element.prototype.animate;
    Element.prototype.animate = function (kf, o) { const ghost = this.classList.contains('ghost'); window.__seen.push({ q: this.dataset.fl || (this.classList.contains('tile') ? `tile:${this.querySelector('.k').textContent}` : ghost ? 'ghost' : this.className), d: (o && o.delay) || 0, kf: JSON.stringify(kf), ghost, data: ghost ? [this, ...this.querySelectorAll('*')].reduce((n, e) => n + [...e.attributes].filter(a => /^data-/.test(a.name)).length, 0) : null, w: ghost ? this.getBoundingClientRect().width : null, top: ghost ? this.getBoundingClientRect().top : null }); return realAnimate.call(this, kf, o); };
    const tile = (k, v, clock) => `<div class="tile"><div class="k">${k}</div><div class="v"><span class="g-b">${v}</span>${clock ? `<div class="tpj"><span class="lt" data-t="1">projected 2.8<br>${clock} left</span></div>` : ''}</div></div>`;
    const row = (q, pct) => `<div class="row" data-fl="${q}" data-act="x"><div class="pick"><b data-k="${q}">${q}</b><span class="conf lpct">${pct}%</span></div></div>`;
    window.__draw = ({ note = 0, tiles, rows }) => { body.innerHTML = `<div class="headline">${tiles}</div><div class="note" style="height:${note}px"></div><div class="tabs">tabs</div>${rows}`; };
    window.__fns = fns;
  }, code);
  // 1. a notice appears above the list (the whole list 40 px down), one card goes, one card's chance changes, a tile only ticked, one tile changed
  const res = await p.evaluate(() => {
    const T = (k, v, c) => `<div class="tile"><div class="k">${k}</div><div class="v"><span class="g-b">${v}</span>${c ? `<div class="tpj"><span class="lt" data-t="1">projected 2.8<br>${c} left</span></div>` : ''}</div></div>`;
    const R = (q, pct) => `<div class="row" data-fl="${q}" data-act="x"><div class="pick"><b data-k="${q}">${q}</b><span class="conf lpct">${pct}%</span></div></div>`;
    window.__draw({ note: 0, tiles: T('Spread', 'TOT +1.5 78%', '30:00.0') + T('Total', 'Under 3.5 69%', '30:00.0'), rows: R('A', 81) + R('GONE', 74) + R('B', 70) + R('C', 66) });
    const gone = document.querySelector('[data-fl="GONE"]').getBoundingClientRect();
    window.__fns.playBefore();
    window.__draw({ note: 40, tiles: T('Spread', 'TOT +1.5 78%', '29:41.3') + T('Total', 'Under 2.5 73%', '29:41.3'), rows: R('A', 81) + R('B', 78) + R('C', 66) });
    window.__seen.length = 0; const end = window.__fns.playAfter();
    return { end, seen: window.__seen.map(x => ({ ...x })), gone: { w: gone.width, h: gone.height, top: gone.top } };
  });
  const q = x => x.q;
  const gh = res.seen.find(x => x.ghost);
  check('a card the update took away fades out where it was: a copy of it (.ghost)', !!gh && /opacity/.test(gh.kf), res.seen.map(q));
  check('…as wide as the card it stands for — its padding and border inside its width (box-sizing)', !!gh && Math.abs(gh.w - res.gone.w) < 1, gh && [gh.w, res.gone.w]);
  check('…where the card was, moved only by the list\'s own shift (the notice above: 40 px)', !!gh && Math.abs(gh.top - (res.gone.top + 40)) < 1.5, gh && [gh.top, res.gone.top]);
  check('…with no data-* in it — no key or act for anything to find', !!gh && gh.data === 0, gh && gh.data);
  check('the whole list moved down 40 px under a new notice: a card that didn\'t change stays still (A — the list\'s shift is no card\'s move)', !res.seen.some(x => x.q === 'A'), res.seen.map(q));
  { const c = res.seen.find(x => x.q === 'C'), dy = c && +(/translate\(0px, (-?[\d.]+)px\)/.exec(c.kf) || [])[1];
    check('…C slides up by the gone card\'s place alone (its height and margin — never the notice\'s 40 px)', !!c && Math.abs(dy - (res.gone.h + 6)) < 1.5, c && [dy, res.gone.h + 6]); }
  check('a tile whose only change is its ticking live line doesn\'t glow (Spread)', !res.seen.some(x => x.q === 'tile:Spread'), res.seen.map(q));
  check('…a tile whose pick changed does (Total: Under 3.5 → Under 2.5)', res.seen.some(x => x.q === 'tile:Total' && /boxShadow/.test(x.kf)), res.seen.map(q));
  check('a card whose chance changed glows (B 70% → 78%)', res.seen.some(x => x.q === 'B' && /boxShadow/.test(x.kf)), res.seen.map(q));
  const ds = res.seen.map(x => x.d), uniq = [...new Set(ds)].sort((a, c) => a - c);
  check('…the changes one after another from the top — the gone card first, the tile, then each card that changed, its slide and its count on one turn — 200 ms apart', uniq.length === 4 && uniq.every((d, i) => d === i * 200) && res.seen.find(x => x.ghost).d === 0 && res.seen.find(x => x.q === 'tile:Total').d === 200 && res.seen.filter(x => x.q === 'B').every(x => x.d === 400) && res.seen.find(x => x.q === 'C').d === 600, res.seen.map(x => `${x.q}@${x.d}`));
  check('…and playAfter says how long it runs (render holds other re-draws back until then)', res.end >= 400 + 900 && res.end <= 3000 + 1400, res.end);
  await sleep(1600);
  const after = await p.evaluate(() => ({ b: document.querySelector('[data-fl="B"] .lpct').textContent, ghost: !!document.querySelector('.ghost') }));
  check('B\'s number counts up and ends on 78%', after.b === '78%', after.b);
  check('…and the gone card\'s copy is taken away once it has faded', !after.ghost, after);
  check('no page errors', errs.length === 0, errs);
  await b.close();
  console.log('errors', JSON.stringify(errs));
  console.log(`${checks} checks, ${wrong} wrong`);
  process.exit(wrong ? 1 : 0);
})();
