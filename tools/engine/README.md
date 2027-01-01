# tools/engine — Realora's numbers outside the browser

The whole userscript is loaded unchanged in Node and asked what a row and a page ask. No maths is copied here. Edge uses it so that an alert and the panel say one number. Rules and the reasons: CLAUDE.md, "The engine outside the browser".

- `door.js` — `engine({ file, leagues, feed })`: `look(league)`, `ask(batch)`, `night`, `info`, `history`, and for alerts `reading`, `status`, `about`, `final`. No network, no timer, no store of its own: the holder calls `look`, and `feed(path)` answers the script's reads (a path with `/odds/` never reaches it). The header comment has the signatures.
- `feed_bdl.js` — answers Real's paths in Real's shapes out of BALLDONTLIE. The NBA whole; the other leagues not run in play.

- `race({ league, player, stat, line, side, gameId })` (1.98.0) — where tonight's number stands among his last 20 games at this moment ("ahead of 12 of 15") and in how many he added enough from here: the script's own `lapOf`, `lapQuote`, `lapFrom`. The feeder answers a game's plays as one of Real's feeds (`playsOf`, the NBA alone: one answer a game, both sides); a game stands only where those plays come to his box. Null on a script without the race.

- `raw` in an answer of `ask` (1.110.1) — a number in play stands its ground (the script's `sxStand`); `raw` is the number, chance and `wpl` worked out at this moment, only where they are others. Never shown as our number; whoever acts on one (Edge's line alerts) asks that both say so.

Tests: `tests/v316_race_door_unit.js` (the race; `--write` after v303's), `tests/v303_engine_door_unit.js` (every name the door loads, the shared fixture `tests/_engine.json`, the same file in Edge: change one only with the other; `--write` makes it again). No captured answer of Real's or BALLDONTLIE's goes into the repository, and no key.
