extends SubViewport
## Shared studio lighting and turntable for fitted equipment and trial opponents.
var camera:=Camera3D.new()
var clock:=0.
var model: Node3D
var zoom:=0.
var angle:=PI-.327
var yaw:=angle
var close_up:=false
var key_shadow:=true

func _ready() -> void:
	own_world_3d=true
	transparent_bg=true
	var width:=1440 if OS.has_feature("mobile") else 2160
	size=Vector2i(width,int(width/1.6))
	render_target_update_mode=SubViewport.UPDATE_ALWAYS
	msaa_3d=Viewport.MSAA_2X if OS.has_feature("mobile") else Viewport.MSAA_4X
	add_child(camera)
	camera.current=true
	camera.near=.03
	camera.far=35.
	camera.fov=31.
	var env:=Environment.new()
	env.background_mode=Environment.BG_COLOR
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color("bed2f1")
	env.ambient_light_energy=.458
	env.tonemap_mode=Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure=1.038 if key_shadow else .905
	camera.environment=env
	_light(Vector3(-2.8,3,4),Color("ffe5c8"),1.16,key_shadow)
	_light(Vector3(4,1.6,3),Color("bcdaff"),.452)
	_light(Vector3(2,4,-5),Color("ffe8c5"),1.75)
	_light(Vector3(-4,2,-5),Color("85cdfa"),.69)

func _light(p: Vector3,tint: Color,energy: float,shadow:=false) -> void:
	var sun:=DirectionalLight3D.new()
	sun.light_energy=energy
	sun.light_color=tint
	sun.shadow_enabled=shadow
	sun.directional_shadow_max_distance=24.
	sun.shadow_bias=.062
	sun.shadow_normal_bias=1.16
	sun.light_angular_distance=1.3
	add_child(sun)
	sun.position=p
	sun.look_at(Vector3(0,.96,0))

func mount(subject: Node3D) -> void:
	if model:
		remove_child(model)
		model.queue_free()
	model=subject
	add_child(model)
	advance(0.,true)

func advance(dt: float,snap:=false) -> void:
	clock+=dt
	var k:=1. if snap else (1.-exp(-dt*13.))
	zoom=lerpf(zoom,float(close_up),k)
	yaw=lerp_angle(yaw,angle,k)
	model.rotation.y=yaw+.045*sin(clock*.87)
	_frame(1. if snap else dt)

func _frame(_dt: float) -> void:
	pass

func compose(focus: Vector3,rise: float,depth: float) -> void:
	camera.position=focus+Vector3(0,rise,depth)
	camera.look_at(focus)
