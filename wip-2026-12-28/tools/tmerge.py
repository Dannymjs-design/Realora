#!/usr/bin/env python3
# tmerge.py ours base theirs out : a line merge, then each conflict merged token by token
import sys,re,subprocess,tempfile,os
o,b,t,out=sys.argv[1:5]
def mf(a,b,c):
    r=subprocess.run(['git','merge-file','-p','--diff3','-L','OURS','-L','BASE','-L','THEIRS',a,b,c],capture_output=True)
    return r.stdout.decode('utf8'),r.returncode
txt,rc=mf(o,b,t)
pat=re.compile(r'<<<<<<< OURS\n(.*?)\|\|\|\|\|\|\| BASE\n(.*?)=======\n(.*?)>>>>>>> THEIRS\n',re.S)
bad=0;n=0
tok=lambda s:[x.replace('\n','\x01') for x in re.findall(r'\s+|\w+|[^\w\s]',s)]
def fix(m):
    global bad,n
    n+=1;fs=[]
    for g in m.groups():
        f=tempfile.NamedTemporaryFile('w',delete=False,encoding='utf8',newline='');f.write(''.join(x+'\n' for x in tok(g)));f.close();fs.append(f.name)
    r,c=mf(*fs)
    for f in fs: os.unlink(f)
    if c!=0:
        bad+=1;return m.group(0)
    return r.replace('\n','').replace('\x01','\n')
res=pat.sub(fix,txt)
open(out,'w',encoding='utf8',newline='').write(res)
print(f'conflicts {n}, left {bad}');sys.exit(1 if bad else 0)
