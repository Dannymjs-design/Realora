'use strict';
// the script's own formula and table (SX_EK mlb; sxEBase, sxLdP), the role chosen once, by his outs, not stat by stat. No constant fitted.
const EK={k:[.85,4.6,1.1],bb:[.95,1.8,.47],outs:[.71,15,3.4],er:[1.6,2.4,.52],ha:[1,4.8,1],pc:[2.9,85,19],hra:[.98,.68,.13],ra:[2.3,2.5,.86]};
const near=(k,S)=>{const f=u=>Math.abs(Math.log(u/Math.max(S,1e-3))),[,s,p]=EK[k];return f(s)<=f(p)?s:p};
const est=(k,n,av,U,ld)=>{const w=ld?5:Math.min(15,4*EK[k][0]/U);return(n*av+w*U)/(n+w)};
module.exports={EK,near,est,id:'break_mlb_role',family:'priors',sport:'mlb',why:'Rival: a pitcher is a starter or a reliever once, by his outs; today each stat picks the nearer usual for itself, so a starter who allowed few hits is held to a reliever usual. Nothing fitted.',target:{who:'p',stats:["outs","pc","er","k","ha","bb","hra","ra"],parts:['full'],pre:true},
apply(g,P,api){const S=new Map();g.R.forEach(r=>{if(r.p>=0&&r.k==='outs'&&r.n>0&&r.av!=null)S.set(r.p,near('outs',r.av)===15)});g.R.forEach((r,i)=>{if(!S.has(r.p)||!EK[r.k]||r.av==null||!(r.n>0))return;const U=EK[r.k][S.get(r.p)?1:2],o=near(r.k,r.av);if(U===o)return;api.pre(i,est(r.k,r.n,r.av,U,/^ld/.test(r.by)))})}};
