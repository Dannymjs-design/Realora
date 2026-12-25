# 2023-24 alone: "lead" or "lead over what was expected by now"; the curve (one figure x root of the time left, a straight line, a free power);
# each with the script's margin as it is, with the home edge, and with a margin 1.4 x as wide (what a better pre-game model or Claude's own may be).
import json, numpy as np
M='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt35-lead/m/'
R=[r for r in json.load(open(M+'pub_nba.json')) if r['s']==2024]; N=len(R)
a=np.array([r['a'] for r in R]); h=np.array([r['h'] for r in R]); mM=np.array([r['mg'] for r in R]); mP=h-a
QA=np.array([r['qa'] for r in R],float); QH=np.array([r['qh'] for r in R],float); F=np.array([r['fh']-r['fa'] for r in R],float)
D=[(QH[:,:q]-QA[:,:q]).sum(1) for q in (1,2,3)]; Ls=[.75,.5,.25]
rng=np.random.default_rng(11); IX=[rng.integers(0,N,N) for _ in range(2000)]
def ci(d): return np.percentile([d[k].mean() for k in IX],[5,95])
W=[1/(14.4**2*L*(1+.165*(1-L))**2) for L in Ls]
def fit(m,form,g): # weighted least squares of the miss on g(L)*x, one figure
    n=d=0
    for i,L in enumerate(Ls):
        x=(D[i]-(m*(1-L) if form=='exp' else 0))*g(L); y=D[i]+m*L-F; n+=W[i]*(x*y).sum(); d+=W[i]*(x*x).sum()
    return n/d
for nm,m in (('the points as shown',mP),('with the home edge (+1.5)',mM),('1.4 x the points\' margin, home +1.5',mP*1.4+1.5)):
    print('\n==',nm); base=[np.abs(D[i]+m*L-F) for i,L in enumerate(Ls)]; keep={}
    for form in ('lead','exp'):
        best=None
        for p in np.arange(0,1.55,.05):
            c=fit(m,form,lambda L:L**p); s=sum(W[i]*((D[i]+m*L-F-c*L**p*(D[i]-(m*(1-L) if form=='exp' else 0)))**2).sum() for i,L in enumerate(Ls))
            if best is None or s<best[0]: best=(s,p,c)
        c=fit(m,form,np.sqrt); s5=sum(W[i]*((D[i]+m*L-F-c*L**.5*(D[i]-(m*(1-L) if form=='exp' else 0)))**2).sum() for i,L in enumerate(Ls))
        e=[np.abs(D[i]+m*L-F-c*L**.5*(D[i]-(m*(1-L) if form=='exp' else 0))) for i,L in enumerate(Ls)]; keep[form]=e
        print(f'{form}: root curve c={c:.4f} (beta {c*.75**.5:.3f} {c*.5**.5:.3f} {c*.5:.3f}; loss {s5:.1f}) · free power p={best[1]:.2f} c={best[2]:.4f} (loss {best[0]:.1f}) · average miss '+' '.join(f'{b.mean():.3f}->{x.mean():.3f}' for b,x in zip(base,e)))
    d=sum(keep['exp'][i]-keep['lead'][i] for i in range(3))/3; print('  over-expected less lead, the three together: %+.4f [%+.4f %+.4f]'%(d.mean(),*ci(d)),' each:',' '.join('%+.4f [%+.4f %+.4f]'%((keep['exp'][i]-keep['lead'][i]).mean(),*ci(keep['exp'][i]-keep['lead'][i])) for i in range(3)))
