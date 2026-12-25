# the last step of the workshop: packs every model file (gzip), the game unpacks it
import gzip, glob, os
D='/home/claude/rivals/wings/models/'; a=b=0
for f in sorted(glob.glob(D+'*.adm')):
    r=open(f,'rb').read()
    if r[:2]!=b'\x1f\x8b': a+=len(r); z=gzip.compress(r,9,mtime=0); b+=len(z); open(f,'wb').write(z)
print(a//1024,'->',b//1024,'KB')
