const fs=require('fs'),zlib=require('zlib'),D='/tmp/claude-0/s/761331749780/scratchpad/fb/cw/work/est/data/';const R=[];for(const f of fs.readdirSync(D))R.push(...JSON.parse(zlib.gunzipSync(fs.readFileSync(D+f))).playerBoxScores);
const c=R.filter(r=>r.player&&r.player.lastName==='Spencer'&&/^Cam/.test(r.player.firstName)).sort((a,b)=>b.dateTime<a.dateTime?-1:1);console.log(c[0].playerId,c[0].teamId,c[0].position);
for(const r of c){const o=Object.fromEntries(r.statValues.map(v=>[v.label,v.value]));console.log(r.dateTime.slice(0,10),r.minutes,o.pts,o.fg,o['3fg'],r.started);}
