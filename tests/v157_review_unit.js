// The review of 1.57: each of its nine findings, one check or more — each failing on the build before the fixes (1.58.0).
//   1 a stoppage hold let go by Real's clock settling a tick under its own notice (clockEst, stopSettles);
//   2 leadAt reading a lead by N, a lead and the win, half-time / full-time, "to take the lead" as "to lead at half-time", a Yes / No's
//     side, a pick that is a team's own key ("NO");
//   3 a lead pick's safer line, shown in its place, priced and settled as the part's −0.5;
//   4 the stoppage words (STOP_RULES, stopOf, STOP_FOUL_ON, stopSide): stops that are none, stops missed, a name cut wrongly, a player
//     taken for a team;
//   5 the 15-second clock read wiping additionalInfo (the real half-second interval is driven here);
//   6 a timeout "by the count" signed falsely (stopSee: a count the rules lower, a count that trails the words, words after the count);
//   7 the panel not fitted during its very first drag, and left where it was after another tab's "Put it back" (fitBody, d2Fit);
//   8 a notice found after a long gap taken for a stoppage of this moment (stopLook);
//   9 what is shown: the side beside the words, words that stop no clock lingering, the clock's title, a lead pick folded with its −0.5.
// Each check's line names its finding ("[4] …"); the line before the tally counts them by finding. Two checks are of what the fixes
// themselves must not lose — a plain "No" when New Orleans plays (2), a team's name before a stoppage word written with a capital (4):
// the build before the fixes passes those two.
// Run: node tests/v157_review_unit.js   (V157R_FILE=<an older copy of the script> runs it on one)
'use strict';
const { load: load0 } = require('./_script');
const path = require('path');
const FILE = process.env.V157R_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const load = (names, store = {}, opts = {}) => load0(names, store, { file: FILE, ...opts });
let n = 0, bad = 0, fnd = 0;
const by = {};
const check = (what, ok, got) => {
  n++; if (!ok) bad++;
  const b = (by[fnd] ||= { n: 0, bad: 0 }); b.n++; if (!ok) b.bad++;
  console.log(`${ok ? 'ok   ' : 'WRONG'} [${fnd}] ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`);
};
/** One finding's checks: a crash (a function the older copy doesn't have) is a WRONG check, never the end of the file. */
const part = async (finding, what, fn) => { fnd = finding; try { await fn(); } catch (e) { check(`${what} (this part could not run)`, false, String((e && e.message) || e).slice(0, 200)); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms = 3000) => { for (let t = 0; t < ms && !fn(); t += 5) await sleep(5); return !!fn(); };
const realNow = Date.now; let off = 0; Date.now = () => realNow() + off; // (the clock a part moves forward: off += …)

const BOS = { key: 'BOS', name: 'Celtics' }, DAL = { key: 'DAL', name: 'Mavericks' }, BD = { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] };
/** Real's live notice, as additionalInfo carries it. */
const N = t => ({ additionalInfo: { ephemeralInfo: { display: t } } });
/** Real's game as /light has it. */
const RG = (sport, per, left, x = {}, a = BOS, h = DAL) => ({ id: 9, sport, status: 'InProgress', isClosed: false, period: per, periodName: `${per}`, timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: left % 60, awayTeamId: 1, homeTeamId: 2,
  awayTeam: a, homeTeam: h, awayTeamScore: 60, homeTeamScore: 55, awayTimeoutsLeft: 4, homeTimeoutsLeft: 5, additionalInfo: {}, ...x });
/** One push of Real's store: its clock, score and period (and the notice when it carries one). */
const PUSH = (per, left, txt) => ({ period: per, periodName: `${per}`, timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: left % 60, status: 'InProgress', awayTeamScore: 60, homeTeamScore: 55, isClosed: false, ...(txt ? N(txt) : {}) });
const STOP = ['cur', 'view', 'storeGame', 'pickGame', 'clockNow', 'clockEst', 'clockObs', 'noteClock', 'noteObs', 'stopSee', 'stopShow', 'stopTxt', 'stopOf', 'stopSide', 'stopReport', '~stopSign'];
/** A tab on one live game: S.see(g, s) — a live check's own lines (the game taken, its notice heard, Real's clock noted), s seconds in. */
function tab(sport = 'nba', a = BOS, h = DAL, names = BD, more = []) {
  const S = load([...STOP, ...more], { settings: { minConf: 60 } }, { doc: { hidden: false, title: '' } });
  const t0 = Date.now() - 900000; S.at = s => t0 + Math.round(s * 1000);
  Object.assign(S.cur, { key: `${sport}:9`, sport, watch: { sport, id: 9 }, data: names ? { names } : null });
  S.G = (per, left, x) => RG(sport, per, left, x, a, h);
  S.see = (g, s) => { const was = S.cur.game; S.cur.game = g; S.cur.gameAt = S.at(s); const r = S.stopSee(was || null, g, S.at(s), 'read'); S.noteClock(); return r; };
  S.tally = () => { const m = /: (\d+) seen/.exec(S.stopReport() || ''); return m ? +m[1] : 0; };
  S.stops = () => S.clockObs.filter(x => x.stop).length;
  S.words = s => S.stopTxt(S.stopShow(S.at(s)));
  S.clock = s => { const c = S.clockNow(S.at(s)); return c ? { left: Math.round(c.left * 10) / 10, stopped: !!c.stopped } : null; };
  S.sign = () => (S.stopSign ? { kind: S.stopSign.kind, side: S.stopSign.side, by: S.stopSign.by || '', label: S.stopSign.label, left: S.stopSign.left, at: Math.round((S.stopSign.at - t0) / 1000), held: !!S.stopSign.held } : null);
  return S;
}
const held = (c, left) => !!c && c.stopped && Math.abs(c.left - left) < 0.6;

(async () => {
  // ---- 1. Real's notice a tick before its clock settles where it stopped: 390 with the words, 389 a second later, then nothing
  await part(1, 'the settling tick', () => {
    /** Real's store pushing its clock every second (400 … 391), then the timeout: how — the notice with the live check's /light, or with the push. */
    const run = (how, after) => {
      const S = tab();
      Object.assign(S.cur, { game: S.G(3, 402), gameAt: S.at(-2) });
      S.stopSee(null, S.cur.game, S.at(-2), 'read'); S.storeGame(PUSH(3, 402), S.at(-2)); // (the first looks: nothing counted)
      for (let s = 0; s <= 9; s++) S.storeGame(PUSH(3, 400 - s), S.at(s));
      if (how === 'store') S.storeGame(PUSH(3, 390, 'Timeout: Celtics'), S.at(10));
      else { S.storeGame(PUSH(3, 390), S.at(10)); S.see(S.G(3, 390, N('Timeout: Celtics')), 10.2); }
      for (const [left, s] of after) S.storeGame(PUSH(3, left), S.at(s));
      return S;
    };
    const A = run('light', [[389, 11]]), a = [15, 30, 70].map(A.clock);
    check('the notice at 390, Real\'s clock at 389 a second later, then silence: the clock holds at 389, known stopped, through the timeout', a.every(c => held(c, 389)) && A.stops() === 1, a);
    check('…and the words stay on the LIVE line', A.words(30) === 'Timeout · BOS', A.words(30));
    const B = run('store', [[389, 11]]), b = [15, 30, 70].map(B.clock);
    check('…the same when the notice came with the store\'s own push', b.every(c => held(c, 389)) && B.words(30) === 'Timeout · BOS', { b, words: B.words(30) });
    const E = run('light', [[388, 12]]), e = [13, 30, 70].map(E.clock);
    check('a settling tick up to 2 s under the notice, within 3 s of it: held there', e.every(c => held(c, 388)), e);
    // the hold goes down once — the next sighting moving down is play on again
    A.storeGame(PUSH(3, 388), A.at(71)); const a2 = A.clock(71.5);
    check('…lowered once only: the next sighting under it is play on again — the clock runs, the words go', !!a2 && !a2.stopped && a2.left < 388 && A.words(72) === '', { a2, words: A.words(72) });
    const B2 = run('light', [[389, 11], [388, 12]]), b2 = B2.clock(12.5);
    check('…a second tick down a second after the first: play on (never a hold lowered twice)', !!b2 && !b2.stopped && b2.left < 388 && B2.words(13) === '', { b2, words: B2.words(13) });
    // no settling tick: more than 2 s under, or later than 3 s — play on at once; and then Real's store (a push a second) going quiet is
    // a stoppage as ever, never a clock running on through it
    const C = run('light', [[387, 11]]), c0 = C.clock(12), c1 = [30, 70].map(C.clock);
    check('a sighting 3 s under the notice is no settling tick: play on at once', !!c0 && !c0.stopped && c0.left < 387 && C.words(12) === '', { c0, words: C.words(12) });
    check('…and Real\'s store then going quiet is a stoppage (a dense stream after its own notice): the clock stops a few seconds on, it never runs through', c1.every(c => !!c && c.stopped && c.left > 382.9 && c.left < 387), c1);
    const D = run('light', [[389, 15]]), d0 = D.clock(16), d1 = [30, 70].map(D.clock);
    check('a sighting a tick under the notice but 5 s after it is no settling tick either: play on, then the quiet store stops it', !!d0 && !d0.stopped && D.words(16) === '' && d1.every(c => !!c && c.stopped && c.left > 384.9 && c.left < 389), { d0, d1, words: D.words(16) });
    // clockEst itself: only a stop Real's own notice made (note), only a sighting of Real's own
    const S = A, t0 = Date.now() - 100000, at = s => t0 + s * 1000, o = (left, s, x = {}) => ({ key: 'k', period: 3, left, at: at(s), src: 'store', ...x });
    const obs = (stop, tail) => [...Array.from({ length: 10 }, (_, s) => o(400 - s, s)), o(390, 10, stop), ...tail];
    const est = (stop, tail, s = 40) => { const c = S.clockEst(obs(stop, tail), at(s), 'nba'); return c && { left: Math.round(c.left * 10) / 10, state: c.state, running: c.running }; };
    const e1 = est({ stop: true, note: true }, [o(389, 11)]), e2 = est({ stop: true }, [o(389, 11)]), e3 = est({ stop: true, note: true }, [o(389, 11, { from: 'kalshi' })]), e4 = est({ stop: true, note: true }, [o(392, 11), o(391, 12)]);
    check('clockEst: a stop Real\'s notice made, its own sighting a tick under a second later — stopped at 389', !!e1 && e1.state === 'stopped' && e1.left === 389, e1);
    check('…a stop without Real\'s notice (a timeout Kalshi flagged) is as it was: the first sighting under it is play on', !!e2 && e2.state !== 'stopped' && e2.left < 389, e2);
    check('…another stream\'s sighting a tick under is never the settling tick', !!e3 && e3.state !== 'stopped', e3);
    check('…nor a sighting under a value the hold was raised to (time put back): play on', !!e4 && e4.state !== 'stopped', e4);
  });

  // ---- 2. leadAt: only a side to lead after a part is that part's −0.5
  await part(2, 'what leadAt takes for a lead', () => {
    const S = load(['leadAt', 'trackPick', 'cur'], { settings: { minConf: 60 } });
    const names = { a: ['SVA', 'Savannah St'], h: ['WCU', 'Western Carolina'] };
    const L = (market, pick, nm = names, x = {}) => { const r = S.leadAt({ market, pick, ...x }, nm); return r ? `${r.market}: ${r.pick}` : null; };
    const still = [['WCU to lead at half-time', 'WCU', '1st Half Spread: WCU -0.5'], ['Team to lead after the 1st quarter', 'SVA', '1st Quarter Spread: SVA -0.5'], ['Leading at the half', 'Western Carolina', '1st Half Spread: WCU -0.5'],
      ['Leader after the 1st period', 'SVA', '1st Period Spread: SVA -0.5'], ['WCU to lead at half-time?', 'Yes', '1st Half Spread: WCU -0.5'], ['WCU to lead at half-time?', 'No', '1st Half Spread: SVA +0.5']].map(([m, p, want]) => [m, p, want, L(m, p)]);
    check('a side to lead after a part is still that part\'s −0.5 (a plain No: the other side\'s +0.5)', still.every(r => r[2] === r[3]), still.filter(r => r[2] !== r[3]));
    const not = (what, rows) => { const got = rows.map(([m, p]) => [m, p, L(m, p)]); check(`never a lead: ${what}`, got.every(r => r[2] === null), got.filter(r => r[2] !== null)); };
    not('"leading by 5+", "ahead by 6" — a lead by N', [['WCU leading by 5+ at half-time', 'Yes'], ['WCU ahead by 6 at the half', 'Yes']]);
    not('"10+", "6 or more", "at least 3"', [['WCU ahead 10+ at half-time', 'Yes'], ['WCU ahead at the half — 6 or more', 'Yes'], ['WCU ahead by 6 or more at the half', 'Yes'], ['WCU at least 3 ahead at half-time', 'Yes']]);
    not('"exactly", "margin"', [['WCU ahead at the half — exactly 5 points', 'Yes'], ['WCU ahead at half-time, margin 1-5', 'Yes'], ['Half-time margin', 'WCU ahead']]);
    not('"to take the lead in the 1st half", "to lead in the 1st half" (at some point in it)', [['SVA to take the lead in the 1st half', 'Yes'], ['SVA to lead in the 1st half', 'Yes']]);
    not('two questions in one — "and", "&", "/"', [['WCU to lead at half-time and win the game', 'Yes'], ['WCU to lead at half-time & full-time', 'Yes'], ['Leader at half-time / full-time', 'WCU / WCU'], ['WCU to lead at half-time and after the 3rd quarter', 'Yes']]);
    not('"full-time", "to win", "both", "double"', [['WCU to lead at half-time, SVA at full-time', 'Yes'], ['WCU ahead at the half, SVA to win', 'Yes'], ['WCU ahead at half-time, both halves', 'WCU'], ['WCU ahead at half-time, double result', 'WCU']]);
    const yn = [['WCU to lead at half-time?', 'No — SVA level or ahead', '1st Half Spread: SVA +0.5'], ['Will SVA be ahead at half-time?', 'No, WCU leads or level', '1st Half Spread: WCU +0.5'], ['WCU to lead at half-time?', 'Yes — WCU ahead', '1st Half Spread: WCU -0.5']].map(([m, p, want]) => [m, p, want, L(m, p)]);
    check('a Yes / No takes its side from the market, whoever the pick\'s own words go on to name', yn.every(r => r[2] === r[3]), yn.filter(r => r[2] !== r[3]));
    const NO = { a: ['NO', 'Pelicans', 'New Orleans'], h: ['DAL', 'Mavericks', 'Dallas'] };
    const no = [['NO to lead at half-time', 'NO'], ['Pelicans to lead at half-time', 'NO']].map(([m, p]) => [m, p, L(m, p, NO)]);
    check('a pick that is a team\'s own key — "NO", New Orleans — is that team, never a No', no.every(r => r[2] === '1st Half Spread: NO -0.5'), no);
    const nay = [['Pelicans to lead at half-time?', 'No', '1st Half Spread: DAL +0.5'], ['DAL to lead at half-time?', 'No', '1st Half Spread: NO +0.5']].map(([m, p, want]) => [m, p, want, L(m, p, NO)]);
    check('…and a plain "No" is still the answer No when New Orleans plays (the key is "NO" as written — the build before the fixes had this right)', nay.every(r => r[2] === r[3]), nay);
    const AM = { a: ['TAMU', 'Texas A&M'], h: ['W&M', 'William & Mary'] };
    const am = [['Texas A&M to lead at half-time', 'Texas A&M', '1st Half Spread: TAMU -0.5'], ['William & Mary to lead at half-time?', 'Yes', '1st Half Spread: W&M -0.5']].map(([m, p, want]) => [m, p, want, L(m, p, AM)]);
    check('…a team\'s own "&" is not two questions (Texas A&M, William & Mary)', am.every(r => r[2] === r[3]), am);
    // the tracker: the half over at SVA 28 - WCU 32, the 2nd half just started
    const rec = { sport: 'ncaam', names, pred: { projected_points: { away: 60, home: 80 }, period_points: [{ period: 'H1', away: 28, home: 38 }, { period: 'H2', away: 32, home: 42 }] }, live: null, frac: 1, fracRaw: 1 };
    const g = { id: 1, sport: 'ncaam', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd Half', timeRemainingMinutes: 19, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'SVA' }, homeTeam: { key: 'WCU' }, awayTeamScore: 30, homeTeamScore: 32, seasonType: 'regular' };
    const atHalf = (market, pick, team) => { S.cur.livePeriods = [{ label: '1st', sequence: 1, awayTeamScore: 28, homeTeamScore: 32 }]; const r = S.trackPick({ market, pick, team }, false, rec, g, []); return r ? r.done || 'open' : 'not read'; };
    const t1 = atHalf('WCU to lead at half-time', 'WCU', 'WCU'), t2 = atHalf('WCU leading by 10+ at half-time', 'Yes', 'WCU'), t3 = atHalf('WCU to lead at half-time and win the game', 'Yes', 'WCU'), t4 = atHalf('WCU to lead at half-time?', 'No — SVA level or ahead', 'SVA'), t5 = atHalf('SVA to take the lead in the 1st half', 'Yes', 'SVA');
    check('the tracker, WCU up 4 at the half: "WCU to lead at half-time" is won', t1 === 'won', t1);
    check('…"WCU leading by 10+ at half-time" is not won by a lead of 4', t2 !== 'won', t2);
    check('…"WCU to lead at half-time and win the game" is not settled at the half', t3 !== 'won' && t3 !== 'lost', t3);
    check('…"WCU to lead at half-time?" · "No — SVA level or ahead" is lost', t4 === 'lost', t4);
    check('…"SVA to take the lead in the 1st half" is not lost by the half\'s score (it may have led in it)', t5 !== 'lost', t5);
  });

  // ---- 3. a lead pick's safer line, shown in its place, is the spread it says
  await part(3, 'a lead pick\'s safer line', () => {
    const S = load(['leadAt', 'trackPick', 'supportOf', 'momentGame', 'cur'], { settings: { minConf: 60 } });
    const names = { a: ['SVA', 'Savannah St'], h: ['WCU', 'Western Carolina'] };
    const rec = { sport: 'ncaam', names, label: 'SVA @ WCU', pred: { projected_points: { away: 68, home: 72 }, period_points: [{ period: 'H1', away: 32, home: 34 }, { period: 'H2', away: 36, home: 38 }] }, live: null, frac: 1, fracRaw: 1 };
    const g = (p, m, a, h) => ({ id: 1, sport: 'ncaam', status: 'inprogress', isClosed: false, period: p, periodName: p === 1 ? '1st Half' : '2nd Half', timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'SVA' }, homeTeam: { key: 'WCU' }, awayTeamScore: a, homeTeamScore: h, seasonType: 'regular' });
    const kick = { ...S.momentGame(rec, g(1, 20, 0, 0)), kickoff: true };
    const lead = { market: 'WCU to lead at half-time', pick: 'WCU', team: 'WCU', confidence: 58, alt_pick: 'WCU +4.5 (1st half)', alt_confidence: 76 };
    const plain = { market: '1st Half Spread', pick: 'WCU -0.5', team: 'WCU', confidence: 58, alt_pick: 'WCU +4.5', alt_confidence: 76 };
    const own = S.supportOf(lead, false, false, rec, kick, []), alt = S.supportOf(lead, false, true, rec, kick, []), pOwn = S.supportOf(plain, false, false, rec, kick, []), pAlt = S.supportOf(plain, false, true, rec, kick, []);
    check('the script\'s own price: the lead pick as the 1st half\'s −0.5', own != null && Math.abs(own - pOwn) < 0.2, { own, pOwn });
    check('…its safer line "WCU +4.5 (1st half)" as the 1st half\'s +4.5 — never the −0.5 again', alt != null && Math.abs(alt - pAlt) < 0.2 && alt > own + 5, { alt, pAlt, own });
    S.cur.livePeriods = [{ label: '1st', sequence: 1, awayTeamScore: 31, homeTeamScore: 29 }];
    const shown = S.trackPick({ ...lead, promoted: true }, false, rec, g(2, 19, 33, 29), []), main = S.trackPick(lead, false, rec, g(2, 19, 33, 29), []);
    check('the safer line shown in the pick\'s place, the half over at SVA 31 - WCU 29: WCU +4.5 is won (the pick itself — WCU to lead — is lost)', !!shown && shown.done === 'won' && !!main && main.done === 'lost', { shown: shown && shown.done, main: main && main.done });
    const la = [S.leadAt({ ...lead, promoted: true }, names), S.leadAt({ ...lead, promoted: true, alt_pick: 'SVA +9.5' }, names)], lb = S.leadAt({ ...lead, alt_pick: 'SVA +9.5' }, names);
    check('leadAt: a promoted row is never the −0.5; a row not promoted is read by its own pick, whatever its safer line says', la.every(x => x === null) && !!lb && lb.pick === 'WCU -0.5', { la: la.map(x => x && x.pick), lb: lb && lb.pick });
  });

  // ---- 4. the stoppage words
  await part(4, 'the words of a stoppage', () => {
    const S = load(['stopOf', 'stopSide']);
    const of = (sp, t) => { const r = S.stopOf(t, sp); return r ? `${r.kind}${r.clk ? ' HOLD' : ''}: ${r.label}` : null; };
    const none = (what, rows) => { const got = rows.map(([sp, t]) => [sp, t, of(sp, t)]); check(`no stoppage: ${what}`, got.every(r => r[2] === null), got.filter(r => r[2] !== null)); };
    const is = (what, rows) => { const got = rows.map(([sp, t, want]) => [sp, t, want, of(sp, t)]); check(what, got.every(r => r[2] === r[3]), got.filter(r => r[2] !== r[3])); };
    none('a count of timeouts — "Timeouts: 3", "Timeouts: BOS 3, DAL 2", "Full timeouts: 2", "No timeouts left"', [['nba', 'Timeouts: 3'], ['nba', 'Timeouts: BOS 3, DAL 2'], ['nba', 'Full timeouts: 2'], ['nba', 'No timeouts left'], ['nba', 'BOS has no timeouts left'], ['nfl', 'No timeouts remaining'], ['nba', 'Timeouts left: 2']]);
    none('a side with no timeouts — "BOS is out of timeouts", "Out of timeouts", "No timeouts"', [['nba', 'BOS is out of timeouts'], ['nba', 'Out of timeouts'], ['nfl', 'KC out of timeouts'], ['nba', 'No timeouts']]);
    none('"Injury report", "Injury update", a player called Hurt', [['nba', 'Injury report: Tatum (knee) questionable'], ['nba', 'Injury update: Porzingis (ankle) will not return'], ['ncaam', 'Matthew Hurt makes 3-pt jump shot'], ['nfl', 'Jalen Hurts pass complete to Brown for 12']]);
    none('the shot clock', [['nba', 'Shot clock reset to 14'], ['nba', 'Shot clock stopped']]);
    none('"No foul called", a count of fouls', [['nba', 'No foul called'], ['nba', 'No foul'], ['nba', 'Team fouls: 4']]);
    none('"No flag", "No penalty on the play", "Holding the ball", "Holding the lead"', [['nfl', 'No flag'], ['nfl', 'No flag on the play'], ['nfl', 'No penalty on the play'], ['nfl', 'Holding the ball'], ['nfl', 'Holding the lead'], ['nfl', 'Mahomes holding on to the ball']]);
    none('hockey: "Penalty expired", "Penalty killed", a penalty over, "Holding the lead", a diving save', [['nhl', 'Penalty expired'], ['nhl', 'Penalty killed'], ['nhl', 'Penalty is over'], ['nhl', 'TOR penalty over — full strength'], ['nhl', 'Holding the lead'], ['nhl', 'Diving save by Swayman']]);
    none('"goal" after "on" or "no" — "Shot on goal", "Shots on goal: …", "No goal"', [['nhl', 'Shot on goal by Matthews'], ['nhl', 'Shots on goal: TOR 12, BOS 9'], ['nhl', 'No goal'], ['soccer', 'Shot on goal']]);
    none('even strength — "5-on-5", "4-on-4" — and a faceoff won (play goes on)', [['nhl', '5-on-5'], ['nhl', '4-on-4'], ['nhl', 'Faceoff won by Matthews']]);
    const pk = S.stopOf('Penalty kill', 'nhl');
    check('hockey\'s "Penalty kill" never holds the clock (it runs through a power play)', !pk || !pk.clk, pk);
    is('a goal is a goal on the power play too (hockey\'s clock stops for it); soccer\'s "No goal — offside" is the offside', [['nhl', 'Power play goal', 'goal HOLD: Goal'], ['nhl', 'Power-play goal by Matthews (TOR)', 'goal HOLD: Goal'], ['nhl', 'Shorthanded goal', 'goal HOLD: Goal'], ['nhl', 'Goal by Matthews', 'goal HOLD: Goal'], ['soccer', 'No goal — offside', 'play: Offside']]);
    is('stoppages that were missed: "Instant Replay", "Call stands", "Call overturned"', [['nba', 'Instant Replay', 'review HOLD: Review'], ['nba', 'Instant replay: ruling stands', 'review HOLD: Review'], ['nba', 'Review: call stands', 'review HOLD: Review'], ['nba', 'Call stands after review', 'review HOLD: Review'], ['nfl', 'Call overturned', 'review HOLD: Review'], ['nhl', 'Call confirmed', 'review HOLD: Review'], ['mlb', 'Challenge: call overturned', 'review: Review']]);
    is('…"is hurt", "hurt on the play"; hockey\'s "Stoppage"', [['nba', 'Tatum is hurt', 'injury HOLD: Injury stoppage'], ['nfl', 'Kelce hurt on the play', 'injury HOLD: Injury stoppage'], ['nhl', 'Stoppage', 'whistle HOLD: Stoppage'], ['nhl', 'Stoppage - Puck in Netting', 'whistle HOLD: Stoppage']]);
    is('what was a stoppage still is', [['nba', 'Timeout: Celtics', 'timeout HOLD: Timeout'], ['nba', 'Official timeout', 'timeout HOLD: Official timeout'], ['nba', 'TV Timeout', 'media HOLD: TV timeout'], ['nba', 'Injury timeout', 'timeout HOLD: Timeout'], ['nfl', 'Flag on the play', 'flag HOLD: Flag on the play'], ['nfl', 'Offensive holding', 'flag HOLD: Flag on the play'],
      ['nhl', 'Penalty on Marchand', 'pen HOLD: Penalty'], ['nhl', 'Tripping penalty', 'pen HOLD: Penalty'], ['nhl', 'Holding the stick', 'pen HOLD: Penalty'], ['nhl', 'Power play', 'pp: Power play'], ['nhl', '5-on-3', 'pp: Power play'], ['nba', 'Clock stopped', 'delay HOLD: Play stopped'], ['nba', 'Shot clock violation', 'dead HOLD: Shot clock violation'], ['soccer', 'Goal! Arsenal 1-0', 'goal: Goal']]);
    is('the name after "Foul on" ends at a full stop and before the next thing\'s capital — initials and double names kept', [['nba', 'Foul on Tatum. Brown to the line', 'foul HOLD: Foul on Tatum'], ['nba', 'Foul on Luka Doncic Free throws', 'foul HOLD: Foul on Luka Doncic'], ['nba', 'Foul on Tatum And one', 'foul HOLD: Foul on Tatum'],
      ['nba', 'Technical foul on P.J. Washington', 'foul HOLD: Foul on P.J. Washington'], ['nba', 'Foul on D. Green', 'foul HOLD: Foul on D. Green'], ['nba', 'Personal foul on Shai Gilgeous-Alexander', 'foul HOLD: Foul on Shai Gilgeous-Alexander'], ['nba', 'Foul on De\'Aaron Fox', 'foul HOLD: Foul on De\'Aaron Fox'], ['nba', 'Shooting foul on Jaylen Brown (2 FT)', 'foul HOLD: Foul on Jaylen Brown']]);
    // the side: a team's name that is a player's
    const g = { awayTeam: { key: 'DAL', name: 'Mavericks' }, homeTeam: { key: 'WAS', name: 'Wizards' } }, nm = { a: ['DAL', 'Mavericks', 'Dallas', 'Dallas Mavericks'], h: ['WAS', 'Wizards', 'Washington', 'Washington Wizards'] };
    const side = rows => rows.map(([t, want]) => [t, want, S.stopSide(t, g, nm)]);
    const pl = side([['P.J. Washington to the line', ''], ['Touchdown Dallas Goedert 12 yd pass', '']]);
    check('the side: a player is never a team — "P.J. Washington to the line", "Touchdown Dallas Goedert …"', pl.every(r => r[1] === r[2]), pl);
    const tm = side([['Timeout Washington', 'h'], ['Timeout: Washington Wizards', 'h'], ['Washington Timeout', 'h'], ['Washington takes a timeout', 'h'], ['Foul on Washington', 'h'], ['Dallas Mavericks timeout', 'a'], ['Timeout: WAS', 'h'], ['Kyrie Irving (Dallas) to the line', 'a'], ['Jump ball: Dallas vs Washington', '']]);
    check('…a team is still a team (its own second word, or one of the notice\'s, after its name)', tm.every(r => r[1] === r[2]), tm.filter(r => r[1] !== r[2]));
    const tc = side([['Dallas Personal Foul', 'a'], ['Mavericks Offensive Foul', 'a'], ['Washington Shooting Foul', 'h'], ['Dallas Team Timeout', 'a'], ['Washington Official Timeout', 'h'], ['Wizards Injury Timeout', 'h'], ['Washington Jump Ball', 'h']]);
    check('…also before a stoppage\'s own word written with a capital — "Dallas Personal Foul", "Mavericks Offensive Foul", "Dallas Team Timeout" (the build before the fixes had these right)', tc.every(r => r[1] === r[2]), tc.filter(r => r[1] !== r[2]));
    // a notice that is no stoppage never holds a running clock: Real read by /light alone (the live check every 60 s, the clock read every 15 s)
    const flow = (sport, notice, a = { key: 'TOR', name: 'Maple Leafs' }, h = { key: 'BOS', name: 'Bruins' }) => {
      const T = tab(sport, a, h, null);
      const read = (s, left) => { const was = T.cur.game; T.cur.game = { ...was, ...T.pickGame(T.G(2, left)) }; T.cur.gameAt = T.at(s); T.noteObs(T.cur.game, T.at(s), 'read'); T.stopSee(was, T.cur.game, T.at(s), 'read'); }; // (the 15-second clock read's lines)
      T.see(T.G(2, 1060), 0); read(15, 1045); read(30, 1030); read(45, 1015); T.see(T.G(2, 1000, N(notice)), 60);
      return [T.clock(67), T.clock(74)];
    };
    for (const [sport, notice] of [['nhl', 'Shot on goal by Matthews'], ['nhl', 'Penalty expired'], ['nfl', 'No flag on the play']]) {
      const c = flow(sport, notice);
      check(`"${notice}" with a live check: the clock runs on (7 s and 14 s later, 993 and 986)`, c.every((x, i) => !!x && !x.stopped && Math.abs(x.left - (993 - 7 * i)) < 1.5), c);
    }
    const c = flow('nba', 'BOS is out of timeouts', BOS, DAL);
    check('"BOS is out of timeouts" with a live check: the clock runs on', c.every((x, i) => !!x && !x.stopped && Math.abs(x.left - (993 - 7 * i)) < 1.5), c);
  });

  // ---- 5. the 15-second clock read: the real half-second interval, its /light answered by a stand-in Real
  await part(5, 'the 15-second clock read', async () => {
    const timers = [], reads = [];
    const OSU = { key: 'OSU', name: 'Buckeyes' }, MICH = { key: 'MICH', name: 'Wolverines' };
    const G = (left, notice) => RG('ncaaf', 2, left, { id: 7, awayTeamScore: 10, homeTeamScore: 7, awayTimeoutsLeft: 3, homeTimeoutsLeft: 3,
      additionalInfo: { displayMinutes: Math.floor(left / 60), displaySeconds: left % 60, possessionTeamId: 1, down: 2, distanceToGo: 7, ...(notice ? { ephemeralInfo: { display: notice } } : {}) } }, MICH, OSU);
    let light = G(500, 'Timeout: OSU');
    const f = async (url, init = {}) => { const p = new URL(url).pathname; reads.push(`${init.method || 'GET'} ${p}`); await sleep(1); return { status: 200, ok: true, headers: { get: () => null }, json: async () => (/\/light$/.test(p) ? { game: light } : {}) }; };
    const S = load(['cur', 'view', 'stopSee', 'stopShow', 'stopReport', 'clockObs', 'noteClock', 'wrappedFetch', '~stopSign', 'setUi: v => { ui = v; }'], { settings: { minConf: 60 } },
      { fetch: f, doc: { hidden: false, title: '' }, setInterval: (fn, ms) => { timers.push([fn, ms]); return 0; }, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); reads.length = 0; // (Real's page signs in)
    const tick = timers.find(([fn, ms]) => ms === 300 && /CLOCK_READ_MS/.test(String(fn))); // (1.66: every 300 ms — half a second before)
    if (!tick) throw new Error('the half-second interval with the clock read was not found');
    S.setUi({ body: { querySelector: s => (/\.lt/.test(s) ? {} : null), querySelectorAll: () => [] } }); // (a ticking line on screen)
    Object.assign(S.cur, { key: 'ncaaf:7', sport: 'ncaaf', watch: { sport: 'ncaaf', id: 7 }, data: null }); S.view.open = true;
    const liveCheck = game => { const was = S.cur.game, at = Date.now(); S.cur.game = game; S.cur.gameAt = at; const r = was ? S.stopSee(was, game, at, 'read') : false; S.noteClock(); return r; }; // (the live check's own lines)
    const tally = () => { const m = /: (\d+) seen/.exec(S.stopReport() || ''); return m ? +m[1] : 0; };
    liveCheck(G(520)); off += 30000; liveCheck(G(510)); off += 30000;
    const first = liveCheck(G(500, 'Timeout: OSU')), at0 = S.stopSign && S.stopSign.at;
    check('a live check brings "Timeout: OSU": a stoppage, the clock held', first === true && tally() === 1 && !!S.stopSign && S.stopSign.kind === 'timeout' && S.stopSign.side === 'h', { first, sign: S.stopSign });
    off += 20000; tick[0](); await until(() => reads.length > 0); await sleep(30); // (20 s on, the real interval: one clock read — the timeout still on, the same clock and notice)
    check('20 s on the interval reads Real\'s clock once: one GET of the game\'s /light, nothing else', reads.length === 1 && reads[0] === 'GET /games/7/sport/ncaaf/light', reads);
    const ai = S.cur.game.additionalInfo || {};
    check('…the panel\'s game keeps what the read\'s copy leaves out: the possession, the down and distance', ai.possessionTeamId === 1 && ai.down === 2 && ai.distanceToGo === 7 && ai.displayMinutes === 8, ai);
    check('…and the notice it stood on', !!ai.ephemeralInfo && ai.ephemeralInfo.display === 'Timeout: OSU' && !('liveNote' in S.cur.game), { additionalInfo: ai, liveNote: S.cur.game.liveNote });
    off += 40000;
    const again = liveCheck(G(500, 'Timeout: OSU')); // (the next live check: Real still shows the same notice)
    check('the next live check, the same notice still up: no second stoppage — one seen, the sign dated as it was', again === false && tally() === 1 && S.stopSign.at === at0 && S.clockObs.filter(x => x.stop).length === 1, { again, tally: tally(), moved: S.stopSign && S.stopSign.at - at0, stops: S.clockObs.filter(x => x.stop).length });
    light = G(480); off += 20000; reads.length = 0; tick[0](); await until(() => reads.length > 0); await sleep(30); // (play on, the notice down: the next clock read)
    check('the next clock read (play on, 8:00 left): the clock taken, the possession still there', reads.length === 1 && S.cur.game.timeRemainingMinutes === 8 && S.cur.game.timeRemainingSeconds === 0 && (S.cur.game.additionalInfo || {}).possessionTeamId === 1 && !S.stopShow(), { reads, clock: [S.cur.game.timeRemainingMinutes, S.cur.game.timeRemainingSeconds], additionalInfo: S.cur.game.additionalInfo });
  });
  off = 0;

  // ---- 6. a timeout by the count
  await part(6, 'a timeout by the count', () => {
    { const S = tab(); S.see(S.G(3, 400), 0); S.see(S.G(3, 385), 15);
      const r = S.see(S.G(3, 372, { homeTimeoutsLeft: 4 }), 30), sg = S.sign();
      check('a team\'s timeouts going down, the channel looking for 30 s in this period: a timeout by the count, the clock held', r === true && !!sg && sg.kind === 'timeout' && sg.by === 'count' && sg.side === 'h' && sg.left === 372 && sg.held && S.tally() === 1, { r, sg });
      // the words a moment after the count: the same timeout, named
      const r2 = S.see(S.G(3, 372, { homeTimeoutsLeft: 4, ...N('Timeout: Mavericks') }), 33), s2 = S.sign();
      check('the words 3 s after the count: the same stoppage, now told by its words — one seen, one stop sighting, its clock and time as first held', r2 === true && S.tally() === 1 && S.stops() === 1 && !!s2 && s2.by === '' && s2.at === 30 && s2.left === 372 && s2.side === 'h' && S.words(34) === 'Timeout · DAL', { r2, tally: S.tally(), stops: S.stops(), s2 });
      const r3 = S.see(S.G(3, 372, { homeTimeoutsLeft: 4, ...N('Timeout: Celtics') }), 60), s3 = S.sign();
      check('…the other team\'s timeout after it is another stoppage', r3 === true && S.tally() === 2 && !!s3 && s3.side === 'a' && s3.at === 60, { r3, tally: S.tally(), s3 }); }
    { const S = tab(); S.see(S.G(3, 400), 0);
      const r = S.see(S.G(3, 396, { homeTimeoutsLeft: 4 }), 4.5);
      check('a count lower 4.5 s after the channel\'s first look is no timeout (under 20 s of looking: nothing to compare with yet)', r === false && S.tally() === 0 && !S.stopSign, { r, sg: S.sign() }); }
    { const S = tab(); S.see(S.G(3, 400), 0);
      const r1 = S.see(S.G(3, 390, N('Timeout: Celtics')), 10); S.see(S.G(3, 390, N('Timeout: Celtics')), 40); S.see(S.G(3, 380, N('Timeout: Celtics')), 80); // (play on again: 390 → 380)
      const r2 = S.see(S.G(3, 365, { ...N('Timeout: Celtics'), awayTimeoutsLeft: 3 }), 95), c = S.clock(105);
      check('the count that trails a timeout\'s words (85 s later, play on again) is that timeout, not another: no sign', r1 === true && r2 === false && S.tally() === 1 && S.sign().at === 10, { r1, r2, tally: S.tally(), sg: S.sign() });
      check('…and the clock, running again, is not held by it', !!c && !c.stopped && c.left < 364 && S.words(105) === '', { c, words: S.words(105) }); }
    { const S = tab(); S.see(S.G(3, 400), 0); S.see(S.G(3, 390, N('Timeout')), 30);
      const r = S.see(S.G(3, 380, { ...N('Timeout'), homeTimeoutsLeft: 4 }), 70);
      check('…the same after words that name no team ("Timeout")', r === false && S.tally() === 1, { r, tally: S.tally() }); }
    { const S = tab(); S.see(S.G(3, 400), 0); S.see(S.G(3, 390, N('Timeout: Celtics')), 30);
      const r = S.see(S.G(3, 380, { ...N('Timeout: Celtics'), homeTimeoutsLeft: 4 }), 70), sg = S.sign();
      check('…but the other team\'s count going down is its own timeout', r === true && S.tally() === 2 && !!sg && sg.side === 'h' && sg.by === 'count', { r, sg }); }
    { const S = tab(); S.see(S.G(3, 400), 0); S.see(S.G(3, 390, N('Timeout: Celtics')), 30); for (let s = 60; s <= 240; s += 30) S.see(S.G(3, 420 - s), s);
      const r = S.see(S.G(3, 150, { awayTimeoutsLeft: 3 }), 270), sg = S.sign();
      check('…and the same team\'s count 4 minutes after its worded timeout is a new one', r === true && S.tally() === 2 && !!sg && sg.by === 'count' && sg.side === 'a', { r, sg }); }
    // a new period: the counts the rules set lower there are no timeout
    { const S = tab(); Object.assign(S.cur, { game: S.G(4, 5, { awayTimeoutsLeft: 3, homeTimeoutsLeft: 1, homeTeamScore: 60 }), gameAt: S.at(0) }); S.stopSee(null, S.cur.game, S.at(0), 'read'); S.noteClock();
      const P = (per, left) => ({ ...PUSH(per, left), homeTeamScore: 60 });
      S.storeGame(P(4, 5), S.at(1)); S.storeGame(P(4, 0), S.at(6)); S.storeGame(P(5, 300), S.at(120)); // (Real's store: the 4th ends level, overtime at 5:00)
      const r = S.see(S.G(5, 300, { awayTimeoutsLeft: 2, homeTimeoutsLeft: 2, homeTeamScore: 60 }), 125); // (the live check's /light: overtime's 2 each — the away side's 3 → 2)
      check('overtime seen first by Real\'s store, then /light with the overtime counts (3 → 2): no timeout, nothing on the LIVE line', r === false && S.tally() === 0 && S.words(126) === '', { r, sg: S.sign(), words: S.words(126) }); }
    { const S = tab(); S.see(S.G(3, 30), 0); S.see(S.G(3, 5), 25); S.see(S.G(4, 720), 150);
      const r = S.see(S.G(4, 715, { awayTimeoutsLeft: 3 }), 160);
      check('a count lower 10 s into a period as this channel saw it: no timeout', r === false && S.tally() === 0, { r, sg: S.sign() });
      const S2 = tab(); S2.see(S2.G(3, 30), 0); S2.see(S2.G(3, 5), 25); S2.see(S2.G(4, 720), 150); S2.see(S2.G(4, 715), 160);
      const r2 = S2.see(S2.G(4, 700, { awayTimeoutsLeft: 3 }), 175), sg = S2.sign();
      check('…25 s into it: a timeout by the count', r2 === true && !!sg && sg.by === 'count' && sg.side === 'a' && sg.left === 700, { r2, sg }); }
  });

  // ---- 7. the panel kept whole on screen: the real fitBody / d2Fit / panelDrag on stand-in panels (a wrap 420 wide: an 80 px head and
  //         bars, a list of 2000 px cut by its max-height; the stylesheet's own place: top 64, right 14, the list calc(100vh - 150px))
  await part(7, 'the panel during its first drag', () => {
    const W = 1280, H = 800, docL = {}, winL = {};
    const doc = { hidden: false, title: '', addEventListener: (t, fn) => { (docL[t] ||= []).push(fn); } };
    const S = load(['fitBody', 'd2Fit', 'panelDrag', 'settings', 'setUi: v => { ui = v; }', 'setRoot: v => { root = v; host = {}; }', 'setD2: v => { d2Root = v; }'], { settings: { minConf: 60 } },
      { doc, win: { innerWidth: W, innerHeight: H, addEventListener: (t, fn) => { (winL[t] ||= []).push(fn); } } });
    const px = v => (v && /px$/.test(v) ? parseFloat(v) : null);
    const panel = () => {
      const body = { style: { maxHeight: '' }, scrollHeight: 2000, getBoundingClientRect() { const mh = px(this.style.maxHeight); return { height: Math.min(2000, mh != null ? mh : H - 150) }; } };
      const wrap = { style: {}, querySelector: s => (s === '.body' ? body : null), getBoundingClientRect() { const l = px(this.style.left), t = px(this.style.top), h = 80 + body.getBoundingClientRect().height; return { left: l != null ? l : W - 14 - 420, top: t != null ? t : 64, width: 420, height: h, bottom: (t != null ? t : 64) + h }; } };
      const hl = {}, head = { addEventListener: (t, fn) => { hl[t] = fn; } };
      return { body, wrap, head, hl, where: () => { const r = wrap.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, list: body.style.maxHeight, left: wrap.style.left }; } };
    };
    const ev = (x, y) => ({ button: 0, isPrimary: true, pointerId: 1, clientX: x, clientY: y, target: {}, cancelable: false });
    const move = (x, y) => { for (const f of docL.pointermove || []) f(ev(x, y)); }, up = (x, y) => { for (const f of docL.pointerup || []) f(ev(x, y)); };
    // the main panel
    const p = panel();
    S.setUi({ body: p.body, find: null, gl: null, wbar: null }); S.setRoot({ querySelector: s => (s === '.wrap' ? p.wrap : null) });
    S.panelDrag(p.head, p.wrap, pos => { S.settings.panelPos = pos; S.fitBody(); }, () => S.fitBody()); // (as mount() wires it, less the save to storage)
    S.fitBody(); const w0 = p.where();
    check('a panel never moved: the stylesheet\'s own place and height', w0.top === 64 && w0.list === '' && !w0.left, w0);
    p.hl.pointerdown(ev(900, 80)); move(900, 780); const w1 = p.where();
    check('its very first drag, pulled to the bottom and still held: its list is cut as it goes — whole on screen', w1.bottom <= H && w1.top === 580 && w1.list === '132px', w1);
    up(900, 780); const w2 = p.where();
    check('…let go: the same place, kept', w2.bottom <= H && w2.top === 580 && w2.list === '132px' && !!S.settings.panelPos && S.settings.panelPos.y === 580, { w2, pos: S.settings.panelPos });
    p.hl.pointerdown(ev(900, 600)); move(900, 300); const w3 = p.where(); move(900, 780); const w4 = p.where(); up(900, 780);
    check('a second drag, up then down, held: fitted all the way', w3.top === 280 && w3.list === '432px' && w4.top === 580 && w4.list === '132px' && w4.bottom <= H, { w3, w4 });
    S.settings.panelPos = null; S.fitBody(); const w5 = p.where(); // ("Put it back" pressed in another tab: this tab's settings take panelPos = null — then a render's fitBody)
    check('its place taken away by another tab ("Put it back"): back in its usual place, whole on screen — never left where it was with nothing fitting it', w5.top === 64 && !w5.left && w5.list === '' && w5.bottom <= H, w5);
    S.settings.panelPos = { x: 700, y: 500 }; S.fitBody(); const w6 = p.where();
    check('a place kept is still fitted', w6.top === 500 && w6.list === '212px' && w6.bottom <= H, w6);
    // the second panel
    const q = panel();
    S.setD2({ querySelector: s => (s === '.wrap' ? q.wrap : s === '.body' ? q.body : null) });
    S.panelDrag(q.head, q.wrap, pos => { S.settings.d2Pos = pos; S.d2Fit(); }, () => S.d2Fit()); // (as d2Mount wires it, less the save)
    q.hl.pointerdown(ev(900, 80)); move(900, 780); const d1 = q.where();
    check('the second panel\'s very first drag, held at the bottom: whole on screen too', d1.bottom <= H && d1.top === 580 && d1.list === '132px', d1);
    up(900, 780); const d2 = q.where();
    S.settings.d2Pos = null; S.d2Fit(); const d3 = q.where();
    check('…and its place taken away by another tab: back in its usual place', d2.top === 580 && !!d2.left && d3.top === 64 && !d3.left && d3.list === '', { d2, d3 });
    check('one resize listener for both panels', (winL.resize || []).length === 1, (winL.resize || []).length);
  });

  // ---- 8. a notice found after a long gap
  await part(8, 'a look after a long gap', () => {
    { const S = tab(); S.see(S.G(2, 700), 0); S.see(S.G(2, 690, N('Tatum makes 3-pt jump shot')), 60);
      // … 9 minutes in another tab; the game went on (the same quarter: 690 → 420) …
      const r = S.see(S.G(2, 420, N('Foul on Jaylen Brown')), 600), c = S.clock(612);
      check('back after 9 minutes, Real still holding a foul\'s notice: no stoppage of this moment — no sign, no words', r === false && S.tally() === 0 && S.words(601) === '' && S.stops() === 0, { r, tally: S.tally(), words: S.words(601) });
      // (1.69.0 (L2) — the user, Dec 17 2026: "time just goes up and down": a move that isn't real time — 270 s of clock in 9 minutes —
      //  ran at the share up to 1.69, so "12 s on it has moved"; it now waits at Real's number for Real's next sighting. The notice still
      //  holds nothing: no stop, not taken as stopped)
      check('…and the clock is not held by it (no stop: not stopped; 1.69.0 waits at Real\'s number for its next sighting rather than running on)', !!c && !c.stopped && c.state !== 'stopped' && c.left <= 420, c);
      const r2 = S.see(S.G(2, 400, N('Timeout: Celtics')), 630);
      check('…the next look, 30 s on, with a new notice: a stoppage', r2 === true && S.tally() === 1 && S.words(631) === 'Timeout · BOS', { r2, words: S.words(631) }); }
    { const S = tab(); S.see(S.G(2, 700), 0); S.see(S.G(2, 690), 60);
      const r = S.see(S.G(2, 500, { awayTimeoutsLeft: 3 }), 250);
      check('a count lower after 3 minutes 10 without a look: a first look again, no timeout', r === false && S.tally() === 0, { r, sg: S.sign() });
      const r2 = S.see(S.G(2, 480, { awayTimeoutsLeft: 2 }), 280), sg = S.sign();
      check('…a count going down 30 s after that look is a timeout', r2 === true && !!sg && sg.by === 'count' && sg.side === 'a', { r2, sg }); }
    { const S = tab(); S.see(S.G(2, 700), 0); S.see(S.G(2, 690), 60);
      const r = S.see(S.G(2, 600, N('Foul on Jaylen Brown')), 230);
      check('a gap under 3 minutes (2:50) is no gap: the notice is a stoppage', r === true && S.tally() === 1, { r, tally: S.tally() }); }
  });

  // ---- 9. what is shown
  await part(9, 'the words beside the clock', () => {
    // the side shown unless the label already names who ("Foul on …")
    const PHI = { key: 'PHI', name: 'Eagles' }, DALc = { key: 'DAL', name: 'Cowboys' };
    const F = tab('nfl', PHI, DALc, { a: ['PHI', 'Eagles', 'Philadelphia'], h: ['DAL', 'Cowboys', 'Dallas'] });
    F.see(F.G(2, 400), 0); F.see(F.G(2, 380, N('Flag on the play — holding, Eagles')), 20);
    check('"Flag on the play — holding, Eagles": the side is shown ("Flag on the play · PHI")', F.sign().side === 'a' && F.words(21) === 'Flag on the play · PHI', { side: F.sign().side, words: F.words(21) });
    F.see(F.G(2, 380, N('Touchdown Dallas Goedert 12 yd pass')), 40);
    check('"Touchdown Dallas Goedert 12 yd pass" (an Eagle, in Dallas): no side', F.words(41) === 'Touchdown', F.words(41));
    const B = tab(); B.see(B.G(3, 400), 0); B.see(B.G(3, 390, N('Personal foul on Jaylen Brown (Celtics)')), 10);
    check('"Foul on Jaylen Brown" says who already: no side after it', B.sign().side === 'a' && B.words(11) === 'Foul on Jaylen Brown', { side: B.sign().side, words: B.words(11) });
    const W = tab('nba', DAL, { key: 'WAS', name: 'Wizards' }, { a: ['DAL', 'Mavericks', 'Dallas', 'Dallas Mavericks'], h: ['WAS', 'Wizards', 'Washington', 'Washington Wizards'] });
    W.see(W.G(3, 400), 0); W.see(W.G(3, 390, N('P.J. Washington to the line')), 10);
    check('DAL @ WAS, "P.J. Washington to the line" (he plays for Dallas): "Free throws", no side', W.words(11) === 'Free throws', W.words(11));
    // words that stop no clock go when Real takes the notice down
    const ARS = { key: 'ARS', name: 'Arsenal' }, CHE = { key: 'CHE', name: 'Chelsea' };
    const sg = (S, x = {}) => S.G(2, 0, { timeRemainingMinutes: 70, timeRemainingSeconds: 0, ...x });
    const V = tab('soccer', ARS, CHE, null); V.see(sg(V), 0); V.see(sg(V, N('VAR check — possible penalty')), 5);
    const v1 = V.words(7); V.see(sg(V), 10); const v2 = V.words(12); V.see(sg(V, N('Play continues')), 15); const v3 = V.words(50);
    check('soccer\'s "VAR check" (its clock runs): shown while the notice is up, gone once Real took it down', v1 === 'VAR check' && v2 === '' && v3 === '', { v1, v2, v3 });
    const V2 = tab('soccer', ARS, CHE, null); V2.see(sg(V2), 0); V2.see(sg(V2, N('VAR check — possible penalty')), 5); V2.see(sg(V2, N('VAR check — possible penalty')), 35);
    check('…a notice still up stays for its minute, no longer', V2.words(50) === 'VAR check' && V2.words(66) === '', [V2.words(50), V2.words(66)]);
    // the LIVE clock's title: "clock stopped (…)" only with words that stop the clock
    const title = (notice, s9) => {
      const TOR = { key: 'TOR', name: 'Maple Leafs' }, BRU = { key: 'BOS', name: 'Bruins' };
      const S = load(['cur', 'view', 'storeGame', 'clockNow', 'tickLive', 'stopSee', 'stopShow', 'setUi: v => { ui = v; }', 'setBase: v => { tickBase = v; }'], { settings: { minConf: 60 } }, { doc: { hidden: false, title: '' } });
      const now = Date.now(), at = s => now - 20000 + s * 1000, P = (left, txt) => ({ ...PUSH(2, left, txt), awayTeamScore: 1, homeTeamScore: 1 });
      Object.assign(S.cur, { key: 'nhl:9', sport: 'nhl', watch: { sport: 'nhl', id: 9 }, data: null, game: RG('nhl', 2, 602, { awayTeamScore: 1, homeTeamScore: 1 }, TOR, BRU), gameAt: at(-2) }); S.view.open = true;
      S.stopSee(null, S.cur.game, at(-2), 'read'); S.storeGame(P(602), at(-2));
      for (let s = 0; s <= 8; s++) S.storeGame(P(600 - s), at(s));
      S.storeGame(P(591, notice), at(9)); if (s9) S.storeGame(P(590, notice), at(10)); // (then the whistle: Real's store goes quiet)
      const el = { title: '', textContent: '', classList: { contains: () => false, toggle() {} }, closest: () => null, hasAttribute() { return !!this.title; }, removeAttribute() { this.title = ''; }, setAttribute(k, v) { if (k === 'title') this.title = v; }, getAttribute(k) { return k === 'title' ? this.title : null; } };
      S.setUi({ body: { querySelectorAll: s => (s === '.gclk' ? [el] : []), querySelector: () => null } }); S.setBase({ period: 2, left: 590 });
      S.tickLive();
      const c = S.clockNow(), sh = S.stopShow();
      return { title: el.title, stopped: !!(c && c.stopped), words: sh ? sh.label : '', clk: !!(sh && sh.clk) };
    };
    const t1 = title('Delayed penalty — BOS', true);
    check('hockey\'s "Delayed penalty" (it stops no clock) showing while Real\'s store has gone quiet: the title says "clock stopped", never "(Delayed penalty …)"', t1.stopped && t1.words === 'Delayed penalty' && !t1.clk && /^clock stopped — /.test(t1.title) && !/Delayed/.test(t1.title), t1);
    const t2 = title('Timeout TOR', false);
    check('…words that do stop the clock are in it: "clock stopped (Timeout · TOR)"', t2.stopped && t2.clk && /^clock stopped \(Timeout · TOR\) — /.test(t2.title), t2);
  });
  await part(9, 'a lead pick is one row with its −0.5', () => {
    const S = load(['betOf', 'tagBets', 'sorted', 'settings'], { settings: { minConf: 60, totalsHigh: false } });
    const names = { a: ['SVA', 'Savannah St'], h: ['WCU', 'Western Carolina'] };
    const lead = { market: 'WCU to lead at half-time', pick: 'WCU', team: 'WCU', counts: 'score', confidence: 70, line: '' };
    const sp = { market: '1st Half Spread', pick: 'WCU -0.5', team: 'WCU', counts: 'score', confidence: 66, line: '-0.5' };
    const opp = { market: '1st Half Spread', pick: 'SVA +0.5', team: 'SVA', counts: 'score', confidence: 64, line: '+0.5' };
    const game = { market: 'Spread', pick: 'WCU -0.5', team: 'WCU', counts: 'score', confidence: 61, line: '-0.5' };
    const bl = S.betOf(lead, false, false, names, 'ncaam'), bs = S.betOf(sp, false, false, names, 'ncaam');
    check('betOf: "WCU to lead at half-time" is the 1st half\'s WCU −0.5', !!bl && !!bs && bl.k === bs.k && bl.d === bs.d && bl.l === -0.5, { bl, bs });
    const by2 = S.betOf({ market: 'WCU leading by 10+ at half-time', pick: 'Yes', team: 'WCU', counts: 'score', confidence: 70 }, false, false, names, 'ncaam');
    check('…a lead by 10+ is not', !by2 || by2.k !== bs.k, by2);
    const pred = { team_picks: [lead, sp, opp, game].map(x => ({ ...x })), player_props: [] };
    S.tagBets(pred, names, 'ncaam');
    const r = S.sorted(pred.team_picks, 60), row = t => `${t.market} / ${t.pick}`, folded = r.folded.map(f => `${row(f.t)} (${f.why})`).sort();
    check('one row a bet: the lead pick shown, the same half\'s WCU −0.5 folded into it as the same bet, SVA +0.5 as its other side — the game\'s own −0.5 is another bet',
      r.show.map(row).join(' | ') === 'WCU to lead at half-time / WCU | Spread / WCU -0.5' && folded.join(' | ') === '1st Half Spread / SVA +0.5 (side) | 1st Half Spread / WCU -0.5 (same)' && r.folded.every(f => f.into && f.into.market === 'WCU to lead at half-time'), { show: r.show.map(row), folded });
  });

  Date.now = realNow;
  console.log(`by finding — ${Object.keys(by).map(k => `${k}: ${by[k].n} checks${by[k].bad ? ` (${by[k].bad} WRONG)` : ''}`).join(' · ')}`);
  console.log(`${n} checks, ${bad} wrong`);
  process.exit(bad ? 1 : 0);
})();
