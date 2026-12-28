const R='/home/user/Realora/', fs=require('fs'), W=__dirname+'/cap/';
const H=require(R+'tools/preview/harness.js'), FX=require(R+'tools/preview/fixtures.js');
(async()=>{ const B=await H.launch(); const T0=Date.now()+3*3600e3;
for (const [i,sp] of (process.argv[2]||'nba,nfl,nhl,soccer,ncaam').split(',').entries()) { try {
 const g=FX.makeGame({sport:sp,id:880700+i,away:FX.TEAMS[sp][0],home:FX.TEAMS[sp][1],T0,deep:true});
 const S=await H.session(B,{device:'desktop',games:[g],store:{settings:{apiKey:'sk-ant-made-up-for-the-preview-0000',auto:true,dailyBudget:30,open:true,deep:false,together:false,learnAuto:false}}});
 const a0=S.si.answer; let n=0; S.si.answer=(sys,msg,...r)=>{ n++; fs.writeFileSync(`${W}${sp}-${n}.sys.txt`,String(sys)); fs.writeFileSync(`${W}${sp}-${n}.msg.txt`,String(msg)); return a0(sys,msg,...r); };
 await S.open(g); await H.until(()=>n>=2,150000); await H.sleep(1500);
 console.log(sp,n,S.errs.slice(0,3),S.claude); await S.close(); } catch(e){console.log(sp,e.message);} }
await B.browser.close(); process.exit(0); })();
