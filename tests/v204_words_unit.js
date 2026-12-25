'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const has = n => new RegExp(`(?:(?:async )?function\\*?\\s+${n}\\b|(?:const|let|var)\\s+${n}\\b|[,{]\\s*${n}\\s*=)`).test(SRC);
const load = (names, st = {}, o = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), st, { ...o, file: FILE });
const S = load(['mkOf','cardCat','betOf','tagBets','teamRow','cur','earlierPlan','sorted','againstHtml'],{settings:{minConf:60}});
const NM = { a: ['CSU', 'Colorado State', 'Rams'], h: ['AFA', 'Air Force', 'Falcons'] };
for (const [mk,pk,alt,sp] of [['Moneyline (3-way)','CSU','CSU +1.5','soccer'],['Moneyline','CSU','CSU +10.5','ncaaf'],['Match Result','CSU','CSU or Draw','soccer'],['1st Half Moneyline','CSU','CSU +2.5','nba'],['Moneyline','CSU','CSU +1.5','nhl'],['Spread','CSU -2.5','CSU +1.5','nba'],['Moneyline','CSU','CSU +0.5','soccer']]) { const p={team_picks:[{market:mk,pick:pk,team:'CSU',counts:'score',confidence:56,alt_pick:alt,alt_confidence:85}]}; S.tagBets(p,NM,sp); const t=p.team_picks[0]; S.cur.data={names:NM,sport:sp}; S.cur.sport=sp; console.log(mk,'|',alt,'→',S.mkOf({...t,promoted:true},true,sp),JSON.stringify(t.alt_bet),S.cardCat({...t,promoted:true},false,sp).name); }
