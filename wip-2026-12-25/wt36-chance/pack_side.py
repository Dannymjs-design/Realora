# pack_side.py <sport…> : the same measure on the packs (r13/data/work/est/team-*.json: this season's finals, none of the held games): a side's count
# against its average of EARLIER games (5+ of its own, K games of the league's average added), spread / mean, older 70 % / newer 30 % by start.
import json,sys,collections,math
S='/tmp/claude-0/s/146292039528/scratchpad/'; D=S+'r13/data/work/est/'; O=S+'r13/build/wt36-chance/m/'
K={'nba':6,'wnba':6,'nhl':8,'nfl':8,'soccer':5,'mlb':12}
H=json.load(open(S+'r13/data/HOLDOUT.json'))['sports']; CUT=1798088400000-0  # 2026-12-24T05:00Z
import datetime
CUT=int(datetime.datetime(2026,12,24,5,tzinfo=datetime.timezone.utc).timestamp()*1000)
def rows(sp):
    held=set(((H.get(sp) or {}).get('games') or {}).keys())
    T=[g for g in json.load(open(D+f'team-{sp}.json')) if g['id'] not in held and g['t']<CUT and len(g['s'])==2]; T.sort(key=lambda g:(g['t'],g['id']))
    own=collections.defaultdict(lambda:collections.defaultdict(list)); alw=collections.defaultdict(lambda:collections.defaultdict(list)); lg=collections.defaultdict(lambda:[0,0.0]); out=[]; pend=[]
    for g in T:
        # results count only once the game that made them began 6 hours before this start
        while pend and pend[0]['t']<=g['t']-6*3600000:
            q=pend.pop(0)
            for i,s in enumerate(q['s']):
                for k,x in s['v'].items(): own[s['tid']][k].append(x); alw[q['s'][1-i]['tid']][k].append(x); lg[k][0]+=1; lg[k][1]+=x
        for k in g['s'][0]['v']:
            r={'g':g['id'],'at':g['t'],'l':k}; ok=True
            for i,s in enumerate(g['s']):
                e=own[s['tid']][k]; f=alw[g['s'][1-i]['tid']][k]; L=lg[k]
                if not L[0]: ok=False; break
                m=L[1]/L[0]; a=(sum(e)+K[sp]*m)/(len(e)+K[sp]); b=(sum(f)+K[sp]*m)/(len(f)+K[sp]); r['ah'[s['h']]]=[a,len(e),s['v'][k],a+b-m if len(f)>=1 else a]
            if ok and 'a' in r and 'h' in r: out.append(r)
        pend.append(g)
    return out
if __name__=='__main__':
    for sp in sys.argv[1:]:
        R=rows(sp); json.dump({'sport':sp,'rows':R},open(O+f'pside_{sp}.json','w')); ok=[r for r in R if r['a'][1]>=5 and r['h'][1]>=5]; G=sorted({(r['at'],r['g']) for r in ok}); k=int(.7*len(G)); old={g for _,g in G[:k]}
        print(f'== {sp}: {len(G)} games with 5+ earlier games a side, older {k}, newer {len(G)-k}')
        L=collections.defaultdict(list)
        for r in ok: L[r['l']].append(r)
        for l,X in L.items():
            for lab,j in (('own average',0),('own + what the other allows',3)):
                def f(S,two):
                    P=[(r['a'][j]+r['h'][j],r['a'][2]+r['h'][2]) for r in S] if two else [(m[j],m[2]) for r in S for m in (r['a'],r['h'])]
                    return sum((x-m)**2 for m,x in P)/max(1e-9,sum(m for m,_ in P)), sum(x-m for m,x in P)/max(1,len(P)), sum(m for m,_ in P)/max(1,len(P)), sum(abs(x-m) for m,x in P)/max(1,len(P))
                o=[r for r in X if r['g'] in old]; n=[r for r in X if r['g'] not in old]; a,b,c=f(o,0),f(n,0),f(X,0); A,B,C=f(o,1),f(n,1),f(X,1)
                print(f'  {l:5s} {lab:28s} mean {c[2]:6.2f} bias {c[1]:+5.2f} miss {c[3]:5.2f} | side all {c[0]:5.2f} older {a[0]:5.2f} newer {b[0]:5.2f} | both all {C[0]:5.2f} older {A[0]:5.2f} newer {B[0]:5.2f} miss {C[3]:5.2f} | sides {2*len(X)}')
