"""Smooth the closest skeletal direction on each quantized tree to orient bark."""
import numpy as np,json
from pathlib import Path
from scipy.spatial import cKDTree
root=Path(__file__).resolve().parents[1]
out=root/'art'/'grove'
raw=root/'checks'/'forest'
for i in range(3):
    obj=json.loads((raw/f'tree{i}.json').read_text('utf8'))
    geom=np.load(raw/f'mesh{i}.npz')
    verts=geom['verts']
    face=geom['triangles']
    pts=[];tangent=[];radius=[]
    for sec in obj['sections']:
        a=np.asarray(sec['path'])
        u=np.gradient(a[:,:3],axis=0)
        u/=np.linalg.norm(u,axis=1)[:,None]
        tangent.append(u)
        pts.append(a[:,:3])
        radius.append(a[:,3])
    pts=np.vstack(pts);tangent=np.vstack(tangent);radius=np.concatenate(radius)
    d,j=cKDTree(pts).query(verts,k=18)
    delta=abs(d-radius[j])
    weight=np.exp(-delta/(.009+.064*radius[j]))
    frames=tangent[j]
    moment=np.einsum('ij,ijr,ijs->irs',weight,frames,frames)
    moment/=np.maximum(1.e-14,np.sum(weight,axis=1)[:,None,None])
    values=moment.reshape((len(verts),9))
    total=np.bincount(face.ravel())
    for _ in range(4):
        avg=values[face].mean(1)
        for axis in range(9):
            values[:,axis]=.21*values[:,axis]+.79*np.bincount(face.ravel(),weights=avg[:,axis].repeat(3))/total
    direction=np.linalg.eigh(values.reshape((-1,3,3)))[1][:,:,-1]
    # Rotate each direction per instance before filtering directional weights.
    encoded=np.rint(127*direction).astype('i1')
    (out/f'fibre{i}.bin').write_bytes(encoded.tobytes())
    print(i,encoded.shape)