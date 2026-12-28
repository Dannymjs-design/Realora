// 1.83.5 and on — known issues of the versions before it, fixed one by one (the owner, Dec 24 2026: "what ever issues it had it would be sent to one agent to fix those issues 1 by 1 … and the fixes goes in another version later on").
// Every check but those marked (guard) fails on 1.83.1: `git show 98e3ab8:real-predictor.user.js > /tmp/b.js`, then RP_FILE=/tmp/b.js.
//  1. a holiday's card, once shown, stands;  2. "Last night" lists a line once;  3. the search field's words on a narrow phone.
process.env.TZ = 'America/New_York';
const { check, done, load: load0 } = require('./_script'), { World, run, clock, hash } = require('./_hm_world');
const J = JSON.stringify, RD = Date;
const at = (d, h, m = 0) => { const [y, mo, da] = d.split('-').map(Number); return new RD(y, mo - 1, da, h, m).getTime(); }, C = clock(at('2026-12-25', 8, 0));
const T = async (name, f) => { let ok = false, d; try { [ok, d] = await f(); } catch (e) { d = String(e && e.stack || e).slice(0, 400); } check(name, !!ok, d); };
const txt = h => String(h || '').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const mkUi = () => { const st = () => ({ display: 'none' }), b = { innerHTML: '', scrollTop: 0, style: {}, clientHeight: 800, querySelector: () => null, querySelectorAll: () => [] }; return { head: { innerHTML: '', querySelector: () => null }, body: b, gl: { style: st() }, wbar: { style: st() }, sxBar: { style: st() }, sxIn: { value: '', blur() {} }, find: null }; };
const NM = ['hmRegions', 'hmV', 'hmGames', 'hmDay', 'hmReset', 'hmCbs', 'hmLast', 'sxBlank', 'settings', 'setUi(v) { ui = v; }'];
const open = S => { S.view.sx = { ...S.sxBlank(), back: { tab: 'team' } }; S.hmReset(S.view.sx.back); S.hmOpen(); S.hmPump(); };
async function tab(W, o = {}) { const S = await run(W, NM, { clock: C, ...o }); S.setUi(mkUi()); open(S); await S.rest(60000); S.hmNight(Date.now(), true); return S; }
const th = S => String(S.hmRegions().th || ''), rows = h => String(h).split(/(?=<(?:button|div) class="l[ "])/).slice(1).map(x => txt(x.split('<div class="z">')[0]));
const DAY = '2026-12-25', AT = [[12, 0], [14, 30], [17, 0], [20, 0], [22, 30]];
/** Five NBA games on a day, steady minutes, rebounds within four of each other: every game has a line to take. */
const five = (day = DAY) => { const W = World({ T: day, sports: { nba: { games: 5, sides: 20, per: 7, days: 40, lined: 8, tweak: ({ g, p }) => (g.st === 'final' ? { m: p.m, set: { reb: 6 + Math.floor(hash(`0|${g.id}|${p.id}`) * 4) } } : null) } } }), G = W.sp.nba.G.filter(g => g.day === day).sort((a, b) => a.t - b.t); G.forEach((g, i) => { g.t = at(day, ...AT[i]); }); return [W, G]; };

(async () => {
  /* ---- 1 */
  { C.set(at(DAY, 8, 0)); const [W, G] = five(), late = new Set([G[0], G[3], G[4]].map(g => String(g.id))), A0 = W.answer; let mode = 'empty';
    W.answer = p => { const o = /gameId=(\d+)/.exec(p); if (!o || !late.has(o[1])) return A0(p); if (mode === 'empty') return { st: 200, body: { groups: [], markets: [] } }; const r = A0(p); for (const k of r.body.markets) for (const x of k.outcomes) if (x.line != null) x.line = 0.5; return r; };
    const S = await tab(W), kept = () => (S.hmCbs()[DAY] || {}).lh || [], look = async () => { let h = ''; for (let i = 0; i < 3; i++) { h = th(S); await S.rest(60000); } return h; }, again = async (h, m) => { C.set(at(DAY, h, m)); S.hmClose(); open(S); await S.rest(60000); S.hmNight(Date.now(), true); return look(); };
    const a = await look(), k0 = J(kept()); mode = 'bad'; const b = await again(11, 0), k1 = J(kept()); G[0].st = 'inprogress'; G[1].st = 'inprogress'; const c = await again(14, 40);
    await T('1a eight in the morning, two games\' lines are there and three games have none on Real yet: the card, with the two and three to come (guard)', () => [kept().length === 2 && /^Christmas five /.test(txt(a)) && rows(a).filter(x => /no lines on Real yet/.test(x)).length === 3, [kept().length, txt(a).slice(0, 60), rows(a)]]);
    await T('1b at eleven the three have their lines and none passes: the card he has seen stands, with its two lines, under no number it hasn\'t', () => { const R = rows(b); return [/^Christmas lines /.test(txt(b)) && k1 === k0 && R.length === 5 && R.filter(x => /no line passes today's rule/.test(x)).length === 3 && /One line each from 2 of today's 5 NBA games/.test(txt(b)), [txt(b).slice(0, 200), k1 === k0]]; });
    await T('1c …its foot says what two lines are: "2 to come", never "All two is rare"', () => { const z = txt(b.slice(b.indexOf('<div class="z">'))); return [/^2 to come Count how many land\.(?: Today's combo|$)/.test(z), z]; });
    await T('1d …and with a game of it on it is the same card, not one that comes back', () => [/^Christmas lines /.test(txt(c)) && J(kept()) === k0, txt(c).slice(0, 120)]); }

  /* ---- 2 */
  { C.set(at(DAY, 11, 2)); const store = {}, [W, G] = five(), S = await tab(W, { store }); for (let i = 0; i < 2; i++) { S.hmRegions(); await S.rest(60000); } const e = S.hmCbs()[DAY] || {}, key = l => l.slice(0, 6).join('|'), both = (e.l || []).filter(l => (e.lh || []).some(x => key(x) === key(l))).length;
    W.sp.nba.G.forEach(g => { if (g.day === DAY) g.st = 'final'; }); C.set(at('2026-12-26', 9, 0)); const M = await tab(W, { store }), lt = String(M.hmRegions().lt), R = lt.split(/(?=<(?:button|div) class="hmu)/).slice(1).map(txt), L = M.hmLast(), one = R.filter(x => /(?:ended with [\d.]+(?:, on the line)?|play|yet)$/i.test(x)) /* (feedback batch, Dec 27 2026: "ended with 8", "8 over it" before) */;
    await T('2a the morning after: a line that was on the card and in the combo is there once, under the card', () => [both > 0 && L.combo && L.theme && one.length === L.theme.l.length + L.combo.l.length - both && new Set(one).size === one.length, [both, R]]);
    await T('2b the combo\'s own line still counts all its legs, and says how many of them stand above', () => { const x = R.find(y => /^The combo/.test(y)), n = L.combo.r.filter(y => y === 0 || y === 1).length; return [!!x && new RegExp(`of ${n} legs?\\b`).test(x) && new RegExp(both === L.combo.l.length ? 'all listed above' : `${both} listed above`).test(x), x]; });
    M.settings.themes = false; const lt2 = String(M.hmRegions().lt), R2 = lt2.split(/(?=<(?:button|div) class="hmu)/).slice(1).map(txt); M.settings.themes = true;
    await T('2c with the themes off the combo has all its rows and no such word (guard)', () => [R2.length === L.combo.l.length + 1 && !/above/.test(txt(lt2)), R2]); }

  /* ---- 3 (measured in Chrome, Inter 16 px: the whole words are 198 px, the short ones 109; the field beside Filter 155 px at 320, 195 at 360, 210 at 375, 225 at 390; with a filter on 19 less) */
  { const at0 = (w, ph) => { const win = { innerWidth: w, innerHeight: 800 }; const S = load0(['view', 'sxBarShow', 'sxBlank', 'cur', 'phoneApply', 'settings', 'setUi(v) { ui = v; }'], { settings: { phone: ph ? 'on' : 'off', apiKey: 'k' } }, { win }), u = mkUi(); S.setUi(u); S.view.open = true; S.phoneApply(); S.view.sx = S.sxBlank(); S.sxBarShow(); return u.sxIn.placeholder || 'Search any player or team'; };
    await T('3a the field says "Player or team" where the longer words would be cut: a phone under 380 px', () => { const a = [320, 344, 360, 375].map(w => at0(w, true)); return [a.every(x => x === 'Player or team'), a]; });
    await T('3b from 390 px on, and on a computer, the whole words (guard)', () => { const a = [...[390, 402, 430].map(w => at0(w, true)), at0(360, false), at0(1440, false)]; return [a.every(x => x === 'Search any player or team'), a]; }); }
  done();
})();
