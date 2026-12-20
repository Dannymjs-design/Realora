// 1.70.7's review (Dec 20 2026) — what a read of the whole change found, each fixed in the same version. Display only. Each check fails on
// the build before the fixes (RP_FILE=<its copy>, e.g. `git show ceb261e:real-predictor.user.js`), but the guard.
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + e.message]; } check(what, !!r[0], r[1]); };
const has = n => new RegExp(`(?:const|let|function)\\s+${n.replace(/^~/, '')}\\b`).test(SRC);
const L = (names, store = {}) => load(names.filter(has), store, { file: FILE });
const set = { settings: { minConf: 60, open: true, apiKey: 'sk-ant-x' } };

T('0. (guard) the script is read', () => [SRC.length > 1e6, SRC.length]);

// R1 — the Live board's reading chip wrote title=""from the …": the hover lost, junk attributes
T('R1. the Live board\'s reading chip: one well-formed title', () => [!/title=""\$\{esc\(`from the/.test(SRC) && /<span class="badge2" title="\$\{esc\(`from the \$\{from\}/.test(SRC), 'lbRowHtml']);

// R2 — a fight's final: Real's score is 0-0, its winner Real's result (ufEnd) — never "Level"
{
  const S = L(['winLeadTile', 'cur', 'view', 'winnerShown'], set);
  const r = { sport: 'ufc', label: 'A. Fighter @ B. Boxer', at: Date.now() - 36e5, names: { a: ['A. Fighter', 'Alan Fighter'], h: ['B. Boxer', 'Bob Boxer'] }, pred: { summary: 's', winner: { team: 'Bob Boxer', win_probability: 55, projected_score: '' }, team_picks: [], player_props: [] } };
  const g = { id: 1, status: 'final', isClosed: true, awayResult: 'L', homeResult: 'KO/TKO', awayTeamScore: 0, homeTeamScore: 0, context: 'Main · R2, 2:00\nPunch', period: 1, awayTeamId: 1, homeTeamId: 2 };
  T('R2a. a KO final: the winner named from Real\'s result, marked by the lean — never "Level"', () => { S.cur.data = r; S.cur.game = g; S.cur.sport = 'ufc'; S.cur.phase = 'done'; const h = S.winLeadTile(S.winnerShown(r), r, r.names, () => null); return [!/Level/.test(h) && /Boxer won/.test(h) && /✓/.test(h), h]; });
  T('R2b. a final the panel can\'t read a winner of: the coin flip and its lean, no mark', () => { const g2 = { ...g, awayResult: '', homeResult: '' }; S.cur.game = g2; const h = S.winLeadTile(S.winnerShown(r), r, r.names, () => null); return [!/Level/.test(h) && /coin flip/.test(h) && !/[✓✗]/.test(h), h]; });
}

// R3 — in play with the Live board off, the call beside the score said as made, never as if now
{
  const S = L(['headHtml', 'cur', 'view', 'settings'], set);
  const rec = { sport: 'nba', label: 'RIV @ LKP', at: Date.now() - 36e5, names: null, pred: { summary: 's', projected_points: { away: 111.4, home: 115.2 }, winner: { team: 'LKP', win_probability: 62, projected_score: 'RIV 111.4 - LKP 115.2' }, team_picks: [], player_props: [], player_projections: [] } };
  const g = { id: 1, status: 'In progress', period: 3, periodName: '3rd Quarter', timeRemainingMinutes: 5, timeRemainingSeconds: 10, awayTeamScore: 81, homeTeamScore: 77, awayTeam: { key: 'RIV' }, homeTeam: { key: 'LKP' } };
  const b = h => ((h.match(/<b[^>]*>([^<]*)<\/b>/) || [])[1] || '');
  T('R3a. the Pre-game view: "LKP 62% · pre-game" beside the score', () => { S.cur.phase = 'done'; S.cur.data = rec; S.cur.game = g; S.cur.sport = 'nba'; S.cur.key = 'nba:1'; S.view.open = true; S.view.lmode = 'pre'; const h = S.headHtml(); return [/hsc/.test(h) && /^LKP 62% · pre-game$/.test(b(h)), b(h)]; });
  T('R3b. the Live board off in ⚙: the same', () => { S.view.lmode = null; S.settings.liveBoard = false; const h = S.headHtml(); return [/^LKP 62% · pre-game$/.test(b(h)), b(h)]; });
  T('R3c. an in-game reading: "· as read"', () => { S.cur.data = { ...rec, live: { away: 70, home: 66 } }; const h = S.headHtml(); return [/^LKP 62% · as read$/.test(b(h)), b(h)]; });
}

// R4 — the chips' key fold in storage is written by its tap only, never by a draw (two tabs never rewrite it each draw)
{
  const st = { ...set, exKeep: { chips: 1 } }, S = L(['chipKeyHtml', 'view'], st);
  T('R4. a tab whose own tap said "folded" draws it folded without writing storage back', () => { S.view.exOpen = { chips: false }; const before = JSON.stringify(st.exKeep); S.chipKeyHtml(); return [JSON.stringify(st.exKeep) === before, JSON.stringify(st.exKeep)]; });
}

// R5 — "Main risk: the …": an initial and the name after it, and a key's possessive, kept as written
{
  const S = L(['rkName'], set);
  const rec = { sport: 'nba', names: { a: ['LKP', 'Lakeport'], h: ['RIV', 'Riverton'] }, pred: {} };
  T('R5a. "J. JOHNSON MINUTES" → "the J. Johnson minutes"', () => { const x = S.rkName('J. JOHNSON MINUTES', rec); return [x === 'the J. Johnson minutes', x]; });
  T('R5b. "LKP\'S PACE" → "the LKP\'s pace"', () => { const x = S.rkName("LKP'S PACE", rec); return [x === "the LKP's pace", x]; });
  T('R5c. (as before) "GAME SCRIPT" → "the game script", "XG TREND" → "the xG trend"', () => { const a = S.rkName('GAME SCRIPT', rec), b = S.rkName('XG TREND', rec); return [a === 'the game script' && b === 'the xG trend', [a, b]]; });
}
done();
