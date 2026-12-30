// how many side-games Real's own plays say by the part, per stat. RP_FILE picks the script
const {real,load}=require('./dat');const fs=require('fs');const F=process.env.RP_FILE||require('path').join(__dirname,'..','..','real-predictor.user.js'),src=fs.readFileSync(F,'utf8');
const has=n=>new RegExp('(function\\*?|const|let|,) '+n+'\\b').test(src);
const S=load(['sxFeedParse','sxBoxParse','sxStatBy','sxTmPart','sxTeamBoxVal','sxNum','sxMap'].filter(has));
(async()=>{const [,,sp,stats,part='q1',show]=process.argv;const G=JSON.parse(fs.readFileSync(`${process.env.WORK}/games_${sp}.json`));const R={},miss=[];let nf=0;
for(const g of G){let st,fd;try{st=await real(`/games/${g.id}/sport/${sp}/stats`);fd=await real(`/games/${g.id}/sport/${sp}/feed?version=2&view=all&viewFrame=default`);}catch(e){continue;}
 const box=S.sxBoxParse(st,sp),sum=await S.sxFeedParse(fd,sp,'all');if(!box||!sum||sum.none){nf++;continue;}
 for(const t of box.tb){const o=box.tb.find(x=>x!==t);for(const k of stats.split(',')){const s=S.sxStatBy(sp,'t','for',k);if(!s){R[k]={none:1};continue;}const z=(R[k]||={n:0,ok:0,ax:0,bad:0,nc:0,no:0});
  const F0=S.sxTeamBoxVal(s,sp,{...box,real:true},t.teamId,o&&o.teamId,'for');if(F0==null){z.no++;continue;}z.n++;const r=S.sxTmPart(s,sp,sum,t.teamId,o.teamId,'for',part,'full',0,{tb:box.tb,pb:box.pb,per:box.per,x:box.x});
  if(!r){z.no++;continue;}if(r.v!=null&&!r.ax)z.ok++;else if(r.v!=null)z.ax++;else if(r.nc)z.nc++;else{z.bad++;miss.push(`${g.id} ${t.teamId} ${k} F${F0}`);}}}}
console.log(sp,'games',G.length,'no feed',nf);for(const k in R)console.log(k.padEnd(8),JSON.stringify(R[k]));if(show)console.log(miss.join('\n'));process.exit();})();
