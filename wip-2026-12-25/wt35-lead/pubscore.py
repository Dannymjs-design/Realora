# pubscore.py <base.json> <new.json> [more.json for information]: the same games at the same breaks, priced by two copies of the script. Paired by game; 90 % ranges
# from a bootstrap over games. The deciding line first.
import json, sys, numpy as np
A=json.load(open(sys.argv[1])); B=json.load(open(sys.argv[2])); rng=np.random.default_rng(20261225)
ga={g['id']:g for g in A['games']}; gb={g['id']:g for g in B['games']}; ids=[i for i in ga if i in gb]; N=len(ids); assert N==len(ga)==len(gb)
print('base',A['md5'],'\nnew ',B['md5'],f"\n{N} games, seasons {A['seasons']}, {ga[ids[0]]['day']} to {ga[ids[-1]]['day']}; the reading's margin: "+("the model's own, home edge in it" if A['margin'] else 'its points as shown'))
IX=[rng.integers(0,N,N) for _ in range(4000)]
F=np.array([ga[i]['F'][1]-ga[i]['F'][0] for i in ids],float); FT=np.array([sum(ga[i]['F']) for i in ids],float); sea=np.array([ga[i]['s'] for i in ids])
def col(g,k): return np.array([[b[k] for b in g[i]['b']] for i in ids],float)
Ma,Mb=col(ga,'Mt'),col(gb,'Mt'); Ta,Tb=col(ga,'T'),col(gb,'T'); wa,wb=col(ga,'w'),col(gb,'w'); D=np.array([[b['sc'][1]-b['sc'][0] for b in ga[i]['b']] for i in ids],float)
sM=col(gb,'sM')
def ci(d): m=np.array([d[k].mean() for k in IX]); return np.percentile(m,[5,95])
def line(nm,a,b,pc=True): q=ci(b-a); print(f'{nm}: {a.mean():.4f} -> {b.mean():.4f} '+(f'({100*(b-a).mean()/a.mean():+.2f} %) ' if pc else '')+f'[{q[0]:+.4f} {q[1]:+.4f}]')
br=['after the 1st','at the half','after the 3rd']
ea,eb=np.abs(Ma-F[:,None]),np.abs(Mb-F[:,None])
print('\n=== THE DECIDING FIGURE: the live margin\'s average miss, the three breaks together'); line('  all three',ea.mean(1),eb.mean(1))
for q in range(3): line('  '+br[q],ea[:,q],eb[:,q])
print('\nroot mean square'); 
for q in range(3): print(f"  {br[q]}: {np.sqrt((ea[:,q]**2).mean()):.3f} -> {np.sqrt((eb[:,q]**2).mean()):.3f} (the spread said {sM[:,q].mean():.2f}, so {np.sqrt((eb[:,q]**2).mean())/np.sqrt((sM[:,q]**2).mean()):.3f} of it)")
print('\nby season, average miss, each break')
for s in sorted(set(sea)):
    k=sea==s; I=[rng.integers(0,k.sum(),k.sum()) for _ in range(2000)]; o=[]
    for q in range(3): d=(eb-ea)[k,q]; z=np.percentile([d[i].mean() for i in I],[5,95]); o.append(f'{ea[k,q].mean():.3f} -> {eb[k,q].mean():.3f} ({100*d.mean()/ea[k,q].mean():+.2f} %) [{z[0]:+.3f} {z[1]:+.3f}]')
    print(f'  {s-1}-{str(s)[2:]} ({k.sum()}): '+' · '.join(o))
print('\nhow far the side ahead stands from where it ended (a plus: too far ahead)')
def ahead(nm,k):
    o=[]
    for q in range(3):
        j=k[:,q]&(D[:,q]!=0); o.append(f'{(np.sign(D[j,q])*(Ma-F[:,None])[j,q]).mean():+.2f} -> {(np.sign(D[j,q])*(Mb-F[:,None])[j,q]).mean():+.2f} ({j.sum()})')
    print(f'  {nm}: '+' · '.join(o))
al=np.ones_like(D,bool); ahead('every game',al); ahead('the home side ahead',D>0); ahead('the away side ahead',D<0); pm=np.array([ga[i]['pp'][1]-ga[i]['pp'][0] for i in ids])[:,None]
ahead("the model's favourite ahead",np.sign(pm)*np.sign(D)>0); ahead("the model's underdog ahead",np.sign(pm)*np.sign(D)<0)
for lo,hi in ((1,5),(6,10),(11,15),(16,99)): ahead(f'ahead by {lo}-{hi}' if hi<99 else 'ahead by 16+',(np.abs(D)>=lo)&(np.abs(D)<=hi))
print('\nslope of the final margin on the one said (1 is right)'); print('  '+' · '.join(f'{br[q]} {np.polyfit(Ma[:,q],F,1)[0]:.3f} -> {np.polyfit(Mb[:,q],F,1)[0]:.3f}' for q in range(3)))
cl=lambda p:np.clip(p,1e-4,1-1e-4); W=(F>0).astype(float)[:,None]
print('\nwho wins: Brier, log-loss')
for q in range(3): line('  Brier '+br[q],((wa-W)**2)[:,q],((wb-W)**2)[:,q]); 
line('  Brier, together',((wa-W)**2).mean(1),((wb-W)**2).mean(1)); LL=lambda p:-(W*np.log(cl(p))+(1-W)*np.log(cl(1-p)))
for q in range(3): line('  log-loss '+br[q],LL(wa)[:,q],LL(wb)[:,q])
def bands(nm,pa,pb,y):
    print(nm)
    for lo,hi in ((.6,.7),(.7,.8),(.8,.9),(.9,1.01),(.8,1.01)):
        o=[]
        for p in (pa,pb):
            z=np.maximum(p,1-p); w=np.where(p>=.5,y,1-y); k=(z>=lo)&(z<hi); g=np.broadcast_to(np.arange(p.shape[0]).reshape((-1,)+(1,)*(p.ndim-1)),p.shape); 
            if not k.any(): o.append('none'); continue
            gs=g[k]; ds=(z-w)[k]; su=np.bincount(gs,ds,p.shape[0]); c=np.bincount(gs,minlength=p.shape[0]); r=np.percentile([su[i].sum()/max(1,c[i].sum()) for i in IX[:1500]],[5,95]); o.append(f'said {100*z[k].mean():.1f} came {100*w[k].mean():.1f} (over by {100*(z-w)[k].mean():+.1f} [{100*r[0]:+.1f} {100*r[1]:+.1f}], {k.sum()} prices)')
        print(f"  {'80 and up' if hi>1 and lo==.8 else str(int(lo*100))+'s' if hi<=1 else '90 and up'}: "+'  ->  '.join(o))
bands('\nsaid against came, who wins (the three breaks)',wa,wb,np.broadcast_to(W,wa.shape))
MAR=np.array(A['MAR']); Sa=np.array([[b['sp'] for b in ga[i]['b']] for i in ids]); Sb=np.array([[b['sp'] for b in gb[i]['b']] for i in ids]); Y=np.broadcast_to((F[:,None,None]>MAR[None,None,:]).astype(float),Sa.shape)
bands('\nsaid against came, a ladder of spreads (home side past -20.5 to 21.5, every 3)',Sa,Sb,Y); 
for q in range(3): line('  Brier '+br[q],((Sa-Y)**2)[:,q].mean(1),((Sb-Y)**2)[:,q].mean(1))
for q in range(3): bands('  '+br[q],Sa[:,q],Sb[:,q],Y[:,q])
print('\n=== THE TOTAL (the 4th quarter\'s constant): average miss, lean'); ta,tb=np.abs(Ta-FT[:,None]),np.abs(Tb-FT[:,None])
for q in range(3): line('  '+br[q],ta[:,q],tb[:,q]); print(f'     lean {(Ta[:,q]-FT).mean():+.2f} -> {(Tb[:,q]-FT).mean():+.2f}; root mean square {np.sqrt((ta[:,q]**2).mean()):.3f} -> {np.sqrt((tb[:,q]**2).mean()):.3f}')
line('  together',ta.mean(1),tb.mean(1))
for s in sorted(set(sea)):
    k=sea==s; I=[rng.integers(0,k.sum(),k.sum()) for _ in range(2000)]; o=[]
    for q in range(3): d=(tb-ta)[k,q]; z=np.percentile([d[i].mean() for i in I],[5,95]); o.append(f'{ta[k,q].mean():.3f} -> {tb[k,q].mean():.3f} ({100*d.mean()/ta[k,q].mean():+.2f} %) [{z[0]:+.3f} {z[1]:+.3f}]')
    print(f'  {s-1}-{str(s)[2:]} ({k.sum()}): '+' · '.join(o))
Oa=np.array([[[x[1] for x in b['to']] for b in ga[i]['b']] for i in ids]); Ob=np.array([[[x[1] for x in b['to']] for b in gb[i]['b']] for i in ids]); OL=np.array([[[x[0] for x in b['to']] for b in ga[i]['b']] for i in ids]); OY=(FT[:,None,None]>OL).astype(float)
bands('  said against came, seven total lines about the reading\'s (-18 to +18)',Oa,Ob,OY)
for q in range(3): line('  Brier '+br[q],((Oa-OY)**2)[:,q].mean(1),((Ob-OY)**2)[:,q].mean(1))
ma,mb=col(ga,'mM'),col(gb,'mM'); mt=col(ga,'mT'),col(gb,'mT'); print("\nthe scoring model's own line (mdlHoops): margin's average miss"); 
for q in range(3): line('  '+br[q],np.abs(ma-F[:,None])[:,q],np.abs(mb-F[:,None])[:,q])
print('  its total moved on',int((mt[0]!=mt[1]).sum()),'of',mt[0].size,'prices')
LL3=np.array([.75,.5,.25])[None,:]; Mx=Ma-.2228*np.sqrt(LL3)*(D-(1-LL3)*pm); ex=np.abs(Mx-F[:,None]); print("\nfor information, the form not taken (the lead over what was expected by now, at its own 2023-24 figure .2228), against the new one"); line('  all three',eb.mean(1),ex.mean(1))
for q in range(3): line('  '+br[q],eb[:,q],ex[:,q])
for f in sys.argv[3:]:
    C=json.load(open(f)); gc={g['id']:g for g in C['games']}; Mc=np.array([[b['Mt'] for b in gc[i]['b']] for i in ids]); ec=np.abs(Mc-F[:,None]); print('\nfor information:',f.split('/')[-1],C['md5']); line('  all three',ea.mean(1),ec.mean(1)); 
    for q in range(3): line('  '+br[q],ea[:,q],ec[:,q])
