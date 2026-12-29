extends RefCounted
## Relative coordinates keep the whale, its captors and the player together over a long flight.
const Pilot = preload("res://behaviour/pilot.gd")
const Intent = preload("res://systems/intent.gd")
const Combat = preload("res://behaviour/combat.gd")
const WAVES := [2,3,4,3]
var a: Pilot
var duel: Combat
var events: Array
var clock := 0.
var round_time := 0.
var wave := 0
var locks := []
var darts := []
var launch_delay := 0.
var immunity := 0.
var breath := 0.0
var completed := 0
var victim := -1
var distance := 0.
var last_spawn := 0
var clear := false

func _init(player: Pilot,battle: Combat,queue: Array) -> void:
	a=player
	duel=battle
	events=queue

func start() -> void:
	a.reset(Vector3(0,78,0))
	a.air=true
	a.pitch=0
	a.mana=78
	a.velocity=Vector3.ZERO
	clock=0
	wave=0
	distance=0
	completed=0
	breath=0
	launch_delay=0
	victim=-1
	clear=false
	darts.clear()
	_next()

func _next() -> void:
	round_time=0
	last_spawn=0
	locks.clear()
	for i in WAVES[wave]:
		var hp: float = [113.0,151.,190.][duel.difficulty]
		var u: float = (float(i)+.5)/WAVES[wave]
		locks.append({"pos":Vector3(0,80,-83),"hp":hp,"max":hp,"unit":u,"i":i,"hit":0.,"charge":2.1+i*.611})
	events.append(["chain",wave])
	_pick()

func _pick() -> void:
	victim=-1
	var best := INF
	for i in locks.size():
		if locks[i].hp<=0:
			continue
		var diff: Vector3 = locks[i].pos-a.pos
		var score := absf(diff.x)+absf(diff.y)*.76+absf(diff.z)*.24
		if score<best:
			best=score
			victim=i

func _target(lock: Dictionary) -> Vector3:
	var i: int = lock.i
	var x := (float(lock.unit)-.5)*37.+4.18*sin(clock*.733+i*1.3)
	var y := 79.+6.*cos(clock*.823+float(i)+wave)
	var z := -26.-4.*sin(clock*.4+i)-61.*(1.-smoothstep(0.,3.8,round_time))
	return Vector3(x,y,z)

func beast() -> Vector3:
	return Vector3(57+5*sin(clock*.235),88+5*cos(clock*.357),-32+33*sin(clock*.139))

func step(dt: float,input: Intent) -> void:
	clock+=dt
	round_time+=dt
	distance+=dt*(49 if a.state=="evade" else 32)
	launch_delay=maxf(0.,launch_delay-dt)
	immunity=maxf(0.,immunity-dt)
	if input.pressed("heal") and a.heal():
		events.append(["heal",a.pos])
	if input.pressed("dodge") and a.stamina>21:
		a.begin("evade",.411)
		a.invulnerable=.623
		a.stamina-=21
		a.roll=Vector3(1 if input.move.x>=0 else -1,0,0)
		events.append(["evade",a.pos])
	var y := clampf(input.move.y+input.hover+float(input.down("jump"))-float(input.down("sink")),-1,1)
	var move := Vector3(input.move.x*18,y*13,0)
	if a.state=="evade":
		move+=a.roll*28.
	a.velocity=a.velocity.lerp(move,1.-exp(-dt*9.1))
	a.pos=(a.pos+a.velocity*dt).clamp(Vector3(-17,68,0),Vector3(17,90,0))
	a.bank=lerpf(a.bank,a.velocity.x/20.,1.-exp(-dt*12))
	a.facing=-a.bank*.49
	if input.down("guard") and a.state=="":
		a.begin("guard",1.2)
	if not input.down("guard") and a.state=="guard":
		a.state=""
	for lock in locks:
		if lock.hp<=0:
			continue
		lock.pos=_target(lock)
		lock.hit=maxf(0.,lock.hit-dt*4)
		lock.charge-=dt
		if lock.charge<=0:
			_volley(lock)
			lock.charge=3.96-wave*.402
	_pick()
	if victim>=0:
		if input.down("cut") and launch_delay<=0:
			_shoot(locks[victim],17)
			launch_delay=.246
		if input.pressed("cast") and a.throw_cd<=0:
			for lock in locks:
				if lock.hp>0:
					_shoot(lock,37)
			a.throw_cd=3.57
		if input.pressed("burst") and a.mana>=75 and a.burst_cd<=0:
			a.mana-=75
			a.burst_cd=5.
			events.append(["unleash",a.pos])
			for lock in locks:
				if lock.hp>0:
					_shoot(lock,69)
			darts.clear()
			a.invulnerable=.7
	for i in range(darts.size()-1,-1,-1):
		var d: Dictionary = darts[i]
		d.pos+=d.dir*dt
		if d.pos.distance_to(a.pos+Vector3.UP*.78)<1.64 and a.invulnerable<=0:
			if a.state=="guard" and a.elapsed<.43:
				a.gain(23)
				a.invulnerable=.54
				a.journal.deflects+=1
				events.append(["parry",a.pos])
				if victim>=0:
					_shoot(locks[victim],39)
			else:
				duel.take([9.,17.,23.][duel.difficulty])
			darts.remove_at(i)
		elif d.pos.z>6:
			darts.remove_at(i)
	if victim<0:
		breath+=dt
		if breath>=2.16:
			breath=0
			wave+=1
			if wave>=WAVES.size():
				clear=true
			else:
				a.hp=minf(a.hp+17,a.journal.max_health())
				_next()

func _shoot(lock: Dictionary,damage: float) -> void:
	if lock.hp<=0: return
	var origin:=a.pos+Vector3.UP*1.1
	events.append(["ray",origin,lock.pos])
	var hit := damage*a.journal.strength()
	lock.hp-=hit
	lock.hit=1.
	a.gain(3.7)
	if lock.hp<=0:
		completed+=1
		events.append(["fall",lock.pos,1.25])
	else:
		events.append(["hit",lock.pos,int(hit)])

func _volley(lock: Dictionary) -> void:
	var delta: Vector3 = a.pos+Vector3.UP*.81-lock.pos
	var count := 1 if wave<=1 else 3
	for i in count:
		var angle := (i-1)*.179 if count>1 else 0.
		darts.append({"pos":lock.pos,"dir":delta.normalized().rotated(Vector3.UP,angle)*(23.+wave*2.5)})
	events.append(["cast",lock.pos])
