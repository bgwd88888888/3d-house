extends RefCounted
## In-play typography, meters and ability readiness.
const Paper = preload("res://interface/paper.gd")
const Journey = preload("res://behaviour/journey.gd")
const Trial=preload("res://behaviour/trial.gd")
const Keys = preload("res://systems/controls.gd")
const Atlas = preload("res://world/atlas.gd")
const Book = preload("res://behaviour/history.gd")
const HEALTH := Color("ed805b")
const BLUE := Color("62cfcb")

static func bar(ui: Paper,here: Vector2,ratio: float,width: float,height: float,tint: Color) -> void:
	var area:=Rect2(here,Vector2(width,height))
	ui.draw_rect(area.grow(2),Color("050e13bf"))
	ui.draw_rect(area,Color("393338"))
	area.size.x*=clampf(ratio,0,1)
	ui.draw_rect(area,tint)
	ui.draw_line(here,here+Vector2(area.size.x,0),Color(Paper.IVORY,.55),1.)

static func gauges(ui: Paper,game: Journey,input: Keys,pad: float) -> void:
	var a:=game.rider
	var book:=game.logbook
	var p:=Vector2(pad+54,76)
	var w:=ui.size.x
	ui.fade(Rect2(0,0,557+pad,146),Color("07151b9c"))
	ui.diamond(p,42.,Color("0d292bda"))
	ui.diamond(p,41.,Paper.GOLD,false)
	ui.diamond(p,36.,Color("d9b978b8"),false)
	ui.label_at(p+Vector2(0,11),"剑",36,Paper.IVORY,1,true)
	var track:=p+Vector2(51,-19)
	bar(ui,track,a.hp/book.max_health(),278,11,HEALTH)
	bar(ui,track+Vector2(0,19),a.stamina*.01,232,6,Paper.GOLD)
	bar(ui,track+Vector2(0,32),a.mana*.01,232,6,BLUE)
	ui.diamond(track+Vector2(174,35),6.7,Paper.IVORY,a.mana>=75)
	ui.label_at(track+Vector2(294,13),str(ceili(a.hp)),22,Paper.IVORY)
	if a.impact>0:
		var hurt:=Color(.69,.052,.022,.6*a.impact)
		ui.fade(Rect2(0,0,218,ui.size.y),hurt)
		ui.fade(Rect2(w-218,0,218,ui.size.y),hurt,false,true)
	if game.duel.active:
		if game is Trial:
			ui.label_at(Vector2(pad+15,145),"试剑　·　%.2f 秒"%(game.elapsed_ms*.001),22,Paper.GOLD)
		if game.duel.hits>=2:
			ui.label_at(Vector2(pad+19,206),"%d"%game.duel.hits,63,Paper.GOLD,0,true)
			ui.label_at(Vector2(pad+95,203),"连击",28,Paper.IVORY)
		if game.encounter in ["foundry","endless"]:
			ui.label_at(Vector2(pad+15,145),("赤霄崖" if game.encounter=="foundry" else "无尽试剑")+"　·　第 %d 阵"%game.wave,23,Paper.GOLD)
	else:
		var chapter: String=Book.CHAPTER[book.stage]
		var label:=game.route.objective
		if game.race.live:
			chapter="逐风试炼"
		elif book.stage==2:
			chapter+="　%d / 3"%book.count_bits(book.seals)
		elif book.stage==4:
			label="斩断天锁　%d / 12"%game.pursuit.completed
			chapter+="　%d / 4"%mini(4,game.pursuit.wave+1)
		elif book.stage==7 and book.fragments==1023 and game.route.pin<0:
			label="在照影院挑战无尽试剑"
		ui.fade(Rect2(0,128,pad+482,93),Color("040f16a8"))
		ui.label_at(Vector2(pad+18,163),chapter,29,Paper.GOLD,0,true)
		ui.label_at(Vector2(pad+19,202),label,23,Paper.IVORY)
	if not input.touch:
		_desktop(ui,game,input.pad,pad)

static func skill(ui: Paper,p: Vector2,key: String,caption: String,cd: float,available: bool) -> void:
	var tint:=Paper.GOLD if available and cd<=0 else Paper.GREY
	ui.diamond(p,34.,Paper.SHADE)
	ui.diamond(p,32.,tint,false)
	ui.label_at(p+Vector2(0,7),key if cd<=0 else "%.1f"%cd,20,tint,1)
	ui.label_at(p+Vector2(0,62),caption,20,tint,1)

static func _desktop(ui: Paper,game: Journey,controller: bool,pad: float) -> void:
	var a:=game.rider
	var w:=ui.size.x
	var h:=ui.size.y
	var battle:=game.duel.active or game.logbook.stage==4
	var p:=Vector2(w-62-pad,h-104)
	ui.fade(Rect2(w-435-pad,h-155,435+pad,155),Color("04121778"),false,true)
	skill(ui,p,"→" if controller else "R","归宗",a.burst_cd,a.mana>=75 and (not a.air or game.logbook.stage==4))
	skill(ui,p-Vector2(97,0),"Y" if controller else "Q","追剑" if a.state=="throw" else "掷剑",0. if a.state=="throw" else a.throw_cd,true)
	skill(ui,p-Vector2(194,0),"←" if controller else "H","药 × %d"%a.flasks,0.,a.flasks>0)
	if not battle and not game.race.live:
		skill(ui,p-Vector2(291,0),"↑" if controller else "F","收剑" if a.air else "御剑",0.,game.logbook.stage>0 and game.logbook.stage!=6)
		var menus:= "返回　舆图      开始　暂停" if controller else "M　舆图      B　剑谱      Esc　暂停"
		if game.logbook.stage in [0,6]:
			menus="开始　暂停" if controller else "B　剑谱      Esc　暂停"
		ui.label_at(Vector2(w-pad-17,66),menus,20,Paper.IVORY,2)
		if game.logbook.points()>0:
			ui.label_at(Vector2(w-pad-17,102),"可用修为  %d"%game.logbook.points(),21,Paper.GOLD,2)
		if game.route.label!="" and a.hp>0:
			var anchor:=ui.size*Vector2(.5,.842)
			ui.glass(Rect2(anchor-Vector2(131,31),Vector2(262,65)))
			ui.label_at(anchor+Vector2(0,10),("RB" if controller else "E")+"　"+game.route.label,25,Paper.GOLD,1)

static func instructions(ui: Paper,game: Journey,input: Keys,pad: float) -> void:
	if input.touch:
		return
	var pilot:=game.rider
	var tip: String
	if game.logbook.stage==4:
		tip="左摇杆  闪躲    长按 X  御剑    Y  齐射" if input.pad else "WASD  避雷    长按左键  御剑    Q  齐射"
	elif game.duel.active:
		tip="X  连斩    LB  格挡    B  闪避    RS  锁定" if input.pad else "左键  连斩    右键  格挡    Shift  闪避    Tab  锁定"
	elif pilot.air:
		tip="A  升    ↓  降    B  疾飞" if input.pad else "空格  升    C  降    Shift  疾飞"
	elif game.logbook.stage==0:
		tip="左摇杆  移动    右摇杆  视角" if input.pad else "WASD  移动    鼠标  视角    空格  跳跃"
	else:
		tip="A  跳跃    B  闪避    X  连斩" if input.pad else "空格  跳跃    Shift  闪避    左键  连斩"
	ui.label_at(Vector2(pad+18,ui.size.y-45),tip,21,Paper.IVORY)
