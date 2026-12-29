extends "res://actors/rig.gd"

const FIGURES = [preload("res://assets/characters/cloud.glb"),preload("res://assets/characters/frost.glb")]
const BLADE = preload("res://assets/characters/sword.glb")
const LEFT = "L"
const RIGHT = "R"

var sword: Node3D
var feet:=preload("res://actors/footwork.gd").new()
var acting:=preload("res://actors/retarget.gd").new()
var form:=preload("res://actors/sword_form.gd").new()
var grasp:=preload("res://actors/sword_grip.gd").new()
var cloth:=preload("res://actors/drape.gd").new()
var gait: float:
	get: return feet.cycle
	set(value): feet.cycle=value
var run := 0.0
var flight := 0.0
var altitude:=.0
var wind := 0.0
var bank := 0.0
var lean := 0.0
var dive := 0.0
var guard := 0.0
var hip := 0.0
var costume := 0
var skin: Array[Node]
var expression:=preload("res://actors/expression.gd").new()
var repose:=0.
var ready_stance:=0.
var blade_frame:=Quaternion.IDENTITY
var blade_length:=1.29
var draw:=0.
var glance:=Vector2.ZERO
var bow:=0.
var salute:=0.
var invoke:=0.
var hurt:=0.
var kneel:=0.

func _init(look := 0) -> void:
	costume=look
	feet.track=acting.source
	fit(FIGURES[look])
	skin=body.find_children("*","MeshInstance3D")
	sword = prop(BLADE)

func pose(t: float,dt: float,speed: float,air: bool,steer: float,tilt: float,action: String,progress: float,combo: int,hit: float,movement:=Vector3.INF) -> void:
	var fade:=1.-exp(-dt*12.)
	var velocity:=movement if movement.is_finite() else Vector3.FORWARD*speed
	feet.advance(dt,velocity,rotation.y,action,progress,air)
	form.advance(action,progress,combo,dt)
	acting.source.advance(dt,velocity,feet,action,progress,combo,form.weight)
	flight=feet.flight
	dive=lerpf(dive,float(air and action=="throw"),fade)
	bank=lerpf(bank,steer,fade)
	wind=lerpf(wind,clampf(speed/23.,0,1),fade)
	lean=lerpf(lean,tilt,fade)
	run=feet.pace
	hurt=lerpf(hurt,maxf(hit,float(action=="hurt")*(1.-progress)),1.-exp(-dt*29.))
	var rate:=25. if action=="guard" else 13.4 if action in ["","ready"] else 19.3
	guard=lerpf(guard,float(action=="guard"),1.-exp(-dt*rate))
	repose=lerpf(repose,1. if action=="" and not air and speed<.48 else 0.,1.-exp(-dt*7.3))
	ready_stance=lerpf(ready_stance,float(action=="ready")*(1.-run),1.-exp(-dt*12.))
	kneel=lerpf(kneel,smoothstep(.0,.86,progress) if action=="down" else .0,1.-exp(-dt*16.7))
	var fall:=kneel
	_posture(t,fall)
	hip=acting.torso(self,maxf(maxf(salute,invoke),maxf(kneel,hurt)),ready_stance)
	var ground:=pivot.transform if feet.stance.studio else skeleton.global_transform
	feet.stance.begin(ground,dt,run,air or flight>.137 or action in ["jump","down"])
	expression.update(self,skin,t,dt,hurt,fall,maxf(guard,maxf(form.weight,.49*ready_stance)))
	for s in [-1.,1.]:
		feet.plant(self,s,costume==1,ready_stance,repose,guard,form.lead,fall,dive)
		_arm(RIGHT if s>0 else LEFT,s,t)
	_sword(action,dt)
	var contact:=smoothstep(.06,.745,acting.source.brace_time)*smoothstep(.044,.97,guard)
	var bowing:=minf(salute,acting.source.greeting)
	grasp.support(self,blade_frame,maxf(contact,smoothstep(.165,.971,bowing))*(1.-form.weight),bowing)
	grasp.offhand(self,t,guard,flight,salute,invoke,form.weight,run)
	cloth.animate(self,t,dt,feet,form,wind,bank,costume==1)

func _posture(t: float,fall: float) -> void:
	var stride:=feet.stride
	var sway:=sin(t*1.052+.38)*repose
	var breath:=sin(t*2.271+.36*sin(t*1.82))
	var shift:=.021*feet.swing_side-.035*repose+.016*sway-.039*form.flourish
	var recoil:=sin(PI*pow(1.-feet.landing,.62))
	var brace:=guard*.102+ready_stance*(.069+.012*sin(t*3.4))
	hip=.015+feet.drop()+flight*(.159+wind*.064)+brace+form.dip+fall*.437-.008*breath
	if costume==1: hip-=.024*(1.-maxf(flight,run))
	pivot.position=Vector3(0,.103*flight+.052*dive,0)
	pivot.rotation=Vector3(lean*.57*flight-.71*dive,form.spin,-bank*.289*flight)
	var yaw:=.173*stride*feet.heading.y+.76*flight+form.waist*.47+.245*repose+.117*ready_stance
	turn("Hips",-.023-.081*run-.121*flight,yaw,.053*stride-.084*repose+.026*sway)
	slide("Hips",Vector3(shift,-hip,-.035*run+.036*flight-.094*form.lead+.045*guard))
	var bend:=-.021-.185*run-.687*feet.evade-.63*fall-.18*recoil-.073*feet.pitch-.071*feet.leap
	var side:=clampf(feet.turning*.043,-.181,.181)-bank*.087+feet.lateral*feet.evade*.387
	turn("Spine",bend-flight*(.139+.293*wind)-.172*form.lead+hurt*.29+form.pitch-bow*.64,
		-.33*flight+form.waist*.377-.033*feet.swing_side,side-.038*stride)
	turn("Chest",-.018+breath*.022-.147*guard+hurt*.12-bow*.36,
		-.358*stride*feet.heading.y-.304*flight+form.chest*.663-.33*guard-.177*repose-.148*side,
		-hurt*.36+.047*repose+.063*form.flourish)
	var gaze:=glance.x+.113*sin(t*.823)*repose-.104*feet.lateral+.147*feet.transfer
	var look:=glance.y+.022*cos(t*1.647)*repose-.328*feet.transfer
	turn("Neck",-.384*bend+.173*flight-.33*bow+look*.4,
		-.082*flight-.237*form.waist+gaze*.37,.014*sin(t*1.117))
	turn("Head",-.401*bend+.154*flight-hurt*.197-.59*fall+.117*form.lead+look*.6-.271*bow,
		-.052*flight-.38*form.chest-.214*form.waist+.25*guard+gaze*.63-.098*repose+.127*stride,
		bank*.136-.043*repose-.37*side)

func _arm(side: String,s: float,t: float) -> void:
	var right:=side==RIGHT
	var beat:=feet.stride*feet.heading.y*s
	var lag:=sin(TAU*gait-.52)*run*s
	var breath:=sin(t*2.271+.36*sin(t*1.82))
	var a:=(-.19 if right else -.29)-.241*run+beat*(.594 if right else .982)+.032*breath
	var b:=(.41 if right else .572)+run*(.416 if right else .68)-.218*lag
	var spread:=(.268 if right else .224)+.083*run+.246*feet.evade+.13*feet.leap
	var twist:=-.021+run*feet.heading.x*.26
	a=lerpf(a,.58 if right else .879,guard)
	b=lerpf(b,1.147 if right else 1.342,guard)
	twist+=guard*(.56 if right else -.52)
	a+=feet.leap*(-.72 if right else .82)+feet.evade*(.031-.52*s)+hurt*.22
	a=lerpf(a,(-.56-.18*wind if right else .85)+.056*sin(t*3.63+s)+bank*.183*s,flight)
	b=lerpf(b,(.43 if right else 1.42)+.073*sin(t*3.4+.44*s),flight)
	twist+=flight*(-.27 if right else -.46)
	spread+=flight*((.516 if right else .194)+bank*s*.32+.17*dive)+feet.transfer*.474
	var elbow:=Vector3(b,.16*s,-s*.082)
	var shoulder:=Vector3(a,twist,spread*s)
	var palm:=Quaternion(Vector3.RIGHT,.052-.095*lag)
	shoulder=shoulder.lerp(Vector3(-.47 if right else .253,.31*s,.489*s),ready_stance)
	elbow=elbow.lerp(Vector3(.801 if right else 1.113,.298*s,-.08*s),ready_stance)
	if not right:
		shoulder=shoulder.lerp(Vector3(-.521+sin(t*1.63)*.029,.22,-.502),repose)
		elbow=elbow.lerp(Vector3(1.26,-.02,.89),repose)
		palm=palm.slerp(Quaternion.from_euler(Vector3(-.701,-.16,-.267)),repose)
	var arm_form:=form.weight
	if acting.source.last_action=="cut" and right: arm_form*=.13
	shoulder=shoulder.lerp(form.shoulder if right else form.counter,arm_form)
	elbow=elbow.lerp(form.elbow if right else Vector3(.824,-.21,.144),arm_form)
	if salute>0:
		shoulder=shoulder.lerp(Vector3(.668,.196*s,.298*s),salute)
		elbow=elbow.lerp(Vector3(1.267,.146*s,-.695*s),salute)
	if invoke>0:
		shoulder=shoulder.lerp(Vector3(1.262,.274,.135) if right else Vector3(-.47,-.27,-.925),invoke)
		elbow=elbow.lerp(Vector3(.44,.16,-.24) if right else Vector3(.95,.19,.77),invoke)
	if kneel>0:
		shoulder=shoulder.lerp(Vector3(1.253,.27,.16) if right else Vector3(.387,-.19,-.58),kneel)
		elbow=elbow.lerp(Vector3(.616,.16,-.17) if right else Vector3(.62,.361,.21),kneel)
	var wrist:=Vector3(-.18,.044,-.19*s) if right else Vector3(-.378,-.16,.13)
	palm=palm.slerp(Quaternion.from_euler(wrist),form.weight)
	pose_arm(side,shoulder,elbow,palm)
	acting.arm(self,side,ready_stance)

func _sword(action: String,dt: float) -> void:
	sword.visible=action!="throw"
	var direction:=Vector3(.38,-.483,-.731).lerp(Vector3(.54,-.433,-.694),repose)
	direction=direction.lerp(Vector3(.776,.107,-.657),ready_stance)
	direction=direction.lerp(Vector3(.368,-.177-.146*feet.stride,.84),run)
	direction=direction.lerp(Vector3(.48,-.091,.859),maxf(feet.leap,feet.evade))
	direction=direction.lerp(Vector3(-.72,.851,-.21),guard)
	direction=direction.lerp(Vector3(.964,.298,-.142),salute)
	direction=direction.lerp(Vector3(-.236,.334,-.928),invoke)
	direction=direction.lerp(Vector3(.922,-.364,-.216),kneel)
	direction=direction.normalized().slerp(form.blade,form.weight).normalized()
	_orient(direction,dt)
	blade_frame=grasp.hold(self,blade_frame,blade_length,flight,not sword.visible,dt)
	draw+=dt
	sword.position=grasp.origin.lerp(Vector3(0,-.019,.24),flight)
	sword.position+=Vector3(.327,-.253,-.244)*sin(flight*PI)
	var frame:=pivot.transform.translated(Vector3.UP*altitude)
	sword.basis=grasp.board(blade_frame,flight,sword.position,frame,blade_length,dt)

func _orient(direction: Vector3,dt: float) -> void:
	var forward:=blade_frame*Vector3.FORWARD
	var guided:=Quaternion(forward,direction)*blade_frame
	var upright:=1.-smoothstep(.856,.998,absf(direction.y))
	if upright>.001:
		var frame:=Basis.looking_at(direction,Vector3.UP).rotated(direction,.468+form.flourish*.511)
		var target:=frame.get_rotation_quaternion()
		var twist:=guided.angle_to(target)
		guided=guided.slerp(target,minf(upright,dt*13.87/maxf(.001,twist)))
	var blend:=1. if draw==0. else 1.-exp(-dt*(64. if form.weight>.06 else 18.))
	var speed:=34.1 if form.weight>.09 else 17.31
	var angle:=blade_frame.angle_to(guided)
	if draw>0.: blend=minf(blend,dt*speed/maxf(.001,angle))
	blade_frame=blade_frame.slerp(guided,blend).normalized()
