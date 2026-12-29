extends RefCounted
## A swept circle test is used so a fast dive cannot skip a gate.
const PATH := [
	Vector3(18,54,-340),Vector3(-21,62,-363),Vector3(-73,52,-354),
	Vector3(-93,44,-306),Vector3(-78,31,-266),Vector3(-37,24,-240),
	Vector3(22,37,-238),Vector3(72,58,-249),Vector3(98,66,-294),
	Vector3(99,77,-339),Vector3(74,67,-370),Vector3(37,60,-359),
	Vector3(18,54,-326)
]
var live := false
var time := 0.0
var limit := 0.
var ring := 0
var previous := Vector3.ZERO

func begin(start: Vector3,challenge: int) -> void:
	live=true
	limit=[108.,79.,53.][challenge]
	ring=0
	time=0.0
	previous=start

func tick(dt: float,pos: Vector3) -> String:
	time+=dt
	var target: Vector3 = PATH[ring]
	var close := Geometry3D.get_closest_point_to_segment(target,previous,pos)
	previous=pos
	if close.distance_to(target)<=7.21:
		ring+=1
		if ring>=PATH.size():
			live=false
			return "win"
		return "gate"
	if time>=limit:
		live=false
		return "miss"
	return ""
