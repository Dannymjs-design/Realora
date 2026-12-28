const fs=require('fs'),path=require('path'),zlib=require('zlib'),DIR='/tmp/claude-0/s/761331749780/scratchpad/s1/work/est';
const S=require('/tmp/claude-0/s/761331749780/scratchpad/fb/f/tests/_script').load(['hmPack','hmTake','hmNames','hmB0','hmB','HM','hmSig','hmIxS','hmIx','sxVrSrc','sxVrPos','sxVrS','sxFam'],{});
const {HELD}={};const av=L=>L.reduce((a,b)=>a+b,0)/L.length;
const KS={nba:['pts','reb','ast','3pm','fga'],nhl:['sog','hits','blks','a'],soccer:['sh','pass','tkl'],nfl:['rec','reyds','ruyds','pyds']};
const W=process.argv[3]?JSON.parse(process.argv[3]):{s:1,q:.7,pace:.5,mar:.5,st1:.3,st2:.3};
for(const sp of (process.argv[2]||'nba,nhl,soccer,nfl').split(',')){
 const B=S.hmB0();
 for(const l of fs.readFileSync(DIR+'/index.jsonl','utf8').split('\n').filter(Boolean).map(JSON.parse).filter(x=>x.st===200&&x.p.startsWith(`/explore/sport/${sp}/`)&&x.rows<3000)){const K=S.hmPack(JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(DIR,'data',l.f)))).playerBoxScores,sp);for(const [d,D] of Object.entries(K.d)) if(d<'2026-12-24') S.hmTake(B,d,D);S.hmNames(B,K.p,K.t);}
 B.sig=S.hmSig(S.hmIxS(S.hmIx(),sp));B.chk=Date.now()+1e9;B.lo='2000-01-01';B.va.clear();S.HM.B.set(sp,B);
 const src=S.sxVrSrc(sp,Date.parse('2026-12-24T05:00Z')),fam=S.sxFam(sp),G=[...B.G.values()].sort((a,b)=>a.t-b.t);
 // each game's side totals: stat, by pos, pace, etc
 const T=new Map();const tot=(g,tid)=>{const k=g.gid+'|'+tid;let x=T.get(k);if(x)return x;x={a:{},q:{}};for(const r of src.rows(g,tid).values()){for(const k of [...KS[sp],'fga','fta','oreb','to','3pa','reb','sog','pass','sh','car','patt','hits']){const v=r.v(k)||0;x.a[k]=(x.a[k]||0)+v;(x.q[r.q]||={})[k]=(x.q[r.q][k]||0)+v;}}T.set(k,x);return x;};
 const byT=new Map();for(const g of G)for(const t of [g.hid,g.aid]){(byT.get(t)||byT.set(t,[]).get(t)).push(g);}
 const side=(tid,t0,k,q)=>{const L=(byT.get(tid)||[]).filter(g=>g.t<t0).slice(-20);if(L.length<(fam==='grid'?3:5))return null;const f={s:[],q:[],pace:[],mar:[],st1:[],st2:[]};for(const g of L){const o=g.hid===tid?g.aid:g.hid,me=tot(g,tid).a,op=tot(g,o),h=op.a;f.s.push(h[k]||0);f.q.push((op.q[q]||{})[k]||0);f.mar.push(g.hs==null?0:(g.hid===tid?1:-1)*(g.hs-g.as));
   if(fam==='hoops'){const ps=x=>x.fga+.44*x.fta-x.oreb+x.to;f.pace.push((ps(me)+ps(h))/2);f.st1.push(h['3pa']/Math.max(1,h.fga));f.st2.push(me.reb);}
   else if(fam==='nhl'){f.pace.push(me.sog+h.sog);f.st1.push(h.sog);f.st2.push(me.hits);}
   else if(fam==='soccer'){f.pace.push(h.pass);f.st1.push(h.sh);f.st2.push(me.sh);}
   else{f.pace.push(me.car+me.patt+h.car+h.patt);f.st1.push(h.patt/Math.max(1,h.patt+h.car));f.st2.push(me.patt/Math.max(1,me.patt+me.car));}}
  const o={};for(const z in f)o[z]=av(f[z]);return o;};
 for(const k of KS[sp]){const R=[];const cache=new Map(),sd=new Map();const day=t=>Math.floor(t/864e5);
  const sideC=(t,g,q)=>{const c=t+'|'+day(g.t)+'|'+q;if(!cache.has(c))cache.set(c,side(t,g.t,k,q));return cache.get(c);};
  const sdOf=(g,q)=>{const c=day(g.t)+'|'+q;if(sd.has(c))return sd.get(c);const X=[...byT.keys()].map(t=>sideC(t,g,q)).filter(Boolean);let r=null;if(X.length>=8){r={};for(const z in X[0]){const m=av(X.map(x=>x[z]));r[z]=Math.sqrt(av(X.map(x=>(x[z]-m)**2)))||1;}}sd.set(c,r);return r;};
  let rnd=12345;const rand=()=>(rnd=(rnd*1103515245+12345)&0x7fffffff)/0x7fffffff;
  for(const [pid,PG0] of B.byP){const PG=[...PG0].sort((a,b)=>a.t-b.t);const H=[];for(const g of PG){const tid=g.p.get(pid)[0],opp=g.hid===tid?g.aid:g.hid,r=src.rows(g,tid).get(pid);if(!r)continue;const y=r.v(k)||0,q=r.q;
    if(H.length>=8&&!H.some(h=>h.opp===opp)){const P=av(H.map(h=>h.y));if(P>=({pts:6,reb:2.5,ast:1.5,'3pm':.7,fga:5,sog:1,hits:1,blks:.7,a:.2,sh:.6,pass:15,tkl:.7,rec:1.5,reyds:15,ruyds:20,pyds:120}[k])){const O=sideC(opp,g,q),D=sdOf(g,q);if(O&&D){const C=[];for(const h of H){const x=sideC(h.opp,g,q);if(!x)continue;let s=0,w=0;for(const z in W){s+=W[z]*((x[z]-O[z])/D[z])**2;w+=W[z];}C.push([Math.sqrt(s/w),h.y,h.t,h.opp]);}
      if(C.length>=5){const by=new Map();for(const c of C){const e=by.get(c[3])||[c[0],[]];e[1].push(c[1]);by.set(c[3],e);}const L=[...by.values()].sort((a,b)=>a[0]-b[0]);const nr=L[0],fr=L[L.length-1],rd=L[Math.floor(rand()*L.length)],n3=av(L.slice(0,3).flatMap(x=>x[1]));R.push({y,P,c:av(nr[1]),f:av(fr[1]),r:av(rd[1]),n3,d:nr[0]});}}}}
    H.push({y,opp,t:g.t});}}
  const fit=z=>{const X=R.map(r=>[r[z]-r.P,r.y-r.P]);const mx=av(X.map(x=>x[0])),my=av(X.map(x=>x[1]));const b=av(X.map(x=>(x[0]-mx)*(x[1]-my)))/av(X.map(x=>(x[0]-mx)**2)),se=Math.sqrt(av(X.map(x=>(x[1]-my-b*(x[0]-mx))**2))/R.length/av(X.map(x=>(x[0]-mx)**2)));return [b,se];};
  const miss=(f)=>av(R.map(r=>Math.abs(r.y-f(r))));const m0=miss(r=>r.P);const pc=(f)=>((miss(f)/m0-1)*100).toFixed(2)+'%';
  const [b,se]=fit('c'),[br,ser]=fit('r'),[bf]=fit('f'),[b3]=fit('n3');
  console.log(sp,k,'n',R.length,'avg miss',m0.toFixed(2),'| closest alone',pc(r=>r.c),'| avg +.1 closest',pc(r=>r.P+.1*(r.c-r.P)),'.2',pc(r=>r.P+.2*(r.c-r.P)),'| random .1',pc(r=>r.P+.1*(r.r-r.P)),'| 3 closest .2',pc(r=>r.P+.2*(r.n3-r.P)),'| slope closest',b.toFixed(3)+'±'+se.toFixed(3),'random',br.toFixed(3)+'±'+ser.toFixed(3),'farthest',bf.toFixed(3),'3 closest',b3.toFixed(3),'| med dist',R.map(r=>r.d).sort((a,b)=>a-b)[R.length>>1].toFixed(2));
 }}
