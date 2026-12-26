import sys; sys.path.insert(0,'/root/bl'); from look import *
clean()
for f in glob.glob('/root/src/g05/*.gltf'): bpy.ops.import_scene.gltf(filepath=f)
mn=[9]*3; mx=[-9]*3
for o in bpy.data.objects:
    if o.type!='MESH': continue
    b=[o.matrix_world@Vector(c) for c in o.bound_box]; lo=[min(v[i] for v in b) for i in range(3)]; hi=[max(v[i] for v in b) for i in range(3)]
    print(o.name, o.parent.name if o.parent else '-', [round(x,2) for x in lo],[round(x,2) for x in hi], [m.name for m in o.data.materials])
bpy.ops.wm.save_as_mainfile(filepath='/root/bl/x5a.blend')
studio('/root/bl/x5a.jpg',(-5.5,-4.5,1.6),(0,0,.8))
