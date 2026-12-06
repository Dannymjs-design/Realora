const puppeteer=require('puppeteer');
const fs=require('fs');
const script=fs.readFileSync(require('path').join(__dirname,'..','real-predictor.user.js'),'utf8').replace("attachShadow({ mode: 'closed' })","attachShadow({ mode: 'open' })"); // open, so the test can press the panel's own buttons wherever the layout puts them
const pred={summary:"Chicago's 8-2 run against the spread and Indiana's Haliburton-less backcourt point to a Bulls win, but Indiana's pace keeps it close.",
 winner:{team:"CHI",win_probability:61,projected_score:"IND 113 - CHI 118"},
 team_picks:[{market:"Spread",pick:"CHI -2.5",confidence:57,reason:"CHI 8-2 ATS last 10; IND 3-7 straight up last 10 and missing Haliburton."},{market:"Total",pick:"Under 234.5",confidence:58,reason:"Line already fell from 236.5; IND scored 87 last game; 84% of polls on Over."},{market:"Moneyline",pick:"CHI -142",confidence:61,reason:"Fair price near -157."}],
 player_props:[{player:"Josh Giddey",market:"Assists",line:"8.5",pick:"over",projection:9.6,confidence:62,reason:"9.2 apg (#4), 11+ in 3 of last 5."},{player:"Pascal Siakam",market:"Points",line:"23.5",pick:"under",projection:21.8,confidence:56,reason:"22.3 ppg; 11 pts last game in 24 min."},{player:"Andrew Nembhard",market:"Points",line:"15.5",pick:"over",projection:16.9,confidence:55,reason:"More usage with Haliburton out."}],
 player_projections:[{player:"Pascal Siakam",team:"IND",stats:{min:32,pts:21.8,reb:6.4,ast:3.7,"3pm":1.6}},{player:"Andrew Nembhard",team:"IND",stats:{min:33,pts:16.9,reb:3.5,ast:6.8,"3pm":1.9}},{player:"Josh Giddey",team:"CHI",stats:{min:31,pts:11.5,reb:7.1,ast:9.6,"3pm":0.9}},{player:"Matas Buzelis",team:"CHI",stats:{min:30,pts:17.8,reb:6.2,ast:2.1,"3pm":2.2}}],
 poll_picks:[{poll:"Total points 234.5",pick:"Under",confidence:58,crowd:"84% Over"},{poll:"Cover the spread",pick:"CHI",confidence:57,crowd:"63% IND"},{poll:"Player to get 4+ assists",pick:"Andrew Nembhard",confidence:72}],
 key_factors:["Haliburton (IND) out — hamstring","CHI 8-2 ATS last 10","Total moved 236.5 → 234.5"],risks:["T.J. McConnell questionable","CHI is 2-6 at home"]};
const games={24176:{id:24176,sport:'nba',status:'scheduled',awayTeamId:13,homeTeamId:11,dateTime:'2026-11-29T01:00:00.000Z',pointSpread:'-3.5',overUnder:'234.5',isClosed:false,gameEndDateTime:null,seasonType:'regularseason'},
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
      p.player_projections=p.player_projections.map(x=>({...x,stats:Object.entries(x.stats).map(([stat,value])=>({stat,value}))}));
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
  const press=sel=>p.evaluate(q=>{const el=document.getElementById('real-predictor')?.shadowRoot.querySelector(q); if(el) el.click(); return !!el;},sel);
  for (const name of ['props','players','polls']) { await press(`[data-tab="${name}"]`); await new Promise(r=>setTimeout(r,300)); await p.screenshot({path:`${__dirname}/n-tab-${name}.png`,clip:{x:960,y:60,width:440,height:520}}); }
  log.push('2b requests: '+JSON.stringify(await p.evaluate(()=>window.__reqs)));
  await press('[data-tab="players"]'); await new Promise(r=>setTimeout(r,300)); await p.screenshot({path:__dirname+'/tab-players2.png',clip:{x:960,y:60,width:440,height:420}});
  // 2c) a model that refuses the schema: falls back to plain JSON
  await p.evaluate(()=>{window.__refuseSchema=true; window.__reqs=[]; Object.keys(__store).filter(k=>k.startsWith('pred:')).forEach(k=>delete __store[k]); sessionStorage.setItem('gm',JSON.stringify(__store));});
  await p.evaluate(()=>sessionStorage.setItem('refuse','1'));
  await p.reload(); await p.evaluate(()=>{window.__refuseSchema=true}); { const t0=Date.now(); while(!(await p.evaluate(()=>Object.keys(__store).some(k=>k.startsWith('pred:')))) && Date.now()-t0<60000) await new Promise(r=>setTimeout(r,500)); }
  log.push('2c fallback: requests='+JSON.stringify(await p.evaluate(()=>window.__reqs))+' saved='+await p.evaluate(()=>Object.keys(__store).filter(k=>k.startsWith('pred:')).length));
  // 3) reopen: should use saved prediction (no new call)
  await p.reload(); await new Promise(r=>setTimeout(r,3000));
  log.push('3 reopen: claudeCalls='+await p.evaluate(()=>__claude)+' saved='+await p.evaluate(()=>Object.keys(__store).filter(k=>k.startsWith('pred:')).join(',')));
  // 3b) pinned: go to Real's home page and a post page — the panel should stay, showing the last game
  await p.goto('https://www.realapp.com/nba'); await new Promise(r=>setTimeout(r,1500));
  log.push('3b pinned on home: '+await panelText()+' claudeCalls='+await p.evaluate(()=>__claude)); await shot('3b-pinned-home');
  await p.goto('https://www.realapp.com/ReportPost1'); await new Promise(r=>setTimeout(r,1500));
  log.push('3c pinned on post page: '+await panelText());
  // 3d) unpin (click the pin) -> panel goes away off the game page
  await press('[data-act="pin"]'); await new Promise(r=>setTimeout(r,800));
  log.push('3d after unpin: '+await panelText()+' pinnedSetting='+await p.evaluate(()=>GM_getValue('settings').pinned));
  await p.goto('https://www.realapp.com/nba'); await new Promise(r=>setTimeout(r,1200));
  log.push('3e unpinned on home: '+await panelText());
  await p.evaluate(()=>{const st=GM_getValue('settings');st.pinned=true;GM_setValue('settings',st);});
  // 3f) cached revisit: game page loads without asking for its feed -> still recognised from memory
  await p.evaluate(()=>sessionStorage.setItem('nofeed','1'));
  await p.goto('https://www.realapp.com/nDpTwHRFEgJ'); await new Promise(r=>setTimeout(r,2500));
  log.push('3f cached revisit: '+await panelText()+' claudeCalls='+await p.evaluate(()=>__claude));
  await p.evaluate(()=>sessionStorage.removeItem('nofeed'));
  // 4) ended game: no call
  await p.goto('https://www.realapp.com/EndedGame01'); await new Promise(r=>setTimeout(r,3000));
  log.push('4 ended: claudeCalls='+await p.evaluate(()=>__claude)+' '+await panelText()); await shot('4-ended');
  // 5) player page (short code but not a game title): no panel
  await p.goto('https://www.realapp.com/PlayerPage1'); await new Promise(r=>setTimeout(r,2500));
  log.push('5 player page: '+await panelText()+' claudeCalls='+await p.evaluate(()=>__claude));
  // 6) budget used up: no auto call
  await p.evaluate(()=>{const s={};s[new Date().toLocaleDateString('en-CA')]=5;GM_setValue('spend',s);Object.keys(__store).filter(k=>k.startsWith('pred:')).forEach(k=>delete __store[k]);sessionStorage.setItem('gm',JSON.stringify(__store))});
  await p.goto('https://www.realapp.com/nDpTwHRFEgJ'); await new Promise(r=>setTimeout(r,3000));
  const bodies=await p.evaluate(()=>JSON.parse(sessionStorage.getItem('bodies')||'[]'));
  const reading=bodies.filter(x=>/^You are a sharp/.test(x.system)), picks=bodies.filter(x=>/^You turn a finished/.test(x.system));
  const leak=reading.filter(x=>/-117|-103|-121|\+143|odds|MARKETS \(|LINE MOVEMENT|PREDICTION MARKET|spread -3\.5|total 234\.5|Listed line|ATS /i.test(x.user));
  log.push(`7 no-odds: reading calls=${reading.length} picks calls=${picks.length} reading leaks=${leak.length}${leak.length?' → '+leak[0].user.match(/.{0,60}(-117|-103|odds|MARKETS|spread -3\.5|total 234\.5|Listed line|ATS ).{0,40}/i)?.[0]:''} · picks have lines=${picks.some(x=>/\+3\.5/.test(x.user)&&/25\+ Points/.test(x.user))} · picks have prices=${picks.some(x=>/-117|-103|\+143/.test(x.user))}`);
  log.push('6 over budget: claudeCalls='+await p.evaluate(()=>__claude)); await shot('6-budget');
  const methods=[...new Set(realCalls.map(c=>c.split(' ')[0]))];
  console.log(log.join('\n')); console.log('errors:',errs); console.log('real methods:',methods,'calls:',realCalls.length);
  await b.close();
})();
