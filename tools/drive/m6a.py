import sys; sys.path.insert(0,'/root/bl'); from look import *
import re
clean()
src='/root/src/pbrt-v4-scenes/bmw-m6/'; cur=None; mats={}; stack=[]
for line in open(src+'bmw-m6.pbrt'):
    l=line.strip()
    if l.startswith('NamedMaterial'): cur=re.findall('"([^"]+)"',l)[0]
    m=re.search(r'"string filename"\s*\[?\s*"(geometry/[^"]+)"',l) or re.search(r'"(geometry/[^"]+\.ply)"',l)
    if m:
        bpy.ops.wm.ply_import(filepath=src+m.group(1)); o=bpy.context.object; o.name=(cur or 'x')+'_'+m.group(1)[-9:-4]
        if cur not in mats: mats[cur]=bpy.data.materials.new(cur); mats[cur].use_nodes=True
        o.data.materials.clear(); o.data.materials.append(mats[cur])
        b=[Vector(c) for c in o.bound_box]; print(o.name,len(o.data.polygons),[round(min(v[i] for v in b),2) for i in range(3)],[round(max(v[i] for v in b),2) for i in range(3)])
bpy.ops.wm.save_as_mainfile(filepath='/root/bl/m6a.blend')
