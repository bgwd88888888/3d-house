extends "res://actors/rig.gd"

func _init() -> void:
	fit(preload("res://assets/characters/kun.glb"))
	body.get_node("Skeleton3D/Body").extra_cull_margin = 38

func pose(seconds: float, intensity: float) -> void:
	var t := seconds*.86
	for i in range(1,5):
		turn("Ray"+str(i), intensity*sin(t-i*.49)*.24, cos(t*.64-i*.41)*.09)
	for s in [-1,1]:
		var side := "R" if s>0 else "L"
		var wing := sin(t*.65+s*.26)
		turn("Fin"+side,wing*.13,0,wing*.26*s)
		turn("Fin"+side+"B",0,.086*s,.18*s*sin(t*.65-.82))
		for n in 2:
			for i in 6:
				turn("Whisk%s_%d_%d"%[side,n,i],.074*sin(t*1.2-i*.85+n), s*.092*cos(t*1.9-i*.65+n))
