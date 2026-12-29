extends Node3D

const Map = preload("res://world/atlas.gd")
const Journey = preload("res://behaviour/journey.gd")
const Light = preload("res://render/radiance.gd")
const Course = preload("res://behaviour/race.gd")
var notes: Array[Node3D] = []
var gates: Array[Node3D] = []
var rim: MeshInstance3D
var arrow: MeshInstance3D

func _init() -> void:
	for i in Map.STONES.size():
		var stand := Node3D.new()
		add_child(stand)
		notes.append(stand)
		stand.position=Map.STONES[i]
		Light.sigil(stand,Vector3.UP*.052,.91,Light.GOLD,2)
		var roll:=preload("res://assets/landscape/manuscript.glb").instantiate() as Node3D
		preload("res://render/outfit.gd").prepare_terrain(roll)
		stand.add_child(roll)
		roll.position=Vector3.UP
		roll.rotation.z=-.32
		var ring := Light.orbit(stand,Vector3.UP,.376,Light.GOLD,.014)
		ring.rotation.x=1.45
	for i in Course.PATH.size():
		var gate:=Node3D.new()
		add_child(gate)
		gates.append(gate)
		gate.position=Course.PATH[i]
		var prev: Vector3=Course.PATH[i-1] if i>0 else Map.CENTRES[4]
		var towards: Vector3=Course.PATH[mini(Course.PATH.size()-1,i+1)]-prev
		gate.basis=Basis.looking_at(towards.normalized(),Vector3.UP)
		Light.sigil(gate,Vector3.ZERO,7.52,Light.JADE).rotation.x=PI/2
		Light.orbit(gate,Vector3.ZERO,7.08,Light.GOLD,.079).rotation.x=PI/2
		for j in 3:
			var a:=PI*2.*j/3
			var mark:=Light.gem(gate,Vector3(7.1*sin(a),7.1*cos(a),0),Vector3(.412,2.,.326),Light.GOLD)
			mark.rotation.z=-a
	rim=Light.sigil(self,Vector3.ZERO,11.,Color("ffc66096"))
	arrow=Light.sigil(self,Vector3.ZERO,2.,Light.JADE,2)

func refresh(game: Journey) -> void:
	var t:=game.clock
	for i in notes.size():
		var ob := notes[i]
		ob.visible=not game.logbook.found(i) and not game.duel.active and game.logbook.stage not in [4,5,6] and game.rider.pos.distance_to(ob.position)<82
		if ob.visible:
			ob.rotation.y=t*1.81
			ob.get_child(1).position.y=1.04+.105*sin(t*3.55)
			ob.get_child(2).position.y=ob.get_child(1).position.y
	for i in gates.size():
		var gate:=gates[i]
		gate.visible=game.race.live and i>=game.race.ring and i<game.race.ring+3
		if gate.visible:
			gate.get_child(0).rotation.y=t
			gate.scale=Vector3.ONE*(1. if i==game.race.ring else .69)
	rim.visible=game.duel.active and game.encounter!="tutor"
	if rim.visible:
		rim.position=game.duel.middle+Vector3.UP*.062
		rim.scale=Vector3.ONE*game.duel.size*1.051
	arrow.visible=game.logbook.stage not in [0,1,4,5,6] and not game.duel.active and not game.race.live
	arrow.position=game.route.target+Vector3.UP*.076
