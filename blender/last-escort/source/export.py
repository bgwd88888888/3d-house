"""Bake Blender's evaluated mesh buffers, camera cuts and actor matrices for Metal."""
import sys,struct,json
from pathlib import Path
import numpy as np
import bpy
ROOT=Path(__file__).resolve().parents[1]
cache=Path(sys.argv[-1])
cache.mkdir(exist_ok=True,parents=True)
scene=bpy.context.scene
plan=json.loads((ROOT/'film.json').read_text())
sys.path.insert(0,str(ROOT/'source'))
sys.dont_write_bytecode=True

def field(domain,name,dtype,n):
    b=np.empty((len(domain),n),dtype)
    domain.foreach_get(name,b.ravel())
    return b

def triangles(ob,out):
    mesh=ob.data
    mesh.calc_loop_triangles()
    seg=mesh.loop_triangles
    ix=field(seg,'vertices','i',3)
    normal=field(mesh.corner_normals,'vector','f',3)
    vert=field(mesh.vertices,'co','f',3)
    attrs=np.empty(ix.shape,dtype=[('pos','f',3),('normal','f',3),('mat','u1',4)])
    attrs['pos']=vert[ix]
    attrs['normal']=normal[field(seg,'loops','i',3)]
    colors=np.array([[*(np.array(mat.diffuse_color[:3])**(1/2.2)*255+.45),mat['finish']] for mat in mesh.materials],'u1')
    attrs['mat']=colors[field(seg,'material_index','i',1)]
    out.write(struct.pack('I',attrs.size))
    attrs.tofile(out)

def matrix(out,m):
    np.asarray(m,dtype='f').T.copy().tofile(out)

def textures():
    if not (cache/'sky').exists():
        img=bpy.data.images['Foundry HDR']
        pixels=np.empty(len(img.pixels),dtype='f')
        img.pixels.foreach_get(pixels)
        ar=pixels.reshape(4096,8192,4)[::-1].copy()
        print('Sky',np.percentile(ar[:2048:16,::16,:3],[1,25,50,80,90,99]),np.unravel_index(ar[:,:,0].argmax(),ar.shape[:2]),ar[:2048,:,0].max(),flush=True)
        ar.clip(0,64000).astype('f2').tofile(cache/'sky')
        img=bpy.data.images['Stone']
        pixels=np.empty(len(img.pixels),dtype='f')
        img.pixels.foreach_get(pixels)
        (np.maximum(0,pixels)**(1/2.2)*255).clip(0,255).astype('u1').tofile(cache/'rock')

textures()
from valley import FIRES
(cache/"fires.json").write_text(json.dumps(FIRES))
roots=[bpy.data.objects[k] for k in ('Falcon','Bandit','Raven')]
meshes=[o for o in scene.objects if o.type=='MESH']
with open(cache/'scene','wb') as fp:
    fp.write(struct.pack('II',len(meshes),plan['frames']))
    for ob in meshes:
        triangles(ob,fp)
        print(ob.name,len(ob.data.loop_triangles),flush=True)
    tracks=[]
    for f in range(plan['frames']):
        scene.frame_set(f+1)
        cam=scene.camera
        idx=int(cam.name[:2])-1
        fp.write(struct.pack('Ifff',idx,18/cam.data.lens,0,0))
        matrix(fp,cam.matrix_world)
        for o in meshes:
            matrix(fp,o.matrix_world if not o.hide_render else np.zeros((4,4)))
        tracks.append([np.array(o.matrix_world) for o in roots])
np.save(cache/'actors',np.array(tracks,dtype='f'))
