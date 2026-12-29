extends RefCounted

const PATH = "res://assets/materials/"
const SURFACES = {
	"tile":["RoofingTiles007_1K-JPG_Color.jpg","RoofingTiles007_1K-JPG_NormalGL.jpg",.42,1.23],
	"lacquer":["Wood049_1K-JPG_Color.jpg","Wood049_1K-JPG_NormalGL.jpg",.45,1.52],
	"cliff":["rock_face_03_diff.webp","rock_face_03_nor_gl.webp",1.12,1.04],
	"granite":["aerial_rocks_01_diff.webp","aerial_rocks_01_nor_gl.webp",.9,1.01],
	"stone":["Concrete033_1K-JPG_Color.jpg","Concrete033_1K-JPG_NormalGL.jpg",.76,1.22],
	"brick":["strip_color.webp","strip_normal.webp",.97,1.22],
	"slab":["PavingStones070_1K-JPG_Color.jpg","PavingStones070_1K-JPG_NormalGL.jpg",.68,1.04],
	"path":["square_color.webp","square_normal.webp",.73,1.14],
	"earth":["rocky_terrain_02_diff.webp","rocky_terrain_02_nor_gl.webp",.91,1.06],
	"field":["Grass008_1K-JPG_Color.jpg","Grass008_1K-JPG_NormalGL.jpg",.81,1.01]
}

static func material(mat: StandardMaterial3D, name: String) -> void:
	if name=="paper":
		mat.emission_enabled = true
		mat.emission = Color("ec772c")
		mat.emission_energy_multiplier = .236
	elif name=="grass":
		mat.backlight_enabled = true
		mat.backlight = Color(.3,.31,.18)
	elif name=="brocade":
		mat.albedo_texture = preload("res://assets/materials/patina.png")
		mat.albedo_color = Color(1.69,1.53,1.45)
		mat.roughness = .54
		mat.metallic = .27
	elif SURFACES.has(name):
		var entry: Array = SURFACES[name]
		mat.albedo_texture = load(PATH+entry[0])
		mat.normal_enabled = true
		mat.normal_texture = load(PATH+entry[1])
		mat.normal_scale = entry[2]
		mat.albedo_color = Color.WHITE*entry[3]
		if name=="field":
			mat.albedo_color=Color(.722,.653,.683)
		mat.metallic_specular = .21
		mat.roughness = .8
		if name in ["tile","lacquer","slab","stone"]:
			mat.roughness_texture=load(PATH+entry[0].replace("_Color.jpg","_Roughness.jpg"))
		elif name in ["cliff","granite","earth"]:
			mat.roughness_texture=load(PATH+entry[0].replace("_diff.webp","_rough.webp"))
		elif name in ["brick","path"]:
			var arm:=load(PATH+entry[0].replace("_color.webp","_arm.webp")) as Texture2D
			mat.ao_enabled=true
			mat.ao_texture=arm
			mat.roughness_texture=arm
			mat.roughness_texture_channel=BaseMaterial3D.TEXTURE_CHANNEL_GREEN

static func courtyard() -> ShaderMaterial:
	var slab:=ShaderMaterial.new()
	slab.shader=preload("res://render/flagstone.gdshader")
	slab.set_shader_parameter("slate",preload("res://assets/materials/wet_slate.png"))
	slab.set_shader_parameter("detail",preload("res://assets/materials/Concrete033_1K-JPG_NormalGL.jpg"))
	slab.set_shader_parameter("weather",preload("res://assets/materials/noise.webp"))
	return slab

static func ritual(island: int) -> ShaderMaterial:
	var mat:=ShaderMaterial.new()
	mat.shader=preload("res://render/glyph_stone.gdshader")
	mat.set_shader_parameter("seal",preload("res://assets/materials/sealstone.png"))
	mat.set_shader_parameter("noise_map",preload("res://assets/materials/noise.webp"))
	mat.set_shader_parameter("base_nm",preload("res://assets/materials/Concrete033_1K-JPG_NormalGL.jpg"))
	mat.set_shader_parameter("wet",1. if island<0 else .39)
	mat.set_shader_parameter("island",island)
	mat.set_shader_parameter("grain",preload("res://assets/materials/aerial_rocks_01_diff.webp"))
	return mat

static func glacier() -> ShaderMaterial:
	var mat:=ShaderMaterial.new()
	mat.shader=preload("res://render/glacier.gdshader")
	mat.set_shader_parameter("facets",preload("res://assets/materials/rock_face_03_diff.webp"))
	mat.set_shader_parameter("veins",preload("res://assets/materials/noise.webp"))
	return mat

static func canopy(name: String) -> ShaderMaterial:
	var mat:=ShaderMaterial.new()
	mat.shader=preload("res://render/canopy.gdshader")
	var species: String="needle" if name=="foliage" else name
	mat.set_shader_parameter("leaves",load(PATH+species+".png"))
	mat.set_shader_parameter("warm",Color(1.06,1.08,1.11) if name!="maple" else Color(.92,.871,.774))
	mat.set_shader_parameter("flex",.065 if name=="foliage" else .144)
	return mat

static func mountain() -> ShaderMaterial:
	var mat:=ShaderMaterial.new()
	mat.shader=preload("res://render/alpine.gdshader")
	mat.set_shader_parameter("granite",preload("res://assets/materials/aerial_rocks_01_diff.webp"))
	mat.set_shader_parameter("layers",preload("res://assets/materials/rock_face_03_diff.webp"))
	mat.set_shader_parameter("breaks",preload("res://assets/materials/noise.webp"))
	return mat
