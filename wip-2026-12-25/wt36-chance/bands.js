// The base's bands by family, off the data worker's graded files (S/r13/data/out/<sport>.grade.json; its grade.js made them, all tuning games together):  node bands.js <file.grade.json> <sport>
const O=JSON.parse(require("fs").readFileSync(process.argv[2],"utf8"));
const c=b=>b?`${b.said}→${b.came} ±${b.ci} (${b.games}/${b.looks})`:"–";
for(const [n,P] of Object.entries(O)){ if(!/^side counts|^props$|^props: /.test(n)) continue; for(const [ph,x] of Object.entries(P)) console.log(process.argv[3].padEnd(6),n.padEnd(20),ph.padEnd(5),"g",x.games,"Br",x.brier,"ll",x.logloss,"sl",x.slope?x.slope.s:"-","| 60",c(x.bands[1]),"| 70",c(x.bands[2]),"| 80+",c(x.bands[5])); }
