# rest_spread.py <sport…> : in play, how far a side's count ends from where the panel had it on track (1.84.48 as run by the data worker: r13/data/out),
# spread / mean of what is still to come, by phase, older 70 % of the games by start / newer 30 %; is it a constant, or does it fade with the rest?
import json,sys,collections,math
O='/tmp/claude-0/s/146292039528/scratchpad/r13/data/out/'
H=json.load(open('/tmp/claude-0/s/146292039528/scratchpad/r13/data/HOLDOUT.json'))['sports']
PH=[('start',-1,0.0005),('0-15',.0005,.15),('15-40',.15,.40),('40-60',.40,.60),('60-85',.60,.85),('85-97',.85,.97)]
for sp in sys.argv[1:]:
    J=json.load(open(O+sp+'.json')); held=set(((H.get(sp) or {}).get('games') or {}).keys()); G=[g for g in J['games'] if str(g['id']) not in held]; G.sort(key=lambda g:(g['start'],g['id'])); G=[g for g in G if any(r['kind']=='team' and not r.get('thin') for r in (g.get('rows') or []))]; k=int(.7*len(G)); old={g['id'] for g in G[:k]}
    A=collections.defaultdict(lambda:[0,0.0,0.0,0.0])
    for g in G:
        for r in g['rows']:
            if r['kind']!='team' or r.get('thin') or r.get('fin') is None: continue
            seen=collections.Counter()
            for p,v in zip(g['ps'],r['v']):
                if not v: continue
                f=p[0]; have,T=v[0],v[1]
                if have is None or T is None: continue
                rest=T-have
                if rest<=0.05: continue
                for nm,lo,hi in PH:
                    if lo<f<=hi:
                        for w in ('all','old' if g['id'] in old else 'new'):
                            e=A[(r['fam'],nm,w)]; e[0]+=1; e[1]+=rest; e[2]+=(r['fin']-T)**2; e[3]+=r['fin']-T
    print(f"== {sp}: {len(G)} games with side rows, older {k}")
    for fam in sorted({x[0] for x in A}):
        s=[]
        for nm,_,_ in PH:
            c=[A.get((fam,nm,w)) for w in ('all','old','new')]
            if not c[0]: continue
            s.append(f"{nm}: rest {c[0][1]/c[0][0]:5.1f} sp/m "+' / '.join(f'{x[2]/x[1]:.2f}' if x and x[1] else '-' for x in c)+f" bias {c[0][3]/c[0][0]:+.2f}")
        print(f"  {fam:7s} "+' | '.join(s))
