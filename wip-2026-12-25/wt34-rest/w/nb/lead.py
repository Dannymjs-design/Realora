# lead.py [old|all]: how many minutes the five who started play by how far apart the sides are after three quarters, against the side's own usual (finals without overtime; NBA, WNBA). old: the older 70 % by date
import json,sys,collections,math
D=json.load(open('/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt34-rest/w/nb/box.json')); which=(sys.argv+['old'])[1]
RR=[[12,1],[18,.69],[22.5,.51],[27.5,.4],[33,.26]]
def roR(m):
    if m<=12: return 1
    i=1
    while i<4 and m>RR[i][0]: i+=1
    a,x=RR[i-1]; b,y=RR[i]; return x+(y-x)*(min(b,m)-a)/(b-a)
for sp,REG in (('nba',48),('wnba',40)):
    G=[g for g in D[sp] if g['at'] and len((g['g'] or {}).get('periods') or [])==4]; G.sort(key=lambda g:g['at']); n=len(G); G=G[:int(.7*n)] if which=='old' else G[int(.7*n):] if which=='new' else G
    X=[]
    for g in G:
        q=g['g']['periods']; L=abs(sum(x['homeTeamScore']-x['awayTeamScore'] for x in q[:3])); F=abs(sum(x['homeTeamScore']-x['awayTeamScore'] for x in q))
        for t in {p[1] for p in g['P']}:
            P=[p for p in g['P'] if p[1]==t and p[3]>0]; s5=[p for p in P if p[2]]; tot=sum(p[3] for p in P)
            if len(s5)!=5 or not tot: continue
            X.append((t,L,F,sum(p[3] for p in s5)*REG*5/tot))
    A=collections.defaultdict(list)
    for t,L,F,m in X: A[t].append(m)
    # the side's own usual, its other games
    Y=[(L,F,m-(sum(A[t])-m)/(len(A[t])-1),m) for t,L,F,m in X if len(A[t])>4]
    mean=lambda z: sum(z)/len(z); se=lambda z: (sum((v-mean(z))**2 for v in z)/(len(z)-1)/len(z))**.5
    print(sp,which,'games',len(G),G[0]['at'][:10],G[-1]['at'][:10],'sides',len(Y),'the five play',round(mean([y[3] for y in Y])/5,2),'of',REG,'each; |lead| after three',round(mean([y[0] for y in Y]),1))
    c=mean([1-roR(y[0]) for y in Y]); print('  mean of 1 - RO_R over games:',round(c,3))
    for a,b in ((0,3),(4,6),(7,9),(10,12),(13,15),(16,18),(19,22),(23,27),(28,99)):
        z=[y[2] for y in Y if a<=y[0]<=b]
        if len(z)>5: print(f'  {a:2d}-{b:2d}  sides {len(z):4d}  each of the five {mean(z)/5:+.2f} min (± {1.645*se(z)/5:.2f})   RO_R says {-(12 if REG==48 else 10)*mean([1-roR(y[0]) for y in Y if a<=y[0]<=b])*.6:+.2f}, less its mean {-(12 if REG==48 else 10)*(mean([1-roR(y[0]) for y in Y if a<=y[0]<=b])-c)*.6:+.2f}')
