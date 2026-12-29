extends RefCounted
## Keep the supporting ankle over its planted point until the next swing.
## An attack, a stop or an abrupt direction change can require a shorter step.
var anchors: Array[Vector3]=[Vector3.INF,Vector3.INF]
var phase:=Vector2.ZERO
var duration:=Vector2.ZERO
var fixed: Array[bool]=[false,false]
var height:=Vector2.ZERO
var previous:=Vector3.INF
var frame:=Transform3D.IDENTITY
var inverse:=Transform3D.IDENTITY
var delta:=.0
var weight:=.0
var active:=false
var studio:=false
var studio_travel:=Vector3.ZERO

func begin(space: Transform3D,dt: float,pace: float,free: bool) -> void:
	delta=dt
	weight=pace
	frame=space
	# In the wardrobe the camera tracks the root. Keep planted feet still in
	# this unrotated virtual space while the user spins the figure.
	if studio: frame.origin+=studio_travel
	inverse=frame.affine_inverse()
	active=not free and dt<.149
	if not active or previous.distance_squared_to(frame.origin)>1.:
		anchors.fill(Vector3.INF)
		duration=Vector2.ZERO
	previous=frame.origin

func _lift(side: int,gap: float,step: bool) -> void:
	phase[side]=0.
	duration[side]=lerpf(.137,.069,weight) if step else lerpf(.097,.057,weight)
	height[side]=clampf(.026+gap*.14,.033,.091) if step else .041

func support(side: int,goal: Vector3,floor_y: float) -> Vector3:
	fixed[side]=false
	if not active: return goal
	var rise:=goal.y-floor_y
	if not anchors[side].is_finite():
		if rise<=.015: anchors[side]=frame*goal
		return goal
	var planted:=inverse*anchors[side]
	planted.y=goal.y
	var gap:=planted.distance_to(goal)
	if duration[side]<=0.:
		var limit:=lerpf(.108,.186,weight)
		if duration[1-side]>0.: limit+=.111
		if rise<.022 and gap<limit:
			fixed[side]=true
			return planted
		_lift(side,gap,rise<.022)
	phase[side]=minf(1.,phase[side]+delta/duration[side])
	var t:=phase[side]
	if t>=1. or (t>=.8 and rise<=.015 and height[side]*sin(PI*t)<=.016):
		duration[side]=.0
		anchors[side]=frame*goal if rise<=.015 else Vector3.INF
		return goal
	var result:=planted.lerp(goal,smoothstep(.0,1.,t))
	result.y=maxf(goal.y,floor_y+height[side]*sin(PI*t))
	return result
