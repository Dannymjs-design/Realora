// 1.65.0 (d) — the game view between readings: the script's own scoring model now on the Spread and Total tiles (mdl*), Real's scoring run
// under the Spread head (runHtml) and who's pushing now on the Winner tile (push*). Made-up fixtures (the facts of Real's answers only).
//   node tests/v165d_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const NAMES = ['cur', 'view', 'settings', 'hoopsModel', 'goalsModel', 'ladSpread', 'ladTot', 'trackPick', 'tagBets', 'fracLeftRaw', 'goalCurve', 'frSee', 'predHtml', 'genLines', 'genPred', 'sgpBuild', 'supportOf',
  '~mdlKeep', '~mdlNow', '~mdlRec', '~pushSee', '~pushLight', '~pushHtml', '~runHtml', '~pushTile', '~pushMem', '~pushBoxSc', 'tileWords', '~foulGOn'];
const load = (store = {}) => load0(NAMES, { settings: { minConf: 60, learn: true, totalsHigh: false }, ...store }, FILE ? { file: FILE } : {});
// (1.69.0 (k): the model line shows only while it is 3+ points from the head's "on track for" — the user's "Yes go with the recommendation" —;
//  parts 1 and 2 check the model's own figures, so they load the script with that gate at 0, where it always shows: tests/v169k1_unit.js checks the gate itself)
const SRC_ALL = SRC.replace('const MDL_ON = 3, MDL_OFF = 2.5', 'const MDL_ON = 0, MDL_OFF = 0');
const loadAll = (store = {}) => load0(NAMES, { settings: { minConf: 60, learn: true, totalsHigh: false }, ...store }, { src: SRC_ALL });
const mdlNew = SRC_ALL !== SRC; // (the copy has 1.69.0 (k)'s words: "scoring model now: DUKE by 9.5 — 3.4 under on track")
const tryV = f => { try { return f(); } catch (e) { return { err: String((e && e.message) || e).slice(0, 200) }; } };
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').replace(/ \)/g, ')').trim();
const near = (x, y, e) => Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= e;
const realNow = Date.now;

// ── fixtures: Campbell @ Duke (men's college), a Real /stats answer's shapes ───────────────────────────────────────────────────────────────
const A = 2097, H = 150, GID = 401909570, names = { a: ['CAMP', 'Campbell'], h: ['DUKE', 'Duke'] };
const sched = (rows, season = 2027) => rows.map(([us, them], i) => ({ g: 300 + i, s: season, sc: `${Math.max(us, them)}-${Math.min(us, them)}`, o: us > them ? 'W' : 'L', opp: 70 + i, v: i % 2 ? 'vs' : '@', d: 'x' }));
const campG = [[70, 75], [66, 80], [72, 68], [61, 77], [69, 74], [75, 70], [64, 79], [70, 72]], dukeG = [[85, 60], [90, 66], [78, 70], [88, 62], [80, 71], [92, 58], [76, 74], [84, 65]];
// three games' timelines on file, scoring back-loaded (the 2nd half more): tl[k] = [away, home] after k sixteenths
const tl = (A0, H0) => Array.from({ length: 17 }, (_, k) => { const s = Math.pow(k / 16, 1.12); return [Math.round(A0 * s), Math.round(H0 * s)]; });
const sums = { 9001: { tl: tl(70, 80), lab: ['1st', '2nd'] }, 9002: { tl: tl(66, 74), lab: ['1st', '2nd'] }, 9003: { tl: tl(72, 85), lab: ['1st', '2nd'] } };
const game = (per, m, s, a, h, o = {}) => ({ id: GID, sport: 'ncaam', season: 2027, seasonType: 'regular', status: 'inprogress', isClosed: false, period: per, periodName: per === 1 ? '1st Half' : '2nd Half', timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: A, homeTeamId: H, awayTeam: { key: 'CAMP', name: 'Campbell' }, homeTeam: { key: 'DUKE', name: 'Duke' }, dateTime: new Date(realNow() - 90 * 60000).toISOString(), ...o });
const dOf = g => ({ game: g, teamIds: [A, H], live: !!g && g.status === 'inprogress', flow: { sched: { [A]: sched(campG), [H]: sched(dukeG) }, sums }, teamFeeds: [] });
// the reading made at 46-57 with 11:28 left in the 2nd half, on track then for DUKE +12.9
const reading = (S, o = {}) => ({ sport: 'ncaam', label: 'CAMP @ DUKE', kind: 'live', at: realNow() - 20 * 60000, ver: '1.65.0', names, tb: 85, frac: 0.287, fracRaw: 0.287, live: { away: 46, home: 57, period: '2', clock: '11:28' },
  pred: { projected_points: { away: 63.6, home: 76.5 }, winner: { team: 'DUKE', win_probability: 92 }, team_picks: [], player_props: [] }, ...o });
const onScreen = (S, g, preds) => { Object.assign(S.cur, { sport: 'ncaam', key: `ncaam:${GID}`, gameId: GID, game: g, gameAt: realNow(), watch: { id: GID, sport: 'ncaam' }, preds, data: preds.live || preds.pre, phase: 'done', liveBox: [], liveTeamBox: [], liveInjuries: [], livePeriods: [{ label: '1st', sequence: 1, awayTeamScore: 29, homeTeamScore: 42 }, { label: '2nd', sequence: 2, awayTeamScore: g.awayTeamScore - 29, homeTeamScore: g.homeTeamScore - 42 }], boxAt: realNow(), boxMom: null }); };
const lineOf = (html, cls) => { const m = new RegExp(`<div class="lw ${cls}"[^>]*>([\\s\\S]*?)</div>`).exec(String(html || '')); return m ? strip(m[1]) : ''; };
const headOf = html => { const m = /<div class="tpj lhd">([\s\S]*?)<\/div>/.exec(String(html || '')); return m ? strip(m[1]) : ''; };

// ════ 1. the script's own scoring model between readings ═════════════════════════════════════════════════════════════════════════════════
{
  const S = loadAll();
  const g = game(2, 8, 58, 53, 60), d = dOf(g), M = S.hoopsModel(d, 'ncaam');
  const mk = tryV(() => S.mdlKeep(M, 'ncaam'));
  check('1a: a basketball reading keeps the model\'s inputs — each side\'s pre-game rate and the scoring shape (mk)', !!mk && !mk.err && mk.s === 'h' && near(mk.a, M.pre.a, 0.001) && near(mk.h, M.pre.h, 0.001) && Array.isArray(mk.g) && mk.g.length === 17 && mk.n === 3, mk);
  const now = tryV(() => S.mdlNow({ sport: 'ncaam', at: 1, mk }, g, 'ncaam'));
  check('1b: worked again from the score and the clock now, it is hoopsModel\'s own in-game step to the tenth (DUKE ahead, the 2nd half\'s rate)', !!now && !now.err && near(now.a, M.live.a, 0.05) && near(now.h, M.live.h, 0.05) && near(now.final, M.live.final, 0.1), { now, live: M.live && { a: M.live.a, h: M.live.h, final: M.live.final } });
  const g2 = game(2, 2, 0, 70, 66), d2 = dOf(g2), M2 = S.hoopsModel(d2, 'ncaam'), now2 = tryV(() => S.mdlNow({ sport: 'ncaam', at: 2, mk }, g2, 'ncaam'));
  check('1c: …and at any later moment of the game (CAMP up 4 with 2:00 left) the same', !!now2 && !now2.err && near(now2.h - now2.a, M2.live.h - M2.live.a, 0.1) && near(now2.final, M2.live.final, 0.1), [now2, M2.live && M2.live.final]);
  check('1d: (guard) no inputs kept (a reading from before 1.65.0), another sport, a game not in play — no model', [tryV(() => S.mdlNow({ sport: 'ncaam', at: 3 }, g, 'ncaam')), tryV(() => S.mdlNow({ sport: 'nhl', at: 4, mk: { v: 1, s: 'h', a: 3, h: 3 } }, { ...g, sport: 'nhl' }, 'nhl')), tryV(() => S.mdlNow({ sport: 'ncaam', at: 5, mk }, { ...g, status: 'final', isClosed: true }, 'ncaam'))].every(x => x == null || (x && x.err)));
  // soccer: goalsModel's own step from the kept rates, with tonight's xG and a red card in the box on screen
  const ss = (scores, home) => scores.map(([us, them], i) => ({ g: 100 + i, s: 2026, sc: `${Math.max(us, them)}-${Math.min(us, them)}`, o: us > them ? 'W' : us < them ? 'L' : 'D', opp: 50 + i, v: home(i) ? 'vs' : '@', d: 'x' }));
  const ata = [[2, 1], [1, 1], [3, 0], [1, 2], [2, 0], [1, 1], [2, 2], [0, 1], [3, 1], [2, 1], [1, 0], [1, 2]], lec = [[0, 1], [1, 1], [1, 2], [0, 2], [2, 1], [1, 1], [0, 0], [1, 3], [1, 2], [2, 2], [0, 1], [1, 1]];
  const tb = [{ teamId: 1, statValues: [{ label: 'xG', value: '1.35' }, { label: 'red', value: '0' }, { label: 'sot', value: '5' }, { label: 'chance', value: '11' }] }, { teamId: 2, statValues: [{ label: 'xG', value: '0.40' }, { label: 'red', value: '1' }, { label: 'sot', value: '1' }, { label: 'chance', value: '4' }] }];
  const sg = { id: 61698, sport: 'soccer', season: 2026, awayTeamId: 1, homeTeamId: 2, status: 'inprogress', period: 2, periodName: '2nd Half', timeRemainingMinutes: 62, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 0 };
  const ds = { game: sg, teamIds: [1, 2], live: true, deep: {}, extra: {}, flow: { sched: { 1: ss(ata, i => i % 2 === 0), 2: ss(lec, i => i % 2 === 1) }, sums: {} }, stats: { gameBoxScore: { teamBoxScores: tb } } };
  const SM = S.goalsModel(ds), smk = tryV(() => S.mdlKeep(SM, 'soccer'));
  Object.assign(S.cur, { liveTeamBox: tb, key: 'soccer:61698', boxAt: 77 });
  const sn = tryV(() => S.mdlNow({ sport: 'soccer', at: 6, mk: smk }, sg, 'soccer'));
  check('1e: soccer keeps each side\'s rate, and worked again with tonight\'s xG and red card it is goalsModel\'s own in-game step', !!smk && smk.s === 's' && !!sn && !sn.err && near(sn.a, SM.live.a, 0.01) && near(sn.h, SM.live.h, 0.01) && near(sn.final, SM.live.final, 0.01), [smk, sn, SM.live && SM.live.final]);
  check('1f: a reading keeps them when it is saved (run(): out.mk from the model its SCORING MODEL section worked out)', /const mk = mdlKeep\(data\.model, sport\); if \(mk\) out\.mk = mk;/.test(SRC));
  // (review D2) the last minute: the share played to the second (fracLeft's 3% floor held the model at the 1:12 value to the buzzer)
  {
    const recE = reading(S, { mk }), atE = [[1, 12], [0, 30], [0, 4]].map(([m0, s0]) => { const gE = game(2, m0, s0, 66, 70); onScreen(S, gE, { pre: null, live: recE, half: null, live2: null }); S.cur.boxAt = realNow() + m0 * 60 + s0; const to = tryV(() => S.ladTot(recE)), M0 = tryV(() => S.mdlNow(recE, gE, 'ncaam')), fg = +(tryV(() => S.foulGOn(recE, gE)) || {}).E || 0 /* (1.70.0 (a): the foul game's measured points, late in a 3–10 point game, carried by the model's figure as by the head's) */, ln = lineOf(to && to.html, 'lmdl'), v = +((/^scoring model now: ([\d.]+)/.exec(ln) || [])[1]); const lt = /<div class="lw lmdl"[^>]*>scoring model now: <span class="lt" data-s="(\d+)" data-h="([-\d.e]+)" data-m="([-\d.e]+)"/.exec(String(to && to.html)); return { v, ot: M0 && !M0.err ? +M0.ot : NaN, fg, lt: lt ? { s: +lt[1], h: +lt[2], m: +lt[3] } : null, ln }; });
    check('1h: the last minute — the model\'s total runs down with the clock: 0:30 left at 66-70 within two and a half points of 136, the overtime share and the foul game\'s measured points (1.70.0 (a)) (half a minute\'s scoring), 0:04 within half a point; never frozen at the 1:12 figure',
      atE.every(x => Number.isFinite(x.v) && Number.isFinite(x.ot)) && atE[0].v > atE[1].v + 0.5 && atE[1].v - (136 + atE[1].ot + atE[1].fg) <= 2.5 && atE[2].v - (136 + atE[2].ot + atE[2].fg) <= 0.5 && atE[2].v >= 136, atE);
    check('1i: …and the overtime share is held as the clock ticks (only the regulation rest slides — no saw-tooth at each redraw): the ticker\'s base at 0:04 is the score and the overtime share (its sliding rest the regulation\'s and the foul game\'s)', !!atE[2].lt && atE[2].lt.s === 4 && near(atE[2].lt.h, 136 + atE[2].ot, 0.01) && atE[2].lt.m >= 0 && atE[2].lt.m - atE[2].fg < 0.5, atE[2]);
  }
  // (1g: what the requests to Claude and Edge actually carry — section 6, with a reading that keeps them)
}

// ════ 2. the Spread and Total tiles say it ════════════════════════════════════════════════════════════════════════════════════════════════
{
  const S = loadAll();
  const g = game(2, 8, 58, 53, 60), M = S.hoopsModel(dOf(g), 'ncaam'), mk = tryV(() => S.mdlKeep(M, 'ncaam'));
  const rec = reading(S, { mk: mk && !mk.err ? mk : undefined }), old = reading(S);
  onScreen(S, g, { pre: null, live: rec, half: null, live2: null });
  const sp = tryV(() => S.ladSpread(rec, null, null)), to = tryV(() => S.ladTot(rec));
  const sl = lineOf(sp && sp.html, 'lmdl'), tl0 = lineOf(to && to.html, 'lmdl');
  const mm = M.live.h - M.live.a, mt = M.live.final;
  // (1.69.0 (k): a margin in words as Results writes it — "DUKE by 9.5" — and the model line said against the head: "— 3.4 under on track", no bracket; the user's "Yes go with the recommendation"; it was "DUKE +9.5 (the reading: DUKE +12.9)")
  const fmt = v => (mdlNew ? (+Math.abs(v).toFixed(1) === 0 ? 'level' : `${v > 0 ? 'DUKE' : 'CAMP'} by ${Math.abs(v).toFixed(1)}`) : `DUKE ${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`);
  // (1.70.12 (s) moved this pin: the tile's big figure is the Settled one, and the model line's gap is measured against the raw number
  //  beside it and named so — "— 3.5 over raw"; 1.70.10 and before: "— 3.5 over on track". Either word passes; the figure is checked as before)
  const gapOk = (line, model, onTxt) => { const m = /— ([\d.]+) (over|under) (?:on track|raw)$/.exec(line), on = +onTxt; return !!m && Number.isFinite(on) && Math.abs(+m[1] - Math.abs(model - on)) <= 0.11 && m[2] === (model > on ? 'over' : 'under') && !/\(the reading/.test(line); };
  check('2a: the Spread tile in play: "scoring model now: DUKE by X" — the model\'s margin from the head\'s side, worked from 53-60 with 8:58 left', sl.startsWith(`scoring model now: ${fmt(mm)}`), sl || sp);
  const hd = headOf(sp && sp.html), onT = (/on track for (DUKE by [\d.]+|CAMP by [\d.]+|level|DUKE [+−][\d.]+)/.exec(hd) || [])[1], onV = onT == null ? NaN : onT === 'level' ? 0 : /^CAMP/.test(onT) ? -+onT.replace(/^CAMP by /, '') : +onT.replace(/^DUKE (by )?\+?/, '').replace('−', '-');
  check('2b: …against the reading\'s own figure — the head\'s "on track for": how far over or under it, to the digit, and no bracket', !!onT && gapOk(sl, mm, onV), [hd, sl]); // (1.66.0 (b) review: college basketball's rest is learnt from the game — the hover says so)
  // (1.70.0 (a), B: with 8:58 left the foul game still to come is in the head's on-track total — and, like for like, in the model's figure: pa + ph, foulGOn's)
  const fgB = typeof S.foulGOn === 'function' ? tryV(() => S.foulGOn(rec, g)) : null, mtB = mt + (fgB && !fgB.err && fgB.hs ? (+fgB.pa || 0) + (+fgB.ph || 0) : 0);
  check('2c: the Total tile: "scoring model now: T — X over / under on track" — the model\'s total with the chance of overtime (and the foul game still to come, 1.70.0 (a)), against the head\'s on-track total', tl0.startsWith(`scoring model now: ${mtB.toFixed(1)}`) && (() => { const t = (/on track for ([\d.]+)/.exec(headOf(to && to.html)) || [])[1]; return !!t && gapOk(tl0, mtB, t); })(), [tl0, headOf(to && to.html), mt, mtB]);
  // (1.69.0 (k): the model's figure and its distance from the head ride the clock — a margin .lt and a 'gap' .lt that takes the line away under 2.5)
  check('2d: the model\'s figure and its distance from the head ride the head\'s ticking clock (a .lt each, the head\'s seconds and score) — never a high / low / avg on a tile', (() => { const m = /<div class="lw lmdl"[\s\S]*?<\/div>/.exec(String(sp && sp.html)); const h = m ? m[0] : ''; const lts = [...h.matchAll(/<span class="lt" data-s="(\d+)" data-h="([-\d.]+)" data-m="([-\d.e]+)" data-k="margin" data-w="DUKE" data-t="1">/g)], gp = [...h.matchAll(/<span class="lt" data-s="(\d+)" data-h="([-\d.e]+)" data-m="([-\d.e]+)" data-k="gap" data-t="1" data-gh="[\d.]+"/g)]; return lts.length === 1 && gp.length === 1 && +lts[0][1] === 538 && +lts[0][2] === 7 && +gp[0][1] === 538 && !/high|low|avg/i.test(strip(h)); })(), sp && sp.html && (/<div class="lw lmdl"[\s\S]*?<\/div>/.exec(sp.html) || [''])[0]);
  // pricing is the reading's alone: the tile's lines and chances as without the model
  // (1.84.25 moved this pin: how wide a college margin still is goes by how far apart the two sides were before the game, and an in-play reading holds that in the model's kept rates — marWho. That one look-up is taken out here for both draws; the line, the head and every chance else are the reading's alone)
  const WHO = "rec.mk && (rec.live || (rec.kind && rec.kind !== 'pre')) ? rec.mk : null", Sg = SRC_ALL.includes(WHO) ? load0(NAMES, { settings: { minConf: 60, learn: true, totalsHigh: false } }, { src: SRC_ALL.replace(WHO, 'null') }) : S;
  onScreen(Sg, g, { pre: null, live: rec, half: null, live2: null }); const spG = tryV(() => Sg.ladSpread(rec, null, null)), toG = tryV(() => Sg.ladTot(rec));
  onScreen(Sg, g, { pre: null, live: old, half: null, live2: null }); const spO = tryV(() => Sg.ladSpread(old, null, null)), toO = tryV(() => Sg.ladTot(old));
  onScreen(S, g, { pre: null, live: old, half: null, live2: null });
  const sp0 = tryV(() => S.ladSpread(old, null, null)), to0 = tryV(() => S.ladTot(old));
  const rows = h => strip(String(h || '').replace(/<div class="lw lmdl"[\s\S]*?<\/div>/, ''));
  check('2e: (guard) display only: every line and chance on both tiles is what it is with no model held', !!spO && !!spG && rows(spG.html).length > 40 && rows(spG.html) === rows(spO.html) && rows(toG.html) === rows(toO.html), [rows(spG && spG.html), rows(spO && spO.html)]);
  check('2f: (guard) a reading made before 1.65.0 (no inputs kept): no model line on either tile', !/scoring model now/.test(String(sp0 && sp0.html) + String(to0 && to0.html)));
  // a newer reading without the inputs: the newest one that kept them is used
  onScreen(S, g, { pre: { ...rec, kind: 'pre', live: null, at: rec.at - 3600e3 }, live: old, half: null, live2: null });
  const sp1 = tryV(() => S.ladSpread(old, null, null));
  check('2g: the newest reading kept none (an older version made it): the game\'s earlier reading\'s inputs serve', /scoring model now: DUKE/.test(strip(sp1 && sp1.html)), strip(sp1 && sp1.html).slice(0, 200));
  // at the final, and the hockey tile
  onScreen(S, { ...g, status: 'final', isClosed: true }, { pre: null, live: rec, half: null, live2: null });
  check('2h: (guard) at the final the tiles list nothing in play — no model line', !/scoring model now/.test(String(tryV(() => S.ladSpread(rec, null, null))?.html || '')));
  // a redraw while the clock runs: the model line's figures tick (as the head's), so the tile's words for the update's glow leave it out
  const el = (txt, kids = {}) => ({ textContent: txt, querySelector: q => kids[q] || null });
  const tileOf = (md, row = 'DUKE −6.5 71%') => { const h0 = el(' · 8:58 left · on track for DUKE +12.9'), m0 = el(md); return el('', { '.v': el(`DUKE up 7${h0.textContent}${md}${row}`, { '.tpj': h0, '.lmdl': m0 }) }); };
  const w1 = tryV(() => S.tileWords(tileOf('scoring model now: DUKE by 9.5 — 3.4 under on track'))), w2 = tryV(() => S.tileWords(tileOf('scoring model now: DUKE by 9.4 — 3.4 under on track'))); // (1.69.0 (k)'s words)
  check('2i: a redraw whose only change is the model line\'s ticking figures never glows the tile (tileWords leaves the line out, as the head)', typeof w1 === 'string' && w1 === w2, [w1, w2]);
  check('2j: (guard) a line\'s chance that moved still does', tryV(() => S.tileWords(tileOf('scoring model now: DUKE by 9.5 — 3.4 under on track', 'DUKE −6.5 64%'))) !== w1);
}

// ════ 3. Real's scoring run under the Spread head ═══════════════════════════════════════════════════════════════════════════════════════════
{
  const S = load();
  const st = (run, a, h) => ({ stats: { activeRun: run, injuries: [], differential: { scrubFrames: a == null ? [] : [{ x: '0.525', awayScore: a - 4, homeScore: h }, { x: '0.550', awayScore: a, homeScore: h }] } }, gameBoxScore: { teamBoxScores: [], periods: [] }, playerBoxScores: [] }); // (the box's own score: its last frame)
  const rec = reading(S, { frac: 0.5, fracRaw: 0.5, live: { away: 29, home: 42, period: '2', clock: '20:00' }, pred: { projected_points: { away: 61, home: 80 }, winner: { team: 'DUKE', win_probability: 95 }, team_picks: [], player_props: [] } });
  const g = game(2, 18, 20, 37, 42); onScreen(S, g, { pre: null, live: rec, half: null, live2: null });
  tryV(() => S.pushSee({ id: GID, sport: 'ncaam' }, st({ away: 8, home: 0, timeElapsed: 116, timeElapsedDisplay: ' in last 1:56' }, 37, 42)));
  const r1 = lineOf(tryV(() => S.ladSpread(rec, null, null))?.html, 'lrun');
  check('3a: Campbell\'s 8-0 run to open the 2nd half (Real\'s activeRun on the box read): "CAMP on an 8-0 run in the last 1:56" under the Spread head', r1 === 'CAMP on an 8-0 run in the last 1:56', r1);
  S.cur.game = game(2, 17, 50, 39, 42);
  const r2 = lineOf(tryV(() => S.ladSpread(rec, null, null))?.html, 'lrun');
  check('3b: Campbell scores again before Real\'s next read: its points added on, its time left out ("on a 10-0 run")', r2 === 'CAMP on a 10-0 run', r2);
  S.cur.game = game(2, 17, 30, 39, 44);
  const r3 = lineOf(tryV(() => S.ladSpread(rec, null, null))?.html, 'lrun');
  check('3c: (guard) Duke answers: nothing until Real\'s next read says whether the run goes on', r3 === '', r3);
  tryV(() => S.pushLight({ ...game(2, 17, 30, 39, 44), activeRun: { away: 10, home: 2, timeElapsed: 160 } }, 'ncaam', realNow()));
  const r4 = lineOf(tryV(() => S.ladSpread(rec, null, null))?.html, 'lrun');
  check('3d: Real\'s /light (the live check) still has it as a run — 10-2, the other side\'s basket in it, as Real counts a run', r4 === 'CAMP on a 10-2 run in the last 2:40', r4);
  tryV(() => S.pushSee({ id: GID, sport: 'ncaam' }, st(null)));
  check('3e: (guard) Real\'s next read has no run: the line goes', lineOf(tryV(() => S.ladSpread(rec, null, null))?.html, 'lrun') === '');
  tryV(() => S.pushSee({ id: GID, sport: 'ncaam' }, st({ away: 0, home: 11, timeElapsed: 200 }, 39, 44)));
  const was = Date.now; Date.now = () => realNow() + 80000;
  const r5 = lineOf(tryV(() => S.ladSpread(rec, null, null))?.html, 'lrun'); Date.now = was;
  check('3f: (guard) a run read over 75 s ago (no read since) is not shown', r5 === '', r5);
  const r6 = lineOf(tryV(() => S.ladSpread(rec, null, null))?.html, 'lrun');
  check('3g: "DUKE on an 11-0 run" — the article for eleven, the home side\'s run', r6 === 'DUKE on an 11-0 run in the last 3:20', r6);
  check('3h: the box read (readLiveBox) and the live check\'s /light read hand Real\'s run over — no read of their own', /if \(st\) pushSee\(watch, st, boxAt\);/.test(SRC) && /pushLight\(game, watch\.sport, askedAt\);/.test(SRC));
  // never another game's run, never kept
  const keys0 = Object.keys(S.store).sort().join(',');
  tryV(() => S.pushSee({ id: 999, sport: 'ncaam' }, st({ away: 9, home: 0, timeElapsed: 60 })));
  check('3i: (guard) a box of a game not on screen is never taken, and nothing of it goes into storage', !(tryV(() => S.pushMem)?.has?.('ncaam:999')) && Object.keys(S.store).sort().join(',') === keys0);
  // hockey: Real's activeRun lags its goals and comes only now and then — no run line
  const hk = tryV(() => S.runHtml('nhl', { ...g, sport: 'nhl' }, 'NYR', 'NJD'));
  check('3j: (guard) hockey: no run line (Real\'s hockey run comes only now and then and lags its goals)', hk === '' || (hk && hk.err));
  // (review D1) the run's score is the box's own — the score that /stats answer was of — never the panel's when it lands (Real's store and
  // its box differ by a basket often: CAMP @ DUKE's snapshots)
  const S2 = load(), runAt = (S0, a, h) => { S0.cur.game = game(2, 18, 0, a, h); return lineOf(tryV(() => S0.ladSpread(rec, null, null))?.html, 'lrun'); };
  onScreen(S2, game(2, 18, 20, 35, 42), { pre: null, live: rec, half: null, live2: null }); // (the store one basket behind the box)
  tryV(() => S2.pushSee({ id: GID, sport: 'ncaam' }, st({ away: 8, home: 0, timeElapsed: 116 }, 37, 42)));
  const k1 = lineOf(tryV(() => S2.ladSpread(rec, null, null))?.html, 'lrun'), k2 = runAt(S2, 37, 42);
  check('3k: the store a basket behind the box when it lands (35-42, the box 37-42, CAMP 8-0): Real\'s figure as read, and once the store catches up still "an 8-0 run" — never the basket counted twice', k1 === 'CAMP on an 8-0 run in the last 1:56' && k2 === 'CAMP on an 8-0 run in the last 1:56', [k1, k2]);
  const S3 = load(); onScreen(S3, game(2, 18, 0, 37, 44), { pre: null, live: rec, half: null, live2: null }); // (the store already has DUKE's basket)
  tryV(() => S3.pushSee({ id: GID, sport: 'ncaam' }, st({ away: 8, home: 0, timeElapsed: 116 }, 37, 42)));
  const k3 = lineOf(tryV(() => S3.ladSpread(rec, null, null))?.html, 'lrun'), k4 = runAt(S3, 37, 42);
  check('3l: the store ahead of the box (37-44 when the box of 37-42 says CAMP 8-0): DUKE has answered by the head\'s own score — no run line; at the box\'s own score it shows', k3 === '' && k4 === 'CAMP on an 8-0 run in the last 1:56', [k3, k4]);
  const sc = (fr, rows) => tryV(() => S2.pushBoxSc({ stats: { differential: { scrubFrames: fr } }, gameBoxScore: { periods: rows } }));
  const b1 = sc([{ x: '0.775', awayScore: 51, homeScore: 60 }, { x: '0.800', awayScore: 54, homeScore: 60 }], [{ label: '1st', awayTeamScore: 29, homeTeamScore: 42 }, { label: '2nd', awayTeamScore: 24, homeTeamScore: 18 }]);
  const b2 = sc([{ x: '0.583', awayScore: 69, homeScore: 70 }, { x: '0.563', awayScore: 69, homeScore: 70 }], [{ label: '1st', awayTeamScore: 30, homeTeamScore: 28 }, { label: '2nd', awayTeamScore: 39, homeTeamScore: 44 }, { label: '3rd', awayTeamScore: null, homeTeamScore: null }]);
  const b3 = sc([], [{ label: '1st', awayTeamScore: 29, homeTeamScore: 42 }]), b4 = sc(undefined, []);
  check('3m: the box\'s own score: its newest frame and its rows added up, each side the higher (college rows lag their frames, the NBA\'s frames their rows); rows alone; neither — none (nothing added since)', JSON.stringify([b1, b2, b3, b4]) === JSON.stringify([[54, 60], [69, 72], [29, 42], null]), [b1, b2, b3, b4]);
  const S4 = load(); onScreen(S4, game(2, 18, 20, 35, 42), { pre: null, live: rec, half: null, live2: null });
  tryV(() => S4.pushSee({ id: GID, sport: 'ncaam' }, st({ away: 8, home: 0, timeElapsed: 116 })));
  const k5 = runAt(S4, 39, 42);
  check('3n: a box with no score of its own: Real\'s figure as read, nothing added on', k5 === 'CAMP on an 8-0 run in the last 1:56', k5);
}

// ════ 4. who's pushing now on the Winner tile ══════════════════════════════════════════════════════════════════════════════════════════════
{ // hockey: Real's momentum line and the shots on goal the box reads saw over the last 10 minutes — NYR @ NJD, P3 15:35, NJD up 2-0
  const S = load(), NA = 3, NH = 1, NID = 2026020539;
  const hg = (per, m, s, a, h, o = {}) => ({ id: NID, sport: 'nhl', status: 'inprogress', isClosed: false, period: per, periodName: ['1st', '2nd', '3rd'][per - 1], timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: NA, homeTeamId: NH, awayTeam: { key: 'NYR' }, homeTeam: { key: 'NJD' }, ...o });
  // the momentum line: a point a minute of regulation (x its share of 60), y > 0 the home side on top; NYR on top in the last ten
  const mo = upto => Array.from({ length: upto + 1 }, (_, k) => ({ x: (k / 60).toFixed(3), y: k > upto - 10 ? (k % 3 ? -0.4 : 0) : 0.2 }));
  const box = (sa, sh) => ({ stats: { injuries: [], momentum: { momentum: mo(45), scrubFrames: [] } }, gameBoxScore: { teamBoxScores: [{ teamId: NH, statValues: [{ label: 'sog', value: String(sh) }, { label: 'hits', value: '9' }] }, { teamId: NA, statValues: [{ label: 'sog', value: String(sa) }, { label: 'hits', value: '7' }] }], periods: [] }, playerBoxScores: [] });
  Object.assign(S.cur, { sport: 'nhl', key: `nhl:${NID}`, game: hg(2, 6, 0, 0, 2), watch: { id: NID, sport: 'nhl' } }); // 34:00 played
  tryV(() => S.pushSee({ id: NID, sport: 'nhl' }, box(14, 15), realNow() - 60000));
  S.cur.game = hg(2, 2, 0, 0, 2); tryV(() => S.pushSee({ id: NID, sport: 'nhl' }, box(18, 15), realNow() - 40000));
  S.cur.game = hg(3, 15, 35, 0, 2); tryV(() => S.pushSee({ id: NID, sport: 'nhl' }, box(23, 17), realNow()));
  const P = strip(tryV(() => S.pushHtml('nhl', S.cur.game, 'NYR', 'NJD')));
  check('4a: NYR @ NJD at P3 15:35 (NJD 98% now): "Real\'s momentum: NYR on top the last 10 min · shots NYR 9 – NJD 2"', P === "Real's momentum: NYR on top the last 10 min NJD NYR · shots NYR 9 – NJD 2" /* (1.70.7 F32: the momentum line's keys at its ends — the home side's, NJD, at its top) */, P);
  const tile = '<div class="tile"><div class="k">Winner</div><div class="v">NJD <span class="g-a">98%</span> <span class="dim small">now</span><div class="ts">read at 0-2: NJD 90%</div></div><div class="bar g-a"><i style="width:98%"></i></div></div>';
  const T2 = String(tryV(() => S.pushTile(tile, { sport: 'nhl' }, { a: ['NYR'], h: ['NJD'] })));
  check('4b: the line goes under the Winner tile\'s own words, inside the tile (its title says it is display only)', T2.startsWith(tile.slice(0, -6)) && /<div class="ts tpush" title="[^"]*Display only[^"]*">Real's momentum/.test(T2) && T2.endsWith('</div></div>'), T2.slice(-300));
  // the memory doesn't reach ten minutes back: the shots are left out; Real's momentum line (Real's own, the whole game) still says it
  const S2 = load(); Object.assign(S2.cur, { sport: 'nhl', key: `nhl:${NID}`, game: hg(3, 19, 0, 0, 2), watch: { id: NID, sport: 'nhl' } });
  tryV(() => S2.pushSee({ id: NID, sport: 'nhl' }, box(20, 16), realNow() - 60000));
  S2.cur.game = hg(3, 15, 35, 0, 2); tryV(() => S2.pushSee({ id: NID, sport: 'nhl' }, box(23, 17), realNow()));
  const P2 = strip(tryV(() => S2.pushHtml('nhl', S2.cur.game, 'NYR', 'NJD')));
  check('4c: (span) the box reads seen reach only 3½ minutes back: no shots figure — Real\'s momentum alone', P2 === "Real's momentum: NYR on top the last 10 min NJD NYR" /* (1.70.7 F32: the line's keys) */, P2);
  // Real's momentum even over the span: the shots alone, under "The last 10 min:"
  const S3 = load(); const flat = { stats: { injuries: [], momentum: { momentum: Array.from({ length: 46 }, (_, k) => ({ x: (k / 60).toFixed(3), y: k % 2 ? 0.2 : -0.2 })) } } };
  Object.assign(S3.cur, { sport: 'nhl', key: `nhl:${NID}`, game: hg(2, 6, 0, 0, 2), watch: { id: NID, sport: 'nhl' } });
  tryV(() => S3.pushSee({ id: NID, sport: 'nhl' }, { ...box(15, 14), ...flat }, realNow() - 60000));
  S3.cur.game = hg(3, 15, 35, 0, 2); tryV(() => S3.pushSee({ id: NID, sport: 'nhl' }, { ...box(23, 17), ...flat }, realNow()));
  const P3 = strip(tryV(() => S3.pushHtml('nhl', S3.cur.game, 'NYR', 'NJD')));
  // (1.70.1 w3: Real's line of its last 20 minutes after the shots, with its own span and which side is which — CHI @ OTT showed it bare under "The last 10 min:")
  check('4d: Real\'s momentum even over the last 10: no side named — "The last 10 min: shots NYR 8 – NJD 3 · Real\'s momentum, the last 20 min ▲ NJD · ▼ NYR"', P3 === "The last 10 min: shots NYR 8 – NJD 3 · Real's momentum, the last 20 min ▲ NJD · ▼ NYR", P3);
  // in overtime, at the final, a stale memory: nothing
  S3.cur.game = hg(4, 3, 0, 2, 2, { periodName: 'OT' });
  const ot = tryV(() => S3.pushHtml('nhl', S3.cur.game, 'NYR', 'NJD')), fin = tryV(() => S3.pushHtml('nhl', hg(3, 0, 0, 2, 3, { status: 'final', isClosed: true }), 'NYR', 'NJD'));
  const was = Date.now; Date.now = () => realNow() + 120000; const stale = tryV(() => S.pushHtml('nhl', hg(3, 15, 35, 0, 2), 'NYR', 'NJD')); Date.now = was;
  check('4e: (guard) overtime, the final, a memory 2 minutes old: no line', [ot, fin, stale].every(x => x === '' || (x && x.err)), [ot, fin, stale]);
  // an all-zero box (a game Real has no numbers for) is never a sighting
  const S4 = load(); Object.assign(S4.cur, { sport: 'nhl', key: `nhl:${NID}`, game: hg(2, 4, 0, 0, 0), watch: { id: NID, sport: 'nhl' } });
  const zero = { stats: { injuries: [] }, gameBoxScore: { teamBoxScores: [{ teamId: NH, statValues: [{ label: 'sog', value: '0' }] }, { teamId: NA, statValues: [{ label: 'sog', value: '0' }] }] } };
  tryV(() => S4.pushSee({ id: NID, sport: 'nhl' }, zero, realNow() - 60000));
  check('4f: (guard) an all-zero team box is no sighting', !((tryV(() => S4.pushMem)?.get?.(`nhl:${NID}`) || { s: [] }).s.length));
}
{ // basketball: the score Real's minute-by-minute frames had ten minutes ago against the score now
  const S = load();
  const g = game(2, 8, 58, 53, 60); onScreen(S, g, { pre: null, live: reading(S), half: null, live2: null });
  const fr = Array.from({ length: 32 }, (_, k) => ({ x: (k / 40).toFixed(3), awayScore: k <= 21 ? Math.round(34 * k / 21) : 34 + Math.round(19 * (k - 21) / 11), homeScore: k <= 21 ? Math.round(42 * k / 21) : 42 + Math.round(18 * (k - 21) / 11) }));
  S.frSee(GID, { stats: { differential: { scrubFrames: fr } } });
  const P = strip(tryV(() => S.pushHtml('ncaam', g, 'CAMP', 'DUKE')));
  check('4g: Campbell @ Duke, 8:58 left: "The last 10 min: CAMP 19 – DUKE 18" (Real\'s frames, the panel\'s score now)', P === 'The last 10 min: CAMP 19 – DUKE 18', P);
  const early = tryV(() => S.pushHtml('ncaam', game(1, 14, 0, 10, 12), 'CAMP', 'DUKE'));
  check('4h: (guard) under ten minutes played: no line', early === '' || !!(early && early.err), early);
  // (review D3) the frame nearest ten minutes back (a minute a frame): a held score reads the same on both sides of a whole minute
  const P1 = strip(tryV(() => S.pushHtml('ncaam', game(2, 9, 2, 53, 60), 'CAMP', 'DUKE'))), P2 = strip(tryV(() => S.pushHtml('ncaam', game(2, 8, 58, 53, 60), 'CAMP', 'DUKE')));
  check('4l: 53-60 held at 9:02 and at 8:58 left: the same "CAMP 19 – DUKE 18" — the span 10 minutes give or take half of one, never jumping at the whole minute', !!P1 && P1 === P2 && P2 === 'The last 10 min: CAMP 19 – DUKE 18', [P1, P2]);
}
{ // soccer: shots and shots on target from the box reads (`chance`, `sot`)
  const S = load(), SID = 70001;
  const sg = (per, m, a, h) => ({ id: SID, sport: 'soccer', status: 'inprogress', isClosed: false, period: per, periodName: per === 1 ? '1st Half' : '2nd Half', timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2 });
  const sb = (ca, sa, ch, sh) => ({ stats: { injuries: [] }, gameBoxScore: { teamBoxScores: [{ teamId: 1, statValues: [{ label: 'chance', value: String(ca) }, { label: 'sot', value: String(sa) }, { label: 'xG', value: '0.9' }] }, { teamId: 2, statValues: [{ label: 'chance', value: String(ch) }, { label: 'sot', value: String(sh) }, { label: 'xG', value: '0.3' }] }] } });
  Object.assign(S.cur, { sport: 'soccer', key: `soccer:${SID}`, game: sg(2, 60, 1, 0), watch: { id: SID, sport: 'soccer' } });
  tryV(() => S.pushSee({ id: SID, sport: 'soccer' }, sb(6, 2, 5, 2), realNow() - 70000));
  S.cur.game = sg(2, 66, 1, 0); tryV(() => S.pushSee({ id: SID, sport: 'soccer' }, sb(9, 3, 5, 2), realNow() - 30000));
  S.cur.game = sg(2, 70, 1, 0); tryV(() => S.pushSee({ id: SID, sport: 'soccer' }, sb(11, 4, 6, 2), realNow()));
  const P = strip(tryV(() => S.pushHtml('soccer', S.cur.game, 'ARS', 'CHE')));
  check('4i: soccer, 70\': "The last 10 min: shots ARS 5 – CHE 1 · on target 2 – 0"', P === 'The last 10 min: shots ARS 5 – CHE 1 · on target 2 – 0', P);
}
{ // (review D4) soccer's half-time break sits at the 1st half's last minute seen: its added time kept in the memory, the span 10 minutes
  const SID = 70002, sg = (m, s, o = {}) => ({ id: SID, sport: 'soccer', status: 'inprogress', isClosed: false, period: 1, periodName: '1st Half', timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 1, homeTeamId: 2, ...o });
  const sb = (ca, sa, ch, sh) => ({ stats: { injuries: [] }, gameBoxScore: { teamBoxScores: [{ teamId: 1, statValues: [{ label: 'chance', value: String(ca) }, { label: 'sot', value: String(sa) }] }, { teamId: 2, statValues: [{ label: 'chance', value: String(ch) }, { label: 'sot', value: String(sh) }] }] } });
  const half = (first) => { const S = load(); Object.assign(S.cur, { sport: 'soccer', key: `soccer:${SID}`, watch: { id: SID, sport: 'soccer' } }); const seq = [[sg(first, 0), sb(4, 1, 3, 1)], [sg(42, 0), sb(5, 2, 4, 1)], [sg(45, 1), sb(6, 2, 5, 2)], [sg(45, 3), sb(8, 3, 5, 2)], [sg(45, 0, { periodName: 'Halftime' }), sb(8, 3, 5, 2)]];
    seq.forEach(([g, b], i) => { S.cur.game = g; tryV(() => S.pushSee({ id: SID, sport: 'soccer' }, b, realNow() - (seq.length - 1 - i) * 20000)); });
    return { P: strip(tryV(() => S.pushHtml('soccer', S.cur.game, 'ARS', 'CHE'))), T: ((tryV(() => S.pushMem)?.get?.(`soccer:${SID}`) || { s: [] }).s || []).map(q => q.T) }; };
  const h38 = half(38), h35 = half(35);
  check('4m: half-time after 45\'+3: the 1st half\'s added time stays in the memory, and the last 10 min count from 38\' — "shots ARS 4 – CHE 2 · on target 2 – 1"', JSON.stringify(h38.T) === '[38,42,46,48,48]' && h38.P === 'The last 10 min: shots ARS 4 – CHE 2 · on target 2 – 1', h38);
  check('4n: …and with a box read seen only at 35\' before it (13 minutes back with the added time), no shots figure — never 13 minutes called 10', JSON.stringify(h35.T) === '[35,42,46,48,48]' && h35.P === '', h35);
}
{ // the panel: the Live view in play draws them on the tiles (FX's NBA game: BOS @ DAL in the 3rd)
  const T = 60, WANT = ['trackPick', 'cur', 'view', 'fracLeftRaw', 'goalCurve', 'predHtml', 'settings', 'tagBets', 'genLines', 'genPred', 'sgpBuild', 'supportOf', 'frSee', '~pushSee', '~mdlKeep'];
  const X = load0(WANT, { settings: { totalsHigh: false, minConf: T, learn: true } }, FILE ? { file: FILE } : {});
  const { FX, moment, build } = require('./_sgp_fx')(X, T);
  const f = FX.nba(), m = moment(f, 0.45), b = build(X, m);
  const mk = { v: 1, s: 'h', a: 112, h: 114 };
  const rec = { ...b.saved, kind: 'live', at: Date.now() - 600000, bar: T, live: { away: m.game.awayTeamScore, home: m.game.homeTeamScore, period: String(m.game.period), clock: '5:00' }, mk };
  const g = { ...m.game, id: 7, dateTime: new Date(Date.now() - 5400e3).toISOString() };
  Object.assign(X.cur, { sport: 'nba', key: 'nba:7', gameId: 7, game: g, gameAt: Date.now(), watch: { id: 7, sport: 'nba' }, data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done', liveBox: m.box, liveTeamBox: m.tb, livePeriods: m.per, boxAt: Date.now() });
  tryV(() => X.pushSee({ id: 7, sport: 'nba' }, { stats: { activeRun: { away: 9, home: 2, timeElapsed: 131 }, injuries: [] } }));
  X.view.tab = 'team'; X.view.lmode = null;
  const h = String(tryV(() => X.predHtml()));
  // (1.69.0 (k): "scoring model now" only on a tile where it is 3+ points from the head's figure — here the Spread's, 3.4 under; the Total's is closer — the user's "Yes go with the recommendation"; it was on both tiles)
  check('4j: the panel\'s Live view in play: the Spread tile carries "BOS on a 9-2 run", and "scoring model now" where it is 3+ from on track', /<div class="lw lrun"[^>]*><b>BOS<\/b> on a <b>9-2<\/b> run in the last 2:11<\/div>/.test(h) && (mdlNew ? (() => { const ls = [...h.matchAll(/<div class="lw lmdl"[^>]*>([\s\S]*?)<\/div>/g)].map(x => strip(x[1])); return ls.length >= 1 && ls.every(l => { const g0 = /— ([\d.]+) (over|under) (?:on track|raw)$/.exec(l); return !!g0 && +g0[1] >= 3; }) && /scoring model now: BOS by [\d.]+ — [\d.]+ under (?:on track|raw)/.test(ls.join('|')); /* (1.70.12 (s) moved: "raw" since — see gapOk) */ })() : (h.match(/<div class="lw lmdl"/g) || []).length === 2), strip(h).slice(0, 400));
  // Real's frames (the box read's /stats) up to the minute played: BOS 12 – DAL 4 over the last ten
  const a = g.awayTeamScore, hh = g.homeTeamScore, fr = Array.from({ length: 27 }, (_, k) => ({ x: (k / 48).toFixed(3), awayScore: k <= 16 ? Math.round((a - 12) * k / 16) : a - 12 + Math.round(12 * (k - 16) / 10), homeScore: k <= 16 ? Math.round((hh - 4) * k / 16) : hh - 4 + Math.round(4 * (k - 16) / 10) }));
  X.frSee(7, { stats: { differential: { scrubFrames: fr } } });
  const h2 = String(tryV(() => X.predHtml())), wt = (/<div class="tile"><div class="k">Winner<\/div>[\s\S]*?<div class="ts tpush"[^>]*>([\s\S]*?)<\/div><\/div>/.exec(h2) || [])[1];
  check('4k: …and the Winner tile "The last 10 min: BOS 12 – DAL 4" under its own words', strip(wt) === 'The last 10 min: BOS 12 – DAL 4', strip(wt) || strip(h2).slice(0, 300));
}

// ════ 5. nothing of it leaves the tab ════════════════════════════════════════════════════════════════════════════════════════════════════
{
  const blk = (SRC.match(/\/\* 1\.65\.0 \(d\) — who's pushing now[\s\S]*?const pushTile = [^\n]*\n/) || [''])[0];
  check('5a: (source) the push memory is tab memory only: no storage write, no request, nothing for Claude in its block', !!blk && !/GM_setValue|\bgs\(|gsOk\(|realGet|askClaude|claudeJson|edgeSend|note\(/.test(blk), blk.length);
  const mb = (SRC.match(/\/\* 1\.65\.0 \(d\) — the script's own model between readings[\s\S]*?const mdlRec = [^\n]*\n/) || [''])[0];
  check('5b: (source) the model between readings asks nothing of Real or Claude and writes nothing', !!mb && !/GM_setValue|\bgs\(|realGet|askClaude|claudeJson/.test(mb), mb.length);
}

// ════ 6. (review D5) what the requests actually carry: a reading that keeps the model's inputs, its review, the next reading, Edge ══════════
(async () => {
  // the inputs a reading keeps, with figures nothing else in a request could hold by chance
  const MK = { v: 1, s: 'h', a: 71.237, h: 77.893, g: [0, 0.0617, 0.1239, 0.1871, 0.2503, 0.3137, 0.3769, 0.4401, 0.5033, 0.5669, 0.6297, 0.6931, 0.7567, 0.8191, 0.8827, 0.9459, 1], n: 3 };
  const leaks = txt => ['71.237', '77.893', '0.0617', '0.1239', '0.8827', '"mk"'].filter(x => String(txt).includes(x));
  const NM = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
  const PICK = { market: 'Moneyline', pick: 'CLE', confidence: 64, team: 'CLE', counts: 'score', reason: 'r', against: 'a' };
  const xhr = { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, quick = (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)));
  // the review of a finished game whose reading kept them
  {
    const st = { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
    const fin = { id: 78, sport: 'nba', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 112, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'IND', name: 'Pacers' }, homeTeam: { id: 2, key: 'CLE', name: 'Cavaliers' }, gameEndDateTime: new Date(Date.now() - 3600e3).toISOString() };
    const f = async url => { const p = new URL(url).pathname; const body = /\/light$/.test(p) ? { game: fin } : /\/stats$/.test(p) ? { playerBoxScores: [], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 30, homeTeamScore: 28 }], teamBoxScores: [] } } : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    const sent = [];
    const R = tryV(() => load0(['gradeOne', 'wrappedFetch', 'edgeSummary'], st, { ...(FILE ? { file: FILE } : {}), fetch: f, win: xhr, setTimeout: quick,
      claude: (body, o) => { sent.push(String(o.data)); return { picks: [{ ref: 'T1', type: 'team', market: 'Moneyline', pick: 'CLE', confidence: 64, result: 'win', actual: 'CLE won 112-108' }], projections: [], misses: [], reads: [], summary: 's', playbook: [] }; } }));
    let ok = false;
    if (R && !R.err) {
      await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      st['pred:nba:78'] = { at: Date.now() - 4 * 3600e3, ver: '1.65.0', kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: NM, bar: 60, mk: MK, pred: { projected_points: { away: 108.4, home: 113.1 }, winner: { team: 'CLE', win_probability: 64 }, team_picks: [PICK], player_props: [], player_projections: [] } };
      ok = await R.gradeOne('pred:nba:78', st['pred:nba:78']).catch(() => false);
    }
    check('1g: (guard) a finished game\'s review of a reading that kept the model\'s inputs: the request to Claude holds none of them (it does carry the reading\'s own projected score)', ok && sent.length >= 1 && sent.some(x => x.includes('108.4')) && !sent.some(x => leaks(x).length), { ok, sent: sent.length, leaks: sent.map(leaks) });
    // Edge's summary of the same reading
    const es = R && !R.err ? tryV(() => R.edgeSummary({ ...st['pred:nba:78'], graded: undefined }, 'pred:nba:78')) : null;
    check('1g2: (guard) …Edge\'s summary of it holds none of them', !!es && !es.err && !leaks(JSON.stringify(es)).length, es && leaks(JSON.stringify(es)));
  }
  // the next reading of a game whose earlier reading kept them (the in-game reading of the game in play)
  {
    const st = { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true } };
    const IND = { id: 1, key: 'IND', name: 'Pacers' }, CLE = { id: 2, key: 'CLE', name: 'Cavaliers' };
    const live = { id: 78, sport: 'nba', season: 2026, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: IND, homeTeam: CLE, dateTime: new Date(Date.now() - 70 * 60000).toISOString(), period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 74 };
    const f = async url => { const p = new URL(url).pathname; let body = {};
      if (p === '/games/78/sport/nba/light') body = { game: { ...live } };
      else if (p === '/games/78/sport/nba/stats') body = { playerBoxScores: [], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 25, homeTeamScore: 27 }, { label: '2nd', awayTeamScore: 26, homeTeamScore: 28 }, { label: '3rd', awayTeamScore: 19, homeTeamScore: 19 }, { label: '4th', awayTeamScore: null, homeTeamScore: null }], teamBoxScores: [] }, stats: { injuries: [] } };
      else if (/^\/teams\/\d+\/sport\/\w+$/.test(p)) { const id = +p.split('/')[2]; body = { team: id === 1 ? IND : id === 2 ? CLE : {} }; }
      else if (/\/players$/.test(p)) body = { players: [] };
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    const READ = { summary: 'CLE lead.', winner: { team: 'CLE', win_probability: 60, projected_score: 'IND 108 - CLE 113' }, projected_points: { away: 108, home: 113 }, period_points: [], team_stats: [], market_reads: [], player_projections: [], key_factors: ['LIVE NOW: x'], risks: ['LIVE NOW: y'], poll_picks: [] };
    const PICKS = { team_picks: [{ ...PICK, risk: 'LIVE NOW: x', risk_clear: 70 }], player_props: [] };
    const sent = []; let n = 0;
    const R = tryV(() => load0(['run', 'cur', 'wrappedFetch'], st, { ...(FILE ? { file: FILE } : {}), fetch: f, win: xhr, setTimeout: quick, claude: (body, o) => { sent.push(String(o.data)); n++; return n % 2 ? READ : PICKS; } }));
    if (R && !R.err) {
      st['pred:nba:78'] = { at: Date.now() - 3 * 3600e3, ver: '1.65.0', kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: NM, bar: 60, frac: 1, fracRaw: 1, live: null, mk: MK, pred: { projected_points: { away: 108.4, home: 113.1 }, winner: { team: 'CLE', win_probability: 64, projected_score: 'IND 108 - CLE 113' }, team_picks: [PICK], player_props: [] } };
      await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      Object.assign(R.cur, { key: 'nba:78', gameId: 78, sport: 'nba', watch: { id: 78, sport: 'nba' }, preds: { pre: st['pred:nba:78'], live: null, half: null, live2: null } });
      await R.run(false).catch(() => null);
    }
    check('1g3: (guard) the next reading of a game whose earlier reading kept the model\'s inputs: neither request to Claude (the reading, the picks) holds them (the earlier reading\'s own projected score does go)', sent.length >= 2 && sent.some(x => x.includes('IND 108 - CLE 113')) && !sent.some(x => leaks(x).length), { sent: sent.length, leaks: sent.map(leaks), saved: Object.keys(st).filter(k => k.startsWith('pred:')) });
  }
  done();
})();
