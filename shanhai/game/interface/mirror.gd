extends RefCounted
const Paper = preload("res://interface/paper.gd")
const Backdrop = preload("res://assets/ui/mirror.png")
const LABELS = ["丹霞","霜月"]
const LINES = [
	["赤绫拂过九重云，衣上山河入梦。","金羽冠　·　流霞帔　·　云鹤裳"],
	["掬一捧寒汀月色，淬成手中长剑。","明月钗　·　烟罗袖　·　霜羽裙"]
]

static func stage(ui: Paper,portrait: Texture2D,close_up: bool,trial:=false) -> Vector2:
	var w:=ui.size.x
	var h:=ui.size.y
	ui.background(preload("res://interface/front.gd").DUEL if trial else Backdrop)
	if trial:
		ui.underlay(Rect2(Vector2.ZERO,ui.size),Color("041625b7"))
	ui.fade(Rect2(0,0,w*.44,h),Color("05132197"))
	var pos:=Vector2(w*.09,h*.51)
	var center:=Vector2(w*.64,h*.5)
	for i in 47:
		var p:=Vector2(w*fposmod(.27+cos(i*5.19)*36.22+ui.time*.009,1.),h*fposmod(i*.1371-ui.time*.022,1.))
		ui.diamond(p,1.1+.74*sin(i*2.),Color(1.,.86,.55,.51+.26*sin(ui.time*1.4+i)))
	if not close_up:
		var foot:=center+Vector2(0,h*.433)
		ui.draw_set_transform(foot,0,Vector2(1.,.122))
		for i in range(14,0,-1):
			ui.draw_circle(Vector2.ZERO,i*16.,Color(.0,.027,.086,.068))
		for r in [185.,191.]:
			ui.draw_arc(Vector2.ZERO,r,0,TAU,96,Color("dacca585"),1.7,true)
		ui.draw_set_transform(Vector2.ZERO)
	ui.draw_texture_rect(portrait,Rect2(center-Vector2(.8,.5)*h,Vector2(1.6,1.)*h),false)
	return pos

static func draw(ui: Paper,portrait: Texture2D,look: int,flying: bool,close_up: bool,form: String,walking: bool) -> void:
	var pos:=stage(ui,portrait,close_up)
	ui.label_at(pos+Vector2(0,-322),"行　装　　/　　照　镜",23,Paper.GOLD)
	ui.rule(pos+Vector2(0,-293),366,Color("ceb47eab"))
	ui.label_at(pos+Vector2(-7,-154),LABELS[look],108,Paper.IVORY,0,true)
	ui.label_at(pos+Vector2(0,-78),LINES[look][0],25,Paper.IVORY)
	ui.label_at(pos+Vector2(0,-25),LINES[look][1],21,Paper.TEAL)
	for i in LABELS.size():
		var box:=Rect2(pos+Vector2(0,54+i*81),Vector2(334,65))
		ui.button(box,LABELS[i],"wear_%d"%i,i==look,28)
		if i==look:
			ui.diamond(box.position+Vector2(-22,33),6,Paper.GOLD)
			ui.diamond(box.position+Vector2(-22,33),11,Paper.GOLD,false)
	var message:="已穿戴　·　仅改变外观" if form=="" else ("步法　·　" if walking else "演武　·　")+form
	ui.label_at(pos+Vector2(0,264),message,21,Paper.GREY if form=="" else Paper.GOLD)
	controls(ui,close_up)
	ui.button(Rect2(ui.size.x-253,ui.size.y-158,176,59),"收剑" if flying else "御剑","mirror_pose",false,24)
	var sword:=form!="" and not walking
	ui.button(Rect2(ui.size.x-253,ui.size.y-306,176,59),"收势" if sword else "试招　J","mirror_form",sword,24)
	ui.button(Rect2(ui.size.x-253,ui.size.y-380,176,59),"止步" if walking else "步法　W","mirror_steps",walking,24)

static func controls(ui: Paper,close_up: bool) -> void:
	var w:=ui.size.x
	var h:=ui.size.y
	ui.button(Rect2(w-231,56,155,56),"返回","back",false,23)
	ui.button(Rect2(w-253,h-232,176,59),"全身" if close_up else "近看","mirror_zoom",false,24)
	ui.label_at(Vector2(w*.09,h-59),"拖动旋转　·　滚轮拉近或拉远" if not OS.has_feature("mobile") else "左右滑动旋转",21,Paper.GREY)
