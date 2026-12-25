# The 4th quarter's constant (0.2430 of regulation, the three older seasons') on this season's minute marks: the live total's miss now, and with
# the quarter's missing points taken out a) evenly over the quarter, b) gone by its middle (6:00), c) as the square of what is left of it.
import json, numpy as np
M='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt35-lead/m/'; R=json.load(open(M+'marks_base.json')); N=len(R); rng=np.random.default_rng(2); IX=[rng.integers(0,N,N) for _ in range(1500)]
fT=np.array([r['fT'] for r in R],float); T=np.array([r['T'] for r in R]); q=.2430; dl=.25-q
def sh(L,how):
    if L>=.25: return -dl*(1-L)/.75
    u=L/.25; return -dl*(u if how=='a' else max(0,(u-.5)/.5) if how=='b' else u*u)
print('min left | lean now | miss now | evenly | gone by 6:00 | square | less now [90 %] (gone by 6:00) | (square)')
for k in (6,12,18,24,30,33,36,37,38,39,40,41,42,43,44,45,46):
    v=[r['v'][k] for r in R]; now=np.array([x[0]+x[1]+x[3] for x in v]); L=(48-k)/48; b=np.abs(now-fT); o=[np.abs(now+T*sh(L,h)-fT) for h in 'abc']
    c=[np.percentile([(o[j]-b)[i].mean() for i in IX],[5,95]) for j in (1,2)]
    print(f'{48-k:3d} | {(now-fT).mean():+.2f} | {b.mean():.3f} | {o[0].mean():.3f} | {o[1].mean():.3f} | {o[2].mean():.3f} | {100*(o[1]-b).mean()/b.mean():+.2f} % [{c[0][0]:+.3f} {c[0][1]:+.3f}] | {100*(o[2]-b).mean()/b.mean():+.2f} % [{c[1][0]:+.3f} {c[1][1]:+.3f}]')
