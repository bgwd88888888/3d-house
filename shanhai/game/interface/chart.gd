extends RefCounted
## Project the same island centres used by flight, with extra room around the starting bridge.
const Paper=preload("res://interface/paper.gd")
const Journey=preload("res://behaviour/journey.gd")
const Map=preload("res://world/atlas.gd")
const ART=preload("res://assets/ui/isles.png")
const LAND=preload("res://assets/ui/home.png")
const CLOUD=preload("res://assets/materials/mist.png")
const ROUTES:=[[0,1],[1,2],[1,3],[2,4],[3,4],[4,5],[6,3],[7,2],[2,8],[4,9],[8,5],[9,5]]
const AREA:=Rect2(45,131,893,634)

static func _project(v: Vector3) -> Vector2:
	var y:=549.+(v.z+90.)*.794
	if v.z> -90.: y=549.+(v.z+90.)*1.32
	if v.z>0.: y=667.8+v.z*.73
	return Vector2(478.+v.x*1.426,y)

static func _landscape(ui: Paper,origin: Vector2) -> void:
	var area:=Rect2(origin+AREA.position,AREA.size)
	ui.draw_texture_rect(LAND,area,false,Color(.58,.86,1.,.23))
	ui.fade(Rect2(area.position,Vector2(area.size.x,204)),Color("071a21be"),true)
	ui.fade(Rect2(area.position+Vector2(0,area.size.y-171),Vector2(area.size.x,171)),Color("07171ee5"),true,true)
	ui.draw_rect(area,Color("a3baa856"),false,1.)
	var wind:=Vector2(5.*sin(ui.time*.293),0)
	for i in 9:
		var point:=area.position+Vector2(2+fposmod(i*275.,669.),4+fposmod(i*189.,521.))
		ui.draw_texture_rect(CLOUD,Rect2(point+wind,Vector2(218,86)),false,Color(.61,.81,.91,.264))
	var north:=area.position+Vector2(54,67)
	ui.draw_arc(north,19.,0.,TAU,44,Color("ab9b73d7"),1.2,true)
	ui.draw_colored_polygon(PackedVector2Array([north+Vector2.UP*28,north+Vector2(8,14),north,north+Vector2(-8,14)]),Paper.GOLD)
	ui.label_at(north+Vector2(0,-31),"北",18,Paper.GOLD,1,true)

static func _island(ui: Paper,p: Vector2,id: int,accent: Color,active: bool,found: bool) -> void:
	var size:=Vector2.ONE*(132. if active else 113.)
	var zone:=Rect2(p-Vector2(69,45),Vector2(138,105))
	var source:=Rect2(Vector2(id%5,id/5)*256.,Vector2.ONE*256.)
	var base:=p+Vector2(0,3)
	if active:
		ui.draw_circle(base,49.,Color("efcc7021"))
		var radius:=51.+sin(ui.time*2.87)*1.46
		ui.draw_arc(base,radius,0,TAU,88,Color("efc886ab"),1.7,true)
		for signum in [-1.,1.]:
			ui.diamond(base+Vector2(signum*radius,0),5,Paper.GOLD)
	ui.draw_texture_rect_region(ART,Rect2(base-size*.5,size),source,Color.WHITE if active else Color(.848,.914,.946,1.))
	var text_at:=p+Vector2(0,54)
	ui.draw_rect(Rect2(text_at-Vector2(51,24),Vector2(102,31)),Color("021014df"))
	ui.label_at(text_at,Map.NAMES[id],22,accent,1)
	if active: ui.rule(text_at+Vector2(-48,9),96)
	if found: ui.diamond(text_at+Vector2(43,-8),4.5,Paper.TEAL)
	ui.targets.append([zone,"go_"+str(id)])

static func draw(ui: Paper,game: Journey,origin: Vector2) -> void:
	_landscape(ui,origin)
	for path: Array in ROUTES:
		var start:=origin+_project(Map.CENTRES[path[0]])
		var finish:=origin+_project(Map.CENTRES[path[1]])
		ui.draw_dashed_line(start,finish,Color("c0dce099"),1.36,6.)
	var goal:=game.route.quest_id
	var aims:=game.route.places()
	var here:=_project(game.rider.pos)
	var pos:=origin+here.clamp(AREA.position+Vector2.ONE*15,AREA.end-Vector2.ONE*15)
	var target:=origin+_project(Map.CENTRES[goal])
	if target.distance_to(pos)>68.:
		ui.draw_line(pos,target,Color("f8d68eab"),1.84,true)
		for i in 3:
			ui.diamond(pos.lerp(target,fposmod(i/3.+ui.time*.237,1.)),4.1,Paper.GOLD)
	for i in Map.CENTRES.size():
		var chosen:=goal==i or ui.selection==ui.targets.size()
		var visited:=game.logbook.visited&(1<<i)
		var color:=Paper.GOLD if i in aims or chosen else (Paper.TEAL if visited else Paper.IVORY)
		_island(ui,origin+_project(Map.CENTRES[i]),i,color,chosen,game.logbook.found(i))
	var f:=Vector2(-sin(game.rider.yaw),-cos(game.rider.yaw))
	for j in [1.38,1.]:
		ui.draw_colored_polygon(PackedVector2Array([pos+f*16.*j,pos+f.rotated(2.6)*13.*j,pos-f*5.*j,pos+f.rotated(-2.6)*13.*j]),Color("ff642e") if j<1.1 else Color("fee3ad"))
