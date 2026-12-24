/* A small page for the tests of what the panel does to its own drawn markup (1.82.0's lookDraw / lkHead / lkBar): elements, text nodes, an HTML reader for what the panel's
 * templates write, and the selectors they use — tag, .class, [attr], [attr=v], [attr^=v], :not(…), :is(…), :scope, descendant, ">", "+" and "~" —; anything else throws, so a selector this page
 * can't answer is never taken for "nothing found". No layout: every width is 0. Used by: const { document, el } = require('./_dom'). */
const VOID = new Set(['br', 'hr', 'img', 'input', 'wbr', 'circle', 'rect', 'path', 'line']), ENT = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0', '#39': "'", apos: "'" };
const un = s => String(s).replace(/&(#x?[\da-f]+|\w+);/gi, (m, k) => (k in ENT ? ENT[k] : /^#x/i.test(k) ? String.fromCodePoint(parseInt(k.slice(2), 16)) : k[0] === '#' ? String.fromCodePoint(+k.slice(1)) : m));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
class Node_ {
  constructor() { this.parentNode = null; }
  get parentElement() { return this.parentNode; }
  get sibs() { return this.parentNode ? this.parentNode.childNodes : [this]; }
  get nextSibling() { return this.sibs[this.sibs.indexOf(this) + 1] || null; }
  get previousSibling() { return this.sibs[this.sibs.indexOf(this) - 1] || null; }
  get nextElementSibling() { let x = this.nextSibling; while (x && x.nodeType !== 1) x = x.nextSibling; return x; }
  get previousElementSibling() { let x = this.previousSibling; while (x && x.nodeType !== 1) x = x.previousSibling; return x; }
  remove() { if (this.parentNode) { this.parentNode.childNodes.splice(this.sibs.indexOf(this), 1); this.parentNode = null; } }
  put(i, ks) { let at = this.childNodes[i] || null; for (const k0 of ks) { const k = k0 && k0.nodeType ? k0 : new Text_(String(k0)); if (k === at) { at = at.nextSibling; continue; } if (k.nodeType === 1 && k.contains(this)) throw new Error('an element put into itself'); k.remove(); const j = at ? this.childNodes.indexOf(at) : this.childNodes.length; this.childNodes.splice(j, 0, k); k.parentNode = this; } }
  before(...ks) { this.parentNode.put(this.sibs.indexOf(this), ks); }
  after(...ks) { const p = this.parentNode, i = this.sibs.indexOf(this) + 1; p.put(i, ks); }
  replaceWith(...ks) { this.before(...ks); this.remove(); }
  compareDocumentPosition(o) { const all = n => { while (n.parentNode) n = n.parentNode; const L = [], go = x => { L.push(x); (x.childNodes || []).forEach(go); }; go(n); return L; }, L = all(this); return L.indexOf(o) > L.indexOf(this) ? 4 : 2; }
}
class Text_ extends Node_ {
  constructor(d) { super(); this.nodeType = 3; this.data = d; }
  get textContent() { return this.data; } set textContent(v) { this.data = String(v); }
  splitText(i) { if (i < 0 || i > this.data.length) throw new Error('splitText out of range'); const t = new Text_(this.data.slice(i)); this.data = this.data.slice(0, i); if (this.parentNode) this.after(t); return t; }
  cloneNode() { return new Text_(this.data); }
  get outerHTML() { return esc(this.data); }
}
const cut = (s, sep) => { const out = []; let d = 0, q = false, w = ''; for (const c of s) { if (c === '"') q = !q; if (!q && (c === '(' || c === '[')) d++; if (!q && (c === ')' || c === ']')) d--; if (!d && !q && c === sep) { out.push(w); w = ''; } else w += c; } out.push(w); return out.map(x => x.trim()).filter(Boolean); };
const simple = (e, s, scope) => {
  let r = s; const m0 = /^[a-z][\w-]*/i.exec(r); if (m0) { if (e.localName !== m0[0].toLowerCase()) return false; r = r.slice(m0[0].length); } else if (r[0] === '*') r = r.slice(1);
  while (r) {
    let m;
    if ((m = /^\.([\w-]+)/.exec(r))) { if (!e.classList.contains(m[1])) return false; }
    else if ((m = /^\[([\w-]+)(?:([\^*$]?=)"?([^"\]]*)"?)?\]/.exec(r))) { const v = e.getAttribute(m[1]); if (v == null) return false; if (m[2] === '=' && v !== m[3]) return false; if (m[2] === '^=' && !v.startsWith(m[3])) return false; if (m[2] === '*=' && !v.includes(m[3])) return false; if (m[2] === '$=' && !v.endsWith(m[3])) return false; }
    else if ((m = /^:scope/.exec(r))) { if (e !== scope) return false; }
    else if ((m = /^:(not|is)\(/.exec(r))) { let d = 0, i = m[0].length - 1; for (; i < r.length; i++) { if (r[i] === '(') d++; if (r[i] === ')' && !--d) break; } const hit = cut(r.slice(m[0].length, i), ',').some(x => match(e, x, scope)); if (hit !== (m[1] === 'is')) return false; m = [r.slice(0, i + 1)]; }
    else if ((m = /^:has\(/.exec(r))) { let d = 0, i = m[0].length - 1; for (; i < r.length; i++) { if (r[i] === '(') d++; if (r[i] === ')' && !--d) break; } const inn = cut(r.slice(m[0].length, i), ',').map(x => x.trim()); if (!inn.some(x => (/^[+~]/.test(x) ? [...(e.parentNode ? e.parentNode.children : [])] : e.querySelectorAll('*')).some(k => match(k, /^[>+~]/.test(x) ? `:scope ${x}` : x, e)))) return false; m = [r.slice(0, i + 1)]; }
    else if ((m = /^:last-child/.exec(r))) { if (e.nextElementSibling) return false; }
    else throw new Error(`a selector this page doesn't know: ${s}`);
    r = r.slice(m[0].length);
  }
  return true;
};
const match = (e, sel, scope) => { const P = cut(sel.replace(/\s*([>+~])\s*/g, ' $1 '), ' '); const go = (x, i) => { if (!simple(x, P[i], scope)) return false; if (i === 0) return true; if (P[i - 1] === '+') return !!x.previousElementSibling && go(x.previousElementSibling, i - 2); if (P[i - 1] === '~') { for (let p = x.previousElementSibling; p; p = p.previousElementSibling) if (go(p, i - 2)) return true; return false; } if (P[i - 1] === '>') return !!x.parentNode && go(x.parentNode, i - 2); for (let p = x.parentNode; p; p = p.parentNode) if (go(p, i - 1)) return true; return false; }; return go(e, P.length - 1); };
class El_ extends Node_ {
  constructor(tag) {
    super(); this.nodeType = 1; this.localName = tag.toLowerCase(); this.childNodes = []; this.at = {}; const me = this;
    this.style = new Proxy({ setProperty(k, v) { me.css()[k] = String(v); me.cssPut(); }, getPropertyValue: k => me.css()[k] || '', removeProperty(k) { const c = me.css(); delete c[k]; me.cssPut(c); } }, { get: (t, k) => (k in t ? t[k] : me.css()[k] || ''), set: (t, k, v) => { const c = me.css(); if (v === '') delete c[k]; else c[k] = String(v); me.cssPut(); return true; } });
    this.dataset = new Proxy({}, { get: (t, k) => me.at['data-' + String(k).replace(/[A-Z]/g, c => '-' + c.toLowerCase())], set: (t, k, v) => { me.at['data-' + String(k).replace(/[A-Z]/g, c => '-' + c.toLowerCase())] = String(v); return true; }, has: (t, k) => 'data-' + k in me.at });
    const cs = () => String(me.at.class || '').split(/\s+/).filter(Boolean), put = L => { me.at.class = L.join(' '); };
    this.classList = { contains: c => cs().includes(c), add: (...c) => put([...new Set([...cs(), ...c])]), remove: (...c) => put(cs().filter(x => !c.includes(x))), toggle: (c, v) => { const on = v === undefined ? !cs().includes(c) : !!v; if (on) this.classList.add(c); else this.classList.remove(c); return on; } };
  }
  css() { if (!this._css) { this._css = {}; for (const p of String(this.at.style || '').split(';')) { const i = p.indexOf(':'); if (i > 0) this._css[p.slice(0, i).trim()] = p.slice(i + 1).trim(); } } return this._css; }
  cssPut() { this.at.style = Object.entries(this._css).map(([k, v]) => `${k}:${v}`).join(';'); }
  get tagName() { return this.localName.toUpperCase(); }
  get className() { return this.at.class || ''; } set className(v) { this.at.class = String(v); }
  get title() { return this.at.title || ''; } set title(v) { this.at.title = String(v); }
  get id() { return this.at.id || ''; }
  get children() { return this.childNodes.filter(x => x.nodeType === 1); }
  get firstChild() { return this.childNodes[0] || null; } get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get firstElementChild() { return this.children[0] || null; } get lastElementChild() { return this.children.pop() || null; }
  get scrollWidth() { return 0; } get clientWidth() { return 0; } get offsetHeight() { return 0; } get offsetWidth() { return 0; }
  get textContent() { return this.childNodes.map(x => x.textContent).join(''); } set textContent(v) { this.replaceChildren(...(String(v) ? [String(v)] : [])); }
  getAttribute(k) { return this.at[k] ?? null; } setAttribute(k, v) { this.at[k] = String(v); if (k === 'style') this._css = null; } removeAttribute(k) { delete this.at[k]; } hasAttribute(k) { return k in this.at; }
  append(...ks) { this.put(this.childNodes.length, ks); } prepend(...ks) { this.put(0, ks); } appendChild(k) { this.append(k); return k; } insertBefore(k, x) { if (x) x.before(k); else this.append(k); return k; }
  replaceChildren(...ks) { for (const k of [...this.childNodes]) k.remove(); this.append(...ks); }
  contains(o) { for (let x = o; x; x = x.parentNode) if (x === this) return true; return false; }
  matches(s) { return cut(s, ',').some(x => match(this, x, this)); }
  closest(s) { for (let x = this; x && x.nodeType === 1; x = x.parentNode) if (x.matches(s)) return x; return null; }
  querySelectorAll(s) { const P = cut(s, ','), out = []; const go = x => { for (const c of x.children) { if (P.some(p => match(c, p, this))) out.push(c); go(c); } }; go(this); return out; }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
  insertAdjacentHTML(w, h) { const L = [...parse(h).childNodes]; if (w === 'afterbegin') this.prepend(...L); else if (w === 'beforeend') this.append(...L); else throw new Error(w); }
  get innerHTML() { return this.childNodes.map(x => x.outerHTML).join(''); } set innerHTML(h) { this.replaceChildren(...[...parse(h).childNodes]); }
  get outerHTML() { return `<${this.localName}${Object.entries(this.at).map(([k, v]) => ` ${k}="${esc(v)}"`).join('')}>${VOID.has(this.localName) && !this.childNodes.length ? '' : `${this.innerHTML}</${this.localName}>`}`; }
  cloneNode() { return parse(this.outerHTML).firstChild; }
  addEventListener() {} focus() {}
}
/** The markup the panel's templates write → its nodes. A tag closed that isn't open, or left open, throws: the look must never be laid on broken markup. */
function parse(h) {
  const root = new El_('div'); let at = root, m; const re = /<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)((?:\s+[\w:@-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>|[^<]+|</gi;
  while ((m = re.exec(String(h)))) {
    if (m[2] === undefined) { if (!m[0].startsWith('<!--')) { const l = at.lastChild; if (l && l.nodeType === 3) l.data += un(m[0]); else at.append(new Text_(un(m[0]))); } continue; }
    const t = m[2].toLowerCase();
    if (m[1]) { if (at.localName !== t) { if (VOID.has(t)) continue; throw new Error(`</${t}> where <${at.localName}> is open: …${String(h).slice(Math.max(0, m.index - 120), m.index + 20)}`); } at = at.parentNode; continue; }
    const e = new El_(t); for (const a of m[3].matchAll(/([\w:@-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) e.at[a[1]] = un(a[2] ?? a[3] ?? a[4] ?? '');
    at.append(e); if (!m[4] && !VOID.has(t)) at = e;
  }
  if (at !== root) throw new Error(`<${at.localName} class="${at.className}"> left open`); return root;
}
module.exports = { El: El_, Text: Text_, parse, el: h => { const r = parse(h); return r; }, createElement: t => new El_(t) };
