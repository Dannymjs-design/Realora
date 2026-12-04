// 1.30 — the request batch after 1.29.1. One section per ask; each section's checks fail on 1.29.1.
const { load, check, done } = require('./_script');

// ── 1. the mobileweb false alarm ──
// A read through Real's own reader on a page Real hasn't signed in is a GET to Real's signed-out server (realGetApp tallies it as
// "GET mobileweb.realapp.com"); the request record's check took it for "something other than GET to Real".
{
  const S = load(['netOk', 'netWords', 'netLine']);
  check('a GET to Real\'s signed-out server is a GET to Real: the request record is clean', S.netOk({ 'GET web.realapp.com': 3, 'GET mobileweb.realapp.com': 2, 'POST api.anthropic.com': 1 }));
  check('…and the record still flags a write to either of Real\'s servers, or a GET anywhere else', !S.netOk({ 'GET mobileweb.realapp.com': 1, 'PUT mobileweb.realapp.com': 1 }) && !S.netOk({ 'POST web.realapp.com': 1 }) && !S.netOk({ 'GET realapp.evil.com': 1 }) && !S.netOk({ 'GET mobileweb.realapp.com.evil.com': 1 }));
  check('…and its words stay "GET only to Real"', /^GET only to Real, POST only to Anthropic$/.test(S.netWords({ 'GET mobileweb.realapp.com': 2, 'POST api.anthropic.com': 1 })), S.netWords({ 'GET mobileweb.realapp.com': 2, 'POST api.anthropic.com': 1 }));
}

done();
