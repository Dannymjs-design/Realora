// node diagtxt.js <store.json> → the panel's own problem report text (diagReport) from the stored problem log
const { load } = require(require('path').join(__dirname, '..', '..', 'tests', '_script.js'));
const store = JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8'));
const S = load(['diagReport'], store);
console.log(S.diagReport());
