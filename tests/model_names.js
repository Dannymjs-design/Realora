const puppeteer=require('puppeteer');
const fs=require('fs');
const script=fs.readFileSync(require('path').join(__dirname,'..','real-predictor.user.js'),'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;').replace("attachShadow({ mode: 'closed' })","attachShadow({ mode: 'open' })");
const pred={summary:"Chicago's 8-2 run against the spread and Indiana's Haliburton-less backcourt point to a Bulls win, but Indiana's pace keeps it close.",
 winner:{team:"CHI",win_probability:61,projected_score:"IND 113 - CHI 118"},projected_points:{away:113,home:118},
 team_picks:[{market:"Spread",pick:"CHI -2.5",confidence:57,reason:"CHI 8-2 ATS last 10; IND 3-7 straight up last 10 and missing Haliburton."},{market:"Total",pick:"Under 234.5",confidence:58,reason:"Line already fell from 236.5; IND scored 87 last game; 84% of polls on Over."},{market:"Moneyline",pick:"CHI -142",confidence:61,reason:"Fair price near -157."}],
 player_props:[{player:"Josh Giddey",market:"Assists",line:"8.5",pick:"over",projection:9.6,confidence:62,reason:"9.2 apg (#4), 11+ in 3 of last 5."},{player:"Pascal Siakam",market:"Points",line:"23.5",pick:"under",projection:21.8,confidence:56,reason:"22.3 ppg; 11 pts last game in 24 min."},{player:"Andrew Nembhard",market:"Points",line:"15.5",pick:"over",projection:16.9,confidence:55,reason:"More usage with Haliburton out."}],
 player_projections:[{player:"Pascal Siakam",team:"IND",stats:{MIN:34,PTS:21.8,REB:6.4,AST:3.7,STL:1.1,BLK:0.6,"+/-":1.5,FG:{v:8.3,a:16.2},"3FG":{v:1.6,a:4.4},FTS:{v:3.6,a:4.5},TO:2.2,PF:2.4,OREB:1.3,DREB:5.1}},{player:"Coby White",team:"CHI",stats:{MIN:33,PTS:19.6,REB:4.1,AST:4.8,STL:0.9,BLK:0.3,"+/-":2.5,FG:{v:6.9,a:15.8},"3FG":{v:3.1,a:8.2},FTS:{v:2.7,a:3.1},TO:2.0,PF:2.2,OREB:0.5,DREB:3.6}}],
 poll_picks:[{poll:"Total points 234.5",pick:"Under",confidence:58,crowd:"84% Over"},{poll:"Cover the spread",pick:"CHI",confidence:57,crowd:"63% IND"},{poll:"Player to get 4+ assists",pick:"Andrew Nembhard",confidence:72}],
 key_factors:["Haliburton (IND) out — hamstring","CHI 8-2 ATS last 10","Total moved 236.5 → 234.5"],risks:["T.J. McConnell questionable","CHI is 2-6 at home"]};
const games={24176:{id:24176,sport:'nba',season:2026,status:'scheduled',awayTeamId:13,homeTeamId:11,dateTime:'2026-11-29T01:00:00.000Z',pointSpread:'-3.5',overUnder:'234.5',isClosed:false,gameEndDateTime:null,seasonType:'regularseason'},
             19214:{id:19214,sport:'nfl',status:'final',awayTeamId:1,homeTeamId:2,dateTime:'2026-11-20T01:00:00.000Z',isClosed:true,gameEndDateTime:'2026-11-20T04:00:00Z'}};
const page=(code,title,gid,sport)=>`<!doctype html><html><head><title>${title}</title></head><body style="background:#000;color:#ddd;font-family:sans-serif">
<h1>${title}</h1><script>
  const appFetch=window.fetch; // like Real's app: grabs fetch at start (after the userscript wraps it)
  if(sessionStorage.getItem('nofeed')!=='1') setTimeout(()=>appFetch('https://web.realapp.com/games/${gid}/sport/${sport}/feed?x=1',{headers:{'Content-Type':'application/json','real-request-token':'tok-'+Date.now(),'real-auth-info':'auth'}}),300);
</script></body></html>`;
(async()=>{
  const b=await puppeteer.launch({args:['--no-sandbox']});
  const p=await b.newPage(); await p.setViewport({width:1400,height:950});
  const log=[]; const errs=[]; let claudeCalls=0, realCalls=[];
  p.on('pageerror',e=>errs.push(String(e)));
  await p.setRequestInterception(true);
  p.on('request',r=>{
    const u=r.url();
    if(u.startsWith('https://www.realapp.com/')){const code=u.split('/').pop();
      if(code==='nDpTwHRFEgJ') return r.respond({contentType:'text/html',body:page(code,'Pacers vs Bulls Predictions, Odds &amp; Preview - Nov 28, 2026 | Real Sports App',24176,'nba')});
      if(code==='EndedGame01') return r.respond({contentType:'text/html',body:page(code,'Seahawks vs Rams Score &amp; Recap | Real Sports App',19214,'nfl')});
      if(code==='ReportPost1') return r.respond({contentType:'text/html',body:'<html><head><title>Report | Real Sports App</title></head><body>post</body></html>'});
      if(code==='PlayerPage1') return r.respond({contentType:'text/html',body:page(code,'Pascal Siakam Stats | Real Sports App',24176,'nba')});
      return r.respond({contentType:'text/html',body:'<html><head><title>NBA | Real</title></head><body>home</body></html>'});}
    if(u.startsWith('https://web.realapp.com/')){
      const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
      if(r.method()==='OPTIONS') return r.respond({status:204,headers:cors,body:''});
      const path=u.replace('https://web.realapp.com','');realCalls.push(r.method()+' '+path.split('?')[0]);
      const m=path.match(/\/games\/(\d+)\/sport\/\w+\/light/); 
      let body={};
      if(m) body={game:games[m[1]]};
      else if(/\/players$/.test(path.split('?')[0])) body={players:[{id:1,teamId:13,firstName:'Pascal',lastName:'Siakam',position:'PF',injuryStatus:'Active',seasonAverages:{minutes:32},team:{id:13,key:'IND',name:'Pacers'}},{id:2,teamId:11,firstName:'Josh',lastName:'Giddey',position:'SG',injuryStatus:'Active',seasonAverages:{minutes:29},team:{id:11,key:'CHI',name:'Bulls'}}]};
      else if(/\/posts$/.test(path)) body={posts:[{id:9,header:'Spread',commentCount:3,content:{nodes:[{type:'Paragraph',children:[{text:'Pick the team to cover the spread'}]},{type:'Poll',pollId:77}]},additionalInfo:{pollId:77}}]};
      else if(/\/polls\/77$/.test(path)) body={poll:{id:77,options:[{label:'IND',count:63},{label:'CHI',count:37}]}};
      else if(/\/teams\/(13|11)\/sport\/nba\/schedule/.test(path)){ const tid=+path.match(/teams\/(\d+)/)[1]; const cur=/season=2026/.test(path);
        const items=cur?Array.from({length:12},(_,k)=>{const us=tid===13?104+(k%5)*3:112+(k%4)*2, them=tid===13?116-(k%3)*2:108+(k%3); const w=us>them; return {type:'game',gameId:tid*1000+k,status:'final',outcome:w?'W':'L',scoreLabel:w?`${us}-${them}`:`${us}-${them}`,opponent:{id:500+k},venueLabel:k%2?'@':'vs',dateLabel:`Nov ${k+1}`};}):[];
        body={schedule:{sections:[{title:'November',items}]}}; }
      else if(/\/stats$/.test(path.split('?')[0])) body={gameBoxScore:{periods:[],teamBoxScores:[]},playerBoxScores:[{teamId:13,player:{firstName:'Pascal',lastName:'Siakam'},statValues:['min','pts','reb','ast','stl','blk','+/-','fg%','fg','3fg','fts','to','pf','oreb','dreb','ts%'].map(l=>({label:l,value:l==='fg'?'8/15':3}))}]};
      else if(/comments\/type/.test(path)) body={comments:[{plainText:'Bulls easy cover tonight'}]};
      else if(/\/odds\/markets$/.test(path.split('?')[0])) body={markets:[{id:1,oddsGroupId:5,displayName:'Spread',marketType:'MATCH_HANDICAP_(2-WAY)',category:'game',outcomes:[{label:'IND',line:3.5,formattedLine:'+3.5',odds:-117,openingOdds:-121},{label:'CHI',line:-3.5,formattedLine:'-3.5',odds:-103}]},{id:2,oddsGroupId:6,displayName:'Alt Points',marketType:'TO_SCORE_25+_POINTS',category:'player',outcomes:[{label:'Pascal Siakam 25+ Points',odds:+143}]}],groups:[{id:5,title:'Spread'},{id:6,title:'Pascal Siakam Points',playerId:1}]};
      return r.respond({contentType:'application/json',headers:cors,body:JSON.stringify(body)});
    }
    return r.continue();
  });
  // Tampermonkey stand-ins
  await p.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('gm')||'{}');
    window.GM_getValue=(k)=>window.__store[k]; window.GM_setValue=(k,v)=>{window.__store[k]=v;sessionStorage.setItem('gm',JSON.stringify(window.__store))};
    window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store); window.__claude=0; window.__refuseSchema=sessionStorage.getItem('refuse')==='1';
    window.GM_xmlhttpRequest=(o)=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here */ window.__claude++; const body=((b)=>{if(b&&Array.isArray(b.system))b.system=b.system.map(x=>x.text).join('');const m=b&&b.messages&&b.messages[0];if(m&&Array.isArray(m.content))m.content=m.content.map(x=>x.text).join('');return b;})(JSON.parse(o.data)); window.__reqs=(window.__reqs||[]); {const B=JSON.parse(sessionStorage.getItem('bodies')||'[]'); B.push({system:String(body.system).slice(0,40),user:body.messages[0].content}); sessionStorage.setItem('bodies',JSON.stringify(B));} window.__reqs.push({hasSchema:!!(body.output_config&&body.output_config.format),hasToolChoice:!!body.tool_choice,model:body.model,hasKey:!!o.headers['x-api-key']});
      const reply=(status,obj)=>setTimeout(()=>o.onload({status,responseText:JSON.stringify(obj)}),400);
      if(body.tool_choice) return reply(400,{type:'error',error:{type:'invalid_request_error',message:'tool_choice: type "tool" and "any" are not supported for this model.'}});
      if(body.output_config && window.__refuseSchema) return reply(400,{type:'error',error:{type:'invalid_request_error',message:'output_config.format: json_schema is not supported for this model.'}});
      const p=${JSON.stringify(pred)};
      p.player_projections=p.player_projections.map(x=>({...x,stats:Object.entries(x.stats).map(([stat,value])=>typeof value==='object'?{stat,value:value.v,att:value.a}:{stat,value,low:value*0.6,high:value*1.4})}));
      const text=body.output_config? JSON.stringify(p) : 'Here you go: '+JSON.stringify(p);
      reply(200,{stop_reason:'end_turn',usage:{input_tokens:14000,output_tokens:5200},content:[{type:'text',text}]});};`);
  await p.evaluateOnNewDocument(script);
  const shot=async(name)=>p.screenshot({path:`${__dirname}/n-${name}.png`});
  const panelText=()=>p.evaluate(()=>{const h=document.getElementById('real-predictor');return h?'(panel mounted)':'(no panel)'});
  // 1) game page, no API key yet
  await p.goto('https://www.realapp.com/nDpTwHRFEgJ'); await new Promise(r=>setTimeout(r,2500));
  log.push('1 no key: '+await panelText()+' claudeCalls='+await p.evaluate(()=>__claude)); await shot('1-nokey');
  // enter key via settings UI (shadow root is closed -> drive with keyboard/mouse)
  await p.evaluate(()=>{ GM_setValue('settings',{apiKey:'sk-ant-test',model:'claude-sonnet-5-5',auto:true,dailyBudget:3,open:true}); });
  await p.reload(); { const t0=Date.now(); while(!(await p.evaluate(()=>Object.keys(__store).some(k=>k.startsWith('pred:')))) && Date.now()-t0<60000) await new Promise(r=>setTimeout(r,500)); }
  log.push('2 with key: claudeCalls='+await p.evaluate(()=>__claude)+' lastReq='+JSON.stringify(await p.evaluate(()=>window.__lastReq)));
  await shot('2-team');
  const st=await p.evaluate(()=>{const k=Object.keys(__store).find(k=>k.startsWith('pred:'));const v=__store[k];return {pp:v.pred.projected_points,cp:v.pred.claude_points,mp:v.pred.model_points,ps:v.pred.winner.projected_score};});
  log.push('M saved: '+JSON.stringify(st));
  const B=await p.evaluate(()=>JSON.parse(sessionStorage.getItem('bodies')||'[]'));
  const rd=B.find(x=>/SCORING MODEL/.test(x.user)), pk=B.find(x=>/blend the reading/.test(x.user));
  log.push('M reading has SCORING MODEL: '+!!rd+' · picks told about the blend: '+!!pk);
  if(rd){const i=rd.user.indexOf("# REAL'S STAT LINES"); log.push('N reading has Real stat lines: '+(i>=0)+' → '+(i>=0?rd.user.slice(i,i+400).split('\n').slice(0,3).join(' // '):''));}
  await p.evaluate(()=>{const b=[...document.getElementById('real-predictor').shadowRoot.querySelectorAll('[data-tab]')].find(x=>x.dataset.tab==='players'); b&&b.click();}); await new Promise(r=>setTimeout(r,400));
  log.push('N projections tab columns: '+await p.evaluate(()=>[...document.getElementById('real-predictor').shadowRoot.querySelectorAll('thead th')].map(x=>x.textContent).join(' '))); log.push('N Siakam row: '+await p.evaluate(()=>[...document.getElementById('real-predictor').shadowRoot.querySelectorAll('tbody tr')].map(r=>[...r.children].map(c=>c.textContent).join(' ')).find(t=>/Siakam/.test(t))));
  await p.screenshot({path:__dirname+'/n-proj.png',clip:{x:960,y:60,width:440,height:520}});
  await p.screenshot({path:__dirname+'/m-team.png',clip:{x:960,y:60,width:440,height:520}});
  log.push('errors: '+JSON.stringify(errs)+' · Real non-GET: '+realCalls.filter(x=>!/^GET /.test(x)).length);
  console.log(log.join('\n')); await b.close();
})();
