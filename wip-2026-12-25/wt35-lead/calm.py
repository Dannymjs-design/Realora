# calm.py <marks_base.json> <marks_new.json>: how much the live margin moves from one minute to the next, on this season's rebuilt games (394, to Dec 23), before and after
import json, sys, numpy as np
A={g['id']:g for g in json.load(open(sys.argv[1]))}; B={g['id']:g for g in json.load(open(sys.argv[2]))}; ids=[i for i in A if i in B]; print(len(ids),'games')
Ma=np.array([[v[2] for v in A[i]['v'][:46]] for i in ids]); Mb=np.array([[v[2] for v in B[i]['v'][:46]] for i in ids]); D=np.array([[v[1]-v[0] for v in A[i]['v'][:46]] for i in ids],float)
Ta=np.array([[v[3]+v[0]+v[1] for v in A[i]['v'][:46]] for i in ids]); Tb=np.array([[v[3]+v[0]+v[1] for v in B[i]['v'][:46]] for i in ids]); rng=np.random.default_rng(1)
def r(x): z=[x[rng.integers(0,len(x),len(x))].mean() for _ in range(2000)]; return np.percentile(z,[5,95])
for nm,lo,hi in (('1st',0,12),('2nd',12,24),('3rd',24,36),('4th to 4:00',36,44),('the whole game to 3:00',0,45)):
    a=np.abs(np.diff(Ma,axis=1))[:,lo:hi].mean(1); b=np.abs(np.diff(Mb,axis=1))[:,lo:hi].mean(1); q=r(b-a); s=np.abs(np.diff(D,axis=1))[:,lo:hi].mean(1)
    print(f'{nm}: the lead itself moves {s.mean():.2f} points a minute; the live margin {a.mean():.3f} -> {b.mean():.3f} ({100*(b-a).mean()/a.mean():+.1f} %) [{q[0]:+.3f} {q[1]:+.3f}]')
for nm,X in (('before',Ma),('after',Mb)): # a turn: the live margin half a pre-game miss (6.5) away from where it stood and back over it within six minutes
    n=0
    for g in X:
        hit=False
        for i in range(0,39):
            w=g[i:i+7]-g[i]
            for s in (1,-1):
                u=w*s; k=np.argmax(u>=6.5) if (u>=6.5).any() else None
                if k is not None and (u[k:]<=0).any(): hit=True
            if hit: break
        n+=hit
    print(f'{nm}: games where the live margin went 6.5 points away and was back within six minutes: {n} of {len(X)} ({100*n/len(X):.0f} %)')
print('how far the live margin travels in a game, the sum of its minute moves:', round(np.abs(np.diff(Ma,axis=1)).sum(1).mean(),1),'->',round(np.abs(np.diff(Mb,axis=1)).sum(1).mean(),1)); print('the live total\'s moves a minute:',round(np.abs(np.diff(Ta,axis=1)).mean(),3),'->',round(np.abs(np.diff(Tb,axis=1)).mean(),3))
