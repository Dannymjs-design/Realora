// tools/watch/numbers.js — every live number the panel shows, against Real's own row at that moment.
//
// The owner, Dec 25 2026: "Missing stat/ wrong stats are a huge issue". games.js replays a recording into the panel and writes each view down
// (OUT/<sport>_<id>/step<NN>/panel.txt); this reads those views back beside the recording itself (WORK/snaps/<sport>_<id>) and says, for every
// number, whether it is Real's now, Real's a capture or two before (the panel had not read the newest one yet), or neither. No network.
//
//   WORK=<the recording> OUT=<games.js's folder> node tools/watch/numbers.js nba_23889 [nfl_19680 …]
//
// Checked: a player's opened row on the Projections tab (minutes and every column), the score in the head, "points so far", the score by part of
// the parts begun, threes. A score between two captures (14 where Real's went 12 → 16) is listed as neither: look at the plays before calling it wrong.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const WORK = process.env.WORK, OUT = process.env.OUT || (WORK && path.join(WORK, 'games-out')), keys = process.argv.slice(2);
if (!WORK || !keys.length) { console.error('WORK=<the recording> OUT=<games.js\'s folder> node numbers.js <sport>_<id> …'); process.exit(2); }
const gz = f => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)));
const nameOf = p => `${p.firstName || ''} ${p.lastName || ''}`.trim();
for (const key of keys) {
  const S = path.join(WORK, 'snaps', key), O = path.join(OUT, key), ix = fs.readFileSync(path.join(S, 'index.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l)), kept = new Map();
  const list = n => ix.filter(e => e.n === n).map(e => ({ t: Date.parse(e.at), f: e.f })), feeds = list('feed'), boxes = list('stats');
  const rd = f => { if (!kept.has(f)) kept.set(f, gz(path.join(S, f))); return kept.get(f); };
  /** The k-th newest capture at or before t (0: the newest). */
  const at = (L, t, k) => { const q = L.filter(e => e.t <= t), e = q[q.length - 1 - k]; return e ? rd(e.f) : null; };
  const everyone = new Set((rd(feeds[0].f).players || []).map(p => nameOf(p.player || p)));
  const n = { players: [0, 0, 0], game: [0, 0, 0] }, neither = []; let steps = 0;
  const judge = (kind, step, what, shown, real) => {
    n[kind][0]++; const eq = v => v != null && (String(v) === String(shown) || (/^-?[\d.]+$/.test(String(v)) && +v === +shown) || String(v).split('/')[0] === String(shown));
    if (eq(real(0))) n[kind][1]++; else if (eq(real(1)) || eq(real(2))) n[kind][2]++; else neither.push(`${step} ${what}: the panel ${shown}, Real ${real(0)} (before ${real(1)}, ${real(2)})`);
  };
  for (const step of fs.readdirSync(O).filter(x => /^step/.test(x) && fs.existsSync(path.join(O, x, 'panel.txt'))).sort((a, b) => +a.slice(4) - +b.slice(4))) {
    const tx = fs.readFileSync(path.join(O, step, 'panel.txt'), 'utf8'), t = Date.parse((/page clock (\S+)/.exec(tx) || [])[1]);
    if (!/served: (inprogress|final|closed)/.test(tx) || !/READING \/ Projections/.test(tx) || !at(feeds, t, 0) || !at(boxes, t, 0)) continue;
    steps++; const g = k => (at(feeds, t, k) || {}).game || null, b = k => at(boxes, t, k) || {}, G = g(0), ks = [G.awayTeam.key, G.homeTeam.key];
    // each player's opened row: "PTS" on a line, "4 › 30.0 …" on the next
    const i = tx.indexOf('Projections — every player opened'), names = new Set([...everyone, ...(b(0).playerBoxScores || []).filter(p => p.player).map(p => nameOf(p.player))]); let who = null, lab = null;
    if (i >= 0) for (const l0 of tx.slice(i).split('\n')) {
      const l = l0.replace(/ •.*/, '').split('\t')[0].trim(); if (/^=====/.test(l0) && who) break; if (names.has(l)) { who = l; lab = null; continue; }
      const m = /^([\d.:/-]+) › /.exec(l); if (!m) { if (/^[A-Z0-9+/%# -]{2,14}$/.test(l)) lab = l; continue; } if (!who || !lab) continue;
      const L = lab, W = who; lab = null;
      judge('players', step, `${W} ${L}`, m[1], k => {
        const r = (b(k).playerBoxScores || []).find(p => p.player && nameOf(p.player) === W), v = r && r.statValues ? r.statValues.find(s => s.label.toUpperCase() === L) : null;
        if (L === 'MIN') return r ? (v ? parseInt(v.value, 10) : Math.floor(+r.minutes || 0)) : 0; if (!r || !(r.statValues || []).length) return 0; return v ? v.value : null;
      });
    }
    // the game: the head's score, the points so far, the parts begun, threes
    const head = tx.slice(tx.indexOf('PANEL (as shown)'), tx.indexOf('READING — HEAD')), s = new RegExp(`(?:^|[^A-Z])${ks[0]}\\s*(\\d+)\\s*[–-]\\s*(\\d+)\\s*${ks[1]}`).exec(head), pts = k => (g(k) ? [g(k).awayTeamScore, g(k).homeTeamScore] : null);
    if (s) judge('game', step, 'the score', `${s[1]}-${s[2]}`, k => (pts(k) ? pts(k).join('-') : null));
    const so = /(\d+)\npoints so far/.exec(tx); if (so) judge('game', step, 'points so far', so[1], k => (pts(k) ? pts(k)[0] + pts(k)[1] : null));
    const j = tx.search(/Live(?: —|:) now › on track for/); if (j < 0) continue; const L = tx.slice(j, j + 900).split('\n'), cols = (L[1] || '').split('\t').map(x => x.replace(/[●\s]/g, ''));
    for (const side of [0, 1]) {
      (L.find(x => x.startsWith(`${ks[side]}\t`)) || '').split('\t').forEach((c, q) => {
        const v = /^(\d+)(?: ›|$)/.exec(c.trim()); if (!q || !v || !cols[q] || cols[q] === 'Final' || q > (+G.period || 1)) return; if (!/›/.test(c) && q === +G.period) return; // (a part not begun shows its projection alone)
        judge('game', step, `${ks[side]} ${cols[q]}`, v[1], k => { const p = ((b(k).gameBoxScore || {}).periods || [])[q - 1]; return p ? (side ? p.homeTeamScore : p.awayTeamScore) || 0 : null; });
      });
      const th = /^(\d+) ›/.exec(((L.find(x => x.startsWith('threes\t')) || '').split('\t')[side + 1] || '').trim());
      if (th) judge('game', step, `${ks[side]} threes`, th[1], k => { const T = ((b(k).gameBoxScore || {}).teamBoxScores || []).find(x => x.teamId === (side ? G.homeTeamId : G.awayTeamId)), v = T && T.statValues.find(x => x.label.toUpperCase() === '3FG'); return v ? v.value : null; });
    }
  }
  const say = a => `${a[0]} numbers: ${a[1]} Real's now, ${a[2]} a capture or two behind, ${a[0] - a[1] - a[2]} neither`;
  console.log(`${key} · ${steps} looks in play · the players' rows — ${say(n.players)} · the game's — ${say(n.game)}`); for (const x of neither.slice(0, 40)) console.log('  ' + x);
}
