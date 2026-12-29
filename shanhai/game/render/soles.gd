extends Node3D
## Two narrow contact patches follow the actual foot bones. Fade them as the
## instep lifts, even when the character root stays on the ground.
const Contact=preload("res://render/occlusion.gd")
const Rider=preload("res://actors/traveller.gd")
const Map=preload("res://world/atlas.gd")
var shades: Array[MeshInstance3D]=[]

func _init() -> void:
	for i in 2:
		shades.append(Contact.spot(self,.427,.819,Vector3.ZERO))

func plant(model: Rider,stage: int) -> void:
	var frame:=model.skeleton.global_transform
	var scale_factor:=frame.basis.get_scale().x
	var ankle:=.122 if model.costume==1 else .091
	for i in 2:
		var key:="FootL" if i==0 else "FootR"
		var foot:=frame*model.skeleton.get_bone_global_pose(model.ids[key])
		var sole:=foot*Vector3(0.,-ankle,-.048)
		var ground:=.0 if stage in [5,6] else Map.surface(sole)
		var lift:=maxf(0.,sole.y-ground)
		var patch:=shades[i]
		patch.visible=lift<.341 and model.flight<.34
		if not patch.visible: continue
		var slope:=.191 if absf(sole.x)<3.31 and sole.z<-19. and sole.z>-60. and stage not in [5,6] else .0
		var axis:=Basis(Vector3.RIGHT,slope)*Basis(Vector3.UP,atan2(foot.basis.z.x,foot.basis.z.z))
		axis=axis.scaled(Vector3.ONE*scale_factor*(1.+2.38*lift))
		patch.global_transform=Transform3D(axis,Vector3(sole.x,ground+.017,sole.z))
		patch.material_override.set_shader_parameter("amount",.976*exp(-13.42*lift))
