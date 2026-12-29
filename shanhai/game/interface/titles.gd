extends RefCounted
const Paper=preload("res://interface/paper.gd")
const Story=preload("res://behaviour/prologue.gd")
const Controls=preload("res://systems/controls.gd")

static func shot(ui: Paper,kind: int,t: float,keys: Controls,pad: float) -> void:
	var length: float=Story.LENGTHS[kind]
	var w:=ui.size.x
	var h:=ui.size.y
	var letterbox:=h*.079*(1.-smoothstep(length-.42,length,t))
	var half:=w*.5
	ui.draw_rect(Rect2(0,0,w,letterbox),Color("030609"))
	ui.draw_rect(Rect2(0,h-letterbox,w,letterbox),Color("030609"))
	ui.fade(Rect2(0,h-185,w,185),Color("0408116a"),true,true)
	if t<length-.45:
		ui.label_at(Vector2(w-pad-28,letterbox*.60),"轻触跳过" if keys.touch else ("A  跳过" if keys.pad else "空格   跳过"),18,Color(Paper.GREY,.88),2)
	if kind in [0,1]:
		var strength:=smoothstep(.32,1.27,t)*(1.-smoothstep(2.69,3.36,t))
		var anchor:=Vector2(pad+90.,h*.265)
		ui.label_at(anchor,Story.PLACES[kind],65,Color(Paper.IVORY,strength),0,true)
		ui.rule(anchor+Vector2(5.,23.),178.*strength,Color(Paper.GOLD,strength))
		ui.label_at(anchor+Vector2(4.,64.),"三 年 前" if kind==0 else "试　·　问 剑",22,Color(Paper.GOLD,strength))
	for cue: Array in Story.CAPTIONS[kind]:
		if t<cue[0] or t>cue[1]: continue
		var alpha:=smoothstep(cue[0],cue[0]+.18,t)*(1.-smoothstep(cue[1]-.203,cue[1],t))
		ui.label_at(Vector2(half,h-31),cue[2],28,Color(Paper.IVORY,alpha),1)
