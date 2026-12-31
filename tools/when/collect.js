const {real}=require('./dat');const fs=require('fs');
(async()=>{const [,,sp,days,max]=process.argv;const co=/^ncaa/.test(sp)?777777777:0;const F=`${process.env.WORK}/games_${sp}.json`;const M=new Map((fs.existsSync(F)?JSON.parse(fs.readFileSync(F)):[]).map(g=>[g.id,g]));let n=0;
for(const D of days.split(',')){let j;try{j=await real(`/home/${sp}/day/next?cohort=${co}&day=${D}`);}catch(e){console.log(D,e.message);continue;}const L=[];const walk=(o,d)=>{if(!o||typeof o!=='object'||d>7)return;if(o.awayTeamId!=null&&o.status&&o.id!=null){L.push(o);return;}for(const v of Array.isArray(o)?o:Object.values(o))walk(v,d+1);};walk(j,0);
for(const g of L){if(n>=+max)break;if(!/final|closed|complete/i.test(g.status)||M.has(g.id))continue;try{await real(`/games/${g.id}/sport/${sp}/stats`);await real(`/games/${g.id}/sport/${sp}/feed?version=2&view=all&viewFrame=default`);n++;M.set(g.id,{id:g.id,sp,t:g.dateTime,a:g.awayTeamId,h:g.homeTeamId,ak:(g.awayTeam||{}).key,hk:(g.homeTeam||{}).key,as:g.awayTeamScore,hs:g.homeTeamScore});}catch(e){console.log(g.id,e.message);}}
fs.writeFileSync(F,JSON.stringify([...M.values()]));}
console.log(sp,M.size,'games');})();
