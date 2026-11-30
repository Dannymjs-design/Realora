const s=require('fs').readFileSync(require('path').join(__dirname,'..','real-predictor.user.js'),'utf8');
const block=(a,b)=>{const i=s.indexOf(a), j=s.indexOf(b,i); if(i<0||j<0) throw new Error('block '+a); return s.slice(i,j);};
const code=[block('  const numIn = x => {','  /** How much of the game is still to play'), block('  const PROP_STATS = [','  /** Stats that come one at a time'),
  block('  /** Claude sometimes writes the direction','  /** Older answers stored stats'), 'return {numIn,tidyProps,realStatNames,realLabels};'].join('\n');
const store={}; const {numIn,tidyProps,realStatNames}=new Function('gv','gs',code)((k,d)=>store[k]??d,(k,v)=>store[k]=v);
for (const x of ['1st Half Under 2.5','Over 1.5','2nd half Over 0.5','Q1 Over 52.5','1H Under 1.5','F5 Over 4.5','3-way: Draw +0.5','First 5 innings Under 4.5','60+ Yards','Under 1.5 (1st half)']) console.log(x.padEnd(28),'→',numIn(x));
const pred={player_props:[{player:'Romulo',market:'Shots on target (own line)',line:'Under 1.5',pick:'under',alt_line:'Under Under 2.5'},{player:'X',market:'Saves Over',line:'O 2.5',pick:'over',alt_line:'1.5'}]};
tidyProps(pred); for (const t of pred.player_props) console.log('prop:', t.player, '|', t.market, '|', (t.pick==='over'?'Over':'Under')+' '+t.line, '| alt:', t.alt_line);
// Real's labels from the Hull @ Palace box (as Real's API gives them)
const labs=['min','goal','ast','xG','xGOT','xA','pass','chance','sot','cc','bcc','bcm','duel','tkl','disp','yellow','red','touch','toppbox','save','ga','xGOTA','dives'];
const d={deep:{1:{playerBoxScores:[{statValues:labs.slice(0,19).map(l=>({label:l,value:0}))},{statValues:['save','ga','xGOTA','dives'].map(l=>({label:l,value:0}))}]}}};
const p2={player_projections:[{player:'Raphinha',team:'BAR',stats:[{stat:'shots on target',value:2.1},{stat:'goals',value:0.6},{stat:'Passes',value:34},{stat:'minutes',value:84},{stat:'xG',value:0.5},{stat:'Tackles',value:1.2},{stat:'chances created',value:2},{stat:'assists',value:0.3},{stat:'touches',value:55}]},
  {player:'Goalie',team:'DEP',stats:[{stat:'saves',value:4.2},{stat:'goals against',value:2.4}]}]};
realStatNames(p2,d,'soccer'); for (const pl of p2.player_projections) console.log(pl.player.padEnd(9), pl.stats.map(x=>x.stat+' '+x.value).join(' · '));
console.log('saved for next time:', JSON.stringify(store.realLabels?.soccer?.slice(0,6)));
