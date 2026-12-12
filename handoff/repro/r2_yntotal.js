// "Over 2.5 Total Goals · No" and "Total Goals · Under 2.5": one bet, two rows in Wait for the drop
const { load } = require('/home/user/Realora/tests/_script.js');
const S = load(['betOf', 'ynTotal', 'betRelation'], {}, { file: process.env.F || require('path').join(__dirname, '..', 'pre-1635.user.js') });
const names = { a: ['LEE', 'Leeds'], h: ['LIV', 'Liverpool'] };
const a = { market: 'Over 2.5 Total Goals', pick: 'No', team: 'game', counts: 'score', confidence: 68 };
const b = { market: 'Total Goals', pick: 'Under 2.5', team: 'game', counts: 'score', confidence: 68 };
const ka = S.betOf(a, false, false, names, 'soccer'), kb = S.betOf(b, false, false, names, 'soccer');
let yn = null; try { yn = S.ynTotal(a.market, a.pick, names); } catch (e) { yn = String(e); }
console.log('yes/no:', JSON.stringify(ka), '| O/U:', JSON.stringify(kb), '| ynTotal:', JSON.stringify(yn));
