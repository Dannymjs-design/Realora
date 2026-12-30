// 1.93.0 (begun): a player's number from k = 0 to 4 games of their own: how far off each way of making it is. TUNE: the older games; HOLD: the newer, looked at once.
//   WORK=<folder with few_pack.js' files> node few.js TUNE|HOLD [nba,wnba,nhl,soccer,nfl,ncaam,ncaaf] [k: a line a stat for that k]
// A the league's usual for the position (SX_EK) x minutes; A2 the same from this league's own older games (the colleges have no table of their own: SX_EAS lends them the pros'); B the few games alone;
// C5 (S + 5U) / (n + 5), sxEnLg's own rule in play; C the same with sxEBase's weight; E5 / Ek the two with A2 in U's place; D0 men of the position with these minutes; D1 and who did alike in the few games; Dm / D1m the few games held to those.
// Printed: the miss as a share of A's, against the mean of the player's later games / against each later game.
const WORK = process.env.WORK; if (!WORK) { console.error('WORK: a folder outside the repository'); process.exit(2); }
const fs=require('fs');const {load}=require(require('path').join(__dirname, '..', '..', '..', 'tests', '_script'));
const S=load(['sxEk','sxEUse','sxEPos','REG_PERIODS','PERIOD_MIN','SX_EMN']);
const part=process.argv[2]||'TUNE',SPS=(process.argv[3]||'nba,wnba,nhl,soccer,nfl,ncaam,ncaaf').split(','),CUT={nba:'2026-11-25',wnba:'2026-08-05',nhl:'2026-12-01',soccer:'2026-12-09',nfl:'2026-11-05',ncaam:'2026-12-05',ncaaw:'2026-12-05',ncaaf:'2026-10-20'};
const av=a=>a.reduce((s,x)=>s+x,0)/a.length;
for(const sp of SPS){const all=JSON.parse(fs.readFileSync(`${WORK}/pk_${sp}.json`)).sort((a,b)=>a[2]-b[2]),mn=S.SX_EMN.test(sp),cut=CUT[sp];
 const R=all.filter(r=>part==='TUNE'?r[1]<cut:r[1]>=cut),by=new Map();for(const r of R){if(mn&&!(r[6]>0)&&sp!=='soccer')continue;let L=by.get(r[3]);if(!L)by.set(r[3],L=[]);L.push(r);}
 // the pool of men to be like: in TUNE the others of the very time, in HOLD the older games
 const P0=part==='TUNE'?by:(()=>{const m=new Map();for(const r of all){if(r[1]>=cut)continue;if(mn&&!(r[6]>0)&&sp!=='soccer')continue;let L=m.get(r[3]);if(!L)m.set(r[3],L=[]);L.push(r);}return m})();
 const MINP=sp==='nfl'||sp==='ncaaf'?4:sp==='soccer'||sp==='ncaam'||sp==='ncaaw'?3:6,keys=[...S.sxEk(sp,false).keys()].filter(k=>!['dd','td','atd','ags','cs','min','toi'].includes(k));
 const pool=[];for(const [id,L] of P0)if(L.length>=MINP){const o={id,pos:S.sxEPos(sp,L[0][5]),m:av(L.map(r=>r[6])),n:L.length,v:{}};for(const k of keys){const V=L.map(r=>r[7][k]).filter(x=>x!=null);if(V.length)o.v[k]=av(V);}pool.push(o);}
 const U2={};for(const p of pool)for(const k of keys)if(p.v[k]!=null){const z=(U2[p.pos+k]||=[0,0]);z[0]+=p.v[k]*p.n;z[1]+=(mn&&sp!=='soccer'?p.m:sp==='soccer'?(p.m||80):1)*p.n;}
 const u2=(P,k,mb)=>{const z=U2[P+k];return z&&z[1]?z[0]/z[1]*(mn?mb:1):null;};
 const PF={hoops:['pts','reb','ast','3pm','fga'],nhl:['sog','hits','blks','pts'],soccer:['sh','pass','tkl'],grid:['tgt','car','patt','tkl']}[sp==='nhl'?'nhl':sp==='soccer'?'soccer':/nfl|ncaaf/.test(sp)?'grid':'hoops'];
 const sd={};for(const k of PF){const V=pool.map(p=>p.v[k]).filter(x=>x!=null);sd[k]=V.length>2?Math.sqrt(av(V.map(x=>(x-av(V))**2)))||1:1;}
 const mbDef=pos=>sp==='nhl'?(pos==='G'?60:pos==='D'?19:15):sp==='soccer'?80:mn?S.REG_PERIODS[sp]*S.PERIOD_MIN[sp]/2.4:0;
 for(const k of [0,1,2,3,4]){const T={};let np=0;
  for(const [id,L] of by){if(L.length<k+MINP)continue;const st=[0,Math.floor((L.length-k-MINP)/2)];np++;const seen=L.slice(0,k),rest=L.slice(k),pos=L[0][5],P=S.sxEPos(sp,pos),ms=seen.map(r=>r[6]).filter(x=>x>0),mb=mn?(ms.length?av(ms):mbDef(P)):0;
   const same=pool.filter(p=>p.id!==id&&p.pos===P);
   // weights: by minutes, by minutes and what they did in the few games
   const w0=same.map(p=>Math.exp(-0.5*((p.m-mb)/(mn?(sp==='soccer'?12:sp==='nhl'?2.5:4):1))**2)),prof={};if(k)for(const q of PF){const V=seen.map(r=>r[7][q]).filter(x=>x!=null);if(V.length)prof[q]=av(V);}
   const w1=same.map((p,i)=>{let d=0;for(const q of PF)if(prof[q]!=null&&p.v[q]!=null)d+=((p.v[q]-prof[q])/(sd[q]*1.0))**2;return (mn?w0[i]:1)*Math.exp(-0.5*d*Math.min(1,k/4+0.25));});
   const ws=w1.reduce((a,b)=>a+b,0),w0s=w0.reduce((a,b)=>a+b,0);
   for(const key of keys){const Y=rest.map(r=>r[7][key]).filter(x=>x!=null);if(Y.length<MINP)continue;const y=av(Y),V=seen.map(r=>r[7][key]).filter(x=>x!=null),n=V.length,s=n?av(V):null;if(n!==k)continue;const e=S.sxEk(sp,false).get(key),U=S.sxEUse(sp,key,pos,s??1,mb);if(!(U>0)&&!(s>0)&&!(y>0))continue;
    if(!(U>0))continue; // (a stat his position has nothing of)
    const av2=(w,t)=>{let a=0,b=0;same.forEach((p,i)=>{if(p.v[key]!=null){a+=w[i]*p.v[key];b+=w[i]}});return b>t?a/b:null;};
    const D0=mn&&k?av2(w0,0.5):av2(same.map(()=>1),0.5),D1=k?av2(w1,0.02):null,kk=Math.min(15,4*e.a/U);
    const A2=u2(P,key,mb);const est={A:U,A2,E5:A2!=null?(n*(s||0)+5*A2)/(n+5):null,Ek:A2!=null?(n*(s||0)+kk*A2)/(n+kk):null,B:n?s:null,C5:(n*(s||0)+5*U)/(n+5),C:(n*(s||0)+kk*U)/(n+kk),D0,Dm:D0!=null?(n*(s||0)+kk*D0)/(n+kk):null,D1,D1m:D1!=null?(n*(s||0)+kk*D1)/(n+kk):null};
    const t=T[key]||(T[key]={n:0,y:0,e:{}});if(Object.entries(est).some(([q,v])=>v==null&&!(k===0&&(q==='B'||q[1]==='1'))))continue;t.n++;t.y+=y;for(const q in est)if(est[q]!=null){const z=t.e[q]||(t.e[q]=[0,0]);z[0]+=Math.abs(est[q]-y);let nx=0;for(const v of Y)nx+=Math.abs(est[q]-v);z[1]+=nx/Y.length;}}}
  const Q=['A','A2','B','E5','Ek','C5','C','D0','Dm','D1','D1m'],out={};let nk=0;for(const key in T){const t=T[key];if(t.n<25)continue;nk++;for(const q of Q)if(t.e[q]){const z=out[q]||(out[q]=[0,0]);z[0]+=t.e[q][0]/t.e.A[0];z[1]+=t.e[q][1]/t.e.A[1];}}
  console.log(part,sp,'games seen',k,'men',np,'stats',nk,Q.filter(q=>out[q]).map(q=>`${q} ${(100*out[q][0]/nk).toFixed(0)}/${(100*out[q][1]/nk).toFixed(0)}`).join('  '));
  if(process.argv[4]&&k===+process.argv[4])for(const key in T){const t=T[key];if(t.n>=25)console.log('   ',key,t.n,(t.y/t.n).toFixed(2),Q.filter(q=>t.e[q]).map(q=>`${q} ${(t.e[q][0]/t.n).toFixed(2)}`).join(' '));}
 }}
process.exit(0)
