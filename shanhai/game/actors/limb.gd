extends RefCounted
## Two segments of fixed length. The pole selects the side of the bend.
var hinge:=Vector3.ZERO
var tip:=Vector3.ZERO

func solve(target: Vector3,pole: Vector3,upper: Vector3,lower: Vector3) -> void:
	var axis:=target.normalized()
	if axis==Vector3.ZERO: axis=Vector3.DOWN
	var normal:=pole.slide(axis)
	if normal.length_squared()<.000001:
		normal=(Vector3.FORWARD if absf(axis.z)<.9 else Vector3.RIGHT).slide(axis)
	normal=normal.normalized()
	var d:=clampf(target.length(),.12,upper.length()+lower.length()-.0014)
	var along:=(upper.length_squared()-lower.length_squared()+d*d)/(2.*d)
	hinge=along*axis+sqrt(maxf(0.,upper.length_squared()-along*along))*normal
	tip=axis*d
