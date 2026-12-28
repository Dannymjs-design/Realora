#!/bin/bash
# suite.sh dir tag : whole suite on a frozen copy (units 3 at a time, browser files beside; previews last)
S=/tmp/claude-0/s/761331749780/scratchpad/s1; cd $1; export RP_NO_FETCH=1 PUPPETEER_EXECUTABLE_PATH=/opt/pw-browsers/chromium
(RP_JOBS=3 node tests/run_all.js unit > $S/suite_u$2.txt 2>&1) & (node tests/run_all.js browser > $S/suite_b$2.txt 2>&1) & wait; tail -1 $S/suite_u$2.txt; tail -1 $S/suite_b$2.txt; grep -h "^FAIL" $S/suite_u$2.txt $S/suite_b$2.txt | cut -c1-300
