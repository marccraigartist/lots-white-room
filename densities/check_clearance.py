import json,base64,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
total=0;viol=0;minimum=1e9
for zone in ('hand','arm','neck','ear','head'):
 d=json.load(open('human-'+zone+'.json'));m=d['mesh'];p=np.frombuffer(base64.b64decode(m['p']),dtype=np.int16).reshape(-1,3)/5000;i=np.frombuffer(base64.b64decode(m['i']),dtype=np.uint32 if m['index32'] else np.uint16).reshape(-1,3)
 bh=BVHTree.FromPolygons([Vector(x) for x in p],i.tolist(),all_triangles=True)
 pts=json.load(open('audit-points-'+zone+'.json'));bad=0;mn=1e9
 for pp in pts:
  v=Vector(pp);a,n,_,dist=bh.find_nearest(v)
  sd=dist if (v-a).dot(n)>=0 else -dist
  if sd<0:bad+=1
  mn=min(mn,sd)
 total+=len(pts);viol+=bad;minimum=min(minimum,mn)
 print('DIRECT',zone,len(pts),bad,mn,flush=True)
print('TOTAL',total,viol,minimum,flush=True)
