extends SceneTree
## Render the playable islands once for the chart, using the real terrain and architecture.
const Weather=preload("res://render/weather.gd")
const Isles=preload("res://world/isles.gd")
const Atlas=preload("res://world/atlas.gd")
const Windfall=preload("res://render/windfall.gd")
const CELL:=256
var view:=SubViewport.new()
var camera:=Camera3D.new()

func _initialize() -> void:
	run.call_deferred()

func run() -> void:
	view.size=Vector2i(CELL,CELL)
	view.own_world_3d=true
	view.transparent_bg=true
	view.msaa_3d=Viewport.MSAA_4X
	view.render_target_update_mode=SubViewport.UPDATE_ALWAYS
	root.add_child(view)
	var sky:=Weather.new()
	var islands:=Isles.new()
	view.add_child(sky)
	view.add_child(islands)
	islands.build(sky)
	islands.hide()
	sky._haze.hide()
	sky.environment.background_mode=Environment.BG_COLOR
	sky.environment.fog_enabled=false
	sky.environment.glow_enabled=false
	sky.environment.ambient_light_energy=1.13
	sky.environment.tonemap_exposure=1.36
	sky.sun.rotation_degrees=Vector3(-42,-41,0)
	view.add_child(camera)
	camera.projection=Camera3D.PROJECTION_ORTHOGONAL
	camera.current=true
	var sheet:=Image.create(5*CELL,2*CELL,false,Image.FORMAT_RGBA8)
	for i in islands.shelves.size():
		var shelf: Node3D=islands.shelves[i]
		shelf.reparent(view)
		shelf.position=Vector3.ZERO
		for node in shelf.get_children():
			if node is MeshInstance3D and (node.mesh is QuadMesh or node.mesh is PlaneMesh):
				node.hide()
			if node is Windfall:
				node.hide()
		var r: float=Atlas.RADII[i]
		var center: Vector3=Vector3.UP*r*[-.231,-.27,-.29,-.197,-.094,.049,-.16,-.197,.14,-.28][i]
		camera.size=r*[3.17,3.385,3.25,3.255,3.124,3.79,3.28,3.338,4.223,3.277][i]
		camera.position=center+Vector3(46.,68.,111.)
		camera.look_at(center)
		for j in 4: await process_frame
		await RenderingServer.frame_post_draw
		var picture:=view.get_texture().get_image()
		picture.convert(Image.FORMAT_RGBA8)
		sheet.blit_rect(picture,Rect2i(Vector2i.ZERO,view.size),Vector2i(i%5,i/5)*CELL)
		shelf.hide()
	var path:="res://assets/ui/isles.png"
	var status:=sheet.save_png(path)
	print("Chart ",sheet.get_size()," saved ",status)
	view.queue_free()
	for i in 7: await process_frame
	quit(status)
