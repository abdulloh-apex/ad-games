# quick look at a model while working on it
from sculpt import *
def lamp(kind,loc,e,size=3,col=(1,1,1)):
    d=bpy.data.lights.new('l',kind); d.energy=e; d.color=col
    if kind=='AREA': d.size=size
    o=bpy.data.objects.new('l',d); o.location=loc; bpy.context.collection.objects.link(o); import mathutils; o.rotation_euler=(-mathutils.Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def shot(path,frm,at,lens=50,size=(720,480),n=24,vcol='c',metal=.75,rough=.32,objs=None,scale=1,LK=1):
    import mathutils; sc=bpy.context.scene; sc.render.resolution_x,sc.render.resolution_y=size; sc.cycles.samples=n; sc.cycles.use_denoising=False; sc.view_settings.view_transform='AgX'
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background'] if 'Background' in nt.nodes else nt.nodes.new('ShaderNodeBackground'); g=nt.nodes.new('ShaderNodeTexGradient'); c=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs[2].default_value=(0,math.pi/2,0); r=nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=(.02,.015,.04,1); r.color_ramp.elements[1].color=(.55,.6,.8,1); nt.links.new(c.outputs[0],mp.inputs[0]); nt.links.new(mp.outputs[0],g.inputs[0]); nt.links.new(g.outputs[0],r.inputs[0]); nt.links.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.7
    for o in (objs or []):
        m=bpy.data.materials.new('p'); m.use_nodes=True; t=m.node_tree; b=t.nodes['Principled BSDF']; b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough
        if vcol and vcol in o.data.color_attributes: a=t.nodes.new('ShaderNodeVertexColor'); a.layer_name=vcol; t.links.new(a.outputs[0],b.inputs['Base Color'])
        o.data.materials.clear(); o.data.materials.append(m)
    F=lambda p: (p[0]*scale,-p[2]*scale,p[1]*scale); L=[lamp('AREA',F((6,8,-6)),900*scale*scale*LK,4*scale**.5,(1,.95,.85)),lamp('AREA',F((-7,3,-5)),350*scale*scale*LK,5*scale**.5,(.7,.8,1)),lamp('AREA',F((0,6,8)),700*scale*scale*LK,3*scale**.5,(1,.8,.5))]
    cd=bpy.data.cameras.new('c'); cd.lens=lens; co=bpy.data.objects.new('c',cd); bpy.context.collection.objects.link(co); co.location=F(frm); co.rotation_euler=(mathutils.Vector(F(at))-mathutils.Vector(F(frm))).to_track_quat('-Z','Y').to_euler(); sc.camera=co; sc.render.filepath=path; sc.render.image_settings.file_format='JPEG'; bpy.ops.render.render(write_still=True)
    for q in [*L,co]: bpy.data.objects.remove(q)
