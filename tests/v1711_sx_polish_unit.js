// 1.71.1 — the stat explorer's polish pass (the owner, Dec 21 2026, after the 1.71.0 previews: "Run a tight visual + UX polish pass to resolve
// the specific issues found in the preview/ screenshots"). One check or more for each of the seven items, each failing on 1.71.0 (RP_FILE=<its
// copy>: a name that copy lacks makes the check wrong, never the file stop) and passing now:
//   1 a value's own pill, painted over the dashed and the dotted lines; 2 "Proj 24.8" on the chip, a tap still setting 24.5; 3 "FT 7/8", the
//   minutes once; 4 a No's red stub; 5 a margin's pill ">+2"; 6 the phone's controls 40 px, the stack above the chart tighter; 7 the matchup
//   without a column of dashes, said plainly, with the opponent's rank badge only where Real lists a row of the stat's words.
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + (e && e.stack ? e.stack.split('\n').slice(0, 2).join(' | ') : e)]; } check(what, !!r[0], r[1]); };
const has = n => /\(/.test(n) || new RegExp(`(?:const|let|var|function)\\s+${n.replace(/^~/, '')}\\b`).test(SRC);
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const a0 = SRC.indexOf('const CSS = `'), CSS = a0 > 0 ? SRC.slice(a0, SRC.indexOf('\n  `;', a0)) : '';
const rules = []; { const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(CSS))) rules.push([m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' '), m[2]]); }
const rule = sel => rules.filter(([s]) => s === sel).map(([, b]) => b).join(';');

const NAMES = ['view', 'cur', 'sxBarsSvg', 'sxSnaps', 'sxSnapHtml', 'sxModel', 'sxBlank', 'sxChartHtml', 'sxStripHtml', 'sxLogHtml', 'sxMatchHtml', 'sxOppBadge', 'sxLab',
  'setMatch(f) { sxMatch = f; return true; }', 'setUi(v) { ui = v; }'];
const S = load(NAMES.filter(has), {}, { file: FILE, win: { innerWidth: 1280 } });
if (S.setUi) S.setUi({ body: { scrollTop: 0 }, head: null });

const G = (i, v, o = {}) => ({ gid: 100 + i, t: 1e12 - i * 864e5, d: `12/${20 - i}`, at: i % 2 ? '@' : 'vs', opp: 'RIV', oppTid: 902, home: !(i % 2), sc: '110-104', wl: 'W', min: `${30 + i}m`, v, ax: false, vol: [['FGA', 14]], box: [['MIN', 30 + i], ['PTS', v], ['REB', 7], ['FG', '12/25'], ['3FG', '4/10'], ['FTS', '7/8']], sea: 2026, post: false, ...o });
const VALS = [34, 39, 34, 28, 33, 38, 29, 22, 39, 33], GAMES = VALS.map((v, i) => G(i, v)); // (sx-player's ten: 28 and 29 just under the 32.5 line)

// ======== 1. the value labels on their own pills, over the lines
{
  const svg = S.sxBarsSvg(GAMES, 32.5, { w: 366, key: 'k', proj: 24.8, sel: 103 });
  const vs = [...svg.matchAll(/<text class="v"/g)].map(m => m.index), pills = [...svg.matchAll(/<rect class="vb" x="([\d.]+)" y="([\d.]+)" width="(\d+)" height="([\d.]+)"/g)];
  const before = vs.every(i => /<rect class="vb"[^>]*\/>$/.test(svg.slice(Math.max(0, i - 120), i)));
  T('1a. every value label has its own pill right behind it (a <rect class="vb"> just before each <text class="v">)', () => [vs.length === 10 && pills.length === 10 && before, `${vs.length} values, ${pills.length} pills, each behind: ${before}`]);
  const th = svg.indexOf('<line class="th"'), pj = svg.indexOf('<line class="pj"'), v0 = svg.indexOf('<rect class="vb"');
  T('1b. the pills paint after the dashed line and the dotted projection — the digits are never sliced by either', () => [th > 0 && pj > 0 && v0 > th && v0 > pj, `th ${th} pj ${pj} first pill ${v0}`]);
  // the pill under 28 / 29 covers the dashed 32.5 where the line crosses the label; and never its own bar's top
  const ty = +(/<line class="th"[^>]*y1="([\d.]+)"/.exec(svg) || [])[1];
  const bars = [...svg.matchAll(/<rect class="b[oupn]( ax)?" x="([\d.]+)" y="([\d.]+)" width="(\d+)" height="([\d.]+)"/g)].map(m => ({ x: +m[2], y: +m[3], w: +m[4] }));
  const ok = pills.every(m => { const x = +m[1], y = +m[2], w = +m[3], h = +m[4], cx = x + w / 2, b = bars.find(q => cx > q.x && cx < q.x + q.w); return b && y + h <= b.y + 1e-9 && h >= 12 && w >= 14; });
  const cross = pills.filter(m => ty >= +m[2] && ty <= +m[2] + +m[4]).length;
  T('1c. each pill 12+ px tall around its 11 px digits, its bottom clear of its bar\'s top; the 32.5 line runs under the pills of the values on it', () => [ok && cross >= 1, `${cross} pill(s) across the line at y ${ty}`]);
  T('1d. the pill is the card\'s colour, a little see-through', () => [/fill:var\(--card\)/.test(rule('.sxc .vb')) && /fill-opacity:\.9/.test(rule('.sxc .vb')), rule('.sxc .vb')]);
  const sel = svg.indexOf('<rect class="sel"'), lastPill = svg.lastIndexOf('<rect class="vb"');
  T('1e. the tapped game\'s outline paints after the pills, so no pill covers its top edge', () => [sel > lastPill && lastPill > 0, `sel ${sel} last pill ${lastPill}`]);
  const neg = S.sxBarsSvg([G(0, -6), G(1, 4)], -3.5, { w: 366, kind: 'spread' }), np = /<rect class="vb" x="[\d.]+" y="([\d.]+)"[^>]*\/><text class="v"[^>]*>−6</.exec(neg), nb = /<rect class="bu" x="[\d.]+" y="([\d.]+)" width="\d+" height="([\d.]+)"/.exec(neg);
  T('1f. a value under its bar (a loss) has its pill too, below the bar\'s end', () => [!!np && !!nb && +np[1] >= +nb[1] + +nb[2], `${np && np[1]} vs ${nb && +nb[1] + +nb[2]}`]);
}

// ======== 2. the projection chip says the reading's own number
{
  const sel = { k: 'p', sp: 'nba', id: '1', n: 'Isaac Jansen' };
  let sn = []; try { sn = S.sxSnaps(sel, { stat: 'pts', part: 'full', from: { mk: 'Points', line: 32.5, proj: 24.8 } }, []); } catch { sn = []; }
  const p = sn.find(x => x.k === 'proj') || {};
  T('2a. the engine keeps the projection\'s own number (x 24.8) beside the line a tap sets (v 24.5)', () => [p.v === 24.5 && p.x === 24.8, JSON.stringify(p)]);
  const h = S.sxSnapHtml({ kind: 'n', snaps: [{ k: 'posted', label: 'Posted', v: 32.5 }, { k: 'proj', label: 'Proj', v: 24.5, x: 24.8 }], line: 32.5 });
  const pb = (/<button[^>]*data-v="([^"]*)"[^>]*title="([^"]*)"[^>]*>Proj ([^<]*)</.exec(h) || []);
  T('2b. the chip reads "Proj 24.8", as the dotted line and its legend do; a tap sets the line at 24.5 (its data-v) — its title says both', () => [pb[3] === '24.8' && pb[1] === '24.5' && /24\.8/.test(pb[2]) && /24\.5/.test(pb[2]), JSON.stringify(pb.slice(1))]);
  const lit = (h.match(/class="on"/g) || []).length;
  T('2c. which chip is lit still goes by the line: Posted 32.5 lit, "Proj 24.8" not', () => [lit === 1 && /class="on"[^>]*>Posted/.test(h) && /<button(?![^>]*class="on")[^>]*>Proj 24\.8</.test(h), `${lit} lit`]);
  const hs = S.sxSnapHtml({ kind: 'spread', snaps: [{ k: 'proj', label: 'Proj', v: -5.5, x: 5.3 }], line: -5.5 });
  T('2d. a margin\'s projection says its sign — "Proj +5.3" — and a tap sets the spread −5.5 (lit at −5.5)', () => [/>Proj \+5\.3</.test(hs) && /data-v="-5\.5"/.test(hs) && /class="on"/.test(hs), txt(hs)]);
  // sxModel's own projection, when the chip is where it comes from: the exact number, never the chip's line
  S.view.open = true;
  S.view.sx = { ...S.sxBlank(), mode: 'p', sel, stat: 'pts', part: 'full', line: 32.5, from: { mk: 'Points', st: 'xx', line: 32.5, proj: 24.8, part: 'full' }, back: {} };
  let m = null; try { m = S.sxModel(); } catch (e) { m = { err: String(e) }; }
  T('2e. the page\'s projection (the dotted line) taken from the chip is its exact 24.8, never 24.5', () => [m && m.proj === 24.8, JSON.stringify(m && { proj: m.proj, err: m.err })]);
  S.view.sx = null;
}

// ======== 3 and 5: the strip, the log, the margin's pill and legend
const M0 = o => ({ ser: { st: 'ok' }, games: GAMES, cg: GAMES, st: { key: 'pts', label: 'Points', short: 'PTS', kind: 'n' }, sel: { k: 'p', sp: 'nba', id: 1, n: 'Isaac Jansen', key: 'LKP' }, qe: { stat: 'pts' }, part: 'full', lens: 'for',
  q: { win: 'l10', opp: 'all', venue: 'all', sea: 'cur', wo: null, bar: null }, W: ['l10', 'L10', 10], kind: 'n', side: 'o', line: 32.5, proj: null, card: { key: 'LKP', team: { key: 'LKP' } }, k: 'p', oppTid: 902, ent: { st: 'ok' }, snaps: [], ...o });
{
  const m = M0({ q: { win: 'l10', opp: 'all', venue: 'all', sea: 'cur', wo: null, bar: 100 } });
  let st = ''; try { st = S.sxStripHtml(m); } catch (e) { st = 'threw ' + e; }
  T('3a. the tapped bar\'s strip says FT 7/8 and 3PT 4/10 — never FTS or 3FG', () => [/\bFT 7\/8\b/.test(txt(st)) && /\b3PT 4\/10\b/.test(txt(st)) && !/\bFTS\b|\b3FG\b/.test(txt(st)), txt(st)]);
  T('3b. …and the minutes once: its head\'s "30m", no "MIN 30" in its line', () => [/30m/.test(txt(st)) && !/\bMIN 30\b/.test(txt(st)), txt(st)]);
  let lg = ''; try { lg = S.sxLogHtml(m); } catch (e) { lg = 'threw ' + e; }
  const heads = (lg.match(/<thead>[\s\S]*?<\/thead>/) || [''])[0].match(/<th>[^<]*<\/th>/g) || [];
  const hs = heads.map(x => x.replace(/<\/?th>/g, ''));
  T('3c. the game log shows the minutes once (Min, never Real\'s MIN beside it)', () => [hs.filter(x => /^min$/i.test(x)).length === 1, hs.join(' | ')]);
  T('3d. …and its column heads say FT and 3PT', () => [hs.includes('FT') && hs.includes('3PT') && !hs.includes('FTS') && !hs.includes('3FG'), hs.join(' | ')]);
  const soc = M0({ sel: { k: 'p', sp: 'soccer', id: 5, n: 'Ana Ruiz' }, st: { key: 'sot', label: 'Shots on target', short: 'SOT', kind: 'n' }, games: [G(0, 2, { box: [['MIN', 90], ['GOAL', 1], ['SOT', 2], ['CHANCE', 4], ['CC', 1]] })] });
  let sl = ''; try { sl = S.sxLogHtml(soc); } catch (e) { sl = 'threw ' + e; }
  T('3e. soccer\'s CHANCE (shot attempts) is said SHOTS; a label not sure of (CC) is left as Real writes it', () => [/<th>SHOTS<\/th>/.test(sl) && !/<th>CHANCE<\/th>/.test(sl) && /<th>CC<\/th>/.test(sl), (sl.match(/<thead>[\s\S]*?<\/thead>/) || [''])[0]]);
}
{
  const g = [G(0, 6), G(1, -3), G(2, 2)], svg = l => S.sxBarsSvg(g, l, { w: 366, kind: 'spread' }), pill = s => txt((/<text class="tpt"[^>]*>([^<]*)</.exec(s) || [])[1]);
  T('5a. a −2 spread\'s pill: ">+2" — a margin over +2 covers, never a bare "2"', () => [pill(svg(-2)) === '>+2', pill(svg(-2))]);
  T('5b. a +3.5 spread\'s pill: ">−3.5"; a spread of 0: ">0"', () => [pill(svg(3.5)) === '>−3.5' && pill(svg(0)) === '>0', `${pill(svg(3.5))} ${pill(svg(0))}`]);
  const pw = s => +(/<rect class="tpb"[^>]*width="(\d+)"/.exec(s) || [])[1];
  T('5c. the pill is wide enough for the ">" too (wider than a bare number\'s)', () => [pw(svg(-3.5)) > pw(S.sxBarsSvg(g, 3.5, { w: 366 })), `${pw(svg(-3.5))} vs ${pw(S.sxBarsSvg(g, 3.5, { w: 366 }))}`]);
  const m = M0({ kind: 'spread', line: -2, proj: 5.3, st: { key: 'mar', label: 'Margin', short: 'MAR', kind: 'spread' }, sel: { k: 't', sp: 'nba', id: 902, n: 'Owls', key: 'LKP' }, k: 't', lens: 'game', games: g, cg: g });
  let ch = ''; try { ch = S.sxChartHtml(m); } catch (e) { ch = 'threw ' + e; }
  T('5d. the page draws the margin\'s pill as the caption says it: ">+2" beside "a margin over +2 covers, +2 pushes"', () => [/>&gt;\+2</.test(ch) && /a margin over \+2 covers, \+2 pushes/.test(txt(ch)), txt(ch).slice(0, 200)]);
  T('5e. …and the projected margin signed in the legend: "dotted: the reading\'s projection +5.3"', () => [/dotted: the reading's projection \+5\.3/.test(txt(ch)), (txt(ch).match(/dotted:[^·]*/) || [''])[0]]);
}

// ======== 4. a No's red stub
{
  const bn = s => S.sxBarsSvg([G(0, 1), G(1, 0), G(2, 1)], 0.5, { w: 366, kind: 'bin', side: s });
  const noBar = s => { const m = /<rect class="(b[oupn])" x="[\d.]+" y="[\d.]+" width="\d+" height="([\d.]+)"[^>]*\/>(?:<rect class="sel"[^>]*\/>)?/g; return [...bn(s).matchAll(m)].map(x => [x[1], +x[2]]).find(([, hh]) => hh < 20); };
  const yes = noBar('o'), no = noBar('u');
  T('4a. a No is a red stub 5–6 px tall when Yes is the side picked (it was 3 px)', () => [!!yes && yes[0] === 'bu' && yes[1] >= 5 && yes[1] <= 7, JSON.stringify(yes)]);
  T('4b. …and a green one when No is the side picked', () => [!!no && no[0] === 'bo' && no[1] >= 5, JSON.stringify(no)]);
}

// ======== 6. the phone's control stack
{
  const tap = rule('.wrap.ph :is(.sxbar input,.sxv .fc button,.sxv .sw button,.sxv .btn,.sxk button,.sxln input,.sxbk,.sxpl .lnk,.sxag)');
  T('6a. every control of the page 40 px on a phone — the pills, the switches, the hit-rate cells, the line\'s − + and field, ‹, the search field', () => [/min-height:40px/.test(tap), tap]);
  T('6b. the AVG / MED / DIFF / STRK tiles are no buttons: no min-height, label and number on one line', () => { const r = rule('.wrap.ph :is(.sxk.k4,.sxk.k2)>div'); return [/flex-direction:row/.test(r) && !/min-height/.test(r) && /display:flex/.test(rule('.wrap.ph :is(.sxk.k4,.sxk.k2)')), r]; });
  T('6c. the hit-rate cells tight: 11 px lines for the window and the count, 16 for the %, 1 px padding', () => [/line-height:11px/.test(rule('.wrap.ph .sxk button :is(i,small)')) && /line-height:16px/.test(rule('.wrap.ph .sxk button b')) && /padding:1px 2px/.test(rule('.wrap.ph .sxk button')), '']);
  T('6d. the gaps between the rows 6 px or less on a phone, the head\'s ‹ taking no more than its row (−6 px each way)', () => { const g = rule('.wrap.ph :is(.sxe,.sxpt,.sxlens,.sxln,.sxr)'); return [/margin-bottom:6px/.test(g) && /margin:-6px 0/.test(rule('.wrap.ph .sxbk')) && /margin:2px 0 6px/.test(rule('.wrap.ph .sxsub')), g]; });
  T('6e. the links and ×s 40 px on a phone from padding with negative margins (no taller row), the log\'s rows 40 px', () => [/padding:12px 0;margin:-12px 0/.test(rule('.wrap.ph :is(.sxsub .lnk,.sxfl .lnk)')) && /min-height:40px/.test(rule('.wrap.ph :is(.sxsh .lnk,.sxx)')) && /height:40px/.test(rule('.wrap.ph .sxlog tr')), '']);
  T('6f. (guard) no text under 11 px in the page\'s rules', () => { const bad = rules.filter(([s, b]) => /\.sx/.test(s) && /font-size:\s*([\d.]+)px/.test(b) && +/font-size:\s*([\d.]+)px/.exec(b)[1] < 11); return [!bad.length, bad.map(x => x[0]).join(' | ')]; });
  T('6g. (guard) the desktop as it was: no explorer rule outside .wrap.ph sets a min-height', () => [!rules.some(([s, b]) => /\.sx/.test(s) && !/\.wrap\.ph/.test(s) && /min-height/.test(b)), '']);
}

// ======== 7. the matchup and the opponent's rank badge
{
  const ROWS = [{ label: 'Points', us: '', them: '116.6', usRank: null, themRank: 24 }, { label: 'Field goal %', us: '', them: '49.1', usRank: null, themRank: 29 }, { label: 'Rebounds', us: '', them: '43.2', usRank: null, themRank: 10 },
    { label: 'Def · Opponent points', us: '', them: '111.3', usRank: null, themRank: 1 }, { label: 'Def · Opponent FG %', us: '', them: '49.0', usRank: null, themRank: 6 }, { label: 'Def · Steals', us: '', them: '5.3', usRank: null, themRank: 16 }];
  const set = rows => S.setMatch && S.setMatch(() => ({ st: 'ok', rows, src: 'feed' }));
  const mh = o => { let h = ''; try { h = S.sxMatchHtml(M0(o)); } catch (e) { h = 'threw ' + e; } return h; };
  set(ROWS);
  const h = mh({});
  T('7a. a player\'s page, his side\'s numbers not held: the opponent\'s column alone — no column of dashes', () => [(h.match(/<th>/g) || []).length === 2 && !/<td>–<\/td>/.test(h) && /<th>RIV<\/th>/.test(h), (h.match(/<thead>[\s\S]*?<\/thead>/) || [''])[0]]);
  T('7b. the heading says whose numbers they are, in plain words — never "· feed" or "· memo"', () => [/Opponent · RIV/.test(txt(h)) && /Real's own numbers and league ranks/.test(txt(h)) && !/· (feed|memo)\b/.test(txt(h)), txt(h).slice(0, 140)]);
  T('7c. the badge: points — the opponent\'s defence as Real lists it, "RIV\'s defence allows 111.3 · #1 on Real", saying it is the team\'s, not a position\'s', () => [/RIV's defence allows 111\.3 · #1 on Real/.test(txt(h)) && /not a position's/.test(h), txt(h).slice(0, 200)]);
  const pa = mh({ st: { key: 'pa', label: 'Pts + Ast', short: 'P+A', kind: 'n' } });
  T('7d. (guard) no row of the stat\'s words (Pts + Ast): no badge — never a made-up defence against a position', () => [!/defence allows|offence puts up/.test(txt(pa)) && /<th>RIV<\/th>/.test(pa), txt(pa).slice(0, 120)]);
  const st = mh({ st: { key: 'stl', label: 'Steals', short: 'STL', kind: 'n' } });
  T('7e. (guard) a defence\'s own count (its steals) is no "allows": no badge for steals', () => [!/defence allows|offence puts up/.test(txt(st)), txt(st).slice(0, 120)]);
  const q1 = mh({ part: 'q1' });
  T('7f. (guard) a part (1Q) against a whole season\'s row: no badge', () => [!/defence allows/.test(txt(q1)), '']);
  const ag = mh({ k: 't', lens: 'against', sel: { k: 't', sp: 'nba', id: 901, n: 'Owls', key: 'LKP' } });
  T('7g. a side\'s Against: the opponent\'s own offence, "RIV\'s offence puts up 116.6 · #24 on Real"', () => [/RIV's offence puts up 116\.6 · #24 on Real/.test(txt(ag)), txt(ag).slice(0, 200)]);
  const gm = mh({ k: 't', lens: 'game', st: { key: 'tot', label: 'Total points', short: 'TOT', kind: 'n' }, sel: { k: 't', sp: 'nba', id: 901, n: 'Owls', key: 'LKP' } });
  T('7h. (guard) the Game lens (two sides\' sum): no badge', () => [!/defence allows|offence puts up/.test(txt(gm)), '']);
  set(ROWS.map((r, i) => ({ ...r, us: String(100 + i), usRank: i + 1 })));
  const two = mh({ k: 't', sel: { k: 't', sp: 'nba', id: 901, n: 'Owls', key: 'LKP' } });
  T('7i. both sides held: both columns, "Matchup · LKP vs RIV"', () => [(two.match(/<th>/g) || []).length === 3 && /Matchup · LKP vs RIV/.test(txt(two)), txt(two).slice(0, 100)]);
  if (S.setMatch) S.setMatch(() => ({ st: 'ok', rows: [{ label: 'Goals against', us: '2.9', them: '3.1', usRank: 9, themRank: 20 }], src: 'memo' }));
  const nh = mh({ sel: { k: 't', sp: 'nhl', id: 5, n: 'Hawks', key: 'ICV' }, k: 't', lens: 'for', st: { key: 'g', label: 'Goals', short: 'G', kind: 'n' } });
  T('7j. the game on screen\'s comparison is said so ("this game\'s comparison"); hockey\'s goals → the opponent\'s goals against', () => [/this game's comparison/i.test(txt(nh)) && /RIV's defence allows 3\.1 · #20 on Real/.test(txt(nh)), txt(nh).slice(0, 200)]);
  if (S.setMatch) S.setMatch(() => ({ st: 'ok', rows: [{ label: 'Def · Opponent points', us: '', them: '111.3', usRank: null, themRank: null }], src: 'feed' }));
  const nr = mh({});
  T('7k. a row with no rank from Real: the badge names no rank', () => [/RIV's defence allows 111\.3 on Real/.test(txt(nr)) && !/#\d/.test((txt(nr).match(/defence allows[^·]*/) || [''])[0]), txt(nr).slice(0, 160)]);
}
// ======== the version
T('v. @version 1.71.1 or later', () => { const v = (/@version\s+([\d.]+)/.exec(SRC) || [])[1] || ''; const [a, b, c] = v.split('.').map(Number); return [a > 1 || (a === 1 && (b > 71 || (b === 71 && c >= 1))), v]; });
done();
