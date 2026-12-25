#!/bin/bash
# one sport on 1.84.48 with the new run3 (--parts): the parts against the data worker's, the rows and states against his result, one merged result for the page
sp=$1; cd $T; SC=/tmp/claude-0/s/146292039528/scratchpad/r5/wt-phase1/real-predictor.user.js
node --max-old-space-size=2500 tools/replay/run3.js --sport=$sp --set=all --jobs=1 --parts --file=$SC --out=$O/base/$sp.parts.json || exit 1
node $O/w/cmp_parts.js $sp $O/base/$sp.parts.json; node $O/w/first_truth.js $sp $O/base/$sp.parts.json
node --max-old-space-size=3000 $O/w/merge.js $sp
