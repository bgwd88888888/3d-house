extends "res://behaviour/sentinel.gd"
## A fencing lesson in two phrases. Only the spirit moves during the sidestep.
const TURN=.54
const CONTACT=.408
const PARRY=.341
const DODGE=preload("res://behaviour/pilot.gd").EVADE_PROTECTION
var center: Vector3
var origin: Vector3
var across: Vector3
var swing:=0
var motion:=Vector3.ZERO
var side:=1.

func _init(index: int,where: Vector3,role: String,difficulty: int,cycle: int,factor: float,ring: Vector3) -> void:
	super(index,where,role,difficulty,cycle,factor)
	center=ring
	poise_limit=103. if hard else 91.
	pattern=0
	enter("idle",.486)

func move_name() -> String:
	return ["拂柳","断水","","回澜"][attack]

func radius() -> float:
	return 5.25 if attack==3 else (3.16 if attack==1 else 3.38)

func reach() -> float:
	return 4.64 if attack==1 else 4.05

func to_contact() -> float:
	if mode=="wind": return length-clock+CONTACT*(.478 if angry else .538)
	if mode=="strike" and not fired: return length*CONTACT-clock
	return INF

func respond_now() -> bool:
	# Wind and strike advance on separate ticks. Allow for their boundary.
	return to_contact()<=(PARRY if attack<2 else DODGE)-1./60.

func pace() -> float:
	if hard or attacks!=1: return 1.
	var left:=to_contact()
	return 1.-.59*(1.-smoothstep(.343,.64,left))

func multiplier() -> float:
	match mode:
		"broken": return 1.46
		"wind": return .69
		"strike": return .57
		"recover": return 1.24
	return .95

func avoid_hit() -> bool:
	return mode=="shift" and phase()<.833

func clip(amount: float) -> float:
	return minf(amount,hp if angry else maxf(0.,hp-maximum*TURN))

func phase_turn(hero: Vector3,events: Array) -> bool:
	if angry or hp>maximum*TURN+.001: return false
	angry=true
	poise=0.
	hurt=0.
	rally=false
	break_lock=2.17
	swing=0
	_shift(hero,1.056)
	events.append(["reflection",pos,across])
	return true

func _shift(hero: Vector3,duration: float) -> void:
	origin=pos
	var radial:=(pos-hero).normalized()
	var desired:=hero+radial.rotated(Vector3.UP,side*1.296)*4.043
	var other:=hero+radial.rotated(Vector3.UP,-side*1.296)*4.043
	if desired.distance_to(center)>9.26 and other.distance_to(center)<desired.distance_to(center):
		desired=other
	across=center+(desired-center).limit_length(10.15)
	across.y=center.y
	side=-side
	enter("shift",duration)

func _wind(hero: Vector3,kind: int,seconds: float) -> void:
	attack=kind
	attacks+=1
	target=hero
	enter("wind",seconds*(.93 if hard else 1.))

func _choose(hero: Vector3) -> void:
	if angry:
		var kind: int=[3,0,1,0][swing%4]
		_wind(hero,kind,1.16 if kind==3 else .789)
	else:
		var kind:=swing%2
		_wind(hero,kind,1.186 if swing==0 else (1.02 if kind else .869))
	swing+=1

func _face(hero: Vector3,dt: float) -> void:
	var d:=hero-pos
	yaw=lerp_angle(yaw,atan2(-d.x,-d.z),1.-exp(-dt*14.7))
	target=hero

func step(dt: float,hero: Vector3,events: Array) -> bool:
	clock+=dt
	hurt=maxf(0.,hurt-dt*5.6)
	break_lock=maxf(0.,break_lock-dt)
	speed=0.
	motion=Vector3.ZERO
	if hp<=0.: return false
	var start:=pos
	var hit:=_advance(dt,hero,events)
	motion=Basis(Vector3.UP,-yaw)*(pos-start)/dt
	speed=motion.length()
	return hit

func _advance(dt: float,hero: Vector3,events: Array) -> bool:
	var p:=phase()
	var delta:=hero-pos
	delta.y=0.
	var distance:=delta.length()
	var toward:=delta.normalized()
	if mode in ["idle","hunt","shift"] or mode=="wind" and p<.64 or mode=="recover" and p>.46:
		_face(hero,dt)
	match mode:
		"idle":
			if p>=1.: enter("hunt",1.)
		"hunt":
			var lunge:=4.65 if not angry else 4.86
			if distance<=lunge:
				_choose(hero)
			else:
				var circle:=.231*sin(clock*3.3)*side
				var pace:=lerpf(2.14,6.48,smoothstep(.0,.46,clock))
				pos+=toward.rotated(Vector3.UP,circle)*dt*pace
		"shift":
			var k:=smoothstep(.15,.74,p)
			var bend:=(across-origin).cross(Vector3.UP).normalized()
			pos=origin.lerp(across,k)+bend*sin(k*PI)*1.18*side
			if p>=1.:
				if distance>5.: enter("hunt",1.)
				else: _choose(hero)
		"wind":
			if p<.51 and distance>2.47:
				pos+=toward*dt*1.717
			if p>=1.:
				anchor=pos
				enter("strike",.478 if angry else .538)
				events.append(["swoosh",pos,attack])
		"strike":
			var gap:=target-anchor
			gap.y=0.
			pos=anchor+gap.normalized()*clampf(gap.length()-1.86,0.,2.67)*smoothstep(.0,.392,p)
			if not fired and p>=CONTACT:
				fired=true
				return true
			if p>=1.:
				if angry and attack==0 and not rally:
					rally=true
					_wind(hero,1,.579)
				else:
					rally=false
					enter("recover",1.132 if attack!=0 else .896)
		"recover","broken":
			if p>=1.:
				if angry and swing%4==0:
					_shift(hero,.694)
					events.append(["sidestep",pos,across])
				else: enter("hunt",1.)
	return false
