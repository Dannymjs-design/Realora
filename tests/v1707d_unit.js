// 1.70.7 (D) — the second design critique's findings for the games list, the picker, 📈, ⚙, the results notice and the foot's Refresh (the
// user, Dec 20 2026: "Lets do it all"): F17 the list's rarer controls in a "⋯ List" fold, F18 the picker's sports with games that day (the
// rest behind "＋ N more"), F19 no results notice over the Results tab, F23 Refresh says what it costs, F28 "NBA · 3 games", F29 📈's record
// before its storage details (folded), F30 ⚙'s checkboxes one line each and a shorter model list, F41 the placeholders and the main
// button's hover readable. Display only. Each check fails on 1.70.6 (RP_FILE=<its copy>: `git show 63c0bf6:real-predictor.user.js`), but the guards.
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + e.message]; } check(what, !!r[0], r[1]); };
const has = (S, n) => { try { return S[n] !== undefined; } catch { return false; } };
const a0 = SRC.indexOf('const CSS = `'), CSS = a0 > 0 ? SRC.slice(a0, SRC.indexOf('\n  `;', a0)) : '';
const rules = []; { const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(CSS))) rules.push([m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' '), m[2]]); }
const rule = sel => rules.filter(([s]) => s === sel).map(([, b]) => b).join(';');
const vars = Object.fromEntries([...CSS.matchAll(/--([a-z0-9]+):\s*(#[0-9a-f]{6})/g)].map(m => [m[1], m[2]]));
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const strip = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
/** The markup with every element carrying `hidden` taken out (what is on screen). */
const shown = h => { let s = String(h || ''); for (let i = 0; i < 40; i++) { /* (1.70.10 a: 20 → 40 — a9 folds ⚙'s two key lines too, so it holds 21+ hidden parts) */ const m = /<(\w+)\b[^>]*\shidden(?:[\s>=])[^>]*>/.exec(s); if (!m) break; const tag = m[1], at = m.index; let d = 0, j = at; const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g'); re.lastIndex = at; let x; while ((x = re.exec(s))) { d += x[1] ? -1 : 1; if (!d) { j = re.lastIndex; break; } } s = s.slice(0, at) + s.slice(j || s.length); } return s; };
const acts = h => [...String(h).matchAll(/data-act="(\w+)"/g)].map(m => m[1]);
const click = (S, act, data = {}) => S.onClick({ target: { closest: () => ({ dataset: { act, ...data }, getAttribute: () => null }) } });
const SET = { minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 3, auto: false, together: false, deep: true, model: 'claude-sonnet-5-5', open: true, pinned: true };
const g = (id, start) => ({ key: `nba:${id}`, sport: 'nba', id, label: `AWY${id} @ HOM${id}`, start });

// ── F17 the games list: the rarer controls in "⋯ List" ───────────────────────────────────────────────────────────────────────────────
{
  const st = { settings: { ...SET } }, now = Date.now();
  let S = null; try { S = load(['multiHtml', 'multiPut', 'multiGet', 'view', 'cur', 'onClick'], st, { file: FILE }); } catch (e) { S = { err: e.message }; }
  let h = ''; try { S.multiPut({ id: 'r1', made: now, games: [g(501, now + 3 * 3600e3), g(502, now + 4 * 3600e3)] }); S.view.multi = 'r1'; S.view.open = true; h = S.multiHtml(); } catch (e) { h = 'threw ' + e.message; }
  const firstRow = h.indexOf('<div class="row"'), before = firstRow > 0 ? h.slice(0, firstRow) : h, vis = acts(shown(before));
  const RARE = ['multiRen', 'multiPin', 'multiDup', 'multiAgain', 'multiCopyAll', 'multiDel'];
  let h2 = ''; try { click(S, 'multiMenu'); h2 = S.multiHtml(); } catch (e) { h2 = 'threw ' + e.message; }
  const v2 = acts(shown(h2));
}

// ── F18 the picker: the sports with games that day ───────────────────────────────────────────────────────────────────────────────────
{
  const st = { settings: { ...SET } }, now = Date.now();
  let S = null; try { S = load(['pickHtml', 'pickOpen', 'pickSrc', 'view', 'cur', 'onClick', 'SLATE_SPORTS', '~pickSportsShown'], st, { file: FILE }); } catch (e) { S = { err: e.message }; }
  let h = ''; // (1.93.0, the owner: "Remove the \"More\" button …, plus anything else I have to press to load more": every sport's chip stands, those with games that day first)
  try {
    const t = new Date(now), day = new Date(t.getFullYear(), t.getMonth(), t.getDate(), 12).toLocaleDateString('en-CA');
    for (const sp of S.SLATE_SPORTS) for (const ed of S.pickSrc(0, now)) st[`slate:${sp}:${ed}`] = { at: now, games: sp === 'nba' ? [{ id: 9, start: new Date(`${day}T19:00:00`).getTime(), awayTeam: { key: 'A' }, homeTeam: { key: 'B' } }] : [] };
    S.pickOpen(); S.view.pick.sport = 'nba'; h = S.pickHtml();
  } catch (e) { h = h || 'threw ' + e.message; }
  const chips = x => [...x.matchAll(/data-act="pickSport" data-s="(\w+)"/g)].map(m => m[1]);
  const dec = new Date(2026, 11, 20, 12).getTime(), jul = new Date(2027, 6, 10, 12).getTime();
  try { S = load(['~pickSportsShown'], { settings: { ...SET } }, { file: FILE }); } catch (e) { S = { err: e.message }; } // (no day list held: the seasons alone)
}

// ── F19 no results notice over the Results tab ───────────────────────────────────────────────────────────────────────────────────────
{
  const now = Date.now(), st = { settings: { ...SET }, gradedNews: { v: 1, items: [{ k: 'nba:77', sport: 'nba', id: '77', label: 'AWY @ HOM', upd: now - 20000, at: now - 20000, kind: 'settled', slots: { pre: { w: 3, l: 1 } }, wait: 1 }] } };
  let S = null; try { S = load(['newsTick', 'view', 'cur', '~ui'], st, { file: FILE }); } catch (e) { S = { err: e.message }; }
  let held = null, after = null;
  try {
    S.view.open = true; S.view.tab = 'results'; S.cur.data = { pred: {} }; S.cur.phase = 'ready';
    S.newsTick(); held = st.gradedNews.items[0].shownKind || null;
    S.view.tab = 'team'; S.newsTick(); after = st.gradedNews.items[0].shownKind || null;
  } catch (e) { held = 'threw ' + e.message; }
}

// ── F23 Refresh says what it costs ───────────────────────────────────────────────────────────────────────────────────────────────────
{
  const mk = set => { const st = { settings: { ...SET, ...set } }; let S = null; try { S = load(['view', 'cur', 'settings', '~refreshBtn'], st, { file: FILE, saver: true }); } catch (e) { S = { err: e.message }; } return S; };
  const btn = (S, game) => { try { S.cur.game = game; return strip(S.refreshBtn()); } catch (e) { return 'threw ' + e.message; } };
  const live = { id: 1, sport: 'nba', status: 'inprogress', period: 2, dateTime: new Date(Date.now() - 3600e3).toISOString() }, far = { id: 2, sport: 'nba', status: 'scheduled', dateTime: new Date(Date.now() + 5 * 3600e3).toISOString() };
  const A = mk({}), B = mk({ apiKey: '' }), C = mk({ dailyBudget: 0 });
}

// ── F28, F29 ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const now = Date.now(), st = { settings: { ...SET } };
  let S = null; try { S = load(['multiHomeHtml', 'multiPut', 'view', 'MULTI_HOME', 'recordHtml', 'onClick', 'STORE_WARN'], st, { file: FILE }); } catch (e) { S = { err: e.message }; }
  const learn = { games: 3, rec: { spread: { w: 2, l: 1 } }, calib: {}, shown: { w: 2, l: 1 } };
  let R = null; try { R = load(['recordHtml', 'view', 'onClick', 'STORE_WARN'], { settings: { ...SET, learn: true }, 'learn:nba': learn, storeStat: { v: 3, at: now, total: 1e6, sent: 1.1e6, fam: {}, readings: {} } }, { file: FILE }); } catch (e) { R = { err: e.message }; }
  let rh = ''; try { rh = R.recordHtml(); } catch (e) { rh = 'threw ' + e.message; }
  T('29a. 📈: the record (each sport) before the storage details', () => { const i = rh.indexOf('<b>NBA</b>'), j = rh.indexOf('Stored:') >= 0 ? rh.indexOf('Stored:') : rh.indexOf('Storage:'); return [i > 0 && j > i, `${i} / ${j}`]; });
  T('29c. (guard on 1.70.6, where it was never folded) …its fold opened by a tap; and open by itself when the data is close to what Tampermonkey can start the panel with', () => {
    let o = ''; try { R.onClick({ target: { closest: () => ({ dataset: { act: 'exFold', k: 'z:store' }, getAttribute: () => 'false' }) } }); } catch { /* the view */ } try { o = R.recordHtml(); } catch { o = ''; }
    let hot = ''; try { const R2 = load(['recordHtml', 'STORE_WARN'], { settings: { ...SET, learn: true }, 'learn:nba': learn, storeStat: { v: 3, at: now, total: 60e6, sent: 60e6, fam: {}, readings: {} } }, { file: FILE }); hot = R2.recordHtml(); } catch { hot = ''; }
    return [/Stored:/.test(strip(shown(o))) && /Stored:/.test(strip(shown(hot))), ''];
  });
}

// ── F30 ⚙: one line a checkbox; the model list fits a phone ────────────────────────────────────────────────────────────────────────────
{
  const st = { settings: { ...SET } };
  let S = null; try { S = load(['settingsHtml', 'view', 'onClick'], st, { file: FILE }); } catch (e) { S = { err: e.message }; }
  let h = ''; try { S.view.settings = true; h = S.settingsHtml(); } catch (e) { h = 'threw ' + e.message; }
  const labels = [...shown(h).matchAll(/<label class="chk">([\s\S]*?)<\/label>/g)].map(m => strip(m[1]).replace(/\s+/g, ' ').trim());
  const longest = labels.reduce((a, b) => (b.length > a.length ? b : a), '');
  T('30d. the model list: each choice 40 letters at most (a phone cut "Sonnet 5.5 (recommended) — $2/$10 per M tokens")', () => { const o = [...h.matchAll(/<option value="claude[^"]*"[^>]*>([^<]*)<\/option>/g)].map(m => m[1].replace(/&amp;/g, '&')); return [o.length === 4 && o.every(x => x.length <= 40), o.join(' | ')]; });
}

// ── F41 placeholders and the main button's hover ─────────────────────────────────────────────────────────────────────────────────────
T('41a. a field\'s placeholder at 4.5:1 or more on its field (the browser\'s grey, 3.9:1, before)', () => { const b = rule('::placeholder'), v = (/color:\s*var\(--(\w+)\)/.exec(b) || [])[1], c = vars[v] || (/color:\s*(#[0-9a-f]{6})/.exec(b) || [])[1]; return [!!c && ['card', 'head', 'card2'].every(k => ratio(c, vars[k]) >= 4.5), `${b} ${c}`]; });
T('41b. the main button on hover: white on its blue at 4.5:1 or more (4.04:1 before)', () => { const c = (/background:\s*(#[0-9a-f]{6})/.exec(rule('.btn.primary:hover')) || [])[1]; return [!!c && ratio('#ffffff', c) >= 4.5, `${c} ${c ? ratio('#ffffff', c).toFixed(2) : ''}`]; });
done();
