/* The race's page before its engine is there: a stand-in engine (race.standin.js: made-up games in the contract's shapes) put in the engine's place, for the previews and tests/v312_race_page_unit.js. Never shipped. */
const fs = require('fs'), path = require('path');
const A = '  /* ---- 1.98.0 — the race: engine (the owner', B = '  /* ---- 1.98.0 — the race: minutes on the floor (end) */', CODE = fs.readFileSync(path.join(__dirname, 'race.standin.js'), 'utf8');
/** [from, to]: the three engine blocks as the script has them, and the stand-in in their place (harness.js' `speed`, _script.js' `src`). */
function pair(src) { const a = src.indexOf(A), b = src.indexOf(B); if (a < 0 || b < a) throw new Error('the race\'s engine blocks are not where they were'); const was = src.slice(a, b + B.length); return [was, `${was.split('\n')[0]}\n${CODE}${B}`]; }
const inject = src => { const [a, b] = pair(src); return src.replace(a, () => b); };
module.exports = { pair, inject, CODE };
