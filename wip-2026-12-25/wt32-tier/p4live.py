# point 4: the tuning games minute by minute, 1.84.52 against the port, each with its own pre-game numbers (out/run3_*.json): the tracker's margin and winner, the scoring model's live margin, the total,
# by thirds of the game; routs in the last third; how wide the panel says it is against how wide it came
import json,random,math
B='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt32-tier/out/'
def boot(D,N=1500,seed=5):
    r=random.Random(seed); n=len(D); o=sorted(sum(D[r.randrange(n)] for _ in range(n))/n for _ in range(N)); return o[int(.05*N)],o[int(.95*N)]
avg=lambda v: sum(v)/len(v) if v else float('nan')
for sp in ('ncaam','ncaaw'):
    A={k:{g['id']:g for g in json.load(open(B+f'run3_{sp}_{k}.json'))['games'] if g.get('states')} for k in ('base','port')}
    ids=[i for i in A['base'] if i in A['port']]; print('\n==',sp,len(ids),'games, each moment weighed by its game')
    pre={k:avg([abs(A[k][i]['pre']['margin']-A[k][i]['final']['M']) for i in ids]) for k in A}; print('  before the start: margin misses by',{k:round(v,2) for k,v in pre.items()})
    for nm,lo,hi in (('first third',0,1/3),('middle third',1/3,2/3),('last third',2/3,1.0001),('last eighth',.875,1.0001)):
        W={k:{} for k in A}
        for k in A:
            for i in ids:
                g=A[k][i]; F=g['final']; st=[s for s in g['states'] if lo<=s['f']<hi and s['f']>0 and (s.get('per') or 99)<=(2 if sp=='ncaam' else 4) and s.get('M') is not None]
                if not st: continue
                y=1 if F['M']>0 else 0; c=lambda p:min(.999,max(.001,p))
                W[k][i]=dict(M=avg([abs(s['M']-F['M']) for s in st]),M2=avg([(s['M']-F['M'])**2 for s in st]),mM=avg([abs(s['mM']-F['M']) for s in st if s.get('mM') is not None]),T=avg([abs(s['T']-F['T']) for s in st]),mT=avg([abs(s['mT']-F['T']) for s in st if s.get('mT') is not None]),B=avg([(s['pH']-y)**2 for s in st if s.get('pH') is not None]),L=avg([-math.log(c(s['pH']) if y else 1-c(s['pH'])) for s in st if s.get('pH') is not None]),z=avg([1 if abs(s['M']-F['M'])<=1.2816*s['sM'] else 0 for s in st if s.get('sM')]),n=len(st))
        J=[i for i in ids if i in W['base'] and i in W['port']]; o=[]
        for q,l in (('M','tracker margin'),('mM','model margin'),('B','winner Brier'),('L','winner log-loss'),('T','tracker total'),('mT','model total')):
            K=[i for i in J if W['base'][i][q]==W['base'][i][q] and W['port'][i][q]==W['port'][i][q]]; a=avg([W['base'][i][q] for i in K]); b=avg([W['port'][i][q] for i in K]); lo2,hi2=boot([W['port'][i][q]-W['base'][i][q] for i in K]); d=3 if q in 'BL' else 2; o.append(f'{l} {a:.{d}f} → {b:.{d}f} [{lo2:+.{d}f}, {hi2:+.{d}f}]')
        print(f'  {nm} ({len(J)}): '+' · '.join(o)); print(f'     margin RMSE {avg([W["base"][i]["M2"] for i in J])**.5:.2f} → {avg([W["port"][i]["M2"] for i in J])**.5:.2f} · the final inside the 80 % range {100*avg([W["base"][i]["z"] for i in J]):.0f} → {100*avg([W["port"][i]["z"] for i in J]):.0f} %')
        # said against came of the favourite
        for k in A:
            P=[]
            for i in ids:
                g=A[k][i]; y=g['final']['M']>0
                for s in g['states']:
                    if lo<=s['f']<hi and s['f']>0 and s.get('pH') is not None and (s.get('per') or 99)<=(2 if sp=='ncaam' else 4): P.append((max(s['pH'],1-s['pH']),(s['pH']>=.5)==y))
            print('      ',k,' · '.join(f'{int(a*100)}s {100*avg([p for p,_ in q]):.0f} → {100*avg([z for _,z in q]):.0f} ({len(q)})' for a,b in ((.5,.6),(.6,.7),(.7,.8),(.8,.9),(.9,1.01)) for q in [[x for x in P if a<=x[0]<b]] if q))
    # routs late
    for lo,hi,nm in ((2/3,.8,'67–80 % played'),(.8,.9,'80–90 %'),(.9,.97,'90–97 %')):
        o=[]
        for k in A:
            E=[];X=[];mE=[]
            for i in ids:
                g=A[k][i]; F=g['final']['M']; e=[];m=[]
                for s in g['states']:
                    if 'sc' not in s: continue
                    d=s['sc'][1]-s['sc'][0]
                    if lo<=s['f']<hi and abs(d)>=15 and s.get('M') is not None:
                        sg=1 if d>0 else -1; e.append(sg*(s['M']-F)); 
                        if s.get('mM') is not None: m.append(sg*(s['mM']-F))
                if e: E.append(avg(e)); X.append(avg([abs(x) for x in e])); 
                if m: mE.append(avg(m))
            o.append(f'{k}: tracker {avg(E):+.2f} too far for the leader, miss {avg(X):.2f}; model {avg(mE):+.2f} ({len(E)} games)')
        print(f'  a lead of 15+ at {nm} · '+' · '.join(o))
