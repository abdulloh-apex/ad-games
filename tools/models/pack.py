# our own small model file: a JSON head and packed numbers (positions in 16 bits, directions in 8 bits)
import json, struct, numpy as np
def pack(path,parts,extra=None):
    J={'parts':{},'x':extra or {}}; B=b''
    def put(a):
        nonlocal B
        while len(B)%4: B+=b'\0'
        o=len(B); B+=a.tobytes(); return o
    for n,m in parts.items():
        p=np.asarray(m['p'],np.float32); lo,hi=p.min(0),p.max(0); d=np.maximum(hi-lo,1e-6); q={'v':len(p),'lo':[round(float(v),5) for v in lo],'d':[round(float(v),5) for v in d],'p':put(np.round((p-lo)/d*65535).astype('<u2')),'n':put(np.round(np.clip(np.asarray(m['n']),-1,1)*127).astype('i1'))}
        if 'uv' in m: u=np.asarray(m['uv'],np.float32); a,b=u.min(0),np.maximum(u.max(0)-u.min(0),1e-6); q['ul'],q['ud']=[float(v) for v in a],[float(v) for v in b]; q['uv']=put(np.round((u-a)/b*65535).astype('<u2'))
        if 'c' in m: c=np.clip(np.asarray(m['c'],np.float32)[:,:3],0,1); q['c']=put(np.round(np.sqrt(c)*255).astype('u1'))
        if 'b' in m: bb,w=np.asarray(m['b']),np.asarray(m['w'],np.float32); z=np.zeros((len(p),4),'u1'); z[:,:2]=bb[:,:2]; z[:,2]=np.round(w[:,1]*255); q['b']=put(z)
        i=np.asarray(m['i']).ravel(); q['t']=len(i); q['s']=2 if len(p)<65536 else 4; q['i']=put(i.astype('<u2' if q['s']==2 else '<u4')); J['parts'][n]=q
    h=json.dumps(J,separators=(',',':')).encode(); h+=b' '*((4-len(h)%4)%4); open(path,'wb').write(struct.pack('<4sI',b'ADM1',len(h))+h+B); return len(h)+len(B)+8
