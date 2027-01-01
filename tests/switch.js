const puppeteer=require('puppeteer');
const fs=require('fs');
const FILE=process.argv[2]||require('path').join(__dirname,'..','real-predictor.user.js'), PINNED=process.argv[3]!=='unpinned';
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
(async()=>{
  const b=await puppeteer.launch({args:['--no-sandbox']});
  const p=await b.newPage(); await p.setViewport({width:1400,height:1100});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request',r=>{const u=r.url();
    if(u.startsWith('https://www.realapp.com/')) return r.respond({contentType:'text/html',body:page});
    if(u.startsWith('https://web.realapp.com/')){const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
      if(r.method()==='OPTIONS') return r.respond({status:204,headers:cors,body:''});
      const path=u.split('?')[0]; let body={}; const m=/\/games\/(\d+)\/sport\/soccer\/(light|stats|players)$/.exec(path);
      if(m&&m[2]==='light') body={game:games[m[1]]};
      else if(m&&m[2]==='players') { const g=games[m[1]]; body={players:[{id:+m[1]*10,teamId:g.awayTeamId,firstName:'P',lastName:'Away'+m[1],position:'F',team:TEAMS[g.awayTeamId]},{id:+m[1]*10+1,teamId:g.homeTeamId,firstName:'P',lastName:'Home'+m[1],position:'F',team:TEAMS[g.homeTeamId]}]}; }
      return r.respond({contentType:'application/json',headers:cors,body:JSON.stringify(body)});}
    return r.continue();});
  await p.evaluateOnNewDocument(`window.__store={"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":true,"dailyBudget":30,"open":true,"pinned":${PINNED},"minConf":60,"liveBoard":false}};
    window.GM_getValue=k=>window.__store[k]; window.GM_setValue=(k,v)=>{window.__store[k]=v}; window.GM_deleteValue=k=>{delete window.__store[k]};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.__calls=0;
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ window.__calls++; const u=((b)=>{if(b&&Array.isArray(b.system))b.system=b.system.map(x=>x.text).join('');const m=b&&b.messages&&b.messages[0];if(m&&Array.isArray(m.content))m.content=m.content.map(x=>x.text).join('');return b;})(JSON.parse(o.data)).messages[0].content; const who=(u.match(/\\b(AWA|BWA|CWA) @ \\w+/)||['??'])[0];
      const pred={summary:'Reading for '+who,winner:{team:who.slice(0,3),win_probability:60,projected_score:who},projected_points:{away:1.4,home:1.1},team_picks:[{market:'Total Goals',pick:'Under 3.5',confidence:75,reason:'r'}],player_props:[],player_projections:[{player:'P '+who,team:who.slice(0,3),stats:[{stat:'goals',value:0.4}]}],key_factors:['k'],risks:['r'],poll_picks:[]};
      setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:1000,output_tokens:500},content:[{type:'text',text:JSON.stringify(pred)}]})}),200)};`);
  await p.evaluateOnNewDocument(script);
  const shows=async()=>p.evaluate(()=>{const h=document.getElementById('real-predictor'); if(!h) return '(no panel)'; const w=h.shadowRoot.querySelector('.wrap'); const t=w?[...w.querySelectorAll('.head,.body')].map(x=>x.classList.contains('body')?[...x.children].filter(c=>!c.classList.contains('ftop')).map(c=>c.innerText).join('\n'):x.innerText).join('\n'):''; /* (1.34: the buttons moved to the top of the body are left out) */ /* (1.30: the find box between them is left out) */ if(/Reading |Claude is|Checking the game|Getting ready|Picking against|asking again|Updating|Waiting for Real/.test(t.slice(0,80))) return '(still reading)'; const G=s=>{const m=String(w&&w.querySelector(s)?.innerText||'').match(/\b([A-Z]{3} @ [A-Z]{3})\b/); return m?m[1]:'';}, a=G('.head'), b2=G('.body'); return a&&(!b2||b2===a)?a:'(panel: '+t.replace(/\s+/g,' ').slice(0,90)+')';}); /* (1.83.8: the game in the head's own row — it stood after the games bar's ▾ —, and the page under it of the same game) */
  const settle=async(ms=9000)=>{await new Promise(r=>setTimeout(r,ms)); const t0=Date.now(); while((await shows())==='(still reading)' && Date.now()-t0<40000) await new Promise(r=>setTimeout(r,1000));};
  const log=[]; const step=async(tag,want)=>{const s=await shows(); log.push(`${s===want?'ok   ':'WRONG'} ${tag.padEnd(52)} panel shows ${s} (want ${want}) · Claude calls ${await p.evaluate(()=>__calls)}`);};
  await p.goto('https://www.realapp.com/GameAaaaaa1'); await settle(12000); await step('1 open game A','AWA @ AHO');
  await p.evaluate(()=>go('GameBbbbbb2',true)); await settle(); await step('2 switch to game B (app loads its feed)','BWA @ BHO');
  await p.evaluate(()=>go('GameAaaaaa1',true)); await settle(); await step('3 back to A','AWA @ AHO');
  await p.evaluate(()=>go('GameBbbbbb2',false)); await settle(); await step('4 to B again, from the app\'s cache (no feed request)','BWA @ BHO');
  await p.evaluate(()=>prefetch(601)); await settle(4000); await step('5 on B while the app also loads A\'s feed','BWA @ BHO');
  await p.evaluate(()=>go('GameCcccccc3',true)); await settle(); await step('6 switch to new game C','CWA @ CHO');
  await p.evaluate(()=>{go('GameAaaaaa1',false); setTimeout(()=>prefetch(603),100);}); await settle(); await step('7 to A from cache, C\'s feed loads just after','AWA @ AHO');
  await p.evaluate(()=>{go('GameDddddd4',false); setTimeout(()=>prefetch(601),50); setTimeout(()=>prefetch(604),4500);}); await settle(14000); await step('8 new game D loads slowly, A refreshes at once','DWA @ DHO');
  await p.evaluate(()=>history.pushState({},'','/soccer')); await new Promise(r=>setTimeout(r,3000)); await step('9 off to the soccer home page',PINNED?'DWA @ DHO':'(no panel)');
  log.push(`pinned=${PINNED} · errors ${JSON.stringify(errs)}`);
  console.log(log.join('\n')); await b.close();
})();
