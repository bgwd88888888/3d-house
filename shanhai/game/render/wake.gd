extends MeshInstance3D
## Jade contrails. History is sampled on the sword, then displaced by the air current.
var ribbon:=ImmediateMesh.new()
var mat:=ShaderMaterial.new()
var track: Array=[]
var elapsed:=0.

func _init() -> void:
	mesh=ribbon
	cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mat.shader=preload("res://render/filament.gdshader")
	mat.render_priority=5
	custom_aabb=AABB(Vector3(-640,-230,-810),Vector3(1370,650,1190))

func _vertex(point: Vector3,uv: Vector2,ink: Color) -> void:
	ribbon.surface_set_color(ink)
	ribbon.surface_set_uv(uv)
	ribbon.surface_add_vertex(point)

func _stream(layer: int,cam: Camera3D) -> void:
	ribbon.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP,mat)
	for i in track.size():
		var frame: Array=track[i]
		var p: Vector3=frame[0]
		var old: Vector3=track[maxi(i-1,0)][0]
		var next: Vector3=track[mini(i+1,track.size()-1)][0]
		var d: Vector3=next-old
		var across:=d.cross(cam.position-p).normalized()
		var visibility:=smoothstep(1.53,4.23,(cam.position-p).dot(cam.basis.z))
		var age: float=clampf(frame[1]/.431,0.,1.)
		var size:=.009+.038*age
		var c:=Color("acfff5")
		c.a=.84*age
		match layer:
			0:
				size=.079+.291*age
				c=Color(.031,.724,.78,.23*age)
			1:
				size=.016+.063*age
				c=Color(.39,.813,.777,.79*age)
			2,3:
				var orient:=1. if layer==2 else -1.
				var radius:=.035+(1.-age)*.617
				var k: float=frame[2]*10.94
				p+=orient*radius*(across*cos(k)+Vector3.UP*.566*sin(k))
				size=.009+.026*age
				c=Color(.67,.916,1.,.57*age)
		c.a*=visibility
		size*=lerpf(.24,1.,visibility)
		_vertex(p+across*size,Vector2(0,age),c)
		_vertex(p-across*size,Vector2(1,age),c)
	ribbon.surface_end()

func flow(pos: Vector3,active: bool,stream: float,dt: float,cam: Camera3D) -> void:
	ribbon.clear_surfaces()
	elapsed+=dt
	for i in range(track.size()-1,-1,-1):
		var v:Array=track[i]
		v[0].z+=dt*stream
		v[0].y+=dt*.17
		v[1]-=dt
		if v[1]<=0:
			track.remove_at(i)
	if active:
		if not track.is_empty() and pos.distance_squared_to(track[-1][0])>25.:
			track.clear()
		track.append([pos,.431,elapsed])
	if track.size()>2:
		for layer in 4:
			_stream(layer,cam)
