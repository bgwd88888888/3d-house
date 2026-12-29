extends RefCounted
## Textures are shared between every instance. Metallic strength and roughness are art-directed per surface.
const SHADER = preload("res://render/livery.gdshader")
const MATERIALS = {
	"bian_coat":[preload("res://assets/materials/bian_coat.jpg"),preload("res://assets/materials/bian_normal.png"),preload("res://assets/materials/bian_armor.jpg"),.82,.29,.79],
	"frost_coat":[preload("res://assets/materials/frost_coat.jpg"),null,null,.0,.69,.0],
	"lin_portrait":[preload("res://assets/materials/lin_portrait.png"),null,null,.0,.78,.0],
	"qilin_coat":[preload("res://assets/materials/qilin_coat.jpg"),preload("res://assets/materials/qilin_normal.jpg"),preload("res://assets/materials/qilin_armor.png"),.89,.38,.8],
	"luan_coat":[preload("res://assets/materials/luan_coat.jpg"),preload("res://assets/materials/luan_normal.jpg"),preload("res://assets/materials/luan_armor.jpg"),.73,.38,.45]
}

static func create(tag: String) -> ShaderMaterial:
	var channels: Array=MATERIALS["lin_portrait" if tag=="frost_portrait" else tag]
	var mat:=ShaderMaterial.new()
	mat.shader=SHADER
	mat.resource_name=tag
	for i in channels.size():
		if channels[i]!=null:
			mat.set_shader_parameter(["coat","details","orm","bump","minimum","metals"][i],channels[i])
	mat.set_shader_parameter("portrait",tag.ends_with("_portrait"))
	mat.set_shader_parameter("frost",tag=="frost_portrait")
	mat.set_shader_parameter("beast",tag in ["luan_coat","qilin_coat"])
	mat.set_shader_parameter("bronze",tag=="bian_coat")
	return mat
