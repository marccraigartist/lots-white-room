import numpy as np, scipy.ndimage as ndi, vtk, json
from vtk.util.numpy_support import numpy_to_vtk
from pathlib import Path
d=Path(__file__).resolve().parent;n=160
f=np.fromfile(d/'field.bin',dtype=np.uint8).reshape(n,n,n)
cast=(f==2)
structure=ndi.generate_binary_structure(3,1)
assert ndi.label(cast,structure)[1]==1
# Round edges with a continuous scalar field. Choose the strongest candidate
# in this fixed range that preserves one solid connected component and a
# single closed mesh. No detached material is glued in or deleted by hand.
for sigma in (2.4,2.0,1.6,1.2,.8):
 sdf=ndi.gaussian_filter(cast.astype(np.float32),sigma=sigma,mode='constant',cval=0)
 solid=sdf>=.5;count=int(solid.sum());components=ndi.label(solid,structure)[1]
 if components!=1:continue
 im=vtk.vtkImageData();im.SetDimensions(n,n,n);im.SetOrigin(-79.5,-79.5,-79.5)
 im.GetPointData().SetScalars(numpy_to_vtk(sdf.ravel(),deep=True,array_type=vtk.VTK_FLOAT))
 c=vtk.vtkFlyingEdges3D();c.SetInputData(im);c.SetValue(0,.5);c.ComputeNormalsOff();c.Update()
 clean=vtk.vtkCleanPolyData();clean.SetInputConnection(c.GetOutputPort());clean.Update()
 conn=vtk.vtkPolyDataConnectivityFilter();conn.SetInputConnection(clean.GetOutputPort());conn.SetExtractionModeToAllRegions();conn.Update()
 if conn.GetNumberOfExtractedRegions()!=1:continue
 fe=vtk.vtkFeatureEdges();fe.SetInputConnection(clean.GetOutputPort());fe.BoundaryEdgesOn();fe.NonManifoldEdgesOn();fe.FeatureEdgesOff();fe.ManifoldEdgesOff();fe.Update()
 if fe.GetOutput().GetNumberOfCells():continue
 normal=vtk.vtkPolyDataNormals();normal.SetInputConnection(clean.GetOutputPort());normal.SplittingOff();normal.ConsistencyOn();normal.AutoOrientNormalsOn();normal.ComputePointNormalsOn();normal.Update()
 result=normal.GetOutput()
 writer=vtk.vtkPLYWriter();writer.SetFileName(str(d/'unified.ply'));writer.SetInputData(result);writer.SetFileTypeToBinary();writer.Write()
 stats={'sigma':sigma,'raw_volume':int(cast.sum()),'finished_voxel_volume':count,'smoothing_delta':count-int(cast.sum()),'solid_components':components,'mesh_components':conn.GetNumberOfExtractedRegions(),'boundary_or_nonmanifold_edges':fe.GetOutput().GetNumberOfCells(),'vertices':result.GetNumberOfPoints(),'triangles':result.GetNumberOfCells()}
 (d/'finish.json').write_text(json.dumps(stats,indent=2));print(stats);break
else:raise RuntimeError('No connected, closed finish passed')
