extends RefCounted
const Paper=preload("res://interface/paper.gd")
const Journey=preload("res://behaviour/journey.gd")
const Atlas=preload("res://world/atlas.gd")
const Guide=preload("res://interface/guidance.gd")
const Replay=preload("res://behaviour/remembrance.gd")
const Caption=preload("res://interface/inscription.gd")

static func draw(ui: Paper,game: Journey,camera: Camera3D,pad: float,controller: bool,hints: bool) -> void:
	var rider:=game.rider
	var route:=game.route
	var track:=route.interaction=="track"
	var through_gate:=rider.cruise and game.travel.pilot.passage
	var base:=Vector2(ui.size.x*.5,ui.size.y-119.)
	Caption.darken(ui)
	if not rider.cruise and (rider.air or route.interaction not in ["bell","page"]):
		Guide.waypoint(ui,game,camera,pad)
	if rider.cruise:
		var metres:=maxf(0.,rider.pos.distance_to(route.target))
		var toward: String=Atlas.NAMES[route.quest_id]
		var anchor:=Vector2(ui.size.x*.5,57.)
		ui.label_at(anchor,toward+"    ·    %d 米"%roundi(metres),22,Paper.IVORY,1)
		var x:=clampf((96.-metres)/86.,0.,1.)
		if through_gate:
			ui.rule(anchor+Vector2(-117.,18.),234.,Color(Paper.GOLD,.52))
			ui.diamond(anchor+Vector2(-117.+234.*x,18.),5.7,Paper.GOLD)
		if hints:
			ui.label_at(base+Vector2(0,59),"RB   结束引航" if controller else "E   结束引航　　WASD   自由飞行",20,Paper.IVORY,1)
		return
	var left:=Vector2(pad+39.,64.)
	ui.diamond(left,8.,Paper.GOLD,false)
	ui.diamond(left,3.5,Paper.GOLD)
	var heading:=route.objective
	if route.interaction=="bell": heading="听风台"
	if track and not rider.air: heading="钟声有应"
	ui.label_at(left+Vector2(27.,10.),heading,30,Paper.IVORY,0,true)
	if hints:
		ui.label_at(Vector2(ui.size.x-pad-29.,72.),"开始   暂歇" if controller else "V   行装     Esc   暂歇",20,Paper.IVORY,2)
	if route.label!="" and rider.hp>0:
		var label:=route.label
		if track: label="御剑前往"+Atlas.NAMES[route.quest_id]
		Caption.caption(ui,base,"RB" if controller else "E",label)
	if not hints: return
	var hint:="左摇杆   移动　　右摇杆   视角" if controller else "WASD   移动　　按住 C   慢行　　鼠标   视角　　空格   跳跃"
	if rider.air:
		hint="A   上升　　↓   下降　　B   疾飞" if controller else "空格   上升　　C   下降　　Shift   疾飞　　F   收剑"
	elif game.logbook.stage==1:
		hint="↑   自由御剑　　返回   舆图" if controller else "F   自由御剑　　M   舆图"
		if game is Replay: hint="↑   自由御剑" if controller else "F   自由御剑"
	ui.label_at(base+Vector2(0,76),hint,20,Paper.IVORY,1)
