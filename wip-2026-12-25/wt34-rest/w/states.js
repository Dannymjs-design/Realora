// states.js — each football player's tonight at each kept moment of a finished game: { N (what the rule takes), at (their numbers so far), rest that came } for the tables
'use strict';
const L=require('./lib.js'), who=require('./who.js'), IX=L.IX;
/** every: keep a moment each so many sixteenths of the game (one a 16th by default) → rows {g,sp,pid,p,e(moment),f,N,at,fin} */
exports.rows=(sp,G,o={})=>{const q=o.q||16,out=[];for(const g of G){const M={},got=new Set();for(const s of g.st){const tid=t=>s.pl;const el=(s.f||0)*60,side={[g.A]:{patt:0,car:0,tgt:0},[g.H]:{patt:0,car:0,tgt:0}},by={};
  for(const [pid,v] of Object.entries(s.pl)){const p=g.pl[pid];if(!p||!side[p.t])continue;for(const k of ['patt','car','tgt'])side[p.t][k]+=v[IX[k]];if(v[IX.patt]>0)(by[p.t]=by[p.t]||[]).push([pid,v[IX.patt]]);}
  for(const t of [g.A,g.H]){M[t]=M[t]||{};if(by[t])who(M[t],by[t],el);}
  if(!(s.f<1)||s.per>4)continue;const b=Math.floor(s.f*q+1e-9);if(o.at?!o.at(s):got.has(b))continue;got.add(b);if(s.f<=0)continue;
  for(const [pid,p] of Object.entries(g.pl)){if(!p.per)continue;const v=s.pl[pid]||new Array(12).fill(0),h=p.t===g.H,sc=h?[s.sc[1],s.sc[0]]:s.sc,m=M[p.t],use={patt:v[IX.patt],car:v[IX.car],tgt:v[IX.tgt]};let lead=null,stay,back;
    const isP=p.pos==='QB'||use.patt>4;if(isP){lead=m.ld?(m.ld===pid?1:-1):null;const w=m.on;if(w&&m.ld===pid)stay=m.far?(s.f>.75?.5:.85):w.n>=2?.8:.9;else if(w&&w.p===pid&&m.sw&&m.sw.was===pid)back=1;}
    out.push({g:g.id,G:g,sp,pid,p,f:s.f,e:s.e,per:s.per,sc,at:v,fin:p.fin,side:side[p.t],use,lead,stay,back,isP});}}}return out;};
