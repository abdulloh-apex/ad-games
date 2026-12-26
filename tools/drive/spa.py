import sys; sys.path.insert(0,'/root/bl'); from look import *
import re
clean(); src='/root/m/sp/'; cur=None; mats={}
for line in open('/root/m/spgeo.pbrt'):
    l=line.strip()
    if l.startswith('NamedMaterial'): cur=re.findall('"([^"]+)"',l)[0].replace('_phong_SG','').replace('_SG','')
    m=re.search(r'"(geometry/[^"]+\.ply)"',l)
    if m and 'Plane' not in m.group(1):
        bpy.ops.wm.ply_import(filepath=src+m.group(1)); o=bpy.context.object; o.name=cur
        if cur not in mats: mats[cur]=bpy.data.materials.new(cur)
        o.data.materials.clear(); o.data.materials.append(mats[cur]); a=np.empty(len(o.data.vertices)*3,'f') if 0 else None
        b=[Vector(c) for c in o.bound_box]; print(o.name.ljust(26),str(len(o.data.polygons)).rjust(8),[round(min(v[i] for v in b),2) for i in range(3)],[round(max(v[i] for v in b),2) for i in range(3)])
bpy.ops.wm.save_as_mainfile(filepath='/root/bl/gta.blend')
