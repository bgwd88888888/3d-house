extends SceneTree

const Rider = preload("res://actors/traveller.gd")
const Fish = preload("res://actors/kun.gd")
const Atlas = preload("res://world/atlas.gd")
const Weather = preload("res://render/weather.gd")
const Isles = preload("res://world/isles.gd")

func _initialize():
	scene.call_deferred()

func scene():
	var world := Node3D.new()
	root.add_child(world)
	var sky := Weather.new()
	world.add_child(sky)
	var isles := Isles.new()
	world.add_child(isles)
	isles.build(sky)
	var actor := Rider.new()
	world.add_child(actor)
	actor.position = Atlas.START
	actor.pose(1,.8,0,false,0,0,"",0,0,0)
	var camera := Camera3D.new()
	world.add_child(camera)
	camera.position = Vector3(1.27,1.81,10.22)
	camera.fov = 56
	camera.look_at(Vector3(.8,1.32,.46))
	for i in 14:
		await process_frame
	await shot("vista")
	actor.position = Vector3(2.51,12,-35)
	actor.pose(3,.9,18,true,-.48,.07,"",0,0,0)
	camera.position = Vector3(3.6,14,-30)
	camera.look_at(Vector3(3,12.2,-39))
	await shot("bridge")
	camera.position = Vector3(-118,48,-97)
	camera.look_at(Vector3(2,15,-104))
	await shot("panorama")
	sky.paint(.93)
	camera.position = Vector3(1.87,10,-74)
	camera.look_at(Vector3(0,12,-96))
	await shot("storm")
	quit()

func shot(id):
	for i in 4:
		await process_frame
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../../out/shanhai-tools/"+id+".png"))
	print(id," ",Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)," calls ", Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)," triangles, ",Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED)/1048576," MB")
