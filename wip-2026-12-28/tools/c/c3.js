const L=require('./lib'),S=L.script(process.env.F);const sp='nba',PID='20003254';
const id=+process.argv[2],mode=process.argv[3];const G=L.game('bf_nba',sp,id);G.st=L.stints(G);const t0=Date.parse(G.g.dateTime);L.setNow(t0-600e3);const B=L.bulk(S,sp,G.g.day||G.g.dateTime.slice(0,10));L.keepB(S,sp,B);
const pre={...G.g,status:'scheduled',period:null,periodName:null,timeRemainingMinutes:null,awayTeamScore:null,homeTeamScore:null,isClosed:false,gameEndDateTime:null,closedAt:null};
const mates=[...B.P].filter(([p,x])=>x[3]==='21'&&p!==PID).map(([p])=>p),nt=(P,st)=>new Map(P.map(p=>[p,{pid:p,tid:'21',nm:'',av:'',st,body:'',at:t0-3600e3}]));
const bf=()=>{const b=S.sxEst(S.hmSel(sp,PID),{stat:'pts',line:null,gm:String(id),gr:S.hmGames(sp)[0]});return b&&b.v;};
let i=0;const tr=n=>{L.setNow(t0-6000e3+61e3*i++);L.put(S,sp,pre,null,n);return bf();};const base=tr(undefined);let best=null;for(const p of mates){const v=tr(nt([p],'out'));if(!best||v>best[1])best=[p,v];}
const A=mode==='gone'?nt([best[0]],'out'):undefined,b=tr(A),o=[];
for(let e=15;e<=+(process.argv[4]||150);e+=15){L.setNow(t0+600e3+e*2000);const X=L.at(G,e);const g=L.put(S,sp,X.g,X.j,A&&e>=30&&e<90?undefined:A);const z=S.sxEstTn(S.hmSel(sp,PID),{stat:'pts',line:null,gm:g.id,gr:g},null);o.push(`${e}:${z&&z.v!=null?z.v.toFixed(1)+'/'+(z.v0==null?'':z.v0.toFixed(1)):'-'}`);}
console.log(id,mode||'','none',base.toFixed(1),'best mate out',best[1].toFixed(1),'before',b.toFixed(1),'|',o.join(' '));process.exit(0);
