extends MultiMeshInstance3D
## Frost rises behind the moving damage edge. Quills point to their exact landing zone.
const Light=preload("res://render/radiance.gd")
static var shapes:={}
var ring: bool
var ice: bool

func _init(part: Dictionary) -> void:
	ring=part.wave
	ice=part.element=="ice"
	var count:=116 if ice else (46 if ring else 7)
	multimesh=MultiMesh.new()
	multimesh.transform_format=MultiMesh.TRANSFORM_3D
	if not shapes.has(part.element):
		shapes[part.element]=_shape(ice)
	multimesh.mesh=shapes[part.element]
	multimesh.instance_count=count
	cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	position=part.p

static func _shape(frost: bool) -> ArrayMesh:
	var mesh:=SurfaceTool.new()
	mesh.begin(Mesh.PRIMITIVE_TRIANGLES)
	var material:=Light.tint(Color.WHITE,.0)
	material.vertex_color_use_as_albedo=true
	mesh.set_material(material)
	if frost:
		for i in 5:
			var a:=i*TAU/5
			var b:=(i+1)*TAU/5
			mesh.set_color(Color("195b9a") if i%2 else Color("438fb9"))
			mesh.add_vertex(Vector3(sin(a),0,cos(a)))
			mesh.set_color(Color("77d6f4"))
			mesh.add_vertex(Vector3(sin(b),0,cos(b)))
			mesh.set_color(Color(1.5,2.38,2.81))
			mesh.add_vertex(Vector3(.21,1.,.72))
	else:
		for side in [-1.,1.]:
			for j in 18:
				var u:=j/18.
				var v:=(j+1)/18.
				var a:=Vector3(.23*sin(u*PI),u,0)
				var b:=Vector3(.23*sin(v*PI),v,0)
				var edge:=a+Vector3(side*pow(sin(PI*u),.72)*.943,.103*u*(1.-u),-.168)
				var tip:=b+Vector3(side*pow(maxf(0.,sin(PI*v)),.72)*.961,.117*v*(1.-v),-.163)
				if j%3==0: tip.x*=.77
				var blue:=Color("1a629e").lerp(Color("70ffda"),v)
				for point in [a,edge,tip,a,tip,b]:
					mesh.set_color(Color(1.97,1.59,.66) if point==a or point==b else blue)
					mesh.add_vertex(point)
	return mesh.commit()

func progress(fraction: float,radius: float) -> void:
	var n:=multimesh.instance_count
	for i in n:
		var theta:=TAU*i/n
		var radial:=Vector3(sin(theta),0,cos(theta))
		var axis:=Basis(Vector3.UP,theta)
		var p: Vector3
		var dims: Vector3
		if ring:
			var seed:=sin(i*55.312+22.)*.5+.5
			var height:=(.3+.48*seed)*smoothstep(0.,.09,fraction)*(1.-smoothstep(.84,1.,fraction))
			var rise:=smoothstep(.0,3.,radius)
			dims=Vector3((.072+.071*seed)*rise,height,.113) if ice else Vector3(.17,.96,.061)*rise
			p=radial*(radius-.193-.43*seed)+Vector3.UP*(-.071 if ice else .11)
			axis=axis.rotated(radial,.34*seed if ice else 1.17)
		else:
			var reach:=.0 if i==0 else 1.23
			var t:=smoothstep(.59,.998,fraction)
			var turn:=theta+fraction*1.1
			axis=Basis(Vector3.UP,turn)*Basis(Vector3.RIGHT,.173+.097*t)
			var drop:=(2.371+.41*sin(5.*theta))*(1.-t)
			p=Vector3(sin(turn)*reach,drop,cos(turn)*reach)
			var length:=(1.29 if i else 1.78)*smoothstep(0.,.27,fraction)
			dims=Vector3(.157,length,.157)
		multimesh.set_instance_transform(i,Transform3D(axis.scaled_local(dims),p))
