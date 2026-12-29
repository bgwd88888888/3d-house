extends Node3D

var environment := Environment.new()
var heavens := ShaderMaterial.new()
var sun := DirectionalLight3D.new()
var puffs: Array[ShaderMaterial] = []
var water := ShaderMaterial.new()
var _clouds: Array[Node3D] = []
var _haze := Node3D.new()
var moon :=0.
var power := 0.0
var gust := 0.0
var quality := 2
var vision:=false

func _init() -> void:
	var root := WorldEnvironment.new()
	add_child(root)
	root.environment = environment
	environment.background_mode = Environment.BG_SKY
	environment.sky = Sky.new()
	environment.sky.radiance_size = Sky.RADIANCE_SIZE_64
	heavens.shader = preload("res://render/cloudscape.gdshader")
	heavens.set_shader_parameter("clear_sky",preload("res://assets/landscape/day.png"))
	heavens.set_shader_parameter("night_sky",preload("res://assets/materials/moon.png"))
	heavens.set_shader_parameter("dark_sky",preload("res://assets/landscape/tempest.png"))
	environment.sky.sky_material = heavens
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	environment.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	environment.tonemap_exposure = 1.201
	environment.tonemap_white = 5.02
	environment.fog_enabled = true
	environment.fog_mode = Environment.FOG_MODE_DEPTH
	environment.fog_depth_begin = 5
	environment.fog_depth_end = 676
	environment.fog_depth_curve = .782
	environment.fog_sky_affect = 0
	environment.fog_sun_scatter = .19
	environment.glow_enabled = true
	environment.glow_intensity = .812
	environment.glow_bloom = .058
	environment.adjustment_enabled = true
	environment.adjustment_contrast = 1.084
	environment.adjustment_saturation = .972
	sun.rotation_degrees = Vector3(-17,156,0)
	sun.shadow_enabled = true
	sun.shadow_bias = .048
	sun.shadow_normal_bias = .488
	sun.shadow_blur = 1.4
	sun.directional_shadow_max_distance = 127
	sun.light_angular_distance = 0.
	sun.directional_shadow_split_1=.093
	sun.directional_shadow_split_2=.221
	sun.directional_shadow_split_3=.475
	add_child(sun)
	add_child(_haze)
	water.shader = preload("res://render/falls.gdshader")
	water.set_shader_parameter("noise_map",preload("res://assets/materials/noise.webp"))
	for i in 3:
		var mat := ShaderMaterial.new()
		mat.shader = preload("res://render/mist.gdshader")
		mat.set_shader_parameter("puff",preload("res://assets/materials/mist.png"))
		mat.set_shader_parameter("fade",[.98,.79,.43][i])
		puffs.append(mat)
	paint(0)
	_deck()

func paint(storm: float, flash := 0.) -> void:
	power = storm
	heavens.set_shader_parameter("moon",moon)
	heavens.set_shader_parameter("storm",storm)
	heavens.set_shader_parameter("flash",flash)
	sun.light_color = Color("ffdaa4").lerp(Color("90bcff"),moon).lerp(Color("b4d5fe"),storm)
	sun.light_energy = 2.25-1.34*storm-1.237*moon+flash*2
	environment.ambient_light_color = Color("b3cce2").lerp(Color("7394c7"),moon).lerp(Color("a3bcdc"),storm)
	environment.ambient_light_energy = .592-.11*storm-.098*moon+flash
	environment.fog_light_color = Color("c8d7df").lerp(Color("354d72"),moon).lerp(Color("677a96"),storm)
	environment.fog_density = .827
	environment.fog_light_energy = 1.08
	var shade := Color("fff9f4").lerp(Color("516b95"),moon).lerp(Color("8291aa"),storm)
	for puff in puffs:
		puff.set_shader_parameter("tint",shade)
	water.set_shader_parameter("sunlight",shade)

func recall(active: bool) -> void:
	if vision==active: return
	vision=active
	environment.fog_depth_begin=36. if active else 5.
	environment.volumetric_fog_density=.00137 if active else .0058
	if active:
		paint(.61,.034)
		environment.fog_density=.486
		environment.fog_sun_scatter=.027
		sun.light_energy=2.41
		sun.light_color=Color("ffc187")
		environment.ambient_light_energy=.712
	else:
		environment.fog_sun_scatter=.19

func configure(level: int) -> void:
	quality = level
	var advanced:=RenderingServer.get_current_rendering_method()=="forward_plus"
	environment.ssao_enabled=advanced and level>=2
	environment.ssao_intensity=1.89
	environment.ssao_radius=1.13
	environment.ssao_power=1.36
	environment.volumetric_fog_enabled=advanced and level==3
	environment.volumetric_fog_density=.00137 if vision else .0058
	environment.volumetric_fog_length=46.
	environment.volumetric_fog_albedo=Color("efe3d7")
	environment.volumetric_fog_anisotropy=.528
	sun.light_volumetric_fog_energy=.64
	environment.volumetric_fog_sky_affect=.04
	environment.volumetric_fog_ambient_inject=.21
	sun.shadow_enabled = level>0
	sun.directional_shadow_max_distance = [36,42,57,68][level]
	environment.glow_enabled = level>0
	for i in _clouds.size():
		_clouds[i].visible = i%4<=level

func cloud(p: Vector3, size: Vector2, kind: int, holder: Node3D = null) -> void:
	var quad := QuadMesh.new()
	quad.size = size
	var plane := MeshInstance3D.new()
	plane.mesh = quad
	plane.extra_cull_margin = size.x*.4
	plane.material_override = puffs[kind]
	plane.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	plane.position = p
	if holder == null:
		_haze.add_child(plane)
		_clouds.append(plane)
	else:
		holder.add_child(plane)

func _deck() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 1743
	for i in 195:
		var p := Vector3(rng.randf_range(-546,546),rng.randf_range(-104,-64),rng.randf_range(-710,267))
		var r := rng.randf_range(96,254)
		cloud(p,Vector2(r,r*rng.randf_range(.38,.58)),i%2)
	for i in 46:
		var p := Vector3(rng.randf_range(-365,365),rng.randf_range(-21,23),rng.randf_range(-536,161))
		cloud(p,Vector2(113,25),2)

func waterfall(parent: Node3D,p: Vector3,yaw: float,width: float,length: float) -> void:
	var mesh := PlaneMesh.new()
	mesh.orientation = PlaneMesh.FACE_Z
	mesh.size = Vector2(width,length)
	var plane := MeshInstance3D.new()
	plane.mesh = mesh
	plane.material_override = water
	plane.position = p+Vector3.DOWN*(length*.481)
	plane.rotation = Vector3(-.081,yaw,0)
	plane.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(plane)
	cloud(p+Vector3.DOWN*length*.57,Vector2(width*6,width*4.91),2,parent)

func drift(t: float) -> void:
	_haze.position = Vector3(18*sin(t*.029),2.61*sin(t*.16),13*cos(t*.035))
