// The visual review of 1.95.0 (its 23 findings): each fix in its own block, "1", "2" … by the finding's number. Every fixture is made up.
//   node tests/lab_visual_unit.js     (on another copy of the script: LV_FILE=C:/…/old.user.js — each block's own checks fail on the script before it)
require('./_script').always.noLead = 1; // (an NBA lead's own give-back is tests/v234_lead_back_unit.js's)
const { load, check, done } = require('./_script'), fs = require('fs'), path = require('path');
const FILE = process.env.LV_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const L = (names, store, opts) => load(names, store, { ...opts, file: FILE });
const T = async (name, f) => { let ok = false, d; try { [ok, d] = await f(); } catch (e) { d = String((e && e.stack) || e).slice(0, 400); } check(name, !!ok, d); };
const J = JSON.stringify, txt = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

/* the explorer's own world, and the esports year (tests/v279_esports_page_unit.js has the whole of it) */
const SX = () => { process.env.RP_FILE = FILE; return require('./_sx179'); };
const ES = async (sp, o = {}) => { const { world } = SX(), { feed, KEY } = require('./_feed'), { make } = require('./_es_world'), W = make({ sp, now: Date.now(), ...(o.make || {}) }), F = feed(W.ans, { lim: 5 }), src = SRC.replace(/BD_GAP = \d+/, 'BD_GAP = 25').replace(/BD_MIN = \d+/, 'BD_MIN = 4000').replace('SX_HOLD_MS = 10000', 'SX_HOLD_MS = 1500'), w = await world({ names: ['ES', 'BDL', 'sxLogHtml'], src, store: { settings: { insights: false, preload: false }, edge: { key: KEY } }, gm: q => { const h = F.gm(q); return h === undefined ? { abort() {} } : h; } }); const sel = (k, t, i) => (k === 't' ? { k, sp, id: W.eid(t.id), n: t.name, key: t.key, tid: W.eid(t.id) } : { k, sp, id: W.epid(t.id, W.P.get(t.id)[i].id), n: W.P.get(t.id)[i].n, key: t.key, tid: W.eid(t.id) }), full = async (x, q) => { await w.open(x, q); return w.till(r => r.m && !r.m.busy && !r.m.fill && r.m.ser && !(+r.m.ser.busy > 0) && !r.m.grow && !w.S.BDL.q.size && (r.m.pf || +r.m.ser.have >= +r.m.ser.want)); }; return { W, S: w.S, sel, full }; };

(async () => {
  /* ---- 2, 3, 4: the main screen's biggest card, the order inside a game, and the side a row opens on (a made-up NBA night) */
  {
    const { World, run, clock } = require('./_hm_world'), C = clock(Date.parse('2026-12-23T21:00:00Z')), NM = ['hmBoard', 'hmTook', 'hmHero', 'hmPickRows', 'hmPj', 'hmRowGo', 'view'];
    const W = World({ sports: { nba: { games: 8, sides: 16, per: 6, days: 40, lined: 7, tweak: ({ g, s, p, W: w }) => {
      const i = w.sp.nba.L.indexOf(s), k = g.k; if (g.st !== 'final') return null;
      if (i === 0 && p.j === 0 && k <= 11) return { out: true }; if (i === 0 && p.j === 1) return { m: k <= 11 ? 36 : 28, set: { reb: k <= 11 ? 12 + (k % 3) : 6 + (k % 3) } };
      if (i === 6 && p.j === 0 && k <= 11) return { out: true }; if (i === 6 && p.j === 9) return k <= 11 ? { m: 18, set: { pts: 9, reb: 0, ast: 0 } } : { m: 4, set: { pts: 0, reb: 0, ast: 0 } }; // (the end of the bench: nothing in 4 minutes, then nine a night)
      if (i === 8 && p.j === 1) return k <= 6 ? { m: 47 } : { out: true };
      return null; }, notes: [{ pid: 1000001, st: 'Out', body: 'Knee' }, { pid: 1000601, st: 'Out', body: 'Knee' }] } } });
    const S = await run(W, NM, { clock: C, settings: {}, opts: { file: FILE }, file: FILE }); S.show(); await S.rest(); const N = S.hmNight(Date.now(), true), h = N.hero, sid = i => String(W.sp.nba.L[i].id);
    await T('2a the biggest card never tells of somebody whose usual number is 0.0, nor of the end of the bench: the next side\'s own story takes it', () => [h.kind === 'out' && +h.t.usual.toFixed(1) > 0 && h.s.id === sid(0), [h.kind, h.s && h.s.id, h.t && [h.t.pid, h.t.k, h.t.usual, h.t.now]]]);
    await T('2b …while the combo still leaves alone the side it always left alone: no leg moves with the card', () => [h.cs && h.cs.s.id === sid(6), h.cs && h.cs.s && h.cs.s.id]);
    await T('3 inside a game, before it starts, who has fewer than five games behind the number stands after the rest, however big his minutes', () => { const g = N.up.find(x => [x.a.id, x.h.id].includes(sid(8))), R = S.hmPickRows(g, S.hmBoard(g)).rows.filter(r => r.own == null) /* (Real's lines first, ours after them, each by itself) */, few = R.map(r => r.V.length < 5), i = few.indexOf(true); return [i >= 0 && few.slice(i).every(Boolean) && R.slice(0, i).every((r, k) => !k || R[k - 1].m >= r.m - Math.max(1.5, 0.15 * R[k - 1].m)), R.map(r => [r.nm, r.V.length, r.m && Math.round(r.m)])]; });
    await T('4 a row that leans under opens a page set to under, one that leans over or neither way to over (a game\'s total too; a spread has no side)', () => { const seen = { u: [], o: [] }; for (const g of N.up) for (const r of S.hmBoard(g).rows) { if (r.long || (r.k === 't' && r.key === 'mar')) continue; const P = S.hmPj(r, g); if (!P) continue; S.hmRowGo(r); seen[P.lean === 'u' ? 'u' : 'o'].push(S.view.sx.side); } return [seen.u.length > 2 && seen.o.length > 2 && seen.u.every(x => x === 'u') && seen.o.every(x => x === 'o'), seen]; });
  }

  /* ---- 5: the head of a page on a phone (tests/_sx179.js's tab: a player, a team, a team whose game is on) */
  {
    const { tab, side } = SX(), w = await tab({ src: SRC, phone: true }), at = r => { const h = r.h, a = h.indexOf('class="sxrx'); return h.slice(a, h.indexOf('</div>', a)); };
    const r = await w.open(side('nba', true)), h = at(r), sp = [...h.matchAll(/<span>([^]*?)<\/span>/g)].map(m => txt(m[1])).filter(Boolean), t = sp.findIndex(x => /live now|\d:\d\d [AP]M/.test(x)), rec = sp.findIndex(x => /^\d+-\d+/.test(x));
    await T('5a a team\'s page on a phone: when it plays, or that it is on, stands before the record (what comes last goes first where there is no room)', () => [t >= 0 && rec > t, [sp, t, rec]]);
  }
  { // (what stands beside the name, by the room there is: 390 px leaves 186 for the name, the league and the time)
    const S = L(['sxHdFit', 'sxW', 'sxIW', 'sxNextCur', 'cur', 'setUi2(o) { Object.assign(sxUi, o); phoneIs = true; }'], {}), t = Date.now() + 60e3, day = Date.now() + 3 * 864e5, fit = (sp, nm, nw, nx) => { const [h, x, br] = S.sxHdFit({ sp }, nm, '', nw, nx, !!nx.live, sp.toUpperCase(), '<em class="sxlg">WHOLE</em>'); return `${/WHOLE/.test(h) ? 'word' : /class="sxlg i"/.test(h) ? `sign${(/<\/svg>([MWC]?)</.exec(h) || [])[1] || ''}` : h ? 'tag' : 'none'} | ${x}${br ? ' | under' : ''}`; };
    S.setUi2({ w: 356, iw: S.sxIW(), ph: true }); const w0 = S.sxW(), A = [fit('nba', 'Spurs', 'Thu 12:00 PM', { t }), fit('nba', 'Timberwolves', 'Thu 12:00 PM', { t: day }), fit('nba', 'Rockets', 'Thu 12:00 PM', { t }), fit('nba', 'Timberwolves', 'live now', { live: 1 }), fit('ncaam', 'Mavericks', 'live now', { live: 1 }), fit('ncaaf', 'Bulls', 'live now', { live: 1 }), fit('soccer', 'Nottingham Forest', 'live now', { live: 1 }), fit('ncaam', 'Golden Gophers', 'Sat 12:00 PM', { t: day })];
    await T('5b …and the league gives way first, by its sign (a college\'s with M, W or C, and never gone: Mavericks are two leagues\'), then the words get fewer: today its hour, later its day', () => [w0 === 356 && J(A.slice(0, 6)) === J(['sign | Thu 12:00 PM', 'none | Thu', 'sign | 12:00 PM', 'none | live', 'signM | live', 'signC | live now']), [w0, A]]);
    await T('5c a name that leaves no room for any of it has the words whole on a row under it, never none', () => [/^\S+ \| live now/.test(A[6]) && /^\S+ \| Sat 12:00 PM/.test(A[7]), A.slice(6)]);
    await T('5e a competition is said by its name whatever the hour of the next match, in fewer words of the day where it needs the room', () => { const c = (nm, nw, tt) => { const [h, x] = S.sxHdFit({ sp: 'soccer', ser: { lg: 'MLS' } }, nm, '', nw, { t: tt }, false, 'MLS', '<em class="sxlg">WHOLE MLS</em>'); return [/>[^<]*MLS<\/em>$/.test(h), x]; }; S.setUi2({ w: 292, iw: S.sxIW(), ph: true }); const B = [c('Harbor City SC', 'Sun 12:00 AM', t), c('Harbor City SC', 'Sat 7:30 PM', day), c('Kew', 'Sun 12:00 AM', t)]; S.setUi2({ w: 356, iw: S.sxIW(), ph: true }); return [B.every(x => x[0] && /[ap]m|^(?:Sat|Sun)/i.test(x[1])), B]; });
    S.cur.sport = 'nba'; S.cur.gameId = 5; S.cur.game = { id: 5, status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'A' }, homeTeam: { key: 'B' }, dateTime: new Date(t).toISOString() }; await T('5d the next game brings its start with it, which "today" is told by', () => { const n = S.sxNextCur('nba', '2', 'B'); return [Math.abs(n.t - t) < 1000, n]; });
  }
  /* ---- 6: why a number stands where it does, in words */
  {
    const S = L(['sxVrWhy', 'SX_VRV'], {}), one = (vk, mu, G) => (S.sxVrWhy('nba', 'x', { pid: '1' }, { vk, r0: 20, mu, va: 1, by: { opp: mu / 20 - 1 }, W: {} }, G, { label: vk === 'yds' ? 'Yards' : 'Points' }) || {}).t, K = Object.keys(S.SX_VRV), all = G => K.flatMap(k => [one(k, 16, G), one(k, 24, G)]).filter(Boolean), A = all({ opp: '9', r: { a: { id: 9, k: 'RIV' }, h: { id: 8, k: 'LAK' } } }), B = all({ opp: '9' });
    await T('6a a side that allows little of what is counted allows "fewer" of it, "less" of yards alone', () => [A.some(x => /^RIV allow fewer /.test(x)) && !A.concat(B).some(x => (/ less /.test(x) && !/yd|yard/i.test(x)) || (/ fewer /.test(x) && /yd|yard/i.test(x))), A]);
    await T('6b with no name for that side it is "the other side allows", never "opponent allow"; its letters are taken from the game itself', () => [B.some(x => /^the other side allows (?:more|fewer) /.test(x)) && !A.concat(B).some(x => /opponent allow/.test(x)), B]);
  }
  /* ---- 8: one word for the number from before the game */
  {
    const S = L(['hmPjHtml', 'setPj(f) { const o = hmPj; hmPj = f; return () => { hmPj = o; }; }'], {}), g = { id: '5', sp: 'nba', st: 1, t: Date.now() - 36e5, a: { id: '1', k: 'IND' }, h: { id: '2', k: 'CLE' } }, r = { k: 'p', sp: 'nba', gid: '5', pid: '9', tid: '1', key: 'pts', S: { kind: 'n', label: 'Points' }, lv: 20.5, line: 20.5, rl: 20.5, V: [] };
    const back = S.setPj(() => ({ v: 24.2, d: 3.7, lean: 'o', by: 'est', now: true, inG: true, was: 22.1, n: 10 })), h = S.hmPjHtml(r, g, { v: 12 }, '', {}); back();
    await T('8 a row in play says "before 22.1" whether that number stood here then or is worked out again (one said "was", the other "before"); only one that stood here is kept out of the log', () => [/<small class="wa">before 22\.1<\/small>/.test(h) && !/\bwas\b/.test(txt(h)), h]);
  }
  /* ---- 9: an esports page while its match is on (a made-up year: tests/_es_world.js) */
  {
    const U = await ES('lol', { make: { extra: [{ at: -1, a: 0, h: 2, more: { live: 1 } }] } }), t = U.W.T[0], a = await U.full(U.sel('t', t)), b = await U.full(U.sel('p', t, 0), { stat: 'kl' });
    await T('9 a team\'s and a player\'s page say that the match is on, as every other sport\'s does, with its map and the maps won where there is room', () => [/ vs \S+ · (?:live(?: now)?, )?Map \d, \d.\d /.test(b.t) && / live(?: now)? /.test(a.t), [a.t.slice(0, 200), b.t.slice(0, 200)]]);
  }
  /* ---- 11, 14, 18: a row of the main screen */
  const HR = L(['hmRowHtml', 'setPj(f) { const o = hmPj; hmPj = f; return () => { hmPj = o; }; }', 'setPhone(v, w) { phoneIs = v; window.innerWidth = w; }'], {}, { win: { innerWidth: 390, addEventListener() {} } }), HG = { id: '5', sp: 'nfl', st: 0, t: Date.now() + 36e5, a: { id: '1', k: 'BAY' }, h: { id: '2', k: 'GDN' } }, HRow = o => ({ k: 'p', sp: 'nfl', gid: '5', pid: '9', tid: '1', tk: 'BAY', key: 'pyd', S: { kind: 'n', label: 'Passing yards', short: 'PASS YDS' }, own: 240.5, line: 240.5, lv: 240.5, rl: null, V: Array.from({ length: 10 }, (_, i) => ({ v: 200 + i * 10, g: { k: i } })), r: { o: 5, u: 5, n: 10 }, nm: 'Joe Smith', pos: 'QB', ...o }); HR.setPhone(true, 390); HR.setPj(() => null);
  await T('11 "PASS YDS ours" is one line of its row: held together, the mark without its frame', () => { const h = HR.hmRowHtml(HRow(), HG), c = (/<small class="n1">([^]*?)<\/small>/.exec(h) || [])[1] || ''; return [/^PASS YDS/.test(c) && /ours/.test(c) && /\.hmr \.l \.n1\{white-space:nowrap/.test(SRC), h.slice(-500)]; });
  await T('14 a game\'s total is both sides\' own: "BAY @ GDN" is its name, no team\'s, and the other side isn\'t said again under it', () => { const h = HR.hmRowHtml(HRow({ k: 't', key: 'tot', pid: '2', tid: '2', nm: 'Garden', S: { kind: 'n', label: 'Game total', short: 'Total' }, own: null, line: 44.5, lv: 44.5, rl: 44.5 }), HG, { gm: true }); return [/<b>BAY @ GDN/.test(h) && !/(?:vs|at) (?:BAY|GDN)/.test(txt(h)), txt(h)]; });
  await T('18 a saved row\'s mark and its sport stay with the last word of the name', () => { const h = HR.hmRowHtml(HRow({ nm: 'Otto Morwood' }), HG, { sv: 1 }); return [/\w<span class="nwr">\u2060<i class="st">[^]*?<\/span><\/b>/.test(h) && !/\s<i class="st">/.test(h), h.slice(0, 900)]; });
  /* ---- 12: what a page in play says of tonight once */
  {
    const { world, man } = SX(), w = await world({ src: SRC, phone: true, names: ['sxLvNote'] }), m = { sp: 'nba', kind: 'n', line: 21.5, side: 'o', q: {}, st: { key: 'pts', label: 'Points', short: 'PTS' }, lv: { me: true, c: null }, tonight: { v: 19, s: 'on' } }, t = txt(w.S.sxLvNote(m)); void man;
    await T('12 the note under the tiles says when tonight counts, and not again how many he has (it stands over it)', () => [t === 'Tonight counts once past 21.5', t]);
  }
  { // (from its review: at a break and by the minute, no words of the moment beside the number)
    const S = L(['sxInLive', 'sxInB'], {}), m = { sp: 'nba', scp: '', st: { key: 'pts' }, gone: null }, F = (w, o = {}) => ({ kind: 'n', st: { key: 'pts' }, T: { v: 19, s: 'on' }, pj: { v: 27.4, live: true }, now: w && { w }, gr: { by: 17, add: 8.4, ex: 1 }, ...o }), say = (w, sh, o) => S.sxInLive(m, F(w, o), sh).join(' ');
    const A = [say('with 5:12 left in the 3rd'), say('with 5:12 left in the 3rd', 1), say('at half-time'), say('at half-time', 1), say('in the 67th minute', 1), say(null)];
    await T('12b the insight in play: the path with its clock while one runs, nothing of the moment at a break, and never what the player has', () => [J(A) === J(['On path to 27.4 with 5:12 left in the 3rd. Usually 17 by now, 8 more expected.', 'On path to 27.4, usually 17 by now, 8 more expected.', 'On path to 27.4. Usually 17 by now, 8 more expected.', 'On path to 27.4, usually 17 by now, 8 more expected.', 'On path to 27.4, usually 17 by now, 8 more expected.', 'On path to 27.4. Usually 17 by now, 8 more expected.']), A]);
    await T('12c …its number alone in bold', () => { const b = A.map(x => (/^<b>(On path to [^<]*)<\/b>/.exec(S.sxInB(x)) || [])[1]); return [b.every(x => /^On path to 27\.4\.?$/.test(x || '')), b]; });
  }
  /* ---- 15, 16: an esports page's games, by the map */
  {
    const U = await ES('lol'), t = U.W.T[0], r = await U.full(U.sel('p', t, 1), { stat: 'kl', part: 'm1' }), LT = (U.S.setPhone(false), U.S.sxLogHtml(r.m)), H = [...(/<thead>[^]*?<\/thead>/.exec(LT) || [''])[0].matchAll(/<th[^>]*>([^]*?)<\/th>/g)].map(m => txt(m[1]).toUpperCase()).filter(Boolean);
    await T('15 the game log of one map has the stat once: not in its own column and again among the others', () => [H.length > 3 && new Set(H).size === H.length && H.filter(x => /^K$|\bKILLS$/.test(x)).length === 1 && /KILLS$/.test(H[1]), H]);
    const w2 = r.h.indexOf('class="esl"'), e = r.h.indexOf('● a long map'), sv2 = r.h.indexOf('</svg>', w2);
    await T('16 what ● and ○ are stands right under the bars that carry them, once', () => [w2 > 0 && e > sv2 && !/<svg|<div class="sxcap(?! dim small">●)/.test(r.h.slice(sv2, e - 30).replace(/<svg[^>]*aria-hidden[^]*?<\/svg>/g, '')) && r.h.split('● a long map').length === 2, [w2, sv2, e, txt(r.h.slice(sv2, e)).slice(0, 200)]]);
  }
  /* ---- 19, 20, 22: small words of the main screen */
  {
    const { World, run, clock } = require('./_hm_world'), C = clock(Date.parse('2026-12-23T21:00:00Z')), W = World({ sports: { nfl: { games: 3, sides: 12, per: 6, days: 80, lined: 6, gap: k => k % 7 !== 0 }, nba: { games: 5, sides: 14, per: 3, days: 40, lined: 9, notes: [{ pid: 1000001, st: 'Out', body: 'Commissioner\'s exempt list' }, { pid: 1000002, st: 'Out', body: 'Knee' }] } } }), S = await run(W, ['hmQsOf', 'hmGames', 'hmRegions', 'view', 'hmBody'], { clock: C, settings: {}, opts: { file: FILE }, file: FILE }); S.show(); for (let i = 0; i < 4; i++) { S.hmRegions(); await S.rest(); }
    await T('19 the stats to pick from are whole words where they fit: "Receiving yards", not "REC YDS"', () => { const q = S.hmQsOf('nfl', S.hmGames('nfl')).map(x => x[2]); return [q.includes('Receiving yards') && !q.some(x => /YDS|^[A-Z]{6,}$/.test(x)) && q.includes('Tackles'), q]; });
    await T('20 a note kept to 24 letters ends at a word', () => { const h = Object.values(S.hmRegions()).map(String).find(x => /<small>commissioner/.test(x)) || '', t = (/<small>(commissioner[^<]*)/.exec(h) || [])[1]; return [!!t && /^commissioner(?:'|&#39;)s exempt(?: ·.*)?$/.test(t) && /<small>knee(?: ·[^<]*)?</.test(h), [t, h.length]]; });
    await T('20b …and one of 24 letters keeps its last word', () => { const L2 = ['Commissioner\'s exempt list', 'lower body, day to day xx', 'left knee ligament tear', 'left knee ligament tears', 'knee'].map(S.hmBody); return [J(L2) === J(['commissioner\'s exempt', 'lower body, day to day', 'left knee ligament tear', 'left knee ligament tears', 'knee']), L2]; });
    await T('22 the combo\'s record speaks of yellow only where a leg is yellow', () => { const q = SRC.match(/.{45}In yellow: heading the wrong way/g) || []; return [q.length === 2 && q.every(x => /class="(?:j am|am\\?")\/\.test\([^)]*\) \? ' In yellow/.test(x)), q]; /* (drawn both ways in tests/v304_combo_now_unit.js 2c2 and v305_combo_places_unit.js 2a) */ });
  }
  /* ---- 21: whose line a page came with, on a phone: under its number, as ours is, never the sixth box of the filters' row */
  {
    const { tab } = SX(), w = await tab({ src: SRC, phone: true, names: ['sxFiltHtml', 'sxLineHtml', 'sxOwnBk'] }), p = w.H[0], r = await w.open({ k: 'p', sp: 'nba', id: String(p.id), n: w.nm(p), key: 'LKP', tid: String(p.teamId), pos: p.position }, { stat: 'pts' }), m0 = r.m;
    const mk = (k, label, line) => ({ ...m0, ours: false, ownV: null, line, side: 'o', snaps: [{ k, label, v: 24.5 }, { k: 'l10', label: 'Avg L10', v: 26.5, x: 26.1 }] }), at = (k, label, line) => { const m = mk(k, label, line), f = w.S.sxFiltHtml(m), l = w.S.sxLineHtml(m); return { row: /Card|Real/.test(txt(f)), avg: /Avg L10/.test(txt(f)), under: (/class="sxso"[^>]*>([^<]*)</.exec(l) || [])[1] || '', back: txt((/<button class="sxob"[^>]*>[^<]*<\/button>/.exec(w.S.sxOwnBk(m)) || [''])[0]) }; };
    const A = [at('real', 'Real', 24.5), at('real', 'Real', 25.5), at('posted', 'Card', 24.5), at('posted', 'Card', 23.5)];
    await T('21a Real\'s line, or the card\'s, says whose it is under its number, and the filters\' row has the filters alone (averages by themselves are no row: the tiles say them)', () => [A.every(x => !x.row && !x.avg) && A[0].under === 'Real' && A[2].under === 'Card' && !A[0].back && !A[2].back, A]);
    await T('21b moved off it, the word is gone and the way back stands there, with its number', () => [!A[1].under && A[1].back === 'Real 24.5' && !A[3].under && A[3].back === 'Card 24.5', A]);
    w.S.setPhone(false); const d = txt(w.S.sxFiltHtml(mk('real', 'Real', 24.5))), l = w.S.sxLineHtml(mk('real', 'Real', 24.5)); w.S.setPhone(true); await T('21c (guard) on a desktop its chip stands where it stood, on a row of its own', () => [!/class="sxso"/.test(l), [d.slice(0, 80)]]);
  }
  /* ---- 23: an arrow that opens the rest of a setting's words */
  {
    const S = L(['chkFold', 'settingsHtml'], {}), h = S.settingsHtml(), B = [...h.matchAll(/<label class="chk">[^]*?<\/label>/g)].map(m => m[0]).filter(x => /class="lnk exb"/.test(x));
    await T('23 the arrow stays on the line of the last word before it: no break is allowed between them', () => [B.length > 5 && B.every(x => /<\/span>\u2060\u00a0\u2060<button class="lnk exb"/.test(x)), B.filter(x => !/\u2060\u00a0\u2060<button/.test(x)).slice(0, 2)]);
  }
  /* ---- 7: what is still to come on a saved line, beside what it needs (tests/v241_hold_exit_unit.js has the whole of it) */
  {
    const sc = require('./_script'), l0 = sc.load; sc.load = (n, ...a) => l0([...n, 'sxHxOf', 'sxSvAsk', 'sxSvWith', 'sxSvOf'], ...a); process.env.RP_FILE = FILE; const X = require('./_live_sum_world'), W = await X.world(), S = W.S, sp = 'nba', s = X.sim(sp, { seed: 4 }), z = X.cut(s, { per: 1, left: X.LG[sp].len }), p = X.squad(sp).find(x => x.pos === 'G'), E = []; z.game.status = 'scheduled'; W.at[sp] = z;
    for (const k of ['pts', 'reb', 'ast']) { W.set(X.selP(sp, p), { stat: k, part: 'full', win: 'l10' }); let m = null; for (let i = 0; i < 5; i++) { m = S.sxModel(); S.sxUi.m = m; S.sxNwGo(); if (!m.busy) break; await X.run(900); } const A = S.sxSvAsk(m), e = S.sxSvOf(m); if (e) for (const [v] of A.B) E.push({ ...S.sxSvWith(e, A, v, m), gm: { id: String(W.at[sp].game.id), t: Date.now() } }); }
    W.at[sp] = X.cut(s, { per: 2, left: 300 }); W.list(sp); W.row(sp); await X.run(1000); const R = E.map(e => S.sxHxOf(e)).filter(Boolean), t = R.flatMap(x => [...x.L, ...x.S]);
    await T('7 what is to come says "more expected", or "to come" where there is little room: never a bare "5.4 expected", which read as where he ends', () => [R.length > 2 && t.some(x => /\d more expected/.test(x)) && R.some(x => x.S.some(y => /\d to come/.test(y))) && !t.some(x => /\d expected/.test(x)), t.slice(0, 8)]);
  }

  done();
})();
