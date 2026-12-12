"""Build original low-poly branch clusters and bake two transparent tree angles in Blender."""
import bpy, math, random, os
from mathutils import Vector
from pathlib import Path
root=Path.cwd()
src=root/'model-source'
random.seed(56)
rnd=random.uniform
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.render.use_stamp_filename=False
scene.cycles.samples=5
scene.cycles.use_denoising=True
scene.cycles.max_bounces=2
scene.cycles.transparent_max_bounces=24
scene.render.resolution_percentage=100
scene.render.resolution_x=720
scene.render.resolution_y=1280
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.world=bpy.data.worlds.new('Overcast')
scene.world.color=(.68,.76,.84)
scene.view_settings.view_transform='AgX'
scene.view_settings.exposure=.75
def material(name,base,alpha=None):
 m=bpy.data.materials.new(name)
 m.use_nodes=True
 tree=m.node_tree
 bsdf=tree.nodes.get('Principled BSDF')
 bsdf.inputs['Roughness'].default_value=.76
 for tex,inp in [(base,'Base Color'),(alpha,'Alpha')]:
  if not tex:continue
  n=tree.nodes.new('ShaderNodeTexImage')
  n.image=bpy.data.images.load(str(src/(tex+'.jpg')))
  if inp=='Alpha':n.image.colorspace_settings.name='Non-Color'
  tree.links.new(n.outputs['Color'],bsdf.inputs[inp])
 return m
bark=material('Pine bark','bark_diff')
leaf=material('Pine needles','twig_diff','twig_alpha')
bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=.23,radius2=.027,depth=14.35,location=(0,0,7.175))
trunk=bpy.context.object
trunk.data.materials.append(bark)
verts=[];faces=[];uv=[];mats=[]
def quad(a,b,c,d,branch=False):
 k=len(verts);verts.extend((a,b,c,d));faces.append((k,k+1,k+2,k+3))
 uv.extend(((0,0),(1,0),(1,1),(0,1)) if branch else ((.029,.556),(.216,.556),(.216,.974),(.029,.974)))
 mats.append(0 if branch else 1)
Z=Vector((0,0,1))
def branch(a,b,r):
 n=(b-a).normalized()
 axis=n.cross(Z).normalized();other=n.cross(axis)
 v=[axis*math.cos(j*math.pi/2)+other*math.sin(j*math.pi/2) for j in range(4)]
 for j in range(4):quad(a+v[j]*r,a+v[j-1]*r,b+v[j-1]*r*.3,b+v[j]*r*.3,True)
def twig(pos,v,width,size):
 a=v.normalized()*size
 b=width.normalized()*.232*size
 quad(pos-b,pos+b,pos+a+b,pos+a-b)
for tier in range(44):
 h=2.32+tier*.278
 fraction=tier/44
 for side in range(random.randint(5,8)):
  angle=tier*1.33+side*.988+rnd(-.23,.23)
  direct=Vector((math.cos(angle),math.sin(angle),0))
  cross=direct.cross(Z)
  length=(.19+2.82*(1-fraction)**.72)*rnd(.62,1.09)
  foot=Z*(h+rnd(-.211,.212))
  slope=rnd(-.285,.02)+fraction*.45
  end=foot+direct*length+Z*(length*slope)
  branch(foot,end,.033*(1-fraction*.73))
  for j in range(int(length*6)+5):
   u=(j+1)/(int(length*6)+5)
   a=foot.lerp(end,u)
   arm=direct*.54+cross*rnd(.61,1.3)*(-1 if j%2 else 1)+Z*rnd(-.27,.21)
   extent=(.12+.29*(1-u)+.06*length)*rnd(.75,1.3)
   b=a+extent*arm
   branch(a,b,.014)
   for k in range(7):
    p=a.lerp(b,k/7)
    scale=rnd(.205,.494)*(1-.43*fraction)
    tangent=arm*.72+direct*rnd(-.33,.47)+cross*rnd(-.7,.59)+Z*rnd(.02,1.11)
    twig(p,tangent,Z.cross(tangent),scale)
    twig(p,tangent,tangent.cross(Z.cross(tangent)),scale)
  for j in range(10):
   twig(end,direct+cross*rnd(-1,1)+Z*rnd(.1,1.31),cross+Z*rnd(-1,1),rnd(.18,.5))
mesh=bpy.data.meshes.new('Needle clusters')
mesh.from_pydata(verts,[],faces)
mesh.materials.append(bark);mesh.materials.append(leaf)
mesh.polygons.foreach_set('material_index',mats)
layer=mesh.uv_layers.new()
layer.data.foreach_set('uv',[k for pair in uv for k in pair])
obj=bpy.data.objects.new('Pine canopy',mesh)
scene.collection.objects.link(obj)
bpy.ops.object.light_add(type='SUN',location=(10,-5,12))
sun=bpy.context.object;sun.data.energy=3.2;sun.data.angle=.25
sun.rotation_euler=(.62,.71,.12)
bpy.ops.object.camera_add(location=(0,-23,7.5),rotation=(math.pi/2,0,0))
cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=15.55
scene.camera=cam
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(src/'RidgePine.blend'),compress=True)
for i in range(2):
 obj.rotation_euler.z=1.32*i
 scene.render.filepath=str(root/'assets'/('ridge_pine_%d.png'%i))
 bpy.ops.render.render(write_still=True)
