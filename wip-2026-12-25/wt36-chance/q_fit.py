# a player's 1st-quarter / 1st-half numbers: how far they spread about the mean (as-of mean x the part's share), fitted on the older 70 % of the games, and
# how four ways of making the chance come in on the older part; the newer part's figures go to q_newer_<sport>.txt, not to be opened before RULE.md stands. usage: python3 -I q_fit.py <sport…>
import json, math, sys
D='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt36-chance/m/'
phi=lambda z:0.5*(1+math.erf(z/math.sqrt(2)))
def nbO(m,va,L):
    if m<=0: return 0.0
    k=math.floor(L)
    if va<=m*1.0001:
        t=math.exp(-m);s=t
        for i in range(1,k+1): t*=m/i;s+=t
        return max(0,1-s)
    r=m*m/(va-m);q=m/(r+m);t=(r/(r+m))**r;s=t
    for i in range(1,k+1): t*=q*(r+i-1)/i;s+=t
    return max(0,1-s)
def lump(mu,va,L,c,s2):
    x0=math.floor(L+1e-9)+.5
    if mu<=0: return 0.0
    if x0<=0: return 1.0
    m=mu/c;v=max(m,va/(c*c)-m*s2);nb=v>m*1.02;r=m*m/(v-m) if nb else 0;q=m/(r+m) if nb else 0;K=min(200,math.ceil(m+8*math.sqrt(v)+4));p=(r/(r+m))**r if nb else math.exp(-m);t=p;o=0
    for i in range(1,K+1):
        p*=q*(r+i-1)/i if nb else m/i;t+=p;g=s2/(9*i);o+=p*(1-phi(((x0/(i*c))**(1/3)-(1-g))/math.sqrt(g)))
    return min(1,max(0,o+max(0,1-t)))
def nbll(xs,a,b):
    s=0
    for m,x in xs:
        va=a*m+b*m*m
        if va<=m*1.0001: s+=-m+x*math.log(m)-math.lgamma(x+1)
        else:
            r=m*m/(va-m);s+=math.lgamma(x+r)-math.lgamma(r)-math.lgamma(x+1)+r*math.log(r/(r+m))+x*math.log(m/(r+m))
    return s
def bands(xs,f,lo=.5):
    B={'60s':[0,0,0],'70s':[0,0,0],'80+':[0,0,0]};br=n=ll=0;Ov=[0,0,0];Un=[0,0,0]
    for m,x,sd in xs:
        for L in [i+.5 for i in range(0,int(m*3)+8)]:
            p=f(m,sd,L);w=x>L
            for ov in (1,0):
                q=p if ov else 1-p;h=w if ov else not w
                if .5<=q<=.97:
                    n+=1;br+=(q-h)**2;qq=min(max(q,1e-4),1-1e-4);ll-=math.log(qq if h else 1-qq)
                    k='80+' if q>=.8 else '70s' if q>=.7 else '60s' if q>=.6 else None
                    if k: B[k][0]+=q;B[k][1]+=h;B[k][2]+=1
                    if q>=.8: Z=Ov if ov else Un;Z[0]+=q;Z[1]+=h;Z[2]+=1
    F=lambda v:f"{100*v[0]/max(1,v[2]):.1f}>{100*v[1]/max(1,v[2]):.1f} ({v[2]})"
    return ' '.join(f"{k} {F(v)}" for k,v in B.items())+f" | 80+ over {F(Ov)} under {F(Un)} | Brier {br/max(1,n):.4f} ll {ll/max(1,n):.4f} n {n}"
for sp in sys.argv[1:]:
    NW=open(D+f'q_newer_{sp}.txt','w')
    R=json.load(open(D+f'q_{sp}.json'))['rows'];gs=sorted({(r['at'],r['g']) for r in R});cut=gs[int(len(gs)*.7)][0]
    for st,lo in (('pts',2.5),('reb',.8),('ast',.6),('3fg',.4)):
        for part in ('q1','h1'):
            if part not in R[0]: continue
            fl=lo*(2 if part=='h1' else 1);sel=lambda old:[r for r in R if (r['at']<cut)==old and r['n']>=5 and r['per'][st]>0]
            O=sel(True);N=sel(False);sh=sum(r[part][st] for r in O)/sum(r['per'][st] for r in O)
            mk=lambda Z:[(r['per'][st]*sh,r[part][st],r['sd'][st]*math.sqrt(sh)) for r in Z if r['per'][st]*sh>=fl]
            o,n=mk(O),mk(N)
            if len(o)<60: print(sp,st,part,'few',len(o));continue
            vm=lambda Z:sum((x-m)**2 for m,x,_ in Z)/sum(m for m,_,_ in Z);bi=lambda Z:sum(x-m for m,x,_ in Z)/len(Z);sg=lambda Z:sum(s*s for _,_,s in Z)/sum(m for m,_,_ in Z)
            best=max(((nbll([(m,x) for m,x,_ in o],a/10,b/200),a/10,b/200) for a in range(8,60,1) for b in range(-30,41,2) if a/10+b/200*max(m for m,_,_ in o)>.5),key=lambda z:z[0])
            a1=max(((nbll([(m,x) for m,x,_ in o],a/20,0),a/20) for a in range(16,140)),key=lambda z:z[0])
            print(f"== {sp} {st} {part}: share {sh:.3f}; older {len(o)} rows ({len({r['g'] for r in O})} games), mean {sum(m for m,_,_ in o)/len(o):.2f}, bias {bi(o):+.2f}, spread/mean {vm(o):.2f}; as-of sd's {sg(o):.2f}; best a,b {best[1]:.2f},{best[2]:.3f} (ll {best[0]:.1f}) flat a {a1[1]:.2f} (ll {a1[0]:.1f})")
            a,b=best[1],best[2]
            W={'today, no range':lambda m,s,L:1-phi((L-m)/max(1,.35*m)),'today, range':lambda m,s,L:1-phi((L-m)/max(.3,s*.922)),'NB':lambda m,s,L:nbO(m,max(.05,a*m+b*m*m),L)}
            if st=='pts': W['plays 2.2']=lambda m,s,L:lump(m,max(.05,a*m+b*m*m),L,2.2,.13);W['plays+.3 even']=lambda m,s,L:.7*lump(m,max(.05,a*m+b*m*m),L,2.2,.13)+.3*(1-phi((L-m)/math.sqrt(max(.05,a*m+b*m*m))))
            else: W['Poisson']=lambda m,s,L:nbO(m,m,L)
            for k,f in W.items(): print(f"   {k:18s} older {bands(o,f)}",flush=True);NW.write(f"{sp} {st} {part} {k} newer {len(n)} rows, bias {bi(n):+.2f}, spread {vm(n) if n else 0:.2f}: {bands(n,f)}\n")
