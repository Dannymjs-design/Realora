// tests/_v1820.js — (1.82.0) the 13 places where a prompt said nothing about a value its schema can't leave out ("no projection", "no range", "no
// games", "no polls"…), each now told what to write there. The one place for the sentences and their put-back, for every test that compares a
// request with an older build's (M56 in tests/_models.js puts them into an OLDER build's request, so the rest of it is still compared byte for byte).
// Words in the three system prompts only: no schema, no field description, no hint, no user text.
//   ITEMS: { no, sys ('reading' | 'picks' | 'grade'), was, now } — `was` stands once in the prompt before 1.82.0, `now` once in it since.
//   TO1820(text) puts them into an older build's text, FROM1820(text) takes them out (a text without them comes back as it is).
'use strict';
const add = (no, sys, before, words, after = '') => ({ no, sys, was: before + after, now: before + words + after });
const ITEMS = [
  add(1, 'picks', "for a spread or result, the picked side's expected margin.", ' A yes / no question with no number of its own (both teams to score, a clean sheet, win to nil, a run in the 1st inning): 0.'),
  { no: 2, sys: 'picks', was: "the reading's low and high for that stat (copy them).", now: "the reading's low and high for that stat (copy them; a stat the reading gives no range for: 0 and 0 — never a range of your own)." },
  add(3, 'picks', "The projection is in the same terms as the line, and the pick's direction must agree with it.", ' A yes / no prop (anytime TD, a goal scorer, a double-double): pick "over" = yes, "under" = no, and line "0.5".'
    + ' Its projection: how many you expect, as a decimal (0.45 touchdowns — never rounded to 0 or 1); a double-double: your chance of it from 0 to 1 (0.35). A stat the reading has no number for (a longest catch): his LAST GAMES average.'), // (3 and 4, one after the other)
  add(5, 'picks', 'alt_hit_rate: the same count for the alt line.', ' No games of his listed: "" for both.', ' (The panel recounts both'),
  add(6, 'picks', 'at half-point lines near their projection and mark the market "(own line)".', ' A game with no player to make a prop of (Real lists none and the reading has no player number to set a line from): player_props is an empty list.', '\n- hit_rate:'),
  { no: 6, sys: 'picks', was: 'Give at least 10 team picks and 15–25 props, spread', now: 'Give at least 10 team picks and 15–25 props where the game has them, spread' },
  add(7, 'reading', 'tennis one entry per set you expect ("S1", "S2"…: games won by each player)', '; golf and UFC: an empty list', '. Build them from'),
  add(7, 'reading', 'tennis: aces, double faults, breaks of serve, games won', '; golf and UFC: an empty list', '. (For team sports'),
  add(8, 'reading', "If YOUR TRACK RECORD lists how Real's crowd majorities have done, use that.", ' No Real poll in the briefing: an empty list. A poll with no votes yet: crowd "".'),
  { no: 9, sys: 'reading', was: "Don't skip columns. For each stat", now: "Don't skip columns — but leave out one that is not a number (a goalie's decision), and write a time as minutes (18:30 → 18.5). For each stat" },
  add(10, 'reading', 'in-game, leave out anything already settled', ' (none left: an empty list)', '. Name a side'),
  add(11, 'grade', 'Give the actual number/outcome in "actual"', ' — for a "void", why, in a few words ("did not play", "not in the box")', '. Copy each'),
  add(11, 'grade', 'Put the deciding fact in "actual"', ' — for "unknown", what the data lacks ("no scoring order in the box")', '. (The prediction'),
  { no: 12, sys: 'grade', was: 'A miss that was plain luck (a buzzer-beater, a deflected goal) gets both empty.', now: 'A miss that was plain luck (a buzzer-beater, a deflected goal) gets both empty, and "underestimated" names the luck ("plain luck: a deflected goal in the 88th").' },
  add(13, 'grade', '(use the same stat labels as the projection).', ' No stats in the box: an empty list.'),
  add(13, 'grade', '- For every losing pick', ' (none lost: misses is an empty list)', ': was the reason it lost'),
];
const once = (t, a, b) => { const i = t.indexOf(a); return i < 0 ? t : t.slice(0, i) + b + t.slice(i + a.length); };
/** A prompt that has none of them yet: an older build's. */
const older = t => !ITEMS.some(x => String(t).includes(x.now));
const TO1820 = t => (!older(t) ? String(t) : ITEMS.reduce((s, x) => (s.includes(x.now) ? s : once(s, x.was, x.now)), String(t))); // (a build that has some and lacks others keeps its lack: it still differs)
const FROM1820 = t => ITEMS.reduce((s, x) => (s.includes(x.now) ? once(s, x.now, x.was) : s), String(t));
/** A request's body with its system text (a string, or its blocks) put through f. */
const sysOf = (b, f) => (!b || b.system == null ? b : { ...b, system: Array.isArray(b.system) ? b.system.map(x => (x && typeof x.text === 'string' ? { ...x, text: f(x.text) } : x)) : f(b.system) });
module.exports = { ITEMS, TO1820, FROM1820, sysOf };
