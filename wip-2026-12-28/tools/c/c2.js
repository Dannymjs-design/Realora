const L=require('./lib'),S=L.script();const sp='nba',B=L.bulk(S,sp);const PID='20003254';
const g0={id:99999,sport:sp,season:2027,seasonType:'regularseason',status:'scheduled',day:'2026-12-26',dateTime:'2026-12-27T01:00:00.000Z',homeTeamId:21,awayTeamId:14,homeTeam:{id:21,key:'MEM',name:'Grizzlies'},awayTeam:{id:14,key:'LAL',name:'Lakers'}};
L.setNow(Date.parse(g0.dateTime)-3600e3);L.keepB(S,sp,B);let g=L.put(S,sp,g0,null);
const f=(nm,ns)=>{const nt=new Map(ns.map(([p,st])=>[p,{pid:p,tid:'21',nm:'',av:'',st,body:'',at:L.now()-3600e3}]));g=L.put(S,sp,g0,null,nt);const e=S.sxEst(S.hmSel(sp,PID),{stat:'pts',line:null,gm:g.id,gr:g}),o=S.sxEst(S.hmSel(sp,PID),{stat:'pts',old:1});console.log(nm,e&&e.v&&e.v.toFixed(2),e&&e.vol,e&&e.wy,'old',o&&o.v);};
f('none',[]);
const T=[...B.P].filter(([p,x])=>x[3]==='21').map(([p,x])=>[p,x[0],x[1],S.hmValsA(sp,p,'min').slice(0,10).map(v=>v.v).join()]);
for(const t of T){f(t[1]+' out ('+t[3]+')',[[t[0],'out']]);}
f('all big out',T.map(t=>[t[0],'out']).filter(t=>t[0]!==PID));f('all active',T.map(t=>[t[0],'active']));
process.exit(0);
