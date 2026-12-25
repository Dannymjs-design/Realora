// lib.js — the compact football games (prep_fb.js), the rule as the worktree's script has it, and the scoring every table here uses
'use strict';
const S='/tmp/claude-0/s/146292039528/scratchpad', O=S+'/r13/build/wt34-rest', fs=require('fs'), path=require('path');
process.env.TZ='UTC'; process.env.NODE_PATH='/home/user/Realora/node_modules';
exports.O=O; exports.S=S;
exports.fb=sp=>JSON.parse(fs.readFileSync(O+'/w/fb-'+sp+'.json')).games;
exports.K=['cmp','patt','pyds','ptd','int','car','ruyds','rutd','rec','tgt','reyds','retd']; const IX=exports.IX=Object.fromEntries(exports.K.map((k,i)=>[k,i]));
exports.rule=(names,file)=>{const {load}=require(S+'/r5/wt34-rest/tests/_script.js');return load(names,{settings:{minConf:60}},{file:file||process.env.RP_FILE||S+'/r5/wt34-rest/real-predictor.user.js'});};
const Phi=exports.Phi=x=>{const t=1/(1+.2316419*Math.abs(x)),q=.39894228*Math.exp(-x*x/2)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x>0?1-q:q;};
exports.pois=(l,m)=>{if(m<0)return 0;let t=Math.exp(-l),s=t;for(let i=1;i<=m;i++){t*=l/i;s+=t;}return Math.min(1,s);};
/** the mean of a list of [game, a, b] rows' difference a−b (or a ratio of sums), its 90 % range from 1,000 draws of games */
exports.boot=(R,f,N=1000,seed=7)=>{const by=new Map();for(const r of R){if(!by.has(r[0]))by.set(r[0],[]);by.get(r[0]).push(r);}const G=[...by.values()];let s=seed;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;const v=f(R),L=[];for(let i=0;i<N;i++){const Q=[];for(let j=0;j<G.length;j++)Q.push(...G[Math.floor(rnd()*G.length)]);L.push(f(Q));}L.sort((a,b)=>a-b);return [v,L[Math.floor(.05*N)],L[Math.floor(.95*N)],G.length];};
exports.f1=(x,d=1)=>(x>=0?'+':'')+x.toFixed(d);
