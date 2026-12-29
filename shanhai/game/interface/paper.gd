extends Control
## Shared typography and navigation targets. Coordinates are in canvas space.
const INK = preload("res://assets/ui/ink.ttf")
const BODY = preload("res://assets/ui/serif.otf")
const GOLD := Color("f3d4a0")
const SUN := Color("ffb863")
const IVORY := Color("fff6de")
const TEAL := Color("98ebe0")
const GREY := Color("b6c8c6")
const BLACK := Color("08171c")
const SHADE := Color("041117d9")
const RED := Color("b4432e")
const TRANSPARENT := Color(0,0,0,0)
var horizontal: GradientTexture2D
var vertical: GradientTexture2D
var time := 0.
var targets: Array = []
var selection := 0
var mouse := Vector2(-1,-1)
var large := false

func _init() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	mouse_filter=Control.MOUSE_FILTER_IGNORE
	horizontal=_gradient(false)
	vertical=_gradient(true)

func _gradient(upright: bool) -> GradientTexture2D:
	var ramp:=GradientTexture2D.new()
	ramp.gradient=Gradient.new()
	ramp.gradient.colors=PackedColorArray([Color.WHITE,Color(1,1,1,0)])
	ramp.fill_to=Vector2.DOWN if upright else Vector2.RIGHT
	ramp.width=32 if upright else 512
	ramp.height=512 if upright else 32
	return ramp

func underlay(rect: Rect2,color: Color) -> void:
	draw_rect(rect,color)

func fade(rect: Rect2,color: Color,upright := false,reverse := false) -> void:
	var tex:=vertical if upright else horizontal
	var area:=rect
	if reverse:
		if upright:
			area.size.y*=-1
		else:
			area.size.x*=-1
	draw_texture_rect(tex,area,false,color)

func background(texture: Texture2D) -> void:
	var k:=maxf(size.x/texture.get_width(),size.y/texture.get_height())
	var dims:=texture.get_size()*k
	draw_texture_rect(texture,Rect2((size-dims)*.5,dims),false)

func label_at(p: Vector2,value: String,px := 24,ink := IVORY,align := 0,brush := false,shadow := true) -> void:
	var font := INK if brush else BODY
	var height:= int(px*1.12) if large and px<29 else px
	if align:
		p.x-=font.get_string_size(value,HORIZONTAL_ALIGNMENT_LEFT,-1,height).x*align*.5
	p=p.round()
	if shadow:
		draw_string_outline(font,p+Vector2(0,2),value,HORIZONTAL_ALIGNMENT_LEFT,-1,height,4,Color(.016,.029,.04,ink.a*.69))
	draw_string(font,p,value,HORIZONTAL_ALIGNMENT_LEFT,-1,height,ink)

func diamond(p: Vector2,r: float,color: Color,fill := true) -> void:
	var corners:=PackedVector2Array([p+Vector2.UP*r,p+Vector2.RIGHT*r,p+Vector2.DOWN*r,p+Vector2.LEFT*r,p+Vector2.UP*r])
	if fill:
		draw_colored_polygon(corners,color)
	else:
		draw_polyline(corners,color,1.46,true)

func rule(p: Vector2,width: float,color:=GOLD) -> void:
	draw_line(p,p+Vector2(width,0),color,1.,true)
	diamond(p,3.83,color)
	diamond(p+Vector2(width,0),3.83,color)

func glass(rect: Rect2) -> void:
	draw_rect(rect,Color("07151df5"))
	draw_rect(rect.grow(-1),Color("b2a475ad"),false,1.35)
	for point in [rect.position,rect.end,Vector2(rect.position.x,rect.end.y),Vector2(rect.end.x,rect.position.y)]:
		diamond(point,4.2,GOLD)

func button(rect: Rect2,caption: String,id: String,primary := false,px := 25) -> void:
	var hot:=selection==targets.size()
	targets.append([rect,id])
	if primary or hot:
		draw_rect(rect,Color("f5da9a") if hot else Color("d0ae73"))
		draw_rect(rect.grow(-4),Color("5a432c"),false,1.)
		label_at(rect.get_center()+Vector2(0,px*.34),caption,px,BLACK,1,false,false)
	else:
		draw_rect(rect,Color("101e26eb"))
		draw_rect(rect.grow(-1),Color("8c8066"),false,1.25)
		label_at(rect.get_center()+Vector2(0,px*.34),caption,px,GOLD,1)

func step_selection(dir: int) -> void:
	if not targets.is_empty():
		selection=posmod(selection+dir,targets.size())
	queue_redraw()

func selected() -> String:
	return targets[selection][1] if selection>=0 and selection<targets.size() else ""

func over(p: Vector2) -> String:
	mouse=p
	for index in range(targets.size()-1,-1,-1):
		if targets[index][0].has_point(p):
			selection=index
			return targets[index][1]
	return ""

func clear_targets() -> void:
	targets.clear()
	selection=0
	queue_redraw()
