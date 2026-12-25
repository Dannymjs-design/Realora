const s=require('fs').readFileSync(require('path').join(__dirname,'..','real-predictor.user.js'),'utf8');
const block=(a,b)=>{const i=s.indexOf(a), j=s.indexOf(b,i); if(i<0||j<0) throw new Error('block '+a); return s.slice(i,j);};
const code=[block('  const numIn = x => {','  /** How much of the game is still to play'), block('  const TEAM_STATS = [','  /** A team stat from the live team box'), 'return {checkTeamStats};'].join('\n');
const {checkTeamStats}=new Function('statMap','parseStat','totRow','totBar','markOwn',code)(()=>({}),()=>null,()=>false,T=>T,()=>{}); // (1.84.18, R-011: a row far above its projection is marked, no longer cut — markOwn)
// (1.58.2: checkTeamStats asks whether a line is a total and for the totals bar — tests/v1582_unit.js; here: the rules before that bar)
const picks=[{market:'MIN Shots on Goal, rest of game (live line)',pick:'Over 14.5',confidence:84,projection:15.6,at0:13},
 {market:'CHI Shots on Goal, rest of game (live line)',pick:'Under 12.5',confidence:65,projection:11.2,at0:10},
 {market:'Total Corners',pick:'Over 9.5',confidence:58,projection:10.4},
 {market:'Total Cards',pick:'Under 4.5',confidence:72,projection:3.8},
 {market:'Total Shots on Goal',pick:'Over 58.5',confidence:57,projection:60,at0:23},
 {market:'Total Goals',pick:'Over 5.5',confidence:57,projection:6}];
checkTeamStats({team_picks:picks},60);
for (const t of picks) console.log(`${(t.market+': '+t.pick+' (proj '+t.projection+')').padEnd(66)} → ${t.confidence}%${t.against_own?' (lowered from '+t.against_own+')':''}${t.alt_pick?` · safer ${t.alt_pick} ${t.alt_confidence}%`:''}`);
