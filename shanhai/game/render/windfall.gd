extends MultiMeshInstance3D
## Seeded fallen and airborne petals, snow and sparks. Movement is GPU-side.
const Map=preload("res://world/atlas.gd")
const COLORS=[
	["9c291b","b53e21","d5712e","de8e35"],
	["d8b862","b3913b","ba8e54","bbb651"],
	["ffe6e3","f4aaa3","edd8d2","faa4a1"],
	["ef4a13","de7324","ffb951","ffc356"],
	["c7d492","748d4f","98af61","a8a350"],
	["e3f5ff","c1dfed","f7fdff","b5d9f2"]]

func _init(id: int) -> void:
	var type: int=[0,1,2,3,4,1,2,0,5,0][id]
	var rng:=RandomNumberGenerator.new()
	rng.seed=138913+id
	var diffuse:=ShaderMaterial.new()
	diffuse.shader=preload("res://render/windfall.gdshader")
	diffuse.set_shader_parameter("frost",float(id==8))
	diffuse.set_shader_parameter("ember",float(id==3))
	var quad:=PlaneMesh.new()
	quad.size=Vector2(.91,1.15)
	quad.material=diffuse
	multimesh=MultiMesh.new()
	multimesh.mesh=quad
	multimesh.transform_format=MultiMesh.TRANSFORM_3D
	multimesh.use_custom_data=true
	multimesh.use_colors=true
	var count:=980 if id in [0,2,6,7,8] else 572
	multimesh.instance_count=count
	var r: float=Map.RADII[id]
	for i in count:
		var flying:=i%4==0 or id==3 or (id==8 and i%3==0)
		var a:=rng.randf()*TAU
		var factor:=rng.randf()
		var length:=sqrt(factor)*.993 if flying else pow(factor,.52)*(.759+.177*cos(a*4.0))
		if id==3: length=rng.randf_range(.475,.857)
		var p:=Vector3(sin(a),0,cos(a))*length*r
		p.y=.029+rng.randf()*.015
		if id==3 and absf(p.x)<3.2 and p.z>0: p.x+=4.4
		var s:=rng.randf_range(.043,.143)*(.555 if type in [2,3,5] else 1.)
		if flying: s*=.78
		var rot:=Basis(Vector3.UP,rng.randf()*TAU).scaled(Vector3.ONE*s)
		multimesh.set_instance_transform(i,Transform3D(rot,p))
		multimesh.set_instance_color(i,Color(COLORS[type][i%4]).srgb_to_linear())
		multimesh.set_instance_custom_data(i,Color(rng.randf(),rng.randf(),float(flying),rng.randf()))
	cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	extra_cull_margin=8.5
	visibility_range_end=66.
	visibility_range_end_margin=4.
