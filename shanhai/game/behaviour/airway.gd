extends RefCounted
## Plan the vertical clearances once, not at every flight tick.
const Map=preload("res://world/atlas.gd")
var destination:=Vector3.INF
var path: Array[Vector3]=[]
var passage:=false

func _passable(p: Vector3,q: Vector3,blocks: Array[AABB],margin: float) -> bool:
	for block in blocks:
		if block.grow(margin).intersects_segment(p,q)!=null:
			return false
	return true

func _shaft(from: Vector3,blocks: Array[AABB],dock: bool) -> Vector3:
	var lift:=Vector3.UP*1.29
	var first:=from+lift
	for step in 26:
		for i in (16 if step>0 else 1):
			var angle:=i*PI*.125
			var point:=first+Vector3(sin(angle),0,cos(angle))*step*.57
			if dock and Map.island_at(point)<0:
				continue
			if not _passable(point,point+Vector3.UP*54,blocks,.87):
				continue
			if step>0 and not _passable(first,point,blocks,.26):
				continue
			return point-lift
	return from

func plan(begin: Vector3,end: Vector3,blocks: Array[AABB]) -> void:
	destination=end
	path.clear()
	passage=end==Map.CENTRES[1] and begin.distance_to(Map.BELL)<7.4 and begin.y<2.41
	if passage and begin.x<-.744:
		var exit_path:=preload("res://behaviour/pavilion_path.gd").plan(begin,blocks)
		passage=not exit_path.is_empty()
		for waypoint in exit_path: path.append(waypoint)
	if passage:
		path.append(end+Vector3.UP*1.24)
		return
	var start:=_shaft(begin,blocks,false)
	var finish:=_shaft(end,blocks,true)
	if not begin.is_equal_approx(start):
		path.append(start+Vector3.UP*.94)
	var ceiling:=maxf(start.y,finish.y)+15.5
	var line:=finish-start
	line.y=0
	var planar:=line.normalized()
	for i in Map.CENTRES.size():
		var center: Vector3=Map.CENTRES[i]
		var sample:=Geometry3D.get_closest_point_to_segment(Vector3(center.x,start.y,center.z),start,start+line)
		if Map.horizontal(sample-center).length()<Map.RADII[i]+6.:
			ceiling=maxf(ceiling,center.y+14.)
	for box in blocks:
		var footprint:=box.grow(4.1)
		footprint.position.y=-500
		footprint.size.y=1000
		if footprint.intersects_segment(start,start+line)!=null:
			ceiling=maxf(ceiling,box.end.y+4.)
	ceiling=minf(ceiling,154.)
	var span:=line.length()
	var rise:=minf((ceiling-start.y)*1.16,span*.4)
	var fall:=minf((ceiling-finish.y)*1.16,span*.4)
	var top:=Vector3(start.x,ceiling,start.z)
	var far:=Vector3(finish.x,ceiling,finish.z)
	while rise>.1 and not _passable(start+Vector3.UP,top+planar*rise,blocks,2.15):
		rise*=.54
	while fall>.1 and not _passable(finish+Vector3.UP,far-planar*fall,blocks,2.15):
		fall*=.54
	path.append(top+planar*rise)
	path.append(far-planar*fall)
	path.append(finish+Vector3.UP*1.26)

func steer(p: Vector3) -> Vector3:
	if passage and p.z>-76.:
		if path.size()>1 and p.distance_to(path[0])<.46: path.pop_front()
		if path.size()>1: return ((path[0]-p)*5.13).limit_length(7.39)
		var s:=-p.z
		var speed:=8.7+7.4*smoothstep(-5.,26.,s)-6.46*smoothstep(47.,79.,s)
		var ahead:=s+.164*speed
		var slope:=smoothstep(17.1,41.,ahead)
		var descend:=smoothstep(43.,64.,ahead)
		var height:=1.37+slope*12.71-4.83*descend
		var side:=-5.62*(slope-descend)
		return Vector3((side-p.x)*6.1,(height-p.y)*6.1,-speed)
	if path.size()>1 and p.distance_to(path[0])<(1.05 if path.size()==4 else 3.4):
		path.pop_front()
	var diff:=path[0]-p
	var k:=3.2 if path.size()==1 else 3.82
	return (diff*k).limit_length(34. if path.size()!=4 else 7.5)

func arriving(p: Vector3) -> bool:
	return path.size()==1 and p.distance_to(path[0])<1.37
