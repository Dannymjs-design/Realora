// 1.83.5 — how long a piece of work takes, for the tests that hold it to so many ms. By the clock it is slower on a machine busy with other tests, through no fault of the panel's
// (sixty games drawn again: 69 ms where a free machine takes under 10): so it is the processor time it used (or the clock's, where that is less: on a free machine the two are one), the least of n goes.
const wall = () => Number(process.hrtime.bigint()) / 1e6, cpu = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; }; // (cpuUsage, not threadCpuUsage: that one moves in steps of 4 ms)
/** cpuMs(f, n) → the ms f() takes, the least of n goes (5). */
const cpuMs = (f, n = 5) => { let best = Infinity; for (let i = 0; i < n; i++) { const c = cpu(), w = wall(); f(); best = Math.min(best, cpu() - c, wall() - w); } return best; };
module.exports = { cpuMs };
