# what a SIDE does by the quarter, and what the first five do (r9's rows: a player's numbers at each sixteenth), older games, no overtime
import json,collections
for sp in ('nba','wnba'):
    D=json.load(open('/tmp/claude-0/s/146292039528/scratchpad/r9/acc/min/min-%s.json'%sp)); R=[r for r in D['rows'] if not r['hold'] and not r['ot']]
    print(sp,'games',len({r['g'] for r in R}))
    for k in ('pts','reb','ast','3pm','fga'):
        for nm,F in (('side',lambda r:True),('who started',lambda r:r['st0']>.5),('others',lambda r:r['st0']<=.5)):
            q=[0]*4
            for r in R:
                if F(r):
                    for i in range(4): q[i]+=(r['has'][4*i+4][k]-r['has'][4*i][k])
            T=sum(q); print(f'  {k:4s} {nm:12s}',[round(x/T,3) for x in q],T)
    for nm,F in (('who started',lambda r:r['st0']>.5),('others',lambda r:r['st0']<=.5)):
        q=[0]*4
        for r in R:
            if F(r):
                for i in range(4): q[i]+=r['m'][4*i+4]-r['m'][4*i]
        T=sum(q); print('  min ',nm,[round(x/T,3) for x in q])
