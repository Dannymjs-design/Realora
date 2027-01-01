// 1.58.1 — what 1.57 left open, part one: Real's stoppage words arrived only once a minute.
//   pickGame (Real's store pushes, the 15-second clock read) and the in-page listener's copy kept neither the live notice nor the two
//   timeout counts, so stopSee heard a stoppage only with the live check's /light. Now both go with every sighting:
//   - a push that changes only the notice or a count is heard at once — and is never a new sighting of Real's clock;
//   - Real's two channels (the store's pushes, the /light reads) each have their own "before", and the same notice told by both is one
//     stoppage: a store that runs behind /light, or ahead of it, never makes a second sign or a false one;
//   - the panel's game never carries the store's liveNote; additionalInfo is merged, never replaced, by the 15-second read.
// Run: node tests/v1581_unit.js   (V1581_FILE=<an older copy of the script> runs it on one)
'use strict';
const { load: load0 } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.V1581_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const load = (names, store = {}) => load0(names, store, { file: process.env.V1581_FILE || undefined });
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const part = (what, fn) => { try { fn(); } catch (e) { check(`${what} (this part could not run)`, false, String((e && e.message) || e).slice(0, 200)); } };

const now = Date.now(), at = s => now - 120000 + Math.round(s * 1000);
/** Real's game as its store holds it (a whole object: the socket's pushes are merged into it). */
const RG = (left, x = {}) => ({ id: 9, sport: 'nba', status: 'InProgress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: left % 60, awayTeamId: 1, homeTeamId: 2,
  awayTeam: { key: 'BOS', name: 'Celtics' }, homeTeam: { key: 'DAL', name: 'Mavericks' }, awayTeamScore: 60, homeTeamScore: 55, awayTimeoutsLeft: 4, homeTimeoutsLeft: 5, additionalInfo: { possessionTeamId: 1 }, ...x });
const note = t => ({ additionalInfo: { possessionTeamId: 1, ephemeralInfo: t ? { display: t } : null } });
const NAMES = ['pickGame', 'storeGame', 'stopSee', 'stopShow', 'stopReport', 'clockNow', 'clockObs', 'cur', 'view', 'settings', 'pageAgent', '~stopSign', '~storeSeen'];
const start = (first = RG(400)) => {
  const S = load(NAMES, { settings: { minConf: 60 } });
  Object.assign(S.cur, { key: 'nba:9', sport: 'nba', watch: { sport: 'nba', id: 9 }, game: RG(400), gameAt: at(0), data: { names: { a: ['BOS', 'Celtics'], h: ['DAL', 'Mavericks'] } } });
  S.push = (g, s) => S.storeGame(S.pickGame(g), at(s)); // (as the half-second look at Real's store does)
  S.push(first, 0); // (the first look: nothing counted)
  return S;
};
const stops = S => S.clockObs.filter(x => x.stop).length, plain = S => S.clockObs.filter(x => !x.stop).length;
const tally = S => { const m = /nba:9: (\d+) seen/.exec(S.stopReport() || ''); return m ? +m[1] : 0; };

part('what a sighting carries', () => {
  const S = load(['pickGame', 'pageAgent']);
  const a = S.pickGame(RG(400, { ...note('Timeout: Celtics'), awayTimeoutsLeft: 3 })), b = S.pickGame(RG(400)), c = S.pickGame({ ...RG(400), additionalInfo: undefined, awayTimeoutsLeft: undefined, homeTimeoutsLeft: undefined });
  check('a sighting of Real\'s game carries the live notice\'s words and both timeout counts', a.liveNote === 'Timeout: Celtics' && a.awayTimeoutsLeft === 3 && a.homeTimeoutsLeft === 5, a);
  check('…no notice now: the words are empty (a notice that ended is heard too); a game without the details carries none', b.liveNote === '' && !('liveNote' in c) && !('awayTimeoutsLeft' in c), { b: b.liveNote, c });
  check('…only the words: never the notice object, never anything else of additionalInfo', typeof a.liveNote === 'string' && (!a.additionalInfo || !('ephemeralInfo' in a.additionalInfo)) && !JSON.stringify(a).includes('possessionTeamId'), a);
  const long = S.pickGame(RG(400, note(`Timeout   ${'x'.repeat(400)}`)));
  check('…the words tidied and cut at 140 characters', long.liveNote.length === 140 && long.liveNote.startsWith('Timeout x'), long.liveNote.length);
  const pa = Function.prototype.toString.call(S.pageAgent);
  check('the listener in the page (a script run beside the page) sends the same: liveNote and both counts', /o\.liveNote\s*=/.test(pa) && /'awayTimeoutsLeft', 'homeTimeoutsLeft'/.test(pa) && /slice\(0, 140\)/.test(pa));
});

part('a notice with the store\'s push', () => {
  const S = start();
  for (let k = 1; k <= 4; k++) S.push(RG(400 - k), k); // (Real's clock running: a sighting a second)
  const seenBefore = S.storeSeen.n, plainBefore = plain(S);
  S.push(RG(396, note('Timeout: Celtics')), 4.4); // (the notice alone — Real's clock said nothing new)
  const sg = S.stopSign;
  check('a notice that comes with a store push is heard at once: the sign, its words and side, the clock held at Real\'s number', !!sg && sg.kind === 'timeout' && sg.side === 'a' && sg.held && sg.left === 396 && sg.at === at(4.4), sg);
  check('…and it is no new sighting of Real\'s clock: one stop sighting at Real\'s number, nothing else added, the store\'s count as it was', stops(S) === 1 && plain(S) === plainBefore && S.storeSeen.n === seenBefore, { stops: stops(S), plain: plain(S), plainBefore, n: S.storeSeen.n, seenBefore });
  const c1 = S.clockNow(at(30));
  check('…25 s on, nothing since: the clock holds there, known stopped', !!c1 && Math.abs(c1.left - 396) < 0.6 && c1.stopped, c1 && { left: c1.left, stopped: c1.stopped });
  check('…the panel\'s game never carries the store\'s liveNote, and keeps its own details', !('liveNote' in S.cur.game) && S.cur.game.additionalInfo.possessionTeamId === 1, S.cur.game.additionalInfo);
  S.push(RG(396), 50); // (the notice gone, the clock where it was)
  const c2 = S.clockNow(at(55));
  check('the notice ending is no sighting either: still held until Real\'s clock is seen moving', plain(S) === plainBefore && !!c2 && c2.stopped && Math.abs(c2.left - 396) < 0.6, c2 && { left: c2.left, stopped: c2.stopped, plain: plain(S) });
  S.push(RG(395), 60); S.push(RG(394), 61);
  const c3 = S.clockNow(at(62));
  check('…play on: the words go and the clock runs', !S.stopShow(at(62)) && !!c3 && c3.left < 395 && !c3.stopped, c3 && { left: c3.left, stopped: c3.stopped });
});

part('a notice with the clock\'s own push', () => {
  const S = start();
  for (let k = 1; k <= 3; k++) S.push(RG(400 - k), k);
  S.push(RG(396, note('Personal foul on Luka Doncic')), 4);
  const last = S.clockObs[S.clockObs.length - 1];
  check('a notice in the same push as the clock\'s change: that sighting is the stop (one entry, at Real\'s number)', S.stopSign && S.stopSign.label === 'Foul on Luka Doncic' && last.stop === true && last.left === 396 && S.clockObs.filter(x => x.at === at(4)).length === 1, last);
});

part('the same notice told by both channels', () => {
  const S = start();
  for (let k = 1; k <= 4; k++) S.push(RG(400 - k), k);
  const light0 = RG(396); S.stopSee(S.cur.game, light0, at(4.2), 'read'); // (the live check's first look)
  S.push(RG(396, note('Timeout: Celtics')), 4.4);
  const sAt = S.stopSign.at;
  const again = S.stopSee(S.cur.game, RG(396, note('Timeout: Celtics')), at(35), 'read'); // (the live check's /light, half a minute later, tells the same)
  check('the store told a timeout; /light telling the same one half a minute later is no second stoppage', again === false && S.stopSign.at === sAt && stops(S) === 1 && tally(S) === 1, { again, at: S.stopSign.at - sAt, stops: stops(S), tally: tally(S) });
  S.push(RG(396), 50); S.push(RG(395), 60); S.push(RG(394), 61); // (the notice gone from the store, play on)
  const stale = S.stopSee(S.cur.game, RG(394, note('Timeout: Celtics')), at(62), 'read');
  check('…/light still holding the old words while the store has moved on: nothing new (its own words did not change)', stale === false && stops(S) === 1, { stale, stops: stops(S) });
  S.stopSee(S.cur.game, RG(393), at(95), 'read');
  S.push(RG(380), 100); S.push(RG(379), 101); S.push(RG(379, note('Timeout: Celtics')), 101.5);
  check('…a second timeout, the same words again: a new stoppage', S.stopSign.at === at(101.5) && S.stopSign.left === 379 && tally(S) === 2, { at: S.stopSign.at - at(101.5), left: S.stopSign.left, tally: tally(S) });
});

part('a store that runs behind /light', () => {
  const S = start();
  for (let k = 1; k <= 4; k++) S.push(RG(400 - k), k);
  S.stopSee(S.cur.game, RG(396), at(4.2), 'read');
  const told = S.stopSee(S.cur.game, RG(396, note('TV Timeout')), at(20), 'read'); // (/light has it first)
  check('/light tells a stoppage the store has not got: heard from /light', told === true && S.stopSign.kind === 'media' && tally(S) === 1, S.stopSign);
  S.push(RG(396, { homeTeamScore: 56 }), 22); // (a store push without the notice — it runs behind)
  const r2 = S.stopSee(S.cur.game, RG(396, { ...note('TV Timeout'), homeTeamScore: 56 }), at(50), 'read');
  check('…a store push without the words in between is not the notice ending: the next /light with the same words is nothing new', r2 === false && tally(S) === 1, { r2, tally: tally(S) });
  S.push(RG(396, { ...note('TV Timeout'), homeTeamScore: 56 }), 52);
  check('…and the store telling it at last is the same stoppage', tally(S) === 1 && S.stopSign.at === at(20), { tally: tally(S), at: S.stopSign.at - at(20) });
});

part('a timeout by the count', () => {
  const S = start();
  for (let k = 1; k <= 24; k++) S.push(RG(400 - k), k); // (the store has been looked at for 20 s and more — STOP_COUNT_WAIT: a count that differs in a channel's first looks is no timeout)
  const plainBefore = plain(S);
  S.push(RG(376, { homeTimeoutsLeft: 4 }), 24.5); // (the count alone)
  check('a team\'s timeouts going down with a store push is a timeout, heard at once — no sighting of the clock', S.stopSign && S.stopSign.kind === 'timeout' && S.stopSign.side === 'h' && S.stopSign.by === 'count' && S.stopSign.left === 376 && plain(S) === plainBefore, S.stopSign);
  check('…the panel\'s game has the new count', S.cur.game.homeTimeoutsLeft === 4 && S.cur.game.awayTimeoutsLeft === 4, [S.cur.game.awayTimeoutsLeft, S.cur.game.homeTimeoutsLeft]);
  const r = S.stopSee(S.cur.game, RG(376, { homeTimeoutsLeft: 4 }), at(50), 'read');
  check('…/light\'s first sight of the lower count is that channel\'s first look: nothing', r === false && tally(S) === 1, { r, tally: tally(S) });
  const S2 = start();
  for (let k = 1; k <= 4; k++) S2.push(RG(400 - k), k);
  S2.push(RG(396, { homeTimeoutsLeft: 4 }), 4.5);
  check('a count that differs in the store\'s first seconds (a store still filling) is no timeout', !S2.stopSign && tally(S2) === 0, S2.stopSign);
});

part('the 15-second clock read', () => {
  check('the 15-second clock read hears the notice from the answer itself', /stopSee\(was, cur\.game, askC, 'read', g\)/.test(SRC));
  check('…and merges additionalInfo (the possession, the down and distance stay) — never replaces it, never keeps liveNote', /const pk = pickGame\(g\); delete pk\.liveNote; cur\.game = (?:sgUp\()?(?:brkFix\()?\{ \.\.\.was, \.\.\.pk, \.\.\.\(pk\.additionalInfo \? \{ additionalInfo: \{ \.\.\.\(was\.additionalInfo \|\| \{\}\), \.\.\.pk\.additionalInfo \} \} : null\) \}/.test(SRC));
});

console.log(`${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
