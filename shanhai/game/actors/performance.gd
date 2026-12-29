extends RefCounted
## The controller owns distance, direction and hit times. Recorded strides run on
## distance travelled. Recorded attacks run on the very same clock as combat.
const Library=preload("res://actors/takes.gd")
const BANK: Library=preload("res://assets/characters/swordwork.res")
const CUTS:=[&"willow",&"returning",&"cleave"]
var pose:=PackedVector3Array()
var previous:=PackedVector3Array()
var target:=PackedVector3Array()
var stride:=PackedVector3Array()
var sword_pose:=PackedVector3Array()
var weight:=.0
var moving:=.0
var braking:=.0
var airborne:=.0
var sword:=.0
var braced:=.0
var brace_time:=.0
var bow_phase:=-1.
var greeting:=.0
var dodge:=.0
var slip:=&"duck"
var gliding:=.0
var balance:=.0
var step:=.0
var side:=.0
var retreat:=.0
var turning:=.0
var last_speed:=.0
var slowdown:=1.
var brake_clip:=&"brake"
var last_action:=""
var last_part:=.0
var crossover:=1.
var clip:=&"willow"
var idle:=.0
var started:=false
var delta:=.0

func _init() -> void:
	for buffer: PackedVector3Array in [pose,target,previous,stride,sword_pose]:
		buffer.resize(Library.STRIDE)

func _direction(foot,dt: float) -> void:
	var ease:=1.-exp(-dt*18.3)
	side=lerpf(side,foot.heading.x,ease)
	retreat=lerpf(retreat,smoothstep(.0,.864,-foot.heading.y),ease)
	turning=lerpf(turning,clampf(foot.turning*.237,-1.,1.),ease)
	var run: float=foot.jog
	step=foot.cycle
	BANK.read(&"walking",step,stride)
	BANK.read(&"running",step,stride,run)
	BANK.read(&"left_turn" if turning>=0. else &"right_turn",step,stride,absf(turning)*run*.81)
	BANK.read(&"back",step,stride,retreat)
	BANK.read(&"right" if side>=0. else &"left",step,stride,smoothstep(.081,.97,absf(side)))

func _ground(speed: float,foot,state: String,dt: float) -> void:
	var free:=state in ["","ready"]
	if free and last_action in ["","ready"] and last_speed>=3.6 and speed<3.6 and foot.flight<.02:
		slowdown=0.
		brake_clip=&"brake" if step>.22 and step<.72 else &"reverse_brake"
	last_speed=speed
	slowdown=minf(1.,slowdown+dt/.527) if free and speed<3.6 else 1.
	var strength: float=smoothstep(.0,.16,slowdown)*(1.-smoothstep(.47,1.,slowdown))
	# Decelerating into a walk leaves the next footfall in the gait cycle.
	strength*=1.-smoothstep(.62,1.34,speed)
	braking=lerpf(braking,strength,1.-exp(-dt*32.))
	moving=foot.pace*(1.-braking)
	idle=fposmod(idle+dt/6.413,1.)
	BANK.read(&"still",idle,target)
	for i in Library.STRIDE:
		target[i]=target[i].lerp(stride[i],foot.pace)
	BANK.read(brake_clip,slowdown,target,braking)

func _defence(state: String,part: float,velocity: Vector3,dt: float) -> void:
	if state=="evade" and last_action!="evade":
		slip=&"duck"
		if absf(velocity.x)>absf(velocity.z):
			slip=&"slip_right" if velocity.x>0. else &"slip_left"
	dodge=sin(PI*part) if state=="evade" else .0
	BANK.read(slip,part,target,dodge)
	braced=lerpf(braced,float(state=="guard"),1.-exp(-dt*19.))
	brace_time=move_toward(brace_time,float(state=="guard"),dt*4.4)
	BANK.read(&"brace",brace_time,target,braced,Library.HEEL_R)

func _balance(air: float,state: String,dt: float) -> void:
	greeting=smoothstep(.0,.198,bow_phase)*(1.-smoothstep(.718,1.,bow_phase))
	BANK.read(&"salute",bow_phase,target,greeting)
	var poised:=smoothstep(.083,.916,air) if state=="" else .0
	gliding=lerpf(gliding,poised,1.-exp(-dt*21.))
	balance=fposmod(balance+dt/7.87,1.)
	BANK.read(&"balance",balance,target,gliding,Library.HEEL_R)

func _action(state: String,part: float,combo: int,power: float,dt: float) -> void:
	var hit:=state in ["cut","burst"]
	var change:=state!=last_action or part<last_part
	if change and hit:
		var link:=last_action=="guard" or (last_action in ["cut","burst"] and sword>.154)
		crossover=0. if link else 1.
		if crossover==0.: previous=pose.duplicate()
		clip=&"ascend" if state=="burst" else CUTS[combo]
	var rate:=1.-exp(-dt*19.)
	airborne=lerpf(airborne,float(state=="jump"),rate)
	if state=="jump": BANK.read(&"vault",part,target)
	if hit:
		sword=power
		BANK.read(clip,part,sword_pose)
		crossover=smoothstep(.0,.236,part) if crossover<1. else 1.
		for i in Library.STRIDE:
			if i>=Library.ARM_R and i<=Library.FORE_L:
				target[i]=previous[i].slerp(sword_pose[i],crossover) if crossover<1. else sword_pose[i]
			else:
				target[i]=target[i].lerp(sword_pose[i],power)
				if crossover<1.: target[i]=previous[i].lerp(target[i],crossover)
	else:
		sword=lerpf(sword,.0,rate)
	last_action=state
	last_part=part

func advance(dt: float,velocity: Vector3,foot,state: String,part: float,combo: int,power: float) -> void:
	delta=dt
	if dt<=0. and started: return
	var speed:=Vector2(velocity.x,velocity.z).length()
	_direction(foot,dt)
	_ground(speed,foot,state,dt)
	_defence(state,part,velocity,dt)
	_balance(foot.flight,state,dt)
	_action(state,part,combo,power,dt)
	var free:=state in ["","ready","cut","burst","jump","guard","evade"]
	var allowed:=float(free)*(1.-smoothstep(.02,.67,foot.flight))
	weight=lerpf(weight,allowed,1.-exp(-dt*23.))
	var follow:=1.-exp(-dt*(112. if state in ["cut","burst"] else 52.))
	for i in Library.STRIDE:
		pose[i]=pose[i].lerp(target[i],follow) if started else target[i]
	started=true

func leg_weight() -> float:
	var steps:=maxf(maxf(moving,braking*.69),dodge*.611)
	return clampf(maxf(steps,maxf(sword*.631,airborne*.896)),0.,1.)*weight

func foot_at(index: int,baseline: float) -> Vector3:
	var heel:=pose[Library.HEEL_R+index]
	var sign_:=(1. if index==0 else -1.)
	heel.x=sign_*maxf(.052,sign_*heel.x+.021)
	heel.y=maxf(.0,heel.y)+baseline
	return heel

func knee_at(index: int) -> Vector3:
	return pose[Library.KNEE_R+index]
