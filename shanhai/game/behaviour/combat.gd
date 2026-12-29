extends RefCounted

const Rider = preload("res://behaviour/pilot.gd")
const Enemy = preload("res://behaviour/sentinel.gd")
const Tutor=preload("res://behaviour/sword_spirit.gd")
const Intent = preload("res://systems/intent.gd")
var a: Rider
var events: Array
var enemies: Array[Enemy] = []
var serial := 0
var focus: Enemy
var middle := Vector3.ZERO
var size := 12.
var difficulty := 1
var hits := 0
var hit_delay := 0.
var weather:=preload("res://behaviour/tempest.gd").new()
var evaded:=false
var focus_auto := true
var active := false
var release:=0.

func _init(hero: Rider, queue: Array) -> void:
	a=hero
	events=queue

func clear() -> void:
	enemies.clear()
	weather.clear()
	focus=null
	a.lock=false
	hits=0
	hit_delay=0
	release=0.
	active=false

func pace(dt: float) -> float:
	release=maxf(0.,release-dt)
	if release>0.: return .31+.69*(1.-smoothstep(.0,.219,release))
	return focus.pace() if focus is Tutor else 1.

func summon(role: String,offset: Vector3,factor := 1.) -> void:
	serial+=1
	var mob: Enemy
	if role=="tutor":
		mob=Tutor.new(serial,middle+offset,role,difficulty,a.journal.cycle,factor,middle)
	else:
		mob=Enemy.new(serial,middle+offset,role,difficulty,a.journal.cycle,factor)
	enemies.append(mob)
	if focus==null:
		focus=mob
	events.append(["entry",mob.pos,mob.scale,role])

func arena(center: Vector3,radius: float,roles: Array,factor := 1.) -> void:
	clear()
	middle=center
	size=radius
	active=true
	a.lock=focus_auto
	a.cruise=false
	a.air=false
	for i in roles.size():
		var offset := Vector3(((i+1.)/(roles.size()+1.)-.5)*15,0, -4+abs(i-1))
		summon(roles[i],offset,factor)

func nearest() -> Enemy:
	var d := INF
	var victim: Enemy
	for e in enemies:
		if e.hp>0:
			var distance := e.pos.distance_squared_to(a.pos)
			if distance<d:
				d=distance
				victim=e
	return victim

func select() -> void:
	if not a.lock:
		focus=nearest()
		a.lock=focus!=null
		return
	var index := enemies.find(focus)
	for j in range(index+1,enemies.size()):
		if enemies[j].hp>0:
			focus=enemies[j]
			return
	a.lock=false

func aim(dt: float) -> void:
	if focus==null or focus.hp<=0:
		focus=nearest()
	if focus==null:
		a.lock=false
		return
	if a.lock:
		var dir := focus.pos-a.pos
		var angle := atan2(-dir.x,-dir.z)
		if a.free_yaw<=0:
			a.yaw=lerp_angle(a.yaw,angle,1-exp(-dt*5.15))
			a.pitch=lerpf(a.pitch,-.159+focus.scale*.035,1-exp(-dt*5))
		a.face(dir,1-exp(-dt*17))

func step(dt: float,input: Intent) -> void:
	hit_delay=maxf(0,hit_delay-dt)
	if hit_delay<=0:
		hits=0
	if input.pressed("lock"):
		select()
	aim(dt)
	guard(input)
	_decisions(input)
	_offensive(input)
	for e in enemies:
		if e.step(dt,a.pos,events):
			_impact(e)
		if e.hp>0:
			_separate(e)
	if active and not weather.fields.is_empty():
		var strike:=weather.progress(dt,a.pos,events)
		if strike>0:
			if a.invulnerable>0:
				_perfect_step()
			else:
				take(strike)
	if active and nearest()==null:
		a.lock=false
		focus=null

func _separate(e: Enemy) -> void:
	if e is Tutor and e.avoid_hit(): return
	var diff := e.pos-a.pos
	diff.y=0
	var minimum := 1.834 if e is Tutor else e.scale*1.58+.36
	if diff.length()<minimum:
		var push := diff.normalized()*(minimum-diff.length())
		if a.state!="evade":
			a.pos-=push*.74
			e.pos+=push*.26
	for other in enemies:
		if e==other or other.hp<=0:
			continue
		var v := e.pos-other.pos
		var radius := (e.scale+other.scale)*1.41
		if v.length()<radius:
			e.pos+=v.normalized()*(radius-v.length())*.54
	e.pos=middle+(e.pos-middle).limit_length(size-1.)
	e.pos.y=middle.y

func guard(input: Intent) -> void:
	var lesson:=focus is Tutor
	if lesson and input.pressed("guard") and a.state!="guard": a.guard_queue=.152
	if a.state=="guard" and not input.down("guard") and a.elapsed>=(.356 if lesson else .235):
		a.state=""
	var cancel:=false
	if lesson and a.state=="cut" and focus.attack<2:
		cancel=focus.to_contact()<=Tutor.PARRY
	if (input.down("guard") or a.guard_queue>0.) and a.stamina>=6 and a.parry_cd<=0 and (a.usable() or cancel) and a.state!="guard" and not a.air:
		a.guard_queue=0.
		if lesson: a.swing_queue=0.
		a.begin("guard",8)
		events.append(["block",a.pos])

func _decisions(input: Intent) -> void:
	if input.pressed("heal") and a.heal():
		events.append(["heal",a.pos])
	if a.air:
		if input.pressed("cut") or input.pressed("cast"):
			if a.state!="throw" and a.throw_cd<=0:
				_throw(null)
		return
	if input.pressed("dodge") and a.stamina>=21 and a.state not in ["hurt","evade","burst","down","throw"]:
		evaded=false
		a.begin("evade",.403)
		a.stamina-=21
		a.invulnerable=Rider.EVADE_PROTECTION
		a.roll=a.direction()*input.move.y + Vector3(cos(a.yaw),0,-sin(a.yaw))*input.move.x
		if a.roll.length()<.11:
			a.roll=-a.direction()
		a.roll=a.roll.normalized()
		events.append(["evade",a.pos])
		return
	if input.pressed("cut"):
		a.swing_queue=.258
	if not a.usable() or a.state=="jump":
		return
	var victim := focus if a.lock else nearest()
	if input.pressed("burst"):
		if a.mana>=75 and a.burst_cd<=0:
			a.mana-=75
			a.burst_cd=4.1
			a.begin("burst",1.108)
			a.invulnerable=.947
			events.append(["unleash",a.pos])
			return
		else:
			events.append(["note","剑意未满 · 命中或弹反可积攒剑意"])
	if input.pressed("cast") and a.throw_cd<=0:
		_throw(victim)
		return
	if (a.swing_queue>0 or input.down("cut")) and a.state!="guard" and (a.state!="cut" or a.fraction()>=.775):
		a.swing_queue=0
		a.combo = (a.combo+1)%3 if a.chain>0 else 0
		a.chain=.86
		a.begin("cut",Rider.CUT_LENGTH[a.combo])
		if victim!=null and victim.pos.distance_to(a.pos)<6.81:
			a.face(victim.pos-a.pos)
			if victim is Tutor and not victim.avoid_hit():
				var gap:=victim.pos.distance_to(a.pos)
				if gap<=3.97: a.closing_step=clampf(gap-2.034,0.,1.387)
		events.append(["slash",a.pos,a.combo])

func _throw(target: Enemy) -> void:
	a.fly_before=a.air
	a.begin("throw",1.038)
	a.throw_cd=3.82
	a.outgoing=true
	a.arc_begin=a.pos+Vector3.UP*(.09 if a.air else 1.13)
	a.arc_end=a.arc_begin+a.aim()*(32. if a.air else 18.0)
	if target!=null:
		a.face(target.pos-a.pos)
		a.arc_end=target.pos+Vector3.UP*1.65*target.scale
	a.projectile=a.arc_begin
	events.append(["hurl",a.arc_begin])

func _offensive(input: Intent) -> void:
	if a.state=="cut" and a.fraction()>Rider.CONTACT[a.combo] and a.strikes==0:
		a.strikes=1
		var r: float = [2.86,3.13,3.42][a.combo]
		var dir := Vector3(-sin(a.facing),0,-cos(a.facing))
		for e in enemies:
			var v := e.pos-a.pos
			var range_limit:=2.359 if e is Tutor else r+e.scale
			if e.hp>0 and v.length()<range_limit and v.normalized().dot(dir)>-.079:
				_damage(e,[19.,22.,34.][a.combo],13+a.combo*5)
	if a.state=="burst" and a.fraction()>.204+.182*a.strikes and a.strikes<4:
		a.strikes+=1
		events.append(["nova",a.pos,a.strikes])
		var frost:=a.strikes==2 and a.journal.bonded(8)
		var plume:=a.strikes==4 and a.journal.bonded(9)
		for e in enemies:
			if e.hp>0 and e.pos.distance_to(a.pos)<10.4:
				_damage(e,61 if plume else 43,43 if frost else 23)
	if a.state=="throw":
		var p := a.fraction()
		var returning := p>=.57 or (p>.16 and (input.pressed("cast") or input.pressed("cut")))
		if a.outgoing and (p>.33 or returning):
			a.outgoing=false
			for e in enemies:
				if e.hp>0 and e.pos.distance_to(a.arc_end)<4.57:
					_damage(e,45,28)
		if returning and p<.57:
			a.elapsed=a.duration*.57
			p=.57
			if a.air:
				a.velocity=(a.arc_end-a.pos).normalized()*53
			elif focus!=null and focus.hp>0:
				var step := (focus.pos-a.pos).normalized()
				a.pos=focus.pos-step*(focus.scale*1.88+.86)
				events.append(["evade",a.pos])
		if p<.57:
			a.projectile=a.arc_begin.lerp(a.arc_end,smoothstep(0,.34,p))
		else:
			a.projectile=a.arc_end.lerp(a.pos+Vector3.UP*(.08 if a.air else .87),smoothstep(.57,1,p))
		if p>=1.0:
			for e in enemies:
				var to := a.arc_end
				to.y=a.pos.y
				var q := Geometry3D.get_closest_point_to_segment(e.pos,a.pos,to)
				if e.hp>0 and q.distance_to(e.pos)<2.56:
					_damage(e,28,16)
			a.state=""
			events.append(["recall",a.pos])

func _damage(e: Enemy,raw: float,stagger: float) -> void:
	if e.hp<=0 or (e is Tutor and e.avoid_hit()):
		return
	var amount := raw*a.journal.strength()*e.multiplier()
	if e is Tutor: amount=e.clip(amount)
	e.hp=maxf(0,e.hp-amount)
	e.hurt=.886
	if e.mode!="broken" and e.break_lock<=0:
		e.poise+=stagger
	a.gain(4.8)
	hits+=1
	hit_delay=2.41
	var contact:=e.pos+Vector3.UP*e.scale*2.12
	if e is Tutor and a.state=="cut":
		contact=e.pos+(a.pos-e.pos).normalized()*.213+Vector3.UP*[1.17,1.29,1.36][a.combo]
	events.append(["hit",contact,int(amount)])
	if e is Tutor and e.phase_turn(a.pos,events):
		release=.266
		return
	if e.hp<=0:
		if e is Tutor:
			release=.49
			events.append(["farewell",e.pos])
		e.enter("dead",1.17)
		a.journal.victories+=1
		events.append(["fall",e.pos,e.scale])
	elif e.poise>=e.poise_limit and e.mode!="broken":
		e.break_posture(1.52 if e.boss else 1.06)
		events.append(["break",e.pos])

func _impact(e: Enemy) -> void:
	events.append(["shock",e.target if e.attack==2 else e.pos,e.attack,e.scale,e.role_name])
	if e.boss:
		weather.follow(e,a.pos,middle,size)
	if not e.hits(a.pos):
		return
	if a.invulnerable>0:
		_perfect_step()
		return
	var guardable := e.attack<2
	if guardable and a.state=="guard":
		if a.elapsed<(Tutor.PARRY if e is Tutor else .263):
			a.journal.deflects+=1
			if a.journal.bonded(8):
				a.hp=minf(a.journal.max_health(),a.hp+8)
			a.invulnerable=.48
			a.gain(32)
			a.stamina=100
			e.break_posture(1.79)
			if e is Tutor: release=.385
			var clash:=a.pos+(e.pos-a.pos).normalized()*.78+Vector3.UP*1.34
			events.append(["parry",a.pos,clash])
			_damage(e,41.,0)
			return
		var price := 36 if e.attack==0 else 60
		if a.stamina>=price:
			a.stamina-=price
			a.gain(10)
			a.invulnerable=.31
			events.append(["clash",a.pos])
			return
		a.parry_cd=.83
		a.stamina=0
	take([19.,34.,25.,28.][e.attack]*e.damage*(1.12 if e.boss else .86))

func _perfect_step() -> void:
	if a.state=="evade" and a.elapsed<=.18 and not evaded:
		evaded=true
		a.gain(18)
		a.stamina=minf(a.stamina+15,100)
		events.append(["perfect",a.pos])

func take(amount: float) -> void:
	if a.invulnerable>0 or a.hp<=0:
		return
	a.hp=maxf(0,a.hp-amount)
	a.invulnerable=.886
	a.impact=1
	a.gain(9)
	if a.hp==0:
		a.begin("down",1.61)
		a.journal.falls+=1
	elif not a.air:
		a.begin("hurt",.277)
	events.append(["wound",a.pos])
