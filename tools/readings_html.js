// Rebuilds READINGS.html from READINGS.md:  node tools/readings_html.js
// READINGS.md is the source (one table per sport); the page is the same tables with sport tabs, a filter and a search box. It keeps the
// page's own layout, styles and notes and replaces only its data (`const D = …`) and the version in its first line — so run this whenever
// READINGS.md changes. `node tools/readings_html.js --check` changes nothing and exits 1 when the page is out of date (the tests run that).
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), MD = path.join(root, 'READINGS.md'), HTML = path.join(root, 'READINGS.html');
const KEYS = { 'Soccer': 'soccer', 'NBA': 'nba', 'WNBA': 'wnba', "Men's college basketball": 'ncaam', "Women's college basketball": 'ncaaw', 'NFL': 'nfl',
  'College football': 'ncaaf', 'NHL': 'nhl', 'MLB': 'mlb', 'College baseball': 'ncaabb', 'Tennis': 'tennis', 'UFC': 'ufc', 'Golf': 'golf' };
const COLS = ['Winner', 'Spread', 'Total', 'Team totals', 'Halves / periods', 'Other markets', 'Player props', 'Projections tab', 'Safer lines', 'Live read & 2nd look'];
// a sport whose table has other columns (UFC, golf) is mapped onto the page's: by name where they match, else left empty
const ALIAS = { 'Live read': 'Live read & 2nd look', 'Top-N / position': 'Spread', 'Score to par': 'Total', 'Rounds': 'Halves / periods' };
const NOTES = { golf: "Golf's own columns: Spread here is top-N / position, Total is the score to par, Halves / periods is rounds." };

function build(md, old) {
  const lines = md.split('\n'), version = (/(?:Realora|Real Predictor) (\d+\.\d+(?:\.\d+)?)/.exec(lines[0]) || [])[1] || '';
  const sports = [], names = {}, rows = [];
  let cur = null, head = null;
  for (const line of lines) {
    const h = /^## (.+?)\s*$/.exec(line);
    if (h) { const key = KEYS[h[1]]; cur = key || null; head = null; if (key) { sports.push(key); names[key] = h[1]; } continue; }
    if (!cur || !line.startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1).map(c => c.trim());
    if (cells[0] === 'Reading') { head = cells; continue; }
    if (!head || /^:?-+:?$/.test(cells[0])) continue;
    const nw = /^\*\*NEW(?: (\d+\.\d+))?\*\*\s*/.exec(cells[0]);
    const name = cells[0].replace(/^\*\*NEW(?: \d+\.\d+)?\*\*\s*/, '').replace(/\*\*/g, '').replace(/`/g, '');
    const marks = COLS.map(c => { const i = head.findIndex(x => x === c || ALIAS[x] === c); const v = i < 0 ? '' : cells[i] || ''; return v.includes('◉') ? '2' : v.includes('●') ? '1' : '0'; }).join('');
    const ownI = head.indexOf("Script's own maths"), own = ownI < 0 ? '' : (cells[ownI] || '').replace(/\*\*/g, '').replace(/`/g, '');
    rows.push([name, nw ? (nw[1] || '1.19') : 0, marks, own, [sports.indexOf(cur)]]);
  }
  const notes = Object.fromEntries(Object.entries({ ...NOTES, ...(old.notes || {}) }).filter(([k]) => sports.includes(k)));
  return { version, D: { cols: COLS, sports, names, notes, rows } };
}

const html = fs.readFileSync(HTML, 'utf8'), md = fs.readFileSync(MD, 'utf8');
const m = /^const D = (\{.*\});?$/m.exec(html);
if (!m) { console.error('READINGS.html has no "const D = …" line'); process.exit(2); }
const { version, D } = build(md, JSON.parse(m[1]));
let out = html.replace(m[0], () => 'const D = ' + JSON.stringify(D) + ';');
out = out.replace(/(class="lede">)[^<]*(<)/, (_, a, b) => `${a}Realora ${version}. Every section of the briefing down the side, every projection across the top. Pick a sport; a reading added since 1.19 carries the version that added it.${b}`);
// the "New" badge says which version added the reading (older pages had a yes / no flag)
out = out.replace(`(r[1] ? '<b class="new">New</b>' : '')`, `(r[1] ? '<b class="new">New ' + esc(String(r[1])) + '</b>' : '')`);
if (process.argv.includes('--check')) { if (out !== html) { console.error('READINGS.html is out of date — run: node tools/readings_html.js'); process.exit(1); } console.log('READINGS.html is up to date'); }
else { fs.writeFileSync(HTML, out); console.log(`READINGS.html: ${D.rows.length} readings, ${D.sports.length} sports, version ${version}`); }
