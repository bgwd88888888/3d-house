extends RefCounted
const Paper=preload("res://interface/paper.gd")
const Book=preload("res://behaviour/history.gd")
const Art=preload("res://assets/ui/cover.png")
const Island=preload("res://world/atlas.gd")
const CHOICES:=[
	["重温序章","revisit","从听风台到照影试剑　·　保留主线进度"],
	["续写前尘","continue",""],
	["新的旅程","new","从头踏入山海"],
	["行装照镜","mirror","试穿行装　·　预览剑式"],
	["山海试剑","trials","独战守山灵兽与镇海天将"],
	["游戏设置","settings","画面　·　声音　·　操作"],
	["操作指南","help","习御剑之术，知攻守之道"],
	["退出","exit","离开山海"]
]

static func _logo(ui: Paper) -> void:
	var p:=Vector2(ui.size.x*.072,ui.size.y*.257)
	ui.label_at(p+Vector2(-14,0),"山海",159,Paper.IVORY,0,true)
	var box:=Rect2(p+Vector2(318,-127),Vector2(55,128))
	ui.draw_rect(box,Color("702820ad"))
	ui.draw_rect(box,Paper.GOLD,false,1.42)
	ui.draw_rect(box.grow(-4.),Color(Paper.GOLD,.55),false,1.)
	ui.label_at(box.get_center()+Vector2(.0,-12.),"坠",48,Paper.GOLD,1,true)
	ui.label_at(box.get_center()+Vector2(.0,41.),"天",48,Paper.GOLD,1,true)
	ui.label_at(p+Vector2(4,47),"F A L L E N    H E A V E N S",19,Paper.GOLD)
	ui.rule(p+Vector2(270.,40.),29.,Color(Paper.GOLD,.72))
	ui.label_at(p+Vector2(319,46),"卷 一",20,Paper.GOLD)
	ui.label_at(p+Vector2(0,119),"负  山",39,Paper.IVORY,0,true)

static func _path(ui: Paper,choices: Array,book: Book,saved: bool) -> void:
	var count:=choices.size()
	var width:=minf(ui.size.x-135.,count*188.)
	var start:=Vector2((ui.size.x-width)*.5,ui.size.y-101.)
	var cell:=width/count
	var selected:=clampi(ui.selection,0,count-1)
	var weight:=.85+.15*cos(ui.time*2.73)
	ui.rule(start-Vector2(.0,44.),width,Color("c7ab786d"))
	for i in count:
		var x:=start.x+cell*(i+.5)
		var p:=Vector2(x,start.y)
		var command: String=choices[i][1]
		var hover:=i==selected
		var rect:=Rect2(p-Vector2(cell*.5,43.),Vector2(cell,87.))
		ui.targets.append([rect,command])
		if hover:
			ui.fade(rect,Color(.96,.76,.42,.195*weight),true)
			ui.rule(p+Vector2(-cell*.43,-44.),cell*.86,Paper.GOLD)
			ui.diamond(p+Vector2(0,-44),7.,Paper.GOLD)
			ui.diamond(p+Vector2(0,-44),14.+2.*weight,Color(Paper.GOLD,weight),false)
		elif i>0 and i!=selected+1:
			ui.diamond(p+Vector2(-cell*.5,1.),2.6,Color("d3b98d86"))
		ui.label_at(p+Vector2(0,11),choices[i][0],34 if hover else 26,Paper.GOLD if hover else Paper.IVORY,1,hover)
	var hint: String=choices[selected][2]
	if choices[selected][1]=="continue":
		hint=Island.NAMES[book.checkpoint]+"　·　"+Book.CHAPTER[book.stage]+"　　"+book.clock()
	elif choices[selected][1]=="new" and saved:
		hint="确认后会覆盖主线存档"
	ui.label_at(Vector2(ui.size.x*.5,ui.size.y-29.),hint,20,Paper.GREY,1)

static func draw(ui: Paper,book: Book,saved: bool,touch: bool) -> void:
	ui.background(Art)
	var w:=ui.size.x
	var h:=ui.size.y
	ui.fade(Rect2(0,0,w*.555,h),Color("041420a3"))
	ui.fade(Rect2(0,h*.618,w,h*.382),Color("04111afd"),true,true)
	ui.fade(Rect2(0,h-159,w,159),Color("04111ae9"),true,true)
	for i in 38:
		var p:=Vector2(w*fposmod(sin(i*17.412)*44.22+ui.time*.012,1.),h*fposmod(i*.1731-ui.time*.027,1.))
		ui.diamond(p,1.35+.79*sin(i*2.35),Color(1.,.83,.45,.423+.31*sin(ui.time*1.4+i)))
	_logo(ui)
	_path(ui,CHOICES.slice(0 if saved else 2,7 if touch else 8),book,saved)
