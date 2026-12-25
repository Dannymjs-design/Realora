// The newest models (1.80.0), on a real page: a newer version of the kind in ⚙ from found to used — the panel looks at Anthropic's list by itself
// (once), the next standard reading tries it, it is used and said once on screen — and ⚙ as you see it, on a desktop and on a 390 px phone:
// the menu of kinds, the line under it, the box. Real, Anthropic and the clock's lengths are stand-ins (a "day" is 9 s here).
//   node tests/v1800_models.js      (RP_FILE=<another copy of the script>; SHOTS=<folder> keeps a picture of each ⚙)
const puppeteer=require('puppeteer'), fs=require('fs'), path=require('path');
const FILE=process.env.RP_FILE||path.join(__dirname,'..','real-predictor.user.js');
const script=fs.readFileSync(FILE,'utf8').replace('}, 36000);','}, 2500);').replace('Date.now() - lastLiveCheck < 69000','Date.now() - lastLiveCheck < 2000').split("attachShadow({ mode: 'closed' })").join("attachShadow({ mode: 'open' })")
  .replace('MOD_DAY = 24 * 3600000','MOD_DAY = 9000').replace('MOD_FIRST = 5 * 60000','MOD_FIRST = 6000').replace('MOD_TURN = 10 * 60000','MOD_TURN = 2000');
const TEAMS={1:{id:1,key:'AWA',name:'Alpha'},2:{id:2,key:'AHO',name:'Apex'},3:{id:3,key:'BWA',name:'Bravo'},4:{id:4,key:'BHO',name:'Bolt'},5:{id:5,key:'CWA',name:'Charlie'},6:{id:6,key:'CHO',name:'Comet'},7:{id:7,key:'DWA',name:'Delta'},8:{id:8,key:'DHO',name:'Dune'}};
const mk=(id,a,h)=>({id,sport:'soccer',season:2026,status:'scheduled',awayTeamId:a,homeTeamId:h,awayTeam:TEAMS[a],homeTeam:TEAMS[h],dateTime:new Date(Date.now()+3600e3).toISOString(),period:null,timeRemainingMinutes:null,awayTeamScore:0,homeTeamScore:0});
const games={601:mk(601,1,2),602:mk(602,3,4),603:mk(603,5,6),604:mk(604,7,8)}, CODES={GameAaaaaa1:601,GameBbbbbb2:602,GameCcccccc3:603,GameDddddd4:604};
const page=`<!doctype html><html><head><title>Games | Real Sports App</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="background:#000;color:#ddd"><h1>Real</h1><script>
const appFetch=window.fetch, CODES=${JSON.stringify(CODES)}; const tok=()=>({headers:{'real-request-token':'t'+Date.now()}});
const feed=id=>appFetch('https://web.realapp.com/games/'+id+'/sport/soccer/feed?version=2',tok());
window.go=code=>{history.pushState({},'','/'+code); setTimeout(()=>feed(CODES[code]),150);};
setTimeout(()=>feed(CODES[location.pathname.slice(1)]),300); setInterval(()=>appFetch('https://web.realapp.com/livefeed/all/feed',tok()),2000);
</script></body></html>`;
const methods=new Set();
(async()=>{
  const b=await puppeteer.launch({args:['--no-sandbox']}), errs=[]; let store0=null;
  const open=async(w,h,phone,seed)=>{ const p=await b.newPage(); await p.setViewport({width:w,height:h,isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?2:1}); p.on('pageerror',e=>errs.push(String(e)));
    await p.setRequestInterception(true);
    p.on('request',r=>{const u=r.url();
      if(u.startsWith('https://www.realapp.com/')) return r.respond({contentType:'text/html',body:page});
      if(u.startsWith('https://web.realapp.com/')){const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*'};
        if(r.method()==='OPTIONS') return r.respond({status:204,headers:cors,body:''}); methods.add(r.method());
        let body={}; const m=/\/games\/(\d+)\/sport\/soccer\/(light|stats|players)$/.exec(u.split('?')[0]);
        if(m&&m[2]==='light') body={game:games[m[1]]};
        else if(m&&m[2]==='players') { const g=games[m[1]]; body={players:[{id:+m[1]*10,teamId:g.awayTeamId,firstName:'P',lastName:'Away'+m[1],position:'F',team:TEAMS[g.awayTeamId]},{id:+m[1]*10+1,teamId:g.homeTeamId,firstName:'P',lastName:'Home'+m[1],position:'F',team:TEAMS[g.homeTeamId]}]}; }
        return r.respond({contentType:'application/json',headers:cors,body:JSON.stringify(body)});}
      return r.abort();});
    await p.evaluateOnNewDocument(`window.__store=${JSON.stringify(seed)}; window.__asks=[]; window.__lists=[]; window.__ids=['claude-sonnet-5-7','claude-sonnet-5-6','claude-opus-5-6','claude-haiku-5-5-20260901','claude-fable-5-2','claude-sonnet-6-preview'];
      window.GM_getValue=k=>window.__store[k]; window.GM_setValue=(k,v)=>{window.__store[k]=JSON.parse(JSON.stringify(v))}; window.GM_deleteValue=k=>{delete window.__store[k]}; window.unsafeWindow=window; window.GM_listValues=()=>Object.keys(window.__store);
      window.GM_xmlhttpRequest=o=>{ const u=String(o.url), say=(st,x)=>setTimeout(()=>o.onload({status:st,responseText:JSON.stringify(x)}),120);
        if(/^https:\\/\\/api\\.anthropic\\.com\\/v1\\/models/.test(u)){ window.__lists.push(o.method+' '+u); say(200,{data:window.__ids.map(id=>({id,type:'model',display_name:'x'})),has_more:false}); return {abort(){}}; }
        if(u!=='https://api.anthropic.com/v1/messages'){ setTimeout(()=>o.onerror&&o.onerror({status:0}),5); return {abort(){}}; }
        const q=JSON.parse(o.data), t=Array.isArray(q.messages[0].content)?q.messages[0].content.map(x=>x.text).join(''):q.messages[0].content, who=(t.match(/\\b(AWA|BWA|CWA|DWA) @ \\w+/)||['??'])[0]; window.__asks.push({model:q.model,effort:(q.output_config||{}).effort||'',who});
        const pred={summary:'Reading for '+who,winner:{team:who.slice(0,3),win_probability:60,projected_score:who},projected_points:{away:1.4,home:1.1},team_picks:[{market:'Total Goals',pick:'Under 3.5',confidence:75,reason:'r'}],player_props:[],player_projections:[],key_factors:['k'],risks:['r'],poll_picks:[]};
        const msg={stop_reason:'end_turn',usage:{input_tokens:1000,output_tokens:500},content:[{type:'text',text:JSON.stringify(pred)}]}; if(!q.stream) say(200,msg); else setTimeout(()=>o.onload({status:200,responseText:'event: message_start\\ndata: '+JSON.stringify({type:'message_start',message:{...msg,content:[],stop_reason:null}})+'\\n\\nevent: content_block_start\\ndata: '+JSON.stringify({type:'content_block_start',index:0,content_block:{type:'text',text:''}})+'\\n\\nevent: content_block_delta\\ndata: '+JSON.stringify({type:'content_block_delta',index:0,delta:{type:'text_delta',text:msg.content[0].text}})+'\\n\\nevent: message_delta\\ndata: '+JSON.stringify({type:'message_delta',delta:{stop_reason:'end_turn'},usage:msg.usage})+'\\n\\nevent: message_stop\\ndata: {"type":"message_stop"}\\n\\n'}),120); return {abort(){}}; };`);
    await p.evaluateOnNewDocument(script); return p; };
  let n=0, wrong=0; const check=(t,ok,x)=>{n++; if(!ok) wrong++; console.log(`${ok?'ok   ':'WRONG'} ${t}${x===undefined?'':' → '+JSON.stringify(x)}`);};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)), until=async(f,ms=20000)=>{const t0=Date.now(); while(Date.now()-t0<ms){ if(await f()) return true; await sleep(250);} return false;};
  const q=(p,f,...a)=>p.evaluate((src,a)=>{const h=document.getElementById('real-predictor'), w=h&&h.shadowRoot.querySelector('.wrap'); return w?(new Function('w','a','return ('+src+')(w,...a)'))(w,a):null;},String(f),a);
  const asks=p=>p.evaluate(()=>window.__asks), saved=(p,id)=>p.evaluate(k=>!!window.__store[k]&&window.__store[k].model,`pred:soccer:${id}`), lists=p=>p.evaluate(()=>window.__lists);
  const gear=async p=>{ await until(()=>q(p,w=>!!w.querySelector('[data-act="settings"]'))); await q(p,w=>{ if(!w.querySelector('[data-set="model"]')) w.querySelector('[data-act="settings"]').click(); return 1; }); await until(()=>q(p,w=>!!w.querySelector('[data-set="model"]'))); await sleep(200); };
  const away=p=>q(p,w=>{ const d=[...w.querySelectorAll('button')].find(x=>x.innerText.trim()==='Done'); if(d) d.click(); return !!d; });
  const see=p=>q(p,w=>{ const s=w.querySelector('[data-set="model"]'), l=w.querySelector('[data-models]'), c=w.querySelector('[data-set="autoModel"]'), r=x=>{const b=x.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.right),Math.round(b.height)];}, W=w.getBoundingClientRect(); const cv=document.createElement('canvas').getContext('2d'); cv.font=getComputedStyle(s).font;
    return {opts:[...s.options].map(o=>o.text), wide:Math.max(...[...s.options].map(o=>cv.measureText(o.text).width)), room:s.clientWidth, sel:s.options[s.selectedIndex].text, line:l&&l.innerText, box:c&&c.checked, label:c&&c.closest('label').innerText.replace(/\s+/g,' '), rects:{s:r(s),l:l&&r(l),c:c&&r(c.closest('label'))}, w:[Math.round(W.left),Math.round(W.right)], over:w.querySelector('.body').scrollWidth-w.querySelector('.body').clientWidth}; });
  const shot=async(p,nm)=>{ if(process.env.SHOTS) await p.screenshot({path:path.join(process.env.SHOTS,nm+'.png')}); };
  const base={settings:{apiKey:'sk-ant-test',model:'claude-sonnet-5-5',auto:true,deep:false,dailyBudget:30,open:true,pinned:true,together:false,learnAuto:false,minConf:60,liveBoard:false}};

  // ---- a new version, from found to used
  const p=await open(1400,1100,false,base); await p.goto('https://www.realapp.com/GameAaaaaa1');
  await until(()=>saved(p,601)); const a1=await asks(p); check('the first reading: the newest version the script knows, its level said; the picks on Haiku as before',a1.length===2&&a1[0].model==='claude-sonnet-5-6'&&a1[0].effort==='high'&&a1[1].model==='claude-haiku-5-5'&&!a1[1].effort,a1); check('…nothing asked of the list yet',(await lists(p)).length===0);
  await gear(p); const s0=await see(p); check('⚙: four kinds at their newest with their prices, yours chosen; the line, the box',s0&&s0.opts.length===4&&/^Sonnet 5\.6.*\$2\/\$10$/.test(s0.sel)&&/not looked at yet/.test(s0.line||'')&&s0.box===true&&/^Use newer Claude models as they come out/.test((s0.label||'').trim()),s0);
  check('the list is looked at by itself, once: GET /v1/models?limit=100',await until(async()=>(await lists(p)).length===1)&&(await lists(p))[0]==='GET https://api.anthropic.com/v1/models?limit=100',await lists(p));
  check('…⚙\'s line says what it found, in place',await until(async()=>/Sonnet 5\.7 is out: tried on one reading first/.test((await see(p)).line||'')),(await see(p)).line); check('…and it is not used yet',/^Sonnet 5\.6/.test((await see(p)).sel)); await shot(p,'found'); await away(p);
  await sleep(9500); await p.evaluate(()=>go('GameBbbbbb2')); check('no learning, list or together reading came: the next standard reading tries it — made and saved',await until(()=>saved(p,602))&&await saved(p,602)==='claude-sonnet-5-7',(await asks(p)).slice(2));
  const note=()=>p.evaluate(()=>{const h=document.getElementById('real-predictor-note'); const t=h&&h.shadowRoot.querySelector('.t'); return t?t.innerText.replace(/\s+/g,' '):'';}); const heard=[]; check('…said once on screen',await until(async()=>{ const t=await note(); if(t&&heard[heard.length-1]!==t) heard.push(t); return /Sonnet 5\.7 is out: its first reading went through, so the panel uses it from now on \(price taken as Sonnet 5\.6's, not confirmed\)/.test(t); },15000),heard); await shot(p,'said');
  await p.evaluate(()=>go('GameCcccccc3')); check('used from the next reading on',await until(()=>saved(p,603))&&await saved(p,603)==='claude-sonnet-5-7'); await gear(p); const s1=await see(p); check('…⚙ says it, its price not confirmed',/^Sonnet 5\.7.*~\$2\/\$10$/.test(s1.sel)&&/Sonnet 5\.7: price taken as Sonnet 5\.6's, not confirmed/.test(s1.line),s1);
  await q(p,w=>{const s=w.querySelector('[data-set="model"]'); s.value='claude-opus-5-5'; s.dispatchEvent(new Event('change',{bubbles:true})); return 1;}); await sleep(400); check('another kind chosen: kept under the id an older version knows',await p.evaluate(()=>window.__store.settings.model)==='claude-opus-5-5'); await away(p);
  await p.evaluate(()=>go('GameDddddd4')); check('…its newest version reads, its own level said',await until(()=>saved(p,604))&&(await asks(p)).filter(x=>/^DWA/.test(x.who)&&/opus/.test(x.model)).every(x=>x.model==='claude-opus-5-6'&&x.effort==='medium')&&await saved(p,604)==='claude-opus-5-6',(await asks(p)).slice(-2)); store0=await p.evaluate(()=>window.__store); await p.close();

  // ---- ⚙ on a phone, a version of a new major number in use: the longest line it has
  const at6=Date.now(); store0.models={...store0.models,ids:[...store0.models.ids,'claude-sonnet-6'],pass:{...store0.models.pass,'claude-sonnet-6':at6}};
  const ph=await open(390,844,true,{...store0,settings:{...store0.settings,model:'claude-sonnet-5-5'}}); await ph.goto('https://www.realapp.com/GameAaaaaa1'); await sleep(1500);
  await q(ph,w=>{ if(w.classList.contains('shut')) w.querySelector('.head').click(); return 1; }); await sleep(400); await gear(ph); const m=await see(ph); await q(ph,w=>{w.querySelector('[data-set="model"]').scrollIntoView({block:'center'}); return 1;}); await sleep(200); await shot(ph,'phone');
  check('a 390 px phone: a new major number\'s price, and what it means for the day\'s budget',m&&/^Sonnet 6.*~\$3\/\$15$/.test(m.sel)&&/Sonnet 6: price not confirmed(?: —|,) counted at 1\.5×, so the day's budget reads about a third fewer games until the panel is updated/.test(m.line),m&&[m.sel,m.line]); check('…the menu, the line and the box inside the screen, nothing sideways',m&&[m.rects.s,m.rects.l,m.rects.c].every(r=>r&&r[0]>=0&&r[1]<=390&&r[2]>0)&&m.over<=0,m&&[m.rects,m.over]); check('…every choice whole in the menu\'s own width',m&&m.opts.length===4&&m.wide<=m.room-20,m&&[Math.round(m.wide),m.room,m.opts]);
  await q(ph,w=>{w.querySelector('[data-set="autoModel"]').click(); return 1;}); await sleep(400); const off=await see(ph); check('…the box off: the script\'s own version again at once, no list any more',off.box===false&&await ph.evaluate(()=>window.__store.settings.autoModel)===false&&await until(async()=>/The versions this script knows/.test((await see(ph)).line||''),6000),off&&off.line); const l0=(await lists(ph)).length; await sleep(8000); check('…not one GET of it',(await lists(ph)).length===l0,l0);
  check('Real asked with GET only',[...methods].join()==='GET',[...methods]);
  console.log(`${n} checks, ${wrong} wrong`); console.log('errors '+JSON.stringify(errs)); await b.close(); if(wrong||errs.length) process.exitCode=1;
})();
