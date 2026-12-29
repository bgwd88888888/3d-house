extends SceneTree
## Cross-scene frame intervals after shader warmup. No title/loading times included.
const Session=preload("res://systems/session.gd")
const Atlas=preload("res://world/atlas.gd")
var app:=Session.new("user://qa-fps-")
var view:=preload("capture.gd").new()

func _initialize():
	run.call_deferred()

func run() -> void:
	var args:=OS.get_cmdline_user_args()
	if args.has("hd"): view.size=Vector2i(1920,1080)
	if args.has("review"): view.size=Vector2i(3200,1800)
	if args.has("4k"): view.size=Vector2i(3840,2160)
	root.add_child(view)
	view.add_child(app)
	var tier:=int(args[0]) if args.size() else 3
	app.storage.options.quality=tier
	app.keys.touch=args.has("touch")
	app._load_next("new")
	for i in 6: await process_frame
	app._skip()
	app.set_physics_process(false)
	Engine.max_fps=0
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	print("DEVICE ",RenderingServer.get_video_adapter_name()," ",view.get_texture().get_size()," tier ",tier," screen ",DisplayServer.screen_get_usable_rect()," scaler ",view.scaling_3d_mode," rate ",view.scaling_3d_scale)
	for stage in [0,1,2,4,5,8,9]:
		if stage in [8,9]:
			app.ui.opponent=stage-8
			app.waiting="challenge"
			app._enter()
		else:
			app.logbook.stage=stage
			app.logbook.checkpoint=stage
			app.game.clock=0
			app._resume(false)
		var game:=app.game
		if stage==1:
			game.rider.pos=Atlas.CENTRES[1]+Vector3(0.,0,3.14)
			game.update(.0167,preload("res://systems/intent.gd").new())
			app._consume()
			app._skip()
		if stage==2:
			game.rider.pos=Vector3(-18,41,-140)
			game.travel.launch()
		if stage==5:
			game.rider.pos=Vector3(1,0,2)
			game.duel.enemies[0].enter("wind",1.54)
		Engine.max_fps=0
		var samples: Array[float]=[]
		var last:=Time.get_ticks_usec()
		for i in 121:
			if stage==2:
				game.rider.yaw=.29+i*.009
				game.rider.pitch=-.23
				game.rider.velocity=Vector3(-23,-3,-11)
				game.rider.pos+=game.rider.velocity/60.
			var cmd:=preload("res://systems/intent.gd").new()
			if stage==1:
				cmd.held["cut"]=true
				if i==89: cmd.actions["burst"]=true
			if stage==4:
				cmd.held["cut"]=true
				cmd.move=Vector2(sin(i*.054),cos(i*.037))
			if stage==5:
				if i==35: cmd.actions["burst"]=true
				if i>89: cmd.held["cut"]=true
			game.update(1./60,cmd)
			app._consume()
			if app.ui.page!="play": app._switch("play")
			await process_frame
			var now:=Time.get_ticks_usec()
			if i>20:
				samples.append((now-last)*.001)
			last=now
		samples.sort()
		print("FRAME stage=%s meanFPS=%.2f median=%.1f p95=%.1f p99=%.1f draw=%d triangles=%d video=%.1f MiB"%[stage,1000*samples.size()/samples.reduce(func(x,y):return x+y,0.),samples[50],samples[94],samples[98],Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME),Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME),Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED)/1048576.])
		view.grab("fps%d"%stage)
	view.queue_free()
	for i in 14: await process_frame
	quit()
