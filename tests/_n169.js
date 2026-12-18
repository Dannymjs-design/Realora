// 1.69.0 — two display changes an older copy of the script still draws the old way. Tests that hold a line or a tab against an older
// version's (git show) map the older one's text onto them first, so each still checks what it checked; the changes themselves are checked
// in tests/v169h1_unit.js / v123_unit.js (the clock) and tests/v169k1_unit.js (the margin's words):
//  - (h1) every clock in Real's form: whole seconds, tenths only in the last minute (clockTxt) — "33:42.0" → "33:42", "0:42.5" as it was;
//  - (k1) a margin's projection in words (marWords) — "CLE +7.9" → "CLE by 7.9", "CLE −2.5" → "<the other side> by 2.5", "COL +0.0" → "level".
// (These comparisons were skipped in a shallow clone — a cloud session's checkout — and ran only on CI, where 1.69.0 failed them.)
/** An older copy's clocks (a live line's `<span class="lc…">M:SS.T</span>`, a legend's "End 4th · 5:00.0 left") in 1.69.0's form: from a
 *  minute up, the whole seconds. */
const clk169 = h => String(h).replace(/(^|[\s>(])([1-9]\d*):([0-5]\d)\.\d(?=<\/span>|\s|$)/g, '$1$2:$3');
/** An older copy's margin projection (`<b class="lp…">CLE +7.9</b>`, one decimal) in 1.69.0's words; `oth`: the other side's key, or
 *  who => the other side's key. */
const mar169 = (h, oth = '') => String(h).replace(/(<b class="lp(?: [^"]*)?"[^>]*>)([A-Z][A-Za-z0-9&.]*) ([+−-])(\d+\.\d)(<\/b>)/g,
  (m, a, who, s, t, c) => { const o = typeof oth === 'function' ? oth(who) : oth; return `${a}${!(+t > 0) ? 'level' : s === '+' ? `${who} by ${t}` : o ? `${o} by ${t}` : `${who} down ${t}`}${c}`; });
module.exports = { clk169, mar169 };
