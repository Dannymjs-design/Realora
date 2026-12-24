// 1.79.0 (R) — "Needs vs. Normal" read back in 1.70.12's words, for the tests that pin a live line's sentence or a tile's rows (as _n135 / _n169
// do for their versions). The card's "has 14 (21 min) · Needs 9 in 34m · 1.15× normal · on track for …" was "has 14 (21 min), needs 9 more ·
// 33:42 left · on track for …"; an Under's "Room for 13 in 12:00 · …" was "room for 13 more · 12:00 left" (a player's: "must stay under 8.5 ·
// 12:00 left"); a tile's row has the readout beside its line, where it had nothing. The need, the clock and everything after them are the
// panel's own, unchanged by this — so a pin still checks them; the readout's own words, its figure and its rules are tests/v1790r_unit.js's.
// The clock: the readout says whole minutes from 5:00 up ("34m"), so its m:ss is read from the seconds the line was drawn with (data-s) — and only
// where the minute shown is those seconds' own: a line saying another minute is left as it is, and the pin fails.
const clkOf = s => { const x = Math.max(0, +s || 0); return x < 60 ? `0:${(Math.floor(x * 10) / 10).toFixed(1).padStart(4, '0')}` : `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`; };
const clkBack = (at, s) => { const m = /^(<span class="lc[^"]*">)(\d+)m<\/span>$/.exec(at); return m && s >= 300 && Math.round(s / 60) === +m[2] ? `${m[1]}${clkOf(s)}</span>` : at; };
const NV = '<span class="nv(?: lt)?"[^>]*><span class="nwr">(Needs|Room for) (\\d+(?:\\.5)?)(?: (?:[A-Z0-9]+|threes?))?</span> <span class="nwr">in ((?:<span class="lc[^"]*">[^<]*</span>)|[^<]*?)(?: by the clock|, OT counted)?</span>(?:<span class="nvr"[^>]*> · <span class="nwr"><b class="nvx"[^>]*>[^<]*</b> normal</span></span>)?</span>';
// (its review: the ratio in a piece of its own, left out where it argues with the chance; "by the clock" on a player's, "OT counted", "threes", half a sack)
const CARD = new RegExp(`(Live: |Leg to watch — )([^<]*)(<span class="dim pfm">[^<]*</span>)?([^<]*) · (<span class="lt"[^>]*>)?${NV} · `, 'g'), ROW = new RegExp(` ?${NV}`, 'g');
// (the merge: a number priced from a fallback says so after it — "(est.)", "(league)", "(game)", nvFbHtml —: the tag taken out, 1.70.12 had none; tests/v1790r_unit.js checks it)
const FB = / <span class="dim nwr" title="No [^"]*">\((?:est\.|league|game)\)<\/span>/g;
const nR = html => String(html ?? '').replace(FB, '').replace(CARD, (m0, pre, a, chip, b, lt, verb, n, at0) => {
  const at = clkBack(at0, +(/ data-s="([^"]*)"/.exec(lt || '') || [])[1]);
  const cut = s => { const i = s.indexOf(' · '); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i)]; }, [have, note] = chip ? [a, b] : cut(a);
  const L = (/ data-l="([^"]*)"/.exec(lt || '') || [])[1], need = verb === 'Needs' ? `needs ${n} more` : /^has /.test(have) && L ? `must stay under ${L}` : `room for ${n} more`;
  const left = /inn$/.test(at) ? `${at.replace(/ inn$/, ' innings')} left` : `${at} left`;
  return `${pre}${have}${chip || ''}, ${need}${note} · ${lt || ''}${left} · `;
}).replace(ROW, '');
/** The same on a line's plain text (the browser tests read textContent): "Live: 2 so far · Room for 1 in 83:59 · 0.44× normal · on track for …" →
 *  "Live: 2 so far, room for 1 more · 83:59 left · on track for …" (a player's Under too: its line isn't in the text). From 5:00 up the text says
 *  "84m": clk is the line's clock as nLeft reads it in the page — without it the text is left as it is. */
const TEXT = /^((?:.*?(?:Live: |Leg to watch — ))?[^·]*?(?:\([^)]*\))?)((?: · (?!Needs \d|Room for \d)[^·]*)*) · (Needs|Room for) (\d+(?:\.5)?)(?: (?:[A-Z0-9]+|threes?))? in (\d+:\d\d(?:\.\d)?|\d+m)(?: by the clock)?(?: · [\d.]+×\+? normal)? · /;
const nT = (t, clk = '') => String(t ?? '').replace(TEXT, (m0, have, note, verb, n, at) => { const c = /m$/.test(at) ? clk : at; return /:/.test(c) ? `${have}, ${verb === 'Needs' ? 'needs' : 'room for'} ${n} more${note} · ${c} left · ` : m0; });
/** In the page (window.__nLeft, by nLeftSrc): a ticking line's clock now → { lc: "83:59", left: its seconds }. One said in minutes is worked out as
 *  the ticker does it: every line runs by one run (tickLiveNow), and that run is read off a clock of the panel still in m:ss — a tile's head, its
 *  data-s less what it shows. { lc: the text as it is, left: NaN } where the minute shown is not that time's own, so the check fails. */
function nLeft(lt) {
  const secs = t => { const m = /^(\d+):(\d\d(?:\.\d)?)$/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : NaN; }, of = x => (x.querySelector('.lc') || {}).textContent || '';
  const own = lt ? of(lt) : ''; if (!/^\d+m$/.test(own)) return { lc: own, left: secs(own) };
  const ref = [...lt.getRootNode().querySelectorAll('.lt[data-t="1"]')].find(x => Number.isFinite(secs(of(x)))), run = ref ? +ref.dataset.s - secs(of(ref)) : NaN, left = Math.max(0, +lt.dataset.s - run);
  if (!Number.isFinite(left) || ![left, left + 1].some(x => Math.round(x / 60) === parseInt(own, 10))) return { lc: own, left: NaN }; // (a clock shows the second it is in: the time left is up to a second more)
  return { lc: `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, left };
}
const nLeftSrc = `window.__nLeft = ${nLeft};`;
/** load() as tests/_script.js gives it, whose drawing functions hand their HTML back in 1.70.12's words (nR) — the script itself untouched. */
const DRAW = ['trackHtml', 'predHtml', 'propRow', 'riskHtml', 'topHtml', 'lbRowHtml', 'lbHtml', 'watchHtml', 'cardsHtml', 'teamRow', 'sgpCardHtml', 'gameTotHtml', 'ladTot', 'ladSpread'];
const nrLoad = load => (...a) => { const S = load(...a); for (const k of DRAW) if (typeof S[k] === 'function') { const f = S[k]; S[k] = (...b) => { const r = f(...b); return r && typeof r === 'object' && typeof r.html === 'string' ? { ...r, html: nR(r.html) } : typeof r === 'string' ? nR(r) : r; }; } return S; };
module.exports = { nR, nT, nrLoad, nLeft, nLeftSrc, NV };
