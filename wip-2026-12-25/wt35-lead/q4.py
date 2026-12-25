# Point 5: does the 4th quarter come out under the model's flat quarter of its total EVERY season? Regulation alone (each game's four quarters),
# the script's own pre-game total as of the start; garbage time (15+ ahead after three) apart. Ranges: 90 %, by game.
import json, numpy as np
M='/tmp/claude-0/s/146292039528/scratchpad/r13/build/wt35-lead/m/'; rng=np.random.default_rng(9)
def ci(v,B=2000): n=len(v); return np.percentile([v[rng.integers(0,n,n)].mean() for _ in range(B)],[5,95])
for lg,names in (('nba',{2024:'2023-24',2025:'2024-25',2026:'2025-26 to Dec 31',2027:'2026-27 to Dec 23'}),('wnba',{2025:'2025 to Jul 31',2026:'2026'})):
    R=json.load(open(M+f'pub_{lg}.json')); print(f'\n== {lg.upper()}: said less came, points a game (a plus: said too high)')
    print('season | games | the four quarters together | Q1 | Q2 | Q3 | Q4 [90 %] | Q4, under 15 after three [90 %] (games) | Q4, 15+ after three [90 %] (games) | Q4 share of what was scored')
    for s,nm in names.items():
        r=[x for x in R if x['s']==s]; T=np.array([x['a']+x['h'] for x in r]); q=np.array([[x['qa'][i]+x['qh'][i] for i in range(4)] for x in r],float); d3=np.abs(np.array([sum(x['qh'][:3])-sum(x['qa'][:3]) for x in r]))
        e=T[:,None]/4-q; tot=T-q.sum(1); c=ci(e[:,3]); cl=d3<15; c1=ci(e[cl,3]); c2=ci(e[~cl,3]); ct=ci(tot)
        # and against the game's own pace: the 4th less a third of what the first three brought
        own=q[:,:3].sum(1)/3-q[:,3]; co=ci(own); oc=ci(own[cl])
        print(f'{nm} | {len(r)} | {tot.mean():+.2f} [{ct[0]:+.2f} {ct[1]:+.2f}] | '+' | '.join(f'{e[:,i].mean():+.2f}' for i in range(3))+f' | {e[:,3].mean():+.2f} [{c[0]:+.2f} {c[1]:+.2f}] | {e[cl,3].mean():+.2f} [{c1[0]:+.2f} {c1[1]:+.2f}] ({cl.sum()}) | {e[~cl,3].mean():+.2f} [{c2[0]:+.2f} {c2[1]:+.2f}] ({(~cl).sum()}) | {q[:,3].sum()/q.sum():.4f} (Q1 {q[:,0].sum()/q.sum():.4f} Q2 {q[:,1].sum()/q.sum():.4f} Q3 {q[:,2].sum()/q.sum():.4f}); under a third of the first three by {own.mean():+.2f} [{co[0]:+.2f} {co[1]:+.2f}], close games {own[cl].mean():+.2f} [{oc[0]:+.2f} {oc[1]:+.2f}]')
