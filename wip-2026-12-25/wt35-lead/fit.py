# The share of a lead given back, on 2023-24 alone: at the three quarter ends, each game's margin as the panel says it (the lead now + the
# reading's margin x the share left), against how it ended. "lead" and "lead over what was expected by now"; the curve through the quarters.
import json, numpy as np, sys
M='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt35-lead/m/'
R=[r for r in json.load(open(M+'pub_nba.json')) if r['s']==2024]
print('2023-24:',len(R),'games', R[0]['day'],R[-1]['day'])
a=np.array([r['a'] for r in R]); h=np.array([r['h'] for r in R]); mP=h-a; mM=np.array([r['mg'] for r in R])
QA=np.array([r['qa'] for r in R],float); QH=np.array([r['qh'] for r in R],float)
F=np.array([r['fh']-r['fa'] for r in R],float); RG=(QH-QA).sum(1)
D=[(QH[:,:q]-QA[:,:q]).sum(1) for q in (1,2,3)]; L=[.75,.5,.25]
def ols(y,x,w=None):
    x=x.reshape(len(y),-1); return np.linalg.lstsq(x,y,rcond=None)[0]
rng=np.random.default_rng(7)
def boot(f,n,B=1000):
    v=[f(rng.integers(0,n,n)) for _ in range(B)]; return np.percentile(v,[5,95])
N=len(R)
for nm,m in (('points (no home edge)',mP),('the model\'s own margin (home +1.5)',mM)):
  for tgt,T in (('final',F),('regulation',RG)):
    print(f'\n== {nm}, against the {tgt} margin')
    for i,q in enumerate((1,2,3)):
        now=D[i]+m*L[i]; miss=now-T; x=D[i]; e=D[i]-m*(1-L[i])
        b=ols(miss,x)[0]; be=ols(miss,e)[0]; bo=ols(miss,np.c_[x,np.ones(N)]); j=ols(miss,np.c_[x,m]); 
        c1=boot(lambda k: ols(miss[k],x[k])[0],N); 
        mae=lambda p: np.abs(p-T).mean(); rm=lambda p: np.sqrt(((p-T)**2).mean())
        lad=min((mae(now-z*x),z) for z in np.arange(0,.4,.005)); lae=min((mae(now-z*e),z) for z in np.arange(0,.4,.005))
        print(f'after {q}: beta lead {b:.3f} [{c1[0]:.3f} {c1[1]:.3f}] (with a home constant {bo[0]:.3f}, {bo[1]:+.2f}; with the reading\'s margin free too {j[0]:.3f}, {j[1]:+.3f}) · over expected {be:.3f} · least average miss lead {lad[1]:.3f} exp {lae[1]:.3f}')
        print(f'         miss today {mae(now):.3f} rmse {rm(now):.3f} | lead {mae(now-b*x):.3f} {rm(now-b*x):.3f} | over expected {mae(now-be*e):.3f} {rm(now-be*e):.3f}')
