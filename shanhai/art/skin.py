"""Extract original PBR maps and transfer local rig weights to one continuous surface."""
from pathlib import Path
import numpy as np
import trimesh
from scipy.sparse import coo_matrix, diags
from pygltflib import GLTF2
from mesh import ROOT, norm

FORMS=Path(__file__).resolve().parent/"reference"


def maps(name,tag):
    asset=GLTF2().load(str(FORMS/(name+".glb")))
    raw=asset.binary_blob()
    material=asset.materials[0]
    pbr=material.pbrMetallicRoughness
    for role,item in [("coat",pbr.baseColorTexture),("armor",pbr.metallicRoughnessTexture),("normal",material.normalTexture)]:
        if item is None:
            continue
        src=asset.images[asset.textures[item.index].source]
        view=asset.bufferViews[src.bufferView]
        suffix=".jpg" if src.mimeType=="image/jpeg" else ".png"
        path=ROOT/"materials"/(tag+"_"+role+suffix)
        offset=view.byteOffset or 0
        blob=raw[offset:offset+view.byteLength]
        if not path.exists() or path.read_bytes()!=blob:
            path.write_bytes(blob)
        print(path.name,len(blob))


def surface(name,size,axis=1):
    scene=trimesh.load(FORMS/(name+".glb"),process=False,force="scene")
    mesh=max(scene.dump(),key=lambda m:len(m.vertices))
    mesh.vertices-=.5*(mesh.bounds[0]+mesh.bounds[1])
    mesh.vertices[:,1]-=mesh.bounds[0,1]
    mesh.vertices*=size/mesh.extents[axis]
    return mesh


def falloff(lo,hi,x):
    q=np.clip((x-lo)/(hi-lo),0,1)
    return q*q*(3.-2.*q)


def joints(model,points,goals,tri,steps=3):
    """Smooth weights across UV seams while retaining hard material seams."""
    keys=list(goals)
    assert all(k in model.pivots for k in keys)
    arr=np.maximum(np.array([goals[k] for k in keys]).T,0.)
    assert np.isfinite(arr).all() and np.min(arr.sum(1))>.0001
    arr/=arr.sum(axis=1,keepdims=True)
    if steps:
        _,index=np.unique(np.round(points,5),axis=0,return_inverse=True)
        index=index.ravel()
        n=index.max()+1
        con=coo_matrix((np.ones(len(index)),(index,np.arange(len(index)))),shape=(n,len(index))).tocsr()
        con=diags(1./np.asarray(con.sum(1)).ravel())@con
        edges=index[tri[:,[0,1,1,2,2,0]]].reshape(-1,2)
        mat=coo_matrix((np.ones(len(edges)),edges.T), shape=(n,n)).tocsr()
        mat=mat+mat.T+diags(np.ones(n)*5)
        mat=diags(1./np.asarray(mat.sum(1)).ravel())@mat
        arr=con@arr
        for _ in range(steps):
            arr=mat@arr
        arr=arr[index]
    indices=np.argsort(-arr,axis=1)[:,:4]
    return [{keys[n]:row[n] for n in select if row[n]>.00001} for row,select in zip(arr,indices)]


def continuous_normals(mesh):
    _,idx=np.unique(np.round(mesh.vertices,5),axis=0,return_inverse=True)
    idx=idx.ravel()
    merged=np.zeros((idx.max()+1,3))
    for i in range(3):
        np.add.at(merged,idx[mesh.faces[:,i]],mesh.face_normals*mesh.face_angles[:,i,None])
    return norm(merged)[idx]


def orient(mesh):
    # Fix mirrored islands on the welded topology, then transfer only triangle
    # winding back. The texture atlas still needs its original split vertices.
    v,idx=np.unique(np.round(mesh.vertices,5),axis=0,return_inverse=True)
    faces=idx.ravel()[mesh.faces]
    solid=trimesh.Trimesh(v,faces.copy(),process=False)
    solid.fix_normals(multibody=True)
    flip=np.any(solid.faces!=faces,axis=1)
    mesh.faces[flip]=mesh.faces[flip,::-1]


def connected(mesh,mask):
    from scipy.sparse.csgraph import connected_components
    _,idx=np.unique(np.round(mesh.vertices,5),axis=0,return_inverse=True)
    faces=idx.ravel()[mesh.faces]
    links=faces[mask][:,[0,1,1,2,2,0]].reshape(-1,2)
    count=idx.max()+1
    graph=coo_matrix((np.ones(len(links)),links.T),shape=(count,count))
    _,labels=connected_components(graph,directed=False)
    return mask & (labels[faces[:,0]]==np.bincount(labels).argmax())


def implant(model,mesh,material,weights,mask=None,steps=3):
    v=np.array(mesh.vertices)
    f=mesh.faces
    if mask is not None: f=f[mask]
    uv=mesh.visual.uv.copy()
    uv[:,1]=1.-uv[:,1]
    binding=joints(model,v,weights,f,steps)
    use,faces=np.unique(f.reshape(-1),return_inverse=True)
    normal=continuous_normals(mesh)
    model.parts[material].append((v[use],normal[use],uv[use],np.ones((len(use),3)),faces.reshape(-1,3),[binding[i] for i in use]))
