extends RefCounted
const Paper=preload("res://interface/paper.gd")
const Journey=preload("res://behaviour/journey.gd")
const Spirit=preload("res://behaviour/sword_spirit.gd")
const Status=preload("res://interface/status.gd")
const Caption=preload("res://interface/inscription.gd")
const VERMILION:=Color("ff926e")

static func draw(ui: Paper,game: Journey,pad: float,controller: bool,hints: bool) -> void:
	var spirit:=game.duel.enemies.front() as Spirit
	if not spirit or spirit.hp<=0.: return
	Caption.darken(ui)
	_opponent(ui,spirit)
	_rider(ui,game,pad,controller)
	if hints and game.rider.hp>0: _cue(ui,game,spirit,controller)

static func _opponent(ui: Paper,spirit: Spirit) -> void:
	var p:=Vector2(ui.size.x*.5,61.)
	var accent:=Paper.TEAL if spirit.angry else Paper.GOLD
	var tint:=Color("78c6ce") if spirit.angry else Color("dfb073")
	ui.label_at(p,spirit.kind,39,Paper.IVORY,1,true)
	for side in [-1.,1.]:
		var point:=p+Vector2(102.*side,-11.)
		ui.diamond(point,5.6,accent,false)
		ui.draw_line(point+Vector2(9.*side,0),point+Vector2(81.*side,0),Color(accent,.71),1.,true)
		var cap:=p+Vector2(side*303.,19.)
		ui.diamond(cap,6.4,accent)
		ui.diamond(cap,10.,Color(accent,.52),false)
	Status.bar(ui,p+Vector2(-293.,15.),spirit.hp/spirit.maximum,586.,8.,tint)
	var broken:=spirit.mode=="broken"
	var poise:=1.-spirit.phase() if broken else spirit.poise/spirit.poise_limit
	Status.bar(ui,p+Vector2(-196.,32.),poise,392.,4.,Paper.TEAL if broken else Paper.GOLD)

static func _rider(ui: Paper,game: Journey,pad: float,controller: bool) -> void:
	var a:=game.rider
	var p:=Vector2(pad+60.,ui.size.y-77.)
	var w:=ui.size.x
	var tint:=Paper.TEAL if a.mana>=75 else Paper.GOLD
	ui.draw_circle(p,29.,Paper.SHADE)
	ui.draw_arc(p,28.,0.,TAU,52,tint,1.29,true)
	ui.draw_arc(p,35.,-.5*PI,1.5*PI,70,Color(tint,.38),1.17,true)
	ui.draw_arc(p,35.,-.5*PI,-.5*PI+TAU*a.mana*.01,70,Paper.TEAL,2.82,true)
	ui.label_at(p+Vector2(0,10),"剑",32,Paper.IVORY,1,true)
	var start:=p+Vector2(44.,-12.)
	Status.bar(ui,start,a.hp/game.logbook.max_health(),261.,8.,Status.HEALTH)
	Status.bar(ui,start+Vector2(0,17.),a.stamina*.01,208.,4.,Paper.GOLD)
	ui.label_at(start+Vector2(0.,-17.),("←" if controller else "H")+"   灵药  ×  %d"%a.flasks,19,Paper.IVORY)
	if a.impact>0:
		var hurt:=Color(.59,.049,.029,.56*a.impact)
		ui.fade(Rect2(0,0,188,ui.size.y),hurt)
		ui.fade(Rect2(w-188,0,188,ui.size.y),hurt,false,true)
	var right:=Vector2(w-pad-46.,p.y-16.)
	Status.skill(ui,right-Vector2(103.,0.),"Y" if controller else "Q","追剑" if a.state=="throw" else "掷剑",0. if a.state=="throw" else a.throw_cd,true)
	Status.skill(ui,right,"→" if controller else "R","归宗",a.burst_cd,a.mana>=75)
	if game.duel.hits>=2:
		var count:=p+Vector2(-9.,-119.)
		ui.label_at(count,str(game.duel.hits),59,Paper.GOLD,1,true)
		ui.label_at(count+Vector2(49.,-6.),"连击",22,Paper.IVORY)

static func _cue(ui: Paper,game: Journey,e: Spirit,pad: bool) -> void:
	var p:=Vector2(ui.size.x*.5,ui.size.y-91.)
	var time:=e.to_contact()
	if time<INF:
		var parry:=e.attack<2
		var when:=e.respond_now()
		var label:=e.move_name()+("  ·  格挡" if parry else "  ·  闪避")
		var key:="LB" if pad else "右键"
		var tint:=Paper.GOLD if parry else VERMILION
		if not parry: key="B" if pad else "Shift"
		if when:
			label="弹反" if parry else "闪避"
			tint=Paper.IVORY
		Caption.caption(ui,p,key,label,tint,time/1.37)
	elif e.mode=="shift":
		ui.label_at(p+Vector2.DOWN*6.,"剑影易位",35,Paper.TEAL,1,true)
	elif game.rider.mana>=75 and game.rider.burst_cd<=0.:
		Caption.caption(ui,p,"→" if pad else "R","万剑归宗",Paper.TEAL)
	elif e.mode=="broken":
		Caption.caption(ui,p,"X" if pad else "左键","破势追击")
	elif not game.rider.lock:
		Caption.caption(ui,p,"RS" if pad else "Tab","锁定剑灵")
	else:
		ui.label_at(p+Vector2.DOWN*8.,"左摇杆  近身　　长按 X  连斩" if pad else "WASD  近身　　长按左键  连斩",22,Paper.IVORY,1)
