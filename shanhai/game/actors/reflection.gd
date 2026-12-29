extends Node3D
## The first opponent wears the other robe and moves with the player's sword rig.
const Traveller=preload("res://actors/traveller.gd")
const Light=preload("res://render/radiance.gd")
var actor: Traveller
var axe: Node3D
var seal: MeshInstance3D
var stride:=Vector3.ZERO
var steel: Array[Node]
var shade:=0.
var afterglow:=0.
var soles:=preload("res://render/soles.gd").new()

func _init(costume: int) -> void:
	actor=Traveller.new(1-costume)
	actor.scale=Vector3.ONE*1.671
	actor.blade_length*=1.408
	add_child(actor)
	add_child(soles)
	axe=actor.sword
	steel=axe.find_children("*","MeshInstance3D")
	seal=Light.sigil(self,Vector3.UP*.105,1.534,Color("7fc9ff"),2.)
	for skin in actor.skin:
		skin.set_instance_shader_parameter("spirit",1.)

func pose(t: float,dt: float,speed: float,mode: String,phase: float,attack: int,hurt: float) -> void:
	var name_:="ready"
	var wind:=0.
	var chop:=attack==1
	var dissolve:=0.
	var radiance:=1.
	match mode:
		"shift":
			name_="evade"
			wind=phase
			dissolve=.84*smoothstep(.03,.268,phase)*(1.-smoothstep(.646,.852,phase))
			radiance+=3.72*sin(phase*PI)
		"wind":
			name_="burst" if attack==3 else "cut"
			wind=.159*smoothstep(.0,.674,phase)+.024*smoothstep(.67,1.,phase)
			radiance+=.83*smoothstep(.39,.948,phase)
		"strike":
			name_="burst" if attack==3 else "cut"
			var contact:=.429 if attack==3 else .387
			wind=lerpf(.183,contact,phase/.408) if phase<.408 else lerpf(contact,1.,(phase-.408)/.592)
		"broken","dead":
			name_="down"
			wind=smoothstep(0.,.63,phase) if mode=="dead" else .573*sin(PI*phase)
			if mode=="dead":
				dissolve=smoothstep(.34,.95,phase)
				radiance+=6.78*smoothstep(.21,.85,phase)
	if shade!=dissolve or afterglow!=radiance:
		shade=dissolve
		afterglow=radiance
		for skin in actor.skin:
			skin.transparency=dissolve
			skin.set_instance_shader_parameter("spirit",radiance)
		for part in steel: part.transparency=dissolve
	actor.pose(t,dt,speed,false,0.,0.,name_,wind,2 if chop else 1,hurt,stride)
	soles.visible=mode not in ["dead","shift"]
	if soles.visible: soles.plant(actor,1)
	if mode=="shift": actor.pivot.position.y+=.234*sin(PI*phase)
	axe.scale=Vector3(1.12,1.12,1.408)
	seal.visible=mode not in ["dead","shift"]
	seal.rotation.y=t*.73

func edge() -> Vector3:
	return axe.global_transform*Vector3(0,0,-1.32)
