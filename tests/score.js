const puppeteer=require('puppeteer');
const fs=require('fs');
const script=fs.readFileSync(require('path').join(__dirname,'..','real-predictor.user.js'),'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;').replace('}, 36000);','}, 2500);').replace('Date.now() - lastLiveCheck < 69000','Date.now() - lastLiveCheck < 2000').replace('Date.now() - lastAutoRun < 180000','Date.now() - lastAutoRun < 2000'); // faster live checks for the test
const pred=k=>({summary:k+' summary',winner:{team:'CHI',win_probability:k==='half'?71:61,projected_score:'IND 110 - CHI 121'},team_picks:[{market:'Spread',pick:'CHI -2.5',confidence:57,reason:'x'},{market:'Total',pick:'Under 234.5',confidence:58,reason:'y'}],player_props:[],player_projections:[{player:'A',team:'IND',stats:[{stat:'pts',value:20}]}],poll_picks:[],key_factors:['k'],risks:['r']});
const game={id:24176,sport:'soccer',status:'scheduled',awayTeamId:13,homeTeamId:11,dateTime:new Date(Date.now()+3600e3).toISOString(),pointSpread:'-3.5',overUnder:'234.5',isClosed:false,gameEndDateTime:null,period:1};
const page=`<!doctype html><html><head><title>Pacers vs Bulls Predictions, Odds &amp; Preview</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/24176/sport/soccer/feed',{headers:{'real-request-token':'t'+Date.now()}}),300);</script></body></html>`;
(async()=>{
  const b=await puppeteer.launch({args:['--no-sandbox']});
  const p=await b.newPage(); await p.setViewport({width:1400,height:950});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request',r=>{const u=r.url();
    if(u.startsWith('https://www.realapp.com/')){ if(u.endsWith('nDpTwHRFEgJ')) return r.respond({contentType:'text/html',body:page}); return r.respond({contentType:'text/html',body:'<html><head><title>Home</title></head><body>home<script>const af=window.fetch;setInterval(()=>af("https://web.realapp.com/livefeed/all/feed",{headers:{"real-request-token":"t"+Date.now()}}),2000)</script></body></html>'}); }
    if(u.startsWith('https://web.realapp.com/')){if(r.method()==='GET')global.__real=(global.__real||0)+1;const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
      if(r.method()==='OPTIONS') return r.respond({status:204,headers:cors,body:''});
      let body={}; if(/\/light/.test(u)) body={game}; else if(/\/players$/.test(u.split('?')[0])) body={players:[{id:1,teamId:13,firstName:'P',lastName:'S',team:{id:13,key:'IND',name:'Pacers'}},{id:2,teamId:11,firstName:'J',lastName:'G',team:{id:11,key:'CHI',name:'Bulls'}}]};
      return r.respond({contentType:'application/json',headers:cors,body:JSON.stringify(body)});}
    return r.continue();});
  await p.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('gm')||'{"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":true,"dailyBudget":3,"open":true,"pinned":true}}');
    window.GM_getValue=k=>window.__store[k]; window.GM_setValue=(k,v)=>{window.__store[k]=v;sessionStorage.setItem('gm',JSON.stringify(window.__store))};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.__calls=JSON.parse(sessionStorage.getItem('calls')||'[]');
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ const body=((b)=>{if(b&&Array.isArray(b.system))b.system=b.system.map(x=>x.text).join('');const m=b&&b.messages&&b.messages[0];if(m&&Array.isArray(m.content))m.content=m.content.map(x=>x.text).join('');return b;})(JSON.parse(o.data));const live=/IN PROGRESS|LIVE GAME/.test(body.messages[0].content);window.__calls.push(live?'live':'pre');sessionStorage.setItem('calls',JSON.stringify(window.__calls));
      setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(${'${'}JSON.stringify(pred('pre'))${'}'})}]})}),300)};`.replace('${JSON.stringify(pred(\'pre\'))}', JSON.stringify(pred('pre'))));
  await p.evaluateOnNewDocument(script);
  const calls=()=>p.evaluate(()=>window.__calls);
  const keys=()=>p.evaluate(()=>Object.keys(__store).filter(k=>k.startsWith('pred:')));
  const log=[];
  game.dateTime=new Date(Date.now()+8000).toISOString(); await p.goto('https://www.realapp.com/nDpTwHRFEgJ'); { const t0=Date.now(); while(((await calls()).length<2 || !(await keys()).length) && Date.now()-t0<60000) await new Promise(r=>setTimeout(r,500)); }
  log.push('A pre-game: calls='+JSON.stringify(await calls())+' saved='+JSON.stringify(await keys()));
  const realAt=()=>global.__real||0;
  const step=async(label,change,want,ms=20000)=>{ const r0=realAt(); Object.assign(game,change); const t0=Date.now(); while((await calls()).length<want && Date.now()-t0<ms) await new Promise(r=>setTimeout(r,400)); await new Promise(r=>setTimeout(r,3500));
    const half=await p.evaluate(()=>{const v=__store['pred:soccer:24176:half'];return v?{trigger:v.trigger,from:v.from,atHalf:v.atHalf,auto:v.autoUpdates,live:v.live&&(v.live.away+'-'+v.live.home)}:null});
    log.push(`${label}: calls=${(await calls()).length} half=${JSON.stringify(half)} realReads=${realAt()-r0} panel="${(await p.evaluate(()=>{const h=document.getElementById('real-predictor');return h?'':''}))}"`); };
  await step('B live 0-0 at 30\'',{status:'inprogress',period:1,periodName:'H1',timeRemainingMinutes:15,awayTeamScore:0,homeTeamScore:0},99,14000);
  await step('C goal 1-0 (1st half)',{awayTeamScore:1},4);
  await step('D still 1-0',{},99,7000);
  await step('E halftime (2nd half starts)',{period:2,periodName:'H2',timeRemainingMinutes:46},6); // (1.29: soccer's clock is the minute of the match — 44 in the 2nd half reads as 89' (fracLeft), where no automatic reading starts now: lateNoAuto)
  await step('F goal 2-0',{awayTeamScore:2},8);
  await step('G goal 2-1',{homeTeamScore:1},10);
  await step('H goal 3-1 (cap of 3 reached)',{awayTeamScore:3},99,9000);
  await p.screenshot({path:__dirname+'/s-h.png',clip:{x:960,y:60,width:440,height:520}});
  await step('I full time',{status:'final',isClosed:true,gameEndDateTime:new Date().toISOString()},99,7000);
  console.log(log.join('\n')); console.log('errors',errs);
  await b.close();
})();
