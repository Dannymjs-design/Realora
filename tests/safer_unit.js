const s=require('fs').readFileSync(require('path').join(__dirname,'..','real-predictor.user.js'),'utf8');
const line=re=>{const m=s.match(re); if(!m) throw new Error('missing '+re); return m[0];};
const block=(a,b)=>{const i=s.indexOf(a), j=s.indexOf(b,i); return s.slice(i,j);};
const code=[line(/  const phi = [^\n]*\n/), line(/  const zOf = [^\n]*\n/), block('  function safer(','  const numIn = '),'return {safer};'].join('');
const {safer}=new Function(code)();
// NBA total: main line 224.5, Claude 55% on Over, total sd 21 → center ~227
for (const T of [60,70,75,80,85]) { const r=safer(224.5,227.1,21,true,T); console.log(`bar ${T}%: NBA safer line → ${r?`Over ${r.L} at ${r.c}%`:'none'}`); }
