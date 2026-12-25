/* 1.84.49 — the panel's own guess of what a call to Claude costs, where it can only guess (a call cut off, one more try within the day's budget, learning mode's
 * hold, what a wait for the cache is worth), counted 3.5 characters a token. Real saved calls (Sonnet 5.5): words 3.3, tables 1.7, a briefing of his 2.3, with the
 * instructions round it about 2.4. The picker's figure, and a call that ends (Claude's own count), are as they were.
 * RP_FILE=<another copy>: 1, 2 and 3 are wrong on 1.84.48. */
const { load, check, done } = require('./_script'), { gitShow, noHistory } = require('./_git'), fs = require('fs'), os = require('os'), path = require('path');
const NAMES = ['inputCostEst', 'bstWorth', 'hplEst', 'usageCost', 'stdEst', 'multiEst', 'deepUsd', 'priceOf', 'settings', 'READING_SYSTEM', 'PICKS_SYSTEM', 'BRIEF_MAX'], SON = 'claude-sonnet-5-5', HAI = 'claude-haiku-5-5';
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e, open = file => load(NAMES, { settings: { apiKey: 'k', saver: true, dailyBudget: 5 } }, file ? { file } : {});
const S = open(process.env.RP_FILE), body = n => { const b = { model: SON, max_tokens: 30000, messages: [{ role: 'user', content: '' }] }; b.messages[0].content = 'x'.repeat(n - JSON.stringify(b).length); return b; };
const B = body(120000), len = JSON.stringify(B).length, p = S.priceOf(SON), h = S.priceOf(HAI);
check('1. a call cut off: its 120,000 characters are guessed as 50,000 tokens at the model\'s price', len === 120000 && near(S.inputCostEst(B, SON), 50000 * p.inUsd / 1e6), S.inputCostEst(B, SON));
check('2. learning mode\'s hold: that at half price, and its longest answer', near(S.hplEst(B, SON).est, +((50000 * p.inUsd / 2 + 30000 * p.outUsd / 2) / 1e6).toFixed(4), 1e-4), S.hplEst(B, SON));
const H = body(300000); check('3. Haiku\'s higher price from 100,000 tokens: 300,000 characters are past it (it was guessed under it)', near(S.inputCostEst(H, HAI), 125000 * h.bigIn / 1e6), S.inputCostEst(H, HAI));
check('4. (guard) what a wait for the cache is worth: the reading\'s instructions on Sonnet, never Haiku\'s, never a short text', S.bstWorth(S.READING_SYSTEM, p) === true && S.bstWorth(S.PICKS_SYSTEM, h) === false && S.bstWorth('x'.repeat(5000), p) === false);
check('5. (guard) a call that ends is counted by Claude\'s own figures', near(S.usageCost({ input_tokens: 40000, output_tokens: 1000 }, SON), (40000 * p.inUsd + 1000 * p.outUsd) / 1e6));
const old = gitShow('fd61672'); // (1.84.45, on main)
if (!old) noHistory(check, 'fd61672', '6. (guard) the picker\'s figure'); else {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rp-')), 'o.js'); fs.writeFileSync(f, old); const O = open(f), g = { start: Date.now() + 5 * 36e5, sport: 'nba' }; fs.rmSync(path.dirname(f), { recursive: true });
  check('6. (guard) the picker\'s figure for a game, and a standard reading\'s, are to the cent what they were', S.stdEst() === O.stdEst() && S.multiEst(g) === O.multiEst(g) && S.stdEst() > 0.1, [S.stdEst(), O.stdEst(), S.multiEst(g), O.multiEst(g)]); }
check('7. (guard) the longest briefing still fits every model (a million tokens)', S.BRIEF_MAX / 2.4 < 5e5, S.BRIEF_MAX / 2.4);
done();
