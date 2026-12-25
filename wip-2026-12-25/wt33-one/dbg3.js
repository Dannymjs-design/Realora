const {load}=require((process.env.WT || '/tmp/claude-0/s/146292039528/scratchpad/r5/wt33-one') + '/tests/_script.js');
const X=load(['cur','trackPick'],{settings:{minConf:60,learn:true}},{file:(process.env.WT || '/tmp/claude-0/s/146292039528/scratchpad/r5/wt33-one') + '/real-predictor.user.js'});
const now=Date.now();
const mk=(sp,per,nm,mi,se,a,h,pp)=>{const g={id:9,sport:sp,season:2027,status:'inprogress',period:per,periodName:nm,timeRemainingMinutes:mi,timeRemainingSeconds:se,awayTeamScore:a,homeTeamScore:h,awayTeamId:1,homeTeamId:2,awayTeam:{id:1,key:'AWY',name:'Aways'},homeTeam:{id:2,key:'HOM',name:'Homes'}};
 const r={sport:sp,kind:'pre',at:now-1e7,names:{a:['AWY','Aways'],h:['HOM','Homes']},frac:1,fracRaw:1,live:null,pred:{projected_points:{away:pp[0],home:pp[1]},period_points:[],winner:{}}};
 Object.assign(X.cur,{game:g,sport:sp,key:`${sp}:9`,gameId:9,watch:{id:9,sport:sp},preds:{pre:r},liveBox:[],boxAt:0}); return [g,r];};
const T=(g,r,m,p,t)=>{const z=X.trackPick({market:m,pick:p,team:t||'game',counts:'score',confidence:50,reason:''},false,r,g,[]);return z?(z.done||(z.p==null?'null':(+z.p).toFixed(4))):'–';};
for (const [sp,...a] of [['nba',4,'4th',5,0,95,97,[112,115]],['nfl',4,'4th',5,0,20,21,[21,24]],['nhl',3,'3rd',8,0,2,2,[2.9,3.2]],['soccer',2,'2nd Half',60,0,1,0,[1.2,1.6]],['mlb',7,'Top 7th',null,null,3,3,[4.2,4.6]],['mlb',1,'Top 1st',null,null,0,0,[4.2,4.6]],['ncaam',2,'2nd',8,0,60,55,[72,76]]]) { const [g,r]=mk(sp,...a);
 console.log(sp, a.slice(0,6).join(' '),
  '| gto', T(g,r,'Goes to Overtime','Yes'), T(g,r,'Game goes to overtime','Yes'), T(g,r,'Extra Innings','Yes'), T(g,r,'Extra innings','Yes'),
  '| gso', T(g,r,'Goes to a Shootout','Yes'), T(g,r,'Game decided by shootout','Yes'),
  '| tot', T(g,r,'Total Points','Over 200.5'),T(g,r,'Total Goals','Over 5.5'),T(g,r,'Total','Over 5.5'),T(g,r,'Total Runs','Over 5.5'),
  '| mar', T(g,r,'Point Spread','HOM -1.5','HOM'),T(g,r,'Puck Line','HOM -1.5','HOM'),T(g,r,'Handicap','HOM -1.5','HOM'),T(g,r,'Run Line','HOM -1.5','HOM'),T(g,r,'Spread','HOM -1.5','HOM'), 'PK', T(g,r,'Spread','HOM +0','HOM'), T(g,r,'Spread','HOM PK','HOM'),
  '| win', T(g,r,'To Win','HOM','HOM'),T(g,r,'Moneyline','HOM','HOM'),
  '| wrg', T(g,r,'60 Minute Line','HOM','HOM'),'| own',T(g,r,'HOM Team Total','Over 2.5','HOM'),T(g,r,'Goals','HOM Over 2.5','HOM'),
  '| btts',T(g,r,'Both Teams To Score','Yes'),'cs',T(g,r,'AWY Team Total','Under 0.5','AWY'),T(g,r,'Clean Sheet','Yes','HOM'),T(g,r,'Clean Sheet','HOM','HOM'),T(g,r,'Clean Sheet','Yes','AWY'),
  '| yrfi',T(g,r,'Run in 1st Inning','Yes'));
}
