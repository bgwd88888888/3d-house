extends MeshInstance3D
## Additive dynamic geometry. Each strip joins real sword samples in world space.
const Light=preload("res://render/radiance.gd")
var strips := []
var rays := []
var mat:=ShaderMaterial.new()

func _init() -> void:
	mesh=ImmediateMesh.new()
	cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mat.shader=preload("res://render/filament.gdshader")
	mat.set_shader_parameter("blade",true)
	custom_aabb=AABB(Vector3(-800,-212,-1200),Vector3(1600,602,1800))

func sample(a: Vector3,b: Vector3,color: Color,life: float) -> void:
	var first: bool = strips.is_empty() or strips[-1][0].distance_squared_to(a)>8.7
	strips.append([a,b,color,life,life,first])

func bolt(a: Vector3,b: Vector3,color: Color,width := .08) -> void:
	rays.append([a,b,color,width,.18])

func resonate(tip: Vector3,bell: Vector3,phase: float,dt: float,eye: Vector3) -> void:
	var axis:=(bell-tip).cross(Vector3.UP).normalized()
	if axis.dot(eye-bell)<0.: axis=-axis
	for i in 3:
		var from:=tip
		var signum:=float(i-1)
		for j in 22:
			var t:=(j+1)*phase/22.
			var swell:=sin(t*PI)
			var spin:=signum*swell*.163
			var angle:=t*9.22-phase*3.86
			var offset:=axis*(swell*.582+spin*sin(angle))+Vector3.UP*(.21*swell+spin*cos(angle))
			var end:=tip.lerp(bell,t)+offset
			rays.append([from,end,Light.GOLD,.047 if i==1 else .019,dt+.049])
			from=end

func _v(p: Vector3,c: Color,x: float,y: float) -> void:
	mesh.surface_set_uv(Vector2(x,y))
	mesh.surface_set_color(c)
	mesh.surface_add_vertex(p)

func _ribbon(i: int) -> void:
	var first: Array=strips[i-1]
	var last: Array=strips[i]
	var before: Array=strips[i-2] if i>=2 and not first[5] else first
	var after: Array=strips[i+1] if i+1<strips.size() and not strips[i+1][5] else last
	var steps:=clampi(ceili(first[1].distance_to(last[1])/.213),1,6)
	var a: Vector3=first[0]
	var b: Vector3=first[1]
	var life: float=first[4]/first[3]
	var c: Color=last[2]
	c.a*=.74
	for j in steps:
		var f:=float(j+1)/steps
		var low: Vector3=first[0].cubic_interpolate(last[0],before[0],after[0],f)
		var high: Vector3=first[1].cubic_interpolate(last[1],before[1],after[1],f)
		var end:=lerpf(first[4]/first[3],last[4]/last[3],f)
		_v(a,c,0.,life)
		_v(b,c,1.,life)
		_v(low,c,0.,end)
		_v(low,c,0.,end)
		_v(b,c,1.,life)
		_v(high,c,1.,end)
		a=low
		b=high
		life=end

func step(dt: float,camera: Camera3D) -> void:
	mesh.clear_surfaces()
	for arr in [strips,rays]:
		for i in range(arr.size()-1,-1,-1):
			arr[i][4]-=dt
			if arr[i][4]<=0:
				arr.remove_at(i)
	if rays.is_empty() and strips.size()<2:
		return
	var active := false
	for i in range(1,strips.size()):
		var e: Array = strips[i]
		if e[5]:
			continue
		if not active:
			mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES,mat)
			active=true
		_ribbon(i)
	for ray in rays:
		if not active:
			mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES,mat)
			active=true
		var a: Vector3=ray[0]
		var b: Vector3=ray[1]
		var edge: Vector3=(b-a).cross(a-camera.position).normalized()*ray[3]
		var color: Color=ray[2]
		color.a=ray[4]*5.
		_v(a+edge,color,0.,-1.)
		_v(a-edge,color,1.,-1.)
		_v(b+edge,color,0.,-1.)
		_v(b+edge,color,0.,-1.)
		_v(b-edge,color,1.,-1.)
		_v(a-edge,color,1.,-1.)
	if active:
		mesh.surface_end()
