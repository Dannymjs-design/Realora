# disp_side.py <sport…> : a side's count against its own average before the game: spread ÷ mean, older 70 % and newer 30 % by date, a side and the two together
import json,sys,math,collections
O='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt36-chance/m/'
SKIP={'pp%','fo%','fg%','3fg%','ft%'}
for sp in sys.argv[1:]:
    R=json.load(open(O+f'side_{sp}.json'))['rows']; G=sorted({(r['at'],r['g']) for r in R}); 
    # the split by games that have both sides at 5+ earlier boxes
    ok=[r for r in R if r['a'][1]>=5 and r['h'][1]>=5]; G=sorted({(r['at'],r['g']) for r in ok}); k=int(.7*len(G)); old={g for _,g in G[:k]}
    print(f'== {sp}: {len(G)} games with 5+ earlier boxes a side, older {k}, newer {len(G)-k}; {G[0][0] if G else ""}')
    L=collections.defaultdict(list)
    for r in ok: L[r['l']].append(r)
    for l,X in sorted(L.items()):
        def st(S):
            one=[(m,x) for r in S for m,_,x in (r['a'],r['h'])]; two=[(r['a'][0]+r['h'][0],r['a'][2]+r['h'][2]) for r in S]
            f=lambda P:(sum((x-m)**2 for m,x in P)/max(1e-9,sum(m for m,_ in P)), sum(x-m for m,x in P)/max(1,len(P)), sum(m for m,_ in P)/max(1,len(P)), sum(abs(x-m) for m,x in P)/max(1,len(P)))
            return f(one),f(two),len(one)
        a=st([r for r in X if r['g'] in old]); b=st([r for r in X if r['g'] not in old]); c=st(X)
        if c[0][2]<=0.05: continue
        print(f"  {l:8s} mean {c[0][2]:7.2f} bias {c[0][1]:+6.2f} | side: spread/mean all {c[0][0]:6.2f} older {a[0][0]:6.2f} newer {b[0][0]:6.2f} | both: all {c[1][0]:6.2f} older {a[1][0]:6.2f} newer {b[1][0]:6.2f} | n {c[2]}")
