extends Node3D

const Outfit = preload("res://render/outfit.gd")
var skeleton: Skeleton3D
var ids: Dictionary = {}
var pivot: Node3D
var body: Node3D
var arm_rest:={}

func fit(scene: PackedScene) -> void:
	pivot = Node3D.new()
	add_child(pivot)
	body = scene.instantiate()
	pivot.add_child(body)
	Outfit.apply(body)
	skeleton = body.find_children("*","Skeleton3D")[0]
	for i in skeleton.get_bone_count():
		ids[skeleton.get_bone_name(i)] = i
	for side: String in ["L","R"]:
		for joint: String in ["Fore","Hand"]:
			var key:=joint+side
			if ids.has(key):
				arm_rest[key]=Quaternion(skeleton.get_bone_rest(ids[key]).origin.normalized(),Vector3.DOWN)

func pose_arm(side: String,shoulder: Vector3,elbow: Vector3,palm: Quaternion) -> void:
	var upper: Quaternion=arm_rest["Fore"+side]
	var lower: Quaternion=arm_rest["Hand"+side]
	skeleton.set_bone_pose_rotation(ids["Arm"+side],Quaternion.from_euler(shoulder)*upper)
	skeleton.set_bone_pose_rotation(ids["Fore"+side],upper.inverse()*Quaternion.from_euler(elbow)*lower)
	skeleton.set_bone_pose_rotation(ids["Hand"+side],lower.inverse()*palm)

func turn(bone: String, x: float, y: float = 0, z: float = 0) -> void:
	skeleton.set_bone_pose_rotation(ids[bone], Quaternion.from_euler(Vector3(x,y,z)))

func slide(bone: String, offset: Vector3) -> void:
	var i: int = ids[bone]
	skeleton.set_bone_pose_position(i,skeleton.get_bone_rest(i).origin + offset)

func bone_at(bone: String) -> Vector3:
	return skeleton.get_bone_global_pose(ids[bone]).origin

func prop(scene: PackedScene) -> Node3D:
	var node := scene.instantiate() as Node3D
	pivot.add_child(node)
	Outfit.apply(node)
	return node
