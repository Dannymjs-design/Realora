import sys
p=sys.argv[1] if len(sys.argv)>1 else '/tmp/claude-0/s/146292039528/scratchpad/r5/wt34-rest/real-predictor.user.js'
s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:110]); s=s.replace(a,b)
# 1. a one-sided 4th against the average game's, not against a close one
rep("return x + (y - x) * (Math.min(b, m) - a) / (b - a); };\n","return x + (y - x) * (Math.min(b, m) - a) / (b - a); };\n  /** …and what that takes off the 4th, t minutes before it begins: over where a lead of d may stand by then (a bell curve of 2.3 points a root minute, at five of its points). */\n  const roRd = (d, t) => [[0, 0.5333], [1.3556, 0.2221], [-1.3556, 0.2221], [2.857, 0.0113], [-2.857, 0.0113]].reduce((a, [z, w]) => a + w * (1 - roR(Math.abs(d + 2.3 * z * Math.sqrt(t)))), 0);\n")
rep("cut = N.sc ? 2 * (0.42 - u) * (1 - roR(Math.abs(N.sc[0] - N.sc[1]) * Math.max(0, 1 - 0.3 * (L - q4) / pm))) : 0,","cut = N.sc ? 2 * (0.42 - u) * (roRd(N.sc[0] - N.sc[1], L - q4) - roRd(0, R - pm)) : 0,")
# 2. the rotation laid over what a SIDE does by the quarter
rep("if (fl) { const at = [[f, 0]]; for (const [a, b, k] of fl) at.push([b, at[at.length - 1][1] + (S(b) - S(a)) * k]); D = by(at, () => 0); }","if (fl) { const q = w.map((x, i) => x * (fk === 'pts' ? PRD[sp].k[`Q${i + 1}`] : fk === 'ast' ? [0.27, 0.256, 0.254, 0.22][i] : 0.25) / bs[i]), T = q.reduce((t, x) => t + x, 0), H = x => { const j = Math.min(R - 1, Math.floor(x * R + 1e-9)); return (q.slice(0, j).reduce((t, y) => t + y, 0) + q[j] * Math.min(1, x * R - j)) / T; }, at = [[f, 0]]; for (const [a, b, k] of fl) at.push([b, at[at.length - 1][1] + (H(b) - H(a)) * k]); D = by(at, () => 0); }")
open(p,'w',encoding='utf-8').write(s); print('ok')
