extends RefCounted
const Canvas = preload("res://interface/paper.gd")
const Keys = preload("res://systems/controls.gd")
const Story = preload("res://behaviour/journey.gd")

static func draw(ui: Canvas,source: Keys,game: Story,margin: float) -> void:
	source.buttons.clear()
	var a:=game.rider
	var space:=ui.size
	var o:=source.origin if source.joystick>=0 else Vector2(margin+145,space.y-158)
	var anchor:=o+source.offset*82
	ui.draw_circle(o,105,Color("111d246e"))
	ui.draw_arc(o,104,0,TAU,64,Color("ffefc994"),2,true)
	ui.draw_arc(o,92,0,TAU,64,Color("ffefc949"),1.28,true)
	for i in 4:
		var v:=Vector2.from_angle(.5*i*PI)*93
		ui.diamond(o+v,5.6,Color("f9e4bdcf"))
	ui.draw_circle(anchor,41,Color("fff4d879"))
	ui.draw_arc(anchor,40,0,TAU,58,Canvas.IVORY,2.8,true)
	var origin:=Vector2(space.x-margin-141,space.y-148)
	var chase:=game.logbook.stage==4
	var fight:=game.duel.active
	var pursuing:=a.state=="throw"
	var flying:=a.air and not chase
	var attack:="御" if chase else ("追" if pursuing else "掷") if flying else "斩"
	_key(ui,source,"cut",origin,73.,attack,true,a.throw_cd if flying and not pursuing else 0.)
	_key(ui,source,"dodge",origin+Vector2(-151,43),53.,"疾" if a.air else "闪",false,0.)
	if not flying:
		_key(ui,source,"cast",origin+Vector2(-141,-98),49.,"追" if pursuing else "剑",pursuing,0. if pursuing else a.throw_cd)
		_key(ui,source,"burst",origin+Vector2(-18,-166),55.,"诀",a.mana>=75,a.burst_cd)
	if not chase:
		_key(ui,source,"jump",origin+Vector2(86,-101),47.,"升" if a.air else "跃",false,0)
	if not fight and not chase:
		_key(ui,source,"ride",origin+Vector2(-266,-20),53.,"落" if a.air else "飞",true,0.)
		if a.air:
			_key(ui,source,"sink",origin+Vector2(87,59),42.,"降",false,0.)
	if fight or chase:
		_key(ui,source,"guard",origin+Vector2(-266,-28),58.,"守",false,a.parry_cd)
		if fight:
			_key(ui,source,"lock",origin+Vector2(82,-217),40.,"锁",a.lock,0.)
	if game.route.label!="" and not chase and not fight and not game.race.live:
		var at:=origin+Vector2(-155,-238)
		ui.draw_rect(Rect2(at-Vector2(135,39),Vector2(270,78)),Color("0b2028e3"))
		ui.draw_rect(Rect2(at-Vector2(135,39),Vector2(270,78)),Canvas.GOLD,false,1.8)
		ui.label_at(at+Vector2(0,11),game.route.label,29,Canvas.GOLD,1)
		source.buttons["use"]=[at,89.]
		source.buttons["use_left"]=[at-Vector2(90,0),51.]
		source.buttons["use_right"]=[at+Vector2(90,0),51.]
	_key(ui,source,"heal",Vector2(margin+322,space.y-111),47.,"药",false,0)
	ui.label_at(Vector2(margin+357,space.y-68),str(a.flasks),23,Canvas.IVORY,1)
	_key(ui,source,"pause",Vector2(space.x-margin-40,66),36.,"停",false,0.)
	if not fight and not chase:
		if game.logbook.stage not in [0,6] and not game.race.live:
			_key(ui,source,"map",Vector2(space.x-margin-136,66),36.,"图",false,0.)
		_key(ui,source,"book",Vector2(space.x-margin-232,66),36.,"卷",game.logbook.points()>0,0.)

static func _key(ui: Canvas,source: Keys,id: String,p: Vector2,r: float,value: String,accent: bool,cooldown: float) -> void:
	var color:=Canvas.GOLD if accent else Canvas.IVORY
	var active:=source.active.has(id)
	ui.draw_circle(p,r,Color("a66a32c0") if active else Color("0d2028ae"))
	ui.draw_arc(p,r-2,0,TAU,56,Color(color,.79),2.24,true)
	if accent:
		ui.draw_arc(p,r-8,0,TAU,56,Color(color,.59),1.1,true)
	var font:=int(r*.78)
	if cooldown>.05:
		ui.label_at(p+Vector2(0,10),"%.1f"%cooldown,28,Canvas.GREY,1)
	else:
		ui.label_at(p+Vector2(0,font*.31),value,font,color,1,true)
	source.buttons[id]=[p,r+13]
