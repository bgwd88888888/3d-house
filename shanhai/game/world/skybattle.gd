extends Node3D

const Chase = preload("res://behaviour/pursuit.gd")
const Light = preload("res://render/radiance.gd")
const Atmosphere = preload("res://render/weather.gd")
const Outfit=preload("res://render/outfit.gd")
const WHEEL=preload("res://assets/characters/seal.glb")
const EYE=preload("res://assets/characters/iris.glb")
const DART=preload("res://assets/characters/shard.glb")

var shackles: Array[Node3D]=[]
var bullets: Array[Node3D]=[]
var clouds: Array[Node3D]=[]
var chains:=preload("res://world/chains.gd").new()

func _sculpt(parent: Node3D,scene: PackedScene) -> Node3D:
	var node:=scene.instantiate() as Node3D
	Outfit.apply(node)
	for item: MeshInstance3D in node.find_children("*","MeshInstance3D"):
		item.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(node)
	return node

func build(sky: Atmosphere) -> void:
	add_child(chains)
	for i in 4:
		var lock:=Node3D.new()
		shackles.append(lock)
		add_child(lock)
		_sculpt(lock,WHEEL)
		_sculpt(lock,EYE)
		Light.sigil(lock,Vector3(0,0,-.11),3.19,Light.CRIMSON,0).rotation.x=PI*.5
		var glow:=Light.sigil(lock,Vector3(0,0,.71),2.09,Light.CRIMSON,2)
		glow.rotation.x=PI*.5
	for i in 34:
		var cloud:=Node3D.new()
		add_child(cloud)
		clouds.append(cloud)
		sky.cloud(Vector3.ZERO,Vector2(69,35),1,cloud)
	for i in 26:
		var projectile:=_sculpt(self,DART)
		Light.sigil(projectile,Vector3.ZERO,1.58,Light.CRIMSON,2).rotation.x=PI*.5
		bullets.append(projectile)

func draw(chase: Chase) -> void:
	for i in clouds.size():
		clouds[i].position=Vector3(65*sin(i*4.3),49+12*cos(i*.7),fposmod(i*34.+chase.distance,299)-249)
	for i in bullets.size():
		var dart:=bullets[i]
		dart.visible=i<chase.darts.size()
		if dart.visible:
			dart.position=chase.darts[i].pos
			dart.basis=Basis.looking_at(chase.darts[i].dir.normalized()).rotated(chase.darts[i].dir.normalized(),chase.clock*7.7)
	chains.reset()
	for i in shackles.size():
		var node:=shackles[i]
		node.visible=i<chase.locks.size() and chase.locks[i].hp>0
		if not node.visible:
			continue
		var lock: Dictionary=chase.locks[i]
		node.position=lock.pos
		node.basis=Basis.looking_at((node.position-chase.a.pos).normalized())
		node.scale=Vector3.ONE*(1.+.112*lock.hit+.034*sin(chase.clock*4.))
		node.get_child(0).rotation.z=chase.clock*(.77+i*.16)
		node.get_child(1).rotation.y=sin(chase.clock*2.55+i)*.23
		node.get_child(2).material_override.set_shader_parameter("charge",1.-clampf(lock.charge/1.74,0.,1.))
		chains.drape(lock.pos,chase.beast()+Vector3(-11,-5,-34+27*i),chase.clock)
	chains.publish()
