const puppeteer=require('puppeteer');
const fs=require('fs');
const script=fs.readFileSync(require('path').join(__dirname,'..','real-predictor.user.js'),'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;').replace('}, 36000);','}, 2500);').replace('Date.now() - lastLiveCheck < 69000','Date.now() - lastLiveCheck < 2000').replace('Date.now() - lastAutoRun < 180000','Date.now() - lastAutoRun < 2000'); // faster live checks for the test
const pred=k=>({summary:k+' summary',winner:{team:'CHI',win_probability:k==='half'?71:61,projected_score:'IND 110 - CHI 121'},projected_points:{away:110,home:121},team_picks:[{market:'Spread',pick:'CHI -2.5',confidence:k==='half'?66:57,rechecked:k==='half',reason:'x'},{market:'Total',pick:'Under 234.5',confidence:58,reason:'y'}],player_props:[],player_projections:[{player:'A',team:'IND',stats:[{stat:'pts',value:20}]}],poll_picks:[],key_factors:['k'],risks:['r']});
const game={id:24176,sport:'nba',status:'scheduled',awayTeamId:13,homeTeamId:11,dateTime:new Date(Date.now()+3600e3).toISOString(),pointSpread:'-3.5',overUnder:'234.5',isClosed:false,gameEndDateTime:null,period:1};
const page=`<!doctype html><html><head><title>Pacers vs Bulls Predictions, Odds &amp; Preview</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/24176/sport/nba/feed',{headers:{'real-request-token':'t'+Date.now()}}),300);</script></body></html>`;
(async()=>{
  const b=await puppeteer.launch({args:['--no-sandbox']});
  const p=await b.newPage(); await p.setViewport({width:1400,height:950});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request',r=>{const u=r.url();
    if(u.startsWith('https://www.realapp.com/')){ if(u.endsWith('nDpTwHRFEgJ')) return r.respond({contentType:'text/html',body:page}); return r.respond({contentType:'text/html',body:'<html><head><title>Home</title></head><body>home<script>const af=window.fetch;setInterval(()=>af("https://web.realapp.com/livefeed/all/feed",{headers:{"real-request-token":"t"+Date.now()}}),2000)</script></body></html>'}); }
    if(u.startsWith('https://web.realapp.com/')){const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
      if(r.method()==='OPTIONS') return r.respond({status:204,headers:cors,body:''});
      let body={}; if(/\/light/.test(u)) body={game}; else if(/\/players$/.test(u.split('?')[0])) body={players:[{id:1,teamId:13,firstName:'P',lastName:'S',team:{id:13,key:'IND',name:'Pacers'}},{id:2,teamId:11,firstName:'J',lastName:'G',team:{id:11,key:'CHI',name:'Bulls'}}]};
      return r.respond({contentType:'application/json',headers:cors,body:JSON.stringify(body)});}
    return r.continue();});
  await p.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('gm')||'{"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":true,"dailyBudget":3,"open":true,"pinned":true}}');
    window.GM_getValue=k=>window.__store[k]; window.GM_setValue=(k,v)=>{window.__store[k]=v;sessionStorage.setItem('gm',JSON.stringify(window.__store))};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.__calls=JSON.parse(sessionStorage.getItem('calls')||'[]');
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ const body=((b)=>{if(b&&Array.isArray(b.system))b.system=b.system.map(x=>x.text).join('');const m=b&&b.messages&&b.messages[0];if(m&&Array.isArray(m.content))m.content=m.content.map(x=>x.text).join('');return b;})(JSON.parse(o.data));const live=/IN PROGRESS|LIVE GAME/.test(body.messages[0].content);if(/SECOND LOOK/.test(body.messages[0].content)){window.__store.__second=body.messages[0].content.slice(body.messages[0].content.indexOf('SECOND LOOK'),body.messages[0].content.indexOf('SECOND LOOK')+300);sessionStorage.setItem('gm',JSON.stringify(window.__store));}window.__calls.push(live?'live':'pre');sessionStorage.setItem('calls',JSON.stringify(window.__calls));
      setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(live?HALFP:PREP)}]})}),300)};window.PREP=PREP_J;window.HALFP=HALF_J;`.replace('PREP_J', JSON.stringify(pred('pre'))).replace('HALF_J', JSON.stringify(pred('half'))));
  await p.evaluateOnNewDocument(script);
  const calls=()=>p.evaluate(()=>window.__calls);
  const keys=()=>p.evaluate(()=>Object.keys(__store).filter(k=>k.startsWith('pred:')));
  const log=[];
  await p.goto('https://www.realapp.com/nDpTwHRFEgJ'); { const t0=Date.now(); while(((await calls()).length<2 || !(await keys()).length) && Date.now()-t0<60000) await new Promise(r=>setTimeout(r,500)); }
  log.push('A pre-game: calls='+JSON.stringify(await calls())+' saved='+JSON.stringify(await keys()));
  Object.assign(game,{status:'inprogress',period:2,timeRemainingMinutes:5,timeRemainingSeconds:12,awayTeamScore:48,homeTeamScore:51,dateTime:new Date(Date.now()-3600e3).toISOString()});
  await p.reload(); await new Promise(r=>setTimeout(r,4000));
  log.push('B 2nd quarter: calls='+JSON.stringify(await calls())); await p.screenshot({path:__dirname+'/h-b.png',clip:{x:960,y:60,width:440,height:300}});
  Object.assign(game,{period:3,timeRemainingMinutes:11,timeRemainingSeconds:40,awayTeamScore:58,homeTeamScore:66});
  await p.reload(); { const t0=Date.now(); while((await calls()).length<4 && Date.now()-t0<60000) await new Promise(r=>setTimeout(r,500)); await new Promise(r=>setTimeout(r,1500)); }
  log.push('SECOND LOOK sent: '+JSON.stringify(await p.evaluate(()=>__store.__second||null)));log.push('C 3rd quarter: calls='+JSON.stringify(await calls())+' saved='+JSON.stringify(await keys())); await p.evaluate(()=>{const r=document.getElementById('real-predictor'); if(r){const b=r.shadowRoot||r; const el=(b.querySelector('.body')||b); el.scrollTop=400;}}); await p.screenshot({path:__dirname+'/h3-c.png',clip:{x:960,y:60,width:440,height:860}});
  await p.reload(); await new Promise(r=>setTimeout(r,4000));
  log.push('D reopen: calls='+JSON.stringify(await calls()));
  // E: pinned off-page, the background check makes the halftime update for a game that had only a pre-game prediction
  await p.evaluate(()=>{delete __store['pred:nba:24176:half']; sessionStorage.setItem('gm',JSON.stringify(__store));});
  Object.assign(game,{period:2,timeRemainingMinutes:3,timeRemainingSeconds:0});
  await p.goto('https://www.realapp.com/nba'); await new Promise(r=>setTimeout(r,2000));
  Object.assign(game,{period:3,timeRemainingMinutes:12,timeRemainingSeconds:0});
  { const t0=Date.now(); while((await calls()).length<6 && Date.now()-t0<60000) await new Promise(r=>setTimeout(r,500)); await new Promise(r=>setTimeout(r,1500)); }
  log.push('E pinned on home, game reaches 3rd: calls='+JSON.stringify(await calls())+' saved='+JSON.stringify(await keys()));
  // F: final — no new calls
  Object.assign(game,{status:'final',isClosed:true,gameEndDateTime:new Date().toISOString()});
  await p.goto('https://www.realapp.com/nDpTwHRFEgJ'); await new Promise(r=>setTimeout(r,5000));
  log.push('F final: calls='+JSON.stringify(await calls())); await p.screenshot({path:__dirname+'/h-f.png',clip:{x:960,y:60,width:440,height:420}});
  console.log(log.join('\n')); console.log('errors',errs);
  await b.close();
})();
