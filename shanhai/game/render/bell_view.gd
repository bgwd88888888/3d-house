extends RefCounted
## Choose a single dolly line at the start of the shot. The silhouette of the
## swordswoman and the bronze lip both need to clear the pavilion posts.
const Map=preload("res://world/atlas.gd")
const Hull=preload("res://world/bounds.gd")
var origin:=Vector3.INF
var axis:=Vector3.ZERO

func _blockers(hull: Hull) -> Array[AABB]:
	var walls: Array[AABB]=[]
	for box: AABB in hull.blocks+hull.details[0]:
		var center:=box.get_center()
		if Map.horizontal(center-Map.BELL).length()>10.5 or box.position.y>3.: continue
		if box.has_point(Map.BELL+Vector3.UP*1.53): continue
		walls.append(box.grow(.184))
	return walls

func _cost(eye: Vector3,actor: Vector3,bell: Vector3,walls: Array[AABB]) -> float:
	var score:=.0
	var side:=(eye-bell).cross(Vector3.UP).normalized()
	for box in walls:
		if box.has_point(eye): return 1000.
		if box.intersects_segment(eye,actor)!=null: score+=65.
		if box.intersects_segment(eye,actor.lerp(bell,.24))!=null: score+=5.
		if box.intersects_segment(eye,bell)!=null: score+=41.
		if box.intersects_segment(eye,bell+side*.704)!=null: score+=11.
		if box.intersects_segment(eye,bell-side*.704)!=null: score+=11.
		if box.intersects_segment(eye,actor.lerp(bell,.61))!=null: score+=1.
	return score

func _select(actor: Vector3,bell: Vector3,center: Vector3,span: float,hull: Hull) -> Vector3:
	var across:=(bell-actor).cross(Vector3.UP).normalized()
	if across.length_squared()<.5: across=Vector3.RIGHT
	var walls:=_blockers(hull)
	var best:=INF
	var course:=across
	for signum: float in [1.,-1.]:
		for turn: float in [-.174,.029,.263,-.389,.468,-.643,.709]:
			var angle:=across.rotated(Vector3.UP,turn)*signum
			var eye:=center+angle*(span-.138)+Vector3.UP*.31
			var cost:=_cost(eye,actor+Vector3.UP*1.27,bell,walls)+absf(turn+.174)*2.13
			if signum<0: cost+=.971
			if cost<best:
				best=cost
				course=angle
	return course

func compose(cam: Camera3D,actor: Vector3,bell: Vector3,k: float,hull: Hull) -> void:
	var center:=actor.lerp(bell,.481)+Vector3.UP*.578
	var span:=maxf(3.983,actor.distance_to(bell)*1.046)
	if not actor.is_equal_approx(origin) or axis==Vector3.ZERO:
		origin=actor
		axis=_select(actor,bell,center,span,hull)
	cam.position=center+axis.rotated(Vector3.UP,.102*(k-.5))*(span-.274*k)+Vector3.UP*(.201+.234*k)
	cam.look_at(center)
	cam.fov=45.54
