// who.js — who throws for a side, as sxEnSee decides it (one side's step from one box to the next): L = [[pid, tries]], e = the side's memory
'use strict';
module.exports=function who(e,L,el){ const K=3; e.c=e.c||{}; const D=L.map(([p,n])=>[p,n,Math.max(0,n-(e.c[p]||0))]); const was=e.ld||null, me=D.find(z=>z[0]===was), up=D.filter(z=>z[2]>0), o=up.filter(z=>z[0]!==was).sort((x,y)=>y[2]-x[2])[0], mv=!!me&&me[2]>0; let R=e.on||null; const seen=Object.keys(e.c).length;
  const go=z=>{e.sw=was?{p:z[0],was}:null;e.ld=z[0];R=null;e.el=el;};
  if(!D.length){e.on=R;return e;}
  if(!was){const A=D.filter(z=>z[1]>=K),z=D.length===1?D[0]:A.length===1?A[0]:seen&&up.length===1?up[0]:null;if(z)go(z);}
  else if(me&&me[1]<K){const z=D.reduce((x,y)=>(y[1]>x[1]?y:x),me);if(z!==me)go(z);else e.el=el;}
  else if(mv&&!(o&&o[2]>=K&&o[2]>=me[2])){R=null;e.el=el;}
  else if(o){if(!R||R.p!==o[0])R={p:o[0],n:0};R.n+=o[2];if(R.n>=K||(R.n>=2&&e.el!=null&&el-e.el>=5))go(o);}
  e.on=R;for(const [p,n] of L)e.c[p]=Math.max(n,e.c[p]||0);e.far=R&&e.el!=null&&el-e.el>=5?1:0;return e;};
