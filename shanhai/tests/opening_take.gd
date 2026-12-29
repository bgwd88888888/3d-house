extends SceneTree
## Capture with Godot Movie Maker. This drives inputs only; the clocks, camera,
## scene changes, visual effects and sound mix advance in the running game.
const Driver=preload("overture.gd")
var input:=Driver.new()
var app:=input.app
var key:=""
var timer:=0
var frames:=0
var took:=false

func _initialize() -> void:
	record.call_deferred()

func _segment(label: String) -> void:
	if label!=key:
		print("TAKE ",frames/60.," ",label)
		key=label
		timer=0
	timer+=1

func record() -> void:
	input.seed(1 if OS.get_cmdline_user_args().has("frost") else 0)
	root.add_child(app)
	app.set_process_input(false)
	Engine.max_fps=0
	while frames<6400:
		await physics_frame
		frames+=1
		if app.ui.page=="title":
			_segment("title")
			if timer==79: input.tap(KEY_ENTER)
		elif app.ui.page=="loading": _segment("load")
		elif app.ui.page=="play":
			if app.field.camera.cut>0:
				_segment("scene "+str(app.field.camera.cut_kind))
			elif app.game.duel.active:
				_segment("fencing")
				input.fight()
			elif app.game.logbook.stage==0:
				_segment("steps")
				if timer==35 or timer==94:
					input.key(KEY_C,timer==35)
					input.key(KEY_W,timer==35)
				if timer==144: input.tap(KEY_E)
			elif app.game.rider.cruise:
				_segment("air")
			elif app.game.logbook.stage==1:
				_segment("invitation")
				if timer==84: input.tap(KEY_E)
		elif app.ui.page=="recap":
			_segment("recap")
			if timer>=127:
				took=true
				break
		else:
			print("FAILED TAKE ",app.ui.page)
			break
	print("TAKE COMPLETED ",took," physics ",frames," deflect ",app.game.logbook.deflects if app.game else 0)
	app.audio.silence()
	await process_frame
	quit(0 if took else 1)
