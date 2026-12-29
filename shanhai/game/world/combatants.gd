extends Node3D
const Enemy = preload("res://actors/warden.gd")
const Guardians=preload("res://world/guardians.gd")
const Reflection=preload("res://actors/reflection.gd")
const Light = preload("res://render/radiance.gd")
const Fight = preload("res://behaviour/combat.gd")
const CameraRig=preload("res://render/follow_cam.gd")
const Tutor=preload("res://behaviour/sword_spirit.gd")
var fighters := {}
var marks := {}
var occlusion:={}
var trails:={}
var costume:=0

func wardrobe(choice: int) -> void:
	costume=choice
	for actor in fighters.values():
		if actor is Reflection:
			reset()
			break

func _actor(role: String) -> Node3D:
	if role=="tutor": return Reflection.new(costume)
	if role in ["qilin","luan"]: return Guardians.create(role)
	return Enemy.new(role)

func reset() -> void:
	for group: Dictionary in [fighters,marks,occlusion,trails]:
		for item: Node in group.values():
			item.queue_free()
		group.clear()

func update(battle: Fight,t: float,dt: float,camera: CameraRig) -> void:
	var used := {}
	for e in battle.enemies:
		used[e.id]=true
		if not fighters.has(e.id):
			var fighter:=_actor(e.role_name)
			add_child(fighter)
			fighters[e.id]=fighter
			if not e.beast:
				var trail:=preload("res://render/comets.gd").new()
				add_child(trail)
				trails[e.id]=trail
			var radius:=e.scale*(.61 if e.role_name=="tutor" else 1.)
			occlusion[e.id]=preload("res://render/occlusion.gd").spot(self,4.63*radius,3.75*radius,e.pos,.861)
			marks[e.id]=Light.sigil(self,e.pos,2.6,Light.CRIMSON,0)
		var model: Node3D = fighters[e.id]
		var warning: MeshInstance3D=marks[e.id]
		occlusion[e.id].position=e.pos+Vector3.UP*.061
		occlusion[e.id].visible=e.hp>0 and e.mode!="shift"
		model.position=e.pos
		model.rotation.y=e.yaw
		model.scale=Vector3.ONE*e.scale
		if model is Reflection and e is Tutor:
			model.stride=e.motion
			var shot:=camera.cut_kind if camera.cut>0 else -1
			preload("res://actors/courtesy.gd").play(model.actor,shot,camera.cut_duration-camera.cut,dt,true)
		if e.mode=="dead":
			if not e is Tutor: model.position.y-=smoothstep(.44,1.,e.phase())*5.8*e.scale
			model.visible=e.phase()<.96
		model.pose(t,dt,e.speed,e.mode,e.phase(),e.attack,e.hurt)
		if not e.beast:
			var trail: MeshInstance3D=trails[e.id]
			if e.mode=="shift" and e.phase()<.803:
				trail.sample(e.pos+Vector3.UP*.33,e.pos+Vector3.UP*1.81,Light.JADE,.258)
			elif e.mode=="strike" and e.phase()<.833 and e.attack!=2:
				var grip: Vector3=model.axe.global_position
				var edge: Vector3=model.edge()
				trail.sample(grip.lerp(edge,.47),grip.lerp(edge,1.23),Light.CRIMSON if e.attack==3 else Light.GOLD,.158)
			trail.step(dt,camera)
		warning.visible=e.mode=="wind" or (e.mode=="strike" and e.phase()<.425)
		if warning.visible:
			warning.position=e.target if e.attack==2 else e.pos
			warning.position.y=e.pos.y+.082
			warning.scale=Vector3.ONE*e.radius()*1.06
			warning.material_override.set_shader_parameter("charge",e.phase() if e.mode=="wind" else 1.)
			var hue:=Light.CRIMSON if e.attack>1 else Light.GOLD
			if e is Tutor: hue.a=.54
			warning.material_override.set_shader_parameter("hue",hue)
			warning.material_override.set_shader_parameter("sector",e.arc_limit())
			warning.material_override.set_shader_parameter("facing",Vector2(-sin(e.yaw),-cos(e.yaw)))
	for key in fighters.keys():
		if used.has(key):
			continue
		fighters[key].queue_free()
		marks[key].queue_free()
		occlusion[key].queue_free()
		if trails.has(key):
			trails[key].queue_free()
			trails.erase(key)
		occlusion.erase(key)
		fighters.erase(key)
		marks.erase(key)
