# which finished football (and hockey) games are here, which of them 1.84.7 / 1.84.20 / 1.84.23 were fitted on, and which are shut: ids and dates only
import json,os,glob,datetime
S='/tmp/claude-0/s/146292039528/scratchpad'
H=json.load(open(S+'/r13/data/HOLDOUT.json'))['sports']
def day(t): return (datetime.datetime.utcfromtimestamp(t/1000)-datetime.timedelta(hours=5)).strftime('%Y-%m-%d')
out={}
for sp in ('nfl','ncaaf','nhl'):
    q=json.load(open(S+'/r9/live/q-%s.json'%sp)); ts=sorted(g['t'] for g in q['games']); cut=ts[int(len(ts)*.7)]
    old={str(g['g']):g['t'] for g in q['games'] if g['t']<cut}; new={str(g['g']):g['t'] for g in q['games'] if g['t']>=cut}
    bf={x.split('.')[0] for x in map(os.path.basename,glob.glob(S+'/r13/data/work/bf/games/%s/*.stats.json.gz'%sp))}
    held=set(H[sp]['games'])
    print(sp,'1.84.7 had',len(q['games']),'fitted on',len(old),day(min(old.values())),'to',day(max(old.values())),'| kept back',len(new),day(min(new.values())),'to',day(max(new.values())))
    print('   on disk (bf)',len(bf),'of them fitted on',len(bf&set(old)),'kept back',len(bf&set(new)),'neither',len(bf-set(old)-set(new)),'| shut among them',len(bf&held),'| fitted not on disk',len(set(old)-bf),'| kept back not on disk',len(set(new)-bf),'| shut among 1.84.7s',len((set(old)|set(new))&held))
    out[sp]={'old':sorted(old),'new':sorted(new),'bf':sorted(bf)}
for nm,sp in (('nfl25','nfl'),('nhl2','nhl')):
    m=json.load(open(S+'/r9/%s/m-%s.json'%(nm,sp))); g={str(x['g']):x['t'] for x in m['games']}; held=set(H[sp]['games'])
    print(nm,len(g),day(min(g.values())),'to',day(max(g.values())),'shut among them',len(set(g)&held),'on disk',len(set(g)&set(out[sp]['bf'])))
    out[nm]=sorted(g)
json.dump(out,open(S+'/r13/build/wt34-rest/w/games.json','w'))
