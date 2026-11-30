const s=require('fs').readFileSync(require('path').join(__dirname,'..','real-predictor.user.js'),'utf8');
const line=re=>{const m=s.match(re); if(!m) throw new Error('missing '+re); return m[0];};
const block=(a,b)=>{const i=s.indexOf(a), j=s.indexOf(b,i); if(i<0||j<0) throw new Error('block '+a); return s.slice(i,j);};
const code=[line(/  const ENDED = [^\n]*\n/), line(/  const isEnded = [^\n]*\n/), line(/  const isLive = [^\n]*\n/), line(/  const INDIVIDUAL = [^\n]*\n/),
  line(/  const REG_PERIODS = [^\n]*\n/), line(/  const PERIOD_MIN = [^\n]*\n/), line(/  const OT_MIN = [^\n]*\n/), "const clockUp=CU; const countsUp = sport => sport === 'soccer' || clockUp[sport] === true;\n",
  block('  function fracLeft(game, sport, flowNow) {','  /** The spread of final scores'),
  block('  /** Share of regulation left, without the floor','  /** Which side a bit of text is about'),
  block('  const HALF_RULES =','  const scoreLine ='), 'return {pastHalfway};'].join('');
const CU={}; const {pastHalfway}=new Function('CU',code)(CU);
const g=(sport,period,m,sec,pn)=>({sport,status:'inprogress',period,timeRemainingMinutes:m,timeRemainingSeconds:sec,periodName:pn});
const T=[['soccer kickoff, clock 0:00 (your bug)',g('soccer',1,0,0,'H1'),false],['soccer 9\', H1',g('soccer',1,9,0,'H1'),false],['soccer H1, clock missing',g('soccer',1,null,null,'H1'),false],
 ['soccer 45\' end of H1',g('soccer',1,45,0,'H1'),true],['soccer HT',g('soccer',1,45,0,'HT'),true],['soccer 2nd half 52\'',g('soccer',2,52,0,'H2'),true],
 ['NBA Q2 5:00',g('nba',2,5,0,'Q2'),false],['NBA halftime Q2 0:00',g('nba',2,0,0,'Half'),true],['NBA Q1 0:00 (end of Q1)',g('nba',1,0,0,'End Q1'),false],['NBA Q3',g('nba',3,8,0,'Q3'),true],
 ['NCAAM 1st half 0:00',g('ncaam',1,0,0,'1'),true],['NCAAM 1st half 10:00',g('ncaam',1,10,0,'1'),false],['NCAAM periodName "1st Half"',g('ncaam',1,12,0,'1st Half'),false],
 ['NFL Q2 2:00',g('nfl',2,2,0,'2nd'),false],['NFL halftime',g('nfl',2,0,0,'Halftime'),true],
 ['NHL P2 10:00 left (counting down)',g('nhl',2,10,0,'2nd'),true],['NHL P2 15:00 left',g('nhl',2,15,0,'2nd'),false],['NHL P1 intermission',g('nhl',1,0,0,'1st'),false],
 ['MLB 5th',g('mlb',5,null,null,'5th'),false],['MLB 6th',g('mlb',6,null,null,'6th'),true]];
let bad=0; for(const [lab,game,want] of T){const got=pastHalfway(game); if(got!==want) bad++; console.log((got===want?'ok   ':'WRONG')+' '+lab.padEnd(36)+' → '+(got?'halftime':'not yet'));}
CU.nhl=true; const nhlUp=pastHalfway(g('nhl',2,12,0,'2nd')), nhlUp2=pastHalfway(g('nhl',2,5,0,'2nd'));
console.log((nhlUp&&!nhlUp2?'ok   ':'WRONG')+' NHL if its clock counts up: P2 12:00 played → '+(nhlUp?'halftime':'not yet')+', P2 5:00 played → '+(nhlUp2?'halftime':'not yet'));
console.log(T.length+1+' checks, '+(bad+(nhlUp&&!nhlUp2?0:1))+' wrong');
