extends SceneTree
## Film the two fitted costumes through the wardrobe's regular input paths.
const Driver=preload("overture.gd")
var input:=Driver.new()
var app:=input.app
var rotation:=.0
var seen:={}

func _initialize() -> void:
	record.call_deferred()

func turn(angle: float) -> void:
	var move:=InputEventMouseMotion.new()
	move.button_mask=MOUSE_BUTTON_MASK_LEFT
	move.relative=Vector2((angle-rotation)/.009,0.)
	rotation=angle
	app._input(move)

func angle_at(t: float) -> float:
	var walk:=1.482*smoothstep(2.63,6.94,t)+1.759*smoothstep(7.33,11.47,t)
	var turnback:=-3.806*smoothstep(11.53,15.26,t)
	var sword:=1.541*smoothstep(15.5,19.98,t)+4.875*smoothstep(20.26,25.75,t)
	return .432*smoothstep(.0,2.53,t)+walk+turnback+sword

func record() -> void:
	input.seed()
	root.add_child(app)
	app.set_process_input(false)
	Engine.max_fps=0
	input.tap(KEY_V)
	for outfit in 2:
		if outfit>0: app.activate("wear_1")
		seen.clear()
		for frame in 1560:
			await physics_frame
			if app.ui.page!="mirror": quit(1); return
			turn(angle_at(frame/60.)+TAU*outfit)
			match frame:
				31,134: app.activate("mirror_zoom")
				174: input.tap(KEY_W)
				763: input.tap(KEY_J)
				1337,1536: app.activate("mirror_pose")
			if app.ui.sword_form!="": seen[app.ui.sword_form]=true
		print("WARDROBE ",app.storage.options.costume," ",seen.keys())
		if seen.size()<18: quit(1); return
	print("FITTING COMPLETED ",app.storage.read("journey")==input.story)
	app.audio.silence()
	await process_frame
	quit()
