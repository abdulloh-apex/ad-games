# the shadow of a wood on flat ground, one repeating tile of 48 m, for one height of the sun
from trees import *
import pickle
sp=sys.argv[1]; el=float(sys.argv[2]); az=float(sys.argv[3]); kinds=sys.argv[4].split(','); n=int(sys.argv[5]); Z=48.
bpy.ops.wm.read_factory_settings(use_empty=True); sc=setup(40); rng=np.random.default_rng(6); w=bpy.data.materials.new('w'); w.use_nodes=True; nt=w.node_tree; nt.nodes.clear(); d=nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value=(1,1,1,1); o=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(d.outputs[0],o.inputs[0])
blk=bpy.data.materials.new('k'); blk.use_nodes=True; blk.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(0,0,0,1)
src=[]
for k in kinds:
    near=pickle.load(open(OUT+k+'.pkl','rb')); im=bpy.data.images.load(OUT+k+'_k.webp'); m=bpy.data.materials.new(k); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); t=nt.nodes.new('ShaderNodeTexImage'); t.image=im; tr=nt.nodes.new('ShaderNodeBsdfTransparent'); df=nt.nodes.new('ShaderNodeBsdfDiffuse'); df.inputs[0].default_value=(0,0,0,1); mx=nt.nodes.new('ShaderNodeMixShader'); L=nt.links.new; L(t.outputs[1],mx.inputs[0]); L(tr.outputs[0],mx.inputs[1]); L(df.outputs[0],mx.inputs[2]); o=nt.nodes.new('ShaderNodeOutputMaterial'); L(mx.outputs[0],o.inputs[0])
    import struct,gzip
    b=open(OUT+k+'.adm','rb').read(); hl=struct.unpack('<I',b[4:8])[0]; J=json.loads(b[8:8+hl]); base=8+hl
    for v in range(2):
        for part,mat in (('l',m),('t',blk)):
            q=J['parts'][f'v{v}{part}']; p=np.frombuffer(b,'<u2',q['v']*3,base+q['p']).reshape(-1,3)/65535*np.array(q['d'])+np.array(q['lo']); u=np.frombuffer(b,'<u2',q['v']*2,base+q['uv']).reshape(-1,2)/65535*np.array(q['ud'])+np.array(q['ul']); i=np.frombuffer(b,'<u2' if q['s']==2 else '<u4',q['t'],base+q['i']).reshape(-1,3); vv=np.stack([p[:,0],-p[:,2],p[:,1]],1); i=(i.reshape(-1,2 if part=='t' else (6 if 'spruce' in k else 4),3)[np.random.default_rng(3).random(len(i)//(2 if part=='t' else (6 if 'spruce' in k else 4)))<(1 if part=='t' else .30)].reshape(-1,3)) if part=='l' and len(i)%(6 if 'spruce' in k else 4)==0 else i; ob=mesh(k+part+str(v),vv,i,mat,u); ob.hide_render=True; src.append((k,v,ob))
for a in range(n):
    x,y=rng.uniform(0,Z,2); k=kinds[rng.integers(len(kinds))]; v=rng.integers(2); s=rng.uniform(.7,1.2); r=rng.random()*6.28
    for i in range(-2,3):
        for j in range(-2,3):
            for kk,vv,ob in src:
                if kk==k and vv==v: c=bpy.data.objects.new('c',ob.data); c.location=(x+i*Z,y+j*Z,0); c.scale=(s,)*3; c.rotation_euler=(0,0,r); c.visible_camera=False; sc.collection.objects.link(c)
bpy.ops.mesh.primitive_plane_add(size=Z*4); bpy.context.object.data.materials.append(w)
sc.world.node_tree.nodes['Background'].inputs[1].default_value=0; l=bpy.data.lights.new('s','SUN'); l.energy=3.14159/math.sin(math.radians(el)); l.angle=math.radians(.53); lo=bpy.data.objects.new('s',l); sc.collection.objects.link(lo); e=math.radians(el); a=math.radians(az); dr=np.array([math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),math.sin(e)]); from mathutils import Vector; lo.rotation_euler=Vector(-dr).to_track_quat('-Z','Y').to_euler()
sc.render.film_transparent=False; sc.cycles.transparent_max_bounces=24; N=1024; a=pic(f'/tmp/gobo{sp}.png',Z,Z,N,N,(Z/2,Z/2,30),(0,0,0)); g=np.clip(a[...,0],0,1); print(sp,'light',g.mean()); Image.fromarray((g*255).astype('u1')).convert('RGB').save(f'/root/work/ad-games/drive/art/gobo_{sp}.webp',quality=86,method=6)
