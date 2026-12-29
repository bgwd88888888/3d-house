extends RefCounted
## End-to-end input driver. No direct repositioning or modification of health, enemies or unlocks.
const Journey=preload("res://behaviour/journey.gd")
const Book=preload("res://behaviour/history.gd")
const Controls=preload("res://systems/intent.gd")
const Islands=preload("res://world/atlas.gd")
const Spires=preload("res://behaviour/race.gd")
const DT:=1./60
var book:=Book.new()
var game:=Journey.new(book)
var a:=game.rider
var route:=game.route
var hits:=0
var bells:=0
var breaks:=0
var damage:=0
var clock:=0
var errors:=0

func _init(difficulty:=1) -> void:
	game.duel.difficulty=difficulty
	game.resume()

func tick(control: Controls=null) -> void:
	game.update(DT,control if control else Controls.new())
	for e: Array in game.events:
		match e[0]:
			"hit": hits+=1
			"bell": bells+=1
			"break": breaks+=1
			"wound": damage+=1
	clock+=1
	game.events.clear()

func press(id: String) -> void:
	var control:=Controls.new()
	control.actions[id]=true
	tick(control)

func require(ok: bool,message: String) -> bool:
	if not ok:
		errors+=1
		print("FAIL ",message," stage ",book.stage," at ",a.pos," objective ",route.objective," interaction ",route.label," state ",a.state)
	return ok

func walk(target: Vector3,radius: float) -> bool:
	for i in 630:
		if a.pos.distance_to(target)<radius:
			return true
		var control:=Controls.new()
		var delta:=(target-a.pos).normalized()
		control.move=Vector2(delta.dot(Vector3(cos(a.yaw),0,-sin(a.yaw))),delta.dot(a.direction()))
		tick(control)
	return require(false,"walking to "+str(target))

func set_pin(id: int) -> void:
	route.pin=id
	route.choose()
	route.refresh(false)

func sail(dest: int,pin:=true) -> bool:
	if pin:
		set_pin(dest)
	if not require(route.interaction=="track","start flight %s"%dest):
		return false
	press("use")
	for i in 2020:
		tick()
		if not a.air:
			break
	return require(not a.air and route.current==dest,"land %d"%dest)

func fight(parry:=true,power:=true,stop_at:=0) -> bool:
	if not require(game.duel.active,"enter arena"):
		return false
	for i in 8400:
		if not game.duel.active or stop_at>0 and game.wave>=stop_at:
			return true
		if game.dead: return require(false,"survive encounter")
		tick(swordplay(parry,power))
	return require(false,"duel timeout")

func swordplay(parry: bool,power: bool) -> Controls:
	var control:=Controls.new()
	var victim:=game.duel.nearest()
	if victim==null: return control
	var dir: Vector3=victim.pos-a.pos
	if dir.length()>victim.scale+1.72:
		control.move=Vector2(dir.dot(Vector3(cos(a.yaw),0,-sin(a.yaw))),dir.dot(a.direction())).normalized()
	if a.hp<book.max_health()*.49 and a.flasks>0: control.actions["heal"]=true
	if parry:
		for enemy in game.duel.enemies:
			if enemy.hp<=0 or not enemy.hits(a.pos): continue
			if enemy.mode=="wind" and enemy.length-enemy.clock<.298:
				return control
			if enemy.mode=="strike" and not enemy.fired:
				if enemy.attack<2:
					control.held["guard"]=true
				else:
					control.actions["dodge"]=true
				return control
	if power and a.mana>=75 and not a.burst_cd and dir.length()<9.4:
		control.actions["burst"]=true
	elif power and a.throw_cd==0 and dir.length()>4. and not a.state:
		control.actions["cast"]=true
	elif dir.length()<victim.scale+2.97:
		control.held["cut"]=true
	return control

func bells_trial() -> bool:
	if not sail(2):
		return false
	for chime in 3:
		if chime>0 and not walk(Islands.CENTRES[2]+Vector3(0,0,3),1.): return false
		if not walk(route.target,3.63): return false
		if not require(route.interaction.begins_with("chime"),"bell interaction"): return false
		press("use")
		tick()
	return require(book.earned(2),"claim bell seal")

func air_course() -> bool:
	if not sail(4):
		return false
	if not require(route.interaction=="trial","find start"): return false
	press("use")
	for i in 7200:
		if not game.race.live:
			break
		var control:=Controls.new()
		var aim: Vector3=Spires.PATH[game.race.ring]-a.pos-a.velocity*.13
		var yaw:=atan2(-aim.x,-aim.z)
		var pitch:=atan2(aim.y,Islands.horizontal(aim).length())
		control.look.x=clampf(angle_difference(yaw,a.yaw),-.078,.078)
		control.look.y=clampf(a.pitch-pitch,-.08,.08)
		if absf(angle_difference(yaw,a.yaw))<.63:
			control.move.y=.86
		tick(control)
	return require(book.earned(4),"race ring %d"%game.race.ring)

func chase() -> bool:
	if not sail(5): return false
	if not require(route.interaction=="pursue","find sky gate"): return false
	press("use")
	for i in 6600:
		if book.stage==5 or game.dead:
			break
		var control:=Controls.new()
		control.move=Vector2(cos(i*.023),sin(i*.023))
		control.held["cut"]=true
		if a.burst_cd==0 and a.mana>=75: control.actions["burst"]=true
		if a.throw_cd==0: control.actions["cast"]=true
		if a.hp<book.max_health()*.49: control.actions["heal"]=true
		tick(control)
	return require(book.stage==5 and game.pursuit.completed==12,"break all twelve locks")

func intro() -> bool:
	press("use")
	if not require(book.stage==1,"ring starting bell"):
		return false
	if not sail(1,false) or not fight(): return false
	return require(book.stage==2,"unlock three seals")

func trials() -> bool:
	for id in [0,1]: book.improve(id)
	if not bells_trial(): return false
	if not sail(3) or not fight(): return false
	if not require(book.earned(3),"clear foundry waves"): return false
	if not air_course(): return false
	return require(book.stage==3 and book.seals==28,"collect three seals")

func ending() -> bool:
	if not chase(): return false
	if not fight(): return false
	if not require(book.stage==6,"defeat titan"): return false
	if not walk(route.target,3.85): return false
	press("use")
	return require(book.stage==7 and book.ending!=0,"return the mountains")

func campaign() -> bool:
	if not intro(): return false
	if not trials(): return false
	for id in [1,0,0,2,0,1]: book.improve(id)
	return ending()
