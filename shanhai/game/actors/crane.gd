extends "res://actors/rig.gd"

func _init() -> void:
	fit(preload("res://assets/characters/crane.glb"))

func beat(t: float,strength: float) -> void:
	var flap:=t*4.06
	var lift:=sin(flap)*strength
	turn("Keel",-.024*lift,.042*sin(t*1.5),.093*cos(t*.43))
	slide("Keel",Vector3.UP*.075*lift)
	turn("Neck",.035*lift+.034*sin(t*2.3),.065*sin(t*.838))
	for s in [-1.,1.]:
		var side: String="L" if s<0. else "R"
		turn("Arm"+side,.08+.14*lift,s*.171,s*(.16+.63*lift))
		turn("Tip"+side,.083*lift,-s*.077,s*(-.235+.536*sin(flap-.93)*strength))
