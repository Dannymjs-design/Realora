const X=require('/tmp/claude-0/s/761331749780/scratchpad/fb/f/tests/_sx179.js'),{world,man,side,words,G}=X;
(async()=>{
 const P={nba:man('nba','G',0),nhl:man('nhl',(G.nhl.players.find(p=>p.position!=='G')||{}).position),soccer:man('soccer',(G.soccer.players.find(p=>!/G/.test(p.position))||{}).position),nfl:man('nfl','RB'),ncaam:man('ncaam','G',0)};
 for(const sp of ['nba','nhl','soccer','nfl']) for(const sel of [P[sp],side(sp)]){
  const w=await world({}); const st=sel.k==='p'?{nba:['pts','reb'],nhl:['sog','a'],soccer:['sh','pass'],nfl:['ruyds','rec']}[sp]:{nba:['pts','reb'],nhl:['g','sog'],soccer:['g','cor'],nfl:['pts','yds']}[sp];
  for(const s of st) for(const part of ['full',{nba:'q1',nhl:'p1',soccer:'h1',nfl:'h1'}[sp]]) {
   let r=await w.open(sel,{stat:s,part}); if(r.m.part!==part) {console.log(sp,sel.k,s,part,'-- no part');continue;}
   const reg=['an','ln','fl','cw','kp','ch','wh','av','ex','wg','su','sp','lg'];
   const tap=async r=>{const g=r.m.cg.find(g=>g.v!=null);if(!g)return null;return w.act('sxBar',{g:g.gid});};
   const A=r,At=await tap(r); await w.open(sel,{stat:s,part}); let B=await w.act('sxWin',{v:'h2h'}); await new Promise(r=>setTimeout(r,60)); B=await w.settle(); const Bt=await tap(B);
   const len=(r,k)=>r?words(r.part(k)).length:-1;
   const miss=reg.filter(k=>len(A,k)>0&&!(len(B,k)>0)),missT=reg.filter(k=>len(At,k)>0&&!(len(Bt,k)>0));
   console.log(sp,sel.k,s,part,'games',A.m.cg.length,'→',B.m.cg.length,'missing',miss.join()||'-','tapped',missT.join()||'-');
   if(process.argv[2]===`${sp}${sel.k}${s}${part}`) for(const k of reg) console.log('  ['+k+'] L10:',words(At.part(k)).slice(0,1300),'\n      H2H:',words(Bt?Bt.part(k):'').slice(0,1300));
  }}
 process.exit(0)})();
