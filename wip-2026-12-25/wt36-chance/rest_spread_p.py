# rest_spread_p.py <sport…> : in play, how far a PLAYER's count ends from where the panel had it on track (1.84.48 as run by the data worker: r13/data/out),
# spread / mean of what is still to come, by phase and by size of the rest; the older 70 % of the games by start only (the newer ones: rest_p_newer_<sport>.txt, not opened before RULE.md)
import json,sys,collections,math
O='/tmp/claude-0/s/146292039528/scratchpad/r13/data/out/';D='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt36-chance/m/'
H=json.load(open('/tmp/claude-0/s/146292039528/scratchpad/r13/data/HOLDOUT.json'))['sports']
PH=[('start',-1,0.0005),('0-15',.0005,.15),('15-40',.15,.40),('40-60',.40,.60),('60-85',.60,.85),('85-97',.85,.97)]
for sp in sys.argv[1:]:
    J=json.load(open(O+sp+'.json')); held=set(((H.get(sp) or {}).get('games') or {}).keys()); G=[g for g in J['games'] if str(g['id']) not in held and any(r['kind']=='prop' and not r.get('thin') for r in (g.get('rows') or []))]; G.sort(key=lambda g:(g['start'],g['id'])); k=int(.7*len(G))
    for tag,GG in (('older',G[:k]),('newer',G[k:])):
        A=collections.defaultdict(lambda:[0,0.0,0.0,0.0]); S=collections.defaultdict(lambda:[0,0.0,0.0,0.0])
        for g in GG:
            for r in g['rows']:
                if r['kind']!='prop' or r.get('thin') or r.get('fin') is None: continue
                for p,v in zip(g['ps'],r['v']):
                    if not v or v[0] is None or v[1] is None: continue
                    f=p[0];rest=v[1]-v[0]
                    if rest<=0.05: continue
                    for nm,lo,hi in PH:
                        if lo<f<=hi:
                            for T,key in ((A,(r['fam'],nm)),(S,(r['fam'],nm,0 if rest<1 else 1 if rest<2.5 else 2 if rest<5 else 3 if rest<12 else 4))):
                                e=T[key]; e[0]+=1; e[1]+=rest; e[2]+=(r['fin']-v[1])**2; e[3]+=r['fin']-v[1]
        F=sys.stdout if tag=='older' else open(D+f'rest_p_newer_{sp}.txt','w')
        print(f"== {sp}: {len(GG)} {tag} games with player rows",file=F)
        for fam in sorted({x[0] for x in A}):
            print(f"  {fam:7s} "+' | '.join(f"{nm}: rest {A[(fam,nm)][1]/A[(fam,nm)][0]:4.1f} sp/m {A[(fam,nm)][2]/A[(fam,nm)][1]:.2f} bias {A[(fam,nm)][3]/A[(fam,nm)][0]:+.2f}" for nm,_,_ in PH if A.get((fam,nm)) and A[(fam,nm)][0]>=60),file=F)
            print(f"  {'':7s}   by size (<1, 1-2.5, 2.5-5, 5-12, 12+): "+' | '.join(f"{nm} "+' '.join((f"{S[(fam,nm,z)][2]/S[(fam,nm,z)][1]:.2f}" if S.get((fam,nm,z)) and S[(fam,nm,z)][0]>=60 else '–') for z in range(5)) for nm,_,_ in PH if A.get((fam,nm)) and A[(fam,nm)][0]>=60),file=F)
