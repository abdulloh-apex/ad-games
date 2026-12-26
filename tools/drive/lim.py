# our own limousine "Regent": python3 lim.py [fast]. the body is the formula in limshape.py, everything else is laid onto it
import sys; sys.path.insert(0,'/root/bl'); from look import *
import bmesh, mathutils, numpy as np, json, time, os
from limshape import *
from extra import *
from wheel import wheel, mesh, lathe
from skimage.measure import find_contours
t0=time.time(); clean(); K='lim'; D=bpy.data; R_=mathutils.Matrix; FAST='fast' in sys.argv; L=[]
def obj(name,v,F,k,n=None):
    m=D.meshes.new(name); v=np.asarray(v,'f'); F=np.asarray(F,'i'); m.vertices.add(len(v)); m.vertices.foreach_set('co',v.ravel()); m.loops.add(F.size); m.loops.foreach_set('vertex_index',F.ravel()); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start',np.arange(len(F),dtype='i')*F.shape[1]); m.update(calc_edges=True)
    m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool)); o=D.objects.new(name,m); bpy.context.scene.collection.objects.link(o); o['k']=k
    if n is not None: m.normals_split_custom_set_from_vertices(np.asarray(n,'f').tolist())
    L.append(o); return o
G=lambda x,y,z:green(x,y,z)[0]
AX={'front':((0,0),(0,-1,0),lambda u,w:np.stack([u,u*0+3.1,w],1)),'rear':((0,0),(0,1,0),lambda u,w:np.stack([u,u*0-3.4,w],1)),'right':(0,(-1,0,0),lambda u,w:np.stack([u*0+1.25,u,w],1)),'left':(0,(1,0,0),lambda u,w:np.stack([u*0-1.25,u,w],1)),'top':(0,(0,0,-1),lambda u,w:np.stack([u,w,u*0+1.95],1))}
def lay(ax,uv,f=low0): # numbers in a view -> points on the car and the way out of it
    uv=np.asarray(uv,'d'); _,d,mk=AX[ax]; p=ray(f,mk(uv[:,0],uv[:,1]),d,1.9,260); g=grad(f,p); return p,g/np.linalg.norm(g,axis=1,keepdims=True)
def fine(P,step=.02,closed=False): # a soft line through points, evenly spaced
    P=np.asarray(P,'d'); Q=np.vstack([P,P[:1]]) if closed else P; t=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]; n=max(3,int(t[-1]/step)); u=np.linspace(0,t[-1],n+1); 
    if len(Q)>2 and not closed: q=np.stack([PchipInterpolator(t,Q[:,i])(u) for i in(0,1)],1)
    else: q=np.stack([np.interp(u,t,Q[:,i]) for i in(0,1)],1)
    return q[:-1] if closed else q
def strip(k,p,n,w,h,closed=False,sink=.004,shape='flat',name='strip'): # a bar along points on the surface
    N=len(p); t=(np.roll(p,-1,0)-np.roll(p,1,0)) if closed else np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9; b=np.cross(n,t); b/=np.linalg.norm(b,axis=1,keepdims=True)+1e-9
    c={'flat':[(-.5,-sink),(-.5,h*.6),(-.34,h),(.34,h),(.5,h*.6),(.5,-sink)],'line':[(-.5,h),(.5,h)],'round':[(-.5,-sink),(-.49,h*.35),(-.40,h*.72),(-.22,h*.95),(0,h),(.22,h*.95),(.40,h*.72),(.49,h*.35),(.5,-sink)]}[shape]; m=len(c); V=np.concatenate([(p+b*(a*w)+n*q)[:,None] for a,q in c],1).reshape(-1,3); F=[]
    for i in range(N if closed else N-1):
        j=(i+1)%N
        for q in range(m-1): F.append((i*m+q,i*m+q+1,j*m+q+1,j*m+q))
    if shape=='line' and len(F): # the side that is seen must look outwards
        A=np.array(F); c_=np.cross(V[A[:,1]]-V[A[:,0]],V[A[:,2]]-V[A[:,0]]); 
        if (c_*n[A[:,0]//m]).sum()<0: F=A[:,::-1]
    o=obj(name,V,F,k)
    if shape!='line':
        for x in bpy.context.selected_objects: x.select_set(False)
        if not closed and m>2:
            b_=bmesh.new(); b_.from_mesh(o.data); b_.verts.ensure_lookup_table(); 
            for e in(0,N-1):
                try: b_.faces.new([b_.verts[e*m+q] for q in(range(m) if e else reversed(range(m)))])
                except Exception: pass
            b_.to_mesh(o.data); b_.free()
        b_=bmesh.new(); b_.from_mesh(o.data); bmesh.ops.recalc_face_normals(b_,faces=b_.faces); b_.to_mesh(o.data); b_.free()
        for q in o.data.polygons: q.use_smooth=True
        o.select_set(True); bpy.context.view_layer.objects.active=o
        try: bpy.ops.object.shade_auto_smooth(angle=math.radians(50 if shape=='round' else 25)); [bpy.ops.object.modifier_apply(modifier=x.name) for x in list(o.modifiers)]
        except Exception as e: print(e)
    else: o.data.normals_split_custom_set_from_vertices(np.repeat(n,2,0).astype('f').tolist())
    return o
def run(ax,P,k,w,h,f=low0,step=.02,closed=False,shape='flat',lift=0,sink=.004): p,n=lay(ax,fine(P,step,closed),f); return strip(k,p+n*lift,n,w,h,closed,sink,shape)
def rim_(fn,u,w,lev=0.0,n=90): # the outline of a shape given as a formula in a view
    U,W=np.meshgrid(u,w,indexing='ij'); v=fn(U,W); c=max(find_contours(v,lev),key=len); q=np.stack([np.interp(c[:,0],np.arange(len(u)),u),np.interp(c[:,1],np.arange(len(w)),w)],1)
    if np.hypot(*(q[0]-q[-1]))<1e-6: q=q[:-1]
    t=np.r_[0,np.cumsum(np.hypot(*np.diff(np.vstack([q,q[:1]]),axis=0).T))]; s=np.linspace(0,t[-1],n+1)[:-1]; Q=np.vstack([q,q[:1]]); return np.stack([np.interp(s,t,Q[:,i]) for i in(0,1)],1)
def disc(k,ax,O,off,f=low0,rings=7,name='disc'): # the inside of an outline, laid onto the car, off = how far above
    c=O.mean(0); S=np.linspace(0,1,rings+1)[1:]; uv=np.vstack([c[None]]+[c+(O-c)*s for s in S]); p,n=lay(ax,uv,f); p=p+n*off; m=len(O); F=[(0,1+i,1+(i+1)%m) for i in range(m)]; 
    for r in range(rings-1):
        for i in range(m): a=1+r*m+i; b=1+r*m+(i+1)%m; F+=[(a,a+m,b+m),(a,b+m,b)]
    F=np.array(F); a=p[F[:,1]]-p[F[:,0]]; b=p[F[:,2]]-p[F[:,0]]
    if (np.cross(a,b)*n[F[:,0]]).sum()<0: F=F[:,::-1]
    return obj(name,p,F,k,n)
sh=lambda q:np.asarray(q,'d')*[-1,1]
H=.012 if FAST else .0072
v,F,n=surf(body,H); obj('body',v,F,'paint',n); print('BODY',len(v),len(F),round(time.time()-t0))
opn=lambda x,y,z:np.minimum(np.minimum(dlo(x,y,z),wsh(x,y,z)),rwin(x,y,z))
v,F,n=surf(lambda x,y,z:np.maximum(G(x,y,z)+.011,1.08-z),.014,lo=(0,-2.5,1.05)); c=v[F].mean(1); F=F[(opn(c[:,0],c[:,1],c[:,2])<.024)&(c[:,2]>1.10)]; u,F2=np.unique(F,return_inverse=True); obj('glass',v[u],F2.reshape(-1,3),'glass',n[u]); print('GLASS',len(F),round(time.time()-t0))
# ---- gaps between the panels, chrome lines, handles: both sides
yy=np.linspace(-2.2,1.3,360); zz=np.linspace(1.10,1.70,150)
def sidef(Y,Z): s=Y.shape; p=np.stack([np.zeros(Y.size)+1.25,Y.ravel(),Z.ravel()],1); x=np.interp(0,[0],[0]); t=np.maximum(Z-1.13,-.2); w=PG(Y)-.33*t-.14*t*t; g,dr,sd,q=green(w,Y,Z); e=smax(dr+.078,ZB-Z,.045); return smax(e,(-1.72+(Z-ZB)*.42)-Y,.07)
DL=rim_(sidef,yy,zz,.004,170)
for sd in('right','left'):
    g=lambda P,**o:run(sd,P,'gap',.0105,.0032,shape='line',**o)
    g([(1.02,.335),(1.035,.60),(1.03,.90),(.985,1.105)]); g([(-.36,.335),(-.36,1.135)]); g([(-1.225,.335),(-1.232,.55),(-1.33,.81),(-1.47,.98),(-1.535,1.12)]); g([(1.02,.335),(-1.225,.335)])
    g([(1.02,1.105),(1.0,1.108)]); run(sd,[(1.235,.4275),(-1.235,.4275)],'chrome',.016,.006); run(sd,[(2.42,1.018),(1.2,1.040),(0,1.045),(-1.4,1.046),(-2.70,1.022)],'satin',.0055,.0032,shape='line')
    a=np.linspace(0,2*math.pi,41)[:-1]
    if sd=='right': run(sd,np.stack([-2.06+.078*np.cos(a),.90+.078*np.sin(a)],1),'gap',.008,.0032,closed=True,shape='line')
    for y0 in(-.09,-.96): run(sd,[(y0,.945),(y0-.21,.945)],'chrome',.024,.017,shape='round')
    p,n=lay(sd,DL,G); strip('chrome',p,n,.018,.0065,True,.006,'round')
    for y0,w in((-.36,.088),(-1.26,.030)): # the posts between the windows
        zt=[z for z in np.linspace(ZB,1.66,100) if sidef(np.array([y0]),np.array([z]))[0]<-.004]; run(sd,[(y0,zt[0]),(y0,zt[-1])],'gloss',w,-.004,G,.03,shape='line')
# ---- hood and boot lid
X_=np.linspace(-.795,.795,41); tb=lambda P,**o:run('top',P,'gap',.0105,.0032,shape='line',**o)
for sx in(-1,1): tb([(sx*.80,2.46),(sx*.805,1.8),(sx*.80,.93)]); tb([(sx*.715,-2.37),(sx*.70,-2.6),(sx*.665,-2.90)])
tb(np.stack([X_,.995-.10*(X_/.8)**2],1)); tb(np.stack([X_,2.60-.14*(X_/.8)**2],1)); tb(np.stack([X_*.9,-2.36-.0*X_],1)); run('top',np.stack([X_*.84,.945-.115*(X_*.84/.75)**2],1),'gap',.070,.004,shape='line')
for sx in(-1,1): run('rear',[(sx*.665,1.03),(sx*.66,.80),(sx*.655,.61)],'gap',.0105,.0032,shape='line')
run('rear',[(-.655,.61),(.655,.61)],'gap',.0105,.0032,shape='line')
# the big front and back windows get a black seal
for fn,y0,y1 in((wsh,-.1,1.1),(rwin,-2.4,-1.2)):
    U=np.linspace(-.9,.9,150); W=np.linspace(y0,y1,150); UU,WW=np.meshgrid(U,W,indexing='ij'); p=ray(G,np.stack([UU.ravel(),WW.ravel(),UU.ravel()*0+1.95],1),(0,0,-1),1.0,200); v=np.where(p[:,2]>1.0,fn(p[:,0],p[:,1],p[:,2]),1).reshape(UU.shape); c=max(find_contours(v,.003),key=len); q=np.stack([np.interp(c[:,0],np.arange(150),U),np.interp(c[:,1],np.arange(150),W)],1); q=fine(q[:-1],.03,True); p,n=lay('top',q,G); strip('gloss',p,n,.022,.003,True,.006,'flat')
for P in([(-.62,.735),(-.30,.80),(.04,.838)],[(.12,.835),(.40,.79),(.66,.72)]): run('top',P,'gloss',.014,.016,G)
# ---- the face: a tall grille with arrow bars, thin lamps, one low opening
u=np.linspace(-.5,.5,240); w=np.linspace(.3,1.1,220); GR=rim_(gril,u,w,0,150); p,n=lay('front',GR); n[:]=(0,1,0); strip('chrome',p+[0,-.004,0],n,.034,.030,True,.05,'round'); disc('black','front',GR,-.070,rings=5)
sl=math.tan(math.radians(24))
for i in range(-8,19):
    x=np.linspace(-.34,.34,49); z=.41+i*.031+(.34-np.abs(x))*sl; ok=gril(x,z)<-.004
    for seg in np.split(np.arange(49)[ok],np.nonzero(np.diff(np.nonzero(ok)[0])>1)[0]+1) if ok.any() else []:
        if len(seg)<3: continue
        q=np.stack([x[seg],yn(x[seg],z[seg])-.004,z[seg]],1); V=np.concatenate([q+[0,0,.0045],q+[0,-.006,.0055],q+[0,-.045,.004],q+[0,-.045,-.004],q+[0,-.006,-.0055],q+[0,0,-.0045]]); N=len(seg); Fc=[(a*N+j,((a+1)%6)*N+j,((a+1)%6)*N+j+1,a*N+j+1) for a in range(6) for j in range(N-1)]; L.append(mesh('bar',V,Fc,'chrome',True,30))
L.append(box('chrome',(0,float(yn(0,.7))-.018,.69),(.016,.05,.56),.005))
for sx in(-1,1):
    f=sh if sx<0 else (lambda q:np.asarray(q)); u=np.linspace(.4,1,240); w=np.linspace(.75,.95,120); HL=f(rim_(hlam,u,w,.001,110)); disc('clear','front',HL,-.003); p,n=lay('front',HL); strip('chrome',p,n,.009,.0035,True,.006,'round'); disc('gloss','front',HL,-.046,rings=4)
    HI=f(rim_(hlam,u,w,-.011,100)); p,n=lay('front',HI); strip('drl',p-n*.014,n,.009,.003,True,.003,'flat')
    for x0 in(.585,.700,.805):
        c,nn=lay('front',[(sx*x0,.852+.030*(x0-.69))]); c=c[0]-nn[0]*.030; a=math.degrees(math.atan2(nn[0][0],nn[0][1])); L.append(box('chrome',tuple(c-nn[0]*.004),(.092,.030,.054),.010,RZ(-a))); L.append(box('beam',tuple(c+nn[0]*.008),(.062,.016,.030),.007,RZ(-a)))
u=np.linspace(-1,1,400); w=np.linspace(.2,.42,120); LI=rim_(low_in,u,w,0,170); disc('black','front',LI,-.080,rings=4)
for z in(.291,.315,.339): x=np.linspace(-.775,.775,50); p,n=lay('front',np.stack([x,x*0+z],1)); strip('gloss',p-n*.03,n,.010,.012,False,.03,'flat')
run('front',np.stack([np.linspace(-.80,.80,60),np.full(60,.386)],1),'chrome',.012,.006)
# ---- the back
for sx in(-1,1):
    f=sh if sx<0 else (lambda q:np.asarray(q)); u=np.linspace(.6,1,200); w=np.linspace(.6,1.05,200); TL=f(rim_(tlam,u,w,0,120)); disc('red','rear',TL,-.004); p,n=lay('rear',TL); strip('chrome',p,n,.010,.004,True,.008,'round'); TI=f(rim_(tlam,u,w,-.016,110)); p,n=lay('rear',TI); strip('tail',p-n*.004,n,.011,.0032,True,.002,'flat')
    TB=f(rim_(tlam,u,w,-.036,90)); disc('brake','rear',TB,-.0005,rings=4)
    u=np.linspace(.4,.85,160); w=np.linspace(.24,.40,90); EX=f(rim_(exh,u,w,0,90)); disc('black','rear',EX,-.09,rings=3); p,n=lay('rear',EX); n[:]=(0,-1,0); strip('chrome',p,n,.014,.010,True,.05,'round')
run('rear',[(-.70,1.012),(.70,1.012)],'chrome',.016,.007); u=np.linspace(-.4,.4,200); w=np.linspace(.6,.86,100); PR=rim_(plr,u,w,.004,110); p,n=lay('rear',PR); strip('chrome',p,n,.008,.003,True,.006,'round')
def plate(y,z,back): bpy.ops.mesh.primitive_plane_add(size=1); q=bpy.context.object; q.data.transform(R_.Translation((0,y,z))@R_.Rotation(math.pi/2,4,'X')@(R_.Identity(4) if back else R_.Rotation(math.pi,4,'Y'))@R_.Diagonal((.50,.108,1,1))); q['k']='plate2'; L.append(q); L.append(box('gloss',(0,y+(.006 if back else -.006),z),(.512,.010,.120),.003))
plate(float(yt(0,.735))+.004,.735,True); plate(float(yn(0,.475))+.022,.475,False)
def letters(t,size,M,k='chrome'): c=D.curves.new('t','FONT'); c.body=t; c.size=size; c.extrude=.0025; c.bevel_depth=.0008; c.align_x='CENTER'; c.align_y='CENTER'; o=D.objects.new('t',c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); m=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); q=D.objects.new('let',m); bpy.context.scene.collection.objects.link(q); m.transform(M); q['k']=k; D.objects.remove(o); L.append(q)
c,nn=lay('rear',[(0,.90)]); letters('A D',.062,R_.Translation(tuple(c[0]+nn[0]*.003))@R_.Rotation(math.pi/2,4,'X')); c,nn=lay('rear',[(.50,.665)]); letters('REGENT',.034,R_.Translation(tuple(c[0]+nn[0]*.002))@R_.Rotation(math.atan2(nn[0][0],-nn[0][1]),4,'Z')@R_.Rotation(math.pi/2,4,'X'))
L.append(lathe('badge',[(0,0),(0,.030),(-.004,.034),(-.012,.034)],'chrome',36,30)); L[-1].data.transform(R_.Translation((0,float(yn(0,.99))+.030,.984))@R_.Rotation(math.radians(-90),4,'Z')@R_.Diagonal((-1,1,.62,1)))
# ---- mirrors, inside
for sx in(-1,1):
    L.append(box('paint',(sx*1.075,.655,1.255),(.225,.115,.145),.045,RZ(sx*-7))); L.append(box('chrome',(sx*1.075,.665,1.195),(.215,.105,.012),.005,RZ(sx*-7))); L.append(box('gloss',(sx*1.075,.660,1.180),(.205,.10,.03),.013,RZ(sx*-7))); L.append(box('gloss',(sx*.955,.655,1.165),(.13,.050,.026),.011,RY(sx*-10))); L.append(box('satin',(sx*1.075,.600,1.258),(.19,.010,.112),.004,RZ(sx*-7)))
    L.append(box('inner',(sx*.728,-.23,.82),(.02,2.02,.62),.004)); 
L.append(box('inner',(0,-.23,.515),(1.46,2.02,.02),.004)); L.append(box('inner',(0,.77,.84),(1.46,.03,.62),.004)); L.append(box('inner',(0,-1.232,.80),(1.46,.03,.60),.004)); L.append(box('inner',(0,-1.62,1.160),(1.20,.72,.022),.004)); seats(L,.37,.12,.66,'ltgrey',.54,h=.60); seats(L,.37,-.86,.68,'ltgrey',.58,h=.58); dash(L,.70,1.045,1.40); L.append(box('gloss',(0,-.30,.74),(.24,1.3,.22),.05))
# ---- wheels
Wf=wheel(R,.268,.300,10,True,style='sport',depth=.022); Wr=[]
if len(sys.argv)>1 and sys.argv[-1]=='save': bpy.ops.wm.save_as_mainfile(filepath='/root/bl/lim.blend')
fm=np.array([-WX,WY,R]); rm_=np.array([-WX,-WY,R]); fh=np.array([.134,R,R]); rh=fh; body_=L; print('DONE',round(time.time()-t0))
def co(o): a=np.empty(len(o.data.vertices)*3,'f'); o.data.vertices.foreach_get('co',a); return a.reshape(-1,3)
if __name__=='__main__' and 'stop' not in sys.argv: # the same end as for the other cars
    src=open('/root/bl/newcar.py').read(); body=body_; R=mathutils.Matrix; exec(src[src.index('al=np.concatenate([co(o) for o in body])'):])
