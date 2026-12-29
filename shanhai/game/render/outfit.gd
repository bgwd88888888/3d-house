extends RefCounted
## Surface names are the material contract shared with the GLB sculpting tools.

const PATINA = preload("res://assets/materials/patina.png")
const SCALEPLATE = preload("res://assets/materials/scaleplate.png")
const DAMASK = preload("res://assets/materials/cloud_silk.png")
const FABRIC = preload("res://assets/materials/rough_linen_diff.webp")
const WEAVE = preload("res://assets/materials/rough_linen_nor_gl.webp")
const FEATHER = preload("res://assets/materials/feather_stitch.png")
const SCALE = preload("res://assets/materials/scales.png")
const PORE = preload("res://assets/materials/rock_face_03_nor_gl.webp")
const BARK = preload("res://assets/materials/bark_color.webp")
const BARK_N = preload("res://assets/materials/bark_normal.webp")
const Livery = preload("res://render/livery.gd")

static func apply(model: Node3D) -> void:
	for part: MeshInstance3D in model.find_children("*","MeshInstance3D"):
		var mesh: Mesh = part.mesh
		part.extra_cull_margin = 4
		for i in mesh.get_surface_count():
			var mat := mesh.surface_get_material(i) as StandardMaterial3D
			if not mat or mat.has_meta(&"fitted"):
				continue
			if mat.resource_name in Livery.MATERIALS or mat.resource_name=="frost_portrait":
				mesh.surface_set_material(i,Livery.create(mat.resource_name))
				continue
			mat.set_meta(&"fitted", true)
			mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
			match mat.resource_name:
				"satin":
					var satin:=ShaderMaterial.new()
					satin.shader=preload("res://render/satin.gdshader")
					satin.set_shader_parameter("silk",DAMASK)
					satin.set_shader_parameter("filigree",FEATHER)
					mesh.surface_set_material(i,satin)
				"water_sleeve","mist_skirt","cloud_ribbon":
					var veil:=ShaderMaterial.new()
					var ribbon:=mat.resource_name=="cloud_ribbon"
					var skirt:=mat.resource_name=="mist_skirt"
					veil.shader=preload("res://render/gauze.gdshader")
					veil.set_shader_parameter("silk",DAMASK)
					veil.set_shader_parameter("filigree",FEATHER)
					veil.set_shader_parameter("density",.073 if skirt else (.411 if ribbon else .365))
					veil.set_shader_parameter("length_ratio",3.026 if ribbon else 1.538)
					mesh.surface_set_material(i,veil)
				"summer_weave","winter_weave":
					var robe:=ShaderMaterial.new()
					var winter:=mat.resource_name=="winter_weave"
					robe.shader=preload("res://render/embroidery.gdshader")
					robe.set_shader_parameter("cloth",preload("res://assets/materials/phoenix_weave.png") if winter else preload("res://assets/materials/crane_weave.png"))
					robe.set_shader_parameter("linen",WEAVE)
					robe.set_shader_parameter("winter",winter)
					mesh.surface_set_material(i,robe)
				"damask","brocade_red":
					mat.albedo_texture=DAMASK
					var scarlet:=mat.resource_name=="brocade_red"
					mat.albedo_color=Color(.94,1.05,1.32) if scarlet else Color(1.,1.055,1.145)
					_bump(mat,WEAVE,.18)
					mat.roughness=.79 if scarlet else .57
					if scarlet: mat.metallic_specular=.196
					mat.rim_enabled=true
					mat.rim=.19
					mat.rim_tint=.54
				"engraved","lamellar":
					mat.albedo_texture=PATINA if mat.resource_name=="engraved" else SCALEPLATE
					mat.albedo_color=Color(1.372,1.346,1.39)
					mat.metallic=.44
					mat.roughness=.43
					_bump(mat,PORE,.19)
				"enamel":
					mat.albedo_texture=DAMASK
					mat.albedo_color=Color(.74,1.02,1.68)
					mat.roughness=.321
					mat.metallic=.436
					mat.clearcoat_enabled=true
					mat.clearcoat=.445
					mat.clearcoat_roughness=.292
				"porcelain":
					mat.albedo_texture=DAMASK
					mat.albedo_color=Color(1.16,1.39,1.89)
					mat.roughness=.718
					mat.metallic_specular=.23
					_bump(mat,WEAVE,.125)
					mat.rim_enabled=true
					mat.rim=.174
				"twill":
					mat.albedo_texture=FABRIC
					mat.albedo_color=Color(1.08,1.22,1.28)
					mat.metallic_specular=.127
					mat.roughness=.862
					_bump(mat,WEAVE,.17)
				"silk","hide":
					mat.albedo_texture = FABRIC
					mat.albedo_color = Color(0.92,0.9,0.91)
					_bump(mat, WEAVE, 0.22)
					mat.roughness = 0.68
					mat.roughness_texture = preload("res://assets/materials/rough_linen_rough.webp")
				"skin":
					mat.roughness=.617
					mat.metallic_specular=.213
					mat.backlight_enabled=true
					mat.backlight=Color(.174,.061,.039)
					_bump(mat,PORE,.027)
				"brass","steel","iron":
					mat.metallic = 0.55 if mat.resource_name == "brass" else 0.77
					mat.roughness = 0.2 if mat.resource_name == "steel" else 0.39
					if mat.resource_name != "steel":
						_bump(mat,PORE,0.13)
				"wood":
					var trunk:=ShaderMaterial.new()
					trunk.shader=preload("res://render/branches.gdshader")
					trunk.set_shader_parameter("bark",BARK)
					trunk.set_shader_parameter("normal_tex",BARK_N)
					mesh.surface_set_material(i,trunk)
				"hair","silver_hair":
					var strands:=ShaderMaterial.new()
					strands.shader=preload("res://render/hair.gdshader")
					strands.set_shader_parameter("silver",mat.resource_name=="silver_hair")
					mesh.surface_set_material(i,strands)
				"jade","heat","ember","cinder":
					mat.emission_enabled = true
					mat.emission = Color("61ffe2") if mat.resource_name == "jade" else (Color("ff3313") if mat.resource_name=="cinder" else Color("ff803a"))
					mat.emission_energy_multiplier = {"jade":0.6, "heat":4.2, "ember":1.25,"cinder":4.71}[mat.resource_name]
				"scales":
					mat.albedo_texture = SCALE
					mat.roughness = 0.53
					mat.albedo_color = Color(1.42,1.43,1.5)
					_bump(mat,PORE,0.27)

static func _bump(mat: StandardMaterial3D, texture: Texture2D, strength: float) -> void:
	mat.normal_enabled = true
	mat.normal_texture = texture
	mat.normal_scale = strength

static func prepare_terrain(model: Node3D) -> void:
	apply(model)
	for item: MeshInstance3D in model.find_children("*","MeshInstance3D"):
		for i in item.mesh.get_surface_count():
			var mat:=item.mesh.surface_get_material(i) as StandardMaterial3D
			if not mat: continue
			if mat.resource_name in ["foliage","maple","prunus"]:
				item.mesh.surface_set_material(i,preload("res://render/terrain.gd").canopy(mat.resource_name))
			elif mat.resource_name in ["flora","grass"]:
				var blades:=ShaderMaterial.new()
				blades.shader=preload("res://render/flora.gdshader")
				item.mesh.surface_set_material(i,blades)
			elif mat.resource_name=="votive":
				var flag:=ShaderMaterial.new()
				flag.shader=preload("res://render/votive.gdshader")
				flag.set_shader_parameter("damask",DAMASK)
				flag.set_shader_parameter("linen",WEAVE)
				item.mesh.surface_set_material(i,flag)
			elif mat.resource_name in ["lampion","lattice"]:
				var paper:=ShaderMaterial.new()
				paper.shader=preload("res://render/rice_paper.gdshader")
				paper.set_shader_parameter("lantern",mat.resource_name=="lampion")
				paper.set_shader_parameter("paper",preload("res://assets/materials/noise.webp"))
				item.mesh.surface_set_material(i,paper)
			elif mat.resource_name=="granite":
				item.mesh.surface_set_material(i,preload("res://render/terrain.gd").mountain())
			elif mat.resource_name=="frost":
				item.mesh.surface_set_material(i,preload("res://render/terrain.gd").glacier())
			elif not mat.has_meta("assigned"):
				mat.set_meta("assigned",true)
				preload("res://render/terrain.gd").material(mat,mat.resource_name)
