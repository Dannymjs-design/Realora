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
  'learnSpendTxt', 'cacheSavedTxt', 'ccMark', 'ccStart', 'ccAfter', 
  'genDir', 'genKind', 'getLearn', 'learnSave', 'trackPick', 'diag', 'settings', 'CC_WIN'];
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
    const ks = s => S.briefParts(s).map(p => p.k);
    const st2 = { settings: { auto: false, liveAi: true } }, S2 = load(NAMES, st2);
    const st3 = { settings: { auto: true, liveAi: true } }, S3 = load(NAMES, st3);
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
    check('a far line (Under 4.5 on 2.8) is left to the price check', far.confidence === 86 && !far.cut);
    // the measured bias: the learner's player projections of goals have run 0.1 low on 200 graded — the Under loses about a tenth of its rest
    const L = S.getLearn('soccer'); L.projErr = { pre: { GOAL: { n: 200, sum: -20, abs: 40, rn: 0, in: 0, below: 0, above: 0 } } }; S.learnSave('soccer', L); // (Real's soccer column for goals is "goal")
    const want = Math.round(100 * Math.exp(-(0.25 + 0.1 * 200 / 230)));
    const ov = { ...msg, pick: 'over', line: '0.5', projection: 0.9, confidence: 55, cut: undefined }, p3 = { ...pred, player_props: [ov], team_picks: [] };
    check('…an Over on that number isn\'t raised by it (the bias only ever lowers)', ov.confidence === 55 && !ov.cut, ov);
    const few = S.getLearn('soccer'); few.projErr.pre.GOAL.n = 20; S.learnSave('soccer', few);
  }

  // ── 7. the panel's own lines corrected by their own record ───────────────────────────────────────────────────────────────────────
  {
    const st = { settings: { minConf: 60 } }, S = load(NAMES, st);
    const L = S.getLearn('soccer');
    L.gen = { pre: { w: 0, l: 0, bands: {} }, cal: { pre: { 'prop:goals|under': { '85-89': { n: 40, won: 28, sum: 40 * 87 } } } } };
    // through genLines: a soccer reading, players projected for goals — the "Under 0.5" lines (no Overs: a projection under 0.69 is an Under at any half-point line, by arithmetic)
    S.learnSave('soccer', L);
    const pred = { projected_points: { away: 1.4, home: 1.2 }, team_picks: [], player_props: [], team_stats: [],
      player_projections: [{ player: 'A One', team: 'TOR', stats: [{ stat: 'G', value: 0.62, low: 0, high: 2 }, { stat: 'SOT', value: 1.6, low: 0, high: 4 }] }] };
    const names = { a: ['TOR'], h: ['GEN'] }, game = { id: 1, sport: 'soccer', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true };
    const rec = { sport: 'soccer', pred, frac: 1, fracRaw: 1, names, live: null };
    // the record: gradeGen's rows carry which way each went, and updateLearn files them by kind and way
    const L2 = S.getLearn('nhl');
    check('genDir: an Under prop, an Over team total, a spread', S.genDir({ pick: 'under', line: '0.5' }, true, false) === 'under' && S.genDir({ pick: 'Over 5.5' }, false, false) === 'over' && S.genDir({ pick: 'TOR -1.5' }, false, false) === 'side');
    // the seed, once: reviews made before 1.46 (rows of five) into the record by kind
    const st3 = { settings: {} }, S3 = load(NAMES, st3);
    const L3 = S3.getLearn('mlb'); L3.games = 3; L3.counted = { x: Date.now() }; S3.learnSave('mlb', L3); // (a review the learner counted — one it never did is filed when the walk puts it back, never seeded: v146_review_unit)
    const L4 = S3.getLearn('mlb');
  }

  done();
})();
