"""One-pass game-resolution retopology. Keep extra vertices in the face and fingertips."""
import bpy
import bmesh
from pathlib import Path
import sys
import numpy as np

source, destination, budget=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(Path(source).resolve()), merge_vertices=False)
for ob in bpy.context.scene.objects:
    if ob.type!='MESH': continue
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    # Rejoin coincident vertices before decimation. UV chart borders may otherwise
    # be simplified to different triangles and open during a skeletal pose.
    bm=bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000001)
    bm.to_mesh(ob.data)
    bm.free()
    n=len(ob.data.vertices)
    triangles=len(ob.data.polygons)
    if triangles < int(budget): continue
    pos=np.empty(n*3,dtype=np.float32)
    ob.data.vertices.foreach_get('co',pos)
    pos=pos.reshape(-1,3)
    height=(pos[:,2]-np.min(pos[:,2]))/np.ptp(pos[:,2])
    radius=np.abs(pos[:,0]-np.median(pos[:,0]))/np.ptp(pos[:,2])
    face=(height>.81)&(radius<.093)
    hand=(height>.363)&(radius>.39)
    keep=ob.vertex_groups.new(name="Detail")
    keep.add(np.where(~(face|hand))[0].tolist(),1.0,'REPLACE')
    keep.add(np.where(hand & ~face)[0].tolist(),.35,'REPLACE')
    dec=ob.modifiers.new("Retain features",'DECIMATE')
    dec.ratio=int(budget)/triangles
    dec.vertex_group=keep.name
    dec.vertex_group_factor=7.
    dec.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=dec.name)
    if 'Detail' in ob.vertex_groups: ob.vertex_groups.remove(ob.vertex_groups['Detail'])
    print("Retopology",triangles,'->',len(ob.data.polygons))
    ob.select_set(False)
bpy.ops.export_scene.gltf(filepath=str(Path(destination).resolve()),export_format='GLB',export_materials='EXPORT',export_animations=False)
