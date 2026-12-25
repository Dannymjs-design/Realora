# The total by minute marks, this season's rebuilt games: what the panel says is still to come (the clock's share of the reading's total, with the
# foul game's points) less what came. Regulation alone, and with overtime.
import json, numpy as np
M='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt35-lead/m/'; R=json.load(open(M+'marks_base.json')); N=len(R); rng=np.random.default_rng(2); IX=[rng.integers(0,N,N) for _ in range(1500)]
fT=np.array([r['fT'] for r in R],float); reg=np.array([sum(r['reg']) for r in R],float); T=np.array([r['T'] for r in R]); print(N,'games; reading less final',round((T-fT).mean(),2),'; less regulation',round((T-reg).mean(),2),'; mean total said',round(T.mean(),1))
print('min left | said to come | came in regulation | too high by [90 %] | under 15 now | 15+ now | with overtime')
for k in (0,12,24,30,36,38,40,42,43,44,45,46,47):
    v=[r['v'][k] for r in R]; now=np.array([x[0]+x[1] for x in v],float); s=np.array([x[3] for x in v]); D=np.abs(np.array([x[1]-x[0] for x in v])); came=reg-now; e=s-came; c=np.percentile([e[i].mean() for i in IX],[5,95]); cl=D<15
    print(f'{48-k:3d} | {s.mean():6.2f} | {came.mean():6.2f} | {e.mean():+.2f} [{c[0]:+.2f} {c[1]:+.2f}] | {e[cl].mean():+.2f} ({cl.sum()}) | {(e[~cl].mean() if (~cl).any() else 0):+.2f} ({(~cl).sum()}) | {(s-(fT-now)).mean():+.2f}')
# scoring a minute through the game, over the game's own mean minute
mn=np.array([[r['v'][k+1][0]+r['v'][k+1][1]-r['v'][k][0]-r['v'][k][1] if k<47 else sum(r['reg'])-r['v'][47][0]-r['v'][47][1] for k in range(48)] for r in R],float); g=mn.mean(0)/mn.mean()
for q in range(4): print('Q%d by minute (1 = the game\'s own mean minute):'%(q+1),' '.join('%.2f'%x for x in g[q*12:q*12+12]),'· quarter %.4f'%(g[q*12:q*12+12].mean()/4))
