import bpy,bmesh, math, json, base64, os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from collections import defaultdict

# Source: MakeHuman hm08 CC0. Keep only human skin, not internal rig/helper geometry.
vs=[];uv=[];fs=[];groups=defaultdict(set);g=''
for line in open('mh-source.obj'):
    if line.startswith('v '):vs.append(tuple(map(float,line.split()[1:4])))
    elif line.startswith('vt '):uv.append(tuple(map(float,line.split()[1:3])))
    elif line.startswith('g '):g=line.split()[1]
    elif line.startswith('f '):
        face=[tuple(int(q)-1 for q in p.split('/')[:2]) for p in line.split()[1:]]
        if g=='body':fs.append(face)
        else:groups[g].update(p[0] for p in face)
j={k:np.mean([vs[i] for i in v],axis=0) for k,v in groups.items() if v}
used=sorted(set(i for f in fs for i,t in f));remap={x:i for i,x in enumerate(used)}
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
mesh=bpy.data.meshes.new('MakeHuman body');mesh.from_pydata([vs[i] for i in used],[],[[remap[i] for i,t in f] for f in fs]);mesh.update()
layer=mesh.uv_layers.new(name='UV')
for p,f in zip(mesh.polygons,fs):
    for li,(_,ti) in zip(p.loop_indices,f):layer.data[li].uv=uv[ti]
ob=bpy.data.objects.new('Anatomy',mesh);bpy.context.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob;ob.select_set(True)
mod=ob.modifiers.new('Smooth anatomical surface','SUBSURF');mod.levels=1;mod.render_levels=1
bpy.ops.object.modifier_apply(modifier=mod.name)
print('SOURCE',len(ob.data.vertices),len(ob.data.polygons),flush=True)
def unit(v):return v/np.linalg.norm(v)
def joint(n):return j['joint-l-'+n]
w,el,sh=joint('hand'),joint('elbow'),joint('shoulder')
mf=joint('finger-3-4');ix=joint('finger-2-1');lt=joint('finger-5-1')
hy=unit(mf-w);hx0=lt-ix;hx=unit(hx0-np.dot(hx0,hy)*hy);hz=np.cross(hx,hy)
ay=unit(sh-w);az0=np.array([0.,0.,1.]);az=unit(az0-np.dot(az0,ay)*ay);ax=np.cross(ay,az)
headM=np.eye(3)*1.38; headO=np.array([0,6.65,.48])
fore=unit(w-el)
def data_config(zone):
    if zone=='hand':
        return np.stack([hx,hy,hz])*2.20,w+hy*.45,[(w-fore*.92,fore),(np.array([3.15,0,0]),np.array([1.,0,0]))],.044,.84
    if zone=='arm':
        return np.stack([ax,ay,az])*1.30,(sh+w)*.5,[(np.array([1.65,0,0]),np.array([1.,0,0])),(sh+unit(sh-el)*.05,unit(el-sh))],.055,1.18
    cut=4.68 if zone=='neck' else 5.80
    return headM,headO,[(np.array([0.,cut,0.]),np.array([0.,1.,0.]))],.052 if zone=='neck' else .043,1.18 if zone!='ear' else .64

# Occupancy on a closed, cropped surface. The same triangles are rendered and sampled.
def crop(zone,M,O,planes):
    bm=bmesh.new();bm.from_mesh(ob.data)
    uv_layer=bm.loops.layers.uv.active
    for co,no in planes:
        bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.00001,plane_co=Vector(co),plane_no=Vector(no),clear_inner=True,clear_outer=False)
        bound=[e for e in bm.edges if e.is_boundary]
        if bound:
            ret=bmesh.ops.holes_fill(bm,edges=bound,sides=0)
            for f in ret['faces']:
                f.material_index=1
                # skin color on a cut section is rendered untextured.
    # retain largest connected component
    unseen=set(bm.verts);comps=[]
    while unseen:
        start=unseen.pop();stack=[start];comp=[start]
        while stack:
            v=stack.pop()
            for e in v.link_edges:
                u=e.other_vert(v)
                if u in unseen:unseen.remove(u);stack.append(u);comp.append(u)
        comps.append(comp)
    for comp in comps:
        if comp is not max(comps,key=len):bmesh.ops.delete(bm,geom=comp,context='VERTS')
    for v in bm.verts:v.co=Vector(M@(np.array(v.co)-O))
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.normal_update()
    bm.verts.ensure_lookup_table();bm.verts.index_update()
    bm.faces.ensure_lookup_table();bm.faces.index_update()
    print(zone,'verts',len(bm.verts),'tri',len(bm.faces),'boundary',sum(e.is_boundary for e in bm.edges),'nonmanifold',sum(not e.is_manifold for e in bm.edges),flush=True)
    return bm

def pack(a,kind):
    return base64.b64encode(np.asarray(a,dtype=kind).tobytes()).decode('ascii')
# Agent guides specify anatomical regions, not jewellery shapes. Samples project to actual skin.
def guides(zone,M,O,bvh):
    def P(v):return M@(np.asarray(v)-O)
    def cap(name,a,b,r,lo=.08,hi=.91):return dict(id=name,kind='capsule',a=P(a).tolist(),b=P(b).tolist(),r=float(r*np.linalg.norm(M[0])),minT=lo,maxT=hi)
    def ell(name,c,r,lo=.10,hi=.90):return dict(id=name,kind='ellipsoid',center=P(c).tolist(),r=(np.asarray(r)*np.linalg.norm(M[0])).tolist(),minT=lo,maxT=hi)
    if zone=='hand':
        out=[cap('distal forearm',w-fore*.84,w,.24),cap('palm',w,joint('finger-3-1'),.31)]
        for n,label in [(2,'index'),(3,'middle'),(4,'ring'),(5,'little')]:
            out += [cap(label+' finger proximal',joint(f'finger-{n}-1'),joint(f'finger-{n}-2'),.12),cap(label+' finger middle and distal',joint(f'finger-{n}-2'),joint(f'finger-{n}-4'),.105)]
        out += [cap('thumb proximal',joint('finger-1-1'),joint('finger-1-2'),.13),cap('thumb distal',joint('finger-1-2'),joint('finger-1-4'),.11)]
        return out
    if zone=='arm':
        mid=(el+w)*.5
        return [cap('upper arm proximal',sh*.82+el*.18,(sh+el)*.5,.35),cap('upper arm distal',(sh+el)*.5,el,.29),cap('elbow',el+unit(sh-el)*.21,el+unit(w-el)*.19,.25),cap('forearm proximal',el,mid,.26),cap('forearm distal',mid,w,.20),cap('wrist',w-fore*.12,w+fore*.12,.19)]
    if zone=='neck':
        return [cap('lower neck',[0,5.01,.18],[0,5.68,.22],.45),cap('upper neck',[0,5.68,.22],[0,6.17,.27],.45),cap('left collarbone',[.25,5.38,.34],[1.27,5.09,.30],.32),cap('right collarbone',[-.25,5.38,.34],[-1.27,5.09,.30],.32)]
    if zone=='head':
        return [ell('upper cranium',[0,7.27,.33],[.78,1.10,.78],.55,.95),ell('forehead and temples',[0,7.35,.47],[.74,.85,.73],.52,.83)]
    # The real ear: vertical axes of cartilage and lobe, from actual mesh coordinates.
    return [cap('outer pinna',[.71,6.91,.31],[.78,7.53,.36],.16),cap('ear lobe',[.72,6.80,.33],[.75,7.04,.33],.115),cap('helix and concha',[.73,7.06,.32],[.77,7.46,.30],.15)]

def make_zone(zone):
    M,O,planes,step,scale=data_config(zone)
    bm=crop(zone,M,O,planes)
    v=[tuple(v.co) for v in bm.verts]; f=[tuple(v.index for v in f.verts) for f in bm.faces]
    bvh=BVHTree.FromPolygons([Vector(p) for p in v],f,all_triangles=True)
    # render indexed mesh, splitting vertices at UV seams; per-vertex smooth normals.
    # Caps are assigned neutral material and not active skin.
    uv_layer=bm.loops.layers.uv.active; uniq={};pos=[];ns=[];tex=[];idx=[];mats=[]
    for face in bm.faces:
        for l in face.loops:
            uvv=l[uv_layer].uv
            key=(l.vert.index,round(uvv.x,5),round(uvv.y,5),face.material_index)
            if key not in uniq:
                uniq[key]=len(pos);pos.append(tuple(l.vert.co));ns.append(tuple(l.vert.normal if not face.material_index else face.normal));tex.append(tuple(uvv));mats.append(face.material_index)
            idx.append(uniq[key])
    vv=np.array(v); mn=vv.min(0);mx=vv.max(0)
    pad=.75;lo=mn-pad; dims=np.ceil((mx+pad-lo)/step).astype(int)+1
    n=int(np.prod(dims)); grid=np.empty(n,dtype=np.uint8)
    X,Y,Z=dims;u=0
    for iz in range(Z):
        zz=lo[2]+iz*step
        for iy in range(Y):
            yy=lo[1]+iy*step
            for ix in range(X):
                p=Vector((lo[0]+ix*step,yy,zz));a,no,_,d=bvh.find_nearest(p)
                sign=1 if (p-a).dot(no)>=0 else -1
                s=sign*d
                grid[u]=max(0,min(255,round(s/.006)+128));u+=1
    # Surface intersections grid for anatomical coordinates (ray nearest in actual mesh).
    gg=guides(zone,M,O,bvh)
    for g in gg:
        if g['kind']=='capsule':
            a,b=np.array(g['a']),np.array(g['b']); d=unit(b-a)
            s=unit(np.cross(d,np.array([1,0,0]) if abs(d[2])>.91 else np.array([0,0,1])))
            n=unit(np.cross(d,s))
        else:c,r=np.array(g['center']),np.array(g['r'])
        pp=[];nn=[]
        for ti in range(25):
            t=ti/24
            for ai in range(48):
                ang=ai*2*math.pi/48
                if g['kind']=='capsule':
                    o=a+(b-a)*t;vec=s*math.cos(ang)+n*math.sin(ang);target=o+vec*g['r']
                else:
                    phi=(t-.5)*math.pi*.94;vec=np.array([math.cos(phi)*math.cos(ang),math.sin(phi),math.cos(phi)*math.sin(ang)]);o=c;target=o+vec*r
                # Aim at the anatomical surface near the guide. Use true ray hit if the guide centre lies in skin.
                oV=Vector(o);dv=Vector(unit(target-o));hit,normal,_,dist=bvh.ray_cast(oV,dv, max(.22,float(np.linalg.norm(target-o))*2.0))
                a0,n0,_,dd=bvh.find_nearest(Vector(target))
                if hit is not None and dist>0.015 and (hit-Vector(target)).length < max(.18,dd*1.7):
                    p0=hit;no=normal
                else:p0=a0;no=n0
                pp.extend(p0);nn.extend(no)
        g['p']=pack(np.round(np.array(pp)*5000),'int16');g['n']=pack(np.round(np.array(nn)*127),'int8')
    # eye centres + helper-derived radii; eyes are visible context not working guides.
    eyes=[]
    if zone in ('neck','head','ear'):
        for side in ['l','r']:
            points=np.array([vs[i] for i in groups['helper-'+side+'-eye']]); center=points.mean(0)
            rr=np.mean(np.linalg.norm(points-center,axis=1)); eyes.append({'c':(M@(center-O)).tolist(),'r':float(rr*np.linalg.norm(M[0]))})
    out=dict(zone=zone,mesh=dict(p=pack(np.round(np.array(pos)*5000),'int16'),n=pack(np.round(np.array(ns)*127),'int8'),uv=pack(np.round(np.array(tex)*65535),'uint16'),i=pack(idx,'uint16' if len(pos)<65536 else 'uint32'),index32=len(pos)>=65536,cap=pack(mats,'uint8')),grid=dict(lo=lo.tolist(),dims=dims.tolist(),step=step,values=pack(grid,'uint8'),unit=.006),guides=gg,eyes=eyes,bbox=[mn.tolist(),mx.tolist()],scale=scale)
    with open('human-'+zone+'.json','w') as file:json.dump(out,file,separators=(',',':'))
    print(zone,'mesh',len(pos),'indices',len(idx),'grid',n,'size',os.path.getsize('human-'+zone+'.json'),'bbox',mn,mx,flush=True)
    bm.free()
for zone in ('hand','arm','neck','ear','head'):make_zone(zone)
