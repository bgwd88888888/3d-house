extends "res://actors/rig.gd"

var axe: Node3D
var role: String
var pace := 0.0
var swing := 0.0
var tilt := 0.0
var raise := 0.0
var brace := 0.0
var armour: Array[Node]

func _init(kind: String="boss") -> void:
	role=kind
	var costume: String="bian" if role=="boss" else role
	var weapon: String={"guard":"spear","priest":"staff"}.get(role,"axe")
	fit(load("res://assets/characters/"+costume+".glb"))
	axe=prop(load("res://assets/characters/"+weapon+".glb"))
	if role=="boss":
		armour=body.find_children("*","MeshInstance3D")
	elif role=="elite":
		axe.scale=Vector3.ONE*1.22

func pose(t: float,dt: float,speed: float,mode: String,phase: float,attack: int,hurt: float) -> void:
	pace += dt*speed*3
	var walk := clampf(speed/1.7,0,1)
	var jolt := sin(pace)*walk
	var breath := sin(t*1.72)
	var kneel := float(mode=="broken")
	var down := phase if mode=="dead" else 0.0
	if role=="priest":
		pivot.position.y=.24+.069*sin(t*2.66)
	var warm := smoothstep(0,.87,phase) if mode=="wind" else 0.0
	var cleave := smoothstep(.0,.47,phase) if mode=="strike" else 0.0
	var power := warm + float(mode=="strike")*(1-smoothstep(.67,1,phase))
	var k := 1-exp(-20*dt)
	raise = lerpf(raise,power*(1-cleave),k)
	swing = lerpf(swing,power*cleave,k)
	tilt = lerpf(tilt,kneel,.12)
	brace = lerpf(brace,power,k)
	var windup := -.63*raise+1.12*swing
	var chop := attack in [1,3]
	var dip := tilt*.79+swing*.24+down*.92
	var stance:=1.16 if role=="boss" else 1.
	slide("Base",Vector3(.085*jolt,-(.119+.105*absf(jolt)+dip)*stance,.12*tilt))
	turn("Base",-.02,.13*jolt+windup*.23,0)
	turn("Chest",-.113+breath*.033-tilt*.79-down*1.13+.26*raise-.37*swing+hurt*.26,windup*.68-.27*jolt,-.09*jolt)
	turn("Mask",-.048-.032*breath-.29*tilt-.19*raise+.17*swing,-windup*.61+.18*jolt,sin(t)*.045)
	if role=="boss":
		turn("Sun",-.14+.1*breath,0,.157*t+.21*brace)
		for part in armour:
			part.set_instance_shader_parameter("reaction",hurt*.94+brace*.37)
	for s: int in [-1,1]:
		var side := "R" if s>0 else "L"
		var bend := .32+.93*dip+maxf(0,s*jolt)*.28
		turn("Thigh"+side,bend-.45*jolt*s,-s*.17,s*.22)
		turn("Shin"+side,-2*bend)
		turn("Foot"+side,bend+.45*jolt*s,0,-s*.22)
		var arm := -.17+s*jolt*.36+breath*.039
		if role=="boss":
			turn("Sash"+side,-.19-.135*sin(3.*t+s)-.24*walk,.17*s,.05*s+.089*jolt)
		var shoulder: Vector3
		var elbow: Vector3
		if s>0:
			arm += (1.7 if chop else .91)*raise+.46*swing
			shoulder=Vector3(arm,.33*windup,.31+raise*.59-tilt*.17)
			elbow=Vector3(.72+.31*raise,.16-.37*raise,-.12)
		else:
			shoulder=Vector3(arm+.32*raise-.52*swing,.17,-.29-.67*swing)
			elbow=Vector3(.56+.41*raise,.05,.14)
		pose_arm(side,shoulder,elbow,arm_rest["Hand"+side])
	var offset:=Vector3(.186,-.081,-.145) if role=="boss" else Vector3(-.046,-.191,0)
	var grip := bone_at("HandR")+skeleton.get_bone_global_pose(ids["HandR"]).basis*offset
	var angle := -.56+.062*breath-.99*raise+1.94*swing
	var pitch := -.15+.87*raise-.27*swing+.34*tilt
	if chop:
		angle = lerpf(angle,.022,brace)
		pitch = -.17+1.72*raise-.43*swing+.34*tilt
	if role=="priest":
		pitch=1.44+.142*sin(t*1.6)-swing*.51
		angle=.18
	elif role=="guard":
		angle=-.28-.45*raise+.57*swing
		pitch=.39+raise*.87-swing*.588
	axe.position = grip
	axe.rotation = Vector3(pitch,angle,0 if chop else -.81*brace)

func edge() -> Vector3:
	return axe.global_transform * Vector3(0,0,-2.34)
