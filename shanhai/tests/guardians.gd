extends SceneTree
const Qilin=preload("res://actors/qilin.gd")
const Luan=preload("res://actors/luan.gd")
const Warden=preload("res://actors/warden.gd")
const Capture=preload("capture.gd")
var stage:=Capture.new(Vector2i(960,840))
var eye:=Camera3D.new()

func _initialize() -> void:
	run.call_deferred()

func run() -> void:
	root.add_child(stage)
	stage.add_child(eye)
	eye.current=true
	eye.fov=36
	stage.msaa_3d=Viewport.MSAA_4X
	var env:=Environment.new()
	env.background_mode=Environment.BG_COLOR
	env.background_color=Color("20303b")
	env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color=Color("bfceec")
	env.ambient_light_energy=.62
	env.tonemap_mode=Environment.TONE_MAPPER_FILMIC
	eye.environment=env
	for s in [-1.,1.]:
		var sun:=DirectionalLight3D.new()
		sun.light_energy=1.685
		sun.light_color=Color("ffe7c7") if s>0 else Color("a2e6ff")
		sun.position=Vector3(-3*s,6,5*s)
		stage.add_child(sun)
		sun.look_at(Vector3(0,2.,0))
	var poses=[
		[PI-.26,"idle",.0,0],[PI+.83,"hunt",.76,0],[PI-.99,"wind",.95,1],
		[PI+.47,"strike",.52,0],[PI-.47,"broken",.29,0],[.5,"wind",.932,2]]
	for j in 3:
		var animal: Node3D=[Qilin,Luan,Warden][j].new()
		stage.add_child(animal)
		for i in poses.size():
			var p: Array=poses[i]
			animal.rotation.y=p[0]
			var y:=3.43 if j==1 else 2.315
			eye.position=Vector3(0,y+1.01,12.57 if j==1 else 10)
			eye.look_at(Vector3(0,y,0))
			for k in 36:
				animal.pose(1.26+.145*i+k*.016,.016,3.4 if i==1 else 0.,p[1],p[2],p[3],0.)
			for k in 3: await process_frame
			stage.grab("guardian%d"%(j*6+i))
		stage.remove_child(animal)
		animal.queue_free()
	quit()
