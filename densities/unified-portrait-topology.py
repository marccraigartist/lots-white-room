import vtk
from vtk.util.numpy_support import vtk_to_numpy
from collections import defaultdict,Counter
from pathlib import Path
r=vtk.vtkPLYReader();r.SetFileName(str(Path(__file__).resolve().parent/'unified.ply'));r.Update();m=r.GetOutput()
a=vtk_to_numpy(m.GetPolys().GetConnectivityArray()).reshape(-1,3)
edges=Counter();direction=Counter();links=defaultdict(list)
for x,y,z in a:
 x,y,z=map(int,(x,y,z))
 for u,v,w in [(x,y,z),(y,z,x),(z,x,y)]:
  edges[tuple(sorted((u,v)))]+=1;direction[(u,v)]+=1;links[u].append((v,w))
assert all(n==2 for n in edges.values())
assert all(direction[(u,v)]==direction[(v,u)]==1 for u,v in edges)
for v,pairs in links.items():
 g=defaultdict(list)
 for a,b in pairs:g[a].append(b);g[b].append(a)
 assert all(len(q)==2 for q in g.values())
 seen=set();todo=[next(iter(g))]
 while todo:
  q=todo.pop()
  if q not in seen:seen.add(q);todo.extend(g[q])
 assert len(seen)==len(g)
v=m.GetNumberOfPoints();e=len(edges);f=m.GetNumberOfPolys();chi=v-e+f
assert (v,e,f,chi)==(28664,85998,57332,-2)
print('V',v,'E',e,'F',f,'chi',chi,'genus',(2-chi)//2)
