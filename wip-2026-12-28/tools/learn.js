const {load}=require('/home/user/Realora/tests/_script'); 
const E=(n,sum,abs,o={})=>({n,sum,abs,...o});
const rec={games:7,gamesBy:{pre:5,live:2},rec:{winner:{w:4,l:3,p:0},props:{w:31,l:22,p:0}},calib:{'65-69':{hit:1,n:1},'75-79':{hit:2,n:4}},calibV:9,statErr:{},shown:{w:20,l:12},risk:{misses:0},playbook:[],
 score:{pre:{n:4,tot:4*300,totB:4*9.3,mar:4*150,marB:4*-5.1}},mix:{pre:{n:4,c:4*250,m:4*210}},range:{n:0},
 partErr:{pre:{Q1:{n:4,tot:4*3.4,totA:4*7,mar:-4*2.1},Q4:{n:4,tot:-4*2.6,totA:4*6,mar:4*1.2}},live:{}},teamErr:{pre:{threes:{n:8,sum:8*1.6,abs:8*3.2}},live:{}},
 readRec:{overtime:{n:5,sum:5*6,yes:1}},readBands:{},projErr:{pre:{PTS:E(34,34*1.3,34*5.1,{rn:34,in:31,below:1,above:2}),REB:E(34,-34*0.4,34*2,{rn:34,in:31,below:1,above:2})},live:{},games:{pre:2}}};
const S=load(['learnBlock','SCRIPT_X'].slice(0,1),{'learn:nba':rec,settings:{learn:true}}); console.log(S.learnBlock('nba'));
