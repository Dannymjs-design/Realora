// Runs every test and says which passed:  node tests/run_all.js   (add "unit" to run only the plain-Node ones)
// The *_unit.js tests need nothing installed. The others drive the real script in a headless browser against a mocked Real and a
// stand-in Claude (npm i puppeteer; set PUPPETEER_EXECUTABLE_PATH to use a Chrome you already have). Nothing here talks to Real
// or to Anthropic. A test passes when it exits cleanly, reports no page errors, no "WRONG" line, and only ever used GET on Real.
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const all = fs.readdirSync(__dirname).filter(f => f.endsWith('.js') && !f.startsWith('_') && f !== 'run_all.js').sort();
const unit = all.filter(f => f.endsWith('_unit.js')), browser = all.filter(f => !f.endsWith('_unit.js'));
const only = process.argv.slice(2);
const want = f => !only.length || only.some(o => (o === 'unit' ? f.endsWith('_unit.js') : o === 'browser' ? !f.endsWith('_unit.js') : f.includes(o)));

function run(file) {
  return new Promise(resolve => {
    const t0 = Date.now(), c = spawn(process.execPath, [path.join(__dirname, file)], { cwd: path.join(__dirname, '..') });
    let out = '';
    c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; });
    const timer = setTimeout(() => { out += '\n(timed out after 12 minutes)'; c.kill('SIGKILL'); }, 12 * 60000);
    c.on('close', code => {
      clearTimeout(timer);
      const why = [];
      if (code !== 0) why.push(`exit ${code}`);
      if (/^WRONG /m.test(out) || /\b[1-9]\d* wrong\b/.test(out)) why.push((out.match(/^WRONG .*$/m) || ['something wrong'])[0].slice(0, 140));
      if (/errors:? ?\[(?!\s*\])/.test(out)) why.push('page errors: ' + (out.match(/errors:? ?\[[^\n]{0,200}/) || [''])[0]);
      if (/Real (methods|non-GET)[^\n]*(POST|PUT|PATCH|DELETE)|non-GET: [1-9]/i.test(out)) why.push('a request to Real that was not a GET');
      if (/timed out after/.test(out)) why.push('timed out');
      resolve({ file, ok: !why.length, why, secs: Math.round((Date.now() - t0) / 1000), out });
    });
  });
}
(async () => {
  const results = [];
  for (const f of unit.filter(want)) { const r = await run(f); results.push(r); console.log(`${r.ok ? 'pass' : 'FAIL'}  ${f}${r.ok ? '' : '  — ' + r.why.join('; ')}`); }
  const list = browser.filter(want); let i = 0; // browser tests: four at a time
  await Promise.all(Array.from({ length: Math.min(4, list.length) }, async () => { while (i < list.length) { const f = list[i++], r = await run(f); results.push(r); console.log(`${r.ok ? 'pass' : 'FAIL'}  ${f} (${r.secs}s)${r.ok ? '' : '  — ' + r.why.join('; ')}`); } }));
  const bad = results.filter(r => !r.ok);
  for (const r of bad) console.log(`\n----- ${r.file} -----\n${r.out.slice(-3000)}`);
  for (const f of fs.readdirSync(__dirname)) if (f.endsWith('.png')) fs.unlinkSync(path.join(__dirname, f)); // screenshots some tests take along the way
  console.log(`\n${results.length - bad.length} of ${results.length} tests passed${bad.length ? ' — failed: ' + bad.map(r => r.file).join(', ') : ''}`);
  process.exitCode = bad.length ? 1 : 0;
})();
