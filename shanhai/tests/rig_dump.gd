extends SceneTree

func _initialize():
	var body = load("res://assets/characters/cloud.glb").instantiate()
	root.add_child(body)
	body.print_tree_pretty()
	var rig = body.find_children("*","Skeleton3D")[0]
	for i in range(rig.get_bone_count()):
		if i<7 or i>43:
			print(i," ",rig.get_bone_name(i)," ",rig.get_bone_global_rest(i).origin)
	var mesh = body.find_children("*","MeshInstance3D")[0].mesh
	for i in range(mesh.get_surface_count()):
		var mat = mesh.surface_get_material(i)
		print(mat.resource_name," ",mat.vertex_color_use_as_albedo)
	quit()
