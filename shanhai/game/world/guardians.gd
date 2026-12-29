extends Node3D
## A guardian can be approached and observed before the player accepts the duel.
const Atlas=preload("res://world/atlas.gd")
const Journey=preload("res://behaviour/journey.gd")
const Enemy=preload("res://behaviour/sentinel.gd")
const Spirit=preload("res://actors/spirit.gd")
const Qilin=preload("res://actors/qilin.gd")
const Luan=preload("res://actors/luan.gd")
const Contact=preload("res://render/occlusion.gd")
const Light=preload("res://render/radiance.gd")
var resting:={}

static func create(role: String) -> Spirit:
	if role=="qilin": return Qilin.new()
	return Luan.new()

func _perch(id: int) -> void:
	var role:="qilin" if id==8 else "luan"
	var perch:=Node3D.new()
	perch.position=Atlas.CENTRES[id]+Vector3(0,0,-3)
	add_child(perch)
	var beast:=create(role)
	beast.rotation.y=PI
	beast.scale=Vector3.ONE*Enemy.FORMS[role][1]
	perch.add_child(beast)
	Contact.spot(perch,4.75,4.2,Vector3.UP*.066,.8)
	Light.sigil(perch,Vector3.UP*.072,3.17,Color("71dee8"),2.)
	resting[id]=beast

func observe(game: Journey,dt: float) -> void:
	visible=game.logbook.stage in [2,3,7] and not game.duel.active and not game.race.live
	if not visible: return
	for id in [8,9]:
		var close:=game.rider.pos.distance_squared_to(Atlas.CENTRES[id])<152.*152.
		if not resting.has(id):
			if not close: continue
			_perch(id)
		var animal: Spirit=resting[id]
		animal.get_parent().visible=close
		if not close: continue
		var delta:=game.rider.pos-animal.global_position
		if delta.length()<18. and delta.length()>1.4:
			animal.rotation.y=lerp_angle(animal.rotation.y,atan2(-delta.x,-delta.z),1.-exp(-dt*2.26))
		animal.pose(game.clock,dt,0.,"idle",0.,0,0.)
