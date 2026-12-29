extends RefCounted
## Chapter transitions, recoverable checkpoints and optional challenges.
const Map = preload("res://world/atlas.gd")
const Intent = preload("res://systems/intent.gd")
const Pilot = preload("res://behaviour/pilot.gd")
const History = preload("res://behaviour/history.gd")
const Travel = preload("res://behaviour/travel.gd")
const Battle = preload("res://behaviour/combat.gd")
const Chase = preload("res://behaviour/pursuit.gd")
const Route = preload("res://behaviour/route.gd")
const Race = preload("res://behaviour/race.gd")

var logbook: History
var rider: Pilot
var travel: Travel
var duel: Battle
var pursuit: Chase
var race := Race.new()
var route: Route
var events := []
var clock := 0.
var wait := -1.
var encounter := ""
var wave := 0
var healing := 0.
var freeze := 0.
var tempo:=1.
var memory := 0.
var dead := false

func _init(journal: History) -> void:
	logbook=journal
	rider=Pilot.new(journal)
	travel=Travel.new(rider,events)
	duel=Battle.new(rider,events)
	pursuit=Chase.new(rider,duel,events)
	route=Route.new(rider,race)

func resume() -> void:
	var retry_tutor:=logbook.stage==1 and logbook.checkpoint==1 and dead
	duel.clear()
	race.live=false
	encounter=""
	route.pin=-1
	route.chime=0
	dead=false
	wait=-1.
	wave=0
	freeze=0
	tempo=1.
	rider.reset(Map.spawn(logbook.checkpoint))
	if logbook.stage==4:
		pursuit.start()
	elif logbook.stage==5:
		_titan()
	elif logbook.stage==6:
		rider.reset(Vector3(0,0,8))
	route.choose()
	route.refresh(duel.active)
	events.append(["scene"])
	if retry_tutor:
		rider.reset(Map.CENTRES[1]+Vector3(0.,0.,8.61))
		_enter("tutor",1)
		events.erase(["lesson","guard"])
		route.refresh(true)

func _titan() -> void:
	rider.reset(Vector3(7.39,0,5.141))
	rider.mana=78
	encounter="titan"
	duel.arena(Vector3.ZERO,12.11,["boss"])
	_face_guardian()
	events.append(["whale"])

func _face_guardian() -> void:
	var foe:=duel.focus
	var direction:=rider.pos-foe.pos
	foe.yaw=atan2(-direction.x,-direction.z)
	rider.face(-direction)
	rider.yaw=rider.facing
	rider.free_yaw=0

func _change(n: int,checkpoint: int) -> void:
	logbook.stage=n
	logbook.checkpoint=checkpoint
	route.pin=-1
	route.choose()
	events.append(["save"])
	events.append(["chapter",n])

func _seal(id: int) -> void:
	logbook.seals |= (1<<id)
	logbook.checkpoint=id
	route.pin=-1
	route.choose()
	_restore()
	events.append(["seal",id])
	if logbook.seals==28:
		_change(3,id)
	else:
		events.append(["save"])

func _restore() -> void:
	rider.hp=logbook.max_health()
	rider.flasks=logbook.medicine()
	rider.stamina=100
	rider.gain(36)
	events.append(["heal",rider.pos])

func _interact() -> void:
	var action := route.interaction
	if action=="":
		return
	if action=="track":
		travel.pilot.destination=Vector3.INF
		if not rider.air:
			travel.launch()
		rider.cruise=not rider.cruise
		rider.land=false
		return
	if action=="page":
		var id := route.fragment
		logbook.fragments |= (1<<id)
		rider.gain(39)
		events.append(["page",id])
		if route.pin==id:
			route.pin=-1
		route.choose()
		events.append(["save"])
	elif action=="bell":
		events.append(["bell",0])
		if logbook.stage==0:
			rider.state=""
			rider.velocity=Vector3.ZERO
			rider.pos.y=Map.surface(rider.pos)
			rider.swing_queue=0.
			_change(1,0)
			events.append(["lesson","ride"])
		else:
			_restore()
	elif action.begins_with("chime"):
		var n := action.to_int()
		events.append(["bell",n+1])
		if n==Route.ORDER[route.chime]:
			route.chime+=1
			if route.chime==3:
				_seal(2)
				route.chime=0
			else:
				events.append(["note","余音未散 · 再寻「%s」"%Route.SHORT[Route.ORDER[route.chime]]])
		else:
			route.chime=0
			events.append(["note","次序有误，先鸣东边的泉钟"])
	elif action=="trial":
		if not rider.air:
			travel.launch()
		rider.cruise=false
		race.begin(rider.pos,duel.difficulty)
		events.append(["lesson","wind"])
	elif action=="pursue":
		_change(4,5)
		pursuit.start()
		events.append(["whale"])
		events.append(["scene"])
		events.append(["lesson","sky"])
	elif action=="release":
		logbook.ending=2 if logbook.fragments==1023 else 1
		_change(7,0)
		events.append(["finale",logbook.ending])
	elif action=="survive":
		_enter("endless",1)
	elif action=="guardian":
		_enter("qilin" if route.current==8 else "luan",route.current)

func _enter(kind: String,isle: int) -> void:
	encounter=kind
	if logbook.checkpoint!=isle:
		logbook.checkpoint=isle
		events.append(["save"])
	wave=1
	var center: Vector3=Map.CENTRES[isle]
	travel.touchdown(center.y)
	rider.invulnerable=1.27
	if kind=="tutor":
		duel.arena(center,11.57,["tutor"])
		_face_guardian()
		events.append(["lesson","guard"])
	elif kind=="foundry":
		duel.arena(center,12.45,["guard","priest"])
		events.append(["lesson","ward"])
	elif kind=="endless":
		duel.arena(center,11.64,["elite","guard"])
		events.append(["note","无尽试剑　·　第一阵"])
	elif kind in ["qilin","luan"]:
		duel.arena(center,10.54,[kind])
		_face_guardian()
		events.append(["lesson",kind])

func _complete_wave() -> void:
	wait=-1
	duel.clear()
	match encounter:
		"tutor":
			_change(2,1)
			_restore()
			events.append(["lesson","rune"])
		"foundry":
			if wave<3:
				wave+=1
				rider.gain(21)
				rider.hp=minf(logbook.max_health(),rider.hp+29)
				duel.arena(Map.CENTRES[3],12.45,["guard","guard","priest"] if wave==2 else ["elite","priest"])
				events.append(["note","赤霄崖　·　第 %d 阵"%wave])
				return
			_seal(3)
		"titan":
			_change(6,5)
			events.append(["scene"])
		"qilin","luan":
			var id:=8 if encounter=="qilin" else 9
			var first:=not logbook.bonded(id)
			logbook.bonds|=1<<(id-8)
			_restore()
			var gift:="麒麟随行　·　完美弹反回复 8 点气血" if id==8 else "青鸾伴飞　·　回春药上限增至 4"
			events.append(["note",gift if first else "再会有期　·　气血已恢复"])
			events.append(["save"])
		"endless":
			logbook.best_wave=maxi(logbook.best_wave,wave)
			wave+=1
			var enemies := ["guard","guard","priest"] if wave%3 else ["boss"]
			if wave%4==0:
				enemies=["elite","priest","elite"]
			duel.arena(Map.CENTRES[1],11.64,enemies,1.+.073*wave)
			rider.hp=minf(logbook.max_health(),rider.hp+54)
			rider.gain(42)
			if wave%3==0:
				rider.flasks=mini(logbook.medicine(),rider.flasks+1)
			events.append(["note","无尽试剑　·　第 %d 阵"%wave])
			events.append(["save"])
			return
	encounter=""

func _trial(dt: float) -> void:
	match race.tick(dt,rider.pos):
		"gate":
			rider.gain(9)
			events.append(["gate",rider.pos])
		"miss":
			retry_race()
		"win":
			if logbook.record==0 or logbook.record>race.time:
				logbook.record=race.time
			if not logbook.earned(4):
				_seal(4)
			else:
				events.append(["save"])
			events.append(["note","逐风完成　%.1f 秒　·　最佳 %.1f 秒"%[race.time,logbook.record]])
			route.pin=-1
			route.choose()
			travel.touchdown(Map.CENTRES[4].y)
			rider.pos=Map.CENTRES[4]+Vector3(0,0,2.9)

func retry_race() -> void:
	race.live=false
	rider.reset(Map.CENTRES[4]+Vector3(0,0,3.6))
	events.append(["scene"])
	events.append(["note","已回到栖鹤岭，可再次试炼"])

func _free_roam(input: Intent) -> void:
	if logbook.stage==6:
		if input.pressed("use"):
			_interact()
		return
	var p := rider.pos
	var i := route.current
	if i>=0 and (not rider.air or p.distance_to(Map.CENTRES[i])<10):
		if not (logbook.visited & (1<<i)):
			logbook.visited|=1<<i
			events.append(["visit",i])
		if not rider.air and logbook.stage>0 and logbook.checkpoint!=i and rider.state=="":
			logbook.checkpoint=i
			events.append(["save"])
		if route.pin==i and not rider.air and p.distance_to(route.target)<7.15 and (logbook.found(i) or route.pin in route.places()):
			route.pin=-1
			route.choose()
		if i==3 and logbook.stage==2 and not logbook.earned(3) and p.distance_to(Map.CENTRES[3])<11.74:
			_enter("foundry",3)
			return
	if input.pressed("use"):
		_interact()

func update(dt: float,input: Intent) -> void:
	if dead:
		return
	logbook.time+=dt
	if freeze>0:
		freeze-=dt
		return
	tempo=duel.pace(dt) if encounter=="tutor" else 1.
	dt*=tempo
	clock+=dt
	rider.advance(dt)
	if rider.hp<=0:
		if rider.fraction()>=1.:
			dead=true
			events.append(["lost"])
			events.append(["save"])
		return
	if encounter=="tutor" and wait>0.:
		input=Intent.new()
		rider.swing_queue=0.
	if logbook.stage==4:
		pursuit.step(dt,input)
		if pursuit.clear and rider.hp>0:
			_change(5,5)
			_titan()
			events.append(["scene"])
			events.append(["lesson","boss"])
		return
	rider.yaw=wrapf(rider.yaw-input.look.x,-PI,PI)
	rider.pitch=clampf(rider.pitch-input.look.y,-1.07,.91)
	if input.look.length()>.002:
		rider.free_yaw=1.41
	route.refresh(duel.active)
	if not duel.active and not race.live:
		_free_roam(input)
		if logbook.stage==4:
			return
	if race.live:
		_trial(dt)
	duel.step(dt,input)
	var arena := duel.active or logbook.stage==6
	var center := Vector3.ZERO if logbook.stage==6 else duel.middle
	travel.step(dt,input,route.target,arena,center,duel.size)
	if logbook.stage==1 and not arena and rider.pos.distance_to(Map.CENTRES[1])<10.:
		if rider.air: rider.land=true
		else: _enter("tutor",1)
	if duel.active and duel.nearest()==null:
		if wait<0:
			wait=1.227
		wait-=dt
		if wait<=0:
			_complete_wave()
	route.refresh(duel.active)
