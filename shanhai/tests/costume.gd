extends SceneTree
## Inspect the fitted model from the player's camera, the portrait camera and in motion.
const Rider=preload("res://actors/traveller.gd")
const Capture=preload("capture.gd")
var viewport:=Capture.new(Vector2i(1100,1250))
var stage:=Node3D.new()
var camera:=Camera3D.new()
var model: Rider

func _initialize() -> void:
	run.call_deferred()

func _sun(p: Vector3,tint: Color,energy: float) -> void:
	var sun:=DirectionalLight3D.new()
	sun.light_color=tint
	sun.light_energy=energy
	sun.shadow_enabled=energy>1.0 and not OS.get_cmdline_user_args().has("softbox")
	sun.directional_shadow_max_distance=6.
	sun.shadow_bias=.012
	sun.shadow_normal_bias=.16
	sun.light_angular_distance=.82
	stage.add_child(sun)
	sun.position=p
	sun.look_at(Vector3.ZERO)

func run() -> void:
	var args:=OS.get_cmdline_user_args()
	model=Rider.new(int(args[1]) if args.size()>1 else 0)
	root.add_child(viewport)
	viewport.add_child(stage)
	stage.add_child(camera)
	stage.add_child(model)
	camera.current=true
	camera.near=.03
	viewport.msaa_3d=Viewport.MSAA_4X
	var env:=Environment.new()
	env.background_mode=Environment.BG_COLOR
	env.background_color=Color("333e48")
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color("bacbe3")
	env.ambient_light_energy=.521
	env.tonemap_mode=Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure=1.05
	camera.environment=env
	_sun(Vector3(4,5,-6),Color("ffe1bc"),1.206)
	_sun(Vector3(-5,2,-2),Color("bbcfff"),.486)
	_sun(Vector3(-3,4,5),Color("ffebcf"),1.257)
	var key:="outfit"
	if OS.get_cmdline_user_args().size(): key=OS.get_cmdline_user_args()[0]
	var poses: Array=[
		[PI-.051,.0,.0,"",.0],[.14,.0,.0,"",.0],[PI-.367,.0,.0,"",.0],
		[PI*.578,.0,.0,"",.0],[PI+.968,.0,.0,"",.0],
		[PI+.45,6.,.0,"",.0],[.724,6.,.0,"",.0],
		[PI-.871,29.,1.,"",.0],[.582,29.,1.,"",.0],
		[PI+.441,.0,.0,"cut",.372],[PI-.857,.0,.0,"guard",.41],[.331,.0,.0,"burst",.64]]
	for i in poses.size():
		var p: Array=poses[i]
		model.rotation.y=p[0]
		var h:=1.522 if i in [2,3,4] else .899
		var z:=1.089 if i in [2,3,4] else 3.54 if i in [7,8,9,11] else 3.19
		camera.position=Vector3(.0,h+.038,z)
		camera.look_at(Vector3(0,h,0))
		camera.fov=31 if i in [2,3,4] else 39
		model.gait=0 if i!=6 else .284
		for j in 32:
			model.pose(.4+j*.016,.016,p[1],p[2]>0,.1,.0,p[3],p[4],1,.0)
		for j in 4: await process_frame
		viewport.grab(key+str(i))
	model.rotation.y=PI-.143
	var face:=Vector3(0,1.57,0)
	for i in 6:
		var phase:=3.083+i*.0274
		for j in 15: model.pose(phase,.016,0.,false,0.,0.,"",0.,0,0.)
		face=model.pivot.to_global(model.bone_at("Head"))+Vector3(0,.068,.061)
		camera.position=face+Vector3(.01,.02,.434)
		camera.look_at(face)
		camera.fov=29.
		for j in 2: await process_frame
		viewport.grab(key+str(12+i))
	for i in 5:
		model.expression.intent=[Vector2.LEFT,Vector2.RIGHT,Vector2.DOWN,Vector2.UP,Vector2.ZERO][i]
		model.expression.concern=[.0,.0,.9,-.84,.0][i]
		model.expression.relief=1. if i==4 else 0.
		for j in 32: model.pose(5.71,.016,0.,false,0.,0.,"",0.,0,0.)
		for j in 3: await process_frame
		viewport.grab(key+str(18+i))
	quit()
