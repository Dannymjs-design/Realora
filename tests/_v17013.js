// tests/_v17013.js — 1.70.13's put-backs for the payload tests: the four wording items the owner approved for 1.70.13 ("Approved—use your
// proposed replacements"), mapped back to 1.70.12's words, so a test that compares a request with an older build compares everything else
// byte for byte. Each works on plain text and on a request's JSON text alike (none of these words holds a quote, a backslash or a newline).
//   item 1 — SCORING MODEL's one-sided-game line: " — this margin holds the league's home edge, HOM +1.5, which the Before tip points leave
//            out" (the NBA, the WNBA, women's college) — taken out;
//   item 2 — HOME & ROAD SCORING's heading with no SCORING MODEL for the game — put back to 1.70.12's clause (by the league: HR_OLD(sport));
//   item 3 — SCORING MODEL's first line's last sentence ". These team totals already hold / do not hold the league's home edge." — taken out;
//   item 4 — GRADE_SYSTEM's overtime sentences (every sport's review) — put back.
'use strict';
const G_NEW = "In basketball and football a 2nd-half or rest-of-the-game market counts it too. Only a market that says regulation, 60 minutes, 3-way or 1X2 — a 4th-quarter market in basketball and football (a player's too), and in hockey and baseball a market on one period or on some innings — is graded without it.";
const G_OLD = 'In basketball and football a 2nd-half, 4th-quarter or rest-of-the-game market counts it too. Only a market that says regulation, 60 minutes, 3-way or 1X2 — and in hockey and baseball a market on one period or on some innings — is graded without it.';
const HR2_NEW = "there is no SCORING MODEL for this game, so the league's home edge is still to be counted: beyond it, a side's own home / road gap, over 8+ games each way, is worth a nudge toward tonight's side of it";
const HR_PTS = "the SCORING MODEL's totals already hold the league's home edge: a side's own home / road gap well beyond it, over 8+ games each way, is worth a nudge toward tonight's side of it";
const HR_NOPTS = "the SCORING MODEL's team totals do not hold the league's home edge in this league, so that edge is still to be counted: beyond it, a side's own home / road gap, over 8+ games each way, is worth a nudge toward tonight's side of it";
const HR_OLD = sport => (sport === 'ncaam' ? HR_PTS : HR_NOPTS); // (1.70.12's clause by the league: HOOPS_PRE[sport].pts — men's college)
// item 1: the number is the league's home edge as the code holds it — under a test's number mask, "#"
const I1_RE = / — this margin holds the league's home edge, [^,()]+? (?:[+−-]?\d+(?:\.\d+)?|#), which the Before tip points leave out/g;
const I3_RE = /\. These team totals (?:already hold|do not hold) the league's home edge\./g;
const I3_PTS = ". These team totals already hold the league's home edge.", I3_NOPTS = ". These team totals do not hold the league's home edge.";
/** The system prompt's put-back (item 4). */
const V17013S = t => String(t).split(G_NEW).join(G_OLD);
/** The user content's put-back (items 1–3); sport: the request's league, for item 2's clause (null: 1.70.12's NBA / WNBA / women's college
 *  clause — say the league wherever a men's college request can lack its model). */
const V17013U = (t, sport = null) => String(t).replace(I1_RE, '').replace(I3_RE, '').split(HR2_NEW).join(HR_OLD(sport));
/** Both, for a whole request's JSON text. */
const V17013 = (t, sport = null) => V17013U(V17013S(t), sport);
/** How many times each item stands in a text: { i1, i2, i3pts, i3no, i4 }. */
const items13 = t => { const s = String(t); return { i1: (s.match(I1_RE) || []).length, i2: s.split(HR2_NEW).length - 1, i3pts: s.split(I3_PTS).length - 1, i3no: s.split(I3_NOPTS).length - 1, i4: s.split(G_NEW).length - 1 }; };
module.exports = { V17013, V17013S, V17013U, items13, G_NEW, G_OLD, HR2_NEW, HR_PTS, HR_NOPTS, I1_RE, I3_PTS, I3_NOPTS };
