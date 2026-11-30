const s=require('fs').readFileSync(require('path').join(__dirname,'..','real-predictor.user.js'),'utf8');
const line=re=>{const m=s.match(re); if(!m) throw new Error('missing '+re); return m[0];};
const block=(a,b)=>{const i=s.indexOf(a), j=s.indexOf(b,i); return s.slice(i,j);};
const code=[line(/  const normName = [^\n]*\n/), line(/  const lettersOnly = [^\n]*\n/), block('  function sideIn(text, names) {','  const tkOf = '), 'return {sideIn};'].join('');
const {sideIn}=new Function(code)();
const N={a:['SA','San Antonio Spurs','San Antonio','Spurs'],h:['BOS','Boston Celtics','Boston','Celtics']};
const L={a:['LAL','Los Angeles Lakers','Los Angeles','Lakers'],h:['LAC','Los Angeles Clippers','Los Angeles','Clippers']};
const old={a:['SA','Spurs'],h:['BOS','Celtics']};
const T=[['San Antonio Team Total (own line)',N,'a'],['Boston Team Total (own line)',N,'h'],['Total Points SA @ BOS',N,null],['Spread','',null],['SA -4.5',N,'a'],['Celtics +4.5',N,'h'],
 ['Los Angeles Lakers Team Total',L,'a'],['Clippers Team Total',L,'h'],['Los Angeles Team Total',L,null],['LAL @ LAC total',L,null],['MIN +1.5',{a:['MIN','Minnesota Wild','Minnesota','Wild'],h:['CHI','Chicago Blackhawks','Chicago','Blackhawks']},'a'],
 ['San Antonio Team Total (old reading)',old,null],['Freiburg +0.5 (1st half)',{a:['RBL','RB Leipzig','Leipzig'],h:['SCF','SC Freiburg','Freiburg']},'h'],['Leipzig or draw',{a:['RBL','RB Leipzig','Leipzig'],h:['SCF','SC Freiburg','Freiburg']},'a']];
let bad=0; for (const [txt,n,want] of T){const got=sideIn(txt,n||N); if(got!==want) bad++; console.log((got===want?'ok   ':'WRONG')+' '+txt.padEnd(38)+' → '+got);} console.log(T.length+' checks, '+bad+' wrong');
