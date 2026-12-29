extends RefCounted
const Paper = preload("res://interface/paper.gd")
const Status = preload("res://interface/status.gd")
const Journey = preload("res://behaviour/journey.gd")
const Sentinel = preload("res://behaviour/sentinel.gd")
const Atlas = preload("res://world/atlas.gd")
const AMBER := Color("ffc15b")
const RED := Color("ff7355")

static func waypoint(ui: Paper,game: Journey,camera: Camera3D,pad: float) -> void:
	var dist:=game.rider.pos.distance_to(game.route.target)
	var picking:=game.route.interaction=="page"
	if not game.race.live and ((dist<5.9 and game.route.label!="") or picking):
		return
	var point:=game.route.target+Vector3.UP*(0. if game.race.live else 2.54)
	var mid:=ui.size*.5
	var v:=camera.to_local(point)
	var heading:=Vector2(v.x,-v.y)
	var target:=camera.unproject_position(point) if v.z<-.001 else mid+heading.normalized()*ui.size.x*2
	var edge:=Rect2(pad+78,137,ui.size.x-pad*2-156,ui.size.y-339)
	var away:=not edge.has_point(target) or v.z>=-.001
	if away:
		if heading.length_squared()<.0001 or v.z>absf(v.x)*3.:
			heading=Vector2(signf(v.x) if absf(v.x)>.01 else 1.,.13)
		var delta:=heading.normalized()
		var far:=edge.size*.5
		var hit:=minf(far.x/maxf(.0001,absf(delta.x)),far.y/maxf(.0001,absf(delta.y)))
		target=edge.get_center()+delta*hit
		if target.x<pad+455 and target.y<254:
			target.y=254
		var outside:=target+delta*29
		ui.draw_colored_polygon(PackedVector2Array([outside+delta*11,outside+delta.rotated(2.26)*10,outside+delta.rotated(-2.26)*10]),Paper.GOLD)
	var c:=Paper.TEAL if game.race.live else Paper.GOLD
	if not away and game.rider.air and not camera.is_position_behind(game.rider.pos):
		var rider:=camera.unproject_position(game.rider.pos+Vector3.UP)
		var gap:=target-rider
		if absf(gap.x)<146. and absf(gap.y)<172.:
			var callout:=Vector2(minf(edge.end.x-113,rider.x+213.),maxf(target.y-91.,145.))
			var guide:=callout.direction_to(target)
			ui.draw_line(callout+guide*16.,target-guide*18.,Color(c,.72),1.36,true)
			ui.diamond(target,4.2,c)
			target=callout
	ui.diamond(target,18,Paper.SHADE)
	ui.diamond(target,16,c,false)
	ui.diamond(target,6.3+sin(ui.time*4)*1.5,c)
	var caption:="%d 米"%roundi(dist)
	if not game.race.live and game.logbook.stage in [1,2,3,7] and dist>25 and not away:
		caption=Atlas.NAMES[game.route.quest_id]+"  "+caption
	ui.label_at(target+Vector2(0,43),caption,20,Paper.IVORY,1)

static func pursuit(ui: Paper,game: Journey,camera: Camera3D) -> void:
	var chase:=game.pursuit
	for i in chase.locks.size():
		var lock: Dictionary=chase.locks[i]
		if lock.hp<=0 or camera.is_position_behind(lock.pos):
			continue
		var p:=camera.unproject_position(lock.pos)
		var hot:=i==chase.victim
		var rad:=clampf(2455./camera.global_position.distance_to(lock.pos),28.,109.)
		if hot:
			for j in 4:
				var angle:=ui.time*.54+j*PI*.5
				ui.draw_arc(p,rad*.88,angle-.36,angle+.36,24,Paper.IVORY,2.7,true)
				ui.diamond(p+Vector2.from_angle(angle)*rad*.88,4.2,Paper.GOLD)
		Status.bar(ui,p-Vector2(47,rad+5),lock.hp/lock.max,94,6,Paper.GOLD if hot else RED)

static func combat(ui: Paper,game: Journey,camera: Camera3D) -> void:
	var nearest: Sentinel
	var timing:=INF
	for e in game.duel.enemies:
		if e.hp<=0:
			continue
		if e.boss:
			_boss(ui,e)
		if e.mode=="wind" or (e.mode=="strike" and not e.fired):
			var left:=e.length*(.408 if e.mode=="strike" else 1.)-e.clock
			if e.mode=="wind":
				left+=.17 if e.angry else .216
			if left<timing:
				nearest=e
				timing=left
		var point:=e.pos+Vector3.UP*(2.36 if e.role_name=="tutor" else e.scale*4.86)
		if camera.is_position_behind(point):
			continue
		var p:=camera.unproject_position(point)
		if not e.boss:
			p.y=maxf(117,p.y)
			ui.label_at(p+Vector2(0,-14),e.kind,20,Paper.IVORY,1)
			Status.bar(ui,p-Vector2(77,0),e.hp/e.maximum,154,8,RED)
			Status.bar(ui,p-Vector2(77,-12),e.poise/e.poise_limit,154,4,Paper.GOLD)
		if game.rider.lock and e==game.duel.focus:
			var middle:=camera.unproject_position(e.pos+Vector3.UP*2.31*e.scale)
			ui.diamond(middle,9,Color("272117ab"))
			ui.diamond(middle,9,Paper.IVORY,false)
			ui.diamond(middle,4,Paper.IVORY)
	if nearest!=null:
		_warning(ui,nearest,timing)

static func _boss(ui: Paper,e: Sentinel) -> void:
	var p:=Vector2(ui.size.x*.5,54)
	var tint:=RED if e.angry else Paper.GOLD
	ui.fade(Rect2(p.x-328,0,656,148),Color("04181acc"),true)
	var fury: String={"qilin":"霜怒","luan":"惊风"}.get(e.role_name,"雷怒")
	ui.label_at(p,e.kind+("　/　"+fury if e.angry else ""),35,Paper.IVORY,1,true)
	Status.bar(ui,p+Vector2(-284,21),e.hp/e.maximum,568,11,Color("cf5939") if e.angry else Color("cc9251"))
	Status.bar(ui,p+Vector2(-247,41),e.poise/e.poise_limit,494,6,Paper.GOLD)
	ui.diamond(p+Vector2(-295,27),9,tint)
	ui.diamond(p+Vector2(295,27),9,tint)

static func _warning(ui: Paper,e: Sentinel,seconds: float) -> void:
	var tip: String=e.move_name()+"　·　"+["格挡","格挡","闪避","跃起"][e.attack]
	var tint:=AMBER if e.attack<2 else RED
	if seconds<.244:
		tint=Paper.IVORY
		if e.attack<2:
			tip="弹　反"
	var p:=Vector2(ui.size.x*.5+(432 if e.boss else 0),77)
	ui.fade(Rect2(p-Vector2(175,28),Vector2(175,57)),Color("110f12fa"),false,true)
	ui.fade(Rect2(p-Vector2(0,28),Vector2(175,57)),Color("110f12fa"))
	ui.label_at(p+Vector2(0,8),tip,24,tint,1)
	var r:=111*clampf(seconds/(1. if e.attack==0 else 1.48),0,1)
	ui.draw_line(p+Vector2(-r,24),p+Vector2(r,24),tint,3.,true)
	ui.diamond(p+Vector2(0,24),4.,tint)
