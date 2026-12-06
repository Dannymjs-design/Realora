// 1.46 — the review's findings, one check (or a few) each; every one fails on the build before the fixes (55a3756):
//   1. the panel's own lines' correction undid itself — looked up by a line's chance before the correction, filed by the corrected one;
//   2. a near line of a pitcher's (a goalie's, a passer's) number took the record of another role's;
//   3. the one-time seed of the own lines' record also filed reviews the learner then put back (counted twice);
//   4. ⚙ said the prompt cache "saved $0.08 more" when it had cost that much more.
//   node tests/v146_review_unit.js          (V146_FILE=<an older copy of the script> runs the same checks on it)
const { load, check, done } = require('./_script');

const NAMES = ['genCalShift', 'genCalAdd', 'calibBucket', 'gradeGen', 'learnInputs', 'learnInputsBack', 'getLearn', 'learnSave', 'learnReconcile', 'learnWalkStep', 'updateLearn',
  'nearLine', 'nearBias', 'nearCheck', 'cacheSavedTxt', 'addSpend', 'spendToday'];
const mk = (store = { settings: {} }, o = {}) => load(NAMES, store, { ...(process.env.V146_FILE ? { file: process.env.V146_FILE } : {}), ...o });

(async () => {
  // ── 1. the panel's own lines: filed by the chance the correction is looked up by ──────────────────────────────────────────────────
  {
    const S = mk();
    const R = {};
    S.genCalAdd(R, 'pre', { kind: 'prop:points', d: 'over', c: 70, c0: 82, done: 'won' });
    check('1. a line shown at 70% after the record lowered it from 82% is filed at 82% (80-84), the chance the correction is looked up by', !!R.cal?.pre?.['prop:points|over']?.['80-84'] && !R.cal.pre['prop:points|over']['70-74'], R.cal?.pre?.['prop:points|over']);
    // the probe's loop: 40 lines a day, every one 10 points overconfident, 120 days — the record filled as gradeGen fills it (c shown, c0 before)
    let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const L = { gen: { pre: { w: 0, l: 0, bands: {} } } }; let gap = 0, n = 0;
    for (let day = 1; day <= 120; day++) for (let i = 0; i < 40; i++) {
      const raw = 60 + Math.floor(rnd() * 36), truth = (raw - 10) / 100, sh = S.genCalShift(L, 'pre', 'prop:points', 'over', raw), shown = Math.max(1, Math.round(raw + (sh.d < 0 ? sh.d : 0))), won = rnd() < truth;
      S.genCalAdd(L.gen, 'pre', { kind: 'prop:points', d: 'over', c: shown, ...(shown < raw ? { c0: raw } : {}), done: won ? 'won' : 'lost' });
      const e = L.gen.pre, b = ((e.bands ||= {})[S.calibBucket(shown)] ||= { n: 0, won: 0, sum: 0 }); b.n++; b.sum += shown; if (won) b.won++; // (1.28's bands, as updateLearn fills them)
      if (day > 100) { gap += shown - truth * 100; n++; }
    }
    check('…so the correction holds: lines 10 points too sure are shown within 2.5 of how they come in after 100 days (it faded to ~5 before)', gap / n < 2.5, +(gap / n).toFixed(2));
    // gradeGen's rows carry it, and the daily walk keeps it
    const BOS = { id: 1, key: 'BOS', name: 'Bruins' }, TOR = { id: 2, key: 'TOR', name: 'Maple Leafs' };
    const fin = { id: 501, sport: 'nhl', season: 2026, status: 'final', isClosed: true, awayTeamId: 1, homeTeamId: 2, awayTeam: BOS, homeTeam: TOR, dateTime: new Date(Date.now() - 4 * 3600e3).toISOString(),
      period: 3, periodName: '3rd', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 4, homeTeamScore: 3 };
    const box = { playerBoxScores: [], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', awayTeamScore: 2, homeTeamScore: 1 }, { label: '3rd', awayTeamScore: 1, homeTeamScore: 1 }], teamBoxScores: [] }, stats: { injuries: [] } };
    const gen = { v: 1, bar: 60, team: [{ gen: 1, market: 'Total Goals', pick: 'Over 5.5', confidence: 61, alt_pick: '', alt_confidence: 0, team: 'game', counts: 'score', reason: 'r', own_cal: { m: { from: 71 } } }], props: [] };
    const rec = { at: 7, kind: 'pre', sport: 'nhl', label: 'BOS @ TOR', names: { a: ['BOS', 'Bruins'], h: ['TOR', 'Maple Leafs'] }, bar: 60, pred: { projected_points: { away: 3.2, home: 2.9 }, period_points: [], team_picks: [], player_props: [] }, gen };
    const gr = S.gradeGen(rec, 'nhl', fin, box, false), row = gr?.rows?.[0];
    check('…gradeGen\'s row keeps the chance before the correction beside the one shown (71 / 61)', row && row.c === 61 && row.c0 === 71 && row.done === 'won', gr);
    const I = S.learnInputs({ gen: gr }, 'pre'), back = S.learnInputsBack(I).gen.rows[0];
    check('…and the review keeps it for the daily walk', back && back.c0 === 71 && back.c === 61, I.gn);
    // '*': every own line of that kind of reading, by the chance before the correction — started from 1.28's bands (lines graded before 1.46)
    const R2 = { pre: { w: 5, l: 3, bands: { '70-74': { n: 20, won: 10, sum: 1440 } } } };
    S.genCalAdd(R2, 'pre', { kind: 'prop:goals', d: 'under', c: 60, c0: 72, done: 'won' });
    check('…the pooled table starts from 1.28\'s bands and adds the line by its chance before the correction', R2.cal?.pre?.['*']?.['70-74']?.n === 21 && R2.pre.bands['70-74'].n === 20, R2.cal?.pre?.['*']);
    (((R2.cal ||= {}).pre ||= {})['*'] ||= {})['70-74'] = { n: 40, won: 34, sum: 2880 }; // (pooled since: 85% at 72 said — no lowering)
    R2.pre.bands['70-74'] = { n: 40, won: 12, sum: 2880 };  // (1.28's bands, by the shown chance, say 30%)
    check('…and the correction is looked up there, not in 1.28\'s bands of shown chances', S.genCalShift({ gen: R2 }, 'pre', 'prop:cards', 'over', 72).d === 0, S.genCalShift({ gen: R2 }, 'pre', 'prop:cards', 'over', 72));
  }

  // ── 2. near lines: a pitcher's, a goalie's or a passer's number by its own role's record ─────────────────────────────────────────
  {
    const S = mk();
    const L = { projErr: { pre: { K: { n: 300, sum: 90 }, 'K (pitchers)': { n: 60, sum: -30 }, H: { n: 400, sum: 80 }, 'H (pitchers)': { n: 60, sum: -60 }, INT: { n: 500, sum: 60 }, 'INT (passers)': { n: 40, sum: -20 } } } };
    const pitcher = { player: 'Gerrit Cole', team: 'NYY', stats: [{ stat: 'IP', value: 6 }, { stat: 'K', value: 5.6 }, { stat: 'H', value: 4.8 }, { stat: 'ER', value: 2.4 }] };
    const batter = { player: 'Aaron Judge', team: 'NYY', stats: [{ stat: 'AB', value: 4 }, { stat: 'H', value: 1.2 }, { stat: 'SO', value: 1.3 }] };
    const pred = { player_projections: [pitcher, batter], team_picks: [], player_props: [] };
    const so = { player: 'Gerrit Cole', market: 'Strikeouts', pick: 'over', line: 'Over 5.5', projection: 5.6, confidence: 60 };
    const nl = S.nearLine(so, true, false, 'mlb', pred, null, null);
    check('2. a pitcher\'s Strikeouts line is keyed by the pitchers\' record ("K (pitchers)")', nl && nl.keys.includes('K (pitchers)') && !nl.keys.includes('K'), nl && nl.keys);
    const b = S.nearBias(L, nl);
    check('…and takes the pitchers\' bias (projected too few: −0.5 a start, shrunk), never the batters\' +0.3', b && b.n === 60 && b.b < 0, b);
    const p = { player_props: [{ ...so }], team_picks: [], player_projections: pred.player_projections };
    S.nearCheck(p, 'mlb', () => 60, L, {});
    check('…so nearCheck lowers nothing on it (the pitchers\' record runs low, and it only ever lowers)', p.player_props[0].confidence === 60 && !p.player_props[0].cut, p.player_props[0]);
    const ha = S.nearLine({ player: 'Gerrit Cole', market: 'Hits Allowed', pick: 'over', line: 'Over 4.5', projection: 4.8, confidence: 62 }, true, false, 'mlb', pred, null, null);
    check('…his Hits Allowed by "H (pitchers)"', ha && ha.keys.join() === 'H (pitchers)', ha && ha.keys);
    const bh = S.nearLine({ player: 'Aaron Judge', market: 'Hits', pick: 'over', line: 'Over 0.5', projection: 1.2, confidence: 66 }, true, false, 'mlb', pred, null, null);
    check('…a batter\'s Hits by the batters\' "H"', bh && bh.keys.includes('H') && bh.keys.every(k => !/\(/.test(k)), bh && bh.keys);
    const unk = S.nearLine({ player: 'Someone Else', market: 'Strikeouts', pick: 'over', line: 'Over 5.5', projection: 5.4, confidence: 60 }, true, false, 'mlb', pred, null, null);
    check('…a player with no projection to tell his role by: no measured bias at all (never the wrong role\'s)', unk && unk.keys.length === 0 && S.nearBias(L, unk) == null, unk && unk.keys);
    const qbPred = { player_projections: [{ player: 'Josh Allen', team: 'BUF', stats: [{ stat: 'C/ATT', value: '22/34' }, { stat: 'PYDS', value: 250 }, { stat: 'INT', value: 0.7 }] }, { player: 'Fred Warner', team: 'SF', stats: [{ stat: 'TKL', value: 7 }, { stat: 'INT', value: 0.3 }] }] };
    const qb = S.nearLine({ player: 'Josh Allen', market: 'Interceptions', pick: 'over', line: 'Over 0.5', projection: 0.7, confidence: 55 }, true, false, 'nfl', qbPred, null, null);
    const lb = S.nearLine({ player: 'Fred Warner', market: 'Interceptions', pick: 'under', line: 'Under 0.5', projection: 0.3, confidence: 74 }, true, false, 'nfl', qbPred, null, null);
    check('…a quarterback\'s Interceptions by the passers\' record, a linebacker\'s by the defenders\'', qb && qb.keys.join() === 'INT (passers)' && lb && lb.keys.join() === 'INT', [qb && qb.keys, lb && lb.keys]);
    const nba = S.nearLine({ player: 'Jalen Brunson', market: 'Threes', pick: 'over', line: 'Over 2.5', projection: 2.9, confidence: 55 }, true, false, 'nba', { player_projections: [] }, null, null);
    check('…a sport whose record keeps no role apart is as before (no projection needed)', nba && nba.keys.length > 0 && nba.keys.every(k => !/\(/.test(k)), nba && nba.keys);
  }

  // ── 3. the seed never files a review the learner then puts back ──────────────────────────────────────────────────────────────────
  {
    const st = { settings: {} }, S = mk(st);
    const L = S.getLearn('mlb'); L.games = 3; L.kindSeeded = 1; S.learnSave('mlb', L);
    const at = Date.now() - 864e5, rows5 = [['p', 'prop:hits', 62, 1, 'won'], ['p', 'prop:hits', 63, 1, 'lost']];
    st['pred:mlb:1'] = { at: at - 3600e3, sport: 'mlb', pred: { team_picks: [], player_props: [] },
      graded: { at, picks: [], learn: { kind: 'pre', scoreErr: null, mixErr: null, rangeHits: null, playbook: [], pb: null, gn: { live: false, rows: rows5 }, cn: 0, sg: null, sr: null, sv: 1 } } };
    let more = true, k = 0; while (more && k++ < 10) more = S.learnWalkStep();
    const L2 = S.getLearn('mlb'), t = L2.gen?.cal?.pre?.['prop:hits']?.['60-64'];
    check('3. a review from before 1.46 the learner never counted, put back by the walk: its two own lines filed once (not seeded as well)', L2.gen?.calSeeded === 1 && t && t.n === 2 && t.won === 1, { t, bands: L2.gen?.pre?.bands });
  }

  // ── 4. the cache's tally in words: what it cost more is never "saved" ────────────────────────────────────────────────────────────
  {
    const S = mk();
    S.addSpend(0.08, 'cache'); S.addSpend(-0.16, 'cache');
    const txt = S.cacheSavedTxt();
    check('4. a day the cache cost $0.08 more: "cost $0.08 more today", never "saved $0.08 more"', /Prompt cache: cost \$0\.08 more today/.test(txt) && !/saved \$0\.08 more/.test(txt), txt);
    S.addSpend(0.3, 'cache');
    check('…and a day it saved: "saved $0.22 today"', /Prompt cache: saved \$0\.22 today/.test(S.cacheSavedTxt()), S.cacheSavedTxt());
  }

  // ── 5. (from the full suite's v130_unit flake) Pause holds a read already waiting for its slot ───────────────────────────────────────
  {
    const fetched = [], held = [];
    const fetch = async (url) => {
      const pth = new URL(url).pathname; fetched.push(pth);
      if (/\/hold\//.test(pth)) await new Promise(r => held.push(r));
      const body = { ok: 1 };
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } };
    };
    const S = load(['realGetRaw', 'RUN_GATES', 'wrappedFetch'], { settings: {} }, { ...(process.env.V146_FILE ? { file: process.env.V146_FILE } : {}), fetch, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))) }); // (the harness's timers never fire unless handed in: Real's spacing at 3 ms, the 25 s read limit never)
    await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    const until = async (f, ms = 5000) => { const t0 = Date.now(); while (!f() && Date.now() - t0 < ms) await new Promise(r => setTimeout(r, 5)); return f(); };
    const ctl = new AbortController(), run = { paused: false, onScreen: () => true };
    S.RUN_GATES.set(ctl.signal, run);
    const a = S.realGetRaw('/hold/1'), b = S.realGetRaw('/hold/2'); // (two reads of something else hold both of Real's slots)
    await until(() => held.length === 2);
    const c = S.realGetRaw('/games/9/sport/nba/plays', { signal: ctl.signal }); // (the paused reading's next read: past the gate, waiting for a slot)
    await new Promise(r => setTimeout(r, 30));
    run.paused = true; run.pausedAt = Date.now(); // (Pause)
    held.splice(0).forEach(f => f()); await a; await b;
    await new Promise(r => setTimeout(r, 200));
    check('5. a read that was waiting for its slot when its reading was paused is not sent while paused', !fetched.includes('/games/9/sport/nba/plays'), fetched);
    run.paused = false; (run.waiters || []).splice(0).forEach(f => f()); // (Resume)
    await c;
    check('…and goes once it is resumed', fetched.includes('/games/9/sport/nba/plays'), fetched);
  }

  done();
})();
