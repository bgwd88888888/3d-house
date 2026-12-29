extends RefCounted
## A single contextual action with gilded end strokes.
const Paper=preload("res://interface/paper.gd")

static func caption(ui: Paper,p: Vector2,key: String,words: String,hue:=Paper.GOLD,progress: float=-1.) -> void:
	var font_size:=28 if ui.large else 25
	var label:=Paper.BODY.get_string_size(words,HORIZONTAL_ALIGNMENT_LEFT,-1,font_size).x
	var key_size:=23 if ui.large else 21
	var key_width:=Paper.BODY.get_string_size(key,HORIZONTAL_ALIGNMENT_LEFT,-1,key_size).x+26.
	var span:=label+key_width+21.
	var edge:=span*.5+54.
	var color:=Color("04111ce5")
	ui.fade(Rect2(p.x-edge-139.,p.y-35.,edge+139.,70.),color,false,true)
	ui.fade(Rect2(p.x,p.y-35.,edge+139.,70.),color)
	for signum in [-1.,1.]:
		var end:=p+Vector2(signum*edge,0)
		ui.diamond(end,5.,hue)
		ui.draw_line(end,end+Vector2(65*signum,0.),Color(hue,.78),1.22,true)
	var box:=Rect2(p.x-span*.5,p.y-17.,key_width,34.)
	ui.draw_rect(box,Color(hue,.094))
	ui.draw_rect(box,hue,false,1.3)
	ui.label_at(box.get_center()+Vector2(0,7),key,21,hue,1)
	ui.label_at(Vector2(box.end.x+21.,p.y+9.),words,25,Paper.IVORY)
	if progress>=0.:
		var w:=lerpf(2.,edge,clampf(progress,0.,1.))
		var center:=p+Vector2.DOWN*27.
		ui.draw_line(center-Vector2.RIGHT*w,center+Vector2.RIGHT*w,hue,2.1,true)
		ui.diamond(center,4.,hue)
		for side in [-1.,1.]:
			ui.diamond(center+Vector2.RIGHT*w*side,3.6,hue)

static func darken(ui: Paper) -> void:
	ui.fade(Rect2(0,0,ui.size.x,139),Color("03101c95"),true)
	ui.fade(Rect2(0,ui.size.y-186,ui.size.x,186),Color("010d19b8"),true,true)
