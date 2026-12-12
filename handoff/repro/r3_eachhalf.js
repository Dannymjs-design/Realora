// "A goal in each half" on a 0-0 (halves 0-0, 0-0): the box settles it, readTruth leaves it to the review
const { load } = require('/home/user/Realora/tests/_script.js');
const S = load(['readTruth', 'readKind', 'readText'], {}, { file: process.env.F || require('path').join(__dirname, '..', 'pre-1635.user.js') });
const F = { names: { a: ['LEE', 'Leeds'], h: ['LIV', 'Liverpool'] }, ft: [0, 0], final: [0, 0], halves: [[0, 0], [0, 0]], REG: 2, played: [[0, 0], [0, 0]], first: null, reds: [0, 0] };
for (const m of ['A goal in each half', 'A goal in both halves', 'Goal in Both Halves', 'Both halves to have a goal'])
  console.log(JSON.stringify(m), 'kind:', S.readKind(S.readText(m), 'soccer'), '→', S.readTruth(m, 'soccer', F, 'game'));
