"""Report the geometry and local cross sections of the imported 3D character."""
import sys
from pathlib import Path
import trimesh
import numpy as np

def load(path):
    scene=trimesh.load(path,force="scene",process=False)
    meshes=scene.dump()
    for item in meshes:
        print(item.metadata.get("name"),len(item.faces),"faces",len(item.vertices),"vertices",item.bounds)
        mat=item.visual.material
        for key in ("baseColorTexture","normalTexture","metallicRoughnessTexture","occlusionTexture"):
            texture=getattr(mat,key,None)
            if texture:
                print(key,texture.size)
    return max(meshes,key=lambda part:len(part.faces))

def sections(v):
    for h in np.arange(1.8,0,-.052):
        slab=v[abs(v[:,1]-h)<.011]
        if len(slab)==0:continue
        x=np.sort(slab[:,0])
        groups=np.split(x,np.where(np.diff(x)>.019)[0]+1)
        print("%5.3f height "%h," ".join("%+.3f…%+.3f"%(g.min(),g.max()) for g in groups if len(g)>3),
              " / z %.3f … %.3f"%(slab[:,2].min(),slab[:,2].max()))

if __name__=="__main__":
    piece=load(Path(sys.argv[1]))
    v=piece.vertices.copy()
    v[:,1]-=v[:,1].min()
    v*=1.82/np.ptp(v[:,1])
    sections(v)
