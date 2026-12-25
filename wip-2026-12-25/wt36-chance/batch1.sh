export NODE_PATH=/home/user/Realora/node_modules
M=/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt36-chance/m
node $M/dump.js > $M/dump.txt 2>&1
python3 -I $M/q_fit.py nba wnba > $M/q_fit_pro.txt 2>&1
python3 -I $M/q_fit.py ncaaw ncaam > $M/q_fit_col.txt 2>&1
for s in nba wnba nhl soccer nfl mlb; do python3 -I $M/players.py $s > $M/players_$s.txt 2>&1; done
