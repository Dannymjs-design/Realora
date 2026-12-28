const L=require('./lib'),S=L.script(process.argv[3]);const sp='nba',B=L.bulk(S,sp);const PID='20003254';
for(const id of [24164,24179,24204,24218,24253,23938,23948]){const G=L.game('bf_nba',sp,id);G.st=L.stints(G);const t0=Date.parse(G.g.dateTime);L.setNow(t0-600e3);L.keepB(S,sp,B);
 const pre={...G.g,status:'scheduled',period:null,periodName:null,timeRemainingMinutes:null,awayTeamScore:null,homeTeamScore:null,isClosed:false,gameEndDateTime:null,closedAt:null};let g=L.put(S,sp,pre,null);
 const sel=S.hmSel(sp,PID),b=S.sxEst(sel,{stat:'pts',line:null,gm:g.id,gr:g});const o=[];const fin=G.stats.playerBoxScores.find(r=>String(r.playerId)===PID);
 for(let e=0;e<=+(process.argv[2]||360);e+=15){L.setNow(t0+600e3+e*2000);const X=L.at(G,e);g=L.put(S,sp,X.g,X.j);const x=X.rows.find(r=>String(r.playerId)===PID);const z=S.sxEstTn(S.hmSel(sp,PID),{stat:'pts',line:null,gm:g.id,gr:g},null);o.push(`${e}:${z&&z.v!=null?z.v.toFixed(1):JSON.stringify(z)}${x?`(${x.statValues.find(v=>v.label==='pts').value}/${x.minutes}:${x.seconds})`:'(-)'}`);}
 console.log(id,G.g.dateTime.slice(0,10),'before',b&&b.v&&b.v.toFixed(1),b&&b.n,b&&b.vol,b&&b.wy&&b.wy.t,'final',fin.statValues.find(v=>v.label==='pts').value,fin.minutes,fin.started,'\n   ',o.join(' '));}
process.exit(0);
