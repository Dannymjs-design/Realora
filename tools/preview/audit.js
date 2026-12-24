#!/usr/bin/env node
// tools/preview/audit.js — a measuring audit of the panel preview: what a design pass has to fix, in numbers.
//
// It measures; it changes nothing. For each view and device it lists, with each item's selector path (from the panel's .wrap), its text
// (the first 60 characters) and its numbers:
//   overflow      the panel's scroll containers whose content is wider than their box (scrollWidth > clientWidth), anything whose box runs
//                 past the panel's right edge, and anything an ancestor's overflow: hidden clips horizontally — a row meant to scroll
//                 sideways (the tabs, the find chips) is listed apart ("scrolls by design"), with whether it has its edge fade;
//   clipped       text cut short: an ellipsis or nowrap box whose content is wider than it;
//   cramped       a pill, chip, badge or button whose text comes within 4 px of its edge, or whose box is under 18 px tall; a line that
//                 wraps one word or one number onto a row of its own; a number on one line and its unit on the next;
//   small type    a computed font-size under 11 px (on the phone also a number under 12 px);
//   small taps    a data-act, button, link, tab, select or checkbox whose tap area (its box, or its ::before / ::after when larger) is
//                 under 44 × 44 px — and two of them closer than 8 px;
//   contrast      text under 4.5:1 against its own ground (3:1 at 18 px+, or bold at 14 px+) — the ground is the first opaque
//                 background behind it, the translucent ones above it composited on it, the text's own alpha and its ancestors'
//                 opacity applied to the text; a ground under a background image is marked `img` (measured against its colours only);
//   primary       where the figures the owner named sit — the live total, the margin, the winner's and the over / under chances, the free
//                 look's line, the game's state (score, clock, paused, final), a games list's progress, rows and legs — their y (on
//                 screen, and as if no list were scrolled), font size and weight, and whether each is below the first screen on the
//                 phone or smaller than the text around it;
//   dom           the panel's element count and depth, its 10 heaviest subtrees, its repeated items (list rows, cards: elements per
//                 item), and the inline style attributes.
//
// Two ways to run it:
//   node tools/preview/build.js --audit [--only=…]   measures each view on the LIVE page as the harness draws it, right after its capture,
//                                                    and writes audit.json + audit.md beside the previews (the build's own pages);
//   node tools/preview/audit.js [--dir=preview] [--only=view,…]
//                                                    measures the STANDALONE pages already built there (each <view>.html at 1440×900,
//                                                    <view>@phone.html at 390×844 with touch) and writes audit-pages.json + audit-pages.md.
//                                                    Deterministic: the same pages give the same files. A list scrolled in the live page
//                                                    shows from its top in its standalone page (build.js's own note).
// Offline: the pages it opens make no request (each is stopped and counted).
'use strict';
const fs = require('fs'), path = require('path');

/* ---------- the views' areas (the design brief's four) ---------- */
const AREAS = ['main panel', 'tiles', 'live projections', 'games list'];
function areaOf(name) {
  if (/^list-/.test(name)) return 'games list';
  if (/-projections$/.test(name)) return 'live projections';
  if (/-(pre-team|live-tiles|live-drop|live-mybets)$/.test(name)) return 'tiles';
  return 'main panel';
}

/* ---------- the measure, run inside the page (self-contained: it is serialized into the page) ---------- */
/* eslint-disable no-loop-func */
function measure(o) {
  const R = x => Math.round(x * 10) / 10;
  const host = document.getElementById(o.hostId || 'real-predictor');
  if (!host) return { missing: true };
  const root = host.shadowRoot || host, wrap = root.querySelector('.wrap');
  if (!wrap) return { missing: true };
  const W = innerWidth, VH = innerHeight, phone = W < 500;
  const wr = wrap.getBoundingClientRect();
  const all = [wrap, ...wrap.querySelectorAll('*')];
  const CS = new Map(), cs = e => { let c = CS.get(e); if (!c) { c = getComputedStyle(e); CS.set(e, c); } return c; };
  const shown = e => { const r = e.getClientRects(); if (!r.length) return false; const c = cs(e); return c.visibility !== 'hidden' && c.display !== 'none'; };
  const vis = all.filter(shown), visSet = new Set(vis);
  const txt = e => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const pathOf = el => {
    const parts = []; let e = el;
    while (e && e !== wrap && parts.length < 6) {
      let s = e.tagName.toLowerCase(); const cl = [...e.classList].slice(0, 2); if (cl.length) s += '.' + cl.join('.');
      for (const a of ['data-act', 'data-tab', 'data-k']) { const v = e.getAttribute(a); if (v != null) { s += `[${a}="${String(v).slice(0, 24)}"]`; break; } }
      const p = e.parentElement;
      if (p) { const same = [...p.children].filter(c => c.tagName === e.tagName && c.className === e.className); if (same.length > 1) s += `:nth(${same.indexOf(e) + 1})`; }
      parts.unshift(s); e = e.parentElement;
    }
    return (e === wrap ? '.wrap > ' : '… > ') + parts.join(' > ');
  };
  const scrollers = vis.filter(e => e !== wrap && /(auto|scroll)/.test(cs(e).overflowY) && e.scrollHeight > e.clientHeight + 1);
  const stuck = (e, s) => { for (let p = e; p && p !== s; p = p.parentElement) if (cs(p).position === 'sticky') return true; return false; }; // (a sticky row stays where it is drawn)
  const scrollOff = e => { let y = 0; for (const s of scrollers) if (s !== e && s.contains(e) && !stuck(e, s)) y += s.scrollTop; return y; };
  const unscrolledY = e => e.getBoundingClientRect().top + scrollOff(e);
  const at = e => { const r = e.getBoundingClientRect(); return { x: R(r.left), y: R(r.top), w: R(r.width), h: R(r.height), y0: R(unscrolledY(e)) }; };
  const item = (e, extra) => ({ sel: pathOf(e), text: txt(e), ...at(e), ...extra });
  const fsOf = e => { const f = parseFloat(cs(e).fontSize) || 0; if (e instanceof SVGElement && e.getScreenCTM) { const m = e.getScreenCTM(); if (m) return f * Math.hypot(m.a, m.b); } return f; };
  const ownText = e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  const outermost = list => { const S = new Set(list); return list.filter(e => { for (let p = e.parentElement; p && p !== wrap; p = p.parentElement) if (S.has(p)) return false; return true; }); };

  /* colours (computed colours in any CSS form, through a canvas when not rgb / color(srgb)) */
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true }); const CC = new Map();
  const rgba = c => {
    if (CC.has(c)) return CC.get(c); let v = null, m;
    if ((m = /^rgba?\(([^)]+)\)$/.exec(c))) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat); v = [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
    else if ((m = /^color\(srgb ([^)]+)\)$/.exec(c))) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(parseFloat); v = [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1]; }
    else if (c === 'transparent') v = [0, 0, 0, 0];
    else { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; v = [d[0], d[1], d[2], d[3] / 255]; }
    CC.set(c, v); return v;
  };
  const over = (top, under) => { const a = top[3]; return [top[0] * a + under[0] * (1 - a), top[1] * a + under[1] * (1 - a), top[2] * a + under[2] * (1 - a), 1]; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = c => '#' + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const upOf = e => e.parentElement || (e.getRootNode && e.getRootNode().host) || null;
  const groundOf = el => {
    const layers = []; let e = el, img = false, by = null, op = 1;
    while (e) {
      const c = cs(e); op *= parseFloat(c.opacity) || (c.opacity === '0' ? 0 : 1);
      let b = rgba(c.backgroundColor);
      if (c.backgroundImage && c.backgroundImage !== 'none') { img = true; const stops = (c.backgroundImage.match(/rgba?\([^)]*\)|color\(srgb[^)]*\)|#[0-9a-f]{3,8}\b/gi) || []).map(rgba).filter(x => x[3] > 0);
        if (stops.length && b[3] === 0) { const n = stops.length; b = [stops.reduce((t, x) => t + x[0], 0) / n, stops.reduce((t, x) => t + x[1], 0) / n, stops.reduce((t, x) => t + x[2], 0) / n, stops.reduce((t, x) => t + x[3], 0) / n]; } } // (a gradient's ground: the average of its colour stops)
      if (b[3] > 0) { layers.push(b); if (!by) by = e; if (b[3] >= 0.999) { by = e; break; } }
      e = upOf(e);
    }
    let g = layers.length && layers[layers.length - 1][3] >= 0.999 ? layers.pop() : [255, 255, 255, 1];
    for (let i = layers.length - 1; i >= 0; i--) g = over(layers[i], g);
    return { g, img, by, op };
  };

  const out = { vw: W, vh: VH, phone, panel: { x: R(wr.left), y: R(wr.top), w: R(wr.width), h: R(wr.height), cls: wrap.className }, items: {}, counts: {} };

  /* 1. overflow */
  const designed = e => e.matches('.tabs, .fc, .sw') && /(auto|scroll)/.test(cs(e).overflowX);
  const hasFade = e => { if ((cs(e).maskImage || cs(e).webkitMaskImage || 'none') !== 'none') return true; for (const p of ['::before', '::after']) { const s = getComputedStyle(e, p); if (s.content && s.content !== 'none' && /gradient/.test(s.backgroundImage)) return true; } return false; };
  const scrollX = vis.filter(e => /(auto|scroll)/.test(cs(e).overflowX) && e.scrollWidth > e.clientWidth + 1);
  out.items.designedScroll = scrollX.filter(designed).map(e => item(e, { px: e.scrollWidth - e.clientWidth, fade: hasFade(e) }));
  const inDesigned = e => { for (let p = e.parentElement; p && p !== wrap; p = p.parentElement) if (designed(p) && visSet.has(p)) return true; return false; };
  const ov = scrollX.filter(e => !designed(e)).map(e => item(e, { kind: 'scrolls sideways', px: e.scrollWidth - e.clientWidth }));
  const past = outermost(vis.filter(e => e !== wrap && !inDesigned(e) && (() => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > Math.min(wr.right, W) + 0.5 || r.left < Math.max(wr.left, 0) - 0.5); })()));
  for (const e of past) { const r = e.getBoundingClientRect(); ov.push(item(e, { kind: 'past the panel edge', px: R(Math.max(r.right - Math.min(wr.right, W), Math.max(wr.left, 0) - r.left)) })); }
  const clipAnc = e => { for (let p = e.parentElement; p && p !== wrap; p = p.parentElement) { const ox = cs(p).overflowX; if (ox === 'hidden' || ox === 'clip') return p; if (ox === 'auto' || ox === 'scroll') return null; } return null; };
  const clippedBy = outermost(vis.filter(e => e !== wrap && !inDesigned(e) && (ownText(e) || e.children.length === 0) && (() => {
    const a = clipAnc(e); if (!a) return false; const r = e.getBoundingClientRect(), q = a.getBoundingClientRect(), ac = cs(a);
    const L = q.left + (parseFloat(ac.borderLeftWidth) || 0), Rt = q.right - (parseFloat(ac.borderRightWidth) || 0);
    return r.width > 0 && (r.right > Rt + 0.5 || r.left < L - 0.5);
  })()));
  for (const e of clippedBy) { const a = clipAnc(e), r = e.getBoundingClientRect(), q = a.getBoundingClientRect(); ov.push(item(e, { kind: 'clipped by an ancestor', px: R(Math.max(r.right - q.right, q.left - r.left)), by: pathOf(a) })); }
  out.items.overflow = ov.sort((a, b) => b.px - a.px || a.y0 - b.y0);

  /* 2. clipped and cramped text */
  out.items.clipped = vis.filter(e => { const c = cs(e); return !(e instanceof SVGElement) && !/^inline$/.test(c.display) && (c.textOverflow === 'ellipsis' || /^(nowrap|pre)$/.test(c.whiteSpace)) && e.scrollWidth > e.clientWidth + 1 && txt(e) && !designed(e) && !(/(auto|scroll)/.test(c.overflowX)); })
    .filter(e => { const p = e.parentElement; return !(p && cs(p).textOverflow === 'ellipsis' && p.scrollWidth > p.clientWidth + 1); })
    .map(e => item(e, { px: e.scrollWidth - e.clientWidth, ellipsis: cs(e).textOverflow === 'ellipsis' })).sort((a, b) => b.px - a.px || a.y0 - b.y0);
  const TAP = '[data-act], button, a[href], input[type="checkbox"], input[type="radio"], select, [data-tab], [data-d2]';
  const textClip = e => /text/.test(cs(e).backgroundClip || '') || /text/.test(cs(e).webkitBackgroundClip || ''); // (gradient text: its colour is its background)
  const isPill = e => {
    if (e instanceof SVGElement || textClip(e)) return false;
    if (e.querySelector(TAP)) return false; // (a group of buttons — a segmented switch — is no pill: its buttons are measured)
    const c = cs(e), t = txt(e); if (!t || t.length > 40) return false;
    const r = e.getBoundingClientRect(); if (r.height > 44 || r.width > wr.width * 0.6) return false; // (a full-width row is no pill)
    const bg = rgba(c.backgroundColor)[3] > 0 || (c.backgroundImage || 'none') !== 'none', bd = (parseFloat(c.borderTopWidth) || 0) > 0 || (parseFloat(c.borderLeftWidth) || 0) > 0;
    return bg || bd; // (a box drawn round its text — a pill, a chip, a badge, a button that looks like one; a text link is none)
  };
  const cramped = [];
  for (const e of vis) {
    if (e === wrap || !isPill(e)) continue;
    const r = e.getBoundingClientRect(); if (r.width < 1) continue;
    const rg = document.createRange(); rg.selectNodeContents(e); const tr = rg.getBoundingClientRect(); if (tr.width < 1) continue;
    const c = cs(e), bl = parseFloat(c.borderLeftWidth) || 0, br = parseFloat(c.borderRightWidth) || 0;
    const gl = R(tr.left - r.left - bl), gr = R(r.right - br - tr.right), why = [];
    if (Math.min(gl, gr) < 4) why.push(`text ${R(Math.min(gl, gr))} px from its edge`);
    if (r.height < 18) why.push(`${R(r.height)} px tall`);
    if (why.length) cramped.push(item(e, { why: why.join(', '), gap: Math.min(gl, gr), kind: 'pill' }));
  }
  // lines: one word or number alone on a row; a number and its unit on two rows
  const UNIT = /^(%|pts?|points?|min|mins|minutes?|goals?|reb|ast|yds|yards|s|sec|games?|legs?|reads?|ms|px|h|hrs?|m|°|'|runs?|sets?|shots?|threes?)[.,;:)·]*$/i;
  const blockOf = n => { for (let e = n.parentElement; e; e = e.parentElement) { const d = cs(e).display; if (!/^inline/.test(d) || d === 'inline-block') return e; } return null; };
  const words = new Map();
  const tw = document.createTreeWalker(wrap, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    if (!n.textContent.trim() || !n.parentElement || !visSet.has(n.parentElement)) continue;
    const b = blockOf(n); if (!b || !visSet.has(b)) continue; const d = cs(b).display; if (/flex|grid/.test(d) && b !== n.parentElement) continue; if (/^(nowrap|pre)$/.test(cs(b).whiteSpace)) continue;
    const re = /\S+/g; let m; const L = words.get(b) || []; const rg = document.createRange();
    while ((m = re.exec(n.textContent))) { rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const rs = rg.getClientRects(); if (!rs.length) continue; const q = rs[0]; L.push({ t: m[0], top: q.top, bot: q.bottom, left: q.left, multi: rs.length > 1 }); }
    words.set(b, L);
  }
  for (const [b, L] of words) {
    if (L.length < 2) continue;
    const lines = []; for (const w of L) { const ln = lines.find(x => w.top < x.bot - 2 && w.bot > x.top + 2); if (ln) { ln.w.push(w); ln.top = Math.min(ln.top, w.top); ln.bot = Math.max(ln.bot, w.bot); } else lines.push({ top: w.top, bot: w.bot, w: [w] }); }
    if (lines.length < 2) continue;
    lines.sort((a, c) => a.top - c.top);
    lines.forEach((ln, i) => { if (ln.w.length === 1 && i === lines.length - 1) { const t = ln.w[0].t; cramped.push(item(b, { kind: /\d/.test(t) ? 'number alone on its row' : 'word alone on its row', why: `"${t.slice(0, 20)}" alone on line ${i + 1} of ${lines.length}`, word: t.slice(0, 20) })); } });
    const lineOf = w => lines.findIndex(ln => ln.w.includes(w));
    for (let i = 0; i + 1 < L.length; i++) if (/\d$/.test(L[i].t) && UNIT.test(L[i + 1].t) && lineOf(L[i]) !== lineOf(L[i + 1])) cramped.push(item(b, { kind: 'number split from its unit', why: `"${L[i].t} | ${L[i + 1].t}"` }));
  }
  out.items.cramped = cramped.sort((a, b) => (a.gap ?? 99) - (b.gap ?? 99) || a.y0 - b.y0);

  /* 3. small type */
  const texty = vis.filter(e => ownText(e) && fsOf(e) >= 1); // (a font-size of 0 is a separator hidden on purpose — not text one reads)
  out.items.smallType = texty.filter(e => fsOf(e) < 11).map(e => item(e, { fs: R(fsOf(e)), ...(e instanceof SVGElement ? { svg: true } : {}) })).sort((a, b) => a.fs - b.fs || a.y0 - b.y0);
  out.items.smallNum = phone ? texty.filter(e => { const f = fsOf(e); return f < 12 && /\d/.test([...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('')); }).map(e => item(e, { fs: R(fsOf(e)), ...(e instanceof SVGElement ? { svg: true } : {}) })).sort((a, b) => a.fs - b.fs || a.y0 - b.y0) : [];

  /* 4. taps */
  const taps = vis.filter(e => e.matches(TAP) && !e.disabled);
  const tapBox = e => {
    const r = e.getBoundingClientRect(); let L = r.left, T = r.top, Rr = r.right, B = r.bottom;
    for (const p of ['::before', '::after']) {
      const s = getComputedStyle(e, p); if (!s.content || s.content === 'none' || s.position !== 'absolute' || cs(e).position === 'static') continue;
      const v = k => (s[k] === 'auto' ? null : parseFloat(s[k])), l = v('left'), t = v('top'), rr = v('right'), bb = v('bottom'), w = v('width'), h = v('height');
      const pl = l != null ? r.left + l : rr != null && w != null ? r.right - rr - w : null, pr = rr != null ? r.right - rr : pl != null && w != null ? pl + w : null;
      const pt = t != null ? r.top + t : bb != null && h != null ? r.bottom - bb - h : null, pb = bb != null ? r.bottom - bb : pt != null && h != null ? pt + h : null;
      if ([pl, pr, pt, pb].every(x => x != null)) { L = Math.min(L, pl); Rr = Math.max(Rr, pr); T = Math.min(T, pt); B = Math.max(B, pb); }
    }
    return { L, T, R: Rr, B, w: Rr - L, h: B - T };
  };
  const boxes = taps.map(e => { const r = e.getBoundingClientRect(), dy = scrollOff(e); return { e, b: tapBox(e), r: { left: r.left, right: r.right, top: r.top + dy, bottom: r.bottom + dy } }; }); // (gaps measured as if no list were scrolled: a row scrolled under the head is no neighbour of it)
  out.items.smallTaps = boxes.filter(x => x.b.w < 44 || x.b.h < 44).map(x => item(x.e, { tw: R(x.b.w), th: R(x.b.h), area: R(x.b.w * x.b.h) })).sort((a, b) => a.area - b.area || a.y0 - b.y0);
  const close = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const dx = Math.max(0, b.r.left - a.r.right, a.r.left - b.r.right), dy = Math.max(0, b.r.top - a.r.bottom, a.r.top - b.r.bottom), gap = Math.hypot(dx, dy);
    if (gap < 8) close.push({ sel: pathOf(a.e), text: txt(a.e), with: pathOf(b.e), withText: txt(b.e), gap: R(gap), ...at(a.e) });
  }
  out.items.closeTaps = close.sort((a, b) => a.gap - b.gap || a.y0 - b.y0);
  out.counts.taps = taps.length;

  /* 5. contrast */
  const con = [], gradText = [];
  const own = e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join(' ');
  for (const e of texty) {
    if (!/[\p{L}\p{N}]/u.test(own(e)) && /\p{Extended_Pictographic}/u.test(own(e))) continue; // (an emoji is drawn in its own colours)
    if (textClip(e)) { gradText.push(item(e, {})); continue; } // (gradient text: listed apart, not measured)
    const c = cs(e), f = fsOf(e), wgt = parseInt(c.fontWeight, 10) || 400, big = f >= 18 || (wgt >= 700 && f >= 14), need = big ? 3 : 4.5;
    const G = groundOf(e), fg0 = rgba(c.color), fg = over([fg0[0], fg0[1], fg0[2], fg0[3] * G.op], G.g), q = ratio(fg, G.g);
    if (q < need) con.push(item(e, { ratio: R(q * 100) / 100, need, fg: hex(fg), bg: hex(G.g), fs: R(f), weight: wgt, ground: G.by ? pathOf(G.by) : 'the page', ...(G.img ? { img: true } : {}), ...(G.op < 1 ? { opacity: R(G.op * 100) / 100 } : {}) }));
  }
  out.items.contrast = con.sort((a, b) => a.ratio - b.ratio || a.y0 - b.y0);
  out.items.gradientText = gradText;

  /* 6. the primary numbers */
  const tiles = [...wrap.querySelectorAll('.tile')].filter(shown);
  const tileK = k => tiles.find(t => (t.querySelector('.k')?.textContent || '').trim().toLowerCase().startsWith(k));
  const chanceIn = e => e && [...e.querySelectorAll('[class^="g-"], [class*=" g-"]')].find(x => shown(x) && /\d+%|<1%/.test(x.textContent || '') && !x.classList.contains('bar'));
  const P = [], FL_RE = /Free look|Model from here|Before tip|Before puck drop|Before kick-off|model before the start|model:/;
  const add = (what, e) => { if (!e || !shown(e)) return; const c = cs(e), f = parseFloat(c.fontSize), box = e.closest('.tile, .lkbd, .row, .live, .tbl, .best, .head, .msg, .why, .working') || e.parentElement;
    const around = [...(box ? box.querySelectorAll('*') : [])].filter(x => x !== e && !e.contains(x) && !x.contains(e) && shown(x) && ownText(x)).map(x => parseFloat(cs(x).fontSize)).sort((a, b) => a - b);
    const med = around.length ? around[Math.floor(around.length / 2)] : null, max = around.length ? around[around.length - 1] : null, it = item(e, { what, fs: R(f), weight: parseInt(c.fontWeight, 10) || 400, aroundMedian: med, aroundMax: max });
    it.below = it.y0 + 0 >= VH; it.smaller = med != null && f < med; P.push(it); };
  const win = tileK('winner'), spr = tileK('spread'), tot = tileK('total'), mt = tileK('match');
  const cell = k => [...wrap.querySelectorAll(`.lkbd > [data-k="${k}"] .lkbv > b`)].find(shown), cw = cell('win'), cs0 = cell('spr'), ct = cell('tot'); // (1.82.0, the look: in play the three figures stand in the row of cells, and only one tile is open under it)
  if (cw) add('winner chance', cw); else if (win) add('winner chance', chanceIn(win.querySelector('.v')) || win.querySelector('.v'));
  if (cs0) add('margin', cs0); else if (spr) add('margin', spr.querySelector('.sldv') || spr.querySelector('.lp') || spr.querySelector('.v')); // (1.70.12 (s): the big figure is the Settled one, b.sldv; the raw .lp beside it is the small one)
  if (ct || tot) add('live total', ct || tot.querySelector('.sldv') || tot.querySelector('.lp') || tot.querySelector('.gtot b') || tot.querySelector('.v')); if (tot) { add('over / under chance', chanceIn(tot.querySelector('.lr')) || chanceIn(tot.querySelector('.v'))); }
  if (mt) add('match chance', chanceIn(mt) || mt.querySelector('.v'));
  const live = [...wrap.querySelectorAll('.live')].find(shown);
  if (live) { add('state: score', live.querySelector('.sc')); add('state: clock', live.querySelector('.gclk') || live.querySelector('.per')); }
  add('state: head score', wrap.querySelector('.head .hsc'));
  const ownIs = re => vis.filter(e => ownText(e) && re.test(own(e)));
  for (const e of ownIs(/\bFINAL\b|\bFinal\b|\bpaused\b|\bPaused\b/).filter(e => e.closest('.head, .live, .working, .gamerow') && !e.closest('table')).slice(0, 2)) add('state: final / paused', e);
  for (const e of [...wrap.querySelectorAll('[data-fl]')].filter(e => shown(e) && FL_RE.test(txt(e))).slice(0, 1)) add('free look', e); // ([data-fl] is also other rows' mark: the free look's own words only)
  if (!P.some(x => x.what === 'free look')) for (const e of ownIs(/Model from here|Before tip|Before puck drop|Before kick-off|model before the start/).slice(0, 1)) add('free look', e);
  for (const e of ownIs(/^\s*model( before the start)?:/).slice(0, 1)) add('free look: a picked or listed game', e);
  const tbl = [...wrap.querySelectorAll('.tbl table')].find(shown);
  if (tbl) { const th = [...tbl.querySelectorAll('thead th')], ci = Math.max(th.findIndex(x => /^(Now|Final)$/.test(x.textContent.trim())), -1); if (ci >= 0) { const td = tbl.querySelector(`tbody tr td:nth-child(${ci + 1})`); add(`projections: ${th[ci].textContent.trim()} column`, td && (td.querySelector('b') || td)); } }
  for (const e of ownIs(/^Reading \d+ (of|at once)|\d+ of \d+ read\b/).slice(0, 1)) add('list: progress', e);
  const chip = [...wrap.querySelectorAll('.nvrow [data-nv="lists"] small')].find(e => shown(e) && e.textContent); add('list: its count beside Lists', chip);
  const lrow = [...wrap.querySelectorAll('.row')].find(r => shown(r) && r.querySelector('[data-act="multiGo"]'));
  if (lrow) { add('list: first row', lrow.querySelector('.mxsc') || lrow.querySelector('.pick > span:nth-child(2)')); }
  const conf = [...wrap.querySelectorAll('.best .conf, .row .conf')].find(shown); add('list / picks: first chance', conf);
  for (const e of ownIs(/on track for/).filter(e => { const r = e.closest('.row'); return !!r && !!r.querySelector('[data-act="multiGo"]'); }).slice(0, 1)) add('list: on track for', e);
  out.primary = P;

  /* 7. DOM weight */
  const desc = new Map(); const count = e => { let n = 0; for (const c of e.children) n += 1 + count(c); desc.set(e, n); return n; };
  const total = count(wrap) + 1; let depth = 0; const dep = (e, d) => { depth = Math.max(depth, d); for (const c of e.children) dep(c, d + 1); }; dep(wrap, 1);
  const heavy = []; const cand = all.filter(e => e !== wrap && desc.get(e) <= total * 0.5 && desc.get(e) > 0).sort((a, b) => desc.get(b) - desc.get(a));
  for (const e of cand) { if (heavy.length >= 10) break; if (heavy.some(h => h.contains(e) || e.contains(h))) continue; heavy.push(e); }
  const rep = new Map();
  for (const e of all) { const p = e.parentElement; if (!p || !e.className || typeof e.className !== 'string') continue; const k = `${e.tagName.toLowerCase()}.${[...e.classList].slice(0, 2).join('.')}`; const sibs = [...p.children].filter(c => c.className === e.className && c.tagName === e.tagName); if (sibs.length < 3) continue; const r = rep.get(k) || { n: 0, sizes: [] }; r.n++; r.sizes.push(desc.get(e) + 1); rep.set(k, r); }
  const repeated = [...rep.entries()].map(([k, r]) => { const s = r.sizes.sort((a, b) => a - b); return { item: k, n: r.n, elements: s.reduce((a, b) => a + b, 0), median: s[Math.floor(s.length / 2)], max: s[s.length - 1] }; }).sort((a, b) => b.elements - a.elements || a.item.localeCompare(b.item)).slice(0, 12);
  out.dom = { elements: total, depth, inlineStyles: all.filter(e => e.hasAttribute('style')).length, heaviest: heavy.map(e => ({ sel: pathOf(e), elements: desc.get(e) + 1, text: txt(e) })), repeated };

  out.counts = { ...out.counts, overflow: out.items.overflow.length, designedScroll: out.items.designedScroll.length, clipped: out.items.clipped.length, cramped: out.items.cramped.length,
    smallType: out.items.smallType.length, smallNum: out.items.smallNum.length, smallTaps: out.items.smallTaps.length, closeTaps: out.items.closeTaps.length, contrast: out.items.contrast.length,
    primaryBelow: phone ? P.filter(x => x.below).length : 0, primarySmaller: P.filter(x => x.smaller).length, elements: total };
  return out;
}

/* ---------- the report ---------- */
const CATS = [['overflow', 'Horizontal overflow'], ['clipped', 'Clipped text'], ['cramped', 'Cramped pills, lone words, split units'], ['smallType', 'Type under 11 px'], ['smallNum', 'Numbers under 12 px (phone)'], ['smallTaps', 'Taps under 44 × 44 (phone)'], ['closeTaps', 'Taps closer than 8 px (phone)'], ['contrast', 'Contrast under its need']];
const PHONE_ONLY = new Set(['smallNum', 'smallTaps', 'closeTaps']);
const oneLine = (k, x) => {
  const t = x.text ? ` "${x.text.replace(/\|/g, '/')}"` : '';
  if (k === 'overflow') return `${x.px} px — ${x.kind}${x.by ? ` (by ${x.by})` : ''} — \`${x.sel}\`${t}`;
  if (k === 'clipped') return `${x.px} px cut${x.ellipsis ? ' (ellipsis)' : ''} — \`${x.sel}\`${t}`;
  if (k === 'cramped') return `${x.kind}: ${x.why} — \`${x.sel}\`${t}`;
  if (k === 'smallType' || k === 'smallNum') return `${x.fs} px — \`${x.sel}\`${t}`;
  if (k === 'smallTaps') return `${x.tw} × ${x.th} — \`${x.sel}\`${t}`;
  if (k === 'closeTaps') return `${x.gap} px apart — \`${x.sel}\`${t} and \`${x.with}\` "${(x.withText || '').replace(/\|/g, '/')}"`;
  if (k === 'contrast') return `${x.ratio}:1 (needs ${x.need}) — ${x.fg} on ${x.bg}, ${x.fs} px ${x.weight}${x.img ? ', under a background image' : ''}${x.opacity ? `, opacity ${x.opacity}` : ''} — \`${x.sel}\`${t}`;
  return JSON.stringify(x);
};
/** results: [{ view, device, area, m (measure's answer) }] → { json, md } */
function report(results, meta = {}) {
  const rs = results.slice().sort((a, b) => a.view.localeCompare(b.view) || a.device.localeCompare(b.device));
  const json = { tool: 'tools/preview/audit.js', ...meta, devices: { desktop: '1440×900', phone: '390×844 (touch)' }, areas: AREAS, views: rs.map(r => ({ view: r.view, device: r.device, area: r.area, ...r.m })) };
  const L = [];
  L.push(`# Panel preview — the measuring audit`, '', `${meta.what || ''}`.trim(), '');
  L.push('Counts are items (elements, or pairs for close taps). Phone-only checks are counted on the phone. "Primary below" is a primary figure starting below the first 844 px on the phone (as if no list were scrolled); "primary smaller" one set smaller than the median text around it.', '');
  // by area × device
  L.push('## By area and device', '', '| area | device | views | overflow | scrolls by design | clipped | cramped | type < 11 | numbers < 12 | taps < 44 | taps < 8 px apart | contrast | primary below | primary smaller | elements (median) |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  for (const area of AREAS) for (const device of ['desktop', 'phone']) {
    const V = rs.filter(r => r.area === area && r.device === device && r.m && !r.m.missing); if (!V.length) continue;
    const sum = k => V.reduce((n, r) => n + (r.m.counts[k] || 0), 0);
    L.push(`| ${area} | ${device} | ${V.length} | ${sum('overflow')} | ${sum('designedScroll')} | ${sum('clipped')} | ${sum('cramped')} | ${sum('smallType')} | ${device === 'phone' ? sum('smallNum') : '—'} | ${device === 'phone' ? sum('smallTaps') : '—'} | ${device === 'phone' ? sum('closeTaps') : '—'} | ${sum('contrast')} | ${device === 'phone' ? sum('primaryBelow') : '—'} | ${sum('primarySmaller')} | ${med(V.map(r => r.m.counts.elements))} |`);
  }
  // worst five of each category, by area × device
  L.push('', '## The worst five of each, by area and device', '');
  for (const area of AREAS) for (const device of ['desktop', 'phone']) {
    const V = rs.filter(r => r.area === area && r.device === device && r.m && !r.m.missing); if (!V.length) continue;
    L.push(`### ${area} — ${device}`, '');
    for (const [k, name] of CATS) {
      if (PHONE_ONLY.has(k) && device !== 'phone') continue;
      const all = V.flatMap(r => (r.m.items[k] || []).map(x => ({ ...x, view: r.view })));
      if (!all.length) { L.push(`- **${name}**: none`); continue; }
      const sorted = k === 'overflow' || k === 'clipped' ? all.sort((a, b) => b.px - a.px) : k === 'smallType' || k === 'smallNum' ? all.sort((a, b) => a.fs - b.fs) : k === 'smallTaps' ? all.sort((a, b) => a.area - b.area) : k === 'closeTaps' ? all.sort((a, b) => a.gap - b.gap) : k === 'contrast' ? all.sort((a, b) => a.ratio - b.ratio) : all.sort((a, b) => (a.gap ?? 99) - (b.gap ?? 99));
      L.push(`- **${name}** (${all.length}):`);
      for (const x of sorted.slice(0, 5)) L.push(`  - ${x.view}: ${oneLine(k, x)}`);
    }
    L.push('');
  }
  // the primary numbers, view by view
  L.push('## The primary numbers', '', '| view | device | figure | text | y on screen | y unscrolled | size | weight | around (median / max) | below the first screen | smaller than around |', '|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of rs) { if (!r.m || r.m.missing) continue; for (const p of r.m.primary || []) L.push(`| ${r.view} | ${r.device} | ${p.what} | ${(p.text || '').replace(/\|/g, '/')} | ${p.y} | ${p.y0} | ${p.fs} | ${p.weight} | ${p.aroundMedian ?? '—'} / ${p.aroundMax ?? '—'} | ${r.device === 'phone' ? (p.below ? '**yes**' : 'no') : '—'} | ${p.smaller ? '**yes**' : 'no'} |`); }
  // per view
  L.push('', '## View by view', '', '| view | device | area | overflow | by design (fade) | clipped | cramped | type < 11 | numbers < 12 | taps < 44 | close taps | contrast | elements | depth | inline styles |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of rs) { if (!r.m || r.m.missing) { L.push(`| ${r.view} | ${r.device} | ${r.area} | (not measured) |||||||||||`); continue; } const c = r.m.counts, ds = r.m.items.designedScroll || [];
    L.push(`| ${r.view} | ${r.device} | ${r.area} | ${c.overflow} | ${ds.length}${ds.length ? ` (${ds.filter(x => x.fade).length} faded)` : ''} | ${c.clipped} | ${c.cramped} | ${c.smallType} | ${r.device === 'phone' ? c.smallNum : '—'} | ${r.device === 'phone' ? c.smallTaps : '—'} | ${r.device === 'phone' ? c.closeTaps : '—'} | ${c.contrast} | ${r.m.dom.elements} | ${r.m.dom.depth} | ${r.m.dom.inlineStyles} |`); }
  L.push('', '## DOM weight, view by view', '');
  for (const r of rs) { if (!r.m || r.m.missing) continue; L.push(`- **${r.view}** (${r.device}): ${r.m.dom.elements} elements, depth ${r.m.dom.depth}, ${r.m.dom.inlineStyles} inline styles. Heaviest: ${r.m.dom.heaviest.slice(0, 5).map(h => `\`${h.sel}\` ${h.elements}`).join(' · ')}. Repeated: ${r.m.dom.repeated.slice(0, 5).map(x => `\`${x.item}\` ×${x.n} (median ${x.median}, max ${x.max})`).join(' · ')}`); }
  L.push('');
  return { json, md: L.join('\n') };
}

/* ---------- the CLI: the standalone pages already built ---------- */
async function cli() {
  const args = process.argv.slice(2), opt = k => { const a = args.find(x => x === `--${k}` || x.startsWith(`--${k}=`)); return a == null ? null : a.includes('=') ? a.slice(a.indexOf('=') + 1) : true; };
  const dir = path.resolve(opt('dir') || path.join(__dirname, '..', '..', 'preview')), only = opt('only') ? new Set(String(opt('only')).split(',')) : null;
  const H = require('./harness.js');
  const files = fs.readdirSync(dir).filter(f => /\.html$/.test(f) && f !== 'index.html').sort();
  let B; try { B = await H.launch(); } catch (e) { console.error(`audit: ${e.message}`); process.exit(3); }
  const results = [], asked = []; const t0 = Date.now();
  try {
    for (const f of files) {
      const phone = /@phone\.html$/.test(f), view = f.replace(/(@phone)?\.html$/, ''); if (only && !only.has(view)) continue;
      const vp = phone ? { width: 390, height: 844 } : { width: 1440, height: 900 };
      let p, ctx = null;
      if (B.kind === 'playwright') { ctx = await B.browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone }); p = await ctx.newPage(); await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('file:')) return r.continue(); asked.push(u); return r.abort(); }); }
      else { p = await B.browser.newPage(); await p.setViewport({ ...vp, isMobile: phone, hasTouch: phone }); await p.setRequestInterception(true); p.on('request', r => { if (/^(?:file|data):/.test(r.url())) return r.continue(); /* (a data: picture is in the page itself: Puppeteer reports it, Playwright doesn't) */ asked.push(r.url()); return r.abort(); }); }
      await p.goto('file://' + path.join(dir, f)); await p.evaluate(() => document.fonts && document.fonts.ready);
      const m = await p.evaluate(measure, {});
      results.push({ view, device: phone ? 'phone' : 'desktop', area: areaOf(view), m });
      console.log(`   ${view} (${phone ? 'phone' : 'desktop'}): ${m.missing ? 'no panel' : CATS.map(([k]) => `${k} ${m.counts[k]}`).join(' · ')}`);
      if (ctx) await ctx.close(); else await p.close();
    }
  } finally { await B.browser.close().catch(() => {}); }
  let ver = ''; try { ver = JSON.parse(fs.readFileSync(path.join(dir, 'preview.json'), 'utf8')).version || ''; } catch { /* none */ }
  const { json, md } = report(results, { mode: 'standalone pages', what: `Measured on the standalone pages in ${path.basename(dir)}/ (each list from its top)${ver ? `, built from version ${ver}` : ''}.`, version: ver });
  fs.writeFileSync(path.join(dir, 'audit-pages.json'), JSON.stringify(json, null, 1) + '\n');
  fs.writeFileSync(path.join(dir, 'audit-pages.md'), md);
  console.log(`audit: ${results.length} pages in ${Math.round((Date.now() - t0) / 1000)} s → ${path.join(dir, 'audit-pages.md')}${asked.length ? ` — the pages asked for ${asked.length} request(s), stopped: ${asked.slice(0, 3).join(', ')}` : ''}`);
  if (asked.length) process.exitCode = 1;
}

module.exports = { measure, report, areaOf, AREAS, CATS };
if (require.main === module) cli();
