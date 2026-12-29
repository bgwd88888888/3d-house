extends RefCounted
## A row of support points sewn into the lowest seam covers all three fabric layers.
## Fold the bottom third upwards and out when the knees compress against the floor.
const Rig=preload("res://actors/rig.gd")
const GATHER:=[.127,.387,.353,.133]
var tag: String
var sign_: float
var bones:=PackedInt32Array()
var edge:=PackedVector3Array()
var compression:=.0

func _init(panel: String) -> void:
	tag=panel
	sign_=1. if tag.ends_with("R") else -1.

func _bind(rig: Rig) -> void:
	var tip:=5 if tag.begins_with("Lap") else 7
	for i in GATHER.size():
		bones.append(rig.ids[tag+str(tip-GATHER.size()+1+i)])
	var key:="Edge"+tag
	while rig.ids.has(key+str(edge.size())):
		var i: int=rig.ids[key+str(edge.size())]
		edge.append(rig.skeleton.get_bone_rest(i).origin)

func settle(rig: Rig,dt: float,clearance: float) -> void:
	if bones.is_empty(): _bind(rig)
	var sk:=rig.skeleton
	# Clear last frame's correction before testing the free, currently bent skirt.
	for joint in bones:
		sk.set_bone_pose_position(joint,sk.get_bone_rest(joint).origin)
	var tip:=sk.get_bone_global_pose(bones[-1])
	var low:=1.
	for point in edge:
		low=minf(low,(tip*point).y)
	var rise:=clampf(.014-low-clearance,0.,.276)
	compression=maxf(rise,compression*exp(-dt*16.)) if dt<.148 else rise
	if compression<.0001: return
	for i in bones.size():
		var id:=bones[i]
		var parent:=sk.get_bone_global_pose(sk.get_bone_parent(id))
		var flare:=Vector3(.49*sign_,1.,.39 if tag.begins_with("Hem") else -.13)
		var fold: Vector3=flare*compression*GATHER[i]
		sk.set_bone_pose_position(id,sk.get_bone_rest(id).origin+parent.basis.inverse()*fold)
