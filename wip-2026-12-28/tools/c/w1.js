process.env.TZ='America/New_York';
const L=require('/tmp/claude-0/s/761331749780/scratchpad/fb/c/tests/_live_sum_world.js');
const {sim,cut,world,run,squad,bulk,selP,G,LG}=L; console.log(typeof bulk);
(async()=>{
 const sp=process.argv[2]||'nba', key=process.argv[3]||'pts', main=process.argv[4]!=='page', step=+(process.argv[5]||20), lim=+(process.argv[6]||400);
 const W=await world({}),S=W.S; const s=sim(sp,{seed:3});
 if(main){ S.hmLand&&0; }
 const P=squad(sp).filter(p=>p.tid===s.A), who=[P[0],P[2],P[6]].filter(Boolean);
 W.at[sp]=cut(s,{per:1,left:LG[sp].len});
 const pre={...W.at[sp],game:{...W.at[sp].game,status:'scheduled',period:0,periodName:null,timeRemainingMinutes:null,timeRemainingSeconds:null}};
 for(const p of who){
  const sel=selP(sp,p); W.at[sp]={...pre,stats:{gameBoxScore:{},playerBoxScores:[],stats:{}}}; await W.open(sel,{stat:key,opp:null},15); W.list(sp);
  let m=W.page().m; console.log(p.n,p.pos,'j',p.j,'usual',JSON.stringify(p.u.pts),'min',p.u.min,'before',m.A&&{k:m.A.k,v:m.A.v,by:m.A.by},'line',m.line);
  let o=[]; for(let t=0;t<=lim;t+=step){ W.at[sp]=cut(s,{per:1,left:LG[sp].len-t}); W.list(sp); W.row(sp); await run(1000*20); const m=W.page().m; const a=m.A||{}; o.push(`${t}s:${a.k}${a.v!=null?(+a.v).toFixed(1):a.why||''}(${a.has??''})`);} console.log(o.join(' ')); }
 process.exit(0);
})();
