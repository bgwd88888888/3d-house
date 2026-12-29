extends SceneTree
## Orthographic workbench. Grid spacing is one tenth of the imported asset's height.
var stage:=preload("capture.gd").new(Vector2i(1200,1150))
var camera:=Camera3D.new()

func _initialize():
	inspect.call_deferred()

func inspect():
	root.add_child(stage)
	stage.add_child(camera)
	camera.projection=Camera3D.PROJECTION_ORTHOGONAL
	camera.size=1.15
	camera.current=true
	var env:=Environment.new()
	env.background_mode=Environment.BG_COLOR
	env.background_color=Color("364151")
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_energy=.96
	env.ambient_light_color=Color("ffffff")
	camera.environment=env
	for s in [-1.,1.]:
		var sun:=DirectionalLight3D.new()
		sun.light_energy=.61
		sun.rotation=Vector3(-.5,s*1.25+.65,.0)
		stage.add_child(sun)
	var assets:=OS.get_cmdline_user_args()
	if assets.is_empty():
		assets=PackedStringArray(["frost","bird-fit","qilin","lin-fit","bian-fit"])
	for name: String in assets:
		var doc:=GLTFDocument.new()
		var state:=GLTFState.new()
		var result:=doc.append_from_file(ProjectSettings.globalize_path("res://../art/reference/"+name+".glb"),state)
		if result!=OK:
			print("Read error ",result)
			continue
		var sample:=doc.generate_scene(state) as Node3D
		stage.add_child(sample)
		if name=="frost": sample.scale=Vector3.ONE*.01
		if name=="bird-fit": sample.scale=Vector3.ONE*1.25
		for j in 3:
			var axis: Vector3=[Vector3(0,0,1),Vector3(1,0,0),Vector3(0,1,0)][j]
			var at:=Vector3(0,.5,0)
			camera.position=at+axis*3.
			camera.look_at(at,Vector3.UP if j!=2 else Vector3.FORWARD)
			for k in 4: await process_frame
			stage.grab(name+"-ref%d"%j)
		stage.remove_child(sample)
		sample.queue_free()
	quit()
