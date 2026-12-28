# Saved pages between his devices: the contract (version 1)

Owner, Dec 27 2026: "Sync saved items between desktop and mobile when I log in or open the saved panel. Keep them saved after a site reload." Both devices already hold the same Edge address and Edge key (⚙), so Edge is where they meet.

`POST {edge}/api/realora/saved`, header `x-realora-key` (the same key as /readings, same checks: constant time, rate limit, one key), JSON, at most 128 KB.
Request: `{ "v": 1, "dev": "<12 random letters of this browser>", "rows": [ { "id": "<16 hex>", "u": <ms, when this row last changed on the device>, "del": 1 } | { "id", "u", "d": { ...the saved row } } ] }`: only rows changed since the last answer (none at all is fine: a plain look).
Answer 200: `{ "v": 1, "now": <server ms>, "rows": [ every row the server holds, deleted ones included as { id, u, del: 1 } ] }`.
Merge on both sides: per id the larger `u` wins; equal u: the one the server holds. `u` past the server's now + 60 s is taken as now. A deleted row is kept 30 days, then gone. At most 400 rows (settled history included): the oldest settled go first, then the oldest deleted.
`id`: the first 16 hex of SHA-256 of the page's own key (sxSvKey: sport, player or side, stat, part, line, side, filters) and, for a line that is bound to a game, that game's id, so the same page saved on both devices is one row.
`d` allowed fields only (anything else: 400 with the field's name): what a saved row holds today plus its result (see `sxSvWith` / `sxSaved` in the script; the agents A1 and G agree the exact list in this file under "Fields", A1 writes it, G follows it). Never a price, stake, chance, key, sign-in or a reading's words.
Status: 401 wrong or no key, 404 an Edge without the address yet (the panel then waits 6 hours and says so in ⚙), 413, 429, 400.
Edge shows nothing and does nothing with the rows: store and hand back.

## Fields
(A1, Dec 27 2026: final. Every field is optional but k, sp, id, n and q. A field that has nothing is left out, never null, but where said.)

`d` =
- `k`: "p" a player | "t" a side
- `sp`: nba wnba ncaam ncaaw nfl ncaaf nhl mlb ncaabb soccer tennis golf ufc
- `id`: string, 1 to 40 (Real's id of the player or side)
- `n`: string, 1 to 60, the name
- `key`: string, up to 12, the side's letters
- `tid`: string, up to 40, the side's id
- `pos`: string, up to 12
- `at`, `fs`, `nx`: ms (saved at, first seen at, next game's start as known then), whole numbers >= 0
- `w`: string up to 160; `tw`, `fw`: strings up to 60 (the page in words, the stat's name, the filters)
- `pc`: array of exactly 4, each a string up to 64 or null (the picture codes and colours)
- `sd`: string, 1 to 40: "o" "u" "y" "n" "d" or a side's id
- `kd`: "n" "fin" "bin" "spread" "win" "win3"
- `sw`: string up to 60, `rw`: string up to 160 (the side picked, in words)
- `ln`: number, -100000 to 100000 (halves; the line of the side picked)
- `op`: { `id`: string up to 40, `key`: string up to 12, `n`: string up to 60 }, all three always there, may be ""
- `our`: 1, `ns`: 1 (our own line; saved with no side)
- `q`: the page's settings, an object with these only:
  - `pg` "s" | "p"; `pch` { up to 12 of: name up to 12 -> string up to 12 }; `stat`, `lens`, `part`, `cw`, `venue`, `opp`, `oppK`, `sea`, `seaH`, `win`: strings up to 40
  - `side` "o" | "u"; `line`, `mng`, `mnp`: numbers
  - `lh`, `seaX`, `now`, `comp`, `bo`: true, a number or a string up to 40
  - `wo`, `wo2`: { `id`: string up to 40, `n`: string up to 60, `on`: "with" | "without" }
- `gm`: the game the line is for, and how it came out:
  - `id`: string, 1 to 40; `t`: ms (its start); `me`: 0 | 1
  - `K`, `N`, `I`: arrays of exactly 2 strings up to 60 (the two sides' letters, names, ids)
  - `sc`: array of exactly 2 numbers, or null; `xt`: true | false | null
  - `f`: ms (when its final was seen); `u`: 1
  - `v`: number (what the line came to); `lv`: 1 (level); `r`: 1 won | 0 lost | "p" push | "x" no result | "" no side was picked
  - `dn`: 1 (did not play), `rt`: 1 (stopped early)

Nothing else, at any depth. A string is any letters (names have accents), no control characters. One `d` is at most 4 KB as JSON.

Settled (for the 400 cap): `d.gm.f` is there. History is not a list of its own: it is the rows with `gm.f`; the panel shows them for 60 days and then sends `del` itself.
`id` of a row: `elSha(sxSvKey(d) + (d.gm ? '|' + d.gm.id : '')).slice(0, 16)`. A row whose game or side changes gets a new id; the panel sends `del` for the old one. Edge never works an id out, it only checks 16 hex.
`dev`: 12 of [0-9a-z]. A request holds at most 120 rows (the panel sends the rest in the next one, straight after); Edge may answer 413 over 400 rows or 128 KB.
`rows: []` is a plain look and is answered in full.
Edge never merges inside a row: a whole `d` wins or loses.
