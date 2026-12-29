extends RefCounted
## The eyes settle before the head. The lids, brows, lip corners and jaw
## each have their own falloff on the head mesh, in metres.
const Rig=preload("res://actors/rig.gd")
var look:=Vector2.ZERO
var intent:=Vector2.ZERO
var concern:=0.
var relief:=0.
var lids:=0.
var focus:=.0
var ease:=.0

func _blink(t: float,hit: float,fall: float) -> float:
	var phase:=fposmod(t,12.49)
	var close:=minf(absf(phase-3.22),minf(absf(phase-8.39),absf(phase-11.87)))
	var shut:=1.-smoothstep(.018,.134,close)
	return maxf(smoothstep(.4,.72,fall),maxf(hit*.73,shut))

func _gaze(t: float,dt: float) -> void:
	var shift:=Vector2(tanh(3.*sin(t*1.71)),sin(.93+t*1.245))*.074
	var target:=(intent+shift).limit_length()
	look=look.lerp(target,1.-exp(-dt*31.))

func update(rig: Rig,skin: Array[Node],t: float,dt: float,hit: float,fall: float,effort: float) -> void:
	var closed:=_blink(t,hit,fall)
	var before:=look
	_gaze(t,dt)
	if not look.is_equal_approx(before) or closed!=lids:
		for part in skin:
			part.set_instance_shader_parameter("sight",look)
			part.set_instance_shader_parameter("blink",closed)
	lids=closed
	rig.slide("Blink",Vector3(0,-.0027,-.0012)*closed)
	focus=lerpf(focus,clampf(concern+effort*.81+hit*.53,-1.,1.),1.-exp(-dt*13.6))
	ease=lerpf(ease,relief,1.-exp(-dt*7.9))
	for side in ["L","R"]:
		var s:=-1. if side=="L" else 1.
		var lift:=-.00261*focus+look.y*.00127+look.x*s*.00064
		rig.slide("Brow"+side,Vector3(-s*.00116*focus,lift,-.00042*focus))
		rig.turn("Brow"+side,0.,.0,s*.102*focus)
		rig.slide("Lip"+side,Vector3(s*(.00139*ease-.00045*focus),.00253*ease-.0009*focus,.00062*ease))
	var breath:=.5+.5*sin(t*2.271+.36*sin(t*1.82))
	rig.turn("Jaw",-.0047*breath-.014*hit+.011*minf(focus,.0))
