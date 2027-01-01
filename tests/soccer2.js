const puppeteer=require('puppeteer');
const fs=require('fs');
const script=fs.readFileSync(require('path').join(__dirname,'..','real-predictor.user.js'),'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;').replace('}, 36000);','}, 2500);').replace('Date.now() - lastLiveCheck < 69000','Date.now() - lastLiveCheck < 2000').replace('Date.now() - lastAutoRun < 180000','Date.now() - lastAutoRun < 2000').replace("attachShadow({ mode: 'closed' })","attachShadow({ mode: 'open' })");
// the soccer reading from your report: Fiorentina @ Udinese, made at minute 6, 0-0
const half={summary:'Tight, low-event match expected.',winner:{team:'Udinese',win_probability:40,projected_score:'FIO 1 - UDI 1'},projected_points:{away:1.2,home:1.1},
  team_picks:[{market:'Total Goals (live line)',pick:'Under 2.5',confidence:70,reason:'r'},
    {market:'Both Teams To Score',pick:'Yes',confidence:62,reason:'r'},
    {market:'Moneyline (3-way)',pick:'Udinese or Draw (double chance)',confidence:72,reason:'r'},
    {market:'Moneyline (3-way)',pick:'Fiorentina +1.5 (live)',confidence:82,reason:'r'},
    {market:'Asian Spread (own line)',pick:'Fiorentina +1.5',confidence:81,reason:'r'},
    {market:'Udinese Team Total (live line)',pick:'Under 1.5',confidence:97,reason:'r'},
    {market:'Total Goals Over 1.5',pick:'Over 0.5',confidence:88,reason:'r'},
    {market:'Spread (own line) Fiorentina +0.5',pick:'Fiorentina +0.5',confidence:66,reason:'r'},
    {market:'Moneyline (3-way)',pick:'Draw',confidence:61,reason:'r'},
    {market:'First half goals (live line)',pick:'Under 1.5 (H1 total)',confidence:88,reason:'r'}],
  player_props:[{player:'Nicolo Zaniolo',market:'Shots on Target (own line)',line:'1.5',pick:'under',projection:0.8,range_low:0,range_high:2,confidence:97,reason:'r'},
    {player:'David de Gea',market:'Saves (own line)',line:'0.5',pick:'over',projection:2.6,range_low:1,range_high:5,confidence:97,reason:'r'},
    {player:'Jurgen Ekkelenkamp',market:'Chances Created (own line)',line:'1.5',pick:'over',projection:2,range_low:0,range_high:4,confidence:63,reason:'r'},
    {player:'Alieu Njie',market:'Anytime Goalscorer (own line)',line:'0.5',pick:'under',projection:0.2,range_low:0,range_high:1,confidence:97,reason:'r'},
    {player:'Eom Ji-Sung',market:'Anytime goal rest of game (own line)',line:'0.5',pick:'under',projection:0.15,range_low:0,range_high:1,confidence:85,reason:'r'},
    {player:'Maduka Okoye',market:'Goals Against (live line)',line:'2.5',pick:'under',projection:1.2,range_low:0,range_high:3,confidence:80,reason:'r'}],
  player_projections:[],key_factors:['k'],risks:['r'],poll_picks:[]};
const second=half;
const T={13:{id:13,key:'FIO',name:'Fiorentina'},11:{id:11,key:'UDI',name:'Udinese'}};
const game={id:555,sport:'soccer',season:2026,status:'inprogress',awayTeamId:13,homeTeamId:11,dateTime:new Date(Date.now()-600e3).toISOString(),period:1,timeRemainingMinutes:6,timeRemainingSeconds:0,awayTeamScore:0,homeTeamScore:0,isClosed:false,gameEndDateTime:null,periodName:'1st'};
const page=`<!doctype html><html><head><title>Sacramento State vs Hawaii | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>
const appFetch=window.fetch; setTimeout(()=>appFetch('https://web.realapp.com/games/555/sport/soccer/feed',{headers:{'real-request-token':'t'+Date.now()}}),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
(async()=>{
  const b=await puppeteer.launch({args:['--no-sandbox']});
  const p=await b.newPage(); await p.setViewport({width:1400,height:1300});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e))); const methods=new Set();
  await p.setRequestInterception(true);
  p.on('request',r=>{const u=r.url();
    if(u.startsWith('https://www.realapp.com/')) return r.respond({contentType:'text/html',body:page});
    if(u.startsWith('https://web.realapp.com/')){const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
      if(r.method()==='OPTIONS') return r.respond({status:204,headers:cors,body:''}); methods.add(r.method());
      const path=u.split('?')[0]; let body={};
      if(/\/light/.test(path)) body={game};
      else if(/\/games\/555\/sport\/soccer\/stats$/.test(path)) body={gameBoxScore:{periods:game.period>=2?[{awayTeamScore:0,homeTeamScore:1},{awayTeamScore:game.awayTeamScore,homeTeamScore:game.homeTeamScore-1}]:[{awayTeamScore:game.awayTeamScore,homeTeamScore:game.homeTeamScore}],teamBoxScores:[]},playerBoxScores:[
  {teamId:13,player:{firstName:'Nicolo',lastName:'Zaniolo'},statValues:[{label:'min',value:15},{label:'goal',value:0},{label:'sot',value:0},{label:'chance',value:0}]},
  {teamId:13,player:{firstName:'Jurgen',lastName:'Ekkelenkamp'},statValues:[{label:'min',value:15},{label:'goal',value:0},{label:'sot',value:0},{label:'chance',value:1}]},
  {teamId:13,player:{firstName:'Alieu',lastName:'Njie'},statValues:[{label:'min',value:15},{label:'goal',value:0},{label:'sot',value:1},{label:'chance',value:0}]},
  {teamId:11,player:{firstName:'Maduka',lastName:'Okoye'},statValues:[{label:'save',value:0},{label:'ga',value:game.awayTeamScore},{label:'xGOTA',value:0.3},{label:'dives',value:0}]},
  {teamId:13,player:{firstName:'David',lastName:'de Gea'},statValues:[{label:'save',value:1},{label:'ga',value:game.homeTeamScore},{label:'xGOTA',value:0.3},{label:'dives',value:1}]}]};
      else if(/\/players$/.test(path)) body={players:[{id:7,teamId:13,firstName:'Brian',lastName:'Salazar Jr',position:'QB',team:T[13]},{id:8,teamId:11,firstName:'Titan',lastName:'Lacaden',position:'WR',team:T[11]}]};
      else if(/recentgames/.test(path)) body={games:[{id:900,sport:'ncaaf',status:'final',isClosed:true,dateTime:'2026-11-20T00:00:00Z',homeTeamId:11,awayTeamId:13,homeTeam:T[11],awayTeam:T[13],homeTeamScore:24,awayTeamScore:20}]};
      return r.respond({contentType:'application/json',headers:cors,body:JSON.stringify(body)});}
    return r.continue();});
  await p.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('gm')||'{"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":true,"dailyBudget":30,"open":true,"pinned":true,"minConf":60}}');
    window.GM_getValue=k=>window.__store[k]; window.GM_setValue=(k,v)=>{window.__store[k]=v;sessionStorage.setItem('gm',JSON.stringify(window.__store))};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.__calls=JSON.parse(sessionStorage.getItem('calls')||'[]');
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ const body=((b)=>{if(b&&Array.isArray(b.system))b.system=b.system.map(x=>x.text).join('');const m=b&&b.messages&&b.messages[0];if(m&&Array.isArray(m.content))m.content=m.content.map(x=>x.text).join('');return b;})(JSON.parse(o.data));const u=body.messages[0].content;const sl=u.indexOf('# SECOND LOOK');
      window.__calls.push({second:sl>=0?u.slice(sl,sl+900):null});sessionStorage.setItem('calls',JSON.stringify(window.__calls));
      const out=window.__calls.length<=2?HALFP:SECONDP;
      setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:5000},content:[{type:'text',text:JSON.stringify(out)}]})}),300)};window.HALFP=HALF_J;window.SECONDP=SECOND_J;`.replace('HALF_J',JSON.stringify(half)).replace('SECOND_J',JSON.stringify(second)));
  await p.evaluateOnNewDocument(script);
  const calls=()=>p.evaluate(()=>window.__calls.length);
  const log=[];
  await p.goto('https://www.realapp.com/FioUdiGame1'); { const t0=Date.now(); while((await calls())<2 && Date.now()-t0<60000) await new Promise(r=>setTimeout(r,500)); await new Promise(r=>setTimeout(r,2500)); }
  log.push('A halftime reading made: calls='+await calls()+' saved='+JSON.stringify(await p.evaluate(()=>Object.keys(__store).filter(k=>k.startsWith('pred:')))));
  const look=async(tag)=>{const txt=await p.evaluate(()=>document.getElementById('real-predictor').shadowRoot.textContent); const lines=[...txt.matchAll(/Live: [^%]*% now|Live: [^→]*→ (won|lost)/g)].map(m=>m[0]); log.push(tag+': '+lines.length+' live lines\n     '+lines.join('\n     ')); return txt;};
  Object.assign(game,{timeRemainingMinutes:8}); await new Promise(r=>setTimeout(r,4000)); await look('B minute 8, 0-0');
  Object.assign(game,{timeRemainingMinutes:15,homeTeamScore:1}); await new Promise(r=>setTimeout(r,4000)); await look('C minute 15, 0-1');
  await p.evaluate(()=>{const b=[...document.getElementById('real-predictor').shadowRoot.querySelectorAll('[data-tab]')].find(x=>x.dataset.tab==='props'); b&&b.click();}); await new Promise(r=>setTimeout(r,500)); await look('C2 props tab');
  await p.screenshot({path:__dirname+'/soc-props.png',clip:{x:960,y:60,width:440,height:900}});
  await p.evaluate(()=>{const b=[...document.getElementById('real-predictor').shadowRoot.querySelectorAll('[data-tab]')].find(x=>x.dataset.tab==='team'); b&&b.click();});
  Object.assign(game,{period:2,timeRemainingMinutes:50,periodName:'2nd'}); await new Promise(r=>setTimeout(r,4000)); await look('C3 minute 50 (2nd half), 0-1');
  log.push('   Claude calls so far: '+await calls()+' (2 = just the first reading — no update for the goal yet: under 10 minutes since the reading)');
  // 11 minutes after the reading, the goal has moved picks 20+ points → one fresh read
  await p.evaluate(()=>{const v=__store['pred:soccer:555:live'];v.at=Date.now()-11*60000;GM_setValue('pred:soccer:555:live',v);});
  await p.reload(); { const t0=Date.now(); while((await calls())<4 && Date.now()-t0<40000) await new Promise(r=>setTimeout(r,500)); await new Promise(r=>setTimeout(r,2500)); }
  log.push('F after 11 min with the goal: Claude calls '+await calls()+' · saved update '+JSON.stringify(await p.evaluate(()=>{const ks=[':live',':half',':live2'].filter(k=>__store['pred:soccer:555'+k]);const v=ks.map(k=>__store['pred:soccer:555'+k]).sort((a,b)=>a.at-b.at).pop();return v&&{slots:ks,kind:v.kind,trigger:v.trigger,from:v.from,autoUpdates:v.autoUpdates};})));
  Object.assign(game,{timeRemainingMinutes:19,awayTeamScore:1}); await new Promise(r=>setTimeout(r,6000));
  log.push('G another goal 4 minutes later: Claude calls '+await calls()+' (no new read: under 10 minutes since the last one)');
  // wait for the halftime second look that's under way to finish (the reading on screen stays up meanwhile, 🔧 button included)
  { const t0=Date.now(); while(Date.now()-t0<40000 && ((await calls())<6 || await p.evaluate(()=>{const r=document.getElementById('real-predictor').shadowRoot; return !!r.querySelector('.working') || !r.querySelector('[data-act="diag"]');}))) await new Promise(r=>setTimeout(r,500)); await new Promise(r=>setTimeout(r,2500)); }
  const dg=await p.evaluate(()=>__store.diag);
  await p.evaluate(()=>{window.GM_setClipboard=()=>{}; try{Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.resolve()}});}catch(e){} const r=document.getElementById('real-predictor').shadowRoot; r.querySelector('[data-act="diag"]').click(); });
  await new Promise(r=>setTimeout(r,300)); const before=await p.evaluate(()=>document.getElementById('real-predictor').shadowRoot.querySelector('[data-act="diagCopy"]').textContent);
  await p.evaluate(()=>document.getElementById('real-predictor').shadowRoot.querySelector('[data-act="diagCopy"]').click()); await new Promise(r=>setTimeout(r,4800));
  const after=await p.evaluate(()=>({btn:document.getElementById('real-predictor').shadowRoot.querySelector('[data-act="diagCopy"]').textContent, sent:document.getElementById('real-predictor').shadowRoot.querySelectorAll('.wrow.sent').length, wrench:[...document.getElementById('real-predictor').shadowRoot.querySelectorAll('[data-act="diag"]')].map(x=>x.textContent).join('|')}));
  log.push('H copy marking: button before "'+before+'" → after '+JSON.stringify(after));
  await p.screenshot({path:__dirname+'/diag-sent.png',clip:{x:960,y:60,width:440,height:600}});
  log.push('D problem log: '+(Object.values(dg?.items||{}).map(it=>`[${it.kind}] x${it.n} — ${it.detail}`).join('\n   ')||'(empty)'));
  log.push('E shown confidences: '+JSON.stringify(await p.evaluate(()=>{const v=__store['pred:soccer:555:live'];return v&&v.pred.team_picks.concat(v.pred.player_props).map(t=>Math.round(t.confidence));})));
  log.push('errors '+JSON.stringify(errs)+' · Real methods '+JSON.stringify([...methods]));
  console.log(log.join('\n')); await b.close();
})();
