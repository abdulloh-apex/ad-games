from look import *
import bmesh, mathutils
from wheel import mesh, lathe
def box(k,c,s,bev=.01,rot=None,seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1); o=bpy.context.object; M=mathutils.Matrix.Translation(c)@(rot or mathutils.Matrix.Identity(4))@mathutils.Matrix.Diagonal((*s,1)); o.data.transform(M); o.matrix_world=mathutils.Matrix.Identity(4); o['k']=k
    if bev: m=o.modifiers.new('b','BEVEL'); m.width=min(bev,min(s)*.45); m.segments=seg; m.limit_method='NONE'; bpy.ops.object.modifier_apply(modifier='b')
    for p in o.data.polygons: p.use_smooth=True
    try: bpy.ops.object.shade_auto_smooth(angle=math.radians(40)); [bpy.ops.object.modifier_apply(modifier=x.name) for x in list(o.modifiers)]
    except Exception: pass
    return o
RX=lambda a:mathutils.Matrix.Rotation(math.radians(a),4,'X'); RZ=lambda a:mathutils.Matrix.Rotation(math.radians(a),4,'Z'); RY=lambda a:mathutils.Matrix.Rotation(math.radians(a),4,'Y')
def tube(k,p,r,ri,l,rot=None): # open pipe along y
    o=lathe('tube',[(0,ri*.8),(0,ri),(-.004,(r+ri)/2),(0,r),(l,r)],k,28,30); o.data.transform(mathutils.Matrix.Translation(p)@(rot or RZ(90))); return o
def seats(L,x,y,z,k='ltgrey',w=.50,rows=1,h=.62):
    for sx in(-1,1):
        L.append(box(k,(sx*x,y,z),(w,.50,.16),.05)); L.append(box(k,(sx*x,y-.27,z+h*.5),(w,.15,h),.06,RX(-14))); L.append(box(k,(sx*x,y-.375,z+h+.09),(w*.52,.09,.17),.035,RX(-8)))
def dash(L,y,z,w,left=-.38,k='inner'):
    L.append(box(k,(0,y,z),(w,.34,.20),.06)); L.append(box('gloss',(0,y-.17,z+.05),(.62,.02,.13),.008,RX(8)))
    o=bpy.ops.mesh.primitive_torus_add(major_radius=.175,minor_radius=.014,major_segments=36,minor_segments=8,location=(0,0,0)); o=bpy.context.object; o.data.transform(mathutils.Matrix.Translation((left,y-.34,z+.02))@RX(66)); o['k']='inner'; L.append(o); L.append(box('inner',(left,y-.29,z+.01),(.12,.12,.08),.03,RX(-24)))
