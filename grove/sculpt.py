"""Generate the ash/maple grove in an isolated Blender process with sdf-sculpt.
Run blender --background --factory-startup --python-exit-code 1 --python grove/sculpt.py -- <sdf-sculpt/scripts> [indices]
All construction coordinates in metres in the game's X,Y(up),Z frame.
"""
from pathlib import Path
import sys,json,random,time,struct,math
import numpy as np
from math import sin,cos,pi
import bpy,bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
args=sys.argv[sys.argv.index('--')+1:]
sys.dont_write_bytecode=True
sys.path.insert(0,args[0])
from sdf_core import sculpt_surface,tapered_sweep,smin
root=Path(__file__).resolve().parents[1]
out=root/'art'/'grove'
out.mkdir(exist_ok=True)
work=root/'checks'/'forest'
work.mkdir(exist_ok=True)
p3=lambda x,y,z:np.array((x,y,z),dtype='f')
up=p3(0,1,0)
def direction(a):
    return p3(cos(a),0,sin(a))
def norm(t):
    return t/max(np.linalg.norm(t),.00001)
def stations(knots,count=4):
    # Local Catmull-Rom interpolation avoids straight joint-to-joint poles.
    a=np.asarray(knots,dtype='f')
    path=[]
    for i in range(len(a)-1):
        p,q,r,s=a[max(0,i-1)],a[i],a[i+1],a[min(len(a)-1,i+2)]
        for j in range(count):
            t=j/count
            path.append(.5*((2*q)+(-p+r)*t+(2*p-5*q+4*r-s)*t*t+(-p+3*q-3*r+s)*t*t*t))
    return np.asarray(path+[a[-1]],dtype='f')
def skeleton(index,seed):
    rng=random.Random(seed);R=rng.uniform
    branches=[];shoots=[]
    def add(name,k,points,n=4):
        pts=stations(points,n)
        assert np.all(pts[:,3]>.012)
        branches.append((name,k,pts))
        return pts
    def finish(pts,rank):
        a=pts[-1,:3];v=norm(a-pts[-3,:3])
        shoots.append([*a,*v,rank])
    def at(path,f):
        t=f*(len(path)-1);j=int(t)
        return path[j,:3]+(path[j+1,:3]-path[j,:3])*(t-j)
    # Each prototype has a different fork height, bend and spread.
    bend=[1.,-1.42,.58][index]
    turn=[0.,1.16,2.59][index]
    spread=[1.,.88,1.16][index]
    main=add('leader',0,[
        (0,-.32,0,.408),(-.038,.043,.025,.372),(-.092*bend,.54,.049,.308),
        (-.087*bend,1.14,-.004,.257),(.048*bend,1.78,-.053,.229),
        (.17*bend,2.24,-.041,.201),(.174*bend,2.74,.071,.168),
        (.088*bend,3.23,.126,.138),(-.122*bend,3.78,.16,.111),
        (-.113*bend,4.20,.055,.087),(.12*bend,4.73,-.045,.058),(.29*bend,5.21,.08,.035),(.39*bend,5.57,.28,.025)],6)
    finish(main,0)
    for i in range(8):
        a=turn+(i+R(-.23,.21))*2*pi/8
        v=direction(a);side=direction(a+pi*.5)
        length=R(.92,1.65);sway=R(-.26,.26);h=R(.63,1.34)
        p=[]
        for r,y,offset,rad in [(0,.84,0,.136),(.14,.54,-.01,.176),(.29,.27,.07,.154),(.47,.129,.35,.117),(.73,.063,.83,.068),(.88,.027,1,.044),(1.06,-.076,.76,.026)]:
            v1=p3(-.07*bend*(1-r),h*y,.03*(1-r))+v*length*r+side*sway*offset
            p.append((*v1,rad*R(.9,1.08)))
        add('root',.105,p)
    # Build primary limbs and secondary leaders. Branch axes start in their
    # parent's interior. Fork directions are correlated but intentionally uneven.
    for i in range(11):
        level=[.312,.364,.405,.444,.489,.526,.572,.63,.679,.75,.82][i]
        a=i*2.39996+turn+R(-.29,.29)
        v=direction(a);side=direction(a+pi*.5)
        origin=at(main,level)
        reach=(2.23-.105*i)*spread*R(.89,1.15)
        rise=(1.61+.55*sin(i*1.59)+.09*i)*R(.89,1.21)
        if i>7:rise*=.69
        curl=R(-.57,.57)
        startR=(.147-.0086*i)*R(.9,1.)
        route=[]
        for t,y,r in [(0,0,1.),(.12,.11,.96),(.235,.32,.82),(.40,.48,.69),(.59,.57,.55),(.81,.74,.39),(.91,.91,.28),(1.,1.,.145)]:
            offset=curl*sin(pi*t)+R(-.085,.085) if t else 0
            pos=origin+v*t*reach+side*offset+up*rise*y
            route.append((*pos,max(.026,startR*r)))
        arm=add('bough',min(.112,startR*.93),route)
        finish(arm,1)
        count=5 if i<6 else 4
        for j in range(count):
            t=.285+j*.137+R(-.025,.025)
            o=at(arm,t)
            branchAngle=a+R(.56,1.43)*(1 if (i+j)%2==0 else -1)
            reach2=R(.47,1.02)*(1.27-.38*t)
            rise2=R(.35,1.14)+(1-t)*.33
            v2=direction(branchAngle);side2=direction(branchAngle+pi/2)
            points=[]
            k2=R(-.14,.12)
            for t2,y2,r2 in [(0,0,.057),(.26,.16,.048),(.51,.4,.035),(.69,.7,.03),(1.,1.,.0238)]:
                pos=o+v2*reach2*t2+up*rise2*y2+side2*k2*sin(t2*pi*1.53)
                points.append((*pos,max(.0238,r2*(1.08-.29*t))))
            leader=add('lateral',.037,points,3)
            finish(leader,2)
            if i<7 and j%2==0 or i>=7 and j==1:
                direction3=direction(branchAngle+R(.72,1.6)*(-1 if i%2 else 1))
                start=at(leader,.51)
                dest=start+direction3*R(.36,.68)+up*R(.26,.62)
                shoot=add('spur',.024,[(*start,.034),(*((start+dest)*.5+up*R(-.13,.07)),.027),(*dest,.023)],3)
                finish(shoot,3)
    # Keep a natural negative space between boughs. Drop a lateral if it
    # would pierce another crown after separating from the parent trunk.
    retained=[];endpoints=[];skipped=[]
    all_segments=np.empty((0,4),dtype='f')
    def clearance(p):
        diff=p[:,None,:3]-all_segments[None,:,:3]
        return (np.sqrt(np.sum(diff**2,axis=2))-p[:,None,3]-all_segments[None,:,3]).min(axis=1)
    for name,k,p in branches:
        if name in ('lateral','spur','bough'):
            dense=np.repeat(p[:-1],6,axis=0)+np.repeat(np.diff(p,axis=0),6,axis=0)*np.tile(np.arange(6,dtype='f')[:,None]/6,(len(p)-1,1))
            gap=clearance(np.vstack((dense,p[-1])))
            if gap[0]>.012 or gap[-1]<.055 or np.any(gap[np.argmax(gap>.05):]<.029) and np.any(gap>.05):
                skipped.append(name);continue
        retained.append((name,k,p))
        all_segments=np.vstack((all_segments,p))
        if name!='root':
            endpoints.append(next(v for v in shoots if np.linalg.norm(v[:3]-p[-1,:3])<1.e-5))
    print(seed,'shoots',len(endpoints),flush=True)
    return retained,np.asarray(endpoints,dtype='f')

def sculpt(idx,branches,step,budget):
    pts=np.concatenate([p for name,k,p in branches])
    bounds=tuple((float(np.min(pts[:,i]-pts[:,3]))-.245,float(np.max(pts[:,i]+pts[:,3]))+.245) for i in range(3))
    def field(x,y,z):
        axes=[a.ravel() for a in [x,y,z]]
        vol=np.full([len(a) for a in axes],.25,dtype=np.float32)
        print('field',idx,vol.shape,round(vol.size*4/1048576,1),'MiB',flush=True)
        for name,k,p in branches:
            band=max(.089,1.25*k+.052)
            rng=tuple(slice(np.searchsorted(a,np.min(p[:,i]-p[:,3])-band),
                            np.searchsorted(a,np.max(p[:,i]+p[:,3])+band)) for i,a in enumerate(axes))
            grid=tuple(a[g] for a,g in zip(axes,rng))
            branch=tapered_sweep(grid,p,band)
            # Lobar growth and twisting cambium concentrated at the buttress.
            if name=='leader':
                xx,yy,zz=np.ix_(*grid)
                theta=np.arctan2(zz-.036*np.cos(yy*3.),xx+.053*np.sin(yy*2.8))
                fluting=.48*np.cos(theta*7-yy*.93)+.31*np.sin(theta*11+yy*1.34)+.16*np.cos(theta*16-yy*2.4)
                branch+=np.maximum(.006,.042-.011*yy)*fluting*np.clip((4.1-yy)*.8,0,1)
            if name in ('leader','bough','root'):
                xx,yy,zz=np.ix_(*grid)
                amp=.0078 if name=='leader' else .0046
                grain=np.sin((7.26*xx+6.3*yy+11.*zz))*np.cos(14.28*zz+4.8*yy)+.59*np.sin(21.2*xx-13.8*yy)*np.cos(19.3*zz+5.1*yy)
                branch+=amp*grain
            vol[rng]=smin(vol[rng],branch,k)
        return vol
    return sculpt_surface(field,bounds,step,budget,min_island=100)

def audit(P,F,shoots):
    m=bmesh.new()
    verts=[m.verts.new(pt) for pt in P]
    m.verts.index_update()
    for face in F:m.faces.new([verts[int(i)] for i in face])
    m.normal_update();m.faces.index_update()
    nonmanifold=sum(not v.is_manifold for v in m.verts)
    badedges=sum(not e.is_manifold or not e.is_contiguous for e in m.edges)
    volume=m.calc_volume(signed=True)
    area=min(t.calc_area() for t in m.faces)
    seen=set([verts[0]]);queue=list(seen)
    while queue:
        v=queue.pop()
        for e in v.link_edges:
            other=e.other_vert(v)
            if other not in seen:queue.append(other);seen.add(other)
    tree=BVHTree.FromBMesh(m)
    collisions=[(a,b) for a,b in tree.overlap(tree) if a<b and set(F[a]).isdisjoint(F[b])]
    kd=KDTree(len(verts))
    for i,v in enumerate(verts):kd.insert(v.co,i)
    kd.balance()
    deviation=max(kd.find(Vector(p[:3]))[2] for p in shoots)
    result=dict(vertices=len(verts),triangles=len(F),nonmanifold_vertices=nonmanifold,invalid_edges=badedges,minimum_area=area,
       volume=volume,disconnected_vertices=len(verts)-len(seen),self_intersections=len(collisions),
       tip_test_count=len(shoots),max_tip_error_m=deviation,euler=len(verts)-len(m.edges)+len(F))
    m.free()
    print('audit',result,flush=True)
    assert not (nonmanifold or badedges or collisions or result['disconnected_vertices'])
    assert area>1e-9 and volume>0 and deviation<.061
    return result

def clean(smooth,faces):
    # After the core separates pinches, a microscopic closed remnant can
    # end up disconnected. Resolve by flood-fill from the root, then re-audit.
    links=[set() for p in smooth]
    for f in faces:
        for v in f:links[v].update(f)
    seen=set();queue=[min(range(len(smooth)),key=lambda j:smooth[j][0].y)]
    while queue:
        v=queue.pop()
        if v in seen:continue
        seen.add(v);queue.extend(links[v]-seen)
    lost=len(smooth)-len(seen)
    if lost:
        print('disconnected residue removed',lost,flush=True)
        assert lost<22
        ids=sorted(seen);remap={v:i for i,v in enumerate(ids)}
        smooth=[smooth[i] for i in ids];faces=[[remap[v] for v in f] for f in faces if f[0] in seen]
    return smooth,faces,lost

def run(idx):
    tick=time.time()
    seed=[707,670,551][idx]
    step=[.0165,.0178,.0183][idx]
    branches,shoots=skeleton(idx,seed)
    smooth,faces=sculpt(idx,branches,step,39000 if idx==0 else 32000)
    smooth,faces,lost=clean(smooth,faces)
    points=np.array([list(p) for p,n in smooth],dtype='f')
    normals=np.array([list(n) for p,n in smooth],dtype='f')
    faces=np.asarray(faces,dtype=np.int32)
    report=audit(points,faces,shoots)
    report['tiny_residue_vertices_removed']=lost
    report['step_m']=step
    report['seed']=seed
    assert report['euler']==2
    report['radii_m']={'base':.372,'terminal_min':.023}
    report['sections']=[dict(type=name,k=round(k,5),path=np.round(p.astype('d'),5).tolist()) for name,k,p in branches]
    report['elapsed']=round(time.time()-tick,2)
    print('model',idx,'elapsed',report['elapsed'],flush=True)
    (work/f'tree{idx}.json').write_text(json.dumps(report,indent=1),'utf8')
    np.savez_compressed(work/f'mesh{idx}.npz',verts=points,normals=normals,triangles=faces,tips=shoots)
    # Quantized game copy, with hemisphere occlusion baked from the finished mesh.
    pq=np.rint(points*4096).astype('<i2')
    pv=pq.astype('f')/4096
    F=faces.astype('<u2')
    tree=BVHTree.FromPolygons(pv,faces.tolist(),all_triangles=True)
    directions=[Vector((cos(i*2.39996)*math.sqrt(1-y*y),y,sin(i*2.39996)*math.sqrt(1-y*y))) for i,y in enumerate(np.linspace(-.978,.978,44))]
    ao=[]
    for xyz,n in zip(pv,normals):
        N=Vector(n);origin=Vector(xyz)+N*.004
        total=vis=0
        for d in directions:
            c=N.dot(d)
            if c<=0:continue
            total+=c
            hit=tree.ray_cast(origin,d,1.28)[3]
            vis+=c*(min(1.,hit/1.28)**.68 if hit!=None else 1.)
        ao.append(vis/total)
    ao=np.asarray(ao,dtype='f')
    for _ in range(3):
        weight=ao[faces].mean(1)
        ao=ao*.25+.75*np.bincount(faces.ravel(),weights=np.repeat(weight,3))/np.bincount(faces.ravel())
    n8=np.rint(normals*127).astype('i1')
    attributes=np.concatenate([n8.view('u1'),np.rint(ao*255).astype('u1')[:,None]],axis=1)
    blob=struct.pack('<4I',0x53444635,len(points),len(F),len(shoots))+pq.tobytes()+attributes.tobytes()+F.tobytes()+shoots.astype('<f4').tobytes()
    file=out/f'acer{idx}.bin';file.write_bytes(blob)
    raw=file.read_bytes()
    assert raw==blob
    pRead=np.frombuffer(raw,dtype='<i2',offset=16,count=len(pq)*3).reshape(-1,3).astype('f')/4096
    fRead=np.frombuffer(raw,dtype='<u2',offset=16+10*len(pq),count=F.size).reshape(-1,3)
    assert np.all(fRead==F) and np.max(abs(pRead-points))<.00013
    report['quantized']=audit(pRead,fRead,shoots)
    (root/'grove'/f'audit{idx}.json').write_text(json.dumps({k:v for k,v in report.items() if k!='sections'},indent=2),'utf8')
    me=bpy.data.meshes.new('Acer %02d'%idx)
    me.from_pydata([(x,-z,y) for x,y,z in points],[],faces.tolist());me.update()
    assert not me.validate()
    for poly in me.polygons:poly.use_smooth=True
    obj=bpy.data.objects.new(me.name,me)
    bpy.context.scene.collection.objects.link(obj)
    obj.location.x=idx*7.5
    return obj

if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    selected=[int(x) for x in args[1:]] or list(range(3))
    for idx in selected:run(idx)
    if len(selected)==3:
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(root/'grove'/'Acer.blend'))
        bpy.ops.export_scene.gltf(filepath=str(root/'grove'/'Acer.glb'),export_format='GLB',export_animations=False)