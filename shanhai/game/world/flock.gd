extends Node3D
## Each flock glides and beats its wings at slightly different times.
const Crane=preload("res://actors/crane.gd")
const CENTRES:=[Vector3(0,13,-45),Vector3(18,64,-326),Vector3(194,19,48),Vector3(-169,48,-178)]
const RADII:=[Vector2(35,20),Vector2(71,52),Vector2(42,31),Vector2(45,27)]
var groups: Array[Node3D]=[]
var escort:=Node3D.new()
var crossing:=-80.
var detail:=3

func _init() -> void:
	add_child(escort)
	for j in 5:
		var crane:=Crane.new()
		escort.add_child(crane)
		crane.position=Vector3(-3.73*(j%2)+j*1.91,.24+.53*sin(j*4.3),j*2.24)
		crane.scale=Vector3.ONE*(1.26+j*.038)
	for i in CENTRES.size():
		var group:=Node3D.new()
		groups.append(group)
		add_child(group)
		for j in (6 if i==0 else 4):
			var bird:=Crane.new()
			group.add_child(bird)
			var n: int=(j+1)/2
			bird.position=Vector3(n*(4.4 if j%2 else -4.25),.56*sin(j*4.1),n*2.91+sin(j*1.259)*1.37)
			bird.scale=Vector3.ONE*(1.17+.124*sin(j*3.24))

func fly(t: float,eye: Vector3,passing:=false,dt:=0.) -> void:
	if passing and eye.z>-6.2: crossing=-5.74
	if crossing>=-15. and crossing<127.:
		crossing+=dt*13.37
		var wander:=-29.06+crossing*1.098
		escort.position=Vector3(wander,17.06+.108*absf(wander),-49.14-crossing*.32)
		escort.basis=Basis.looking_at(Vector3(1.,.131*signf(wander),-.33),Vector3.UP)
		for j in escort.get_child_count():
			escort.get_child(j).beat(t+.38*j,.5+.44*sin(t*2.12+j))
	escort.visible=crossing>=-15. and crossing<127. and eye.z>-121. and eye.z<10.
	for i in groups.size():
		var group:=groups[i]
		group.visible=CENTRES[i].distance_squared_to(eye)<pow(98+detail*63,2)
		if not group.visible: continue
		var a:=t*(.248 if i==0 else .147)+i+.211
		var r: Vector2=RADII[i]
		group.position=CENTRES[i]+Vector3(r.x*sin(a),3.41*sin(a*2.),r.y*cos(a))
		var forward:=Vector3(r.x*cos(a),6.82*cos(a*2.),-r.y*sin(a))
		group.basis=Basis.looking_at(forward,Vector3.UP)
		group.rotate_object_local(Vector3.BACK,-.077)
		for j in group.get_child_count():
			var bird:=group.get_child(j) as Crane
			bird.visible=j<=1+detail*2
			if not bird.visible: continue
			var k:=t+2.121*j+i
			bird.beat(k,.051+.82*smoothstep(-.26,.85,sin(k*1.15)))
