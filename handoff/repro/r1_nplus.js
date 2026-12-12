// 2+ Shots on Target Under 1.5 vs Shots on Target alt Under 1.5: the same bet, two keys
const { load } = require('/home/user/Realora/tests/_script.js');
const S = load(['betOf', 'betRelation'], {}, { file: process.env.F || require('path').join(__dirname, '..', 'pre-1635.user.js') });
const a = { player: 'Florian Wirtz', market: '2+ Shots on Target', line: '1.5', pick: 'under', confidence: 88 };
const b = { player: 'Florian Wirtz', market: 'Shots on Target', line: '0.5', pick: 'under', confidence: 55, alt_line: 'Under 1.5', alt_confidence: 79 };
const ka = S.betOf(a, true, false, null, 'soccer'), kb = S.betOf(b, true, true, null, 'soccer');
console.log(JSON.stringify(ka), JSON.stringify(kb));
console.log('same key?', ka && kb && ka.k === kb.k);
