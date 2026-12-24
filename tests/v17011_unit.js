// 1.70.11 — two small cleanups the owner asked for, Dec 21 2026: "Fix the step label that says "odds" where the script reads lines only,
// and bump ★ rows from 10.5 px to at least 12 px for 390 px readability. Leave held-line wording and tab placement as-is."
//   1. the step collect() says while it reads the stats, the players, the posts, Real's lines (/odds/markets — their numbers only, never a
//      price) and the chat: "Reading lines, polls, posts and players" ("Reading odds, …" before), on the working line and in the tray,
//      through the real functions; no "Reading odds" left in the script;
//   2. the ★ rows at 12 px: the stop point and the need under a ★ line (.mbsp), a tile's "★ you took …" (.ldr .lmine, the ★ line's shared
//      rule with the tile rows, .ldr .lw), "Your bets on this game"'s heading (.mbh) and a ★ row's "took at …" / "since you took it …" lines (.mbr>.small) —
//      10.5 / 11.5 px before; nothing else of them changes (words, order, .nolog, wrapping, the × target).
// Each check fails on 1.70.10 (RP_FILE=<its copy>, e.g. `git show dce1821:real-predictor.user.js`), but the guards.
'use strict';
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + (e && e.message)]; } check(what, !!r[0], r[1]); };
const txt = h => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const NEW = 'Reading lines, polls, posts and players';

// ── 1. the step label ──
(async () => {
  const steps = [], sport = 'nba', A = 11, H = 22;
  const fetch = async (url, init = {}) => {
    const p = new URL(url).pathname;
    const body = p === `/games/1/sport/${sport}/light` ? { game: { id: 1, sport, season: 2027, status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: { id: A, key: 'AWY', name: 'Aways' }, homeTeam: { id: H, key: 'HOM', name: 'Homes' } } } : {};
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body) };
  };
  const S = load(['collect', 'wrappedFetch', 'workLineHtml', 'trayHtml', 'fgRuns', 'cur'], { settings: { apiKey: 'sk-ant-test' } }, { file: process.env.RP_FILE, fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
  try { await S.collect(1, sport, s => steps.push(s)); } catch (e) { steps.push('threw: ' + e.message); }
  T('(guard) collect() ran its steps on a made-up game', () => [steps.length >= 4 && steps.includes('Reading the game'), steps]);
  T(`1a. collect() says "${NEW}" for the step that reads Real's lines, the posts, the players and the chat`, () => [steps.includes(NEW), steps]);
  T('1b. no step collect() says names odds', () => [steps.length && !steps.some(s => /\bodds\b/i.test(s)), steps.filter(s => /odds/i.test(s))]);
  T('1c. the working line says the step collect() said, through workLineHtml', () => { S.cur.phase = 'busy'; S.cur.step = steps.find(s => /^Reading .*posts and players$/.test(s)) || ''; const h = S.workLineHtml(); return [txt(h).includes(`${NEW}…`) && !/odds/i.test(txt(h)), txt(h)]; });
  T('1d. the tray says it for a halftime look under way, through trayHtml', () => {
    const live = [{ key: 'nba:9', label: 'IND @ CLE', path: '/abc', kind: 'half', step: `Halftime update: ${steps.find(s => /^Reading .*posts and players$/.test(s)) || ''}`, at: Date.now() - 65000, ctl: new AbortController() }];
    S.fgRuns.set('nba:9', { run: live[0] }); const h = S.trayHtml(live, []);
    return [txt(h).includes(`Halftime update: ${NEW}…`) && !/odds/i.test(txt(h)), txt(h)];
  });
  T('1e. "Reading odds" is nowhere in the script', () => [!SRC.includes('Reading odds'), (SRC.match(/.{0,40}Reading odds.{0,40}/) || [])[0]]);
  // (the review of 1.70.11) the watch tools' busy check reads the working line's words: it must know the new label, and still a 1.70.10 tab's
  T('1f. tools/watch: every busy check that knew "Reading odds" knows "Reading lines" too', () => { const fs = require('fs'), path = require('path'), W = path.join(__dirname, '..', 'tools', 'watch');
    const files = [path.join(W, 'harness.js'), ...fs.readdirSync(path.join(W, 'stand-ins')).filter(f => f.endsWith('.js')).map(f => path.join(W, 'stand-ins', f))];
    const bad = [], seen = []; for (const f of files) { const s = fs.readFileSync(f, 'utf8'); const m = s.match(/\/Working\|[^\n]*?\/\.test\(/); if (!m) continue; seen.push(path.basename(f)); const re = new RegExp(m[0].slice(1, m[0].lastIndexOf('/'))); if (!re.test(`${NEW}…`) || !re.test('Reading odds, polls, posts and players…')) bad.push(path.basename(f)); }
    return [seen.length >= 8 && !bad.length, `${seen.length} busy checks; wrong: ${bad.join(', ') || 'none'}`]; });
  // (the review of 1.70.11) the step after it named "Real's prediction market", which collect() never reads (it is odds: the pool's null)
  T('1g. the rankings step names what it reads: "Reading team rankings and splits" — no prediction market in a step label', () => [SRC.includes("onStep('Reading team rankings and splits')") && !/onStep\('[^']*prediction market/.test(SRC), (SRC.match(/onStep\('Reading team rankings[^)]*\)/) || [''])[0]]);

  // ── 2. the ★ rows at 12 px ──
  const a0 = SRC.indexOf('const CSS = `'), CSS = a0 > 0 ? SRC.slice(a0, SRC.indexOf('\n  `;', a0)) : '';
  const rules = []; { const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(CSS))) rules.push([m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' '), m[2]]); }
  const rule = sel => rules.filter(([s]) => s === sel).map(([, b]) => b).join(';');
  const sizes = sel => [...rule(sel).matchAll(/font-size:\s*([\d.]+)px/g)].map(m => +m[1]);
  T('(guard) the stylesheet is read', () => [CSS.length > 20000 && rules.length > 500, rules.length]);
  for (const [sel, what] of [['.mbsp', 'the stop point and the need under a ★ line'], ['.ldr .lw,.ldr .lmine', 'a tile\'s "★ you took …" (the shared rule with the tile rows)'], ['.mbh', '"Your bets on this game"'], ['.mbr>.small', 'a ★ row\'s "took at …" line and its path since (on a desktop too; the phone\'s .wrap.ph .mbr>.dim.small only places it)']])
    T(`2. ${what} (${sel}) at 12 px or more`, () => { const z = sizes(sel); return [z.length > 0 && z.every(x => x >= 12), z]; });
  T('2b. no rule of the ★ rows sets a size under 12 px — any rule whose selector names .mbsp, .lmine, .mbh, .mbr or .mbt', () => {
    const bad = rules.filter(([s, b]) => /\.(mbsp|lmine|mbh|mbr|mbt)\b/.test(s) && [...b.matchAll(/font-size:\s*([\d.]+)px/g)].some(m => +m[1] < 12)).map(([s, b]) => `${s} {${b}}`);
    return [!bad.length, bad];
  });
  T('2c. (guard) nothing else of them changed: .mbsp keeps its colour and padding, the ★ line its colour, the words wrap, the × its target of 28 px or more, 44 on a phone (1.82.0, the look: a 36 px button; a 40 px one there that taps 2 px round it)', () => [/color:\s*var\(--dim\)/.test(rule('.mbsp')) && /padding:\s*0 2px 3px 18px/.test(rule('.mbsp')) && /color:\s*var\(--mute\)/.test(rule('.ldr .lw,.ldr .lmine')) && /overflow-wrap:\s*anywhere/.test(rule('.mbr .mbt')) && /width:\s*36px;height:\s*36px/.test(rule('.mbx')) && /width:\s*40px;height:\s*40px/.test(rule('.wrap.ph .mbx')) && /inset:\s*-2px/.test(rule('.wrap.ph .mbx::after')), [rule('.mbsp'), rule('.ldr .lw,.ldr .lmine')]]);
  done();
})();
