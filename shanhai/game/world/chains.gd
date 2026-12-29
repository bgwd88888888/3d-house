extends MultiMeshInstance3D
## Suspended iron chains. The link frames alternate on the tangent of a sagging arc.
const Outfit=preload("res://render/outfit.gd")
const LINK=preload("res://assets/characters/link.glb")
const LIMIT:=264
var count:=0

func _init() -> void:
	var template:=LINK.instantiate()
	Outfit.apply(template)
	multimesh=MultiMesh.new()
	multimesh.mesh=template.find_children("*","MeshInstance3D")[0].mesh
	multimesh.transform_format=MultiMesh.TRANSFORM_3D
	multimesh.instance_count=LIMIT
	multimesh.visible_instance_count=0
	cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	custom_aabb=AABB(Vector3(-120,0,-190),Vector3(320,220,370))
	template.free()

func reset() -> void:
	count=0

func _curve(start: Vector3,finish: Vector3,t: float,sag: float) -> Vector3:
	return start.lerp(finish,t)+Vector3.DOWN*(4.*t*(1.-t)*sag)

func drape(start: Vector3,finish: Vector3,clock: float) -> void:
	var span:=start.distance_to(finish)
	var sag:=4.11+1.48*sin(clock*1.7+start.z*.06)
	var links:=mini(62,ceili(span/.91))
	var last:=start
	for i in links:
		if count>=LIMIT: break
		var point:=_curve(start,finish,(i+1.)/links,sag)
		var v:=point-last
		var basis:=Basis.looking_at(v.normalized(),Vector3.RIGHT if absf(v.normalized().y)>.97 else Vector3.UP)
		basis=basis.rotated(v.normalized(),float(i%2)*PI*.5+.33+.19*cos(i*.94+clock))
		multimesh.set_instance_transform(count,Transform3D(basis.scaled_local(Vector3(1.39,1.39,1.46)*v.length()),(last+point)*.5))
		last=point
		count+=1

func publish() -> void:
	multimesh.visible_instance_count=count
