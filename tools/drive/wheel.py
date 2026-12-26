# our own wheels: tyre with grooves, rim with spokes, disc and brake. outer side looks to -x, middle at 0
from look import *
import bmesh, mathutils, numpy as np
def mesh(name,V,F,k,smooth=True,ang=40):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(map(float,v)) for v in V],[],F); m.validate(); o=bpy.data.objects.new(name,m); bpy.context.scene.collection.objects.link(o); o['k']=k
    b=bmesh.new(); b.from_mesh(m); bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(m); b.free()
    for p in m.polygons: p.use_smooth=smooth
    if smooth:
        for x in bpy.context.selected_objects: x.select_set(False)
        o.select_set(True); bpy.context.view_layer.objects.active=o
        try: bpy.ops.object.shade_auto_smooth(angle=math.radians(ang)); [bpy.ops.object.modifier_apply(modifier=x.name) for x in list(o.modifiers)]
        except Exception as e: print(e)
    return o
def lathe(name,prof,k,n=72,ang=35): # prof: (x, radius)
    V=[];F=[];m=len(prof)
    for i in range(n):
        a=2*math.pi*i/n
        for x,r in prof: V.append((x,r*math.cos(a),r*math.sin(a)))
    for i in range(n):
        for j in range(m-1): a=i*m+j; b=((i+1)%n)*m+j; F.append((a,b,b+1,a+1))
    return mesh(name,V,F,k,True,ang)
def wheel(R,w,rr,spokes=5,twin=True,style='sport',depth=.03):
    h=w/2; L=[]
    t=[(-h*.80,rr-.004),(-h*.97,rr+.012),(-h*1.03,rr+(R-rr)*.42),(-h*.99,rr+(R-rr)*.74),(-h*.90,R-.012),(-h*.80,R-.002)]
    for g in (-.52,-.17,.17,.52): t+= [(h*g-.006,R),(h*g-.004,R-.009),(h*g+.004,R-.009),(h*g+.006,R)]
    t+=[(h*.80,R-.002),(h*.90,R-.012),(h*.99,rr+(R-rr)*.74),(h*1.03,rr+(R-rr)*.42),(h*.97,rr+.012),(h*.80,rr-.004)]
    L.append(lathe('tyre',t,'tire',84,30))
    L.append(lathe('barrel',[(-h*.93,rr-.004),(-h*.96,rr+.006),(-h*.99,rr+.002),(-h*.97,rr-.012),(-h*.80,rr-.022),(-h*.55,rr-.045),(h*.85,rr-.05),(h*.95,rr-.01)],'rim',84,30))
    # spokes: a bent bar from the hub to the edge, thicker at the ends
    V=[];F=[]
    def bar(a0,a1,wi,wo,seg=10):
        o=len(V)
        for i in range(seg+1):
            u=i/seg; r=.055+(rr-.012-.055)*u; a=a0+(a1-a0)*u**1.2; x=-h*.90+depth*(1-u)**1.6*1.0+ (.0 if style!='classic' else -.0); W=(wi+(wo-wi)*u)*(1-.28*math.sin(math.pi*u)); th=.030-.010*u
            c,s=math.cos(a),math.sin(a); n=(-s,c)
            for (dx,dw) in ((0,-.36),(0,.36),(.010,.5),(th,.42),(th,-.42),(.010,-.5)): V.append((x+dx,r*c+n[0]*W*dw,r*s+n[1]*W*dw))
        for i in range(seg):
            for j in range(6): a=o+i*6+j; b=o+i*6+(j+1)%6; F.append((a,b,b+6,a+6))
        F.append(tuple(o+j for j in range(6))); F.append(tuple(o+seg*6+j for j in reversed(range(6))))
    for i in range(spokes):
        a=2*math.pi*i/spokes
        if twin: sp=.62*math.pi/spokes; bar(a-.10,a-sp*.55,.040,.036); bar(a+.10,a+sp*.55,.040,.036)
        else: bar(a,a,.060,.044)
    L.append(mesh('spokes',V,F,'rim',True,28))
    L.append(lathe('hub',[(-h*.90+depth-.004,0),(-h*.90+depth-.004,.028),(-h*.90+depth+.002,.034),(-h*.90+depth-.002,.062),(-h*.90+depth+.010,.074),(-h*.90+depth+.05,.078)],'rim',40,25)); L.append(lathe('cap',[(-h*.90+depth-.006,0),(-h*.90+depth-.006,.024),(-h*.90+depth,.027)],'chrome',32,25))
    V2=[];F2=[]
    for i in range(5):
        a=2*math.pi*(i+.5)/5; c=(.050*math.cos(a),.050*math.sin(a)); o=len(V2)
        for z in(-h*.90+depth-.008,-h*.90+depth+.004):
            for j in range(6): b=math.pi/3*j; V2.append((z,c[0]+.0075*math.cos(b),c[1]+.0075*math.sin(b)))
        for j in range(6): F2.append((o+j,o+(j+1)%6,o+6+(j+1)%6,o+6+j))
        F2.append(tuple(o+j for j in range(6)))
    L.append(mesh('nuts',V2,F2,'chrome',False))
    dr=rr*.80; L.append(lathe('disc',[(-h*.30,.09),(-h*.30,dr),(-h*.30+.028,dr),(-h*.30+.028,.09)],'disc',72,25)); L.append(lathe('hat',[(-h*.55,.0),(-h*.55,.075),(-h*.32,.092)],'black',40,25))
    V3_=[];F3=[];N=10
    for i in range(N+1):
        a=math.radians(62+56*i/N)-math.pi/2+math.radians(0)
        for x,r in((-h*.30-.045,dr*.70),(-h*.30-.045,dr+.012),(-h*.30+.070,dr+.012),(-h*.30+.070,dr*.70)): V3_.append((x,r*math.cos(a),r*math.sin(a)))
    for i in range(N):
        for j in range(4): a=i*4+j; b=i*4+(j+1)%4; F3.append((a,b,b+4,a+4))
    F3.append((0,1,2,3)); F3.append(tuple(N*4+j for j in(3,2,1,0))); L.append(mesh('caliper',V3_,F3,'caliper',True,30))
    return L
