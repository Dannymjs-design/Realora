// 1.80.0, its third look (browser): a game whose page the owner has left is never read, and paid for, by itself — on a real page, by the
// script's own path check (showPinned, activate). The panel waits for money held by half-price readings, then for another tab's reading;
// the page is left for Real's feed, what it waited for goes: nothing is asked of Real or Claude for that game; back on its page it is
// read, once. A game whose page is stayed on is read by itself. The other tab is planted in storage; everything here is made up.
//   node tests/v1800.js      (RP_FILE=<another copy of the script>)
const puppeteer=require('puppeteer');
const fs=require('fs');
const FILE=process.env.RP_FILE||require('path').join(__dirname,'..','real-predictor.user.js');
const script=fs.readFileSync(FILE,'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;').replace('}, 36000);','}, 2500);').replace('Date.now() - lastLiveCheck < 69000','Date.now() - lastLiveCheck < 2000').replace("attachShadow({ mode: 'closed' })","attachShadow({ mode: 'open' })");
const TEAMS={1:{id:1,key:'AWA',name:'Alpha'},2:{id:2,key:'AHO',name:'Apex'},3:{id:3,key:'BWA',name:'Bravo'},4:{id:4,key:'BHO',name:'Bolt'},5:{id:5,key:'CWA',name:'Charlie'},6:{id:6,key:'CHO',name:'Comet'},7:{id:7,key:'DWA',name:'Delta'},8:{id:8,key:'DHO',name:'Dune'}};
const mk=(id,a,h)=>({id,sport:'soccer',season:2026,status:'scheduled',awayTeamId:a,homeTeamId:h,awayTeam:TEAMS[a],homeTeam:TEAMS[h],dateTime:new Date(Date.now()+3600e3).toISOString(),period:null,timeRemainingMinutes:null,awayTeamScore:0,homeTeamScore:0});
const games={601:mk(601,1,2),602:mk(602,3,4),603:mk(603,5,6),604:mk(604,7,8)};
const CODES={GameAaaaaa1:601,GameBbbbbb2:602,GameCcccccc3:603,GameDddddd4:604};
const page=`<!doctype html><html><head><title>Games | Real Sports App</title></head><body style="background:#000;color:#ddd"><h1>Real</h1><script>
const appFetch=window.fetch, CODES=${JSON.stringify(CODES)}; const tok=()=>({headers:{'real-request-token':'t'+Date.now()}});
const feed=id=>appFetch('https://web.realapp.com/games/'+id+'/sport/soccer/feed?version=2',tok());
window.go=(code,withFeed)=>{history.pushState({},'','/'+code); if(withFeed) setTimeout(()=>feed(CODES[code]),150);};
window.prefetch=id=>feed(id);
setTimeout(()=>feed(CODES[location.pathname.slice(1)]),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',tok()),2000);
</script></body></html>`;
const asks=[], methods=new Set(); // every read of a game, as Real gets it
(async()=>{
  const b=await puppeteer.launch({args:['--no-sandbox']});
  const p=await b.newPage(); await p.setViewport({width:1400,height:1100});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request',r=>{const u=r.url();
    if(u.startsWith('https://www.realapp.com/')) return r.respond({contentType:'text/html',body:page});
    if(u.startsWith('https://web.realapp.com/')){const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
      if(r.method()==='OPTIONS') return r.respond({status:204,headers:cors,body:''}); methods.add(r.method()); { const q=/\/games\/(\d+)\/sport\/soccer\/(light|stats|players)/.exec(u); if(q) asks.push(+q[1]); }
      const path=u.split('?')[0]; let body={}; const m=/\/games\/(\d+)\/sport\/soccer\/(light|stats|players)$/.exec(path);
      if(m&&m[2]==='light') body={game:games[m[1]]};
      else if(m&&m[2]==='players') { const g=games[m[1]]; body={players:[{id:+m[1]*10,teamId:g.awayTeamId,firstName:'P',lastName:'Away'+m[1],position:'F',team:TEAMS[g.awayTeamId]},{id:+m[1]*10+1,teamId:g.homeTeamId,firstName:'P',lastName:'Home'+m[1],position:'F',team:TEAMS[g.homeTeamId]}]}; }
      return r.respond({contentType:'application/json',headers:cors,body:JSON.stringify(body)});}
    return r.continue();});
  await p.evaluateOnNewDocument(`window.__store={"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":true,"dailyBudget":30,"open":true,"pinned":true,"together":false,"learnAuto":false,"minConf":60,"liveBoard":false}};
    window.GM_getValue=k=>window.__store[k]; window.GM_setValue=(k,v)=>{window.__store[k]=v}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.__calls=0;
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ window.__calls++; const u=((b)=>{if(b&&Array.isArray(b.system))b.system=b.system.map(x=>x.text).join('');const m=b&&b.messages&&b.messages[0];if(m&&Array.isArray(m.content))m.content=m.content.map(x=>x.text).join('');return b;})(JSON.parse(o.data)).messages[0].content; const who=(u.match(/\\b(AWA|BWA|CWA) @ \\w+/)||['??'])[0];
      const pred={summary:'Reading for '+who,winner:{team:who.slice(0,3),win_probability:60,projected_score:who},projected_points:{away:1.4,home:1.1},team_picks:[{market:'Total Goals',pick:'Under 3.5',confidence:75,reason:'r'}],player_props:[],player_projections:[{player:'P '+who,team:who.slice(0,3),stats:[{stat:'goals',value:0.4}]}],key_factors:['k'],risks:['r'],poll_picks:[]};
      setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:1000,output_tokens:500},content:[{type:'text',text:JSON.stringify(pred)}]})}),200)};`);
  await p.evaluateOnNewDocument(script);
  const shows=async()=>p.evaluate(()=>{const h=document.getElementById('real-predictor'); if(!h) return '(no panel)'; const w=h.shadowRoot.querySelector('.wrap'); const t=w?[...w.querySelectorAll('.head,.body')].map(x=>x.classList.contains('body')?[...x.children].filter(c=>!c.classList.contains('ftop')).map(c=>c.innerText).join('\n'):x.innerText).join('\n'):''; /* (1.34: the buttons moved to the top of the body are left out) */ /* (1.30: the find box between them is left out) */ if(/Reading |Claude is|Checking the game|Getting ready|Picking against|asking again|Updating|Waiting for Real/.test(t.slice(0,80))) return '(still reading)'; const m=t.match(/▾\s*(\w+ @ \w+)/); return m?m[1]:'(panel: '+t.replace(/\s+/g,' ').slice(0,90)+')';});
  let n=0, wrong=0; const check=(t,ok,x)=>{n++; if(!ok) wrong++; console.log(`${ok?'ok   ':'WRONG'} ${t}${x===undefined?'':' → '+JSON.stringify(x)}`);};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)), calls=()=>p.evaluate(()=>window.__calls), store=(f,...a)=>p.evaluate(f,...a), text=()=>p.evaluate(()=>{const h=document.getElementById('real-predictor'); const w=h&&h.shadowRoot.querySelector('.wrap'); return w?w.innerText.replace(/\s+/g,' '):'';});
  const until=async(f,ms=20000)=>{const t0=Date.now(); while(Date.now()-t0<ms){ if(await f()) return true; await sleep(300);} return false;};
  const saved=id=>p.evaluate(k=>!!window.__store[k],`pred:soccer:${id}`), feed=()=>p.evaluate(()=>history.pushState({},'','/soccer'));
  const other=(id,on)=>store((k,on)=>{const m={...(window.__store.fgReading||{})}; if(on) m[k]={by:'another-tab',at:Date.now(),my:1}; else delete m[k]; window.__store.fgReading=m;},`soccer:${id}`,on);
  // $26 of $30 spent, $5 held by the half-price reading of another game, sent by another tab
  await p.evaluateOnNewDocument(`{const d=new Date().toLocaleDateString('en-CA'),t=Date.now(); window.__store.spend={[d]:26}; window.__store['hpl:soccer:699']={v:1,key:'soccer:699',sport:'soccer',id:699,label:'XWA @ XHO',start:t+6e6,st:'out',b:'msgbatch_x',cid:'soccer_699',kp:'x',m:'claude-sonnet-5-5',at:t,est:5,typ:1,by:'another-tab',hb:t,nx:0,day:d};}`);
  await p.goto('https://www.realapp.com/GameAaaaaa1');
  const h=await until(async()=>/held for half-price readings/.test(await text())); check('a game opened with the budget shut by what is held: said, not read', h&&await calls()===0,(await text()).slice(0,120));
  await feed(); await sleep(1500); const a0=asks.filter(x=>x===601).length; await store(()=>{delete window.__store['hpl:soccer:699'];}); await sleep(12000);
  check('its page left for the feed, then the money free: the game is not read, nor gathered', await calls()===0&&!(await saved(601))&&asks.filter(x=>x===601).length===a0,{calls:await calls(),asked:asks.filter(x=>x===601).length-a0});
  await p.evaluate(()=>go('GameAaaaaa1',false)); check('…back on its page: read', await until(()=>saved(601))&&await calls()===2,await calls());
  await other(604,true); await p.evaluate(()=>go('GameDddddd4',true)); check('a game another tab reads: said', await until(async()=>/being read in another tab/.test(await text())),(await text()).slice(0,120)); const c1=await calls();
  await feed(); await sleep(1500); const a1=asks.filter(x=>x===604).length; await other(604,false); await sleep(12000);
  check('its page left, then that reading cancelled: not read, nor gathered', await calls()===c1&&!(await saved(604))&&asks.filter(x=>x===604).length===a1,{calls:await calls()-c1,asked:asks.filter(x=>x===604).length-a1});
  await p.evaluate(()=>go('GameDddddd4',false)); check('…back on its page: read', await until(()=>saved(604))&&await calls()===c1+2,await calls()-c1);
  await other(603,true); await p.evaluate(()=>go('GameCcccccc3',true)); await until(async()=>/being read in another tab/.test(await text())); const c2=await calls(); await other(603,false);
  check('its page stayed on: read by itself once the other tab stops', await until(()=>saved(603))&&await calls()===c2+2,await calls()-c2);
  check('Real asked with GET only',[...methods].join()==='GET',[...methods]);
  console.log(`${n} checks, ${wrong} wrong`); console.log('errors '+JSON.stringify(errs)); await b.close(); if(wrong||errs.length) process.exitCode=1;
})();
