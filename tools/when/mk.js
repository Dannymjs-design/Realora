const fs=require('fs');const E={
cfp:[['p','ncaaf',495204,'Jeremiah Cobb','AUB',38,'RB',['ruyds:q1','ruyds:full','car:h1','rry:q1','atd:q1','atd:full']],['p','ncaaf',478428,'Treyshun Hurry','LOU',324,'WR',['reyds:q1','reyds:full','rec:h1','tgt:q1','atd:full']],['p','ncaaf',462556,'Byrum Brown','AUB',38,'QB',['pyds:q1','pyds:full','ptd:h1','cmp:q1','ruyds:q1']]],
nflt:[['t','nfl',16,'Kansas City Chiefs','KC',16,'',['pts:q1','pts:full','yds:q1','td:h1','to:h1','mar:full','tot:full','win:full']]],
nflp:[['p','nfl',18890,'Patrick Mahomes','KC',16,'QB',['pyds:q1','pyds:full','ptd:h1']],['p','nfl',23214,'Kenneth Walker','KC',16,'RB',['ruyds:q1','ruyds:full','atd:full','rec:h1']],['p','nfl',24120,'Rashee Rice','KC',16,'WR',['reyds:q1','reyds:full','tgt:h1']],['p','nfl',14688,'Justin Tucker','KC',16,'K',['fgm:full','kpts:h1']],['p','nfl',20968,'Drue Tranquill','KC',16,'LB',['solo:h1','tkl:full']]],
nba:[['t','nba',9,'Boston Celtics','BOS',9,'',['pts:q1','pts:full','reb:q1','3pm:full','mar:full','win:full']],['p','nba',20001829,'Jayson Tatum','BOS',9,'F',['pts:q1','pts:full','reb:q1','ast:full','3pm:h1','min:q1','fgp:full','pra:q4']]],
nhl:[['t','nhl',7,'Buffalo Sabres','BUF',7,'',['g:p1','g:full','sog:p1','sog:full','win:full','mar:full']]],
soc:[['t','soccer',16,'Liverpool','LIV',16,'',['g:full','g:h1','sh:full','sot:h1','cor:full','win:full','tot:full']]],
ncaam:[['t','ncaam',130,'Michigan','MICH',130,'',['pts:h1','pts:full','reb:h1','win:full']]],
small:[['t','ncaam',2349,'x','x',2349,'',['pts:h1']]],
ncaaw:[['t','ncaaw',120,'Maryland','MD',120,'',['pts:q1','pts:full','reb:h1']]],
};
for(const f in E)fs.writeFileSync(`p_${f}.json`,JSON.stringify(E[f].flatMap(([k,sp,id,n,key,tid,pos,L])=>L.map(x=>{const [stat,part,lens]=x.split(':');return{k,sp,id,n,key,tid,...(pos?{pos}:{}),stat,part,...(lens?{lens}:{})};}))));
