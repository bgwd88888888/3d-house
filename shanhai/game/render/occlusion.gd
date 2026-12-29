extends RefCounted
## Ground contact stays visible in direct shade and on devices with shadows off.
const Light=preload("res://render/radiance.gd")
const Map=preload("res://world/atlas.gd")

static func spot(parent: Node3D,wide: float,deep: float,p: Vector3,alpha:=.8) -> MeshInstance3D:
	var mat:=ShaderMaterial.new()
	mat.shader=preload("res://render/contact.gdshader")
	mat.set_shader_parameter("amount",alpha)
	mat.render_priority=-38
	var plane:=PlaneMesh.new()
	plane.size=Vector2(wide,deep)
	return Light.item(parent,plane,p,mat)

static func rider(shade: MeshInstance3D,position: Vector3,stage: int,air: bool,ground: float) -> void:
	var height:=maxf(0.,position.y-ground)
	shade.visible=height<7 and stage!=4
	if not shade.visible: return
	shade.position=Vector3(position.x,ground+.058,position.z)
	shade.scale=Vector3.ONE*(1.+.25*height)
	shade.rotation.x=.191 if absf(position.x)<3.312 and position.z<-19 and position.z>-60 and stage not in [5,6] else 0.
	shade.material_override.set_shader_parameter("amount",(.63 if air else .674)*exp(-.49*height))

static func foundations(parent: Node3D,id: int) -> void:
	var items: Array=[]
	for plant in preload("res://world/planting.gd").on_island(id):
		var p: Vector3=plant[1]
		if Map.horizontal(p).length()>Map.RADII[id]-.82:
			continue
		var size: float=clampf(plant[4]*3.8,2.1,6.)
		items.append([p,size,size,0.])
	for building in Map.LANDMARKS:
		if building[0]!=id: continue
		var p:=Vector3(building[2],0,building[3])
		var yaw:=deg_to_rad(building[4])
		var k: float=building[5]
		match building[1]:
			"tower": items.append([p,14.*k,14.*k,yaw])
			"hall": items.append([p,22.*k,13.*k,yaw])
			"pavilion":
				items.append([p,9.*k,9.*k,yaw])
				for s in [-1.,1.]:
					for t in [-1.,1.]:
						items.append([p+Basis(Vector3.UP,yaw)*Vector3(s,0,t)*1.99*k,1.8*k,1.8*k,0.])
			"gate":
				for s in [-1.,1.]:
					items.append([p+Vector3.RIGHT*s*3.4*k,3.7*k,2.89*k,0.])
	var batch:=MultiMesh.new()
	batch.transform_format=MultiMesh.TRANSFORM_3D
	batch.instance_count=items.size()
	var mesh:=PlaneMesh.new()
	mesh.size=Vector2.ONE
	var mat:=ShaderMaterial.new()
	mat.shader=preload("res://render/contact.gdshader")
	mat.set_shader_parameter("amount",.774)
	mat.render_priority=-40
	mesh.material=mat
	batch.mesh=mesh
	for i in items.size():
		var item: Array=items[i]
		var p: Vector3=item[0]
		p.y=.038
		var axis:=Basis(Vector3.UP,item[3]).scaled_local(Vector3(item[1],1.,item[2]))
		batch.set_instance_transform(i,Transform3D(axis,p))
	var node:=MultiMeshInstance3D.new()
	node.multimesh=batch
	node.visibility_range_end=72.
	node.visibility_range_end_margin=4.
	node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(node)
