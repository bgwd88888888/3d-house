extends RefCounted
## Build repeated scenery in spatial batches. Each zone culls independently.
const Outfit = preload("res://render/outfit.gd")
const Terrain = preload("res://render/terrain.gd")
var library := {}
var meshes := {}
var groups := {}
var detail: Array[GeometryInstance3D] = []

func _packed(key: String) -> PackedScene:
	if not library.has(key):
		library[key] = load("res://assets/landscape/"+key+".glb")
	return library[key]

func place(parent: Node3D,key: String,p: Vector3,angle := 0.0,k := 1.0) -> Node3D:
	var node := _packed(key).instantiate() as Node3D
	parent.add_child(node)
	Outfit.prepare_terrain(node)
	node.position = p
	node.rotation.y = angle
	node.scale = Vector3.ONE*k
	return node

func inscribe(gate: Node3D,place_name: String) -> void:
	for side in [-1.,1.]:
		var script:=Label3D.new()
		script.font=preload("res://assets/ui/ink.ttf")
		script.font_size=120
		script.pixel_size=.0053
		script.text=place_name
		script.modulate=Color("f3c77c")
		script.outline_size=4
		script.outline_modulate=Color("41260f")
		script.double_sided=false
		script.position=Vector3(0.,5.067,.395*side)
		script.rotation.y=0. if side>0 else PI
		script.visibility_range_end=67.
		gate.add_child(script)

func court(parent: Node3D,island: int) -> void:
	var node:=place(parent,"court",Vector3.UP*.003,0,1.098 if island<0 else 1.01)
	for part: MeshInstance3D in node.find_children("*","MeshInstance3D"):
		for i in part.mesh.get_surface_count():
			if part.mesh.surface_get_material(i).resource_name=="disc":
				part.set_surface_override_material(i,Terrain.ritual(island))

func scatter(key: String,p: Vector3,angle: float,size: Vector3) -> void:
	if not meshes.has(key):
		var template := _packed(key).instantiate() as Node3D
		Outfit.prepare_terrain(template)
		var data := []
		for item: MeshInstance3D in template.find_children("*","MeshInstance3D"):
			var tf := item.transform
			var holder := item.get_parent()
			while holder is Node3D:
				tf = holder.transform*tf
				holder = holder.get_parent()
			data.append([item.mesh,tf])
		meshes[key]=data
		template.free()
	if not groups.has(key):
		groups[key] = []
	groups[key].append(Transform3D(Basis(Vector3.UP,angle).scaled_local(size),p))

func flush(parent: Node3D) -> void:
	for key in groups:
		var points: Array = groups[key]
		for desc in meshes[key]:
			var batch := MultiMesh.new()
			batch.transform_format = MultiMesh.TRANSFORM_3D
			batch.mesh = desc[0]
			batch.instance_count = points.size()
			for i in points.size():
				batch.set_instance_transform(i,points[i]*desc[1])
			var node := MultiMeshInstance3D.new()
			node.multimesh = batch
			if key in ["meadow","pine","moss-rock","bamboo","aster","reed","lotus"]:
				node.visibility_range_end = 103 if key in ["pine","moss-rock","bamboo"] else 59
				node.visibility_range_end_margin = 8
				node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				detail.append(node)
			elif key.begins_with("peak") or key.begins_with("karst"):
				node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			else:
				node.visibility_range_end = 252 if key in ["prunus","maple"] else 329
				node.visibility_range_end_margin = 23
			parent.add_child(node)
	groups.clear()

func disk(parent: Node3D,p: Vector3,radius: float,style: String,depth := .09) -> MeshInstance3D:
	var mesh := CylinderMesh.new()
	mesh.height = depth
	mesh.top_radius = radius
	mesh.bottom_radius = radius
	mesh.radial_segments = 84
	var mat := StandardMaterial3D.new()
	Terrain.material(mat,style)
	mat.uv1_triplanar = true
	mat.uv1_scale = Vector3.ONE*.244
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	mesh.material = mat
	var node := MeshInstance3D.new()
	node.mesh = mesh
	node.position = p+Vector3.DOWN*(depth*.5)
	parent.add_child(node)
	return node
