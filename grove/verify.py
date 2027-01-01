"""Blender headless round trip check on all three SDF tree prototypes."""
import bpy,bmesh,json,sys
from pathlib import Path
from mathutils.bvhtree import BVHTree
here=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(here/'Acer.glb'))
models=[ob for ob in bpy.context.scene.objects if ob.type=='MESH']
assert len(models)==3
for idx,ob in enumerate(sorted(models,key=lambda ob:ob.name)):
    m=bmesh.new()
    m.from_mesh(ob.data);m.normal_update();m.faces.index_update()
    n=len(m.verts);f=len(m.faces);e=len(m.edges)
    info=json.loads((here/f'audit{idx}.json').read_text('utf8'))
    assert n==info['vertices'] and f==info['triangles']
    assert n-e+f==2
    assert all(e.is_manifold and e.is_contiguous for e in m.edges)
    assert all(v.is_manifold for v in m.verts)
    assert all(poly.calc_area()>1e-9 for poly in m.faces)
    bvh=BVHTree.FromBMesh(m)
    m.faces.ensure_lookup_table()
    assert not any(a<b and set(m.faces[a].verts).isdisjoint(m.faces[b].verts) for a,b in bvh.overlap(bvh))
    assert m.calc_volume(signed=True)>0
    print('Round-trip PASS',ob.name,n,f)
    m.free()