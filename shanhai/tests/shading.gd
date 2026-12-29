extends SceneTree
const Beast=preload("res://actors/qilin.gd")
const Capture=preload("capture.gd")
func _initialize() -> void:
	run.call_deferred()
func run() -> void:
	var stage:=Capture.new(Vector2i(710,710))
	var camera:=Camera3D.new()
	root.add_child(stage)
	stage.add_child(camera)
	camera.position=Vector3(0,2.45,9)
	camera.fov=37
	camera.current=true
	var beast:=Beast.new()
	stage.add_child(beast)
	beast.rotation.y=PI
	var mat:=beast.hide_parts[0].mesh.surface_get_material(0) as ShaderMaterial
	var env:=Environment.new()
	env.background_mode=Environment.BG_COLOR
	env.background_color=Color("2f3f46")
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color.WHITE
	env.ambient_light_energy=.89
	env.tonemap_mode=Environment.TONE_MAPPER_FILMIC
	camera.environment=env
	var light:=DirectionalLight3D.new()
	stage.add_child(light)
	light.position=Vector3(5,5,6)
	light.look_at(Vector3(0,1,0))
	for i in 6:
		match i:
			1: mat.set_shader_parameter("bump",0.)
			2: mat.set_shader_parameter("metals",0.)
			3: mat.set_shader_parameter("beast",false)
			4:
				var dye:=StandardMaterial3D.new()
				dye.albedo_texture=mat.get_shader_parameter("coat")
				dye.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
				beast.hide_parts[0].material_override=dye
			5:
				var flat:=StandardMaterial3D.new()
				beast.hide_parts[0].material_override=flat
		for j in 3: await process_frame
		stage.grab("shade"+str(i))
	quit()
