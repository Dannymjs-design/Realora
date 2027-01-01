// 1.106.0 — the problem report clears itself (the owner, Jan 1 2027: "giv eme a auto clear button for the reports feature in the page in the settings"): a switch on the 🔧 page, off until he taps it.
const { load, check, done } = require('./_script');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + e.stack.slice(0, 300)]; } check(what, !!r[0], r[1]); };
const DAY = 86400000, NAMES = ['diagHtml', 'diagReport', 'diagMergeIn', 'diagAge', 'diagWipe', 'onClick', 'onChange', 'note', 'diag', 'view', 'settings', 'ui', 'net', '~diagCount'];
const world = (o = {}) => { const copied = []; const S = load(NAMES, { settings: { diagAuto: false, ...o } }); S.copied = copied; return S; };
const txt = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
T('1a as shipped it is off: the switch stands there unticked, says what it would do, and Clear and Copy are as they were', () => { const S = world(); S.note('A kind', 'one'); const h = S.diagHtml();
  return [/<input type="checkbox" data-set="diagAuto" >/.test(h) && /After you copy it, and what hasn't happened for 3 days\./.test(txt(h)) && /data-act="diagClear"/.test(h) && /Copy 1 new/.test(h) && !/diagAgain/.test(h), txt(h).slice(-260)]; });
T('1b off: nothing goes by itself, however old', () => { const S = world(); S.note('A kind', 'one'); const it = Object.values(S.diag.items)[0]; it.last = Date.now() - 30 * DAY; return [S.diagAge() === 0 && Object.keys(S.diag.items).length === 1, Object.keys(S.diag.items).length]; });
T('2a on: what hasn\'t happened for three days goes, copied or not; what happened since stays', () => { const S = world({ diagAuto: true }); S.note('Old', 'one'); S.note('Newer', 'two'); const [a, b] = Object.values(S.diag.items); a.last = Date.now() - 3 * DAY - 1000; b.last = Date.now() - 3 * DAY + 60000; S.diagMergeIn();
  const k = Object.values(S.diag.items).map(x => x.kind); return [k.length === 1 && k[0] === 'Newer', k]; });
T('2b on: "Clear" is what runs after a copy: the list empty, a fresh count of requests, every tab told (clearedAt), and a note made after it stands', () => { const S = world({ diagAuto: true }); S.note('A kind', 'one'); const t0 = Date.now(); S.diagWipe(); const e = Object.keys(S.diag.items).length === 0 && S.diag.clearedAt >= t0 && S.diag.since >= t0 && Object.keys(S.net.pending).length === 0; S.note('After', 'x'); S.diag.items[Object.keys(S.diag.items)[0]].last = S.diag.clearedAt + 1; S.diagMergeIn(); return [e && Object.keys(S.diag.items).length === 1, [e, Object.keys(S.diag.items)]]; });
T('2c the page after a copy: "Copied and cleared", nothing in the list; a moment later the one that was copied can be copied again', () => { const S = world({ diagAuto: true }); S.view.diagLast = 'REPORT'; S.view.diagCopied = Date.now(); const a = txt(S.diagHtml()); S.view.diagCopied = Date.now() - 5000; const b = S.diagHtml();
  return [/Copied and cleared ✓/.test(a) && /Nothing yet/.test(a) && /data-act="diagAgain"[^>]*>Copy the last one again</.test(b) && /checked> Auto-clear/.test(b), [a.slice(-160), txt(b).slice(-160)]]; });
T('2d a copy while it is off keeps the list, marked as sent (as before)', () => { const S = world(); S.note('A kind', 'one'); S.view.diagCopied = Date.now(); const a = txt(S.diagHtml()); return [/Copied ✓/.test(a) && !/cleared/.test(a) && /A kind/.test(a), a.slice(-120)]; });
(async () => {
  const S = load(NAMES, { settings: { diagAuto: true } }); let r = '';
  try { S.note('A kind', 'one'); const t = { dataset: { act: 'diagCopy' }, closest: () => t, getAttribute: () => null, matches: () => false }; S.view.diag = true; S.onClick({ target: t, preventDefault() {}, stopPropagation() {} }); for (let i = 0; i < 20 && Object.keys(S.diag.items).length; i++) await new Promise(x => setTimeout(x, 10)); r = [Object.keys(S.diag.items).length, String(S.view.diagLast || '').slice(0, 22)]; } catch (e) { r = 'threw ' + e.message; }
  check('3 the tap on Copy itself: copied, then empty, and the text kept for this tab', r[0] === 0 && /^REALORA PROBLEM REPORT/.test(r[1]), r);
  done();
})();
