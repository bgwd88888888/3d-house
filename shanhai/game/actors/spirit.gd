extends "res://actors/rig.gd"
## Smooth attack and recoil weights common to both guardian skeletons.
var pace:=0.
var gather:=0.
var strike:=0.
var stagger:=0.
var down:=0.
var move:=0.
var hit:=0.
var technique:=0
var hide_parts:=[]

func bind_form(scene: PackedScene,height: float) -> void:
	fit(scene)
	pivot.scale=Vector3.ONE*height
	hide_parts=body.find_children("*","MeshInstance3D")

func pose(t: float,dt: float,speed: float,mode: String,f: float,attack: int,hurt: float) -> void:
	var k:=1.-exp(-dt*22.)
	var readiness:=smoothstep(.0,.79,f) if mode=="wind" else float(mode=="strike")*(1.-smoothstep(.0,.37,f))
	var release:=smoothstep(.0,.41,f)*(1.-smoothstep(.64,1.,f)) if mode=="strike" else 0.
	move=lerpf(move,clampf(speed/3.62,0,1),k)
	pace+=dt*(5.87+speed*1.51)
	technique=attack
	gather=lerpf(gather,readiness,k)
	strike=lerpf(strike,release,k)
	stagger=lerpf(stagger,float(mode=="broken"),1.-exp(-dt*9.8))
	down=smoothstep(0,.81,f) if mode=="dead" else 0.
	hit=hurt
	for skin in hide_parts:
		skin.set_instance_shader_parameter("reaction",hurt*.7+gather*.29)
	animate(t)

func animate(_t: float) -> void:
	pass
