# Point 6, the WNBA: the same measurement, season by season (nothing chosen): what share of a lead the margin gives too much at the three breaks,
# with the script's own margin (its home edge of 2.5 in it, and the points as shown); then the NBA's curve and the WNBA's own fit of 2025 on 2026.
import json, numpy as np
M='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt35-lead/m/'; rng=np.random.default_rng(6); Ls=[.75,.5,.25]
def ci(f,n,B=2000): return np.percentile([f(rng.integers(0,n,n)) for _ in range(B)],[5,95])
R=json.load(open(M+'pub_wnba.json'))
def arr(r):
    qa=np.array([x['qa'] for x in r],float); qh=np.array([x['qh'] for x in r],float); return np.array([x['mg'] for x in r]), np.array([x['h']-x['a'] for x in r]), [(qh[:,:q]-qa[:,:q]).sum(1) for q in (1,2,3)], np.array([x['fh']-x['fa'] for x in r],float)
def fit(m,D,F):
    n=d=0
    for i,L in enumerate(Ls): w=1/(L*(1+.175*(1-L))**2); x=D[i]*L**.5; n+=w*(x*(D[i]+m*L-F)).sum(); d+=w*(x*x).sum()
    return n/d
for s,nm in ((2025,'2025 to Jul 31'),(2026,'2026')):
    m,mp,D,F=arr([x for x in R if x['s']==s]); N=len(F); q=ci(lambda k: fit(m[k],[d[k] for d in D],F[k]),N); print(f'\n{nm}: {N} games; the curve\'s figure here {fit(m,D,F):.3f} [{q[0]:.3f} {q[1]:.3f}]')
    for i,L in enumerate(Ls):
        miss=D[i]+m*L-F; f=lambda k: (D[i][k]*miss[k]).sum()/(D[i][k]**2).sum(); q=ci(f,N); e=np.sign(D[i])*miss; qe=ci(lambda k:e[k].mean(),N); b=.21*L**.5; d=np.abs(miss-b*D[i])-np.abs(miss); qd=ci(lambda k:d[k].mean(),N)
        print(f'  after {i+1}: the side ahead stands {e.mean():+.2f} [{qe[0]:+.2f} {qe[1]:+.2f}] too far ahead; share {f(np.arange(N)):+.3f} [{q[0]:+.3f} {q[1]:+.3f}]; miss {np.abs(miss).mean():.3f} -> {np.abs(miss-b*D[i]).mean():.3f} with the NBA\'s curve [{qd[0]:+.3f} {qd[1]:+.3f}]')
m,mp,D,F=arr([x for x in R if x['s']==2025]); c=fit(m,D,F); m,mp,D,F=arr([x for x in R if x['s']==2026]); N=len(F)
for i,L in enumerate(Ls):
    miss=D[i]+m*L-F; d=np.abs(miss-c*L**.5*D[i])-np.abs(miss); q=ci(lambda k:d[k].mean(),N); print(f'its own 2025 figure ({c:.3f}) on 2026, after {i+1}: {np.abs(miss).mean():.3f} -> {np.abs(miss-c*L**.5*D[i]).mean():.3f} ({100*d.mean()/np.abs(miss).mean():+.2f} %) [{q[0]:+.3f} {q[1]:+.3f}]')
