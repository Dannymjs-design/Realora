// Runs every test and says which passed:  node tests/run_all.js   (add "unit" to run only the plain-Node ones)
// The *_unit.js tests need nothing installed. The others drive the real script in a headless browser against a mocked Real and a
// stand-in Claude (npm i puppeteer; set PUPPETEER_EXECUTABLE_PATH to use a Chrome you already have). Nothing here talks to Real
// or to Anthropic. A test passes when it exits cleanly, reports no page errors, no "WRONG" line, and only ever used GET on Real.
// 1.70.0: the unit tests run side by side too — RP_JOBS at a time (default: the machine's cores, 4 at most; RP_JOBS=1 one after
// another as before), each in its own process as before: 248 files one after another passed GitHub's 30-minute limit. And in a
// shallow clone (a cloud session's checkout) the whole history is fetched first (git fetch --unshallow; RP_NO_FETCH=1 leaves it),
// because some tests compare the script with older versions of it (git show <commit>, tests/_git.js) — a comparison whose commit
// is missing in a shallow clone fails, so a local run checks what CI checks (fetch-depth: 0).
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.join(__dirname, '..');
const { NO_HISTORY } = require('./_git');
const JOBS = Math.max(1, Math.floor(+process.env.RP_JOBS) || Math.min(4, typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length));
const all = fs.readdirSync(__dirname).filter(f => f.endsWith('.js') && !f.startsWith('_') && f !== 'run_all.js').sort();
const unit = all.filter(f => f.endsWith('_unit.js')), browser = all.filter(f => !f.endsWith('_unit.js'));
const only = process.argv.slice(2);
const want = f => !only.length || only.some(o => (o === 'unit' ? f.endsWith('_unit.js') : o === 'browser' ? !f.endsWith('_unit.js') : f.includes(o)));

/** A file's own time limit, in minutes, where one is named — every other file 30, 12 before 1.83.5 (1.70.12, fix round 6: preview_check.js builds every view
 *  of the panel, phone and desktop, and took 9–10 minutes alone on 1.70.11; side by side with others it passed 12 — its views are never cut to fit). */
const LIMIT_MIN = { 'preview_check.js': 45, 'v1790_payload_unit.js': 40, 'v1800_unit.js': 40, 'v1800_models_unit.js': 40 };
const limitOf = file => LIMIT_MIN[file] || 30; // (1.83.5: 12 before — with four agents' work on the machine v1292_kalshi_unit.js, five minutes alone, was cut off at 12 with nothing wrong in it)
function run(file) {
  return new Promise(resolve => {
    const t0 = Date.now(), c = spawn(process.execPath, [path.join(__dirname, file)], { cwd: ROOT });
    let out = '';
    c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; });
    const timer = setTimeout(() => { out += `\n(timed out after ${limitOf(file)} minutes)`; c.kill('SIGKILL'); }, limitOf(file) * 60000);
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
/** In a shallow clone: the whole history, before any test reads an older version (see the head of this file). */
function history() {
  const git = (args, o = {}) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...o });
  let shallow = false; try { shallow = git(['rev-parse', '--is-shallow-repository']).trim() === 'true'; } catch { return; } // (no git: nothing to fetch)
  if (!shallow) return;
  if (process.env.RP_NO_FETCH) { console.log('A shallow clone, RP_NO_FETCH set: the history is not fetched — a comparison with an older version whose commit is missing fails.'); return; }
  console.log('A shallow clone: fetching the whole history first (git fetch --unshallow) — some tests compare the script with older versions of it, as CI does…');
  try { git(['fetch', '--quiet', '--unshallow'], { timeout: 5 * 60000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }); console.log('…fetched.'); }
  catch (e) { console.log(`…could not (${String(e.stderr || e.message || e).trim().split('\n').pop().slice(0, 200)}): a comparison whose commit is missing fails — fetch the history (git fetch --unshallow) and run again.`); }
}
/** files, n at a time, each reported as it ends. */
async function runAll(files, n, results) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, files.length) }, async () => { while (i < files.length) { const f = files[i++], r = await run(f); results.push(r); console.log(`${r.ok ? 'pass' : 'FAIL'}  ${f} (${r.secs}s)${r.ok ? '' : '  — ' + r.why.join('; ')}`); } }));
}
(async () => {
  const results = [], t0 = Date.now(), units = unit.filter(want), list = browser.filter(want);
  if (units.length || list.length) history();
  if (units.length) console.log(`${units.length} unit test${units.length > 1 ? 's' : ''}, ${Math.min(JOBS, units.length)} at a time (RP_JOBS)`);
  await runAll(units, JOBS, results);
  // (1.83.5) A unit file that failed beside the others is run once more, alone: wrong again, it is wrong; right alone, the machine was busy — it passes and is named at the end, with what failed,
  // so that what it waits for or measures by the clock is mended (tests/_cpu.js; a wait for the thing itself, never for so many ms).
  const again = units.length > 1 ? results.filter(r => !r.ok) : [], right = [];
  for (const r of again) { const x = await run(r.file); console.log(`${x.ok ? 'right alone' : 'WRONG ALONE'}  ${r.file} (${x.secs}s)${x.ok ? '' : `  — ${x.why.join('; ')}`}`); if (x.ok) { right.push(`  ${r.file}: ${r.why.join('; ')}`); results[results.indexOf(r)] = x; } }
  await runAll(list, 4, results); // browser tests: four at a time
  const bad = results.filter(r => !r.ok);
  for (const r of bad) console.log(`\n----- ${r.file} -----\n${r.out.slice(-3000)}`);
  const nh = results.flatMap(r => (r.out.match(new RegExp(`^${NO_HISTORY} .*$`, 'gm')) || []).map(l => `  ${r.file}: ${l.slice(NO_HISTORY.length + 1)}`));
  if (right.length) console.log(`\nFailed beside the others and right alone (a busy machine; what they wait for or measure is to be mended):\n${right.join('\n')}`);
  if (nh.length) console.log(`\nComparisons with an older version that cannot run — no branch holds their commit (tests/_git.js):\n${nh.join('\n')}`);
  const slow = [...results].sort((a, b) => b.secs - a.secs).slice(0, 5).map(r => `${r.file} ${r.secs}s`).join(', ');
  if (results.length > 1) console.log(`\n${Math.round((Date.now() - t0) / 1000)} s in all — the slowest: ${slow}`);
  for (const f of fs.readdirSync(__dirname)) if (f.endsWith('.png')) fs.unlinkSync(path.join(__dirname, f)); // screenshots some tests take along the way
  console.log(`\n${results.length - bad.length} of ${results.length} tests passed${bad.length ? ' — failed: ' + bad.map(r => r.file).join(', ') : ''}`);
  process.exitCode = bad.length ? 1 : 0;
})();
