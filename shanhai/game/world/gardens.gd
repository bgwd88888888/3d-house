extends RefCounted
const Map=preload("res://world/atlas.gd")
const Scenery=preload("res://world/props.gd")
const Radiance=preload("res://render/radiance.gd")
const Contact=preload("res://render/occlusion.gd")
const WATER=preload("res://render/lake.gdshader")
const SURFACE=preload("res://assets/materials/noise.webp")
const Grove=preload("res://world/planting.gd")

static func grove(props: Scenery,parent: Node3D,id: int) -> void:
	var r: float=Map.RADII[id]
	for plant in Grove.on_island(id):
		props.scatter(plant[0],plant[1],plant[2],plant[3])
	for patch in Grove.understory(id):
		props.scatter(patch[0],patch[1],patch[2],patch[3])
	if id in [2,6,3]:
		_pond(parent,r*(.792 if id==3 else .748),id==3)
		props.place(parent,"causeway",Vector3.ZERO,0.,r/24.)
	if id in [0,1,2]:
		var step:=4.47 if id==0 else 6.398
		for s in [-1,1]:
			for j in range(3):
				var q:=Vector3(step*s,0,-(4.+j*6.))
				if id==1: q=Vector3(7.021*s,0,13.5+4.1*j)
				if id==2: q=Vector3(13.51*s,0,-8.+8.*j)
				_waylight(parent,q)
	props.flush(parent)
	Contact.foundations(parent,id)
	var leaves:=preload("res://render/windfall.gd").new(id)
	parent.add_child(leaves)
	props.detail.append(leaves)

static func frost(parent: Node3D,radius: float) -> void:
	var annulus:=CylinderMesh.new()
	annulus.top_radius=radius
	annulus.bottom_radius=radius-.27
	annulus.height=.33
	annulus.radial_segments=88
	Radiance.item(parent,annulus,Vector3.DOWN*.173,preload("res://render/terrain.gd").ritual(18))

static func _pond(parent: Node3D,radius: float,fire: bool) -> void:
	var mat:=ShaderMaterial.new()
	mat.shader=WATER
	mat.set_shader_parameter("noise",SURFACE)
	mat.set_shader_parameter("basalt",preload("res://assets/materials/aerial_rocks_01_diff.webp"))
	mat.set_shader_parameter("rough_rock",preload("res://assets/materials/aerial_rocks_01_nor_gl.webp"))
	if fire:
		mat.set_shader_parameter("depths",Color("352221"))
		mat.set_shader_parameter("foam",Color("ff690e"))
		mat.set_shader_parameter("lava",1.)
	var plane:=CylinderMesh.new()
	plane.top_radius=radius
	plane.bottom_radius=radius
	plane.height=.031
	plane.radial_segments=72
	Radiance.item(parent,plane,Vector3(0,-.031,0),mat)

static func _waylight(parent: Node3D,p: Vector3) -> void:
	var lamp:=preload("res://assets/landscape/beacon.glb").instantiate() as Node3D
	preload("res://render/outfit.gd").prepare_terrain(lamp)
	lamp.position=p
	parent.add_child(lamp)
	var shade:=Contact.spot(parent,1.46,1.46,p+Vector3.UP*.036,.62)
	shade.visibility_range_end=49.
	for part: MeshInstance3D in lamp.find_children("*","MeshInstance3D"):
		# A lantern between the chase camera and a dodging rider can hide the whole silhouette.
		part.visibility_range_begin=3.24
		part.visibility_range_begin_margin=.412
		part.visibility_range_fade_mode=GeometryInstance3D.VISIBILITY_RANGE_FADE_SELF
		part.visibility_range_end=93.
		part.visibility_range_end_margin=6.
