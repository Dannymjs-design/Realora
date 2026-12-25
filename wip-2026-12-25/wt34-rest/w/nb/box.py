# box.py: NBA and WNBA finals on disk (none shut): each side's players' minutes, who started, the leads at the quarters' ends → box.json
import json,gzip,os,sys
S='/tmp/claude-0/s/146292039528/scratchpad'
H=json.load(open(S+'/r13/data/HOLDOUT.json'))['sports']; out={}
def mins(v):
    v=str(v or '')
    if ':' in v:
        a,b=v.split(':')[:2]; return int(a or 0)+int(b or 0)/60
    try: return float(v)
    except: return 0.0
for sp in ('nba','wnba'):
    d=f'{S}/r13/data/work/bf/games/{sp}/'; shut=set(map(str,H[sp]['games'])); R=[]
    for f in sorted(os.listdir(d)):
        if not f.endswith('.stats.json.gz'): continue
        i=f.split('.')[0]
        if i in shut: raise SystemExit('shut '+i)
        j=json.load(gzip.open(d+f)); P=j.get('playerBoxScores') or []; g=j.get('gameBoxScore') or {}
        rows=g.get('periodScores') or g.get('periods') or g.get('lineScores') or None
        if rows is None:
            if len(R)==0 and len(sys.argv)>1: print(sp,i,list(g.keys())[:20])
        T=[]
        for b in P:
            m={x.get('label'):x.get('value') for x in b.get('statValues') or []}
            T.append([str(b.get('playerId')),str(b.get('teamId')),1 if b.get('started') else 0,round(mins(m.get('min')),2),1 if b.get('didNotPlay') else 0]+[m.get(k) for k in ('pts','reb','ast','3fg','pf')])
        R.append({'id':i,'at':(P[0].get('dateTime') if P else None),'g':{k:g.get(k) for k in g if 'eriod' in k or 'ine' in k} ,'P':T,'away':g.get('awayTeamId'),'home':g.get('homeTeamId')})
    out[sp]=R; print(sp,len(R),'feeds',len([x for x in os.listdir(d) if x.endswith('.feed.json.gz')]))
json.dump(out,open(O:=S+'/r13/build/wt34-rest/w/nb/box.json','w'))
