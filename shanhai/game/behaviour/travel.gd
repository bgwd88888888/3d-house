extends RefCounted

const Map = preload("res://world/atlas.gd")
const Hull = preload("res://world/bounds.gd")
const Pilot = preload("res://behaviour/pilot.gd")
const Intent = preload("res://systems/intent.gd")
const WALK_SPEED:=1.39
const RUN_SPEED:=5.71
const SPRINT_SPEED:=7.35
const JUMP_TIME:=.69
const TAKEOFF:=6.87
const GRAVITY:=18.9
var hull := Hull.new()
var pilot := preload("res://behaviour/airway.gd").new()
var a: Pilot
var events: Array

func _init(rider: Pilot, queue: Array) -> void:
	a = rider
	events = queue

func step(dt: float,input: Intent,aim: Vector3,confined: bool,arena: Vector3,radius: float) -> void:
	if a.hp<=0:
		return
	var axis := input.move
	var takeoff := a.journal.stage>0 and not confined
	var floor := Map.surface(a.pos) if not confined else arena.y
	var right := Vector3(cos(a.yaw),0,-sin(a.yaw))
	var wish := (a.direction()*axis.y+right*axis.x).limit_length()
	if axis.length()>.15 or input.down("jump") or input.down("sink") or confined:
		a.cruise = false
	if not a.cruise:
		pilot.destination=Vector3.INF
	if input.pressed("ride") and a.usable():
		if takeoff and not a.air:
			launch()
		elif a.air:
			a.cruise=false
			if floor>Map.BELOW:
				a.land=true
			else:
				events.append(["note","需飞到岛屿上方才能收剑"])
		elif not takeoff:
			events.append(["note","先敲响钟亭的铜钟" if not confined else "结界内无法御剑"])
	if a.air:
		_flight(dt,input,wish,aim,floor)
	else:
		_foot(dt,input,wish)
	var next := a.pos+a.velocity*dt+a.cut_displacement(dt)
	if confined:
		var horizontal := Map.horizontal(next-arena).limit_length(radius)
		next.x = horizontal.x+arena.x
		next.z = horizontal.y+arena.z
	if a.journal.stage not in [5,6]:
		next = hull.resolve(a.pos,next,a.air)
	var ground := Map.surface(next) if not confined else arena.y
	if not a.air:
		if ground==Map.BELOW and not confined:
			if takeoff:
				launch()
				next.y+=.21
			else:
				next = a.pos
		elif a.state!="jump" or next.y<ground:
			next.y = ground
			a.velocity.y = 0
			if a.state=="jump":
				a.state=""
				events.append(["dust",next])
	else:
		a.air_time+=dt
		if ground!=Map.BELOW:
			var descending:=a.took_off<=0 and (a.land or input.down("sink")) and a.state!="throw"
			if descending and next.y<ground+.069:
				touchdown(ground)
				next.y = ground
			elif not descending:
				next.y=maxf(ground+.53*smoothstep(.0,.188,a.air_time),next.y)
		elif a.land:
			a.land = false
	a.pos = next

func launch() -> void:
	a.air = true
	a.state = ""
	a.lock = false
	a.took_off = .36
	pilot.destination=Vector3.INF
	a.land = false
	a.velocity.y=2.46
	a.air_time = 0
	events.append(["depart",a.pos])

func touchdown(y: float) -> void:
	if a.air: events.append(["arrive",a.pos])
	a.air = false
	a.land = false
	a.cruise = false
	a.pos.y=y
	a.velocity=Vector3.ZERO
	a.state=""
	a.pitch = -.18

func _flight(dt: float,input: Intent,wish: Vector3,target: Vector3,ground: float) -> void:
	var thrust := 38.0 if input.down("dodge") else 22.0
	var climb := clampf(float(input.down("jump"))-float(input.down("sink"))+input.hover,-1,1)
	var desired := wish*thrust + Vector3.UP*climb*16
	if absf(climb)<.01 and absf(a.pitch)>.102:
		desired.y = clampf(sin(a.pitch)*input.move.y*thrust*1.24,-19,19)
	if a.cruise:
		var diff := target-a.pos
		var dist := Map.horizontal(diff).length()
		if pilot.destination!=target:
			pilot.plan(a.pos,target,hull.blocks)
		desired=pilot.steer(a.pos)
		if pilot.arriving(a.pos):
			a.land=true
		if a.free_yaw<=0 and dist>5:
			var look:=diff.normalized()
			if pilot.passage: look=look.lerp(desired.normalized(),.346)
			a.yaw = lerp_angle(a.yaw,atan2(-look.x,-look.z),1-exp(-dt*4.2))
			a.pitch = lerpf(a.pitch,clampf(asin(clampf(look.y,-1.,1.))-.098,-.54,.36),1-exp(-dt*3.5))
	if a.land:
		desired=Vector3.DOWN*clampf((a.pos.y-ground)*5.82,.91,19.) if ground!=Map.BELOW else Vector3.ZERO
		if input.down("jump"):
			a.land=false
	if a.took_off>0 and not a.cruise:
		desired.y = maxf(desired.y,6)
	if a.state=="throw":
		desired = a.velocity*Vector3(.95,1,.95)
		desired.y -= 23*dt
		a.velocity=desired
	else:
		a.velocity=a.velocity.lerp(desired,1-exp(-dt*(11.8 if a.cruise else 5.7)))
	var before := a.facing
	a.face(a.velocity,1-exp(-dt*6.2))
	a.bank = lerpf(a.bank,clampf(-angle_difference(before,a.facing)*.219/dt,-1,1),1-exp(-dt*7.3))

func _foot(dt: float,input: Intent,wish: Vector3) -> void:
	var speed := SPRINT_SPEED if input.down("dodge") else RUN_SPEED
	if input.down("sink") and not input.down("dodge"):
		speed=WALK_SPEED
	if a.state=="guard":
		speed = 2.41
	if a.state in ["burst","cut","throw","hurt"]:
		speed *= .22
	var target := wish*speed
	if a.state=="evade":
		target=a.roll*(16-10*a.fraction())
	elif a.state=="cut":
		target+=Vector3(-sin(a.facing),0,-cos(a.facing))*sin(a.fraction()*PI)*2.13
	if input.pressed("jump") and a.state=="":
		a.begin("jump",JUMP_TIME)
		a.velocity.y=TAKEOFF
		events.append(["dust",a.pos])
	if a.state=="jump":
		a.velocity.y -= dt*GRAVITY
	if not a.lock and a.state in ["","jump","evade"]:
		var previous:=a.facing
		a.face(target,1-exp(-dt*16))
		# Reversing direction must leave the hips time to turn over the planted foot.
		a.facing=rotate_toward(previous,a.facing,dt*(14.2 if a.state=="evade" else 11.48))
	a.bank=lerpf(a.bank,input.move.x,1-exp(-dt*12))
	a.velocity.x=lerpf(a.velocity.x,target.x,1-exp(-dt*21))
	a.velocity.z=lerpf(a.velocity.z,target.z,1-exp(-dt*21))
