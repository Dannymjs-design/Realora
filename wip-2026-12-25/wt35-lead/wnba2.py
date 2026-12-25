# The WNBA's three breaks taken together on 2026 (later games), with its own 2025 figure and with the NBA's
import json, numpy as np
M='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt35-lead/m/'; rng=np.random.default_rng(6); Ls=[.75,.5,.25]
R=[x for x in json.load(open(M+'pub_wnba.json')) if x['s']==2026]; N=len(R)
qa=np.array([x['qa'] for x in R],float); qh=np.array([x['qh'] for x in R],float); F=np.array([x['fh']-x['fa'] for x in R],float); D=[(qh[:,:q]-qa[:,:q]).sum(1) for q in (1,2,3)]
for nm,m in (('with its home edge',np.array([x['mg'] for x in R])),('the points as shown',np.array([x['h']-x['a'] for x in R]))):
  for c in (.193,.21):
    d=sum((np.abs(D[i]+m*L-F-c*L**.5*D[i])-np.abs(D[i]+m*L-F))/np.abs(D[i]+m*L-F).mean() for i,L in enumerate(Ls))/3*100
    q=np.percentile([d[rng.integers(0,N,N)].mean() for _ in range(4000)],[5,95]); print(f'{nm}, figure {c}: the three breaks together {d.mean():+.2f} % [{q[0]:+.2f} {q[1]:+.2f}] on {N} games')
