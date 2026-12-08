// 1.58.6 — the user, on a report with "[Prediction failed] … Your credit balance is too low to access the Anthropic API": "i don't think it
// should be saying this since i have a second api entered as a backup". The key in use was the backup (the first resting for its own credit)
// and the backup's credit ran out too: the call failed with no other try and no word of the backup. Now a key resting for its credit (or a
// rate limit) is tried once more when the other fails, the error carries which keys were tried and why (never a key), and the panel says
// when both keys are out of credit — two keys of one Anthropic account share one balance. Plain Node, the real script through tests/_script.js.
const { load, check, done } = require('./_script');

const NAMES = ['callClaude', 'keyList', 'keyUse', 'keyPrint', 'keyStatusTxt', 'keysTried', 'bothCredit', 'creditTxt', 'BOTH_CREDIT_TXT', 'diag', 'settings'];
const A = 'sk-ant-api03-AAAAfirst', B = 'sk-ant-api03-BBBBbackup';
const CREDIT = { __status: 400, __message: 'Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.' };
const body = { model: 'claude-sonnet-5-5', max_tokens: 10, system: 'x', messages: [{ role: 'user', content: 'y' }] };
const notes = S => Object.values(S.diag.items || {}).map(x => `${x.kind}: ${x.detail || ''}`);
const mk = (keys, plan) => { const st = { settings: { apiKey: keys[0] || '', apiKey2: keys[1] || '' } }, sent = [];
  const S = load(NAMES, st, { claude: (b, o) => { sent.push(o.headers['x-api-key']); const a = plan.shift(); return a === undefined ? { content: [{ type: 'text', text: '{}' }] } : a; } }); return { S, st, sent, plan }; };
const rest = (S, st, k, why) => { st.keyOff = { ...(st.keyOff || {}), [S.keyPrint(k)]: { at: Date.now(), why } }; };
const fail = async S => { try { await S.callClaude(body); return null; } catch (e) { return e; } };
const short = L => L.map(k => k.slice(-6));

(async () => {
  {
    // the report's case: the first key rests for its credit, the backup is in use and its credit runs out too
    const { S, st, sent } = mk([A, B], [CREDIT, CREDIT]);
    rest(S, st, A, 'credit');
    const e = await fail(S);
    check('the backup out of credit while the first rests for its credit: the first is tried once more', sent.join() === [B, A].join(), short(sent));
    check('…both out: the call still fails with Anthropic\'s 400', e && e.status === 400, e && e.status);
    check('…the error says both keys were tried and why', S.bothCredit(e) && /both keys tried — the backup key: its credit ran out; the first key: its credit ran out/.test(S.keysTried(e)), S.keysTried(e));
    check('…the panel says both keys are out of credit, and that one account\'s keys share one balance', S.creditTxt(e) === S.BOTH_CREDIT_TXT && /share one credit balance/.test(S.BOTH_CREDIT_TXT), S.creditTxt(e));
    check('…never a key in the error, the notes or storage', !/sk-ant/.test(JSON.stringify(e.keys) + S.keysTried(e) + JSON.stringify(S.diag) + JSON.stringify(st.keyOff)), e.keys);
  }
  {
    // credit added to the first key meanwhile: the reading goes through
    const { S, st, sent } = mk([A, B], [CREDIT]);
    rest(S, st, A, 'credit');
    const j = await S.callClaude(body);
    check('the first key topped up while it rested: the call goes with it after the backup\'s 400, and answers', sent.join() === [B, A].join() && !!j, short(sent));
    check('…the switch is noted by which key, never a key', notes(S).some(x => /Switched API keys: the backup key: its credit ran out — the call went with the first key/.test(x)) && !/sk-ant/.test(JSON.stringify(S.diag)), notes(S));
    check('…the first key\'s rest is over (it worked)', !Object.keys(st.keyOff || {}).includes(S.keyPrint(A)), st.keyOff);
  }
  {
    // neither resting: the first's credit runs out, then the backup's
    const { S, sent, plan } = mk([A, B], [CREDIT, CREDIT]);
    const e = await fail(S);
    check('both keys fresh and both out of credit: each tried once, the panel says both are out', sent.join() === [A, B].join() && S.creditTxt(e) === S.BOTH_CREDIT_TXT, { sent: short(sent), t: S.creditTxt(e) });
    sent.length = 0; plan.push(CREDIT, CREDIT); const e2 = await fail(S);
    check('…the next call (both resting): the first, then the backup once more — two requests at most, still both out', sent.join() === [A, B].join() && S.bothCredit(e2), short(sent));
  }
  {
    // the other key was refused (401): not worth another try
    const { S, st, sent } = mk([A, B], [CREDIT]);
    rest(S, st, A, 'refused');
    const e = await fail(S);
    check('the first key refused (401) and resting: the backup\'s credit error is not followed by the refused key', sent.join() === B && e && e.status === 400, short(sent));
    check('…the panel doesn\'t say both are out of credit', !S.bothCredit(e) && /other one could not take the call/.test(S.creditTxt(e)) && /the keys — the backup key: its credit ran out; the first key, not tried: Anthropic refused it \(401\)/.test(S.keysTried(e)), { t: S.creditTxt(e), k: S.keysTried(e) });
  }
  {
    // one key only: as before
    const { S, sent } = mk([A], [CREDIT]);
    const e = await fail(S);
    check('one key, out of credit: one request, the plain words as before', sent.length === 1 && S.creditTxt(e) === 'Your Anthropic account is out of credit.' && S.keysTried(e) === '', { n: sent.length, t: S.creditTxt(e) });
  }
  {
    // a 500 is still no reason to change keys
    const { S, sent } = mk([A, B], [{ __status: 500 }]);
    const e = await fail(S);
    check('a 500: thrown as before with one request and no keys list', e && e.status === 500 && sent.length === 1 && !e.keys, sent.length);
  }
  done();
})();
