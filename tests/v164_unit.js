// 1.64 — the cost saver (the user, Dec 14 2026: "i just noticed how expensive this panel is . can we find a way to make it alot more
// cheaper? im spending through $60 a week on reading multiple games"; asked, he took every saving offered — "Background games standard",
// "Check without the briefing", "Picks step on Haiku", "Deep thinks one level less" —, "Halftime look only" in play, learning mode kept at
// 3 a day, and "As cheap as possible"). ⚙ `saver`, on by default:
//   §1 the setting: on by default, its checkbox in ⚙
//   §2 readPlan: the games read in the background are standard; a game you open is still deep; a deep reading counted at less
//   §3 a deep reading: the reading at effort high (not xhigh); the picks step to Haiku — and to the reading's model when Haiku fails
//   §4 the check step without the briefing — and an answer that drops rows never shortens the reading
//   §5 in play: the halftime look the only automatic update
//   §6 where the money went: spend by kind, in ⚙ and 🔧
//   §7 reviews through Anthropic's batch at half price — sent, waited for without reading Real, fetched; every way it can't be had: straight away
//   §8 the learner keeps readings with and without the saver apart (📈)
//   node tests/v164_unit.js   (FILE=path to run the checks against another build)
'use strict';
process.env.TZ = 'UTC';
const { load, check, done } = require('./_script');
const { S56 } = require('./_models'); // (v12sav: ⚙'s "claude-sonnet-5-5" stands for the kind — its calls go to its newest version)
const fs = require('fs'), path = require('path');
const FILE = process.env.FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clone = x => JSON.parse(JSON.stringify(x));
const NOW = Date.now(), HR = 3600000;
const today = () => new Date().toLocaleDateString('en-CA');
const tryV = f => { try { return f(); } catch (e) { return 'threw: ' + String(e && e.message || e).slice(0, 200); } };
const L0 = (names, store = {}, o = {}) => { try { return load(names, store, { file: FILE, ...o }); } catch (e) { return { err: String(e).slice(0, 300) }; } };

const TM = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
const NAMES = { a: ['IND', 'Pacers', 'Indiana Pacers'], h: ['CLE', 'Cavaliers', 'Cleveland Cavaliers'] };
const preGame = (id, mins = 180) => ({ id, sport: 'nba', season: 2027, status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: TM[1], homeTeam: TM[2], dateTime: new Date(Date.now() + mins * 60000).toISOString(), period: 0, awayTeamScore: 0, homeTeamScore: 0, isClosed: false });
const READ = { summary: 's', winner: { team: 'Cleveland Cavaliers', win_probability: 69, projected_score: 'IND 104 - CLE 112' }, projected_points: { away: 104, home: 112 },
  team_picks: [{ market: 'Spread', pick: 'CLE -4.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'GAME SCRIPT: x', risk_clear: 70 }], player_props: [],
  player_projections: [{ player: 'Donovan Mitchell', team: 'CLE', stats: [{ stat: 'PTS', projection: 27, low: 20, high: 34 }] }, { player: 'Tyrese Haliburton', team: 'IND', stats: [{ stat: 'AST', projection: 10, low: 6, high: 14 }] }],
  key_factors: ['k'], risks: ['r'], poll_picks: [], period_points: [{ period: 'Q1', away: 26, home: 28 }, { period: 'Q2', away: 26, home: 28 }, { period: 'Q3', away: 26, home: 28 }, { period: 'Q4', away: 26, home: 28 }], team_stats: [], market_reads: [] };
const OFF = () => { const r = clone(READ); r.period_points[3] = { period: 'Q4', away: 16, home: 18 }; return r; }; // (its quarters add up to 94-102 under a 104-112 projection: the check step runs)
const PICKS = { team_picks: READ.team_picks, player_props: [] };

/** a stream as Anthropic sends it (the deep calls are streamed) */
function sse(obj, model = 'claude-sonnet-5-5') {
  const text = typeof obj === 'string' ? obj : JSON.stringify(obj), ev = (type, data) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
  return ev('message_start', { message: { id: 'msg_1', type: 'message', role: 'assistant', model, content: [], stop_reason: null, usage: { input_tokens: 20000, output_tokens: 1 } } })
    + ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }) + ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text } })
    + ev('content_block_stop', { index: 0 }) + ev('message_delta', { delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 9000 } }) + ev('message_stop', {});
}
/** a tab with a stand-in Claude: o.claude(kind, body) → the answer object ('read' | 'check' | 'picks'), streamed when asked for */
function tab(o = {}) {
  const st = { settings: { minConf: 60, learn: false, apiKey: 'sk-ant-test-111', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', ...(o.settings || {}) }, ...(o.store || {}) };
  const calls = [];
  const S = L0(['askClaude', 'readPlan', 'settings', 'settingsHtml', 'diag', 'saverOn', 'deepCost', 'deepEffort', 'picksModelFor', 'DEEP_COST', 'addSpend', 'spendTag', 'spendKindTxt', 'diagReport', 'updateLearn', 'getLearn', 'bySaverLine', 'recordHtml', 'SAVER_DEEP'], st, {
    saver: o.saverDefault, setTimeout: (fn, ms) => (ms <= 50 ? setTimeout(fn, 1) : 0),
    claude: (body, req) => {
      const kind = String(body.system).startsWith('You are a sharp') ? (/# YOUR READING \(to check\)/.test(body.messages[0].content) ? 'check' : 'read') : 'picks';
      calls.push({ kind, body: JSON.parse(req.data) });
      const ans = o.claude ? o.claude(kind, body, calls) : kind === 'picks' ? PICKS : READ;
      return body.stream && ans && typeof ans === 'object' && !['__status', '__raw', '__networkError', '__sse'].some(k => k in ans) ? { __sse: sse(ans, body.model) } : ans; // (an __sse answer goes as it is)
    } });
  return { S, st, calls };
}
const deepPlan = () => ({ deep: true, game: preGame(1), names: NAMES });
const kinds = S => Object.values(S.diag.items).map(x => x.kind);
const P = [];

// ============ §1 the setting ============
{
  const A = tab({ saverDefault: true });
  check('§1 the cost saver is on by default (a settings record without `saver`)', !A.S.err && A.S.saverOn() === true && !('saver' in A.st.settings), A.S.err || A.S.saverOn());
  check('…its checkbox in ⚙, checked, in the user\'s terms (the picks on Haiku, the halftime look, reviews at half price)', /data-set="saver" checked/.test(A.S.settingsHtml()) && /Haiku/.test(A.S.settingsHtml()) && /half/.test(A.S.settingsHtml()), (A.S.settingsHtml().match(/[^>]*data-set="saver"[^<]*<?[^<]{0,300}/) || [''])[0].slice(0, 300));
  const B = tab({ settings: { saver: false } });
  check('…off: off, and its box not checked', B.S.saverOn() === false && !/data-set="saver" checked/.test(B.S.settingsHtml()));
}

// ============ §2 readPlan ============
{
  const A = tab({ saverDefault: true }), S = A.S;
  const bg = S.readPlan(preGame(1, 180), { bg: true }), fg = S.readPlan(preGame(1, 180), {});
  check('§2 a game read in the background (starting together, a games list) 3 h before the start: standard ("saver") — 1.63.16 read it deep', bg.deep === false && bg.why === 'saver', bg);
  check('…a game you open, 3 h before: still deep ("far")', fg.deep === true && fg.why === 'far', fg);
  const B = tab({ settings: { saver: false } });
  check('…the saver off: the background game deep, as before', B.S.readPlan(preGame(1, 180), { bg: true }).deep === true);
  check('…a deep Sonnet reading counted at $0.66 with the saver (55% of $1.20), $1.20 without', Math.abs(S.deepCost('claude-sonnet-5-5') - 0.66) < 1e-9 && B.S.deepCost('claude-sonnet-5-5') === 1.2, [S.deepCost('claude-sonnet-5-5'), B.S.deepCost('claude-sonnet-5-5')]);
  A.st.spend = { [today()]: 49.3 }; B.st.spend = { [today()]: 49.3 };
  check('…so the budget gate: $49.30 spent of $50 — a deep reading still fits with the saver ($0.66), not without ($1.20)', S.readPlan(preGame(1, 180), {}).deep === true && B.S.readPlan(preGame(1, 180), {}).why === 'budget');
  check('…the background reader asks readPlan as a background read — but a game you left stays yours (src "left"); the games list\'s reading ahead too',
    /readPlan\(game, \{ kind: 'pre', share: bgShare\(src\), hold: BG_HOLD\(\), bg: src !== 'left' \}\)/.test(SRC) && /readPlan\(game, \{ kind: 'pre', share: bgShare\('pick'\), hold: `\$\{TAB_ID\}:pf`, bg: true \}\)/.test(SRC));
}

// ============ §3 a deep reading: effort, the picks on Haiku ============
P.push((async () => {
  { const A = tab({ saverDefault: true });
    const r = await A.S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, deepPlan());
    const rd = A.calls.find(c => c.kind === 'read'), pk = A.calls.find(c => c.kind === 'picks');
    check('§3 a deep reading with the saver: the reading on Sonnet at effort high (1.63.16: xhigh)', rd && rd.body.model === S56 && rd.body.output_config.effort === 'high', rd && rd.body.output_config);
    check('…its picks step on Haiku 5.5, effort high — one picks call', pk && pk.body.model === 'claude-haiku-5-5' && pk.body.output_config.effort === 'high' && A.calls.filter(c => c.kind === 'picks').length === 1, pk && { model: pk.body.model, oc: pk.body.output_config });
    check('…the saved reading says which model made its picks (pmodel) and carries them', r.pred && r.pred.pmodel === 'claude-haiku-5-5' && r.pred.team_picks.length === 1 && !r.pred.picksError, r.pred && { pmodel: r.pred.pmodel, n: r.pred.team_picks.length }); }
  { const B = tab({ settings: { saver: false } });
    const r = await B.S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, deepPlan());
    const rd = B.calls.find(c => c.kind === 'read'), pk = B.calls.find(c => c.kind === 'picks');
    check('…the saver off: the reading at xhigh, the picks on Sonnet — no pmodel', rd.body.output_config.effort === 'xhigh' && pk.body.model === S56 && !r.pred.pmodel); }
  { const A = tab({ saverDefault: true, claude: (k, b) => (k === 'picks' && b.model === 'claude-haiku-5-5' ? { __status: 400, __message: 'invalid request' } : k === 'picks' ? PICKS : READ) });
    const r = await A.S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, deepPlan());
    const pk = A.calls.filter(c => c.kind === 'picks').map(c => c.body.model);
    check('…Haiku turned the picks down (a 400): asked once more on the reading\'s own model — the reading keeps its picks', pk.join() === `claude-haiku-5-5,${S56}` && r.pred.team_picks.length === 1 && !r.pred.picksError && !r.pred.pmodel, { pk, err: r.pred.picksError });
    check('…and 🔧 says so ("The picks step went to the reading\'s own model")', kinds(A.S).includes('The picks step went to the reading\'s own model'), kinds(A.S)); }
  { const A = tab({ saverDefault: true, claude: (k, b) => (k === 'picks' && b.model === 'claude-haiku-5-5' ? { __sse: sse('Sorry — no picks here.', b.model) } : k === 'picks' ? PICKS : READ) });
    const r = await A.S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, deepPlan());
    const pk = A.calls.filter(c => c.kind === 'picks').map(c => c.body.model);
    check('…Haiku answered with words, not picks: the same — the reading\'s model makes them', pk[0] === 'claude-haiku-5-5' && pk[pk.length - 1] === S56 && r.pred.team_picks.length === 1 && !r.pred.picksError, { pk, err: r.pred.picksError }); }
  { const A = tab({ saverDefault: true, claude: (k, b) => (k === 'picks' && b.model === 'claude-haiku-5-5' ? { note: 'nothing to pick' } : k === 'picks' ? PICKS : READ) });
    const r = await A.S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, deepPlan());
    const pk = A.calls.filter(c => c.kind === 'picks').map(c => c.body.model);
    check('…Haiku answered an object with no team_picks / player_props: the same', pk[0] === 'claude-haiku-5-5' && pk[pk.length - 1] === S56 && r.pred.team_picks.length === 1, { pk }); }
  { const A = tab({ saverDefault: true, settings: { model: 'claude-haiku-5-5' } });
    await A.S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, deepPlan());
    check('…your model is Haiku already: every step on Haiku, one picks call', A.calls.every(c => c.body.model === 'claude-haiku-5-5') && A.calls.filter(c => c.kind === 'picks').length === 1); }

  // ============ §4 the check step without the briefing ============
  { const A = tab({ saverDefault: true, claude: (k) => (k === 'read' ? OFF() : k === 'check' ? { ...READ, player_projections: READ.player_projections.slice(0, 1) } : PICKS) });
    const r = await A.S.askClaude('THE-LONG-BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, deepPlan());
    const ck = A.calls.find(c => c.kind === 'check'), u = ck && (typeof ck.body.messages[0].content === 'string' ? ck.body.messages[0].content : ck.body.messages[0].content.map(x => x.text).join(''));
    check('§4 the check step with the saver: its reading and what doesn\'t add up, without the briefing again (1.63.16 sent the whole briefing)', !!u && !/THE-LONG-BRIEFING/.test(u) && /NOT SENT AGAIN/.test(u) && /# YOUR READING \(to check\)/.test(u), u && u.slice(0, 200));
    check('…the check fixed the quarters, and an answer with fewer player rows never shortens the reading (2 kept)', r.pred.period_points[3].away === 26 && r.pred.player_projections.length === 2, { q4: r.pred.period_points[3], n: r.pred.player_projections.length }); }
  { const B = tab({ settings: { saver: false }, claude: (k) => (k === 'read' ? OFF() : k === 'check' ? { ...READ, player_projections: READ.player_projections.slice(0, 1) } : PICKS) });
    await B.S.askClaude('THE-LONG-BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, deepPlan());
    const ck = B.calls.find(c => c.kind === 'check'), u = ck && (typeof ck.body.messages[0].content === 'string' ? ck.body.messages[0].content : ck.body.messages[0].content.map(x => x.text).join(''));
    check('…the saver off: the check is sent the whole briefing, as before', !!u && /THE-LONG-BRIEFING/.test(u)); }
})());

// ============ §5 in play: the halftime look only ============
{
  check('§5 in play, with the saver, Claude reads by itself only for the halftime look: the drift / score updates allow 0 more (2 without)', /extra < \(saverOn\(\) \? 0 : 2\)/.test(SRC));
  check('…⚙ says so beside "Claude updates in-game readings by itself"', /with the cost saver: the halftime look only/.test(SRC));
}

// ============ §6 where the money went ============
{
  const A = tab({ saverDefault: true }), S = A.S;
  S.addSpend(1.5, null, 'pre'); S.addSpend(0.4, 'learn', 'learn'); S.addSpend(2.25, null, 'bg'); S.addSpend(0.2, null, 'review'); S.spendTag('batch', 0.2);
  const t = S.spendKindTxt();
  check('§6 spend counted by kind — this week\'s, dearest first, and what the batch saved', /^This week \$4\.35 — games starting together \$2\.25 · games you opened, before the start \$1\.50 · learning mode \$0\.40 · reviews of finished games \$0\.20 · the batch saved \$0\.20$/.test(t), t);
  check('…a learning-mode reading still counts under "learn" (the daily learning budget) as well as its kind', A.st.spendBy[today()].learn === 0.4 && A.st.spendBy[today()]['k:learn'] === 0.4, A.st.spendBy[today()]);
  check('…⚙ shows it (data-spkind) and 🔧 carries it ("Where the money went (1.64)") — dollars by kind only', /data-spkind>This week \$4\.35/.test(S.settingsHtml()) && /Where the money went \(1\.64\): This week \$4\.35/.test(S.diagReport()) && !/sk-ant/.test(S.diagReport()));
  const B = tab({ saverDefault: true });
  check('…nothing counted yet: nothing said', B.S.spendKindTxt() === '' && !/Where the money went/.test(B.S.diagReport()));
  check('…every Claude call says its kind: readings (pre / live / news / bg / list / learn), the review, the second opinion', /SPK_AUTO = \{ together: 'bg', pick: 'list', learn: 'learn', left: 'pre' \}/.test(SRC) && /addSpend\(usageCost\(u, model\), tag, 'review'\)/.test(SRC) && /what: 'second', effort: deepEffort\(\), tag: 'second', kind: 'second'/.test(SRC));
}

// ============ §7 reviews through the batch ============
const FIN = { id: 41, sport: 'nba', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', awayTeamScore: 104, homeTeamScore: 112, awayTeamId: 1, homeTeamId: 2, awayTeam: TM[1], homeTeam: TM[2], gameEndDateTime: new Date(NOW - 3 * HR).toISOString() };
const STATS = { playerBoxScores: [], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 26, homeTeamScore: 28 }, { label: '2nd', awayTeamScore: 26, homeTeamScore: 28 }, { label: '3rd', awayTeamScore: 26, homeTeamScore: 28 }, { label: '4th', awayTeamScore: 26, homeTeamScore: 28 }], teamBoxScores: [] } };
const GRADE = { picks: [{ ref: 'T1', type: 'team', market: 'Spread', pick: 'CLE -4.5', confidence: 66, result: 'win', actual: 'CLE by 8' }], projections: [], misses: [], reads: [], summary: 'Reviewed.', playbook: [] };
/** a review tab: Real (light / stats), Anthropic's batch endpoint (o.batch(method, url, data) → { status, body | text }) and a stand-in Claude for straight calls */
function rtab(o = {}) {
  const key = 'pred:nba:41';
  const st = { settings: { totalsHigh: false, minConf: 60, learn: true, apiKey: 'sk-ant-test-111', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', ...(o.settings || {}) } };
  st[key] = { sport: 'nba', label: 'IND @ CLE', kind: 'pre', at: NOW - 6 * HR, start: new Date(NOW - 5 * HR).toISOString(), ver: '1.64.0', bar: 60, frac: 1, fracRaw: 1, names: NAMES, pred: clone(READ), ...(o.saved || {}) };
  const R = { st, key, real: [], batch: [], direct: 0 };
  const fetch = async url => { const pth = new URL(typeof url === 'string' ? url : url.url).pathname; R.real.push(pth); const body = /\/light$/.test(pth) ? { game: R.game || FIN } : /\/stats$/.test(pth) ? STATS : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => clone(body) }; };
  class X { open() {} setRequestHeader() {} send() {} }
  R.S = L0(['gradeOne', 'gradePending', 'diag', 'cur', 'settings', 'GRADE_SYSTEM', 'GRADE_SCHEMA', 'keyPrint', 'spend', 'wrappedFetch', 'reviewTxt', 'reviewShort'], st, {
    saver: o.saverDefault, fetch, win: { XMLHttpRequest: X }, setTimeout: (fn, ms) => (ms <= 1000 ? setTimeout(fn, ms) : 0),
    gm: req => {
      if (!/^https:\/\/api\.anthropic\.com\/v1\/messages\/batches/.test(req.url || '')) return undefined; // (a straight call: the stand-in Claude below)
      R.batch.push({ method: req.method, url: req.url, data: req.data ? JSON.parse(req.data) : null, key: req.headers && req.headers['x-api-key'] });
      const a = o.batch ? o.batch(req.method, req.url, req.data ? JSON.parse(req.data) : null, R) : { status: 500, body: { error: { message: 'no' } } };
      setTimeout(() => (a.network ? req.onerror({ status: 0 }) : req.onload({ status: a.status, responseText: a.text != null ? a.text : JSON.stringify(a.body) })), 1);
      return { abort() {} };
    },
    claude: () => { R.direct++; return o.direct ? o.direct(R) : GRADE; } });
  R.sign = async () => { const x = new X(); x.open('GET', 'https://web.realapp.com/livefeed/all/feed'); x.setRequestHeader('real-request-token', 'dummy'); x.send(); };
  R.one = async () => { await R.sign(); try { return await R.S.gradeOne(key, R.st[key]); } catch (e) { return 'threw: ' + String(e && e.message || e); } };
  return R;
}
const msgOf = (g, usage = { input_tokens: 10000, output_tokens: 2000 }) => ({ id: 'msg_b', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', stop_reason: 'end_turn', usage, content: [{ type: 'text', text: JSON.stringify(g) }] });
const results = (cid, r) => JSON.stringify({ custom_id: 'other_one', result: { type: 'errored' } }) + '\n' + JSON.stringify({ custom_id: cid, result: r }) + '\n';
P.push((async () => {
  // a review end to end through the batch
  { let state = 'in_progress', cid = null;
    const R = rtab({ saverDefault: true, batch: (m, url, data) => {
      if (m === 'POST' && /\/batches$/.test(url)) { cid = data.requests[0].custom_id; return { status: 200, body: { id: 'msgbatch_01abc', processing_status: 'in_progress' } }; }
      if (m === 'GET' && /\/batches\/msgbatch_01abc$/.test(url)) return { status: 200, body: { id: 'msgbatch_01abc', processing_status: state } };
      if (m === 'GET' && /\/batches\/msgbatch_01abc\/results$/.test(url)) return { status: 200, text: results(cid, { type: 'succeeded', message: msgOf(GRADE) }) };
      return { status: 404, body: { error: { message: 'not found' } } };
    } });
    const r1 = await R.one(), s1 = R.st[R.key], post = R.batch[0];
    check('§7 a finished game\'s review with the saver: sent as a batch of one — no straight call, nothing graded yet', r1 === false && R.direct === 0 && post && post.method === 'POST' && post.url === 'https://api.anthropic.com/v1/messages/batches' && !s1.graded, { r1, direct: R.direct, batch: R.batch.map(b => b.method + ' ' + b.url) });
    const p = post && post.data.requests[0].params;
    check('…the same review request: its model, its room (v12sav: 24000 on the versions that think within it, 12000 before), the review\'s instructions and schema — not streamed', !!p && p.model === S56 && p.max_tokens === 24000 && p.system === R.S.GRADE_SYSTEM && JSON.stringify(p.output_config.format.schema) === JSON.stringify(R.S.GRADE_SCHEMA) && !('stream' in p) && /IND|Pacers/.test(p.messages[0].content), p && Object.keys(p));
    check('…the reading keeps the batch to fetch it — its id, its custom id, the key\'s print (never the key) — and looks again in about 4 minutes', !!s1.rvb && s1.rvb.id === 'msgbatch_01abc' && s1.rvb.cid === post.data.requests[0].custom_id && s1.rvb.kp === R.S.keyPrint('sk-ant-test-111') && !/sk-ant/.test(JSON.stringify(s1)) && s1.retryAt - Date.now() > 3 * 60000 && s1.retryAt - Date.now() <= 4 * 60000 + 1000, s1.rvb);
    const nReal = R.real.length;
    const r2 = await R.one(), s2 = R.st[R.key];
    check('…still running: nothing read from Real, nothing graded, looked at again later', r2 === false && R.real.length === nReal && !s2.graded && !!s2.rvb && R.batch.slice(-1)[0].method === 'GET', { r2, real: R.real.length - nReal });
    state = 'ended';
    const sp0 = R.S.spend();
    const r3 = await R.one(), s3 = R.st[R.key];
    check('…ended: its answer fetched and the review made from it — no straight call; the batch let go', r3 === true && !!s3.graded && s3.graded.summary === 'Reviewed.' && R.direct === 0 && !s3.rvb && s3.rvbDone === 1, { r3, direct: R.direct, graded: !!s3.graded, rvb: s3.rvb });
    const by = (R.st.spendBy || {})[today()] || {}, full = 10000 * 2 / 1e6 + 2000 * 10 / 1e6;
    check('…counted at half its price under "reviews" — the other half under what the batch saved', Math.abs(by['k:review'] - full / 2) < 1e-9 && Math.abs(by.batch - full / 2) < 1e-9 && Math.abs(R.S.spend() - sp0 - full / 2) < 1e-9, by);
    check('…every batch address under https://api.anthropic.com/v1/messages/batches, with the key the batch went with', R.batch.every(b => b.url.startsWith('https://api.anthropic.com/v1/messages/batches') && b.key === 'sk-ant-test-111'), R.batch.map(b => b.url)); }

  // the batch can't give an answer: the review goes straight away
  for (const [what, ans, kind] of [['errored', { type: 'errored', error: { type: 'invalid_request' } }, 'errored'], ['expired', { type: 'expired' }, 'expired']]) {
    let cid = null;
    const R = rtab({ saverDefault: true, batch: (m, url, data) => (m === 'POST' ? (cid = data.requests[0].custom_id, { status: 200, body: { id: 'msgbatch_02', processing_status: 'in_progress' } }) : /results$/.test(url) ? { status: 200, text: results(cid, ans) } : { status: 200, body: { id: 'msgbatch_02', processing_status: 'ended' } }) });
    await R.one(); const r2 = await R.one(), s = R.st[R.key];
    check(`…a batch ${what}: the review made straight away in the same round — graded, and that reading's review never batched again (rvbOff)`, r2 === true && R.direct === 1 && !!s.graded && s.rvbOff === kind && !s.rvb, { r2, direct: R.direct, off: s.rvbOff });
    check(`…🔧: "A review went straight to Claude" — its batch ended with no answer (${kind})`, Object.values(R.S.diag.items).some(x => x.kind === 'A review went straight to Claude' && new RegExp(`ended with no answer \\(${kind}\\)`).test(x.detail)), Object.values(R.S.diag.items).map(x => x.kind + ': ' + x.detail));
  }
  { const R = rtab({ saverDefault: true, batch: m => (m === 'POST' ? { status: 200, body: { id: 'msgbatch_03' } } : { status: 200, body: { id: 'msgbatch_03', processing_status: 'in_progress' } }) });
    await R.one(); R.S.settings.apiKey = 'sk-ant-other-222'; R.st.settings.apiKey = 'sk-ant-other-222';
    const r2 = await R.one(), s = R.st[R.key];
    check('…the key it went with is no longer in ⚙: let go, the review made straight away (no poll with another key)', r2 === true && R.direct === 1 && s.rvbOff === 'key' && R.batch.filter(b => b.method === 'GET').length === 0, { r2, direct: R.direct, off: s.rvbOff, gets: R.batch.filter(b => b.method === 'GET').length }); }
  { const R = rtab({ saverDefault: true, batch: m => (m === 'POST' ? { status: 200, body: { id: 'msgbatch_04' } } : { status: 200, body: { id: 'msgbatch_04', processing_status: 'in_progress' } }) });
    await R.one(); const s1 = R.st[R.key]; s1.rvb.at = Date.now() - 27 * HR; R.st[R.key] = s1;
    const r2 = await R.one(), s = R.st[R.key];
    check('…no answer after a day (RVB_MAX_MS, 26 h): let go, the review made straight away', r2 === true && R.direct === 1 && s.rvbOff === 'old', { r2, off: s.rvbOff }); }
  { const R = rtab({ saverDefault: true, batch: m => (m === 'POST' ? { status: 200, body: { id: 'msgbatch_05' } } : { network: true }) });
    await R.one(); const r2 = await R.one(), s = R.st[R.key];
    check('…a poll that can\'t reach Anthropic for a moment: the batch kept, looked at again later — no straight call', r2 === false && R.direct === 0 && !!s.rvb && !s.rvbOff && s.retryWhy === 'batch', { r2, direct: R.direct, rvb: !!s.rvb }); }
  { const R = rtab({ saverDefault: true, batch: () => ({ status: 400, body: { error: { message: 'batches are not allowed' } } }) });
    const r1 = await R.one(), s = R.st[R.key];
    check('…a batch that can\'t be made (Anthropic says no — a 400): the review made straight away, as before 1.64, and said once in 🔧', r1 === true && R.direct === 1 && !!s.graded && s.rvbOff === 'not made' && Object.values(R.S.diag.items).some(x => x.kind === 'A review could not go as a batch'), { r1, direct: R.direct, off: s.rvbOff }); }
  for (const [what, ans] of [['Anthropic busy (a 500)', { status: 500, body: { error: { message: 'Overloaded' } } }], ['a 429', { status: 429, body: { error: { message: 'rate limited' } } }], ['no network', { network: true }]]) {
    const R = rtab({ saverDefault: true, batch: () => ans });
    const r1 = await R.one(), s = R.st[R.key];
    check(`§9 (review) a batch not sent for a moment — ${what}: no straight call at full price, batching still allowed — the round fails and gradePending tries again later`, /^threw/.test(String(r1)) && R.direct === 0 && !s.graded && !s.rvbOff && !s.rvb, { r1, direct: R.direct, off: s.rvbOff });
  }
  { const R = rtab({ settings: { saver: false } });
    const r1 = await R.one();
    check('…the saver off: straight away, no batch — as before', r1 === true && R.direct === 1 && R.batch.length === 0); }
  { let cid = null;
    const R = rtab({ saverDefault: true, batch: (m, url, data) => (m === 'POST' ? (cid = data.requests[0].custom_id, { status: 200, body: { id: 'msgbatch_06' } }) : /results$/.test(url) ? { status: 200, text: results(cid, { type: 'succeeded', message: { ...msgOf(GRADE), stop_reason: 'max_tokens', content: [{ type: 'text', text: '{"picks":[' }] } }) } : { status: 200, body: { id: 'msgbatch_06', processing_status: 'ended' } }) });
    await R.one(); const r2 = await R.one(), s = R.st[R.key];
    check('…a batch answer cut off: asked once more straight away with room (32000), as a cut-off review always was', r2 === true && R.direct === 1 && !!s.graded, { r2, direct: R.direct }); }
  // gradePending: a batch awaited is looked at by its own time, not held by "checked lately"
  { const R = rtab({ saverDefault: true, batch: m => (m === 'POST' ? { status: 200, body: { id: 'msgbatch_07' } } : { status: 200, body: { id: 'msgbatch_07', processing_status: 'in_progress' } }) });
    await R.one(); const s = R.st[R.key]; s.retryAt = Date.now() - 1000; s.checkedAt = Date.now() - 60000; s.gradeAfter = null; R.st[R.key] = s;
    const g0 = R.batch.filter(b => b.method === 'GET').length;
    await R.sign(); await R.S.gradePending();
    check('…gradePending looks at an awaited batch when its time comes, though the reading was checked a minute ago (the 40-minute rule is for Real\'s final)', R.batch.filter(b => b.method === 'GET').length === g0 + 1, { gets: R.batch.filter(b => b.method === 'GET').length - g0 }); }
})());

// ============ §8 the learner keeps them apart ============
{
  const A = tab({ saverDefault: true }), S = A.S;
  const g = (win, err) => ({ picks: [{ ref: 'W', type: 'winner', result: win ? 'win' : 'loss' }], projections: [], scoreErr: { live: false, frac: 1, eTot: err, eMar: 0, eA: 0, eH: 0 } });
  for (let i = 0; i < 5; i++) S.updateLearn('nba', 'pre', g(i < 4, 6), { pred: clone(READ), bar: 60, saver: 1 });
  const L1 = S.getLearn('nba');
  check('§8 a pre-game reading made with the saver is counted apart (L.bySaver.on)', L1.bySaver && L1.bySaver.on && L1.bySaver.on.n === 5 && !L1.bySaver.off, L1.bySaver);
  check('…one side only: nothing said yet', S.bySaverLine(L1) === '');
  for (let i = 0; i < 5; i++) S.updateLearn('nba', 'pre', g(i < 3, 10), { pred: clone(READ), bar: 60 });
  const L2 = S.getLearn('nba'), t = S.bySaverLine(L2);
  check('…5 with and 5 without: 📈 says how each did — the winner and the total\'s miss', /^Pre-game readings with the cost saver \(5\): winner right 4 of 5, total missed by 6\.0 on average.* · without \(5\): winner right 3 of 5, total missed by 10\.0 on average/.test(t), t);
  check('…and the reading says it was made with the saver (readingSteps\' out.saver)', /if \(saverOn\(\)\) out\.saver = 1;/.test(SRC));
}

// ============ §9 the review of 1.64 ============
const sseCut = (text, model, inTok) => { const ev = (type, data) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
  return ev('message_start', { message: { id: 'msg_c', type: 'message', role: 'assistant', model, content: [], stop_reason: null, usage: { input_tokens: inTok, output_tokens: 1 } } }) + ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }) + ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text } }) + ev('content_block_stop', { index: 0 }) + ev('message_delta', { delta: { stop_reason: 'max_tokens' }, usage: { output_tokens: 1 } }) + ev('message_stop', {}); };
P.push((async () => {
  // 1. a batch that ended is read whenever the next round comes — results are kept 29 days
  { let cid = null;
    const R = rtab({ saverDefault: true, batch: (m, url, data) => (m === 'POST' ? (cid = data.requests[0].custom_id, { status: 200, body: { id: 'msgbatch_21' } }) : /results$/.test(url) ? { status: 200, text: results(cid, { type: 'succeeded', message: msgOf(GRADE) }) } : { status: 200, body: { id: 'msgbatch_21', processing_status: 'ended' } }) });
    await R.one(); const s1 = R.st[R.key]; s1.rvb.at = Date.now() - 3 * 24 * HR; R.st[R.key] = s1;
    const r2 = await R.one(), s = R.st[R.key];
    check('§9 (review 1) a batch answered but not fetched for three days (no Real tab open): its answer read and used — never paid for again straight', r2 === true && R.direct === 0 && !!s.graded && !s.rvbOff, { r2, direct: R.direct, off: s.rvbOff }); }
  { const R = rtab({ saverDefault: true, batch: m => (m === 'POST' ? { status: 200, body: { id: 'msgbatch_22' } } : { status: 200, body: { id: 'msgbatch_22', processing_status: 'ended' } }) });
    await R.one(); const s1 = R.st[R.key]; s1.rvb.at = Date.now() - 30 * 24 * HR; R.st[R.key] = s1;
    const r2 = await R.one(), s = R.st[R.key];
    check('…past the 29 days Anthropic keeps it: let go, straight', r2 === true && R.direct === 1 && s.rvbOff === 'old'); }
  // 3. what the panel says while a batch is out
  { const R = rtab({ saverDefault: true, batch: m => (m === 'POST' ? { status: 200, body: { id: 'msgbatch_23' } } : { status: 200, body: { id: 'msgbatch_23', processing_status: 'in_progress' } }) });
    await R.one(); const s = R.st[R.key], t = R.S.reviewTxt(s), sh = R.S.reviewShort(s);
    check('§9 (review 3) a batch out: the Results tab says it is being reviewed through the batch — never "didn\'t go through"', /batch/.test(t) && !/didn't go through/.test(t) && /batch/.test(sh) && !/not reviewed yet/.test(sh), { t, sh });
    // 6. a tab not reloaded since 1.63 waits too
    check('§9 (review 6) …and gradeAfter is set about 3 h on, so a tab still on 1.63 (which knows no batch) waits instead of reviewing it again at full price', s.gradeAfter - Date.now() > 2.9 * HR && s.gradeAfter - Date.now() <= 3 * HR + 1000, s.gradeAfter - Date.now()); }
  // 4. a cut-off batch answer counted once, however its retry ends
  { let cid = null;
    const R = rtab({ saverDefault: true, direct: () => ({ __networkError: 'offline' }), batch: (m, url, data) => (m === 'POST' ? (cid = data.requests[0].custom_id, { status: 200, body: { id: 'msgbatch_24' } }) : /results$/.test(url) ? { status: 200, text: results(cid, { type: 'succeeded', message: { ...msgOf(GRADE), stop_reason: 'max_tokens', content: [{ type: 'text', text: '{"picks":[' }] } }) } : { status: 200, body: { id: 'msgbatch_24', processing_status: 'ended' } }) });
    await R.one(); const r2 = await R.one(), s = R.st[R.key], half = (10000 * 2 / 1e6 + 2000 * 10 / 1e6) / 2;
    const gets = R.batch.filter(b => b.method === 'GET').length;
    const r3 = await R.one(), by = (R.st.spendBy || {})[today()] || {};
    check('§9 (review 4) a cut-off batch answer whose straight retry fails: its half counted once, the batch let go before the retry — the next round never polls it again', /^threw/.test(String(r2)) && /^threw/.test(String(r3)) && !s.rvb && s.rvbOff === 'cut off' && R.batch.filter(b => b.method === 'GET').length === gets && Math.abs((by['k:review'] || 0) - half) < 1e-9, { r2, r3, rvb: !!s.rvb, off: s.rvbOff, review: by['k:review'], half }); }
  // 7. Real not read every few minutes for a game Real says is on again
  { let cid = null;
    const R = rtab({ saverDefault: true, batch: (m, url, data) => (m === 'POST' ? (cid = data.requests[0].custom_id, { status: 200, body: { id: 'msgbatch_25' } }) : /results$/.test(url) ? { status: 200, text: results(cid, { type: 'succeeded', message: msgOf(GRADE) }) } : { status: 200, body: { id: 'msgbatch_25', processing_status: 'ended' } }) });
    await R.one(); R.game = { ...FIN, status: 'inprogress', isClosed: false, isPostProcessed: false, periodName: '4th', gameEndDateTime: null };
    await R.one(); const s = R.st[R.key];
    check('§9 (review 7) a batch out on a game Real says is on again: looked at again in 40 minutes, as before 1.64 — not every 4', s.retryAt - Date.now() > 39 * 60000, (s.retryAt - Date.now()) / 60000); }
  // 8. a batch priced at the model it went with
  { let cid = null;
    const R = rtab({ saverDefault: true, batch: (m, url, data) => (m === 'POST' ? (cid = data.requests[0].custom_id, { status: 200, body: { id: 'msgbatch_26' } }) : /results$/.test(url) ? { status: 200, text: results(cid, { type: 'succeeded', message: msgOf(GRADE) }) } : { status: 200, body: { id: 'msgbatch_26', processing_status: 'ended' } }) });
    await R.one(); R.S.settings.model = 'claude-opus-5-5'; R.st.settings.model = 'claude-opus-5-5';
    await R.one(); const by = (R.st.spendBy || {})[today()] || {}, half = (10000 * 2 / 1e6 + 2000 * 10 / 1e6) / 2;
    check('§9 (review 8) ⚙\'s model changed while the batch was out: the batch still counted at the price of the model it went with (Sonnet)', Math.abs((by['k:review'] || 0) - half) < 1e-9, { review: by['k:review'], half }); }
  // 9. an empty Haiku answer is no picks; the cost of a cut first answer kept when the short retry fails
  { const A = tab({ saverDefault: true, claude: (k, b) => (k === 'picks' && b.model === 'claude-haiku-5-5' ? { team_picks: [], player_props: [] } : k === 'picks' ? PICKS : READ) });
    const r = await A.S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, deepPlan());
    const pk = A.calls.filter(c => c.kind === 'picks').map(c => c.body.model);
    check('§9 (review 9) Haiku sent back empty lists: no picks — the reading\'s model makes them', pk[0] === 'claude-haiku-5-5' && pk[pk.length - 1] === S56 && r.pred.team_picks.length === 1, { pk }); }
  { const run = async cut => { let n = 0; const A = tab({ saverDefault: true, claude: (k, b) => (k === 'picks' && b.model === 'claude-haiku-5-5' ? (n++ === 0 && cut ? { __sse: sseCut('{"team_picks":[', b.model, 1000000) } : { __status: 400, __message: 'invalid request' }) : k === 'picks' ? PICKS : READ) });
      return A.S.askClaude('BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, deepPlan()); };
    const a = await run(true), b = await run(false);
    check('…Haiku\'s first answer cut off and its shorter retry refused: the first answer still counted in the reading\'s cost (~$0.50 for a million tokens read)', a.cost - b.cost > 0.45 && a.cost - b.cost < 0.55, { a: a.cost, b: b.cost }); }
  // 10. the slim check's shorter list merged row by row
  { const A = tab({ saverDefault: true, claude: (k) => (k === 'read' ? OFF() : k === 'check' ? { ...READ, player_projections: [{ ...READ.player_projections[1], stats: READ.player_projections[1].stats.map(x => ({ ...x, projection: +x.projection + 1 })) }] } : PICKS) });
    const r = await A.S.askClaude('THE-LONG-BRIEFING', 'LINES', 'LOGS', false, 'nba', () => {}, [], null, [], null, deepPlan());
    const p1 = r.pred.player_projections, want = READ.player_projections[1].stats.map(x => +x.projection + 1);
    check('§9 (review 10) a slim check that sent back one player of two: his corrected numbers taken, the other kept as the reading had him', p1.length === 2 && p1[0].player === READ.player_projections[0].player && JSON.stringify(p1[1].stats.map(x => +x.projection)) === JSON.stringify(want), p1.map(x => [x.player, x.stats.map(y => y.projection)])); }
})());
// 2. a batch looked at with a GET to Anthropic: allowed, and said
{ const S = L0(['netOk', 'netWords']);
  const t = { 'GET web.realapp.com': 9, 'POST api.anthropic.com': 3, 'GET api.anthropic.com': 2 };
  check('§9 (review 2) the 🔧 report and 📈: a GET to Anthropic (a batch looked at) is allowed — not "something other than…"', S.netOk && S.netOk(t) === true && S.netOk({ 'GET evil.example.com': 1 }) === false && /batch, and once a day its list of models\) GET only to Anthropic/.test(S.netWords(t)) && /^GET only to Real, POST only to Anthropic/.test(S.netWords({ 'POST api.anthropic.com': 1 })), S.netWords && [S.netWords(t), S.netWords({ 'POST api.anthropic.com': 1 })]); }
// 11. tests with no settings stored run with the saver off, as the harness says
{ const a = L0(['settings', 'saverOn'], {}), b = L0(['settings', 'saverOn'], {}, { saver: true });
  check('§9 (review 11) the test harness: no settings stored at all → the saver off; opts.saver → on, as the user gets it', a.saverOn && a.saverOn() === false && b.saverOn() === true, [a.saverOn && a.saverOn(), b.saverOn && b.saverOn()]); }

Promise.all(P).then(() => done(), e => { check('the async checks ran', false, String(e && e.stack || e)); done(); });
