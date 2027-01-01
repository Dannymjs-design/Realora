# tools/engine — Realora's numbers outside the browser

The whole userscript is loaded unchanged in Node and asked what a row and a page ask. No maths is copied here. Edge uses it so that an alert and the panel say one number. Rules and the reasons: CLAUDE.md, "The engine outside the browser".

- `door.js` — `engine({ file, leagues, feed })`: `look(league)`, `ask(batch)`, `night`, `info`, `history`, and for alerts `reading`, `status`, `about`, `final`. No network, no timer, no store of its own: the holder calls `look`, and `feed(path)` answers the script's reads (a path with `/odds/` never reaches it). The header comment has the signatures.
- `feed_bdl.js` — answers Real's paths in Real's shapes out of BALLDONTLIE. The NBA whole; the other leagues not run in play.

Tests: `tests/v303_engine_door_unit.js` (every name the door loads, the shared fixture `tests/_engine.json`, the same file in Edge: change one only with the other; `--write` makes it again). No captured answer of Real's or BALLDONTLIE's goes into the repository, and no key.
