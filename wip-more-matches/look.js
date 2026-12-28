const H=require('/home/user/realora-more/tools/preview/harness.js'),FX=require('/home/user/realora-more/tools/preview/fixtures.js'),EV=require('/home/user/realora-more/tools/preview/evening.js'),{execFileSync}=require('child_process');
const OUT='/tmp/claude-0/s/641593660243/scratchpad/shots/';require('fs').mkdirSync(OUT,{recursive:true});
(async()=>{const B=await H.launch();for(const device of (process.argv[2]||'phone,desktop').split(',')){
const NOW=new Date().toISOString(),fx=FX.makeGame({sport:'nba',id:880401,away:FX.TEAMS.nba[0],home:FX.TEAMS.nba[1],T0:Date.now()+36e5*5});
const W=EV.evening({now:NOW}),S=await H.session(B,{device,games:[fx],store:{settings:{apiKey:'sk-ant-test',auto:false,open:false}}});S.evening=W;S.home=true;S.page&&0;const urls=[];
await S.open(fx,0);const errs=[];S.page.on('pageerror',e=>errs.push(String(e)));
await S.page.exposeFunction('__espn',u=>{urls.push(u);try{return execFileSync('curl',['-sL','--compressed','-m','20',u],{encoding:'utf8',maxBuffer:5e7})}catch(e){return ''}});
await S.page.evaluate(()=>{const g=window.GM_xmlhttpRequest;window.GM_xmlhttpRequest=o=>/site\.api\.espn/.test(o.url)?(window.__espn(o.url).then(t=>t?o.onload({status:200,responseText:t,responseHeaders:'',finalUrl:o.url}):o.onerror({})),{abort(){}}):g(o)});
const un=()=>device==='desktop'?S.page.evaluate(()=>{const b=document.getElementById('real-predictor-button'),e=b&&b.shadowRoot&&b.shadowRoot.querySelector('.b');if(e)e.click();return !!e}):H.inRoot(S.page,r=>{const h=r.querySelector('.wrap.shut .head');if(h)h.click();return !!h});
await H.until(un,20000);await H.until(()=>H.has(S.page,'.mmgo'),30000);await H.sleep(1500);
const shot=async n=>{await H.sleep(500);await S.page.screenshot({path:`${OUT}${n}-${device}.png`})};
await shot('0home');console.log('click',await H.click(S.page,'.mmgo'));await H.until(()=>H.has(S.page,'.mmr'),20000);await shot('1list');
const id=process.argv[3]||'401889410';if(!(await H.click(S.page,`.mmr[data-id="${id}"]`)))console.log('no row');await H.until(()=>H.has(S.page,'.mmp'),20000);await H.sleep(1000);await shot('2match');
for(let i=1;i<4;i++){await H.inRoot(S.page,(r,i)=>{const b=r.querySelector('.body');b.scrollTop=i*620;return true},i);await shot('2match'+i)}
console.log(await H.inRoot(S.page,r=>r.querySelector('.mmx').innerText.slice(0,900)));console.log(urls.map(u=>u.slice(30)).join('\n'),errs);
await S.close();}await B.browser.close();process.exit()})().catch(e=>{console.log(e);process.exit(1)});
