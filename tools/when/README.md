# tools/when: what the stat pages leave blank, counted

Written for the supporting stats and "When it came in" (1.93.0). They need a hub on `127.0.0.1:8793` in front of Real and ESPN (one signed-out visitor, GET only, kept: `/real?p=<Real's path>`, `/ext?u=<ESPN's address>`, the status in the header `x-st`; built on `tools/watch/gate.js`) and `WORK`, a folder outside the repository: captured answers never come in here.

- `walk.js --script=<a copy of the script> --pages=<list>.json [--out=<prefix>] [--phone] [--lim=ms]`: one browser, many stat pages one after the other; a JSON line a page: reads (Real + ESPN), games with no number, each supporting stat's "?" count, the press-to-load words, "When it came in" (n, over, timed, no moment, unread), the tabs' averages, the lines with a blank in them. `node sum.js < out.jsonl` says it short. `node mk.js` writes the lists `p_*.json` here (don't commit them).
- `WORK=… node collect.js <sport> <day,day> <max>`: finished games' boxes and whole feeds into WORK.
- `WORK=… [RP_FILE=<old copy>] node ev.js <sport> <yds,ruyds,…> <part> [1]`: how many sides' numbers Real's plays give by the part (ok), about (ax), not (bad); 1 lists the ones missed.
- `WORK=… node mis.js <sport> <game>:<side>:<ruyds|pyds> …`: where a miss lies: box against plays man by man, and the plays that can be wrong (lost balls, sacks, laterals, fouls), with the next play's yard line.
