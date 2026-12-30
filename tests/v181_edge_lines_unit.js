// 1.81.0 — your ★ lines told on your phone: the panel's side of the message (docs: CLAUDE.md, "Your bets (★ …)", its one exception).
// The owner: "i would like for it to send notifications even if my desktop isnt open"; asked "Can Realora send your starred lines to Edge, so Edge
// can alert your phone?", "Yes". Checks: the 19 fixtures of the contract word for word (6 messages and their answers, 12 that are refused, 1 that
// comes late); what a mark holds beside its line (a price, a stake, a chance, a reading's words) never leaves; nothing without a key; ten stars at
// once are one message; two tabs, a reload, Edge down and back; every refusal's own wait; a result takes no line off; what the panel says of it, inside
// .nolog; never the same thing told twice. RP_FILE=<another copy>: every check fails on a build without the feature.
const W = require('./_edge_lines'), { FX, KEY, URL0, PATH, HOUR, edge, shape, cant, tab, go, settle, closeAll, reading, prop, team, marks } = W;
const { check: chk, done } = require('./_script');
const check = (what, f) => { let ok = false, got; try { const r = f(); [ok, got] = Array.isArray(r) ? r : [r]; } catch (e) { got = `threw: ${e.message}`; } chk(what, ok === true, ok === true ? undefined : got); };
const T0 = 1798068600000, R = 1798049312345, MIN = 60e3, same = (a, b) => JSON.stringify(a) === JSON.stringify(b), clone = o => JSON.parse(JSON.stringify(o));
const setOf = (o = {}) => ({ settings: { alerts: true, ...(o.settings || {}) }, ...(o.key === null ? {} : { edge: { key: KEY, ...(o.edge || {}) } }), ...(o.from === null ? {} : { edgeLines: { v: 1, from: 'k3v9x2m1q8pz', ...(o.st || {}) } }), ...(o.more || {}) });
const words = (T, k = 'edgeLinesTxt') => (typeof T.S[k] === 'function' ? String(T.S[k]()) : '(no such function)');
const plain = h => String(h).replace(/<[^>]*>/g, ' ').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

// ---- the fixtures' games, as readings and marks
const pj = (player, tm, ...stats) => ({ player, team: tm, stats: stats.map(stat => ({ stat, value: 1 })) });
const nba = (o = {}) => reading('nba', ['RIV', 'Rivets', 'River City Rivets'], ['LKP', 'Larks', 'Lake Point Larks'], T0, 1, { pp: [pj('Dorian Vale', 'RIV', 'PTS'), pj('Emre Åström Jr.', 'LKP', 'PTS')], ...o });
const nhl = () => reading('nhl', ['NOR', 'Northmen'], ['HBR', 'Harbour', 'Harbour City Harbour'], T0 + HOUR, 2, { pp: [pj('Elias Holm (D)', 'HBR', 'SOG'), pj('Elias Holm (C)', 'NOR', 'SOG')] });
const soc = () => reading('soccer', ['WES', 'Westmere'], ['OAK', 'Oakhurst Town'], T0 - 2 * HOUR, 3, { pp: [pj('Tomé Lind', 'WES', 'TKL')] });
const mlb = () => reading('mlb', ['PIN'], ['COV'], T0, 4);
const NBA = [prop('Dorian Vale', 'Points', 17.5), prop('Emre Åström Jr.', 'Pts + Reb + Ast', 31.5, 'under'), team('Total Points', 'Under 226.5', 'game'), team('Spread', 'LKP -4.5', 'LKP'), prop('Dorian Vale', '1st Half Points', 8.5)];
const NHL = [prop('Elias Holm (D)', 'Shots on Goal', 2.5), team('Moneyline', 'NOR', 'NOR'), team('1st Period Total', 'Over 1.5', 'game')];
const SOC = [team('Total Corners', 'Over 9.5', 'game', 'corners'), team('Total Goals', 'Over 2.25', 'game'), prop('Tomé Lind', 'Tackles', 1.5)];
const save = (T, key, rec, rows, o = {}) => { const M = marks(rec, rows, o); if (!rows.length) M.l = []; T.S.mbSave(key, M); return M; };

(async () => {
  // ── §1 the six messages, word for word, and Edge's answer to each
  {
    W.setNow(R - 2000); const E = edge(), store = setOf({ settings: { alerts: false } }), T = tab(store, E);
    const step = async (name, off, f) => {
      if (off) W.setNow(R + off - 2000); const n = E.got.length; f(); await settle(); const quiet = E.got.length === n; await go(2000); const m = E.last, F = FX.ok[name], st = store.edgeLines || {};
      check(`§1 ${name}: one message, word for word the contract's`, () => [quiet && E.got.length === n + 1 && m.raw === JSON.stringify(F.body), m && m.body]);
      check('…and Edge\'s answer kept as it came: how many lines, which it can\'t count and why, the phone', () => [same(E.answer(F.body)[1], F.answer) && st.took === F.answer.rev && st.ans.lines === F.answer.lines && st.ans.phone === 'on' && same(Object.entries(st.ans.cant), F.answer.cant.map(c => [`${c.game}|${c.id}`, c.why])), st.ans]);
    };
    await step('01-a-star', 0, () => save(T, 'nba:30001', nba(), [NBA[0]]));
    await step('02-more-stars-three-games', 61000, () => { save(T, 'nba:30001', nba(), NBA); save(T, 'nhl:2026029001', nhl(), NHL); save(T, 'soccer:70001', soc(), SOC); });
    await step('03-the-line-changed-17.5-to-19.5', 90000, () => save(T, 'nba:30001', nba(), [prop('Dorian Vale', 'Points', 19.5), ...NBA.slice(1)]));
    await step('04-one-star-taken-off', 120000, () => save(T, 'nba:30001', nba(), NBA.slice(1)));
    await step('05-every-star-off', 150000, () => { for (const [k, r] of [['nba:30001', nba()], ['nhl:2026029001', nhl()], ['soccer:70001', soc()]]) save(T, k, r, []); });
    await step('06-a-baseball-line', 160000, () => save(T, 'mlb:824001', mlb(), [team('Total Runs', 'Over 8.5', 'game')]));
    check('§1 the request is the bridge\'s own: a POST to the Edge address, no cookies, no redirect, 20 s, two headers', () => [E.got.length === 6 && E.got.every(q => q.method === 'POST' && q.url === URL0 + PATH && q.opts.anonymous === true && q.opts.redirect === 'error' && q.opts.timeout === 20000 && same(q.headers, { 'content-type': 'application/json', 'x-realora-key': KEY })), E.last && E.last.opts]);
    closeAll();
  }

  // ── §2 the message that comes late: a browser whose own copy went back finds Edge's number and goes past it
  {
    W.setNow(R - 2000); const E = edge(); E.answer(FX.ok['02-more-stars-three-games'].body); const store = setOf(), T = tab(store, E); save(T, 'nba:30001', nba(), [NBA[0]]); await go(2000);
    const a = E.answer(FX.stale.body); check('§2 the late message is the contract\'s, and so is its answer (stale, the newer list\'s own number)', () => [E.got[0].raw === JSON.stringify(FX.stale.body) && a[0] === 200 && same(a[1], FX.stale.answer), a[1]]);
    await go(3000); check('…the list goes again with a number past Edge\'s, and stands: once', () => [E.got.length === 2 && E.last.body.rev > FX.stale.answer.rev && same(E.last.body.games, FX.stale.body.games) && store.edgeLines.took === E.last.body.rev && store.edgeLines.ans.lines === 1, E.got.map(q => q.body.rev)]);
    await go(60000); check('…and no more', () => E.got.length === 2); closeAll();
  }

  // ── §3 the twelve that must be refused: never made by the panel (the same fault planted in what it reads), and each refusal heard
  {
    const nm = '<b>x</b>', faults = {
      'a-chance-on-a-line': { rows: [prop('Dorian Vale', 'Points', 17.5, 'over', { chance: 74 })], e: { chance: 74 } }, 'a-price-on-a-line': { rows: [prop('Dorian Vale', 'Points', 17.5, 'over', { price: -115, odds: -115 })], e: { price: -115 } },
      'a-stake-on-the-message': { rows: [NBA[0]], e: { stake: 20 }, M: { stake: 20 } }, 'version-2': { rows: [NBA[0]], M: { v: 2 } }, 'no-from': { rows: [NBA[0]], from: null, want: m => /^[0-9a-z]{12}$/.test(m.from) && m.from !== 'k3v9x2m1q8pz' },
      'a-player-with-no-name': { rows: [prop('', 'Points', 17.5), prop('***', 'Points', 17.5), NBA[2]], want: m => m.games[0].lines.length === 1 && m.games[0].lines[0].who === 'game' },
      'two-of-one-game': { rows: [NBA[0]], two: 1, want: m => m.games.length === 1 && m.games[0].lines.length === 2 }, 'two-lines-of-one-id': { rows: [NBA[0], { ...NBA[0], confidence: 61 }, prop('Dorian Vale', 'Points Scored', 17.5)], want: m => m.games[0].lines.length === 1 },
      'a-game-with-no-lines': { rows: [team('Moneyline & Total', 'LKP & Over 220.5', 'LKP')], also: 1, want: m => m.games.length === 1 && m.games[0].sport === 'nhl' }, 'html-in-a-name': { rows: [prop(nm, 'Points', 17.5)], want: m => m.games[0].lines[0].player === 'b x /b' },
      'a-winner-with-a-line': { rows: [team('Moneyline', 'LKP', 'LKP', 'score', { line: 3 })], e: { b: ['moneyline|game', 'h', 3] }, want: m => m.games[0].lines[0].stat === 'win' && m.games[0].lines[0].line === null }, 'not-an-object': { rows: [NBA[0]] },
    };
    for (const [name, b] of Object.entries(FX.bad)) {
      W.setNow(R); const f = faults[name], E = edge(), store = setOf({ from: f.from }), T = tab(store, E); E.mode = { status: 400, body: b.why === 'version' ? { error: 'version', v: [1] } : { error: b.why } };
      const M = marks(nba(), f.rows, { e: f.e }); Object.assign(M, f.M || {}); if (f.two) { const r2 = { ...nba(), at: 9 }; M.rs[9] = r2; M.l.push({ ...M.l[0], r: 9, t: NBA[1] }); } T.S.mbSave('nba:30001', M); if (f.also) save(T, 'nhl:2026029001', nhl(), NHL); await go(2000);
      const m = E.last && E.last.body, st = store.edgeLines || {}; check(`§3 ${name}: Edge's rules refuse the fixture (${b.why}); the panel, handed the same fault, sends a message they take`, () => [shape(b.body) === b.why && !!m && shape(m) === null && !same(m, b.body) && (!f.want || f.want(m)), m]);
      await go(3 * HOUR); const n1 = E.got.length; await go(3.1 * HOUR); const n2 = E.got.length;
      check(b.why === 'version' ? '…"version" heard: said in ⚙, asked again after 6 hours, no sooner' : '…the refusal heard: said in ⚙, one line in the problem log with no name in it, nothing more until a star changes', () => (b.why === 'version' ? [n1 === 1 && n2 === 2 && /Edge needs its update — asked again/.test(words(T)), [n1, n2, words(T)]] : [n1 === 1 && n2 === 1 && /refused the list's shape/.test(words(T)) && Object.values(T.S.diag.items).filter(x => /★ lines/.test(x.kind)).length === 1 && !/Vale|LKP|17\.5|30001/.test(JSON.stringify(T.S.diag.items)), [n1, n2, words(T), Object.values(T.S.diag.items)]]));
      closeAll();
    }
  }

  // ── §4 what a mark holds beside its line never leaves
  {
    W.setNow(R); const S0 = 'SECRETWORD', E = edge(), store = setOf({ settings: { apiKey: 'sk-ant-NEVER-SENT' } }), T = tab(store, E), junk = { price: -115, odds: 1.91, multiplier: 1.87, stake: 50, amount: 4321, chance: 73, prob: 0.7373, value: 'edge 9%', reason: S0, against: S0, risk: S0, risk_clear: 7373, projection: 7373.7, range_low: 7371, range_high: 7379, hit_rate: '73/73', note: S0, header: S0, 'real-session-token': S0 };
    const rows = [prop('Dorian Vale', 'Points', 17.5, 'over', junk), team('Total Points', 'Under 226.5', 'game', 'score', junk)], rec = { ...nba({ team: [], props: [] }), ...junk, lines: { spread: -7373, total: 7373 }, live: { away: 7373, home: 7374 }, briefing: S0 }; Object.assign(rec.pred, { summary: S0, projected_points: { away: 7373, home: 7374 }, winner: { team: 'LKP', win_probability: 73.73 } });
    save(T, 'nba:30001', rec, rows, { e: { ...junk, c: 73, cn: 7377, sc: '7373-7374', gm: S0, x: `${S0} at -115`, rl: 1, res: undefined } }); await go(2000);
    check('§4 a price, a stake, a chance, a projection, a reading\'s words, a token — in the mark, its row and its reading: the message is the two lines and nothing else', () => [E.got.length === 1 && shape(E.last.body) === null && !/7373|7374|7377|SECRET|-115|1\.91|1\.87|4321|sk-ant|\b73\b/.test(E.last.raw) && same(E.last.body.games[0].lines.map(l => [l.who, l.player, l.stat, l.dir, l.line]), [['player', 'Dorian Vale', 'pts', 'over', 17.5], ['game', null, 'score', 'under', 226.5]]), E.last && E.last.raw]);
    check('…the key in its own header alone: not in the message, the storage `edgeLines`, ⚙\'s words, the problem log or the 🔧 report', () => [E.last.headers['x-realora-key'] === KEY && ![E.last.raw, JSON.stringify(store.edgeLines), words(T), JSON.stringify(T.S.diag.items), T.S.diagReport(), T.S.edgeSettingsHtml()].some(x => x.includes(KEY)) && /★ and saved lines: 2 at Edge/.test(words(T))]);
    const rep = String(T.S.diagReport()).split('\n').filter(x => /★ lines to your Edge/.test(x)); check('…🔧: counts only — no name, no line, no game', () => [rep.length === 1 && /2 open in 1 game · 2 at Edge, 0 it can't count, its phone alerts on · 1 lists sent, 1 taken, 0 not$/.test(rep[0]) && !/Vale|LKP|17\.5|226|30001|Points/i.test(rep[0]), rep]);
    // "☆ I took Real's Under 5.5": a ★ like any other — the line and the side, never that it was Real's
    const g = nhl(); T.S.mbSave('nhl:2026029001', { sp: 'nhl', at: 1, rs: { 2: g }, l: [{ r: 2, ref: 'W:total|score|game|game', p: 0, a: 0, t: { ...team('Total Goals', 'Under 5.5', 'game'), took: 1 }, x: "Total Goals: Under 5.5 (Real's line)", c: 81, cn: 81, rl: 1, dq: 'total|score|game|game', at: W.now(), sc: '1-1' }] }); await go(2000);
    check('§4 "I took Real\'s Under 5.5" goes as a ★ line does — Under 5.5 —, and nothing says it was Real\'s', () => [same(E.last.body.games[1].lines.map(({ id, ...l }) => l), [{ who: 'game', player: null, tag: null, side: null, stat: 'score', dir: 'under', line: 5.5, part: 'game' }]) && !/real/i.test(E.last.raw), E.last.body.games[1]]);
    closeAll();
  }

  // ── §5 the key and the switch
  {
    W.setNow(R); const E = edge(), store = setOf({ key: null }), T = tab(store, E); save(T, 'nba:30001', nba(), NBA); await go(HOUR); const none = E.got.length, box0 = String(T.S.edgeSettingsHtml());
    T.S.edgeChange({ dataset: { edge: 'key' }, value: KEY }); await go(1999); const early = E.got.length; await go(1); const box = String(T.S.edgeSettingsHtml());
    check('§5 no key: a star sends nothing, not in an hour, and ⚙ has no switch for it; the key typed: the open lines go once, 2 seconds later', () => [none === 0 && early === 0 && !/data-set="edgeLines"/.test(box0) && E.got.length === 1 && E.last.body.games[0].lines.length === 5, [none, early, E.got.length]]);
    check('…⚙ then has one switch, on, with one plain line on what is sent, and where it stands', () => [(box.match(/data-set="edgeLines"/g) || []).length === 1 && /data-set="edgeLines" checked>/.test(box) && /> Send my ★ lines and the lines I save to Edge, for alerts on my phone<\/label><div class="small dim">Sent: the player or team, the line, over or under, and the game with its start\. Never a price, a bet amount or a chance\.<\/div>/.test(box) && /5 at Edge \(1 it can't count\) · phone alerts on · \d/.test(plain(box)), plain(box).slice(-420)]);
    const flip = on => T.S.onChange({ target: { dataset: { set: 'edgeLines' }, type: 'checkbox', checked: on } });
    flip(false); await go(2000); const off = E.last.body; await go(30 * HOUR / 10); check('§5 switched off: one last message, an empty list, and then nothing', () => [E.got.length === 2 && same(off.games, []) && off.rev > E.got[0].body.rev && /off — none are sent/.test(words(T)), [E.got.length, off, words(T)]]);
    save(T, 'nba:30001', nba(), NBA.slice(0, 2)); await go(HOUR); check('…a star tapped while it is off goes nowhere; on again: the whole list as it is now', () => E.got.length === 2); flip(true); await go(2000);
    check('…(on again)', () => [E.got.length === 3 && E.last.body.games[0].lines.length === 2 && store.edgeLines.ans.lines === 2, E.got.length]);
    flip(false); flip(true); await go(2000); check('…off and on in a moment: nothing to say', () => E.got.length === 3);
    // Edge down as it is switched off: told when it is back, or it would go on alerting
    E.mode = { down: 1 }; flip(false); await go(2000); const t1 = words(T); E.mode = 'ok'; await go(76e3); check('§5 switched off with Edge down: the empty list goes again until Edge has it', () => [E.got.length === 5 && same(E.last.body.games, []) && /off here, but not told to Edge yet: Edge could not be reached/.test(t1) && /off — none are sent/.test(words(T)) && E.sets.k3v9x2m1q8pz.games.length === 0, [E.got.length, t1, words(T)]]);
    // another address, and the key taken off: the Edge that held the lines is told there are none
    flip(true); await go(2000); const n0 = E.got.length; T.S.edgeChange({ dataset: { edge: 'url' }, value: 'https://edge2.example.com' }); await go(2000); const two = E.got.slice(n0);
    check('§5 another Edge address: the one left behind gets an empty list, the new one the whole one, with a larger number', () => [two.length === 2 && two[0].url === URL0 + PATH && same(two[0].body.games, []) && two[1].url === `https://edge2.example.com${PATH}` && two[1].body.games[0].lines.length === 2 && two[1].body.rev > two[0].body.rev, two.map(q => [q.url, q.body.games.length])]);
    T.S.onClick({ target: { closest: () => ({ dataset: { act: 'edgeForget' }, getAttribute: () => null }) } }); await go(HOUR); save(T, 'nba:30001', nba(), NBA); await go(HOUR);
    check('…the key taken off: one empty list with it, and nothing after', () => [E.got.length === n0 + 3 && same(E.last.body.games, []) && store.edgeLines.open === 0 && !(store.edge || {}).key, E.got.length - n0]); closeAll();
  }

  // ── §6 the card's own ☆: ten stars at once are one message
  {
    W.setNow(R); const E = edge(), rec = nba({ props: Array.from({ length: 9 }, (_, i) => prop(`Player ${'ABCDEFGHI'[i]} Moss`, 'Points', 10.5 + i)), team: [team('Spread', 'LKP -4.5', 'LKP', 'score', { alt_pick: 'LKP +1.5', alt_confidence: 90 })] }), store = setOf({ more: { 'pred:nba:30001': rec } }), T = tab(store, E);
    Object.assign(T.S.cur, { key: 'nba:30001', sport: 'nba', gameId: '30001', data: rec, preds: { pre: rec }, game: null });
    const taps = []; for (let i = 1; i <= 9; i++) { taps.push(T.S.mbToggle(rec.at, `P${i}`)); await go(150); } taps.push(T.S.mbToggle(rec.at, 'T1A')); await go(1900); const before = E.got.length; await go(200);
    check('§6 ten ☆ tapped one after another on the cards: one message, 2 seconds after the last, with all ten — a safer line as the line it is', () => [taps.every(x => x === true) && before === 0 && E.got.length === 1 && shape(E.last.body) === null && E.last.body.games[0].lines.length === 10 && same(E.last.body.games[0].lines[9], { ...E.last.body.games[0].lines[9], who: 'side', side: 'h', stat: 'spread', line: 1.5 }), [before, E.got.length, E.last && E.last.body.games[0].lines.slice(-1)]]);
    T.S.mbToggle(rec.at, 'P3'); T.S.mbToggle(rec.at, 'P3'); await go(3000); check('…a ★ off and on again: ten lines still, said once at most', () => [E.got.length <= 2 && E.last.body.games[0].lines.length === 10, E.got.length]);
    const n = E.got.length, M = store['mine:nba:30001']; M.l[0].res = 'won'; M.l[1].res = 'lost'; T.S.mbSave('nba:30001', M); T.S.mbFile('nba:30001', T.S.mbLoad('nba:30001'), 'nba'); await go(5 * MIN);
    check('§6 a result (✓ or ✗) kept with a mark sends nothing and takes no line off the list', () => [E.got.length === n && store.edgeLines.g['nba:30001'].lines.length === 10 && store.edgeLines.ans.lines === 10, E.got.length - n]); closeAll();
  }

  // ── §7 12 hours, a new version
  {
    W.setNow(T0 - HOUR); const E = edge(), store = setOf(), T = tab(store, E); save(T, 'nba:30001', nba(), NBA); const far = nhl(); far.start = new Date(T0 + 40 * HOUR).toISOString(); save(T, 'nhl:2026029001', far, NHL); await go(2000);
    await go(11.9 * HOUR); const n = E.got.length; await go(0.2 * HOUR); check('§7 12 hours after Edge\'s last answer, with lines open: the whole list again — an Edge that lost its copy has it back', () => [n === 1 && E.got.length === 2 && E.last.body.rev > E.got[0].body.rev && E.last.body.games.length === 2, [n, E.got.length]]);
    await go(1.2 * HOUR); const n2 = E.got.length; await go(11 * HOUR); check('…a game begun over 12 hours ago leaves the list at the next message, and asks for none of its own', () => [n2 === 2 && E.got.length === 3 && same(E.last.body.games.map(g => g.sport), ['nhl']), [n2, E.got.length]]);
    closeAll(); const T2 = tab(store, E, { ver: '1.99.0' }); await go(5000); check('§7 a new version of the panel: the list once more, under its own version', () => [E.got.length === 4 && E.last.body.ver === '1.99.0' && E.last.body.games.length === 1, E.got.length]); void T2;
    await go(20 * HOUR); await go(40 * HOUR); const n3 = E.got.length; await go(100 * HOUR); check('…and when every game is 12 hours past its start, nothing more is sent', () => [E.got.length === n3 && n3 > 4, [n3, E.got.length]]); closeAll();
  }

  // ── §8 two tabs, a reload
  {
    W.setNow(R); const E = edge(), store = setOf(), A = tab(store, E), B = tab(store, E); await go(5000);
    save(A, 'nba:30001', nba(), NBA); const mid = clone(store.edgeLines || {}); save(B, 'nhl:2026029001', nhl(), NHL); if (store.edgeLines) store.edgeLines = mid; // (B's write lost under A's: Tampermonkey tells the other tab a moment later)
    await go(4000); check('§8 two tabs starring at the same moment, one\'s note of it lost: Edge ends with both games\' lines, from one browser', () => [E.got.length >= 1 && E.got.length <= 2 && Object.keys(E.sets).length === 1 && same(E.sets.k3v9x2m1q8pz.games.map(g => g.lines.length), [5, 3]), E.got.map(q => q.body.games.length)]);
    const n = E.got.length; await go(10 * MIN); check('…and neither says it again', () => [n > 0 && E.got.length === n, E.got.length - n]);
    E.mode = { silent: 1 }; save(A, 'nba:30001', nba(), NBA.slice(0, 1)); await go(2000); const m1 = E.got.length; save(B, 'nba:30001', nba(), NBA.slice(0, 2)); await go(5000); const m2 = E.got.length; E.mode = 'ok'; await go(40000);
    check('§8 while one tab\'s message is on its way the other waits its turn (30 seconds at most), then sends the list as it is then', () => [m1 === n + 1 && m2 === m1 && E.got.length === m2 + 1 && E.last.body.games[0].lines.length === 2 && store.edgeLines.ans.lines === 5, [n, m1, m2, E.got.length]]); closeAll();

    W.setNow(R); const E2 = edge(), s2 = setOf(), C = tab(s2, E2); save(C, 'nba:30001', nba(), NBA); await go(500); C.close(); await go(HOUR); const none = E2.got.length; const D = tab(s2, E2); await go(4000);
    check('§8 the tab closed before the 2 seconds were up: the next page sends the list', () => [none === 0 && E2.got.length === 1 && E2.last.body.games[0].lines.length === 5, [none, E2.got.length]]);
    E2.mode = { silent: 1 }; save(D, 'nba:30001', nba(), NBA.slice(1)); await go(2000); const r1 = E2.last.body.rev; D.close(); E2.mode = 'ok'; await go(40000); tab(s2, E2); await go(4000);
    check('…closed with the message on its way: sent again at the next page, the same list under the same number', () => [E2.got.length === 3 && E2.last.body.rev === r1 && E2.last.body.games[0].lines.length === 4 && s2.edgeLines.took === r1, E2.got.map(q => q.body.rev)]); closeAll();
  }

  // ── §9 Edge down and back
  {
    W.setNow(T0 - 2 * HOUR); const E = edge(), store = setOf(), T = tab(store, E); E.mode = { down: 1 }; await go(6000); save(T, 'nba:30001', nba(), NBA); await go(2000); const at = [W.now()], seen = () => { while (at.length < E.got.length) at.push(W.now()); };
    for (let i = 0; i < 1000 && at.length < 8; i++) { await go(15007); seen(); } const gaps = at.slice(1).map((x, i) => Math.round((x - at[i]) / MIN));
    check('§9 Edge not answering: again after 1, 2, 5 and 15 minutes, then every 30', () => [same(gaps, [1, 2, 5, 15, 30, 30, 30]) && /Edge could not be reached — asked again \d/.test(words(T)), [gaps, words(T)]]);
    save(T, 'nba:30001', nba(), NBA.slice(0, 3)); await go(2000); const n = E.got.length; check('…a star changed meanwhile goes at once, not at the half hour', () => [n === 9 && E.last.body.games[0].lines.length === 3, n]);
    E.mode = 'ok'; await go(31 * MIN); check('§9 Edge back: the whole list as it stands, once, and ⚙ says so', () => [E.got.length === n + 1 && E.sets.k3v9x2m1q8pz.games[0].lines.length === 3 && /★ and saved lines: 3 at Edge · phone alerts on/.test(words(T)), [E.got.length, words(T)]]);
    E.mode = { down: 1 }; save(T, 'nba:30001', nba(), []); await go(2000); const k = E.got.length; W.setNow(T0 + 12 * HOUR); await go(HOUR); const k2 = E.got.length; await go(20 * HOUR); check('…every star off with Edge down: tried until the last game sent is 12 hours past its start, then let go', () => [k === n + 2 && E.got.length === k2 && k2 - k <= 1 && store.edgeLines.open === 0, [k - n, k2 - k, E.got.length - k2]]); closeAll();
    for (const [st, w] of [[500, /couldn't take them \(500\)/], [503, /couldn't take them \(503\)/]]) { W.setNow(R); const E1 = edge(), s = setOf(), t = tab(s, E1); E1.mode = { status: st, body: { error: 'store' } }; save(t, 'nba:30001', nba(), NBA); await go(2000); const a = words(t); E1.mode = 'ok'; await go(80e3); check(`§9 ${st}: said, and again a minute later`, () => [w.test(a) && E1.got.length === 2 && /5 at Edge/.test(words(t)), [a, E1.got.length]]); closeAll(); }
  }

  // ── §10 the refusals that wait
  {
    const start = async (mode, o) => { W.setNow(R); const E = edge(), s = setOf(o), T = tab(s, E); E.mode = mode; save(T, 'nba:30001', nba(), NBA); await go(2000); return { E, s, T }; };
    { const { E, T } = await start({ status: 404, body: {} }), a = words(T); save(T, 'nba:30001', nba(), NBA.slice(0, 2)); await go(5 * HOUR); const n = E.got.length; closeAll(); E.mode = 'ok'; const T2 = tab(T.S.store, E); await go(10e3); const n1 = E.got.length; await go(1.2 * HOUR);
      check('§10 an Edge without the route: "This Edge can\'t follow lines yet", asked again after 6 hours — not at a star, not at a page\'s load', () => [/This Edge can't follow lines yet — asked again \d/.test(a) && n === 1 && n1 === 1 && E.got.length === 2 && E.last.body.games[0].lines.length === 2 && /2 at Edge/.test(words(T2)), [a, n, n1, E.got.length]]); closeAll(); }
    { const { E, T } = await start({ status: 200, raw: '<!doctype html><title>Edge</title>' }); await go(5 * HOUR); check('…an Edge that answers with its page: the same', () => [E.got.length === 1 && /This Edge can't follow lines yet/.test(words(T)), words(T)]); closeAll(); }
    { const { E, T, s } = await start({ status: 401, body: { error: 'key' } }); const a = words(T); save(T, 'nba:30001', nba(), NBA.slice(0, 2)); await go(20 * HOUR); const n = E.got.length; E.mode = 'ok'; W.setNow(T0 - HOUR); T.S.edgeChange({ dataset: { edge: 'key' }, value: `${KEY}9` }); await go(2000);
      check('§10 the key refused: the bridge\'s own words, nothing more with it; a new key: the list', () => [/Edge refused the key — make a new one in Edge/.test(a) && n === 1 && E.got.length === 2 && E.last.headers['x-realora-key'] === `${KEY}9` && s.edgeLines.ans.lines === 2, [a, n, E.got.length]]); closeAll(); }
    { const { E, T } = await start({ status: 429, body: { error: 'rate' } }); const a = words(T); await go(10e3); save(T, 'nba:30001', nba(), NBA.slice(0, 2)); await go(20e3); const n = E.got.length; E.mode = 'ok'; await go(60e3); check('§10 "slow down": even a star waits for the minute', () => [/Edge asked to slow down — asked again/.test(a) && n === 1 && E.got.length === 2 && E.last.body.games[0].lines.length === 2, [a, n, E.got.length]]); closeAll(); }
    { const { E, T } = await start({ status: 413, body: { error: 'size' } }); await go(8 * HOUR); const n = E.got.length; E.mode = 'ok'; save(T, 'nba:30001', nba(), NBA.slice(0, 2)); await go(2000); check('§10 too large, or a shape refused: nothing until a star changes, then the list', () => [n === 1 && E.got.length === 2 && /2 at Edge/.test(words(T)), [n, E.got.length]]); closeAll(); }
    { const { E, T } = await start({ status: 200, body: { ok: true }, finalUrl: 'https://elsewhere.example.com/' }); check('§10 an answer from another address is no answer', () => [E.got.length === 1 && /could not be reached/.test(words(T)) && !T.S.store.edgeLines.ans, words(T)]); closeAll(); }
  }

  // ── §11 what "Your bets on this game" says, inside .nolog
  {
    W.setNow(R); const E = edge(), store = setOf(), T = tab(store, E), rec = nba(), rows = [...NBA, team('Moneyline & Total', 'LKP & Over 220.5', 'LKP'), prop('Dorian Vale', 'Minutes', 30.5)];
    Object.assign(T.S.cur, { key: 'nba:30001', sport: 'nba', gameId: '30001', data: rec, preds: { pre: rec }, game: null }); const strip = () => String(T.S.mbHtml());
    save(T, 'nba:30001', rec, rows.slice(0, 6)); const h0 = strip(); await go(2000); const h1 = strip(), t1 = plain(h1);
    check('§11 before Edge has answered, not a word of it; after: the count, and on each line it can\'t follow, why', () => [/Your bets on this game/.test(h0) && !/Edge|phone/i.test(plain(h0)) && /On your phone: 4 of these 6/.test(t1) && /Edge can't count this one — ESPN has players' numbers by the whole game only/.test(t1) && /Edge can't count this one — it follows a number over or under, a spread or a winner/.test(t1) && (t1.match(/Edge can't count/g) || []).length === 2, t1]);
    check('…all of it inside the ★ box, which is .nolog', () => [/^<div class="mbbox nolog">/.test(h1) && h1.indexOf('On your phone') > 0 && /<\/div><\/div>$/.test(h1), h1.slice(0, 60)]);
    save(T, 'nba:30001', rec, rows.slice(0, 4)); const w = plain(strip()); await go(2000); check('…a line starred a moment ago or taken off: nothing wrong is said; all followed: "all 4"', () => [!/can't/.test(w) && /On your phone: all 4/.test(plain(strip())), [w, plain(strip())]]);
    E.phone = 'none'; save(T, 'nba:30001', rec, rows.slice(0, 1)); await go(2000); const a = plain(strip()), b = words(T); E.phone = 'off'; save(T, 'nba:30001', rec, rows.slice(0, 2)); await go(2000); check('§11 no phone signed up, or its switch off: said here and in ⚙', () => [/Edge follows this line, but Edge has no phone signed up \(Edge → Alerts\)/.test(a) && /1 at Edge · Edge has no phone signed up/.test(b) && /Edge follows all 2, but its phone alerts are off/.test(plain(strip())) && /its phone alerts are off \(Edge → Alerts\)/.test(words(T)), [a, b, plain(strip())]]);
    E.phone = 'on'; E.mode = { status: 404, body: {} }; T.S.onChange({ target: { dataset: { set: 'edgeLines' }, type: 'checkbox', checked: true } }); save(T, 'nba:30001', rec, rows.slice(0, 3)); await go(2000); check('…an Edge without the route: "not yet — this Edge can\'t follow lines"', () => [/On your phone: not yet — this Edge can't follow lines/.test(plain(strip())), plain(strip())]); closeAll();
    for (const [w, mode] of [['Edge down from the first star on', { down: true }], ['a 502 from the first star on', { status: 502, raw: 'Bad gateway' }]]) { W.setNow(R); const E3 = edge(), s3 = setOf(), V = tab(s3, E3); E3.mode = mode; Object.assign(V.S.cur, { key: 'nba:30001', sport: 'nba', gameId: '30001', data: rec, preds: { pre: rec }, game: null }); save(V, 'nba:30001', rec, rows.slice(0, 2)); await go(2000); const x = plain(V.S.mbHtml()); E3.mode = 'ok'; await go(5 * 60e3); const y = plain(V.S.mbHtml()); check(`§11 ${w}: said, not silence — "On your phone: not yet — Edge can't be reached"; once it answers, the count`, () => [/On your phone: not yet — Edge can't be reached/.test(x) && /On your phone: all 2/.test(y), [x, y]]); closeAll(); }
    // a quarter line, a sport Edge leaves for now
    W.setNow(R); const E2 = edge(), s2 = setOf(), U = tab(s2, E2), rs = soc(), rb = mlb(); save(U, 'soccer:70001', rs, SOC); save(U, 'mlb:824001', rb, [team('Total Runs', 'Over 8.5', 'game')]); await go(2000); const at = (k, r) => { Object.assign(U.S.cur, { key: k, sport: r.sport, gameId: k.split(':')[1], data: r, preds: { pre: r }, game: null }); return plain(U.S.mbHtml()); };
    check('§11 a quarter line, a count ESPN hasn\'t, a sport it leaves for now — each in plain words', () => { const x = at('soccer:70001', rs), y = at('mlb:824001', rb); return [/Edge can't count this one — a quarter line/.test(x) && /Edge can't count this one — ESPN has no such number/.test(x) && /On your phone: 1 of these 3/.test(x) && /Edge doesn't follow baseball yet/.test(y) && /On your phone: not this line/.test(y), [x, y]]; });
    W.setNow(T0 + 9.9 * HOUR); const w1 = at('soccer:70001', rs); W.setNow(T0 + 10.1 * HOUR); check('…until 12 hours past the start; then nothing more is said of it', () => { const x = at('soccer:70001', rs); return [/On your phone: 1 of these 3/.test(w1) && /Your bets on this game/.test(x) && !/phone|Edge/.test(x), [w1, x]]; }); closeAll();
  }

  // ── §12 never the same thing told twice
  {
    const run = async (o = {}) => {
      const sent = []; global.GM_notification = x => sent.push(x.title); try { // (1.93.0: the owner: "Add emojis to the notifications." The emoji of its kind, then Realora, then the news)
        W.setNow(T0 + HOUR); const E = edge(); E.phone = o.phone || 'on'; const store = setOf({ settings: { alerts: true, minConf: 60, ...(o.off ? { edgeLines: false } : {}) } }), T = tab(store, E, { load: { doc: { hidden: true, title: '' } }, names: ['mxAlerts'] }), rec = nba({ props: [NBA[0], NBA[4]], team: [NBA[2]] }); rec.pred.projected_points = { away: 110, home: 112 };
        store['pred:nba:30001'] = rec; const M = save(T, 'nba:30001', rec, [NBA[0], NBA[4], NBA[2]]); await go(2000);
        // won and lost, filed from the final
        M.l[0].res = 'won'; M.l[1].res = 'lost'; store['mine:nba:30001'] = clone(M); T.S.mbFile('nba:30001', clone(M), 'nba'); const mb = sent.splice(0);
        // a total lost in play
        Object.assign(T.S.cur, { key: 'nba:30001', sport: 'nba', gameId: '30001', data: rec, preds: { pre: rec }, game: { id: 30001, sport: 'nba', status: 'inprogress', isClosed: false, awayTeamId: 30, homeTeamId: 18, period: 4, periodName: '4th', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 120, homeTeamScore: 118, awayTeam: { key: 'RIV' }, homeTeam: { key: 'LKP' } } }); T.S.mbTick(); const sl = sent.splice(0);
        // a games list's leg lost, the same line
        const lr = { ...rec, settled: { at: W.now(), picks: [{ ref: 'P1', done: 'lost' }] } }; T.S.mxAlerts({ id: 'm1', name: 'Late', games: [] }, [{ key: 'nba:30001', sport: 'nba', label: 'RIV @ LKP', rec: lr }], [{ gi: 0, ref: 'P1', c: 74, t: rec.pred.player_props[0], isProp: true }], [], W.now()); const ml = sent.splice(0);
        return { mb, sl, ml, told: Object.keys(store.alerted || {}).length };
      } finally { delete global.GM_notification; closeAll(); }
    };
    const on = await run(), off = await run({ off: 1 }), none = await run({ phone: 'none' });
    check('§12 a line Edge tells on the phone: its end is not told here too — won, lost in play, a list\'s leg lost —, and is marked as told; one it can\'t count is told here', () => [same(on.mb, ['❌ Realora · Your bet lost']) && on.sl.length === 0 && on.ml.length === 0 && on.told === 4, on]);
    check('…with the switch off, or no phone signed up, the panel tells all of it as before', () => [[off, none].every(x => same(x.mb, ['✅ Realora · Your bet won', '❌ Realora · Your bet lost']) && same(x.sl, ['❌ Realora · One of your bets is lost']) && same(x.ml, ['❌ Realora · A leg lost'])) && on.mb.length === 1, [off, none]]);
  }

  // ── §13 a mark into a line: only what it surely is
  {
    W.setNow(R); const T = tab(setOf(), edge()), f = T.S.edgeLineOf, N = { a: ['RIV', 'Rivets', 'River City', 'River City Rivets'], h: ['LKP', 'Larks', 'Lake Point Larks'] }; let at = 10;
    const as = (sp, t, o = {}) => { if (!f) return '(no such function)'; const r = f({ p: t.player ? 1 : 0, a: o.a ? 1 : 0, t, ...(o.b ? { b: o.b } : {}) }, { sport: sp, at: ++at, names: N, pred: { player_projections: o.pp || [] } }); return r.line ? [r.line.who, r.line.side, r.line.stat, r.line.dir, r.line.line, r.line.part].map(x => (x === null ? '-' : x)).join(' ') : r.why; };
    const all = (title, L) => { const bad = L.filter(([sp, t, want, o]) => as(sp, t, o) !== want).map(([sp, t, want, o]) => [sp, t.market, t.pick, as(sp, t, o), 'not', want]); check(title, () => [bad.length === 0, bad]); };
    const t = team, p = (m, l, k, o) => prop('Dorian Vale', m, l, k, o);
    all('§13 a side\'s, a game\'s: totals, spreads, winners, counts, parts', [['nba', t('RIV Team Total', 'Over 108.5', 'RIV'), 'side a score over 108.5 game'], ['nba', t('Team Total Points', 'LKP Under 108.5', 'LKP'), 'side h score under 108.5 game'], ['nba', t('1st Half Spread', 'RIV +2.5', 'RIV'), 'side a spread - 2.5 h1'], ['nba', t('4th Quarter Total', 'Over 55.5', 'game'), 'game - score over 55.5 q4'], ['nba', t('Moneyline', 'LKP to win', 'LKP'), 'side h win - - game'], ['nba', t('LKP to Win', 'No', 'LKP'), 'side a win - - game'], ['nba', t('Total Turnovers', 'Over 25.5', 'game', 'turnovers'), 'game - to over 25.5 game'], ['nba', t('Total Rebounds', 'Over 88.5', 'game', 'rebounds'), 'game - reb over 88.5 game'],
      ['nhl', t('Puck Line', 'RIV +1.5', 'RIV'), 'side a spread - 1.5 game'], ['nhl', t('60 Minute Line', 'RIV', 'RIV'), 'side a win - - reg'], ['nhl', t('Regulation Total', 'Over 5.5', 'game'), 'game - score over 5.5 reg'], ['nhl', t('RIV Shots on Goal', 'Over 28.5', 'RIV', 'shots on goal'), 'side a sog over 28.5 game'], ['nfl', t('Spread', 'LKP PK', 'LKP'), 'side h spread - 0 game'], ['nfl', t('LKP Rushing Yards', 'Over 120.5', 'LKP', 'rushing yards'), 'side h ruyds over 120.5 game'], ['nfl', t('Total Field Goals', 'Over 3.5', 'game', 'field goals'), 'game - fg over 3.5 game'],
      ['soccer', t('Match Result', 'LKP', 'LKP'), 'side h win - - game'], ['soccer', t('Asian Handicap', 'LKP -0.25', 'LKP'), 'side h spread - -0.25 game'], ['soccer', t('Total Cards', 'Over 4.5', 'game', 'cards'), 'game - yellow+red over 4.5 game'], ['soccer', t('Over 2.5 Goals', 'No', 'game'), 'game - score under 2.5 game'], ['soccer', t('1st Half Total Goals', 'Under 1.5', 'game'), 'game - score under 1.5 h1'], ['mlb', t('First 5 Innings Total', 'Over 4.5', 'game'), 'game - score over 4.5 f5'], ['mlb', t('NRFI', 'Yes', 'game'), 'game - score under 0.5 i1']]);
    const pp = (...c) => ({ pp: [pj('Dorian Vale', 'LKP', ...c)] });
    all('§13 a player\'s: his own columns, sums, yes or no, "20+", the safer line shown, a passer\'s and a defender\'s interceptions', [['nba', p('Points (own line)', 17.5), 'player - pts over 17.5 game'], ['nba', p('Points', '20+'), 'player - pts over 19.5 game'], ['nba', p('Points', 20.5, 'over', { alt_line: 'Over 15.5' }), 'player - pts over 15.5 game', { a: 1 }], ['nba', p('Points', 20.5, 'under', { alt_line: '25.5' }), 'player - pts under 25.5 game', { a: 1 }], ['nba', p('3-Pointers Made', 2.5), 'player - 3fg over 2.5 game'], ['nba', p('Three Pointers Attempted', 6.5), 'player - 3fga over 6.5 game'], ['nba', p('Steals + Blocks', 1.5), 'player - stl+blk over 1.5 game'],
      ['nfl', p('Interceptions', 0.5), 'player h pint over 0.5 game', pp('PYDS')], ['nfl', p('Interceptions', 0.5), 'player h dint over 0.5 game', pp('SOLO')], ['nfl', p('Anytime TD', 0.5), 'player - td over 0.5 game'], ['nfl', p('2+ Touchdowns', 0.5), 'player - td over 1.5 game'], ['nfl', p('Rush + Rec Yards', 70.5), 'player - ruyds+reyds over 70.5 game'], ['nhl', p('Anytime Goalscorer', 0.5), 'player - goal over 0.5 game'], ['nhl', p('Saves', 27.5), 'player - save over 27.5 game'], ['soccer', p('Shots', 1.5), 'player - chance over 1.5 game'], ['soccer', p('To Be Carded', 0.5), 'player - yellow+red over 0.5 game']]);
    all('§13 …and what can\'t be told, or no plain line is, never goes', [['nba', t('Race to 20 Points', 'RIV', 'RIV'), 'what'], ['nba', t('Rest of the Game Total', 'Over 50.5', 'game'), 'what'], ['nba', t('First 5 Minutes Total', 'Over 22.5', 'game'), 'what'], ['nba', t('Total Points Odd/Even', 'Odd', 'game'), 'what'], ['nba', t('Winning Margin', 'LKP by 1-5', 'LKP'), 'what'], ['nba', t('Overtime', 'Yes', 'game'), 'what'], ['nba', t('Total', 'Over 88.5', 'game', 'rebounds'), 'what'], ['nba', t('Total Points', 'Over 226.5', 'game'), 'what', { b: ['total|score|game|game', 'over', 230.5] }], ['nba', t('Total Points', 'Over 226.5', 'game'), 'what', { b: ['total|score|game|game', 'under', 226.5] }], ['nba', p('Double-Double', 0.5), 'what'], ['nba', p('Points (rest of the game)', 8.5), 'what'], ['nba', p('Fantasy Points', 35.5), 'what'], ['nba', p('20+ Points', 1.5), 'what'],
      ['nhl', t('3-Way Moneyline', 'Draw', 'game'), 'what'], ['nhl', p('First Goalscorer', 0.5), 'what'], ['nhl', p('Plus/Minus', -0.5), 'what'], ['nfl', p('Interceptions', 0.5), 'what'], ['nfl', p('Longest Reception', 20.5), 'what'], ['soccer', t('Double Chance', 'LKP or Draw', 'LKP'), 'what'], ['soccer', t('Draw No Bet', 'LKP', 'LKP'), 'what'], ['soccer', t('Both Teams To Score', 'Yes', 'game'), 'what'], ['soccer', t('Next Goal', 'LKP', 'LKP'), 'what'], ['soccer', t('Most Corners', 'LKP', 'LKP', 'corners'), 'what'], ['soccer', t('Corner Handicap', 'LKP -1.5', 'LKP', 'corners'), 'what'], ['tennis', t('Total Games', 'Over 22.5', 'game'), 'sport'], ['golf', p('Top 10 Finish', 0.5), 'sport'], ['ufc', t('Moneyline', 'RIV', 'RIV'), 'sport']]);
    // the same mark is the same line whatever game is on screen
    const M = marks(nba(), NBA), g1 = T.S.elGame ? T.S.elGame('nba:30001', M) : null; Object.assign(T.S.cur, { key: 'nba:9', sport: 'nba', game: { awayTeam: { key: 'LKP', name: 'Larks' }, homeTeam: { key: 'XYZ', name: 'Points' }, awayTeamId: 5, homeTeamId: 6 }, data: { sport: 'nba', names: { a: ['LKP'], h: ['XYZ'] } } });
    const M2 = clone(M); M2.rs[1].at = 77; for (const e of M2.l) e.r = 1; const g2 = T.S.elGame ? T.S.elGame('nba:30001', M2) : null, cg = clone(T.S.cur.game); check('§13 the same line has the same id with another game on screen, and the game on screen is left as it was', () => [!!g1 && same(g1, g2) && g1.lines.length === 5 && T.S.cur.sport === 'nba' && same(T.S.cur.game, cg) && T.S.cur.data.names.h[0] === 'XYZ', g2]);
    const cr = require('crypto'); check('§13 the ids are SHA-256\'s, as the contract makes them (accents, long texts, empty)', () => ['', 'abc', 'nba:30001|player|Emre Åström Jr.', 'x'.repeat(55), 'x'.repeat(56), 'é'.repeat(300)].every(x => T.S.elSha(x) === cr.createHash('sha256').update(x).digest('hex')));
    const long = Array.from({ length: 45 }, (_, i) => prop(`Man ${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))} Moss`, 'Points', i + 0.5)); const E = edge(), s = setOf(), U = tab(s, E); for (let i = 0; i < 6; i++) U.S.mbSave(`nba:${500 + i}`, marks(nba(), long)); const nr = nba(); nr.start = null; U.S.mbSave('nba:900', marks(nr, NBA)); await go(3000);
    check('§13 more than the message holds (40 lines a game, 200 in all): the newest stars go, a game with no known start never', () => [E.got.length === 1 && shape(E.last.body) === null && E.last.body.games.length === 5 && E.last.body.games.every(g => g.lines.length === 40 && g.gameId !== '900'), E.last && E.last.body.games.map(g => [g.gameId, g.lines.length])]);
    check('§13 its storage is filed with your bets, and holds this browser\'s letters, the list and Edge\'s answer — no name of the key', () => [T.S.storeFam('edgeLines') === 'your bets' && /^[0-9a-z]{12}$/.test(s.edgeLines.from) && !JSON.stringify(s.edgeLines).includes(KEY)]); closeAll();
  }
  done();
})();
