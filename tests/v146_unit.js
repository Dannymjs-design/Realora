// 1.46 — the user: "can we have a second input bar for the api key for backup? also find a way to make the readings throughout the game more
// conservative on the cost while keeping everything the same . also with the auto learning feature , a spent this week added and for the
// auto learning feature its own spending tracker"; and after TOR @ GEN (2-2): "the close under team total lines shouldnt be high percentages
// unless it is backed by heavy info cause it can always be just 1 net goal" — "Has panel even got 1 player prop over goals? … always seeing
// in the results a missing under". The backup key (a call turned down for the key's sake goes once more with the other), the spend this
// week and learning mode's own, the prompt cache (the system prompt and an in-game briefing's steady sections kept — what Claude reads is
// the same; a request with nothing marked is byte for byte 1.45's), near lines held to their projection's own price with its measured
// bias, and the panel's own lines corrected by their own record. Plain Node, the real script through tests/_script.js.
const { load, check, done } = require('./_script');
const path = require('path'), cp = require('child_process');

const NAMES = ['callClaude', 'claudeJson', 'keyList', 'keyUse', 'keysPrint', 'keyPrint', 'keyStatusTxt', 'usageCost', 'usageSaved', 'addSpend', 'spendToday', 'spendWeek', 'weekStart', 'spentTxt',
  'learnSpendTxt', 'cacheSavedTxt', 'ccMark', 'ccStart', 'ccAfter', 'ccBriefPlan', 'briefParts', 'brief', 'nearLine', 'nearCheck', 'nearBias', 'nearMove', 'poisLine', 'genCalShift', 'genCalAdd', 'genLines',
  'genDir', 'genKind', 'updateLearn', 'getLearn', 'learnSave', 'learnInputs', 'learnInputsBack', 'learnReconcile', 'learnWalkStep', 'supportOf', 'trackPick', 'PICKS_SYSTEM', 'diag', 'settings', 'CC_WIN', 'cutTxt'];
const READ = { team_picks: [], player_props: [] };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const notes = S => Object.values(S.diag.items || {}).map(x => `${x.kind}: ${x.detail || ''}`);

(async () => {
  // ── 1. the backup key ──────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const A = 'sk-ant-api03-AAAAfirst', B = 'sk-ant-api03-BBBBbackup';
    const mk = (keys, plan) => { const st = { settings: { apiKey: keys[0] || '', apiKey2: keys[1] || '' } }, sent = [];
      const S = load(NAMES, st, { claude: (body, o) => { sent.push(o.headers['x-api-key']); const a = plan.shift(); return a === undefined ? READ : a; } }); return { S, st, sent }; };
    const body = { model: 'claude-sonnet-5-5', max_tokens: 10, system: 'x', messages: [{ role: 'user', content: 'y' }] };
    {
      const { S, st, sent } = mk([A, B], [{ __status: 401, __message: 'invalid x-api-key' }]);
      const j = await S.callClaude(body);
      check('a 401 on the first key: the same call goes once more with the backup key, and answers', sent.join() === [A, B].join() && !!j, sent.map(k => k.slice(-6)));
      const n = notes(S).find(x => /Switched API keys/.test(x)) || '';
      check('…noted which key and why — never a key', /the first key: Anthropic refused it \(401\) — the call went with the backup key/.test(n) && !/sk-ant/.test(JSON.stringify(S.diag)) && !/sk-ant/.test(JSON.stringify(st.keyOff || {})), n);
      sent.length = 0; await S.callClaude(body);
      check('…the next call goes with the backup key at once (the first rests 30 minutes)', sent.join() === B, sent.map(k => k.slice(-6)));
      check('…⚙ says which key the calls go with, and why — never a key', /backup/.test(S.keyStatusTxt()) && !/sk-ant/.test(S.keyStatusTxt()), S.keyStatusTxt());
      st.keyOff = Object.fromEntries(Object.entries(st.keyOff).map(([k, v]) => [k, { ...v, at: Date.now() - 31 * 60000 }])); sent.length = 0; await S.callClaude(body);
      check('…after its rest the first key is tried again first', sent.join() === A, sent.map(k => k.slice(-6)));
    }
    {
      const { S, sent } = mk([A, B], [{ __status: 400, __message: 'Your credit balance is too low to access the Anthropic API.' }]);
      await S.callClaude(body);
      check('the first key\'s credit ran out (a 400 that says so): the backup key takes the call', sent.join() === [A, B].join() && notes(S).some(x => /credit ran out/.test(x)), notes(S));
    }
    {
      const { S, sent } = mk([A, B], [{ __status: 429 }]);
      await S.callClaude(body); sent.length = 0; await S.callClaude(body);
      check('a 429 on the first key: that call goes with the backup, but the first isn\'t rested (the next call starts with it)', sent.join() === A, sent.map(k => k.slice(-6)));
    }
    {
      const { S, sent } = mk([A, B], [{ __status: 500 }]);
      let e = null; try { await S.callClaude(body); } catch (x) { e = x; }
      check('a 500 is no reason to change keys: thrown as before (claudeJson\'s own retries handle it)', e && e.status === 500 && sent.length === 1, sent.length);
    }
    {
      const { S, st, sent } = mk([A, B], [{ __status: 401 }, { __status: 401 }]);
      let e = null; try { await S.callClaude(body); } catch (x) { e = x; }
      check('both keys refused: the 401 is thrown as before (the review round stops on it), both rested', e && e.status === 401 && sent.length === 2 && Object.keys(st.keyOff || {}).length === 2, { sent: sent.length, off: Object.keys(st.keyOff || {}).length });
      check('…the refused keys\' fingerprint is both keys\' (keysPrint), never a key', S.keysPrint() === S.keyPrint(`${A}\n${B}`) && !/sk-ant/.test(S.keysPrint()), S.keysPrint());
    }
    {
      const { S, sent } = mk([A], [{ __status: 401 }]);
      let e = null; try { await S.callClaude(body); } catch (x) { e = x; }
      check('one key only: a 401 is thrown at once, one call, as in 1.45', e && e.status === 401 && sent.length === 1);
      check('…and its fingerprint is that key\'s own (a review paused by 1.45 for this key stays paused)', S.keysPrint() === S.keyPrint(A));
    }
    {
      const { S } = mk([A, A], []), { S: S2 } = mk(['', B], []);
      check('the same key in both fields is one key; a backup alone is the key', S.keyList().length === 1 && S2.keyList().join() === B && S2.keyUse() === B);
    }
  }

  // ── 2. spent this week, learning mode's own ────────────────────────────────────────────────────────────────────────────────────
  {
    const day = t => new Date(t).toLocaleDateString('en-CA'), mon = new Date(); mon.setHours(12, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
    const before = new Date(+mon - 3 * 864e5), st = { settings: {}, spend: { [day(before)]: 5, [day(mon)]: 0 }, spendBy: { [day(before)]: { learn: 2 } } };
    const S = load(NAMES, st);
    S.addSpend(0.5, 'learn'); S.addSpend(0.25);
    const wk = (mon.toDateString() === new Date().toDateString() ? 0 : 0) + 0.75;
    check('a tagged cost counts in the day\'s spend and in its tag\'s', Math.abs(S.spendToday() - 0.75) < 1e-9 && Math.abs(S.spendToday('learn') - 0.5) < 1e-9, { all: S.spendToday(), learn: S.spendToday('learn') });
    check('this week: since Monday 00:00 on your clock — last week\'s spend left out', Math.abs(S.spendWeek() - wk) < 1e-9 && Math.abs(S.spendWeek('learn') - 0.5) < 1e-9, { week: S.spendWeek(), learn: S.spendWeek('learn') });
    check('⚙ / 📈 words: "this week $0.75 (since Monday)", learning mode "$0.50 today · $0.50 this week"', /this week \$0\.75 \(since Monday\)/.test(S.spentTxt()) && /Learning mode spent \$0\.50 today · \$0\.50 this week/.test(S.learnSpendTxt()), [S.spentTxt(), S.learnSpendTxt()]);
    check('weekStart is a Monday at 00:00', S.weekStart().getDay() === 1 && S.weekStart().getHours() === 0);
  }

  // ── 3. what a call costs with the cache, and what the cache saved ─────────────────────────────────────────────────────────────────
  {
    const S = load(NAMES, { settings: {} });
    const u = { input_tokens: 2000, cache_read_input_tokens: 10000, cache_creation_input_tokens: 0, output_tokens: 1000 };
    check('Sonnet 5.5: input $2, a cache read $0.10, output $10 a million', Math.abs(S.usageCost(u, 'claude-sonnet-5-5') - (2000 * 2 + 10000 * 0.1 + 1000 * 10) / 1e6) < 1e-12, S.usageCost(u, 'claude-sonnet-5-5'));
    const w = { input_tokens: 2000, cache_creation_input_tokens: 10000, cache_creation: { ephemeral_1h_input_tokens: 10000 }, output_tokens: 0 };
    check('an hour\'s cache write at twice the input price; a 5-minute one at 1.25×', Math.abs(S.usageCost(w, 'claude-sonnet-5-5') - (4000 + 40000) / 1e6) < 1e-12 && Math.abs(S.usageCost({ ...w, cache_creation: undefined }, 'claude-sonnet-5-5') - (4000 + 25000) / 1e6) < 1e-12);
    check('saved: a read is (input − read) a token; an hour\'s write costs its input once more', Math.abs(S.usageSaved(u, 'claude-sonnet-5-5') - 10000 * 1.9 / 1e6) < 1e-12 && Math.abs(S.usageSaved(w, 'claude-sonnet-5-5') + 10000 * 2 / 1e6) < 1e-12);
    check('a call with no cache fields costs as in 1.45 (input and output)', Math.abs(S.usageCost({ input_tokens: 1000, output_tokens: 100 }, 'claude-opus-5-5') - (1000 * 4 + 100 * 20) / 1e6) < 1e-12);
  }

  // ── 4. the cache's markers: what is marked, when, and a request with none byte for byte 1.45's ──────────────────────────────────────
  {
    const st = { settings: { apiKey: 'sk-ant-k' } }, bodies = [], raw = [];
    let usage = { input_tokens: 100, output_tokens: 10 };
    const S = load(NAMES, st, { claude: (body, o) => { bodies.push(body); raw.push(o.data); return { __raw: { stop_reason: 'end_turn', usage, content: [{ type: 'text', text: '{}' }] } }; } });
    const schema = { type: 'object', properties: {}, additionalProperties: false };
    await S.claudeJson('SYSTEM PROMPT', 'the user', schema, 'hint', 100, null, { what: 'read' });
    check('the first call of its kind: nothing marked (no copy to read, none known to be coming)', !JSON.parse(raw[0]).system.length === false && typeof JSON.parse(raw[0]).system === 'string' && typeof JSON.parse(raw[0]).messages[0].content === 'string');
    let base = null; try { base = cp.execSync('git show origin/main:real-predictor.user.js', { cwd: path.join(__dirname, '..'), encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { base = null; }
    if (base && !/function ccMark/.test(base)) {
      const r0 = []; const B = load(['claudeJson'], { settings: { apiKey: 'sk-ant-k' } }, { src: base, claude: (b, o) => { r0.push(o.data); return {}; } });
      await B.claudeJson('SYSTEM PROMPT', 'the user', schema, 'hint', 100, null, { what: 'read' });
      check('…its request is byte for byte main\'s', r0[0] === raw[0], [r0[0]?.slice(0, 80), raw[0].slice(0, 80)]);
    } else check('(no 1.45 copy of main here — the unmarked request against it is checked where there is one)', true);
    await S.claudeJson('SYSTEM PROMPT', 'the user', schema, 'hint', 100, null, { what: 'read' });
    const b2 = JSON.parse(raw[1]);
    check('the same kind again within the hour: its system prompt goes as one block with an hour\'s cache marker, the text the same', Array.isArray(b2.system) && b2.system.length === 1 && b2.system[0].text === 'SYSTEM PROMPT' && b2.system[0].cache_control?.ttl === '1h' && bodies[1].system === 'SYSTEM PROMPT', b2.system);
    check('…the rest of the request as before (model, max_tokens, the user message, the format)', b2.model && b2.max_tokens === 100 && b2.messages[0].content === 'the user' && b2.output_config?.format?.type === 'json_schema');
    await S.claudeJson('ANOTHER PROMPT', 'the user', schema, 'hint', 100, null, { what: 'picks' });
    check('another step or prompt is its own kind: not marked on its first call', typeof JSON.parse(raw[2]).system === 'string');
    const k = Object.keys(st.cc.log).find(x => x.startsWith('read|'));
    st.cc.log[k] = st.cc.log[k].map(t => t - S.CC_WIN - 1000);
    await S.claudeJson('SYSTEM PROMPT', 'the user', schema, 'hint', 100, null, { what: 'read' });
    check('an hour after the last of its kind: plain again (nothing there to read)', typeof JSON.parse(raw[3]).system === 'string');
    // the user message's steady part
    await S.claudeJson('SYSTEM PROMPT', [{ text: 'steady part', cache: true }, { text: ' and the rest' }], schema, 'hint', 100, null, { what: 'read', ccKind: 'brief|nba' });
    const b5 = JSON.parse(raw[4]);
    check('a briefing in two parts: two text blocks, the steady one marked, the text the same once joined', Array.isArray(b5.messages[0].content) && b5.messages[0].content[0].cache_control?.ttl === '1h' && !b5.messages[0].content[1].cache_control && bodies[4].messages[0].content === 'steady part and the rest');
    // the off-switch: a kind whose last 8 marked calls wrote more than they read rests 6 hours
    const kd = 'read|test';
    for (let i = 0; i < 8; i++) S.ccAfter(kd, { input_tokens: 0, cache_creation_input_tokens: 5000, cache_creation: { ephemeral_1h_input_tokens: 5000 } }, 'claude-sonnet-5-5', true);
    S.ccStart(kd);
    check('a kind that hasn\'t paid over its last 8 marked calls is left plain for 6 hours (said once)', S.ccMark(kd) === false && notes(S).some(x => /didn't pay/.test(x)), notes(S).filter(x => /cache/i.test(x)));
    check('…what those writes cost beyond reading is in the "cache" tally as money spent ("cost $0.08 more")', /Prompt cache: cost \$0\.08 more today/.test(S.cacheSavedTxt()), S.cacheSavedTxt());
    usage = { input_tokens: 100, cache_read_input_tokens: 14000, output_tokens: 10 };
    const c0 = S.spendToday('cache');
    await S.claudeJson('SYSTEM PROMPT', 'the user', schema, 'hint', 100, null, { what: 'read' });
    check('what a read saved goes to the day\'s "cache" tally: 14,000 tokens read at $0.10 instead of $2 a million', Math.abs(S.spendToday('cache') - c0 - 14000 * 1.9 / 1e6) < 1e-9, S.spendToday('cache') - c0);
  }

  // ── 5. the in-game briefing's steady part (ccBriefPlan) ──────────────────────────────────────────────────────────────────────────
  {
    const { mkLive } = require('./_cc146');
    const st = { settings: { auto: true, liveAi: true, apiKey: 'sk-ant-k' } }, S = load(NAMES, st);
    const d1 = mkLive(2, 8, [40, 36], 0.4), b1 = S.brief(d1), p1 = S.ccBriefPlan(d1, b1, 'nba', 'nba:1', d1.game);
    const parts = S.briefParts(b1);
    check('the briefing\'s sections joined back are the briefing exactly', parts.map(p => p.text).join('') === b1);
    check('an NBA game mid-2nd quarter with the halftime look to come: most of the briefing is the same as before the game, and kept', p1 && p1.steady.length > 0.5 * b1.length && p1.steady.length + p1.rest.length === b1.length, p1 && { steady: p1.steady.length, all: b1.length });
    const ks = s => S.briefParts(s).map(p => p.k);
    check('…the game itself and what moved during it are in the second part (GAME, LIVE NOW first)', p1 && ks(p1.rest)[0] === '(start)' || (p1 && /^\n?# GAME/.test(p1.rest)), p1 && ks(p1.rest).slice(0, 4));
    check('…every section is sent once, none lost', p1 && [...S.briefParts(p1.steady), ...S.briefParts(p1.rest)].map(p => p.text).sort().join('') === parts.map(p => p.text).sort().join(''));
    const d2 = mkLive(2, 3, [52, 49], 0.6), b2 = S.brief(d2), p2 = S.ccBriefPlan(d2, b2, 'nba', 'nba:1', d2.game);
    check('five minutes later (a new score, a new box): the kept part is the same text, byte for byte — Anthropic\'s copy is read', p2 && p2.steady === p1.steady);
    const d3 = mkLive(3, 6, [70, 66], 0.75), b3 = S.brief(d3), p3 = S.ccBriefPlan(d3, b3, 'nba', 'nba:1', d3.game);
    check('past halfway, within the hour of the last: still kept (its copy is there to read)', p3 && p3.steady === p1.steady);
    st.ccGames['nba:1'].at = Date.now() - S.CC_WIN - 1000;
    const p4 = S.ccBriefPlan(d3, b3, 'nba', 'nba:1', d3.game);
    check('an hour later, no halftime look to come: the briefing goes whole as before (nothing to read, nothing likely to read it)', p4 === null);
    const st2 = { settings: { auto: false, liveAi: true } }, S2 = load(NAMES, st2);
    check('automatic readings off: no reading of the game is coming — the briefing goes whole', S2.ccBriefPlan(d1, b1, 'nba', 'nba:1', d1.game) === null);
    const st3 = { settings: { auto: true, liveAi: true } }, S3 = load(NAMES, st3);
    S3.ccBriefPlan(d1, b1, 'nba', 'nba:1', d1.game);
    const sec = Object.keys(st3.ccGames['nba:1'].sh)[0];
    st3.ccGames['nba:1'].sh[sec] = 'changed';
    const p5 = S3.ccBriefPlan(d2, b2, 'nba', 'nba:1', d2.game);
    check('a steady section that changed since the last reading of the game moves to the second part — and stays there for the game', p5 && !p5.steady.includes(S3.briefParts(b2).find(p => p.k === sec).text) && st3.ccGames['nba:1'].out.includes(sec), sec);
    check('tennis, UFC and golf: never split', S.ccBriefPlan(d1, b1, 'tennis', 'tennis:1', d1.game) === null && S.ccBriefPlan(d1, b1, 'golf', 'golf:1', d1.game) === null);
  }

  // ── 6. near lines (TOR @ GEN) ─────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const st = { settings: { minConf: 60 } }, S = load(NAMES, st);
    const names = { a: ['TOR'], h: ['GEN'] }, pred = { projected_points: { away: 1.5, home: 1.3 }, team_picks: [], player_props: [] };
    const game = { id: 1, sport: 'soccer', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true };
    const rec = { sport: 'soccer', pred, frac: 1, fracRaw: 1, names, live: null };
    const support = (t, p, a) => S.supportOf(t, p, a, rec, game, null);
    const gen = { market: 'GEN Team Total', pick: 'Under 1.5', team: 'GEN', counts: 'score', projection: 1.3, confidence: 72, reason: 'r', against: 'a' };
    const far = { market: 'Total Goals', pick: 'Under 4.5', team: 'game', counts: 'score', projection: 2.8, confidence: 86, reason: 'r', against: 'a' };
    const near2 = { market: 'TOR Team Total', pick: 'Over 0.5', team: 'TOR', counts: 'score', projection: 1.2, confidence: 69, reason: 'r', against: 'a' };
    const msg = { player: 'Messias', team: 'GEN', market: 'Goals', line: '0.5', pick: 'under', projection: 0.25, confidence: 90 };
    const pts = { player: 'X', team: 'TOR', market: 'Points', line: '0.5', pick: 'under', projection: 0.3, confidence: 99 };
    pred.team_picks = [gen, far, near2]; pred.player_props = [msg];
    const s0 = support(gen, false, false);
    check('GEN Team Total Under 1.5 on a projected 1.3 is a near line (one goal decides it)', !!S.nearLine(gen, false, false, 'soccer', pred, names, null) && !S.nearLine(far, false, false, 'soccer', pred, names, null), S.nearLine(gen, false, false, 'soccer', pred, names, null));
    S.nearCheck(pred, 'soccer', support, S.getLearn('soccer'), { names });
    check('…Claude\'s 72% comes down to what the projection supports (priceCheck leaves a score pick 15 points of room)', gen.confidence === Math.round(s0) && gen.cut?.why === 'near' && gen.cut.from === 72, { conf: gen.confidence, sup: s0, cut: gen.cut });
    check('…the card says why, in words (no odds)', /less than one from its own projection/.test(S.cutTxt(gen)) && /held to the \d+% the projection supports/.test(S.cutTxt(gen)), S.cutTxt(gen));
    check('a far line (Under 4.5 on 2.8) is left to the price check', far.confidence === 86 && !far.cut);
    check('a line exactly one from its projection (Under 3.5 on 2.5: a goal and a half of room) is not near', !S.nearLine({ ...far, pick: 'Under 3.5', projection: 2.5 }, false, false, 'soccer', pred, names, null));
    check('a near line at or under its projection\'s price is left as it is (never raised)', near2.confidence === 69 && !near2.cut && support(near2, false, false) > 69 && !!S.nearLine(near2, false, false, 'soccer', pred, names, null), { conf: near2.confidence, sup: support(near2, false, false) });
    check('a player\'s Under 0.5 goals on a projected 0.25 is a near line too (one goal beats it), held to its Poisson price', msg.cut?.why === 'near' && msg.confidence === Math.round(100 * Math.exp(-0.25)), { conf: msg.confidence });
    check('a combined count or a part-of-game score line: never a near line by mistake', !S.nearLine({ ...msg, market: 'Shots + Shots on Target' }, true, false, 'soccer', pred, names, null) && !S.nearLine({ market: 'TOR Handicap', pick: 'TOR +0.5', counts: 'score', projection: 0.2 }, false, false, 'soccer', pred, names, null));
    check('basketball\'s points are not counted one at a time for a side\'s total: no near line there', !S.nearLine({ market: 'BOS Team Total', pick: 'Under 110.5', team: 'BOS', counts: 'score', projection: 110 }, false, false, 'nba', pred, { a: ['BOS'], h: ['NYK'] }, null) && S.nearLine(pts, true, false, 'nba', pred, names, null) === null);
    // the measured bias: the learner's player projections of goals have run 0.1 low on 200 graded — the Under loses about a tenth of its rest
    const L = S.getLearn('soccer'); L.projErr = { pre: { GOAL: { n: 200, sum: -20, abs: 40, rn: 0, in: 0, below: 0, above: 0 } } }; S.learnSave('soccer', L); // (Real's soccer column for goals is "goal")
    const m2 = { ...msg, confidence: 90, cut: undefined }, nl = S.nearLine(m2, true, false, 'soccer', pred, names, null), bias = S.nearBias(S.getLearn('soccer'), nl);
    check('the learner\'s measured bias of that number (projected − Real\'s final, shrunk by 30): goals −0.1 on 200 → −0.087', bias && Math.abs(bias.b - (-0.1 * 200 / 230)) < 1e-9 && bias.n === 200, bias);
    const p2 = { ...pred, player_props: [m2], team_picks: [] };
    S.nearCheck(p2, 'soccer', support, S.getLearn('soccer'), { names });
    const want = Math.round(100 * Math.exp(-(0.25 + 0.1 * 200 / 230)));
    check('…a near Under on a number that runs low is priced as if the projection were that much higher: 78% → ' + want + '%', m2.confidence === want && m2.cut.b === -0.09 && m2.cut.bn === 200 && /run below Real's final box/.test(S.cutTxt(m2)), { conf: m2.confidence, cut: m2.cut, txt: S.cutTxt(m2) });
    const ov = { ...msg, pick: 'over', line: '0.5', projection: 0.9, confidence: 55, cut: undefined }, p3 = { ...pred, player_props: [ov], team_picks: [] };
    S.nearCheck(p3, 'soccer', support, S.getLearn('soccer'), { names });
    check('…an Over on that number isn\'t raised by it (the bias only ever lowers)', ov.confidence === 55 && !ov.cut, ov);
    const few = S.getLearn('soccer'); few.projErr.pre.GOAL.n = 20; S.learnSave('soccer', few);
    check('under 30 graded, no measured bias (the projection\'s own price only)', S.nearBias(S.getLearn('soccer'), nl) === null);
    check('poisLine: Under 1.5 on 1.3 = e^−1.3 × 2.3; Over 0.5 = 1 − e^−m; with 1 in, Under 1.5 needs no more', Math.abs(S.poisLine(1.3, 0, 1.5, false) - Math.exp(-1.3) * 2.3) < 1e-12 && Math.abs(S.poisLine(0.4, 0, 0.5, true) - (1 - Math.exp(-0.4))) < 1e-12 && Math.abs(S.poisLine(0.5, 1, 1.5, false) - Math.exp(-0.5)) < 1e-12);
    check('PICKS_SYSTEM tells the picks step the same rule', /- NEAR LINES: a line less than one from its own projection/.test(S.PICKS_SYSTEM) && /never above what its projection supports/.test(S.PICKS_SYSTEM));
  }

  // ── 7. the panel's own lines corrected by their own record ───────────────────────────────────────────────────────────────────────
  {
    const st = { settings: { minConf: 60 } }, S = load(NAMES, st);
    const L = S.getLearn('soccer');
    L.gen = { pre: { w: 0, l: 0, bands: {} }, cal: { pre: { 'prop:goals|under': { '85-89': { n: 40, won: 28, sum: 40 * 87 } } } } };
    const sh = S.genCalShift(L, 'pre', 'prop:goals', 'under', 87);
    check('a band of 40 own "Goals Under" lines said 87% and came in 70%: the next one there comes down by (70 − 87) × 40/60 ≈ 11', Math.abs(sh.d - (70 - 87) * (40 / 60)) < 1e-9 && sh.hit === 70 && sh.n === 40, sh);
    check('…never more than 12, never up (a band that came in above what it said lifts nothing)', S.genCalShift({ gen: { cal: { pre: { k: { '85-89': { n: 400, won: 100, sum: 400 * 87 } } } } } }, 'pre', 'k', 'x', 87).d === -12 && S.genCalShift({ gen: { cal: { pre: { k: { '85-89': { n: 40, won: 40, sum: 40 * 87 } } } } } }, 'pre', 'k', 'x', 87).d === 0);
    check('…under 15 in the band: the kind alone, then every own line of that kind of reading (kept since 1.28), else nothing', S.genCalShift({ gen: { pre: { bands: { '70-74': { n: 30, won: 15, sum: 30 * 72 } } }, cal: { pre: { 'prop:goals|under': { '70-74': { n: 5, won: 0, sum: 360 } } } } } }, 'pre', 'prop:goals', 'under', 72).n === 30 && S.genCalShift({ gen: {} }, 'pre', 'x', 'y', 72).d === 0);
    // through genLines: a soccer reading, players projected for goals — the "Under 0.5" lines (no Overs: a projection under 0.69 is an Under at any half-point line, by arithmetic)
    S.learnSave('soccer', L);
    const pred = { projected_points: { away: 1.4, home: 1.2 }, team_picks: [], player_props: [], team_stats: [],
      player_projections: [{ player: 'A One', team: 'TOR', stats: [{ stat: 'G', value: 0.62, low: 0, high: 2 }, { stat: 'SOT', value: 1.6, low: 0, high: 4 }] }] };
    const names = { a: ['TOR'], h: ['GEN'] }, game = { id: 1, sport: 'soccer', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true };
    const rec = { sport: 'soccer', pred, frac: 1, fracRaw: 1, names, live: null };
    const g = S.genLines(pred, { sport: 'soccer', names, T: 60, support: (t, p, a) => S.supportOf(t, p, a, rec, game, null), track: (t, p) => S.trackPick(t, p, rec, game, null) });
    check('genLines: the lines are still made from the projections (no line under an even chance)', g && [...g.team, ...g.props].every(t => Math.max(+t.confidence, +t.alt_confidence || 0) >= 50), g && g.props.map(t => `${t.market} ${t.pick} ${t.line} ${t.confidence}`));
    const sot = g && g.props.find(t => /shots on target/i.test(t.market));
    check('a line with no record of its kind, and none pooled, is as before', sot && !sot.own_cal, sot);
    if (sot) {
      const kind = S.genKind(sot, true), dir = S.genDir(sot, true, false), L5 = S.getLearn('soccer'), band = sot.confidence >= 90 ? '90+' : `${50 + 5 * Math.floor((sot.confidence - 50) / 5)}-${54 + 5 * Math.floor((sot.confidence - 50) / 5)}`;
      L5.gen = { pre: { w: 0, l: 0, bands: {} }, cal: { pre: { [`${kind}|${dir}`]: { [band]: { n: 30, won: 9, sum: 30 * sot.confidence } } } } }; S.learnSave('soccer', L5);
      const g2 = S.genLines(pred, { sport: 'soccer', names, T: 60, support: (t, p, a) => S.supportOf(t, p, a, rec, game, null), track: (t, p) => S.trackPick(t, p, rec, game, null) });
      const s2 = g2 && g2.props.find(t => /shots on target/i.test(t.market));
      check(`…with 30 of its kind and way at ${band}% coming in 30%: that line comes down 12 (the most), says so in its fold, and the row stays for its safer line`, s2 && s2.confidence === sot.confidence - 12 && s2.own_cal?.m?.from === sot.confidence && /the panel's own lines read at .* have come in 30% \(30 graded\)/.test(s2.against) && s2.alt_confidence === sot.alt_confidence, s2 && { c: s2.confidence, was: sot.confidence, against: s2.against, alt: s2.alt_confidence });
    }
    // the record: gradeGen's rows carry which way each went, and updateLearn files them by kind and way
    const L2 = S.getLearn('nhl');
    S.genCalAdd((L2.gen ||= {}), 'pre', { kind: 'prop:goals', d: 'under', c: 88, done: 'lost' });
    S.genCalAdd(L2.gen, 'pre', { kind: 'prop:goals', d: 'under', c: 86, done: 'won' });
    check('genCalAdd: by kind and way and by kind alone, in its 5-point band', L2.gen.cal.pre['prop:goals|under']['85-89'].n === 2 && L2.gen.cal.pre['prop:goals|under']['85-89'].won === 1 && L2.gen.cal.pre['prop:goals']['85-89'].sum === 174);
    check('genDir: an Under prop, an Over team total, a spread', S.genDir({ pick: 'under', line: '0.5' }, true, false) === 'under' && S.genDir({ pick: 'Over 5.5' }, false, false) === 'over' && S.genDir({ pick: 'TOR -1.5' }, false, false) === 'side');
    const I = S.learnInputs({ gen: { live: false, rows: [{ k: 'p', kind: 'prop:goals', c: 88, shown: 1, done: 'lost', d: 'under' }, { k: 'p', kind: 'prop:sot', c: 70, shown: 0, done: 'won' }] } }, 'pre');
    const back = S.learnInputsBack(I).gen.rows;
    check('the review keeps the way with each row for the daily walk; a row from before 1.46 has none', back[0].d === 'under' && back[1].d === undefined && I.gn.rows[0].length === 6 && I.gn.rows[1].length === 5, I.gn.rows);
    // the seed, once: reviews made before 1.46 (rows of five) into the record by kind
    const st3 = { settings: {} }, S3 = load(NAMES, st3);
    const L3 = S3.getLearn('mlb'); L3.games = 3; L3.counted = { x: Date.now() }; S3.learnSave('mlb', L3); // (a review the learner counted — one it never did is filed when the walk puts it back, never seeded: v146_review_unit)
    S3.learnReconcile('mlb', [{ k: 'pred:mlb:1', at: 1, kd: 'pre', ck: 'x', learn: true, gn0: { lv: 'pre', rows: [['p', 'prop:hits', 62, 1, 'won'], ['p', 'prop:hits', 63, 1, 'lost'], ['p', 'prop:hits', 64, 0, 'push']] } }]);
    const L4 = S3.getLearn('mlb');
    check('the seed: graded own lines from reviews before 1.46 go in by kind (no way kept), once', L4.gen.calSeeded === 1 && L4.gen.cal.pre['prop:hits']['60-64'].n === 2 && !L4.gen.cal.pre['prop:hits|under'], L4.gen.cal);
    S3.learnReconcile('mlb', [{ k: 'pred:mlb:1', at: 1, kd: 'pre', ck: 'x', learn: true, gn0: { lv: 'pre', rows: [['p', 'prop:hits', 62, 1, 'won']] } }]);
    check('…never twice', S3.getLearn('mlb').gen.cal.pre['prop:hits']['60-64'].n === 2);
  }

  done();
})();
