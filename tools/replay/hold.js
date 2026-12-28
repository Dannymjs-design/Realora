#!/usr/bin/env node
// hold (feedback batch, Dec 27 2026) — "hold, watch or exit" on a saved line, replayed: every regular of a finished game with a line of his own (the .5 nearest his number from
// before the game), the panel's own chance for it (sxEstTn, the number his page and the main screen show) at every 30 seconds of play, and what the line came to.
//   WORK=<folder> BF=<backfill> node tools/replay/hold.js price <sport> [--file=<script>]     → WORK/hold/<sport>.json (Real is never asked; shut games are left out: held.js)
//   WORK=<folder> node tools/replay/hold.js score [<sport> …] [--file=<script>]              → how often EXIT was right, how early, how often the word changed; beside plain rules
// A finished feed has no minutes: basketball is priced by the clock here, by the minutes in the panel. No reading, no injury list, no line of Real's.
'use strict';
process.env.TZ = 'America/New_York';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { work, bf } = require('./work'), RD = Date, arg = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=').slice(1).join('=');
const REPO = path.join(__dirname, '..', '..'), FILE = arg('file') || path.join(REPO, 'real-predictor.user.js'), [, , cmd, ...rest] = process.argv, SPS = rest.filter(a => !a.startsWith('--')), out = path.join(work(), 'hold');
const rd = f => { try { return JSON.parse(zlib.gunzipSync(fs.readFileSync(f))); } catch { return null; } };
const ST = { nba: { p: ['pts', 'reb', 'ast', 'pra', '3pm'], min: { pts: 6, reb: 3, ast: 2, pra: 10, '3pm': 0.9 } }, nfl: { p: ['pyds', 'cmp', 'ptd', 'ruyds', 'car', 'reyds', 'rec'], min: { pyds: 100, cmp: 10, ptd: 0.8, ruyds: 20, car: 6, reyds: 20, rec: 2 } } }; ST.ncaaf = ST.nfl;
const LEN = { nba: 720, nfl: 900, ncaaf: 900 };
function price(sp) {
  let NOW = RD.now(); class VD extends RD { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } } globalThis.Date = VD;
  const HELD = require('./held'), { fromFiles } = require('./recon'), { load } = require(path.join(REPO, 'tests', '_script'));
  const S = load(['HM', 'hmB0', 'hmPack', 'hmTake', 'hmNames', 'hmListOf', 'hmPutL', 'hmGame', 'hmLiveLand', 'hmSel', 'hmDay', 'hmBegun', 'sxEstTn', 'sxEstB4', 'sxStatBy', 'sxValP', 'hmFresh', 'sxVer', 'HM_BULK'].map(n => (n === 'sxVer' ? '~sxVer' : n)), {}, { file: FILE });
  const dir = bf(), G = new Map(), days = new Map(); for (const f of fs.readdirSync(path.join(dir, 'days', sp)).sort()) { const j = rd(path.join(dir, 'days', sp, f)), d = f.slice(0, 10); if (!j) continue; days.set(d, j); for (const g of (j.content && j.content.games) || []) if (/final|closed/i.test(g.status) && !HELD.shut(sp, { id: g.id, at: g.dateTime })) G.set(g.id, { ...g, d }); }
  const L = [...G.values()].sort((a, b) => RD.parse(a.dateTime) - RD.parse(b.dateTime)), file = (g, k) => path.join(dir, 'games', sp, `${g.id}.${k}.json.gz`), R = [], B = S.hmB0(); B.sp = sp; B.sig = 'x'; B.chk = 9e15; B.lo = '2000-01-01'; if (S.HM_BULK[sp]) S.HM.B.set(sp, B); else S.HM.C.set(sp, B); let n = 0, skip = 0, dy = '';
  const add = (g, st) => { const K = S.hmPack((st.playerBoxScores || []).map(r => ({ ...r, gameId: g.id, homeTeamId: g.homeTeamId, awayTeamId: g.awayTeamId, homeTeam: g.homeTeam, awayTeam: g.awayTeam, homeTeamScore: g.homeTeamScore, awayTeamScore: g.awayTeamScore, seasonType: g.seasonType, season: g.season, gameStatus: 'final', dateTime: g.dateTime, day: g.day })), sp); for (const [d, D] of Object.entries(K.d)) S.hmTake(B, d, D, sp); S.hmNames(B, K.P, K.T); B.lo = '2000-01-01'; };
  const wait = []; for (const g of L) {
    const t0 = RD.parse(g.dateTime), ST0 = rd(file(g, 'stats')); if (!ST0) { skip++; continue; } NOW = t0 + 60e3; while (wait.length && RD.parse(wait[0][0].dateTime) < t0 - 6 * 36e5) add(...wait.shift()); wait.push([g, ST0]);
    const F = rd(file(g, 'feed')), Q = F && fromFiles(sp, g.id, F, ST0, 30, { pb: true }); if (!Q || !Q.ok) { skip++; continue; } S.HM.X.clear(); S.HM.L.clear(); { const j = days.get(g.d); S.hmPutL(`${sp}|${S.hmDay()}`, S.hmListOf({ content: { ...j.content, games: [{ ...g, status: 'scheduled', isClosed: false, homeTeamScore: null, awayTeamScore: null }] } }, sp, S.hmDay())); }
    const pool = []; for (const pid of new Set((ST0.playerBoxScores || []).map(r => String(r.playerId)))) { const sel = S.hmSel(sp, pid); if ((B.byP.get(pid) || []).length < 5 || !sel.tid) continue; for (const k of ST[sp].p) { const s = S.sxStatBy(sp, 'p', null, k, sel.pos || ''); if (!s || s.key !== k) continue; let e = null; try { e = S.sxEstB4(sel, { stat: k, gm: String(g.id) }); } catch { e = null; } if (!e || !(e.v >= ST[sp].min[k])) continue; const row = ST0.playerBoxScores.find(r => String(r.playerId) === pid), sv = (row.statValues || []).filter(v => v.value != null).map(v => [v.label, String(v.value)]); const fin = row.didNotPlay ? null : S.sxValP(s, sp, { sv }); if (fin == null || !Number.isFinite(+fin)) continue; pool.push({ pid, sel, k, s, v0: +e.v.toFixed(2), line: Math.max(0.5, Math.floor(e.v) + 0.5), fin: +fin, P: [] }); } }
    for (const st of Q.states) { if (st.kind !== 'grid' || st.g.period > 4) continue; const el = (st.g.period - 1) * LEN[sp] + LEN[sp] - (60 * (+st.g.timeRemainingMinutes || 0) + (+st.g.timeRemainingSeconds || 0)); NOW = t0 + 6e4 + el * 2400; S.HM.X.delete(String(g.id)); const gr = S.hmGame({ ...g, ...st.g, status: 'inprogress', isClosed: false, homeTeamScore: st.sc[1], awayTeamScore: st.sc[0] }, sp); S.hmLiveLand(gr, { playerBoxScores: st.pb }); const X = S.HM.X.get(gr.id); if (!X) continue;
      for (const x of pool) { const y = X.m.get(x.pid), h = y ? S.sxValP(x.s, sp, y) : 0, z = S.sxEstTn(x.sel, { stat: x.k, line: x.line, gm: gr.id, gr }, Number.isFinite(+h) ? +h : 0); if (z && z.p != null) x.P.push([el, +(+z.p).toFixed(3), +h || 0, +z.v.toFixed(1), Math.abs(st.sc[0] - st.sc[1])]); } }
    for (const { sel, s, ...x } of pool) if (x.P.length > 20) R.push({ g: g.id, d: g.d, pos: sel.pos || '', ...x }); n++; if (n % 20 === 0) console.log(`${sp}: ${n} games, ${R.length} lines`);
  }
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, `${sp}.json`), JSON.stringify(R)); console.log(`${sp}: ${n} games priced, ${skip} without what it takes, ${R.length} lines`);
}
const med = L => (L.length ? L.sort((a, b) => a - b)[L.length >> 1].toFixed(1) : '-');
function score(sps) {
  const { load } = require(path.join(REPO, 'tests', '_script')), S = load(['sxHxStep'], {}, { file: FILE });
  for (const sp of sps.length ? sps : ['nba', 'nfl']) {
    const R = JSON.parse(fs.readFileSync(path.join(out, `${sp}.json`), 'utf8')), reg = 4 * LEN[sp], L = R.flatMap(x => ['o', 'u'].map(sd => ({ x, sd, won: sd === 'o' ? x.fin > x.line : x.fin < x.line, P: x.P.map(([e, p, h]) => [e, sd === 'o' ? p : 1 - p, h]) })));
    console.log(`\n${sp}: ${new Set(R.map(x => x.g)).size} games, ${R.length} lines, each from both sides`);
    const say = (n, L, look) => { let ex = 0, ok = 0, back = 0, ch = 0; const left = [], lost = L.filter(l => !l.won).length; for (const l of L) { const z = look(l); if (z.at != null) { ex++; if (!l.won) { ok++; left.push((reg - z.at) / 60); } } back += z.back || 0; ch += z.ch || 0; } console.log(`  ${n}: EXIT on ${ex} of ${L.length}, right ${(100 * ok / ex).toFixed(1)} in 100, ${(100 * ok / lost).toFixed(0)} in 100 of the lost ones, ${med(left)} min of play left; taken back ${(back / ex).toFixed(2)} times each, the word changed ${(ch / L.length).toFixed(2)} times a line`); };
    const ours = l => { const m = {}; let w = '', at = null, back = 0, ch = 0; for (const [e, p, h] of l.P) { if (h > l.x.line) break; const n = S.sxHxStep(m, p, e, 0, l.P[0][1]); if (w && n !== w) { ch++; if (w === 'e') back++; } if (n === 'e' && at == null) at = e; w = n; } return { at, back, ch }; }, first = f => l => { const z = l.P.find(x => x[2] <= l.x.line && f(x, l)); return { at: z ? z[0] : null }; };
    say('every line, ours', L, ours); say('the likelier side, ours', L.filter(l => l.P[0][1] >= 0.5), ours); say('every line, the first look under an even chance', L, first(x => x[1] < 0.5));
    const O = L.filter(l => l.sd === 'o'); say('Overs, ours', O, ours); for (const f of [0.5, 0.75]) say(`Overs, behind the pace from ${f} of the game on`, O, first((x, l) => x[0] >= f * reg && x[2] / (x[0] / reg) < l.x.line));
  }
}
if (cmd === 'price') SPS.forEach(price); else if (cmd === 'score') score(SPS); else { console.error('hold.js price <sport> | score [<sport> …]'); process.exit(2); }
