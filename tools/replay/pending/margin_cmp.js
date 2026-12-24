const fs=require('fs'),O=process.env.OUT||__dirname,B0=process.env.BN||'main1790',C0=process.env.CN||'p1';let seed=7;const rng=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;
const med=(z,q)=>z[Math.floor(q*(z.length-1))];
for(const sp of (process.argv[2]||'ncaam,ncaaw,nba,wnba').split(',')){let A,B;try{A=JSON.parse(fs.readFileSync(`${O}/${sp}_${B0}.json`));B=JSON.parse(fs.readFileSync(`${O}/${sp}_${C0}.json`))}catch(e){console.log(sp,e.message);continue}
 const b=new Map(B.games.map(g=>[g.key,g])),P=[];let same=0,Tdiff=0,dT=0,n=0;
 for(const g of A.games){const h=b.get(g.key);if(!h||!g.states?.length)continue;n++;if(JSON.stringify(g.states)===JSON.stringify(h.states))same++;
  g.states.forEach((s,i)=>{const t=h.states[i];if(t&&Math.abs(s.T-t.T)>1e-6){Tdiff++;dT=Math.max(dT,Math.abs(s.T-t.T))}});
  const fin=g.final.M??(g.final.h-g.final.a),won=fin>0?1:0,W={early:[1e-6,1/3],mid:[1/3,2/3],late:[2/3,.999]},o={id:g.key,fin,ot:Math.abs(g.final.reg?0:0)};
  o.pre=[g.pre.margin,h.pre.margin,g.states[0].M,h.states[0].M,g.states[0].pH,h.states[0].pH];
  const fav=Math.sign(h.pre.margin)||1;
  for(const [k,[x,y]] of Object.entries(W)){let c=0,z=Array(10).fill(0);g.states.forEach((s,i)=>{const t=h.states[i];if(!t||!(s.f>x&&s.f<=y))return;c++;const e=[s.M-fin,t.M-fin];z[0]+=Math.abs(e[0]);z[1]+=Math.abs(e[1]);z[2]+=(s.pH-won)**2;z[3]+=(t.pH-won)**2;z[4]+=fav*e[0];z[5]+=fav*e[1];if(s.mM!=null&&t.mM!=null){z[6]+=Math.abs(s.mM-fin);z[7]+=Math.abs(t.mM-fin);z[8]+=fav*(s.mM-fin);z[9]+=fav*(t.mM-fin)}});if(c)o[k]=z.map(v=>v/c)}P.push(o)}
 const ci=(f,g)=>{const z=[];for(let t=0;t<2000;t++){let a=0,c=0;for(let k=0;k<P.length;k++){const x=P[(rng()*P.length)|0];a+=f(x);c+=g(x)}z.push(100*(c/a-1))}z.sort((x,y)=>x-y);return `[${med(z,.05).toFixed(1)}, ${med(z,.95).toFixed(1)}]`};
 const mean=f=>P.reduce((s,x)=>s+f(x),0)/P.length,line=(t,f,g,d=2)=>console.log(`  ${t}: ${mean(f).toFixed(d)} → ${mean(g).toFixed(d)} (${(100*(mean(g)/mean(f)-1)).toFixed(1)} % ${ci(f,g)})`);
 console.log(`\n## ${sp}: ${n} games · ${same} identical in every state · total moved at ${Tdiff} states (most ${dT.toFixed(4)})`);if(same===n)continue;
 const slope=j=>{const xs=P.map(p=>p.pre[j]);return P.reduce((s,p)=>s+p.pre[j]*p.fin,0)/xs.reduce((s,x)=>s+x*x,0)};
 line('pre-game margin, average miss',x=>Math.abs(x.pre[0]-x.fin),x=>Math.abs(x.pre[1]-x.fin));console.log(`  real points a projected point (through 0): ${slope(0).toFixed(2)} → ${slope(1).toFixed(2)}`);
 line('pre-game win chance, Brier',x=>(x.pre[4]-(x.fin>0))**2,x=>(x.pre[5]-(x.fin>0))**2,4);
 for(const k of ['early','mid','late']){line(`${k}: tracker margin's miss`,x=>x[k]?.[0]||0,x=>x[k]?.[1]||0);line(`${k}: win chance, Brier`,x=>x[k]?.[2]||0,x=>x[k]?.[3]||0,4);console.log(`  ${k}: one-way toward the favourite (projected less real): ${mean(x=>x[k]?.[4]||0).toFixed(2)} → ${mean(x=>x[k]?.[5]||0).toFixed(2)}`);line(`${k}: scoring model's margin, miss`,x=>x[k]?.[6]||0,x=>x[k]?.[7]||0)}
 for(const [lo,hi] of [[0,10],[10,20],[20,99]]){const Q=P.filter(p=>Math.abs(p.pre[1])>=lo&&Math.abs(p.pre[1])<hi);if(Q.length<8)continue;const m=(k,j)=>Q.reduce((s,x)=>s+(x[k]?.[j]||0),0)/Q.length;console.log(`  new pre-game margin ${lo}–${hi} (${Q.length} games): miss early ${m('early',0).toFixed(1)} → ${m('early',1).toFixed(1)}, late ${m('late',0).toFixed(1)} → ${m('late',1).toFixed(1)}, late one-way ${m('late',4).toFixed(1)} → ${m('late',5).toFixed(1)}`)}
}
