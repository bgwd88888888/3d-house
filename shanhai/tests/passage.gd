extends SceneTree
## Start at a grid of grounded positions within bell range. Exclude solid
## volumes, then issue both interactions and test both arch clearances.
const Islands=preload("res://world/atlas.gd")
const Pilot=preload("pilot.gd")
var errors:=0
var count:=0

func _initialize() -> void:
	var test:=Pilot.new()
	for x in range(-8,9):
		for z in range(-8,9):
			var point:=Islands.BELL+Vector3(x*.657,0,z*.657)
			if point.distance_to(Islands.BELL)>=5.58: continue
			if not test.game.travel.hull.resolve(point,point,false).is_equal_approx(point): continue
			try_from(point)
	print("PASSAGE ",count," positions, failures ",errors)
	quit(mini(errors,1))

func try_from(point: Vector3) -> void:
	var pilot:=Pilot.new()
	pilot.a.pos=point
	pilot.tick()
	pilot.press("use")
	pilot.press("use")
	count+=1
	var first:=false
	var second:=false
	var guided:=pilot.game.travel.pilot.passage
	for i in 820:
		pilot.tick()
		var at:=pilot.a.pos
		if absf(at.z+15.)<.34: first=absf(at.x)<1.6 and at.y>.51 and at.y<2.31
		if absf(at.z+66.)<.34: second=absf(at.x)<1.6 and at.y>8.5 and at.y<11.73
		if pilot.game.duel.active: break
	if not (first and second and guided and pilot.game.duel.active):
		errors+=1
		print("FAIL from ",point," at ",pilot.a.pos," path ",pilot.game.travel.pilot.path)
