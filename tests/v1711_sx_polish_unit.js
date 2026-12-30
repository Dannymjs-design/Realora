// 1.71.1 — the stat explorer's polish pass (the owner, Dec 21 2026, after the 1.71.0 previews: "Run a tight visual + UX polish pass to resolve
// the specific issues found in the preview/ screenshots"). One check or more for each of the seven items, each failing on 1.71.0 (RP_FILE=<its
// copy>: a name that copy lacks makes the check wrong, never the file stop) and passing now:
//   1 a value's own pill, painted over the dashed and the dotted lines; 2 "Proj 24.8" on the chip, a tap still setting 24.5; 3 "FT 7/8", the
//   minutes once; 4 a No's red stub; 5 a margin's pill ">+2"; 6 the phone's controls 40 px, the stack above the chart tighter; 7 the matchup
//   without a column of dashes, said plainly, with the opponent's rank badge only where Real lists a row of the stat's words.
// (1.71.3: the page laid out anew — tests/v1713_sx_page_unit.js —, so the markup these checks read moved; each says where, what it checks as it was.)
const fs = require('fs'), path = require('path');
const { load, check, done, hasName } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, 'threw: ' + (e && e.stack ? e.stack.split('\n').slice(0, 2).join(' | ') : e)]; } check(what, !!r[0], r[1]); };
const has = n => /\(/.test(n) || hasName(SRC)(n.replace(/^~/, ''));
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const a0 = SRC.indexOf('const CSS = `'), CSS = a0 > 0 ? SRC.slice(a0, SRC.indexOf('\n  `;', a0)) : '';
const rules = []; { const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(CSS))) rules.push([m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim().replace(/\s+/g, ' '), m[2]]); }
const rule = sel => rules.filter(([s]) => s === sel).map(([, b]) => b).join(';');

const NAMES = ['view', 'cur', 'sxBarsSvg', 'sxSnaps', 'sxSnapHtml', 'sxModel', 'sxBlank', 'sxChartHtml', 'sxStripHtml', 'sxLogHtml', 'sxMatchHtml', 'sxOppBadge', 'sxLab', 'sxKpiHtml', '~sxAvgHtml', 'sxSplitHtml', 'sxMatch', 'sxAct',
  'setMatch(f) { sxMatch = f; return true; }', 'setUi(v) { ui = v; }', 'setPh(v) { phoneIs = v; }', 'setT2(f) { sxT2 = f; return true; }', 'setRender(f) { render = f; }'];
const S = load(NAMES.filter(has), {}, { file: FILE, win: { innerWidth: 1280 } });
S.realMatch = S.sxMatch;
if (S.setUi) S.setUi({ body: { scrollTop: 0 }, head: null });

const G = (i, v, o = {}) => ({ gid: 100 + i, t: 1e12 - i * 864e5, d: `12/${20 - i}`, at: i % 2 ? '@' : 'vs', opp: 'RIV', oppTid: 902, home: !(i % 2), sc: '110-104', wl: 'W', min: `${30 + i}m`, v, ax: false, vol: [['FGA', 14]], box: [['MIN', 30 + i], ['PTS', v], ['REB', 7], ['FG', '12/25'], ['3FG', '4/10'], ['FTS', '7/8']], sea: 2026, post: false, ...o });
const VALS = [34, 39, 34, 28, 33, 38, 29, 22, 39, 33], GAMES = VALS.map((v, i) => G(i, v)); // (sx-player's ten: 28 and 29 just under the 32.5 line)

// ======== 1. the value labels on their own pills, over the lines
{
  const svg = S.sxBarsSvg(GAMES, 32.5, { w: 390, key: 'k', proj: 24.8, sel: 103 }); // (1.71.2: a phone's full width)
  // (1.71.3's second review, 21: a value a line would run through stands inside its bar's end, dark on the bar's colour, and needs no pill there)
  const inn = [...svg.matchAll(/<text class="v in[^"]*" x="([\d.]+)" y="([\d.]+)"/g)], vs = [...svg.matchAll(/<text class="v"/g)].map(m => m.index), pills = [...svg.matchAll(/<rect class="vb" x="([\d.]+)" y="([\d.]+)" width="(\d+)" height="([\d.]+)"/g)];
  const cxs = [...svg.matchAll(/<text class="v" x="([\d.]+)"/g)].map(m => +m[1]), before = svg.lastIndexOf('<rect class="vb"') < vs[0] && cxs.every((c, i) => pills[i] && Math.abs(+pills[i][1] + +pills[i][3] / 2 - c) <= 0.1);
  T('1a. every value label has its own pill behind it or stands inside its bar, and every pill comes before every value (a later pill never covers the number beside it)', () => [vs.length + inn.length === 10 && vs.length >= 7 && pills.length === vs.length && before, `${vs.length} values, ${pills.length} pills, each behind: ${before}`]);
  const th = svg.indexOf('<line class="th"'), pj = svg.indexOf('<line class="pj"'), v0 = svg.indexOf('<rect class="vb"');
  T('1b. the pills paint after the dashed line and the dotted projection — the digits are never sliced by either', () => [th > 0 && pj > 0 && v0 > th && v0 > pj, `th ${th} pj ${pj} first pill ${v0}`]);
  // the pill under 28 / 29 covers the dashed 32.5 where the line crosses the label; and never its own bar's top
  const ty = +(/<line class="th"[^>]*y1="([\d.]+)"/.exec(svg) || [])[1];
  const bars = [...svg.matchAll(/<rect class="b[oupn]( ax)?(?: on)?" x="([\d.]+)" y="([\d.]+)" width="(\d+)" height="([\d.]+)"/g)].map(m => ({ x: +m[2], y: +m[3], w: +m[4] }));
  const ok = pills.every(m => { const x = +m[1], y = +m[2], w = +m[3], h = +m[4], cx = x + w / 2, b = bars.find(q => cx > q.x && cx < q.x + q.w); return b && y + h <= b.y + 1e-9 && h >= 12 && w >= 14; });
  const cross = [...svg.matchAll(/<text class="v[^"]*" x="[\d.]+" y="([\d.]+)"/g)].filter(m => ty > +m[1] - 9 && ty < +m[1] + 1).length;
  T('1c. each pill 12+ px tall around its digits, its bottom clear of its bar\'s top; no value\'s digits on the 32.5 line (its second review, 21: it ran under their pills)', () => [ok && cross === 0, `${cross} value(s) across the line at y ${ty}`]);
  T('1d. the pill is the card\'s colour, a little see-through', () => [/fill:var\(--card\)/.test(rule('.sxc .vb')) && /fill-opacity:\.96/.test(rule('.sxc .vb')), rule('.sxc .vb')]);
  const sel = svg.indexOf('<rect class="sel"'), lastPill = svg.lastIndexOf('<rect class="vb"');
  T('1e. the tapped game\'s outline paints after the pills, so no pill covers its top edge', () => [sel > lastPill && lastPill > 0, `sel ${sel} last pill ${lastPill}`]);
  const neg = S.sxBarsSvg([G(0, -6), G(1, 4)], -3.5, { w: 366, kind: 'spread' }), np = [...neg.matchAll(/<rect class="vb" x="[\d.]+" y="([\d.]+)"/g)][1], nb = /<rect class="bu" x="[\d.]+" y="([\d.]+)" width="\d+" height="([\d.]+)"/.exec(neg);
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
  // (1.71.3, F5: a chip that holds a result says it in words — "Proj: win by 5.3" —, the card's own line its spread; the tap is the same)
  const hs = S.sxSnapHtml({ kind: 'spread', snaps: [{ k: 'proj', label: 'Proj', v: -5.5, x: 5.3 }, { k: 'posted', label: 'Card', v: -2, x: null }, { k: 'szn', label: 'Avg SZN', v: 2, x: -2.1 }], line: -5.5 });
  T('2d. a projected margin of +5.3 is said as the result it is — "Proj: win by 5.3" beside "Card −2" (1.74.0: in a margin\'s words two chips are a phone\'s width — the average is on its tile), never "−5.3" — and a tap sets −5.5 (lit at −5.5)', () => [/>Proj: win by 5\.3<[\s\S]*>Card −2</.test(hs) && !/Avg/.test(hs) && !/−5\.3/.test(hs) && /data-v="-5\.5"/.test(hs) && /class="on"/.test(hs), txt(hs)]);
  // sxModel's own projection, when the chip is where it comes from: the exact number, never the chip's line
  S.view.open = true;
  S.view.sx = { ...S.sxBlank(), mode: 'p', sel, stat: 'pts', part: 'full', line: 32.5, from: { mk: 'Points', st: 'xx', line: 32.5, proj: 24.8, part: 'full' }, back: {} };
  let m = null; try { m = S.sxModel(); } catch (e) { m = { err: String(e) }; }
  T('2e. the page\'s projection (the dotted line) taken from the chip is its exact 24.8, never 24.5', () => [m && m.proj === 24.8, JSON.stringify(m && { proj: m.proj, err: m.err })]);
  S.view.sx = null;
}

// ======== 3 and 5: the strip, the log, the margin's pill and legend
// (1.71.3: …and which filters its sport has, `can`)
// (1.71.2: the model says its sample — pool, have, none, busy — and whether the card's reading still belongs to it)
const M0 = o => { const m = M1(o); return { pool: m.games, have: m.games.filter(g => g.v != null).length, cap: 0, busy: false, none: false, flt: false, own: true, tonight: null, parts: ['full'], sp: m.sel.sp, can: { venue: true, mates: true, lens: true }, ...m, cg: o && o.games && !o.cg ? o.games : m.cg }; };
const M1 = o => ({ ser: { st: 'ok' }, games: GAMES, cg: GAMES, st: { key: 'pts', label: 'Points', short: 'PTS', kind: 'n' }, sel: { k: 'p', sp: 'nba', id: 1, n: 'Isaac Jansen', key: 'LKP' }, qe: { stat: 'pts' }, part: 'full', lens: 'for',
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
  T('3e. soccer\'s CHANCE (shot attempts) is said SHOTS, its CC (chances created) CHANCES', () => [/<th>SHOTS<\/th>/.test(sl) && !/<th>CHANCE<\/th>/.test(sl) && /<th>CHANCES<\/th>/.test(sl) && !/<th>CC<\/th>/.test(sl), (sl.match(/<thead>[\s\S]*?<\/thead>/) || [''])[0]]);
}
{
  const g = [G(0, 6), G(1, -3), G(2, 2)], svg = l => S.sxBarsSvg(g, l, { w: 366, kind: 'spread' }), pill = s => [...s.matchAll(/<text class="tpt"[^>]*>([^<]*)</g)].map(m => txt(m[1])).join(' ');
  // (1.71.2, F16, at the owner's "Fix all 54": the pill is the spread again, as the field and the chips are — 1.71.1's ">+2" read as another
  //  line —, and the caption says the margin in words; 1.71.3, F17: the bars and their values are margins, so a "−2" pill stood at the +2 of
  //  the axis: it says the margin the line takes, in words, on two rows)
  T('5a. a −2 spread\'s pill: "wins by 2", where the bars are cut', () => [pill(svg(-2)) === 'wins by 2', pill(svg(-2))]);
  T('5b. a +3.5 spread\'s pill: "loses by 3.5"; a spread of 0: "level"', () => [pill(svg(3.5)) === 'loses by 3.5' && pill(svg(0)) === 'level', `${pill(svg(3.5))} ${pill(svg(0))}`]);
  const pw = s => +(/<rect class="tpb"[^>]*width="(\d+)"/.exec(s) || [])[1];
  T('5c. the pill is wide enough for the sign too (wider than a bare number\'s)', () => [pw(svg(-3.5)) > pw(S.sxBarsSvg(g, 3.5, { w: 366 })), `${pw(svg(-3.5))} vs ${pw(S.sxBarsSvg(g, 3.5, { w: 366 }))}`]);
  const m = M0({ kind: 'spread', line: -2, proj: 5.3, st: { key: 'mar', label: 'Margin', short: 'MAR', kind: 'spread' }, sel: { k: 't', sp: 'nba', id: 902, n: 'Owls', key: 'LKP' }, k: 't', lens: 'game', games: g, cg: g });
  let ch = ''; try { ch = S.sxChartHtml(m); } catch (e) { ch = 'threw ' + e; }
  T('5d. the page draws the margin\'s pill in words, the caption too: "green: covers −2 · exactly 2 pushes"', () => [pill(ch) === 'wins by 2' && /green: covers −2/.test(txt(ch)) && /exactly 2 pushes/.test(txt(ch)), txt(ch).slice(-200)]);
  T('5e. …and the projection beside its dots as the margin the bars are: "+5.3"', () => [/<text class="pjt"[^>]*>\+5\.3</.test(ch) && /dotted: the reading's projection/.test(txt(ch)), (txt(ch).match(/dotted:[^·]*/) || [''])[0]]);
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
  // (1.71.3: the same rule with the filters' lists, the snaps, the folds and the log's "more" in it; the stat tabs and the stepper's −/+ by their own)
  const tap = (rules.find(([s, b]) => /^\.wrap\.ph :is\(\.sxv \.fc button,/.test(s) && /min-height:40px/.test(b)) || ['', ''])[0];
  T('6a. every control of the page 40 px on a phone — the pills, the switches, the hit-rate cells, the line\'s − + and field, ‹, the search field', () => [/height:44px/.test(rule('.sxfd')) /* (1.81.0: the search field is a box of its own, its ✕ and Cancel 40 px) */ && /width:40px;height:40px/.test(rule('.sxfx')) && /min-height:40px/.test(rule('.sxcn')) && ['.sxv .fc button', '.sxv .sw button', '.sxv .btn', '.sxk button', '.sxsc button', '.sxln input', '.sxbk', '.sxpl .lnk', '.sxag', '.sxmr', '.sxsl', '.sxmb'].every(x => tap.includes(x)) /* (1.74.0, #104: a filter is one box, its name and its value inside it) */ && /min-height:40px/.test(rule('.wrap.ph .sxsn button')) && /height:42px/.test(rule('.sxtb button')), tap]);
  // (1.71.2, F28 / F40: the averages under the chart now, label over number in cells of one width; the control stack above the chart is shorter by that row)
  T('6b. the AVG / MEDIAN / VS LINE / STREAK tiles are no buttons: no 40 px height of their own', () => { const r = rule('.sxsp>div'); return [/padding:7px 2px 6px/.test(r) && !/min-height/.test(r) && !rules.some(([s, b]) => /\.wrap\.ph/.test(s) && /\.sxsp/.test(s) && /min-height/.test(b)), r]; });
  // (1.71.3: the new layout's own sizes — window, rate, record and average in one cell of a tray, four short lines; the chart starts under the
  //  answer, the line and the filters: tests/v1713_sx_page_unit.js measures that order, v1712_sx.js the page in a browser)
  T('6c. the hit-rate cells tight: 6 px of padding over and under, the rate\'s line 1.3, no gap of more than 4 px', () => [/padding:6px 1px 5px/.test(rule('.sxk>*')) && /line-height:1\.3/.test(rule('.sxk b')) && /gap:[0-4]px/.test(rule('.sxk')), rule('.sxk>*')]);
  T('6d. the gaps between the rows 10 px or less, the head\'s ‹ taking no more than its row', () => { const g = ['.sxh', '.sxlens', '.sxpj', '.sxfl', '.sxk', '.sxln'].map(s => [s, +(/margin:(?:[\d.]+(?:px)? ){2}([\d.]+)px/.exec(rule(s)) || [])[1]]); return [g.every(x => x[1] <= 10) && /height:34px/.test(rule('.sxbk')) && !/margin:-?[1-9]/.test(rule('.wrap.ph .sxbk')), g.join(' ')]; });
  T('6e. the strip\'s ‹ › × 40 × 40 on a phone, the log\'s rows 40 px', () => [/width:40px;height:40px/.test(rule('.wrap.ph :is(.sxsb .lnk,.sxx)')) && /height:40px/.test(rule('.wrap.ph .sxlog tr')), '']);
  T('6f. (guard) no text under 12 px in the page\'s rules (1.73.0; 11 before)', () => { const bad = rules.filter(([s, b]) => /\.sx/.test(s) && /font-size:\s*([\d.]+)px/.test(b) && +/font-size:\s*([\d.]+)px/.exec(b)[1] < 12); return [!bad.length, bad.map(x => x[0]).join(' | ')]; });
  // (1.71.3: the desktop's controls 28–36 px — still under the phone's 40, but the 36 px fields of a form)
  T('6g. (guard) the desktop: no control of the explorer over 36 px outside .wrap.ph (.sxsk: the grey cells while a season is read, no control; 1.72.0, moved: .sxrt.n, the reading\'s tile, no control either; 1.83.4: .sxpj, the strip in its place; 1.84.5: .sxin, the insight under it; 1.89.0: .sxsbw, the room a side\'s supporting stats take, held while they are read)', () => { const L = rules.filter(([s, b]) => /\.sx/.test(s) && !/\.wrap\.ph|\.sxsk|^\.sxsbw$|^\.sxpj$|^\.sxin(?:\.h3)?$|^\.sxsl,\.sxmb$|^\.sxcn$|^\.sxhr$|^\.sxqr$|^\.sxno \.btn$|^\.sxsf button>span$/.test(s) /* (1.86.1: the room round a face among the search's people, as high as its picture: no control of its own) */ /* (1.81.0: the search page's rows, drawn 52 px everywhere, its button and Cancel 40; 1.84.15: its "Ask" row among them, 56) */ /* (1.74.0, #104: the filters' boxes have been 42 px everywhere since 1.71.3, by their height; now by min-height, so large letters fit) */ && +(/min-height:(\d+)px/.exec(b) || [])[1] > 36); return [!L.length && /min-height:28px/.test(rule('.sxv .fc button,.sxv .sw button')), L.map(x => x[0]).join(' | ')]; });
}

// ======== 7. the matchup and the opponent's rank badge
{
  const ROWS = [{ label: 'Points', us: '', them: '116.6', usRank: null, themRank: 24 }, { label: 'Field goal %', us: '', them: '49.1', usRank: null, themRank: 29 }, { label: 'Rebounds', us: '', them: '43.2', usRank: null, themRank: 10 },
    { label: 'Def · Opponent points', us: '', them: '111.3', usRank: null, themRank: 1 }, { label: 'Def · Opponent FG %', us: '', them: '49.0', usRank: null, themRank: 6 }, { label: 'Def · Steals', us: '', them: '5.3', usRank: null, themRank: 16 }];
  const set = rows => S.setMatch && S.setMatch(() => ({ st: 'ok', rows, src: 'feed' }));
  const mh = o => { let h = ''; try { h = S.sxMatchHtml(M0(o)); } catch (e) { h = 'threw ' + e; } return h; };
  set(ROWS);
  const h = mh({});
  T('7a. a player\'s page, his side\'s numbers not held: the opponent\'s column alone — no column of dashes', () => { const TB = h.match(/<table[^>]*>[\s\S]*?<\/table>/g) /* (1.74.0, #110: the table has a name) */ || [], R1 = TB.join('').match(/<tr>(?:(?!<\/tr>)[\s\S])*<td[\s\S]*?<\/tr>/g) || []; return [TB.length === 2 && R1.length >= 4 && !/<th[^>]*>LKP</.test(h) && R1.every(r => (r.match(/<td>[\d.]+(?: <span class="dim">[^<]*<\/span>)?<\/td>/g) || []).length === 1) && />RIV allows</.test(h) && !/<td[^>]*>–<\/td>/.test(h), `${R1.length} rows: ${R1[0]}`]; }); // (1.71.2, F32: the stat's own rows, then the rest folded; 1.71.3, F31: no column's head to read — each group says whose numbers it holds)
  T('7b. the heading says whose numbers they are, in plain words — never "· feed" or "· memo"', () => [/Opponent · RIV/.test(txt(h)) && /Real's own numbers and league ranks/.test(txt(h)) && !/· (feed|memo)\b/.test(txt(h)), txt(h).slice(0, 140)]);
  T('7c. the badge names its stat in Real\'s words: "RIV · opponent points 111.3 · team rank #1 on Real", its title saying it is the team\'s, not a position\'s', () => [/RIV · opponent points 111\.3 · team rank 1st of 30 on Real/.test(txt(h)) /* (1.86.1: "20th of 30" where Real's own numbers don't say which way) */ && /not a position's/.test(h), txt(h).slice(0, 200)]);
  const pa = mh({ st: { key: 'pa', label: 'Pts + Ast', short: 'P+A', kind: 'n' } });
  T('7d. (guard) no row of the stat\'s words (Pts + Ast): no badge — never a made-up defence against a position', () => [!/class="sxob"/.test(pa) && />RIV allows</.test(pa) /* (1.71.3: the group's own words) */, txt(pa).slice(0, 120)]);
  const st = mh({ st: { key: 'stl', label: 'Steals', short: 'STL', kind: 'n' } });
  T('7e. (guard) a defence\'s own count (its steals) is no "allows": no badge for steals', () => [!/class="sxob"/.test(st), txt(st).slice(0, 120)]);
  const q1 = mh({ part: 'q1' });
  T('7f. (guard) a part (1Q) against a whole season\'s row: no badge', () => [!/class="sxob"/.test(q1), '']);
  const ag = mh({ k: 't', lens: 'against', sel: { k: 't', sp: 'nba', id: 901, n: 'Owls', key: 'LKP' } });
  T('7g. a side\'s Against: the opponent\'s own, "RIV · points 116.6 · team rank #24 on Real"', () => [/RIV · points 116\.6 · team rank 24th of 30 on Real/.test(txt(ag)), txt(ag).slice(0, 200)]);
  const gm = mh({ k: 't', lens: 'game', st: { key: 'tot', label: 'Total points', short: 'TOT', kind: 'n' }, sel: { k: 't', sp: 'nba', id: 901, n: 'Owls', key: 'LKP' } });
  T('7h. (guard) the Game lens (two sides\' sum): no badge', () => [!/class="sxob"/.test(gm), '']);
  set(ROWS.map((r, i) => ({ ...r, us: String(100 + i), usRank: i + 1 })));
  const two = mh({ k: 't', sel: { k: 't', sp: 'nba', id: 901, n: 'Owls', key: 'LKP' } });
  T('7i. both sides held: both columns, "Matchup · LKP vs RIV"', () => [/<th[^>]*>LKP</.test(two) && /<th[^>]*>RIV</.test(two) && /Matchup · LKP vs RIV/.test(txt(two)), txt(two).slice(0, 100)]);
  if (S.setMatch) S.setMatch(() => ({ st: 'ok', rows: [{ label: 'Goals against', us: '2.9', them: '3.1', usRank: 9, themRank: 20 }], src: 'memo' }));
  const nh = mh({ sel: { k: 't', sp: 'nhl', id: 5, n: 'Hawks', key: 'ICV' }, k: 't', lens: 'for', st: { key: 'g', label: 'Goals', short: 'G', kind: 'n' } });
  T('7j. the game on screen\'s comparison is said so ("this game\'s comparison"); hockey\'s goals → the opponent\'s goals against', () => [/this game's comparison/i.test(txt(nh)) && /RIV · goals against 3\.1 · team rank 20th of 32 on Real/.test(txt(nh)), txt(nh).slice(0, 200)]);
  if (S.setMatch) S.setMatch(() => ({ st: 'ok', rows: [{ label: 'Def · Opponent points', us: '', them: '111.3', usRank: null, themRank: null }], src: 'feed' }));
  const nr = mh({});
  T('7k. a row with no rank from Real: the badge names no rank', () => [/RIV · opponent points 111\.3 on Real/.test(txt(nr)) && !/team rank/.test(txt(nr)), txt(nr).slice(0, 160)]);
}
// ======== the review of 4be920c: what it found, each wrong on that build
{
  const r = (label, them, rk = 5) => ({ label, them: String(them), themRank: rk });
  const B = (label, rows, o = {}) => { try { const x = S.sxOppBadge({ st: { label }, part: 'full', kind: 'n', k: 'p', lens: 'for', sel: { sp: 'nba' }, ...o }, rows, 'OPP'); return x && x.txt; } catch (e) { return 'threw ' + e; } };
  const AG = { k: 't', lens: 'against' }, NHL = { sel: { sp: 'nhl' } };
  for (const [st, bad, good, o] of [['Points', 'Opp points in the paint', 'Opponent points'], ['Threes made', 'Opp 3-pointers attempted', 'Opp 3-pointers made'], ['Goals', 'Expected goals against', 'Goals against'], ['Rebounds', 'Opp offensive rebounds', 'Opp rebounds'],
    ['Rebounds', 'Offensive rebounds', 'Rebounds', AG], ['Goals', 'Power play goals', 'Goals', { ...AG, ...NHL }], ['Touchdowns', 'Passing touchdowns allowed', 'Touchdowns allowed']])
    T(`r3. ${st}: never "${bad}", listed first or last`, () => { const a = B(st, [r(bad, 1), r(good, 2)], o), b = B(st, [r(good, 2), r(bad, 1)], o), c = B(st, [r(bad, 1)], o), w = `OPP · ${good[0].toLowerCase()}${good.slice(1)} 2 · team rank 5th on Real`; return [a === w && b === w && c === null, [a, b, c].join(' | ')]; });
  T('r3h. "per game" and Real\'s short forms: "Goals against per game", "OPPG", "opp ppg", and "ppg" for a side\'s Against', () => { const L = [B('Goals', [r('Goals against per game', 2.9)], NHL), B('Points', [r('ppg', 110), r('Def · OPPG', 111.3)]), B('Points', [r('opp ppg', 111.3)]), B('Points', [r('Def · oppg', 111.3), r('ppg', 110)], AG)]; return [/goals against per game 2\.9/.test(L[0]) && /OPPG 111\.3/.test(L[1]) && /opp ppg 111\.3/.test(L[2]) && /ppg 110/.test(L[3]), L.join(' | ')]; });
  T('r3i. none for steals, blocks, turnovers, sacks or strikeouts (whose they are reads backwards)', () => { const L = [['Steals', 'Opp steals'], ['Blocks', 'Opp blocks'], ['Turnovers', 'Opp turnovers'], ['Sacks', 'Sacks allowed'], ['Strikeouts', 'Opp strikeouts']].map(([a, b]) => B(a, [r(b, 7.9)])); return [L.every(x => x === null), L.join(' | ')]; });
  T('r3j. none for a rank of 0 or below', () => { const L = [0, -1].map(k => B('Points', [r('Opponent points', 111.3, k)])); return [L.every(x => x === null), L.join(' | ')]; });
  T('r3k. every row Real gives is looked through, the table still 16: a row past the 16th has its badge', () => {
    S.setT2(() => ({ st: [...Array.from({ length: 17 }, (_, i) => ['Offense', `Thing ${i}`, '1', 2]), ['Defense', 'Opponent points', '111.3', 1]] }));
    let M = null; try { M = S.realMatch({ k: 't', sp: 'nba', id: 901 }, 902); } catch (e) { M = { e: String(e) }; }
    if (S.setMatch) S.setMatch(() => M); const h = S.sxMatchHtml(M0({ k: 't', sel: { k: 't', sp: 'nba', id: 901, n: 'Owls', key: 'LKP' } }));
    return [M.rows && M.rows.length === 16 && /opponent points 111\.3/.test(h), `${M.rows && M.rows.length} rows; ${M.e || ''}`]; });
}
{
  const svg = S.sxBarsSvg(GAMES, 32.5, { w: 366 }), w28 = [...svg.matchAll(/<rect class="vb"[^>]*width="(\d+)"/g)].map(m => +m[1]);
  T('r5. the pills 5 px each side of their digits ("28": 13.4 + 10), so no dash butts against a number', () => [w28.every(w => w >= 20) && Math.max(...w28) >= 24, w28.join(',')]);
  const many = S.sxBarsSvg(Array.from({ length: 20 }, (_, i) => G(i, 27, { ax: true, d: '1/1', opp: 'A', at: 'vs', min: '' })), 45, { w: 366 }) /* (1.84.10, moved: at 27.5 the line ran through every one of these upright numbers, and such a number stands inside its bar now, with no pill) */, P = [...many.matchAll(/<rect class="vb" x="([\d.-]+)"[^>]*width="(\d+)"/g)].map(m => [+m[1], +m[1] + +m[2]]);
  // (1.71.2, F29: labels too near for each bar are left out, the pills of the ones said kept apart)
  T('r5b. …never wider than reaches the pill beside it', () => [P.length >= 1 && P.every((p, i) => !i || P[i - 1][1] <= p[0] + 2), P.slice(0, 3).join(' | ')]);
}
{
  const wide = VALS.map((v, i) => G(i, v, { d: ['12/19', '12/16', '12/13', '12/11', '12/8', '12/6', '12/3', '12/1', '11/28', '11/25'][i], at: [1, 3, 4, 5, 7, 9].includes(i) ? '@' : 'vs', opp: ['GRV', 'BEL', 'EWK', 'SNC', 'RIV', 'DUN', 'MDW', 'PTH', 'CDP', 'FHV'][i] })), h = S.sxChartHtml(M0({ games: wide, cg: wide })), w = +(/<svg class="sxc" width="(\d+)"/.exec(h) || [])[1];
  T('r6. a desktop chart the box holds (over 380, under 392 px) is not faded; one that scrolls is', () => { const L = Array.from({ length: 60 }, (_, i) => G(i, 20 + i)); return [w > 300 && w <= 392 && !/class="sxcw sxs"/.test(h) && /class="sxcw sxs"/.test(S.sxChartHtml(M0({ games: L, cg: L }))), `${w} px`]; });
}
{
  const L = Array.from({ length: 22 }, (_, i) => G(i, 20 + i, { d: `11/${30 - i}` })), n = h => (h.match(/<tr class="[^"]*" data-act="sxBar"/g) || []).length, at = (ph, q = {}) => { S.setPh(ph); try { return S.sxLogHtml(M0({ games: L, q: { ...M0({}).q, ...q } })); } finally { S.setPh(false); } };
  T('r7. a phone\'s log: the newest 10, then "12 more games"', () => { const h = at(true); return [n(h) === 10 && /data-act="sxLog"[^>]*>12 more games</.test(h), `${n(h)} rows`]; });
  T('r7b. …the rest once tapped (1.74.0, #44: a bar tapped in the chart opens under the chart, so it no longer unfolds the log under it)', () => { const a = [n(at(true, { lg: true })), n(at(true, { bar: 115 })), n(at(true, { bar: 103 }))]; return [a.join() === '22,10,10', a.join()]; });
  T('r7c. the desktop keeps every row of a season (1.74.0, #100: its newest 25 of more)', () => { const h = at(false); return [n(h) === 22 && !/sxLog/.test(h) && n(at(true)) === 10, `${n(h)}`]; });
  T('r7d. the tap opens it in tab memory; each new player or team begins with it closed', () => { S.view.sx = { ...S.sxBlank(), mode: 'p', sel: { k: 'p', sp: 'nba', id: 1 } }; if (S.setRender) S.setRender(() => {}); const a = S.view.sx.lg; S.sxAct('sxLog', { dataset: {} }); const b = S.view.sx.lg; S.view.sx = null; return [a === false && b === true && S.sxBlank().lg === false, `${a} ${b}`]; });
}
{
  const st = S.sxStripHtml(M0({ q: { ...M0({}).q, bar: 100 } }));
  T('r8a. the strip\'s pairs each whole with the separator before it, a line\'s first separator clipped off — none dangles; the box\'s numbers each in a tile of its own (1.84.2, the critique: a period\'s had tiles, the whole game\'s a grey run of words)', () => [/<div><i>FT<\/i><b>7\/8<\/b><\/div>/.test(st) && /<div><i>REB<\/i><b>7<\/b><\/div>/.test(st) && /<div class="sxps"><div><span><i><\/i>/.test(st) && /white-space:nowrap/.test(rule('.sxps span')) && /overflow:hidden/.test(rule('.sxps')) && /margin-left:-12px/.test(rule('.sxps>div')) && /width:12px/.test(rule('.sxps i')), txt(st).slice(0, 90)]);
  const sg = G(0, 4, { vol: [['SH', 4], ['xG', 0.4]], box: [['GOAL', 1], ['CHANCE', 4], ['CC', 1]] }), so = o => M0({ sel: { k: 'p', sp: 'soccer', id: 5, n: 'Ana Ruiz' }, st: { key: 'sh', label: 'Shots', short: 'SH', kind: 'n' }, games: [sg], cg: [sg], ...o });
  T('r8b. soccer\'s Shots: the log has them once (SH, no SHOTS column), and the strip too', () => { const l = S.sxLogHtml(so({})), t = txt(S.sxStripHtml(so({ q: { ...M0({}).q, bar: 100 } }))); return [!/<th>SHOTS<\/th>/.test(l) && /<th>SH<\/th>/.test(l) && (t.match(/\b(SH|SHOTS)\b/g) || []).length === 1, t]; });
  const c = { avg: -1.8, med: 2, diff: -3.8, strk: { n: 1, side: 'o' }, w: {}, lo: -35, hi: 28, home: { avg: 2.5, n: 4, h: 2 } };
  T('r8c. a margin\'s median in words (1.71.2, F16): "won by 2", its range "lost by 35 to won by 28"; its average on the tile alone (1.74.0, #50)', () => { const k = txt(S.sxAvgHtml ? S.sxAvgHtml(c, { kind: 'spread' }) : ''), p = txt(S.sxSplitHtml(M0({ kind: 'spread', calc: c }))); return [/^MEDIAN won by 2 /.test(k.trim()) && !/AVG/.test(k) && /Range lost by 35 to won by 28/i.test(p), `${k.slice(-60)} / ${p}`]; }); // (1.71.3: the splits' rows are named in plain case)
  T('r8d. a count\'s stay as they were: "MEDIAN 2", "RANGE 22–47"', () => { const k = txt(S.sxAvgHtml ? S.sxAvgHtml(c, { kind: 'n' }) : ''), p = txt(S.sxSplitHtml(M0({ calc: { ...c, lo: 22, hi: 47 } }))); return [/MEDIAN 2 /.test(k) && /Range 22 ?[–-] ?47/i.test(p), p]; });
  T('r8e. a phone\'s cells under the chart of one width (1.74.0: three of them, or two), their numbers centred (1.71.2, F40: a long STREAK pushed the row off the panel\'s edge at 320–360 px)', () => [/grid-auto-columns:minmax\(0,1fr\)/.test(rule('.sxsp')) && /align-items:center/.test(rule('.sxk>*')) && /min-width:0/.test(rule('.sxk>*')), rule('.sxsp')]); // (1.71.3: MEDIAN L10 is the widest name, its cell a fifth wider)
}
// ======== the second review (of e2bfb4d): a period's strip and log, a margin's log
{
  const L = Array.from({ length: 3 }, (_, i) => G(i, 4 + i, { min: '', vol: [], box: [['MIN', 34], ['PTS', 31], ['REB', 6]] })), q1 = { part: 'q1', st: { key: 'pts', label: 'Points', short: 'PTS', kind: 'n' }, games: L, cg: L }, h = S.sxLogHtml(M0(q1));
  T('s1. a period\'s log: "1Q PTS", and the whole game\'s PTS (another number) still beside it', () => [/<th>1Q\u00a0PTS<\/th>/.test(h) && /<th>PTS<\/th>/.test(h) && />31<\/td>/.test(h), txt(h).slice(0, 80)]);
  T('s1b. …the whole game\'s own column still once', () => { const f = S.sxLogHtml(M0({ ...q1, part: 'full' })); return [(f.match(/<th>PTS<\/th>/g) || []).length === 1 && !/1Q/.test(f), txt(f).slice(0, 80)]; });
  const sg = G(0, 2, { min: '', vol: [], box: [['GOAL', 1], ['CHANCE', 4]] }), so = { sel: { k: 'p', sp: 'soccer', id: 5, n: 'Ana Ruiz' }, part: 'h1', st: { key: 'sh', label: 'Shots', short: 'SH', kind: 'n' }, games: [sg], cg: [sg] };
  T('s2. soccer\'s 1st-half shots: the match\'s SHOTS stays in the log and the strip, each said for what it is', () => { const l = txt(S.sxLogHtml(M0(so))), t = txt(S.sxStripHtml(M0({ ...so, q: { ...M0({}).q, bar: 100 } }))); return [/1H\sSH/.test(l) && /SHOTS/.test(l) && /1st half SH 2/.test(t) && /whole (?:game|match)(?: only: Real gives these by (?:game|match) .*)?:? ?GOAL 1/i.test(t) && /SHOTS 4/.test(t) /* (1.78.0: what Real gives by the game alone, under the half's own) */, `${l.slice(0, 80)} / ${t}`]; });
  const mg = [G(0, 23), G(1, -18), G(2, 0)], mm = { kind: 'spread', line: -2, k: 't', lens: 'game', part: 'full', st: { key: 'mar', label: 'Margin', short: 'MAR', kind: 'spread' }, games: mg, cg: mg };
  T('s3. a margin\'s log and strip in words (1.71.2, F16): "won by 23", "lost by 18", "level"', () => { const l = S.sxLogHtml(M0(mm)), t = txt(S.sxStripHtml(M0({ ...mm, q: { ...M0({}).q, bar: 100 } }))); return [/<td class="sxv o"><span>won by 23</.test(l) && /<td class="sxv u"><span>lost by 18</.test(l) && /<td class="sxv u"><span>level</.test(l) && /won by 23/.test(t), t]; });
}
// ======== the version
T('v. @version 1.71.1 or later', () => { const v = (/@version\s+([\d.]+)/.exec(SRC) || [])[1] || ''; const [a, b, c] = v.split('.').map(Number); return [a > 1 || (a === 1 && (b > 71 || (b === 71 && c >= 1))), v]; });
done();
