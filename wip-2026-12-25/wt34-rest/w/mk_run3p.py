# run3p.js = tools/replay/run3.js with a football player's throws, completions, carries and touchdowns priced too (and the attempts beside the completions in the stand-in reading, as a real one has them); nothing else changes
import re
S='/tmp/claude-0/s/146292039528/scratchpad'; W=S+'/r5/wt34-rest'
s=open(W+'/tools/replay/run3.js',encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
rep("'use strict';","'use strict';\nconst WT = process.env.WT || '"+W+"', rq = x => require(x.startsWith('.') ? require('path').resolve(WT, 'tools/replay', x) : x); // (run3p: the kit's own modules, from the worktree WT)")
s=re.sub(r"(?<![\w.])require\((['\"])(\.[^'\"]*)\1\)",r"rq('\2')",s)
rep("foot: [['pyds', 'Passing Yards', ['pyds'], 80], ['ruyds', 'Rushing Yards', ['ruyds'], 10], ['reyds', 'Receiving Yards', ['reyds'], 10], ['rec', 'Receptions', ['rec'], 1]],","foot: [['pyds', 'Passing Yards', ['pyds'], 80], ['ruyds', 'Rushing Yards', ['ruyds'], 10], ['reyds', 'Receiving Yards', ['reyds'], 10], ['rec', 'Receptions', ['rec'], 1], ['patt', 'Pass Attempts', ['c/att#2'], 12], ['cmp', 'Completions', ['c/att'], 8], ['car', 'Rush Attempts', ['car'], 4], ['tds', 'Touchdowns', ['rutd', 'retd'], 0.2], ['ptd', 'Passing Touchdowns', ['ptd'], 0.6], ['int', 'Interceptions', ['int'], 0.3]],")
rep(".map(([stat, v]) => ({ stat, value: +(+v).toFixed(3) }));",".map(([stat, v]) => ({ stat, value: +(+v).toFixed(3), ...(stat === 'c/att' && num(p.per['c/att#2']) != null ? { att: +(+p.per['c/att#2']).toFixed(3) } : {}) }));")
rep("const st = X.pp.stats.find(x => x.stat === c), y = st ? tryIt('projLive pl', () => PL.pl(X.pp, c, { value: st.value })) : null; if (!y || !Number.isFinite(y.have)) { sum = null; break; } sum += y.have + (Number.isFinite(y.more) ? y.more : 0); }","const at2 = /#2$/.test(c), c1 = c.replace(/#2$/, ''), st = X.pp.stats.find(x => x.stat === c1), y = st ? tryIt('projLive pl', () => PL.pl(X.pp, c1, st)) : null; if (!y || !Number.isFinite(at2 ? y.att : y.have)) { sum = null; break; } sum += at2 ? y.att : y.have + (Number.isFinite(y.more) ? y.more : 0); }")
open(S+'/r13/build/wt34-rest/run3p.js','w',encoding='utf-8').write(s)
