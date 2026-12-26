import sys; sys.path.insert(0,'/root/bl'); from look import *
import bmesh, mathutils
which=sys.argv[1]; view=len(sys.argv)>2
bpy.ops.wm.open_mainfile(filepath=f'/root/bl/{which}a.blend')
# material classes -> look (base, metal, rough, coat, transmission/alpha)
C={'paint':((.02,.028,.045),.6,.32,1,1),'gloss':((.008,.008,.009),0,.12,1,1),'black':((.012,.012,.013),0,.55,0,1),'chrome':((.75,.76,.78),1,.12,0,1),'satin':((.42,.43,.45),1,.34,0,1),'rim':((.30,.31,.33),1,.24,.6,1),'tire':((.012,.012,.012),0,.85,0,1),'disc':((.35,.34,.33),1,.38,0,1),'caliper':((.02,.09,.35),0,.3,1,1),'glass':((.01,.012,.014),0,.03,0,.72),'clear':((.8,.85,.9),0,.03,0,.18),'red':((.35,.006,.008),0,.12,1,1),'smoke':((.03,.03,.032),0,.08,0,.75),'ltgrey':((.45,.45,.47),0,.2,0,1),'inner':((.022,.02,.019),0,.6,0,1),'drl':((.9,.95,1),0,.3,0,1),'beam':((.9,.95,1),0,.3,0,1),'tail':((.7,.02,.02),0,.3,0,1),'brake':((.7,.02,.02),0,.3,0,1),'plate':((.8,.8,.8),0,.4,0,1),'emblem':((.6,.6,.6),0,.2,0,1),'print':((.006,.006,.006),0,.2,0,1)}
M={}
for k,(b,m,r,co,a) in C.items():
    q=bpy.data.materials.new('c_'+k); q.use_nodes=True; p=q.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(*b,1); p.inputs['Metallic'].default_value=m; p.inputs['Roughness'].default_value=r; p.inputs['Coat Weight'].default_value=co; p.inputs['Coat Roughness'].default_value=.03; p.inputs['Alpha'].default_value=a; M[k]=q
def cls(o):
    n=o.name; m=o.data.materials[0].name.split('.')[0] if o.data.materials else ''
    if which=='x5':
        if 'lighteffect' in n.lower():
            if 'BrakeLight' in n: return 'brake'
            if 'Taillights' in n and 'Daytime' in n: return 'tail'
            if 'Headlights_Daytime' in n: return 'drl'
            if 'Beam' in n: return 'beam'
            return None
        T={'M_E_common_Paint':'paint','M_E_common_Chrome':'chrome','M_E_common_Chrome_matte':'satin','M_E_common_Plastic_glossy_black':'gloss','M_E_common_Plastic_grained_black':'black','M_E_common_Plastic_matte_black':'black','M_E_common_Aluminum_matte_black':'black','M_E_common_Aluminum_light':'satin','M_E_common_Glass_1sided':'glass','M_E_common_Glass_2sided_dark':'glass','M_E_common_Glass_Print_dark':'print','M_E_common_Emission':None,'M_I_common_general':'inner','M_none':None,'M_E_common_Glass_glossy_clear':'clear','M_E_common_Lens_clear':'clear','M_E_common_Aluminum_glossy_vaporized':'chrome','M_E_common_Lens_red':'red','M_E_common_Glass_opaque_red':'red','M_E_common_Glass_glossy_smokedgray':'smoke','M_E_common_Glass_opaque_lightgray':'ltgrey','M_E_common_Tire':'tire','M_E_common_Rim_Paint_silver':'rim','M_E_common_Aluminum_finegrained':'satin','M_E_common_Brake_Discs':'disc','M_E_common_Rim_Paint_gray':'caliper','M_E_common_Aluminum_brushed':'disc','M_E_ParadoxCat_LicensePlate':'plate','M_E_common_Emblem':'emblem'}
        if 'plastic_black_glossy' in n and 'Headlights' in n: return 'gloss'
        return T.get(m,'black')
    T={'CarPaint':'paint','HeadLight':'chrome','HeadLightGlass':'clear','HeadLightGlass01':'clear','LEATHER':'inner','LightGlass':'red','None':'black','Seal':'black','WheelRim':'rim','WindowSeal':'black','WindscreenGlass':'glass','brakeDisc':'disc','brake_clipper':'caliper','carbonfibre':'gloss','floor':None,'grillmetal':'black','mattefloor':'black','shinychrome':'chrome','tire':'tire','tiresidewall':'tire'}
    if m.startswith('Logo'): return 'emblem'
    return T.get(m,'black')
obs=[o for o in bpy.data.objects if o.type=='MESH']
R=mathutils.Matrix
for o in obs:
    k=cls(o); mw=o.matrix_world.copy(); o.parent=None
    if k is None: bpy.data.objects.remove(o); continue
    if which=='x5': X=R.Rotation(-math.pi/2,4,'Z')@R.Scale(.01,4)@mw   # front was -x
    else: X=R.Rotation(-math.pi/2,4,'Z')@R.Rotation(math.pi/2,4,'X')@R.Scale(.4868,4)
    o.matrix_world=R.Identity(4); o.data=o.data.copy() if o.data.users>1 else o.data; o.data.transform(X); o['k']=k; o['src']=o.name; o.data.materials.clear(); o.data.materials.append(M[k])
bpy.context.view_layer.update()
al=[o for o in bpy.data.objects if o.type=='MESH']
P=[v.co for o in al if o['k']=='tire' for v in o.data.vertices]; zmin=min(p.z for p in P); ys=[p.y for p in P]; print('TIRE z',zmin,max(p.z for p in P),'y',min(ys),max(ys),'x',min(p.x for p in P),max(p.x for p in P))
for o in al:
    vs=[v.co for v in o.data.vertices]
    print('OB',o['k'],o.name,len(o.data.polygons),[round(min(v[i] for v in vs),2) for i in range(3)],[round(max(v[i] for v in vs),2) for i in range(3)])
bpy.ops.wm.save_as_mainfile(filepath=f'/root/bl/{which}b.blend')
if view:
    for o in al: o.location.z=-zmin; 
    for o in al:
        for p in o.data.polygons: p.use_smooth=True
    cy=(min(ys)+max(ys))/2
    studio(f'/root/bl/{which}_1.png',(-3.6,cy+5.2,1.3),(0,cy+.2,.7),32,960,540,20); studio(f'/root/bl/{which}_2.png',(3.4,cy-5.4,1.5),(0,cy-.2,.75),32,960,540,20)
