// answers through the lab's hub, kept here too
const fs=require('fs'),path=require('path'),crypto=require('crypto'),zlib=require('zlib');const HUB='http://127.0.0.1:8793',K=path.join(process.env.WORK,'keep');fs.mkdirSync(K,{recursive:true});
const f=k=>path.join(K,crypto.createHash('sha1').update(k).digest('hex').slice(0,20)+'.gz');
async function real(p){const g=f('r'+p);if(fs.existsSync(g))return JSON.parse(zlib.gunzipSync(fs.readFileSync(g)));const r=await fetch(`${HUB}/real?p=${encodeURIComponent(p)}`),st=+r.headers.get('x-st');if(st!==200)throw new Error(st+' '+p);const t=await r.text();fs.writeFileSync(g,zlib.gzipSync(t));return JSON.parse(t);}
async function ext(u){const g=f('e'+u);if(fs.existsSync(g))return JSON.parse(zlib.gunzipSync(fs.readFileSync(g)));const r=await fetch(`${HUB}/ext?u=${encodeURIComponent(u)}`),st=+r.headers.get('x-st');if(st!==200)throw new Error(st+' '+u);const t=await r.text();fs.writeFileSync(g,zlib.gzipSync(t));return JSON.parse(t);}
const T=require(path.join(__dirname,'..','..','tests','_script.js'));
const load=(names,o={})=>T.load(names,{settings:{apiKey:'x'}},{file:process.env.RP_FILE||path.join(__dirname,'..','..','real-predictor.user.js'),...o});
module.exports={real,ext,load};
