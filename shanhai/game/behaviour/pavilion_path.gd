extends RefCounted
## Join the low pass from either side of the bell. Build a visibility graph in
## the space below the rafters, with extra room to bank around each column.
const Map=preload("res://world/atlas.gd")
const HEIGHT=1.21
const JOIN=Vector3(0.,HEIGHT,-5.81)

static func _clear(a: Vector3,b: Vector3,walls: Array[AABB]) -> bool:
	for wall in walls:
		if wall.intersects_segment(a,b)!=null: return false
	return true

static func plan(start: Vector3,blocks: Array[AABB]) -> PackedVector3Array:
	var at:=Vector3(start.x,HEIGHT,start.z)
	var walls: Array[AABB]=[]
	var corners:=PackedVector3Array([at,JOIN])
	for box in blocks:
		if box.position.y>HEIGHT or box.end.y<HEIGHT: continue
		if Map.horizontal(box.get_center()-Map.BELL).length()>7.6: continue
		walls.append(box.grow(.374))
		var center:=box.get_center()
		var radius:=box.size*.5+Vector3.ONE*.668
		for x in [-1.,1.]:
			for z in [-1.,1.]:
				corners.append(Vector3(center.x+radius.x*x,HEIGHT,center.z+radius.z*z))
	if _clear(at,JOIN,walls): return PackedVector3Array([JOIN])
	var graph:=AStar3D.new()
	for i in corners.size():
		graph.add_point(i,corners[i])
		for j in i:
			if _clear(corners[i],corners[j],walls): graph.connect_points(i,j)
	return graph.get_point_path(0,1).slice(1)
