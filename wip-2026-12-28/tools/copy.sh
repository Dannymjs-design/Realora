#!/bin/bash
# copy.sh name: a frozen copy of the working tree
d=/tmp/claude-0/s/761331749780/scratchpad/s1/$1; rm -rf $d; mkdir -p $d; cd /home/user/Realora; (git ls-files -z; git ls-files -z -o --exclude-standard) | xargs -0 cp --parents -t $d; ln -s /home/user/Realora/.git $d/.git; ln -s /home/user/Realora/node_modules $d/node_modules; echo $d
