extends Node3D
const Light=preload("res://render/radiance.gd")
const Tempest=preload("res://behaviour/tempest.gd")
var visuals:={}
var squalls:={}

func reset() -> void:
	for batch: Dictionary in [visuals,squalls]:
		for item: Node in batch.values():
			item.queue_free()
		batch.clear()

func present(tempest: Tempest) -> void:
	var living:={}
	for part in tempest.fields:
		living[part.id]=true
		if not visuals.has(part.id):
			var spot:=Light.sigil(self,part.p+Vector3.UP*.126,1.,Light.CRIMSON if not part.wave else Color("ff8b44"),0. if not part.wave else 1.)
			visuals[part.id]=spot
			if part.element!="lightning":
				var gust:=preload("res://render/squall.gd").new(part)
				squalls[part.id]=gust
				add_child(gust)
		var field: MeshInstance3D=visuals[part.id]
		var k: float=1.-part.left/part.span
		var radius: float=part.r*(k if part.wave else 1.)
		field.scale=Vector3.ONE*1.053*radius
		field.material_override.set_shader_parameter("charge",k)
		if squalls.has(part.id):
			squalls[part.id].progress(k,radius)
	for id in visuals.keys():
		if not living.has(id):
			visuals[id].queue_free()
			visuals.erase(id)
			if squalls.has(id):
				squalls[id].queue_free()
				squalls.erase(id)
