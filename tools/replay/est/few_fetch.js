// 1.93.0 (begun): evenings of everyone's box rows, for few_pack.js: GET only, one at a time, 0.6 s apart, through ONE signed-out door (HUB=http://127.0.0.1:port, answering /real?p=<path>), never straight to Real.
const WORK = process.env.WORK; if (!WORK) { console.error('WORK: a folder outside the repository'); process.exit(2); }
const HUB = process.env.HUB; if (!HUB) { console.error('HUB: the one door to Real'); process.exit(2); }
const fs=require('fs');fs.mkdirSync(WORK+'/bulk',{recursive:true});const jobs=[];const add=(sp,L)=>{for(const [a,b] of L){jobs.push([sp,a,b]);}};
const d=(x,n)=>new Date(Date.parse(x+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);
let W=[];for(let i=0,e='2026-12-21';i<15;i++){W.push([d(e,-6),e]);e=d(e,-7);}add('nfl',W);
W=[];for(let i=0,e='2026-11-18';i<6;i++){W.push([d(e,-4),e]);e=d(e,-5);}add('nba',W);
W=[];for(let i=0,e='2026-11-25';i<8;i++){W.push([d(e,-2),e]);e=d(e,-3);}add('nhl',W);
W=[];for(let i=0,e='2026-08-30';i<9;i++){W.push([d(e,-5),e]);e=d(e,-6);}add('wnba',W);
(async()=>{for(const [sp,a,b] of jobs){const f=`${WORK}/bulk/${sp}_${a}_${b}.json`;if(fs.existsSync(f))continue;const p=`/explore/sport/${sp}/playerboxscores/top?limit=2000&viewFrame=custom&viewFrameInfo=${encodeURIComponent(JSON.stringify({beforeDate:b,afterDate:a}))}`;const r=await fetch(HUB+'/real?p='+encodeURIComponent(p)),st=r.headers.get('x-st'),t=await r.text();let n=0;try{n=JSON.parse(t).playerBoxScores.length}catch{}console.log(sp,a,b,st,n,t.length);if(st==='200'&&n)fs.writeFileSync(f,t);await new Promise(q=>setTimeout(q,600));}})();
