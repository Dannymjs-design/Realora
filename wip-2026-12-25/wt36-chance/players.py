# players' whole-game numbers off the season packs (finished games before Dec 24 2026): the mean of a player's own earlier games (8 or more), and how the chance made
# from it comes in: today's Poisson, a negative binomial with the explorer's measured spread; a projection written as a whole number with today's +0.69 and without;
# points and yards by a normal, the count's curve and 0.7 / 0.3 of the two. older 70 % of the days / newer 30 %. python3 -I players.py <sport…>
import json, math, sys, functools
S='/tmp/claude-0/s/146292039528/scratchpad/';D=S+'r13/build/wt36-chance/m/';SPR=json.load(open(D+'spreads.json'))
phi=lambda z:0.5*(1+math.erf(z/math.sqrt(2)))
@functools.lru_cache(maxsize=None)
def cdf(mm,pp,K):
    m=mm/200;ph=pp/200
    if ph<=1.0005:
        t=math.exp(-m);s=t;o=[s]
        for i in range(1,K+1): t*=m/i;s+=t;o.append(min(1,s))
        return o
    r=m/(ph-1);q=m/(r+m);t=math.exp(r*math.log1p(-q));s=t;o=[s]
    for i in range(1,K+1): t*=((i-1+r)/i)*q;s+=t;o.append(min(1,s))
    return o
def over(m,ph,L): k=int(math.floor(L));return 1-cdf(max(1,round(m*200)),max(200,round(ph*200)),max(40,k+1) if k<40 else 120)[k]
def gam(m,va,L):
    x=math.floor(L)+.5;c=va/(9*m*m);return 1-phi(((x/m)**(1/3)-(1-c))/math.sqrt(c))
def lump(mu,va,L,c=2.2,s2=.13):
    x0=math.floor(L+1e-9)+.5
    if mu<=0: return 0.0
    if x0<=0: return 1.0
    m=mu/c;v=max(m,va/(c*c)-m*s2);nb=v>m*1.02;r=m*m/(v-m) if nb else 0;q=m/(r+m) if nb else 0;K=min(200,math.ceil(m+8*math.sqrt(v)+4));p=(r/(r+m))**r if nb else math.exp(-m);t=p;o=0
    for i in range(1,K+1):
        p*=q*(r+i-1)/i if nb else m/i;t+=p;g=s2/(9*i);o+=p*(1-phi(((x0/(i*c))**(1/3)-(1-g))/math.sqrt(g)))
    return min(1,max(0,o+max(0,1-t)))
SET={'nba':['reb','ast','3pm','stl','blk','to','ftm','fgm','oreb','dreb','sb','pts','pra'],'wnba':['reb','ast','3pm','stl','blk','to','ftm','sb','pts','pra'],'nhl':['sog','pts','g','a','hits','blks','sv','ga','fow'],'soccer':['sh','sot','tkl','cc','g','a','crd','sv','pass'],'nfl':['rec','ptd','int','rutd','retd','sack','tkl','cmp','car','pyds','ruyds','reyds'],'mlb':['h','tb','k','bb','r','rbi','er','ha','outs']}
LOW={'pts':4,'pra':8,'reb':2,'ast':1.2,'3pm':.6,'stl':.6,'blk':.5,'to':1,'ftm':1.5,'fgm':2,'oreb':1,'dreb':2.5,'sb':1,'sog':1,'g':.2,'a':.2,'hits':1,'blks':.8,'sv':1.5,'ga':1.5,'fow':4,'sh':.5,'sot':.3,'tkl':.7,'cc':.5,'crd':.15,'pass':12,'rec':1,'ptd':.6,'int':.4,'rutd':.12,'retd':.12,'sack':.3,'cmp':10,'car':4,'pyds':100,'ruyds':12,'reyds':12,'h':.5,'tb':.8,'k':.6,'bb':.3,'r':.35,'rbi':.35,'er':1.2,'ha':2.5,'outs':9}
BIG={'pts','pra','pass','pyds','ruyds','reyds'}
def ev(xs,f,cnt):
    B={'70s':[0,0,0],'80+':[0,0,0]};O=[0,0,0];U=[0,0,0];br=n=0
    for x in xs:
        m,y=x[0],x[1];sd=x[2];st=1 if m<40 else max(1,round(sd/6))
        lo=max(0,int(m-2.2*sd)-1);hi=int(m+2.6*sd)+3
        for k in range(lo,hi,st):
            L=k+.5;p=f(x,L)
            if p is None: continue
            w=y>L
            for ov in (1,0):
                q=p(1) if callable(p) and ov else 1-p(0) if callable(p) else (p if ov else 1-p);h=w if ov else not w
                if .5<=q<=.97:
                    n+=1;br+=(q-h)**2
                    if q>=.7: b=B['80+' if q>=.8 else '70s'];b[0]+=q;b[1]+=h;b[2]+=1
                    if q>=.8: z=O if ov else U;z[0]+=q;z[1]+=h;z[2]+=1
    F=lambda v:f"{100*v[0]/max(1,v[2]):.1f}>{100*v[1]/max(1,v[2]):.1f} ({v[2]})"
    return f"70s {F(B['70s'])} 80+ {F(B['80+'])} over {F(O)} under {F(U)} Br {br/max(1,n):.4f}"
for sp in sys.argv[1:]:
    NW=open(D+f'players_newer_{sp}.txt','w');P=json.load(open(f'{S}r13/data/work/est/pack-{sp}.json'));days=sorted({g['d'] for G in P.values() for g in G if g['d']<'2026-12-24'});cut=None
    nd={};
    for G in P.values():
        for g in G: nd[g['d']]=nd.get(g['d'],0)+1
    tot=sum(v for k,v in nd.items() if k<'2026-12-24');s=0
    for d in days:
        s+=nd[d]
        if s>=.7*tot: cut=d;break
    print(f"== {sp}: {len(P)} players, older before {cut}")
    for k in SET[sp]:
        a,b,src=(SPR['p'][sp].get(k) or [1.1,0,'none']);rows=[]
        for G in P.values():
            G=sorted([g for g in G if g['d']<'2026-12-24' and g['v'].get(k) is not None and not g.get('po')],key=lambda g:g['t']);V=[]
            for g in G:
                if len(V)>=8:
                    mm=[z for z in V];m=sum(mm)/len(mm)
                    if m>=LOW.get(k,.3)*(.5 if sp=='mlb' and k=='k' else 1): rows.append((m,g['v'][k],max(.3,math.sqrt(max(.05,a*m+b*m*m,.4*a*m))),g['d']<cut))
                V.append(g['v'][k])
        o=[r for r in rows if r[3]];n=[r for r in rows if not r[3]]
        if len(o)<150: print(f"  {k}: few {len(o)}");continue
        vm=lambda Z:sum((x[1]-x[0])**2 for x in Z)/sum(x[0] for x in Z);mm=sum(x[0] for x in o)/len(o)
        print(f"  {k} n {len(o)}/{len(n)} mean {mm:.2f} spread/mean {vm(o):.2f}, the table's at that mean {max(.4*a,a+b*mm):.2f} ({src})")
        ph=lambda m:max(1,.4*a,a+b*m)
        if k in BIG:
            W={'normal, measured':lambda x,L:1-phi((L-x[0])/x[2]),'0.35 x':lambda x,L:1-phi((L-x[0])/max(1,.35*x[0])),'curve':lambda x,L:over(x[0],x[2]**2/x[0],L) if x[0]<60 else gam(x[0],x[2]**2,L),'0.7/0.3':lambda x,L:.7*(over(x[0],x[2]**2/x[0],L) if x[0]<60 else gam(x[0],x[2]**2,L))+.3*(1-phi((L-x[0])/x[2]))}
        else:
            R=lambda m:max(0,math.floor(m+.5))
            W={'Poisson':lambda x,L:over(x[0],1,L),'NB table':lambda x,L:over(x[0],ph(x[0]),L),'whole, +0.69 on Overs':lambda x,L:(lambda ov:over(R(x[0])+(.69 if ov else 0) or .03,1,L)),'whole, Poisson':lambda x,L:over(R(x[0]) or .25,1,L),'whole, NB':lambda x,L:over(R(x[0]) or .25,ph(R(x[0]) or .25),L)}
        if k in ('pts','pra') and sp in ('nba','wnba'):
            sm=[r for r in o if r[0]<(9 if k=='pts' else 14)];W2={'small: curve':W['curve'],'small: 0.7/0.3':W['0.7/0.3'],'small: plays of 2.2':lambda x,L:lump(x[0],x[2]**2,L),'small: plays + .3 even':lambda x,L:.7*lump(x[0],x[2]**2,L)+.3*(1-phi((L-x[0])/x[2])),'small: normal':W['normal, measured'],'small: 0.35 x':W['0.35 x']}
            for nm,f in W2.items(): print(f"     {nm:22s} older {ev(sm,f,1)}",flush=True)
        for nm,f in W.items(): print(f"     {nm:22s} older {ev(o,f,1)}",flush=True);NW.write(f"{sp} {k} {nm} newer {ev(n,f,1)}\n")
