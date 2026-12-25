// 1.29 (unit "half") — the reading's own moment, the halftime look and the last minutes, after "they scored 2 goals during the reading"
// (an NHL game; the same paths in every live sport). Plain Node through tests/_script.js: the real run(), liveCheck() and readingSteps()
// against a stand-in Real (GET only) and a stand-in Claude.
//   1. the stage follows the moment read: a reading begun before halfway whose gathering ran past it is the halftime look (or, a score
//      update, 'live2'); a reading made just before halfway counts as the look (nearHalf / halfCovered); lastAutoRun counts any in-game reading
//   2. no automatic reading in the last minutes or overtime (lateNoAuto) — Refresh still reads, and a game with no reading still gets one
//   3. the working line's "Score changed (…)" names the score Claude reads; the panel's own score follows the refresh
//   4. the head title says when its projected score was read once the score has moved ("read at 1-1: …")
//   5. picks the score settled while the reading was being made: marked (read_settled), kept, left out of Top picks and the tiles; the
//      panel's own lines settled then are left out; the tiles show ✓ / ✗ live too
//   6. every step of an in-game reading prices on the moment's own box (a box the live check read meanwhile never leaks in)
//   7. Edge gets an in-game reading's moment as its read time
//   review: a score update that crossed halfway is no halftime look; nearHalf by the sport's own halfway (baseball's 6th; none for tennis);
//      another tab's reading of the stage this one began as stops it; the LIVE line's score only with its box; a score update whose goal was
//      taken back while it gathered stops; a panel line shown as its open safer line is kept; the marks are kept out of the review, let go
//      when a score is taken back, and a settled safer line is counted in the line under the picks
const { load, check, done } = require('./_script');

const realNow = Date.now;
let skew = 0;
Date.now = () => realNow() + skew; // (the script shares this clock: the gathering can "take" 20 s)
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sleep = ms => new Promise(r => setTimeout(r, ms));

const NAMES = ['run', 'cur', 'view', 'settings', 'wrappedFetch', 'liveCheck', 'lateNoAuto', 'nearHalf', 'halfCovered', 'realHalf', 'pastHalfway', 'watchMode', 'headHtml', 'predHtml',
  'movedSince', 'edgeSummary', 'readSettled', 'genView', 'topPicks', 'rsRow', 'readSettledHtml', 'declineAuto', '~lastAutoRun', 'trackPick', 'NEAR_HALF', 'diag', 'boardPool', 'withRefs', 'cardsHtml', 'halfFracOf'];
const BASE = { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5', open: true } };

// ---- NHL: BOS @ TOR
const BOS = { id: 1, key: 'BOS', name: 'Bruins' }, TOR = { id: 2, key: 'TOR', name: 'Maple Leafs' };
const nhl = (a, h, period, min, sec = 0, more = {}) => ({ id: 501, sport: 'nhl', season: 2026, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: BOS, homeTeam: TOR,
  dateTime: new Date(realNow() - 70 * 60000).toISOString(), period, periodName: ['', '1st', '2nd', '3rd', 'OT'][period] || 'OT', timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h, ...more });
const nhlBox = (a, h) => ({ playerBoxScores: [], gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', awayTeamScore: a - 1, homeTeamScore: h - 1 }, { label: '3rd', awayTeamScore: null, homeTeamScore: null }],
  teamBoxScores: [{ teamId: 1, statValues: sv({ sog: 18, hits: 12, pim: 4 }) }, { teamId: 2, statValues: sv({ sog: 14, hits: 10, pim: 6 }) }] }, stats: { injuries: [] } });
const NHL_READ = { summary: 'BOS lead.', winner: { team: 'BOS', win_probability: 55, projected_score: 'BOS 4 - TOR 3' }, projected_points: { away: 3.6, home: 2.6 },
  period_points: [{ period: 'P1', away: 1, home: 1 }, { period: 'P2', away: 1.6, home: 0.8 }, { period: 'P3', away: 1.0, home: 0.8 }], team_stats: [], market_reads: [], player_projections: [], key_factors: ['LIVE NOW: x'], risks: ['LIVE NOW: y'], poll_picks: [] };
const NHL_PICKS = { team_picks: [
  { market: 'Total Goals', pick: 'Over 4.5', confidence: 72, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'LIVE NOW: x', risk_clear: 70 },
  { market: 'BOS Team Total', pick: 'Over 2.5', confidence: 70, team: 'BOS', counts: 'score', reason: 'r', against: 'a', risk: 'LIVE NOW: x', risk_clear: 70 },
  { market: 'TOR Team Total', pick: 'Under 2.5', confidence: 64, team: 'TOR', counts: 'score', reason: 'r', against: 'a', risk: 'LIVE NOW: x', risk_clear: 70 },
  { market: 'Total Goals', pick: 'Under 7.5', confidence: 68, team: 'game', counts: 'score', reason: 'r', against: 'a', risk: 'LIVE NOW: x', risk_clear: 70 }], player_props: [] };
const NAMES_NHL = { a: ['BOS', 'Bruins', 'Boston Bruins'], h: ['TOR', 'Maple Leafs', 'Toronto Maple Leafs'] };
const oldRec = (kind, live, more = {}) => ({ at: realNow() - 15 * 60000, ver: 'test', kind, sport: 'nhl', label: 'BOS @ TOR', names: NAMES_NHL, bar: 60, frac: 0.75, fracRaw: 0.75, live,
  pred: { projected_points: { away: 3, home: 3 }, winner: { team: 'BOS', win_probability: 52, projected_score: 'BOS 3 - TOR 3' }, team_picks: [{ market: 'Moneyline', pick: 'BOS', confidence: 52, team: 'BOS', counts: 'score', reason: 'r', against: 'a' }], player_props: [] }, ...more });

/** One tab: a stand-in Real (o.lightAt(n): the game the n-th /light answers with; o.stats(n): the box), a stand-in Claude (reading, then picks). */
function tab(o) {
  const st = JSON.parse(JSON.stringify({ ...BASE, ...(o.store || {}) }));
  const C = { lights: 0, claude: 0, steps: [], games: [], reads: [], methods: [] };
  const f = async (url, init) => {
    const p = new URL(url).pathname; C.reads.push(p); C.methods.push(String((init && init.method) || 'GET').toUpperCase()); let body = {};
    if (p === `/games/${o.id}/sport/${o.sport}/light`) { C.lights++; body = { game: { ...o.lightAt(C.lights) } }; }
    else if (p === `/games/${o.id}/sport/${o.sport}/stats`) body = o.stats ? o.stats(C.lights) : { playerBoxScores: [], gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } };
    else if (/\/players$/.test(p)) { if (o.slow) skew += 20000; body = { players: [] }; } // (collect only: the gathering "takes" 20 s — run()'s refresh reads again)
    else if (/^\/teams\/\d+\/sport\/\w+$/.test(p)) { const g = o.lightAt(1) || {}, id = +p.split('/')[2]; body = { team: (id === g.awayTeamId ? g.awayTeam : id === g.homeTeamId ? g.homeTeam : null) || {} }; } // (the side's own key, as Real's team page gives it)
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => body };
  };
  const S = { st, C };
  S.R = load(NAMES, st, { fetch: f, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
    claude: () => { C.claude++; C.steps.push(S.R.cur.step); C.games.push(S.R.cur.game ? `${S.R.cur.game.awayTeamScore}-${S.R.cur.game.homeTeamScore}` : null); if (o.onClaude) o.onClaude(S.R, C.claude); return C.claude % 2 ? o.reading : o.picks; } });
  S.open = async () => {
    await S.R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Object.assign(S.R.cur, { key: `${o.sport}:${o.id}`, gameId: o.id, sport: o.sport, watch: { id: o.id, sport: o.sport }, preds: { pre: null, live: null, half: null, live2: null } });
  };
  S.slots = () => Object.keys(st).filter(k => k.startsWith(`pred:${o.sport}:${o.id}`)).sort();
  S.slot = sfx => st[`pred:${o.sport}:${o.id}${sfx}`];
  return S;
}
const nhlTab = (lightAt, more = {}) => tab({ id: 501, sport: 'nhl', reading: NHL_READ, picks: NHL_PICKS, lightAt, stats: n => (more.boxAt ? more.boxAt(n) : nhlBox(2, 1)), ...more });

(async () => {
  // ============ 2. lateNoAuto — the last minutes and overtime ============
  {
    const S = tab({ id: 1, sport: 'nhl', lightAt: () => ({}) }), L = S.R.lateNoAuto;
    const G = (sport, period, min, sec = 0, more = {}) => ({ id: 1, sport, status: 'inprogress', isClosed: false, period, periodName: more.periodName ?? String(period), timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: 1, homeTeamScore: 2, ...more });
    const rows = [
      ['NHL 3rd 1:59', L(G('nhl', 3, 1, 59, { periodName: '3rd' }), 'nhl'), true], ['NHL 3rd 2:01', L(G('nhl', 3, 2, 1, { periodName: '3rd' }), 'nhl'), false],
      ['NHL 2nd 0:30', L(G('nhl', 2, 0, 30, { periodName: '2nd' }), 'nhl'), false], ['NHL OT 4:10', L(G('nhl', 4, 4, 10, { periodName: 'OT' }), 'nhl'), true],
      ['NHL level at "End 3rd"', L(G('nhl', 3, 0, 0, { periodName: 'End 3rd', awayTeamScore: 3, homeTeamScore: 3 }), 'nhl'), true],
      ['NBA 4th 1:30', L(G('nba', 4, 1, 30, { periodName: '4th' }), 'nba'), true], ['NBA 4th 2:30', L(G('nba', 4, 2, 30, { periodName: '4th' }), 'nba'), false],
      ['NFL 4th 1:00', L(G('nfl', 4, 1, 0, { periodName: '4th' }), 'nfl'), true], ['NFL 3rd 1:00', L(G('nfl', 3, 1, 0, { periodName: '3rd' }), 'nfl'), false],
      ['soccer 88\'', L(G('soccer', 2, 88, 0, { periodName: '2nd Half' }), 'soccer'), true], ['soccer 86\'', L(G('soccer', 2, 86, 0, { periodName: '2nd Half' }), 'soccer'), false],
      ['soccer extra time', L(G('soccer', 3, 95, 0, { periodName: 'ET1' }), 'soccer'), true],
      ['MLB bottom 9th', L(G('mlb', 9, null, null, { periodName: 'Bot 9th' }), 'mlb'), false], ['MLB 10th', L(G('mlb', 10, null, null, { periodName: 'Top 10th' }), 'mlb'), true],
      ['a game not started', L({ id: 1, sport: 'nhl', status: 'scheduled', period: 0 }, 'nhl'), false]];
    check('lateNoAuto: no automatic reading under 2:00 of the last regulation period (NHL, NBA, NFL), from 87\' of soccer\'s 2nd half, in overtime / extra time / extra innings, at a level "End …" — baseball only past regulation',
      rows.every(([, got, want]) => got === want), rows.filter(([, got, want]) => got !== want).map(([w, got]) => `${w}: ${got}`));
  }

  // ============ 1. nearHalf / halfCovered / watchMode ============
  {
    const S = tab({ id: 1, sport: 'nhl', lightAt: () => ({}) }), R = S.R;
    const r = (kind, fracRaw, more = {}) => ({ at: 1000 + fracRaw, kind, sport: 'nhl', live: { away: 1, home: 1 }, fracRaw, frac: fracRaw, ...more });
    check('nearHalf: the newest in-game reading made without a trigger within ~8% of the game before halfway (fracRaw ≤ 0.58) covers the halftime look; a triggered one, one made earlier or a pre-game one doesn\'t',
      R.NEAR_HALF === 0.58 && R.nearHalf(r('live', 0.56)) && R.nearHalf(r('live', 0.58)) && !R.nearHalf(r('live', 0.62)) && !R.nearHalf(r('live', 0.56, { trigger: 'score' })) && !R.nearHalf({ kind: 'pre', live: null, fracRaw: 1 }),
      [R.nearHalf(r('live', 0.56)), R.nearHalf(r('live', 0.62)), R.nearHalf(r('live', 0.56, { trigger: 'score' }))]);
    const P0 = { pre: { at: 1, kind: 'pre', live: null, fracRaw: 1 }, live: null, half: null, live2: null };
    check('halfCovered: a reading made without a trigger whose moment was past halfway (any slot) or the newest one near it covers the look; one made at 0.70 doesn\'t',
      R.halfCovered({ ...P0, live: r('live', 0.49, { atHalf: true }) }) && R.halfCovered({ ...P0, live: r('live', 0.55) }) && !R.halfCovered({ ...P0, live: r('live', 0.7) }) && !R.halfCovered(P0),
      [R.halfCovered({ ...P0, live: r('live', 0.49, { atHalf: true }) }), R.halfCovered({ ...P0, live: r('live', 0.55) }), R.halfCovered({ ...P0, live: r('live', 0.7) })]);
    check('review: …a score / drift update whose read crossed halfway is one of the two extra updates, never the look (a live2 at 0.497 with trigger score covers nothing)',
      !R.halfCovered({ ...P0, live: r('live', 0.83), live2: r('live2', 0.497, { atHalf: true, trigger: 'score', at: 2000 }) }) && !R.halfCovered({ ...P0, live2: r('live2', 0.45, { atHalf: true, trigger: 'drift' }) }), null);
    const b = (fracRaw, sport, more = {}) => r('live', fracRaw, { sport, ...more });
    const rowsH = [['NHL', R.halfFracOf('nhl'), 0.5], ['NBA', R.halfFracOf('nba'), 0.5], ['soccer', R.halfFracOf('soccer'), 0.5], ['MLB (the 6th: 4 of 9 innings left)', +R.halfFracOf('mlb').toFixed(4), 0.4444], ['college baseball', +R.halfFracOf('ncaabb').toFixed(4), 0.4444], ['tennis', R.halfFracOf('tennis'), null], ['UFC', R.halfFracOf('ufc'), null], ['golf', R.halfFracOf('golf'), null]];
    check('review: halfFracOf — the share left where pastHalfway calls the game past halfway, per sport (none for tennis, UFC, golf)', rowsH.every(([, got, want]) => got === want), rowsH.filter(([, got, want]) => got !== want));
    const rowsN = [['MLB 4th, outs known (0.611)', R.nearHalf(b(0.611, 'mlb')), false], ['MLB early 5th, outs known (0.556)', R.nearHalf(b(0.556, 'mlb')), false], ['MLB mid 5th (0.5)', R.nearHalf(b(0.5, 'mlb')), true], ['MLB 6th (0.44)', R.nearHalf(b(0.44, 'mlb')), true],
      ['tennis set 1 (every live tennis reading reads 0.5)', R.nearHalf(b(0.5, 'tennis')), false], ['UFC round 1', R.nearHalf(b(0.5, 'ufc')), false], ['NBA 0.56', R.nearHalf(b(0.56, 'nba')), true], ['NBA 0.62', R.nearHalf(b(0.62, 'nba')), false]];
    check('review: nearHalf by the sport\'s own halfway — baseball within ~8% of its 6th inning (0.524, not 0.58: a 4th or early-5th inning reading no longer stands in for the look); never tennis, UFC or golf (their fracRaw is 0.5 all match long)',
      rowsN.every(([, got, want]) => got === want), rowsN.filter(([, got, want]) => got !== want));
    R.cur.key = 'nhl:1'; R.cur.sport = 'nhl'; R.cur.game = nhl(1, 1, 2, 14); R.cur.game.id = 1;
    R.cur.preds = { ...P0, live: r('live', 0.7) };
    const wFar = R.watchMode(R.cur.preds.pre);
    R.cur.preds = { ...P0, live: r('live', 0.56) };
    const wNear = R.watchMode(R.cur.preds.pre);
    R.cur.preds = P0; R.cur.game = nhl(1, 1, 3, 1, 30); R.cur.game.id = 1;
    const wLate = R.watchMode(R.cur.preds.pre);
    check('watchMode: "a second look at halftime" is promised only where one can come — not after a reading made near halfway, nor in the last minutes / overtime', wFar === 'promise' && wNear === '' && wLate === '', { far: wFar, near: wNear, late: wLate });
  }

  // ============ 1. the stage follows the moment read (run()) ============
  {
    skew = 0;
    const S = nhlTab(n => (n >= 3 ? nhl(2, 2, 2, 9, 50) : nhl(2, 2, 2, 10, 40)), { slow: true });
    await S.open(); await S.R.run(false);
    const h = S.slot(':half');
    check('an opening reading begun before halfway (NHL 2nd 10:40) whose gathering ran past it (2nd 9:50) is saved as the halftime look — kind half, atHalf, a real halftime look',
      S.slots().join(',') === 'pred:nhl:501:half' && h?.kind === 'half' && h.atHalf === true && S.R.realHalf(h) && h.live?.clock === '9:50' && Array.isArray(h.halfScore), { slots: S.slots(), kind: h?.kind, atHalf: h?.atHalf, live: h?.live, halfScore: h?.halfScore });
    check('…its working line is the halftime look\'s from the moment it is read', /^Halftime update: /.test(S.C.steps[0] || ''), S.C.steps);
    check('…and lastAutoRun counts it (no automatic reading within the next 3 minutes)', S.R.lastAutoRun > 0 && Math.abs(S.R.lastAutoRun - Date.now()) < 60000, S.R.lastAutoRun);
    check('…GET only to Real', S.C.methods.every(m => m === 'GET'), [...new Set(S.C.methods)]);
  }
  {
    skew = 0;
    const S = nhlTab(n => (n >= 3 ? nhl(2, 2, 2, 9, 50) : nhl(2, 2, 2, 10, 40)), { slow: true });
    await S.open(); S.R.declineAuto('nhl:501', 'half'); await S.R.run(false);
    check('…unless you cancelled the halftime look of this game: it stays the live reading (made past halfway: the look is covered)', S.slots().join(',') === 'pred:nhl:501:live' && S.slot(':live').atHalf === true && S.R.halfCovered(S.R.cur.preds), { slots: S.slots(), atHalf: S.slot(':live')?.atHalf });
  }
  {
    skew = 0;
    const S = nhlTab(n => (n >= 3 ? nhl(2, 2, 2, 11, 0) : nhl(2, 2, 2, 12, 0)), { slow: true });
    await S.open(); await S.R.run(false);
    check('…a reading that stays before halfway is the live one, as before', S.slots().join(',') === 'pred:nhl:501:live' && S.slot(':live').atHalf === false, S.slots());
  }
  {
    skew = 0; // a score update (1-1 → 2-1) whose gathering ran past halfway, with a third goal meanwhile
    const S = nhlTab(n => (n >= 3 ? nhl(3, 1, 2, 9, 50) : nhl(2, 1, 2, 10, 40)), { slow: true, store: { 'pred:nhl:501:live': oldRec('live', { away: 1, home: 1, period: '2nd', pnum: 2, clock: '15:00' }) } });
    await S.open(); await S.R.run(false, { kind: 'half', rerun: true, reason: 'score', from: '1-1' });
    const u = S.slot(':live2');
    check('a score update that crossed halfway while it was gathered takes the late slot (live2) and stays an update (trigger score) — the earlier live reading kept',
      !!u && u.kind === 'live2' && u.trigger === 'score' && u.atHalf === true && S.slot(':live')?.live?.clock === '15:00', { slots: S.slots(), kind: u?.kind, trigger: u?.trigger });
    check('3. the working line names the score Claude reads ("Score changed (1-1 → 3-1)"), not the one the update began at (2-1)', S.C.steps.length >= 2 && S.C.steps.every(s => /^Score changed \(1-1 → 3-1\): /.test(s)), S.C.steps);
    check('…and the panel\'s own score is the refreshed one while Claude reads', S.C.games.every(g => g === '3-1'), S.C.games);
    check('review: …an update is no halftime look: it doesn\'t cover it', !S.R.halfCovered(S.R.cur.preds), Object.keys(S.R.cur.preds).filter(k => S.R.cur.preds[k]));
    // 4 minutes later the live check makes the halftime second look, as before 1.29 (one of the two extra updates was spent; the look is apart)
    const c1 = S.C.claude; skew += 240000; S.R.cur.phase = 'done';
    await S.R.liveCheck(); for (let i = 0; i < 80 && !S.slot(':half'); i++) await sleep(30);
    check('review: …4 minutes later the live check still makes the halftime look (base made it too; it is not one of the two extra updates)', S.C.claude === c1 + 2 && !!S.slot(':half') && S.R.realHalf(S.slot(':half')), { claude: S.C.claude - c1, slots: S.slots() });
  }
  {
    skew = 0; // review: two tabs — tab B saves its opening 'live' reading (made at 2nd 10:10, near halfway) while this tab's gathering runs past halfway
    const bRec = () => ({ at: Date.now(), ver: 'test', kind: 'live', sport: 'nhl', label: 'BOS @ TOR', names: NAMES_NHL, bar: 60, frac: 0.508, fracRaw: 0.5083, atHalf: false, live: { away: 2, home: 2, period: '2nd', pnum: 2, clock: '10:10' },
      pred: { projected_points: { away: 3, home: 3 }, winner: { team: 'BOS', win_probability: 52, projected_score: 'BOS 3 - TOR 3' }, team_picks: [], player_props: [] } });
    const S = nhlTab(n => (n >= 3 ? nhl(2, 2, 2, 9, 50) : nhl(2, 2, 2, 10, 40)), { slow: true });
    await S.open();
    const iv = setInterval(() => { if (S.C.reads.some(p => /\/players$/.test(p)) && !S.st['pred:nhl:501:live']) S.st['pred:nhl:501:live'] = bRec(); }, 1);
    await S.R.run(false); clearInterval(iv);
    check('review: another tab\'s reading of the stage this one began as (live), saved while this one gathered past halfway, stands — this tab pays for no second reading of nearly the same moment',
      S.C.claude === 0 && S.slots().join(',') === 'pred:nhl:501:live' && !S.slot(':half'), { claude: S.C.claude, slots: S.slots() });
  }
  {
    skew = 0; // review: a score update (1-1 → 2-1) whose refresh read 3-1 but whose box didn't come back in the 8 s: Claude reads collect's 2-1
    const S = nhlTab(n => (n >= 3 ? nhl(3, 1, 2, 12, 0) : nhl(2, 1, 2, 12, 40)), { slow: true, boxAt: n => (n >= 3 ? null : nhlBox(2, 1)), store: { 'pred:nhl:501:live': oldRec('live', { away: 1, home: 1, period: '2nd', pnum: 2, clock: '16:00' }) } });
    await S.open(); await S.R.run(false, { kind: 'half', rerun: true, reason: 'score', from: '1-1' });
    check('review: the refresh\'s score without its box isn\'t taken — the LIVE line stays on the score Claude reads (2-1), as the working line says',
      S.C.claude === 2 && S.C.games.every(g => g === '2-1') && S.C.steps.every(s => /^Score changed \(1-1 → 2-1\): /.test(s)) && S.slot(':live2') == null && S.slot(':live')?.trigger === 'score' && S.slot(':live')?.live?.away === 2,
      { games: S.C.games, steps: S.C.steps, slots: S.slots() });
  }
  {
    skew = 0; // review: a score update (1-1 → 2-1) whose goal Real took back while it gathered (the refresh reads 1-1 with its box)
    const was = oldRec('live', { away: 1, home: 1, period: '2nd', pnum: 2, clock: '16:00' });
    const S = nhlTab(n => (n >= 3 ? nhl(1, 1, 2, 12, 0) : nhl(2, 1, 2, 12, 40)), { slow: true, boxAt: n => (n >= 3 ? nhlBox(1, 1) : nhlBox(2, 1)), store: { 'pred:nhl:501:live': was } });
    await S.open(); S.R.cur.preds = { pre: null, live: was, half: null, live2: null }; S.R.cur.data = was;
    await S.R.run(false, { kind: 'half', rerun: true, reason: 'score', from: '1-1' });
    check('review: a score update whose score went back to the reading\'s while it gathered (a goal taken back) stops before Claude — no "Score changed (1-1 → 1-1)", nothing paid for, the reading on screen stays',
      S.C.claude === 0 && S.slots().join(',') === 'pred:nhl:501:live' && S.slot(':live').live.clock === '16:00' && S.R.cur.phase === 'done', { claude: S.C.claude, slots: S.slots(), phase: S.R.cur.phase, step: S.R.cur.step });
  }

  // ============ liveCheck: a reading near halfway is the look; the last minutes start nothing ============
  {
    skew = 0;
    const near = oldRec('live', { away: 2, home: 1, period: '2nd', pnum: 2, clock: '12:00' }, { fracRaw: 0.5667, frac: 0.567, at: realNow() - 20 * 60000 });
    const S = nhlTab(() => nhl(2, 1, 2, 9, 50), { store: { 'pred:nhl:501:live': near } });
    await S.open(); S.R.cur.preds = { pre: null, live: near, half: null, live2: null }; S.R.cur.data = near; S.R.cur.phase = 'done';
    await S.R.liveCheck(); await sleep(400);
    check('liveCheck past halfway after a reading made at 2nd 12:00 (fracRaw 0.567): no second full reading seconds later (nearHalf)', S.C.claude === 0 && S.slots().join(',') === 'pred:nhl:501:live', { claude: S.C.claude, slots: S.slots() });
    const far = oldRec('live', { away: 2, home: 1, period: '1st', pnum: 1, clock: '5:00' }, { fracRaw: 0.75, frac: 0.75, at: realNow() - 30 * 60000 });
    const S2 = nhlTab(() => nhl(2, 1, 2, 9, 50), { store: { 'pred:nhl:501:live': far } });
    await S2.open(); S2.R.cur.preds = { pre: null, live: far, half: null, live2: null }; S2.R.cur.data = far; S2.R.cur.phase = 'done';
    await S2.R.liveCheck(); for (let i = 0; i < 60 && !S2.slot(':half'); i++) await sleep(50);
    check('…after a reading made in the 1st, the halftime look still comes (as before)', S2.C.claude === 2 && !!S2.slot(':half'), { claude: S2.C.claude, slots: S2.slots() });
    const S3 = nhlTab(() => nhl(2, 1, 3, 1, 30), { store: { 'pred:nhl:501:live': far } });
    await S3.open(); S3.R.cur.preds = { pre: null, live: far, half: null, live2: null }; S3.R.cur.data = far; S3.R.cur.phase = 'done';
    await S3.R.liveCheck(); await sleep(400);
    check('…in the last 2:00 of the 3rd neither the halftime look nor a score update starts (lateNoAuto)', S3.C.claude === 0 && S3.slots().join(',') === 'pred:nhl:501:live', { claude: S3.C.claude, slots: S3.slots() });
  }

  // ============ 2. lateNoAuto in run() ============
  {
    skew = 0;
    const pre = oldRec('pre', null, { fracRaw: 1, frac: 1, at: realNow() - 3 * 3600e3 });
    const S = nhlTab(() => nhl(3, 3, 3, 1, 30), { store: { 'pred:nhl:501': pre } });
    await S.open(); await S.R.run(false);
    check('opening a game that has a reading in its last 2:00 shows it — no automatic reading', S.C.claude === 0 && S.R.cur.phase === 'done' && S.slots().join(',') === 'pred:nhl:501', { claude: S.C.claude, phase: S.R.cur.phase });
    const S2 = nhlTab(() => nhl(3, 3, 3, 1, 30), { store: { 'pred:nhl:501': pre } });
    await S2.open(); await S2.R.run(true);
    check('…Refresh / Predict still reads', S2.C.claude === 2 && !!S2.slot(':half'), { claude: S2.C.claude, slots: S2.slots() });
    const S3 = nhlTab(() => nhl(3, 3, 4, 3, 30, { periodName: 'OT' }));
    await S3.open(); await S3.R.run(false);
    check('…a game with no reading at all, opened in overtime, still gets one', S3.C.claude === 2 && S3.slots().length === 1, { claude: S3.C.claude, slots: S3.slots() });
    const S4 = nhlTab(n => (n >= 3 ? nhl(3, 3, 3, 1, 40) : nhl(3, 3, 3, 3, 0)), { slow: true, store: { 'pred:nhl:501': pre } });
    await S4.open(); await S4.R.run(false);
    check('…an automatic reading whose gathering ran into the last 2:00 stops before Claude is asked (nothing paid for)', S4.C.claude === 0 && S4.slots().join(',') === 'pred:nhl:501', { claude: S4.C.claude, slots: S4.slots() });
  }

  // ============ 4. the head title: when its projected score was read ============
  {
    const S = tab({ id: 501, sport: 'nhl', lightAt: () => ({}) }), R = S.R;
    const rec = { at: 1, kind: 'live', sport: 'nhl', label: 'BOS @ TOR', names: NAMES_NHL, live: { away: 1, home: 1, period: '2nd', pnum: 2 }, fracRaw: 0.6, frac: 0.6,
      pred: { winner: { team: 'TOR', win_probability: 66, projected_score: 'BOS 2.7 - TOR 3.3' }, projected_points: { away: 2.7, home: 3.3 }, team_picks: [], player_props: [] } };
    Object.assign(R.cur, { key: 'nhl:501', sport: 'nhl', data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done' });
    R.cur.game = nhl(3, 1, 2, 5); const moved = txt(R.headHtml().replace(/<span class="hsc[\s\S]*?<\/span>(?=<b)/, "") /* (1.70.5: Real's score in the head is its own element — the reading's words are the <b> after it) */);
    R.cur.game = nhl(1, 1, 2, 5); const same = txt(R.headHtml().replace(/<span class="hsc[\s\S]*?<\/span>(?=<b)/, "") /* (1.70.5: Real's score in the head is its own element — the reading's words are the <b> after it) */);
    const preRec = { ...rec, kind: 'pre', live: null, fracRaw: 1, frac: 1 }; R.cur.data = preRec; R.cur.preds = { pre: preRec, live: null, half: null, live2: null };
    R.cur.game = nhl(1, 0, 1, 15); const preMoved = txt(R.headHtml().replace(/<span class="hsc[\s\S]*?<\/span>(?=<b)/, "") /* (1.70.5: Real's score in the head is its own element — the reading's words are the <b> after it) */);
    // (1.69.0 (k), item 3 — this expectation changed as the user asked, Dec 17 2026: "Yes go with the recommendation", "WIS 99% now · read at
    //  29-67: WIS 97%": in play the head leads with the Winner tile's chance now, then the reading's call said as when it was read — h1's
    //  rule for "read at 1-1:" kept —, the projected score in the head's hover. It said "TOR 66% · read at 1-1: BOS 2.7 - TOR 3.3".)
    const hov = (R.cur.data = rec, R.cur.preds = { pre: null, live: rec, half: null, live2: null }, R.cur.game = nhl(3, 1, 2, 5), (/<b title="([^"]*)"/.exec(R.headHtml()) || [])[1] || '');
    check('the head says when the reading\'s call was made once the live score has moved ("BOS N% now · read at 1-1: TOR 66%"; a pre-game one "pre-game: …"; the projected score in its hover) — never the live score as the reading\'s',
      // (1.70.7 F1 — the critique of Dec 20 2026, "Lets do it all": beside Real's score in the head the pick was cut to "RIV …"; on a desktop in
      //  play the head now says the chance now alone — no "now ·", no "as read" —, and the reading's call, as when it was read, and its projected
      //  score ("proj.", F4) are in the hover. The older form is still read for an older copy — RP_FILE.)
      ((/^BOS \d+% now · read at 1-1: TOR 66%/.test(moved) && /^TOR \d+% now · as read: TOR 66%/.test(same) && /now · pre-game: TOR 66%/.test(preMoved) && /projected BOS 2\.7 - TOR 3\.3/.test(hov))
        || (/^BOS \d+% (?:🎯|⧉)/ /* (1.83.8: 🎯 went to the row's own Lists — ⧉ stands first after it) */.test(moved) && /^TOR \d+% (?:🎯|⧉)/.test(same) && !/now|as read|read at|pre-game/.test(preMoved) && /read at 1-1\): TOR 66% · proj\. BOS 2\.7–3\.3 TOR/.test(hov))) && !/3-1/.test(moved) && !/read at/.test(same), { moved, same, preMoved, hov });
    check('…the same test as the body\'s "The score has moved since this reading was made"', !!R.movedSince(rec, nhl(3, 1, 2, 5)) && !R.movedSince(rec, nhl(1, 1, 2, 5)) && !R.movedSince(rec, { ...nhl(3, 1, 3, 0), status: 'closed', isClosed: true }), null);
  }

  // ============ 5. picks the score settled while the reading was being made ============
  {
    skew = 0; // the tab hears two BOS goals while Claude reads (2-1 → 4-1): Real's store or the live check — no request of its own
    const S = nhlTab(() => nhl(2, 1, 2, 12, 0), { onClaude: (R, n) => { if (n === 1) { R.cur.game = nhl(4, 1, 2, 9, 20); R.cur.gameAt = Date.now() + 1000; } } });
    await S.open(); const before = S.C.reads.length; await S.R.run(true);
    const rec = S.slot(':live'), T = rec?.pred?.team_picks || [], by = m => T.find(t => `${t.market} ${t.pick}` === m);
    check('picks the newer score settled are marked (Total Over 4.5 won, BOS Team Total Over 2.5 won) — open ones aren\'t',
      by('Total Goals Over 4.5')?.read_settled === 'won' && by('BOS Team Total Over 2.5')?.read_settled === 'won' && !by('TOR Team Total Under 2.5')?.read_settled && !by('Total Goals Under 7.5')?.read_settled,
      T.map(t => [`${t.market} ${t.pick}`, t.read_settled || '-']));
    check('…and keep everything they were made with: still in the reading, their confidence and live0 as made, the moment unchanged (2-1)',
      T.length >= 4 && +by('Total Goals Over 4.5').confidence > 0 && Number.isFinite(+by('Total Goals Over 4.5').live0) && rec.live.away === 2 && rec.live.home === 1, T.map(t => [t.market, t.pick, t.confidence, t.live0]));
    S.R.cur.data = rec; S.R.cur.preds = S.R.cur.preds || {}; S.R.cur.phase = 'done'; S.R.view.lmode = 'pre'; S.R.view.tab = 'team';
    const tp = S.R.topPicks(rec.pred).map(x => `${x.t.market} ${x.alt ? x.t.alt_pick : x.t.pick}`);
    check('…left out of Top picks', !tp.some(x => /Over 4\.5|BOS Team Total Over 2\.5/.test(x)) && tp.length >= 1, tp);
    const bp = S.R.boardPool([{ rec }]).map(x => `${x.t.market} ${x.alt ? x.t.alt_pick : x.t.pick}`);
    check('…and out of the board\'s best picks (its top picks)', bp.length >= 1 && !bp.some(x => /Over 4\.5|BOS Team Total Over 2\.5/.test(x)), bp);
    const body = txt(S.R.predHtml());
    check('…one line under the picks says so; the cards still show them with their mark', /2 picks were settled while this reading was being made — won \/ lost as shown\./.test(body) && /✓/.test(body), (body.match(/\d picks? w[^.]*settled while[^.]*\./) || [''])[0]);
    const tot = (body.match(/Total ([✓✗] )?(Over|Under) [\d.]+ \d+%/) || [''])[0];
    check('…the Total tile passes over the settled Over 4.5 and takes the next row of that bet (Under 7.5, folded into it), as for a folded match', /^Total Under 7\.5 \d+%/.test(tot), tot);
    check('…no request of its own for it (the reads are the reading\'s: the first /light, collect\'s, nothing after the save but the live check)', S.C.methods.every(m => m === 'GET'), S.C.reads.length - before);
  }
  {
    skew = 0; // the same goals, but the tab never heard of them while Claude read: nothing marked
    const S = nhlTab(() => nhl(2, 1, 2, 12, 0));
    await S.open(); await S.R.run(true);
    const T = S.slot(':live')?.pred?.team_picks || [];
    check('…nothing is marked when the tab holds no newer moment than the reading\'s', T.length >= 4 && T.every(t => !t.read_settled && !t.alt_read_settled), T.map(t => t.read_settled || '-'));
  }
  {
    // readSettled on its own: the panel's own lines it settled are left out (gen.settledInRead); a line done at the moment itself isn't "settled while read"
    const S = tab({ id: 501, sport: 'nhl', lightAt: () => ({}) }), R = S.R;
    const g0 = nhl(2, 1, 2, 12, 0), recNow = { sport: 'nhl', names: NAMES_NHL, live: { away: 2, home: 1, period: '2nd', pnum: 2, clock: '12:00' }, frac: 0.6, fracRaw: 0.6, atHalf: false,
      pred: { projected_points: { away: 3.6, home: 2.6 }, period_points: [], team_picks: [], player_props: [] } };
    const pred = { projected_points: { away: 3.6, home: 2.6 }, period_points: [], team_picks: [{ market: 'Total Goals', pick: 'Over 2.5', confidence: 80, team: 'game', counts: 'score' }, { market: 'Total Goals', pick: 'Over 4.5', confidence: 60, team: 'game', counts: 'score', alt_pick: 'Over 3.5', alt_confidence: 80 }], player_props: [] };
    recNow.pred = pred;
    const gen = { v: 1, team: [{ gen: 1, market: 'BOS Team Total', pick: 'Under 3.5', confidence: 55, team: 'BOS', counts: 'score' }, { gen: 1, market: 'Total Goals', pick: 'Under 6.5', confidence: 60, team: 'game', counts: 'score', alt_pick: 'Under 4.5', alt_confidence: 0 },
      { gen: 1, market: 'TOR Team Total', pick: 'Under 2.5', confidence: 58, team: 'TOR', counts: 'score' }], props: [] };
    R.cur.game = nhl(4, 1, 2, 9, 20); R.cur.gameAt = 2000; R.cur.boxAt = 0;
    const n = R.readSettled(pred, gen, { recNow, gameNow: g0, now: g0, readAt: 1000, data: { stats: nhlBox(2, 1) }, lend: fn => fn() });
    check('readSettled: Over 2.5 — already over at the moment (3 goals) — isn\'t "settled while read"; Over 4.5 and its safer line Over 3.5 are (4-1)',
      !pred.team_picks[0].read_settled && pred.team_picks[1].read_settled === 'won' && pred.team_picks[1].alt_read_settled === 'won' && n === 2, pred.team_picks.map(t => [t.read_settled || '-', t.alt_read_settled || '-']));
    const genShown = g => R.genView(g.team, false, (t, alt) => !!(alt ? t.alt_read_settled : t.read_settled)).S.show.map(t => `${t.market} ${t.promoted ? t.alt_pick : t.pick}`);
    check('…the panel\'s own lines the newer score settled are marked (BOS Team Total Under 3.5 lost) and kept — not removed, so a goal Real takes back brings them back — the rest kept as made, counted as gen.settledInRead',
      gen.team.length === 3 && gen.team[0].read_settled === 'lost' && !gen.team[1].read_settled && !gen.team[2].read_settled && gen.settledInRead === 1 && gen.team[1].confidence === 60, { lines: gen.team.map(t => `${t.market} ${t.pick} ${t.read_settled || '-'}`), settledInRead: gen.settledInRead });
    check('…and left out of the shown lines while the mark holds', !genShown(gen).some(x => /BOS Team Total/.test(x)) && genShown(gen).some(x => /Total Goals Under 6\.5/.test(x)), genShown(gen));
    R.cur.gameAt = 500; const p2 = JSON.parse(JSON.stringify(pred)); R.readSettled(p2, null, { recNow: { ...recNow, pred: p2 }, gameNow: g0, now: g0, readAt: 1000, data: { stats: nhlBox(2, 1) }, lend: fn => fn() });
    check('…and nothing at all when the tab\'s game was read before the reading\'s moment', p2.team_picks.every(t => !t.read_settled && !t.alt_read_settled), p2.team_picks.map(t => t.read_settled || '-'));
    // review: a panel line shown as its safer line (its main line under the bar, as most are) whose hidden main line settled — the safer line still open
    const gen2 = { v: 1, team: [{ gen: 1, market: 'Total Goals', pick: 'Under 4.5', confidence: 52, team: 'game', counts: 'score', alt_pick: 'Under 5.5', alt_confidence: 78, reason: 'r' }], props: [] };
    R.cur.game = nhl(3, 2, 2, 9, 20); R.cur.gameAt = 2000;
    const p3 = { ...JSON.parse(JSON.stringify(pred)), projected_points: { away: 3.0, home: 2.2 } };
    R.readSettled(p3, gen2, { recNow: { ...recNow, pred: p3 }, gameNow: g0, now: g0, readAt: 1000, data: { stats: nhlBox(2, 1) }, lend: fn => fn() });
    check('review: a panel line shown as its open safer line (Under 5.5 at 3-2) stays — only its hidden main line (Under 4.5, lost) is marked, counted as gen.settledInRead',
      gen2.team.length === 1 && gen2.team[0].alt_pick === 'Under 5.5' && gen2.team[0].read_settled === 'lost' && gen2.settledInRead === 1, { lines: gen2.team.map(t => [t.pick, t.alt_pick, t.read_settled || '-']), settledInRead: gen2.settledInRead });
    const rg = { at: 5, kind: 'live', sport: 'nhl', label: 'BOS @ TOR', names: NAMES_NHL, live: { away: 2, home: 1, period: '2nd', pnum: 2, clock: '12:00' }, fracRaw: 0.6, frac: 0.6, bar: 60, pred: p3, gen: gen2 };
    Object.assign(R.cur, { key: 'nhl:501', sport: 'nhl', data: rg, preds: { pre: null, live: rg, half: null, live2: null }, phase: 'done', liveBox: [], livePeriods: [] });
    const gh = txt(R.cardsHtml(rg, false, [], null, new Map()));
    check('…its card says the main line lost while the reading was being made — not "a coin flip"', /Main line Under 4\.5 lost while this reading was being made \(52%\)/.test(gh) && !/Main line Under 4\.5 is a coin flip/.test(gh), gh.slice(0, 300));
    const gen3 = { v: 1, team: [{ gen: 1, market: 'Total Goals', pick: 'Under 4.5', confidence: 66, team: 'game', counts: 'score', alt_pick: 'Under 5.5', alt_confidence: 78, reason: 'r' }], props: [] };
    R.readSettled(JSON.parse(JSON.stringify(p3)), gen3, { recNow: { ...recNow, pred: p3 }, gameNow: g0, now: g0, readAt: 1000, data: { stats: nhlBox(2, 1) }, lend: fn => fn() });
    check('…a panel line whose shown main line (66%, over the bar) the score settled is still left out of the shown lines (kept and marked)', gen3.team.length === 1 && gen3.team[0].read_settled === 'lost' && genShown(gen3).length === 0 && R.genView(gen3.team, false, () => false).S.show.length === 1 && gen3.settledInRead === 1, gen3);
  }
  {
    // review: the marks are the panel's own — kept out of the review; let go when Real takes the score back; a settled safer line is told under the picks
    const S = tab({ id: 501, sport: 'nhl', lightAt: () => ({}) }), R = S.R;
    const mk = () => ({ at: 7, kind: 'live', sport: 'nhl', label: 'BOS @ TOR', names: NAMES_NHL, live: { away: 2, home: 1, period: '2nd', pnum: 2, clock: '12:00' }, fracRaw: 0.6, frac: 0.6, bar: 60,
      pred: { winner: { team: 'BOS', win_probability: 70, projected_score: 'BOS 4 - TOR 3' }, projected_points: { away: 3.6, home: 2.6 }, period_points: [], team_picks: [
        { market: 'Total Goals', pick: 'Over 4.5', confidence: 72, team: 'game', counts: 'score', reason: 'r', against: 'a', read_settled: 'won' },
        { market: 'TOR Team Total', pick: 'Under 2.5', confidence: 64, team: 'TOR', counts: 'score', reason: 'r', against: 'a' }], player_props: [] } });
    const rec = mk();
    const wr = R.withRefs(rec.pred).team_picks[0];
    check('review: withRefs keeps read_settled / alt_read_settled out of what the review is given (the panel\'s own won / lost)', !('read_settled' in wr) && !('alt_read_settled' in wr) && wr.ref === 'T1', wr);
    Object.assign(R.cur, { key: 'nhl:501', sport: 'nhl', data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done', game: nhl(4, 1, 2, 9, 20), liveBox: [], livePeriods: nhlBox(4, 1).gameBoxScore.periods }); R.view.lmode = 'pre'; R.view.tab = 'team';
    const tp1 = R.topPicks(rec.pred, 5, rec).map(x => `${x.t.market} ${x.t.pick}`), l1 = (txt(R.predHtml()).match(/\d picks? w[^.]*settled while[^.]*\./) || [''])[0];
    R.cur.game = nhl(2, 1, 2, 8, 0); R.cur.livePeriods = nhlBox(2, 1).gameBoxScore.periods; // (Real took both goals back: 2-1 at 8:00)
    const tp2 = R.topPicks(rec.pred, 5, rec).map(x => `${x.t.market} ${x.t.pick}`), body2 = txt(R.predHtml()), l2 = (body2.match(/\d picks? w[^.]*settled while[^.]*\./) || [''])[0], tot2 = (body2.match(/Total (coin flip|[✓✗]? ?(Over|Under) [\d.]+ \d+%)/) || [''])[0];
    check('review: a pick marked settled while the reading was made is a pick again once Real takes the score back — in Top picks, the Total tile, and no line saying it was settled',
      !tp1.includes('Total Goals Over 4.5') && /1 pick was settled/.test(l1) && tp2[0] === 'Total Goals Over 4.5' && !l2 && /^Total Over 4\.5 72%/.test(tot2), { before: tp1, line1: l1, after: tp2, line2: l2, tile: tot2 });
    const other = mk(); other.at = 99; other.label = 'NYR @ NJD';
    check('…another game\'s reading (the board) keeps its mark as made', !R.boardPool([{ rec: other }]).some(x => x.t.market === 'Total Goals' && !x.alt), R.boardPool([{ rec: other }]).map(x => `${x.t.market} ${x.t.pick}`));
    // a shown main line still open whose safer line the score settled while the reading was made
    const r2 = mk(); r2.pred.team_picks[0] = { market: 'Total Goals', pick: 'Over 5.5', confidence: 66, team: 'game', counts: 'score', reason: 'r', against: 'a', alt_pick: 'Over 4.5', alt_confidence: 80, alt_read_settled: 'won' };
    Object.assign(R.cur, { data: r2, preds: { pre: null, live: r2, half: null, live2: null }, game: nhl(4, 1, 2, 9, 20), livePeriods: nhlBox(4, 1).gameBoxScore.periods });
    const b3 = txt(R.predHtml()), l3 = (b3.match(/\d (picks?|safer lines?)[^.]*settled while[^.]*\./) || [''])[0];
    check('review: a shown row\'s safer line settled while the reading was made (Safer: ✓ Over 4.5) is told under the picks too', /^1 safer line was settled while this reading was being made — won \/ lost as shown\.$/.test(l3) && /Safer: ✓/.test(b3), l3 || b3.slice(0, 200));
  }
  {
    // the head tiles show ✓ / ✗ while live (not only once the game is played out)
    const S = tab({ id: 501, sport: 'nhl', lightAt: () => ({}) }), R = S.R;
    const rec = { at: 1, kind: 'live', sport: 'nhl', label: 'BOS @ TOR', names: NAMES_NHL, live: { away: 2, home: 1, period: '2nd', pnum: 2, clock: '12:00' }, fracRaw: 0.6, frac: 0.6, bar: 60,
      pred: { winner: { team: 'BOS', win_probability: 70, projected_score: 'BOS 4 - TOR 3' }, projected_points: { away: 3.6, home: 2.6 }, period_points: [], team_picks: [{ market: 'Total Goals', pick: 'Over 4.5', confidence: 66, team: 'game', counts: 'score', reason: 'r', against: 'a' }], player_props: [] } };
    Object.assign(R.cur, { key: 'nhl:501', sport: 'nhl', data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done', game: nhl(4, 1, 2, 9, 20), liveBox: [], livePeriods: nhlBox(4, 1).gameBoxScore.periods }); R.view.lmode = 'pre'; R.view.tab = 'team';
    const t = (txt(R.predHtml()).match(/Total ✓ Over 4\.5 66%/) || [''])[0];
    check('the Total tile shows ✓ once its pick is settled while the game is still on (as the cards and Top picks do)', !!t, t || txt(R.predHtml()).slice(0, 200));
  }

  // ============ 6. one box for the reading's moment ============
  {
    // soccer, FUL 0-1 TOT at 60': while Claude reads, the live check reads a box with a TOT red card. The price checks must use the moment's box.
    const FUL = { id: 10, key: 'FUL', name: 'Fulham' }, TOTT = { id: 20, key: 'TOT', name: 'Spurs' };
    const G0 = { id: 5, sport: 'soccer', season: 2026, status: 'inprogress', isClosed: false, awayTeamId: 10, homeTeamId: 20, awayTeam: FUL, homeTeam: TOTT, dateTime: new Date(realNow() - 75 * 60000).toISOString(), period: 2, periodName: '2nd Half', timeRemainingMinutes: 60, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 1 };
    const box = red => ({ playerBoxScores: [], gameBoxScore: { periods: [{ label: '1st Half', awayTeamScore: 0, homeTeamScore: 1 }, { label: '2nd Half', awayTeamScore: 0, homeTeamScore: 0 }],
      teamBoxScores: [{ teamId: 10, statValues: sv({ xG: '0.6', cor: 3, sot: 2, red: 0, yellow: 1 }) }, { teamId: 20, statValues: sv({ xG: '1.4', cor: 5, sot: 5, red, yellow: 1 }) }] }, stats: { injuries: [] } });
    const reading = { summary: 's', winner: { team: 'TOT', win_probability: 74, projected_score: 'FUL 0.5 - TOT 1.8' }, projected_points: { away: 0.5, home: 1.8 }, period_points: [], team_stats: [], market_reads: [], player_projections: [], key_factors: [], risks: [], poll_picks: [] };
    const picks = { team_picks: [{ market: 'TOT Team Total', pick: 'Over 1.5', team: 'TOT', counts: 'score', confidence: 62, reason: 'r', against: 'a', risk: 'SCORING MODEL: x', risk_clear: 60 },
      { market: 'Total Goals', pick: 'Over 1.5', team: 'game', counts: 'score', confidence: 70, reason: 'r', against: 'a', risk: 'SCORING MODEL: x', risk_clear: 60 }], player_props: [] };
    const once = async during => {
      skew = 0;
      const S = tab({ id: 5, sport: 'soccer', reading, picks, lightAt: () => G0, stats: () => box(0),
        onClaude: (R, n) => { if (n === 1 && during) { const b = box(1); R.cur.liveTeamBox = b.gameBoxScore.teamBoxScores; R.cur.livePeriods = b.gameBoxScore.periods; R.cur.liveBox = []; R.cur.boxAt = Date.now() + 1000; } } });
      await S.open(); await S.R.run(true);
      return (S.slot(':half') || S.slot(':live') || S.slot(':live2'))?.pred?.team_picks?.map(t => [t.market, t.pick, t.confidence, t.cut ? t.cut.sup : null]);
    };
    const a = await once(false), b = await once(true);
    check('6. the price checks of an in-game reading use the box of its own moment: the same picks and confidences whether or not the live check read a newer box (a red card) while Claude read',
      !!a && JSON.stringify(a) === JSON.stringify(b) && a.some(x => x[3] != null), { without: a, with: b });
  }

  // ============ 7. Edge: an in-game reading's moment ============
  {
    skew = 0;
    let readAtSeen = 0;
    const S = nhlTab(() => nhl(2, 1, 2, 12, 0), { onClaude: () => { skew += 30000; } }); // (Claude takes a minute: saved well after its moment)
    await S.open(); await S.R.run(true);
    const rec = S.slot(':live');
    readAtSeen = rec?.readAt;
    const e = S.R.edgeSummary(rec, 'pred:nhl:501:live'), ePre = S.R.edgeSummary({ ...rec, live: null, kind: 'pre' }, 'pred:nhl:501'), eOld = S.R.edgeSummary({ ...rec, readAt: undefined }, 'pred:nhl:501:live');
    check('7. an in-game reading keeps its moment\'s time (readAt, before Claude\'s minute); Edge sends it as readAt — a pre-game or older reading sends `at` as before',
      Number.isFinite(readAtSeen) && readAtSeen < rec.at - 30000 && e.readAt === Math.round(readAtSeen) && ePre.readAt === Math.round(rec.at) && eOld.readAt === Math.round(rec.at), { readAt: readAtSeen, at: rec?.at, sent: e?.readAt });
    check('…the same keys go to Edge (nothing new)', JSON.stringify(Object.keys(e)) === JSON.stringify(Object.keys(eOld)) && !('read_settled' in e), Object.keys(e));
  }

  Date.now = realNow;
  done();
})().catch(e => { Date.now = realNow; console.log('WRONG crashed', e && e.stack || e); process.exitCode = 1; });
