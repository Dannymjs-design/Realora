// names the shared block uses that it does not define itself
const fs = require('fs'); const f = process.argv[2], a = +process.argv[3], b = +process.argv[4]; const L = fs.readFileSync(f, 'utf8').split('\n').slice(a - 1, b).join('\n');
const code = L.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)\/\/ .*$/gm, '$1').replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/g, "''");
const def = new Set(); for (const m of code.matchAll(/^ {2}(?:const|let|function\*?|class) +(.*)$/gm)) for (const n of m[1].matchAll(/\b((?:sx|SX|Sx|hm|HM)[A-Z_]\w*|SX_\w+)\b(?=\s*(?:=[^=>]|,|\(|;|\{))/g)) def.add(n[1]);
const use = new Map(); for (const m of code.matchAll(/\b((?:sx|SX|Sx|hm|HM)[A-Z_]?\w*|HM|[A-Z][A-Z_0-9]{3,}|easternDay|cur|settings|view)\b/g)) use.set(m[1], (use.get(m[1]) || 0) + 1);
console.log('defined', [...def].filter(n => new RegExp(`(?:const|let|function\\*?|class|,) *${n.replace('$', '\\$')}\\b`).test(code)).join(' ')); console.log('free', [...use].filter(([n]) => !new RegExp(`(?:const|let|function\\*?|class|,) *${n}\\b *(?:=|\\()`).test(code)).map(x => x.join(':')).join(' '));
