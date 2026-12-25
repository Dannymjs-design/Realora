#!/bin/bash
cd "$(dirname "$0")"; export NODE_PATH=/home/user/Realora/node_modules
node real.js /tmp/claude-0/s/146292039528/scratchpad/r13/build/base18452.js real-base.txt; node real.js $PWD/moved.js real-moved.txt; cmp real-base.txt real-moved.txt && echo "real pages SAME $(wc -l < real-base.txt) lines"; diff real-base.txt real-moved.txt | head -5
