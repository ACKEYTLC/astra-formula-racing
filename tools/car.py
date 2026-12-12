import bpy
from pathlib import Path
folder=Path.cwd()/'model-source'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(folder/'AR27-v06.glb'))
meshes=[obj for obj in bpy.context.scene.objects if obj.type=='MESH']
print('AR-27 meshes',len(meshes),'polygons',sum(len(m.data.polygons) for m in meshes))
assert len(meshes)>35
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'AR27-v06.blend'),compress=True)
