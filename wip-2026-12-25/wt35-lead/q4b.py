# Point 5, the live total: one constant, the 4th quarter's share of regulation's points (0.25 today), fitted on the seasons before this one,
# and what it does to the live total's miss at the three breaks, the newest season last. The total as the panel says it: the reading's own
# final (the model's, overtime's chance in it) by the clock; the end as it was, overtime's points in it.
import json, numpy as np
M='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt35-lead/m/'; rng=np.random.default_rng(4)
R=json.load(open(M+'pub_nba.json')); s=np.array([r['s'] for r in R]); T=np.array([r['a']+r['h'] for r in R]); mg=np.array([r['mg'] for r in R]); ot=np.exp(-mg**2/288)/(12*np.sqrt(2*np.pi))*22; F=np.array([r['fa']+r['fh'] for r in R],float)
Q=np.array([[r['qa'][i]+r['qh'][i] for i in range(4)] for r in R],float); reg=Q.sum(1); now=[Q[:,:i].sum(1) for i in (1,2,3)]; L=[.75,.5,.25]
print('overtime points a game: said %.2f, came %.2f'%(ot.mean(),(F-reg).mean()))
for ss in (2024,2025,2026,2027): k=s==ss; print(ss,k.sum(),'live total less final at the breaks (overtime in it):',' '.join('%+.2f'%(now[i]+(T+ot)*L[i]-F)[k].mean() for i in range(3)),'| before the game %+.2f'%(T+ot-F)[k].mean(),'| 4th quarter share %.4f'%(Q[k,3].sum()/reg[k].sum()))
old=s<2027; q=Q[old,3].sum()/reg[old].sum(); print('\nfitted on the three seasons before (%d games): the 4th brings %.4f of regulation (%.3f of a flat quarter)'%(old.sum(),q,q/.25))
def left(l): return q+(l-.25)*(1-q)/.75
def ci(v): n=len(v); return np.percentile([v[rng.integers(0,n,n)].mean() for _ in range(3000)],[5,95])
for ss in (2024,2025,2026,2027,'old'):
    k=old if ss=='old' else s==ss
    for i in range(3):
        b=now[i]+(T+ot)*L[i]-F; c=now[i]+(T+ot)*left(L[i])-F; d=(np.abs(c)-np.abs(b))[k]; w=ci(d); print(ss,'after',i+1,'miss %.3f -> %.3f (%+.2f %%) [%+.3f %+.3f] rmse %.3f -> %.3f lean %+.2f -> %+.2f'%(np.abs(b[k]).mean(),np.abs(c[k]).mean(),100*d.mean()/np.abs(b[k]).mean(),*w,np.sqrt((b[k]**2).mean()),np.sqrt((c[k]**2).mean()),b[k].mean(),c[k].mean()))
