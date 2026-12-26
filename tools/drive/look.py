import bpy,sys,math,glob,os
from mathutils import Vector
def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def studio(path,cam,tgt,fov=35,w=960,h=540,s=24):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=s; sc.cycles.use_denoising=True; sc.render.resolution_x=w; sc.render.resolution_y=h; sc.view_settings.view_transform='AgX'
    if not sc.world:
        wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; n=wd.node_tree; t=n.nodes.new('ShaderNodeTexSky'); 
        try: t.sky_type='MULTIPLE_SCATTERING'
        except Exception: pass
        t.sun_elevation=math.radians(28); t.sun_rotation=math.radians(140); t.sun_intensity=.25; n.links.new(t.outputs[0],n.nodes['Background'].inputs[0]); n.nodes['Background'].inputs[1].default_value=.12
        bpy.ops.mesh.primitive_plane_add(size=200); m=bpy.data.materials.new('g'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.12,.12,.12,1); bpy.context.object.data.materials.append(m)
    c=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.location=cam; o.rotation_euler=(Vector(tgt)-Vector(cam)).to_track_quat('-Z','Y').to_euler(); c.angle=math.radians(fov); sc.camera=o; sc.render.filepath=path; bpy.ops.render.render(write_still=True)
