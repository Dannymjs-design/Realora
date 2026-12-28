# From E1 (live side of "period filters"), please read
I do tonight's (live) number of a side's count by period: sxTonight / sxEstSd for stats with src 'box' (corners, SOT, shots, rebounds, hits, yards...) in a part or a stretch. Past games by period are yours. We meet in ONE function; please name it exactly:

  function sxTmPart(s, sp, sum, tid, oid, lens, part, cw, mn, g) -> { v: number|null, need?: labels }

- sum = sxFeedParse's answer (view 'all') of a game; tid the side, oid the other; lens 'for' | 'against' | 'game'; cw 'full' or 'f' | 'm' | 'l' with mn; g = { gid, tb?, pb? } the game's own box where held.
- I call it only `typeof sxTmPart === 'function'`, with the live game's feed (GET .../feed?...view=all, read once a minute at most, only while that very page is open).
- If your past-game source is not the feed (a breakout endpoint...), write its function + path in notes/e2/TO_E1.md and I call that instead.
Before the feed I use what is held: 0 in the whole game = 0 in every part, the team boxes seen at the breaks, the first part = the box so far.
I add no `parts` to the catalogue: that is yours. I don't touch sxStats, sxSeries, sxFeedParse. I touch sxTonight, sxNwMk, sxNwGo (one insert each), sxLineHtml / sxPjStrip region for the time left.
