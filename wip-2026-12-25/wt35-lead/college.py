# Point 6, the colleges: the panel's own live margins on the rebuilt tuning games (the data worker's run of the script), before Dec 24, none shut:
# how far the side ahead stands from where it ended, by quarter of the game played. Printed, nothing changed.
import json, numpy as np
S='/tmp/claude-0/s/146292039528/scratchpad/r13/data/'; H=json.load(open(S+'HOLDOUT.json'))['sports']; rng=np.random.default_rng(6)
for lg in ('ncaam','ncaaw','nba'):
    j=json.load(open(S+f'out/{lg}.json')); shut=set(H[lg]['games']); G=[g for g in j['games'] if g.get('states') and g['id'] not in shut and g['start']<'2026-12-24T05:00']; N=len(G); print(f"\n{lg}: {N} games {min(g['start'] for g in G)[:10]} to {max(g['start'] for g in G)[:10]} (md5 of the script that priced them {j['md5'][:8]})")
    for f0,nm in ((.125,'an eighth'),(.25,'a quarter'),(.375,'three eighths'),(.5,'half'),(.625,'five eighths'),(.75,'three quarters'),(.875,'seven eighths')):
        D=[];miss=[]
        for g in G:
            s=[x for x in g['states'] if 'M' in x and x.get('fs') is not None and x['fs']<=f0+1e-6]; 
            if not s: continue
            s=s[-1]; D.append(s['sc'][1]-s['sc'][0]); miss.append(s['M']-g['final']['M'])
        D=np.array(D,float); miss=np.array(miss); n=len(D); e=np.sign(D)*miss; f=lambda k:(D[k]*miss[k]).sum()/(D[k]**2).sum(); I=[rng.integers(0,n,n) for _ in range(1500)]; q=np.percentile([f(k) for k in I],[5,95]); qe=np.percentile([e[k].mean() for k in I],[5,95])
        print(f'  {nm:14s} the side ahead stands {e.mean():+.2f} [{qe[0]:+.2f} {qe[1]:+.2f}] too far ahead; share of the lead {f(np.arange(n)):+.3f} [{q[0]:+.3f} {q[1]:+.3f}]; miss {np.abs(miss).mean():.2f}')
