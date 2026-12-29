extends SceneTree
const Rider = preload("res://actors/traveller.gd")
var stage := Node3D.new()
var camera := Camera3D.new()

func _initialize():
	initialize.call_deferred()

func initialize():
	root.add_child(stage)
	stage.add_child(camera)
	camera.current = true
	camera.fov = 40
	var env = Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("526172")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("c2d4f1")
	env.ambient_light_energy = .45
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	camera.environment = env
	sun(Vector3(-4,6,-5),Color("ffe2b5"),1.05)
	sun(Vector3(2,4,3),Color("fff1d1"),1.17)
	var focus = Vector3(0,.949,0)
	camera.position = focus+Vector3(0,.12,3.8)
	camera.look_at(focus)
	var args := OS.get_cmdline_user_args()
	if args.has("kun"):
		var fish = preload("res://actors/kun.gd").new()
		stage.add_child(fish)
		camera.position = Vector3(132,-19,-97)
		camera.look_at(Vector3(0,0,-10))
		fish.pose(2.5,1)
	elif args.has("warden") or args.has("priest"):
		camera.position = Vector3(.2,2.21,-8.0)
		camera.look_at(Vector3(0,2.46,0))
		for i in 2:
			var guard = preload("res://actors/warden.gd").new((["priest","guard"] if args.has("priest") else ["boss","elite"])[i])
			stage.add_child(guard)
			guard.position.x = (i-.5)*4.43
			guard.rotation.y = (.1-i*.85)
			guard.pose(1,.7,0,"wind",i,1,0)
	else:
		for i in 3:
			var actor := Rider.new()
			stage.add_child(actor)
			actor.position.x = (i-1)*1.62
			actor.rotation.y = [PI-.15,.11,-1.17][i]
			for j in 25:
				actor.pose(.5+j*.016,.016,25 if i==2 else 0, i==2,0,0,"",0,0,0)
	for j in 8:
		await process_frame
	root.get_texture().get_image().save_png(ProjectSettings.globalize_path("res://../../out/shanhai-tools/gallery.png"))
	quit()

func sun(p,c,e):
	var lamp := DirectionalLight3D.new()
	lamp.light_color = c
	lamp.light_energy = e
	stage.add_child(lamp)
	lamp.position = p
	lamp.look_at(Vector3.ZERO)
