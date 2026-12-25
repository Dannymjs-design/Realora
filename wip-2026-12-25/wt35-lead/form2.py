# 2023-24 alone, the pre-game margin's own width left free (that season ended 1.44 x as wide as the script's margin says): which of the two
# forms describes what a lead gives back once that is out of the way? And a reading made at a break: what its own number already knows.
import json, numpy as np
M='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt35-lead/m/'
R=[r for r in json.load(open(M+'pub_nba.json')) if r['s']==2024]; N=len(R)
a=np.array([r['a'] for r in R]); h=np.array([r['h'] for r in R]); mP=h-a
QA=np.array([r['qa'] for r in R],float); QH=np.array([r['qh'] for r in R],float); F=np.array([r['fh']-r['fa'] for r in R],float)
D=[(QH[:,:q]-QA[:,:q]).sum(1) for q in (1,2,3)]; Ls=[.75,.5,.25]
W=[1/(14.4**2*L*(1+.165*(1-L))**2) for L in Ls]
def loss(s,hm,form,c=None):
    m=s*mP+hm; X=[D[i]-(m*(1-L) if form=='exp' else 0) for i,L in enumerate(Ls)]; Y=[D[i]+m*L-F for i,L in enumerate(Ls)]
    g=[L**.5 for L in Ls]
    if c is None: c=sum(W[i]*g[i]*(X[i]*Y[i]).sum() for i in range(3))/sum(W[i]*g[i]**2*(X[i]**2).sum() for i in range(3))
    return sum(W[i]*((Y[i]-c*g[i]*X[i])**2).sum() for i in range(3)), c, [np.abs(Y[i]-c*g[i]*X[i]).mean() for i in range(3)]
for form in ('lead','exp'):
    b=min(((loss(s,hm,form)[0],s,hm) for s in np.arange(.8,2.01,.05) for hm in np.arange(-1,3.1,.25)))
    l,c,e=loss(b[1],b[2],form); print(f'{form}: best with the margin x {b[1]:.2f} and home {b[2]:+.2f}: loss {l:.1f}, c {c:.4f}, average miss',' '.join('%.3f'%x for x in e))
# the straight question: miss = beta*lead + gamma*(margin), each break apart, the margin's width allowed for: gamma/L is how much too narrow it is
print('\nA stand-in reading made at a break (its projected end from the panel\'s margin then), followed to a later one: 2023-24, average miss of the margin at the later break')
c=loss(1,0,'lead')[1]; B=lambda L:c*L**.5; print(f'c {c:.4f}')
rng=np.random.default_rng(3); IX=[rng.integers(0,N,N) for _ in range(2000)]
for i,j in ((0,1),(0,2),(1,2)):
    L0,L=Ls[i],Ls[j]; k=L/L0
    for nm,r0 in (('its number gives back as the curve says',mP*L0-B(L0)*D[i]),('its number gives nothing back',mP*L0)):
        now=D[j]+r0*k; A=np.abs(now-F); S4=np.abs(now-B(L)*(D[j]-D[i])-F); PC=np.abs(now-B(L)*(D[j]-D[i]*k**.5)-F)
        d=PC-S4; q=np.percentile([d[x].mean() for x in IX],[5,95])
        print(f'read after {i+1}, followed after {j+1}, {nm}: no term {A.mean():.3f} · lead gained since {S4.mean():.3f} · less what its own number gave back (root of the time gone) {PC.mean():.3f} · the second less the first {d.mean():+.4f} [{q[0]:+.4f} {q[1]:+.4f}]')
