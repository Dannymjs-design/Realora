# The curve between the quarters' ends, on the minute marks of this season's rebuilt games (a check, nothing chosen on it):
# what share of the lead the margin as priced today gives too much, minute by minute, against c x root of the time left (c from 2023-24).
import json, sys, numpy as np
M='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt35-lead/m/'; R=json.load(open(M+(sys.argv[1] if len(sys.argv)>1 else 'marks_base.json'))); C=float(sys.argv[2]) if len(sys.argv)>2 else .21
N=len(R); print(N,'games',R[0]['t'][:10],R[-1]['t'][:10]); fM=np.array([r['fM'] for r in R],float); reg=np.array([r['reg'][1]-r['reg'][0] for r in R],float)
rng=np.random.default_rng(5); IX=[rng.integers(0,N,N) for _ in range(1500)]
def ci(f): return np.percentile([f(k) for k in IX],[5,95])
print('min left | a lead is too far ahead by (points) | share of the lead too much [90 %] · the curve | miss now -> with the curve')
def fade(s): return np.clip((s-120)/120,0,1)
V=[[r['v'][k] for r in R] for k in range(48)]
blk=[]
for k in range(48):
    v=V[k]; D=np.array([x[1]-x[0] for x in v],float); m=np.array([x[2] for x in v]); L=(48-k)/48; miss=m-fM; b=C*L**.5*fade((48-k)*60)
    f=lambda i: (D[i]*miss[i]).sum()/max(1e-9,(D[i]**2).sum()); q=ci(f) if k else (0,0); n=m-b*D
    blk.append((D,miss,b,L))
    if k in (3,6,9,12,15,18,21,24,27,30,33,36) or k>=39: print(f'{48-k:3d} | {(np.sign(D)*miss).mean():+.2f} | {f(np.arange(N)):+.3f} [{q[0]:+.3f} {q[1]:+.3f}] · {b:.3f} | {np.abs(miss).mean():.3f} -> {np.abs(n-fM).mean():.3f}')
print('\nby stretch: share too much [90 %] · the curve\'s mean there')
for nm,a,z in (('1st quarter',1,12),('2nd',12,24),('3rd',24,36),('4th to 6:00',36,42),('6:00 to 4:00',42,45),('4:00 to 2:00',44,47),('last 2:00',46,48)):
    def f(i): return sum((blk[k][0][i]*blk[k][1][i]).sum()/blk[k][3] for k in range(a,z))/max(1e-9,sum((blk[k][0][i]**2).sum()/blk[k][3] for k in range(a,z)))
    q=ci(f); w=sum(blk[k][2]*(blk[k][0]**2).sum()/blk[k][3] for k in range(a,z))/sum((blk[k][0]**2).sum()/blk[k][3] for k in range(a,z)); print(f'{nm:13s} {f(np.arange(N)):+.3f} [{q[0]:+.3f} {q[1]:+.3f}] · {w:.3f}')
