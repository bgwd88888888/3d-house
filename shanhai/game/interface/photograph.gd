extends RefCounted
const Paper=preload("res://interface/paper.gd")

static func draw(ui: Paper,mobile: bool,foe: bool,close: bool,has_photo: bool,margin: float) -> void:
	var w:=ui.size.x
	var h:=ui.size.y
	ui.fade(Rect2(0,0,w,157),Color("03161abe"),true)
	ui.fade(Rect2(0,h-191,w,191),Color("061821e8"),true,true)
	ui.label_at(Vector2(margin+30,79),"留　影",47,Paper.IVORY,0,true)
	ui.rule(Vector2(margin+178,63),122)
	if not mobile:
		ui.label_at(Vector2(w-margin-18,66),"拖动环绕　·　滚轮变焦　·　WASD 平移　·　Q E 旋转　·　空格保存",21,Paper.IVORY,2)
	else:
		ui.label_at(Vector2(w-margin-18,66),"单指环绕　·　双指缩放　·　净屏后轻触恢复",23,Paper.IVORY,2)
	var choices:=[["拍摄","capture"],["全身" if close else "特写","portrait"]]
	if foe: choices.append(["切换主体","subject"])
	choices.append_array([["原视角","original"],["净屏","hide"]])
	if not OS.has_feature("mobile") and has_photo: choices.append(["相册","album"])
	choices.append(["返回","back"])
	var stride:=minf(197.,(w-2.*margin)/choices.size())
	var start:=(w-stride*choices.size())*.5
	for i in choices.size():
		var entry: Array=choices[i]
		var box:=Rect2(start+stride*i+7,h-106,stride-14,64)
		ui.button(box,entry[0],entry[1],i==0,24)
