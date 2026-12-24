// tests/_models.js — (1.80.0) the switch to the 5.6 models, in one place, for every test that compares a request with an older build's.
// A request to Sonnet or Opus differs from the build before the switch by three things and no other:
//   · "model": the newest of the kind (Sonnet 5.6 for 5.5, Opus 5.6 for 5.5);
//   · "output_config.effort": said where the older one said none — the level those models took by themselves (Sonnet high, Opus medium); a request
//     that named its level names the same one;
//   · the review's room: 24000 where it was 12000 (what is thrown away while an answer is held to its schema counts toward it).
// (1.84.0) and, whatever the model, by the 13 sentences of tests/_v1840.js in the system prompts.
// M56(request body, or its JSON text) puts them into an OLDER build's request; one already on the new models comes back as it is, so a new
// build's request that lacks its effort — or says another — still differs, and one left on the old model is caught by v1800_models_unit.js.
'use strict';
const { TO1840, sysOf } = require('./_v1840'); // (1.84.0: and the 13 sentences a prompt was given then, whatever the model)
const TO = { 'claude-sonnet-5-5': ['claude-sonnet-5-6', 'high'], 'claude-opus-5-5': ['claude-opus-5-6', 'medium'] };
const SYS = b => (Array.isArray(b.system) ? b.system.map(x => x.text).join('') : String(b.system || ''));
function M56(b) {
  if (typeof b === 'string') { let o; try { o = JSON.parse(b); } catch { return b; } return JSON.stringify(M56(o)); }
  b = sysOf(b, TO1840);
  const t = b && TO[b.model]; if (!t) return b;
  const oc = b.output_config || {}, out = { ...b, model: t[0] };
  if (b.max_tokens === 12000 && /^You review your own earlier sports prediction/.test(SYS(b))) out.max_tokens = 24000;
  out.output_config = oc.effort ? oc : { ...oc, effort: t[1] };
  return out;
}
const S56 = 'claude-sonnet-5-6', O56 = 'claude-opus-5-6', H55 = 'claude-haiku-5-5', S55 = 'claude-sonnet-5-5', O55 = 'claude-opus-5-5', F52 = 'claude-fable-5-2';
module.exports = { M56, S56, O56, H55, S55, O55, F52 };
