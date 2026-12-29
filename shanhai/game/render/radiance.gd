extends RefCounted

const GOLD := Color("ffc462")
const JADE := Color("6df7d6")
const CRIMSON := Color("ff4c23")
const AMBER := Color("ff963b")

static func tint(color: Color,energy: float,soft := false) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color = color
	mat.emission_enabled=true
	mat.emission=color
	mat.emission_energy_multiplier=energy
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	if soft:
		mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.blend_mode=BaseMaterial3D.BLEND_MODE_ADD
		mat.disable_fog=true
	return mat

static func item(parent: Node3D,mesh: Mesh,p: Vector3,mat: Material) -> MeshInstance3D:
	var ob := MeshInstance3D.new()
	ob.position=p
	ob.mesh=mesh
	ob.material_override=mat
	ob.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(ob)
	return ob

static func sigil(parent: Node3D,p: Vector3,radius: float,hue: Color,mode := 1.) -> MeshInstance3D:
	var mat := ShaderMaterial.new()
	mat.shader=preload("res://render/sigil.gdshader")
	mat.set_shader_parameter("hue",hue)
	mat.set_shader_parameter("mode",mode)
	var mesh := PlaneMesh.new()
	mesh.size = Vector2.ONE*2.
	var result := item(parent,mesh,p,mat)
	result.scale=Vector3.ONE*radius
	return result

static func orbit(parent: Node3D,p: Vector3,radius: float,hue: Color,width: float,arc := 360.) -> MeshInstance3D:
	var mesh := TorusMesh.new()
	mesh.inner_radius = radius-width
	mesh.outer_radius = radius+width
	mesh.rings=68
	mesh.ring_segments=6
	return item(parent,mesh,p,tint(hue,1.15))

static func gem(parent: Node3D,p: Vector3,size: Vector3,hue: Color) -> MeshInstance3D:
	var mesh := PrismMesh.new()
	mesh.size=Vector3.ONE
	var result := item(parent,mesh,p,tint(hue,1.6))
	result.scale=size
	return result

static func beam(parent: Node3D,hue: Color) -> MeshInstance3D:
	var mesh := BoxMesh.new()
	return item(parent,mesh,Vector3.ZERO,tint(hue,1.81,true))

static func span(line: Node3D,start: Vector3,finish: Vector3,thickness: float) -> void:
	var arc := finish-start
	if arc.length_squared()<.000001:
		line.visible=false
		return
	line.visible=true
	var up := Vector3.RIGHT if absf(arc.normalized().y)>.98 else Vector3.UP
	line.transform=Transform3D(Basis.looking_at(arc,up).scaled_local(Vector3(thickness,thickness,arc.length())),(start+finish)*.5)
