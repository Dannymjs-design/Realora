const s=require('fs').readFileSync(require('path').join(__dirname,'..','real-predictor.user.js'),'utf8');
const line=re=>{const m=s.match(re); if(!m) throw new Error('missing '+re); return m[0];};
const block=(a,b)=>{const i=s.indexOf(a), j=s.indexOf(b,i); if(i<0||j<0) throw new Error('block '+a); return s.slice(i,j);};
const code=[line(/  const phi = [^\n]*\n/), block('  const numIn = x => {','  /** How much of the game is still to play'), line(/  const COUNT_STAT = [^\n]*\n/), line(/  const DD_NEED = [^\n]*\n/), /* (1.82.0: propChance reads a double-double's projection as its chance) */
  block('  /** The chance a prop wins if its own projection is right','  /** Confidence correction from the track record'), 'return {checkProps,propChance};'].join('\n');
const {checkProps}=new Function(code)();
const P=[{player:'Facundo Medina',market:'Passes (live)',line:'55.5',pick:'over',projection:48,at0:40,range_low:42,range_high:55,confidence:89,alt_line:'Over 49.5',alt_confidence:95},
 {player:'Joey Veerman',market:'Passes (live)',line:'50.5',pick:'over',projection:50,at0:38,range_low:44,range_high:57,confidence:71},
 {player:'X',market:'Chances',line:'3.5',pick:'over',projection:2.4,confidence:80},
 {player:'Derkack',market:'3-Pointers Made',line:'0.5',pick:'under',projection:0,confidence:66},
 {player:'Karetsas',market:'Assists',line:'1.5',pick:'under',projection:1.1,at0:1,confidence:94},
 {player:'Y',market:'Points',line:'24.5',pick:'over',projection:27,range_low:18,range_high:35,confidence:62}];
const before=P.map(t=>[t.confidence,t.alt_confidence]); checkProps({player_props:P});
P.forEach((t,i)=>console.log(`${(t.player+' '+t.market+' '+(t.pick==='over'?'Over':'Under')+' '+t.line+' (proj '+t.projection+')').padEnd(52)} ${before[i][0]}% → ${t.confidence}%${t.against_own?' (lowered)':''}${t.alt_line?` · alt ${t.alt_line} ${before[i][1]}% → ${t.alt_confidence}%`:''}`));
const Q=[{player:'Z',market:'Anytime Goalscorer',line:'0.5',pick:'over',projection:0,confidence:35},{player:'W',market:'Rushing Yards',line:'60.5',pick:'over',projection:58,range_low:30,range_high:90,confidence:78},{player:'V',market:'Passes',line:'40.5',pick:'under',projection:36,range_low:28,range_high:46,confidence:80}];
checkProps({player_props:Q}); Q.forEach(t=>console.log(`${(t.player+' '+t.market+' '+t.pick+' '+t.line+' (proj '+t.projection+')').padEnd(52)} → ${t.confidence}%${t.against_own?' (lowered from '+t.against_own+')':''}`));
