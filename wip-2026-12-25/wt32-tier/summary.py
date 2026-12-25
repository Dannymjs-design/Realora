# the pre-game numbers of today's script, this one and the frozen candidate, on the same tuning games (printed; the port's own figure is same.js's: 0)
import json,random,sys
B='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt32-tier/out/'
def med(v): v=sorted(v); n=len(v); return v[n//2] if n%2 else (v[n//2-1]+v[n//2])/2
def boot(f,n,N=2000,seed=7):
    r=random.Random(seed); o=sorted(f([r.randrange(n) for _ in range(n)]) for _ in range(N)); return o[int(.05*N)],o[int(.95*N)]
for sp in ('ncaam','ncaaw'):
    A={k:json.load(open(B+f'pre_{sp}_{k}.json'))['games'] for k in ('base','new','p1')}
    ids=[i for i in A['base'] if i in A['new']]; print('\n==',sp,'priced: base',len(A['base']),'new',len(A['new']),'frozen',len(A['p1']),'· in both',len(ids))
    same=[i for i in A['new'] if i in A['p1']]; print('  new against the frozen candidate, largest difference over',len(same),'games:',{k:max(abs((A['new'][i][k] or 0)-(A['p1'][i][k] or 0)) for i in same) for k in ('T','M','Mm','pH','pA')})
    print('  the total before → after, largest move',round(max(abs(A['new'][i]['T']-A['base'][i]['T']) for i in ids),3),'mean',round(sum(A['new'][i]['T']-A['base'][i]['T'] for i in ids)/len(ids),3))
    F={i:A['base'][i]['fM'] for i in ids}
    for tag,K in (('margin as told (points)','M'),('the model\'s own margin','Mm')):
        e0=[abs(A['base'][i][K]-F[i]) for i in ids]; e1=[abs(A['new'][i][K]-F[i]) for i in ids]; n=len(ids)
        lo,hi=boot(lambda s:sum(e1[j]-e0[j] for j in s)/n,n)
        r0=(sum(x*x for x in e0)/n)**.5; r1=(sum(x*x for x in e1)/n)**.5
        def slope(k): x=[A[k][i][K] for i in ids]; y=[F[i] for i in ids]; return sum(a*b for a,b in zip(x,y))/sum(a*a for a in x)
        print(f'  {tag}: average miss {sum(e0)/n:.2f} → {sum(e1)/n:.2f} [{lo:+.2f}, {hi:+.2f}] · RMSE {r0:.2f} → {r1:.2f} · real points a point said {slope("base"):.2f} → {slope("new"):.2f}')
    p=lambda k,i:A[k][i]['pH'] ; ok=[i for i in ids if p('base',i) is not None and p('new',i) is not None and F[i]!=0]; n=len(ok)
    y=[1 if F[i]>0 else 0 for i in ok]; import math
    b0=[(p('base',i)-t)**2 for i,t in zip(ok,y)]; b1=[(p('new',i)-t)**2 for i,t in zip(ok,y)]; lo,hi=boot(lambda s:sum(b1[j]-b0[j] for j in s)/n,n)
    c=lambda v:min(.995,max(.005,v)); ll=lambda k:-sum(math.log(c(p(k,i)) if t else 1-c(p(k,i))) for i,t in zip(ok,y))/n
    print(f'  the winner at the start ({n}): Brier {sum(b0)/n:.4f} → {sum(b1)/n:.4f} [{lo:+.4f}, {hi:+.4f}] · log-loss {ll("base"):.4f} → {ll("new"):.4f}')
    for k in ('base','new'):
        o=[]
        for a,b in ((.5,.6),(.6,.7),(.7,.8),(.8,.9),(.9,1.01)):
            g=[(max(p(k,i),1-p(k,i)),(p(k,i)>=.5)==(t==1)) for i,t in zip(ok,y) if a<=max(p(k,i),1-p(k,i))<b]
            o.append(f'{int(a*100)}s: '+(f'said {100*sum(x for x,_ in g)/len(g):.0f} came {100*sum(z for _,z in g)/len(g):.0f} ({len(g)})' if g else 'none'))
        print('   ',k,' · '.join(o))
    for k in ('base','new'):
        o=[]
        for a,b in ((0,5),(5,10),(10,20),(20,99)):
            g=[(abs(A[k][i]['M']),F[i]*(1 if A[k][i]['M']>=0 else -1)) for i in ids if a<=abs(A[k][i]['M'])<b]
            o.append(f'said {a}–{b}: '+(f'{sum(x for x,_ in g)/len(g):.1f}, came {sum(z for _,z in g)/len(g):.1f} ({len(g)})' if g else 'none'))
        print('   ',k,'the favourite\'s margin ·',' · '.join(o))
    t0=[abs(A['base'][i]['T']-A['base'][i]['fT']) for i in ids]; t1=[abs(A['new'][i]['T']-A['new'][i]['fT']) for i in ids]; print(f'  total\'s average miss {sum(t0)/len(ids):.2f} → {sum(t1)/len(ids):.2f}')
