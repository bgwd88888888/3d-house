extends SubViewport
## Independent Metal render target. Captures are not affected by desktop occlusion.
func _init(resolution:=Vector2i(1600,900)) -> void:
	size=resolution
	own_world_3d=true
	transparent_bg=false
	render_target_update_mode=SubViewport.UPDATE_ALWAYS

func grab(key: String) -> void:
	RenderingServer.force_draw(false,1./60)
	var file:=ProjectSettings.globalize_path("res://../../out/shanhai-tools/"+key+".png")
	var result:=get_texture().get_image().save_png(file)
	assert(result==OK)
