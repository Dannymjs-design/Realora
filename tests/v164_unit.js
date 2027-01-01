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
const { S56 } = require('./_models'); // (1.80.0: ⚙'s "claude-sonnet-5-5" stands for the kind — its calls go to its newest version)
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
  const S = L0(['settings', 'settingsHtml', 'diag', 'saverOn', 'picksModelFor', 'addSpend', 'spendTag', 'spendKindTxt', 'diagReport', 'getLearn', 'bySaverLine', 'recordHtml'], st, {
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
  const B = tab({ settings: { saver: false } });
  check('…off: off, and its box not checked', B.S.saverOn() === false && !/data-set="saver" checked/.test(B.S.settingsHtml()));
}

// ============ §2 readPlan ============
{
  const A = tab({ saverDefault: true }), S = A.S;
  const B = tab({ settings: { saver: false } });
  A.st.spend = { [today()]: 49.3 }; B.st.spend = { [today()]: 49.3 };
}

// ============ §3 a deep reading: effort, the picks on Haiku ============

// ============ §5 in play: the halftime look only ============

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

// ============ §8 the learner keeps them apart ============
{
  const A = tab({ saverDefault: true }), S = A.S;
  const g = (win, err) => ({ picks: [{ ref: 'W', type: 'winner', result: win ? 'win' : 'loss' }], projections: [], scoreErr: { live: false, frac: 1, eTot: err, eMar: 0, eA: 0, eH: 0 } });
  const L1 = S.getLearn('nba');
  check('…one side only: nothing said yet', S.bySaverLine(L1) === '');
  const L2 = S.getLearn('nba'), t = S.bySaverLine(L2);
}

// ============ §9 the review of 1.64 ============
const sseCut = (text, model, inTok) => { const ev = (type, data) => `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
  return ev('message_start', { message: { id: 'msg_c', type: 'message', role: 'assistant', model, content: [], stop_reason: null, usage: { input_tokens: inTok, output_tokens: 1 } } }) + ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }) + ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text } }) + ev('content_block_stop', { index: 0 }) + ev('message_delta', { delta: { stop_reason: 'max_tokens' }, usage: { output_tokens: 1 } }) + ev('message_stop', {}); };
// 2. a batch looked at with a GET to Anthropic: allowed, and said
{ const S = L0(['netOk', 'netWords']);
  const t = { 'GET web.realapp.com': 9, 'POST api.anthropic.com': 3, 'GET api.anthropic.com': 2 };
  check('§9 (review 2) the 🔧 report and 📈: a GET to Anthropic (a batch looked at) is allowed — not "something other than…"', S.netOk && S.netOk(t) === true && S.netOk({ 'GET evil.example.com': 1 }) === false && /batch, and once a day its list of models\) GET only to Anthropic/.test(S.netWords(t)) && /^GET only to Real, POST only to Anthropic/.test(S.netWords({ 'POST api.anthropic.com': 1 })), S.netWords && [S.netWords(t), S.netWords({ 'POST api.anthropic.com': 1 })]); }
// 11. tests with no settings stored run with the saver off, as the harness says
{ const a = L0(['settings', 'saverOn'], {}), b = L0(['settings', 'saverOn'], {}, { saver: true });
  check('§9 (review 11) the test harness: no settings stored at all → the saver off; opts.saver → on, as the user gets it', a.saverOn && a.saverOn() === false && b.saverOn() === true, [a.saverOn && a.saverOn(), b.saverOn && b.saverOn()]); }


done();
