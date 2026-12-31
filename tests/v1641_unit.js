// 1.64.1 — two players with one name (the savings comparison of Dec 14 2026, VAN @ SJ: Real lists two Vancouver players named Elias
// Pettersson — the centre, id 8480012, and the defenceman, id 8483678. The briefing wrote both "Elias Pettersson (VAN)", and findBox took
// whichever came first, so a prop on one followed the other's line; a reading that told them apart — "Elias Pettersson (D)" — was
// followed by neither). Each is named with a tag, his position:
//   §1 the tags: the position when theirs differ; the same position, none (a number is lost by normName); a name no one else has, none
//   §2 the briefing's names (pname): "Elias Pettersson (C)" / "E. Pettersson (D)"; the reading and the picks step are told to keep the tag
//   §3 findBox: the tag says which; no tag, neither; one of them alone in the box (the other not playing): only by his own tag;
//      his own first name before an initial (Jaylin is not Jalen Williams)
//   §4 a prop's bet and the same-player checks keep the two apart; a prop follows his own box line
//   §5 the review's grading of projections (projBoxRow)
//   §6 the review of 1.64.1: a short first name (Cam Johnson); a name another game's twins had; a slimmed box row keeps the position;
//      an injury's entry with no position; the names a comment or a prop's bet is read by take no tag for a word
//   node tests/v1641_unit.js   (FILE=path to run the checks against another build)
'use strict';
process.env.TZ = 'UTC';
const { load, check, done } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const L0 = (names, store = {}, o = {}) => { try { return load(names, store, { file: FILE, ...o }); } catch (e) { return { err: String(e).slice(0, 300) }; } };
const tryV = f => { try { return f(); } catch (e) { return 'threw: ' + String(e && e.message || e).slice(0, 200); } };

// Real's own shapes (from the VAN @ SJ responses): the players list has the position; a box row has it on the row, the jersey on its player
const C = { id: 8480012, firstName: 'Elias', lastName: 'Pettersson', position: 'C', teamId: 23 };
const D = { id: 8483678, firstName: 'Elias', lastName: 'Pettersson', position: 'D', teamId: 23 };
const BOESER = { id: 8478444, firstName: 'Brock', lastName: 'Boeser', position: 'RW', teamId: 23 };
const row = (p, sog, jersey) => ({ playerId: p.id, teamId: p.teamId, position: p.position, player: { id: p.id, firstName: p.firstName, lastName: p.lastName, displayName: `${p.firstName[0]}. ${p.lastName}`, jersey, teamId: p.teamId }, statValues: [{ label: 'sog', value: sog }, { label: 'toi', value: '18:00' }] });
const BOX = [row(C, 4, 40), row(BOESER, 3, 6), row(D, 1, 25)]; // (the centre first: 1.64 took him for either)

const OLD = ['pname', 'findBox', 'propValue', 'betOf', 'samePl', 'READING_SYSTEM', 'picksSys'], NEW = ['twinTags', 'twinRow', 'twinsSee'];
const lo = names => { const a = L0([...NEW, ...names]); if (!a.err) return a; const b = L0(names); for (const k of NEW) b[k] = () => { throw new Error(`${k}: not in this build`); }; b.err0 = a.err; return b; }; // (an older build: what it has is checked)
const S = lo(OLD);
check('loads', !S.err && !S.err0, S.err || S.err0);

// ============ §1 the tags ============
{
  const t = tryV(() => S.twinTags([C, D, BOESER].map(S.twinRow)));
  check('§1 two players with one name, different positions: each tagged by his position (C / D); anyone else, nothing', t instanceof Map && t.get('8480012') === 'C' && t.get('8483678') === 'D' && !t.has('8478444'), t instanceof Map ? [...t] : t);
  const t2 = tryV(() => S.twinTags([row({ ...C, position: 'D' }, 0, 40), row(D, 0, 25)].map(S.twinRow)));
  check('…the same position, numbers or none: no tag — a number in brackets is lost by normName, so "#40" and "#25" would be one key (review)', t2 instanceof Map && t2.size === 0, t2 instanceof Map ? [...t2] : t2);
  const t3 = tryV(() => S.twinTags([{ ...C, position: 'D' }, D].map(S.twinRow)));
  check('…the same position and no numbers to tell them by: no tag (findBox then follows neither)', t3 instanceof Map && t3.size === 0, t3 instanceof Map ? [...t3] : t3);
  const t4 = tryV(() => S.twinTags([C, C, { ...C }].map(S.twinRow)));
  check('…the same player seen twice (players list and box) is one player, not two', t4 instanceof Map && t4.size === 0);
}

// ============ §2 the names the briefing writes ============
{
  check('§2 before any is seen: his name as Real gives it', S.pname(C) === 'Elias Pettersson');
  tryV(() => S.twinsSee([C, D, BOESER, ...BOX]));
  check('…once the game\'s players are seen: "Elias Pettersson (C)" and "Elias Pettersson (D)" — Boeser as he is', S.pname(C) === 'Elias Pettersson (C)' && S.pname(D) === 'Elias Pettersson (D)' && S.pname(BOESER) === 'Brock Boeser', [S.pname(C), S.pname(D), S.pname(BOESER)]);
  check('…a box row\'s short name too: "E. Pettersson (D)"', S.pname(BOX[2].player) === 'E. Pettersson (D)', S.pname(BOX[2].player));
  check('…another player with the same id in another sport\'s list (another name) is not tagged', S.pname({ id: 8480012, firstName: 'Someone', lastName: 'Else' }) === 'Someone Else');
  check('…the briefing sees the game\'s players, its key players and its box before it writes a name (briefGen → twinsSee)', /function\* briefGen\(d\) \{\s*const \{ game \} = d;\s*twinsSee\(\[\.\.\.\(d\.players\?\.players \|\| \[\]\), \.\.\.\(d\.key \|\| \[\]\), \.\.\.\(d\.stats\?\.playerBoxScores \|\| \[\]\)\]\)/.test(SRC));
  check('…the briefing\'s own name helpers are pname (one tag everywhere)', (SRC.match(/const nameOf = p => \(p \? pname\(\{ \.\.\.p, label: '' \}\) : ''\);/g) || []).length === 3);
  check('…the reading is told to write the tag every time it names him', /when two players share a name, the briefing writes each with a tag in brackets, his position \("Elias Pettersson \(C\)", "Elias Pettersson \(D\)"\): write the tag every time you name him/.test(S.READING_SYSTEM));
  check('…and the picks step to keep it', /with the tag in brackets the reading gives a player who shares his name \("Elias Pettersson \(D\)"\)/.test(tryV(() => S.picksSys())), String(tryV(() => S.picksSys())).slice(0, 80));
}

// ============ §3 findBox ============
{
  const S2 = lo(['findBox']); // a tab that has seen nothing of the game's players: the box alone tells
  const id = b => (b ? b.playerId : null);
  check('§3 "Elias Pettersson (D)": the defenceman\'s row (1.64 found no one: the tag read as a family name)', id(S2.findBox(BOX, 'Elias Pettersson (D)')) === D.id, id(S2.findBox(BOX, 'Elias Pettersson (D)')));
  check('…"Elias Pettersson (C)": the centre\'s', id(S2.findBox(BOX, 'Elias Pettersson (C)')) === C.id);
  check('…"Elias Pettersson" with no tag: neither — 1.64 followed whichever came first', S2.findBox(BOX, 'Elias Pettersson') === null, id(S2.findBox(BOX, 'Elias Pettersson')));
  check('…"E. Pettersson": neither', S2.findBox(BOX, 'E. Pettersson') === null);
  check('…anyone else as before (Brock Boeser; "B. Boeser"; a tag that fits him)', id(S2.findBox(BOX, 'Brock Boeser')) === BOESER.id && id(S2.findBox(BOX, 'B. Boeser')) === BOESER.id && id(S2.findBox(BOX, 'Brock Boeser (RW)')) === BOESER.id);
  const only = [row(C, 4, 40), row(BOESER, 3, 6)]; // the defenceman not playing
  check('…the defenceman not in the box: "Elias Pettersson (D)" is no one — never the centre', S2.findBox(only, 'Elias Pettersson (D)') === null, id(S2.findBox(only, 'Elias Pettersson (D)')));
  check('…and the centre by his own tag', id(S2.findBox(only, 'Elias Pettersson (C)')) === C.id);
  tryV(() => S2.twinsSee([C, D]));
  check('…once the tab knows the two share a name: an untagged "Elias Pettersson" is no one, even with one of them in the box', S2.findBox(only, 'Elias Pettersson') === null, id(S2.findBox(only, 'Elias Pettersson')));
  const W = [{ playerId: 1, position: 'F', player: { id: 1, firstName: 'Jalen', lastName: 'Williams' }, statValues: [] }, { playerId: 2, position: 'C', player: { id: 2, firstName: 'Jaylin', lastName: 'Williams' }, statValues: [] }];
  check('§3 one family name, one initial, two first names: "Jaylin Williams" is Jaylin, not the Jalen listed first (1.64: Jalen)', id(S2.findBox(W, 'Jaylin Williams')) === 2 && id(S2.findBox(W, 'Jalen Williams')) === 1, [id(S2.findBox(W, 'Jaylin Williams')), id(S2.findBox(W, 'Jalen Williams'))]);
}

// ============ §4 bets, the same player, his line ============
{
  const pC = { player: 'Elias Pettersson (C)', market: 'Shots on Goal', line: '2.5', pick: 'over' }, pD = { player: 'Elias Pettersson (D)', market: 'Shots on Goal', line: '2.5', pick: 'over' };
  const bC = tryV(() => S.betOf(pC, true, false, null, 'nhl')), bD = tryV(() => S.betOf(pD, true, false, null, 'nhl'));
  check('§4 a prop on each: two bets, each under his family name with his tag (1.64: both "prop|d|…" and "prop|c|…")', bC && bD && bC.k !== bD.k && /^prop\|pettersson \(c\)\|/.test(bC.k) && /^prop\|pettersson \(d\)\|/.test(bD.k), [bC && bC.k, bD && bD.k]);
  const bB = tryV(() => S.betOf({ player: 'Brock Boeser', market: 'Shots on Goal', line: '2.5', pick: 'over' }, true, false, null, 'nhl'));
  check('…anyone else\'s bet as before', bB && /^prop\|boeser\|/.test(bB.k), bB && bB.k);
  check('…"(C)" and "(D)" are two players (samePl); a tag and none, the same name, as before', S.samePl('Elias Pettersson (C)', 'Elias Pettersson (D)') === false && S.samePl('Elias Pettersson (D)', 'Elias Pettersson (D)') === true && S.samePl('Elias Pettersson', 'E. Pettersson') === true);
  const vD = tryV(() => S.propValue(S.findBox(BOX, pD.player), pD.market)), vC = tryV(() => S.propValue(S.findBox(BOX, pC.player), pC.market));
  check('…each prop followed on his own box line: the defenceman 1 shot, the centre 4', +vD === 1 && +vC === 4, [vD, vC]);
}

// ============ §5 the review's grading of projections ============
{
  const S5 = lo(['projBoxRow']);
  const id = b => (b ? b.playerId : null);
  check('§5 a projection of "Elias Pettersson (D)" is graded on the defenceman\'s final line (1.64: no one — the tag read as a name)', id(S5.projBoxRow(BOX, 'Elias Pettersson (D)')) === D.id, id(S5.projBoxRow(BOX, 'Elias Pettersson (D)')));
  check('…"(C)" on the centre\'s; an untagged "Elias Pettersson" on neither; anyone else as before', id(S5.projBoxRow(BOX, 'Elias Pettersson (C)')) === C.id && S5.projBoxRow(BOX, 'Elias Pettersson') === null && id(S5.projBoxRow(BOX, 'Brock Boeser')) === BOESER.id);
}

// ============ §6 the review of 1.64.1 ============
{
  const S6 = lo(['findBox', 'twinTagOk', 'pboxSlim', 'pqRows', 'whoNames', 'chatRoster', 'cur']);
  const id = b => (b ? b.playerId : null);
  const bx = (pid, first, last, position) => ({ playerId: pid, teamId: 1, position, player: { id: pid, firstName: first, lastName: last }, statValues: [{ label: 'pts', value: 10 }] });
  const J = [bx(11, 'Cameron', 'Johnson', 'F'), bx(12, 'Keldon', 'Johnson', 'F')];
  check('§6 "Cam Johnson" with Cameron and Keldon Johnson in the box: Cameron, as 1.64 found him (1.64.1: no one — "cam" is not "cameron")', id(S6.findBox(J, 'Cam Johnson')) === 11, id(S6.findBox(J, 'Cam Johnson')));
  const H = [bx(21, 'Herbert', 'Jones', 'F'), bx(22, 'Tyus', 'Jones', 'G')];
  check('…"Herb Jones": Herbert; "Tyus Jones": Tyus', id(S6.findBox(H, 'Herb Jones')) === 21 && id(S6.findBox(H, 'Tyus Jones')) === 22, [id(S6.findBox(H, 'Herb Jones')), id(S6.findBox(H, 'Tyus Jones'))]);
  const M = [bx(31, 'Michael', 'Smith', 'G'), bx(32, 'Jalen', 'Smith', 'F')];
  check('…"Mike Smith": the one Smith with his initial, Michael', id(S6.findBox(M, 'Mike Smith')) === 31, id(S6.findBox(M, 'Mike Smith')));
  const W = [bx(1, 'Jalen', 'Williams', 'F'), bx(2, 'Jaylin', 'Williams', 'C')];
  check('…and still "Jaylin Williams" is Jaylin; "J. Williams", an initial of both, is neither (1.96.0: he was the first listed)', id(S6.findBox(W, 'Jaylin Williams')) === 2 && S6.findBox(W, 'J. Williams') === null);
  // another game's twins, seen earlier in the tab: tonight's only Michael Smith is still found (1.64.1: no one — known by the name alone)
  tryV(() => S6.twinsSee([{ id: 501, firstName: 'Michael', lastName: 'Smith', position: 'C' }, { id: 502, firstName: 'Michael', lastName: 'Smith', position: 'D' }]));
  const M2 = [bx(777, 'Michael', 'Smith', 'G'), bx(32, 'Jalen', 'Smith', 'F')];
  check('§6 a name another game\'s twins had (seen earlier in the tab): tonight\'s only Michael Smith is found (1.64.1: no one)', id(S6.findBox(M2, 'Michael Smith')) === 777 && id(S6.findBox(M2, 'M. Smith')) === 777, [id(S6.findBox(M2, 'Michael Smith')), id(S6.findBox(M2, 'M. Smith'))]);
  check('…while that game\'s own twin by id is still no one untagged', S6.findBox([bx(501, 'Michael', 'Smith', 'C')], 'Michael Smith') === null);
  // the review's part boxes: a slimmed row keeps the position, so "(D)" finds the defenceman and not "neither"
  const slim = tryV(() => S6.pboxSlim(BOX));
  check('§6 a part box slimmed for keeping keeps each row\'s position (1.64.1: dropped — both tags passed, findBox found no one)', Array.isArray(slim) && slim.every(b => b.position) && id(S6.findBox(slim, 'Elias Pettersson (D)')) === D.id && id(S6.findBox(slim, 'Elias Pettersson (C)')) === C.id, Array.isArray(slim) ? slim.map(b => [b.playerId, b.position, id(S6.findBox(slim, 'Elias Pettersson (D)'))]) : slim);
  const BOXP = BOX.map(b => ({ ...b, statValues: [...b.statValues, { label: 'pts', value: b.playerId === C.id ? 8 : b.playerId === D.id ? 3 : 0 }] })); // (1.64.5: a play by play is read only when it adds up to the final box — pqWhole)
  const pq = tryV(() => S6.pqRows({ pq: { [C.id]: [0, [[5, 1, 2], [3, 0, 1]]], [D.id]: [0, [[2, 0, 0], [1, 0, 1]]] } }, BOXP, 'nba'));
  check('…and the play-by-play\'s part boxes (pqRows) the same', pq && pq[1] && pq[1].every(b => b.position) && id(S6.findBox(pq[1], 'Elias Pettersson (D)')) === D.id, pq && pq[1] ? pq[1].map(b => [b.playerId, b.position]) : pq);
  // an injury's entry with no position: by the tab's own tag for him
  tryV(() => S6.twinsSee([C, D]));
  const noPos = { playerId: D.id, player: { id: D.id, firstName: 'Elias', lastName: 'Pettersson' } };
  check('§6 a row with no position (an injury\'s entry): "(D)" is the defenceman\'s and not the centre\'s, by the tab\'s own tags', S6.twinTagOk('D', noPos) === true && S6.twinTagOk('C', noPos) === false && S6.twinTagOk('C', { playerId: 9, player: { firstName: 'A', lastName: 'B' } }) === true);
  // the names a comment or a prop's bet is read by: the family name is Pettersson, never "d"
  const rec = { at: 1, pred: { player_props: [{ player: 'Elias Pettersson (D)' }], player_projections: [{ player: 'Elias Pettersson (C)' }] } };
  const ro = tryV(() => S6.chatRoster(rec, []));
  check('§6 the comments\' roster: "elias pettersson", never "elias pettersson d" (1.64.1: "d" and "c" family names)', ro && ro.names && ro.names.includes('elias pettersson') && !ro.names.some(x => / [cd]$/.test(x)) && ro.last.get('pettersson') >= 1 && !ro.last.has('d'), ro && ro.names);
  const who = tryV(() => { S6.cur.key = 'nhl:1'; S6.cur.preds = { pre: rec }; S6.cur.liveBox = []; return S6.whoNames(); });
  check('…a prop bet\'s first names by family: "pettersson" → elias, no family "d" or "c"', who instanceof Map && who.has('pettersson') && who.get('pettersson').has('elias') && !who.has('d') && !who.has('c'), who instanceof Map ? [...who.keys()] : who);
}

done();
