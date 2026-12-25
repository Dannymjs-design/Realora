# tools/replay/held.json out of the data worker's HOLDOUT.json: ids, sports, days and what each may judge. No score, line or team; nothing about posted numbers.
import json,collections
S='/tmp/claude-0/s/146292039528/scratchpad/'
H=json.load(open(S+'r13/data/HOLDOUT.json'))
R=[  # the frozen rules of pending/: known by their own md5, the days and the two scripts each names (a script's md5 → what it is)
 {'file':'PREREG.md','md5':'c3cc35cb763544cfc18e5e781d889727','what':"1.79.0's confirmation",'days':{'*':[['2026-12-24','2027-01-04']]},'scripts':{'7516131a29d8c625cea501e3ebb3811b':'1.79.0 (git show 13438ed:real-predictor.user.js)','8ab1f208d74f25a712792d77c16eb9fe':'1.70.12 (git show 83a2b52:real-predictor.user.js)'}},
 {'file':'p1_RULE.md','md5':'9085f8e7b28721bb5861f244898a0432','what':"college's pre-game margin by who each side played",'days':{k:[['2026-12-24','2027-01-04']] for k in ('ncaam','ncaaw','nba','wnba')},'scripts':{'61dc13d029cc44c0fe0efdbb1c4d53cb':'p1 (git show 7fe08dc:pair/p1.patch on 13438ed)','7516131a29d8c625cea501e3ebb3811b':'1.79.0'}},
 {'file':'p2_RULE.md','md5':'fd488be963bdf0d2b7e4c2faebd9d287','what':'live team counts by their own clock','days':{'*':[['2026-12-24','2027-01-04']]},'scripts':{'fad3f117ff06d06d9f4cfb3dcb3a3292':'p2 (git show 7815165:pair/p2.patch on 13438ed)','7516131a29d8c625cea501e3ebb3811b':'1.79.0'}},
 {'file':'p3b_RULE.md','md5':'62fe5f806946c85a5b29706375cf4a39','what':"the NBA's pre-game margin by games played",'days':{'nba':[['2027-02-01','2027-02-28']]},'scripts':{'fe7793e5278bfa9b7477acca4b3a8bd8':'p3b (git show d5b5e4a:pair/p3b.patch on 13438ed)','7516131a29d8c625cea501e3ebb3811b':'1.79.0'}},
 {'file':'4a_RULE.md','md5':'96ee097216e5cfac9f526c5177f925b4','what':"the remaster's four measured models and the combos' links; its scripts are the main of the day, named then",'days':{**{k:[['2027-01-05','2027-01-31']] for k in ('nba','ncaam','ncaaw','nhl','soccer')},'nfl':[['2027-01-05','2027-02-14']],'ncaaf':[['2027-01-05','2027-01-25']]},'scripts':{}},
]
SHUT={**{k:[['2026-01-01','2026-07-31']] for k in ('nba','nhl','ncaam','soccer')},'nfl':[['2024-11-01','2025-01-06'],['2026-01-01','2026-07-31']],'ncaaf':[['2024-10-26','2024-12-07'],['2026-01-01','2026-07-31']],'wnba':[['2025-08-01','2025-12-31']],'ncaaw':[]} # (the stretches HOLDOUT.json was made from: mkholdout.py)
rule=[x for x in H['rule']]
out={'made':H['made'],'what':'The games kept shut for the model remaster, and what each may still judge. Ids, sports and days (Eastern) only: no score, no line, no team.','from':'2026-12-24','rule':rule,'states':H['states'],'flags':H['flags'],'rules':R,'spent':H['spent'],'sports':{}}
for sp,v in H['sports'].items():
    d=collections.OrderedDict(); fl=collections.OrderedDict()
    for i,x in sorted(v['games'].items(),key=lambda q:(q[1][0],int(q[0]))):
        d.setdefault(x[0],[]).append(i)
        for f in (x[1] if len(x)>1 else []): fl.setdefault(f,[]).append(i)
    assert all(any(a<=k<=z for a,z in SHUT[sp]) for k in d), sp
    out['sports'][sp]={'window':v['window'],'shut':SHUT[sp],'judge':v['judge'],'games':{k:' '.join(x) for k,x in d.items()},'flags':{k:' '.join(x) for k,x in fl.items()}}
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(', ',': '))
def lines(o,ind,deep):  # one entry a line down to `deep`, then flat
    if deep==0 or not isinstance(o,(dict,list)) or not o: return J(o)
    p='\n'+' '*(ind+1); it=[f'{J(k)}: {lines(x,ind+1,deep-1)}' for k,x in o.items()] if isinstance(o,dict) else [lines(x,ind+1,deep-1) for x in o]
    a,z=('{','}') if isinstance(o,dict) else ('[',']'); return a+p+(','+p).join(it)+'\n'+' '*ind+z
t='{\n'+',\n'.join(f' {J(k)}: '+(lines(x,1,3) if k=='sports' else lines(x,1,1)) for k,x in out.items())+'\n}\n'
assert json.loads(t)==json.loads(json.dumps(out))
f=S+'r5/wt30-tools/tools/replay/held.json'; open(f,'w').write(t)
import os; print(os.path.getsize(f),'bytes',{sp:sum(len(x.split()) for x in v['games'].values()) for sp,v in out['sports'].items()})
