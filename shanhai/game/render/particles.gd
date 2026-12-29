extends MultiMeshInstance3D
## One instanced batch for steel sparks, wind streaks and spirit fragments.
const LIMIT := 480
var motes := []
var rng := RandomNumberGenerator.new()

func _init() -> void:
	var mesh := QuadMesh.new()
	var mat := ShaderMaterial.new()
	mat.shader=preload("res://render/mote.gdshader")
	mesh.material=mat
	multimesh=MultiMesh.new()
	multimesh.transform_format=MultiMesh.TRANSFORM_3D
	multimesh.use_colors=true
	multimesh.mesh=mesh
	multimesh.instance_count=LIMIT
	multimesh.visible_instance_count=0
	cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	rng.seed=1782

func emit(p: Vector3,v: Vector3,hue: Color,width: float,life: float,gravity: float,length: float) -> void:
	if motes.size()<LIMIT:
		motes.append([p,v,hue,width,life,gravity,length,life])

func burst(p: Vector3,hue: Color,count: int,velocity := 8.,size := .033) -> void:
	for i in count:
		var phi:=rng.randf()*TAU
		var v:=Vector3(sin(phi),rng.randf_range(-.65,1.11),cos(phi))*rng.randf_range(.18,1.17)*velocity
		emit(p,v,hue,rng.randf_range(size*.18,size*.84),rng.randf_range(.21,.61),-10.,.045)

func seeds(p: Vector3,hue: Color,count: int) -> void:
	for i in count:
		var phi:=rng.randf()*TAU
		var swirl:=Vector3(sin(phi),0.,cos(phi))
		var start:=p+swirl*rng.randf_range(.08,.41)+Vector3.UP*rng.randf_range(.14,1.64)
		var v:=swirl.rotated(Vector3.UP,.69)*rng.randf_range(.14,1.059)+Vector3.UP*rng.randf_range(.12,1.68)
		emit(start,v,hue,rng.randf_range(.015,.046),rng.randf_range(.71,2.21),1.289,.032)

func breeze(p: Vector3,t: float,storm: float,flying: bool) -> void:
	for i in int(1+storm*9):
		var b:=p+Vector3(rng.randf_range(-14,14),rng.randf_range(.11,9.91),rng.randf_range(-14,14))
		if storm>.43:
			emit(b,Vector3(-3.1,-22,0),Color(.58,.74,.89,.39),.012,.76,-3.2,.041)
		else:
			emit(b,Vector3(-1.6,.17+sin(t),.26),Color(1.,.84,.53,.77),.021,2.36,0,.028)
	if flying:
		var drift:=rng.randf_range(-.873,.873)
		emit(p+Vector3(drift*.142,.095,0),Vector3(drift,.23,.0),Color(.42,1.,.84,.76),.022,.407,.64,.017)

func step(dt: float) -> void:
	for i in range(motes.size()-1,-1,-1):
		var e: Array = motes[i]
		e[4]-=dt
		if e[4]<=0:
			motes.remove_at(i)
			continue
		e[1].y+=e[5]*dt
		e[0]+=e[1]*dt
	var amount:=motes.size()
	multimesh.visible_instance_count=amount
	for i in amount:
		var e: Array = motes[i]
		var v: Vector3 = e[1]
		var k: float = e[4]/e[7]
		var side:=Vector3.RIGHT if absf(v.normalized().y)>.95 else Vector3.UP
		var rot:=Basis.looking_at(v.normalized(),side) if v.length_squared()>.001 else Basis.IDENTITY
		multimesh.set_instance_transform(i,Transform3D(rot.scaled_local(Vector3(e[3],e[3],maxf(e[3],v.length()*e[6]))),e[0]))
		var color: Color=e[2]
		color.a*=smoothstep(.0,.712,k)
		multimesh.set_instance_color(i,color)
