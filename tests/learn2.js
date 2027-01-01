const puppeteer=require('puppeteer');
const fs=require('fs');
const script=fs.readFileSync(require('path').join(__dirname,'..','real-predictor.user.js'),'utf8').replace('saver: true }', 'saver: false, onStats: false }').replace('const GAME_VIEW = false;', 'const GAME_VIEW = true;').replace('setTimeout(gradePending, 25000);','setTimeout(gradePending, 3000); window.__rp = { updateLearn, learnBlock, calibrate, calibrateScriptAlts, fillAlts, getLearn, fracLeft, learnedSd, rangeFactor, calShift, withRefs };').replace('setInterval(gradePending, 180000);','setInterval(gradePending, 4000);').replace("attachShadow({ mode: 'closed' })","attachShadow({ mode: 'open' })");
const pred={summary:'CHI by 5',winner:{team:'CHI',win_probability:61,projected_score:'IND 113 - CHI 118'},team_picks:[{market:'Spread',pick:'CHI -2.5',confidence:57,reason:'x'},{market:'Total',pick:'Under 234.5',confidence:58,reason:'y'}],player_props:[{player:'Josh Giddey',market:'Assists',line:'8.5',pick:'over',projection:9.6,confidence:62,reason:'z'}],player_projections:[{player:'Josh Giddey',team:'CHI',stats:[{stat:'pts',value:11.5},{stat:'ast',value:9.6}]}],poll_picks:[{poll:'Cover the spread',pick:'CHI',confidence:57,crowd:'63% IND'}],key_factors:['Haliburton out'],risks:['IND pace could push the total over']};
const grade={picks:[{type:'winner',market:'Winner',pick:'CHI',confidence:61,result:'win',actual:'CHI won 121-118'},{type:'team',market:'Spread',pick:'CHI -2.5',confidence:57,result:'win',actual:'CHI by 3'},{type:'team',market:'Total',pick:'Under 234.5',confidence:58,result:'loss',actual:'239'},{type:'prop',market:'Assists',pick:'Giddey over 8.5',confidence:62,result:'win',actual:'11'},{type:'poll',market:'Cover the spread',pick:'CHI',confidence:57,result:'win',actual:'CHI covered'}],
  projections:[{player:'Josh Giddey',stat:'pts',projected:11.5,actual:8},{player:'Josh Giddey',stat:'ast',projected:9.6,actual:11},{player:'Pascal Siakam',stat:'pts',projected:21.8,actual:27},{player:'Andrew Nembhard',stat:'pts',projected:16.9,actual:14}],
  misses:[{pick:'Under 234.5',flagged:'yes',underestimated:'IND pace without Haliburton was faster, not slower'}],summary:'4-1: read the matchup right, missed the total.',
  playbook:['Totals: injured primary ball-handlers do not always slow pace — check the last 5 games without him.','Lean on assist overs for high-usage passers vs bottom-10 defenses.']};
const game={id:24176,sport:'nba',status:'scheduled',season:2027,seasonType:'regularseason',awayTeamId:13,homeTeamId:11,dateTime:new Date(Date.now()+3600e3).toISOString(),pointSpread:'-3.5',overUnder:'234.5',isClosed:false,gameEndDateTime:null,period:1};
const page=`<!doctype html><html><head><title>Pacers vs Bulls Predictions, Odds &amp; Preview</title></head><body style="background:#000;color:#ddd"><h1>Game</h1><script>const af=window.fetch;setTimeout(()=>af('https://web.realapp.com/games/24176/sport/nba/feed',{headers:{'real-request-token':'t'}}),300);setInterval(()=>af('https://web.realapp.com/livefeed/all/feed',{headers:{'real-request-token':'t'+Date.now()}}),2000);</script></body></html>`;
(async()=>{
  const b=await puppeteer.launch({args:['--no-sandbox']});
  const p=await b.newPage(); await p.setViewport({width:1400,height:1000});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  const reqPaths=[];
  await p.setRequestInterception(true);
  p.on('request',r=>{const u=r.url();
    if(u.startsWith('https://www.realapp.com/')) return r.respond({contentType:'text/html',body:page});
    if(u.startsWith('https://web.realapp.com/')){const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
      if(r.method()==='OPTIONS') return r.respond({status:204,headers:cors,body:''});
      const path=u.replace('https://web.realapp.com','').split('?')[0]; if(!/livefeed|\/feed$/.test(path)) reqPaths.push(path.replace(/\d+/g,'#'));
      let body={}; if(/\/light/.test(u)) body={game};
      else if(/\/stats$/.test(path)&&game.status==='final') body={gameBoxScore:{periods:[{label:'1st',awayTeamScore:30,homeTeamScore:28}],teamBoxScores:[]},playerBoxScores:[{player:{firstName:'Josh',lastName:'Giddey'},teamId:11,team:{id:11,key:'CHI'},statValues:[{label:'pts',value:8},{label:'ast',value:11}]}]};
      else if(/\/players$/.test(path)) body={players:[{id:1,teamId:13,firstName:'P',lastName:'S',team:{id:13,key:'IND',name:'Pacers'}},{id:2,teamId:11,firstName:'J',lastName:'G',team:{id:11,key:'CHI',name:'Bulls'}}]};
      return r.respond({contentType:'application/json',headers:cors,body:JSON.stringify(body)});}
    return r.continue();});
  await p.evaluateOnNewDocument(`window.__store=JSON.parse(sessionStorage.getItem('gm')||'{"settings":{"apiKey":"sk-ant-test","model":"claude-sonnet-5-5","auto":true,"dailyBudget":3,"open":true,"pinned":true,"learn":true}}');
    window.GM_getValue=k=>window.__store[k]; window.GM_setValue=(k,v)=>{window.__store[k]=v;sessionStorage.setItem('gm',JSON.stringify(window.__store))}; window.GM_listValues=()=>Object.keys(window.__store);
    window.unsafeWindow=window; window.__calls=JSON.parse(sessionStorage.getItem('calls')||'[]');
    window.GM_xmlhttpRequest=o=>{if(['api-web.nhle.com','site.api.espn.com','cdn.nba.com','sdataprod.ncaa.com'].some(h=>String(o.url).startsWith('https://'+h+'/'))){setTimeout(()=>o.onerror&&o.onerror({status:0}),5);return {abort(){}};} /* 1.29: the outside scoreboards (the live clock) answer nothing here (1.69.0: and NCAA.com's game feed, the one new host — the user, asked "Should I add NCAA.com's college feed and the NBA's play-by-play as clock sources in 1.69.0?": "Yes please") */ const body=((b)=>{if(b&&Array.isArray(b.system))b.system=b.system.map(x=>x.text).join('');const m=b&&b.messages&&b.messages[0];if(m&&Array.isArray(m.content))m.content=m.content.map(x=>x.text).join('');return b;})(JSON.parse(o.data));const grading=/review your own earlier/.test(body.system);const u=body.messages[0].content;
      window.__calls.push({kind:grading?'grade':'predict', hasRecord:/YOUR TRACK RECORD/.test(u), recordText: grading?null:(u.match(/# YOUR TRACK RECORD[\\s\\S]*?(?= Briefing:)/)||[''])[0]});sessionStorage.setItem('calls',JSON.stringify(window.__calls));
      const out=grading?${JSON.stringify(JSON.stringify(grade))}:${JSON.stringify(JSON.stringify(pred))};
      setTimeout(()=>o.onload({status:200,responseText:JSON.stringify({stop_reason:'end_turn',usage:{input_tokens:20000,output_tokens:4000},content:[{type:'text',text:out}]})}),300)};`);
  await p.evaluateOnNewDocument(script);
  const calls=()=>p.evaluate(()=>window.__calls.map(c=>c.kind+(c.hasRecord?'+record':'')));
  const log=[];
  await p.goto('https://www.realapp.com/nDpTwHRFEgJ');
  const t0=Date.now(); while(!(await p.evaluate(()=>!!GM_getValue('pred:nba:24176'))) && Date.now()-t0<60000) await new Promise(r=>setTimeout(r,500));
  log.push('  first prediction took '+((Date.now()-t0)/1000).toFixed(1)+'s');
  log.push('1 predicted: '+JSON.stringify(await calls()));
  log.push('  Real reads in one prediction: '+reqPaths.length+' ('+[...new Set(reqPaths)].filter(x=>/compare|seasonfeed|teamstretch|playerstretch|predictions/.test(x)).join(', ')+')');

  const res=await p.evaluate(()=>{
    const R=window.__rp; let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;}; const gauss=()=>{let u=0,v=0;while(!u)u=rnd();while(!v)v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
    const out={};
    // before any learning
    const fresh=()=>({projected_points:{away:72,home:61},winner:{team:'BYU',win_probability:66},
      team_picks:[{market:'Spread',pick:'BYU -9.5',confidence:56},{market:'Total',pick:'Under 133.5',confidence:57},{market:'Moneyline',pick:'BYU',confidence:62}],
      player_props:[{player:'Gibb',market:'Points',line:'15.5',pick:'over',projection:16.5,range_low:8,range_high:26,confidence:53},{player:'Hamlin',market:'Points',line:'12.5',pick:'under',projection:11,range_low:5,range_high:18,confidence:63}]});
    const a0=fresh(); R.calibrate(a0,'ncaaw'); R.fillAlts(a0,'ncaaw','BYU @ BC',60,1); R.calibrateScriptAlts(a0,'ncaaw');
    out.before=a0.team_picks.map(t=>`${t.pick} ${t.confidence}%${t.alt_pick?' → '+t.alt_pick+' '+t.alt_confidence+'%':''}`).concat(a0.player_props.map(t=>`${t.player} ${t.pick} ${t.line} ${t.confidence}%${t.alt_line?' → '+t.alt_line+' '+t.alt_confidence+'%':''}`));
    out.sdBefore=[R.learnedSd('ncaaw','tot',1).toFixed(1),R.learnedSd('ncaaw','mar',1).toFixed(1),R.learnedSd('ncaaw','tot',0.5).toFixed(1)];
    // 40 graded games: Claude's 60s are overconfident, its 70-74s are honest, script safer lines run a bit hot, totals miss by more than the prior, ranges too narrow
    for(let gi=0;gi<40;gi++){
      const saved={bar:60,frac:1,pred:{projected_points:{away:70,home:64},winner:{team:'A',win_probability:66},
        team_picks:[{market:'Spread',pick:'A -4.5',confidence:62},{market:'Total',pick:'Under 140.5',confidence:56,alt_pick:'Under 152.5',alt_confidence:75,alt_auto:true},{market:'Moneyline',pick:'A',confidence:74}],
        player_props:[{player:'X',market:'Points',line:'14.5',pick:'over',confidence:55,rechecked:false,alt_line:'Over 10.5',alt_confidence:76,alt_auto:true}],
        player_projections:[{player:'X',stats:[{stat:'pts',value:16,low:10,high:22},{stat:'reb',value:6,low:3,high:9}]}]}};
      const g={picks:[
        {ref:'W',result:rnd()<0.66?'win':'loss'},
        {ref:'T1',result:rnd()<0.50?'win':'loss'},
        {ref:'T2',result:rnd()<0.52?'win':'loss'},{ref:'T2a',result:rnd()<0.68?'win':'loss'},
        {ref:'T3',result:rnd()<0.78?'win':'loss'},
        {ref:'P1',result:rnd()<0.5?'win':'loss'},{ref:'P1a',result:rnd()<0.70?'win':'loss'}],
        projections:[{player:'X',stat:'pts',projected:16,actual:16+gauss()*9},{player:'X',stat:'reb',projected:6,actual:6+gauss()*4}],
        scoreErr:{live:false,frac:1,eTot:4+gauss()*22,eMar:gauss()*14,eA:2+gauss()*15,eH:2+gauss()*15}};
      // the script computes rangeHits in gradeOne; mirror it here
      const rh={n:0,in:0,below:0,above:0}; for(const [x,st] of [[g.projections[0],{low:10,high:22}],[g.projections[1],{low:3,high:9}]]){rh.n++; if(x.actual<st.low)rh.below++; else if(x.actual>st.high)rh.above++; else rh.in++;} g.rangeHits=rh;
      R.updateLearn('ncaaw','pre',g,saved);
    }
    // one halftime game with a second look
    R.updateLearn('ncaaw','half',{picks:[{ref:'T1',result:'win'},{ref:'P1',result:'loss'}]},{bar:60,frac:0.5,pred:{team_picks:[{market:'Spread',pick:'A -4.5',confidence:66,rechecked:true}],player_props:[{player:'X',market:'Points',line:'14.5',pick:'over',confidence:58,rechecked:true}]}});
    const L=R.getLearn('ncaaw');
    out.rec=L.rec; out.shown=L.shown; out.calib=L.calib; out.calibScript=L.calibScript; out.range=L.range;
    out.shift={'60-64':R.calShift(L.calib,62).toFixed(1),'70-74':R.calShift(L.calib,74).toFixed(1),'script75-79':R.calShift(L.calibScript,76).toFixed(1)}; out.bands=Object.keys(L.calib).sort().join(' ')+' | by market: '+Object.keys(L.calibBy||{}).sort().join(', ');
    out.sdAfter=[R.learnedSd('ncaaw','tot',1).toFixed(1),R.learnedSd('ncaaw','mar',1).toFixed(1),R.learnedSd('ncaaw','tot',0.5).toFixed(1)];
    out.rangeFactor=R.rangeFactor(L).toFixed(2);
    const a1=fresh(); R.calibrate(a1,'ncaaw'); R.fillAlts(a1,'ncaaw','BYU @ BC',60,1); R.calibrateScriptAlts(a1,'ncaaw');
    out.after=a1.team_picks.map(t=>`${t.pick} ${t.raw_confidence!=null?t.raw_confidence+'→':''}${t.confidence}%${t.alt_pick?' → '+t.alt_pick+' '+(t.raw_alt_confidence!=null?t.raw_alt_confidence+'→':'')+t.alt_confidence+'%':''}`).concat(a1.player_props.map(t=>`${t.player} ${t.pick} ${t.line} ${t.raw_confidence!=null?t.raw_confidence+'→':''}${t.confidence}%${t.alt_line?' → '+t.alt_line+' '+(t.raw_alt_confidence!=null?t.raw_alt_confidence+'→':'')+t.alt_confidence+'%':''}`));
    out.winner=a1.winner;
    out.block=R.learnBlock('ncaaw');
    out.frac=[R.fracLeft({status:'inprogress',period:2,timeRemainingMinutes:0,timeRemainingSeconds:0},'ncaaw'),R.fracLeft({status:'inprogress',period:4,timeRemainingMinutes:5},'ncaaw'),R.fracLeft({status:'inprogress',period:1},'ncaaw',{xNow:0.31}),R.fracLeft({status:'scheduled'},'ncaaw')].map(x=>+x.toFixed(3));
    out.refs=JSON.stringify(R.withRefs({winner:{team:'A'},team_picks:[{pick:'x',raw_confidence:60,alt_auto:true}],player_props:[{player:'p'}],poll_picks:[{q:1}]}));
    return out;});
  for(const [k,v] of Object.entries(res)) log.push(k+': '+(typeof v==='string'?v:JSON.stringify(v)));
  await p.evaluate(()=>document.getElementById('real-predictor').shadowRoot.querySelector('[data-act="record"]').click()); await new Promise(r=>setTimeout(r,400));
  await p.screenshot({path:__dirname+'/l2-record.png',clip:{x:960,y:60,width:440,height:900}});
  await p.evaluate(()=>{GM_setValue('learn:nba',GM_getValue('learn:ncaaw'));const sr=document.getElementById('real-predictor').shadowRoot;sr.querySelector('[data-act="closeRecord"]').click();});
  await new Promise(r=>setTimeout(r,300));
  const n0=(await calls()).length; await p.evaluate(()=>document.getElementById('real-predictor').shadowRoot.querySelector('[data-act="refresh"]').click());
  { const t0=Date.now(); while((await calls()).length<n0+2 && Date.now()-t0<60000) await new Promise(r=>setTimeout(r,500)); await new Promise(r=>setTimeout(r,1500)); }
  await p.screenshot({path:__dirname+'/l2-cal.png',clip:{x:960,y:60,width:440,height:900}});
  log.push('errors '+JSON.stringify(errs));
  console.log(log.join('\n')); await b.close();
})();
